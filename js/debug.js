/* デバッグ用の道具。画面に依存しない。保存枠が「デバッグ用」の時だけ、操作盤から呼ぶ */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage22.js') : root.CORE;
const D = node ? require('./data4.js') : root.DATA;
const DATA = node ? require('./debugdata.js') : root.DEBUGDATA;
const hooks = C.hooks, P = C.Game.prototype;

const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), debugData: false });
hooks.sanitize = (raw, s) => { prevClean(raw, s); s.debugData = raw.debugData === true; };

/* ---------- 一時的な切り替え（保存しない） ---------- */
const hurt = P.hurt; P.hurt = function () { if (this.god) return; return hurt.apply(this, arguments); };
const lose = P.lose; P.lose = function () { if (this.god) { this.hero.hp = C.heroStats(this.s).hp; return; } return lose.apply(this, arguments); };
const atk = P.effAtk; P.effAtk = function () { return atk.apply(this, arguments) * (this.one ? 1e7 : 1); };
const tick = P.tick;
P.tick = function (dt) {
  if (this.god && this.hero.hp > 0) this.hero.hp = C.heroStats(this.s).hp;
  /* 敵が現れたら暴走を始める（章の主の確認用） */
  if (this.pendingBurst > 0) { this.pendingBurst -= dt; this.s.burst = 100; if (this.enemy && this.canBurst()) { this.pendingBurst = 0; this.unleash(); } }
  return tick.call(this, dt);
};

const areas = D.MAIN;
function clearTo(s, n) {
  n = Math.max(0, Math.min(areas, n));
  for (let i = 0; i < areas; i++) { s.beaten[i] = i < n; if (i < n) { s.region[i] = 2; s.progress[i] = 0; } else if (i > n) { s.region[i] = 0; s.progress[i] = 0; } }
  s.unlocked = n; if (n < areas) { s.region[n] = 0; s.progress[n] = 0; }
}
function level(g, add) {
  const s = g.s, target = s.lv + add;
  for (let i = 0; i < add + 5 && s.lv < target; i++) C.gainExp(s, Math.max(1, C.expNeed(s.lv) - s.exp), () => {});
  if (s.autoStat) C.spreadStats(s); g.reset();
}
function wealth(g) {
  const s = g.s;
  s.gold += 1e12; s.pts += 1000; s.stones = (s.stones || 0) + 9999; s.proof = (s.proof || 0) + 9999;
  s.mats = s.mats.map((v) => (v || 0) + 9999);
  s.bmat = s.bmat || {}; C.CREST.forEach((c, i) => { s.bmat[i] = 999; });
  for (const x of C.ITEMS) s.items[x.id] = 99;
  if (s.maso) s.maso.ash += 100000;
  if (s.autoStat) C.spreadStats(s);
}
function allSkills(g) { for (const k of D.SKILLS) if (!g.s.skills[C.hooks.alias(g.s, k.id)] && !(g.s.evolved || {})[k.id]) C.learn(g.s, k.id); }
function maxSkills(g) { const s = g.s, cap = C.skillCap(s); for (const id in s.skills) { s.skills[id].lv = Math.max(s.skills[id].lv, cap); s.skills[id].pro += 3000; } }
function maxGear(g) { const s = g.s, cap = C.gearCap(s); for (const k in C.GEAR) s.gear[k] = cap; g.reset(); }
function loot(g, n, depth) {
  const s = g.s, d = depth || Math.max(60, s.deep || 0), keep = s.maso.keep; s.maso.keep = 0;
  for (let i = 0; i < n; i++) C.masoAdd(s, C.masoRoll(g, d, 20, i % 4));
  s.maso.keep = keep;
}
function uniques(g) { const s = g.s; for (const u of C.MASO.UNIQUES) if (!s.maso.found[u.id]) C.masoAdd(s, C.masoUnique(u)); }
function kens(g) { for (const id in C.KENID) C.grant(g.s, id); C.autoKen(g.s); }
function everything(g) {
  clearTo(g.s, areas); level(g, Math.max(0, 3000 - g.s.lv)); allSkills(g); maxSkills(g); maxGear(g); wealth(g); kens(g);
  if (g.s.maso) { uniques(g); loot(g, 30, 200); }
  arena(g, 12); g.s.bursts = Math.max(g.s.bursts, 250); g.s.deep = Math.max(g.s.deep || 0, 120); g.reset();
}

/* 通常の遊びでは届かない強さ。表示や大きな数の確認にも使う */
const TIERS = { x1: { lv: 1e5, gear: 3000, skill: 1000, wealth: 1e20, n: 1e6 }, x2: { lv: 1e7, gear: 20000, skill: 10000, wealth: 1e32, n: 1e9 }, x3: { lv: 1e8, gear: 99999, skill: 100000, wealth: 1e44, n: 1e12 } };
function setLevel(g, lv) { const s = g.s; lv = Math.max(1, Math.min(1e8, Math.floor(lv))); if (lv > s.lv) s.pts += (lv - s.lv) * 3; else { s.pts = lv * 3; s.stat = { str: 0, vit: 0, grd: 0 }; } s.lv = lv; s.exp = 0; if (s.autoStat) C.spreadStats(s); g.reset(); }
function ascend(g, id) {
  const t = TIERS[id], s = g.s; everything(g); setLevel(g, t.lv);
  for (const k in C.GEAR) s.gear[k] = t.gear;
  for (const k in s.skills) { s.skills[k].lv = t.skill; s.skills[k].pro = t.n; }
  s.gold = t.wealth; s.stones = t.n; s.proof = t.n; s.mats = s.mats.map(() => t.n); for (const k in s.bmat) s.bmat[k] = t.n > 9999 ? 9999 : t.n; if (s.maso) s.maso.ash = Math.min(1e9, t.n);
  g.reset();
}

const PRESETS = [
  ['new', '最初から', '新しい主人公。案内もそのまま出る'],
  ['2', '序盤：暴走を覚えた頃', '2エリア制覇'],
  ['8', '序盤：進化を覚える頃', '8エリア制覇'],
  ['20', '中盤', '20エリア制覇。融合・覚醒・賞金首'],
  ['34', '中盤の終わり', '34エリア制覇。試練'],
  ['48', '終盤：回廊が開いた頃', '48エリア制覇'],
  ['64', '本編を制覇', '64エリア制覇'],
  ['end', 'やりこみ', '回廊の深層まで進んだ後'],
  ['max', '全部盛り', 'Lv3000・全スキル・大量の所持品・唯一品'],
  ['x1', '超越', 'Lv10万・鍛錬+3000・魔晶1垓'],
  ['x2', '神域', 'Lv1000万・鍛錬+2万・技Lv1万'],
  ['x3', '極限', 'Lv1億（上限）・すべて桁違い'],
];
function make(id, now, rng = Math.random) {
  if (!PRESETS.some((p) => p[0] === id)) return null;
  let s;
  if (id === 'new') s = C.newState(now);
  else {
    s = C.importSave(DATA[id === 'max' || TIERS[id] ? 'end' : id], now);
    s.lastSeen = s.maxSeen = now; s.tutOff = true; s.name = '検証'; s.offered = s.offered || {};
    s.seenStory = [...D.AREAS.map((a) => a.id), 'endless']; for (const q of C.unread(s)) s.tale.read[q.id] = 1;
    s.settings.autoBurst = s.settings.autoEat = false; s.notice14 = null; s.notice15 = false;
    if (id === 'max') everything(new C.Game(s, rng)); else if (TIERS[id]) ascend(new C.Game(s, rng), id);
    for (const q of C.unread(s)) s.tale.read[q.id] = 1;
  }
  s.debugData = true; return s;
}

/* 場所の移動と戦いの呼び出し */
function move(g, i) { const s = g.s; if (s.run) s.run = null; if (i > s.unlocked) clearTo(s, i); g.fever = null; g.resetRush(); g.trial = null; return g.setArea(i); }
function boss(g, i = g.s.area) {
  if (i >= areas || !move(g, i)) return false;
  const s = g.s; s.region[i] = C.REGIONS - 1; s.progress[i] = D.AREAS[i].need[C.REGIONS - 1]; return g.challenge();
}
function guard(g) { const s = g.s, i = s.area; if (i >= areas) return false; s.beaten[i] = false; s.region[i] = 0; s.progress[i] = D.AREAS[i].need[0]; g.bossMode = false; g.enemy = null; g.wait = .2; return true; }
function chapterBoss(g, ch) {
  const i = D.AREAS.findIndex((a, k) => k < areas && a.ch === ch && C.lastOfChapter(k)); if (i < 0) return false;
  if (!boss(g, i)) return false; g.s.bursts = Math.max(1, g.s.bursts); g.pendingBurst = 4; return true;
}
function rampage(g) { const s = g.s; if (s.unlocked < 2) clearTo(s, 2); s.burst = 100; return g.unleash(); }
function defeat(g) { const e = g.enemy; if (!e || e.done) return false; e.hp = 0; g.win(); return true; }
function die(g) { if (!g.enemy) return false; g.god = false; g.hero.hp = 0; g.lose(); return true; }
function away(s, hours, now) { s.lastSeen = s.maxSeen = now - hours * 3600e3; }
function corridor(g, depth) {
  const s = g.s; if (s.unlocked < D.BASE) clearTo(s, D.BASE); g.fever = null; s.run = null; s.deep = Math.max(s.deep || 0, depth);
  if (!C.startRun(g)) return false; s.run.depth = depth; s.run.start = depth; s.endless = depth; s.endlessKills = 0; g.enemy = null; g.wait = .3; return true;
}

function arena(g, n) { for (const k in g.s.arena.clears) g.s.arena.clears[k] = Math.max(0, Math.min(1e6, Math.floor(n))); g.s.arena.seen = true; }
const DEBUG = { PRESETS, make, clearTo, level, setLevel, ascend, arena, wealth, allSkills, maxSkills, maxGear, loot, uniques, kens, everything, move, boss, guard, chapterBoss, rampage, defeat, die, away, corridor };
C.DEBUG = DEBUG;
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
