/* ══════════════════════════════════════════════════════════════
   YARNELL — hero.js
   The ash field: drifting embers, a breathing spectral core, and
   hand-drawn shockwave rings thrown off on every strike.
   Rings are deliberately imperfect circles — a perfect circle
   looks like software; this should look like something struck.
   ══════════════════════════════════════════════════════════════ */
(function () {
  const cv = document.getElementById('heroCanvas');
  if (!cv) return;
  const ctx = cv.getContext('2d', { alpha: true });

  let W = 0, H = 0, DPR = 1, cx = 0, cy = 0;
  let visible = true, raf = null, t = 0;

  const rings = [];
  const embers = [];
  const sparks = [];

  const COL = { ember: [255, 59, 20], gold: [217, 164, 65], spirit: [139, 107, 255], bone: [239, 231, 214] };

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cx = W / 2; cy = H * 0.42;
    seedEmbers();
  }

  function seedEmbers() {
    embers.length = 0;
    const n = Math.round(Math.min(150, (W * H) / 11000));
    for (let i = 0; i < n; i++) {
      embers.push({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.random() * 1.5 + .35,
        vy: -(Math.random() * .22 + .05),
        vx: (Math.random() - .5) * .16,
        a: Math.random() * .45 + .12,
        p: Math.random() * Math.PI * 2,
        c: Math.random() < .74 ? COL.ember : (Math.random() < .5 ? COL.gold : COL.spirit)
      });
    }
  }

  /* an imperfect ring */
  function ring(r, alpha, col, seed, lw, squash) {
    const N = 54;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const j = 1 + .038 * Math.sin(a * 3 + seed) + .024 * Math.sin(a * 7 - seed * 1.7) + .015 * Math.sin(a * 13 + seed * .6);
      const x = cx + Math.cos(a) * r * j;
      const y = cy + Math.sin(a) * r * j * squash;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + alpha + ')';
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  function burst(n, power, col) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (Math.random() * .8 + .35) * power;
      sparks.push({
        x: cx + Math.cos(a) * 26, y: cy + Math.sin(a) * 20,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s * .82 - .3,
        life: 1, decay: Math.random() * .018 + .009,
        r: Math.random() * 1.7 + .5, c: col
      });
    }
  }

  const WEIGHT = {
    kick: { r: 1.0, lw: 2.4, col: COL.ember, burst: 14 },
    crash: { r: 1.35, lw: 1.5, col: COL.gold, burst: 22 },
    snare: { r: .74, lw: 1.7, col: COL.bone, burst: 8 },
    floor: { r: .86, lw: 2.0, col: COL.ember, burst: 10 },
    tom1: { r: .6, lw: 1.4, col: COL.spirit, burst: 6 },
    tom2: { r: .66, lw: 1.4, col: COL.spirit, burst: 6 },
    ride: { r: 1.1, lw: 1.0, col: COL.gold, burst: 5 },
    hihat: { r: .36, lw: .9, col: COL.bone, burst: 0 }
  };

  YRNL.bus.on('hit', function (e) {
    if (!visible || YRNL.reduced) return;
    const w = WEIGHT[e.pad] || WEIGHT.snare;
    const v = e.vel == null ? 1 : e.vel;
    rings.push({
      r: 18, max: Math.max(W, H) * .62 * w.r,
      grow: (5.2 + w.r * 3.4) * (.6 + v * .5),
      a: .55 * v, lw: w.lw, col: w.col,
      seed: Math.random() * 10, squash: .9 + Math.random() * .1
    });
    if (rings.length > 26) rings.shift();
    if (w.burst) burst(Math.round(w.burst * v), 1.8 + w.r, w.col);
    if (sparks.length > 300) sparks.splice(0, sparks.length - 300);
  });

  /* ambient heartbeat when nothing else is playing */
  YRNL.bus.on('tick', function (d) {
    if (YRNL.rite.playing || !visible || YRNL.reduced) return;
    if (d.step === 0 || d.step === 8) {
      rings.push({
        r: 14, max: Math.max(W, H) * .5, grow: 3.4, a: .3,
        lw: 1.4, col: COL.ember, seed: Math.random() * 10, squash: .94
      });
    }
  });

  function frame() {
    t += .016;
    ctx.clearRect(0, 0, W, H);

    /* spectral core */
    const pulse = 1 + Math.sin(t * 1.5) * .06;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(W, H) * .55 * pulse);
    g.addColorStop(0, 'rgba(255,59,20,.13)');
    g.addColorStop(.34, 'rgba(139,107,255,.07)');
    g.addColorStop(1, 'rgba(8,8,10,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    /* slow sigil ring */
    ctx.save();
    ctx.globalAlpha = .1;
    ring(Math.min(W, H) * .3, 1, COL.bone, t * .2, 1, .95);
    ctx.setLineDash([2, 14]);
    ring(Math.min(W, H) * .38, .8, COL.gold, -t * .13, 1, .95);
    ctx.setLineDash([]);
    ctx.restore();

    /* shockwaves */
    ctx.globalCompositeOperation = 'lighter';
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.r += r.grow; r.grow *= .987;
      const k = 1 - r.r / r.max;
      if (k <= 0) { rings.splice(i, 1); continue; }
      ring(r.r, r.a * k * k, r.col, r.seed, r.lw * (.4 + k * .6), r.squash);
    }

    /* embers */
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.x += e.vx + Math.sin(t * .7 + e.p) * .12;
      e.y += e.vy;
      if (e.y < -8) { e.y = H + 6; e.x = Math.random() * W; }
      if (e.x < -8) e.x = W + 6; else if (e.x > W + 8) e.x = -6;
      const fl = e.a * (.62 + .38 * Math.sin(t * 2.4 + e.p));
      ctx.fillStyle = 'rgba(' + e.c[0] + ',' + e.c[1] + ',' + e.c[2] + ',' + fl + ')';
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.284); ctx.fill();
    }

    /* sparks */
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += .028; s.vx *= .985; s.vy *= .985;
      s.life -= s.decay;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.fillStyle = 'rgba(' + s.c[0] + ',' + s.c[1] + ',' + s.c[2] + ',' + (s.life * .8) + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * s.life, 0, 6.284); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    raf = requestAnimationFrame(frame);
  }

  /* only burn cycles while the hero is on screen */
  const io = new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(frame);
    else if (!visible && raf) { cancelAnimationFrame(raf); raf = null; }
  }, { threshold: 0 });
  io.observe(cv);

  let rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 140); });

  resize();
  if (YRNL.reduced) { frame(); cancelAnimationFrame(raf); raf = null; }
  else raf = requestAnimationFrame(frame);
})();
