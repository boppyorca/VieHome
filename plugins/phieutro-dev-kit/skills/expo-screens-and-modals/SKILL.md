---
name: expo-screens-and-modals
description: >-
  Workflow for adding or modifying Expo Router screens, navigation tabs, shared modals, or ViewShot cards.
  Activate ONLY when working inside src/app/ or src/components/pt/.
paths:
  - "src/app/**"
  - "src/components/pt/**"
---

# Expo Screens & Modals Workflow (`src/app/` & `src/components/pt/`)

## Scope
Only use this workflow when working inside `src/app/` or `src/components/pt/`.

## Procedure
1. Read `src/app/AGENTS.md` or `src/components/pt/AGENTS.md`.
2. Keep `src/app/` strictly for route files (`export default` screen/layout components); put reusable modals/cards in `src/components/pt/`.
3. Check cross-platform guards:
   - Never use multi-button `Alert.alert` for destructive/confirmation actions (broken on `react-native-web`); use `<Modal>` sheets (`ActionSheets.tsx`).
   - Guard `ViewShot` + `Sharing`, `expo-contacts`, and `expo-notifications` when `Platform.OS === 'web'`.
   - Keep `InvoiceImageCard.tsx` on a fixed light palette for crisp PNG exports.
   - Ensure every house-filtered list handles `selectedHouseId === 'unassigned'`.
4. Run **directory-scoped** lint ONLY on the touched route group or component folder:
   ```bash
   npm run lint:dir -- src/app/<group>
   ```
   Run `npm run typecheck` only when route filenames, params, or shared component props change.
