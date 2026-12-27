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
  const go = g('<path d="m9 5 7 7-7 7"/>'), dn = g('<path d="m4 8.5 8 7 8-7"/>').replace('class="g"', 'class="g ch"'), cross = g('<path d="M6 6l12 12M18 6 6 18"/>'), tick = g('<path d="M5 12.500l4.500 4.500L19 7.500"/>');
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

  const num = (d) => { const [m, x] = d.split('/').map(Number); return m * 100 + x; };
  const date = (ago) => { const d = new Date(Date.now() + 324e5 - ago * 864e5); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  const age = (d) => (num(d) > num(date(0)) ? num(d) - 1300 : num(d)); // 年をまたいだら、去年の日付として並べる
  /** 何日前か */
  const since = (d) => { if (!d) return 999; const [m, x] = d.split('/').map(Number), t = new Date(Date.now() + 324e5), y = t.getUTCFullYear() - (num(d) > num(date(0)) ? 1 : 0); return Math.round((Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(y, m - 1, x)) / 864e5); };
  /** 返事待ちの札。質問・今の状況・おすすめを1つずつ。押すとスレッドが開き、続きはそこで読む */
  const macIcon = (m) => m ? `<em class="mac ${m === '操作' ? 'do' : 'on'}" role="img" aria-label="${m === '操作' ? 'Mac で操作が必要' : 'Mac を開いておく必要'}">${g(m === '操作' ? '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19M11 8.500l4 2-1.700.6-.6 1.700z"/>' : '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19"/>')}<i></i></em>` : '';
  const replyAt = (s) => {
    const m = String(s || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})$/);
    if (!m) return '';
    const t = new Date(Date.now() + 324e5), [, y, mo, d, h, mi] = m;
    return +y === t.getUTCFullYear() && +mo === t.getUTCMonth() + 1 && +d === t.getUTCDate() ? `本日${+h}:${mi}更新` : `${+mo}月${+d}日 ${+h}:${mi}更新`;
  };
  const ask = (M, r, compact, hideAb) => {
    const p = find(M, M.owner(r)) || { ...OTHER, name: '開発司令室' }, ti = /[？?]$/.test(r.title) || /^①/.test(r.ask || '') ? r.title : r.ask || r.title;
    // 札の上に名前が出ているので、質問の頭の「〇〇の」はくり返さない
    const head = p.name + 'の', flat = ti.replace(/^(\S+)\s+の/, '$1の'), q = flat.startsWith(head) && flat.length > head.length + 4 ? flat.slice(head.length).trim() : ti;
    // 「〇〇は〜です」という紹介は印と名前で分かるので、今どうなったかの文だけを出す
    const said = String(r.about || '').match(/[^。]+。?/g) || [], tell = said.length > 1 && /です。$/.test(said[0]) ? said.slice(1) : said;
    const at = replyAt(r.at), ab = !hideAb && tell.length ? `<span class="ab">${tell.map((t) => `<span>${jp(t.replace(/。$/, ''))}</span>`).join('')}</span>` : '';
    if (compact) return `<a class="ask" style="${color(p)}" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="tx">${macIcon(r.mac)}<b class="q">${jp(q)}</b>${ab}${at ? `<time class="at">${esc(at)}</time>` : ''}</span><span class="go">${go}</span></a>`;
    return `<a class="ask" style="${color(p)}" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="hd">${icon(p, 34)}<span>${esc(p.name)}</span>${macIcon(r.mac)}</span><b class="q">${jp(q)}</b>${ab}<span class="go">${at ? `<time class="at">${esc(at)}</time>` : ''}${go}</span></a>`;
  };
  function asks(M) {
    if (M.src === 'wait') return '<div class="wait" aria-label="返事待ちを確認しています"></div>';
    const warn = M.src === 'old' ? '<p class="warn">最新の返事待ちを読めませんでした。前の控えです。</p>' : '', l = M.replies;
    if (!l.length) return warn || `<div class="done"><i>${tick}</i><p>返事はすべて済みました</p></div>`;
    return `${warn}<div class="deck">${l.map((r) => ask(M, r)).join('')}</div>${l.length > 1 ? `<div class="dots" aria-hidden="true">${l.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}`;
  }
  const dot = '<i class="new" role="img" aria-label="新しい動き"></i>';
  /** プロジェクト：印・名前・いちばん新しい変化。前に見たあとで動いたものは青い点、1週間より長く開いていないものは、最後に開いた日からの日数 */
  const tile = (M, p) => { const e = p.log?.[0], n = M.away(p.id); return `<li><button class="row tile" data-p="${esc(p.id)}">${icon(p, 48)}<span><b>${jp(p.name)}</b><small>${jp(e ? e[2] : p.what || p.lead.name)}</small></span>${n > 6 ? `<time>${n}日前</time>` : ''}${p.moved || M.fresh[p.id] ? dot : ''}</button></li>`; };
  // ホームに並ぶのは、開発が始まったもの。まだ案だけのものは「これから」に置く
  const grid = (M) => { const l = projects(M).filter((p) => p.asks.length || p.items.some((i) => STEP[i.stage] > 3)).sort((a, b) => since(a.log?.[0]?.[0]) - since(b.log?.[0]?.[0])); return `<h2 class="pj">プロジェクト</h2><ul class="grid">${l.map((p) => tile(M, p)).join('')}</ul>`; };

  // どうすれば次の段階へ進むか。段階ごとに1文だけ
  const UP = {
    idea: 'AI が1つずつ選び、中身を固めます。', plan: '固まったら、作るかを聞きます。', queue: '開発が空いたら、上から始めます。',
    build: '同時に進めるのは2つまでです。', verify: '試して OK をもらえたら、稼働へ進みます。', live: '毎日使えるものです。',
  };
  const STAGES = ['idea', 'plan', 'queue', 'build', 'verify', 'live'], ROOMS = { queue: ['順番を変える', 'hq'], idea: ['先に進める', 'lab'] };
  const of = (M, ...s) => M.D.items.filter((i) => s.includes(i.stage)), same = (s) => (s === 'queue' ? ['queue', 'later'] : [s]);
  const proj = (M, i) => [...(M.D.projects || []), OTHER].find((x) => x.id === i.project) || OTHER;
  const row = (p, i, n) => `<li><button class="row" data-p="${esc(p.id)}" data-i="${esc(i.id)}">${n ? `<span class="no${n === 1 ? ' on' : ''}">${n}</span>` : ''}<b>${jp(i.short && i.stage !== 'live' && i.stage !== 'verify' ? i.short : i.name)}</b></button></li>`;
  const list = (M, l, num) => {
    if (!l.length) return '';
    const groups = [], map = new Map();
    l.forEach((i, k) => {
      const p = proj(M, i), n = num ? k + 1 : 0;
      if (num) {
        const last = groups[groups.length - 1];
        if (last && last.p.id === p.id) last.items.push([i, n]);
        else groups.push({ p, items: [[i, n]] });
      } else {
        let gr = map.get(p.id);
        if (!gr) { gr = { p, items: [] }; map.set(p.id, gr); groups.push(gr); }
        gr.items.push([i, 0]);
      }
    });
    return groups.map((gr) => `<div class="pgrp${num ? ' pnumg' : ''}"><h3 class="phd">${icon(gr.p, 22)}<span>${esc(gr.p.name)}</span></h3><ul class="list${num ? ' pnum' : ''}">${gr.items.map(([i, n]) => row(gr.p, i, n)).join('')}</ul></div>`).join('');
  };
  /** 選んだ段階の中身 */
  function pane(M) {
    const s = M.st, b = ROOMS[s], late = s === 'queue' ? of(M, 'later') : [], l = of(M, s);
    return `${list(M, l, s === 'queue')}${late.length ? `<h2 class="sub">順番はまだ</h2>${list(M, late)}` : ''}${l.length || late.length ? '' : '<p class="list empty">今はありません</p>'}<p class="foot">${UP[s]}</p>${b ? `<a class="btn" href="${esc(M.room(b[1]))}" target="_blank" rel="noopener">${g(G.chat)}${b[0]}</a>` : ''}`;
  }
  /** これから：6つの段階から選ぶ */
  const next = (M) => { const held = of(M, 'hold', 'stop'); return `<ol class="path">${STAGES.map((s) => { const n = of(M, ...same(s)).length; return `<li><button data-st="${s}" aria-pressed="${s === M.st}" class="${n ? '' : 'zero'}"><i>${n}</i>${W[s]}</button></li>`; }).join('')}</ol><div class="pane">${pane(M)}</div>${held.length ? `<details class="rest"><summary>保留・中止${go}</summary>${list(M, held)}</details>` : ''}`; };

  // 流れの記録（story.json）：[日付, 種類, 短い題, 1文の要約, だれが, 'GPT'（点検してもらったとき）]。新しい順に、変わったときだけ足す
  const WHO = { me: '自分', hq: '司令室', lab: '企画室' };
  const dotEnd = (s) => { const t = String(s || '').trim(); return t ? (/[。？！?!]$/.test(t) ? t : `${t}。`) : ''; };
  const story = ([, k, t, s, w, gpt], fresh) => {
    const n = WHO[w] || WHO.hq, body = dotEnd(s);
    return `<article><h3>${fresh ? dot : ''}${jp(t)}</h3>${body ? `<p>${esc(body)}</p>` : ''}<small>${n}が${k === 'decide' || k === 'stop' ? '決定' : '担当'}${gpt ? '・GPT が点検' : ''}</small></article>`;
  };
  const day = (d) => (d === date(0) ? '今日' : d === date(1) ? '昨日' : d);
  const days = (l) => { const o = []; for (const e of l) { const d = e[0]; if (o[o.length - 1]?.[0] !== d) o.push([d, []]); o[o.length - 1][1].push(e); } return o; };
  const more = (n, body, open) => (n ? `<details class="rest" ${open ? 'open' : ''}><summary>ほか ${n}${go}</summary>${body}</details>` : '');
  /** 1つのプロジェクトの経緯を、日ごとに読みやすく */
  const history = (M, p) => {
    const log = p.log || [], n = M.fresh[p.id] || 0;
    let idx = 0;
    return days(log).map(([d, l]) => `<h2 class="sub">${esc(day(d))}</h2><div class="story">${l.map((e) => story(e, idx++ < n)).join('')}</div>`).join('');
  };
  /** 経緯があるプロジェクト。新しく動いた順 */
  const told = (M) => projects(M).filter((p) => p.log?.length).sort((a, b) => age(b.log[0][0]) - age(a.log[0][0]));
  /** これまで：上の印で選ぶ（横に払っても替わる）。1度に見るのは1つのプロジェクトだけ */
  function past(M) {
    const l = told(M); if (!l.length) return '<p class="list empty">まだ記録がありません</p>';
    const p = l.find((x) => x.id === M.pj) || l[0]; M.pj = p.id;
    return `<div class="chips">${l.map((x) => `<button data-pj="${esc(x.id)}" aria-pressed="${x.id === p.id}" >${icon(x, 48)}<span>${esc(x.name)}</span>${(M.fresh[x.id] || 0) ? dot : ''}</button>`).join('')}</div><div class="hpane">${history(M, p)}</div>`;
  }

  /** 1つの項目。題だけを見せ、押すと 次・今・理由 が段落で出る */
  const sign = (i) => (i.stage === 'live' ? '次' : W[i.stage].slice(0, 2));
  const item = (i, open, can, again, pName) => {
    const title = can ? i.name : i.stage === 'live' ? i.next : i.short || i.name;
    const name = !can && (i.short || i.stage === 'live') && i.name && i.name !== pName ? i.name : '';
    const rawNext = (!can && i.stage === 'live' ? '' : String(i.next || '').trim());
    const nextLine = rawNext && rawNext !== String(title || '').trim() ? dotEnd(/^次[はに、]/.test(rawNext) ? rawNext : `次は、${rawNext}`) : '';
    const whereLine = dotEnd(i.where), whyLine = dotEnd(i.why);
    const body = [name && `<p class="mt">${esc(name)}</p>`, nextLine && `<p>${esc(nextLine)}</p>`, whereLine && `<p>${esc(whereLine)}</p>`, whyLine && `<p class="mw">${esc(whyLine)}</p>`].filter(Boolean).join('');
    return `<li><details class="it" ${open ? 'open' : ''} name="it"><summary class="row">${can ? tick.replace('class="g"', 'class="g tk"') : `<em class="sg ${i.stage} ${again ? 'again' : ''}">${sign(i)}</em>`}<b>${jp(title)}</b>${dn}</summary><div class="more">${body}${i.url ? `<a class="th" href="${esc(i.url)}" target="_blank" rel="noopener">スレッド${go}</a>` : ''}</div></details></li>`;
  };
  /**
   * プロジェクトの画面。上に自分がやること（返事待ち）、その下は3つの問いを切りかえて見る。
   * これから＝次は何をする？ ／ できること＝今、何ができる？ ／ これまで＝どうしてこうなった？
   */
  function sheet(M, id, open, seg) {
    const p = find(M, id); if (!p) return '';
    const pick = (...s) => p.items.filter((i) => s.includes(i.stage));
    // 段階の印が同じものは、1つのまとまりにする
    const list = (l, can) => l.reduce((o, i) => { if (!can && o.length && sign(o[o.length - 1][0]) === sign(i)) o[o.length - 1].push(i); else if (can && o.length) o[0].push(i); else o.push([i]); return o; }, []).map((part) => `<ul class="list ${can ? 'can' : ''}">${part.map((i, k) => item(i, i.id === open, can, k > 0 && !can, p.name)).join('')}</ul>`).join('');
    const cut = (l, max, f) => { const n = l.length > max ? max - 1 : l.length, rest = l.slice(n); return l.length ? f(l.slice(0, n)) + more(rest.length, f(rest), rest.some((i) => i.id === open)) : ''; };
    const next = [...pick('build', 'verify'), ...pick('live').filter((i) => i.next), ...pick('queue', 'later', 'plan', 'idea')], held = pick('hold', 'stop'), can = pick('live').filter((i) => i.name !== p.name);
    const tabs = [
      ['next', 'これから', cut(next, 6, (l) => list(l)) + (held.length ? `<details class="rest" ${held.some((i) => i.id === open) ? 'open' : ''}><summary>保留・中止${go}</summary>${list(held)}</details>` : '')],
      ['can', 'できること', (can.length ? list(can, 1) : '') + (p.know?.length ? `<h2 class="sub">仕様と注意点</h2><ul class="know">${p.know.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '')],
      ['past', 'これまで', history(M, p)],
    ].filter((t) => t[2]), has = open && can.some((i) => i.id === open) && !next.some((i) => i.id === open) ? 'can' : seg, at = Math.max(0, tabs.findIndex((t) => t[0] === has));
    const sheetAsk = (r) => {
      const steps = String(r.bg || '').split('。').map((s) => s.trim()).filter(Boolean);
      return steps.length ? `<div class="askw">${ask(M, r, 1, 1)}<p class="bg">${esc(steps.join('。') + '。')}</p></div>` : ask(M, r, 1, 0);
    };
    return `<div class="fill" style="${color(p)}"><div class="bar"><div class="id">${icon(p, 44)}<h3 id="dt">${esc(p.name)}</h3><button class="x" data-close aria-label="閉じる">${cross}</button></div>${tabs.length > 1 ? `<div class="seg" style="--n:${tabs.length};--at:${at}"><i></i>${tabs.map(([k, t], i) => `<button data-seg="${k}" aria-pressed="${i === at}">${t}</button>`).join('')}</div>` : ''}</div>${p.asks.map(sheetAsk).join('')}<div class="panes">${tabs.map(([k, , h], i) => `<section data-pane="${k}" ${i === at ? '' : 'hidden'}>${h}</section>`).join('')}</div></div>`;
  }

  const TABS = [['past', 'これまで', g('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>')], ['home', 'ホーム', g('<path d="M4 11.500 12 5l8 6.500V20h-5.500v-5h-5v5H4z"/>')], ['next', 'これから', g('<path d="M4 20h5v-5h5v-5h5V5"/><path d="m15.500 5 3.500 0 0 3.500"/>')]];
  return {
    TABS, sheet, pane, past, STAGES, W,
    page: (M, tab) => (tab === 'home' ? asks(M) + grid(M) : tab === 'past' ? past(M) : next(M)),
    wide: (M) => `${asks(M)}<div class="two"><section>${grid(M)}<details class="old"><summary><h2>これまで${go}</h2></summary>${past(M)}</details></section><aside><h2>これから</h2>${next(M)}</aside></div>`,
    nav: (M, tab) => { const n = M.src === 'wait' ? 0 : M.replies.length; return `<i></i>${TABS.map(([id, t, s]) => `<button data-tab="${id}" ${id === tab ? 'aria-current="page"' : ''}>${s}${t}${id === 'home' && n ? `<em class="num" aria-label="返事待ち ${n}件">${n}</em>` : ''}</button>`).join('')}`; },
  };
})();
