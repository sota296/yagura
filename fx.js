/* 手ざわり。押すと縮んで戻る、下から出る、全部済んだら紙吹雪。考え方は、motion-prompt の 001・002・051・060。 */
window.Fx = (() => {
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const SPRING = 'cubic-bezier(.3,1.7,.5,1)', OUT = 'cubic-bezier(.2,.8,.2,1)';
  const go = (el, frames, opt) => (el && !calm() ? el.animate(frames, opt) : null);

  /* iPhone には、ふるわせる命令がない。隠したスイッチを切りかえて頼む（新しい iOS では効かないことがある） */
  let sw = null;
  const buzz = (n) => {
    try {
      if (navigator.vibrate) return void navigator.vibrate(n);
      if (!sw) {
        sw = document.createElement('label'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; sw.setAttribute('aria-hidden', 'true');
        sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(sw);
      }
      sw.click();
    } catch { /* ふるえなくても動く */ }
  };

  /* 押しているあいだ沈む。すばやく離しても、少しだけ沈んで見えるようにする */
  let held = null, at = 0;
  const up = () => { const b = held; held = null; if (b) setTimeout(() => b.classList.remove('dn'), Math.max(0, 110 - (performance.now() - at))); };
  document.addEventListener('pointerdown', (e) => { const b = e.target.closest('button,a,summary'); if (!b) return; held?.classList.remove('dn'); held = b; at = performance.now(); b.classList.add('dn'); }, true);
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, up, true);

  /** 紙吹雪 */
  function spray(x, y, n, far, colors, ms, fall) {
    if (calm()) return;
    const box = document.querySelector('dialog[open]') || document.body;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'), a = (i / n) * Math.PI * 2 + Math.random(), r = far * (0.4 + Math.random() * 0.8), dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      p.className = 'paper'; p.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % colors.length]}`; box.append(p);
      const end = () => p.remove();
      p.animate([{ transform: 'scale(.4)' }, { transform: `translate(${dx}px,${dy - far * 0.5}px) rotate(${a * 90}deg)`, offset: 0.35, easing: 'ease-in' }, { transform: `translate(${dx * 1.3}px,${dy + fall}px) rotate(${a * 300}deg)`, opacity: 0 }], { duration: ms, easing: OUT, fill: 'forwards' }).finished.then(end, end);
    }
  }

  const go0 = go;
  return {
    buzz,
    /** 開いたとき、順に出る */
    stagger(els) { [...els].slice(0, 14).forEach((e, i) => go(e, [{ transform: 'translateY(18px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 35, fill: 'backwards', easing: OUT })); },
    /** タブが変わったら、進む向きから入る */
    slide(el, way) { go(el, [{ transform: `translateX(${way * 26}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: OUT }); },
    /** 下から出る。動くものは1つだけにする */
    rise(sheet) { go(sheet, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' }); },
    /** 下へしまう */
    fall(sheet, then) { const a = go(sheet, [{ transform: getComputedStyle(sheet).transform }, { transform: 'translateY(105%)' }], { duration: 200, easing: 'cubic-bezier(.4,0,1,.7)' }); if (a) a.finished.then(then, then); else then(); },
    /** 右へしまう */
    outRight(sheet, then) { const a = go(sheet, [{ transform: getComputedStyle(sheet).transform }, { transform: 'translateX(105%)' }], { duration: 200, easing: 'cubic-bezier(.4,0,1,.7)' }); if (a) a.finished.then(then, then); else then(); },
    /** 返事が全部済んだ */
    party() { buzz([15, 60, 25]); spray(innerWidth / 2, innerHeight * 0.3, 44, 170, ['#ffc83d', '#4fd08a', '#ff7a70', '#58b7ff', '#b58cff'], 1500, 420); },
    /** 横に払って切りかえる。指についてきて、離すと次の面が出る。go(向き, 下見) は、行けるなら true */
    swipe(root, sel, go) {
      let el = null, pid = -1, x0 = 0, y0 = 0, dx = 0, t0 = 0, lock = '', ate = 0;
      root.addEventListener('pointerdown', (e) => {
        el = null;
        if (e.pointerType === 'mouse' || (typeof sel === 'string' && e.target.closest('.seg,.bar,.pbar'))) return;
        el = typeof sel === 'function' ? sel(e) : e.target.closest(sel);
        if (!el) return;
        pid = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; lock = ''; t0 = performance.now();
      });
      root.addEventListener('pointermove', (e) => {
        if (!el || e.pointerId !== pid) return; const mx = e.clientX - x0, my = e.clientY - y0;
        if (!lock) { if (Math.hypot(mx, my) < 10) return; lock = Math.abs(mx) > Math.abs(my) * 1.3 ? 'x' : 'y'; if (lock === 'x' && held) { held.classList.remove('dn'); held = null; } }
        if (lock !== 'x') return; dx = mx; el.style.transform = `translateX(${go(Math.sign(-dx), true) ? dx : dx * 0.25}px)`;
      });
      const end = (e) => {
        if (!el || e.pointerId !== pid) return;
        const a = el; el = null; if (lock !== 'x') return; ate = performance.now();
        const t = a.style.transform, way = Math.sign(-dx); a.style.transform = '';
        if (e.type === 'pointerup' && (Math.abs(dx) > 70 || (Math.abs(dx) > 30 && performance.now() - t0 < 250)) && go(way, true)) { buzz(8); go(way); return; }
        go0(a, [{ transform: t }, { transform: 'none' }], { duration: 280, easing: SPRING });
      };
      for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, end);
      root.addEventListener('click', (e) => { if (performance.now() - ate < 300) { e.preventDefault(); e.stopPropagation(); } }, true);
    },
    /** 左端から右へ払って戻る */
    edgeBack(root, sheet, can, back) {
      let on = false, x0 = 0, y0 = 0, dx = 0, t0 = 0, lock = '', ate = 0;
      root.addEventListener('pointerdown', (e) => {
        on = false; if (e.pointerType === 'mouse' || !can()) return;
        const r = sheet.getBoundingClientRect(); if (e.clientX - r.left > 44) return;
        on = true; x0 = e.clientX; y0 = e.clientY; dx = 0; lock = ''; t0 = performance.now();
      });
      root.addEventListener('pointermove', (e) => {
        if (!on) return; const mx = e.clientX - x0, my = e.clientY - y0;
        if (!lock) { if (Math.hypot(mx, my) < 10) return; lock = mx > 0 && mx > Math.abs(my) * 1.2 ? 'x' : 'y'; }
        if (lock !== 'x') return; dx = Math.max(0, mx); sheet.style.transform = `translateX(${dx}px)`;
      });
      const end = (e) => {
        if (!on) return; on = false; if (lock !== 'x') return; ate = performance.now();
        const t = sheet.style.transform;
        if (e.type === 'pointerup' && (dx > 80 || (dx > 36 && performance.now() - t0 < 250))) { buzz(8); back('swipe'); return; }
        sheet.style.transform = ''; if (dx) go0(sheet, [{ transform: t }, { transform: 'none' }], { duration: 280, easing: SPRING });
      };
      for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, end);
      root.addEventListener('click', (e) => { if (performance.now() - ate < 300) { e.preventDefault(); e.stopPropagation(); } }, true);
    },
    /** 一番上にあるとき下へ引くと閉じる（051）。iPhone Safari で効くよう touch で受ける */
    pull(root, scroller, sheet, close) {
      let x0 = 0, y0 = 0, dy = 0, on = false, lock = '', ate = 0, onBar = false;
      const box = () => (typeof scroller === 'function' ? scroller() : scroller);
      const back = () => { const t = sheet.style.transform; sheet.style.transform = ''; if (dy) go(sheet, [{ transform: t }, { transform: 'none' }], { duration: 320, easing: SPRING }); dy = 0; };
      const cancel = () => { if (!on) return; const y = lock === 'y'; on = false; lock = ''; if (y) { ate = performance.now(); back(); } else dy = 0; };
      root.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return cancel();
        if (!sheet.contains(e.target)) { on = false; return; }
        onBar = Boolean(e.target.closest('.bar,.pbar'));
        const s = box();
        if (!onBar && s && s.scrollTop > 0) { on = false; return; }
        const t = e.touches[0]; on = true; x0 = t.clientX; y0 = t.clientY; dy = 0; lock = '';
      }, { passive: true });
      root.addEventListener('touchmove', (e) => {
        if (!on) return;
        if (e.touches.length !== 1) return cancel();
        if (lock === 'x') return;
        const t = e.touches[0], mx = t.clientX - x0, my = t.clientY - y0;
        if (!lock) {
          const s = box();
          if (!onBar && s && s.scrollTop > 0) { lock = 'x'; return; }
          if (my > 0 && my > Math.abs(mx)) e.preventDefault();
          if (Math.hypot(mx, my) < 8) return;
          lock = my > 0 && my > Math.abs(mx) * 1.2 ? 'y' : 'x';
          if (lock !== 'y') return;
          if (held) { held.classList.remove('dn'); held = null; }
        }
        e.preventDefault();
        dy = Math.max(0, my); sheet.style.transform = `translateY(${dy}px)`;
      }, { passive: false });
      root.addEventListener('touchend', (e) => {
        if (!on || e.touches.length) return;
        on = false;
        if (lock !== 'y') { lock = ''; dy = 0; return; }
        lock = ''; ate = performance.now();
        if (dy > 90) { dy = 0; return close(); }
        back();
      }, { passive: true });
      root.addEventListener('touchcancel', cancel, { passive: true });
      root.addEventListener('click', (e) => { if (performance.now() - ate < 300) { e.preventDefault(); e.stopPropagation(); } }, true);
    },
  };
})();
