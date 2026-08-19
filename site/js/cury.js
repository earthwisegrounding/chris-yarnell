/* ══════════════════════════════════════════════════════════════
   YARNELL — cury.js
   Throw a thing. Cury gets the thing. The thing is never seen
   again. This is the documented behaviour of the black dog.
   ══════════════════════════════════════════════════════════════ */
(function () {
  const sec = document.getElementById('cury');
  const cv = document.getElementById('curyCanvas');
  const btn = document.getElementById('throwBtn');
  const out = document.getElementById('lostCount');
  if (!sec || !cv || !btn) return;

  const ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1, raf = null, visible = false;
  const items = [], puffs = [];
  let lost = 0;

  const KINDS = [
    { name: 'FRISBEE', c: '#FF3B14', kind: 'disc' },
    { name: 'TENNIS BALL', c: '#C8E04A', kind: 'ball' },
    { name: 'ROPE TOY', c: '#8B6BFF', kind: 'rope' },
    { name: 'THE GOOD STICK', c: '#9c7a52', kind: 'stick' },
    { name: 'ANOTHER FRISBEE', c: '#3BE0A0', kind: 'disc' },
    { name: 'A DIFFERENT FRISBEE', c: '#D9A441', kind: 'disc' }
  ];

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function throwIt() {
    resize();
    const k = KINDS[lost % KINDS.length];
    const box = cv.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    const sx = b.left + b.width / 2 - box.left;
    const sy = b.top + b.height / 2 - box.top;

    /* aim toward the far side, slightly random */
    const tx = W * (0.08 + Math.random() * 0.24);
    const ty = H * (0.16 + Math.random() * 0.3);

    items.push({
      x: sx, y: sy, t: 0, dur: 78 + Math.random() * 22,
      sx: sx, sy: sy, tx: tx, ty: ty,
      arc: 120 + Math.random() * 90,
      rot: 0, spin: .34 + Math.random() * .16,
      k: k, scale: 1, alpha: 1, state: 'fly'
    });

    lost++;
    out.textContent = lost;
    out.parentElement.classList.remove('is-bump');
    void out.parentElement.offsetWidth;
    out.parentElement.classList.add('is-bump');
    YRNL.strike(lost % 2 ? 'tom2' : 'floor', .55);

    if (!raf) raf = requestAnimationFrame(frame);
  }

  function vanish(it) {
    it.state = 'gone';
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * 2.6 + .4;
      puffs.push({ x: it.x, y: it.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, d: .02 + Math.random() * .02, r: Math.random() * 3 + 1, c: Math.random() < .5 ? '139,107,255' : '255,59,20' });
    }
  }

  function drawItem(it) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(it.rot);
    ctx.scale(it.scale, it.scale);
    ctx.globalAlpha = it.alpha;
    const c = it.k.c;

    if (it.k.kind === 'disc') {
      ctx.beginPath(); ctx.ellipse(0, 0, 17, 5.6, 0, 0, 6.284);
      ctx.fillStyle = c; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -1.4, 10, 3, 0, 0, 6.284);
      ctx.strokeStyle = 'rgba(0,0,0,.34)'; ctx.lineWidth = 1.4; ctx.stroke();
    } else if (it.k.kind === 'ball') {
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, 6.284); ctx.fillStyle = c; ctx.fill();
      ctx.beginPath(); ctx.arc(-3, -3, 9, .6, 2.1); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    } else if (it.k.kind === 'rope') {
      ctx.strokeStyle = c; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = -16; i <= 16; i += 2) ctx.lineTo(i, Math.sin(i * .5) * 3.4);
      ctx.stroke();
    } else {
      ctx.strokeStyle = c; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-17, 3); ctx.lineTo(15, -3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -1.4); ctx.lineTo(13, -8); ctx.stroke();
    }

    /* label trailing the throw */
    if (it.state === 'fly' && it.t < it.dur * .55) {
      ctx.rotate(-it.rot);
      ctx.globalAlpha = it.alpha * .8 * (1 - it.t / (it.dur * .55));
      ctx.font = '700 9px "Space Mono", monospace';
      ctx.fillStyle = c; ctx.textAlign = 'center';
      ctx.fillText(it.k.name, 0, -18);
    }
    ctx.restore();
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);

    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (it.state === 'fly') {
        it.t++;
        const p = it.t / it.dur;
        if (p >= 1) { vanish(it); }
        else {
          it.x = it.sx + (it.tx - it.sx) * p;
          it.y = it.sy + (it.ty - it.sy) * p - Math.sin(p * Math.PI) * it.arc;
          it.rot += it.spin;
        }
      } else {
        it.scale *= .87; it.alpha *= .84; it.rot += it.spin * 1.6;
        if (it.alpha < .02) { items.splice(i, 1); continue; }
      }
      drawItem(it);
    }

    /* the void takes its cut */
    ctx.globalCompositeOperation = 'lighter';
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.x += p.vx; p.y += p.vy; p.vx *= .93; p.vy *= .93; p.vy -= .04;
      p.life -= p.d;
      if (p.life <= 0) { puffs.splice(i, 1); continue; }
      ctx.fillStyle = 'rgba(' + p.c + ',' + (p.life * .7) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, 6.284); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    if (!items.length && !puffs.length) { cancelAnimationFrame(raf); raf = null; ctx.clearRect(0, 0, W, H); return; }
    raf = requestAnimationFrame(frame);
  }

  btn.addEventListener('click', throwIt);

  const io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0 });
  io.observe(sec);

  let rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
  resize();
})();
