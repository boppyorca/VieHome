---
name: grill-with-docs
description: >-
  Relentless design & DDD domain-modeling interview before any large feature or complex diff.
  Sharpens The Why, updates GLOSSARY.md via scenario testing, respects Chesterton's Fence,
  records ADRs in docs/adr/, and optionally dispatches background multi-variant prototypes.
---

# Grill With Docs (Step 1 of Harness)

Read and apply both [grilling](../grilling/SKILL.md) and [domain-modeling](../domain-modeling/SKILL.md) simultaneously, enhanced with the five rules below:

## 1. Lead with "The Why" (Problem Space Before Technical Locks)
- Explore the real user pain point, workflow friction, and motivation before locking in schemas or UI shapes. Leave room for creative, simpler domain solutions.
- Dispatch read-only `subsystem-mapper` / `research` subagents in the background to look up codebase facts — **finding facts is your job; making decisions is the user's job**.

## 2. Ubiquitous Language & Scenario Testing (`GLOSSARY.md`)
- Read `GLOSSARY.md` first. Challenge fuzzy, overloaded, or conflicting terms immediately.
- Avoid words that collide with framework primitives (e.g., prefer `Invoice Image Card` or `Fee Line` over bare `Component` or `Item`).
- **Scenario Testing Table**: Whenever two or more candidate terms compete (e.g., `Billing Period` vs `Room Cycle` vs `Monthly Ledger`), present a brief markdown comparison table showing real natural-language sentences in Vietnamese/English using each candidate so the human can pick the crispest term.
- Update `GLOSSARY.md` **inline immediately** as each term settles (follow [GLOSSARY-FORMAT.md](../domain-modeling/GLOSSARY-FORMAT.md)).

## 3. Chesterton's Fence & ADRs (`docs/adr/`)
- **Chesterton's Fence**: Never propose deleting or rewriting existing logic/invariants (e.g., `RoomCycle` snapshot fields or `invoiceSent` freeze behavior) until you have verified *why* it exists in code and `AGENTS.md` / `docs/adr/`.
- When a decision is **hard to reverse**, **surprising without context**, and **born of a real trade-off**, write a concise ADR in `docs/adr/NNNN-<slug>.md` (follow [ADR-FORMAT.md](../domain-modeling/ADR-FORMAT.md)).

## 4. Parallel Background Prototyping
- If a frontier question depends on *"how does this feel in the UI?"* or *"does this state transition feel right?"*, offer to spawn a background subagent running [prototype](../prototype/SKILL.md) (building toggleable Variant A / B / C) while the grilling conversation continues uninterrupted.

## 5. Human-in-the-Driver's-Seat Pacing
- By default, ask the current unblocked frontier of questions in numbered `❓ Q1 / ➡️ Recommended` format.
- **Immediate Pacing Override**: If the user says *"one question at a time"* / *"chỉ hỏi từng câu một"*, switch strictly to asking **1 single question per turn** until instructed otherwise.
- Stop grilling immediately whenever the user declares alignment is sufficient and ready for [to-spec](../to-spec/SKILL.md).
