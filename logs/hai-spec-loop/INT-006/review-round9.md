# INT-006 spec review — round 9

**Role:** SPEC_REVIEWER (fresh independent reviewer; round 9; writer summary not used).
**Verdict: PASS**
**Spec reviewed:** `spec.md` INT-006 **Version 9**, lines 486–661; full SHA-256
`085d917e66e84a1ab23851f51ffabdb8bfa29411dae8af2c4eb0c2ce585687c9`; preserved prefix
lines 1–484 SHA-256
`29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`; merged sibling
INT-007 lines 662–776 SHA-256
`a2e0231115fd761abb4b55249d398c0a83324e0db0222ee2d039ca9cad10deea`
(byte-identical to the source spec / HEAD).
**State:** `.hai/state.yaml` SHA-256
`c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`,
`captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`; validator: `valid: 7 intents,
16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved
actions, 32 evidence, 0 open questions`.
**Authority:** INT-006 (state 306–310), DEC-015 (312–314), INS-012/INS-013 (315–321),
H22/H23 (181–190); prior INT-001–INT-005 contracts in lines 1–484; merged sibling
INT-007 owns the DSH 0.3 PreviewFrame wrapper/Office compatibility.

## Verified workspace, preservation, and status

- `python3 /home/rohan/.dsh/harness/skills/hai-build-loop/scripts/worktree.py verify
  --worktree-root "$PWD"` before and after: source_root
  `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`, worktree_root
  `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`,
  branch `hai/INT-006-scroll-popup`, base_commit
  `eb097dc95e569b7c1e062c511d6358cb03c0ac31`; `source_changes: []` both times.
- HEAD is `3ebf81b` (`test: extract pending overlay transitions and stabilize scroll wait`);
  worktree status is `M spec.md` only. The v9 delta is 15 changed lines
  (`git diff --numstat`: 15/15), all inside INT-006 lines 488–660; prefix 1–484 and
  merged INT-007 662–776 hashes independently confirmed, `git diff --check` clean.
- `.hai/state.yaml` bytes unchanged (`c116ca1c…`); INT-006 pins
  (`sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256`) 2/2 OK. Installed DSH remains
  `0.3.0-rc.5`; native `text-selection.ts`/`text-interaction.ts` hashes remain
  `98c65496…` / `d01a4ebb…`.
- **Product/test status:** product/test changes from PR fix commits are present at HEAD
  (`client.js` `ccf45832…`, `src/selection.ts` `40ce5bff…`, `src/client.tsx`
  `a8bc6eb1…`, `test/scroll.test.ts` `4cfb2d2c…`). They implement the v8 F2-open behavior:
  `assistantAddPlacement` still has only primary + side candidates, and
  `test/scroll.test.ts` still locks `multi.placement === null` / `partial.placement === null`.
  The v9 complete band fallback is **not yet implemented or sealed**; the current sealed
  `client.js` and all prior T-011/I-012/I-013/I-014 gate results are v8/F2-open evidence
  and must be updated/re-run after implementation. This is a spec-only PASS; no build gate
  is claimed green here.

## PR #13 F2 (blocking) — resolved by v9

- **What F2 required:** extend the assistant-chat candidate search so a still-valid,
  partially visible selection keeps Add whenever any full Add rect fits inside `B` disjoint
  from the native band; the reproduced case was 800×200 clip, anchor
  `[0,11,30.25,28]`, `B {0,0,800,200}`, clamped native band `[36,66]`, Add `127.2×37.5`,
  with 134 px free below the band but primary top `-34.5` and side top `-9.5` hiding Add.
  The alternative to narrow R-025/R-026/R-029 was not used.
- **v9 SD-030 (line 557) now specifies:** after primary and side, a deterministic full-rect
  band fallback in order below with gap (`top = nativeBottom + G`), above with gap
  (`top = nativeTop - G - P`), touching below (`top = nativeBottom`), touching above
  (`top = nativeTop - P`); each horizontally centered on the anchor and clamped within
  `B` using `[B.left, B.right-W]`; accepted only if the full Add rect lies inside `B`
  (edges may touch `B`) and its vertical interval is disjoint from `Nb`. Step (4) allows
  hiding only if primary, side and all four fallbacks fail. The spec states the candidate
  set is complete for full-rect placements inside `B` disjoint from `Nb` whenever
  `W<=B.width`, with the touching-boundary candidates as the extreme positions, and that
  the reproduced 800×200 case must show Add.
- **Consistency updates verified:** R-025 (500), R-026 (501), R-029 (504), SD-023 (550),
  SD-026 (553), SD-027 (554: prior expected-position helper mirrors the complete
  fallback), UC-037 (567), UC-041 (571), UC-042 (572), I-012 (580: includes the reproduced
  800×200 case and requires band-fallback Add), I-013 (582), I-014 (616) and G-INT006-3
  (660) all now define no-fit by SD-030's complete candidate search and require Add
  whenever a full rect fits. F-022, the manual checklist and G-INT006-2 remain consistent
  by reference to SD-030's safe-placement rule; no remaining primary+side-only no-fit
  wording exists in INT-006.
- **No contradiction with preserved prior contracts:** SD-027/I-013 keep the 88 prior cases
  and the INT-004 `start-inside-glyph` / INT-005 `katex-whole` Add/editor/quote cases
  required; the authorized helper change only mirrors SD-030, and side/preview geometry
  remains unchanged. No prior assertion count or negative control is weakened.

## Independent F2 geometry / completeness probe

Probe: `logs/hai-spec-loop/INT-006/probe-r9-sd030-f2.py` → `.log` (read-only, ignored).

- Reproduced F2 case: `native band = [36,66]`; primary/side fail as F2 stated; band
  fallback returns `below-gap` at `{left: 0, top: 74}` (Add rect `[0,74,127.2,111.5]`,
  inside `B`, vertical gap 8 below the band). Add is shown, not hidden.
- Completeness: 20,000 random `B`/anchor/size cases with `W<=B.width` compared the v9
  candidate search against the analytic existence condition (above room
  `nativeTop-P >= B.top` or below room `nativeBottom+P <= B.bottom`): **0 mismatches**.
- Touching-only case (`B 800×80`, anchor `[0,48,30,60]`, band `[10,40]`, Add
  `127.2×37.5`): only `touch-below` at top 40 fits; accepted, confirming the touching
  candidates are usable. NIT below records the semantic tense around "disjoint".

## Findings

### N-INT006-R9-1 — NIT (non-blocking; wording, touching vs "disjoint")

- **Category:** spec clarity / internal wording tension (not a behavioral blocker).
- **Evidence:** SD-030 enumerates touching-band candidates whose intervals share the band
  boundary (`touch-below` top = `nativeBottom`; `touch-above` bottom = `nativeTop`), while
  the acceptance clause and completeness sentence say the vertical interval is
  **"disjoint"** from `Nb`. Strictly computed closed intervals meet at that boundary;
  the existing tests' overlap helper is strict positive-area (`a.top < b.bottom && ...`),
  and product `fits` already uses `<=`, so the intended meaning is no positive-area
  overlap / zero-area edge contact allowed.
- **Impact:** A literal strict-disjoint reading would reject the newly enumerated
  touching candidates and make the completeness sentence unsound; however, the explicit
  four-candidate enumeration and the "touching" wording make intent recoverable, and the
  existing implementation/test predicate already accepts boundary contact. No required
  behavior is ambiguous in practice; no new blocking evidence.
- **Block/defer:** defer (non-blocking).
- **Correction:** optionally replace "vertical interval is disjoint from `Nb`" with
  "whose vertical interval does not overlap `Nb` (zero-area edge contact allowed)" in
  SD-030 (and the corresponding requirement sentences) if another spec revision occurs.

### Inherited non-blocking items

Prior round 1–8 WARN/NITs (F-INT006-18/19/20, W-INT006-R6-1, N-INT006-R6-1, earlier
F-INT006-04..13 etc.) remain non-blocking; no new blocking evidence was found. W-INT006-R6-2
remains resolved. (The prior `test/scroll.test.ts:956,961` no-fit assertions are product
work for the builder now that v9 requires the fallback; they are not a spec contradiction
because T-011/SD-030 update the expectation.)

## Trace coverage

| Authority | Spec coverage | Result |
|---|---|---|
| INT-006 (`state.yaml:306–310`) | R-025–R-029; F-022–F-024; UC-037–UC-042; G-INT006-1..3 | Covered; scroll liveness, complete candidate search, edge/glyph visibility and prior preservation are consistent. |
| DEC-015 (`312–314`) | R-025–R-029; SD-023–SD-030 | Covered; no dismissal on scroll, hidden-not-dismissed no-fit and native Quote neutrality remain coherent; complete fallback matches "stay available". |
| INS-012 (`315–318`) | T-011; I-012–I-014; G-INT006-1..3 | Covered; required live chat/Code/Plain/Markdown plus offline/prior replay and deferred live PDF/Office; I-012/I-014 include the full-rect fallback case. |
| INS-013 (`319–321`) | Non-goals; G-INT006-4 | Covered; delivery/version-bump authority unchanged. |
| H22/H23 (`181–190`) | Purpose/scope; native Quote evidence | Covered; no new human escalation needed. |
| Prior INT-001–INT-005 contracts | Prefix bytes; SD-027/I-013 88/88; prior edge cases | Prefix hash matches; prior assertions and `start-inside-glyph`/`katex-whole` cases preserved. |
| Merged INT-007 section | Lines 662–776 | Byte-identical to source/HEAD; preserved. |
| PR #13 F2 | SD-030; R-025/R-026/R-029; SD-023/026/027; UC-037/041/042; I-012/013/014; G-INT006-3 | Resolved; reproduced 800×200 case returns Add via `below-gap` fallback; no narrowing alternative. |

## PASS evidence

- Spec v9 resolves the round-9 F2 SPEC_BLOCKER: the assistant-chat candidate search now
  includes a deterministic full-rect band fallback (below/above with gap and touching),
  with full-rect-in-`B` + vertical-band-disjoint acceptance, complete-search claim for
  `W<=B.width`, and hide only when primary, side and all four fallbacks fail. All affected
  requirement, decision, use-case, I-012/I-013/I-014 and gate text is aligned; the
  reproduced 800×200 case yields a valid Add placement (`{left:0, top:74}`) and 20,000
  random completeness checks had zero mismatches.
- Verified preservation: full spec hash `085d917e…`; prefix `29d01c17…`; merged INT-007
  `a2e02311…`; state `c116ca1c…` valid; pins 2/2; worktree verify `source_changes: []`
  before/after; no `.hai`, devlogs, package, dependency/peer, DSH, product, test or
  underlying source edits by this reviewer; no commit/push.
- No unresolved HUMAN_ESCALATION or SPEC_BLOCKER remains. Only the non-blocking
  wording NIT N-INT006-R9-1 is recorded.
- **Spec-only caveat:** the v9 fallback still needs builder implementation, updated
  `test/scroll.test.ts` expectations, rebuild/reseal of `client.js`, and fresh
  T-011/I-012 (and affected I-013/I-014) gates on the new sealed digest before PR #13's
  F2 can be marked fixed.

## Probe artifacts

- `logs/hai-spec-loop/INT-006/probe-r9-sd030-f2.py` — read-only v9 geometry/completeness probe.
- `logs/hai-spec-loop/INT-006/probe-r9-sd030-f2.log` — output: F2 placement, 20,000-case
  completeness (0 failures), touching-only case.
- `logs/hai-spec-loop/INT-006/pr-review-f2-fixes.md` — writer revision summary.

No tracker writes; no commit/push.
