/* 血の属性・魔核の刻印・刻停連斬の段階解放。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage8.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;
const { SKILL, Game, hooks, addSkill } = C, P = Game.prototype;
const o = { use: P.use, hit: P.hit, win: P.win, tick: P.tick };

C.UNLOCKS.push({ k: 'blood', area: 24, n: '血の属性' }, { k: 'mark', area: 28, n: '魔核の刻印' });

/* ---------- 血の属性：HPを払い、啜り、追い詰められるほど強い ----------
   cost=最大HPに対する代償（HP1未満にはならない） drain=与ダメージの吸収 low=失ったHPに応じた威力増 */
const BLOOD = [];
function B(id, n, rank, type, cd, x, d, from) { addSkill(id, n, 'blood', rank, type, cd, x, `【血】${d}`, from.src); BLOOD.push({ id, ...from }); }
const start = { src: '24エリア制覇で目覚める', start: true };
B('bd01', '血刃', 2, 'atk', 7, { pow: 5, cost: .04, drain: .3 }, '己の血を刃にして斬り、啜り返す', start);
const AREA = [
  ['bd02', '紅の棘', 3, 'atk', 8, { pow: 2.2, hits: 4, cost: .04 }, '流した血が棘となって突き刺さる'],
  ['bd03', '血の鎧', 3, 'def', 13, { shield: .9, cost: .08 }, '血を固めて身にまとう'],
  ['bd04', '渇きの接吻', 3, 'atk', 10, { pow: 6, drain: .6 }, '渇きのままに命を啜る'],
  ['bd05', '瀉血の闘気', 4, 'sup', 18, { atkUp: [1.2, 10], cost: .12 }, '血を流すほど心が研がれる'],
  ['bd06', '血河奔流', 4, 'atk', 12, { pow: 11, low: .8, cost: .06 }, '傷が深いほど流れは激しい'],
  ['bd07', '緋の呪印', 4, 'sp', 12, { pow: 6, st: ['weak', 1, 12], st2: ['break', .8, 10], cost: .04 }, '血の印で力と守りを奪う'],
  ['bd08', '命の逆流', 5, 'heal', 18, { heal: .4, regen: [.06, 10] }, '失った血が巡り戻る'],
  ['bd09', '千の血針', 5, 'atk', 11, { pow: 1.4, hits: 10, cost: .07, drain: .25 }, '千の針が血を奪い合う'],
  ['bd10', '背水の一太刀', 5, 'atk', 14, { pow: 12, low: 1.6 }, '瀕死であるほど鋭い一太刀'],
  ['bd11', '血盟の城壁', 6, 'def', 15, { shield: 1.1, reflect: .7, cost: .1 }, '血の盟約が受けた傷を返す'],
  ['bd12', '紅月の狂宴', 6, 'atk', 15, { pow: 3.4, hits: 6, drain: .4, low: .6, cost: .08 }, '紅い月の下で舞う六連の刃'],
  ['bd13', '終の献血', 7, 'atk', 20, { pow: 34, low: .8, cost: .25 }, '命の四半分を捧げる一撃'],
];
AREA.forEach(([id, n, rank, type, cd, x, d], i) => { const area = 24 + i * 2; B(id, n, rank, type, cd, x, d, { src: `${D.AREAS[area].n}の魔物と主（24エリア制覇後）`, area }); });
[['bd14', 5, '心臓掴み', 4, 'sp', 13, { pow: 7, st: ['stun', 1, 2.4], drain: .4 }, '心臓を掴んで動きを止める'],
  ['bd15', 11, '血煙の舞', 5, 'sup', 17, { atkUp: [.9, 11], cut: 4, cost: .06 }, '血煙にまぎれ、技を呼び戻す'],
  ['bd16', 17, '鮮血の王冠', 6, 'sup', 22, { atkUp: [1.3, 12], regen: [.04, 12], cost: .15 }, '血の王の冠をいただく'],
  ['bd17', 23, '血海の主', 7, 'atk', 18, { pow: 5, hits: 7, drain: .5, cost: .1 }, '血の海そのものとなって呑み込む']]
  .forEach(([id, i, n, rank, type, cd, x, d]) => B(id, n, rank, type, cd, x, d, { src: `賞金首「${C.BOUNTY[i].n}」（24エリア制覇後）`, bounty: C.BOUNTY[i].id }));
/* 闇や毒の力を混ぜると、血の秘伝になる */
[['h25', 'drain', 'spore', '血啜りの胞子', 'atk', 11, { pow: 9, drain: .6, st: ['poison', 1, 14] }, '体内で芽吹き、血を吸う', '啜る力と腐らせる胞子'],
  ['h26', 'curse', 'bk_b05', '黒血の呪縛', 'sp', 13, { pow: 9, st: ['weak', 1, 16], st2: ['stun', 1, 2.4], cost: .05 }, '呪いが血を黒く凍らせる', '衰えの呪いと荊の抱擁'],
  ['h27', 'bd01', 'ln_ma1', '真祖の牙', 'atk', 10, { pow: 5, hits: 3, drain: .55, low: .7, cost: .08 }, '血の始祖が振るう牙', '最初の血の刃と魔の刃', 1]]
  .forEach(([id, a, b, n, type, cd, x, d, hint, awk = 0]) => { if (SKILL[a] && SKILL[b]) C.SECRET.push({ id, a, b, n, el: 'blood', type, cd, o: x, d, hint, awk }); });
const FROM_AREA = {};
for (const b of BLOOD) if (b.area !== undefined) for (const e of [...D.AREAS[b.area].enemies, D.AREAS[b.area].boss]) FROM_AREA[e.id] = b.id;

const owns = (s, id) => !!(s.skills[hooks.alias(s, id)] || s.evolved[id]);

/* ---------- 早く手に入る強すぎる力は封印されていて、制覇が進むと解けていく ----------
   [制覇エリア数, 力の割合]。刻停連斬は連撃数と足止めの長さで表す */
const T = { low: [[0, .65], [6, .8], [11, 1]], mid: [[0, .55], [6, .75], [11, .9], [16, 1]], high: [[0, .45], [6, .65], [11, .8], [16, 1]], top: [[0, .35], [6, .5], [11, .65], [16, .8], [20, 1]] };
const SEALS = { stoptime: [[0, .45, 6, 1.5], [6, .65, 9, 2.5], [11, .8, 11, 3], [16, 1, 14, 4]], hs_bare: T.low, hs_brink: T.low, hs_mono: T.mid, hs_rise: T.mid, hs_mirror: T.high, hs_swift: T.high, hs_gold: T.high, hs_dream: T.high, hs_fate: T.top };
const sealKey = (id) => { const k = String(id).replace(/(\+|\*[ab])+$/, ''); return SEALS[k] ? k : null; };
const stageOf = (s, key) => SEALS[key].filter((x) => s.unlocked >= x[0]).length - 1;
function sealOf(s, id) {
  const key = sealKey(id); if (!key) return null; const t = SEALS[key], i = stageOf(s, key); if (i >= t.length - 1) return null;
  const [, f, hits, stun] = t[i];
  return { key, stage: i, f, hits, stun, next: t[i + 1][0], text: hits ? `${hits}連撃・足止め${stun}秒` : `力は${Math.round(f * 100)}%` };
}
function applySeal(k, seal) {
  if (seal.hits) { if (k.hits) k.hits = Math.max(1, Math.round(k.hits * seal.hits / 14)); if (k.st && k.st[0] === 'stun') k.st = ['stun', k.st[1], +(k.st[2] * seal.stun / 4).toFixed(1)]; return; }
  const f = seal.f;
  for (const x of ['pow', 'heal', 'shield', 'reflect', 'gauge', 'cut']) if (k[x]) k[x] *= f;
  for (const x of ['atkUp', 'regen']) if (k[x]) k[x] = [k[x][0] * f, k[x][1]];
  if (k.st && k.st[0] === 'stun') k.st = ['stun', k.st[1], +(k.st[2] * f).toFixed(1)];
}
for (const key in SEALS) if (SKILL[key]) SKILL[key].d += '（強すぎる力は封じられており、制覇が進むと解けていく）';
const baseFusion = C.fusion, baseFuse = C.fuse;
const sealed = (s, a, b) => !!(sealOf(s, a) || sealOf(s, b));
C.fusion = (s, a, b) => { const f = baseFusion(s, a, b); return f && sealed(s, a, b) ? { ...f, ok: false, sealed: true } : f; };
C.fuse = (s, a, b, ev) => (sealed(s, a, b) ? null : baseFuse(s, a, b, ev));

/* ---------- 魔核の刻印：スキル1つに1つ。同じ刻印を重ねるとLv3まで育つ ---------- */
const SCALE = [1, 1.35, 1.7], MARKMAX = 3;
const pct = (v) => Math.round(v * 100);
const M = (id, n, c, d, need) => ({ id, n, c, d: (lv) => d(SCALE[lv - 1]), need });
const hasPow = (k) => !!k.pow;
const MARKS = [
  M('haste', '速撃', '#ffe34d', (v) => `再使用-${pct(.2 * v)}%／威力-10%`),
  M('might', '剛撃', '#ff6a4a', (v) => `威力+${pct(.18 * v)}%／再使用+10%`, hasPow),
  M('guard', '守護', '#6fb8ff', (v) => `使うと最大HP${pct(.12 * v)}%の盾`),
  M('drain', '吸命', '#d5163f', (v) => `与ダメージの${pct(.12 * v)}%を追加で吸収`, hasPow),
  M('execute', '断罪', '#c46bff', (v) => `瀕死の敵に威力+${pct(.4 * v)}%`, hasPow),
  M('life', '再生', '#6fe8a0', (v) => `使うと最大HP${pct(.08 * v)}%回復`),
  M('chain', '連鎖', '#7fd0ff', (v) => `威力${pct(.25 * v)}%の追い打ち`, hasPow),
  M('opener', '先陣', '#ff9a6a', (v) => `無傷に近い敵に威力+${pct(.35 * v)}%`, hasPow),
  M('gauge', '解放', '#6fe8ff', (v) => `使うと魔核ゲージ+${Math.round(6 * v)}`),
  M('sunder', '崩し', '#c9a06a', (v) => `${pct(.5 * v)}%で守りを崩す`, hasPow),
  M('focus', '凝縮', '#ffd876', (v) => `連撃を一撃にまとめ、威力+${pct(.12 * v)}%`, (k) => k.hits > 1),
  M('echo', '残響', '#b9a8ff', (v) => `${pct(.15 * v)}%ですぐ再使用できる`),
];
const MARK = Object.fromEntries(MARKS.map((m) => [m.id, m]));
const root_ = (id) => String(id).replace(/(\+|\*[ab])+$/, '');
const markable = (id, m) => !!(SKILL[id] && MARK[m] && (!MARK[m].need || MARK[m].need(SKILL[id])));
function markOf(s, id) { const m = s.marks.on[root_(id)]; return m && s.marks.have[m] && markable(id, m) ? { id: m, lv: s.marks.have[m], def: MARK[m] } : null; }
const markUser = (s, m) => { const r = Object.keys(s.marks.on).find((k) => s.marks.on[k] === m); return r ? Object.keys(s.skills).find((id) => root_(id) === r) : undefined; };
function setMark(s, id, m) {
  if (!C.has(s, 'mark') || !s.skills[id]) return false;
  if (!m) { delete s.marks.on[root_(id)]; return true; }
  if (!s.marks.have[m] || !markable(id, m)) return false;
  for (const k in s.marks.on) if (s.marks.on[k] === m) delete s.marks.on[k];
  s.marks.on[root_(id)] = m; return true;
}
/* 入手は決まった順番：まず12種がそろい、そのあと低いものから育つ */
function giveMark(s, ev) {
  let m = MARKS.find((x) => !s.marks.have[x.id]);
  if (!m) m = MARKS.slice().sort((a, b) => s.marks.have[a.id] - s.marks.have[b.id]).find((x) => s.marks.have[x.id] < MARKMAX);
  if (!m) { s.shards += 2; return null; }
  s.marks.have[m.id] = (s.marks.have[m.id] || 0) + 1; ev && ev({ t: 'mark', id: m.id, lv: s.marks.have[m.id] }); return m.id;
}

P.use = function (i) {
  if (!this.canUse(i)) return false;
  const s = this.s, id = s.slots[i], k = SKILL[id], h = this.hero, e = this.enemy, mk = C.has(s, 'mark') ? markOf(s, id) : null, seal = sealOf(s, id);
  if (!mk && !seal && !k.low) return o.use.call(this, i);
  const keep = ['pow', 'hits', 'st', 'drain', 'heal', 'regen', 'shield', 'reflect', 'atkUp', 'gauge', 'cut'].map((x) => [x, Object.prototype.hasOwnProperty.call(k, x), k[x]]);
  const max = C.heroStats(s).hp, v = mk ? SCALE[mk.lv - 1] : 0, m = mk && mk.id, pw = C.skillPower(s, id);
  let mul = 1, r;
  if (seal) applySeal(k, seal);
  if (k.low) mul *= 1 + k.low * Math.max(0, 1 - h.hp / max);
  if (m === 'haste') mul *= .9;
  if (m === 'might') mul *= 1 + .18 * v;
  if (m === 'execute' && e.hp < e.max * .35) mul *= 1 + .4 * v;
  if (m === 'opener' && e.hp > e.max * .7) mul *= 1 + .35 * v;
  if (m === 'focus') { k.pow = k.pow * k.hits * (1 + .12 * v); k.hits = 1; }
  if (m === 'drain') k.drain = (k.drain || 0) + .12 * v;
  const outer = this.nineMul || 1; this.nineMul = mul;
  try { r = o.use.call(this, i); } finally { this.nineMul = outer; for (const [x, had, val] of keep) if (had) k[x] = val; else delete k[x]; }
  if (!r || !mk) return r;
  const alive = () => this.enemy === e && !e.done && e.hp > 0;
  if (m === 'haste') this.cds[id] *= 1 - .2 * v;
  if (m === 'might') this.cds[id] *= 1.1;
  if (m === 'echo' && this.rng() < .15 * v) this.cds[id] = 0;
  if (h.hp > 0) {
    if (m === 'guard') { h.shield = Math.max(h.shield, Math.round(max * .12 * v)); h.shieldT = Math.max(h.shieldT || 0, 8); }
    if (m === 'life') h.hp = Math.min(max, h.hp + max * .08 * v);
  }
  if (m === 'gauge') this.gauge(6 * v);
  if (m === 'chain' && alive()) this.hit(this.effAtk() * k.pow * pw * .25 * v, k.el);
  if (m === 'sunder' && alive()) this.status('break', .5 * v, 8);
  return r;
};
P.hit = function (raw, el, opt = {}) { return o.hit.call(this, !opt.auto && this.nineMul ? raw * this.nineMul : raw, el, opt); };

P.win = function () {
  const e = this.enemy, s = this.s; if (!e || e.done) return o.win.call(this);
  const r = o.win.call(this); if (!e.done) return r;
  const say = (x) => this.emit(x);
  if (C.has(s, 'blood')) {
    const id = !e.bounty && FROM_AREA[e.def.id];
    if (id && !owns(s, id)) {
      s.bloodPity = (s.bloodPity || 0) + 1;
      if (e.boss || e.elite || this.rng() < .08 || s.bloodPity >= 14) { s.bloodPity = 0; C.learn(s, id, say); }
    }
  }
  if (C.has(s, 'mark')) {
    if (e.bounty) { if (s.bounty[e.bounty.id] === 1) giveMark(s, say); }
    else if (e.boss) { if (++s.marks.boss % 2 === 0) giveMark(s, say); }
    else if (e.elite) { if (++s.marks.elite % 3 === 0) giveMark(s, say); }
  }
  return r;
};

/* 解放した瞬間と、以前の保存データへの反映 */
P.tick = function (dt) {
  const s = this.s;
  if ((this.nineSeek = (this.nineSeek === undefined ? 2 : this.nineSeek + dt)) >= 2) {
    this.nineSeek = 0; const say = (x) => this.emit(x);
    if (C.has(s, 'blood')) for (const b of BLOOD) if ((b.start || (b.bounty && s.bounty[b.bounty])) && !owns(s, b.id)) C.learn(s, b.id, say);
    if (C.has(s, 'mark') && !s.marks.start) { s.marks.start = 1; giveMark(s, say); giveMark(s, say); }
    for (const key in SEALS) if (SKILL[key] && owns(s, key)) {
      const i = stageOf(s, key), was = s.seals[key], t = SEALS[key];
      if (was >= 0 && i > was) say({ t: 'unseal', id: key, full: i === t.length - 1, text: (sealOf(s, key) || {}).text || '本来の力' });
      s.seals[key] = i;
    }
  }
  return o.tick.call(this, dt);
};

const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), marks: { have: {}, on: {}, start: 0, boss: 0, elite: 0 }, seals: {}, bloodPity: 0 });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const int = (v, hi = 1e9) => (Number.isFinite(v) && v > 0 ? Math.floor(Math.min(v, hi)) : 0), r = raw.marks || {};
  s.marks = { have: {}, on: {}, start: int(r.start, 1), boss: int(r.boss), elite: int(r.elite) };
  for (const m of MARKS) { const v = int(r.have && r.have[m.id], MARKMAX); if (v) s.marks.have[m.id] = v; }
  const used = new Set();
  for (const [k, m] of Object.entries(r.on || {})) if (s.marks.have[m] && !used.has(m) && k.length < 200) { s.marks.on[k] = m; used.add(m); }
  s.seals = {}; for (const key in SEALS) { const v = raw.seals && raw.seals[key]; if (Number.isInteger(v) && v >= 0 && v < SEALS[key].length) s.seals[key] = v; }
  s.bloodPity = int(raw.bloodPity, 100);
};

Object.assign(C, { BLOOD, SEALS, sealOf, MARKS, MARK, MARKMAX, markOf, markable, markUser, setMark, giveMark });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
