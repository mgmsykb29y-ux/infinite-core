/* 魔核暴走：溜めて1タップ → 大群を一掃 → 大物が現れて魔核解放 → 弱点コア → 追撃 → 締め。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage17.js') : root.CORE;
const D = node ? require('./data4.js') : root.DATA;
const hooks = C.hooks, P = C.Game.prototype;

/* 数値の調整はここ */
const FEVER = {
  base: 55, first: 300, step: 12, last: 600,   /* 暴走の間隔の目安（秒）。5分から始まり、回数を重ねるほど長くなる（最大10分） */
  prime: 60,                       /* 解禁直後のゲージ。最初の1回はすぐ来る */
  floor: .42, events: .13, cap: 1.35, /* 時間で溜まる割合 / 戦いで溜まる量の倍率 / 戦いで溜まる速さの上限 */
  drain: .3,                       /* 敵の「ゲージを削る」能力の効き方 */
  eat: 8, eatGap: 10,              /* 喰らうと増えるゲージ(%) / 増える間隔(秒) */
  swarm: 9, extra: 8,              /* 無双の秒数 / 装備や権能で延びる上限 */
  awake: 1.8, core: 4,             /* 解放を見せる時間 / 弱点コアの時間 */
  down: 1.2, show: 4.5,            /* 締めの余韻 / 結果発表を閉じるまで */
  advance: 12, share: .5,          /* 無双で進む、区の進み具合の下限 / 区の必要数に対する割合 */
  kills: 16,                       /* 無双の報酬（敵何体ぶんの魔晶と経験値か） */
  pulse: .6, haste: .25,           /* 解禁後の常時の底上げ：以前の魔核解放と通常戦の追撃のぶん */
  hp: 70,                          /* 大物の体力（攻撃力の何倍か） */
};
const PASSIVE = [
  { id: 'kindle', at: 2, n: '血の昂ぶり', d: '暴走ゲージが15%速く溜まる' },
  { id: 'glutton', at: 4, n: '大喰らい', d: '「喰らう」で増えるゲージ+75%' },
  { id: 'ember', at: 7, n: '残り火', d: '暴走の後、ゲージ30%から始まる' },
  { id: 'long', at: 11, n: '長き狂乱', d: '無双の時間+4秒' },
  { id: 'lure', at: 16, n: '血の匂い', d: '「喰らう」を押せる時間+2秒' },
];
const RANK = [
  { at: 8, n: '魔人化' }, { at: 30, n: '堕天の魔神' }, { at: 80, n: '深淵の魔王' }, { at: 200, n: '無窮の化身' },
];
const RANKUP = .03; /* 位階ひとつごとの攻撃・HP */

const n = (s) => s.bursts || 0;
const passives = (s) => PASSIVE.filter((x) => n(s) >= x.at);
const has = (s, id) => passives(s).some((x) => x.id === id);
const rank = (s) => RANK.filter((x) => n(s) >= x.at).length;
const nextPassive = (s) => PASSIVE.find((x) => n(s) < x.at) || null;
const nextRank = (s) => RANK.find((x) => n(s) < x.at) || null;
const interval = (s) => Math.min(FEVER.last, FEVER.first + FEVER.step * n(s)) / (has(s, 'kindle') ? 1.15 : 1);

const prevStats = hooks.stats;
hooks.stats = (s, st) => {
  st = prevStats ? prevStats(s, st) : st;
  const r = rank(s); if (r) { st.atk = Math.round(st.atk * (1 + RANKUP * r)); st.hp = Math.round(st.hp * (1 + RANKUP * r)); }
  return st;
};

const o = {};
for (const k of ['tick', 'win', 'lose', 'eat', 'gauge', 'canBurst', 'unleash', 'effAtk', 'cdRate']) o[k] = P[k];
const open = (s) => C.has(s, 'burst');
const alive = (g) => !!(g.enemy && !g.enemy.done && g.enemy.hp > 0 && g.hero.hp > 0);
/* 特別な戦いの最中は、大群を呼ばず、目の前の相手に解放して締める */
const inPlace = (g) => { const e = g.enemy; return !!(g.bossMode || g.trial >= 0 && g.trial !== null || g.recall || g.rematching || C.inRun(g.s) || (alive(g) && (e.boss || e.elite || e.def.rare || e.mutant || e.bounty || e.nameless || e.lord !== undefined))); };
const where = (g) => [g.s.area, g.bossMode, g.trial, g.bountyAt, g.lordAt, g.nameless, !!g.recall, !!g.s.run].join();

function fill(g, v) {
  const s = g.s; if (!open(s) || v <= 0 || s.burst >= 100) return;
  s.burst = Math.min(100, s.burst + v); if (s.burst >= 100) g.emit({ t: 'burstready' });
}
/* 戦いで溜まる分：装備などの増減はそのまま効くが、速さに上限を置いて間隔を保つ */
P.gauge = function (v) {
  const s = this.s; if (this.fever || !open(s)) return;
  const was = s.burst; if (was >= 100) return;
  const events = this.events.length; o.gauge.call(this, v);
  let add = (s.burst - was) * FEVER.events * FEVER.base / interval(s);
  add = Math.min(add, Math.max(0, this.room === undefined ? add : this.room));
  if (this.room !== undefined) this.room -= add;
  this.events.length = events; s.burst = was; fill(this, add);
};
/* 魔核の脈動：暴走を覚えると、ふだんの戦いも速くなる */
P.effAtk = function () { return o.effAtk.apply(this, arguments) * (open(this.s) ? 1 + FEVER.pulse : 1); };
P.cdRate = function () { return o.cdRate.apply(this, arguments) * (open(this.s) ? 1 + FEVER.haste : 1); };
P.eat = function (eff) {
  if (!this.fever && this.offer && has(this.s, 'lure')) this.eatCd = 0;
  const r = o.eat.call(this, eff);
  if (r && !this.fever && !(this.eatWait > 0)) { this.eatWait = FEVER.eatGap; fill(this, FEVER.eat * (FEVER.base / interval(this.s)) * (has(this.s, 'glutton') ? 1.75 : 1)); }
  return r;
};

P.canBurst = function () {
  if (this.releasing) return o.canBurst.call(this);
  const s = this.s;
  if (!open(s) || s.burst < 100 || this.fever || this.hero.hp <= 0 || this.rush) return false;
  if (this.recall && this.recall.rules.includes('noburst')) return false;
  return inPlace(this) ? alive(this) : true;
};
/* 無双の長さ：装備と権能の「解放時間」は、ここに効く */
function swarmTime(g) {
  const s = g.s;
  let x = (C.kenOn(s, 'rai') ? 4 : 0) + (hooks.xfx ? hooks.xfx(s, 'x_burstTime') : 0) + C.masoSum(s, 'm_burstKill') * 4;
  x = Math.min(FEVER.extra, x) + (has(s, 'long') ? 4 : 0);
  return FEVER.swarm + x;
}
/* 今までの魔核解放をそのまま呼ぶ（権能や秘奥の効果も乗る）。終わりは締めの一撃まで */
function release(g) {
  const s = g.s; s.burst = 100; g.releasing = true;
  try { o.unleash.call(g); } finally { g.releasing = false; }
  g.hero.burstT = 60; g.burstMax = 60;
}
function calm(g) { if (g.hero.burstT > 0) { g.hero.burstT = 0; g.emit({ t: 'burstend' }); } }
function arm(g, f) { f.mode = f.kind === 'swarm' ? 'giant' : 'finale'; f.target = g.enemy; f.delay = FEVER.awake; f.cored = false; f.seen = false; f.lost = 0; }

P.unleash = function () {
  if (this.releasing) return o.unleash.apply(this, arguments);
  if (!this.canBurst()) return false;
  const s = this.s;
  if (inPlace(this)) {
    const f = { kind: 'place' }; this.fever = f; this.resetRush(); this.offer = null;
    arm(this, f); this.emit({ t: 'fever', kind: 'place' }); release(this); return true;
  }
  if (this.offer) this.eat(1);
  this.resetRush(); this.offer = null; this.enemy = null; this.reset();
  const max = swarmTime(this);
  this.fever = { kind: 'swarm', mode: 'swarm', t: 0, max, kills: 0, acc: 0, swing: 0, at: where(this), goal: plan(this) };
  this.emit({ t: 'fever', kind: 'swarm' }); return true;
};
function toGiant(g) {
  const f = g.fever, s = g.s, kept = s.progress[s.area]; g.enemy = null; s.progress[s.area] = 0; g.spawn(); s.progress[s.area] = kept;
  const e = g.enemy, atk = g.effAtk() * 1.8;
  e.elite = true; e.boss = false; e.fevered = true; e.name = '暴走の大物・' + e.def.n;
  e.max = e.hp = Math.max(e.max * 3, Math.round(atk * FEVER.hp)); e.atk = 0; e.chargeCd = 1e9; e.charge = 0; e.timer = 1e9; e.barrier = 0; e.abil = null; e.sig = null; e.gold *= 3; e.exp *= 3;
  g.wait = 0; arm(g, f); release(g);
}
/* 打ち切り：場所を移った・倒れた。ゲージは解放していなければ残る */
function cancel(g) { if (!g.fever) return; g.fever = null; calm(g); g.resetRush(); g.emit({ t: 'feverend', cancel: true }); }

/* 大群で進める体数（区の必要数の半分、下限あり。残りが少なければその分） */
function plan(g) {
  const s = g.s, i = s.area, need = g.need(), was = s.progress[i];
  if (!(was >= 0) || was >= need) return 0;
  return Math.min(need - was, Math.max(FEVER.advance, Number.isFinite(need) ? Math.round(need * FEVER.share) : 0));
}
/* 大群を倒したぶん、番人や主へ近づく */
function advance(g) {
  const s = g.s, i = s.area, need = g.need(), was = s.progress[i];
  if (!(was >= 0) || was >= need) return 0;
  s.progress[i] = Math.min(need, was + Math.max(FEVER.advance, Number.isFinite(need) ? Math.round(need * FEVER.share) : 0));
  if (s.progress[i] === need) { if (g.bossReady()) g.emit({ t: 'bossready' }); else if (!s.beaten[i] && !C.isEndless(s)) g.emit({ t: 'eliteready' }); }
  return s.progress[i] - was;
}
function reward(g, f) {
  const s = g.s, area = Math.min(s.area, D.AREAS.length - 1), a = D.AREAS[area] && D.AREAS[area].enemies ? D.AREAS[area] : D.AREAS[D.MAIN - 1];
  const ai = D.AREAS.indexOf(a), lv = C.isEndless(s) && g.enemy ? g.enemy.lv : a.lv;
  const base = C.enemyStats(a.enemies[0], lv, 'normal', ai), full = f.kind === 'swarm';
  /* 大群で倒した体数ぶん（区の進み）の経験値と魔晶を、従来の報酬に足す */
  const cleared = full ? advance(g) : 0, sweep = FEVER.kills + cleared;
  const gold = Math.round(base.gold * (full ? sweep : 4) * (1 + C.rfx(s, 'gold'))), exp = Math.max(1, Math.round(base.exp * (full ? sweep : 3) * (1 + C.rfx(s, 'exp')) * C.expFor(s, lv)));
  const cards = [];
  for (let i = 0; i < 3; i++) {
    const r = g.rng() + (i === 2 ? .22 : 0), tier = r > .97 ? 2 : r > .66 ? 1 : 0, k = Math.floor(g.rng() * 4);
    const ids = s.slots.filter((x) => x && s.skills[x]);
    if (k === 0) { const v = [1, 3, 8][tier]; s.pts += v; cards.push({ tier, n: '能力の結晶', d: `能力ポイント+${v}` }); }
    else if (k === 1) { const v = Math.round(base.gold * [4, 10, 30][tier]); s.gold += v; cards.push({ tier, n: '魔晶の塊', d: '魔晶+', v }); }
    else if (k === 2 || !ids.length) { const v = [2, 5, 14][tier]; s.mats[area] = (s.mats[area] || 0) + v; cards.push({ tier, n: a.mat, d: `素材+${v}` }); }
    else { const id = ids[Math.floor(g.rng() * ids.length)], v = [5, 14, 40][tier]; s.skills[id].pro += v; cards.push({ tier, n: `${C.SKILL[id].n}の残滓`, d: `熟練+${v}` }); }
  }
  s.gold += gold; if (full) s.totalKills += Math.max(10, cleared);
  C.gainExp(s, C.killExp(g, exp), (x) => g.emit(x)); if (s.autoStat) C.spreadStats(s);
  return { kills: full && cleared > 0 ? cleared : f.kills + (full ? 1 : 0), gold, exp, cards, cleared, left: full ? Math.max(0, g.need() - s.progress[s.area]) : 0 };
}
/* 暴走を終える。大群を呼んだ時は結果を見せ、その場の締めは戦いを止めずに知らせる */
function finishFever(g) {
  const f = g.fever, s = g.s, before = [n(s) - 1, rank({ bursts: n(s) - 1 })];
  const r = reward(g, f); r.grade = f.grade || 0; r.kind = f.kind;
  r.passive = PASSIVE.find((x) => x.at > before[0] && x.at <= n(s)) || null;
  r.rank = rank(s) > before[1] ? RANK[rank(s) - 1].n : null;
  if (has(s, 'ember')) s.burst = Math.max(s.burst, 30);
  if (f.kind === 'swarm') { f.mode = 'result'; f.wait = FEVER.show; f.result = r; g.emit({ t: 'feverres', r }); }
  else { g.fever = null; g.emit({ t: 'feverres', r }); }
}
P.closeFever = function () {
  const f = this.fever; if (!f || f.mode !== 'result') return false;
  this.fever = null; this.wait = Math.max(this.wait || 0, .4); this.emit({ t: 'feverend' }); return true;
};

P.win = function () {
  const f = this.fever, e = this.enemy;
  if (f && e && !e.done && f.target === e && !f.killing) {
    /* 締めの一撃が入るまで倒れない */
    if (!(this.rush && this.rush.final)) { e.hp = 1; return; }
  }
  if (!e || !e.fevered || e.done) return o.win.apply(this, arguments);
  /* 暴走の大物は、番人や区の進み具合には数えない */
  const s = this.s, i = s.area, was = [s.progress[i], s.region[i]]; e.elite = false;
  const r = o.win.apply(this, arguments); s.progress[i] = was[0]; s.region[i] = was[1]; return r;
};
P.lose = function () { const r = o.lose.apply(this, arguments); if (this.fever && (!this.enemy || this.hero.burstT <= 0)) cancel(this); return r; };

function finale(g, dt) {
  const f = g.fever, s = g.s, e = f.target;
  if (!e.done && g.enemy !== e) return cancel(g);
  if (!e.done) {
    e.charge = 0; e.chargeCd = Math.max(e.chargeCd, 6); if (!g.rush) e.st.stun = { t: .5 };
    if (f.kind === 'swarm') { g.hero.hp = C.heroStats(s).hp; e.timer = 1e9; }
    g.hero.burstT = Math.max(g.hero.burstT, 20);
    if (f.delay > 0 && (f.delay -= dt) <= 0) { g.core = { t: FEVER.core, max: FEVER.core, x: 0, y: -.1 }; f.cored = true; g.emit({ t: 'core' }); }
    /* 押さなくても、時間切れの直前に砕ける */
    if (g.core && g.core.t <= .5) g.breakCore(true);
    g.coreT = 1e9; g.offer = null;
    o.tick.call(g, dt);
    if (g.fever !== f) return;
    if (g.rush) { f.seen = true; if (g.rush.phase === 'finish') f.phase = 'finish'; }
  }
  const stuck = f.cored && !f.seen && !g.core && !g.rush && (f.lost += dt) > 1;
  if (e.done || stuck || (f.seen && !g.rush)) {
    g.core = null; g.rush = null;
    if (f.kind === 'swarm' && !e.done && g.enemy === e) { e.hp = 0; f.killing = true; g.win(); f.killing = false; }
    if (g.fever !== f) return;
    if (!e.done && e.hp <= 0) { f.killing = true; g.win(); f.killing = false; }
    calm(g); g.coreT = null;
    if (f.kind === 'swarm') { f.mode = 'down'; f.wait = FEVER.down; g.offer = null; } else finishFever(g);
  }
}
const prevEmit = P.emit;
P.emit = function (ev) { if (this.fever && ev.t === 'finish') this.fever.grade = ev.grade; return prevEmit.call(this, ev); };

P.tick = function (dt) {
  const f = this.fever, s = this.s;
  if (f) {
    if (f.mode === 'swarm') {
      if (where(this) !== f.at || this.enemy) return cancel(this);
      f.t += dt; const k = Math.min(1, f.t / f.max);
      f.acc += dt * (5 + 30 * k * k) * (1 + .5 * C.rfx(s, 'burst')); while (f.acc >= 1) { f.acc -= 1; f.kills++; }
      if ((f.swing -= dt) <= 0) { f.swing = .22; this.emit({ t: 'swing' }); }
      if (f.t >= f.max) toGiant(this);
      return;
    }
    if (f.mode === 'giant' || f.mode === 'finale') return finale(this, dt);
    if (f.mode === 'down') { if ((f.wait -= dt) <= 0) finishFever(this); return; }
    if ((f.wait -= dt) <= 0) this.closeFever();
    return;
  }
  /* おまかせ暴走：満ちて6秒後。戦いの処理を始める前に呼ぶ */
  if (s.settings.autoBurst && this.canBurst()) { if ((this.autoB = (this.autoB || 0) + dt) >= 6) { this.autoB = 0; this.unleash(); return; } } else this.autoB = 0;
  if (this.eatWait > 0) this.eatWait -= dt;
  const on = open(s);
  if (on && !n(s) && !this.primed) { this.primed = true; s.burst = Math.max(s.burst, FEVER.prime); if (s.burst >= 100) this.emit({ t: 'burstready' }); }
  /* 戦いで溜まる速さの上限 */
  const rate = 100 / interval(s);
  this.room = Math.min(rate * 6, (this.room === undefined ? rate * 3 : this.room) + rate * (FEVER.cap - FEVER.floor) * dt);
  /* 弱点コアは、主との戦いと暴走の中だけ */
  const big = this.bossMode || (this.enemy && this.enemy.boss);
  if (!big) { if (!this.core) this.coreT = 1e9; } else if (this.coreT > 1e8) this.coreT = null;
  const was = s.burst;
  o.tick.call(this, dt);
  if (this.fever) return;
  if (s.burst < was) s.burst = was - (was - s.burst) * FEVER.drain;
  if (on && alive(this)) fill(this, rate * FEVER.floor * dt);
};

Object.assign(C, { FEVER, FEVERPASSIVE: PASSIVE, FEVERRANK: RANK, feverPassives: passives, feverRank: rank, feverNextPassive: nextPassive, feverNextRank: nextRank, feverInterval: interval, feverInPlace: inPlace });
/* 姿が似ていた魔物を、色と飾りで描き分ける：[体の色, 縁の色, 足す飾り...] */
{
  const LOOK = {
    造形主プロメ: ['#6b3a1c', '#ffbf8a', 'armor', 'chain'], 景品の宝箱: ['#8a1f6b', '#ffb0e6', 'crown', 'sparkle'], 玉座の影法師: ['#14101c', '#b89cff', 'chain', 'flame'],
    重力の巨拳: ['#101018', '#d0d0ff', 'orbit', 'rings'], 氷柱の巨腕: ['#2a6f96', '#e8fbff', 'crystal', 'shard'], 古竜の指先: ['#3f4a1c', '#d9ff6a', 'horns', 'flame'],
    原初の氷柱: ['#14586e', '#d8fbff', 'crystal', 'shard'], 大司書ムネモス: ['#4a3a14', '#ffe39a', 'rings', 'staff'], 竜都の衛兵: ['#3a1030', '#ff9ad0', 'armor', 'spear', 'helmet'],
    門衛の双角牛: ['#14384a', '#7fe8ff', 'armor', 'chain'], 砂海の牙虫: ['#a8621c', '#ffcf5a', 'horns', 'flame'], 円卓の長ゼオン: ['#6b5a10', '#fff27a', 'nova', 'sword'],
    霜の花弁蝶: ['#245a8a', '#dff6ff', 'crystal', 'sparkle'], 鎖の聖騎士: ['#6b5410', '#ffe08a', 'chain', 'sword', 'halo'], 根源神アルケー: ['#0a0612', '#ff7ae0', 'wings', 'orbit'],
    始祖竜アポフィス: ['#150c28', '#9dffb0', 'horns', 'halo'], 無言の面: ['#22252e', '#d8d8e8', 'chain', 'hood'],
  };
  for (const a of D.AREAS) for (const e of [...a.enemies, a.boss]) {
    const v = e && LOOK[e.n]; if (!v || !e.art) continue;
    const [kind, , , size, ...acc] = e.art; e.art = [kind, v[0], v[1], size, ...new Set([...acc, ...v.slice(2)])];
  }
}

if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
