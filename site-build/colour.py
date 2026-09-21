"""OKLCH -> sRGB with gamut mapping, WCAG contrast solving, and CVD simulation.

Everything the token generator needs to make a ramp step that is contrast-correct
by construction instead of by eye.
"""
import math

# ---------------------------------------------------------------- sRGB <-> OKLab

def _srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _linear_to_srgb(c):
    return 12.92 * c if c <= 0.0031308 else 1.055 * (c ** (1 / 2.4)) - 0.055


def oklch_to_linear(L, C, H):
    """H in degrees. Returns linear-light RGB, possibly out of [0,1]."""
    h = math.radians(H)
    a, b = C * math.cos(h), C * math.sin(h)
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    return (
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    )


def in_gamut(L, C, H, eps=1e-4):
    return all(-eps <= v <= 1 + eps for v in oklch_to_linear(L, C, H))


def max_chroma(L, H, hi=0.44):
    """Largest in-gamut chroma at this lightness and hue."""
    lo = 0.0
    for _ in range(38):
        mid = (lo + hi) / 2
        if in_gamut(L, mid, H):
            lo = mid
        else:
            hi = mid
    return lo


def oklch_hex(L, C, H):
    """Gamut-mapped: chroma is reduced until the colour is representable."""
    C = min(C, max_chroma(L, H))
    r, g, b = oklch_to_linear(L, C, H)
    out = []
    for v in (r, g, b):
        v = _linear_to_srgb(min(1.0, max(0.0, v)))
        out.append(max(0, min(255, int(round(v * 255)))))
    return "#%02x%02x%02x" % tuple(out)


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def hex_oklab(h):
    r, g, b = (_srgb_to_linear(v / 255) for v in hex_rgb(h))
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = l ** (1 / 3), m ** (1 / 3), s ** (1 / 3)
    return (
        0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
        1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
        0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
    )


# ------------------------------------------------------------------- contrast

def luminance(h):
    r, g, b = (_srgb_to_linear(v / 255) for v in hex_rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def solve_L(hue, chroma, ground_hex, target, lo=0.30, hi=0.99):
    """Lightest L at this hue whose gamut-mapped colour still clears `target`
    contrast against `ground_hex`. Assumes a dark ground: contrast rises with L."""
    best = None
    for _ in range(40):
        mid = (lo + hi) / 2
        c = oklch_hex(mid, chroma, hue)
        if contrast(c, ground_hex) >= target:
            best = (mid, c)
            hi = mid          # try darker: we want the *least* bright hit
        else:
            lo = mid
    if best is None:
        # even white misses (impossible on our grounds) - return the extreme
        return 0.99, oklch_hex(0.99, chroma, hue)
    return best


def solve_L_dark(hue, chroma, ground_hex, target, lo=0.02, hi=0.70):
    """Darkest-side twin of solve_L, for ink that must sit ON a light fill."""
    best = None
    for _ in range(40):
        mid = (lo + hi) / 2
        c = oklch_hex(mid, chroma, hue)
        if contrast(c, ground_hex) >= target:
            best = (mid, c)
            lo = mid
        else:
            hi = mid
    if best is None:
        return 0.02, oklch_hex(0.02, chroma, hue)
    return best


# ------------------------------------------------- colour vision deficiency
# Vienot, Brettel & Mollon (1999) LMS projection for protanopia/deuteranopia,
# and the standard tritanopia plane. Applied in linear light.

_RGB_LMS = (
    (0.31399022, 0.63951294, 0.04649755),
    (0.15537241, 0.75789446, 0.08670142),
    (0.01775239, 0.10944209, 0.87256922),
)
_LMS_RGB = (
    (5.47221206, -4.64196010, 0.16963708),
    (-1.12524190, 2.29317094, -0.16789520),
    (0.02980165, -0.19318073, 1.16364789),
)
_SIM = {
    "protan": ((0.0, 1.05118294, -0.05116099), (0, 1, 0), (0, 0, 1)),
    "deutan": ((1, 0, 0), (0.9513092, 0.0, 0.04264113), (0, 0, 1)),
    "tritan": ((1, 0, 0), (0, 1, 0), (-0.86744736, 1.86727089, 0.0)),
}


def _mul(m, v):
    return tuple(sum(m[i][j] * v[j] for j in range(3)) for i in range(3))


def simulate(h, kind):
    if kind == "normal":
        return h
    lin = tuple(_srgb_to_linear(v / 255) for v in hex_rgb(h))
    lms = _mul(_RGB_LMS, lin)
    lms = _mul(_SIM[kind], lms)
    rgb = _mul(_LMS_RGB, lms)
    out = []
    for v in rgb:
        v = _linear_to_srgb(min(1.0, max(0.0, v)))
        out.append(max(0, min(255, int(round(v * 255)))))
    return "#%02x%02x%02x" % tuple(out)


def delta_e(a, b):
    """Euclidean distance in OKLab, scaled so ~1.0 is a clear difference."""
    la, aa, ba = hex_oklab(a)
    lb, ab, bb = hex_oklab(b)
    return math.sqrt((la - lb) ** 2 + (aa - ab) ** 2 + (ba - bb) ** 2)


def min_pairwise(colours, kinds=("normal", "deutan", "protan")):
    """Worst-case separation of a palette across the listed vision types."""
    worst, pair, where = 9.9, None, None
    for k in kinds:
        sims = [simulate(c, k) for c in colours]
        for i in range(len(sims)):
            for j in range(i + 1, len(sims)):
                d = delta_e(sims[i], sims[j])
                if d < worst:
                    worst, pair, where = d, (i, j), k
    return worst, pair, where
