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
    details: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>')
  };

  const css = `
/* ---------- full-screen order: record, title, waveform, controls, buttons, comments, settings ---------- */
.dock.np .npgrab{order:0}.dock.np .npart{order:1}.dock.np .seek{order:2}.dock.np #ptrimrow{order:3}
.dock.np .prow{order:4}.dock.np #npacts{order:5}.dock.np #mvcf{order:6}.dock.np #mvclist{order:7}.dock.np .pextra{order:8}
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
    // Playback
    const spd = document.createElement('div'); spd.className = 'r spd';
    const top = document.createElement('div'); top.className = 'top'; top.append(textSpan('Speed', 'Slower is lower, faster is higher, like a tape'), vso);
    spd.append(top, vpre, vsr);
    if (vpre) { const n = vpre.querySelector('[data-vs="1"]'); if (n) n.textContent = '1×'; }
    const playback = grp('Playback', [switchRow('Play the next song by itself', 'When this one ends', auto), spd, switchRow('Keep the pitch', 'Change speed without changing how high it sounds', pitch)]);
    playback.id = 'npg-speed';
    // Versions
    const vr = row('', textSpan('Jump to another version', 'Same spot in the song'), cmp);
    const one = () => { const n = cmp ? cmp.options.length : 0, s = vr.querySelector('small'); if (s) s.textContent = n > 1 ? 'Same spot in the song' : 'This song has only one version so far'; if (cmp) cmp.hidden = n <= 1; };
    if (cmp) new MutationObserver(one).observe(cmp, {childList: true}); setTimeout(one, 0);
    const versions = grp('Versions', [vr]); versions.id = 'npg-versions';
    // Loop
    T(pla, 'Start here'); T(plb, 'End here'); T(plx, 'Stop looping');
    const loop = grp('Loop a part', [row('btns', pla, plb, plx, plt)]); loop.id = 'npg-loop';
    // Notes
    T(mail, 'Email my comments'); T(copy, 'Copy my comments');
    const notes = grp('Share comments', [row('btns', mail, copy)]);
    // More
    if (pickL) T(pickL, 'Add a song from this phone');
    T(viz, 'Moving bars'); T(dl, 'Download');
    const more = grp('More', [row('btns', pickL, viz, dl)]);
    const hold = document.createElement('div'); hold.hidden = true; for (const k of keep) if (k) hold.append(k); if (pick) hold.append(pick);
    px.innerHTML = ''; px.classList.add('mvset');
    px.append(playback, versions, loop, notes, more);
    if (kbh) { T(kbh, 'Keyboard: Space plays · arrows skip 10 s · N and P change song · V next version · L loop'); px.append(kbh); }
    if (cv) px.append(cv);
    px.append(hold);
    // keep the speed choice highlighted
    const mark = () => { const r = parseFloat(vsr?.value || '1'); vpre?.querySelectorAll('[data-vs]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.vs - r) < 0.004))); };
    vsr?.addEventListener('input', mark); vpre?.addEventListener('click', () => setTimeout(mark, 30)); $('audio')?.addEventListener('ratechange', mark); mark();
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
