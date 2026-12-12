/* Periodic Table Sound - (c) 2026 Alessio Guarino - MIT License */
/* demo.js - "Periodic Symphony": dimostrazione sonora di 90 secondi.

   Tutto il suono nasce dal motore gia' presente nel progetto: ogni evento
   e' un AudioEngine.noteOn (sintesi Web Audio) e il ritmo usa il kit
   elettronico. Nessun campione, nessun file audio, nessun sistema di
   generazione duplicato. La partitura e' scritta in termini di elementi
   (numero atomico), quindi la luce sulla tavola e' sempre l'elemento che
   suona davvero. La scala e' la pentatonica maggiore in Do: ogni grado
   scelto (Do, Re, Mi, Sol, La) e' un elemento reale della tavola. */

(function () {
  'use strict';

  var BPM = 120, BEAT = 60 / BPM, BAR = BEAT * 4, TOTAL = 112, BUS = 'demo';

  var SECTIONS = [
    { t: 0,  name: 'Introduction',     sub: 'The Elements' },
    { t: 15, name: 'Elettronico',      sub: 'The Circuit' },
    { t: 35, name: 'Harmony',          sub: 'The Elements Together' },
    { t: 55, name: 'Rhythm',           sub: 'The Atomic Beat' },
    { t: 70, name: 'Full Composition', sub: 'Periodic Symphony' },
    { t: 90, name: 'Groove',           sub: 'Pulse Finale' }
  ];

  /* Componenti del kit: la famiglia chimica dell'elemento sceglie il
     suono (cassa, rullante, hi-hat...) e la nota lo intona. */
  var DR = {
    kick: 3,   /* Li  alcalino         -> cassa */
    tom1: 4,   /* Be  alcalino-terroso -> tom 1 */
    tom2: 25,  /* Mn  transizione      -> tom 2 */
    tom3: 13,  /* Al  post-transizione -> tom 3 */
    snare: 5,  /* B   metalloidi       -> rullante */
    clap: 6,   /* C   non metalli      -> clap */
    hat: 9,    /* F   alogeni          -> hi-hat */
    crash: 2,  /* He  gas nobili       -> crash */
    ride: 57,  /* La  lantanidi        -> ride */
    rim: 89    /* Ac  attinidi         -> rimshot */
  };

  /* ---------- partitura ---------- */
  var ev = [];
  function N(t, dur, z, tim, vel, fg) {
    ev.push({ t: t, dur: dur, z: z, tim: tim, vel: vel, fg: fg !== false });
  }

  /* arpeggio: una nota ogni "step" secondi, ciclo sulle note indicate */
  function arp(t0, dur, notes, tim, vel, step) {
    var k = 0;
    for (var t = t0; t < t0 + dur - 0.001; t += step) {
      N(t, step * 1.8, notes[k % notes.length], tim, vel, false);
      k++;
    }
  }

  /* ============ 1. INTRODUCTION - The Elements (0-15) ============ */
  function secIntro() {
    N(0.0, 2.8, 1, 'campana', 0.40);   /* H   Do2  */
    N(1.5, 2.0, 3, 'flauto', 0.52);    /* Li  Re3  */
    N(3.0, 1.8, 27, 'campana', 0.38);  /* Co  Re4  */
    N(4.3, 1.5, 17, 'marimba', 0.58);  /* Cl  Mi3  */
    N(5.6, 2.0, 8, 'flauto', 0.50);    /* O   Sol3 */
    N(7.1, 2.4, 25, 'piano', 0.48);    /* Mn  Do4  */
    N(8.9, 1.5, 29, 'marimba', 0.54);  /* Cu  Mi4  */
    N(10.2, 1.8, 22, 'flauto', 0.48);  /* Ti  La4  */
    N(11.6, 2.0, 34, 'campana', 0.36); /* Se  La4  */
    N(13.0, 1.4, 39, 'laser', 0.34);   /* Y   Re5  */
    N(14.1, 1.5, 37, 'flauto', 0.44);  /* Rb  Do5  */
  }

  /* ============ 2. TRACCIA ELETTRONICA - The Circuit (15-35) ============ */
  /* Brano originale, costruito a strati: basso pulsante, beat con il kit
     di batteria, motivo sulla campana, controvoce sul flauto e il delay
     che risponde. Nessun brano o artista di riferimento. */
  function secCircuit() {
    var t0 = 15, bars = 10;
    var i, k;
    /* 1. basso pulsante (ottavi) */
    for (i = 0; i < bars; i++) {
      var bar = t0 + i * BAR;
      var root = (i % 4 < 2) ? 13 : 10;              /* Do3 / La2 */
      for (k = 0; k < 8; k++) {
        N(bar + k * (BEAT / 2), BEAT * 0.40, root, 'organo', (k % 2 === 0) ? 0.48 : 0.30, false);
      }
    }
    /* 2. beat con il kit di batteria */
    for (i = 0; i < bars; i++) {
      var bar2 = t0 + i * BAR;
      N(bar2, 0.42, DR.kick, 'batteria', 0.64, false);
      N(bar2 + BEAT, 0.42, DR.kick, 'batteria', 0.58, false);
      N(bar2 + 2 * BEAT, 0.42, DR.kick, 'batteria', 0.64, false);
      N(bar2 + 3 * BEAT, 0.42, DR.kick, 'batteria', 0.58, false);
      N(bar2 + BEAT, 0.32, DR.snare, 'batteria', 0.44, false);
      N(bar2 + 3 * BEAT, 0.32, DR.snare, 'batteria', 0.44, false);
      for (k = 0; k < 4; k++) {
        N(bar2 + (k * 2 + 1) * (BEAT / 2), 0.14, DR.hat, 'batteria', 0.26, false);
      }
    }
    /* 3. il motivo sulla campana: due varianti, la seconda un grado piu' su */
    var mot1 = [[0, 0.5, 37], [0.5, 0.5, 39], [1, 1, 44], [2, 0.5, 22], [2.5, 0.5, 37], [3, 2, 39]];
    var mot2 = [[0, 0.5, 39], [0.5, 0.5, 41], [1, 1, 46], [2, 0.5, 25], [2.5, 0.5, 39], [3, 2, 41]];
    var place = [1, 3, 5, 7, 8];
    for (i = 0; i < place.length; i++) {
      var b = t0 + place[i] * BAR;
      var mot = (i === 4) ? mot2 : mot1;
      for (k = 0; k < mot.length; k++) {
        N(b + mot[k][0] * BEAT, mot[k][1] * BEAT, mot[k][2], 'campana', 0.40, k === 0);
      }
    }
    /* 4. controvoce sul flauto */
    var line = [[0, 1, 25], [1, 1, 29], [2, 1, 20], [3, 1, 25]];
    for (i = 0; i < 3; i++) {
      var b2 = t0 + (2 + i * 2) * BAR;
      for (k = 0; k < line.length; k++) {
        N(b2 + line[k][0] * BEAT, line[k][1] * BEAT, line[k][2], 'flauto', 0.26, false);
      }
    }
    /* 5. crash e riempimento finale */
    N(t0, 1.6, DR.crash, 'batteria', 0.40, false);
    N(t0 + 9 * BAR, 1.6, DR.crash, 'batteria', 0.44, false);
    var fill = [13, 25, 4, 25, 13, 4];
    for (i = 0; i < fill.length; i++) {
      N(t0 + 9 * BAR + i * 0.25, 0.20, fill[i], 'batteria', 0.40, false);
    }
  }

  /* ============ 3. HARMONY - The Elements Together (35-55) ============ */
  function chord(t, dur, low, mid, high, vel) {
    N(t, dur + 0.25, low[0], 'organo', vel * 0.85, false);
    for (var i = 0; i < mid.length; i++) N(t, dur + 0.2, mid[i], 'tastiera', vel * 0.72, false);
    arp(t, dur, high, 'campana', vel * 0.62, BEAT / 2);
  }
  function secHarmony() {
    /* Do - Re min - Mi min - Sus4 di Sol - Do */
    chord(35, 4, [13], [25, 29], [37, 41, 32], 0.62);
    chord(39, 4, [10], [25, 29], [34, 39, 34], 0.60);
    chord(43, 4, [17], [20, 27], [41, 39, 29], 0.62);
    chord(47, 4, [8],  [27, 34], [44, 39, 34], 0.60);
    chord(51, 4, [13], [25, 29, 20], [37, 41, 44], 0.66);
  }

  /* ============ 4. RHYTHM - The Atomic Beat (55-70) ============ */
  function beatPattern(t0, bars, opts) {
    opts = opts || {};
    for (var i = 0; i < bars; i++) {
      var bar = t0 + i * BAR;
      var b;
      for (b = 0; b < 4; b += 0.5) {
        N(bar + b * BEAT, 0.22, DR.hat, 'batteria', b % 1 === 0 ? 0.34 : 0.20, false);
      }
      N(bar, 0.45, DR.kick, 'batteria', 0.62, false);
      N(bar + 2.5 * BEAT, 0.40, DR.kick, 'batteria', 0.50, false);
      N(bar + 1 * BEAT, 0.36, DR.snare, 'batteria', 0.48, false);
      N(bar + 3 * BEAT, 0.36, DR.snare, 'batteria', 0.48, false);
      N(bar + 1 * BEAT, 0.36, DR.clap, 'batteria', 0.42, false);
      N(bar + 3 * BEAT, 0.36, DR.clap, 'batteria', 0.42, false);
      if (opts.rim && i % 2 === 1) N(bar + 3.5 * BEAT, 0.18, DR.rim, 'batteria', 0.34, false);
      if (opts.ride) N(bar + 0.75 * BEAT, 0.22, DR.ride, 'batteria', 0.22, false);
    }
  }
  function bassLine(t0, bars, roots) {
    var pat = [0, 0.75, 1.5, 2, 2.75, 3.5];
    for (var i = 0; i < bars; i++) {
      var bar = t0 + i * BAR;
      for (var k = 0; k < pat.length; k++) {
        N(bar + pat[k] * BEAT, 0.42, roots[i % roots.length], 'organo', 0.34, false);
      }
    }
  }
  function secRhythm() {
    N(55.0, 1.8, DR.crash, 'batteria', 0.42, false);
    beatPattern(55, 7, { rim: true });
    bassLine(55, 7, [13, 10, 17, 8, 13, 10, 8]);
    /* linea melodica sopra il ritmo */
    var mel = [
      [55.0, 0.9, 20], [56.5, 0.45, 34], [57.0, 0.9, 37], [58.5, 0.45, 41],
      [59.0, 0.9, 39], [60.5, 0.45, 37], [61.0, 0.9, 34], [62.5, 0.45, 20],
      [63.0, 1.4, 41], [65.0, 0.45, 39], [65.5, 0.9, 37], [67.0, 0.9, 34],
      [68.5, 1.4, 20]
    ];
    for (var i = 0; i < mel.length; i++) N(mel[i][0], mel[i][1], mel[i][2], 'campana', 0.40);
    N(63.0, 1.6, DR.crash, 'batteria', 0.34, false);
    /* riempimento di tom alla fine della sezione */
    var fill = [13, 25, 4, 25, 13, 4];
    for (var f = 0; f < fill.length; f++) {
      N(69 + f * 0.25, 0.22, fill[f], 'batteria', 0.42, false);
    }
  }

  /* ============ 5. FULL COMPOSITION - Periodic Symphony (70-90) ============ */
  function secFull() {
    var cr = function (t) { return 1 + 0.5 * Math.min(1, Math.max(0, (t - 70) / 13)); };
    /* ritmo piu' pieno */
    beatPattern(70, 7, { rim: true, ride: true });
    bassLine(70, 7, [13, 10, 17, 8, 3, 10, 13]);
    N(70.0, 1.8, DR.crash, 'batteria', 0.46, false);
    N(78.0, 1.8, DR.crash, 'batteria', 0.40, false);
    /* armonia piu' densa, con cresc */
    chord(70, 4, [13], [25, 29], [37, 41, 32], 0.64 * cr(70));
    chord(74, 4, [10], [25, 29], [34, 39, 34], 0.62 * cr(74));
    chord(78, 4, [17], [20, 27], [41, 39, 29], 0.64 * cr(78));
    chord(82, 4, [13], [25, 29, 20], [37, 41, 44, 73], 0.72 * cr(82));
    /* melodia nell'ottava superiore */
    var mel = [
      [70.0, 0.45, 37], [70.5, 0.45, 39], [71.0, 0.45, 41], [71.5, 0.45, 44],
      [72.0, 0.45, 46], [72.5, 0.90, 73], [73.5, 0.45, 46], [74.0, 0.45, 44],
      [74.5, 0.45, 41], [75.0, 0.90, 37], [76.0, 0.45, 39], [76.5, 0.45, 41],
      [77.0, 0.45, 44], [77.5, 0.45, 46], [78.0, 0.90, 73], [79.0, 0.45, 63],
      [79.5, 0.45, 65], [80.0, 0.90, 68], [81.0, 0.45, 58], [81.5, 0.45, 68],
      [82.0, 0.90, 65], [83.0, 0.90, 73]
    ];
    for (var i = 0; i < mel.length; i++) {
      N(mel[i][0], mel[i][1], mel[i][2], 'flauto', 0.48 * cr(mel[i][0]));
    }
    /* accordo finale: la chiusura */
    N(84.0, 5.6, 13, 'organo', 0.50, false);
    N(84.0, 5.6, 25, 'tastiera', 0.42, false);
    N(84.0, 5.6, 29, 'tastiera', 0.40, false);
    N(84.0, 5.6, 20, 'campana', 0.34, false);
    N(84.0, 5.6, 37, 'campana', 0.36, false);
    N(84.0, 5.6, 41, 'campana', 0.34, false);
    N(84.0, 5.6, 73, 'campana', 0.30, false);
  }

  /* ============ 6. GROOVE - PULSE FINALE (90-112) ============ */
  /* Basso pulsante in sedicimi, stabs d'accordo tagliati sugli offbeat,
     percussione "chopped", pad e un filtro che si apre: un groove techno
     originale, costruito solo con la sintesi del progetto. */
  function secTribal() {
    var t0 = 90, bars = 11;
    var roots  = [13, 13, 10, 10, 17, 17, 8, 8, 13, 10, 13];  /* Do3 La2 Mi3 Sol2 */
    var chords = [[13, 20, 29], [15, 22, 27], [17, 20, 29], [10, 20, 22]];
    var i, k, m;
    for (i = 0; i < bars; i++) {
      var bar = t0 + i * BAR;
      var dense = i >= 6;                       /* seconda meta': filtro aperto */
      /* 1. basso pulsante: sedicimi, accento a due tempi */
      for (k = 0; k < 8; k++) {
        N(bar + k * (BEAT / 2), BEAT * 0.38, roots[i], 'organo', (k % 2 === 0) ? 0.50 : 0.32, false);
      }
      /* 2. cassa, rullante e clap sugli offbeat */
      N(bar, 0.45, DR.kick, 'batteria', 0.66, false);
      N(bar + 2 * BEAT, 0.45, DR.kick, 'batteria', 0.56, false);
      N(bar + BEAT, 0.34, DR.snare, 'batteria', 0.42, false);
      N(bar + 3 * BEAT, 0.34, DR.snare, 'batteria', 0.42, false);
      N(bar + BEAT + BEAT / 2, 0.28, DR.clap, 'batteria', 0.36, false);
      N(bar + 3 * BEAT + BEAT / 2, 0.28, DR.clap, 'batteria', 0.36, false);
      /* 3. hat a sedicimi */
      for (k = 0; k < 8; k++) {
        N(bar + k * (BEAT / 2), 0.15, DR.hat, 'batteria', (k % 2 === 0) ? 0.20 : 0.32, false);
      }
      /* 4. stabs d'accordo tagliati */
      var ch = chords[Math.floor(i / 2) % chords.length];
      for (k = 0; k < (dense ? 4 : 2); k++) {
        var ts = bar + k * BEAT + BEAT / 2;
        for (m = 0; m < ch.length; m++) {
          N(ts, 0.26, ch[m], 'tastiera', (k === 0 && m === 0) ? 0.40 : 0.28, k === 0 && m === 0);
        }
      }
      /* 5. percussione "chopped" */
      N(bar + 0.75 * BEAT, 0.16, 37, 'campana', 0.28, false);
      N(bar + 2.75 * BEAT, 0.16, 41, 'campana', 0.24, false);
    }
    /* 6. pad e atmosfera */
    N(t0, 22, 20, 'flauto', 0.17, false);
    N(t0, 22, 25, 'campana', 0.12, false);
    /* 7. la voce che "canta": il laser */
    N(96.0, 5.4, 39, 'laser', 0.30, true);
    N(101.5, 5.4, 41, 'laser', 0.28, true);
    N(106.2, 5.4, 34, 'laser', 0.30, true);
    /* 8. crash e chiusura */
    N(t0, 1.8, DR.crash, 'batteria', 0.48, false);
    N(102, 1.8, DR.crash, 'batteria', 0.44, false);
    N(106.4, 5.6, 13, 'organo', 0.46, false);
    N(106.4, 5.6, 25, 'tastiera', 0.38, false);
    N(106.4, 5.6, 29, 'tastiera', 0.36, false);
    N(106.4, 5.6, 37, 'campana', 0.34, false);
    N(106.4, 5.6, 41, 'campana', 0.32, false);
  }

  var ev0 = null;   /* i numeri atomici originali, prima dell'adattamento alla scala */
  function buildScore() {
    ev = [];
    secIntro(); secCircuit(); secHarmony(); secRhythm(); secFull(); secTribal();
    ev.sort(function (a, b) { return a.t - b.t; });
    ev0 = ev.map(function (e) { return e.z; });
  }

  /* ---------- la scala attiva ---------- */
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
  /* l'elemento con la classe cromatica richiesta, nel registro piu' vicino */
  function elementNear(midi, k) {
    var best = null, bestD = 99999;
    for (var j = 0; j < ELEMENTS.length; j++) {
      if (ELEMENTS[j].k !== k) continue;
      var d = Math.abs(ELEMENTS[j].midi - midi);
      if (d < bestD) { bestD = d; best = ELEMENTS[j]; }
    }
    return best;
  }
  /* La partitura segue la scala attiva: ogni nota tonale viene spostata sul
     grado piu' vicino, mantenendo il contorno melodico. La percussione non
     cambia: il kit non segue la scala. */
  var scaleCheck = { tot: 0, ok: 0, id: '', root: 0 };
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
    /* quante note tonali sono effettivamente dentro la scala attiva */
    for (i = 0; i < ev.length; i++) {
      var e3 = ev[i];
      if (e3.tim === 'batteria') continue;
      scaleCheck.tot++;
      var el3 = byZ[e3.z];
      if (el3 && sc.steps.indexOf(((el3.k - sc.root) % 12 + 12) % 12) >= 0) scaleCheck.ok++;
    }
  }

  /* ---------- stato ---------- */
  var byZ = {}, tiles = [], handles = [];
  var state = 'idle';            /* idle | playing | paused | ended */
  var played = false;            /* la demo e' gia' partita almeno una volta */
  var base = 0, pos = 0, raf = null, vol = 0.85, fade = 1, lastFade = -1;
  var active = {}, curFg = null, fxSaved = null, mainBtn = null;
  var PRE = 0.25;           /* pre-roll: suono e luci partono insieme */
  var startToken = 0;       /* invalida un avvio annullato */
  var replayTimer = null;
  var ticker = null;        /* orologio di riserva: la UI non dipende dal rAF */
  var win = [], evIdx = 0, winPos = 0, lastTick = 0;   /* finestra scorrevole sugli eventi */

  function $(id) { return document.getElementById(id); }

  function fmtTime(s) {
    var m = Math.floor(s / 60), r = s - m * 60;
    return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1);
  }

  function sectionAt(t) {
    var s = SECTIONS[0];
    for (var i = 0; i < SECTIONS.length; i++) if (t >= SECTIONS[i].t) s = SECTIONS[i];
    return s;
  }

  /* ---------- effetti: preset atmosferico ripristinabile ---------- */
  var FX_PRESET = {
    reverb: { type: 'hall', decay: 3.6, predelay: 26, mix: 38 },
    delay: { time: 375, feedback: 34, mix: 20 },
    chorus: { rate: 0.7, depth: 42, mix: 28 }
  };
  var FX_SAVE = ['reverb', 'delay', 'chorus', 'compressor', 'filter', 'distortion'];
  var fxDemoOverride = {};   /* stato degli effetti mostrato dagli interruttori */

  function fxSpec(id) {
    var out = null;
    FX_SPEC.effects.forEach(function (e) { if (e.id === id) out = e; });
    return out;
  }
  function fxParamSpec(id, pid) {
    var e = fxSpec(id); if (!e) return null;
    var p = null;
    e.params.forEach(function (x) { if (x.id === pid) p = x; });
    return p;
  }
  function fxRow(id, pid) {
    var card = document.querySelector('#rack .fx-card[data-fx="' + id + '"]');
    if (!card) return null;
    var p = fxParamSpec(id, pid); if (!p) return null;
    var rows = card.querySelectorAll('.fx-param');
    for (var i = 0; i < rows.length; i++) {
      var nm = rows[i].querySelector('.p-name');
      if (nm && nm.textContent === p.name) return rows[i];
    }
    return null;
  }
  function fmtParam(p, v) {
    if (p.options) return String(v);
    var val = v, u = p.unit || '';
    if (typeof v === 'number') {
      val = Math.round(v * 100) / 100;
      if (u === 'Hz' && val >= 1000) val = Math.round(val / 100) / 10 + 'k';
    }
    return val + (u ? ' ' + u : '');
  }
  function applyDemoFx() {
    var rack = AudioEngine.graph ? AudioEngine.graph.rack : null;
    if (!rack || fxSaved) return;
    fxSaved = { enabled: {}, params: {} };
    FX_SAVE.forEach(function (id) {
      fxSaved.enabled[id] = FX.state.enabled[id];
      fxSaved.params[id] = {};
      Object.keys(FX.state.params[id] || {}).forEach(function (pid) {
        fxSaved.params[id][pid] = FX.state.params[id][pid];
      });
    });
    Object.keys(FX_PRESET).forEach(function (id) {
      rack.setEnabled(id, true);
      fxDemoOverride[id] = true;
      Object.keys(FX_PRESET[id]).forEach(function (pid) {
        var v = FX_PRESET[id][pid];
        rack.setParam(id, pid, v);
        var row = fxRow(id, pid);
        if (row) {
          var inp = row.querySelector('input'), out = row.querySelector('output');
          if (inp) inp.value = v;
          if (out) { var sp = fxParamSpec(id, pid); out.textContent = fmtParam(sp, v); }
        }
      });
    });
    rack.setEnabled('compressor', true);
    fxDemoOverride['compressor'] = true;
    syncFxSwitches();
  }
  function syncFxSwitches() {
    FX_SAVE.forEach(function (id) {
      var card = document.querySelector('#rack .fx-card[data-fx="' + id + '"]');
      if (!card) return;
      var on = (fxDemoOverride[id] != null) ? fxDemoOverride[id] : !!FX.state.enabled[id];
      var sw = card.querySelector('.fx-switch');
      if (sw) sw.classList.toggle('on', !!on);
      card.classList.toggle('active', !!on);
    });
  }

  /* un parametro del rack applicato dal vivo (senza toccare le impostazioni
     dell'utente: tornano come erano alla fine della demo) */
  function setFxLive(id, pid, v) {
    var rack = AudioEngine.graph ? AudioEngine.graph.rack : null;
    if (!rack) return;
    rack.setParam(id, pid, v);
    var row = fxRow(id, pid);
    if (row) {
      var inp = row.querySelector('input'), out = row.querySelector('output');
      if (inp) inp.value = v;
      if (out) { var sp = fxParamSpec(id, pid); out.textContent = fmtParam(sp, v); }
    }
  }
  function setFxEnabledLive(id, on) {
    var rack = AudioEngine.graph ? AudioEngine.graph.rack : null;
    if (!rack) return;
    rack.setEnabled(id, on);
    fxDemoOverride[id] = on;
    syncFxSwitches();
  }

  /* il delay della traccia elettronica: piu' aperto durante il pezzo */
  var fxTrackOn = false;
  function circuitFx(p) {
    var on = (p >= 15 && p < 35);
    if (on === fxTrackOn) return;
    fxTrackOn = on;
    setFxLive('delay', 'mix', on ? 42 : 20);
  }

  /* ---------- effetti della sezione tribale ---------- */
  var fxTribalOn = false, lastCutoff = -1, lastReso = -1;
  function tribalFx(p) {
    var on = (p >= 90 && p < TOTAL);
    if (on !== fxTribalOn) {
      fxTribalOn = on;
      setFxEnabledLive('filter', on);
      setFxEnabledLive('distortion', on);
      if (on) {
        setFxLive('filter', 'type', 'lowpass');
        setFxLive('distortion', 'drive', 42);
        setFxLive('distortion', 'tone', 38);
        setFxLive('distortion', 'level', 52);
        lastCutoff = -1; lastReso = -1;
      }
    }
    if (!fxTribalOn) return;
    var u = Math.min(1, (p - 90) / (TOTAL - 90));
    /* il filtro si apre: e' il momento della traccia */
    var cut = Math.round((900 + 6200 * Math.pow(u, 1.8)) / 20) * 20;
    if (cut !== lastCutoff) { lastCutoff = cut; setFxLive('filter', 'cutoff', cut); }
    var res = Math.round((3 + 6 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * 10) / 10;
    if (res !== lastReso) { lastReso = res; setFxLive('filter', 'resonance', res); }
  }
  function restoreFx() {
    var rack = AudioEngine.graph ? AudioEngine.graph.rack : null;
    if (!rack || !fxSaved) return;
    Object.keys(fxSaved.enabled).forEach(function (id) {
      rack.setEnabled(id, fxSaved.enabled[id]);
    });
    Object.keys(fxSaved.params).forEach(function (id) {
      Object.keys(fxSaved.params[id]).forEach(function (pid) {
        var v = fxSaved.params[id][pid];
        rack.setParam(id, pid, v);
        var row = fxRow(id, pid);
        if (row) {
          var inp = row.querySelector('input'), out = row.querySelector('output');
          if (inp) inp.value = v;
          if (out) { var sp = fxParamSpec(id, pid); out.textContent = fmtParam(sp, v); }
        }
      });
    });
    fxSaved = null;
    fxDemoOverride = {};
    lastCutoff = -1; lastReso = -1; fxTribalOn = false; fxTrackOn = false;
    syncFxSwitches();
  }

  /* ---------- luci sulla tavola ---------- */
  function light(idx, on) {
    if (!tiles.length) tiles = document.querySelectorAll('#ptable .el');
    var t = tiles[idx];
    if (!t) return;
    if (t.classList.contains('demo-on') !== !!on) t.classList.toggle('demo-on', !!on);
  }
  function clearLights() {
    Object.keys(active).forEach(function (k) { light(+k, false); });
    active = {};
  }

  /* ---------- riproduzione ---------- */
  /* La partitura e' lunga: si schedula a blocchi, cosi' il browser non
     deve creare tutte le voci insieme (il pezzo tribale arriva dopo). */
  var evSchedIdx = 0;
  function scheduleMore(c, upto) {
    while (evSchedIdx < ev.length && ev[evSchedIdx].t < upto) {
      var e = ev[evSchedIdx];
      var el = byZ[e.z];
      if (el) {
        var when = (base + PRE + e.t) - c.currentTime;
        var h = AudioEngine.noteOn(el, when, e.vel, e.dur, 0, e.tim, BUS);
        if (h) handles.push(h);
      }
      evSchedIdx++;
    }
  }

  /* Rilascio forzato: noteOff passa dal pedale di sustain, quindi con il
     pedale attivo le note resterebbero accese (e non si spegnerebbero nemmeno
     chiudendo il pedale). Qui si rilascia la voce direttamente. */
  function releaseAll() {
    var c = AudioEngine.context;
    var t = c ? c.currentTime : 0;
    for (var i = 0; i < handles.length; i++) {
      var h = handles[i];
      if (!h || h.stopped) continue;
      h.stopped = true;                 /* evita il doppio rilascio */
      try { AudioEngine.releaseVoice(h, t); } catch (e) {}
    }
    handles = [];
  }

  function start() {
    if (state === 'playing' || state === 'starting') return;
    var c = AudioEngine.ensure();
    if (!c) return;
    startToken++;
    var token = startToken;
    if (c.state === 'suspended' && c.resume) {
      /* il contesto si riprende: si riprova piu' tardi, cosi' un doppio
         click non avvia due volte la partitura */
      state = 'starting';
      updateButtons();
      c.resume().then(function () { begin(c, token); }, function () { begin(c, token); });
      return;
    }
    begin(c, token);
  }

  function begin(c, token) {
    if (token != null && token !== startToken) return;   /* avvio annullato */
    played = true;
    if (mainBtn) mainBtn.classList.add('spent');
    applyDemoFx();
    AudioEngine.setBusGain(BUS, vol);
    base = c.currentTime;
    pos = 0; fade = 1; lastFade = -1;
    win.length = 0; evIdx = 0; winPos = 0; lastTick = 0;
    evSchedIdx = 0;
    handles = [];
    adaptToScale();   /* la traccia suona nella scala attiva */
    curFg = null;
    clearLights();
    scheduleMore(c, 90);   /* i primi 90 s; il pezzo tribale arriva dopo */
    state = 'playing';
    showPlayer(true);
    updateButtons();
    if (raf) cancelAnimationFrame(raf);
    startTicker();
    raf = requestAnimationFrame(loop);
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
    if (c && c.resume) c.resume();
    updateButtons();
  }

  function stop(silent) {
    var wasPaused = (state === 'paused');
    startToken++;                       /* annulla un avvio in sospeso */
    if (replayTimer) { clearTimeout(replayTimer); replayTimer = null; }
    releaseAll();
    state = 'idle';
    pos = 0; fade = 1;
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    stopTicker();
    AudioEngine.setBusGain(BUS, vol);
    restoreFx();
    updateButtons();
    updateUI(0);
    clearLights();   /* dopo updateUI, altrimenti la prima nota si riaccende */
    resetNow();
    /* la pausa congela il contesto audio: riprendere la demo lo lascerebbe
       sospeso, cosi' si rimette in moto */
    if (wasPaused) {
      var c = AudioEngine.context;
      if (c && c.state === 'suspended' && c.resume) c.resume();
    }
    if (!silent) toast('Demo interrotta');
  }

  /* card "ora in riproduzione" riportata allo stato neutro */
  function resetNow() {
    curFg = null;
    var sym = $('demoSym'), nm = $('demoName'), nt = $('demoNote'), mt = $('demoMeta');
    if (sym) sym.textContent = '\u25CF';
    if (nm) nm.textContent = 'Periodic Symphony';
    if (nt) nt.textContent = '112 secondi di tavola periodica';
    if (mt) mt.textContent = BPM + ' BPM';
  }

  function replay() {
    stop(true);
    if (replayTimer) clearTimeout(replayTimer);
    replayTimer = setTimeout(function () { replayTimer = null; start(); }, 120);
  }

  /* Un solo passaggio di aggiornamento: la posizione arriva sempre
     dall'orologio dell'AudioContext, quindi audio e interfaccia restano
     allineati anche se il browser sospende il disegno (scheda in secondo
     piano, rAF congelato). */
  function tick() {
    if (state !== 'playing' && state !== 'paused') return;
    var now = Date.now();
    /* non piu' di ~25 aggiornamenti al secondo: il thread principale resta libero */
    if (now - lastTick < 40) return;
    lastTick = now;
    var c = AudioEngine.context;
    var raw = c ? (c.currentTime - base - PRE) : pos;
    pos = Math.max(0, Math.min(TOTAL, raw));
    updateUI(pos, raw);
    /* il pezzo tribale viene schedulato poco prima di arrivare */
    if (evSchedIdx < ev.length && pos >= 80) scheduleMore(c, TOTAL);
    circuitFx(pos);
    tribalFx(pos);
    if (state === 'playing' && pos >= TOTAL - 0.05) { finish(); return; }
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

  function finish() {
    releaseAll();
    state = 'ended';
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    stopTicker();
    AudioEngine.setBusGain(BUS, vol);
    restoreFx();
    updateButtons();
    updateUI(TOTAL);
    clearLights();
    closeCard();
    toast('Periodic Symphony - fine');
  }

  /* card di chiusura: l'elemento dell'accordo che chiude il pezzo */
  function closeCard() {
    var last = null, best = -1;
    for (var i = 0; i < ev.length; i++) {
      var end = ev[i].t + ev[i].dur;
      if (end > best) { best = end; last = ev[i]; }
    }
    var el = last ? byZ[last.z] : null;
    curFg = null;
    var sym = $('demoSym'), nm = $('demoName'), nt = $('demoNote'), mt = $('demoMeta');
    if (sym) sym.textContent = el ? el.sym : '\u266A';
    if (nm) nm.textContent = el ? el.name : 'Periodic Symphony';
    if (nt) nt.textContent = el ? ('Finale - Z=' + el.z) : 'fine';
    if (mt) mt.textContent = BPM + ' BPM';
  }

  /* ---------- interfaccia ---------- */
  function showPlayer(on) {
    var p = $('demoPlayer');
    if (!p) return;
    if (on) { p.hidden = false; p.classList.add('on'); }
    else p.classList.remove('on');
    /* il player e' fisso in basso: si lascia spazio per non coprire la tavola */
    if (document.body) document.body.classList.toggle('demo-open', !!on);
  }

  function updateButtons() {
    var b = $('demoPlay');
    if (!b) return;
    b.innerHTML = state === 'playing' ? '&#10073;&#10073;' : '&#9654;';
    b.title = state === 'playing' ? 'Pausa' : 'Riproduci';
    $('demoStop').disabled = false;   /* Stop sempre disponibile */
    $('demoReplay').disabled = !played;
  }

  function updateUI(p, praw) {
    /* lp = posizione audio reale: le luci si accendono quando parte il suono */
    var lp = (praw == null) ? p : praw;
    var pct = Math.max(0, Math.min(100, p / TOTAL * 100));
    var fill = $('demoFill'), dot = $('demoDot');
    if (fill) fill.style.width = pct + '%';
    if (dot) dot.style.left = pct + '%';
    var t = $('demoTime');
    if (t) t.textContent = fmtTime(p) + ' / ' + fmtTime(TOTAL);
    var s = sectionAt(p);
    var lab = $('demoSection');
    if (lab) lab.textContent = s.name + ' - ' + s.sub;
    /* luci: gli elementi che stanno suonando.
       Finestra scorrevole: si scandiscono solo gli eventi ancora attivi,
       non l'intera partitura, a ogni aggiornamento. */
    if (lp < winPos) { win.length = 0; evIdx = 0; }   /* la posizione e' tornata indietro */
    winPos = lp;
    while (evIdx < ev.length && ev[evIdx].t <= lp) { win.push(ev[evIdx]); evIdx++; }
    while (win.length && (win[0].t + win[0].dur + 0.08) < lp) win.shift();
    var now = {};
    var cur = null;   /* evento in primo piano (melodia) */
    var alt = null;   /* riserva: il piu' forte tra gli eventi attivi */
    for (var i = 0; i < win.length; i++) {
      var e = win[i];
      if (lp < e.t + e.dur + 0.08) {
        var idx = idxOf(e.z);
        if (idx !== null) now[idx] = 1;
        if (e.fg && (cur === null || e.t >= cur.t)) cur = e;
        if (alt === null || e.vel > alt.vel || (e.vel === alt.vel && e.t >= alt.t)) alt = e;
      }
    }
    cur = cur || alt;
    Object.keys(active).forEach(function (k) { if (!now[k]) light(+k, false); });
    Object.keys(now).forEach(function (k) { if (!active[k]) light(+k, true); });
    active = now;
    if (cur !== curFg) {
      curFg = cur;
      var el = cur ? byZ[cur.z] : null;
      var sym = $('demoSym'), nm = $('demoName'), nt = $('demoNote'), mt = $('demoMeta');
      if (sym) sym.textContent = el ? el.sym : '--';
      if (nm) nm.textContent = el ? el.name : 'in ascolto';
      if (nt) nt.textContent = el ? (el.noteLabel + ' - Z=' + el.z) : 'premi play';
      if (mt && cur) {
        var lab2 = cur.tim === 'batteria' && el ? AudioEngine.kitVoice(el).label
                 : (AudioEngine.timbres[cur.tim] ? AudioEngine.timbres[cur.tim].label : cur.tim);
        mt.textContent = BPM + ' BPM - ' + lab2;
      }
    }
    /* coda finale: il bus si spegne gradualmente */
    var f = p >= (TOTAL - 6) ? Math.max(0, 1 - (p - (TOTAL - 6)) / 6) : 1;
    if (Math.abs(f - lastFade) > 0.01) {
      lastFade = f;
      AudioEngine.setBusGain(BUS, vol * f);
    }
  }

  var idxMap = null;
  function idxOf(z) {
    if (!idxMap) {
      idxMap = {};
      ELEMENTS.forEach(function (el, i) { idxMap[el.z] = i; });
    }
    return idxMap[z] == null ? null : idxMap[z];
  }

  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._d);
    toast._d = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ---------- avvio ---------- */
  function init() {
    buildScore();
    ELEMENTS.forEach(function (el) { byZ[el.z] = el; });
    tiles = document.querySelectorAll('#ptable .el');
    var btn = $('btnDemo');
    mainBtn = btn;
    if (btn) btn.addEventListener('click', function () {
      if (state === 'playing') pause();
      else if (state === 'paused') resume();
      else if (state === 'ended') replay();
      else start();
    });
    var bp = $('demoPlay');
    if (bp) bp.addEventListener('click', function () {
      if (state === 'playing') pause();
      else if (state === 'paused') resume();
      else if (state === 'ended') replay();
      else start();
    });
    var bs = $('demoStop');
    if (bs) bs.addEventListener('click', function () { stop(); });
    var br = $('demoReplay');
    if (br) br.addEventListener('click', function () { replay(); });
    var bv = $('demoVol');
    if (bv) {
      vol = (+bv.value) / 100;
      bv.addEventListener('input', function () {
        vol = (+this.value) / 100;
        AudioEngine.setBusGain(BUS, vol * fade);
      });
    }
    /* i segnapunti delle sezioni sulla timeline */
    var marks = $('demoMarks');
    if (marks) {
      SECTIONS.forEach(function (s) {
        var m = document.createElement('i');
        m.style.left = (s.t / TOTAL * 100) + '%';
        m.title = s.name + ' - ' + s.sub;
        marks.appendChild(m);
      });
    }
    updateButtons();
  }

  /* Interrompe la demo quando l'utente suona: niente sovrapposizioni. */
  function interrupt() {
    if (state === 'playing' || state === 'paused' || state === 'starting') stop(true);
  }

  window.Demo = {
    start: start, pause: pause, resume: resume, stop: stop,
    replay: replay, interrupt: interrupt,
    get state() { return state; },
    get position() { return pos; },
    /* diagnostica: stato interno, utile per il collaudo */
    debug: function () {
      var c = AudioEngine.context;
      return {
        state: state, pos: pos, base: base, pre: PRE,
        raw: c ? (c.currentTime - base - PRE) : -1,
        clock: c ? c.currentTime : -1,
        evLen: ev.length, active: Object.keys(active).length,
        scaleCheck: scaleCheck,
        tiles: tiles.length, cur: curFg ? curFg.z : null,
        firstT: ev.length ? ev[0].t : -1, firstDur: ev.length ? ev[0].dur : -1
      };
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else init();
})();
