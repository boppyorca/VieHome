---
name: stacked-diffs
description: >-
  Split a large integration branch or multi-part change into an ordered stack of small, reviewable diffs/PRs
  sequenced strictly from Two-way Doors (reversible prep) to One-way Doors (high-risk schema/data changes).
---

# Stacked Diffs: Two-Way Doors Before One-Way Doors (Step 6 of Harness)

When an integration branch or feature diff grows beyond ~300–400 lines or mixes refactoring, UI, and state/schema mutations, split it into a **stack of focused branches/PRs** before human review.

## Ordering Rule: Two-Way Doors → One-Way Doors

Order the stack from **easiest to reverse** at the bottom to **hardest to reverse** at the top:

1. **Layer 1 — Docs & Domain Vocabulary (Two-Way Door)**:
   - `GLOSSARY.md` updates, `docs/adr/*` records. Zero runtime blast radius.
2. **Layer 2 — Pure Helpers & Shared UI Primitives (Two-Way Door)**:
   - Additive pure functions in `src/utils/` (with scoped Vitest tests) and isolated components in `src/components/pt/` not yet wired into live flows, or gated behind a flag.
3. **Layer 3 — Feature Wiring & Screens (Two-Way Door)**:
   - Wiring `src/app/` routes and `AppContext` actions that can be rolled back cleanly by reverting the commit.
4. **Layer 4 — Storage / DB Schema Migrations & Cutovers (One-Way Door — Always Last)**:
   - Changes to `@phongtro:db_v1` persistence format, Supabase table migrations, RLS policies, RPC replacements, or removal of legacy fields.

## Verification Per Slice in the Stack
- Every branch in the stack must pass `npm run typecheck` and its directory-scoped `npm run lint:dir -- <subdir>` + `npm run test:dir -- <subdir>` independently.
- Format each PR description with [pr](../pr/SKILL.md) (explicitly declaring **Door: two-way** or **Door: one-way** and **Blast Radius**).
- Run [code-review](../code-review/SKILL.md) against `CODING_STANDARDS.md` on each slice to eliminate comment shields, `as` casts, magic URL strings, and unnecessary `useEffect` hooks before handing to the human reviewer.
