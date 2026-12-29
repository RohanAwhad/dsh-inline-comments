# INT-007 I-011 round-3 reviewer evidence

**Verdict for I-011: PASS.** Live acceptance on the real isolated DSH 0.3.0-rc.5 host with the sealed client `6a8c718a…`; 41 PASS, 0 FAIL, 0 skipped. Office now selects through the accepted document-slot > office.native-slot > OfficeBody-container > office.pdf-slot chain; PDF also passes.

## Environment
- Workspace: source_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments`; worktree_root `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-007-rendered-selection`; branch `hai/INT-007-rendered-selection`; base_commit `eb097dc95e569b7c1e062c511d6358cb03c0ac31`; HEAD `65e0d0f6dbec767e18b053e5a033c38ee62bdb17`.
- Seals: state `c116ca1c…`, spec `b9717407…`, client `6a8c718a…`, pins 44/44, DSH `0.3.0-rc.5` (`reviewer-i011-run10.log:3`). Node `v24.24.0` (`:2`); bundled Playwright Chromium `151.0.7922.34` (`:10`); Playwright `1.62.1`.
- Tested working tree: only the three builder files modified; reviewer wrote only ignored logs/harness/evidence files.
- Live runner: `logs/hai-build-loop/INT-007/reviewer-i011-r3-live.mjs` — SHA-256 `4eb695e3008c8bed01cd1122354bc01c7c5768edfe52a1fceed6e91f74518aa3`, mode `644`; env-gated with `INT007_LIVE=1 INT007_LIVE_RUN=run10`; log records the same runner hash (`reviewer-i011-run10.log:1`).
- Isolation: disposable `DSH_HOME` `/tmp/int007-i011-home-hF44jy`, custom profile `int007live` from the shipped web template, profile-local link to the worktree, `--patch` overlay, dedicated free loopback port `45335` (never 3080); `--dump-config` asserted one inline-comments row (`:7-8`). Active GUI/profile hashes and port-3080 listener were captured before and after and are identical (`:4`, `:111`).

## Commands and results
| Command | Exit/result | Evidence |
|---|---|---|
| `INT007_LIVE=1 INT007_LIVE_RUN=run10 node logs/hai-build-loop/INT-007/reviewer-i011-r3-live.mjs` | exit 0; 41 PASS / 0 FAIL / 0 optional skip | `reviewer-i011-run10.log:113` |
| `git diff --check` | exit 0 | final reviewer check |

## Live calls and timings
| Service/model | Gate | Sanitized request id | Timing | Result | Evidence |
|---|---|---|---|---|---|
| `deepseek-official/deepseek-flash` | INS-014 + lead authorization | `6e504c79-807e-4da5-8997-06d25e2d26f2` | 5606 ms | One prompt, one closing assistant response with rendered links/chips/math | `reviewer-i011-run10.log:23,37,39` |
- Token usage recorded (`uncachedInputTokens=4368`, `outputTokens=467`, `cacheReadTokens=23168`) at `reviewer-i011-run10.log:39`; no credentials, launch token or cookie values appear in retained logs (host log redacts the token).

## Use cases (UC-036)
| Spec item | Expected | Actual | Result | Evidence |
|---|---|---|---|---|
| Exact sealed client loaded / single isolated row | worktree client bytes served; one plugin row | `containsSealedClient=true`; inlineRows=1, pluginNames=1 | PASS | `:9,11,12` |
| Real assistant output | rendered links and both chip shapes | `G5Nw3G_markdown` root/marker, `G5Nw3G_fileMention` and mention+fileLink chips, tabindex=0, vector-effect category icons; site and fallback links; math | PASS | `:41` |
| One Add for link/chip-spanning drag | one Add, exact native quote, editor | one Add near selection; quote exact with no icon chars; assistant source null; zero composer chips before Save | PASS | `:47,48` |
| Save/reopen/restore | chip 0→1, native source with message/seq, reload restore | chip 0→1; response ref message-id/seq match event; reopen Edit; reload restores chip and reopens | PASS | `:49,51,53,60,61` |
| Zero pre-Save writes / no comment Send | no draft before Save, only authorized prompt | composer chips 0 before Save; exactly one session/prompt; no Send | PASS | `:48,104` |
| Negatives | user message rejected | user-message drag offers no Add | PASS | `:68` |
| Plain assistant, math, Markdown link/nonlink/math, Code, Plain, invalidation | prior behaviors green | all PASS | PASS | `:65,67,72,74,76,77,80,83,84,87,88` |
| PDF preview local chain | wrapper facts, document-slot chain, ready layer/sentinel, one Add, filename-only source | chain `wrapper > body > sidebar.right.tab.document > section`; quote `second`, `Source: report.pdf` | PASS | `:91,93,94,95` |
| Office preview local chain | wrapper facts, exact native-slot chain, ready layer/sentinel, one Add, filename-only source | chain `wrapper > body > sidebar.right.tab.document > sidebar.right.tab.document.office.native > div.Ku8BfW_body (no slot, not owner/control) > sidebar.right.tab.document.office.pdf > section`; quote `second`, `Source: report.docx` | PASS | `:98,100,101,102` |
| Cleanup | session/workspace removed, browser/host/profile/home removed, active GUI untouched | archive + delete ok; cleanup flags all true; active hashes identical; stray=0; worktree status unchanged | PASS | `:108,110,111,112` |

## Log review
- `reviewer-i011-run10.log:105`: no page errors and no failed requests; the seven console messages are benign resource 404s (already present in prior passing runs) and the two font-body capture notes at `:55,57` are Playwright protocol diagnostics, not page failures.
- `reviewer-i011-run10.log:101`: Office container facts are `tag=DIV`, `slot=null`, `htmlDiv=true`, `ownerOrControl=false`, class `Ku8BfW_body`; slot list is exactly `[document, office.native, office.pdf]`.
- `reviewer-i011-run10.log:94`: PDF slot list is exactly `[document]`, confirming PDF behavior is unchanged.

## Failures and retries
- Earlier failed attempts `reviewer-i011-run1…run9.log` are preserved unchanged: run7 was the pre-fix PreviewFrame wrapper failure; run8/run9 were the pre-fix Office native-slot failures that produced the approved round-4 delta.
- Round-3 run10 was the first live attempt on the sealed client and passed all 41 checks (`reviewer-i011-run10.log:113`).

## Residual human UX checks
- None required by UC-036; visual polish at full scale remains ordinary reviewer-observed UX outside the gate.

## Cleanup
- Disposable session archived (`reviewer-i011-run10.log:108`), disposable workspace deleted (`:110`), browser/profile/host/fixture/DSH_HOME removed, host PID `1448278` not alive, stray-process count 0, active profile hashes unchanged, port-3080 listener PID 362881 unchanged, worktree status unchanged (`:111,112`).
