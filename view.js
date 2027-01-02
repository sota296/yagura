/* 描くところ。中身（D）を受け取って、文字列の HTML を返すだけ。押したときの動きは app.js */
window.View = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  /** 言葉の途中で行が変わらないよう、切れてよい所にだけ印を入れる（助詞や閉じかっこは前につける） */
  const seg = window.Intl?.Segmenter && new Intl.Segmenter('ja', { granularity: 'word' });
  const jp = (s) => {
    const run = (t) => {
      if (!t) return '';
      if (!seg) return esc(t);
      const out = [];
      for (const { segment: w } of seg.segment(t)) { const l = out.length - 1; if (l >= 0 && (/^([\u3041-\u309fー]|[、。」』）】・？！…○〜～\s]+|られ[るた]|れ[るた]|せる|させる|中|度|用|的|版)$/.test(w) || (/^[\u3041-\u309fー]{2}$/.test(w) && !/[のをがはにとで]$/.test(out[l])) || /[「『（【〜～]$/.test(out[l]))) out[l] += w; else out.push(w); }
      return out.map(esc).join('<wbr>');
    };
    return String(s ?? '').split(/([（(](?:\d{4}\/)?\d{1,2}\/\d{1,2}[）)])/).map((p, i) => (i % 2 ? `<span class="nw">${esc(p)}</span>` : run(p))).join('');
  };
  const g = (p) => `<svg class="g" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const go = g('<path d="m9 5 7 7-7 7"/>'), backIc = g('<path d="m15 5-7 7 7 7"/>');
  const goCh = go.replace('class="g"', 'class="g ch"');
  const dn = g('<path d="m4 8.5 8 7 8-7"/>').replace('class="g"', 'class="g ch"');
  const cross = g('<path d="M6 6l12 12M18 6 6 18"/>');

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
  const since = (d) => { if (!d) return 999; const [m, x] = d.split('/').map(Number), t = new Date(Date.now() + 324e5), y = t.getUTCFullYear() - (num(d) > num(date(0)) ? 1 : 0); return Math.round((Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(y, m - 1, x)) / 864e5); };

  /** 返事待ちの札 */
  const macIcon = (m) => m ? `<em class="mac ${m === '操作' ? 'do' : 'on'}" role="img" aria-label="${m === '操作' ? 'Mac で操作が必要' : 'Mac を開いておく必要'}">${g(m === '操作' ? '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19M11 8.500l4 2-1.700.6-.6 1.700z"/>' : '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19"/>')}<i></i></em>` : '';
  const ask = (M, r, compact, hideAb, projOverride) => {
    const p = projOverride || find(M, M.owner(r)) || { ...OTHER, name: '開発司令室' };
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

  const dot = '<i class="new" role="img" aria-label="新しい動き"></i>';
  const tile = (M, p) => {
    const e = p.log?.[0], n = M.away(p.id);
    return `<li><button class="row tile" data-p="${esc(p.id)}">${p.moved || M.fresh[p.id] ? dot : ''}${icon(p, 40)}<span class="col"><b>${jp(p.name)}</b><small>${jp(e ? e[2] : p.what || p.lead.name)}</small></span>${n > 6 ? `<time>${n}日前</time>` : ''}${goCh}</button></li>`;
  };

  // ホーム：段階ごとの一覧
  const of = (M, ...s) => M.D.items.filter((i) => s.includes(i.stage));
  const proj = (M, i) => [...(M.D.projects || []), OTHER].find((x) => x.id === i.project) || OTHER;
  const planOf = (M, i) => (i && M.P && typeof M.P === 'object' && M.P[i.id] && typeof M.P[i.id] === 'object' ? M.P[i.id] : null);
  const titleOf = (M, i) => String(planOf(M, i)?.title || '').trim() || i.short || i.name;
  const orderOf = (M, i) => { const o = planOf(M, i)?.order; return typeof o === 'number' && Number.isFinite(o) ? o : null; };
  const byOrder = (M, l) => [...l].sort((a, b) => {
    const oa = orderOf(M, a), ob = orderOf(M, b);
    if (oa !== null && ob !== null) return oa - ob;
    return oa !== null ? -1 : ob !== null ? 1 : 0;
  });
  const dotEnd = (s) => { const t = String(s || '').trim(); return t ? (/[。？！?!]$/.test(t) ? t : `${t}。`) : ''; };
  const repliesOf = (M, i) => { const th = tid(i.url); return th ? sortReplies(M.replies.filter((r) => r.th === th)) : []; };
  const isWaiting = (M, i) => repliesOf(M, i).length > 0;
  const orphanReplies = (M) => {
    const bound = new Set(M.D.items.map((i) => tid(i.url)).filter(Boolean));
    return sortReplies(M.replies.filter((r) => !r.th || !bound.has(r.th)));
  };
  const itemCard = (M, i, tab) => {
    const p = proj(M, i), isWait = tab === 'wait', o = isWait ? orderOf(M, i) : null;
    const where = tab === 'build' || tab === 'verify' ? dotEnd(i.where) : '';
    const waitWhy = isWait ? String(i.wait || '').trim() : '';
    const waitBadge = isWaiting(M, i) ? '<span class="st st-wait">返事待ち</span>' : '';
    const stopBadge = i.stage === 'stop' ? '<span class="st st-gray">中止</span>' : '';
    return `<li><button class="row" data-item="${esc(i.id)}">${M.moved[i.id] ? dot : ''}${waitBadge}${icon(p, 28)}<span class="col"><b>${jp(titleOf(M, i))}</b>${where ? `<small class="c-where">${jp(where)}</small>` : ''}${waitWhy ? `<small class="c-wait">${jp(waitWhy)}</small>` : ''}<span class="c-sub"><small>${jp(p.name)}</small>${stopBadge}</span></span>${o !== null ? `<span class="ord">${o}</span>` : ''}${goCh}</button></li>`;
  };
  const cardsHtml = (M, k, items, orphans = []) => {
    const askHtml = orphans.length ? `<div class="h-asks">${orphans.map((r) => ask(M, r, false, true)).join('')}</div>` : '';
    if (!items.length) return askHtml || '<p class="empty">なし</p>';
    if (k === 'wait') {
      const ord = items.filter((x) => orderOf(M, x) !== null), rest = items.filter((x) => orderOf(M, x) === null);
      if (ord.length && rest.length) return `${askHtml}<ul class="cards">${ord.map((x) => itemCard(M, x, k)).join('')}</ul><ul class="cards">${rest.map((x) => itemCard(M, x, k)).join('')}</ul>`;
    }
    return `${askHtml}<ul class="cards">${items.map((x) => itemCard(M, x, k)).join('')}</ul>`;
  };
  function home(M, tab = 'build') {
    const tabs = [
      ['idea', '構想', of(M, 'idea')],
      ['plan', '企画', of(M, 'plan')],
      ['wait', '待機', byOrder(M, of(M, 'queue', 'later'))],
      ['build', '開発', [...of(M, 'build')].sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0))],
      ['verify', '検証', [...of(M, 'verify'), ...of(M, 'live').filter((i) => i.next)]],
      ['live', '稼働', of(M, 'live').filter((i) => !i.next)],
      ['hold', '保留', of(M, 'hold', 'stop')],
    ];
    const orphans = orphanReplies(M);
    const hasWait = (k, items) => items.some((i) => isWaiting(M, i)) || (k === 'build' && orphans.length > 0);
    const idx = tabs.findIndex((t) => t[0] === tab), at = idx >= 0 ? idx : 3;
    const warn = M.src === 'old' ? '<p class="warn">最新の返事待ちを読めませんでした。前の控えです。</p>' : '';
    const nav = `<div class="h-tabs"><div class="seg" style="--n:${tabs.length};--at:${at}"><i></i>${tabs.map(([k, t, items], i) => `<button data-hseg="${k}" aria-pressed="${i === at}"><span class="h-lbl">${esc(t)}${hasWait(k, items) ? '<i class="h-dot" aria-hidden="true"></i>' : ''}</span></button>`).join('')}</div></div>`;
    const panes = `<div class="h-panes">${tabs.map(([k, , items], i) => `<section data-hpane="${k}"${i === at ? '' : ' hidden'}>${cardsHtml(M, k, items, k === 'build' ? orphans : [])}</section>`).join('')}</div>`;
    const pjList = projects(M).sort((a, b) => since(a.log?.[0]?.[0]) - since(b.log?.[0]?.[0]));
    const pjFold = pjList.length ? `<details class="fold" data-fold="projects"><summary><span>プロジェクト</span><span class="fcnt">${pjList.length}</span>${goCh}</summary><ul class="list pj-list">${pjList.map((p) => tile(M, p)).join('')}</ul></details>` : '';
    return `${warn}<div class="h-stage">${panes}${pjFold}</div>${nav}`;
  }

  // 経緯：1件1行（プロジェクト画面で使用）
  const WHO = { me: '自分', hq: '司令室', lab: '企画室' };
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

  /** 1件のページ（1枚の白いかたまりに項目を並べる） */
  const badgeOf = (i) => {
    if (i.stage === 'verify' || (i.stage === 'live' && i.next)) return ['検証', 'st-verify'];
    if (i.stage === 'build') return ['開発', 'st-build'];
    if (i.stage === 'queue' || i.stage === 'later') return ['待機', 'st-gray'];
    if (i.stage === 'plan') return ['企画', 'st-gray'];
    if (i.stage === 'idea') return ['構想', 'st-gray'];
    if (i.stage === 'live') return ['稼働', 'st-verify'];
    if (i.stage === 'hold') return ['保留', 'st-gray'];
    if (i.stage === 'stop') return ['中止', 'st-gray'];
    return ['構想', 'st-gray'];
  };
  const sec = (title, body) => (body ? `<section class="psec"><h4 class="ph">${esc(title)}</h4>${body}</section>` : '');
  const norm = (s) => String(s || '').trim().replace(/[。？！?!]$/, '');
  function itemPage(M, id) {
    const i = M.D.items.find((x) => x.id === id);
    if (!i) return '';
    const p = proj(M, i), pl = planOf(M, i), o = orderOf(M, i);
    const reps = repliesOf(M, i), hasCard = Boolean(i.url);
    const [stLabel, stCls] = badgeOf(i);
    const meta = `<div class="pmeta"><span class="st ${stCls}">${esc(stLabel)}</span>${reps.length && !hasCard ? '<span class="st st-wait">返事待ち</span>' : ''}${o !== null ? `<span class="pord">順番 ${o}</span>` : ''}</div>`;
    const where = dotEnd(i.where), nxt = String(i.next || '').trim();
    const stateSecs = [
      sec('今の状態', where ? `<p class="pt">${jp(where)}</p>` : ''),
      sec('次にやること', nxt && norm(nxt) !== norm(where) ? `<p class="pt p-next">${jp(nxt)}</p>` : ''),
    ];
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
          sec('いま', now && norm(now) !== norm(where) ? `<p class="pt">${jp(now)}</p>` : ''),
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
        ...stateSecs,
        sec('背景', why ? `<p class="pt">${jp(why)}</p>` : ''),
        changeHtml,
        sec('できあがりの条件', doneHtml),
        sec('対象外', notHtml),
        sec('大きさ', size ? `<p class="pt">${jp(size)}</p>` : ''),
      ].join('');
    } else {
      const why = dotEnd(i.why);
      sections = [
        ...stateSecs,
        sec('ねらい', why && norm(why) !== norm(where) && norm(why) !== norm(nxt) ? `<p class="pt">${jp(why)}</p>` : ''),
      ].join('');
    }
    const doc = sections ? `<div class="pdoc">${sections}</div>` : '';
    const card = hasCard
      ? (reps.length
        ? reps.map((r) => ask(M, { ...r, url: i.url }, false, true, p)).join('')
        : `<a class="ask" style="${color(p)}" href="${esc(i.url)}" target="_blank" rel="noopener"><span class="hd">${icon(p, 32)}<span>${esc(p.name)}</span></span><b class="q">${jp('Claude のスレッドを開く')}</b><span class="go">${go}</span></a>`)
      : '';
    return `<div class="ppage"><div class="pbar"><button class="pback" data-back>${backIc}<span>戻る</span></button>${hasCard ? '' : `<span class="ppj">${jp(p.name)}</span>`}</div><div class="pbody">${card}<h3 id="dt" class="pti">${jp(titleOf(M, i))}</h3>${meta}${doc}</div></div>`;
  }

  /** プロジェクトの画面：「これから」「これまで」の2タブ */
  function sheet(M, id, seg) {
    const p = find(M, id); if (!p) return '';
    const pick = (...s) => p.items.filter((i) => s.includes(i.stage));
    const pRow = (i, showOrd, extra) => {
      const o = showOrd ? orderOf(M, i) : null;
      const sub = String((showOrd ? planOf(M, i)?.sum : '') || i.next || '').trim();
      const waitBadge = isWaiting(M, i) ? '<span class="st st-wait">返事待ち</span>' : '';
      const stopBadge = i.stage === 'stop' ? '<span class="st st-gray">中止</span>' : '';
      return `<li${extra ? ' class="extra" hidden' : ''}><button class="row" data-item="${esc(i.id)}"><span class="col"><b>${jp(titleOf(M, i))}</b>${sub ? `<small>${jp(sub)}</small>` : ''}</span>${waitBadge}${stopBadge}${o !== null ? `<span class="ord">${o}</span>` : ''}${goCh}</button></li>`;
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
    const heldHtml = held.length ? `<details class="fold"><summary><span>保留</span><span class="fcnt">${held.length}</span>${goCh}</summary><ul class="list">${held.map((i) => pRow(i, true, false)).join('')}</ul></details>` : '';
    const nextHtml = [
      asksHtml,
      group('検証', [...pick('verify'), ...pick('live').filter((i) => i.next)]),
      group('開発', [...pick('build')].sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0))),
      group('待機', [...byOrder(M, pick('queue')), ...pick('later')]),
      group('企画', pick('plan')),
      group('構想', pick('idea')),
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

  return { home, sheet, itemPage };
})();
