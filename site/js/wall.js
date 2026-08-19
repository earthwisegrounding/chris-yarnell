/* ══════════════════════════════════════════════════════════════
   YARNELL — wall.js
   A can of paint. Scatter is gaussian-ish, density falls off with
   speed, and it drips when you linger — which is the only part
   of spray paint anybody actually has to learn.
   ══════════════════════════════════════════════════════════════ */
(function () {
  const surf = document.getElementById('wallSurface');
  const cv = document.getElementById('wallCanvas');
  const prompt = document.getElementById('wallPrompt');
  const clear = document.getElementById('wallClear');
  if (!surf || !cv) return;

  const ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  let painting = false, color = '#FF3B14';
  let lx = 0, ly = 0, lt = 0, dwell = 0;
  const drips = [];
  let raf = null;

  function resize() {
    const prev = (W && H) ? ctx.getImageData(0, 0, cv.width, cv.height) : null;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (prev) ctx.putImageData(prev, 0, 0);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* one puff of paint */
  function spray(x, y, speed) {
    const radius = 17 + Math.min(speed * .5, 12);
    const n = Math.max(10, Math.round(34 - speed * .7));
    for (let i = 0; i < n; i++) {
      /* two uniforms ≈ a soft bell, weighted to the centre */
      const t = Math.random() * Math.PI * 2;
      const d = (Math.random() + Math.random() + Math.random()) / 3 * radius;
      const px = x + Math.cos(t) * d;
      const py = y + Math.sin(t) * d;
      const a = (1 - d / radius) * .3 + .04;
      ctx.fillStyle = rgba(color, a);
      ctx.beginPath();
      ctx.arc(px, py, Math.random() * 1.5 + .35, 0, 6.284);
      ctx.fill();
    }
    /* wet core */
    ctx.fillStyle = rgba(color, .12);
    ctx.beginPath(); ctx.arc(x, y, radius * .42, 0, 6.284); ctx.fill();
  }

  function stroke(x, y) {
    const dx = x - lx, dy = y - ly;
    const dist = Math.hypot(dx, dy);
    const now = performance.now();
    const speed = dist / Math.max(now - lt, 1) * 16;
    lt = now;

    const steps = Math.max(1, Math.ceil(dist / 5));
    for (let i = 1; i <= steps; i++) spray(lx + dx * (i / steps), ly + dy * (i / steps), speed);

    /* lingering makes it run */
    dwell = dist < 2.2 ? dwell + 1 : 0;
    if (dwell > 13 && Math.random() < .3) {
      drips.push({ x: x + (Math.random() - .5) * 9, y: y, v: .35 + Math.random() * .5, len: 0, max: 26 + Math.random() * 66, w: Math.random() * 1.7 + .8, c: color });
      dwell = 0;
      if (!raf) raf = requestAnimationFrame(run);
    }
    lx = x; ly = y;
  }

  function run() {
    let alive = false;
    for (let i = drips.length - 1; i >= 0; i--) {
      const d = drips[i];
      if (d.len < d.max) {
        alive = true;
        ctx.strokeStyle = rgba(d.c, .34);
        ctx.lineWidth = d.w;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(d.x, d.y + d.len); ctx.lineTo(d.x, d.y + d.len + d.v * 2.2); ctx.stroke();
        d.len += d.v * 2.2;
        d.v *= .994;
      } else {
        /* the bead at the end */
        ctx.fillStyle = rgba(d.c, .3);
        ctx.beginPath(); ctx.arc(d.x, d.y + d.len, d.w * 1.5, 0, 6.284); ctx.fill();
        drips.splice(i, 1);
      }
    }
    raf = alive ? requestAnimationFrame(run) : null;
  }

  function pos(ev) {
    const r = cv.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  surf.addEventListener('pointerdown', function (ev) {
    if (ev.target.closest('.wall__cans')) return;
    ev.preventDefault();
    surf.setPointerCapture(ev.pointerId);
    painting = true; dwell = 0;
    const p = pos(ev); lx = p.x; ly = p.y; lt = performance.now();
    spray(p.x, p.y, 0);
    if (prompt) prompt.classList.add('is-gone');
  });

  surf.addEventListener('pointermove', function (ev) {
    if (!painting) return;
    ev.preventDefault();
    const p = pos(ev);
    stroke(p.x, p.y);
  });

  function stop(ev) {
    if (!painting) return;
    painting = false; dwell = 0;
    try { surf.releasePointerCapture(ev.pointerId); } catch (e) { }
  }
  surf.addEventListener('pointerup', stop);
  surf.addEventListener('pointercancel', stop);
  surf.addEventListener('pointerleave', stop);

  /* cans */
  surf.querySelectorAll('.can[data-color]').forEach(function (b) {
    b.addEventListener('click', function () {
      surf.querySelectorAll('.can').forEach(function (o) { o.classList.remove('is-on'); });
      b.classList.add('is-on');
      color = b.dataset.color;
    });
  });

  if (clear) clear.addEventListener('click', function () {
    ctx.clearRect(0, 0, W, H);
    drips.length = 0;
    if (prompt) prompt.classList.remove('is-gone');
  });

  let rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 160); });
  resize();
  setTimeout(resize, 300);
})();
