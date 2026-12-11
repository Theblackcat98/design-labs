// Prototype + verification for ORRERY.
// Checks: (1) ephemeris (JPL Table 2a+2b, 3000 BC - 3000 AD) against known equinoxes
// and NASA JPL Horizons DE441 reference positions, (2) Meeus Ch. 47 lunar theory,
// (3) 3D IAU precession, and (4) gear-train solver errors.

const DEG = Math.PI / 180;
const rad = (d) => d * DEG;
const norm360 = (x) => ((x % 360) + 360) % 360;
const norm180 = (x) => { const v = norm360(x); return v > 180 ? v - 360 : v; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// --- Julian day & Delta-T (TT - UT1, seconds) -------------------------------
export function jdFromDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

// Espenak & Meeus polynomial approximations for Delta-T (seconds), 500 CE - 3000 CE.
export function deltaTSec(year) {
  if (year < 1600) {
    const u = (year - 1000) / 100;
    return 1574.2 - 556.01 * u + 71.23472 * u * u + 0.319781 * u ** 3
      - 0.8503463 * u ** 4 - 0.005050998 * u ** 5 + 0.0083572073 * u ** 6;
  }
  if (year < 1800) {
    const t = year - 1600;
    return 120 - 0.9808 * t - 0.01532 * t * t + (t ** 3) / 7129;
  }
  if (year < 1986) {
    const t = (year - 1820) / 100;
    return -20 + 32 * t * t;
  }
  if (year < 2005) {
    const t = year - 2000;
    return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t ** 3 + 0.000651814 * t ** 4;
  }
  if (year < 2050) {
    const t = year - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  const u = (year - 1820) / 100;
  return -20 + 32 * u * u - 0.5628 * (2150 - year);
}

export function jdTT(jdUT) {
  const year = 2000 + (jdUT - 2451545.0) / 365.25;
  return jdUT + deltaTSec(year) / 86400;
}

// --- JPL Table 2a + 2b Keplerian elements (3000 BC - 3000 AD) ---------------
// [a, e, I, L, peri, node] at J2000, rates per Julian century, plus b, c, s, f for Jup-Nep.
export const ELEMENTS = {
  Mercury: { a:[0.38709843, 0.00000000], e:[0.20563661, 0.00002123], I:[7.00559432,-0.00590158], L:[252.25166724,149472.67486623], peri:[77.45771895, 0.15940013], node:[48.33961819,-0.12214182] },
  Venus:   { a:[0.72332102,-0.00000026], e:[0.00676399,-0.00005107], I:[3.39777545, 0.00043494], L:[181.97970850, 58517.81560260], peri:[131.76755713, 0.05679648], node:[76.67261496,-0.27274174] },
  Earth:   { a:[1.00000018,-0.00000003], e:[0.01673163,-0.00003661], I:[-0.00054346,-0.01337178], L:[100.46691572, 35999.37306329], peri:[102.93005885, 0.31795260], node:[-5.11260389,-0.24123856] },
  Mars:    { a:[1.52371243, 0.00000097], e:[0.09336511, 0.00009149], I:[1.85181869,-0.00724757], L:[-4.56813164, 19140.29934243], peri:[-23.91744784, 0.45223625], node:[49.71320984,-0.26852431] },
  Jupiter: { a:[5.20248019,-0.00002864], e:[0.04853590, 0.00018026], I:[1.29861416,-0.00322699], L:[34.33479152,  3034.90371757], peri:[14.27495244, 0.18199196], node:[100.29282654, 0.13024619], b:-0.00012452, c: 0.06064060, s:-0.35635438, f:38.35125000 },
  Saturn:  { a:[9.54149883,-0.00003065], e:[0.05550825,-0.00032044], I:[2.49424102, 0.00451969], L:[50.07571329,  1222.11494724], peri:[92.86136063, 0.54179478], node:[113.63998702,-0.25015002], b: 0.00025899, c:-0.13434469, s: 0.87320147, f:38.35125000 },
  Uranus:  { a:[19.18797948,-0.00020455], e:[0.04685740,-0.00001550], I:[0.77298127,-0.00180155], L:[314.20276625, 428.49512595], peri:[172.43404441, 0.09266985], node:[73.96250215, 0.05739699], b: 0.00058331, c:-0.97731848, s: 0.17689245, f: 7.67025000 },
  Neptune: { a:[30.06952752, 0.00006447], e:[0.00895439, 0.00000818], I:[1.77005520, 0.00022400], L:[304.22289287, 218.46515314], peri:[46.68158724, 0.01009938], node:[131.78635853,-0.00606302], b:-0.00041348, c: 0.68346318, s:-0.10162547, f: 7.67025000 },
};

function elemAt(el, T, key) { return el[key][0] + el[key][1] * T; }

function solveKepler(M, e) {
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 12; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-12) break;
  }
  return E;
}

// Heliocentric ecliptic rectangular coords (AU), mean ecliptic and equinox of J2000.
export function heliocentric(name, jd) {
  const el = ELEMENTS[name];
  if (!el) throw new Error('no elements for ' + name);
  const T = (jdTT(jd) - 2451545.0) / 36525;
  const a = elemAt(el, T, 'a');
  const e = elemAt(el, T, 'e');
  const I = rad(elemAt(el, T, 'I'));
  const L = elemAt(el, T, 'L');
  const peri = elemAt(el, T, 'peri');
  const nodeDeg = elemAt(el, T, 'node');
  const node = rad(nodeDeg);

  let Mdeg = L - peri;
  if (el.b !== undefined) {
    Mdeg += el.b * T * T + el.c * Math.cos(rad(el.f * T)) + el.s * Math.sin(rad(el.f * T));
  }
  const M = rad(norm180(Mdeg));
  const E = solveKepler(M, e);
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = a * (1 - e * Math.cos(E));
  const u = nu + rad(peri - nodeDeg);

  const x = r * (Math.cos(node) * Math.cos(u) - Math.sin(node) * Math.sin(u) * Math.cos(I));
  const y = r * (Math.sin(node) * Math.cos(u) + Math.cos(node) * Math.sin(u) * Math.cos(I));
  const z = r * (Math.sin(u) * Math.sin(I));
  return { x, y, z, r, nu: norm360(nu / DEG), E: E / DEG, M: norm360(M / DEG) };
}

const OBLIQUITY_J2000 = rad(23.43928);

export function obliquityOfDate(T) {
  return rad(23.4392911 - (46.8150 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600);
}

export function eclipticToEquatorial(v, eps = OBLIQUITY_J2000) {
  const ce = Math.cos(eps), se = Math.sin(eps);
  return { x: v.x, y: v.y * ce - v.z * se, z: v.y * se + v.z * ce };
}

export function equatorialToEcliptic(v, eps) {
  const ce = Math.cos(eps), se = Math.sin(eps);
  return { x: v.x, y: v.y * ce + v.z * se, z: -v.y * se + v.z * ce };
}

// 3D IAU 1976 (Lieske) precession matrix J2000 -> epoch of date (singularity-free).
export function precessEq(v, T) {
  const sec = Math.PI / (180 * 3600);
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T * T * T) * sec;
  const z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T * T * T) * sec;
  const theta = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T * T * T) * sec;
  const cz = Math.cos(zeta), sz = Math.sin(zeta);
  const cZ = Math.cos(z), sZ = Math.sin(z);
  const ct = Math.cos(theta), st = Math.sin(theta);
  return {
    x: (cz * ct * cZ - sz * sZ) * v.x + (-sz * ct * cZ - cz * sZ) * v.y + (-st * cZ) * v.z,
    y: (cz * ct * sZ + sz * cZ) * v.x + (-sz * ct * sZ + cz * cZ) * v.y + (-st * sZ) * v.z,
    z: (cz * st) * v.x + (-sz * st) * v.y + ct * v.z,
  };
}

export function geocentricEcliptic(name, jd) {
  const p = heliocentric(name, jd);
  const e = heliocentric('Earth', jd);
  return { x: p.x - e.x, y: p.y - e.y, z: p.z - e.z };
}

export function ofDateEcliptic(vJ2000, jd) {
  const T = (jdTT(jd) - 2451545.0) / 36525;
  return equatorialToEcliptic(precessEq(eclipticToEquatorial(vJ2000, OBLIQUITY_J2000), T), obliquityOfDate(T));
}

export function sunEclipticLongitude(jd) {
  const e = heliocentric('Earth', jd);
  const g = ofDateEcliptic({ x: -e.x, y: -e.y, z: -e.z }, jd);
  return norm360(Math.atan2(g.y, g.x) / DEG);
}

export function geoLongitude(name, jd) {
  const g = ofDateEcliptic(geocentricEcliptic(name, jd), jd);
  return norm360(Math.atan2(g.y, g.x) / DEG);
}

// --- Lunar theory (Meeus Ch. 47) -------------------------------------------
export function moon(jd) {
  const T = (jdTT(jd) - 2451545.0) / 36525;
  const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T + T ** 3 / 538841 - T ** 4 / 65194000);
  const D  = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + T ** 3 / 545868 - T ** 4 / 113065000);
  const Ms = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T + T ** 3 / 24490000);
  const l  = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + T ** 3 / 69699 - T ** 4 / 14712000);
  const F  = norm360(93.2720950  + 483202.0175233 * T - 0.0036539 * T * T - T ** 3 / 3526000 + T ** 4 / 863310000);
  const E  = 1 - 0.002516 * T - 0.0000074 * T * T;
  const s = (x) => Math.sin(rad(x));
  const c = (x) => Math.cos(rad(x));

  const lon = Lp
    + 6.288774 * s(l) + 1.274027 * s(2 * D - l) + 0.658314 * s(2 * D) + 0.213618 * s(2 * l)
    - 0.185116 * E * s(Ms) - 0.114332 * s(2 * F) + 0.058793 * s(2 * D - 2 * l)
    + 0.057066 * E * s(2 * D - Ms - l) + 0.053322 * s(2 * D + l) + 0.045758 * E * s(2 * D - Ms)
    - 0.040923 * E * s(Ms - l) - 0.034720 * s(D) - 0.030383 * E * s(Ms + l)
    + 0.015327 * s(2 * D - 2 * F) - 0.012528 * s(l + 2 * F) + 0.010980 * s(l - 2 * F);

  const lat = 5.128122 * s(F) + 0.280602 * s(l + F) + 0.277693 * s(l - F) + 0.173237 * s(2 * D - F)
    + 0.055413 * s(2 * D - l + F) + 0.046271 * s(2 * D - l - F) + 0.032573 * s(2 * D + F) + 0.017198 * s(2 * l + F);

  const dist = 385000.56 - 20905.355 * c(l) - 3699.111 * c(2 * D - l) - 2955.968 * c(2 * D) - 569.925 * c(2 * l)
    + 246.158 * c(2 * l - 2 * D) - 152.138 * E * c(2 * D - Ms) - 170.733 * c(2 * D + l) - 204.586 * E * c(2 * D - Ms - l);

  return { lon: norm360(lon), lat, dist };
}

// --- Gear train solver ------------------------------------------------------
const MIN_T = 10, MAX_T = 150;
const LO = MIN_T / MAX_T, HI = MAX_T / MIN_T;

function bestStage(target) {
  const want = clamp(target, LO, HI);
  let best = null;
  for (let d = MIN_T; d <= MAX_T; d++) {
    const n = Math.round(d / want);
    if (n < MIN_T || n > MAX_T) continue;
    const err = Math.abs(d / n - want) / want;
    if (!best || err < best.err) best = { driver: d, driven: n, err, ratio: d / n };
  }
  return best;
}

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
  return { stages, achieved: stages.reduce((p, s) => p * s.ratio, 1) };
}

export function solveTrain(targetR) {
  let best = null;
  for (let k = 1; k <= 4; k++) {
    const { stages, achieved } = solveFreeStages(targetR, k);
    const error = (achieved - targetR) / targetR;
    const score = Math.abs(error) + (k - 1) * 0.0005;
    if (!best || score < best.score) best = { stages, achieved, error, k, score };
  }
  return best;
}

// --- Run checks -------------------------------------------------------------
const GREAT_TEETH = 96;

console.log('=== EPHEMERIS: SUN EQUINOX CHECKS ===');
function findSunLongitude(target, yearStart) {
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
for (const y of [1000, 2000, 2026, 2100, 3000]) {
  const march = findSunLongitude(0, y);
  const sept = findSunLongitude(180, y);
  console.log(`  ${y}: March eq (lon 0)   -> ${march ? march.toISOString().slice(0, 10) : 'n/a'}  | Sept eq (lon 180) -> ${sept ? sept.toISOString().slice(0, 10) : 'n/a'}`);
}

console.log('\n=== EPHEMERIS: J2000.0 SANITY ===');
console.log('  Sun ecl. longitude @J2000.0 :', sunEclipticLongitude(2451545.0).toFixed(3), '(ref ~280.46)');

console.log('\n=== EPHEMERIS vs JPL HORIZONS, 2026-12-07 00:00 UTC ===');
const jdRef = jdFromDate(new Date(Date.UTC(2026, 11, 7, 0, 0, 0)));
const horizonsLon = {
  Sun: 254.878, Mercury: 240.974, Venus: 211.765, Mars: 154.051,
  Jupiter: 146.965, Saturn: 7.946, Uranus: 63.215, Neptune: 1.623, Moon: 232.337
};
const sunLon = sunEclipticLongitude(jdRef);
console.log(`  Sun      geo ${sunLon.toFixed(3).padStart(7)}°  (Horizons ${horizonsLon.Sun.toFixed(3)}°, Δ=${norm180(sunLon - horizonsLon.Sun).toFixed(3)}°)`);
for (const p of ['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune']) {
  const h = heliocentric(p, jdRef);
  const helioLon = norm360(Math.atan2(h.y, h.x) / DEG);
  const geoLon = p === 'Earth' ? null : geoLongitude(p, jdRef);
  const g = p === 'Earth' ? null : geocentricEcliptic(p, jdRef);
  const dist = g ? Math.hypot(g.x, g.y, g.z) : 0;
  const diff = geoLon === null ? '' : `  (Horizons ${horizonsLon[p].toFixed(3)}°, Δ=${norm180(geoLon - horizonsLon[p]).toFixed(3)}°)`;
  console.log(`  ${p.padEnd(8)} helio ${helioLon.toFixed(2).padStart(7)}°  r=${h.r.toFixed(3)} AU` +
    (geoLon === null ? '' : `  geo ${geoLon.toFixed(3).padStart(7)}°  dist ${dist.toFixed(3)} AU${diff}`));
}

const m = moon(jdRef);
console.log(`  Moon     geo ${m.lon.toFixed(3).padStart(7)}°  lat=${m.lat.toFixed(3)}°  dist=${m.dist.toFixed(0)} km  (Horizons 232.337°, Δ=${norm180(m.lon - horizonsLon.Moon).toFixed(3)}°)`);

console.log('\n=== GEAR TRAIN SOLVER (great wheel = ' + GREAT_TEETH + 'T) ===');
const YEAR = 365.256363;
const periods = {
  Mercury: 87.9691, Venus: 224.701, Earth: 365.256363, Mars: 686.980,
  Jupiter: 4332.589, Saturn: 10759.22, Uranus: 30685.4, Neptune: 60189.0,
};
let worst = 0;
for (const [name, P] of Object.entries(periods)) {
  const R = YEAR / P;
  const t = solveTrain(R, GREAT_TEETH);
  worst = Math.max(worst, Math.abs(t.error));
  const teeth = t.stages.map(s => `${s.driver}:${s.driven}`).join(' -> ');
  console.log(`  ${name.padEnd(8)} true ${R.toFixed(5).padStart(9)}  built ${t.achieved.toFixed(5).padStart(9)}  err ${(t.error*100).toFixed(3).padStart(7)}%  k=${t.k}  [${teeth}]`);
}
console.log(`  worst |error| across all bodies: ${(worst*100).toFixed(3)}%`);
