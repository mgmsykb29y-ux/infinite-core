/* v8：目標の3段表示、道具画面の統合、異界の証の交換、節目の主 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;

const TIERS = [['now', 'すぐ', '数分の目標'], ['mid', 'しばらく', '今日の目標'], ['long', 'ずっと', '長く追う目標']];
X.goals = function (p) {
  const { el, state } = K(), g = C.goals(state);
  p.append(el('h2', '', '目標と実績'));
  p.append(el('div', 'tiers', TIERS.map(([k, n, d]) => `<article class="item tier t-${k}"><header><b>${n}</b><em>${d}</em></header><ul>${g[k].map((x) => `<li>${x}</li>`).join('')}</ul></article>`).join('')));
};
X.tierLine = function () {
  const { state } = K(), m = C.nextMile(state);
  if (m && m.left > 0) return `節目の主まで あと${m.left}エリア　／　${state.unlocked < D.BASE ? `上位世界まで ${D.BASE - state.unlocked}` : `全制覇まで ${D.MAIN - state.unlocked}`}`;
  return `回廊 第${state.endless + 1}層　／　主の武具 ${Object.keys(state.crest).length}/${D.AREAS.length}`;
};

/* ---------- 道具：道具袋・戦闘道具・異界の証をひとつの画面に ---------- */
X.exchange = function (p) {
  const { el, btn, state, game, toast, drain, save } = K(); if (!state.proof && !state.mutants && !C.lordCount(state)) return;
  p.append(el('h2', '', `異界の証 <small>×${state.proof}　変異個体・回廊の主・節目の主から</small>`));
  for (const t of C.CTRADES) {
    if (!t.can(state)) continue;
    const it = el('article', 'item tool', `<header><b>${t.n}</b><em>証${t.cost}</em></header><p class="sub">${t.d}</p>`);
    const b = btn('交換する', () => { if (!C.ctrade(state, t.id, (e) => game.emit(e))) return false; F.SFX.learn(); toast(`${t.n}を手に入れた`); drain(); save(); }, 'primary', state.proof < t.cost); b.dataset.k = 'trade-' + t.id; it.append(b); p.append(it);
  }
};
const items = X.items;
X.items = function (p) {
  const { state } = K();
  items(p);
  if (C.has(state, 'bmat')) X.battleItems(p);
  X.exchange(p);
};

const mileText = (r) => `追想の結晶×${r.stones}・異界の証×${r.proof}・${C.rewardText(r.items)}`;
const event = X.event;
X.event = function (e) {
  if (e.t === 'mile') { const { modal, save } = K(); save(); F.celebrate('evolve'); modal(e.count > 1 ? `節目の報酬（${e.count}つ分）` : `第${e.n}の節目を越えた`, `<div class="get" style="--c:#ffd45a"><span>${D.AREAS[e.area].boss.n} 撃破</span><p>${mileText(e.r)}</p></div>`, [{ n: '受け取る', cls: 'primary' }], 'shine'); return; }
  event(e);
};

/* 前の版のセーブを読み込んだときの知らせ（返したもの） */
const tick = X.tick;
X.tick = function () {
  tick(); const { state, modal, save, game } = K(), n = state.notice8;
  if (!n || game.rush) return;
  state.notice8 = null; save();
  modal('要素を整理しました', `<p>遊びやすくするため、<b>核具</b>と<b>構え</b>をなくし、似た道具と2つの交換通貨をまとめました。</p><ul class="unlock">${n.relics ? `<li>核具${n.relics}個ぶんの素材と魔晶${fmt(n.gold)}を返しました</li>` : ''}${n.items ? `<li>なくなる道具${n.items}個は、近い道具か素材に変えました</li>` : ''}<li>使命と称号は「世界」→「目標」にあります</li></ul>`);
};
})();
