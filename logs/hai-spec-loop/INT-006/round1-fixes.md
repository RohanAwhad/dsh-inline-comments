# INT-006 spec revision — round-1 SPEC_BLOCKER fixes

Spec: `/home/rohan/1_Projects/dsh_plugins/dsh-inline-comments/.hai-worktrees/INT-006-scroll-popup/spec.md`
Version: INT-006 **Version 2**
SHA-256: `0fa09d694ec73436620075b546de51a2053127f6712d6869154ee902750fcbeb`
Preserved prefix (lines 1–484): `29d01c1778d4ee3fef4496fe0cc35e5feb0c42dd8039e13aaf6ad82b01ab39ed`
State: `c116ca1c48bd8611e9102bd4a7e976f2a6f4811f5b4bea9a2a8e86bd0c2891c4` (unchanged)

Addressed only the three SPEC_BLOCKER findings:
- **F-INT006-01:** SD-027 (line 554), I-013 (line 580), Escalations (line 559) and G-INT006-2 (line 651) now explicitly authorize run-owned-copy-only replacement of the prior `@local/dsh-inline-comments` client-id/registration expected string with `@rohanawhad/dsh-inline-comments`, naming the prior-inputs files, commit-`51c4a845` extracted files, current fixture files and INT-004/INT-005 runner assertions. Behavioral assertions stay unchanged; prior harnesses are not byte-identical only in recorded environment/pin, identity/seal and UC-002 edits.
- **F-INT006-02:** SD-027 and I-013 now explicitly authorize run-owned-copy-only remapping of ONLY the historical INT-004/INT-005 `SEALED_CLIENT_SHA256` constants (and optional `INT004_CLIENT_SHA256`/`INT005_CLIENT_SHA256` env expectations) to the final sealed `INT006_CLIENT_SHA256`; every behavioral assertion is preserved and diffs/hashes must be recorded.
- **F-INT006-03:** I-013 lines 582–610 now replace the old scroll-dismissal step with hidden-not-dismissed assertions for the fixture's true geometry (selection y≈1..16 wholly above preview clip top 76): pending state retained, no editor, no visible/hittable stale Add (absence/unmount/visibility-hidden all acceptable), then scroll back to 0 restores the same one Add visible/hittable at the selection without a new gesture. The false "still visible" comment is removed; all other old-suite behavior is preserved.

WARN/NIT F-INT006-04..08 were intentionally not acted on in this round.
No product code, tests or `.hai` authority files changed; only `spec.md` and ignored spec-loop evidence files.
