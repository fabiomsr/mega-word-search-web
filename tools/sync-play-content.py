#!/usr/bin/env python3
"""Copies the game's content into play/ (the web version): words, worlds, pictures, emoji, Wordittos, fonts and texts.

    python3 tools/sync-play-content.py [path to the game's repository]

The game's repository defaults to ../mega-word-search-game. JSON files lose their // comments; each language's
words go in one file (play/content/words-<lang>.json, categories in order) and the groups of its word mazes in another (groups-<lang>.json); the casual mode's small
pictures of «Paint by words» go in paint.json; the Wordittos atlas is scaled down to
128 px per picture and the cats theme's stickers and the drawings of «Beat the kitten» likewise (sips, macOS); the English and German texts are read from Model/Strings.cs.
"""
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
GAME = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(SITE, "..", "mega-word-search-game"))
CORE = os.path.join(GAME, "src", "MegaWordSearch.Core")
CONTENT = os.path.join(CORE, "Content")
OUT = os.path.join(SITE, "play", "content")
FONTS = os.path.join(SITE, "play", "fonts")
LANGUAGES = ["es", "en", "de"]
WORDITTO_SIZE = 128
STICKER_SIZE = 128
# The atlases of «Beat the kitten» (Model/KittenPictures.cs): their pictures to a row.
KITTEN_SHEETS = {"angry": 6, "costumes": 6, "space": 6, "bosses": 4, "badges": 4}


def read_json(path):
    with open(path, encoding="utf-8") as f:
        text = "\n".join(line for line in f.read().splitlines() if not line.lstrip().startswith("//"))
    return json.loads(text)


def write_json(name, data):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))


def paint_pictures():
    """The casual mode's small pictures, with their rows and colours (see Model/PaintPicture.cs)."""
    pictures = []
    for picture in read_json(os.path.join(CONTENT, "paint", "pictures.json"))["pictures"]:
        if picture.pop("variant") != "casual":
            continue
        colors, rows = {}, []
        with open(os.path.join(CONTENT, "paint", picture.pop("file")), encoding="utf-8") as f:
            for line in filter(None, map(str.strip, f)):
                color = re.fullmatch(r"(\S) (#[0-9A-Fa-f]{6}) .+", line)
                if color:
                    colors[color[1]] = color[2]
                elif " " in line and not line.startswith("# "):
                    sys.exit(f"{picture['id']}: what is \"{line}\"?")
                elif " " not in line:
                    rows.append(line)
        pictures.append({**picture, "colors": colors, "rows": rows})
    return pictures


def strings():
    """The English and German tables of Strings.cs: { "en": { spanish: text }, "de": {...} }."""
    with open(os.path.join(CORE, "Model", "Strings.cs"), encoding="utf-8") as f:
        source = f.read()
    tables = {}
    for code, name in (("en", "English"), ("de", "German")):
        start = source.index("Dictionary<string, string> " + name)
        body = source[start:source.index("};", start)]
        pairs = re.findall(r'\["((?:[^"\\]|\\.)*)"\]\s*=\s*"((?:[^"\\]|\\.)*)"', body)
        tables[code] = {json.loads('"' + key + '"'): json.loads('"' + value + '"') for key, value in pairs}
    return tables


def scale_atlas(atlas, size, name, columns=None):
    """An atlas of 256 px pictures (or of `columns` to a row, of any size) scaled to `size` px a picture."""
    width = int(subprocess.check_output(["sips", "-g", "pixelWidth", atlas], text=True).split()[-1])
    new_width = columns * size if columns else width * size // 256
    subprocess.run(["sips", "--resampleWidth", str(new_width), atlas, "--out", os.path.join(OUT, name)],
                   check=True, stdout=subprocess.DEVNULL)


def main():
    if not os.path.isdir(CONTENT):
        sys.exit(f"no game content in {CONTENT}")
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(FONTS, exist_ok=True)

    for language in LANGUAGES:
        folder = os.path.join(CONTENT, "words", language)
        index = read_json(os.path.join(folder, "categories.json"))
        write_json(f"words-{language}.json", {
            "language": language,
            "categories": [read_json(os.path.join(folder, f"{id}.json")) for id in index["categories"]],
            "more": [read_json(os.path.join(folder, f"{id}.json")) for id in index.get("more", [])],
        })
        write_json(f"groups-{language}.json", read_json(os.path.join(folder, "groups.json")))
    write_json("paint.json", paint_pictures())
    write_json("worlds.json", read_json(os.path.join(CONTENT, "worlds", "worlds.json")))
    write_json("emoji.json", read_json(os.path.join(CONTENT, "emoji", "emoji.json")))
    write_json("guess-countries.json", read_json(os.path.join(CONTENT, "guess", "countries.json")))
    write_json("strings.json", strings())
    shutil.copy(os.path.join(CONTENT, "emoji", "emoji-atlas.png"), OUT)
    shutil.copy(os.path.join(CONTENT, "emoji", "LICENSE-NotoEmoji.txt"), OUT)

    # Pictures of 256 px, 10 a row and 6 a row: scaled to WORDITTO_SIZE and STICKER_SIZE.
    scale_atlas(os.path.join(CONTENT, "wordittos", "wordittos.png"), WORDITTO_SIZE, "wordittos.png")
    scale_atlas(os.path.join(CONTENT, "themes", "cats", "stickers.png"), STICKER_SIZE, "stickers.png")
    for name, columns in KITTEN_SHEETS.items():
        scale_atlas(os.path.join(CONTENT, "kitten", f"{name}.png"), STICKER_SIZE, f"kitten-{name}.png", columns)
    # In 256 colours, as the game keeps them (the game's tools/quantize-png.py, with Python's PIL).
    subprocess.run([sys.executable, os.path.join(GAME, "tools", "quantize-png.py"),
                    *(os.path.join(OUT, f"kitten-{name}.png") for name in KITTEN_SHEETS)], check=True, stdout=subprocess.DEVNULL)

    for name in ("UbuntuMono-Regular.ttf", "UFL.txt", "NotoSansSymbols2-Regular.ttf", "OFL-NotoSansSymbols2.txt", "Baloo2-Bold.ttf", "OFL-Baloo2.txt"):
        shutil.copy(os.path.join(CONTENT, "fonts", name), FONTS)
    print(f"Copied the content of {GAME} into play/")


if __name__ == "__main__":
    main()
