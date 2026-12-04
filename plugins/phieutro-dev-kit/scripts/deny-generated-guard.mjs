#!/usr/bin/env node
/**
 * PreToolUse hook for Antigravity: enforces generated/build path denials
 * matching `.claude/settings.json` `permissions.deny`.
 */
import fs from 'node:fs';

let raw = '';
try {
  raw = fs.readFileSync(0, 'utf8');
} catch {
  process.stdout.write(JSON.stringify({ decision: 'allow' }));
  process.exit(0);
}

let payload = {};
try {
  payload = JSON.parse(raw || '{}');
} catch {
  process.stdout.write(JSON.stringify({ decision: 'allow' }));
  process.exit(0);
}

const toolName = payload?.toolCall?.name ?? '';
const args = payload?.toolCall?.args ?? {};
const filePath = String(args.Path ?? args.file_path ?? args.path ?? '').replace(/\\/g, '/');

if (!filePath || !filePath.includes('/phieutro-clone/')) {
  process.stdout.write(JSON.stringify({ decision: 'allow' }));
  process.exit(0);
}

const rel = filePath.split('/phieutro-clone/')[1] ?? '';

const deniedReadAndWritePrefixes = [
  'node_modules/',
  '.expo/',
  'dist/',
  'dist-web/',
  'ios/',
  'android/',
  'coverage/',
];
const deniedReadAndWriteExact = ['package-lock.json'];
const deniedWriteOnlyExact = ['expo-env.d.ts'];

const isWrite = toolName === 'edit_file' || toolName === 'write_file';

if (
  deniedReadAndWritePrefixes.some((p) => rel.startsWith(p)) ||
  deniedReadAndWriteExact.includes(rel) ||
  (isWrite && deniedWriteOnlyExact.includes(rel))
) {
  process.stdout.write(
    JSON.stringify({
      decision: 'deny',
      reason: `Blocked by phieutro-clone permissions.deny: '${rel}' is a generated/build artifact and must not be read or modified.`,
    })
  );
  process.exit(0);
}

process.stdout.write(JSON.stringify({ decision: 'allow' }));
