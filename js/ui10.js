/* 物語の場面・名前・BGM・裏ボス・変異核の画面 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, B = window.BGM, K = () => window.UIK, X = window.UIX;
const box = () => document.getElementById('story');
let run = null;

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
function open(sky) { const b = box(); b.hidden = false; b.innerHTML = ''; b.style.setProperty('--a', sky[0]); b.style.setProperty('--b', sky[1]); return b; }
function close() { const b = box(); b.hidden = true; b.innerHTML = ''; const done = run && run.done; run = null; K().save(); K().render(); done && done(); }

/* 名前を決める。空欄ならランダム */
function askName(then) {
  const { state, save } = K(), b = open(['#0b1430', '#2a1840']), w = h('div', 'sname');
  w.append(h('p', 'stitle', 'あなたの名前'), h('p', 'sub', '物語の中で、何度も呼ばれる名前です。空欄ならおまかせで決まります。'));
  const i = h('input'); i.type = 'text'; i.maxLength = 8; i.placeholder = '8文字まで'; i.setAttribute('aria-label', '名前'); i.value = state.name || '';
  const ok = h('button', 'primary', 'この名で目覚める'); ok.dataset.k = 'nameok';
  ok.onclick = () => { F.unlock(); B.unlock(); F.SFX.tap(); C.setName(state, i.value); save(); then(); };
  w.append(i, ok); b.append(w);
}

/* 挿絵と一枚絵（絵は illust.js がその場で描く） */
function art(id, name) { const w = h('div', 'sart'), v = document.createElement('canvas'); if (!window.ILLUST.render(v, id)) return null; v.setAttribute('role', 'img'); v.setAttribute('aria-label', `${name}の挿絵`); w.append(v); return w; }
function picture(id, name, back) {
  const w = h('div', 'spic'), a = art(id, name); if (!a) return;
  const x = h('button', 'primary', '絵を閉じる'); x.dataset.k = 'picclose'; x.onclick = (ev) => { ev.stopPropagation(); F.SFX.tap(); w.remove(); back && back(); };
  w.onclick = (ev) => ev.stopPropagation(); w.append(a, h('p', 'stitle', name), x); box().append(w);
}
X.picture = (id, name) => { const sc = C.STORY.ENDINGS.find((e) => e.id === id); open(sc.sky); run = null; picture(id, name, close); };

/* 1行ずつ読み進める。画面のどこを押しても次へ */
function play(scene, { done, ending } = {}) {
  const { state } = K();
  if (!state.name) return askName(() => play(scene, { done, ending }));
  const b = open(scene.sky), head = h('div', 'shead', `<span>${scene.title || scene.n}</span>`), log = h('div', 'slog'), foot = h('div', 'sfoot');
  const skip = h('button', 'sskip', 'とばす'); skip.dataset.k = 'skip'; head.append(skip); b.append(head);
  const pic = !ending && art(scene.id, scene.title); if (pic) b.append(pic);
  b.append(log, foot);
  const queue = C.storyLines(state, scene.lines).slice();
  run = { done, queue, mood: ending ? 'ending' : 'story' };
  let phase = 'lines';
  let typing = null;
  const finish = () => { if (!typing) return false; clearInterval(typing.timer); typing.span.textContent = typing.text; typing = null; log.scrollTop = log.scrollHeight; return true; };
  /* 本文は1文字ずつ。途中で押すとその行を最後まで出す */
  const add = (l, slow) => {
    finish();
    const p = h('p', l[0] ? (l[0] === '魔核' ? 'core' : 'talk') : 'tell', l[0] ? `<b>${l[0]}</b>` : ''), span = h('span'); p.append(span); log.append(p);
    if (!slow || l[1].includes('<') || state.settings.typing === false) { span.innerHTML = l[1]; log.scrollTop = log.scrollHeight; return; }
    if (l[0] === '魔核') F.SFX.pulse(); else if (/鈴/.test(l[1]) && /鳴|音/.test(l[1])) F.SFX.bell(); else F.SFX.page();
    const t = { span, text: l[1], i: 0 }; typing = t;
    t.timer = setInterval(() => { if (typing !== t || !span.isConnected) return clearInterval(t.timer); span.textContent = t.text.slice(0, (t.i += 1)); log.scrollTop = log.scrollHeight; if (t.i >= t.text.length) finish(); }, 28);
  };
  const button = (label, fn, key, cls = '') => { const x = h('button', cls, label); x.dataset.k = key; x.onclick = (ev) => { ev.stopPropagation(); F.unlock(); F.SFX.tap(); fn(); }; foot.append(x); };
  function after() {
    foot.innerHTML = '';
    /* 下のボタンが増えても、最後の行が隠れないようにする */
    requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
    if (phase === 'lines' && scene.choice) {
      const was = state.tale.choices[scene.id]; phase = 'chosen';
      const pick = (i) => { foot.innerHTML = ''; C.choose(state, scene.id, i); add(['', `<i>▶ ${scene.choice.a[i]}</i>`]); queue.push(...C.storyLines(state, scene.choice.after[i])); step(); };
      if (was !== undefined) return pick(was);
      foot.append(h('p', 'sq', C.named(state, scene.choice.q))); scene.choice.a.forEach((a, i) => button(a, () => pick(i), 'choice' + i, 'schoice')); return;
    }
    if (ending) {
      /* 最後の行を読み終えてから絵へ。見ずに閉じようとしても一度は見せる */
      let shown = false; const see = (back) => { finish(); shown = true; picture(scene.id, scene.n, back); };
      C.end(state, ending); button('結末の一枚絵を見る', () => see(), 'picture', 'primary'); button('物語を閉じる', () => (shown ? close() : see(close)), 'sclose'); foot.append(h('p', 'sub', '結末は「記録」からいつでも選び直せます。')); return;
    }
    C.markRead(state, scene.id);
    if (scene.id === 'c12') return endings(foot, button);
    button('閉じる', close, 'sclose', 'primary');
  }
  function step() { if (queue.length) { add(queue.shift(), true); if (!queue.length) after(); } }
  b.onclick = (ev) => { if (ev.target.closest('button')) return; F.unlock(); B.unlock(); if (!finish() && queue.length) step(); };
  skip.onclick = (ev) => { ev.stopPropagation(); F.SFX.tap(); finish(); if (!queue.length) return; while (queue.length > 1) add(queue.shift()); add(queue.shift()); after(); };
  foot.append(h('p', 'stap', 'タップで進む'));
  add(queue.shift()); if (queue.length) step(); else after();
}
function endings(foot, button) {
  const { state } = K(); foot.append(h('p', 'sq', 'あなたは――'));
  for (const e of C.STORY.ENDINGS) button(`${e.q}${state.tale.endings[e.id] ? '　✓' : ''}`, () => play(e, { ending: e.id, done: run && run.done }), 'end-' + e.id, 'schoice');
  button('まだ決めない', close, 'sclose');
}

X.play = play;
X.prologue = function () {
  const { state } = K(); if (!state.seenStory.includes('plain')) state.seenStory.push('plain');
  askName(() => play(C.SCENE.p));
};
X.nextScene = function () { const { state } = K(), sc = C.unread(state)[0]; if (sc) play(sc); };

/* ---------- 記録：物語の読み返し ---------- */
let showFrag = false, showTales = false;
X.tales = function (p) {
  const { el, btn, state } = K(), list = C.scenes(state);
  p.append(el('h2', '', `物語 <small>${state.name ? `名前：${state.name}` : '名前未定'}</small>`));
  const un = list.filter((x) => !state.tale.read[x.id]);
  p.append(btn(`物語の読み返し（${list.length}話${un.length ? `・未読${un.length}` : ''}）　${showTales ? '▲' : '▼'}`, () => { showTales = !showTales; }, 'wide'));
  p.querySelector('button:last-child').dataset.k = 'talelist';
  const row = el('div', 'tales');
  for (const sc of showTales ? list : un.slice(0, 1)) { const x = btn(`${sc.title}${state.tale.read[sc.id] ? '' : ' <i>未読</i>'}`, () => { play(sc); return false; }, 'wide'); x.dataset.scene = sc.id; row.append(x); }
  p.append(row);
  if (C.canEnd(state)) {
    p.append(el('p', 'sub', `結末を選び直す（見た結末 ${Object.keys(state.tale.endings).length}/3）`));
    for (const e of C.STORY.ENDINGS) { const x = btn(`${state.tale.endings[e.id] ? e.n : e.q}${state.tale.ending === e.id ? '（今の結末）' : ''}`, () => { play(e, { ending: e.id }); return false; }, 'wide'); x.dataset.k = 'again-' + e.id; p.append(x); }
    const seen = C.STORY.ENDINGS.filter((e) => state.tale.endings[e.id]);
    if (seen.length) { const r = el('div', 'row'); for (const e of seen) { const x = btn(`絵：${e.n.replace(/^結末/, '')}`, () => { X.picture(e.id, e.n); return false; }); x.dataset.k = 'pic-' + e.id; r.append(x); } p.append(r); }
  }
  p.append(btn(`記憶の欠片 ${C.fragCount(state)}/${C.STORY.FRAGS.length}　${showFrag ? '▲' : '▼'}`, () => { showFrag = !showFrag; }, 'wide'));
  if (showFrag) p.append(el('ul', 'secrets frags', C.frags(state).map((f) => (f.own ? `<li class="found"><b>${f.n}</b><br>${f.d}</li>` : `<li>？？？ ― ${D.AREAS[f.area].n.length && state.unlocked >= f.area ? D.AREAS[f.area].n : 'まだ見ぬ地'}の主が持っている</li>`)).join('')));
  const rn = btn('名前を変える', () => { askName(close); return false; }, 'wide'); rn.dataset.k = 'rename'; p.append(rn);
};

/* ---------- 世界：裏ボス ---------- */
X.nameless = function (p) {
  const { el, btn, state, game, setTab, drain } = K(); if (!state.tale.ending) return;
  const n = C.fragCount(state), max = C.STORY.FRAGS.length, ok = C.canNameless(state);
  const c = el('article', 'item area nameless', `<b>${ok ? '名を失くしたあなた' : '？？？'}</b><p class="sub">${ok ? (state.tale.nameless ? '呼び戻した。何度でも向き合える。' : '捨ててきた記憶のすべてが、あなたを待っている。非常に強い。') : `記憶の欠片をすべて思い出すと、何かが現れる（${n}/${max}）`}</p>`);
  const b = btn('向き合う', () => { if (!game.startNameless()) return false; F.reset(); setTab('battle'); drain(); }, 'primary', !ok); b.dataset.k = 'nameless'; c.append(b); p.append(c);
};

/* ---------- 毎フレーム：未読の知らせとBGM ---------- */
let bubble, bubbleT, beat = 0;
function taunt(text) {
  if (!bubble) { bubble = h('div'); bubble.id = 'taunt'; document.getElementById('stage').append(bubble); }
  bubble.textContent = text; bubble.hidden = false; clearTimeout(bubbleT); bubbleT = setTimeout(() => (bubble.hidden = true), 3800);
}
X.tick = function () {
  const now = performance.now(); if (now - beat < 200) return; beat = now;
  const { state, game } = K(), chip = document.getElementById('talechip'), n = C.unread(state).length;
  chip.hidden = !n || !box().hidden; if (n) chip.textContent = `物語 ${n}`;
  chip.onclick = () => { F.unlock(); B.unlock(); F.SFX.tap(); X.nextScene(); };
  B.options(state.settings);
  const a = D.AREAS[state.area];
  B.set(run ? run.mood : !box().hidden ? 'story' : game.bossMode ? 'boss' : 'field' + ((a ? a.ch : 3) % 4));
};
document.addEventListener('pointerdown', () => B.unlock(), { capture: true });

const prev = X.event;
X.event = function (e) {
  prev(e); const { toast, save, state, game, modal } = K();
  if (e.t === 'spawn') {
    const en = game.enemy; if (bubble) bubble.hidden = true;
    if (en && en.nameless) taunt('……おまえは、だれだ。');
    else if (en && en.boss && !en.bounty && en.lord === undefined && !game.trial && state.area < D.BASE) taunt(C.named(state, C.STORY.TAUNT[state.area]));
  }
  if (e.t === 'clear' && C.STORY.FRAGS[(e.area - 1) / 2]) toast(`記憶の欠片「${C.STORY.FRAGS[(e.area - 1) / 2][0]}」を思い出した`);
  if (e.t === 'win' && e.boss && bubble) bubble.hidden = true; /* 撃破の場面に台詞を重ねない */
  if (e.t === 'mutant') { F.say('変異個体！', '#7dffc0', 1.6, 40); F.SFX.warn(); }
  if (e.t === 'mutcore') toast('異界の証を手に入れた');
  if (e.t === 'forget') { F.say(`「${C.SKILL[e.id].n}」を忘れた…`, '#e8ecff', 1.8, 34); F.SFX.warn(); }
  if (e.t === 'nameless') { save(); if (e.first) modal('名を呼び戻した', '<p class="story">向かいにいた誰かは、もういない。胸の中が、少し重い。</p>', [{ n: '続きを読む', f: () => play(C.SCENE.nm) }], 'shine'); }
};
})();
