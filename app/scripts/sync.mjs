#!/usr/bin/env node
// Discovers projects inside the categorized design-labs folders and updates src/data/projects.json.
//  - Existing entries keep their metadata (title, status, tags…); only `files` is refreshed.
//  - New project folders and image/code stems become new drafts.
//  - Source files are mirrored into public/repo/ so the app can fetch and preview them.
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join, extname, basename, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, '..');
const repoRoot = join(appDir, '..');
const seedPath = join(appDir, 'src/data/projects.json');
const outDir = join(appDir, 'public/repo');

const SKIP_DIRS = new Set(['node_modules', 'dist', '__pycache__']);
const KIND = {
  '.png': 'image', '.jpg': 'image', '.jpeg': 'image', '.webp': 'image', '.gif': 'image', '.svg': 'image',
  '.md': 'md', '.html': 'html', '.yaml': 'yaml', '.yml': 'yaml', '.py': 'py',
  '.json': 'text', '.txt': 'text', '.css': 'text', '.scss': 'text', '.js': 'text', '.mjs': 'text', '.cjs': 'text',
  '.ts': 'text', '.tsx': 'text', '.jsx': 'text', '.toml': 'text',
};
const CATEGORY_DIRS = {
  'interface-systems': 'interface',
  'color-studies': 'color',
  'motion-interaction': 'motion',
  'generative-visuals': 'generative',
  'interactive-worlds': 'worlds',
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const titleCase = (s) => s.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (name.startsWith('.') || SKIP_DIRS.has(name)) continue;
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walk(full));
    else if (KIND[extname(name).toLowerCase()]) out.push(full);
  }
  return out;
}

function directFiles(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && KIND[extname(entry.name).toLowerCase()])
    .map((entry) => join(dir, entry.name));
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

function pageInfo(full) {
  const text = readFileSync(full, 'utf8');
  const title = text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim() ?? '';
  const tag = text.match(/<meta\b[^>]*name=["']description["'][^>]*>/i)?.[0] ?? '';
  const description = tag.match(/content=(["'])(.*?)\1/i)?.[2]?.replace(/&amp;/g, '&').trim() ?? '';
  return { title, description };
}

function readmeInfo(full) {
  const text = readFileSync(full, 'utf8');
  const title = text.match(/^#\s+(.+)$/m)?.[1]?.replace(/[`*_]/g, '').trim() ?? '';
  const description = text.split(/\n\s*\n/).map((part) => part.trim())
    .find((part) => part && !/^(?:#|>|[-*]|\d+\.|```)/.test(part))?.replace(/[`*_]/g, '').replace(/\s+/g, ' ') ?? '';
  return { title, description };
}

function projectInfo(files, fallbackTitle, note = '') {
  const page = files.find((full) => /(?:^|\/)index\.html?$/i.test(full)) ?? files.find((full) => extname(full).toLowerCase() === '.html');
  if (page) {
    const info = pageInfo(page);
    if (info.title || info.description || note) return { title: info.title || fallbackTitle, description: note || info.description };
  }
  const readme = files.find((full) => /^readme\.md$/i.test(basename(full)));
  if (readme) {
    const info = readmeInfo(readme);
    if (info.title || info.description || note) return { title: info.title || fallbackTitle, description: note || info.description };
  }
  const py = files.find((full) => extname(full).toLowerCase() === '.py');
  return { title: fallbackTitle, description: note || (py ? docstring(py) : '') };
}

// ---- discover ---------------------------------------------------------
const readme = readFileSync(join(repoRoot, 'README.md'), 'utf8');
const notes = new Map(
  [...readme.matchAll(/^[-*]\s+`([^`]+)`\s*(?:—|–|-)\s+(.+)$/gm)]
    .map((match) => [match[1].replace(/\/+$/, ''), match[2].replace(/[`*_]/g, '').trim()]),
);
const found = []; // { id, folder, category, files: [...], desc }
for (const [categoryDir, category] of Object.entries(CATEGORY_DIRS)) {
  const categoryPath = join(repoRoot, categoryDir);
  if (!existsSync(categoryPath)) continue;
  for (const entry of readdirSync(categoryPath, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
    const collectionPath = join(categoryPath, entry.name);
    const roots = directFiles(collectionPath).length
      ? [collectionPath]
      : readdirSync(collectionPath, { withFileTypes: true })
        .filter((child) => child.isDirectory() && !child.name.startsWith('.') && !SKIP_DIRS.has(child.name))
        .map((child) => join(collectionPath, child.name))
        .filter((projectPath) => directFiles(projectPath).length > 0);

    for (const projectPath of roots) {
      const name = basename(projectPath);
      const files = walk(projectPath);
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
          const info = projectInfo(list, titleCase(basename(stem)));
          found.push({
            id: slug(basename(stem)), folder: name, stem: basename(stem),
            title: info.title || titleCase(basename(stem)), files: list.sort().map(describeFile),
            desc: info.description || (py ? docstring(py) : ''), category,
          });
        }
      } else {
        const info = projectInfo(files, titleCase(name), notes.get(name) ?? '');
        found.push({
          id: slug(name), folder: name, title: info.title || titleCase(name),
          files: files.sort().map(describeFile), desc: info.description, category,
        });
      }
    }
  }
}

// ---- merge into the seed ----------------------------------------------
const existing = existsSync(seedPath) ? JSON.parse(readFileSync(seedPath, 'utf8')) : [];
const byId = new Map(existing.map((p) => [p.id, p]));
let order = existing.reduce((m, p) => Math.max(m, p.order ?? 0), 0);
const added = [];

const merged = found.map((f) => {
  const old = byId.get(f.id);
  const images = f.files.filter((x) => x.kind === 'image');
  const cover = images.some((x) => x.path === old?.cover) ? old.cover : images[0]?.path ?? null;
  if (old) return { ...old, category: old.category ?? f.category, folder: f.folder, cover, files: f.files };
  added.push(f.id);
  return {
    id: f.id, folder: f.folder, title: f.title, description: f.desc,
    category: f.category, status: 'draft', tags: [], featured: false, order: ++order, cover, files: f.files,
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
