# INT-002 milestone boundaries

Approved spec v2, state and workspace identity are in `../hai-spec-loop/spec-approved.json`. No changes to the source checkout, installed plug-in, peer pins or main branch.

## M1 — value, location provenance, and private codec

- G-INT002-1, UC-010 value safety and UC-012 draft/codec; new UI capture and rendering deferred.
- Inputs: trusted preview resource string, addressed-session catalog root and optional scoped display veto; typed file/optional source-line value; literal v1/v2 refs. Outputs: verified safe labels, exact validated codec/draft text, and no extra state or side effects.
- Keep old reference byte semantics (raw guarded restore vs canonical ref vs exact Send) and guard v2. Product scope is location/value helpers, codec, relevant component tests and rebuilt artifact.
- Gates from worktree root after §10: `npm run check && npm run build && npm test`; `node --test test/locations.test.ts test/comments.test.ts test/format.test.ts`; `node --test test/draft.test.ts test/bundle.test.ts`; independent reviewer-owned `node --test logs/hai-build-loop/INT-002-M1-codec.test.mjs`.

## M2 — capture, editor, and final regression verification

- G-INT002-2 and G-INT002-3: UC-007–013, prior INT-001 replay under INS-001.
- Inputs: one valid owned DOM range with a pinned sidebar preview and source coordinates. Output: original sanitized location saved on the native draft ref, shown in editor and ordinary message; no extra panel, re-attribution, direct send or network side effects.
- Native chips and assistant flow remain unchanged. The USE cases compare real pinned renderer gestures and the recorded codec/draft output. H7 permits needed live testing but default remains isolated and offline.
- Gates from worktree root after §10: repeat M1 component gates and final I-003; `node --test test/selection.test.ts`; independent `node --test logs/hai-build-loop/INT-002-M2-sidebar.test.mjs`; `bash logs/hai-build-loop/INT-002-prior-behavior.sh`. All current and previously accepted behavioral scenarios green; preserve attempts and map only intentionally superseded rail interactions to current native equivalents. Review the full tested snapshot before commit and push.
