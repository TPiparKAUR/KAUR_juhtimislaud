"""Colour difference as seen with normal vision, protanopia and deuteranopia.

Simulation: Machado, Oliveira & Fernandes (2009), severity 1.0, in linear RGB. Difference:
CIEDE2000. The smallest of the three values says how well two chart colours can be told apart.
"""

from __future__ import annotations

import math

Vec = tuple[float, float, float]
NORMAL = ((1.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0))
PROTAN = (
    (0.152286, 1.052583, -0.204868),
    (0.114503, 0.786281, 0.099216),
    (-0.003882, -0.048116, 1.051998),
)
DEUTAN = (
    (0.367322, 0.860646, -0.227968),
    (0.280085, 0.672501, 0.047413),
    (-0.011820, 0.042940, 0.968881),
)
VISIONS: dict[str, tuple[Vec, Vec, Vec]] = {"normal": NORMAL, "protan": PROTAN, "deutan": DEUTAN}


def _apply(matrix: tuple[Vec, Vec, Vec], v: Vec) -> Vec:
    r, g, b = (sum(m * x for m, x in zip(row, v, strict=True)) for row in matrix)
    return r, g, b


def _lab(rgb: Vec, vision: tuple[Vec, Vec, Vec]) -> Vec:
    r, g, b = (
        c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in (x / 255 for x in rgb)
    )
    lin = _apply(vision, (r, g, b))
    lin = (min(1, max(0, lin[0])), min(1, max(0, lin[1])), min(1, max(0, lin[2])))
    to_xyz = (
        (0.4124564, 0.3575761, 0.1804375),
        (0.2126729, 0.7151522, 0.0721750),
        (0.0193339, 0.1191920, 0.9503041),
    )
    x, y, z = _apply(to_xyz, lin)
    fx, fy, fz = (
        t ** (1 / 3) if t > 216 / 24389 else (24389 / 27 * t + 16) / 116
        for t in (x / 0.95047, y, z / 1.08883)
    )
    return 116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)


def ciede2000(p: Vec, q: Vec) -> float:
    l1, a1, b1 = p
    l2, a2, b2 = q
    mean_c = (math.hypot(a1, b1) + math.hypot(a2, b2)) / 2
    g = 0.5 * (1 - math.sqrt(mean_c**7 / (mean_c**7 + 25**7)))
    a1, a2 = a1 * (1 + g), a2 * (1 + g)
    c1, c2 = math.hypot(a1, b1), math.hypot(a2, b2)
    h1 = math.degrees(math.atan2(b1, a1)) % 360 if c1 else 0.0
    h2 = math.degrees(math.atan2(b2, a2)) % 360 if c2 else 0.0
    dh = h2 - h1 if c1 * c2 else 0.0
    dh -= 360 * round(dh / 360) if abs(dh) > 180 else 0
    hue = h1 + h2
    if c1 * c2:
        hue = hue / 2 if abs(h1 - h2) <= 180 else (hue + (360 if hue < 360 else -360)) / 2
    d_hue = 2 * math.sqrt(c1 * c2) * math.sin(math.radians(dh / 2))
    mean_l, mean_c = (l1 + l2) / 2, (c1 + c2) / 2
    t = (
        1
        - 0.17 * math.cos(math.radians(hue - 30))
        + 0.24 * math.cos(math.radians(2 * hue))
        + 0.32 * math.cos(math.radians(3 * hue + 6))
        - 0.20 * math.cos(math.radians(4 * hue - 63))
    )
    sl = 1 + 0.015 * (mean_l - 50) ** 2 / math.sqrt(20 + (mean_l - 50) ** 2)
    sc, sh = 1 + 0.045 * mean_c, 1 + 0.015 * mean_c * t
    rt = -2 * math.sqrt(mean_c**7 / (mean_c**7 + 25**7))
    rt *= math.sin(math.radians(60 * math.exp(-(((hue - 275) / 25) ** 2))))
    dl, dc, dhn = (l2 - l1) / sl, (c2 - c1) / sc, d_hue / sh
    return math.sqrt(dl**2 + dc**2 + dhn**2 + rt * dc * dhn)


def separation(a: Vec, b: Vec) -> float:
    """Smallest CIEDE2000 difference of two sRGB colours (0-255) over the three visions."""
    return min(ciede2000(_lab(a, m), _lab(b, m)) for m in VISIONS.values())
