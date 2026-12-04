/* 使命・道具の画面と、章ごとのスキル図鑑 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;
const tag = (id, n) => `<span class="itm" style="--c:${C.ITEM[id].c}">${C.ITEM[id].n}${n ? '×' + n : ''}</span>`;
const tags = (r) => Object.entries(r).map(([k, n]) => tag(k, n)).join(' ');
X.itemTags = tags;

/* ---------- 挑戦使命と隠し使命 ---------- */
let allQ = false, showH = false;
X.quests = function (p) {
  const { el, btn, state, toast } = K(), list = C.QUESTS.map((q) => C.quest(state, q)), done = list.filter((q) => q.done).length;
  p.append(el('h2', '', `挑戦使命 <small>達成 ${done}/${list.length}　道具がまとめて手に入る</small>`));
  const open = list.filter((q) => !q.done && state.unlocked >= q.from).sort((a, b) => b.ready - a.ready || b.v / b.goal - a.v / a.goal);
  for (const q of allQ ? open : open.slice(0, Math.max(2, open.filter((q) => q.ready).length))) {
    const it = el('article', 'item quest challenge' + (q.ready ? ' ready' : ''), `<header><b>${q.n}</b><em>${fmt(q.v)}/${fmt(q.goal)}</em></header><div class="meter mile"><i style="width:${(q.v / q.goal) * 100}%"></i></div><p class="sub">報酬：${tags(q.r)}</p>`);
    if (q.ready) { const b = btn('報酬を受け取る', () => { if (!C.claimQuest(state, q.id)) return false; F.SFX.learn(); toast(`受け取った：${C.rewardText(q.r)}`); }, 'primary'); b.dataset.k = 'quest'; it.append(b); }
    p.append(it);
  }
  const cut = Math.max(2, open.filter((q) => q.ready).length);
  if (open.length > cut) p.append(btn(allQ ? '▲ たたむ' : `▼ ほか${open.length - cut}件を見る`, () => { allQ = !allQ; }, 'wide'));
  const found = C.HIDDEN.filter((h) => state.secretQ[h.id]).length;
  p.append(btn(`隠し使命　発見 ${found}/${C.HIDDEN.length}　${showH ? '▲' : '▼'}`, () => { showH = !showH; }, 'wide'));
  if (showH) p.append(el('p', 'sub', '達成すると隠しスキルが手に入ります。'), el('ul', 'secrets', C.HIDDEN.map((h) => (state.secretQ[h.id] ? `<li class="found">★ ${h.how} → 「${C.SKILL[h.skill].n}」</li>` : `<li>？？？ ― ${h.hint}</li>`)).join('')));
};

/* ---------- 道具 ---------- */
X.items = function (p) {
  const { el, btn, state, game, toast, drain, save, buildSkillBar } = K(), own = C.ITEMS.filter((x) => state.items[x.id]);
  p.append(el('h2', '', '道具袋 <small>使命・番人・主・希少な魔物から手に入る</small>'));
  const on = [state.boost > 0 ? `狩りの香 残り${Math.ceil(state.boost / 60)}分` : '', state.luckEats > 0 ? `幸運の鈴 残り${state.luckEats}回` : ''].filter(Boolean);
  if (on.length) p.append(el('p', 'hint', `効果中：${on.join('　')}`));
  if (!own.length) p.append(el('p', 'sub', 'まだ道具はありません。「世界」→「目標」の使命を達成すると手に入ります。'));
  for (const x of own) {
    const it = el('article', 'item tool', `<header><b style="color:${x.c}">${x.n}</b><em>×${state.items[x.id]}</em></header><p class="sub">${x.d}</p>`);
    const b = btn('使う', () => { if (!game.useItem(x.id)) return false; F.SFX.level(); toast(`${x.n}を使った`); drain(); buildSkillBar(); save(); }, 'primary', !game.canItem(x.id)); b.dataset.k = 'use-' + x.id; it.append(b); p.append(it);
  }
};

/* ---------- スキル図鑑（魔物図鑑と同じく章ごと） ---------- */
let page = null, missingOnly = false;
const SPECIAL = [['rare', '希少'], ['blood', '血'], ['line', '系譜'], ['bounty', '賞金首'], ['awake', '覚醒'], ['mastery', '修練'], ['hidden', '隠し']];
function groups(state) {
  const all = Object.fromEntries(C.dex(state).map((x) => [x.id, x])), used = new Set(), top = D.AREAS[Math.min(state.unlocked, D.MAIN - 1)].ch;
  const chapters = [];
  D.AREAS.forEach((a, i) => {
    if (a.hidden) return;
    for (const e of [...a.enemies, a.boss]) {
      if (used.has(e.skill) || !all[e.skill] || /^(ember|mend)$/.test(e.skill)) continue; used.add(e.skill);
      (chapters[a.ch] = chapters[a.ch] || []).push({ ...all[e.skill], where: i <= state.unlocked + 1 ? `${a.n}の「${state.kills[e.id] ? e.n : '？？？'}」${e === a.boss ? '（主）' : ''}` : `${a.n}`, near: i <= state.unlocked + 1 });
    }
  });
  const pick = (f, near = () => true) => Object.values(all).filter((x) => !used.has(x.id) && f(x.id)).map((x) => { used.add(x.id); return { ...x, where: x.src, near: near(x.id) }; });
  const sp = {};
  sp.rare = pick((id) => id === D.RARE.skill, () => !!state.kills[D.RARE.id]);
  if (sp.rare[0]) sp.rare[0].where = state.kills[D.RARE.id] ? `希少な魔物「${D.RARE.n}」` : 'まれに現れる希少な魔物';
  sp.blood = pick((id) => id.startsWith('bd'), () => C.has(state, 'blood'));
  sp.line = pick((id) => id.startsWith('ln_')); sp.bounty = pick((id) => id.startsWith('bk_'), (id) => C.BOUNTY.findIndex((b) => b.skill === id) < 4 || C.has(state, 'bounty'));
  sp.awake = pick((id) => id.startsWith('aw')); sp.mastery = pick((id) => id.startsWith('ms'));
  const basics = pick((id) => ['ember', 'mend', 'coreburst', 'instinct'].includes(id));
  chapters[0] = [...basics, ...(chapters[0] || [])];
  /* 秘境と隠し使命の力は、手に入れるまで載らない */
  sp.hidden = pick(() => true).filter((x) => x.owned);
  return { chapters, sp, top };
}
X.dex = function (p) {
  const { el, state, rankTag, elTag, typeTag, modal } = K(), { chapters, sp, top } = groups(state);
  const listed = [...chapters.flat(), ...Object.values(sp).flat()].filter(Boolean), own = listed.filter((x) => x.owned).length;
  p.append(el('h2', '', `スキル図鑑 <small>${own}種を習得</small>`), el('p', 'sub', '倒した魔物の力は喰らって習得できます。まだ持っていないスキルも、入手先を確かめられます。隠されたスキルは、手に入れると載ります。'));
  if (page === null) page = D.AREAS[state.area < D.AREAS.length ? state.area : 0].ch;
  if (typeof page === 'number' && page > top) page = top;
  const chips = el('div', 'chapters');
  const chip = (v, label) => { const b = el('button', typeof v === 'number' ? 'ch' + (v % 4) : 'sp', label); b.setAttribute('aria-pressed', v === page); b.dataset.dex = v; b.onclick = () => { page = v; F.SFX.tap(); K().render(); }; chips.append(b); };
  for (let c = 0; c <= top; c++) chip(c, `${c + 1}章`);
  for (const [k, n] of SPECIAL) if (k !== 'hidden' || sp.hidden.length) chip(k, n);
  p.append(chips);
  const list = (typeof page === 'number' ? chapters[page] : sp[page]) || [];
  p.append(el('h3', 'chapter ch0', `${typeof page === 'number' ? D.CHAPTERS[page] : SPECIAL.find((x) => x[0] === page)[1] + 'の力'}　${list.filter((x) => x.owned).length}/${list.length}`));
  if (page === 'mastery') p.append(el('ul', 'secrets', C.MASTERY.map((m) => { const ok = !!state.skills[C.hooks.alias(state, m.id)], v = Math.min(m.goal, m.val(state) || 0); return `<li class="${ok ? 'found' : ''}">${ok ? '★ ' + C.SKILL[m.id].n : '未習得'} ― ${m.label} ${fmt(v)}/${fmt(m.goal)}</li>`; }).join('')));
  const left = list.filter((x) => !x.owned);
  const only = el('button', 'only', `未入手だけ（${left.length}）`); only.dataset.k = 'dexonly'; only.setAttribute('aria-pressed', missingOnly); only.onclick = () => { F.unlock(); F.SFX.tap(); missingOnly = !missingOnly; K().render(); }; p.append(only);
  if (missingOnly && !left.length) p.append(el('p', 'hint', 'ここの力は、すべて習得しました。'));
  const box = el('div', 'dex');
  /* 絞り込み中は、入手先が分かっているものを先に並べる */
  for (const x of missingOnly ? left.slice().sort((a, b) => !!b.near - !!a.near) : list) {
    const k = x.k, show = x.owned || x.near;
    const c = el('button', 'dexrow' + (x.owned ? '' : ' no'), `<span>${show ? rankTag(k.rank) + ' ' + elTag(k.el) : ''} <b>${show ? k.n : '？？？'}</b>${x.owned ? ' <i>✓習得</i>' : ''}</span><small>${show ? '入手：' + x.where : '先へ進むと分かる'}</small>`);
    c.dataset.id = x.id;
    c.onclick = () => {
      F.unlock(); F.SFX.tap(); if (!show) { modal('？？？', `<p class="sub">${x.where}の方で見つかる力です。</p>`); return; }
      const e1 = !/^aw/.test(x.id) && C.ensure(x.id + '+'), e2 = e1 && C.ensure(x.id + '++');
      modal(k.n, `<p>${typeTag(k.type)} ${rankTag(k.rank)} ${elTag(k.el)}</p><p>${k.d}</p><p class="num">${[k.pow ? `基礎威力${Math.round(k.pow * 100)}%${k.hits ? '×' + k.hits : ''}` : '', k.heal ? `回復${Math.round(k.heal * 100)}%` : '', k.shield ? `盾${Math.round(k.shield * 100)}%` : '', `再使用${k.cd}秒`, X.fxWords(k)].filter(Boolean).join('　')}</p><p class="sub">入手：${x.where}${x.owned ? '（習得済み）' : ''}</p><div class="cond">${X.condHtml(x.id)}</div>`);
    };
    box.append(c);
  }
  p.append(box);
};

const prev = X.event;
X.event = function (e) {
  prev(e); const { toast, save, modal, buildSkillBar } = K();
  if (e.t === 'drop') toast(`道具「${C.ITEM[e.id].n}」を手に入れた`);
  if (e.t === 'hidden') { save(); buildSkillBar(); const h = C.HIDDEN.find((x) => x.id === e.id); F.celebrate('awaken'); modal('隠し使命を達成した', `<div class="get" style="--c:#d0b0ff"><span>${h.how}</span><strong>隠しスキル「${C.SKILL[h.skill].n}」</strong><p>${C.SKILL[h.skill].d}</p><p class="sub">道具：${C.rewardText(h.r)}</p></div>`, [{ n: '手に入れた' }], 'shine'); }
  if (e.t === 'gearup') { save(); X.gearUp(e.k, e.n); }
};
/* 装備の名前が変わった（進化した）ら、位階が上がった時と同じ演出 */
X.gearUp = function (k, name) {
  const { modal } = K(); F.SFX.learn(); F.celebrate('evolve');
  modal(`${C.GEAR[k].kind}が進化した`, `<div class="get" style="--c:#ffd876"><strong>${name}</strong><p>節目の力で性能がさらに+10%され、姿を変えた</p></div>`, [{ n: '受け入れる' }], 'shine');
};
})();
