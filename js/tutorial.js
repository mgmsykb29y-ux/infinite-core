/* 案内役。必要になった場面で1つずつ教える。いつでも飛ばせる */
(function () {
const C = window.CORE;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

/* when: 出す条件 / tab: 案内先 / target: 光らせる場所 / done: 達成したら自動で次へ / ok: 読むだけの案内 / pause: 表示中は戦闘を止める */
const STEPS = [
  { id: 'cast', title: 'スキルを放つ', tab: 'battle', target: '#skills .skill.ready', when: () => true, text: '通常攻撃は自動です。光っている<b>スキルボタン</b>を押して、力を放ちましょう。', done: (s) => Object.values(s.skills).some((k) => k.pro > 0) },
  { id: 'types', title: 'スキルは色で見分ける', tab: 'battle', target: '#skills', when: (s) => s.totalKills >= 2 && Object.keys(s.skills).length > 2, ok: true, text: '敵を倒すと魔核が力を喰らい、新しいスキルを覚えます。ボタンの色は<b class="c-atk">赤＝攻撃</b>・<b class="c-def">青＝防御</b>・<b class="c-heal">緑＝回復</b>・<b class="c-sup">黄＝補助</b>・<b class="c-sp">紫＝特殊</b>です。' },
  { id: 'alloc', title: '能力値を割り振る', tab: 'grow', target: '[data-k=spread]', when: (s) => s.lv >= 3 && s.pts > 0 && !s.autoStat, text: 'レベルが上がると<b>ポイント</b>がもらえます。「<b class="c-atk">力</b>」は攻撃、「<b class="c-heal">体</b>」はHP、「<b class="c-def">守</b>」は防御。まずは<b>おまかせで割り振る</b>を押しましょう。自分で選んでも大丈夫です。', done: (s) => s.pts === 0 },
  { id: 'autostat', title: '割り振りの自動化', tab: 'grow', target: '[data-k=autostat]', when: (s) => s.tut.alloc && s.lv >= 6, ok: true, text: '毎回の操作が面倒なら<b>自動割り振り</b>をONにできます。いつでも切り替えられます。' },
  { id: 'equip', title: 'スキルを入れ替える', tab: 'skill', target: '.equip', when: (s) => Object.keys(s.skills).length >= 5, ok: true, text: '上の枠が<b>装備中</b>のスキルです。タップで外し、下の一覧の<b>装備</b>で付けます。攻撃だけでなく、<b class="c-def">防御</b>か<b class="c-heal">回復</b>を1つ入れると安定します。' },
  { id: 'upskill', title: 'スキルを強化する', tab: 'skill', target: '[data-k=upskill]:not(:disabled)', when: (s) => s.lv >= 4 && Object.keys(s.skills).some((id) => s.skills[id].lv < C.skillCap(s) && s.gold >= C.upgradeCost(s, id)), text: '<b>魔晶</b>でスキルのレベルを上げられます。威力が伸び、Lv5ごとに再使用が早く、Lv10ごとに威力が大きく跳ねます。光る<b>強化</b>ボタンを押しましょう。', done: (s) => s.upgrades > 0 },
  { id: 'weapon', title: '武器を鍛える', tab: 'gear', target: '[data-k=gear-weapon]', when: (s) => s.totalKills >= 12, gift: 'weapon', text: '敵が落とす<b>素材</b>と<b>魔晶</b>で装備を鍛えます。必要なぶんを用意しました。<b class="c-atk">武器</b>の「鍛える」を押すと攻撃力が上がります。', done: (s) => s.gear.weapon > 0 },
  { id: 'armor', title: '防具を鍛える', tab: 'gear', target: '[data-k=gear-armor]', when: (s) => s.tut.weapon, gift: 'armor', text: '次は<b class="c-def">防具</b>です。HPと防御力が上がり、ボスの大技に耐えやすくなります。10段階ごとに名前が変わり、大きく強くなります。', done: (s) => s.gear.armor > 0 },
  { id: 'auto', title: 'おまかせ戦闘', tab: 'battle', target: '#autobtn', when: (s) => s.totalKills >= 7, ok: true, text: '<b>オート発動</b>をONにすると、スキルを自動で使います。操作が忙しいと感じたら使ってください。いつでも切り替えられます。', done: (s) => s.autoSkill },
  { id: 'elite', title: '番人が現れる', tab: 'battle', target: '#goalbox', when: (s, g) => g.enemy && g.enemy.elite, ok: true, pause: true, text: '各地は3つの区に分かれ、区の終わりに<b>番人</b>が立ちはだかります。倒すと力を確実に喰らえて、素材も多く手に入ります。負けても失うものはありません。' },
  { id: 'guard', title: 'ボスの前に守りを', tab: 'battle', target: '#bossbtn', when: (s, g) => g.bossReady() && !g.bossMode && !s.slots.some(isGuard) && Object.keys(s.skills).some(isGuard), ok: true, okLabel: '装備する', act: (s) => equipGuard(s), text: 'ボスの<b>大技</b>に備えて、<b class="c-def">守り</b>のスキルを装備しておきましょう。下の<b>装備する</b>を押すと自動で付けます。' },
  { id: 'boss', title: 'ボスに挑む', tab: 'battle', target: '#bossbtn', when: (s, g) => g.bossReady() && !g.bossMode, text: '第3区の討伐を終えました。<b>ボスに挑む</b>を押しましょう。', done: (s, g) => g.bossMode || s.bossWins > 0 },
  { id: 'charge', title: '大技が来る！', tab: 'battle', target: '#skills .skill.guard.ready', when: (s, g) => g.bossMode && g.enemy && g.enemy.charge > 0 && !!document.querySelector('#skills .skill.guard.ready'), pause: true, press: true, text: '赤いゲージは<b>大技の予告</b>です。光る<b class="c-def">防御</b>スキル（またはひるませるスキル）を押して防ぎましょう！', done: (s, g) => !g.enemy || !(g.enemy.charge > 0) || g.hero.shield > 0 },
  { id: 'mission', title: '使命で報酬', tab: 'world', target: '#missions', when: (s) => s.beaten[0], ok: true, text: '<b>使命</b>は、いつでも次の目標を示します。達成したら受け取って、魔晶・ポイント・素材を獲得しましょう。ここから新しい土地へも移動できます。' },
];

let cur = null, box = null, marked = null;
function isGuard(id) { const k = id && C.SKILL[id]; return !!(k && (k.shield || (k.st && k.st[0] === 'stun'))); }
/* 守りのスキルを空き枠か末尾の枠に付ける */
function equipGuard(s) {
  const own = Object.keys(s.skills).filter(isGuard); if (!own.length) return;
  const id = own.find((x) => C.SKILL[x].shield) || own[0], n = C.slotCount(s);
  let i = s.slots.slice(0, n).findIndex((x) => !x); if (i < 0) i = n - 1;
  s.slots[i] = id;
}
function giftFor(s, kind) {
  const c = C.gearCost(s, kind); if (s.gear[kind] > 0) return;
  s.gold = Math.max(s.gold, c.gold); s.mats[c.mat] = Math.max(s.mats[c.mat], c.n);
}
function clear() { if (box) box.remove(); box = null; if (marked) marked.classList.remove('coach'); marked = null; }
function finish(ctx) { ctx.state.tut[cur.id] = 1; cur = null; clear(); ctx.save(); ctx.refresh(); }
const T = {
  get paused() { return !!(cur && cur.pause && box); },
  get current() { return cur && cur.id; },
  reset() { cur = null; clear(); },
  /* ctx: {state, game, tab, busy, save, refresh} */
  update(ctx) {
    const s = ctx.state, g = ctx.game;
    if (s.tutOff || ctx.busy) { if (s.tutOff) T.reset(); else if (box) box.hidden = true; return; }
    /* 大技の案内は割り込ませる */
    const urgent = STEPS.find((x) => x.id === 'charge');
    if (!s.tut.charge && cur !== urgent && urgent.when(s, g)) { cur = urgent; clear(); }
    if (!cur) { cur = STEPS.find((x) => !s.tut[x.id] && x.when(s, g)) || null; if (cur) { if (cur.gift) { giftFor(s, cur.gift); ctx.refresh(); } } }
    if (!cur) return;
    if (cur.done && cur.done(s, g)) return finish(ctx);
    /* 条件が消えた案内は一度引っ込めて、次の機会に出す */
    if (!cur.ok && !cur.gift && !cur.when(s, g)) { cur = null; clear(); return; }
    const there = ctx.tab === cur.tab;
    const target = document.querySelector(there ? cur.target : `#tabs [data-t=${cur.tab}]`);
    const key = cur.id + there;
    if (!box || box.dataset.key !== key) {
      if (box) box.remove();
      box = el('div', 'tip'); box.dataset.key = key; box.setAttribute('role', 'status');
      const tabName = document.querySelector(`#tabs [data-t=${cur.tab}]`).textContent;
      box.append(el('h3', '', '案内｜' + cur.title), el('p', '', there ? cur.text : `下の<b>「${tabName}」</b>タブを開いてください。`));
      const row = el('div', 'tiprow');
      const off = el('button', 'quiet', '案内をすべて消す'); off.onclick = () => { s.tutOff = true; T.reset(); ctx.save(); };
      const skip = el('button', cur.ok && there ? 'primary' : '', cur.ok && there ? cur.okLabel || 'わかった' : 'この案内を飛ばす'); skip.onclick = () => { if (cur.act && there) cur.act(ctx.state); finish(ctx); };
      row.append(off, skip); box.append(row); document.body.append(box);
    }
    box.hidden = false;
    if (marked !== target) { if (marked) marked.classList.remove('coach'); marked = target; if (target && there && ctx.tab !== 'battle') target.scrollIntoView({ block: 'center' }); }
    if (target) { target.classList.add('coach'); const r = target.getBoundingClientRect(), top = r.top + r.height / 2 > innerHeight * .52; box.classList.toggle('top', top); box.classList.toggle('bottom', !top); }
  },
  STEPS,
};
window.TUTORIAL = T;
})();
