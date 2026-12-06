/* v14：要素の整理（戦闘道具の廃止）、土地の掟、主の強敵再戦、おすすめ融合。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage18.js') : root.CORE;
const D = node ? require('./data4.js') : root.DATA;
const { hooks } = C, P = C.Game.prototype, o = {};
for (const k of ['spawn', 'win', 'lose', 'setArea', 'retreat', 'challenge', 'startTrial', 'startBounty', 'mult']) o[k] = P[k];

/* ---------- 戦闘道具の廃止：作った分は素材と魔晶で返す ---------- */
const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), strong: {}, notice14: null });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  let n = 0, gold = 0;
  for (const [id, have] of Object.entries(s.bitems || {})) {
    const b = C.BITEM[id]; if (!b || !(have > 0)) continue;
    for (const [i, v] of Object.entries(b.need)) s.bmat[i] = Math.min(9999, (s.bmat[i] || 0) + v * have);
    const g = C.biGold(b) * have; s.gold += g; gold += g; n += have;
  }
  s.bitems = {}; s.bslot = ''; s.settings.autoItem = false;
  s.strong = {}; for (const [i, v] of Object.entries(raw.strong || {})) if (v && D.AREAS[i] && s.beaten[i]) s.strong[i] = 1;
  const old = raw.notice14; s.notice14 = n ? { n, gold } : old && typeof old === 'object' && Number.isFinite(old.n) ? { n: old.n, gold: Number(old.gold) || 0 } : null;
};
C.makeItem = () => false;
C.canMake = () => false;
P.canBattleItem = () => false;
P.useBattleItem = () => false;

/* ---------- 土地の掟：土地ごとに、強まる属性と弱まる属性がある ---------- */
const LAWEL = ['fire', 'water', 'wind', 'earth', 'thunder', 'ice', 'light'];
const LAW = { from: 5, up: 1.35, down: .75 };
function lawOf(i) {
  const a = D.AREAS[i]; if (!a || a.hidden || i < LAW.from || i >= D.MAIN) return null;
  const k = (i * 3) % LAWEL.length;
  return { up: LAWEL[k], down: LAWEL[(k + 3) % LAWEL.length] };
}
const lawMul = (law, el) => (!law ? 1 : el === law.up ? LAW.up : el === law.down ? LAW.down : 1);
/* 掟が働くのは、その土地そのもので戦うときだけ（試練・賞金首・再戦・回廊では働かない） */
const lawNow = (g) => (g.s.run || g.recall || g.arena || g.strong || (g.trial !== null && g.trial !== undefined) || (g.bountyAt !== null && g.bountyAt !== undefined) || (g.enemy && (g.enemy.lord !== undefined || g.enemy.nameless)) ? null : lawOf(g.s.area));
P.law = function () { return lawNow(this); };
P.mult = function (el) { return o.mult.call(this, el) * lawMul(lawNow(this), el); };
/* おまかせ装備：土地の掟を考えに入れる（その土地向けに選ぶときだけ） */
const auto = C.autoEquip;
C.autoEquip = (s, el, law) => { C.lawPick = law || null; try { return auto(s, el); } finally { C.lawPick = null; } };

/* ---------- 強敵再戦：倒した主が特徴を一つ持って戻る。初めて勝つと全能力が伸びる ---------- */
const STRONG = { from: 3, bonus: .002, mat: 3, stone: 1, hp: 1.6, atk: 1.25 };
const TRAITS = {
  ward: { n: '属性障壁', d: '弱点以外の属性の傷は半分。弱点属性の技をそろえる' },
  fury: { n: '激昂', d: '攻撃が重く、大技が早い。盾・回復・見切りで耐える' },
  regen: { n: '再生', d: '傷がふさがる。燃焼か毒を与えている間は止まる' },
  wall: { n: '重装', d: '守りが非常に硬い。防御崩しかひるみで崩せる' },
};
const TKEYS = Object.keys(TRAITS);
/* 弱点のない主には障壁を付けない */
const traitOf = (i) => { const k = TKEYS[i % TKEYS.length]; return k === 'ward' && !(D.WEAK[D.AREAS[i].boss.el] || []).length ? 'fury' : k; };
const canStrong = (s, i) => !!(D.AREAS[i] && s.beaten[i] && s.unlocked >= STRONG.from && !s.run);
const strongCount = (s) => Object.keys(s.strong || {}).length;
const prevStats = hooks.stats;
hooks.stats = (s, st) => {
  const r = prevStats ? prevStats(s, st) : st, n = strongCount(s);
  if (n) { const m = 1 + STRONG.bonus * n; r.atk = Math.round(r.atk * m); r.hp = Math.round(r.hp * m); }
  return r;
};
P.startStrong = function (i) {
  const back = this.s.area; if (!canStrong(this.s, i) || !this.rematch(i)) return false;
  this.strong = { i, trait: traitOf(i), back }; return true;
};
/* いまの前線の主と同じくらいの強さまで引き上げる */
function empower(g, e) {
  const s = g.s, { i, trait } = g.strong, a = D.AREAS[i];
  const own = a.hidden ? a.ai : i, ai = Math.max(own, Math.min(D.MAIN - 1, s.unlocked - 1)), fa = D.AREAS[ai];
  const x = C.enemyStats(a.boss, e.lv, 'boss', own), y = C.enemyStats(a.boss, Math.max(e.lv, fa.lv + 3), 'boss', ai);
  e.max = e.hp = Math.round(e.max * Math.max(1, y.hp / x.hp) * STRONG.hp);
  e.atk = Math.round(e.atk * Math.max(1, y.atk / x.atk) * STRONG.atk * (trait === 'fury' ? 1.2 : 1));
  e.dfn = Math.round(e.dfn * Math.max(1, y.def / x.def));
  e.lv = Math.max(e.lv, fa.lv + 3); e.ai = ai; e.name = `強敵・${a.boss.n}`; e.tint = 40; e.strong = trait;
}
P.spawn = function () {
  o.spawn.call(this);
  const e = this.enemy; if (e && e.boss && this.strong && this.s.area === this.strong.i) empower(this, e);
};
const hit = P.hit;
P.hit = function (raw, el, opt = {}) {
  const e = this.enemy;
  if (opt.swing && this.s.run && this.s.run.curses && this.s.run.curses.item) raw *= .5;
  if (e && e.strong && !this.rush) {
    if (e.strong === 'ward' && !(D.WEAK[e.def.el] || []).includes(el)) raw *= .62;
    if (e.strong === 'wall' && !e.st.break && !e.st.stun) raw *= .68;
  }
  return hit.call(this, raw, el, opt);
};
const tick = P.tick;
P.tick = function (dt) {
  const e = this.enemy, r = tick.call(this, dt);
  if (e && this.enemy === e && e.strong && !e.done && e.hp > 0 && !this.fever && !this.rush) {
    if (e.strong === 'regen' && !e.st.burn && !e.st.poison) e.hp = Math.min(e.max, e.hp + e.max * .01 * dt);
    if (e.strong === 'fury' && e.charge <= 0 && e.chargeCd > 5) e.chargeCd = 5;
  }
  return r;
};
/* 勝っても負けても退いても、挑む前にいた土地へ戻る（別の土地を選んだ時はそちらへ） */
const end = (g, home) => { const q = g.strong; g.strong = null; if (q && home) g.s.area = q.back; };
for (const k of ['setArea', 'challenge', 'startTrial', 'startBounty']) P[k] = function (...a) { const r = o[k].apply(this, a); if (r !== false) end(this); return r; };
P.retreat = function () { const r = o.retreat.apply(this, arguments); end(this, true); return r; };
P.lose = function () {
  const e = this.enemy;
  if (!(this.strong && e && e.strong && !e.done)) return o.lose.call(this);
  /* 踏みとどまる効果は先に働く */
  if (this.endure && !this.fxUsed.endure) { this.fxUsed.endure = true; this.hero.hp = C.heroStats(this.s).hp * this.endure; this.emit({ t: 'undying' }); return; }
  const i = this.strong.i; end(this, true); if (this.fever) this.closeFever();
  this.rematching = false; this.bossMode = false; this.enemy = null; this.wait = 2.5; this.hero.hp = 0; this.endure = 0;
  this.emit({ t: 'stronglose', i });
};
P.win = function () {
  const e = this.enemy, s = this.s;
  if (!(this.strong && e && e.strong) || e.done) return o.win.apply(this, arguments);
  if (this.fever && this.fever.target === e && !this.fever.killing && !(this.rush && this.rush.final)) { e.hp = 1; return; }
  if (this.rush && !this.rush.final) { e.hp = 1; return; }
  const i = this.strong.i, first = !s.strong[i]; e.done = true; e.hp = 0;
  const mat = first ? STRONG.mat : 1, stone = first ? STRONG.stone : 0;
  if (C.CREST[i]) s.bmat[i] = Math.min(9999, (s.bmat[i] || 0) + mat);
  s.stones += stone; s.strong[i] = 1; s.bossWins++; s.totalKills++; delete s.analysis[this.key(e)];
  this.emit({ t: 'win', exp: 0, gold: 0, mats: 0, area: i, boss: true });
  end(this, true); this.rematching = false; this.bossMode = false; this.wait = 2.4; if (this.resetRush) this.resetRush();
  this.emit({ t: 'strongwin', i, first, mat, stone });
};

/* ---------- おすすめ融合：今すぐ作れる中から3件 ---------- */
const effectOf = (id) => { const k = C.ensure(id); return k && k.react ? k.react : ''; };
const knownEffects = (s) => new Set([...Object.keys(s.skills), ...Object.keys(s.evolved || {})].map(effectOf).filter(Boolean));
function isNewEffect(s, f, known = knownEffects(s)) { return !!(f && f.out && f.out.react && !f.owned && !known.has(f.out.react)); }
function suggestFusions(s, n = 3) {
  if (!C.has(s, 'fuse')) return [];
  const ids = Object.keys(s.skills).filter((id) => s.skills[id].lv >= 5 && !(C.isSealed && C.isSealed(s, id))).sort((a, b) => C.SKILL[b].rank - C.SKILL[a].rank || s.skills[b].lv - s.skills[a].lv).slice(0, 30);
  const known = knownEffects(s), list = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const f = C.fusion(s, ids[i], ids[j]); if (!f || !f.ok || f.sealed) continue;
    const fresh = isNewEffect(s, f, known);
    list.push({ a: ids[i], b: ids[j], f, fresh, v: f.rank * 10 + (f.secret ? 25 : 0) + (fresh ? 8 : 0) + (f.out.pow ? 2 : 0) - (i + j) * .05 });
  }
  list.sort((x, y) => y.v - x.v);
  /* 同じ素材や同じ効果ばかり並ばないようにする */
  const out = [], used = new Set(), eff = new Set();
  for (const x of list) {
    const e = x.f.out.react || x.f.id;
    if (used.has(x.a) || used.has(x.b) || eff.has(e)) continue;
    out.push(x); used.add(x.a); used.add(x.b); eff.add(e); if (out.length >= n) break;
  }
  for (const x of list) { if (out.length >= n) break; if (!out.includes(x) && !out.some((y) => y.f.id === x.f.id)) out.push(x); }
  return out;
}

Object.assign(C, { LAW, lawOf, lawMul, STRONG, TRAITS, traitOf, canStrong, strongCount, suggestFusions, isNewEffect, knownEffects });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
