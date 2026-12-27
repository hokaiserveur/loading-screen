/*
 * Lecteur de clips du loading screen.
 * - Lit les clips de HOKAI_CLIPS en plein écran, dans un ordre aléatoire,
 *   sans repasser le même clip avant que tous les autres soient passés.
 * - Un seul clip est chargé à la fois (léger pendant la connexion).
 * - Dans GMod, le navigateur se fige pendant que le jeu charge : on démarre tout de suite, et tant que
 *   des données arrivent on attend. En cas d'échec on réessaie sans fin. En attendant la première
 *   image du film, clips/attente.jpg est affichée. Jamais d'écran noir.
 * ES5 uniquement (navigateur de GMod).
 */
(function () {
  "use strict";
  var list = window.HOKAI_CLIPS || [];
  var P = window.HokaiClips = { active: false, muted: false, volume: 0.45 };
  if (!list.length) return;

  var test = document.createElement("video");
  if (!test.canPlayType || !test.canPlayType('video/webm; codecs="vp8, vorbis"')) return;

  var wrap = document.createElement("div"), v = document.createElement("video"), veil = document.createElement("div");
  wrap.id = "clips"; veil.id = "clips-veil";
  v.setAttribute("playsinline", ""); v.preload = "auto"; v.loop = false;
  wrap.appendChild(v); wrap.appendChild(veil);
  var slashCv = document.createElement("canvas"); slashCv.id = "clips-slash"; wrap.appendChild(slashCv);
  // sous la vignette, le katana et l interface
  document.body.insertBefore(wrap, document.getElementById("vignette"));

  var bag = [], last = null, fails = 0, watchdog = null, started = false;

  function nextSrc() {
    if (!bag.length) {
      bag = list.slice();
      for (var i = bag.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
      if (bag.length > 1 && bag[bag.length - 1] === last) { var x = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = x; }
    }
    last = bag.pop();
    return last;
  }

  function show(on, playing) {
    P.active = on;
    wrap.className = on ? (playing ? "on lecture" : "on") : "";
    var b = document.body.className.replace(/\s*clips-on/g, "");
    document.body.className = on ? b + " clips-on" : b;
  }

  function applyAudio() { v.muted = P.muted; v.volume = Math.max(0, Math.min(1, P.volume)); }

  function play() {
    clearTimeout(watchdog);
    var src = nextSrc();
    veil.className = "dark";
    v.src = src;
    applyAudio();
    try { v.load(); } catch (e) {}
    var pr = null;
    try { pr = v.play(); } catch (e) {}
    if (pr && pr["catch"]) pr["catch"](function (e) {
      if (e && e.name && e.name !== "NotAllowedError") return; // autre souci : géré par « error »
      // lecture avec son refusée (navigateur classique) : on relance en muet
      v.muted = true; try { v.play(); } catch (e2) {}
    });
    arm(30000);   // plus aucune donnée pendant 30 s : on réessaie
  }

  function arm(ms) { clearTimeout(watchdog); watchdog = setTimeout(fail, ms); }

  function fail() {
    fails++; started = false;
    show(true, false);                                       // image d'attente
    clearTimeout(watchdog);
    watchdog = setTimeout(play, Math.min(8000, 1000 * fails));
  }

  // des données arrivent mais la lecture n'a pas commencé : on repousse la limite et on relance
  v.addEventListener("progress", function () { if (!started) arm(30000); });
  v.addEventListener("canplay", function () { if (v.paused) { try { var q = v.play(); if (q && q["catch"]) q["catch"](function () {}); } catch (e) {} } });

  v.addEventListener("playing", function () {
    clearTimeout(watchdog); fails = 0; started = true;
    show(true, true); veil.className = "";
  });
  v.addEventListener("error", fail);
  v.addEventListener("ended", function () {
    if (list.length < 2) { v.currentTime = 0; v.play(); return; }
    // coup de sabre de transition (dessiné par main.js) puis clip suivant
    if (window.HokaiSlash) window.HokaiSlash();
    veil.className = "dark";
    setTimeout(play, 350);
  });
  // si le flux se bloque longtemps en cours de route
  v.addEventListener("waiting", function () { clearTimeout(watchdog); started = false; arm(30000); });

  // Coup de sabre lumineux entre deux clips
  var raf = window.requestAnimationFrame || window.webkitRequestAnimationFrame || function (f) { return setTimeout(f, 16); };
  window.HokaiSlash = function () {
    var W = slashCv.width = window.innerWidth, H = slashCv.height = window.innerHeight, g = slashCv.getContext("2d"), t0 = +new Date();
    (function step() {
      var p = (+new Date() - t0) / 700; g.clearRect(0, 0, W, H);
      if (p >= 1) return;
      var k = p < 0.4 ? p / 0.4 : 1, a = p < 0.4 ? 1 : 1 - (p - 0.4) / 0.6;
      var x0 = -W * 0.05, y0 = H * 1.05, x1 = x0 + (W * 1.1) * k, y1 = y0 - (H * 1.1) * k;
      g.lineCap = "round"; g.globalCompositeOperation = "lighter";
      g.strokeStyle = "rgba(170,120,255," + (0.35 * a) + ")"; g.lineWidth = H * 0.04 * a + 1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = "rgba(255,255,255," + a + ")"; g.lineWidth = Math.max(2, H * 0.004); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      raf(step);
    })();
  };

  P.setMuted = function (m) { P.muted = m; applyAudio(); };
  P.setVolume = function (x) { P.volume = x; applyAudio(); };
  P.start = function () { if (!started && !watchdog) play(); };

  // Démarrage immédiat : chaque seconde compte, le chargement peut être court
  show(true, false);
  play();
})();
