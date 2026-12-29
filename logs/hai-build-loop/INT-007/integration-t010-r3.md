# INT-007 T-010 round-3 reviewer evidence

**Verdict for G-INT007-1/T-010: PASS.** Independent rerun on the reviewed working tree.

## Environment / seals
- Workspace verified with `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"` (exit 0): source_root/worktree_root/branch/base_commit match the four workspace fields; HEAD `65e0d0f6dbec767e18b053e5a033c38ee62bdb17`; base `eb097dc95e569b7c1e062c511d6358cb03c0ac31` is an ancestor.
- State validate exit 0: `valid: 7 intents, 16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions` (`reviewer-r3-state-validate.log:4`).
- `.hai/state.yaml` SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`; `captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425` occurs once.
- `spec.md` SHA-256 `b9717407d793ec5de907741020ff78b18edb423fe0452d3ef6fe4a821c45edf3`; first 134644 bytes SHA-256 `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`.
- `sha256sum -c logs/hai-spec-loop/INT-007/pins.sha256`: 44/44 OK (`reviewer-r3-pins.log`).
- Node `v24.24.0`; installed DSH `0.3.0-rc.5`, package.json SHA-256 `fe1647c581a684e0ed0ae5b7ac223965cf57720957a98107286a88c3d83a6399`; Playwright `1.62.1`.

## Commands and results
| Command | Result | Evidence |
|---|---|---|
| `npm run check` | exit 0 (tsc --noEmit) | reviewer run |
| `npm run build` | exit 0; `client.js` byte-identical before/after `6a8c718aa8f695e27f6b1c29bb3b5e56fada810d912743049fa544e9588568fa` | reviewer run |
| `CHROME_BIN=/usr/bin/google-chrome npm test` | exit 0; 121 tests, 121 pass, 0 fail/cancelled/skipped/todo | `reviewer-r3-t010.log:126-132` |
| `git diff HEAD --numstat` | client `55/17`, selection `63/20`, test `1202/0` | no deleted test lines |
| `git diff --check` | exit 0 | reviewer run |
| `git status --porcelain=v1` | only `M client.js`, `M src/selection.ts`, `M test/selection.test.ts` | no package/deps/spec/state/DSH changes |

## Code-review checks
- Production changes remain local to `src/selection.ts` (and its built `client.js`): separate 0.3 LinkIcon `vector-effect` allowlist, 0.3 chip token/tabindex predicates, `G5Nw3G_markdown` root scaffold token, private `previewFrameBody` wrapper predicate, and private `officeNativeChain` predicate.
- `glyphShape/glyphGroup/glyphTree` accept `vector-effect` only on `path` descendants, only when the link allowlist is enabled, and only at exact value `non-scaling-stroke`; non-path shapes, svg/g elements, old chip icons and the shared math shape set stay unchanged.
- `officeNativeChain` requires exactly one document slot, one `office.native` slot, one HTML-div OfficeBody container (no `data-slot`, not owner/control), one `office.pdf` slot and the frame in that exact parent chain; old accepted Office chains remain positive; PDF's branch is unchanged; slot wrappers are fail-closed for missing/duplicate/nested/wrong-name/non-div/foreign/extra/mixed cases.
- Test diff is purely additive (1202 insertions, 0 deletions): 107 baseline + 8 link/chip/math + 3 PreviewFrame wrapper + 3 Office native-slot tests. No existing assertion was removed or weakened.
- No AI attribution (`git diff` scan clean). Reviewer wrote only ignored logs/harness/evidence files.

## Residuals
- Carried non-blocking WARN: optional `tabindex="0"` wording permits unshipped old+tabindex/new-without-tabindex combinations; exact predicate remains narrow.
