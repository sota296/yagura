/* 動き。中身を読む、押されたら応える、返事待ち表を1分ごとに読む */
{
  const $ = (s) => document.querySelector(s), dlg = $('#dlg'), box = $('#dlg .in'), wide = matchMedia('(min-width:980px)');
  const HOUR = 36e5;
  const tid = (u) => (String(u).match(/thread=(cmsg_\w+)/) || [])[1] || '';
  // この端末だけの小さな覚え書き。使えなくても画面は動く
  const mem = { get(k) { try { return JSON.parse(localStorage.getItem('yagura-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('yagura-' + k, JSON.stringify(v)); } catch { /* 覚えられなくても動く */ } } };
  const clock = (t) => { const j = new Date(+t + 9 * HOUR); return `${j.getUTCHours()}:${String(j.getUTCMinutes()).padStart(2, '0')}`; };
  const day = (t) => { const j = new Date(+t + 9 * HOUR); return `${j.getUTCMonth() + 1}/${j.getUTCDate()} ${clock(t)}`; };

  const M = {
    D: null, S: {}, src: 'wait', replies: [], repliesAt: null, moved: {}, fresh: {},
    /** そのプロジェクトを最後に開いてから何日たったか */
    away: (p) => { const v = mem.get('viewed') || {}; return v[p] ? Math.floor((Date.now() - v[p]) / (24 * HOUR)) : 0; },
    pj: null,
    st: 'queue',
    room: (k) => `https://claude.ai/code/project/${Src.rooms()[k]}`,
    owner: (r) => M.D.items.find((i) => tid(i.url) === r.th)?.project,
    // 返事を開いてから30分は印を出す。送ったかは分からないので、札も数も消さない
    seen(r) { const o = (mem.get('opened') || {})[r.th]; return o && o.ask === r.ask && Date.now() - o.t < HOUR / 2 ? `${clock(o.t)} に開きました。送ると、数分で消えます` : ''; },
  };
  let tab = 'home', shown = null;
  const reply = (r, th) => ({ ...r, th, url: `${M.room('hq')}?thread=${th}` });

  /** 前に見たときの中身と比べる。1時間以上あけて開いたら、新しい回として数える */
  function look() {
    if (document.visibilityState === 'hidden') return;
    const now = Date.now(), cur = Object.fromEntries(M.D.items.map((i) => [i.id, [i.stage, i.where]])), logs = Object.fromEntries(Object.entries(M.S).map(([k, p]) => [k, (p.log || []).length])), m = mem.get('seen') || { base: null, cur, logs, last: now };
    if (now - m.last > HOUR) { m.base = m.cur; m.was = m.logs; }
    M.fresh = m.was ? Object.fromEntries(Object.keys(logs).map((k) => [k, Math.max(0, logs[k] - (m.was[k] ?? 0))])) : {};
    M.moved = m.base ? Object.fromEntries(Object.keys(cur).filter((k) => String(m.base[k]) !== String(cur[k])).map((k) => [k, 1])) : {};
    mem.set('seen', { base: m.base, was: m.was, cur, logs, last: now });
  }
  function head() {
    const big = wide.matches || tab === 'home' ? (M.src !== 'wait' && M.replies.length ? `返事待ち ${M.replies.length}` : document.title) : View.TABS.find((t) => t[0] === tab)[1], at = Math.min(new Date(M.D.updated), M.repliesAt ? new Date(M.repliesAt) : Infinity), old = Date.now() - at > 36 * HOUR;
    $('h1').textContent = $('#mini').textContent = big;
    // ふだんは何も書かない。中身が古いときだけ知らせる
    $('#sum').textContent = old ? `更新が止まっています（${day(at)} の中身）` : '';
  }
  // 帯は作り直さない（すべる丸と、はねる印を止めないため）。変わったときの数字だけ差しかえる
  function nav() {
    const n = $('nav'), fresh = document.createElement('nav'); fresh.innerHTML = View.nav(M, tab);
    if (!n.children.length) n.innerHTML = fresh.innerHTML;
    else fresh.querySelectorAll('button').forEach((b, i) => { const o = n.querySelectorAll('button')[i], a = o.querySelector('em'), c = b.querySelector('em'); if (a?.outerHTML !== c?.outerHTML) { a?.remove(); if (c) { o.append(c); Fx.pop(c); } } });
    n.style.setProperty('--at', View.TABS.findIndex((t) => t[0] === tab)); }
  function draw() {
    const x = $('.deck')?.scrollLeft || 0;
    $('#view').innerHTML = wide.matches ? View.wide(M) : View.page(M, tab); nav(); head();
    const d = $('.deck'); if (d) { d.scrollLeft = x; d.addEventListener('scroll', dots, { passive: true }); dots(); }
    if (dlg.open && shown) { const open = [...box.querySelectorAll('details')].map((e) => e.open), h = View.sheet(M, shown.p, shown.i, shown.seg); if (h) { const y = box.scrollTop; box.innerHTML = h; box.firstChild.classList.remove('fill'); box.querySelectorAll('details').forEach((e, i) => { e.open = open[i] ?? e.open; }); box.scrollTop = y; } else shut(); }
  }
  function dots() { const d = $('.deck'), i = Math.round(d.scrollLeft / Math.max(1, (d.scrollWidth - d.clientWidth) / Math.max(1, d.children.length - 1))) || 0; document.querySelectorAll('.dots i').forEach((e, k) => e.classList.toggle('on', k === i)); }

  const viewed = (ids) => { const v = mem.get('viewed') || {}; for (const [id, always] of ids) if (always || !v[id]) v[id] = Date.now(); mem.set('viewed', v); };
  function open(what) { shown = what; viewed([[what.p, 1]]); box.innerHTML = View.sheet(M, what.p, what.i); box.style.transform = ''; box.scrollTop = 0; dlg.showModal(); Fx.buzz(8); Fx.rise(box); if (what.i) box.querySelector('details[open]')?.scrollIntoView({ block: 'center' }); }
  let closing = false;
  function shut() { if (!dlg.open || closing) return; closing = true; Fx.fall(box, () => { closing = false; dlg.close(); shown = null; box.style.transform = ''; }); }
  Fx.pull(dlg, '.bar', box, shut); dlg.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });

  function mark(th) {
    const r = M.replies.find((x) => x.th === th); if (!r) return;
    const now = Date.now(), m = mem.get('opened') || {}; for (const k in m) if (now - m[k].t > HOUR / 2) delete m[k];
    m[th] = { t: now, ask: r.ask }; mem.set('opened', m); document.querySelectorAll('[data-sent]').forEach((e) => { if (e.dataset.sent === th) e.textContent = M.seen(r); });
  }
  /** 横に並んだ面を切りかえる。行けなければ false */
  const pressed = (l) => l.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  function toSeg(i, peek) {
    const l = [...box.querySelectorAll('[data-seg]')], was = pressed(l); if (i < 0 || i >= l.length || i === was) return false; if (peek) return true;
    shown.seg = l[i].dataset.seg; shown.i = null; l[i].parentElement.style.setProperty('--at', i); l.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    box.querySelectorAll('[data-pane]').forEach((e) => { e.hidden = e.dataset.pane !== shown.seg; if (!e.hidden) Fx.slide(e, Math.sign(i - was)); }); box.scrollTop = 0; return true;
  }
  function toStage(i, peek) {
    const was = View.STAGES.indexOf(M.st); if (i < 0 || i >= View.STAGES.length || i === was) return false; if (peek) return true;
    M.st = View.STAGES[i]; document.querySelectorAll('[data-st]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.st === M.st)); const e = $('.pane'); e.innerHTML = View.pane(M); Fx.slide(e, Math.sign(i - was)); return true;
  }
  function toProject(i, peek) {
    const l = [...document.querySelectorAll('[data-pj]')], was = pressed(l); if (i < 0 || i >= l.length || i === was) return false; if (peek) return true;
    M.pj = l[i].dataset.pj; const box_ = document.createElement('div'); box_.innerHTML = View.past(M);
    const e = $('.hpane'); e.innerHTML = box_.querySelector('.hpane').innerHTML; l.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    l[i].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); Fx.slide(e, Math.sign(i - was)); if (!wide.matches) scrollTo(0, 0); return true;
  }
  Fx.swipe(dlg, '.panes', (way, peek) => toSeg(pressed([...box.querySelectorAll('[data-seg]')]) + way, peek));
  Fx.swipe($('#view'), '.pane,.hpane,.path~.pane', (way, peek) => ($('.hpane') && !wide.matches ? toProject(pressed([...document.querySelectorAll('[data-pj]')]) + way, peek) : toStage(View.STAGES.indexOf(M.st) + way, peek)));
  document.addEventListener('click', (e) => {
    const at = (s) => e.target.closest(s), t = at('[data-tab]'), p = at('[data-p]'), c = at('a');
    const s = at('[data-seg]'), st = at('[data-st]'), pj = at('[data-pj]');
    if (s) { if (toSeg([...box.querySelectorAll('[data-seg]')].indexOf(s))) Fx.buzz(8); }
    else if (st) { if (toStage(View.STAGES.indexOf(st.dataset.st))) Fx.buzz(8); }
    else if (pj) { if (toProject([...document.querySelectorAll('[data-pj]')].indexOf(pj))) Fx.buzz(8); }
    else if (t) {
      const ids = View.TABS.map((x) => x[0]), way = Math.sign(ids.indexOf(t.dataset.tab) - ids.indexOf(tab)); if (!way) { scrollTo({ top: 0, behavior: 'smooth' }); return Fx.pop(t.querySelector('svg')); }
      tab = t.dataset.tab; if (Src.hash) history.replaceState(null, '', '#' + tab); $('nav').style.setProperty('--at', ids.indexOf(tab)); $('nav').querySelectorAll('button').forEach((b) => (b === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
      Fx.buzz(8); Fx.pop(t.querySelector('svg')); draw(); scrollTo(0, 0); Fx.slide($('#view'), way);
    } else if (p) open({ p: p.dataset.p, i: p.dataset.i });
    else if (c) { if (c.dataset.th) mark(c.dataset.th); Fx.buzz(8); }
    else if (at('[data-close]') || e.target === dlg) shut();
    else if (at('summary')) Fx.buzz(8);
  });
  // 大きな題が隠れたら、上の帯に小さく出す
  new IntersectionObserver(([x]) => $('#mini').classList.toggle('on', !x.isIntersecting)).observe($('h1'));
  // ホーム画面から開くと、画面の下が外にはみ出して帯が隠れることがある。見えていない高さを測り、その分だけ上げる
  new IntersectionObserver((l) => { const r = l[l.length - 1], lost = r.isIntersecting ? innerHeight - r.intersectionRect.bottom : 0; document.documentElement.style.setProperty('--cut', `${lost > 2 && lost < 160 ? Math.ceil(lost) : 0}px`); }, { threshold: Array.from({ length: 101 }, (_, i) => i / 100) }).observe($('#edge'));
  const pick = () => { if (!Src.hash) return; const h = location.hash.slice(1); if (View.TABS.some((t) => t[0] === h)) tab = h; };
  addEventListener('hashchange', () => { pick(); if (M.D) draw(); }); wide.addEventListener('change', () => M.D && draw());

  /** 「返事待ち表」の行を直す。形が違えば null */
  function fromTable(v) {
    const n = +v?.[0]?.[1], at = v?.[0]?.[3], rows = v?.slice(2, 2 + n);
    if (v?.[0]?.[0] !== '件数' || !Number.isInteger(n) || rows.length !== n || !/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(at || '') || rows.some((c) => !/^cmsg_\w+$/.test(c[1]) || !c[3])) return null;
    return { at: at.replace(' ', 'T') + ':00+09:00', replies: rows.map((c) => reply({ title: c[3].replace(/^【Mac(操作|起動)】\s*/, ''), mac: (c[3].match(/^【Mac(操作|起動)】/) || [])[1], about: c[4], ask: c[5], rec: c[6], how: c[7] }, c[1])) };
  }
  // 読めなかったときは、前の控えを出す
  const old = () => { if (M.src !== 'wait') return; M.src = 'old'; M.replies = (M.D.replies || []).map((r) => reply(r, tid(r.url))); draw(); };
  /** 返事待ち表が届いたとき。中身が同じなら描き直さない */
  function table(v) {
    const t = fromTable(v); if (!t) return old();
    const was = M.src === 'table' ? M.replies.length : 0, same = M.src === 'table' && JSON.stringify(t.replies) === JSON.stringify(M.replies);
    M.src = 'table'; M.replies = t.replies; M.repliesAt = t.at; if (same) head(); else draw(); if (was && !t.replies.length) Fx.party();
  }
  let first = true;
  function board(d, story) {
    M.D = d; M.S = story || {}; viewed(d.items.map((i) => [i.project, 0])); if (first) pick(); look(); draw();
    if (first) Fx.stagger(document.querySelectorAll('.tile,#view .row')); first = false;
  }
  document.addEventListener('visibilitychange', () => { if (M.D && document.visibilityState === 'visible') { look(); draw(); } });
  Src.start({ board, table, old, fail: (t) => { if (!M.D) $('#view').innerHTML = `<p class="list empty">${t || '中身を読みこめませんでした。開き直してください。'}</p>`; } });
}
