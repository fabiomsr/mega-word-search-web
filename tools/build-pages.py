#!/usr/bin/env python3
"""Builds the home page in each language from tools/home.html.

The template holds the three languages side by side (elements with lang="es|en|de");
each page keeps only its own, gets its <head> (title, description, canonical URL,
hreflang alternates, social cards and structured data) and goes to its own URL:
index.html (English, the default), es/index.html and de/index.html.

Run it after changing tools/home.html: python3 tools/build-pages.py
"""

import json
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://sglora.com"
GOOGLE_PLAY = "https://play.google.com/store/apps/details?id=com.sglora.megawordsearch"
APP_STORE = "https://apps.apple.com/app/id6826357808"

PAGES = {
    "en": {
        "path": "/",
        "file": "index.html",
        "locale": "en_US",
        "title": "Mega Word Search — Giant word search puzzles bigger than the screen",
        "description": "The biggest word search puzzles: giant boards you drag and zoom like a map, "
                       "hundreds of words, snakes, emojis and 105 Wordittos to collect. "
                       "Free on Android, iPhone and in the browser, with no ads.",
    },
    "es": {
        "path": "/es/",
        "file": "es/index.html",
        "locale": "es_ES",
        "title": "Mega Word Search — Sopas de letras gigantes, más grandes que la pantalla",
        "description": "Las sopas de letras más grandes: tableros gigantes que arrastras y amplías como un mapa, "
                       "cientos de palabras, serpientes, emojis y 105 Wordittos que coleccionar. "
                       "Gratis en Android, iPhone y el navegador, sin anuncios.",
    },
    "de": {
        "path": "/de/",
        "file": "de/index.html",
        "locale": "de_DE",
        "title": "Mega Word Search — Riesige Suchrätsel, größer als der Bildschirm",
        "description": "Die größten Suchrätsel: riesige Spielfelder, die du wie eine Karte verschiebst und zoomst, "
                       "Hunderte Wörter, Schlangen, Emojis und 105 Wordittos zum Sammeln. "
                       "Kostenlos für Android, iPhone und im Browser, ohne Werbung.",
    },
}

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class LanguageFilter(HTMLParser):
    """Copies the document, leaving out every element in another language (and what is inside it)."""

    def __init__(self, lang):
        super().__init__(convert_charrefs=False)
        self.lang = lang
        self.out = []
        self.skipping = 0  # depth inside an element of another language

    def handle_starttag(self, tag, attrs):
        other = tag != "html" and dict(attrs).get("lang") not in (None, self.lang)
        if self.skipping:
            if tag not in VOID:
                self.skipping += 1
        elif other:
            if tag not in VOID:
                self.skipping = 1
        else:
            self.out.append(self.get_starttag_text())

    def handle_startendtag(self, tag, attrs):
        if not self.skipping and dict(attrs).get("lang") in (None, self.lang):
            self.out.append(self.get_starttag_text())

    def handle_endtag(self, tag):
        if self.skipping:
            if tag not in VOID:
                self.skipping -= 1
        else:
            self.out.append(f"</{tag}>")

    def _text(self, text):
        if not self.skipping:
            self.out.append(text)

    def handle_data(self, data):
        self._text(data)

    def handle_entityref(self, name):
        self._text(f"&{name};")

    def handle_charref(self, name):
        self._text(f"&#{name};")

    def handle_comment(self, data):
        self._text(f"<!--{data}-->")

    def handle_decl(self, decl):
        self._text(f"<!{decl}>")


def attr(text):
    return text.replace("&", "&amp;").replace('"', "&quot;")


def head(lang):
    page = PAGES[lang]
    url = SITE + page["path"]
    image = f"{SITE}/img/feature-{lang}.png"
    data = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "@id": f"{SITE}/#website",
                "name": "Mega Word Search",
                "url": f"{SITE}/",
                "inLanguage": list(PAGES),
            },
            {
                "@type": ["VideoGame", "SoftwareApplication"],
                "name": "Mega Word Search",
                "url": url,
                "description": page["description"],
                "image": image,
                "genre": "Word search",
                "gamePlatform": ["Android", "iOS", "Web browser"],
                "applicationCategory": "GameApplication",
                "operatingSystem": "Android, iOS, Web",
                "inLanguage": list(PAGES),
                "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"},
                "author": {"@type": "Person", "name": "Fabio Santana"},
                "sameAs": [GOOGLE_PLAY, APP_STORE],
                "potentialAction": {"@type": "PlayAction", "target": f"{SITE}/play/"},
            },
        ],
    }
    lines = [
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        f"<title>{page['title']}</title>",
        f'<meta name="description" content="{attr(page["description"])}">',
        f'<link rel="canonical" href="{url}">',
        *(f'<link rel="alternate" hreflang="{other}" href="{SITE}{PAGES[other]["path"]}">' for other in PAGES),
        f'<link rel="alternate" hreflang="x-default" href="{SITE}/">',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Mega Word Search">',
        f'<meta property="og:title" content="{attr(page["title"])}">',
        f'<meta property="og:description" content="{attr(page["description"])}">',
        f'<meta property="og:url" content="{url}">',
        f'<meta property="og:image" content="{image}">',
        '<meta property="og:image:width" content="1024">',
        '<meta property="og:image:height" content="500">',
        f'<meta property="og:locale" content="{page["locale"]}">',
        *(f'<meta property="og:locale:alternate" content="{PAGES[other]["locale"]}">' for other in PAGES if other != lang),
        '<meta name="twitter:card" content="summary_large_image">',
        '<link rel="icon" type="image/png" href="/favicon.png">',
        '<link rel="stylesheet" href="/style.css?v=2">',
        '<script src="/lang.js"></script>',
        '<script src="/carousel.js" defer></script>',
        '<script type="application/ld+json">',
        json.dumps(data, ensure_ascii=False, indent=2),
        "</script>",
    ]
    return "\n".join("  " + line for line in "\n".join(lines).split("\n"))


def main():
    template = (ROOT / "tools" / "home.html").read_text(encoding="utf-8")
    for lang, page in PAGES.items():
        html = (template.replace("{{lang}}", lang)
                        .replace("{{home}}", page["path"])
                        .replace("{{head}}", head(lang)))
        parser = LanguageFilter(lang)
        parser.feed(html)
        parser.close()
        text = "".join(parser.out)
        # Drop the lines the left-out elements leave empty.
        text = "\n".join(line for line in text.split("\n") if line.strip()) + "\n"
        target = ROOT / page["file"]
        target.parent.mkdir(exist_ok=True)
        target.write_text(text, encoding="utf-8")
        print(f"{page['file']}: {page['title']}")


if __name__ == "__main__":
    main()
