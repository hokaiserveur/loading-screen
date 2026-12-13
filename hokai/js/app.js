/*
 * HOKAI — interface du loading screen et branchement sur Garry's Mod.
 * GMod appelle : GameDetails, SetFilesTotal, SetFilesNeeded, DownloadingFile, SetStatusChanged.
 * La progression affichée vient UNIQUEMENT de ces appels. Sans eux, la barre reste en attente.
 * Aperçu dans un navigateur : ajoute ?apercu=1 à l'adresse pour simuler une connexion.
 */
(function () {
  "use strict";
  var CFG = window.HOKAI_CONFIG || {};
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement, body = document.body;

  /* ---------- Mise à l'échelle : 1rem = 10 px sur un écran 1920x1080 ---------- */
  function scaleUI() {
    var w = window.innerWidth, h = window.innerHeight, s = Math.min(w / 1920, h / 1080);
    root.style.fontSize = Math.max(5, 10 * s) + "px";
    if (w / h < 1.45 || w < 900) body.className = body.className.replace(/\s*compact/g, "") + " compact";
    else body.className = body.className.replace(/\s*compact/g, "");
  }
  scaleUI();
  window.addEventListener("resize", scaleUI);

  /* ---------- Grain de film (texture générée) ---------- */
  (function () {
    try {
      var c = document.createElement("canvas"); c.width = c.height = 160;
      var x = c.getContext("2d"), d = x.createImageData(160, 160), i, v;
      for (i = 0; i < d.data.length; i += 4) { v = (Math.random() * 255) | 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      x.putImageData(d, 0, 0);
      $("grain").style.backgroundImage = "url(" + c.toDataURL() + ")";
    } catch (e) { $("grain").style.display = "none"; }
  })();

  /* ---------- Scène ---------- */
  var sceneOk = window.HokaiScene && window.HokaiScene.init("scene", "assets/lune_masque.png");
  if (!sceneOk) $("scene").style.background = "#0b0812";

  /* ---------- Souffles ---------- */
  var breaths = CFG.breaths || [], bi = 0;
  function hexRgb(h) { h = h.replace("#", ""); return parseInt(h.substr(0, 2), 16) + "," + parseInt(h.substr(2, 2), 16) + "," + parseInt(h.substr(4, 2), 16); }
  function paint(b) {
    var rgb = hexRgb(b.color);
    $("b-kanji").style.color = b.color;
    $("b-kanji").style.textShadow = "0 0 40px rgba(" + rgb + ",.55), 0 0 90px rgba(" + rgb + ",.35)";
    $("b-line").style.background = "linear-gradient(90deg, rgba(" + rgb + ",1), rgba(" + rgb + ",0))";
    $("b-line").style.background = "-webkit-linear-gradient(left, rgba(" + rgb + ",1), rgba(" + rgb + ",0))";
    $("fill").style.background = "-webkit-linear-gradient(left, rgba(" + rgb + ",.15), rgba(" + rgb + ",1))";
    $("fill").style.background = "linear-gradient(90deg, rgba(" + rgb + ",.15), rgba(" + rgb + ",1))";
    $("fill").style.boxShadow = "0 0 18px rgba(" + rgb + ",.75)";
    $("edge").style.boxShadow = "0 0 14px 3px rgba(" + rgb + ",.9)";
    $("indet").style.background = "-webkit-linear-gradient(left, rgba(" + rgb + ",0), rgba(" + rgb + ",1), rgba(" + rgb + ",0))";
    $("indet").style.background = "linear-gradient(90deg, rgba(" + rgb + ",0), rgba(" + rgb + ",1), rgba(" + rgb + ",0))";
    $("p-dot").style.background = b.color;
    $("p-dot").style.boxShadow = "0 0 10px " + b.color;
    $("pct-num").style.textShadow = "0 0 30px rgba(" + rgb + ",.45)";
    var dots = $("card-dots").getElementsByTagName("span"), i;
    for (i = 0; i < dots.length; i++) dots[i].style.background = dots[i].className === "on" ? b.color : "";
  }
  function showBreath(first) {
    var b = breaths[bi];
    if (!b) return;
    if (window.HokaiScene && sceneOk) window.HokaiScene.setBreath(b);
    if (first) { setBreathText(b); paint(b); return; }
    $("breath").className = "enter d2 swap";
    setTimeout(function () { setBreathText(b); $("breath").className = "enter d2"; }, 450);
    paint(b);
  }
  function setBreathText(b) { $("b-kanji").innerHTML = b.kanji; $("b-jp").innerHTML = b.jp; $("b-name").innerHTML = b.nom; }
  showBreath(true);
  setInterval(function () { bi = (bi + 1) % breaths.length; showBreath(false); }, CFG.breathDuration || 14000);

  /* ---------- Messages d'ambiance ---------- */
  var msgs = CFG.messages || [], mi = 0;
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  msgs = shuffle(msgs.slice());
  if (msgs.length) $("msg").innerHTML = esc(msgs[0]);
  setInterval(function () {
    if (msgs.length < 2) return;
    $("msg").className = "enter d3 out";
    setTimeout(function () { mi = (mi + 1) % msgs.length; $("msg").innerHTML = esc(msgs[mi]); $("msg").className = "enter d3"; }, 650);
  }, CFG.messageDuration || 7000);

  /* ---------- Cartes d'info ---------- */
  var cards = CFG.cards || [], ci = 0;
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function fmt(s) {
    return esc(s).replace(/\[([^\]]{1,6})\]/g, "<kbd>$1</kbd>").replace(/(^|\s)(\/[a-z_]+)/g, "$1<code>$2</code>");
  }
  (function () { var h = "", i; for (i = 0; i < cards.length; i++) h += "<span></span>"; $("card-dots").innerHTML = h; })();
  function showCard(first) {
    var c = cards[ci]; if (!c) { $("card").style.display = "none"; return; }
    function put() {
      $("card-title").innerHTML = esc(c.titre); $("card-text").innerHTML = fmt(c.texte);
      var dots = $("card-dots").getElementsByTagName("span"), i;
      for (i = 0; i < dots.length; i++) dots[i].className = i === ci ? "on" : "";
      paint(breaths[bi] || { color: "#a46bff" });
    }
    if (first) { put(); return; }
    $("card-body").className = "out";
    setTimeout(function () { put(); $("card-body").className = ""; }, 450);
  }
  showCard(true);
  setInterval(function () { ci = (ci + 1) % cards.length; showCard(false); }, CFG.cardDuration || 9000);

  $("discord-txt").innerHTML = esc(CFG.discord || "");
  if (!CFG.discord) $("discord").style.display = "none";

  /* ---------- Son ---------- */
  var AU = window.HokaiAudio, gameVolume = 1, audioStarted = false;
  var ico = ""; for (var k = 0; k < 4; k++) ico += "<i></i>"; $("audio-ico").innerHTML = ico;
  var storedMute = null; try { storedMute = window.localStorage && localStorage.getItem("hokai_muet"); } catch (e) {}
  var wantMute = storedMute === "1" || !(CFG.audioVolume > 0);
  function refreshAudioBtn() {
    var m = !audioStarted || AU.isMuted() || AU.isSuspended();
    $("audio-btn").className = m ? "muted" : "";
    $("audio-txt").innerHTML = m ? "Son coupé" : "Son";
  }
  function startAudio() {
    if (!AU || !AU.supported || audioStarted) return;
    AU.start((CFG.audioVolume || 0.35) * gameVolume); audioStarted = true;
    AU.setMuted(wantMute); refreshAudioBtn();
    setTimeout(refreshAudioBtn, 600);
  }
  if (!AU || !AU.supported) $("audio-btn").style.display = "none";
  else {
    $("audio-btn").onclick = function () {
      if (!audioStarted) { wantMute = false; startAudio(); }
      else if (AU.isSuspended()) { AU.resume(); AU.setMuted(false); }
      else AU.setMuted(!AU.isMuted());
      try { localStorage.setItem("hokai_muet", AU.isMuted() ? "1" : "0"); } catch (e) {}
      setTimeout(refreshAudioBtn, 100);
    };
    document.addEventListener("keydown", function () { if (AU.isSuspended()) { AU.resume(); setTimeout(refreshAudioBtn, 100); } });
    refreshAudioBtn();
  }

  /* ---------- Progression réelle ---------- */
  // Étapes : 0 Connexion [0-6 %], 1 Workshop [6-55 %], 2 Fichiers [55-88 %], 3 Monde [88-100 %]
  var P = { stage: -1, target: 0, shown: 0, total: 0, needed: 0, dl: 0, ws: null, world: 0, real: false };
  var RANGES = [[0, 6], [6, 55], [55, 88], [88, 99]];

  var STATUS = [
    [/retriev|request|server info|connect/i, 0, "Récupération des infos du serveur"],
    [/workshop complete/i, 1, "Workshop terminé"],
    [/workshop|addon|mount/i, 1, null],
    [/download/i, 2, null],
    [/client info sent/i, 3, "Infos client envoyées"],
    [/client info/i, 3, "Envoi des infos client"],
    [/lua started/i, 3, "Lua démarré"],
    [/lua/i, 3, "Démarrage du Lua"],
    [/precach|loading|map|parsing|spawn|world|entities|game/i, 3, null]
  ];
  var WORDS = [[/Downloading/gi, "Téléchargement"], [/Mounting/gi, "Montage"], [/addons?/gi, "addons"], [/ of /gi, " sur "],
               [/Loading/gi, "Chargement"], [/Precaching/gi, "Préchargement"], [/Parsing game info/gi, "Lecture des infos de jeu"],
               [/Fetching/gi, "Récupération"], [/Extracting/gi, "Extraction"], [/Sending/gi, "Envoi"]];
  function translate(s) { for (var i = 0; i < WORDS.length; i++) s = s.replace(WORDS[i][0], WORDS[i][1]); return s; }

  function setStage(st) {
    if (st < P.stage) return;
    P.stage = st;
    var lis = $("steps").getElementsByTagName("li"), i;
    for (i = 0; i < lis.length; i++) lis[i].className = i < st ? "done" : (i === st ? "on" : "");
  }
  function markReal() {
    if (!P.real) { P.real = true; body.className = body.className.replace(/\s*waiting/g, ""); }
  }
  function compute() {
    var st = Math.max(0, P.stage), r = RANGES[st], f = 0;
    if (st === 1 && P.ws) f = P.ws[0] / Math.max(1, P.ws[1]);
    if (st === 2 && P.total > 0) f = (P.needSet ? Math.max(P.total - P.needed, P.dl) : P.dl) / P.total;
    if (st === 3) f = 1 - Math.pow(0.6, P.world);
    var v = r[0] + (r[1] - r[0]) * Math.max(0, Math.min(1, f));
    if (v > P.target) P.target = v;
  }
  function status(txt) {
    var s = String(txt || ""), i, m, label = null, st = P.stage < 0 ? 0 : P.stage;
    for (i = 0; i < STATUS.length; i++) if (STATUS[i][0].test(s)) { st = Math.max(st, STATUS[i][1]); label = STATUS[i][2]; break; }
    m = s.match(/(\d+)\s*(?:\/|of|sur)\s*(\d+)/i);
    if (m && st === 1) P.ws = [+m[1], +m[2]];
    if (st === 3) P.world++;
    setStage(st);
    $("status").innerHTML = esc(label || translate(s) || "Chargement…");
    compute();
  }

  window.GameDetails = function (servername, serverurl, mapname, maxplayers, steamid, gamemode, volume) {
    markReal(); setStage(0);
    if (servername) $("srv-name").innerHTML = esc(servername);
    if (mapname) $("srv-map").innerHTML = esc(mapname);
    if (gamemode) $("srv-mode").innerHTML = esc(gamemode);
    if (maxplayers) $("srv-max").innerHTML = esc(maxplayers);
    var v = parseFloat(volume);
    if (!isNaN(v)) { gameVolume = Math.max(0, Math.min(1, v)); if (audioStarted) AU.setVolume((CFG.audioVolume || 0.35) * gameVolume); }
    $("status").innerHTML = "Connexion établie";
    compute();
    if (gameVolume > 0) startAudio();
  };
  window.SetFilesTotal = function (n) { markReal(); P.total = +n || 0; setStage(2); compute(); };
  window.SetFilesNeeded = function (n) { markReal(); P.needed = +n || 0; P.needSet = true; setStage(2); compute(); };
  window.DownloadingFile = function (f) {
    markReal(); P.dl++; setStage(2);
    var name = String(f || "").replace(/^.*[\/\\]/, "");
    $("file").innerHTML = esc(name ? "↓ " + name : "");
    $("status").innerHTML = "Téléchargement des fichiers" + (P.total ? " — " + Math.min(P.total, P.needSet ? Math.max(P.total - P.needed, P.dl) : P.dl) + " / " + P.total : "");
    compute();
  };
  window.SetStatusChanged = function (s) { markReal(); status(s); };

  // Animation de la barre (lissage visuel vers la valeur réelle, jamais au-delà)
  function tick() {
    if (P.real) {
      P.shown += (P.target - P.shown) * 0.08;
      if (P.target - P.shown < 0.05) P.shown = P.target;
      $("fill").style.width = P.shown.toFixed(2) + "%";
      $("pct-num").innerHTML = Math.floor(P.shown);
    }
    setTimeout(tick, 33);
  }
  body.className += " waiting";
  tick();

  /* ---------- Apparition ---------- */
  setTimeout(function () { body.className += " ready"; }, 80);

  /* ---------- Aperçu navigateur (?apercu=1) : simulation clairement marquée ---------- */
  if (/[?&]apercu=1/.test(location.search)) {
    $("corner").insertAdjacentHTML("afterbegin", '<span class="chip" style="margin-right:.8rem"><b>APERÇU</b></span>');
    var seq = [], d = 600, j;
    seq.push([d, function () { GameDetails("HOKAI Demon Slayer — discord.gg/hokaids", "", "rp_hokai_village", "64", "", "DarkRP", "0.6"); }]);
    seq.push([d += 900, function () { SetStatusChanged("Retrieving server info"); }]);
    for (j = 1; j <= 24; j++) (function (j) { seq.push([d += 420, function () { SetStatusChanged("Downloading " + j + " of 24 addons"); }]); })(j);
    seq.push([d += 500, function () { SetStatusChanged("Workshop Complete"); SetFilesTotal(40); SetFilesNeeded(40); }]);
    for (j = 1; j <= 40; j++) (function (j) { seq.push([d += 160, function () { DownloadingFile("materials/hokai/tex_" + j + ".vtf"); SetFilesNeeded(40 - j); }]); })(j);
    seq.push([d += 600, function () { SetStatusChanged("Sending client info"); }]);
    seq.push([d += 1200, function () { SetStatusChanged("Starting Lua..."); }]);
    seq.push([d += 1500, function () { SetStatusChanged("Lua Started!"); }]);
    seq.push([d += 1500, function () { SetStatusChanged("Loading map"); }]);
    for (j = 0; j < seq.length; j++) setTimeout(seq[j][1], seq[j][0]);
  }
})();
