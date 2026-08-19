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
  if (sndBtn) {
    sndBtn.addEventListener('click', function () {
      if (YRNL.audio.on) {
        YRNL.audio.disable();
        sndBtn.setAttribute('aria-pressed', 'false');
        sndBtn.querySelector('.sound__label').innerHTML = 'SUMMON<br>THE GROOVE';
      } else {
        if (!YRNL.audio.enable()) return;
        sndBtn.setAttribute('aria-pressed', 'true');
        sndBtn.querySelector('.sound__label').innerHTML = 'SOUND<br>IS LIVE';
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
        if (YRNL.audio.enable() && sndBtn) {
          sndBtn.setAttribute('aria-pressed', 'true');
          sndBtn.querySelector('.sound__label').innerHTML = 'SOUND<br>IS LIVE';
        }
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
      const suf = el.dataset.suffix || '';
      if (YRNL.reduced || to === 0) { el.textContent = to.toLocaleString() + suf; return; }
      const t0 = performance.now(), dur = 1500;
      (function step(now) {
        const p = Math.min((now - t0) / dur, 1);
        const e2 = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * e2).toLocaleString() + (p === 1 ? suf : '');
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: .5 });
  document.querySelectorAll('.stat b[data-count]').forEach(function (el) { statIO.observe(el); });

  /* ─── the nose ─────────────────────────────────────────────── */
  const nose = document.getElementById('noseEgg');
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

  /* ─── stop the groove when the tab is hidden ───────────────── */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && YRNL.rite.playing) YRNL.rite.stop();
  });
})();
