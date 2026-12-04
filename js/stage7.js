/* 中盤の新要素③：第3進化（2つの道）と、覚醒・修練・秘伝融合・融合反応の追加。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage6.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;
const { SKILL, Game, hooks, addSkill } = C, P = Game.prototype;
const TOP = D.RANKS.length - 1;
C.UNLOCKS.push({ k: 'third', area: 40, n: '第3進化' });

/* ---------- 覚醒スキルの追加 ----------
   覚醒の回数（7〜10回目）と、選んだ道の組み合わせで増える */
const AW = [];
function aw(id, n, el, rank, type, cd, o, d, cond, need) { addSkill(id, n, el, rank, type, cd, o, `【覚醒】${d}`, cond); AW.push({ id, need, cond }); }
const times = (n) => (s) => s.awaken.n >= n, path = (o) => (s) => Object.entries(o).every(([k, v]) => s.awaken[k] >= v);
aw('aw7', '核界展開', 'space', 8, 'sup', 24, { atkUp: [1.3, 12], shield: .5, gauge: 20 }, '魔核の内側の世界を広げる', '第7覚醒で習得', times(7));
aw('aw8', '万象喰らい', 'dark', 9, 'atk', 17, { pow: 6, hits: 5, drain: .45 }, 'あらゆる力を喰らい尽くす', '第8覚醒で習得', times(8));
aw('aw9', '再誕の刻', 'time', 9, 'heal', 22, { heal: .7, cut: 8, regen: [.05, 10] }, '時ごと自分を生まれ直させる', '第9覚醒で習得', times(9));
aw('aw10', '無窮解放', 'light', 10, 'atk', 20, { pow: 40, open: .5, exec: .5, gauge: 30 }, '果てのない力を一息に放つ', '第10覚醒で習得', times(10));
aw('awx_p1', '猛る核', 'fire', 4, 'sup', 18, { atkUp: [.8, 10], gauge: 10 }, '攻めの意志が核を燃やす', '攻の覚醒を2回', path({ power: 2 }));
aw('awx_p2', '断界の拳', 'earth', 7, 'atk', 13, { pow: 17, st: ['break', 1, 12], exec: .4 }, '守りごと世界を殴り抜く', '攻の覚醒を4回', path({ power: 4 }));
aw('awx_p3', '覇滅流星', 'fire', 9, 'atk', 18, { pow: 5, hits: 9, st: ['burn', 1, 12] }, '流星のように降り注ぐ覇気', '攻の覚醒を6回', path({ power: 6 }));
aw('awx_g1', '不壊の皮膜', 'water', 4, 'def', 14, { shield: .7, regen: [.03, 8] }, '核が体を包んで守る', '護の覚醒を2回', path({ guard: 2 }));
aw('awx_g2', '金剛返し', 'earth', 7, 'def', 15, { shield: 1, reflect: .9 }, '受けた傷をそのまま返す', '護の覚醒を4回', path({ guard: 4 }));
aw('awx_g3', '永劫の守護', 'light', 9, 'heal', 21, { heal: .55, shield: .9, regen: [.04, 12] }, '決して折れない光', '護の覚醒を6回', path({ guard: 6 }));
aw('awx_h1', '貪りの舌', 'poison', 4, 'atk', 10, { pow: 6, drain: .5, gauge: 8 }, '味わい、力に変える', '喰の覚醒を2回', path({ hunger: 2 }));
aw('awx_h2', '魂の晩餐', 'dark', 7, 'atk', 14, { pow: 12, drain: .7, st: ['weak', 1, 12], gauge: 15 }, '魂まで喰らう', '喰の覚醒を4回', path({ hunger: 4 }));
aw('awx_h3', '星喰らい', 'space', 9, 'atk', 19, { pow: 28, drain: .4, gauge: 35 }, '星ひとつを丸呑みにする', '喰の覚醒を6回', path({ hunger: 6 }));
aw('awx_pg', '攻防一体', 'thunder', 6, 'def', 12, { shield: .6, pow: 7, shieldPow: .8 }, '盾がそのまま刃になる（攻と護）', '攻と護の覚醒を各2回', path({ power: 2, guard: 2 }));
aw('awx_ph', '血刃の狂宴', 'dark', 6, 'atk', 11, { pow: 4, hits: 4, drain: .35, cost: .06 }, '血を払い、血を啜る（攻と喰）', '攻と喰の覚醒を各2回', path({ power: 2, hunger: 2 }));
aw('awx_gh', '命脈の根', 'earth', 6, 'heal', 18, { heal: .4, regen: [.07, 10], gauge: 20 }, '大地から力を吸い上げる（護と喰）', '護と喰の覚醒を各2回', path({ guard: 2, hunger: 2 }));
aw('awx_all', '三道合一', 'none', 10, 'sup', 25, { atkUp: [1.4, 14], shield: .8, heal: .3, cut: 6 }, '三つの道がひとつになる', '三つの道の覚醒を各3回', path({ power: 3, guard: 3, hunger: 3 }));

/* ---------- 修練の技：戦いぶりに応じて習得する ---------- */
const MASTERY = [];
function ms(id, n, el, rank, type, cd, o, d, label, goal, val) { addSkill(id, n, el, rank, type, cd, o, `【修練】${d}`, `修練：${label}${goal}`); MASTERY.push({ id, label, goal, val }); }
const count = (o) => Object.keys(o || {}).length;
ms('ms01', '返し刃', 'wind', 3, 'atk', 6, { pow: 4.5, hits: 2, cut: 1 }, '見切りの呼吸で放つ二の太刀', '見切り回数', 30, (s) => s.parries);
ms('ms02', '無拍子', 'none', 7, 'atk', 9, { pow: 13, cut: 3, open: .4 }, '拍子を外した必殺', '見切り回数', 150, (s) => s.parries);
ms('ms03', '大喰らい', 'poison', 3, 'heal', 16, { heal: .35, gauge: 15 }, '喰らうほどに満ちる', '喰らった回数', 50, (s) => s.eats);
ms('ms04', '饗宴の王', 'dark', 7, 'sup', 21, { atkUp: [.9, 12], heal: .3, gauge: 25 }, '王の食卓', '喰らった回数', 300, (s) => s.eats);
ms('ms05', '核砕き', 'light', 4, 'atk', 10, { pow: 8, st: ['break', 1, 10], gauge: 8 }, '弱点を見抜いて砕く', 'コアを砕いた回数', 25, (s) => s.cores);
ms('ms06', '千裂追牙', 'wind', 6, 'atk', 12, { pow: 1.6, hits: 11 }, '追撃で磨いた連斬', '会心の締め回数', 20, (s) => s.finishes);
ms('ms07', '終の一閃', 'time', 8, 'atk', 16, { pow: 24, exec: 1 }, '締めの極意。瀕死の敵を断つ', '会心の締め回数', 80, (s) => s.finishes);
ms('ms08', '詠唱破棄', 'thunder', 5, 'sup', 17, { cut: 5, atkUp: [.4, 8] }, '言葉を捨てて術を回す', 'スキル発動回数', 1500, (s) => s.casts);
ms('ms09', '魔導の極', 'space', 9, 'sp', 15, { pow: 16, cut: 3, st: ['stun', 1, 2.4] }, '万を超える詠唱の果て', 'スキル発動回数', 12000, (s) => s.casts);
ms('ms10', '起死回生', 'light', 5, 'heal', 20, { heal: .8, shield: .3 }, '倒れた数だけ強く立つ', '敗北した回数', 10, (s) => s.deaths);
ms('ms11', '百獣の覇気', 'earth', 6, 'sup', 20, { atkUp: [1, 11], shield: .35 }, '狩り続けた者の威圧', '倒した魔物の数', 5000, (s) => s.totalKills);
ms('ms12', '万屍の軍勢', 'dark', 9, 'atk', 18, { pow: 3.4, hits: 10, st: ['weak', 1, 12] }, '倒した者たちが加勢する', '倒した魔物の数', 25000, (s) => s.totalKills);

function grantExtra(s, ev) {
  if (!s.awaken) return;
  for (const a of AW) if (a.need(s) && !s.skills[hooks.alias(s, a.id)]) C.learn(s, a.id, ev);
  if (C.has(s, 'third') || s.unlocked >= 12) for (const m of MASTERY) if (m.val(s) >= m.goal && !s.skills[hooks.alias(s, m.id)]) C.learn(s, m.id, ev);
}

/* ---------- 融合反応：属性の組み合わせで追加効果が生まれる ---------- */
const REACT = {};
const rx = (a, b, n, d, f) => (REACT[[a, b].sort().join('+')] = { n, d, f });
const add = (k, key, v) => (k[key] = +((k[key] || 0) + v).toFixed(2));
const st2 = (k, t) => { if (k.pow && !k.st2 && !(k.st && k.st[0] === t[0])) k.st2 = t; else add(k, 'gauge', 8); };
rx('fire', 'water', '蒸気', '敵の力を弱める', (k) => st2(k, ['weak', .8, 10]));
rx('fire', 'wind', '延焼', '燃え広がる炎', (k) => st2(k, ['burn', 1, 14]));
rx('fire', 'earth', '溶岩', '守りを溶かす', (k) => st2(k, ['break', 1, 12]));
rx('water', 'thunder', '感電', '体が痺れる', (k) => st2(k, ['stun', .5, 2]));
rx('water', 'ice', '凍結', '凍りつかせる', (k) => st2(k, ['stun', .45, 2.2]));
rx('earth', 'ice', '氷牙', '無傷の敵に強い', (k) => add(k, 'open', .5));
rx('wind', 'thunder', '嵐雷', '他の技の再使用が縮む', (k) => add(k, 'cut', 2));
rx('blood', 'poison', '瘴血', '毒の血がめぐる', (k) => st2(k, ['poison', 1, 14]));
rx('blood', 'dark', '黒血', '血を啜り返す', (k) => add(k, 'drain', .2));
rx('blood', 'fire', '沸血', '追い詰められるほど燃える', (k) => add(k, 'low', .6));
rx('light', 'dark', '混沌', '瀕死の敵に強い', (k) => add(k, 'exec', .6));
rx('fire', 'poison', '爆毒', '毒が燃え上がる', (k) => st2(k, ['poison', 1, 14]));
rx('dark', 'poison', '腐敗', '蝕んで弱らせる', (k) => st2(k, ['weak', 1, 12]));
rx('light', 'water', '聖水', '傷つけて癒やす', (k) => add(k, 'drain', .15));
rx('space', 'time', '時空', '時を巻き取る', (k) => add(k, 'cut', 3));
rx('light', 'thunder', '裁雷', '盾がある間は強い', (k) => { add(k, 'shieldPow', .5); add(k, 'shield', .2); });
rx('earth', 'wind', '砂塵', '魔核ゲージを巻き上げる', (k) => add(k, 'gauge', 15));
rx('dark', 'space', '奈落', '命を引きずり込む', (k) => add(k, 'drain', .25));
rx('ice', 'time', '永凍', '長く止める', (k) => st2(k, ['stun', .7, 3]));
hooks.fused = (k, p, q) => { const r = p !== q && REACT[[p, q].sort().join('+')]; if (!r) return; r.f(k); k.react = r.n; k.reactD = r.d; k.n = `${r.n}の${k.n.split('の').pop()}`; };

/* 2回目の進化は、属性ごとの特性が加わる */
const TRAIT = { blood: ['drain', .2, '吸血'], fire: ['exec', .3, 'とどめの威力'], water: ['gauge', 6, 'ゲージ蓄積'], wind: ['cut', 1, '再使用短縮'], earth: ['shieldPow', .35, '盾がある時の威力'], thunder: ['cut', 1, '再使用短縮'], ice: ['open', .35, '先制の威力'], light: ['gauge', 8, 'ゲージ蓄積'], dark: ['exec', .35, 'とどめの威力'], poison: ['drain', .1, '生命吸収'], space: ['open', .3, '先制の威力'], time: ['cut', 1.5, '再使用短縮'], none: ['gauge', 8, 'ゲージ蓄積'] };
hooks.evolved = (k, extra) => { const t = TRAIT[k.el]; if (!t || (!k.pow && t[0] !== 'gauge' && t[0] !== 'cut')) return; add(k, t[0], t[1]); extra.push(t[2]); };

/* ---------- 秘伝融合の追加 ---------- */
const H = (id, a, b, n, el, type, cd, o, d, hint, awk = 0) => C.SECRET.push({ id, a, b, n, el, type, cd, o, d, hint, awk });
H('h9', 'ln_ryu1', 'ln_ma1', '黒竜の顎', 'dark', 'atk', 11, { pow: 6, hits: 3, drain: .5, st: ['break', 1, 10] }, '竜と魔が噛み合う顎', '竜の爪と魔の刃');
H('h10', 'ln_ma1', 'ln_ten1', '黄昏の双翼', 'space', 'sup', 17, { atkUp: [1, 11], heal: .35, shield: .35 }, '光と闇の翼', '魔の刃と天の衣');
H('h11', 'ln_ryu1', 'ln_ten1', '聖竜の加護', 'light', 'def', 14, { shield: .9, regen: [.05, 9], reflect: .4 }, '聖なる竜の鱗', '竜の爪と天の衣');
H('h12', 'bk_b01', 'bk_b07', '万華の甲殻', 'ice', 'def', 13, { shield: 1.1, reflect: 1.4 }, '何重にも映し返す', '鏡と殻、二人の賞金首');
H('h13', 'bk_b03', 'bk_b06', '無尽千撃', 'earth', 'atk', 13, { pow: 1.2, hits: 20, st: ['break', 1, 10] }, '数えきれない打撃', '幻影の手数と千の鎚');
H('h14', 'bk_b04', 'bk_b08', '刹那駆け', 'time', 'sup', 16, { cut: 9, atkUp: [.6, 9] }, 'すべての技が追いついてくる', '時盗人と韋駄天');
H('h15', 'bk_b05', 'bk_b11', '寄生の荊', 'poison', 'atk', 12, { pow: 9, drain: .45, gauge: 30, st: ['poison', 1, 14] }, '根を張り、力を吸い続ける', '荊の抱擁と核吸い');
H('h16', 'bk_b12', 'bk_b21', '処刑人の双刃', 'dark', 'atk', 12, { pow: 7, hits: 3, exec: 1.4 }, '瀕死の者に容赦はない', '強奪の剣と墓標の連斬');
H('h17', 'ms01', 'ms05', '見切り砕き', 'wind', 'sp', 10, { pow: 10, st: ['stun', 1, 2.4], st2: ['break', 1, 10] }, '一瞬の隙を逃さず砕く', '返し刃と核砕き');
H('h18', 'ms03', 'ms11', '覇者の食欲', 'earth', 'sup', 19, { atkUp: [1.2, 12], heal: .4, gauge: 30 }, '喰らい、狩り、昂る', '喰らう修練と狩りの修練');
H('h19', 'awx_p1', 'awx_g1', '太極の核', 'none', 'def', 13, { shield: .8, atkUp: [.7, 10], regen: [.03, 10] }, '攻と護の目覚め', '二つの覚醒の力', 2);
H('h20', 'aw1', 'aw2', '二重覚醒・核雷', 'thunder', 'atk', 14, { pow: 4, hits: 6, gauge: 25 }, '二つの目覚めが共鳴する', '最初の二度の覚醒', 2);
H('h21', 'holyray', 'curse', '日蝕', 'dark', 'sp', 15, { pow: 12, st: ['weak', 1, 16], st2: ['stun', 1, 2.5] }, '光が喰われる刹那', '裁きの閃光と衰弱の呪い', 3);
H('h22', 'frost', 'ember', '零と焔', 'water', 'atk', 11, { pow: 11, open: .8, exec: .8 }, '初撃もとどめも逃さない', '最初の炎と墓の冷気');
H('h23', 'mend', 'bk_b09', '世界樹の祈り', 'light', 'heal', 18, { heal: .65, regen: [.09, 10], shield: .4 }, '尽きることのない恵み', '最初の祈りと古樹の年輪');
H('h24', 'bk_b24', 'aw10', '無窮終焉', 'space', 'atk', 24, { pow: 55, exec: .8, open: .8, gauge: 40 }, 'この世界で最も重い一撃', '最後の手配者と、最後の覚醒', 10);
/* 実在しないスキルを指す組み合わせは並べない */
for (let i = C.SECRET.length - 1; i >= 0; i--) if (!SKILL[C.SECRET[i].a] || !SKILL[C.SECRET[i].b]) C.SECRET.splice(i, 1);

/* ---------- 第3進化：条件を満たすと、2つの道のどちらかへ ---------- */
const COND = {
  bounty: ['賞金首の討伐数', (s) => Object.values(s.bounty || {}).reduce((a, b) => a + b, 0)], finish: ['会心の締め回数', (s) => s.finishes], parry: ['見切り回数', (s) => s.parries], eat: ['喰らった回数', (s) => s.eats],
  awaken: ['覚醒の回数', (s) => s.awaken.n], casts: ['スキル発動回数', (s) => s.casts], core: ['コアを砕いた回数', (s) => s.cores], secret: ['見つけた秘伝', (s) => count(s.secrets)],
};
const mul = (k, key, m, d = 0) => (k[key] = +((k[key] || d) * m).toFixed(2));
const BR = {
  atk: [
    { w: '滅星', d: '一撃が重くなり、瀕死の敵を大きく削る', c: ['bounty', 5], f: (k) => { mul(k, 'pow', 1.35, 6); add(k, 'exec', .8); k.cd = +(k.cd + 1).toFixed(1); } },
    { w: '嵐舞', d: '手数が増え、再使用が速くなる', c: ['finish', 25], f: (k) => { const h = k.hits || 1, n = h + 3; k.pow = +(((k.pow || 6) * h * 1.35) / n).toFixed(2); k.hits = n; k.cd = Math.max(3, +(k.cd - 1.2).toFixed(1)); } },
  ],
  def: [
    { w: '天城', d: '盾がさらに厚くなり、強く反射する', c: ['parry', 80], f: (k) => { mul(k, 'shield', 1.4, .6); add(k, 'reflect', .45); } },
    { w: '刃盾', d: '守りながら斬りつけ、攻撃力も上がる', c: ['bounty', 3], f: (k) => { mul(k, 'shield', 1.15, .5); add(k, 'pow', 9); add(k, 'shieldPow', .6); k.atkUp = k.atkUp || [.35, 8]; } },
  ],
  heal: [
    { w: '霊泉', d: '回復量が増え、長く湧き続ける', c: ['eat', 150], f: (k) => { mul(k, 'heal', 1.2, .35); k.regen = [Math.max(.06, ((k.regen || [0])[0]) + .03), 11]; } },
    { w: '血贄', d: '回復と引き換えの代償で、猛烈な闘志を得る', c: ['core', 50], f: (k) => { mul(k, 'heal', 1.1, .3); k.cost = .12; k.atkUp = [Math.max(1.1, ((k.atkUp || [0])[0]) * 1.4), 11]; add(k, 'gauge', 15); } },
  ],
  sup: [
    { w: '覇王', d: '強化がさらに強く、盾も得る', c: ['awaken', 5], f: (k) => { k.atkUp = [+(((k.atkUp || [.6])[0]) * 1.4).toFixed(2), ((k.atkUp || [0, 10])[1]) + 2]; add(k, 'shield', .4); } },
    { w: '刻詠', d: '他の技の再使用を大きく縮め、魔核を満たす', c: ['casts', 2000], f: (k) => { add(k, 'cut', 5); add(k, 'gauge', 20); k.cd = Math.max(6, +(k.cd - 3).toFixed(1)); } },
  ],
  sp: [
    { w: '縛鎖', d: '敵を長く止め、守りを崩す', c: ['core', 40], f: (k) => { mul(k, 'pow', 1.2, 5); k.st = ['stun', 1, 3.2]; k.st2 = ['break', 1, 12]; } },
    { w: '蝕界', d: '燃焼と猛毒で蝕み、命を奪う', c: ['secret', 3], f: (k) => { mul(k, 'pow', 1.35, 6); k.st = ['burn', 1, 14]; k.st2 = ['poison', 1, 14]; add(k, 'drain', .35); } },
  ],
};
/* 覚醒スキルの第3進化は専用の名前 */
const AWNAME = { aw1: ['原初の覚醒・烈', '原初の覚醒・閃'], aw2: ['魂の咆哮・天', '魂の咆哮・獄'], aw3: ['超克の理・盾', '超克の理・刃'], aw4: ['神域の扉・開', '神域の扉・閉'], aw5: ['終末の鍵・白', '終末の鍵・黒'], aw6: ['無限の果て・昼', '無限の果て・夜'], aw7: ['核界展開・王土', '核界展開・刹那'], aw8: ['万象喰らい・滅', '万象喰らい・渦'], aw9: ['再誕の刻・泉', '再誕の刻・贄'], aw10: ['無窮解放・一', '無窮解放・全'] };
const isAw = (id) => /^aw/.test(id) && !id.includes('*') && !id.includes('+');
const BRI = { a: 0, b: 1 };
/* 第3進化に進める技：2回進化したもの、覚醒の技、これ以上は通常の進化ができない天外級 */
const canBranch = (id, k) => isAw(id) || k.stage === 2 || k.rank >= TOP;
function ensureThird(id) {
  if (typeof id !== 'string') return null; if (SKILL[id]) return SKILL[id];
  const m = /^(.+)\*([ab])$/.exec(id); if (!m) return null;
  if (m[1].includes('*')) return null;
  const b = C.ensure(m[1]); if (!b || !canBranch(b.id, b)) return null;
  const i = BRI[m[2]], br = BR[b.type][i], base = b.base || b.id, k = { ...b, id, base, stage: 3, branch: m[2], rank: Math.min(TOP, b.rank + 1) };
  br.f(k);
  k.n = AWNAME[b.id] ? AWNAME[b.id][i] : isAw(b.id) ? `${b.n}・${br.w}` : `${br.w}${b.fused ? '・' + b.n.replace(/^極・/, '') : '「' + b.n.replace(/^極・/, '') + '」'}`;
  k.d = `【第3進化・${br.w}】${(SKILL[base] || b).d.replace(/^【[^】]*】/, '').split('。')[0]}。${br.d}`;
  return (SKILL[id] = k);
}
const rootOf = (id) => (id.includes('*') ? id.slice(0, id.indexOf('*')) : id);
function thirdInfo(s, id) {
  const k = SKILL[id]; if (!k || !s.skills[id] || !C.has(s, 'third')) return null;
  const root = rootOf(id), r = SKILL[root]; if (!r || !canBranch(root, r)) return null;
  const me = s.skills[id], need = { lv: 24 + r.rank, pro: 3, gold: Math.floor(220 * Math.pow(r.rank + 1, 2.6) * 7), mat: Math.max(38, Math.min(s.unlocked, 38 + r.rank * 2, D.MAIN - 1)), n: 90 + r.rank * 10 };
  const now = id.includes('*') ? id.slice(-1) : '';
  if (now) { need.gold = Math.floor(need.gold * .3); need.n = 30; }
  const base = me.lv >= need.lv && C.proLevel(me.pro) >= need.pro && s.gold >= need.gold && s.mats[need.mat] >= need.n;
  const list = ['a', 'b'].filter((x) => x !== now).map((x) => {
    const br = BR[r.type][BRI[x]], [key, goal] = br.c, val = COND[key][1](s) || 0, out = ensureThird(root + '*' + x);
    return { x, out, br, label: COND[key][0], val, goal, ok: base && (!!now || val >= goal) && (!now || val >= goal) };
  });
  return { need, now, list };
}
function third(s, id, x, ev) {
  const q = thirdInfo(s, id), c = q && q.list.find((y) => y.x === x); if (!c || !c.ok) return null;
  const me = s.skills[id], root = rootOf(id), next = c.out.id;
  s.gold -= q.need.gold; s.mats[q.need.mat] -= q.need.n; delete s.skills[id]; delete s.evolved[next];
  s.skills[next] = { lv: q.now ? me.lv : Math.max(1, Math.ceil(me.lv * .9)), pro: me.pro }; s.evolved[root] = next; if (q.now) delete s.evolved[id];
  s.slots = s.slots.map((y) => (y === id ? next : y)); s.thirds++; ev && ev({ t: 'evolved', id: next, third: true });
  return next;
}

/* ---------- 保存と進行 ---------- */
const prevExtra = hooks.extra, prevClean = hooks.sanitize, prevPrepare = hooks.prepare;
hooks.prepare = (raw) => { prevPrepare(raw); Object.keys(raw.skills || {}).filter((id) => id.includes('*')).forEach(ensureThird); };
hooks.extra = () => ({ ...prevExtra(), thirds: 0 });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  s.thirds = Number.isFinite(raw.thirds) && raw.thirds > 0 ? Math.floor(Math.min(raw.thirds, 1e9)) : 0;
  Object.values(s.evolved || {}).forEach((id) => { if (typeof id === 'string' && id.includes('*')) ensureThird(id); });
};
const prevAlias = hooks.alias;
hooks.alias = (s, id) => { let i = 0; while (s.evolved && s.evolved[id] && i++ < 5) id = s.evolved[id]; ensureThird(id); return prevAlias(s, id); };
const o = { tick: P.tick };
P.tick = function (dt) {
  if ((this.extraSeek = (this.extraSeek || 0) + dt) > 3) { this.extraSeek = 0; grantExtra(this.s, (x) => this.emit(x)); }
  return o.tick.call(this, dt);
};

Object.assign(C, { AW, MASTERY, REACT, BR, COND, thirdInfo, third, ensureThird, grantExtra });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
