"""Colouring pages (vector-lines) and Farbenfreunde pictures (vector-regions) from the coloured stickers and scenes.
`python tools/art/vector/lines.py`, then render.cjs + clean.py vector-lines and make_art.py export."""
import os
import re
from color import *
from scenes import bubbles, bush, cloud, coral, cone, fire, fish, flags, hill, peak, planet, star, track, waves, weed
import stickers

ART = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def st(name, x, y, w, flip=False, r=0):
    """A vector sticker as part of the drawing itself, w wide, standing on y."""
    svg = stickers.S[name]
    vx, vy, vw, vh = map(float, re.search(r'viewBox="([^"]+)"', svg).group(1).split())
    body = re.search(r"</defs>\s*(<g .*</g>)\s*</svg>", svg, re.S).group(1)
    s = w / vw
    body = re.sub(r'(id="|url\(#)k(\d+)', lambda m: f"{m[1]}k{name[:4]}{int(x)}_{m[2]}", body)
    pen = f"{11 / s:.0f}"  # the same line for large and small things
    body = re.sub(r'stroke-width="(\d+)"', lambda m: f'stroke-width="{pen}"' if int(m[1]) <= 24 and not re.search('stroke="#(?!3a2418)[0-9a-f]+" $', body[:m.start()][-20:]) else m[0], body)
    # Circles too small to colour: bolts always, apples and flowers on small things.
    body = re.sub(r'<circle[^>]* r="([\d.]+)" fill="[^"]*"(?: stroke="none")?/>', lambda m: "" if float(m[1]) * s < (6.5 if INK in m[0] else 10 if s < .5 else 0) else m[0], body)
    return G(body, f"translate({x} {y}) rotate({r}) scale({-s if flip else s} {s:.4f}) translate({-vx - vw / 2} {-vy - vh})")


def line(*parts, width=11):
    """Only the outlines: every coloured area turns white, light and shadow go."""
    s = "\n".join(parts)
    s = re.sub(r'<(path|circle|ellipse|rect)\b[^>]*(stroke="#(fff|000)"|opacity=)[^>]*/>', "", s)
    s = re.sub(r'<(circle|ellipse)[^>]*fill="#fff" stroke="none"/>', "", s)
    s = re.sub(r'stroke="#[0-9a-f]{6}" (stroke-width="(\d+)")', lambda m: m[0] if INK in m[0] else f'stroke="#fff" {m[1]}' if int(m[2]) > 6 else m[1], s)
    s = re.sub(r'fill="url\(#g[0-9a-f]{6}\)"', 'fill="#fff"', s)
    s = re.sub(r'fill="#(?!fff")[0-9a-f]{6}"', lambda m: m[0] if INK in m[0] else 'fill="#fff"', s).replace(INK, "#000")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024" viewBox="0 0 1536 1024">\n<rect width="1536" height="1024" fill="#fff"/>\n'
            f'<g fill="none" stroke="#000" stroke-width="{width}" stroke-linejoin="round" stroke-linecap="round">\n{s}\n</g>\n</svg>\n')


def engine(x, y, s=1):  # a steam engine, 900 wide, looks left
    return at(x, y, P(WHITE, "M-300-560C-370-560-370-640-300-645C-290-720-190-730-160-680C-80-710-20-640-70-590C-60-560-90-550-110-550Z") + R(DARK, 290, -140, 160, 30, 8) + P(RED, "M-430-60L-380-190H430V-90H-340L-360-60Z") + R(BLUE, -330, -400, 470, 215, 60) + P(DARK, "M-285-395L-310-520H-190L-215-395Z") + R(RED, -330, -545, 160, 40, 12)
        + P(YELLOW, "M-60-398C-60-470 40-470 40-398Z") + R(RED, 110, -520, 310, 340, 10) + R(DARK, 70, -565, 390, 60, 24) + R(GLASS, 165, -460, 200, 140, 10) + L("M-210-398V-187M20-398V-187") + C(YELLOW, -345, -300, 42)
        + "".join(C(DARK, a, -r, r) + C(YELLOW, a, -r, round(r * .5)) for a, r in ((-270, 75), (-90, 75), (90, 75), (310, 115))) + arm(STEEL, "M-270-75H90", 40), s)


def ground(y): return R(GREEN, -30, y, 1600, 400)
def sun(x, y, w=230): return st("sonne", x, y + w / 2, w)
X = {}
X["u-boot-tauchfahrt"] = ("Das U-Boot taucht", "vehicles", "hard", P("#e8c985", "M-40 1060V880C200 820 420 910 700 880S1200 830 1580 890V1060Z"), weed(80, 930, 360), weed(180, 950, 230), weed(1440, 940, 330), coral(1290, 950, 1.05), coral(330, 960, .8), P(PINK, star(720, 950, 56, .5)), st("u-boot", 760, 680, 1000), fish(210, 190, 1.25, PINK), fish(1330, 170, 1.2, RED, True), fish(560, 800, .95, YELLOW), fish(1090, 800, .95, GREEN, True), C(SKY, 1380, 330, 26), C(SKY, 1420, 420, 20), C(SKY, 1390, 490, 15))
X["ufo-besuch"] = ("Besuch vom Ufo", "vehicles", "medium", planet(230, 200, 100, ORANGE, YELLOW), P(YELLOW, star(1360, 160, 95, .5)), P(YELLOW, star(1390, 480, 60, .5)), P(YELLOW, star(120, 480, 60, .5)), P(GREY, "M-40 1060V850C300 740 1240 740 1580 850V1060Z"), *[E(GREY, x, y, r, r * .32) for x, y, r in ((210, 930, 95), (1290, 930, 105), (760, 930, 110))], st("ufo", 768, 730, 1080))
X["leuchtturm-meer"] = ("Der Leuchtturm am Meer", "nature", "medium", sun(1330, 170), cloud(1000, 150, .9), cloud(180, 170, 1), waves(560, BLUE, 10), st("segelboot", 1110, 800, 520), waves(760, BLUE, 16), P(GREY, "M-40 1060V880C120 820 240 820 420 830C640 830 760 880 830 980L850 1060Z"), st("leuchtturm", 430, 940, 520), waves(955, BLUE, 16))
X["rennauto-start"] = ("Das Rennauto", "vehicles", "medium", flags(10, sag=60), cloud(320, 270, .9), cloud(1230, 270, .9), hill(LIME := "#8ecb52", 520, 30, 1), st("tanne", 1400, 590, 230), st("tanne", 130, 590, 230), R(GREY, -30, 580, 1600, 340), *[R(RED, x, 580, 130, 56) for x in range(-30, 1560, 130)], ground(920), st("rennauto", 768, 890, 1250), cone(120, 1000, .9), cone(1430, 1000, .9))
X["planierraupe"] = ("Die Planierraupe", "vehicles", "medium", sun(190, 170), cloud(1180, 150, 1.1), peak(1250, 640, 380, 330, SAND := "#edc878", False), peak(300, 640, 340, 230, SAND, False), ground(630), P(BROWN, "M1090 930C1130 780 1230 700 1330 740C1430 720 1500 820 1530 930Z"), st("planierraupe", 660, 930, 1080), cone(90, 990, .9), cone(1440, 1000, .9))
X["postauto-dorf"] = ("Das Postauto", "vehicles", "medium", sun(1390, 160, 210), cloud(800, 130, .9), hill(LIME, 520, 24, 1), st("haus", 170, 590, 300), st("tanne", 1110, 590, 200), st("apfelbaum", 1370, 600, 330), R(GREY, -30, 600, 1600, 360), ground(960), st("postauto", 740, 945, 900))
X["zelt-wald"] = ("Zelten im Wald", "nature", "medium", st("mond", 1330, 340, 230), P(YELLOW, star(900, 150, 60, .5)), P(YELLOW, star(170, 160, 70, .5)), P(YELLOW, star(1080, 290, 45, .5)), peak(1010, 690, 330, 330), hill(LIME, 640, 24, 1), st("tanne", 130, 790, 330), st("tanne", 1420, 800, 300), st("zelt", 640, 880, 900), fire(1240, 940, 1.35))
X["ballonfahrt"] = ("Zwei Ballons", "vehicles", "medium", sun(1400, 160, 210), cloud(780, 170, 1), cloud(1290, 480, .8), hill(LIME, 830, 40, 1), st("haus", 830, 920, 300), st("tanne", 1400, 930, 200), hill(GREEN, 915, 20, 3), st("heissluftballon", 390, 900, 610), st("heissluftballon", 1130, 700, 350))
X["zug-tal"] = ("Der Zug im Tal", "vehicles", "medium", sun(1380, 150, 210), cloud(740, 130, .9), peak(980, 700, 400, 380), peak(1390, 700, 300, 260), hill(LIME, 610, 20, 1), R(GREY, -30, 880, 1600, 26), *[R(BROWN, x, 906, 90, 46, 8) for x in range(-20, 1560, 190)], st("waggon", 1190, 884, 820), engine(430, 884, .9))
X["haus-regenbogen"] = ("Das Haus unter dem Regenbogen", "nature", "medium", st("regenbogen", 768, 660, 1230), hill(LIME, 660, 24, 1), st("haus", 768, 890, 560), st("apfelbaum", 240, 900, 400), st("apfelbaum", 1310, 900, 380), *[st("blume", x, 1000, 120) for x in (90, 520, 1030, 1470)])
NAMES = {k: v[:3] for k, v in X.items()}

FLAT = {}  # one paint per family of colours
PAINTS = ("#e23a2e", "#fbbf1d", "#f47f20", "#2274cc", "#4f9f3c", "#8ecb52", "#fbf8f0", "#a4afb7", "#44474f", "#a9dcf3", "#9b6236", "#8a5cc2", "#f07fae")


def near(colour):
    rgb = [int(colour[i:i + 2], 16) for i in (1, 3, 5)]
    return min(PAINTS, key=lambda q: sum((a - int(q[i:i + 2], 16)) ** 2 for a, i in zip(rgb, (1, 3, 5))))


def regions(*parts, width=9):
    """Every coloured area becomes a region with the number of its paint; everything else lets a tap through."""
    s = "\n".join(parts)
    paints = []

    def area(m):
        colour = near("#" + m[3])
        if colour not in paints:
            paints.append(colour)
        return f'<{m[1]} class="region" data-number="{paints.index(colour) + 1}" data-color="{colour}"{m[2]}fill="#ffffff"'
    s = re.sub(r'<(\w+)((?: [^>]*?)? )fill="url\(#g([0-9a-f]{6})\)"', area, s)
    s = re.sub(r"<(path|circle|ellipse|rect)(?! class)", r'<\1 pointer-events="none"', s)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024">\n<g fill="none" stroke="{INK}" stroke-width="{width}" stroke-linejoin="round" stroke-linecap="round">\n{s}\n</g>\n</svg>\n')


for folder, make in (("vector-lines", line), ("vector-regions", regions)):
    out = os.path.join(ART, "sources", folder)
    os.makedirs(out, exist_ok=True)
    for name, page in X.items():
        parts = page[3:] if make is line else (R("#a9dcf3", -30, -30, 1600, 1100),) + page[3:]
        with open(os.path.join(out, name + ".svg"), "w", encoding="utf-8", newline="\n") as f:
            f.write(make(*parts))
