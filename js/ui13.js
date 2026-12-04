/* 融合の固有効果と触媒、主の武具、戦闘道具、再戦と追想、特殊個体の画面 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;
const $ = (q) => document.querySelector(q);
const hue = (i) => `hsl(${(i * 47 + 15) % 360} 85% 66%)`;
C.crestColor = hue;
C.calmFx = () => !!K().state.settings.calm;
const kindOf = (i) => (C.CREST[i][4] === 'w' ? '武器' : '防具');
const bossName = (i) => D.AREAS[i].boss.n;

/* ---------- スキル欄：特殊な融合技だけ、ボタンの色を変える ---------- */
X.skillBtn = function (b, id) {
  const k = C.SKILL[id]; if (!k) return;
  if (k.secret && k.unique) b.classList.add('secretfx');
  else if (k.cat) { b.classList.add('catfx'); b.style.setProperty('--c2', hue(k.cat.i)); }
};

/* ---------- 融合：触媒と作り直し ---------- */
X.cat = null; let showCat = false, remakeId = null, showRemake = false;
X.fuseExtra = function (p) {
  const { el, btn, state, toast, save, game, drain, skillCard } = K(), list = C.catalysts(state);
  if (X.cat && !list.some((c) => c.id === X.cat)) X.cat = null;
  p.append(el('h2', '', '触媒（主の素材を1つ使う） <small>固有効果をもう1つ追加</small>'));
  if (!list.length) p.append(el('p', 'sub', '主を倒すと素材が手に入り、融合の触媒にできます。'));
  else {
    const now = list.find((c) => c.id === X.cat), head = btn(`${now ? `触媒：${now.mat}（${now.n}）` : '触媒：使わない'}　${showCat ? '▲' : '▼'}`, () => { showCat = !showCat; }, 'wide'); head.dataset.k = 'catalyst'; p.append(head);
    if (showCat) {
      const grid = el('div', 'catgrid');
      const none = btn('使わない', () => { X.cat = null; showCat = false; }, X.cat ? '' : 'on'); grid.append(none);
      for (const c of list) { const b = btn(`<b style="color:${hue(c.i)}">${c.n}</b><small>${c.d}<br>${c.mat} ×${c.have}</small>`, () => { X.cat = c.id; showCat = false; }, X.cat === c.id ? 'on' : ''); b.dataset.cat = c.id; grid.append(b); }
      p.append(grid);
    }
  }
  const mine = Object.keys(state.skills).filter((id) => /^f[zhxy]\|/.test(id));
  if (!mine.length) return;
  const old = mine.filter((id) => /^f[zh]\|/.test(id)).length;
  const head = btn(`作り直し・触媒の付け替え${old ? `（固有効果なし ${old}）` : ''}　${showRemake ? '▲' : '▼'}`, () => { showRemake = !showRemake; remakeId = null; }, 'wide'); head.dataset.k = 'remake'; p.append(head);
  if (!showRemake) return;
  p.append(el('p', 'sub', '以前に作った融合技は、費用を払って作り直すと固有効果が付きます（レベルと熟練はそのまま）。触媒を上で選ぶと、付け替えもできます。'));
  const grid = el('div', 'fusegrid');
  for (const id of mine) { const k = C.SKILL[id], b = btn(`${k.n}<small>${/^f[zh]\|/.test(id) ? '固有効果なし' : k.cat ? '触媒：' + k.cat.n : '固有効果あり'}・Lv${state.skills[id].lv}</small>`, () => { remakeId = remakeId === id ? null : id; }, remakeId === id ? 'on' : ''); b.dataset.remake = id; grid.append(b); }
  p.append(grid);
  if (!remakeId || !state.skills[remakeId]) return;
  const r = C.remakeInfo(state, remakeId, X.cat), c = el('article', 'item fuseout');
  if (!r.changed) c.innerHTML = '<p class="sub">固有効果はもう付いています。別の触媒を選ぶと付け替えられます。</p>';
  else {
    c.innerHTML = skillCard(r.id) + `<p class="cost"><span class="${state.gold >= r.cost.gold ? 'ok' : 'ng'}">魔晶 ${fmt(r.cost.gold)}</span><span class="${state.mats[r.cost.mat] >= r.cost.n ? 'ok' : 'ng'}">${D.AREAS[r.cost.mat].mat} ${fmt(state.mats[r.cost.mat])}/${r.cost.n}</span>${r.cat ? `<span class="ok">${C.CREST[C.parseCat(r.cat).i][0]} ×1</span>` : ''}</p>`;
    const go = btn('作り直す', () => { const id = C.remake(state, remakeId, X.cat, (e) => game.emit(e)); if (!id) return false; remakeId = null; X.cat = null; F.celebrate('evolve'); toast(`「${C.SKILL[id].n}」に作り直した`); K().buildSkillBar(); drain(); save(); }, 'primary wide', !r.ok);
    go.dataset.k = 'doremake'; c.append(go);
  }
  p.append(c);
};

/* ---------- 装備：主の武具 ---------- */
let allCrest = false;
X.crest = function (p) {
  const { el, btn, state, save, game, drain, thumb } = K(), owned = Object.keys(state.crest).length;
  p.append(el('h2', '', `主の武具 <small>${owned}/${C.CREST.length}　装備は1つ　追想の結晶 ${state.stones}</small>`), el('p', 'sub', `主を倒すと素材が手に入ります（初回3個・再戦で1個）。5個で、その主の力を宿した武器・防具を作れます。強化には追想の結晶を使います。鍛えている装備はそのままで、上に重ねる形です。`));
  if (state.crestOn >= 0) p.append(btn('主の武具を外す', () => { C.wearCrest(state, -1); save(); }, 'wide'));
  const ids = C.CREST.map((_, i) => i).filter((i) => state.crest[i] || state.bmat[i] || state.beaten[i]);
  if (!ids.length) { p.append(el('p', 'sub crestlist', 'まだ素材がありません。')); return; }
  ids.sort((a, b) => (state.crestOn === b) - (state.crestOn === a) || !!state.crest[b] - !!state.crest[a] || C.crestInfo(state, b).ok - C.crestInfo(state, a).ok || b - a);
  const box = el('div', 'crestlist'); let rest = 0, shown = 0;
  for (const i of ids) {
    const q = C.crestInfo(state, i), [mat, name, desc] = C.CREST[i], on = state.crestOn === i;
    if (!allCrest && !on && !q.ok && ++shown > 4) { rest++; continue; }
    const lv = q.lv, it = el('article', 'item crest' + (on ? ' on' : '')), head = el('div', 'ahead'); it.style.setProperty('--c2', hue(i));
    head.append(thumb(D.AREAS[i].boss, 48), el('div', '', `<b>${name}${lv ? ` +${lv}「${window.NAMES.crest(lv)}」` : ''}</b><p class="sub">${kindOf(i)}・${bossName(i)}の力${on ? '　★装備中' : ''}</p><p class="num">${desc}${lv > 1 ? `（効果${Math.round(C.crestScale(lv) * 100)}%）` : ''}</p>`)); it.append(head);
    if (!q.max) it.append(el('p', 'cost', `<span class="${state.gold >= q.gold ? 'ok' : 'ng'}">魔晶 ${fmt(q.gold)}</span>` + (lv ? `<span class="${state.stones >= q.stone ? 'ok' : 'ng'}">追想の結晶 ${state.stones}/${q.stone}</span>` : `<span class="${q.have >= q.need ? 'ok' : 'ng'}">${mat} ${q.have}/${q.need}</span>`)));
    else it.append(el('p', 'cost', '<span class="ok">最大まで強化した</span>'));
    const row = el('div', 'row');
    if (lv) { const w = btn(on ? '装備中' : '装備する', () => { C.wearCrest(state, i); F.SFX.learn(); save(); }, 'primary', on); w.dataset.k = 'wear' + i; row.append(w); }
    if (!q.max) { const b = btn(lv ? '強化する' : '作る', () => { if (!C.forgeCrest(state, i, (e) => game.emit(e))) return false; F.celebrate('evolve'); drain(); save(); }, lv ? '' : 'primary', !q.ok); b.dataset.k = 'forge' + i; row.append(b); }
    it.append(row); box.append(it);
  }
  p.append(box);
  if (rest || allCrest) p.append(btn(allCrest ? 'たたむ ▲' : `ほかの${rest}件を見る ▼`, () => { allCrest = !allCrest; }, 'wide'));
};

/* ---------- 装備：戦闘道具 ---------- */
X.battleItems = function (p) {
  const { el, btn, state, toast, save } = K(), s = state.settings;
  p.append(el('h2', '', '戦闘道具 <small>1枠・1回の戦いに1回</small>'), el('p', 'sub', '主の素材から作ります。セットした道具は、戦闘画面のボタンで使います。再起の秘薬は倒れた時に自動で効きます。'));
  const auto = btn('道具おまかせ ' + (s.autoItem ? 'ON' : 'OFF'), () => { s.autoItem = !s.autoItem; save(); }, 'wide'); auto.setAttribute('aria-pressed', !!s.autoItem); auto.dataset.k = 'autoitem';
  p.append(auto, el('p', 'sub', 'おまかせは番人や主との戦いだけで使います。追想戦では使いません。'));
  for (const b of C.BITEMS) {
    const have = state.bitems[b.id] || 0, on = state.bslot === b.id, known = Object.keys(b.need).some((i) => state.bmat[i] || state.beaten[i]);
    if (!have && !on && !known) continue;
    const it = el('article', 'item tool' + (on ? ' on' : ''), `<header><b>${b.n}</b><em>${on ? 'セット中' : ''} ×${have}</em></header><p class="sub">${b.d}</p><p class="cost"><span class="${state.gold >= C.biGold(b) ? 'ok' : 'ng'}">魔晶 ${fmt(C.biGold(b))}</span>${Object.entries(b.need).map(([i, n]) => `<span class="${(state.bmat[i] || 0) >= n ? 'ok' : 'ng'}">${C.CREST[i][0]} ${state.bmat[i] || 0}/${n}</span>`).join('')}</p>`);
    const row = el('div', 'row'), m = btn('作る', () => { if (!C.makeItem(state, b.id)) return false; F.SFX.learn(); toast(`「${b.n}」を作った`); save(); }, 'primary', !C.canMake(state, b.id));
    m.dataset.k = 'make-' + b.id; const w = btn(on ? '外す' : 'セット', () => { state.bslot = on ? '' : b.id; save(); }, '', !on && !have); w.dataset.k = 'set-' + b.id; row.append(m, w); it.append(row); p.append(it);
  }
  if (!p.querySelector('.item.tool')) p.append(el('p', 'sub', 'もっと先の主を倒すと、作れる道具が現れます。'));
};

/* ---------- 世界：再戦と追想戦 ---------- */
function startRecall(i, st) {
  const { modal, game, setTab, drain } = K(), rules = C.recallRules(i, st);
  const reward = st === 1 ? `${C.CREST[i][0]}（初回3個）` : st === 2 ? '追想の結晶（初回3個）' : `追想の結晶（初回5個）・素材・${bossName(i)}の過去`;
  modal(`追想戦 第${st}段階`, `<p><b>${bossName(i)}</b>の記憶と戦います。</p><ul class="rules">${rules.map((r) => `<li>${C.RULES[r]}</li>`).join('')}</ul><p class="sub">オート発動やおまかせ操作は使えません。負けても失うものはありません。<br>報酬：${reward}</p>`,
    [{ n: 'やめる' }, { n: '挑む', cls: 'primary', f: () => { if (!game.startRecall(i, st)) return; F.reset(); setTab('battle'); drain(); } }]);
}
function readPast(i) { K().modal(`追想：${bossName(i)}`, `<p class="story">${C.PAST[i]}</p><p class="story">${C.PASTEND}</p>`, [{ n: '閉じる' }]); }
X.areaExtra = function (c, i) {
  const { el, btn, state, game, setTab, drain } = K();
  if (!state.beaten[i] || !C.has(state, 'bmat') || !C.CREST[i]) return;
  c.append(el('p', 'sub', `主の素材：${C.CREST[i][0]} ×${state.bmat[i] || 0}`));
  const row = el('div', 'row'), r = btn('主と再戦', () => { if (!game.rematch(i)) return false; F.reset(); setTab('battle'); drain(); });
  r.dataset.k = 'rematch' + i; row.append(r);
  if (C.canRecall(state, i)) {
    const done = state.recall[i] || 0, st = C.recallNext(state, i), b = btn(done >= 3 ? '追想（全達成）' : `追想 第${st}段階`, () => { startRecall(i, st); return false; });
    b.dataset.k = 'recall' + i; row.append(b);
  }
  c.append(row);
  if ((state.recall[i] || 0) >= 3) { const b = btn('追想の記録を読む', () => { readPast(i); return false; }, 'wide'); c.append(b); }
};

/* ---------- 戦闘画面 ---------- */
function make(id, cls) { const x = document.createElement(cls === 'div' ? 'div' : 'button'); x.id = id; x.hidden = true; $('#stage').append(x); return x; }
const itemBtn = make('bitembtn'), trade = make('tradebox', 'div'), rules = make('rulebar', 'div');
trade.innerHTML = '<p></p><div><button id="tradeyes">取引する</button><button id="tradeno">戦う</button></div>';
itemBtn.onclick = () => { F.unlock(); if (K().game.useBattleItem()) K().drain(); };
$('#tradeyes').onclick = () => { F.unlock(); const { game, drain, toast } = K(); if (!game.trade()) toast('魔晶が足りません'); else drain(); };
$('#tradeno').onclick = () => { F.unlock(); K().game.provoke(); };
let sig = '';
const tick = X.tick;
X.tick = function () {
  tick(); const { state, game } = K(), e = game.enemy, s = state;
  const id = s.bslot, show = !!id && C.has(s, 'bmat') && (s.bitems[id] || 0) > 0;
  itemBtn.hidden = !show;
  if (show) { const can = game.canBattleItem(), t = `<b>${C.BITEM[id].n}</b><small>×${s.bitems[id]}${id === 'revive' ? '（自動）' : (game.itemUses || 0) >= game.itemLimit() ? ' 使用済' : ''}</small>`; if (itemBtn.dataset.t !== t) { itemBtn.innerHTML = t; itemBtn.dataset.t = t; } itemBtn.disabled = !can; }
  const m = e && !e.done && e.peace > 0;
  trade.hidden = !m;
  if (m) { const t = `行商魔物「${e.offer.n}を ${fmt(e.offer.price)}魔晶でどうだ」（${Math.ceil(e.peace)}）`; const q = trade.firstChild; if (q.textContent !== t) q.textContent = t; $('#tradeyes').disabled = s.gold < e.offer.price; }
  const r = game.recall;
  rules.hidden = !r;
  if (r) rules.textContent = `追想${r.st}：${r.rules.map((x) => C.RULES[x]).join('／')}${r.rules.includes('time90') && e && e.recall ? `　残り${Math.max(0, Math.ceil(90 - e.age))}秒` : ''}`;
  const now = r ? r.rules.join() + s.area : '';
  [...$('#skills').children].forEach((b, i) => b.classList.toggle('barred', !!(r && e && e.recall && s.slots[i] && ((r.rules.includes('slot3') && i >= 3) || (r.rules.includes('noelem') && [C.SKILL[s.slots[i]].el, C.SKILL[s.slots[i]].el2].includes(D.AREAS[r.i].boss.el))))));
  sig = now;
};

const prevOps = X.autoOps;
X.autoOps = function (p) {
  prevOps(p); const { btn, state, save } = K(), s = state.settings;
  const b = btn('融合技の帯と閃光 ' + (s.calm ? 'OFF' : 'ON'), () => { s.calm = !s.calm; save(); }, 'wide'); b.dataset.k = 'calm'; p.append(b);
};

const prev = X.event;
X.event = function (e) {
  prev(e); const { toast, save, modal, buildSkillBar } = K();
  if (e.t === 'bmat') { toast(`主の素材「${C.CREST[e.i][0]}」×${e.n}`); save(); }
  if (e.t === 'crest') toast(e.lv === 1 ? `主の武具「${C.CREST[e.i][1]}」を作った` : `「${C.CREST[e.i][1]}」を+${e.lv}に強化`);
  if (e.t === 'bitem') { toast(`「${e.n}」を使った`); save(); }
  if (e.t === 'special') toast(`特殊個体「${C.SPECIAL[e.k].n}」：${C.SPECIAL[e.k].d}`);
  if (e.t === 'specialwin') { save(); toast(`${C.SPECIAL[e.k].n}を討ち取った！`); }
  if (e.t === 'traded') { toast(`取引成立：${e.got}`); save(); }
  if (e.t === 'recallwin') {
    save();
    const body = `<p>報酬：${[e.mat && `${C.CREST[e.i][0]}×${e.mat}`, e.stone && `追想の結晶×${e.stone}`].filter(Boolean).join('・')}</p>` + (e.st === 3 ? `<p class="story">${C.PAST[e.i]}</p><p class="story">${C.PASTEND}</p>` : '<p class="sub">次の段階に挑めるようになった（世界の地図から）。</p>');
    modal(e.st === 3 ? `追想：${bossName(e.i)}` : `追想 第${e.st}段階を達成`, body, [{ n: '閉じる' }]);
  }
  if (e.t === 'recalllose') modal('追想はほどけた', '<p>失ったものはありません。装備やスキルを組み替えて、もう一度挑めます。</p>', [{ n: '閉じる' }]);
  if (e.t === 'remade') buildSkillBar();
};
})();
