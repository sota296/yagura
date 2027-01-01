/*
 * 中身の出どころ（専用ページの版）。この置き場所には、プロジェクトの名前も返事待ちも置かない。
 * 開くためのリンクの # の後ろに、入口の番号（d）と鍵（k）が入っている。# の後ろは、どのサーバーにも送られない。
 * 鍵が合うときだけ、入口（Google の GAS）が中身を返す。
 */
window.Src = (() => {
  const mem = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { /* 覚えられなくても動く */ } return null; };
  const STAGE = { 構想: 'idea', 企画: 'plan', 待機: 'queue', '待機（順番はまだ）': 'later', 開発: 'build', 検証: 'verify', 稼働: 'live', 保留: 'hold', 中止: 'stop' };
  const KIND = { 開始: 'start', 決定: 'decide', 稼働: 'live', 変更: 'change', 中止: 'stop' }, WHO = { 自分: 'me', 司令室: 'hq', 企画室: 'lab' };
  let rooms = {};
  /** リンクに入っていた入口と鍵。2つは必ず組で使う（別のリンクの入口に、覚えた鍵を送らないため） */
  function pass() {
    const q = new URLSearchParams(location.hash.slice(1)), d = q.get('d'), k = q.get('k');
    if (/^[\w-]{20,200}$/.test(d || '') && /^[\w-]{40,100}$/.test(k || '')) { mem('yagura-pass', { d, k }); return { d, k }; }
    return mem('yagura-pass');
  }
  /** 表の行を、画面が使う形に直す。形のおかしい行は飛ばす */
  function read(t) {
    const say = (c) => String(c ?? '').trim(), story = {}, projects = [];
    for (const [id, name, what, icon, color, ...know] of t['プロジェクト'].slice(1)) if (say(id) && say(name)) { projects.push({ id, name, icon, color }); story[id] = { what, know: know.filter(say), log: [] }; }
    for (const [day, p, kind, title, text, who, mark] of t['経緯'].slice(1)) if (/^\d+\/\d+$/.test(day) && story[p] && KIND[kind] && say(text)) story[p].log.push([day, KIND[kind], title, text, WHO[who] || 'hq', ...(say(mark) ? [mark] : [])]);
    // スレッドの欄は「cmsg_…」。企画室のものは「企画室 cmsg_…」
    const link = (x) => { const m = say(x).match(/^(企画室 )?(cmsg_\w+)$/); return m ? `https://claude.ai/code/project/${m[1] ? rooms.lab : rooms.hq}?thread=${m[2]}` : ''; };
    const num = (d) => d.split('/').reduce((a, n) => a * 100 + +n, 0), top = new Date(Date.now() + 324e5), today = (top.getUTCMonth() + 1) * 100 + top.getUTCDate(), age = (d) => (num(d) > today ? num(d) - 1300 : num(d));
    for (const p of Object.values(story)) p.log.sort((a, b) => age(b[0]) - age(a[0]));
    const [[, at], , ...rows] = t['進み具合'];
    const items = rows.filter((r) => say(r[0]) && STAGE[r[2]]).map(([id, project, stage, name, short, where, next, why, th, wait]) => ({ id, project, stage: STAGE[stage], name, short, where, next, why, url: link(th), wait: say(wait) }));
    if (!projects.length || !items.length || !/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(at)) throw 0;
    const plans = {};
    if (Array.isArray(t['企画書'])) {
      for (const r of t['企画書'].slice(1)) {
        if (!Array.isArray(r)) continue;
        const id = say(r[0]), raw = say(r[1]);
        if (!id || !raw) continue;
        try {
          const v = JSON.parse(raw);
          if (v && typeof v === 'object' && !Array.isArray(v)) plans[id] = v;
        } catch { /* JSON が壊れた行は飛ばす */ }
      }
    }
    return [{ updated: at.slice(0, 16).replace(' ', 'T') + ':00+09:00', projects, items, replies: [] }, story, plans];
  }
  async function ask(p) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000);
    try {
      const r = await fetch(`https://script.google.com/macros/s/${p.d}/exec`, { method: 'POST', body: JSON.stringify({ k: p.k }), headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', signal: stop.signal });
      if (!r.ok) throw new Error('http'); return await r.json();
    } finally { clearTimeout(t); }
  }
  return {
    hash: false,
    rooms: () => rooms,
    start({ board, table, old, fail }) {
      const p = pass(), CLOSED = 'この端末は、まだつながっていません。<br>スプレッドシート「返事待ち表」の「Yagura を開く」にあるリンクから開いてください。';
      if (!p) return fail(CLOSED);
      let shown = '', busy = false;
      // 前に見た中身をすぐ出してから、新しいものに替える
      const show = (r, fresh) => { rooms = r.rooms; const key = JSON.stringify([r.tabs['プロジェクト'], r.tabs['進み具合'], r.tabs['経緯'], r.tabs['企画書'] || null]); if (key !== shown) { board(...read(r.tabs)); shown = key; } if (fresh) table(r.tabs['司令室']); };
      const kept = mem('yagura-kept'); if (kept) try { show(kept); } catch { /* 前の形のものは使わない */ }
      const go = async () => {
        if (busy || document.visibilityState === 'hidden') return; busy = true;
        try { const r = await ask(p); if (r.ok) { show(r, true); mem('yagura-kept', r); } else if (r.e === 'key') { mem('yagura-kept', null); fail(CLOSED); } else throw 0; } catch { old(); fail(); } finally { busy = false; }
      };
      go(); setInterval(go, 60000); document.addEventListener('visibilitychange', go); addEventListener('online', go);
    },
  };
})();
