# KisanVoice 2.0 — Code0 development log

## 1. How a crop cycle is saved

**Task.** Trace a farmer’s planting record from the **Plant Crop** form to the history shown when the farm reopens.

**Finding.** The form in [Farms.tsx](../frontend/src/pages/Farms.tsx) calls [farmApi.ts](../frontend/src/services/farmApi.ts) to send `POST /api/v1/plots/:plotId/cycles`. The [Express route](../server/src/routes/cycle.routes.ts) validates the request and checks that the farmer owns the plot before creating the cycle. Reopening the farm calls `GET /api/v1/farms/:farmId/history`, and the UI displays each cycle under its plot.

**Observed result.** After saving a Potato planting, the UI showed “Crop cycle saved” and listed Potato under South plot with the sowing date `2026-10-13`. Verification across a fresh login is pending.

## 2. How the logout test checks token revocation

**Task.** Determine whether a farmer’s existing token still grants profile access after logout.

**Finding.** In [auth.test.ts](../server/tests/auth.test.ts), the logout test saves the registration token, uses it to log out, then sends that same token to `GET /api/v1/auth/me`. It checks the response with `expect(meAfterLogout.status).toBe(401)`. Reusing the token matters because a request with no token would also return `401`.

**Verification.** The earlier Vitest run (`server/` `npm test`) reported all 12 authentication tests passing in `tests/auth.test.ts` (including logout token revocation). To re-run just that file from `server/`, run `npm test -- tests/auth.test.ts`.

## 3. Correcting acreage labels on My Farms

**Status.** Fixed in code and verified with build/lint. Live browser check of the updated Hindi and English labels is pending.

**Observed issue.** The English farm summary displayed “2 acres”, while each one-acre plot displayed “1 acres”.

**Fix applied.** Added a `formatArea(acres, hi)` helper in [Farms.tsx](../frontend/src/pages/Farms.tsx) that renders `"1 acre"` when the value is `1` and `"acres"` for other values (including decimals), while preserving the Hindi wording (`"एकड़"`). Used it across farm cards, the farm header summary, and plot cards.

**Build verification.** `npm run build` (`tsc -b && vite build`) and `npx eslint src/pages/Farms.tsx` both passed with exit code `0`.

**Manual acceptance check.** Open the two-acre demo farm after refreshing (`F5`). Confirm that the farm summary reads “2 acres” and each one-acre plot reads “1 acre”. Switch to Hindi (`हिन्दी`) and verify both labels render with “एकड़”.
