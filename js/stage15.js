/* v9：無限回廊を挑戦型に作り替える。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage14.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;
const { Game, hooks } = C, P = Game.prototype;

/* 階層の壁：20層より先は、層ごとに敵が掛け算で強くなる */
const WALL = { from: 20, hp: 1.045, atk: 1.03 };
const wall = (d, k) => Math.pow(WALL[k], Math.max(0, d - WALL.from));
const NEED = 3, QUICK = 6, SKIP = 4;
/* 長引く敵は猛り、さらに長引けば挑戦はそこで終わる（回復で耐え続けて止まらないように） */
const FURY = 60, LIMIT = 150;
const inRun = (s) => !!s.run && C.isEndless(s);
/* 放置で稼ぐ層は、到達した記録より浅い */
function farmFloor(s) { let f = Math.floor((s.deep || 0) * .6); if (f % 10 === 9) f--; return Math.max(0, f); }

/* ---------- 制約と、挑戦中だけの強化 ---------- */
const K = (id, n, d, w, max = 99) => ({ id, n, d, w, max });
const CURSES = [
  K('atk', '猛る回廊', '敵の攻撃+30%', 2), K('hp', '厚い影', '敵の体力+35%', 2), K('cd', '重い時間', '再使用が25%遅くなる', 2, 4),
  K('slot', '縛られた指', '使えるスキル枠が1つ減る', 3, 3), K('heal', '塞がらぬ傷', '回復と吸収が半分', 2, 2), K('shield', '薄い殻', '盾の量が半分', 1, 2),
  K('big', '研がれた大技', '敵の大技の傷+50%', 1, 4), K('life', '欠けた器', '最大HP-18%', 2, 3), K('gauge', '濁る魔核', '解放ゲージが溜まりにくい（半分）', 1, 1),
  K('veil', '先張りの闇', '敵が障壁をまとって現れる', 1, 1), K('item', '空の袋', '戦闘道具が使えない', 1, 1),
];
const BOONS = [
  K('atk', '牙の冴え', '攻撃+25%', 0), K('life', '深い器', '最大HP+25%', 0), K('cd', '速い詠唱', '再使用が12%速くなる', 0, 4),
  K('leech', '啜る核', '敵を倒すたびHP8%回復', 0, 3), K('gauge', '滾る魔核', '解放ゲージの溜まり+40%', 0, 3), K('window', '澄んだ眼', '見切りの受付が広がる', 0, 2),
  K('crit', '急所読み', '会心率+10%', 0, 3), K('ward', '出会いの殻', '敵が現れるたび、HP12%ぶんの盾', 0, 3), K('second', '二度目の息', '一度だけ、倒れてもHP半分で立つ', 0, 1),
];
const ELS = Object.keys(D.ELEMENTS).filter((k) => k !== 'none');
for (const el of ELS) {
  CURSES.push(K('el:' + el, `${D.ELEMENTS[el].n}を拒む層`, `${D.ELEMENTS[el].n}属性の威力が半分`, 1, 1));
  BOONS.push(K('el:' + el, `${D.ELEMENTS[el].n}の追い風`, `${D.ELEMENTS[el].n}属性の威力+60%`, 0, 3));
}
const CURSE = Object.fromEntries(CURSES.map((x) => [x.id, x])), BOON = Object.fromEntries(BOONS.map((x) => [x.id, x]));
const cur = (s, id) => (inRun(s) && s.run.curses[id]) || 0, bn = (s, id) => (inRun(s) && s.run.boons[id]) || 0;
const weight = (run) => Object.entries(run.curses).reduce((a, [id, n]) => a + CURSE[id].w * n, 0);
const mult = (run) => +(1 + weight(run) * .12).toFixed(2);

/* 装備中のスキルの属性（属性の制約と強化は、今の構成に関わるものを出す） */
const myEls = (s) => [...new Set(s.slots.map((id) => id && C.SKILL[id] && C.SKILL[id].pow && C.SKILL[id].el).filter((e) => e && e !== 'none'))];
function draw(g, list, have, els) {
  const pool = list.filter((x) => (have[x.id] || 0) < x.max && (!x.id.startsWith('el:') || els.includes(x.id.slice(3))));
  const plain = pool.filter((x) => !x.id.startsWith('el:')), elem = pool.filter((x) => x.id.startsWith('el:'));
  const out = [];
  if (elem.length && g.rng() < .5) out.push(elem[Math.floor(g.rng() * elem.length)].id);
  while (out.length < 3 && plain.length) out.push(plain.splice(Math.floor(g.rng() * plain.length), 1)[0].id);
  return out;
}
function offer(g) { const s = g.s, r = s.run, els = myEls(s); r.pick = { curses: draw(g, CURSES, r.curses, els), boons: draw(g, BOONS, r.boons, els), curse: null }; g.pickT = 0; g.emit({ t: 'pick', depth: r.depth }); }
function pickCurse(g, id) { const p = g.s.run && g.s.run.pick; if (!p || p.curse || !p.curses.includes(id)) return false; p.curse = id; return true; }
function pickBoon(g, id) {
  const s = g.s, r = s.run, p = r && r.pick; if (!p || !p.curse || !p.boons.includes(id)) return false;
  const was = C.heroStats(s).hp;
  r.curses[p.curse] = (r.curses[p.curse] || 0) + 1; r.boons[id] = (r.boons[id] || 0) + 1; r.pick = null;
  const now = C.heroStats(s).hp; g.hero.hp = Math.min(now, Math.max(1, g.hero.hp * (now / was) + now * .5)); /* 区切りでひと息つける */
  return true;
}
function autoPick(g) {
  const p = g.s.run.pick; if (!p.curse) pickCurse(g, p.curses.slice().sort((a, b) => CURSE[a].w - CURSE[b].w)[0]);
  pickBoon(g, p.boons[Math.floor(g.rng() * p.boons.length)]);
}

/* ---------- 深さの節目 ---------- */
const DEPTHS = [10, 25, 50, 75, 100, 125, 150, 175, 200, 300];
const depthReward = (i) => ({ stones: 2 + i * 2, proof: 3 + i * 3 });
const depthRank = (s) => DEPTHS.filter((d) => (s.deep || 0) >= d).length;
function reach(g, d) {
  const s = g.s; if (d <= s.deep) return; const old = s.deep; s.deep = d; deepLevels(g, d - Math.max(old, DEEP_FROM)); grant(g, d);
}
/* 100層より先は、記録を1層更新するたびにレベルが0.5%上がる */
const DEEP_FROM = 100, DEEP_BONUS = .005;
function deepLevels(g, n) {
  const s = g.s; if (n <= 0) return;
  const up = Math.max(n, Math.floor(s.lv * (Math.pow(1 + DEEP_BONUS, n) - 1)));
  let x = 0; for (let l = s.lv; l < s.lv + up; l++) x += C.expNeed(l);
  g.emit({ t: 'deeplv', up, n }); C.gainExp(s, x, (v) => g.emit(v));
}
function grant(g, d) {
  const s = g.s;
  DEPTHS.forEach((m, i) => { if (d < m || s.dm[m]) return; s.dm[m] = 1; const r = depthReward(i); s.stones += r.stones; s.proof += r.proof; g.emit({ t: 'depthmile', d: m, r, rank: i + 1 }); });
}

/* ---------- 敗因：最後の戦いで何に押し負けたか ---------- */
const CAUSE = {
  fire: ['火力が足りない', '弱点の属性を突く技、武器の強化、技の鍛錬を見直そう。'],
  tired: ['傷を残したまま挑んだ', '回復の技や、強化の「啜る核」「出会いの殻」で消耗を抑えよう。'],
  big: ['大技が痛かった', '赤く光ったら「見切り」。盾の技や、動きを止める技でも防げる。'],
  extra: ['毒気や棘に削られた', '長引くほど不利になる。回復を1つ入れるか、火力で早く倒そう。'],
  hits: ['通常の攻撃に耐えきれなかった', '防具の強化、盾や回復の技で守りを厚くしよう。'],
};
const miasma = (e) => (e.abil && e.abil.includes('miasma') ? .006 : 0) + (e.sig && e.sig.includes('miasma') ? .007 : 0);
function diagnose(g, how, e) {
  const f = g.fight; if (!e || !f || f.e !== e) return null;
  const s = g.s, run = s.run, max = C.heroStats(s).hp, foe = Math.max(0, Math.min(100, Math.ceil((e.hp / e.max) * 100)));
  const big = f.big / max, extra = f.extra / max + miasma(e) * e.age, hits = f.hits / max, taken = big + extra + hits || 1;
  const keys = [];
  if (how === 'time') keys.push('fire');
  else {
    if (big >= .35 && big / taken >= .35) keys.push('big');
    if (extra >= .2 && extra / taken >= .25) keys.push('extra');
    if (e.age > FURY) keys.push('fire');
    if (f.hp < .5) keys.push('tired');
    if (!keys.length) keys.push('hits');
  }
  const facts = [`相手：${e.name}（残りHP ${foe}%）`, `戦った時間：${Math.round(e.age)}秒${e.age > FURY ? '（敵が猛っていた）' : ''}`, `戦い始めのHP：${Math.round(f.hp * 100)}%`];
  if (how !== 'time') facts.push(`受けた傷の内訳：通常${Math.round((hits / taken) * 100)}%・大技${Math.round((big / taken) * 100)}%・毒気や棘${Math.round((extra / taken) * 100)}%`);
  const weak = D.WEAK[e.def.el] || [], els = myEls(s);
  if (weak.length && !els.some((x) => weak.includes(x) || x === 'space' || x === 'time')) facts.push(`弱点（${weak.map((x) => D.ELEMENTS[x].n).join('・')}）を突ける技が装備にない`);
  else if (els.length && els.every((x) => x === e.def.el)) facts.push('装備の攻撃属性が、相手に軽減されている');
  const bad = { big: ['atk', 'big'], extra: ['heal'], hits: ['atk', 'life', 'shield'], tired: ['heal', 'life'], fire: ['hp', 'cd', 'slot', 'veil', ...els.map((x) => 'el:' + x)] };
  const curses = [...new Set(keys.flatMap((k) => bad[k]))].filter((id) => run.curses[id]).map((id) => `${CURSE[id].n}${run.curses[id] > 1 ? '×' + run.curses[id] : ''}`);
  if (curses.length) facts.push(`響いた制約：${curses.join('、')}`);
  return { keys: keys.slice(0, 2), facts };
}

/* ---------- 挑戦の始まりと終わり ---------- */
function startRun(g) {
  const s = g.s; if (s.unlocked < D.BASE) return false;
  if (s.run) return g.setArea(D.ENDLESS);
  const run = { depth: 0, kills: 0, start: s.deep, curses: {}, boons: {}, pick: null, used: 0 };
  s.run = run; if (!g.setArea(D.ENDLESS)) { s.run = null; return false; }
  run.kills = 0; s.endless = 0; s.endlessKills = 0; g.cds = {}; g.emit({ t: 'runstart' }); return true;
}
function endReward(run, depth) {
  const m = mult(run);
  return { proof: Math.floor((Math.max(0, depth - Math.floor(run.start * .5)) / 5) * m), stones: Math.floor((Math.max(0, depth - Math.floor(run.start * .8)) / 10) * m), mult: m };
}
function endRun(g, how, foe = g.enemy) {
  const s = g.s, run = s.run; if (!run) return false;
  const here = C.isEndless(s), r = endReward(run, run.depth), record = run.depth > run.start, why = how === 'return' || !here ? null : diagnose(g, how, foe);
  s.proof += r.proof; s.stones += r.stones; s.runs = [{ d: run.depth, m: r.mult, w: why ? why.keys[0] : '' }, ...s.runs].slice(0, 5); s.run = null; g.fight = null;
  if (here) { s.endless = farmFloor(s); s.endlessKills = 0; g.bossMode = false; g.lordAt = null; g.enemy = null; g.wait = 1.2; g.reset(); g.cds = {}; if (g.resetRush) g.resetRush(); }
  g.emit({ t: 'runend', how, depth: run.depth, record, best: s.deep, why, ...r }); return true;
}

/* ---------- 戦闘 ---------- */
const o = {};
for (const k of ['emit', 'setArea', 'spawn', 'win', 'lose', 'tick', 'use', 'hurt', 'mult', 'cdRate', 'gauge', 'parryWindow', 'canUse', 'canBattleItem', 'retreat', 'startTrial', 'startBounty', 'startLord', 'startNameless']) o[k] = P[k];
P.emit = function (ev) {
  const f = this.fight;
  if (ev.t === 'hurt' && f && f.e === this.enemy) f[this.rawHit ? 'extra' : ev.big ? 'big' : 'hits'] += ev.v;
  return o.emit.call(this, ev);
};
P.setArea = function (i) {
  const s = this.s, to = i === D.MAIN && s.unlocked >= D.MAIN ? D.ENDLESS : i, was = inRun(s), kills = s.endlessKills;
  if (!o.setArea.call(this, i)) return false;
  if (was) s.run.kills = kills;
  if (to === D.ENDLESS) { if (s.run) { s.endless = s.run.depth; s.endlessKills = s.run.kills; } else { s.endless = farmFloor(s); s.endlessKills = 0; } }
  else if (was) { s.endless = farmFloor(s); s.endlessKills = 0; }
  return true;
};
/* 挑戦の途中で別の戦いを始めるときは、挑戦を中断して離れる */
for (const k of ['startTrial', 'startBounty', 'startLord', 'startNameless']) P[k] = function (...a) {
  const s = this.s; if (!inRun(s)) return o[k].apply(this, a);
  this.setArea(Math.min(s.unlocked, D.MAIN - 1)); const r = o[k].apply(this, a); if (!r) this.setArea(D.ENDLESS); return r;
};
P.retreat = function () { return inRun(this.s) ? false : o.retreat.call(this); };
P.spawn = function () {
  o.spawn.call(this);
  const s = this.s, e = this.enemy; if (!e) return;
  if (C.isEndless(s)) e.gold = Math.round(e.gold * C.goldMul(s));
  if (!inRun(s)) return;
  const d = s.run.depth, hp = wall(d, 'hp') * Math.pow(1.35, cur(s, 'hp')), atk = wall(d, 'atk') * Math.pow(1.3, cur(s, 'atk'));
  e.max = e.hp = Math.round(e.max * hp); e.atk = Math.round(e.atk * atk); if (e.barrier) e.barrier *= hp;
  if (cur(s, 'veil')) e.barrier = Math.max(e.barrier || 0, e.max * .15);
  this.fight = { e, hp: Math.min(1, this.hero.hp / C.heroStats(s).hp), big: 0, extra: 0, hits: 0 };
  const w = bn(s, 'ward'); if (w) { const max = C.heroStats(s).hp; this.hero.shield = Math.round(Math.max(this.hero.shield, max * .12 * w * Math.pow(.5, cur(s, 'shield')))); this.hero.shieldT = Math.max(this.hero.shieldT || 0, 12); }
};
P.win = function () {
  const s = this.s, e = this.enemy; if (!e || e.done || !inRun(s)) return o.win.apply(this, arguments);
  const before = s.endless, age = e.age, boss = e.boss, lord = e.lord !== undefined, exp = e.exp, gold = e.gold;
  const r = o.win.apply(this, arguments); if (!e.done || !inRun(s)) return r;
  const l = bn(s, 'leech'); if (l && this.hero.hp > 0) { const max = C.heroStats(s).hp; this.hero.hp = Math.min(max, this.hero.hp + max * .08 * l * Math.pow(.5, cur(s, 'heal'))); }
  if (boss && s.endless > before) {
    let d = s.endless;
    /* 圧倒した階は駆け抜ける。区切りの層は飛ばさない */
    if (!lord && age < QUICK) { const n = Math.max(0, Math.min(SKIP, (Math.floor(d / 10) + 1) * 10 - 1 - d)); if (n) { d += n; s.endless = d; s.gold += gold * n; C.gainExp(s, exp * n, (x) => this.emit(x)); this.emit({ t: 'skip', n }); } }
    s.run.depth = d; s.endlessKills = 0; reach(this, d);
    if (Math.floor(d / 10) > Math.floor(before / 10)) offer(this);
  }
  return r;
};
P.lose = function () {
  const s = this.s; if (!inRun(s)) return o.lose.call(this);
  if (bn(s, 'second') > s.run.used) { s.run.used++; this.hero.hp = C.heroStats(s).hp * .5; this.emit({ t: 'undying' }); return; }
  const slot = s.bslot, foe = this.enemy; if (cur(s, 'item')) s.bslot = '';
  const r = o.lose.call(this); s.bslot = slot;
  if (this.hero.hp <= 0 && inRun(s)) endRun(this, 'fall', foe);
  return r;
};
/* 回復と盾を減らす制約は、行動の前後の差で効かせる */
function dampen(g, fn) {
  const s = g.s, a = cur(s, 'heal'), b = cur(s, 'shield'); if ((!a && !b) || g.damping) return fn();
  const h = g.hero, hp = h.hp, sh = h.shield; g.damping = true;
  const run = s.run, r = fn(); g.damping = false;
  if (s.run !== run) return r;
  if (a && hp > 0 && h.hp > hp) h.hp = hp + (h.hp - hp) * Math.pow(.5, a);
  if (b && h.shield > sh) h.shield = Math.round(sh + (h.shield - sh) * Math.pow(.5, b));
  return r;
}
P.use = function (i) { return dampen(this, () => o.use.call(this, i)); };
P.tick = function (dt) {
  const s = this.s;
  /* あとから増えた節目を、すでに越えている人にも渡す */
  if (s.deep >= 125 && [125, 175].some((d) => s.deep >= d && !s.dm[d])) grant(this, s.deep);
  if (!inRun(s)) return o.tick.call(this, dt);
  if (s.run.pick) { if (s.settings.autoPick && (this.pickT = (this.pickT || 0) + dt) > 2) autoPick(this); else if (!this.asked) { this.asked = true; this.emit({ t: 'pick', depth: s.run.depth }); } return; }
  this.asked = false;
  /* 挑戦中は、条件がそろえば自動で階層の主へ。全回復はしない */
  if (!this.bossMode && this.bossReady() && (!this.enemy || this.enemy.done)) { this.bossMode = true; this.enemy = null; this.wait = Math.max(this.wait, .6); }
  const e = this.enemy, run = s.run;
  if (e && !e.done) {
    if (e.age > LIMIT) { endRun(this, 'time'); return; }
    if (e.age > FURY) { if (!e.fury) { e.fury = true; this.emit({ t: 'sig', text: '回廊が敵を猛らせる！' }); } e.atk *= Math.pow(1.04, dt); }
  }
  return s.run === run ? dampen(this, () => o.tick.call(this, dt)) : undefined;
};
P.hurt = function (v, big, raw) {
  const was = this.rawHit; this.rawHit = !!raw;
  try { return o.hurt.call(this, big && cur(this.s, 'big') ? v * (1 + .5 * cur(this.s, 'big')) : v, big, raw); } finally { this.rawHit = was; }
};
P.mult = function (el) { return o.mult.call(this, el) * Math.pow(.5, cur(this.s, 'el:' + el)) * (1 + .6 * bn(this.s, 'el:' + el)); };
P.cdRate = function () { return (o.cdRate.call(this) * (1 + .12 * bn(this.s, 'cd'))) / (1 + .25 * cur(this.s, 'cd')); };
P.gauge = function (v) { return o.gauge.call(this, v * (cur(this.s, 'gauge') ? .5 : 1) * (1 + .4 * bn(this.s, 'gauge'))); };
P.parryWindow = function () { return o.parryWindow.call(this) + .25 * bn(this.s, 'window'); };
const usable = (s) => C.slotCount(s) - cur(s, 'slot');
P.canUse = function (i) { return i < usable(this.s) && o.canUse.call(this, i); };
P.canBattleItem = function () { return !cur(this.s, 'item') && o.canBattleItem.call(this); };

const prevStats = hooks.stats;
hooks.stats = (s, st) => {
  st = prevStats(s, st); if (!inRun(s)) return st;
  const hp = (1 + .25 * bn(s, 'life')) * Math.pow(.82, cur(s, 'life'));
  st.atk = Math.round(st.atk * (1 + .25 * bn(s, 'atk'))); st.hp = Math.round(st.hp * hp); st.crit = Math.min(.9, st.crit + .1 * bn(s, 'crit'));
  return st;
};

/* 放置の成果は、挑戦中でも稼ぎ場の層で計算する */
const offline = C.offline;
C.offline = (s, now) => {
  const run = s.run, kept = [s.endless, s.endlessKills];
  if (run) { s.run = null; if (C.isEndless(s)) s.endless = farmFloor(s); }
  const r = offline(s, now);
  if (run) { s.run = run; [s.endless, s.endlessKills] = kept; }
  return r;
};

/* ---------- 称号 ---------- */
for (const [id, n, d, fx, text] of [['t_d25', '回廊を降りる者', 25, { exp: .08 }, '経験値+8%'], ['t_d50', '深みに慣れた者', 50, { boss: .1 }, '番人・主への威力+10%'], ['t_d100', '百層の踏破者', 100, { atk: .12, hp: .12 }, '攻撃力・HP+12%'], ['t_d200', '底を知らぬ者', 200, { atk: .15, skill: .15 }, '攻撃力・スキル威力+15%']]) {
  const t = { id, n, how: `回廊の挑戦で第${d}層を越える`, val: (s) => s.deep || 0, goal: d, fx, d: text }; C.TITLES.push(t); C.TITLE[id] = t;
}

/* ---------- 目標 ---------- */
const goals = C.goals;
C.goals = (s) => {
  const g = goals(s); if (s.unlocked < D.BASE) return g;
  if (C.isEndless(s)) g.now[0] = s.run ? `回廊の第${(Math.floor(s.run.depth / 10) + 1) * 10}層の主を越える` : '回廊に挑んで記録を伸ばす';
  const next = DEPTHS.find((d) => s.deep < d);
  g.mid.push(next ? `回廊の節目・第${next}層まであと${next - s.deep}層` : `回廊の自己記録（第${s.deep}層）を越える`);
  g.long = g.long.filter((x) => !x.startsWith('無限回廊の深み'));
  g.long.unshift(`回廊の自己記録：第${s.deep}層`);
  return g;
};

/* ---------- 保存 ---------- */
const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), guideRun: 0, v9: 1, deep: 0, oldFloor: 0, run: null, runs: [], dm: {}, notice9: 0 });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const int = (v, max = 1e6) => (Number.isFinite(v) && v > 0 ? Math.floor(Math.min(v, max)) : 0);
  s.v9 = 1; s.deep = int(raw.deep);
  /* 前の回廊で登った層は「旧回廊の記録」として残す（強化の上限もそのまま） */
  s.oldFloor = raw.v9 ? int(raw.oldFloor) : int(raw.endless);
  /* 回廊に挑んだことがある人には、初回の案内を出さない */
  s.guideRun = int(raw.guideRun, 1) || int(raw.deep) || raw.run ? 1 : 0;
  s.notice9 = raw.v9 ? int(raw.notice9) : s.oldFloor;
  s.runs = (Array.isArray(raw.runs) ? raw.runs : []).slice(0, 5).map((x) => ({ d: int(x && x.d), m: Number(x && x.m) || 1, w: x && CAUSE[x.w] ? x.w : '' }));
  s.dm = Object.fromEntries(DEPTHS.filter((d) => (raw.dm || {})[d]).map((d) => [d, 1]));
  const r = raw.v9 && raw.run && typeof raw.run === 'object' && s.unlocked >= D.BASE ? raw.run : null;
  const tally = (src, list) => Object.fromEntries(Object.entries(src || {}).filter(([k]) => list[k]).map(([k, n]) => [k, Math.min(int(n), list[k].max)]).filter((x) => x[1]));
  const p = r && r.pick;
  s.run = r ? { depth: int(r.depth), kills: int(r.kills, NEED), start: int(r.start), curses: tally(r.curses, CURSE), boons: tally(r.boons, BOON), used: int(r.used, 9),
    pick: p && Array.isArray(p.curses) && Array.isArray(p.boons) ? { curses: p.curses.filter((k) => CURSE[k]), boons: p.boons.filter((k) => BOON[k]), curse: CURSE[p.curse] ? p.curse : null } : null } : null;
  if (s.run && s.run.pick && !(s.run.pick.curses.length && s.run.pick.boons.length)) s.run.pick = null;
  /* 挑戦中の階層にいるときは、今の討伐数が正しい（run.kills は離れたときの控え） */
  if (s.run && s.area === D.ENDLESS) { s.run.kills = raw.v9 ? int(raw.endlessKills, NEED) : 0; s.endless = s.run.depth; s.endlessKills = s.run.kills; } else { s.endless = farmFloor(s); s.endlessKills = 0; }
};

Object.assign(C, { CAUSE, FURY, LIMIT, WALL, CURSES, CURSE, BOONS, BOON, DEPTHS, depthReward, depthRank, farmFloor, inRun, startRun, endRun, endReward, pickCurse, pickBoon, autoPick, runMult: mult, usableSlots: usable, RUN_NEED: NEED });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
