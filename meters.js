/* Live meters for the player: spectrogram, stereo width, peak meters with clip lights, VU needle, loudness.
   Replaces the old moving bars (same on/off switch). Copyright (c) 2026 Adil Majarali. */
(() => {
  const g = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  const $ = id => document.getElementById(id);
  const css = `
#mvmeter{--m-bg:#0d0f12;--m-line:rgba(255,255,255,.08);--m-dim:rgba(255,255,255,.45);--m-txt:rgba(255,255,255,.88);
  --m-g:#35d07f;--m-y:#f4c430;--m-r:#ff4a3d;background:var(--m-bg);color:var(--m-txt);border-radius:16px;padding:12px;
  margin:12px 0;display:grid;gap:10px;font:500 11px/1.2 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
#mvmeter[hidden]{display:none}
.dock.np #mvmeter{order:5;width:100%;box-sizing:border-box}
#mvmeter .mtop{display:grid;grid-template-columns:1fr 112px;gap:10px}
#mvmeter canvas{display:block;width:100%;border-radius:10px;background:#07080a}
#mvmeter .spec{height:112px}
#mvmeter .scope{height:112px}
#mvmeter .mlab{display:flex;justify-content:space-between;color:var(--m-dim);margin-top:4px}
#mvmeter .mbot{display:grid;grid-template-columns:1fr 150px;gap:10px;align-items:stretch}
#mvmeter .peaks{height:58px}
#mvmeter .vu{height:86px;background:linear-gradient(#f3ead2,#e6dab8)}
#mvmeter .nums{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
#mvmeter .num{background:#07080a;border-radius:10px;padding:7px 8px}
#mvmeter .num b{display:block;font:600 15px/1.1 Inter,system-ui,sans-serif;margin-top:3px;color:var(--m-txt)}
#mvmeter .num span{color:var(--m-dim)}
#mvmeter .clip{border:0;border-radius:8px;padding:6px 9px;font:600 11px Inter,system-ui,sans-serif;background:#1b1e23;color:var(--m-dim);cursor:pointer}
#mvmeter .clip.on{background:var(--m-r);color:#fff}
#mvmeter .mhead{display:flex;justify-content:space-between;align-items:center;gap:8px}
#mvmeter .mhead strong{font:600 12px Inter,system-ui,sans-serif}
#mvmeter .mhead small{color:var(--m-dim)}
@media (max-width:520px){#mvmeter .mtop{grid-template-columns:1fr 92px}#mvmeter .spec,#mvmeter .scope{height:92px}
  #mvmeter .mbot{grid-template-columns:1fr}#mvmeter .vu{height:72px;max-width:240px;justify-self:center;width:100%}#mvmeter .nums{grid-template-columns:repeat(2,1fr)}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);

  let panel, nodes = null, running = false, clipL = false, clipR = false;
  const db = v => v > 1e-9 ? 20 * Math.log10(v) : -120;
  const fmt = v => v <= -99 ? '−∞' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);

  function build(){
    if (panel) return panel;
    panel = document.createElement('section'); panel.id = 'mvmeter'; panel.hidden = true; panel.setAttribute('aria-label', 'Live meters');
    panel.innerHTML = `
      <div class="mhead"><strong>Live meters</strong><button class="clip" type="button" title="Tap to reset">No clipping</button></div>
      <div class="mtop">
        <div><canvas class="spec"></canvas><div class="mlab"><span>Spectrogram: bass at the bottom, highs at the top</span></div></div>
        <div><canvas class="scope"></canvas><div class="mlab"><span>Stereo width</span></div></div>
      </div>
      <div class="mbot">
        <div><canvas class="peaks"></canvas><div class="mlab"><span>−60</span><span>−24</span><span>−12</span><span>−6</span><span>−3</span><span>0 dB</span></div></div>
        <canvas class="vu" title="VU: 0 = −18 dBFS"></canvas>
      </div>
      <div class="nums">
        <div class="num"><span>Peak</span><b data-k="pk">−∞</b></div>
        <div class="num"><span>Loudness (3 s)</span><b data-k="lufs">−∞</b></div>
        <div class="num"><span>Average (RMS)</span><b data-k="rms">−∞</b></div>
        <div class="num"><span>Width</span><b data-k="w">–</b></div>
      </div>`;
    panel.querySelector('.clip').onclick = () => { clipL = clipR = false; paintClip(); };
    return panel;
  }
  function paintClip(){
    const b = panel.querySelector('.clip'), on = clipL || clipR;
    b.classList.toggle('on', on);
    b.textContent = on ? `Clipped ${clipL && clipR ? 'L+R' : clipL ? 'L' : 'R'} · tap to reset` : 'No clipping';
  }

  function place(){
    build();
    const acts = $('npacts'), cv = $('viz');
    const where = acts && acts.isConnected && acts.offsetParent ? acts : cv;
    if (where && panel.previousElementSibling !== where) where.after(panel);
    if (cv) cv.hidden = true;
  }

  function graph(){
    if (nodes) return nodes;
    const ctx = g('audioGraph') ? g('audioGraph')() : null, src = g('mainGain');
    if (!ctx || !src) return null;
    const mk = (fft) => { const a = ctx.createAnalyser(); a.fftSize = fft; a.smoothingTimeConstant = 0; return a; };
    const split = ctx.createChannelSplitter(2), L = mk(2048), R = mk(2048);
    src.connect(split); split.connect(L, 0); split.connect(R, 1);
    const spec = mk(4096); src.connect(spec);
    // K-weighting (ITU BS.1770): high shelf + high-pass, then per-channel mean square over 3 s
    const sh = ctx.createBiquadFilter(); sh.type = 'highshelf'; sh.frequency.value = 1681; sh.gain.value = 4;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = 0.5;
    const ks = ctx.createChannelSplitter(2), kL = mk(2048), kR = mk(2048);
    src.connect(sh).connect(hp).connect(ks); ks.connect(kL, 0); ks.connect(kR, 1);
    nodes = {ctx, L, R, spec, kL, kR, bL: new Float32Array(2048), bR: new Float32Array(2048),
             bs: new Float32Array(spec.frequencyBinCount), k1: new Float32Array(2048), k2: new Float32Array(2048)};
    return nodes;
  }

  // colours: quiet = deep blue/purple, loud = orange/yellow/white
  const ramp = (t) => {
    const s = [[7,8,10],[38,22,88],[120,36,140],[226,72,72],[250,160,40],[255,236,150],[255,255,255]];
    const x = Math.max(0, Math.min(.9999, t)) * (s.length - 1), i = x | 0, f = x - i, a = s[i], b = s[i + 1];
    return `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`;
  };
  const RAMP = Array.from({length: 256}, (_, i) => ramp(i / 255));

  function size(c){ const r = devicePixelRatio || 1, w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return [w, h, r]; }

  const S = {pkL: -120, pkR: -120, holdL: -120, holdR: -120, holdTL: 0, holdTR: 0, vu: -40, ms: [], pkShow: -120, pkT: 0, lastNum: 0};

  function frame(t){
    const n = nodes, a = $('audio');
    if (!running) return;
    if (!panel.isConnected || panel.hidden || document.hidden) { running = false; return; }
    const playing = a && !a.paused;
    if (!playing) { S.idle = S.idle || t; if (t - S.idle > 3000) { running = false; return; } } else S.idle = 0;
    const spec = panel.querySelector('.spec'), scope = panel.querySelector('.scope'), pk = panel.querySelector('.peaks'), vu = panel.querySelector('.vu');
    n.L.getFloatTimeDomainData(n.bL); n.R.getFloatTimeDomainData(n.bR);
    let pL = 0, pR = 0, sL = 0, sR = 0, sLR = 0;
    for (let i = 0; i < 2048; i++) { const l = n.bL[i], r = n.bR[i]; const al = l < 0 ? -l : l, ar = r < 0 ? -r : r;
      if (al > pL) pL = al; if (ar > pR) pR = ar; sL += l * l; sR += r * r; sLR += l * r; }
    if (playing) { if (pL >= 0.999) clipL = true; if (pR >= 0.999) clipR = true; }
    const dL = db(pL), dR = db(pR);
    // peak meters: instant attack, ~20 dB/s fall, 1.5 s hold
    const fall = 20 / 60;
    S.pkL = Math.max(dL, S.pkL - fall); S.pkR = Math.max(dR, S.pkR - fall);
    if (dL >= S.holdL || t - S.holdTL > 1500) { S.holdL = dL; S.holdTL = t; }
    if (dR >= S.holdR || t - S.holdTR > 1500) { S.holdR = dR; S.holdTR = t; }
    // RMS -> VU ballistics (~300 ms)
    const rms = Math.sqrt((sL + sR) / 4096), dRms = db(rms);
    S.vu += (dRms - S.vu) * 0.12;
    // K-weighted mean square, 3 s window
    n.kL.getFloatTimeDomainData(n.k1); n.kR.getFloatTimeDomainData(n.k2);
    let kq = 0; for (let i = 0; i < 2048; i++) kq += n.k1[i] * n.k1[i] + n.k2[i] * n.k2[i];
    S.ms.push(kq / 2048); if (S.ms.length > 180) S.ms.shift();
    const lufs = -0.691 + 10 * Math.log10(S.ms.reduce((x, y) => x + y, 0) / S.ms.length + 1e-12);
    const corr = sLR / Math.sqrt(sL * sR + 1e-12);
    if (dL > S.pkShow || dR > S.pkShow || t - S.pkT > 2000) { S.pkShow = Math.max(dL, dR); S.pkT = t; }

    // spectrogram: shift left by 2 px, draw a new log-frequency column on the right
    if (playing) {
      const [w, h] = size(spec), c = spec.getContext('2d');
      n.spec.getFloatFrequencyData(n.bs);
      c.drawImage(spec, -2, 0);
      const ny = n.ctx.sampleRate / 2, bins = n.bs.length, lo = Math.log(30), hi = Math.log(Math.min(18000, ny));
      for (let y = 0; y < h; y++) {
        const f = Math.exp(lo + (hi - lo) * (1 - y / h)), b = Math.min(bins - 1, Math.round(f / ny * bins));
        const v = (n.bs[b] + 100) / 80; c.fillStyle = RAMP[Math.max(0, Math.min(255, v * 255 | 0))]; c.fillRect(w - 2, y, 2, 1);
      }
    }
    // stereo width scope (mid/side Lissajous) + correlation bar
    {
      const [w, h, r] = size(scope), c = scope.getContext('2d'), cx = w / 2, cy = (h - 10 * r) / 2, R = Math.min(cx, cy) * 0.92;
      c.fillStyle = 'rgba(7,8,10,.35)'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = r; c.beginPath(); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.stroke();
      const k = R / Math.max(0.25, Math.max(pL, pR));
      c.fillStyle = 'rgba(120,220,255,.55)';
      for (let i = 0; i < 2048; i += 3) { const l = n.bL[i], rr = n.bR[i]; const x = (rr - l) * 0.7071, y = (l + rr) * 0.7071;
        c.fillRect(cx + x * k, cy - y * k, r * 1.2, r * 1.2); }
      const cb = h - 6 * r, cw = w - 8 * r; c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(4 * r, cb, cw, 3 * r);
      const cv = isFinite(corr) ? corr : 1, px = 4 * r + (cv + 1) / 2 * cw;
      c.fillStyle = cv < 0 ? '#ff4a3d' : cv < 0.3 ? '#f4c430' : '#35d07f'; c.fillRect(px - 2 * r, cb - r, 4 * r, 5 * r);
    }
    // peak meters with green / yellow / red zones
    {
      const [w, h, r] = size(pk), c = pk.getContext('2d'); c.clearRect(0, 0, w, h);
      const pos = d => Math.max(0, Math.min(1, (d + 60) / 60)) * w, bh = (h - 6 * r) / 2;
      const bar = (y, d, hold, clip) => {
        c.fillStyle = '#07080a'; c.fillRect(0, y, w, bh);
        const x = pos(d), gx = pos(-12), yx = pos(-3);
        c.fillStyle = '#35d07f'; c.fillRect(0, y, Math.min(x, gx), bh);
        if (x > gx) { c.fillStyle = '#f4c430'; c.fillRect(gx, y, Math.min(x, yx) - gx, bh); }
        if (x > yx) { c.fillStyle = '#ff4a3d'; c.fillRect(yx, y, x - yx, bh); }
        const hx = pos(hold); c.fillStyle = hold > -3 ? '#ff4a3d' : hold > -12 ? '#f4c430' : '#e9ffe9'; c.fillRect(hx - r, y, 2 * r, bh);
        if (clip) { c.fillStyle = '#ff4a3d'; c.fillRect(w - 6 * r, y, 6 * r, bh); }
        c.fillStyle = 'rgba(255,255,255,.12)'; for (const m of [-24, -12, -6, -3]) c.fillRect(pos(m), y, r, bh);
      };
      bar(0, S.pkL, S.holdL, clipL); bar(bh + 6 * r, S.pkR, S.holdR, clipR);
    }
    // VU needle: 0 VU = −18 dBFS, scale −20…+3
    {
      const [w, h, r] = size(vu), c = vu.getContext('2d'); c.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h * 1.02, R = h * 0.86, A = d => (-50 + (Math.max(-20, Math.min(3, d)) + 20) / 23 * 100) * Math.PI / 180;
      c.lineWidth = 2 * r; c.strokeStyle = '#2a261c'; c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2 + A(-20), -Math.PI / 2 + A(0)); c.stroke();
      c.strokeStyle = '#c8321f'; c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2 + A(0), -Math.PI / 2 + A(3)); c.stroke();
      c.fillStyle = '#2a261c'; c.font = `600 ${9 * r}px Inter,system-ui,sans-serif`; c.textAlign = 'center';
      for (const m of [-20, -10, -5, 0, 3]) { const a = A(m) - Math.PI / 2, x1 = cx + Math.cos(a) * R, y1 = cy + Math.sin(a) * R;
        c.fillStyle = m > 0 ? '#c8321f' : '#2a261c'; c.fillRect(x1 - r / 2, y1 - 5 * r, r, 5 * r); c.fillText(String(m), cx + Math.cos(a) * (R - 13 * r), cy + Math.sin(a) * (R - 13 * r)); }
      c.fillStyle = '#2a261c'; c.fillText('VU', cx, h * 0.62);
      const a = A(S.vu + 18) - Math.PI / 2; c.strokeStyle = '#111'; c.lineWidth = 1.5 * r; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R * 1.02, cy + Math.sin(a) * R * 1.02); c.stroke();
    }
    // numbers, 8 times a second
    if (t - S.lastNum > 125) {
      S.lastNum = t;
      const set = (k, v) => { const e = panel.querySelector(`[data-k="${k}"]`); if (e && e.textContent !== v) e.textContent = v; };
      set('pk', fmt(Math.min(0, S.pkShow)) + ' dB'); set('rms', fmt(dRms) + ' dB'); set('lufs', (lufs < -70 ? '−∞' : fmt(lufs)) + ' LUFS');
      set('w', !isFinite(corr) || rms < 1e-4 ? '–' : corr > 0.98 ? 'Mono' : corr < 0 ? 'Out of phase' : `${Math.round((1 - corr) * 100)}% wide`);
      const pkE = panel.querySelector('[data-k="pk"]'); if (pkE) pkE.style.color = S.pkShow > -0.1 ? '#ff4a3d' : S.pkShow > -3 ? '#f4c430' : '';
      paintClip();
    }
    requestAnimationFrame(frame);
  }

  function start(){
    place();
    if (!graph()) return;
    panel.hidden = false;
    if (!running) { running = true; requestAnimationFrame(frame); }
  }
  function stop(){ if (panel) panel.hidden = true; running = false; }

  window.mvMeters = {start, stop, reset(){ clipL = clipR = false; }};
  // the existing on/off switch ("Moving bars") now turns the meters on and off
  const hook = () => {
    const b = $('vizbtn'); if (!b || b.dataset.mvm) return; b.dataset.mvm = 1;
    b.textContent = 'Live meters'; b.title = 'Spectrogram, stereo width, peak and VU meters';
    b.addEventListener('click', () => setTimeout(() => (g('vizWanted') ? (start(), $('audio')?.paused || start()) : stop()), 0));
  };
  const relabel = () => { const b = $('vizbtn'); if (b && b.textContent !== 'Live meters') b.textContent = 'Live meters'; };
  new MutationObserver(() => { hook(); relabel(); if (panel && !panel.hidden) place(); }).observe(document.documentElement, {childList: true, subtree: true});
  document.addEventListener('play', e => { if (e.target && e.target.id === 'audio' && g('vizWanted')) start(); }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && g('vizWanted') && panel && !panel.hidden && !running) { running = true; requestAnimationFrame(frame); } });
  hook();
})();
