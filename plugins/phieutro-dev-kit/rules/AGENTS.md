# Phiếu Trọ Engineering Kit Rules

- **No Codebase Index**: Never generate or commit codebase index/map/summary files. Inspect code directly via TypeScript LSP tools (`ts_lsp_find_symbol`, `ts_lsp_definition`, `ts_lsp_references`, `ts_lsp_file_symbols`), `rg`/`grep`, and targeted file reads.
- **Read-Only Subsystem Survey First**: Before making multi-file or unfamiliar subsystem changes, launch a read-only subagent (`research` or `subsystem-mapper`) to map symbols, callers, and invariants. Only edit after reviewing the map.
- **Prefer LSP Symbol Lookup Over String Grep**: For common identifiers (e.g. `calculateWater`, `updateRoom`, `recalculateCycle`), query `ts_lsp_find_symbol` and `ts_lsp_references` instead of noisy substring searches.
- **Directory-Scoped Checks Only**: Run `npm run lint:dir -- <subdir>` and `npm run test:dir -- <subdir>` scoped strictly to the touched directory. Run `npm run typecheck` only when exported contracts or route filenames change.
- **Keep Root `AGENTS.md` Minimal**: Put global pointers and critical traps in root `AGENTS.md`; place subsystem-specific rules in the matching subdirectory `AGENTS.md`.
