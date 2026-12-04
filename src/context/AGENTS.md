# `src/context/` Rules — State Machine & Sync (Layer 3)

## Boundaries & Scoped Checks
- Allowed imports: `@/types/*`, `@/constants/*`, `@/utils/*`. Never import `@/components/*` or `@/app/*`.
- Scoped lint: `npm run lint:dir -- src/context`
- Scoped test: `npm run test:dir -- src/context` (widen to `npm run typecheck` only if `AppContextValue` or `AddOrUpdateRoomInput` signatures change).

## State-Machine Invariants & Pitfalls
1. **Single Open Cycle Invariant**: At most ONE `status === 'open'` cycle may exist per occupied room. `addRoom`, `reletRoom`, `openNextRoomCycle`, `archiveRoom`, and `vacateRoom` must close any prior open cycle.
2. **`invoiceSent` Freeze & Reset**:
   - `updateAccount` and `refreshUnsentCycleUtilityRates` must ONLY recalculate `status === 'open' && !c.invoiceSent` cycles; sent invoices stay frozen when default tariffs change.
   - If a room edit (`updateRoom`) or meter edit (`saveMeterReading`) changes `totalAmount` on an already-sent open cycle, reset `invoiceSent = false` and surface a resend warning.
3. **`priorDebt` & Meter Rollover**:
   - `openNextRoomCycle` rolls `currElectric ?? prevElectric` and `currWater ?? prevWater` into `room.prev*`, sets `priorDebt = Math.max(0, totalAmount - paidAmount)`, and immediately runs `recalculateCycle`.
   - `reletRoom` always starts a new tenant with `priorDebt: 0`.
4. **Hydration & Backup Deep-Merge**: Both initial `AsyncStorage` hydration and `importBackupJson` must deep-merge nested `account.bank` and `account.notifications` objects so partial payloads never wipe nested keys.
5. **React 19 State Persistence**: Compute the next snapshot deterministically before or inside a serialized queue rather than relying on `setState` updater side-effect timing.
