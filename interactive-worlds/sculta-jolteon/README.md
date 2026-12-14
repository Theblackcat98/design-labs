# Design Labs — Sculta × Jolteon render test

A new design-lab folder. Models a small terracotta ceramic mug with
[Sculta](https://wrong.systems/sculta/) (3D CAD) and renders it with
[Jolteon](https://wrong.systems/jolteon/) (OpenPBR path tracer), checked by
Jolteon's 9-invariant `--strict` render oracle.

![Rendered mug](render/mug.png)

## What wrong.systems offers (checked 11 Dec 2026)

Source: <https://wrong.systems/> — "We make OSS tools and experiences for
creatives, gamedevs and agents." The **3D Stack**: six headless, pure-Rust,
~1 MB, zero-GPU engines, each with a compact pipe DSL, CLI + MCP server, and
`--strict` verification; GitHub org `wrong-nebula`.

- **Sculta** (`wrong-nebula/sculta`, npm `sculta-3d`, v0.4.6, GPL-3.0-or-later;
  formerly Forma) — *Model.* 3D B-rep + polyhedral CAD in 2.3 MB. Watertight
  CSG booleans, analytic B-rep STEP AP214, bevels, lofts, threads, shells,
  `subsurf`, `smooth`, semantic edge/face selectors (no fragile indices),
  materials, DAG provenance lint. **Sculta-Pipe** DSL:
  `name = expr | op`, e.g. `box(4,2,0.4) | bevel(vertical, 0.3) | shell(0.15)`.
  Zero-GPU 4-view studio PNG renders (~2.8 ms), dimensioned SVG blueprints,
  exports `.glb/.step/.3mf/.stl/.obj/.svg/.blend`, 4-view `.png`.
  CLI: `npx -y sculta-3d eval --strict --scene --out scene.glb --render preview.png scene.sculta`.
  `WT=ok NM=0` = watertight, no non-manifold edges; strict mode auto-rolls
  back. Claimed ~50× faster than headless Blender, ~3.5× fewer tokens,
  ~955 MB smaller install.
- **Jolteon** (`wrong-nebula/jolteon`, v0.1.0, MIT) — *Render.* 1.0 MB
  OpenPBR v1.1.2 path tracer. Engines `realtime` / `fast` / `pt`, AgX (and
  ACES/PBR-Neutral/…) tone maps, `atrous` denoising, embedded 7 KB MetalRR
  neural reconstructor (GPU builds), 2-level BLAS/TLAS, programmable surfaces
  (CPU/Metal), 12-band spectral glass, physical DoF. Backends: deterministic
  CPU everywhere; **Vulkan 1.2 ray-query** on Linux/Windows + Metal 3 on macOS
  with `--features gpu`. Loads `.glb/.obj/.stl/.usda/.blend`. **Jolteon-Pipe**
  DSL: `import(...)`, `studio_cyclorama`, `env("studio_3point")`,
  `area_light(...) | aim(...)`, `sun_light`, `point_light`, `mat(...)`,
  `camera(...) | frame(hero, fill=, az=, el=)`, `render(engine="pt", spp=...,
  res=..., tone="agx", strict=true)`. Coordinates Z-up, meters.
  CLI: `jolteon eval scene.jolt --backend cpu|gpu --strict --out render.png`;
  `jolteon render asset.glb --mode pt --spp 32 ...`; `--sheet 4view|turn6`;
  `--exr` Cryptomatte; contact sheets; `jolteon-mcp` (4 tools, ~509 tokens).
  **Strict oracle (~95 tokens):** `clear`, `clip`, `hero_vis`, `Y_p50`/photo
  stats, `black`, `blown`, `conv` (noise_p95), `nan`, framing/silhouette;
  `strict=PASS` required. Fix `black`→raise `ev`, `blown`→lower light `ev`,
  `clip`→pull camera back, `hero_vis`→adjust `az`/`el`, `conv`→raise `spp`.
- **Pipeline:** Sculta model → `.glb` → Jolteon light/shoot. Also sibling
  conditioning (Hullyeah), rigging (BoneDry), worlds (Rootcause), 2D CAD
  (Clipen), unified **Goal Planner** MCP (`achieve`), remote `/mcp`, agent
  docs `SKILL.md`, `llms.txt`, `stack.json`, live in-browser WASM kernels.

## What was built here

### Model — `models/`

`models/mug.sculta` (Sculta-Pipe source):

```sculta
_body   = cyl(0.5, 1.0, segs=32, z0=0) | shell(0.08, open_top=true)
_handle = arc_tube(center=(0.48, 0, 0.5), rx=0.26, rz=0.28, start=-85, end=85, r=0.065)

mug = _body | add(_handle)
  | scale(0.15, 0.15, 0.15)
  | mat("terracotta", color=(0.72, 0.36, 0.24), metallic=0.0, roughness=0.72)
```

A ~15 cm tall, ~15 cm body-diameter open-top ceramic mug (~20 cm wide with
the handle), terracotta (color `(0.72, 0.36, 0.24)`, roughness 0.72, metallic
0), arc handle overlapped into the wall. Sculta verified `WT=ok NM=0`
(watertight, no non-manifold edges), `V=339 F=678`, bbox ≈ `0.20 × 0.15 ×
0.15 m`, volume ≈ `9.6e-4 m³`, genus 1.

- `models/mug.glb` — watertight PBR mesh
- `models/mug_4view.png` — Sculta zero-GPU 4-view studio render

### Render — `render/`

`render/mug.jolt` (Jolteon-Pipe source): studio cyclorama (dark room sweep),
mug `place(z=0) | hero(true)`, `studio_3point` env + warm `key` + cool `rim`
area lights, `camera(fov=40) | frame(mug, fill=0.72, az=32, el=22)`,
`render(engine="pt", res=(1024,1024), spp=512, tone="agx", denoise="atrous",
bloom=0.03, strict=true)`.

- `render/mug.png` — **1024 × 1024 path-traced render, `strict=PASS`**
- `render/mug_strict.txt` — captured strict-oracle output

Oracle result (CPU backend, `pt`, 512 spp, ~40 s):

```
OK [cpu:pt 512spp] 1024x1024 hash=279cea13f43712a4 strict=PASS
cam: pos=(0.31,-0.46,0.29) fov=40 clear=0.29m clip=0 nan=0
photo: Y_p05=0.40 p50=0.48 p95=0.58 black=0.0% blown=0.0% noise_p95=0.060 (45.1% conv)
objs(2): stage vis=100% ; mug fill=44x45% vis=88% dom=#ad5f41
lights(3): key=42% rim=34% env=24%
```

Calibration history: 32 spp → `noise_p95=0.244 FAIL`; 128 spp → `0.120 FAIL`;
512 spp → `0.060 PASS`. No black/blown/clip/camera/nan failures at any stage.

## Reproduce

```bash
# 1. Model (Sculta via npm, no install; or `cargo build --release` in wrong-nebula/sculta)
npx -y sculta-3d eval --strict --scene \
  --out models/mug.glb --render models/mug_4view.png models/mug.sculta

# 2. Render (Jolteon built from wrong-nebula/jolteon)
cargo build --release --bin jolteon            # CPU; add --features gpu for Vulkan/Metal
jolteon eval render/mug.jolt --backend cpu --strict --out render/mug.png
```

(Jolteon `import(...)` paths are resolved relative to the scene file, hence
`../models/mug.glb` in `render/mug.jolt`.)

Filed under `interactive-worlds/` (category: worlds), alongside the
Anglepoise Lamp study in `../anglepoise-lamp/`. It previously sat at the
repo root, outside every category the Studio sync scans.
