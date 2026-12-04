# Issue Tracker: Local Markdown

Specs, implementation tickets, and wayfinder maps for this repo live as markdown files in `.scratch/` (switchable to GitHub/GitLab Issues anytime via `/setup-matt-pocock-skills`).

## Conventions

- One feature per directory: `.scratch/<feature-slug>/`
- Master spec (`to-spec`): `.scratch/<feature-slug>/spec.md`
- Implementation tickets (`to-tickets`): one file per vertical-slice ticket at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01` in dependency order (never a single combined tickets file)
- Blocking edges: `Blocked by: 01, 02` or `Blocked by: None (can start immediately)`
- Triage/execution status: `Status: ready-for-agent | claimed | resolved`

## Wayfinding operations (`/wayfinder`)

- **Map**: `.scratch/<effort>/map.md` (`Destination`, `Notes`, `Decisions so far`, `Not yet specified`, `Out of scope`).
- **Decision tickets**: `.scratch/<effort>/issues/<NN>-<slug>.md` with `Type: research | prototype | grilling | task` and `Status: open | claimed | resolved`.
- **Frontier**: open, unblocked, unclaimed decision tickets in numeric order.
