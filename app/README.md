# design-labs Studio + Showcase

A local-first app for browsing, organizing, commenting on and editing the projects in this repo.

- **Studio** (`#/studio`) — dark "Onyx Lab" workspace: a category → folder → project library,
  Board / Gallery / Table views, drag cards between Draft · In review · Shipped, inspector,
  pinned comments on images, file editor with live preview, compare, command palette (`⌘K`),
  and new project (`N`).
- **Showcase** (`#/`) — light "Specimen Press" editorial viewer: featured plates, category collections,
  folder index, and marginalia.
  Toggle **Curate** to reveal drafts and leave notes in the margin.
- Projects are filed into **Interface Systems**, **Color Studies**, **Motion & Interaction**,
  **Generative Visuals**, **Interactive Worlds**, or **Other Experiments**. Categories power the
  showcase collections and can be changed in the Studio inspector.

## Run it

```bash
cd app
npm install
npm run dev        # syncs the repo into the manifest, then starts Vite
npm run build      # sync + typecheck + production build into app/dist
npm test           # unit tests
```

## How content works

`npm run sync` (`scripts/sync.mjs`) scans project folders under the category directories
(`interface-systems/`, `color-studies/`, `motion-interaction/`, `generative-visuals/`,
`interactive-worlds/`) and updates `src/data/projects.json`:

- new projects are added as **Draft**; existing ones keep their title, tags, status and order
- category is derived from the enclosing category directory; project files and cover images are
  refreshed
- available HTML/README titles and descriptions are picked up for new projects from disk
- the files are mirrored to `public/repo/` (git-ignored) so the browser can display them

Your edits, comments, pins, status changes and new projects are stored in the browser
(`localStorage`, key `design-labs:v1`) as an overlay on top of that manifest. Use
**⋯ → Export** in the Studio to download them as JSON and **Import** to restore or move
them to another browser.

## Deploying

`.github/workflows/pages.yml` builds `app/` and publishes it to GitHub Pages. The app uses hash
routing and relative asset paths, so it works under any sub-path.

Hosts that only serve web file types (like a sandboxed preview) can't serve `.py`/`.yaml`. Build with
`VITE_TXT_SUFFIX=1` and rename those files in `dist/repo` to `<name>.txt` — the app then requests the
suffixed URLs.

## Not included (yet)

- Writing edits and comments back to the repo as commits
- Uploading new images into a project
