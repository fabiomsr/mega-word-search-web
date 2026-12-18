#!/usr/bin/env python3
"""Tells Bing (and the other search engines of IndexNow: Yandex, Seznam, Naver…) which pages changed, so that they
crawl them again soon; ChatGPT and Copilot search with Bing's index. Run it after pushing, once GitHub Pages has
published the pages:

    python3 tools/indexnow.py            # the pages changed since the last time it ran (tools/indexnow-last.txt)
    python3 tools/indexnow.py REF        # the pages changed since a commit (e.g. HEAD~3)
    python3 tools/indexnow.py --all      # every page of the sitemap
    python3 tools/indexnow.py --dry-run  # only lists them

The key is the name of the <key>.txt file at the site's root, which has it inside (IndexNow checks it there). Only
pages of the sitemap go, and only once the key file is online; on success it saves the commit it sent up to.
Changes not yet pushed (HEAD ahead of origin/main) are left for the next time."""

import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://sglora.com"
LAST = ROOT / "tools" / "indexnow-last.txt"
ENDPOINT = "https://api.indexnow.org/indexnow"


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()


def key():
    keys = [p.stem for p in ROOT.glob("*.txt") if re.fullmatch(r"[0-9a-f]{32}", p.stem) and p.read_text().strip() == p.stem]
    if len(keys) != 1:
        raise SystemExit(f"Expected one IndexNow key file (<32 hex>.txt) at the root, found {len(keys)}")
    return keys[0]


def sitemap():
    return re.findall(r"<loc>([^<]+)</loc>", (ROOT / "sitemap.xml").read_text(encoding="utf-8"))


def url_of(path):
    """The page's URL of an index.html (es/foo/index.html → https://sglora.com/es/foo/), or None."""
    if not path.endswith("index.html"):
        return None
    return f"{SITE}/{path[:-len('index.html')]}"


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry-run" in sys.argv
    pages = set(sitemap())
    upto = git("rev-parse", "origin/main")  # what GitHub Pages publishes
    if "--all" in sys.argv:
        urls = sorted(pages)
    else:
        since = args[0] if args else (LAST.read_text().strip() if LAST.exists() else None)
        if not since:
            raise SystemExit("No commit to start from: pass one (python3 tools/indexnow.py HEAD~1) or --all")
        changed = git("diff", "--name-only", f"{since}..{upto}").splitlines()
        urls = sorted({url for url in map(url_of, changed) if url in pages})
    print(f"{len(urls)} page(s)" + (f" up to {upto[:7]}" if urls else ""))
    for url in urls:
        print(" ", url)
    if dry or not urls:
        return
    k = key()
    location = f"{SITE}/{k}.txt"
    try:
        online = urllib.request.urlopen(location, timeout=20).read().decode().strip()
    except Exception as error:
        raise SystemExit(f"The key file isn't online yet ({location}: {error}): push it and wait for GitHub Pages")
    if online != k:
        raise SystemExit(f"{location} doesn't have the key")
    host = SITE.split("//")[1]
    for start in range(0, len(urls), 10000):  # IndexNow's limit a request
        body = json.dumps({"host": host, "key": k, "keyLocation": location, "urlList": urls[start:start + 10000]})
        request = urllib.request.Request(ENDPOINT, data=body.encode(), method="POST",
                                         headers={"Content-Type": "application/json; charset=utf-8"})
        with urllib.request.urlopen(request, timeout=30) as response:
            print(f"IndexNow: {response.status}")  # 200 or 202: received
    LAST.write_text(upto + "\n")


if __name__ == "__main__":
    main()
