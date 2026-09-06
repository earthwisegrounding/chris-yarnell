/* ══════════════════════════════════════════════════════════════
   YARNELL — witness.js
   Wretchin. Chris's girlfriend, the College's one primary source.
   She does not answer to buttons: you knock three times on the
   seal, she comes to the door, and you talk. Her voice is drawn
   as a corona around the seal, yours as the violet ring inside it,
   and everything said is entered into the deposition below.

   The voice line is an ElevenLabs conversational agent. The SDK is
   fetched from the CDN on the first knock, so visitors who never
   knock never pay for it.
   ══════════════════════════════════════════════════════════════ */
(function () {
  const sec = document.getElementById('witness');
  const sealBtn = document.getElementById('sealBtn');
  const cv = document.getElementById('sealCanvas');
  if (!sec || !sealBtn || !cv) return;

  const AGENT_ID = 'agent_9401m1txg115ecbbt2esyfe4azpb';
  const SDK_URL = 'https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.24.0/+esm';
  const KNOCKS_NEEDED = 3;
  const KNOCK_WINDOW = 4200;          // ms between knocks before she stops counting

  const lamps = [].slice.call(document.querySelectorAll('#knockLamps i'));
  const stateEl = document.getElementById('witnessState');
  const subEl = document.getElementById('witnessSub');
  const endBtn = document.getElementById('witnessEnd');
  const depoList = document.getElementById('depoList');
  const depoClock = document.getElementById('depoClock');
  const depoEmpty = document.getElementById('depoEmpty');

  const ctx = cv.getContext('2d');
  let W = 0, H = 0, raf = null, visible = false;

  /* ─── state ────────────────────────────────────────────────── */
  let status = 'idle';        // idle | waking | connected | gone | error
  let mode = 'listening';     // listening | speaking   (only meaningful when connected)
  let conv = null, sdkPromise = null;
  let knocks = 0, knockAt = 0, knockTimer = null;
  const ripples = [];         // {r, a} expanding rings from each knock
  let spin = 0, breath = 0;
  let outLevel = 0, inLevel = 0;
  let outBins = null, inBins = null;
  let lastLineWho = null;

  const COPY = {
    idle:      ['KNOCK THREE TIMES', 'She does not answer to buttons.'],
    knock1:    ['ONCE.', 'Again.'],
    knock2:    ['TWICE.', 'Once more. She heard that.'],
    waking:    ['SHE’S COMING TO THE DOOR', 'Hold on. The dog goes first.'],
    listening: ['SHE’S LISTENING', 'Say something. Ask her about the frisbees.'],
    speaking:  ['SHE’S TALKING', 'Let her.'],
    gone:      ['SHE’S GONE BACK IN', 'Knock again if you must.'],
    lapsed:    ['SHE DIDN’T CATCH THAT', 'Three knocks. Close together.'],
    nomic:     ['THE DOOR IS BOLTED — YOUR SIDE', 'Your browser has the microphone blocked. Unbolt it and knock again.'],
    noanswer:  ['NO ANSWER', 'She’s probably walking the dog. Try again in a moment.'],
    noline:    ['THE LINE IS DOWN', 'Couldn’t reach the voice service. Check the connection and knock again.']
  };

  function say(key) {
    const c = COPY[key];
    if (stateEl) stateEl.textContent = c[0];
    if (subEl) subEl.textContent = c[1];
  }

  function setStatus(s) {
    status = s;
    sec.dataset.state = s;
    if (endBtn) endBtn.hidden = !(s === 'waking' || s === 'connected');
    if (s !== 'connected') sealBtn.setAttribute('aria-pressed', 'false');
    sealBtn.setAttribute('aria-label', s === 'connected' ? 'Wretchin is on the line' : 'Knock to summon Wretchin');
    if (!raf && visible) raf = requestAnimationFrame(frame);
  }

  function setLamps(n) {
    lamps.forEach(function (l, i) { l.classList.toggle('is-on', i < n); });
  }

  /* ─── deposition ───────────────────────────────────────────── */
  function stamp() {
    const d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function line(who, text) {
    if (!depoList) return;
    if (depoEmpty) depoEmpty.hidden = true;
    const li = document.createElement('li');
    li.dataset.who = who;
    const b = document.createElement('b');
    b.textContent = who === 'her' ? 'WRETCHIN' : who === 'you' ? 'YOU' : '—';
    const p = document.createElement('p');
    p.textContent = text;
    li.appendChild(b); li.appendChild(p);
    /* consecutive lines from the same voice don't repeat the name */
    if (who === lastLineWho && who !== 'sys') li.classList.add('is-cont');
    lastLineWho = who;
    depoList.appendChild(li);
    depoList.scrollTop = depoList.scrollHeight;
  }

  /* ─── the knock ────────────────────────────────────────────── */
  function knock() {
    ripples.push({ r: 0, a: 1 });
    YRNL.strike('floor', .72);
    if (!raf && visible) raf = requestAnimationFrame(frame);

    if (status === 'connected' || status === 'waking') return;   // she's already here

    const now = performance.now();
    if (now - knockAt > KNOCK_WINDOW) knocks = 0;
    knockAt = now;
    knocks++;
    setLamps(knocks);
    clearTimeout(knockTimer);

    if (knocks === 1) { say('knock1'); loadSdk(); }
    else if (knocks === 2) say('knock2');

    if (knocks >= KNOCKS_NEEDED) { knocks = 0; summon(); return; }

    knockTimer = setTimeout(function () {
      if (status === 'connected' || status === 'waking') return;
      knocks = 0; setLamps(0); say('lapsed');
    }, KNOCK_WINDOW);
  }

  function loadSdk() {
    if (!sdkPromise) {
      sdkPromise = import(SDK_URL).catch(function (e) { sdkPromise = null; throw e; });
    }
    return sdkPromise;
  }

  /* ─── summoning ────────────────────────────────────────────── */
  function summon() {
    setStatus('waking');
    say('waking');
    /* the Rite falls silent while she talks — house rules */
    if (YRNL.rite.playing) YRNL.rite.stop();

    loadSdk().then(function (sdk) {
      return sdk.Conversation.startSession({
        agentId: AGENT_ID,
        connectionType: 'websocket',
        onConnect: function () {
          setStatus('connected');
          sealBtn.setAttribute('aria-pressed', 'true');
          mode = 'listening';
          say('listening');
          setLamps(KNOCKS_NEEDED);
          if (depoClock) depoClock.textContent = 'LINE OPENED ' + stamp();
          line('sys', 'Line opened. Wretchin is on the record.');
          YRNL.strike('ride', .45);
        },
        onDisconnect: function (d) {
          conv = null;
          const why = d && d.reason;
          if (sec.dataset.err === 'mic') { setStatus('error'); say('nomic'); line('sys', 'She couldn’t hear you. The door is bolted on your side.'); }
          else if (why === 'error') { setStatus('error'); say('noanswer'); line('sys', 'The line dropped.'); }
          else { setStatus('gone'); say('gone'); line('sys', 'Line closed ' + stamp() + '.'); }
          setLamps(0);
          delete sec.dataset.err; delete sec.dataset.mode;
          outLevel = inLevel = 0; outBins = inBins = null;
        },
        onModeChange: function (m) {
          mode = m && m.mode === 'speaking' ? 'speaking' : 'listening';
          sec.dataset.mode = mode;
          if (status === 'connected') say(mode);
        },
        onMessage: function (m) {
          if (!m || !m.message) return;
          line(m.source === 'ai' ? 'her' : 'you', m.message);
        },
        onError: function (msg) {
          /* the SDK reports here and then disconnects; remember the cause */
          if (/microphone|permission|NotAllowed/i.test(String(msg))) sec.dataset.err = 'mic';
        }
      });
    }).then(function (c) {
      conv = c;
    }).catch(function (e) {
      conv = null;
      setStatus('error');
      setLamps(0);
      const s = String(e && (e.message || e.name || e));
      if (sec.dataset.err === 'mic' || /NotAllowed|Permission|microphone|getUserMedia/i.test(s)) say('nomic');
      else if (/import|fetch|module|network/i.test(s)) say('noline');
      else say('noanswer');
      delete sec.dataset.err;
      if (window.console) console.warn('[witness]', e);
    });
  }

  function dismiss() {
    if (!conv) { setStatus('gone'); say('gone'); setLamps(0); return; }
    const c = conv; conv = null;
    try { c.endSession(); } catch (e) { setStatus('gone'); say('gone'); setLamps(0); }
  }

  sealBtn.addEventListener('click', knock);
  if (endBtn) endBtn.addEventListener('click', dismiss);
  window.addEventListener('pagehide', function () { if (conv) { try { conv.endSession(); } catch (e) {} } });

  /* ─── the seal ─────────────────────────────────────────────── */
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const BARS = 72;                       // corona bars, mirrored left/right
  const outBars = new Float32Array(BARS), inBars = new Float32Array(BARS);

  /* fold a byte-frequency array into half the bars, mirror it, smooth it */
  function fold(bins, target, gainCurve) {
    const half = BARS / 2;
    if (!bins || !bins.length) {
      for (let i = 0; i < BARS; i++) target[i] *= .82;
      return;
    }
    const span = Math.min(bins.length, Math.max(96, bins.length * .28));   // the voice lives low
    for (let i = 0; i < half; i++) {
      const a = Math.floor(i / half * span), b = Math.max(a + 1, Math.floor((i + 1) / half * span));
      let s = 0; for (let j = a; j < b; j++) s += bins[j];
      const v = Math.pow(s / (b - a) / 255, gainCurve);
      const cur = target[i];
      const nv = v > cur ? cur + (v - cur) * .55 : cur * .8;
      target[i] = nv; target[BARS - 1 - i] = nv;
    }
  }

  function poll() {
    if (!conv) return;
    try {
      outLevel += (conv.getOutputVolume() - outLevel) * .35;
      inLevel += (conv.getInputVolume() - inLevel) * .35;
      outBins = conv.getOutputByteFrequencyData();
      inBins = conv.getInputByteFrequencyData();
    } catch (e) { /* not ready yet */ }
  }

  function ring(cx, cy, r, color, width, dash, rot) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832);
    ctx.strokeStyle = color; ctx.lineWidth = width;
    if (dash) ctx.setLineDash(dash);
    ctx.stroke();
    ctx.restore();
  }

  function frame(now) {
    if (!W || !H) resize();
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) * .44;
    const live = status === 'connected', waking = status === 'waking';
    const still = YRNL.reduced;

    poll();
    fold(live ? outBins : null, outBars, .8);
    fold(live ? inBars : null, inBars, .9);

    if (!still) {
      spin += live ? .0032 : waking ? .012 : .0006;
      breath = (Math.sin(now / 1900) + 1) / 2;
    }

    /* outer astro ring */
    ring(cx, cy, R, live ? 'rgba(217,164,65,.55)' : 'rgba(217,164,65,.28)', 1, [2, 9], spin);
    ring(cx, cy, R * .93, 'rgba(239,231,214,.1)', .75, null, 0);

    /* her corona — ember bars from the middle ring outward */
    const base = R * .64;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < BARS; i++) {
      const th = (i / BARS) * 6.2832 - 1.5708;
      const len = 2 + outBars[i] * R * .3 + (live ? outLevel * R * .05 : 0);
      const x0 = cx + Math.cos(th) * base, y0 = cy + Math.sin(th) * base;
      const x1 = cx + Math.cos(th) * (base + len), y1 = cy + Math.sin(th) * (base + len);
      ctx.strokeStyle = 'rgba(255,59,20,' + (live ? .22 + outBars[i] * .7 : .12) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    /* your voice — violet bars from the inner ring inward */
    const ibase = R * .56;
    for (let i = 0; i < BARS; i++) {
      const th = (i / BARS) * 6.2832 - 1.5708;
      const len = 1 + inBars[i] * R * .2;
      const x0 = cx + Math.cos(th) * ibase, y0 = cy + Math.sin(th) * ibase;
      const x1 = cx + Math.cos(th) * (ibase - len), y1 = cy + Math.sin(th) * (ibase - len);
      ctx.strokeStyle = 'rgba(139,107,255,' + (live ? .18 + inBars[i] * .7 : .08) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.restore();

    /* middle ring: hers. inner ring: yours. both breathe when idle */
    const b = still ? .5 : breath;
    ring(cx, cy, base, live && mode === 'speaking' ? 'rgba(255,59,20,.9)' : 'rgba(255,59,20,' + (.3 + b * .25) + ')', live ? 1.5 + outLevel * 3 : 1, null, 0);
    ring(cx, cy, ibase, live ? 'rgba(139,107,255,' + (.45 + inLevel * .5) + ')' : 'rgba(139,107,255,' + (.18 + b * .12) + ')', live ? 1 + inLevel * 3 : 1, null, 0);

    /* waking: a single ember arc walks the ring — she's on her way */
    if (waking) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(spin * 6);
      ctx.beginPath(); ctx.arc(0, 0, base, 0, 1.1);
      ctx.strokeStyle = 'rgba(255,59,20,.95)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }

    /* the door: centre disc, pulses with her voice */
    const dr = R * .19 * (live ? 1 + outLevel * .18 : 1);
    ctx.beginPath(); ctx.arc(cx, cy, dr, 0, 6.2832);
    ctx.fillStyle = live ? 'rgba(33,33,40,1)' : 'rgba(23,23,28,1)'; ctx.fill();
    ctx.strokeStyle = live ? 'rgba(255,59,20,.85)' : 'rgba(239,231,214,.22)'; ctx.lineWidth = live ? 1.5 : 1; ctx.stroke();
    /* the knocker: a small ring hanging in the disc */
    ctx.beginPath(); ctx.arc(cx, cy + dr * .1, dr * .42, 0, 6.2832);
    ctx.strokeStyle = live ? 'rgba(217,164,65,.9)' : 'rgba(217,164,65,.5)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy - dr * .38, dr * .09, 0, 6.2832);
    ctx.fillStyle = 'rgba(217,164,65,.8)'; ctx.fill();

    /* knock ripples */
    for (let i = ripples.length - 1; i >= 0; i--) {
      const p = ripples[i];
      p.r += still ? R : (R * .06); p.a *= still ? 0 : .93;
      if (p.a < .02 || p.r > R * 1.2) { ripples.splice(i, 1); continue; }
      ring(cx, cy, dr + p.r, 'rgba(239,231,214,' + p.a * .55 + ')', 1.5, null, 0);
    }

    const busy = live || waking || ripples.length || (!still && visible);
    if (busy) raf = requestAnimationFrame(frame);
    else raf = null;
  }

  const io = new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible) { resize(); if (!raf) raf = requestAnimationFrame(frame); }
    else if (raf && status !== 'connected' && status !== 'waking') { cancelAnimationFrame(raf); raf = null; }
  }, { threshold: 0 });
  io.observe(sec);

  let rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { resize(); if (!raf) raf = requestAnimationFrame(frame); }, 150); });

  setStatus('idle');
  say('idle');
})();
