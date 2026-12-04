/* v11：終盤の4要素（状態の連鎖・魔核の渇き・力の熟成・追想戦の誓約）。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage15.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;
const { Game, hooks } = C, P = Game.prototype;
const int = (x, max = 1e12) => (Number.isFinite(x) && x >= 0 ? Math.floor(Math.min(x, max)) : 0);

C.UNLOCKS.push({ k: 'chain', area: 50, n: '状態の連鎖' }, { k: 'crave', area: 53, n: '魔核の渇き' }, { k: 'ripen', area: 57, n: '力の熟成' }, { k: 'vow', area: 61, n: '追想戦の誓約' });
C.UNLOCKS.sort((a, b) => a.area - b.area);

/* ---------- 状態の連鎖：状態を帯びた敵に、特定の属性の攻撃技を当てると反応する ---------- */
const R = (id, n, st, el, mul, d, use = true) => ({ id, n, st, el, mul, d, use });
const REACTIONS = [
  R('steam', '蒸気爆発', 'burn', 'water', .8, '追加で80%の傷'),
  R('storm', '業火旋風', 'burn', 'wind', .35, '追加で35%の傷。燃焼が強まって延びる', false),
  R('blast', '毒煙爆発', 'poison', 'fire', .7, '追加で70%の傷と、残りの毒を一度に与える'),
  R('blood', '血毒回路', 'poison', 'blood', .4, '追加で40%の傷。最大HPの10%を回復', false),
  R('crush', '砕骨', 'stun', 'earth', .9, '追加で90%の傷', false),
  R('freeze', '氷砕', 'stun', 'ice', .35, '追加で35%の傷。ほかの技の再使用が2秒縮む', false),
  R('pierce', '貫雷', 'break', 'thunder', .8, '追加で80%の傷'),
  R('judge', '裁きの光', 'weak', 'light', .5, '追加で50%の傷。最大HPの8%を回復'),
  R('soul', '魂蝕', 'weak', 'dark', .5, '追加で50%の傷。防御崩しを与える', false),
];
const STN = { burn: '燃焼', poison: '毒', stun: 'ひるみ', weak: '衰弱', break: '防御崩し' };
const RCD = 8;
const elsOf = (k) => (k.el2 ? [k.el, k.el2] : [k.el]);
/* その技をいま使うと起きる反応 */
function reactionFor(g, id) {
  const e = g.enemy, k = C.SKILL[id]; if (!e || e.done || !k || !k.pow || !C.has(g.s, 'chain')) return null;
  return REACTIONS.find((r) => e.st[r.st] && elsOf(k).includes(r.el) && !(e.rx && e.rx[r.id] > e.age)) || null;
}
function react(g, r, id, e, dealt) {
  const s = g.s, h = g.hero, max = C.heroStats(s).hp, st = e.st[r.st] || { t: 4, atk: g.effAtk() };
  (e.rx = e.rx || {})[r.id] = e.age + RCD; s.reacts[r.id] = (s.reacts[r.id] || 0) + 1; s.reactN++;
  /* 主や番人を一撃で溶かさないように、1回の傷には上限を置く */
  let v = dealt * r.mul * (1 + .25 * ripeOf(s, id).r);
  if (r.id === 'blast') { v += (st.atk || 0) * .5 * st.t; delete e.st.poison; }
  if (r.use && r.id !== 'blast') delete e.st[r.st];
  if (r.id === 'storm') e.st.burn = { t: 12, atk: (st.atk || g.effAtk()) * (st.storm ? 1 : 1.5), storm: 1 };
  if (r.id === 'blood' || r.id === 'judge') { const x = Math.round(max * (r.id === 'blood' ? .1 : .08)); h.hp = Math.min(max, h.hp + x); g.emit({ t: 'heal', v: x }); }
  if (r.id === 'freeze') for (const k in g.cds) if (k !== id) g.cds[k] = Math.max(0, g.cds[k] - 2);
  if (r.id === 'soul') e.st.break = { t: 6, atk: g.effAtk() };
  v = Math.round(Math.min(v, e.max * (e.boss || e.elite ? .12 : 1)));
  g.emit({ t: 'react', id: r.id, v, first: s.reacts[r.id] === 1 });
  if (g.enemy === e && !e.done && v > 0) g.direct(v, r.el);
}

/* ---------- 魔核の渇き：次々に現れる欲求。満たすほど全能力が伸びる ---------- */
const ELN = (k) => D.ELEMENTS[k].n;
const WANTS = {
  react: { goal: 8, val: (s) => s.reactN, text: () => '状態の連鎖を起こせ' },
  rx: { goal: 4, val: (s, a) => s.reacts[a] || 0, text: (a) => { const r = REACTIONS.find((x) => x.id === a); return `「${r.n}」を起こせ（${STN[r.st]}＋${ELN(r.el)}）`; } },
  finish: { goal: 15, val: (s, a) => s.finEl[a] || 0, text: (a) => `${ELN(a)}属性の技でとどめを刺せ` },
  eat: { goal: 5, val: (s) => s.eats, text: () => '力を喰らえ（喰らう）' },
  parry: { goal: 4, val: (s) => s.parries, text: () => '大技を見切れ' },
  core: { goal: 3, val: (s) => s.cores, text: () => '弱点コアを砕け' },
  foes: { goal: 4, val: (s) => s.eliteWins + s.bossWins, text: () => '番人や主を討て' },
};
const owned = (s) => Object.keys(s.skills).map((id) => C.SKILL[id]).filter(Boolean);
function options(s) {
  const list = owned(s), atk = list.filter((k) => k.pow), out = [];
  const can = REACTIONS.filter((r) => atk.some((k) => elsOf(k).includes(r.el)) && list.some((k) => [k.st, k.st2].some((x) => x && x[0] === r.st)));
  if (can.length) { out.push(['react', '']); for (const r of can) out.push(['rx', r.id]); }
  const els = [...new Set(atk.map((k) => k.el))].filter((e) => e !== 'none');
  for (const e of els) out.push(['finish', e]);
  for (const k of ['eat', 'parry', 'core', 'foes']) out.push([k, '']);
  return out;
}
/* 同じ種類が続かないように、次の欲求を選ぶ */
function nextWant(s, rng = Math.random) {
  const last = s.crave ? s.crave.k : '', all = options(s).filter((o) => o[0] !== last), kinds = [...new Set(all.map((o) => o[0]))];
  const k = kinds[Math.floor(rng() * kinds.length)] || 'foes', pool = all.filter((o) => o[0] === k), a = pool.length ? pool[Math.floor(rng() * pool.length)][1] : '';
  s.crave = { k, a, base: WANTS[k].val(s, a) };
  return s.crave;
}
function craveInfo(s) {
  if (!C.has(s, 'crave') || !s.crave) return null;
  const c = s.crave, w = WANTS[c.k];
  return { text: w.text(c.a), val: Math.max(0, Math.min(w.goal, w.val(s, c.a) - c.base)), goal: w.goal, depth: s.craveN, bonus: s.craveN * CRAVE };
}
const CRAVE = .004;
function craveCheck(g) {
  const s = g.s; if (!C.has(s, 'crave')) return;
  if (!s.crave) { nextWant(s, g.rng); return; }
  const q = craveInfo(s); if (q.val < q.goal) return;
  s.craveN++; const proof = s.craveN % 5 === 0 ? 3 : 0, stones = s.craveN % 10 === 0 ? 3 : 0;
  s.proof += proof; s.stones += stones; nextWant(s, g.rng);
  g.emit({ t: 'craved', n: s.craveN, proof, stones });
}

/* ---------- 力の熟成：技を一時手放し、戦いを重ねてから性質を一つ伸ばして取り戻す ---------- */
const RIPE_NEED = 400;
const RIPE = { p: { n: '威力', d: '威力・回復・盾の伸び +8%', max: 1e6 }, c: { n: '速さ', d: '再使用 -5%', max: 6 }, r: { n: '連鎖', d: 'この技で起こす反応の傷 +25%', max: 8 } };
const rkey = (id) => String(id).replace(/(\*[ab])+$/, '').replace(/\++$/, '');
const ripeOf = (s, id) => (s.ripe && s.ripe[rkey(id)]) || { p: 0, c: 0, r: 0 };
const isSealed = (s, id) => !!(s.ripening && id && rkey(id) === s.ripening.k);
function ripenInfo(s) {
  const x = s.ripening; if (!x) return null;
  const id = Object.keys(s.skills).find((i) => rkey(i) === x.k); if (!id) return null;
  const val = Math.max(0, Math.min(RIPE_NEED, s.totalKills - x.base));
  return { id, val, goal: RIPE_NEED, ready: val >= RIPE_NEED };
}
/* 進化で技のIDが変わっても、熟成は引き継ぐ */
function follow(s) {
  const up = (k) => { for (let i = 0; i < 6; i++) { const n = s.evolved && s.evolved[k]; if (!n || rkey(n) === k) break; k = rkey(n); } return k; };
  for (const k of Object.keys(s.ripe || {})) { const n = up(k); if (n !== k) { s.ripe[n] = s.ripe[k]; delete s.ripe[k]; } }
  if (s.ripening) s.ripening.k = up(s.ripening.k);
}
function unslot(s) {
  const x = s.ripening; if (!x) return;
  s.slots = s.slots.map((id, i) => { if (!isSealed(s, id)) return id; x.slot = i; return null; });
}
/* 熟成を終えた技は、空いていれば元の枠に戻す */
function giveBack(s) {
  const q = ripenInfo(s), x = s.ripening; s.ripening = null;
  if (q && x.slot >= 0 && x.slot < C.slotCount(s) && !s.slots[x.slot] && !s.slots.includes(q.id)) s.slots[x.slot] = q.id;
}
function startRipen(s, id) {
  if (!C.has(s, 'ripen') || s.ripening || !s.skills[id]) return false;
  s.ripening = { k: rkey(id), base: s.totalKills, told: false, slot: -1 }; unslot(s); return true;
}
const cancelRipen = (s) => { if (!s.ripening) return false; giveBack(s); return true; };
function ripeChoices(s) {
  const q = ripenInfo(s); if (!q) return [];
  const k = C.SKILL[q.id], me = ripeOf(s, q.id);
  return Object.keys(RIPE).filter((t) => me[t] < RIPE[t].max && (t !== 'r' || k.pow) && (t !== 'p' || k.pow || k.heal || k.shield || k.atkUp));
}
function finishRipen(s, t) {
  const q = ripenInfo(s); if (!q || !q.ready || !ripeChoices(s).includes(t)) return false;
  const me = { ...ripeOf(s, q.id) }; me[t]++; s.ripe[s.ripening.k] = me; giveBack(s); s.ripens++; return true;
}
const prevPower = hooks.power, prevCd = hooks.cd;
hooks.power = (s, id) => prevPower(s, id) * (1 + .08 * ripeOf(s, id).p);
hooks.cd = (s, id) => prevCd(s, id) * (1 - .05 * ripeOf(s, id).c);

/* ---------- 追想戦の誓約：縛りを自分で重ね、主の格を上げて挑む ---------- */
const WEIGHT = { noheal: 3, noshield: 2, time90: 2, slot3: 2, noelem: 2, bigup: 2, noburst: 1, noitem: 1, half: 1, cd13: 1 };
const VOW = .001;
const vowRules = (i) => Object.keys(WEIGHT).filter((r) => !(r === 'noelem' && D.AREAS[i].boss.el === 'none'));
const vowWeight = (rules, rank) => rules.reduce((n, r) => n + WEIGHT[r], 0) + rank;
const vowTotal = (s) => Object.values(s.vows || {}).reduce((a, b) => a + b, 0);
const vowRankMax = (s, i) => (s.vowRank[i] || 0) + 1;
const canVow = (s, i) => C.has(s, 'vow') && C.canRecall(s, i);
P.startVow = function (i, rules, rank = 0) {
  const s = this.s; if (!canVow(s, i)) return false;
  const ok = vowRules(i), list = [...new Set(rules)].filter((r) => ok.includes(r));
  if (list.includes('half') && list.includes('noheal')) return false;
  rank = Math.max(0, Math.min(vowRankMax(s, i), Math.floor(rank)));
  if (!list.length && !rank) return false;
  const back = s.area; if (!this.rematch(i)) return false;
  this.recall = { i, st: 3, rules: list, back, vow: { rank, w: vowWeight(list, rank) } }; return true;
};

/* ---------- 戦いへの組み込み ---------- */
const o = {};
for (const k of ['use', 'spawn', 'win', 'tick', 'canUse', 'hit']) o[k] = P[k];
P.canUse = function (i) { return !isSealed(this.s, this.s.slots[i]) && o.canUse.call(this, i); };
P.use = function (i) {
  const id = this.s.slots[i], e = this.enemy, r = id && this.canUse(i) ? reactionFor(this, id) : null;
  const before = e ? e.hp : 0, was = this.casting2; this.casting2 = id;
  const ok = o.use.call(this, i); this.casting2 = was;
  if (ok && r && this.enemy === e && !e.done) react(this, r, id, e, Math.max(0, before - e.hp));
  return ok;
};
P.hit = function (raw, el, opt = {}) {
  /* どの属性の技でとどめを刺したか */
  this.killEl = this.casting2 && !opt.auto && !opt.swing ? C.SKILL[this.casting2].el : '';
  return o.hit.call(this, raw, el, opt);
};
P.spawn = function () {
  o.spawn.call(this);
  const e = this.enemy, v = this.recall && this.recall.vow;
  if (v && e && e.recall && v.rank) { e.max = e.hp = Math.round(e.max * (1 + .25 * v.rank)); e.atk = Math.round(e.atk * (1 + .1 * v.rank)); }
};
P.win = function () {
  const e = this.enemy, s = this.s; if (!e || e.done) return;
  const v = this.recall && e.recall && this.recall.vow;
  if (v) {
    if (this.rush && !this.rush.final) { e.hp = 1; return; }
    const { i, rules } = this.recall, old = s.vows[i] || 0, gain = Math.max(0, v.w - old); e.done = true; e.hp = 0;
    if (gain) s.vows[i] = v.w; if (v.rank > (s.vowRank[i] || 0)) s.vowRank[i] = v.rank; s.stones += gain; s.bossWins++; s.totalKills++; delete s.analysis[this.key(e)];
    this.emit({ t: 'win', exp: 0, gold: 0, mats: 0, area: i, boss: true });
    this.recall = null; this.rematching = false; this.bossMode = false; this.wait = 2.4; if (this.resetRush) this.resetRush();
    this.emit({ t: 'vowwin', i, w: v.w, gain, rank: v.rank, rules }); return;
  }
  const el = this.killEl;
  const r = o.win.call(this);
  if (e.done && el && el !== 'none') s.finEl[el] = (s.finEl[el] || 0) + 1;
  return r;
};
P.tick = function (dt) {
  const s = this.s; follow(s); unslot(s);
  const r = o.tick.call(this, dt);
  craveCheck(this);
  const q = ripenInfo(s); if (q && q.ready && !s.ripening.told) { s.ripening.told = true; this.emit({ t: 'ripe', id: q.id }); }
  return r;
};
/* 融合技の作り直しではスキルのIDが変わるので、熟成を引き継ぐ */
const remake = C.remake;
C.remake = (s, id, ...a) => {
  const next = remake(s, id, ...a);
  if (next && rkey(next) !== rkey(id)) { if (s.ripe[rkey(id)]) { s.ripe[rkey(next)] = s.ripe[rkey(id)]; delete s.ripe[rkey(id)]; } if (s.ripening && s.ripening.k === rkey(id)) s.ripening.k = rkey(next); }
  return next;
};
const auto = C.autoEquip;
C.autoEquip = (s, el) => {
  if (!s.ripening) return auto(s, el);
  /* 熟成中の技を除いて選ぶ */
  const held = Object.fromEntries(Object.entries(s.skills).filter(([id]) => isSealed(s, id)));
  for (const id in held) delete s.skills[id];
  const r = auto(s, el); Object.assign(s.skills, held); return r;
};

/* ---------- 能力と保存 ---------- */
const prevStats = hooks.stats;
hooks.stats = (s, st) => {
  st = prevStats(s, st);
  const m = 1 + (s.craveN || 0) * CRAVE + vowTotal(s) * VOW;
  if (m !== 1) { st.atk = Math.round(st.atk * m); st.hp = Math.round(st.hp * m); st.def = Math.round(st.def * m); }
  return st;
};
const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), reacts: {}, reactN: 0, finEl: {}, crave: null, craveN: 0, ripe: {}, ripening: null, ripens: 0, vows: {}, vowRank: {} });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const map = (x, key, max) => Object.fromEntries(Object.entries(x || {}).filter(([k, v]) => key(k) && int(v, max)).map(([k, v]) => [k, int(v, max)]));
  s.reacts = map(raw.reacts, (k) => REACTIONS.some((r) => r.id === k)); s.reactN = int(raw.reactN);
  s.finEl = map(raw.finEl, (k) => !!D.ELEMENTS[k]); s.craveN = int(raw.craveN, 1e6);
  const c = raw.crave; s.crave = c && WANTS[c.k] && (c.k !== 'rx' || REACTIONS.some((r) => r.id === c.a)) && (c.k !== 'finish' || D.ELEMENTS[c.a]) ? { k: c.k, a: String(c.a || ''), base: int(c.base) } : null;
  s.ripe = {}; for (const [k, v] of Object.entries(raw.ripe || {})) if (v && typeof k === 'string') s.ripe[k] = { p: int(v.p, RIPE.p.max), c: int(v.c, RIPE.c.max), r: int(v.r, RIPE.r.max) };
  const x = raw.ripening; s.ripening = x && typeof x.k === 'string' ? { k: x.k, base: int(x.base), told: !!x.told, slot: Number.isInteger(x.slot) && x.slot >= 0 && x.slot < 12 ? x.slot : -1 } : null; s.ripens = int(raw.ripens);
  const area = (k) => !!D.AREAS[+k];
  s.vows = map(raw.vows, area, 1e6); s.vowRank = map(raw.vowRank, area, 1e6);
};

Object.assign(C, { REACTIONS, STN, RCD, reactionFor, WANTS, CRAVE, options, nextWant, craveInfo, RIPE, RIPE_NEED, rkey, ripeOf, isSealed, ripenInfo, startRipen, cancelRipen, ripeChoices, finishRipen, WEIGHT, VOW, vowRules, vowWeight, vowTotal, vowRankMax, canVow });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
