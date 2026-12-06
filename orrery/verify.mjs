// Prototype + verification for ORRERY.
// Checks: (1) ephemeris against known reference positions, (2) gear-train solver errors.

const DEG = Math.PI / 180;
const rad = (d) => d * DEG;
const norm360 = (x) => ((x % 360) + 360) % 360;
const norm180 = (x) => { const v = norm360(x); return v > 180 ? v - 360 : v; };

// --- Julian day -------------------------------------------------------------
export function jdFromDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

// --- JPL approximate Keplerian elements (1800-2050 AD) ----------------------
// [a, e, I, L, peri, node] at J2000, and rates per Julian century.
export const ELEMENTS = {
  Mercury: { a: [0.38709927, 0.00000037], e: [0.20563593, 0.00001906], I: [7.00497902, -0.00594749], L: [252.25032350, 149472.67411175], peri: [77.45779628, 0.16047689], node: [48.33076593, -0.12534081] },
  Venus:   { a: [0.72333566, 0.00000390], e: [0.00677672, -0.00004107], I: [3.39467605, -0.00078890], L: [181.97909950, 58517.81538729], peri: [131.60246718, 0.00268329], node: [76.67984255, -0.27769418] },
  Earth:   { a: [1.00000261, 0.00000562], e: [0.01671123, -0.00004392], I: [-0.00001531, -0.01294668], L: [100.46457166, 35999.37244981], peri: [102.93768193, 0.32327364], node: [0.0, 0.0] },
  Mars:    { a: [1.52371034, 0.00001847], e: [0.09339410, 0.00007882], I: [1.84969142, -0.00813131], L: [-4.55343205, 19140.30268499], peri: [-23.94362959, 0.44441088], node: [49.55953891, -0.29257343] },
  Jupiter: { a: [5.20288700, -0.00011607], e: [0.04838624, -0.00013253], I: [1.30439695, -0.00183714], L: [34.39644051, 3034.74612775], peri: [14.72847983, 0.21252668], node: [100.47390909, 0.20469106] },
  Saturn:  { a: [9.53667594, -0.00125060], e: [0.05386179, -0.00050991], I: [2.48599187, 0.00193609], L: [49.95424423, 1222.49362201], peri: [92.59887831, -0.41897216], node: [113.66242448, -0.28867794] },
  Uranus:  { a: [19.18916464, -0.00196176], e: [0.04725744, -0.00004397], I: [0.77263783, -0.00242939], L: [313.23810451, 428.48202785], peri: [170.95427630, 0.40805281], node: [74.01692503, 0.04240589] },
  Neptune: { a: [30.06992276, 0.00026291], e: [0.00859048, 0.00005105], I: [1.77004347, 0.00035372], L: [-55.12002969, 218.45945325], peri: [44.96476227, -0.32241464], node: [131.78422574, -0.00508664] },
};

function elemAt(el, T, key) { return el[key][0] + el[key][1] * T; }

// Solve Kepler's equation M = E - e sin E for E (radians), Newton iteration.
function solveKepler(M, e) {
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 12; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-12) break;
  }
  return E;
}

// Heliocentric ecliptic rectangular coords (AU) for a body at Julian date.
export function heliocentric(name, jd) {
  const el = ELEMENTS[name];
  if (!el) throw new Error('no elements for ' + name);
  const T = (jd - 2451545.0) / 36525;
  const a = elemAt(el, T, 'a');
  const e = elemAt(el, T, 'e');
  const I = rad(elemAt(el, T, 'I'));
  const L = elemAt(el, T, 'L');
  const peri = elemAt(el, T, 'peri');
  const node = rad(elemAt(el, T, 'node'));

  const M = rad(norm180(L - peri));
  const E = solveKepler(M, e);
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = a * (1 - e * Math.cos(E));

  const w = peri - norm360(elemAt(el, T, 'node')); // argument of perihelion (deg)
  const u = nu + rad(w);                          // argument of latitude

  const x = r * (Math.cos(node) * Math.cos(u) - Math.sin(node) * Math.sin(u) * Math.cos(I));
  const y = r * (Math.sin(node) * Math.cos(u) + Math.cos(node) * Math.sin(u) * Math.cos(I));
  const z = r * (Math.sin(u) * Math.sin(I));
  return { x, y, z, r, nu: norm360(nu / DEG), E: E / DEG, M: norm360(M / DEG) };
}

const OBLIQUITY = rad(23.43928);

// Equatorial coords from ecliptic rectangular (AU).
export function eclipticToEquatorial(v) {
  const ce = Math.cos(OBLIQUITY), se = Math.sin(OBLIQUITY);
  return {
    x: v.x,
    y: v.y * ce - v.z * se,
    z: v.y * se + v.z * ce,
  };
}

export function geocentricEcliptic(name, jd) {
  const p = heliocentric(name, jd);
  const e = heliocentric('Earth', jd);
  return { x: p.x - e.x, y: p.y - e.y, z: p.z - e.z };
}

// Ecliptic longitude of the Sun as seen from Earth (deg).
// The Sun's geocentric vector is the NEGATIVE of Earth's heliocentric vector;
// subtracting Earth from Earth would yield the zero vector.
export function sunEclipticLongitude(jd) {
  const e = heliocentric('Earth', jd);
  return norm360(Math.atan2(-e.y, -e.x) / DEG);
}

// Geocentric ecliptic longitude of an outer body (deg), as seen from Earth.
export function geoLongitude(name, jd) {
  const g = geocentricEcliptic(name, jd);
  return norm360(Math.atan2(g.y, g.x) / DEG);
}

// --- Low-precision lunar theory (truncated Meeus) ---------------------------
export function moon(jd) {
  const T = (jd - 2451545.0) / 36525;
  const d = (jd - 2451545.0);
  const Lp = norm360(218.316 + 13.176396 * d);       // mean longitude
  const l  = norm360(134.963 + 13.064993 * d);       // mean anomaly
  const F  = norm360(93.272 + 13.229350 * d);        // argument of latitude
  const D  = norm360(297.850 + 12.190749 * d);       // mean elongation
  const Ms = norm360(357.529 + 0.98560028 * d);      // Sun's mean anomaly
  const s = (x) => Math.sin(rad(x));

  const lon = Lp
    + 6.289 * s(l)
    + 1.274 * s(2 * D - l)
    + 0.658 * s(2 * D)
    - 0.214 * s(2 * l - 2 * D)
    - 0.186 * s(Ms)
    - 0.114 * s(2 * F)
    + 0.057 * s(2 * D - 2 * l)
    + 0.053 * s(l + Ms);

  const lat = 5.128 * s(F)
    + 0.281 * s(l + F)
    - 0.278 * s(F - l)
    + 0.173 * s(2 * D - F);

  const dist = 385000.56
    - 20905.355 * Math.cos(rad(l))
    - 3699.111 * Math.cos(rad(2 * D - l))
    - 2955.968 * Math.cos(rad(2 * D))
    - 569.925 * Math.cos(rad(2 * l));

  return { lon: norm360(lon), lat, dist };
}

// --- Gear train solver ------------------------------------------------------
// Realize targetR = omega_out / omega_in as a compound spur train.
// Each stage ratio = N_driver / N_driven, both teeth in [minT, maxT].
// Stage 1 driver is free (a dedicated drive pinion on the central shaft).
const MIN_T = 10, MAX_T = 150;

const LO = MIN_T / MAX_T;   // smallest stage ratio a single pair can realize
const HI = MAX_T / MIN_T;   // largest

function bestStage(target) {
  // Exhaustive search for the integer pair minimising relative error.
  // The target is clamped into the reachable envelope first, so this always
  // returns a pair rather than null when the target is out of range.
  const want = Math.min(HI, Math.max(LO, target));
  let best = null;
  for (let d = MIN_T; d <= MAX_T; d++) {
    const n = Math.round(d / want);
    if (n < MIN_T || n > MAX_T) continue;
    const err = Math.abs(d / n - want) / want;
    if (!best || err < best.err) best = { driver: d, driven: n, err, ratio: d / n };
  }
  return best;
}

// Realise R with exactly k free stages, splitting the ratio as evenly as possible.
function solveFreeStages(R, k) {
  if (k <= 0) return { stages: [], achieved: 1 };
  const stages = [];
  let rem = R;
  for (let i = 0; i < k; i++) {
    const want = i === k - 1 ? rem : Math.pow(rem, 1 / (k - i));
    const st = bestStage(want);
    stages.push(st);
    rem /= st.ratio;
  }
  const achieved = stages.reduce((p, s) => p * s.ratio, 1);
  return { stages, achieved };
}

export function solveTrain(targetR, greatTeeth) {
  // The great wheel turns the central shaft once per year. Each planet keys a
  // drive pinion to that shaft, so every stage here has a free driver; the
  // great wheel is the input, not the first meshing pair.
  // Pick the stage count that minimises error, preferring fewer stages on ties.
  let best = null;
  for (let k = 1; k <= 4; k++) {
    const { stages, achieved } = solveFreeStages(targetR, k);
    const error = (achieved - targetR) / targetR;
    const absErr = Math.abs(error);
    // Tie-break: prefer fewer stages unless the error is materially worse.
    const score = absErr + (k - 1) * 0.0005;
    if (!best || score < best.score) {
      best = { stages, achieved, error, k, score };
    }
  }
  return best;
}

// --- Run checks -------------------------------------------------------------
const GREAT_TEETH = 96;

console.log('=== EPHEMERIS: SUN EQUINOX/ SOLSTICE CHECKS ===');
// The Sun reaches ecliptic longitude 0 deg at the March equinox and 180 deg at
// the September equinox. Finding those dates and comparing to known ones is a
// strong end-to-end check of the whole pipeline (elements -> Kepler -> geo).
function findSunLongitude(target, yearStart) {
  // Robust: the Sun advances ~0.9856 deg/day, so scan for the day whose
  // longitude is nearest the target and interpolate. Crossing detection is
  // unreliable here because longitude wraps 360 -> 0 mid-scan.
  let jd = jdFromDate(new Date(Date.UTC(yearStart, 0, 1)));
  let prev = sunEclipticLongitude(jd);
  for (let i = 1; i < 380; i++) {
    jd += 1;
    const cur = sunEclipticLongitude(jd);
    const dPrev = Math.abs(norm180(prev - target));
    const dCur = Math.abs(norm180(cur - target));
    if (dCur < 0.6 && dCur <= dPrev) {
      const frac = dPrev / (dPrev + dCur);
      const jdf = jd - 1 + frac;
      return new Date((jdf - 2440587.5) * 86400000);
    }
    prev = cur;
  }
  return null;
}
for (const y of [2000, 2026, 2100]) {
  const march = findSunLongitude(0, y);
  const sept = findSunLongitude(180, y);
  console.log(`  ${y}: March eq (lon 0)   -> ${march ? march.toISOString().slice(0, 10) : 'n/a'}  (ref ~Mar 20)`);
  console.log(`  ${y}: Sept eq (lon 180) -> ${sept ? sept.toISOString().slice(0, 10) : 'n/a'}  (ref ~Sep 22)`);
}

console.log('\n=== EPHEMERIS: J2000.0 SANITY ===');
console.log('  Sun ecl. longitude @J2000.0 :', sunEclipticLongitude(2451545.0).toFixed(3), '(ref ~280.46)');

console.log('\n=== EPHEMERIS: HELIOCENTRIC LONGITUDES, 2026-12-04 ===');
const jdToday = jdFromDate(new Date(Date.UTC(2026, 11, 4, 12, 0, 0)));
console.log('  Sun (geo)  ', sunEclipticLongitude(jdToday).toFixed(2).padStart(7), 'deg');
for (const p of ['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune']) {
  const h = heliocentric(p, jdToday);
  const helioLon = norm360(Math.atan2(h.y, h.x) / DEG);
  const geoLon = p === 'Earth' ? null : geoLongitude(p, jdToday);
  const g = p === 'Earth' ? null : geocentricEcliptic(p, jdToday);
  const dist = g ? Math.hypot(g.x, g.y, g.z) : 0;
  console.log(`  ${p.padEnd(8)} helio ${helioLon.toFixed(2).padStart(7)}  r=${h.r.toFixed(3)} AU` +
    (geoLon === null ? '' : `  geo ${geoLon.toFixed(2).padStart(7)}  dist ${dist.toFixed(3)} AU`));
}

const m = moon(jdToday);
console.log('  Moon lon/lat/dist:', m.lon.toFixed(3), m.lat.toFixed(3), m.dist.toFixed(0) + ' km');
// Elongation from the Sun: a coarse phase check.
const elong = norm360(m.lon - sunEclipticLongitude(jdToday));
const phase = ['new','wax cres','first qtr','wax gib','full','wan gib','last qtr','wan cres'][Math.round(elong / 45) % 8];
console.log('  Moon elongation from Sun:', elong.toFixed(2), 'deg ->', phase);

console.log('\n=== GEAR TRAIN SOLVER (great wheel = ' + GREAT_TEETH + 'T) ===');
const YEAR = 365.256363; // sidereal year, days
const periods = {
  Mercury: 87.9691, Venus: 224.701, Earth: 365.256363, Mars: 686.980,
  Jupiter: 4332.589, Saturn: 10759.22, Uranus: 30685.4, Neptune: 60189.0,
};
let worst = 0;
for (const [name, P] of Object.entries(periods)) {
  const R = YEAR / P; // omega_planet / omega_year_wheel
  const t = solveTrain(R, GREAT_TEETH);
  if (!t) { console.log(`  ${name}: UNSOLVABLE`); continue; }
  worst = Math.max(worst, Math.abs(t.error));
  const teeth = t.stages.map(s => `${s.driver}:${s.driven}`).join(' -> ');
  console.log(`  ${name.padEnd(8)} true ${R.toFixed(5).padStart(9)}  built ${t.achieved.toFixed(5).padStart(9)}  err ${(t.error*100).toFixed(3).padStart(7)}%  k=${t.k}  [${teeth}]`);
}
console.log(`  worst |error| across all bodies: ${(worst*100).toFixed(3)}%`);