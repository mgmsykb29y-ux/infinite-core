// 自動プレイでストーリーの所要時間と進行不能を確認する
//   expert : 構成を最適化し、大技に合わせて防御する
//   casual : オート発動まかせ。強化や割り振りはときどきだけ
const C = require('../js/core.js'), D = require('../js/data2.js');
function rnd(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
function run(seed, { casual = false, hours = 8 } = {}) {
  const s = C.newState(0); s.autoSkill = true; s.autoStat = true; const g = new C.Game(s, rnd(seed));
  let t = 0, cool = 0, lastClear = 0, fails = 0, elosses = 0, fight = [], born = 0; const out = []; let done = null;
  while (t < hours * 3600) {
    g.tick(.1); t += .1;
    const e = g.enemy;
    if (e && e.charge > 0 && e.charge < 2.2 && (!casual || g.rng() < .04)) for (let i = 0; i < 6; i++) { const k = C.SKILL[s.slots[i]]; if (k && (k.shield || (k.st && k.st[0] === 'stun')) && g.canUse(i)) { g.use(i); break; } }
    for (const v of g.events) {
      if (v.t === 'spawn') born = t;
      if (v.t === 'win' && !v.boss && !v.elite) fight.push(t - born);
      if (v.t === 'lose') { if (v.boss) { fails++; cool = t + (casual ? 60 : 30); } if (v.elite) elosses++; }
      if (v.t === 'clear') { const f = fight.reduce((a, b) => a + b, 0) / (fight.length || 1); out.push(`${String(v.area + 1).padStart(2)} ${D.AREAS[v.area].n.padEnd(10, '　')} ${((t - lastClear) / 60).toFixed(1).padStart(5)}分 計${(t / 60).toFixed(0).padStart(4)}分 Lv${s.lv} (推奨${D.AREAS[v.area].lv}) 雑魚${f.toFixed(1)}秒 ボス敗北${fails} 番人敗北${elosses} スキル${Object.keys(s.skills).length}`); lastClear = t; fails = 0; elosses = 0; fight = []; g.setArea(s.unlocked); if (s.unlocked === D.AREAS.length) done = t; }
    }
    g.events.length = 0;
    if (Math.round(t * 10) % (casual ? 600 : 50) === 0) {
      for (const k in C.MISSIONS) C.claim(s, k);
      if (s.pts) C.spreadStats(s);
      for (const k of ['weapon', 'armor', 'charm']) C.upgradeGear(s, k);
      const boss = C.isEndless(s) ? null : D.AREAS[s.area].boss;
      const score = (id) => { const k = C.SKILL[id]; let m = 1; if (boss) { if (D.WEAK[boss.el].includes(k.el)) m = 1.7; else if (k.el === boss.el) m = .55; } return k.pow ? k.pow * (k.hits || 1) * C.skillPower(s, id) * m / k.cd : 0; };
      const ids = Object.keys(s.skills), n = C.slotCount(s), pick = [];
      const best = (f) => ids.filter(f).sort((a, b) => C.SKILL[b].rank - C.SKILL[a].rank || s.skills[b].lv - s.skills[a].lv)[0];
      const df = best((i) => C.SKILL[i].shield), hl = best((i) => C.SKILL[i].heal); if (df) pick.push(df); if (hl) pick.push(hl);
      ids.filter((i) => C.SKILL[i].pow && !pick.includes(i)).sort((a, b) => score(b) - score(a)).slice(0, n - pick.length).forEach((i) => pick.push(i));
      for (let i = 0; i < 6; i++) s.slots[i] = pick[i] || null;
      for (const id of pick) if (C.upgradeCost(s, id) < s.gold * .3) C.upgradeSkill(s, id);
    }
    if (g.bossReady() && !g.bossMode && t > cool) g.challenge();
    if (done && t > done + 3600) break;
  }
  out.push(`終了 Lv${s.lv} 到達エリア${s.unlocked} 回廊${s.endless + 1}層 敗北${s.deaths} 装備${JSON.stringify(s.gear)} 踏破=${done ? (done / 60).toFixed(0) + '分' : '未'}`);
  return out;
}
console.log('=== expert'); console.log(run(1).join('\n'));
console.log('=== casual'); console.log(run(2, { casual: true }).join('\n'));
