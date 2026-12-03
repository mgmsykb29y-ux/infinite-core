/* 放置報酬：今の構成で実際に戦わせて、1秒あたりの撃破数を測る（セーブの写しで行うので本体は変わらない） */
(function () {
const node = typeof module !== 'undefined' && module.exports;
const C = node ? require('./stage10.js') : window.CORE;
const SPAN = 240;
C.hooks.pace = (s) => {
  const copy = JSON.parse(JSON.stringify(s)); copy.autoSkill = true;
  let seed = 12345; const g = new C.Game(copy, () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; });
  let wins = 0;
  for (let i = 0; i < SPAN * 10; i++) { g.tick(.1); for (const v of g.events) if (v.t === 'win' && !v.boss) wins++; g.events.length = 0; }
  return wins / SPAN;
};
if (node) module.exports = C;
})();
