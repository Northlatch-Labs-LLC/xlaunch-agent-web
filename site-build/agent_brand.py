"""The agent site's logo and icons, from the same construction as js/blocks.js.

logo-*.svg     block X + "launch" in the 5 x 9 block face: X + launch = Xlaunch.
               46 x 9 cells. The X is the accent; the letters are ink.
app-icon.svg   the 11-grid block X on a dark squircle, for macOS, Windows, iOS,
               Android. Safe area kept at 72% so platform masks never cut a block.
favicon.svg    the 9-grid X on the same ground, readable at 16px.
"""
import pathlib, json
OUT = pathlib.Path(__file__).resolve().parent.parent / "agent"
ACCENT, INK, BG = "#45c580", "#e4ece8", "#0a0f0c"
ACCENT_LIGHT, INK_LIGHT = "#1a7d48", "#0a0f0c"   # for light grounds: 5.1:1 and 19:1 on white

def chevron(n, t):
    seam, seen, out = (n - 1) >> 1, set(), []
    for k in range(seam):
        for j in range(t):
            for c in [(k, k + j), (k, n - 1 - k - j), (n - 1 - k, k + j), (n - 1 - k, n - 1 - k - j)]:
                if c not in seen: seen.add(c); out.append(c)
    return out

FACE = {
 "l": ".XX....X....X....X....X....X...XXX...........",
 "a": "...........XXX.....X.XXXXX...X.XXXX..........",
 "u": "..........X...XX...XX...XX..XX.XX.X..........",
 "n": "..........X.XX.XX..XX...XX...XX...X..........",
 "c": "...........XXX.X...XX....X...X.XXX...........",
 "h": "X....X....X.XX.XX..XX...XX...XX...X..........",
 "g": "...........XXXXX...XX...X.XXXX....XX...X.XXX.",
 "e": "...........XXX.X...XXXXXXX.....XXX...........",
 "t": ".X....X...XXXX..X....X....X..X..XX...........",
 "w": "..........X...XX...XX.X.XXX.XXX...X..........",
 "o": "...........XXX.X...XX...XX...X.XXX...........",
 "r": "..........X.XX.XX..XX....X....X..............",
 "k": "X....X....X..X.X.X..XX...X.X..X..X...........",
}
def word(w, x0=11):
    out = []
    for i, ch in enumerate(w):
        f = FACE[ch]
        for r in range(9):
            for c in range(5):
                if f[r * 5 + c] == "X": out.append((x0 + i * 6 + c, r))
    return out

def rects(cells, cell, fill, ox=0, oy=0, k=0.84):
    s = cell * k; o = (cell - s) / 2
    return "".join('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f"/>' % (ox + x * cell + o, oy + y * cell + o, s, s) for x, y in cells)

def logo(w, accent, ink, name):
    cols = 11 + len(w) * 6 - 1; cell = 10
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" role="img" aria-label="Xlaunch">'
           '<title>Xlaunch</title><g fill="%s">%s</g><g fill="%s">%s</g></svg>') % (
        cols * cell, 9 * cell, accent, rects(chevron(9, 2), cell, accent), ink, rects(word(w), cell, ink))
    (OUT / "svg" / name).write_text(svg)

def icon(size, n, t, safe, radius, name):
    span = size * safe; cell = span / n; o = (size - span) / 2
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s} {s}"><title>Xlaunch</title>'
           '<rect width="{s}" height="{s}" rx="{r}" fill="{bg}"/><g fill="{a}">{b}</g></svg>').format(
        s=size, r=radius, bg=BG, a=ACCENT, b=rects(chevron(n, t), cell, ACCENT, o, o, 0.86))
    (OUT / "svg" / name).write_text(svg)

(OUT / "svg").mkdir(parents=True, exist_ok=True)
logo("launch", ACCENT, INK, "logo.svg")
logo("launch", ACCENT_LIGHT, INK_LIGHT, "logo-on-light.svg")
logo("agent", ACCENT, INK, "logo-agent.svg")
logo("work", ACCENT, INK, "logo-work.svg")
icon(1024, 11, 2, 0.62, 228, "app-icon.svg")     # squircle-ish radius, macOS grid
icon(64, 9, 2, 0.74, 14, "favicon.svg")
# the bare mark, currentColor, for inlining anywhere
m = rects(chevron(11, 2), 10, "")
(OUT / "svg" / "mark.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110" fill="currentColor"><title>Xlaunch</title>%s</svg>' % m)
print("ok", sorted(p.name for p in (OUT / "svg").iterdir()))
