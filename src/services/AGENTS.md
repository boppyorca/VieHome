# src/services — Cloud & External Integrations

- **No raw `fetch` in UI**: All Supabase queries, RPCs, Edge Function invocations (`meter-ocr`), and Storage uploads (`meter-proofs`) live here.
- **Unconfigured Fallback**: `getSupabaseClient()` returns `null` when `EXPO_PUBLIC_SUPABASE_URL` or `EXPO_PUBLIC_SUPABASE_ANON_KEY` is unset so Offline / Demo mode keeps working.
- **Proof Storage Retention**: `uploadMeterProofAndCleanup()` stores compressed JPEGs under `<userId>/<roomId>/<cycleId>_<meterType>.jpg` and keeps at most 12 objects (6 cycles) per room.
