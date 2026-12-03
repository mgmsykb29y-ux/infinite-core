/* 使命の拡充：道具、挑戦使命、隠し使命と隠しスキル。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage7.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;
const { SKILL, Game, hooks, addSkill } = C, P = Game.prototype;
const count = (o) => Object.keys(o || {}).length;

/* 図鑑は魔物図鑑と同じく、最初から開ける */
C.UNLOCKS.find((u) => u.k === 'dex').area = 0;

/* ---------- 道具 ---------- */
const curArea = (s) => Math.min(D.MAIN - 1, s.unlocked);
const I = (id, n, c, d, use, can) => ({ id, n, c, d, use, can });
const ITEMS = [
  I('exp', '経験の書', '#7fd0ff', '次のレベルに必要な経験値の3割を得る', (g) => { C.gainExp(g.s, Math.floor(C.expNeed(g.s.lv) * .3), (x) => g.emit(x)); if (g.s.autoStat) C.spreadStats(g.s); }),
  I('gold', '魔晶袋', '#ffd45a', '今の強さに見合った魔晶がたっぷり入っている', (g) => { g.s.gold += Math.round((5 + 1.5 * g.s.lv) * 30); }),
  I('mats', '素材箱', '#c9a06a', '一番新しい土地の素材が20個', (g) => { g.s.mats[curArea(g.s)] += 20; }),
  I('pro', '熟練の香', '#c58bff', '装備中のスキルの熟練が進む', (g) => { for (const id of g.s.slots) if (id) g.s.skills[id].pro += 8; }, (g) => g.s.slots.some(Boolean)),
  I('pts', '才の実', '#6fe8a0', '能力ポイント+3', (g) => { g.s.pts += 3; if (g.s.autoStat) C.spreadStats(g.s); }),
  I('hunt', '狩りの香', '#ff9a6a', '5分間、敵の経験値と魔晶が+50%', (g) => { g.s.boost = Math.min(3600, g.s.boost + 300); }),
  I('luck', '幸運の鈴', '#fff0a0', 'この先10回の「喰らう」の幸運が大きく上がる', (g) => { g.s.luckEats = Math.min(200, g.s.luckEats + 10); }, (g) => C.has(g.s, 'eat')),
  I('gauge', '解放の雫', '#6fe8ff', '魔核解放ゲージが満タンになる', (g) => { g.s.burst = 100; g.emit({ t: 'burstready' }); }, (g) => C.has(g.s, 'burst') && g.s.burst < 100 && !(g.hero.burstT > 0)),
  I('smith', '鍛冶の火種', '#ff6a4a', '一番低い装備が、費用なしで1段階上がる', (g) => { const k = smithTarget(g.s); const before = C.gearName(g.s, k); g.s.gear[k]++; const after = C.gearName(g.s, k); if (after !== before) g.emit({ t: 'gearup', k, n: after }); }, (g) => !!smithTarget(g.s)),
  I('shard', '遺片の束', '#d0b0ff', '遺装を鍛える遺片+3', (g) => { g.s.shards += 3; }, (g) => C.has(g.s, 'regalia')),
];
const ITEM = Object.fromEntries(ITEMS.map((x) => [x.id, x]));
function smithTarget(s) { return Object.keys(C.GEAR).filter((k) => s.gear[k] < C.gearCap(s)).sort((a, b) => s.gear[a] - s.gear[b])[0]; }
function give(s, id, n = 1) { s.items[id] = Math.min(999, (s.items[id] || 0) + n); }
const rewardText = (r) => Object.entries(r).map(([k, n]) => `${ITEM[k].n}×${n}`).join('・');
const reward = (s, r) => { for (const [k, n] of Object.entries(r)) give(s, k, n); };
P.canItem = function (id) { const x = ITEM[id]; return !!(x && this.s.items[id] > 0 && (!x.can || x.can(this))); };
P.useItem = function (id) { if (!this.canItem(id)) return false; this.s.items[id]--; if (!this.s.items[id]) delete this.s.items[id]; ITEM[id].use(this); this.s.itemsUsed++; this.emit({ t: 'item', id }); return true; };

/* ---------- 繰り返しの使命を追加。受け取るたびに道具もつく
   追加した使命の報酬は道具だけ（魔晶やポイントまで出すと、成長が2倍以上速くなってしまう） ---------- */
const EXTRA = ['eat', 'cast', 'core', 'hunt'];
const M = C.MISSIONS;
M.eat = { n: '力を貪れ（喰らった回数）', goal: (t) => 5 + t * 15 + t * t * 3, val: (s) => s.eats, when: (s) => C.has(s, 'eat') };
M.cast = { n: '技を磨け（スキル発動回数）', goal: (t) => 50 + t * 150 + t * t * 40, val: (s) => s.casts, when: (s) => s.unlocked >= 3 };
M.core = { n: '弱点を砕け（コアを砕いた回数）', goal: (t) => 3 + t * 6 + t * t, val: (s) => s.cores, when: (s) => C.has(s, 'core') };
M.hunt = { n: '手配書を片づけろ（賞金首の討伐回数）', goal: (t) => 1 + t * 3, val: (s) => Object.values(s.bounty).reduce((a, b) => a + b, 0), when: (s) => C.has(s, 'bounty') };
const ROT = { kill: ['exp', 'gold'], learn: ['pro', 'pts'], up: ['gold', 'pro'], gear: ['mats', 'smith'], elite: ['hunt', 'exp'], eat: ['luck', 'pts'], cast: ['pro', 'gauge'], core: ['gauge', 'hunt'], hunt: ['shard', 'smith'] };
const baseMission = C.mission, baseClaim = C.claim;
C.mission = (s, k) => { const m = baseMission(s, k), r = ROT[k] || ['gold']; const w = M[k].when; m.show = !w || w(s) || !!s.missions[k]; m.ready = m.ready && m.show; let id = r[(m.tier - 1) % r.length]; if (id === 'shard' && !C.has(s, 'regalia')) id = 'smith'; /* 道具がつくのは、元の使命は5段階ごと、追加の使命は2段階ごと（道具が多すぎると進みが速くなりすぎる） */
  m.item = m.tier % (EXTRA.includes(k) ? 2 : 5) === (EXTRA.includes(k) ? 1 : 0) ? { [id]: 1 } : {}; if (EXTRA.includes(k)) m.gold = m.pts = m.mats = 0; return m; };
C.claim = (s, k) => {
  const m = C.mission(s, k); if (!m.ready) return null;
  if (EXTRA.includes(k)) { s.missions[k] = m.tier; reward(s, m.item); return m; }
  const r = baseClaim(s, k); if (r) reward(s, m.item); return r && { ...r, item: m.item };
};

/* ---------- 挑戦使命：一度きり。道具がまとまって手に入る ---------- */
const QUESTS = [];
function Q(id, n, from, goal, val, r) { QUESTS.push({ id, n, from, goal, val, r }); }
const kinds = (s) => count(s.kills), owned = (s) => count(s.skills);
Q('q01', '番人をはじめて倒す', 0, 1, (s) => s.eliteWins + s.bossWins, { exp: 1, gold: 1 });
Q('q02', '魔物図鑑を15種うめる', 1, 15, kinds, { pts: 1, exp: 2 });
Q('q03', 'スキルを15種身につける', 1, 15, owned, { pro: 2 });
Q('q04', '「喰らう」を20回', 2, 20, (s) => s.eats, { luck: 1, gold: 2 });
Q('q05', '弱点コアを10回砕く', 3, 10, (s) => s.cores, { gauge: 1, hunt: 1 });
Q('q06', '会心の締めを5回決める', 3, 5, (s) => s.finishes, { hunt: 2 });
Q('q07', '見切りを10回成功させる', 5, 10, (s) => s.parries, { pro: 2, pts: 1 });
Q('q08', 'スキルを進化させる', 6, 1, (s) => s.evolutions, { pro: 3 });
Q('q09', '核具を3つ作る', 8, 3, (s) => count(s.relics), { mats: 3, smith: 3 });
Q('q10', 'スキルを融合させる', 10, 1, (s) => s.fusions, { mats: 2, pro: 2 });
Q('q11', '魔物図鑑を60種うめる', 10, 60, kinds, { exp: 3, hunt: 2 });
Q('q12', '覚醒する', 12, 1, (s) => s.awaken.n, { pts: 3, gauge: 2 });
Q('q13', 'スキルを60種身につける', 12, 60, owned, { pro: 3, luck: 1 });
Q('q14', 'スキルを10回進化させる', 16, 10, (s) => s.evolutions, { pro: 3, mats: 3 });
Q('q15', '見切りを80回成功させる', 16, 80, (s) => s.parries, { gauge: 3, pts: 3 });
Q('q16', '異形の系譜を選ぶ', 20, 1, (s) => (s.line ? 1 : 0), { hunt: 3, smith: 3 });
Q('q17', '融合を8回行う', 20, 8, (s) => s.fusions, { mats: 3, exp: 3 });
Q('q18', '賞金首をはじめて討つ', 26, 1, (s) => count(s.bounty), { gold: 3, hunt: 2 });
Q('q19', '魔物図鑑を180種うめる', 28, 180, kinds, { exp: 3, luck: 2 });
Q('q20', '賞金首を8体討つ', 32, 8, (s) => count(s.bounty), { shard: 3, smith: 3 });
Q('q21', '遺装を12部位集める', 32, 12, (s) => count(s.regalia), { shard: 3, gold: 3 });
Q('q22', 'スキルを150種身につける', 34, 150, owned, { pro: 3, pts: 3 });
Q('q23', '4回覚醒する', 36, 4, (s) => s.awaken.n, { pts: 3, gauge: 3 });
Q('q24', '第3進化を果たす', 40, 1, (s) => s.thirds, { pro: 3, shard: 2 });
Q('q25', '第3段階の試練を3体突破', 48, 3, (s) => count(s.trials), { shard: 5, hunt: 3 });
Q('q26', '秘境を1つ制覇する', 48, 1, (s) => C.hiddenCleared(s), { shard: 5, smith: 3 });
Q('q27', '賞金首24体をすべて討つ', 48, 24, (s) => count(s.bounty), { shard: 8, luck: 3 });
Q('q28', '第3進化を5回果たす', 48, 5, (s) => s.thirds, { pro: 3, shard: 5 });
Q('q29', '遺装32部位をそろえる', 56, 32, (s) => count(s.regalia), { shard: 8, smith: 3 });
Q('q30', 'スキルを250種身につける', 56, 250, owned, { pro: 3, pts: 3 });
const quest = (s, q) => { const v = Math.min(q.goal, q.val(s) || 0); return { ...q, v, done: !!s.quests[q.id], ready: !s.quests[q.id] && s.unlocked >= q.from && v >= q.goal }; };
function claimQuest(s, id) { const q = QUESTS.find((x) => x.id === id); if (!q || !quest(s, q).ready) return false; s.quests[id] = 1; reward(s, q.r); return true; }
const anyClaim = (s) => Object.keys(M).some((k) => C.mission(s, k).ready) || QUESTS.some((q) => quest(s, q).ready);

/* ---------- 隠し使命：条件は伏せられ、手がかりだけが見える。達成すると隠しスキル ---------- */
const HIDDEN = [];
function X(id, hint, how, ok, r, sk) { const [n, el, rank, type, cd, d, o] = sk; addSkill('hs_' + id, n, el, rank, type, cd, o, `【隠し】${d}`, `隠し使命「${how}」`); SKILL['hs_' + id].hidden = true; HIDDEN.push({ id, hint, how, ok, r, skill: 'hs_' + id }); }
X('brink', '崖の縁で掴んだ勝利', '瀕死で番人や主を倒す', (s) => s.feats.brink >= 1, { luck: 2, pts: 2 }, ['紙一重', 'none', 4, 'atk', 9, '追い詰めた敵にとどめを刺す', { pow: 6, exec: 1.2 }]);
X('bare', '主を前に、何も唱えず', 'スキルを一度も使わず番人や主を倒す', (s) => s.feats.bare >= 1, { pro: 3, gold: 3 }, ['無手の構え', 'none', 3, 'sup', 18, '何も持たない者の強さ', { atkUp: [.85, 11], shield: .25 }]);
X('mono', 'ひとつの色に染まる', '攻撃スキル3つ以上を同じ属性だけにして番人や主を倒す', (s) => s.feats.mono >= 3, { pro: 4, mats: 3 }, ['単色の奔流', 'light', 5, 'atk', 12, '混じりけのない力は止まらない', { pow: 2.4, hits: 6, cut: 2 }]);
X('mirror', '一度の戦いで、三度いなす', '1回の戦いで見切りを3回成功させる', (s) => s.feats.parry3 >= 1, { gauge: 3, pts: 3 }, ['鏡花水月', 'water', 6, 'def', 13, '水面の月は斬れない', { shield: .9, reflect: 1, pow: 6 }]);
X('swift', 'まばたきの間の決着', '10制覇より先で、番人や主を6秒以内に倒す', (s) => s.feats.swift >= 3, { hunt: 3, smith: 3 }, ['雷光一閃', 'thunder', 6, 'atk', 10, '出会い頭の一撃', { pow: 11, open: 1.2 }]);
X('home', 'はじまりの場所を忘れない', '20制覇のあと、はじまりの草原で100体倒す', (s) => s.feats.home >= 100, { exp: 5, luck: 2 }, ['はじまりの一撃', 'wind', 5, 'atk', 8, 'あの日の一撃を、今の力で', { pow: 10, gauge: 20 }]);
X('gold', '黄金を追う者', '黄金の王粘体を5体倒す', (s) => (s.kills.goldslime || 0) >= 5, { gold: 8, luck: 3 }, ['黄金の加護', 'light', 6, 'heal', 19, '黄金の輝きが傷と核を満たす', { heal: .55, gauge: 30, regen: [.04, 9] }]);
X('rise', '何度でも立ち上がる', '敗北を15回重ねる', (s) => s.deaths >= 15, { smith: 5, pts: 5 }, ['七転八起', 'earth', 5, 'sup', 20, '倒れた数が背中を押す', { atkUp: [1, 12], regen: [.05, 12] }]);
X('dream', '休むこともまた修練', '放置の成果を5回受け取る', (s) => s.rests >= 5, { exp: 4, pro: 4 }, ['夢見の秘術', 'time', 6, 'sp', 21, '敵をまどろみへ沈める', { st: ['stun', 1, 4], cut: 4, gauge: 20 }]);
X('fate', '同じ顔を、幾度でも', '同じ魔物を500体倒す', (s) => Object.values(s.kills).some((n) => n >= 500), { hunt: 4, shard: 2 }, ['因縁断ち', 'dark', 7, 'atk', 14, '長い因縁を一刀で断つ', { pow: 18, exec: .8, drain: .3 }]);
function findHidden(s, ev) {
  for (const h of HIDDEN) if (!s.secretQ[h.id] && h.ok(s)) { s.secretQ[h.id] = 1; reward(s, h.r); ev && ev({ t: 'hidden', id: h.id }); C.learn(s, h.skill, ev); }
}

/* ---------- 保存と進行 ---------- */
const prevExtra = hooks.extra, prevClean = hooks.sanitize, prevFx = hooks.fx;
hooks.extra = () => ({ ...prevExtra(), items: {}, itemsUsed: 0, boost: 0, luckEats: 0, quests: {}, secretQ: {}, feats: {} });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const int = (v, max) => (Number.isFinite(v) && v > 0 ? Math.floor(Math.min(v, max)) : 0);
  const pick = (o, keys, max) => Object.fromEntries(keys.map((k) => [k, int((o || {})[k], max)]).filter((x) => x[1]));
  s.items = pick(raw.items, ITEMS.map((x) => x.id), 999); s.quests = pick(raw.quests, QUESTS.map((x) => x.id), 1); s.secretQ = pick(raw.secretQ, HIDDEN.map((x) => x.id), 1);
  s.feats = pick(raw.feats, ['brink', 'bare', 'mono', 'parry3', 'swift', 'home'], 1e9);
  s.itemsUsed = int(raw.itemsUsed, 1e9); s.boost = int(raw.boost, 3600); s.luckEats = int(raw.luckEats, 200);
};
hooks.fx = (s, k) => prevFx(s, k) + (k === 'luck' && s.luckEats > 0 ? 1 : 0);

const o = {};
for (const k of ['spawn', 'win', 'tick', 'eat']) o[k] = P[k];
P.spawn = function () {
  o.spawn.call(this); const s = this.s, e = this.enemy;
  this.fight = { casts: s.casts, parries: s.parries };
  if (e && s.boost > 0) { e.exp = Math.round(e.exp * 1.5); e.gold = Math.round(e.gold * 1.5); }
};
P.eat = function (...a) { const r = o.eat.apply(this, a); if (r && this.s.luckEats > 0) this.s.luckEats--; return r; };
P.win = function () {
  const e = this.enemy, s = this.s; if (!e || e.done) return;
  const hp = this.hero.hp, f = this.fight || { casts: 0, parries: 0 }, area = s.area;
  const r = o.win.call(this); if (!e.done) return r;
  const add = (k, n = 1) => (s.feats[k] = (s.feats[k] || 0) + n);
  if (e.boss || e.elite) {
    if (hp > 0 && hp < C.heroStats(s).hp * .1) add('brink');
    if (s.casts === f.casts) add('bare');
    if (s.parries - f.parries >= 3) add('parry3');
    if (e.age <= 6 && s.unlocked >= 10) add('swift');
    const atk = s.slots.map((id, i) => i < C.slotCount(s) && id && SKILL[id]).filter((k) => k && k.pow);
    if (atk.length >= 3 && atk.every((k) => k.el === atk[0].el)) add('mono');
    /* 主は2回に1回、道具を落とす（入手は決まった順番） */
    if (e.boss && !e.bounty && s.bossWins % 2 === 0) { const id = ['exp', 'gold', 'mats', 'pro', 'pts', 'hunt', 'smith'][(s.bossWins / 2) % 7]; give(s, id); this.emit({ t: 'drop', id }); }
  } else if (area === 0 && s.unlocked >= 20) add('home');
  if (e.def.rare) { give(s, 'luck'); this.emit({ t: 'drop', id: 'luck' }); }
  return r;
};
P.tick = function (dt) {
  const s = this.s;
  if (s.boost > 0) s.boost = Math.max(0, s.boost - dt);
  if ((this.hideSeek = (this.hideSeek || 0) + dt) > 2) { this.hideSeek = 0; findHidden(s, (x) => this.emit(x)); }
  return o.tick.call(this, dt);
};

Object.assign(C, { ITEMS, ITEM, give, rewardText, QUESTS, quest, claimQuest, anyClaim, HIDDEN, findHidden });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
