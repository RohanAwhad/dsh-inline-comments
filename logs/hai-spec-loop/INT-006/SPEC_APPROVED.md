# SPEC_APPROVED — INT-006 · Scroll-stable Add comment action

Independent spec reviewer verdict: **PASS** (round 4, spec Version 4). Round 1 failed on three spec blockers (prior replay client-id adaptation, historical sealed-client SHA constants, and the adapted UC-002 scroll-visibility assertion), corrected in Version 2; build-review routing then produced Version 3 (rendered-case Chrome-for-Testing authorization and the single stale INT-004 chip negative control), which failed round 3 on the live PDF/Office browser API, corrected in Version 4. Full reviews: `review-round1.md` through `review-round4.md`.

## Handoff facts

- Workspace: `source_root=/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`; `worktree_root=/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup`; `branch=hai/INT-006-scroll-popup`; `base_commit=eb097dc95e569b7c1e062c511d6358cb03c0ac31` (see `workspace.json`).
- Session: `session-d1e4ef6b-ade7-4cdb-994f-85a0cdca9afa`.
- Authority: `.hai/state.yaml` SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`, captured through `2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425`; INT-006 with DEC-015, INS-012, INS-013; evidence H22/H23. Validator: `valid: 7 intents, 16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions`.
- Spec: `spec.md` SHA-256 `5893b56e3aecc8c88ccdcf0b466d39466887cb8eb5001d26a7b9be176fb5647c`, 658 lines; INT-006 Version 4 at L486–L658; prefix L1–L484 SHA-256 `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed` equals `HEAD:spec.md`.
- Installed host/tooling: DSH `0.3.0-rc.5`; default Node `v24.24.0`; prior-replay Node `v24.21.0` at `/home/rohan/.local/share/mise/installs/node/24.21.0/bin`; Chrome `/usr/bin/google-chrome` `144.0.7559.96`; verified Chrome-for-Testing `/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome` `148.0.7778.96` SHA-256 `adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f`; Linux.
- Pins: `logs/hai-spec-loop/INT-006/pins.sha256` verifies the installed rc.5 native `useTextInteraction` substring and `message-quotes` bundle; staging probe records missing legacy pin reconstruction constraints.
- Fixture-deps: reconstructed at `logs/hai-build-loop/M1-r1/fixture-deps/node_modules`; 86 files verify against `logs/hai-spec-loop/INT-005/fixture-deps.sha256`, tree digest `3c38f7fc2404c588935e441afaa8273abb0808c6541a7d7ec028051e1c61ca28`.

## Scope and trace

- R-025: valid scrolling selection keeps exactly one Add, visible/hittable when any selected passage is visible and re-anchored to live visible geometry; unrelated scroll does not move/dismiss it.
- R-026: wholly clipped selection hides Add without dismissing pending state; scroll-back restores it without a new gesture; partial visibility stays anchored.
- R-027: dismiss only on invalid selection/owner surface changes, content/visibility/zoom/mode/file/tab/session/body/reload/resize invalidation; stale Add is inert and scroll-back cannot revive a dismissed selection.
- R-028: preserve all prior exact quote/source, editor/draft, chip, wire/restore, exclusions and no-panel behavior; scroll/placement refresh has no write/send/selection side effects.
- R-029: native Quote text neutrality and listener/popup lifecycle cleanup; capture-phase/rAF/no-polling mechanics are agent-owned SD-025 choices.
- Trace: R-025–R-027 → INT-006/DEC-015; R-028 → DEC-015/INS-012 plus prior R-003–R-020; R-029 → INT-006/DEC-015/INS-012; delivery → INS-013. No new ASM; unchanged ASM-001 is the only soft residual.

## Tests and gates

- `T-011`: `npm run check && npm run build && npm test` — strict types, fresh built `client.js`, 107 existing baseline tests plus new scroll/observer/pending/geometry/invalidation tests, zero skips/todos.
- `I-012`: `node --test --test-reporter=tap logs/hai-build-loop/INT-006-scroll.test.mjs` — reviewer-owned offline integrated browser runner for UC-037–UC-040 and plugin-side UC-041; real pointer drags, real client/editor/draft, no live model/Send/HTTP server.
- `I-013`: `bash logs/hai-build-loop/INT-006-prior-behavior.sh` — run-owned replay of all prior suites against sealed `INT006_CLIENT_SHA256`: 4/7 + 5/4/18/6 + 8×2 (rc2/rc5) + 16 + 12 = 88 cases, zero fail/cancel/skip/todo. Authorized run-owned-copy-only adaptations: Linux/environment paths and network wrapper, client-id assertion `@local/dsh-inline-comments` → `@rohanawhad/dsh-inline-comments`, historical INT-004/INT-005 `SEALED_CLIENT_SHA256` constants to `INT006_CLIENT_SHA256`, missing legacy pin reconstruction with hash/shape checks, Chrome-for-Testing 148 for the 16 rendered cases (API/hash verified; documented shim fallback), the one stale INT-004 chip negative replaced by a genuine ordinary-button negative (other 15 tests unchanged), and the single contracted UC-002 scroll step (hidden/not-hittable pending, scroll-back restoration). All behavior-preserving assertions retained; diffs/hashes recorded.
- `I-014`: `INT006_LIVE=1 CHROME_BIN=/usr/bin/google-chrome INT006_CFT_CHROME=/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome node logs/hai-build-loop/INT-006-live.mjs` — env-gated headless Playwright live verification on an isolated real DSH `0.3.0-rc.5` host/profile/port with sealed worktree client, real pointer selection, chat/document-preview scroll, offscreen hide/restore, invalidation, native Quote neutrality, minimal model calls, zero comment Send/pre-Save writes, full cleanup; PDF/Office checks use the hash-verified Chrome-for-Testing 148 browser (or documented SD-029 fallback shim); never part of `npm test`.

## Manual use cases

- UC-037: chat scroll with visible selection keeps one anchored Add, editor quote/source and no pre-Save write/Send.
- UC-038: sidebar preview scroll (code/plain/Markdown/PDF/Office, active dock and visible float) keeps one anchored Add and exact location.
- UC-039: scroll wholly offscreen hides Add without dismissal; scroll back restores the same pending action; partial visibility remains anchored.
- UC-040: selection/owner/content/visibility/zoom/mode/resize invalidation dismisses; stale click inert; fresh selection works.
- UC-041: native Quote text unchanged; plugin-side preservation of prior editor/Save/Edit/codec/restore/exclusions and listener cleanup.
- UC-042: live env-gated run on isolated DSH 0.3.0-rc.5 host with cleanup and sanitized evidence.

## Done gates

1. `G-INT006-0` — spec: worktree identity, valid state, preserved prefix/hashes, fresh independent spec PASS.
2. `G-INT006-1` — M1 unit/component: T-011 green on fresh sealed client, no dependency/version/DSH/API/storage changes.
3. `G-INT006-2` — M1 integration/preservation: I-012 + I-013 green on the same sealed client, 88 prior cases including rendered 8/8 rc2 + 8/8 rc5 and INT-004 16/16, recorded adaptations, offline/cleanup.
4. `G-INT006-3` — M1 live acceptance: I-014 green on isolated headless DSH `0.3.0-rc.5` host, live PDF/Office checks on hash-verified Chrome-for-Testing 148 (or documented fallback shim), native Quote unchanged, cleanup; final reviewer PASS (not warning-only).
5. `G-INT006-4` — delivery: draft PR via `draft-pr-workflow`, then code-review and babysit subagents through merge to main; lead bumps package version after both bug-fix PRs merge.

## Non-blocking findings / follow-up map

F-INT006-04..13 (WARN/NIT) are disclosed across `review-round2.md`/`review-round3.md`/`review-round4.md`: delivery wording, R-029 trace overstatement, page/window scroll test coverage, INT-003 pin-fallback naming, sibling R-021–R-024 references, Linux `cp -cR` staging clarity, two current fixture old-id mentions, conditional CfT hash-check wording, and live fallback terminology. Not filed in the tracker (no tracker-write authorization for this spec pass); recorded here for build/PR follow-up. They do not block any mandatory gate.

## Reviewer PASS evidence

Round 4 independently verified worktree identity, state validator/captured-through, prefix and spec hashes, 107/107 baseline tests, both pins, prior branches/counts (88), old-pin fallback feasibility, the rendered-case CfT/INT-004 adaptations, and the live PDF/Office CfT authorization; concluded no HUMAN_ESCALATION or SPEC_BLOCKER remains. See `review-round4.md`.

## Exact command list

```sh
set -euo pipefail
cd '/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup'
export PATH='/home/rohan/.local/share/mise/installs/node/24.24.0/bin':"$PATH"
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
export CHROME_BIN='/usr/bin/google-chrome'
python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root "$PWD"
test "$(node --version)" = v24.24.0
npm --prefix .hai run validate-state -- state.yaml
test "$(sha256sum .hai/state.yaml | awk '{print $1}')" = "c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4"
test "$(grep -F 'captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425' .hai/state.yaml | wc -l | tr -d ' ')" = "1"
test "$(head -n 484 spec.md | sha256sum | awk '{print $1}')" = "29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed"
sha256sum -c logs/hai-spec-loop/INT-006/pins.sha256
sha256sum .hai/state.yaml spec.md
npm run check && npm run build && npm test
export INT006_CLIENT_SHA256="$(sha256sum client.js | awk '{print $1}')"
node --test --test-reporter=tap logs/hai-build-loop/INT-006-scroll.test.mjs
test "$(sha256sum /home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome | awk '{print $1}')" = "adc1c21ceed5c2a67184766376fe816ac03e556cc0ca3f782e8212235fe05c6f"
bash logs/hai-build-loop/INT-006-prior-behavior.sh
INT006_LIVE=1 CHROME_BIN='/usr/bin/google-chrome' \
  INT006_CFT_CHROME='/home/rohan/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome' \
  node logs/hai-build-loop/INT-006-live.mjs
test "$(sha256sum client.js | awk '{print $1}')" = "$INT006_CLIENT_SHA256"
python3 /home/rohan/.dsh/skills/hai-build-loop/scripts/worktree.py verify --worktree-root "$PWD"
git diff --check
git status --short --branch
```
