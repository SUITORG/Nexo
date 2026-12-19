/* SuitConcentracion · motor de audio Web Audio (sin MP3 externos) */
(function () {
  'use strict';

  function ConcentracionAudio() {
    this.ctx = null;
    this.master = null;
    this.sessionGain = null;
    this.binauralGain = null;
    this.noiseGain = null;
    this.cueGain = null;
    this.nodes = [];
    this.noiseBuffer = null;
    this.running = false;
    this.values = { binaural: 35, cue: 60, noise: 15 };
  }

  ConcentracionAudio.prototype.ensure = function () {
    if (this.ctx) return true;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    this.cueGain = this.ctx.createGain();
    this.cueGain.gain.value = 1;
    this.cueGain.connect(this.master);
    return true;
  };

  ConcentracionAudio.prototype.makeNoiseBuffer = function () {
    if (this.noiseBuffer) return this.noiseBuffer;
    var length = this.ctx.sampleRate * 2;
    var buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    var data = buffer.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < length; i++) {
      var white = Math.random() * 2 - 1;
      // ruido rosa aproximado (filtro de Paul Kellet)
      b0 = 0.99765 * b0 + white * 0.0990460;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
    }
    this.noiseBuffer = buffer;
    return buffer;
  };

  ConcentracionAudio.prototype.start = function (opts) {
    opts = opts || {};
    if (!this.ensure()) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.stop(true);

    var ctx = this.ctx;
    var now = ctx.currentTime;
    var base = Number(opts.base) || 528;
    var beat = Number(opts.beat) || 10;
    var binauralVol = opts.binaural == null ? this.values.binaural : Number(opts.binaural);
    var noiseVol = opts.noise == null ? this.values.noise : Number(opts.noise);
    this.values.binaural = binauralVol;
    this.values.noise = noiseVol;
    if (opts.cue != null) this.values.cue = Number(opts.cue);

    this.sessionGain = ctx.createGain();
    this.sessionGain.gain.value = 0;
    this.sessionGain.connect(this.master);
    this.sessionGain.gain.setValueAtTime(0, now);
    this.sessionGain.gain.linearRampToValueAtTime(1, now + 1.2);

    this.binauralGain = ctx.createGain();
    this.binauralGain.gain.value = 0;
    this.binauralGain.connect(this.sessionGain);
    this.binauralGain.gain.setValueAtTime(0, now);
    this.binauralGain.gain.linearRampToValueAtTime((binauralVol / 100) * 0.22, now + 1.2);

    var left = ctx.createOscillator();
    var right = ctx.createOscillator();
    left.type = 'sine';
    right.type = 'sine';
    left.frequency.value = base - beat / 2;
    right.frequency.value = base + beat / 2;

    var gl = ctx.createGain();
    var gr = ctx.createGain();
    gl.gain.value = 0.5;
    gr.gain.value = 0.5;
    var pl = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    var pr = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pl) pl.pan.value = -1;
    if (pr) pr.pan.value = 1;

    if (pl && pr) {
      left.connect(gl); gl.connect(pl); pl.connect(this.binauralGain);
      right.connect(gr); gr.connect(pr); pr.connect(this.binauralGain);
    } else {
      left.connect(gl); gl.connect(this.binauralGain);
      right.connect(gr); gr.connect(this.binauralGain);
    }
    left.start();
    right.start();
    this.nodes.push(left, right);

    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.value = 0;
    this.noiseGain.connect(this.sessionGain);
    this.noiseGain.gain.setValueAtTime(0, now);
    this.noiseGain.gain.linearRampToValueAtTime((noiseVol / 100) * 0.15, now + 1.2);
    var source = ctx.createBufferSource();
    source.buffer = this.makeNoiseBuffer();
    source.loop = true;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 850;
    source.connect(filter);
    filter.connect(this.noiseGain);
    source.start();
    this.nodes.push(source);

    this.running = true;
    return true;
  };

  ConcentracionAudio.prototype.stop = function (immediate) {
    if (!this.ctx) return;
    var ctx = this.ctx;
    var now = ctx.currentTime;
    var oldGain = this.sessionGain;
    var oldNodes = this.nodes;
    this.running = false;
    this.sessionGain = null;
    this.binauralGain = null;
    this.noiseGain = null;
    this.nodes = [];
    if (oldGain) {
      try {
        oldGain.gain.cancelScheduledValues(now);
        oldGain.gain.setValueAtTime(oldGain.gain.value, now);
        oldGain.gain.linearRampToValueAtTime(0, now + (immediate ? 0.05 : 0.35));
      } catch (e) {}
      setTimeout(function () {
        try { oldGain.disconnect(); } catch (e) {}
      }, immediate ? 80 : 420);
    }
    oldNodes.forEach(function (n) {
      try { if (n.stop) n.stop(now + (immediate ? 0.05 : 0.4)); } catch (e) {}
      setTimeout(function () { try { n.disconnect(); } catch (e) {} }, 500);
    });
  };

  ConcentracionAudio.prototype.setBinauralVolume = function (v) {
    this.values.binaural = Number(v);
    if (this.binauralGain && this.ctx) {
      this.binauralGain.gain.setTargetAtTime((this.values.binaural / 100) * 0.22, this.ctx.currentTime, 0.08);
    }
  };

  ConcentracionAudio.prototype.setNoiseVolume = function (v) {
    this.values.noise = Number(v);
    if (this.noiseGain && this.ctx) {
      this.noiseGain.gain.setTargetAtTime((this.values.noise / 100) * 0.15, this.ctx.currentTime, 0.08);
    }
  };

  ConcentracionAudio.prototype.setCueVolume = function (v) {
    this.values.cue = Number(v);
  };

  ConcentracionAudio.prototype.cue = function () {
    if (!this.ensure() || this.values.cue <= 0) return;
    var ctx = this.ctx;
    var now = ctx.currentTime;
    var level = (this.values.cue / 100) * 0.16;
    [528, 792].forEach(function (freq, i) {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(i === 0 ? level : level * 0.45, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  };

  window.ConcentracionAudio = ConcentracionAudio;
})();
