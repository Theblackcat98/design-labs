/* ============================================================================
   solar.js — Sun, clock and gnomon geometry for the Sundial Bridge study.
   ----------------------------------------------------------------------------
   Pure math, no dependencies. Loaded as a classic script by index.html and
   required as a CommonJS module by verify.mjs, so the page and the
   verification script run the very same code.

   Sun position: the NOAA / Meeus "low-precision" solar algorithm (declination,
   equation of time, hour angle, refraction). Good to a few arcminutes between
   1901 and 2099, which is far below anything visible at the scale of a 66 m
   gnomon.

   Coordinates: x = east, y = up, z = south (three.js convention with north
   pointing to -z). Azimuths are degrees clockwise from true north.
   ========================================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  root.Solar = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const D2R = Math.PI / 180;
  const R2D = 180 / Math.PI;
  const FT = 0.3048;
  const TZ = 'America/Los_Angeles';
  const MIN = 60000;
  const DAY = 86400000;

  const SITE = {
    name: 'Sundial Bridge at Turtle Bay',
    city: 'Redding, California',
    lat: 40.59222,
    lon: -122.37750,
    timeZone: TZ,
  };

  /* Published dimensions (Turtle Bay Exploration Park / Wikipedia). */
  const PYLON = {
    lengthM: 217 * FT,       // 66.14 m along the spar
    angleDeg: 42,            // above horizontal, leaning due north
    deckLengthM: 700 * FT,   // 213.36 m
    deckWidthM: 23 * FT,     // 7.01 m
    stays: 14,
    cableTotalM: 4342 * FT,  // 1323 m
    panels: 2240,
    graniteStrips: 280,
    deckSections: 18,
  };

  const norm360 = (x) => ((x % 360) + 360) % 360;

  function jd(ms) { return ms / DAY + 2440587.5; }

  /* ---------- core NOAA quantities from Julian centuries since J2000 ------- */
  function solarTerms(T) {
    const L0 = norm360(280.46646 + T * (36000.76983 + 0.0003036 * T));
    const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    const omega = 125.04 - 1934.136 * T;
    return { L0, M, e, omega };
  }

  /* NOAA's expression, in radians. */
  function eqTimeRad(T, t) {
    const L0r = t.L0 * D2R, Mr = t.M * D2R;
    const eps = obliquity(T, t) * D2R;
    const y = Math.tan(eps / 2) ** 2;
    return y * Math.sin(2 * L0r) - 2 * t.e * Math.sin(Mr) + 4 * t.e * y * Math.sin(Mr) * Math.cos(2 * L0r)
      - 0.5 * y * y * Math.sin(4 * L0r) - 1.25 * t.e * t.e * Math.sin(2 * Mr);
  }

  function obliquity(T, t) {
    return 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60
      + 0.00256 * Math.cos(t.omega * D2R);
  }

  function apparentLongitudeDeg(T, t) {
    const Mr = t.M * D2R;
    const C = Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T))
      + Math.sin(2 * Mr) * (0.019993 - 0.000101 * T)
      + Math.sin(3 * Mr) * 0.000289;
    return norm360(t.L0 + C - 0.00569 - 0.00478 * Math.sin(t.omega * D2R));
  }

  function declinationDeg(T, t) {
    return Math.asin(Math.sin(obliquity(T, t) * D2R) * Math.sin(apparentLongitudeDeg(T, t) * D2R)) * R2D;
  }

  /* Equation of time in minutes of time: 4 minutes per degree. */
  function eqTimeMin(T, t) { return 4 * R2D * eqTimeRad(T, t); }

  /* NOAA's piecewise refraction correction, in degrees. */
  function refractionDeg(elev) {
    if (elev > 85) return 0;
    const te = Math.tan(elev * D2R);
    let c;
    if (elev > 5) c = 58.1 / te - 0.07 / (te ** 3) + 0.000086 / (te ** 5);
    else if (elev > -0.575) c = 1735 + elev * (-518.2 + elev * (103.4 + elev * (-12.79 + elev * 0.711)));
    else c = -20.772 / te;
    return c / 3600;
  }

  /* ---------- the Sun for one UTC instant --------------------------------- */
  function position(ms, lat = SITE.lat, lon = SITE.lon) {
    const T = (jd(ms) - 2451545.0) / 36525.0;
    const t = solarTerms(T);
    const decl = declinationDeg(T, t);
    const eqTime = eqTimeMin(T, t);                 // minutes
    const d = new Date(ms);
    const minutesUTC = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60 + d.getUTCMilliseconds() / 60000;
    const trueSolarTime = minutesUTC + eqTime + 4 * lon; // lon east-positive
    let hourAngle = trueSolarTime / 4 - 180;
    if (hourAngle < -180) hourAngle += 360;

    const latR = lat * D2R, decR = decl * D2R, haR = hourAngle * D2R;
    const cosZen = Math.sin(latR) * Math.sin(decR) + Math.cos(latR) * Math.cos(decR) * Math.cos(haR);
    const zenith = Math.acos(Math.min(1, Math.max(-1, cosZen))) * R2D;
    const altitudeGeom = 90 - zenith;
    const azimuth = norm360(Math.atan2(Math.sin(haR), Math.cos(haR) * Math.sin(latR) - Math.tan(decR) * Math.cos(latR)) * R2D + 180);
    const altitude = altitudeGeom + refractionDeg(altitudeGeom);
    return { declination: decl, eqTime, hourAngle, azimuth, altitude, altitudeGeom, zenith };
  }

  /* Unit vector toward the Sun in scene coordinates (x east, y up, z south). */
  function sunVector(pos) {
    const a = pos.azimuth * D2R, h = pos.altitude * D2R;
    return { x: Math.sin(a) * Math.cos(h), y: Math.sin(h), z: -Math.cos(a) * Math.cos(h) };
  }

  /* ---------- sunrise / sunset / solar noon (UTC instants) ---------------- */
  function eventsUTC(dayMs, lat = SITE.lat, lon = SITE.lon) {
    // dayMs: any instant on the UTC calendar day to solve for.
    const d = new Date(dayMs);
    const midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    let T = (jd(midnight) - 2451545.0) / 36525.0;
    let t = solarTerms(T);
    let eqTime = eqTimeMin(T, t), decl = declinationDeg(T, t);
    let noonMin = 720 - 4 * lon - eqTime;
    // second pass at the estimated noon (NOAA evaluates the terms at solar noon)
    T = (jd(midnight + noonMin * MIN) - 2451545.0) / 36525.0;
    t = solarTerms(T);
    eqTime = eqTimeMin(T, t); decl = declinationDeg(T, t);
    noonMin = 720 - 4 * lon - eqTime;
    const latR = lat * D2R, decR = decl * D2R;
    const cosH = (Math.cos(90.833 * D2R) - Math.sin(latR) * Math.sin(decR)) / (Math.cos(latR) * Math.cos(decR));
    const noon = midnight + noonMin * MIN;
    if (cosH < -1) return { noon, rise: null, set: null, polar: 'day' };
    if (cosH > 1) return { noon, rise: null, set: null, polar: 'night' };
    const H = Math.acos(cosH) * R2D; // degrees of hour angle
    return { noon, rise: noon - 4 * H * MIN, set: noon + 4 * H * MIN, polar: null, declination: decl, eqTime };
  }

  /* ---------- civil time in Redding -------------------------------------- */
  /* `hour12: false` is set as well as `hourCycle`, because some engines let the
     en-US 12-hour habit override `hourCycle` alone; the short zone name
     ("PST" / "PDT") is only spelled out by en-US. */
  const dtf = (opts) => new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: TZ, hour12: false, hourCycle: 'h23' }, opts));

  function wall(ms) {
    const parts = dtf({ year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', timeZoneName: 'short' }).formatToParts(new Date(ms));
    const g = (k) => parts.find((p) => p.type === k)?.value ?? '';
    const n = (k) => Number(g(k));
    const y = n('year'), mo = n('month'), d = n('day'), hh = n('hour') % 24, mi = n('minute'), se = n('second');
    const asUTC = Date.UTC(y, mo - 1, d, hh, mi, se);
    return { year: y, month: mo, day: d, hour: hh, minute: mi, second: se, tz: g('timeZoneName'), offsetMin: Math.round((ms - asUTC) / MIN) };
  }

  /* UTC instant for a wall-clock time in Redding (handles PST/PDT). */
  function utcFromWall(year, month, day, hour = 0, minute = 0, second = 0) {
    let guess = Date.UTC(year, month - 1, day, hour, minute, second);
    for (let i = 0; i < 3; i++) {
      const w = wall(guess);
      const asUTC = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
      const offset = asUTC - guess;                       // ms, east-positive (PDT = -7 h)
      const next = Date.UTC(year, month - 1, day, hour, minute, second) - offset;
      if (next === guess) break;
      guess = next;
    }
    return guess;
  }

  function dayOfYear(year, month, day) {
    return Math.floor((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / DAY) + 1;
  }

  /* Wall-clock date of the UTC instant in Redding, as {year, month, day}. */
  function localDate(ms) { const w = wall(ms); return { year: w.year, month: w.month, day: w.day }; }

  /* A solstice is the instant the Sun's apparent longitude crosses 90° (June)
     or 270° (December). Solved by bisection on a 6-day window.             */
  function solstice(year, month) {
    const target = month === 6 ? 90 : 270;
    let a = utcFromWall(year, month, 18), b = utcFromWall(year, month, 24);
    const f = (ms) => {
      const T = (jd(ms) - 2451545.0) / 36525.0;
      const d = apparentLongitudeDeg(T, solarTerms(T)) - target;
      return ((d + 540) % 360) - 180;                    // wrapped to -180..180, increasing through 0
    };
    if (f(a) > 0) a -= 2 * DAY;
    if (f(b) < 0) b += 2 * DAY;
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (f(m) < 0) a = m; else b = m;
    }
    return (a + b) / 2;
  }
  const juneSolstice = (year) => solstice(year, 6);
  const decemberSolstice = (year) => solstice(year, 12);

  /* ---------- the gnomon ---------------------------------------------------
     The pylon's leading edge runs from the foot F up along a 42-degree line
     due north. Its tip is the point whose shadow the dial reads.             */
  const FOOT = { x: 3.0, y: 3.0, z: 0.0 };                 // metres, scene frame (water = 0)
  const TIP = (() => {
    const a = PYLON.angleDeg * D2R;
    return { x: FOOT.x, y: FOOT.y + PYLON.lengthM * Math.sin(a), z: FOOT.z - PYLON.lengthM * Math.cos(a) };
  })();

  /* Where a ray from `p` away from the Sun meets a horizontal plane y = planeY. */
  function shadowOnPlane(p, sun, planeY) {
    if (sun.y <= 0.005) return null;
    const k = (p.y - planeY) / sun.y;
    return { x: p.x - sun.x * k, z: p.z - sun.z * k, y: planeY };
  }

  /* Where the tip's shadow lands on real ground: march the ray until it meets
     the caller's height function. `ground` = (x, z) -> y.                    */
  function tipShadow(ms, ground, maxReach = 900) {
    const pos = position(ms);
    const sun = sunVector(pos);
    if (sun.y <= 0.002) return { pos, sun, point: null };
    const dy = TIP.y, dx = -sun.x / sun.y, dz = -sun.z / sun.y; // per metre of descent
    let prevT = 0;
    const hit = (tt) => TIP.y - tt - ground(TIP.x + dx * tt, TIP.z + dz * tt); // >0 while above ground
    if (hit(0) <= 0) return { pos, sun, point: { x: TIP.x, y: TIP.y, z: TIP.z } };
    const step = 0.5;
    for (let t = step; t < dy + 60; t += step) {
      const f = hit(t);
      if (f <= 0) { // bisect between prevT and t
        let a = prevT, b = t;
        for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (hit(m) > 0) a = m; else b = m; }
        const tt = (a + b) / 2;
        return { pos, sun, point: { x: TIP.x + dx * tt, y: TIP.y - tt, z: TIP.z + dz * tt } };
      }
      prevT = t;
      if (Math.hypot(dx * t, dz * t) > maxReach) break;
    }
    return { pos, sun, point: null };
  }

  function bearingDeg(fromX, fromZ, toX, toZ) { return norm360(Math.atan2(toX - fromX, -(toZ - fromZ)) * R2D); }
  function distance(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

  /* ---------- the dial -----------------------------------------------------
     The plaza markers are laid out for one day. The reference curve is where
     the tip's shadow falls, minute by minute, on the June solstice; reading
     the dial means finding the nearest point of that curve.                  */
  function dialCurve(ground, year, stepMin = 2) {
    const solMs = juneSolstice(year);
    const ev = eventsUTC(solMs);
    const points = [];
    const a = ev.rise ?? solMs - 6 * 3600 * 1000, b = ev.set ?? solMs + 6 * 3600 * 1000;
    for (let t = a + 15 * MIN; t <= b - 15 * MIN; t += stepMin * MIN) {
      const s = tipShadow(t, ground);
      if (s.point) points.push({ ms: t, x: s.point.x, y: s.point.y, z: s.point.z });
    }
    return { year, solstice: solMs, rise: ev.rise, set: ev.set, points };
  }

  /* Wall-clock hour the dial appears to show for a shadow point, plus how far
     (metres) the point lies from the reference curve.                        */
  function dialRead(point, curve) {
    if (!point || !curve.points.length) return null;
    let best = Infinity, hit = null;
    for (const p of curve.points) {
      const d = (p.x - point.x) ** 2 + (p.z - point.z) ** 2;
      if (d < best) { best = d; hit = p; }
    }
    const w = wall(hit.ms);
    return { hour: w.hour + w.minute / 60 + w.second / 3600, offset: Math.sqrt(best), ms: hit.ms };
  }

  /* Speed of the tip along the ground, metres per minute of real time. */
  function tipSpeed(ms, ground, dtMin = 0.5) {
    const a = tipShadow(ms - dtMin * MIN, ground).point, b = tipShadow(ms + dtMin * MIN, ground).point;
    if (!a || !b) return null;
    return Math.hypot(a.x - b.x, a.z - b.z) / (2 * dtMin);
  }

  return {
    FT, MIN, DAY, SITE, PYLON, FOOT, TIP,
    jd, position, sunVector, refractionDeg, eventsUTC, apparentLongitudeDeg, wall, utcFromWall, dayOfYear, localDate,
    juneSolstice, decemberSolstice, shadowOnPlane, tipShadow, tipSpeed, dialCurve, dialRead,
    bearingDeg, distance, norm360,
  };
});
