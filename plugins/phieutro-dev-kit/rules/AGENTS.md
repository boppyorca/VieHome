# Phiếu Trọ Engineering Kit Rules

- **Decision Tree First**: Classify every incoming task before coding — One-shot for small diffs, `grill-with-docs` (7-step `harness-workflow`) for complex features, or `wayfinder` for multi-session foggy efforts. Always honor `GLOSSARY.md` and `docs/adr/`.
- **No Codebase Index**: Never generate or commit codebase index/map/summary files. Inspect code directly via TypeScript LSP tools (`ts_lsp_find_symbol`, `ts_lsp_definition`, `ts_lsp_references`, `ts_lsp_file_symbols`), `rg`/`grep`, and targeted file reads.
- **Read-Only Subsystem Survey First**: Before making multi-file or unfamiliar subsystem changes, launch a read-only subagent (`subsystem-mapper` or `research`) to map symbols, callers, and invariants.
- **Directory-Scoped Checks Only**: Run `npm run lint:dir -- <subdir>` and `npm run test:dir -- <subdir>` scoped strictly to the touched directory. Run `npm run typecheck` only when exported contracts or route filenames change.
- **Keep Root `AGENTS.md` Minimal**: Put global pointers and critical traps in root `AGENTS.md`; place subsystem rules in `src/*/AGENTS.md`, architectural *why* in `docs/adr/`, and smell gates in `CODING_STANDARDS.md` / ratcheted `eslint.config.mjs` rules.
