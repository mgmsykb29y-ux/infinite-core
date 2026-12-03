/* 通常敵の能力と階級、地域の主の専用能力と耐性、無限回廊の限定の主、称号、おまかせ操作。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage11.js') : root.CORE, D = node ? require('./data4.js') : root.DATA, T = node ? require('./story.js') : root.STORY;
const { SKILL, Game, hooks, addSkill } = C, P = Game.prototype;
const o = {}; for (const k of ['spawn', 'win', 'lose', 'tick', 'key', 'hit', 'hurt', 'mult', 'status', 'setArea', 'retreat', 'challenge', 'startTrial', 'startBounty', 'startNameless']) o[k] = P[k];
const TUNE = { hp: 1.07 };
const NORMAL_FROM = 9, SIG_FROM = 4, TWO_FROM = 16, ELITE2 = 24;

/* ---------- 通常の敵の能力 ---------- */
const MOB = {
  hard: ['硬殻', '防御が高い。防御崩しが有効'], swift: ['俊敏', '攻撃の間隔が短い'], might: ['剛力', '攻撃が重い'], giant: ['巨体', 'HPが多い'],
  regen: ['再生', '燃焼か毒を与えない限り傷がふさがる'], vamp: ['吸血', '攻撃を当てるとHPを奪う'], miasma: ['瘴気', '戦いが長引くほどHPが削られる'], evade: ['残像', '通常攻撃をときどきかわす'],
  thorn: ['棘皮', '一定時間ごとに棘が刺さる'], guard: ['先張りの膜', '障壁をまとって現れる'], rage: ['逆上', 'HPが半分を切ると攻撃が上がる'], ambush: ['不意打ち', '最初の一撃が速く重い'],
  eater: ['魔力喰い', '攻撃を当てると解放ゲージを奪う'], ward: ['属性の外皮', 'ある属性の傷を大きく減らす'],
};
const POOL = Object.keys(MOB);
const ELS = ['fire', 'water', 'wind', 'earth', 'thunder', 'ice', 'light', 'dark', 'poison'];
const hash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1274126177); return (h ^ (h >>> 16)) >>> 0; };
function rankOf(areaIndex, def) { const j = D.AREAS[areaIndex] ? D.AREAS[areaIndex].enemies.findIndex((x) => x.id === def.id) : -1; return j >= 4 ? 2 : j >= 2 ? 1 : 0; }
const RANKN = ['下位', '中位', '上位'];
function abilitiesOf(def, areaIndex, elite) {
  const h = hash(def.id), list = [POOL[h % POOL.length]], rank = rankOf(areaIndex, def);
  if ((rank === 2 || elite) && areaIndex >= ELITE2) list.push(POOL[(h % POOL.length + 1 + ((h >>> 8) % (POOL.length - 1))) % POOL.length]);
  return list;
}
const wardEl = (def) => { const l = ELS.filter((e) => e !== def.el); return l[(hash(def.id) >>> 4) % l.length]; };

/* ---------- 地域の主の専用能力と耐性 ---------- */
const SIG = {
  veil: '一定時間ごとに障壁を張り直す', mirage: '一定時間ごとに残像を作り、攻撃を数回かわす', seal: '一定時間ごとにスキルを一つ縛る', strip: '一定時間ごとに盾と強化をはがす',
  siphon: '解放ゲージを吸い続ける', revive: '追い詰められると一度だけ傷を癒やす（燃焼・毒で弱まる）', thorn: '棘が一定時間ごとに刺さる', miasma: '周囲の瘴気がHPを削る',
  quick: '大技の間隔が短い', echo: '大技のあと、もう一撃が追ってくる', vamp: '攻撃を当てるとHPを奪う', fury: 'HPが3割を切ると猛攻になる',
  shift: '属性が移り変わる', wall: '守りが堅い。防御崩しかひるみの間は通る', opening: '大技を溜めている間はもろく、それ以外は硬い', stand: '倒れる一撃を一度だけこらえる',
  chill: '一定時間ごとに全スキルの再使用が延びる', sap: '一定時間ごとにこちらの攻撃力を下げる',
};
/* [能力名, 能力, 耐える属性, 効きにくい状態] 　主の並びはエリア順 */
const BOSS = [
  ['', [], 'earth', ''], ['', [], 'poison', ''], ['', [], 'wind', ''], ['', [], 'water', ''],
  ['冥府の呼び声', ['sap'], 'ice', 'poison'], ['棺の封蝋', ['seal'], 'poison', 'poison'], ['熔けた逆鱗', ['thorn'], 'earth', 'burn'], ['凍てつく吐息', ['chill'], 'water', 'stun'],
  ['首の生え替わり', ['revive'], 'ice', 'poison'], ['防壁演算', ['veil'], 'earth', 'stun'], ['王の残響', ['echo'], 'fire', 'weak'], ['堕星の引力', ['siphon'], 'light', 'weak'],
  ['亡者の手招き', ['vamp'], 'poison', 'burn'], ['大渦の腹', ['strip'], 'thunder', 'burn'], ['山脈の構え', ['wall'], 'fire', 'break'], ['虚ろの脈', ['shift'], 'dark', 'stun'],
  ['二つの扉', ['mirage', 'quick'], 'fire', 'weak'], ['水鏡の写し身', ['mirage', 'echo'], 'water', 'stun'], ['朽ちぬ背骨', ['revive', 'miasma'], 'dark', 'poison'], ['七色の帳', ['veil', 'chill'], 'ice', 'stun'],
  ['逆さの聖句', ['seal', 'sap'], 'light', 'weak'], ['根の吸い上げ', ['vamp', 'thorn'], 'water', 'poison'], ['円卓の裁定', ['strip', 'quick'], 'wind', 'break'], ['脈動の熱', ['fury', 'miasma'], 'ice', 'burn'],
  ['醒めない夢', ['sap', 'mirage'], 'light', 'stun'], ['索引の呪縛', ['seal', 'chill'], 'thunder', 'weak'], ['海溝の重圧', ['wall', 'siphon'], 'fire', 'burn'], ['終幕なき喜劇', ['mirage', 'fury'], 'poison', 'weak'],
  ['巻き戻る秒針', ['revive', 'quick'], 'earth', 'stun'], ['月下の結界', ['veil', 'sap'], 'dark', 'weak'], ['炉の余熱', ['wall', 'thorn'], 'thunder', 'burn'], ['奔る思考', ['quick', 'siphon'], 'water', 'stun'],
  ['母の逆鱗', ['stand', 'fury'], 'earth', 'poison'], ['嵐の目', ['opening', 'echo'], 'thunder', 'break'], ['帝の炎衣', ['thorn', 'fury'], 'light', 'burn'], ['始まりの毒牙', ['miasma', 'echo'], 'wind', 'poison'],
  ['反証の盾', ['opening', 'strip'], 'ice', 'weak'], ['七情の波', ['shift', 'vamp'], 'light', 'stun'], ['無音の圧', ['seal', 'siphon'], 'wind', 'weak'], ['絡む運命糸', ['chill', 'echo'], 'fire', 'break'],
  ['作り直す掌', ['revive', 'veil'], 'water', 'burn'], ['塗りつぶし', ['shift', 'miasma'], 'earth', 'poison'], ['星の乳', ['vamp', 'revive'], 'thunder', 'weak'], ['定められた法', ['wall', 'seal'], 'dark', 'break'],
  ['百戦の構え', ['stand', 'quick'], 'poison', 'stun'], ['原初の大食', ['vamp', 'siphon'], 'light', 'burn'], ['門の閂', ['wall', 'strip'], 'ice', 'break'], ['蓋の重み', ['stand', 'sap'], 'fire', 'weak'],
  ['天門の号令', ['quick', 'veil'], 'wind', 'stun'], ['千の瞬き', ['mirage', 'seal'], 'water', 'weak'], ['打ち直す鎚', ['strip', 'wall'], 'earth', 'burn'], ['満ち引き', ['opening', 'vamp'], 'poison', 'stun'],
  ['墓標の沈黙', ['seal', 'revive'], 'ice', 'poison'], ['破られぬ誓い', ['stand', 'veil'], 'dark', 'weak'], ['抜け殻の舞', ['mirage', 'shift'], 'thunder', 'stun'], ['鎮魂の終止符', ['echo', 'sap'], 'light', 'burn'],
  ['在らざる壁', ['wall', 'shift'], 'fire', 'break'], ['尾を噛む輪', ['revive', 'stand'], 'wind', 'poison'], ['安らぎの檻', ['siphon', 'chill'], 'water', 'poison'], ['奪う面影', ['strip', 'fury'], 'earth', 'weak'],
  ['開闢の咆哮', ['chill', 'fury'], 'ice', 'stun'], ['白紙の頁', ['seal', 'opening'], 'thunder', 'break'], ['事象の地平', ['veil', 'siphon'], 'poison', 'weak'], ['根の理', ['stand', 'shift'], 'dark', 'stun'],
  ['黄金の外殻', ['wall', 'veil'], 'fire', 'burn'], ['底なしの食欲', ['vamp', 'fury'], 'water', 'poison'], ['残心', ['stand', 'echo'], 'light', 'stun'], ['等価の天秤', ['strip', 'revive'], 'earth', 'poison'],
  ['目覚めの余波', ['siphon', 'quick'], 'wind', 'weak'], ['試練の写し', ['mirage', 'stand'], 'ice', 'break'],
];
const STN = { burn: '燃焼', poison: '毒', stun: 'ひるみ', weak: '衰弱', break: '防御崩し' };
function bossInfo(i) {
  const b = BOSS[i]; if (!b) return null; const el = D.AREAS[i].boss.el, ward = b[2] === el ? ELS[(ELS.indexOf(b[2]) + 4) % ELS.length] : b[2];
  return { n: b[0], sig: i >= SIG_FROM ? b[1] : [], ward, sres: b[3] };
}

/* ---------- 無限回廊 ---------- */
addSkill('cr_rows', '千列の写し', 'space', 7, 'atk', 9, { pow: 2.2, hits: 6 }, '回廊に並ぶ無数の自分が、一斉に斬る', '回廊の主（10層）');
addSkill('cr_back', '逆行の祈祷', 'time', 8, 'heal', 20, { heal: .35, regen: [.05, 8], cut: 3 }, '傷を、負う前へ少しだけ戻す', '回廊の主（30層）');
addSkill('cr_glass', '割れ鏡の双牙', 'light', 9, 'atk', 12, { pow: 8, hits: 2, st: ['break', .8, 8] }, '本物と写しが同時に噛み砕く', '回廊の主（60層）');
addSkill('cr_self', '回廊踏破の一歩', 'space', 10, 'sp', 22, { pow: 20, cut: 4, shield: .4 }, '果てのない道を、一歩で踏み抜く', '回廊の主（100層）');
const CSKILL = { 0: 'cr_rows', 2: 'cr_back', 5: 'cr_glass', 9: 'cr_self' };
for (const id of Object.values(CSKILL)) SKILL[id].hidden = true;
const L = (i, n, el, art, sig, hint) => ({ id: 'lord' + i, i, n, el, art, sig, hint, skill: CSKILL[i] || null, hp: 1, atk: 1, spd: 2.2, trait: null });
const LORDS = [
  L(0, '反響する番兵', 'space', ['golem', '#3b3470', '#8ff0ff', 1.3, 'crystal', 'crown'], ['mirage', 'wall'], '写し身で避け、堅く守る。防御崩しが効く'),
  L(1, '逆さ時計の司祭', 'time', ['angel', '#6a5a20', '#fff2a0', 1.3, 'staff'], ['quick', 'sap'], '大技が早い。盾を切らさないこと'),
  L(2, '千足の写本虫', 'poison', ['worm', '#3f5a22', '#d8ff7a', 1.35, 'horns'], ['miasma', 'revive'], '長引くほど苦しい。毒か燃焼で回復を弱める'),
  L(3, '鏡割りの双騎士', 'light', ['knight', '#8f93b8', '#ffffff', 1.3, 'sword', 'cape'], ['echo', 'shift'], '大技は二度来る'),
  L(4, '沈んだ玉座の抜け殻', 'dark', ['demon', '#12202e', '#4ad0ff', 1.35, 'crown', 'wings'], ['veil', 'stand'], '一度倒れても立ち上がる'),
  L(5, '星屑を縫う蜘蛛', 'space', ['spider', '#101040', '#ffb0f0', 1.35, 'crystal'], ['seal', 'siphon'], '技と解放ゲージを奪いにくる'),
  L(6, '骨の指揮者', 'dark', ['mage', '#3a3428', '#f4ecd0', 1.3, 'skull', 'staff'], ['strip', 'fury'], '強化をはがし、終盤に荒れる'),
  L(7, '氷海を呑む影鯨', 'ice', ['kraken', '#0c3450', '#a8f0ff', 1.35, 'horns'], ['chill', 'vamp'], '再使用が延び、傷を奪われる'),
  L(8, '無音の鐘守', 'light', ['bell', '#6a4a14', '#ffe9a0', 1.35, 'crown'], ['opening', 'thorn'], '大技を溜めている時が好機'),
  L(9, '回廊そのもの', 'space', ['god', '#050510', '#d0a0ff', 1.4, 'crown', 'wings'], ['shift', 'veil', 'fury'], '回廊が、あなたを試す'),
];
const N = (id, n, el, art) => ({ id, n, el, art, hp: 1, atk: 1, spd: 2.2, skill: 'gnaw' });
const WALKERS = [
  N('cw0', '回廊の迷い子', 'space', ['ghost', '#4a3a80', '#d0c0ff', .9]), N('cw1', '段を数える石像', 'earth', ['gargoyle', '#4a4a58', '#ffd890', .95]),
  N('cw2', '足音だけの騎士', 'none', ['knight', '#20202c', '#60ffc8', .9]), N('cw3', '落書きの魔獣', 'poison', ['wolf', '#2c4a30', '#f0ff60', .95]),
  N('cw4', '扉を背負う亀', 'water', ['turtle', '#204058', '#ffb870', 1]),
];
const lordFloor = (i) => (i + 1) * 10;
const canLord = (s, i) => !!LORDS[i] && s.unlocked >= D.BASE && (!!s.lords[i] || Math.max(s.deep || 0, s.oldFloor || 0) >= lordFloor(i));
const lordCount = (s) => LORDS.filter((x) => s.lords[x.i]).length;
const CTRADES = [
  { id: 'items', n: '異界の荷', d: '経験の書と魔晶袋を2つずつ', cost: 3, can: () => true, get: (s) => { for (const k of ['exp', 'gold']) s.items[k] = Math.min(999, (s.items[k] || 0) + 2); } },
  { id: 'shards', n: '異界の遺片', d: '遺片+8', cost: 4, can: (s) => C.has(s, 'regalia'), get: (s) => { s.shards += 8; } },
  { id: 'mark', n: '異界の刻印', d: '刻印を1つ入手（または強化）', cost: 6, can: (s) => C.has(s, 'mark') && C.MARKS.some((m) => (s.marks.have[m.id] || 0) < C.MARKMAX), get: (s, ev) => C.giveMark(s, ev) },
  { id: 'pts', n: '異界の記憶', d: '能力ポイント+60', cost: 5, can: (s) => s.unlocked >= D.BASE, get: (s) => { s.pts += 60; if (s.autoStat) C.spreadStats(s); } },
];
function ctrade(s, id, ev) { const t = CTRADES.find((x) => x.id === id); if (!t || s.proof < t.cost || !t.can(s)) return false; s.proof -= t.cost; t.get(s, ev); return true; }

/* ---------- 称号：1つだけ装着 ---------- */
const sum = (o2) => Object.keys(o2 || {}).length;
const TI = (id, n, how, val, goal, fx, d) => ({ id, n, how, val, goal, fx, d });
const TITLES = [
  TI('t_kill', '駆け出しの喰らい手', '魔物を300体倒す', (s) => s.totalKills, 300, { exp: .04 }, '経験値+4%'),
  TI('t_kill2', '万の顎', '魔物を10000体倒す', (s) => s.totalKills, 10000, { exp: .08 }, '経験値+8%'),
  TI('t_a12', '地を越えし者', '12エリアを制覇', (s) => s.unlocked, 12, { hp: .06 }, '最大HP+6%'),
  TI('t_a32', '天を渡る者', '32エリアを制覇', (s) => s.unlocked, 32, { atk: .07 }, '攻撃力+7%'),
  TI('t_a48', '果てを見た者', '48エリアを制覇', (s) => s.unlocked, 48, { atk: .06, hp: .06 }, '攻撃力・HP+6%'),
  TI('t_a64', '根源を超えし者', '64エリアを制覇', (s) => s.unlocked, 64, { atk: .1, hp: .1 }, '攻撃力・HP+10%'),
  TI('t_boss', '主狩り', '番人と主を40体倒す', (s) => s.bossWins + s.eliteWins, 40, { boss: .08 }, '番人・主への威力+8%'),
  TI('t_eat', '美食の核', '100回喰らう', (s) => s.eats, 100, { luck: .12 }, '喰らうの運+12%'),
  TI('t_burst', '解き放つ者', '解放を100回使う', (s) => s.bursts, 100, { gain: .1 }, '解放ゲージの溜まり+10%'),
  TI('t_parry', '寸前の見切り手', '見切りを50回成功', (s) => s.parries, 50, { counter: .1 }, '見切り成功でHP10%回復'),
  TI('t_dead', '起き上がる者', '30回倒れる', (s) => s.deaths, 30, { hp: .08 }, '最大HP+8%'),
  TI('t_skill', '技の収集家', 'スキルを80種習得', (s) => sum(s.skills), 80, { skill: .05 }, 'スキル威力+5%'),
  TI('t_skill2', '万技の器', 'スキルを200種習得', (s) => sum(s.skills), 200, { skill: .09 }, 'スキル威力+9%'),
  TI('t_up', '研ぎ澄ます者', 'スキルを200回強化', (s) => s.upgrades, 200, { elem: .07 }, '属性威力+7%'),
  TI('t_evo', '姿を変える者', 'スキルを20回進化', (s) => s.evolutions, 20, { skill: .07 }, 'スキル威力+7%'),
  TI('t_bounty', '手配書を破る者', '賞金首を12体倒す', (s) => sum(s.bounty), 12, { gold: .12 }, '魔晶+12%'),
  TI('t_mut', '変異を追う者', '変異個体を10体倒す', (s) => s.mutants, 10, { mats: .12 }, '素材がときどき追加'),
  TI('t_home', '帰る人', '結末「帰り道」を見る', (s) => (s.tale.endings.home ? 1 : 0), 1, { hp: .1 }, '最大HP+10%'),
  TI('t_throne', '蓋をする人', '結末「蓋をする者」を見る', (s) => (s.tale.endings.throne ? 1 : 0), 1, { def: .14 }, '防御力+14%'),
  TI('t_inf', '次の世の親', '結末「無窮」を見る', (s) => (s.tale.endings.infinite ? 1 : 0), 1, { atk: .09 }, '攻撃力+9%'),
  TI('t_name', '名を取り戻した者', '？？？', (s) => s.tale.nameless, 1, { atk: .08, hp: .08, exp: .05 }, '攻撃力・HP+8%、経験値+5%'),
  TI('t_cor1', '回廊の客', '回廊の主を1体倒す', (s) => lordCount(s), 1, { boss: .06 }, '番人・主への威力+6%'),
  TI('t_cor5', '回廊の住人', '回廊の主を5体倒す', (s) => lordCount(s), 5, { boss: .1, gold: .08 }, '主への威力+10%・魔晶+8%'),
  TI('t_cor10', '回廊の主', '回廊の主を10体すべて倒す', (s) => lordCount(s), 10, { atk: .1, skill: .1 }, '攻撃力・スキル威力+10%'),
];
const TITLE = Object.fromEntries(TITLES.map((x) => [x.id, x]));
const earned = (s, id) => { const t = TITLE[id]; return !!t && (t.val(s) || 0) >= t.goal; };
function setTitle(s, id) { if (id && !earned(s, id)) return false; s.title = id || ''; return true; }

/* ---------- 保存 ---------- */
const prevExtra = hooks.extra, prevClean = hooks.sanitize, prevFx = hooks.fx;
hooks.fx = (s, k) => prevFx(s, k) + ((s.title && TITLE[s.title] && TITLE[s.title].fx[k]) || 0);
hooks.extra = () => ({ ...prevExtra(), title: '', lords: {}, proof: 0, corridor: {} });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const int = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(Math.min(v, 1e9)) : 0);
  s.lords = {}; s.corridor = {}; for (const x of LORDS) { const n = int((raw.lords || {})[x.i]); if (n) s.lords[x.i] = n; if (raw.corridor && raw.corridor[x.i]) s.corridor[x.i] = 1; }
  s.proof = int(raw.proof); s.title = TITLE[raw.title] ? raw.title : '';
  const r = raw.settings || {}; s.settings.autoBurst = r.autoBurst === true; s.settings.autoEat = r.autoEat === true;
};

/* ---------- 戦闘 ---------- */
const clearLord = (g) => { g.lordAt = null; };
for (const k of ['setArea', 'retreat', 'challenge', 'startTrial', 'startBounty', 'startNameless']) P[k] = function (...a) { const r = o[k].apply(this, a); if (r !== false) clearLord(this); return r; };
P.startLord = function (i) {
  if (!canLord(this.s, i)) return false;
  this.trial = null; this.bountyAt = null; this.nameless = false; this.bossMode = true; this.enemy = null; this.wait = .8; this.reset(); this.cds = {}; this.resetRush(); this.lordAt = i; return true;
};
function lordEnemy(g, i, natural) {
  const s = g.s, floor = natural ? s.endless + 1 : lordFloor(i), def = { ...LORDS[i] }, ref = D.BASE - 1;
  const lv = C.endlessLv({ ...s, endless: floor - 1 }) + 3, st = C.enemyStats(def, lv, 'boss', ref), k = Math.pow(1 + (floor - 1) / 40, 1.35);
  const hp = Math.round(st.hp * k * 1.3), atk = Math.round(st.atk * Math.pow(1 + (floor - 1) / 60, 1.15) * 1.05);
  g.enemy = { def, lv, ai: ref, elite: false, boss: true, lord: i, natural, floor, tint: 0, name: def.n, max: hp, hp, atk, dfn: st.def, exp: st.exp * 2, gold: st.gold * 3,
    timer: 1.8, st: {}, charge: 0, chargeT: 3, chargeCd: 8, barrier: 0, barrierCd: 6, enraged: false, age: 0, life: 0 };
}
function arm(e, sig) { e.sig = sig; e.sg = { veil: 5, mirage: 7, seal: 9, strip: 11, chill: 15, sap: 13, shift: 14, thorn: 0, dodge: 0 }; }
P.spawn = function () {
  const s = this.s, endless = C.isEndless(s);
  if (this.bossMode && !this.trial && !this.nameless && (this.bountyAt === null || this.bountyAt === undefined)) {
    const at = this.lordAt !== null && this.lordAt !== undefined ? this.lordAt : endless && (s.endless + 1) % 10 === 0 ? (((s.endless + 1) / 10 - 1) % LORDS.length) : null;
    if (at !== null) { lordEnemy(this, at, this.lordAt === null || this.lordAt === undefined); arm(this.enemy, LORDS[at].sig); this.emit({ t: 'spawn' }); this.emit({ t: 'lord', i: at }); return; }
  }
  o.spawn.call(this);
  const e = this.enemy; if (!e || e.nameless || e.bounty || this.trial) return;
  if (e.boss) {
    if (endless) return;
    const b = bossInfo(s.area); if (!b || D.AREAS[s.area].boss.id !== e.def.id) return;
    e.res = b.ward; e.sres = b.sres; e.sigName = b.n; if (b.sig.length) { e.max = e.hp = Math.round(e.max * TUNE.hp); e.atk = Math.round(e.atk * 1.03); arm(e, b.sig); if (b.sig.includes('quick')) e.chargeCd = 6; }
    return;
  }
  if (e.def === D.RARE) return;
  if (endless && !e.elite && this.rng() < .25) { const w = WALKERS[Math.floor(this.rng() * WALKERS.length)]; e.def = w; e.name = w.n; e.walker = true; e.exp = Math.round(e.exp * 1.3); e.gold = Math.round(e.gold * 1.3); }
  if (!endless && s.area < NORMAL_FROM) return;
  const home = endless ? D.AREAS.findIndex((a) => a.enemies.some((x) => x.id === e.def.id)) : s.area;
  const ab = abilitiesOf(e.def, Math.max(home, endless ? D.BASE - 1 : 0), e.elite);
  e.abil = ab; e.rank = endless ? 3 : rankOf(s.area, e.def); e.def = { ...e.def };
  e.max = e.hp = Math.round(e.max * TUNE.hp);
  e.exp = Math.round(e.exp * 1.08); e.gold = Math.round(e.gold * 1.08);
  for (const a of ab) {
    if (a === 'hard') e.dfn = Math.round(e.dfn * 1.6);
    if (a === 'swift') e.def.spd *= .78;
    if (a === 'might') e.atk = Math.round(e.atk * 1.24);
    if (a === 'giant') { e.max = e.hp = Math.round(e.max * 1.2); }
    if (a === 'guard') e.barrier = e.max * .14;
    if (a === 'ambush') { e.timer = .4; e.first = true; }
    if (a === 'ward') e.res = wardEl(e.def);
  }
};
const has = (e, a) => !!(e && e.abil && e.abil.includes(a)), sg = (e, a) => !!(e && e.sig && e.sig.includes(a));
P.mult = function (el) { const m = o.mult.call(this, el), e = this.enemy; return e && e.res && el === e.res ? m * .6 : m; };
P.status = function (type, chance, dur) { const e = this.enemy; if (e && e.sres === type) { chance *= .6; dur *= .5; } return o.status.call(this, type, chance, dur); };
P.hit = function (raw, el, opt = {}) {
  const e = this.enemy; if (!e || e.hp <= 0 || (!e.abil && !e.sig)) return o.hit.call(this, raw, el, opt);
  if (!this.rush) {
    if (has(e, 'evade') && opt.swing && this.rng() < .22) { this.emit({ t: 'mirage' }); return 0; }
    if (e.sg && e.sg.dodge > 0 && !opt.auto) { e.sg.dodge--; this.emit({ t: 'mirage' }); return 0; }
    if (sg(e, 'wall') && !e.st.break && !e.st.stun) raw *= .78;
    if (sg(e, 'opening')) raw *= e.charge > 0 || e.st.stun ? 1.45 : .86;
  }
  return o.hit.call(this, raw, el, opt);
};
P.hurt = function (v, big, raw) {
  const e = this.enemy;
  if (e && !raw) {
    if (e.first) { e.first = false; v *= 1.8; }
    if (has(e, 'rage') && e.hp < e.max * .5) v *= 1.3;
    if (sg(e, 'fury') && e.hp < e.max * .3) v *= 1.35;
  }
  const r = o.hurt.call(this, v, big, raw);
  if (e && !raw && this.enemy === e && !e.done) {
    if (has(e, 'vamp')) e.hp = Math.min(e.max, e.hp + e.max * .07);
    if (sg(e, 'vamp')) e.hp = Math.min(e.max, e.hp + e.max * (big ? .05 : .008));
    if (has(e, 'eater') && !(this.hero.burstT > 0)) this.s.burst = Math.max(0, this.s.burst - 7);
    if (big && sg(e, 'echo')) e.sg.echo = 1.2;
  }
  return r;
};
const DOT = (e) => e.st.burn || e.st.poison;
P.tick = function (dt) {
  const s = this.s;
  /* おまかせ操作：手動より少し遅く、喰らう効果は控えめ */
  if (s.settings.autoBurst && this.canBurst()) { if ((this.autoB = (this.autoB || 0) + dt) >= 6) { this.autoB = 0; this.unleash(); } } else this.autoB = 0;
  if (s.settings.autoEat && this.offer && this.offer.max - this.offer.t >= 3) this.eat(.6);
  const r = o.tick.call(this, dt);
  const e = this.enemy, h = this.hero; if (!e || e.done || h.hp <= 0 || (!e.abil && !e.sig)) return r;
  const max = C.heroStats(s).hp;
  if (has(e, 'regen') && !DOT(e)) e.hp = Math.min(e.max, e.hp + e.max * .015 * dt);
  if (has(e, 'miasma')) h.hp = Math.max(1, h.hp - max * .006 * dt);
  if (has(e, 'thorn') && (e.th = (e.th || 0) + dt) > 2.5) { e.th = 0; this.hurt(max * .012, false, true); if (this.enemy !== e) return r; }
  if (!e.sig || this.rush) return r;
  const g = e.sg, due = (k, every) => sg(e, k) && (g[k] -= dt) <= 0 && ((g[k] = every), true);
  if (due('veil', 20) && !e.barrier) { e.barrier = e.max * .12; this.emit({ t: 'barrier' }); }
  if (due('mirage', 16)) { g.dodge = 3; this.emit({ t: 'clones' }); }
  if (due('seal', 12)) { const ids = s.slots.filter((x, j) => x && j < C.slotCount(s)); if (ids.length) { const id = ids[Math.floor(this.rng() * ids.length)]; this.cds[id] = (this.cds[id] || 0) + 6; this.emit({ t: 'seal', id }); } }
  if (due('strip', 15) && (h.shield > 0 || h.buffs.atk)) { h.shield = 0; delete h.buffs.atk; this.emit({ t: 'strip' }); }
  if (due('chill', 17)) { for (const id of s.slots) if (id) this.cds[id] = (this.cds[id] || 0) + 2.5; this.emit({ t: 'sig', text: '再使用が延びた' }); }
  if (due('sap', 18)) { h.buffs.atk = { t: 7, v: -.22 }; this.emit({ t: 'sig', text: '攻撃力が下がった' }); }
  if (due('shift', 14)) { e.def = { ...e.def, el: ELS[(ELS.indexOf(e.def.el) + 1 + Math.floor(this.rng() * 7) + ELS.length) % ELS.length] }; this.emit({ t: 'sig', text: `属性が${D.ELEMENTS[e.def.el].n}に変わった` }); }
  if (sg(e, 'siphon') && !(h.burstT > 0)) s.burst = Math.max(0, s.burst - 2.5 * dt);
  if (sg(e, 'miasma')) { h.hp -= max * .007 * dt; if (h.hp <= 0) { this.lose(); return r; } }
  if (sg(e, 'thorn') && (g.thorn += dt) > 2.4) { g.thorn = 0; this.hurt(max * .016, false, true); if (this.enemy !== e) return r; }
  if (sg(e, 'revive') && !g.revived && e.hp < e.max * .35) { g.revived = true; e.hp += e.max * (DOT(e) ? .05 : .13); this.emit({ t: 'sig', text: '傷がふさがった' }); }
  if (sg(e, 'quick') && e.charge <= 0 && e.chargeCd > 7) e.chargeCd = 7;
  if (g.echo > 0 && (g.echo -= dt) <= 0) { this.emit({ t: 'sig', text: '追撃の残響！' }); this.hurt(e.atk * 1.1); }
  return r;
};
P.key = function (e) { return e.lord !== undefined ? 'lord' + e.lord : o.key.call(this, e); };
P.win = function () {
  const e = this.enemy, s = this.s; if (!e || e.done) return;
  if (sg(e, 'stand') && !e.sg.stood && !this.rush) { e.sg.stood = true; e.hp = e.max * .12; this.emit({ t: 'sig', text: 'こらえた！' }); return; }
  if (e.lord === undefined) return o.win.call(this);
  if (this.rush && !this.rush.final) { e.hp = 1; return; }
  const i = e.lord, first = !s.lords[i], say = (x) => this.emit(x), proof = first ? 6 : 1;
  e.done = true; e.hp = 0; s.lords[i] = (s.lords[i] || 0) + 1; s.proof += proof; s.gold += e.gold * (first ? 3 : 1); s.bossWins++; s.totalKills++; delete s.analysis[this.key(e)];
  const mats = first ? 5 : 1; s.mats = s.mats.map((m, j) => (j < D.BASE ? m + mats : m));
  const exp = Math.max(1, Math.round(e.exp * C.expMod(s.lv, e.lv)));
  this.emit({ t: 'win', exp, gold: e.gold, mats, area: e.ai, boss: true }); this.emit({ t: 'lordwin', i, first, proof });
  if (e.natural && C.isEndless(s)) { s.endless++; s.endlessKills = 0; this.emit({ t: 'floor', n: s.endless + 1 }); }
  this.lordAt = null; this.bossMode = false; this.wait = 2.4; this.resetRush();
  if (e.def.skill) C.learn(s, e.def.skill, say); C.gainExp(s, exp, say); if (s.autoStat) C.spreadStats(s);
};
P.lose = function () { const r = o.lose.call(this); if (!this.enemy) this.lordAt = null; return r; };

Object.assign(C, { MOB, RANKN, abilitiesOf, rankOf, SIG, STN, bossInfo, NORMAL_FROM, LORDS, WALKERS, lordFloor, canLord, lordCount, CTRADES, ctrade, TITLES, TITLE, earned, setTitle });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
