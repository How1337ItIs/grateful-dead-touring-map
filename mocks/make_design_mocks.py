"""Build the three design-direction mock-ups from the built page (docs/index.html).

Each mock is the real page with a visual overlay: a replacement banner and one stylesheet
appended after the page's own styles. The map, the van view, the data and every script are
left exactly as built. Output: docs/design-option-a.html, -b.html, -c.html (preview only, not linked
from the live page).

Usage: python3 mocks/make_design_mocks.py [a b c]
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DESIGN = os.path.join(HERE, "design")

OPTIONS = {
    "a": "Mail-order mailbag",
    "b": "Fillmore handbill",
    "c": "On the road: letterpress and atlas",
}


def read(*parts):
    with open(os.path.join(*parts), encoding="utf-8") as f:
        return f.read()


def main():
    page = read(ROOT, "docs", "index.html")
    common = read(DESIGN, "common.css")
    banner_re = re.compile(r'<header class="banner">.*?</header>', re.S)
    assert len(banner_re.findall(page)) == 1, "expected exactly one banner"
    keys = sys.argv[1:] or list(OPTIONS)
    for key in keys:
        name = OPTIONS[key]
        css = common + "\n" + read(DESIGN, f"option-{key}.css")
        banner = read(DESIGN, f"option-{key}-banner.html").strip()
        html = banner_re.sub(lambda _: banner, page, count=1)
        html = html.replace(
            "<title>",
            f'<meta name="robots" content="noindex">\n<title>[Mock-up {key.upper()}: {name}] ',
            1,
        )
        html = html.replace("</head>", f'<style id="design-mock-{key}">\n{css}\n</style>\n</head>', 1)
        html = html.replace("<body>", f'<body class="mock mock-{key}">', 1)
        out = os.path.join(ROOT, "docs", f"design-option-{key}.html")
        with open(out, "w", encoding="utf-8") as f:
            f.write(html)
        print("wrote", os.path.relpath(out, ROOT))


if __name__ == "__main__":
    main()
