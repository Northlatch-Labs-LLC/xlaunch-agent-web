"""12 tool/agent identity colours for the dark-only agent site.
Each clears 4.5:1 on --bg-raised (#121715) so a block reads as a mark and a
label in the same colour reads as text; hues are spread to maximise the worst
pairwise OKLab separation under normal, deutan and protan vision."""
import itertools, json, sys
from colour import solve_L, oklch_hex, contrast, min_pairwise
G = "#121715"
best = None
for off in range(0, 30, 2):
    hues = [(off + i * 30) % 360 for i in range(12)]
    cols = []
    for h in hues:
        r = solve_L(h, 0.13, G, 5.0)
        cols.append(r[1] if isinstance(r, tuple) else r)
    score = min_pairwise(cols)
    score = score[0] if isinstance(score, tuple) else score
    if best is None or score > best[0]: best = (score, off, cols)
score, off, cols = best
print("offset", off, "worst separation", round(score, 4))
for c in cols: print(c, round(contrast(c, G), 2))
json.dump(cols, open("identity-agent.json", "w"))
