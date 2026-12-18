"""Build the design-direction mock-ups from the built page (docs/index.html).

Each mock is the real page with a visual overlay: a replacement banner and stylesheets appended
after the page's own styles. The map, the van view, the data and every script are left exactly as
built. Output: docs/design-option-<key>.html (preview only, not linked from the live page).

restore.css loads last so the show card and crew card keep the live look.

Option D is a hybrid: C's structure recolored in B's inks, so it stacks option-c.css under its own
layer; D2 adds a heavier handmade layer on top of D.

Usage: python3 mocks/make_design_mocks.py [a b c d d2]
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DESIGN = os.path.join(HERE, "design")

# key: (name, stylesheets after common.css, banner file, body classes)
OPTIONS = {
    "a": ("Mail-order mailbag", ["option-a.css"], "option-a-banner.html", "mock mock-a"),
    "b": ("Fillmore handbill", ["option-b.css"], "option-b-banner.html", "mock mock-b"),
    "c": ("On the road: letterpress and atlas", ["option-c.css"], "option-c-banner.html", "mock mock-c"),
    "d": ("Hybrid: C's poster in B's inks", ["option-c.css", "option-d.css"], "option-d-banner.html",
          "mock mock-c mock-d"),
    "d2": ("Hybrid, more handmade", ["option-c.css", "option-d.css", "option-d2.css"], "option-d-banner.html",
           "mock mock-c mock-d mock-d2"),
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
        name, sheets, banner_file, body_cls = OPTIONS[key]
        css = "\n".join([common] + [read(DESIGN, s) for s in sheets] + [read(DESIGN, "restore.css")])
        banner = read(DESIGN, banner_file).strip()
        html = banner_re.sub(lambda _: banner, page, count=1)
        html = html.replace(
            "<title>",
            f'<meta name="robots" content="noindex">\n<title>[Mock-up {key.upper()}: {name}] ',
            1,
        )
        html = html.replace("</head>", f'<style id="design-mock-{key}">\n{css}\n</style>\n</head>', 1)
        html = html.replace("<body>", f'<body class="{body_cls}">', 1)
        out = os.path.join(ROOT, "docs", f"design-option-{key}.html")
        with open(out, "w", encoding="utf-8") as f:
            f.write(html)
        print("wrote", os.path.relpath(out, ROOT))


if __name__ == "__main__":
    main()
