/* Swipe gestures for the player, the way iOS sheets behave.
   - Full screen: swiping down closes the player only when the swipe STARTS with the page already scrolled to the
     top (or on the grab handle). A swipe that scrolls back up to the top keeps scrolling; it never closes.
   - The player follows your finger while you drag, then decides from where the swipe was heading
     (position plus momentum, Apple's "project the release velocity" rule), not just how far it moved.
   - Direction lock: the first few pixels decide vertical or sideways; sideways drags (scratching the record,
     seeking the waveform) are left alone.
   - Small player bar: a quick or long swipe up opens the full player.
   Copyright (c) 2026 Adil Majarali. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const IGNORE = '#pbar, .seek, .mvdisc, .mvrec, input, select, textarea, .pextra input, .tr-hd, .tr-sel, #mvmeter canvas, .lyrfull';
  const LOCK = 10;                    // px before deciding direction
  const RATE = 0.998;                 // UIScrollView normal deceleration
  const project = v => (v / 1000) * RATE / (1 - RATE);   // px travelled after release at v px/s

  let g = null;                       // the gesture in progress
  const dock = () => $('dock');
  const isNP = () => dock()?.classList.contains('np');
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setY(y, anim){
    const d = dock(); if (!d) return;
    d.style.transition = anim ? `transform ${reduce() ? 0 : .32}s cubic-bezier(.2,.9,.25,1)` : 'none';
    d.style.transform = y ? `translateY(${y}px)` : '';
  }

  function start(e){
    const d = dock(); if (!d || e.touches.length !== 1) { g = null; return; }
    const t = e.target, np = isNP();
    const onGrab = !!t.closest('.npgrab');
    if (!onGrab && t.closest(IGNORE)) { g = null; return; }
    const touch = e.touches[0];
    g = {np, onGrab, x0: touch.clientX, y0: touch.clientY, atTop: d.scrollTop <= 0, axis: null, pts: [[touch.clientY, e.timeStamp]], dy: 0, active: false};
  }

  function move(e){
    if (!g) return;
    const touch = e.touches[0], dx = touch.clientX - g.x0, dy = touch.clientY - g.y0;
    g.pts.push([touch.clientY, e.timeStamp]); if (g.pts.length > 8) g.pts.shift();
    if (!g.axis) {
      if (Math.hypot(dx, dy) < LOCK) return;
      g.axis = Math.abs(dy) > Math.abs(dx) * 1.2 ? 'y' : 'x';
      if (g.axis === 'x') { g = null; return; }
      if (g.np) {
        // only a downward swipe that began at the top (or on the handle) can move the sheet
        g.active = dy > 0 && (g.onGrab || g.atTop);
        if (!g.active) { g = null; return; }   // normal scrolling
      } else {
        g.active = dy < 0;                       // small bar: swipe up to open
        if (!g.active) { g = null; return; }
      }
    }
    if (!g.active) return;
    if (e.cancelable) e.preventDefault();       // we own this drag: no page scroll or bounce
    g.dy = dy;
    if (g.np) setY(Math.max(0, dy), false);
  }

  function end(e){
    if (!g || !g.active) { g = null; return; }
    const pts = g.pts, now = e.timeStamp;
    const recent = pts.filter(p => now - p[1] < 120);
    const a = recent[0] || pts[0], b = pts[pts.length - 1];
    const v = b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) * 1000 : 0;   // px per second, + is down
    const h = innerHeight;
    if (g.np) {
      const landing = g.dy + project(v);
      const close = landing > h * 0.35 && v > -200;
      if (close) {
        setY(h, true);
        setTimeout(() => { window.mvNP?.(false); setY(0, false); }, reduce() ? 0 : 300);
      } else setY(0, true);
    } else {
      const landing = -g.dy - project(v);
      if (landing > 90 || v < -500) window.mvNP?.(true);
    }
    g = null;
  }

  function cancel(){ if (g && g.np && g.active) setY(0, true); g = null; }

  function hook(){
    const d = dock(); if (!d || d.dataset.sheet) return;
    d.dataset.sheet = 1;
    d.addEventListener('touchstart', start, {passive: true});
    d.addEventListener('touchmove', move, {passive: false});
    d.addEventListener('touchend', end, {passive: true});
    d.addEventListener('touchcancel', cancel, {passive: true});
    window.mvSheet = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
  new MutationObserver(() => { if (!dock()?.dataset.sheet) hook(); }).observe(document.body, {childList: true});
})();
