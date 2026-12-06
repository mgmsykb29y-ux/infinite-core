/* 手順つきの案内：新しい要素が開いたら、押す場所を一つずつ順に示す */
(function () {
const C = window.CORE, D = window.DATA, T = window.TUTORIAL;
/* tab(名前)：下の画面切り替えを押してもらう / seg(画面, 切り替え)：上の切り替えを押してもらう
   at(画面, 中の画面, 場所)：説明して「次へ」 / act(…)：押しても「次へ」でも進む */
const NAMES = { skill: 'スキル', grow: '成長', gear: '装備', world: '世界', book: '図鑑', sys: '記録' };
const tab = (t, text) => ({ tabbtn: t, sel: `#tabs [data-t=${t}],#subtabs [data-t=${t}]`, tap: true, text: text || `まず画面の下の<b>「${NAMES[t]}」</b>を押そう。` });
const seg = (t, v, text) => ({ tab: t, sel: `.seg [data-k=${v}tab]`, tap: true, text });
const at = (t, view, sel, text, more) => ({ tab: t, view, sel, text, ...more });
const act = (t, view, sel, text, more) => ({ tab: t, view, sel, text, act: true, ...more });
const chapterOf = (s) => { let i = D.MAIN - 1; while (i > 0 && !s.beaten[i]) i--; return D.AREAS[i].ch; };
const world = (s) => ({ chapter: chapterOf(s) });

const COURSES = [
  { id: 'mission', at: 1, label: '使命の報酬', title: '目標と報酬', tab: 'world', when: (s) => s.beaten[0] && Object.keys(C.MISSIONS).some((k) => C.mission(s, k).ready), need: (s) => Object.keys(s.missions).length === 0, steps: [
    tab('world'), seg('world', 'goal', '次に、上の<b>「目標」</b>を選ぼう。'),
    act('world', 'goal', '#missions .quest.ready button', '達成した<b>使命</b>は、ここで報酬を受け取れる。<b>押して受け取ろう。</b>'),
    at('world', 'goal', '#missions', '受け取ると次の目標が現れる。迷ったら、この画面を見れば次にすることが分かる。') ] },
  { id: 'items', at: 2, label: '道具袋', title: '道具を使う', tab: 'gear', when: (s) => s.unlocked >= 2 && Object.keys(s.items).length > 0, need: (s) => !s.itemsUsed, steps: [
    tab('gear'),
    at('gear', 'gear', '.item.tool', '手に入れた道具は<b>「装備」の下の道具袋</b>に並ぶ。<b>経験の書</b>や<b>魔晶袋</b>は、まず使ってみて損はない。', { extra: () => ({ fold: 'items' }) }) ] },
  { id: 'evolve', at: 8, invite: true, label: 'スキル進化', title: 'スキル進化', tab: 'skill', when: (s) => Object.keys(s.skills).some((id) => C.canEvolve(s, id)), need: (s) => s.evolutions === 0, steps: [
    tab('skill'),
    at('skill', 'list', '.equip', 'ここが<b>装備中のスキル</b>。条件を満たした技は、下の一覧から進化できる。'),
    act('skill', 'list', '[data-k=evolve]', '<b>まずはこの「進化」</b>を押してみよう。階級が上がり、新しい効果が加わる。') ] },
  { id: 'bmat', at: 11, invite: true, label: '主の素材と武具', title: '主の力を武器と防具に', tab: 'gear', when: (s) => C.has(s, 'bmat') && Object.values(s.bmat).some((v) => v >= 5), need: (s) => !Object.keys(s.crest).length, steps: [
    tab('gear'),
    at('gear', 'gear', '.crestlist', '<b>「装備」の下の主の武具</b>。主を倒して集めた素材で作る。それぞれ違う能力を持つ。<b>身につけられるのは1つ。</b>', { extra: () => ({ fold: 'crest' }) }),
    act('gear', 'gear', '[data-k^=forge]:not(:disabled)', '<b>まずは今作れるもの</b>を1つ作ってみよう。作ると自動で装備する。', { extra: () => ({ fold: 'crest' }), alt: '素材と魔晶がそろうと「作る」が押せるようになる。素材は主と再戦すると集まる。' }) ] },
  { id: 'fuse1', also: ['fuse2'], at: 13, invite: true, label: 'スキル融合', title: 'スキル融合', tab: 'skill', when: (s) => C.has(s, 'fuse') && !!C.suggestFusion(s), need: (s) => s.fusions === 0, steps: [
    tab('skill'), seg('skill', 'fuse', '上の<b>「融合」</b>を選ぼう。'),
    at('skill', 'fuse', '.reclist', '今作れる中から<b>おすすめが3件</b>並ぶ。<b>新効果</b>の印は、まだ持っていない固有効果。<b>素材の技は無くならない。</b>'),
    act('skill', 'fuse', '[data-k=rec0]', '<b>押すだけで融合</b>できる。気に入ったものをどうぞ。', { alt: '素材はLv5以上が必要。足りない時は「スキル一覧」で強化してから戻ろう。' }) ] },
  { id: 'awaken', at: 15, invite: true, label: '覚醒', title: '覚醒の時', tab: 'grow', when: (s) => C.canAwaken(s), need: (s) => s.awaken.n === 0, steps: [
    tab('grow'),
    at('grow', '', '#awakebox', '<b>覚醒</b>すると全能力が上がり、さらに<b>力・護り・飢え</b>の道を1つ選んで伸ばせる。'),
    act('grow', '', '#awakebox .picks button', '<b>迷ったら「力」</b>（一番左）。戦いが早く終わるようになる。決めたら押そう。') ] },
  { id: 'recall', at: 18, invite: true, label: '追想戦', title: '追想戦', tab: 'world', when: (s) => C.has(s, 'recall') && s.beaten.some(Boolean), need: (s) => !Object.keys(s.recall).length, steps: [
    tab('world'), seg('world', 'map', '上の<b>「地図」</b>を選ぼう。'),
    at('world', 'map', '[data-k^=recall]', '倒した主の土地に<b>追想戦</b>が現れた。縛りをつけて、手動で戦う腕試し。<b>最初は星1から。</b>勝つと素材と追想の結晶、主の過去が手に入る。', { extra: world }) ] },
  { id: 'line', at: 20, invite: true, label: '異形の系譜', title: '異形の系譜', tab: 'grow', when: (s) => C.has(s, 'line') && !s.line, need: (s) => !s.line, steps: [
    tab('grow'),
    at('grow', '', '[data-k=line-ryu]', '主人公の進化の道が開いた。<b>竜・魔・天</b>から選ぶと姿が変わる。<b>竜は力強さ、魔は技、天は守り</b>が得意。'),
    act('grow', '', '[data-k^=line-]', '<b>気に入った道を1つ</b>選ぼう。最初は無料で、後から選び直せる。') ] },
  { id: 'blood', at: 24, label: '血の属性', title: '血の属性', tab: 'skill', when: (s) => C.has(s, 'blood') && Object.keys(s.skills).some((id) => C.SKILL[id].el === 'blood'), steps: [
    tab('skill'), at('skill', 'list', '.equip', '新しい属性<b>血</b>が目覚めた。HPを払う代わりに強く、与えた傷から命を啜る。下の一覧の「血」の技を装備して試そう。') ] },
  { id: 'bounty', at: 18, invite: true, label: '賞金首', title: '賞金首の手配書', tab: 'world', when: (s) => C.has(s, 'bounty'), need: (s) => !Object.keys(s.bounty).length, steps: [
    tab('world'), seg('world', 'bounty', '上の<b>「賞金首」</b>を選ぼう。'),
    at('world', 'bounty', '[data-k=bounty]', '<b>まずは一番上の相手</b>がおすすめ。倒すと固有の技と<b>遺装</b>が手に入る。負けても失うものはない。') ] },
  { id: 'mark', at: 28, invite: true, label: '魔核の刻印', title: 'スキルに刻印を刻む', tab: 'skill', when: (s) => C.has(s, 'mark') && Object.keys(s.marks.have).length > 0, need: (s) => !Object.keys(s.marks.on).length, steps: [
    tab('skill'),
    act('skill', 'list', '[data-k=markhead]', '<b>まずここを押して</b>、刻印の一覧を開こう。', { tap: true }),
    act('skill', 'list', '.markpick', '<b>刻印を1つ選ぶ</b>と、その技の性質が変わる。付け替えは無料なので気軽に試そう。') ] },
  { id: 'regalia', at: 18, invite: true, label: '遺装', title: '遺装を身につける', tab: 'gear', when: (s) => C.has(s, 'regalia'), steps: [
    tab('gear'), seg('gear', 'maso', '上の<b>「遺装」</b>を選ぼう。'),
    at('gear', 'maso', '.item.gearx', '強者が遺した装具。<b>2枠</b>まで身につけられ、<b>同じ組をそろえる</b>と特別な効果が出る。賞金首などから手に入る。', { alt: '遺装は賞金首などを倒すと手に入る。手に入れたら、この画面で身につけよう。' }) ] },
  { id: 'third', at: 40, invite: true, label: '第3進化', title: '第3進化：2つの道', tab: 'skill', when: (s) => C.has(s, 'third') && Object.keys(s.skills).some((id) => C.thirdInfo(s, id)), steps: [
    tab('skill'),
    act('skill', 'list', '[data-k=thirdhead]', '2回進化した技などは、さらに先がある。<b>まずここを押して</b>2つの道を見よう。', { tap: true }),
    at('skill', 'list', '[data-k=thirdhead]', '<b>攻めの道か、支えの道か。</b>道ごとの条件を満たすと進化できる。後から魔晶で切り替えられる。') ] },
  { id: 'strong', at: 3, label: '強敵再戦', title: '強敵再戦', tab: 'world', when: (s) => s.unlocked >= C.STRONG.from && s.beaten.some(Boolean), need: (s) => !C.strongCount(s), steps: [
    tab('world'), seg('world', 'map', '上の<b>「地図」</b>を選ぼう。'),
    at('world', 'map', '[data-k^=strong]', '倒した主が<b>特徴を一つ持って</b>戻ってきた。初めて勝つと<b>全能力が伸びる</b>。負けても失うものはない。', { extra: world, alt: '制覇した土地のある章を開くと、「強敵再戦」が選べる。' }) ] },
  { id: 'trial', at: 32, invite: true, label: '高難易度の試練', title: '高難易度の試練', tab: 'world', when: (s) => C.trialsOpen(s), need: (s) => Object.keys(s.trials).length === 0, steps: [
    tab('world'), seg('world', 'trial', '上の<b>「試練」</b>を選ぼう。'),
    at('world', 'trial', '.trial', '<b>まずは一番上の試練</b>から。突破すると、常時効果の<b>権能</b>が手に入る。勝てない時はレベルと装備を整えて出直そう。') ] },
  { id: 'corridor', at: 49, invite: true, label: '無限回廊', title: '無限回廊の挑戦', tab: 'world', when: (s) => s.unlocked >= D.BASE && !s.run, need: (s) => !s.deep, steps: [
    tab('world'), seg('world', 'corr', '上の<b>「回廊」</b>を選ぼう。終わりのない塔のような場所だ。'),
    at('world', 'corr', '[data-k=runstart]', '<b>挑戦</b>は第1層から潜る。魔物3体と階の主を倒すと次の層。<b>10層ごとに、制約と強化を1つずつ</b>選ぶ。'),
    at('world', 'corr', '[data-k=autopick]', '<b>最初はOFFのまま</b>、自分で選ぶのがおすすめ。慣れたらONにすると放っておける。'),
    at('world', 'corr', '[data-k=farm]', '<b>稼ぎ場</b>は放置向きの場所。挑戦で記録を伸ばすほど、稼ぎも良くなる。'),
    at('world', 'corr', '[data-k=tomaso]', '挑戦中、階の主は<b>ランダムな能力の装備「魔装」</b>を落とす。50層ごとの主は稀以上を必ず落とす。手に入れた物は、倒れても失わない。'),
    act('world', 'corr', '[data-k=runstart]', '準備はいい？ <b>まずはここを押して</b>挑戦してみよう。いつでも帰ってこられる。') ] },
  { id: 'maso', at: 49.5, invite: true, label: '魔装', title: '魔装を身につける', tab: 'gear', when: (s) => C.masoOpen(s) && s.maso.inv.length > 0 && !s.run, steps: [
    tab('gear'), seg('gear', 'maso', '上の<b>「魔装」</b>を選ぼう。'),
    at('gear', 'maso', '.masoslots', '<b>武器・防具・装飾を1つずつ</b>身につけられる。今までの装備の鍛錬とは別に、そのまま上乗せされる。'),
    at('gear', 'maso', '.masocard', '品の名前の前の印が質。<b>精 → 稀 → 秘 → 神</b>の順に強い。並んでいる能力を読んで、今の戦い方に合う物を選ぼう。'),
    act('gear', 'maso', '.masocard:not(.on) [data-k=masoequip]', '<b>まずは気になる品を装備</b>してみよう。いつでも付け替えられる。', { alt: '空いている枠には自動で装備する。より良い品が出たら「装備する」で入れ替えよう。' }),
    at('gear', 'maso', '[data-k=masoreroll]', '惜しい品は<b>引き直し</b>。魔装片を払って能力を1つ引き、今のままか入れ替えるかを選べる。', { alt: '惜しい品は「引き直し」で能力を1つ変えられる（唯一品は不可）。魔装片は分解で手に入る。' }),
    at('gear', 'maso', '.masokeeprow', '品が増えてきたら<b>自動分解</b>を設定しよう。迷う間は「全部残す」でよい。持てるのは30個まで（唯一品は別枠）。'),
    act('gear', 'maso', '[data-k=unitab]', '最後に<b>ここを押して</b>、唯一品の手配書を見てみよう。', { tap: true }),
    at('gear', 'maso', '#unilist li', '<b>条件の通りに挑み続けると手に入る</b>特別な品。次の挑戦の目標にしよう。') ] },
  { id: 'ken', at: 49.8, invite: true, label: '権能', title: '権能を宿す', tab: 'gear', when: (s) => Object.keys(s.kens).length > 0, steps: [
    tab('gear'), seg('gear', 'ken', '上の<b>「権能」</b>を選ぼう。'),
    at('gear', 'ken', '.kenslots', '権能は<b>常に効果を発揮する力</b>。この枠に宿らせる。'),
    at('gear', 'ken', '.kenlist', '<b>空いた枠があれば、まず好きな物を1つ</b>。付け替えは自由で、構成の保存もできる。') ] },
  { id: 'hidden', at: 49.9, invite: true, label: '秘境', title: '秘境へ向かう', tab: 'world', when: (s) => C.open(s) && Object.keys(s.found).length > 0, steps: [
    tab('world'), seg('world', 'hidden', '上の<b>「秘境」</b>を選ぼう。'),
    at('world', 'hidden', '#panel .item', '条件を満たすと見つかる隠れた土地。<b>主を倒すと特別な権能</b>が手に入る。') ] },
  { id: 'react', at: 50, invite: true, label: '状態の連鎖', title: '状態の連鎖', tab: 'grow', when: (s) => C.has(s, 'chain'), steps: [
    tab('grow'),
    at('grow', '', '#reactbox', '燃焼や毒などを帯びた敵に、組になる属性の技を当てると<b>反応</b>が起きる。'),
    act('grow', '', '[data-k=reactlist]', '<b>まずここを押して</b>組み合わせを見てみよう。', { tap: true }),
    at('grow', '', '#reactbox', '例えば<b>燃焼させてから風の技</b>。反応できる技は、戦闘画面で<b>金色</b>に光る。光ったら押すだけでいい。') ] },
  { id: 'crave', at: 53, invite: true, label: '繰り返し使命', title: '繰り返し使命', tab: 'world', when: (s) => C.has(s, 'crave') && !!s.tut.react && !!s.crave, steps: [
    tab('world'), seg('world', 'goal', '上の<b>「目標」</b>を選ぼう。'),
    at('world', 'goal', '#cravebox', '終わりのない<b>繰り返し使命</b>が加わった。戦いの中で満たすと<b>全能力が伸びて</b>次が現れる。'),
    at('world', 'goal', '[data-k=recrave]', '難しい時は<b>別の内容</b>に替えてよい。何度でも無料。') ] },
  { id: 'ripen', at: 57, invite: true, label: '力の熟成', title: '力の熟成', tab: 'skill', when: (s) => C.has(s, 'ripen') && !!s.tut.crave, need: (s) => !s.ripens && !s.ripening, steps: [
    tab('skill'),
    at('skill', 'list', '[data-k=ripen]', '技を一つ<b>手放して</b>熟成させられる。その間は使えないが、戦いを重ねると熟し、威力・速さ・反応のどれかを伸ばして戻る。<b>最初は、外しても困らない技</b>がおすすめ。') ] },
  { id: 'vow', at: 61, invite: true, label: '追想戦の誓約', title: '追想戦の誓約', tab: 'world', when: (s) => C.has(s, 'vow') && !!s.tut.ripen, need: (s) => !C.vowTotal(s), steps: [
    tab('world'), seg('world', 'map', '上の<b>「地図」</b>を選ぼう。'),
    at('world', 'map', '[data-k^=vow]', '<b>誓約戦</b>は、縛りと主の格を自分で選ぶ戦い。これまでの最高より重い誓いを果たすと全能力が伸びる。<b>最初は軽い縛りを1つ</b>から。', { extra: world }) ] },
];

/* 今までの「！」の案内を、手順つきに置き換える */
const gone = new Set(['fuse2', 'fuse3', ...COURSES.map((c) => c.id)]);
for (let i = T.STEPS.length - 1; i >= 0; i--) if (gone.has(T.STEPS[i].id)) T.STEPS.splice(i, 1);
T.STEPS.push(...COURSES.map((c) => ({ notice: true, ...c })));
T.COURSES = COURSES;
})();
