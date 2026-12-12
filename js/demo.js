/* Periodic Table Sound - (c) 2026 Alessio Guarino - MIT License */
/* demo.js - "Tre Strati": 24 secondi di musica elettronica generata dal
   motore del progetto con la Web Audio API. Tre strati soli: basso, beat e
   melodia. Nessun campione, nessun file audio, nessun effetto, nessuna
   sezione complicata. La partitura e' scritta in numeri atomici, quindi la
   luce sulla tavola e' sempre l'elemento che suona davvero, e ogni nota
   tonale viene adattata alla scala attiva. */

(function () {
  'use strict';

  var BPM = 120, BEAT = 60 / BPM, BAR = BEAT * 4;
  var TOTAL = 24, BUS = 'demo', PRE = 0.06;
  var TITLE = 'Tre Strati', SUB = 'The Layers';

  /* componenti del kit: la famiglia chimica dell'elemento sceglie il suono */
  var DR = { kick: 3, snare: 5, hat: 9 };

  var $ = function (id) { return document.getElementById(id); };
  var byZ = {}, zIdx = {}, tiles = [];
  var ev = [], ev0 = null;
  var scaleCheck = { tot: 0, ok: 0, id: '', root: 0 };

  var state = 'idle';           /* idle | playing | paused | ended */
  var played = false;
  var inited = false;           /* la partitura e' pronta? */
  var pending = false;          /* un tocco e' arrivato prima? */
  var pendingCtx = null;
  var mainBtn = null;
  var base = 0, pos = 0, vol = 0.85;
  var handles = [], lit = {}, curFg = null;
  var startToken = 0, ticker = null, raf = null, checkTimer = null, lastTick = 0;

  function fmtTime(s) {
    var m = Math.floor(s / 60), r = s - m * 60;
    return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1);
  }

  /* ================= partitura: tre strati ================= */
  function N(t, dur, z, tim, vel, fg) {
    ev.push({ t: t, dur: dur, z: z, tim: tim, vel: vel, fg: fg !== false });
  }

  function buildScore() {
    ev = [];
    var bars = Math.round(TOTAL / BAR);       /* 12 battute da 2 secondi */
    var i, k;
    /* 1. basso: ottave pulsanti */
    for (i = 0; i < bars; i++) {
      var b = i * BAR;
      var root = (i % 4 < 2) ? 13 : 20;       /* Do4 / Sol4 */
      for (k = 0; k < 8; k++) {
        N(b + k * (BEAT / 2), BEAT * 0.42, root, 'organo', (k % 2 === 0) ? 0.42 : 0.26, false);
      }
    }
    /* 2. beat: cassa, rullante e hi-hat */
    for (i = 0; i < bars; i++) {
      var b2 = i * BAR;
      N(b2, 0.40, DR.kick, 'batteria', 0.60, false);
      N(b2 + BEAT, 0.40, DR.kick, 'batteria', 0.52, false);
      N(b2 + 2 * BEAT, 0.40, DR.kick, 'batteria', 0.60, false);
      N(b2 + 3 * BEAT, 0.40, DR.kick, 'batteria', 0.52, false);
      N(b2 + BEAT, 0.30, DR.snare, 'batteria', 0.40, false);
      N(b2 + 3 * BEAT, 0.30, DR.snare, 'batteria', 0.40, false);
      for (k = 0; k < 4; k++) N(b2 + (k * 2 + 1) * (BEAT / 2), 0.12, DR.hat, 'batteria', 0.22, false);
    }
    /* 3. melodia: il motivo sulla campana, una frase ogni due battute */
    var f1 = [37, 39, 41, 44, 41, 39];
    var f2 = [39, 41, 44, 46, 44, 41];
    for (i = 0; i < bars / 2; i++) {
      var f = (i % 2 === 0) ? f1 : f2;
      var t0 = i * 2 * BAR;
      for (k = 0; k < f.length; k++) {
        N(t0 + k * BEAT, BEAT * 0.92, f[k], 'campana', 0.38, k === 0);
      }
    }
    ev.sort(function (a, b) { return a.t - b.t; });
    ev0 = ev.map(function (e) { return e.z; });
  }

  /* ================= la scala attiva ================= */
  var SCALE_STEPS = {
    'maggiore':  [0, 2, 4, 5, 7, 9, 11],
    'minore':   [0, 2, 3, 5, 7, 8, 10],
    'pent-mag': [0, 2, 4, 7, 9],
    'pent-min': [0, 3, 5, 7, 10]
  };
  function activeScale() {
    var sel = document.getElementById('scaleSel');
    var rt = document.getElementById('scaleRoot');
    var id = sel ? sel.value : 'pent-mag';
    var root = rt ? (parseInt(rt.value, 10) || 0) : 0;
    if (!SCALE_STEPS[id]) { id = 'pent-mag'; root = 0; }
    return { id: id, root: root, steps: SCALE_STEPS[id] };
  }
  function elementNear(midi, k) {
    var best = null, bestD = 99999;
    for (var j = 0; j < ELEMENTS.length; j++) {
      if (ELEMENTS[j].k !== k) continue;
      var d = Math.abs(ELEMENTS[j].midi - midi);
      if (d < bestD) { bestD = d; best = ELEMENTS[j]; }
    }
    return best;
  }
  /* Ogni nota tonale viene spostata sul grado piu' vicino della scala attiva,
     mantenendo il contorno. Il kit non segue la scala. */
  function adaptToScale() {
    if (!ev0) return;
    var sc = activeScale();
    scaleCheck = { tot: 0, ok: 0, id: sc.id, root: sc.root };
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      e.z = ev0[i];
      if (e.tim === 'batteria') continue;
      var el = byZ[e.z];
      if (!el) continue;
      var rel = ((el.k - sc.root) % 12 + 12) % 12;
      var best = 0, bestD = 99;
      for (var s = 0; s < sc.steps.length; s++) {
        var d = Math.abs(sc.steps[s] - rel);
        if (d < bestD) { bestD = d; best = s; }
      }
      var tk = (sc.root + sc.steps[best]) % 12;
      if (tk === el.k) continue;
      var ne = elementNear(el.midi, tk);
      if (ne) e.z = ne.z;
    }
    for (i = 0; i < ev.length; i++) {
      var e3 = ev[i];
      if (e3.tim === 'batteria') continue;
      scaleCheck.tot++;
      var el3 = byZ[e3.z];
      if (el3 && sc.steps.indexOf(((el3.k - sc.root) % 12 + 12) % 12) >= 0) scaleCheck.ok++;
    }
  }

  /* ================= luci sulla tavola ================= */
  function light(idx, on) {
    if (!tiles.length) tiles = document.querySelectorAll('#ptable .el');
    var t = tiles[idx];
    if (!t) return;
    if (t.classList.contains('demo-on') !== !!on) t.classList.toggle('demo-on', !!on);
  }
  function clearLights() {
    for (var k in lit) light(+k, false);
    lit = {};
  }
  /* gli elementi che stanno suonando (il kit non e' un elemento) */
  function lightAt(p) {
    var on = {};
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (e.tim === 'batteria') continue;
      if (e.t <= p && p < e.t + e.dur) {
        var idx = zIdx[e.z];
        if (idx != null) on[idx] = true;
      }
    }
    for (var k in lit) if (!on[k]) { light(+k, false); delete lit[k]; }
    for (var j in on) if (!lit[j]) { light(+j, true); lit[j] = true; }
  }

  /* ================= interfaccia ================= */
  function showPlayer(on) {
    var p = $('demoPlayer');
    if (!p) return;
    if (on) { p.hidden = false; p.classList.add('on'); }
    else p.classList.remove('on');
    if (document.body) document.body.classList.toggle('demo-open', !!on);
  }
  function updateButtons() {
    var b = $('demoPlay');
    if (b) {
      b.innerHTML = state === 'playing' ? '&#10073;&#10073;' : '&#9654;';
      b.title = state === 'playing' ? 'Pausa' : 'Riproduci';
    }
    var bs = $('demoStop');
    if (bs) bs.disabled = false;              /* Stop sempre disponibile */
    var br = $('demoReplay');
    if (br) br.disabled = !played;
  }
  function resetCard() {
    var sym = $('demoSym'), nm = $('demoName'), nt = $('demoNote');
    if (sym) sym.textContent = '\u25CF';
    if (nm) nm.textContent = TITLE;
    if (nt) nt.textContent = '24 secondi: basso, beat e melodia';
    curFg = null;
  }
  function cardAt(p) {
    var best = null;
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (e.tim === 'batteria') continue;
      if (e.t <= p && (!best || e.t >= best.t)) best = e;
    }
    if (!best) return;
    var el = byZ[best.z];
    if (!el || curFg === best.z) return;
    curFg = best.z;
    var sym = $('demoSym'), nm = $('demoName');
    if (sym) sym.textContent = el.sym;
    if (nm) nm.textContent = el.name;
  }
  function updateUI(p) {
    var pct = Math.max(0, Math.min(100, p / TOTAL * 100));
    var fill = $('demoFill'), dot = $('demoDot');
    if (fill) fill.style.width = pct + '%';
    if (dot) dot.style.left = pct + '%';
    var t = $('demoTime');
    if (t) t.textContent = fmtTime(p) + ' / ' + fmtTime(TOTAL);
    var lab = $('demoSection');
    if (lab) lab.textContent = TITLE + ' - ' + SUB;
    var met = $('demoMeta');
    if (met) met.textContent = BPM + ' BPM';
  }

  /* ================= toast ================= */
  function toast(msg) {
    var t = $('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._d);
    toast._d = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ================= riproduzione ================= */
  function releaseAll() {
    var c = AudioEngine.context;
    var t = c ? c.currentTime : 0;
    for (var i = 0; i < handles.length; i++) {
      var h = handles[i];
      if (!h || h.stopped) continue;
      h.stopped = true;
      try { AudioEngine.releaseVoice(h, t); } catch (e) {}
    }
    handles = [];
  }
  /* Programma tutte le note con il clock dell'AudioContext: nessun timer,
     nessuna promise: il suono segue il tempo del contesto. */
  function schedule(c) {
    AudioEngine.setBusGain(BUS, vol);
    base = c.currentTime + PRE;
    pos = 0;
    handles = [];
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      var el = byZ[e.z];
      if (!el) continue;
      var when = (base + e.t) - c.currentTime;
      var h = AudioEngine.noteOn(el, when, e.vel, e.dur, 0, e.tim, BUS);
      if (h) handles.push(h);
    }
  }

  /* Il pulsante: crea o riprende il contesto QUI, dentro il gesto del clic,
     poi programma le note. Se il browser tiene l'audio bloccato, si dice
     e il pulsante torna allo stato iniziale. */
  function grabAudio() {
    var c = null;
    try {
      c = AudioEngine.ensure();
      if (c && c.state !== 'running' && c.resume) {
        var pr = c.resume();
        if (pr && pr.catch) pr.catch(function (e) {
          console.warn('[demo] resume() rifiutato:', e && e.name ? e.name : e);
        });
      }
    } catch (e) {
      console.warn('[demo] AudioContext non disponibile:', e);
      c = null;
    }
    return c;
  }

  /* Programma la partitura sul contesto gia' pronto. */
  function begin(c) {
    startToken++;
    var token = startToken;
    played = true;
    if (mainBtn) mainBtn.classList.add('spent');
    adaptToScale();
    releaseAll();
    clearLights();
    resetCard();
    schedule(c);
    state = 'playing';
    showPlayer(true);
    updateButtons();
    startTicker();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    /* Se il contesto non si sveglia, l'audio e' bloccato: lo diciamo */
    if (checkTimer) clearTimeout(checkTimer);
    checkTimer = setTimeout(function () {
      if (token !== startToken) return;
      var st = c.state;
      if (st !== 'running' && st !== 'interrupted') {
        console.warn('[demo] audio bloccato dal browser, stato del contesto:', st);
        stop(true);
        toast("Clicca per attivare l'audio");
      }
    }, 1500);
  }

  function start() {
    if (state === 'playing' || state === 'starting') return;
    /* La tavola non e' ancora costruita: l'audio si prende SUBITO, dentro
       il gesto del clic, e la partitura si programma appena e' pronta. */
    if (!inited) {
      pending = true;
      pendingCtx = grabAudio();
      return;
    }
    var c = grabAudio();
    if (!c) {
      state = 'idle';
      updateButtons();
      toast("Clicca per attivare l'audio");
      return;
    }
    begin(c);
  }

  function pause() {
    if (state !== 'playing') return;
    var c = AudioEngine.context;
    state = 'paused';
    if (c && c.suspend) c.suspend();
    updateButtons();
  }
  function resume() {
    if (state !== 'paused') return;
    var c = AudioEngine.context;
    state = 'playing';
    if (c && c.resume) {
      try {
        var pr = c.resume();
        if (pr && pr.catch) pr.catch(function (e) {
          console.warn('[demo] ripresa rifiutata:', e && e.name ? e.name : e);
        });
      } catch (e) {}
    }
    updateButtons();
  }
  function stop(silent) {
    startToken++;
    if (checkTimer) { clearTimeout(checkTimer); checkTimer = null; }
    releaseAll();
    state = 'idle';
    pos = 0;
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    stopTicker();
    clearLights();
    resetCard();
    updateUI(0);
    updateButtons();
    /* La pausa congela il contesto: dopo lo Stop si rimette in moto, cosi'
       la tavola resta suonabile. */
    var c = AudioEngine.context;
    if (c && c.state === 'suspended' && c.resume) {
      try { c.resume(); } catch (e) {}
    }
    if (!silent) toast('Demo interrotta');
  }
  function finish() {
    releaseAll();
    state = 'ended';
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    stopTicker();
    clearLights();
    updateButtons();
    updateUI(TOTAL);
  }
  /* Il riavvio resta dentro il gesto del clic: niente timer. */
  function replay() {
    stop(true);
    start();
  }
  function interrupt() {
    if (state === 'playing' || state === 'paused') stop(true);
  }

  /* ================= orologio ================= */
  function tick() {
    if (state !== 'playing' && state !== 'paused') return;
    var c = AudioEngine.context;
    if (!c) return;
    var now = Date.now();
    if (lastTick && now - lastTick < 40) return;   /* ~25 aggiornamenti al secondo */
    lastTick = now;
    var p = c.currentTime - base;
    if (p < 0) p = 0;
    if (p > TOTAL) p = TOTAL;
    pos = p;
    updateUI(p);
    lightAt(p);
    cardAt(p);
    if (state === 'playing' && p >= TOTAL - 0.02) finish();
  }
  function loop() {
    tick();
    if (state === 'playing' || state === 'paused') raf = requestAnimationFrame(loop);
  }
  function startTicker() {
    if (ticker == null) ticker = setInterval(tick, 250);
  }
  function stopTicker() {
    if (ticker != null) { clearInterval(ticker); ticker = null; }
  }

  /* Il pulsante principale e il pulsante del player fanno la stessa cosa. */
  function toggle() {
    if (state === 'playing') pause();
    else if (state === 'paused') resume();
    else if (state === 'ended') replay();
    else start();
  }

  /* ================= avvio ================= */
  function init() {
    if (inited) return;
    inited = true;
    buildScore();
    ELEMENTS.forEach(function (el, i) { byZ[el.z] = el; zIdx[el.z] = i; });
    tiles = document.querySelectorAll('#ptable .el');
    var bp = $('demoPlay');
    if (bp) bp.addEventListener('click', toggle);
    var bs = $('demoStop');
    if (bs) bs.addEventListener('click', function () { stop(); });
    var br = $('demoReplay');
    if (br) br.addEventListener('click', function () { replay(); });
    var bv = $('demoVol');
    if (bv) {
      vol = (+bv.value) / 100;
      bv.addEventListener('input', function () {
        vol = (+this.value) / 100;
        AudioEngine.setBusGain(BUS, vol);
      });
    }
    resetCard();
    updateUI(0);
    updateButtons();
    /* Un tocco e' arrivato prima che la tavola fosse pronta: si parte ora,
       con l'audio gia' sbloccato dentro il gesto. */
    if (pending) {
      pending = false;
      var c = pendingCtx;
      pendingCtx = null;
      if (c) begin(c);
      else start();
    }
    /* Un tocco e' arrivato prima ancora (demo.js non era scaricato). */
    if (window.__demoWanted) {
      window.__demoWanted = false;
      start();
    }
  }

  window.Demo = {
    start: start, pause: pause, resume: resume, stop: stop,
    replay: replay, interrupt: interrupt,
    get state() { return state; },
    get position() { return pos; },
    debug: function () {
      var c = AudioEngine.context;
      return {
        state: state, pos: pos, base: base, pre: PRE,
        clock: c ? c.currentTime : 0, ctx: c ? c.state : 'nessuno',
        evLen: ev.length, scaleCheck: scaleCheck, tiles: tiles.length,
        total: TOTAL, bpm: BPM
      };
    }
  };

  /* Il pulsante principale e' collegato subito: un tocco molto rapido,
     prima che il DOM sia completo, non deve restare muto. */
  mainBtn = $('btnDemo');
  if (mainBtn) mainBtn.addEventListener('click', toggle);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
