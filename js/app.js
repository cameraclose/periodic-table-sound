/* Periodic Table Sound - (c) 2026 Alessio Guarino - MIT License */
/* app.js - interfaccia, rack di effetti, interazione, sequencer multi-traccia, export */

(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  function bind(id, ev, fn) { var el = $(id); if (el) el.addEventListener(ev, fn); return el; }
  var tbl = $('ptable');
  var tiles = [];
  var INK = '#23262e';
  var zIndex = {};
  ELEMENTS.forEach(function (el, i) { zIndex[el.z] = i; });

  var RAD = '<svg class="rad" viewBox="0 0 24 24" aria-hidden="true">' +
    '<g fill="currentColor">' +
    '<path d="M12 9 L9.4 2.2 A10 10 0 0 1 14.6 2.2 Z"/>' +
    '<path d="M12 9 L9.4 2.2 A10 10 0 0 1 14.6 2.2 Z" transform="rotate(120 12 12)"/>' +
    '<path d="M12 9 L9.4 2.2 A10 10 0 0 1 14.6 2.2 Z" transform="rotate(240 12 12)"/>' +
    '</g><circle cx="12" cy="12" r="2.3" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

  /* ================= stato ================= */

  var state = {
    timbre: 'flauto',
    selected: 0,
    colorMode: 'famiglie',
    catFilter: null,
    scale: 'pent-mag',
    root: 0,
    pedalToggle: false,
    armed: 1,
    tracks: [],
    nextTrackId: 1,
    rec: { active: false, start: 0, timer: null, t0: 0, loopLen: 0, pass: 0, fixed: false },
    play: { playing: false, start: 0, loop: true, timer: null, loopLen: 0 },
    click: false,
    clickNext: 0,
    pass: 0
  };

  function noteColor(k) { return 'hsl(' + ((200 + k * 30) % 360) + ',72%,42%)'; }

  /* Scale musicali. Senza gerarchia tonale 118 note cromatiche sono una
     sequenza informe: limitando la griglia a una scala si compone molto
     meglio. La tonica decide il punto di partenza. */
  var SCALES = {
    'libera': null,
    'maggiore': { label: 'Maggiore', steps: [0, 2, 4, 5, 7, 9, 11] },
    'minore': { label: 'Minore naturale', steps: [0, 2, 3, 5, 7, 8, 10] },
    'pent-mag': { label: 'Pentatonica maggiore', steps: [0, 2, 4, 7, 9] },
    'pent-min': { label: 'Pentatonica minore', steps: [0, 3, 5, 7, 10] }
  };

  function scaleSteps() {
    var s = SCALES[state.scale];
    return s ? s.steps : null;
  }

  /* L'elemento suona solo se la sua classe appartiene alla scala. */
  function inScale(el) {
    var steps = scaleSteps();
    if (!steps) return true;
    var k = ((el.k - state.root) % 12 + 12) % 12;
    return steps.indexOf(k) >= 0;
  }

  function scaleLabel() {
    var s = SCALES[state.scale];
    if (!s) return 'Scala libera';
    return s.label + ' di ' + NOTE_NAMES[state.root];
  }

  function scaleCount() {
    var n = 0;
    ELEMENTS.forEach(function (el) { if (inScale(el)) n++; });
    return n;
  }

  function updateScaleInfo() {
    var n = scaleCount();
    var info = $('scaleInfo');
    if (info) {
      /* il contatore mostra quante note sono attive davvero: in Libera
         sono tutte, in scala sono solo quelle della scala scelta. */
      info.textContent = state.scale === 'libera'
        ? ELEMENTS.length + ' note'
        : n + (n === 1 ? ' nota attiva' : ' note attive');
    }
    var libera = state.scale === 'libera';
    var root = $('scaleRoot');
    var play = $('btnScalePlay');
    if (root) root.disabled = libera;
    if (play) play.disabled = libera;
  }

  /* Elemento che porta una data nota: il piu' vicino al registro medio,
     cosi' la prova della scala suona tutti i gradi, anche in pentatonica. */
  function elementForPitch(k) {
    var best = null, bestD = 999;
    for (var j = 0; j < ELEMENTS.length; j++) {
      if (ELEMENTS[j].k !== k) continue;
      var d = Math.abs(ELEMENTS[j].midi - 60);
      if (d < bestD) { bestD = d; best = ELEMENTS[j]; }
    }
    return best;
  }

  /* Prova della scala: si suonano i gradi in registro medio. */
  function playScale() {
    var steps = scaleSteps();
    if (!steps) return;
    if (!AudioEngine.ensure()) return;
    steps.forEach(function (iv, i) {
      var k = (state.root + iv) % 12;
      var el = elementForPitch(k);
      if (!el) return;
      (function (el, delay) {
        setTimeout(function () {
          AudioEngine.noteOn(el, 0, 0.8, 0.55, 0, state.timbre, armedBus());
          var idx = zIndex[el.z];
          if (idx !== undefined) flash(idx);
        }, delay);
      })(el, i * 140);
    });
    toast(scaleLabel());
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ================= costruzione ================= */

  function buildHead() {
    var h = $('ptableHead'), frag = document.createDocumentFragment();
    for (var i = 1; i <= 18; i++) {
      var s = document.createElement('span');
      s.textContent = i;
      frag.appendChild(s);
    }
    h.appendChild(frag);
  }

  function buildSide() {
    var side = $('ptableSide'), frag = document.createDocumentFragment();
    var labels = ['1', '2', '3', '4', '5', '6', '7', '', '6f', '7f'];
    for (var i = 0; i < labels.length; i++) {
      var s = document.createElement('span');
      s.textContent = labels[i];
      frag.appendChild(s);
    }
    side.appendChild(frag);
  }

  function buildTable() {
    var frag = document.createDocumentFragment();
    ELEMENTS.forEach(function (el, i) {
      var d = document.createElement('div');
      d.className = 'el';
      d.setAttribute('data-idx', i);
      d.setAttribute('tabindex', '0');
      d.setAttribute('role', 'button');
      d.setAttribute('aria-label', el.name + ', ' + el.noteLabel);
      d.style.gridColumn = el.col;
      d.style.gridRow = el.row;
      d.style.setProperty('--n', noteColor(el.k));
      d.innerHTML =
        '<span class="z">' + el.z + '</span>' +
        '<span class="sym">' + el.sym + '</span>' +
        '<span class="ghost">' + el.sym + '</span>' +
        '<span class="mass">' + el.mass + '</span>' +
        '<span class="nm">' + el.name + '</span>' +
        '<span class="note">' + el.noteLabel + '</span>' + RAD;
      frag.appendChild(d);
      tiles[i] = d;
    });
    tbl.appendChild(frag);
  }

  function buildLegend() {
    var box = $('legend'), frag = document.createDocumentFragment();
    var counts = {};
    ELEMENTS.forEach(function (el) { counts[el.cat] = (counts[el.cat] || 0) + 1; });
    Object.keys(CATEGORIES).forEach(function (key) {
      var cat = CATEGORIES[key];
      var b = document.createElement('button');
      b.type = 'button';
      b.style.setProperty('--c', cat.color);
      b.innerHTML = '<i></i>' + cat.label + ' <b>' + counts[key] + '</b>' +
        '<span class="fam-code" title="Codice ' + cat.code + ' - famiglia ' + cat.label + '">' + cat.code + '</span>';
      b.addEventListener('click', function () {
        state.catFilter = state.catFilter === key ? null : key;
        Array.prototype.forEach.call(box.querySelectorAll('button'), function (n) { n.classList.remove('on'); });
        if (state.catFilter) b.classList.add('on');
        applyColors();
      });
      frag.appendChild(b);
    });
    box.appendChild(frag);
  }

  function buildFamilyScale() {
    var box = $('ptScale'), frag = document.createDocumentFragment();
    Object.keys(CATEGORIES).forEach(function (key) {
      var cat = CATEGORIES[key];
      var d = document.createElement('div');
      d.className = 'fam-chip';
      d.style.setProperty('--c', cat.color);
      d.title = cat.label + ' - codice ' + cat.code;
      d.innerHTML = '<i></i><b>' + cat.code + '</b><span>' + cat.hue + '</span>';
      frag.appendChild(d);
    });
    box.appendChild(frag);
  }

  function buildTimbres() {
    var box = $('timbres'), frag = document.createDocumentFragment();
    Object.keys(AudioEngine.timbres).forEach(function (key) {
      var t = AudioEngine.timbres[key];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (key === state.timbre ? ' on' : '');
      b.setAttribute('data-timbre', key);
      b.innerHTML = '<span class="ic">' + t.icon + '</span>' + t.label;
      b.addEventListener('click', function () {
        var tr = armedTrack();
        if (tr) setTrackTimbre(tr.id, key);
        setLiveTimbre(key);
      });
      frag.appendChild(b);
    });
    box.appendChild(frag);
  }

  /* Mappa del kit: a ogni famiglia chimica corrisponde un componente
     della batteria elettronica. Serve a capire cosa suona quando
     si clicca un elemento con il timbro "batteria elettronica". */
  function buildKitMap() {
    var box = $('kitMap');
    if (!box) return;
    var html = '';
    Object.keys(CATEGORIES).forEach(function (key) {
      var cat = CATEGORIES[key];
      var piece = AudioEngine.kitMap[key];
      var nome = piece ? AudioEngine.kit[piece].label : '—';
      html += '<div class="kit-row">' +
        '<i style="--c:' + cat.color + '"></i>' +
        '<span class="kit-fam">' + cat.label + '</span>' +
        '<span class="kit-piece">' + nome + '</span>' +
        '</div>';
    });
    box.innerHTML = html;
  }

  function updateKitMap() {
    var box = $('kitMap');
    if (!box) return;
    box.hidden = state.timbre !== 'batteria';
  }

  function applyColors() {
    var mode = state.colorMode;
    tbl.classList.toggle('mono', mode === 'mono');
    ELEMENTS.forEach(function (el, i) {
      var c = INK, dim = false;
      var filtered = state.catFilter && el.cat !== state.catFilter;
      if (mode === 'note') {
        c = noteColor(el.k);
        if (filtered) { c = '#8b9099'; dim = true; }
      } else if (mode === 'famiglie') {
        c = el.color;
        if (filtered) { c = '#a3a8b2'; dim = true; }
      } else {
        if (filtered) { c = '#a3a8b2'; dim = true; }
      }
      if (!inScale(el)) { c = '#b9bec7'; dim = true; }
      tiles[i].style.setProperty('--c', c);
      tiles[i].classList.toggle('dim', dim);
      tiles[i].classList.toggle('fuori', !inScale(el));
    });
  }

  /* ================= rack effetti ================= */

  function stepFor(p) {
    if (['bits', 'stages', 'bands', 'octaves', 'splitPoint'].indexOf(p.id) >= 0) return 1;
    if (p.id === 'sampleRate') return 100;
    var s = (p.max - p.min) / 100;
    if (s >= 10) return Math.round(s);
    if (s >= 1) return 1;
    return Math.round(s * 100) / 100;
  }

  function fmtVal(p, v) {
    if (p.options) return String(v);
    var val = v, u = p.unit || '';
    if (typeof v === 'number') {
      val = Math.round(v * 100) / 100;
      if (u === 'Hz' && val >= 1000) val = (val / 1000).toFixed(val >= 10000 ? 0 : 1) + 'k';
    }
    return val + (u ? ' ' + u : '');
  }

  function buildRack() {
    var box = $('rack');
    var frag = document.createDocumentFragment();

    FX_SPEC.categories.forEach(function (cat) {
      var sec = document.createElement('section');
      sec.className = 'fx-cat';
      var h3 = document.createElement('h3');
      h3.textContent = cat.name;
      sec.appendChild(h3);

      FX_SPEC.effects.filter(function (e) { return e.category === cat.id; }).forEach(function (ef) {
        var card = document.createElement('article');
        card.className = 'fx-card';
        card.setAttribute('data-fx', ef.id);

        var head = document.createElement('div');
        head.className = 'fx-head';
        var name = document.createElement('button');
        name.type = 'button';
        name.className = 'fx-name';
        name.innerHTML = ef.name + ' <span class="fx-caret"></span>';
        name.addEventListener('click', function () { card.classList.toggle('open'); });
        var sw = document.createElement('button');
        sw.type = 'button';
        sw.className = 'fx-switch' + (FX.state.enabled[ef.id] ? ' on' : '');
        sw.title = 'Attiva / disattiva';
        sw.addEventListener('click', function (e) {
          e.stopPropagation();
          var on = !FX.state.enabled[ef.id];
          setFxEnabled(ef.id, on);
          sw.classList.toggle('on', on);
          card.classList.toggle('active', on);
        });
        head.appendChild(name);
        head.appendChild(sw);
        card.appendChild(head);

        var desc = document.createElement('p');
        desc.className = 'fx-desc';
        desc.textContent = ef.description;
        card.appendChild(desc);

        var params = document.createElement('div');
        params.className = 'fx-params';
        ef.params.forEach(function (p) {
          var row = document.createElement('label');
          row.className = 'fx-param';
          var nm = document.createElement('span');
          nm.className = 'p-name';
          nm.textContent = p.name;
          row.appendChild(nm);
          var cur = FX.state.params[ef.id][p.id];
          if (p.options) {
            var sel = document.createElement('select');
            p.options.forEach(function (o) {
              var op = document.createElement('option');
              op.value = o; op.textContent = o;
              if (o === cur) op.selected = true;
              sel.appendChild(op);
            });
            sel.addEventListener('change', function () { setFxParam(ef.id, p.id, sel.value); });
            row.appendChild(sel);
          } else {
            var inp = document.createElement('input');
            inp.type = 'range';
            inp.min = p.min; inp.max = p.max; inp.step = stepFor(p); inp.value = cur;
            inp.setAttribute('data-def', p.default);
            inp.setAttribute('data-fmt', fmtVal(p, p.default));
            var out = document.createElement('output');
            out.textContent = fmtVal(p, cur);
            inp.addEventListener('input', function () {
              var v = parseFloat(inp.value);
              out.textContent = fmtVal(p, v);
              setFxParam(ef.id, p.id, v);
            });
            row.appendChild(inp);
            row.appendChild(out);
          }
          params.appendChild(row);
        });
        card.appendChild(params);

        if (ef.id === 'pitchbend') {
          var b = document.createElement('label');
          b.className = 'fx-param extra';
          b.innerHTML = '<span class="p-name">Bend</span>' +
            '<input type="range" id="bendCtl" min="-100" max="100" value="0" step="1">' +
            '<output id="bendOut">0</output>';
          card.appendChild(b);
        }
        if (ef.id === 'layersplit') {
          var s = document.createElement('label');
          s.className = 'fx-param extra';
          var opts = '';
          Object.keys(AudioEngine.timbres).forEach(function (k) {
            opts += '<option value="' + k + '"' + (k === 'organo' ? ' selected' : '') + '>' + AudioEngine.timbres[k].label + '</option>';
          });
          s.innerHTML = '<span class="p-name">Timbro 2</span><select id="secTimbre">' + opts + '</select>';
          card.appendChild(s);
        }
        if (ef.id === 'vocoder') {
          var n = document.createElement('p');
          n.className = 'fx-note';
          n.textContent = 'Modalita offline: filtro a formanti, senza microfono.';
          card.appendChild(n);
        }

        sec.appendChild(card);
      });
      frag.appendChild(sec);
    });
    box.appendChild(frag);

    $('bendCtl').addEventListener('input', function () {
      var v = parseFloat(this.value) / 100;
      AudioEngine.setBend(v);
      $('bendOut').textContent = (v > 0 ? '+' : '') + (v * 100).toFixed(0);
    });
    $('secTimbre').addEventListener('change', function () {
      AudioEngine.setSecondaryTimbre(this.value);
    });
  }

  function liveRack() {
    AudioEngine.ensure();
    return AudioEngine.graph ? AudioEngine.graph.rack : null;
  }

  function setFxEnabled(id, on) {
    FX.state.enabled[id] = on;
    var r = liveRack();
    if (r) r.setEnabled(id, on);
  }

  function setFxParam(id, pid, v) {
    FX.state.params[id][pid] = v;
    var r = AudioEngine.graph ? AudioEngine.graph.rack : null;
    if (r) r.setParam(id, pid, v);
  }

  function resetFx() {
    FX_SPEC.effects.forEach(function (ef) {
      setFxEnabled(ef.id, false);
      ef.params.forEach(function (p) { setFxParam(ef.id, p.id, p.default); });
    });
    var box = $('rack');
    Array.prototype.forEach.call(box.querySelectorAll('.fx-switch'), function (n) { n.classList.remove('on'); });
    Array.prototype.forEach.call(box.querySelectorAll('.fx-card'), function (n) { n.classList.remove('active'); });
    Array.prototype.forEach.call(box.querySelectorAll('.fx-param input[type=range]'), function (inp) {
      var def = inp.getAttribute('data-def');
      if (def === null) return;
      inp.value = def;
      var out = inp.parentNode.querySelector('output');
      if (out) out.textContent = inp.getAttribute('data-fmt');
    });
    toast('Effetti azzerati');
  }

  /* ================= dettaglio ================= */

  function select(idx) {
    state.selected = idx;
    for (var i = 0; i < tiles.length; i++) tiles[i].classList.toggle('sel', i === idx);
    var el = ELEMENTS[idx];
    var cat = CATEGORIES[el.cat];
    var d = $('detail');
    d.innerHTML =
      '<div class="badge" style="--c:' + cat.color + '">' +
      '<span class="z">' + el.z + '</span><span class="sym">' + el.sym + '</span>' +
      '<span class="m">' + el.mass + '</span></div>' +
      '<div class="meta"><h3>' + el.name + '</h3>' +
      '<div class="cat">' + cat.label + ' &middot; gruppo ' + el.group + ' &middot; periodo ' + el.period + '</div>' +
      '<dl><dt>Nota</dt><dd class="note-big">' + el.noteLabel + '</dd>' +
      '<dt>Frequenza</dt><dd>' + el.freq.toFixed(1) + ' Hz</dd>' +
      '<dt>MIDI</dt><dd>' + el.midi + '</dd>' +
      (state.timbre === 'batteria'
        ? '<dt>Kit</dt><dd class="kit-piece">' + AudioEngine.kitVoice(el).label + '</dd>' : '') +
      (state.scale === 'libera' ? ''
        : '<dt>Scala</dt><dd class="' + (inScale(el) ? '' : 'fuori') + '">' +
          (inScale(el) ? scaleLabel() : 'Fuori scala') + '</dd>') +
      '</dl>' +
      '<button class="play-sel" type="button">Suona ' + el.sym + '</button></div>';
    d.querySelector('.play-sel').addEventListener('click', function () {
      var h = playElement(idx, 0, { noRecord: true });
      setTimeout(function () { releaseHandle(h); }, 260);
    });
  }

  /* ================= suono ================= */

  function armedTrack() {
    for (var i = 0; i < state.tracks.length; i++) {
      if (state.tracks[i].id === state.armed) return state.tracks[i];
    }
    return state.tracks[0] || null;
  }

  function playElement(idx, when, opts) {
    opts = opts || {};
    var el = ELEMENTS[idx];
    if (!inScale(el)) {
      // fuori scala: il tasto non suona, si segnala solo con un lampo
      flashBlocco(idx);
      return null;
    }
    var tr = armedTrack();
    var timbreKey = tr ? tr.timbre : state.timbre;
    var busId = tr ? 'tr' + tr.id : null;
    var h = AudioEngine.noteOn(el, when || 0, opts.vel == null ? 0.9 : opts.vel,
      opts.autoDur, 0, timbreKey, busId);
    if (!h) return null;
    if (state.rec.active && !opts.noRecord && tr) {
      /* La nota viene catturata sulla posizione del loop: quello che
         vedi sul binario e' quello che suona. */
      var c = AudioEngine.context;
      var loop = Math.max(state.rec.loopLen || loopLength(), 0.05);
      var pos = c ? c.currentTime - state.play.start : 0;
      var t = pos < 0 ? 0 : ((pos % loop) + loop) % loop;
      var tol = Math.min(0.06, loop / 32);
      var ev = { idx: idx, t: t, dur: 0.45, vel: h.vel, pass: state.rec.pass };
      h.event = ev;
      /* Lo stesso elemento nella stessa posizione viene sostituito:
         si puo' risuonare un passo senza perdere il resto della traccia. */
      tr.events = tr.events.filter(function (e) {
        return !(e.idx === idx && Math.abs(e.t - t) < tol);
      });
      tr.events.push(ev);
      tr.events.sort(function (a, b) { return a.t - b.t; });
      scheduleLanes();
    }
    flash(idx);
    return h;
  }

  var latched = {};

  function releaseLatch(idx) {
    var h = latched[idx];
    if (!h) return;
    delete latched[idx];
    releaseHandle(h);
    var t = tiles[idx];
    if (t) t.classList.remove('latched');
  }

  function toggleLatch(idx) {
    if (latched[idx]) { releaseLatch(idx); return; }
    var nh = playElement(idx, 0);
    if (!nh) return;
    latched[idx] = nh;
    var t = tiles[idx];
    if (t) t.classList.add('latched');
  }

  function releaseAllLatched() {
    Object.keys(latched).forEach(function (k) {
      var h = latched[k];
      delete latched[k];
      releaseHandle(h);
      if (tiles[k]) tiles[k].classList.remove('latched');
    });
  }

  function releaseHandle(h) {
    if (!h) return;
    var c = AudioEngine.context;
    if (h.event && c) {
      h.event.dur = Math.max(0.12, Math.min(4, c.currentTime - h.startTime));
      scheduleLanes();
    }
    AudioEngine.noteOff(h, 0);
  }

  function flashBlocco(idx) {
    var t = tiles[idx];
    if (!t) return;
    t.classList.remove('blocco');
    void t.offsetWidth;
    t.classList.add('blocco');
    clearTimeout(t.__bt);
    t.__bt = setTimeout(function () { t.classList.remove('blocco'); }, 340);
  }

  function flash(idx) {
    var t = tiles[idx];
    if (!t) return;
    t.classList.add('hit');
    clearTimeout(t.__ft);
    t.__ft = setTimeout(function () { t.classList.remove('hit'); }, 150);
  }

  /* ================= interazione ================= */

  var lastHover = -1;
  var lastHoverAt = 0;

  tbl.addEventListener('pointerover', function (e) {
    /* l'anteprima al passaggio esiste solo col mouse: sul touch
       l'evento pointerover scatterebbe una nota indesiderata */
    if (e.pointerType !== 'mouse') return;
    var t = e.target.closest ? e.target.closest('.el') : null;
    if (!t) return;
    var idx = +t.getAttribute('data-idx');
    if (idx !== state.selected) select(idx);
    if (idx === lastHover) return;
    lastHover = idx;
    if (latched[idx]) return;
    /* fuori scala la nota e' spenta: niente suono al passaggio del mouse */
    if (!inScale(ELEMENTS[idx])) return;
    var now = (window.performance && window.performance.now) ? window.performance.now() : Date.now();
    if (now - lastHoverAt < 45) return;
    lastHoverAt = now;
    AudioEngine.noteOn(ELEMENTS[idx], 0, 0.5, 0.3, 0, state.timbre, armedBus());
  });

  tbl.addEventListener('pointerleave', function () { lastHover = -1; });
  tbl.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* --- tocco (telefono e tablet) ---
     Tap: la nota suona e si rilascia quando si alza il dito.
     Pressione prolungata: la nota resta fissata.
     Tap su una nota gia' fissata: la nota si spegne. */
  var tocco = null;
  var toccoConsumato = false;

  tbl.addEventListener('pointerdown', function (e) {
    if (window.Demo) window.Demo.interrupt();
    if (e.pointerType === 'mouse') return;
    var t = e.target.closest ? e.target.closest('.el') : null;
    if (!t) return;
    var idx = +t.getAttribute('data-idx');
    if (idx !== state.selected) select(idx);
    toccoConsumato = true;
    setTimeout(function () { toccoConsumato = false; }, 900);
    if (e.cancelable) e.preventDefault();
    if (latched[idx]) { releaseLatch(idx); return; }
    var h = playElement(idx, 0);
    if (!h) return;
    tocco = { idx: idx, h: h, fissata: false, timer: null };
    tocco.timer = setTimeout(function () {
      if (!tocco) return;
      tocco.fissata = true;
      latched[tocco.idx] = tocco.h;
      var tile = tiles[tocco.idx];
      if (tile) tile.classList.add('latched');
    }, 480);
  });

  function chiudiTocco() {
    if (!tocco) return;
    clearTimeout(tocco.timer);
    if (!tocco.fissata) releaseHandle(tocco.h);
    tocco = null;
  }

  tbl.addEventListener('pointerup', chiudiTocco);
  tbl.addEventListener('pointercancel', chiudiTocco);

  tbl.addEventListener('click', function (e) {
    /* la demo sonora si interrompe quando l'utente prende il comando */
    if (window.Demo) window.Demo.interrupt();
    /* il tocco e' gia' stato gestito: niente doppio innesco */
    if (toccoConsumato) { toccoConsumato = false; return; }
    var t = e.target.closest ? e.target.closest('.el') : null;
    if (!t) return;
    toggleLatch(+t.getAttribute('data-idx'));
  });

  tbl.addEventListener('keydown', function (e) {
    var t = e.target.closest ? e.target.closest('.el') : null;
    if (!t) return;
    var idx = +t.getAttribute('data-idx');
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleLatch(idx);
      return;
    }
    var dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (dir) {
      e.preventDefault();
      var n = neighbor(idx, dir[0], dir[1]);
      if (n >= 0) tiles[n].focus();
    }
  });

  function neighbor(idx, dcol, drow) {
    var cur = ELEMENTS[idx], best = -1, bestScore = Infinity;
    for (var i = 0; i < ELEMENTS.length; i++) {
      var e = ELEMENTS[i];
      if (i === idx) continue;
      if (drow === 0) { if (e.row !== cur.row) continue; }
      else if (e.row !== cur.row + drow) continue;
      var dc = e.col - cur.col;
      if (dcol > 0 && dc <= 0) continue;
      if (dcol < 0 && dc >= 0) continue;
      var score = Math.abs(dc) * 10 + Math.abs(e.row - cur.row);
      if (score < bestScore) { bestScore = score; best = i; }
    }
    return best;
  }

  /* ================= volume / pedale ================= */

  function setPedal(on) {
    AudioEngine.setSustain(on);
    $('btnPedal').classList.toggle('on', on);
  }

  function setLiveTimbre(t) {
    if (!t || !AudioEngine.timbres[t]) return;
    state.timbre = t;
    AudioEngine.setTimbre(t);
    Array.prototype.forEach.call(document.querySelectorAll('#timbres .chip'), function (n) {
      n.classList.toggle('on', n.getAttribute('data-timbre') === t);
    });
    updateKitMap();
  }

  function setTrackTimbre(id, t) {
    var tr = null;
    for (var i = 0; i < state.tracks.length; i++) if (state.tracks[i].id === id) tr = state.tracks[i];
    if (!tr) return;
    tr.timbre = t;
    var row = document.querySelector('#tracks .track[data-track="' + id + '"]');
    if (row) {
      var sel = row.querySelector('.t-timbre');
      if (sel) sel.value = t;
    }
    if (state.armed === id) setLiveTimbre(t);
  }

  /* ================= multi-traccia ================= */

  function bpmValue() {
    var el = $('bpm');
    var v = el ? parseInt(el.value, 10) : 120;
    if (!v || isNaN(v)) v = 120;
    return Math.max(40, Math.min(240, v));
  }

  function barsSetting() {
    var el = $('loopBars');
    if (!el) return 0;
    var v = parseInt(el.value, 10);
    return isNaN(v) ? 0 : v;
  }

  function barDuration() { return 4 * 60 / bpmValue(); }

  function trackLength(tr) {
    var last = 0;
    tr.events.forEach(function (e) { last = Math.max(last, e.t + e.dur); });
    return last;
  }

  /* Durata scelta per la registrazione: 0 = un giro di loop. */
  function recordingDuration() {
    var el = $('recDur');
    var v = el ? parseInt(el.value, 10) : 0;
    return isNaN(v) ? 0 : v;
  }

  function loopLength() {
    /* una durata fissa sostituisce le battute: il giro e' quello */
    var dur = recordingDuration();
    if (dur > 0) return dur;
    var bars = barsSetting();
    if (bars > 0) return bars * barDuration();
    var max = 0;
    state.tracks.forEach(function (tr) { max = Math.max(max, trackLength(tr)); });
    return max;
  }

  /* Il giro che il trasporto usa davvero. Durante la registrazione resta
     congelato quello scelto all'inizio: se il loop si allungasse mentre
     le note entrano, la registrazione si sposterebbe sotto i piedi. */
  function transportLoop() {
    if (state.play.loopLen > 0) return state.play.loopLen;
    return loopLength();
  }

  /* Quanto dura un giro di registrazione: le battute scelte, oppure la
     lunghezza del contenuto (Loop "Auto"), oppure una battuta se la
     sessione e' ancora vuota. */
  function recordingLoopLength() {
    var dur = recordingDuration();
    if (dur > 0) return dur;
    var bars = barsSetting();
    if (bars > 0) return bars * barDuration();
    var content = loopLength();
    if (content > 0.05) return content;
    return barDuration();
  }

  /* La durata scelta rende superate le battute: il selettore si
     disattiva e resta bloccato durante la registrazione. */
  function syncTransportControls() {
    var dur = recordingDuration();
    var bars = $('loopBars');
    if (bars) bars.disabled = dur > 0;
    var sel = $('recDur');
    if (sel) sel.disabled = state.rec.active;
  }

  function anyInScale() {
    for (var i = 0; i < ELEMENTS.length; i++) if (inScale(ELEMENTS[i])) return true;
    return false;
  }

  function countNotes() {
    var n = 0;
    state.tracks.forEach(function (tr) { n += tr.events.length; });
    return n;
  }

  function anySolo() {
    for (var i = 0; i < state.tracks.length; i++) if (state.tracks[i].solo) return true;
    return false;
  }

  function trackAudible(tr) {
    if (tr.muted) return false;
    if (anySolo() && !tr.solo) return false;
    return true;
  }

  function armedBus() {
    var tr = armedTrack();
    return tr ? 'tr' + tr.id : null;
  }

  function applyTrackGains() {
    state.tracks.forEach(function (tr) {
      var g = trackAudible(tr) ? tr.gain : 0;
      AudioEngine.setBusGain('tr' + tr.id, g);
    });
  }

  function timbreOptions(current) {
    var s = '';
    Object.keys(AudioEngine.timbres).forEach(function (k) {
      s += '<option value="' + k + '"' + (k === current ? ' selected' : '') + '>' +
        AudioEngine.timbres[k].label + '</option>';
    });
    return s;
  }

  function makeTrack(id, name, timbre) {
    return { id: id, name: name, timbre: timbre, gain: 0.85, muted: false, solo: false, events: [], next: 0 };
  }

  function trackRow(tr) {
    var row = document.createElement('div');
    row.className = 'track' + (tr.id === state.armed ? ' armed' : '');
    row.setAttribute('data-track', tr.id);
    row.innerHTML =
      '<div class="track-head">' +
        '<span class="t-num">' + tr.id + '</span>' +
        '<input class="t-name" type="text" value="' + esc(tr.name) + '" aria-label="Nome traccia" />' +
        '<button type="button" class="t-btn t-arm' + (tr.id === state.armed ? ' on' : '') + '" title="Arma la traccia">&#9679;</button>' +
        '<button type="button" class="t-btn t-mute' + (tr.muted ? ' on' : '') + '" title="Mute">M</button>' +
        '<button type="button" class="t-btn t-solo' + (tr.solo ? ' on' : '') + '" title="Solo">S</button>' +
        '<button type="button" class="t-btn t-del" title="Elimina traccia">&#9003;</button>' +
      '</div>' +
      '<div class="track-sub">' +
        '<select class="t-timbre" aria-label="Strumento della traccia">' + timbreOptions(tr.timbre) + '</select>' +
        '<input type="range" class="t-vol" min="0" max="100" value="' + Math.round(tr.gain * 100) + '" ' +
          'title="Volume traccia" aria-label="Volume traccia" />' +
      '</div>' +
      '<div class="t-lane"><div class="lane-head"></div></div>';

    row.querySelector('.t-name').addEventListener('input', function () { tr.name = this.value; });
    row.querySelector('.t-timbre').addEventListener('change', function () {
      setTrackTimbre(tr.id, this.value);
    });
    row.querySelector('.t-vol').addEventListener('input', function () {
      tr.gain = +this.value / 100;
      applyTrackGains();
    });
    row.querySelector('.t-arm').addEventListener('click', function () { armTrack(tr.id); });
    row.querySelector('.t-mute').addEventListener('click', function () {
      tr.muted = !tr.muted;
      this.classList.toggle('on', tr.muted);
      applyTrackGains();
    });
    row.querySelector('.t-solo').addEventListener('click', function () {
      tr.solo = !tr.solo;
      this.classList.toggle('on', tr.solo);
      applyTrackGains();
    });
    row.querySelector('.t-del').addEventListener('click', function () { removeTrack(tr.id); });

    var lane = row.querySelector('.t-lane');
    lane.addEventListener('click', function (e) {
      var total = loopLength();
      if (total <= 0) return;
      var r = lane.getBoundingClientRect();
      var t = (e.clientX - r.left) / r.width * total;
      seekTo(t);
    });
    return row;
  }

  function buildTracks() {
    var box = $('tracks');
    box.innerHTML = '';
    state.tracks.forEach(function (tr) { box.appendChild(trackRow(tr)); });
    renderLanes();
  }

  /* Il ridisegno delle lane ricostruisce i nodi: durante la registrazione
     ogni nota lo ri-triggerava due volte. Si accorpa in un solo frame. */
  var lanesTimer = null;
  function scheduleLanes() {
    if (lanesTimer) return;
    lanesTimer = setTimeout(function () {
      lanesTimer = null;
      renderLanes();
      updateTimeInfo();
    }, 50);
  }

  function renderLanes() {
    var total = Math.max(transportLoop(), 1);
    state.tracks.forEach(function (tr) {
      var row = document.querySelector('#tracks .track[data-track="' + tr.id + '"]');
      if (!row) return;
      var lane = row.querySelector('.t-lane');
      if (!lane) return;
      Array.prototype.forEach.call(lane.querySelectorAll('.ev'), function (n) { n.remove(); });
      tr.events.forEach(function (ev) {
        var el = ELEMENTS[ev.idx];
        var d = document.createElement('div');
        d.className = 'ev';
        d.style.left = (ev.t / total * 100) + '%';
        d.style.width = Math.max(0.7, ev.dur / total * 100) + '%';
        d.style.setProperty('--c', noteColor(el.k));
        d.title = el.name + ' · ' + el.noteLabel + ' · ' + ev.t.toFixed(2) + 's';
        lane.appendChild(d);
      });
    });
  }

  function armTrack(id) {
    state.armed = id;
    Array.prototype.forEach.call(document.querySelectorAll('#tracks .track'), function (row) {
      var tid = +row.getAttribute('data-track');
      row.classList.toggle('armed', tid === id);
      var b = row.querySelector('.t-arm');
      if (b) b.classList.toggle('on', tid === id);
    });
    var tr = armedTrack();
    if (tr) setLiveTimbre(tr.timbre);
    updateTimeInfo();
  }

  function addTrack() {
    var id = state.nextTrackId++;
    var order = ['marimba', 'campana', 'organo', 'chitarra', 'piano', 'flauto'];
    var timbre = order[(id - 1) % order.length];
    var tr = makeTrack(id, 'Traccia ' + id, timbre);
    state.tracks.push(tr);
    buildTracks();
    armTrack(id);
    updateTimeInfo();
    toast('Traccia ' + id + ' aggiunta');
  }

  function removeTrack(id) {
    if (state.tracks.length <= 1) { toast('Deve restare almeno una traccia'); return; }
    state.tracks = state.tracks.filter(function (t) { return t.id !== id; });
    if (state.armed === id) state.armed = state.tracks[0].id;
    buildTracks();
    armTrack(state.armed);
    updateTimeInfo();
  }

  function updateTimeInfo() {
    var total = transportLoop();
    var ntr = state.tracks.length;
    $('timeInfo').textContent = total.toFixed(1) + 's · ' + ntr +
      (ntr === 1 ? ' traccia · ' : ' tracce · ') + countNotes() + ' note';
  }

  /* ---------------- timer ---------------- */

  function formatClock(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = sec - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }

  /* Il timer mostra sempre la posizione del trasporto e la lunghezza
     del loop: e' il riferimento per registrare e per rivedere la base. */
  function updateClock(totalIn) {
    var c = AudioEngine.context;
    var total = totalIn == null ? transportLoop() : totalIn;
    var pos = 0;
    if (state.play.playing && c) {
      pos = c.currentTime - state.play.start;
      if (total > 0) {
        if (state.play.loop) pos = ((pos % total) + total) % total;
        else if (pos > total) pos = total;
      }
    }
    var ora = $('clockNow'), tot = $('clockTotal');
    if (ora) ora.textContent = formatClock(pos);
    if (tot) tot.textContent = formatClock(total);
    var box = $('clock');
    if (box) box.classList.toggle('rec', state.rec.active);
  }

  /* ---------------- registrazione ---------------- */

  function startRec() {
    try {
      var c = AudioEngine.ensure();
      if (!c) { toast('Audio non disponibile'); return; }
      var tr = armedTrack();
      if (!tr) { toast('Nessuna traccia armata'); return; }
      /* senza elementi suonabili la registrazione resterebbe vuota */
      if (!anyInScale()) {
        toast('Nessun elemento in scala: scegli "Libera" o un\'altra scala');
        return;
      }
      var len = recordingLoopLength();
      /* La registrazione viaggia sul trasporto: parte il loop, cosi' le
         note si allineano alla posizione che vedi e che senti. Il giro
         e' calcolato prima, altrimenti una sessione vuota (Loop "Auto")
         non avrebbe nessuna lunghezza su cui registrare. */
      if (!state.play.playing) {
        if (!startPlayback(0, { loopLen: len })) { toast('Trasporto non avviato'); return; }
      } else {
        state.play.loopLen = len;   // il giro resta quello di registrazione
      }
      state.rec.active = true;
      state.rec.start = state.play.start;
      state.rec.loopLen = len;
      state.rec.fixed = recordingDuration() > 0;
      state.rec.pass = state.pass;
      state.rec.t0 = c.currentTime;
      if (state.rec.timer) clearInterval(state.rec.timer);
      state.rec.timer = setInterval(function () {
        try {
          /* un giro di loop misurato sul clock dell'AudioContext */
          if (c.currentTime - state.rec.t0 >= state.rec.loopLen) stopRec(true, true);
        } catch (e) { failSafe('Registrazione interrotta: ' + errMsg(e)); }
      }, 40);
      $('btnRec').classList.add('on');
      $('btnRec').innerHTML = '&#9632; Stop';
      syncTransportControls();
      updateClock();
      toast('Registrazione su ' + tr.name +
        (state.rec.fixed ? ' - ' + len + ' secondi' : ' - un giro di loop'));
    } catch (e) {
      failSafe('Registrazione interrotta: ' + errMsg(e));
    }
  }

  function stopRec(completata, keepTransport) {
    if (!state.rec.active) return;
    var dur = state.rec.loopLen;
    var fixed = state.rec.fixed;
    state.rec.active = false;
    if (state.rec.timer) clearInterval(state.rec.timer);
    state.rec.timer = null;
    state.rec.loopLen = 0;
    state.rec.fixed = false;
    $('btnRec').classList.remove('on');
    $('btnRec').innerHTML = '&#9679; Registra';
    /* nessuna nota resta aperta quando la registrazione si ferma */
    chiudiTocco();
    releaseAllLatched();
    state.tracks.forEach(function (tr) {
      tr.events.forEach(function (e) { if (!e.dur || e.dur < 0.05) e.dur = 0.4; });
    });
    if (keepTransport) {
      state.play.loopLen = 0;
    } else {
      /* Stop chiude anche il trasporto: il pulsante Riproduci riparte
         davvero, il contatore torna a zero e non resta un loop fantasma. */
      stopTransport();
    }
    syncTransportControls();
    renderLanes();
    updateTimeInfo();
    updateClock();
    if (completata) {
      toast(fixed ? 'Registrazione completata: ' + dur + ' secondi'
                  : 'Registrazione completata: un giro di loop');
    }
  }

  function errMsg(e) {
    if (!e) return 'errore sconosciuto';
    return e.message ? e.message : String(e);
  }

  /* Rete di sicurezza: se la registrazione va in errore l'interfaccia
     torna allo stato iniziale e l'utente sa cosa e' successo. */
  function failSafe(msg) {
    try {
      state.rec.active = false;
      if (state.rec.timer) clearInterval(state.rec.timer);
      state.rec.timer = null;
      state.rec.loopLen = 0;
      stopTicker();
      state.play.playing = false;
      state.play.loopLen = 0;
      $('btnRec').classList.remove('on');
      $('btnRec').innerHTML = '&#9679; Registra';
      $('btnPlay').classList.remove('on');
      $('btnPlay').innerHTML = '&#9654; Riproduci';
      Array.prototype.forEach.call(document.querySelectorAll('#tracks .lane-head'), function (n) {
        n.style.opacity = '0';
      });
      chiudiTocco();
      releaseAllLatched();
      syncTransportControls();
      updateClock();
      toast(msg || 'Registrazione interrotta: interfaccia ripristinata');
    } catch (e) {}
  }

  function clearArmed() {
    var tr = armedTrack();
    if (!tr) return;
    /* svuotare una traccia durante la registrazione lascerebbe a meta' */
    if (state.rec.active) stopRec(false);
    tr.events = [];
    tr.next = 0;
    renderLanes();
    updateTimeInfo();
    toast('Traccia ' + tr.id + ' svuotata');
  }

  function quantize() {
    var grid = 60 / bpmValue() / 4;
    var total = loopLength();
    var n = 0;
    state.tracks.forEach(function (tr) {
      tr.events.forEach(function (e) {
        var t = Math.round(e.t / grid) * grid;
        if (total > 0) t = Math.min(t, Math.max(0, total - grid));
        e.t = Math.max(0, t);
        n++;
      });
      tr.events.sort(function (a, b) { return a.t - b.t; });
      /* dopo la quantizzazione due colpi dello stesso elemento sullo
         stesso passo coincidono: se ne resta uno solo */
      var visti = {};
      tr.events = tr.events.filter(function (e) {
        var k = e.idx + '@' + e.t.toFixed(4);
        if (visti[k]) return false;
        visti[k] = true;
        return true;
      });
    });
    renderLanes();
    updateTimeInfo();
    updateClock();
    toast(n ? (n + ' note quantizzate a 1/16') : 'Nessuna nota da quantizzare');
  }

  /* ---------------- riproduzione ---------------- */

  function tick() {
    var c = AudioEngine.context;
    if (!c) return;
    /* stato incoerente: registrazione attiva ma trasporto fermo */
    if (state.rec.active && !state.play.playing) {
      failSafe("Registrazione interrotta: il trasporto si e' fermato");
      return;
    }
    if (!state.play.playing) return;
    try {
    var total = transportLoop();
    if (total <= 0) { stopPlayback(); return; }
    var pos = c.currentTime - state.play.start;
    if (state.play.loop && pos >= total) {
      var wraps = Math.floor(pos / total);
      state.play.start += total * wraps;
      pos = c.currentTime - state.play.start;
      state.pass++;                 // giro nuovo: tutti gli eventi ripartono
      state.clickNext = 0;
    }
    var horizon = pos + 0.25;
    var pass = state.pass;
    state.tracks.forEach(function (tr) {
      if (!trackAudible(tr)) return;
      tr.events.forEach(function (e) {
        if (e.pass === pass) return;                      // gia' suonato in questo giro
        if (e.t < pos - 0.03 || e.t >= horizon) return;
        e.pass = pass;
        AudioEngine.noteOn(ELEMENTS[e.idx], Math.max(0, e.t - pos), e.vel,
          Math.max(0.05, e.dur), 0, tr.timbre, 'tr' + tr.id);
      });
    });
    /* metronomo: un click per quarto, con accento sul primo tempo */
    if (state.click) {
      var beat = 60 / bpmValue();
      while (state.clickNext < horizon) {
        var at = state.clickNext - pos;
        if (at > -0.05) {
          var n = Math.round(state.clickNext / beat);
          AudioEngine.click(Math.max(0, at), ((n % 4) + 4) % 4 === 0);
        }
        state.clickNext += beat;
      }
    }
    if (!state.play.loop && pos > total + 0.3) stopPlayback();
    updatePlayhead(pos, total);
    } catch (e) {
      failSafe('Riproduzione interrotta: ' + errMsg(e));
    }
  }

  function updatePlayhead(pos, totalIn) {
    var total = Math.max(totalIn == null ? transportLoop() : totalIn, 0.001);
    Array.prototype.forEach.call(document.querySelectorAll('#tracks .lane-head'), function (n) {
      n.style.opacity = '1';
      n.style.left = Math.max(0, Math.min(100, pos / total * 100)) + '%';
    });
    updateClock(total);
  }

  /* Un solo scheduler per il trasporto: ogni avvio cancella il timer
     precedente, cosi' i tick non si accumulano. */
  function startTicker() {
    stopTicker();
    state.play.timer = setInterval(tick, 25);
  }

  function stopTicker() {
    if (state.play.timer) clearInterval(state.play.timer);
    state.play.timer = null;
  }

  function startPlayback(from, opts) {
    opts = opts || {};
    var c = AudioEngine.ensure();
    if (!c) return false;
    if (!opts.loopLen && !opts.force && loopLength() <= 0) {
      toast('Registra prima qualcosa');
      return false;
    }
    var f = from || 0;
    state.play.playing = true;
    state.play.start = c.currentTime + 0.06 - f;
    state.play.loopLen = opts.loopLen || 0;
    state.pass++;                 // nuova passata: gli eventi ripartono
    state.clickNext = 0;
    startTicker();
    $('btnPlay').classList.add('on');
    $('btnPlay').innerHTML = '&#9632; Ferma';
    updateClock();
    return true;
  }

  function stopTransport() {
    stopTicker();
    state.play.playing = false;
    state.play.loopLen = 0;
    $('btnPlay').classList.remove('on');
    $('btnPlay').innerHTML = '&#9654; Riproduci';
    Array.prototype.forEach.call(document.querySelectorAll('#tracks .lane-head'), function (n) {
      n.style.opacity = '0';
    });
  }

  function stopPlayback() {
    stopTransport();
    if (state.rec.active) stopRec(false);
    updateTimeInfo();
    updateClock();
  }

  function seekTo(t) {
    var total = loopLength();
    if (total <= 0) return;
    t = Math.max(0, Math.min(total, t));
    startPlayback(t);
    state.clickNext = 0;
    updatePlayhead(t);
  }

  /* ================= export ================= */

  function encodeWav(buffer) {
    var numCh = buffer.numberOfChannels, len = buffer.length, sr = buffer.sampleRate;
    /* Metadati di attribuzione nel chunk LIST/INFO: titolo, autore,
       copyright e commento. Nessun dato di terze parti. */
    var info = [];
    function addInfo(id, text) {
      var b = [];
      for (var i = 0; i < text.length; i++) b.push(text.charCodeAt(i) & 0xFF);
      if (b.length & 1) b.push(0);            /* i sotto-chunk sono allineati a 2 byte */
      info.push(id.charCodeAt(0), id.charCodeAt(1), id.charCodeAt(2), id.charCodeAt(3),
                b.length & 255, (b.length >> 8) & 255);
      b.forEach(function (x) { info.push(x); });
    }
    addInfo('INAM', 'Periodic Table Sound');
    addInfo('IART', 'Alessio Guarino');
    addInfo('ICOP', 'Copyright (c) 2026 Alessio Guarino');
    addInfo('ICMT', 'Created with Periodic Table Sound by Alessio Guarino');
    var listSize = 4 + info.length;
    var bytes = 44 + 8 + listSize + len * numCh * 2;
    var ab = new ArrayBuffer(bytes);
    var v = new DataView(ab);
    var str = function (off, s) { for (var i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, bytes - 8, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, numCh, true); v.setUint32(24, sr, true);
    v.setUint32(28, sr * numCh * 2, true); v.setUint16(32, numCh * 2, true); v.setUint16(34, 16, true);
    str(36, 'LIST'); v.setUint32(40, listSize, true); str(44, 'INFO');
    for (var k = 0; k < info.length; k++) v.setUint8(48 + k, info[k]);
    var dOff = 48 + info.length;
    str(dOff, 'data'); v.setUint32(dOff + 4, len * numCh * 2, true);
    var chans = [], off = dOff + 8;
    for (var c = 0; c < numCh; c++) chans.push(buffer.getChannelData(c));
    for (var i = 0; i < len; i++) {
      for (var c2 = 0; c2 < numCh; c2++) {
        var s = Math.max(-1, Math.min(1, chans[c2][i]));
        v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        off += 2;
      }
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  function varLen(n) {
    var bytes = [n & 0x7F];
    n >>= 7;
    while (n > 0) { bytes.unshift((n & 0x7F) | 0x80); n >>= 7; }
    return bytes;
  }

  /* Metadato MIDI di testo (copyright 0x02, testo 0x01) */
  function metaText(type, str) {
    var b = [];
    for (var i = 0; i < str.length; i++) b.push(str.charCodeAt(i) & 0x7F);
    return [0xFF, type, b.length].concat(b);
  }

  function push32(arr, n) { arr.push((n >> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255); }
  function push16(arr, n) { arr.push((n >> 8) & 255, n & 255); }

  /* MIDI formato 1: un canale per traccia, con nome traccia e tempo */
  function encodeMidiMulti(tracks) {
    var tpq = 480, out = [], i;
    var str = function (s) { for (i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); };
    str('MThd'); push32(out, 6); push16(out, 1); push16(out, tracks.length); push16(out, tpq);
    var bpm = Math.max(40, Math.min(240, Math.round(bpmValue())));
    var first = true;
    tracks.forEach(function (tr) {
      var data = [];
      var push = function (arr) { arr.forEach(function (b) { data.push(b); }); };
      push(varLen(0));
      var nb = [];
      var nm = String(tr.name || ('Traccia ' + tr.id));
      for (var j = 0; j < nm.length; j++) nb.push(nm.charCodeAt(j) & 0x7F);
      push([0xFF, 0x03, nb.length]);
      push(nb);
      /* Metadati di attribuzione (solo nella prima traccia): nessun
         dato di terze parti, solo crediti del progetto. */
      if (first) {
        push(metaText(0x02, 'Copyright (c) 2026 Alessio Guarino'));
        push(metaText(0x01, 'Created with Periodic Table Sound by Alessio Guarino'));
        first = false;
      }
      push(varLen(0));
      push([0xFF, 0x51, 0x03, (bpm >> 16) & 255, (bpm >> 8) & 255, bpm & 255]);
      var items = [];
      tr.events.forEach(function (e) {
        var midi = Math.max(0, Math.min(127, ELEMENTS[e.idx].midi));
        var vel = Math.max(1, Math.min(127, Math.round(e.vel * 127)));
        items.push({ t: e.t, on: true, note: midi, vel: vel });
        items.push({ t: e.t + Math.max(0.05, e.dur), on: false, note: midi, vel: 64 });
      });
      items.sort(function (a, b) { return a.t - b.t || (a.on ? 1 : -1); });
      var last = 0;
      items.forEach(function (it) {
        var tick = Math.round(it.t * tpq * 2);
        push(varLen(Math.max(0, tick - last)));
        last = tick;
        push([it.on ? 0x90 : 0x80, it.note, it.vel]);
      });
      push(varLen(0)); push([0xFF, 0x2F, 0x00]);
      str('MTrk'); push32(out, data.length);
      data.forEach(function (b) { out.push(b); });
    });
    return new Blob([new Uint8Array(out)], { type: 'audio/midi' });
  }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function exportWav() {
    var events = [];
    var solo = anySolo();
    state.tracks.forEach(function (tr) {
      tr.events.forEach(function (e) {
        events.push({ idx: e.idx, t: e.t, dur: e.dur, vel: e.vel, track: tr.id });
      });
    });
    if (!events.length) { toast('Registra prima qualcosa'); return; }
    var map = {};
    state.tracks.forEach(function (tr) {
      map[tr.id] = {
        timbre: tr.timbre,
        gain: tr.gain,
        muted: tr.muted || (solo && !tr.solo)
      };
    });
    toast('Rendering del mixdown in corso...');
    AudioEngine.renderOffline(events, {
      tracks: map,
      volume: +$('vol').value / 100,
      tail: 2.6
    }).then(function (buffer) {
      download(encodeWav(buffer), 'periodic-table-sound-mixdown.wav');
      toast('Mixdown WAV esportato (' + buffer.duration.toFixed(1) + 's)');
    }).catch(function (err) {
      toast('Errore export WAV: ' + err.message);
    });
  }

  function exportMidi() {
    var used = state.tracks.filter(function (tr) { return tr.events.length; });
    if (!used.length) { toast('Registra prima qualcosa'); return; }
    download(encodeMidiMulti(used), 'periodic-table-sound-tracce.mid');
    toast('MIDI multi-traccia esportato (' + used.length + ' canali)');
  }

  /* ================= varie ================= */

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ---------- mini-guida al primo avvio ----------
     Tre passi brevi per chi arriva da zero. Compare solo alla prima
     visita (il flag resta nel browser) e si riapre con il "?".
     ---------- */
  var GUIDE = [
    {
      t: 'La tavola suona',
      d: "Passa il mouse su un elemento (o toccalo): la nota dipende dal numero atomico Z, mentre il colore segna la famiglia chimica. Gli elementi accesi sono nella scala pentatonica: ogni combinazione suona bene. Scegli 'Libera' per usare tutte le note."
    },
    {
      t: 'Fissa le note',
      d: 'Clicca per fissare la nota: continua a suonare finche non la riclicchi. Esc spegne tutto. Su telefono tieni premuto per fissarla.'
    },
    {
      t: 'Crea una base',
      d: 'Arma una traccia, premi Registra e suona: il loop gira da solo e le note cadono sul ritmo. Poi scarica il mixdown WAV o il MIDI multi-traccia.'
    }
  ];
  var guideIdx = 0;

  function renderGuide() {
    var g = GUIDE[guideIdx];
    $('guide-t').textContent = g.t;
    $('guide-d').textContent = g.d;
    $('guide-step').textContent = (guideIdx + 1) + ' / ' + GUIDE.length;
    var dots = document.querySelectorAll('#guide .guide-dots i');
    for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i === guideIdx);
    $('guideNext').textContent = guideIdx === GUIDE.length - 1 ? 'Inizia' : 'Avanti';
  }

  function openGuide() {
    guideIdx = 0;
    renderGuide();
    var g = $('guide');
    if (!g) return;
    g.hidden = false;
    $('guideNext').focus();
  }

  function closeGuide() {
    var g = $('guide');
    if (g) g.hidden = true;
    try { localStorage.setItem('pts-guide-v1', '1'); } catch (e) {}
  }

  /* ---------- schermi piccoli: avviso discreto e chiudibile ---------- */
  var SMALL_KEY = 'pts-small-notice-v1';
  function wireSmallScreen() {
    var box = $('smallNotice');
    if (!box) return;
    var viaSession = false, viaLocal = false;
    try { viaSession = sessionStorage.getItem(SMALL_KEY) === '1'; } catch (e) {}
    try { viaLocal = localStorage.getItem(SMALL_KEY) === '1'; } catch (e) {}
    /* sotto i 700 px (telefono in verticale) la tavola e' stretta: avvisa,
       ma senza bloccare: i due pulsanti sono gia' un gesto dell'utente,
       quindi l'audio parte subito anche su iOS */
    function update() {
      var show = (window.innerWidth < 700) && !viaSession && !viaLocal;
      box.hidden = !show;
    }
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', function () { setTimeout(update, 260); });
    bind('snDemo', 'click', function () {
      if (window.Demo && window.Demo.start) window.Demo.start();
      viaSession = true;
      box.hidden = true;
      try { sessionStorage.setItem(SMALL_KEY, '1'); } catch (e) {}
    });
    bind('snAnyway', 'click', function () {
      viaLocal = true;
      viaSession = true;
      box.hidden = true;
      try { localStorage.setItem(SMALL_KEY, '1'); } catch (e) {}
    });
  }

  function wireGuide() {
    bind('btnGuide', 'click', openGuide);
    bind('guideNext', 'click', function () {
      if (guideIdx >= GUIDE.length - 1) { closeGuide(); return; }
      guideIdx++;
      renderGuide();
    });
    bind('guideSkip', 'click', closeGuide);
    var giaVisto = false;
    try { giaVisto = localStorage.getItem('pts-guide-v1') === '1'; } catch (e) {}
    if (!giaVisto) setTimeout(openGuide, 700);
  }

  /* Se un errore scappa mentre si registra, l'interfaccia deve tornare
     allo stato iniziale invece di restare a meta' registrazione. */
  function wireSafety() {
    window.addEventListener('error', function (ev) {
      if (!state.rec.active) return;
      failSafe('Registrazione interrotta: ' + (ev && ev.message ? ev.message : 'errore'));
    });
    window.addEventListener('unhandledrejection', function (ev) {
      if (!state.rec.active) return;
      var r = ev && ev.reason;
      failSafe('Registrazione interrotta: ' + (r && r.message ? r.message : 'errore'));
    });
  }

  function playAtomic() {
    var c = AudioEngine.ensure();
    if (!c) return;
    var step = 0.11;
    var attivi = [];
    ELEMENTS.forEach(function (el, i) { if (inScale(el)) attivi.push(i); });
    attivi.forEach(function (idx, n) {
      var when = n * step;
      AudioEngine.noteOn(ELEMENTS[idx], when, 0.85, 0.32);
      setTimeout(function () { flash(idx); }, when * 1000);
    });
    toast('Ordine atomico: ' + attivi.length + ' elementi in ' + (attivi.length * step).toFixed(1) + 's');
  }

  function wireTop() {
    bind('btnAtomic', 'click', playAtomic);
    Array.prototype.forEach.call(document.querySelectorAll('#colorModes button'), function (b) {
      b.addEventListener('click', function () {
        state.colorMode = b.getAttribute('data-mode');
        Array.prototype.forEach.call(document.querySelectorAll('#colorModes button'), function (n) {
          n.classList.toggle('on', n === b);
        });
        applyColors();
      });
    });
    bind('btnPedal', 'click', function () {
      state.pedalToggle = !state.pedalToggle;
      setPedal(state.pedalToggle);
    });
    bind('zoom', 'change', function () {
      var l = $('ptableLayout');
      l.classList.remove('s', 'm', 'l');
      l.classList.add(this.value);
    });
    bind('vol', 'input', function () {
      $('volOut').textContent = this.value;
      AudioEngine.setVolume(+this.value / 100);
    });
    bind('btnResetFx', 'click', resetFx);
    bind('scaleSel', 'change', function () {
      state.scale = this.value;
      applyColors();
      updateScaleInfo();
      select(state.selected);
      toast(scaleLabel());
    });
    bind('scaleRoot', 'change', function () {
      state.root = +this.value;
      applyColors();
      updateScaleInfo();
      select(state.selected);
    });
    bind('btnScalePlay', 'click', playScale);
    window.addEventListener('keydown', function (e) { if (e.key === 'Shift') setPedal(true); });
    window.addEventListener('keyup', function (e) { if (e.key === 'Shift' && !state.pedalToggle) setPedal(false); });
    window.addEventListener('blur', function () {
      if (!state.pedalToggle) setPedal(false);
      /* se il rilascio (mouseup/touchend) non arriva, la nota resta
         aperta: al cambio di finestra la chiudiamo */
      chiudiTocco();
      releaseAllLatched();
    });
    window.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var g = $('guide');
      if (g && !g.hidden) { closeGuide(); return; }
      releaseAllLatched();
    });
  }

  var clockTimer = null;

  function wireTransport() {
    bind('btnRec', 'click', function () {
      if (window.Demo) window.Demo.interrupt();
      try {
        if (state.rec.active) stopRec(); else startRec();
      } catch (e) { failSafe('Registrazione interrotta: ' + errMsg(e)); }
    });
    bind('btnPlay', 'click', function () {
      try {
        if (state.play.playing) stopPlayback(); else startPlayback(0);
      } catch (e) { failSafe('Trasporto interrotto: ' + errMsg(e)); }
    });
    bind('btnLoop', 'click', function () {
      state.play.loop = !state.play.loop;
      this.classList.toggle('on', state.play.loop);
    });
    bind('recDur', 'change', function () {
      syncTransportControls();
      renderLanes();
      updateTimeInfo();
      updateClock();
      var d = recordingDuration();
      toast(d ? 'Registrazione di ' + d + ' secondi' : 'Registrazione: un giro di loop');
    });
    bind('btnQuant', 'click', quantize);
    bind('btnClear', 'click', clearArmed);
    bind('btnAddTrack', 'click', addTrack);
    bind('btnClick', 'click', function () {
      state.click = !state.click;
      this.classList.toggle('on', state.click);
      state.clickNext = 0;
      toast(state.click ? 'Metronomo attivo' : 'Metronomo spento');
    });
    bind('bpm', 'change', function () {
      this.value = bpmValue();
      renderLanes();
      updateTimeInfo();
      updateClock();
    });
    bind('loopBars', 'change', function () {
      renderLanes();
      updateTimeInfo();
      updateClock();
    });
    $('btnLoop').classList.toggle('on', state.play.loop);
    /* il timer gira in continuo: mostra la posizione del trasporto.
       Un solo istante: se il cablaggio viene rifatto, il precedente
       viene cancellato e non si sommano due clock. */
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(updateClock, 60);
  }

  /* ================= avvio ================= */

  FX.setEngine(AudioEngine);
  FX.onArpNote = function (el, at, dur, oct) {
    var c = AudioEngine.context;
    if (!c) return;
    var delay = Math.max(0, at - c.currentTime);
    AudioEngine.noteOn(el, delay, 0.85, dur, oct || 0);
    var idx = zIndex[el.z];
    if (idx !== undefined) flash(idx);
  };

  /* Si parte da una sola traccia: le altre si aggiungono con "+ Traccia" */
  state.tracks.push(makeTrack(1, 'Batteria', 'batteria'));
  state.nextTrackId = 2;
  state.armed = 1;

  buildHead();
  buildSide();
  buildTable();
  buildLegend();
  buildFamilyScale();
  buildTimbres();
  buildKitMap();
  buildRack();
  /* il menu Scala/Tonica parte allineato con lo stato */
  var selScala = $('scaleSel'), selTonica = $('scaleRoot');
  if (selScala) selScala.value = state.scale;
  if (selTonica) selTonica.value = String(state.root);
  applyColors();
  updateScaleInfo();
  select(0);
  buildTracks();
  setLiveTimbre(state.tracks[0].timbre);
  applyTrackGains();
  syncTransportControls();
  updateTimeInfo();
  updateClock();
  wireTransport();
  wireTop();
  wireSafety();
  wireGuide();
  wireSmallScreen();

  bind('btnWav', 'click', exportWav);
  bind('btnMidi', 'click', exportMidi);

  document.addEventListener('pointerdown', function once() {
    AudioEngine.ensure();
    AudioEngine.setVolume(+$('vol').value / 100);
    document.removeEventListener('pointerdown', once);
  }, { passive: true });
})();
