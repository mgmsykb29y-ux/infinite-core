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
  { id: 'cast', urgent: true, title: 'スキルを放つ', tab: 'battle', target: '#skills .skill.ready.t-atk', when: (s, g) => g.enemy && g.enemy.hp > 0 && g.hero.hp > 0, need: (s) => s.totalKills < 20,
    text: '通常攻撃は自動。<b>ここを押して</b>スキルを放とう！', snap: pro, done: (s, g, b) => pro(s) > b, praise: 'その調子！光ったら何度でも撃てる' },
  { id: 'alloc', title: '能力を割り振る', tab: 'grow', target: '[data-k=spread]', when: (s) => s.lv >= 3 && s.pts > 0 && !s.autoStat, need: (s) => s.lv < 25,
    text: 'レベルアップで<b>ポイント</b>を獲得！<b>ここを押して</b>能力に割り振ろう。', done: (s) => s.pts === 0, praise: '強くなった！力＝攻撃、体＝HP、守＝防御', back: true },
  { id: 'upskill', title: 'スキルを強化', tab: 'skill', target: '[data-k=upskill]:not(:disabled)', when: (s) => s.lv >= 4, need: (s) => s.upgrades === 0, gift: giftSkill,
    text: '<b>魔晶</b>を使ってスキルを強くできる。<b>ここで強化！</b>', snap: (s) => s.upgrades, done: (s, g, b) => s.upgrades > b, praise: '威力アップ！Lv5ごとに再使用も早くなる', back: true },
  { id: 'weapon', title: '武器を鍛える', tab: 'gear', target: '[data-k=gear-weapon]:not(:disabled)', when: (s) => s.totalKills >= 12 && s.gear.weapon < C.gearCap(s), need: (s) => s.gear.weapon === 0, gift: (s) => giftGear(s, 'weapon'),
    text: '敵の<b>素材</b>で装備を鍛える。材料は用意した。<b>武器をここで鍛える！</b>', snap: (s) => s.gear.weapon, done: (s, g, b) => s.gear.weapon > b, praise: '攻撃力アップ！' },
  { id: 'armor', chain: true, title: '防具を鍛える', tab: 'gear', target: '[data-k=gear-armor]:not(:disabled)', when: (s) => s.tut.weapon && s.gear.armor < C.gearCap(s), need: (s) => s.gear.armor === 0, gift: (s) => giftGear(s, 'armor'),
    text: '次は<b>防具</b>。HPと防御が上がる。<b>ここで鍛える！</b>', snap: (s) => s.gear.armor, done: (s, g, b) => s.gear.armor > b, praise: '守りが固くなった！', back: true },
  { id: 'unequip', title: '守りを備える ①', tab: 'skill', target: (s) => `.equip [data-slot="${C.slotCount(s) - 1}"]`, when: (s) => !!spareGuard(s) && !hasGuard(s) && s.slots.slice(0, C.slotCount(s)).every(Boolean) && s.lv >= 4,
    text: 'ボスの大技には<b class="c-def">守りのスキル</b>が必要。まず<b>ここを押して</b>枠を1つ空けよう。', done: (s) => hasGuard(s) || s.slots.slice(0, C.slotCount(s)).some((x) => !x) },
  { id: 'equip', chain: true, title: '守りを備える ②', tab: 'skill', target: (s) => `.skillcard[data-id="${spareGuard(s)}"] [data-k=equip]`, when: (s) => !!spareGuard(s) && !hasGuard(s) && s.slots.slice(0, C.slotCount(s)).some((x) => !x) && s.lv >= 4,
    text: '<b class="c-def">この守りのスキル</b>を<b>ここで装備！</b>', done: (s) => hasGuard(s), praise: '準備完了！スキルは自由に入れ替えられる', back: true },
  { id: 'burst', title: '魔核解放！', tab: 'battle', target: '#burstbtn', when: (s, g) => g.canBurst(), need: (s) => s.bursts === 0,
    text: '戦うと<b>魔核ゲージ</b>が溜まる。満タンになったら<b>ここを押して</b>力を解き放て！8秒間、大幅に強くなる。', snap: (s) => s.bursts, done: (s, g, b) => s.bursts > b, praise: '解放中は攻撃もスキルの回転も跳ね上がる' },
  { id: 'core', urgent: true, title: '弱点コアが光った！', tab: 'battle', target: '#corebtn', when: (s, g) => !!g.core, need: (s) => s.cores === 0,
    text: '敵の<b>弱点コア</b>だ。<b>ここを押して砕け！</b>体勢が崩れて追撃できる。逃しても損はない。', done: (s, g) => !g.core, snap: (s) => s.cores },
  { id: 'rush', urgent: true, title: '追撃のしかた', tab: 'battle', target: '#stage', ok: true, when: (s, g) => !!g.rush && g.rush.phase === 'slash' && !g.rush.auto, need: (s) => s.finishes === 0,
    text: '「次へ」の後、画面を<b>なぞって斬りまくれ</b>！<br>最後に出る<b>縮む輪が内側の丸に重なった時</b>に押すと<b>連携フィニッシュ</b>。<br>手間なら下の「追撃：オート」でおまかせもできる（成果は控えめ）。' },
  { id: 'eat', title: '喰らう', tab: 'battle', target: '#eatbtn', when: (s, g) => !!g.offer && !(g.enemy && g.enemy.charge > 0) && s.tut.cast, need: (s) => s.eats === 0,
    text: '倒した敵の力は<b>ここを押すと喰らえる</b>。少し成長し、運が良いと大成長やスキルも！押さなくても戦いは進むよ。', snap: (s) => s.eats, done: (s, g, b) => s.eats > b, praise: '喰らうほど強くなる' },
  { id: 'evolve', notice: true, label: 'スキル進化', title: 'スキル進化', tab: 'skill', target: '[data-k=evolve]', when: (s) => Object.keys(s.skills).some((id) => C.canEvolve(s, id)), need: (s) => s.evolutions === 0,
    text: '条件を満たしたスキルは<b>進化</b>できる。階級が上がり、新しい効果が加わる。<b>ここで進化！</b>', snap: (s) => s.evolutions, done: (s, g, b) => s.evolutions > b },
  { id: 'fuse1', notice: true, label: 'スキル融合', also: ['fuse2', 'fuse3'], title: 'スキル融合 ①', tab: 'skill', target: '[data-k=fusetab]', when: (s) => C.has(s, 'fuse') && !!C.suggestFusion(s), need: (s) => s.fusions === 0,
    text: '2つのスキルを合わせて、新しいスキルを生み出せる。<b>ここで融合の画面へ。</b>', done: () => !!q('[data-k=suggest]') },
  { id: 'fuse2', chain: true, title: 'スキル融合 ②', tab: 'skill', view: 'fuse', target: '[data-k=suggest]', when: (s) => s.tut.fuse1 && !!C.suggestFusion(s), need: (s) => s.fusions === 0,
    text: 'まずは<b>おすすめ</b>を選んでみよう。', done: () => !!q('[data-k=fuse]') },
  { id: 'fuse3', chain: true, title: 'スキル融合 ③', tab: 'skill', view: 'fuse', target: '[data-k=fuse]:not(:disabled)', when: (s) => s.tut.fuse2 && !!q('[data-k=fuse]:not(:disabled)'), need: (s) => s.fusions === 0,
    text: '素材のスキルは失われない。<b>ここで融合！</b>', snap: (s) => s.fusions, done: (s, g, b) => s.fusions > b },
  { id: 'craft', notice: true, label: '核具の製作', title: '核具を作る', tab: 'gear', target: '[data-k=craft]:not(:disabled)', when: (s) => C.RELICS.some((r) => C.canCraft(s, r.id)), need: (s) => Object.keys(s.relics).length === 0,
    text: '素材から、特別な効果を持つ<b>核具</b>を作れる。<b>ここで製作！</b>', snap: (s) => Object.keys(s.relics).length, done: (s, g, b) => Object.keys(s.relics).length > b, praise: '装着した。装備タブで付け替えできる', back: true },
  { id: 'awaken', notice: true, label: '覚醒', title: '覚醒の時', tab: 'grow', target: '#awakebox', when: (s) => C.canAwaken(s), need: (s) => s.awaken.n === 0,
    text: '魔核が目覚めようとしている。<b>3つの道から1つ</b>を選んで覚醒せよ！', snap: (s) => s.awaken.n, done: (s, g, b) => s.awaken.n > b },
  { id: 'bmat', notice: true, label: '主の素材と武具', title: '主の力を武器と防具に', tab: 'gear', target: '[data-k=cresttab]', when: (s) => C.has(s, 'bmat') && Object.values(s.bmat).some((v) => v >= 5), need: (s) => !Object.keys(s.crest).length,
    text: '主を倒して集めた素材で、<b>主の力を宿した武器・防具</b>が作れる。<b>ここを押して見てみよう。</b>', done: () => !!q('.crestlist') },
  { id: 'recall', notice: true, label: '追想戦', title: '追想戦', tab: 'world', target: '[data-k^=recall]', when: (s) => C.has(s, 'recall') && !!q('[data-k^=recall]'), need: (s) => !Object.keys(s.recall).length,
    text: '倒した主の<b>記憶と、縛りをつけて戦える</b>。操作はすべて手動。勝てば素材や結晶、主の過去が手に入る。', done: () => !!q('.rules') },
  { id: 'dex', notice: true, label: 'スキル図鑑', title: 'スキル図鑑', tab: 'book', target: '[data-k=dextab]', when: (s) => s.unlocked >= 3,
    text: '<b>ここを押すと</b>、全スキルの入手先や進化先を調べられる。次に狙う力を探そう。', done: () => !!q('.dex') },
  { id: 'stance', notice: true, label: '構え', title: '構えを切り替える', tab: 'battle', target: '#stancebtn', when: (s) => C.has(s, 'stance'), need: (s) => s.stances === 0,
    text: '<b>ここを押すと構えが変わる</b>。猛攻・守勢・迅雷、そして状況で自動で切り替える「おまかせ」。', snap: (s) => s.stances, done: (s, g, b) => s.stances > b, praise: '敵の大技には守勢、追撃には迅雷が有利' },
  { id: 'line', notice: true, label: '異形の系譜', title: '異形の系譜', tab: 'grow', target: '[data-k=line-ryu]', when: (s) => C.has(s, 'line') && !s.line, need: (s) => !s.line,
    text: '主人公の進化の道が開いた。<b>竜・魔・天</b>から選ぶと姿が変わり、力と固有スキルを得る。最初は無料で、後で選び直せる。', ok: true },
  { id: 'bounty', notice: true, label: '賞金首', title: '賞金首の手配書', tab: 'world', target: '[data-k=bountytab]', when: (s) => C.has(s, 'bounty'), need: (s) => !Object.keys(s.bounty).length,
    text: '<b>ここを押すと</b>、固有の能力を持つ賞金首に挑める。倒すと固有スキルと<b>遺装</b>が手に入る。', done: () => !!q('[data-k=bounty]') },
  { id: 'regalia', notice: true, label: '遺装', title: '遺装を身につける', tab: 'gear', target: '[data-k=regaliatab]', when: (s) => C.has(s, 'regalia'),
    text: '<b>ここを押すと</b>、強者が遺した装具を確認できる。2枠まで。<b>同じ組をそろえる</b>と特別な効果が出る。', done: () => !!q('.item.gearx') },
  { id: 'third', notice: true, label: '第3進化', title: '第3進化：2つの道', tab: 'skill', target: '[data-k=thirdhead]', when: (s) => C.has(s, 'third') && Object.keys(s.skills).some((id) => C.thirdInfo(s, id)),
    text: '2回進化したスキルと覚醒スキルは、さらに<b>2つの道</b>のどちらかへ進化できる。道ごとの条件を満たそう。後から魔晶で切り替えられる。', ok: true },
  { id: 'items', notice: true, label: '道具袋', title: '道具を使う', tab: 'gear', target: '[data-k=itemstab]', when: (s) => s.unlocked >= 2 && Object.keys(s.items).length > 0, need: (s) => !s.itemsUsed,
    text: '<b>ここを押すと</b>、手に入れた道具を使える。経験の書や魔晶袋で、一気に強くなろう。', done: () => !!q('.item.tool') },
  { id: 'blood', notice: true, label: '血の属性', title: '血の属性', tab: 'skill', target: '.skillcard', when: (s) => C.has(s, 'blood') && Object.keys(s.skills).some((id) => C.SKILL[id].el === 'blood'),
    text: '新しい属性<b>血</b>が目覚めた。HPを払う代わりに強く、与えた傷から命を啜る。最初の技「血刃」を手に入れた。24エリア以降の魔物や賞金首からも得られる。', ok: true },
  { id: 'mark', notice: true, label: '魔核の刻印', title: 'スキルに刻印を刻む', tab: 'skill', target: '[data-k=markhead]', when: (s) => C.has(s, 'mark') && Object.keys(s.marks.have).length > 0, need: (s) => !Object.keys(s.marks.on).length,
    text: '<b>ここを押すと</b>、スキルに刻印を1つ刻んで性質を変えられる。付け替えは無料。番人・主・賞金首から新しい刻印が手に入る。', done: () => !!q('.markpick') },
  { id: 'trial', notice: true, label: '第3段階の試練', title: '高難易度の試練', tab: 'world', target: '[data-k=trialtab]', when: (s) => C.open(s), need: (s) => Object.keys(s.trials).length === 0,
    text: '<b>ここを押すと</b>、強大な試練の主に挑める。突破すると、常時効果の<b>権能</b>が手に入る。', done: () => !!q('.trial') },
  { id: 'ken', notice: true, label: '権能', title: '権能を宿す', tab: 'gear', target: '[data-k=kentab]', when: (s) => Object.keys(s.kens).length > 0,
    text: '手に入れた<b>権能</b>は常に効果を発揮する。<b>ここを押して</b>付け替えや構成の保存ができる。', done: () => !!q('.kenlist') },
  { id: 'types', title: 'スキルは色で見分ける', tab: 'battle', target: '#skills', ok: true, when: (s) => s.tut.cast && s.totalKills >= 3 && Object.keys(s.skills).length > 2, need: (s) => s.totalKills < 40,
    text: '敵を倒すと力を喰らって新スキルを習得。<br><b class="c-atk">赤＝攻撃</b>　<b class="c-def">青＝防御</b>　<b class="c-heal">緑＝回復</b><br><b class="c-sup">黄＝補助</b>　<b class="c-sp">紫＝特殊</b>' },
  { id: 'elite', title: '番人が現れた！', tab: 'battle', target: '#goalbox', ok: true, when: (s, g) => g.enemy && g.enemy.elite, need: (s) => s.eliteWins === 0,
    text: '各地は3つの区に分かれ、区の終わりに<b>番人</b>がいる。負けても失うものはない。' },
  { id: 'auto', title: 'おまかせ戦闘', tab: 'battle', target: '#autobtn', ok: true, when: (s) => s.tut.cast && s.totalKills >= 8, need: (s) => !s.autoSkill && s.totalKills < 60,
    text: 'ここを<b>ON</b>にするとスキルを自動で使う。使うかどうかは自由。' },
  { id: 'boss', urgent: true, title: 'ボスに挑む！', tab: 'battle', target: '#bossbtn:not(:disabled)', when: (s, g) => g.bossReady() && !g.bossMode, need: (s) => s.bossWins === 0,
    text: '討伐完了！<b>ここを押して</b>ボスに挑もう。', done: (s, g) => g.bossMode },
  { id: 'parry', urgent: true, title: '大技を見切れ！', tab: 'battle', target: '#parrybtn', when: (s, g) => g.canParry() && g.enemy.charge <= g.parryWindow() * .85, need: (s) => s.parries === 0,
    text: '敵の大技の直前、<b>今ここを押せば</b>攻撃を打ち消して大反撃！', done: (s, g) => !g.enemy || !(g.enemy.charge > 0), praise: '見事！ゲージが残りわずかになったら押そう' },
  { id: 'charge', urgent: true, title: '守りで防ぐ', tab: 'battle', target: '#skills .skill.guard.ready', when: (s, g) => (!C.has(s, 'parry') || s.tut.parry) && g.bossMode && g.enemy && g.enemy.charge > 0,
    text: '赤いゲージは<b>大技の予告</b>。<b>今すぐここを押して</b>防げ！', done: (s, g) => !g.enemy || !(g.enemy.charge > 0) || g.hero.shield > 0, praise: '守りやひるみのスキルでも大技を防げる' },
  { id: 'mission', title: '報酬を受け取る', tab: 'world', target: '#missions .quest.ready button', when: (s) => s.beaten[0] && Object.keys(C.MISSIONS).some((k) => C.mission(s, k).ready), need: (s) => s.unlocked <= 1,
    text: '<b>使命</b>を達成すると報酬がもらえる。<b>ここで受け取ろう！</b>', snap: (s) => Object.values(s.missions).reduce((a, b) => a + b, 0), done: (s, g, b) => Object.values(s.missions).reduce((a, c) => a + c, 0) > b },
  { id: 'travel', chain: true, title: '次の土地へ', tab: 'world', target: '.item.area[data-area="1"] button.primary', when: (s) => s.tut.mission && s.area === 0 && s.unlocked >= 1, need: (s) => s.unlocked <= 1,
    text: '新しい土地が解放された。<b>ここを押して</b>先へ進もう！', done: (s) => s.area > 0 },
];

/* 案内が続けて出ないように、次の案内まで間をあける */
const GAP = 60000;
let lastEnd = -GAP, cur = null, layer = null, base = 0, shownTab = '', missing = 0, replay = false;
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
const T = {
  get paused() { return !!(cur && layer && !layer.root.hidden); },
  get current() { return cur && cur.id; },
  reset() { cur = null; clear(); },
  replay() { replay = true; lastEnd = -GAP; T.reset(); },
  /* 通知で知らせる案内のうち、いま見られるもの（一度に1つ） */
  pending(s, g) { if (s.tutOff || cur) return null; return STEPS.find((x) => x.notice && !s.tut[x.id] && (replay || !x.need || x.need(s)) && x.when(s, g)) || null; },
  begin(id, s) { const x = STEPS.find((y) => y.id === id); if (!x) return; clear(); cur = x; base = x.snap ? x.snap(s) : 0; },
  /* ctx: {state, game, tab, busy, save, refresh, go, praise, prepare} */
  update(ctx) {
    const s = ctx.state, g = ctx.game;
    if (s.tutOff) return T.reset();
    if (ctx.busy) { if (layer) layer.root.hidden = true; return; }
    /* 大技の案内は割り込ませる */
    for (const id of ['parry', 'charge', 'core', 'rush']) { const u = STEPS.find((x) => x.id === id); if (!s.tut[id] && cur !== u && (replay || !u.need || u.need(s)) && u.when(s, g) && q(u.target) && !q(u.target).hidden) { cur = null; clear(); cur = u; base = u.snap ? u.snap(s) : 0; break; } }
    if (!cur) {
      for (const x of STEPS) {
        if (s.tut[x.id] || !x.when(s, g)) continue;
        if (!replay && x.need && !x.need(s)) { s.tut[x.id] = 1; continue; }
        if (x.notice || (!x.urgent && !x.chain && performance.now() - lastEnd < GAP)) continue;
        if (x.tab === 'battle' && (x.id === 'charge' || x.id === 'parry' || x.id === 'eat' || x.id === 'burst') && (!q(x.target) || q(x.target).hidden)) continue;
        cur = x; break;
      }
      if (!cur) return;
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
