/* 追加の世界・魔物・スキル。ここで最終的なエリアの順番と難易度を決める */
(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
D.VERSION = '1.2.0';

const S = (id, n, el, rank, type, cd, o, d) => D.SKILLS.push({ id, n, el, rank, type, cd, d, ...o });
/* 序盤の贈り物 */
S('coreburst', '魔核の衝撃', 'none', 0, 'atk', 5, { pow: 3 }, '胸の魔核から衝撃波を放つ');
S('instinct', '核の本能', 'none', 0, 'sup', 15, { atkUp: [.35, 8] }, '一定時間、攻撃力が上がる');
/* 鉱山洞窟 */
S('gnaw', '食い破り', 'none', 0, 'atk', 5, { pow: 1.4, hits: 2, st: ['break', .5, 6] }, '2回かじり、防御を崩す');
S('lure', '偽りの宝光', 'light', 0, 'sp', 11, { pow: 1.4, st: ['stun', 1, 2] }, '光で目をくらませ、大技を中断する');
S('burrow', '岩潜り', 'earth', 0, 'def', 12, { shield: .3 }, '岩をまとって身を守る');
S('shard', '晶片射ち', 'earth', 1, 'atk', 6, { pow: 1.1, hits: 3 }, '水晶の欠片を3発撃つ');
/* 瘴気の湿原 */
S('slimeshell', '渦殻の守り', 'water', 1, 'def', 13, { shield: .34, reflect: .3 }, '殻で防ぎ、一部を跳ね返す');
S('stinger', '瘴気の触手', 'poison', 1, 'atk', 8, { pow: 1.8, st: ['poison', 1, 10] }, '毒の触手で打つ');
S('scythe', '双鎌斬り', 'wind', 1, 'atk', 6, { pow: 1.9, hits: 2 }, '左右の鎌で斬る');
S('sprout', '古樹の息吹', 'earth', 2, 'heal', 15, { heal: .3, regen: [.03, 8] }, '回復し、しばらく再生する');
/* 熱砂の遺跡 */
S('sandsting', '砂蠍の尾', 'poison', 2, 'atk', 9, { pow: 3.4, st: ['poison', 1, 9] }, '毒の尾で突き刺す');
S('wrap', '呪縛の包帯', 'dark', 2, 'sp', 13, { pow: 2, st: ['stun', 1, 2.8] }, '包帯で縛り上げる');
S('page', '禁書の雷文', 'thunder', 2, 'atk', 8, { pow: 1.2, hits: 4 }, '雷の文字を4連射');
S('bladedance', '呪剣乱舞', 'none', 2, 'atk', 9, { pow: 1.15, hits: 5 }, '宙を舞う剣が5回斬る');
S('pharaoh', '王墓の審判', 'light', 3, 'atk', 12, { pow: 8, st: ['weak', 1, 10] }, '【固有】裁きの光で打ち、力を奪う');
/* 機巧の廃都 */
S('piston', '蒸気鉄拳', 'fire', 3, 'atk', 9, { pow: 6.5, st: ['stun', .5, 1.5] }, '蒸気の力で殴り抜く');
S('barrier', '位相障壁', 'light', 3, 'def', 13, { shield: .55, reflect: .35 }, '光の障壁で防ぎ、跳ね返す');
S('overclock', '過駆動', 'thunder', 3, 'sup', 20, { atkUp: [.75, 10] }, '限界を超えて攻撃力を高める');
S('gearstorm', '機神の歯車嵐', 'thunder', 4, 'atk', 12, { pow: 1.4, hits: 8, st: ['break', 1, 9] }, '【固有】歯車の嵐で防御ごと削る');
/* 冥界 */
S('triplebite', '三頭の業咬', 'fire', 4, 'atk', 10, { pow: 3.6, hits: 3 }, '三つの顎で噛み砕く');
S('harvest', '魂刈り', 'dark', 4, 'atk', 11, { pow: 9, drain: .35 }, '魂を刈り取り、喰らう');
S('rebirth', '不死鳥の灰', 'fire', 4, 'heal', 20, { heal: .55, regen: [.04, 8] }, '灰の中から蘇るように回復する');
S('hades', '冥王の宣告', 'dark', 5, 'atk', 14, { pow: 13, st: ['weak', 1, 12] }, '【固有】死を宣告し、敵を衰弱させる');
/* 星海 */
S('nebulae', '星雲の抱擁', 'water', 4, 'def', 14, { shield: .7 }, '星の雲が身を包む');
S('meteor', '隕星群', 'fire', 5, 'atk', 12, { pow: 2.2, hits: 7, st: ['burn', 1, 8] }, '燃える星が7つ降る');
S('comet', '彗星穿ち', 'ice', 5, 'atk', 10, { pow: 11, st: ['stun', .5, 2] }, '凍る彗星で貫く');
S('whale', '星呑みの大顎', 'space', 5, 'atk', 15, { pow: 17, drain: .3 }, '【固有・特殊属性】星ごと呑み込む');
/* 巨神の庭 */
S('colossus', '巨神の城壁', 'earth', 5, 'def', 15, { shield: .85, reflect: .4 }, '山のような盾を築く');
S('goldedge', '神銅の裁断', 'light', 5, 'atk', 10, { pow: 12, st: ['break', 1, 9] }, '神の金属で断ち切る');
S('titanfall', '天崩し', 'earth', 6, 'atk', 16, { pow: 24, st: ['stun', 1, 3] }, '【固有】天そのものを叩き落とす');
/* 原初の虚空 */
S('nothing', '虚無の侵食', 'dark', 6, 'atk', 11, { pow: 6, hits: 3, st: ['weak', 1, 10] }, '存在を削り取る');
S('paradox', '逆理の刻', 'time', 6, 'heal', 18, { heal: .65, shield: .4 }, '傷つく前の時間を呼び戻す');
S('genesis', '原初創世', 'space', 7, 'atk', 20, { pow: 4, hits: 9, st: ['stun', 1, 3] }, '【固有・超越】新たな宇宙の誕生をぶつける');

const E = (id, n, el, skill, art, o) => ({ id, n, el, skill, art, hp: 1, atk: 1, spd: 2.2, ...o });
const NEW = {
  cave: { n: '捨てられた鉱山', sky: ['#120d0a', '#2b1d12'], fog: '#ffb86a', mat: '光る原石',
    story: '鉱夫たちは何かを掘り当て、そして逃げた。坑道の奥から、魔核と同じ脈動が聞こえる。',
    enemies: [E('rat', '坑道の大ネズミ', 'none', 'gnaw', ['rat', '#6b4a38', '#ffb08a', .8], { spd: 1.8, hp: .85 }),
      E('mimic', '宝箱もどき', 'earth', 'lure', ['mimic', '#8a5418', '#ffd24a', .88], { hp: 1.25 }),
      E('rockworm', '岩喰い虫', 'earth', 'burrow', ['worm', '#8a7560', '#e8d2b0', .88], { hp: 1.15 }),
      E('shardling', '水晶の浮遊体', 'light', 'shard', ['crystal', '#8a3ac0', '#f0b0ff', .82]),
      E('miner', '鉱石背負いの坑夫鬼', 'fire', 'ember', ['goblin', '#8c2f2a', '#ff9070', .85, 'helmet', 'pick'])],
    boss: E('centiworm', '岩殻の大長虫', 'earth', 'burrow', ['worm', '#4a3a66', '#c8a8ff', 1.3, 'crown', 'spikes'], { trait: 'armor', hint: '硬い岩殻を持つ。風・水が弱点。防御を崩す技も有効' }) },
  swamp: { n: '瘴気の湿原', sky: ['#0c140a', '#27331a'], fog: '#c4e84a', mat: '瘴気の雫',
    story: '湿原の底には、天から落ちた何かの骨が眠る。毒はその骨から滲み出ている。',
    enemies: [E('snail', '渦巻き沼蝸牛', 'water', 'tide', ['snail', '#2a7a78', '#9affea', .9], { hp: 1.35, spd: 2.8 }),
      E('jelly', '瘴気くらげ', 'poison', 'stinger', ['jelly', '#7aa016', '#e4ff6a', .85]),
      E('mantis', '大鎌蟷螂', 'wind', 'scythe', ['mantis', '#3c8a2a', '#c0ff80', .95], { atk: 1.2, hp: .9 }),
      E('mudslime', '苔泥スライム', 'earth', 'slimeguard', ['slime', '#5a4a20', '#b8d060', .9, 'leaf'], { hp: 1.3 }),
      E('treant', '朽ちた古樹', 'earth', 'sprout', ['treant', '#5a3a24', '#d0a870', 1.02], { hp: 1.5, spd: 2.9 })],
    boss: E('toadking', '瘴沼の蝦蟇王', 'poison', 'slimeshell', ['frog', '#5a2a80', '#ffe84a', 1.4, 'crown', 'spikes'], { trait: 'regen', hint: '傷がすぐ塞がる。燃焼か毒で再生を止める。火と光が弱点' }) },
  desert: { n: '熱砂の王墓', sky: ['#2a1c10', '#6a4a1c'], fog: '#ffd070', mat: '王墓の金片',
    story: '砂に埋もれた王は、神に永遠を願った。与えられたのは、死ねないという呪いだった。',
    enemies: [E('scorpion', '砂漠の大蠍', 'poison', 'sandsting', ['scorpion', '#a8641c', '#ffcc70', 1]),
      E('mummy', '包帯の亡者', 'dark', 'wrap', ['mummy', '#c0b088', '#fff0c0', .95], { hp: 1.3, spd: 2.6 }),
      E('sandworm', '砂海の牙虫', 'earth', 'quake', ['worm', '#c09040', '#fff0a0', 1.02, 'spikes'], { atk: 1.15 }),
      E('grimoire', '呪われた魔導書', 'thunder', 'page', ['book', '#7a1830', '#ffe04a', .85], { hp: .85, spd: 1.9 }),
      E('cursedblade', '彷徨う呪剣', 'none', 'bladedance', ['sword', '#5a6080', '#ff6a8a', .98], { atk: 1.2, spd: 1.8 })],
    boss: E('pharaohk', '不死王ネフェル', 'dark', 'pharaoh', ['mummy', '#b8942a', '#6affe0', 1.32, 'crown', 'staff', 'cape'], { trait: 'barrier', hint: '呪いの障壁を張る。光と雷で一気に砕く' }) },
  clock: { n: '機巧の廃都', sky: ['#0e141c', '#3a2c1c'], fog: '#ffc060', mat: '古代歯車',
    story: '神々の道具として作られた街。主を失った機械は、今も命令を待ち続けている。',
    enemies: [E('bot', '銅の歯車兵', 'thunder', 'piston', ['bot', '#a0602a', '#ffd090', .98], { hp: 1.2 }),
      E('drone', '監視する機眼', 'light', 'barrier', ['eye', '#3a4a60', '#6affff', .88, 'gear'], { hp: .9 }),
      E('ironhound', '鋼鉄の番犬', 'thunder', 'overclock', ['wolf', '#505a6c', '#ffe04a', 1, 'gear', 'spikes'], { spd: 1.8 }),
      E('dancer', '刃の舞踏機', 'wind', 'bladedance', ['mantis', '#8890a8', '#ff70b0', 1], { atk: 1.2 }),
      E('furnace', '蒸気の炉巨人', 'fire', 'piston', ['golem', '#6a2c1a', '#ffd050', 1.1, 'gear'], { hp: 1.55, spd: 2.9 })],
    boss: E('chronogear', '機神クロノギア', 'thunder', 'gearstorm', ['bot', '#b88a24', '#8affff', 1.35, 'crown', 'gear', 'cape'], { trait: 'multi', hint: '三連撃と自己修復を持つ。土が弱点。毒や燃焼で修復を止める' }) },
  hell: { n: '冥界の最下層', sky: ['#1a0308', '#3a0c20'], fog: '#ff3a5a', mat: '冥魂石',
    story: '神を喰らった核は、死の国への扉も開いた。そこには、神に捨てられた魂が積もっていた。',
    enemies: [E('cerberus', '冥府の三頭犬', 'fire', 'triplebite', ['cerberus', '#3a1414', '#ff6a2a', 1.08], { atk: 1.15 }),
      E('reaper', '魂刈りの死神', 'dark', 'harvest', ['reaper', '#1c1830', '#8affc0', 1.05], { spd: 2 }),
      E('phoenix', '業火の凶鳥', 'fire', 'rebirth', ['phoenix', '#c0360a', '#ffe060', 1.02], { spd: 1.8 }),
      E('oni', '獄卒の赤鬼', 'earth', 'bloodlust', ['orc', '#a01c18', '#ffd050', 1.15, 'club', 'horns'], { hp: 1.5 }),
      E('soulfire', '怨霊の蒼炎', 'ice', 'wisp', ['wisp', '#1450c0', '#70e0ff', .9, 'horns'], { hp: .9 })],
    boss: E('hadesk', '冥王オルクス', 'dark', 'hades', ['reaper', '#3c0830', '#ff4a8a', 1.38, 'crown', 'wings'], { trait: 'enrage', hint: '半分を切ると激昂する。光と雷が弱点。大技を止める手段を残す' }) },
  star: { n: '星海の渚', sky: ['#020418', '#14204a'], fog: '#7ab0ff', mat: '星屑',
    story: '空の上に海があった。星は、喰われるのを待つ卵のように漂っている。',
    enemies: [E('starjelly', '星くらげ', 'water', 'nebulae', ['jelly', '#2a40c0', '#ffa0ff', 1, 'sparkle']),
      E('meteorite', '隕鉄の結晶獣', 'fire', 'meteor', ['crystal', '#7a2a10', '#ff9a3a', 1.08, 'spikes'], { hp: 1.4 }),
      E('cometbird', '彗星の鳥', 'ice', 'comet', ['phoenix', '#1a80b0', '#c0ffff', 1], { spd: 1.8 }),
      E('voidworm', '星喰いの長虫', 'dark', 'drain', ['worm', '#201050', '#6affb0', 1.1, 'sparkle'], { hp: 1.3 }),
      E('ringeye', '環をまとう虚星', 'light', 'holyray', ['eye', '#8a6a14', '#fff0a0', 1, 'rings'])],
    boss: E('starwhale', '星喰らいの大鯨', 'water', 'whale', ['whale', '#17307a', '#8ae0ff', 1.4, 'crown', 'sparkle'], { trait: 'breath', hint: '星を吐く大技は致命的。必ず盾かひるみで対処。雷と毒が弱点' }) },
  titan: { n: '巨神の庭園', sky: ['#14181c', '#3a4430'], fog: '#e0e8a0', mat: '神銅',
    story: '神々より前に世界を治めた巨神たち。彼らは「次の核」を育てるために眠っていた。',
    enemies: [E('stonetitan', '苔むす石巨兵', 'earth', 'colossus', ['titan', '#6a705c', '#d0ff90', 1.12], { hp: 1.5, spd: 3 }),
      E('goldbot', '神銅の守護人形', 'light', 'goldedge', ['bot', '#c8a830', '#ffffff', 1.05, 'sword', 'wings']),
      E('titanhound', '岩牙の双角獣', 'earth', 'triplebite', ['cerberus', '#5a6068', '#6affe8', 1.15, 'spikes'], { atk: 1.2 }),
      E('goldscorp', '天蠍', 'thunder', 'thunderfall', ['scorpion', '#2a3a90', '#ffe860', 1.1, 'sparkle'], { atk: 1.15 }),
      E('worldtree', '世界樹の番人', 'wind', 'sprout', ['treant', '#1c5a48', '#90ffd0', 1.15, 'leaf', 'sparkle'], { hp: 1.5 })],
    boss: E('titanking', '巨神王アトラ', 'earth', 'titanfall', ['titan', '#8a6428', '#ffd860', 1.4, 'crown', 'cape', 'axe'], { trait: 'armor', hint: '極めて硬い。防御崩しが決め手。風と水が弱点' }) },
  void: { n: '原初の虚空', sky: ['#000000', '#1c0630'], fog: '#e070ff', mat: '虚無の結晶',
    story: 'すべての始まりに、もう一つの魔核があった。それはあなたを待っていた。喰らい合い、残った一つが次の宇宙になる。',
    enemies: [E('voidshade', '虚無の落とし子', 'dark', 'nothing', ['voidling', '#16062a', '#d070ff', 1.05]),
      E('endreaper', '終焉を告げる白影', 'light', 'paradox', ['reaper', '#b8b8d8', '#ffffff', 1.08, 'rings']),
      E('conceptblade', '概念の大剣', 'space', 'rift', ['sword', '#101020', '#6affff', 1.15, 'rings', 'sparkle'], { atk: 1.2 }),
      E('chaosbook', '混沌の年代記', 'time', 'stoptime', ['book', '#0c4a40', '#ff8af0', 1.02, 'rings'], { spd: 1.9 }),
      E('voidwhale', '虚空を泳ぐ骸鯨', 'ice', 'comet', ['whale', '#3a3a48', '#e0e0ff', 1.15, 'spikes'], { hp: 1.4 })],
    boss: E('origin', '原初の虚核アルケー', 'space', 'genesis', ['voidling', '#240038', '#8affff', 1.45, 'crown', 'rings', 'wings', 'sparkle'], { trait: 'god', hint: '最後の敵。時間属性が弱点。盾・ひるみ・回復を万全に' }) },
};

const old = Object.fromEntries(D.AREAS.map((a) => [a.id, a]));
D.OLD_ORDER = D.AREAS.map((a) => a.id);
const all = { ...old, ...Object.fromEntries(Object.entries(NEW).map(([id, a]) => [id, { id, ...a }])) };
/* [id, 章, 敵レベル, 各区で倒す数] */
const ORDER = [
  ['plain', 0, 1, [5, 6, 7]], ['cave', 0, 5, [19, 21, 26]], ['forest', 0, 10, [26, 27, 32]], ['swamp', 0, 15, [29, 34, 37]],
  ['grave', 1, 21, [34, 37, 43]], ['desert', 1, 27, [37, 42, 48]], ['volcano', 1, 34, [40, 46, 51]], ['peak', 1, 41, [42, 48, 54]],
  ['abyss', 2, 49, [43, 50, 56]], ['clock', 2, 57, [46, 51, 58]], ['castle', 2, 66, [48, 54, 61]], ['heaven', 2, 75, [50, 56, 62]],
  ['hell', 3, 85, [50, 58, 64]], ['star', 3, 95, [51, 58, 67]], ['titan', 3, 106, [54, 61, 69]], ['void', 3, 118, [56, 62, 70]],
];
D.CHAPTERS = ['第一章　地上の目覚め', '第二章　死と炎と氷', '第三章　魔と神への叛逆', '第四章　神を超えた先'];
D.AREAS = ORDER.map(([id, ch, lv, need]) => ({ ...all[id], ch, lv, need }));
const heaven = D.AREAS.find((a) => a.id === 'heaven');
heaven.story = '聖域の奥で、星を堕とした神が待つ。だがこの神さえ、世界の頂ではないらしい。';
/* 到達時のごほうび表示 */
D.UNLOCK = { plain: 'スキル枠+1', forest: '番人の素材2倍', grave: '熟練度の伸び1.5倍', volcano: '会心の威力上昇', abyss: '放置報酬の効率上昇', castle: '全能力+10%', heaven: '全能力+10%', star: '全能力+10%', void: '無限回廊' };
if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
