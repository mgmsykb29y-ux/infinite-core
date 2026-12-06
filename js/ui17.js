/* タブの中の印：どの画面の、どこで、何ができるかを示す */
(function () {
const C = window.CORE, F = window.FXS, K = () => window.UIK;
const X = (window.UIX = window.UIX || {});
const VIEW = { skill: { list: 'スキル一覧' }, gear: { gear: '装備', ken: '権能', maso: '遺装・魔装' }, world: { map: '地図', goal: '目標', corr: '回廊' } };
let now = null, sig = '', last = -1e9;

const list = () => C.todos(K().state);
/* タブの赤い点 */
X.dots = function (force) {
  if (!force && performance.now() - last < 500) return; last = performance.now();
  const all = list();
  document.querySelectorAll('#tabs button, #subtabs button[data-t]').forEach((b) => b.classList.toggle('dot', all.some((x) => x.tab === b.dataset.t)));
  if (now) mark(all);
};
/* 描き直したばかりの画面に印を付ける */
X.decorate = function (p, tab, view) { now = { p, tab, view }; sig = ''; mark(list()); };

function mark(all) {
  const { p, tab, view } = now; if (!p.isConnected) return;
  const mine = all.filter((x) => x.tab === tab), here = mine.filter((x) => !x.view || x.view === view);
  const want = new Set();
  for (const x of mine) if (x.view) { const b = p.querySelector(`.seg [data-k="${x.view}tab"]`); if (b) want.add(b); }
  for (const x of here) {
    p.querySelectorAll(x.sel).forEach((e) => { if (!e.disabled) want.add(e); });
    if (x.chapter !== undefined) { const b = p.querySelectorAll('.chapters button')[x.chapter]; if (b) want.add(b); }
  }
  p.querySelectorAll('.todo').forEach((e) => { if (!want.has(e)) e.classList.remove('todo'); });
  want.forEach((e) => e.classList.add('todo'));
  const s = mine.map((x) => x.id + x.text).join('|'); if (s === sig && (!mine.length || p.querySelector('#todobox'))) return;
  sig = s; const old = p.querySelector('#todobox'); if (old) old.remove();
  if (!mine.length) return;
  const { el } = K(), box = el('div', 'todobox'); box.id = 'todobox';
  const head = el('p', 'todohead', mine.length > 1 ? `いまできること ${mine.length}件　▾` : 'いまできること');
  if (mine.length > 1) { head.setAttribute('role', 'button'); head.tabIndex = 0; head.onclick = () => { const o = box.classList.toggle('open'); head.textContent = `いまできること ${mine.length}件　${o ? '▴' : '▾'}`; }; }
  box.append(head);
  for (const x of mine) {
    const place = x.place || (x.view && VIEW[tab] && VIEW[tab][x.view]), b = el('button', 'todoitem', `${place ? `<small>${place}</small>` : ''}${x.text}`);
    b.dataset.todo = x.id; if (x !== mine[0]) b.classList.add('extra'); b.onclick = () => { F.unlock(); F.SFX.tap(); jump(x); }; box.append(b);
  }
  p.prepend(box);
}
function jump(x) {
  K().go(x.tab, x.view, x);
  const p = document.getElementById('panel'), t = [...p.querySelectorAll(x.sel)].find((e) => !e.disabled && e.offsetParent);
  if (!t) return;
  const card = t.closest('article') || t;
  p.scrollTop += card.getBoundingClientRect().top - p.getBoundingClientRect().top - 8;
  card.classList.add('jumped'); setTimeout(() => card.classList.remove('jumped'), 1600);
}
})();
