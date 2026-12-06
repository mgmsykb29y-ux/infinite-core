/* 闘技場の画面：世界タブの入口、戦闘中の表示、結果 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;
const $ = (q) => document.querySelector(q);
const A = () => C.ARENA, sel = {};
const bossName = (i) => D.AREAS[i].boss.n;
const nameOf = (id) => (C.SKILL[id] ? C.SKILL[id].n : id);

X.arenaOpen = () => C.arenaOpen(K().state);

function intro() {
  const { modal, state, save } = K(); state.arena.seen = true; save();
  modal('闘技場', '<p>倒した主と、<b>いまの自分の強さに合わせた強さ</b>で戦います。育つほど敵も強くなるので、レベルが上がっても歯応えが消えません。</p><p>三つの戦い方があり、段階はいくらでも上がります。負けても失うものはありません。勝つと追想の結晶、魔装、称号が手に入ります。</p><p class="sub">おまかせでも挑めますが、ただ眺めるだけでは勝てなくなる段階があります。</p>', [{ n: '閉じる', cls: 'primary' }]);
}

function start(kind, st) {
  const { modal, game, state, setTab, drain } = K(), k = A().KINDS[kind], i = C.arenaBoss(state, kind, st);
  if (i < 0) { K().toast('倒した主がいません'); return; }
  const gold = kind === 'bank' ? '<li>魔晶を払って助けを借りられます。払った分は<b>勝った時だけ</b>失います</li>' : '';
  modal(`${k.n}　第${st}段階`, `<p><b>${bossName(i)}</b>の姿をした闘技場の敵と戦います。</p><p>${k.d}</p><ul class="rules"><li>敵の強さは、いまの自分の強さで決まります</li><li>魔核解放・喰らう・戦闘道具は使えません</li>${gold}<li>負けても失うものはありません</li></ul><p class="sub">報酬：${st > C.arenaClears(state, kind) ? '追想の結晶・魔装（初回）' : '魔装片（再挑戦）'}</p>`,
    [{ n: 'やめる' }, { n: '挑む', cls: 'primary', f: () => { if (!game.startArena(kind, st)) { K().toast('いまは挑めません（回廊の挑戦中は帰還してください）'); return; } F.reset(); setTab('battle'); drain(); } }]);
}

X.arena = function (p) {
  const { el, btn, state, game } = K();
  if (!state.arena.seen) setTimeout(intro, 0);
  p.append(el('h2', '', '闘技場 <small>いまの自分の強さで戦う。段階は無限</small>'));
  p.append(el('p', 'sub', 'おまかせでも挑めますが、考えて戦わないと勝てない段階があります。負けても失うものはありません。'));
  for (const kind of A().KEYS) {
    const k = A().KINDS[kind], done = C.arenaClears(state, kind), next = done + 1, now = Math.min(next, sel[kind] || next); sel[kind] = now;
    if (!C.arenaKindOpen(state, kind)) { p.append(el('article', 'item arena', `<header><b>${k.n}</b><em>Lv${A().LV[kind]}で解放</em></header><p class="sub">${k.d}</p>`)); continue; }
    const c = el('article', 'item arena', `<header><b>${k.n}</b><em>${done ? `第${done}段階まで突破` : '未挑戦'}</em></header><p class="sub">${k.d}</p>`); c.style.setProperty('--c', k.c);
    const row = el('div', 'row');
    const minus = btn('◀', () => { sel[kind] = Math.max(1, now - 1); }, '', now <= 1), plus = btn('▶', () => { sel[kind] = Math.min(next, now + 1); }, '', now >= next);
    minus.dataset.k = 'arena-m-' + kind; plus.dataset.k = 'arena-p-' + kind;
    const go = btn(`第${now}段階に挑む${now < next ? '（突破済み）' : ''}`, () => { start(kind, now); return false; }, 'primary'); go.dataset.k = 'arena-' + kind;
    row.append(minus, go, plus); c.append(row); p.append(c);
  }
  p.append(btn('闘技場の説明', () => { intro(); return false; }, 'wide'));
  if (game.arena) p.append(el('p', 'sub', '闘技場の戦闘中です。'));
};

/* ---------- 戦闘中の表示 ---------- */
let bar = null, last = '';
function ensureBar() { if (bar && bar.isConnected) return bar; bar = document.createElement('div'); bar.id = 'arenabar'; bar.hidden = true; const sk = $('#skills'); if (sk) sk.before(bar); return bar; }
function buy(id) { const g = K().game; if (g.arenaBuy(id)) { F.SFX.coin(); K().drain(); } }
function hud() {
  const { game: g, state: s } = K(), b = ensureBar(), a = g && g.arena, e = g && g.enemy;
  const sk = $('#skills'); if (sk) [...sk.children].forEach((x, i) => x.classList.toggle('stolen', !!(a && a.kind === 'steal' && a.stolen.some((y) => y.i === i))));
  if (!a || !e || !e.arena || e.done) { if (!b.hidden) { b.hidden = true; last = ''; } return; }
  const k = A().KINDS[a.kind]; let html = '', key = a.kind + a.st;
  if (a.kind === 'adapt') {
    const list = Object.entries(a.res).filter(([, v]) => v > .02).sort((x, y) => y[1] - x[1]);
    html = `<b>慣れ</b>${list.length ? list.map(([el, v]) => `<span class="chip" style="--c:${D.ELEMENTS[el].c}">${D.ELEMENTS[el].n} −${Math.round(Math.min(.75, v) * 100)}%</span>`).join('') : '<span class="sub">まだ慣れていない</span>'}`;
    key += list.map(([el, v]) => el + Math.round(v * 20)).join();
  } else if (a.kind === 'steal') {
    const st = a.stolen.map((x) => `<span class="chip bad">${nameOf(x.id)} ${Math.max(0, x.t).toFixed(0)}秒</span>`).join('');
    html = a.tele > 0 ? `<b class="warn">奪う気配！ ${a.tele.toFixed(1)}秒</b><span class="sub">大きな傷か、技の発動で防げる</span>` : `<b>奪取</b><span class="sub">${a.nSteal >= C.arenaCap(a.st) + a.ret ? '打ち止め' : `次まで約${Math.max(0, Math.ceil(a.next))}秒`}</span>`;
    html += st; key += (a.tele > 0 ? 't' + Math.ceil(a.tele * 5) : 'n' + Math.ceil(a.next)) + a.stolen.map((x) => x.id + Math.floor(x.t)).join();
  } else {
    const gold = s.gold;
    html = `<span class="sub">使った魔晶 ${fmt(a.spent)}（勝つと失う）　敵の荒れ ×${(1.07 ** a.rage).toFixed(2)}</span><div class="buys">${A().BUYKEYS.map((id) => `<button data-k="buy-${id}" ${g.arenaCost(id) > gold ? 'disabled' : ''}><b>${A().BUY[id].n}</b><small>${fmt(g.arenaCost(id))}</small></button>`).join('')}</div>`;
    key += a.spent + ':' + a.rage + ':' + A().BUYKEYS.map((id) => (g.arenaCost(id) > gold ? 0 : 1)).join('') + Math.floor(a.buys);
  }
  if (key === last && !b.hidden) return; last = key; b.hidden = false; b.style.setProperty('--c', k.c);
  b.innerHTML = `<div class="ahead"><i>闘技場 第${a.st}段階</i><em>${k.n}</em></div><div class="abody">${html}</div>`;
  b.querySelectorAll('[data-k^=buy-]').forEach((x) => { x.onpointerdown = (ev) => { ev.preventDefault(); buy(x.dataset.k.slice(4)); }; });
}
const tick = X.tick;
X.tick = function () { tick(); hud(); };

/* ---------- 出来事 ---------- */
const prev = X.event;
X.event = function (e) {
  prev(e); const { toast, modal, save } = K();
  if (e.t === 'arenastart') { F.SFX.warn(); toast(`闘技場 第${e.st}段階：${A().KINDS[e.kind].n}`); }
  if (e.t === 'arenatele') { F.SFX.warn(); F.say('奪う気配！', '#ff9aa8', 1.4, 56); }
  if (e.t === 'arenasteal') { F.SFX.crack && F.SFX.crack(); F.say(`「${nameOf(e.id)}」を奪われた`, '#ff6a7a', 1.8, 44); }
  if (e.t === 'arenabreak') { F.SFX.level(); F.say('阻止した！', '#9ffcff', 1.4, 56); }
  if (e.t === 'arenamiss') toast('奪えなかった');
  if (e.t === 'arenaback') { F.SFX.learn(); toast(`「${nameOf(e.id)}」を取り戻した`); }
  if (e.t === 'arenacast') { F.say(`奪った「${nameOf(e.id)}」！`, '#ff9aa8', 1.2, 40); }
  if (e.t === 'arenarage' && e.n % 3 === 0) toast('敵が荒れてきた');
  if (e.t === 'arenalose') modal('闘技場に敗れた', `<p>失ったものはありません。${e.refund ? `払った魔晶 ${fmt(e.refund)} は戻りました。` : ''}</p><p class="sub">${e.kind === 'adapt' ? '属性のばらけた編成にすると、慣れの影響が小さくなります。' : e.kind === 'steal' ? '予兆の間に大きな技を使うと、奪われません。' : '傷薬や盾を使うタイミングを考えてみましょう。'}</p>`, [{ n: '閉じる' }]);
  if (e.t === 'arenawin') {
    save(); F.SFX.learn(); F.celebrate && F.celebrate('evolve');
    const gets = [e.stones && `追想の結晶×${e.stones}`, e.item && '魔装1点', e.ash && `魔装片×${e.ash}`].filter(Boolean).join('・') || '報酬なし';
    modal(e.first ? `闘技場 第${e.st}段階を突破！` : '闘技場に勝った', `<div class="get" style="--c:${A().KINDS[e.kind].c}"><span>${A().KINDS[e.kind].n}　第${e.st}段階</span><strong>${gets}</strong></div>${e.spent ? `<p class="sub">使った魔晶：${fmt(e.spent)}</p>` : ''}<p class="sub">${e.first ? '次の段階に挑めるようになりました（世界→闘技場）。' : ''}</p>`, [{ n: '閉じる', cls: 'primary' }]);
  }
};
})();
