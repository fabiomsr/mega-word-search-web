#!/usr/bin/env python3
"""Short looping clips for the blog's tips post (tools/blog/word-search-tips.*.md): one per tip, made with the game's
boards and look, in each language the post is in.

    python3 tools/blog-clips.py [en|es ...]

Writes img/blog/<lang>/tip-<n>.mp4 (720x860, H.264, no sound; a page shows them as autoplaying, muted loops).
The boards come from the game repo (../mega-word-search-game): tools/PrintPuzzle makes them (and, for tip 1, the
kitten's row-by-row search) and its fonts draw them; tip 8 is a count puzzle of count.js (with macOS's jsc), the same
kind as the how-many page. Needs .NET, ffmpeg (in the PATH or in ~/bin) and Python's Pillow. Each clip picks the first
seed whose board shows the tip well, so they come out the same every time."""
import json, os, re, shutil, subprocess, sys, tempfile, unicodedata
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(os.path.dirname(ROOT), "mega-word-search-game")
FONTS = f"{GAME}/src/MegaWordSearch.Core/Content/fonts"
JSC = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"
FFMPEG = shutil.which("ffmpeg") or os.path.expanduser("~/bin/ffmpeg")
PRINT_PUZZLE = f"{GAME}/tools/PrintPuzzle/bin/Debug/net10.0/PrintPuzzle.dll"
sys.path.insert(0, f"{GAME}/tools")
from board_check import offensive   # the game's check for boards that spell something rude

FPS, W, H, S = 15, 720, 860, 2          # S: drawn at twice the size, then scaled down (smooth edges)
NAVY, PANEL, YELLOW, BOARD, EDGE, LETTER = (15, 35, 62), (27, 51, 86), (253, 215, 101), (247, 243, 233), (210, 198, 181), (44, 48, 58)
ORANGE, DIM, WHITE, PEACH, RED, GREEN = (240, 138, 36), (170, 184, 204), (255, 255, 255), (254, 206, 168), (226, 82, 82), (96, 190, 120)
MARKS = [(245, 200, 75), (127, 209, 139), (124, 184, 247), (245, 154, 192), (195, 163, 245), (247, 167, 108), (120, 220, 220), (240, 120, 120)]
ALL_STRAIGHT = "Horizontal,Vertical,DiagonalDown,DiagonalUp,HorizontalReverse,VerticalReverse,DiagonalDownReverse,DiagonalUpReverse"
WAYS = [(0, 1), (1, 0), (1, 1), (-1, 1), (0, -1), (-1, 0), (-1, -1), (1, -1)]
AVOID = {"RUSIA", "RUSSIA", "UCRANIA", "UKRAINE", "ISRAEL", "IRAN", "IRAK", "IRAQ", "LIBANO", "LEBANON", "MOSCU", "MOSCOW",
         "GAZA", "KIEV", "KYIV", "TEHERAN", "TEHRAN"}

TEXT = {
    "en": {"find": "FIND: ", "looks": "{} looks", "first": "Starting with {}: {} to check", "rare": "Starting with {}: only {}",
           "pair": "Look for {} first", "last": "Look for the last letter: {}", "back": "Read it backwards: ", "area": "Area {} of 4",
           "count": "How many times is {}?", "total": "Total: {}", "done": "Found!"},
    "es": {"find": "BUSCA: ", "looks": "{} miradas", "first": "Empezando por la {}: {} que mirar", "rare": "Empezando por la {}: solo {}",
           "pair": "Busca primero {}", "last": "Busca la última letra: {}", "back": "Léela al revés: ", "area": "Zona {} de 4",
           "count": "¿Cuántas veces está {}?", "total": "Total: {}", "done": "¡Encontrada!"},
}

baloo = lambda size: ImageFont.truetype(f"{FONTS}/Baloo2-Bold.ttf", size * S)
mono = lambda size: ImageFont.truetype(f"{FONTS}/UbuntuMono-Regular.ttf", size * S)


# --- Boards ---------------------------------------------------------------------------------------------------------

def print_puzzle(*args):
    return subprocess.run(["dotnet", PRINT_PUZZLE, *map(str, args)], capture_output=True, text=True, check=True).stdout


def board(lang, size, words, seed, shapes=ALL_STRAIGHT, categories=""):
    """A board of tools/PrintPuzzle: its rows and each word as it is on the board, with its cells and direction."""
    out = print_puzzle("--width", size, "--height", size, "--words", words, "--shapes", shapes, "--seed", seed,
                       "--language", lang, *(["--categories", categories] if categories else []))
    lines = out.splitlines()
    rows = [line.split(" ") for line in lines[2:2 + size]]
    placed = []
    for line in lines:
        m = re.match(r"^(.+?)\s{2,}(\w+)\s+((?:\(\d+,\d+\)\s*)+)$", line)
        if m:
            cells = [tuple(map(int, c)) for c in re.findall(r"\((\d+),(\d+)\)", m.group(3))]
            placed.append({"name": m.group(1).strip(), "word": "".join(rows[r][c] for r, c in cells), "shape": m.group(2), "cells": cells})
    return rows, placed


def clean(rows, placed):
    return (not any(p["word"] in AVOID or not p["name"].isalpha() for p in placed)
            and not offensive([list(r) for r in rows], [c for p in placed for c in p["cells"]]))


def count(rows, letter): return sum(row.count(letter) for row in rows)


def where(rows, letter): return [(r, c) for r, row in enumerate(rows) for c, x in enumerate(row) if x == letter]


# --- Drawing --------------------------------------------------------------------------------------------------------

class Scene:
    """What a frame shows: the board with its marks, a line of text over it and one under it."""
    def __init__(self, rows, **marks):
        self.rows = rows
        self.top = marks.get("top", [])          # [(text, colour)]
        self.bottom = marks.get("bottom", [])
        self.chips = marks.get("chips")          # tip 7: [(word, crossed)]
        self.cells = marks.get("cells", {})      # {(r, c): colour}: a rounded square under the letter
        self.rings = marks.get("rings", {})      # {(r, c): colour}: a ring round the letter
        self.crosses = marks.get("crosses", [])  # cells with a red ✗
        self.bands = marks.get("bands", [])      # [(first cell, last cell, colour)]: see-through bands (count puzzles)
        self.paw = marks.get("paw")              # (r, c)
        self.trail = marks.get("trail", [])
        self.lines = marks.get("lines", [])      # [(first cell, last cell, colour)]: thin lines
        self.shade = marks.get("shade")          # (r0, c0, r1, c1): the rest of the board dimmed
        self.row_band = marks.get("row_band")    # a row lit up faintly
        self.tally = marks.get("tally")          # tip 8: [(way, count, current)], under the board


def paw(d, x, y, s, colour, angle=-0.35):
    import math
    cos, sin = math.cos(angle), math.sin(angle)
    at = lambda px, py: (x + s * (px * cos - py * sin), y + s * (px * sin + py * cos))
    cx, cy = at(0, 0.17); d.ellipse((cx - 0.27 * s, cy - 0.22 * s, cx + 0.27 * s, cy + 0.22 * s), fill=colour)
    for px, py, rr in ((-0.33, -0.1, 0.11), (-0.13, -0.3, 0.115), (0.13, -0.3, 0.115), (0.33, -0.1, 0.11)):
        cx, cy = at(px, py); d.ellipse((cx - rr * s, cy - rr * s, cx + rr * s, cy + rr * s), fill=colour)


def arrow(d, x, y, dr, dc, length, colour):
    import math
    norm = math.hypot(dr, dc); ux, uy = dc / norm, dr / norm
    tip, back = (x + ux * length / 2, y + uy * length / 2), (x - ux * length / 2, y - uy * length / 2)
    width = max(3, round(length * 0.13))
    d.line([back, tip], fill=colour, width=width)
    head = length * 0.38
    for side in (1, -1):
        d.line([tip, (tip[0] - ux * head - side * uy * head * 0.7, tip[1] - uy * head + side * ux * head * 0.7)], fill=colour, width=width)


def text_line(d, parts, y, size):
    font = baloo(size)
    x = W * S / 2 - sum(d.textlength(p, font=font) for p, _ in parts) / 2
    for p, colour in parts:
        d.text((x, y * S), p, font=font, fill=colour, anchor="lm"); x += d.textlength(p, font=font)


def render(scene):
    img = Image.new("RGB", (W * S, H * S), NAVY)
    d = ImageDraw.Draw(img)
    n = len(scene.rows)
    side = 600 if not scene.chips else 560
    cell = side // n
    span = cell * n
    bx, by = (W * S - span * S) // 2, (150 if not scene.chips else 186) * S
    pad = 14 * S
    d.rounded_rectangle((bx - pad - 6 * S, by - pad - 6 * S, bx + span * S + pad + 6 * S, by + span * S + pad + 6 * S), radius=14 * S, fill=EDGE)
    d.rounded_rectangle((bx - pad, by - pad, bx + span * S + pad, by + span * S + pad), radius=10 * S, fill=BOARD)
    centre = lambda r, c: (bx + (c + 0.5) * cell * S, by + (r + 0.5) * cell * S)
    if scene.row_band is not None:
        y = by + scene.row_band * cell * S
        d.rectangle((bx, y, bx + span * S, y + cell * S), fill=(236, 228, 210))
    sq = cell * 0.43 * S
    for (r, c), colour in scene.cells.items():
        x, y = centre(r, c)
        d.rounded_rectangle((x - sq, y - sq, x + sq, y + sq), radius=sq * 0.5, fill=colour)
    if scene.bands:
        over = Image.new("RGBA", img.size, (0, 0, 0, 0))
        do = ImageDraw.Draw(over)
        wd = int(cell * 0.7 * S)
        for a, b, colour in scene.bands:
            pa, pb = centre(*a), centre(*b)
            do.line((pa, pb), fill=(*colour, 150), width=wd)
            for x, y in (pa, pb): do.ellipse((x - wd / 2, y - wd / 2, x + wd / 2, y + wd / 2), fill=(*colour, 150))
        img.paste(over, (0, 0), over)
        d = ImageDraw.Draw(img)
    font = mono(int(cell * 0.62))
    for r in range(n):
        for c in range(n):
            x, y = centre(r, c)
            coloured = (r, c) in scene.cells and scene.cells[(r, c)] in (ORANGE, GREEN, RED)
            d.text((x, y), scene.rows[r][c], font=font, fill=WHITE if coloured else LETTER, anchor="mm")
    for a, b, colour in scene.lines:
        d.line((centre(*a), centre(*b)), fill=colour, width=int(cell * 0.08 * S))
    for (r, c), colour in scene.rings.items():
        x, y = centre(r, c); rr = cell * 0.46 * S
        d.ellipse((x - rr, y - rr, x + rr, y + rr), outline=colour, width=int(max(3, cell * 0.09) * S))
    for r, c in scene.crosses:
        x, y = centre(r, c); k = cell * 0.3 * S; w = int(max(3, cell * 0.1) * S)
        d.line((x - k, y - k, x + k, y + k), fill=RED, width=w); d.line((x - k, y + k, x + k, y - k), fill=RED, width=w)
    if scene.shade:
        r0, c0, r1, c1 = scene.shade
        over = Image.new("RGBA", img.size, (0, 0, 0, 0))
        do = ImageDraw.Draw(over)
        do.rectangle((bx - pad, by - pad, bx + span * S + pad, by + span * S + pad), fill=(*NAVY, 150))
        do.rectangle((bx + c0 * cell * S, by + r0 * cell * S, bx + (c1 + 1) * cell * S, by + (r1 + 1) * cell * S), fill=(0, 0, 0, 0))
        img.paste(over, (0, 0), over)
        d = ImageDraw.Draw(img)
        d.rectangle((bx + c0 * cell * S, by + r0 * cell * S, bx + (c1 + 1) * cell * S, by + (r1 + 1) * cell * S), outline=YELLOW, width=4 * S)
    if scene.paw:
        over = Image.new("RGBA", img.size, (0, 0, 0, 0))
        do = ImageDraw.Draw(over)
        for j, (r, c) in enumerate(scene.trail):
            fade = (j + 1) / (len(scene.trail) + 1); x, y = centre(r, c); rr = cell * 0.17 * S
            do.ellipse((x - rr, y - rr, x + rr, y + rr), fill=(*ORANGE, int(255 * 0.7 * fade)))
        x, y = centre(*scene.paw); rr = cell * 0.5 * S
        do.ellipse((x - rr, y - rr, x + rr, y + rr), fill=(*ORANGE, 64))
        paw(do, x + cell * 0.22 * S, y + cell * 0.36 * S, cell * 0.85 * S, (*ORANGE, 235))
        img.paste(over, (0, 0), over)
        d = ImageDraw.Draw(img)
    if scene.chips:   # the word list, two rows of chips; the ones found, crossed out
        font = baloo(30)
        rows_ = [scene.chips[:(len(scene.chips) + 1) // 2], scene.chips[(len(scene.chips) + 1) // 2:]]
        for i, chips in enumerate(rows_):
            widths = [d.textlength(w, font=font) + 36 * S for w, _ in chips]
            x = W * S / 2 - (sum(widths) + 12 * S * (len(chips) - 1)) / 2
            y = (40 + i * 62) * S
            for (word, crossed), wd in zip(chips, widths):
                d.rounded_rectangle((x, y, x + wd, y + 52 * S), radius=26 * S, fill=PANEL)
                d.text((x + wd / 2, y + 28 * S), word, font=font, fill=DIM if crossed else WHITE, anchor="mm")
                if crossed:
                    d.line((x + 14 * S, y + 27 * S, x + wd - 14 * S, y + 27 * S), fill=ORANGE, width=4 * S)
                x += wd + 12 * S
    else:
        text_line(d, scene.top, 72, 46)
    if scene.tally:   # each direction looked at so far: its arrow and how many
        font, tile, gap = baloo(30), 80 * S, 6 * S
        x = W * S / 2 - (len(scene.tally) * tile + (len(scene.tally) - 1) * gap) / 2
        y = (H - 76) * S
        for (dr, dc), n, current in scene.tally:
            d.rounded_rectangle((x, y, x + tile, y + 50 * S), radius=12 * S, fill=YELLOW if current else PANEL)
            ink = NAVY if current else DIM
            arrow(d, x + 25 * S, y + 25 * S, dr, dc, 28 * S, ink)
            d.text((x + 58 * S, y + 27 * S), str(n), font=font, fill=ink, anchor="mm")
            x += tile + gap
    else:
        text_line(d, scene.bottom, H - 52, 36)
    return img.resize((W, H), Image.LANCZOS)


def encode(clip, path):
    """clip: [(seconds, Scene)], each held that long; the last one held a little longer before the loop."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    enc = subprocess.Popen([FFMPEG, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path],
                           stdin=subprocess.PIPE)
    for seconds, scene in clip:
        frame = render(scene).tobytes()
        for _ in range(max(1, round(seconds * FPS))): enc.stdin.write(frame)
    enc.stdin.close(); enc.wait()


# --- The tips -------------------------------------------------------------------------------------------------------

def find_line(t, word): return [(t["find"], WHITE), (word, YELLOW)]


def tip_rows(lang, t):
    """1. Row by row: the kitten's search on a small board of «Beat the kitten» level 1 (8x8, across and down)."""
    seed = 1
    while True:
        for rnd in range(1, 6):
            tr = json.loads(print_puzzle("--strategies", 1, "--seed", seed, "--round", rnd, "--language", lang))
            run, rows = tr["runs"]["Rows"], [list(r) for r in tr["rows"]]
            word = "".join(rows[r][c] for r, c in tr["cells"])
            looks = sum(1 for f in run if not f["selecting"])
            if 22 <= looks <= 34 and word not in AVOID and not offensive(rows, [tuple(c) for c in tr["cells"]]):
                clip, seen = [(1.0, Scene(rows, top=find_line(t, word), bottom=[(t["looks"].format(0), DIM)]))], 0
                for f in run:
                    seen += 0 if f["selecting"] else 1
                    orange = [tuple(c) for c in f["selected"]] + ([tuple(f["look"])] if f["selecting"] else [])
                    clip.append((0.13, Scene(rows, top=find_line(t, word), bottom=[(t["looks"].format(seen), DIM)], row_band=f["look"][0],
                                             cells={**{tuple(c): PEACH for c in f["matched"]}, **{c: ORANGE for c in orange}},
                                             paw=tuple(f["look"]), trail=[tuple(c) for c in f["trail"]])))
                clip.append((2.5, Scene(rows, top=find_line(t, word), bottom=[(t["looks"].format(seen), ORANGE)],
                                        cells={tuple(c): ORANGE for c in tr["cells"]})))
                return clip
        seed += 1


def tip_rare(lang, t):
    """2. The rarest letter: on a big board (11x11, all eight ways), the word's first letter is everywhere and its rarest
    letter is in a couple of squares; from one of them the word comes out."""
    for seed in range(1, 500):
        rows, placed = board(lang, 11, 6, seed)
        if not clean(rows, placed): continue
        for p in placed:
            w = p["word"]
            rare = min(w, key=lambda x: count(rows, x))
            if 5 <= len(w) <= 8 and count(rows, w[0]) >= 10 and count(rows, rare) <= 3 and rare != w[0]:
                at = w.index(rare)
                top = find_line(t, w)
                firsts, rares = where(rows, w[0]), where(rows, rare)
                clip = [(1.2, Scene(rows, top=top)),
                        (2.4, Scene(rows, top=top, bottom=[(t["first"].format(w[0], len(firsts)), WHITE)], cells={c: PEACH for c in firsts})),
                        (2.4, Scene(rows, top=top, bottom=[(t["rare"].format(rare, len(rares)), YELLOW)], cells={c: PEACH for c in rares}))]
                # From the right one, the word grows letter by letter both ways.
                lit = {p["cells"][at]: ORANGE}
                clip.append((0.6, Scene(rows, top=top, bottom=[(t["rare"].format(rare, len(rares)), YELLOW)],
                                        cells={**{c: PEACH for c in rares}, **lit})))
                order = sorted(range(len(w)), key=lambda i: abs(i - at))[1:]
                for i in order:
                    lit[p["cells"][i]] = ORANGE
                    clip.append((0.18, Scene(rows, top=top, bottom=[(t["rare"].format(rare, len(rares)), YELLOW)],
                                             cells={**{c: PEACH for c in rares}, **lit})))
                clip.append((2.5, Scene(rows, top=top, bottom=[(t["done"], ORANGE)], cells=dict(lit))))
                return clip


def pairs(rows, letter):
    """Two equal letters side by side, any of the eight ways (each pair once)."""
    n, out = len(rows), []
    for r in range(n):
        for c in range(n):
            for dr, dc in WAYS[:4]:
                r2, c2 = r + dr, c + dc
                if 0 <= r2 < n and 0 <= c2 < n and rows[r][c] == rows[r2][c2] == letter: out.append(((r, c), (r2, c2)))
    return out


def tip_double(lang, t):
    """3. Double letters: the board's few pairs of that letter stand out; one of them is the word's."""
    for seed in range(1, 500):
        rows, placed = board(lang, 11, 6, seed)
        if not clean(rows, placed): continue
        for p in placed:
            w = p["word"]
            at = next((i for i in range(len(w) - 1) if w[i] == w[i + 1]), None)
            if at is None or not 5 <= len(w) <= 9: continue
            found = pairs(rows, w[at])
            if not 2 <= len(found) <= 4: continue
            top = find_line(t, w)
            hint = [(t["pair"].format(w[at] * 2), YELLOW)]
            spots = {c: PEACH for pair in found for c in pair}
            lit = {p["cells"][at]: ORANGE, p["cells"][at + 1]: ORANGE}
            clip = [(1.2, Scene(rows, top=top)), (2.4, Scene(rows, top=top, bottom=hint, cells=spots)),
                    (0.6, Scene(rows, top=top, bottom=hint, cells={**spots, **lit}))]
            for i in sorted(range(len(w)), key=lambda i: min(abs(i - at), abs(i - at - 1)))[2:]:
                lit[p["cells"][i]] = ORANGE
                clip.append((0.18, Scene(rows, top=top, bottom=hint, cells={**spots, **lit})))
            clip.append((2.5, Scene(rows, top=top, bottom=[(t["done"], ORANGE)], cells=dict(lit))))
            return clip


def tip_ends(lang, t):
    """4. Both ends: from each first letter, a look at the square where the last one should be, in every direction;
    where it isn't there, that direction is out at once."""
    for seed in range(1, 500):
        rows, placed = board(lang, 11, 6, seed)
        if not clean(rows, placed): continue
        n = len(rows)
        for p in placed:
            w = p["word"]
            if not 6 <= len(w) <= 8 or w[0] == w[-1]: continue
            starts = where(rows, w[0])
            k = starts.index(p["cells"][0])
            tries = [(s, way) for s in starts[:k + 1] for way in WAYS
                     if 0 <= s[0] + way[0] * (len(w) - 1) < n and 0 <= s[1] + way[1] * (len(w) - 1) < n]
            tries = tries[:next(i for i, (s, way) in enumerate(tries) if s == p["cells"][0] and
                                [(s[0] + way[0] * i, s[1] + way[1] * i) for i in range(len(w))] == p["cells"]) + 1]
            if not (k in (1, 2) and 10 <= len(tries) <= 22): continue
            top, hint = find_line(t, w), [(t["last"].format(w[-1]), YELLOW)]
            clip, ruled = [(1.2, Scene(rows, top=top))], []
            for s, way in tries:
                end = (s[0] + way[0] * (len(w) - 1), s[1] + way[1] * (len(w) - 1))
                good = rows[end[0]][end[1]] == w[-1]
                cells = {s: ORANGE}
                clip.append((0.3, Scene(rows, top=top, bottom=hint, cells=cells, lines=[(s, end, ORANGE)], rings={end: ORANGE},
                                        paw=s, crosses=list(ruled))))
                if good:
                    spelt = [(s[0] + way[0] * i, s[1] + way[1] * i) for i in range(len(w))]
                    if spelt == p["cells"]:
                        lit = {s: ORANGE, end: ORANGE}
                        clip.append((0.5, Scene(rows, top=top, bottom=hint, cells=dict(lit), rings={end: GREEN}, crosses=list(ruled))))
                        for c in spelt[1:-1]:
                            lit[c] = ORANGE
                            clip.append((0.15, Scene(rows, top=top, bottom=hint, cells=dict(lit), crosses=list(ruled))))
                        clip.append((2.5, Scene(rows, top=top, bottom=[(t["done"], ORANGE)], cells=dict(lit))))
                        return clip
                ruled.append(end)
                clip.append((0.15, Scene(rows, top=top, bottom=hint, cells=cells, paw=s, crosses=list(ruled))))


def tip_backwards(lang, t):
    """5. Backwards: the word written right to left, read the way it is on the board."""
    for seed in range(1, 500):
        rows, placed = board(lang, 11, 6, seed)
        if not clean(rows, placed): continue
        for p in placed:
            w = p["word"]
            if p["shape"] != "HorizontalReverse" or not 5 <= len(w) <= 7 or w == w[::-1]: continue
            top = find_line(t, w)
            back = [(t["back"], WHITE), (w[::-1], YELLOW)]
            clip, lit = [(1.4, Scene(rows, top=top)), (1.6, Scene(rows, top=top, bottom=back))], {}
            for c in reversed(p["cells"]):   # left to right, as we read
                lit[c] = ORANGE
                clip.append((0.3, Scene(rows, top=top, bottom=back, cells=dict(lit))))
            clip.append((2.5, Scene(rows, top=top, bottom=[(t["done"], ORANGE)], cells=dict(lit))))
            return clip


def tip_areas(lang, t):
    """6. By areas: a 20x20 board in four quarters, each finished before the next."""
    for seed in range(1, 500):
        rows, placed = board(lang, 20, 16, seed)
        if not clean(rows, placed): continue
        quarter = lambda c: (c[0] >= 10) * 2 + (c[1] >= 10)
        mine = [[p for p in placed if all(quarter(c) == q for c in p["cells"])] for q in range(4)]
        if not all(2 <= len(m) <= 4 for m in mine): continue
        clip, lit = [(1.0, Scene(rows))], {}
        for q, words in enumerate(mine):
            r0, c0 = (q // 2) * 10, (q % 2) * 10
            area = (r0, c0, r0 + 9, c0 + 9)
            bottom = [(t["area"].format(q + 1), YELLOW)]
            clip.append((0.8, Scene(rows, bottom=bottom, shade=area, cells=dict(lit))))
            for p in words:
                for c in p["cells"]: lit[c] = ORANGE
                clip.append((0.7, Scene(rows, bottom=bottom, shade=area, cells=dict(lit))))
        clip.append((2.5, Scene(rows, bottom=[(t["done"], ORANGE)], cells=dict(lit))))
        return clip


def tip_cross(lang, t):
    """7. Cross out what you find: each word, on the board and on the list."""
    for seed in range(1, 500):
        rows, placed = board(lang, 10, 6, seed)
        if not clean(rows, placed) or len(placed) < 6 or max(len(p["word"]) for p in placed) > 9: continue
        names = sorted(p["word"] for p in placed)
        crossed, lit = set(), {}
        chips = lambda: [(w, w in crossed) for w in names]
        clip = [(1.2, Scene(rows, chips=chips()))]
        for p in placed:
            for c in p["cells"]: lit[c] = ORANGE
            crossed.add(p["word"])
            clip.append((0.9, Scene(rows, chips=chips(), cells=dict(lit))))
        clip[-1] = (2.5, clip[-1][1])
        return clip


def count_puzzle(seed):
    script = tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False)
    script.write(f'import {{ countPuzzle }} from "{ROOT}/count.js";\n'
                 f'print(JSON.stringify(countPuzzle("few", {seed})));\n')
    script.close()
    try:
        return json.loads(subprocess.run([JSC, "-m", script.name], capture_output=True, text=True, check=True).stdout)
    finally:
        os.unlink(script.name)


def tip_count(lang, t, seed=7):
    """8. Counting, one direction at a time: a count puzzle of the how-many page (another seed, not to give it away)."""
    pz = count_puzzle(seed)
    rows, word = pz["grid"], pz["word"]
    way = lambda cells: (cells[1][0] - cells[0][0], cells[1][1] - cells[0][1])
    top = [(t["count"].format(word), WHITE)]
    tally = {}
    def bottom(current=None):
        return [(way, n, way == current) for way, n in tally.items()]
    clip, bands = [(1.4, Scene(rows, top=top))], []
    for i, (dr, dc) in enumerate(WAYS):
        tally[(dr, dc)] = 0
        clip.append((0.5, Scene(rows, top=top, tally=bottom((dr, dc)), bands=list(bands))))
        for cells in pz["found"]:
            if way(cells) == (dr, dc):
                bands.append((tuple(cells[0]), tuple(cells[-1]), MARKS[i]))
                tally[(dr, dc)] += 1
                clip.append((0.5, Scene(rows, top=top, tally=bottom((dr, dc)), bands=list(bands))))
    clip.append((3.0, Scene(rows, top=top, bottom=[(t["total"].format(len(pz["found"])), ORANGE)], bands=list(bands))))
    return clip


TIPS = [tip_rows, tip_rare, tip_double, tip_ends, tip_backwards, tip_areas, tip_cross, tip_count]

if __name__ == "__main__":
    subprocess.run(["dotnet", "build", f"{GAME}/tools/PrintPuzzle", "-v", "q", "-nologo"], check=True, capture_output=True)
    langs = sys.argv[1:] or ["en", "es"]
    only = os.environ.get("TIPS")   # e.g. TIPS=1,4 to make only those
    for lang in langs:
        for n, tip in enumerate(TIPS, 1):
            if only and str(n) not in only.split(","): continue
            path = f"{ROOT}/img/blog/{lang}/tip-{n}.mp4"
            encode(tip(lang, TEXT[lang]), path)
            print(path, f"{os.path.getsize(path) // 1024} KB")
