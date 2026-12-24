"""Star positions for Sternbilder-Buch (js/star-pictures.js), taken from the outline of stickers the app
already ships. Run it again after changing PICTURES; needs only Pillow:

    ... python.exe tools/art/make_stars.py

Each picture gets the corners that describe its outline best, never closer together than a pen can tell apart.
Look at every constellation afterwards: a figure must be guessable, but not obvious, from its stars."""
import json
import math
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# Sticker, name for parents, number of stars (few first: the book gets a little richer from page to page).
PICTURES = [("rakete", "Rakete", 8), ("trex", "T-Rex", 12), ("bagger", "Bagger", 12), ("triceratops", "Triceratops", 12),
            ("feuerwehrauto", "Feuerwehrauto", 10), ("traktor", "Traktor", 10), ("dampflok", "Dampflok", 12),
            ("vulkan", "Vulkan", 9), ("stegosaurus", "Stegosaurus", 14), ("flugzeug", "Flugzeug", 12),
            ("dino-baby", "Dino-Baby", 11), ("baustein-haus", "Baustein-Haus", 8), ("hubschrauber", "Hubschrauber", 12),
            ("flugsaurier", "Flugsaurier", 12), ("kipplaster", "Kipplaster", 11), ("spinosaurus", "Spinosaurus", 14),
            ("langhals", "Mond-Dino", 13)]
GRID = 160
NEAR = 0.12  # smallest distance between two stars, as a share of the longer side


def outline(alpha):
    """The outer edge of the largest shape, walked once around (Moore neighbourhood)."""
    w, h = alpha.size
    px = alpha.load()
    solid = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y] > 110
    start = next((x, y) for y in range(h) for x in range(w) if solid(x, y) and solid(x + 1, y) and solid(x, y + 1))
    ring = [(-1, 0), (-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1)]
    path, at, back = [start], start, 0
    for _ in range(8 * (w + h)):
        for k in range(1, 9):
            i = (back + k) % 8
            nxt = (at[0] + ring[i][0], at[1] + ring[i][1])
            if solid(*nxt):
                back = (i + 5) % 8
                at = nxt
                break
        if at == start and len(path) > 20:
            break
        path.append(at)
    return path


def away(p, a, b):
    """Distance of p from the straight line between a and b."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / ((dx * dx + dy * dy) or 1)))
    return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)


def corners(path, count, near):
    """Adds the point that is worst described so far until there are enough."""
    first = max(range(len(path)), key=lambda i: math.dist(path[i], path[0]))
    chosen = sorted({0, first})
    while len(chosen) < count:
        best = (0, None)
        for a, b in zip(chosen, chosen[1:] + [chosen[0] + len(path)]):
            for i in range(a + 1, b):
                p = path[i % len(path)]
                if min(math.dist(p, path[c]) for c in chosen) < near:
                    continue
                d = away(p, path[a], path[b % len(path)])
                if d > best[0]:
                    best = (d, i % len(path))
        if best[1] is None:
            break
        chosen = sorted(chosen + [best[1]])
    return [path[i] for i in chosen]


def main():
    pages = []
    for key, name, count in PICTURES:
        file = f"templates/stickers/{key}.webp"
        alpha = Image.open(os.path.join(ROOT, file)).convert("RGBA").getchannel("A")
        ratio = alpha.width / alpha.height
        scale = GRID / max(alpha.size)
        alpha = alpha.resize((round(alpha.width * scale), round(alpha.height * scale)), Image.LANCZOS)
        points = corners(outline(alpha), count, NEAR * GRID)
        pages.append({"key": key, "name": name, "file": file, "ratio": round(ratio, 3),
                      "stars": [[round((x + 0.5) / alpha.width, 3), round((y + 0.5) / alpha.height, 3)] for x, y in points]})
    with open(os.path.join(ROOT, "js", "star-pictures.js"), "w", encoding="utf-8", newline="\n") as out:
        out.write("/* Written by tools/art/make_stars.py: the stars of each constellation as shares\n"
                  "   of its picture, in the order of the outline. */\nwindow.StarPictures = ")
        out.write(json.dumps(pages, ensure_ascii=False) + ";\n")
    print({p["key"]: len(p["stars"]) for p in pages})


main()
