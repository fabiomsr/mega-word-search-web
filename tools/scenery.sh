#!/bin/bash
# Makes play/content/scenery, the worlds behind the casual mode's cards (scenery.js): each layer as a picture, painted by
# the game's own code (UI/Scenery), and worlds.json with their colours and what floats in them.
# Usage: tools/scenery.sh [path to the game] (needs .NET and Python with PIL)
set -e
cd "$(dirname "$0")/.."
game=$(cd "${1:-../mega-word-search-game}" && pwd)
raw=$(mktemp -d)
trap 'rm -rf "$raw"' EXIT
dotnet run --project tools/scenery -p:Game="$game" -- "$raw"
mkdir -p play/content/scenery
python3 - "$raw" play/content/scenery <<'PY'
import glob, os, shutil, sys
from PIL import Image
raw, out = sys.argv[1:]
for path in glob.glob(f"{raw}/*.rgba"):
    name, size = os.path.basename(path)[:-5].split("_")
    picture = Image.frombytes("RGBA", tuple(int(side) for side in size.split("x")), open(path, "rb").read())
    picture.save(f"{out}/{name}.webp", quality=82, method=5)
shutil.copy(f"{raw}/worlds.json", f"{out}/worlds.json")
PY
du -sh play/content/scenery
