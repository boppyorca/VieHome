# Domain Docs

How engineering skills consume this repo's domain model (`single-context` layout).

## Before designing, writing specs/tickets, or reviewing

1. Read **`GLOSSARY.md`** at the repo root and use its exact canonical terms (avoiding listed `_Avoid_` synonyms).
2. Read **`docs/adr/`** for any ADR touching the subsystem you are modifying. Respect Chesterton's Fence: surface ADR contradictions explicitly rather than silently overriding them.
3. Update `GLOSSARY.md` inline and add numbered `docs/adr/NNNN-<slug>.md` records via `domain-modeling` / `grill-with-docs` only when genuine domain concepts or hard-to-reverse trade-offs crystallize.
