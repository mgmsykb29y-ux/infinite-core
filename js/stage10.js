/* 物語の進み・記憶の欠片・裏ボス・変異個体。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage9.js') : root.CORE, D = node ? require('./data4.js') : root.DATA, T = node ? require('./story.js') : root.STORY;
const { SKILL, Game, hooks, addSkill } = C, P = Game.prototype;
const o = {}; for (const k of ['spawn', 'win', 'lose', 'tick', 'key', 'setArea', 'retreat', 'challenge', 'startTrial', 'startBounty']) o[k] = P[k];
const MUTANT_AREA = 18, NMID = 'nameless';

/* ---------- 名前 ---------- */
const cleanName = (v) => String(v == null ? '' : v).replace(/[<>&"'`\\{}\u0000-\u001f]/g, '').trim().slice(0, 8);
const randomName = (rng = Math.random) => T.NAMES[Math.floor(rng() * T.NAMES.length) % T.NAMES.length];
function setName(s, v, rng) { s.name = cleanName(v) || randomName(rng); return s.name; }
const named = (s, text) => text.replace(/\{n\}/g, s.name || 'あなた');

/* ---------- 場面 ---------- */
const SCENE = Object.fromEntries(T.SCENES.map((x) => [x.id, x]));
const ENDING = Object.fromEntries(T.ENDINGS.map((x) => [x.id, x]));
function unlocked(s, sc) {
  if (sc.id === 'nm') return !!s.tale.nameless;
  if (sc.need < 0) return true;
  if (!s.beaten[sc.need]) return false;
  return sc.need <= 47 || !!s.tale.ending; /* その先の話は、結末を選んでから */
}
const scenes = (s) => T.SCENES.filter((x) => unlocked(s, x));
const unread = (s) => scenes(s).filter((x) => !s.tale.read[x.id]);
/* 条件の合う行だけを返す */
function match(s, c) {
  if (!c) return true; if (Array.isArray(c)) return c.some((x) => match(s, x));
  const [a, b] = c.split(':'); return a === 'end' ? s.tale.ending === b : s.tale.choices[a] === +b;
}
const lines = (s, list) => list.filter((l) => match(s, l[2])).map((l) => [l[0], named(s, l[1])]);
/* 選択は最初の1回だけ記録する（読み返しでは変わらない） */
function choose(s, id, i) { const sc = SCENE[id]; if (!sc || !sc.choice || !sc.choice.a[i]) return false; if (s.tale.choices[id] === undefined) s.tale.choices[id] = i; return true; }
function markRead(s, id) { if (SCENE[id]) s.tale.read[id] = 1; }
const canEnd = (s) => !!(s.beaten[47] && s.tale.read.c12);
/* 結末は何度でも選び直せる。最後に選んだものが「今の結末」 */
function end(s, id) { if (!canEnd(s) || !ENDING[id]) return false; s.tale.ending = id; s.tale.endings[id] = 1; return true; }

/* ---------- 記憶の欠片 ---------- */
const fragCount = (s) => T.FRAGS.filter((_, i) => s.beaten[i * 2 + 1]).length;
const frags = (s) => T.FRAGS.map((f, i) => ({ i, area: i * 2 + 1, own: !!s.beaten[i * 2 + 1], n: f[0], d: named(s, f[1]) }));

/* ---------- 裏ボス：すべての欠片を思い出し、結末を見たあとに ---------- */
addSkill('nm_call', '呼び戻す名', 'light', 9, 'heal', 24, { heal: .6, shield: .6, atkUp: [1.2, 12], cut: 6 }, '【隠し】名を呼ばれるたび、あなたはあなたに戻る', '最後の隠しボス');
SKILL.nm_call.hidden = true;
const canNameless = (s) => !!s.tale.ending && fragCount(s) >= T.FRAGS.length;
const clearFight = (g) => { g.nameless = false; };
for (const k of ['setArea', 'retreat', 'challenge', 'startTrial', 'startBounty']) P[k] = function (...a) { const r = o[k].apply(this, a); if (r !== false) clearFight(this); return r; };
P.startNameless = function () {
  if (!canNameless(this.s)) return false;
  this.trial = null; this.bountyAt = null; this.bossMode = true; this.enemy = null; this.wait = .8; this.reset(); this.cds = {}; this.resetRush(); this.nameless = true; return true;
};
function namelessDef() {
  const base = D.AREAS[D.BASE - 1].boss, art = base.art.slice(); art[2] = '#e8ecff';
  return { ...base, id: NMID, n: '名を失くしたあなた', el: 'none', art, skill: 'nm_call', trait: null, hint: '大技のたびに、スキルが一つ「忘れられる」。盾と見切りで耐え、残った技で攻めよう' };
}
P.spawn = function () {
  const s = this.s;
  if (this.nameless) {
    const ref = D.BASE - 1, lv = Math.max(D.AREAS[ref].lv + 40, Math.min(s.lv, D.AREAS[ref].lv + 200)), def = namelessDef(), st = C.enemyStats(def, lv, 'boss', ref);
    const hp = Math.round(st.hp * 9), atk = Math.round(st.atk * 3.4);
    this.enemy = { def, lv, ai: ref, elite: false, boss: true, nameless: true, tint: 0, name: def.n, max: hp, hp, atk, dfn: st.def, exp: st.exp * 3, gold: st.gold * 5,
      timer: 1.8, st: {}, charge: 0, chargeT: 2.8, chargeCd: 8, barrier: 0, barrierCd: 6, enraged: false, age: 0, life: 0, forget: 14 };
    this.emit({ t: 'spawn' }); return;
  }
  o.spawn.call(this);
  const e = this.enemy;
  if (e && !e.boss && !e.elite && !e.bounty && !this.trial && !e.def.rare && s.area < D.MAIN && s.unlocked > MUTANT_AREA && s.beaten[s.area] && this.rng() < .015) {
    e.mutant = true; e.name = '変異・' + e.def.n; e.max = e.hp = Math.round(e.max * 4); e.atk = Math.round(e.atk * 1.2); e.exp *= 5; e.gold *= 5; e.tint = 150;
    this.emit({ t: 'mutant' });
  }
};
P.key = function (e) { return e.nameless ? NMID : o.key.call(this, e); };
P.win = function () {
  const e = this.enemy, s = this.s;
  if (!e || e.done || !e.nameless) { const r = o.win.call(this); if (e && e.done && e.mutant) { s.mutcore++; s.mutants++; this.emit({ t: 'mutcore' }); } return r; }
  if (this.rush && !this.rush.final) { e.hp = 1; return; }
  const say = (x) => this.emit(x), first = !s.tale.nameless;
  e.done = true; e.hp = 0; s.tale.nameless = 1; s.gold += e.gold; s.shards += first ? 20 : 3; s.bossWins++; s.totalKills++; delete s.analysis[NMID];
  this.emit({ t: 'win', exp: e.exp, gold: e.gold, mats: 0, area: e.ai, boss: true }); this.emit({ t: 'nameless', first });
  this.nameless = false; this.bossMode = false; this.wait = 2.4; this.resetRush();
  C.learn(s, 'nm_call', say); C.gainExp(s, e.exp, say); if (s.autoStat) C.spreadStats(s);
};
P.lose = function () { const r = o.lose.call(this); if (!this.enemy) this.nameless = false; return r; };
P.tick = function (dt) {
  const e = this.enemy;
  /* 忘却：一定時間ごとに、装備中のスキルを一つ思い出せなくする */
  if (e && e.nameless && !e.done && e.age > 1.8 && (e.forget -= dt) <= 0) {
    e.forget = e.hp < e.max * .4 ? 9 : 13;
    const ids = this.s.slots.filter(Boolean); if (ids.length) { const id = ids[Math.floor(this.rng() * ids.length)]; this.cds[id] = Math.max(this.cds[id] || 0, 12); this.emit({ t: 'forget', id }); }
  }
  return o.tick.call(this, dt);
};

/* ---------- 変異核の交換 ---------- */
const TRADES = [
  { id: 'items', n: '道具の包み', d: '経験の書と魔晶袋を1つずつ', cost: 2, can: () => true, get: (s) => { s.items.exp = Math.min(999, (s.items.exp || 0) + 1); s.items.gold = Math.min(999, (s.items.gold || 0) + 1); } },
  { id: 'shards', n: '遺片の束', d: '遺装を鍛える遺片+5', cost: 3, can: (s) => C.has(s, 'regalia'), get: (s) => { s.shards += 5; } },
  { id: 'mark', n: '刻印の欠片', d: '刻印を1つ入手（または強化）', cost: 5, can: (s) => C.has(s, 'mark') && C.MARKS.some((m) => (s.marks.have[m.id] || 0) < C.MARKMAX), get: (s, ev) => C.giveMark(s, ev) },
];
function trade(s, id, ev) { const t = TRADES.find((x) => x.id === id); if (!t || s.mutcore < t.cost || !t.can(s)) return false; s.mutcore -= t.cost; t.get(s, ev); return true; }

const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), name: '', tale: { read: {}, choices: {}, ending: '', endings: {}, nameless: 0 }, mutcore: 0, mutants: 0 });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const int = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(Math.min(v, 1e9)) : 0), r = raw.tale || {};
  s.name = cleanName(raw.name); s.mutcore = int(raw.mutcore); s.mutants = int(raw.mutants);
  s.tale = { read: {}, choices: {}, ending: ENDING[r.ending] ? r.ending : '', endings: {}, nameless: r.nameless ? 1 : 0 };
  for (const x of T.SCENES) {
    if (r.read && r.read[x.id]) s.tale.read[x.id] = 1;
    const c = r.choices && r.choices[x.id]; if (x.choice && Number.isInteger(c) && x.choice.a[c]) s.tale.choices[x.id] = c;
  }
  for (const id in ENDING) if (r.endings && r.endings[id]) s.tale.endings[id] = 1;
  s.settings.bgm = !(raw.settings && raw.settings.bgm === false);
};

Object.assign(C, { STORY: T, SCENE, ENDING, cleanName, randomName, setName, named, scenes, unread, storyLines: lines, choose, markRead, canEnd, end, frags, fragCount, canNameless, TRADES, trade, MUTANT_AREA });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
