"""Coloured vector pictures in the storybook look: dark-brown outlines, warm colours, light from the top.
Shapes take a colour first: P(colour, path), C(colour, x, y, r), R(colour, x, y, w, h, corner)."""
import math

INK = "#3a2418"
RED, YELLOW, ORANGE, BLUE, GREEN = "#e23a2e", "#fbbf1d", "#f47f20", "#2274cc", "#4f9f3c"
WHITE, GREY, DARK, GLASS, BROWN, STEEL, PURPLE, PINK, SKY = "#fbf8f0", "#a4afb7", "#44474f", "#a9dcf3", "#9b6236", "#7d8a94", "#8a5cc2", "#f07fae", "#5bb5e8"
_used = {}


def mix(a, b, t):
    p = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    q = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join("%02x" % round(x + (y - x) * t) for x, y in zip(p, q))


def ink(colour):
    if colour == "none" or colour.startswith("url"):
        return colour
    _used[colour] = "g" + colour[1:]
    return "url(#%s)" % _used[colour]


def P(colour, d): return f'<path d="{d}" fill="{ink(colour)}"/>'
def C(colour, x, y, r): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{ink(colour)}"/>'
def E(colour, x, y, rx, ry): return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{ink(colour)}"/>'
def R(colour, x, y, w, h, q=0): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{q}" fill="{ink(colour)}"/>'
def L(d, w=9): return f'<path d="{d}" fill="none" stroke-width="{w}"/>'
def flat(colour, d, o=1): return f'<path d="{d}" fill="{colour}" opacity="{o}" stroke="none"/>'
def shine(d, w=12, o=.6): return f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{w}" opacity="{o}"/>'
def shade(d, w=12, o=.22): return f'<path d="{d}" fill="none" stroke="#000" stroke-width="{w}" opacity="{o}"/>'
def G(inner, t): return f'<g transform="{t}">{inner}</g>'
def at(x, y, inner, s=1, r=0): return G(inner, f"translate({x} {y}) rotate({r}) scale({s})")
def arm(colour, d, w):  # an outlined beam along a path
    return (f'<path d="{d}" fill="none" stroke-width="{w}"/><path d="{d}" fill="none" stroke="{colour}" stroke-width="{w - 26}"/>'
            f'<path d="{d}" fill="none" stroke="#fff" opacity=".35" stroke-width="{max(4, (w - 26) // 4)}" transform="translate(0 {-(w - 26) // 5})"/>')
_clip = [0]
def inside(colour, d, inner):  # stripes and patterns that end on the outline
    _clip[0] += 1
    i = f"k{_clip[0]}"
    return f'<clipPath id="{i}"><path d="{d}"/></clipPath>{P(colour, d)}<g clip-path="url(#{i})">{inner}</g><path d="{d}" fill="none"/>'


def wheel(x, y, r, hub=GREY, lugs=0):
    out = "".join(G(R(DARK, -r * .17, -r * 1.12, r * .34, r * .4, 8), f"translate({x} {y}) rotate({i * 360 / lugs:.1f})") for i in range(lugs))
    bolts = "".join(f'<circle cx="{x + r * .3 * math.cos(a):.1f}" cy="{y + r * .3 * math.sin(a):.1f}" r="{r * .05:.1f}" fill="{INK}" stroke="none"/>'
                    for a in [i * math.pi / 2.5 for i in range(5)])
    a = .83 * r
    return (out + C(DARK, x, y, r) + shine(f"M{x - a * .87:.0f} {y - a * .5:.0f}A{a:.0f} {a:.0f} 0 0 1 {x - a * .1:.0f} {y - a:.0f}", r * .07, .3)
            + C(hub, x, y, round(r * .5)) + C(mix(hub, "#ffffff", .35), x, y, round(r * .17)) + bolts)


def window(d, streak=""):
    return inside(GLASS, d, flat("#ffffff", streak, .55) if streak else "")


def lamp(x, y, r=22, colour="#ffe27a"): return C(colour, x, y, r) + f'<circle cx="{x - r * .3}" cy="{y - r * .3}" r="{r * .25}" fill="#fff" stroke="none"/>'


def brick(x, y, w, h, n, colour):  # n studs, top left corner of the body
    u = w / n
    return "".join(R(colour, round(x + i * u + u * .2), y - 20, round(u * .6), 34, 7) for i in range(n)) + R(colour, x, y, w, h, 7) + shine(f"M{x + 16} {y + 17}H{x + w - 18}", 8, .4)


def picture(view, *parts, width=14):
    body = "\n    ".join(parts)
    defs = "".join(f'<linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{mix(c, "#ffffff", .2)}"/><stop offset=".5" stop-color="{c}"/>'
                   f'<stop offset="1" stop-color="{mix(c, "#5a1a10" if c != DARK else "#000000", .2)}"/></linearGradient>' for c, i in sorted(_used.items()) if f"#{i})" in body)
    x, y, w, h = view
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{x} {y} {w} {h}">\n  <defs>{defs}</defs>\n'
            f'  <g fill="none" stroke="{INK}" stroke-width="{width}" stroke-linejoin="round" stroke-linecap="round">\n    {body}\n  </g>\n</svg>\n')
