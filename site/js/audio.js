/* ══════════════════════════════════════════════════════════════
   YARNELL — audio.js
   Synthesised drum voices, a shared event bus, a visual clock,
   and a look-ahead scheduler for The Rite.
   No audio files. Every sound here is built from oscillators
   and noise at runtime, which is the only honest way to do it.
   ══════════════════════════════════════════════════════════════ */
window.YRNL = window.YRNL || {};

/* ─── event bus ──────────────────────────────────────────────── */
YRNL.bus = (function () {
  const map = {};
  return {
    on(evt, fn) { (map[evt] || (map[evt] = [])).push(fn); },
    emit(evt, data) { const l = map[evt]; if (l) for (let i = 0; i < l.length; i++) l[i](data); }
  };
})();

YRNL.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ─── audio engine ───────────────────────────────────────────── */
YRNL.audio = (function () {
  let ctx = null, master = null, noiseBuf = null, on = false;

  function build() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 22;
    comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18;

    master = ctx.createGain();
    master.gain.value = 0;                 // faded up on enable
    master.connect(comp).connect(ctx.destination);

    // one shared noise buffer
    const n = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;

    return ctx;
  }

  function noise(t, dur, hz, q, gain, type) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type || 'highpass';
    f.frequency.value = hz; f.Q.value = q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t); src.stop(t + dur + .02);
  }

  function tone(t, f0, f1, dur, gain, type) {
    const o = ctx.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur * .85);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + .02);
  }

  const VOICES = {
    kick(t, v) { tone(t, 148, 44, .42, .92 * v); noise(t, .022, 1400, 1, .3 * v); },
    snare(t, v) { tone(t, 196, 120, .12, .34 * v, 'triangle'); noise(t, .19, 1750, .85, .58 * v, 'bandpass'); noise(t, .06, 5200, 1, .22 * v); },
    hihat(t, v) { noise(t, .045, 8200, 1.4, .3 * v); },
    tom1(t, v) { tone(t, 250, 108, .34, .7 * v); },
    tom2(t, v) { tone(t, 196, 84, .38, .72 * v); },
    floor(t, v) { tone(t, 132, 58, .5, .8 * v); },
    crash(t, v) { noise(t, 1.5, 4200, .55, .34 * v); noise(t, .9, 9000, 1, .18 * v); },
    ride(t, v) { noise(t, .7, 8600, 1.2, .16 * v); tone(t, 880, 860, .5, .07 * v, 'square'); }
  };

  return {
    get on() { return on; },
    get ctx() { return ctx; },

    /* must be called from a user gesture */
    enable() {
      if (!build()) return false;
      if (ctx.state === 'suspended') ctx.resume();
      on = true;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(.85, ctx.currentTime, .12);
      return true;
    },
    disable() {
      on = false;
      if (master) master.gain.setTargetAtTime(0, ctx.currentTime, .08);
    },
    /* schedule a voice. time omitted = now */
    play(name, time, vel) {
      if (!on || !ctx || !VOICES[name]) return;
      VOICES[name](time != null ? time : ctx.currentTime + .001, vel == null ? 1 : vel);
    }
  };
})();

/* ─── strike(): the single entry point for "a drum was hit" ──── */
YRNL.strike = function (pad, vel) {
  YRNL.audio.play(pad, null, vel);
  YRNL.bus.emit('hit', { pad: pad, vel: vel == null ? 1 : vel });
};

/* ─── visual clock — free-running 16th-note counter ──────────── */
YRNL.clock = (function () {
  let bpm = 96, start = performance.now(), last = -1, raf = null;

  function loop(now) {
    const stepMs = 15000 / bpm;                       // 16th note
    const s = Math.floor((now - start) / stepMs);
    if (s !== last) { last = s; YRNL.bus.emit('tick', { step: s % 16, abs: s, beat: (s % 16) >> 2 }); }
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    get bpm() { return bpm; },
    setBpm(v) { bpm = v; this.reset(); },
    reset() { start = performance.now(); last = -1; }
  };
})();

/* ─── The Rite — look-ahead groove scheduler ─────────────────── */
YRNL.rite = (function () {
  const P = {
    hihat: [0, 2, 4, 6, 8, 10, 12, 14],
    kick: [0, 3, 8, 10, 11],
    snare: [4, 12],
    ride: [],
    floor: []
  };
  const FILL = { snare: [12], tom1: [13], tom2: [14], floor: [15], hihat: [0, 2, 4, 6, 8, 10] };

  let playing = false, timer = null, raf = null;
  let step = 0, bar = 0, nextTime = 0;
  const queue = [];                     // {t, pad, vel} pending visuals
  const LOOKAHEAD = 25, AHEAD = .12;

  function padsFor(s) {
    const out = [];
    const set = (bar % 4 === 3) ? FILL : P;
    for (const pad in set) if (set[pad].indexOf(s) > -1) out.push(pad);
    if (s === 0 && bar % 4 === 0) out.push('crash');
    return out;
  }

  function vel(pad, s) {
    if (pad === 'hihat') return s % 4 === 0 ? .85 : .45;
    if (pad === 'kick') return s === 0 ? 1 : .82;
    return .9;
  }

  function schedule(s, t) {
    const pads = padsFor(s);
    for (let i = 0; i < pads.length; i++) {
      const v = vel(pads[i], s);
      YRNL.audio.play(pads[i], t, v);
      queue.push({ t: t, pad: pads[i], vel: v });
    }
  }

  function tickAudio() {
    const ctx = YRNL.audio.ctx;
    while (nextTime < ctx.currentTime + AHEAD) {
      schedule(step, nextTime);
      nextTime += 15 / YRNL.clock.bpm;                 // seconds per 16th
      if (++step > 15) { step = 0; bar++; }
    }
    timer = setTimeout(tickAudio, LOOKAHEAD);
  }

  /* drain scheduled visuals in sync with the audio clock */
  function drain() {
    const ctx = YRNL.audio.ctx;
    if (ctx) {
      const now = ctx.currentTime;
      while (queue.length && queue[0].t <= now) {
        const e = queue.shift();
        YRNL.bus.emit('hit', { pad: e.pad, vel: e.vel });
      }
    }
    raf = requestAnimationFrame(drain);
  }

  /* silent fallback: drive visuals from the wall clock */
  let silentLast = -1;
  function silentTick(d) {
    if (!playing || YRNL.audio.on) return;
    if (d.abs === silentLast) return;
    silentLast = d.abs;
    if (d.step === 0) bar++;
    const pads = padsFor(d.step);
    for (let i = 0; i < pads.length; i++) YRNL.bus.emit('hit', { pad: pads[i], vel: vel(pads[i], d.step) });
  }
  YRNL.bus.on('tick', silentTick);

  return {
    get playing() { return playing; },
    start() {
      if (playing) return;
      playing = true; step = 0; bar = 0; queue.length = 0;
      YRNL.clock.reset();
      if (YRNL.audio.on && YRNL.audio.ctx) {
        nextTime = YRNL.audio.ctx.currentTime + .06;
        tickAudio();
        raf = requestAnimationFrame(drain);
      }
      YRNL.bus.emit('rite', true);
    },
    stop() {
      playing = false;
      clearTimeout(timer); cancelAnimationFrame(raf);
      queue.length = 0;
      YRNL.bus.emit('rite', false);
    },
    toggle() { this.playing ? this.stop() : this.start(); },
    /* if audio comes online mid-groove, hand over to the audio clock */
    handover() {
      if (!playing || !YRNL.audio.ctx) return;
      clearTimeout(timer); cancelAnimationFrame(raf);
      step = 0; bar = 0; queue.length = 0;
      YRNL.clock.reset();
      nextTime = YRNL.audio.ctx.currentTime + .06;
      tickAudio();
      raf = requestAnimationFrame(drain);
    }
  };
})();
