/* Periodic Table Sound - (c) 2026 Alessio Guarino - MIT License */
/* effects.js - rack di effetti: implementazione DSP per ogni effetto della specifica */

var FX = (function () {
  'use strict';

  var DEFS = {};
  FX_SPEC.effects.forEach(function (d) { DEFS[d.id] = d; });

  var ORDER = ['filter', 'noisegate', 'overdrive', 'distortion', 'bitcrusher', 'eq',
    'compressor', 'limiter', 'vibrato', 'chorus', 'flanger', 'phaser', 'tremolo',
    'rotary', 'vocoder', 'delay', 'reverb', 'arpeggiator', 'pitchbend', 'modwheel', 'layersplit'];

  var ENGINE = null;
  var mod = { vibrato: 0, filter: 0, tremolo: 0 };
  var STATE = { enabled: {}, params: {} };
  FX_SPEC.effects.forEach(function (d) {
    STATE.params[d.id] = {};
    d.params.forEach(function (p) { STATE.params[d.id][p.id] = p.default; });
    STATE.enabled[d.id] = false;
  });

  /* ---------- helpers ---------- */

  function defv(def, id) {
    for (var i = 0; i < def.params.length; i++) if (def.params[i].id === id) return def.params[i].default;
    return 0;
  }
  function gain(ctx, v) { var g = ctx.createGain(); g.gain.value = v == null ? 1 : v; return g; }
  function setT(param, v, ctx, tc) { try { param.setTargetAtTime(v, ctx.currentTime, tc || 0.02); } catch (e) { param.value = v; } }

  function makeCurve(drive, kind) {
    var n = 4096, curve = new Float32Array(n);
    var d = drive / 100;
    for (var i = 0; i < n; i++) {
      var x = (i / (n - 1)) * 2 - 1, y;
      if (kind === 'overdrive') {
        var k = 1 + d * 9;
        y = Math.tanh(x * k) / Math.tanh(k);
        y = y * (1 + d * 0.25);
      } else {
        var k2 = 1 + d * 26;
        y = Math.tanh(x * k2);
        y = y * (1 + d * 0.8);
        y = Math.max(-0.99, Math.min(0.99, y));
      }
      curve[i] = y;
    }
    return curve;
  }

  function makeClip(limit) {
    var n = 2048, curve = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = (i / (n - 1)) * 2 - 1;
      curve[i] = Math.max(-limit, Math.min(limit, x));
    }
    return curve;
  }

  var IR_CFG = {
    room: { damp: 0.55, er: [0.005, 0.009, 0.013], erGain: 0.5, hp: 140, tone: 1 },
    hall: { damp: 0.45, er: [0.021, 0.037, 0.053], erGain: 0.45, hp: 100, tone: 1 },
    church: { damp: 0.32, er: [0.035, 0.061, 0.089], erGain: 0.55, hp: 80, tone: 1 },
    plate: { damp: 0.18, er: [0.003, 0.011], erGain: 0.8, hp: 420, tone: 1 },
    spring: { damp: 0.6, er: [0.041], erGain: 0.7, hp: 220, tone: 0 }
  };

  function makeIR(ctx, type, decay) {
    var cfg = IR_CFG[type] || IR_CFG.hall;
    var len = Math.max(64, Math.floor(ctx.sampleRate * decay));
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch), lp = 0, phase = 0;
      for (var i = 0; i < len; i++) {
        var t = i / len;
        var n = Math.random() * 2 - 1;
        lp += (n - lp) * (1 - cfg.damp * 0.92);
        d[i] = lp * Math.pow(1 - t, 2.3) * 0.62;
        if (cfg.tone === 0) {
          phase += 2 * Math.PI * (700 + 900 * (1 - t)) / ctx.sampleRate;
          d[i] += Math.sin(phase) * Math.pow(1 - t, 7) * 0.35;
        }
      }
      cfg.er.forEach(function (tt, k) {
        var idx = Math.floor(tt * ctx.sampleRate) + ch * 13;
        if (idx < len) d[idx] += cfg.erGain * (k % 2 ? -1 : 1) * (0.95 - k * 0.14);
      });
    }
    return buf;
  }

  /* ---------- fabbriche ---------- */

  var F = {};

  F.filter = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var bq = ctx.createBiquadFilter();
    bq.type = defv(def, 'type');
    bq.frequency.value = defv(def, 'cutoff');
    bq.Q.value = defv(def, 'resonance');
    input.connect(bq); bq.connect(output);
    var p = { type: defv(def, 'type'), cutoff: defv(def, 'cutoff'), resonance: defv(def, 'resonance') };
    function apply() {
      bq.type = p.type;
      setT(bq.frequency, p.cutoff * (1 + mod.filter * 1.6), ctx);
      setT(bq.Q, p.resonance, ctx);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.noisegate = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var comp = ctx.createDynamicsCompressor();
    comp.ratio.value = 20; comp.knee.value = 0; comp.attack.value = 0.001;
    comp.threshold.value = defv(def, 'threshold');
    comp.release.value = defv(def, 'release') / 1000;
    var mk = gain(ctx, 1);
    input.connect(comp); comp.connect(mk); mk.connect(output);
    var p = { threshold: defv(def, 'threshold'), release: defv(def, 'release') };
    function apply() {
      setT(comp.threshold, p.threshold, ctx, 0.03);
      setT(comp.release, p.release / 1000, ctx, 0.03);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  function distFactory(kind) {
    return function (ctx, def) {
      var input = gain(ctx), output = gain(ctx);
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 35;
      var shaper = ctx.createWaveShaper(); shaper.oversample = '4x';
      var tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = 0.6;
      var lvl = gain(ctx);
      input.connect(hp); hp.connect(shaper); shaper.connect(tone); tone.connect(lvl); lvl.connect(output);
      var p = { drive: defv(def, 'drive'), tone: defv(def, 'tone'), level: defv(def, 'level') };
      function apply() {
        shaper.curve = makeCurve(p.drive, kind);
        setT(tone.frequency, 400 + (p.tone / 100) * 11600, ctx);
        setT(lvl.gain, (p.level / 100) * 1.35, ctx);
      }
      apply();
      return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
    };
  }
  F.overdrive = distFactory('overdrive');
  F.distortion = distFactory('distortion');

  F.bitcrusher = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var dry = gain(ctx, 1), wet = gain(ctx, 1);
    var st = { bits: defv(def, 'bits'), sampleRate: defv(def, 'sampleRate'), mix: defv(def, 'mix') };
    var phase = 0, last = 0;
    if (!ctx.createScriptProcessor) {
      /* il bitcrusher usa ScriptProcessorNode: senza, si lascia passare il segnale */
      console.warn('[fx] bitcrusher non supportato (ScriptProcessorNode assente)');
      input.connect(output);
      return {
        input: input, output: output,
        params: { bits: st.bits, sampleRate: st.sampleRate, mix: st.mix },
        set: function (id, v) { st[id] = v; this.params[id] = v; }
      };
    }
    var proc = ctx.createScriptProcessor(1024, 2, 2);
    proc.onaudioprocess = function (e) {
      var ib = e.inputBuffer, ob = e.outputBuffer;
      var steps = Math.pow(2, st.bits) - 1;
      for (var ch = 0; ch < ob.numberOfChannels; ch++) {
        var id = ib.getChannelData(Math.min(ch, ib.numberOfChannels - 1));
        var od = ob.getChannelData(ch);
        for (var i = 0; i < od.length; i++) {
          phase += st.sampleRate / ctx.sampleRate;
          if (phase >= 1) { phase -= 1; last = id[i]; }
          od[i] = Math.round(Math.max(-1, Math.min(1, last)) * steps) / steps;
        }
      }
    };
    input.connect(dry); dry.connect(output);
    input.connect(proc); proc.connect(wet); wet.connect(output);
    function applyMix() {
      var m = st.mix / 100;
      setT(dry.gain, 1 - m * 0.85, ctx);
      setT(wet.gain, m, ctx);
    }
    applyMix();
    return {
      input: input, output: output,
      params: { bits: st.bits, sampleRate: st.sampleRate, mix: st.mix },
      set: function (id, v) {
        if (id === 'mix') { st.mix = v; applyMix(); }
        else { st[id] = v; }
        this.params[id] = v;
      }
    };
  };

  F.eq = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var low = ctx.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 140;
    var mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.Q.value = 0.9;
    var high = ctx.createBiquadFilter(); high.type = 'highshelf'; high.frequency.value = 5000;
    input.connect(low); low.connect(mid); mid.connect(high); high.connect(output);
    var p = { low: defv(def, 'low'), mid: defv(def, 'mid'), midFreq: defv(def, 'midFreq'), high: defv(def, 'high') };
    function apply() {
      setT(low.gain, p.low, ctx);
      setT(mid.gain, p.mid, ctx);
      setT(mid.frequency, p.midFreq, ctx);
      setT(high.gain, p.high, ctx);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.compressor = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = defv(def, 'threshold');
    comp.ratio.value = defv(def, 'ratio');
    comp.attack.value = defv(def, 'attack') / 1000;
    comp.release.value = defv(def, 'release') / 1000;
    comp.knee.value = 12;
    var mk = gain(ctx, 1);
    input.connect(comp); comp.connect(mk); mk.connect(output);
    var p = { threshold: defv(def, 'threshold'), ratio: defv(def, 'ratio'), attack: defv(def, 'attack'), release: defv(def, 'release'), makeup: defv(def, 'makeup') };
    function apply() {
      setT(comp.threshold, p.threshold, ctx, 0.03);
      setT(comp.ratio, p.ratio, ctx, 0.03);
      setT(comp.attack, p.attack / 1000, ctx, 0.03);
      setT(comp.release, p.release / 1000, ctx, 0.03);
      setT(mk.gain, Math.pow(10, p.makeup / 20), ctx);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.limiter = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var comp = ctx.createDynamicsCompressor();
    comp.ratio.value = 20; comp.knee.value = 0; comp.attack.value = 0.001;
    comp.release.value = defv(def, 'release') / 1000;
    var clip = ctx.createWaveShaper();
    var mk = gain(ctx, 1);
    input.connect(comp); comp.connect(clip); clip.connect(mk); mk.connect(output);
    var p = { ceiling: defv(def, 'ceiling'), release: defv(def, 'release') };
    function apply() {
      var lim = Math.pow(10, p.ceiling / 20);
      clip.curve = makeClip(lim);
      setT(comp.threshold, p.ceiling - 6, ctx, 0.03);
      setT(comp.release, p.release / 1000, ctx, 0.03);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.vibrato = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    input.connect(output);
    var p = { rate: defv(def, 'rate'), depth: defv(def, 'depth') };
    function apply() {
      if (ENGINE) ENGINE.setVibrato(p.rate, p.depth * (1 + mod.vibrato));
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.chorus = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var dry = gain(ctx, 1), wet = gain(ctx, 0.5);
    var d1 = ctx.createDelay(0.06), d2 = ctx.createDelay(0.06);
    d1.delayTime.value = 0.012; d2.delayTime.value = 0.019;
    var l1 = ctx.createOscillator(); l1.type = 'sine'; l1.frequency.value = defv(def, 'rate');
    var l2 = ctx.createOscillator(); l2.type = 'sine'; l2.frequency.value = defv(def, 'rate');
    var m1 = gain(ctx, 0), m2 = gain(ctx, 0);
    l1.connect(m1); m1.connect(d1.delayTime);
    l2.connect(m2); m2.connect(d2.delayTime);
    input.connect(dry); dry.connect(output);
    input.connect(d1); d1.connect(wet);
    input.connect(d2); d2.connect(wet);
    wet.connect(output);
    l1.start(); l2.start();
    var p = { rate: defv(def, 'rate'), depth: defv(def, 'depth'), mix: defv(def, 'mix') };
    function apply() {
      setT(l1.frequency, p.rate, ctx, 0.05);
      setT(l2.frequency, p.rate, ctx, 0.05);
      setT(m1.gain, (p.depth / 100) * 0.0045, ctx, 0.05);
      setT(m2.gain, -(p.depth / 100) * 0.0045, ctx, 0.05);
      setT(dry.gain, 1 - p.mix / 100, ctx);
      setT(wet.gain, p.mix / 100, ctx);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.flanger = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var dry = gain(ctx, 0.5), wet = gain(ctx, 0.5);
    var dly = ctx.createDelay(0.1); dly.delayTime.value = 0.004;
    var fb = gain(ctx, 0.4);
    var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = defv(def, 'rate');
    var mod = gain(ctx, 0);
    lfo.connect(mod); mod.connect(dly.delayTime);
    input.connect(dly); dly.connect(fb); fb.connect(dly);
    dly.connect(wet); wet.connect(output);
    input.connect(dry); dry.connect(output);
    lfo.start();
    var p = { rate: defv(def, 'rate'), depth: defv(def, 'depth'), feedback: defv(def, 'feedback'), mix: defv(def, 'mix') };
    function apply() {
      setT(lfo.frequency, p.rate, ctx, 0.05);
      setT(mod.gain, (p.depth / 100) * 0.005, ctx, 0.05);
      setT(fb.gain, p.feedback / 100, ctx, 0.05);
      setT(dry.gain, 1 - p.mix / 100, ctx);
      setT(wet.gain, p.mix / 100, ctx);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.phaser = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var dry = gain(ctx, 0.5), wet = gain(ctx, 0.5);
    var aps = [];
    for (var i = 0; i < 12; i++) {
      var ap = ctx.createBiquadFilter();
      ap.type = 'allpass'; ap.frequency.value = 250 + i * 320; ap.Q.value = 0.7;
      aps.push(ap);
    }
    var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = defv(def, 'rate');
    var modg = gain(ctx, 0);
    lfo.connect(modg);
    aps.forEach(function (a) { modg.connect(a.frequency); });
    lfo.start();
    var p = { rate: defv(def, 'rate'), depth: defv(def, 'depth'), stages: defv(def, 'stages'), mix: defv(def, 'mix') };
    function buildStages() {
      for (var i = 0; i < aps.length; i++) { try { aps[i].disconnect(); } catch (e) {} }
      try { input.disconnect(); } catch (e) {}
      try { dry.disconnect(); wet.disconnect(); } catch (e) {}
      input.connect(dry); dry.connect(output);
      var prev = input;
      var n = Math.max(1, Math.min(12, Math.round(p.stages)));
      for (var j = 0; j < n; j++) { prev.connect(aps[j]); prev = aps[j]; }
      prev.connect(wet); wet.connect(output);
    }
    function apply() {
      setT(lfo.frequency, p.rate, ctx, 0.05);
      setT(modg.gain, (p.depth / 100) * 1600, ctx, 0.05);
      setT(dry.gain, 1 - p.mix / 100, ctx);
      setT(wet.gain, p.mix / 100, ctx);
      buildStages();
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.tremolo = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var g = gain(ctx, 1);
    var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = defv(def, 'rate');
    var modg = gain(ctx, 0);
    lfo.connect(modg); modg.connect(g.gain);
    input.connect(g); g.connect(output);
    lfo.start();
    var p = { rate: defv(def, 'rate'), depth: defv(def, 'depth') };
    function apply() {
      var d = (p.depth / 100) * (1 + mod.tremolo);
      setT(lfo.frequency, p.rate, ctx, 0.05);
      setT(modg.gain, d * 0.5, ctx, 0.05);
      setT(g.gain, 1 - d * 0.5, ctx, 0.05);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.rotary = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var dry = gain(ctx, 0), wet = gain(ctx, 1);
    var drive = ctx.createWaveShaper(); drive.oversample = '2x';
    var rotor = ctx.createBiquadFilter(); rotor.type = 'bandpass'; rotor.frequency.value = 480; rotor.Q.value = 1.1;
    var horn = ctx.createBiquadFilter(); horn.type = 'highpass'; horn.frequency.value = 1300;
    var trem = gain(ctx, 1);
    var spin = ctx.createOscillator(); spin.type = 'sine'; spin.frequency.value = 6;
    var tremOsc = ctx.createOscillator(); tremOsc.type = 'sine'; tremOsc.frequency.value = 7;
    var modSpin = gain(ctx, 320), modTrem = gain(ctx, 0.45);
    spin.connect(modSpin); modSpin.connect(rotor.frequency);
    tremOsc.connect(modTrem); modTrem.connect(trem.gain);
    spin.start(); tremOsc.start();
    input.connect(dry); dry.connect(output);
    input.connect(drive); drive.connect(rotor); rotor.connect(horn); horn.connect(trem); trem.connect(wet); wet.connect(output);
    var p = { speed: defv(def, 'speed'), drive: defv(def, 'drive'), mix: defv(def, 'mix') };
    function apply() {
      var fast = p.speed === 'fast';
      setT(spin.frequency, fast ? 19 : 6, ctx, 0.08);
      setT(tremOsc.frequency, fast ? 22 : 7, ctx, 0.08);
      drive.curve = makeCurve(p.drive * 1.2, 'overdrive');
      setT(dry.gain, 1 - p.mix / 100, ctx);
      setT(wet.gain, p.mix / 100, ctx);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.vocoder = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var dry = gain(ctx, 0), wet = gain(ctx, 1);
    var bands = [];
    var FORMANTS = [520, 1180, 2600, 3500];
    for (var i = 0; i < 8; i++) {
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = FORMANTS[i % 4] * (1 + Math.floor(i / 4) * 0.9);
      bp.Q.value = 5 - i * 0.4;
      var g = gain(ctx, 0.5);
      bands.push({ bp: bp, g: g });
    }
    input.connect(dry); dry.connect(output);
    var p = { bands: defv(def, 'bands'), mix: defv(def, 'mix') };
    function build() {
      bands.forEach(function (b) { try { b.bp.disconnect(); b.g.disconnect(); } catch (e) {} });
      var n = Math.max(1, Math.min(8, Math.round(p.bands / 4)));
      for (var i = 0; i < n; i++) {
        input.connect(bands[i].bp);
        bands[i].bp.connect(bands[i].g);
        bands[i].g.connect(wet);
      }
      wet.connect(output);
      setT(wet.gain, (p.mix / 100) * (4 / n), ctx);
      setT(dry.gain, 1 - p.mix / 100, ctx);
    }
    build();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; build(); }, reapply: build };
  };

  F.delay = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var dry = gain(ctx, 0.7), wet = gain(ctx, 0.3);
    var dly = ctx.createDelay(3); dly.delayTime.value = defv(def, 'time') / 1000;
    var fb = gain(ctx, defv(def, 'feedback') / 100);
    input.connect(dly); dly.connect(fb); fb.connect(dly);
    dly.connect(wet); wet.connect(output);
    input.connect(dry); dry.connect(output);
    var p = { time: defv(def, 'time'), feedback: defv(def, 'feedback'), mix: defv(def, 'mix') };
    function apply() {
      setT(dly.delayTime, p.time / 1000, ctx, 0.05);
      setT(fb.gain, p.feedback / 100, ctx, 0.05);
      setT(dry.gain, 1 - p.mix / 100, ctx);
      setT(wet.gain, p.mix / 100, ctx);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.reverb = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    var dry = gain(ctx, 0.7), wet = gain(ctx, 0.3);
    var pre = ctx.createDelay(1); pre.delayTime.value = defv(def, 'predelay') / 1000;
    var conv = ctx.createConvolver();
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 100;
    input.connect(dry); dry.connect(output);
    input.connect(pre); pre.connect(conv); conv.connect(hp); hp.connect(wet); wet.connect(output);
    var p = { type: defv(def, 'type'), decay: defv(def, 'decay'), predelay: defv(def, 'predelay'), mix: defv(def, 'mix') };
    function apply() {
      conv.buffer = makeIR(ctx, p.type, p.decay);
      var cfg = IR_CFG[p.type] || IR_CFG.hall;
      setT(hp.frequency, cfg.hp, ctx, 0.05);
      setT(pre.delayTime, p.predelay / 1000, ctx, 0.05);
      setT(dry.gain, 1 - p.mix / 100, ctx);
      setT(wet.gain, p.mix / 100, ctx);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.arpeggiator = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    input.connect(output);
    var p = {
      pattern: defv(def, 'pattern'), tempo: defv(def, 'tempo'), division: defv(def, 'division'),
      octaves: defv(def, 'octaves'), gate: defv(def, 'gate')
    };
    var timer = null, nextTime = 0, idx = 0;
    function stepDur() {
      var div = { '1/4': 4, '1/8': 8, '1/16': 16, '1/32': 32 }[p.division] || 8;
      return 60 / p.tempo * (4 / div);
    }
    function schedule(at) {
      if (!ENGINE) return;
      var notes = ENGINE.heldNotes();
      if (!notes.length) { idx = 0; return; }
      var sorted = notes.slice().sort(function (a, b) { return a.midi - b.midi; });
      var seq = [];
      for (var o = 0; o < p.octaves; o++) {
        for (var i = 0; i < sorted.length; i++) seq.push({ el: sorted[i].el, oct: o });
      }
      var pick;
      if (p.pattern === 'up') pick = seq[idx % seq.length];
      else if (p.pattern === 'down') pick = seq[(seq.length - 1) - (idx % seq.length)];
      else if (p.pattern === 'updown') {
        var n2 = Math.max(1, seq.length * 2 - 2);
        var k = idx % n2;
        pick = seq[k >= seq.length ? (2 * seq.length - 2 - k) : k];
      } else pick = seq[Math.floor(Math.random() * seq.length)];
      idx++;
      if (FX.onArpNote) FX.onArpNote(pick.el, at, stepDur() * (p.gate / 100), pick.oct);
    }
    function tick() {
      var now = ctx.currentTime;
      while (nextTime < now + 0.2) { schedule(nextTime); nextTime += stepDur(); }
    }
    function start() { stop(); nextTime = ctx.currentTime + 0.06; idx = 0; timer = setInterval(tick, 25); }
    function stop() { if (timer) clearInterval(timer); timer = null; }
    return {
      input: input, output: output, params: p,
      set: function (id, v) { p[id] = v; },
      start: start, stop: stop
    };
  };

  F.pitchbend = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    input.connect(output);
    var p = { range: defv(def, 'range') };
    function apply() { if (ENGINE) ENGINE.setBendRange(p.range); }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.modwheel = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    input.connect(output);
    var p = { amount: defv(def, 'amount'), target: defv(def, 'target') };
    function apply() {
      mod[p.target] = p.amount / 100;
      if (ENGINE) ENGINE.setModWheel(p.amount / 100, p.target);
    }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  F.layersplit = function (ctx, def) {
    var input = gain(ctx), output = gain(ctx);
    input.connect(output);
    var p = { mode: defv(def, 'mode'), splitPoint: defv(def, 'splitPoint'), balance: defv(def, 'balance') };
    function apply() { if (ENGINE) ENGINE.setLayerMode(p.mode, p.splitPoint, p.balance / 100); }
    apply();
    return { input: input, output: output, params: p, set: function (id, v) { p[id] = v; apply(); }, reapply: apply };
  };

  /* ---------- rack ---------- */

  function createRack(ctx, bus, master, isLive) {
    var insts = {};
    var api = {};

    ORDER.forEach(function (id) {
      if (!F[id]) return;
      insts[id] = F[id](ctx, DEFS[id], api);
      insts[id].enabled = false;
    });

    function rebuild() {
      try { bus.disconnect(); } catch (e) {}
      ORDER.forEach(function (id) {
        if (!insts[id]) return;
        try { insts[id].output.disconnect(); } catch (e) {}
      });
      var node = bus;
      ORDER.forEach(function (id) {
        var e = insts[id];
        if (!e || !e.enabled) return;
        node.connect(e.input);
        node = e.output;
      });
      node.connect(master);
    }

    api.setEnabled = function (id, on) {
      var e = insts[id];
      if (!e) return;
      e.enabled = !!on;
      STATE.enabled[id] = !!on;
      if (on && e.start) e.start();
      if (!on && e.stop) e.stop();
      rebuild();
    };

    api.setParam = function (id, pid, v) {
      var e = insts[id];
      if (!e) return;
      STATE.params[id][pid] = v;
      if (e.set) e.set(pid, v);
      if (pid === 'amount' && id === 'modwheel') {
        ['vibrato', 'filter', 'tremolo'].forEach(function (t) {
          if (insts[t] && insts[t].reapply) insts[t].reapply();
        });
      }
    };

    api.getEnabled = function (id) { return !!(insts[id] && insts[id].enabled); };
    api.instances = insts;
    api.rebuild = rebuild;

    // applica lo stato globale alla nuova istanza (live o offline)
    ORDER.forEach(function (id) {
      var e = insts[id];
      if (!e) return;
      var st = STATE.params[id] || {};
      Object.keys(st).forEach(function (pid) {
        if (e.set) e.set(pid, st[pid]);
      });
    });
    ORDER.forEach(function (id) {
      var e = insts[id];
      if (!e) return;
      if (!STATE.enabled[id]) return;
      e.enabled = true;
      if (isLive && e.start) e.start();
    });
    rebuild();

    return api;
  }

  return {
    createRack: createRack,
    setEngine: function (e) { ENGINE = e; },
    onArpNote: null,
    state: STATE,
    mod: mod,
    getState: function () {
      return { enabled: STATE.enabled, params: STATE.params };
    },
    applyState: function (st) {
      if (!st) return;
      Object.keys(st.enabled || {}).forEach(function (id) { STATE.enabled[id] = st.enabled[id]; });
      Object.keys(st.params || {}).forEach(function (id) {
        Object.keys(st.params[id]).forEach(function (pid) { STATE.params[id][pid] = st.params[id][pid]; });
      });
    },
    setEngineParams: function (rack) { return rack; }
  };
})();
