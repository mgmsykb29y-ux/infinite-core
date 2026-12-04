/* 血の属性・魔核の刻印・封印の画面 */
(function () {
const C = window.CORE, F = window.FXS, K = () => window.UIK, X = window.UIX;
const opened = new Set();
X.mark = function (card, id) {
  const { el, btn, state, toast, save } = K(), seal = C.sealOf(state, id);
  if (seal) card.append(el('p', 'seal', `封印中：${seal.text}。${seal.next}エリア制覇でさらに解ける（融合は完全解放後）`));
  if (!C.has(state, 'mark')) return;
  const cur = C.markOf(state, id), show = opened.has(id), box = el('div', 'markbox');
  const head = el('button', 'markhead', `${cur ? `刻印：<b style="color:${cur.def.c}">${cur.def.n} Lv${cur.lv}「${window.NAMES.mark(cur.lv)}」</b>` : '刻印：なし'}　${show ? '▲' : '▼'}`);
  head.dataset.k = 'markhead'; head.onclick = () => { F.SFX.tap(); if (show) opened.delete(id); else opened.add(id); K().render(); };
  box.append(head); card.append(box);
  if (!show) return;
  if (cur) box.append(el('p', 'sub', cur.def.d(cur.lv)));
  const list = C.MARKS.filter((m) => state.marks.have[m.id] && C.markable(id, m.id) && !(cur && cur.id === m.id));
  if (!list.length && !cur) box.append(el('p', 'sub', 'このスキルに使える刻印がまだありません。番人・主・賞金首から手に入ります。'));
  for (const m of list) {
    const lv = state.marks.have[m.id], user = C.markUser(state, m.id);
    const b = btn(`<b style="color:${m.c}">${m.n} Lv${lv}「${window.NAMES.mark(lv)}」</b><small>${m.d(lv)}${user ? `（「${C.SKILL[user].n}」から移す）` : ''}</small>`, () => { if (!C.setMark(state, id, m.id)) return false; F.SFX.level(); toast(`${m.n}を刻んだ`); opened.delete(id); save(); }, 'markpick');
    b.dataset.mark = m.id; box.append(b);
  }
  if (cur) box.append(btn('刻印を外す', () => { C.setMark(state, id, null); save(); }, 'wide'));
};
const prev = X.event;
X.event = function (e) {
  prev(e); const { toast, save, modal, state, buildSkillBar } = K();
  if (e.t === 'mark') { save(); toast(`刻印「${C.MARK[e.id].n}」Lv${e.lv}を手に入れた`); }
  if (e.t === 'unseal' && !state.tutOff) {
    save(); buildSkillBar(); F.SFX.learn(); F.celebrate('awaken');
    modal(e.full ? '封印が完全に解けた' : '封印がひとつ解けた', `<div class="get" style="--c:#5fffd0"><strong>${C.SKILL[e.id].n}</strong><p>${e.text}</p></div>`, [{ n: '受け入れる' }], 'shine');
  }
};
})();
