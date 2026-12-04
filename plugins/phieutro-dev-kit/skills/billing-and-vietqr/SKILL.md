---
name: billing-and-vietqr
description: >-
  Workflow for modifying electricity/water tariffs, EVN/HCMC/Hanoi tiers, VietQR URL/memo generation,
  or Excel revenue export. Activate ONLY when working inside src/utils/ or src/constants/banks.ts.
paths:
  - "src/utils/**"
  - "src/constants/banks.ts"
---

# Billing, VietQR & Export Workflow (`src/utils/`)

## Scope
Only use this workflow when reading or modifying files in `src/utils/` or `src/constants/banks.ts`.

## Procedure
1. Read `src/utils/AGENTS.md` first.
2. Use `ts_lsp_references` on any modified function (`calculateElectric`, `calculateWater`, `recalculateCycle`, `buildVietQrImageUrl`) to verify callers before changing signatures.
3. Preserve billing invariants:
   - Null or `< prevReading` meter readings return `0` cost.
   - `sanitizeVietQrAddInfo` strips Vietnamese diacritics (`đ/Đ -> d/D`), strips non-`[a-zA-Z0-9 \-]`, and caps length at `50` characters.
   - `excelExport.ts` uses Expo SDK 58 `File` / `Paths.cache` on native and `XLSX.writeFile` on Web.
4. Add or update unit tests in `src/utils/__tests__/`.
5. Run **directory-scoped** verification ONLY:
   ```bash
   npm run lint:dir -- src/utils
   npm run test:dir -- src/utils
   ```
   Run `npm run typecheck` only if exported parameter or return types changed.
