/* 中盤の新要素③の画面：第3進化と修練の技 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;

const brief = (k) => [k.pow ? `基礎威力${Math.round(k.pow * 100)}%${k.hits ? '×' + k.hits : ''}` : '', k.heal ? `回復${Math.round(Math.min(.9, k.heal) * 100)}%` : '', k.shield ? `盾${Math.round(Math.min(1.2, k.shield) * 100)}%` : '', k.atkUp ? `攻撃+${Math.round(k.atkUp[0] * 100)}%` : '', X.fxWords(k), `再使用${k.cd}秒`].filter(Boolean).join('　');
/* 特殊な効果の説明 */
X.fxWords = (k) => [k.exec ? `瀕死の敵に+${Math.round(k.exec * 100)}%` : '', k.open ? `無傷に近い敵に+${Math.round(k.open * 100)}%` : '', k.shieldPow ? `盾がある時+${Math.round(k.shieldPow * 100)}%` : '', k.cut ? `他の技の再使用-${k.cut}秒` : '', k.gauge ? `ゲージ+${k.gauge}` : '', k.cost ? `HPを${Math.round(k.cost * 100)}%消費` : '', k.drain ? '吸収' : '', k.reflect ? '反射' : ''].filter(Boolean).join('・');

const opened = new Set();
X.third = function (card, id) {
  const { el, btn, state, game, toast, modal, skillCard, drain, buildSkillBar, save } = K(), q = C.thirdInfo(state, id); if (!q) return;
  const n = q.need, me = state.skills[id], m = D.AREAS[n.mat].mat, mk = (ok, t) => `<span class="${ok ? 'ok' : 'ng'}">${t}</span>`;
  const box = el('div', 'thirdbox'), show = opened.has(id), ready = !q.now && q.list.some((c) => c.ok);
  const head = el('button', 'thirdhead' + (ready ? ' ready' : ''), `${q.now ? 'もう一方の道へ切り替える' : ready ? '第3進化できる！' : '第3進化の道'}　${show ? '▲' : '▼'}`); head.onclick = () => { F.SFX.tap(); if (show) opened.delete(id); else opened.add(id); K().render(); }; head.dataset.k = 'thirdhead'; box.append(head); card.append(box);
  if (!show) return;
  box.append(el('p', 'cost', `${mk(me.lv >= n.lv, 'Lv' + n.lv)}${mk(C.proLevel(me.pro) >= n.pro, '熟練度' + n.pro)}${mk(state.gold >= n.gold, '魔晶' + fmt(n.gold))}${mk(state.mats[n.mat] >= n.n, m + n.n)}`));
  for (const c of q.list) {
    const d = el('div', 'branch', `<p><b>${c.br.w}の道</b>　${c.out.n}</p><p class="sub">${c.br.d}</p><p class="num">${brief(c.out)}</p><p class="cost">${mk(c.val >= c.goal, `${c.label} ${fmt(Math.min(c.val, c.goal))}/${fmt(c.goal)}`)}</p>`);
    const b = btn(q.now ? 'この道へ切り替える' : 'この道へ進化', () => { const next = C.third(state, id, c.x, (x) => game.emit(x)); if (!next) return false; F.celebrate('awaken'); drain(); buildSkillBar(); save(); modal('第3進化', skillCard(next), [{ n: '手に入れた' }], 'shine'); }, 'evolve', !c.ok); b.dataset.k = 'third'; d.append(b); box.append(d);
  }
};

const prevDex = X.dex; let showMs = false;
X.dex = function (p) {
  const { el, state } = K(), done = C.MASTERY.filter((m) => state.skills[C.hooks.alias(state, m.id)]).length;
  const b = el('button', 'msbtn', `修練の技 ${done}/${C.MASTERY.length}　${showMs ? '▲ 閉じる' : '▼ 達成状況を見る'}`); b.onclick = () => { F.SFX.tap(); showMs = !showMs; K().render(); }; p.append(b);
  if (showMs) p.append(el('ul', 'secrets', C.MASTERY.map((m) => { const ok = !!state.skills[C.hooks.alias(state, m.id)], v = Math.min(m.goal, m.val(state) || 0); return `<li class="${ok ? 'found' : ''}">${ok ? '★ ' + C.SKILL[m.id].n : '？？？'} ― ${m.label} ${fmt(v)}/${fmt(m.goal)}</li>`; }).join('')));
  prevDex(p);
};
})();
