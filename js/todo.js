/* いまできること：タブの印と、その中のどこかを同じ一覧から出す（画面に依存しない） */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage17.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;

const card = (ids, k) => ids.map((id) => `.skillcard[data-id="${id}"] ${k}`).join(',');
function todos(s) {
  const out = [], add = (tab, view, id, text, sel, more) => out.push({ tab, view, id, text, sel, ...more });
  const slots = C.slotCount(s), worn = s.slots.slice(0, slots).filter(Boolean);
  /* スキル：装備している技の進化、熟成の完了、空き枠 */
  const evo = worn.filter((id) => C.canEvolve(s, id));
  if (evo.length) add('skill', 'list', 'evolve', `装備中のスキルを進化できる（${evo.length}）`, card(evo, '[data-k=evolve]'), { ids: evo });
  const third = worn.filter((id) => { const q = C.thirdInfo(s, id); return q && !q.now && q.list.some((x) => x.ok); });
  if (third.length) add('skill', 'list', 'third', `装備中のスキルを第3進化できる（${third.length}）`, card(third, '[data-k=thirdhead]'), { ids: third });
  const ripe = C.has(s, 'ripen') && s.ripening && C.ripenInfo(s);
  if (ripe && ripe.ready) add('skill', 'list', 'ripen', '熟成が終わった', card(Object.keys(s.skills).filter((id) => C.isSealed(s, id)), '.ripe .row'));
  if (s.slots.slice(0, slots).some((x) => !x) && Object.keys(s.skills).some((id) => !s.slots.includes(id) && !C.isSealed(s, id))) add('skill', 'list', 'slot', 'スキルの空き枠がある', '.equip .empty');
  /* 成長 */
  if (s.pts > 0) add('grow', '', 'points', '能力値を割り振れる', '[data-k=spread]');
  if (C.has(s, 'awaken') && C.canAwaken(s)) add('grow', '', 'awaken', '覚醒できる', '#awakebox');
  if (C.has(s, 'line') && !s.line && C.lineStageOf(s)) add('grow', '', 'line', '系譜を選べる', '[data-k^=line-]');
  /* 装備 */
  const gear = Object.keys(C.GEAR).filter((k) => { const c = C.gearCost(s, k); return s.gear[k] < C.gearCap(s) && c.mat <= s.unlocked && s.gold >= c.gold && s.mats[c.mat] >= c.n; });
  if (gear.length) add('gear', 'gear', 'gear', `鍛えられる：${gear.map((k) => C.GEAR[k].kind).join('・')}`, gear.map((k) => `[data-k=gear-${k}]`).join(','));
  if (C.worn(s).length < C.kenSlots(s) && Object.keys(s.kens).length > C.worn(s).length) add('gear', 'ken', 'ken', '権能の空き枠がある', '.kenslots .empty');
  if (C.has(s, 'regalia') && [0, 1].some((i) => !(s.gearx || [])[i]) && Object.keys(s.regalia).some((id) => !(s.gearx || []).includes(id))) add('gear', 'maso', 'regalia', '遺装の空き枠がある', '[data-k=regaliatab][aria-expanded=false],[data-k=wearx]:not(:disabled)', { fold: 'regalia' });
  if (C.has(s, 'bmat')) {
    const fresh = C.CREST.map((_, i) => i).filter((i) => { const q = C.crestInfo(s, i); return !q.lv && q.ok; });
    if (fresh.length) add('gear', 'gear', 'crest', `新しい主の武具を作れる（${fresh.length}）`, ['[data-k=cresttab][aria-expanded=false]', ...fresh.map((i) => `[data-k=forge${i}]`)].join(','), { fold: 'crest', place: '主の武具' });
  }
  if (C.masoOpen(s)) {
    const m = s.maso, free = ['w', 'a', 'c'].filter((k) => !m.on[k] && m.inv.some((x) => x.k === k));
    if (free.length) add('gear', 'maso', 'maso', `魔装を身につけられる（${free.map((k) => C.MASO.KINDS[k].n).join('・')}）`, free.map((k) => `.masocard[data-kind="${k}"] [data-k=masoequip]`).join(','));
    if (m.pend) add('gear', 'maso', 'masopend', '引き直した能力を選べる', '#masopend button');
  }
  /* 世界 */
  const mis = Object.keys(C.MISSIONS).filter((k) => C.mission(s, k).ready).length;
  if (mis) add('world', 'goal', 'mission', `使命の報酬を受け取れる（${mis}）`, '#missions .quest.ready button');
  const quest = C.QUESTS.filter((q) => C.quest(s, q).ready).length;
  if (quest) add('world', 'goal', 'quest', `挑戦の報酬を受け取れる（${quest}）`, '[data-k=quest]');
  if (s.area < D.AREAS.length && s.beaten[s.area]) {
    const next = D.AREAS.findIndex((a, i) => i < D.MAIN && i <= s.unlocked && !s.beaten[i]);
    if (next >= 0) add('world', 'map', 'next', `次の土地へ進める：${D.AREAS[next].n}`, `[data-area="${next}"]`, { area: next, chapter: D.AREAS[next].ch });
  }
  if (s.unlocked >= D.BASE && !s.deep && !s.run) add('world', 'corr', 'corridor', '無限回廊に挑戦できる', '[data-k=runstart]');
  return out;
}

Object.assign(C, { todos });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
