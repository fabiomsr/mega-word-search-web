#!/usr/bin/env python3
"""Cuts the pictures of the party word searches (party.js) out of their sheets: 8 drawings each, 4 to a row, on a
white background, as an image generator draws them (assets.draft/*.png). The white around each drawing (only the
white that touches its cell's edge, so that the white inside a drawing stays) becomes transparent, with soft edges;
each drawing is trimmed and saved as WebP in img/party/.

    python3 tools/party-pictures.py [folder with the sheets]   (assets.draft by default; needs PIL)
"""

import sys
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "img" / "party"
# Each sheet's drawings, row by row.
SHEETS = {
    "baby.shower1.png": [f"{name}-blue" for name in ("baby", "stroller", "bottle", "stork", "bear", "balloons", "mobile", "booties")],
    "baby.shower2.png": [f"{name}-pink" for name in ("baby", "stroller", "bottle", "stork", "bear", "balloons", "mobile", "booties")],
    "decorative.elements1.png": ["peonies-top-left", "garland-pink", "eucalyptus", "hydrangeas-top-right",
                                 "garland-blue", "petals", "heart-wreath", "peonies-bottom-right"],
    "decorative.elements2.png": ["peonies-top-left-2", "garland-cream", "eucalyptus-2", "peonies-top-right",
                                 "hydrangeas-bottom-left", "garland-blue-2", "petals-2", "heart-wreath-2"],
}
COLUMNS, ROWS = 4, 2
WHITE = 236      # a channel this light or more, in all three, is background white
EDGE = 60        # how far from white the soft edge fades in
MARGIN = 6       # around the trimmed drawing
MAX_SIDE = 640
STRAY = 0.15    # a part touching the edge smaller than this (of the biggest) is a stray bit
HOLE = 15000    # a patch of white this big inside a decoration is background too


def cut(cell, anywhere=False):
    """
    The drawing of a cell with its background made transparent: the near-white connected to the cell's edge (and, with
    `anywhere`, big patches of it inside, as a wreath's middle). Bits of the
    next drawings that reach into the cell (touching its edge) go too.
    """
    cell = cell.convert("RGB")
    w, h = cell.size
    px = cell.load()
    white = lambda x, y: min(px[x, y]) >= WHITE
    background = bytearray(w * h)
    if anywhere:
        # Big patches of white inside (a wreath's middle), not the light bits of the flowers.
        seen = bytearray(w * h)
        for start in range(w * h):
            x0, y0 = start % w, start // w
            if seen[start] or not white(x0, y0):
                continue
            patch, queue = [], deque([start])
            seen[start] = 1
            while queue:
                i = queue.popleft()
                patch.append(i)
                x, y = i % w, i // w
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    j = ny * w + nx
                    if 0 <= nx < w and 0 <= ny < h and not seen[j] and white(nx, ny):
                        seen[j] = 1
                        queue.append(j)
            if len(patch) >= HOLE:
                for i in patch:
                    background[i] = 1
    queue = deque((x, y) for x in range(w) for y in (0, h - 1)) + deque((x, y) for y in range(h) for x in (0, w - 1))
    while queue:
        x, y = queue.popleft()
        if background[y * w + x] or not white(x, y):
            continue
        background[y * w + x] = 1
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not background[ny * w + nx]:
                queue.append((nx, ny))
    out = Image.new("RGBA", (w, h))
    po = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if background[y * w + x]:
                po[x, y] = (r, g, b, 0)
                continue
            # Next to the background, the paler, the more see-through (and its colour without the white mixed in).
            near = any(background[ny * w + nx] for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1), (x + 2, y), (x - 2, y), (x, y + 2), (x, y - 2))
                       if 0 <= nx < w and 0 <= ny < h)
            if near:
                a = min(1.0, (255 - min(r, g, b)) / EDGE)
                if a <= 0.02:
                    po[x, y] = (r, g, b, 0)
                    continue
                un = lambda c: max(0, min(255, round((c - 255 * (1 - a)) / a)))
                po[x, y] = (un(r), un(g), un(b), round(a * 255))
            else:
                po[x, y] = (r, g, b, 255)
    drop_strays(out)
    box = out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    box = (max(0, box[0] - MARGIN), max(0, box[1] - MARGIN), min(w, box[2] + MARGIN), min(h, box[3] + MARGIN))
    out = out.crop(box)
    out.thumbnail((MAX_SIDE, MAX_SIDE))
    return out


def drop_strays(image):
    """Makes transparent the small visible parts that touch the cell's edge (bits of the next drawings)."""
    w, h = image.size
    alpha = image.getchannel("A").load()
    seen = bytearray(w * h)
    parts = []
    for start in range(w * h):
        if seen[start] or alpha[start % w, start // w] <= 8:
            continue
        cells, edge, queue = [], False, deque([start])
        seen[start] = 1
        while queue:
            i = queue.popleft()
            x, y = i % w, i // w
            cells.append(i)
            edge |= x == 0 or y == 0 or x == w - 1 or y == h - 1
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                j = ny * w + nx
                if 0 <= nx < w and 0 <= ny < h and not seen[j] and alpha[nx, ny] > 8:
                    seen[j] = 1
                    queue.append(j)
        parts.append((cells, edge))
    biggest = max(parts, key=lambda part: len(part[0]))
    px = image.load()
    for cells, edge in parts:
        if edge and len(cells) < STRAY * len(biggest[0]):
            for i in cells:
                r, g, b, _ = px[i % w, i // w]
                px[i % w, i // w] = (r, g, b, 0)


def main():
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "assets.draft"
    OUT.mkdir(parents=True, exist_ok=True)
    for sheet, names in SHEETS.items():
        image = Image.open(source / sheet)
        cw, ch = image.width // COLUMNS, image.height // ROWS
        for i, name in enumerate(names):
            col, row = i % COLUMNS, i // COLUMNS
            picture = cut(image.crop((col * cw, row * ch, (col + 1) * cw, (row + 1) * ch)), anywhere=sheet.startswith("decorative"))
            picture.save(OUT / f"{name}.webp", "WEBP", quality=82, method=6)
            print(f"{name}: {picture.width}×{picture.height}")


if __name__ == "__main__":
    main()
