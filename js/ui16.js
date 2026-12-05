/* v11：状態の連鎖・魔核の渇き・力の熟成・追想戦の誓約の画面 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;
const $ = (q) => document.querySelector(q);
const pct = (v) => (v * 100).toFixed(1) + '%';
const RX = Object.fromEntries(C.REACTIONS.map((r) => [r.id, r]));
let showList = false;

/* ---------- 世界の目標：繰り返し使命（以前の「魔核の渇き」） ---------- */
X.crave = function (p) {
  const { el, btn, state, save } = K(), s = state;
  if (C.has(s, 'crave')) {
    const q = C.craveInfo(s);
    p.append(el('h2', '', `繰り返し使命 <small>達成 ${fmt(s.craveN)}　全能力+${pct(s.craveN * C.CRAVE)}</small>`));
    const c = el('article', 'item crave', q ? `<header><b>${q.text}</b><em>${q.val}/${q.goal}</em></header><div class="meter mile"><i style="width:${(q.val / q.goal) * 100}%"></i></div><p class="sub">達成すると全能力+${pct(C.CRAVE)}。5回ごとに異界の証×3、10回ごとに追想の結晶×3。終わりはありません。</p>` : '<p class="sub">戦いに戻ると、最初の使命が現れます。</p>');
    c.id = 'cravebox';
    if (q) { const b = btn('別の内容にする（進みは0に戻る）', () => { C.nextWant(s); save(); }, 'wide'); b.dataset.k = 'recrave'; c.append(b); }
    p.append(c);
  }
};

/* ---------- 成長タブ ---------- */
X.endgame = function (p) {
  const { el, btn, state, game, save } = K(), s = state;
  if (C.has(s, 'chain')) {
    p.append(el('h2', '', `状態の連鎖 <small>起こした数 ${fmt(s.reactN)}</small>`));
    const c = el('article', 'item chain', '<p class="sub">状態を帯びた敵に、組になる属性の攻撃技を当てると反応します。反応できる技は戦闘画面で金色に光ります。</p>');
    c.id = 'reactbox';
    const b = btn(`反応の一覧（${C.REACTIONS.length}種）　${showList ? '▲' : '▼'}`, () => { showList = !showList; }, 'wide'); b.dataset.k = 'reactlist'; c.append(b);
    if (showList) c.append(el('ul', 'secrets', C.REACTIONS.map((r) => `<li class="${s.reacts[r.id] ? 'found' : ''}"><b>${r.n}</b>：${C.STN[r.st]}＋<span style="color:${D.ELEMENTS[r.el].c}">${D.ELEMENTS[r.el].n}</span> ― ${r.d}${r.use ? `（${C.STN[r.st]}は消える）` : ''}</li>`).join('')));
    p.append(c);
  }
};

/* ---------- スキル欄：力の熟成 ---------- */
const mark = X.mark;
X.mark = function (box, id) {
  mark(box, id);
  const { el, btn, state: s, toast, save, buildSkillBar, modal } = K(); if (!C.has(s, 'ripen')) return;
  const me = C.ripeOf(s, id), got = Object.entries(C.RIPE).filter(([t]) => me[t]).map(([t, v]) => `${v.n}${me[t]}`).join('・');
  const q = C.ripenInfo(s), mine = C.isSealed(s, id), wrap = el('div', 'ripe');
  if (got) wrap.append(el('p', 'gain', `熟成「${window.NAMES.ripe(Object.keys(C.RIPE).reduce((n, t) => n + (me[t] || 0), 0))}」：${got}`));
  if (mine && q) {
    wrap.append(el('p', 'seal', q.ready ? '熟した。伸ばす性質を一つ選んで取り戻す' : `熟成中（戦いに使えない）　討伐 ${q.val}/${q.goal}`));
    if (q.ready) { const row = el('div', 'row'); for (const t of C.ripeChoices(s)) { const b = btn(`${C.RIPE[t].n}<small>${C.RIPE[t].d}</small>`, () => { if (!C.finishRipen(s, t)) return false; F.celebrate('evolve'); buildSkillBar(); save(); toast(`「${C.SKILL[id].n}」の${C.RIPE[t].n}が伸びた。${s.slots.includes(id) ? '元の枠に戻りました' : '装備し直せます'}`); }, 'primary'); b.dataset.k = 'ripe-' + t; row.append(b); } wrap.append(row); }
    const c = btn('熟成をやめて取り戻す', () => { C.cancelRipen(s); buildSkillBar(); save(); }, 'wide'); c.dataset.k = 'ripecancel'; wrap.append(c);
  } else {
    const b = btn(s.ripening ? '熟成は一度に一つ' : '熟成させる', () => { modal('力の熟成', `<p>「<b>${C.SKILL[id].n}</b>」を一時手放します。</p><p class="sub">熟すまで戦いに使えません。${C.RIPE_NEED}体を討つと熟し、威力・速さ・連鎖から一つを伸ばして取り戻せます。途中でやめても失うものはありません。</p>`, [{ n: 'やめる' }, { n: '手放す', cls: 'primary', f: () => { if (!C.startRipen(s, id)) return; buildSkillBar(); save(); K().render(); } }]); return false; }, 'wide', !!s.ripening || K().game.bossMode);
    b.dataset.k = 'ripen'; wrap.append(b);
  }
  box.append(wrap);
};

/* ---------- 世界：追想戦の誓約 ---------- */
const extra = X.areaExtra;
X.areaExtra = function (c, i) {
  extra(c, i);
  const { el, btn, state: s } = K(); if (!C.canVow(s, i)) return;
  const b = btn(`誓約戦${s.vows[i] ? `（誓約の重さ ${s.vows[i]}）` : ''}`, () => { openVow(i); return false; }, 'wide'); b.dataset.k = 'vow' + i; c.append(b);
};
function openVow(i) {
  const { el, modal, game, state: s, setTab, drain, toast } = K(), picked = new Set(); let rank = 0;
  const body = el('div', 'mbody vowbody'), sum = el('p', 'gain'), list = el('div', 'vowgrid'), rk = el('div', 'row vowrank'), label = el('span');
  const best = s.vows[i] || 0, boss = D.AREAS[i].boss.n;
  const paint = () => {
    const w = C.vowWeight([...picked], rank), gain = Math.max(0, w - best);
    sum.innerHTML = `誓約の重さ <b>${w}</b>（最高 ${best}）${gain ? `<br>勝てば 追想の結晶×${gain}・全能力+${pct(gain * C.VOW)}` : '<br><span class="sub">最高を超えないと報酬はありません</span>'}`;
    list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', picked.has(b.dataset.r)));
    label.innerHTML = `主の格 +${rank}${rank ? `「${window.NAMES.vow(rank)}」` : ''}<small>体力+${rank * 25}%・攻撃+${rank * 10}%</small>`;
  };
  for (const r of C.vowRules(i)) { const b = el('button', '', `${C.RULES[r]}<small>重さ${C.WEIGHT[r]}</small>`); b.dataset.r = r; b.onclick = () => { F.unlock(); F.SFX.tap(); if (picked.has(r)) picked.delete(r); else { picked.add(r); if (r === 'half') picked.delete('noheal'); if (r === 'noheal') picked.delete('half'); } paint(); }; list.append(b); }
  const step = (d, t, k) => { const b = el('button', '', t); b.dataset.k = k; b.onclick = () => { F.unlock(); F.SFX.tap(); rank = Math.max(0, Math.min(C.vowRankMax(s, i), rank + d)); paint(); }; return b; };
  rk.append(step(-1, '−', 'rankdown'), label, step(1, '＋', 'rankup'));
  body.append(el('p', 'sub', `縛りを自由に重ねて${boss}に挑みます。操作はすべて手動。主の格は、勝つたびに一段先まで選べます。`), list, rk, sum); paint();
  modal(`誓約戦：${boss}`, body, [{ n: 'やめる' }, { n: '誓って挑む', cls: 'primary', f: () => { if (!game.startVow(i, [...picked], rank)) { toast('縛りか主の格を一つ以上選んでください'); return; } F.reset(); setTab('battle'); drain(); } }], 'vowcard');
}

/* ---------- 戦闘画面 ---------- */
const tick = X.tick;
X.tick = function () {
  tick(); const { state: s, game } = K();
  [...$('#skills').children].forEach((b, i) => { const id = s.slots[i]; b.classList.toggle('rx', !!(id && game.canUse(i) && C.reactionFor(game, id))); });
  const r = game.recall, bar = $('#rulebar');
  if (r && r.vow && bar) { const t = `誓約 重さ${r.vow.w}${r.vow.rank ? `（格+${r.vow.rank}）` : ''}：${r.rules.map((x) => C.RULES[x]).join('／') || '縛りなし'}${r.rules.includes('time90') && game.enemy && game.enemy.recall ? `　残り${Math.max(0, Math.ceil(90 - game.enemy.age))}秒` : ''}`; if (bar.textContent !== t) bar.textContent = t; }
};
const tier = X.tierLine;
X.tierLine = function () { const q = C.craveInfo(K().state); return (q ? `繰り返し使命 ${q.val}/${q.goal} ${q.text}　／　` : '') + tier(); };

const prev = X.event;
X.event = function (e) {
  prev(e); const { toast, save, modal, buildSkillBar } = K();
  if (e.t === 'react') { const r = RX[e.id], c = D.ELEMENTS[r.el].c; F.say(`${r.n}！`, c, 1.4, 46); F.SFX.boom(); if (e.first) toast(`連鎖「${r.n}」：${C.STN[r.st]}の敵に${D.ELEMENTS[r.el].n}の技`); }
  if (e.t === 'craved') { save(); F.SFX.level(); if (e.n % 5 === 0) F.celebrate('evolve'); toast(`繰り返し使命を達成（${e.n}回）　全能力+${pct(C.CRAVE)}${e.proof ? `・異界の証×${e.proof}` : ''}${e.stones ? `・追想の結晶×${e.stones}` : ''}`); }
  if (e.t === 'ripe') { save(); buildSkillBar(); F.SFX.learn(); toast(`「${C.SKILL[e.id].n}」が熟した。「スキル」で性質を選べます`); }
  if (e.t === 'vowwin') { save(); modal('誓約を果たした', `<div class="get" style="--c:#9fd8ff"><span>${D.AREAS[e.i].boss.n}　重さ ${e.w}${e.rank ? `（格+${e.rank}）` : ''}</span><p>${e.gain ? `追想の結晶×${e.gain}・全能力+${pct(e.gain * C.VOW)}` : '最高の重さは超えませんでした'}</p></div>`, [{ n: '閉じる' }], 'shine victory'); }
};
})();
