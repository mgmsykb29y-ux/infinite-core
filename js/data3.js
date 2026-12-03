/* 後半の世界（32エリア・192体）と、そのスキル。data2.js の後に読み込む */
(function (root) {
const D = typeof module !== 'undefined' ? require('./data2.js') : root.DATA;
D.VERSION = '2.1.0';
D.RANKS.push({ n: '創世級', c: '#b6ff9a', m: 3.6 }, { n: '無窮級', c: '#ff9af2', m: 4.3 });

D.CHAPTERS.push('第五章　次元の果て', '第六章　逆さの神域', '第七章　夢と記憶の海', '第八章　機械仕掛けの天', '第九章　竜たちの故郷', '第十章　概念の領域', '第十一章　創世の工房', '第十二章　無窮への道');

/* id|名前|色相|背景|素材|物語 ／ 敵5体「名前:属性:形」／ ボス「名前:属性:形:特性」／ スキル3つ（攻撃・補助系・主の固有） */
const W = [
  ['rift|次元の裂け目|285|peak|裂界片|虚核を喰らった瞬間、空が割れた。向こう側にも世界があり、そこにも「喰らうもの」がいた。', '裂け目の這い手:space:hand,歪んだ眼球:dark:eye,反転蝙蝠:wind:bat,迷い出た鏡面兵:light:chess,次元蟲:space:worm', '次元の門番ヤヌス:space:mask:barrier', '裂空爪|界面の盾|二面界断'],
  ['mirror|鏡映の回廊|190|pillar|鏡銀|どの鏡にも自分が映る。ただし、少しだけ強い自分が。', '微笑む仮面:light:mask,鏡の人形:ice:doll,銀盤の亀:water:turtle,写し身の剣士:none:knight,硝子の蝶:light:moth', '鏡像王ナルシス:ice:knight:multi', '鏡刃連舞|映し身の守り|千面鏡殺'],
  ['bone|竜骨の荒野|35|tomb|古竜骨|ここは竜の墓場ではない。竜を喰らった何かの食卓だ。', '骨喰いの猟犬:none:wolf,竜牙の兵:earth:skeleton,荒野の禿鷲:wind:owl,化石甲虫:earth:beetle,骨積みの塔:dark:tower', '屍竜オッサ:dark:dragon:regen', '竜牙穿ち|骨鎧|屍竜の咆吼'],
  ['aurora|極光の氷河|165|peak|極光結晶|光の帯の下で、時間までもが凍っている。', '極光の角鹿:ice:stag,氷牙鮫:water:shark,凍て梟:ice:owl,霜の花弁蝶:ice:moth,氷柱の巨腕:ice:hand', '極光の女王ボレア:light:succubus:barrier', '極光槍|氷河の抱擁|天幕凍結'],
  ['inverse|逆さの大聖堂|50|castle|逆聖鉄|天井に祈る者たち。この世界では、神は足の下にいる。', '逆吊りの鐘:light:bell,祈りの操り人形:dark:doll,堕ちた聖歌隊:dark:ghost,燭台の亡霊:fire:lantern,聖堂の石翼:earth:gargoyle', '逆位の大司教:dark:mage:multi', '落鐘撃|逆祈の癒し|断罪の大鐘'],
  ['skyroot|天根の樹海|110|tree|天樹の雫|空から地へ伸びる根。その養分は、落ちてきた神々だ。', '根絡みの鹿王子:earth:stag,吊り花の妖:poison:plant,天樹の綿虫:wind:swarm,苔甲羅の大亀:earth:turtle,実り落とす案山子:poison:scarecrow', '天根の母樹ユグド:earth:treant:regen', '根槍|樹液の恵み|万根絞殺'],
  ['pantheon|廃神の円卓|42|pillar|神座の欠片|十二の席は空だ。座っていた神々は、順番に喰われた。', '空席の衛士:light:knight,首なき天馬騎士:light:centaur,神酒の壺怪:water:mimic,裁定の天秤眼:light:orrery,忘れられた女神像:earth:angel', '円卓の長ゼオン:thunder:god:enrage', '神裁の雷|円卓の加護|十二神撃'],
  ['abyssorgan|神の臓腑|350|hill|神血石|巨大な神の体内。心臓はまだ、ゆっくり打っている。', '血管を泳ぐ鮫:water:shark,臓腑の蠢き:poison:slime,肋の檻番:dark:skeleton,神経の毒花:poison:jelly,抗体の白兵:light:golem', '脈打つ神心臓:fire:kraken:breath', '血潮撃|鼓動再生|大脈動'],
  ['dream|まどろみの野|265|hill|夢の綿|眠った神の夢に迷い込んだ。喰らえば、夢の持ち主が目を覚ます。', '眠り羊雲:wind:cloud,夢喰い狐:dark:fox,浮かぶ提灯童:fire:lantern,枕の怪人形:none:doll,ゆめ蛾:poison:moth', '夢魔王モルフェ:dark:succubus:barrier', '夢裂き|微睡みの帳|覚めない悪夢'],
  ['memory|記憶の書庫|25|pillar|記憶の頁|喰らってきた全ての敵の記憶が、本になって襲ってくる。', '追憶の司書梟:wind:owl,綴じ糸の蜘蛛:dark:spider,忘却の砂時計:time:hourglass,朱墨の手:fire:hand,栞の紙蝶:wind:moth', '大司書ムネモス:time:mage:multi', '頁刃嵐|追憶の癒し|全記憶焼却'],
  ['deepsea|沈んだ星の海溝|215|hill|深海真珠|落ちた星々が沈む海。光は下から射してくる。', '灯り釣りの鮫:light:shark,星殻の亀:water:turtle,深海の鐘楼:water:bell,泡の群生:water:swarm,海溝の魚兵:water:fishman', '海淵の主レヴィア:water:serpent:regen', '深海圧砕|真珠の殻|大海嘯'],
  ['carnival|終わらない祭礼|320|castle|祭りの鈴|笑い声だけが残った遊園地。客は全員、仮面になった。', '笑う道化面:dark:mask,回る木馬騎兵:fire:centaur,祭り太鼓の鬼:thunder:oni_,風船魔:wind:cloud,景品の宝箱:light:mimic', '座長アルレッキ:fire:imp:enrage', '花火連弾|喝采の高揚|大団円'],
  ['gearsky|歯車の天蓋|30|castle|天機の螺子|空そのものが巨大な時計だった。針が一周するたび、世界が作り直される。', '天秤機兵:thunder:bot,秒針の蜂群:time:swarm,駒の騎士像:none:chess,歯車の梟:wind:owl,発条仕掛けの牛:fire:bull', '大時計守ホロロギ:time:hourglass:multi', '歯車断|巻き戻し|終刻の鐘'],
  ['orbital|周回する神殿|230|pillar|軌道石|いくつもの月が神殿を回る。月の一つ一つが、番犬の眼だ。', '衛星の眼:light:orrery,月影の狐:dark:fox,隕石牛:earth:bull,宙を渡る鮫:space:shark,祭壇の巨像:earth:golem', '月輪の神官セレネ:light:angel:barrier', '月光刃|軌道障壁|月落とし'],
  ['forge|太陽の鍛冶場|18|peak|陽鉄|神々の武器はここで打たれた。炉はまだ冷えていない。', '炉番の牛鬼:fire:bull,火の粉の群れ:fire:swarm,鉄床の亀:earth:turtle,熔けた鎧武者:fire:knight,炉心の提灯:fire:lantern', '太陽鍛冶ヴォルカ:fire:titan:armor', '陽炎槌|灼熱の鼓舞|太陽鍛造'],
  ['network|雷脈の中枢|52|castle|雷核片|世界中の雷がここに集まる。考える雷だ。', '放電する球環:thunder:orrery,電纜の蛇:thunder:serpent,雷雲獣:thunder:cloud,避雷の塔兵:thunder:tower,閃光の蜂:light:swarm', '雷脳エレクトラ:thunder:eye:breath', '雷撃網|帯電装甲|千雷落'],
  ['hatch|竜卵の谷|95|peak|竜卵殻|無数の卵。母竜たちは、あなたの魔核を雛の餌にするつもりだ。', '孵りたての竜子:fire:lizard,卵番の石亀:earth:turtle,谷風の翼竜:wind:wyvern,殻かぶりの牛竜:earth:bull,鱗粉の大蛾:poison:moth', '母竜エキドナ:poison:hydra:regen', '幼竜の牙|卵殻の守り|母竜の猛毒'],
  ['stormnest|嵐竜の巣|200|peak|嵐鱗|雲の中心に竜の巣がある。風は全て、彼らの寝息だ。', '嵐の飛竜:wind:wyvern,積乱の巨雲:wind:cloud,雷羽の鷲人:thunder:harpy,風切り鮫:wind:shark,竜巻の舞手:wind:mantis', '嵐竜王テンペ:wind:dragon:multi', '旋風牙|追い風の翼|滅びの大嵐'],
  ['crimson|紅蓮の竜都|0|castle|紅竜玉|竜が人の真似をして築いた都。玉座には、最も飢えた竜がいる。', '竜都の衛兵:fire:lizard,紅蓮の人馬:fire:centaur,宝物庫の番竜:earth:dragon,香炉の鐘:fire:bell,爆ぜる卵塊:fire:slime', '紅竜帝イグニス:fire:wyvern:breath', '紅竜爪|帝の威光|帝焔滅尽'],
  ['elder|始祖竜の眠り|140|hill|始祖の鱗|山だと思っていたものは、背中だった。', '背苔の古兵:earth:yeti,始祖の遣い鹿:light:stag,鱗の寄生虫:poison:worm,寝息の霧:wind:ghost,古竜の指先:earth:hand', '始祖竜アポフィス:dark:dragon:god', '古鱗砕き|始祖の生命|始まりの顎'],
  ['number|数と式の平原|175|hill|定理の石|ここでは、強さがそのまま形になる。大きな数ほど、大きな牙を持つ。', '素数の駒兵:none:chess,無限小の群れ:space:swarm,方程式の梟:time:owl,角張った賢者:light:crystal,天秤座の人馬:light:centaur', '証明者ユークリ:space:orrery:barrier', '定理断|公理の盾|背理崩壊'],
  ['emotion|感情の結晶洞|340|peak|情念晶|怒りは赤く、悲しみは青く固まる。喰らうと、胸が痛い。', '憤怒の猛牛:fire:bull,哀哭の涙滴:water:slime,歓喜の舞狐:light:fox,恐怖の影手:dark:hand,嫉妬の蛇:poison:serpent', '七情の女帝:dark:succubus:enrage', '情炎|平静の心|感情爆発'],
  ['silence|沈黙の白夜|210|pillar|静寂の灰|音がない。自分の鼓動だけが、敵を呼び寄せる。', '無言の面:ice:mask,白夜の案山子:none:scarecrow,音喰い蝙蝠:dark:bat,鳴らない鐘:ice:bell,色のない騎士:none:knight', '沈黙卿サイレ:time:reaper:barrier', '無音斬|静止の帳|全音消失'],
  ['fate|運命の織り場|300|castle|運命の糸|全ての生の糸がここで織られる。あなたの糸だけが、どこにも繋がっていない。', '糸紡ぎの人形:time:doll,運命の大蜘蛛:dark:spider,切り鋏の蟷螂:none:mantis,籤引きの宝箱:light:mimic,結び目の蛇群:poison:hydra', '織り手モイラ:time:spider:multi', '断糸|紡ぎ直し|運命両断'],
  ['clay|創世の土くれ|28|hill|原土|最初の生き物たちが、まだ形を探している。', '未完の泥人:earth:golem,試作の獣:none:wolf,粘土の双頭牛:earth:bull,形なき雫:water:slime,最初の鳥:wind:owl', '造形主プロメ:fire:titan:regen', '原土撃|再造形|万象成形'],
  ['pallet|色彩の源泉|150|tree|原色の雫|世界に色が配られた場所。奪えば、世界は少し白くなる。', '緋の絵筆兵:fire:scarecrow,群青の泳者:water:fishman,黄金の揚羽:thunder:moth,翠の大花:poison:plant,虹の九尾:light:fox', '色喰いクロマ:poison:jelly:multi', '彩光刃|七彩の守り|極彩崩落'],
  ['starforge|星を産む炉|260|peak|星胎|ここで星が産まれ、名前を与えられる前に喰われる。', '赤子星の群れ:fire:swarm,炉の守り手:earth:titan,星胎の海月:space:jelly,彗尾の人馬:ice:centaur,恒星の眼環:light:orrery', '星母アステリア:light:phoenix:breath', '星産撃|恒星の脈|超新星'],
  ['lawcore|法則の心臓部|225|castle|法則鍵|重力も時間も、ここの鼓動で決まる。', '重力の巨拳:space:hand,時の番人像:time:hourglass,光速の槍兵:light:chess,熱量の魔人:fire:demon,零度の塔:ice:tower', '法則神ノモス:space:god:armor', '重力圧|法の障壁|万有崩壊'],
  ['ladder|無窮の階梯|48|pillar|階梯石|上るほど、下の世界が点になる。階段そのものが生きている。', '階を食む虫:earth:worm,踊り場の石翼:earth:gargoyle,昇る灯火:light:lantern,落伍した勇者:none:zombie,階梯の九尾:space:fox', '百段目の修羅:none:demon:enrage', '昇段斬|不屈|天突き'],
  ['echo|先駆者の残響|185|tomb|残響石|かつて魔核を持った者たちの影。彼らは皆、ここで止まった。', '先駆者の影剣:dark:sword,残された魔核:space:voidling,朽ちた旅装:none:mummy,後悔の梟:time:owl,未練の鬼火:fire:wisp', '最初の喰らい手:dark:demon:multi', '残響刃|先人の祈り|継がれし牙'],
  ['threshold|無窮の門前|315|castle|門の礎|門の向こうに終わりはない。門番は、あなた自身の最強の形をしている。', '門衛の双角牛:space:bull,門柱の生きた塔:earth:tower,境界の仮面王:dark:mask,終端の天使:light:angel,門を巡る大鯨:space:whale', '無窮門番テロス:space:titan:armor', '門断ち|境界の護り|終端開闢'],
  ['infinite|無窮の玉座|278|peak|無窮の核片|玉座は空だった。座れば終わる。喰らえば、終わりがなくなる。', '玉座の侍従:time:knight,無限を数える環:space:wheel,永遠の不死鳥:fire:phoenix,終わらぬ多頭:poison:hydra,玉座の影法師:dark:reaper', '無窮神アイオーン:time:god:god', '永劫刃|無尽の生命|無窮喰らい'],
];

const hex = (h, s, l) => { h = ((h % 360) + 360) % 360; const a = s * Math.min(l, 1 - l); const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
/* 同じ形が再登場しても見分けられるように、装飾の組を必ず変える */
const DECO = [[], ['spikes'], ['sparkle'], ['rings'], ['halo'], ['flame'], ['orbit'], ['horns'], ['chain'], ['cape'], ['gear'], ['leaf'], ['halo', 'spikes'], ['flame', 'horns'], ['orbit', 'sparkle'], ['rings', 'chain'], ['halo', 'orbit'], ['flame', 'rings']];
const used = {};
D.AREAS.forEach((a) => [...a.enemies, a.boss].forEach((e) => (used[e.art[0] + '/' + e.art.slice(4).sort().join('.')] = 1)));
const deco = (shape, seed, base) => { for (let i = 0; i < DECO.length; i++) { const d = [...base, ...DECO[(seed + i) % DECO.length]].filter((x, k, l) => l.indexOf(x) === k), key = shape + '/' + [...d].sort().join('.'); if (!used[key]) { used[key] = 1; return d; } } return [...base, 'orbit', 'chain', 'spikes']; };

const S = (id, n, el, rank, type, cd, o, d) => D.SKILLS.push({ id, n, el, rank, type, cd, d, ...o });
const TAG = { fire: ['burn', .6, 8, '燃焼'], poison: ['poison', .8, 10, '毒'], thunder: ['stun', .4, 1.8, 'ひるみ'], ice: ['stun', .4, 2, 'ひるみ'], earth: ['break', .8, 9, '防御崩し'], water: ['break', .6, 8, '防御崩し'], light: ['weak', .8, 9, '衰弱'], dark: ['weak', .7, 10, '衰弱'], wind: null, none: ['break', .5, 7, '防御崩し'], space: null, time: ['stun', .35, 1.5, 'ひるみ'] };
function attack(id, n, el, rank, v) {
  const t = TAG[el], o = [{ pow: 12, cd: 10 }, { pow: 3.4, hits: 4, cd: 11 }, { pow: 10, drain: .3, cd: 11 }, { pow: 2.2, hits: 6, cd: 10 }][el === 'wind' ? 3 : v % 4];
  const { cd, ...p } = o; if (t) p.st = t.slice(0, 3); else p.pow *= 1.12;
  S(id, n, el, rank, 'atk', cd, p, `${p.hits ? p.hits + '連撃' : '渾身の一撃'}${p.drain ? '。与えた傷から生命を奪う' : ''}${t ? `。${t[3]}を与えることがある` : '。威力が高い'}`);
}
function support(id, n, el, rank, v) {
  const k = v % 4;
  if (k === 0) S(id, n, el, rank, 'def', 14, { shield: .85, reflect: .35 }, '強固な盾を張り、受けた傷の一部を跳ね返す');
  if (k === 1) S(id, n, el, rank, 'heal', 18, { heal: .55, regen: [.04, 8] }, '大きく回復し、しばらく再生する');
  if (k === 2) S(id, n, el, rank, 'sup', 20, { atkUp: [.9, 10] }, '一定時間、攻撃力が大きく上がる');
  if (k === 3) S(id, n, el, rank, 'sp', 13, { pow: 5, st: ['stun', 1, 3] }, '敵を打ち据えて止め、大技を中断する');
}
function ultimate(id, n, el, rank, v) {
  const o = [{ pow: 21, st: ['stun', 1, 3] }, { pow: 3.2, hits: 8, st: ['break', 1, 10] }, { pow: 18, drain: .35 }, { pow: 20, st: ['weak', 1, 12] }][v % 4];
  S(id, n, el, rank, 'atk', 17, o, `【固有】主の力そのもの。${o.hits ? o.hits + '連撃で防御を崩す' : o.drain ? '敵の生命を喰らう' : o.st[0] === 'stun' ? '敵を打ち倒し、動きを止める' : '敵の力を大きく奪う'}`);
}

const TRAIT_HINT = { barrier: '障壁を張る。弱点属性で一気に砕く', multi: '三連撃と自己修復を持つ。毒や燃焼で修復を止める', regen: '傷がすぐ塞がる。燃焼か毒で再生を止める', enrage: '半分を切ると激昂する。大技を止める手段を残す', breath: '大技が非常に重い。見切りか盾で必ず防ぐ', armor: '極めて硬い。防御崩しが決め手', god: '再生・激昂・重い大技を併せ持つ。総力戦' };
const NEED = [54, 60, 68];
W.forEach((row, i) => {
  const [head, five, bossText, skillText] = row, [id, n, hue, bg, mat, story] = head.split('|'), h = +hue;
  const ch = 4 + Math.floor(i / 4), lv = 129 + i * 11, tier = Math.floor(i / 8);
  const sk = skillText.split('|'), list = five.split(',').map((x) => x.split(':'));
  const [bn, bel, bshape, trait] = bossText.split(':');
  attack(id + 'A', sk[0], list[0][1], 5 + tier, i); support(id + 'B', sk[1], list[1][1], 5 + tier, i + Math.floor(i / 4)); ultimate(id + 'U', sk[2], bel, 6 + tier, i);
  const old = ['meteor', 'comet', 'harvest', 'nebulae', 'colossus', 'goldedge', 'nothing', 'paradox'];
  const enemies = list.map(([en, el, shape], k) => {
    shape = shape === 'oni_' ? 'orc' : shape;
    const off = [0, 38, -45, 165, 95][k];
    const art = [shape, hex(h + off, .62, .24 + (k % 3) * .07), hex(h + off + 25, 1, .7 + (k % 2) * .08), .84 + ((i + k * 3) % 5) * .065, ...deco(shape, i + k * 2, [])];
    const skill = k === 0 ? id + 'A' : k === 1 ? id + 'B' : k === 2 && i > 0 ? W[i - 1][0].split('|')[0] + 'A' : old[(i + k) % old.length];
    return { id: id + k, n: en, el, skill, art, hp: [1, 1.3, .85, 1.15, 1][k], atk: [1.1, .9, 1.15, 1, 1.05][k], spd: [2, 2.7, 1.8, 2.4, 2.2][k] };
  });
  const bart = [bshape, hex(h + 200, .65, .24), hex(h + 215, 1, .74), 1.36 + (i % 3) * .03, ...deco(bshape, i, i % 2 ? ['crown', 'cape'] : ['crown'])];
  D.AREAS.push({ id, n, ch, lv, need: NEED, bg, sky: [hex(h, .55, .035), hex(h + 20, .5, .14)], fog: hex(h + 10, .95, .68), mat, story, enemies,
    boss: { id: id + 'boss', n: bn, el: bel, skill: id + 'U', art: bart, hp: 1, atk: 1, spd: 2.2, trait, hint: TRAIT_HINT[trait] } });
});

const voidArea = D.AREAS.find((a) => a.id === 'void');
voidArea.story = 'すべての始まりに、もう一つの魔核があった。喰らい合いの先で、あなたは知る。この宇宙は、数ある卵の一つにすぎない。';
delete D.UNLOCK.void;
/* 章の締めくくりを越えると、全能力が上がる */
D.POWER = D.AREAS.filter((a, i) => i >= 16 && i % 4 === 3).map((a) => a.id);
D.POWER.forEach((id) => (D.UNLOCK[id] = '全能力+7%'));
D.UNLOCK.infinite = '無限回廊';
D.GEN = { hex, deco, attack, support, ultimate, TRAIT_HINT };
if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
