/* Maj Vault / Maj Clients: Now Playing with a spinning record.
   The cover is the label on a vinyl disc that turns while the song plays, the waveform sits right
   under it as the scrubber, then the transport, then all the usual controls.
   Copyright (c) 2026 Adil Majarali. All rights reserved. */
(() => {
  'use strict';
  const g = n => { try { return (0, eval)(n); } catch (_) { return undefined; } };
  const $ = id => document.getElementById(id);

  const css = `
/* full-screen on every size (phones had it already) */
.dock.np{top:0;display:flex;flex-direction:column;overflow:auto;background:var(--bg);isolation:isolate}
.dock.np:before{content:"";position:fixed;inset:-80px;z-index:-1;background:var(--np-bg,none) center/cover no-repeat;filter:blur(70px) saturate(1.5);opacity:.42;transform:scale(1.2);transition:opacity .6s}
.dock.np:after{content:"";position:fixed;inset:0;z-index:-1;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 35%,transparent),var(--bg) 78%)}
.dock.np .wrap{flex:1;display:flex;flex-direction:column;justify-content:flex-start;gap:10px;max-width:560px;margin-inline:auto;width:100%;padding-top:calc(8px + env(safe-area-inset-top,0px))}
.dock.np .player{display:flex!important;flex-direction:column;align-items:stretch;gap:14px}
.dock.np .seek{order:2;width:100%;display:grid;grid-template-columns:auto 1fr auto auto;align-items:center;gap:10px}
.dock.np #ptrimrow{order:2}
.dock.np .npgrab{all:unset;display:grid;place-items:center;align-self:center;width:100%;height:26px;cursor:pointer;order:0}
.dock.np .npgrab span{display:block;width:44px;height:5px;border-radius:9px;background:var(--line)}
.dock.np .npart{display:grid;justify-items:center;gap:8px;text-align:center;padding:4px 0 0;order:1}
.dock.np .prow{order:3;flex-wrap:wrap;justify-content:center;gap:10px;display:flex}
.dock.np .pextra{order:4;max-height:none;overflow:visible}
.dock.np .pmeta{flex-basis:100%;order:-1;text-align:center}
.dock.np .player .pt{display:none}
.dock.np .pmeta .lyrnow{white-space:normal;font-size:16px;color:var(--fg);min-height:2.6em}
.dock.np .pbtn{min-width:48px;height:48px}
.dock.np .pbtn.pp{min-width:70px;height:70px;font-size:24px;border-radius:50%}
.dock.np #pback,.dock.np #pfwd{display:grid!important}
.dock.np #pclose,.dock.np #pmore,.dock.np #pfind,.dock.np #pspd{display:none!important}
.dock.np #pback{order:1}.dock.np #pprev{order:2}.dock.np #pplay{order:3}.dock.np #pnext{order:4}.dock.np #pfwd{order:5}
.dock.np #presume{order:6;flex-basis:100%;height:36px}
.dock.np .sbar,.dock.np .sbar.wvon{height:72px}
.dock.np .seek .tm{font-variant-numeric:tabular-nums;font-size:12.5px}
.nptitle[data-npinfo]{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font:700 21px var(--body);padding:0 8px;overflow-wrap:anywhere;letter-spacing:-.01em}

/* the record */
.mvdisc{--d:min(78vw,360px);position:relative;width:var(--d);height:var(--d);margin:6px auto 4px;border-radius:50%;
  background:
    radial-gradient(circle at 50% 50%,transparent 0 31%,rgb(255 255 255/.05) 31.3%,transparent 32%),
    repeating-radial-gradient(circle at 50% 50%,#0d0d10 0 1.6px,#16161b 1.6px 3.1px),
    #0b0b0e;
  box-shadow:0 40px 80px -36px rgb(0 0 0/.85),0 0 0 1px rgb(255 255 255/.06) inset,0 0 0 6px rgb(0 0 0/.25);
  animation:mvspin 2.4s linear infinite;animation-play-state:paused}
@media (min-height:820px) and (min-width:641px){.mvdisc{--d:380px}}
@media (max-height:700px){.mvdisc{--d:min(62vw,250px)}}
.dock.np.mvplaying .mvdisc{animation-play-state:running}
@keyframes mvspin{to{transform:rotate(360deg)}}
:root .dock .mvdisc .art.npcover,:root[data-skin] .dock .mvdisc .art.npcover{position:absolute!important;left:50%;top:50%;width:46%!important;height:46%!important;margin:0;transform:translate(-50%,-50%);border-radius:50%!important;box-shadow:0 0 0 2px rgb(0 0 0/.5),0 0 0 3px rgb(255 255 255/.08)!important;overflow:hidden}
:root .dock .mvdisc .art.npcover img{width:100%;height:100%;object-fit:cover;border-radius:50%}
/* with a real cover, the whole record is the picture (a picture disc) — and it spins with the record */
:root .dock .mvdisc:has(.npcover img) .art.npcover,:root[data-skin] .dock .mvdisc:has(.npcover img) .art.npcover{width:100%!important;height:100%!important;box-shadow:none!important}
.mvdisc:has(.npcover img):before{content:"";position:absolute;inset:0;border-radius:50%;z-index:2;pointer-events:none;
  background:radial-gradient(circle,transparent 0 13%,rgb(0 0 0/.35) 13.4%,rgb(0 0 0/.12) 15%,transparent 16.5%),repeating-radial-gradient(circle,transparent 0 2.2px,rgb(0 0 0/.09) 2.2px 3.2px),radial-gradient(circle,transparent 55%,rgb(0 0 0/.28) 100%)}
.mvdisc:after{z-index:3}
/* small records with a photo are picture discs too */
:root[data-skin] .art.mvrec:has(img) img,:root .art.mvrec:has(img) img{inset:0!important;width:100%!important;height:100%!important;z-index:0}
.art.mvrec:has(img):before{inset:0;z-index:1;background:radial-gradient(circle,transparent 0 12%,rgb(0 0 0/.35) 12.5%,transparent 16%),repeating-radial-gradient(circle,transparent 0 1.5px,rgb(0 0 0/.1) 1.5px 2.3px),radial-gradient(circle,transparent 55%,rgb(0 0 0/.3) 100%)}
.art.mvrec:has(img):after{z-index:2}
/* a photo spinning fast is a lot to look at: picture records turn slowly */
.mvdisc:has(.npcover img),.art.mvrec:has(img){animation-duration:8s!important}
:root[data-skin] .dock .mvdisc .art.npcover b,:root .dock .mvdisc .art.npcover b{font-size:calc(var(--d) * .16)!important}
.mvdisc:after{content:"";position:absolute;left:50%;top:50%;width:3.2%;height:3.2%;transform:translate(-50%,-50%);border-radius:50%;background:var(--bg);box-shadow:0 0 0 1px rgb(255 255 255/.15)}
/* light on the vinyl stays still while the record turns */
.mvsheen{position:absolute;inset:0;border-radius:50%;pointer-events:none;background:conic-gradient(from 20deg,transparent 0 8%,rgb(255 255 255/.07) 12%,transparent 18% 50%,rgb(255 255 255/.05) 62%,transparent 68%);mix-blend-mode:screen}
.mvdwrap{position:relative;width:max-content;margin:0 auto}
@media (prefers-reduced-motion:reduce){.mvdisc{animation:none}}

/* the song you're on: its cover turns into a little record in the list and in the open song */
:root .art.mvrec,:root[data-skin] .art.mvrec,:root[data-skin] .song .art.mvrec,:root[data-skin] .o2art .art.mvrec{border-radius:50%!important;position:relative;overflow:hidden;isolation:isolate;
  background:radial-gradient(circle,transparent 0 27%,rgb(255 255 255/.06) 27.5%,transparent 28.5%),repeating-radial-gradient(circle,#0d0d10 0 1px,#18181d 1px 2px),#0b0b0e!important;
  box-shadow:0 0 0 1px rgb(255 255 255/.08),0 8px 22px -10px rgb(0 0 0/.8)!important;animation:mvspin 2.4s linear infinite;animation-play-state:paused;cursor:grab;touch-action:none}
.art.mvrec:before{content:"";position:absolute;inset:21%;border-radius:50%;background:radial-gradient(120% 120% at 20% 15%,var(--c1,#555),var(--c2,#222));z-index:-1}
:root[data-skin] .art.mvrec img,:root .art.mvrec img{position:absolute!important;inset:21%!important;width:58%!important;height:58%!important;border-radius:50%!important;object-fit:cover}
.art.mvrec b{position:relative;font-size:.55em!important;transform:scale(.62)}
.art.mvrec:after{content:"";position:absolute;left:50%;top:50%;width:7%;height:7%;transform:translate(-50%,-50%);border-radius:50%;background:var(--bg);box-shadow:0 0 0 1px rgb(255 255 255/.18)}
:root[data-skin] .o2art .art.mvrec,:root .o2art .art.mvrec{width:112px!important;height:112px!important;font-size:30px}
.org2:has(.art.mvrec){align-items:center}
:root[data-skin] body.mvplaying .art.mvrec,:root body.mvplaying .art.mvrec{animation-play-state:running!important}
.art.mvrec.mvgrab,.mvdisc.mvgrab{animation:none!important;cursor:grabbing}
.mvdisc{cursor:grab;touch-action:none}
.art.mvrec,.art.mvrec *{-webkit-user-drag:none;user-select:none}
@media (prefers-reduced-motion:reduce){.art.mvrec{animation:none}}
#mvmini{flex:none;display:grid;place-items:center;cursor:pointer;margin:0 4px 0 2px}
#mvmini[hidden],.dock.np #mvmini{display:none}
:root[data-skin] #mvmini .art,:root #mvmini .art{width:44px!important;height:44px!important;font-size:15px}
#mvmini .art.mvrec{box-shadow:0 0 0 1px rgb(255 255 255/.1),0 6px 16px -6px rgb(0 0 0/.9)!important}
`;
  function wrapCover(){
    const art = $('npart')?.querySelector('.art.npcover'); if (!art || art.closest('.mvdisc')) return;
    const w = document.createElement('div'); w.className = 'mvdwrap';
    const d = document.createElement('div'); d.className = 'mvdisc'; d.setAttribute('aria-hidden', 'true');
    art.replaceWith(w); d.append(art); w.append(d, Object.assign(document.createElement('div'), {className: 'mvsheen'}));
    paintBg();
    // the player redraws its cover without the picture and waits for the list to fetch it; fetch it here
    // so the photo never drops off the big record
    const id = art.dataset.art;
    if (id && !art.querySelector('img')) { art.dataset.seen = 1; Promise.resolve(g('artUrl')?.(id)).then(u => { if (u && !art.querySelector('img')) { art.insertAdjacentHTML('beforeend', `<img alt="" src="${u}">`); paintBg(); } }).catch(() => {}); }
  }
  function paintBg(){
    const img = $('npart')?.querySelector('.npcover img'), dock = $('dock'); if (!dock) return;
    if (img?.src) dock.style.setProperty('--np-bg', `url("${img.src.replace(/"/g, '%22')}")`);
    else { const a = $('npart')?.querySelector('.npcover'); const c = a && getComputedStyle(a); dock.style.setProperty('--np-bg', c ? c.backgroundImage : 'none'); }
  }
  function playing(){ const a = $('audio'), d = $('dock'); if (!a || !d) return; const on = !a.paused && !a.src.startsWith('data:'); d.classList.toggle('mvplaying', on); document.body.classList.toggle('mvplaying', on); marks(); }
  // which covers are "the song you're on"
  function marks(){
    const k = g('nowKey'), sel = k ? `#out .song[data-k="${CSS.escape(k)}"]` : null;
    for (const el of document.querySelectorAll('.art.mvrec')) if ((!sel || !el.closest(sel)) && !el.closest('#mvmini')) el.classList.remove('mvrec');
    if (!sel) return;
    for (const el of document.querySelectorAll(`${sel} .head .art, ${sel} .o2art .art`)) el.classList.add('mvrec');
  }
  // spin it with your finger (or scroll on it): the song follows the record like real vinyl —
  // forwards, backwards, held still = silence; the faster you throw it, the further it goes
  let block = 0, sess = null;
  const SEC_PER_TURN = 1.8;
  const accel = w => 1 + Math.min(4, Math.abs(w) / 900);          // fast spins cover more of the song
  function begin(el, ev){
    const a = $('audio'); if (!a || !a.src || a.src.startsWith('data:')) return null;
    const r = el.getBoundingClientRect(), m = getComputedStyle(el).transform; let rot = 0;
    if (m && m !== 'none') { const v = m.match(/matrix\(([^)]+)\)/)?.[1].split(',').map(Number); if (v) rot = Math.atan2(v[1], v[0]) * 180 / Math.PI; }
    el.classList.add('mvgrab'); el.style.transform = `rotate(${rot}deg)`;
    const sel = el.classList.contains('mvdisc') ? '.mvdisc' : el.closest('#mvmini') ? '#mvmini .art' : el.closest('.o2art') ? '.o2art .art.mvrec' : '.song .head .art.mvrec';
    const S = {el, sel, a, rot, cx: r.left + r.width / 2, cy: r.top + r.height / 2, was: !a.paused, moved: 0, t0: Date.now(), w: 0, lt: performance.now(), pos: a.currentTime, live: false, idle: 0};
    SX.ready(a.currentTime); return S;
  }
  function turn(S, d){                                               // d = degrees turned since the last event
    const now = performance.now(), dt = Math.max(4, now - S.lt) / 1000; S.lt = now;
    if (!S.el.isConnected) { const n = document.querySelector(S.sel); if (n) { S.el = n; n.classList.add('mvgrab'); } }   // the page redrew under your finger: keep going on the new one
    S.rot += d; S.moved += Math.abs(d); S.el.style.transform = `rotate(${S.rot}deg)`;
    const w = d / dt; S.w = S.w * 0.55 + w * 0.45;                     // smoothed degrees per second
    if (S.moved > 6 && !S.live) { S.live = true; S.pos = S.a.currentTime; if (!S.a.paused) { quick = true; S.a.pause(); } spinRate(0); SX.start(S.pos); }
    if (S.live) { S.pos = Math.max(0, Math.min((S.a.duration || 1e9) - 0.05, S.pos + d / 360 * SEC_PER_TURN * accel(S.w))); SX.to(S.pos); }
    if (S.live && now - (S.lu || 0) > 120) { S.lu = now; S.a.currentTime = S.pos; }   // keep the waveform's playhead moving
    clearTimeout(S.idle); S.idle = setTimeout(() => { S.w = 0; }, 45);
  }
  function finish(S){
    clearTimeout(S.idle); S.el.classList.remove('mvgrab'); S.el.style.transform = ''; S.el.style.animationDelay = `-${(((S.rot % 360) + 360) % 360) / 360 * (parseFloat(getComputedStyle(S.el).animationDuration) || 2.4)}s`;
    if (!S.live) return false;
    block = Date.now();
    SX.stop(); const at = S.pos; if (isFinite(at)) S.a.currentTime = Math.max(0, Math.min((S.a.duration || 1e9) - 0.05, at));
    spinRate(1); if (S.was) { quick = true; S.a.play().catch(() => {}); }
    return true;
  }
  function scratch(e){
    const el = e.target.closest('.mvdisc, .art.mvrec'); if (!el || e.button > 0) return;
    const S = begin(el, e); if (!S) return;
    e.preventDefault(); if (el.classList.contains('mvdisc')) e.stopPropagation();
    // listen on the window, not the record: the record can be redrawn mid-spin and a captured pointer would get lost
    const pid = e.pointerId;
    const ang = ev => Math.atan2(ev.clientY - S.cy, ev.clientX - S.cx) * 180 / Math.PI; let last = ang(e);
    const evs = ev => ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
    const mv = ev => { if (ev.pointerId !== pid) return; ev.preventDefault(); for (const c of evs(ev)) { const A = ang(c); if (Math.hypot(c.clientX - S.cx, c.clientY - S.cy) < 8) continue; let d = A - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = A; if (Math.abs(d) < 90) turn(S, d); } };
    const up = ev => { if (ev.pointerId !== pid) return; removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true);
      if (!finish(S) && S.moved <= 6 && el.classList.contains('mvdisc') && Date.now() - S.t0 < 400) { block = Date.now(); $('pplay')?.click(); } };
    addEventListener('pointermove', mv, {capture: true, passive: false}); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  }
  // scroll / trackpad on the record: rail it back (scroll up) or push it forward, with momentum
  function wheel(e){
    const el = e.target.closest('.mvdisc, #mvmini .art, .o2art .art.mvrec'); if (!el) return;
    e.preventDefault();
    if (!sess || sess.el !== el) { sess = begin(el, e); if (!sess) return; sess.moved = 7; }
    const d = (e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.9;     // pixels → degrees
    turn(sess, d);
    clearTimeout(sess.end); const S = sess; S.end = setTimeout(() => { finish(S); if (sess === S) sess = null; }, 380);
  }

  /* ---------- the sound of the record ---------- */
  // one continuous voice that reads the song at any speed, forwards or backwards, smoothed like a platter with weight
  const WORKLET = `class S extends AudioWorkletProcessor{constructor(){super();this.L=null;this.R=null;this.p=0;this.v=0;this.t=0;this.tp=0;this.follow=false;this.on=false;this.k=0;this.port.onmessage=e=>{const m=e.data;if(m.L){this.L=m.L;this.R=m.R||m.L;this.ratio=m.ratio}if('pos'in m)this.p=m.pos*this.ratio*sampleRate;if('to'in m){this.tp=m.to*this.ratio*sampleRate;this.follow=true}if('speed'in m){this.t=m.speed*this.ratio;this.follow=false}if('on'in m){this.on=m.on;if(!m.on)this.port.postMessage({pos:this.p/(this.ratio*sampleRate)})}}}
process(i,o){const out=o[0],l=out[0],r=out[1]||out[0],L=this.L,R=this.R;if(!L||!this.on){l.fill(0);if(r!==l)r.fill(0);return true}
const n=L.length;const lim=40*this.ratio;for(let j=0;j<l.length;j++){if(this.follow){let d=(this.tp-this.p)/(0.035*sampleRate);this.t=d>lim?lim:d<-lim?-lim:d}this.v+=(this.t-this.v)*0.004;this.p+=this.v;if(this.p<0)this.p=0;if(this.p>n-2)this.p=n-2;const a=this.p|0,f=this.p-a,av=Math.min(1,Math.abs(this.v)*3);l[j]=(L[a]+(L[a+1]-L[a])*f)*av;r[j]=(R[a]+(R[a+1]-R[a])*f)*av}
if((this.k+=l.length)>2048){this.k=0;this.port.postMessage({pos:this.p/(this.ratio*sampleRate)})}return true}}registerProcessor('mv-scratch',S)`;
  const SX = {ctx: null, node: null, key: '', busy: null, loaded: false, last: 0,
    async ready(pos){
      const a = $('audio');
      try { this.ctx ||= new (window.AudioContext || window.webkitAudioContext)({latencyHint: 'interactive'}); this.ctx.resume(); } catch (_) { return; }
      if (!this.node && !this.busy) this.busy = (async () => { await this.ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], {type: 'text/javascript'}))); this.node = new AudioWorkletNode(this.ctx, 'mv-scratch', {outputChannelCount: [2]}); this.node.connect(this.ctx.destination); this.node.port.onmessage = e => { if ('pos' in e.data) this.last = e.data.pos; }; })().catch(() => {}).finally(() => { this.busy = null; });
      if (this.key === a.src) return; this.key = a.src; this.loaded = false;
      try {
        const b = g('curBlob') || await (await fetch(a.src)).blob(); if (b.size > 160e6) return;
        const buf = await this.ctx.decodeAudioData(await b.arrayBuffer()); await this.busy; if (!this.node || this.key !== a.src) return;
        const L = buf.getChannelData(0).slice(), R = buf.numberOfChannels > 1 ? buf.getChannelData(1).slice() : null;
        this.node.port.postMessage({L, R, ratio: buf.sampleRate / this.ctx.sampleRate}, R ? [L.buffer, R.buffer] : [L.buffer]); this.loaded = true;
      } catch (_) { this.key = ''; }
    },
    start(pos){ this.last = pos; this.node?.port.postMessage({pos, to: pos, on: true}); },
    to(p){ this.node?.port.postMessage({to: p}); },
    stop(){ const p = this.loaded ? this.last : NaN; this.node?.port.postMessage({on: false, speed: 0}); return p; }};
  // the record's own spin follows the music: slows to a stop, spins back up
  function spinRate(r){ for (const el of document.querySelectorAll('.mvdisc, .art.mvrec')) for (const an of el.getAnimations?.() || []) an.playbackRate = r; }
  function ramp(a, from, to, ms, done){
    const r0 = a.playbackRate, pp = a.preservesPitch, t0 = performance.now(); a.preservesPitch = false;
    const f = () => { const p = Math.min(1, (performance.now() - t0) / ms), k = from + (to - from) * (to < from ? 1 - Math.pow(1 - p, 1.7) : Math.pow(p, 0.8));
      try { a.playbackRate = Math.max(0.07, r0 * k); } catch (_) {} spinRate(k);
      if (p < 1) requestAnimationFrame(f); else { try { a.playbackRate = r0; a.preservesPitch = pp; } catch (_) {} spinRate(1); done?.(); } };
    requestAnimationFrame(f);
  }
  window.__mvSX = SX;
  let stopping = false, quick = false, pausedAt = 0;
  // pause = the turntable's stop button: the song winds down like vinyl
  function onPauseClick(e){
    const b = e.target.closest('#pplay'), a = $('audio'); if (!b || stopping || !a || a.paused || a.src.startsWith('data:')) return;
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    e.stopImmediatePropagation(); e.preventDefault(); stopping = true;
    ramp(a, 1, 0, 650, () => { $('pplay').click(); stopping = false; });
  }
  function onPlay(){
    const a = $('audio'); if (a.src.startsWith('data:') || stopping) return;
    if (quick) { quick = false; return; }
    if (Date.now() - pausedAt < 250 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    setTimeout(() => { if (!a.paused) ramp(a, 0.2, 1, 420); }, 0);   // and play = it spins back up to speed
  }

  /* ---------- a small record on the player bar at the bottom ---------- */
  let miniKey = ''; window.__mvMiniReset = () => { miniKey = ''; mini(); };
  async function mini(){
    const k = g('nowKey'), s = k && g('songs')?.get(k), box = $('mvmini'); if (!box) return;
    box.hidden = !s; if (!s || miniKey === k) return; miniKey = k;
    const art = g('songArt')?.(k, s);
    box.innerHTML = g('artHTML') ? g('artHTML')(art, k, s, s.title, 'mvminiart mvrec') : '';
    if (art && art.id && !art.local) { try { const u = await g('artUrl')(art.id); const el = box.querySelector('.art'); if (u && el && miniKey === k && !el.querySelector('img')) { el.insertAdjacentHTML('beforeend', `<img alt="" src="${u}">`); el.querySelector('b')?.remove(); } } catch (_) {} }
  }

  function mount(){
    const s = document.createElement('style'); s.textContent = css; document.head.append(s);
    const a = $('audio'); for (const e of ['play', 'playing', 'pause', 'ended', 'emptied']) a.addEventListener(e, playing);
    new MutationObserver(() => { wrapCover(); }).observe($('npart'), {childList: true, subtree: true});
    // cover pictures arrive later (img load) — refresh the blurred backdrop
    $('npart').addEventListener('load', paintBg, true);
    // tap a song's name in the list: it plays and opens the record view
    let want = 0;
    document.addEventListener('click', e => { if (e.target.closest('.song > .head') && !e.target.closest('.qact,input,select')) want = Date.now(); }, true);
    a.addEventListener('playing', () => { if (want && Date.now() - want < 4000 && window.mvNP && !$('dock').classList.contains('np')) { want = 0; window.mvNP(true); } });
    window.addEventListener('pointerdown', scratch, true);
    window.addEventListener('wheel', wheel, {capture: true, passive: false});
    window.addEventListener('click', e => { if (Date.now() - block < 500 && e.target.closest('.mvdisc, .art.mvrec')) { block = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    new MutationObserver(() => { clearTimeout(marks.t); marks.t = setTimeout(marks, 60); }).observe($('out') || document.body, {childList: true, subtree: true});
    window.addEventListener('click', onPauseClick, true);
    a.addEventListener('play', onPlay); a.addEventListener('pause', () => { pausedAt = Date.now(); });
    const m = document.createElement('span'); m.id = 'mvmini'; m.hidden = true; m.title = 'Open the player'; m.setAttribute('role', 'button'); m.setAttribute('aria-label', 'Open Now Playing'); m.tabIndex = 0;
    m.addEventListener('click', () => window.mvNP?.(true)); m.addEventListener('keydown', e => { if (e.key === 'Enter') window.mvNP?.(true); });
    document.querySelector('#player .pmeta')?.before(m);
    for (const e of ['loadedmetadata', 'play']) a.addEventListener(e, () => setTimeout(mini, 50));
    playing();
  }
  const wait = setInterval(() => { if ($('npart') && $('audio') && g('songs')) { clearInterval(wait); mount(); } }, 400);
})();
/* a "peel to open" page for songs sent as links */
window.mvListen = v => {
  try {
    const g = n => { try { return (0, eval)(n); } catch (_) { return undefined; } };
    const ent = [...(g('songs') || [])].find(([, s]) => s.versions.includes(v)), k = ent?.[0], s = ent?.[1];
    const [c1, c2] = (k && g('colsFor')) ? g('colsFor')(k, s) : ['#7c5cff', '#2a1d5c'];
    const hex = c => { if (/^#/.test(c)) return c.slice(1); const m = String(c).match(/\d+(\.\d+)?/g); if (!m) return ''; if (/hsl/.test(c)) { const [h, s2, l] = m.map(Number), a = s2 / 100 * Math.min(l / 100, 1 - l / 100), f = n => { const kk = (n + h / 30) % 12; return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(kk - 3, 9 - kk, 1)))).toString(16).padStart(2, '0'); }; return f(0) + f(8) + f(4); } return m.slice(0, 3).map(x => (+x | 0).toString(16).padStart(2, '0')).join(''); };
    const p = new URLSearchParams({f: v.id, t: (s?.title || v.name.replace(/\.[^.]+$/, '')), by: window.MV_PROFILE?.artist || 'Maj', c1: hex(c1), c2: hex(c2)});
    return new URL(/\/clients\//.test(location.pathname) ? '../listen/' : 'listen/', location.href).href + '#' + p.toString();
  } catch (_) { return null; }
};
/* cover art: tap the camera on the record to put your own picture on it — pick a photo, drag and zoom to frame it, save */
(() => {
  'use strict';
  const g = n => { try { return (0, eval)(n); } catch (_) { return undefined; } };
  const $ = id => document.getElementById(id);
  const css = document.createElement('style'); css.textContent = `
.mvcam{position:absolute;right:6%;bottom:6%;width:44px;height:44px;border-radius:50%;border:1px solid rgb(255 255 255/.18);background:rgb(15 15 20/.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;display:grid;place-items:center;cursor:pointer;z-index:3;box-shadow:0 8px 20px -8px #000;transition:transform .15s}
.mvcam:hover{transform:scale(1.08)}
.mvdwrap.mvdrop .mvdisc{outline:3px dashed var(--accent);outline-offset:6px}
#mvcrop{border:0;padding:0;background:var(--bg);color:var(--fg);width:min(440px,100vw);max-width:100vw;max-height:100dvh;border-radius:22px;overflow:hidden}
#mvcrop::backdrop{background:rgb(0 0 0/.6);backdrop-filter:blur(4px)}
@media (max-width:520px){#mvcrop{border-radius:22px 22px 0 0;margin-bottom:0}}
#mvcrop .hd{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 6px;font:600 16px var(--body)}
#mvcrop .hd button{all:unset;cursor:pointer;color:var(--muted);font-size:22px;padding:0 6px}
#mvcrop .box{position:relative;width:calc(100% - 32px);aspect-ratio:1;margin:8px 16px;border-radius:14px;overflow:hidden;background:#0b0b0e;touch-action:none;cursor:grab}
#mvcrop .box img{position:absolute;left:0;top:0;transform-origin:0 0;user-select:none;-webkit-user-drag:none;pointer-events:none}
#mvcrop .box .ring{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle,transparent 0 69.5%,rgb(0 0 0/.35) 70%);}
#mvcrop .box .ring:after{content:"";position:absolute;inset:0;border-radius:50%;border:1px dashed rgb(255 255 255/.35)}
#mvcrop .empty[hidden]{display:none}#mvcrop .empty{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:var(--muted);font:500 14px var(--body);padding:20px;cursor:pointer}
#mvcrop .ctl{display:flex;align-items:center;gap:10px;padding:6px 16px}
#mvcrop input[type=range]{flex:1;accent-color:var(--accent)}
#mvcrop .row{display:flex;flex-wrap:wrap;gap:8px;padding:10px 16px 16px}
#mvcrop .row button{border:1px solid var(--line);background:var(--chip);color:var(--fg);border-radius:999px;padding:10px 14px;font:600 13.5px var(--body);cursor:pointer}
#mvcrop .row .p{background:var(--accent);border-color:var(--accent);color:var(--accent-fg,#fff);margin-left:auto}
#mvcrop .row button:disabled{opacity:.45}
#mvcrop small{display:block;color:var(--muted);padding:0 16px;font-size:12px}`;
  document.head.append(css);
  const CAM = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>';

  let dlg, img, bmp = null, S = {x: 0, y: 0, z: 1, min: 1}, key = null;
  function build(){
    dlg = document.createElement('dialog'); dlg.id = 'mvcrop'; dlg.setAttribute('aria-label', 'Cover art');
    dlg.innerHTML = `<div class="hd"><span>Cover art</span><button type="button" data-x="close" aria-label="Close">×</button></div>
      <div class="box" id="mvcbox"><img id="mvcimg" alt=""><div class="ring" aria-hidden="true"></div><div class="empty" id="mvcempty">Tap to choose a photo<br>or drop one here</div></div>
      <small>Drag to move · pinch, scroll or slide to zoom. The circle is what shows on the record.</small>
      <div class="ctl"><span aria-hidden="true">−</span><input type="range" id="mvcz" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><span aria-hidden="true">+</span></div>
      <div class="row"><button type="button" data-x="pick">Choose photo</button><button type="button" data-x="make">Make one</button><button type="button" data-x="rm">Remove</button><button type="button" class="p" data-x="save" disabled>Save</button></div>
      <input type="file" id="mvcfile" accept="image/*" hidden>`;
    document.body.append(dlg); img = $('mvcimg');
    dlg.addEventListener('click', e => { const x = e.target.closest('[data-x]')?.dataset.x; if (e.target.closest('#mvcempty')) return $('mvcfile').click();
      if (x === 'close') dlg.close(); if (x === 'pick') $('mvcfile').click(); if (x === 'save') save(); if (x === 'make') { dlg.close(); g('openCover')?.({song: key}); }
      if (x === 'rm') { dlg.close(); g('writeNote')?.(key, {art: ''}); g('draw')?.(); refresh(); } });
    $('mvcfile').onchange = () => { const f = $('mvcfile').files[0]; $('mvcfile').value = ''; f && load(f); };
    $('mvcz').oninput = e => zoom(+e.target.value);
    const box = $('mvcbox'); let pts = new Map(), last = null, pinch = 0;
    box.addEventListener('pointerdown', e => { if (!bmp) return; box.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; });
    box.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(S.z * d / pinch); pinch = d; return; }
      const sc = box.clientWidth / 1000; S.x += (e.clientX - last[0]) / sc; S.y += (e.clientY - last[1]) / sc; last = [e.clientX, e.clientY]; clamp(); paint(); });
    const up = e => { pts.delete(e.pointerId); pinch = 0; if (pts.size === 1) last = [...pts.values()][0]; };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('wheel', e => { if (!bmp) return; e.preventDefault(); zoom(S.z * (e.deltaY < 0 ? 1.06 : 1 / 1.06)); }, {passive: false});
    box.addEventListener('dragover', e => e.preventDefault());
    box.addEventListener('drop', e => { e.preventDefault(); const f = [...e.dataTransfer.files].find(f => /^image\//.test(f.type)); f && load(f); });
  }
  // work in a 1000×1000 frame; the photo always covers it
  function clamp(){ const w = bmp.width * S.min * S.z, h = bmp.height * S.min * S.z; S.x = Math.min(0, Math.max(1000 - w, S.x)); S.y = Math.min(0, Math.max(1000 - h, S.y)); }
  function zoom(z){ if (!bmp) return; z = Math.max(1, Math.min(4, z)); const c = 500, k = z / S.z; S.x = c - (c - S.x) * k; S.y = c - (c - S.y) * k; S.z = z; $('mvcz').value = z; clamp(); paint(); }
  function paint(){ const sc = $('mvcbox').clientWidth / 1000, m = S.min * S.z * sc; img.style.width = bmp.width + 'px'; img.style.height = bmp.height + 'px'; img.style.transform = `translate(${S.x * sc}px,${S.y * sc}px) scale(${m})`; }
  async function load(file){
    try { bmp = await createImageBitmap(file); } catch (_) { g('toast')?.('That picture couldn’t be opened. Try a JPG or PNG.'); return; }
    img.src = URL.createObjectURL(file); $('mvcempty').hidden = true;
    S.min = 1000 / Math.min(bmp.width, bmp.height); S.z = 1; $('mvcz').value = 1;
    S.x = (1000 - bmp.width * S.min) / 2; S.y = (1000 - bmp.height * S.min) / 2; paint();
    dlg.querySelector('[data-x=save]').disabled = false;
  }
  async function save(){
    if (!bmp || !key) return; const c = Object.assign(document.createElement('canvas'), {width: 1200, height: 1200}), f = 1.2, m = S.min * S.z * f;
    c.getContext('2d').drawImage(bmp, S.x * f, S.y * f, bmp.width * m, bmp.height * m);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)); dlg.close();
    await g('setArt')?.({song: key}, blob);
  }
  function refresh(){ setTimeout(() => { try { window.mvNpRefresh?.(); g('fillArt')?.(); window.__mvMiniReset?.(); } catch (_) {} }, 200); }
  // any new cover (from here, the Artwork menu or a drop on the list) shows on the big record straight away
  const hook = setInterval(() => { const f = g('setArt'); if (typeof f !== 'function' || f.mvWrapped) return; clearInterval(hook); const w = async (...a) => { const r = await f(...a); refresh(); return r; }; w.mvWrapped = true; window.setArt = w; }, 500);
  window.mvCoverArt = (k, file) => {
    key = k || g('nowKey'); if (!key) return; if (!dlg) build();
    bmp = null; img.removeAttribute('src'); img.style.transform = ''; $('mvcempty').hidden = false; dlg.querySelector('[data-x=save]').disabled = true;
    const s = g('songs')?.get(key); dlg.querySelector('.hd span').textContent = 'Cover art' + (s ? ' · ' + (s.plate || s.title) : '');
    dlg.querySelector('[data-x=rm]').hidden = !(g('noteOf')?.(key) || {}).art;
    dlg.showModal(); if (file) load(file);
  };
  // a camera button on the big record, and drop a picture straight on it
  function addCam(){
    const w = document.querySelector('#npart .mvdwrap'); if (!w || w.querySelector('.mvcam')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mvcam'; b.innerHTML = CAM; b.title = 'Change cover art'; b.setAttribute('aria-label', 'Change cover art');
    b.addEventListener('pointerdown', e => e.stopPropagation(), true); b.onclick = e => { e.stopPropagation(); window.mvCoverArt(); };
    w.append(b);
    w.addEventListener('dragover', e => { if ([...e.dataTransfer.items].some(i => i.type.startsWith('image/'))) { e.preventDefault(); w.classList.add('mvdrop'); } });
    w.addEventListener('dragleave', () => w.classList.remove('mvdrop'));
    w.addEventListener('drop', e => { const f = [...e.dataTransfer.files].find(f => /^image\//.test(f.type)); w.classList.remove('mvdrop'); if (f) { e.preventDefault(); e.stopPropagation(); window.mvCoverArt(null, f); } });
  }
  new MutationObserver(() => { clearTimeout(addCam.t); addCam.t = setTimeout(addCam, 80); }).observe(document.documentElement, {childList: true, subtree: true});
})();
