#!/usr/bin/env node
// Discovers projects in the repo's top-level folders and keeps src/data/projects.json in step.
//  - Existing entries keep their metadata (title, status, tags…); only `files` is refreshed.
//  - New folders / stems become new draft projects.
//  - Source files are mirrored into public/repo/ so the app can fetch and preview them.
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join, extname, basename, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, '..');
const repoRoot = join(appDir, '..');
const seedPath = join(appDir, 'src/data/projects.json');
const outDir = join(appDir, 'public/repo');

const SKIP_DIRS = new Set(['app', 'node_modules', 'dist', '__pycache__']);
const KIND = {
  '.png': 'image', '.jpg': 'image', '.jpeg': 'image', '.webp': 'image', '.gif': 'image', '.svg': 'image',
  '.md': 'md', '.html': 'html', '.yaml': 'yaml', '.yml': 'yaml', '.py': 'py',
  '.json': 'text', '.txt': 'text', '.css': 'text', '.js': 'text', '.ts': 'text', '.toml': 'text',
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const titleCase = (s) => s.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function walk(dir, depth = 0) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) { if (depth < 3) out.push(...walk(full, depth + 1)); }
    else if (KIND[extname(name).toLowerCase()]) out.push(full);
  }
  return out;
}

function pngSize(file) {
  const b = readFileSync(file);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  return {};
}

function describeFile(full) {
  const rel = relative(repoRoot, full).split(sep).join('/');
  const ext = extname(full).toLowerCase();
  const kind = KIND[ext];
  const entry = { path: rel, kind, bytes: statSync(full).size };
  if (ext === '.png') Object.assign(entry, pngSize(full));
  return entry;
}

function docstring(full) {
  const m = readFileSync(full, 'utf8').match(/^\s*(?:#!.*\n)?\s*"""([\s\S]*?)"""/);
  if (!m) return '';
  return m[1].trim().split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim();
}

// ---- discover ---------------------------------------------------------
const found = []; // { id, folder, stem?, files: [...], desc }
for (const name of readdirSync(repoRoot)) {
  if (name.startsWith('.') || SKIP_DIRS.has(name)) continue;
  const dir = join(repoRoot, name);
  if (!statSync(dir).isDirectory()) continue;
  const files = walk(dir);
  if (!files.length) continue;

  const stems = new Map();
  for (const f of files) {
    const stem = join(dirname(f), basename(f, extname(f)));
    (stems.get(stem) ?? stems.set(stem, []).get(stem)).push(f);
  }
  const hasImage = (list) => list.some((f) => KIND[extname(f).toLowerCase()] === 'image');
  const hasOther = (list) => list.some((f) => KIND[extname(f).toLowerCase()] !== 'image');
  const perStem = stems.size > 1 && [...stems.values()].every(hasImage) && [...stems.values()].some(hasOther);

  if (perStem) {
    for (const [stem, list] of stems) {
      const py = list.find((f) => extname(f) === '.py');
      found.push({
        id: slug(basename(stem)), folder: name, stem: basename(stem),
        files: list.sort().map(describeFile), desc: py ? docstring(py) : '',
      });
    }
  } else {
    found.push({ id: slug(name), folder: name, files: files.sort().map(describeFile), desc: '' });
  }
}

// ---- merge into the seed ----------------------------------------------
const existing = existsSync(seedPath) ? JSON.parse(readFileSync(seedPath, 'utf8')) : [];
const byId = new Map(existing.map((p) => [p.id, p]));
let order = existing.reduce((m, p) => Math.max(m, p.order ?? 0), 0);
const added = [];

const merged = found.map((f) => {
  const old = byId.get(f.id);
  const cover = old?.cover ?? f.files.find((x) => x.kind === 'image')?.path ?? null;
  if (old) return { ...old, folder: f.folder, cover, files: f.files };
  added.push(f.id);
  return {
    id: f.id, folder: f.folder, title: titleCase(f.stem ?? f.folder), description: f.desc,
    status: 'draft', tags: [], featured: false, order: ++order, cover, files: f.files,
  };
}).sort((a, b) => a.order - b.order);

mkdirSync(dirname(seedPath), { recursive: true });
writeFileSync(seedPath, JSON.stringify(merged, null, 2) + '\n');

// ---- mirror sources for the app to fetch -------------------------------
rmSync(outDir, { recursive: true, force: true });
for (const f of found.flatMap((p) => p.files)) {
  const dest = join(outDir, f.path);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(join(repoRoot, f.path), dest);
}

const gone = existing.filter((p) => !found.some((f) => f.id === p.id)).map((p) => p.id);
console.log(`sync: ${merged.length} projects, ${found.flatMap((p) => p.files).length} files` +
  (added.length ? `, new: ${added.join(', ')}` : '') + (gone.length ? `, removed: ${gone.join(', ')}` : ''));
