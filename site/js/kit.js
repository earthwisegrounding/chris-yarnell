/* ══════════════════════════════════════════════════════════════
   YARNELL — kit.js
   A playable kit. Pointer, keyboard and touch all land on the
   same strike(); the visuals key off the shared bus so The Rite
   lights the same lamps a human hand does.
   ══════════════════════════════════════════════════════════════ */
(function () {
  const svg = document.getElementById('kitSvg');
  const cv = document.getElementById('kitCanvas');
  if (!svg || !cv) return;

  const ctx = cv.getContext('2d');
  const pads = {};
  let W = 0, H = 0, DPR = 1, visible = false, raf = null;
  const waves = [];
  const bits = [];

  const COL = {
    kick: [255, 59, 20], snare: [239, 231, 214], hihat: [217, 164, 65],
    tom1: [139, 107, 255], tom2: [139, 107, 255], floor: [255, 59, 20],
    crash: [217, 164, 65], ride: [217, 164, 65]
  };

  /* ─── geometry ─────────────────────────────────────────────── */
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    measure();
  }

  /* Two layouts share one pad set: the SVG kit on pointer-sized screens
     and the touch grid on small ones. Only one is ever laid out, so we
     measure whichever currently has a box. */
  function measure() {
    const box = cv.getBoundingClientRect();
    for (const name in pads) {
      const p = pads[name];
      for (let i = 0; i < p.els.length; i++) {
        const b = p.els[i].getBoundingClientRect();
        if (!b.width && !b.height) continue;          // display:none layout
        p.x = b.left + b.width / 2 - box.left;
        p.y = b.top + b.height / 2 - box.top;
        p.w = b.width;
        break;
      }
    }
  }

  document.querySelectorAll('[data-pad]').forEach(function (el) {
    const n = el.dataset.pad;
    (pads[n] || (pads[n] = { els: [], x: 0, y: 0, w: 60 })).els.push(el);
  });

  /* ─── striking ─────────────────────────────────────────────── */
  function hit(name, vel) {
    if (!pads[name]) return;
    YRNL.strike(name, vel == null ? 1 : vel);
  }

  YRNL.bus.on('hit', function (e) {
    const p = pads[e.pad];
    if (!p) return;
    p.els.forEach(function (el) {
      el.classList.remove('is-hit');
      void el.offsetWidth;                    // restart the flash
      el.classList.add('is-hit');
    });
    clearTimeout(p.tid);
    p.tid = setTimeout(function () {
      p.els.forEach(function (el) { el.classList.remove('is-hit'); });
    }, 190);

    if (!visible || YRNL.reduced) return;
    const c = COL[e.pad] || COL.snare;
    const v = e.vel == null ? 1 : e.vel;
    /* keep the bloom close to the drum — wide thin rings read as a stray
       debug overlay rather than resonance */
    waves.push({ x: p.x, y: p.y, r: p.w * .34, max: p.w * (.7 + v * .55), a: .85 * v, c: c, lw: 2.6 });
    if (waves.length > 40) waves.shift();

    const n = Math.round(10 * v);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * 3.4 + .7;
      bits.push({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.1, life: 1, d: Math.random() * .026 + .012, r: Math.random() * 2 + .7, c: c });
    }
    if (bits.length > 260) bits.splice(0, bits.length - 260);
  });

  /* pointer */
  svg.addEventListener('pointerdown', function (ev) {
    const g = ev.target.closest('.pad');
    if (!g) return;
    ev.preventDefault();
    hit(g.dataset.pad, .8 + Math.random() * .2);
  });

  /* touch grid */
  const grid = document.getElementById('padGrid');
  if (grid) {
    grid.addEventListener('pointerdown', function (ev) {
      const b = ev.target.closest('.gpad');
      if (!b) return;
      ev.preventDefault();
      hit(b.dataset.pad, .85 + Math.random() * .15);
    });
    /* keyboard activation of a focused pad (pointerdown never fires) */
    grid.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      const b = ev.target.closest('.gpad');
      if (!b) return;
      ev.preventDefault();
      hit(b.dataset.pad, 1);
    });
  }

  /* drag across the kit to play it like a stick */
  let dragging = false, lastPad = null;
  svg.addEventListener('pointerdown', function () { dragging = true; });
  window.addEventListener('pointerup', function () { dragging = false; lastPad = null; });
  svg.addEventListener('pointermove', function (ev) {
    if (!dragging) return;
    const g = ev.target.closest('.pad');
    if (!g || g.dataset.pad === lastPad) return;
    lastPad = g.dataset.pad;
    hit(lastPad, .6);
  });

  /* keyboard */
  const KEYS = { q: 'crash', a: 'hihat', s: 'snare', f: 'tom1', j: 'tom2', k: 'floor', p: 'ride', ' ': 'kick' };
  const down = {};
  window.addEventListener('keydown', function (ev) {
    const tag = (ev.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    /* a focused pad handles its own Enter/Space — don't double-strike */
    if (ev.target.closest && ev.target.closest('.gpad,.pad')) return;
    const pad = KEYS[ev.key.toLowerCase()];
    if (!pad) return;
    ev.preventDefault();
    if (down[pad]) return;
    down[pad] = 1;
    hit(pad, 1);
  });
  window.addEventListener('keyup', function (ev) {
    const pad = KEYS[ev.key.toLowerCase()];
    if (pad) down[pad] = 0;
  });

  /* focus + enter/space on a pad */
  svg.querySelectorAll('.pad').forEach(function (el) {
    el.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); hit(el.dataset.pad, 1); }
    });
  });

  /* ─── ripples ──────────────────────────────────────────────── */
  function frame() {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.r += (w.max - w.r) * .16;
      w.a *= .88;
      if (w.a < .02) { waves.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.ellipse(w.x, w.y, w.r, w.r * .42, 0, 0, 6.284);
      ctx.strokeStyle = 'rgba(' + w.c[0] + ',' + w.c[1] + ',' + w.c[2] + ',' + w.a + ')';
      ctx.lineWidth = w.lw * Math.max(w.a, .15);
      ctx.stroke();
    }

    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.x += b.vx; b.y += b.vy; b.vy += .13; b.vx *= .98;
      b.life -= b.d;
      if (b.life <= 0) { bits.splice(i, 1); continue; }
      ctx.fillStyle = 'rgba(' + b.c[0] + ',' + b.c[1] + ',' + b.c[2] + ',' + (b.life * .85) + ')';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * b.life, 0, 6.284); ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
    raf = requestAnimationFrame(frame);
  }

  const io = new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible) { measure(); if (!raf) raf = requestAnimationFrame(frame); }
    else if (raf) { cancelAnimationFrame(raf); raf = null; ctx.clearRect(0, 0, W, H); }
  }, { threshold: 0 });
  io.observe(document.getElementById('kit'));

  let rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 140); });
  window.addEventListener('load', resize);
  resize();
  setTimeout(resize, 400);      // after webfonts settle the SVG box
})();
