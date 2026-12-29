#!/usr/bin/env python3
"""INT-006 spec review round 8: numeric feasibility check of SD-030 v8 model.

Uses the round-7 debug geometries (probe-r7-debug-katex-cause.log and
probe-r7-debug-causes.log) to check that the new no-inset primary/fallback
placement yields a non-null placement for the two prior cases that failed under
v7 (INT-005 katex-whole; INT-004 start-inside-glyph). Spec-only probe; no
product/test/.hai edits.
"""
from __future__ import annotations

HN, GAP, INSET = 30.0, 8.0, 12.0

def place(anchor, size, B, inset=0.0):
    W, P = size
    if B[2] - B[0] <= 0 or B[3] - B[1] <= 0 or B[3] - B[1] < HN:
        return None
    above = anchor[1] - GAP - HN
    preferred = above if above >= B[1] else anchor[3] + GAP
    native_top = max(B[1], min(preferred, B[3] - HN))
    native_bottom = native_top + HN
    safe = (B[0] + inset, B[1] + inset, B[2] - inset, B[3] - inset)
    def fits(x, y):
        return (x >= safe[0] and x + W <= safe[2] and y >= safe[1] and y + P <= safe[3]
                and (y + P <= native_top or y >= native_bottom))
    primary_top = anchor[3] + GAP if above >= B[1] else anchor[1] - GAP - P
    primary_left = max(B[0], min((anchor[0] + anchor[2] - W) / 2, B[2] - W))
    if fits(primary_left, primary_top):
        return {"left": primary_left, "top": primary_top, "band": (native_top, native_bottom), "side": "primary"}
    side_top = anchor[1] if above >= B[1] else anchor[3] - P
    for left in (anchor[2] + GAP, anchor[0] - GAP - W):
        if fits(left, side_top):
            return {"left": left, "top": side_top, "band": (native_top, native_bottom), "side": "side"}
    return None

cases = {
    # round-7 debug-katex: visible bounds {20,0,940,1200}, anchor 1x1 {20,54,21,55},
    # measured Add 133.15625 x 37.5.
    "katex-whole": ((20.0, 54.0, 21.0, 55.0), (133.15625, 37.5), (20.0, 0.0, 940.0, 1200.0)),
    # round-7 debug-causes: start-inside-glyph selection; with S=assistant Markdown
    # root, bounds are the normal chat owner bounds {20,0,940,1200} (same fixture
    # geometry as katex) rather than the SVG glyph box {55.34,55,69.34,69}.
    # Check both plausible first-visible-line anchors from the fixture.
    "start-inside-glyph/text-anchor": ((69.34375, 54.0, 128.453125, 73.0), (133.15625, 37.5), (20.0, 0.0, 940.0, 1200.0)),
    "start-inside-glyph/glyph-anchor": ((55.34375, 55.0, 69.34375, 69.0), (133.15625, 37.5), (20.0, 0.0, 940.0, 1200.0)),
    "start-inside-glyph/collapsed-v7-SVG-B": ((69.34375, 54.0, 128.453125, 73.0), (133.15625, 37.5), (55.34375, 55.0, 69.34375, 69.0)),
}
for name, (anchor, size, B) in cases.items():
    old = place(anchor, size, B, inset=INSET)
    new = place(anchor, size, B, inset=0.0)
    print(f"{name}: v7-inset12={old} v8={new}")
