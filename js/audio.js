/* Periodic Table Sound - (c) 2026 Alessio Guarino - MIT License */
/* audio.js - motore di sintesi Web Audio: 7 timbri, rack di effetti, pedale, export offline */

var AudioEngine = (function () {
  'use strict';

  var ctx = null;
  var graph = null;
  var timbre = 'flauto';
  var secondaryTimbre = 'organo';
  var sustain = false;
  var ctxStates = [];
  var held = new Set();
  var bendRange = 2;
  var bendValue = 0;
  var layerMode = 'single';
  var layerBalance = 0.5;
  var splitPoint = 60;

  /* ---------- stato per contesto ---------- */

  function stateFor(c) {
    for (var i = 0; i < ctxStates.length; i++) if (ctxStates[i].ctx === c) return ctxStates[i];
    var st = { ctx: c, voices: new Set(), vibLFO: null, vibScale: null, vibCents: 20, vibRate: 5 };
    var lfo = c.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = st.vibRate;
    var scale = c.createGain();
    scale.gain.value = 1;
    lfo.connect(scale);
    lfo.start();
    st.vibLFO = lfo;
    st.vibScale = scale;
    ctxStates.push(st);
    return st;
  }

  /* ---------- utilita ---------- */

  function getNoise(c) {
    if (c.__noise) return c.__noise;
    var len = Math.floor(c.sampleRate * 2);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    c.__noise = buf;
    return buf;
  }

  function makeVca(c, dest, t0, attack) {
    var vca = c.createGain();
    vca.gain.setValueAtTime(0.0001, t0);
    vca.gain.linearRampToValueAtTime(1, t0 + attack);
    vca.connect(dest);
    return vca;
  }

  /* ---------- grafo ---------- */

  function buildGraph(c, out, isLive) {
    var bus = c.createGain(); bus.gain.value = 1;
    var master = c.createGain(); master.gain.value = 0.78;
    var safety = c.createDynamicsCompressor();
    safety.threshold.value = -1.5; safety.knee.value = 0; safety.ratio.value = 20;
    safety.attack.value = 0.002; safety.release.value = 0.08;
    master.connect(safety); safety.connect(out);
    var rack = null;
    if (typeof FX !== 'undefined') rack = FX.createRack(c, bus, master, isLive);
    if (!rack) bus.connect(master);
    return { bus: bus, master: master, safety: safety, rack: rack };
  }

  var lastVol = 0.78;

  /* Il contesto nasce e si sblocca DENTRO il gesto dell'utente:
     Opera e Vivaldi tengono bloccato un contesto creato fuori dal
     gesto (per esempio dall'anteprima al passaggio del mouse) e non
     lo sbloccano con un resume() tardivo. */
  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        console.warn('[audio] Web Audio non supportato da questo browser');
        return null;
      }
      try {
        ctx = new AC();
        graph = buildGraph(ctx, ctx.destination, true);
      } catch (e) {
        console.warn('[audio] creazione AudioContext fallita:', e);
        ctx = null;
        graph = null;
        return null;
      }
    }
    if (ctx.state === 'suspended' && ctx.resume) {
      /* ripresa best effort: il percorso sicuro e' unlock() */
      try {
        var pr = ctx.resume();
        if (pr && pr.catch) pr.catch(function (e) {
          console.warn('[audio] resume() rifiutato:', e && e.name ? e.name : e);
        });
      } catch (e2) {
        console.warn('[audio] resume() non disponibile:', e2);
      }
    }
    return ctx;
  }

  /* Sblocca il contesto e restituisce il contesto pronto a suonare.
     Va chiamata dentro il gestore del clic: e' l'unico momento in
     cui il browser autorizza l'avvio dell'audio. */
  function unlock(c) {
    c = c || ctx;
    if (!c) return Promise.resolve(null);
    /* Safari: in una scheda in secondo piano il contesto e' 'interrupted',
       non e' un errore: riparte da solo quando la pagina torna in primo piano. */
    if (c.state === 'running' || c.state === 'interrupted') return Promise.resolve(c);
    if (!c.resume) return Promise.resolve(null);
    var p;
    try {
      p = c.resume();
    } catch (e) {
      console.warn('[audio] resume() fallito:', e);
      return freshContext();
    }
    if (!p || !p.then) return freshContext();
    var settled = p.then(function () {
      if (c.state === 'running' || c.state === 'interrupted') return c;
      return waitRunning(c, 400).then(function (ok) { return ok ? c : freshContext(); });
    }, function (e) {
      console.warn('[audio] il browser ha bloccato l avvio dell audio:', e && e.name ? e.name : e);
      return freshContext();
    });
    /* Safari senza un vero gesto: resume() non si risolve mai. Meglio
       proseguire che restare appesi in attesa per sempre. */
    return Promise.race([settled, delay(1500).then(function () { return c; })]);
  }

  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* Alcuni browser annunciano lo sblocco con uno statechange leggero:
     si controlla a intervalli brevi, senza dipenderne. */
  function waitRunning(c, ms) {
    return new Promise(function (resolve) {
      var t0 = Date.now();
      var iv = setInterval(function () {
        if (c.state === 'running') { clearInterval(iv); resolve(true); return; }
        if (Date.now() - t0 >= ms) { clearInterval(iv); resolve(c.state === 'running'); return; }
      }, 60);
    });
  }

  /* Contesto bloccato: se ne crea uno nuovo qui dentro, dentro il
     gesto. Un contesto nato dal gesto e' autorizzato a partire. */
  function freshContext() {
    return new Promise(function (resolve) {
      try {
        var old = ctx;
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { resolve(null); return; }
        ctx = new AC();
        graph = buildGraph(ctx, ctx.destination, true);
        if (lastVol != null) {
          try { graph.master.gain.setTargetAtTime(lastVol, ctx.currentTime, 0.02); } catch (e) {}
        }
        if (old && old.close) { try { old.close(); } catch (e) {} }
        console.warn('[audio] contesto ricreato dentro il gesto, stato:', ctx.state);
        if (ctx.state === 'running') { resolve(ctx); return; }
        if (ctx.resume) {
          try {
            var pr = ctx.resume();
            if (pr && pr.then) {
              pr.then(function () { resolve(ctx.state === 'running' ? ctx : null); }, function (e) {
                console.warn('[audio] il contesto nuovo non e stato autorizzato:', e && e.name ? e.name : e);
                resolve(null);
              });
              return;
            }
          } catch (e) {}
        }
        resolve(null);
      } catch (e) {
        console.warn('[audio] ricreazione del contesto fallita:', e);
        resolve(null);
      }
    });
  }

  /* ---------- timbri ---------- */

  function tFlauto(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.05);
    var vib = c.createOscillator(); vib.type = 'sine'; vib.frequency.value = 5.4;
    var vibG = c.createGain(); vibG.gain.value = freq * 0.0035;
    vib.connect(vibG);
    var o1 = c.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
    vibG.connect(o1.frequency);
    var g1 = c.createGain(); g1.gain.value = 0.9 * vel;
    var o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2;
    var g2 = c.createGain(); g2.gain.value = 0.12 * vel;
    var breath = c.createBufferSource(); breath.buffer = getNoise(c); breath.loop = true;
    var bf = c.createBiquadFilter(); bf.type = 'bandpass';
    bf.frequency.value = Math.min(freq * 2.2, 6000); bf.Q.value = 0.8;
    var bg = c.createGain(); bg.gain.value = 0.055 * vel;
    var amp = c.createGain(); amp.gain.value = 1;
    o1.connect(g1); o2.connect(g2); breath.connect(bf); bf.connect(bg);
    g1.connect(amp); g2.connect(amp); bg.connect(amp);
    amp.connect(vca);
    o1.start(t0); o2.start(t0); vib.start(t0); breath.start(t0);
    return { vca: vca, releaseDur: 0.3, pitch: [o1, o2],
      stop: function (t) { try { o1.stop(t); o2.stop(t); vib.stop(t); breath.stop(t); } catch (e) {} } };
  }

  function tChitarra(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.004);
    var amp = c.createGain(); amp.gain.value = 1;
    var parts = [1, 2, 3, 4, 5, 6, 7], oscs = [];
    parts.forEach(function (p, i) {
      var o = c.createOscillator(); o.type = 'sine';
      o.frequency.value = freq * p * (1 + 0.00035 * i);
      var g = c.createGain();
      var a = (0.85 / (p * p)) * vel;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(a, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4 / p);
      o.connect(g); g.connect(amp);
      o.start(t0); o.stop(t0 + 2.8);
      oscs.push(o);
    });
    var body = c.createBiquadFilter(); body.type = 'peaking';
    body.frequency.value = 220; body.gain.value = 6; body.Q.value = 1.2;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.value = Math.min(freq * 9, 9500);
    amp.connect(body); body.connect(lp); lp.connect(vca);
    return { vca: vca, releaseDur: 0.18, pitch: oscs,
      stop: function (t) { oscs.forEach(function (o) { try { o.stop(t); } catch (e) {} }); } };
  }

  function tPiano(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.004);
    var car = c.createOscillator(); car.type = 'sine'; car.frequency.value = freq;
    var mod = c.createOscillator(); mod.type = 'sine'; mod.frequency.value = freq * 2;
    var modG = c.createGain();
    modG.gain.setValueAtTime(freq * 2.4 * vel, t0);
    modG.gain.exponentialRampToValueAtTime(Math.max(freq * 0.02, 0.001), t0 + 0.4);
    mod.connect(modG); modG.connect(car.frequency);
    var amp = c.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(0.9 * vel, t0 + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.14 * vel, t0 + 0.7);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.6);
    car.connect(amp); amp.connect(vca);
    var p3 = c.createOscillator(); p3.type = 'sine'; p3.frequency.value = freq * 3;
    var p3g = c.createGain();
    p3g.gain.setValueAtTime(0.2 * vel, t0);
    p3g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
    p3.connect(p3g); p3g.connect(vca);
    var thump = c.createBufferSource(); thump.buffer = getNoise(c);
    var thf = c.createBiquadFilter(); thf.type = 'lowpass'; thf.frequency.value = 260;
    var thg = c.createGain();
    thg.gain.setValueAtTime(0.25 * vel, t0);
    thg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    thump.connect(thf); thf.connect(thg); thg.connect(vca);
    car.start(t0); mod.start(t0); p3.start(t0); thump.start(t0); thump.stop(t0 + 0.2);
    return { vca: vca, releaseDur: 0.25, pitch: [car, p3],
      stop: function (t) { try { car.stop(t); mod.stop(t); p3.stop(t); } catch (e) {} } };
  }

  function tMarimba(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.004);
    var o1 = c.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
    var g1 = c.createGain();
    g1.gain.setValueAtTime(0.0001, t0);
    g1.gain.linearRampToValueAtTime(0.9 * vel, t0 + 0.004);
    g1.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.75);
    var o4 = c.createOscillator(); o4.type = 'sine'; o4.frequency.value = freq * 4;
    var g4 = c.createGain();
    g4.gain.setValueAtTime(0.0001, t0);
    g4.gain.linearRampToValueAtTime(0.22 * vel, t0 + 0.003);
    g4.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
    var o10 = c.createOscillator(); o10.type = 'sine'; o10.frequency.value = freq * 10;
    var g10 = c.createGain();
    g10.gain.setValueAtTime(0.0001, t0);
    g10.gain.linearRampToValueAtTime(0.06 * vel, t0 + 0.002);
    g10.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
    var click = c.createBufferSource(); click.buffer = getNoise(c);
    var cf = c.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 1800;
    var cg = c.createGain();
    cg.gain.setValueAtTime(0.18 * vel, t0);
    cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.03);
    o1.connect(g1); o4.connect(g4); o10.connect(g10);
    g1.connect(vca); g4.connect(vca); g10.connect(vca);
    click.connect(cf); cf.connect(cg); cg.connect(vca);
    o1.start(t0); o4.start(t0); o10.start(t0); click.start(t0); click.stop(t0 + 0.06);
    return { vca: vca, releaseDur: 0.16, pitch: [o1, o4, o10],
      stop: function (t) { try { o1.stop(t); o4.stop(t); o10.stop(t); } catch (e) {} } };
  }

  function tCampana(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.003);
    var ratios = [1, 2, 2.76, 5.4], decays = [2.6, 1.7, 1.1, 0.55], amps = [0.9, 0.45, 0.3, 0.16];
    var oscs = [];
    ratios.forEach(function (r, i) {
      var o = c.createOscillator(); o.type = 'sine';
      o.frequency.value = freq * r * (1 + 0.0006 * i);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amps[i] * vel, t0 + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decays[i]);
      o.connect(g); g.connect(vca);
      o.start(t0); o.stop(t0 + decays[i] + 0.2);
      oscs.push(o);
    });
    var strike = c.createBufferSource(); strike.buffer = getNoise(c);
    var sf = c.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = freq * 3; sf.Q.value = 1.5;
    var sg = c.createGain();
    sg.gain.setValueAtTime(0.14 * vel, t0);
    sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
    strike.connect(sf); sf.connect(sg); sg.connect(vca);
    strike.start(t0); strike.stop(t0 + 0.1);
    return { vca: vca, releaseDur: 0.5, pitch: oscs,
      stop: function (t) { oscs.forEach(function (o) { try { o.stop(t); } catch (e) {} }); } };
  }

  function tLaser(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.003);
    var saw = c.createOscillator(); saw.type = 'sawtooth'; saw.frequency.value = freq;
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 9;
    bp.frequency.setValueAtTime(Math.min(freq * 9, 15000), t0);
    bp.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.3, 60), t0 + 0.18);
    var amp = c.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(0.75 * vel, t0 + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
    saw.connect(bp); bp.connect(amp); amp.connect(vca);
    var ping = c.createOscillator(); ping.type = 'sine'; ping.frequency.value = freq * 4;
    var pg = c.createGain();
    pg.gain.setValueAtTime(0.3 * vel, t0);
    pg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    ping.connect(pg); pg.connect(vca);
    saw.start(t0); ping.start(t0);
    return { vca: vca, releaseDur: 0.18, pitch: [saw, ping],
      stop: function (t) { try { saw.stop(t); ping.stop(t); } catch (e) {} } };
  }

  function tOrgano(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.02);
    var partials = [[1, 1], [2, 0.42], [3, 0.2], [4, 0.11], [6, 0.05]], oscs = [];
    partials.forEach(function (p) {
      var o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq * p[0];
      var g = c.createGain(); g.gain.value = p[1] * 0.42 * vel;
      o.connect(g); g.connect(vca);
      o.start(t0);
      oscs.push(o);
    });
    return { vca: vca, releaseDur: 0.12, pitch: oscs,
      stop: function (t) { oscs.forEach(function (o) { try { o.stop(t); } catch (e) {} }); } };
  }

  /* ================= batteria elettronica: kit completo =================
     Il timbro "batteria elettronica" non e' un singolo suono: e' un kit.
     Ogni voce e' un componente reale (cassa 808, rullante, tom, hi-hat,
     crash, ride, clap, rimshot). La famiglia chimica dell'elemento decide
     quale componente suona; la nota dell'elemento intona il componente. */

  /* cassa: kick 808 con sweep di frequenza, sub e click d'attacco */
  function tCassa(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.002);
    var osc = c.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.min(freq * 3.2, 5200), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freq * 0.5, 26), t0 + 0.075);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.95 * vel, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.52);

    var sub = c.createOscillator(); sub.type = 'sine';
    sub.frequency.setValueAtTime(Math.max(freq * 0.5, 26), t0);
    var sg = c.createGain();
    sg.gain.setValueAtTime(0.0001, t0);
    sg.gain.linearRampToValueAtTime(0.45 * vel, t0 + 0.012);
    sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);

    var click = c.createBufferSource(); click.buffer = getNoise(c);
    var cf = c.createBiquadFilter(); cf.type = 'lowpass'; cf.frequency.value = 2600;
    var cg = c.createGain();
    cg.gain.setValueAtTime(0.38 * vel, t0);
    cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.028);

    osc.connect(g); g.connect(vca);
    sub.connect(sg); sg.connect(vca);
    click.connect(cf); cf.connect(cg); cg.connect(vca);

    osc.start(t0); sub.start(t0); click.start(t0); click.stop(t0 + 0.08);
    return { vca: vca, releaseDur: 0.16, pitch: [osc, sub],
      stop: function (t) { try { osc.stop(t); sub.stop(t); } catch (e) {} } };
  }

  /* tom: fabbrica comune per i tre tom (durata e registro cambiano) */
  function tTom(decay, mul) {
    return function (c, freq, t0, vel, dest) {
      var vca = makeVca(c, dest, t0, 0.002);
      var osc = c.createOscillator(); osc.type = 'sine';
      osc.frequency.setValueAtTime(Math.min(freq * mul, 4000), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(freq * mul * 0.62, 42), t0 + decay * 0.55);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.85 * vel, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      var n = c.createBufferSource(); n.buffer = getNoise(c);
      var f = c.createBiquadFilter(); f.type = 'bandpass';
      f.frequency.value = Math.min(freq * 4.5, 7000); f.Q.value = 1.1;
      var ng = c.createGain();
      ng.gain.setValueAtTime(0.28 * vel, t0);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      osc.connect(g); g.connect(vca);
      n.connect(f); f.connect(ng); ng.connect(vca);
      osc.start(t0); n.start(t0); n.stop(t0 + 0.12);
      return { vca: vca, releaseDur: 0.12, pitch: [osc],
        stop: function (t) { try { osc.stop(t); } catch (e) {} } };
    };
  }
  var tTomAlto = tTom(0.26, 1.9);
  var tTomMedio = tTom(0.33, 1.3);
  var tTomBasso = tTom(0.42, 0.92);

  /* rullante: corpo tonale + rumore filtrato */
  function tRullante(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.002);
    var body = c.createOscillator(); body.type = 'triangle';
    body.frequency.setValueAtTime(Math.min(freq * 1.7, 3000), t0);
    body.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.1, 90), t0 + 0.06);
    var bg = c.createGain();
    bg.gain.setValueAtTime(0.0001, t0);
    bg.gain.linearRampToValueAtTime(0.6 * vel, t0 + 0.003);
    bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
    var n = c.createBufferSource(); n.buffer = getNoise(c);
    var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420;
    var bp = c.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = Math.min(Math.max(freq * 5.5, 1400), 9500); bp.Q.value = 0.8;
    var ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.linearRampToValueAtTime(1.05 * vel, t0 + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
    body.connect(bg); bg.connect(vca);
    n.connect(hp); hp.connect(bp); bp.connect(ng); ng.connect(vca);
    body.start(t0); n.start(t0); n.stop(t0 + 0.28);
    return { vca: vca, releaseDur: 0.12, pitch: [body],
      stop: function (t) { try { body.stop(t); } catch (e) {} } };
  }

  /* clap: tre scoppi ravvicinati piu' il corpo del suono */
  function tClap(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.001);
    var src = c.createBufferSource(); src.buffer = getNoise(c); src.loop = true;
    var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 620;
    var bp = c.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = Math.min(Math.max(freq * 4, 950), 7200); bp.Q.value = 1.1;
    var env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    var taps = [0, 0.012, 0.024];
    for (var i = 0; i < taps.length; i++) {
      env.gain.setValueAtTime(0.9 * vel, t0 + taps[i]);
      env.gain.exponentialRampToValueAtTime(0.1 * vel, t0 + taps[i] + 0.01);
    }
    env.gain.setValueAtTime(0.8 * vel, t0 + 0.036);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
    src.connect(hp); hp.connect(bp); bp.connect(env); env.connect(vca);
    src.start(t0); src.stop(t0 + 0.26);
    return { vca: vca, releaseDur: 0.08, pitch: [],
      stop: function (t) { try { src.stop(t); } catch (e) {} } };
  }

  /* hi-hat: sei oscillatori metallici (stile 808) + filtro */
  function tHiHat(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.001);
    var base = Math.max(freq, 220);
    var mix = c.createGain(); mix.gain.value = 1.5;
    var ratios = [2, 3, 4.16, 5.43, 6.79, 8.21];
    var oscs = [];
    for (var i = 0; i < ratios.length; i++) {
      var o = c.createOscillator(); o.type = 'square';
      o.frequency.value = Math.min(base * ratios[i], 14000);
      var g = c.createGain(); g.gain.value = 0.4 / (i + 1);
      o.connect(g); g.connect(mix);
      o.start(t0); o.stop(t0 + 0.4);
      oscs.push(o);
    }
    var hp = c.createBiquadFilter(); hp.type = 'highpass';
    hp.frequency.value = Math.min(base * 1.3, 7000);
    var bp = c.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = Math.min(base * 3, 12000); bp.Q.value = 0.5;
    var env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.9 * vel, t0 + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
    mix.connect(hp); hp.connect(bp); bp.connect(env); env.connect(vca);
    return { vca: vca, releaseDur: 0.05, pitch: [],
      stop: function (t) { oscs.forEach(function (o) { try { o.stop(t); } catch (e) {} }); } };
  }

  /* crash: rumore metallico lungo con picco di brillantezza */
  function tCrash(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.002);
    var src = c.createBufferSource(); src.buffer = getNoise(c); src.loop = true;
    var hp = c.createBiquadFilter(); hp.type = 'highpass';
    hp.frequency.value = Math.min(Math.max(freq * 1.8, 2600), 12000);
    var pk = c.createBiquadFilter(); pk.type = 'peaking';
    pk.frequency.value = Math.min(Math.max(freq * 4, 4000), 11000);
    pk.gain.value = 5; pk.Q.value = 1;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.32 * vel, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.85);
    src.connect(hp); hp.connect(pk); pk.connect(g); g.connect(vca);
    src.start(t0); src.stop(t0 + 2.1);
    return { vca: vca, releaseDur: 0.5, pitch: [],
      stop: function (t) { try { src.stop(t); } catch (e) {} } };
  }

  /* ride: ping metallico + wash di rumore */
  function tRide(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.002);
    var base = Math.max(freq * 2.2, 320);
    var mix = c.createGain(); mix.gain.value = 0.3;
    var oscs = [];
    var harm = [1, 1.41, 1.93, 2.61];
    for (var i = 0; i < harm.length; i++) {
      var o = c.createOscillator(); o.type = 'triangle';
      o.frequency.value = Math.min(base * harm[i], 12000);
      var g = c.createGain(); g.gain.value = 0.5 / (i + 1.2);
      o.connect(g); g.connect(mix);
      o.start(t0); o.stop(t0 + 1.1);
      oscs.push(o);
    }
    var n = c.createBufferSource(); n.buffer = getNoise(c); n.loop = true;
    var bp = c.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = Math.min(Math.max(freq * 3, 4200), 11000); bp.Q.value = 0.5;
    var ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.linearRampToValueAtTime(0.22 * vel, t0 + 0.006);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95);
    var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2800;
    mix.connect(hp); hp.connect(vca);
    n.connect(bp); bp.connect(ng); ng.connect(vca);
    n.start(t0); n.stop(t0 + 1.1);
    return { vca: vca, releaseDur: 0.35, pitch: [],
      stop: function (t) {
        oscs.forEach(function (o) { try { o.stop(t); } catch (e) {} });
        try { n.stop(t); } catch (e) {}
      } };
  }

  /* rimshot (charleston): come sui veri moduli il suono e' secco e
     breve, con frequenze fisse proprie dello strumento. */
  function tRim(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.001);
    var mix = c.createGain(); mix.gain.value = 1.6;
    var oscs = [];
    var harm = [1700, 2400];
    for (var i = 0; i < harm.length; i++) {
      var o = c.createOscillator(); o.type = 'square';
      o.frequency.value = harm[i];
      var g = c.createGain(); g.gain.value = 0.55 / (i + 1);
      o.connect(g); g.connect(mix);
      o.start(t0); o.stop(t0 + 0.12);
      oscs.push(o);
    }
    var bp = c.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = 2000; bp.Q.value = 1.4;
    var env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.9 * vel, t0 + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
    mix.connect(bp); bp.connect(env); env.connect(vca);
    return { vca: vca, releaseDur: 0.04, pitch: [],
      stop: function (t) { oscs.forEach(function (o) { try { o.stop(t); } catch (e) {} }); } };
  }

  /* Componenti del kit e mappa famiglia chimica -> componente.
     "oct" sposta la voce di un numero di ottave rispetto alla nota
     dell'elemento, cosi' il kit resta coerente come strumento. */
  var KIT = {
    cassa: { label: 'Cassa', make: tCassa, oct: 0 },
    tom_alto: { label: 'Tom 1 alto', make: tTomAlto, oct: 0 },
    tom_medio: { label: 'Tom 2', make: tTomMedio, oct: 0 },
    tom_basso: { label: 'Tom 3 basso', make: tTomBasso, oct: 0 },
    rullante: { label: 'Rullante', make: tRullante, oct: 0 },
    clap: { label: 'Clap', make: tClap, oct: 0 },
    hihat: { label: 'Hi-hat', make: tHiHat, oct: 2 },
    crash: { label: 'Crash', make: tCrash, oct: 1 },
    ride: { label: 'Ride', make: tRide, oct: 1 },
    rim: { label: 'Rimshot', make: tRim, oct: 0 }
  };

  var KIT_MAP = {
    'alcalino': 'cassa',
    'alcalino-terroso': 'tom_alto',
    'transizione': 'tom_medio',
    'post-transizione': 'tom_basso',
    'metalloidi': 'rullante',
    'nonmetallo': 'clap',
    'alogeno': 'hihat',
    'nobile': 'crash',
    'lantanide': 'ride',
    'attinide': 'rim'
  };

  /* Voce del kit attivata da un elemento, con la nota da suonare. */
  function kitVoice(el) {
    var key = KIT_MAP[el.cat] || 'rullante';
    var v = KIT[key];
    return { key: key, label: v.label, oct: v.oct, midi: el.midi + v.oct * 12 };
  }

  /* tastiera: doppia sorgente detune con filtro risonante */
  function tTastiera(c, freq, t0, vel, dest) {
    var vca = makeVca(c, dest, t0, 0.006);
    var o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = freq;
    var o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.value = freq; o2.detune.value = 9;
    var g1 = c.createGain(); g1.gain.value = 0.5;
    var g2 = c.createGain(); g2.gain.value = 0.24;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
    lp.frequency.setValueAtTime(Math.min(freq * 9, 12000), t0);
    lp.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.1, 170), t0 + 0.55);
    var amp = c.createGain(); amp.gain.value = 1;
    o1.connect(g1); o2.connect(g2); g1.connect(amp); g2.connect(amp);
    amp.connect(lp); lp.connect(vca);
    o1.start(t0); o2.start(t0);
    return { vca: vca, releaseDur: 0.18, pitch: [o1, o2],
      stop: function (t) { try { o1.stop(t); o2.stop(t); } catch (e) {} } };
  }

  var TIMBRES = {
    flauto: { label: 'Flauto', icon: '~', make: tFlauto },
    chitarra: { label: 'Chitarra', icon: '/', make: tChitarra },
    piano: { label: 'Piano', icon: 'p', make: tPiano },
    marimba: { label: 'Marimba', icon: 'm', make: tMarimba },
    campana: { label: 'Campana', icon: 'o', make: tCampana },
    laser: { label: 'Laser', icon: '*', make: tLaser },
    organo: { label: 'Organo', icon: '|', make: tOrgano },
    batteria: { label: 'Batteria elettronica', icon: 'd', make: tCassa },
    tastiera: { label: 'Tastiera', icon: 'k', make: tTastiera }
  };

  /* Ricerca delle funzioni di sintesi: timbri del pannello + voci del kit. */
  var MAKERS = {};
  Object.keys(TIMBRES).forEach(function (k) { MAKERS[k] = TIMBRES[k].make; });
  Object.keys(KIT).forEach(function (k) { MAKERS[k] = KIT[k].make; });

  /* ---------- voci ---------- */

  function applyPitchMods(h, st) {
    if (!h.voice.pitch || !h.voice.pitch.length) return;
    var vibG = st.ctx.createGain();
    vibG.gain.value = h.freq * st.vibCents / 1200;
    st.vibScale.connect(vibG);
    var bendG = st.ctx.createGain();
    bendG.gain.value = h.freq * (bendValue * bendRange * 100) / 1200;
    h.voice.pitch.forEach(function (o) {
      try { vibG.connect(o.frequency); bendG.connect(o.frequency); } catch (e) {}
    });
    h.vibG = vibG;
    h.bendG = bendG;
  }

  function releaseVoice(h, t) {
    var g = h.voice.vca.gain;
    var rel = h.voice.releaseDur;
    var tt = Math.max(t, h.startTime + 0.01);
    try {
      g.cancelScheduledValues(tt);
      g.setValueAtTime(Math.max(g.value, 0.0001), tt);
      g.exponentialRampToValueAtTime(0.0001, tt + rel);
    } catch (e) {}
    h.voice.stop(tt + rel + 0.05);
    if (h.st) h.st.voices.delete(h);
    held.delete(h);
    if (h.layer && !h.layer.stopped) {
      h.layer.stopped = true;
      releaseVoice(h.layer, tt + rel);
    }
  }

  function makeVoice(c, st, which, el, when, vel, midiOffset, autoDur, dest, midiOverride) {
    var midi = midiOverride != null ? midiOverride : el.midi + (midiOffset || 0) * 12;
    var freq = midiToFreq(midi);
    var t0 = c.currentTime + (when || 0);
    var v = MAKERS[which](c, freq, t0, vel == null ? 0.9 : vel, dest || graph.bus);
    var h = {
      el: el, midi: midi, freq: freq,
      vel: vel == null ? 0.9 : vel, startTime: t0, voice: v,
      stopped: false, event: null, st: st
    };
    applyPitchMods(h, st);
    st.voices.add(h);
    if (autoDur != null) {
      var relAt = t0 + autoDur;
      var waitMs = Math.max(0, (relAt - c.currentTime) * 1000);
      setTimeout(function () {
        if (h.stopped) return;
        h.stopped = true;
        releaseVoice(h, relAt);
      }, waitMs);
    }
    return h;
  }

  /* bus di uscita per traccia (volume, mute) */
  var busGains = {};

  function getBus(c, id, root) {
    var st = stateFor(c);
    if (!st.buses) st.buses = {};
    if (!st.buses[id]) {
      var g = c.createGain();
      g.gain.value = busGains[id] == null ? 1 : busGains[id];
      g.connect(root);
      st.buses[id] = g;
    }
    return st.buses[id];
  }

  function setBusGain(id, v) {
    busGains[id] = v;
    ctxStates.forEach(function (st) {
      if (st.buses && st.buses[id]) st.buses[id].gain.setTargetAtTime(v, st.ctx.currentTime, 0.02);
    });
  }

  function noteOn(el, when, vel, autoDur, midiOffset, timbreKey, busId) {
    var c = ensure();
    if (!c) return null;
    var st = stateFor(c);
    var which = (timbreKey && TIMBRES[timbreKey]) ? timbreKey : timbre;
    if (layerMode === 'split') which = el.midi < splitPoint ? which : secondaryTimbre;
    var midiOverride = null;
    /* Il timbro "batteria elettronica" e' un kit: la famiglia chimica
       dell'elemento sceglie il componente, la nota lo intona. */
    if (which === 'batteria') {
      var kv = kitVoice(el);
      which = kv.key;
      midiOverride = kv.midi;
    }
    var dest = busId ? getBus(c, busId, graph.bus) : graph.bus;
    var h = makeVoice(c, st, which, el, when, vel, midiOffset, autoDur, dest, midiOverride);
    if (layerMode === 'layer') {
      var second = TIMBRES[secondaryTimbre] ? secondaryTimbre : 'organo';
      if (second === which) second = which === 'organo' ? 'marimba' : 'organo';
      var g = c.createGain();
      g.gain.value = 1 - layerBalance;
      h.voice.vca.disconnect();
      h.voice.vca.connect(g);
      g.connect(dest);
      var h2 = makeVoice(c, st, second, el, when, vel, midiOffset, autoDur, dest);
      var g2 = c.createGain();
      g2.gain.value = layerBalance;
      h2.voice.vca.disconnect();
      h2.voice.vca.connect(g2);
      g2.connect(dest);
      h.layer = h2;
    }
    return h;
  }

  function noteOff(h, when) {
    if (!h || h.stopped) return;
    h.stopped = true;
    if (sustain) { held.add(h); return; }
    releaseVoice(h, ctx.currentTime + (when || 0));
  }

  function setSustain(on) {
    sustain = !!on;
    if (!sustain && ctx) {
      var arr = Array.from(held);
      held.clear();
      arr.forEach(function (h) { if (!h.stopped) { h.stopped = true; releaseVoice(h, ctx.currentTime); } });
    }
  }

  function allNotesOff() {
    if (!ctx) return;
    ctxStates.forEach(function (st) {
      var arr = Array.from(st.voices);
      arr.forEach(function (h) { releaseVoice(h, ctx.currentTime); });
      st.voices.clear();
    });
    held.clear();
  }

  /* ---------- parametri globali ---------- */

  function setVolume(v) { lastVol = v; if (!ctx || !graph) return; graph.master.gain.setTargetAtTime(v, ctx.currentTime, 0.02); }
  function setVibrato(rate, cents) {
    ctxStates.forEach(function (st) {
      st.vibRate = rate; st.vibCents = cents;
      try { st.vibLFO.frequency.setTargetAtTime(rate, st.ctx.currentTime, 0.05); } catch (e) {}
      st.voices.forEach(function (h) {
        if (h.vibG) h.vibG.gain.setTargetAtTime(h.freq * cents / 1200, st.ctx.currentTime, 0.05);
      });
    });
  }
  function setBendRange(semi) { bendRange = semi; setBend(bendValue); }
  function setBend(v) {
    bendValue = v;
    ctxStates.forEach(function (st) {
      st.voices.forEach(function (h) {
        if (h.bendG) h.bendG.gain.setTargetAtTime(h.freq * (v * bendRange * 100) / 1200, st.ctx.currentTime, 0.02);
      });
    });
  }
  function setModWheel(amount, target) {
    if (target === 'vibrato') setVibrato(ctxStates.length ? ctxStates[0].vibRate : 5, ctxStates.length ? ctxStates[0].vibCents : 20);
  }
  /* metronomo: click sul tempo, con accento sul primo tempo del giro */
  function click(when, accent) {
    var c = ensure();
    if (!c || !graph) return;
    var t0 = c.currentTime + (when || 0);
    var o = c.createOscillator(); o.type = 'square';
    o.frequency.setValueAtTime(accent ? 1700 : 1150, t0);
    o.frequency.exponentialRampToValueAtTime(accent ? 700 : 640, t0 + 0.025);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(accent ? 0.2 : 0.12, t0 + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
    o.connect(g); g.connect(graph.bus);
    o.start(t0); o.stop(t0 + 0.07);
  }

  function setLayerMode(mode, point, balance) {
    layerMode = mode; splitPoint = point; layerBalance = balance;
  }
  function setSecondaryTimbre(k) { if (TIMBRES[k]) secondaryTimbre = k; }

  function heldNotes() {
    var out = [];
    if (!ctx) return out;
    ctxStates.forEach(function (st) {
      st.voices.forEach(function (h) {
        if (!h.stopped) out.push({ el: h.el, midi: h.midi });
      });
    });
    return out;
  }

  /* ---------- export offline ---------- */

  function renderOffline(events, opts) {
    var sr = opts.sampleRate || 44100;
    var last = 0;
    events.forEach(function (e) { last = Math.max(last, e.t + e.dur); });
    var total = last + (opts.tail || 2.5);
    var frames = Math.max(1, Math.ceil(sr * total));
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) {
      console.warn('[audio] OfflineAudioContext non supportato: export impossibile');
      return Promise.reject(new Error('OfflineAudioContext non supportato da questo browser'));
    }
    var off;
    try {
      off = new OAC(2, frames, sr);
    } catch (e) {
      console.warn('[audio] OfflineAudioContext non creato:', e);
      return Promise.reject(new Error('OfflineAudioContext non creato: ' + (e && e.message ? e.message : e)));
    }
    var g = buildGraph(off, off.destination, false);
    g.master.gain.value = opts.volume == null ? 0.78 : opts.volume;
    var trackGains = {};
    events.forEach(function (e) {
      var el = ELEMENTS[e.idx];
      var tr = opts.tracks && opts.tracks[e.track];
      if (tr && tr.muted) return;
      var which = (tr && TIMBRES[tr.timbre]) ? tr.timbre : opts.timbre;
      var midi = el.midi;
      if (which === 'batteria') {
        var kv = kitVoice(el);
        which = kv.key;
        midi = kv.midi;
      }
      var dest = g.bus;
      if (tr) {
        if (!trackGains[e.track]) {
          var tg = off.createGain();
          tg.gain.value = tr.gain == null ? 1 : tr.gain;
          tg.connect(g.bus);
          trackGains[e.track] = tg;
        }
        dest = trackGains[e.track];
      }
      var t0 = Math.max(0, e.t);
      var v = MAKERS[which](off, midiToFreq(midi), t0, e.vel == null ? 0.9 : e.vel, dest);
      var gain = v.vca.gain;
      var end = t0 + Math.max(0.05, e.dur);
      try {
        gain.cancelScheduledValues(end);
        gain.setValueAtTime(1, end);
        gain.exponentialRampToValueAtTime(0.0001, end + v.releaseDur);
      } catch (e) {}
      v.stop(end + v.releaseDur + 0.05);
    });
    return off.startRendering();
  }

  return {
    ensure: ensure,
    timbres: TIMBRES,
    kit: KIT,
    kitMap: KIT_MAP,
    kitVoice: kitVoice,
    get timbre() { return timbre; },
    setTimbre: function (t) { if (TIMBRES[t]) timbre = t; },
    setSecondaryTimbre: setSecondaryTimbre,
    noteOn: noteOn,
    noteOff: noteOff,
    unlock: unlock,
    releaseVoice: releaseVoice,
    setSustain: setSustain,
    get sustain() { return sustain; },
    allNotesOff: allNotesOff,
    setVolume: setVolume,
    setBusGain: setBusGain,
    setVibrato: setVibrato,
    setBend: setBend,
    setBendRange: setBendRange,
    setModWheel: setModWheel,
    setLayerMode: setLayerMode,
    click: click,
    heldNotes: heldNotes,
    renderOffline: renderOffline,
    get context() { return ctx; },
    get graph() { return graph; }
  };
})();
