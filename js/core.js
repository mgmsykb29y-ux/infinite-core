/* ゲームロジック（画面に依存しない） */
(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
const OFFLINE_CAP = 12 * 3600, OFFLINE_RATE = .5, BOSS_NEED = 15;

const SKILL = Object.fromEntries(D.SKILLS.map((s) => [s.id, s]));
const ENEMY = {};
D.AREAS.forEach((a, ai) => [...a.enemies, a.boss].forEach((e) => (ENEMY[e.id] = { ...e, area: ai, isBoss: e === a.boss })));
ENEMY[D.RARE.id] = { ...D.RARE, area: -1 };

function newState(now) {
  return { v: 1, created: now, lastSeen: now, maxSeen: now, lv: 1, exp: 0, gold: 0, pts: 0, stat: { str: 0, vit: 0, grd: 0 }, autoStat: false,
    skills: { ember: { lv: 1, pro: 0 }, mend: { lv: 1, pro: 0 } }, slots: ['ember', 'mend', null, null, null, null], autoSkill: false,
    mats: D.AREAS.map(() => 0), gear: { weapon: 0, armor: 0, charm: 0 }, area: 0, unlocked: 0, progress: D.AREAS.map(() => 0),
    beaten: D.AREAS.map(() => false), endless: 0, endlessKills: 0, kills: {}, totalKills: 0, bossWins: 0, deaths: 0, pity: {},
    seenStory: [], settings: { sound: true, shake: true, vol: .6 } };
}
/* 読み込んだデータを安全な形に整える */
function sanitize(raw, now) {
  if (!raw || typeof raw !== 'object' || raw.v !== 1 || !raw.stat || !raw.skills) throw new Error('このゲームのセーブデータではありません');
  const b = newState(now), s = { ...b, ...raw };
  const num = (x, d, max = 1e15) => (Number.isFinite(x) && x >= 0 ? Math.min(x, max) : d);
  s.lv = Math.max(1, Math.floor(num(s.lv, 1, 1e6)));
  for (const k of ['exp', 'gold', 'pts', 'endless', 'endlessKills', 'totalKills', 'bossWins', 'deaths']) s[k] = Math.floor(num(s[k], 0));
  s.stat = { str: num(s.stat.str, 0), vit: num(s.stat.vit, 0), grd: num(s.stat.grd, 0) };
  s.gear = { ...b.gear, ...s.gear }; for (const k in b.gear) s.gear[k] = Math.floor(num(s.gear[k], 0, 1e5));
  for (const k of ['mats', 'progress', 'beaten']) s[k] = b[k].map((d, i) => (Array.isArray(raw[k]) && raw[k][i] !== undefined ? raw[k][i] : d));
  s.skills = Object.fromEntries(Object.entries(s.skills).filter(([k, v]) => SKILL[k] && v).map(([k, v]) => [k, { lv: Math.max(1, Math.floor(num(v.lv, 1, 1e5))), pro: num(v.pro, 0) }]));
  s.slots = b.slots.map((_, i) => (Array.isArray(raw.slots) && s.skills[raw.slots[i]] ? raw.slots[i] : null));
  s.unlocked = Math.min(D.AREAS.length, Math.floor(num(s.unlocked, 0)));
  s.area = Math.min(s.unlocked, Math.floor(num(s.area, 0)));
  s.settings = { ...b.settings, ...(raw.settings || {}) };
  s.kills = { ...(raw.kills || {}) }; s.pity = { ...(raw.pity || {}) }; s.seenStory = Array.isArray(raw.seenStory) ? raw.seenStory : [];
  s.lastSeen = num(raw.lastSeen, now); s.maxSeen = num(raw.maxSeen, s.lastSeen);
  return s;
}

const expNeed = (lv) => Math.floor(22 * Math.pow(lv, 1.55) + 8);
function heroStats(s) {
  const r = D.rankup(s.lv).cur.m, g = s.gear;
  return {
    hp: Math.round((120 + 22 * s.lv + 16 * s.stat.vit) * r * (1 + .08 * g.armor)),
    atk: Math.round((12 + 3.4 * s.lv + 2.2 * s.stat.str) * r * (1 + .09 * g.weapon)),
    def: Math.round((4 + 1.6 * s.lv + 1.7 * s.stat.grd) * r * (1 + .07 * g.armor)),
    spd: Math.max(.6, 1.2 - .012 * Math.min(g.charm, 50)),
    crit: Math.min(.6, .06 + .008 * g.charm),
  };
}
const slotCount = (s) => 3 + (s.lv >= 8) + (s.beaten[2] ? 1 : 0) + (s.lv >= 45);
const slotHint = (s) => (s.lv < 8 ? 'Lv8でスキル枠+1' : !s.beaten[2] ? '「嘆きの墓地」制覇でスキル枠+1' : s.lv < 45 ? 'Lv45でスキル枠+1' : '');

const isEndless = (s) => s.area === D.AREAS.length;
const endlessLv = (s) => 96 + s.endless * 5;
function enemyStats(def, lv, boss) {
  const hp = (14 + 15 * lv + 1.07 * lv * lv) * (1 + lv / 70);
  const atk = 7 + 3.9 * lv + .075 * lv * lv;
  return { hp: Math.round(hp * def.hp * (boss ? 13 : 1)), atk: Math.round(atk * def.atk * (boss ? 1.35 : 1)), def: Math.round(2 + 1.35 * lv) * (boss ? 1.25 : 1),
    exp: Math.round((7 + 4.2 * lv + .1 * lv * lv) * (boss ? 14 : 1)), gold: Math.round((4 + 1.9 * lv) * (boss ? 18 : 1)) };
}

function skillPower(s, id) {
  const k = s.skills[id], sk = SKILL[id];
  return D.RANKS[sk.rank].m * (1 + .09 * (k.lv - 1)) * (1 + .05 * proLevel(k.pro));
}
const proLevel = (p) => Math.floor(Math.sqrt(p / 12));
const upgradeCost = (s, id) => Math.floor(35 * D.RANKS[SKILL[id].rank].m ** 2 * Math.pow(s.skills[id].lv, 1.5));
function upgradeSkill(s, id) { const c = upgradeCost(s, id); if (!s.skills[id] || s.gold < c) return false; s.gold -= c; s.skills[id].lv++; return true; }

const GEAR = { weapon: { n: '核喰らいの剣', d: '攻撃力 +9%' }, armor: { n: '影纏いの外套', d: 'HP +8% / 防御 +7%' }, charm: { n: '深淵の護符', d: '会心率 +0.8% / 攻撃速度上昇' } };
const GEAR_OFF = { weapon: 0, armor: 1, charm: 2 };
function gearCost(s, k) {
  const l = s.gear[k], tier = Math.min(D.AREAS.length - 1, Math.floor((l + GEAR_OFF[k]) / 4));
  return { gold: Math.floor(50 * Math.pow(l + 1, 1.7)), mat: tier, n: 3 + Math.floor(l * 1.1) };
}
function upgradeGear(s, k) { const c = gearCost(s, k); if (s.gold < c.gold || s.mats[c.mat] < c.n) return false; s.gold -= c.gold; s.mats[c.mat] -= c.n; s.gear[k]++; return true; }

function addStat(s, k, n) { n = Math.min(n, s.pts); s.pts -= n; s.stat[k] += n; return n; }
function spreadStats(s) { const n = s.pts; if (!n) return; const a = Math.ceil(n * .45), b = Math.ceil((n - a) * .6); addStat(s, 'str', a); addStat(s, 'vit', b); addStat(s, 'grd', s.pts); }
function gainExp(s, x, ev) {
  s.exp += x; let up = 0; const before = D.rankup(s.lv).i, slots = slotCount(s);
  while (s.exp >= expNeed(s.lv)) { s.exp -= expNeed(s.lv); s.lv++; s.pts += 3; up++; }
  if (up) {
    if (s.autoStat) spreadStats(s);
    ev && ev({ t: 'level', up, lv: s.lv });
    if (D.rankup(s.lv).i > before) ev && ev({ t: 'rankup', n: D.rankup(s.lv).cur.n });
    if (slotCount(s) > slots) ev && ev({ t: 'slot' });
  }
  return up;
}
function learn(s, id, ev) {
  if (s.skills[id]) { s.skills[id].pro += 30; ev && ev({ t: 'dup', id }); return false; }
  s.skills[id] = { lv: 1, pro: 0 };
  const free = s.slots.findIndex((x, i) => !x && i < slotCount(s)); if (free >= 0) s.slots[free] = id;
  ev && ev({ t: 'learn', id }); return true;
}

class Game {
  constructor(state, rng = Math.random) { this.s = state; this.rng = rng; this.events = []; this.cds = {}; this.hero = { hp: heroStats(state).hp, shield: 0, reflect: 0, buffs: {}, timer: .6 }; this.enemy = null; this.wait = .4; this.bossMode = false; }
  emit(e) { this.events.push(e); }
  bossReady() { const s = this.s; return isEndless(s) ? s.endlessKills >= BOSS_NEED : s.progress[s.area] >= BOSS_NEED; }
  setArea(i) { if (i > this.s.unlocked) return false; this.s.area = i; this.bossMode = false; this.enemy = null; this.wait = .4; this.reset(); return true; }
  reset() { const h = this.hero; h.hp = heroStats(this.s).hp; h.shield = 0; h.reflect = 0; h.buffs = {}; }
  challenge() { if (!this.bossReady() || this.bossMode) return false; this.bossMode = true; this.enemy = null; this.wait = .8; this.reset(); this.cds = {}; return true; }
  retreat() { this.bossMode = false; this.enemy = null; this.wait = .4; this.reset(); }

  spawn() {
    const s = this.s, r = this.rng; let def, lv, tint = 0, prefix = '';
    if (isEndless(s)) {
      const pool = D.AREAS.flatMap((a) => a.enemies), bosses = D.AREAS.map((a) => a.boss);
      def = this.bossMode ? bosses[s.endless % bosses.length] : pool[Math.floor(r() * pool.length)];
      lv = endlessLv(s) + (this.bossMode ? 4 : Math.floor(r() * 4));
      tint = 60 + ((s.endless * 47) % 250);
      prefix = ['虚ろなる', '異界の', '深淵の', '星喰いの', '終焉の', '原初の'][s.endless % 6];
    } else {
      const a = D.AREAS[s.area];
      def = this.bossMode ? a.boss : a.enemies[Math.floor(r() * a.enemies.length)];
      /* 最初はスライムかゴブリンから */
      if (!this.bossMode && s.area === 0 && s.totalKills < 4) def = a.enemies[s.totalKills % 2];
      lv = a.lv + (this.bossMode ? 5 : Math.min(4, Math.floor(s.progress[s.area] / 3)) + Math.floor(r() * 2));
    }
    if (!this.bossMode && s.totalKills > 15 && r() < .015) def = D.RARE;
    const st = enemyStats(def, lv, this.bossMode);
    if (def === D.RARE) { st.exp *= 8; st.gold *= 12; }
    if (isEndless(s)) { const k = Math.pow(1 + s.endless / 45, 1.3); st.hp = Math.round(st.hp * k * (this.bossMode ? 1.2 : 1)); st.atk = Math.round(st.atk * Math.pow(1 + s.endless / 70, 1.1)); }
    this.enemy = { def, lv, boss: this.bossMode, tint, name: (prefix && def !== D.RARE ? prefix : '') + def.n, max: st.hp, hp: st.hp, atk: st.atk, dfn: st.def, exp: st.exp, gold: st.gold,
      timer: 1.6, st: {}, charge: 0, chargeCd: 7, barrier: 0, barrierCd: 5, enraged: false, age: 0, life: def === D.RARE ? 30 : 0 };
    this.emit({ t: 'spawn' });
  }

  effAtk() { const b = this.hero.buffs.atk; return heroStats(this.s).atk * (b ? 1 + b.v : 1); }
  mult(el) { const e = this.enemy.def.el; if (el === 'space' || el === 'time') return 1.2; if (D.WEAK[e].includes(el)) return 1.7; if (el !== 'none' && el === e) return .55; return 1; }
  hit(raw, el, o = {}) {
    const e = this.enemy; if (!e || e.hp <= 0) return 0;
    let dfn = e.dfn * (e.st.break ? .45 : 1); const trait = e.boss && e.def.trait; if (trait === 'armor') dfn *= e.st.break ? 1 : 2.6;
    const m = this.mult(el), crit = this.rng() < heroStats(this.s).crit;
    let d = raw * (raw / (raw + dfn * 1.4)) * m * (crit ? 1.8 : 1) * (.92 + this.rng() * .16);
    if (e.barrier > 0) {
      const br = d * (m > 1.5 ? 4 : .5); e.barrier -= br; d *= .12;
      if (e.barrier <= 0) { e.barrier = 0; e.st.stun = { t: 3 }; this.emit({ t: 'break' }); }
    }
    d = Math.max(1, Math.round(d)); e.hp -= d;
    this.emit({ t: 'dmg', v: d, el, crit, weak: m > 1.5, resist: m < 1, auto: o.auto });
    if (e.hp <= 0) this.win();
    return d;
  }
  status(type, chance, dur) {
    const e = this.enemy; if (!e || e.hp <= 0 || this.rng() > chance) return;
    if (type === 'stun') { const d = e.boss ? dur * .8 : dur; e.st.stun = { t: d }; if (e.charge > 0) { e.charge = 0; e.chargeCd = 9; this.emit({ t: 'interrupt' }); } return; }
    e.st[type] = { t: dur, atk: this.effAtk() };
  }
  canUse(i) { const id = this.s.slots[i]; return !!(id && i < slotCount(this.s) && !(this.cds[id] > 0) && this.enemy && this.enemy.hp > 0 && this.hero.hp > 0); }
  use(i) {
    if (!this.canUse(i)) return false;
    const s = this.s, id = s.slots[i], sk = SKILL[id], pw = skillPower(s, id), h = this.hero, st = heroStats(s), target = this.enemy;
    this.cds[id] = sk.cd; s.skills[id].pro += 1;
    this.emit({ t: 'skill', id });
    const sup = 1 + (pw - 1) * .35; /* 回復・防御の伸びは控えめ */
    if (sk.heal) { const v = Math.round(st.hp * Math.min(.9, sk.heal * sup)); h.hp = Math.min(st.hp, h.hp + v); this.emit({ t: 'heal', v }); }
    if (sk.regen) h.buffs.regen = { t: sk.regen[1], v: sk.regen[0] };
    if (sk.shield) { h.shield = Math.round(st.hp * Math.min(1.2, sk.shield * sup)); h.reflect = sk.reflect || 0; h.shieldT = 8; this.emit({ t: 'shield', v: h.shield }); }
    if (sk.atkUp) h.buffs.atk = { t: sk.atkUp[1], v: sk.atkUp[0] * sup };
    if (sk.pow) {
      let total = 0; const hits = sk.hits || 1;
      for (let k = 0; k < hits && this.enemy === target && target.hp > 0; k++) total += this.hit(this.effAtk() * sk.pow * pw, sk.el);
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
      this.use(i); return;
    }
  }
  hurt(v, big) {
    const h = this.hero, st = heroStats(this.s), e = this.enemy;
    let d = Math.max(1, Math.round(v * (v / (v + st.def * 1.5)) * (.9 + this.rng() * .2))), absorbed = 0;
    if (h.shield > 0) { absorbed = Math.min(h.shield, d); h.shield -= absorbed; d -= absorbed; if (big) { absorbed += Math.round(d * .5); d = Math.round(d * .5); } }
    h.hp -= d; this.emit({ t: 'hurt', v: d, absorbed, big });
    if (absorbed && h.reflect && e) { const r = Math.round(absorbed * h.reflect); e.hp -= r; this.emit({ t: 'dmg', v: r, el: 'ice' }); if (e.hp <= 0) this.win(); }
    if (h.hp <= 0) this.lose();
  }
  lose() {
    this.hero.hp = 0; this.s.deaths++;
    this.emit({ t: 'lose', boss: this.bossMode, hint: this.enemy && this.enemy.def.hint });
    this.bossMode = false; this.enemy = null; this.wait = 2.5;
  }
  win() {
    const e = this.enemy, s = this.s, r = this.rng; if (!e || e.done) return; e.done = true; e.hp = 0;
    const ai = isEndless(s) ? Math.floor(r() * D.AREAS.length) : s.area, mats = e.boss ? 8 + Math.floor(r() * 5) : e.def.rare ? 10 : r() < .45 ? 1 : 0;
    s.gold += e.gold; s.mats[ai] += mats; s.totalKills++; s.kills[e.def.id] = (s.kills[e.def.id] || 0) + 1;
    this.emit({ t: 'win', exp: e.exp, gold: e.gold, mats, area: ai, boss: e.boss, rare: !!e.def.rare });
    gainExp(s, e.exp, (x) => { this.emit(x); if (x.t === 'level') this.hero.hp = heroStats(s).hp; });
    /* 魔核が敵の力を喰らう（スキル習得）。同じ敵を25体倒すと確定 */
    const id = e.def.skill;
    if (e.boss || e.def.rare) learn(s, id, (x) => this.emit(x));
    else { s.pity[e.def.id] = (s.pity[e.def.id] || 0) + 1; const first = !s.skills[id];
      if (r() < (first ? .1 : .035) || (first && s.pity[e.def.id] >= 25)) { s.pity[e.def.id] = 0; learn(s, id, (x) => this.emit(x)); } }
    if (e.boss) {
      s.bossWins++; this.bossMode = false;
      if (isEndless(s)) { s.endless++; s.endlessKills = 0; this.emit({ t: 'floor', n: s.endless + 1 }); }
      else if (!s.beaten[s.area]) { s.beaten[s.area] = true; s.unlocked = Math.max(s.unlocked, s.area + 1); this.emit({ t: 'clear', area: s.area }); }
      else s.progress[s.area] = 0;
    } else if (isEndless(s)) s.endlessKills++;
    else { s.progress[s.area]++; if (s.progress[s.area] === BOSS_NEED) this.emit({ t: 'bossready' }); }
    this.wait = e.boss ? 2.4 : .75;
  }

  tick(dt) {
    const h = this.hero, s = this.s;
    for (const k in this.cds) this.cds[k] = Math.max(0, this.cds[k] - dt);
    for (const k in h.buffs) { const b = h.buffs[k]; if (k === 'regen' && h.hp > 0) h.hp = Math.min(heroStats(s).hp, h.hp + heroStats(s).hp * b.v * dt); if ((b.t -= dt) <= 0) delete h.buffs[k]; }
    if (h.shield > 0 && (h.shieldT -= dt) <= 0) h.shield = 0;
    if (!this.enemy || this.enemy.done) {
      this.wait -= dt;
      if (this.wait <= 0) { if (h.hp <= 0) this.reset(); this.enemy = null; this.spawn(); }
      else if (h.hp > 0) h.hp = Math.min(heroStats(s).hp, h.hp + heroStats(s).hp * .22 * dt);
      return;
    }
    const e = this.enemy, trait = e.boss && e.def.trait; e.age += dt;
    if (e.life && e.age > e.life) { this.emit({ t: 'fled' }); this.enemy = null; this.wait = .8; return; }
    for (const k of ['burn', 'poison', 'weak', 'break', 'stun']) {
      const x = e.st[k]; if (!x) continue; x.t -= dt;
      if (k === 'burn' || k === 'poison') { x.acc = (x.acc || 0) + dt; if (x.acc >= 1) { x.acc -= 1; this.hit(x.atk * (k === 'burn' ? .4 : .5), k === 'burn' ? 'fire' : 'poison', { auto: true }); if (this.enemy !== e || e.done) return; } }
      if (x.t <= 0) delete e.st[k];
    }
    h.timer -= dt; if (h.timer <= 0) { h.timer = heroStats(s).spd; this.emit({ t: 'swing' }); this.hit(this.effAtk(), 'none', { auto: true }); if (e.done) return; }
    if (s.autoSkill) { this.autoUse(); if (this.enemy !== e || e.done) return; }
    if ((trait === 'regen' || trait === 'multi' || trait === 'god') && !e.st.burn && !e.st.poison) e.hp = Math.min(e.max, e.hp + e.max * (trait === 'regen' ? .012 : .007) * dt);
    if ((trait === 'enrage' || trait === 'god') && !e.enraged && e.hp < e.max / 2) { e.enraged = true; e.atk = Math.round(e.atk * 1.3); this.emit({ t: 'enrage' }); }
    if (trait === 'barrier' && !e.barrier && (e.barrierCd -= dt) <= 0) { e.barrier = e.max * .3; e.barrierCd = 16; this.emit({ t: 'barrier' }); }
    if (e.st.stun) return;
    if (e.boss) {
      if (e.charge > 0) { e.charge -= dt; if (e.charge <= 0) { e.charge = 0; e.chargeCd = e.enraged ? 7 : 10; this.hurt(e.atk * (trait === 'breath' || trait === 'god' ? 5 : 4) * (e.st.weak ? .65 : 1), true); } return; }
      if ((e.chargeCd -= dt) <= 0) { e.charge = 3; this.emit({ t: 'charge' }); return; }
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
  const from = Math.max(s.lastSeen, 0);
  /* 端末の時計を戻した場合は何も与えない */
  if (now < s.maxSeen - 120000) { s.lastSeen = now; return null; }
  const sec = Math.min(OFFLINE_CAP, Math.floor((now - from) / 1000));
  s.lastSeen = now; s.maxSeen = Math.max(s.maxSeen, now);
  if (!(sec >= 60)) return null;
  const endless = isEndless(s), ai = endless ? D.AREAS.length - 1 : s.area, a = D.AREAS[ai];
  const lv = endless ? endlessLv(s) : a.lv + 2, st = enemyStats({ hp: 1, atk: 1 }, lv, false), h = heroStats(s);
  const dps = h.atk * (h.atk / (h.atk + st.def * 1.4)) / h.spd;
  const incoming = st.atk * (st.atk / (st.atk + h.def * 1.5)) / 2.2;
  const ttk = st.hp / dps;
  const safety = Math.min(1, h.hp / Math.max(1, incoming * ttk * 1.2));
  const kills = Math.floor((sec / (ttk + .9)) * OFFLINE_RATE * safety);
  const res = { sec, capped: sec >= OFFLINE_CAP, kills, exp: Math.floor(kills * st.exp), gold: Math.floor(kills * st.gold), mats: Math.floor(kills * .2), area: endless ? -1 : ai, up: 0 };
  s.gold += res.gold;
  if (endless) s.mats = s.mats.map((m) => m + Math.floor(res.mats / s.mats.length)); else s.mats[ai] += res.mats; res.up = gainExp(s, res.exp);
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

const C = { Game, newState, sanitize, expNeed, heroStats, enemyStats, slotCount, slotHint, isEndless, endlessLv, skillPower, proLevel, upgradeCost, upgradeSkill, GEAR, gearCost, upgradeGear, addStat, spreadStats, gainExp, learn, offline, exportSave, importSave, SKILL, ENEMY, BOSS_NEED, OFFLINE_CAP };
root.CORE = C;
if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
