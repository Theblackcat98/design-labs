#!/usr/bin/env node
// home.mjs — indexes this folder for the showcase page (index.html).
//
//   node home.mjs            serve the repo with a live index → http://localhost:4173
//                            (listens on every interface, so other devices on the LAN can open it too)
//   node home.mjs build      write catalog.js (for file:// or any static host)
//   node home.mjs --port N
//
// No dependencies. Everything in the folder is picked up automatically:
//   - each top-level folder is a lab; each file inside it is a piece
//   - files sitting in the repo root are listed as loose
//   - hidden entries, node_modules/ and __pycache__/ are skipped
//   - titles and descriptions are read from the files themselves
//   - a README.md line like  `- `some-folder/` — note`  describes a lab, or
//     overrides the description of the file it names

import { createReadStream } from "node:fs";
import { open, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CATALOG = "catalog.js";
const SELF = new Set(["index.html", CATALOG, "home.mjs", "favicon.svg"]);
const SKIP_DIRS = new Set(["node_modules", "__pycache__", "assets"]);

const KIND_BY_EXT = {
  html: "page", htm: "page",
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", avif: "image", svg: "image",
  md: "doc", markdown: "doc", txt: "doc", pdf: "doc",
  mp4: "video", webm: "video", mov: "video", m4v: "video",
};
const MEDIA = new Set(["zip", "gz", "tar", "woff", "woff2", "ttf", "otf", "mp3", "wav", "ogg", "m4a", "wasm", "bin", "exe"]);
const STANDALONE = new Set(["page", "image", "video", "doc", "theme"]);
const KIND_LABEL = { page: "Page", image: "Image", video: "Video", theme: "Theme", doc: "Document", code: "Code", file: "File" };
const LANGUAGE = {
  html: "HTML", htm: "HTML", svg: "SVG", md: "Markdown", markdown: "Markdown", txt: "Text", pdf: "PDF",
  png: "PNG", jpg: "JPEG", jpeg: "JPEG", gif: "GIF", webp: "WebP", avif: "AVIF", mp4: "MP4", webm: "WebM", mov: "MOV", m4v: "M4V",
  yaml: "YAML", yml: "YAML", json: "JSON", py: "Python", js: "JavaScript", mjs: "JavaScript", cjs: "JavaScript",
  ts: "TypeScript", tsx: "TSX", jsx: "JSX", css: "CSS", scss: "SCSS", sh: "Shell", toml: "TOML", sql: "SQL",
};

/* ---------- text helpers ---------- */

const squash = (s) => s
  .replace(/<[^>]+>/g, " ")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&nbsp;/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const firstSentence = (s) => {
  s = squash(s ?? "");
  if (!s) return "";
  const end = s.search(/[.!?](?=\s|$)/);
  return (end === -1 ? s : s.slice(0, end + 1)).slice(0, 200);
};

const clean = (s) => squash(s).replace(/\*\*|\*|`/g, "");

const humanize = (stem) => stem
  .replace(/[_]+/g, " ").replace(/[-.]+/g, " ").replace(/\s+/g, " ").trim()
  .replace(/^[a-z]/, (c) => c.toUpperCase());

const attr = (tag, name) => tag?.match(new RegExp(`${name}=["']([^"']*)["']`))?.[1] ?? "";

const head = (text) => text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 18).map((l) => l.trimEnd().slice(0, 120));

const firstParagraph = (md) => firstSentence(
  md.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !/^[#>\-\*\d|`]/.test(p)) ?? "",
);

async function readText(file) {
  return readFile(file, "utf8");
}

/* ---------- file inspection ---------- */

async function imageSize(file, ext) {
  const fh = await open(file, "r");
  const buf = Buffer.alloc(131072);
  const { bytesRead } = await fh.read(buf, 0, buf.length, 0);
  await fh.close();
  const b = buf.subarray(0, bytesRead);
  if (["png", "gif", "webp"].includes(ext) || ["jpg", "jpeg"].includes(ext)) {
    if (ext === "png" && b.length > 24) return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (ext === "gif" && b.length > 10) return [b.readUInt16LE(6), b.readUInt16LE(8)];
    if (ext === "webp" && b.length > 30 && b.toString("ascii", 12, 16) === "VP8X") {
      return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    }
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

function readYaml(text) {
  const out = { colors: {} };
  let section = "";
  for (const line of text.split(/\r?\n/)) {
    const top = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (top) {
      section = top[1];
      if (section !== "colors") out[section] = top[2].replace(/^["']|["']$/g, "").replace(/\s+#.*$/, "").trim();
      continue;
    }
    if (section === "colors") {
      const kv = line.match(/^ {2}([A-Za-z_][\w-]*):\s*["']?(#[0-9a-fA-F]{3,8})["']?\s*(?:#.*)?$/i);
      if (kv) out.colors[kv[1]] = kv[2];
    }
  }
  return out;
}

function themeColors(c) {
  // each role → the first token present, as { v: hex, k: token name }
  const role = (keys, fallback) => {
    const k = keys.find((key) => c[key]);
    return { v: k ? c[k] : fallback, k: k ?? keys[0] };
  };
  const bg = role(["background", "voice_status_bg", "completion_menu_meta_bg", "status_bar_bg"], "#17181a");
  const text = role(["ui_text", "banner_title", "prompt", "banner_text"], "#f2f3f4");
  const ordered = ["background", "status_bar_bg", "voice_status_bg", "ui_text", "banner_title", "prompt", "ui_accent",
    "banner_accent", "ui_label", "ui_ok", "ui_warn", "ui_error", "banner_border", "ui_border", "selection_bg",
    "response_border", "input_rule", ...Object.keys(c)];
  const seen = new Set();
  const swatches = [];
  for (const k of ordered) {
    if (c[k] && !seen.has(c[k].toLowerCase())) { seen.add(c[k].toLowerCase()); swatches.push(c[k]); }
    if (swatches.length === 10) break;
  }
  return {
    bg,
    panel: role(["status_bar_bg", "voice_status_bg", "selection_bg"], bg.v),
    text,
    muted: role(["ui_label", "banner_dim", "banner_text", "ui_thinking"], "#a5a8ad"),
    accent: role(["ui_accent", "banner_accent", "response_border", "ui_primary"], "#3d9aff"),
    line: role(["ui_border", "session_border", "banner_border", "input_rule"], "#3a3c40"),
    prompt: role(["prompt"], text.v),
    ok: role(["ui_ok", "status_bar_good"], "#3cbb72"),
    warn: role(["ui_warn", "status_bar_warn"], "#f68f3c"),
    error: role(["ui_error", "status_bar_critical", "status_bar_bad"], "#ee5c61"),
    swatches,
  };
}

const pyDocstring = (src) => src
  .match(/^(?:\s*#.*\n)*\s*(?:from\s+__future__\s+import[^\n]*\n\s*)?(?:"""|''')\s*([\s\S]*?)(?:"""|''')/)?.[1]
  ?? src.match(/^(?:#![^\n]*\n)?((?:\s*#[^\n]*\n)+)/)?.[1].replace(/#\s?/g, "")
  ?? "";

async function inspect(rel) {
  const full = path.join(ROOT, rel);
  const ext = path.posix.extname(rel).slice(1).toLowerCase();
  const stem = path.posix.basename(rel, path.posix.extname(rel));
  const { size, mtimeMs } = await stat(full);
  const info = { ext, bytes: size, mtime: mtimeMs, kind: KIND_BY_EXT[ext] ?? "code", title: "", description: "", label: LANGUAGE[ext] ?? (ext ? ext.toUpperCase() : "File") };

  const binary = (info.kind === "image" && ext !== "svg") || info.kind === "video" || MEDIA.has(ext) || size > 4 * 1024 * 1024;
  if (binary) {
    if (info.kind === "image") [info.width, info.height] = (await imageSize(full, ext)) ?? [];
    else if (info.kind !== "video") info.kind = "file";
    info.title = humanize(stem);
    return info;
  }

  const text = await readText(full);
  info.lines = text.split(/\r?\n/).length;
  if (info.kind === "code" && !ext.match(/^(js|mjs|cjs|ts|tsx|jsx|css|scss|sh|json|toml|yaml|yml|py|sql|txt|ini|cfg|bat|ps1|go|rs|c|h|cpp|java|rb|php|xml|csv)$/)) {
    if (text.includes("\0") || (text.match(/\uFFFD/g)?.length ?? 0) > 4) { info.kind = "file"; return info; }
  }

  if (info.kind === "page") {
    info.title = squash(text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
    const tag = text.match(/<meta\s[^>]*>/gi)?.find((t) => /name=["']description["']/i.test(t));
    info.description = firstSentence(attr(tag, "content"));
  } else if (ext === "svg") {
    info.title = squash(text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
    info.description = firstSentence(text.match(/<desc[^>]*>([\s\S]*?)<\/desc>/i)?.[1] ?? "");
    const box = text.match(/viewBox=["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)/i);
    if (box) [info.width, info.height] = [Math.round(box[1]), Math.round(box[2])];
  } else if (ext === "md" || ext === "markdown") {
    info.title = clean(text.match(/^#\s+(.+)$/m)?.[1] ?? "");
    info.toc = [...text.matchAll(/^##\s+(.+)$/gm)].slice(0, 8).map((m) => clean(m[1]));
    info.description = firstParagraph(text.split(/^##\s/m)[0].replace(/^#\s.+$/m, ""));
  } else if (ext === "yaml" || ext === "yml") {
    const y = readYaml(text);
    info.description = firstSentence(y.description);
    const n = Object.keys(y.colors).length;
    if (n >= 3) {
      info.kind = "theme";
      info.title = y.name || stem;
      info.colors = themeColors(y.colors);
      info.colorCount = n;
    } else {
      info.snippet = head(text);
    }
  } else if (ext === "py") {
    info.description = firstSentence(pyDocstring(text));
    info.snippet = head(text);
  } else {
    info.snippet = head(text);
  }

  if (!info.title) info.title = humanize(stem);
  return info;
}

/* ---------- catalog ---------- */

function groupPieces(rels, infos, notes, recentFirst = false) {
  const dir = (rel) => path.posix.dirname(rel);
  const stemKey = (rel) => `${dir(rel)}/${path.posix.basename(rel, path.posix.extname(rel))}`.toLowerCase();
  const leads = rels.filter((rel) => STANDALONE.has(infos.get(rel).kind));
  const extra = rels.filter((rel) => !STANDALONE.has(infos.get(rel).kind));
  const leadByStem = new Map(leads.map((rel) => [stemKey(rel), rel]));
  const sources = new Map(leads.map((rel) => [rel, []]));
  const lone = [];

  for (const rel of extra) {
    const lead = leadByStem.get(stemKey(rel));
    if (lead) sources.get(lead).push(rel); else lone.push(rel);
  }

  const piece = (rel) => {
    const info = infos.get(rel);
    const attached = sources.get(rel) ?? [];
    const files = [rel, ...attached];
    return {
      id: rel,
      kind: info.kind,
      updated: new Date(Math.max(...files.map((f) => infos.get(f).mtime))).toISOString(),
      label: KIND_LABEL[info.kind],
      title: info.title,
      description: [notes.get(rel), info.description, ...attached.map((f) => infos.get(f).description)]
        .find((text) => typeof text === "string" && text.trim()) ?? "",
      href: rel,
      meta: {
        label: info.label,
        bytes: files.reduce((n, f) => n + infos.get(f).bytes, 0),
        lines: info.lines,
        width: info.width,
        height: info.height,
        colors: info.colorCount,
      },
      ...(info.toc?.length ? { toc: info.toc } : {}),
      ...(info.snippet ? { snippet: info.snippet } : {}),
      ...(info.colors ? { colors: info.colors } : {}),
      sources: attached.map((f) => ({ path: f, name: path.posix.basename(f) })),
    };
  };

  const pieces = [...leads.map(piece), ...lone.map(piece)];
  return recentFirst
    ? pieces.sort((a, b) => b.updated.localeCompare(a.updated))
    : pieces.sort((a, b) => (a.href.endsWith("/index.html") ? -1 : 0) - (b.href.endsWith("/index.html") ? -1 : 0)
      || a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));
}

async function scan(mode) {
  const files = await walk(ROOT);
  const readme = await readText(path.join(ROOT, "README.md")).catch(() => "");
  const notes = new Map(
    [...readme.matchAll(/^[-*]\s+`([^`]+)`\s*(?:—|–|-)\s+(.+)$/gm)]
      .map((m) => [m[1].replace(/\/+$/, ""), clean(m[2])]),
  );

  const byLab = new Map();
  const loose = [];
  for (const rel of files) {
    const cut = rel.indexOf("/");
    if (cut === -1) loose.push(rel);
    else if (byLab.has(rel.slice(0, cut))) byLab.get(rel.slice(0, cut)).push(rel);
    else byLab.set(rel.slice(0, cut), [rel]);
  }

  const infos = new Map();
  for (const rel of files) infos.set(rel, await inspect(rel));
  const count = (pieces) => pieces.reduce((acc, p) => ({ ...acc, [p.kind]: (acc[p.kind] ?? 0) + 1 }), {});
  const summarize = (n, kinds) => `${n} ${n === 1 ? "piece" : "pieces"}: ${
    Object.entries(kinds).map(([k, v]) => `${v} ${KIND_LABEL[k].toLowerCase()}${v === 1 ? "" : "s"}`).join(", ")}`;

  const readmeOrder = [...notes.keys()];
  const labs = [...byLab.keys()]
    .sort((a, b) => {
      const rank = (name) => { const i = readmeOrder.indexOf(name); return i === -1 ? 1000 : i; };
      return rank(a) - rank(b) || a.localeCompare(b);
    })
    .map((name) => {
      const rels = byLab.get(name);
      const pieces = groupPieces(rels, infos, notes);
      const entry = rels.find((rel) => /^index\.html?$/i.test(rel));
      const readmeRel = rels.find((rel) => /^readme\.md$/i.test(rel));
      const kinds = count(pieces);
      const described = notes.get(name) ?? (readmeRel ? infos.get(readmeRel).description : "");
      return {
        name,
        description: described || summarize(pieces.length, kinds),
        ...(entry ? { entry } : {}),
        count: pieces.length,
        updated: pieces.map((p) => p.updated).sort().at(-1),
        kinds,
        pieces,
      };
    });

  const loosePieces = groupPieces(loose, infos, notes, true);
  const everything = [...labs.flatMap((l) => l.pieces), ...loosePieces];
  const kinds = count(everything);

  return {
    generated: new Date().toISOString(),
    mode,
    name: clean(readme.match(/^#\s+(.+)$/m)?.[1] ?? "") || path.basename(ROOT),
    description: firstParagraph(readme.replace(/^#\s.+$/m, "")),
    counts: { labs: labs.length, loose: loosePieces.length, pieces: everything.length, ...kinds },
    labs,
    loose: loosePieces,
  };
}

async function walk(dir, base = "") {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...await walk(path.join(dir, entry.name), rel));
    else if (!SELF.has(rel) && !(base === "" && /^(readme|license)(\.|$)/i.test(entry.name))) out.push(rel);
  }
  return out.sort();
}

/* ---------- output ---------- */

const toJs = (catalog) => `// Generated by home.mjs — run \`node home.mjs build\` to refresh. Do not edit.\nwindow.DESIGN_LABS = ${JSON.stringify(catalog, null, 1)};\n`;

const MIME = {
  ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".avif": "image/avif", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", ".yaml": "text/plain; charset=utf-8", ".yml": "text/plain; charset=utf-8",
  ".py": "text/plain; charset=utf-8", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg", ".pdf": "application/pdf",
};

function serve(port) {
  const server = createServer(async (req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const send = (status, body, type, headers = {}) => {
      res.writeHead(status, { "content-type": type, "cache-control": "no-store", ...headers });
      res.end(req.method === "HEAD" ? undefined : body);
    };
    if (pathname === `/${CATALOG}`) return send(200, toJs(await scan("live")), MIME[".js"]);
    if (pathname.split("/").some((seg) => seg.startsWith("."))) return send(404, "Not found", "text/plain");

    let file = path.resolve(ROOT, `.${pathname}`);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(403, "Forbidden", "text/plain");
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
      const { size } = await stat(file);
      res.writeHead(200, { "content-type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream", "content-length": size, "cache-control": "no-cache" });
      if (req.method === "HEAD") return res.end();
      createReadStream(file).on("error", () => res.destroy()).pipe(res);
    } catch {
      send(404, "Not found", "text/plain");
    }
  });
  server.on("error", (err) => { console.error(err.code === "EADDRINUSE" ? `Port ${port} is busy — try: node home.mjs --port ${port + 1}` : err.message); process.exit(1); });
  // no host given → all interfaces, so phones and other machines on the network can open it
  server.listen(port, () => {
    const lan = Object.values(networkInterfaces()).flat().filter((i) => i?.family === "IPv4" && !i.internal).map((i) => i.address);
    console.log(`design-labs home — live index (Ctrl+C to stop)`);
    console.log(`  this device   http://localhost:${port}`);
    for (const ip of lan) console.log(`  on your LAN   http://${ip}:${port}`);
  });
}

const args = process.argv.slice(2);
if (args.includes("build")) {
  const catalog = await scan("built");
  await writeFile(path.join(ROOT, CATALOG), toJs(catalog));
  console.log(`${CATALOG}: ${catalog.counts.labs} labs, ${catalog.counts.loose} loose, ${catalog.counts.pieces} pieces`);
} else {
  const port = Number(args[args.indexOf("--port") + 1]) || 4173;
  serve(port);
}
