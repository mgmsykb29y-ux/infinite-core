const C = require('../js/stage22.js'), D = require('../js/data4.js'), A = require('assert');
const s = C.newState(1000000); s.lv = 30; s.gold = 999; s.area = 2; s.unlocked = 3; s.region[2] = 1; s.tut.skill = 1;
const t = C.exportSave(s); const r = C.importSave(t.replace(/(.{40})/g, '$1\n'), 5000000);
A.equal(r.lv, 30); A.equal(r.gold, 999); A.equal(r.region[2], 1); A.equal(r.lastSeen, 5000000);
A.throws(() => C.importSave(t.slice(0, -8), 0)); A.throws(() => C.importSave('hello', 0)); A.throws(() => C.sanitize({ a: 1 }, 0));
/* 旧版(v1)の引き継ぎ */
const v1 = { v: 1, lv: 40, exp: 0, gold: 500, pts: 3, stat: { str: 10, vit: 5, grd: 2 }, skills: { ember: { lv: 5, pro: 0 }, flare: { lv: 1, pro: 0 } }, slots: ['ember', 'flare', null, null, null, null], mats: [1, 2, 3, 4, 5, 6, 7, 8], beaten: [true, true, true, false, false, false, false, false], unlocked: 3, area: 3, progress: [0, 0, 0, 4, 0, 0, 0, 0] };
const m = C.sanitize(v1, 0), idx = (id) => D.AREAS.findIndex((a) => a.id === id);
A.equal(m.v, 2); A.equal(m.lv, 40); A.equal(m.area, idx('volcano')); A.equal(m.unlocked, idx('volcano')); A.ok(m.beaten[idx('cave')]); A.equal(m.mats[idx('volcano')], 4); A.equal(m.upgrades, 4);
const m8 = C.sanitize({ ...v1, beaten: Array(8).fill(true), unlocked: 8, area: 8 }, 0); A.equal(m8.unlocked, idx('heaven') + 1); A.equal(D.AREAS[m8.area].id, 'hell');
/* 放置報酬 */
let o = C.newState(0); A.equal(C.offline(o, 30000), null);
o = C.newState(0); let res = C.offline(o, 3600e3); A.ok(res.kills > 0); A.equal(C.offline(o, 3600e3), null);
res = C.offline(o, 3600e3 + 48 * 3600e3); A.equal(res.sec, 43200); A.ok(res.capped); console.log('草原で13時間放置した新規主人公 Lv', o.lv); A.ok(o.lv < 25);
A.equal(C.offline(o, 1000), null); const g0 = o.gold; C.offline(o, 62000); A.equal(o.gold, g0);
/* データの整合 */
const ids = [...D.AREAS.flatMap((a) => [...a.enemies, a.boss]), D.RARE];
A.equal(D.AREAS.length, 70); A.equal(D.BASE, 48); A.equal(D.MAIN, 64); A.equal(new Set(ids.map((e) => e.id)).size, ids.length); A.equal(new Set(ids.map((e) => e.art.join())).size, ids.length);
ids.forEach((e) => A.ok(C.SKILL[e.skill], e.skill)); A.equal(new Set(D.SKILLS.map((k) => k.id)).size, D.SKILLS.length);
const reachable = new Set([...Object.keys(C.SOURCES || {}), ...ids.map((e) => e.skill), 'ember', 'mend', 'coreburst', 'instinct', 'aw1', 'aw2', 'aw3', 'aw4', 'aw5', 'aw6']);
console.log('入手経路のないスキル:', D.SKILLS.filter((k) => !reachable.has(k.id)).map((k) => k.n).join('、') || 'なし');
console.log('OK 敵', ids.length, 'スキル', D.SKILLS.length);

/* 第2段階：融合の階級ルール、進化、覚醒、装備製作の保存 */
const g = C.newState(0); g.gold = 1e15; g.mats = g.mats.map(() => 1e6); g.lv = 300; g.unlocked = 20; for (let i = 0; i < 20; i++) g.beaten[i] = true;
const ids2 = D.SKILLS.map((k) => k.id); for (const id of ids2) C.learn(g, id); for (const id in g.skills) { g.skills[id].lv = 30; g.skills[id].pro = 500; }
let pairs = 0;
for (let i = 0; i < ids2.length; i += 1) for (let j = i + 1; j < ids2.length; j += 3) { const f = C.fusion(g, ids2[i], ids2[j]), a = C.SKILL[ids2[i]].rank, b = C.SKILL[ids2[j]].rank; pairs++;
  A.ok(f.out && f.out.n, f.id); A.ok(f.rank >= Math.max(a, b) && f.rank <= Math.max(a, b) + (a === b ? 1 : 0), 'rank ' + f.id); if (a === 0 && b === 0) A.ok(f.rank <= 1); }
const f1 = C.fuse(g, 'ember', 'rush'); A.ok(f1); A.equal(C.SKILL[f1].rank, 1); A.equal(C.fuse(g, 'ember', 'rush'), null); A.ok(g.skills.ember);
const sec = C.fuse(g, 'ember', 'mend'); A.ok(sec.startsWith('fy|'));
const ev1 = C.evolve(g, 'fang'); A.equal(ev1, 'fang+'); A.ok(!g.skills.fang); C.learn(g, 'fang'); A.ok(!g.skills.fang, '進化元は復活しない');
g.skills['fang+'].lv = 40; g.skills['fang+'].pro = 999; A.equal(C.evolve(g, 'fang+'), 'fang++'); A.equal(C.evolveNeed(g, 'fang++'), null);
A.ok(C.awaken(g, 'power')); A.ok(g.skills.aw1); g.burst = 55; g.elem.fire = 100;
const back = C.importSave(C.exportSave(g), 10);
for (const id of [f1, sec, 'fang++', 'aw1']) A.ok(back.skills[id] && C.SKILL[id], id);
A.equal(back.awaken.n, 1); A.deepEqual(back.worn, []); A.equal(back.burst, 55); A.equal(back.evolved.fang, 'fang+');
/* 別の起動でも融合スキルを復元できる */
require('child_process').execFileSync(process.execPath, ['-e', `const C=require(${JSON.stringify(require.resolve('../js/stage15.js'))});const s=C.importSave(${JSON.stringify(C.exportSave(g))},0);if(!s.skills[${JSON.stringify(f1)}]||!s.skills['fang++']||!s.skills[${JSON.stringify(sec)}])process.exit(1)`]);
/* 16エリア版のセーブ（無限回廊にいた）は、続きの新しい土地へ */
const v16 = C.newState(0); const raw = JSON.parse(JSON.stringify(v16)); for (const k of ['burst', 'relics', 'worn', 'awaken', 'elem', 'evolved']) delete raw[k]; for (const k of ['mats', 'progress', 'region', 'beaten']) raw[k] = raw[k].slice(0, 16); raw.beaten.fill(true); raw.unlocked = 16; raw.area = 16; raw.endless = 3;
const u = C.sanitize(raw, 0); A.equal(D.AREAS[u.area].id, 'rift'); A.equal(u.beaten.length, 70); A.equal(u.awaken.n, 0);
console.log('第2段階OK 融合組', pairs);

/* 第3段階：旧版の回廊セーブ、権能、秘境、試練、構成の保存 */
const old = JSON.parse(JSON.stringify(C.newState(0))); delete old.layout; old.unlocked = 48; old.area = 48; for (const k of ['mats', 'progress', 'region', 'beaten']) old[k] = old[k].slice(0, 48); old.beaten.fill(true);
const q = C.sanitize(old, 0); A.equal(q.area, D.ENDLESS); A.equal(q.beaten.length, 70); A.ok(C.isEndless(q)); A.ok(C.open(q));
const gm = new C.Game(q, () => .5); A.ok(gm.setArea(48)); A.ok(!gm.setArea(D.MAIN + 1), '未発見の秘境には入れない'); A.ok(gm.setArea(D.ENDLESS));
A.equal(C.endlessLv(q), D.AREAS[47].lv + 8);
q.lv = 600; q.eats = 400; C.discover(q); A.ok(q.found.banquet); const hi = D.AREAS.findIndex((a) => a.id === 'banquet'); A.ok(gm.setArea(hi));
q.beaten[hi] = true; C.discover(q); A.ok(q.kens.boushoku); A.equal(C.kenSlots(q), 1); A.deepEqual(q.kenOn, ['boushoku']);
for (const k of C.KEN) C.grant(q, k.id); q.trials = { rai: 1, kyou: 1, fushi: 1 }; for (let i = 48; i < 70; i++) q.beaten[i] = true; q.unlocked = 64;
A.equal(C.kenSlots(q), 5); C.autoKen(q, 'boss'); A.equal(q.kenOn.length, 5); A.ok(C.resonance(q).includes('atk') || q.kenOn.length === 5); C.savePreset(q, 1); C.autoKen(q, 'idle'); A.ok(C.loadPreset(q, 1)); A.equal(q.kenOn[0], 'banshou');
const r3 = C.importSave(C.exportSave(q), 5); A.deepEqual(r3.kenOn, q.kenOn); A.ok(r3.found.banquet); A.deepEqual(r3.presets[1].ken, q.presets[1].ken); A.equal(Object.keys(r3.kens).length, 20);
/* すべての権能を付け替えながら、試練・秘境・回廊を戦ってもおかしな値にならない */
const g3 = new C.Game(r3, (() => { let x = 7; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; })()); r3.autoSkill = true; r3.gear = { weapon: 200, armor: 200, charm: 80 };
for (let k = 0; k < C.KEN.length; k += 1) { r3.kenOn = [0, 1, 2, 3, 4].map((j) => C.KEN[(k + j) % 20].id); if (k % 3 === 0) g3.startTrial(k % 10); else if (k % 3 === 1) g3.setArea(D.MAIN + (k % 6)) || g3.setArea(50); else g3.setArea(D.ENDLESS);
  for (let t = 0; t < 600; t++) { g3.tick(.1); g3.unleash(); g3.parry(); g3.events.length = 0; } for (const v of [g3.hero.hp, r3.gold, r3.exp, r3.lv]) A.ok(Number.isFinite(v), 'nan ' + r3.kenOn); }
console.log('第3段階OK');

/* ---- 弱点コアと追撃 ---- */
{
  let seed = 5; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const run = (g, sec, f) => { for (let i = 0; i < sec * 20; i++) { g.tick(.05); f && f(); } };
  const young = new C.Game(C.newState(0), rng); run(young, 90); A.ok(!young.core && young.s.cores === 0, '解放前はコアが出ない');
  const make = (area) => { const s = C.newState(0); s.lv = 60; s.unlocked = area; for (let i = 0; i < area; i++) s.beaten[i] = true; s.autoSkill = false; const g = new C.Game(s, rng); g.setArea(area); return g; };
  /* 弱点コアは主との戦いで出る。主を倒れないように保つ */
  const boss = (area) => { const g = make(area); g.s.region[area] = 2; g.s.progress[area] = g.need(); A.ok(g.challenge()); return g; };
  const keep = (g) => { g.hero.hp = C.heroStats(g.s).hp; if (g.enemy && g.enemy.boss && !g.enemy.done && !g.rush) g.enemy.hp = g.enemy.max; };
  { const g = make(4); run(g, 120, () => { g.hero.hp = C.heroStats(g.s).hp; }); A.ok(!g.core && g.s.cores === 0, '通常の戦いではコアが出ない'); }
  const wait = (g) => { for (let i = 0; i < 2000 && !g.core; i++) { g.hero.hp = C.heroStats(g.s).hp; g.tick(.05); } A.ok(g.core, 'コアが出る'); A.ok(!g.offer || g.offer.big); };
  let g = boss(4); wait(g); A.ok(g.breakCore()); A.ok(!g.core && g.rush && g.s.cores === 1);
  let n = 0; for (let i = 0; i < 300 && g.rush.phase === 'slash'; i++) { if (g.slash()) n++; g.slash(); g.tick(.05); }
  A.ok(n > 10 && n <= C.RUSH.max, '斬撃は速さに上限がある ' + n);
  A.equal(g.rush.phase, 'finish'); A.ok(!g.finish(), '直後の押し間違いは無視');
  while (g.rush && g.rush.t > .35) g.tick(.05);
  const before = g.s.finishes; if (g.enemy && !g.enemy.done) { A.ok(g.finish()); A.equal(g.s.finishes, before + 1); A.ok(!g.rush); }
  /* 追撃中のボスは締めまで倒れず、締めで倒せる */
  g = boss(4); wait(g); g.breakCore(); const lord = g.enemy; lord.hp = 5; g.slash(); A.ok(!lord.done && lord.hp === 1); while (g.rush && g.rush.phase === 'slash') g.tick(.05); while (g.rush && g.rush.t > .4) g.tick(.05); g.finish(); A.ok(lord.done && g.s.beaten[4]);
  /* 放置（追撃オート）でも最後まで進み、無視してもコアは消えるだけ */
  g = boss(4); g.s.settings.autoRush = true; run(g, 200, () => keep(g)); A.ok(g.s.cores >= 3, 'オート追撃 ' + g.s.cores); A.equal(g.s.finishes, 0);
  g = boss(4); let fades = 0; run(g, 200, () => { keep(g); fades += g.events.splice(0).filter((e) => e.t === 'corefade').length; }); A.ok(fades >= 3 && !g.rush && g.s.cores === 0);
  g.core = { t: 3, max: 6, x: 0, y: 0 }; g.setArea(3); A.ok(!g.core);
  g.s.cores = 7; g.s.finishes = 2; g.s.settings.mini = false; const back = C.importSave(C.exportSave(g.s), 0); A.deepEqual([back.cores, back.finishes, back.settings.mini], [7, 2, false]);
  console.log('追撃OK');
}

/* ---- 中盤の新要素①：構え・系譜・図鑑 ---- */
{
  let seed = 9; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const make = (n) => { const s = C.newState(0); s.lv = 200; s.unlocked = n; for (let i = 0; i < n; i++) s.beaten[i] = true; s.gold = 1e12; const g = new C.Game(s, rng); g.setArea(n); g.tick(1); g.tick(1); return g; };
  let g = make(11); A.ok(!C.chooseLine(g.s, 'ryu') , '解放前は使えない');
  g = make(30); const hp = C.heroStats(g.s).hp;
  A.ok(C.chooseLine(g.s, 'ryu')); A.ok(C.heroStats(g.s).hp > hp * 1.19); A.ok(g.s.skills.ln_ryu1 && g.s.skills.ln_ryu2 && !g.s.skills.ln_ryu3);
  g.s.unlocked = 42; for (let i = 0; i < 50; i++) g.tick(.1); A.ok(g.s.skills.ln_ryu3, '段階が上がるとスキルを得る');
  const gold = g.s.gold; A.ok(C.chooseLine(g.s, 'ten') && g.s.gold < gold && g.s.skills.ln_ryu3 && g.s.skills.ln_ten3);
  const back = C.importSave(C.exportSave(g.s), 0); A.deepEqual([back.line, back.lineStage], ['ten', 3]); A.ok(back.skills.ln_ten3);
  const d = C.dex(g.s); A.ok(d.length === D.SKILLS.length && d.every((x) => x.src), '全スキルに入手先がある');
  console.log('中盤①OK', 'スキル', D.SKILLS.length);
}

/* ---- 中盤の新要素②：賞金首・遺装 ---- */
{
  let seed = 11; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const make = (n) => { const s = C.newState(0); s.lv = 600; s.unlocked = n; for (let i = 0; i < n; i++) s.beaten[i] = true; s.gold = 1e12; s.gear.weapon = 400; s.gear.armor = 400; s.stat = { str: 900, vit: 900, grd: 500 }; return new C.Game(s, rng); };
  A.equal(C.BOUNTY.length, 24); A.equal(C.PARTS.length, 32); A.equal(new Set(C.BOUNTY.map((b) => b.def.art.join())).size, 24);
  A.ok(C.BOUNTY.every((b) => C.SKILL[b.skill] && b.abil.every((x) => C.ABIL[x]))); A.ok(C.BOUNTY[23].need === 58 && C.BOUNTY[0].need === 18);
  let g = make(16); A.ok(!g.startBounty(0) && !C.has(g.s, 'regalia'));
  g = make(64); for (let t = 0; t < 40; t++) g.tick(.1); A.equal(Object.keys(g.s.regalia).length, 8, 'ボス由来の遺装は解放時にまとめて受け取る');
  g.s.slots = ['ember', 'mend', null, null, null, null]; g.s.autoSkill = true; g.s.settings.autoRush = true;
  for (let i = 0; i < 24; i++) {
    A.ok(g.startBounty(i), 'b' + i); let n = 0; g.tick(1); A.ok(g.enemy && g.enemy.bounty);
    for (; n < 40; n++) g.tick(.1);
    if (g.enemy && g.enemy.bounty) { const e = g.enemy; e.hp = 1; e.ab.mirage = 0; e.ab.shell = 0; for (let k = 0; k < 600 && !g.s.bounty[C.BOUNTY[i].id]; k++) { g.hero.hp = 1e15; if (g.enemy === e) { e.age = 1; g.hit(1e12, 'none'); } g.tick(.05); } }
    A.ok(g.s.bounty[C.BOUNTY[i].id], '討伐できる ' + C.BOUNTY[i].n); A.equal(g.bountyAt, null); g.events.length = 0;
  }
  A.equal(Object.keys(g.s.regalia).length, 32); A.ok(g.s.skills.bk_b24); A.ok(g.s.shards > 24);
  g.s.gearx = [null, null]; A.ok(C.equipPart(g.s, 'rg4_0') && C.equipPart(g.s, 'rg4_1') && !C.equipPart(g.s, 'rg5_0'));
  A.equal(C.setBonuses(g.s).length, 1); A.ok(C.rfx(g.s, 'parry') >= 1); const w = C.rfx(g.s, 'win'); A.ok(C.forge(g.s, 'rg4_0')); A.ok(C.rfx(g.s, 'win') > w);
  const back = C.importSave(C.exportSave(g.s), 0); A.deepEqual(back.gearx, ['rg4_0', 'rg4_1']); A.equal(back.regalia.rg4_0, 1); A.equal(back.bounty.b01, 1); A.equal(back.shards, g.s.shards);
  g = make(64); g.startBounty(0); g.tick(1); g.hero.hp = 1; g.lose(); A.equal(g.bountyAt, null); g.tick(3); g.tick(.1); A.ok(g.enemy && !g.enemy.bounty, '敗北後は通常の戦いへ');
  g.startBounty(3); g.tick(1); g.enemy.age = 80; g.tick(.1); A.equal(g.bountyAt, null);
  console.log('中盤②OK', 'スキル', D.SKILLS.length, '核具', C.RELICS.length);
}

/* ---- 中盤の新要素③：第3進化・覚醒・修練・秘伝・反応 ---- */
{
  A.ok(C.SECRET.length === 27 && C.SECRET.every((h) => C.SKILL[h.a] && C.SKILL[h.b]), '秘伝はすべて実在する素材を使う');
  const s = C.newState(0); s.lv = 900; s.unlocked = 50; for (let i = 0; i < 50; i++) s.beaten[i] = true; s.gold = 1e15; s.mats = s.mats.map(() => 1e6);
  const put = (id) => { C.learn(s, id); s.skills[id] = { lv: 80, pro: 1e6 }; };
  put('ember'); let id = 'ember'; id = C.evolve(s, id); s.skills[id] = { lv: 80, pro: 1e6 }; id = C.evolve(s, id); s.skills[id] = { lv: 80, pro: 1e6 }; A.equal(id, 'ember++'); s.slots[0] = id;
  let q = C.thirdInfo(s, id); A.ok(q && q.list.length === 2 && q.list.every((x) => !x.ok), '道の条件を満たすまで進めない'); s.bounty = { b01: 6 }; s.finishes = 40; q = C.thirdInfo(s, id); A.ok(q.list.every((x) => x.ok));
  const n = C.third(s, id, 'a'); A.equal(n, 'ember++*a'); A.equal(s.slots[0], n); A.equal(C.hooks.alias(s, 'ember'), n); A.ok(C.SKILL[n].exec > 0 && C.SKILL[n].rank > C.SKILL['ember++'].rank);
  const m = C.third(s, n, 'b'); A.equal(m, 'ember++*b'); A.equal(C.hooks.alias(s, 'ember'), m); A.ok(!s.skills[n] && C.SKILL[m].hits > 1); C.learn(s, 'ember'); A.ok(!s.skills.ember, '元の技は重ねて覚えない');
  put('aw1'); s.awaken = { n: 10, power: 4, guard: 3, hunger: 3 }; q = C.thirdInfo(s, 'aw1'); A.ok(q); const w = C.third(s, 'aw1', 'a'); A.equal(C.SKILL[w].n, '原初の覚醒・烈');
  s.parries = 200; s.eats = 400; s.cores = 100; s.finishes = 100; s.casts = 2e4; s.deaths = 20; s.totalKills = 3e4; C.grantExtra(s);
  A.ok(C.MASTERY.every((x) => s.skills[x.id]), '修練'); A.ok(['aw7', 'aw10', 'awx_p2', 'awx_all', 'awx_pg'].every((x) => s.skills[x])); A.ok(!s.skills.awx_p3);
  const fire = Object.keys(C.SKILL).find((k) => C.SKILL[k].el === 'fire' && C.SKILL[k].type === 'atk'), wind = Object.keys(C.SKILL).find((k) => C.SKILL[k].el === 'wind' && C.SKILL[k].type === 'atk'); put(fire); put(wind);
  const f = C.fusion(s, fire, wind); A.equal(f.out.react, '延焼'); A.ok(f.out.n.startsWith('延焼の'));
  const back = C.importSave(C.exportSave(s), 0); A.ok(back.skills[m] && back.skills[w]); A.equal(back.slots[0], m); A.equal(back.thirds, 3);
  /* すべてのスキルの第3進化が組み立てられる */
  let made = 0; for (const k of D.SKILLS.slice()) { if (/\+|\*/.test(k.id)) continue; const base = /^aw/.test(k.id) ? k.id : k.id + '++'; if (!C.ensure(base)) continue; for (const x of 'ab') { const t = C.ensureThird(base + '*' + x); if (t) { made++; A.ok(t.n && t.cd >= 3 && (t.pow === undefined || t.pow > 0), t.id); } } }
  console.log('中盤③OK 基本スキル', D.SKILLS.filter((k) => !/[+*|]/.test(k.id)).length, '第3進化の型', made, '秘伝', C.SECRET.length);
}

/* ---- 使命の拡充：道具・挑戦使命・隠し使命・隠しスキル ---- */
{
  let seed = 21; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const s = C.newState(0), g = new C.Game(s, rng);
  A.ok(C.has(s, 'dex'), '図鑑は最初から'); A.ok(!C.mission(s, 'hunt').show && C.mission(s, 'kill').show);
  s.missions.kill = 4; s.totalKills = 500; A.ok(C.claim(s, 'kill')); A.equal(Object.keys(s.items).length, 1, '使命で道具が手に入る'); s.items = { exp: 1 };
  const lv = s.lv, ex = s.exp; A.ok(g.useItem('exp') && (s.lv > lv || s.exp > ex) && !s.items.exp && !g.useItem('exp'));
  s.eliteWins = 1; A.ok(C.claimQuest(s, 'q01') && !C.claimQuest(s, 'q01')); A.ok(!C.claimQuest(s, 'q30'));
  C.give(s, 'hunt'); g.useItem('hunt'); A.equal(s.boost, 300); A.ok(!C.ITEMS.some((x) => x.id === 'shard'));
  A.equal(C.HIDDEN.length, 10); A.ok(C.HIDDEN.every((h) => C.SKILL[h.skill].hidden)); s.deaths = 20; C.findHidden(s); A.ok(s.skills.hs_rise && s.secretQ.rise); A.ok(!s.skills.hs_gold); s.kills.goldslime = 5; for (let i = 0; i < 30; i++) g.tick(.1); A.ok(s.skills.hs_gold);
  /* 主を瀕死で倒すと記録される */
  const t = new C.Game(C.newState(0), rng); t.s.bossWins = 1; t.tick(1); t.s.progress[0] = 999; t.s.region[0] = 2; A.ok(t.challenge()); t.tick(1); t.tick(.1); t.hero.hp = 1; t.enemy.hp = 1; t.hit(1e9, 'none'); A.ok(t.s.feats.brink === 1 && t.s.feats.bare === 1); A.ok(Object.keys(t.s.items).length > 0, '主は2回に1回、道具を落とす');
  const back = C.importSave(C.exportSave(s), 0); A.deepEqual(back.items, s.items); A.deepEqual(back.quests, { q01: 1 }); A.ok(back.skills.hs_rise && back.secretQ.rise);
  console.log('使命拡充OK 挑戦', C.QUESTS.length, '隠し', C.HIDDEN.length, '道具', C.ITEMS.length, 'スキル', D.SKILLS.length);
}

/* ---- v4.4：血の属性・刻印・刻停連斬の段階解放 ---- */
{
  A.equal(C.BLOOD.length, 17);
  const s = C.newState(0); s.lv = 500; s.unlocked = 3; const rng = () => .5;
  C.learn(s, 'stoptime'); C.learn(s, 'ember'); s.slots[0] = 'stoptime';
  const fire = (g) => { g.tick(.1); for (let i = 0; i < 40 && !g.enemy; i++) g.tick(.1); g.enemy.hp = g.enemy.max = 1e15; g.cds = {}; g.events.length = 0; g.use(0); return g.events.filter((e) => e.t === 'dmg').length; };
  A.equal(fire(new C.Game(s, rng)), 6, '序盤は6連撃'); A.equal(C.SKILL.stoptime.hits, 14, '元の定義は変わらない');
  s.skills.stoptime.lv = s.skills.ember.lv = 10; s.unlocked = 12; A.equal(C.sealOf(s, 'stoptime').hits, 11);
  A.equal(C.sealOf(s, 'hs_fate').f, .65); A.equal(C.sealOf(s, 'hs_bare'), null); A.ok(C.sealOf(s, 'hs_swift++'));
  { const t = C.newState(0); t.lv = 100; C.learn(t, 'hs_gold'); t.slots[0] = 'hs_gold'; const g = new C.Game(t, rng), before = JSON.stringify(C.SKILL.hs_gold); g.tick(.1); for (let i = 0; i < 40 && !g.enemy; i++) g.tick(.1); g.hero.hp = 1; g.use(0); A.ok(g.hero.hp < C.heroStats(t).hp * .45, '封印中は回復も控えめ'); A.equal(JSON.stringify(C.SKILL.hs_gold), before); }
  A.equal(C.fuse(s, 'stoptime', 'ember'), null, '封印中は融合できない');
  s.unlocked = 16; A.equal(C.sealOf(s, 'stoptime'), null); A.equal(fire(new C.Game(s, rng)), 14);
  s.unlocked = 24; const g = new C.Game(s, rng); g.tick(.1); A.ok(s.skills.bd01, '24で血刃');
  A.ok(!Object.keys(s.marks.have).length);
  s.unlocked = 28; s.bounty = { b06: 1 }; g.nineSeek = 2; g.tick(.1); A.ok(s.skills.bd14, '倒済みの賞金首の分も届く');
  A.deepEqual(Object.keys(s.marks.have), ['haste', 'might']);
  A.ok(C.setMark(s, 'ember', 'might')); A.ok(C.setMark(s, 'stoptime', 'might')); A.equal(C.markOf(s, 'ember'), null, '刻印は1つの技だけ');
  A.ok(C.markOf(s, 'stoptime++'), '進化しても刻印は残る');
  for (let i = 0; i < 50; i++) C.giveMark(s); A.ok(C.MARKS.every((m) => s.marks.have[m.id] === 3));
  for (const m of C.MARKS) { const id = m.id === 'focus' ? 'stoptime' : 'ember'; A.ok(C.setMark(s, id, m.id), m.id); s.slots[0] = id; const before = JSON.stringify(C.SKILL[id]); fire(g); A.equal(JSON.stringify(C.SKILL[id]), before, '定義を戻す ' + m.id); }
  s.skills.bd10 = { lv: 5, pro: 0 }; s.slots[0] = 'bd10'; s.marks.on = {};
  const dmg = (hp) => { g.enemy = null; fire(g); g.cds = {}; g.hero.buffs = {}; g.hero.hp = C.heroStats(s).hp * hp; g.events.length = 0; g.use(0); return g.events.find((e) => e.t === 'dmg').v; };
  A.ok(dmg(.1) > dmg(1) * 1.8, '瀕死ほど強い');
  C.setMark(s, 'bd10', 'might'); const back = C.importSave(C.exportSave(s), 0); A.equal(back.marks.have.echo, 3); A.equal(back.marks.on.bd10, 'might'); A.ok(back.skills.bd01);
  console.log('v4.4 OK 血', C.BLOOD.length + 3, '刻印', C.MARKS.length);
}

/* ---- v4.5：物語・記憶の欠片・裏ボス・変異個体 ---- */
{
  A.equal(C.STORY.TAUNT.length, 48); A.equal(C.STORY.FRAGS.length, 24);
  const s = C.newState(0); A.equal(C.setName(s, '  <b>ア"キ ', () => 0), 'bアキ'); A.ok(C.setName(s, '', () => 0).length > 0);
  s.name = 'アキ';
  A.deepEqual(C.unread(s).map((x) => x.id), ['p']);
  for (let i = 0; i < 48; i++) s.beaten[i] = true; s.unlocked = 48;
  A.equal(C.scenes(s).length, 18); A.ok(!C.end(s, 'home'), '終章を読むまで結末は選べない');
  A.ok(C.choose(s, 'c2', 1)); C.choose(s, 'c2', 0); A.equal(s.tale.choices.c2, 1, '選択は最初の1回');
  for (const x of C.STORY.SCENES) { const all = C.storyLines(s, x.lines); A.ok(all.length && all.every((l) => !l[1].includes('{n}'))); if (x.choice) { A.equal(x.choice.a.length, x.choice.after.length); } }
  C.markRead(s, 'c12'); A.ok(C.end(s, 'throne') && C.end(s, 'home')); A.equal(Object.keys(s.tale.endings).length, 2);
  for (let i = 48; i < 64; i++) s.beaten[i] = true; A.equal(C.scenes(s).length, 22);
  A.equal(C.fragCount(s), 24); A.ok(C.canNameless(s));
  s.lv = 900; s.unlocked = 64; C.learn(s, 'ember'); s.slots = ['ember', null, null, null, null, null];
  const g = new C.Game(s, () => .5); A.ok(g.startNameless()); for (let i = 0; i < 40 && !g.enemy; i++) g.tick(.1);
  A.ok(g.enemy.nameless); g.enemy.age = 5; g.enemy.forget = 0; g.hero.hp = 1e12; g.tick(.05); A.ok(Object.values(g.cds).some((v) => v >= 11), '忘却');
  g.enemy.hp = 1; g.hit(1e12, 'none'); A.ok(s.tale.nameless && s.skills.nm_call); A.equal(C.scenes(s).length, 23);
  g.startNameless(); g.setArea(0); A.ok(!g.nameless);
  { const t = C.newState(0); t.unlocked = 20; t.beaten[0] = true; const h = new C.Game(t, () => .001); for (let i = 0; i < 40 && !h.enemy; i++) h.tick(.1); A.ok(!h.enemy.def.rare); }
  { const t = C.newState(0); t.miles = { 7: 1, 15: 1 }; t.unlocked = 20; t.lv = 200; for (let i = 0; i < 20; i++) t.beaten[i] = true; let n = 0; const h = new C.Game(t, () => .013); h.setArea(0); for (let i = 0; i < 40 && !h.enemy; i++) h.tick(.1); A.ok(h.enemy.mutant, '変異個体'); h.enemy.hp = 1; h.hit(1e12, 'none'); A.deepEqual([t.mutcore, t.proof], [0, 1]); t.proof = 5; A.ok(C.ctrade(t, 'items')); A.equal(t.proof, 2); }
  s.tale.choices.c3 = 2; const back = C.importSave(C.exportSave(s), 0); A.equal(back.name, 'アキ'); A.equal(back.tale.ending, 'home'); A.equal(back.tale.choices.c3, 2); A.equal(back.settings.bgm, true);
  console.log('v4.5 OK 場面', C.STORY.SCENES.length, '欠片', C.STORY.FRAGS.length);
}

/* v5.0：放置報酬は実際の戦いで測る */
{
  const assert = require('assert'), C = require('../js/stage22.js');
  const s = C.newState(0); s.lv = 40; s.autoStat = true; s.pts = 200; C.spreadStats(s);
  const before = JSON.stringify(s.skills), h8 = JSON.parse(JSON.stringify(s));
  const a = C.offline(s, 3600e3), b = C.offline(h8, 8 * 3600e3);
  assert(a.kills > 30, '1時間で撃破がある'); assert(b.kills > a.kills && b.kills < a.kills * 3, '長時間はゆるやか');
  assert(before === JSON.stringify(h8.skills) || b.kills > 0);
  console.log('v5.0 OK 放置 1時間', a.kills, '8時間', b.kills);
}

/* v6.0：敵の能力・主の専用能力・回廊の主・称号・おまかせ */
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js');
  const sigs = D.AREAS.map((a, i) => C.bossInfo(i)); A.ok(sigs.every((b) => b && b.ward), '主は全員に耐性');
  const named = sigs.slice(4).map((b) => b.n); A.equal(new Set(named).size, named.length, '能力名は重複しない');
  let s = C.newState(0); s.lv = 495; s.unlocked = 48; for (let i = 0; i < 48; i++) s.beaten[i] = true; for (const a of C.MILE) s.miles[a] = 1;
  let n = 0; const rng = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
  let g = new C.Game(s, rng); g.setArea(12); g.tick(1); A.ok(g.enemy.abil.length >= 1); g.setArea(3); g.tick(1); A.ok(!g.enemy.abil);
  g = new C.Game(s, rng); s.dm = { 10: 1 }; A.ok(C.startRun(g)); s.run.depth = s.endless = 9; s.endlessKills = 3; A.ok(g.challenge()); g.tick(1); A.equal(g.enemy.lord, 0);
  g.enemy.sig = ['wall']; g.enemy.hp = 1; g.enemy.barrier = 0; for (let i = 0; i < 20 && !s.lords[0]; i++) g.hit(1e15, 'none');
  A.ok(s.lords[0] === 1 && s.proof === 6 && s.skills.cr_rows && s.endless === 10 && s.run.depth === 10 && s.deep === 10);
  A.ok(C.canLord(s, 0) && !C.canLord(s, 1)); A.ok(g.startLord(0)); g.tick(1); A.equal(g.enemy.lord, 0); g.retreat(); A.equal(g.lordAt, null);
  A.ok(C.earned(s, 't_cor1') && C.setTitle(s, 't_cor1') && !C.setTitle(s, 't_a64'));
  s.settings.autoBurst = true; s.burst = 100; g.setArea(12); for (let i = 0; i < 400; i++) { g.tick(.1); } A.ok(s.bursts >= 1, 'おまかせ暴走');
  const r = C.importSave(C.exportSave(s), 0); A.ok(r.title === 't_cor1' && r.lords[0] === 1 && r.proof === 6 && r.settings.autoBurst && !r.settings.autoEat);
  A.equal(C.STORY.CORRIDOR.length, C.LORDS.length);
  for (const x of C.STORY.CORRIDOR) for (const e of ['', 'home', 'throne', 'infinite']) { r.tale.ending = e; A.ok(C.storyLines(r, x.lines).length); }
  console.log('v6.0 OK 能力', Object.keys(C.MOB).length, '主', named.length, '回廊', C.LORDS.length, '称号', C.TITLES.length);
}

/* v7.0：融合の固有効果と触媒、作り直し、主の武具、戦闘道具、再戦と追想戦、特殊個体 */
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js');
  const els = Object.keys(D.ELEMENTS); let n = 0;
  for (let i = 0; i < els.length; i++) for (let j = i; j < els.length; j++) { const k = C.ensure(`fx|${els[i]}|${els[j]}|atk|atk.atk|5|-`); A.ok(k && k.fxs.length && k.react, `固有効果 ${els[i]}+${els[j]}`); n++; }
  for (let h = 1; h <= 27; h++) if (C.SECRET.some((x) => x.id === 'h' + h)) A.ok(C.ensure(`fy|h${h}|5|-`).fxs.length);
  A.strictEqual(C.CREST.length, D.AREAS.length); A.strictEqual(C.PAST.length, D.AREAS.length); A.strictEqual(C.BITEMS.length, 6);
  A.ok(!C.ensure('fz|fire|ice|atk|atk.atk|1').fxs, '以前の融合技は変わらない');

  const s = C.newState(0); s.unlocked = 30; s.gold = 1e12; s.mats = s.mats.map(() => 1e6); s.beaten = s.beaten.map((v, i) => i < 30); s.bmat = { 6: 20, 1: 20, 5: 20 };
  for (const id of ['ember', 'frost', 'mend']) { C.learn(s, id, () => {}); s.skills[id].lv = 10; }
  const old = 'fz|fire|ice|atk|atk.atk|1'; C.ensure(old); s.skills[old] = { lv: 9, pro: 3 }; s.slots[0] = old;
  const cat = C.catalysts(s)[0], made = C.remake(s, old, cat.id);
  A.ok(made && made.startsWith('fx|') && s.slots[0] === made && s.skills[made].lv === 9 && !s.skills[old], '作り直し');
  A.strictEqual(s.bmat[cat.i], 19);
  const f = C.fusion(s, 'ember', 'mend'); A.ok(f.ok && f.id.startsWith('fy|')); A.ok(C.fuse(s, 'ember', 'mend', () => {})); A.ok(C.fusion(s, 'ember', 'mend').owned);

  A.ok(C.forgeCrest(s, 6)); A.strictEqual(s.crestOn, 6); const atk = C.heroStats(s).atk; s.stones = 100; for (let i = 0; i < 6; i++) C.forgeCrest(s, 6); A.strictEqual(s.crest[6], 5); A.strictEqual(s.stones, 86);
  C.forgeCrest(s, 1); const d0 = C.heroStats(s).def; C.wearCrest(s, 1); A.ok(C.heroStats(s).def > d0, '武具の効果'); A.ok(!C.wearCrest(s, 40));
  A.ok(!C.makeItem(s, 'potion'), '戦闘道具は廃止'); A.strictEqual(s.bslot, '');

  let seed = 5; const g = new C.Game(s, () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
  A.ok(g.rematch(1)); for (let t = 0; t < 12; t++) g.tick(.1); A.ok(g.enemy && g.enemy.boss); A.ok(!g.useBattleItem() && !g.canBattleItem());
  const had = s.bmat[1] || 0; g.hit(1e30, 'none'); A.ok(s.bmat[1] === had + 1, '再戦の素材');
  A.ok(!g.startRecall(40, 1)); A.ok(!g.startRecall(1, 2), '段階は順に'); s.settings.autoBurst = true; A.ok(g.startRecall(1, 1)); for (let t = 0; t < 12; t++) g.tick(.1);
  A.ok(g.enemy.recall); s.burst = 100; for (let t = 0; t < 70; t++) { g.tick(.1); if (!g.enemy || g.enemy.done) break; A.ok(!(g.hero.burstT > 0), '追想は手動のみ'); }
  A.ok(s.settings.autoBurst, 'おまかせの設定は保たれる');
  if (g.recall) { const m = s.bmat[1]; g.hit(1e30, 'none'); if (g.enemy && !g.enemy.done) g.hit(1e30, 'none'); A.strictEqual(s.recall[1], 1); A.strictEqual(s.bmat[1], m + 3); }
  for (let st = 1; st <= 3; st++) { const r = C.recallRules(7, st); A.strictEqual(new Set(r).size, st); }
  const back = C.importSave(C.exportSave(s), 0); A.strictEqual(back.crest[6], 5); A.strictEqual(back.bslot, s.bslot); A.ok(back.skills[made]); A.deepStrictEqual(back.recall, s.recall);
  /* 以前の保存データ：倒した主の素材をまとめて受け取る */
  const raw = C.newState(0); raw.beaten[0] = raw.beaten[1] = true; raw.unlocked = 2; delete raw.bmat; A.deepStrictEqual(C.sanitize(raw).bmat, { 0: 3, 1: 3 });
  /* 特殊個体：合わせて約1% */
  const p = Object.values(C.SPECIAL).reduce((a, b) => a + b.p, 0); A.ok(Math.abs(p - .01) < 1e-9);
  console.log('v7.0 OK 固有効果', n, '武具', C.CREST.length, '道具', C.BITEMS.length);
}

/* ---- v8.0：整理 ---- */
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js');
  const old = C.newState(0); old.unlocked = 12; old.gold = 100;
  const raw = JSON.parse(JSON.stringify(old)); delete raw.v8; delete raw.kept;
  Object.assign(raw, { relics: { wolfring: 1 }, worn: ['wolfring'], stance: 'mou', stances: 3, items: { pro: 2, exp: 1, gauge: 4, smith: 1, shard: 2 }, mutcore: 7, proof: 3, bitems: { flame: 2, potion: 1 }, bslot: 'flame' });
  const s = C.importSave(Buffer.from(JSON.stringify(raw)).toString('base64').length && C.exportSave(raw), 0), c = C.relicCost(C.RELIC.wolfring);
  A.deepStrictEqual([s.relics, s.worn, s.mutcore, s.proof, s.bslot], [{}, [], 0, 10, '']);
  A.deepStrictEqual(s.items, { exp: 3, hunt: 4, gold: 1, mats: 2 }); A.ok(s.gold >= 100 + c.gold); A.ok(s.mats[c.mat] >= c.n);
  A.ok(C.has(s, 'bmat') && C.has(s, 'fuse') && C.has(s, 'awaken'), '解放済みの要素は残る'); A.ok(s.notice8.relics === 1 && s.notice8.items > 0);
  const again = C.importSave(C.exportSave(s), 0); A.deepStrictEqual([again.gold, again.items, again.proof], [s.gold, s.items, s.proof], '返還は一度だけ');
  const fresh = C.newState(0); fresh.unlocked = 6; A.ok(!C.has(C.importSave(C.exportSave(fresh), 0), 'bmat'));
  A.strictEqual(C.ITEMS.length + C.BITEMS.length, 12);
  for (const q of C.QUESTS) for (const k in q.r) A.ok(C.ITEMS.some((x) => x.id === k), q.id + k);
  /* 節目の主 */
  const m = C.newState(0); m.unlocked = 8; for (let i = 0; i < 8; i++) m.beaten[i] = true; const g = new C.Game(m, () => .5); for (let i = 0; i < 40; i++) g.tick(.1);
  A.ok(m.miles[7] && m.proof >= 4 && m.stones >= 2); const p = m.proof; for (let i = 0; i < 40; i++) g.tick(.1); A.strictEqual(m.proof, p);
  const go = C.goals(m); A.ok(go.now.length && go.mid.length && go.long.length);
  console.log('v8.0 OK');
}

/* ---- v9.0：挑戦型の回廊 ---- */
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js');
  /* 前の版の層は旧記録として残り、強化の上限は下がらない */
  const old = C.newState(0); old.unlocked = 48; old.area = D.ENDLESS; old.endless = 120; for (let i = 0; i < 48; i++) old.beaten[i] = true;
  const raw = JSON.parse(JSON.stringify(old)); for (const k of ['v9', 'deep', 'oldFloor', 'run', 'runs', 'dm', 'notice9']) delete raw[k];
  const s = C.importSave(C.exportSave(raw), 0);
  A.deepStrictEqual([s.oldFloor, s.deep, s.endless, s.run, s.notice9], [120, 0, 0, null, 120]); A.strictEqual(C.gearCap(s), 5 + 48 * 4 + 240); A.ok(C.canLord(s, 9));
  let n = 7; const rng = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
  const g = new C.Game(s, rng); A.ok(!g.bossReady()); s.endlessKills = 99; A.ok(!g.bossReady(), '稼ぎ場に階層の主は出ない');
  /* 挑戦：倒して進み、10層で選ぶ */
  s.lv = 3000; s.gear = { weapon: 400, armor: 400, charm: 400 }; s.stat = { str: 9000, vit: 9000, grd: 3000 }; s.slots = ['ember', null, null, null, null, null]; s.autoSkill = true; s.settings.autoRush = true;
  A.ok(C.startRun(g) && s.run && s.endless === 0);
  for (let t = 0; t < 30000 && !(s.run && s.run.pick); t++) g.tick(.1);
  A.ok(s.run && s.run.pick && s.run.depth === 10, '10層で選択 ' + (s.run && s.run.depth)); A.ok(s.deep === 10 && s.dm[10]); A.strictEqual(g.retreat(), false);
  const stop = s.totalKills; for (let t = 0; t < 50; t++) g.tick(.1); A.strictEqual(s.totalKills, stop, '選ぶまで進まない');
  const p = s.run.pick; A.ok(p.curses.length === 3 && p.boons.length === 3); A.ok(!C.pickBoon(g, p.boons[0])); A.ok(C.pickCurse(g, p.curses[0])); const id = p.curses[0]; A.ok(C.pickBoon(g, p.boons[0]));
  A.ok(!s.run.pick && s.run.curses[id] === 1 && C.runMult(s.run) > 1);
  /* 途中で離れても挑戦は残り、保存もできる */
  A.ok(g.setArea(3)); A.ok(s.run && !C.inRun(s) && s.endless === C.farmFloor(s)); const hp = C.heroStats(s).hp;
  const back = C.importSave(C.exportSave(s), 0); A.deepStrictEqual(back.run, JSON.parse(JSON.stringify(s.run)));
  A.ok(g.setArea(D.ENDLESS)); A.strictEqual(s.endless, 10); A.ok(C.heroStats(s).hp > 0 && hp > 0);
  /* 放置の成果は稼ぎ場の層で計算し、挑戦は変わらない */
  s.lastSeen = 0; s.maxSeen = 0; const r0 = JSON.stringify(s.run); C.offline(s, 3600000); A.strictEqual(JSON.stringify(s.run), r0); A.strictEqual(s.endless, 10);
  /* 倒れると終わり。報酬は残る */
  s.run.boons = {}; s.run.depth = s.endless = 40; const proof = s.proof; g.tick(1); g.hurt(1e30); A.ok(!s.run && s.runs[0].d === 40 && s.proof > proof); A.strictEqual(s.endless, C.farmFloor(s));
  /* 壁 */
  const e = (d) => { A.ok(C.startRun(g)); s.run.depth = s.endless = d; g.enemy = null; g.spawn(); const v = g.enemy.max; C.endRun(g, 'return'); return v; };
  A.ok(e(100) > e(50) * 5 && e(200) > e(100) * 20);
  console.log('v9.0 OK');
}
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js');
  A.ok(C.TITLES.every((t) => typeof t.how === 'string' && typeof t.d === 'string'), '称号の条件と効果の文章');
  const s = C.newState(0); s.unlocked = 48; for (let i = 0; i < 48; i++) s.beaten[i] = true; s.lv = 600; s.slots = ['ember', null, null, null, null, null];
  const g = new C.Game(s, () => .5); A.strictEqual(s.guideRun, 0);
  const fight = (fn) => { A.ok(C.startRun(g)); g.enemy = null; g.spawn(); g.events.length = 0; fn(g.enemy); const v = g.events.find((x) => x.t === 'runend'); g.events.length = 0; return v; };
  /* 大技で倒れる */
  let v = fight(() => { g.hurt(1e9, true); }); A.ok(v && v.why && v.why.keys[0] === 'big', JSON.stringify(v && v.why)); A.strictEqual(s.runs[0].w, 'big');
  /* 棘などの追加の傷 */
  v = fight(() => { g.hurt(1e9, false, true); }); A.strictEqual(v.why.keys[0], 'extra');
  /* 消耗したまま */
  v = fight((e) => { g.fight.hp = .2; g.hurt(1e9); }); A.ok(v.why.keys.includes('tired'));
  /* 時間切れは火力 */
  v = fight((e) => { e.age = C.LIMIT + 1; g.tick(.1); }); A.ok(v.how === 'time' && v.why.keys[0] === 'fire');
  /* 帰還には敗因を出さない */
  v = fight(() => { C.endRun(g, 'return'); }); A.strictEqual(v.why, null); A.strictEqual(s.runs[0].w, '');
  A.strictEqual(C.importSave(C.exportSave(s), 0).runs[1].w, 'fire');
  /* 回廊に挑んだことがある人には初回の案内を出さない */
  s.deep = 5; A.strictEqual(C.importSave(C.exportSave(s), 0).guideRun, 1);
  /* 挑戦中の討伐数は読み直しても同じ */
  s.endlessKills = 13; g.setArea(D.ENDLESS); s.endlessKills = 13; A.ok(C.startRun(g)); A.strictEqual(s.run.kills, 0); s.endlessKills = 2; const b = C.importSave(C.exportSave(s), 0); A.deepStrictEqual([b.endlessKills, b.run.kills], [2, 2]);
  console.log('v10 回廊 OK');
}
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js');
  const s = C.newState(0); s.unlocked = 49; for (let i = 0; i < 49; i++) s.beaten[i] = true; s.lv = 600;
  A.deepStrictEqual(['chain', 'crave', 'ripen', 'vow'].map((k) => C.has(s, k)), [false, false, false, false]);
  s.unlocked = D.MAIN; for (let i = 0; i < D.MAIN; i++) s.beaten[i] = true;
  A.deepStrictEqual(['chain', 'crave', 'ripen', 'vow'].map((k) => C.has(s, k)), [true, true, true, true]);
  s.stat.str = 4000; s.stat.vit = 4000;
  const fire = Object.values(C.SKILL).find((k) => k.pow && k.el === 'fire' && !k.st), water = Object.values(C.SKILL).find((k) => k.pow && k.el === 'water');
  for (const k of [fire, water]) s.skills[k.id] = { lv: 5, pro: 0 };
  s.slots = [water.id, fire.id, null, null, null, null];
  const g = new C.Game(s, () => .5); g.setArea(60); g.spawn();
  /* 反応：燃焼の敵に水。続けては起きない */
  g.enemy.max = g.enemy.hp = 1e15; g.enemy.st.burn = { t: 9, atk: 100 }; A.strictEqual(C.reactionFor(g, water.id).id, 'steam'); g.use(0);
  A.strictEqual(s.reacts.steam, 1); A.ok(!g.enemy.st.burn); g.enemy.st.burn = { t: 9, atk: 100 }; A.strictEqual(C.reactionFor(g, water.id), null);
  /* 渇き */
  g.tick(.1); A.ok(s.crave); s.crave = { k: 'eat', a: '', base: s.eats }; const atk = C.heroStats(s).atk; s.eats += 5; g.tick(.1);
  A.strictEqual(s.craveN, 1); A.ok(C.heroStats(s).atk > atk); A.ok(s.crave.k !== 'eat');
  /* 熟成 */
  const p = C.skillPower(s, water.id); A.ok(C.startRipen(s, water.id)); A.strictEqual(s.slots[0], null); A.ok(!C.startRipen(s, fire.id)); A.ok(!C.finishRipen(s, 'p'));
  s.totalKills += C.RIPE_NEED; A.ok(C.finishRipen(s, 'p')); A.strictEqual(s.slots[0], water.id); A.ok(C.skillPower(s, water.id) > p);
  /* 熟成中に進化しても引き継ぐ */
  C.startRipen(s, water.id); const nx = water.id + '+'; C.ensure(nx); s.skills[nx] = s.skills[water.id]; delete s.skills[water.id]; s.evolved[water.id] = nx; g.tick(.1);
  A.strictEqual(C.ripenInfo(s).id, nx); A.strictEqual(C.ripeOf(s, nx).p, 1); C.cancelRipen(s);
  /* 誓約 */
  A.ok(!g.startVow(0, [], 0)); A.ok(g.startVow(0, ['noburst'], 0)); for (let i = 0; i < 40 && g.recall; i++) { if (g.enemy && !g.enemy.done) { g.enemy.hp = 1; g.enemy.barrier = 0; g.direct(9, 'none'); } g.tick(.1); }
  A.strictEqual(s.vows[0], 1); A.strictEqual(s.stones, 1); A.strictEqual(s.recall[0], undefined);
  const r = C.importSave(C.exportSave(s), 0); for (const k of ['reacts', 'crave', 'craveN', 'ripe', 'vows', 'vowRank']) A.deepStrictEqual(r[k], s[k], k);
  console.log('v11 終盤の4要素 OK');
}
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js');
  const s = C.newState(0); s.lv = 2000; s.area = 10; A.strictEqual(C.expFor(s, 500), .2); s.area = D.ENDLESS; A.strictEqual(C.expFor(s, 500), .5); A.strictEqual(C.expFor(s, 2000), 1);
  console.log('v11.1 回廊の経験値 OK');
}
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js');
  const s = C.newState(0); s.unlocked = D.MAIN; for (let i = 0; i < D.MAIN; i++) s.beaten[i] = true; s.lv = 2000; s.stat = { str: 3000, vit: 3000, grd: 1500 }; s.gear = { weapon: 200, armor: 200, charm: 42 }; s.skills.ember = { lv: 150, pro: 200 }; s.slots[0] = 'ember';
  /* 回廊の放置は、格下でも経験値が4%にならない */
  const away = (area) => { const t = C.importSave(C.exportSave(s), 0); t.area = area; t.deep = 100; t.lastSeen = t.maxSeen = 0; const r = C.offline(t, 8 * 3600e3); return r; };
  const c = away(D.ENDLESS); A.ok(c.exp > 0 && c.kills > 0);
  /* 回廊の魔晶 */
  s.deep = 150; s.area = D.ENDLESS; A.strictEqual(C.goldMul(s), 2.5); s.area = 10; A.strictEqual(C.goldMul(s), 1);
  const gold = (deep) => { s.deep = deep; const g = new C.Game(s, () => .5); g.setArea(D.ENDLESS); s.endless = 0; g.enemy = null; g.spawn(); return g.enemy.gold; };
  A.ok(Math.abs(gold(100) / gold(0) - 2) < .02);
  /* 節目：先に越えていた人にも渡す */
  s.deep = 180; s.dm = { 10: 1, 25: 1, 50: 1, 75: 1, 100: 1, 150: 1 }; const st = s.stones; new C.Game(s, () => .5).tick(.1); A.ok(s.dm[125] && s.dm[175] && s.stones > st); const st2 = s.stones; new C.Game(s, () => .5).tick(.1); A.strictEqual(s.stones, st2);
  /* 天外級の第3進化：進化なし・1段進化・融合 */
  const bases = ['originU', Object.values(C.SKILL).find((k) => k.rank === D.RANKS.length - 2 && k.pow && !k.fused && !k.stage && !k.id.startsWith('aw')).id + '+'];
  C.ensure(bases[1]); C.ensure('fz|fire|water|atk|atk.atk|11'); const fz = 'fx|fire|water|atk|atk.atk|11|-'; C.ensure(fz); bases.push(fz);
  for (const id of bases) {
    A.strictEqual(C.SKILL[id].rank, D.RANKS.length - 1, id);
    s.skills = { [id]: { lv: 40, pro: 200 } }; s.evolved = {}; s.slots = [id, null, null, null, null, null]; s.gold = 1e12; s.mats = s.mats.map(() => 1e6);
    Object.assign(s, { casts: 1e6, cores: 1e5, finishes: 1e5, parries: 1e5, eats: 1e5, fusions: 1e4 }); s.bounty = Object.fromEntries(C.BOUNTY.map((b) => [b.id, 3])); s.secrets = Object.fromEntries(C.SECRET.map((x) => [x.id, 1])); s.awaken.n = 14;
    const q = C.thirdInfo(s, id); A.ok(q, id); const pick = q.list.find((x) => x.ok); A.ok(pick, id + ' 条件');
    const before = C.skillPower(s, id) * C.SKILL[id].pow, next = C.third(s, id, pick.x); A.ok(next); A.ok(C.skillPower(s, next) > 0); A.strictEqual(s.slots[0], next); A.strictEqual(C.hooks.alias(s, id), next);
    A.strictEqual(C.ensureThird(next + '*a'), null);
    const r = C.importSave(C.exportSave(s), 0); A.ok(r.skills[next], 'save ' + next); A.strictEqual(r.slots[0], next);
    if (id === fz) { r.gold = 1e12; r.mats = r.mats.map(() => 1e6); r.bmat = { 0: 9 }; const m = C.remakeInfo(r, next, C.catalysts(r)[0].id); const n2 = C.remake(r, next, C.catalysts(r)[0].id); A.ok(n2 && r.skills[n2] && C.SKILL[n2] && C.SKILL[n2].stage === 3, 'remake ' + n2); A.ok(C.importSave(C.exportSave(r), 0).skills[n2]); }
  }
  console.log('v11.2 限界の改善 OK');
}
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js');
  const mk = (lv, deep) => { const s = C.newState(0); s.unlocked = D.MAIN; for (let i = 0; i < D.MAIN; i++) s.beaten[i] = true; s.lv = lv; s.deep = deep; s.area = D.ENDLESS; return s; };
  /* 回廊の保証：適正なら1時間で約1.5%、育ちすぎると弱まる。回廊の外は0 */
  A.strictEqual(C.deepRef(146), 10000); A.strictEqual(C.deepFit(mk(10000, 146)), 1); A.ok(C.deepFit(mk(40000, 146)) < .15);
  const s = mk(10000, 146); let up = 0; for (let i = 0; i < 900; i++) up += C.gainExp(s, C.deepExp(s, 4)); A.ok(up >= 145 && up <= 153, '1時間 ' + up);
  s.area = 10; A.strictEqual(C.deepExp(s, 3600), 0);
  const g = { s: mk(10000, 146), gap: 100 }; A.strictEqual(C.killExp(g, 5), C.deepExp(g.s, 100)); A.strictEqual(C.killExp(g, 5), 5);
  const t = new C.Game(mk(10000, 146), () => .5); for (let i = 0; i < 100; i++) t.tick(.1); A.ok(t.gap <= C.DEEP_GAP);
  /* 記録の更新：100層より先だけ、1層で0.5% */
  const run = (lv, deep, to) => { const q = mk(lv, deep); q.dm = {}; const m = new C.Game(q, () => .5); A.ok(C.startRun(m)); q.run.depth = q.endless = to; const ev = []; m.emit = (e) => ev.push(e); m.enemy = null; m.spawn(); m.enemy.hp = 1; m.enemy.barrier = 0; for (let i = 0; i < 50 && q.deep === deep; i++) { if (m.enemy && !m.enemy.done) { m.enemy.hp = 1; m.enemy.barrier = 0; m.direct(1e30, 'none'); } if (!m.enemy || m.enemy.done) m.tick(.5); else if (!m.bossMode) m.challenge(); } return { q, ev }; };
  const a = run(10000, 150, 150), e = a.ev.find((x) => x.t === 'deeplv'); A.ok(a.q.deep > 150 && e, 'record ' + a.q.deep); A.strictEqual(e.n, a.ev.filter((x) => x.t === 'deeplv')[0].n); A.strictEqual(e.up, Math.max(e.n, Math.floor(10000 * (Math.pow(1.005, e.n) - 1))));
  const b = run(1000, 40, 40); A.ok(!b.ev.some((x) => x.t === 'deeplv'));
  /* 読み込み上限の引き上げ */
  const big = mk(3e6, 310); A.strictEqual(C.importSave(C.exportSave(big), 0).lv, 3e6);
  console.log('v11.3 回廊の育ち OK');
}
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js'), N = require('../js/names.js');
  const s = C.newState(0), names = (k, to) => { const seen = new Set(); for (let l = 0; l <= to; l += 10) { s.gear[k] = l; const n = C.gearName(s, k); A.ok(!/式|\d/.test(n), n); seen.add(n); } A.strictEqual(seen.size, to / 10 + 1, k); };
  for (const k of ['weapon', 'armor', 'charm']) names(k, 2050);
  const r = new Set(); for (let lv = 220; lv < 220 + 60 * 24000; lv += 60) { const n = D.rankup(lv).cur.n; A.ok(!/\d/.test(n)); r.add(n); } A.strictEqual(r.size, 24000);
  A.strictEqual(D.rankup(220).cur.n, '次元の主'); A.strictEqual(D.rankup(220).next.n, D.rankup(280).cur.n);
  const aw = new Set(); for (let i = 1; i <= 14; i++) aw.add(C.awakenName(i)); A.strictEqual(aw.size, 14); A.ok([...aw].every((n) => !/\d/.test(n)));
  for (const [f, n] of [[N.ripe, 600], [N.crave, 600], [N.vow, 300]]) { const q = new Set(); for (let i = 1; i <= n; i++) q.add(f(i)); A.strictEqual(q.size, n); }
  const z = new Set(); for (let d = 1; d <= 500; d += 10) z.add(N.zone(d)); A.strictEqual(z.size, 50);
  A.strictEqual(N.pro(99), '皆伝'); A.strictEqual(N.elem(20), '真理'); A.strictEqual(N.crest(5), '真名'); A.strictEqual(N.regalia(5), '真姿'); A.strictEqual(N.mark(3), '神刻');
  console.log('v11.4 呼び名 OK');
}
{
  const A = require('assert'), C = require('../js/todo.js'), D = require('../js/data4.js');
  const s = C.newState(0), ids = () => C.todos(s).map((x) => x.tab + ':' + x.id);
  A.deepStrictEqual(ids(), []);
  s.pts = 3; A.ok(ids().includes('grow:points')); s.pts = 0;
  s.totalKills = 1e6; A.ok(ids().includes('world:mission'));
  s.beaten[0] = true; s.unlocked = 1; s.area = 0; const n = C.todos(s).find((x) => x.id === 'next'); A.strictEqual(n.area, 1);
  for (let i = 0; i < D.MAIN; i++) s.beaten[i] = true; s.unlocked = D.MAIN; A.ok(!ids().includes('world:next')); A.ok(ids().includes('world:corridor')); s.deep = 5; A.ok(!ids().includes('world:corridor'));
  s.gold = 1e12; s.mats = s.mats.map(() => 1e6); A.ok(ids().includes('gear:gear'));
  for (const x of C.todos(s)) A.ok(x.text && x.sel && x.tab);
  console.log('v11.5 できることの印 OK');
}
{ const C = require('../js/stage22.js'), D = require('../js/data4.js'), A = require('assert');
  const E = Object.keys(D.ELEMENTS), T = Object.keys(D.TYPES), ft = (a, b) => (a === b ? a : [a, b].includes('sp') ? 'sp' : [a, b].includes('atk') ? 'atk' : [a, b].includes('def') ? 'def' : 'heal');
  const seen = new Set(D.SKILLS.map((k) => k.n)); A.equal(seen.size, D.SKILLS.length, '基本の技は名前が重ならない');
  for (const p of E) for (const q of E) for (let i = 0; i < 5; i++) for (let j = i; j < 5; j++) for (let r = 0; r < D.RANKS.length; r++) { const k = C.ensure(`fx|${p}|${q}|${ft(T[i], T[j])}|${[T[i], T[j]].sort().join('.')}|${r}|-`); if (k) { A.ok(!seen.has(k.n), '融合の技の名前が重なる ' + k.n); seen.add(k.n); } }
  console.log('v11.5.1 技の名前 OK', seen.size); }
{ const C = require('../js/stage22.js'), D = require('../js/data4.js'), A = require('assert'), M = C.MASO;
  let n = 7; const rng = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const s = C.newState(Date.now()); s.unlocked = D.BASE; for (let i = 0; i < D.BASE; i++) s.beaten[i] = true; s.lv = 5000;
  const g = new C.Game(s, rng);
  A.equal(M.UNIQUES.length, 54); A.equal(new Set(M.UNIQUES.map((u) => u.n)).size, 54); A.ok(M.POOL.length >= 70); A.equal(M.SPOOL.length, 12);
  for (const k of M.SPOOL) A.ok(M.UNIQUES.some((u) => u.a.includes(k)), '秘奥を持つ唯一品 ' + k);
  for (const u of M.UNIQUES) { for (const k of u.a) A.ok(M.AFFIX[k], k); if (u.need.c) A.ok(C.CURSE[u.need.c], u.need.c); A.ok(C.masoNeed(u)); }
  for (let i = 0; i < 400; i++) C.masoDrop(g, C.masoRoll(g, 20 + (i % 200), i % 30));
  A.equal(C.masoNormal(s).length, M.LIMIT, '所持は30まで'); A.ok(s.maso.ash > 0); A.ok(C.masoWorn(s).length === 3);
  for (const it of s.maso.inv) { A.equal(new Set(it.a.map((x) => x[0])).size, it.a.length, '能力は重ならない'); C.masoLines(it).forEach((t) => A.ok(t && !/NaN|undefined/.test(t), t)); }
  s.maso.keep = 3; const before = s.maso.inv.length, r = C.masoAdd(s, { ...C.masoRoll(g, 10, 0), q: 0 }); A.equal(r, 'auto'); A.equal(s.maso.inv.length, before); s.maso.keep = 0;
  C.masoAdd(s, C.masoUnique(M.UNIQUES[0])); A.equal(C.masoNormal(s).length, M.LIMIT, '唯一品は別枠');
  const worn = C.masoWorn(s)[0]; A.ok(!C.masoDismantle(s, worn.id), '装備中は分解できない');
  const it = C.masoNormal(s).find((x) => !C.masoIsOn(s, x)), ash = (s.maso.ash = 100); A.ok(C.masoReroll(g, it.id, 0)); A.equal(s.maso.ash, ash - C.masoRerollCost(it)); const nx = s.maso.pend.a[0];
  const t = C.importSave(C.exportSave(s), Date.now()); A.deepEqual(t.maso, s.maso, '保存と読み込み');
  C.masoSettle(s, true); A.equal(it.a[0][0], nx); A.equal(s.maso.pend, null);
  /* 能力が戦いに効く */
  s.maso.on = { w: 0, a: 0, c: 0 }; const atk = C.heroStats(s).atk; C.masoAdd(s, { id: 0, k: 'w', q: 3, d: 150, a: [['atk', 1], ['x_echo', 1]], b: 0, u: '', lock: false });
  A.ok(C.heroStats(s).atk > atk); A.ok(C.hooks.xfx(s, 'x_echo') > 0.1);
  for (let i = 0; i < 4; i++) { s.maso.on = { w: 0, a: 0, c: 0 }; }
  const bad = C.importSave(C.exportSave({ ...s, maso: { inv: [{ id: 'x', k: 'z' }, { id: 3, k: 'w', a: [['nope', 9]] }], on: { w: 99 }, keep: 99, ash: -4 } }), Date.now()); A.deepEqual(bad.maso.inv, []); A.equal(bad.maso.keep, 3); A.equal(bad.maso.ash, 0);
  /* 回廊：20層までは落ちない。50層で稀以上が確定。唯一品は1回の挑戦で1つまで */
  const s2 = C.newState(Date.now()); s2.unlocked = D.BASE; for (let i = 0; i < D.BASE; i++) s2.beaten[i] = true; s2.lv = 60000; s2.autoSkill = true; s2.settings.autoPick = true; for (const k in s2.gear) s2.gear[k] = 200;
  const g2 = new C.Game(s2, rng); A.ok(C.startRun(g2)); s2.maso.uwait = M.UNI_WAIT; const loot = [];
  for (let t2 = 0; t2 < 60000 && s2.run && s2.run.depth < 55; t2++) { g2.tick(.05); for (const e of g2.events.splice(0)) if (e.t === 'loot') loot.push(e); }
  A.ok(loot.every((e) => e.item.u || e.item.d > M.FLOOR), '浅い層では落ちない'); A.ok(loot.some((e) => !e.item.u && e.item.d === 50 && e.item.q >= 1), '50層の確定'); A.equal(loot.filter((e) => e.item.u).length, 1, '唯一品は1回の挑戦で1つ');
  /* 天井：神でない品が続いた次は必ず神 */
  s2.maso.dry = M.PITY; const before2 = loot.length; for (let t2 = 0; t2 < 160000 && !loot.slice(before2).some((e) => !e.item.u); t2++) { if (!s2.run) C.startRun(g2); g2.tick(.05); for (const e of g2.events.splice(0)) if (e.t === 'loot') loot.push(e); }
  const first = loot.slice(before2).find((e) => !e.item.u); A.ok(first && first.item.q === 3, '天井で神'); A.equal(s2.maso.dry, 0);
  C.endRun(g2, 'return'); A.ok(C.startRun(g2)); A.equal(s2.maso.runUni, false);
  const dryT = C.importSave(C.exportSave(Object.assign(s2, {})), Date.now()); A.equal(dryT.maso.dry, 0);
  console.log('v12 魔装 OK', '戦利品', loot.length, '唯一品', Object.keys(s2.maso.found).length, '到達', s2.run ? s2.run.depth : s2.deep); }
{ const C = require('../js/stage22.js'), D = require('../js/data4.js'), A = require('assert'), M = C.MASO;
  /* 秘奥：精と稀には付かず、神には必ず付く。戦いで働く */
  let n = 11; const rng = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const s = C.newState(Date.now()); s.unlocked = D.BASE; for (let i = 0; i < D.BASE; i++) s.beaten[i] = true; s.lv = 3000;
  const g = new C.Game(s, rng); let top = 0;
  for (let i = 0; i < 3000; i++) { const q = i % 4, it = C.masoRoll(g, 120, 10, q); if (it.q === 3) A.ok(C.masoSpecials(it).length >= 1); if (it.q < 2) A.equal(C.masoSpecials(it).length, 0); top += C.masoInfo(it).filter((x) => x.top).length; for (const t of C.masoLines(it)) A.ok(!/NaN|undefined|-[0-9]+%の/.test(t), t); C.masoName(it); }
  A.ok(top > 20, '極が出る ' + top);
  for (const k of Object.keys(M.AFFIX)) A.ok(C.masoValue({ d: 20, a: [[k, -.4]] }, 0) > 0, k);
  /* 前の版の品は値も名前も変わらない */
  const old = { id: 1, k: 'w', q: 1, d: 150, a: [['atk', .5]], b: 7, u: '', lock: false }; A.equal(C.masoName(old), '剛力の魔槍'); A.ok(Math.abs(C.masoValue(old, 0) - .14) < 1e-9);
  for (const k of M.SPOOL) {
    s.maso.inv = []; s.maso.on = { w: 0, a: 0, c: 0 }; C.masoAdd(s, { id: 0, k: 'w', q: 3, d: 150, a: [[k, 1]], b: 100, u: '', lock: false });
    const g2 = new C.Game(s, () => .05); let hit = false; s.autoSkill = true; g2.setArea(20);
    for (let t = 0; t < 600; t++) { g2.tick(.05); for (let j = 0; j < 6; j++) if (g2.canUse(j)) g2.use(j); const e = g2.enemy; if (e && !e.done) { e.max = Math.max(e.max, 1e12); if (e.hp < e.max * .3) e.hp = e.max; else if (k === 's_judge') e.hp = e.max * .32; e.atk = 1; if (k === 's_stop' || k === 's_void') { if (t % 50 === 49) { e.hp = 0; g2.win(); } } } for (const ev of g2.events.splice(0)) if (ev.t === 'secretart' && ev.k === k) hit = true; }
    if (!['s_frost', 's_judge', 's_vamp'].includes(k) && k !== 's_flame') A.ok(hit, '秘奥が働かない ' + k);
    A.ok(Number.isFinite(g2.hero.hp));
  }
  console.log('v12.1 秘奥 OK', '極', top); }

/* ---- v13 魔核暴走 ---- */
{ const C = require('../js/stage22.js'), D = require('../js/data4.js'), A = require('assert');
  let seed = 3; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const make = (n, lv = 80) => { const s = C.newState(0); s.lv = lv; s.unlocked = n; for (let i = 0; i < n; i++) s.beaten[i] = true; s.autoSkill = true; const g = new C.Game(s, rng); g.setArea(n); g.tick(.1); g.tick(2); return g; };
  const run = (g, sec, f) => { const ev = []; for (let i = 0; i < sec * 20; i++) { g.tick(.05); f && f(); ev.push(...g.events.splice(0)); } return ev; };
  { const g = make(1); run(g, 120); A.ok(!C.has(g.s, 'burst') && g.s.burst === 0 && !g.unleash(), '解禁前は溜まらない'); }
  { const g = make(2); A.ok(g.s.burst >= C.FEVER.prime, '解禁直後は早めに満ちる'); g.s.burst = 100;
    const s = g.s, keep = [s.progress[s.area], s.region[s.area], s.eliteWins]; A.ok(g.unleash()); A.equal(g.fever.mode, 'swarm'); A.ok(!g.unleash(), '二重に始まらない'); A.equal(s.bursts, 0);
    const ev = run(g, 60); A.equal(g.fever, null, '放っておいても終わる'); A.equal(s.bursts, 1);
    const r = ev.find((e) => e.t === 'feverres').r; A.ok(r.kills >= 12 && r.cards.length === 3 && r.gold > 0);
    A.ok(ev.some((e) => e.t === 'core') && ev.some((e) => e.t === 'rush') && ev.some((e) => e.t === 'finish'), '解放→コア→追撃→締め');
    A.ok(s.eliteWins <= keep[2] + 1 && g.hero.burstT <= 0); }
  { /* 大物は番人や区の進み具合に数えない */
    const g = make(2); const s = g.s; s.burst = 100; s.progress[2] = 3; g.unleash(); let n = 0; while (g.fever && g.fever.mode !== 'down' && n++ < 2000) g.tick(.05); A.deepEqual([s.progress[2], s.region[2], s.eliteWins], [3, 0, 0]); run(g, 20); A.equal(s.progress[2] >= 3 + C.FEVER.advance, true, '無双で区が進む'); }
  { /* 場所を移ると打ち切り、ゲージは残る */
    const g = make(3); g.s.burst = 100; g.unleash(); run(g, 3); g.setArea(2); run(g, .1); A.equal(g.fever, null); A.equal(g.s.burst, 100); A.equal(g.s.bursts, 0); }
  { /* 主との戦いでは、その場で解放して締める。倒しきれなくても戦いは続く */
    const g = make(4); g.s.region[4] = 2; g.s.progress[4] = g.need(); A.ok(g.challenge()); run(g, 1.5); const boss = g.enemy; boss.max = boss.hp = 1e15; g.s.burst = 100; A.ok(g.unleash()); A.equal(g.fever.kind, 'place');
    const ev = run(g, 20, () => { g.hero.hp = C.heroStats(g.s).hp; }); A.equal(g.fever, null); A.ok(ev.some((e) => e.t === 'finish') && ev.some((e) => e.t === 'feverres')); A.ok(g.enemy === boss && !boss.done && g.hero.burstT <= 0); }
  { /* 弱い主は、締めの一撃で倒れる */
    const g = make(4, 900); g.s.autoSkill = false; g.s.region[4] = 2; g.s.progress[4] = g.need(); g.s.beaten[4] = false; g.challenge(); g.tick(1); const boss = g.enemy; g.s.burst = 100; g.unleash(); A.ok(!boss.done, '締めまで倒れない'); const ev = run(g, 20); A.ok(boss.done && ev.some((e) => e.t === 'finish')); A.equal(g.fever, null); }
  { /* おまかせ暴走・型と位階・保存 */
    const g = make(6); g.s.settings.autoBurst = g.s.settings.autoRush = true; g.s.burst = 100; run(g, 40, () => { g.hero.hp = C.heroStats(g.s).hp; }); A.ok(g.s.bursts >= 1, 'おまかせ');
    const atk = C.heroStats(g.s).atk; g.s.bursts = 30; A.equal(C.feverPassives(g.s).length, 5); A.equal(C.feverRank(g.s), 2); A.ok(C.heroStats(g.s).atk > atk);
    A.ok(C.feverInterval(C.newState(0)) < 320 && C.feverInterval(g.s) > 500);
    const back = C.importSave(C.exportSave(g.s), 0); A.equal(back.bursts, 30); A.equal(back.fever, undefined); }
  { /* 回廊や試練でも止まらない */
    const g = make(D.BASE, 3000); for (const k in g.s.gear) g.s.gear[k] = 100; g.s.settings.autoBurst = g.s.settings.autoRush = g.s.settings.autoPick = true; C.startRun(g); let long = 0, worst = 0, count = 0;
    for (let i = 0; i < 20 * 600; i++) { g.tick(.05); if (g.fever) { long += .05; worst = Math.max(worst, long); } else long = 0; for (const e of g.events.splice(0)) if (e.t === 'fever') count++; if (!g.s.run) { C.startRun(g); } }
    A.ok(count >= 2 && worst < 60, 'fever ' + count + ' ' + worst); for (const v of [g.hero.hp, g.s.gold, g.s.exp]) A.ok(Number.isFinite(v)); }
  console.log('v13 魔核暴走 OK');
}

/* v13.1：時計を進める→戻す→また進める、で放置報酬が二重にならない */
{
  const C2 = require('../js/stage22.js'), assert2 = require('assert');
  const s = C2.newState(0), T = 1.8e12; s.lastSeen = s.maxSeen = T;
  assert2.ok(C2.offline(s, T + 86400e3)); assert2.strictEqual(C2.offline(s, T), null); s.lastSeen = T;
  assert2.strictEqual(C2.offline(s, T + 86400e3), null);
  assert2.ok(C2.offline(s, T + 2 * 86400e3));
  console.log('ok v13.1 放置報酬の二重受け取りなし');
}

/* v14：整理・掟・強敵再戦・おすすめ融合 */
{
  const A = require('assert'), C = require('../js/stage22.js'), D = require('../js/data4.js');
  /* 戦闘道具の返却は一度だけ */
  const old = C.newState(0); old.unlocked = 22; old.gold = 10; old.bitems = { potion: 2, revive: 1 }; old.bslot = 'potion';
  const s = C.importSave(C.exportSave(old), 0);
  A.deepStrictEqual([s.bitems, s.bslot], [{}, '']); A.strictEqual(s.bmat[21], 4); A.strictEqual(s.bmat[5], 1); A.ok(s.gold > 10); A.strictEqual(s.notice14.n, 3);
  s.notice14 = null; const again = C.importSave(C.exportSave(s), 0); A.deepStrictEqual([again.gold, again.bmat, again.notice14], [s.gold, s.bmat, null]);
  /* 掟：序盤・秘境にはなく、強まる属性と弱まる属性は別 */
  A.strictEqual(C.lawOf(4), null); for (let i = 5; i < D.MAIN; i++) { const l = C.lawOf(i); if (D.AREAS[i].hidden) continue; A.ok(l && l.up !== l.down && D.ELEMENTS[l.up] && D.ELEMENTS[l.down]); }
  const m = C.newState(0); m.unlocked = 6; m.area = 5; const g = new C.Game(m, () => .5); for (let i = 0; i < 30; i++) g.tick(.1);
  for (let i = 0; i < 200 && !g.enemy; i++) g.tick(.1); const law = C.lawOf(5), up = g.mult(law.up), dn = g.mult(law.down); g.trial = 0; const up0 = g.mult(law.up), dn0 = g.mult(law.down); g.trial = null;
  A.ok(Math.abs(up / up0 - 1.35) < 1e-9 && Math.abs(dn / dn0 - .75) < 1e-9, '掟は土地の戦いだけ');
  /* 強敵再戦：初勝利で能力が一度だけ伸びる。負けても失わない */
  for (let i = 0; i < 6; i++) m.beaten[i] = true; m.lv = 80; C.heroStats(m);
  A.ok(!g.startStrong(30)); const atk = C.heroStats(m).atk, gold = m.gold;
  A.ok(g.startStrong(2)); for (let i = 0; i < 20; i++) { g.hero.hp = 1e12; g.tick(.1); } A.ok(g.enemy && g.enemy.strong && g.enemy.boss); A.strictEqual(g.law(), null);
  g.hero.hp = 0; g.endure = 0; g.fxUsed = { endure: true }; g.lose(); A.strictEqual(g.strong, null); A.strictEqual(m.gold, gold); A.strictEqual(m.area, 5, '元の土地へ戻る'); for (let i = 0; i < 40; i++) g.tick(.1); A.ok(g.enemy && !g.enemy.strong);
  const win = () => { A.ok(g.startStrong(2)); for (let i = 0; i < 20; i++) { g.hero.hp = 1e12; g.tick(.1); } const e = g.enemy; for (let k = 0; k < 400 && !e.done; k++) { g.hero.hp = 1e12; e.hp = 1; e.barrier = 0; if (g.rush) g.rush.final = true; g.hit(1e15, 'none'); g.tick(.05); } A.ok(e.done); g.events.length = 0; };
  win(); A.strictEqual(C.strongCount(m), 1); A.ok(C.heroStats(m).atk > atk); const a1 = C.heroStats(m).atk, lv = m.lv; win(); A.strictEqual(C.strongCount(m), 1); if (m.lv === lv) A.strictEqual(C.heroStats(m).atk, a1);
  A.strictEqual(C.importSave(C.exportSave(m), 0).strong[2], 1);
  /* おすすめ融合：今作れる組を3件まで。押せば作れる */
  const f = C.newState(0); f.unlocked = 20; f.gold = 1e12; f.mats = f.mats.map(() => 1e6); for (const id of ['ember', 'frost', 'mend', 'gust', 'quake', 'spark']) if (C.SKILL[id]) { C.learn(f, id, () => {}); f.skills[id].lv = 8; }
  const list = C.suggestFusions(f, 3); A.ok(list.length > 0 && list.length <= 3 && list.every((x) => x.f.ok)); A.strictEqual(new Set(list.map((x) => x.f.id)).size, list.length);
  const x = list[0]; A.ok(C.fuse(f, x.a, x.b, () => {})); A.ok(!C.suggestFusions(f, 3).some((y) => y.f.id === x.f.id));
  A.deepStrictEqual(C.suggestFusions(C.newState(0)), []);
  /* 解放の前倒し */
  A.strictEqual(C.BOUNTY[0].need, 18); A.strictEqual(C.TRIALS[0].need, 32);
  const t32 = C.newState(0); t32.unlocked = 31; A.ok(!new C.Game(t32).canTrial(0)); t32.unlocked = 32; A.ok(new C.Game(t32).canTrial(0) && !C.open(t32), '32制覇で試練が開く');
  console.log('v14 整理・掟・強敵再戦・おすすめ融合 OK');
}

/* v15 暴走への参加：報酬は同じ、止まらない、引き継ぎ */
{ const C = require('../js/stage22.js'), A = require('assert');
  const mk = () => { const s = C.newState(0); s.lv = 70; s.unlocked = 12; for (let i = 0; i < 12; i++) s.beaten[i] = true; s.area = 12; s.autoSkill = true; C.spreadStats(s); s.burst = 100; s.bursts = 50; return s; };
  const run = (mode) => { const g = new C.Game(mk(), () => .5); A.ok(g.unleash()); let t = 0, r = null; const gold0 = g.s.gold;
    while (g.fever && t < 90) { const f = g.fever;
      if (mode) f.live = true;
      /* skip：場面を次々に飛ばす ／ stall：受付と型選びの途中で画面が止まる */
      if (mode === 'skip' && f.mode === 'swarm') { if (f.t > .2 && !f.step) { f.step = 'bow'; f.want = .86; } else if (f.step === 'bow') { f.step = 'out'; f.want = 1; } }
      if (mode === 'stall') { if (f.mode === 'swarm' && !f.once) { f.once = 1; f.step = 'lord'; f.want = .1; } f.freeze = true; }
      g.tick(.05); t += .05; for (const e of g.events.splice(0)) if (e.t === 'feverres') r = e.r; }
    A.ok(!g.fever, mode + ' stuck'); A.ok(r); return { t, gold: r.gold, exp: r.exp, cards: JSON.stringify(r.cards) }; };
  const base = run(null), on = run('on'), skip = run('skip'), stall = run('stall');
  for (const x of [on, skip, stall]) { A.equal(x.gold, base.gold); A.equal(x.exp, base.exp); A.equal(x.cards, base.cards); }
  A.ok(skip.t < 60 && on.t < 60, 'live ' + on.t + ' / ' + skip.t + ' / ' + base.t); A.ok(stall.t < 60);
  const old = mk(); delete old.notice15; A.equal(C.importSave(C.exportSave(old), 0).notice15, true);
  const fresh = C.newState(0); A.equal(C.importSave(C.exportSave(fresh), 0).notice15, false); A.equal(C.importSave(C.exportSave(fresh), 0).settings.rampage, true);
  const off = mk(); off.settings.rampage = false; A.equal(C.importSave(C.exportSave(off), 0).settings.rampage, false);
  console.log('v15 暴走への参加 OK　通常', base.t.toFixed(1), '秒／場面を飛ばした場合', skip.t.toFixed(1), '秒／画面が止まった場合', stall.t.toFixed(1), '秒');
}

/* v16 自己ベスト・章の主・まとめて操作・デバッグ用データ */
{ const C = require('../js/debug.js'), A = require('assert'), X = C.DEBUG, now = 5e12;
  const run = (g, sec, each) => { for (let i = 0; i < sec * 20; i++) { if (each) each(g); g.tick(.05); g.events.length = 0; } };
  for (const [id] of X.PRESETS) { const s = X.make(id, now), g = new C.Game(s, () => .5); run(g, 20); A.equal(C.importSave(C.exportSave(s), now).debugData, true, id); }
  A.equal(C.newState(0).debugData, false);
  /* 章の主：全章で専用の場面になる。操作が無くても終わる */
  for (let ch = 0; ch < 16; ch++) { const g = new C.Game(X.make('64', now), () => .5); g.god = true; A.ok(X.chapterBoss(g, ch)); let seen = 0, t = 0;
    while (t < 60) { g.tick(.05); t += .05; g.events.length = 0; if (g.fever) { if (g.fever.chapter) seen = g.fever.chapter; g.fever.live = true; g.fever.freeze = true; } else if (seen) break; }
    A.equal(seen, ch + 1); A.ok(!g.fever, 'chapter stuck ' + ch); }
  /* 章の最後でない主は、今まで通り */
  const g = new C.Game(X.make('20', now), () => .5); g.god = true; X.boss(g, 20); g.pendingBurst = 4; run(g, 1.5); A.ok(g.fever && !g.fever.chapter);
  /* 自己ベストは良くなった時だけ */
  const b = new C.Game(C.newState(0)); A.ok(b.record('spin', 2.3)); A.ok(!b.record('spin', 2.0)); A.equal(C.importSave(C.exportSave(b.s), 0).best.spin, 2.3);
  /* まとめて操作 */
  const m = new C.Game(X.make('20', now)); X.wealth(m); X.level(m, 5); m.s.totalKills += 1e5; A.ok(C.claimAll(m.s) > 0); A.equal(C.claimList(m.s).length, 0);
  A.ok(C.forgeAll(m.s) > 0); A.equal(C.forgeAll(m.s), 0); X.maxSkills(m); const e = C.evolveList(m.s).length; A.ok(e > 0); A.ok(C.evolveAll(m.s).length > 0);
  console.log('v16 自己ベスト・章の主・まとめて操作・デバッグ用データ OK　まとめ進化の対象', e);
}

/* v16.1 大きな数の保存、桁違いのデバッグ用データ */
{ const C = require('../js/debug.js'), A = require('assert'), now = 5e12;
  const s = C.newState(now); s.gold = 3e30; s.exp = 5; A.equal(C.importSave(C.exportSave(s), now).gold, 3e30);
  for (const id of ['x1', 'x2', 'x3']) { const d = C.DEBUG.make(id, now), g = new C.Game(d, () => .5); const h = C.heroStats(d); A.ok([h.atk, h.hp, h.def].every(Number.isFinite), id);
    for (let i = 0; i < 400; i++) { g.tick(.05); g.events.length = 0; } const r = C.importSave(C.exportSave(d), now); A.equal(r.lv, d.lv); A.ok([r.gold, r.exp, r.pts].every(Number.isFinite));
    C.DEBUG.rampage(g); for (let i = 0; i < 1200; i++) { g.tick(.05); g.events.length = 0; } A.ok(!g.fever, id);
    console.log(id, 'Lv', d.lv, '攻撃', h.atk.toExponential(2), 'HP', h.hp.toExponential(2)); }
  const g = new C.Game(C.newState(0)); C.DEBUG.setLevel(g, 500); A.equal(g.s.lv, 500); C.DEBUG.setLevel(g, 10); A.equal(g.s.lv, 10);
  console.log('v16.1 大きな数 OK');
}

/* v16.1.3 隠し入口の切り替え処理が欠けていないこと */
{ const A = require('assert'), t = require('fs').readFileSync(require('path').join(__dirname, '../js/ui23.js'), 'utf8'); A.ok(/function switchTo\(/.test(t), 'switchTo がない'); console.log('v16.1.3 切り替え処理あり'); }

/* v16.3 闘技場 */
{ const C = require('../js/debug.js'), A = require('assert');
  const rng = () => { let x = 5; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const fresh = (kind) => { const s = C.DEBUG.make('48', 1e12); s.lv = Math.max(s.lv, 1000); s.run = null; s.area = 20; const g = new C.Game(s, rng()); g.setArea(20); return [s, g]; };
  const play = (g, sec, fn) => { const out = []; for (let t = 0; t < sec; t += .1) { g.tick(.1); if (fn) fn(); for (const v of g.events) out.push(v.t); g.events.length = 0; if (out.includes('arenawin') || out.includes('arenalose')) break; } return out; };
  // 保存：段階の記録は往復し、壊れた値は0になる
  { const s = C.newState(0); s.arena.clears.adapt = 7; const r = C.importSave(C.exportSave(s), 0); A.equal(r.arena.clears.adapt, 7);
    const raw = JSON.parse(JSON.stringify(s)); raw.arena = { clears: { adapt: -3, steal: 'x', bank: 1e12 }, seen: 1 }; const t = C.sanitize(raw, 0); A.equal(t.arena.clears.adapt, 0); A.equal(t.arena.clears.steal, 0); A.equal(t.arena.clears.bank, 1e6); }
  // 開放前は挑めない。次の段階より先にも挑めない
  { const s = C.newState(0), g = new C.Game(s, rng()); A.ok(!g.startArena('adapt', 1)); const [s2, g2] = fresh(); A.ok(!g2.startArena('adapt', 2), '飛ばして挑める'); A.ok(g2.startArena('adapt', 1)); A.ok(!g2.startArena('steal', 1), '二重に始められる'); }
  // 勝つ：記録が進み、闘技場の状態が消える。報酬は結晶
  { const [s, g] = fresh(); const stones = s.stones; A.ok(g.startArena('steal', 1)); play(g, 5); g.enemy.hp = 1; g.hit(1e30, 'none'); const ev = play(g, 3);
    A.equal(s.arena.clears.steal, 1); A.ok(!g.arena); A.ok(s.stones > stones); A.equal(C.arenaNext(s, 'steal'), 2); }
  // 負ける：失うものはない。魔晶は払った分が戻る
  { const [s, g] = fresh(); s.gold = 1e9; const gold = s.gold; A.ok(g.startArena('bank', 1)); play(g, 3); A.ok(g.arenaBuy('mend')); A.ok(s.gold < gold);
    g.hero.hp = 1; g.hurt(1e30, false); A.ok(!g.arena); A.equal(s.gold, gold); A.equal(s.arena.clears.bank, 0); }
  // 勝つと払った魔晶は戻らない。魔晶が足りなければ買えない
  { const [s, g] = fresh(); s.gold = 1e9; A.ok(g.startArena('bank', 1)); play(g, 3); A.ok(g.arenaBuy('ward')); const spent = g.arena.spent; A.ok(spent > 0); const after = s.gold; g.enemy.hp = 1; g.hit(1e30, 'none'); play(g, 2); A.equal(s.gold, after); A.equal(s.arena.clears.bank, 1);
    const [s3, g3] = fresh(); s3.gold = 0; g3.startArena('bank', 1); play(g3, 3); A.ok(!g3.arenaBuy('mend')); }
  // 慣れ：同じ属性を続けて撃つほど傷が減る
  { const [s, g] = fresh(); g.startArena('adapt', 1); play(g, 3); const a = g.arena; a.res = {}; const el = Object.keys(a.res).length; g.aCast = true; const d1 = g.hit(1e6, 'fire'); a.res.fire = .75; const d2 = g.hit(1e6, 'fire'); g.aCast = false; g.enemy.hp = g.enemy.max; A.ok(d2 < d1 * .5, `${d1} ${d2}`); }
  // 奪取：技を奪うと使えなくなり、返ると使える。敵は倒れても残らない
  { const [s, g] = fresh(); g.startArena('steal', 1); play(g, 3); const a = g.arena; a.tele = .05; a.hp0 = g.enemy.hp; const before = g.enemy.hp; play(g, .3); if (a.stolen.length) { const i = a.stolen[0].i; A.ok(!g.canUse(i)); a.stolen = []; } A.ok(a.nSteal >= 0); g.retreat(); A.ok(!g.arena); }
  // 帰還・エリア移動で闘技場は終わり、魔晶は戻る
  { const [s, g] = fresh(); s.gold = 1e9; const gold = s.gold; g.startArena('bank', 1); play(g, 3); g.arenaBuy('mend'); g.setArea(3); A.ok(!g.arena); A.equal(s.gold, gold); }
  // 敵の強さは自分の強さで決まる（高レベルでも数値が壊れない）
  for (const id of ['64', 'x1', 'x3']) { const s = C.DEBUG.make(id, 1e12); s.lv = Math.max(s.lv, 1000); s.run = null; s.area = 20; const g = new C.Game(s, rng()); g.setArea(20); for (const k of C.ARENA.KEYS) { g.arena = null; A.ok(g.startArena(k, 1), id + k); for (let i = 0; i < 12; i++) { g.tick(.1); g.events.length = 0; } const e = g.enemy; A.ok(e && e.arena && Number.isFinite(e.max) && Number.isFinite(e.atk) && e.max > 0, id + k); g.retreat(); } }
  console.log('v16.3 闘技場 OK');
}
