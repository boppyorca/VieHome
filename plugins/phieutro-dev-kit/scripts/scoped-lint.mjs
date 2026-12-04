#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const args = process.argv.slice(2);

if (args.length === 0) {
  console.error(
    '❌ Error: Directory target required.\n' +
      '   Usage: npm run lint:dir -- <subdir>  (e.g. npm run lint:dir -- src/utils)\n' +
      '   Rule: Never lint the entire project for a localized change.'
  );
  process.exit(1);
}

const allowAll = args.includes('--all');
const targets = args.filter((a) => a !== '--all');

if (!allowAll && targets.some((t) => t === '.' || t === './' || t === 'src' || t === 'src/')) {
  console.error(
    '❌ Error: Refusing unscoped lint on root/src. Specify a concrete subdirectory (e.g. src/utils, src/context, src/app/collect) or pass --all.'
  );
  process.exit(1);
}

const eslintBin = path.join(projectRoot, 'node_modules', '.bin', 'eslint');
const res = spawnSync(eslintBin, ['--cache', ...(allowAll && targets.length === 0 ? ['src'] : targets)], {
  cwd: projectRoot,
  stdio: 'inherit',
});
process.exit(res.status ?? 1);
