/* 中盤の新要素②：賞金首・遺装・核具の追加。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage5.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;
const { Game, hooks, addSkill } = C, P = Game.prototype;
C.UNLOCKS.push({ k: 'bounty', area: 26, n: '賞金首' }, { k: 'regalia', area: 32, n: '遺装' });

/* ---------- 賞金首の固有能力 ---------- */
const ABIL = {
  mirror: ['反射', 'スキルで与えた傷の一部が返ってくる。盾が有効'],
  shift: ['変転', '8秒ごとに属性が変わる。いろいろな属性をそろえよう'],
  clone: ['幻影', '幻を呼び、攻撃をそらす。多段攻撃で幻を消そう'],
  clock: ['刻限', '75秒以内に倒さないと逃げられる'],
  thorn: ['棘皮', '通常攻撃のたびに傷を負う。盾と回復を用意しよう'],
  hard: ['金剛', '一撃で通る傷に上限がある。手数と継続ダメージが有効'],
  shell: ['層殻', '15秒ごとに殻をまとう。12回当てるまで傷が通らない'],
  frenzy: ['狂走', '時間がたつほど攻撃が速くなる'],
  regen: ['再生', '燃焼か毒を与えないと傷がふさがる'],
  seal: ['封印', '9秒ごとにスキルを1つ封じる'],
  hunger: ['核喰い', '魔核ゲージを奪い続ける'],
  strip: ['剥奪', '12秒ごとに盾と強化を打ち消す'],
  vamp: ['吸命', '傷を与えるたびに回復する。見切りと盾で防ごう'],
  triple: ['三連', '通常攻撃が3回になる'],
  hasty: ['速唱', '大技を何度も放つ。見切りの出番'],
  miasma: ['瘴気', '戦っている間、体力が削られる'],
  wall: ['鉄壁', '防御崩しか行動不能でないと傷が通りにくい'],
  opening: ['隙待ち', '大技の構えと行動不能の間だけ深く傷が通る'],
  rage: ['逆上', '体力が3割を切ると攻撃が跳ね上がる'],
  curse: ['呪詛', '受ける回復が半分になる'],
};
/* id|名前|属性|姿|色相|能力|体力倍率|喰らえるスキル(名前,種類,待ち時間,説明,効果) */
const B = (id, n, el, shape, hue, abil, k, sk) => ({ id, n, el, shape, hue, abil, k, sk });
const BOUNTY = [
  B('b01', '鏡喰らいのザグ', 'ice', 'mimic', 195, ['mirror'], 1, ['鏡面返し', 'def', 12, '受けた力を倍にして返す鏡', { shield: .5, reflect: 1.2 }]),
  B('b02', '七色蜥蜴ミルラ', 'fire', 'lizard', 320, ['shift'], 1, ['彩変の尾', 'atk', 7, '色を変えながら尾で打つ', { pow: 3.4, hits: 3, el2: 'water' }]),
  B('b03', '千影の道化', 'dark', 'mage', 285, ['clone'], .8, ['千影乱舞', 'atk', 9, '影の分身が一斉に斬る', { pow: 1.5, hits: 9 }]),
  B('b04', '刻盗人クロウ', 'time', 'reaper', 170, ['clock'], .85, ['時の早贄', 'sup', 18, '時を盗み、他の技を呼び戻す', { cut: 6, atkUp: [.35, 8] }]),
  B('b05', '荊の女主人', 'poison', 'plant', 345, ['thorn'], 1, ['荊の抱擁', 'atk', 10, '荊で締め上げ、毒を流し込む', { pow: 8, st: ['poison', 1, 12], drain: .25 }]),
  B('b06', '金剛甲ドゴン', 'earth', 'beetle', 48, ['hard'], .8, ['千鎚', 'atk', 9, '小さな衝撃を重ねて砕く', { pow: 1.2, hits: 12, st: ['break', .5, 8] }]),
  B('b07', '九重殻の主', 'water', 'snail', 215, ['shell'], .9, ['九重の殻', 'def', 14, '幾重もの殻。盾がある間の技は強まる', { shield: .9, regen: [.03, 8] }]),
  B('b08', '韋駄天狼', 'wind', 'wolf', 135, ['frenzy'], 1, ['疾走裂牙', 'atk', 6, '風より速い牙。他の技の再使用も縮む', { pow: 6.5, hits: 2, cut: 1.5 }]),
  B('b09', '不枯の古樹', 'earth', 'treant', 95, ['regen'], 1, ['生命の年輪', 'heal', 16, '年輪の力で傷をふさぎ続ける', { heal: .25, regen: [.07, 9] }]),
  B('b10', '封印官ネヴァ', 'light', 'angel', 55, ['seal'], 1, ['封蝋の裁き', 'sp', 13, '敵の動きと守りを封じる', { pow: 7, st: ['stun', 1, 2.4], st2: ['break', 1, 10] }]),
  B('b11', '核喰い蟲', 'poison', 'worm', 285, ['hunger', 'triple'], .9, ['核吸い', 'sup', 15, '敵の力を吸い、魔核に注ぐ', { pow: 4, gauge: 35 }]),
  B('b12', '剥奪の騎士', 'dark', 'knight', 0, ['strip', 'rage'], 1, ['強奪剣', 'atk', 10, '弱った敵ほど深く斬る', { pow: 11, exec: .9 }]),
  B('b13', '血宴の公爵', 'dark', 'succubus', 345, ['vamp', 'hasty'], 1, ['血宴', 'atk', 13, '命を啜る宴', { pow: 3.2, hits: 5, drain: .55 }]),
  B('b14', '三叉の蛇王', 'water', 'hydra', 180, ['triple', 'regen'], 1, ['三叉の毒潮', 'atk', 11, '毒の潮が三度打ち寄せる', { pow: 5, hits: 3, el2: 'poison', st: ['poison', 1, 12] }]),
  B('b15', '大呪詛師ウル', 'dark', 'lantern', 130, ['curse', 'miasma'], 1, ['呪詛返し', 'sp', 14, '呪いをそのまま敵へ返す', { pow: 12, st: ['weak', 1, 14], st2: ['poison', 1, 14] }]),
  B('b16', '城壁巨像', 'earth', 'golem', 30, ['wall', 'hasty'], .8, ['城砕き', 'atk', 14, '守りを崩してから砕く一撃', { pow: 16, st: ['break', 1, 12], shieldPow: .6 }]),
  B('b17', '雷鳴の闘士', 'thunder', 'bull', 52, ['opening', 'hasty'], .65, ['後の先・雷', 'atk', 8, '盾を構えながらの雷撃', { pow: 10, shield: .3, shieldPow: .5 }]),
  B('b18', '虚空鯨ヌル', 'space', 'whale', 260, ['shift', 'hard'], .8, ['虚空の大渦', 'atk', 17, '空ごと飲み込む大渦', { pow: 2.2, hits: 10, st: ['weak', 1, 10] }]),
  B('b19', '灼熱将軍バル', 'fire', 'demon', 12, ['rage', 'thorn'], 1, ['燎原の号令', 'sup', 20, '全身を炎の闘気で包む', { atkUp: [1.1, 12], shield: .25 }]),
  B('b20', '白夜の梟', 'light', 'owl', 200, ['clone', 'seal'], .8, ['白夜の眼差し', 'sp', 12, '見抜いた隙を逃さない。無傷の敵に強い', { pow: 9, open: 1, st: ['stun', 1, 2] }]),
  B('b21', '墓守の双剣', 'none', 'skeleton', 220, ['mirror', 'frenzy'], 1, ['墓標連斬', 'atk', 10, '瀕死の敵にとどめを刻む', { pow: 3, hits: 6, exec: .7 }]),
  B('b22', '星砂の番人', 'space', 'hourglass', 300, ['shell', 'clock'], .7, ['星砂落とし', 'atk', 15, '星の重みを一点に落とす', { pow: 19, open: .5, cut: 2 }]),
  B('b23', '腐海の聖女', 'poison', 'ghost', 85, ['miasma', 'vamp', 'strip'], .9, ['腐海の祝福', 'heal', 17, '自らの血を毒に変え、命を満たす', { heal: .55, cost: .1, atkUp: [.5, 10] }]),
  B('b24', '終の指名手配者', 'time', 'god', 40, ['shift', 'hasty', 'rage'], 1.1, ['終刻', 'atk', 20, '時の終わりを叩きつける', { pow: 30, el2: 'space', exec: .5, cost: .12 }]),
];
const hsl = (h, s, l) => { const f = (n) => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
const SIZE = 1.3;
BOUNTY.forEach((b, i) => {
  b.i = i; b.need = 26 + Math.round(i * 38 / 23); const [n, type, cd, d, o] = b.sk; b.skill = 'bk_' + b.id;
  addSkill(b.skill, n, b.el, 4 + Math.floor(i / 6), type, cd, o, `【賞金首】${d}`, `賞金首「${b.n}」を討伐`);
  b.def = { id: 'bounty_' + b.id, n: b.n, el: b.el, skill: b.skill, trait: null, art: [b.shape, hsl(b.hue, .55, .24), hsl(b.hue + 30, .95, .7), SIZE, 'cape', 'shard', i % 2 ? 'chain' : 'crown'], hp: 1, atk: 1, spd: 2.3,
    hint: b.abil.map((a) => `【${ABIL[a][0]}】${ABIL[a][1]}`).join('　') };
});
const TUNE = { hp: 1.25, atk: 1.1 };

/* ---------- 遺装：2部位ずつ16組。同じ組で組効果、同じ型で共鳴 ---------- */
const KIND = { atk: ['攻', { atk: .08 }, '攻撃+8%'], def: ['守', { hp: .08, def: .08 }, 'HP・防御+8%'], art: ['技', { cdr: .06, gain: .1 }, '再使用-6%・ゲージ+10%'] };
const FXN = { atk: '攻撃', hp: '最大HP', def: '防御', crit: '会心率', cdr: '再使用短縮', elem: '属性威力', drain: '通常攻撃の吸収', gain: 'ゲージ', burst: '解放中の威力', parry: '反撃威力', win: '見切り受付(秒)', gold: '魔晶', mats: '素材', exp: '経験値', luck: '喰らう幸運',
  swing: '通常攻撃', skill: 'スキル威力', boss: '番人・ボスへの威力', low: '瀕死時の威力', full: '体力満タン付近の威力', rushdmg: '追撃中の威力', critdmg: '会心威力', status: '状態異常の時間', ward: '敵出現時の盾', care: '盾と回復', counter: '見切り成功時の回復', second: '倒れず耐える(敵ごとに1回)HP' };
const fxText = (fx, m = 1) => Object.entries(fx).map(([k, v]) => k === 'win' ? `${FXN[k]}+${(v * m).toFixed(2)}` : k === 'drain' ? `${FXN[k]}+${(v * m * 100).toFixed(1)}%` : `${FXN[k]}+${Math.round(v * m * 100)}%`).join('・');
const SETS = [], PARTS = [], PART = {};
function set(n, kinds, names, fxa, fxb, bonus, src) {
  const k = SETS.length, o = { k, n, bonus, parts: [] };
  [[names[0], fxa, kinds[0]], [names[1], fxb, kinds[1]]].forEach(([pn, fx, kind], j) => { const p = { id: `rg${k}_${j}`, set: k, n: pn, fx, kind, src: src[j] }; PARTS.push(p); PART[p.id] = p; o.parts.push(p); });
  SETS.push(o);
}
const A = (i) => ({ area: i }), H = (i) => ({ bounty: i });
set('旅人の遺し物', ['def', 'art'], ['古びた外套', '方位の針'], { hp: .12 }, { exp: .12 }, { exp: .2, gold: .2 }, [A(11), A(19)]);
set('猟師の流儀', ['atk', 'atk'], ['獣牙の弓掛', '追い風の靴'], { swing: .3 }, { crit: .06 }, { swing: .5, critdmg: .3 }, [A(27), A(35)]);
set('賢者の書庫', ['art', 'art'], ['無銘の栞', '星読みの片眼鏡'], { skill: .1 }, { elem: .12 }, { cdr: .12, skill: .12 }, [A(39), A(43)]);
set('王の守り', ['def', 'def'], ['欠けた王冠', '近衛の大盾'], { hp: .15 }, { def: .2 }, { ward: .25, care: .25 }, [A(47), A(55)]);
set('鏡の舞踏会', ['def', 'atk'], ['鏡の仮面', '舞踏の靴'], { win: .15 }, { atk: .1 }, { parry: 1, counter: .25 }, [H(0), H(1)]);
set('影と刻', ['atk', 'art'], ['影縫いの短剣', '盗まれた砂時計'], { skill: .1 }, { cdr: .08 }, { rushdmg: .5, win: .15 }, [H(2), H(3)]);
set('荊と金剛', ['def', 'def'], ['荊の首飾り', '金剛の籠手'], { drain: .012 }, { def: .2 }, { care: .3, hp: .12 }, [H(4), H(5)]);
set('疾風の年輪', ['def', 'atk'], ['年輪の腕輪', '韋駄天の羽'], { care: .15 }, { swing: .3 }, { swing: .6, drain: .015 }, [H(6), H(7)]);
set('裁きの天秤', ['art', 'art'], ['古樹の分銅', '封蝋の指輪'], { status: .25 }, { skill: .12 }, { status: .4, boss: .15 }, [H(8), H(9)]);
set('飢えた核', ['art', 'atk'], ['蟲核の耳飾り', '剥奪者の紋章'], { gain: .2 }, { boss: .12 }, { gain: .3, burst: .35 }, [H(10), H(11)]);
set('血の晩餐', ['atk', 'def'], ['公爵の杯', '蛇王の鱗帯'], { crit: .06 }, { hp: .15 }, { drain: .025, low: .3 }, [H(12), H(13)]);
set('呪われた城', ['art', 'def'], ['呪詛の灯', '巨像の礎石'], { status: .25 }, { def: .22 }, { ward: .3, boss: .15 }, [H(14), H(15)]);
set('雷鯨の唄', ['atk', 'art'], ['雷闘士の帯', '虚空の鯨骨'], { critdmg: .25 }, { elem: .15 }, { full: .3, elem: .15 }, [H(16), H(17)]);
set('白夜の将', ['atk', 'art'], ['灼熱の軍配', '梟の眼晶'], { atk: .12 }, { crit: .07 }, { critdmg: .5, rushdmg: .3 }, [H(18), H(19)]);
set('墓と星', ['atk', 'def'], ['墓守の柄', '星砂の護符'], { low: .2 }, { hp: .18 }, { second: .35, low: .3 }, [H(20), H(21)]);
set('終焉の証', ['def', 'atk'], ['聖女の涙', '終の手配書'], { care: .25 }, { boss: .2 }, { atk: .15, skill: .2, second: .25 }, [H(22), H(23)]);
const MAXLV = 5, STEP = .15;
const partMul = (s, id) => 1 + STEP * (s.regalia[id] || 0);
const worn = (s) => (C.has(s, 'regalia') ? s.gearx.map((id) => PART[id]).filter(Boolean) : []);
function bonuses(s) {
  const w = worn(s), out = []; if (w.length < 2) return out;
  if (w[0].set === w[1].set) out.push({ n: `組効果「${SETS[w[0].set].n}」`, fx: SETS[w[0].set].bonus });
  if (w[0].kind === w[1].kind) out.push({ n: `${KIND[w[0].kind][0]}の共鳴`, fx: KIND[w[0].kind][1] });
  return out;
}
function gfx(s, k) {
  if (!s.gearx || (!s.gearx[0] && !s.gearx[1])) return 0;
  let v = 0; for (const p of worn(s)) if (p.fx[k]) v += p.fx[k] * partMul(s, p.id);
  for (const b of bonuses(s)) if (b.fx[k]) v += b.fx[k];
  return v;
}
const shardCost = (s, id) => ((s.regalia[id] || 0) + 1) * 2;
function forge(s, id) { if (!C.has(s, 'regalia') || !(id in s.regalia) || s.regalia[id] >= MAXLV || s.shards < shardCost(s, id)) return false; s.shards -= shardCost(s, id); s.regalia[id]++; return true; }
function equip(s, id) {
  if (!C.has(s, 'regalia') || !(id in s.regalia)) return false;
  const i = s.gearx.indexOf(id); if (i >= 0) { s.gearx[i] = null; return true; }
  const f = s.gearx.indexOf(null); if (f < 0) return false; s.gearx[f] = id; return true;
}
function obtain(s, id, ev) {
  if (id in s.regalia) return false; s.regalia[id] = 0; const f = s.gearx.indexOf(null); if (f >= 0) s.gearx[f] = id;
  ev && ev({ t: 'regalia', id }); return true;
}
const partOf = (src, v) => PARTS.find((p) => p.src[src] === v);
function grantParts(s, ev) {
  if (!C.has(s, 'regalia')) return;
  for (const p of PARTS) if ((p.src.area !== undefined && s.beaten[p.src.area]) || (p.src.bounty !== undefined && s.bounty[BOUNTY[p.src.bounty].id])) obtain(s, p.id, ev);
}

/* ---------- 核具の追加 ---------- */
const R = (id, n, area, fx, d) => { const r = { id, n, area, fx, d }; C.RELICS.push(r); C.RELIC[id] = r; };
R('rx01', '追撃の爪', 13, { rushdmg: .35 }, '追撃中の威力+35%');
R('rx02', '初撃の針', 17, { full: .18 }, '体力が8割以上のとき威力+18%');
R('rx03', '背水の紐', 21, { low: .35 }, '体力が4割以下のとき威力+35%');
R('rx04', '衛士の鈴', 25, { ward: .2 }, '敵が現れるたび最大HPの20%の盾');
R('rx05', '刃研ぎ石', 29, { swing: .45 }, '通常攻撃+45%');
R('rx06', '術師の指輪', 33, { skill: .16 }, 'スキル威力+16%');
R('rx07', '狩人の眼帯', 37, { boss: .22 }, '番人・ボスへの威力+22%');
R('rx08', '慈母の石', 41, { care: .35 }, '盾と回復+35%');
R('rx09', '紅の砥石', 45, { critdmg: .45, crit: .05 }, '会心威力+45%・会心率+5%');
R('rx10', '疫の小瓶', 49, { status: .5, elem: .1 }, '状態異常の時間+50%・属性威力+10%');
R('rx11', '返しの鏡片', 53, { counter: .3, win: .15 }, '見切り成功でHP30%回復・受付+0.15秒');
R('rx12', '不撓の楔', 57, { second: .3 }, '敵ごとに1回、倒れる攻撃をHP30%で耐える');

/* ---------- 保存 ---------- */
const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.fx = (s, k) => gfx(s, k);
hooks.extra = () => ({ ...prevExtra(), bounty: {}, regalia: {}, gearx: [null, null], shards: 0 });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const int = (v, max) => (Number.isFinite(v) && v > 0 ? Math.floor(Math.min(v, max)) : 0);
  s.bounty = {}; for (const b of BOUNTY) { const n = int((raw.bounty || {})[b.id], 1e9); if (n) s.bounty[b.id] = n; }
  s.regalia = {}; for (const p of PARTS) if (raw.regalia && Number.isFinite(raw.regalia[p.id])) s.regalia[p.id] = int(raw.regalia[p.id], MAXLV);
  s.gearx = [0, 1].map((i) => { const id = (raw.gearx || [])[i]; return id in s.regalia ? id : null; }); if (s.gearx[0] && s.gearx[0] === s.gearx[1]) s.gearx[1] = null;
  s.shards = int(raw.shards, 1e9);
};

/* ---------- 賞金首との戦い ---------- */
const o = {};
for (const k of ['startTrial', 'retreat', 'setArea', 'challenge', 'spawn', 'win', 'lose', 'key', 'tick', 'hit', 'hurt', 'mult', 'critMult', 'status', 'use', 'counter']) o[k] = P[k];
const on = (g) => g.bountyAt !== null && g.bountyAt !== undefined;
const has = (g, a) => { const e = g.enemy; return !!(e && e.bounty && e.bounty.abil.includes(a)); };
P.canBounty = function (i) { const b = BOUNTY[i]; return !!b && C.has(this.s, 'bounty') && this.s.unlocked >= b.need; };
P.startBounty = function (i) { if (!this.canBounty(i)) return false; this.trial = null; this.bountyAt = i; this.bossMode = true; this.enemy = null; this.wait = .8; this.reset(); this.cds = {}; this.resetRush(); return true; };
for (const k of ['startTrial', 'retreat', 'setArea', 'challenge']) P[k] = function (...a) { const r = o[k].apply(this, a); if (r !== false) this.bountyAt = null; return r; };
P.spawn = function () {
  this.stood = false;
  if (!on(this)) { o.spawn.call(this); }
  else {
    const b = BOUNTY[this.bountyAt], ref = Math.min(D.MAIN - 1, b.need), lv = D.AREAS[ref].lv + 4, st = C.enemyStats(b.def, lv, 'boss', ref);
    const hp = Math.round(st.hp * TUNE.hp * b.k), atk = Math.round(st.atk * TUNE.atk);
    this.enemy = { def: { ...b.def }, lv, ai: ref, elite: false, boss: true, bounty: b, tint: 0, name: b.n, max: hp, hp, atk, dfn: st.def, exp: st.exp, gold: st.gold,
      timer: 1.8, st: {}, charge: 0, chargeT: 2.8, chargeCd: b.abil.includes('hasty') ? 5 : 8, barrier: 0, barrierCd: 6, enraged: false, age: 0, life: 0,
      ab: { shift: 8, clone: 3, mirage: 0, shell: b.abil.includes('shell') ? 12 : 0, shellT: 15, seal: 7, strip: 10 } };
    this.emit({ t: 'spawn' });
  }
  const w = C.rfx(this.s, 'ward');
  if (w) { const h = this.hero, v = Math.round(C.heroStats(this.s).hp * Math.min(1, w)); if (v > h.shield) { h.shield = v; h.reflect = 0; h.shieldT = 8; } }
};
const val = (g, k) => C.rfx(g.s, k);
P.mult = function (el) { return o.mult.call(this, el); };
P.critMult = function () { return o.critMult.call(this) + val(this, 'critdmg'); };
P.status = function (type, chance, dur) { return o.status.call(this, type, chance, dur * (1 + val(this, 'status'))); };
P.hit = function (raw, el, opt = {}) {
  const e = this.enemy; if (!e || e.hp <= 0) return 0;
  const max = C.heroStats(this.s).hp, ratio = this.hero.hp / max; let m = 1;
  if (opt.swing) m += val(this, 'swing'); else if (this.casting) m += val(this, 'skill');
  if (e.boss || e.elite) m += val(this, 'boss');
  if (ratio <= .4) m += val(this, 'low'); if (ratio >= .8) m += val(this, 'full');
  if (this.rush) m += val(this, 'rushdmg');
  raw *= m;
  if (!e.bounty) return o.hit.call(this, raw, el, opt);
  const a = e.ab;
  if (!this.rush && a.mirage > 0 && this.rng() < .6) { a.mirage--; this.emit({ t: 'mirage' }); return 0; }
  let cut = 1;
  if (!this.rush && a.shell > 0) { a.shell--; cut *= .08; if (!a.shell) this.emit({ t: 'shellbreak' }); }
  if (has(this, 'wall') && !e.st.break && !e.st.stun && !this.rush) cut *= .4;
  if (has(this, 'opening')) cut *= e.charge > 0 || e.st.stun || this.rush ? 1.7 : .35;
  let d;
  if (has(this, 'hard') && !this.rush) { /* 金剛：一撃で通る傷の上限 */
    const real = e.hp, lim = Math.ceil(e.max * .018), at = this.events.length; e.hp = 1e18; o.hit.call(this, raw * cut, el, opt);
    const v = this.events.slice(at).find((x) => x.t === 'dmg'); d = v ? Math.min(v.v, lim) : lim; if (v) v.v = d; e.hp = real - d; if (e.hp <= 0) this.win();
  } else d = o.hit.call(this, raw * cut, el, opt);
  if (has(this, 'mirror') && this.casting && !e.done && d > 0 && this.back < .12) { const r = Math.min(.12 - this.back, d / e.max * .8); this.back += r; this.pending = (this.pending || 0) + max * r; }
  return d;
};
P.use = function (i) {
  if (!this.canUse(i)) return false;
  const s = this.s, k = C.SKILL[s.slots[i]], h = this.hero, care = val(this, 'care'), was = h.hp;
  this.casting = true; this.back = 0; this.pending = 0; const r = o.use.call(this, i); this.casting = false;
  if (!r) return r;
  const max = C.heroStats(s).hp;
  if (care && k.shield && h.shield > 0) h.shield = Math.round(h.shield * (1 + care));
  if (care && k.heal && h.hp > 0) h.hp = Math.min(max, h.hp + max * Math.min(.9, k.heal) * care);
  if (has(this, 'curse') && h.hp > was) h.hp = was + (h.hp - was) * .5;
  if (this.pending && this.enemy && !this.enemy.done) { const v = this.pending; this.pending = 0; this.hurt(v, false, true); }
  return r;
};
P.counter = function () { const r = o.counter.call(this), v = val(this, 'counter'); if (v && this.hero.hp > 0) { const max = C.heroStats(this.s).hp; this.hero.hp = Math.min(max, this.hero.hp + max * v); } return r; };
P.hurt = function (v, big, raw) {
  if (raw) { /* 反射や棘：盾で受けられる */ const h = this.hero; let d = Math.round(v); const ab = Math.min(h.shield, d); h.shield -= ab; d -= ab; h.hp -= d; this.emit({ t: 'hurt', v: d, absorbed: ab }); if (h.hp <= 0) this.lose(); return; }
  const e = this.enemy;
  if (e && e.bounty && has(this, 'rage') && e.hp < e.max * .3) v *= 1.6;
  const r = o.hurt.call(this, v, big);
  if (e && e.bounty && has(this, 'vamp') && this.enemy === e && !e.done) e.hp = Math.min(e.max, e.hp + e.max * (big ? .05 : .012));
  return r;
};
P.lose = function () {
  const h = this.hero, v = val(this, 'second'), e = this.enemy;
  if (v && !this.stood && e && !e.done) { this.stood = true; h.hp = C.heroStats(this.s).hp * Math.min(.6, v); this.emit({ t: 'undying' }); return; }
  const r = o.lose.call(this); if (!this.enemy) this.bountyAt = null; return r;
};
P.key = function (e) { return e.bounty ? 'h:' + e.bounty.id : o.key.call(this, e); };
P.win = function () {
  const e = this.enemy, s = this.s; if (!e || e.done) return;
  if (!e.bounty) { const r = o.win.call(this); grantParts(s, (x) => this.emit(x)); return r; }
  if (this.rush && !this.rush.final) { e.hp = 1; return; }
  const b = e.bounty, i = b.i, first = !s.bounty[b.id], say = (x) => this.emit(x);
  e.done = true; e.hp = 0;
  const exp = Math.max(1, Math.round(e.exp * C.expMod(s.lv, e.lv) * (first ? 1.5 : .5))), gold = Math.round(e.gold * (first ? 5 : 1.2)), mats = first ? 40 : 15, shards = 1 + (i >= 12 ? 1 : 0) + (first ? 1 : 0);
  s.bounty[b.id] = (s.bounty[b.id] || 0) + 1; s.gold += gold; s.mats[e.ai] += mats; s.shards += shards; s.bossWins++; s.totalKills++; delete s.analysis[this.key(e)];
  this.emit({ t: 'win', exp, gold, mats, area: e.ai, boss: true });
  this.bountyAt = null; this.bossMode = false; this.wait = 2.4; this.resetRush();
  this.emit({ t: 'bountywin', i, first, shards });
  C.learn(s, b.skill, say); grantParts(s, say); C.gainExp(s, exp, say); if (s.autoStat) C.spreadStats(s);
};
P.tick = function (dt) {
  const s = this.s;
  if ((this.partSeek = (this.partSeek || 0) + dt) > 2) { this.partSeek = 0; grantParts(s, (x) => this.emit(x)); }
  const r = o.tick.call(this, dt);
  const e = this.enemy; if (!e || !e.bounty || e.done || this.hero.hp <= 0) return r;
  const a = e.ab, h = this.hero, max = C.heroStats(s).hp;
  if (has(this, 'shift') && (a.shift -= dt) <= 0) { a.shift = 8; const els = ['fire', 'water', 'wind', 'earth', 'thunder', 'ice', 'light', 'dark', 'poison']; e.def.el = els[(els.indexOf(e.def.el) + 1 + Math.floor(this.rng() * 7)) % 9]; this.emit({ t: 'shift', el: e.def.el }); }
  if (this.rush) return r; /* 体勢を崩している間は能力も止まる */
  if (has(this, 'clone') && (a.clone -= dt) <= 0) { a.clone = 14; a.mirage = 5; this.emit({ t: 'clones' }); }
  if (has(this, 'shell') && (a.shellT -= dt) <= 0) { a.shellT = 15; a.shell = 12; this.emit({ t: 'barrier' }); }
  if (has(this, 'seal') && (a.seal -= dt) <= 0) { a.seal = 9; const ids = s.slots.filter((x, j) => x && j < C.slotCount(s)); if (ids.length) { const id = ids[Math.floor(this.rng() * ids.length)]; this.cds[id] = (this.cds[id] || 0) + 8; this.emit({ t: 'seal', id }); } }
  if (has(this, 'strip') && (a.strip -= dt) <= 0) { a.strip = 12; if (h.shield > 0 || h.buffs.atk) { h.shield = 0; delete h.buffs.atk; this.emit({ t: 'strip' }); } }
  if (has(this, 'hunger') && !(h.burstT > 0)) s.burst = Math.max(0, s.burst - 4 * dt);
  if (has(this, 'regen') && !e.st.burn && !e.st.poison) e.hp = Math.min(e.max, e.hp + e.max * .008 * dt);
  if (has(this, 'frenzy')) e.def.spd = Math.max(.9, 2.3 * Math.pow(.96, e.age / 4));
  if (has(this, 'triple') && e.timer > 0 && !e.st.stun && (a.tri = (a.tri || 0) + dt) > e.def.spd) { a.tri = 0; for (let k = 0; k < 2 && this.enemy === e && !e.done; k++) this.hurt(e.atk * .3); if (this.enemy !== e) return r; }
  if (has(this, 'miasma')) { h.hp -= max * .012 * dt; if (h.hp <= 0) { this.lose(); return r; } }
  if (has(this, 'thorn') && (a.thorn = (a.thorn || 0) + dt) > C.heroStats(s).spd) { a.thorn = 0; this.hurt(max * .018, false, true); if (this.enemy !== e) return r; }
  if (has(this, 'hasty') && e.charge <= 0 && e.chargeCd > 6) e.chargeCd = 6;
  if (has(this, 'clock') && e.age > 75) { this.emit({ t: 'timeup' }); this.bountyAt = null; this.bossMode = false; this.enemy = null; this.wait = 1.5; this.reset(); this.resetRush(); }
  return r;
};

Object.assign(C, { ABIL, BOUNTY, BTUNE: TUNE, KIND, SETS, PARTS, PART, fxText, partMul, wornParts: worn, setBonuses: bonuses, shardCost, forge, equipPart: equip, obtainPart: obtain, partOf, MAXLV });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
