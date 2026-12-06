# MECHANICS — how the Orrery computes the sky

This document is the technical spine of `index.html`. The piece looks like a
brass ornament; underneath it is real celestial mechanics and real number
theory. Everything here is reproducible from the code in `index.html` and the
verification script noted at the end.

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

Planetary positions use the **JPL "approximate positions of major planets"**
table — semi-major axis `a`, eccentricity `e`, inclination `I`, mean longitude
`L`, longitude of perihelion `ϖ`, and longitude of ascending node `Ω`, each
given at epoch J2000.0 with a linear rate per Julian century. Validity is
**1800 AD – 2050 AD**; outside that window the linear rates extrapolate and
position error grows (see §6).

`T = (JD − 2451545.0) / 36525` is Julian centuries from J2000.0.

### 2.2 Solving for position

For each body, per date:

1. `M = L − ϖ` (mean anomaly, normalised to −180…180).
2. Solve **Kepler's equation** `M = E − e·sin E` for the eccentric anomaly `E`
   by Newton–Raphson, 12 iterations or until `|ΔE| < 1e-12`.
3. True anomaly `ν = 2·atan2(√(1+e)·sin(E/2), √(1−e)·cos(E/2))`.
4. Radius `r = a·(1 − e·cos E)`.
5. Argument of latitude `u = ν + (ϖ − Ω)`.
6. Ecliptic rectangular coordinates:

   ```
   x = r·(cos Ω·cos u − sin Ω·sin u·cos I)
   y = r·(sin Ω·cos u + cos Ω·sin u·cos I)
   z = r·(sin u·sin I)
   ```

The Sun is not integrated as a planet: its geocentric vector is the **negative
of Earth's heliocentric vector**. (Getting this wrong yields the zero vector —
`Earth − Earth` — which is a bug this document exists to prevent.)

Geocentric position of any body = its heliocentric vector minus Earth's.

### 2.3 Validation

Verified against independent references (script: `verify.mjs`,
reproducible):

| Check | Computed | Reference | Δ |
| --- | --- | --- | --- |
| Sun ecliptic longitude @ J2000.0 | 280.380° | ~280.46° | 0.08° |
| March equinox (λ☉ = 0°), 2026 | 2026-03-20 | ~Mar 20 | exact |
| September equinox (λ☉ = 180°), 2000 | 2000-09-22 | ~Sep 22 | exact |
| September equinox, 2026 | 2026-09-22 | ~Sep 22 | exact |
| March equinox, 2100 | 2100-03-21 | ~Mar 20 | +1 d (1-day scan resolution) |

Heliocentric distances on 2026-12-04 all fall inside their physical ranges
(Mercury 0.414 AU within 0.31–0.47; Neptune 29.88 AU; etc.).

The 0.08° solar residual is consistent with the stated accuracy of JPL's
*approximate* elements (arcminutes for the inner planets). It is far below
anything visible at orrery scale.

---

## 3. The gear solver — the signature

### 3.1 The problem

The great wheel turns the central shaft **once per sidereal year**
(365.256363 d). Each planet keys a drive pinion to that shaft, and its train
must turn the planet at its true orbital rate. A spur-gear stage realizes a
ratio of `N_driver / N_driven` with **integer** tooth counts, so the true
(period ratio) can only be approximated. The question is: with teeth bounded
to a manufacturable envelope, how close can we get?

### 3.2 Envelope and search

- Tooth envelope: **10 … 150** teeth (below ~12 a 20° pinion undercuts; above
  ~150 wheels stop being cuttable at this module).
- Single-stage ratio range: `10/150 … 150/10` = **0.0667 … 15**.
- Stage count `k` is chosen 1…4; each stage target is the remaining ratio split
  as evenly as possible.
- For every stage, the code searches the **whole envelope exhaustively** for
  the integer pair `(driver, driven)` minimising `|driver/driven − target| /
  target`. Within a fixed envelope this search is *exact* — it is the true
  optimum, not a heuristic.

Continued-fraction convergents give the best rational approximations for
*unbounded* denominators; here the envelope makes brute force both simpler and
provably optimal, so that is what runs. The residuals below land in the 1e-4
range precisely because the search never settles for "good enough."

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

**Worst residual: 0.052%.** Every wheel in the stack is labelled in-world with
its train and this error — the machine naming its own approximation.

The solver runs once at load (8 bodies × ≤4 stages × 141 candidate pairs —
trivial) and the results are what the labels and data card display.

---

## 4. Involute gear geometry

Each wheel is a true involute, not a toothed cylinder:

- Pitch radius `rp = m·N/2`, base radius `rb = rp·cos 20°`, tip `ra = rp + m`,
  root `rf = rp − 1.25·m` (20° pressure angle, standard addendum/dedendum).
- One flank is the involute of the base circle: `r(α) = rb / cos α`, polar
  angle `θ(α) = tan α − α`.
- The flank is offset so tooth thickness at the pitch circle is half the
  circular pitch, placing it at exactly `±π/(2N)` from the tooth centreline at
  `α = 20°`.
- Where the root falls below the base circle the flank is dropped radially
  (the standard approximation for an undercut root).
- Built as a `THREE.Shape` polygon with a bored centre, extruded, then rotated
  so the extrusion axis lies along world Y — wheels spin about Y with no Euler
  order ambiguity.

Detail (flank/tip/root sample counts) scales down as tooth count rises, to
bound triangle count on the 148-tooth wheels.

---

## 5. Moon, sky dome, and precession

### 5.1 Lunar theory

The Moon uses a **truncated lunar theory** — the major periodic terms of the
Meeus abbreviation (evection, variation, yearly equation, equation of the
centre, node terms). Accuracy is roughly **±0.3°**, enough to place the Moon
correctly among the stars but **not** enough to predict eclipses to the minute.

### 5.2 Syzygy indicator

The clock readout flags a **syzygy** when the computed Moon–Sun separation
drops below 1.5°, and a full-moon alignment when the Moon is opposite the Sun
with low ecliptic latitude. This is a geometric alignment check on the
truncated theory, labelled as approximate — it is not an eclipse prediction.

### 5.3 Stars

`stars.js` is extracted from the **HYG Astronomical Database v3.8**
(astronexus/HYG-Database, CC BY 4.0): 821 stars with apparent magnitude ≤ 4.6
that carry a proper name or Bayer designation. The Sun row is excluded (it is
rendered as the lit body at the centre). Bayer Greek letters are mapped to
Unicode. Fields are `[name, RA_hours, Dec_deg, mag, constellation, spectral]`
at ICRS epoch J2000.

### 5.4 Precession

Star positions are **re-precessed every frame** (throttled to 0.25-day steps,
and only while the dome is visible) using the first-order annual precession
approximation:

```
ΔRA  = (m + n·sin α·tan δ) · t        m = 3.07496″/yr
ΔDec = (n·cos α) · t                  n = 1.33621″/yr
```

with `t` in years from J2000. Over the full 1000–3000 CE range this is a
first-order approximation (true precession is ~1.4°/century and not perfectly
linear), but it keeps the dome honest across millennia rather than freezing it
at today's epoch. Planets on the dome use the same precession applied to their
of-date equatorial coordinates, so stars and planets stay in the same frame.

The dome mapping is consistent between stars and bodies: an equatorial
rectangular vector `(x, y, z)` maps to the dome as `(x, z, −y)·R`, which
matches `raDecToVec(RA, Dec)` at every checked pole and equinox.

---

## 6. Coordinate conventions and display scaling

### 6.1 Axes

Ecliptic rectangular `(x, y, z)` with `z` toward the ecliptic north pole maps
to Three.js as `(x, z, −y)` so that **Y is up** and the ecliptic is the XZ
plane. Orbital inclinations are carried through as a subtle Y offset on each
planet rather than flattened away.

### 6.2 Radial compression

True AU distances cannot fit Mercury beside Neptune on screen, so display
radius uses a **power law**:

```
r_display = 1.3 · (r_AU)^0.52
```

This compresses the outer system while preserving ordering and rough spacing.
The **true** distance in AU is always shown in the data card. The compression
is disclosed here rather than hidden, which is the whole ethos of the piece.

### 6.3 Body sizes

Planet sphere radii are **not** to scale (a true-scale Mercury would be
sub-pixel). They are chosen for legibility. Orbital periods, distances, and
gear ratios are real; sphere sizes are not.

---

## 7. Accuracy summary and limits

| Quantity | Accuracy | Limiting factor |
| --- | --- | --- |
| Planet positions, 1800–2050 | ~0.01–0.1° | JPL approximate elements |
| Planet positions, 1000–3000 | degrades | linear rate extrapolation |
| Gear ratio residual | ≤ 0.052% | integer tooth envelope |
| Moon position | ~±0.3° | truncated lunar theory |
| Eclipse/syzygy timing | indicative only | truncated theory, not VSOP87 |
| Star positions across epochs | first-order | linear precession approx |

The scrubber spans 1000–3000 CE. Inside 1800–2050 the ephemeris is genuinely
accurate; outside it the machine keeps running on extrapolated rates, and the
data card still reports what it computes. That is consistent with the premise:
the machine shows you its numbers, including where they bend.

---

## 8. Sources

- Orbital elements: JPL *Approximate Positions of the Major Planets* (Standish
  & Williams), valid 1800–2050.
- Lunar theory: Jean Meeus, *Astronomical Algorithms*, ch. 47 (abbreviated).
- Star catalog: HYG Astronomical Database v3.8, astronexus/HYG-Database, CC BY 4.0.
- Precession: first-order annual rates (IAU approximate).
- Gear geometry: standard 20° full-depth involute spur gearing.

## 9. Reproducing the verification

`verify.mjs` ships alongside this document and implements the same ephemeris
and gear solver as `index.html`, standalone (no dependencies). Run it with:

```
node verify.mjs
```

It prints the tables in §2.3 and §3.3. The numbers above are its output, not
hand-entered.