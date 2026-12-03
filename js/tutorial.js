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
  { id: 'cast', title: 'スキルを放つ', tab: 'battle', target: '#skills .skill.ready.t-atk', when: (s, g) => g.enemy && g.enemy.hp > 0 && g.hero.hp > 0, need: (s) => s.totalKills < 20,
    text: '通常攻撃は自動。<b>ここを押して</b>スキルを放とう！', snap: pro, done: (s, g, b) => pro(s) > b, praise: 'その調子！光ったら何度でも撃てる' },
  { id: 'alloc', title: '能力を割り振る', tab: 'grow', target: '[data-k=spread]', when: (s) => s.lv >= 3 && s.pts > 0 && !s.autoStat, need: (s) => s.lv < 25,
    text: 'レベルアップで<b>ポイント</b>を獲得！<b>ここを押して</b>能力に割り振ろう。', done: (s) => s.pts === 0, praise: '強くなった！力＝攻撃、体＝HP、守＝防御', back: true },
  { id: 'upskill', title: 'スキルを強化', tab: 'skill', target: '[data-k=upskill]:not(:disabled)', when: (s) => s.lv >= 4, need: (s) => s.upgrades === 0, gift: giftSkill,
    text: '<b>魔晶</b>を使ってスキルを強くできる。<b>ここで強化！</b>', snap: (s) => s.upgrades, done: (s, g, b) => s.upgrades > b, praise: '威力アップ！Lv5ごとに再使用も早くなる', back: true },
  { id: 'weapon', title: '武器を鍛える', tab: 'gear', target: '[data-k=gear-weapon]:not(:disabled)', when: (s) => s.totalKills >= 12 && s.gear.weapon < C.gearCap(s), need: (s) => s.gear.weapon === 0, gift: (s) => giftGear(s, 'weapon'),
    text: '敵の<b>素材</b>で装備を鍛える。材料は用意した。<b>武器をここで鍛える！</b>', snap: (s) => s.gear.weapon, done: (s, g, b) => s.gear.weapon > b, praise: '攻撃力アップ！' },
  { id: 'armor', title: '防具を鍛える', tab: 'gear', target: '[data-k=gear-armor]:not(:disabled)', when: (s) => s.tut.weapon && s.gear.armor < C.gearCap(s), need: (s) => s.gear.armor === 0, gift: (s) => giftGear(s, 'armor'),
    text: '次は<b>防具</b>。HPと防御が上がる。<b>ここで鍛える！</b>', snap: (s) => s.gear.armor, done: (s, g, b) => s.gear.armor > b, praise: '守りが固くなった！', back: true },
  { id: 'unequip', title: '守りを備える ①', tab: 'skill', target: (s) => `.equip [data-slot="${C.slotCount(s) - 1}"]`, when: (s) => !!spareGuard(s) && !hasGuard(s) && s.slots.slice(0, C.slotCount(s)).every(Boolean) && s.lv >= 4,
    text: 'ボスの大技には<b class="c-def">守りのスキル</b>が必要。まず<b>ここを押して</b>枠を1つ空けよう。', done: (s) => hasGuard(s) || s.slots.slice(0, C.slotCount(s)).some((x) => !x) },
  { id: 'equip', title: '守りを備える ②', tab: 'skill', target: (s) => `.skillcard[data-id="${spareGuard(s)}"] [data-k=equip]`, when: (s) => !!spareGuard(s) && !hasGuard(s) && s.slots.slice(0, C.slotCount(s)).some((x) => !x) && s.lv >= 4,
    text: '<b class="c-def">この守りのスキル</b>を<b>ここで装備！</b>', done: (s) => hasGuard(s), praise: '準備完了！スキルは自由に入れ替えられる', back: true },
  { id: 'types', title: 'スキルは色で見分ける', tab: 'battle', target: '#skills', ok: true, when: (s) => s.tut.cast && s.totalKills >= 3 && Object.keys(s.skills).length > 2, need: (s) => s.totalKills < 40,
    text: '敵を倒すと力を喰らって新スキルを習得。<br><b class="c-atk">赤＝攻撃</b>　<b class="c-def">青＝防御</b>　<b class="c-heal">緑＝回復</b><br><b class="c-sup">黄＝補助</b>　<b class="c-sp">紫＝特殊</b>' },
  { id: 'elite', title: '番人が現れた！', tab: 'battle', target: '#goalbox', ok: true, when: (s, g) => g.enemy && g.enemy.elite, need: (s) => s.eliteWins === 0,
    text: '各地は3つの区に分かれ、区の終わりに<b>番人</b>がいる。負けても失うものはない。' },
  { id: 'auto', title: 'おまかせ戦闘', tab: 'battle', target: '#autobtn', ok: true, when: (s) => s.tut.cast && s.totalKills >= 8, need: (s) => !s.autoSkill && s.totalKills < 60,
    text: 'ここを<b>ON</b>にするとスキルを自動で使う。使うかどうかは自由。' },
  { id: 'boss', title: 'ボスに挑む！', tab: 'battle', target: '#bossbtn:not(:disabled)', when: (s, g) => g.bossReady() && !g.bossMode, need: (s) => s.bossWins === 0,
    text: '討伐完了！<b>ここを押して</b>ボスに挑もう。', done: (s, g) => g.bossMode },
  { id: 'charge', title: '大技が来る！', tab: 'battle', target: '#skills .skill.guard.ready', when: (s, g) => g.bossMode && g.enemy && g.enemy.charge > 0,
    text: '赤いゲージは<b>大技の予告</b>。<b>今すぐここを押して</b>防げ！', done: (s, g) => !g.enemy || !(g.enemy.charge > 0) || g.hero.shield > 0, praise: '見事！大技は守りかひるみで防ぐ' },
  { id: 'mission', title: '報酬を受け取る', tab: 'world', target: '#missions .quest.ready button', when: (s) => s.beaten[0] && Object.keys(C.MISSIONS).some((k) => C.mission(s, k).ready), need: (s) => s.unlocked <= 1,
    text: '<b>使命</b>を達成すると報酬がもらえる。<b>ここで受け取ろう！</b>', snap: (s) => Object.values(s.missions).reduce((a, b) => a + b, 0), done: (s, g, b) => Object.values(s.missions).reduce((a, c) => a + c, 0) > b },
  { id: 'travel', title: '次の土地へ', tab: 'world', target: '.item.area:nth-of-type(2) button.primary', when: (s) => s.tut.mission && s.area === 0 && s.unlocked >= 1, need: (s) => s.unlocked <= 1,
    text: '新しい土地が解放された。<b>ここを押して</b>先へ進もう！', done: (s) => s.area > 0 },
];

let cur = null, layer = null, base = 0, shownTab = '', missing = 0, replay = false;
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
  const step = cur; ctx.state.tut[step.id] = 1; cur = null; clear(); ctx.save();
  if (success && step.praise) ctx.praise(step.praise);
  if (success && step.back) ctx.go('battle');
  ctx.refresh();
}
const T = {
  get paused() { return !!(cur && layer && !layer.root.hidden); },
  get current() { return cur && cur.id; },
  reset() { cur = null; clear(); },
  replay() { replay = true; T.reset(); },
  /* ctx: {state, game, tab, busy, save, refresh, go, praise, prepare} */
  update(ctx) {
    const s = ctx.state, g = ctx.game;
    if (s.tutOff) return T.reset();
    if (ctx.busy) { if (layer) layer.root.hidden = true; return; }
    const urgent = STEPS.find((x) => x.id === 'charge');
    if (!s.tut.charge && cur !== urgent && urgent.when(s, g) && q(urgent.target)) { cur = null; clear(); cur = urgent; base = 0; }
    if (!cur) {
      for (const x of STEPS) {
        if (s.tut[x.id] || !x.when(s, g)) continue;
        if (!replay && x.need && !x.need(s)) { s.tut[x.id] = 1; continue; }
        if (x.id === 'charge' && !q(x.target)) continue;
        cur = x; break;
      }
      if (!cur) return;
      if (cur.gift) cur.gift(s);
      base = cur.snap ? cur.snap(s) : 0;
    }
    if (cur.done && layer && cur.done(s, g, base)) return finish(ctx, true);
    if (!layer) {
      if (ctx.tab !== cur.tab) ctx.go(cur.tab); else ctx.refresh();
      ctx.prepare();
    } else if (ctx.tab !== cur.tab) ctx.go(cur.tab);
    const sel = typeof cur.target === 'function' ? cur.target(s) : cur.target, target = q(sel);
    /* 押す場所が見つからないときは、固まらないように引っ込める */
    if (!target) { if (++missing > 8 || !cur.when(s, g)) { cur = null; clear(); } return; }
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
