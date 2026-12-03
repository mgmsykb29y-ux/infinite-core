/* 画面・操作・保存 */
(function () {
const D = window.DATA, C = window.CORE, A = window.ART, F = window.FXS, fmt = F.fmt;
const KEY = 'mukyu-core-save', AUTO = 'mukyu-core-auto', PREV = 'mukyu-core-prev';
const $ = (q) => document.querySelector(q);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const mem = {};
const store = {
  get(k) { try { return localStorage.getItem(k) ?? mem[k] ?? null; } catch (e) { return mem[k] ?? null; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
};

let state, game, tab = 'battle', saveOk = true, dirty = true, frozen = false, stopped = false, loadNote = '';
function load() {
  const now = Date.now();
  for (const k of [KEY, AUTO]) {
    const raw = store.get(k); if (!raw) continue;
    try { const s = C.sanitize(JSON.parse(raw), now); if (k === AUTO) loadNote = '本体のセーブが読めなかったため、予備セーブから復元しました。'; return s; }
    catch (e) { store.set(k + '-broken', raw); }
  }
  return C.newState(now);
}
function save() {
  if (frozen || stopped) return;
  const now = Date.now(); state.lastSeen = now; state.maxSeen = Math.max(state.maxSeen, now);
  saveOk = store.set(KEY, JSON.stringify(state));
}
function autoBackup() { if (!frozen && !stopped) store.set(AUTO, JSON.stringify(state)); }

function start(s) {
  state = s; game = new C.Game(state); F.options = state.settings; F.reset(); dirty = true; buildSkillBar();
}

/* ---- モーダル（alert/confirm は使わない） ---- */
const queue = [];
function modal(title, body, buttons = [{ n: 'OK' }], cls = '') { queue.push({ title, body, buttons, cls }); if (queue.length === 1) showModal(); }
function showModal() {
  const m = queue[0], box = $('#modal'); if (!m) { box.hidden = true; return; }
  box.hidden = false; box.innerHTML = ''; const card = el('div', 'card ' + m.cls); card.append(el('h2', '', m.title));
  if (typeof m.body === 'string') card.append(el('div', 'mbody', m.body)); else card.append(m.body);
  const row = el('div', 'mrow');
  m.buttons.forEach((b) => { const x = el('button', b.cls || '', b.n); x.onclick = () => { F.unlock(); F.SFX.tap(); queue.shift(); b.f && b.f(); showModal(); }; row.append(x); });
  card.append(row); box.append(card);
}
let toastT;
function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

const rankTag = (r) => `<span class="rank" style="--c:${D.RANKS[r].c}">${D.RANKS[r].n}</span>`;
const elTag = (e) => `<span class="elm" style="--c:${D.ELEMENTS[e].c}">${D.ELEMENTS[e].n}</span>`;
function thumb(def, size = 56, hidden = false) { const c = el('canvas', 'thumb' + (hidden ? ' unknown' : '')); c.width = c.height = 150; c.style.width = c.style.height = size + 'px'; c.getContext('2d').drawImage(A.sprite(def), 25, 25, 550, 550, 0, 0, 150, 150); return c; }

/* ---- 戦闘画面のスキルボタン ---- */
function buildSkillBar() {
  const box = $('#skills'); box.innerHTML = '';
  for (let i = 0; i < 6; i++) {
    const b = el('button', 'skill'); const id = state.slots[i], open = i < C.slotCount(state);
    if (!open) { b.classList.add('locked'); b.innerHTML = '<small>未解放</small>'; b.onclick = () => toast(C.slotHint(state)); }
    else if (!id) { b.classList.add('empty'); b.innerHTML = '<small>＋ 装備する</small>'; b.onclick = () => setTab('skill'); }
    else { const k = C.SKILL[id]; b.style.setProperty('--c', D.ELEMENTS[k.el].c); b.innerHTML = `<b>${k.n}</b><small>${D.ELEMENTS[k.el].n}・${D.TYPES[k.type]}</small><i></i>`; b.onclick = () => { F.unlock(); if (!game.use(i)) F.SFX.tap(); drain(); }; }
    box.append(b);
  }
}
function updateBattle() {
  [...$('#skills').children].forEach((b, i) => { const id = state.slots[i], v = b.querySelector('i'); if (!v || !id) return; const cd = game.cds[id] || 0; v.style.height = (cd / C.SKILL[id].cd) * 100 + '%'; v.textContent = cd > 0 ? Math.ceil(cd) : ''; b.classList.toggle('ready', cd <= 0); });
  const st = C.heroStats(state), h = game.hero;
  $('#hpfill').style.width = Math.max(0, h.hp / st.hp) * 100 + '%'; $('#shfill').style.width = Math.min(1, h.shield / st.hp) * 100 + '%';
  $('#hptext').textContent = `HP ${fmt(Math.max(0, h.hp))} / ${fmt(st.hp)}${h.shield > 0 ? '　盾 ' + fmt(h.shield) : ''}`;
  const need = C.expNeed(state.lv);
  $('#lv').textContent = 'Lv ' + state.lv; $('#title').textContent = D.rankup(state.lv).cur.n; $('#expfill').style.width = (state.exp / need) * 100 + '%'; $('#gold').textContent = fmt(state.gold);
  const end = C.isEndless(state), prog = end ? state.endlessKills : state.progress[state.area], ready = game.bossReady();
  const boss = end ? '階層の主' : D.AREAS[state.area].boss.n;
  $('#areaname').textContent = end ? `無限回廊 第${state.endless + 1}層` : D.AREAS[state.area].n;
  let goal, next;
  if (game.bossMode) goal = `${boss} と交戦中`;
  else if (ready) goal = `${boss} に挑戦できる！`;
  else goal = `あと${C.BOSS_NEED - prog}体で ${boss} に挑戦`;
  if (!end && state.beaten[state.area] && state.area < state.unlocked) goal = `制覇済み。「世界」から次の地へ`;
  const R = D.rankup(state.lv);
  if (end) next = `撃破で第${state.endless + 2}層へ`;
  else if (state.beaten[state.area]) next = `素材「${D.AREAS[state.area].mat}」集めに最適`;
  else next = `撃破報酬: ${state.area + 1 < D.AREAS.length ? D.AREAS[state.area + 1].n : '無限回廊'}解放・固有スキル${state.area === 2 ? '・スキル枠+1' : ''}`;
  $('#goal').textContent = goal; $('#next').textContent = `${next}　／　Lv${R.next.lv}で位階「${R.next.n}」`;
  const bb = $('#bossbtn');
  bb.textContent = game.bossMode ? '撤退する' : ready ? 'ボスに挑む' : `ボス ${prog}/${C.BOSS_NEED}`;
  bb.disabled = !game.bossMode && !ready; bb.classList.toggle('glow', ready && !game.bossMode);
  const ab = $('#autobtn'); ab.textContent = 'オート発動 ' + (state.autoSkill ? 'ON' : 'OFF'); ab.setAttribute('aria-pressed', state.autoSkill);
  $('#tabs [data-t=grow]').classList.toggle('dot', state.pts > 0);
}

/* ---- 出来事の処理 ---- */
let lastLevelFx = 0;
function drain() {
  const evs = game.events.splice(0);
  let winEnemy = game.enemy;
  for (const e of evs) {
    F.event(e);
    if (e.t === 'spawn') winEnemy = game.enemy;
    if (e.t === 'win' && winEnemy) { F.kill(winEnemy, e.boss, e.rare); if (e.boss) toast(`+${fmt(e.exp)}経験値　+${fmt(e.gold)}魔晶　素材+${e.mats}`); dirty = true; }
    if (e.t === 'level' && performance.now() - lastLevelFx > 700) { lastLevelFx = performance.now(); F.levelUp(e.lv); dirty = true; }
    if (e.t === 'learn') {
      const k = C.SKILL[e.id]; F.SFX.learn(); buildSkillBar(); dirty = true;
      if (k.rank >= 2) modal('魔核が力を喰らった', `<div class="get" style="--c:${D.RANKS[k.rank].c}">${rankTag(k.rank)} ${elTag(k.el)}<strong>${k.n}</strong><p>${k.d}</p></div><p class="sub">空き枠があれば自動で装備します。「スキル」で入れ替えできます。</p>`, [{ n: '手に入れた' }], 'shine');
      else { F.say(`スキル習得「${k.n}」`, D.RANKS[k.rank].c, 2, 36); toast(`新スキル「${k.n}」を習得`); }
    }
    if (e.t === 'rankup') { F.SFX.learn(); modal('存在の位階が上がった', `<div class="get" style="--c:#ffd876"><strong>${e.n}</strong><p>全能力が上昇し、姿が変化した</p></div>`, [{ n: '受け入れる' }], 'shine'); }
    if (e.t === 'slot') { buildSkillBar(); toast('スキル枠が増えた'); }
    if (e.t === 'bossready') { F.say('ボスに挑戦可能！', '#ff8a96', 2); F.SFX.warn(); }
    if (e.t === 'floor') { F.say(`無限回廊 第${e.n}層`, '#d8a8ff', 2.4); dirty = true; save(); }
    if (e.t === 'clear') {
      const a = D.AREAS[e.area], nx = D.AREAS[e.area + 1];
      buildSkillBar(); save();
      modal(`${a.n} 制覇`, `<p>${a.boss.n}の魂が、胸の魔核に溶けていく。</p><p class="sub">解放：${nx ? nx.n : '無限回廊（終わりなき上位世界）'}${e.area === 2 ? '／スキル枠+1' : ''}</p>`, [{ n: nx ? '次の地へ進む' : '回廊へ進む', cls: 'primary', f: () => { game.setArea(e.area + 1); F.reset(); dirty = true; story(); } }, { n: 'ここに残る' }], 'shine');
    }
    if (e.t === 'lose') {
      F.SFX.lose(); F.say('力尽きた…', '#ff7080', 2);
      if (e.boss) modal('敗北', `<p>何も失っていません。力を蓄えて再挑戦できます。</p>${e.hint ? `<p class="hint">攻略の手がかり：${e.hint}</p>` : ''}<p class="sub">「成長」でステータスと装備、「スキル」で構成を見直しましょう。</p>`);
    }
  }
}
function story() {
  const i = state.area, key = 'a' + i; if (state.seenStory.includes(key)) return; state.seenStory.push(key);
  const a = D.AREAS[i];
  if (a) modal(a.n, `<p class="story">${a.story}</p>`, [{ n: '進む' }]);
  else modal('無限回廊', '<p class="story">神を喰らった先に、扉があった。その向こうに終わりはない。上位の世界が、層をなしてあなたを待っている。</p>', [{ n: '踏み込む' }]);
}

/* ---- 各タブ ---- */
function setTab(t) { tab = t; dirty = true; document.body.dataset.tab = t; document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === t)); $('#panel').scrollTop = 0; renderPanel(); }
let skillFilter = 'all', skillSort = 'rank';
function renderPanel() {
  dirty = false; if (tab === 'battle') return;
  const p = $('#panel'), y = p.scrollTop; p.innerHTML = ''; ({ skill: pSkill, grow: pGrow, world: pWorld, book: pBook, sys: pSys })[tab](p); p.scrollTop = y;
}
const act = (fn) => () => { F.unlock(); if (fn() !== false) { F.SFX.tap(); save(); } renderPanel(); };
function btn(label, fn, cls = '', disabled = false) { const b = el('button', cls, label); b.disabled = disabled; b.onclick = act(fn); return b; }

function pSkill(p) {
  const n = C.slotCount(state);
  p.append(el('h2', '', `装備中のスキル <small>${n}/6枠　${C.slotHint(state)}</small>`));
  const eq = el('div', 'equip');
  for (let i = 0; i < n; i++) { const id = state.slots[i]; eq.append(btn(id ? C.SKILL[id].n : '空き', () => { if (!id) return false; state.slots[i] = null; buildSkillBar(); }, id ? '' : 'empty')); }
  p.append(eq, el('p', 'sub', '装備中をタップで外せます。熟練度は使うほど上がります。'));
  const ids = Object.keys(state.skills);
  p.append(el('h2', '', `習得スキル <small>${ids.length}/${D.SKILLS.length}種</small>`));
  const f = el('div', 'filters');
  const sel = el('select'); sel.setAttribute('aria-label', '属性で絞り込み'); sel.innerHTML = '<option value="all">すべての属性</option>' + Object.entries(D.ELEMENTS).map(([k, v]) => `<option value="${k}">${v.n}属性</option>`).join(''); sel.value = skillFilter; sel.onchange = () => { skillFilter = sel.value; renderPanel(); };
  const so = el('select'); so.setAttribute('aria-label', '並び順'); so.innerHTML = '<option value="rank">階級順</option><option value="lv">レベル順</option><option value="el">属性順</option><option value="new">習得順</option>'; so.value = skillSort; so.onchange = () => { skillSort = so.value; renderPanel(); };
  f.append(sel, so); p.append(f);
  const order = Object.keys(D.ELEMENTS);
  const list = ids.filter((id) => skillFilter === 'all' || C.SKILL[id].el === skillFilter);
  if (skillSort === 'rank') list.sort((a, b) => C.SKILL[b].rank - C.SKILL[a].rank); if (skillSort === 'lv') list.sort((a, b) => state.skills[b].lv - state.skills[a].lv); if (skillSort === 'el') list.sort((a, b) => order.indexOf(C.SKILL[a].el) - order.indexOf(C.SKILL[b].el));
  for (const id of list) {
    const k = C.SKILL[id], me = state.skills[id], pw = C.skillPower(state, id), pl = C.proLevel(me.pro), on = state.slots.indexOf(id);
    const sup = 1 + (pw - 1) * .35;
    const fx = [k.pow ? `威力 ${Math.round(k.pow * pw * 100)}%${k.hits ? ' ×' + k.hits + '回' : ''}` : '', k.heal ? `回復 最大HPの${Math.round(Math.min(.9, k.heal * sup) * 100)}%` : '', k.shield ? `盾 最大HPの${Math.round(Math.min(1.2, k.shield * sup) * 100)}%` : '', k.atkUp ? `攻撃+${Math.round(k.atkUp[0] * sup * 100)}%(${k.atkUp[1]}秒)` : '', `再使用 ${k.cd}秒`].filter(Boolean).join('／');
    const c = el('article', 'item'); c.style.setProperty('--c', D.RANKS[k.rank].c);
    c.innerHTML = `<header>${rankTag(k.rank)}${elTag(k.el)}<b>${k.n}</b><em>Lv${me.lv}</em></header><p>${k.d}</p><p class="num">${fx}</p><p class="sub">熟練度 ${pl}（${Math.floor(me.pro)}）　進化・融合は次の大型更新で解放</p>`;
    const row = el('div', 'row');
    row.append(btn(on >= 0 && on < n ? '外す' : '装備', () => { if (on >= 0 && on < n) state.slots[on] = null; else { const free = state.slots.findIndex((x, i) => !x && i < n); if (free < 0) { toast('空き枠がありません。装備中を外してください'); return false; } state.slots[free] = id; } buildSkillBar(); }));
    const cost = C.upgradeCost(state, id);
    row.append(btn(`強化 ${fmt(cost)}魔晶`, () => C.upgradeSkill(state, id), 'primary', state.gold < cost));
    c.append(row); p.append(c);
  }
}
function pGrow(p) {
  const st = C.heroStats(state), R = D.rankup(state.lv);
  p.append(el('h2', '', `位階「${R.cur.n}」<small>全能力 ×${R.cur.m.toFixed(2)}</small>`));
  p.append(el('p', 'sub', `次の位階「${R.next.n}」はLv${R.next.lv}（あと${R.next.lv - state.lv}）。位階に上限はありません。`));
  p.append(el('dl', 'stats', [['最大HP', fmt(st.hp)], ['攻撃力', fmt(st.atk)], ['防御力', fmt(st.def)], ['攻撃間隔', st.spd.toFixed(2) + '秒'], ['会心率', Math.round(st.crit * 100) + '%'], ['次のLvまで', fmt(C.expNeed(state.lv) - state.exp)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')));
  p.append(el('h2', '', `能力値の割り振り <small>残り ${fmt(state.pts)}pt</small>`));
  for (const [k, n, d] of [['str', '力', '攻撃力'], ['vit', '体', '最大HP'], ['grd', '守', '防御力']]) {
    const r = el('div', 'alloc', `<span><b>${n}</b> ${fmt(state.stat[k])}<small>${d}</small></span>`);
    for (const [l, v] of [['+1', 1], ['+10', 10], ['全部', 1e12]]) r.append(btn(l, () => C.addStat(state, k, v), '', !state.pts));
    p.append(r);
  }
  const row = el('div', 'row'); row.append(btn('おまかせで割り振る', () => C.spreadStats(state), 'primary', !state.pts), btn('自動割り振り ' + (state.autoStat ? 'ON' : 'OFF'), () => { state.autoStat = !state.autoStat; if (state.autoStat) C.spreadStats(state); })); p.append(row);
  p.append(el('h2', '', '装備の鍛錬 <small>上限なし</small>'));
  for (const [k, g] of Object.entries(C.GEAR)) {
    const c = C.gearCost(state, k), a = D.AREAS[c.mat], have = state.mats[c.mat];
    const it = el('article', 'item', `<header><b>${g.n}</b><em>+${state.gear[k]}</em></header><p class="num">1段階ごとに ${g.d}</p><p class="sub">必要：${fmt(c.gold)}魔晶（所持${fmt(state.gold)}）／${a.mat} ${c.n}個（所持${fmt(have)}・${a.n}）</p>`);
    it.append(btn(c.mat > state.unlocked ? `「${a.n}」の解放が必要` : '鍛える', () => C.upgradeGear(state, k), 'primary', state.gold < c.gold || have < c.n)); p.append(it);
  }
  p.append(el('h2', '', '素材'), el('dl', 'stats', D.AREAS.map((a, i) => (i <= state.unlocked ? `<div><dt>${a.mat}</dt><dd>${fmt(state.mats[i])}</dd></div>` : '')).join('')));
  p.append(el('p', 'sub', '今後の大型更新：スキル進化・スキル融合・覚醒・装備製作'));
}
function pWorld(p) {
  p.append(el('h2', '', '世界'));
  D.AREAS.forEach((a, i) => {
    const open = i <= state.unlocked, c = el('article', 'item area' + (state.area === i ? ' here' : '') + (open ? '' : ' closed'));
    const head = el('div', 'ahead'); head.append(thumb(a.boss, 64, !open));
    head.append(el('div', '', `<b>${open ? a.n : '？？？'}</b><p class="sub">推奨Lv ${a.lv}〜　${state.beaten[i] ? '制覇済み' : open ? `ボスまで ${state.progress[i]}/${C.BOSS_NEED}` : `「${D.AREAS[i - 1].n}」制覇で解放`}</p><p class="sub">${open ? `ボス：${a.boss.n}　素材：${a.mat}` : ''}</p>`));
    c.append(head);
    if (open) { const t = el('div', 'thumbs'); a.enemies.forEach((e) => t.append(thumb(e, 44, !state.kills[e.id]))); c.append(t); c.append(btn(state.area === i ? '現在地' : 'ここで戦う', () => { game.setArea(i); F.reset(); setTab('battle'); story(); }, 'primary', state.area === i)); }
    p.append(c);
  });
  const open = state.unlocked >= D.AREAS.length;
  const c = el('article', 'item area' + (C.isEndless(state) ? ' here' : '') + (open ? '' : ' closed'), `<b>${open ? '無限回廊' : '？？？'}</b><p class="sub">${open ? `現在 第${state.endless + 1}層。終わりのない上位世界。色と力を変えた魔物が現れる` : '全エリア制覇で解放される、終わりのない世界'}</p>`);
  if (open) c.append(btn(C.isEndless(state) ? '現在地' : '回廊へ', () => { game.setArea(D.AREAS.length); F.reset(); setTab('battle'); story(); }, 'primary', C.isEndless(state)));
  p.append(c);
}
function pBook(p) {
  const all = [...D.AREAS.flatMap((a) => [...a.enemies, a.boss]), D.RARE], seen = all.filter((e) => state.kills[e.id]).length;
  p.append(el('h2', '', `魔物図鑑 <small>${seen}/${all.length}種</small>`), el('p', 'sub', `総討伐 ${fmt(state.totalKills)}　ボス撃破 ${fmt(state.bossWins)}。同じ魔物を25体倒すと、その力は必ず習得できます。`));
  const grid = el('div', 'book');
  for (const e of all) {
    const k = state.kills[e.id] || 0, b = el('button', 'entry'); b.append(thumb(e, 78, !k), el('span', '', k ? e.n : '？？？'));
    b.onclick = () => { F.unlock(); F.SFX.tap(); const sk = C.SKILL[e.skill]; const body = el('div', 'mbody'); body.append(thumb(e, 190, !k)); body.append(el('div', '', k ? `<p>${elTag(e.el)} 弱点：${D.WEAK[e.el].map((x) => D.ELEMENTS[x].n).join('・') || 'なし'}</p><p>討伐数 ${fmt(k)}</p><p>喰らえる力：${state.skills[e.skill] ? sk.n : '？？？'} ${rankTag(sk.rank)}</p>${e.hint ? `<p class="hint">${e.hint}</p>` : ''}` : '<p class="sub">まだ倒していない魔物。</p>')); modal(k ? e.n : '？？？', body, [{ n: '閉じる' }]); };
    grid.append(b);
  }
  p.append(grid);
}
function pSys(p) {
  p.append(el('h2', '', 'セーブとバックアップ'), el('p', 'sub', saveOk ? '10秒ごとに自動保存、10分ごとに予備セーブも作ります。端末の故障やブラウザのデータ削除に備えて、ときどき書き出してください。' : '⚠ この環境では端末に保存できません。下の書き出しを使ってください。'));
  const box = el('textarea'); box.id = 'backup'; box.rows = 4; box.placeholder = 'ここにバックアップ文字列を貼り付けて「読み込む」'; box.setAttribute('aria-label', 'バックアップ文字列');
  const r1 = el('div', 'row');
  r1.append(btn('文字列を書き出してコピー', () => { save(); box.value = C.exportSave(state); box.select(); const done = () => toast('コピーしました。メモ帳などに保管してください'), fail = () => toast('下の欄を長押しして全選択・コピーしてください'); navigator.clipboard ? navigator.clipboard.writeText(box.value).then(done, fail) : fail(); return false; }, 'primary'));
  r1.append(btn('ファイルに保存', () => { save(); const d = new Date(), z = (n) => String(n).padStart(2, '0'); const a = el('a'); a.href = URL.createObjectURL(new Blob([C.exportSave(state)], { type: 'text/plain' })); a.download = `mukyu-core_Lv${state.lv}_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}.txt`; document.body.append(a); a.click(); a.remove(); toast('保存を開始しました。ダウンロードを確認してください'); return false; }));
  /* renderPanel で入力欄が消えないようにする */
  r1.querySelectorAll('button').forEach((b, i) => { const f = b.onclick; b.onclick = () => { const keep = renderOff; renderOff = true; f(); renderOff = keep; }; });
  p.append(r1, box);
  if (window.self !== window.top) p.append(el('p', 'sub', '※試遊ページ内では「ファイルに保存」が使えないことがあります。文字列の書き出しを使ってください。'));
  const restore = (text) => {
    let s; try { s = C.importSave(text, Date.now()); } catch (e) { modal('読み込めませんでした', `<p>${e.message}</p><p class="sub">現在のデータは変わっていません。</p>`); return; }
    modal('このデータに置き換えますか？', `<p>読み込むデータ：Lv${s.lv}／討伐${fmt(s.totalKills)}</p><p>現在のデータ：Lv${state.lv}／討伐${fmt(state.totalKills)}</p><p class="sub">現在のデータは「直前に戻す」で復元できます。</p>`, [{ n: '置き換える', cls: 'primary', f: () => { save(); store.set(PREV, JSON.stringify(state)); start(s); save(); autoBackup(); setTab('battle'); toast('復元しました'); } }, { n: 'やめる' }]);
  };
  const file = el('input'); file.type = 'file'; file.accept = '.txt,text/plain'; file.hidden = true; file.onchange = () => { const f = file.files[0]; if (f) f.text().then(restore); file.value = ''; };
  const r2 = el('div', 'row'); const b1 = el('button', '', '貼り付けた文字列を読み込む'); b1.onclick = () => restore(box.value); const b2 = el('button', '', 'ファイルから読み込む'); b2.onclick = () => file.click(); r2.append(b1, b2, file); p.append(r2);
  const r3 = el('div', 'row');
  for (const [k, n] of [[AUTO, '予備セーブから戻す'], [PREV, '直前に戻す']]) { const raw = store.get(k); const b = el('button', '', n); b.disabled = !raw; b.onclick = () => { try { restore(C.exportSave(JSON.parse(raw))); } catch (e) { toast('読み込めませんでした'); } }; r3.append(b); }
  p.append(r3);
  p.append(el('h2', '', '演出と音'));
  const s = state.settings, r4 = el('div', 'row');
  r4.append(btn('効果音 ' + (s.sound ? 'ON' : 'OFF'), () => { s.sound = !s.sound; }), btn('画面振動 ' + (s.shake ? 'ON' : 'OFF'), () => { s.shake = !s.shake; }));
  const vol = el('input'); vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = .05; vol.value = s.vol; vol.setAttribute('aria-label', '音量'); vol.oninput = () => { s.vol = +vol.value; }; vol.onchange = () => { F.unlock(); F.SFX.coin(); save(); };
  p.append(r4, el('p', 'sub', '音量'), vol);
  p.append(el('h2', '', '遊び方'), el('p', 'sub', '通常攻撃は自動。スキルは下のボタンで発動します。敵を倒すと魔核がその力を喰らい、スキルを習得します。ボスが赤く光ったら大技の合図。盾のスキルを使うか、ひるみ系で阻止してください。弱点属性は1.7倍。オート発動はボスの大技に合わせた対応をしません。<br>閉じている間も最大12時間ぶん、起動中より低い効率で経験値・魔晶・素材が貯まります。'));
  p.append(el('h2', '', '最初からやり直す'));
  const del = el('button', 'danger', 'データを消去'); del.onclick = () => modal('本当に消去しますか？', '<p>現在の冒険をすべて消して最初から始めます。直前のデータは「直前に戻す」に残ります。</p>', [{ n: '消去する', cls: 'danger', f: () => { store.set(PREV, JSON.stringify(state)); start(C.newState(Date.now())); save(); autoBackup(); setTab('battle'); story(); } }, { n: 'やめる' }]); p.append(del);
  p.append(el('p', 'sub', `無窮の魔核 v${D.VERSION}`));
}
let renderOff = false;
const realRender = renderPanel;
renderPanel = function () { if (!renderOff) realRender(); };

/* ---- 放置報酬 ---- */
function welcome() {
  if (stopped) return;
  const before = state.lv, r = C.offline(state, Date.now()); save();
  if (!r) return;
  const h = Math.floor(r.sec / 3600), m = Math.floor((r.sec % 3600) / 60);
  F.SFX.level(); dirty = true; buildSkillBar();
  modal('不在の間の成果', `<p class="sub">${h ? h + '時間' : ''}${m}分${r.capped ? '（上限の12時間）' : ''}</p><dl class="stats"><div><dt>討伐</dt><dd>${fmt(r.kills)}</dd></div><div><dt>経験値</dt><dd>${fmt(r.exp)}</dd></div><div><dt>魔晶</dt><dd>${fmt(r.gold)}</dd></div><div><dt>素材</dt><dd>${fmt(r.mats)}</dd></div></dl><p>Lv ${before} → <b>${state.lv}</b></p>`, [{ n: '受け取る', cls: 'primary' }]);
}

/* ---- 起動とループ ---- */
function boot() {
  const fresh = !store.get(KEY) && !store.get(AUTO);
  start(load());
  const cv = $('#cv'), g = cv.getContext('2d'); cv.width = F.W; cv.height = F.H;
  A.coreIcon($('#logo').getContext('2d'), 96);
  document.querySelectorAll('#tabs button').forEach((b) => (b.onclick = () => { F.unlock(); F.SFX.tap(); setTab(b.dataset.t); }));
  $('#bossbtn').onclick = () => { F.unlock(); if (game.bossMode) game.retreat(); else if (game.challenge()) { F.reset(); F.SFX.warn(); F.say(C.isEndless(state) ? '階層の主、出現' : D.AREAS[state.area].boss.n, '#ff6a7a', 1.6, 46); } drain(); };
  $('#autobtn').onclick = () => { F.unlock(); F.SFX.tap(); state.autoSkill = !state.autoSkill; save(); };
  $('#goalbox').onclick = () => setTab('world');
  document.addEventListener('pointerdown', () => F.unlock(), { capture: true });
  document.addEventListener('keydown', (e) => { const n = +e.key; if (n >= 1 && n <= 6) { F.unlock(); game.use(n - 1); drain(); } });
  let hiddenAt = null;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); hiddenAt = Date.now(); frozen = true; } else { frozen = false; if (hiddenAt) { welcome(); hiddenAt = null; last = performance.now(); } } });
  window.addEventListener('pagehide', () => { if (!document.hidden) save(); });
  /* 別のタブで同じゲームを開いた場合は、古い方の保存を止める（巻き戻りと二重報酬の防止） */
  window.addEventListener('storage', (e) => { if (e.key === KEY + '-owner' && e.newValue !== me) { stopped = true; game = Object.assign(game, { tick() {} }); queue.length = 0; modal('別の画面でゲームが開かれました', '<p>こちらの画面は停止しました。ここで続けるには再読み込みしてください。</p>', [{ n: '再読み込み', f: () => location.reload() }]); } });
  const me = String(Math.random()); store.set(KEY + '-owner', me);

  setTab('battle');
  if (fresh) modal('無窮の魔核', '<p class="story">喰らうほどに、際限なく強くなる。</p><p class="sub">通常攻撃は自動です。下のスキルボタンで力を放ち、敵を倒して新しい能力を喰らいましょう。</p>', [{ n: 'はじめる', cls: 'primary', f: () => story() }], 'shine');
  else { if (loadNote) modal('お知らせ', `<p>${loadNote}</p>`); welcome(); }
  save();

  let last = performance.now(), acc = 0, t = 0, uiT = 0, saveT = 0, backT = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; t += dt;
    if (document.hidden) return;
    /* 長い停止（画面ロックなど）は放置報酬に切り替える */
    if (Date.now() - state.lastSeen > 90000 && !frozen) welcome();
    const paused = !$('#modal').hidden;
    if (!paused) { acc += dt; while (acc >= .05) { game.tick(.05); acc -= .05; } drain(); }
    if (tab === 'battle') F.render(g, game, t, dt);
    if ((uiT += dt) > .1) { uiT = 0; updateBattle(); }
    if ((saveT += dt) > 10) { saveT = 0; save(); if (dirty && (tab === 'world' || tab === 'book')) renderPanel(); }
    if ((backT += dt) > 600) { backT = 0; autoBackup(); }
  }
  requestAnimationFrame(frame);
  setTimeout(autoBackup, 30000);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__game = () => game;
}
boot();
})();
