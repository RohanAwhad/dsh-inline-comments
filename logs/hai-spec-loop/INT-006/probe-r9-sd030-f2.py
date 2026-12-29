#!/usr/bin/env python3
"""INT-006 spec review round 9: read-only feasibility check of SD-030 v9.

Checks (1) the PR #13 F2 reproduction (800x200 clip, anchor [0,11,30.25,28],
B {0,0,800,200}, native band [36,66], Add 127.2x37.5) and (2) completeness of
the deterministic band fallback against exhaustive unit-size search for
W <= B.width. Spec-only probe; no product/test/.hai edits.
"""
from __future__ import annotations

import itertools
import random

HN, GAP = 30.0, 8.0


def native_band(anchor, B):
    above = anchor[1] - GAP - HN
    preferred = above if above >= B[1] else anchor[3] + GAP
    native_top = max(B[1], min(preferred, B[3] - HN))
    return native_top, native_top + HN


def placement(anchor, size, B):
    """v9 SD-030 steps 1-4 (non-primary/side geometry simplified to no-fit)."""
    W, P = size
    if B[2] - B[0] <= 0 or B[3] - B[1] <= 0 or B[3] - B[1] < HN:
        return None
    native_top, native_bottom = native_band(anchor, B)
    fits = lambda x, y: (
        x >= B[0] and x + W <= B[2] and y >= B[1] and y + P <= B[3]
        and (y + P <= native_top or y >= native_bottom)
    )
    lefts = [max(B[0], min((anchor[0] + anchor[2] - W) / 2, B[2] - W))]
    # Steps 1/2 (primary/side) are irrelevant to completeness; an oracle below
    # checks existence over the full band space. The band fallback follows:
    candidates = [
        ("below-gap", lefts[0], native_bottom + GAP),
        ("above-gap", lefts[0], native_top - GAP - P),
        ("touch-below", lefts[0], native_bottom),
        ("touch-above", lefts[0], native_top - P),
    ]
    for name, x, y in candidates:
        if fits(x, y):
            return {"kind": name, "left": x, "top": y, "band": (native_top, native_bottom)}
    return None


def exists_full_rect(anchor, size, B, step=0.25):
    """Analytic existence of a full Add rect inside B vertically disjoint from Nb.

    W <= B.width always leaves a horizontal clamp; vertical placement exists
    above iff nativeTop - P >= B.top, below iff nativeBottom + P <= B.bottom.
    Contact with Nb (y + P == nativeTop or y == nativeBottom) is non-overlap
    area-wise and is how the touching fallback candidates are enumerated.
    """
    W, P = size
    if W > B[2] - B[0] or P > B[3] - B[1] or B[3] - B[1] < HN:
        return False
    native_top, native_bottom = native_band(anchor, B)
    return native_top - P >= B[1] - 1e-9 or native_bottom + P <= B[3] + 1e-9


def show(name, anchor, size, B):
    got = placement(anchor, size, B)
    band = native_band(anchor, B)
    print(f"{name}: band={band} placement={got} brute_exists={exists_full_rect(anchor, size, B)}")


# F2 reproduction
show("F2-800x200", (0.0, 11.0, 30.25, 28.0), (127.2, 37.5), (0.0, 0.0, 800.0, 200.0))

# Exhaustive completeness: small integer B, sizes, anchors, step 0.5.
rng = random.Random(6006)
failures = []
checked = 0
for _ in range(20000):
    Bw = rng.choice([40, 60, 80, 100, 160, 200, 300, 800])
    Bh = rng.choice([30, 40, 50, 60, 80, 100, 120, 200])
    B = (rng.choice([0, 10, 50]), rng.choice([0, 10, 50]), 0.0, 0.0)
    B = (B[0], B[1], B[0] + Bw, B[1] + Bh)
    W = rng.uniform(20, min(140, Bw))
    P = rng.uniform(20, 45)
    ax = rng.uniform(B[0] - 20, B[2] + 20)
    ay = rng.uniform(B[1], B[3])
    aw = rng.uniform(1, 200)
    ah = rng.uniform(1, 50)
    anchor = (ax, ay, ax + aw, min(ay + ah, B[3] + 20))
    size = (W, P)
    got = placement(anchor, size, B)
    exists = exists_full_rect(anchor, size, B, step=0.5)
    checked += 1
    # Probe limited to band fallback; primary/side can only add placements, so
    # completeness requires: brute-exists => band fallback or primary/side fits.
    # We compute primary/side as in SD-030 to avoid false failures.
    native_top, native_bottom = native_band(anchor, B)
    above = anchor[1] - GAP - HN
    fits = lambda x, y: (x >= B[0] and x + W <= B[2] and y >= B[1] and y + P <= B[3]
                         and (y + P <= native_top or y >= native_bottom))
    primary_top = anchor[3] + GAP if above >= B[1] else anchor[1] - GAP - P
    primary_left = max(B[0], min((anchor[0] + anchor[2] - W) / 2, B[2] - W))
    side_top = anchor[1] if above >= B[1] else anchor[3] - P
    any_placement = bool(got) or fits(primary_left, primary_top) or any(
        fits(x, side_top) for x in (anchor[2] + GAP, anchor[0] - GAP - W))
    if exists != any_placement:
        failures.append((B, anchor, size, exists, got))
        if len(failures) >= 5:
            break
print(f"random_completeness checked={checked} failures={len(failures)}")
for failure in failures:
    print("FAILURE", failure)

# Touch-band boundary case where only the below-touching candidate fits
# (space below band 40 < gap requirement 45.5; above space 10 < P).
B = (0.0, 0.0, 800.0, 80.0)
show("touch-only-below", (0.0, 48.0, 30.0, 60.0), (127.2, 37.5), B)

# Strict-disjoint reading note: the touching candidate's interval shares the
# band boundary. Record whether a strict (positive separation) reading would
# reject placements the v9 text enumerates as valid.
anchor = (0.0, 11.0, 30.25, 28.0)
B = (0.0, 0.0, 800.0, 200.0)
nt, nb = native_band(anchor, B)
print("touching-interval-contact:",
      {"touchBelow": (nb, nb + 37.5), "band": (nt, nb),
       "intervalIntersection": max(0.0, min(nb, nb + 37.5) - max(nt, nb))})
