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
  const track = (stage) => (STEP[stage] ? `<span class="trk" role="img" aria-label="6段階の${STEP[stage]}つ目、${W[stage]}">${[1, 2, 3, 4, 5, 6].map((n) => `<i class="${n <= STEP[stage] ? 'on' : ''}" style="--i:${n}"></i>`).join('')}</span>` : '');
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

  /** 返事待ちの札。質問・今の状況・おすすめを、開かなくても読める。札のどこを押してもスレッドが開く */
  const ask = (M, r) => {
    const p = find(M, M.owner(r)) || { ...OTHER, name: '開発司令室' }, many = /^①/.test(r.ask || '') ? r.ask.split(/(?=[①-⑨])/) : [], q = /[？?]$/.test(r.title) || many.length ? r.title : r.ask || r.title, seen = M.seen(r);
    return `<a class="ask" data-th="${esc(r.th)}" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="hd">${icon(p, 34)}<span class="who"><span>${esc(p.name)}</span></span>${go}</span><b class="q">${jp(q)}</b>${r.about ? `<span class="ab">${esc(r.about)}</span>` : ''}${many.length > 1 ? `<span class="many">${many.slice(1).map((t) => `<span><i>もう1つ</i>${esc(t.slice(1))}</span>`).join('')}</span>` : ''}${r.rec ? `<span class="rec"><i>おすすめ</i>${esc(r.rec)}</span>` : ''}<span class="sent" data-sent="${esc(r.th)}">${seen}</span></a>`;
  };
  function asks(M) {
    if (M.src === 'wait') return '<div class="wait" aria-label="返事待ちを確認しています"></div>';
    const warn = M.src === 'old' ? '<p class="warn">最新の返事待ちを読めませんでした。前の控えです。</p>' : '', l = M.replies;
    if (!l.length) return warn || `<div class="done"><i>${tick}</i><p><b>返事はすべて済みました</b><small>あとは AI が進めます</small></p></div>`;
    return `${warn}<div class="deck">${l.map((r) => ask(M, r)).join('')}</div>${l.length > 1 ? `<div class="dots" aria-hidden="true">${l.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}`;
  }
  /** タイルの説明。もう動いているものは「次：」、作っているものは次の一手 */
  const about = (p) => {
    if (p.what) return p.what;
    const l = p.lead, next = p.items.find((i) => i.stage === 'queue' || i.stage === 'later');
    if (l.stage !== 'live') return l.short || (l.stage === 'idea' && p.items.length === 1 ? l.why : l.name === p.name || p.items.length === 1 ? l.next || l.where || l.why : l.name);
    return l.short || (next ? `次は、${next.short || next.name}` : l.next || l.why);
  };
  const tile = (p) => {
    const l = p.lead, n = p.asks.length;
    return `<button class="tile" data-p="${esc(p.id)}" style="${color(p)}"><span class="nm"><span class="at">${icon(p, 38)}${n ? `<em class="num " aria-label="返事待ち ${n}件">${n}</em>` : ''}</span><b>${jp(p.name)}</b></span><p>${jp(about(p))}</p><span class="ft"><span class="st"><span>${stage(l)}</span>${p.moved ? '<em>動きあり</em>' : p.log?.length ? `<small>${esc(p.log[0][0])} 更新</small>` : ''}</span>${l.stage === 'live' && p.log?.length ? '' : track(l.stage)}${p.log?.length ? `<span class="last">${jp(p.log[0][2])}</span>` : ''}</span></button>`;
  };
  // ホームに並ぶのは、開発が始まったもの。まだ案だけのものは「これから」に置く
  const grid = (M) => { const l = projects(M).filter((p) => p.asks.length || p.items.some((i) => STEP[i.stage] > 3)); return `<h2>プロジェクト<span>${l.length}</span></h2><div class="grid">${l.map(tile).join('')}</div>`; };
  const row = (M, i, n) => { const p = [...(M.D.projects || []), OTHER].find((x) => x.id === i.project) || OTHER; return `<li style="position:relative"><button class="row" data-p="${esc(p.id)}" data-i="${esc(i.id)}">${n ? `<span class="no ${n === 1 ? 'first' : ''}">${n}</span>` : ''}${icon(p, 40)}<span><b>${jp(i.name)}</b><small>${jp(i.stage === 'idea' ? i.why : i.next || i.where || i.why)}</small></span>${go}</button></li>`; };
  const list = (M, title, note, l, num) => (l.length ? `${title ? `<h2>${title}<span>${note}</span></h2>` : ''}<ul class="list">${l.map((i, k) => row(M, i, num && k + 1)).join('')}</ul>` : '');
  const of = (M, ...s) => M.D.items.filter((i) => s.includes(i.stage));
  // 上がり方。どうすれば次へ進むかを、段階ごとに1文で
  const UP = {
    idea: 'AI が1つずつ選び、中身を固めて「企画」にします', plan: '固まったら、作るかを聞きます。OK で「待機」へ',
    queue: '開発が空いたら、上から始めます。同時に2つまで', later: '順番が決まると「次にやる」に入ります',
    build: '作り終えたら、試す段階の「検証」へ', verify: '試して OK をもらえたら「稼働」へ',
  };
  const path = (n, now) => `<ol class="path">${['idea', 'plan', 'queue', 'build', 'verify', 'live'].map((s, i) => `<li class="${now ? (i + 1 === now ? 'now' : i + 1 < now ? 'past' : '') : n[s] ? 'has' : ''}"><i>${now ? '' : n[s] || 0}</i>${W[s]}</li>`).join('')}</ol>`;
  const ROOMS = { queue: ['順番を変える', 'hq'], idea: ['先に進める', 'lab'] };
  const part = (M, stage, l, num, total = l.length) => { const b = ROOMS[stage]; return `<section class="up"><div class="uh"><h2>${W[stage]}<span>${total}</span></h2>${b ? `<a class="cap soft" href="${esc(M.room(b[1]))}" target="_blank" rel="noopener">${b[0]}</a>` : ''}</div><p class="how">${jp(UP[stage])}</p>${total > l.length && l.length ? `<h2 class="sub">次にやる<span>${l.length}</span></h2>` : ''}${l.length ? `<ul class="list">${l.map((i, k) => row(M, i, num && k + 1)).join('')}</ul>` : '<p class="list empty">今はありません</p>'}</section>`; };
  /** これから：近い順に、待機・企画・構想 */
  function next(M) {
    const n = {}; for (const i of M.D.items) { const k = i.stage === 'later' ? 'queue' : i.stage; n[k] = (n[k] || 0) + 1; }
    const later = of(M, 'later');
    return `<div class="flow">${path(n)}<p>思いつきは「構想」から入り、右へ進みます。「開発」が始まると、ホームに並びます。</p></div>${part(M, 'queue', of(M, 'queue'), 1, n.queue || 0)}${later.length ? `<h2 class="sub">順番はまだ<span>${later.length}</span></h2><ul class="list">${later.map((i) => row(M, i)).join('')}</ul>` : ''}${part(M, 'plan', of(M, 'plan'))}${part(M, 'idea', of(M, 'idea'))}${list(M, '保留・中止', '', of(M, 'hold', 'stop'))}`;
  }

  const stage = (l) => `${W[l.stage].replace(/（.*/, '')}${/^(live|verify|build)$/.test(l.stage) ? '中' : ''}`;
  const item = (i, open, f) => { const [a, b] = f(i); return `<li><details ${open ? 'open' : ''} name="it"><summary class="row"><span><b>${jp(a || i.name)}</b>${b ? `<small>${jp(b)}</small>` : ''}</span>${go}</summary><div class="more">${STEP[i.stage] ? path({}, STEP[i.stage]) : ''}<dl>${[['次に上がるには', UP[i.stage]], ['次の一手', i.next === a ? '' : i.next], ['今どこか', i.where], ['なぜやるか', i.why]].map(([k, v]) => (v ? `<dt>${k}</dt><dd>${jp(v)}</dd>` : '')).join('')}</dl>${i.url ? `<a class="btn" href="${esc(i.url)}" target="_blank" rel="noopener"><span>スレッドを開く</span></a>` : ''}</div></details></li>`; };
  // 流れの記録（story.json）：[日付, 種類, タイル用の短い題, 1文の要約, だれが, 'GPT'（点検してもらったとき）]。新しい順に、変わったときだけ足す
  const K = { start: ['開始', '<path d="M12 5v14M5 12h14"/>'], decide: ['決定', '<path d="M5 12.500l4.500 4.500L19 7.500"/>'], live: ['稼働', '<path d="M8 5.500v13l10.500-6.500z"/>'], change: ['変更', '<path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19z"/>'], stop: ['中止', '<path d="M6 6l12 12M18 6 6 18"/>'] };
  // だれが：文の終わりに小さな印だけを置く。自分・司令室・企画室を、色と絵と短い名前で見分ける
  const WHO = {
    me: ['自分', '<circle cx="12" cy="8" r="4.500"/><path d="M4 21c.8-4.500 3.800-6.500 8-6.500s7.200 2 8 6.500"/>'],
    hq: ['司令室', '<path d="M4 9.500 12 4l8 5.500M6.500 9.500V20M17.500 9.500V20M4 20h16"/>'],
    lab: ['企画室', '<path d="M9 18h6M10 21h4M7.500 13.500a6 6 0 1 1 9 0c-1 1.100-1.500 1.900-1.500 3H9c0-1.100-.5-1.900-1.500-3z"/>'],
  };
  const who = (w, k) => { const x = WHO[w] ? w : 'hq'; return `<em class="by ${x}" title="${k === 'decide' ? '決めた人' : '進めた人'}">${g(WHO[x][1])}${WHO[x][0]}</em>`; };
  const entry = ([, k, , s, w, gpt], head = '') => `<span class="tx">${head}<span class="s">${esc(s)} <span class="meta">${who(w, k)}${gpt ? '<em class="by gpt">GPT</em>' : ''}</span></span></span>`;
  const byDay = (l, f) => { let was = ''; return l.map((e) => { const h = e[0] === was ? '' : `<li class="day">${esc(e[0])}</li>`; was = e[0]; return h + f(e); }).join(''); };
  const more = (n, body, open) => (n ? `<details class="rest" ${open ? 'open' : ''}><summary>ほか${n}件${go}</summary>${body}</details>` : '');
  const line = (l) => `<ol class="line">${byDay(l, (e) => `<li><i class="pt ${esc(e[1])}"></i>${entry(e)}</li>`)}</ol>`;
  const story = (p) => { const l = p.log || []; return l.length ? `<h2>これまでの経緯<span>${l.length}</span></h2><div class="hist">${line(l.slice(0, 3))}</div>${more(l.length - 3, `<div class="hist">${line(l.slice(3))}</div>`)}` : ''; };
  const know = (p) => (p.know?.length ? `<h2>仕様と注意点</h2><ul class="know">${p.know.map((t) => `<li>${jp(t)}</li>`).join('')}</ul>` : '');
  /** これまで：全部のプロジェクトの動きを、新しい日から */
  function past(M, max = 60) {
    const num = (d) => { const [m, x] = d.split('/').map(Number); return m * 100 + x; }, now = new Date(Date.now() + 324e5), today = (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
    const age = (d) => (num(d) > today ? num(d) - 1300 : num(d)); // 年をまたいだら、去年の日付として並べる
    const l = projects(M).flatMap((p) => (p.log || []).map((e) => ({ e, p }))).sort((a, b) => age(b.e[0]) - age(a.e[0])).slice(0, max);
    let was = '', h = '';
    for (const { e, p } of l) { if (e[0] !== was) { h += `${was ? '</ul></details>' : ''}<details class="dayb" ${was ? '' : 'open'}><summary><h2 class="sub">${esc(e[0])}<span>${l.filter((x) => x.e[0] === e[0]).length}</span>${go}</h2></summary><ul class="list">`; was = e[0]; } h += `<li><button class="row ev" data-p="${esc(p.id)}">${icon(p, 34)}${entry(e, `<small>${esc(p.name)}</small>`)}</button></li>`; }
    return h ? h + '</ul></details>' : '<p class="list empty">まだ記録がありません</p>';
  }
  /**
   * プロジェクトの画面。久しぶりに開いた開発者の問いに、上から順に答える。
   * 自分がやることは？（返事待ち）→ 次は何をする？ → 今、何ができる？ → どうしてこうなった？（経緯と注意点）
   */
  function sheet(M, id, open) {
    const p = find(M, id); if (!p) return '';
    const pick = (...s) => p.items.filter((i) => s.includes(i.stage));
    const list = (l, f) => `<ul class="list">${l.map((i) => item(i, i.id === open, f)).join('')}</ul>`;
    const part = (t, l, f, max = 3) => { if (!l.length) return ''; const cut = l.length > max ? max - 1 : l.length, rest = l.slice(cut); return `<h2>${t}<span>${l.length}</span></h2>${list(l.slice(0, cut), f)}${more(rest.length, list(rest, f), rest.some((i) => i.id === open))}`; };
    // 動いているものの「次の一手」も、次にやることに入れる
    const doing = [...pick('build', 'verify'), ...pick('live').filter((i) => i.next)], next = [...doing, ...pick('queue', 'later')];
    // 今どこにいるかを1文で。作っているもの・試しているものがあればそれを、なければ中心の項目の今を出す
    const at = pick('build', 'verify').find((i) => i.name !== p.name), here = at ? `今は「${at.short || at.name}」を${stage(at)}です` : p.lead.where;
    return `<div class="fill" style="${color(p)}"><div class="bar">${icon(p, 56)}<h3 id="dt">${esc(p.name)}<em class="stg">${stage(p.lead)}</em><small>${jp(p.what || '')}</small></h3><button class="x" data-close aria-label="閉じる">${cross}</button></div>${here ? `<p class="here">${esc(here)}</p>` : ''}${p.asks.map((r) => ask(M, r)).join('')}${part('次にやること', next, (i) => (doing.includes(i) ? [i.next, i.name === p.name ? '' : i.name] : [i.name, i.next || '順番はまだ決まっていません']))}${part('今できること', pick('live').filter((i) => i.name !== p.name), (i) => [i.name, ''], 4)}${story(p)}${know(p)}${part('思いついた案', pick('plan', 'idea'), (i) => [i.name, i.next || i.why])}${part('保留・中止', pick('hold', 'stop'), (i) => [i.name, i.where])}</div>`;
  }

  const TABS = [['past', 'これまで', g('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>')], ['home', 'ホーム', g('<path d="M4 11.500 12 5l8 6.500V20h-5.500v-5h-5v5H4z"/>')], ['next', 'これから', g('<path d="M4 20h5v-5h5v-5h5V5"/><path d="m15.500 5 3.500 0 0 3.500"/>')]];
  return {
    TABS, sheet, W,
    page: (M, tab) => (tab === 'home' ? asks(M) + grid(M) : tab === 'past' ? past(M) : next(M)),
    wide: (M) => `${asks(M)}<div class="two"><section>${grid(M)}<details class="old"><summary><h2>これまでの経緯${go}</h2></summary>${past(M)}</details></section><aside><h2>これから</h2>${next(M)}</aside></div>`,
    nav: (M, tab) => { const n = M.src === 'wait' ? 0 : M.replies.length; return `<i></i>${TABS.map(([id, t, s]) => `<button data-tab="${id}" ${id === tab ? 'aria-current="page"' : ''}>${s}${t}${id === 'home' && n ? `<em class="num" aria-label="返事待ち ${n}件">${n}</em>` : ''}</button>`).join('')}`; },
  };
})();
