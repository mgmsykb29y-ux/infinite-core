/* v12：魔装（回廊の戦利品）、賭けの降下、唯一品。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage16.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;
const { Game, hooks } = C, P = Game.prototype;

const KINDS = { w: { n: '武器', base: ['魔剣', '魔槍', '魔斧', '魔鎌', '魔弓', '魔刀'] }, a: { n: '防具', base: ['魔鎧', '魔衣', '魔甲', '魔盾', '魔兜'] }, c: { n: '装飾', base: ['魔輪', '魔珠', '魔符', '魔鈴', '魔冠'] } };
const QUAL = [{ n: '精', c: '#6fc4ff', lines: 2, roll: [0, .6], ash: 1, cost: 8 }, { n: '稀', c: '#c58bff', lines: 3, roll: [0, .75], ash: 3, cost: 12 }, { n: '秘', c: '#ffb23d', lines: 3, roll: [.4, 1], ash: 8, cost: 20 }, { n: '神', c: '#ff6a7a', lines: 4, roll: [.5, 1], ash: 20, cost: 35 }];
const UNIQ = { n: '唯一', c: '#8ffff0' };
const LIMIT = 30;

/* ---------- 能力：戦い方が変わるもの ---------- */
const pc = (v) => Math.round(v * 100) + '%', p1 = (v) => (v * 100).toFixed(1) + '%', sec = (v) => v.toFixed(1) + '秒';
const AFFIX = {};
const A = (k, word, min, max, text) => (AFFIX[k] = { k, word, min, max, text });
A('x_echo', '残響', .08, .2, (v) => `技の傷が${pc(v)}の確率でもう一度入る`);
A('x_reset', '輪廻', .06, .15, (v) => `技を使うと${pc(v)}の確率で再使用がすぐ戻る`);
A('x_double', '虚打', .05, .12, (v) => `${pc(v)}の確率で技の威力が2倍`);
A('x_swing2', '双牙', .15, .45, (v) => `通常攻撃が${pc(v)}の確率でもう一度当たる`);
A('x_null', '空蝉', .05, .11, (v) => `${pc(v)}の確率で被弾を無効`);
A('x_stand', '不屈', .2, .45, (v) => `倒れる傷を${pc(v)}の確率でこらえる`);
A('x_start', '先陣', .1, .25, (v) => `戦いの始まりに最大HP${pc(v)}の盾`);
A('x_kill', '啜命', .03, .08, (v) => `敵を倒すとHP${pc(v)}回復`);
A('x_regen', '再生', .004, .012, (v) => `毎秒HP${p1(v)}再生`);
A('x_pierce', '穿孔', .08, .22, (v) => `技が敵の防御を${pc(v)}無視`);
A('x_burn', '業火', .15, .45, (v) => `燃焼中の敵への威力+${pc(v)}`);
A('x_poison', '蝕毒', .15, .45, (v) => `毒の敵への威力+${pc(v)}`);
A('x_shieldPow', '城砦', .15, .45, (v) => `盾がある間の威力+${pc(v)}`);
A('x_weak', '看破', .08, .25, (v) => `弱点を突いた時の威力+${pc(v)}`);
A('x_noAdv', '無相', .25, .6, (v) => `属性の相性不利を${pc(v)}打ち消す`);
A('x_multi', '乱舞', .15, .4, (v) => `連撃の技の威力+${pc(v)}`);
A('x_switch', '万彩', .1, .3, (v) => `違う属性の技を続けると威力+${pc(v)}`);
A('x_same', '一途', .1, .3, (v) => `同じ属性の技を続けると威力+${pc(v)}`);
A('x_bigCut', '金剛', .1, .22, (v) => `大技の傷-${pc(v)}`);
A('x_shield', '厚壁', .15, .45, (v) => `盾の量+${pc(v)}`);
A('x_healHit', '反転', .5, 1.4, (v) => `回復の技が敵への傷にもなる（強さ${pc(v)}）`);
A('x_burstTime', '延焔', 1.5, 3.5, (v) => `魔核解放の時間+${sec(v)}`);
for (const [el, e] of Object.entries(D.ELEMENTS)) if (el !== 'none') A('x_el_' + el, e.n + '紋', .15, .45, (v) => `${e.n}の威力+${pc(v)}`);
A('atk', '剛力', .08, .2, (v) => `攻撃+${pc(v)}`);
A('hp', '巨躯', .08, .2, (v) => `最大HP+${pc(v)}`);
A('skill', '秘術', .08, .2, (v) => `スキル威力+${pc(v)}`);
A('boss', '討主', .12, .3, (v) => `番人・主への威力+${pc(v)}`);
A('critdmg', '会心', .2, .55, (v) => `会心の威力+${pc(v)}`);
A('crit', '鷹眼', .04, .1, (v) => `会心率+${pc(v)}`);
A('cdr', '迅速', .04, .09, (v) => `再使用-${pc(v)}`);
A('burst', '解放', .12, .35, (v) => `魔核解放中の威力+${pc(v)}`);
A('gain', '滾り', .1, .3, (v) => `解放ゲージの溜まり+${pc(v)}`);
A('parry', '返刃', .25, .6, (v) => `見切りの反撃の威力+${pc(v)}`);
A('swing', '剣舞', .2, .6, (v) => `通常攻撃の威力+${pc(v)}`);
/* 魔装だけの能力 */
A('m_parryGauge', '明鏡', 30, 70, (v) => `見切りに成功すると解放ゲージ+${Math.round(v)}`);
A('m_carry', '延焼', .4, .9, (v) => `敵の燃焼と毒が${pc(v)}の確率で次の敵に移る`);
A('m_killCd', '連鎖', .5, 1.5, (v) => `敵を倒すと全ての技の再使用-${sec(v)}`);
A('m_opener', '初太刀', .4, 1.2, (v) => `戦いで最初に使う技の威力+${pc(v)}`);
A('m_gaugeKill', '喰魂', 4, 10, (v) => `敵を倒すと解放ゲージ+${Math.round(v)}`);
A('m_shieldKill', '残殻', .05, .14, (v) => `敵を倒すと最大HP${pc(v)}の盾`);
A('m_brink', '逆境', .2, .45, (v) => `HPが3割を切ると、戦いごとに一度HP${pc(v)}回復`);
A('m_burstReset', '開闢', 1, 1, () => '魔核解放と同時に、全ての技の再使用が戻る');
const POOL = Object.keys(AFFIX).filter((k) => k !== 'm_burstReset');
/* 重ねすぎると戦いにならない能力は上限を設ける（魔装の合計） */
const CAP = { x_null: .25, x_stand: .7, x_double: .3, x_reset: .3, x_echo: .45, x_swing2: 1, x_bigCut: .45, x_pierce: .55, x_noAdv: .65, x_regen: .035, cdr: .2, crit: .25 };

/* ---------- 唯一品：深さと制約の条件を満たして、10層の区切りを越えると手に入る ---------- */
const UNIQUES = [];
const U = (n, kind, d, need, a) => UNIQUES.push({ id: 'u' + UNIQUES.length, n, kind, d, need, a });
U('始まりの折剣', 'w', 20, {}, ['m_opener', 'atk', 'swing']);
U('小鬼王の外套', 'a', 30, { w: 4 }, ['x_start', 'x_kill', 'hp']);
U('啜る核の指輪', 'c', 30, { c: 'heal' }, ['x_kill', 'x_regen', 'm_brink']);
U('灰降る長槍', 'w', 40, { c: 'atk' }, ['x_burn', 'm_carry', 'x_el_fire']);
U('沼主の鱗衣', 'a', 40, { c: 'hp' }, ['x_poison', 'm_carry', 'x_el_poison']);
U('時盗みの砂輪', 'c', 50, { c: 'cd' }, ['cdr', 'x_reset', 'm_killCd']);
U('三枠の誓剣', 'w', 50, { c: 'slot' }, ['m_opener', 'skill', 'x_double']);
U('裸身の法衣', 'a', 60, { c: 'shield' }, ['x_null', 'x_stand', 'x_regen']);
U('大技喰いの盾', 'a', 60, { c: 'big' }, ['x_bigCut', 'parry', 'm_parryGauge']);
U('明鏡止水の珠', 'c', 70, { w: 10 }, ['m_parryGauge', 'parry', 'x_echo']);
U('欠け器の呪剣', 'w', 70, { c: 'life' }, ['m_brink', 'critdmg', 'x_weak']);
U('濁核の鈴', 'c', 70, { c: 'gauge' }, ['gain', 'm_gaugeKill', 'x_burstTime']);
U('闇払いの直刀', 'w', 80, { c: 'veil' }, ['x_pierce', 'x_multi', 'atk']);
U('素手の闘衣', 'a', 80, { c: 'item' }, ['m_shieldKill', 'x_shield', 'x_shieldPow']);
U('万彩の杖槍', 'w', 90, { el: 1 }, ['x_switch', 'x_noAdv', 'skill']);
U('一途の紅冠', 'c', 90, { el: 1 }, ['x_same', 'x_weak', 'crit']);
U('百層の王剣', 'w', 100, { w: 14 }, ['boss', 'atk', 'x_double']);
U('百層の王鎧', 'a', 100, { w: 14 }, ['hp', 'x_stand', 'x_kill']);
U('百層の王印', 'c', 100, { w: 14 }, ['skill', 'x_echo', 'cdr']);
U('開闢の宝輪', 'c', 110, { w: 16 }, ['m_burstReset', 'burst', 'gain']);
U('双牙の鎖鎌', 'w', 110, { c: 'atk', n: 2 }, ['x_swing2', 'swing', 'crit']);
U('不動の城壁鎧', 'a', 120, { c: 'hp', n: 2 }, ['x_shield', 'x_start', 'x_shieldPow']);
U('輪廻の螺旋珠', 'c', 120, { c: 'cd', n: 2 }, ['x_reset', 'm_killCd', 'x_multi']);
U('残響の大太刀', 'w', 130, { w: 20 }, ['x_echo', 'critdmg', 'x_pierce']);
U('空蝉の千衣', 'a', 130, { c: 'life', n: 2 }, ['x_null', 'm_brink', 'x_bigCut']);
U('虚無の指輪', 'c', 140, { w: 22 }, ['x_double', 'x_noAdv', 'boss']);
U('主殺しの極槍', 'w', 150, { w: 24 }, ['boss', 'x_weak', 'm_opener']);
U('不死鳥の羽衣', 'a', 150, { c: 'heal', n: 2 }, ['x_stand', 'x_healHit', 'x_regen']);
U('深淵の脈珠', 'c', 175, { w: 24 }, ['m_gaugeKill', 'burst', 'x_burstTime']);
U('星断ちの魔刀', 'w', 175, { c: 'big', n: 2 }, ['x_pierce', 'x_double', 'atk']);
U('永劫の玉座鎧', 'a', 200, { w: 28 }, ['hp', 'x_bigCut', 'm_shieldKill']);
U('万象の瞳', 'c', 200, { el: 2 }, ['x_switch', 'm_opener', 'skill']);
U('終焉の指揮刃', 'w', 230, { w: 30 }, ['m_killCd', 'x_echo', 'critdmg']);
U('始原の薄膜', 'a', 230, { w: 30 }, ['x_null', 'x_regen', 'm_carry']);
U('無窮の核冠', 'c', 260, { w: 34 }, ['m_burstReset', 'x_reset', 'x_echo']);
U('果てを知る一刀', 'w', 300, { w: 36 }, ['atk', 'x_double', 'boss']);
const UNIQUE = Object.fromEntries(UNIQUES.map((u) => [u.id, u]));

const weight = (run) => Object.entries(run.curses).reduce((a, [id, n]) => a + C.CURSE[id].w * n, 0);
const elCurses = (run) => Object.keys(run.curses).filter((k) => k.startsWith('el:')).length;
function needText(u) {
  const x = [`第${u.d}層以上の区切りを越える`], q = u.need;
  if (q.w) x.push(`制約の重さ${q.w}以上`);
  if (q.c) x.push(`制約「${C.CURSE[q.c].n}」を${q.n || 1}つ以上`);
  if (q.el) x.push(`属性を拒む層の制約を${q.el}種以上`);
  return x.join('・');
}
const meets = (u, run) => { const q = u.need; return run.depth >= u.d && (!q.w || weight(run) >= q.w) && (!q.c || (run.curses[q.c] || 0) >= (q.n || 1)) && (!q.el || elCurses(run) >= q.el); };

/* ---------- 品物 ---------- */
const depthMul = (d) => .6 + .4 * Math.min(1, d / 150) + Math.min(.3, Math.max(0, d - 150) / 500);
const value = (it, i) => { const [k, r] = it.a[i], x = AFFIX[k]; if (k === 'm_burstReset') return 1; return (x.min + (x.max - x.min) * r) * depthMul(it.d); };
const lines = (it) => it.a.map(([k], i) => AFFIX[k].text(value(it, i)));
const qual = (it) => (it.u ? UNIQ : QUAL[it.q]);
function itemName(it) {
  if (it.u) return UNIQUE[it.u].n;
  const base = KINDS[it.k].base;
  return `${AFFIX[it.a[0][0]].word}の${base[it.b % base.length]}`;
}
const score = (it) => (it.u ? 100 : it.q * 10) + it.a.reduce((a, x) => a + x[1], 0) + it.d / 100;
/* 賭けの降下：重い制約を背負うほど、落ちやすく、質が上がる */
function odds(depth, w) {
  const god = depth < 50 ? 0 : Math.max(0, Math.min(.3, (depth - 50) / 1500 + w * .006));
  const secret = Math.max(.04, Math.min(.45, depth / 600 + w * .012));
  const rare = Math.min(.5, .35 + w * .006);
  return { god, secret, rare, drop: Math.min(.4, .08 + w * .008) };
}
function roll(g, depth, w, bonus = 0) {
  const r = g.rng, o = odds(depth, w + bonus), x = r();
  const q = x < o.god ? 3 : x < o.god + o.secret ? 2 : x < o.god + o.secret + o.rare ? 1 : 0;
  const k = ['w', 'a', 'c'][Math.floor(r() * 3)], pool = POOL.slice(), a = [], [lo, hi] = QUAL[q].roll;
  for (let i = 0; i < QUAL[q].lines; i++) a.push([pool.splice(Math.floor(r() * pool.length), 1)[0], +(lo + (hi - lo) * r()).toFixed(3)]);
  return { id: 0, k, q, d: depth, a, b: Math.floor(r() * 30), u: '', lock: false };
}
function uniqueItem(u) { return { id: 0, k: u.kind, q: 3, d: u.d, a: u.a.map((k) => [k, 1.15]), b: 0, u: u.id, lock: true }; }

const M = (s) => s.maso;
const find = (s, id) => M(s).inv.find((x) => x.id === id);
const equipped = (s) => ['w', 'a', 'c'].map((k) => M(s).on[k] && find(s, M(s).on[k])).filter(Boolean);
const isOn = (s, it) => M(s).on[it.k] === it.id;
const normal = (s) => M(s).inv.filter((x) => !x.u);
function scrap(s, it) { const m = M(s); m.inv = m.inv.filter((x) => x !== it); m.ash += QUAL[it.q].ash; if (m.on[it.k] === it.id) m.on[it.k] = 0; if (m.pend && m.pend.id === it.id) m.pend = null; }
/* 戻り値：'keep' 手元に残った / 'auto' 自動で分解した */
function addItem(s, it) {
  const m = M(s); it.id = m.next++; m.got++;
  if (!it.u && it.q < m.keep) { m.ash += QUAL[it.q].ash; return 'auto'; }
  m.inv.push(it); if (it.u) m.found[it.u] = 1;
  if (!m.on[it.k]) m.on[it.k] = it.id;
  if (normal(s).length > LIMIT) {
    const weak = normal(s).filter((x) => !x.lock && !isOn(s, x)).sort((a, b) => score(a) - score(b))[0];
    if (weak) { scrap(s, weak); if (weak === it) return 'auto'; }
  }
  return 'keep';
}
function drop(g, it) {
  const result = addItem(g.s, it);
  g.emit({ t: 'loot', item: { ...it, a: it.a.map((x) => x.slice()) }, result });
}
function equip(s, id) { const it = find(s, id); if (!it) return false; M(s).on[it.k] = isOn(s, it) ? 0 : id; return true; }
function lock(s, id) { const it = find(s, id); if (!it) return false; it.lock = !it.lock; return true; }
function dismantle(s, id) { const it = find(s, id); if (!it || it.u || it.lock || isOn(s, it)) return false; scrap(s, it); return true; }
const sweepList = (s, max) => normal(s).filter((x) => x.q <= max && !x.lock && !isOn(s, x));
function sweep(s, max) { const l = sweepList(s, max); l.forEach((x) => scrap(s, x)); return l.length; }
/* 引き直し：欠片を払って新しい能力を一つ見る。今の能力と比べて選べる */
const rerollCost = (it) => QUAL[it.q].cost;
function reroll(g, id, i) {
  const s = g.s, m = M(s), it = find(s, id); if (!it || it.u || m.pend || !it.a[i] || m.ash < rerollCost(it)) return false;
  const pool = POOL.filter((k) => !it.a.some((x) => x[0] === k)), [lo, hi] = QUAL[it.q].roll;
  m.ash -= rerollCost(it); m.pend = { id, i, a: [pool[Math.floor(g.rng() * pool.length)], +(lo + (hi - lo) * g.rng()).toFixed(3)] };
  return true;
}
function settle(s, take) { const m = M(s), p = m.pend; if (!p) return false; const it = find(s, p.id); if (take && it && it.a[p.i]) it.a[p.i] = p.a; m.pend = null; return true; }

/* ---------- 効果 ---------- */
function sum(s, k) {
  if (!s.maso) return 0;
  const m = s.maso; if (!m.on.w && !m.on.a && !m.on.c) return 0;
  let v = 0; for (const it of equipped(s)) for (let i = 0; i < it.a.length; i++) if (it.a[i][0] === k) v += value(it, i);
  return CAP[k] ? Math.min(CAP[k], v) : v;
}
const prevFx = hooks.fx, prevX = hooks.xfx;
hooks.fx = (s, k) => (prevFx ? prevFx(s, k) : 0) + (k[0] === 'x' && k[1] === '_' ? 0 : sum(s, k));
hooks.xfx = (s, k) => (prevX ? prevX(s, k) : 0) + sum(s, k);

const o = {};
for (const k of ['win', 'spawn', 'use', 'hit', 'hurt', 'counter', 'unleash', 'gauge']) o[k] = P[k];
const maxhp = (g) => C.heroStats(g.s).hp;
P.spawn = function () {
  o.spawn.call(this);
  const e = this.enemy; if (e && this.carried) { for (const k in this.carried) e.st[k] = this.carried[k]; this.carried = null; this.emit({ t: 'sig', text: '延焼が移った！', good: true }); }
};
P.use = function (i) {
  const e = this.enemy, v = e && !e.opened ? sum(this.s, 'm_opener') : 0;
  const k = C.SKILL[this.s.slots[i]];
  if (!v || !k || !k.pow || !this.canUse(i)) return o.use.call(this, i);
  e.opened = true; this.opening = v;
  try { return o.use.call(this, i); } finally { this.opening = 0; }
};
P.hit = function (raw, el, opt = {}) { return o.hit.call(this, this.opening && !opt.auto && !opt.swing ? raw * (1 + this.opening) : raw, el, opt); };
P.hurt = function (v, big, raw) {
  const r = o.hurt.call(this, v, big, raw), e = this.enemy, h = this.hero;
  if (e && !e.done && !e.brinked && h.hp > 0) { const b = sum(this.s, 'm_brink'); if (b && h.hp < maxhp(this) * .3) { e.brinked = true; const n = Math.round(maxhp(this) * b); h.hp = Math.min(maxhp(this), h.hp + n); this.emit({ t: 'heal', v: n }); } }
  return r;
};
P.counter = function () { const v = sum(this.s, 'm_parryGauge'); const r = o.counter.call(this); if (v) this.gauge(v); return r; };
P.unleash = function () { const r = o.unleash.apply(this, arguments); if (r && sum(this.s, 'm_burstReset')) this.cds = {}; return r; };
P.win = function () {
  const s = this.s, e = this.enemy; if (!e || e.done) return o.win.apply(this, arguments);
  const was = C.inRun(s), before = was ? s.run.depth : 0, boss = e.boss, st = { burn: e.st.burn, poison: e.st.poison };
  const r = o.win.apply(this, arguments); if (!e.done) return r;
  const kc = sum(s, 'm_killCd'); if (kc) for (const k in this.cds) this.cds[k] = Math.max(0, this.cds[k] - kc);
  const gk = sum(s, 'm_gaugeKill'); if (gk) this.gauge(gk);
  const sk = sum(s, 'm_shieldKill'); if (sk && this.hero.hp > 0) { const max = maxhp(this); this.hero.shield = Math.round(Math.max(this.hero.shield, max * sk)); this.hero.shieldT = Math.max(this.hero.shieldT || 0, 8); }
  const ca = sum(s, 'm_carry'); if (ca && (st.burn || st.poison) && this.rng() < ca) { this.carried = {}; for (const k in st) if (st[k]) this.carried[k] = { ...st[k], t: Math.max(st[k].t, 5) }; }
  if (was && boss && C.inRun(s) && s.run.depth > before) loot(this, before);
  return r;
};
/* 回廊の主を倒すと戦利品。10層の区切りは必ず落ちる */
function loot(g, before) {
  const s = g.s, run = s.run, w = weight(run), crossed = Math.floor(run.depth / 10) > Math.floor(before / 10);
  if (crossed || g.rng() < odds(run.depth, w).drop) drop(g, roll(g, run.depth, w, crossed ? 3 : 0));
  if (!crossed) return;
  const u = UNIQUES.find((x) => !M(s).found[x.id] && meets(x, run));
  if (u) drop(g, uniqueItem(u));
}

/* ---------- 保存 ---------- */
const blank = () => ({ inv: [], on: { w: 0, a: 0, c: 0 }, next: 1, keep: 0, ash: 0, got: 0, found: {}, pend: null });
const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), maso: blank() });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const int = (v, max = 1e9) => (Number.isFinite(v) && v > 0 ? Math.floor(Math.min(v, max)) : 0);
  const r = raw.maso || {}, m = blank(), ids = new Set(); s.maso = m;
  const pair = (x) => Array.isArray(x) && AFFIX[x[0]] && Number.isFinite(x[1]);
  const clean = (x) => [x[0], Math.max(0, Math.min(1.15, x[1]))];
  let plain = 0;
  for (const it of Array.isArray(r.inv) ? r.inv : []) {
    if (!it || !KINDS[it.k] || !int(it.id) || ids.has(it.id)) continue;
    const u = UNIQUE[it.u]; let a;
    if (u) a = uniqueItem(u).a; else { a = (Array.isArray(it.a) ? it.a : []).filter(pair).slice(0, 4).map(clean); if (!a.length || ++plain > LIMIT) continue; }
    ids.add(it.id); m.inv.push({ id: int(it.id), k: u ? u.kind : it.k, q: u ? 3 : int(it.q, 3), d: u ? u.d : int(it.d, 1e6), a, b: int(it.b, 1000), u: u ? u.id : '', lock: !!it.lock });
  }
  for (const k in m.on) { const id = r.on && r.on[k]; m.on[k] = m.inv.some((x) => x.id === id && x.k === k) ? id : 0; }
  m.next = Math.max(int(r.next) || 1, ...m.inv.map((x) => x.id + 1)); m.keep = int(r.keep, 3); m.ash = int(r.ash); m.got = int(r.got);
  m.found = Object.fromEntries(UNIQUES.filter((u) => (r.found || {})[u.id]).map((u) => [u.id, 1]));
  const p = r.pend; m.pend = p && pair(p.a) && m.inv.some((x) => x.id === p.id && x.a[p.i]) ? { id: p.id, i: p.i, a: clean(p.a) } : null;
};

const masoOpen = (s) => s.unlocked >= D.BASE;
Object.assign(C, { MASO: { KINDS, QUAL, UNIQ, LIMIT, AFFIX, POOL, CAP, UNIQUES, UNIQUE }, masoOpen, masoValue: value, masoLines: lines, masoQual: qual, masoName: itemName, masoScore: score, masoOdds: odds, masoRoll: roll, masoUnique: uniqueItem, masoNeed: needText, masoMeets: meets,
  masoFind: find, masoWorn: equipped, masoIsOn: isOn, masoNormal: normal, masoAdd: addItem, masoDrop: drop, masoEquip: equip, masoLock: lock, masoDismantle: dismantle, masoSweep: sweep, masoSweepList: sweepList, masoRerollCost: rerollCost, masoReroll: reroll, masoSettle: settle, masoSum: sum, runWeight: weight });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
