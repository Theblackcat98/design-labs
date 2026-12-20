/* Context UI — runtime helpers (v1.0.0)
   Vanilla, dependency-free, works from file:// (classic script, no modules).
   Exposes window.CX: formatters, icon renderer, the 115 ms hover-grace state
   machine and the squarified treemap used by Hermes Context + Token Lens. */

(function (global) {
  'use strict';
  var CX = {};

  /* ── Constants ─────────────────────────────────────────────────────────── */
  CX.SMALL_KEY = '__small';
  CX.THRESHOLDS = {
    foldShare: 0.018,          // buckets under 1.8% fold into one tile
    foldMinShare: 0.008,       // ...and only get a tile when the fold >= .8%
    railShare: 0.0025,         // rail segments below 0.25% are dropped
    unattributedShare: 0.005,  // residual shown when >= 0.5%
    tileTall: { w: 90, h: 56 },
    tileValue: { w: 48, h: 42 },
    tileMini: { w: 22, h: 22 },
    tileMiniPct: { w: 46, h: 58 },
    mapHeight: { large: 96, small: 88 },
    mapLargeWidth: 500
  };
  CX.GRACE_MS = 115;
  CX.RAW_GRACE_MS = 60;

  /* ── Formatters ────────────────────────────────────────────────────────── */
  CX.fmtTok = function (n) {
    n = Number(n) || 0;
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (n >= 1e4) return Math.round(n / 1e3) + 'k';
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(Math.round(n));
  };
  CX.fmtNum = function (n) {
    n = Number(n) || 0;
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1e4) return Math.round(n / 1e3) + 'k';
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(Math.round(n));
  };
  CX.fmtPct = function (frac) {
    var p = frac * 100;
    if (p > 0 && p < 1) return '<1%';
    return Math.round(p) + '%';
  };
  CX.fmtInt = function (n) {
    return (Number(n) || 0).toLocaleString();
  };

  /* ── Icons: 24x24, 1.6 stroke, round caps/joins ────────────────────────── */
  CX.ICONS = {
    terminal: ['M4 5h16v14H4z', 'M7.5 9.5l2.5 2.5-2.5 2.5', 'M12.5 14.5h4'],
    file: ['M7 3h7l4 4v14H7z', 'M14 3v4h4', 'M9.5 12h6', 'M9.5 15.5h6'],
    branch: ['M6 4v16', 'M6 8a2.5 2.5 0 1 0 0-.01', 'M6 17a2.5 2.5 0 1 0 0-.01', 'M18 9a2.5 2.5 0 1 0 0-.01', 'M6 8c0 4 12 0 12 1'],
    code: ['M9 7l-5 5 5 5', 'M15 7l5 5-5 5'],
    bulb: ['M9 18h6', 'M10 21h4', 'M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z'],
    bubble: ['M4 5h16v11H9l-5 4z'],
    cap: ['M3 9l9-4 9 4-9 4z', 'M7 11.5V16c1.4 1 3.2 1.5 5 1.5s3.6-.5 5-1.5v-4.5'],
    list: ['M5 7h14', 'M5 12h14', 'M5 17h14', 'M3 7h.01', 'M3 12h.01', 'M3 17h.01'],
    plug: ['M9 3v5', 'M15 3v5', 'M6 8h12v4a6 6 0 0 1-12 0z', 'M12 18v3'],
    globe: ['M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0z', 'M3 12h18', 'M12 3c2.5 2.6 2.5 15.4 0 18', 'M12 3c-2.5 2.6-2.5 15.4 0 18'],
    sliders: ['M4 7h10', 'M18 7h2', 'M4 17h2', 'M10 17h10', 'M14 5v4', 'M8 15v4'],
    shield: ['M12 3l8 3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6z'],
    book: ['M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z', 'M5 17a3 3 0 0 1 3-3h11'],
    stack: ['M12 3l9 5-9 5-9-5z', 'M3 12l9 5 9-5', 'M3 16l9 5 9-5'],
    dots: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
    download: ['M12 4v11', 'M8 11l4 4 4-4', 'M4 20h16'],
    x: ['M6 6l12 12', 'M18 6L6 18'],
    chev: ['M9 6l6 6-6 6'],
    chevl: ['M15 6l-6 6 6 6'],
    copy: ['M8 8h11v11H8z', 'M5 16V5h11'],
    /* added by the kit for derived components (inputs, menus) */
    search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'M16 16l4.5 4.5'],
    check: ['M5 12.5l4.5 4.5L19 7.5']
  };

  /** Render a 24x24 stroke icon as an SVG string. */
  CX.icon = function (name, opts) {
    opts = opts || {};
    var size = opts.size || 13;
    var color = opts.color || 'currentColor';
    var opacity = opts.opacity == null ? 1 : opts.opacity;
    var paths = CX.ICONS[name] || CX.ICONS.dots;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + color +
      '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex-shrink:0;opacity:' + opacity +
      '" aria-hidden="true">' + paths.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</svg>';
  };

  /* ── Hover-grace state machine ─────────────────────────────────────────
     idle → active(id) → leaving(id); leaving expires after `delay` ms.
     Sweeping across elements separated by hairlines never drops focus:
     enter() cancels a pending leave, and re-entering the leaving id is a
     no-op. onChange(id|null) fires only on real changes. */
  CX.graceHover = function (delay, onChange) {
    if (typeof delay === 'function') { onChange = delay; delay = CX.GRACE_MS; }
    var current = null;
    var timer = null;
    function emit() { if (onChange) onChange(current); }
    return {
      enter: function (id) {
        if (timer) { clearTimeout(timer); timer = null; }
        if (current !== id) { current = id; emit(); }
      },
      leave: function (id) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          timer = null;
          if (current === id) { current = null; emit(); }
        }, delay);
      },
      reset: function () {
        if (timer) { clearTimeout(timer); timer = null; }
        if (current !== null) { current = null; emit(); }
      },
      get: function () { return current; }
    };
  };

  /* ── Squarified treemap (Bruls-Huizing-van Wijk) ───────────────────────── */
  CX.layoutTreemap = function (items, x0, y0, w0, h0) {
    var out = [];
    var list = items.filter(function (it) { return it.value > 0; }).sort(function (a, b) { return b.value - a.value; });
    var total = list.reduce(function (a, it) { return a + it.value; }, 0);
    if (!list.length || total <= 0 || w0 <= 0 || h0 <= 0) return out;

    function worstAspect(row, rowSum, side, remSum, remArea) {
      if (rowSum <= 0 || side <= 0 || remSum <= 0 || remArea <= 0) return Infinity;
      var thickness = ((rowSum / remSum) * remArea) / side;
      if (thickness <= 0) return Infinity;
      var worst = 0;
      for (var i = 0; i < row.length; i++) {
        var it = row[i];
        var len = ((it.value / remSum) * remArea) / thickness;
        var r = len > thickness ? len / thickness : thickness / Math.max(0.0001, len);
        if (r > worst) worst = r;
      }
      return worst;
    }

    var x = x0, y = y0, w = w0, hh = h0, remSum = total, idx = 0;
    while (idx < list.length) {
      var horiz = w >= hh;
      var side = horiz ? hh : w;
      var remArea = w * hh;
      var row = [list[idx]];
      var rowSum = list[idx++].value;
      while (idx < list.length) {
        var cand = list[idx];
        var curW = worstAspect(row, rowSum, side, remSum, remArea);
        row.push(cand);
        if (worstAspect(row, rowSum + cand.value, side, remSum, remArea) <= curW) {
          rowSum += cand.value;
          idx++;
        } else {
          row.pop();
          break;
        }
      }
      var frac = Math.max(0, Math.min(1, rowSum / Math.max(1e-9, remSum)));
      if (horiz) {
        var stripW = w * frac;
        var cy = y;
        for (var a = 0; a < row.length; a++) {
          var itA = row[a];
          var ih = hh * (itA.value / Math.max(1e-9, rowSum));
          out.push({ item: itA, x: x, y: cy, w: stripW, h: ih });
          cy += ih;
        }
        x += stripW;
        w = Math.max(0, w - stripW);
      } else {
        var stripH = hh * frac;
        var cx = x;
        for (var b = 0; b < row.length; b++) {
          var itB = row[b];
          var iw = w * (itB.value / Math.max(1e-9, rowSum));
          out.push({ item: itB, x: cx, y: y, w: iw, h: stripH });
          cx += iw;
        }
        y += stripH;
        hh = Math.max(0, hh - stripH);
      }
      remSum -= rowSum;
    }
    return out;
  };

  /* ── Build treemap tiles from [{id,label,value}] or a {id:value} map ─────
     Returns { tiles, mapH, innerW, total, smalls, denom } or null when empty.
     Entries under 1.8% fold into one __small tile if their sum >= 0.8%. */
  CX.buildMap = function (input, mapW, opts) {
    opts = opts || {};
    var entries = Array.isArray(input)
      ? input.map(function (e) { return { id: e.id, label: e.label, value: Number(e.value) || 0 }; })
      : Object.keys(input || {}).map(function (k) { return { id: k, label: k, value: Number(input[k]) || 0 }; });
    entries = entries.filter(function (e) { return e.value > 0; }).sort(function (a, b) { return b.value - a.value; });
    var total = entries.reduce(function (a, e) { return a + e.value; }, 0);
    if (!entries.length || total <= 0 || !(mapW > 0)) return null;

    var T = CX.THRESHOLDS;
    var denom = Math.max(1, total);
    var mapH = mapW >= T.mapLargeWidth ? T.mapHeight.large : T.mapHeight.small;
    var trayPad = 3;
    var innerW = Math.max(180, mapW - trayPad * 2 - 1);
    var known = [];
    var smallSum = 0;
    var smalls = [];
    var i;
    for (i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.value / denom < T.foldShare) {
        smallSum += e.value;
        smalls.push(e.id);
        continue;
      }
      known.push({ id: e.id, label: e.label, value: e.value, share: e.value / denom, kind: 'cat' });
    }
    if (smallSum > 0 && smallSum / denom >= T.foldMinShare) {
      known.push({
        id: CX.SMALL_KEY,
        label: opts.smallLabel || 'Other',
        value: smallSum,
        share: smallSum / denom,
        kind: 'small'
      });
    }
    var rects = CX.layoutTreemap(known, 0, 0, innerW, mapH);
    var tiles = rects.map(function (r) {
      var rw = Math.max(2, r.w - 2);
      var rh = Math.max(2, r.h - 2);
      var needW = Math.ceil(String(r.item.label).length * 7.2) + 34;
      var showName = rw >= needW && rh >= 24;
      return {
        id: r.item.id,
        label: r.item.label,
        value: r.item.value,
        share: r.item.share,
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.max(2, Math.round(r.w)),
        h: Math.max(2, Math.round(r.h)),
        rw: rw,
        rh: rh,
        showName: showName,
        showVal: rw >= T.tileValue.w && rh >= T.tileValue.h,
        tall: rw >= T.tileTall.w && rh >= T.tileTall.h,
        mini: !showName && rw >= T.tileMini.w && rh >= T.tileMini.h
      };
    });
    return { tiles: tiles, mapH: mapH, innerW: innerW, total: total, denom: denom, smalls: smalls, entries: entries };
  };

  global.CX = CX;
})(typeof window !== 'undefined' ? window : this);
