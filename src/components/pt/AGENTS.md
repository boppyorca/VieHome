# `src/components/pt/` Rules — Shared Domain UI & Modals (Layer 4)

## Boundaries & Scoped Checks
- Never import from `@/app/*`.
- Scoped lint: `npm run lint:dir -- src/components/pt` (if props change, lint only the specific importing routes in `src/app/`).

## UI Pitfalls
- **`InvoiceImageCard.tsx` Fixed Light Palette**: Keep explicit light hex colors (`#FFFFFF`, `#0F172A`, etc.) regardless of dark mode so `react-native-view-shot` PNG exports always render crisp, printable white invoices.
- **QR Amount Rule**: Encode `remaining > 0 ? remaining : cycle.totalAmount` in `InvoiceImageCard` so partial payments generate a QR for the exact remaining balance.
- **Native Hardware Guards**: Always guard `expo-contacts` (`Platform.OS === 'web'`) and camera/media library permissions gracefully with manual text-entry fallback.
- **Confirmations on Web**: Use `<Modal>` sheets (`ActionSheets.tsx`) rather than multi-button `Alert.alert`, which drops button callbacks on `react-native-web`.
