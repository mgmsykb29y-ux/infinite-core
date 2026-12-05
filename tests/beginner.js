// 何も強化しない初心者でも序盤のボスに勝てるか
const C = require('../js/stage20.js');
const A = require('assert');
function rnd(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
for (const [label, auto] of [['オート発動・強化なし', true], ['スキルを一切使わない', false]]) {
  let worst = [], fails = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const s = C.newState(0); s.autoSkill = auto; const g = new C.Game(s, rnd(seed * 77)); let t = 0, cool = 0; const log = [];
    while (t < 3600 && s.unlocked < 3) {
      g.tick(.1); t += .1;
      for (const v of g.events) { if (v.t === 'lose' && v.boss) { fails++; cool = t + 30; } if (v.t === 'clear') { log.push((t / 60).toFixed(1)); g.setArea(s.unlocked); } }
      g.events.length = 0;
      if (g.bossReady() && !g.bossMode && t > cool) g.challenge();
    }
    worst.push(log.join('/'));
    if (auto) A.ok(s.unlocked >= 3, `序盤で行き詰まり seed${seed} unlocked${s.unlocked} Lv${s.lv} ${log} fails${fails} ap${s.area} prog${s.progress[s.area]}`);
  }
  console.log(label, '最初の3ボス撃破(分):', worst.slice(0, 5).join('  '), ' ボス敗北計', fails);
}
