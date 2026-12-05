/* 中盤の新要素②の画面：賞金首・遺装 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, K = () => window.UIK, X = window.UIX;

X.bounty = function (p) {
  const { el, btn, state, game, thumb, elTag, setTab, buildSkillBar } = K();
  const done = Object.keys(state.bounty).length;
  p.append(el('h2', '', `賞金首 <small>討伐 ${done}/${C.BOUNTY.length}　遺片 ${state.shards}</small>`), el('p', 'sub', '固有の能力を持つ手配中の魔物。いつでも挑め、負けても失うものはありません。初討伐で固有スキルと遺装、再討伐で遺装を鍛える遺片が手に入ります。'));
  let locked = null;
  const list = C.BOUNTY.map((b, i) => i).sort((a, b) => !!state.bounty[C.BOUNTY[a].id] - !!state.bounty[C.BOUNTY[b].id] || a - b);
  for (const i of list) {
    const b = C.BOUNTY[i], can = game.canBounty(i), n = state.bounty[b.id] || 0;
    if (!can) { if (!locked) locked = b; continue; }
    const c = el('article', 'item area trial ch2' + (n ? ' won' : '')), head = el('div', 'ahead'); head.append(thumb(b.def, 64, false));
    const part = C.partOf('bounty', i), weak = (D.WEAK[b.el] || []).map((x) => D.ELEMENTS[x].n).join('・') || 'なし';
    head.append(el('div', '', `<b>${b.n}</b><p class="sub">${elTag(b.el)} 弱点：<b>${weak}</b>　目安：${b.need}制覇${n ? `　★討伐${n}回` : ''}</p><p class="sub gain">${n ? '遺片' : `スキル「${C.SKILL[b.skill].n}」${part ? `・遺装「${part.n}」` : ''}`}</p>`));
    c.append(head, el('ul', 'abil', b.abil.map((a) => `<li><b>${C.ABIL[a][0]}</b> ${C.ABIL[a][1]}</li>`).join('')));
    const row = el('div', 'row'), go = btn(n ? '再討伐' : '挑む', () => { if (!game.startBounty(i)) return false; F.reset(); F.SFX.warn(); F.say('賞金首、出現', '#ffb14a', 1.8, 60); setTab('battle'); }, 'primary'); go.dataset.k = 'bounty';
    row.append(btn('弱点に合わせて装備', () => { C.autoEquip(state, b.el); buildSkillBar(); K().toast('相手に向けた構成にした'); }), go); c.append(row); p.append(c);
  }
  if (locked) p.append(el('p', 'sub', `次の手配書は、${locked.need}エリア制覇で届きます。`));
};

const src = (p) => (p.src.area !== undefined ? `「${D.AREAS[p.src.area].n}」の主を討つ` : `賞金首「${C.BOUNTY[p.src.bounty].n}」を討伐`);
X.regalia = function (p) {
  const { el, btn, state, game, toast } = K(), own = Object.keys(state.regalia).length, w = C.wornParts(state), lock = game.bossMode;
  p.append(el('h2', '', `遺装（固定の特別枠） <small>所持 ${own}/${C.PARTS.length}　遺片 ${state.shards}</small>`), el('p', 'sub', '強者が遺した装具。2枠まで身につけられます。同じ組の2つで組効果、同じ型（攻・守・技）で共鳴。入手先は決まっていて、運の要素はありません。'));
  const now = el('article', 'item gearx', `<header><b>装着中 ${w.length}/2</b></header>` + (w.map((x) => `<p class="num">${x.n}：${C.fxText(x.fx, C.partMul(state, x.id))}</p>`).join('') || '<p class="sub">まだ何も身につけていない</p>') + C.setBonuses(state).map((b) => `<p class="gain">${b.n}：${C.fxText(b.fx)}</p>`).join(''));
  p.append(now);
  if (lock) p.append(el('p', 'hint', 'ボス戦・試練の最中は付け替えできません。'));
  if (!K().fold(p, 'regalia', `遺装の一覧（所持${own}/${C.PARTS.length}）`, !C.masoOpen(state))) return;
  const order = C.SETS.slice().sort((a, b) => b.parts.filter((x) => x.id in state.regalia).length - a.parts.filter((x) => x.id in state.regalia).length || a.k - b.k);
  for (const s of order) {
    const have = s.parts.filter((x) => x.id in state.regalia).length, box = el('article', 'item set' + (have ? '' : ' closed'), `<header><b>${s.n}</b><em>${have}/2</em></header><p class="sub">組効果：${C.fxText(s.bonus)}</p>`);
    for (const x of s.parts) {
      const mine = x.id in state.regalia, on = state.gearx.includes(x.id), lv = state.regalia[x.id] || 0;
      const it = el('div', 'part' + (on ? ' on' : ''), `<p><span class="type">${C.KIND[x.kind][0]}</span> <b>${mine ? x.n : '？？？'}</b>${mine ? ` <em>+${lv}「${window.NAMES.regalia(lv)}」</em>` : ''}</p><p class="num">${C.fxText(x.fx, C.partMul(state, x.id))}</p>${mine ? '' : `<p class="sub">入手：${src(x)}</p>`}`);
      if (mine) {
        const row = el('div', 'row'), a = btn(on ? '外す' : '身につける', () => { if (!C.equipPart(state, x.id)) { toast('2枠とも使っています。先に外してください'); return false; } }, '', lock); a.dataset.k = 'wearx'; row.append(a);
        const cost = C.shardCost(state, x.id), b = btn(lv >= C.MAXLV ? '最大' : `鍛える 遺片${cost}`, () => { if (!C.forge(state, x.id)) return false; F.SFX.level(); }, 'primary', lv >= C.MAXLV || state.shards < cost); b.dataset.k = 'forge'; row.append(b); it.append(row);
      }
      box.append(it);
    }
    p.append(box);
  }
};

const prev = X.event;
X.event = function (e) {
  prev(e); const { toast, save } = K();
  if (e.t === 'bountywin') { save(); F.celebrate('awaken'); F.say('賞金首、討伐！', '#ffb14a', 2.4, 80); toast(`${C.BOUNTY[e.i].n}を討伐　遺片+${e.shards}`); }
  if (e.t === 'regalia') { save(); F.SFX.awaken(); toast(`遺装「${C.PART[e.id].n}」を手に入れた（装備タブ）`); }
  if (e.t === 'clones') F.say('幻影', '#b9a0ff', 1, 40);
  if (e.t === 'mirage') F.say('幻だ！', '#b9a0ff', .5, 30);
  if (e.t === 'shellbreak') F.say('殻が割れた！', '#ffe66a', 1, 40);
  if (e.t === 'seal') { F.say('封印！', '#ff7ab0', 1, 40); toast(`「${C.SKILL[e.id].n}」が封じられた`); }
  if (e.t === 'strip') F.say('剥奪！', '#ff7ab0', 1, 40);
  if (e.t === 'shift') F.say(`${D.ELEMENTS[e.el].n}に変転`, D.ELEMENTS[e.el].c, 1.1, 38);
  if (e.t === 'timeup') { F.say('逃げられた…', '#cfd3e6', 1.6, 50); toast('刻限切れ。手数を増やして再挑戦しよう'); }
};
})();
