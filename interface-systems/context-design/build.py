#!/usr/bin/env python3
"""Build context-design/index.html from the source files.

Inlines tokens.css, context-ui.css, context-ui.js and tokens.json into
shell.html so the result is one self-contained page: no fetch, no CDN,
double-clickable, phone-friendly.

    python3 build.py            # rewrite index.html
    python3 build.py --check    # regenerate in memory and diff; exit 1 on change
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
TEMPLATE = HERE / "shell.html"
OUT = HERE / "index.html"

PARTS = {
    "{{TOKENS_CSS}}": HERE / "tokens.css",
    "{{KIT_CSS}}": HERE / "context-ui.css",
    "{{KIT_JS}}": HERE / "context-ui.js",
    "{{TOKENS_JSON}}": HERE / "tokens.json",
}


def render() -> str:
    html = TEMPLATE.read_text(encoding="utf-8")
    for marker, path in PARTS.items():
        text = path.read_text(encoding="utf-8")
        if marker == "{{TOKENS_JSON}}":
            text = json.dumps(json.loads(text), ensure_ascii=False, separators=(",", ":"))
        if "</script" in text.lower() and marker != "{{TOKENS_JSON}}":
            raise SystemExit(f"{path.name}: '</script' would break the inline block")
        if marker not in html:
            raise SystemExit(f"template is missing {marker}")
        html = html.replace(marker, text)
    if "{{" in html and "}}" in html:
        # any leftover placeholder is a template bug
        for line in html.splitlines():
            if "{{" in line:
                raise SystemExit(f"unreplaced placeholder: {line[:120]}")
    return html


def main() -> int:
    html = render()
    if "--check" in sys.argv:
        old = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if old != html:
            print("build.py --check: index.html is stale")
            return 1
        print("build.py --check: index.html is current")
        return 0
    OUT.write_text(html, encoding="utf-8")
    print(f"wrote {OUT.name} ({len(html):,} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
