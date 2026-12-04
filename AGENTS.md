# Phiếu Trọ Clone — Root Engineering Rules

## Core Workflow
1. **No Codebase Index**: Never generate index/map/ctags files. Navigate directly using `rg`/`grep`, file reads, and **TypeScript LSP symbol tools** (`ts_lsp_*`).
2. **Read-Only Subagent First**: Before non-trivial or cross-file edits, delegate a read-only survey subagent (`research` / `subsystem-mapper`) to map symbols, consumers, and invariants first.
3. **Scoped Lint & Test Only**: Never run full-repo test/lint suites for a localized change. Run `npm run lint:dir -- <dir>` and `npm run test:dir -- <dir>` on the touched subsystem; run `npm run typecheck` only when exported types or route filenames change.
4. **Generated / Build Paths Denied**: Never read or edit `node_modules/`, `.expo/`, `dist/`, `dist-web/`, `ios/`, `android/`, `coverage/`, `package-lock.json`, or `expo-env.d.ts`.

## Architecture & Subsystem Pointers
Inward dependency DAG (enforced by ESLint `no-restricted-imports`):
- `src/types/` → Domain schemas (`models.ts`). Rules: [src/types/AGENTS.md](src/types/AGENTS.md)
- `src/constants/` → Banks (`VIET_BANKS`), theme palettes, FAQ copy.
- `src/utils/` → Pure billing/VietQR math & platform adapters. Rules: [src/utils/AGENTS.md](src/utils/AGENTS.md)
- `src/context/` → Local-first state machine (`AppContext.tsx`). Rules: [src/context/AGENTS.md](src/context/AGENTS.md)
- `src/components/pt/` → Shared modals, forms, and `InvoiceImageCard`. Rules: [src/components/pt/AGENTS.md](src/components/pt/AGENTS.md)
- `src/app/` → Expo Router leaf screens (default exports only). Rules: [src/app/AGENTS.md](src/app/AGENTS.md)

## Critical Cross-Cutting Pitfalls
- **`typedRoutes: true` & `reactCompiler: true`**: Adding/renaming files under `src/app/` requires regenerating `.expo/types/router.d.ts`; hooks/components must obey strict React Compiler purity (no render-phase ref/prop mutation).
- **Multi-button `Alert.alert` breaks on Web**: `react-native-web` ignores button array callbacks in `Alert.alert(...)`. Use custom `<Modal>` sheets (see `ActionSheets.tsx`) for destructive/confirmation actions.
- **Continuous Native Generation**: Configure native permissions/plugins only in `app.json`; never hand-create `ios/` or `android/`.
