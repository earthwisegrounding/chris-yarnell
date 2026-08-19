/* ══════════════════════════════════════════════════════════════
   YARNELL — wall.js
   A can of paint. Scatter is gaussian-ish, density falls off with
   speed, and it drips when you linger — which is the only part
   of spray paint anybody actually has to learn.
   ══════════════════════════════════════════════════════════════ */
(function () {
  const surf = document.getElementById('wallSurface');
  const cv = document.getElementById('wallCanvas');
  const ghostCv = document.getElementById('wallGhosts');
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

  /* ── faded tags already on the wall, so nobody starts on a blank page ── */
  function drawGhosts() {
    if (!ghostCv) return;
    const g = ghostCv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = ghostCv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    ghostCv.width = Math.round(r.width * dpr);
    ghostCv.height = Math.round(r.height * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, r.width, r.height);

    /* marks in all four quadrants so the wall reads as already-used at any
       scroll position; x is a CENTRE, so nothing runs off the right edge */
    const tags = [
      { t: 'STONE CROW', x: .22, y: .22, s: .085, rot: -.05, c: 'rgba(239,231,214,.11)' },
      { t: 'YRNL', x: .70, y: .70, s: .155, rot: .04, c: 'rgba(255,59,20,.10)' },
      { t: '696', x: .84, y: .24, s: .10, rot: -.09, c: 'rgba(139,107,255,.10)' },
      { t: 'CY', x: .12, y: .74, s: .13, rot: .07, c: 'rgba(239,231,214,.075)' },
      { t: 'KEEP TIME', x: .44, y: .88, s: .055, rot: -.02, c: 'rgba(217,164,65,.09)' },
      { t: '4/4', x: .50, y: .44, s: .07, rot: .1, c: 'rgba(239,231,214,.06)' },
      { t: 'NO ENCORES', x: .30, y: .52, s: .045, rot: -.03, c: 'rgba(255,59,20,.07)' }
    ];
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    tags.forEach(function (tag) {
      g.save();
      g.translate(r.width * tag.x, r.height * tag.y);
      g.rotate(tag.rot);
      g.font = '900 ' + Math.round(r.height * tag.s) + 'px "Big Shoulders Display", Impact, sans-serif';
      g.fillStyle = tag.c;
      g.fillText(tag.t, 0, 0);
      /* a little overspray around the letters */
      g.globalAlpha = .5;
      g.fillText(tag.t, 1.5, 1.5);
      g.restore();
    });
  }

  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* one puff of paint */
  function spray(x, y, speed) {
    const radius = 17 + Math.min(speed * .4, 10);
    const n = Math.max(20, Math.round(36 - speed * .5));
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
    ev.preventDefault();
    surf.setPointerCapture(ev.pointerId);
    painting = true; dwell = 0;
    const p = pos(ev); lx = p.x; ly = p.y; lt = performance.now();
    spray(p.x, p.y, 0);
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

  /* cans (they live above the surface now, not inside it) */
  const cans = document.querySelectorAll('.wall__cans .can');
  cans.forEach(function (b) {
    if (!b.dataset.color) return;
    b.addEventListener('click', function () {
      cans.forEach(function (o) { o.classList.remove('is-on'); });
      b.classList.add('is-on');
      color = b.dataset.color;
    });
  });

  if (clear) clear.addEventListener('click', function () {
    ctx.clearRect(0, 0, W, H);
    drips.length = 0;
  });

  function layout() { resize(); drawGhosts(); }
  let rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 160); });
  layout();
  setTimeout(layout, 400);   // after the display webfont lands
  window.addEventListener('load', layout);
})();
