# `src/types/` Rules — Domain Contracts (Layer 0)

- **Zero Imports**: `models.ts` must never import from `@/*`, `react`, `react-native`, or `expo-*`.
- **Snapshot vs Derived `RoomCycle` Fields**:
  - Snapshot inputs: `rent`, `extraFees`, `discount`, `priorDebt`, `residentsCount`, `prevElectric`, `currElectric`, `prevWater`, `currWater`, `trackWaterMeter`.
  - Derived totals: `extraFeesTotal`, `electricCost`, `waterCost`, `waterDrainageCost`, `waterVatCost`, `totalAmount`.
  - Any mutation of snapshot inputs MUST pass through `recalculateCycle(cycle, room, account)` in `src/utils/pricing.ts`.
- **Validation**: Changing `models.ts` widens impact across the whole app — run `npm run typecheck` and `npm run test:dir -- src/utils`.
