const C = require('../js/stage2.js'), D = require('../js/data3.js'), A = require('assert');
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
A.equal(D.AREAS.length, 48); A.equal(new Set(ids.map((e) => e.id)).size, ids.length); A.equal(new Set(ids.map((e) => e.art.join())).size, ids.length);
ids.forEach((e) => A.ok(C.SKILL[e.skill], e.skill)); A.equal(new Set(D.SKILLS.map((k) => k.id)).size, D.SKILLS.length);
const reachable = new Set([...ids.map((e) => e.skill), 'ember', 'mend', 'coreburst', 'instinct', 'aw1', 'aw2', 'aw3', 'aw4', 'aw5', 'aw6']);
console.log('入手経路のないスキル:', D.SKILLS.filter((k) => !reachable.has(k.id)).map((k) => k.n).join('、') || 'なし');
console.log('OK 敵', ids.length, 'スキル', D.SKILLS.length);

/* 第2段階：融合の階級ルール、進化、覚醒、装備製作の保存 */
const g = C.newState(0); g.gold = 1e15; g.mats = g.mats.map(() => 1e6); g.lv = 300; g.unlocked = 20; for (let i = 0; i < 20; i++) g.beaten[i] = true;
const ids2 = D.SKILLS.map((k) => k.id); for (const id of ids2) C.learn(g, id); for (const id in g.skills) { g.skills[id].lv = 30; g.skills[id].pro = 500; }
let pairs = 0;
for (let i = 0; i < ids2.length; i += 1) for (let j = i + 1; j < ids2.length; j += 3) { const f = C.fusion(g, ids2[i], ids2[j]), a = C.SKILL[ids2[i]].rank, b = C.SKILL[ids2[j]].rank; pairs++;
  A.ok(f.out && f.out.n, f.id); A.ok(f.rank >= Math.max(a, b) && f.rank <= Math.max(a, b) + (a === b ? 1 : 0), 'rank ' + f.id); if (a === 0 && b === 0) A.ok(f.rank <= 1); }
const f1 = C.fuse(g, 'ember', 'rush'); A.ok(f1); A.equal(C.SKILL[f1].rank, 1); A.equal(C.fuse(g, 'ember', 'rush'), null); A.ok(g.skills.ember);
const sec = C.fuse(g, 'ember', 'mend'); A.ok(sec.startsWith('fh|'));
const ev1 = C.evolve(g, 'fang'); A.equal(ev1, 'fang+'); A.ok(!g.skills.fang); C.learn(g, 'fang'); A.ok(!g.skills.fang, '進化元は復活しない');
g.skills['fang+'].lv = 40; g.skills['fang+'].pro = 999; A.equal(C.evolve(g, 'fang+'), 'fang++'); A.equal(C.evolveNeed(g, 'fang++'), null);
A.ok(C.awaken(g, 'power')); A.ok(g.skills.aw1); A.ok(C.craft(g, 'wolfring')); g.burst = 55; g.elem.fire = 100;
const back = C.importSave(C.exportSave(g), 10);
for (const id of [f1, sec, 'fang++', 'aw1']) A.ok(back.skills[id] && C.SKILL[id], id);
A.equal(back.awaken.n, 1); A.deepEqual(back.worn, ['wolfring']); A.equal(back.burst, 55); A.equal(back.evolved.fang, 'fang+');
/* 別の起動でも融合スキルを復元できる */
require('child_process').execFileSync(process.execPath, ['-e', `const C=require(${JSON.stringify(require.resolve('../js/stage2.js'))});const s=C.importSave(${JSON.stringify(C.exportSave(g))},0);if(!s.skills[${JSON.stringify(f1)}]||!s.skills['fang++']||!s.skills[${JSON.stringify(sec)}])process.exit(1)`]);
/* 16エリア版のセーブ（無限回廊にいた）は、続きの新しい土地へ */
const v16 = C.newState(0); const raw = JSON.parse(JSON.stringify(v16)); for (const k of ['burst', 'path', 'relics', 'worn', 'awaken', 'elem', 'evolved']) delete raw[k]; for (const k of ['mats', 'progress', 'region', 'beaten']) raw[k] = raw[k].slice(0, 16); raw.beaten.fill(true); raw.unlocked = 16; raw.area = 16; raw.endless = 3;
const u = C.sanitize(raw, 0); A.equal(D.AREAS[u.area].id, 'rift'); A.equal(u.beaten.length, 48); A.equal(u.awaken.n, 0);
console.log('第2段階OK 融合組', pairs);
