/* 中盤の新要素①：スキル図鑑・構え・異形の系譜。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage4.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;
const { SKILL, Game, hooks } = C, P = Game.prototype;

/* スキルを足し、入手先を図鑑に残す */
const SOURCES = {};
function addSkill(id, n, el, rank, type, cd, o, d, source) { const k = { id, n, el, rank, type, cd, d, ...o }; D.SKILLS.push(k); SKILL[id] = k; SOURCES[id] = source; return k; }

C.UNLOCKS.push({ k: 'dex', area: 12, n: 'スキル図鑑' }, { k: 'stance', area: 16, n: '構え' }, { k: 'line', area: 20, n: '異形の系譜' });

/* ---------- 構え ---------- */
const STANCES = {
  none: { n: '自然体', c: '#cfd3e6', d: '偏りのない戦い方' },
  mou: { n: '猛攻', c: '#ff6a5a', d: '攻撃+30%／被ダメージ+25%', atk: 1.3, hurt: 1.25 },
  shu: { n: '守勢', c: '#5fb0ff', d: '被ダメージ-30%／見切りやすい／攻撃-15%', atk: .85, hurt: .7, win: .35 },
  jin: { n: '迅雷', c: '#ffe34d', d: '再使用が25%速い／追撃の斬数アップ／攻撃-10%', atk: .9, cd: 1.25, rush: 12 },
};
const ORDER = ['none', 'mou', 'shu', 'jin', 'auto'];
const AUTO_RATE = .6; /* おまかせは手で切り替えるより控えめ */
function stanceOf(g) {
  const s = g.s; if (!C.has(s, 'stance')) return ['none', 0];
  if (s.stance !== 'auto') return [s.stance, 1];
  const e = g.enemy, h = g.hero;
  const k = g.rush ? 'jin' : (e && e.charge > 0) || h.hp < C.heroStats(s).hp * .45 ? 'shu' : 'mou';
  return [k, AUTO_RATE];
}
function setStance(s, id) { if (!C.has(s, 'stance') || !ORDER.includes(id)) return false; s.stance = id; s.stances++; return true; }
const nextStance = (s) => setStance(s, ORDER[(ORDER.indexOf(s.stance) + 1) % ORDER.length]);
const sfx = (g, key, base) => { const [k, w] = stanceOf(g), v = STANCES[k][key]; return v === undefined ? base : base + (v - base) * w; };

/* ---------- 異形の系譜（分岐進化） ---------- */
const LINE_AT = [20, 30, 42];
const LINES = {
  ryu: { n: '竜の系譜', c: '#ff9a4a', names: ['竜鱗の徒', '竜人', '真竜'], d: ['最大HP+12%・通常攻撃+30%', '最大HP+20%・通常攻撃+60%', '最大HP+30%・通常攻撃+100%'], hp: [.12, .2, .3], swing: [.3, .6, 1] },
  ma: { n: '魔の系譜', c: '#c46bff', names: ['魔族', '上位魔', '真魔'], d: ['属性攻撃+10%・与ダメージで少し回復', '属性攻撃+18%・回復量アップ', '属性攻撃+28%・さらに回復'], elem: [.1, .18, .28], leech: [.006, .009, .012] },
  ten: { n: '天の系譜', c: '#ffe9a0', names: ['御使い', '熾天', '天帝'], d: ['盾と回復+20%・会心率+4%', '盾と回復+35%・会心率+7%', '盾と回復+55%・会心率+12%'], care: [.2, .35, .55], crit: [.04, .07, .12] },
};
const L = (line, i, id, n, el, rank, type, cd, o, d) => addSkill(id, n, el, rank, type, cd, o, `【系譜】${d}`, `${LINES[line].n}の第${i + 1}段階`);
L('ryu', 0, 'ln_ryu1', '竜爪連牙', 'earth', 4, 'atk', 7, { pow: 3.2, hits: 3, st: ['break', .5, 8] }, '竜の爪で三度引き裂き、守りを崩す');
L('ryu', 1, 'ln_ryu2', '逆鱗の鎧', 'fire', 6, 'def', 13, { shield: .8, reflect: .5, atkUp: [.5, 8] }, '傷つけた者に怒りを返す鱗');
L('ryu', 2, 'ln_ryu3', '滅界の竜哮', 'fire', 8, 'atk', 16, { pow: 22, st: ['burn', 1, 12], open: .6 }, '無傷の敵ほど深く焼き尽くす咆哮');
L('ma', 0, 'ln_ma1', '血盟の刃', 'dark', 4, 'atk', 8, { pow: 9.5, cost: .08, drain: .5 }, '自らの血を代償に斬り、奪い返す');
L('ma', 1, 'ln_ma2', '堕落の魔眼', 'dark', 6, 'sp', 12, { pow: 7, st: ['stun', 1, 2.6], st2: ['weak', 1, 12] }, '睨みつけた者の力と足を奪う');
L('ma', 2, 'ln_ma3', '魔神降臨', 'space', 8, 'sup', 22, { atkUp: [1.5, 12], gauge: 25 }, '身に魔神を降ろし、魔核を一気に満たす');
L('ten', 0, 'ln_ten1', '天恵の光衣', 'light', 4, 'heal', 15, { heal: .45, shield: .35 }, '癒やしと守りを同時にまとう');
L('ten', 1, 'ln_ten2', '裁きの天槍', 'light', 6, 'atk', 11, { pow: 13, cut: 3 }, '命中すると他の技の再使用が3秒縮む');
L('ten', 2, 'ln_ten3', '七天輪舞', 'light', 8, 'atk', 17, { pow: 2.6, hits: 7, drain: .3 }, '七つの光輪が舞い、命を還す');
const stage = (s) => LINE_AT.filter((a) => s.unlocked >= a).length;
const lv = (s, key) => { const l = LINES[s.line], n = s.line ? stage(s) : 0; return l && n && l[key] ? l[key][n - 1] : 0; };
const lineCost = (s) => (s.line ? Math.floor(C.gearCost(s, 'weapon').gold * 3) : 0);
function grantLine(s, ev) { if (!s.line) return; for (let i = 0; i < stage(s); i++) { const id = `ln_${s.line}${i + 1}`; if (!s.skills[C.hooks.alias(s, id)]) C.learn(s, id, ev); } }
function chooseLine(s, id, ev) {
  if (!C.has(s, 'line') || !LINES[id] || s.line === id || !stage(s)) return false;
  const cost = lineCost(s); if (s.gold < cost) return false;
  s.gold -= cost; s.line = id; s.lineStage = stage(s); grantLine(s, ev); ev && ev({ t: 'lineage', line: id, stage: s.lineStage }); return true;
}

/* ---------- スキル図鑑 ---------- */
function dex(s) {
  const from = {};
  D.AREAS.forEach((a, i) => [...a.enemies, a.boss].forEach((e) => (from[e.skill] = from[e.skill] || []).push({ a, i, e })));
  from[D.RARE.skill] = from[D.RARE.skill] || [];
  return D.SKILLS.map((k) => {
    const owned = !!(s.skills[hooks.alias(s, k.id)] || s.evolved[k.id]);
    let src = SOURCES[k.id];
    if (!src) {
      const list = from[k.id] || [], hit = list.find((x) => s.kills[x.e.id]) || list[0];
      if (['ember', 'mend'].includes(k.id)) src = '最初から持っている';
      else if (/^aw\d$/.test(k.id)) src = `第${k.id.slice(2)}覚醒で習得`;
      else if (k.id === 'coreburst') src = 'Lv2で目覚める力';
      else if (k.id === 'instinct') src = 'Lv6で目覚める力';
      else if (hit) src = s.kills[hit.e.id] ? `${hit.a.n}の「${hit.e.n}」` : hit.i <= s.unlocked ? `${hit.a.n}の魔物` : hit.a.hidden ? 'どこかの秘境' : `${D.CHAPTERS[hit.a.ch].split('　')[0]}の地`;
      else if (k.id === D.RARE.skill) src = 'まれに現れる希少な魔物'; else src = '特別な条件';
    }
    const fuse = C.SECRET.filter((h) => s.secrets[h.id] && (h.a === k.id || h.b === k.id)).map((h) => h.n);
    return { id: k.id, k, owned, src, fuse };
  });
}

/* ---------- 保存 ---------- */
const prevExtra = hooks.extra, prevClean = hooks.sanitize, prevStats = hooks.stats;
hooks.extra = () => ({ ...prevExtra(), stance: 'none', stances: 0, line: '', lineStage: 0 });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  s.stance = ORDER.includes(raw.stance) ? raw.stance : 'none';
  s.stances = Number.isFinite(raw.stances) && raw.stances > 0 ? Math.floor(Math.min(raw.stances, 1e12)) : 0;
  s.line = LINES[raw.line] ? raw.line : ''; s.lineStage = s.line ? Math.min(3, Math.max(0, Math.floor(raw.lineStage) || 0)) : 0;
};
hooks.stats = (s, st) => {
  st = prevStats(s, st); if (!s.line) return st;
  st.hp = Math.round(st.hp * (1 + lv(s, 'hp'))); st.crit = Math.min(.85, st.crit + lv(s, 'crit'));
  return st;
};

/* ---------- 戦闘 ---------- */
const o = {};
for (const k of ['use', 'hit', 'hurt', 'tick', 'effAtk', 'cdRate', 'parryWindow', 'rushMax', 'rushGap']) o[k] = P[k];
P.effAtk = function () { return o.effAtk.call(this) * sfx(this, 'atk', 1); };
P.cdRate = function () { return o.cdRate.call(this) * sfx(this, 'cd', 1); };
P.parryWindow = function () { return o.parryWindow.call(this) + sfx(this, 'win', 0); };
P.rushMax = function () { return o.rushMax.call(this) + Math.round(sfx(this, 'rush', 0)); };
P.rushGap = function () { return o.rushGap.call(this) * (stanceOf(this)[0] === 'jin' ? .82 : 1); };
P.hurt = function (v, big) { return o.hurt.call(this, v * sfx(this, 'hurt', 1), big); };
P.hit = function (raw, el, opt = {}) {
  const e = this.enemy, s = this.s; if (!e || e.hp <= 0) return 0;
  if (opt.swing) raw *= 1 + lv(s, 'swing');
  if (el !== 'none') raw *= 1 + lv(s, 'elem');
  if (this.skillMul && !opt.auto) raw *= this.skillMul;
  const d = o.hit.call(this, raw, el, opt), leech = lv(s, 'leech');
  if (leech && d && this.hero.hp > 0) { const max = C.heroStats(s).hp; this.hero.hp = Math.min(max, this.hero.hp + max * leech * (opt.auto ? .5 : 1)); }
  return d;
};
/* 追加の効果：exec/open=敵の残りHPで威力増 cost=HPを代償 cut=他の再使用を短縮 gauge=魔核ゲージ shieldPow=盾がある時の威力増 */
P.use = function (i) {
  if (!this.canUse(i)) return false;
  const s = this.s, id = s.slots[i], k = SKILL[id], e = this.enemy, h = this.hero;
  let m = 1;
  if (k.exec && e.hp < e.max * .35) m *= 1 + k.exec;
  if (k.open && e.hp > e.max * .7) m *= 1 + k.open;
  if (k.shieldPow && h.shield > 0) m *= 1 + k.shieldPow;
  this.skillMul = m; const r = o.use.call(this, i); this.skillMul = 1;
  if (!r) return r;
  const max = C.heroStats(s).hp, care = lv(s, 'care');
  if (care && k.shield && h.shield > 0) h.shield = Math.round(h.shield * (1 + care));
  if (care && k.heal && h.hp > 0) h.hp = Math.min(max, h.hp + max * Math.min(.9, k.heal) * care);
  if (k.cost && h.hp > 0) h.hp = Math.max(1, h.hp - max * k.cost);
  if (k.cut) for (const x in this.cds) if (x !== id) this.cds[x] = Math.max(0, this.cds[x] - k.cut);
  if (k.gauge) this.gauge(k.gauge);
  return r;
};
P.tick = function (dt) {
  const s = this.s;
  if (s.line && (this.lineSeek = (this.lineSeek || 0) + dt) > 2) {
    this.lineSeek = 0;
    if (stage(s) > s.lineStage) { s.lineStage = stage(s); grantLine(s, (x) => this.emit(x)); this.emit({ t: 'lineage', line: s.line, stage: s.lineStage }); }
  }
  return o.tick.call(this, dt);
};

Object.assign(C, { SOURCES, addSkill, STANCES, stanceOf, setStance, nextStance, LINES, LINE_AT, lineStageOf: stage, lineCost, chooseLine, dex });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
