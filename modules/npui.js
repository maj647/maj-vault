/* Maj Vault / Maj Clients: a simpler, clearer full-screen player.
   Same features, laid out the way people expect: record, title, waveform, play controls, a row of plain
   labelled buttons, comments, then settings in tidy groups with on/off switches.
   Copyright (c) 2026 Adil Majarali. All rights reserved. */
(() => {
  'use strict';
  const g = n => { try { return (0, eval)(n); } catch (_) { return undefined; } };
  const $ = id => document.getElementById(id);
  const svg = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    lyrics: svg('<path d="M4 6h16M4 11h16M4 16h10"/>'),
    speed: svg('<path d="M12 20a8 8 0 1 1 8-8"/><path d="M12 12l4-3"/>'),
    loop: svg('<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>'),
    versions: svg('<rect x="3" y="7" width="13" height="13" rx="3"/><path d="M8 4h9a4 4 0 0 1 4 4v9"/>'),
    trim: svg('<circle cx="6" cy="6" r="2.6"/><circle cx="6" cy="18" r="2.6"/><path d="M8.2 7.5 20 17M8.2 16.5 20 7"/>'),
    details: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    share: svg('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
    dl: svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')
  };

  const css = `
/* ---------- full-screen order: record, title, waveform, controls, buttons, comments, settings ---------- */
.dock.np .npgrab{order:0}.dock.np .npart{order:1}.dock.np .seek{order:2}.dock.np #ptrimrow{order:3}
.dock.np .prow{order:4}.dock.np #npacts{order:5}.dock.np .npspeed{order:5;margin:4px 0 0}
.dock:not(.np) .npspeed{display:none}.dock.np #mvcf{order:6}.dock.np #mvclist{order:7}.dock.np .pextra{order:8}
.dock.np .player{gap:10px!important}
/* waveform full width, times underneath in the corners */
.dock.np .seek{display:grid!important;grid-template-columns:1fr 1fr!important;grid-template-areas:"bar bar" "cur dur";row-gap:4px!important;column-gap:0!important}
.dock.np .seek #pbar{grid-area:bar}.dock.np .seek #tcur{grid-area:cur;justify-self:start}.dock.np .seek #tdur{grid-area:dur;justify-self:end}
.dock.np .seek #ptrimbtn{display:none}
.dock.np .seek .tm{font:500 12px var(--body);font-variant-numeric:tabular-nums;color:var(--muted);min-width:0}
/* play controls: one centred row, nothing extra in it */
.dock.np .prow{display:grid!important;grid-template-columns:repeat(5,auto);justify-content:center;align-items:center;column-gap:clamp(10px,5vw,28px);row-gap:6px}
.dock.np .prow .pmeta{grid-column:1/-1;grid-row:1;text-align:center}
.dock.np .prow #pback{grid-column:1;grid-row:2}.dock.np .prow #pprev{grid-column:2;grid-row:2}.dock.np .prow #pplay{grid-column:3;grid-row:2}
.dock.np .prow #pnext{grid-column:4;grid-row:2}.dock.np .prow #pfwd{grid-column:5;grid-row:2}
.dock.np .prow #presume{grid-column:1/-1;grid-row:3;justify-self:center}
.dock.np .prow #plyrb,.dock.np .prow #pfind,.dock.np .prow #pmore,.dock.np .prow #pclose,.dock.np .prow #pspd{display:none!important}
.dock.np .prow .pbtn{background:none;border:0;color:var(--fg);font:600 15px var(--body);min-width:48px;height:48px;border-radius:50%}
.dock.np .prow #pprev,.dock.np .prow #pnext{font-size:22px}
.dock.np .prow #pback,.dock.np .prow #pfwd{color:var(--muted);font-size:14px}
.dock.np .prow #pplay{width:72px;height:72px;min-width:72px;background:var(--fg);color:var(--bg);font-size:26px;box-shadow:0 10px 30px -12px rgb(0 0 0/.7)}
.dock.np .upnext{font-size:12.5px;color:var(--muted)}
/* the buttons row: a picture and a plain word for each thing you can do */
#npacts{display:none}
.dock.np #npacts{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:6px 0 4px}
#npacts button{all:unset;cursor:pointer;display:grid;justify-items:center;gap:5px;padding:8px 2px;border-radius:14px;color:var(--fg);font:500 11.5px var(--body);text-align:center}
#npacts button:hover{background:var(--accent-soft)}
#npacts button[aria-pressed="true"]{color:var(--accent)}
#npacts button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#npacts .ic{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--chip)}
/* ---------- settings: grouped like a phone's settings app ---------- */
.pextra.mvset{display:flex;flex-direction:column;gap:14px;padding-top:6px}
.mvgrp h4{margin:0 0 6px 4px;font:600 15px var(--body);color:var(--fg)}
.mvgrp .card{background:var(--panel);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.mvgrp .r{display:flex;align-items:center;gap:12px;min-height:48px;padding:8px 14px;border-top:1px solid var(--line);font:500 14.5px var(--body);color:var(--fg)}
.mvgrp .r:first-child{border-top:0}
.mvgrp .r > span:first-child{flex:1;min-width:0}
.mvgrp .r small{display:block;color:var(--muted);font-size:12.5px;font-weight:400;margin-top:1px}
.mvgrp .r.btns{flex-wrap:wrap;gap:8px}
.mvgrp .r.btns button,.mvgrp .r.btns label.btn{all:unset;cursor:pointer;padding:9px 14px;border-radius:999px;background:var(--chip);color:var(--fg);font:600 13.5px var(--body)}
.mvgrp .r.btns button:hover,.mvgrp .r.btns label.btn:hover{background:var(--accent-soft)}
.mvgrp .r.btns button:focus-visible,.mvgrp .r.btns label.btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.mvgrp .r.btns button[hidden]{display:none}
.mvgrp .r.btns .note{flex-basis:100%;color:var(--muted);font-size:12.5px}
/* on/off switches */
.mvgrp input.mvsw{appearance:none;-webkit-appearance:none;flex:none;width:50px;height:30px;border-radius:15px;background:var(--line);position:relative;cursor:pointer;transition:background .18s;margin:0}
.mvgrp input.mvsw::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgb(0 0 0/.35);transition:transform .18s}
.mvgrp input.mvsw:checked{background:var(--accent)}
.mvgrp input.mvsw:checked::after{transform:translateX(20px)}
.mvgrp input.mvsw:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
/* speed: big value, simple choices, fine slider */
.mvgrp .spd{display:block;padding:12px 14px}
.mvgrp .spd .top{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px}
.mvgrp .spd output{font:650 17px var(--body);font-variant-numeric:tabular-nums}
.mvgrp .vpre{display:grid!important;grid-template-columns:repeat(7,1fr);background:var(--chip);border-radius:12px;padding:3px;gap:2px;margin:0 0 12px}
.mvgrp .vpre .chip{all:unset;cursor:pointer;text-align:center;padding:8px 0;border-radius:9px;font:600 12.5px var(--body);color:var(--fg)}
.mvgrp .vpre .chip.on,.mvgrp .vpre .chip[aria-pressed="true"]{background:var(--fg);color:var(--bg)}
.mvgrp .vpre .chip:focus-visible{outline:2px solid var(--accent)}
/* share or download the song at the speed you set: one row at the bottom of the Speed and tempo card */
.mvgrp .r.spx{flex-wrap:wrap;row-gap:8px}
.mvgrp .r.spx[hidden]{display:none}
.mvgrp .spx select{all:unset;cursor:pointer;padding:8px 26px 8px 12px;border-radius:999px;background:var(--chip) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23999' stroke-width='1.6'/%3E%3C/svg%3E") no-repeat right 10px center;font:600 13px var(--body);color:var(--fg)}
.mvgrp .spx .popbtn{padding:8px 12px;border-radius:999px;background:var(--chip);font:600 13px var(--body);color:var(--fg);gap:4px}
.mvgrp .spx .ib{all:unset;cursor:pointer;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--chip);color:var(--fg);flex:none}
.mvgrp .spx .ib.pri{background:var(--fg);color:var(--bg)}
.mvgrp .spx .ib svg{width:20px;height:20px}
.mvgrp .spx .ib:hover{background:var(--accent-soft);color:var(--fg)}
.mvgrp .spx .ib:focus-visible,.mvgrp .spx select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.mvgrp .spx .ib:disabled{opacity:.45;cursor:default}
.mvgrp .spx #vxst{flex-basis:100%;color:var(--muted);font-size:12.5px}
.mvgrp input[type=range]{width:100%;accent-color:var(--accent)}
.mvgrp select{flex:none;max-width:55%;background:var(--chip);color:var(--fg);border:0;border-radius:10px;padding:9px 12px;font:500 14px var(--body)}
.pextra.mvset .kbh{color:var(--muted);font-size:12px;padding:0 4px}
@media (max-width:640px){.pextra.mvset .kbh{display:none}}
.pextra.mvset #pmkl{display:none}
.pextra.mvset canvas#viz{border-radius:14px}
/* dates under the title: plain words, no tiny all-caps code-style labels */
.npdates small{font:500 12px var(--body)!important;letter-spacing:0!important;text-transform:none!important}
.dock.np .npsub{color:var(--muted);font-size:13px}`;

  const T = (el, txt) => { if (el) el.textContent = txt; };
  function grp(title, rows){
    const w = document.createElement('section'); w.className = 'mvgrp';
    w.innerHTML = `<h4>${title}</h4><div class="card"></div>`;
    for (const r of rows) if (r) w.querySelector('.card').append(r);
    return w;
  }
  function row(cls, ...kids){ const r = document.createElement('div'); r.className = 'r' + (cls ? ' ' + cls : ''); for (const k of kids) if (k) r.append(k); return r; }
  function switchRow(text, sub, input){
    if (!input) return null;
    const l = document.createElement('label'); l.className = 'r';
    const s = document.createElement('span'); s.innerHTML = text + (sub ? `<small>${sub}</small>` : '');
    input.classList.add('mvsw'); input.setAttribute('role', 'switch'); l.append(s, input); return l;
  }
  const textSpan = (t, sub) => { const s = document.createElement('span'); s.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); return s; };

  function rebuildSettings(){
    const px = $('pextra'); if (!px || px.classList.contains('mvset')) return;
    const auto = $('pauto'), pitch = $('vkp'), cmp = $('pcmp'), vsr = $('vsr'), vso = $('vso'), vpre = px.querySelector('.vpre');
    const pla = $('pla'), plb = $('plb'), plx = $('plx'), plt = $('plt'), mail = px.querySelector('[data-mailnotes]'), copy = px.querySelector('[data-copynotes]');
    const pick = $('pick'), pickL = px.querySelector('label[for="pick"]'), viz = $('vizbtn'), dl = $('pdl'), kbh = px.querySelector('.kbh'), cv = $('viz');
    const keep = [$('pmkt'), $('pmka'), $('pmkl'), $('paccord')?.closest('label')];
    // Speed and tempo, two simple sliders.
    //   Speed = varispeed: slower is lower, faster is higher, like a tape (the default).
    //   Tempo = slower or faster at the same pitch.
    // The app has one rate plus a "keep the pitch" flag, so moving one slider puts the other back to 1×.
    const vkp = pitch;
    const setApp = (rate, keep) => {
      if (vkp && vkp.checked !== keep) { vkp.checked = keep; vkp.dispatchEvent(new Event('change', {bubbles: true})); }
      if (vsr) { vsr.value = rate; vsr.dispatchEvent(new Event('input', {bubbles: true})); }
    };
    const slider = (label, sub, cls) => {
      const box = document.createElement('div'); box.className = 'r spd ' + cls;
      const top = document.createElement('div'); top.className = 'top';
      const out = document.createElement('output'); top.append(textSpan(label, sub), out);
      const r = document.createElement('input'); r.type = 'range'; r.min = '0.5'; r.max = '1.5'; r.step = '0.01'; r.value = '1'; r.setAttribute('aria-label', label);
      box.append(top, r); return {box, out, r};
    };
    const sp = slider('Speed', 'Slower is lower, faster is higher, like a tape', 'sp');
    const tp = slider('Tempo', 'Slower or faster, same pitch', 'tp');
    if (vpre) { const n = vpre.querySelector('[data-vs="1"]'); if (n) n.textContent = '1×'; sp.box.insertBefore(vpre, sp.r); }
    // the preset buttons now live outside the settings panel, so they set the speed themselves
    if (vpre) vpre.addEventListener('click', e => { const b = e.target.closest('[data-vs]'); if (!b) return; e.stopPropagation(); setApp(+b.dataset.vs, false); showRates(); });
    sp.r.addEventListener('input', () => setApp(+sp.r.value, false));
    tp.r.addEventListener('input', () => setApp(+tp.r.value, true));
    const fmt = (v, st) => v.toFixed(2) + '×' + (st && Math.abs(v - 1) > 0.004 ? ` · ${Math.log2(v) * 12 >= 0 ? '+' : ''}${(Math.log2(v) * 12).toFixed(1)} st` : '');
    const showRates = () => {
      const rate = parseFloat(vsr?.value || '1'), keep = !!vkp?.checked;
      const s = keep ? 1 : rate, tt = keep ? rate : 1;
      if (document.activeElement !== sp.r) sp.r.value = s; if (document.activeElement !== tp.r) tp.r.value = tt;
      sp.out.textContent = fmt(s, true); tp.out.textContent = fmt(tt, false);
      vpre?.querySelectorAll('[data-vs]').forEach(b => b.setAttribute('aria-pressed', String(!keep && Math.abs(+b.dataset.vs - rate) < 0.004)));
    };
    vsr?.addEventListener('input', showRates); vkp?.addEventListener('change', showRates); $('audio')?.addEventListener('ratechange', showRates);
    // keep the pitch is off unless you're using the tempo slider
    if (vkp?.checked && Math.abs(parseFloat(vsr?.value || '1') - 1) < 0.004) setApp(1, false);
    setTimeout(showRates, 0);
    // Share or download the song at this speed (the app's "Export at this speed" bar, rebuilt to match)
    const vx = $('vxbar'), vfmt = $('vxfmt'), vdl = $('vxdl'), vsend = $('vxsend'), vst = $('vxst');
    let spx = null;
    if (vx && vfmt && vdl && vsend) {
      const what = document.createElement('span');
      spx = document.createElement('div'); spx.className = 'r spx';
      vfmt.options[0].textContent = 'MP3'; if (vfmt.options[1]) vfmt.options[1].textContent = 'WAV';
      vfmt.title = 'MP3 320 is small and attaches to email. WAV is full quality.';
      vdl.className = 'ib'; vdl.innerHTML = IC.dl; vdl.title = 'Download at this speed'; vdl.setAttribute('aria-label', 'Download at this speed');
      vsend.className = 'ib pri'; vsend.innerHTML = IC.share; vsend.title = 'Share at this speed'; vsend.setAttribute('aria-label', 'Share at this speed');
      const pop = vfmt.nextElementSibling?.classList.contains('popbtn') ? vfmt.nextElementSibling : null;   // the app's pop-up button for the picker
      spx.append(what, vfmt); if (pop) spx.append(pop); spx.append(vdl, vsend); if (vst) spx.append(vst);
      const paint = () => {
        const rate = parseFloat(vsr?.value || '1'), keep = !!vkp?.checked;
        spx.hidden = Math.abs(rate - 1) < 0.004;
        what.innerHTML = `Share at ${rate.toFixed(2)}×<small>${keep ? 'Same pitch' : 'Pitch follows the speed'}, saved as a new version</small>`;
      };
      vsr?.addEventListener('input', paint); vkp?.addEventListener('change', paint); $('audio')?.addEventListener('ratechange', paint); paint();
      vx.remove();
    }
    const playback = grp('Speed and tempo', spx ? [sp.box, tp.box, spx] : [sp.box, tp.box]);
    playback.id = 'npg-speed'; playback.classList.add('npspeed');
    // Versions
    const vr = row('', textSpan('Jump to another version', 'Same spot in the song'), cmp);
    const versions = grp('Versions', [vr]); versions.id = 'npg-versions';
    // only there when the song has more than one version to jump to
    const one = () => { const n = cmp ? cmp.options.length : 0; versions.hidden = n <= 1; const b = $('npacts')?.querySelector('[data-a=versions]'); if (b) b.hidden = n <= 1; };
    if (cmp) new MutationObserver(one).observe(cmp, {childList: true}); setTimeout(one, 0);
    // Loop
    T(pla, 'Start here'); T(plb, 'End here'); T(plx, 'Stop');
    const loop = grp('Loop a part', [row('btns', pla, plb, plx)]); loop.id = 'npg-loop';
    if (plt) keep.push(plt);
    // Notes
    T(mail, 'Email my comments'); T(copy, 'Copy my comments');
    const notes = grp('Share comments', [row('btns', mail, copy)]);
    // More
    if (pickL) T(pickL, 'Add a song from this phone');
    T(viz, 'Moving bars'); T(dl, 'Download');
    const more = grp('More', [row('btns', pickL, viz, dl)]);
    const hold = document.createElement('div'); hold.hidden = true; for (const k of keep) if (k) hold.append(k); if (pick) hold.append(pick);
    if (auto) hold.append(auto); if (vkp) hold.append(vkp); if (vsr) hold.append(vsr); if (vso) hold.append(vso);   // the app still drives these
    px.innerHTML = ''; px.classList.add('mvset');
    px.append(versions, loop, notes, more);
    // speed and tempo sit right under the song buttons, before the meters
    const placeSpeed = () => { const a = $('npacts'); if (a && playback.previousElementSibling !== a) a.after(playback); };
    placeSpeed(); setInterval(placeSpeed, 1500);
    globalAutoplay(auto);
    if (kbh) { T(kbh, 'Keyboard: Space plays · arrows skip 10 s · N and P change song · V next version · L loop'); px.append(kbh); }
    if (cv) px.append(cv);
    px.append(hold);
    // keep the speed choice highlighted
    const mark = () => { const r = parseFloat(vsr?.value || '1'); vpre?.querySelectorAll('[data-vs]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.vs - r) < 0.004))); };
    vsr?.addEventListener('input', mark); vpre?.addEventListener('click', () => setTimeout(mark, 30)); $('audio')?.addEventListener('ratechange', mark); mark();
  }

  // "Play the next song" is one setting for the whole app (on unless you turn it off), in the tools menu
  function globalAutoplay(auto){
    if (!auto || $('mvauto')) return;
    const st = $('status'); if (!st) return;
    const b = document.createElement('button'); b.id = 'mvauto'; b.type = 'button'; b.className = 'kbd'; b.setAttribute('role', 'switch');
    const paint = () => { b.setAttribute('aria-checked', String(auto.checked)); b.textContent = 'Play next song: ' + (auto.checked ? 'On' : 'Off'); };
    b.onclick = () => { auto.checked = !auto.checked; auto.dispatchEvent(new Event('change', {bubbles: true})); paint(); };
    st.append(b); paint();
  }

  function actions(){
    if ($('npacts')) return;
    const box = document.createElement('div'); box.id = 'npacts'; box.setAttribute('role', 'toolbar'); box.setAttribute('aria-label', 'Song tools');
    const items = [
      ['lyrics', 'Lyrics', () => $('plyrb')?.click()],
      ['speed', 'Speed', () => go('npg-speed')],
      ['loop', 'Loop', () => go('npg-loop')],
      ['trim', 'Trim', () => $('ptrimbtn')?.click()],
      ['versions', 'Versions', () => go('npg-versions')],
      ['details', 'Details', () => { window.mvNP?.(false); setTimeout(() => $('pfind')?.click(), 80); }]
    ];
    box.innerHTML = items.map(([k, l]) => `<button type="button" data-a="${k}"><span class="ic">${IC[k]}</span>${l}</button>`).join('');
    box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; items.find(i => i[0] === b.dataset.a)?.[2](); });
    document.querySelector('#player .prow')?.after(box);
    // light up "Trim" while the trim handles are showing (watch only the trim switch, never ourselves)
    const hook = setInterval(() => { const tb = $('ptrimbtn'); if (!tb) return; clearInterval(hook);
      const tr = () => { const b = box.querySelector('[data-a=trim]'), v = String(tb.getAttribute('aria-pressed') === 'true'); if (b && b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); };
      new MutationObserver(tr).observe(tb, {attributes: true, attributeFilter: ['aria-pressed']}); tr(); }, 500);
  }
  function go(id){ const el = $(id); if (!el) return; el.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center'}); el.animate?.([{boxShadow: '0 0 0 3px var(--accent)'}, {boxShadow: '0 0 0 0 transparent'}], {duration: 1200}); }

  // comment pop-ups: at most two at once, so they never bury the song title
  function capBubbles(){ const l = $('mvcl'); if (!l) return; new MutationObserver(() => { const max = $('dock')?.classList.contains('np') ? 1 : 2; while (l.children.length > max) l.firstElementChild.remove(); }).observe(l, {childList: true}); }

  function mount(){
    const s = document.createElement('style'); s.textContent = css; document.head.append(s);
    rebuildSettings(); actions();
    const t = setInterval(() => { if ($('mvcl')) { clearInterval(t); capBubbles(); } }, 500);
  }
  const wait = setInterval(() => { if ($('pextra') && $('player') && g('songs')) { clearInterval(wait); mount(); } }, 400);
})();
