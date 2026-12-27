/*
 * Interface HOKAI : logo, infos serveur, Discord, son, souffle en cours, cartes d'info,
 * texte de chargement (étape, pourcentage, fichier). main.js l'alimente.
 * ES5 uniquement (navigateur de GMod).
 */
(function () {
  "use strict";
  var C = window.HUD_CONFIG || {};
  var H = window.HokaiHUD = {};
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function fmt(s) { return esc(s).replace(/\[([^\]]{1,6})\]/g, "<kbd>$1</kbd>").replace(/(^|\s)(\/[a-z_]+)/g, "$1<code>$2</code>"); }
  function rgb(hex) { hex = hex.replace("#", ""); return parseInt(hex.substr(0, 2), 16) + "," + parseInt(hex.substr(2, 2), 16) + "," + parseInt(hex.substr(4, 2), 16); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var cards = C.cards || [], dots = "", i;
  for (i = 0; i < cards.length; i++) dots += "<span></span>";

  var hud = document.createElement("div");
  hud.id = "hud";
  hud.innerHTML =
    '<div id="h-head" class="enter"><img id="h-logo" src="assets/logo_hokai_blanc.png" alt="HOKAI">' +
      '<div id="h-srv">Connexion au serveur…</div>' +
      '<div id="h-chips"><span class="h-chip glass"><i>Carte</i><b id="h-map">—</b></span>' +
      '<span class="h-chip glass"><i>Mode</i><b id="h-mode">—</b></span>' +
      '<span class="h-chip glass"><i>Places</i><b id="h-max">—</b></span></div></div>' +
    '<div id="h-corner" class="enter d1">' +
      (C.discord ? '<span class="h-pill glass"><span class="h-dot"></span>' + esc(C.discord) + '</span>' : '') +
      '<span id="h-son" class="h-pill glass clic"><span id="h-eq"><i></i><i></i><i></i><i></i></span><span id="h-sontxt">Son</span></span>' +
      '<span id="h-vol" class="h-pill glass clic"><span id="h-voltrack"><span id="h-volfill"></span><span id="h-volknob"></span></span><span id="h-volnum">45</span></span></div>' +
    '<div id="h-card" class="glass enter d2"><div id="h-kicker">À savoir</div><div id="h-cbody"><div id="h-ctitle"></div><div id="h-ctext"></div></div><div id="h-dots">' + dots + '</div></div>' +
    '<div id="h-breath" class="enter d2"><div id="h-kanji"></div><div id="h-bname"></div><div id="h-bline"></div><div id="h-msg"></div></div>' +
    '<div id="h-prog" class="enter d3"><div id="h-status"><span id="h-sdot"></span><span id="h-stxt">En attente du serveur…</span></div>' +
      '<div id="h-pct"><span id="h-pnum">0</span><span id="h-psign">%</span></div></div>' +
    '<div id="h-under" class="enter d3"><div id="h-file"></div><ol id="h-steps"><li>Connexion</li><li>Téléchargement</li><li>Préparation</li><li>Entrée dans le monde</li></ol></div>';
  document.body.appendChild(hud);
  setTimeout(function () { hud.className += " ready"; }, 300);

  function layout() {
    var r = window.innerWidth / window.innerHeight;
    hud.className = hud.className.replace(/\s*compact/g, "") + (r < 1.5 ? " compact" : "");
  }
  layout(); window.addEventListener("resize", layout);

  /* ---------- Couleur d'accent ---------- */
  var accent = "#9fe3dc";
  function paint() {
    var c = rgb(accent), k = $("h-kanji");
    k.style.color = accent;
    k.style.textShadow = "0 0 3rem rgba(" + c + ",.6), 0 0 8rem rgba(" + c + ",.35), 0 .3rem 1rem rgba(0,0,0,.8)";
    $("h-bline").style.background = "-webkit-linear-gradient(right, rgba(" + c + ",1), rgba(" + c + ",0))";
    $("h-bline").style.background = "linear-gradient(to left, rgba(" + c + ",1), rgba(" + c + ",0))";
    $("h-sdot").style.background = accent; $("h-sdot").style.boxShadow = "0 0 1rem " + accent;
    $("h-pnum").style.color = "#fff"; $("h-pnum").style.textShadow = "0 0 2.4rem rgba(" + c + ",.7), 0 .2rem 1rem rgba(0,0,0,.9)";
    var d = $("h-dots").getElementsByTagName("span");
    for (var j = 0; j < d.length; j++) d[j].style.background = d[j].className === "on" ? accent : "";
  }

  /* ---------- Souffle / monde ---------- */
  var SOUF = C.souffles || {}, curWorld = "slayer", msgs = { slayer: shuffle((C.messagesPourfendeurs || []).slice()), demon: shuffle((C.messagesDemons || []).slice()) }, mi = 0, first = true;
  H.world = function (kind, breath) {
    curWorld = kind;
    var key = kind === "demon" ? "demon" : ((breath && breath.effect) || "none");
    var s = SOUF[key] || SOUF.none || { nom: "", kanji: "" };
    accent = kind === "demon" ? "#ff2a3c" : ((breath && breath.color) || accent);
    function put() {
      $("h-kanji").innerHTML = esc(s.kanji); $("h-bname").innerHTML = esc(s.nom);
      var list = msgs[kind] || []; if (list.length) { mi = (mi + 1) % list.length; $("h-msg").innerHTML = esc(list[mi]); }
    }
    if (first) { put(); paint(); first = false; return; }
    $("h-breath").className = "enter d2 swap";
    setTimeout(function () { put(); $("h-breath").className = "enter d2"; }, 420);
    paint();
  };
  setInterval(function () {
    var list = msgs[curWorld] || []; if (list.length < 2) return;
    $("h-msg").className = "out";
    setTimeout(function () { mi = (mi + 1) % list.length; $("h-msg").innerHTML = esc(list[mi]); $("h-msg").className = ""; }, 600);
  }, C.messageDuration || 7000);

  /* ---------- Cartes ---------- */
  var ci = 0;
  function card(firstTime) {
    var c = cards[ci]; if (!c) { $("h-card").style.display = "none"; return; }
    function put() {
      $("h-ctitle").innerHTML = esc(c.titre); $("h-ctext").innerHTML = fmt(c.texte);
      var d = $("h-dots").getElementsByTagName("span");
      for (var j = 0; j < d.length; j++) d[j].className = j === ci ? "on" : "";
      paint();
    }
    if (firstTime) { put(); return; }
    $("h-cbody").className = "out";
    setTimeout(function () { put(); $("h-cbody").className = ""; }, 450);
  }
  card(true);
  setInterval(function () { ci = (ci + 1) % cards.length; card(false); }, C.cardDuration || 9000);

  /* ---------- Infos serveur ---------- */
  H.details = function (name, map, maxp, mode) {
    if (name) $("h-srv").innerHTML = esc(name);
    if (map) $("h-map").innerHTML = esc(map);
    if (mode) $("h-mode").innerHTML = esc(mode);
    if (maxp) $("h-max").innerHTML = esc(maxp);
    $("h-stxt").innerHTML = "Connexion établie";
    step(0);
  };

  /* ---------- Étapes et texte de statut ---------- */
  var curStep = -1;
  function step(n) {
    if (n < curStep) return; curStep = n;
    var li = $("h-steps").getElementsByTagName("li");
    for (var j = 0; j < li.length; j++) li[j].className = j < n ? "done" : (j === n ? "on" : "");
  }
  var STATUS = [
    [/retriev|request|server info/i, 0, "Récupération des infos du serveur"],
    [/workshop complete/i, 1, "Workshop terminé"],
    [/mount/i, 1, "Montage des addons"],
    [/parsing game info/i, 2, "Lecture des infos de jeu"],
    [/client info sent/i, 2, "Infos client envoyées"],
    [/sending client info/i, 2, "Envoi des infos client"],
    [/received all lua/i, 2, "Fichiers Lua reçus"],
    [/starting lua/i, 3, "Démarrage du Lua"],
    [/lua/i, 2, "Chargement du Lua"],
    [/precach/i, 3, "Préchargement des ressources"],
    [/workshop|download/i, 1, null],
    [/loading/i, 3, "Chargement de la carte"]
  ];
  var WORDS = [[/Downloading/gi, "Téléchargement"], [/addons?/gi, "addons"], [/ of /gi, " sur "], [/Loading/gi, "Chargement"], [/Fetching/gi, "Récupération"], [/Extracting/gi, "Extraction"]];
  H.status = function (s) {
    s = String(s || ""); var label = null, j;
    for (j = 0; j < STATUS.length; j++) if (STATUS[j][0].test(s)) { step(STATUS[j][1]); label = STATUS[j][2]; break; }
    if (curStep >= 2) $("h-file").innerHTML = "";
    if (!label) { label = s; for (j = 0; j < WORDS.length; j++) label = label.replace(WORDS[j][0], WORDS[j][1]); }
    $("h-stxt").innerHTML = esc(label || "Chargement…");
  };
  H.file = function (name, done, total) {
    step(1);
    var n = String(name || "").replace(/^.*[\/\\]/, "");
    $("h-file").innerHTML = n ? "↓ " + esc(n) : "";
    $("h-stxt").innerHTML = "Téléchargement des fichiers" + (total ? " — " + done + " / " + total : "");
  };
  H.progress = function (pct) { $("h-pnum").innerHTML = Math.floor(pct); };

  /* ---------- Son ---------- */
  H.bindMusic = function (isMuted, toggle, hasMusic, getVol, setVol) {
    var b = $("h-son"), box = $("h-vol"), track = $("h-voltrack"), drag = false;
    if (!hasMusic) { b.style.display = box.style.display = "none"; return; }
    function refresh() { var m = isMuted(); b.className = "h-pill glass clic" + (m ? " muet" : ""); $("h-sontxt").innerHTML = m ? "Son coupé" : "Son";
      var p = Math.round(getVol() * 100);
      $("h-volfill").style.width = $("h-volknob").style.left = p + "%"; $("h-volnum").innerHTML = p;
      box.className = "h-pill glass clic" + (m ? " muet" : "");
    }
    // barre de volume : clic, glisser, molette ou flèches haut / bas ; bouger la barre remet le son
    function level(v) { setVol(Math.max(0, Math.min(1, Math.round(v * 100) / 100))); if (isMuted()) toggle(); refresh(); }
    function at(e) { var r = track.getBoundingClientRect(); level((e.clientX - r.left) / r.width); }
    box.onmousedown = function (e) { drag = true; at(e); if (e.preventDefault) e.preventDefault(); };
    document.addEventListener("mousemove", function (e) { if (drag) at(e); });
    document.addEventListener("mouseup", function () { drag = false; });
    box.addEventListener("wheel", function (e) { level(getVol() + (e.deltaY < 0 ? .05 : -.05)); e.preventDefault(); });
    document.addEventListener("keydown", function (e) { if (e.keyCode === 38) level(getVol() + .05); if (e.keyCode === 40) level(getVol() - .05); });
    b.onclick = function (e) { toggle(); refresh(); if (e && e.stopPropagation) e.stopPropagation(); };
    refresh();
  };

  paint();
})();
