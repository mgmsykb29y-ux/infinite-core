/* ゲームロジック（画面に依存しない） */
(function (root) {
const D = typeof module !== 'undefined' ? require('./data4.js') : root.DATA;
const OFFLINE_CAP = 12 * 3600, OFFLINE_RATE = .5, REGIONS = 3;

/* 第2段階の仕組み（stage2.js）が差し込む場所 */
const hooks = { offline: () => ({ cap: OFFLINE_CAP, rate: 1 }), extra: () => ({}), prepare: () => {}, sanitize: () => {}, stats: (s, st) => st, alias: (s, id) => id, power: () => 1, cd: () => 1, learned: () => {}, scale: () => [1, 1] };
const SKILL = Object.fromEntries(D.SKILLS.map((s) => [s.id, s]));
const ENEMY = {};
D.AREAS.forEach((a, ai) => [...a.enemies, a.boss].forEach((e) => (ENEMY[e.id] = { ...e, area: ai, isBoss: e === a.boss })));
ENEMY[D.RARE.id] = { ...D.RARE, area: -1 };

function newState(now) {
  return { ...hooks.extra(), layout: 3, v: 2, created: now, lastSeen: now, maxSeen: now, lv: 1, exp: 0, gold: 0, pts: 0, stat: { str: 0, vit: 0, grd: 0 }, autoStat: false,
    skills: { ember: { lv: 1, pro: 0 }, mend: { lv: 1, pro: 0 } }, slots: ['ember', 'mend', null, null, null, null], autoSkill: false,
    mats: D.AREAS.map(() => 0), gear: { weapon: 0, armor: 0, charm: 0 }, area: 0, unlocked: 0, progress: D.AREAS.map(() => 0), region: D.AREAS.map(() => 0),
    analysis: {}, beaten: D.AREAS.map(() => false), endless: 0, endlessKills: 0, kills: {}, totalKills: 0, bossWins: 0, eliteWins: 0, upgrades: 0, deaths: 0, pity: {},
    missions: { kill: 0, learn: 0, up: 0, gear: 0, elite: 0 }, tut: {}, tutOff: false, seenStory: [], settings: { sound: true, shake: true, shakeSoft: false, vibe: true, vol: .6, bgmVol: .6, textSize: 0 } };
}
/* 旧版（エリア8つ）のセーブを新しい世界に引き継ぐ */
function migrate(raw, now) {
  const b = newState(now), idx = (id) => D.AREAS.findIndex((a) => a.id === id), old = D.OLD_ORDER;
  const s = { ...raw, v: 2, mats: b.mats.slice(), progress: b.progress.slice(), region: b.region.slice(), beaten: b.beaten.slice() };
  old.forEach((id, k) => { const i = idx(id); s.mats[i] = (raw.mats && raw.mats[k]) || 0; if (raw.beaten && raw.beaten[k]) { s.beaten[i] = true; s.region[i] = REGIONS - 1; } });
  const u = Math.min(old.length, raw.unlocked || 0);
  s.unlocked = u < old.length ? idx(old[u]) : idx(old[old.length - 1]) + 1;
  s.area = Math.min(s.unlocked, raw.area < old.length ? idx(old[raw.area || 0]) : s.unlocked);
  for (let i = 0; i < s.unlocked; i++) { s.beaten[i] = true; s.region[i] = REGIONS - 1; }
  s.endless = 0; s.endlessKills = 0; s.seenStory = []; s.tut = {};
  s.upgrades = Object.values(raw.skills || {}).reduce((n, k) => n + Math.max(0, ((k && k.lv) || 1) - 1), 0);
  return s;
}
/* 読み込んだデータを安全な形に整える */
function sanitize(raw, now) {
  if (!raw || typeof raw !== 'object' || (raw.v !== 1 && raw.v !== 2) || !raw.stat || !raw.skills) throw new Error('このゲームのセーブデータではありません');
  if (raw.v === 1) raw = migrate(raw, now);
  hooks.prepare(raw);
  const b = newState(now), s = { ...b, ...raw };
  const num = (x, d, max = 1e15) => (Number.isFinite(x) && x >= 0 ? Math.min(x, max) : d);
  s.lv = Math.max(1, Math.floor(num(s.lv, 1, 1e8)));
  for (const k of ['endless', 'endlessKills', 'totalKills', 'bossWins', 'eliteWins', 'upgrades', 'deaths']) s[k] = Math.floor(num(s[k], 0));
  /* 持ち物の数は大きくなるので、上限をとても高くしておく */
  for (const k of ['exp', 'gold', 'pts']) s[k] = Math.floor(num(s[k], 0, 1e60));
  s.stat = { str: num(s.stat.str, 0, 1e60), vit: num(s.stat.vit, 0, 1e60), grd: num(s.stat.grd, 0, 1e60) };
  s.gear = { ...b.gear, ...s.gear }; for (const k in b.gear) s.gear[k] = Math.floor(num(s.gear[k], 0, 1e5));
  for (const k of ['mats', 'progress', 'region', 'beaten']) s[k] = b[k].map((d, i) => (Array.isArray(raw[k]) && raw[k][i] !== undefined ? raw[k][i] : d));
  s.region = s.region.map((x) => Math.min(REGIONS - 1, Math.floor(num(x, 0))));
  s.skills = Object.fromEntries(Object.entries(s.skills).filter(([k, v]) => SKILL[k] && v).map(([k, v]) => [k, { lv: Math.max(1, Math.floor(num(v.lv, 1, 1e5))), pro: num(v.pro, 0) }]));
  s.slots = b.slots.map((_, i) => (Array.isArray(raw.slots) && s.skills[raw.slots[i]] ? raw.slots[i] : null));
  s.unlocked = Math.min(D.MAIN, Math.floor(num(s.unlocked, 0)));
  s.area = Math.floor(num(s.area, 0));
  /* 48エリア版で無限回廊にいた人は、回廊のまま引き継ぐ */
  if (raw.layout !== 3 && raw.area === D.BASE && s.unlocked >= D.BASE) s.area = D.ENDLESS;
  s.layout = 3;
  if (!(s.area === D.ENDLESS && s.unlocked >= D.BASE) && !(D.AREAS[s.area] && D.AREAS[s.area].hidden)) s.area = Math.min(s.area, s.unlocked, D.MAIN - 1);
  s.settings = { ...b.settings, ...(raw.settings || {}) };
  { const o = s.settings, r = raw.settings || {}, v = (x, d) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : d);
    /* 以前は音量が1つ、画面の揺れと端末の振動も1つだった */
    o.vol = v(o.vol, .6); o.bgmVol = v(r.bgmVol, o.vol); o.vibe = (r.vibe === undefined ? o.shake : r.vibe) !== false; o.shakeSoft = !!o.shakeSoft; o.textSize = [1, 2].includes(o.textSize) ? o.textSize : 0; }
  s.missions = { ...b.missions, ...(raw.missions || {}) }; s.tut = { ...(raw.tut || {}) }; s.analysis = { ...(raw.analysis || {}) };
  s.kills = { ...(raw.kills || {}) }; s.pity = { ...(raw.pity || {}) }; s.seenStory = Array.isArray(raw.seenStory) ? raw.seenStory : [];
  s.lastSeen = num(raw.lastSeen, now); s.maxSeen = num(raw.maxSeen, s.lastSeen);
  hooks.sanitize(raw, s);
  return s;
}

const expNeed = (lv) => Math.floor(22 * Math.pow(lv, 1.55) + 8);
const cleared = (s, id) => !!s.beaten[D.AREAS.findIndex((a) => a.id === id)];
const gearMile = (l) => 1 + .1 * Math.floor(l / 10); /* 10段階ごとの節目ボーナス */
function heroStats(s) {
  const r = D.rankup(s.lv).cur.m * (cleared(s, 'castle') ? 1.1 : 1) * (cleared(s, 'heaven') ? 1.1 : 1) * (cleared(s, 'star') ? 1.1 : 1) * Math.pow(1.07, D.POWER.filter((id) => cleared(s, id)).length), g = s.gear;
  return hooks.stats(s, {
    hp: Math.round((130 + 24 * s.lv + 16 * s.stat.vit) * r * (1 + .06 * g.armor) * gearMile(g.armor)),
    atk: Math.round((15 + 3.6 * s.lv + 2.2 * s.stat.str) * r * (1 + .065 * g.weapon) * gearMile(g.weapon)),
    def: Math.round((6 + 1.7 * s.lv + 1.7 * s.stat.grd) * r * (1 + .05 * g.armor) * gearMile(g.armor)),
    spd: Math.max(.6, 1.1 - .012 * Math.min(g.charm, 42)),
    crit: Math.min(.6, .08 + .008 * g.charm),
  });
}
const slotCount = (s) => 3 + (s.lv >= 4) + (cleared(s, 'plain') ? 1 : 0) + (s.lv >= 30);
const slotHint = (s) => (s.lv < 4 ? 'Lv4でスキル枠+1' : !cleared(s, 'plain') ? '「はじまりの草原」制覇でスキル枠+1' : s.lv < 30 ? 'Lv30でスキル枠+1' : '');
const LEVEL_GIFTS = { 2: 'coreburst', 6: 'instinct' };

const isEndless = (s) => s.area === D.ENDLESS;
/* 回廊の魔晶は、最深層1につき1%増える */
const GOLD_DEEP = .01;
const goldMul = (s) => (isEndless(s) ? 1 + GOLD_DEEP * (s.deep || 0) : 1);
/* 回廊の経験値の保証：稼ぎ場で1時間戦うと、今のレベルの約1.5%は上がる。
   最深記録に見合うレベルを大きく超えると保証は弱まるので、深く潜るほど育つ */
const DEEP_RATE = .015, DEEP_OVER = 1.5, DEEP_GAP = 4, DEEP_OFF = .56;
/* [層, その層に見合うレベル]（自動戦闘の計測から） */
const DEEP_REF = [[0, 500], [30, 700], [60, 1000], [88, 2000], [146, 10000], [194, 40000], [230, 1e5], [310, 1e6]];
function deepRef(d) {
  let i = 1; while (i < DEEP_REF.length - 1 && d > DEEP_REF[i][0]) i++;
  const [d0, a] = DEEP_REF[i - 1], [d1, b] = DEEP_REF[i];
  return Math.round(a * Math.pow(b / a, (d - d0) / (d1 - d0)));
}
const deepFit = (s) => Math.min(1, (deepRef(s.deep || 0) * DEEP_OVER / s.lv) ** 2);
/* sec 秒ぶんの戦いで保証される経験値 */
const deepExp = (s, sec) => (isEndless(s) && sec > 0 ? Math.round(expNeed(s.lv) * s.lv * DEEP_RATE * (sec / 3600) * deepFit(s)) : 0);
/* 前の撃破からの時間ぶんを、撃破の経験値の下限にする */
function killExp(g, base) { const sec = g.gap || 0; g.gap = 0; return Math.max(base, deepExp(g.s, sec)); }
const endlessLv = (s) => D.AREAS[D.BASE - 1].lv + 8 + s.endless * 4;
/* 敵の強さは「そのレベルの標準的な主人公」を基準に決める。戦闘の長さが世界のどこでも安定する */
function refHero(L) {
  const H = L < 4 ? L : L + 8, r = 1 + Math.min(H, 220) * .0068, g = Math.max(0, L - 4) * .27, mi = 1 + g / 100;
  return { atk: (15 + 6.5 * H) * r * (1 + .065 * g) * mi, hp: (130 + 38 * H) * r * (1 + .06 * g) * mi, def: (6 + 3 * H) * r * (1 + .05 * g) * mi };
}
function enemyStats(def, lv, kind = 'normal', ai = 0) {
  const h = refHero(lv), dps = h.atk * (1.15 + Math.min(lv, 160) / 19 + Math.max(0, lv - 160) / 60);
  const secs = kind === 'boss' ? 16 + Math.min(ai, 18) * 6 : kind === 'elite' ? 8 + Math.min(ai, 16) * 1.6 : 1.9 + Math.min(10, lv / 11);
  const per = h.hp * (kind === 'boss' ? .026 + Math.min(ai, 16) * .0042 : kind === 'elite' ? .034 + Math.min(ai, 16) * .0024 : .026 + Math.min(.036, lv * .00034));
  const d = per * def.atk, atk = (d + Math.sqrt(d * d + 6 * d * h.def)) / 2; /* 防御で減った後が per になる値 */
  const base = expNeed(lv) / Math.min(15, 1.05 + lv * .27);
  const wh = 1 + Math.max(0, Math.min(ai, 16) - 1) * 0.22, wa = 1 + Math.max(0, Math.min(ai, 16) - 3) * 0.085, wb = kind === 'boss' ? 1 + Math.max(0, Math.min(ai, 16) - 2) * 0.055 : 1;
  const m = kind === 'boss' ? [14, 9, 14] : kind === 'elite' ? [3.5, 3, 4] : [1, 1, 1];
  const [sh, sa] = hooks.scale(ai, kind);
  return { hp: Math.max(8, Math.round(dps * secs * .82 * def.hp * wh * sh)), atk: Math.round(atk * wa * wb * sa), def: Math.round(h.atk * .14),
    exp: Math.round(base * m[0]), gold: Math.round((5 + 1.5 * lv) * m[2]) };
}
/* 主人公が敵より弱いほど経験値が増え、強くなりすぎると減る */
function expMod(heroLv, enemyLv, floor = .2) { const d = enemyLv - heroLv; return d > 0 ? Math.min(3, 1 + d * .13) : d < -5 ? Math.max(floor, 1 + (d + 5) * .055) : 1; }
/* 回廊だけは、格下からの経験値が減りすぎないようにする（敵のレベルが深さ分しか上がらないため） */
const expFor = (s, enemyLv) => expMod(s.lv, enemyLv, isEndless(s) ? .5 : .2);

function skillPower(s, id) {
  const k = s.skills[id], sk = SKILL[id];
  /* Lv50を超えると伸びはゆるやかになる（後半の強さが跳ね上がりすぎないように） */
  const step = Math.floor(k.lv / 10);
  return D.RANKS[sk.rank].m * (1 + .1 * (Math.min(k.lv, 50) - 1) + .025 * Math.max(0, k.lv - 50)) * (1 + .2 * Math.min(5, step) + .03 * Math.max(0, step - 5)) * (1 + .05 * Math.min(12, proLevel(k.pro))) * hooks.power(s, id);
}
const proLevel = (p) => Math.floor(Math.sqrt(p / 12));
const upgradeCost = (s, id) => Math.floor(30 * D.RANKS[SKILL[id].rank].m ** 2 * Math.pow(s.skills[id].lv, 1.55));
/* 強化Lv5ごとに再使用時間が短くなる（最大30%） */
const cooldown = (s, id) => +(SKILL[id].cd * (1 - Math.min(.3, .05 * Math.floor(((s.skills[id] || {}).lv || 1) / 5))) * hooks.cd(s, id)).toFixed(1);
/* 強化の上限はエリア制覇と回廊の踏破で伸び続ける */
const capDepth = (s) => Math.max(s.deep || 0, s.oldFloor || 0);
const skillCap = (s) => 5 + s.unlocked * 3 + capDepth(s);
const gearCap = (s) => 5 + s.unlocked * 4 + capDepth(s) * 2;
function upgradeSkill(s, id) { if (!s.skills[id] || s.skills[id].lv >= skillCap(s)) return false; const c = upgradeCost(s, id); if (s.gold < c) return false; s.gold -= c; s.skills[id].lv++; s.upgrades++; return true; }

const GEAR = { weapon: { n: '核喰らいの剣', d: '攻撃力 +9%', kind: '武器', names: ['錆びた剣', '核喰らいの剣', '血染めの魔剣', '竜断ちの大剣', '神喰らいの刃', '創世の剣'] },
  armor: { n: '影纏いの外套', d: 'HP +8% / 防御 +7%', kind: '防具', names: ['旅の外套', '影纏いの外套', '魔鋼の鎧衣', '竜鱗の戦衣', '神威の法衣', '虚空の衣'] },
  charm: { n: '深淵の護符', d: '会心率 +0.8% / 攻撃速度上昇', kind: '護符', names: ['欠けた護符', '深淵の護符', '魔眼の首飾り', '竜心の宝玉', '神核の環', '無窮の印'] } };
const NAMES = typeof module !== 'undefined' ? require('./names.js') : root.NAMES;
const gearName = (s, k) => { const i = Math.floor(s.gear[k] / 10), n = GEAR[k].names; return i < n.length ? n[i] : NAMES.gear(k, i - n.length); };
const GEAR_OFF = { weapon: 0, armor: 1, charm: 2 };
function gearCost(s, k) {
  const l = s.gear[k], tier = Math.min(D.MAIN - 1, Math.floor((l + GEAR_OFF[k]) / 3));
  return { gold: Math.floor(30 * Math.pow(l + 1, 1.7)), mat: tier, n: 3 + Math.floor(l * .6) };
}
function upgradeGear(s, k) { const c = gearCost(s, k); if (s.gear[k] >= gearCap(s) || s.gold < c.gold || s.mats[c.mat] < c.n) return false; s.gold -= c.gold; s.mats[c.mat] -= c.n; s.gear[k]++; return true; }

function addStat(s, k, n) { n = Math.min(n, s.pts); s.pts -= n; s.stat[k] += n; return n; }
function spreadStats(s) { const n = s.pts; if (!n) return; const a = Math.ceil(n * .45), b = Math.ceil((n - a) * .6); addStat(s, 'str', a); addStat(s, 'vit', b); addStat(s, 'grd', s.pts); }
function gainExp(s, x, ev) {
  s.exp += x; let up = 0; const before = D.rankup(s.lv).i, slots = slotCount(s);
  while (s.exp >= expNeed(s.lv)) { s.exp -= expNeed(s.lv); s.lv++; s.pts += 3; up++; }
  if (up) {
    if (s.autoStat) spreadStats(s);
    ev && ev({ t: 'level', up, lv: s.lv });
    for (const [lv, id] of Object.entries(LEVEL_GIFTS)) if (s.lv >= +lv && !s.skills[id]) learn(s, id, ev);
    if (D.rankup(s.lv).i > before) ev && ev({ t: 'rankup', n: D.rankup(s.lv).cur.n });
    if (slotCount(s) > slots) ev && ev({ t: 'slot' });
  }
  return up;
}
function learn(s, id, ev) {
  id = hooks.alias(s, id);
  if (s.skills[id]) { s.skills[id].pro += 30; ev && ev({ t: 'dup', id }); return false; }
  s.skills[id] = { lv: 1, pro: 0 }; hooks.learned(s, id);
  const free = s.slots.findIndex((x, i) => !x && i < slotCount(s)); if (free >= 0) s.slots[free] = id;
  ev && ev({ t: 'learn', id }); return true;
}

/* 使命：いつでも次の小目標がある。達成数に上限はない */
const MISSIONS = {
  kill: { n: '魔物を討て', goal: (t) => 10 + t * 30 + t * t * 5, val: (s) => s.totalKills },
  learn: { n: '力を喰らえ（スキル習得数）', goal: (t) => 4 + t * 3, val: (s) => Object.keys(s.skills).length, max: () => D.SKILLS.length },
  up: { n: 'スキルを鍛えよ（強化回数）', goal: (t) => 1 + t * 4 + t * t, val: (s) => s.upgrades },
  gear: { n: '装備を鍛えよ（合計段階）', goal: (t) => 2 + t * 4, val: (s) => s.gear.weapon + s.gear.armor + s.gear.charm },
  elite: { n: '番人と主を倒せ', goal: (t) => 1 + t * 3, val: (s) => s.eliteWins + s.bossWins },
};
function mission(s, k) {
  const m = MISSIONS[k], t = s.missions[k] || 0; let goal = m.goal(t); const max = m.max && m.max();
  if (max) goal = Math.min(goal, max);
  const done = max && t > 0 && m.goal(t - 1) >= max;
  const lv = Math.max(1, s.lv), ai = Math.min(D.MAIN - 1, s.unlocked);
  return { k, n: m.n, tier: t + 1, goal, val: Math.min(m.val(s), goal), ready: !done && m.val(s) >= goal, done, gold: Math.round((5 + 1.5 * lv) * (12 + t * 3)), pts: 3 + t, mats: 4 + t, ai };
}
function claim(s, k) { const m = mission(s, k); if (!m.ready) return null; s.missions[k] = m.tier; s.gold += m.gold; s.pts += m.pts; s.mats[m.ai] += m.mats; if (s.autoStat) spreadStats(s); return m; }

class Game {
  constructor(state, rng = Math.random) { this.s = state; this.rng = rng; this.events = []; this.cds = {}; this.hero = { hp: heroStats(state).hp, shield: 0, reflect: 0, buffs: {}, timer: .6 }; this.enemy = null; this.wait = .4; this.bossMode = false; }
  emit(e) { this.events.push(e); }
  cdRate() { return 1; }
  spdRate() { return 1; }
  need() { const s = this.s; return isEndless(s) ? (s.run ? 3 : 20) : D.AREAS[s.area].need[s.region[s.area]]; }
  bossReady() { const s = this.s; return isEndless(s) ? !!s.run && s.endlessKills >= this.need() : s.region[s.area] === REGIONS - 1 && s.progress[s.area] >= this.need(); }
  eliteDue() { const s = this.s; return !isEndless(s) && !s.beaten[s.area] && s.region[s.area] < REGIONS - 1 && s.progress[s.area] >= this.need(); }
  canEnter() { return false; }
  learnMult() { return 1; }
  critRate() { return heroStats(this.s).crit; }
  critMult() { return cleared(this.s, 'volcano') ? 2.2 : 1.8; }
  setArea(i) {
    /* 順に進むエリアをすべて制覇した先は、無限回廊 */
    if (i === D.MAIN && this.s.unlocked >= D.MAIN) i = D.ENDLESS;
    const ok = i === D.ENDLESS ? this.s.unlocked >= D.BASE : D.AREAS[i] && (D.AREAS[i].hidden ? this.canEnter(i) : i <= this.s.unlocked);
    if (!ok) return false; this.s.area = i; this.bossMode = false; this.enemy = null; this.wait = .4; this.reset(); return true; }
  reset() { const h = this.hero; h.hp = heroStats(this.s).hp; h.shield = 0; h.reflect = 0; h.buffs = {}; }
  challenge() { if (!this.bossReady() || this.bossMode) return false; this.bossMode = true; this.enemy = null; this.wait = .8; this.reset(); this.cds = {}; return true; }
  retreat() { this.bossMode = false; this.enemy = null; this.wait = .4; this.reset(); }

  spawn() {
    const s = this.s, r = this.rng; let def, lv, tint = 0, prefix = '', ai = s.area;
    const elite = !this.bossMode && this.eliteDue();
    if (isEndless(s)) {
      const base = D.AREAS.slice(0, D.BASE), pool = base.flatMap((a) => a.enemies), bosses = base.map((a) => a.boss);
      def = this.bossMode ? bosses[s.endless % bosses.length] : pool[Math.floor(r() * pool.length)];
      lv = endlessLv(s) + (this.bossMode ? 3 : Math.floor(r() * 3)); ai = D.BASE - 1;
      tint = 60 + ((s.endless * 47) % 250);
      prefix = ['虚ろなる', '異界の', '深淵の', '星喰いの', '終焉の', '原初の'][s.endless % 6];
    } else {
      const a = D.AREAS[s.area], rg = s.region[s.area];
      def = this.bossMode ? a.boss : elite ? a.enemies[(rg * 2 + 1) % 5] : a.enemies[Math.floor(r() * Math.min(5, 3 + rg + (s.beaten[s.area] ? 2 : 0)))];
      /* 最初はスライムとゴブリンから */
      if (!this.bossMode && !elite && s.area === 0 && s.totalKills < 6) def = a.enemies[s.totalKills % 2];
      if (a.hidden) ai = a.ai;
      const nx = D.AREAS[s.area + 1], span = nx && !nx.hidden && !a.hidden ? nx.lv - a.lv : 12;
      lv = a.lv + Math.round(span * (this.bossMode ? .85 : rg * .28 + (elite ? .2 : r() * .14)));
    }
    if (!this.bossMode && !elite && s.totalKills > 15 && r() < .012) def = D.RARE;
    const kind = this.bossMode ? 'boss' : elite ? 'elite' : 'normal';
    const st = enemyStats(def, lv, kind, ai);
    if (def === D.RARE) { st.hp *= 1; st.exp *= 8; st.gold *= 12; }
    if (isEndless(s)) { const k = Math.pow(1 + s.endless / 40, 1.35); st.hp = Math.round(st.hp * k); st.atk = Math.round(st.atk * Math.pow(1 + s.endless / 60, 1.15)); }
    const name = elite ? '番人・' + def.n : (prefix && def !== D.RARE ? prefix : '') + def.n;
    this.enemy = { def, lv, ai, elite, boss: this.bossMode, tint, name, max: st.hp, hp: st.hp, atk: st.atk, dfn: st.def, exp: st.exp, gold: st.gold,
      timer: 1.8, st: {}, charge: 0, chargeT: ai < 2 ? 4 : ai < 5 ? 3.5 : 3, chargeCd: ai < 2 ? 9 : 7, barrier: 0, barrierCd: 6, enraged: false, age: 0, life: def === D.RARE ? 30 : 0 };
    this.emit({ t: 'spawn', elite });
  }

  /* 敗北するほど魔核が敵を解析して有利になる（ボスと番人） */
  analysis() { const e = this.enemy; return e && (e.boss || e.elite) ? Math.min(10, this.s.analysis[this.key(e)] || 0) : 0; }
  key(e) { return (isEndless(this.s) ? 'x' + this.s.endless : this.s.area) + (e.boss ? 'b' : 'e' + this.s.region[this.s.area]); }

  effAtk() { const b = this.hero.buffs.atk; return heroStats(this.s).atk * (b ? 1 + b.v : 1); }
  mult(el) { const e = this.enemy.def.el; if (el === 'space' || el === 'time') return 1.2; if (D.WEAK[e].includes(el)) return 1.7; if (el !== 'none' && el === e) return .55; return 1; }
  hit(raw, el, o = {}) {
    const e = this.enemy; if (!e || e.hp <= 0) return 0;
    let dfn = e.dfn * (e.st.break ? .45 : 1); const trait = e.boss && e.def.trait; if (trait === 'armor') dfn *= e.st.break ? 1 : 2.4;
    const m = this.mult(el) * (1 + .1 * this.analysis()), crit = this.rng() < this.critRate();
    let d = raw * (raw / (raw + dfn * 1.4)) * m * (crit ? this.critMult() : 1) * (.92 + this.rng() * .16);
    if (e.barrier > 0) {
      const br = d * (this.mult(el) > 1.5 ? 4 : .6); e.barrier -= br; d *= .12;
      if (e.barrier <= 0) { e.barrier = 0; e.st.stun = { t: 3 }; this.emit({ t: 'break' }); }
    }
    d = Math.max(1, Math.round(d)); e.hp -= d;
    this.emit({ t: 'dmg', v: d, el, crit, weak: this.mult(el) > 1.5, resist: this.mult(el) < 1, auto: o.auto });
    if (e.hp <= 0) this.win();
    return d;
  }
  status(type, chance, dur) {
    const e = this.enemy; if (!e || e.hp <= 0 || this.rng() > chance) return;
    if (type === 'stun') { const d = e.boss ? dur * .8 : dur; e.st.stun = { t: d }; if (e.charge > 0) { e.charge = 0; e.chargeCd = 10; this.emit({ t: 'interrupt' }); } return; }
    e.st[type] = { t: dur, atk: this.effAtk() };
  }
  canUse(i) { const id = this.s.slots[i]; return !!(id && i < slotCount(this.s) && !(this.cds[id] > 0) && this.enemy && this.enemy.hp > 0 && this.hero.hp > 0); }
  use(i) {
    if (!this.canUse(i)) return false;
    const s = this.s, id = s.slots[i], sk = SKILL[id], pw = skillPower(s, id), h = this.hero, st = heroStats(s), target = this.enemy;
    this.cds[id] = cooldown(s, id); s.skills[id].pro += cleared(s, 'grave') ? 1.5 : 1;
    this.emit({ t: 'skill', id });
    const sup = 1 + (pw - 1) * .35; /* 回復・防御の伸びは控えめ */
    if (sk.heal) { const v = Math.round(st.hp * Math.min(.9, sk.heal * sup)); h.hp = Math.min(st.hp, h.hp + v); this.emit({ t: 'heal', v }); }
    if (sk.regen) h.buffs.regen = { t: sk.regen[1], v: sk.regen[0] };
    if (sk.shield) { h.shield = Math.round(st.hp * Math.min(1.2, sk.shield * sup)); h.reflect = sk.reflect || 0; h.shieldT = 8; this.emit({ t: 'shield', v: h.shield }); }
    if (sk.atkUp) h.buffs.atk = { t: sk.atkUp[1], v: sk.atkUp[0] * sup };
    if (sk.pow) {
      let total = 0; const hits = sk.hits || 1;
      for (let k = 0; k < hits && this.enemy === target && target.hp > 0; k++) total += this.hit(this.effAtk() * sk.pow * pw, sk.el2 && this.mult(sk.el2) > this.mult(sk.el) ? sk.el2 : sk.el);
      if (sk.drain && total) { const v = Math.round(Math.min(total * sk.drain, st.hp * .4)); h.hp = Math.min(st.hp, h.hp + v); this.emit({ t: 'heal', v }); }
      if (this.enemy === target) for (const x of [sk.st, sk.st2]) if (x) this.status(...x);
    }
    return true;
  }
  autoUse() {
    const h = this.hero, max = heroStats(this.s).hp, e = this.enemy;
    for (let i = 0; i < 6; i++) {
      if (!this.canUse(i)) continue; const sk = SKILL[this.s.slots[i]];
      if (sk.type === 'heal' && h.hp > max * .6) continue;
      /* ボス戦のオートは大技に合わせた防御・妨害をしない（プレイヤーの腕の見せ所） */
      if (e.boss && (sk.st && sk.st[0] === 'stun') && e.chargeCd < 5) continue;
      if (sk.type === 'def' && (h.shield > 0 || h.hp > max * (e.boss ? .45 : .7))) continue;
      this.auto = true; this.use(i); this.auto = false; return;
    }
  }
  hurt(v, big) {
    const h = this.hero, st = heroStats(this.s), e = this.enemy;
    let d = Math.max(1, Math.round(v * (v / (v + st.def * 1.5)) * (.9 + this.rng() * .2) * (1 - .06 * this.analysis()))), absorbed = 0;
    if (h.shield > 0) { absorbed = Math.min(h.shield, d); h.shield -= absorbed; d -= absorbed; if (big) { absorbed += Math.round(d * .5); d = Math.round(d * .5); } }
    h.hp -= d; this.emit({ t: 'hurt', v: d, absorbed, big });
    if (absorbed && h.reflect && e) { const r = Math.round(absorbed * h.reflect); e.hp -= r; this.emit({ t: 'dmg', v: r, el: 'ice' }); if (e.hp <= 0) this.win(); }
    if (h.hp <= 0) this.lose();
  }
  lose() {
    const e = this.enemy, s = this.s; this.hero.hp = 0; s.deaths++;
    let stacks = 0;
    if (e && (e.boss || e.elite)) { const k = this.key(e); stacks = s.analysis[k] = Math.min(10, (s.analysis[k] || 0) + 1); }
    if (e && e.elite) s.progress[s.area] = Math.max(0, this.need() - 4);
    this.emit({ t: 'lose', boss: this.bossMode, elite: !!(e && e.elite), stacks, hint: e && e.def.hint });
    this.bossMode = false; this.enemy = null; this.wait = 2.5;
  }
  win() {
    const e = this.enemy, s = this.s, r = this.rng; if (!e || e.done) return; e.done = true; e.hp = 0;
    const end = isEndless(s), ai = end ? Math.floor(r() * D.BASE) : s.area;
    let mats = e.boss ? 14 + Math.floor(r() * 6) : e.elite ? 7 * (cleared(s, 'forest') ? 2 : 1) : e.def.rare ? 10 : r() < .6 ? 1 : 0;
    const exp = killExp(this, Math.max(1, Math.round(e.exp * expFor(s, e.lv))));
    s.gold += e.gold; s.mats[ai] += mats; s.totalKills++; s.kills[e.def.id] = (s.kills[e.def.id] || 0) + 1;
    if (e.boss || e.elite) delete s.analysis[this.key(e)];
    this.emit({ t: 'win', exp, gold: e.gold, mats, area: ai, boss: e.boss, elite: e.elite, rare: !!e.def.rare });
    gainExp(s, exp, (x) => { this.emit(x); if (x.t === 'level') this.hero.hp = heroStats(s).hp; });
    /* 魔核が敵の力を喰らう。序盤ほど手に入りやすく、一定数で必ず習得 */
    const id = e.def.skill, say = (x) => this.emit(x);
    if (e.boss || e.def.rare || e.elite) learn(s, id, say);
    else {
      s.pity[e.def.id] = (s.pity[e.def.id] || 0) + 1; const first = !s.skills[id], early = !end && s.area < 3;
      const chance = (first ? (early ? .35 : .14) : .035) * this.learnMult(), limit = early ? 5 : 12;
      if (r() < chance || (first && s.pity[e.def.id] >= limit) || (first && s.totalKills <= 2)) { s.pity[e.def.id] = 0; learn(s, id, say); }
    }
    if (e.boss) {
      s.bossWins++; this.bossMode = false;
      if (end) { s.endless++; s.endlessKills = 0; this.emit({ t: 'floor', n: s.endless + 1 }); }
      else if (!s.beaten[s.area]) { s.beaten[s.area] = true; if (!D.AREAS[s.area].hidden) s.unlocked = Math.max(s.unlocked, s.area + 1); this.emit({ t: 'clear', area: s.area }); }
      else s.progress[s.area] = 0;
    } else if (e.elite) {
      s.eliteWins++; s.region[s.area]++; s.progress[s.area] = 0; this.emit({ t: 'region', n: s.region[s.area] + 1 });
    } else if (end) s.endlessKills++;
    else if (s.progress[s.area] < this.need()) {
      s.progress[s.area]++;
      if (s.progress[s.area] === this.need()) { if (this.bossReady()) this.emit({ t: 'bossready' }); else if (!s.beaten[s.area]) this.emit({ t: 'eliteready' }); }
    }
    this.wait = e.boss ? 2.4 : e.elite ? 1.4 : .55;
  }

  tick(dt) {
    const h = this.hero, s = this.s;
    this.gap = Math.min(DEEP_GAP, (this.gap || 0) + dt);
    for (const k in this.cds) this.cds[k] = Math.max(0, this.cds[k] - dt * this.cdRate());
    for (const k in h.buffs) { const b = h.buffs[k]; if (k === 'regen' && h.hp > 0) h.hp = Math.min(heroStats(s).hp, h.hp + heroStats(s).hp * b.v * dt); if ((b.t -= dt) <= 0) delete h.buffs[k]; }
    if (h.shield > 0 && (h.shieldT -= dt) <= 0) h.shield = 0;
    if (!this.enemy || this.enemy.done) {
      this.wait -= dt;
      if (this.wait <= 0) { if (h.hp <= 0) this.reset(); this.enemy = null; this.spawn(); }
      else if (h.hp > 0) h.hp = Math.min(heroStats(s).hp, h.hp + heroStats(s).hp * .3 * dt);
      return;
    }
    const e = this.enemy, trait = e.boss && e.def.trait; e.age += dt;
    if (e.life && e.age > e.life) { this.emit({ t: 'fled' }); this.enemy = null; this.wait = .8; return; }
    for (const k of ['burn', 'poison', 'weak', 'break', 'stun']) {
      const x = e.st[k]; if (!x) continue; x.t -= dt;
      if (k === 'burn' || k === 'poison') { x.acc = (x.acc || 0) + dt; if (x.acc >= 1) { x.acc -= 1; this.hit(x.atk * (k === 'burn' ? .4 : .5), k === 'burn' ? 'fire' : 'poison', { auto: true }); if (this.enemy !== e || e.done) return; } }
      if (x.t <= 0) delete e.st[k];
    }
    h.timer -= dt; if (h.timer <= 0) { h.timer = heroStats(s).spd * this.spdRate(); this.emit({ t: 'swing' }); this.hit(this.effAtk(), 'none', { auto: true, swing: true }); if (e.done) return; }
    if (s.autoSkill) { this.autoUse(); if (this.enemy !== e || e.done) return; }
    if ((trait === 'regen' || trait === 'multi' || trait === 'god') && !e.st.burn && !e.st.poison) e.hp = Math.min(e.max, e.hp + e.max * (trait === 'regen' ? .01 : .005) * dt);
    if ((trait === 'enrage' || trait === 'god') && !e.enraged && e.hp < e.max / 2) { e.enraged = true; e.atk = Math.round(e.atk * 1.25); this.emit({ t: 'enrage' }); }
    if (trait === 'barrier' && !e.barrier && (e.barrierCd -= dt) <= 0) { e.barrier = e.max * .22; e.barrierCd = 18; this.emit({ t: 'barrier' }); }
    if (e.st.stun) return;
    if (e.boss || e.elite) {
      if (e.charge > 0) { e.charge -= dt; if (e.charge <= 0) { e.charge = 0; e.chargeCd = e.enraged ? 8 : e.elite ? 13 : 11; const power = e.elite ? 2 : (e.ai === 0 ? 2.4 : Math.min(4.6, 2.8 + e.ai * .16)) + (trait === 'breath' || trait === 'god' ? .6 : 0); this.hurt(e.atk * power * (e.st.weak ? .65 : 1), true); } return; }
      if ((e.chargeCd -= dt) <= 0) { e.charge = e.chargeT; e.parryLock = false; this.emit({ t: 'charge' }); return; }
    }
    if ((e.timer -= dt) <= 0) {
      e.timer = e.def.spd * (e.enraged ? .8 : 1);
      const v = e.atk * (e.st.weak ? .65 : 1);
      if (trait === 'multi') for (let i = 0; i < 3 && this.enemy === e && !e.done; i++) this.hurt(v * .48); else this.hurt(v);
    }
  }
}

/* 放置報酬。起動中の約半分の効率。ボス・スキル習得は対象外 */
function offline(s, now) {
  /* すでに受け取った時刻より前の分は数えない（時計を戻してから進め直しても二重にならない） */
  const from = Math.max(s.lastSeen, s.maxSeen || 0, 0);
  /* 端末の時計を戻した場合は何も与えない */
  if (now < s.maxSeen - 120000) { s.lastSeen = now; return null; }
  const boost = hooks.offline(s), sec = Math.min(boost.cap, Math.floor((now - from) / 1000));
  s.lastSeen = now; s.maxSeen = Math.max(s.maxSeen, now);
  if (!(sec >= 60)) return null;
  const endless = isEndless(s), ai = endless ? D.BASE - 1 : s.area, a = D.AREAS[ai];
  const lv = endless ? endlessLv(s) : a.lv + 2, st = enemyStats({ hp: 1, atk: 1 }, lv, 'normal', a.hidden ? a.ai : ai), h = heroStats(s);
  const dps = h.atk * (h.atk / (h.atk + st.def * 1.4)) / h.spd;
  const incoming = st.atk * (st.atk / (st.atk + h.def * 1.5)) / 2.2;
  const ttk = st.hp / dps;
  const safety = Math.min(1, h.hp / Math.max(1, incoming * ttk * 1.2));
  const rate = (cleared(s, 'abyss') ? .65 : OFFLINE_RATE) * boost.rate;
  /* 通常攻撃だけの見積もりは実際より大幅に弱いため、実際の戦い方で測れるならそれを使う */
  const pace = hooks.pace && hooks.pace(s);
  /* 実測を使うときは、最初の1時間より後は少しずつしか増えない */
  const span = Math.min(sec, 3600) + Math.max(0, sec - 3600) * .15;
  const kills = Math.floor(pace === undefined || pace === null ? (sec / (ttk + 4)) * rate * safety : span * pace * rate);
  const res = { sec, capped: sec >= boost.cap, capHours: boost.cap / 3600, kills, exp: 0, gold: Math.floor(kills * st.gold * goldMul(s)), mats: Math.floor(kills * .25), area: endless ? -1 : ai, up: 0 };
  s.gold += res.gold;
  if (endless) s.mats = s.mats.map((m) => m + Math.floor(res.mats / s.mats.length)); else s.mats[ai] += res.mats;
  /* 強くなるほど経験値が減るよう、小分けにして加える */
  /* 回廊の保証は、放置では短い時間として数える */
  const idle = span * rate * DEEP_OFF * Math.min(1, kills / (span * .15));
  for (let i = 0; i < 40; i++) { const x = Math.max(Math.floor((kills / 40) * st.exp * expFor(s, lv) * (!endless && s.lv >= lv + 10 ? .04 : 1)), endless ? deepExp(s, idle / 40) : 0); res.exp += x; res.up += gainExp(s, x); }
  return res;
}

/* バックアップ文字列（改行や空白が混ざっても読める。壊れていれば拒否） */
function checksum(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
const b64 = (t) => (typeof Buffer !== 'undefined' ? Buffer.from(t, 'utf8').toString('base64') : btoa(String.fromCharCode(...new TextEncoder().encode(t))));
const unb64 = (t) => (typeof Buffer !== 'undefined' ? Buffer.from(t, 'base64').toString('utf8') : new TextDecoder().decode(Uint8Array.from(atob(t), (c) => c.charCodeAt(0))));
function exportSave(s) { const body = b64(JSON.stringify(s)); return `MKC1.${checksum(body)}.${body}`; }
function importSave(text, now) {
  const m = String(text).replace(/\s+/g, '').match(/^MKC1\.([0-9a-z]+)\.([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error('バックアップの形式が違います。全文を貼り付けてください');
  if (checksum(m[2]) !== m[1]) throw new Error('データが欠けているか、壊れています');
  let raw; try { raw = JSON.parse(unb64(m[2])); } catch (e) { throw new Error('データを読み取れませんでした'); }
  const s = sanitize(raw, now);
  s.lastSeen = now; s.maxSeen = Math.max(s.maxSeen, now); /* 復元で放置報酬を二重に受け取れないようにする */
  return s;
}

const C = { hooks, Game, newState, sanitize, expNeed, heroStats, enemyStats, slotCount, slotHint, isEndless, endlessLv, skillPower, proLevel, upgradeCost, upgradeSkill, skillCap, gearCap, cooldown, gearName, MISSIONS, mission, claim, refHero, expMod, expFor, goldMul, DEEP_RATE, DEEP_GAP, deepRef, deepFit, deepExp, killExp, cleared, REGIONS, GEAR, gearCost, upgradeGear, addStat, spreadStats, gainExp, learn, offline, exportSave, importSave, SKILL, ENEMY, OFFLINE_CAP };
root.CORE = C;
if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
