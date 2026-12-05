#!/usr/bin/env python3
"""Regenerate the palette shelf: palettes.json, index.html and palettes.css.

The per-set JSON files are the source of truth (one file per source post). This
script merges them into palettes.json, then renders the page and the CSS custom
properties from that merged document. Edit data, run this, never hand-patch the
generated files.

    python3 build.py            # rebuild in place
    python3 build.py --date 2026-12-05
"""
import argparse, datetime, json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent

# Page order. A new source post = one JSON here + a row in README.md.
SET_FILES = [
    "metal-ramps.json",
    "gradients.json",
    "tokens.json",
    "flexoki.json",
    "oklch-scales.json",
    "hue-families.json",
    "duotone-gradients.json",
    "halftone-inks.json",
    "halftone-motion.json",
]

# CSS prefix per series where the singular reads better than the plural.
CSS_PREFIX = {"gradients": "gradient"}

FIRST_SAVED = "2026-11-30"   # earliest post in the shelf
LAST_SAVED = "2026-12-05"    # most recent post added

TEMPLATE = r'''<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Palette shelf - design-labs</title>
<style>
:root{
  --paper:#faf7f0; --paper-2:#f2ede1; --ink:#17150f; --ink-2:#4a453a;
  --muted:#6e6759; --line:rgba(23,21,15,.13); --accent:#1f5134;
  --serif:ui-serif,"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;
  --sans:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Helvetica,Arial,sans-serif;
  --mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;
}
*{box-sizing:border-box}
html,body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--sans);
  -webkit-text-size-adjust:100%}
body{padding:0 0 80px;line-height:1.5}
a{color:var(--accent)}
.wrap{max-width:1180px;margin:0 auto;padding:0 20px}
header.top{padding:56px 0 28px;border-bottom:1px solid var(--line)}
h1{font-family:var(--serif);font-weight:400;font-size:clamp(31px,5.2vw,52px);
  line-height:1.06;letter-spacing:-.015em;margin:0 0 .45em}
.sub{max-width:56ch;color:var(--ink-2);font-size:15px;margin:0}
.stats{display:flex;gap:26px;flex-wrap:wrap;margin:26px 0 0;
  font-family:var(--mono);font-size:11.5px;letter-spacing:.09em;
  text-transform:uppercase;color:var(--muted)}
.stats b{display:block;font-family:var(--serif);font-size:26px;letter-spacing:0;
  color:var(--ink);font-weight:400;text-transform:none}
nav{position:sticky;top:0;z-index:20;background:rgba(250,247,240,.93);
  backdrop-filter:blur(10px);border-bottom:1px solid var(--line);margin-top:0}
nav .wrap{display:flex;gap:8px;overflow-x:auto;padding:11px 28px 11px 20px;
  scrollbar-width:none;-webkit-overflow-scrolling:touch;
  -webkit-mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 26px),transparent 100%);
  mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 26px),transparent 100%)}
nav .wrap::-webkit-scrollbar{display:none}
nav button{font:inherit;font-size:12.5px;white-space:nowrap;padding:7px 13px;
  border:1px solid var(--line);border-radius:999px;background:transparent;
  color:var(--ink-2);cursor:pointer;transition:.15s}
nav button:hover{border-color:var(--ink-2)}
nav button[aria-pressed=true]{background:var(--ink);color:var(--paper);
  border-color:var(--ink)}
section.set{padding:44px 0 8px;border-bottom:1px solid var(--line)}
.sethead{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;margin-bottom:6px}
.sethead h2{font-family:var(--serif);font-weight:400;font-size:clamp(23px,3.4vw,31px);
  letter-spacing:-.01em;margin:0}
.pill{font-family:var(--mono);font-size:10.5px;letter-spacing:.08em;
  text-transform:uppercase;color:var(--accent);border:1px solid currentColor;
  border-radius:999px;padding:3px 9px}
.setnote{color:var(--muted);font-size:13.5px;max-width:74ch;margin:4px 0 22px}
.setmeta{font-family:var(--mono);font-size:11px;color:var(--muted);
  letter-spacing:.03em;margin:0 0 20px}
.setmeta a{text-decoration:none;border-bottom:1px solid var(--line)}
.grid{display:grid;gap:18px;grid-template-columns:1fr}
@media(min-width:700px){.grid{grid-template-columns:repeat(2,1fr)}}
@media(min-width:1080px){.grid{grid-template-columns:repeat(3,1fr)}}
.card{background:#fffdf8;border:1px solid var(--line);border-radius:12px;
  padding:14px 14px 12px;display:flex;flex-direction:column;gap:11px;
  box-shadow:0 1px 0 rgba(23,21,15,.04),0 6px 18px -14px rgba(23,21,15,.5)}
.card header{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.card h3{font-family:var(--serif);font-weight:400;font-size:19px;margin:0;
  letter-spacing:-.005em;line-height:1.16}
.idx{font-family:var(--mono);font-size:10.5px;color:var(--muted);letter-spacing:.06em}
.bar{display:flex;height:74px;border-radius:8px;overflow:hidden;
  box-shadow:inset 0 0 0 1px rgba(23,21,15,.09)}
.bar div{flex:1;cursor:pointer;position:relative;transition:filter .12s}
.bar div:hover{filter:brightness(1.06) saturate(1.04)}
.grad{height:74px;border-radius:8px;box-shadow:inset 0 0 0 1px rgba(23,21,15,.09)}
.hexes{display:flex;flex-wrap:wrap;gap:5px 10px;font-family:var(--mono);
  font-size:11px;letter-spacing:.01em;color:var(--ink-2)}
.hexes span{cursor:pointer;border-bottom:1px dotted transparent;white-space:nowrap;
  padding:3px 0}
.hexes span:hover{color:var(--ink);border-bottom-color:var(--line)}
footer.cardfoot{display:flex;justify-content:space-between;align-items:center;
  gap:10px;margin-top:auto;padding-top:4px}
.tags{display:flex;gap:6px;flex-wrap:wrap}
.tag{font-family:var(--mono);font-size:9.5px;letter-spacing:.07em;text-transform:uppercase;
  color:var(--muted);background:var(--paper-2);border-radius:4px;padding:2.5px 6px}
.tag.var{text-transform:none;letter-spacing:0}
.copy{font:inherit;font-family:var(--mono);font-size:10.5px;letter-spacing:.07em;
  text-transform:uppercase;color:var(--muted);background:none;border:0;
  border-bottom:1px solid var(--line);padding:6px 2px 3px;cursor:pointer}
.copy:hover{color:var(--accent);border-color:currentColor}
#toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,18px);
  background:var(--ink);color:var(--paper);font-family:var(--mono);font-size:12px;
  padding:9px 15px;border-radius:999px;opacity:0;pointer-events:none;
  transition:.2s;z-index:60}
#toast.on{opacity:1;transform:translate(-50%,0)}
.notes{margin:56px 0 0;padding:26px 0 0;border-top:1px solid var(--line);
  color:var(--muted);font-size:13px;max-width:80ch}
.notes h2{font-family:var(--serif);font-weight:400;font-size:22px;color:var(--ink);
  margin:0 0 10px}
.notes p{margin:0 0 10px}
.notes code{font-family:var(--mono);font-size:12px;color:var(--ink-2)}
</style>

<div class="wrap">
<header class="top">
  <h1>Palette shelf</h1>
  <p class="sub">__COUNT__ palettes lifted from __SETS__ design posts, __COLORS__ colours in
  total. Swatches are read off the source cards, not retyped from an eye-dropper
  guess: every stop either carries its printed hex or was sampled from the painted
  swatch. Tap any swatch to copy.</p>
  <div class="stats">
    <div><b>__COUNT__</b>palettes</div>
    <div><b>__COLORS__</b>colours</div>
    <div><b>__SETS__</b>sources</div>
  </div>
</header>
</div>

<nav><div class="wrap" id="filters"></div></nav>

<div class="wrap" id="root"></div>

<div class="wrap">
<div class="notes">
  <h2>How these were read</h2>
  <p>Each post shipped 6-20 PNG cards. The cards were downloaded at
  <code>?name=orig</code>, then every stop was pulled two ways: OCR of the printed
  hex where the card prints one, and pixel sampling of the painted swatch. Where
  both agree the printed hex is kept; where the card prints nothing the sampled
  value is used. Colour chips are sampled from flat fills, so JPEG noise is within
  a couple of units.</p>
  <p>Source posts: __SOURCES__.</p>
  <p>Machine-readable versions sit next to this page: <code>palettes.json</code> for
  everything, one JSON per post, and <code>palettes.css</code> if you want the whole
  shelf as custom properties.</p>
</div>
</div>

<div id="toast"></div>

<script>
const DATA = __DATA__;

const root = document.getElementById('root');
const filters = document.getElementById('filters');
const toast = document.getElementById('toast');
let active = 'all';

function copy(text, label){
  const done = () => { toast.textContent = label; toast.classList.add('on');
    clearTimeout(copy._t); copy._t = setTimeout(()=>toast.classList.remove('on'), 1500); };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done);
  else { const t = document.createElement('textarea'); t.value = text;
    document.body.appendChild(t); t.select(); document.execCommand('copy');
    t.remove(); done(); }
}

function ramp(p, kind){
  const n = p.stops.length;
  const isGradient = kind === 'gradient';
  if (isGradient){
    const stops = p.stops.map(s => `${s.hex} ${s.pos}%`).join(',');
    const d = document.createElement('div');
    d.className = 'grad';
    d.style.background = `linear-gradient(90deg, ${stops})`;
    d.title = p.name;
    d.onclick = () => copy(p.stops.map(s=>s.hex).join(', '), p.name + ' copied');
    return d;
  }
  const bar = document.createElement('div');
  bar.className = 'bar';
  p.stops.forEach(s => {
    const seg = document.createElement('div');
    if ('from' in s) {
      seg.style.background = `linear-gradient(90deg, ${s.from}, ${s.to})`;
      seg.title = `${s.step}  ${s.from} to ${s.to}`;
      seg.onclick = () => copy(`${s.from}, ${s.to}`, `${s.from} ${s.to} copied`);
    } else {
      seg.style.background = s.hex;
      const label = ('pos' in s) ? s.pos + '%' : s.step;
      seg.title = `${label}  ${s.hex}`;
      seg.onclick = () => copy(s.hex, s.hex + ' copied');
    }
    bar.appendChild(seg);
  });
  return bar;
}

function card(p, kind){
  const el = document.createElement('article');
  el.className = 'card';
  const tags = [];
  if (p.tag) tags.push(p.tag);
  if (p.var) tags.push(p.var);
  if (p.hue !== undefined) tags.push('h ' + p.hue);
  if (p.shape) tags.push(`${p.shape} · ${p.cell} px · ${p.angle}°`);

  const h = document.createElement('header');
  h.innerHTML = `<h3>${p.name}</h3><span class="idx">${p.index}</span>`;
  el.appendChild(h);
  el.appendChild(ramp(p, kind));

  const hexes = document.createElement('div');
  hexes.className = 'hexes';
  p.stops.forEach(s => {
    if ('from' in s) {
      const sp = document.createElement('span');
      sp.textContent = `${s.step} ${s.from} → ${s.to}`;
      sp.onclick = () => copy(`${s.from}, ${s.to}`, `${s.step}: ${s.from} ${s.to}`);
      hexes.appendChild(sp);
    } else {
      const sp = document.createElement('span');
      sp.textContent = s.hex;
      sp.onclick = () => copy(s.hex, s.hex + ' copied');
      hexes.appendChild(sp);
    }
  });
  el.appendChild(hexes);

  const foot = document.createElement('footer');
  foot.className = 'cardfoot';
  const tw = document.createElement('div');
  tw.className = 'tags';
  tw.innerHTML = tags.map(t => `<span class="tag${t.startsWith('--') ? ' var' : ''}">${t}</span>`).join('');
  const btn = document.createElement('button');
  btn.className = 'copy';
  btn.textContent = 'copy all';
  btn.onclick = () => copy(p.stops.map(s => ('from' in s) ? `${s.from} ${s.to}` : s.hex).join(', '), p.name + ' copied');
  foot.append(tw, btn);
  el.appendChild(foot);
  return el;
}

function render(){
  root.innerHTML = '';
  DATA.sets.forEach(set => {
    if (active !== 'all' && active !== set.id) return;
    const sec = document.createElement('section');
    sec.className = 'set';
    sec.id = set.id;
    sec.innerHTML = `
      <div class="sethead"><h2>${set.title}</h2>
        <span class="pill">@${set.handle}</span>
        <span class="idx">${set.count} palettes</span></div>
      <p class="setnote">${set.note}</p>
      <p class="setmeta"><a href="${set.tweet}" target="_blank" rel="noopener">source post</a>
        &nbsp;&middot;&nbsp; ${set.series}.json</p>`;
    const grid = document.createElement('div');
    grid.className = 'grid';
    set.palettes.forEach(p => grid.appendChild(card(p, set.kind)));
    sec.appendChild(grid);
    root.appendChild(sec);
  });
}

['all', ...DATA.sets.map(s => s.id)].forEach((id, i) => {
  const b = document.createElement('button');
  b.textContent = id === 'all' ? 'All ' + DATA.sets.reduce((a,s)=>a+s.count,0)
                               : DATA.sets.find(s=>s.id===id).handle;
  b.setAttribute('aria-pressed', String(i === 0));
  b.onclick = () => { active = id;
    [...filters.children].forEach(c => c.setAttribute('aria-pressed', String(c === b)));
    render(); window.scrollTo({top: document.querySelector('nav').offsetTop - 8,
      behavior: 'smooth'}); };
  filters.appendChild(b);
});

render();
</script>
</html>
'''


def slugify(text):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or "palette"


def kind_of(palettes):
    stops = [s for pal in palettes for s in stops_of(pal)]
    if any("from" in s for s in stops):
        return "duotone"
    if any("pos" in s for s in stops):
        return "gradient"
    return "ramp"


def stops_of(pal):
    return pal.get("stops", [])


def colors_in(pal):
    n = 0
    for s in stops_of(pal):
        n += 2 if "from" in s else 1
    return n


def load_sets():
    sets = []
    for name in SET_FILES:
        path = HERE / name
        if not path.exists():
            continue
        sets.append(json.loads(path.read_text()))
    return sets


def css_var(series, pal, stop):
    prefix = CSS_PREFIX.get(series, series)
    base = "--%s-%s" % (prefix, pal.get("slug") or slugify(pal["name"]))
    if "from" in stop:
        return ["%s-%s-a" % (base, stop["step"]), "%s-%s-b" % (base, stop["step"])]
    if "pos" in stop:
        return ["%s-p%s" % (base, stop["pos"])]
    return ["%s-%s" % (base, stop["step"])]


def build_css(sets):
    out = ["/* Palettes copied from %d X posts, %s to %s." % (len(sets), FIRST_SAVED, LAST_SAVED),
           "   Generated from palettes.json - edit the JSON and regenerate, not this file. */",
           ":root {"]
    for st in sets:
        out.append("")
        out.append("  /* %s - @%s */" % (st["title"], st["handle"]))
        for pal in st["palettes"]:
            for stop in stops_of(pal):
                names = css_var(st["series"], pal, stop)
                values = [stop["from"], stop["to"]] if "from" in stop else [stop["hex"]]
                for name, value in zip(names, values):
                    out.append("  %s: %s;" % (name, value))
    out.append("}")
    return "\n".join(out) + "\n"


def build_html(doc, sets):
    total = sum(st["count"] for st in sets)
    colors = sum(colors_in(p) for st in sets for p in st["palettes"])
    sources = " &middot; ".join(
        '<a href="%s">%s</a>' % (st["tweet"], st["title"]) for st in sets)
    html = (TEMPLATE
            .replace("__DATA__", json.dumps(doc, separators=(",", ":")))
            .replace("__SOURCES__", sources)
            .replace("__COUNT__", str(total))
            .replace("__COLORS__", str(colors))
            .replace("__SETS__", str(len(sets))))
    return html


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=None, help="build date stamped into palettes.json")
    args = ap.parse_args()
    sets = load_sets()
    for st in sets:
        st["count"] = len(st["palettes"])
        st["kind"] = kind_of(st["palettes"])
    doc = {
        "generated": args.date or datetime.date.today().isoformat(),
        "source": "X posts, saved %s to %s" % (FIRST_SAVED, LAST_SAVED),
        "sets": sets,
    }
    (HERE / "palettes.json").write_text(json.dumps(doc, indent=2) + "\n")
    (HERE / "palettes.css").write_text(build_css(sets))
    (HERE / "index.html").write_text(build_html(doc, sets))
    total = sum(st["count"] for st in sets)
    colors = sum(colors_in(p) for st in sets for p in st["palettes"])
    print("sets %d | palettes %d | colours %d" % (len(sets), total, colors))


if __name__ == "__main__":
    main()
