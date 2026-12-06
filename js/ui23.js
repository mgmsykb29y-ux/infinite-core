/* デバッグ操作盤。本編とは別の保存枠で動く時だけ現れる */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, G = C.DEBUG, K = () => window.UIK, X = window.UIX, MODE = window.MODE;
const $ = (q) => document.querySelector(q);

/* 本編側の入口は隠してある（手順は画面のどこにも書かない） */
const knock = { n: 0, at: 0, timer: 0, x: 0, y: 0, then: null };
const stop = () => { clearTimeout(knock.timer); knock.timer = 0; };
function secret(node, then) { node.classList.add('quiet'); knock.then = then; }
/* 画面は戦闘中に作り直されるので、押した場所の判定は文書全体で受ける */
document.addEventListener('pointerdown', (e) => {
  const hit = e.target.closest && e.target.closest('.ver.quiet'); stop();
  if (!hit) { knock.n = 0; return; }
  if (Date.now() - knock.at > 5000) knock.n = 0;
  knock.at = Date.now(); knock.x = e.clientX; knock.y = e.clientY; knock.n++;
  /* 5回押した後なら、どの回でも2秒押し続ければ開く */
  if (knock.n > 5) knock.timer = setTimeout(() => { knock.timer = 0; knock.n = 0; if (knock.then) knock.then(); }, 2000);
}, true);
document.addEventListener('pointermove', (e) => { if (knock.timer && Math.hypot(e.clientX - knock.x, e.clientY - knock.y) > 40) stop(); }, true);
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => {
  stop(); if (knock.n) knock.at = Date.now();
  /* 長押しがうまくいかない端末のために、10回押すだけでも開く。指を離した直後の押し込みが確認画面に届かないよう、少し待つ */
  if (t === 'pointerup' && knock.n >= 10) { knock.n = 0; setTimeout(() => { if (knock.then) knock.then(); }, 400); }
}, true);
document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.ver.quiet')) e.preventDefault(); });
function switchTo(d) { const { save } = K(); save(); MODE.switchTo(d); location.reload(); }
X.devEntry = function (p, version) {
  const { el, btn, modal } = K();
  if (MODE.debug) { p.append(el('h2', '', 'デバッグ用の保存枠で遊んでいます'), btn('操作盤を開く', () => { open(); }, 'primary wide'), btn('本編に戻る', () => switchTo(false), 'wide')); return; }
  secret(version, () => modal('デバッグ用データに切り替える', '<p>本編とは<b>別の保存枠</b>で遊びます。本編の記録は変わりません。</p><p class="sub">画面が読み込み直されます。操作盤の「本編に戻る」でいつでも戻れます。本編の放置報酬は、戻った時にまとめて入ります。</p>', [{ n: 'やめる' }, { n: '切り替える', cls: 'primary', f: () => switchTo(true) }]));
};
if (!MODE.debug) return;

const flags = { god: false, one: false, fast: 1 };
let area = null, chapter = 0, depth = 100;
const base = C.Game.prototype.tick;
C.Game.prototype.tick = function (dt) { let out; for (let i = 0; i < (this.fast || 1); i++) out = base.call(this, dt); return out; };
const apply = () => { const g = K().game; if (g) Object.assign(g, flags); };
const tick = X.tick;
X.tick = function () { apply(); return tick.apply(this, arguments); };

const chip = document.createElement('button'); chip.id = 'dbgchip'; chip.textContent = 'DEBUG'; document.body.append(chip);
const box = document.createElement('div'); box.id = 'dbg'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'デバッグ操作盤'); document.body.append(box);
chip.onclick = () => (box.hidden ? open() : close());
function close() { box.hidden = true; }
function open() { K().clearModals(); box.hidden = false; draw(); box.scrollTop = 0; }
/* 操作を一つ実行して、保存と画面の更新まで */
function done(msg, leave) { const { save, buildSkillBar, drain, render, setTab, toast } = K(); apply(); drain(); buildSkillBar(); save(); if (leave) { close(); setTab('battle'); } else { draw(); render(); } if (msg) toast(msg); }

const el = (tag, cls, html) => K().el(tag, cls, html);
function button(label, key, fn, cls = '') { const b = el('button', cls, label); b.dataset.d = key; b.onclick = () => { F.unlock(); F.SFX.tap(); fn(); }; return b; }
function row(...items) { const r = el('div', 'drow'); r.append(...items); box.append(r); return r; }
const head = (t) => box.append(el('h3', '', t));
function select(key, options, value, onchange) { const s = el('select'); s.dataset.d = key; s.innerHTML = options.map(([v, n]) => `<option value="${v}">${n}</option>`).join(''); s.value = value; s.onchange = () => onchange(+s.value); return s; }
const op = (label, key, fn, msg, leave) => button(label, key, () => { const ok = fn(K().game, K().state); done(ok === false ? 'この状況ではできません' : msg || label, leave && ok !== false); });

function draw() {
  const { state: s, game, load, save } = K(), y = box.scrollTop; box.innerHTML = '';
  const a = D.AREAS[s.area];
  row(button('閉じる', 'close', close, 'primary'), button('本編に戻る', 'exit', () => switchTo(false)));
  box.append(el('p', 'sub', `デバッグ用の保存枠（本編の記録は変わりません）<br>Lv${s.lv}・制覇${s.beaten.filter(Boolean).length}・${a ? a.n : '回廊'}・v${D.VERSION}${s.debugData ? '' : '<br><b>まず下からデータを選んでください</b>'}`));

  head('1. データを選ぶ（今のデバッグ用データは置き換わります）');
  const list = el('div', 'dpre');
  for (const [id, n, d] of G.PRESETS) list.append(button(`<b>${n}</b><small>${d}</small>`, 'pre-' + id, () => { const ns = G.make(id, Date.now()); load(ns); K().clearModals(); apply(); save(); close(); K().toast(`「${n}」を読み込んだ`); }));
  box.append(list);

  head('2. 切り替え（保存されない）');
  row(button('無敵 ' + (flags.god ? 'ON' : 'OFF'), 'god', () => { flags.god = !flags.god; done(); }, flags.god ? 'on' : ''), button('一撃 ' + (flags.one ? 'ON' : 'OFF'), 'one', () => { flags.one = !flags.one; done(); }, flags.one ? 'on' : ''));
  row(...[1, 3, 10].map((n) => button(`速さ×${n}`, 'fast' + n, () => { flags.fast = n; done(); }, flags.fast === n ? 'on' : '')));
  row(button('案内（チュートリアル） ' + (s.tutOff ? 'OFF' : 'ON'), 'tut', () => { s.tutOff = !s.tutOff; window.TUTORIAL.reset(); done(); }), button('案内を最初から', 'tutreset', () => { s.tut = {}; s.tutOff = false; window.TUTORIAL.replay(); done('案内を最初から出します', true); }));

  head('3. 場所と戦い');
  if (area === null) area = Math.min(s.area, D.MAIN - 1);
  row(select('area', D.AREAS.slice(0, D.MAIN).map((x, i) => [i, `${i + 1}. ${x.n}`]), area, (v) => (area = v)));
  row(op('移動', 'move', (g) => G.move(g, area), '', true), op('ここの手前まで制覇', 'clear', (g, st) => { G.clearTo(st, area); G.move(g, area); }, '', true));
  row(op('主に挑む', 'boss', (g) => G.boss(g, area), '', true), op('番人を出す', 'guard', (g) => G.move(g, area) && G.guard(g), '', true));
  if (!D.AREAS.some((x, i) => i < D.MAIN && x.ch === chapter)) chapter = 0;
  row(select('chapter', [...new Set(D.AREAS.slice(0, D.MAIN).map((x) => x.ch))].map((c) => [c, `第${c + 1}章の主`]), chapter, (v) => (chapter = v)), op('章の主に暴走', 'chapter', (g) => G.chapterBoss(g, chapter), '', true));
  row(op('暴走する', 'rampage', (g) => G.rampage(g), '', true), op('今の敵を倒す', 'kill', (g) => G.defeat(g), '', true), op('倒される', 'die', (g) => G.die(g), '', true));
  row(select('depth', [10, 50, 100, 150, 200, 300, 500, 1000].map((v) => [v, `回廊 第${v}層`]), depth, (v) => (depth = v)), op('挑戦を始める', 'corridor', (g) => G.corridor(g, depth), '', true));

  head('4. 成長と所持品');
  row(...[10, 100, 1000].map((n) => op(`Lv+${n}`, 'lv' + n, (g) => G.level(g, n))));
  row(...[5, 20, 50].map((n) => op(`闘技場${n}段階まで`, 'arena' + n, (g) => G.arena(g, n))));
  const lv = el('input'); lv.type = 'number'; lv.min = 1; lv.max = 1e8; lv.inputMode = 'numeric'; lv.placeholder = 'Lvを入力（1〜1億）'; lv.dataset.d = 'lvinput';
  row(lv, op('このLvにする', 'lvset', (g) => { if (!(+lv.value >= 1)) return false; G.setLevel(g, +lv.value); }));
  row(op('所持品を大量に追加', 'wealth', (g) => G.wealth(g), '魔晶・素材・結晶・道具を追加した'), op('全スキル習得', 'skills', (g) => G.allSkills(g)));
  row(op('スキルLvと熟練を上げる', 'smax', (g) => G.maxSkills(g)), op('装備の鍛錬を上限に', 'gmax', (g) => G.maxGear(g)));
  row(op('魔装を20個', 'loot', (g) => G.loot(g, 20)), op('唯一品を全部', 'uni', (g) => G.uniques(g)), op('権能を全部', 'ken', (g) => G.kens(g)));

  head('5. 時間と記録');
  row(...[1, 12].map((h) => button(`放置${h}時間ぶん`, 'away' + h, () => { G.away(K().state, h, Date.now()); close(); K().setTab('battle'); K().welcome(); })));
  row(op('物語を未読に', 'tale', (g, st) => { st.tale.read = {}; st.seenStory = []; }), op('自己ベストを消す', 'best', (g, st) => { st.best = { slash: 0, spin: 0, kill: 0 }; }));
  box.append(el('p', 'sub', '書き出し・読み込み・不具合の報告は「記録」タブから。読み込みもこの保存枠に入ります。'));
  box.scrollTop = y;
}

/* 初めて切り替えた時は、データ選びから */
if (!K().state.debugData) setTimeout(open, 200);
window.DEBUGUI = { open, close, flags };
})();
