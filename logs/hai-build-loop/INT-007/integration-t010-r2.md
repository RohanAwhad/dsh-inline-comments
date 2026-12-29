# INT-007 T-010 round-2 reviewer evidence

**Verdict for G-INT007-1/T-010: PASS.** Independent rerun on the current working tree.

## Environment / seals
- Workspace verified with `python3 "$HOME/.dsh/skills/hai-build-loop/scripts/worktree.py" verify --worktree-root "$PWD"` (exit 0); source_root/worktree_root/branch/base_commit match the four workspace fields; HEAD `bb5c97dbc5bca1d9678f3f8af88dc26806881dff`.
- `npm --prefix .hai run validate-state -- state.yaml` exit 0: `valid: 7 intents, 16 decisions, 15 instructions, 4 research, 1 assumptions, 6 observations, 0 unapproved actions, 32 evidence, 0 open questions`.
- `.hai/state.yaml` SHA-256 `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4`; `captured_through: 2d4fbb6d-d9fd-4879-898c-bfd3fdbf7425` occurs once.
- `spec.md` SHA-256 `e75efdf2679a225edd429e31c754a037dd95443445d9ac435053751a32e8a26d`; first 134644 bytes SHA-256 `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`.
- `sha256sum -c logs/hai-spec-loop/INT-007/pins.sha256`: 38/38 OK. Installed DSH `0.3.0-rc.5`; package.json SHA-256 `fe1647c581a684e0ed0ae5b7ac223965cf57720957a98107286a88c3d83a6399`.
- `client.js` before/after `npm run build`: `b6cfe4e552154b90a18dd11e77b3095310fb6f52b54ee0ada36f5ec3ce0582bd`; fresh build exit 0 and byte-identical.

## Commands and results
| Command | Result | Evidence |
|---|---|---|
| `npm run check` | exit 0 | tsc --noEmit |
| `npm run build` | exit 0, client.js unchanged | client SHA `b6cfe4e5…` |
| `npm test` | 118/118 pass, 0 fail/cancelled/skipped/todo | `reviewer-r2-t010.log:123-129` |
| `CHROME_BIN=/usr/bin/google-chrome npm test` | 118/118 pass, 0 fail/cancelled/skipped/todo | `reviewer-r2-t010-chrome.log:123-129` |
| `git diff HEAD --numstat` | client 41/15, selection 43/17, test 969/0 | no deleted test lines |
| `git status --porcelain=v1` | only `M client.js`, `M src/selection.ts`, `M test/selection.test.ts` | no package/deps/spec/state changes |

## Code-review checks
- Production diff is limited to `src/selection.ts` (and its built `client.js`): the separate 0.3 LinkIcon `vector-effect` allowlist, 0.3 chip tokens/optional exact `tabindex="0"`, `G5Nw3G_markdown` root scaffold token, and the private `previewFrameBody(body, owner)` wrapper predicate used only by `pdfSelection` (`src/selection.ts:669-683`, `src/selection.ts:867`).
- Wrapper predicate is fail-closed: exactly one `[data-textpreview-body]` under the owner and it must be the passage body; old shape requires the body to be the owner's direct child and zero content wrappers under the owner; 0.3 shape requires the body's parent to be the owner's direct child HTML `div[data-textpreview-content]` and exactly one content wrapper; every other parent, wrapper, nesting, multiple body/wrapper or foreign structure returns false. Applied only to PDF/Office `pdfSelection`; markdown/code/plain/HTML never call it. All other PDF/Office checks are unchanged.
- Test diff is purely additive (969 insertions, 0 deletions): 8 prior renderer tests plus 3 wrapper tests, including old direct-body and 0.3 single-wrapper positives, 15 negative wrapper structures × PDF/Office, surface-scope checks, and existing link/chip/math/geometry coverage.
- No AI attribution in the product diff; no secrets in retained logs.

## Residuals
- Carried non-blocking WARN: optional `tabindex="0"` wording permits unshipped old+tabindex / new-without-tabindex combinations; exact attribute predicate still narrow.
- The I-011 live Office failure is outside T-010 scope and is reported in `integration-i011-r2.md`.
