#!/usr/bin/env node
/**
 * Lightweight TypeScript Language Service MCP Server (`phieutro-ts-lsp`).
 * Provides real AST/typechecker symbol search, go-to-definition, find-references,
 * and file symbol outlines so agents search by symbol rather than noisy substrings.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(
  process.argv[2] || process.env.PHIEUTRO_PROJECT_ROOT || path.resolve(scriptDir, '../../..')
);

const requireFromProject = createRequire(path.join(projectRoot, 'package.json'));
const ts = requireFromProject('typescript');

function createTsService(rootDir) {
  const configPath = ts.findConfigFile(rootDir, ts.sys.fileExists, 'tsconfig.json');
  if (!configPath) {
    throw new Error(`tsconfig.json not found in ${rootDir}`);
  }
  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, rootDir);

  const fileCache = new Map(); // absPath -> { mtimeMs, version, snapshot }
  const rootFilesSet = new Set(parsed.fileNames.map((f) => path.resolve(f)));

  function refreshRootFiles() {
    const refreshed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, rootDir);
    rootFilesSet.clear();
    for (const f of refreshed.fileNames) {
      if (!f.includes('/node_modules/') && !f.includes('/.expo/')) {
        rootFilesSet.add(path.resolve(f));
      }
    }
  }

  function ensureCache(fileName) {
    const abs = path.resolve(fileName);
    if (!fs.existsSync(abs)) return null;
    const stat = fs.statSync(abs);
    const prev = fileCache.get(abs);
    if (!prev || prev.mtimeMs !== stat.mtimeMs) {
      const content = fs.readFileSync(abs, 'utf8');
      fileCache.set(abs, {
        mtimeMs: stat.mtimeMs,
        version: (prev?.version ?? 0) + 1,
        snapshot: ts.ScriptSnapshot.fromString(content),
      });
    }
    return fileCache.get(abs);
  }

  const host = {
    getScriptFileNames: () => {
      refreshRootFiles();
      return Array.from(rootFilesSet);
    },
    getScriptVersion: (fileName) => {
      const entry = ensureCache(fileName);
      return String(entry?.version ?? 0);
    },
    getScriptSnapshot: (fileName) => {
      const entry = ensureCache(fileName);
      return entry?.snapshot;
    },
    getCurrentDirectory: () => rootDir,
    getCompilationSettings: () => parsed.options,
    getDefaultLibFileName: (options) => ts.getDefaultLibFilePath(options),
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
    directoryExists: ts.sys.directoryExists,
    getDirectories: ts.sys.getDirectories,
  };

  return ts.createLanguageService(host, ts.createDocumentRegistry());
}

const service = createTsService(projectRoot);

function toRel(absPath) {
  return path.relative(projectRoot, absPath).replace(/\\/g, '/');
}

function resolveProjectFile(inputPath) {
  const abs = path.isAbsolute(inputPath) ? inputPath : path.resolve(projectRoot, inputPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`File not found: ${inputPath}`);
  }
  return abs;
}

function posToLineCol(fileName, pos) {
  const program = service.getProgram();
  const sf = program?.getSourceFile(fileName);
  if (!sf) return { line: 1, column: 1, lineText: '' };
  const lc = sf.getLineAndCharacterOfPosition(pos);
  const lines = sf.text.split(/\r?\n/);
  return {
    line: lc.line + 1,
    column: lc.character + 1,
    lineText: (lines[lc.line] ?? '').trim(),
  };
}

function resolveTargetOffset(args) {
  const absFile = resolveProjectFile(args.file);
  const program = service.getProgram();
  const sf = program?.getSourceFile(absFile);
  if (!sf) throw new Error(`File is not part of TypeScript program: ${args.file}`);

  if (typeof args.line === 'number' && typeof args.column === 'number') {
    return {
      absFile,
      offset: sf.getPositionOfLineAndCharacter(
        Math.max(0, args.line - 1),
        Math.max(0, args.column - 1)
      ),
    };
  }

  if (typeof args.symbol === 'string' && args.symbol.trim()) {
    const sym = args.symbol.trim();
    let foundPos = -1;
    function visit(node) {
      if (foundPos !== -1) return;
      if (ts.isIdentifier(node) && node.text === sym) {
        foundPos = node.getStart(sf);
        return;
      }
      ts.forEachChild(node, visit);
    }
    visit(sf);
    if (foundPos === -1) {
      throw new Error(`Identifier '${sym}' not found in ${args.file}`);
    }
    return { absFile, offset: foundPos };
  }

  throw new Error('Provide either { file, symbol } or { file, line, column }.');
}

const TOOLS = [
  {
    name: 'ts_lsp_find_symbol',
    description:
      'Search workspace TypeScript/TSX declarations by symbol name (functions, interfaces, types, constants, components) instead of noisy string grep.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Symbol name or prefix to look up.' },
        exact: { type: 'boolean', description: 'Require exact symbol name match.' },
        kind: {
          type: 'string',
          description: 'Optional TS ScriptElementKind filter (e.g. function, interface, type, const, var).',
        },
        limit: { type: 'number', description: 'Max results (default 25).' },
      },
      required: ['query'],
    },
  },
  {
    name: 'ts_lsp_definition',
    description:
      'Resolve the exact definition location and TypeScript hover type signature of a symbol at { file, symbol } or { file, line, column }.',
    inputSchema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Workspace-relative or absolute file path.' },
        symbol: { type: 'string', description: 'Identifier name in the file.' },
        line: { type: 'number', description: '1-based line number (optional if symbol given).' },
        column: { type: 'number', description: '1-based column number (optional if symbol given).' },
      },
      required: ['file'],
    },
  },
  {
    name: 'ts_lsp_references',
    description:
      'Find all semantic references across the project to a symbol at { file, symbol } or { file, line, column }. Ignores unrelated homonyms and comments.',
    inputSchema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Workspace-relative or absolute file path.' },
        symbol: { type: 'string', description: 'Identifier name in the file.' },
        line: { type: 'number', description: '1-based line number.' },
        column: { type: 'number', description: '1-based column number.' },
      },
      required: ['file'],
    },
  },
  {
    name: 'ts_lsp_file_symbols',
    description: 'Return the AST symbol outline (functions, interfaces, types, variables) of a single TS/TSX file.',
    inputSchema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Workspace-relative or absolute file path.' },
      },
      required: ['file'],
    },
  },
];

function callTool(name, args = {}) {
  if (name === 'ts_lsp_find_symbol') {
    const limit = Math.min(100, Math.max(1, Number(args.limit) || 25));
    const rawItems = service.getNavigateToItems(String(args.query || ''), limit * 3) || [];
    const results = [];
    for (const item of rawItems) {
      if (item.fileName.includes('/node_modules/') || item.fileName.includes('/.expo/')) continue;
      if (args.exact && item.name !== args.query) continue;
      if (args.kind && item.kind !== args.kind) continue;
      const loc = posToLineCol(item.fileName, item.textSpan.start);
      results.push({
        name: item.name,
        kind: item.kind,
        containerName: item.containerName || null,
        file: toRel(item.fileName),
        line: loc.line,
        column: loc.column,
        preview: loc.lineText,
      });
      if (results.length >= limit) break;
    }
    return { count: results.length, symbols: results };
  }

  if (name === 'ts_lsp_definition') {
    const { absFile, offset } = resolveTargetOffset(args);
    const defs = service.getDefinitionAtPosition(absFile, offset) || [];
    const quickInfo = service.getQuickInfoAtPosition(absFile, offset);
    const typeSignature = quickInfo
      ? ts.displayPartsToString(quickInfo.displayParts)
      : null;

    return {
      typeSignature,
      definitions: defs.map((d) => {
        const loc = posToLineCol(d.fileName, d.textSpan.start);
        return {
          name: d.name,
          kind: d.kind,
          file: toRel(d.fileName),
          line: loc.line,
          column: loc.column,
          preview: loc.lineText,
        };
      }),
    };
  }

  if (name === 'ts_lsp_references') {
    const { absFile, offset } = resolveTargetOffset(args);
    const groups = service.findReferences(absFile, offset) || [];
    const refs = [];
    for (const g of groups) {
      for (const r of g.references) {
        if (r.fileName.includes('/node_modules/') || r.fileName.includes('/.expo/')) continue;
        const loc = posToLineCol(r.fileName, r.textSpan.start);
        refs.push({
          file: toRel(r.fileName),
          line: loc.line,
          column: loc.column,
          isWriteAccess: Boolean(r.isWriteAccess),
          isDefinition: Boolean(r.isDefinition),
          preview: loc.lineText,
        });
      }
    }
    return { count: refs.length, references: refs };
  }

  if (name === 'ts_lsp_file_symbols') {
    const absFile = resolveProjectFile(args.file);
    const tree = service.getNavigationTree(absFile);
    const symbols = [];
    function walk(node, depth = 0) {
      if (node.kind !== 'module' && node.text !== '<global>') {
        const span = node.spans?.[0];
        const loc = span ? posToLineCol(absFile, span.start) : { line: 1, column: 1 };
        symbols.push({
          name: node.text,
          kind: node.kind,
          depth,
          line: loc.line,
          column: loc.column,
        });
      }
      for (const child of node.childItems || []) {
        if (depth < 2) walk(child, depth + 1);
      }
    }
    if (tree) walk(tree, 0);
    return { file: toRel(absFile), count: symbols.length, symbols };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function sendJsonRpc(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;

  // Notifications have no id
  if (id === undefined || id === null) return;

  try {
    if (method === 'initialize') {
      sendJsonRpc({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'phieutro-ts-lsp', version: '1.0.0' },
        },
      });
      return;
    }

    if (method === 'ping') {
      sendJsonRpc({ jsonrpc: '2.0', id, result: {} });
      return;
    }

    if (method === 'tools/list') {
      sendJsonRpc({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      return;
    }

    if (method === 'tools/call') {
      const output = callTool(params?.name, params?.arguments);
      sendJsonRpc({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
        },
      });
      return;
    }

    sendJsonRpc({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  } catch (err) {
    sendJsonRpc({
      jsonrpc: '2.0',
      id,
      result: {
        isError: true,
        content: [{ type: 'text', text: String(err?.message || err) }],
      },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('Content-Length:')) return;
  try {
    handleMessage(JSON.parse(trimmed));
  } catch {
    // Ignore malformed line
  }
});
