---
name: subsystem-scout
description: >-
  Use before implementing cross-file features, refactoring, or debugging unfamiliar modules:
  dispatches a read-only subagent and TypeScript LSP symbol queries to map the subsystem without creating index files.
---

# Read-Only Subsystem Scout & LSP Navigation

## When to Use
Activate before editing unfamiliar subsystems, refactoring shared contracts, or integrating external services (e.g., Supabase).

## Steps
1. **Dispatch Read-Only Subagent**: Invoke the `research` (or `subsystem-mapper`) subagent with a bounded prompt naming the target `src/<subdir>` directory. Instruct it NOT to create any index files on disk.
2. **Resolve Symbols via LSP (Not String Grep)**:
   - Find exact declarations with `ts_lsp_find_symbol` (avoids thousands of false hits on common substrings like `get` or `update`).
   - Trace callers with `ts_lsp_references` and inspect signatures with `ts_lsp_definition`.
3. **Plan Scoped Edits & Checks**: Once the subagent returns the map and invariants, apply surgical edits and run `npm run lint:dir -- <subdir>` + `npm run test:dir -- <subdir>` only on affected directories.
