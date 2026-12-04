# Phiếu Trọ Clone — Root Engineering Rules

## Decision Tree & Agent Harness
- **Small diff**: Execute One-shot + directory-scoped `lint:dir` & `test:dir`.
- **Large diff / complex feature**: Run `grill-with-docs` → `prototype` → `to-spec` & `to-tickets` → `/compact` → `implement-spec` → `stacked-diffs` & `code-review` → `retro` (see skill `harness-workflow`).
- **Multi-session foggy effort**: Route to `wayfinder` first, then merge into `to-spec`.
- **Issue tracker**: Local markdown under `.scratch/<feature>/` — see `docs/agents/issue-tracker.md`.
- **Domain docs**: Single-context (`GLOSSARY.md` + `docs/adr/`) — see `docs/agents/domain.md`. Review standards: `CODING_STANDARDS.md`.

## Core Workflow
1. **No Codebase Index**: Never generate index/map files. Use `rg`/`grep`, direct reads, and **TypeScript LSP tools** (`ts_lsp_*`).
2. **Read-Only Subagent First**: Dispatch `subsystem-mapper` / `research` before non-trivial subsystem edits.
3. **Scoped Lint & Test Only**: Run `npm run lint:dir -- <dir>` and `npm run test:dir -- <dir>` on the touched directory; run `npm run typecheck` only when exported contracts or route filenames change.
4. **Generated / Build Paths Denied**: Never read or edit `node_modules/`, `.expo/`, `dist/`, `dist-web/`, `ios/`, `android/`, `coverage/`, `package-lock.json`, or `expo-env.d.ts`.

## Subsystem Pointers (Inward 6-Layer DAG)
- `src/types/` → [src/types/AGENTS.md](src/types/AGENTS.md)
- `src/constants/` → Banks (`VIET_BANKS`), theme palettes, FAQ copy.
- `src/utils/` → [src/utils/AGENTS.md](src/utils/AGENTS.md)
- `src/context/` → [src/context/AGENTS.md](src/context/AGENTS.md)
- `src/components/pt/` → [src/components/pt/AGENTS.md](src/components/pt/AGENTS.md)
- `src/app/` → [src/app/AGENTS.md](src/app/AGENTS.md)

## Critical Cross-Cutting Pitfalls
- **`typedRoutes: true` & `reactCompiler: true`**: Adding/renaming `src/app/` routes requires regenerating `.expo/types/router.d.ts`; obey React Compiler purity (no render-phase mutation or synchronous `setState` in `useEffect`).
- **Multi-button `Alert.alert` breaks on Web**: Use `<Modal>` sheets (`ActionSheets.tsx`) for confirmations.
- **Continuous Native Generation**: Configure native modules only in `app.json`; never create `ios/` or `android/`.
