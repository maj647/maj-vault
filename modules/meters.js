/* Live meters for the player. Compact by default: left/right peak meters (green, yellow, red) with a clip light,
   plus peak, loudness and width. "More" opens a spectrogram, stereo scope and VU needle.
   Replaces the old moving bars (same on/off switch). Copyright (c) 2026 Adil Majarali. */
(() => {
  const g = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  const $ = id => document.getElementById(id);
  const css = `
#mvmeter{--m-dim:rgba(255,255,255,.5);background:#0d0f12;color:rgba(255,255,255,.9);border-radius:14px;padding:10px 12px;
  margin:10px 0;display:grid;gap:8px;font:500 11px/1.2 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
#mvmeter[hidden]{display:none}
.dock.np #mvmeter{order:5;width:100%;box-sizing:border-box}
#mvmeter canvas{display:block;width:100%;border-radius:6px}
#mvmeter .peaks{height:22px}
/* one fixed layout: every cell has a set width, so changing numbers never move anything */
#mvmeter .row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto auto;align-items:center;gap:8px;height:34px}
#mvmeter .cell{display:grid;gap:2px;min-width:0}
#mvmeter .cell span{color:var(--m-dim);font-size:10.5px;white-space:nowrap}
#mvmeter .cell b{font:600 13px Inter,system-ui,sans-serif;color:rgba(255,255,255,.92);white-space:nowrap;overflow:hidden;
  font-variant-numeric:tabular-nums;transition:color .2s}
#mvmeter button{all:unset;cursor:pointer;border-radius:999px;padding:5px 10px;font:600 11px Inter,system-ui,sans-serif;background:#1b1e23;color:var(--m-dim)}
#mvmeter button:focus-visible{outline:2px solid #fff;outline-offset:2px}
#mvmeter .clip{width:34px;text-align:center}
#mvmeter .mb{width:38px;text-align:center}
#mvmeter .clip.on{background:#ff4a3d;color:#fff}
#mvmeter .more{display:grid;grid-template-columns:1fr 96px 150px;gap:8px}
#mvmeter .more[hidden]{display:none}
#mvmeter .spec,#mvmeter .scope{height:96px;background:#07080a}
#mvmeter .vu{height:96px;background:linear-gradient(#f3ead2,#e6dab8)}
@media (max-width:520px){#mvmeter .more{grid-template-columns:1fr 96px}#mvmeter .vu{grid-column:1/-1;height:70px;max-width:220px;justify-self:center}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);

  let panel, nodes = null, running = false, clipL = false, clipR = false, expanded = false;
  try { expanded = localStorage.getItem('mv-meters-more') === '1'; } catch (e) {}
  const db = v => v > 1e-9 ? 20 * Math.log10(v) : -120;
  const fmt = v => v <= -99 ? '−∞' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);

  function build(){
    if (panel) return panel;
    panel = document.createElement('section'); panel.id = 'mvmeter'; panel.hidden = true; panel.setAttribute('aria-label', 'Live meters');
    panel.innerHTML = `
      <canvas class="peaks" title="Left on top, right underneath. Green is safe, yellow is hot, red is close to clipping."></canvas>
      <div class="row">
        <div class="cell"><span>Peak dB</span><b data-k="pk">–</b></div>
        <div class="cell" title="Loudness, the measure streaming services use"><span>LUFS</span><b data-k="lufs">–</b></div>
        <div class="cell"><span>Width</span><b data-k="w">–</b></div>
        <button class="clip" type="button" title="Lights red if the song hits 0 dB. Tap to reset.">Clip</button>
        <button class="mb" type="button" aria-expanded="false">More</button>
      </div>
      <div class="more" hidden><canvas class="spec" title="Spectrogram: bass at the bottom, highs at the top"></canvas><canvas class="scope" title="Stereo width"></canvas><canvas class="vu" title="VU: 0 = −18 dBFS"></canvas></div>`;
    panel.querySelector('.clip').onclick = () => { clipL = clipR = false; paintClip(); };
    panel.querySelector('.mb').onclick = () => { expanded = !expanded; try { localStorage.setItem('mv-meters-more', expanded ? '1' : '0'); } catch (e) {} paintMore(); };
    paintMore();
    return panel;
  }
  function paintMore(){ const m = panel.querySelector('.more'), b = panel.querySelector('.mb'); m.hidden = !expanded; b.textContent = expanded ? 'Less' : 'More'; b.setAttribute('aria-expanded', String(expanded)); }
  function paintClip(){
    const b = panel.querySelector('.clip'), on = clipL || clipR;
    b.classList.toggle('on', on);
    const t = on ? `Clipped on the ${clipL && clipR ? 'left and right' : clipL ? 'left' : 'right'}. Tap to reset.` : 'Lights red if the song hits 0 dB. Tap to reset.';
    if (b.title !== t) { b.title = t; b.setAttribute('aria-label', on ? 'Clipped' : 'No clipping'); }
  }

  function place(){
    build();
    const acts = $('npacts'), cv = $('viz');
    const sp = $('npg-speed'), where = sp && sp.isConnected && sp.offsetParent ? sp : acts && acts.isConnected && acts.offsetParent ? acts : cv;
    if (where && panel.previousElementSibling !== where) where.after(panel);
    if (cv) cv.hidden = true;
  }

  function graph(){
    const ctx = g('audioGraph') ? g('audioGraph')() : null, src = g('mainGain');
    if (!ctx || !src) return null;
    if (nodes && nodes.src === src) return nodes;
    const mk = fft => { const a = ctx.createAnalyser(); a.fftSize = fft; a.smoothingTimeConstant = 0; return a; };
    // 1024 samples ≈ 23 ms per reading, so the bars follow the music without lag
    const split = ctx.createChannelSplitter(2), L = mk(1024), R = mk(1024);
    src.connect(split); split.connect(L, 0); split.connect(R, 1);
    const spec = mk(2048); spec.smoothingTimeConstant = 0.2; src.connect(spec);
    const sh = ctx.createBiquadFilter(); sh.type = 'highshelf'; sh.frequency.value = 1681; sh.gain.value = 4;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = 0.5;
    const ks = ctx.createChannelSplitter(2), kL = mk(1024), kR = mk(1024);
    src.connect(sh).connect(hp).connect(ks); ks.connect(kL, 0); ks.connect(kR, 1);
    nodes = {src, ctx, L, R, spec, kL, kR, bL: new Float32Array(1024), bR: new Float32Array(1024),
             bs: new Float32Array(spec.frequencyBinCount), k1: new Float32Array(1024), k2: new Float32Array(1024)};
    return nodes;
  }

  const ramp = t => { const s = [[7,8,10],[38,22,88],[120,36,140],[226,72,72],[250,160,40],[255,236,150],[255,255,255]];
    const x = Math.max(0, Math.min(.9999, t)) * (s.length - 1), i = x | 0, f = x - i, a = s[i], b = s[i + 1];
    return `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`; };
  const RAMP = Array.from({length: 256}, (_, i) => ramp(i / 255));
  function size(c){ const r = devicePixelRatio || 1, w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return [w, h, r]; }

  const S = {pkL: -120, pkR: -120, holdL: -120, holdR: -120, holdTL: 0, holdTR: 0, vu: -40, ms: [], pkShow: -120, pkT: 0, lastNum: 0, last: 0, idle: 0};

  function frame(t){
    if (!running) return;
    const n = nodes, a = $('audio');
    if (!panel || panel.hidden || document.hidden || !n) { running = false; return; }
    const dt = Math.min(0.1, S.last ? (t - S.last) / 1000 : 1 / 60); S.last = t;
    const playing = a && !a.paused;
    if (!playing) { S.idle = S.idle || t; if (t - S.idle > 2500) { running = false; S.last = 0; return; } } else S.idle = 0;
    if (n.ctx.state === 'suspended') n.ctx.resume().catch(() => {});
    if (!panel.isConnected) { requestAnimationFrame(frame); return; }
    n.L.getFloatTimeDomainData(n.bL); n.R.getFloatTimeDomainData(n.bR);
    let pL = 0, pR = 0, sL = 0, sR = 0, sLR = 0;
    for (let i = 0; i < 1024; i++) { const l = n.bL[i], r = n.bR[i], al = l < 0 ? -l : l, ar = r < 0 ? -r : r;
      if (al > pL) pL = al; if (ar > pR) pR = ar; sL += l * l; sR += r * r; sLR += l * r; }
    if (playing) { if (pL >= 0.999) clipL = true; if (pR >= 0.999) clipR = true; }
    const dL = db(pL), dR = db(pR), fall = 26 * dt;             // instant rise, 26 dB per second fall
    S.pkL = Math.max(dL, S.pkL - fall); S.pkR = Math.max(dR, S.pkR - fall);
    if (dL >= S.holdL || t - S.holdTL > 1200) { S.holdL = dL; S.holdTL = t; }
    if (dR >= S.holdR || t - S.holdTR > 1200) { S.holdR = dR; S.holdTR = t; }
    const rms = Math.sqrt((sL + sR) / 2048), dRms = db(rms);
    S.vu += (dRms - S.vu) * Math.min(1, dt / 0.3);              // VU needle: 300 ms
    n.kL.getFloatTimeDomainData(n.k1); n.kR.getFloatTimeDomainData(n.k2);
    let kq = 0; for (let i = 0; i < 1024; i++) kq += n.k1[i] * n.k1[i] + n.k2[i] * n.k2[i];
    S.ms.push([t, kq / 1024]); while (S.ms.length && t - S.ms[0][0] > 400) S.ms.shift();   // momentary loudness: last 400 ms
    const lufs = -0.691 + 10 * Math.log10(S.ms.reduce((x, y) => x + y[1], 0) / S.ms.length + 1e-12);
    const corr = sLR / Math.sqrt(sL * sR + 1e-12);
    if (Math.max(dL, dR) > S.pkShow || t - S.pkT > 1500) { S.pkShow = Math.max(dL, dR); S.pkT = t; }

    // peak meters
    { const c0 = panel.querySelector('.peaks'), [w, h, r] = size(c0), c = c0.getContext('2d'); c.clearRect(0, 0, w, h);
      const pos = d => Math.max(0, Math.min(1, (d + 48) / 48)) * w, bh = (h - 3 * r) / 2;
      const bar = (y, d, hold, clip) => {
        c.fillStyle = '#1a1d22'; c.fillRect(0, y, w, bh);
        const x = pos(d), gx = pos(-12), yx = pos(-3);
        c.fillStyle = '#35d07f'; c.fillRect(0, y, Math.min(x, gx), bh);
        if (x > gx) { c.fillStyle = '#f4c430'; c.fillRect(gx, y, Math.min(x, yx) - gx, bh); }
        if (x > yx) { c.fillStyle = '#ff4a3d'; c.fillRect(yx, y, x - yx, bh); }
        const hx = pos(hold); c.fillStyle = hold > -3 ? '#ff4a3d' : hold > -12 ? '#f4c430' : '#e9ffe9'; c.fillRect(Math.max(0, hx - r), y, 2 * r, bh);
        if (clip) { c.fillStyle = '#ff4a3d'; c.fillRect(w - 5 * r, y, 5 * r, bh); }
      };
      bar(0, S.pkL, S.holdL, clipL); bar(bh + 3 * r, S.pkR, S.holdR, clipR); }

    if (expanded) {
      const spec = panel.querySelector('.spec'), scope = panel.querySelector('.scope'), vu = panel.querySelector('.vu');
      if (playing) { const [w, h] = size(spec), c = spec.getContext('2d'), step = Math.max(1, Math.round(dt * 90));
        n.spec.getFloatFrequencyData(n.bs); c.drawImage(spec, -step, 0);
        const ny = n.ctx.sampleRate / 2, bins = n.bs.length, lo = Math.log(30), hi = Math.log(Math.min(18000, ny));
        for (let y = 0; y < h; y++) { const f = Math.exp(lo + (hi - lo) * (1 - y / h)), b = Math.min(bins - 1, Math.round(f / ny * bins));
          c.fillStyle = RAMP[Math.max(0, Math.min(255, (n.bs[b] + 100) / 80 * 255 | 0))]; c.fillRect(w - step, y, step, 1); } }
      { const [w, h, r] = size(scope), c = scope.getContext('2d'), cx = w / 2, cy = h / 2, R = Math.min(cx, cy) * 0.9;
        c.fillStyle = 'rgba(7,8,10,.4)'; c.fillRect(0, 0, w, h);
        const k = R / Math.max(0.25, Math.max(pL, pR)); c.fillStyle = corr < 0 ? 'rgba(255,90,70,.6)' : 'rgba(120,220,255,.55)';
        for (let i = 0; i < 1024; i += 2) { const l = n.bL[i], rr = n.bR[i]; c.fillRect(cx + (rr - l) * 0.7071 * k, cy - (l + rr) * 0.7071 * k, r * 1.2, r * 1.2); } }
      { const [w, h, r] = size(vu), c = vu.getContext('2d'); c.clearRect(0, 0, w, h);
        const cx = w / 2, cy = h * 1.02, R = h * 0.86, A = d => (-50 + (Math.max(-20, Math.min(3, d)) + 20) / 23 * 100) * Math.PI / 180;
        c.lineWidth = 2 * r; c.strokeStyle = '#2a261c'; c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2 + A(-20), -Math.PI / 2 + A(0)); c.stroke();
        c.strokeStyle = '#c8321f'; c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2 + A(0), -Math.PI / 2 + A(3)); c.stroke();
        c.font = `600 ${9 * r}px Inter,system-ui,sans-serif`; c.textAlign = 'center';
        for (const m of [-20, -10, -5, 0, 3]) { const a = A(m) - Math.PI / 2; c.fillStyle = m > 0 ? '#c8321f' : '#2a261c';
          c.fillText(String(m), cx + Math.cos(a) * (R - 13 * r), cy + Math.sin(a) * (R - 13 * r)); }
        const a = A(S.vu + 18) - Math.PI / 2; c.strokeStyle = '#111'; c.lineWidth = 1.5 * r; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke(); }
    }
    S.lu = S.lu == null || !isFinite(S.lu) ? lufs : S.lu + (lufs - S.lu) * Math.min(1, dt / 0.6);   // steady readout
    if (t - S.lastNum > 250) {
      S.lastNum = t;
      const set = (k, v) => { const e = panel.querySelector(`[data-k="${k}"]`); if (e && e.textContent !== v) e.textContent = v; };
      set('pk', S.pkShow < -70 ? '–' : fmt(Math.min(0, S.pkShow)));
      set('lufs', S.lu < -70 ? '–' : fmt(S.lu));
      set('w', !isFinite(corr) || rms < 1e-4 ? '–' : corr > 0.98 ? 'Mono' : corr < 0 ? 'Phase!' : `${Math.round((1 - corr) * 100)}%`);
      const wE = panel.querySelector('[data-k="w"]'); if (wE) wE.style.color = isFinite(corr) && corr < 0 && rms > 1e-4 ? '#ff4a3d' : '';
      const pkE = panel.querySelector('[data-k="pk"]'); if (pkE) pkE.style.color = S.pkShow > -0.1 ? '#ff4a3d' : S.pkShow > -3 ? '#f4c430' : '';
      paintClip();
    }
    requestAnimationFrame(frame);
  }

  function start(){
    if (!g('vizWanted')) return;
    place();
    if (!graph()) return;
    panel.hidden = false;
    if (!running) { running = true; S.last = 0; S.idle = 0; requestAnimationFrame(frame); }
  }
  function stop(){ if (panel) panel.hidden = true; running = false; }
  window.mvMeters = {start, stop};

  // the old "Moving bars" switch now turns the meters on and off
  const hook = () => {
    const b = $('vizbtn'); if (!b) return;
    if (b.textContent !== 'Live meters') b.textContent = 'Live meters';
    if (b.dataset.mvm) return; b.dataset.mvm = 1; b.title = 'Peak meters with clip light, loudness and width';
    b.addEventListener('click', () => setTimeout(() => (g('vizWanted') ? start() : stop()), 0));
  };
  let moT = 0;
  new MutationObserver(() => { if (moT) return; moT = requestAnimationFrame(() => { moT = 0; hook(); if (panel && !panel.hidden) place(); }); }).observe(document.documentElement, {childList: true, subtree: true});
  // keep it live: any sign of playback restarts the meters if they stopped
  const wake = e => { if (e.target && e.target.id === 'audio' && g('vizWanted') && !running) start(); };
  for (const ev of ['play', 'playing', 'seeked', 'timeupdate']) document.addEventListener(ev, wake, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && g('vizWanted') && !$('audio')?.paused) start(); });
  document.addEventListener('pointerdown', () => { const c = g('actx'); if (c && c.state === 'suspended') c.resume().catch(() => {}); }, true);
  hook();
})();
