# `src/app/` Rules — Expo Router Leaf Screens (Layer 5)

## Boundaries & Scoped Checks
- Every file in `src/app/` is a route/layout (`export default` component). Put reusable components, hooks, and domain logic outside `src/app/`.
- Scoped lint: `npm run lint:dir -- src/app/<group>` (e.g., `npm run lint:dir -- src/app/collect` — never lint all screens when editing one route group).
- Run `npm run typecheck` if adding, renaming, or changing route params (`typedRoutes: true`).

## Routing & Screen Pitfalls
- **House Filter Consistency**: Every screen filtering by `selectedHouseId` (`'all' | 'unassigned' | houseId`) MUST handle `'unassigned'` (`if (selectedHouseId === 'unassigned' && r.houseId !== null) return false`), including `collect/walk.tsx`.
- **No Inline Tariff Math**: Never compute electricity/water/invoice totals inline in screens; always read `RoomCycle` fields or call helpers from `@/utils/pricing`.
- **Web Sharing Fallbacks**: Guard `ViewShot.capture()` + `Sharing.shareAsync()` on `Platform.OS === 'web'` and direct Web users to Zalo text copy or `.xlsx` download.
