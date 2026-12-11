#!/usr/bin/env node
// Verification for solar.js — the Sun, the clock and the gnomon of the Sundial Bridge.
//
//   node verify.mjs
//
// Runs the same code the page runs and prints every table MECHANICS.md quotes.
// Checks: (1) wall-clock <-> UTC round trips incl. the DST switch days,
// (2) sanity of the solar position, (3) sunrise / sunset / noon against an
// independent service when one is reachable, (4) the solstice shadow table,
// (5) dial error through the year, (6) tip speed, (7) gnomon and stay geometry.

import { createRequire } from 'node:module';
const Solar = createRequire(import.meta.url)('./solar.js');
const { FT, MIN, SITE, FOOT, TIP } = Solar;

let failures = 0;
const ok = (name, cond, detail = '') => {
  if (!cond) failures++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name.padEnd(44)} ${detail}`);
};
const pad = (n) => String(n).padStart(2, '0');
const clock = (ms) => { const w = Solar.wall(ms); return `${pad(w.hour)}:${pad(w.minute)}:${pad(w.second)} ${w.tz}`; };
const hms = (h) => { const m = (h % 1) * 60; const s = (m % 1) * 60; return `${pad(Math.floor(h))}:${pad(Math.floor(m))}:${pad(Math.floor(s))}`; };
const at = (y, mo, d, h, mi = 0) => Solar.utcFromWall(y, mo, d, h, mi);

// Flat plaza at the foot's level, so the shadow lands at all hours.
const flat = () => FOOT.y;
const footFt = (p) => Math.hypot(p.x - FOOT.x, p.z - FOOT.z) / FT;

console.log('\nSUNDIAL BRIDGE — solar verification');
console.log(`site ${SITE.lat} N, ${Math.abs(SITE.lon)} W  (${SITE.timeZone})`);
console.log(`pylon ${Solar.PYLON.lengthM.toFixed(2)} m at ${Solar.PYLON.angleDeg}°  ->  tip ${(TIP.y - FOOT.y).toFixed(2)} m above the foot, ${(FOOT.z - TIP.z).toFixed(2)} m north of it`);
console.log(`colatitude (a year-true gnomon) = ${(90 - SITE.lat).toFixed(2)}°; built ${Solar.PYLON.angleDeg}°`);

// 1 -----------------------------------------------------------------------
console.log('\n1  Wall clock <-> UTC round trips');
{
  let worst = 0;
  let seed = 20261206;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 400; i++) {
    const ms = Date.UTC(2026, 0, 1) + rnd() * 365.25 * 86400000;
    const w = Solar.wall(ms);
    const back = Solar.utcFromWall(w.year, w.month, w.day, w.hour, w.minute, w.second);
    worst = Math.max(worst, Math.abs(back - (ms - (ms % 1000))));
  }
  ok('400 random instants', worst < 1000, `worst error ${worst.toFixed(0)} ms`);

  // Around the switches a wall time either happens twice (autumn, 01:xx on
  // 1 Nov) or never (spring, 02:xx on 8 Mar). Those have no single answer, so
  // they are skipped; everywhere else the mapping must be exact.
  let dstWorst = 0, folds = 0;
  for (const [mo, dd, hh] of [[3, 8, 2], [11, 1, 1]]) {
    for (let m = 0; m < 1440; m += 5) {
      const ms = Date.UTC(2026, mo - 1, dd, 8, 0) + m * MIN; // spans the switch in UTC
      const w = Solar.wall(ms);
      if (w.month === mo && w.day === dd && w.hour === hh) { folds++; continue; }
      const back = Solar.utcFromWall(w.year, w.month, w.day, w.hour, w.minute, w.second);
      dstWorst = Math.max(dstWorst, Math.abs(back - (ms - (ms % 1000))));
    }
  }
  ok('DST switch days, every 5 min', dstWorst < 1000, `worst error ${dstWorst.toFixed(0)} ms outside ${folds} repeated/skipped instants`);
  const a = Solar.wall(at(2026, 6, 21, 12)), b = Solar.wall(at(2026, 12, 21, 12));
  ok('zone abbreviation', a.tz === 'PDT' && b.tz === 'PST', `June -> ${a.tz}, December -> ${b.tz} (offsets ${a.offsetMin} / ${b.offsetMin} min)`);
}

// 2 -----------------------------------------------------------------------
console.log('\n2  Solar position sanity');
{
  let worstAlt = 0, worstAz = 0;
  for (let mo = 1; mo <= 12; mo++) {
    const noon = Solar.eventsUTC(at(2026, mo, 15, 12)).noon;
    const p = Solar.position(noon);
    worstAlt = Math.max(worstAlt, Math.abs(p.altitudeGeom - (90 - SITE.lat + p.declination)));
    let dAz = Math.abs(((p.azimuth - 180 + 540) % 360) - 180);
    worstAz = Math.max(worstAz, dAz);
  }
  ok('noon altitude = 90 - lat + decl', worstAlt < 0.02, `worst ${worstAlt.toExponential(1)}°`);
  ok('noon azimuth ~ 180°', worstAz < 0.02, `worst ${worstAz.toExponential(1)}°`);

  const eq = at(2026, 3, 20, 12), ev = Solar.eventsUTC(eq);
  const riseAz = Solar.position(ev.rise).azimuth, setAz = Solar.position(ev.set).azimuth;
  ok('equinox rises ~ east, sets ~ west', Math.abs(riseAz - 90) < 1.2 && Math.abs(setAz - 270) < 1.2, `${riseAz.toFixed(2)}° / ${setAz.toFixed(2)}°`);

  let maxD = -99, minD = 99;
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 6 * 3600 * 1000) {
    const d = Solar.position(t).declination;
    maxD = Math.max(maxD, d); minD = Math.min(minD, d);
  }
  ok('declination +/- 23.44°', Math.abs(maxD - 23.44) < 0.02 && Math.abs(minD + 23.44) < 0.02, `${maxD.toFixed(2)}° / ${minD.toFixed(2)}°`);

  const js = Solar.juneSolstice(2026), ds = Solar.decemberSolstice(2026);
  ok('solstices land in June / December', Solar.wall(js).month === 6 && Solar.wall(ds).month === 12, `June: ${clock(js)}  December: ${clock(ds)}`);
  const noonJun = Solar.position(Solar.eventsUTC(js).noon).altitudeGeom;
  ok('solstice noon altitude 72.85°', Math.abs(noonJun - 72.85) < 0.03, `${noonJun.toFixed(2)}°`);
}

// 3 -----------------------------------------------------------------------
console.log('\n3  Sunrise / solar noon / sunset at the bridge (local clock)');
{
  const rows = [['equinox', 2026, 3, 20], ['June solstice', 2026, 6, 21], ['equinox', 2026, 9, 23], ['December solstice', 2026, 12, 21]];
  let ref = null;
  try {
    const q = async (y, m, d) => {
      const url = `https://api.sunrise-sunset.org/json?lat=${SITE.lat}&lng=${SITE.lon}&date=${y}-${pad(m)}-${pad(d)}&formatted=0`;
      const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
      const j = await r.json();
      return j.status === 'OK' ? j.results : null;
    };
    const out = [];
    for (const [, y, m, d] of rows) out.push(await q(y, m, d));
    ref = out;
  } catch { ref = null; }

  // timeanddate.com, "Sunrise and sunset in Redding" for 2026 (times to the minute):
  const almanac = {
    '2026-06-21': ['05:39', '13:11', '20:43'],
    '2026-12-21': ['07:30', '12:08', '16:46'],
  };
  rows.forEach(([name, y, m, d]) => {
    const refMin = almanac[`${y}-${pad(m)}-${pad(d)}`];
    if (!refMin) return;
    const ev = Solar.eventsUTC(at(y, m, d, 12));
    const mine = [ev.rise, ev.noon, ev.set].map(clock);
    const delta = mine.map((t, i) => { const [hh, mm] = refMin[i].split(':').map(Number); return Math.abs((Number(t.slice(0, 2)) + Number(t.slice(3, 5)) / 60) * 60 - (hh * 60 + mm)); });
    const worstA = Math.max(...delta);
    ok(`almanac ${y}-${pad(m)}-${pad(d)} rise/noon/set`, worstA < 1.01, `timeanddate ${refMin.join(' / ')} vs computed ${mine.map((t) => t.slice(0, 5)).join(' / ')} (worst ${worstA.toFixed(1)} min)`);
  });
  let worst = 0, compared = 0;
  rows.forEach(([name, y, m, d], i) => {
    const ev = Solar.eventsUTC(at(y, m, d, 12));
    const dayMin = (ev.set - ev.rise) / MIN;
    let note = '';
    if (ref && ref[i]) {
      const diff = (ours, iso) => Math.abs(ours - Date.parse(iso)) / MIN;
      const dR = diff(ev.rise, ref[i].sunrise), dN = diff(ev.noon, ref[i].solar_noon), dS = diff(ev.set, ref[i].sunset);
      worst = Math.max(worst, dR, dN, dS); compared++;
      note = `  | service: Δrise ${dR.toFixed(1)} min, Δnoon ${dN.toFixed(1)} min, Δset ${dS.toFixed(1)} min`;
    }
    console.log(`    ${name.padEnd(18)} ${y}-${pad(m)}-${pad(d)}   rise ${clock(ev.rise)}   noon ${clock(ev.noon)}   set ${clock(ev.set)}   day ${hms(dayMin / 60)}${note}`);
  });
  if (compared) ok('against api.sunrise-sunset.org', worst < 1.6, `worst difference ${worst.toFixed(2)} min over ${compared} days`);
  else console.log('    (independent service unreachable — compare the lines above with an almanac by hand)');
  ok('day length 21 Jun ~ 15h05m, 21 Dec ~ 9h16m', (() => {
    const a = (Solar.eventsUTC(at(2026, 6, 21, 12)).set - Solar.eventsUTC(at(2026, 6, 21, 12)).rise) / MIN;
    const b = (Solar.eventsUTC(at(2026, 12, 21, 12)).set - Solar.eventsUTC(at(2026, 12, 21, 12)).rise) / MIN;
    return Math.abs(a - 904.8) < 2 && Math.abs(b - 555.8) < 2;
  })(), '');
}

// 4 -----------------------------------------------------------------------
console.log('\n4  The shadow of the tip on 21 June (flat ground at the foot)');
{
  const curve = Solar.dialCurve(flat, 2026, 1);
  let speeds = [];
  console.log('    PDT      x (ft)   north (ft)   from foot (ft)   bearing     sun alt    tip speed');
  for (const h of [9, 10, 11, 12, 13, 14, 15, 16, 17]) {
    const ms = at(2026, 6, 21, h);
    const s = Solar.tipShadow(ms, flat);
    if (!s.point) continue;
    const sp = Solar.tipSpeed(ms, flat, 2);
    if (h >= 11 && h <= 15) speeds.push(sp);
    const mark = h >= 11 && h <= 15 ? '  <- dial' : '';
    console.log(`    ${pad(h)}:00  ${(s.point.x - FOOT.x) / FT > 0 ? '+' : ''}${((s.point.x - FOOT.x) / FT).toFixed(0).padStart(7)}  ${((FOOT.z - s.point.z) / FT).toFixed(0).padStart(11)}  ${footFt(s.point).toFixed(0).padStart(15)}  ${Solar.bearingDeg(FOOT.x, FOOT.z, s.point.x, s.point.z).toFixed(1).padStart(9)}°  ${s.pos.altitude.toFixed(1).padStart(9)}°  ${(sp / FT).toFixed(2).padStart(9)} ft/min${mark}`);
  }
  const noon = Solar.tipShadow(Solar.eventsUTC(at(2026, 6, 21, 12)).noon, flat).point;
  ok('solstice-noon shadow 205-210 ft from the foot', footFt(noon) > 205 && footFt(noon) < 210, `${footFt(noon).toFixed(1)} ft`);
  ok('dial window 11-15 h lies within 200-215 ft', [11, 15].every((h) => { const p = Solar.tipShadow(at(2026, 6, 21, h), flat).point; const r = footFt(p); return r > 200 && r < 216; }), '');
  console.log(`    tip speed between 11:00 and 15:00: ${(Math.min(...speeds) / FT).toFixed(2)} - ${(Math.max(...speeds) / FT).toFixed(2)} ft/min (Turtle Bay says "about one foot per minute")`);
}

// 5 -----------------------------------------------------------------------
console.log('\n5  What the dial would read on other days at the same clock times');
{
  const curve = Solar.dialCurve(flat, 2026, 1);
  for (const [name, mo, d] of [['December solstice', 12, 21], ['equinox', 3, 20], ['May 1', 5, 1], ['June solstice', 6, 21], ['August 15', 8, 15]]) {
    const line = [11, 12, 13, 14, 15].map((h) => {
      const s = Solar.tipShadow(at(2026, mo, d, h), flat);
      const r = Solar.dialRead(s.point, curve);
      if (!r) return `${pad(h)}: --`;
      const errMin = (r.hour - h) * 60;
      return `${pad(h)}: ${errMin >= 0 ? '+' : ''}${errMin.toFixed(0).padStart(3)} min, ${(r.offset / FT).toFixed(0).padStart(4)} ft off`;
    });
    console.log(`    ${name.padEnd(18)} ${line.join('  |  ')}`);
  }
}

// 6 -----------------------------------------------------------------------
console.log('\n6  Stays');
{
  let sum = 0, minL = 1e9, maxL = 0;
  for (let i = 0; i < 14; i++) {
    const dz = 5 + 6.0 * i + 0.14 * i * i;
    const s = 12 + 51 * Math.pow(i / 13, 0.8);
    const a = Math.PI / 180 * Solar.PYLON.angleDeg;
    const ay = FOOT.y + s * Math.sin(a), az = FOOT.z - s * Math.cos(a);
    const L = Math.hypot(ay - 6.8, dz - az);
    sum += L; minL = Math.min(minL, L); maxL = Math.max(maxL, L);
  }
  ok('14 stays, 45 ft to 520 ft long', minL > 13.5 && maxL < 158.5, `${(minL / FT).toFixed(0)} - ${(maxL / FT).toFixed(0)} ft`);
  ok('free length 85-92 % of the 4,342 ft of cable', sum > 0.85 * Solar.PYLON.cableTotalM && sum < 0.92 * Solar.PYLON.cableTotalM, `${(sum / FT).toFixed(0)} ft of ${Solar.PYLON.cableTotalM / FT} ft`);
}

console.log(`\n${failures ? `${failures} check(s) FAILED` : 'all checks passed'}\n`);
process.exit(failures ? 1 : 0);
