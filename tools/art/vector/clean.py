"""Rendered vector pages to pure black and white, with the region numbers. Run after render.cjs, before export:

    python tools/art/vector/clean.py vector-coloring
"""
import glob
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import make_art as art  # noqa: E402

for file in sorted(glob.glob(os.path.join(art.WORK, sys.argv[1], "*_v*.png"))):
    art.clean_lineart(file, file, thicken=0)  # the lines already have their final width
    print(os.path.basename(file), art.lineart_report(file))
