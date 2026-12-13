/*
 * HOKAI — scène animée du loading screen (Canvas 2D).
 * Volontairement en JavaScript ES5 et sans WebGL : le navigateur intégré de Garry's Mod
 * (Awesomium sur la branche principale, Chromium sur x86-64) n'a pas toujours WebGL.
 * La profondeur vient de la parallaxe (couches pré-rendues) et de particules projetées en 3D.
 */
(function () {
  "use strict";

  var S = window.HokaiScene = {};
  var cv, ctx, W = 0, H = 0, RES = 1;          // RES : facteur de résolution interne (qualité)
  var L = {};                                   // couches pré-rendues
  var moonImg = null, moonTint = null, moonTintKey = "";
  var parts = [], bolts = [], ribbons = [];
  var col = [164, 107, 255], colFrom = col.slice(), colTo = col.slice(), colT = 1;
  var fx = "lune", fxPrev = "lune", fxMix = 1;
  var slash = -1, flash = 0;
  var cam = { x: 0, y: 0 }, mouse = { x: 0, y: 0 }, mouseT = { x: 0, y: 0 };
  var last = 0, start = 0, frames = 0, slowAcc = 0, quality = 1;
  var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var raf = window.requestAnimationFrame || window.webkitRequestAnimationFrame ||
            function (f) { return setTimeout(function () { f(now()); }, 16); };

  function now() { return (window.performance && performance.now) ? performance.now() : +new Date(); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function hex(h) { h = h.replace("#", ""); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a + ")"; }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function mk(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }

  // Générateur pseudo-aléatoire déterministe (montagnes identiques à chaque redimensionnement)
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  /* ---------- Pré-rendu des couches ---------- */

  function ridge(w, h, base, amp, rough, seed) {
    var r = seeded(seed), n = 257, pts = [], i, step;
    for (i = 0; i < n; i++) pts[i] = 0;
    pts[0] = r() * amp; pts[n - 1] = r() * amp;
    for (step = n - 1; step > 1; step >>= 1) {
      for (i = step >> 1; i < n; i += step) {
        pts[i] = (pts[i - (step >> 1)] + pts[i + (step >> 1)]) / 2 + (r() - 0.5) * amp * (step / n) * rough;
      }
    }
    var out = [];
    for (i = 0; i < n; i++) out.push([i / (n - 1) * w, base - pts[i]]);
    return out;
  }

  function drawMountain(w, h, pts, top, bottom) {
    var c = mk(w, h), x = c.getContext("2d"), i, g = x.createLinearGradient(0, h * 0.35, 0, h);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    x.fillStyle = g; x.beginPath(); x.moveTo(0, h);
    for (i = 0; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]);
    x.lineTo(w, h); x.closePath(); x.fill();
    return c;
  }

  function buildStars(w, h) {
    var c = mk(w, h), x = c.getContext("2d"), r = seeded(7), i, n = Math.round(w * h / 5200);
    for (i = 0; i < n; i++) {
      var sx = r() * w, sy = r() * h * 0.62, a = r() * r() * 0.85 + 0.08, s = r() < 0.06 ? 1.6 : (r() < 0.3 ? 1.1 : 0.7);
      x.fillStyle = "rgba(235,228,255," + a + ")"; x.fillRect(sx, sy, s, s);
    }
    return c;
  }

  function buildMist(w, h, seed, density) {
    var c = mk(w, h), x = c.getContext("2d"), r = seeded(seed), i, n = Math.round(60 * density);
    for (i = 0; i < n; i++) {
      var cx = r() * w, cy = h * (0.3 + r() * 0.5), rad = h * (0.15 + r() * 0.35);
      var g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, "rgba(220,214,240,0.10)"); g.addColorStop(1, "rgba(220,214,240,0)");
      x.fillStyle = g; x.save(); x.translate(cx, cy); x.scale(2.6, 0.55); x.translate(-cx, -cy);
      x.beginPath(); x.arc(cx, cy, rad, 0, 6.2832); x.fill(); x.restore();
    }
    // bords qui se fondent pour un défilement sans couture
    x.globalCompositeOperation = "destination-in";
    var e = x.createLinearGradient(0, 0, w, 0);
    e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(0.12, "rgba(0,0,0,1)"); e.addColorStop(0.88, "rgba(0,0,0,1)"); e.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = e; x.fillRect(0, 0, w, h);
    return c;
  }

  // Colline + escalier + torii + lanternes de pierre (silhouette)
  function buildShrine(w, h) {
    var c = mk(w, h), x = c.getContext("2d");
    var cx = w * 0.655, base = h * 0.735, th = h * 0.29, tw = th * 1.12;
    var ink = "#07050c";
    x.fillStyle = ink;
    // colline
    x.beginPath(); x.moveTo(w * 0.32, h);
    x.bezierCurveTo(w * 0.45, base + h * 0.02, w * 0.55, base - h * 0.005, cx, base);
    x.bezierCurveTo(w * 0.76, base + h * 0.005, w * 0.86, base + h * 0.05, w * 1.02, h * 0.86);
    x.lineTo(w * 1.02, h); x.closePath(); x.fill();
    // escalier (fines lignes plus claires)
    var i, sy, sw;
    for (i = 0; i < 9; i++) {
      sy = base + h * 0.012 + i * h * 0.016; sw = tw * (0.18 + i * 0.035);
      x.fillStyle = "rgba(150,130,190," + (0.05 + i * 0.006) + ")";
      x.fillRect(cx - sw / 2, sy, sw, Math.max(1, h * 0.0022));
    }
    x.fillStyle = ink;
    // piliers (légèrement inclinés)
    var pw = tw * 0.07, px1 = cx - tw * 0.34, px2 = cx + tw * 0.34, ptop = base - th * 0.86;
    function pillar(px, lean) {
      x.beginPath(); x.moveTo(px - pw * 0.5 - lean, base); x.lineTo(px - pw * 0.42, ptop);
      x.lineTo(px + pw * 0.42, ptop); x.lineTo(px + pw * 0.5 - lean, base); x.closePath(); x.fill();
      // socle (kamebara)
      x.fillRect(px - pw * 0.75 - lean, base - th * 0.04, pw * 1.5, th * 0.04);
    }
    pillar(px1, tw * 0.012); pillar(px2, -tw * 0.012);
    // nuki (poutre basse)
    x.fillRect(cx - tw * 0.46, base - th * 0.66, tw * 0.92, th * 0.045);
    // gakuzuka (montant central)
    x.fillRect(cx - pw * 0.3, base - th * 0.86, pw * 0.6, th * 0.22);
    // shimaki + kasagi (poutre haute incurvée)
    x.fillRect(cx - tw * 0.5, base - th * 0.9, tw * 1.0, th * 0.05);
    x.beginPath();
    x.moveTo(cx - tw * 0.62, base - th * 1.02);
    x.quadraticCurveTo(cx, base - th * 0.9, cx + tw * 0.62, base - th * 1.02);
    x.lineTo(cx + tw * 0.6, base - th * 0.95);
    x.quadraticCurveTo(cx, base - th * 0.86, cx - tw * 0.6, base - th * 0.95);
    x.closePath(); x.fill();
    // lanternes de pierre (tōrō)
    function toro(lx, s) {
      var b = base + h * 0.03;
      x.fillRect(lx - s * 0.12, b - s * 0.9, s * 0.24, s * 0.9);           // pied
      x.fillRect(lx - s * 0.3, b - s * 1.0, s * 0.6, s * 0.12);            // plateau
      x.fillRect(lx - s * 0.22, b - s * 1.34, s * 0.44, s * 0.34);         // foyer
      x.beginPath(); x.moveTo(lx - s * 0.42, b - s * 1.34); x.lineTo(lx, b - s * 1.62); x.lineTo(lx + s * 0.42, b - s * 1.34); x.closePath(); x.fill();
      x.fillRect(lx - s * 0.05, b - s * 1.74, s * 0.1, s * 0.14);
    }
    var ls = th * 0.17;
    toro(cx - tw * 0.78, ls); toro(cx + tw * 0.78, ls);
    S._lanterns = [[cx - tw * 0.78, base + h * 0.03 - ls * 1.17, ls], [cx + tw * 0.78, base + h * 0.03 - ls * 1.17, ls]];
    S._torii = { cx: cx, base: base, th: th, tw: tw };
    return c;
  }

  function buildBamboo(w, h) {
    var r = seeded(42), list = [], i;
    var spots = [[-0.01, 1.0], [0.02, 0.8], [0.045, 1.1], [0.075, 0.65], [0.93, 0.7], [0.955, 1.05], [0.985, 0.85], [1.01, 1.1]];
    for (i = 0; i < spots.length; i++) {
      list.push({ x: spots[i][0] * w, wd: h * (0.012 + r() * 0.012) * spots[i][1], top: -h * 0.05 + r() * h * 0.12,
        ph: r() * 6.28, sp: 0.35 + r() * 0.3, amp: 0.006 + r() * 0.008, depth: spots[i][1], leaves: makeLeaves(r, h) });
    }
    return list;
  }
  function makeLeaves(r, h) {
    var out = [], i, n = 3 + ((r() * 4) | 0);
    for (i = 0; i < n; i++) out.push({ y: 0.08 + r() * 0.55, side: r() < 0.5 ? -1 : 1, len: h * (0.05 + r() * 0.05), ang: 0.3 + r() * 0.7, ph: r() * 6.28 });
    return out;
  }

  function buildGlow(size) {
    var c = mk(size, size), x = c.getContext("2d"), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
  }

  function tintCanvas(src, c, alpha) {
    var o = mk(src.width, src.height), x = o.getContext("2d");
    x.drawImage(src, 0, 0); x.globalCompositeOperation = "source-in";
    x.fillStyle = rgba(c, alpha == null ? 1 : alpha); x.fillRect(0, 0, o.width, o.height); return o;
  }

  function build() {
    var w = W, h = H;
    L.stars = buildStars(w, h);
    L.far = drawMountain(w * 1.1, h, ridge(w * 1.1, h, h * 0.62, h * 0.34, 2.2, 11), "#1d1533", "#120c22");
    L.mid = drawMountain(w * 1.1, h, ridge(w * 1.1, h, h * 0.72, h * 0.24, 2.6, 23), "#120c21", "#0b0815");
    L.near = drawMountain(w * 1.1, h, ridge(w * 1.1, h, h * 0.86, h * 0.13, 3.0, 37), "#0a0713", "#06040b");
    L.mistA = buildMist(w * 1.6, h * 0.5, 3, 1.0);
    L.mistB = buildMist(w * 1.6, h * 0.5, 9, 1.4);
    L.shrine = buildShrine(w * 1.06, h);
    L.bamboo = buildBamboo(w, h);
    L.glow = buildGlow(64);
    moonTintKey = "";
  }

  /* ---------- Particules (espace 3D projeté) ---------- */

  function spawn(p, kind, init) {
    p.kind = kind;
    p.x = rnd(-1.3, 1.3); p.z = rnd(0.35, 1.6); p.life = 0; p.rot = rnd(0, 6.28); p.vr = rnd(-1.5, 1.5);
    p.s = rnd(0.6, 1.4); p.ph = rnd(0, 6.28);
    switch (kind) {
      case "flamme": p.y = init ? rnd(-1, 1.1) : 1.15; p.vx = rnd(-0.03, 0.03); p.vy = -rnd(0.10, 0.28); break;
      case "eau":    p.y = init ? rnd(-1, 1.1) : 1.15; p.vx = rnd(-0.02, 0.02); p.vy = -rnd(0.04, 0.10); break;
      case "fleur":  p.y = init ? rnd(-1.2, 1) : -1.2; p.vx = rnd(0.04, 0.12); p.vy = rnd(0.06, 0.14); break;
      case "vent":   p.y = rnd(-0.9, 0.9); p.x = init ? rnd(-1.5, 1.5) : -1.6; p.vx = rnd(0.7, 1.4); p.vy = rnd(-0.03, 0.03); break;
      case "demon":  p.y = init ? rnd(-1.2, 1) : -1.2; p.vx = rnd(-0.02, 0.05); p.vy = rnd(0.05, 0.12); break;
      case "brume":  p.y = rnd(-0.2, 1.0); p.vx = rnd(0.01, 0.05); p.vy = rnd(-0.01, 0.01); break;
      case "foudre": p.y = rnd(-1, 1); p.vx = rnd(-0.05, 0.05); p.vy = rnd(-0.05, 0.05); break;
      default:       p.y = rnd(-1.1, 1.0); p.vx = rnd(-0.02, 0.02); p.vy = rnd(-0.03, 0.01);
    }
  }

  function wantedCount() {
    var base = { lune: 70, eau: 90, flamme: 130, foudre: 60, brume: 50, fleur: 90, vent: 80, demon: 110 }[fx] || 80;
    return Math.round(base * quality * (reduced ? 0.35 : 1) * clamp(W / 1600, 0.6, 1.2));
  }

  function updateParts(dt) {
    var want = wantedCount(), i, p;
    while (parts.length < want) { p = {}; spawn(p, fx, true); p.life = rnd(0, 3); parts.push(p); }
    if (parts.length > want) parts.length = want;
    for (i = 0; i < parts.length; i++) {
      p = parts[i]; p.life += dt;
      if (p.kind !== fx && p.life > 0.3) { if (Math.random() < dt * 1.5) spawn(p, fx, false); }
      var sway = p.kind === "fleur" ? Math.sin(p.life * 1.6 + p.ph) * 0.06 : (p.kind === "flamme" ? Math.sin(p.life * 3 + p.ph) * 0.04 : 0);
      p.x += (p.vx + sway) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.y < -1.3 || p.y > 1.3 || p.x < -1.7 || p.x > 1.7 || (p.kind === "brume" && p.life > 14)) spawn(p, fx, false);
    }
  }

  function project(p) {
    var f = H * 0.62, cx = W * 0.5 - cam.x * 1.6 / p.z, cy = H * 0.5 - cam.y * 1.6 / p.z;
    return [cx + p.x * f / p.z * (W / H) * 0.62, cy + p.y * f / p.z, 1 / p.z];
  }

  function drawParts(front) {
    var i, p, q, sz, a, c = col;
    for (i = 0; i < parts.length; i++) {
      p = parts[i];
      if ((p.z < 0.75) !== front) continue;
      q = project(p); sz = q[2] * H * 0.004 * p.s;
      a = clamp(p.life / 1.2, 0, 1) * clamp((1.25 - Math.abs(p.y)) * 3, 0, 1);
      switch (p.kind) {
        case "flamme":
          var fl = 0.6 + 0.4 * Math.sin(p.life * 12 + p.ph);
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = a * 0.55 * fl; ctx.drawImage(L.glow, q[0] - sz * 4, q[1] - sz * 4, sz * 8, sz * 8);
          ctx.globalAlpha = a * fl; ctx.fillStyle = p.ph > 3 ? "#ffd08a" : rgba(c, 1);
          ctx.fillRect(q[0] - sz * 0.5, q[1] - sz * 0.5, sz, sz * 1.6);
          ctx.globalCompositeOperation = "source-over"; break;
        case "eau":
          ctx.globalAlpha = a * 0.7; ctx.strokeStyle = "rgba(200,235,255,0.8)"; ctx.lineWidth = Math.max(1, sz * 0.25);
          ctx.beginPath(); ctx.arc(q[0], q[1], sz * 1.3, 0, 6.2832); ctx.stroke();
          ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a * 0.35;
          ctx.drawImage(L.glow, q[0] - sz * 3, q[1] - sz * 3, sz * 6, sz * 6); ctx.globalCompositeOperation = "source-over"; break;
        case "fleur":
          ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(p.rot); ctx.scale(1, 0.55 + 0.45 * Math.sin(p.life * 2 + p.ph));
          ctx.globalAlpha = a * 0.9; ctx.fillStyle = p.ph > 3.5 ? "#ffd6ea" : rgba(c, 1);
          ctx.beginPath(); ctx.moveTo(0, -sz * 2.2); ctx.quadraticCurveTo(sz * 2, 0, 0, sz * 2.2); ctx.quadraticCurveTo(-sz * 2, 0, 0, -sz * 2.2); ctx.fill();
          ctx.restore(); break;
        case "vent":
          var ln = sz * 30 * p.vx;
          var g = ctx.createLinearGradient(q[0] - ln, q[1], q[0], q[1]);
          g.addColorStop(0, rgba(c, 0)); g.addColorStop(1, rgba([220, 255, 235], 0.8));
          ctx.globalAlpha = a * 0.7; ctx.strokeStyle = g; ctx.lineWidth = Math.max(1, sz * 0.35);
          ctx.beginPath(); ctx.moveTo(q[0] - ln, q[1] + Math.sin(p.life * 2) * sz * 3); ctx.lineTo(q[0], q[1]); ctx.stroke(); break;
        case "demon":
          ctx.globalAlpha = a * 0.75; ctx.fillStyle = p.ph > 4 ? "#2a0a10" : rgba(c, 0.9);
          ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(p.rot); ctx.fillRect(-sz, -sz * 0.4, sz * 2, sz * 0.8); ctx.restore();
          if (p.ph < 1.2) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a * 0.4; ctx.drawImage(L.glow, q[0] - sz * 4, q[1] - sz * 4, sz * 8, sz * 8); ctx.globalCompositeOperation = "source-over"; }
          break;
        case "brume":
          ctx.globalAlpha = a * 0.08 * clamp((14 - p.life) / 3, 0, 1); ctx.drawImage(L.glow, q[0] - sz * 40, q[1] - sz * 14, sz * 80, sz * 28); break;
        default: // lune, foudre : étincelles scintillantes
          var tw = 0.5 + 0.5 * Math.sin(p.life * (p.kind === "foudre" ? 9 : 2.4) + p.ph);
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = a * (0.25 + 0.6 * tw); ctx.drawImage(L.glow, q[0] - sz * 3, q[1] - sz * 3, sz * 6, sz * 6);
          ctx.globalAlpha = a * tw; ctx.fillStyle = "#fff"; ctx.fillRect(q[0] - sz * 0.35, q[1] - sz * 0.35, sz * 0.7, sz * 0.7);
          ctx.globalCompositeOperation = "source-over";
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Effets propres à chaque souffle ---------- */

  // Rubans fluides (Eau, Flamme, Vent) : tracés sinusoïdaux qui s'enroulent
  function drawRibbons(t, kind, strength) {
    if (strength <= 0.01) return;
    var n = kind === "vent" ? 4 : 3, i, k, steps = 60;
    ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
    for (i = 0; i < n; i++) {
      var yb = H * (kind === "flamme" ? 0.86 : 0.78) - i * H * 0.045, amp = H * (0.03 + i * 0.012), sp = 0.5 + i * 0.17, ph = i * 1.9;
      for (k = 0; k < 2; k++) {
        ctx.beginPath();
        var j;
        for (j = 0; j <= steps; j++) {
          var u = j / steps, xx = -W * 0.05 + u * W * 1.1;
          var yy = yb + Math.sin(u * 7 + t * sp + ph) * amp + Math.sin(u * 13 - t * sp * 1.7) * amp * 0.35;
          if (kind === "flamme") yy -= Math.pow(Math.sin(u * 3.14), 2) * H * 0.05 * (0.6 + 0.4 * Math.sin(t * 2 + i));
          if (j === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.globalAlpha = strength * (k === 0 ? 0.10 : 0.35) * (1 - i * 0.18);
        ctx.strokeStyle = k === 0 ? rgba(col, 1) : (kind === "eau" ? "rgba(225,245,255,1)" : (kind === "flamme" ? "rgba(255,214,140,1)" : "rgba(210,255,230,1)"));
        ctx.lineWidth = k === 0 ? H * 0.018 : Math.max(1, H * 0.0018);
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }

  function makeBolt() {
    var x0 = rnd(W * 0.15, W * 0.85), y = -10, pts = [[x0, y]], x = x0, target = H * rnd(0.45, 0.7);
    while (y < target) { y += rnd(H * 0.02, H * 0.05); x += rnd(-W * 0.025, W * 0.025); pts.push([x, y]); }
    var branch = null;
    if (Math.random() < 0.7) {
      var bi = (pts.length * rnd(0.3, 0.6)) | 0, bx = pts[bi][0], by = pts[bi][1], b = [[bx, by]], m;
      for (m = 0; m < 6; m++) { bx += rnd(-W * 0.03, W * 0.01) * (Math.random() < 0.5 ? -1 : 1); by += rnd(H * 0.015, H * 0.035); b.push([bx, by]); }
      branch = b;
    }
    bolts.push({ pts: pts, br: branch, age: 0 });
    flash = Math.max(flash, 0.22);
  }

  function strokePath(pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }

  function drawBolts(dt) {
    var i, b, a;
    ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round"; ctx.lineCap = "round";
    for (i = bolts.length - 1; i >= 0; i--) {
      b = bolts[i]; b.age += dt; a = b.age < 0.06 ? 1 : Math.max(0, 1 - (b.age - 0.06) / 0.4);
      if (b.age > 0.12 && b.age < 0.18) a *= 0.3; // scintillement
      if (a <= 0) { bolts.splice(i, 1); continue; }
      ctx.globalAlpha = a * 0.25; ctx.strokeStyle = rgba(col, 1); ctx.lineWidth = H * 0.014; strokePath(b.pts);
      ctx.globalAlpha = a; ctx.strokeStyle = "#fffbe6"; ctx.lineWidth = Math.max(1.5, H * 0.0022); strokePath(b.pts);
      if (b.br) { ctx.globalAlpha = a * 0.6; ctx.lineWidth = Math.max(1, H * 0.0012); strokePath(b.br); }
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }

  // Barres « glitch » façon logo HOKAI
  function drawGlitch(t, strength) {
    if (strength <= 0.01) return;
    var slot = Math.floor(t * 4), r = seeded(slot * 7 + 3), i;
    if (r() > 0.35) return;                       // n'apparaît que par moments
    var life = t * 4 - slot, a = strength * (life < 0.5 ? 1 : 2 - life * 2);
    ctx.globalCompositeOperation = "lighter";
    for (i = 0; i < 3; i++) {
      var x = W * (0.45 + r() * 0.4), y = H * (0.14 + r() * 0.4), w = W * (0.03 + r() * 0.07);
      ctx.globalAlpha = a * (0.2 + r() * 0.25);
      ctx.fillStyle = i === 2 ? "rgba(120,220,255,1)" : rgba(col, 1);
      ctx.fillRect(x, y, w, Math.max(1, H * 0.0025));
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }

  /* ---------- Rendu principal ---------- */

  function drawMoon(t) {
    var R = H * 0.205, mx = W * 0.655 - cam.x * 0.15, my = H * 0.36 - cam.y * 0.15;
    // halo
    var pulse = 0.85 + 0.15 * Math.sin(t * 0.8);
    var g = ctx.createRadialGradient(mx, my, R * 0.4, mx, my, R * 2.6);
    g.addColorStop(0, rgba(col, 0.30 * pulse)); g.addColorStop(0.45, rgba(col, 0.08 * pulse)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.fillRect(mx - R * 2.6, my - R * 2.6, R * 5.2, R * 5.2);
    if (!moonImg) return;
    var key = (col[0] | 0) + "," + (col[1] | 0) + "," + (col[2] | 0);
    if (key !== moonTintKey) { moonTint = tintCanvas(moonImg, col, 1); moonTintKey = key; }
    ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.sin(t * 0.12) * 0.04);
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.22 * pulse;
    ctx.drawImage(moonTint, -R * 1.12, -R * 1.12, R * 2.24, R * 2.24);
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    ctx.drawImage(moonTint, -R, -R, R * 2, R * 2);
    // reflet clair sur la lune
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.18;
    ctx.drawImage(moonImg, -R, -R, R * 2, R * 2);
    ctx.restore(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }

  function drawMistLayer(img, y, speed, alpha, t, depth) {
    var w = img.width, off = ((t * speed * W * 0.02) % w + w) % w, x = -off - cam.x * depth;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, x, y); ctx.drawImage(img, x + w, y);
    if (x + 2 * w < W) ctx.drawImage(img, x + 2 * w, y);
    ctx.globalAlpha = 1;
  }

  function drawLanterns(t) {
    if (!S._lanterns) return;
    var i, l, f, lx, ly;
    ctx.globalCompositeOperation = "lighter";
    for (i = 0; i < S._lanterns.length; i++) {
      l = S._lanterns[i]; f = 0.75 + 0.25 * Math.sin(t * 7 + i * 2) * Math.sin(t * 3.3 + i);
      lx = l[0] - W * 0.03 - cam.x * 0.6; ly = l[1] - cam.y * 0.6;
      ctx.globalAlpha = 0.55 * f; ctx.drawImage(L.glow, lx - l[2] * 1.6, ly - l[2] * 1.6, l[2] * 3.2, l[2] * 3.2);
      ctx.globalAlpha = 0.9 * f; ctx.fillStyle = "#ffb85c"; ctx.fillRect(lx - l[2] * 0.14, ly - l[2] * 0.12, l[2] * 0.28, l[2] * 0.22);
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }

  function drawBamboo(t) {
    var i, b, k, ink = "#05030a";
    for (i = 0; i < L.bamboo.length; i++) {
      b = L.bamboo[i];
      var bx = b.x - cam.x * 1.4 * b.depth, sway = Math.sin(t * b.sp + b.ph) * b.amp * W;
      var h = H - b.top, segs = 7, sh = h / segs;
      ctx.fillStyle = ink;
      for (k = 0; k < segs; k++) {
        var y0 = H - k * sh, y1 = y0 - sh + 2, u0 = k / segs, u1 = (k + 1) / segs;
        var x0 = bx + sway * u0 * u0, x1 = bx + sway * u1 * u1, w = b.wd * (1 - u0 * 0.25);
        ctx.beginPath(); ctx.moveTo(x0 - w / 2, y0); ctx.lineTo(x1 - w / 2 * 0.97, y1); ctx.lineTo(x1 + w / 2 * 0.97, y1); ctx.lineTo(x0 + w / 2, y0); ctx.closePath(); ctx.fill();
        ctx.fillRect(x1 - w * 0.62, y1 - 2, w * 1.24, 3); // nœud
      }
      // liseré de lumière côté lune
      ctx.globalAlpha = 0.18; ctx.strokeStyle = rgba(col, 1); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(bx + b.wd / 2, H); ctx.quadraticCurveTo(bx + b.wd / 2 + sway * 0.3, b.top + h * 0.5, bx + sway + b.wd / 2, b.top); ctx.stroke();
      ctx.globalAlpha = 1;
      // feuilles
      for (k = 0; k < b.leaves.length; k++) {
        var lf = b.leaves[k], u = 1 - lf.y, ly = H - u * h, lx = bx + sway * u * u;
        var a = lf.ang * lf.side + Math.sin(t * 1.3 + lf.ph) * 0.12;
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(a + (lf.side > 0 ? 0.6 : 2.54));
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(lf.len * 0.5, -lf.len * 0.12, lf.len, 0); ctx.quadraticCurveTo(lf.len * 0.5, lf.len * 0.1, 0, 0); ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawSlash(dt) {
    if (slash < 0) return;
    slash += dt;
    var d = 0.9, p = slash / d;
    if (p >= 1) { slash = -1; return; }
    var grow = ease(clamp(p / 0.35, 0, 1)), fade = 1 - clamp((p - 0.3) / 0.7, 0, 1);
    var x0 = -W * 0.05, y0 = H * 0.92, x1 = W * 1.05, y1 = H * 0.12;
    var xe = x0 + (x1 - x0) * grow, ye = y0 + (y1 - y0) * grow;
    ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
    ctx.globalAlpha = 0.35 * fade; ctx.strokeStyle = rgba(col, 1); ctx.lineWidth = H * 0.03 * fade + 1;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(xe, ye); ctx.stroke();
    ctx.globalAlpha = 0.95 * fade; ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1.5, H * 0.003 * fade);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(xe, ye); ctx.stroke();
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }

  var boltTimer = 1.5;

  function frame() {
    var ts = now();
    var t = (ts - start) / 1000, dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts;
    // contrôle de performance : si les images sont trop lentes, on baisse la qualité
    frames++; slowAcc = slowAcc * 0.95 + (dt > 0.026 ? 1 : 0) * 0.05;
    if (frames > 120 && slowAcc > 0.5 && quality > 0.45) { quality -= 0.25; slowAcc = 0; if (RES > 0.6) { RES -= 0.2; resize(); } }

    // couleur
    if (colT < 1) { colT = Math.min(1, colT + dt / 1.6); col = mixc(colFrom, colTo, ease(colT)); }
    if (fxMix < 1) fxMix = Math.min(1, fxMix + dt / 1.6);

    // caméra : dérive lente + parallaxe souris
    mouse.x += (mouseT.x - mouse.x) * dt * 2; mouse.y += (mouseT.y - mouse.y) * dt * 2;
    var drift = reduced ? 0.2 : 1;
    cam.x = (Math.sin(t * 0.045) * W * 0.018 + mouse.x * W * 0.012) * drift;
    cam.y = (Math.cos(t * 0.037) * H * 0.010 + mouse.y * H * 0.008) * drift;

    // ciel
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#05030b"); g.addColorStop(0.45, "#0d0819"); g.addColorStop(0.75, "#170f29"); g.addColorStop(1, "#0b0713");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var hz = ctx.createRadialGradient(W * 0.65, H * 0.7, 0, W * 0.65, H * 0.7, W * 0.7);
    hz.addColorStop(0, rgba(col, fx === "demon" ? 0.22 : 0.13)); hz.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = hz; ctx.fillRect(0, 0, W, H);

    ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 0.7); ctx.drawImage(L.stars, -cam.x * 0.05, -cam.y * 0.05); ctx.globalAlpha = 1;
    drawMoon(t);
    // nuages fins devant la lune
    drawMistLayer(L.mistA, H * 0.12, 0.35, 0.55, t, 0.1);
    drawGlitch(t, fx === "lune" ? fxMix : 0);
    if (fx === "foudre" && !reduced) { boltTimer -= dt; if (boltTimer <= 0) { makeBolt(); boltTimer = rnd(1.2, 3.2); } }
    drawBolts(dt);

    ctx.drawImage(L.far, -W * 0.05 - cam.x * 0.25, -cam.y * 0.25);
    drawMistLayer(L.mistB, H * 0.42, 0.6, fx === "brume" ? 0.9 : 0.5, t, 0.3);
    ctx.drawImage(L.mid, -W * 0.05 - cam.x * 0.45, -cam.y * 0.45);
    drawMistLayer(L.mistA, H * 0.52, 0.9, fx === "brume" ? 0.85 : 0.45, t, 0.5);
    drawParts(false);
    ctx.drawImage(L.shrine, -W * 0.03 - cam.x * 0.6, -cam.y * 0.6);
    drawLanterns(t);
    ctx.drawImage(L.near, -W * 0.05 - cam.x * 0.8, H * 0.04 - cam.y * 0.8);
    drawMistLayer(L.mistB, H * 0.62, 1.3, fx === "brume" ? 1 : (fx === "demon" ? 0.7 : 0.35), t, 0.9);

    var rib = (fx === "eau" || fx === "flamme" || fx === "vent") ? fxMix : 0;
    if (!reduced) drawRibbons(t, fx, rib * quality);
    updateParts(dt);
    drawParts(true);
    drawBamboo(t);

    if (fx === "demon") { ctx.fillStyle = rgba([60, 0, 10], 0.18 * fxMix); ctx.fillRect(0, 0, W, H); }
    drawSlash(dt);
    if (flash > 0) { ctx.fillStyle = "rgba(255,250,235," + flash + ")"; ctx.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 1.4); }

    raf(frame);
  }

  function resize() {
    var cw = window.innerWidth, ch = window.innerHeight, r = RES;
    if (cw * r > 1920) r = 1920 / cw;
    W = Math.max(320, Math.round(cw * r)); H = Math.max(180, Math.round(ch * r));
    cv.width = W; cv.height = H;
    build();
  }

  /* ---------- API ---------- */

  S.setBreath = function (b) {
    var target = hex(b.color);
    colFrom = col.slice(); colTo = target; colT = 0;
    if (b.fx !== fx) { fxPrev = fx; fx = b.fx; fxMix = 0; }
    if (!reduced && start) slash = 0;
    if (fx !== "foudre") boltTimer = 0.6;
  };

  S.init = function (canvasId, moonSrc) {
    cv = document.getElementById(canvasId);
    if (!cv || !cv.getContext) return false;
    ctx = cv.getContext("2d");
    resize();
    var to;
    window.addEventListener("resize", function () { clearTimeout(to); to = setTimeout(resize, 150); });
    window.addEventListener("mousemove", function (e) { mouseT.x = e.clientX / window.innerWidth - 0.5; mouseT.y = e.clientY / window.innerHeight - 0.5; });
    var img = new Image();
    img.onload = function () { moonImg = img; moonTintKey = ""; };
    img.src = moonSrc;
    start = last = now();
    raf(frame);
    return true;
  };
})();
