// 自動プレイでストーリーの所要時間と進行不能を確認する
//   expert : 構成を最適化し、大技に合わせて防御する
//   casual : オート発動まかせ。強化や割り振りはときどきだけ
const C = require('../js/stage22.js'), D = require('../js/data4.js');
function rnd(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
/* lazy: 魔核解放・喰らう・見切り・進化・融合・覚醒・装備製作を一切使わず、おまかせ装備と強化だけ */
/* idle : 戦闘中の新操作は使わないが、進化・融合・覚醒・製作はする */
const ALLOW = (typeof process !== 'undefined' && process.env.ALLOW) || '';
function run(seed, { casual = false, lazy = false, idle = false, hours = 30, from = null, extras = true, snap = null, until = 0, carry = null, corridor = false } = {}) {
  let strongAt = 0, strongFail = 0; const tried = {};
  const s = from ? C.importSave(from, 0) : C.newState(0); s.autoSkill = true; s.autoStat = true; if (typeof process !== 'undefined' && process.env.AUTO) s.settings.autoBurst = s.settings.autoEat = true; const g = new C.Game(s, rnd(seed));
  if (from) g.setArea(s.area);
  /* corridor: 5分稼いでから回廊に挑むのを繰り返す */
  let rest = 0; if (corridor) { s.settings.autoPick = s.settings.autoBurst = s.settings.autoRush = true; g.setArea(D.ENDLESS); }
  let hunt = 0, side = 0, t = 0, cool = 0, lastClear = 0, fails = 0, elosses = 0, fight = [], born = 0; const out = []; let done = null;
  if (carry) { t = lastClear = carry.t; cool = carry.cool; side = carry.side; hunt = carry.hunt; }
  const stop = t + hours * 3600;
  while (t < stop) {
    if (until && s.unlocked >= until) { out.save = C.exportSave(s); out.carry = { t, cool, side, hunt }; return out; }
    if (corridor && !s.run && t >= rest) C.startRun(g);
    g.tick(.1); t += .1;
    const e = g.enemy;
    if (e && e.charge > 0 && e.charge < 2.2 && (!casual || g.rng() < .04)) for (let i = 0; i < 6; i++) { const k = C.SKILL[s.slots[i]]; if (k && (k.shield || (k.st && k.st[0] === 'stun')) && g.canUse(i)) { g.use(i); break; } }
    const noact = lazy || idle;
    if ((!noact || ALLOW.includes('burst')) && g.canBurst() && (!casual || g.rng() < .02)) g.unleash();
    if ((!noact || ALLOW.includes('eat')) && g.offer && g.offer.t < g.offer.max - .8 && g.rng() < (casual ? .04 : .5)) g.eat();
    if ((!noact || ALLOW.includes('parry')) && g.canParry() && e.charge <= .9 && g.rng() < (casual ? .05 : .4)) g.parry();
    if ((!noact || ALLOW.includes('core')) && g.core && g.rng() < (casual ? .05 : .2)) g.breakCore();
    if ((!noact || ALLOW.includes('rush')) && g.rush) { if (g.rush.phase === 'slash') { if (g.rng() < (casual ? .5 : .8)) g.slash(); } else if (g.rush.t < (casual ? .85 : .45) && g.rng() < (casual ? .5 : .9)) g.finish(); }
    if (!lazy && Math.round(t * 10) % 600 === 0) { if (C.has(s, 'line') && !s.line) C.chooseLine(s, ['ryu', 'ma', 'ten'][seed % 3]); }
    for (const v of g.events) {
      if (v.t === 'spawn') born = t;
      if (v.t === 'win' && !v.boss && !v.elite) fight.push(t - born);
      if (v.t === 'lose') { if (v.boss) { fails++; cool = t + (casual ? 60 : 30); } if (v.elite) elosses++; }
      if (v.t === 'clear') { const f = fight.reduce((a, b) => a + b, 0) / (fight.length || 1); out.push(`${String(v.area + 1).padStart(2)} ${D.AREAS[v.area].n.padEnd(10, '　')} ${((t - lastClear) / 60).toFixed(1).padStart(5)}分 計${(t / 60).toFixed(0).padStart(4)}分 Lv${s.lv} (推奨${D.AREAS[v.area].lv}) 雑魚${f.toFixed(1)}秒 ボス敗北${fails} 番人敗北${elosses} スキル${Object.keys(s.skills).length} 覚醒${s.awaken.n} 進化${s.evolutions} 融合${s.fusions} 核具${Object.keys(s.relics).length}`); lastClear = t; fails = 0; elosses = 0; fight = []; g.setArea(s.unlocked); if (s.unlocked === D.BASE && snap && !D.AREAS[v.area].hidden) snap(C.exportSave(s), t); if (s.unlocked === D.MAIN) done = t; }
      if (v.t === 'runend') { rest = t + 300; (out.runs = out.runs || []).push({ at: Math.round(t / 60), d: v.depth, m: v.mult, lv: s.lv }); }
      if (v.t === 'bountywin') out.push(`   賞金首 ${C.BOUNTY[v.i].n} 計${(t / 60).toFixed(0)}分`);
      if (v.t === 'trialwin') out.push(`   試練突破 ${v.id} 計${(t / 60).toFixed(0)}分`);
    }
    g.events.length = 0;
    /* 強敵再戦：2分で勝てなければ引き上げる */
    if (g.strong && g.enemy && g.enemy.strong && g.enemy.age > 120) { strongFail++; g.retreat(); }
    if (extras && !lazy && !corridor && Math.round(t * 10) % 600 === 300 && !g.bossMode && t > strongAt) { const i = s.beaten.findIndex((v, k) => v && !s.strong[k] && !tried[k]); if (i >= 0 && g.startStrong(i)) { tried[i] = 1; strongAt = t + 200; } }
    /* 第3段階：権能を装着し、試練と秘境にも挑む */
    /* 勝てない相手は2分で引き上げる */
    if (g.bountyAt !== null && g.bountyAt !== undefined && g.enemy && g.enemy.bounty && g.enemy.age > 120) { out.push(`   賞金首撤退 ${g.enemy.bounty.n} 残HP${Math.round(g.enemy.hp / g.enemy.max * 100)}%`); g.retreat(); }
    if (C.has(s, 'bounty') && extras && !lazy && !corridor && Math.round(t * 10) % 600 === 0) {
      for (const id of s.gearx) if (id) C.forge(s, id);
      if (!g.bossMode && t > hunt) { const i = C.BOUNTY.findIndex((b, k) => !s.bounty[b.id] && g.canBounty(k)); if (i >= 0 && g.startBounty(i)) hunt = t + (C.open(s) ? 600 : 360); }
    }
    if (C.trialsOpen(s) && extras && !lazy && Math.round(t * 10) % 600 === 0) {
      C.autoKen(s, g.bossMode ? 'boss' : 'idle');
      if (!corridor && !g.bossMode && t > side) { const i = C.TRIALS.findIndex((x, k) => !s.trials[x.ken] && g.canTrial(k)); if (i >= 0) { C.autoKen(s, 'boss'); g.startTrial(i); side = t + 240; } }
    }
    if (Math.round(t * 10) % (casual ? 600 : 50) === 0) {
      for (const k in C.MISSIONS) C.claim(s, k);
      for (const q of C.QUESTS) C.claimQuest(s, q.id);
      if (!lazy && Math.round(t * 10) % 600 === 0) for (const id of Object.keys(s.items)) g.useItem(id);
      if (s.pts) C.spreadStats(s);
      for (const k of ['weapon', 'armor', 'charm']) C.upgradeGear(s, k);
      const boss = C.isEndless(s) ? null : D.AREAS[s.area].boss;
      const law = C.isEndless(s) ? null : C.lawOf(s.area);
      const score = (id) => { const k = C.SKILL[id]; let m = C.lawMul(law, k.el); if (boss) { if (D.WEAK[boss.el].includes(k.el)) m *= 1.7; else if (k.el === boss.el) m *= .55; } return k.pow ? k.pow * (k.hits || 1) * C.skillPower(s, id) * m / k.cd : 0; };
      const ids = Object.keys(s.skills), n = C.slotCount(s), pick = [];
      const best = (f) => ids.filter(f).sort((a, b) => C.SKILL[b].rank - C.SKILL[a].rank || s.skills[b].lv - s.skills[a].lv)[0];
      const df = best((i) => C.SKILL[i].shield), hl = best((i) => C.SKILL[i].heal); if (df) pick.push(df); if (hl) pick.push(hl);
      ids.filter((i) => C.SKILL[i].pow && !pick.includes(i)).sort((a, b) => score(b) - score(a)).slice(0, n - pick.length).forEach((i) => pick.push(i));
      for (let i = 0; i < 6; i++) s.slots[i] = pick[i] || null;
      if (!lazy && Math.round(t * 10) % 600 === 0) {
        for (const id of pick) if (C.canEvolve(s, id) && C.evolveNeed(s, id).gold < s.gold * .6) { C.evolve(s, id); break; }
        for (const x of C.suggestFusions(s, 3)) if (x.f.cost.gold < s.gold * .4) { C.fuse(s, x.a, x.b); break; }
        for (const id of pick) { const q = s.skills[id] && C.thirdInfo(s, id); if (q && !q.now) { const c = q.list.find((x) => x.ok); if (c && q.need.gold < s.gold * .6) { C.third(s, id, c.x); break; } } }
        if (C.canAwaken(s)) C.awaken(s, ['power', 'guard', 'hunger'][s.awaken.n % 3]);
      }
      for (const id of pick) if (s.skills[id] && C.upgradeCost(s, id) < s.gold * .3) C.upgradeSkill(s, id);
      if (!lazy && C.has(s, 'mark') && !process.env.NOMARK && Math.round(t * 10) % 600 === 0) {
        s.marks.on = {}; const order = ['might', 'execute', 'opener', 'drain', 'chain', 'haste', 'guard', 'life', 'gauge', 'sunder', 'echo'];
        for (const m of order) { const id = pick.find((x) => C.markable(x, m) && !C.markOf(s, x)); if (id) C.setMark(s, id, m); }
      }
    }
    if (!s.run && g.bossReady() && !g.bossMode && t > cool) g.challenge();
    if (done && t > done + 600) break;
  }
  out.push(`強敵 勝ち${C.strongCount(s)} 撤退${strongFail} 試行${Object.keys(tried).length}`); out.push(`終了 Lv${s.lv} 到達エリア${s.unlocked} 回廊${s.endless + 1}層 敗北${s.deaths} 装備${JSON.stringify(s.gear)} 踏破=${done ? (done / 60).toFixed(0) + '分' : '未'}`);
  out.save = C.exportSave(s); out.carry = { t, cool, side, hunt }; out.ended = s.unlocked;
  return out;
}
if (require.main === module) for (const [name, seed, casual] of [['expert', 1, false], ['casual', 2, true], ['idle', 4, true], ['lazy', 3, true]]) { if (process.argv[2] && process.argv[2] !== name) continue; console.log('=== ' + name); console.log(run(seed, { casual, lazy: name === 'lazy', idle: name === 'idle' }).filter((x, i, a) => i % 4 === 3 || i > a.length - 6 || i < 2 || x.includes('強敵')).join('\n')); }
module.exports = run;
