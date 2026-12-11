#!/usr/bin/env python3
"""Build motion-interaction/loaders/index.html (Loader Atlas) from the six source galleries.

    python3 motion-interaction/loaders/build.py            # regenerate from sources/
    python3 motion-interaction/loaders/build.py --check    # regenerate in memory, diff against index.html

The seven galleries in sources/ hold 123 animations between them; 26 of those are
the same concept built twice. KEEP lists the survivor of every concept, so the
output has exactly one tile per animation. Regenerating with unchanged sources
reproduces index.html byte for byte — that is the contract, and --check enforces
it.

Stdlib only, no arguments besides --check, paths derived from this file.
"""
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / "sources"
SHELL = HERE / "shell.html"
OUT = HERE / "index.html"

FILES = {
    "f2": SRC / "five-star-collection.html",
    "f3": SRC / "remastered-v2.html",
    "f4": SRC / "kinetic-atlas.html",
    "f5": SRC / "loader-studio-vol2.html",
    "f6": SRC / "fusion-lab.html",
    "f7": SRC / "bespoke-lab.html",
    "f8": SRC / "ui-moments.html",
}

# Provenance label shown in the inspector.
PROV = {
    "f2": "five-star collection",
    "f3": "remastered v2",
    "f4": "kinetic atlas",
    "f5": "loader studio vol.2",
    "f6": "5★ fusion lab",
    "f7": "bespoke 5★ lab",
    "f8": "ui moments · @guanmo_ai",
}

# (source, 1-based index in that source, canonical category).
# Duplicates are dropped by omission — see README.md for which survivor beat what.
KEEP = [
    ("f2", 1, "fluid"), ("f2", 2, "fluid"), ("f2", 3, "fluid"),
    ("f2", 4, "celestial"), ("f2", 5, "fluid"),
    ("f2", 6, "spatial"), ("f2", 7, "spatial"), ("f2", 8, "spatial"),
    ("f2", 9, "spatial"), ("f2", 10, "celestial"), ("f2", 11, "spatial"),
    ("f2", 12, "spatial"), ("f2", 13, "spatial"), ("f2", 14, "spatial"),
    ("f2", 15, "spatial"),
    ("f2", 16, "isometric"), ("f2", 17, "isometric"), ("f2", 18, "isometric"),
    ("f2", 19, "isometric"), ("f2", 20, "isometric"),
    ("f2", 21, "optical"), ("f2", 22, "optical"), ("f2", 23, "optical"),
    ("f2", 24, "optical"), ("f2", 25, "optical"), ("f2", 26, "optical"),
    ("f3", 1, "minimal"), ("f3", 2, "kinetic"), ("f3", 3, "kinetic"),
    ("f3", 4, "spatial"), ("f3", 5, "optical"), ("f3", 6, "optical"),
    ("f3", 7, "minimal"), ("f3", 8, "spatial"), ("f3", 9, "organic"),
    ("f3", 10, "celestial"), ("f3", 11, "celestial"), ("f3", 12, "spatial"),
    ("f3", 13, "spatial"), ("f3", 14, "spatial"), ("f3", 15, "optical"),
    ("f3", 16, "kinetic"), ("f3", 17, "spatial"), ("f3", 18, "spatial"),
    ("f3", 19, "isometric"), ("f3", 20, "isometric"), ("f3", 21, "spatial"),
    ("f3", 22, "spatial"), ("f3", 23, "spatial"), ("f3", 24, "optical"),
    ("f3", 25, "celestial"),
    ("f4", 1, "minimal"), ("f4", 2, "minimal"), ("f4", 3, "minimal"),
    ("f4", 4, "minimal"), ("f4", 5, "minimal"),
    ("f4", 6, "kinetic"), ("f4", 7, "kinetic"), ("f4", 8, "kinetic"),
    ("f4", 9, "kinetic"), ("f4", 10, "kinetic"),
    ("f4", 11, "optical"), ("f4", 12, "optical"), ("f4", 13, "optical"),
    ("f4", 14, "optical"), ("f4", 15, "optical"),
    ("f4", 16, "organic"), ("f4", 17, "organic"), ("f4", 18, "organic"),
    ("f4", 19, "organic"), ("f4", 20, "organic"),
    ("f4", 21, "wild"), ("f4", 22, "wild"), ("f4", 23, "wild"), ("f4", 24, "wild"),
    # vol.2 (f5): only the five concepts no other source covers
    ("f5", 3, "minimal"), ("f5", 5, "minimal"), ("f5", 11, "kinetic"),
    ("f5", 12, "kinetic"), ("f5", 26, "celestial"),
    # fusion lab (f6): Quad Mitosis superseded by the bespoke version in f7
    ("f6", 1, "isometric"), ("f6", 3, "spatial"),
    ("f6", 4, "isometric"), ("f6", 5, "optical"),
    # bespoke lab (f7)
    ("f7", 1, "isometric"), ("f7", 2, "spatial"), ("f7", 3, "optical"),
    ("f7", 4, "fluid"), ("f7", 5, "celestial"),
    # UI Moments (f8): eight state marks sampled from @guanmo_ai's clip
    ("f8", 1, "minimal"), ("f8", 2, "organic"), ("f8", 3, "optical"),
    ("f8", 4, "minimal"), ("f8", 5, "fluid"), ("f8", 6, "kinetic"),
    ("f8", 7, "fluid"), ("f8", 8, "minimal"),
]

CAT_ORDER = ["minimal", "fluid", "kinetic", "isometric", "spatial", "optical",
             "organic", "celestial", "wild"]


def skip_literal(src, i):
    """Index just past a JS string/template literal starting at src[i]."""
    n = len(src)
    q = src[i]
    if q == "`":
        i += 1
        while i < n:
            if src[i] == "\\":
                i += 2
                continue
            if src[i] == "`":
                return i + 1
            if src[i] == "$" and i + 1 < n and src[i + 1] == "{":
                i = matching(src, i + 1) + 1
                continue
            i += 1
        raise ValueError("unterminated template literal")
    i += 1
    while i < n:
        if src[i] == "\\":
            i += 2
            continue
        if src[i] == q:
            return i + 1
        i += 1
    raise ValueError("unterminated string")


def matching(src, start):
    """Index of the bracket closing src[start], skipping strings and comments."""
    depth = 0
    i, n = start, len(src)
    while i < n:
        c = src[i]
        if c == "/" and i + 1 < n and src[i + 1] == "/":
            i = src.find("\n", i)
            if i < 0:
                raise ValueError("unterminated line comment")
            continue
        if c == "/" and i + 1 < n and src[i + 1] == "*":
            i = src.find("*/", i) + 2
            continue
        if c in "'\"`":
            i = skip_literal(src, i)
            continue
        if c in "[{(":
            depth += 1
            i += 1
            continue
        if c in "]})":
            depth -= 1
            if depth == 0:
                return i
            i += 1
            continue
        i += 1
    raise ValueError("unbalanced brackets")


def entries_of(text):
    """Split a gallery's `const animations = [...]` into top-level object literals."""
    m = re.search(r"const animations\s*=\s*\[", text)
    if not m:
        raise ValueError("no animations array")
    open_idx = text.index("[", m.start())
    body = text[open_idx + 1:matching(text, open_idx)]
    out, i = [], 0
    while i < len(body):
        if body[i] == "{":
            end = matching(body, i)
            out.append(body[i:end + 1])
            i = end + 1
            continue
        i += 1
    return out


def field(code, key):
    m = re.search(rf"\b{key}:\s*'([^']*)'", code) or re.search(rf'\b{key}:\s*"([^"]*)"', code)
    return m.group(1) if m else None


def slug(name):
    s = name.lower().replace("ö", "o").replace("é", "e")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def clean(code, cat, ident, src_key):
    """Rewrite the id, record provenance, drop the old rating marker, fix ICOSA."""
    prov = PROV[src_key]
    code = re.sub(r"\bprev:\s*\d+,\s*", "", code)
    if re.search(r"\bid:\s*'", code):
        code = re.sub(r"(\bid:\s*')[^']*(')",
                      lambda m: m.group(1) + ident + m.group(2) + f", from: '{prov}'",
                      code, count=1)
    else:
        code = re.sub(r"(\bname:\s*')",
                      lambda m: f"id: '{ident}', from: '{prov}', " + m.group(1),
                      code, count=1)
    if re.search(r"\bcat:\s*'", code):
        code = re.sub(r"(\bcat:\s*')[^']*(')", lambda m: m.group(1) + cat + m.group(2),
                      code, count=1)
    else:
        code = re.sub(r"(\bname:\s*'[^']*',)", r"\1\n      cat: '" + cat + "',", code, count=1)
    if src_key == "f7" and "ICOSA." in code:
        # f7 ships a richer icosahedron (per-face normals); the shell names it ICOSA_GEO
        code = code.replace("ICOSA.", "ICOSA_GEO.")
    return code


def build():
    per_file = {}
    for key, path in FILES.items():
        per_file[key] = entries_of(path.read_text(encoding="utf-8"))

    items = []
    for key, idx, cat in KEEP:
        e = per_file[key][idx - 1]
        name = field(e, "name")
        ident = f"{slug(name)}-{key}"
        items.append({
            "name": name,
            "cat": cat,
            "ident": ident,
            "code": clean(e, cat, ident, key),
        })
    items.sort(key=lambda it: (CAT_ORDER.index(it["cat"]), it["ident"]))

    body = ",\n\n    ".join(i["code"] for i in items)
    shell = SHELL.read_text(encoding="utf-8")
    if "/*__ANIMATIONS__*/" not in shell:
        raise SystemExit("shell.html lost its /*__ANIMATIONS__*/ marker")
    return shell.replace("/*__ANIMATIONS__*/", body), items


def main():
    html, items = build()
    if "--check" in sys.argv:
        cur = OUT.read_text(encoding="utf-8")
        if cur == html:
            print(f"identical: {OUT.name} ({len(items)} animations, {len(html)} bytes)")
            return
        print(f"DIFFERS: regenerated {len(html)} bytes vs committed {len(cur)} bytes")
        sys.exit(1)
    OUT.write_text(html, encoding="utf-8")
    counts = {}
    for it in items:
        counts[it["cat"]] = counts.get(it["cat"], 0) + 1
    print(f"wrote {OUT} — {len(items)} animations, {len(html)} bytes")
    print("  " + ", ".join(f"{c} {counts[c]}" for c in CAT_ORDER if c in counts))


if __name__ == "__main__":
    main()
