# INT-006 code-review fix 3 — SD-030 v9 full-rect band fallback (F2)

- Spec: INT-006 **Version 9**, commit `d4ae2d28c578221c34103ca95e94a0a9950855bb`,
  SHA-256 `085d917e66e84a1ab23851f51ffabdb8bfa29411dae8af2c4eb0c2ce585687c9` (`review-round9` PASS)
- Product commit: `15e6265450176abb02c975229dae6d30457771f5`
  (`fix: add full-rect quote-safe fallback for assistant Add placement`)
- Sealed `client.js` SHA-256: `5882b9ae1aa90e4924306d367c5f2ecaf5561b1aafb70f7feb40e009e4112513`
- Previous sealed SHA-256 (fix 2): `ccf458320812b4f3cbc6b2d03d27dc7e14b4fa23e95b7c80c25c1e4792c463a8`

## F2 — resolved by complete SD-030 candidate search

`assistantAddPlacement` now keeps the primary and right/left side candidates, then runs the
spec-v9 full-rect band fallback in deterministic order: below the clamped native band with gap
(`nativeBottom + 8`), above with gap (`nativeTop - 8 - P`), touching below (`nativeBottom`), then
touching above (`nativeTop - P`). Each candidate is horizontally centered/clamped within `B`
using `[B.left, B.right - W]` and accepted only when the full Add rect lies inside `B` and its
vertical interval has no positive overlap with the native band. Add hides only when primary,
side and all four band-fallback candidates fail.

- Tracked reproduction (`test/scroll.test.ts` SD-030 test, 800×200 clip, multi-line anchor
  `[0,11,30.25,28]`, B `{0,0,800,200}`, native band `[36,66]`, Add `127.2×37.5`) now asserts
  `{ left: 0, top: 74 }` (`below-gap`), full rect inside B and disjoint from the native rect;
  the partial-visibility case asserts `{ left: 0, top: 64 }`; clamped/tight true no-fit cases
  still hide.
- I-012 evidence runner mirrors the complete v9 candidate search and adds the explicit
  reproduced 800×200 regression (`I012_SD030_FULLRECT`): anchor `[0,11,30.25,28]`, B
  `{0,0,800,200}`, band `[36,66]`, placement `{left:0,top:74,kind:'below-gap'}`, full Add
  inside B, disjoint from native Quote, hittable, zero writes/sends. Its first-visible-line and
  grown-composer cases now assert the visible-band fallbacks instead of hiding.
- I-013 prior replay's run-owned assistant expected-position helper was updated for the complete
  SD-030 v9 candidate search (authorized by SD-027/I-013); prior 88 cases still pass.
- Live runner expected spec hash updated to v9 (`085d917e…`).

## Gates on `15e6265` / spec v9 / sealed `5882b9ae…`

- T-011 `npm run check && npm run build && npm test`: **138/138** pass, 0 fail/skipped/todo (`t011.log`)
- I-012 offline integrated runner: **18/18** pass, 0 fail/skipped/todo (`i012.log`)
- I-013 prior-behavior replay: **88/88** pass, sealed digest verified (`i013/runner.log`, `i013/prior-*.log`)
- I-014 live acceptance: **61/61** pass, exit 0, cleanup PASS (`live/reviewer-live-f2-cr-head.*`)
  — active 3080 GUI/profile/main checkout unchanged; isolated host/profile/port removed;
  documented non-plugin DSH asset 404s only.

## Open non-blocking items

Review r3 left only LOW/NIT/INFO items open after F2 (placement edge F3, stale click F4,
observer JSDoc, 404 documentation, MIT notice, README, evidence/spec status notes, size advisory,
geometry-unstable PDF/Office residual, helper-branch coverage). No MEDIUM+ items remain.
