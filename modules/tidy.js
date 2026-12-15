/* Maj Vault / Maj Clients: a calmer screen. Hides cards, badges and lines that repeat what's already shown elsewhere.
   Copyright (c) 2026 Adil Majarali. All rights reserved. */
(() => {
  'use strict';
  const s = document.createElement('style'); s.textContent = `
/* the "connected and empty" card, the stats/activity card and the lyrics-index line (Flagged / Needs work live in the filters and search) */
#banner .banner,#stats,#lyrstat{display:none!important}
/* speed: the browser skips laying out and painting song rows that are off screen */
.list>.song:not(.open):not(.playing){content-visibility:auto;contain-intrinsic-size:auto 66px}
/* import lives in the search/command list now ("Import Gmail-only songs") */
#impbtn{display:none!important}
/* song rows: no Gmail envelope, no "not bounced yet" (that's the filter chip) */
.song .head .badges .srci,.song .head .t .b.g{display:none!important}
/* versions: no "Gmail" badge, no "latest" (it's the last one), no "plays on tap" (the star says it) */
.vmeta .b.g,.vmeta .b.v,.vmeta .b.mainb{display:none!important}
/* an open song already shows its cover as the big record: drop the small duplicate in the name row */
.song .head[aria-expanded="true"] .art.row{display:none!important}
/* empty / unknown counts on the song tabs */
.stab .n.mvnone{display:none}
/* the background-work line only on the computer */
@media (max-width:640px){.bgsum{display:none!important}}
.mv-merged{font-size:11px;padding:3px 9px}
label:has(#paccord){display:none!important}
/* keyboard focus you can see, on everything added on top of the app */
:where(#crm,#mvcrop,#ptrimrow,#mvcf,#mvclist,#mvmini,#ptrim,.lcb,.lci,.lcs,.mvcam,.mvcb,.mv-merged,#ptrimmenu) :focus-visible,:where(#mvmini,.lcb,.mvcam,.mv-merged,#ptrimbtn):focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:8px}
/* big enough to hit with a thumb */
.lcb{min-height:30px;min-width:34px;justify-content:center}
#mvclist .mvc-x,#mvclist .mvc-tm{min-height:30px;display:inline-grid;place-items:center}
.lc .x{min-width:28px;min-height:28px;display:inline-grid;place-items:center}
@media (prefers-reduced-motion:reduce){.mvcb,.lc,.mvcb.out{animation:none!important}#lfbody .lfl .lcs{transition:none}}`;
  document.head.append(s);
  const clean = () => {
    for (const n of document.querySelectorAll('.stab .n')) n.classList.toggle('mvnone', !/[1-9]/.test(n.textContent));
    for (const b of document.querySelectorAll('.vmeta .b')) if (/ · (MP3|WAV|M4A|AIFF?|FLAC)$/i.test(b.textContent)) b.textContent = b.textContent.replace(/ · (MP3|WAV|M4A|AIFF?|FLAC)$/i, '');
    for (const b of document.querySelectorAll('.mv-merged')) if (!b.dataset.t) { b.dataset.t = 1; b.textContent = 'Split names'; }
  };
  new MutationObserver(() => { clearTimeout(clean.t); clean.t = setTimeout(clean, 60); }).observe(document.documentElement, {childList: true, subtree: true});
})();
/* Google says "too many requests": the app waits and retries by itself — say so instead of failing */
addEventListener('mv-busy', e => {
  const s = Math.ceil((e.detail?.wait || 0) / 1000), note = document.getElementById('sendnote');
  const msg = `Google is busy, trying again in ${s}s…`;
  if (note && note.offsetParent) note.textContent = msg; else if (e.detail?.send) { try { (0, eval)('toast')(msg); } catch (_) {} }
});
/* search by date: "december", "dec 2025", "dec 12", "2025-11", "11/12", "today", "yesterday", "this week",
   "last month", "this year", "2024", "since march", "before 2025". Any version made or sent in that window counts. */
(() => {
  const MON = ['january','february','march','april','may','june','july','august','september','october','november','december'];
  const monOf = w => { w = w.replace(/\.$/, ''); if (w === 'may') return 4; if (w.length < 3) return -1;
    const i = MON.findIndex(m => m.startsWith(w) && (w.length >= 3) && (w === m || w === m.slice(0, 3) || (w.length >= 4 && m.startsWith(w)) || w === 'sept'));
    return w === 'sept' ? 8 : i; };
  const D = (y, m, d) => new Date(y, m, d);
  const fmtM = d => d.toLocaleDateString(undefined, {month: 'short', year: 'numeric'});
  const fmtD = d => d.toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'});
  const yr = s => { const n = +s; return s.length === 2 ? 2000 + n : n; };
  const okY = y => y >= 2000 && y <= 2099;

  function parse(q){
    const now = new Date(), Y = now.getFullYear(), M = now.getMonth(), d0 = D(Y, M, now.getDate());
    let s = ' ' + q.replace(/[,]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const ranges = [], labels = [];
    const take = (re, fn) => { s = s.replace(re, (...m) => { const r = fn(...m); if (!r) return m[0]; ranges.push(r); labels.push(r[2]); return ' '; }); };
    const day = 864e5;
    // relative words
    take(/ (today) /, () => [d0, new Date(+d0 + day), 'today']);
    take(/ (yesterday) /, () => [new Date(+d0 - day), d0, 'yesterday']);
    take(/ (this|last) week /, (_, w) => { const st = new Date(+d0 - ((d0.getDay() + 6) % 7) * day); const a = w === 'this' ? st : new Date(+st - 7 * day); return [a, new Date(+a + 7 * day), w + ' week']; });
    take(/ (this|last) month /, (_, w) => { const a = w === 'this' ? D(Y, M, 1) : D(Y, M - 1, 1); return [a, D(a.getFullYear(), a.getMonth() + 1, 1), fmtM(a)]; });
    take(/ (this|last) year /, (_, w) => { const y = w === 'this' ? Y : Y - 1; return [D(y, 0, 1), D(y + 1, 0, 1), String(y)]; });
    take(/ (?:past|last) (\d{1,3}) (day|week|month)s? /, (_, n, u) => { const a = u === 'day' ? new Date(+d0 - (n - 1) * day) : u === 'week' ? new Date(+d0 - 7 * n * day) : D(Y, M - +n, now.getDate());
      return [a, new Date(+d0 + day), `past ${n} ${u}${n > 1 ? 's' : ''}`]; });
    // ISO dates
    take(/ (\d{4})-(\d{1,2})-(\d{1,2}) /, (_, y, m, d) => { const a = D(+y, m - 1, +d); return [a, new Date(+a + day), fmtD(a)]; });
    take(/ (\d{4})-(\d{1,2}) /, (_, y, m) => okY(+y) && m >= 1 && m <= 12 ? [D(+y, m - 1, 1), D(+y, +m, 1), fmtM(D(+y, m - 1, 1))] : null);
    // 11/12/2025, 11/12/25, 11/12 (month/day)
    take(/ (\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))? /, (_, m, d, y) => { if (m > 12 || d > 31) return null; let yy = y ? yr(y) : Y; let a = D(yy, m - 1, +d); if (!y && a > now) a = D(yy - 1, m - 1, +d); return [a, new Date(+a + day), fmtD(a)]; });
    // month names: "dec 12 2025", "12 dec 2025", "dec 2025", "dec 12", "december"
    take(/ ([a-z]{3,9}\.?) (\d{1,2})(?:st|nd|rd|th)? (\d{4}|'\d{2}) /, (_, w, d, y) => { const m = monOf(w); if (m < 0 || d > 31) return null; const a = D(yr(y.replace("'", '')), m, +d); return [a, new Date(+a + day), fmtD(a)]; });
    take(/ (\d{1,2})(?:st|nd|rd|th)? ([a-z]{3,9}\.?) (\d{4}) /, (_, d, w, y) => { const m = monOf(w); if (m < 0 || d > 31) return null; const a = D(+y, m, +d); return [a, new Date(+a + day), fmtD(a)]; });
    take(/ ([a-z]{3,9}\.?) (\d{4}|'\d{2}) /, (_, w, y) => { const m = monOf(w), yy = yr(y.replace("'", '')); if (m < 0 || !okY(yy)) return null; return [D(yy, m, 1), D(yy, m + 1, 1), fmtM(D(yy, m, 1))]; });
    take(/ ([a-z]{3,9}\.?) (\d{1,2})(?:st|nd|rd|th)? /, (_, w, d) => { const m = monOf(w); if (m < 0 || +d > 31 || +d < 1) return null; let a = D(Y, m, +d); if (a > now) a = D(Y - 1, m, +d); return [a, new Date(+a + day), fmtD(a)]; });
    take(/ (\d{1,2})(?:st|nd|rd|th)? ([a-z]{3,9}) /, (_, d, w) => { const m = monOf(w); if (m < 0 || +d > 31 || +d < 1 || w === 'may') return null; let a = D(Y, m, +d); if (a > now) a = D(Y - 1, m, +d); return [a, new Date(+a + day), fmtD(a)]; });
    // "since march", "before 2025", "after nov"
    take(/ (since|after|before) ([a-z]{3,9}|\d{4}) /, (_, k, w) => { let a; const m = monOf(w);
      if (/^\d{4}$/.test(w)) a = k === 'after' ? D(+w + 1, 0, 1) : D(+w, 0, 1); else if (m >= 0 && w !== 'may') { a = D(Y, m, 1); if (a > now) a = D(Y - 1, m, 1); if (k === 'after') a = D(a.getFullYear(), m + 1, 1); } else return null;
      return k === 'before' ? [D(1990, 0, 1), a, 'before ' + (/^\d/.test(w) ? w : fmtM(a))] : [a, D(2100, 0, 1), (k === 'after' ? 'after ' : 'since ') + (/^\d/.test(w) ? w : fmtM(a))]; });
    // a month on its own (any year): "december", "nov" (not "may", which is a normal word)
    const monthOnly = [];
    s = s.replace(/(?<= )([a-z]{3,9})(?= )/g, (all, w) => { const m = monOf(w); if (m < 0 || w === 'may' || (w.length < 4 && !/^(jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)$/.test(w)) || (w.length > 3 && !MON[m].startsWith(w))) return all;
      monthOnly.push(m); labels.push(MON[m][0].toUpperCase() + MON[m].slice(1)); return ''; });
    // a year on its own: 2019 … 2099 also still matches song names with that number
    let yearOnly = null;
    s = s.replace(/(?<= )(20[1-9]\d)(?= )/, (all, y) => { yearOnly = +y; labels.push(y); return ''; });
    if (!ranges.length && !monthOnly.length && yearOnly == null) return null;
    const cache = new WeakMap();
    const vd = v => { if (!v.date) return null; let d = cache.get(v); if (d === undefined) { d = new Date(v.date); if (isNaN(d)) d = null; cache.set(v, d); } return d; };
    const test = song => (song.versions || []).some(v => { const d = vd(v); if (!d) return false;
      if (!ranges.every(([a, b]) => d >= a && d < b)) return false;
      if (monthOnly.length && !monthOnly.includes(d.getMonth())) return false;
      if (yearOnly != null && d.getFullYear() !== yearOnly) return false;
      return true; }) || (yearOnly != null && !ranges.length && !monthOnly.length && (song.hay || '').includes(String(yearOnly)));
    return {rest: s.replace(/\s+/g, ' ').trim(), test, label: labels.join(' · ')};
  }
  window.mvDateQ = q => { try { return parse(q) || {rest: q}; } catch (e) { return {rest: q}; } };
})();
