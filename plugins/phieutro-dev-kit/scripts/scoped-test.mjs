#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const args = process.argv.slice(2);

if (args.length === 0) {
  console.error(
    '❌ Error: Directory or test file target required.\n' +
      '   Usage: npm run test:dir -- <subdir>  (e.g. npm run test:dir -- src/utils)\n' +
      '   Rule: Never run the entire project test suite for a localized change.'
  );
  process.exit(1);
}

const allowAll = args.includes('--all');
const targets = args.filter((a) => a !== '--all');

if (!allowAll && targets.some((t) => t === '.' || t === './' || t === 'src' || t === 'src/')) {
  console.error(
    '❌ Error: Refusing unscoped test run on root/src. Specify a concrete subdirectory (e.g. src/utils, src/context) or pass --all.'
  );
  process.exit(1);
}

const vitestBin = path.join(projectRoot, 'node_modules', '.bin', 'vitest');
const res = spawnSync(
  vitestBin,
  ['run', '--passWithNoTests', ...(allowAll && targets.length === 0 ? ['src'] : targets)],
  {
    cwd: projectRoot,
    stdio: 'inherit',
  }
);
process.exit(res.status ?? 1);
