# Anglepoise Lamp — Sculta × Jolteon

A real manufactured object modelled in 3D: an Anglepoise 1227-style constant-tension desk lamp, built with [Sculta](https://wrong.systems/sculta/) (3D CAD) and rendered with [Jolteon](https://wrong.systems/jolteon/) (OpenPBR path tracer), verified by Jolteon's 9-invariant `--strict` oracle.

![Rendered Anglepoise lamp](render/anglepoise.png)

## The object

The lamp is posed in its classic working stance, ~0.73 m tall: a weighted dome
base, twin-rod lower and upper arms with exposed chrome balancing springs
(helix sweeps — 24 turns behind the lower arm, 20 behind the upper, each with
anchor links back to the arm axis), cream joint discs with through-bolts at
base, elbow and head, and a hollow conical shade (lathe profile, rolled rim,
carry handle, chrome collar) aimed down-forward. The power cable clips along
the backs of both arms, trails across the floor through an inline rocker
switch, and ends in a UK plug with two flat prongs. The bulb is an emissive
warm sphere inside the shade; the matching warm point light in the render
scene sits just outside the shade rim along its axis, because a light placed
inside the closed bulb mesh is fully occluded (measured 0% contribution).

Model anatomy (20 named Sculta parts, every one `WT=ok NM=0` under
`--strict`, ~0.28 s eval):

- `base` dome + `foot_ring`, `bracket` cheeks, `switch` (inline, on the cable)
- `lower_arm` / `upper_arm`: twin `tube()` rods joined by cross pins
- `lower_spring` / `upper_spring`: helix `tube()` sweeps with end spheres + links
- `joint_base` / `joint_elbow` / `joint_head` discs, `bolt_*` through-bolts
- `shade` (hollow `revolve` profile + rim torus + handle arc), `shade_collar`, `shade_neck`
- `bulb` (emissive), `cable`, `plug`

Files: `models/anglepoise.sculta` (Sculta-Pipe source), `models/anglepoise.glb`
(watertight multi-part PBR mesh), `models/anglepoise_4view.png` (Sculta
zero-GPU 4-view preview).

## The render

`render/anglepoise.jolt` (Jolteon-Pipe): dark studio cyclorama,
`studio_3point` env at −0.8 EV, warm key + cool rim area lights, the bulb
point light (3000 K), explicit 38° camera at ~24° elevation (high enough that
the env softbox disc stays out of frame), AgX tone mapping, à-trous denoise,
bloom 0.08, path tracing at 1024 spp, 1280 × 960.

- `render/anglepoise.png` — **path-traced render, `strict=PASS`**
- `render/anglepoise_strict.txt` — captured oracle output

```
OK [cpu:pt 1024spp] 1280x960 hash=19f3be066a58fdf0 strict=PASS
cam: pos=(1.15,-1.28,1.11) fov=38 clear=1.11m clip=0 nan=0
photo: Y_p05=0.17 p50=0.45 p95=0.57 black=0.0% blown=0.0% noise_p95=0.078 (51.8% conv)
lights(4): key=34% rim=34% bulb_light=17% env=16%
```

Calibration (32 spp preview): `noise_p95=0.347 FAIL` → 1024 spp `0.078 PASS`;
no black/blown/clip/nan failures at any stage. Full render took ~93 s on CPU.

## Reproduce

```bash
# 1. Model (Sculta via npm, no install)
npx -y sculta-3d eval --strict --scene \
  --out models/anglepoise.glb --render models/anglepoise_4view.png models/anglepoise.sculta

# 2. Render (Jolteon built from wrong-nebula/jolteon; CPU backend shown)
cargo build --release --bin jolteon            # in wrong-nebula/jolteon
jolteon eval render/anglepoise.jolt --backend cpu --strict --out render/anglepoise.png
```

(Jolteon `import(...)` paths resolve relative to the scene file, hence
`../models/anglepoise.glb` in `render/anglepoise.jolt`.)

Filed under `interactive-worlds/` (category: worlds) — a spatial, real-object
study alongside Aurelia, Orrery and the Sculta × Jolteon mug study in
`../sculta-jolteon/`.
