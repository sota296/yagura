/* 描くところ。中身（D）を受け取って、文字列の HTML を返すだけ。押したときの動きは app.js */
window.View = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  /** 言葉の途中で行が変わらないよう、切れてよい所にだけ印を入れる（助詞や閉じかっこは前につける） */
  const seg = window.Intl?.Segmenter && new Intl.Segmenter('ja', { granularity: 'word' });
  const jp = (s) => {
    if (!seg) return esc(s);
    const out = [];
    for (const { segment: w } of seg.segment(String(s ?? ''))) { const l = out.length - 1; if (l >= 0 && (/^([\u3041-\u309fー]|[、。」』）】・？！…○〜～\s]+|られ[るた]|れ[るた]|せる|させる|中|度|用|的|版)$/.test(w) || (/^[\u3041-\u309fー]{2}$/.test(w) && !/[のをがはにとで]$/.test(out[l])) || /[「『（【〜～]$/.test(out[l]))) out[l] += w; else out.push(w); }
    return out.map(esc).join('<wbr>');
  };
  const g = (p) => `<svg class="g" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const go = g('<path d="m9 5 7 7-7 7"/>'), backIc = g('<path d="m15 5-7 7 7 7"/>');
  const goCh = go.replace('class="g"', 'class="g ch"');
  const dn = g('<path d="m4 8.5 8 7 8-7"/>').replace('class="g"', 'class="g ch"');
  const cross = g('<path d="M6 6l12 12M18 6 6 18"/>'), tick = g('<path d="M5 12.500l4.500 4.500L19 7.500"/>');

  // 段階の言葉（AGENTS.md「開発で使う言葉」）
  const W = { idea: '構想', plan: '企画', queue: '待機', later: '待機', build: '開発', verify: '検証', live: '稼働', hold: '保留', stop: '中止' };
  const STEP = { idea: 1, plan: 2, later: 3, queue: 3, build: 4, verify: 5, live: 6 };
  const LEAD = ['live', 'verify', 'build', 'queue', 'plan', 'later', 'idea', 'hold', 'stop'];
  const G = {
    screen: '<rect x="6" y="2.500" width="12" height="19" rx="3"/><path d="M9.500 7h5M9.500 11h5M11 18h2"/>',
    route: '<circle cx="6" cy="18.500" r="2.500"/><circle cx="18" cy="5.500" r="2.500"/><path d="M8.500 18.500H15a3.250 3.250 0 0 0 0-6.500H9a3.250 3.250 0 0 1 0-6.500h6.500"/>',
    tower: '<path d="M4 8.500 12 3l8 5.500zM6.500 8.500V13h11V8.500M8.500 13 6.500 21M15.500 13l2 8M8 17.500h8"/>',
    chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8.500 9h7M8.500 12h4"/>',
    slides: '<path d="M3 4h18M5 4v11h14V4M12 15v3M8.500 21l3.500-3 3.500 3"/><path d="m9 11 2.500-2.500 2 1.500L16 7.500"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12 18 6"/>',
    bulb: '<path d="M9 18h6M10 21h4M7.500 13.500a6 6 0 1 1 9 0c-1 1.100-1.500 1.900-1.500 3H9c0-1.100-.5-1.900-1.500-3z"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/>',
    gear: '<path d="M14.500 6.500a4 4 0 0 0-5 5L4 17l3 3 5.500-5.500a4 4 0 0 0 5-5L15 12l-3-3z"/>',
    box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
  };
  const OTHER = { id: 'other', name: 'そのほか', icon: 'box', color: '#8a8a94' };
  const safeColor = (p) => (/^#[0-9a-f]{6}$/i.test(p.color) ? p.color : OTHER.color);
  const icon = (p, s = 40) => `<span class="ic" style="--c:${safeColor(p)};--s:${s}px">${p.icon === 'img' ? '<img src="icon/vinix.webp" alt="">' : g(G[p.icon] || G.box)}</span>`;
  const color = (p) => `--c:${safeColor(p)}`;
  const tid = (u) => (String(u || '').match(/thread=(cmsg_\w+)/) || [])[1] || '';

  const clean = (s) => String(s || '').replace(/[（(]Q\d+[）)]/g, '').trim();
  const replyTime = (r) => {
    const m = String(r.at || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})$/);
    if (m) return { y: +m[1], mo: +m[2], d: +m[3], hm: `${+m[4]}:${m[5]}`, t: Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) };
    const w = clean(r.title).match(/[（(](\d{1,2})日(\d{1,2}):(\d{2})[）)]$/);
    if (!w) return null;
    const n = new Date(Date.now() + 324e5), d = +w[1], prev = d > n.getUTCDate();
    const mo = prev ? (n.getUTCMonth() || 12) : n.getUTCMonth() + 1, y = n.getUTCFullYear() - (prev && !n.getUTCMonth() ? 1 : 0);
    return { y, mo, d, hm: `${+w[2]}:${w[3]}`, t: Date.UTC(y, mo - 1, d, +w[2], +w[3]) };
  };
  const replyAt = (r) => {
    const x = replyTime(r); if (!x) return '';
    const n = new Date(Date.now() + 324e5);
    const diff = Math.round((Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()) - Date.UTC(x.y, x.mo - 1, x.d)) / 864e5);
    return diff === 0 ? `本日 ${x.hm}` : diff === 1 ? `昨日 ${x.hm}` : `${x.y}/${x.mo}/${x.d}`;
  };
  const sortReplies = (l) => [...l].sort((a, b) => (replyTime(b)?.t ?? -1) - (replyTime(a)?.t ?? -1));

  /** 項目をプロジェクトごとにまとめ、動いているものから並べる */
  function projects(M) {
    const D = M.D, all = [...(D.projects || []), OTHER], known = new Set(all.map((p) => p.id));
    const rank = (i) => LEAD.indexOf(i.stage);
    return all.map((p) => {
      const items = D.items.filter((i) => (known.has(i.project) ? i.project : 'other') === p.id).sort((a, b) => rank(a) - rank(b));
      const asks = sortReplies(M.replies.filter((r) => M.owner(r) === p.id));
      return { ...p, ...(M.S[p.id] || {}), items, asks, lead: items[0], moved: items.filter((i) => M.moved[i.id]).length };
    }).filter((p) => p.items.length).sort((a, b) => (b.asks.length > 0) - (a.asks.length > 0) || rank(a.lead) - rank(b.lead));
  }
  const find = (M, id) => projects(M).find((p) => p.id === id);

  const num = (d) => { const [m, x] = d.split('/').map(Number); return m * 100 + x; };
  const date = (ago) => { const d = new Date(Date.now() + 324e5 - ago * 864e5); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  const age = (d) => (num(d) > num(date(0)) ? num(d) - 1300 : num(d));
  const since = (d) => { if (!d) return 999; const [m, x] = d.split('/').map(Number), t = new Date(Date.now() + 324e5), y = t.getUTCFullYear() - (num(d) > num(date(0)) ? 1 : 0); return Math.round((Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(y, m - 1, x)) / 864e5); };

  /** 返事待ちの札 */
  const macIcon = (m) => m ? `<em class="mac ${m === '操作' ? 'do' : 'on'}" role="img" aria-label="${m === '操作' ? 'Mac で操作が必要' : 'Mac を開いておく必要'}">${g(m === '操作' ? '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19M11 8.500l4 2-1.700.6-.6 1.700z"/>' : '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19"/>')}<i></i></em>` : '';
  const ask = (M, r, compact, hideAb) => {
    const p = find(M, M.owner(r)) || { ...OTHER, name: '開発司令室' };
    const title = clean(r.title), when = title.match(/[（(](\d{1,2}日\d{1,2}:\d{2})[）)]$/);
    const t = when ? title.slice(0, when.index).trim() : title, a = clean(r.ask);
    const ti = /[？?]$/.test(t) || /^①/.test(a) ? t : a || t;
    const head = p.name + 'の', flat = ti.replace(/^(\S+)\s+の/, '$1の'), q = flat.startsWith(head) && flat.length > head.length + 4 ? flat.slice(head.length).trim() : ti;
    const at = replyAt(r);
    const tell = hideAb ? [] : clean(r.about).match(/[^。]+。?/g) || [];
    const ab = tell.length ? `<span class="ab">${tell.map((t) => `<span>${jp(t.replace(/。$/, ''))}</span>`).join('')}</span>` : '';
    if (compact) return `<a class="ask" style="${color(p)}" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="tx">${macIcon(r.mac)}<b class="q">${jp(q)}</b>${ab}${at ? `<time class="at">${esc(at)}</time>` : ''}</span><span class="go">${go}</span></a>`;
    return `<a class="ask" style="${color(p)}" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="hd">${icon(p, 32)}<span>${esc(p.name)}</span>${macIcon(r.mac)}</span><b class="q">${jp(q)}</b>${ab}<span class="go">${at ? `<time class="at">${esc(at)}</time>` : ''}${go}</span></a>`;
  };
  function asks(M) {
    if (M.src === 'wait') return '<div class="wait" aria-label="返事待ちを確認しています"></div>';
    const warn = M.src === 'old' ? '<p class="warn">最新の返事待ちを読めませんでした。前の控えです。</p>' : '', l = sortReplies(M.replies);
    if (!l.length) return warn || `<div class="done"><i>${tick}</i><p>返事はすべて済みました</p></div>`;
    return `${warn}<div class="deck">${l.map((r) => ask(M, r)).join('')}</div>${l.length > 1 ? `<div class="dots" aria-hidden="true">${l.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}`;
  }

  const dot = '<i class="new" role="img" aria-label="新しい動き"></i>';
  const tile = (M, p) => {
    const e = p.log?.[0], n = M.away(p.id);
    return `<li><button class="row tile" data-p="${esc(p.id)}">${p.moved || M.fresh[p.id] ? dot : ''}${icon(p, 40)}<span class="col"><b>${jp(p.name)}</b><small>${jp(e ? e[2] : p.what || p.lead.name)}</small></span>${n > 6 ? `<time>${n}日前</time>` : ''}${goCh}</button></li>`;
  };
  const grid = (M) => {
    const l = projects(M).filter((p) => p.asks.length || p.items.some((i) => STEP[i.stage] > 3)).sort((a, b) => since(a.log?.[0]?.[0]) - since(b.log?.[0]?.[0]));
    return `<h2 class="sec">プロジェクト</h2><ul class="list pj-list">${l.map((p) => tile(M, p)).join('')}</ul>`;
  };

  // これから：段階の切りかえ
  const UP = {
    idea: 'AI が1つずつ選び、中身を固めます。', plan: '固まったら、作るかを聞きます。', queue: '開発が空いたら、上から始めます。',
    build: '同時に進めるのは2つまでです。', verify: '試して OK をもらえたら、稼働へ進みます。', live: '毎日使えるものです。',
  };
  const STAGES = ['idea', 'plan', 'queue', 'build', 'verify', 'live'], ROOMS = { queue: ['順番を変える', 'hq'], idea: ['先に進める', 'lab'] };
  const of = (M, ...s) => M.D.items.filter((i) => s.includes(i.stage)), same = (s) => (s === 'queue' ? ['queue', 'later'] : [s]);
  const proj = (M, i) => [...(M.D.projects || []), OTHER].find((x) => x.id === i.project) || OTHER;
  const planOf = (M, i) => (i && M.P && typeof M.P === 'object' && M.P[i.id] && typeof M.P[i.id] === 'object' ? M.P[i.id] : null);
  const titleOf = (M, i) => String(planOf(M, i)?.title || '').trim() || i.short || i.name;
  const orderOf = (M, i) => { const o = planOf(M, i)?.order; return typeof o === 'number' && Number.isFinite(o) ? o : null; };
  const byOrder = (M, l) => [...l].sort((a, b) => {
    const oa = orderOf(M, a), ob = orderOf(M, b);
    if (oa !== null && ob !== null) return oa - ob;
    return oa !== null ? -1 : ob !== null ? 1 : 0;
  });
  const nextRow = (M, p, i, o) => {
    const sub = i.stage === 'later' && String(i.wait || '').trim() || p.name;
    return `<li><button class="row" data-item="${esc(i.id)}"><span class="col"><b>${jp(titleOf(M, i))}</b><small>${esc(sub)}</small></span>${o !== null ? `<span class="ord">${o}</span>` : ''}${goCh}</button></li>`;
  };
  const nextList = (M, l) => {
    if (!l.length) return '';
    return `<ul class="list">${byOrder(M, l).map((i) => nextRow(M, proj(M, i), i, orderOf(M, i))).join('')}</ul>`;
  };
  function pane(M) {
    const s = M.st, b = ROOMS[s], late = s === 'queue' ? of(M, 'later') : [], l = of(M, s), foot = `<p class="foot">${esc(UP[s])}</p>`;
    const body = s === 'queue'
      ? (l.length || late.length ? `${l.length ? `${nextList(M, l)}${foot}` : ''}${late.length ? `<h2 class="sec">きっかけ待ち</h2>${nextList(M, late)}` : ''}` : `<p class="list empty">今はありません</p>${foot}`)
      : `${l.length ? nextList(M, l) : '<p class="list empty">今はありません</p>'}${foot}`;
    return `${body}${b ? `<a class="btn" href="${esc(M.room(b[1]))}" target="_blank" rel="noopener">${g(G.chat)}${esc(b[0])}</a>` : ''}`;
  }
  const next = (M) => {
    const held = of(M, 'hold', 'stop');
    return `<ol class="path">${STAGES.map((s) => { const n = of(M, ...same(s)).length; return `<li><button data-st="${s}" aria-pressed="${s === M.st}" class="${n ? '' : 'zero'}"><i>${n}</i>${esc(W[s])}</button></li>`; }).join('')}</ol><div class="pane">${pane(M)}</div>${held.length ? `<details class="fold"><summary><span>保留・中止</span><span class="fcnt">${held.length}</span>${goCh}</summary>${nextList(M, held)}</details>` : ''}`;
  };

  // これまで：1件1行（左に日付固定幅、右に題。押すと要約とだれがが開く。最初は全部閉じる）
  const WHO = { me: '自分', hq: '司令室', lab: '企画室' };
  const dotEnd = (s) => { const t = String(s || '').trim(); return t ? (/[。？！?!]$/.test(t) ? t : `${t}。`) : ''; };
  const day = (d) => (d === date(0) ? '今日' : d === date(1) ? '昨日' : d);
  const story = ([d, k, t, s, w, gpt], fresh) => {
    const n = WHO[w] || WHO.hq, body = dotEnd(s);
    return `<li><details class="st-it"><summary class="row">${fresh ? dot : ''}<time class="sday">${esc(day(d))}</time><span class="col"><b>${jp(t)}</b></span>${dn}</summary><div class="st-body">${body ? `<p>${esc(body)}</p>` : ''}<small>${esc(n)}が${k === 'decide' || k === 'stop' ? '決定' : '担当'}${gpt ? '・GPT が点検' : ''}</small></div></details></li>`;
  };
  const history = (M, p) => {
    const log = p.log || [], n = M.fresh[p.id] || 0;
    if (!log.length) return '';
    return `<ul class="list story-list">${log.map((e, idx) => story(e, idx < n)).join('')}</ul>`;
  };
  const told = (M) => projects(M).filter((p) => p.log?.length).sort((a, b) => age(b.log[0][0]) - age(a.log[0][0]));
  function past(M) {
    const l = told(M); if (!l.length) return '<p class="list empty">まだ記録がありません</p>';
    const p = l.find((x) => x.id === M.pj) || l[0]; M.pj = p.id;
    return `<div class="chips">${l.map((x) => `<button data-pj="${esc(x.id)}" aria-pressed="${x.id === p.id}">${icon(x, 40)}<span>${esc(x.name)}</span>${(M.fresh[x.id] || 0) ? dot : ''}</button>`).join('')}</div><div class="hpane">${history(M, p)}</div>`;
  }

  /** 1件のページ（1枚の白いかたまりに項目を並べる） */
  const badgeOf = (i) => {
    if (i.stage === 'build') return ['開発中', 'st-build'];
    if (i.stage === 'verify' || (i.stage === 'live' && i.next)) return ['確認待ち', 'st-verify'];
    if (i.stage === 'live') return ['稼働', 'st-verify'];
    if (i.stage === 'queue') return ['順番待ち', 'st-gray'];
    if (i.stage === 'hold') return ['保留', 'st-gray'];
    if (i.stage === 'stop') return ['中止', 'st-gray'];
    return ['あとで', 'st-gray'];
  };
  const sec = (title, body) => (body ? `<section class="psec"><h4 class="ph">${esc(title)}</h4>${body}</section>` : '');
  function itemPage(M, id) {
    const i = M.D.items.find((x) => x.id === id);
    if (!i) return '';
    const p = proj(M, i), pl = planOf(M, i), o = orderOf(M, i);
    const th = tid(i.url), waiting = Boolean(th && M.replies.some((r) => r.th === th));
    const [stLabel, stCls] = badgeOf(i);
    const meta = `<div class="pmeta"><span class="st ${stCls}">${esc(stLabel)}</span>${waiting ? '<span class="st st-wait">返事待ち</span>' : ''}${o !== null ? `<span class="pord">順番 ${o}</span>` : ''}</div>`;
    let sections = '';
    if (pl) {
      const why = String(pl.why || '').trim(), now = String(pl.now || '').trim();
      const can = String(pl.can || '').trim(), size = String(pl.size || '').trim();
      const pairs = Array.isArray(pl.pairs) ? pl.pairs.filter((x) => Array.isArray(x) && (String(x[1] || '').trim() || String(x[2] || '').trim())) : [];
      const done = String(pl.done || '').split('／').map((s) => s.trim()).filter(Boolean);
      const not = String(pl.not || '').split('／').map((s) => s.trim()).filter(Boolean);
      let changeHtml = '';
      if (pairs.length) {
        let prevCat = '';
        const parts = [];
        for (const [rc, rb, ra] of pairs) {
          const cat = String(rc || '').trim(), bef = String(rb || '').trim(), aft = String(ra || '').trim();
          if (cat && cat !== prevCat) { parts.push(`<span class="pdh pcat">${jp(cat)}</span>`); prevCat = cat; }
          parts.push(`<div class="pair">${bef ? `<p class="pbef">${jp(bef)}</p>` : ''}${aft ? `<p class="paft">${jp(aft)}</p>` : ''}</div>`);
        }
        changeHtml = sec('変わること', `<div class="pairs">${parts.join('')}</div>`);
      } else {
        changeHtml = [
          sec('いま', now ? `<p class="pt">${jp(now)}</p>` : ''),
          sec('こうなる', can ? `<p class="pt p-can">${jp(can)}</p>` : ''),
        ].join('');
      }
      const doneHtml = done.length ? `<ul class="pitems">${done.map((t) => {
        const nl = t.indexOf('\n'), k = t.indexOf('：'), hasH = k > 0 && (nl < 0 || k < nl);
        const head = hasH ? `<span class="pdh">${jp(t.slice(0, k).trim())}</span>` : '';
        const lines = (hasH ? t.slice(k + 1) : t).trim().split('\n').map((s) => s.trim()).filter(Boolean);
        return `<li>${head}<div class="pdl">${lines.map((l) => `<span>${jp(l)}</span>`).join('')}</div></li>`;
      }).join('')}</ul>` : '';
      const notHtml = not.length ? `<ul class="pitems tight">${not.map((t) => `<li><p class="pt">${jp(t)}</p></li>`).join('')}</ul>` : '';
      sections = [
        sec('背景', why ? `<p class="pt">${jp(why)}</p>` : ''),
        changeHtml,
        sec('できあがりの条件', doneHtml),
        sec('対象外', notHtml),
        sec('大きさ', size ? `<p class="pt">${jp(size)}</p>` : ''),
      ].join('');
    } else {
      const where = dotEnd(i.where), nxt = String(i.next || '').trim(), why = dotEnd(i.why);
      sections = [
        sec('今の状態', where ? `<p class="pt">${jp(where)}</p>` : ''),
        sec('次にやること', nxt ? `<p class="pt">${jp(nxt)}</p>` : ''),
        sec('ねらい', why ? `<p class="pt">${jp(why)}</p>` : ''),
      ].join('');
    }
    const doc = sections ? `<div class="pdoc">${sections}</div>` : '';
    const foot = i.url ? `<div class="pfoot"><a class="pth" href="${esc(i.url)}" target="_blank" rel="noopener">スレッド${go}</a></div>` : '';
    return `<div class="ppage"><div class="pbar"><button class="pback" data-back>${backIc}<span>戻る</span></button><span class="ppj">${jp(p.name)}</span></div><div class="pbody${foot ? '' : ' nofoot'}"><h3 id="dt" class="pti">${jp(titleOf(M, i))}</h3>${meta}${doc}</div>${foot}</div>`;
  }

  /** プロジェクトの画面：「これから」「これまで」の2タブ */
  function sheet(M, id, seg) {
    const p = find(M, id); if (!p) return '';
    const pick = (...s) => p.items.filter((i) => s.includes(i.stage));
    const pRow = (i, showOrd, extra) => {
      const o = showOrd ? orderOf(M, i) : null;
      const sub = String((showOrd ? planOf(M, i)?.sum : '') || i.next || '').trim();
      return `<li${extra ? ' class="extra" hidden' : ''}><button class="row" data-item="${esc(i.id)}"><span class="col"><b>${jp(titleOf(M, i))}</b>${sub ? `<small>${jp(sub)}</small>` : ''}</span>${o !== null ? `<span class="ord">${o}</span>` : ''}${goCh}</button></li>`;
    };
    const group = (title, items, max = 5) => {
      if (!items.length) return '';
      const cut = items.length > max ? max : items.length, rest = items.length - cut;
      const rows = items.map((i, idx) => pRow(i, true, idx >= cut)).join('');
      const moreRow = rest ? `<li class="more-row"><button class="row more-btn" data-more><span class="col"><span class="more-lbl">ほか ${rest}</span></span>${dn}</button></li>` : '';
      return `<h2 class="sec">${esc(title)}</h2><ul class="list">${rows}${moreRow}</ul>`;
    };
    const sheetAsk = (r) => {
      const steps = String(r.bg || '').split('。').map((s) => s.trim()).filter(Boolean);
      return steps.length ? `<div class="askw">${ask(M, r, 1, 1)}<p class="bg">${esc(steps.join('。') + '。')}</p></div>` : ask(M, r, 1, 0);
    };
    const asksHtml = p.asks.length ? `<h2 class="sec">返事待ち</h2>${p.asks.map(sheetAsk).join('')}` : '';
    const held = pick('hold', 'stop');
    const heldHtml = held.length ? `<details class="fold"><summary><span>保留・中止</span><span class="fcnt">${held.length}</span>${goCh}</summary><ul class="list">${held.map((i) => pRow(i, true, false)).join('')}</ul></details>` : '';
    const nextHtml = [
      asksHtml,
      group('開発中', byOrder(M, pick('build'))),
      group('確認待ち', [...pick('verify'), ...pick('live').filter((i) => i.next)]),
      group('順番待ち', byOrder(M, pick('queue'))),
      group('あとで', pick('later', 'plan', 'idea')),
      heldHtml,
    ].join('');
    const can = pick('live').filter((i) => i.name !== p.name);
    const canHtml = can.length ? `<details class="list fold-card"><summary class="row"><span class="col"><b>できること</b></span><span class="fcnt">${can.length}</span>${dn}</summary><ul class="sublist">${can.map((i) => pRow(i, false, false)).join('')}</ul></details>` : '';
    const knowHtml = p.know?.length ? `<details class="list fold-card"><summary class="row"><span class="col"><b>仕様と注意点</b></span><span class="fcnt">${p.know.length}</span>${dn}</summary><ul class="sublist know">${p.know.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>` : '';
    const pastHtml = [history(M, p), canHtml, knowHtml].join('');
    const tabs = [
      ['next', 'これから', nextHtml],
      ['past', 'これまで', pastHtml],
    ].filter((t) => t[2]);
    const at = Math.max(0, tabs.findIndex((t) => t[0] === seg));
    return `<div class="fill" style="${color(p)}"><div class="bar"><div class="id">${icon(p, 40)}<h3 id="dt">${esc(p.name)}</h3><button class="x" data-close aria-label="閉じる">${cross}</button></div>${tabs.length > 1 ? `<div class="seg" style="--n:${tabs.length};--at:${at}"><i></i>${tabs.map(([k, t], i) => `<button data-seg="${k}" aria-pressed="${i === at}">${esc(t)}</button>`).join('')}</div>` : ''}</div><div class="panes">${tabs.map(([k, , h], i) => `<section data-pane="${k}" ${i === at ? '' : 'hidden'}>${h}</section>`).join('')}</div></div>`;
  }

  const TABS = [['past', 'これまで', g('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>')], ['home', 'ホーム', g('<path d="M4 11.500 12 5l8 6.500V20h-5.500v-5h-5v5H4z"/>')], ['next', 'これから', g('<path d="M4 20h5v-5h5v-5h5V5"/><path d="m15.500 5 3.500 0 0 3.500"/>')]];
  return {
    TABS, sheet, itemPage, pane, past, STAGES, W,
    page: (M, tab) => (tab === 'home' ? asks(M) + grid(M) : tab === 'past' ? past(M) : next(M)),
    wide: (M) => `${asks(M)}<div class="two"><section>${grid(M)}<details class="fold"><summary><span>これまで</span>${goCh}</summary>${past(M)}</details></section><aside><h2 class="sec">これから</h2>${next(M)}</aside></div>`,
    nav: (M, tab) => { const n = M.src === 'wait' ? 0 : M.replies.length; return `<i></i>${TABS.map(([id, t, s]) => `<button data-tab="${id}" ${id === tab ? 'aria-current="page"' : ''}>${s}${esc(t)}${id === 'home' && n ? `<em class="num" aria-label="返事待ち ${n}件">${n}</em>` : ''}</button>`).join('')}`; },
  };
})();
