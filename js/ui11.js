/* 道しるべ（今後の解放）と、スキルごとの進化・融合の条件 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;

/* ---------- 道しるべ ---------- */
const WHAT = {
  dex: 'すべてのスキルの入手先と進化先を調べられる', eat: '撃破後の数秒だけ「喰らう」。少し成長し、運が良ければ大成長', core: '弱点コアを砕くと追撃。なぞって斬り、輪で締める', burst: 'ゲージが満ちたら1タップ。大群を一掃し、魔核解放から締めの一撃へ',
  parry: '大技の直前に打ち消して反撃', evolve: 'スキルをより強い姿へ', fuse: '2つのスキルから新しい技を生む', awaken: '3つの道を選び、固有スキルを得る', bmat: '主の素材で、主の力を宿した武器・防具を作る', recall: '倒した主と、縛りをつけて再び戦う', chain: '状態を帯びた敵に別の属性を当てて反応を起こす', crave: '次々に現れる欲求を満たし、終わりなく成長する', ripen: '技を一時手放して育て、性質を伸ばす', vow: '縛りと主の格を自分で選んで主に挑む',
  line: '竜・魔・天の分岐進化。姿が変わる', blood: 'HPを払う代わりに強い、新しい属性', bounty: '固有能力を持つ24体に挑む', mark: 'スキルに刻印を刻んで性質を変える', regalia: '強者の遺した装具。組をそろえると特別な効果', third: '2回進化した技が、2つの道のどちらかへ',
};
function steps(s) {
  const list = C.UNLOCKS.map((u) => ({ area: u.area, n: u.n, d: WHAT[u.k] || '', done: C.has(s, u.k) }));
  const add = (area, n, d, done) => list.push({ area, n, d, done: done === undefined ? s.unlocked >= area : done });
  add(C.MUTANT_AREA + 1, '変異個体', '制覇した土地にまれに現れ、異界の証を落とす');
  add(C.NORMAL_FROM, '敵の固有能力と階級', '10エリア以降の魔物は能力を持つ。敵の名前の下に表示される');
  add(C.LAW.from, '土地の掟', '土地ごとに強まる属性と弱まる属性がある');
  add(C.STRONG.from, '強敵再戦', '倒した主が特徴を持って戻る。初勝利で全能力が伸びる');
  add(0, '称号', '成長タブで獲得状況を確認し、1つだけ装着できる');
  add(48, '回廊の主', '無限回廊の10層ごとに限定の主と記録');
  add(30, '系譜の第2段階', '姿と力がさらに変わる'); add(42, '系譜の第3段階', '最後の姿へ');
  add(32, '高難易度の試練と権能', 'いつでも挑める強敵10体。権能を持ち帰る');
  add(48, '第3段階', '上位世界16エリアと物語の結末');
  add(64, '根源の先', '上位世界をすべて越える');
  return list.sort((a, b) => a.area - b.area);
}
X.what = WHAT;
X.road = function (p) {
  const { el, state } = K(), list = steps(state), next = list.find((x) => !x.done);
  p.append(el('h2', '', `道しるべ <small>制覇 ${state.unlocked}エリア</small>`));
  if (next) p.append(el('article', 'item road next', `<header><b>次の解放：${next.n}</b><em>あと${Math.max(1, next.area - state.unlocked)}エリア</em></header><p class="sub">${next.d}</p>`));
  const more = C.unread(state).length, frag = C.fragCount(state), R = D.rankup(state.lv);
  p.append(el('ul', 'secrets', [
    `<li>次の位階「${R.next.n}」：Lv${R.next.lv}</li>`,
    state.lv < 30 ? `<li>${C.slotHint(state) || 'Lv30でスキル枠+1'}</li>` : '',
    `<li>章の物語：4エリア制覇ごと${more ? `（未読${more}）` : ''}／記憶の欠片：2エリアごと（${frag}/${C.STORY.FRAGS.length}）</li>`,
    state.tale.ending ? `<li>${C.canNameless(state) ? '「世界」の地図に、何かが現れている' : '？？？：すべての記憶を思い出すと……'}</li>` : '',
  ].join('')));
  p.append(el('h2', '', `これから <small>解放 ${list.filter((x) => x.done).length}/${list.length}</small>`));
  for (const x of list.filter((y) => !y.done)) p.append(el('article', 'item road', `<header><b>${x.n}</b><em>${x.area}エリア制覇</em></header><p class="sub">${x.d}</p>`));
  p.append(el('h2', '', '解放済み'), el('ul', 'secrets', list.filter((x) => x.done).map((x) => `<li class="found">✓ ${x.n} ― ${x.d}</li>`).join('')));
};

/* ---------- 進化・融合の条件 ---------- */
const area = (k) => C.UNLOCKS.find((u) => u.k === k).area;
const mark = (ok, t) => `<span class="${ok ? 'ok' : 'ng'}">${t}</span>`;
X.condHtml = function (id) {
  const { state } = K(), k = C.SKILL[id], me = state.skills[id], base = k.base || id.replace(/(\+|\*[ab])+$/, ''), out = [];
  const stage = k.stage || (id.match(/\+/g) || []).length, third = id.includes('*'), aw = /^aw/.test(id);
  /* 進化 */
  if (third) out.push('<b>進化</b>：第3進化を終えている。魔晶でもう一方の道へ切り替えられる');
  else if (aw) out.push(`<b>進化</b>：覚醒スキルは通常の進化をせず、第3進化で2つの道へ（${area('third')}制覇）`);
  else if (stage >= 2) out.push(`<b>進化</b>：2回進化済み。次は第3進化（${area('third')}制覇）`);
  else if (k.rank >= D.RANKS.length - 1) out.push(`<b>進化</b>：階級の上限。次は第3進化で2つの道へ（${area('third')}制覇）`);
  else {
    const next = C.ensure(id + '+'), lv = (stage ? 16 : 7) + k.rank, pro = stage ? 3 : 1, q = me && C.evolveNeed(state, id);
    const parts = [mark(me && me.lv >= lv, `Lv${lv}`), mark(me && C.proLevel(me.pro) >= pro, `熟練度${pro}`)];
    if (q) parts.push(mark(state.gold >= q.gold, `魔晶${fmt(q.gold)}`), mark(state.mats[q.mat] >= q.n, `${D.AREAS[q.mat].mat}${q.n}`));
    out.push(`<b>進化</b>：→「${next ? next.n : '？？？'}」　${parts.join(' ')}${C.has(state, 'evolve') ? '' : `（${area('evolve')}制覇で解放）`}`);
    if (!stage) { const last = C.ensure(id + '++'); if (last) out.push(`その次：「${last.n}」　その先は第3進化（${area('third')}制覇）`); }
  }
  /* 融合 */
  const seal = C.sealOf(state, id);
  out.push(`<b>融合</b>：${seal ? `封印中は素材にできない（${seal.next}制覇でさらに解ける）` : `${mark(me && me.lv >= 5, 'Lv5以上')}の2つを選ぶ。素材は失われない`}${C.has(state, 'fuse') ? '' : `（${area('fuse')}制覇で解放）`}`);
  for (const h of C.SECRET.filter((x) => x.a === base || x.b === base)) {
    const other = h.a === base ? h.b : h.a, has = !!(state.skills[C.hooks.alias(state, other)] || state.evolved[other]), o = C.SKILL[other], found = !!state.secrets[h.id];
    if (o.hidden && !has) continue;
    out.push(`秘伝「${found ? h.n : '？？？'}」：相手は${has || found ? `「${o.n}」${has ? '（所持）' : ''}` : '？？？'}${h.awk ? `・覚醒${h.awk}回以上` : ''}　<i>${h.hint}</i>`);
  }
  const react = Object.entries(C.REACT).filter(([key]) => key.split('+').includes(k.el)).map(([key, r]) => { const o = key.split('+').find((x) => x !== k.el); return `${D.ELEMENTS[o].n}→${r.n}`; });
  if (react.length) out.push(`融合反応（相手の属性）：${react.join('、')}`);
  return out.map((x) => `<p>${x}</p>`).join('');
};
const opened = new Set();
X.cond = function (box, id) {
  const { el } = K(), show = opened.has(id), w = el('div', 'condbox');
  const head = el('button', 'markhead', `進化・融合の条件　${show ? '▲' : '▼'}`); head.dataset.k = 'condhead';
  head.onclick = () => { F.SFX.tap(); if (show) opened.delete(id); else opened.add(id); K().render(); };
  w.append(head); if (show) w.append(el('div', 'cond', X.condHtml(id))); box.append(w);
};
})();
