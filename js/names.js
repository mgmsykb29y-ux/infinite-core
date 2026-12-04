/* 数が増えていく要素の呼び名。普通に遊んで届く範囲より先まで、同じ名前が出ないように組み立てる */
(function (root) {
const w = (s) => s.split(' ');
/* 組が一巡したあと（普通は届かない）の頭の飾り */
const ECHO = ['', '真・', '極・', '絶・'];
const echo = (n, size) => ECHO[Math.min(ECHO.length - 1, Math.floor(n / size))];

/* ---------- 装備：+60以降、10段ごと。20系統×10の形＝+2059まで ---------- */
const GEARS = {
  weapon: { series: w('屍喰い 蒼炎 霜牙 雷哭 黒潮 翠嵐 紅蓮 白夜 奈落 星屑 月蝕 天穿ち 竜哭 冥府 虚空 刻限 万象 開闢 終極 果てなし'), form: w('牙剣 曲刃 長剣 双刃 大剣 斬鎌 覇剣 霊剣 帝剣 神刀') },
  armor: { series: w('鉄樹 灰燼 氷鱗 雷雲 深海 烈風 熔岩 白霧 影淵 星霜 月輪 天蓋 竜骨 幽世 鏡像 時砂 森羅 原初 不滅 永劫'), form: w('胸当て 外套 鎖衣 戦衣 鎧 甲冑 聖衣 霊装 帝衣 神鎧') },
  charm: { series: w('狼眼 蛍石 氷花 鳴神 珊瑚 翡翠 緋玉 真珠 黒曜 星彩 月長 天青 竜瞳 魂魄 虚晶 時紡ぎ 曼荼羅 胎動 黄昏 涅槃'), form: w('耳飾り 指輪 腕輪 首飾り 護符 宝珠 瞳石 宝冠 聖印 神核') },
};
function gear(slot, n) { const g = GEARS[slot], size = g.series.length * g.form.length, m = n % size; return `${echo(n, size)}${g.series[Math.floor(m / 10)]}の${g.form[m % 10]}`; }

/* ---------- 位階：次元の主より上。400の領域×60の座＝24000段（Lv144万まで） ---------- */
const HUE = w('蒼 紅 黒 白 金 銀 翠 紫 玄 緋 藍 黄 灰 碧 朱 丹 素 雪 闇 暁');
const REALM = w('穹 淵 嶺 海 原 炎 雷 霜 刻 夢 星 月 陽 嵐 獄 宙 環 界 樹 冠');
const SEAT = w('使徒 眷属 守護者 執行者 代行者 巡礼者 開拓者 征服者 蹂躙者 破壊者 将 将帥 元帥 軍神 戦神 闘神 剣神 守護神 獣神 龍 龍王 龍神 王 大王 覇王 聖王 魔王 冥王 霊王 星王 帝 皇帝 覇帝 天帝 魔帝 冥帝 星帝 支配者 統率者 君臨者 裁定者 監視者 観測者 記録者 編纂者 紡ぎ手 調律者 賢神 大神 主神 祖神 天主 界主 創主 造物主 超克者 越境者 到達者 始祖 頂点');
function rank(k) {
  const size = HUE.length * REALM.length * SEAT.length, n = k - 1, m = n % size, dom = Math.floor(m / SEAT.length);
  return `${echo(n, size)}${HUE[Math.floor(dom / REALM.length)]}${REALM[dom % REALM.length]}の${SEAT[m % SEAT.length]}`;
}

/* ---------- 力の熟成・魔核の渇き・主の格 ---------- */
const GRADE = ['', ...w('深 真 極 神 星 天 冥 虚 玄 霊 聖 魔 龍 月 陽 雷 炎 氷 嵐 海 嶺 夢 刻 暁 宵 紅 蒼 金 白')];
const RIPEW = w('芽吹き 若葉 蕾 開花 結実 色づき 熟れ 甘露 薫り 芳醇 深味 円熟 爛熟 醸成 古酒 秘蔵 琥珀 霊酒 神酒 至熟');
const CRAVEW = w('微渇 小渇 乾き 飢え 渇望 切望 貪欲 強欲 暴食 餓狼 餓鬼 大喰らい 底なし 淵喰い 星喰い 月喰い 日喰い 界喰い 理喰い 全喰らい');
const VOWW = w('将 侯 公 王 覇王 帝 天帝 神 魔神 創神');
function graded(list, n) { if (n <= 0) return ''; const size = GRADE.length * list.length, i = n - 1, m = i % size, g = GRADE[Math.floor(m / list.length)]; return `${echo(i, size)}${g ? g + '・' : ''}${list[m % list.length]}`; }
const ripe = (n) => graded(RIPEW, n), crave = (n) => graded(CRAVEW, n), vow = (n) => graded(VOWW, n);

/* ---------- 回廊の層域：10層ごと、500層まで ---------- */
const ZONES = w('硝子の入口 囁きの廊 錆びた階 苔の回り道 鏡の小径 沈黙の広間 骨の拱廊 青火の坂 逆さの庭 忘却の踊り場 霜の長廊 雷鳴の橋 紅砂の階段 沈む書庫 歯車の底 白骨の聖堂 夢喰いの森 黒潮の水路 月蝕の塔 星屑の断崖 無音の海 溶ける時計台 影絵の市 王なき玉座 竜の肋道 千の扉 裏返る空 涙の結晶洞 神々の墓標 虚数の渚 光の枯野 名もなき祭壇 因果の綱渡り 終わりの果樹園 凍る太陽 反響する胎内 零の回廊 万華の奈落 記憶の地層 法則の継ぎ目 天蓋の裏側 創世の工房跡 原初の産声 彼方の灯台跡 物語の余白 果てを見る窓 回廊の心臓 自らを喰う道 次の世の門 果てのその先');
const zone = (d) => { if (d <= 0) return ''; const i = Math.floor((d - 1) / 10); return echo(i, ZONES.length) + ZONES[i % ZONES.length]; };

/* ---------- 上限のある段階 ---------- */
const PRO = w('未熟 見習い 手習い 心得 熟練 練達 達人 名手 妙手 神技 絶技 奥義 皆伝');
const ELEM = w('無垢 感知 共感 親和 調和 同調 宿り 纏い 操り 使い手 練達 師 達人 大家 化身 眷属 君主 王 神域 根源 真理');
const CRESTW = ['', ...w('兆し 目覚め 共鳴 顕現 真名')], REGW = ['素地', ...w('研磨 輝き 光輝 神威 真姿')], MARKW = ['', ...w('浅彫り 深彫り 神刻')];
const at = (list, n) => list[Math.max(0, Math.min(list.length - 1, n | 0))];

const N = { gear, rank, ripe, crave, vow, zone, pro: (n) => at(PRO, n), elem: (n) => at(ELEM, n), crest: (n) => at(CRESTW, n), regalia: (n) => at(REGW, n), mark: (n) => at(MARKW, n), AWAKE: w('星界 万象 虚空超え 果てなし'),
  LISTS: { GEARS, HUE, REALM, SEAT, GRADE, RIPEW, CRAVEW, VOWW, ZONES, PRO, ELEM } };
root.NAMES = N;
if (typeof module !== 'undefined') module.exports = N;
})(typeof window !== 'undefined' ? window : globalThis);
