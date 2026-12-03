/* 第3段階：上位世界16エリアと隠し6エリア。data3.js の後に読み込む */
(function (root) {
const D = typeof module !== 'undefined' ? require('./data3.js') : root.DATA;
const { hex, deco, attack, support, ultimate, TRAIT_HINT } = D.GEN;
D.VERSION = '3.0.0';
D.RANKS.push({ n: '原初級', c: '#7fffd4', m: 5 }, { n: '天外級', c: '#fff07a', m: 5.8 });
D.CHAPTERS.push('第十三章　天外の門域', '第十四章　神々の墓標', '第十五章　虚数の海', '第十六章　原初の彼方', '秘境　記されざる地');

/* id|名前|色相|背景|素材|物語 ／ 敵5体「名前:属性:形」／ ボス「名前:属性:形:特性」／ スキル3つ */
const UPPER = [
  ['skygate|天外の回廊|205|pillar|天外銀|玉座を喰らった先に、本当の空があった。ここでは、あなたもまだ小さな餌だ。', '天外の衛兵:light:knight,星間の猟犬:space:wolf,門を噛む顎:none:mimic,渡り鯨の仔:water:whale,白銀の梟:wind:owl', '天門将ウラヌス:light:titan:armor', '天裂の槍|天衣|開闢門破'],
  ['veil|虹膜の帳|320|hill|虹膜片|世界と世界の間に張られた薄い膜。破るたびに、向こう側の目が開く。', '帳を食む虫:poison:worm,虹色の蛾:light:moth,瞬く巨眼:space:eye,膜を泳ぐ鮫:water:shark,綾織りの蜘蛛:time:spider', '千膜の眼主:space:eye:barrier', '虹膜穿ち|七重の帳|万色瞳光'],
  ['anvil|天工の廃炉|22|peak|天工鋼|上位の神々が世界を打ち出した炉。失敗作たちが、まだ動いている。', '失敗作の巨人:earth:golem,熔鉄の亀:fire:turtle,天工の自鳴鐘:thunder:bell,打ち損じの剣霊:fire:sword,炉灰の群れ:fire:swarm', '天工神ヘパト:fire:demon:armor', '天槌砕|焼き入れの加護|創世鍛打'],
  ['tide|星潮の果て|222|hill|星潮珠|星々が潮となって寄せては返す。引き潮の時、底の主が目を覚ます。', '潮騎兵:water:centaur,星屑の海月:light:jelly,渦巻く蛇:water:serpent,波間の灯籠:fire:lantern,深淵の触腕:dark:kraken', '星潮の女王ティア:water:kraken:multi', '星潮撃|満ち潮の抱擁|大干潮'],
  ['cairn|神墓の丘|40|tomb|神墓石|死んだ神々の墓標が地平まで続く。墓守は、死を信じていない。', '墓守の石像:earth:gargoyle,弔いの鐘楼:dark:bell,眠れぬ神官:dark:mage,供花の妖:poison:plant,骨冠の番犬:none:wolf', '墓守神アヌ:dark:reaper:regen', '墓標落とし|鎮魂の祈り|神葬'],
  ['oath|破約の聖壇|55|castle|誓約金|神と神が交わした約束の残骸。破られた誓いは、牙を持った。', '破約の天使:light:angel,裁きの天秤兵:light:bot,血判の獣:fire:cerberus,裏切りの仮面:dark:mask,鎖の聖騎士:none:knight', '誓約喰らいミトラ:light:angel:enrage', '破約の刃|不壊の誓い|断罪天秤'],
  ['husk|抜け殻の巨神|285|peak|神殻|脱皮した神の殻。中身がどこへ行ったのか、誰も答えない。', '殻を這う百足:poison:worm,空洞の巨腕:earth:hand,残り香の霊:wind:ghost,殻喰いの甲虫:earth:turtle,脱け殻の竜:none:wyvern', '空蝉神ウツロ:space:titan:multi', '空蝉斬り|殻の城|脱皮転生'],
  ['dirge|終曲の聖歌堂|345|castle|終曲の弦|神々への鎮魂歌が、まだ鳴り続けている。最後の音を聞いた者は、消える。', '首なき指揮者:dark:reaper,泣く弦人形:ice:doll,鳴動の鐘:thunder:bell,聖歌の妖鳥:wind:harpy,譜面の梟:wind:owl', '終曲姫レクイエ:dark:harpy:breath', '終曲刃|安息の調べ|滅びの大合唱'],
  ['imag|虚数の浅瀬|180|hill|虚数砂|存在しないはずの数でできた海。足を浸すと、自分の輪郭が揺らぐ。', '負の鮫:space:shark,虚ろな球環:space:orrery,逆算の蟹砂:earth:hourglass,零の滴:water:slime,虚像の狐:dark:fox', '虚数王イオタ:space:fox:barrier', '虚数斬|位相の盾|負界反転'],
  ['mobius|表裏の航路|265|pillar|表裏環|進むほど出発点に戻る海路。戻った時、自分は裏返っている。', '裏返る船首像:water:fishman,環を巡る蛇:time:serpent,表裏の道化:time:mask,漂流する塔:earth:tower,帰らぬ水夫:dark:zombie', '環竜ウロボロ:time:serpent:regen', '環裂き|巡り戻る命|永劫回帰'],
  ['paradise|偽りの楽園|105|tree|偽果|苦しみのない園。ここに留まった者は、皆、花になった。', '微笑む花守:light:plant,蜜の幻蝶:poison:moth,楽園の白鹿:light:stag,甘い夢の雲:wind:cloud,果実の擬態箱:poison:mimic', '楽園主エデナ:poison:succubus:regen', '偽果の毒|楽園の庇護|万花葬送'],
  ['abstract|無貌の深海|240|hill|無貌核|形を持たぬものたちの海。喰らうには、まず名前を与えねばならない。', '名もなき塊:none:slime,輪郭の群れ:space:swarm,顔のない騎士:none:knight,沈黙の大鯨:water:whale,手だけの何か:dark:hand', '無貌の母ネームレス:none:voidling:enrage', '命名の牙|無貌の衣|存在抹消'],
  ['zero|開闢以前|0|peak|開闢塵|まだ何も始まっていない場所。あなたが動くたび、歴史が生まれる。', '始まらぬ火:fire:wisp,未生の卵守:earth:golem,前夜の蝙蝠:dark:bat,無音の雷獣:thunder:lion,原初の氷柱:ice:tower', '開闢前の龍カオス:space:hydra:breath', '開闢の爪|未生の殻|天地開闢'],
  ['author|筆者の机|35|pillar|原稿片|あなたの物語が書かれている机。続きは白紙で、書き手は逃げた。', '落ちた羽筆:wind:sword,墨の獣:dark:wolf,書き損じの人形:time:doll,栞の蝶:light:moth,頁を喰む虫:earth:worm', '空席の筆者:time:mage:multi', '朱筆一閃|加筆修正|打ち切り'],
  ['horizon|事象の水平線|275|castle|水平晶|ここを越えたものは二度と戻らない。越えて戻る最初の者になれ。', '光を呑む口:space:mimic,引き裂かれた天使:light:angel,重力の猟犬:space:wolf,凍った時の番兵:time:knight,歪曲の環:space:wheel', '事象喰らいホライ:space:wheel:armor', '事象断|重力殻|特異点崩壊'],
  ['origin|原初の彼方|50|peak|根源核|すべての魔核が生まれた場所。最後の一つが、あなたを待っていた。ここが本当の始まりだ。', '根源の影兵:dark:knight,最初の竜:fire:wyvern,始まりの獣:none:cerberus,原初の天使:light:angel,生まれたての神:space:titan', '根源神アルケー:space:demon:god', '根源裂き|始原の鼓動|万物帰一'],
];
/* 隠しエリア。ai は敵の強さの目安にする本編の位置 */
const HIDDEN = [
  ['goldfield|黄金の隠れ里|48|hill|隠里の金|稀なる黄金の魔物たちが、ひっそりと暮らす里。', '金色の雫:light:slime,金冠の小鬼:fire:goblin,黄金の甲亀:earth:turtle,金羽の梟:wind:owl,金歯の宝箱:thunder:mimic', '黄金主ミダス:light:mimic:armor', '黄金裂き|金剛の守り|万金崩し', 50, 495],
  ['banquet|終わりなき晩餐|12|castle|饗宴の銀|喰らい続けた者だけが招かれる食卓。皿の上には、招待客も並ぶ。', '給仕の屍:dark:zombie,燭台の火霊:fire:lantern,銀器の騎士:none:knight,葡萄酒の怪:water:slime,料理長の腕:fire:hand', '饗宴王グラトン:poison:orc:regen', '饗宴の牙|満腹の鎧|大饗宴', 52, 520],
  ['mirage|刹那の闘技場|190|pillar|刹那鋼|一瞬の見切りを極めた者の影が、永遠に立ち合いを続けている。', '居合の影:none:knight,瞬きの蟷螂:wind:mantis,抜刀鬼:fire:orc,残像の狐:dark:fox,一拍の鐘:time:bell', '剣聖の残影:time:reaper:breath', '無拍子|明鏡の構え|一閃万里', 54, 545],
  ['secretlab|秘伝の工房|130|tree|秘伝液|失われた融合の記録が眠る工房。失敗した配合が、今も蠢く。', '配合の失敗作:poison:slime,硝子瓶の霊:water:ghost,歩く蒸留器:fire:bot,実験体の蛇:poison:serpent,記録係の梟:wind:owl', '錬金主パラケル:poison:mage:barrier', '劇薬散布|霊薬の泉|大錬成', 56, 570],
  ['cradle|覚醒者の揺籃|290|peak|揺籃晶|目覚めを重ねた魔核だけが、扉を開ける。かつての覚醒者たちが眠る。', '眠る覚醒者:light:angel,夢遊の獣:dark:lion,胎動の卵:fire:golem,揺れる揺籃:time:hourglass,守り手の巨腕:earth:hand', '最古の覚醒者:space:angel:enrage', '覚醒の咆哮|揺籃の守護|完全覚醒', 59, 600],
  ['arena|試練の果ての庭|330|castle|覇者の証|あらゆる試練を越えた者のための庭。待っているのは、試練を作った者だ。', '庭師の処刑人:none:reaper,覇者の番犬:fire:cerberus,勲章の蝶:light:moth,石化した挑戦者:earth:gargoyle,審判の眼:space:eye', '試練の創造主:space:titan:god', '覇者の一撃|不屈の城壁|試練終焉', 63, 660],
];

function build(row, i, o) {
  const [head, five, bossText, skillText] = row, [id, n, hue, bg, mat, story] = head.split('|'), h = +hue;
  const sk = skillText.split('|'), list = five.split(',').map((x) => x.split(':'));
  const [bn, bel, bshape, trait] = bossText.split(':');
  attack(id + 'A', sk[0], list[0][1], o.rank, i); support(id + 'B', sk[1], list[1][1], o.rank, i + Math.floor(i / 4) + 1); ultimate(id + 'U', sk[2], bel, o.rank + 1, i + 2);
  const old = ['infiniteA', 'echoA', 'starforgeA', 'fateA', 'lawcoreA', 'ladderA', 'thresholdA', 'silenceA'];
  const enemies = list.map(([en, el, shape], k) => {
    const off = [0, 55, -60, 150, 105][k];
    const art = [shape, hex(h + off, .7, .22 + (k % 3) * .08), hex(h + off + 40, 1, .72 + (k % 2) * .08), .86 + ((i + k * 3) % 5) * .065, ...deco(shape, i * 3 + k, [o.mark])];
    return { id: id + k, n: en, el, skill: k === 0 ? id + 'A' : k === 1 ? id + 'B' : old[(i + k) % old.length], art, hp: [1, 1.3, .85, 1.15, 1][k], atk: [1.1, .9, 1.15, 1, 1.05][k], spd: [2, 2.7, 1.8, 2.4, 2.2][k] };
  });
  const bart = [bshape, hex(h + 180, .75, .24), hex(h + 200, 1, .76), 1.4 + (i % 3) * .03, ...deco(bshape, i + 5, ['crown', o.mark, 'nova'])];
  return { id, n, ch: o.ch, lv: o.lv, need: [54, 60, 68], bg, sky: [hex(h, .65, .04), hex(h + 40, .6, .15)], fog: hex(h + 20, 1, .7), mat, story, enemies,
    boss: { id: id + 'boss', n: bn, el: bel, skill: id + 'U', art: bart, hp: 1, atk: 1, spd: 2.2, trait, hint: TRAIT_HINT[trait] } };
}
/* BASE：本編の第2段階まで。MAIN：順に進む全エリア。その後ろに隠しエリア */
D.BASE = D.AREAS.length;
UPPER.forEach((row, i) => D.AREAS.push(build(row, i, { rank: i < 8 ? 9 : 10, ch: 12 + Math.floor(i / 4), lv: 481 + i * 11, mark: 'rune' })));
D.MAIN = D.AREAS.length;
HIDDEN.forEach((row, i) => { const ai = row[4], lv = row[5]; D.AREAS.push({ ...build(row, i, { rank: 10, ch: 16, lv, mark: 'shard' }), hidden: true, ai, need: [40, 45, 50] }); });
D.ENDLESS = D.AREAS.length;
const upper = D.AREAS.slice(D.BASE, D.MAIN).filter((a, i) => i % 4 === 3).map((a) => a.id);
upper.forEach((id) => { D.POWER.push(id); D.UNLOCK[id] = '全能力+7%'; });
D.UNLOCK.infinite = '上位世界（第3段階）と無限回廊';
if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
