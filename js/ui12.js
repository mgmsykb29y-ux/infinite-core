/* おまかせ操作・称号・無限回廊の画面 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;

X.autoOps = function (p) {
  const { el, btn, state } = K(), s = state.settings, row = el('div', 'row');
  const a = btn('おまかせ解放 ' + (s.autoBurst ? 'ON' : 'OFF'), () => { s.autoBurst = !s.autoBurst; }), b = btn('おまかせ喰らう ' + (s.autoEat ? 'ON' : 'OFF'), () => { s.autoEat = !s.autoEat; });
  a.dataset.k = 'autoburst'; b.dataset.k = 'autoeat'; a.setAttribute('aria-pressed', !!s.autoBurst); b.setAttribute('aria-pressed', !!s.autoEat); row.append(a, b);
  p.append(el('h2', '', 'おまかせ操作'), row, el('p', 'sub', '手動より弱めです。解放はゲージが満ちて6秒後、喰らうは3秒後に効果6割で自動で行います。自分で押せばすぐ・全力で発動します。'));
  p.append(btn('物語の文字送り ' + (s.typing !== false ? 'ON' : 'OFF'), () => { s.typing = s.typing === false; }, 'wide'));
};

let showTitles = false;
X.titles = function (p) {
  const { el, btn, state, toast, save } = K(), got = C.TITLES.filter((t) => C.earned(state, t.id)), now = C.TITLE[state.title];
  p.append(el('h2', '', `称号 <small>${got.length}/${C.TITLES.length}　1つだけ装着</small>`), el('p', 'sub', now ? `装着中：「${now.n}」（${now.d}）` : '装着していません。'));
  const head = btn(`称号の一覧　${showTitles ? '▲' : '▼'}`, () => { showTitles = !showTitles; }, 'wide'); head.dataset.k = 'titles'; p.append(head);
  if (!showTitles) return;
  const list = C.TITLES.slice().sort((a, b) => C.earned(state, b.id) - C.earned(state, a.id));
  for (const t of list) {
    const ok = C.earned(state, t.id), on = state.title === t.id, hidden = !ok && t.how === '？？？';
    const v = Math.min(t.goal, t.val(state) || 0);
    const it = el('article', 'item title' + (on ? ' on' : ''), `<header><b>${hidden ? '？？？' : t.n}</b><em>${on ? '装着中' : ok ? '獲得' : t.goal > 1 ? `${fmt(v)}/${fmt(t.goal)}` : '未獲得'}</em></header><p class="sub">${t.how}${hidden ? '' : `　効果：${t.d}`}</p>`);
    if (ok) { const b = btn(on ? '外す' : '装着する', () => { C.setTitle(state, on ? '' : t.id); save(); if (!on) { F.SFX.learn(); toast(`称号「${t.n}」を装着`); } }, on ? '' : 'primary'); b.dataset.k = 'title-' + t.id; it.append(b); }
    p.append(it);
  }
};

X.bossLine = function (i) {
  const b = C.bossInfo(i); if (!b) return '';
  const sig = b.sig.length ? `「${b.n}」${b.sig.map((k) => C.SIG[k]).join('。')}。` : '';
  return `<p class="sub boss-info">${sig}耐性：${D.ELEMENTS[b.ward].n}${b.sres ? '・' + C.STN[b.sres] : ''}</p>`;
};

function read(i) {
  const { state, save } = K(), sc = C.STORY.CORRIDOR[i];
  X.play(sc, { done: () => { state.corridor[i] = 1; save(); K().render(); } });
}
X.corridor = function (p) {
  const { el, btn, state, game, toast, setTab, drain, save, thumb } = K(), n = C.lordCount(state);
  p.append(el('h2', '', `無限回廊 <small>現在 第${state.endless + 1}層　回廊の主 ${n}/${C.LORDS.length}</small>`), el('p', 'sub', '10層ごとに回廊の主が待ちます。倒すと回廊の証と記録が手に入ります。回廊には、ここにしかいない魔物も現れます。'));
  const go = btn(C.isEndless(state) ? '現在地' : '回廊へ', () => { game.setArea(D.ENDLESS); F.reset(); setTab('battle'); drain(); }, 'primary wide', C.isEndless(state)); go.dataset.k = 'gocorridor'; p.append(go);
  const next = C.LORDS.findIndex((x) => !state.lords[x.i]);
  for (const x of C.LORDS) {
    const own = !!state.lords[x.i], passed = C.canLord(state, x.i);
    if (!own && !passed && x.i > next + 1) continue;
    const it = el('article', 'item area ch3 lord' + (own || passed || x.i === next ? '' : ' closed')), head = el('div', 'ahead'); head.append(thumb(x, 64, !own));
    const sk = x.skill ? `・スキル「${own ? C.SKILL[x.skill].n : '？？？'}」` : '';
    head.append(el('div', '', `<b>${own || passed || x.i === next ? x.n : '？？？'}</b><p class="sub">第${C.lordFloor(x.i)}層の主${own ? `　★撃破${state.lords[x.i]}回` : ''}</p><p class="sub">${x.sig.map((k) => C.SIG[k]).join('。')}</p><p class="sub">初回：回廊の証6${sk}・記録</p>`));
    it.append(head);
    if (passed) { const b = btn('挑む', () => { if (!game.startLord(x.i)) return false; F.reset(); setTab('battle'); drain(); }, 'primary'); b.dataset.k = 'lord' + x.i; it.append(b); }
    if (own) { const r = btn(`${C.STORY.CORRIDOR[x.i].title}${state.corridor[x.i] ? '' : ' <i>未読</i>'}`, () => { read(x.i); return false; }, 'wide'); r.dataset.k = 'log' + x.i; it.append(r); }
    p.append(it);
  }
  if (!n && !state.proof) return;
  p.append(el('h2', '', `回廊の証 <small>×${state.proof}</small>`));
  for (const t of C.CTRADES) {
    if (!t.can(state)) continue;
    const it = el('article', 'item tool', `<header><b>${t.n}</b><em>証${t.cost}</em></header><p class="sub">${t.d}</p>`);
    it.append(btn('交換する', () => { if (!C.ctrade(state, t.id, (e) => game.emit(e))) return false; F.SFX.learn(); toast(`${t.n}を手に入れた`); drain(); save(); }, 'primary', state.proof < t.cost)); p.append(it);
  }
};

/* 称号の獲得を知らせる */
let seen = null, last = 0;
const tick = X.tick;
X.tick = function () {
  tick(); const now = performance.now(); if (now - last < 2000) return; last = now;
  const { state, toast } = K(), got = C.TITLES.filter((t) => C.earned(state, t.id)).map((t) => t.id);
  if (seen && seen.s === state) for (const id of got) if (!seen.set.has(id)) toast(`称号「${C.TITLE[id].n}」を獲得（成長タブ）`);
  seen = { s: state, set: new Set(got) };
};
const prev = X.event;
X.event = function (e) {
  prev(e); const { toast, save, state, modal } = K();
  if (e.t === 'lordwin') { save(); toast(`回廊の主を撃破！ 回廊の証+${e.proof}`); if (e.first) modal('回廊の主を倒した', `<p class="story">${C.STORY.CORRIDOR[e.i].title}が読めるようになった。</p>`, [{ n: '読む', cls: 'primary', f: () => read(e.i) }, { n: 'あとで' }]); }
};
})();
