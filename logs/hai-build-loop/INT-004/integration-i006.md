# Integration evidence: INT-004 M1 I-006 (UC-020–UC-023)

## Round 3 (reviewerI) — current: PASS on sealed client.js 9e2ac115… (16/16)

**Verdict for I-006 scope (round 3, current): PASS.** The reviewer-owned offline runner [INT-004-links.test.mjs](../INT-004-links.test.mjs) SHA-256 `7700711aabff637a6824475b8ca5c14f537e868ff56bda73922e23c1154547eb` (previously `51bf4f2bbd47cb34057b020d04270284e8c8ee81f99bb96029d0da44674afe76`) ran 16 tests, 16 passed, 0 failed, 0 cancelled, 0 skipped, 0 todo against the review-fix sealed `client.js` SHA-256 `9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27`. The only runner change is the expected client digest constant ([reviewerI-env.log:59–79](reviewerI-env.log#L59-L79)); all 16 tests and assertions are preserved. The loaded worktree client bytes equal the expected/loaded digest ([reviewerI-run1.log:2–3](reviewerI-run1.log#L2-L3)); pins verify 3/3; all 23 page audits are clean; cleanup is confirmed. No product code, existing test, spec, `.hai` state, or fixture was edited by this round. No live DSH, model call, HTTP listener, or Send was used.

### Environment (round 3)
- Workspace: source_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`; worktree_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links`; branch `hai/INT-004-rendered-links`; base_commit `03346e0573dbbf1f4fe95217d177fa585302793c`; session `session-766a1f34-7972-46ab-9776-5bafe428d564`. Worktree helper verify exit 0 with matching four fields and `source_changes: []` ([reviewerI-env.log:7–12,24,31–58](reviewerI-env.log#L7-L58), [reviewerI-worktree-verify.json](reviewerI-worktree-verify.json)).
- Tested HEAD `f5ca44108b8faf4c2a60d87f39323681e8c6ca94`; no staged changes; unstaged review-fix delta is `client.js` (+4/−4) and `src/selection.ts` (+4/−4); this reviewer changed only `logs/hai-build-loop/INT-004-links.test.mjs` (+1/−1) ([reviewerI-env.log:7–12](reviewerI-env.log#L7-L12)). A sibling reviewer concurrently edited `logs/hai-build-loop/INT-004-live.mjs`; this I-006 run did not touch it.
- Authority: `.hai/state.yaml` SHA-256 `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`; `spec.md` SHA-256 `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`; spec prefix L1–278 SHA-256 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061` ([reviewerI-env.log:13–15](reviewerI-env.log#L13-L15)); state validator exit 0 (4 intents, 11 decisions, 9 instructions, 3 research, 0 assumptions, 5 observations, 0 unapproved actions, 24 evidence, 0 open questions) ([reviewerI-env.log:25–26](reviewerI-env.log#L25-L26), [reviewerI-state-validate.log:5](reviewerI-state-validate.log#L5)).
- Pins: `shasum -a 256 -c logs/hai-spec-loop/INT-004/pins.sha256` exit 0, all 3 extracts OK before testing ([reviewerI-env.log:27–30](reviewerI-env.log#L27-L30), [reviewerI-pins.log:1–3](reviewerI-pins.log#L1-L3)); the runner re-verifies the pins at module load and preserves all pinned shape assertions (`lU`/`cU`/`fU`, Markdown owner, GitHub favicon, X3 fallback) ([reviewerI-run1.log:2–3](reviewerI-run1.log#L2-L3)).
- Sealed `client.js` digest now `9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27` ([reviewerI-env.log:16](reviewerI-env.log#L16)); the runner's `SEALED_CLIENT_SHA256` was updated from `1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400` to this digest, and the optional `INT004_CLIENT_SHA256` cross-check matches ([reviewerI-env.log:19–20,60–79](reviewerI-env.log#L19-L79), [reviewerI-run1.log:2–3](reviewerI-run1.log#L2-L3)). Runner SHA-256 `7700711a…`, mode `0600` (tracked mode `100644`) ([reviewerI-cleanup.log:18–23](reviewerI-cleanup.log#L18-L23)).
- Runtime: Node `v24.21.0`; headless Chrome `159.0.8154.108` attested by `--headless`; Playwright `1.62.1`; React/ReactDOM `19.2.8`; fixture React installed offline into an isolated temp directory and removed ([reviewerI-run1.log:2](reviewerI-run1.log#L2), [reviewerI-run1.log:139](reviewerI-run1.log#L139)).
- Environment variable names present: `CHROME_BIN`, `INT004_CLIENT_SHA256`, `npm_config_offline`, `npm_config_audit`, `npm_config_fund`; `HAI_LEGACY_CLIENT` unset ([reviewerI-env.log:22–23](reviewerI-env.log#L22-L23), [reviewerI-run1.log:2](reviewerI-run1.log#L2)).
- Mode: offline I-006 per [spec.md](../../../spec.md#L321-L321); origin `https://int004-links.invalid` with only route-fulfilled `/`, `/fixture-host.js`, `/inline-comments.js`; every other request aborted; context offline, service workers blocked, WebSockets closed; outbound IP denied via `sandbox-exec`; zero servers.

### Fixture (round 3)
- Same isolated in-memory fixture host as round 2: hash-pinned shipped shapes (`lU` anchor + leading aria-hidden svg, `cU` file chip, `fU` img/anchor image, Markdown owner, real editor/draft overlay), sessions `A`/`B` seeded with `"Draft before. "`/`"B general feedback"`, fixture session cwd `/fixture/project`, final sends total 0, 23 pages audited; no production data and no durable fixture state.

### Commands and results (round 3)
Exact command shape (run from the worktree root):

```sh
export PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin':"$PATH"
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
export CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
export INT004_CLIENT_SHA256="$(shasum -a 256 client.js | awk '{print $1}')"
/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))' \
  node --test --test-reporter=tap logs/hai-build-loop/INT-004-links.test.mjs
```

| Command | Exit/result | Evidence |
|---|---|---|
| Worktree verify, state validation, state/spec/pins/client hashes | exit 0; identity matches, `source_changes: []`, pins 3/3 OK, client SHA `9e2ac115…` | [reviewerI-env.log:1–58](reviewerI-env.log#L1-L58), [reviewerI-state-validate.log:5](reviewerI-state-validate.log#L5), [reviewerI-pins.log:1–3](reviewerI-pins.log#L1-L3) |
| Runner digest-only change vs HEAD | 1 insertion / 1 deletion; all 16 tests and assertions unchanged | [reviewerI-env.log:59–79](reviewerI-env.log#L59-L79) |
| I-006 round-3 attempt 1 (runner `7700711a…`) under outbound-IP sandbox | exit 0; tests 16, pass 16, fail 0, cancelled 0, skipped 0, todo 0; 23 page audits clean; cleanup verified | [reviewerI-run1.log:2–3,5,13,139,141–147](reviewerI-run1.log#L2-L147), [reviewerI-run1.exit:1](reviewerI-run1.exit#L1) |
| Independent cleanup check | exit 0; browser pid `38978` not alive; no `int004-i006-deps-*` dirs; runner/client hashes stable; `git diff --check` rc 0 | [reviewerI-cleanup.log:1–4,13,18–24,29,59–62](reviewerI-cleanup.log#L1-L62) |

### Use cases (round 3)
| Spec use case | Execution method | Expected | Actual | Result | Evidence |
|---|---|---|---|---|---|
| UC-020 assistant rendered links | All 3 prior tests preserved: real drags (GA/X3, forward/reverse, markdown/autolink/list/table/blockquote/heading) + scripted edge probes | One Add near text; exact native quote; assistant message/sequence; zero writes/sends before Save | All green; exact quotes `Lead GitHub link`/`Lead Docs link`, assistant ref/codec unchanged, 0 writes before Save, 1 write/chip after, sends 0 | PASS | [reviewerI-run1.log:10,13,18,21,26,29](reviewerI-run1.log#L10-L29) |
| UC-021 rendered Markdown preview | Both prior tests preserved: dock/float real drags, Save/reopen/edit, all six invalidations | One Add; filename-only source; invalidation dismisses; Save adds one chip | All green; `Source: review.md`/`float.md`, no line numbers; one chip after Save; sends 0 | PASS | [reviewerI-run1.log:34,36,39,44,47](reviewerI-run1.log#L34-L47) |
| UC-022 rejections | Both prior negative tests preserved: controls/media/forms/toolbars/mixed/icon-only/blank/empty/mixed-panes/owners + 30 glyph allowlist violations | No Add/editor/draft write/Send | All green; 0 writes, 0 sends | PASS | [reviewerI-run1.log:60,63,68,71](reviewerI-run1.log#L60-L71) |
| UC-023 preservation and I-006 surface scope | Prior plain/code/PDF/Office preservation and all surface-scope negatives preserved | Prior behavior unchanged; no tolerance outside assistant/Markdown | All green; Code/Plain keep file/line sources; PDF/Office keep filename-only sources; PDF/Office/plain/code/rendered HTML/plugin UI/tool-call/reasoning/user-message/unowned reject | PASS | [reviewerI-run1.log:81,83,88,91,96,99,105,108,114,117](reviewerI-run1.log#L81-L117) |
| UC-023 live-wrapper coverage (closes I-008 gap) | Preserved test 15: real drags in live PDF host-slot fixture and live Office host-slot+OfficeBody+office.pdf fixture; Add/editor/Save | One Add; exact native quote; filename-only source; zero writes/sends before Save; one ordinary chip after Save | PDF `second phrase` → `Source: report.pdf`, ref `<source renderer="pdf" file-kind="filename">report.pdf</source>`, writes 0 before/1 after, sends 0; Office `converted passage` → `Source: report.docx`, ref `<source renderer="office" file-kind="filename">report.docx</source>`, writes 0 before/1 after, sends 0 | PASS | [reviewerI-run1.log:123,126](reviewerI-run1.log#L123-L126) |
| Wrapper negatives (I-006 coverage extension) | Preserved test 16: 16 malformed wrapper chains with real native selections | No Add/editor/draft write/Send | All 16 rejected with non-collapsed selections (`"PDF passage now."`/`"Office passage now."`); writes 0, sends 0 | PASS | [reviewerI-run1.log:131,134](reviewerI-run1.log#L131-L134) |

### Live calls and timings (round 3)
| Service/model | Gate | Sanitized request id | Timing | Result | Evidence |
|---|---|---|---|---|---|
| None — offline I-006 only | Not applicable; no live authorization used | — | — | No model call, no Send, no HTTP listener | [reviewerI-run1.log:2,139](reviewerI-run1.log#L2-L139) |

### Log review (round 3)
- [reviewerI-run1.log:2–3](reviewerI-run1.log#L2-L3): environment records Node `v24.21.0`, headless Chrome `159.0.8154.108`, Playwright `1.62.1`, React/ReactDOM `19.2.8`, pins 3/3 OK, loaded/sealed client SHA both `9e2ac115065b78f194a68c01984741ef728a1789d249baca97d6326f8d0fbc27`.
- [reviewerI-run1.log:123](reviewerI-run1.log#L123): live-wrapper positive test records exact native quotes, filename-only sources/refs, zero writes before Save, one write/chip after Save and sends 0 for both wrapper shapes.
- [reviewerI-run1.log:131](reviewerI-run1.log#L131): all 16 wrapper negatives record a real selection and zero writes/sends.
- [reviewerI-run1.log:139](reviewerI-run1.log#L139): cleanup totals `browserClosed:true`, `pidAlive:false`, `profileRemoved:true`, `depsRemoved:true`, `pages:23`, `sends:0`, `unexpectedRequests:0`, `failedRequests:0`, `sockets:0`, `pageErrors:0`, `consoleWarningsErrors:0`.
- [reviewerI-run1.log:141–147](reviewerI-run1.log#L141-L147): `tests 16`, `pass 16`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`.
- All 23 `I006_PAGE` records are present (labels from `assistant-variants` through `wrapper-fix-negatives`) and each shows exactly the three allowed requests, empty `unexpected`/`failed`/`sockets`/`errors`/`console` arrays and `sends:0`; every in-scope test line is `ok 1`–`ok 16` ([reviewerI-run1.log:5,13,21,29,39,47,55,63,71,83,91,99,108,117,126,134](reviewerI-run1.log#L5-L134)).
- [reviewerI-cleanup.log:1–4,13,18–24,29,59–62](reviewerI-cleanup.log#L1-L62): independent post-run check found browser pid `38978` not alive, no `int004-i006-deps-*` directories, matching runner/client hashes, runner mode `0600` (tracked `100644`), `git diff --check` clean, and only the expected review-fix/runner modifications. The concurrent sibling I-008 reviewer browser (profile `playwright_chromiumdev_profile-exAjw7`, owned by `node logs/hai-build-loop/INT-004-live.mjs`) is not this I-006 run; the only TCP listener shown (`vite preview` on 127.0.0.1:4178) pre-existed this review.

### Failures and retries (round 3)
- Round-3 attempt 1 (runner SHA `7700711aabff637a6824475b8ca5c14f537e868ff56bda73922e23c1154547eb`): exit 0, 16/16 pass, zero skips/todos, zero page errors/console warnings/unexpected requests/sends. No failed attempts were produced or discarded in this round; prior-round failures remain preserved below.
- Runner change scope: only `SEALED_CLIENT_SHA256` changed from the old sealed digest to `9e2ac115…`; no test, assertion, fixture, helper, or threshold was changed. No product/test/spec/state edits; no routing categories raised (`CODE_BLOCKER`, `SPEC_CHANGE_REQUESTED`, `HAI_CHANGE_REQUESTED` not applicable).

### Residual human UX checks (round 3)
- Live acceptance in the real running DSH Desktop app (UC-024/I-008 under INS-007) is not performed by this offline gate and remains a separate env-gated gate; this round does not claim a live re-run.
- Visual tooltip/dialog placement, real pointer feel and actual installed-app DOM drift are not proven by the synthetic headless fixture.

### Cleanup (round 3)
- Runner assertions passed: browser pid `38978` not alive after close, browser profile removed, isolated React dependency directory removed, 23 pages closed; no HTTP server ever started ([reviewerI-run1.log:139](reviewerI-run1.log#L139)).
- Independent check: no `int004-i006-deps-*` temp directories, no listener started by this runner, browser pid `38978` gone; runner SHA-256 `7700711a…` and client SHA-256 `9e2ac115…` unchanged after the run; `git diff --check` clean ([reviewerI-cleanup.log:1–4,13,18–29,59–62](reviewerI-cleanup.log#L1-L62)).
- Only `logs/hai-build-loop/INT-004-links.test.mjs` (one digest line) and new `logs/hai-build-loop/INT-004/reviewerI-*` raw evidence plus this round-3 record were changed by this review; tracked product code/tests/spec/state were untouched. The sibling reviewer's `logs/hai-build-loop/INT-004-live.mjs` edit is separate.

---

## Round 2 (reviewerE) — prior: PASS on sealed client.js 1dfc8948… (16/16)

**Verdict for I-006 scope (round 2, current): PASS.** The extended reviewer-owned offline runner [INT-004-links.test.mjs](../INT-004-links.test.mjs) SHA-256 `51bf4f2bbd47cb34057b020d04270284e8c8ee81f99bb96029d0da44674afe76` ran 16 tests, 16 passed, 0 failed, 0 cancelled, 0 skipped, 0 todo against the new sealed `client.js` SHA-256 `1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400`. All 14 prior checks are preserved unchanged; the new cases close the live I-008 wrapper gap with real-drag PDF/Office positives and 16 malformed-wrapper negatives. No product code, tracked test, fixture, spec, or `.hai` state was modified by this round. No live DSH, model call, HTTP server, or Send was used.

### Environment (round 2)
- Workspace: source_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`; worktree_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links`; branch `hai/INT-004-rendered-links`; base_commit `03346e0573dbbf1f4fe95217d177fa585302793c`; session `session-766a1f34-7972-46ab-9776-5bafe428d564`. Worktree helper verify exit 0 with matching four fields and empty source changes ([worktree-verify:2–5,27](reviewerE-worktree-verify.json#L2-L27)).
- Tested HEAD `9513d11e9f860aaebd59bbeddd141118861793c6`; no staged changes; unstaged builder diff is `client.js`, `src/selection.ts`, `test/selection.test.ts` (+735/−29) only ([env:3–16](reviewerE-env.log#L3-L16)). This reviewer added only ignored runner/log/evidence files.
- Authority: `.hai/state.yaml` SHA-256 `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`; `spec.md` SHA-256 `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`; spec prefix L1–278 SHA-256 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061` ([env:14–16](reviewerE-env.log#L14-L16)); state validator exit 0 (4 intents, 11 decisions, 9 instructions, 3 research, 0 assumptions, 5 observations, 0 unapproved actions, 24 evidence, 0 open questions) ([state-validate:5](reviewerE-state-validate.log#L5)).
- Sealed `client.js` digest now `1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400` ([env:17](reviewerE-env.log#L17)); the runner's `SEALED_CLIENT_SHA256` and optional `INT004_CLIENT_SHA256` cross-check were updated to this digest, and the loaded bytes match both ([run1:2–3](reviewerE-run1.log#L2-L3)). Previous runner SHA `1ec8126e71258a602d61b0bce903fe21cba61c77e541bda505a7adf381905883` ([env:18](reviewerE-env.log#L18)) was extended, not replaced; new runner SHA `51bf4f2bbd47cb34057b020d04270284e8c8ee81f99bb96029d0da44674afe76`, mode `0600` ([cleanup:6,13](reviewerE-cleanup.log#L6-L13)).
- Pins: `shasum -a 256 -c logs/hai-spec-loop/INT-004/pins.sha256` exit 0, all 3 extracts OK before testing ([env:19–22](reviewerE-env.log#L19-L22)); the runner re-verifies the pins at module load and preserves all pinned shape assertions (`lU`/`cU`/`fU`, Markdown owner, GitHub favicon, X3 fallback) ([run1:2–3](reviewerE-run1.log#L2-L3)).
- Runtime: Node `v24.21.0`; headless Chrome `159.0.8154.108` attested by `--headless`; Playwright `1.62.1`; React/ReactDOM `19.2.8`; fixture React installed offline into an isolated temp directory and removed ([run1:2](reviewerE-run1.log#L2), [run1:139](reviewerE-run1.log#L139)).
- Environment variable names present: `CHROME_BIN`, `INT004_CLIENT_SHA256`, `npm_config_offline`, `npm_config_audit`, `npm_config_fund` (plus shell `HOME`/`PATH`); values not recorded ([run1:2](reviewerE-run1.log#L2)).
- Mode: offline I-006 per [spec.md](../../../spec.md#L321-L321); origin `https://int004-links.invalid` with only route-fulfilled `/`, `/fixture-host.js`, `/inline-comments.js`; every other request aborted; context offline, service workers blocked, WebSockets closed; no HTTP listener, live DSH, model, or Send.

### Fixture (round 2)
- Same isolated in-memory fixture host and origin rules as round 1; no production data, no durable fixture state; sessions `A`/`B` seeded with `"Draft before. "`/`"B general feedback"`; fixture session cwd `/fixture/project`; final sends total 0; 23 pages audited.
- Preserved pinned renderer shapes and all prior fixtures. New live wrapper fixtures reproduce the shapes observed in the live audit logs: PDF `[data-textpreview-body] > div[data-slot="sidebar.right.tab.document"][style="display: contents"] > data-document-zoom-frame > scrollport > data-pdf-preview > ... > textLayer`; Office `[data-textpreview-body] > div[data-slot="sidebar.right.tab.document"] > div.QRQHxG_body (OfficeBody container) > div[data-slot="sidebar.right.tab.document.office.pdf"] > frame/scrollport/surface > real PDF.js-shaped textLayer`. Both use the existing `pdfFrame` markup and real native selections via pointer drags.
- New negatives in the same fixture host: wrong slot name, extra container (both PDF and Office), missing OfficeBody container (three variants), non-div slot, owner wrapper, control wrapper and nested slot — 16 cases total, each with a real non-collapsed native selection and no product mocking.

### Commands and results (round 2)
Exact command shape (run from the worktree root):

```sh
export PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin':"$PATH"
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
export CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
export INT004_CLIENT_SHA256="$(shasum -a 256 client.js | awk '{print $1}')"
/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))' \
  node --test --test-reporter=tap logs/hai-build-loop/INT-004-links.test.mjs
```

| Command | Exit/result | Evidence |
|---|---|---|
| Worktree verify, state/spec/pin/client hashes, runtime | exit 0; identity matches, source changes empty, pins 3/3 OK, client SHA `1dfc8948…` | [env:1–25](reviewerE-env.log#L1-L25), [worktree-verify:2–27](reviewerE-worktree-verify.json#L2-L27) |
| State validation (`npm --prefix .hai run validate-state -- state.yaml`) | exit 0; valid state, 0 open questions | [state-validate:5](reviewerE-state-validate.log#L5) |
| I-006 round-2 attempt 1 (runner `51bf4f2b…`) under outbound-IP sandbox | exit 0; 16 tests, 16 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo; 23 page audits clean; cleanup verified | [run1:2–3,126,134,139–148](reviewerE-run1.log#L2-L3) |
| Independent cleanup check | exit 0; no matching browser/test processes or `int004-i006-deps-*` dirs; runner/client hashes stable; runner mode 0600 | [cleanup:2–13](reviewerE-cleanup.log#L2-L13) |

### Use cases (round 2)
| Spec use case | Execution method | Expected | Actual | Result | Evidence |
|---|---|---|---|---|---|
| UC-020 assistant rendered links | All 3 prior tests preserved: real drags (GA/X3, forward/reverse, markdown/autolink/list/table/blockquote/heading) + scripted edge probes | One Add near text; exact native quote; assistant message/sequence; zero writes/sends before Save | All green; assistant quotes/sources/codec unchanged | PASS | [run1:13,21,29,10,18,26](reviewerE-run1.log#L13-L29) |
| UC-021 rendered Markdown preview | Both prior tests preserved: dock/float real drags, Save/reopen/edit, all six invalidations | One Add; filename-only source; invalidation dismisses; Save adds one chip | All green; `Source: review.md`/`float.md`, no line numbers | PASS | [run1:39,47,34,36,44](reviewerE-run1.log#L39-L47) |
| UC-022 rejections | Both prior negative tests preserved: controls/media/forms/toolbars/mixed/icon-only/blank/empty/mixed-panes/owners + 30 glyph allowlist violations | No Add/editor/draft write/Send | All green; 0 writes, 0 sends | PASS | [run1:63,71,60,68](reviewerE-run1.log#L63-L71) |
| UC-023 preservation and I-006 surface scope | Prior plain/code/PDF/Office preservation and all surface-scope negatives preserved | Prior behavior unchanged; no tolerance outside assistant/Markdown | All green; existing PDF/Office simple shapes still offer Add; PDF/Office/plain/code/HTML/plugin UI/tool-call/reasoning/user/unowned negatives reject | PASS | [run1:83,91,99,108,117](reviewerE-run1.log#L83-L117) |
| UC-023 live-wrapper coverage (closes I-008 gap) | New test 15: real drags in live PDF host-slot fixture and live Office host-slot+OfficeBody+office.pdf fixture; Add/editor/Save | One Add; exact native quote; filename-only source; zero writes/sends before Save; one ordinary chip after Save | PDF `second phrase` → `Source: report.pdf`, ref `<source renderer="pdf" file-kind="filename">report.pdf</source>`, 0 writes before Save, 1 write/chip after, sends 0; Office `converted passage` → `Source: report.docx`, ref `<source renderer="office" file-kind="filename">report.docx</source>`, 0 before, 1 after, sends 0 | PASS | [run1:123,126](reviewerE-run1.log#L123-L126) |
| Wrapper negatives (I-006 coverage extension) | New test 16: 16 malformed wrapper chains with real scripted native selections | No Add/editor/draft write/Send | All 16 rejected with non-collapsed selections (`"PDF passage now."`/`"Office passage now."`); writes 0, sends 0 | PASS | [run1:131,134](reviewerE-run1.log#L131-L134) |

### Live calls and timings (round 2)
| Service/model | Gate | Sanitized request id | Timing | Result | Evidence |
|---|---|---|---|---|---|
| None — offline I-006 only | Not applicable; no live authorization used | — | — | No model call, no Send, no HTTP listener | [run1:2,139](reviewerE-run1.log#L2-L139) |

### Log review (round 2)
- [run1:2–3](reviewerE-run1.log#L2-L3): environment records Node v24.21.0, headless Chrome 159.0.8154.108, Playwright 1.62.1, React/ReactDOM 19.2.8, pins 3/3 OK, loaded/sealed client SHA both `1dfc894813584b9b55f2fe40759a8085768ad5cddc69b9b939947b43a4912400`.
- [run1:123](reviewerE-run1.log#L123): new positive test records exact native quotes, filename-only sources/refs, zero writes before Save, one write/chip after Save and sends 0 for both live wrapper shapes.
- [run1:131](reviewerE-run1.log#L131): all 16 wrapper negatives record a real selection and zero writes/sends.
- [run1:139](reviewerE-run1.log#L139): cleanup totals `browserClosed:true`, `pidAlive:false`, `profileRemoved:true`, `depsRemoved:true`, `pages:23`, `sends:0`, `unexpectedRequests:0`, `failedRequests:0`, `sockets:0`, `pageErrors:0`, `consoleWarningsErrors:0`.
- [run1:141–147](reviewerE-run1.log#L141-L147): `tests 16`, `pass 16`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`.
- All 23 `I006_PAGE` records show empty `unexpected`/`failed`/`sockets`/`errors`/`console` arrays and `sends:0`; every in-scope test line `ok 1`–`ok 16`.
- [cleanup:2–13](reviewerE-cleanup.log#L2-L13): independent post-run check found no matching browser/test processes, no isolated dependency temp directories, matching runner/client hashes, runner mode 0600, and only the builder's tracked modifications.

### Failures and retries (round 2)
- Round-2 attempt 1 (runner SHA `51bf4f2bbd47cb34057b020d04270284e8c8ee81f99bb96029d0da44674afe76`): exit 0, 16/16 pass, zero skips/todos. No runner or fixture defects occurred in this round; no failed attempts were discarded. Prior-round failures remain preserved below.
- Runner change scope: only updated `SEALED_CLIENT_SHA256` to the new sealed digest and added the two wrapper tests/fixture helpers; all 14 existing tests and assertions are unchanged. No product/test/spec/state edits; no routing categories raised (`CODE_BLOCKER`, `SPEC_CHANGE_REQUESTED`, `HAI_CHANGE_REQUESTED` not applicable).

### Residual human UX checks (round 2)
- Live acceptance in the real running DSH Desktop app (UC-024/I-008 under INS-007) is not performed by this offline gate and remains a separate env-gated gate; the offline fixtures now reproduce the live PDF/Office wrapper shapes but do not claim a live re-run.
- Visual tooltip/dialog placement, real pointer feel and actual installed-app DOM drift are not proven by the synthetic headless fixture.

### Cleanup (round 2)
- Runner assertions passed: browser pid `31815` not alive after close, browser profile removed, isolated React dependency directory removed, 23 pages closed; no HTTP server ever started ([run1:139](reviewerE-run1.log#L139)).
- Independent check: no matching `int004-links`/Playwright Chrome processes, no `int004-i006-deps-*` temp directories; runner SHA-256 `51bf4f2b…` and client SHA-256 `1dfc8948…` unchanged; git status shows only `client.js`, `src/selection.ts`, `test/selection.test.ts` modified ([cleanup:2–13](reviewerE-cleanup.log#L2-L13)).
- Only ignored review artifacts under `logs/` were added/changed; tracked product code/tests/spec/state were untouched.

---

## Round 1 (reviewerB) — prior sealed client.js fbd57d61… (14/14)

**Verdict for I-006 scope: PASS.** The new reviewer-owned offline runner [INT-004-links.test.mjs](../INT-004-links.test.mjs) ran 14 tests, 14 passed, 0 failed, 0 cancelled, 0 skipped, 0 todo against the sealed `client.js`. No product code, tracked test, fixture, spec, or `.hai` state was modified by this review. No live DSH, model call, HTTP server, or Send was used.

## Environment
- Workspace: source_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments`; worktree_root `/Users/rawhad/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-004-rendered-links`; branch `hai/INT-004-rendered-links`; base_commit `03346e0573dbbf1f4fe95217d177fa585302793c`; session `session-766a1f34-7972-46ab-9776-5bafe428d564`. Worktree helper verify exit 0 with matching four fields and empty source changes ([env:5–33](reviewerB-i006-env.log#L5-L33)).
- Tested HEAD `9513d11e9f860aaebd59bbeddd141118861793c6`; index has no staged changes; unstaged builder diff is `client.js`, `src/selection.ts`, `test/selection.test.ts` (+556/−27) only ([env:44–54](reviewerB-i006-env.log#L44-L54)). Reviewer added only ignored logs/evidence files.
- In-scope untracked/ignored runner: [logs/hai-build-loop/INT-004-links.test.mjs](../INT-004-links.test.mjs), SHA-256 `1ec8126e71258a602d61b0bce903fe21cba61c77e541bda505a7adf381905883`, mode `0600` ([cleanup:12,22](reviewerB-i006-cleanup.log#L12-L22)). Raw logs are retained under `logs/hai-build-loop/INT-004/`.
- Authority: `.hai/state.yaml` SHA-256 `c367524da47b96b715a080ab4920a07c6e913d1711d12603c48111f78e313da5`; `spec.md` SHA-256 `deb70a1e7702f189a610091f770242be35680e97ca394c7a9bc6845584ac5177`; spec prefix L1–278 SHA-256 `e5d26d867d0a3eff0925bdd45c67a7af0666a719a8b34efc3bfc314f29149061`; state validator exit 0 (4 intents, 11 decisions, 9 instructions, 24 evidence, 0 open questions) ([env:35–42,60–66](reviewerB-i006-env.log#L35-L66)).
- Pins: `shasum -a 256 -c logs/hai-spec-loop/INT-004/pins.sha256` exit 0, all 3 extracts OK before testing ([env:39–42](reviewerB-i006-env.log#L39-L42)); the runner also re-verifies the pins at module load and asserts the pinned `lU`/`cU`/`fU`, Markdown owner, GitHub favicon and X3 fallback shapes ([runner:25–52](../INT-004-links.test.mjs#L25-L52)). Sealed `client.js` digest `fbd57d619452470a70f94abc61afe3d08612dc353e0b41463cc7fde393087cde` matches the loaded bytes ([env:57](reviewerB-i006-env.log#L57-L57), [run3:2–3](reviewerB-i006-run3.log#L2-L3)).
- Runtime: Node `v24.21.0`; headless Chrome `159.0.8154.108` attested by CDP `--headless`; Playwright `1.62.1`; React/ReactDOM `19.2.8`. Fixture React was installed from the local npm cache (`npm --offline --ignore-scripts`) into an isolated temp directory, not a product dependency; the temp directory was removed ([run3:2,122](reviewerB-i006-run3.log#L2-L122)).
- Environment variable names present: `CHROME_BIN`, `INT004_CLIENT_SHA256`, `npm_config_offline`, `npm_config_audit`, `npm_config_fund` (plus shell `HOME`/`PATH`); values not recorded ([run3:2](reviewerB-i006-run3.log#L2-L2)).
- Mode: offline I-006 per [spec.md](../../../spec.md#L321-L321); no live DSH, model, Send, or HTTP listener. The live UC-024/I-008 gate under INS-007 was not run.

## Fixture
- Origin `https://int004-links.invalid`; only route-fulfilled `/`, `/fixture-host.js`, and `/inline-comments.js` are allowed. Every other request is aborted and recorded; requests run under `/usr/bin/sandbox-exec` with `(deny network-outbound (remote ip))`; Playwright context is offline with `serviceWorkers: 'block'`; all WebSockets are closed and recorded. No HTTP listener or server process exists ([run3:2,122](reviewerB-i006-run3.log#L2-L122)).
- Fixtures reproduce the hash-pinned shipped shapes: `lU` anchor with leading SVG glyph in both pinned variants (GitHub GA favicon path extracted from the pinned shell and X3 fallback), `cU` `button` file chip, `fU` `img` and image-only/anchor image, `assistant-step` row with `finalNode` key `A-done` (message `A-message`, seq `12.125`), sidebar `markdown` owner chain with `[data-document-markdown]`, and the real plugin editor/draft overlay from sealed `client.js`. Fixtures are in-memory per page and use isolated sessions `A`/`B` seeded with `"Draft before. "`; fixture session cwd is `/fixture/project`; no production data or durable fixture state is used. Cleanup scope is the temp React directory, all browser contexts/profiles, and all pages.
- Fixture host doubles only the DSH boundary (module loader, slots, locale, sessions, inputTriggers, draft bridge); all selection/editor/draft behavior is the sealed built plugin. No Send path is available: the fixture throws on submit and records sends; final sends total is 0 ([run3:122](reviewerB-i006-run3.log#L122-L122)).

## Commands and results
Exact failure-gate command shape (run from the worktree root):

```sh
export PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/node/bin':"$PATH"
export npm_config_offline=true npm_config_audit=false npm_config_fund=false
export CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
export INT004_CLIENT_SHA256="$(shasum -a 256 client.js | awk '{print $1}')"
/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip))' \
  node --test --test-reporter=tap logs/hai-build-loop/INT-004-links.test.mjs
```

| Command | Exit/result | Evidence |
|---|---|---|
| Worktree verify, state/spec/pin hashes, state validation | exit 0; all identities match; pins 3/3 OK; state valid | [env:5–66](reviewerB-i006-env.log#L5-L66) |
| I-006 attempt 1 (runner `8a579c1871a6783c6241715c9632605771fd80994fc37918e4f8a8478e76d747`) | exit 1; 8 pass / 6 fail; failures were runner/fixture defects; cleanup still clean | [run1:12,45,80,104,123,163](reviewerB-i006-run1.log#L12-L163) |
| I-006 attempt 2 (runner `cb64bc123950c5d96f9798ab53fe6274eaaf4a1037251d8cfbf1bc59501c01f9`) | exit 1; 13 pass / 1 fail (content-invalidation fixture) | [run2:46](reviewerB-i006-run2.log#L46-L46) |
| I-006 final attempt (runner `1ec8126e71258a602d61b0bce903fe21cba61c77e541bda505a7adf381905883`) | exit 0; 14 tests, 14 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo; 20 page audits clean; cleanup verified | [run3:2–3,122–130](reviewerB-i006-run3.log#L2-L130) |
| Independent cleanup check | no matching browser/test processes, no `int004-i006-deps-*` temp directories; runner/client hashes match | [cleanup:5–26](reviewerB-i006-cleanup.log#L5-L26) |

## Use cases
| Spec use case | Execution method | Expected | Actual | Result | Evidence |
|---|---|---|---|---|---|
| UC-020 assistant rendered links | Real pointer drags (forward/reverse, GA favicon + X3 fallback) from text outside the anchor across/into links; real drags for markdown link, autolink, list, table, blockquote, heading; scripted ranges only for anchor/icon element-offset, inside-glyph, inline-formatting and element-boundary edge probes | One Add near visible text; exact native quote with no glyph characters; assistant message/sequence attribution; existing editor; zero draft writes/sends before Save; SD-015 text-fragment anchor | GA and X3 drags produced one Add each, quotes `Lead GitHub link`/`Lead Docs link`, editor quote exact, assistant editor has no sidebar source line; Save ref `<dsh-response-comment ... message-id="A-message" seq="12.125">` and codec `Source: message A-message, sequence 12.125`; all six contexts matched exact quotes; all six edge probes produced exact quotes; zero writes/sends before Save, one write/chip after Save, sends 0 | PASS | [run3:10,13,18,21,26,29](reviewerB-i006-run3.log#L10-L29) |
| UC-021 rendered Markdown preview | Real pointer drags in active dock and visible float (X3/GA variants); editor/ref/codec source checks; Save then reopen/edit chip; invalidation via content replacement, file URL, mode, tab occurrence, session, visibility; fresh selection and Save | One Add; exact quote; filename-only source with no invented lines; zero writes before Save; pending Add dismissed by each invalidation; fresh selection works; Save adds exactly one ordinary chip | Dock: editor `Source: review.md`, ref `<source renderer="markdown" file-kind="filename">review.md</source>`, no `first-line`; float: `Source: float.md`; Save added one chip; reopen showed `Edit comment`, quote/source/note, and edit replaced exactly the old chip (`targets:[1]`, one occurrence); all six invalidations dismissed pending Add and fresh Save wrote one chip; sends 0 | PASS | [run3:34,36,39,44,47](reviewerB-i006-run3.log#L34-L47) |
| UC-022 rejections | Scripted ranges for negative controls: `cU` file chip/button, standalone `fU` image, image-only/anchor image, image mixed into a valid link, non-link SVG, other aria-hidden nodes, glyph without/false aria-hidden, aria-hidden/hidden wrappers, form input/textarea/select/contenteditable, code toolbar, mixed excluded elements, icon-only, blank link text, empty/collapsed selection, mixed panes, hidden/running owners; 30 glyph-allowlist violation cases (not leading/not direct child, `use`/`title`/`image`/`foreignObject`/`text`/`script`/`style`/nested SVG/nested g/defs, root/shape/group role/tabindex/event-handler/style/unlisted attributes, aria-hidden wrapper) | No Add, no editor, no draft write, no Send for every rejection | All 23 control cases plus mixed-panes/hidden-owner/running-owner produced 0 Add, 0 editor, 0 writes, 0 sends; all 30 allowlist cases produced 0 Add/editor/write/sends; non-collapsed native selections existed where expected | PASS | [run3:60,63,68,71](reviewerB-i006-run3.log#L60-L71) |
| UC-023 preservation | Real drags for plain assistant text and non-glyph Markdown text; real drags for Code/Plain/PDF/Office pane text; Save and reopen checks; independent surface-scope negatives with the same anchor+glyph shape in PDF, Office, plain, code, rendered HTML, plugin UI (`data-inline-comments-ui`), tool-call row, reasoning, user-message and unowned content | Existing Add/editor/Save/geometric behavior remains for non-glyph selections; no new behavior or tolerance outside assistant-step and sidebar `markdown` | Plain assistant `assistant passage` and Markdown `second phrase` kept `visibleAnchor`, editor quote/source, and Save behavior (one chip, response source); Code `alpha` kept `Source: src/demo.ts:1` and ref `<source renderer="code" ... first-line="1" last-line="1">src/demo.ts</source>`; Plain kept `Source: data/notes.txt:2`; PDF/Office kept `Source: report.pdf`/`Source: report.docx`; PDF/Office/plain/code/rendered HTML/plugin UI/tool-call/reasoning/user-message/unowned all produced no Add/editor/write | PASS | [run3:81,83,88,91,96,99,105,108,114,117](reviewerB-i006-run3.log#L81-L117) |
| I-006 surface-scope negatives | Same anchor+leading-glyph fixture in each out-of-scope surface; plugin UI tested in Markdown and assistant rows | No Add/editor/write outside the two surfaces | All surface cases rejected; 0 writes, 0 sends | PASS | [run3:81,83,88,91](reviewerB-i006-run3.log#L81-L91) |

## Live calls and timings
| Service/model | Gate | Sanitized request id | Timing | Result | Evidence |
|---|---|---|---|---|---|
| None — offline I-006 only | Not applicable; no live authorization used | — | — | No model call, no Send, no HTTP listener | [run3:122](reviewerB-i006-run3.log#L122-L122) |

## Log review
- [reviewerB-i006-run3.log:2–3](reviewerB-i006-run3.log#L2-L3): environment reports Node v24.21.0, headless Chrome 159.0.8154.108, Playwright 1.62.1, React/ReactDOM 19.2.8, pins 3/3 OK, loaded/sealed client SHA equal.
- [reviewerB-i006-run3.log:122](reviewerB-i006-run3.log#L122-L122): final cleanup/audit totals are `browserClosed:true`, `pidAlive:false`, `profileRemoved:true`, `depsRemoved:true`, `pages:20`, `sends:0`, `unexpectedRequests:0`, `failedRequests:0`, `sockets:0`, `pageErrors:0`, `consoleWarningsErrors:0`.
- [reviewerB-i006-run3.log:124–130](reviewerB-i006-run3.log#L124-L130): `tests 14`, `pass 14`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`.
- [reviewerB-i006-run3.log:13,21,29,39,47,55,63,71,83,91,99,108,117](reviewerB-i006-run3.log#L13-L117): every in-scope test line is `ok`; the per-page `I006_PAGE` records all show empty unexpected/failed/sockets/errors/console arrays and `sends:0`.
- [reviewerB-i006-env.log:39–42](reviewerB-i006-env.log#L39-L42): pins checked OK; [env:57–58](reviewerB-i006-env.log#L57-L58): sealed client and final runner hashes; [env:65](reviewerB-i006-env.log#L65-L65): state valid.
- [reviewerB-i006-cleanup.log:5–26](reviewerB-i006-cleanup.log#L5-L26): independent post-run check found no matching browser/test processes, no isolated dependency temp directories, and matching runner/client hashes.

## Failures and retries
- Attempt 1 (runner SHA `8a579c...`): 6 failures, all runner/fixture defects, not product failures: (1) X3 reverse drag started inside the anchor text and Chrome created no selection (bare.log behavior), fixed to start in trailing text outside the anchor ([run1:12](reviewerB-i006-run1.log#L12-L12)); (2) an edge-probe assertion required glyph intersection for a scripted parent-offset range where Chrome reports no intersection, fixed to observe the actual intersection while retaining Add/quote assertions ([run1:45](reviewerB-i006-run1.log#L45-L45)); (3) content-invalidation fixture appended to the selected text (quote unchanged), fixed to a real content change ([run1:80](reviewerB-i006-run1.log#L80-L80)); (4) SD-015 assertion compared popup top positions while anchor tops coincided, fixed with tall glyphs and below-placement that distinguishes text-slice versus range anchors ([run1:104](reviewerB-i006-run1.log#L104-L104)); (5) page-evaluate closures referenced Node-only `linkX3` helper, fixed by passing precomputed markup ([run1:123,163](reviewerB-i006-run1.log#L123-L163)).
- Attempt 2 (runner SHA `cb64bc...`): 1 failure, the content-invalidation fixture still replaced only link text; debug evidence showed Chrome adjusted the selection to `"Intro "` and the plugin correctly offered Add for that new valid selection ([reviewerB-i006-debug-content.log:3](reviewerB-i006-debug-content.log#L3-L3)). Fixed the fixture to replace the preview content (the selected passage is removed), which dismissed pending Add; fresh selection and Save then passed ([reviewerB-i006-run2.log:46](reviewerB-i006-run2.log#L46-L46), [reviewerB-i006-debug-invalidation.log:1–6](reviewerB-i006-debug-invalidation.log#L1-L6)).
- Attempt 3 (final runner SHA `1ec812...`): exit 0, 14/14 pass, zero skips/todos. No product or specification finding was identified; all retries were harness/fixture corrections. Failed-attempt logs and debug logs are retained, not overwritten.
- Routing categories: none raised (`CODE_BLOCKER`, `SPEC_CHANGE_REQUESTED`, `HAI_CHANGE_REQUESTED` not applicable); no product code/spec/authority edit was made.

## Residual human UX checks
- Live acceptance in the real running DSH Desktop app (UC-024/I-008, INS-007) is not performed by this offline gate and remains an env-gated separate gate.
- Actual rendered DOM in the installed app/real sidebar owners may drift from the hash-pinned extracts; this runner proves the pinned shapes only.
- Visual tooltip/dialog placement, theme/CSS variables, pointer feel and real user selection behavior in the live shell are not proven by a synthetic headless fixture.
- T-009 component suite and I-007 prior-behavior replay are separate reviewer gates; this report covers I-006 only and does not claim their results (the sealed client digest and pins were verified directly).

## Cleanup
- Runner cleanup assertions passed: browser pid `6850` not alive after close, browser profile removed, isolated React dependency directory removed, 20 contexts/pages closed; no HTTP server ever started; no live data or fixture records persisted ([run3:122](reviewerB-i006-run3.log#L122-L122)).
- Independent check: no matching `int004-links`/Playwright Chrome processes, no `int004-i006-deps-*` temp directories, no runner node process, final runner SHA-256 `1ec8126e71258a602d61b0bce903fe21cba61c77e541bda505a7adf381905883` and client SHA-256 `fbd57d619452470a70f94abc61afe3d08612dc353e0b41463cc7fde393087cde` unchanged ([reviewerB-i006-cleanup.log:5–26](reviewerB-i006-cleanup.log#L5-L26)).
- Only the reviewer runner, raw logs, and this evidence file were added under ignored `logs/`; tracked product code/tests/spec/state were untouched.
