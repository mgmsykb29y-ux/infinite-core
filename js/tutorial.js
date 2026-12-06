/* 案内役。最初の一回だけ、その画面へ連れて行き、押す場所だけを光らせて教える */
(function () {
const C = window.CORE;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const q = (s) => document.querySelector(s);
function isGuard(id) { const k = id && C.SKILL[id]; return !!(k && (k.shield || (k.st && k.st[0] === 'stun'))); }
const hasGuard = (s) => s.slots.slice(0, C.slotCount(s)).some(isGuard);
const spare = (s) => Object.keys(s.skills).filter((id) => !s.slots.includes(id));
const spareGuard = (s) => spare(s).filter(isGuard).sort((a, b) => !!C.SKILL[b].shield - !!C.SKILL[a].shield)[0];
const pro = (s) => Object.values(s.skills).reduce((a, k) => a + k.pro, 0);
function giftSkill(s) {
  const id = Object.keys(s.skills).filter((i) => s.skills[i].lv < C.skillCap(s)).sort((a, b) => C.upgradeCost(s, a) - C.upgradeCost(s, b))[0];
  if (id) s.gold = Math.max(s.gold, C.upgradeCost(s, id));
}
function giftGear(s, kind) {
  const c = C.gearCost(s, kind);
  s.gold = Math.max(s.gold, c.gold); s.mats[c.mat] = Math.max(s.mats[c.mat], c.n);
}

/* tab: 自動で開く画面 / target: 光らせて、そこだけ押せる場所 / when: 出す条件
   snap+done: 操作が済んだかの判定 / ok: 読んで「次へ」を押す案内 / need: すでに覚えた人には出さない条件 */
const STEPS = [
  /* 手を引いて教える：最初の戦いと、勝つために要ること */
  { id: 'cast', urgent: true, title: 'スキルを放つ', tab: 'battle', target: '#skills .skill.ready.t-atk', when: (s, g) => g.enemy && g.enemy.hp > 0 && g.hero.hp > 0, need: (s) => s.totalKills < 20,
    text: '通常攻撃は自動。<b>ここを押して</b>スキルを放とう！', snap: pro, done: (s, g, b) => pro(s) > b, praise: 'その調子！光ったら何度でも撃てる' },
  { id: 'unequip', urgent: true, also: ['equip'], need: (s) => s.bossWins < 3, title: '守りを備える ①', tab: 'skill', target: (s) => `.equip [data-slot="${C.slotCount(s) - 1}"]`, when: (s, g) => !!spareGuard(s) && !hasGuard(s) && s.slots.slice(0, C.slotCount(s)).every(Boolean) && !g.bossMode && (g.bossReady() || s.deaths > 0),
    text: 'ボスの大技には<b class="c-def">守りのスキル</b>が必要。まず<b>ここを押して</b>枠を1つ空けよう。', done: (s) => hasGuard(s) || s.slots.slice(0, C.slotCount(s)).some((x) => !x) },
  { id: 'equip', chain: true, need: (s) => s.bossWins < 3, title: '守りを備える ②', tab: 'skill', target: (s) => `.skillcard[data-id="${spareGuard(s)}"] [data-k=equip]`, when: (s) => !!s.tut.unequip && !!spareGuard(s) && !hasGuard(s) && s.slots.slice(0, C.slotCount(s)).some((x) => !x),
    text: '<b class="c-def">この守りのスキル</b>を<b>ここで装備！</b>', done: (s) => hasGuard(s), praise: '準備完了！スキルは自由に入れ替えられる', back: true },
  { id: 'boss', urgent: true, title: 'ボスに挑む！', tab: 'battle', target: '#bossbtn:not(:disabled)', when: (s, g) => g.bossReady() && !g.bossMode, need: (s) => s.bossWins === 0,
    text: '番人を越えて、この地の主の前まで来た。<b>ここを押して</b>ボスに挑もう。負けても何も失わない。', done: (s, g) => g.bossMode },
  { id: 'charge', urgent: true, title: '守りで防ぐ', tab: 'battle', target: '#skills .skill.guard.ready', when: (s, g) => (!C.has(s, 'parry') || s.tut.parry) && g.bossMode && g.enemy && g.enemy.charge > 0,
    text: '赤いゲージは<b>大技の予告</b>。<b>今すぐここを押して</b>防げ！', done: (s, g) => !g.enemy || !(g.enemy.charge > 0) || g.hero.shield > 0, praise: '守りやひるみのスキルでも大技を防げる' },
  { id: 'alloc', title: '能力を割り振る', tab: 'grow', target: '[data-k=spread]', when: (s) => s.lv >= 3 && s.pts > 0 && !s.autoStat, need: (s) => s.lv < 25,
    text: 'レベルアップで<b>ポイント</b>を獲得！<b>ここを押して</b>能力に割り振ろう。', done: (s) => s.pts === 0, praise: '強くなった！力＝攻撃、体＝HP、守＝防御', back: true },
  { id: 'upskill', title: 'スキルを強化', tab: 'skill', target: '[data-k=upskill]:not(:disabled)', when: (s) => s.lv >= 4 && s.eliteWins >= 1, need: (s) => s.upgrades === 0, gift: giftSkill,
    text: '<b>魔晶</b>を使ってスキルを強くできる。<b>ここで強化！</b>', snap: (s) => s.upgrades, done: (s, g, b) => s.upgrades > b, praise: '威力アップ！Lv5ごとに再使用も早くなる', back: true },
  { id: 'weapon', title: '武器を鍛える', tab: 'gear', target: '[data-k=gear-weapon]:not(:disabled)', when: (s) => s.eliteWins >= 2 && s.gear.weapon < C.gearCap(s), need: (s) => s.gear.weapon === 0, gift: (s) => giftGear(s, 'weapon'),
    text: '敵の<b>素材</b>で装備を鍛える。材料は用意した。<b>武器をここで鍛える！</b>', snap: (s) => s.gear.weapon, done: (s, g, b) => s.gear.weapon > b, praise: '攻撃力アップ！防具や護符も同じように鍛えられる', back: true },
  /* 戦いの新しい操作：初めてその場面が来た時に出す */
  { id: 'eat', urgent: true, title: '喰らう', tab: 'battle', target: '#eatbtn', when: (s, g) => !!g.offer && !(g.enemy && g.enemy.charge > 0) && s.tut.cast, need: (s) => s.eats === 0,
    text: '倒した敵の力は<b>ここを押すと喰らえる</b>。少し成長し、運が良いと大成長やスキルも！押さなくても戦いは進むよ。', snap: (s) => s.eats, done: (s, g, b) => s.eats > b, praise: '喰らうほど強くなる' },
  { id: 'core', urgent: true, title: '弱点コアが光った！', tab: 'battle', target: '#corebtn', when: (s, g) => !!g.core, need: (s) => s.cores === 0,
    text: '敵の<b>弱点コア</b>だ。<b>ここを押して砕け！</b>体勢が崩れて追撃できる。逃しても損はない。', done: (s, g) => !g.core, snap: (s) => s.cores },
  { id: 'rush', urgent: true, title: '追撃のしかた', tab: 'battle', target: '#stage', ok: true, when: (s, g) => !!g.rush && g.rush.phase === 'slash' && !g.rush.auto, need: (s) => s.finishes === 0,
    text: '「次へ」の後、画面を<b>なぞって斬りまくれ</b>！<br>最後に出る<b>縮む輪が内側の丸に重なった時</b>に押すと<b>連携フィニッシュ</b>。<br>手間なら下の「追撃：オート」でおまかせもできる（成果は控えめ）。' },
  { id: 'burst', urgent: true, title: '魔核暴走！', tab: 'battle', target: '#burstbtn', when: (s, g) => g.canBurst(), need: (s) => s.bursts === 0,
    text: '<b>暴走ゲージ</b>が満ちた！<b>ここを押す</b>と魔物の大群を一掃し、大物に<b>魔核解放</b>！<br><b>画面の案内通りに指を動かすと参加</b>できます。型を選び、<b>弱点コア</b>を砕いて、なぞって斬り、輪で締めよう（押さなくても進み、報酬は同じ）。', snap: (s) => s.bursts, done: (s, g) => !!g.fever || s.bursts > 0, praise: 'これが魔核暴走！戦いと「喰らう」でまた溜まる' },
  { id: 'parry', urgent: true, title: '大技を見切れ！', tab: 'battle', target: '#parrybtn', when: (s, g) => g.canParry() && g.enemy.charge <= g.parryWindow() * .85, need: (s) => s.parries === 0,
    text: '敵の大技の直前、<b>今ここを押せば</b>攻撃を打ち消して大反撃！', done: (s, g) => !g.enemy || !(g.enemy.charge > 0), praise: '見事！ゲージが残りわずかになったら押そう' },
  /* 急がないもの：「！」で知らせ、見たい時に見る。at＝おおよその解放時期（新しいものを先に知らせる） */
  { id: 'types', notice: true, at: 0, label: 'スキルの色', title: 'スキルは色で見分ける', tab: 'skill', target: '.equip', ok: true, when: (s) => s.totalKills >= 3 && Object.keys(s.skills).length > 2, need: (s) => s.totalKills < 200,
    text: '敵を倒すと力を喰らって新スキルを習得。<br><b class="c-atk">赤＝攻撃</b>　<b class="c-def">青＝防御</b>　<b class="c-heal">緑＝回復</b><br><b class="c-sup">黄＝補助</b>　<b class="c-sp">紫＝特殊</b>' },
  { id: 'auto', notice: true, at: 0, label: 'おまかせ戦闘', title: 'おまかせ戦闘', tab: 'battle', target: '#autobtn', ok: true, when: (s) => s.tut.cast && s.totalKills >= 30, need: (s) => !s.autoSkill && s.totalKills < 300,
    text: 'ここを<b>ON</b>にするとスキルを自動で使う。使うかどうかは自由。' },
  { id: 'mission', notice: true, at: 1, label: '使命の報酬', title: '報酬を受け取る', tab: 'world', target: '#missions .quest.ready button, [data-k=goaltab][aria-pressed=false]', when: (s) => s.beaten[0] && Object.keys(C.MISSIONS).some((k) => C.mission(s, k).ready), need: (s) => Object.keys(s.missions).length === 0,
    text: '<b>使命</b>を達成すると報酬がもらえる。<b>ここで受け取ろう！</b>', snap: (s) => Object.values(s.missions).reduce((a, b) => a + b, 0), done: (s, g, b) => Object.values(s.missions).reduce((a, c) => a + c, 0) > b },
  { id: 'items', notice: true, at: 0, label: '道具袋', title: '道具を使う', tab: 'gear', target: '[data-k=itemstab]', when: (s) => s.unlocked >= 2 && Object.keys(s.items).length > 0, need: (s) => !s.itemsUsed,
    text: '<b>ここを押すと</b>、手に入れた道具を使える。経験の書や魔晶袋で、一気に強くなろう。', done: () => !!q('.item.tool') },
  { id: 'evolve', notice: true, at: 8, label: 'スキル進化', title: 'スキル進化', tab: 'skill', target: '[data-k=evolve]', when: (s) => Object.keys(s.skills).some((id) => C.canEvolve(s, id)), need: (s) => s.evolutions === 0,
    text: '条件を満たしたスキルは<b>進化</b>できる。階級が上がり、新しい効果が加わる。<b>ここで進化！</b>', snap: (s) => s.evolutions, done: (s, g, b) => s.evolutions > b },
  { id: 'bmat', notice: true, at: 11, label: '主の素材と武具', title: '主の力を武器と防具に', tab: 'gear', target: '[data-k=cresttab]', when: (s) => C.has(s, 'bmat') && Object.values(s.bmat).some((v) => v >= 5), need: (s) => !Object.keys(s.crest).length,
    text: '主を倒して集めた素材で、<b>主の力を宿した武器・防具</b>が作れる。<b>ここを押して見てみよう。</b>', done: () => !!q('.crestlist') },
  { id: 'fuse1', notice: true, at: 13, label: 'スキル融合', also: ['fuse2'], title: 'スキル融合 ①', tab: 'skill', target: '[data-k=fusetab]', when: (s) => C.has(s, 'fuse') && !!C.suggestFusion(s), need: (s) => s.fusions === 0,
    text: '2つのスキルを合わせて、新しいスキルを生み出せる。<b>ここで融合の画面へ。</b>', done: () => !!q('.reclist') },
  { id: 'fuse2', chain: true, title: 'スキル融合 ②', tab: 'skill', view: 'fuse', target: '[data-k=rec0]', when: (s) => s.tut.fuse1 && !!C.suggestFusion(s), need: (s) => s.fusions === 0,
    text: '<b>おすすめの3件</b>から、押すだけで融合できる。素材のスキルは失われない。<b>ここで融合！</b>', snap: (s) => s.fusions, done: (s, g, b) => s.fusions > b },
  { id: 'awaken', notice: true, at: 15, label: '覚醒', title: '覚醒の時', tab: 'grow', target: '#awakebox', when: (s) => C.canAwaken(s), need: (s) => s.awaken.n === 0,
    text: '魔核が目覚めようとしている。<b>3つの道から1つ</b>を選んで覚醒せよ！', snap: (s) => s.awaken.n, done: (s, g, b) => s.awaken.n > b },
  { id: 'recall', notice: true, at: 18, label: '追想戦', title: '追想戦', tab: 'world', target: '[data-k^=recall]', when: (s) => C.has(s, 'recall') && s.beaten.some(Boolean), need: (s) => !Object.keys(s.recall).length,
    text: '倒した主の<b>記憶と、縛りをつけて戦える</b>。操作はすべて手動。勝てば素材や結晶、主の過去が手に入る。', done: () => !!q('.rules') },
  { id: 'line', notice: true, at: 20, label: '異形の系譜', title: '異形の系譜', tab: 'grow', target: '[data-k=line-ryu]', when: (s) => C.has(s, 'line') && !s.line, need: (s) => !s.line,
    text: '主人公の進化の道が開いた。<b>竜・魔・天</b>から選ぶと姿が変わり、力と固有スキルを得る。最初は無料で、後で選び直せる。', ok: true },
  { id: 'blood', notice: true, at: 24, label: '血の属性', title: '血の属性', tab: 'skill', target: '.skillcard', when: (s) => C.has(s, 'blood') && Object.keys(s.skills).some((id) => C.SKILL[id].el === 'blood'),
    text: '新しい属性<b>血</b>が目覚めた。HPを払う代わりに強く、与えた傷から命を啜る。最初の技「血刃」を手に入れた。24エリア以降の魔物や賞金首からも得られる。', ok: true },
  { id: 'bounty', notice: true, at: 18, label: '賞金首', title: '賞金首の手配書', tab: 'world', target: '[data-k=bountytab]', when: (s) => C.has(s, 'bounty'), need: (s) => !Object.keys(s.bounty).length,
    text: '<b>ここを押すと</b>、固有の能力を持つ賞金首に挑める。倒すと固有スキルと<b>遺装</b>が手に入る。', done: () => !!q('[data-k=bounty]') },
  { id: 'mark', notice: true, at: 28, label: '魔核の刻印', title: 'スキルに刻印を刻む', tab: 'skill', target: '[data-k=markhead]', when: (s) => C.has(s, 'mark') && Object.keys(s.marks.have).length > 0, need: (s) => !Object.keys(s.marks.on).length,
    text: '<b>ここを押すと</b>、スキルに刻印を1つ刻んで性質を変えられる。付け替えは無料。番人・主・賞金首から新しい刻印が手に入る。', done: () => !!q('.markpick') },
  { id: 'regalia', notice: true, at: 18, label: '遺装', title: '遺装を身につける', tab: 'gear', target: '[data-k=masotab]', when: (s) => C.has(s, 'regalia'),
    text: '<b>ここを押すと</b>、強者が遺した装具を確認できる。2枠まで。<b>同じ組をそろえる</b>と特別な効果が出る。', done: () => !!q('.item.gearx') },
  { id: 'third', notice: true, at: 40, label: '第3進化', title: '第3進化：2つの道', tab: 'skill', target: '[data-k=thirdhead]', when: (s) => C.has(s, 'third') && Object.keys(s.skills).some((id) => C.thirdInfo(s, id)),
    text: '2回進化したスキル、覚醒スキル、天外級のスキルは、さらに<b>2つの道</b>のどちらかへ進化できる。道ごとの条件を満たそう。後から魔晶で切り替えられる。', ok: true },
  { id: 'trial', notice: true, at: 32, label: '高難易度の試練', title: '高難易度の試練', tab: 'world', target: '[data-k=trialtab]', when: (s) => C.trialsOpen(s), need: (s) => Object.keys(s.trials).length === 0,
    text: '<b>ここを押すと</b>、強大な試練の主に挑める。突破すると、常時効果の<b>権能</b>が手に入る。', done: () => !!q('.trial') },
  { id: 'strong', notice: true, at: 3, label: '強敵再戦', title: '主が強くなって戻る', tab: 'world', target: '[data-k^=strong], [data-k=maptab][aria-pressed=false]', ok: true, when: (s) => s.unlocked >= C.STRONG.from && s.beaten.some(Boolean), need: (s) => !C.strongCount(s),
    text: '倒した主が<b>特徴を一つ持って</b>戻ってきた。特徴に合わせて技を組み替えて挑もう。<b>初めて勝つと全能力が伸びる。</b>負けても失うものはない。' },
  { id: 'law', notice: true, at: 5, label: '土地の掟', title: '土地の掟', tab: 'battle', target: '#lawpill', ok: true, when: (s) => !C.isEndless(s) && !!C.lawOf(s.area),
    text: 'この土地には<b>掟</b>がある。▲の属性の技は強まり、▼の属性は弱まる。<b>「おまかせ装備」は掟も考えて</b>選んでくれる。' },
  /* 終盤：一つ覚えてから次を知らせる */
  { id: 'react', notice: true, at: 50, label: '状態の連鎖', title: '状態の連鎖', tab: 'grow', target: '#reactbox', ok: true, when: (s) => C.has(s, 'chain'),
    text: '燃焼や毒などを帯びた敵に、組になる属性の技を当てると<b>反応</b>が起きる。反応できる技は戦闘画面で<b>金色</b>に光る。組み合わせはこの一覧で確かめよう。' },
  { id: 'crave', notice: true, at: 53, label: '繰り返し使命', title: '繰り返し使命', tab: 'world', target: '#cravebox, [data-k=goaltab][aria-pressed=false]', ok: true, when: (s) => C.has(s, 'crave') && !!s.tut.react && !!s.crave,
    text: '「世界」の<b>目標</b>に、終わりのない<b>繰り返し使命</b>が加わった。達成するたび全能力が伸びる。難しければ別の内容に替えてもいい。' },
  { id: 'ripen', notice: true, at: 57, label: '力の熟成', title: '力の熟成', tab: 'skill', target: '[data-k=ripen]', ok: true, when: (s) => C.has(s, 'ripen') && !!s.tut.crave, need: (s) => !s.ripens && !s.ripening,
    text: '技を一つ<b>手放して</b>熟成させられる。その間は使えないが、戦いを重ねると熟し、性質を伸ばして取り戻せる。急がなくていい。' },
  { id: 'vow', notice: true, at: 61, label: '追想戦の誓約', title: '追想戦の誓約', tab: 'world', target: '[data-k^=vow]', ok: true, when: (s) => C.has(s, 'vow') && !!s.tut.ripen, need: (s) => !C.vowTotal(s),
    text: '倒した主に、<b>縛りと主の格を自分で選んで</b>挑める。これまでの最高より重い誓いを果たすたび、全能力が伸びる。' },
  { id: 'ken', notice: true, at: 32, label: '権能', title: '権能を宿す', tab: 'gear', target: '[data-k=kentab]', when: (s) => Object.keys(s.kens).length > 0,
    text: '手に入れた<b>権能</b>は常に効果を発揮する。<b>ここを押して</b>付け替えや構成の保存ができる。', done: () => !!q('.kenlist') },
];

/* 案内が続けて出ないように、次の案内まで間をあける */
const GAP = 25000;
/* 戦いの最中にだけ意味がある案内。他の案内より先に出す */
const COMBAT = ['parry', 'charge', 'core', 'rush', 'eat', 'burst'];
let lastEnd = -GAP, cur = null, layer = null, base = 0, missing = 0, replay = false;
function clear() { if (layer) layer.root.remove(); layer = null; missing = 0; }
function build(ctx) {
  const root = el('div', 'tut'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', cur.title);
  const shades = [0, 1, 2, 3].map(() => el('div', 'shade'));
  const ring = el('div', 'ring'), hand = el('div', 'hand', cur.ok ? '' : 'ここ！'), tip = el('div', 'tip');
  const block = el('div', 'block'); block.hidden = !cur.ok;
  const row = el('div', 'tiprow');
  const skip = el('button', 'quiet', '省略'); skip.onclick = () => finish(ctx, false);
  row.append(skip);
  if (cur.ok) { const n = el('button', 'primary', '次へ'); n.onclick = () => finish(ctx, false); row.append(n); }
  tip.append(el('h3', '', cur.title), el('p', '', cur.text), row);
  root.append(...shades, ring, block, hand, tip); document.body.append(root);
  layer = { root, shades, ring, hand, tip, block };
}
function place(target) {
  const r = target.getBoundingClientRect(), W = innerWidth, H = innerHeight, p = 5;
  const x = Math.max(0, r.left - p), y = Math.max(0, r.top - p), x2 = Math.min(W, r.right + p), y2 = Math.min(H, r.bottom + p);
  const box = (e, l, t, w, h) => Object.assign(e.style, { left: l + 'px', top: t + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, h) + 'px' });
  const [a, b, c, d] = layer.shades;
  box(a, 0, 0, W, y); box(b, 0, y2, W, H - y2); box(c, 0, y, x, y2 - y); box(d, x2, y, W - x2, y2 - y);
  box(layer.ring, x, y, x2 - x, y2 - y); box(layer.block, x, y, x2 - x, y2 - y);
  const above = (y + y2) / 2 > H * .5;
  layer.hand.classList.toggle('above', above);
  layer.hand.style.left = Math.min(W - 40, Math.max(40, (x + x2) / 2)) + 'px';
  layer.hand.style.top = (above ? y - 6 : y2 + 6) + 'px';
  const gap = cur.ok ? 12 : 44;
  Object.assign(layer.tip.style, above ? { top: 'auto', bottom: Math.min(H - y + gap, H - layer.tip.offsetHeight - 8) + 'px' } : { bottom: 'auto', top: Math.min(y2 + gap, H - layer.tip.offsetHeight - 8) + 'px' });
}
function finish(ctx, success) {
  const step = cur; ctx.state.tut[step.id] = 1; if (!success && step.also) step.also.forEach((id) => (ctx.state.tut[id] = 1)); cur = null; clear(); lastEnd = performance.now(); ctx.save();
  if (success && step.praise) ctx.praise(step.praise);
  if (success && step.back) ctx.go('battle');
  ctx.refresh();
}
/* ---------- 手順つきの案内 ---------- */
let idx = 0;
const shown = (sel) => (sel ? [...document.querySelectorAll(sel)].find((e) => !e.disabled && e.getBoundingClientRect().width) : null);
function stepLayer(ctx, sub, target) {
  const root = el('div', 'tut course' + (target ? '' : ' lost')); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', cur.title);
  const shades = [0, 1, 2, 3].map(() => el('div', 'shade'));
  const press = !!(target && (sub.tap || sub.act));
  const ring = el('div', 'ring'), hand = el('div', 'hand', press ? 'ここ！' : ''), tip = el('div', 'tip');
  const block = el('div', 'block'); block.hidden = press;
  const row = el('div', 'tiprow');
  const skip = el('button', 'quiet', '案内を閉じる'); skip.dataset.k = 'tutskip'; skip.onclick = () => finish(ctx, false); row.append(skip);
  /* 押して進む手順でも、押す場所がない時は「次へ」で先に進める */
  if (!target || !sub.tap) { const n = el('button', press ? '' : 'primary', idx === cur.steps.length - 1 ? '完了' : '次へ'); n.dataset.k = 'tutnext'; n.onclick = () => advance(ctx); row.append(n); }
  tip.append(el('h3', '', `${cur.title}<small>${idx + 1}／${cur.steps.length}</small>`), el('p', '', target ? sub.text : sub.alt || sub.text), row);
  root.append(...shades, ring, block, hand, tip); document.body.append(root);
  layer = { root, shades, ring, hand, tip, block, target, press, ctx };
}
function advance(ctx) {
  if (!cur || !cur.steps) return;
  idx++; clear();
  if (idx >= cur.steps.length) return finish(ctx, true);
}
document.addEventListener('click', (ev) => {
  if (!cur || !cur.steps || !layer || !layer.press || !layer.target) return;
  if (!layer.target.contains(ev.target)) return;
  const mine = cur, at = idx, ctx = layer.ctx;
  setTimeout(() => { if (cur === mine && idx === at) advance(ctx); }, 60);
}, true);
function course(ctx) {
  const sub = cur.steps[idx], s = ctx.state;
  if (sub.tabbtn && ctx.tab === sub.tabbtn) return advance(ctx);
  if (!layer) {
    if (sub.tab) ctx.go(sub.tab, sub.view, sub.extra ? sub.extra(s) : {}); else ctx.refresh();
    if (missing === 0) { const t = shown(sub.sel); if (t && sub.tab) t.scrollIntoView({ block: 'center' }); }
  } else if (sub.tab && ctx.tab !== sub.tab) { clear(); return; }
  const target = shown(sub.sel);
  /* 画面の描き直しを少し待ってから、押す場所がなければ説明だけにする */
  if (!target && !(layer && !layer.target)) { if (++missing < 4) { if (layer) layer.root.hidden = true; return; } }
  if (!layer || !!layer.target !== !!target) {
    if (layer) layer.root.remove();
    layer = null;
    if (target && sub.tab) target.scrollIntoView({ block: 'center' });
    stepLayer(ctx, sub, target); missing = 0;
  }
  layer.target = target; layer.root.hidden = false;
  if (!target) return;
  if (sub.tab && sub.tab !== 'battle') { const r = target.getBoundingClientRect(); if (r.top < 40 || (r.bottom > innerHeight - 60 && r.height < innerHeight * .6)) target.scrollIntoView({ block: 'center' }); }
  place(target);
}
/* 新しくできるようになった時は、一度だけ「案内を見る？」と声をかける */
function invite(ctx) {
  const s = ctx.state, g = ctx.game;
  if (!ctx.invite || ctx.tab !== 'battle' || g.bossMode || g.rush || g.core || performance.now() - lastEnd < GAP) return;
  const x = T.pendingAll(s, g).filter((y) => y.invite && !s.tut['i_' + y.id]).sort((a, b) => a.at - b.at)[0];
  if (!x) return;
  s.tut['i_' + x.id] = 1; lastEnd = performance.now(); ctx.save(); ctx.invite(x);
}

const T = {
  get paused() { return !!(cur && layer && !layer.root.hidden); },
  get current() { return cur && cur.id; },
  get active() { return !!cur; },
  reset() { cur = null; idx = 0; clear(); },
  get step() { return cur && cur.steps ? idx : -1; },
  replay() { replay = true; lastEnd = -GAP; T.reset(); },
  /* 通知で知らせる案内のうち、いま見られるもの。新しく解放されたものほど先 */
  pendingAll(s, g) { if (s.tutOff || cur) return []; return STEPS.filter((x) => x.notice && !s.tut[x.id] && (replay || !x.need || x.need(s)) && x.when(s, g)).sort((a, b) => b.at - a.at); },
  pending(s, g, tab) { return T.pendingAll(s, g).find((x) => !tab || x.tab === tab) || null; },
  begin(id, s) { const x = STEPS.find((y) => y.id === id); if (!x) return; clear(); cur = x; idx = 0; missing = 0; base = x.snap ? x.snap(s) : 0; },
  /* ctx: {state, game, tab, busy, save, refresh, go, praise, prepare} */
  update(ctx) {
    const s = ctx.state, g = ctx.game;
    if (s.tutOff) return T.reset();
    if (ctx.busy) { if (layer) layer.root.hidden = true; return; }
    if (cur && cur.steps) return course(ctx);
    /* 戦いの操作は、戦闘画面を見ている時に割り込ませる（他の画面を読んでいる時は連れ戻さない） */
    if (ctx.tab === 'battle' && !(cur && COMBAT.includes(cur.id))) for (const id of COMBAT) { const u = STEPS.find((x) => x.id === id), t = q(u.target); if (!s.tut[id] && (replay || !u.need || u.need(s)) && u.when(s, g) && t && !t.hidden) { clear(); cur = u; base = u.snap ? u.snap(s) : 0; break; } }
    if (!cur) {
      for (const x of STEPS) {
        if (s.tut[x.id] || !x.when(s, g)) continue;
        if (!replay && x.need && !x.need(s)) { s.tut[x.id] = 1; continue; }
        if (x.notice || (!x.urgent && !x.chain && performance.now() - lastEnd < GAP)) continue;
        /* 新しい案内は戦闘画面から始める。強くなる操作は、ボス戦や追撃の最中には始めない */
        if (!x.chain && x.id !== 'cast' && ctx.tab !== 'battle') continue;
        if (!x.chain && !x.urgent && (g.bossMode || g.rush || g.core)) continue;
        if (x.tab === 'battle' && COMBAT.includes(x.id) && (!q(x.target) || q(x.target).hidden)) continue;
        cur = x; break;
      }
      if (!cur) return invite(ctx);
      if (cur.gift) cur.gift(s);
      base = cur.snap ? cur.snap(s) : 0;
    }
    if (cur.done && layer && cur.done(s, g, base)) return finish(ctx, true);
    if (!layer) {
      if (ctx.tab !== cur.tab) ctx.go(cur.tab); else ctx.refresh();
      ctx.prepare(cur);
    } else if (ctx.tab !== cur.tab) ctx.go(cur.tab);
    const sel = typeof cur.target === 'function' ? cur.target(s) : cur.target, target = q(sel);
    /* 押す場所が見つからないときは、固まらないように引っ込める */
    if (!target || !target.getBoundingClientRect().width) { if (layer) layer.root.hidden = true; if (++missing > 8 || !cur.when(s, g)) { cur = null; clear(); } return; }
    missing = 0;
    const fresh = !layer;
    if (fresh) build(ctx);
    layer.root.hidden = false;
    if (cur.tab !== 'battle') { const r = target.getBoundingClientRect(); if (fresh || r.top < 60 || r.bottom > innerHeight - 60) target.scrollIntoView({ block: 'center' }); }
    place(target);
  },
  STEPS,
};
window.TUTORIAL = T;
})();
