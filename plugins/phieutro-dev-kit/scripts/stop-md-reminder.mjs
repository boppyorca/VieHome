#!/usr/bin/env node
/**
 * Dual-compatible Stop hook (Antigravity hooks.json + Claude Code settings.json).
 * At the end of a work session, checks if code under `src/` in `phieutro-clone`
 * was modified without updating any `AGENTS.md` / `CLAUDE.md`, and reminds once
 * per session so lessons learned & pitfalls are captured while fresh.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

let raw = '';
try {
  raw = fs.readFileSync(0, 'utf8');
} catch {
  process.stdout.write('{}');
  process.exit(0);
}

let payload = {};
try {
  payload = JSON.parse(raw || '{}');
} catch {
  process.stdout.write('{}');
  process.exit(0);
}

const isAntigravity = typeof payload.terminationReason === 'string';
const isClaudeCode = 'stop_hook_active' in payload || 'session_id' in payload;

// Never block non-normal terminations or already-retried Claude stop hooks
if (isAntigravity && payload.terminationReason !== 'NO_TOOL_CALL') {
  process.stdout.write(JSON.stringify({ decision: 'allow' }));
  process.exit(0);
}
if (isClaudeCode && payload.stop_hook_active) {
  process.stdout.write('{}');
  process.exit(0);
}

const candidateDirs = [
  ...(Array.isArray(payload.workspacePaths) ? payload.workspacePaths : []),
  payload.cwd,
  process.env.PHIEUTRO_PROJECT_ROOT,
  '/Users/hosynguyen/Projects/phieutro-clone',
].filter(Boolean);

const projectDir = candidateDirs.find(
  (d) =>
    d.includes('phieutro-clone') &&
    fs.existsSync(path.join(d, 'package.json')) &&
    fs.existsSync(path.join(d, '.git'))
);

if (!projectDir) {
  process.stdout.write(isAntigravity ? JSON.stringify({ decision: 'allow' }) : '{}');
  process.exit(0);
}

let statusLines = [];
try {
  const out = execFileSync('git', ['status', '--porcelain'], {
    cwd: projectDir,
    encoding: 'utf8',
    timeout: 4000,
  });
  statusLines = out
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
} catch {
  process.stdout.write(isAntigravity ? JSON.stringify({ decision: 'allow' }) : '{}');
  process.exit(0);
}

const srcChanged = statusLines.some((l) => /\bsrc\/.*\.(ts|tsx)$/.test(l));
const mdUpdated = statusLines.some((l) => /\b(AGENTS|CLAUDE)\.md$/.test(l));

if (!srcChanged || mdUpdated) {
  process.stdout.write(isAntigravity ? JSON.stringify({ decision: 'allow' }) : '{}');
  process.exit(0);
}

const sessionKey = String(
  payload.conversationId || payload.session_id || 'default-session'
).replace(/[^a-zA-Z0-9_-]/g, '_');
const markerPath = path.join(os.tmpdir(), `phieutro-stop-md-${sessionKey}.reminded`);

if (fs.existsSync(markerPath)) {
  process.stdout.write(isAntigravity ? JSON.stringify({ decision: 'allow' }) : '{}');
  process.exit(0);
}

try {
  fs.writeFileSync(markerPath, new Date().toISOString(), 'utf8');
} catch {
  // Ignore marker write error and allow stop to avoid infinite loop
  process.stdout.write(isAntigravity ? JSON.stringify({ decision: 'allow' }) : '{}');
  process.exit(0);
}

const reminderMsg =
  '[Stop Hook — Nhắc cập nhật .md] Bạn vừa sửa code trong `src/` mà chưa cập nhật `AGENTS.md`. ' +
  'Trước khi kết thúc phiên, hãy kiểm tra nhanh xem có cạm bẫy / quy tắc mới nào cần ghi vào `AGENTS.md` ở thư mục con tương ứng không (giữ `AGENTS.md` gốc thật gọn). Nếu không cần bổ sung gì, bạn có thể kết thúc ngay.';

if (isAntigravity) {
  process.stdout.write(
    JSON.stringify({
      decision: 'continue',
      reason: reminderMsg,
    })
  );
} else {
  process.stdout.write(
    JSON.stringify({
      decision: 'block',
      reason: reminderMsg,
    })
  );
}
