/* 闘技場：自分の力に合わせて強くなる三つの挑戦。画面に依存しない
   共通：敵の強さは「挑戦した時の自分の強さ」で決まる。段階は無限。負けても失うものはない
   A 慣れる敵：同じ属性を重ねるほど、その属性が効かなくなる
   B 奪う主　：予兆のあとに技を1つ奪い、使ってくる。倒れる前に押さえ込むか、奪われない技を使う
   C 魔晶の弾薬：戦闘中に魔晶を払って回復・盾・足止め・再使用解除・攻撃強化。勝った時だけ支払う */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage21.js') : root.CORE;
const D = node ? require('./data4.js') : root.DATA;
const hooks = C.hooks, P = C.Game.prototype, SKILL = C.SKILL;

const KINDS = {
  adapt: { n: '慣れる敵', c: '#7fd8ff', d: '同じ属性の技を続けて撃つほど、敵がその属性に慣れて傷が通らなくなり、傷も癒えていきます。属性をばらけさせましょう。', hp: 1, dmg: 1 },
  steal: { n: '奪う主', c: '#ff9aa8', d: '予兆のあと、装備した技を1つ奪って使ってきます。予兆の間に大きな傷を与えるか、技を使っておくと奪われません。敵の体力が減ると技を落とします。', hp: .95, dmg: 1 },
  bank: { n: '魔晶の弾薬', c: '#ffd45a', d: '時間とともに敵が荒れます。魔晶を払って回復・盾・足止めなどを使えます。払った魔晶は、勝った時だけ失います。', hp: 1.5, dmg: 1.3 },
};
const KEYS = Object.keys(KINDS);
const BUY = {
  mend: { n: '傷薬', d: '最大HPの45%を回復', p: .006 },
  ward: { n: '魔晶の盾', d: '最大HPの60%の盾', p: .006 },
  freeze: { n: '時の足止め', d: '敵を4.5秒止める', p: .012 },
  reset: { n: '再使用の解除', d: 'すべての技がすぐ使える', p: .01 },
  surge: { n: '魔晶の火薬', d: '10秒間 攻撃+60%', p: .01 },
};
const BUYKEYS = Object.keys(BUY);
/* 計測で決める数値 */
const T = { dps: 7, ttk: 30, rate: .1, first: 7, tele: 2.6, gap: 13, cast: 7, enrage: 150, flinch: .1, mend: .004 };
const OPEN = 12;
const LV = { adapt: 300, steal: 600, bank: 1000 };
const open = (s) => s.unlocked >= OPEN && s.lv >= LV.adapt;
const kindOpen = (s, k) => s.unlocked >= OPEN && s.lv >= LV[k];
const clears = (s, k) => (s.arena && s.arena.clears[k]) || 0;
const nextStage = (s, k) => clears(s, k) + 1;
const hash = (a, b) => { let h = (a * 2654435761 + b * 40503) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return h ^ (h >>> 13); };
function pickBoss(s, kind, st) {
  const list = []; for (let i = 0; i < D.MAIN; i++) if (s.beaten[i] && D.AREAS[i] && !D.AREAS[i].hidden && D.AREAS[i].boss) list.push(i);
  return list.length ? list[(hash(KEYS.indexOf(kind) + 1, st) >>> 0) % list.length] : -1;
}
const stealCap = (st) => Math.min(3, 1 + Math.floor((st - 1) / 3));

const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), arena: { clears: { adapt: 0, steal: 0, bank: 0 }, seen: false } });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const a = raw.arena || {}, c = a.clears || {}, v = (x) => (Number.isFinite(x) && x > 0 ? Math.floor(Math.min(x, 1e6)) : 0);
  s.arena = { clears: { adapt: v(c.adapt), steal: v(c.steal), bank: v(c.bank) }, seen: a.seen === true };
};

/* ---------- 開始と終了 ---------- */
P.startArena = function (kind, st = nextStage(this.s, kind)) {
  const s = this.s;
  if (!KINDS[kind] || !kindOpen(s, kind) || !(st >= 1 && st <= nextStage(s, kind)) || this.arena || (C.inRun && C.inRun(s)) || this.fever) return false;
  const i = pickBoss(s, kind, st); if (i < 0 || !this.rematch(i)) return false;
  this.arena = { kind, st, i, back: s.area, gold0: s.gold, spent: 0, buys: 0, res: {}, stolen: [], tele: 0, next: T.first, nSteal: 0, ret: 0, rt: 0, rage: 0, used: {} };
  this.emit({ t: 'arenastart', kind, st, i }); return true;
};
const endArena = (g, refund) => { const a = g.arena; if (!a) return; if (refund && a.spent) g.s.gold += a.spent; g.arena = null; };
const setArea = P.setArea, retreat = P.retreat;
P.setArea = function (i) { const a = this.arena; const r = setArea.call(this, i); if (r && a) endArena(this, true), (this.arena = null); return r; };
P.retreat = function () { endArena(this, true); return retreat.call(this); };

/* ---------- 敵の強さ：いまの自分の強さで決める ---------- */
/* 装備した技を回した時の、1秒あたりの傷の目安（会心込み）。実際の戦闘との差は T.dps で合わせる */
function heroDps(s) {
  const h = C.heroStats(s); let v = h.atk / h.spd;
  for (let i = 0; i < C.slotCount(s); i++) { const id = s.slots[i], k = id && SKILL[id]; if (k && k.pow) v += h.atk * k.pow * (k.hits || 1) * C.skillPower(s, id) / C.cooldown(s, id); }
  return v * (1 + h.crit * .8);
}
function empower(g, e) {
  const a = g.arena, s = g.s, h = C.heroStats(s), k = KINDS[a.kind], n = a.st;
  const dps = heroDps(s) * T.dps;
  e.max = e.hp = Math.max(60, Math.round(dps * T.ttk * k.hp * (1 + .25 * (n - 1))));
  const per = h.hp * T.rate * 1.1 * k.dmg * (1 + .18 * (n - 1)), d = Math.max(1, per);
  e.atk = Math.max(1, Math.round((d + Math.sqrt(d * d + 6 * d * h.def)) / 2)); e.dfn = Math.round(h.atk * .14);
  /* 主ごとの癖や属性は外し、見た目だけ残す（段階の難しさを揃えるため） */
  e.def = { ...e.def, trait: null, el: 'none', spd: 1.1 }; e.sig = null; e.abil = null; e.sg = null;
  e.exp = 0; e.gold = 0; e.arena = true; e.life = 0; e.name = `闘技場の${e.def.n}`; e.tint = a.kind === 'adapt' ? 190 : a.kind === 'steal' ? 350 : 45;
  e.ai = 3; e.chargeCd = 9; e.chargeT = 3.2; e.timer = 2.2;
}
const spawn = P.spawn;
P.spawn = function () {
  spawn.call(this); const e = this.enemy, a = this.arena; if (!a || !e) return;
  if (e.boss && this.s.area === a.i) empower(this, e); else { endArena(this, true); this.arena = null; }
};

/* ---------- A 慣れ：技の属性ごとに耐性がつく ---------- */
const resOf = (a, el) => Math.min(.75, a.res[el] || 0);
const use = P.use;
P.use = function (i) {
  const a = this.arena, e = this.enemy;
  if (!a || !e || !e.arena || a.kind !== 'adapt') return use.call(this, i);
  const sk = SKILL[this.s.slots[i]]; this.aCast = true; const r = use.call(this, i); this.aCast = false;
  if (r && sk && sk.pow) a.res[sk.el] = Math.min(.75, (a.res[sk.el] || 0) + .2);
  return r;
};
const hit = P.hit;
P.hit = function (raw, el, opt = {}) {
  const a = this.arena;
  if (a && a.kind === 'adapt' && this.aCast && this.enemy && this.enemy.arena) raw *= 1 - resOf(a, el);
  return hit.call(this, raw, el, opt);
};

/* ---------- B 奪取：予兆のあと、使える技をひとつ奪う ---------- */
const canUse = P.canUse;
P.canUse = function (i) {
  const a = this.arena; if (a && a.kind === 'steal' && a.stolen.some((x) => x.i === i)) return false;
  return canUse.call(this, i);
};
function pickSteal(g, a) {
  const s = g.s, n = C.slotCount(s); let best = -1, bv = -1;
  for (let i = 0; i < n; i++) {
    const id = s.slots[i]; if (!id || !SKILL[id] || a.stolen.some((x) => x.i === i)) continue;
    if ((a.used[id] || 0) > g.arenaT - T.tele - 1.5) continue;
    const sk = SKILL[id], v = (sk.pow || .3) * (sk.hits || 1) * (1 + sk.rank * .12) + (sk.heal || sk.shield ? .3 : 0);
    if (v > bv) { bv = v; best = i; }
  }
  return best;
}
const stealStep = (g, a, e, dt) => {
  if (a.tele > 0) {
    a.tele -= dt;
    if (a.tele <= 0) {
      const i = e.hp <= a.hp0 - e.max * T.flinch ? -2 : pickSteal(g, a);
      if (i === -2) { g.emit({ t: 'arenabreak' }); a.next = T.gap * .7; }
      else if (i < 0) { g.emit({ t: 'arenamiss' }); a.next = T.gap * .5; }
      else { const id = g.s.slots[i]; a.stolen.push({ i, id, t: T.cast * .6 }); a.nSteal++; a.next = Math.max(8, T.gap - .4 * a.st); g.emit({ t: 'arenasteal', i, id }); }
    }
  } else if (a.nSteal < stealCap(a.st) + a.ret && (a.next -= dt) <= 0) { a.tele = T.tele; a.hp0 = e.hp; g.emit({ t: 'arenatele' }); }
  const f = e.hp / e.max;
  if (a.stolen.length && ((f < .66 && a.ret < 1) || (f < .33 && a.ret < 2))) { a.ret++; const x = a.stolen.shift(); g.emit({ t: 'arenaback', id: x.id }); }
  for (const x of a.stolen) {
    if (e.st.stun) continue;
    if ((x.t -= dt) <= 0) { x.t = T.cast; g.emit({ t: 'arenacast', id: x.id }); g.hurt(e.atk * (2.2 + SKILL[x.id].rank * .1), true); if (g.enemy !== e) return; }
  }
};

/* ---------- C 魔晶の弾薬 ---------- */
P.arenaCost = function (id) { const a = this.arena; return a ? Math.max(1, Math.round(a.gold0 * BUY[id].p * Math.pow(1.5, a.buys))) : 0; };
P.arenaBuy = function (id) {
  const a = this.arena, e = this.enemy, h = this.hero, q = BUY[id];
  if (!a || a.kind !== 'bank' || !q || !e || !e.arena || e.done || e.hp <= 0 || h.hp <= 0) return false;
  const cost = this.arenaCost(id); if (this.s.gold < cost) return false;
  this.s.gold -= cost; a.spent += cost; a.buys++; const max = C.heroStats(this.s).hp;
  if (id === 'mend') { h.hp = Math.min(max, h.hp + max * .45); this.emit({ t: 'heal', v: Math.round(max * .45) }); }
  if (id === 'ward') { h.shield = Math.round(Math.min(max * 1.2, h.shield + max * .6)); h.shieldT = Math.max(h.shieldT || 0, 10); this.emit({ t: 'shield', v: h.shield }); }
  if (id === 'freeze') { e.st.stun = { t: 4.5 }; if (e.charge > 0) { e.charge = 0; e.chargeCd = 10; this.emit({ t: 'interrupt' }); } }
  if (id === 'reset') this.cds = {};
  if (id === 'surge') h.buffs.atk = { t: 10, v: Math.max(.6, (h.buffs.atk && h.buffs.atk.v) || 0) };
  this.emit({ t: 'arenabuy', id, cost }); return true;
};

/* ---------- 毎フレーム ---------- */
const canBurst = P.canBurst;
P.canBurst = function () { return canBurst.call(this) && !(this.arena && this.enemy && this.enemy.arena); };
const tick = P.tick;
P.tick = function (dt) {
  const a = this.arena, e = this.enemy;
  if (!a || !e || !e.arena || e.done) return tick.call(this, dt);
  const s = this.s, keep = [s.settings.autoBurst, s.settings.autoEat, s.settings.autoItem]; s.settings.autoBurst = s.settings.autoEat = s.settings.autoItem = false;
  this.arenaT = (this.arenaT || 0) + dt; if (e.age < .2) { this.arenaT = 0; a.used = {}; }
  if (a.kind === 'adapt') { let sum = 0; for (const k in a.res) { a.res[k] = Math.max(0, a.res[k] - .05 * dt); sum += a.res[k]; } if (sum > 0) e.hp = Math.min(e.max, e.hp + e.max * T.mend * Math.min(3, sum) * dt); }
  if (a.kind === 'bank' && (a.rt += dt) >= 10 && a.rage < 12) { a.rt -= 10; a.rage++; e.atk = Math.round(e.atk * 1.07); this.emit({ t: 'arenarage', n: a.rage }); }
  if (e.age > T.enrage) e.atk = Math.round(e.atk * (1 + .012 * dt)) + 1;
  if (a.kind === 'steal') { stealStep(this, a, e, dt); if (this.enemy !== e) { Object.assign(s.settings, { autoBurst: keep[0], autoEat: keep[1], autoItem: keep[2] }); return; } }
  const r = tick.call(this, dt);
  s.settings.autoBurst = keep[0]; s.settings.autoEat = keep[1]; s.settings.autoItem = keep[2];
  return r;
};
const useA = P.use;
P.use = function (i) { const id = this.s.slots[i], r = useA.call(this, i); if (r && this.arena && id) (this.arena.used[id] = this.arenaT || 0); return r; };

/* ---------- 勝敗と報酬 ---------- */
const lose = P.lose;
P.lose = function () {
  const e = this.enemy, a = this.arena;
  if (a && e && e.arena) {
    const spent = a.spent; endArena(this, true); this.rematching = false; this.hero.hp = 0; this.bossMode = false; this.enemy = null; this.wait = 2.5; this.endure = 0; this.casting = false;
    this.emit({ t: 'arenalose', kind: a.kind, st: a.st, refund: spent }); return;
  }
  return lose.call(this);
};
function reward(g, a) {
  const s = g.s, first = a.st > clears(s, a.kind), out = { first, stones: 0, ash: 0, item: null };
  if (first) { s.arena.clears[a.kind] = a.st; out.stones = 1 + Math.floor(a.st / 5); s.stones += out.stones; }
  if (C.masoOpen && C.masoOpen(s)) {
    const min = a.st % 5 === 0 ? 2 : first ? 1 : 0;
    if (first || a.st % 3 === 0) { const it = C.masoRoll(g, 60 + a.st * 8, Math.floor(a.st / 2), min); C.masoDrop(g, it); out.item = true; }
    else { const v = a.st * 3; s.maso.ash += v; out.ash = v; }
  } else { out.ash = 0; out.stones += first ? 0 : 1; s.stones += first ? 0 : 1; }
  return out;
}
const win = P.win;
P.win = function () {
  const e = this.enemy, s = this.s, a = this.arena;
  if (a && e && !e.done && e.arena) {
    e.done = true; e.hp = 0; s.bossWins++; s.totalKills++;
    const o = reward(this, a); this.emit({ t: 'win', exp: 0, gold: 0, mats: 0, area: a.i, boss: true });
    const spent = a.spent; this.arena = null; this.rematching = false; this.bossMode = false; this.wait = 2.4; this.casting = false;
    this.emit({ t: 'arenawin', kind: a.kind, st: a.st, first: o.first, stones: o.stones, ash: o.ash, item: !!o.item, spent }); return;
  }
  return win.call(this);
};

/* ---------- 称号 ---------- */
const TT = (id, n, how, val, goal, fx, d) => ({ id, n, how, val, goal, fx, d });
const best = (s) => Math.max(...KEYS.map((k) => clears(s, k)));
const low = (s) => Math.min(...KEYS.map((k) => clears(s, k)));
const NT = [
  TT('t_arena1', '闘技場の挑戦者', '闘技場のどれかで第5段階を突破', best, 5, { atk: .03 }, '攻撃力+3%'),
  TT('t_arena2', '闘技場の覇者', '闘技場のどれかで第20段階を突破', best, 20, { atk: .05, hp: .05 }, '攻撃力と最大HP+5%'),
  TT('t_arena3', '三つの闘技を知る者', '闘技場の三つすべてで第10段階を突破', low, 10, { exp: .06, luck: .05 }, '経験値+6%・喰らうの運+5%'),
];
C.TITLES.push(...NT); for (const t of NT) C.TITLE[t.id] = t;

Object.assign(C, { arenaKindOpen: kindOpen, ARENA: { LV, KINDS, KEYS, BUY, BUYKEYS, T, OPEN }, arenaOpen: open, arenaDps: heroDps, arenaNext: nextStage, arenaClears: clears, arenaBoss: pickBoss, arenaCap: stealCap });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
