#!/usr/bin/env python3
"""Inline CSS and JS into one standalone HTML file that runs offline.

Usage:
    python3 scripts/build.py

Output:
    dist/index.html   single-file application (also served by GitHub Pages)
    dist/.nojekyll    tells GitHub Pages not to run Jekyll
"""

from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
DIST = BASE / "dist"
OUT = DIST / "index.html"

STYLESHEET = '<link rel="stylesheet" href="styles.css">'
SCRIPTS = ["data-jj.js", "data-gs.js", "data-quiz.js", "app.js"]


def main() -> None:
    html = (BASE / "index.html").read_text(encoding="utf-8")
    css = (BASE / "styles.css").read_text(encoding="utf-8")
    html = html.replace(STYLESHEET, "<style>\n" + css + "\n</style>")

    for name in SCRIPTS:
        js = (BASE / name).read_text(encoding="utf-8")
        if "</script" in js.lower():
            raise SystemExit(f"unsafe closing script tag in {name}")
        html = html.replace(
            f'<script src="{name}"></script>',
            "<script>\n" + js + "\n</script>",
        )

    if "<style>" not in html or 'src="app.js"' in html:
        raise SystemExit("build failed: assets were not inlined")

    DIST.mkdir(exist_ok=True)
    OUT.write_text(html, encoding="utf-8")
    (DIST / ".nojekyll").write_text("", encoding="utf-8")

    size_kb = len(html.encode("utf-8")) / 1024
    print(f"built {OUT} ({size_kb:.1f} KiB)")


if __name__ == "__main__":
    main()
