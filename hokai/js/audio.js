/*
 * HOKAI — ambiance sonore générée en direct (Web Audio).
 * Aucun fichier audio : vent filtré + notes de koto synthétisées (gamme japonaise miyako-bushi).
 * Donc aucun problème de droits. Si le navigateur n'a pas Web Audio, le bouton se masque.
 */
(function () {
  "use strict";
  var A = window.HokaiAudio = {};
  var AC = window.AudioContext || window.webkitAudioContext;
  var ac = null, master = null, verb = null, windGain = null, running = false, timer = null;
  var vol = 0.35, muted = false;
  // miyako-bushi sur mi : mi, fa, la, si, do
  var SCALE = [164.81, 174.61, 220.0, 246.94, 261.63, 329.63, 349.23, 440.0, 493.88, 523.25];

  A.supported = !!AC;

  function impulse(sec, decay) {
    var rate = ac.sampleRate, len = rate * sec, buf = ac.createBuffer(2, len, rate), c, i, d;
    for (c = 0; c < 2; c++) { d = buf.getChannelData(c); for (i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return buf;
  }

  function wind() {
    var len = ac.sampleRate * 4, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0), i, last = 0;
    for (i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } // bruit brun
    var src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420; lp.Q.value = 0.6;
    var lfo = ac.createOscillator(), lfoG = ac.createGain(); lfo.frequency.value = 0.07; lfoG.gain.value = 260;
    lfo.connect(lfoG); lfoG.connect(lp.frequency);
    windGain = ac.createGain(); windGain.gain.value = 0.32;
    src.connect(lp); lp.connect(windGain); windGain.connect(master);
    src.start(0); lfo.start(0);
  }

  // Note de koto : Karplus-Strong simplifié via un buffer pré-calculé
  function pluck(freq, when, gain) {
    var rate = ac.sampleRate, dur = 3.2, len = (rate * dur) | 0, buf = ac.createBuffer(1, len, rate), d = buf.getChannelData(0);
    var period = Math.round(rate / freq), ring = new Float32Array(period), i, idx = 0;
    for (i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
    for (i = 0; i < len; i++) {
      var nxt = (idx + 1) % period, v = ring[idx];
      ring[idx] = 0.4985 * (v + ring[nxt]);
      d[i] = v; idx = nxt;
    }
    var s = ac.createBufferSource(); s.buffer = buf;
    var g = ac.createGain(); g.gain.value = gain;
    var hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 120;
    s.connect(hp); hp.connect(g); g.connect(master); g.connect(verb);
    s.start(when);
  }

  function phrase() {
    if (!running) return;
    var t = ac.currentTime + 0.05, n = 1 + ((Math.random() * 3) | 0), i, base = (Math.random() * 5) | 0;
    for (i = 0; i < n; i++) {
      var note = SCALE[Math.min(SCALE.length - 1, base + ((Math.random() * 5) | 0))];
      pluck(note, t + i * (0.18 + Math.random() * 0.35), 0.22 - i * 0.04);
    }
    timer = setTimeout(phrase, 2600 + Math.random() * 4200);
  }

  function apply() { if (master) master.gain.setTargetAtTime(muted ? 0 : vol, ac.currentTime, 0.4); }

  A.start = function (volume) {
    if (!AC || running) return;
    try {
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      verb = ac.createConvolver(); verb.buffer = impulse(3.5, 2.4);
      var vg = ac.createGain(); vg.gain.value = 0.55; verb.connect(vg); vg.connect(master);
      if (volume != null) vol = volume;
      wind(); running = true; apply();
      timer = setTimeout(phrase, 1500);
    } catch (e) { running = false; A.supported = false; }
  };
  A.resume = function () { if (ac && ac.state === "suspended" && ac.resume) ac.resume(); };
  A.isSuspended = function () { return !!(ac && ac.state === "suspended"); };
  A.setVolume = function (v) { vol = v; apply(); };
  A.setMuted = function (m) { muted = m; apply(); };
  A.isMuted = function () { return muted; };
})();
