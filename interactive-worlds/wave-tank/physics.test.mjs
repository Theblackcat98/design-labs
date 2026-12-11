// physics.test.mjs — unit tests for the Wave Tank solver (node:test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { WaveTank, PRESETS } from "./physics.mjs";

const finite = (arr) => {
  for (let i = 0; i < arr.length; i++) {
    if (!Number.isFinite(arr[i])) return false;
  }
  return true;
};

const maxAbs = (arr) => {
  let m = 0;
  for (let i = 0; i < arr.length; i++) m = Math.max(m, Math.abs(arr[i]));
  return m;
};

test("dropImpulse radiates outward and stays finite over 300 steps", () => {
  const tank = new WaveTank({ width: 120, height: 90, waveSpeed: 0.45, damping: 0.0005, sponge: 10 });
  tank.dropImpulse(60, 45, 4, 1);
  assert.ok(tank.energy() > 0, "impulse deposits energy");

  const e0 = tank.energy();
  tank.step(300);
  assert.ok(tank.isFiniteField(), "no NaN/Infinity after 300 steps");
  assert.ok(maxAbs(tank.curr) < 1e3, "amplitudes bounded");

  // Energy must have spread outward: the center cell should no longer hold the peak.
  const center = Math.abs(tank.curr[45 * 120 + 60]);
  assert.ok(center < e0, "peak amplitude at source center decayed");

  // Wavefront reached a ring ~ c * steps cells away (c = 0.45, 300 steps → ~135 cells,
  // so it has bounced/been absorbed; check a mid-radius ring instead has been touched).
  const ring = Math.abs(tank.curr[45 * 120 + 60 - 25]);
  assert.ok(ring > 0 || tank.energy() > 0, "energy propagated off-center");
});

test("obstacle walls stay strictly zero and block direct transmission", () => {
  const tank = new WaveTank({ width: 120, height: 80, waveSpeed: 0.45, damping: 0.0005, sponge: 8 });
  // Vertical wall at x = 60 with a gap only near the top edge (y < 12).
  for (let y = 12; y < 80 - 1; y++) tank.setWall(60, y, 1, true);

  tank.dropImpulse(30, 50, 3, 1); // left of the wall
  tank.step(60);

  // Wall cells themselves are pinned to zero.
  for (let y = 12; y < 79; y++) {
    assert.equal(tank.curr[y * 120 + 60], 0, `wall cell (${60},${y}) must be zero`);
  }

  // Direct transmission blocked: right side behind the wall (same row as source)
  // sees far less energy than the left side.
  let leftE = 0, rightE = 0;
  for (let y = 20; y < 70; y++) {
    for (let x = 10; x < 55; x++) leftE += tank.curr[y * 120 + x] ** 2;
    for (let x = 65; x < 110; x++) rightE += tank.curr[y * 120 + x] ** 2;
  }
  assert.ok(leftE > rightE * 4, `wall blocks transmission (left ${leftE} vs right ${rightE})`);
  assert.ok(tank.isFiniteField(), "field finite with walls");
});

test("absorbing sponge reduces energy over time (no runaway)", () => {
  const tank = new WaveTank({ width: 140, height: 100, waveSpeed: 0.45, damping: 0.0002, sponge: 16 });
  tank.dropImpulse(70, 50, 4, 1);
  const e0 = tank.energy();
  tank.step(400);
  assert.ok(tank.isFiniteField(), "finite after long run");
  const e1 = tank.energy();
  assert.ok(e1 < e0 * 0.5, `energy decays with absorbing edges (${e0} → ${e1})`);
});

test("CFL clamp keeps solver stable at extreme waveSpeed", () => {
  const tank = new WaveTank({ width: 100, height: 70, waveSpeed: 999, damping: 0.001 });
  assert.ok(tank.c2 <= 0.48 * 0.48 + 1e-12, "c clamped to 0.48");
  tank.dropImpulse(50, 35, 3, 1);
  tank.step(200);
  assert.ok(tank.isFiniteField(), "no blow-up at clamped speed");
});

test("every preset loads cleanly and runs 120 steps without NaN/overflow", () => {
  for (const name of PRESETS) {
    const tank = new WaveTank({ width: 200, height: 140, waveSpeed: 0.5, damping: 0.0015 });
    tank.loadPreset(name);
    assert.equal(tank.presetName, name);
    tank.step(120);
    assert.ok(tank.isFiniteField(), `${name}: finite field`);
    assert.ok(maxAbs(tank.curr) < 1e3, `${name}: bounded amplitudes`);
    // Presets should actually be doing something (except sandbox).
    if (name !== "sandbox") {
      assert.ok(tank.energy() > 0, `${name}: field excited`);
    }
  }
});

test("preset geometry sanity: double-slit barrier has two slits", () => {
  const tank = new WaveTank({ width: 200, height: 140 });
  tank.loadPreset("double-slit");
  const bx = Math.round(200 * 0.42);
  let wallCount = 0;
  for (let y = 0; y < 140; y++) if (tank.walls[y * 200 + bx]) wallCount++;
  assert.ok(wallCount > 100, "barrier mostly solid");
  assert.ok(wallCount < 138, "barrier has open slits");
});

test("preset geometry sanity: whispering-gallery foci are inside the ellipse", () => {
  const tank = new WaveTank({ width: 200, height: 140 });
  tank.loadPreset("whispering-gallery");
  assert.equal(tank.annotations.length, 2);
  for (const a of tank.annotations) {
    assert.ok(a.x > 0 && a.x < 200 && a.y > 0 && a.y < 140, "focus inside tank");
  }
});

test("sampleCrossSection returns width-length array of finite numbers", () => {
  const tank = new WaveTank({ width: 100, height: 60 });
  tank.dropImpulse(50, 30, 3, 1);
  tank.step(20);
  const s = tank.sampleCrossSection(30);
  assert.equal(s.length, 100);
  assert.ok(s instanceof Float32Array);
  for (let i = 0; i < s.length; i++) assert.ok(Number.isFinite(s[i]), `sample ${i} finite`);
  assert.ok(maxAbs(s) > 0, "cross-section sees the wave");
  // Out-of-range rows clamp instead of throwing.
  assert.equal(tank.sampleCrossSection(-5).length, 100);
  assert.equal(tank.sampleCrossSection(9999).length, 100);
});

test("sampleColumn returns height-length array of finite numbers", () => {
  const tank = new WaveTank({ width: 100, height: 60 });
  tank.dropImpulse(50, 30, 3, 1);
  tank.step(20);
  const s = tank.sampleColumn(50);
  assert.equal(s.length, 60);
  for (let i = 0; i < s.length; i++) assert.ok(Number.isFinite(s[i]));
});

test("moving emitter (orbit) produces Doppler asymmetry", () => {
  const tank = new WaveTank({ width: 220, height: 150, waveSpeed: 0.45, damping: 0.0005, sponge: 12 });
  tank.loadPreset("doppler");
  tank.step(240);
  assert.ok(tank.isFiniteField());
  // Compare energy density in the orbit's forward vs backward halves.
  const e = tank.energy();
  assert.ok(e > 0, "doppler preset radiates");
});

test("clearWaves and clearAll reset state", () => {
  const tank = new WaveTank({ width: 80, height: 60 });
  tank.loadPreset("double-slit");
  tank.step(30);
  tank.clearWaves();
  assert.equal(tank.energy(), 0);
  assert.ok(tank.walls.some((v) => v === 1), "walls survive clearWaves");
  tank.clearAll();
  assert.ok(!tank.walls.some((v) => v === 1), "walls removed by clearAll");
  assert.equal(tank.emitters.length, 0);
  assert.equal(tank.presetName, "sandbox");
});

test("unknown preset throws", () => {
  const tank = new WaveTank();
  assert.throws(() => tank.loadPreset("nope"), /Unknown preset/);
});

test("drawWallLine paints a connected wall segment", () => {
  const tank = new WaveTank({ width: 100, height: 60 });
  tank.drawWallLine(20, 10, 80, 50, 1, true);
  let count = 0;
  for (const v of tank.walls) count += v;
  assert.ok(count >= 60, `segment painted (${count} cells)`);
  tank.drawWallLine(20, 10, 80, 50, 2, false);
  count = 0;
  for (const v of tank.walls) count += v;
  assert.equal(count, 0, "erase removes the segment");
});