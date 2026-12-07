/* ============================================================================
   AURELIA · a clockwork orrery
   A brass-and-glass planetary instrument, rendered with Three.js.
   No build step, no external assets.
   ========================================================================= */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const UP = new THREE.Vector3(0, 1, 0);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  // ------------------------------------------------------------------ data
  const BODIES = {
    sol: {
      name: 'Sol',
      kind: 'G-type star',
      focus: 2.9,
      data: [['Radius', '0.46 u'], ['Surface', '5,780 K'], ['Rotation', '27.4 d']],
      note: 'The still point of the instrument. Every orbit is measured from its light, and every ring answers to it.'
    },
    vesper: {
      name: 'Vesper',
      kind: 'Ember world',
      focus: 2.0,
      data: [['Orbit', '1.05 u'], ['Period', '88 d'], ['Inclination', '4.0°']],
      note: 'A quick, warm body that never wanders far from the star. Its surface is a slow tide of copper glass.'
    },
    halcyon: {
      name: 'Halcyon',
      kind: 'Glass world · 1 moon',
      focus: 2.1,
      data: [['Orbit', '1.62 u'], ['Period', '214 d'], ['Inclination', '−2.4°']],
      note: 'A pale sphere with a single attendant, Thalassa. Light passes through its shell and leaves a blue shadow on the brass.'
    },
    morrow: {
      name: 'Morrow',
      kind: 'Ringed world',
      focus: 2.2,
      data: [['Orbit', '2.20 u'], ['Period', '431 d'], ['Inclination', '6.5°']],
      note: 'The outer body, wearing a thin ring of ice and one long shadow. It turns the slowest and remembers the most.'
    }
  };

  const PLANETS = [
    { id: 'vesper', orbit: 1.05, radius: 0.125, speed: 0.34, tilt: 4.0, phase: 0.6, spin: 0.9 },
    { id: 'halcyon', orbit: 1.62, radius: 0.165, speed: 0.21, tilt: -2.4, phase: 3.6, spin: 0.5, moon: true },
    { id: 'morrow', orbit: 2.20, radius: 0.145, speed: 0.13, tilt: 6.5, phase: 5.2, spin: 0.35, ring: true }
  ];

  const THEMES = {
    light: {
      env: { top: '#ffffff', mid: '#f3ede4', bottom: '#dde4ee', warm: '#ffd9a8', cool: '#c3d8ff' },
      exposure: 0.96, envIntensity: 0.32,
      brass: 0x6f4a1c, brassDeep: 0x3a270e, steel: 0x464d57,
      orbit: 0x5f5138, orbitOpacity: 0.68,
      trail: 0x9a5514, trailOpacity: 0.55, trailBlending: THREE.NormalBlending,
      starTint: 0x34383f, starOpacity: 0.8, starBlending: THREE.NormalBlending,
      sunCore: 0xffb45e, sunEmissive: 0xff6200, sunEmissiveIntensity: 2.1,
      sunGlow: 0xff8524, sunGlowOpacity: 0.5, glowBlending: THREE.NormalBlending,
      planet: { vesper: 0xb03d12, halcyon: 0x14528f, morrow: 0x4b3390 },
      planetGlow: 0.18, planetTransmission: 0.2,
      ring: 0x927343, dust: 0x7d5c30, dustOpacity: 0.24,
      shadowOpacity: 0.3, corona: 0xc46a16
    },
    dark: {
      env: { top: '#2b2417', mid: '#0e1522', bottom: '#05060a', warm: '#ff9a3d', cool: '#3d6bff' },
      exposure: 1.16, envIntensity: 1.0,
      brass: 0xd0a96c, brassDeep: 0x6d5533, steel: 0x8e99a8,
      orbit: 0xa08c64, orbitOpacity: 0.42,
      trail: 0xffb066, trailOpacity: 0.85, trailBlending: THREE.AdditiveBlending,
      starTint: 0xffffff, starOpacity: 1, starBlending: THREE.AdditiveBlending,
      sunCore: 0xffd9a0, sunEmissive: 0xff8a2a, sunEmissiveIntensity: 2.3,
      sunGlow: 0xff9d4d, sunGlowOpacity: 1.0, glowBlending: THREE.AdditiveBlending,
      planet: { vesper: 0xff8f66, halcyon: 0x7fc4ff, morrow: 0xb9a4ff },
      planetGlow: 0.55, planetTransmission: 0.7,
      ring: 0xcfc0a0, dust: 0xffd9a8, dustOpacity: 0.55,
      shadowOpacity: 0.5, corona: 0xffb066
    }
  };

  // ------------------------------------------------------------- dom refs
  const canvas = document.getElementById('scene');
  const loader = document.getElementById('loader');
  const loaderText = document.getElementById('loader-text');

  const ui = {
    play: document.getElementById('play'),
    speed: document.getElementById('speed'),
    speedOut: document.getElementById('speed-out'),
    trails: document.getElementById('trails'),
    labels: document.getElementById('labels-toggle'),
    sound: document.getElementById('sound'),
    theme: document.getElementById('theme'),
    info: document.getElementById('info'),
    infoKind: document.getElementById('info-kind'),
    infoName: document.getElementById('info-name'),
    infoData: document.getElementById('info-data'),
    infoNote: document.getElementById('info-note'),
    infoClose: document.getElementById('info-close'),
    infoBack: document.getElementById('info-back'),
    catalog: document.getElementById('catalog'),
    labelsLayer: document.getElementById('labels'),
    hint: document.getElementById('hint')
  };

  // ------------------------------------------------------------- renderer
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (error) {
    loaderText.textContent = 'WebGL is unavailable in this browser.';
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 220);

  // lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.32));

  const keyLight = new THREE.PointLight(0xffb066, 3.2, 30, 2);
  keyLight.position.set(0, 1.1, 0.4);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7fa8ff, 0.9);
  rimLight.position.set(-6, 4, -7);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xffffff, 0.45);
  fillLight.position.set(4, 7, 5);
  scene.add(fillLight);

  // ------------------------------------------------------------- utilities
  function hexToRgba(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ', ' + alpha + ')';
  }

  function radialBlob(ctx, x, y, r, hex, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexToRgba(hex, alpha));
    g.addColorStop(1, hexToRgba(hex, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function makeEnvTexture(palette) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, palette.env.top);
    grad.addColorStop(0.42, palette.env.mid);
    grad.addColorStop(1, palette.env.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);
    radialBlob(ctx, 780, 120, 340, palette.env.warm, 0.95);
    radialBlob(ctx, 220, 320, 380, palette.env.cool, 0.55);
    radialBlob(ctx, 520, 470, 320, palette.env.warm, 0.3);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeGlowTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.6)');
    g.addColorStop(0.52, 'rgba(255,255,255,0.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeShadowTexture() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.85)');
    g.addColorStop(0.35, 'rgba(0,0,0,0.42)');
    g.addColorStop(0.68, 'rgba(0,0,0,0.1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }

  function makeTextBandTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 2048, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = '500 19px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const line = 'A U R E L I A   ·   I N S T R U M E N T U M   O R B I S   ·   M M X X V I   ·   ';
    ctx.fillText(line + line, 1024, 34);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  // ------------------------------------------------------------- environment
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMaps = {};
  ['light', 'dark'].forEach((name) => {
    const tex = makeEnvTexture(THEMES[name]);
    envMaps[name] = pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
  });
  pmrem.dispose();

  // ------------------------------------------------------------- materials
  const glowTexture = makeGlowTexture();

  const mat = {
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a36a, metalness: 0.92, roughness: 0.32 }),
    brassDeep: new THREE.MeshStandardMaterial({ color: 0x6d5533, metalness: 0.86, roughness: 0.55 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x8e99a8, metalness: 1, roughness: 0.28 }),
    orbit: new THREE.MeshBasicMaterial({ color: 0xa08c64, transparent: true, opacity: 0.38, depthWrite: false }),
    sunCore: new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff8a2a, emissiveIntensity: 1.9, roughness: 0.42, metalness: 0 }),
    sunShell: new THREE.MeshPhysicalMaterial({
      color: 0xffe2b8, metalness: 0, roughness: 0.06, transmission: 0.92,
      thickness: 0.7, ior: 1.45, clearcoat: 1, clearcoatRoughness: 0.08,
      transparent: true, opacity: 0.95
    }),
    corona: new THREE.MeshBasicMaterial({ color: 0xffb066, transparent: true, opacity: 0.7, depthWrite: false }),
    ring: new THREE.MeshStandardMaterial({ color: 0xcfc0a0, metalness: 0.5, roughness: 0.38, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
    moon: new THREE.MeshStandardMaterial({ color: 0xd8d4cc, metalness: 0.35, roughness: 0.5 }),
    planet: {
      vesper: new THREE.MeshStandardMaterial({ color: 0xff8f66, roughness: 0.4, metalness: 0.2, emissive: 0xff6a33, emissiveIntensity: 0.12 }),
      halcyon: new THREE.MeshPhysicalMaterial({
        color: 0x7fc4ff, roughness: 0.1, metalness: 0.05, transmission: 0.7,
        thickness: 0.45, ior: 1.4, clearcoat: 0.7, clearcoatRoughness: 0.1, transparent: true
      }),
      morrow: new THREE.MeshStandardMaterial({ color: 0xb9a4ff, roughness: 0.3, metalness: 0.45 })
    }
  };

  const envMaterials = [
    mat.brass, mat.brassDeep, mat.steel, mat.sunCore, mat.ring, mat.moon,
    mat.planet.vesper, mat.planet.halcyon, mat.planet.morrow
  ];

  const trailMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffb066) },
      uOpacity: { value: 0.8 }
    },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'void main() {',
      '  float a = pow(vUv.x, 2.4) * uOpacity;',
      '  gl_FragColor = vec4(uColor, a);',
      '}'
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });

  // ---------------------------------------------------------------- orrery
  const orrery = new THREE.Group();
  orrery.position.y = 0.1;
  scene.add(orrery);

  const CENTER = new THREE.Vector3(0, 0.35, 0);

  const pickables = [];
  const planetNodes = [];
  const labelItems = [];
  const planetGlows = [];
  const trailMeshes = [];

  // --- sun -----------------------------------------------------------------
  const sunGroup = new THREE.Group();
  sunGroup.position.copy(CENTER);
  orrery.add(sunGroup);

  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 48, 32), mat.sunCore);
  sunCore.userData.body = 'sol';
  sunGroup.add(sunCore);
  pickables.push(sunCore);

  const sunShell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 64, 48), mat.sunShell);
  sunShell.userData.body = 'sol';
  sunGroup.add(sunShell);
  pickables.push(sunShell);

  const sunGlowMat = new THREE.SpriteMaterial({
    map: glowTexture, color: 0xff9d4d, transparent: true, opacity: 0.9,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  const sunGlow = new THREE.Sprite(sunGlowMat);
  sunGlow.scale.setScalar(2.6);
  sunGroup.add(sunGlow);

  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, color: 0xff9d4d, transparent: true, opacity: 0.3,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  sunHalo.scale.setScalar(5.4);
  sunGroup.add(sunHalo);

  const corona = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.006, 5, 160), mat.corona);
  corona.rotation.x = 1.15;
  sunGroup.add(corona);

  // --- column and dial -----------------------------------------------------
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.055, 1.66, 24), mat.brass);
  column.position.y = -0.48;
  orrery.add(column);

  [-1.0, -0.45, 0.05, 0.26].forEach((y) => {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.035, 24), mat.brass);
    collar.position.y = y;
    orrery.add(collar);
  });

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.17, 32), mat.brass);
  hub.position.copy(CENTER);
  orrery.add(hub);

  const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16), mat.brassDeep);
  hubCap.position.copy(CENTER).y += 0.12;
  orrery.add(hubCap);

  const dial = new THREE.Group();
  dial.position.y = -1.35;
  orrery.add(dial);

  const dialDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.5, 0.075, 128), mat.brassDeep);
  dial.add(dialDisc);

  const dialRim = new THREE.Mesh(new THREE.TorusGeometry(2.49, 0.022, 8, 200), mat.brass);
  dialRim.rotation.x = Math.PI / 2;
  dialRim.position.y = 0.015;
  dial.add(dialRim);

  [2.28, 1.95, 1.55, 1.25].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0055, 5, 200), mat.orbit);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.043;
    dial.add(ring);
  });

  // engraved ticks
  (function buildTicks() {
    const count = 120;
    const geo = new THREE.BoxGeometry(0.07, 0.008, 0.012);
    const ticks = new THREE.InstancedMesh(geo, mat.brass, count);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU;
      const major = i % 10 === 0;
      pos.set(Math.cos(a) * 2.19, 0.048, Math.sin(a) * 2.19);
      q.setFromAxisAngle(UP, -a);
      scale.set(major ? 1.9 : 1, 1, major ? 1.4 : 1);
      m.compose(pos, q, scale);
      ticks.setMatrixAt(i, m);
    }
    ticks.instanceMatrix.needsUpdate = true;
    dial.add(ticks);

    const beadGeo = new THREE.SphereGeometry(0.011, 10, 8);
    const beads = new THREE.InstancedMesh(beadGeo, mat.brass, 60);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      pos.set(Math.cos(a) * 2.36, 0.05, Math.sin(a) * 2.36);
      q.identity();
      scale.set(1, 1, 1);
      m.compose(pos, q, scale);
      beads.setMatrixAt(i, m);
    }
    beads.instanceMatrix.needsUpdate = true;
    dial.add(beads);
  })();

  // engraved text band on the rim
  const bandMat = new THREE.MeshBasicMaterial({
    map: makeTextBandTexture(), color: 0xc9a36a, transparent: true,
    depthWrite: false, side: THREE.DoubleSide
  });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.505, 2.505, 0.05, 160, 1, true), bandMat);
  dial.add(band);

  // needle
  const needle = new THREE.Group();
  needle.position.y = 0.062;
  dial.add(needle);

  const needleBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.01, 0.016), mat.brass);
  needleBar.position.x = 0.75;
  needle.add(needleBar);

  const needleTip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.11, 4), mat.brass);
  needleTip.rotation.z = -Math.PI / 2;
  needleTip.position.x = 1.55;
  needle.add(needleTip);

  const needleHub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.025, 24), mat.brass);
  needle.add(needleHub);

  // gears
  function makeGear(radius, teeth, thickness, toothDepth) {
    const group = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 48), mat.brass);
    group.add(disc);
    const toothGeo = new THREE.BoxGeometry(toothDepth * 0.7, thickness * 0.92, toothDepth * 1.5);
    const inst = new THREE.InstancedMesh(toothGeo, mat.brass, teeth);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * TAU;
      pos.set(Math.cos(a) * (radius + toothDepth * 0.3), 0, Math.sin(a) * (radius + toothDepth * 0.3));
      q.setFromAxisAngle(UP, Math.PI / 2 - a);
      m.compose(pos, q, one);
      inst.setMatrixAt(i, m);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, thickness * 2.6, 20), mat.brassDeep);
    group.add(cap);
    return group;
  }

  const gearA = makeGear(0.3, 18, 0.05, 0.09);
  gearA.position.y = 0.05;
  dial.add(gearA);

  const gearB = makeGear(0.14, 10, 0.04, 0.07);
  gearB.position.set(0.47, 0.05, 0.1);
  dial.add(gearB);

  // pedestal
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.6, 0.3, 96), mat.brassDeep);
  pedestal.position.y = -0.19;
  dial.add(pedestal);

  const pedestalRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.018, 8, 160), mat.brass);
  pedestalRing.rotation.x = Math.PI / 2;
  pedestalRing.position.y = -0.34;
  dial.add(pedestalRing);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.05, 0.09, 96), mat.brassDeep);
  foot.position.y = -0.405;
  dial.add(foot);

  const footRing = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.012, 6, 160), mat.brass);
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = -0.44;
  dial.add(footRing);

  // contact shadow
  const shadowMat = new THREE.MeshBasicMaterial({
    map: makeShadowTexture(), transparent: true, opacity: 0.5, depthWrite: false
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -1.82;
  orrery.add(contactShadow);

  // --- armillary rings -----------------------------------------------------
  const armillary = new THREE.Group();
  armillary.position.copy(CENTER);
  orrery.add(armillary);

  const meridian = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.011, 6, 220), mat.brass);
  meridian.rotation.y = 0.42;
  armillary.add(meridian);

  const meridian2 = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.008, 6, 200), mat.steel);
  meridian2.rotation.set(0.34, 1.3, 0.2);
  armillary.add(meridian2);

  // --- planets -------------------------------------------------------------
  const orbitalRoot = new THREE.Group();
  orbitalRoot.position.copy(CENTER);
  orrery.add(orbitalRoot);

  const TRAIL_ARC = 1.15;

  PLANETS.forEach((def) => {
    const plane = new THREE.Group();
    plane.rotation.z = THREE.MathUtils.degToRad(def.tilt);
    orbitalRoot.add(plane);

    const orbit = new THREE.Mesh(new THREE.TorusGeometry(def.orbit, 0.0055, 5, 280), mat.orbit);
    orbit.rotation.x = Math.PI / 2;
    plane.add(orbit);

    const arm = new THREE.Group();
    arm.rotation.y = def.phase;
    plane.add(arm);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, def.orbit, 8), mat.brass);
    rod.rotation.z = -Math.PI / 2;
    rod.position.x = def.orbit / 2;
    arm.add(rod);

    const planetGroup = new THREE.Group();
    planetGroup.position.x = def.orbit;
    arm.add(planetGroup);

    const planet = new THREE.Mesh(new THREE.SphereGeometry(def.radius, 40, 28), mat.planet[def.id]);
    planet.userData.body = def.id;
    planetGroup.add(planet);
    pickables.push(planet);

    const collar = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), mat.brass);
    collar.position.x = -0.06;
    planetGroup.add(collar);

    const glowMat = new THREE.SpriteMaterial({
      map: glowTexture, color: THEMES.dark.planet[def.id], transparent: true,
      opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.setScalar(def.radius * 6);
    planetGroup.add(glow);
    planetGlows.push({ sprite: glow, id: def.id });

    let moonPivot = null;
    if (def.moon) {
      const moonPlane = new THREE.Group();
      moonPlane.rotation.x = 0.42;
      planetGroup.add(moonPlane);

      const moonPath = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.0026, 4, 96), mat.orbit);
      moonPath.rotation.x = Math.PI / 2;
      moonPlane.add(moonPath);

      moonPivot = new THREE.Group();
      moonPlane.add(moonPivot);

      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 14), mat.moon);
      moon.position.x = 0.3;
      moon.userData.body = def.id;
      moonPivot.add(moon);
      pickables.push(moon);
    }

    if (def.ring) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(def.radius * 1.55, def.radius * 2.5, 96), mat.ring);
      ring.rotation.x = -Math.PI / 2 + 0.38;
      ring.rotation.z = 0.16;
      planetGroup.add(ring);
    }

    // comet trail, trailing behind the arm
    const trailPivot = new THREE.Group();
    trailPivot.rotation.y = -TRAIL_ARC;
    arm.add(trailPivot);

    const trail = new THREE.Mesh(
      new THREE.TorusGeometry(def.orbit, 0.006, 5, 96, TRAIL_ARC),
      trailMat
    );
    trail.rotation.x = Math.PI / 2;
    trailPivot.add(trail);
    trailMeshes.push(trail);

    planetNodes.push({ def, plane, arm, planetGroup, planet, moonPivot });
  });

  // --- stars ---------------------------------------------------------------
  const STAR_COUNT = 1500;
  const starPositions = new Float32Array(STAR_COUNT * 3);
  const starSizes = new Float32Array(STAR_COUNT);
  const starPhases = new Float32Array(STAR_COUNT);
  const starColors = new Float32Array(STAR_COUNT * 3);
  const starColor = new THREE.Color();

  for (let i = 0; i < STAR_COUNT; i++) {
    const radius = 22 + Math.random() * 30;
    const u = Math.random() * 2 - 1;
    const theta = Math.random() * TAU;
    const s = Math.sqrt(1 - u * u);
    starPositions[i * 3] = Math.cos(theta) * s * radius;
    starPositions[i * 3 + 1] = u * radius * 0.78;
    starPositions[i * 3 + 2] = Math.sin(theta) * s * radius;
    starSizes[i] = 0.6 + Math.pow(Math.random(), 3) * 2.6;
    starPhases[i] = Math.random() * TAU;
    starColor.setHSL(0.55 + Math.random() * 0.12, 0.38, 0.72 + Math.random() * 0.2);
    starColors[i * 3] = starColor.r;
    starColors[i * 3 + 1] = starColor.g;
    starColors[i * 3 + 2] = starColor.b;
  }

  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starGeometry.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
  starGeometry.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(0xffffff) },
      uOpacity: { value: 1 },
      uPixelRatio: { value: renderer.getPixelRatio() }
    },
    vertexShader: [
      'attribute float aSize;',
      'attribute float aPhase;',
      'attribute vec3 aColor;',
      'uniform float uTime;',
      'uniform float uPixelRatio;',
      'varying float vAlpha;',
      'varying vec3 vColor;',
      'void main() {',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  gl_Position = projectionMatrix * mv;',
      '  gl_PointSize = aSize * uPixelRatio * (55.0 / max(-mv.z, 1.0));',
      '  vAlpha = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 0.7 + aPhase));',
      '  vColor = aColor;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uTint;',
      'uniform float uOpacity;',
      'varying float vAlpha;',
      'varying vec3 vColor;',
      'void main() {',
      '  float d = length(gl_PointCoord - 0.5);',
      '  float a = smoothstep(0.5, 0.05, d) * vAlpha * uOpacity;',
      '  if (a < 0.01) discard;',
      '  gl_FragColor = vec4(vColor * uTint, a);',
      '}'
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const stars = new THREE.Points(starGeometry, starMat);
  scene.add(stars);

  // --- dust ----------------------------------------------------------------
  const DUST_COUNT = 240;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  for (let i = 0; i < DUST_COUNT; i++) {
    const r = Math.pow(Math.random(), 0.6) * 3.4;
    const theta = Math.random() * TAU;
    const phi = Math.acos(Math.random() * 2 - 1);
    dustPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    dustPositions[i * 3 + 1] = Math.cos(phi) * r * 0.7;
    dustPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xffd9a8, size: 0.018, transparent: true, opacity: 0.55,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  });
  const dust = new THREE.Points(dustGeometry, dustMat);
  dust.position.copy(CENTER);
  orrery.add(dust);

  // ------------------------------------------------------------------- ui
  const catalogButtons = new Map();
  ['sol', 'vesper', 'halcyon', 'morrow'].forEach((id) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.body = id;
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<span class="dot" data-body="' + id + '" aria-hidden="true"></span>' + BODIES[id].name;
    btn.addEventListener('click', () => selectBody(focusedId === id ? null : id));
    ui.catalog.appendChild(btn);
    catalogButtons.set(id, btn);
  });

  labelItems.push({ id: 'sol', anchor: sunGroup, el: makeLabel('sol') });
  planetNodes.forEach((node) => {
    labelItems.push({ id: node.def.id, anchor: node.planetGroup, el: makeLabel(node.def.id) });
  });

  function makeLabel(id) {
    const el = document.createElement('span');
    el.className = 'body-label';
    el.innerHTML = '<span class="dot" aria-hidden="true"></span>' + BODIES[id].name;
    ui.labelsLayer.appendChild(el);
    return el;
  }

  // ---------------------------------------------------------------- state
  const DEFAULT_VIEW = { theta: 0.72, phi: 1.12, radius: 5.9, target: new THREE.Vector3(0, -0.12, 0) };
  const cam = {
    theta: 1.0,
    phi: 1.26,
    radius: reduceMotion ? DEFAULT_VIEW.radius : 15,
    target: DEFAULT_VIEW.target.clone(),
    gTheta: DEFAULT_VIEW.theta,
    gPhi: DEFAULT_VIEW.phi,
    gRadius: DEFAULT_VIEW.radius,
    gTarget: DEFAULT_VIEW.target.clone()
  };

  let speed = 1;
  let paused = false;
  let soundOn = true;
  let trailsOn = true;
  let labelsOn = true;
  let focusedId = null;
  let hoveredId = null;
  let lastInteraction = performance.now();
  let theme = 'light';
  let simTime = 0;
  let elapsed = 0;
  let booted = false;

  const scaleTmp = new THREE.Vector3();
  const focusTmp = new THREE.Vector3();
  const labelTmp = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();

  // --------------------------------------------------------------- theme
  try {
    const saved = localStorage.getItem('aurelia.theme');
    if (saved === 'dark' || saved === 'light') theme = saved;
  } catch (e) { /* storage can be unavailable */ }

  const themeFromUrl = new URLSearchParams(window.location.search).get('theme');
  if (themeFromUrl === 'dark' || themeFromUrl === 'light') theme = themeFromUrl;

  function applyTheme(name, persist) {
    theme = name;
    document.documentElement.dataset.theme = name;
    const p = THEMES[name];

    scene.environment = envMaps[name];
    scene.background = null;
    renderer.toneMappingExposure = p.exposure;
    envMaterials.forEach((material) => { material.envMapIntensity = p.envIntensity; });

    const daylight = name === 'light';
    mat.brass.metalness = daylight ? 0.4 : 0.92;
    mat.brass.roughness = daylight ? 0.46 : 0.32;
    mat.brassDeep.metalness = daylight ? 0.28 : 0.86;
    mat.brassDeep.roughness = daylight ? 0.62 : 0.55;
    mat.steel.metalness = daylight ? 0.5 : 1;
    mat.planet.vesper.metalness = daylight ? 0.12 : 0.2;
    mat.planet.morrow.metalness = daylight ? 0.22 : 0.45;
    keyLight.intensity = daylight ? 2.1 : 3.2;
    rimLight.intensity = daylight ? 0.45 : 0.9;
    fillLight.intensity = daylight ? 0.28 : 0.45;

    mat.brass.color.setHex(p.brass);
    mat.brassDeep.color.setHex(p.brassDeep);
    mat.steel.color.setHex(p.steel);
    mat.orbit.color.setHex(p.orbit);
    mat.orbit.opacity = p.orbitOpacity;

    mat.sunCore.color.setHex(p.sunCore);
    mat.sunCore.emissive.setHex(p.sunEmissive);
    mat.sunCore.emissiveIntensity = p.sunEmissiveIntensity;

    mat.corona.color.setHex(p.corona);

    mat.ring.color.setHex(p.ring);

    mat.planet.vesper.color.setHex(p.planet.vesper);
    mat.planet.halcyon.color.setHex(p.planet.halcyon);
    mat.planet.halcyon.transmission = p.planetTransmission;
    mat.planet.morrow.color.setHex(p.planet.morrow);

    trailMat.uniforms.uColor.value.setHex(p.trail);
    trailMat.uniforms.uOpacity.value = p.trailOpacity;
    trailMat.blending = p.trailBlending;
    trailMat.needsUpdate = true;

    starMat.uniforms.uTint.value.setHex(p.starTint);
    starMat.uniforms.uOpacity.value = p.starOpacity;
    starMat.blending = p.starBlending;
    starMat.needsUpdate = true;

    sunGlowMat.color.setHex(p.sunGlow);
    sunGlowMat.opacity = p.sunGlowOpacity;
    sunGlowMat.blending = p.glowBlending;
    sunGlowMat.needsUpdate = true;

    sunHalo.material.color.setHex(p.sunGlow);
    sunHalo.material.opacity = p.sunGlowOpacity * 0.34;
    sunHalo.material.blending = p.glowBlending;
    sunHalo.material.needsUpdate = true;

    planetGlows.forEach((entry) => {
      entry.sprite.material.color.setHex(p.planet[entry.id]);
      entry.sprite.material.opacity = p.planetGlow;
      entry.sprite.material.blending = p.glowBlending;
      entry.sprite.material.needsUpdate = true;
    });

    dustMat.color.setHex(p.dust);
    dustMat.opacity = p.dustOpacity;

    shadowMat.opacity = p.shadowOpacity;
    bandMat.color.setHex(p.brass);

    keyLight.color.setHex(p.sunGlow);

    ui.theme.setAttribute('aria-label', name === 'dark' ? 'Switch to daylight' : 'Switch to nocturne');

    if (persist) {
      try { localStorage.setItem('aurelia.theme', name); } catch (e) { /* ignore */ }
    }
  }

  // ------------------------------------------------------------- selection
  function selectBody(id, options) {
    const opts = options || {};
    focusedId = id;

    if (id) {
      const body = BODIES[id];
      cam.gRadius = body.focus;
      cam.gPhi = clamp(cam.gPhi, 0.5, 1.45);

      ui.infoKind.textContent = body.kind;
      ui.infoName.textContent = body.name;
      ui.infoData.innerHTML = body.data.map((pair) =>
        '<div class="row"><dt>' + pair[0] + '</dt><dd>' + pair[1] + '</dd></div>'
      ).join('');
      ui.infoNote.textContent = body.note;
      ui.info.classList.add('is-open');
      ui.info.setAttribute('aria-hidden', 'false');
      ui.hint.textContent = 'Esc to return · Drag to orbit · Scroll to zoom';
      if (!opts.silent) chime(id);
    } else {
      cam.gRadius = DEFAULT_VIEW.radius;
      cam.gTarget.copy(DEFAULT_VIEW.target);
      ui.info.classList.remove('is-open');
      ui.info.setAttribute('aria-hidden', 'true');
      ui.hint.textContent = 'Drag to orbit · Scroll to zoom · Select a body';
    }

    catalogButtons.forEach((btn, key) => btn.setAttribute('aria-pressed', String(key === id)));
    labelItems.forEach((item) => item.el.classList.toggle('is-active', item.id === id));

    const base = window.location.pathname + window.location.search;
    try {
      window.history.replaceState(null, '', id ? base + '#' + id : base);
    } catch (e) { /* file:// can refuse history writes */ }
  }

  // ----------------------------------------------------------------- audio
  let audio = null;
  function chime(id) {
    if (!soundOn) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio = audio || new Ctx();
      if (audio.state === 'suspended') audio.resume();
      const base = { sol: 392, vesper: 587.33, halcyon: 493.88, morrow: 349.23 }[id] || 440;
      const now = audio.currentTime;
      [1, 1.5].forEach((mult, index) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = index ? 'triangle' : 'sine';
        osc.frequency.value = base * mult;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(index ? 0.018 : 0.05, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
        osc.connect(gain).connect(audio.destination);
        osc.start(now);
        osc.stop(now + 1.5);
      });
    } catch (e) { /* audio is a nicety, never a failure */ }
  }

  // ------------------------------------------------------------ interaction
  function markInteraction() {
    lastInteraction = performance.now();
  }

  function setHover(id) {
    if (hoveredId === id) return;
    hoveredId = id;
    canvas.style.cursor = id ? 'pointer' : '';
    labelItems.forEach((item) => item.el.classList.toggle('is-hover', item.id === id));
  }

  function pick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    for (let i = 0; i < hits.length; i++) {
      const id = hits[i].object.userData.body;
      if (id) return id;
    }
    return null;
  }

  const pointers = new Map();
  let drag = null;
  let pinchDistance = 0;

  function pointerSpread() {
    const list = Array.from(pointers.values());
    return Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
  }

  canvas.addEventListener('pointerdown', (event) => {
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      drag = { x: event.clientX, y: event.clientY, moved: 0 };
    } else if (pointers.size === 2) {
      pinchDistance = pointerSpread();
      drag = null;
    }
    markInteraction();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    if (pointers.size === 1 && drag) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      cam.gTheta -= dx * 0.0055;
      cam.gPhi = clamp(cam.gPhi - dy * 0.0045, 0.32, 2.05);
      markInteraction();
    } else if (pointers.size === 2) {
      const spread = pointerSpread();
      const delta = spread - pinchDistance;
      pinchDistance = spread;
      cam.gRadius = clamp(cam.gRadius * (1 - delta * 0.0035), 1.3, 18);
      markInteraction();
    } else {
      setHover(pick(event.clientX, event.clientY));
    }
  });

  function endPointer(event) {
    const wasDrag = drag;
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinchDistance = 0;

    if (wasDrag && wasDrag.moved < 8) {
      const id = pick(event.clientX, event.clientY);
      if (id) selectBody(id);
      else if (focusedId) selectBody(null);
    }

    if (pointers.size === 0) {
      drag = null;
    } else if (pointers.size === 1 && !drag) {
      // A pinch just ended; let the remaining finger keep orbiting.
      const rest = Array.from(pointers.values())[0];
      drag = { x: rest.x, y: rest.y, moved: 100 };
    }
    markInteraction();
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => setHover(null));

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    cam.gRadius = clamp(cam.gRadius * Math.exp(event.deltaY * 0.0012), 1.3, 18);
    markInteraction();
  }, { passive: false });

  // controls
  ui.play.addEventListener('click', () => {
    paused = !paused;
    ui.play.classList.toggle('is-paused', paused);
    ui.play.setAttribute('aria-label', paused ? 'Resume the orrery' : 'Pause the orrery');
  });

  ui.speed.addEventListener('input', () => {
    speed = parseFloat(ui.speed.value);
    ui.speedOut.value = speed.toFixed(2) + '×';
  });

  ui.trails.addEventListener('click', () => {
    trailsOn = !trailsOn;
    trailMeshes.forEach((mesh) => { mesh.visible = trailsOn; });
    ui.trails.setAttribute('aria-pressed', String(trailsOn));
  });

  ui.labels.addEventListener('click', () => {
    labelsOn = !labelsOn;
    ui.labelsLayer.classList.toggle('is-off', !labelsOn);
    ui.labels.setAttribute('aria-pressed', String(labelsOn));
  });

  ui.sound.addEventListener('click', () => {
    soundOn = !soundOn;
    ui.sound.classList.toggle('is-muted', !soundOn);
    ui.sound.setAttribute('aria-label', soundOn ? 'Mute chimes' : 'Unmute chimes');
    if (soundOn) chime('sol');
  });

  ui.theme.addEventListener('click', () => {
    applyTheme(theme === 'dark' ? 'light' : 'dark', true);
  });

  ui.infoClose.addEventListener('click', () => selectBody(null));
  ui.infoBack.addEventListener('click', () => selectBody(null));

  window.addEventListener('keydown', (event) => {
    const tag = event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      event.preventDefault();
      ui.play.click();
    } else if (key === 'escape') {
      selectBody(null);
    } else if (key === 'l') {
      ui.labels.click();
    } else if (key === 't') {
      ui.trails.click();
    } else if (key === 'd') {
      applyTheme(theme === 'dark' ? 'light' : 'dark', true);
    } else if (key === '1') {
      selectBody('sol');
    } else if (key === '2') {
      selectBody('vesper');
    } else if (key === '3') {
      selectBody('halcyon');
    } else if (key === '4') {
      selectBody('morrow');
    }
    markInteraction();
  });

  // --------------------------------------------------------------- camera
  function updateCamera(dt) {
    if (focusedId) {
      for (let i = 0; i < labelItems.length; i++) {
        if (labelItems[i].id === focusedId) {
          labelItems[i].anchor.getWorldPosition(focusTmp);
          cam.gTarget.copy(focusTmp);
          break;
        }
      }
    }

    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 4.2);
    cam.theta += (cam.gTheta - cam.theta) * k;
    cam.phi += (cam.gPhi - cam.phi) * k;
    cam.radius += (cam.gRadius - cam.radius) * k;
    cam.target.lerp(cam.gTarget, k);

    const sinPhi = Math.sin(cam.phi);
    camera.position.set(
      cam.target.x + cam.radius * sinPhi * Math.sin(cam.theta),
      cam.target.y + cam.radius * Math.cos(cam.phi),
      cam.target.z + cam.radius * sinPhi * Math.cos(cam.theta)
    );
    camera.lookAt(cam.target);
    camera.updateMatrixWorld();
  }

  // --------------------------------------------------------------- labels
  function updateLabels() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    for (let i = 0; i < labelItems.length; i++) {
      const item = labelItems[i];
      item.anchor.getWorldPosition(labelTmp);
      labelTmp.project(camera);
      const visible = labelTmp.z > -1 && labelTmp.z < 1;
      const x = (labelTmp.x * 0.5 + 0.5) * width;
      const y = (-labelTmp.y * 0.5 + 0.5) * height;
      item.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, 0) translate(-50%, -170%)';
      item.el.style.opacity = visible ? '' : '0';
    }
  }

  // ----------------------------------------------------------------- loop
  const clock = new THREE.Clock();
  const sphereScale = new THREE.Vector3();

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    if (!paused) simTime += dt * speed;

    for (let i = 0; i < planetNodes.length; i++) {
      const node = planetNodes[i];
      const def = node.def;
      node.arm.rotation.y = def.phase + simTime * def.speed;
      node.planet.rotation.y = def.phase + simTime * def.spin;
      if (node.moonPivot) node.moonPivot.rotation.y = simTime * 1.6;
      const targetScale = (hoveredId === def.id || focusedId === def.id) ? 1.25 : 1;
      node.planet.scale.lerp(sphereScale.setScalar(targetScale), 1 - Math.exp(-dt * 12));
    }

    sunCore.scale.setScalar(1 + Math.sin(elapsed * 1.3) * 0.012);
    corona.rotation.z = elapsed * 0.15;
    corona.rotation.x = 1.15 + Math.sin(elapsed * 0.2) * 0.1;

    needle.rotation.y = -simTime * 0.04;
    gearA.rotation.y = simTime * 0.12;
    gearB.rotation.y = -simTime * 0.3;
    armillary.rotation.y = elapsed * 0.045;

    starMat.uniforms.uTime.value = elapsed;
    dust.rotation.y = elapsed * 0.012;

    if (!reduceMotion && !focusedId && (performance.now() - lastInteraction) / 1000 > 9) {
      cam.gTheta += dt * 0.035;
    }

    updateCamera(dt);
    scene.updateMatrixWorld(true);
    updateLabels();

    renderer.render(scene, camera);

    if (!booted) {
      booted = true;
      document.body.dataset.ready = 'true';
      loader.classList.add('is-done');
      window.setTimeout(() => loader.remove(), 900);
    }
  }

  // ----------------------------------------------------------------- boot
  applyTheme(theme, false);
  renderer.setAnimationLoop(frame);

  const initial = decodeURIComponent(window.location.hash.slice(1));
  if (initial && BODIES[initial]) {
    selectBody(initial, { silent: true });
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    starMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  });

  window.addEventListener('error', (event) => {
    if (document.body.dataset.ready === 'true') return;
    if (!loader.isConnected) return;
    loader.classList.remove('is-done');
    loaderText.textContent = 'The instrument could not start. ' + (event.message || 'Check the console.');
  });
})();
