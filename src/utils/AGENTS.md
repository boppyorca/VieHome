# `src/utils/` Rules — Billing Math, VietQR & Platform Adapters (Layer 2)

## Boundaries & Scoped Checks
- Allowed imports: `@/types/*`, `@/constants/*`, and sibling `./*` files. Never import `@/context/*`, `@/components/*`, or `@/app/*`.
- Scoped lint: `npm run lint:dir -- src/utils`
- Scoped test: `npm run test:dir -- src/utils` (runs pure Vitest suite in <300ms; do NOT run unrelated screen/component suites).

## Domain Invariants & Pitfalls
- **Tariff & Completeness (`pricing.ts`)**:
  - `currReading === null || currReading < prevReading` evaluates to `0` cost (never negative).
  - `isCycleMeterComplete` requires `currElectric >= prevElectric`, and requires `currWater >= prevWater` iff `room.trackWaterMeter && effectiveWaterMode !== 'flat'`.
  - Room overrides only override mode + scalar rate (`electricRateOverride`, `waterRateOverride`, `flatWaterFeeOverride`); tiered tables, `electricPerCapita`, and drainage/VAT percentages always read from `AccountSettings`.
- **VietQR (`vietqr.ts`)**:
  - `sanitizeVietQrAddInfo` must strip Vietnamese diacritics (`đ/Đ -> d/D`), strip non-`[a-zA-Z0-9 \-]`, and slice to `<= 50` chars.
  - `resolvePayoutBank` must fall back to `account.bank` if `house.useCustomBank` is true with a blank `bankAccountNumber`.
- **Expo SDK 58 FileSystem (`excelExport.ts`)**:
  - Use the modern `File` / `Paths.cache` class API (`new File(Paths.cache, fileName)` + `outFile.write(base64, { encoding: 'base64' })`), never deprecated `writeAsStringAsync`. Branch `Platform.OS === 'web'` to `XLSX.writeFile`.
- **Notifications (`notifications.ts`)**:
  - Clamp monthly trigger `day` to `1..28` so February never drops reminders, and guard `expo-notifications` calls on `Platform.OS === 'web'`.
