/* v14：土地の掟の表示、おすすめ融合、強敵再戦、整理の知らせ */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;
const $ = (q) => document.querySelector(q);
const el = (t) => `<span style="color:${D.ELEMENTS[t].c}">${D.ELEMENTS[t].n}</span>`;
const up = Math.round((C.LAW.up - 1) * 100), down = Math.round((1 - C.LAW.down) * 100);
X.lawText = (law) => `土地の掟：${el(law.up)}の技▲${up}%　${el(law.down)}の技▼${down}%`;

/* ---------- 戦闘画面の札：いま働いている掟、再戦の特徴 ---------- */
const pill = document.createElement('div'); pill.id = 'lawpill'; pill.hidden = true; $('#stage').append(pill);
const tick = X.tick;
X.tick = function () {
  tick(); const { state: s, game, modal, save } = K(), e = game.enemy;
  const law = game.law(), t = game.strong ? `再戦の特徴：<b>${C.TRAITS[game.strong.trait].n}</b>` : law && e ? `掟 ${el(law.up)}▲ ${el(law.down)}▼` : '';
  pill.hidden = !t || !!game.fever || !!game.rush;
  if (pill.dataset.t !== t) { pill.innerHTML = t; pill.dataset.t = t; }
  const n = s.notice14; if (!n || game.rush) return;
  s.notice14 = null; save();
  modal('画面を整理しました', `<p><b>戦闘道具</b>をなくしました。作っていた${n.n}個ぶんの<b>主の素材と魔晶 ${fmt(n.gold)}</b>をお返ししました。</p><p class="sub">装備の画面は「装備・遺装/魔装・権能」の3つになりました。主の武具と道具袋は「装備」の下にあります。</p>`, [{ n: '閉じる' }]);
};

/* ---------- おすすめ融合 ---------- */
X.recommend = function (p, fuse) {
  const { el: h, btn, state: s, rankTag, elTag, typeTag } = K(), list = C.suggestFusions(s, 3), box = h('div', 'reclist');
  p.append(h('h2', '', 'おすすめの融合 <small>押すとその場で融合</small>'));
  if (!list.length) box.append(h('p', 'sub', '今すぐ作れる組がありません。素材はLv5以上、魔晶と素材も必要です。'));
  list.forEach((x, i) => {
    const k = x.f.out, c = h('article', 'item rec t-' + k.type, `<header>${typeTag(k.type)}${rankTag(x.f.rank)}${elTag(k.el)}${x.fresh ? '<i class="newfx">新効果</i>' : ''}</header><h4>${k.n}</h4>${k.react ? `<p class="num">固有効果「${k.react}」：${k.reactD}</p>` : ''}<p class="sub">${C.SKILL[x.a].n} ＋ ${C.SKILL[x.b].n}</p><p class="sub">魔晶 ${fmt(x.f.cost.gold)}・${D.AREAS[x.f.cost.mat].mat} ${x.f.cost.n}個</p>`);
    const b = btn('この組を融合する', () => fuse(x.a, x.b), 'evolve'); b.dataset.k = 'rec' + i; c.append(b); box.append(c);
  });
  p.append(box);
};

/* ---------- 世界の地図：強敵再戦 ---------- */
const pct = (v) => (v * 100).toFixed(1) + '%';
function ask(i) {
  const { modal, game, setTab, drain, state: s } = K(), t = C.TRAITS[C.traitOf(i)], first = !s.strong[i];
  modal('強敵再戦', `<p><b>${D.AREAS[i].boss.n}</b>が、今のあなたに合わせた強さで戻ってきます。</p><ul class="rules"><li><b>${t.n}</b>：${t.d}</li></ul><p class="sub">オートも使えます。負けても失うものはありません。<br>報酬：${first ? `<b>全能力+${pct(C.STRONG.bonus)}（永続）</b>・主の素材×${C.STRONG.mat}・追想の結晶×${C.STRONG.stone}` : '主の素材×1（能力の伸びは受け取り済み）'}</p>`,
    [{ n: 'やめる' }, { n: '挑む', cls: 'primary', f: () => { if (!game.startStrong(i)) return; F.reset(); F.SFX.warn(); F.say('強敵、再臨', '#ffb14a', 1.8, 60); setTab('battle'); drain(); } }]);
}
const extra = X.areaExtra;
X.areaExtra = function (c, i) {
  extra(c, i); const { el: h, btn, state: s } = K();
  if (!C.canStrong(s, i)) return;
  const won = !!s.strong[i], b = btn(won ? `★強敵再戦（討伐済み・${C.TRAITS[C.traitOf(i)].n}）` : `強敵再戦：${C.TRAITS[C.traitOf(i)].n}　初勝利で全能力+${pct(C.STRONG.bonus)}`, () => { ask(i); return false; }, 'wide strongbtn' + (won ? ' won' : ''));
  b.dataset.k = 'strong' + i; c.append(b);
};

const prev = X.event;
X.event = function (e) {
  prev(e); const { save, modal, toast } = K();
  if (e.t === 'strongwin') {
    save(); F.celebrate('awaken');
    modal('強敵を討った！', `<div class="get" style="--c:#ffb14a"><span>${D.AREAS[e.i].boss.n}</span>${e.first ? `<strong>全能力+${pct(C.STRONG.bonus)}</strong><p>討った強敵 ${C.strongCount(K().state)}体（合計+${pct(C.strongCount(K().state) * C.STRONG.bonus)}）</p>` : ''}<p>主の素材×${e.mat}${e.stone ? `・追想の結晶×${e.stone}` : ''}</p></div>`, [{ n: '閉じる' }], 'shine victory');
  }
  if (e.t === 'stronglose') toast('再戦に敗れた。失ったものはない。特徴に合わせて技を組み替えよう');
};
})();
