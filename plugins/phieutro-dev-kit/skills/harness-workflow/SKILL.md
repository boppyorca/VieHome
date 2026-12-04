---
name: harness-workflow
description: >-
  Master Decision Tree and 7-Step End-to-End Engineering Harness for phieutro-clone.
  Consult at the start of any new feature, architectural change, or multi-step request to route
  between One-shot, grill-with-docs (7-step pipeline), or wayfinder.
---

# End-to-End Engineering Harness (`phieutro-clone`)

## Pre-Flight Decision Tree (Classify Diff Size First)

Before writing code on any new task, classify its blast radius and ambiguity:

1. **Small Diff (localized bugfix, minor UI tweak, clear single-module change)**:
   - Execute **One-shot** directly. Skip grilling.
   - Read the target directory's `AGENTS.md`, apply the matching path-scoped skill (`billing-and-vietqr`, `state-and-sync`, or `expo-screens-and-modals`), and verify strictly with `npm run lint:dir -- <subdir>` + `npm run test:dir -- <subdir>`.
2. **Large Diff / Complex Feature (new domain workflow, Supabase sync, multi-layer change)**:
   - Start at **Step 1** with [grill-with-docs](../grill-with-docs/SKILL.md) and walk the 7-Step Harness below.
3. **Multi-Session Foggy Effort (huge roadmap where the destination path isn't clear yet)**:
   - Route to [wayfinder](../wayfinder/SKILL.md) first to chart and resolve **Decision tickets** one session at a time, then merge back into **Step 3 (`to-spec`)** once the fog clears.

---

## The 7-Step End-to-End Pipeline

```text
[1. Thẩm vấn & DDD (grill-with-docs)]
             ↓
[2. Tạo mẫu song song (prototype)]
             ↓
[3. Đặc tả & Chia việc (to-spec → to-tickets)]
             ↓
[4. Nén ngữ cảnh (/compact — Smart Zone Gate)]
             ↓
[5. Thực thi tự hành (implement-spec, AFK)]
             ↓
[6. Review & Stacked Diffs (stacked-diffs + code-review + pr)]
             ↓
[7. Hồi tưởng & Siết chặt hệ thống (retro)]
```

### Step 1: Domain Interview & Ubiquitous Language ([grill-with-docs](../grill-with-docs/SKILL.md))
- Start from **The Why** (real user friction before technical implementation).
- Sharpen domain terms inline in `GLOSSARY.md` (avoid framework collisions; run **Scenario Testing** tables when choosing between candidate names).
- Respect **Chesterton's Fence** (understand via read-only `subsystem-mapper` before proposing removal) and record non-obvious trade-offs in `docs/adr/`.
- Obey human pacing overrides immediately (e.g., *"one question at a time"* / *"chỉ hỏi từng câu một"*).

### Step 2: Background Multi-Variant Prototyping ([prototype](../prototype/SKILL.md))
- While grilling continues, spawn a **background subagent** when UI feel or state behavior needs empirical validation.
- Build **multiple toggleable variants (Variant A / B / C)** so the human can feel & eliminate inferior UX fast.
- For subtle rendering/layout bugs, spin up an **automated visual/repro harness** (browser snapshot / pixel check / failing Vitest repro) rather than guessing.
- Commit validated prototypes to a throwaway `prototype/<slug>` branch as a primary source, never directly to `main`.

### Step 3: Technical Spec & DAG Slicing ([to-spec](../to-spec/SKILL.md) & [to-tickets](../to-tickets/SKILL.md))
- **`to-spec`**: Synthesize grilling, `GLOSSARY.md`, `docs/adr/`, test seams, extensive User Stories, Out of Scope, and prototype branch links into `.scratch/<feature>/spec.md` (or GitHub Issue).
- **`to-tickets`**: Slice the spec into vertical tracer-bullet tickets (`.scratch/<feature>/issues/NN-<slug>.md` or tracker sub-issues) with explicit `Blocked by` edges to maximize parallel subagent execution.

### Step 4: Context Compaction (`/compact` — Smart Zone vs. Dumb Zone)
- Keep Steps 1–3 in one unbroken context window *unless* approaching the **Dumb Zone (>120k–150k tokens)**.
- Once `to-spec` and `to-tickets` have persisted all decisions to disk/tracker, **recommend running `/compact`** (or [handoff](../handoff/SKILL.md) into a clean session) so Step 5 starts in the sharp **Smart Zone** with minimal context pressure.

### Step 5: Autonomous Execution ([implement-spec](../implement-spec/SKILL.md) — AFK Mode)
- Read the ticket DAG and dispatch parallel implementer subagents across the unblocked **frontier** (isolated branches/workspaces).
- Each implementer drives [tdd](../tdd/SKILL.md) + directory-scoped `npm run lint:dir -- <dir>` and `npm run test:dir -- <dir>`.
- Merge completed slices onto the integration branch, advance the frontier, and run two-axis [code-review](../code-review/SKILL.md) (**Standards** + **Spec**) before handback.

### Step 6: Stacked Diffs & Smell Review ([stacked-diffs](../stacked-diffs/SKILL.md), [code-review](../code-review/SKILL.md), [pr](../pr/SKILL.md))
- Split large integration branches into **Stacked Diffs**:
  1. **Two-way doors first** (reversible: `GLOSSARY.md`, pure utils, shared UI components, feature flags).
  2. **One-way doors last** (high-risk/irreversible: storage/DB schema migrations, destructive state changes).
- Hunt ecosystem & context-poisoning smells defined in `CODING_STANDARDS.md`: comment shields hiding workarounds, TypeScript `as` type-cheating, magic-string URL params, raw un-wrapped `fetch`, and gratuitous `useEffect`.

### Step 7: Retrospective & System Tightening ([retro](../retro/SKILL.md))
- Inspect session/subagent transcripts and human review feedback to produce three concrete upgrades:
  1. **Ratcheted Lint Rules** in `eslint.config.mjs` (tightened per directory or enforced on new code).
  2. **Comment Cleanup → ADRs** (convert architectural explanation comments into `docs/adr/NNNN-*.md` and delete comment bloat).
  3. **Skill & Steering Refinements** (update `plugins/phieutro-dev-kit/skills/*` and subdirectory `AGENTS.md`, keeping root `AGENTS.md` minimal).
