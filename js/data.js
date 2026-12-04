/* 静的データ。スキル・敵・エリアはここに足すだけで増やせます */
(function (root) {
const N = typeof module !== 'undefined' ? require('./names.js') : root.NAMES;
const D = {};
D.VERSION = '1.0.0';

D.ELEMENTS = {
  none: { n: '無', c: '#cfd3e6' }, fire: { n: '火', c: '#ff5a1f' }, water: { n: '水', c: '#3b8cff' },
  wind: { n: '風', c: '#7ee08a' }, earth: { n: '土', c: '#c79355' }, thunder: { n: '雷', c: '#ffe34d' },
  ice: { n: '氷', c: '#6fdcff' }, light: { n: '光', c: '#fff2b8' }, dark: { n: '闇', c: '#a44bff' },
  poison: { n: '毒', c: '#a6d63a' }, blood: { n: '血', c: '#ff2a55' }, space: { n: '空間', c: '#ff4fb0' }, time: { n: '時間', c: '#5fffd0' },
};
/* 敵の属性ごとの弱点。同じ属性の攻撃は半減。空間・時間はどの敵にも1.2倍 */
D.WEAK = { blood: ['light', 'fire'], none: [], fire: ['water', 'ice'], water: ['thunder', 'poison', 'blood'], wind: ['fire', 'ice', 'blood'], earth: ['wind', 'water'],
  thunder: ['earth'], ice: ['fire', 'earth'], light: ['dark', 'poison'], dark: ['light', 'thunder'], poison: ['fire', 'light'], space: ['time'], time: ['space'] };

D.RANKS = [
  { n: '一般級', c: '#b8bccb', m: 1 }, { n: '希少級', c: '#5fb0ff', m: 1.15 }, { n: '高級', c: '#5fe08a', m: 1.3 },
  { n: '英雄級', c: '#c07bff', m: 1.5 }, { n: '伝説級', c: '#ffb23d', m: 1.75 }, { n: '神話級', c: '#ff5d73', m: 2.05 },
  { n: '神級', c: '#ffe98a', m: 2.4 }, { n: '超越級', c: '#8ffcff', m: 3 },
];
D.TYPES = { atk: '攻撃', def: '防御', heal: '回復', sup: '補助', sp: '特殊' };

/* pow=攻撃力の倍率 hits=回数 st=状態異常[種類,確率,秒] */
const S = (id, n, el, rank, type, cd, o, d) => ({ id, n, el, rank, type, cd, d, ...o });
D.SKILLS = [
  S('ember', '火の礫', 'fire', 0, 'atk', 4, { pow: 2.4, st: ['burn', .5, 6] }, '火の塊を叩きつける。時々、燃焼させる'),
  S('mend', '応急の祈り', 'light', 0, 'heal', 12, { heal: .28 }, '傷をふさぎ、HPを回復する'),
  S('slimeguard', '粘体の守り', 'water', 0, 'def', 11, { shield: .22 }, '粘液の盾を張る。敵の大技を防ぐのに有効'),
  S('rush', '小鬼の乱打', 'none', 0, 'atk', 5, { pow: .85, hits: 3 }, '素早く3回斬りつける'),
  S('sonic', '超音波', 'wind', 0, 'sp', 9, { pow: 1.2, st: ['stun', 1, 1.6] }, '敵をひるませ、溜めている大技を中断する'),
  S('fang', '狼牙閃', 'none', 0, 'atk', 6, { pow: 3.3 }, '鋭い一撃'),
  S('spore', '毒胞子', 'poison', 0, 'atk', 7, { pow: 1.2, st: ['poison', 1, 9] }, '毒で継続ダメージ。再生も止める'),
  S('thorn', '茨の槍', 'earth', 1, 'atk', 6, { pow: 3.2, st: ['break', .6, 7] }, '地から茨を突き出し、防御を崩す'),
  S('web', '束縛の糸', 'dark', 1, 'sp', 12, { pow: 1, st: ['stun', 1, 2.6] }, '糸で縛り、行動と大技を止める'),
  S('warcry', '戦鬼の咆哮', 'none', 1, 'sup', 18, { atkUp: [.45, 9] }, '一定時間、攻撃力が上がる'),
  S('gale', '疾風刃', 'wind', 1, 'atk', 6, { pow: 1.05, hits: 4 }, '風の刃で4回切り裂く'),
  S('wisp', '鬼火', 'fire', 1, 'atk', 8, { pow: 1.8, st: ['burn', 1, 10] }, '消えない炎で焼き続ける'),
  S('bonewall', '骨の城壁', 'earth', 1, 'def', 14, { shield: .38 }, '分厚い盾を張る'),
  S('drain', '魂啜り', 'dark', 1, 'atk', 9, { pow: 2.8, drain: .45 }, '与えたダメージの一部を吸収する'),
  S('curse', '衰弱の呪い', 'dark', 1, 'sup', 14, { pow: 1, st: ['weak', 1, 9] }, '敵の攻撃力を下げる'),
  S('lance', '白光の槍', 'light', 1, 'atk', 7, { pow: 4 }, '光の槍で貫く'),
  S('flare', '紅蓮爆', 'fire', 2, 'atk', 9, { pow: 5.2, st: ['burn', .6, 6] }, '爆炎で包み込む'),
  S('quake', '地裂撃', 'earth', 2, 'atk', 10, { pow: 5, st: ['stun', .5, 1.5] }, '大地を砕き、時にひるませる'),
  S('impflame', '悪戯の業火', 'fire', 2, 'atk', 7, { pow: 1.2, hits: 5 }, '小さな火球を5連射'),
  S('bloodlust', '血の昂り', 'none', 2, 'sup', 20, { atkUp: [.7, 9] }, '攻撃力が大きく上がる'),
  S('tide', '癒しの潮', 'water', 2, 'heal', 15, { heal: .45 }, '大きくHPを回復する'),
  S('frost', '氷葬', 'ice', 2, 'atk', 10, { pow: 4.4, st: ['stun', .6, 2] }, '凍らせて動きを止める'),
  S('blizzard', '吹雪連牙', 'ice', 2, 'atk', 8, { pow: 1.35, hits: 5 }, '氷の牙が5回襲う'),
  S('icewall', '氷鏡結界', 'ice', 2, 'def', 15, { shield: .45, reflect: .5 }, '盾を張り、防いだ分の一部を跳ね返す'),
  S('thunderfall', '雷鳴落とし', 'thunder', 2, 'atk', 9, { pow: 4.8, st: ['stun', .35, 1.4] }, '落雷で撃ち抜く'),
  S('torrent', '激流槍', 'water', 2, 'atk', 8, { pow: 5 }, '高圧の水で貫く'),
  S('venom', '蛇神の毒牙', 'poison', 3, 'atk', 10, { pow: 3.2, st: ['poison', 1, 12] }, '猛毒を打ち込む'),
  S('regen', '再生の血', 'water', 3, 'heal', 18, { heal: .25, regen: [.05, 8] }, '回復し、しばらく再生し続ける'),
  S('tentacle', '深淵の抱擁', 'dark', 3, 'sp', 15, { pow: 3, st: ['stun', 1, 3] }, '長時間、敵を拘束する'),
  S('hellblade', '冥府斬', 'dark', 3, 'atk', 9, { pow: 7 }, '冥府の力を刃に乗せる'),
  S('aegis', '魔鋼の盾', 'none', 3, 'def', 14, { shield: .6 }, '最硬の盾を張る'),
  S('gaze', '石化の魔眼', 'earth', 3, 'sp', 16, { pow: 2.5, st: ['break', 1, 10], st2: ['stun', 1, 2] }, '防御を砕き、動きを止める'),
  S('holyray', '裁きの閃光', 'light', 3, 'atk', 10, { pow: 2.2, hits: 4 }, '天の光が4度降る'),
  S('seraph', '堕天の祝福', 'light', 3, 'sup', 22, { atkUp: [.8, 10], heal: .25 }, '回復しながら力を高める'),
  /* ボス固有 */
  S('kingorder', '王の号令', 'none', 1, 'sup', 20, { atkUp: [.5, 10], shield: .18 }, '【固有】攻撃力上昇と盾を同時に得る'),
  S('queenfang', '女王の毒顎', 'poison', 2, 'atk', 10, { pow: 3.6, st: ['poison', 1, 10], drain: .25 }, '【固有】毒を刻み、生命を奪う'),
  S('deathbolt', '死霊王の雷', 'thunder', 3, 'atk', 11, { pow: 2.1, hits: 4, st: ['weak', 1, 8] }, '【固有】黒雷が4度落ち、敵を弱らせる'),
  S('dragonbreath', '焔竜の息吹', 'fire', 4, 'atk', 13, { pow: 10, st: ['burn', 1, 10] }, '【固有】すべてを灰にする息'),
  S('giantfist', '氷河の鉄槌', 'ice', 4, 'atk', 13, { pow: 9, st: ['stun', 1, 3] }, '【固有】巨大な氷塊で叩き潰す'),
  S('hydra', '九頭の連撃', 'water', 4, 'atk', 12, { pow: 1.45, hits: 9 }, '【固有】九つの水の顎が喰らいつく'),
  S('overlord', '魔王の黒炎', 'dark', 5, 'atk', 14, { pow: 12, drain: .3 }, '【固有】黒い炎で焼き、喰らう'),
  S('rift', '次元断裂', 'space', 6, 'atk', 15, { pow: 18, st: ['break', 1, 8] }, '【固有・特殊属性】空間ごと断ち切る'),
  S('stoptime', '刻停連斬', 'time', 6, 'sp', 22, { pow: 1.3, hits: 14, st: ['stun', 1, 4] }, '【固有・特殊属性】時を止めて斬り刻む'),
];

/* art: [形, 本体色, 縁の光, 大きさ, 装飾...] */
const E = (id, n, el, skill, art, o) => ({ id, n, el, skill, art, hp: 1, atk: 1, spd: 2.2, ...o });
D.AREAS = [
  { id: 'plain', n: 'はじまりの草原', lv: 1, sky: ['#101a2c', '#26301c'], fog: '#7fd06a', mat: '魔獣の皮',
    story: '大地に埋まっていた黒い結晶――魔核。触れた瞬間、それはあなたの胸に根を下ろした。「喰らえ。さすれば、際限はない」',
    enemies: [
      E('slime', 'スライム', 'water', 'slimeguard', ['slime', '#2a78c8', '#7fd4ff', .72], { hp: .85 }),
      E('goblin', 'ゴブリン', 'none', 'rush', ['goblin', '#4f7a2a', '#b6e06a', .78, 'club']),
      E('bat', '洞穴コウモリ', 'wind', 'sonic', ['bat', '#4b3a63', '#c39bff', .75], { hp: .75, spd: 1.7 }),
      E('wolf', '灰色狼', 'none', 'fang', ['wolf', '#5b5f6e', '#dfe4f5', .85], { atk: 1.15 }),
      E('shroom', '毒キノコ', 'poison', 'spore', ['shroom', '#8c2440', '#ff8fa8', .8], { hp: 1.15 }),
    ],
    boss: E('gobking', 'ゴブリンキング', 'none', 'kingorder', ['goblin', '#7a5a14', '#ffd45e', 1.18, 'crown', 'cape', 'axe'], { trait: 'charge', hint: '「王の斧」を溜め始めたら、盾（粘体の守り）かひるみ（超音波）で対処する' }) },
  { id: 'forest', n: '迷いの森', lv: 7, sky: ['#07140f', '#12301f'], fog: '#46c98a', mat: '妖樹の枝',
    story: '森の木々は旅人の記憶を喰う。奥で糸を張る女王は、魔核の匂いに目を覚ました。',
    enemies: [
      E('sapling', '人喰い苗', 'earth', 'thorn', ['plant', '#2f6b2a', '#a8ff6a', .85], { hp: 1.1 }),
      E('spider', '森大蜘蛛', 'dark', 'web', ['spider', '#2b2140', '#b07bff', .82]),
      E('hobgob', 'ホブゴブリン射手', 'wind', 'gale', ['goblin', '#8a4a22', '#ffab6a', .92, 'bow', 'hood'], { spd: 1.9 }),
      E('wispf', '迷い火', 'fire', 'wisp', ['wisp', '#c24d12', '#ffb347', .78], { hp: .8 }),
      E('orcpup', '猪頭オーク', 'earth', 'warcry', ['orc', '#7a5142', '#f0b090', .95, 'club'], { hp: 1.25, atk: 1.1, spd: 2.6 }),
    ],
    boss: E('queen', '糸紡ぎの女王', 'dark', 'queenfang', ['spider', '#4a0f2c', '#ff4f8b', 1.3, 'crown', 'torso'], { trait: 'regen', hint: 'HPが再生する。毒や燃焼を与えると再生が止まる' }) },
  { id: 'grave', n: '嘆きの墓地', lv: 15, sky: ['#0d0e1c', '#201c30'], fog: '#9fb4ff', mat: '呪骨',
    story: '死者が眠れぬのは、天が魂の受け入れを拒んだからだという。なぜ神々は門を閉ざしたのか。',
    enemies: [
      E('skel', 'スケルトン', 'earth', 'bonewall', ['skeleton', '#b9b29a', '#fff4cf', .9, 'sword']),
      E('ghost', '嘆きの亡霊', 'dark', 'curse', ['ghost', '#6f86b8', '#cfe0ff', .88], { hp: .9 }),
      E('zombie', '腐肉の屍鬼', 'poison', 'drain', ['zombie', '#56704a', '#c4e88a', .9], { hp: 1.35, spd: 2.7 }),
      E('skelk', '赤錆の骸騎士', 'fire', 'lance', ['knight', '#7a2e1c', '#ff7a4a', .95, 'spear'], { atk: 1.15 }),
      E('crow', '墓守り大鴉', 'wind', 'gale', ['harpy', '#16161f', '#8890c8', .85, 'beak'], { spd: 1.8, hp: .8 }),
    ],
    boss: E('lich', '死霊王モルガル', 'dark', 'deathbolt', ['mage', '#2a1450', '#7dffcf', 1.3, 'crown', 'staff', 'skull'], { trait: 'barrier', hint: '黒い障壁を張る。弱点の光・雷で攻撃すると一気に砕ける' }) },
  { id: 'volcano', n: '灼熱の火山', lv: 25, sky: ['#240806', '#4a1608'], fog: '#ff6a1f', mat: '熔鉄鉱',
    story: '火山の主は、かつて神に仕えた竜。裏切られた怒りが、千年たった今も大地を焼いている。',
    enemies: [
      E('magma', 'マグマスライム', 'fire', 'flare', ['slime', '#b8300c', '#ffd23d', .92, 'spikes'], { atk: 1.1 }),
      E('lizard', '火吹き蜥蜴', 'fire', 'wisp', ['lizard', '#a3521a', '#ffc46a', .95]),
      E('imp', '焔の小悪魔', 'dark', 'impflame', ['imp', '#8e1330', '#ff5d7a', .8, 'fork'], { spd: 1.8, hp: .8 }),
      E('orc', 'オーク戦士', 'none', 'bloodlust', ['orc', '#3f5a30', '#c8e070', 1.08, 'axe', 'armor'], { hp: 1.3 }),
      E('golem', '熔岩ゴーレム', 'earth', 'quake', ['golem', '#3a241c', '#ff7a1f', 1.08], { hp: 1.6, atk: 1.15, spd: 3 }),
    ],
    boss: E('drake', '焔竜ヴァルグラ', 'fire', 'dragonbreath', ['dragon', '#8c1708', '#ffae2b', 1.28], { trait: 'breath', hint: '大技の息吹は非常に強力。必ず盾で受けるか、ひるみで止める。水と氷が弱点' }) },
  { id: 'peak', n: '凍てつく霊峰', lv: 37, sky: ['#0a1830', '#27486a'], fog: '#bfe8ff', mat: '万年氷晶',
    story: '山頂の氷には、翼を持つ者の亡骸が閉じ込められていた。天もまた、何かと戦っていたのだ。',
    enemies: [
      E('snowwolf', '白銀狼', 'ice', 'blizzard', ['wolf', '#cfe2f2', '#6fdcff', 1, 'spikes'], { atk: 1.15 }),
      E('iceeye', '氷晶の眼', 'ice', 'icewall', ['eye', '#1d6f9c', '#bdf4ff', .88, 'crystal']),
      E('yeti', '雪山の大猿', 'ice', 'frost', ['yeti', '#aeb9cc', '#e8f6ff', 1.08], { hp: 1.5, spd: 2.8 }),
      E('harpy', '嵐のハーピー', 'wind', 'gale', ['harpy', '#1f7a68', '#8affd8', .95], { spd: 1.7 }),
      E('beetle', '雷甲虫', 'thunder', 'thunderfall', ['beetle', '#6a5a10', '#ffe34d', .9], { hp: 1.2 }),
    ],
    boss: E('frostgiant', '氷河の巨人ユグ', 'ice', 'giantfist', ['golem', '#2d6c96', '#d8fbff', 1.35, 'crown', 'crystal'], { trait: 'armor', hint: '氷の鎧で非常に硬い。防御を崩す技か、弱点の火・土が有効' }) },
  { id: 'abyss', n: '水底の毒神殿', lv: 51, sky: ['#041c1e', '#17301a'], fog: '#3de0b0', mat: '深海の鱗',
    story: '沈んだ神殿の碑文は語る。「魔核は一つにあらず。喰らい合い、最後の一つが次の宇宙を孕む」',
    enemies: [
      E('merman', '槍の半魚人', 'water', 'torrent', ['fishman', '#17607a', '#5fe8d8', .98, 'spear']),
      E('serpent', '紫毒の大蛇', 'poison', 'venom', ['serpent', '#5c1f78', '#d6ff4a', 1.02], { atk: 1.1 }),
      E('frog', '大毒蛙', 'poison', 'regen', ['frog', '#6c8a12', '#ff9ad0', .92], { hp: 1.35 }),
      E('kraken', '沼のクラーケン', 'water', 'tentacle', ['kraken', '#a23e5c', '#ffb0c0', 1.08], { hp: 1.35, spd: 2.7 }),
      E('crab', '鉄鋏の大蟹', 'earth', 'bonewall', ['crab', '#b5551c', '#ffd0a0', 1], { hp: 1.5 }),
    ],
    boss: E('hydra', '九頭竜ヒュドラ', 'water', 'hydra', ['hydra', '#115248', '#6dffb0', 1.28], { trait: 'multi', hint: '連続攻撃と再生を持つ。毒・燃焼で再生を封じ、雷で攻める' }) },
  { id: 'castle', n: '魔王城ネザリア', lv: 67, sky: ['#17051c', '#33081a'], fog: '#e0306a', mat: '魔鋼片',
    story: '魔王は玉座で笑う。「余もかつて核を宿した。だが神を前に、喰らうのをやめたのだ」',
    enemies: [
      E('gargoyle', '石翼のガーゴイル', 'earth', 'aegis', ['gargoyle', '#4a4a58', '#ff9a3c', 1], { hp: 1.4 }),
      E('darkknight', '暗黒騎士', 'dark', 'hellblade', ['knight', '#18122c', '#9a6bff', 1.08, 'sword', 'cape', 'horns'], { atk: 1.15 }),
      E('evileye', '邪視の魔眼', 'dark', 'gaze', ['eye', '#6a0f22', '#ff3355', 1, 'wings', 'tentacles']),
      E('succubus', '夜魔の舞姫', 'dark', 'drain', ['succubus', '#8a1a62', '#ff8ad8', .98], { spd: 1.8 }),
      E('greater', '上位悪魔', 'fire', 'impflame', ['demon', '#5a0c0c', '#ff6a3d', 1.12], { hp: 1.25, atk: 1.15 }),
    ],
    boss: E('maou', '魔王ザルヴァドス', 'dark', 'overlord', ['demon', '#170524', '#ff2f7e', 1.4, 'crown', 'cape', 'wings', 'sword'], { trait: 'enrage', hint: 'HPが半分を切ると激昂する。大技を止める手段を残して挑む。光と雷が弱点' }) },
  { id: 'heaven', n: '堕天の聖域', lv: 85, sky: ['#2a2040', '#5a4326'], fog: '#ffe29a', mat: '神威の欠片',
    story: '聖域の奥で、星を堕とした神が待つ。神々が門を閉ざした理由――それは、あなたの胸の核を恐れたからだった。',
    enemies: [
      E('fallen', '堕天の兵', 'light', 'holyray', ['angel', '#b9b0c8', '#fff2b8', 1, 'spear']),
      E('wheel', '燃える車輪天使', 'fire', 'seraph', ['wheel', '#c07a10', '#fff0a0', 1.02]),
      E('sphinx', '聖域の守護獣', 'light', 'aegis', ['lion', '#b98a30', '#fff6d0', 1.08, 'wings'], { hp: 1.45 }),
      E('blackangel', '黒翼の断罪者', 'dark', 'hellblade', ['angel', '#1c1226', '#ff5d9a', 1.08, 'sword', 'horns'], { atk: 1.2 }),
      E('stormdrake', '天雷の飛竜', 'thunder', 'thunderfall', ['wyvern', '#28367a', '#ffe95a', 1.1], { hp: 1.2 }),
    ],
    boss: E('nebra', '堕星神アズ＝ネブラ', 'dark', 'rift', ['god', '#2c1048', '#c46bff', 1.35], { trait: 'god', hint: '再生・大技・激昂をすべて持つ神。盾とひるみを複数そろえて挑む' }) },
];
/* 隠れた希少個体。どのエリアでもまれに出現 */
D.RARE = E('goldslime', '黄金の王粘体', 'light', 'stoptime', ['slime', '#c9930a', '#fff3a0', .95, 'crown', 'sparkle'], { hp: 3, atk: .8, rare: true });

D.RANKUP = [
  { lv: 1, n: '流浪者', m: 1 }, { lv: 10, n: '核喰らい', m: 1.08 }, { lv: 22, n: '超人', m: 1.18 }, { lv: 38, n: '魔人', m: 1.3 },
  { lv: 55, n: '魔将', m: 1.45 }, { lv: 75, n: '魔王種', m: 1.62 }, { lv: 100, n: '半神', m: 1.82 }, { lv: 130, n: '神格', m: 2.05 },
  { lv: 170, n: '超越者', m: 2.35 }, { lv: 220, n: '次元の主', m: 2.7 },
];
D.rankup = (lv) => {
  const R = D.RANKUP; let i = 0; while (i + 1 < R.length && lv >= R[i + 1].lv) i++;
  let cur = R[i], next = R[i + 1];
  if (!next) { /* 以降は際限なく続く */
    const k = Math.floor((lv - 220) / 60);
    cur = { lv: 220 + k * 60, n: k ? N.rank(k) : '次元の主', m: 2.7 + k * .35 };
    next = { lv: 220 + (k + 1) * 60, n: N.rank(k + 1), m: 2.7 + (k + 1) * .35 };
    i += k;
  }
  return { i, cur, next };
};
root.DATA = D;
if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
