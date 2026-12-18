/* Maj Vault / Maj Clients: fold songs that are really the same song.
   "Maj - Feel The Love", "Maj - Feel The Love extended", "Cici Spirit Maj - Feel The Love" → one song, three versions.
   Copyright (c) 2026 Adil Majarali. All rights reserved. */
(() => {
  'use strict';
  const g = n => { try { return (0, eval)(n); } catch (_) { return undefined; } };
  const MON = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/;
  const GEN = new Set(['beat', 'beats', 'song', 'idea', 'hook', 'verse', 'freestyle', 'snippet', 'intro', 'outro', 'track', 'untitled', 'new', 'test', 'vocals', 'vox', 'demo', 'session', 'ref', 'mix', 'master', 'audio', 'recording', 'voice', 'memo']);
  const NOMERGE = 'mv-nomerge';
  const blocked = () => { try { return new Set(JSON.parse(localStorage.getItem(NOMERGE) || '[]')); } catch (_) { return new Set(); } };

  // the song's own name, without who's on it ("kla x maj mr sicko" → "mr sicko")
  function titleWords(k){
    const t = k.split(' '), idx = t.map((w, i) => ['x', 'maj', 'ft', 'feat', 'w'].includes(w) ? i : -1).filter(i => i >= 0);
    const rest = idx.length ? (t.slice(idx[idx.length - 1] + 1).length ? t.slice(idx[idx.length - 1] + 1) : t.slice(0, idx[0])) : t;
    return rest.filter(w => w !== 'x' && w !== 'maj');
  }
  function hasTitle(k){
    if (MON.test(k)) return false;                 // date-named songs ("MAJ - JAN 12") stay apart on purpose
    const t = titleWords(k), s = t.join('');
    if (t.length === 1 && GEN.has(t[0])) return false;
    return s.length >= 5 || (t.length >= 2 && s.length >= 4);
  }
  function lev(a, b){
    if (Math.abs(a.length - b.length) > 2) return 9;
    let p = Array.from({length: b.length + 1}, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[b.length];
  }

  // your answers to "same song?" questions: {pairs: [[keyA, keyB]], no: ["keyA>keyB"]}
  const joinsDoc = () => { const d = g('notes')?.get?.('joins'); return d && typeof d === 'object' ? d : {pairs: [], no: []}; };
  window.mvJoinsDoc = joinsDoc;
  // Maj Vault only: "Needs a look" is for songs that carry Maj's name. Files that are only there because they sit in
  // his Drive (no "maj" anywhere in the song or file names) go to "Not mine", where he can look once more and clear them.
  // Songs he cleared from "Not mine" are left out of the app altogether (saved with his notes on every device).
  const OWN = /maj(?!or|est|ority)|lil\s*m\s*aj/i;
  function tidyRoles(songs){
    if (g('CLIENTS')) return;
    const cleared = new Set((g('notes')?.get?.('cleared') || {}).keys || []);
    for (const [k, s] of [...songs]) {
      if (cleared.has(k.slice(k.indexOf('|') + 1)) && (k.startsWith('hidden|') || k.startsWith('review|'))) { songs.delete(k); continue; }
      if (!k.startsWith('review|')) continue;
      if (OWN.test(s.title) || s.versions.some(v => OWN.test(v.name || '') || OWN.test(v.session || '') || OWN.test(v.mergedFrom || ''))) continue;
      const nk = 'hidden|' + k.slice(7);
      songs.delete(k); s.role = 'hidden'; s.autoNotMine = true;
      const t = songs.get(nk); if (t) t.versions.push(...s.versions); else songs.set(nk, s);
    }
  }
  window.mvClearNotMine = async keys => {
    const notes = g('notes'), ndb = g('ndb'), uid = g('uid');
    const d = Object.assign({keys: []}, notes?.get?.('cleared') || {});
    d.keys = [...new Set([...d.keys, ...keys])]; d.updated = new Date().toISOString();
    notes?.set?.('cleared', d);
    try { g('buildModel')(); g('draw')(); } catch (_) {}
    try { if (ndb && uid) Promise.resolve(ndb.collection('data/users/' + uid).doc('cleared').set(d)).catch(() => {}); } catch (_) {}
  };
  window.mvMergeLog = [];
  window.mvRegroup = function(){
    const songs = g('songs'), notes = g('notes'); if (!songs || songs.size < 2) return;
    const no = blocked(), byRole = new Map();
    for (const k of songs.keys()) { const i = k.indexOf('|'), role = k.slice(0, i); (byRole.get(role) || byRole.set(role, []).get(role)).push(k.slice(i + 1)); }
    const parent = new Map(), find = k => { while (parent.has(k)) k = parent.get(k); return k; };
    const weight = k => { const n = notes?.get?.(k); return (n ? 10 : 0) - k.length / 100; };   // keep the key that has your notes, else the shortest
    const link = (a, b) => { a = find(a); b = find(b); if (a === b || no.has(a + '>' + b) || no.has(b + '>' + a)) return; const [keep, drop] = weight(a) >= weight(b) ? [a, b] : [b, a]; parent.set(drop, keep); };
    for (const [role, keys] of byRole) {
      const ks = [...new Set(keys)].sort((a, b) => a.length - b.length);
      for (const a of ks) {
        if (!a || !hasTitle(a)) continue;
        const pre = [], suf = [];
        for (const b of ks) { if (b === a || b.length <= a.length) continue; if (b.startsWith(a + ' ')) pre.push(b); else if (b.endsWith(' ' + a)) suf.push(b); }
        if (pre.length >= 3) continue;           // a name lots of songs start with is an artist/prefix, not one song
        for (const b of pre) { if (!MON.test(b.slice(a.length))) link(role + '|' + a, role + '|' + b); }
        if (titleWords(a).length >= 2) for (const b of suf) { if (!MON.test(b.slice(0, -a.length))) link(role + '|' + a, role + '|' + b); }
      }
      // iTunes-style track numbers: "01 maj lost in lies" is "maj lost in lies"
      const byKey = new Set(ks);
      for (const k of ks) { const m = k.match(/^0?\d{1,2} (.{4,})$/); if (m && byKey.has(m[1])) link(role + '|' + m[1], role + '|' + k); }
      // typos: long names one or two letters apart ("gonz lez" / "gonza lez")
      const long = ks.filter(k => k.length >= 14 && hasTitle(k));
      for (let i = 0; i < long.length; i++) for (let j = i + 1; j < long.length; j++) {
        const a = long[i], b = long[j]; if (b.length - a.length > 2) break;
        if (lev(a, b) <= (a.length >= 24 ? 2 : 1) && a.replace(/\D/g, '') === b.replace(/\D/g, '')) link(role + '|' + a, role + '|' + b);
      }
    }
    // songs you told the app are the same song (saved with your notes, so every device agrees)
    for (const [a, b] of (joinsDoc().pairs || [])) if (songs.has(a) && songs.has(b)) link(a, b);
    for (const drop of parent.keys()) {
      const keep = find(drop), s = songs.get(drop), t = songs.get(keep); if (!s || !t) continue;
      for (const v of s.versions) { v.mergedFrom = s.title; t.versions.push(v); }
      window.mvMergeLog.push({keep, drop, from: s.title, into: t.title});
      songs.delete(drop);
    }
    tidyRoles(songs);
  };
  // undo for one song: split the names that were folded in (remembered on this device)
  window.mvUnmerge = function(keep){
    const log = window.mvMergeLog.filter(m => m.keep === keep);
    try { const s = blocked(); log.forEach(m => s.add(m.keep + '>' + m.drop)); localStorage.setItem(NOMERGE, JSON.stringify([...s])); } catch (_) {}
    return log.length;
  };
})();
(() => {
  // a small "Split" chip on songs that were folded together, in case one shouldn't be
  const css = document.createElement('style'); css.textContent = '.mv-merged{border:1px dashed var(--line);background:none;color:var(--muted);border-radius:999px;padding:4px 10px;font:500 12px var(--body);cursor:pointer;margin-left:6px}.mv-merged:hover{color:var(--fg);border-color:var(--accent)}'; document.head.append(css);
  const add = () => { for (const o of document.querySelectorAll('.org2[data-org]')) { if (o.querySelector('.mv-merged')) continue; const k = o.dataset.org, n = (window.mvMergeLog || []).filter(m => m.keep === k); if (!n.length) continue;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mv-merged'; b.textContent = `Split names`; b.title = 'Joined because the names match: ' + n.map(m => '“' + m.from + '”').join(', ') + '. Tap to keep them as separate songs.';
    b.onclick = e => { e.stopPropagation(); if (!confirm(`Keep these as separate songs?\n\n${n.map(m => '• ' + m.from).join('\n')}`)) return; window.mvUnmerge(k); location.reload(); };
    const slot = o.querySelector('.o2chips, .o2mid') || o; slot.append(b); } };
  new MutationObserver(() => { clearTimeout(add.t); add.t = setTimeout(add, 150); }).observe(document.documentElement, {childList: true, subtree: true});
})();
(() => {
  // lyrics: a thin quick transcript (a few lines) gets a deeper second pass once
  window.mvThin = x => !!x && x.src === 'groq' && !x.deep && !x.none && (x.l?.length || 0) < 8;
  // before transcribing, lean the audio towards the voice: cut the 808/kick rumble and the hi-hat fizz
  window.mvVoxFocus = async a => {
    try {
      const ac = new OfflineAudioContext(1, a.length, 16000), b = ac.createBuffer(1, a.length, 16000); b.copyToChannel(a, 0);
      const s = ac.createBufferSource(); s.buffer = b;
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 140; hp.Q.value = 0.7;
      const hp2 = ac.createBiquadFilter(); hp2.type = 'highpass'; hp2.frequency.value = 140; hp2.Q.value = 0.7;
      const pk = ac.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2500; pk.gain.value = 3; pk.Q.value = 0.8;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
      s.connect(hp).connect(hp2).connect(pk).connect(lp).connect(ac.destination); s.start();
      const o = (await ac.startRendering()).getChannelData(0);
      let pk2 = 0; for (let i = 0; i < o.length; i++) { const v = Math.abs(o[i]); if (v > pk2) pk2 = v; }
      if (pk2 > 0) { const gn = 0.89 / pk2; for (let i = 0; i < o.length; i++) o[i] *= gn; }
      return o;
    } catch (_) { return a; }
  };
})();
/* "Same song?" review: names that only differ by words like copy / high / low / slowed / v2 / dry / acapella.
   The app never joins these on its own: it asks, and remembers your answer on every device. */
(() => {
  'use strict';
  const g = n => { try { return (0, eval)(n); } catch (_) { return undefined; } };
  const NOISE = new Set(('copy hi hii high low lo slowed slow sped up speed reverb edit edited new final version ver alt demo ref rough mix mixed ' +
    'master mastered mstr clean dirty extended ext short radio acapella acca accapella acappella instrumental inst dry vox vocals vocal beat take ' +
    'recovered normal bounce export main og original updated old fixed end send pass ft feat with w maj lil x the a').split(' '));
  const core = k => {
    const t = k.split('|').slice(1).join('|').toLowerCase().replace(/\([^)]*\)/g, ' ').split(/[^a-z0-9]+/)
      .filter(w => w && !NOISE.has(w) && !/^v?\d+$|^\d+(st|nd|rd|th|x)$|^[+-]\d+/.test(w));
    return t.join(' ');
  };
  const pairKey = (a, b) => (a < b ? a + '>' + b : b + '>' + a);
  function candidates(){
    const songs = g('songs'); if (!songs) return [];
    const d = window.mvJoinsDoc ? window.mvJoinsDoc() : {pairs: [], no: []};
    const no = new Set(d.no || []), by = new Map();
    for (const [k, s] of songs) {
      const role = k.slice(0, k.indexOf('|')), c = core(k);
      if (c.replace(/ /g, '').length < 3) continue;
      if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/.test(c)) continue;   // date-named songs
      const key = role + '#' + c; (by.get(key) || by.set(key, []).get(key)).push(k);
    }
    const out = [];
    for (const ks of by.values()) {
      if (ks.length < 2 || ks.length > 6) continue;        // big piles are generic names, not one song
      const [first, ...rest] = ks;
      for (const k of rest) if (!no.has(pairKey(first, k))) out.push([first, k]);
    }
    return out;
  }
  async function save(d){
    const notes = g('notes'), ndb = g('ndb'), uid = g('uid');
    d.updated = new Date().toISOString();
    notes?.set?.('joins', d);
    try { g('buildModel')(); g('draw')(); } catch (_) {}
    try { if (ndb && uid) Promise.resolve(ndb.collection('data/users/' + uid).doc('joins').set(d)).catch(() => {}); } catch (_) {}
  }
  const css = document.createElement('style');
  css.textContent = `#mvsame{border:1px solid var(--line);background:var(--card,transparent);color:var(--fg);border-radius:999px;padding:6px 12px;font:600 12px var(--body,inherit);cursor:pointer}
#mvsame[hidden]{display:none}
#mvsamed{border:0;border-radius:18px;padding:0;max-width:560px;width:calc(100% - 24px);background:var(--bg,#111);color:var(--fg,#eee)}
#mvsamed::backdrop{background:rgba(0,0,0,.5)}
#mvsamed header{display:flex;justify-content:space-between;align-items:center;padding:16px 18px 8px}
#mvsamed h2{font:600 17px var(--body,inherit);margin:0}
#mvsamed p.lead{margin:0 18px 10px;color:var(--muted);font-size:13px}
#mvsamed ul{list-style:none;margin:0;padding:0 12px 14px;max-height:65vh;overflow:auto;display:grid;gap:8px}
#mvsamed li{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:8px}
#mvsamed .nm{font:500 14px var(--body,inherit);overflow-wrap:anywhere;display:flex;align-items:center;gap:10px}
#mvsamed .nm span{flex:1;min-width:0}
#mvsamed .pl{flex:none;width:36px;height:36px;border-radius:50%;border:1px solid var(--line);background:none;color:var(--fg);cursor:pointer;display:grid;place-items:center;padding:0}
#mvsamed .pl svg{width:14px;height:14px;fill:currentColor}
#mvsamed .pl[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#000)}
#mvsamed .nm small{color:var(--muted);font-weight:400}
#mvsamed .acts{display:flex;gap:8px}
#mvsamed .acts button,#mvsamed .x{border:1px solid var(--line);background:none;color:var(--fg);border-radius:999px;padding:7px 14px;font:600 13px var(--body,inherit);cursor:pointer}
#mvsamed .acts .yes{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#000)}`;
  document.head.append(css);
  function render(dlg){
    const songs = g('songs'), list = candidates(), esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
    const playing = k => { const a = document.getElementById('audio'); return a && !a.paused && g('nowKey') === k; };
    const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 5v14l12-7z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
    const name = k => { const s = songs.get(k); if (!s) return esc(k); const on = playing(k);
      return `<button class="pl" type="button" data-play="${esc(k)}" aria-pressed="${on}" aria-label="${on ? 'Pause' : 'Play'} ${esc(s.title)}">${on ? PAUSE : PLAY}</button><span>${esc(s.title)} <small>· ${s.versions.length} version${s.versions.length === 1 ? '' : 's'}</small></span>`; };
    dlg.innerHTML = `<header><h2>Same song?</h2><button class="x" type="button" data-close>Done</button></header>
      <p class="lead">${list.length ? 'These names only differ by words like copy, high, low, slowed or v2. Join the ones that are one song; its versions stay, just under one name.' : 'Nothing left to check.'}</p>
      <ul>${list.map(([a, b], i) => `<li data-i="${i}"><div class="nm">${name(a)}</div><div class="nm">${name(b)}</div>
        <div class="acts"><button class="yes" type="button" data-yes>Same song</button><button type="button" data-no>Different songs</button></div></li>`).join('')}</ul>`;
    dlg._list = list;
  }
  function open(){
    let dlg = document.getElementById('mvsamed');
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'mvsamed'; document.body.append(dlg);
      dlg.addEventListener('click', async e => {
        if (e.target === dlg || e.target.closest('[data-close]')) return dlg.close();
        const pb = e.target.closest('[data-play]');
        if (pb) {   // listen to either one right here, to hear if they're the same song
          const k = pb.dataset.play, s = g('songs')?.get(k), a = document.getElementById('audio');
          if (a && g('nowKey') === k) { a.paused ? a.play() : a.pause(); }
          else if (s) { const v = (g('mainVersion') && g('mainVersion')(k, s)) || s.versions[0]; try { await g('play')(v, 0, k); } catch (_) {} }
          setTimeout(() => render(dlg), 150); return;
        }
        const li = e.target.closest('li[data-i]'); if (!li) return;
        const [a, b] = dlg._list[+li.dataset.i], d = JSON.parse(JSON.stringify(window.mvJoinsDoc()));
        d.pairs = d.pairs || []; d.no = d.no || [];
        if (e.target.closest('[data-yes]')) d.pairs.push([a, b]); else if (e.target.closest('[data-no]')) d.no.push(pairKey(a, b)); else return;
        await save(d); render(dlg); paint();
      });
    }
    render(dlg); dlg.showModal();
  }
  function paint(){
    let b = document.getElementById('mvsame');
    const n = candidates().length;
    if (!b) {
      const host = document.querySelector('.bar') || document.querySelector('header'); if (!host) return;
      b = document.createElement('button'); b.id = 'mvsame'; b.type = 'button'; b.onclick = open; host.append(b);
    }
    b.hidden = !n; const t = `${n} possible same song${n === 1 ? '' : 's'}`; if (b.textContent !== t) b.textContent = t;
  }
  window.mvSameSongs = {candidates, open};
  let t = 0;
  new MutationObserver(() => { clearTimeout(t); t = setTimeout(paint, 400); }).observe(document.documentElement, {childList: true, subtree: false});
  setInterval(paint, 5000);
})();
/* "Not mine" tab: one button to clear everything listed (after you've looked through it). Files stay where they are;
   they just stop showing in the app. */
(() => {
  'use strict';
  const g = n => { try { return (0, eval)(n); } catch (_) { return undefined; } };
  const css = document.createElement('style');
  css.textContent = `#mvclearbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;margin:8px 0 12px;border:1px solid var(--line);border-radius:14px}
#mvclearbar p{margin:0;color:var(--muted);font-size:13px;line-height:1.4}
#mvclearbar button{flex:none;border:0;border-radius:999px;padding:9px 16px;font:600 13px var(--body,inherit);background:var(--accent);color:var(--on-accent,#000);cursor:pointer}`;
  document.head.append(css);
  function paint(){
    const out = document.getElementById('out'); if (!out || g('CLIENTS')) return;
    let bar = document.getElementById('mvclearbar');
    const songs = g('songs'), on = g('tab') === 'hidden' && songs;
    const keys = on ? [...songs.keys()].filter(k => k.startsWith('hidden|')).map(k => k.slice(7)) : [];
    if (!on || !keys.length) { bar?.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'mvclearbar'; }
    if (bar.nextElementSibling !== out) out.before(bar);
    const n = keys.length, txt = `${n} song${n === 1 ? '' : 's'} without your name. Look through them, then clear them from the app. The files themselves stay where they are.`;
    if (bar.dataset.n !== String(n)) {
      bar.dataset.n = n;
      bar.innerHTML = `<p></p><button type="button">Clear all ${n}</button>`;
      bar.querySelector('p').textContent = txt;
      bar.querySelector('button').onclick = () => { if (confirm(`Clear these ${n} songs from Maj Vault? The files aren't deleted, and anything new that comes in still shows up.`)) window.mvClearNotMine(keys); };
    }
  }
  let t = 0;
  new MutationObserver(() => { clearTimeout(t); t = setTimeout(paint, 200); }).observe(document.documentElement, {childList: true, subtree: true});
})();
