#!/usr/bin/env python3
"""Draws the Community icon and cover as SVG: the name set as a masonry wall.

Every letter is a pin: a w x h card with slots cut out of it, so it can be any
height and still fill its column. The lettering is drawn here, no font needed.

  python3 scripts/build-wall.py            # writes assets/wall/{icon,cover}.svg and .html
"""
import os, textwrap

WINE, PINK, VERMILION, ROSE = '#4a0820', '#ffb8cc', '#ff5436', '#8e1d42'
_id = 0

def letter(ch, x, y, w, h, fill, bg, r=14, g=9):
    global _id; _id += 1
    o = []; c, big = w / 2, w / 2; n = g * .7
    def rect(X, Y, W, H, col=bg, q=None):
        o.append(f'<rect x="{X:.2f}" y="{Y:.2f}" width="{W:.2f}" height="{H:.2f}" rx="{g/2 if q is None else q:.2f}" fill="{col}"/>')
    def path(d, col=bg): o.append(f'<path d="{d}" fill="{col}"/>')
    def card(tl=r, tr=r, br=r, bl=r):
        path(f'M{x+tl:.2f} {y}H{x+w-tr:.2f}A{tr} {tr} 0 0 1 {x+w:.2f} {y+tr:.2f}V{y+h-br:.2f}A{br} {br} 0 0 1 {x+w-br:.2f} {y+h}'
             f'H{x+bl:.2f}A{bl} {bl} 0 0 1 {x:.2f} {y+h-bl:.2f}V{y+tl:.2f}A{tl} {tl} 0 0 1 {x+tl:.2f} {y}Z', fill)
    if ch == 'I':                       # dotted: a short pin over a tall one
        d = w * .46
        rect(x, y, w, d, fill, r); rect(x, y + d + g, w, h - d - g, fill, r)
    elif ch == 'T':
        card(); t, a = w * .40, w * .30
        path(f'M{x-1:.2f} {y+t:.2f}H{x+a-n:.2f}a{n} {n} 0 0 1 {n} {n}V{y+h+1}H{x-1:.2f}Z')
        path(f'M{x+w+1:.2f} {y+t:.2f}H{x+w-a+n:.2f}a{n} {n} 0 0 0 {-n} {n}V{y+h+1}H{x+w+1:.2f}Z')
    elif ch == 'E':
        card(); a = (h - 2 * g) / 3
        for k in (1, 2): rect(x + w * .42, y + k * a + (k - 1) * g, w, g)
    elif ch == 'F':
        card(); t = min(w * .40, h * .27)
        rect(x + w * .42, y + t, w, g)
        path(f'M{x+w+1:.2f} {y+2*t+g:.2f}H{x+w*.46+n:.2f}a{n} {n} 0 0 0 {-n} {n}V{y+h+1}H{x+w+1:.2f}Z')
    elif ch in 'PR':
        bh = h * (.60 if ch == 'P' else .54); q = min(big, bh / 2); card(tr=q)
        if ch == 'P':
            path(f'M{x+w+1:.2f} {y+bh-q:.2f}V{y+h+1}H{x+w*.46:.2f}V{y+bh+n:.2f}a{n} {n} 0 0 1 {n} {-n}H{x+w-q:.2f}A{q} {q} 0 0 0 {x+w:.2f} {y+bh-q:.2f}Z')
        else:
            k = q * .5
            path(f'M{x+w+1:.2f} {y+bh-k:.2f}A{k} {k} 0 0 1 {x+w-k:.2f} {y+bh:.2f}A{k} {k} 0 0 1 {x+w+1:.2f} {y+bh+k:.2f}Z')
            rect(x + c - g / 2, y + bh + (h - bh) * .26, g, h)
        rect(x + c - g / 2, y + bh * .29, g, bh * .42)
    elif ch == 'N':
        card(); rect(x + w * .34 - g / 2, y + h * .34, g, h); rect(x + w * .66 - g / 2, y - h * .34, g, h)
    elif ch == 'S':
        q = min(big, h * .2); card(tl=q, br=q)
        rect(x + w * .40, y + h * .33 - g / 2, w, g); rect(x - w * .40, y + h * .67 - g / 2, w, g)
    elif ch == 'O':
        card(big, big, big, big); rect(x + c - g / 2, y + w * .36, g, h - w * .72)
    elif ch == 'G':                     # wider counter, opening on the right, spur running back in
        card(big, big, big, big); cw = g * 2; cx = x + w * .38; oy = y + h * .36
        rect(cx, y + w * .34, cw, h - w * .68)
        path(f'M{cx+cw-1:.2f} {oy:.2f}H{x+w+1:.2f}v{g*1.5:.2f}H{cx+cw-1:.2f}Z')
        rect(cx + cw * .5, oy + g * 1.5, w, w * .26, fill, 3)
    elif ch == 'A':
        card(tl=big, tr=big); rect(x + c - g / 2, y + h * .27, g, h * .26); rect(x + c - g / 2, y + h * .72, g, h)
    elif ch == 'M':
        card(); rect(x + w * .30 - g / 2, y + h * .38, g, h); rect(x + w * .70 - g / 2, y + h * .38, g, h)
        path(f'M{x+c-w*.17:.2f} {y-1}H{x+c+w*.17:.2f}L{x+c:.2f} {y+h*.30:.2f}Z')
    return (f'<clipPath id="c{_id}"><rect x="{x:.2f}" y="{y}" width="{w:.2f}" height="{h}"/></clipPath>'
            f'<g id="{ch}" clip-path="url(#c{_id})">{"".join(o)}</g>')

def pin(x, y, w, h, fill, r=14): return f'<rect x="{x:.2f}" y="{y}" width="{w:.2f}" height="{h}" rx="{r}" fill="{fill}"/>'
def svg(w, h, body): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'

def cover():
    M, G, w = 25, 8, 94               # whole pixels: 2*25 + 9*94 + 8*8 = 960
    hs = (204, 150, 246, 172, 214, 176, 206, 252, 158)
    o = f'<rect width="960" height="480" fill="{WINE}"/>'
    for i, (top, low) in enumerate(zip('PINTEREST', 'TO FIGMA ')):
        x, h = M + i * (w + G), hs[i]; y = M + h + G; H = 480 - M - y
        o += letter(top, x, M, w, h, PINK, WINE)
        o += letter(low, x, y, w, H, VERMILION, WINE) if low != ' ' else pin(x, y, w, H, ROSE)
    return svg(960, 480, o)

def icon():
    M, G = 13, 6; w = (128 - 2 * M - G) / 2; x2 = M + w + G
    o = f'<rect width="128" height="128" fill="{WINE}"/>'
    o += letter('P', M, M, w, 70, PINK, WINE, 9, 8) + pin(M, M + 76, w, 26, ROSE, 9)
    o += pin(x2, M, w, 26, ROSE, 9) + letter('F', x2, M + 32, w, 70, VERMILION, WINE, 9, 8)
    return svg(128, 128, o)

if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'wall'); os.makedirs(out, exist_ok=True)
    for name, s in (('cover', cover()), ('icon', icon())):
        open(f'{out}/{name}.svg', 'w').write(s)
        open(f'{out}/{name}.html', 'w').write(f'<!DOCTYPE html><meta charset="utf-8"><style>body{{margin:0}}svg{{display:block}}</style>{s}')
