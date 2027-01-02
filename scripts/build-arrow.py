#!/usr/bin/env python3
"""Draws the Community icon and cover: PINTEREST over FIGMA, where the pink I is
an arrow driven into the red I. On the cover the arrow carries the word "to".

Every letter is one outline built for the box it fills, so curves stay round at
any width. No font is used.

  python3 scripts/build-arrow.py      # writes assets/arrow/{icon,cover}.{svg,html}
"""
import os
from math import sqrt

WINE, PINK, RED = '#4a0820', '#ffb8cc', '#ff5436'


class Pen:
    def __init__(self, x, y): self.x, self.y, self.d = x, y, []
    def _p(self, c, *v): self.d.append(c + ' '.join(f'{n:.3f}'.rstrip('0').rstrip('.') for n in v)); return self
    def M(self, x, y): return self._p('M', x + self.x, y + self.y)
    def L(self, x, y): return self._p('L', x + self.x, y + self.y)
    def H(self, x): return self._p('H', x + self.x)
    def V(self, y): return self._p('V', y + self.y)
    def A(self, r, x, y, sweep=1, large=0, ry=None): return self._p('A', r, ry or r, 0, large, sweep, x + self.x, y + self.y)
    def Z(self): self.d.append('Z'); return self
    def hole(self, cx, cy, r): return self.M(cx - r, cy).A(r, cx + r, cy, 0).A(r, cx - r, cy, 0).Z()


def letter(ch, x, y, w, h, fill, slit, hole, stem=None):
    """slit: width of the cuts; hole: radius of the counters."""
    p, t, s = Pen(x, y), slit / 2, stem or w * .48
    def cut_right(a, b): p.V(b - t).H(a).A(t, a, b + t, 0).H(w)          # running down the right edge
    def cut_up(a, b): p.H(a + t).V(b).A(t, a - t, b, 0).V(h)             # running left along the baseline
    if ch == 'P':
        bh = .77 * h; r = min(w, bh) / 2
        p.M(0, h).V(r).A(r, r, 0).H(w - r).A(r, w, r).V(bh - r).A(r, w - r, bh).H(s).V(h).Z().hole(s + w * .03, bh / 2, hole)
    elif ch == 'F':
        r = min(w * .6, h * .385)
        p.M(0, h).V(r).A(r, r, 0).H(w); cut_right(s + w * .02, .345 * h); p.V(.69 * h).H(s).V(h).Z()
    elif ch == 'N':
        p.M(0, 0).H(w / 2).A(w / 2, w, w / 2).V(h); cut_up(w / 2, .46 * h); p.H(0).Z()
    elif ch == 'T':
        p.M(0, 0).H(w).V(.36 * h).H((w + s) / 2).V(h).H((w - s) / 2).V(.36 * h).H(0).Z()
    elif ch == 'E':
        r = min(w * .74, h / 2)
        p.M(r, 0).H(w); cut_right(.54 * w, .34 * h); cut_right(.54 * w, .66 * h); p.V(h).H(r).A(r, 0, h - r).V(r).A(r, r, 0).Z()
    elif ch == 'R':
        bw, bh, leg = .95 * w, .74 * h, .64 * h; r = min(bw, bh) / 2
        xi = bw - r + sqrt(r * r - (leg - bh + r) ** 2)
        p.M(0, h).V(r).A(r, r, 0).H(bw - r).A(r, bw, r).V(bh - r).A(r, xi, leg).A(w - xi, w, leg + w * .27, ry=w * .27).V(h)
        cut_up(w / 2, .86 * h); p.Z().hole(bw / 2, bh / 2, hole)
    elif ch == 'S':
        r, a, b = .49 * w, .325 * h, .675 * h; cy = .34 * h + r
        xi = w - r + sqrt(r * r - (a + t - cy) ** 2)
        p.M(r, 0).H(w).V(a - t).H(.57 * w).A(t, .57 * w, a + t, 0).H(xi).A(r, w, cy).V(h - r).A(r, w - r, h)
        p.H(0).V(b + t).H(.43 * w).A(t, .43 * w, b - t, 0).H(w - xi).A(r, 0, h - cy).V(r).A(r, r, 0).Z()
    elif ch == 'G':
        r = min(w, h) / 2; q = .55 * r; cx, top = .53 * w, h / 2 - .72 * hole; bot = top + slit
        edge = lambda yy: cx + sqrt(hole ** 2 - (yy - h / 2) ** 2)
        p.M(r, 0).H(w - q).A(q, w, q).V(top).H(edge(top)).A(hole, edge(bot), bot, 0, 1).H(w).V(h).H(r).A(r, 0, h - r).V(r).A(r, r, 0).Z()
    elif ch == 'M':
        r = .29 * w
        p.M(0, 0).H(r).A(r, w / 2, r - sqrt(r * r - (w / 2 - r) ** 2)).A(r, w - r, 0).A(r, w, r).V(h)
        cut_up(.665 * w, .46 * h); cut_up(.335 * w, .46 * h); p.H(0).Z()
    elif ch == 'A':
        r = w / 2
        p.M(0, h).V(r).A(r, r, 0).A(r, w, r).V(h); cut_up(w / 2, .78 * h); p.Z().hole(w / 2, r, hole)
    return f'<path id="{ch}" d="{"".join(p.d)}" fill="{fill}" fill-rule="evenodd"/>'


def arrow(x, y1, h1, y2, h2, w, gap):
    """The two I's: the pink one ends in a point, the red one is notched to take it."""
    d = .46 * w; top = y1 + h1 + gap * sqrt(1 + (2 * d / w) ** 2)
    a = Pen(x, y1).M(0, 0).H(w).V(h1).L(w / 2, h1 + d).L(0, h1).Z()
    b = Pen(x, top).M(0, 0).L(w / 2, d).L(w, 0).V(y2 + h2 - top).H(0).Z()
    return f'<path id="I-Pinterest" d="{"".join(a.d)}" fill="{PINK}"/><path id="I-Figma" d="{"".join(b.d)}" fill="{RED}"/>'


def to(x, y1, h1, w, gap, h=112):
    """The word "to", cut out of the pink arrow and read down it. The o sits on the
    arrow's axis, one gap away from both edges of the point."""
    s, l, bar, r, q = .34 * h, .13 * h, .20 * h, .30 * h, .07 * h
    tw, top, R, d = .60 * h, .24 * h, .38 * h, .46 * w
    t = Pen(0, 0).M(l, 0).H(l + s).V(top).H(tw).V(top + bar).H(l + s).V(h - bar - q).A(q, l + s + q, h - bar, 0).H(tw).V(h).H(l + r).A(r, l, h - r).V(top + bar).H(0).V(top).H(l).Z()
    cx, cy = tw + .06 * h + R, h - R
    o = Pen(0, 0).hole(cx, cy, R).hole(cx, cy, .115 * h)
    oy = y1 + h1 + d - (R + gap) * sqrt(1 + (2 * d / w) ** 2)   # centre of the o on the canvas
    return (f'<g id="to" transform="translate({x + w / 2 + cy:.3f} {oy - cx:.3f}) rotate(90)" fill="{WINE}" fill-rule="evenodd">'
            f'<path id="t" d="{"".join(t.d)}"/><path id="o" d="{"".join(o.d)}"/></g>')


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{WINE}"/>{body}</svg>'


def cover():
    W, H, M, G = 1920, 1080, 40, 14; h1, pw, iw = 352, 270, 168  # Figma crops any other ratio
    y2 = M + h1 + G; h2 = H - M - y2; x0 = M + pw + iw + 2 * G
    o = letter('P', M, M, pw, h1, PINK, 18, 27) + letter('F', M, y2, pw, h2, RED, 18, 0) + arrow(M + pw + G, M, h1, y2, h2, iw, G)
    for text, natural, y, h, fill, hole in (('NTEREST', (234, 216, 208, 238, 208, 206, 216), M, h1, PINK, 23), ('GMA', (285, 345, 262), y2, h2, RED, 46)):
        unit, x = (W - M - x0 - G * (len(text) - 1)) / sum(natural), x0
        for ch, n in zip(text, natural):
            o += letter(ch, x, y, n * unit, h, fill, 18, hole); x += n * unit + G
    return svg(W, H, o + to(M + pw + G, M, h1, iw, G))


def icon():
    M, G, h, pw, iw = 9, 3, 53.5, 72, 35; y2 = M + h + G
    return svg(128, 128, letter('P', M, M, pw, h, PINK, 4.5, 6.5, iw) + letter('F', M, y2, pw, h, RED, 4.5, 0, iw) + arrow(M + pw + G, M, h, y2, h, iw, G))


if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'arrow'); os.makedirs(out, exist_ok=True)
    for name, s in (('cover', cover()), ('icon', icon())):
        open(f'{out}/{name}.svg', 'w').write(s)
        open(f'{out}/{name}.html', 'w').write(f'<!DOCTYPE html><meta charset="utf-8"><style>body{{margin:0}}svg{{display:block}}</style>{s}')
