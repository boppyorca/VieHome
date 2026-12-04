---
name: state-and-sync
description: >-
  Workflow for modifying AppContext state transitions, AsyncStorage persistence, offline queues,
  or Supabase DB/RPC integration. Activate ONLY when working inside src/context/ or src/types/.
paths:
  - "src/context/**"
  - "src/types/**"
---

# State Machine & Sync Workflow (`src/context/` & `src/types/`)

## Scope
Only use this workflow when working inside `src/context/` or `src/types/`.

## Procedure
1. Read `src/context/AGENTS.md` (and `src/types/AGENTS.md` if touching `models.ts`).
2. Survey downstream consumers of modified `AppContextValue` methods using `ts_lsp_references` or a read-only subagent before changing contracts.
3. Enforce state-machine invariants across every transition (local or Supabase RPC):
   - **At most one `open` cycle** per occupied room.
   - **Freeze sent invoices**: Default tariff changes only recalculate `status === 'open' && !invoiceSent`.
   - **Reset `invoiceSent` on total change**: Editing meters (`saveMeterReading`) or room fees (`updateRoom`) that alter `totalAmount` must reset `invoiceSent = false`.
   - **Carry over `priorDebt`**: `openNextRoomCycle` sets `priorDebt = Math.max(0, totalAmount - paidAmount)` and updates `room.prevElectric` / `room.prevWater`.
   - **Deep-merge nested settings**: Always deep-merge `account.bank` and `account.notifications` during hydration or backup import.
4. Run **directory-scoped** verification ONLY:
   ```bash
   npm run lint:dir -- src/context
   npm run test:dir -- src/context
   ```
   If `models.ts` or `AppContextValue` types changed, also run `npm run typecheck`.
