/* 描くところ。中身（D）を受け取って、文字列の HTML を返すだけ。押したときの動きは app.js */
window.View = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  /** 言葉の途中で行が変わらないよう、切れてよい所にだけ印を入れる（助詞や閉じかっこは前につける） */
  const seg = window.Intl?.Segmenter && new Intl.Segmenter('ja', { granularity: 'word' });
  const jp = (s) => {
    if (!seg) return esc(s);
    const out = [];
    for (const { segment: w } of seg.segment(String(s ?? ''))) { const l = out.length - 1; if (l >= 0 && (/^([\u3041-\u309fー]|[、。」』）】・？！…○〜～\s]+|中|度|用|的|版)$/.test(w) || (/^[\u3041-\u309fー]{2}$/.test(w) && !/[のをがはにとで]$/.test(out[l])) || /[「『（【〜～]$/.test(out[l]))) out[l] += w; else out.push(w); }
    return out.map(esc).join('<wbr>');
  };
  const g = (p) => `<svg class="g" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const go = g('<path d="m9 5 7 7-7 7"/>'), cross = g('<path d="M6 6l12 12M18 6 6 18"/>'), tick = g('<path d="M5 12.500l4.500 4.500L19 7.500"/>');
  // 段階の言葉（AGENTS.md「開発で使う言葉」）
  const W = { idea: '構想', plan: '企画', queue: '待機', later: '待機（順番はまだ）', build: '開発', verify: '検証', live: '稼働', hold: '保留', stop: '中止' };
  const STEP = { idea: 1, plan: 2, later: 3, queue: 3, build: 4, verify: 5, live: 6 }, LEAD = ['live', 'verify', 'build', 'queue', 'plan', 'later', 'idea', 'hold', 'stop'];
  const G = {
    screen: '<rect x="6" y="2.500" width="12" height="19" rx="3"/><path d="M9.500 7h5M9.500 11h5M11 18h2"/>', route: '<circle cx="6" cy="18.500" r="2.500"/><circle cx="18" cy="5.500" r="2.500"/><path d="M8.500 18.500H15a3.250 3.250 0 0 0 0-6.500H9a3.250 3.250 0 0 1 0-6.500h6.500"/>',
    tower: '<path d="M4 8.500 12 3l8 5.500zM6.500 8.500V13h11V8.500M8.500 13 6.500 21M15.500 13l2 8M8 17.500h8"/>', chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8.500 9h7M8.500 12h4"/>', slides: '<path d="M3 4h18M5 4v11h14V4M12 15v3M8.500 21l3.500-3 3.500 3"/><path d="m9 11 2.500-2.500 2 1.500L16 7.500"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12 18 6"/>', bulb: '<path d="M9 18h6M10 21h4M7.500 13.500a6 6 0 1 1 9 0c-1 1.100-1.500 1.900-1.500 3H9c0-1.100-.5-1.900-1.500-3z"/>', grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/>',
    gear: '<path d="M14.500 6.500a4 4 0 0 0-5 5L4 17l3 3 5.500-5.500a4 4 0 0 0 5-5L15 12l-3-3z"/>', box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
  };
  const OTHER = { id: 'other', name: 'そのほか', icon: 'box', color: '#8a8a94' };
  const icon = (p, s = 52) => `<span class="ic" style="--c:${/^#[0-9a-f]{6}$/i.test(p.color) ? p.color : OTHER.color};--s:${s}px">${p.icon === 'img' ? '<img src="icon/vinix.webp" alt="">' : g(G[p.icon] || G.box)}</span>`;
  /** 進み具合の輪。6つに切れていて、来たところまで色がつく */
  const ring = (stage) => (STEP[stage] ? `<svg class="ring" viewBox="0 0 24 24" role="img" aria-label="6段階の${STEP[stage]}つ目、${W[stage]}">${[0, 1, 2, 3, 4, 5].map((n) => `<circle class="${n < STEP[stage] ? 'v' : ''}" cx="12" cy="12" r="9.500" stroke-dasharray="6.900 52.800" stroke-dashoffset="${-(n * 9.948 + 1.5)}" style="--i:${n}"/>`).join('')}</svg>` : '');
  const color = (p) => `--c:${/^#[0-9a-f]{6}$/i.test(p.color) ? p.color : OTHER.color}`;

  /** 項目をプロジェクトごとにまとめ、動いているものから並べる */
  function projects(M) {
    const D = M.D, all = [...(D.projects || []), OTHER], known = new Set(all.map((p) => p.id));
    const rank = (i) => LEAD.indexOf(i.stage);
    return all.map((p) => {
      const items = D.items.filter((i) => (known.has(i.project) ? i.project : 'other') === p.id).sort((a, b) => rank(a) - rank(b)), asks = M.replies.filter((r) => M.owner(r) === p.id);
      return { ...p, ...(M.S[p.id] || {}), items, asks, lead: items[0], moved: items.filter((i) => M.moved[i.id]).length };
    }).filter((p) => p.items.length).sort((a, b) => (b.asks.length > 0) - (a.asks.length > 0) || rank(a.lead) - rank(b.lead));
  }
  const find = (M, id) => projects(M).find((p) => p.id === id);

  /** 返事待ちの札。見えるのは質問とおすすめだけ。状況は、下の矢印で開く。札を押すとスレッドが開く */
  const laptop = g('<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19"/>'), down = g('<path d="m6 9.500 6 6 6-6"/>');
  const ask = (M, r) => {
    const p = find(M, M.owner(r)) || { ...OTHER, name: '開発司令室' }, many = /^①/.test(r.ask || '') ? r.ask.split(/(?=[①-⑨])/) : [], q = /[？?]$/.test(r.title) || many.length ? r.title : r.ask || r.title;
    const tell = [r.about, ...many.slice(1).map((t) => `もう1つの質問：${t.slice(1)}`)].filter(Boolean);
    return `<article class="ask" style="${color(p)}"><a data-th="${esc(r.th)}" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="hd">${icon(p, 34)}<span>${esc(p.name)}</span>${r.mac ? `<em class="mac">${laptop}${r.mac === '操作' ? 'Mac で操作' : 'Mac を開いておく'}</em>` : ''}${go}</span><b class="q">${jp(q)}</b>${r.rec ? `<span class="rec"><i>おすすめ</i>${jp(r.rec)}</span>` : ''}<span class="sent" data-sent="${esc(r.th)}">${M.seen(r)}</span></a>${tell.length ? `<details class="why"><summary aria-label="今の状況を見る">${down}</summary>${tell.map((t) => `<p>${esc(t)}</p>`).join('')}</details>` : ''}</article>`;
  };
  function asks(M) {
    if (M.src === 'wait') return '<div class="wait" aria-label="返事待ちを確認しています"></div>';
    const warn = M.src === 'old' ? '<p class="warn">最新の返事待ちを読めませんでした。前の控えです。</p>' : '', l = M.replies;
    if (!l.length) return warn || `<div class="done"><i>${tick}</i><p>返事はすべて済みました</p></div>`;
    return `${warn}<div class="deck">${l.map((r) => ask(M, r)).join('')}</div>${l.length > 1 ? `<div class="dots" aria-hidden="true">${l.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}`;
  }
  // プロジェクトの印。iPhone のホーム画面と同じ並べ方。何のためかは、押すと出る。まだ途中のものだけ、輪で見せる
  const tile = (p) => {
    const n = p.asks.length;
    return `<button class="tile" data-p="${esc(p.id)}" style="${color(p)}"><span class="at">${icon(p, 68)}${n ? `<em class="num" aria-label="返事待ち ${n}件">${n}</em>` : p.lead.stage === 'live' ? '' : `<span class="go">${ring(p.lead.stage)}</span>`}</span><b>${p.moved ? '<i class="new" role="img" aria-label="動きあり"></i>' : ''}${jp(p.name)}</b></button>`;
  };
  // ホームに並ぶのは、開発が始まったもの。まだ案だけのものは「これから」に置く
  const grid = (M) => { const l = projects(M).filter((p) => p.asks.length || p.items.some((i) => STEP[i.stage] > 3)); return `<h2 class="pj">プロジェクト</h2><div class="grid">${l.map(tile).join('')}</div>`; };

  // どうすれば次の段階へ進むか。段階ごとに1文だけ
  const UP = {
    idea: 'AI が1つずつ選び、中身を固めます。', plan: '固まったら、作るかを聞きます。', queue: '開発が空いたら、上から始めます。',
    build: '同時に進めるのは2つまでです。', verify: '試して OK をもらえたら、稼働へ進みます。', live: '毎日使えるものです。',
  };
  const STAGES = ['idea', 'plan', 'queue', 'build', 'verify', 'live'], ROOMS = { queue: ['順番を変える', 'hq'], idea: ['先に進める', 'lab'] };
  const of = (M, ...s) => M.D.items.filter((i) => s.includes(i.stage)), same = (s) => (s === 'queue' ? ['queue', 'later'] : [s]);
  const row = (M, i, n) => { const p = [...(M.D.projects || []), OTHER].find((x) => x.id === i.project) || OTHER; return `<li><button class="row" data-p="${esc(p.id)}" data-i="${esc(i.id)}">${n ? `<span class="no ${n === 1 ? 'first' : ''}">${n}</span>` : ''}${icon(p, 38)}<b>${jp(i.short && i.stage !== 'live' && i.stage !== 'verify' ? i.short : i.name)}</b>${go}</button></li>`; };
  const list = (M, l, num) => (l.length ? `<ul class="list ${num ? 'num1' : ''}">${l.map((i, k) => row(M, i, num && k + 1)).join('')}</ul>` : '');
  /** 選んだ段階の中身 */
  function pane(M) {
    const s = M.st, b = ROOMS[s], late = s === 'queue' ? of(M, 'later') : [], l = of(M, s);
    return `${list(M, l, s === 'queue')}${late.length ? `<h2 class="sub">順番はまだ</h2>${list(M, late)}` : ''}${l.length || late.length ? '' : '<p class="list empty">今はありません</p>'}<p class="foot">${UP[s]}</p>${b ? `<a class="btn" href="${esc(M.room(b[1]))}" target="_blank" rel="noopener">${g(G.chat)}${b[0]}</a>` : ''}`;
  }
  /** これから：6つの段階から選ぶ */
  const next = (M) => { const held = of(M, 'hold', 'stop'); return `<ol class="path">${STAGES.map((s) => { const n = of(M, ...same(s)).length; return `<li><button data-st="${s}" aria-pressed="${s === M.st}" class="${n ? '' : 'zero'}"><i>${n}</i>${W[s]}</button></li>`; }).join('')}</ol><div class="pane">${pane(M)}</div>${held.length ? `<details class="rest"><summary>保留・中止${go}</summary>${list(M, held)}</details>` : ''}`; };

  // 流れの記録（story.json）：[日付, 種類, 短い題, 1文の要約, だれが, 'GPT'（点検してもらったとき）]。新しい順に、変わったときだけ足す
  // だれが：小さな印だけ。自分は人の絵、AI は「AI」。司令室か企画室かは、文を開くと出る
  const WHO = { me: ['自分', '<circle cx="12" cy="8" r="4.500"/><path d="M4 21c.8-4.500 3.800-6.500 8-6.500s7.200 2 8 6.500"/>'], hq: ['司令室'], lab: ['企画室'] };
  const ev = ([, k, t, s, w, gpt], p) => { const x = WHO[w] ? w : 'hq', n = WHO[x][0]; return `<li><details class="ev"><summary class="row">${p ? icon(p, 38) : ''}<b>${jp(t)}</b><span class="by ${x}" role="img" aria-label="${n}">${x === 'me' ? g(WHO.me[1]) : 'AI'}</span></summary><div class="more say">${esc(s)}<small>${n}が${k === 'decide' || k === 'stop' ? '決定' : '担当'}${gpt ? '・GPT が点検' : ''}</small>${p ? `<button class="btn" data-p="${esc(p.id)}">${icon(p, 24)}${esc(p.name)}</button>` : ''}</div></details></li>`; };
  const num = (d) => { const [m, x] = d.split('/').map(Number); return m * 100 + x; };
  const date = (ago) => { const d = new Date(Date.now() + 324e5 - ago * 864e5); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  const day = (d) => (d === date(0) ? '今日' : d === date(1) ? '昨日' : d);
  const days = (l) => { const o = []; for (const e of l) { const d = (e.e || e)[0]; if (o[o.length - 1]?.[0] !== d) o.push([d, []]); o[o.length - 1][1].push(e); } return o; };
  const more = (n, body, open) => (n ? `<details class="rest" ${open ? 'open' : ''}><summary>ほか ${n}${go}</summary>${body}</details>` : '');
  /** これまで：全部のプロジェクトの動きを、新しい日から */
  function past(M, max = 60) {
    const age = (d) => (num(d) > num(date(0)) ? num(d) - 1300 : num(d)); // 年をまたいだら、去年の日付として並べる
    const l = projects(M).flatMap((p) => (p.log || []).map((e) => ({ e, p }))).sort((a, b) => age(b.e[0]) - age(a.e[0])).slice(0, max);
    return l.length ? days(l).map(([d, x], i) => `<details class="dayb" ${i ? '' : 'open'}><summary><h2>${esc(day(d))}</h2>${go}</summary><ul class="list">${x.map(({ e, p }) => ev(e, p)).join('')}</ul></details>`).join('') : '<p class="list empty">まだ記録がありません</p>';
  }

  const stage = (l) => `${W[l.stage].replace(/（.*/, '')}${/^(live|verify|build)$/.test(l.stage) ? '中' : ''}`;
  /** 1つの項目。題だけを見せ、押すと 次・今・理由 が出る */
  const item = (i, open, can) => `<li><details class="it" ${open ? 'open' : ''} name="it"><summary class="row">${can ? tick.replace('class="g"', 'class="g tk"') : ring(i.stage)}<b>${jp(can ? i.name : i.short || i.name)}</b>${go}</summary><div class="more"><dl>${[['名前', !can && i.short ? i.name : ''], ['段階', can ? '' : stage(i)], ['次', i.next], ['今', i.where], ['理由', i.why]].map(([k, v]) => (v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '')).join('')}</dl>${i.url ? `<a class="btn" href="${esc(i.url)}" target="_blank" rel="noopener">${g(G.chat)}スレッド</a>` : ''}</div></details></li>`;
  /**
   * プロジェクトの画面。上に自分がやること（返事待ち）、その下は3つの問いを切りかえて見る。
   * これから＝次は何をする？ ／ できること＝今、何ができる？ ／ これまで＝どうしてこうなった？
   */
  function sheet(M, id, open, seg) {
    const p = find(M, id); if (!p) return '';
    const pick = (...s) => p.items.filter((i) => s.includes(i.stage));
    const list = (l, can) => `<ul class="list">${l.map((i) => item(i, i.id === open, can)).join('')}</ul>`;
    const cut = (l, max, f) => { const n = l.length > max ? max - 1 : l.length, rest = l.slice(n); return l.length ? f(l.slice(0, n)) + more(rest.length, f(rest), rest.some((i) => i.id === open)) : ''; };
    const next = [...pick('build', 'verify'), ...pick('live').filter((i) => i.next), ...pick('queue', 'later', 'plan', 'idea')], held = pick('hold', 'stop'), can = pick('live').filter((i) => i.name !== p.name);
    const tabs = [
      ['next', 'これから', cut(next, 6, (l) => list(l)) + (held.length ? `<details class="rest" ${held.some((i) => i.id === open) ? 'open' : ''}><summary>保留・中止${go}</summary>${list(held)}</details>` : '')],
      ['can', 'できること', (can.length ? list(can, 1) : '') + (p.know?.length ? `<h2 class="sub">仕様と注意点</h2><ul class="know">${p.know.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '')],
      ['past', 'これまで', days(p.log || []).map(([d, l]) => `<h2 class="sub">${esc(day(d))}</h2><ul class="list" style="--in:16px">${l.map((e) => ev(e)).join('')}</ul>`).join('')],
    ].filter((t) => t[2]), has = open && can.some((i) => i.id === open) && !next.some((i) => i.id === open) ? 'can' : seg, at = Math.max(0, tabs.findIndex((t) => t[0] === has));
    return `<div class="fill" style="${color(p)}"><div class="bar"><div class="id">${icon(p, 60)}<h3 id="dt">${esc(p.name)}<small>${jp(p.what || stage(p.lead))}</small></h3><button class="x" data-close aria-label="閉じる">${cross}</button></div>${tabs.length > 1 ? `<div class="seg" style="--n:${tabs.length};--at:${at}"><i></i>${tabs.map(([k, t], i) => `<button data-seg="${k}" aria-pressed="${i === at}">${t}</button>`).join('')}</div>` : ''}</div>${p.asks.map((r) => ask(M, r)).join('')}${tabs.map(([k, , h], i) => `<section data-pane="${k}" ${i === at ? '' : 'hidden'}>${h}</section>`).join('')}</div>`;
  }

  const TABS = [['past', 'これまで', g('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>')], ['home', 'ホーム', g('<path d="M4 11.500 12 5l8 6.500V20h-5.500v-5h-5v5H4z"/>')], ['next', 'これから', g('<path d="M4 20h5v-5h5v-5h5V5"/><path d="m15.500 5 3.500 0 0 3.500"/>')]];
  return {
    TABS, sheet, pane, W,
    page: (M, tab) => (tab === 'home' ? asks(M) + grid(M) : tab === 'past' ? past(M) : next(M)),
    wide: (M) => `${asks(M)}<div class="two"><section>${grid(M)}<details class="old"><summary><h2>これまで${go}</h2></summary>${past(M)}</details></section><aside><h2>これから</h2>${next(M)}</aside></div>`,
    nav: (M, tab) => { const n = M.src === 'wait' ? 0 : M.replies.length; return `<i></i>${TABS.map(([id, t, s]) => `<button data-tab="${id}" ${id === tab ? 'aria-current="page"' : ''}>${s}${t}${id === 'home' && n ? `<em class="num" aria-label="返事待ち ${n}件">${n}</em>` : ''}</button>`).join('')}`; },
  };
})();
