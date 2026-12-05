/* 第3段階：権能（装着する常時効果）、高難易度の試練、秘境。stage2.js の後に読み込む */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage2.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;
const { hooks, Game, SKILL } = C;

const FAM = { atk: { n: '攻', c: '#ff6b6b', d: '攻撃+20%' }, def: { n: '護', c: '#5fb4ff', d: '最大HPと防御+20%' }, tour: { n: '巡', c: '#ffd45a', d: '経験値と素材+20%' } };
const K = (id, n, fam, src, d) => ({ id, n, fam, src, d });
const KEN = [
  K('rai', '雷霆', 'atk', 'trial', '魔核暴走の無双が4秒延び、解放中は必ず会心'),
  K('kyou', '鏡界', 'def', 'trial', '見切りの受付が延び、成功すると全スキルが再使用できる'),
  K('fushi', '不死', 'def', 'trial', '敵1体につき1回、倒れる攻撃をHP30%で耐える'),
  K('banshou', '万象', 'atk', 'trial', '弱点を突くと威力+35%。苦手な属性でも威力が下がらない'),
  K('rensa', '連鎖', 'atk', 'trial', 'スキルを続けて使うほど威力上昇（1回+8%、最大+40%）'),
  K('kage', '影王', 'atk', 'trial', '通常攻撃に影の追撃（威力35%）'),
  K('kyuumei', '吸命', 'def', 'trial', '与えたダメージの一部でHPを回復する'),
  K('jousai', '城塞', 'def', 'trial', '盾の量+50%、盾がある間は攻撃+30%'),
  K('haou', '覇王', 'atk', 'trial', '番人・ボスへの威力+35%'),
  K('sairin', '彩輪', 'atk', 'trial', '直前と違う属性のスキルは威力+25%'),
  K('boushoku', '暴食', 'tour', 'hidden', '「喰らう」が自動になる（成果は手動の6割）'),
  K('houjou', '豊穣', 'tour', 'hidden', '魔晶と素材+50%、放置報酬の上限が12→16時間'),
  K('setsuna', '刹那', 'atk', 'hidden', '敵が現れてから8秒間、攻撃+60%'),
  K('kyoshin', '巨神', 'def', 'hidden', '最大HP+40%。HPが多いほど攻撃上昇（最大+25%）'),
  K('haisui', '背水', 'def', 'hidden', 'HPが半分以下のとき攻撃+60%、受けるダメージ-20%'),
  K('gudou', '求道', 'tour', 'hidden', '経験値と熟練度+25%、敵のスキルを習得しやすい'),
  K('tokigui', '時喰', 'atk', 'cond', 'スキルの再使用時間-20%'),
  K('issen', '一閃', 'atk', 'cond', '会心ダメージ+80%'),
  K('yume', '夢渡', 'tour', 'cond', '放置報酬の効率+40%'),
  K('gyakuri', '逆理', 'def', 'cond', '敗北時の「解析」が一度に2段階たまる'),
];
const KENID = Object.fromEntries(KEN.map((k) => [k.id, k]));

/* 試練の主。need：挑戦に必要な制覇エリア数 */
const T = (ken, n, el, shape, trait, hue, need) => ({ ken, n, el, shape, trait, hue, need });
const TRIALS = [
  T('rai', '雷帝インドラ', 'thunder', 'titan', 'enrage', 55, 48),
  T('kyou', '鏡界の番人', 'light', 'knight', 'breath', 190, 49),
  T('fushi', '不死鳥の王', 'fire', 'phoenix', 'regen', 12, 50),
  T('banshou', '万象の竜', 'earth', 'hydra', 'barrier', 110, 52),
  T('rensa', '連環の蛇神', 'water', 'serpent', 'multi', 215, 53),
  T('kage', '影の王', 'dark', 'reaper', 'enrage', 270, 55),
  T('kyuumei', '血餓の女帝', 'poison', 'succubus', 'regen', 330, 57),
  T('jousai', '動く大城塞', 'ice', 'tower', 'armor', 180, 59),
  T('haou', '覇王ラグナ', 'fire', 'demon', 'breath', 0, 61),
  T('sairin', '七彩の天輪', 'wind', 'wheel', 'god', 150, 63),
];
/* v14：試練は上位世界に入ってすぐから挑める。強さは解放の目安に合わせて決まる */
for (const t of TRIALS) t.need -= 16;
const hsl = (h, s, l) => D.GEN.hex(h, s, l);
for (const t of TRIALS) t.def = { id: 'trial_' + t.ken, n: t.n, el: t.el, skill: null, trait: t.trait, art: [t.shape, hsl(t.hue, .8, .2), hsl(t.hue + 25, 1, .74), 1.45, 'crown', 'nova', 'chain'], hp: 1, atk: 1, spd: 2.2, hint: '弱点以外の攻撃は通りにくい。弱点属性をそろえ、大技は見切る。' + D.GEN.TRAIT_HINT[t.trait] };

/* 秘境の出現条件 */
const count = (o) => Object.keys(o || {}).length;
const SECRETS = {
  goldfield: { ken: 'houjou', hint: '稀に現れる黄金の魔物を、何度も追え', goal: 20, unit: '体', val: (s) => s.kills[D.RARE.id] || 0 },
  banquet: { ken: 'boushoku', hint: '喰らうことを惜しまぬ者に、招待状が届く', goal: 300, unit: '回喰らう', val: (s) => s.eats },
  mirage: { ken: 'setsuna', hint: '刹那を見切り続けた者にだけ見える', goal: 100, unit: '回見切る', val: (s) => s.parries },
  secretlab: { ken: 'gudou', hint: '秘伝の融合を解き明かせ', goal: 3, unit: '種の秘伝', val: (s) => count(s.secrets) },
  cradle: { ken: 'kyoshin', hint: '幾度も目覚めた魔核が、扉を開く', goal: 5, unit: '回覚醒', val: (s) => s.awaken.n },
  arena: { ken: 'haisui', hint: '試練を越え続けた先に庭がある', goal: 5, unit: '体の試練を突破', val: (s) => count(s.trials) },
};
/* 条件を満たすと手に入る権能 */
const CONDS = {
  tokigui: { hint: 'スキルを数多く放つ', goal: 3000, unit: '回発動', val: (s) => s.casts },
  issen: { hint: '無限回廊を登る', goal: 10, unit: '層踏破', val: (s) => Math.max(s.deep || 0, s.oldFloor || 0, s.endless) },
  yume: { hint: 'ゲームを閉じて休み、放置の成果を受け取る', goal: 3, unit: '回受け取る', val: (s) => s.rests },
  gyakuri: { hint: '敗北から学ぶ', goal: 20, unit: '回敗北', val: (s) => s.deaths },
};

const open = (s) => s.unlocked >= D.BASE;
/* v14：試練だけは上位世界より先に開く */
const TRIAL_FROM = 32, trialsOpen = (s) => s.unlocked >= TRIAL_FROM;
const hiddenAreas = D.AREAS.map((a, i) => ({ a, i })).filter((x) => x.a.hidden);
const upperCleared = (s) => s.beaten.slice(D.BASE, D.MAIN).filter(Boolean).length;
const hiddenCleared = (s) => hiddenAreas.filter((x) => s.beaten[x.i]).length;
const SLOTS = [
  { d: '最初の権能を入手', ok: (s) => count(s.kens) > 0 },
  { d: '試練の主を3体突破', ok: (s) => count(s.trials) >= 3 },
  { d: '上位世界を8エリア制覇', ok: (s) => upperCleared(s) >= 8 },
  { d: '上位世界16エリアをすべて制覇', ok: (s) => upperCleared(s) >= D.MAIN - D.BASE },
  { d: '秘境6つをすべて制覇', ok: (s) => hiddenCleared(s) >= hiddenAreas.length },
];
const kenSlots = (s) => SLOTS.filter((x) => x.ok(s)).length;
const worn = (s) => (s.kenOn || []).slice(0, kenSlots(s));
const on = (s, id) => !!s.kenOn && s.kenOn.length > 0 && worn(s).includes(id);
const resonance = (s) => { const w = worn(s); return Object.keys(FAM).filter((f) => w.filter((id) => KENID[id].fam === f).length >= 3); };
const res = (s, f) => !!s.kenOn && s.kenOn.length >= 3 && resonance(s).includes(f);
function grant(s, id, ev) {
  if (!KENID[id] || s.kens[id]) return false; s.kens[id] = 1; if (s.kenOn.length < kenSlots(s)) s.kenOn.push(id); ev && ev({ t: 'ken', id }); return true;
}
function toggleKen(s, id) {
  if (!s.kens[id]) return false; const i = s.kenOn.indexOf(id);
  if (i >= 0) { s.kenOn.splice(i, 1); return true; }
  if (s.kenOn.length >= kenSlots(s)) return false; s.kenOn.push(id); return true;
}
const PRIORITY = { boss: ['banshou', 'haou', 'kyou', 'fushi', 'rensa', 'issen', 'tokigui', 'sairin', 'jousai', 'kyuumei', 'haisui', 'kyoshin', 'kage', 'rai', 'setsuna', 'gyakuri', 'gudou', 'houjou', 'boushoku', 'yume'],
  idle: ['gudou', 'houjou', 'boushoku', 'setsuna', 'kage', 'kyuumei', 'issen', 'tokigui', 'kyoshin', 'yume', 'fushi', 'rensa', 'sairin', 'banshou', 'rai', 'jousai', 'haisui', 'haou', 'kyou', 'gyakuri'] };
function autoKen(s, mode = 'boss') { s.kenOn = PRIORITY[mode].filter((id) => s.kens[id]).slice(0, kenSlots(s)); }
/* 構成の保存：スキル・権能をまとめて */
function savePreset(s, i) { s.presets[i] = { slots: s.slots.slice(), ken: s.kenOn.slice() }; }
function loadPreset(s, i) {
  const p = s.presets[i]; if (!p) return false;
  const seen = new Set();
  s.slots = s.slots.map((_, k) => { const raw = p.slots[k]; if (!raw) return null; const id = hooks.alias(s, raw); if (!s.skills[id] || seen.has(id) || k >= C.slotCount(s)) return null; seen.add(id); return id; });
  s.kenOn = p.ken.filter((id) => s.kens[id]).slice(0, kenSlots(s)); return true;
}
/* 秘境の発見と、条件で手に入る権能 */
function discover(s, ev) {
  if (!open(s)) return;
  for (const { a, i } of hiddenAreas) { const q = SECRETS[a.id]; if (!s.found[a.id] && q.val(s) >= q.goal) { s.found[a.id] = 1; ev && ev({ t: 'found', area: i }); } }
  for (const [id, q] of Object.entries(CONDS)) if (!s.kens[id] && q.val(s) >= q.goal) grant(s, id, ev);
  for (const { a, i } of hiddenAreas) if (s.beaten[i]) grant(s, SECRETS[a.id].ken, ev);
}

/* ---------- 保存 ---------- */
const prevExtra = hooks.extra, prevClean = hooks.sanitize, prevStats = hooks.stats;
hooks.extra = () => ({ ...prevExtra(), kens: {}, kenOn: [], trials: {}, found: {}, presets: [null, null, null], casts: 0, rests: 0 });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const n = (x) => (Number.isFinite(x) && x >= 0 ? Math.floor(Math.min(x, 1e12)) : 0);
  s.casts = n(raw.casts); s.rests = n(raw.rests);
  s.kens = Object.fromEntries(Object.keys(raw.kens || {}).filter((k) => KENID[k]).map((k) => [k, 1]));
  s.trials = Object.fromEntries(TRIALS.filter((t) => (raw.trials || {})[t.ken]).map((t) => [t.ken, 1]));
  s.found = Object.fromEntries(hiddenAreas.filter((x) => (raw.found || {})[x.a.id]).map((x) => [x.a.id, 1]));
  s.kenOn = (Array.isArray(raw.kenOn) ? raw.kenOn : []).filter((k, i, a) => s.kens[k] && a.indexOf(k) === i).slice(0, 5);
  const list = (x) => (Array.isArray(x) ? x.filter((v) => v === null || typeof v === 'string').slice(0, 8) : []);
  s.presets = [0, 1, 2].map((i) => { const p = (raw.presets || [])[i]; return p ? { slots: list(p.slots), ken: list(p.ken) } : null; });
  if (D.AREAS[s.area] && D.AREAS[s.area].hidden && !s.found[D.AREAS[s.area].id]) s.area = D.BASE;
};
hooks.stats = (s, st) => {
  st = prevStats(s, st); if (!s.kenOn || !s.kenOn.length) return st;
  if (on(s, 'kyoshin')) st.hp = Math.round(st.hp * 1.4);
  if (res(s, 'atk')) st.atk = Math.round(st.atk * 1.2);
  if (res(s, 'def')) { st.hp = Math.round(st.hp * 1.2); st.def = Math.round(st.def * 1.2); }
  return st;
};
hooks.offline = (s) => ({ cap: (on(s, 'houjou') ? 16 : 12) * 3600, rate: on(s, 'yume') ? 1.4 : 1 });
const baseOffline = C.offline;
C.offline = (s, now) => { const r = baseOffline(s, now); if (r) s.rests++; return r; };

/* ---------- 戦闘 ---------- */
const P = Game.prototype, o = {};
for (const k of ['spawn', 'use', 'hit', 'hurt', 'win', 'lose', 'tick', 'mult', 'effAtk', 'cdRate', 'parryWindow', 'counter', 'unleash', 'key', 'setArea', 'retreat', 'challenge', 'canEnter', 'learnMult', 'critRate', 'critMult']) o[k] = P[k];
const has = (g, id) => on(g.s, id);
P.canEnter = function (i) { const a = D.AREAS[i]; return !!(a && a.hidden && open(this.s) && this.s.found[a.id]); };
P.canTrial = function (i) { const t = TRIALS[i]; return !!t && trialsOpen(this.s) && this.s.unlocked >= t.need; };
const TT = { hp: 1, atk: 1.3, each: [3.4, 1.15, 1.85, 3.2, 2.8, 3.2, 1.15, 3.4, 3.2, 2.5] };
C.TRIALTUNE = TT;
P.startTrial = function (i) { if (!this.canTrial(i)) return false; this.trial = i; this.bossMode = true; this.enemy = null; this.wait = .8; this.reset(); this.cds = {}; return true; };
P.retreat = function () { this.trial = null; return o.retreat.call(this); };
P.setArea = function (i) { const r = o.setArea.call(this, i); if (r) this.trial = null; return r; };
P.challenge = function () { this.trial = null; return o.challenge.call(this); };
P.key = function (e) { return e.trial ? 't:' + e.trial : o.key.call(this, e); };
P.spawn = function () {
  const s = this.s; this.undying = false;
  if (this.trial === null || this.trial === undefined) {
    o.spawn.call(this);
    const e = this.enemy;
    if (has(this, 'gudou')) e.exp = Math.round(e.exp * 1.25);
    if (res(s, 'tour')) e.exp = Math.round(e.exp * 1.2);
    if (has(this, 'houjou')) e.gold = Math.round(e.gold * 1.5);
    return;
  }
  const t = TRIALS[this.trial], ref = Math.min(D.MAIN - 1, t.need), lv = D.AREAS[ref].lv + 6, st = C.enemyStats(t.def, lv, 'boss', ref);
  const hp = Math.round(st.hp * TT.hp * TT.each[this.trial]), atk = Math.round(st.atk * TT.atk);
  this.enemy = { def: t.def, lv, ai: ref, elite: false, boss: true, trial: t.ken, tint: 0, name: '試練・' + t.n, max: hp, hp, atk, dfn: st.def, exp: st.exp, gold: st.gold,
    timer: 1.8, st: {}, charge: 0, chargeT: 2.7, chargeCd: 6, barrier: 0, barrierCd: 5, enraged: false, age: 0, life: 0 };
  this.emit({ t: 'spawn' });
};
P.win = function () {
  const e = this.enemy, s = this.s; if (!e || e.done) return;
  if (e.trial) {
    e.done = true; e.hp = 0; const first = !s.trials[e.trial], mats = 30, exp = Math.max(1, Math.round(e.exp * C.expMod(s.lv, e.lv))), gold = e.gold * (first ? 3 : 1);
    s.gold += gold; s.mats[e.ai] += mats; s.bossWins++; s.totalKills++; delete s.analysis[this.key(e)];
    this.emit({ t: 'win', exp, gold, mats, area: e.ai, boss: true });
    s.trials[e.trial] = 1; this.trial = null; this.bossMode = false; this.wait = 2.4;
    this.emit({ t: 'trialwin', id: e.trial, first });
    grant(s, e.trial, (x) => this.emit(x));
    C.gainExp(s, exp, (x) => this.emit(x)); if (s.autoStat) C.spreadStats(s);
    discover(s, (x) => this.emit(x)); return;
  }
  const before = s.mats.slice(); o.win.call(this);
  const k = (has(this, 'houjou') ? .5 : 0) + (res(s, 'tour') ? .2 : 0);
  if (k) s.mats.forEach((m, i) => { const d = m - before[i]; if (d > 0) s.mats[i] += Math.floor(d * k + this.rng()); });
  discover(s, (x) => this.emit(x));
};
P.lose = function () {
  const e = this.enemy, s = this.s, h = this.hero;
  if (has(this, 'fushi') && !this.undying && e && !e.done) { this.undying = true; h.hp = C.heroStats(s).hp * .3; this.emit({ t: 'undying' }); return; }
  if (has(this, 'gyakuri') && e && (e.boss || e.elite)) { const k = this.key(e); s.analysis[k] = Math.min(9, (s.analysis[k] || 0) + 1); }
  const r = o.lose.call(this); this.trial = null; this.chain = 0; return r;
};
P.learnMult = function () { return o.learnMult.call(this) * (has(this, 'gudou') ? 2 : 1); };
P.critRate = function () { return has(this, 'rai') && this.hero.burstT > 0 ? 1 : o.critRate.call(this); };
P.critMult = function () { return o.critMult.call(this) + (has(this, 'issen') ? .8 : 0); };
P.cdRate = function () { return o.cdRate.call(this) * (has(this, 'tokigui') ? 1.25 : 1); };
P.parryWindow = function () { return o.parryWindow.call(this) + (has(this, 'kyou') ? .5 : 0); };
P.counter = function () { if (has(this, 'kyou')) for (const k in this.cds) this.cds[k] = 0; return o.counter.call(this); };
P.unleash = function () { const r = o.unleash.call(this); if (r) { if (has(this, 'rai')) this.hero.burstT += 4; this.burstMax = this.hero.burstT; } return r; };
P.mult = function (el) {
  let m = o.mult.call(this, el); const e = this.enemy, weak = (D.WEAK[e.def.el] || []).includes(el);
  if (has(this, 'banshou')) { if (weak) m *= 1.35; else if (el !== 'none' && el === e.def.el) m /= .55; }
  if (e.trial && !weak) m *= .65;
  return m;
};
P.effAtk = function () {
  let a = o.effAtk.call(this); const s = this.s; if (!s.kenOn || !s.kenOn.length) return a;
  const h = this.hero, e = this.enemy, max = C.heroStats(s).hp, ratio = Math.max(0, Math.min(1, h.hp / max));
  if (has(this, 'jousai') && h.shield > 0) a *= 1.3;
  if (has(this, 'setsuna') && e && e.age < 8) a *= 1.6;
  if (has(this, 'kyoshin')) a *= 1 + .25 * ratio;
  if (has(this, 'haisui') && ratio <= .5) a *= 1.6;
  return a;
};
P.hit = function (raw, el, opt = {}) {
  const e = this.enemy; if (!e || e.hp <= 0) return 0;
  if (has(this, 'haou') && (e.boss || e.elite)) raw *= 1.35;
  if (!opt.auto) { if (has(this, 'rensa') && this.chain) raw *= 1 + .08 * this.chain; if (this.rainbow && has(this, 'sairin')) raw *= 1.25; }
  const d = o.hit.call(this, raw, el, opt);
  if (d && has(this, 'kyuumei') && this.hero.hp > 0) { const max = C.heroStats(this.s).hp; this.hero.hp = Math.min(max, this.hero.hp + Math.min(d * .02, max * .015)); }
  if (opt.swing && has(this, 'kage') && this.enemy === e && !e.done) o.hit.call(this, raw * .35, 'dark', { auto: true });
  return d;
};
P.use = function (i) {
  if (!this.canUse(i)) return false;
  const s = this.s, id = s.slots[i], sk = SKILL[id];
  this.rainbow = !!this.lastEl && this.lastEl !== sk.el; this.lastEl = sk.el;
  const r = o.use.call(this, i); this.rainbow = false;
  if (r) {
    s.casts++; this.chain = Math.min(5, (this.chain || 0) + 1); this.chainT = 8;
    if (sk.shield && has(this, 'jousai') && this.hero.shield > 0) this.hero.shield = Math.round(this.hero.shield * 1.5);
    if (has(this, 'gudou') && s.skills[id]) s.skills[id].pro += .4;
  }
  return r;
};
P.hurt = function (v, big) { if (has(this, 'haisui') && this.hero.hp <= C.heroStats(this.s).hp * .5) v *= .8; return o.hurt.call(this, v, big); };
P.tick = function (dt) {
  if (this.chainT > 0 && (this.chainT -= dt) <= 0) this.chain = 0;
  if (this.offer && has(this, 'boushoku') && this.offer.t < this.offer.max - 1) this.eat(.6);
  if ((this.seek = (this.seek || 0) + dt) > 2) { this.seek = 0; discover(this.s, (x) => this.emit(x)); }
  return o.tick.call(this, dt);
};

Object.assign(C, { TRIAL_FROM, trialsOpen, FAM, KEN, KENID, TRIALS, SECRETS, CONDS, SLOTS, open, hiddenAreas, upperCleared, hiddenCleared, kenSlots, kenOn: on, worn, resonance, grant, toggleKen, autoKen, savePreset, loadPreset, discover });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
