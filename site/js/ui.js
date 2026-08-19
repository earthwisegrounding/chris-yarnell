/* ══════════════════════════════════════════════════════════════
   YARNELL — ui.js
   Intro, reveals, spine, transport controls, counters, the nose.
   ══════════════════════════════════════════════════════════════ */
(function () {

  /* ─── invocation ───────────────────────────────────────────── */
  const inv = document.getElementById('invocation');
  if (inv) {
    const done = function () { inv.classList.add('is-done'); };
    setTimeout(done, YRNL.reduced ? 60 : 1500);
    inv.addEventListener('click', done);
  }

  /* ─── reveal on scroll ─────────────────────────────────────── */
  const revealIO = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal]').forEach(function (el) { revealIO.observe(el); });

  /* stagger the thesis words */
  document.querySelectorAll('.thesis__big span').forEach(function (s, i) {
    s.style.transitionDelay = (0.05 + i * 0.045) + 's';
  });

  /* ─── spine current-section ────────────────────────────────── */
  const links = [].slice.call(document.querySelectorAll('.spine__i'));
  const targets = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  const spineIO = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      const i = targets.indexOf(e.target);
      links.forEach(function (l, j) { l.classList.toggle('is-here', j === i); });
    });
  }, { threshold: 0, rootMargin: '-45% 0px -45% 0px' });
  targets.forEach(function (t) { if (t) spineIO.observe(t); });

  /* ─── sound toggle ─────────────────────────────────────────── */
  const sndBtn = document.getElementById('soundToggle');
  const sndState = document.getElementById('soundState');
  function setSound(on) {
    sndBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (sndState) sndState.textContent = on ? 'ON' : 'OFF';
  }
  if (sndBtn) {
    sndBtn.addEventListener('click', function () {
      if (YRNL.audio.on) {
        YRNL.audio.disable();
        setSound(false);
      } else {
        if (!YRNL.audio.enable()) return;
        setSound(true);
        YRNL.strike('crash', .55);
        if (YRNL.rite.playing) YRNL.rite.handover();
      }
    });
  }

  /* ─── the rite ─────────────────────────────────────────────── */
  const rite = document.getElementById('ritePlay');
  const riteLabel = document.getElementById('riteLabel');
  if (rite) {
    rite.addEventListener('click', function () {
      /* first press also wakes the audio — it is a user gesture */
      if (!YRNL.audio.on && !YRNL.rite.playing) {
        if (YRNL.audio.enable() && sndBtn) setSound(true);
      }
      YRNL.rite.toggle();
    });
  }
  YRNL.bus.on('rite', function (playing) {
    if (!rite) return;
    rite.setAttribute('aria-pressed', playing ? 'true' : 'false');
    rite.querySelector('.btn__glyph').textContent = playing ? '■' : '▶';
    if (riteLabel) riteLabel.textContent = playing ? 'STOP THE RITE' : 'PLAY THE RITE';
  });

  /* ─── tempo ────────────────────────────────────────────────── */
  const tempo = document.getElementById('tempo');
  const tOut = document.getElementById('tempoOut');
  const bpmRead = document.getElementById('bpmRead');
  if (tempo) {
    tempo.addEventListener('input', function () {
      const v = +tempo.value;
      if (tOut) tOut.value = v;
      if (bpmRead) bpmRead.innerHTML = v + '&nbsp;BPM';
      const was = YRNL.rite.playing;
      YRNL.clock.setBpm(v);
      if (was && YRNL.audio.on) YRNL.rite.handover();
    });
  }

  /* ─── hero beat lamps ──────────────────────────────────────── */
  const lamps = [].slice.call(document.querySelectorAll('#beatRead i'));
  YRNL.bus.on('tick', function (d) {
    if (!lamps.length) return;
    const b = d.beat;
    lamps.forEach(function (l, i) { l.classList.toggle('is-on', i === b); });
  });

  /* ─── ledger count-up ──────────────────────────────────────── */
  const statIO = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      statIO.unobserve(e.target);
      const el = e.target;
      const to = +el.dataset.count;
      if (YRNL.reduced || to === 0) { el.textContent = to.toLocaleString(); return; }
      const t0 = performance.now(), dur = 1500;
      (function step(now) {
        const p = Math.min((now - t0) / dur, 1);
        const e2 = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * e2).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: .5 });
  document.querySelectorAll('.stat [data-count]').forEach(function (el) { statIO.observe(el); });

  /* ─── the nose ─────────────────────────────────────────────── */
  const nose = document.getElementById('noseEgg');
  /* only offer it once the Reliquary has introduced the running gag */
  const relq = document.getElementById('reliquary');
  if (nose && relq) {
    const noseIO = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      document.body.classList.add('nose-found');
      noseIO.disconnect();
    }, { threshold: .1 });
    noseIO.observe(relq);
  }
  if (nose) {
    nose.addEventListener('click', function () {
      const on = document.body.classList.toggle('nose-on');
      nose.setAttribute('title', on ? 'Enough' : '?');
      YRNL.strike(on ? 'tom1' : 'hihat', .6);
    });
  }

  /* ─── hero plate parallax (pointer only, cheap) ────────────── */
  const plate = document.querySelector('[data-tilt]');
  /* the intro animation has fill:forwards and outranks inline styles —
     retire it once it has played so the tilt can take the transform */
  if (plate) {
    plate.addEventListener('animationend', function (e) {
      if (e.animationName !== 'plateIn') return;
      plate.style.animation = 'none';
      plate.style.opacity = '1';
    });
  }
  if (plate && !YRNL.reduced && window.matchMedia('(hover:hover)').matches) {
    let px = 0, py = 0, tx = 0, ty = 0, tRaf = null;
    window.addEventListener('pointermove', function (ev) {
      tx = (ev.clientX / window.innerWidth - .5) * 16;
      ty = (ev.clientY / window.innerHeight - .5) * 12;
      if (!tRaf) tRaf = requestAnimationFrame(tilt);
    }, { passive: true });
    function tilt() {
      px += (tx - px) * .07; py += (ty - py) * .07;
      plate.style.transform = 'translate3d(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px,0)';
      tRaf = (Math.abs(tx - px) > .1 || Math.abs(ty - py) > .1) ? requestAnimationFrame(tilt) : null;
    }
  }

  /* ─── the kit plays one silent bar of itself on arrival ──────
     A still kit looks like a diagram. One bar of lamps tells you it's an
     instrument before you've read the label. Visual only, once, and never
     if the visitor has already turned sound on or started The Rite. */
  (function () {
    const kit = document.getElementById('kit');
    if (!kit || YRNL.reduced) return;
    const DEMO = {
      0: ['kick', 'hihat', 'crash'], 2: ['hihat'], 3: ['kick'], 4: ['snare', 'hihat'],
      6: ['hihat'], 8: ['kick', 'hihat'], 10: ['kick', 'hihat'], 11: ['kick'],
      12: ['snare', 'hihat'], 14: ['hihat'], 16: ['kick', 'hihat'], 18: ['hihat'],
      20: ['snare', 'hihat'], 22: ['hihat'], 24: ['tom1'], 25: ['tom2'], 26: ['floor']
    };
    const io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      if (YRNL.audio.on || YRNL.rite.playing) return;
      const stepMs = 15000 / YRNL.clock.bpm;
      Object.keys(DEMO).forEach(function (s) {
        setTimeout(function () {
          if (YRNL.audio.on || YRNL.rite.playing) return;   // visitor took over
          DEMO[s].forEach(function (pad) {
            YRNL.bus.emit('hit', { pad: pad, vel: pad === 'hihat' ? .5 : .85 });
          });
        }, 420 + s * stepMs);
      });
    }, { threshold: .35 });
    io.observe(kit);
  })();

  /* ─── bar-line grid: ticks at 16ths, accents on the downbeat ─ */
  (function () {
    const cv = document.getElementById('barlineCanvas');
    if (!cv) return;
    const c = cv.getContext('2d');
    let W = 0, H = 0, raf = null, vis = false, step = 0;

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      if (!W || !H) return;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    YRNL.bus.on('tick', function (d) { step = d.abs; });

    function draw() {
      c.clearRect(0, 0, W, H);
      const gap = 22, n = Math.ceil(W / gap) + 1;
      for (let i = 0; i < n; i++) {
        const x = i * gap + .5;
        const beat = i % 4 === 0, bar = i % 16 === 0;
        const h = bar ? H * .62 : beat ? H * .34 : H * .16;
        /* the live 16th walks the grid */
        const live = !YRNL.reduced && (i % 16) === (((step % 16) + 16) % 16);
        c.strokeStyle = live ? 'rgba(255,59,20,.95)'
          : bar ? 'rgba(239,231,214,.34)'
            : beat ? 'rgba(239,231,214,.2)' : 'rgba(239,231,214,.1)';
        c.lineWidth = live ? 2 : 1;
        c.beginPath();
        c.moveTo(x, (H - h) / 2); c.lineTo(x, (H + h) / 2);
        c.stroke();
      }
      raf = requestAnimationFrame(draw);
    }

    const io = new IntersectionObserver(function (e) {
      vis = e[0].isIntersecting;
      if (vis) { size(); if (!raf) raf = requestAnimationFrame(draw); }
      else if (raf) { cancelAnimationFrame(raf); raf = null; }
    }, { threshold: 0 });
    io.observe(cv);

    let t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(size, 150); });
    size();
  })();

  /* ─── stop the groove when the tab is hidden ───────────────── */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && YRNL.rite.playing) YRNL.rite.stop();
  });
})();
