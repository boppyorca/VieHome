# Coding Standards & Smell Gate (Read During `code-review` & `retro`)

This document is enforced during Step 6 (`code-review`) and tightened via Step 7 (`retro`). Keep implementation-time steering in `AGENTS.md` minimal; put review-time smell gates here or in `eslint.config.mjs`.

## 1. Ban Ecosystem & Context-Poisoning Smells

1. **No Comment Shields**:
   - Do not write multi-line comments excusing workarounds, restating what code already says, or narrating history.
   - Fix the workaround at its root seam. If non-obvious *why* context must survive, record a concise ADR in `docs/adr/NNNN-*.md` and delete the comment bloat.
2. **No Type-Cheating (`as`)**:
   - Avoid `as Foo` or `as any` type assertions to silence TypeScript (`@typescript-eslint/consistent-type-assertions` ratcheted per directory).
   - Narrow unknown inputs (AsyncStorage JSON, route params, Supabase responses) with explicit runtime checks or type guards at the owning boundary.
3. **No Raw Magic-String URL Params or Un-Wrapped Network Calls**:
   - Rely on `typedRoutes: true` route paths and typed `useLocalSearchParams<{ ... }>()`.
   - Never call `fetch(...)` or external SDK clients directly inside `src/app/` or `src/components/pt/`; encapsulate external I/O in `src/utils/` or `src/services/` adapters.
4. **No Gratuitous `useEffect` for Derived State**:
   - Never call `setState` synchronously inside `useEffect` to reset or derive form state when props/IDs change (violates React Compiler purity). Pass a `key={entity.id}` prop to a child component or compute derived values with `useMemo`.

## 2. Deep Modules & Stacked Diffs

- **Deep Modules**: Prefer small, clear public interfaces hiding rich domain invariants (e.g., `recalculateCycle` owning all electric/water/debt/discount math behind one pure function).
- **Inward 6-Layer DAG**: `src/types` → `src/constants` → `src/utils` → `src/context` → `src/components/pt` → `src/app`.
- **Two-Way vs. One-Way Doors**: Separate reversible changes (`GLOSSARY.md`, pure helpers, isolated UI components) from one-way doors (storage/DB schema migrations, destructive state changes) using `stacked-diffs`.
