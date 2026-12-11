/* Maj Vault / Maj Clients: a calmer screen. Hides cards, badges and lines that repeat what's already shown elsewhere.
   Copyright (c) 2026 Adil Majarali. All rights reserved. */
(() => {
  'use strict';
  const s = document.createElement('style'); s.textContent = `
/* the "connected and empty" card, the stats/activity card and the lyrics-index line (Flagged / Needs work live in the filters and search) */
#banner .banner,#stats,#lyrstat{display:none!important}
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
