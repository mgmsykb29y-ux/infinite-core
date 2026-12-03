const C = require('../js/core.js'), D = require('../js/data2.js'), A = require('assert');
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
A.equal(D.AREAS.length, 16); A.equal(new Set(ids.map((e) => e.id)).size, ids.length); A.equal(new Set(ids.map((e) => e.art.join())).size, ids.length);
ids.forEach((e) => A.ok(C.SKILL[e.skill], e.skill)); A.equal(new Set(D.SKILLS.map((k) => k.id)).size, D.SKILLS.length);
const reachable = new Set([...ids.map((e) => e.skill), 'ember', 'mend', 'coreburst', 'instinct']);
console.log('入手経路のないスキル:', D.SKILLS.filter((k) => !reachable.has(k.id)).map((k) => k.n).join('、') || 'なし');
console.log('OK 敵', ids.length, 'スキル', D.SKILLS.length);
