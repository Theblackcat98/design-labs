# MECHANICS — how the Orrery computes the sky

This document is the technical spine of `index.html`. The piece looks like a
brass ornament; underneath it is real celestial mechanics and real number
theory. Everything here is reproducible from the code in `index.html` and the
verification script (`verify.mjs`).

---

## 1. What the machine actually does

Three independent systems run every frame:

1. **Ephemeris** — computes where every planet *is*, from Keplerian orbital
   elements, for the simulated date.
2. **Gear solver** — computes the tooth counts that *would* drive those
   motions with real gears, and the error left over.
3. **Sky dome** — projects the result onto the celestial sphere, precessed to
   the simulated epoch, so the stars and planets sit in their true
   constellations.

The arms and planets are positioned by **(1)**, which is exact to the precision
of the elements. The gear stack is **(2)**, which is an *approximation*. The
gap between the two is the point of the piece: the machine's motion is true,
its gears are not, and it labels every wheel with the difference.

---

## 2. Ephemeris

### 2.1 Elements

Planetary positions use the **JPL "Keplerian Elements for Approximate Positions
of the Major Planets"** **Table 2a + Table 2b** (Standish & Williams) — semi-major
axis `a`, eccentricity `e`, inclination `I`, mean longitude `L`, longitude of
perihelion `ϖ`, and longitude of ascending node `Ω` in the mean ecliptic and
equinox of J2000.0, plus the `b·T² + c·cos(f·T) + s·sin(f·T)` perturbation terms
on `M` for Jupiter through Neptune. Validity spans **3000 BC – 3000 AD**,
covering the full 1000–3000 CE scrubber without divergence.

Time argument uses Terrestrial Time (`JD_TT = JD_UT + ΔT / 86400` via Espenak &
Meeus polynomial approximations), with `T = (JD_TT − 2451545.0) / 36525`.

### 2.2 Solving for position

For each body, per date:

1. `M = L − ϖ + b·T² + c·cos(f·T) + s·sin(f·T)` (normalised to −180…180).
2. Solve **Kepler's equation** `M = E − e·sin E` for the eccentric anomaly `E`
   by Newton–Raphson, 12 iterations or until `|ΔE| < 1e-12`.
3. True anomaly `ν = 2·atan2(√(1+e)·sin(E/2), √(1−e)·cos(E/2))`.
4. Radius `r = a·(1 − e·cos E)`.
5. Argument of latitude `u = ν + (ϖ − Ω)`.
6. Ecliptic rectangular coordinates (J2000):

   ```
   x = r·(cos Ω·cos u − sin Ω·sin u·cos I)
   y = r·(sin Ω·cos u + cos Ω·sin u·cos I)
   z = r·(sin u·sin I)
   ```

The Sun's geocentric vector is the **negative of Earth's heliocentric vector**.
Geocentric position of any planet = its heliocentric vector minus Earth's.
Ecliptic longitude, Right Ascension, and Declination reported in the data card
are transformed to **mean equinox & ecliptic of date** via the 3D IAU 1976
precession matrix and `obliquityOfDate(T)`.

### 2.3 Validation

Verified against **NASA JPL Horizons DE441** (`2026-12-07 00:00 UTC`) and equinox
crossings in `verify.mjs`:

| Body | Computed geo λ (of date) | JPL Horizons λ | Δ |
| --- | --- | --- | --- |
| Sun | 254.884° | 254.878° | +0.006° |
| Mercury | 240.983° | 240.974° | +0.009° |
| Venus | 211.762° | 211.765° | −0.003° |
| Mars | 154.035° | 154.051° | −0.016° |
| Jupiter | 146.967° | 146.965° | +0.002° |
| Saturn | 7.857° | 7.946° | −0.089° |
| Uranus | 63.289° | 63.215° | +0.074° |
| Neptune | 1.584° | 1.623° | −0.039° |
| Moon | 232.330° | 232.337° | −0.007° |

Equinox checks (`λ☉ = 0°` / `180°`) span `1000`, `2000`, `2026`, `2100`, and `3000`
within the 1-day scan grid (~Mar 20 / ~Sep 22).

---

## 3. The gear solver — the signature

### 3.1 The problem

The great wheel turns the central shaft **once per sidereal year**
(365.256363 d). Each planet keys a drive pinion to that shaft, and its train
must turn the planet at its true orbital rate. A spur-gear stage realizes a
ratio of `N_driver / N_driven` with **integer** tooth counts, so the true
(period ratio) can only be approximated.

### 3.2 Envelope and search

- Tooth envelope: **10 … 150** teeth.
- Single-stage ratio range: `10/150 … 150/10` = **0.0667 … 15**.
- Stage count `k` is chosen 1…4; each stage target is the remaining ratio split
  as evenly as possible, searching the integer envelope exhaustively per stage.

### 3.3 Results (great wheel = 96 T reference, year = 365.256363 d)

| Body | True ratio | Built ratio | Error | Stages | Teeth |
| --- | --- | --- | --- | --- | --- |
| Mercury | 4.15210 | 4.15152 | −0.014% | 1 | 137:33 |
| Venus | 1.62552 | 1.62500 | −0.032% | 1 | 26:16 |
| Earth | 1.00000 | 1.00000 | 0.000% | 1 | 10:10 |
| Mars | 0.53168 | 0.53165 | −0.007% | 1 | 42:79 |
| Jupiter | 0.08430 | 0.08429 | −0.020% | 2 | 18:62 → 18:62 |
| Saturn | 0.03395 | 0.03393 | −0.043% | 2 | 14:76 → 14:76 |
| Uranus | 0.01190 | 0.01190 | −0.020% | 2 | 12:110 → 12:110 |
| Neptune | 0.00607 | 0.00607 | +0.052% | 3 | 27:148 → 27:148 → 27:148 |

**Worst residual: 0.052%.**

---

## 4. Involute gear geometry & meshing trains

Each wheel is a true 20° full-depth involute spur gear (`MODULE = 0.0095`):

- Pitch radius `rp = m·N/2`, base radius `rb = rp·cos 20°`, tip `ra = rp + m`,
  root `rf = rp − 1.25·m`.
- Both flanks are involutes `r(α) = rb / cos α`, `θ(α) = tan α − α`, with
  symmetric radial undercut drops on both sides when `rf < rb` (`N < 42`).
- Extruded without miter-bevel tooth bloat and finished with `toCreasedNormals`
  (32° threshold) so faces stay flat and involute flanks shade smoothly. Wheels
  `≥ 48` teeth feature parallel-arm horological spoke cutouts and turned hubs.
- All 13 meshing `(driver, driven)` pairs are built inside the glass drum (`R = 1.28`),
  with the larger wheel on the slender central spindle (`r = 0.019`) and its mate
  on an offset steel countershaft arbor at exact center distance `C = rp_1 + rp_2`
  and conjugate half-tooth phase alignment `φ + π − (N₁/N₂)(φ − θ₁) + π/N₂`.

---

## 5. Moon, sky dome, and precession

### 5.1 Lunar theory

The Moon uses **Meeus Ch. 47** fundamental arguments (`L', D, M, M', F` with
$T^2, T^3, T^4$ secular terms and eccentricity factor `E`) and 16 principal
longitude / 8 latitude / 8 distance periodic terms, matching JPL Horizons
within **~0.01°** in longitude and latitude.

### 5.2 Syzygy indicator

The clock readout flags a **syzygy** when Moon–Sun separation drops below 1.5°
(using consistent of-date ecliptic longitudes for both Moon and Sun), and a
full-moon alignment when opposite the Sun with low ecliptic latitude.

### 5.3 Stars & 3D Precession

`stars.js` contains 821 stars from **HYG v3.8** (mag ≤ 4.6) at ICRS J2000.0.
Every frame in Sky mode (throttled to 0.25-day steps), stars, planets, and the
Sun are rotated from J2000 to **equatorial of date** via the exact 3D **IAU 1976
(Lieske) precession matrix** `(ζ_A, z_A, θ_A)` in Cartesian `(x, y, z)`, which has
no polar singularity (safe for Polaris across 1000–3000 CE). The ecliptic circle
and zodiac markers use `obliquityOfDate(T)`.

---

## 6. Coordinate conventions and display scaling

### 6.1 Axes & Radial compression

Ecliptic `(x, y, z)` maps to Three.js as `(x, z, −y)` so **Y is up**. Display
radius compresses true AU via:

```
r_display = 1.3 · (r_AU)^0.52
```

Applied along the true 3D heliocentric unit vector `(x/r, z/r, −y/r) · r_display`
so orbital inclinations remain undistorted across inner and outer planets. Orbit
rings sample each planet's true eccentric, inclined Keplerian ellipse under the
same mapping so every body rides on its track. Planet spheres are not to scale;
orbital periods, positions, and gear ratios are real.

---

## 7. Reproducing the verification

```
node verify.mjs
```
