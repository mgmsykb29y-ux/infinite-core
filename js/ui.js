/* 画面・操作・保存 */
(function () {
const D = window.DATA, C = window.CORE, A = window.ART, F = window.FXS, T = window.TUTORIAL, fmt = F.fmt;
/* デバッグ用の保存枠は、本編とは別の名前にする */
const SLOT = window.MODE && window.MODE.debug ? '-debug' : '';
const KEY = 'mukyu-core-save' + SLOT, AUTO = 'mukyu-core-auto' + SLOT, PREV = 'mukyu-core-prev' + SLOT;
const $ = (q) => document.querySelector(q);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const mem = {};
const store = {
  get(k) { try { return localStorage.getItem(k) ?? mem[k] ?? null; } catch (e) { return mem[k] ?? null; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
};

const BASEIDS = new Set(window.DATA.SKILLS.map((k) => k.id));
let state, game, tab = 'battle', saveOk = true, dirty = true, frozen = false, stopped = false, loadNote = '';
function load() {
  const now = Date.now();
  for (const k of [KEY, AUTO]) {
    const raw = store.get(k); if (!raw) continue;
    try { const parsed = JSON.parse(raw), s = C.sanitize(parsed, now); if (parsed.v === 1) { store.set(PREV + '-v1', raw); loadNote = '世界が広がる大型更新です。これまでの成長は引き継ぎました。新しい土地が間に追加されています。'; } if (k === AUTO) loadNote = '本体のセーブが読めなかったため、予備セーブから復元しました。'; return s; }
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
  state = s; game = new C.Game(state); F.options = state.settings; applySettings(); F.reset(); T.reset(); dirty = true; buildSkillBar();
}

/* ---- モーダル（alert/confirm は使わない） ---- */
const queue = [];
/* ボスを倒した直後は、撃破の場面が終わるまで画面を重ねない */
const HOLD = 2600;
let holdUntil = 0, holdTimer;
const holding = () => queue.length > 0 && performance.now() < holdUntil;
function modal(title, body, buttons = [{ n: 'OK' }], cls = '') { queue.push({ title, body, buttons, cls }); if (queue.length === 1) showModal(); }
function showModal() {
  const m = queue[0], box = $('#modal'); if (!m) { box.hidden = true; return; }
  clearTimeout(holdTimer);
  if (performance.now() < holdUntil) { box.hidden = true; holdTimer = setTimeout(showModal, holdUntil - performance.now() + 20); return; }
  /* victory は下に寄せて、戦いの場を見えるままにする */
  const low = m.cls.includes('victory'); box.className = low ? 'low' : '';
  box.hidden = false; box.innerHTML = ''; const card = el('div', 'card ' + m.cls); card.append(el('h2', '', m.title));
  if (typeof m.body === 'string') card.append(el('div', 'mbody', m.body)); else card.append(m.body);
  const row = el('div', 'mrow');
  m.buttons.forEach((b) => { const x = el('button', b.cls || '', b.n); x.onclick = () => { F.unlock(); F.SFX.tap(); queue.shift(); b.f && b.f(); showModal(); }; row.append(x); if (low) { x.disabled = true; setTimeout(() => { x.disabled = false; }, 450); /* 連打の勢いで押してしまわないように */ } });
  card.append(row); box.append(card);
}
let toastT;
function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

const typeTag = (t) => `<span class="type t-${t}">${D.TYPES[t]}</span>`;
const rankTag = (r) => `<span class="rank" style="--c:${D.RANKS[r].c}">${D.RANKS[r].n}</span>`;
const elTag = (e) => `<span class="elm" style="--c:${D.ELEMENTS[e].c}">${D.ELEMENTS[e].n}</span>`;
const thumbs = new Map();
function thumb(def, size = 56, hidden = false) {
  let small = thumbs.get(def.id); if (!small) { small = el('canvas'); small.width = small.height = 130; small.getContext('2d').drawImage(A.sprite(def), 25, 25, 550, 550, 0, 0, 130, 130); thumbs.set(def.id, small); }
  const c = el('canvas', 'thumb' + (hidden ? ' unknown' : '')); c.width = c.height = 130; c.style.width = c.style.height = size + 'px'; c.getContext('2d').drawImage(small, 0, 0); return c;
}

/* ---- 戦闘画面のスキルボタン ---- */
function buildSkillBar() {
  const box = $('#skills'); box.innerHTML = '';
  for (let i = 0; i < 6; i++) {
    const b = el('button', 'skill'); const id = state.slots[i], open = i < C.slotCount(state);
    if (!open) { b.classList.add('locked'); b.innerHTML = '<small>未解放</small>'; b.onclick = () => toast(C.slotHint(state)); }
    else if (!id) { b.classList.add('empty'); b.innerHTML = '<small>＋ 装備する</small>'; b.onclick = () => setTab('skill'); }
    else { const k = C.SKILL[id]; b.classList.add('t-' + k.type); window.UIX.skillBtn(b, id); if (k.shield || (k.st && k.st[0] === 'stun')) b.classList.add('guard'); b.style.setProperty('--e', D.ELEMENTS[k.el].c); b.innerHTML = `<b>${k.n}</b><small><em>${D.ELEMENTS[k.el].n}</em>${D.TYPES[k.type]}</small><i></i>`; b.onclick = () => { F.unlock(); if (!game.use(i)) F.SFX.tap(); drain(); }; }
    box.append(b);
  }
}
function updateBattle() {
  if ($('#skills').children.length && [...$('#skills').children].filter((b) => !b.classList.contains('locked')).length !== C.slotCount(state)) buildSkillBar();
  [...$('#skills').children].forEach((b, i) => { const id = state.slots[i], v = b.querySelector('i'); if (!v || !id) return; const cd = game.cds[id] || 0; v.style.height = Math.min(100, (cd / C.cooldown(state, id)) * 100) + '%'; v.textContent = ''; b.dataset.cd = cd > 0 ? Math.ceil(cd) : ''; b.classList.toggle('ready', cd <= 0); });
  const st = C.heroStats(state), h = game.hero;
  $('#hpfill').style.width = Math.max(0, h.hp / st.hp) * 100 + '%'; $('#shfill').style.width = Math.min(1, h.shield / st.hp) * 100 + '%';
  $('#hptext').textContent = `HP ${fmt(Math.max(0, h.hp))} / ${fmt(st.hp)}${h.shield > 0 ? '　盾 ' + fmt(h.shield) : ''}`;
  const xp = C.expNeed(state.lv);
  $('#lv').textContent = 'Lv ' + state.lv; $('#title').textContent = D.rankup(state.lv).cur.n; $('#expfill').style.width = (state.exp / xp) * 100 + '%'; $('#gold').textContent = fmt(state.gold);
  const end = C.isEndless(state), run = end ? state.run : null, ready = game.bossReady(), need = game.need();
  const trial = game.trial !== null && game.trial !== undefined ? C.TRIALS[game.trial] : null;
  const area = end ? null : D.AREAS[state.area], rg = end ? 0 : state.region[state.area], prog = Math.min(need, end ? state.endlessKills : state.progress[state.area]);
  const boss = end ? '階層の主' : area.boss.n, done = !end && state.beaten[state.area];
  const hunt = game.bountyAt !== null && game.bountyAt !== undefined ? C.BOUNTY[game.bountyAt] : null;
  $('#areaname').textContent = hunt ? '賞金首' : trial ? '高難易度の試練' : end ? (run ? `挑戦 第${state.endless + 1}層〈${window.NAMES.zone(state.endless + 1)}〉` : `稼ぎ場 第${state.endless + 1}層〈${window.NAMES.zone(state.endless + 1)}〉`) : `${area.n} 第${rg + 1}区`;
  let goal, next;
  if (hunt) goal = `${hunt.n}　${hunt.abil.map((a) => C.ABIL[a][0]).join('・')}`;
  else if (trial) goal = `${trial.n} と交戦中`;
  else if (end && !run) goal = '魔物を狩って力を蓄える';
  else if (game.bossMode) goal = `${boss} と交戦中`;
  else if (game.enemy && game.enemy.elite) goal = '番人と交戦中';
  else if (done && (area.hidden || state.area < state.unlocked)) goal = area.hidden ? '制覇済みの秘境' : '制覇済み。「世界」から次の地へ';
  else if (done && state.area < state.unlocked) goal = '制覇済み。「世界」から次の地へ';
  else if (ready) goal = `${boss} に挑戦できる！`;
  else if (game.eliteDue()) goal = 'まもなく番人が現れる';
  else goal = `あと${need - prog}体で ${end || rg === 2 ? boss + 'に挑戦' : '番人が出現'}`;
  const R = D.rankup(state.lv);
  if (hunt) next = state.bounty[hunt.id] ? '再討伐：魔晶・素材・遺片' : `討伐でスキル「${C.SKILL[hunt.skill].n}」`;
  else if (trial) next = state.trials[trial.ken] ? '再挑戦：魔晶と素材' : `突破で権能「${C.KENID[trial.ken].n}」`;
  else if (end) next = run ? `自己記録 第${state.deep}層／制約の倍率×${C.runMult(run)}` : '深くへは「回廊に挑む」';
  else if (done) next = `素材「${area.mat}」集めに最適`;
  else if (area.hidden) next = `制覇で権能「${C.KENID[C.SECRETS[area.id].ken].n}」`;
  else next = `制覇で：${state.area + 1 < D.MAIN ? D.AREAS[state.area + 1].n : '無限回廊'}解放・強化上限UP${D.UNLOCK[area.id] && D.UNLOCK[area.id] !== '無限回廊' ? '・' + D.UNLOCK[area.id] : ''}`;
  $('#goal').textContent = goal; $('#next').textContent = next; $('#tier').textContent = [`次の位階「${R.next.n}」Lv${R.next.lv}`, ...window.UIX.tierLine().split('　／　'), window.UIX.burstNext ? window.UIX.burstNext() : ''].filter(Boolean).join('　｜　');
  const pips = $('#pips'); pips.hidden = end || !!trial || !!hunt;
  if (!end) [...pips.children].forEach((x, i) => { x.firstChild.style.width = (done || i < rg ? 100 : i === rg ? (prog / need) * 100 : 0) + '%'; });
  const bb = $('#bossbtn');
  bb.textContent = game.bossMode ? '撤退する' : ready ? 'ボスに挑む' : end || rg === 2 ? `ボス ${prog}/${need}` : `番人まで ${prog}/${need}`;
  bb.disabled = !game.bossMode && !ready; bb.classList.toggle('glow', ready && !game.bossMode);
  if (end && !trial && !hunt && !(game.lordAt >= 0 && game.lordAt !== null)) { bb.textContent = run ? '帰還する' : '回廊に挑む'; bb.disabled = false; bb.classList.remove('glow'); }
  const ab = $('#autobtn'); ab.textContent = 'オート発動 ' + (state.autoSkill ? 'ON' : 'OFF'); ab.setAttribute('aria-pressed', state.autoSkill);
}

/* ---- 出来事の処理 ---- */
let lastLevelFx = 0;
function drain() {
  const evs = game.events.splice(0);
  let winEnemy = game.enemy;
  for (const e of evs) {
    F.event(e); window.UIX.event(e);
    if (e.t === 'spawn') winEnemy = game.enemy;
    if (e.t === 'win' && e.boss) holdUntil = performance.now() + HOLD;
    if (e.t === 'win' && winEnemy) { F.kill(winEnemy, e.boss || e.elite, e.rare); if ((e.boss || e.elite) && (e.exp || e.gold)) toast(`+${fmt(e.exp)}経験値　+${fmt(e.gold)}魔晶　素材+${e.mats}`); dirty = true; }
    if (e.t === 'level' && performance.now() - lastLevelFx > 700) { lastLevelFx = performance.now(); F.levelUp(e.lv); dirty = true; }
    if (e.t === 'learn') {
      const k = C.SKILL[e.id]; F.SFX.learn(); buildSkillBar(); dirty = true;
      if (/【固有|【覚醒|【秘伝/.test(k.d) && k.rank >= 3) modal('魔核が力を喰らった', `<div class="get" style="--c:${D.RANKS[k.rank].c}">${rankTag(k.rank)} ${elTag(k.el)}<strong>${k.n}</strong><p>${k.d}</p></div><p class="sub">空き枠があれば自動で装備します。「スキル」で入れ替えできます。</p>`, [{ n: '手に入れた' }], 'shine');
      else { if (performance.now() >= holdUntil) F.say(`スキル習得「${k.n}」`, D.RANKS[k.rank].c, 2, 36); /* ボス撃破の文字は隠さない */ toast(`新スキル「${k.n}」（${D.TYPES[k.type]}）を習得`); }
    }
    if (e.t === 'eat') { dirty = true; }
    if (e.t === 'trialwin') { dirty = true; save(); if (!e.first) toast('試練を再び突破した'); }
    if (e.t === 'ken') { const k = C.KENID[e.id]; dirty = true; save(); modal('権能を手に入れた', `<div class="get" style="--c:${C.FAM[k.fam].c}"><span class="rank" style="--c:${C.FAM[k.fam].c}">${C.FAM[k.fam].n}の系統</span><strong>${k.n}</strong><p>${k.d}</p></div><p class="sub">「装備」の「権能」で付け替えできます。</p>`, [{ n: '宿した' }], 'shine'); }
    if (e.t === 'found') { const a = D.AREAS[e.area]; dirty = true; save(); modal('秘境を発見', `<div class="get" style="--c:#ffd45a"><strong>${a.n}</strong><p>${a.story}</p></div><p class="sub">「世界」の「秘境」から向かえます。</p>`, [{ n: '心に刻む' }], 'shine'); }
    if (e.t === 'evolved') { buildSkillBar(); dirty = true; }
    if (e.t === 'rankup') { F.SFX.learn(); modal('存在の位階が上がった', `<div class="get" style="--c:#ffd876"><strong>${e.n}</strong><p>全能力が上昇し、姿が変化した</p></div>`, [{ n: '受け入れる' }], 'shine'); }
    if (e.t === 'eliteready') { F.say('番人の気配…！', '#ffb050', 1.6); F.SFX.warn(); }
    if (e.t === 'region') { F.say(`第${e.n}区へ到達`, '#9fffd0', 2.2); dirty = true; save(); }
    if (e.t === 'slot') { buildSkillBar(); toast('スキル枠が増えた'); }
    if (e.t === 'bossready') { F.say('ボスに挑戦可能！', '#ff8a96', 2); F.SFX.warn(); }
    if (e.t === 'floor') { F.say(`無限回廊 第${e.n}層`, '#d8a8ff', 2.4); dirty = true; save(); }
    if (e.t === 'clear') {
      const a = D.AREAS[e.area], nx = !a.hidden && e.area + 1 < D.MAIN ? D.AREAS[e.area + 1] : null;
      buildSkillBar(); save();
      if (a.hidden) { modal(`秘境「${a.n}」制覇`, `<p>${a.boss.n}の力が、権能となって宿った。</p>`, [{ n: '手に入れた' }], 'shine victory'); continue; }
      modal(`${a.n} 制覇`, `<p>${a.boss.n}の魂が、胸の魔核に溶けていく。</p><ul class="unlock">${C.UNLOCKS.filter((u) => u.area === e.area + 1).map((u) => `<li class="gain">新要素解放：${u.n}<small>${window.UIX.what[u.k] || ''}</small></li>`).join('')}${e.area + 1 === D.BASE ? '<li class="gain">第3段階解放：上位世界・試練・秘境・権能、そして無限回廊</li>' : ''}<li>新天地：${nx ? nx.n : '無限回廊'}</li><li>強化上限：スキルLv${C.skillCap(state)}・装備+${C.gearCap(state)}まで</li>${D.UNLOCK[a.id] && D.UNLOCK[a.id] !== '無限回廊' ? `<li>特典：${D.UNLOCK[a.id]}</li>` : ''}</ul>`, [{ n: nx ? '次の地へ進む' : '回廊へ進む', cls: 'primary', f: () => { game.setArea(e.area + 1); F.reset(); dirty = true; story(); } }, { n: 'ここに残る' }], 'shine victory');
    }
    if (e.t === 'lose') {
      F.SFX.lose(); F.say('力尽きた…', '#ff7080', 2);
      if (e.boss || e.elite) {
        const body = `<p>何も失っていません。</p><p class="gain">魔核が敵を解析した（${e.stacks}/10）<br>次の挑戦は 与ダメージ+${e.stacks * 10}％・被ダメージ-${e.stacks * 6}％</p>${e.boss && e.hint ? `<p class="hint">攻略の手がかり：${e.hint}</p>` : ''}<p class="sub">${e.boss ? '「成長」「装備」「スキル」を見直すのも効果的です。' : '数体倒すと番人がもう一度現れます。'}</p>`;
        if (e.boss || e.stacks === 1) modal('敗北', body); else toast(`番人に敗北。解析 ${e.stacks}/10（有利になりました）`);
      }
    }
  }
}
function story() {
  if (!$('#story').hidden) return;
  const i = state.area, key = D.AREAS[i] ? D.AREAS[i].id : 'endless'; if (state.seenStory.includes(key)) return; state.seenStory.push(key);
  const a = D.AREAS[i];
  if (a) modal(a.n, `<p class="sub">${D.CHAPTERS[a.ch]}${a.hidden ? '' : `（${i + 1}/${D.MAIN}）`}</p><p class="story">${a.story}</p>`, [{ n: '進む' }]);
  else modal('無限回廊', '<p class="story">神を喰らった先に、扉があった。その向こうに終わりはない。上位の世界が、層をなしてあなたを待っている。</p>', [{ n: '踏み込む' }]);
}

/* ---- 各タブ ---- */
function setTab(t) { if (t !== tab && (t === 'world' || t === 'book')) chapterView = null; tab = t; dirty = true; document.body.dataset.tab = t; setMini(); document.querySelectorAll('#tabs button, #subtabs button[data-t]').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === t)); $('#panel').scrollTop = 0; renderPanel(); }
let skillAim = 'all', skillDown = true;
const SORTS = [['rank', '階級順'], ['lv', 'レベル順'], ['pro', '熟練度順'], ['pow', '威力順'], ['el', '属性順'], ['new', '習得順']];
/* 降順：階級・Lv・熟練度・威力は大きい順、習得は新しい順、属性は並びを逆に */
function sortSkills(list) {
  const order = Object.keys(D.ELEMENTS), got = Object.keys(state.skills);
  const key = { rank: (id) => C.SKILL[id].rank, lv: (id) => state.skills[id].lv, pro: (id) => state.skills[id].pro, pow: (id) => (C.SKILL[id].pow || 0) * (C.SKILL[id].hits || 1) * C.skillPower(state, id), el: (id) => order.indexOf(C.SKILL[id].el), new: (id) => got.indexOf(id) }[skillSort];
  return list.sort((a, b) => (skillDown ? key(b) - key(a) : key(a) - key(b)) || C.SKILL[b].rank - C.SKILL[a].rank);
}
function sortRow() {
  const so = el('select'); so.setAttribute('aria-label', '並び順'); so.dataset.k = 'sort'; so.innerHTML = SORTS.map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); so.value = skillSort; so.onchange = () => { skillSort = so.value; renderPanel(); };
  const dir = btn(skillDown ? '降順 ↓' : '昇順 ↑', () => { skillDown = !skillDown; }, 'dir'); dir.dataset.k = 'sortdir';
  return [so, dir];
}
let showCourses = false, allMissions = false, allSkills = false, allMats = false;
let bookView = 'foe', worldView = 'map', gearView = 'gear', skillFilter = 'all', skillSort = 'rank', typeFilter = 'all', skillView = 'list', chapterView = null, fuseA = null, fuseB = null, foeOnly = false;
function chapterChips(maxArea) {
  const a = D.AREAS[state.area < D.MAIN ? state.area : Math.min(state.unlocked, D.MAIN - 1)], top = D.AREAS[Math.min(maxArea, D.MAIN - 1)].ch;
  if (chapterView === null || chapterView > top) chapterView = a.ch;
  const box = el('div', 'chapters'); box.setAttribute('aria-label', '章を選ぶ');
  for (let i = 0; i <= top; i++) { const b = el('button', 'ch' + (i % 4), String(i + 1) + '章'); b.setAttribute('aria-pressed', i === chapterView); b.onclick = () => { chapterView = i; renderPanel(); }; box.append(b); }
  return box;
}
function skillCard(id) { const k = C.SKILL[id]; return `<div class="get" style="--c:${D.RANKS[k.rank].c}">${typeTag(k.type)} ${rankTag(k.rank)} ${elTag(k.el)}<strong>${k.n}</strong><p>${k.d}</p></div>`; }
function pFuse(p) {
  if (fuseA && !state.skills[fuseA]) fuseA = null; if (fuseB && !state.skills[fuseB]) fuseB = null;
  p.append(el('h2', '', 'スキル融合 <small>素材のスキルは失われない</small>'), el('p', 'sub', 'Lv5以上のスキルを2つ選びます。一般級どうしは希少級まで。同じ階級どうしは1段階上がることがあり、違う階級なら高いほうになります。'));
  window.UIX.recommend(p, (a, b) => { const id = C.fuse(state, a, b, (x) => game.emit(x)); if (!id) return false; F.celebrate('evolve'); drain(); fuseA = fuseB = null; modal(C.SKILL[id].secret ? '秘伝融合に成功' : '融合に成功', skillCard(id) + '<p class="sub">「スキル一覧」で装備できます。</p>', [{ n: '手に入れた' }], 'shine'); });
  p.append(el('h2', '', '自分で選んで融合'));
  const pick = el('div', 'fusepick');
  for (const [i, id] of [fuseA, fuseB].entries()) { const b = btn(id ? C.SKILL[id].n : `素材${i + 1}`, () => { if (i) fuseB = null; else fuseA = null; }, id ? 'filled t-' + C.SKILL[id].type : 'empty'); pick.append(b); if (!i) pick.append(el('span', '', '＋')); }
  p.append(pick);
  if (fuseA && fuseB) {
    const f = C.fusion(state, fuseA, fuseB, window.UIX.cat), c = el('article', 'item fuseout t-' + f.out.type);
    c.innerHTML = skillCard(f.id) + (f.secret ? '<p class="gain">秘伝の組み合わせ！</p>' : '') + (C.isNewEffect(state, f) ? `<p class="gain">未発見の固有効果「${f.out.react}」！</p>` : '') + `<p class="cost"><span class="${state.gold >= f.cost.gold ? 'ok' : 'ng'}">魔晶 ${fmt(f.cost.gold)}</span><span class="${state.mats[f.cost.mat] >= f.cost.n ? 'ok' : 'ng'}">${D.AREAS[f.cost.mat].mat} ${fmt(state.mats[f.cost.mat])}/${f.cost.n}</span></p>`;
    const go = btn(f.sealed ? '封印中の力は融合できない' : f.owned ? (/^f[zh]/.test(f.had || '') ? '習得済み（下の「作り直し」で固有効果）' : '習得済み') : f.low ? '素材はLv5以上が必要' : '融合する！', () => { const id = C.fuse(state, fuseA, fuseB, (x) => game.emit(x), window.UIX.cat); if (!id) return false; F.celebrate('evolve'); drain(); fuseA = fuseB = null; modal(C.SKILL[id].secret ? '秘伝融合に成功' : '融合に成功', skillCard(id) + '<p class="sub">「スキル一覧」で装備できます。</p>', [{ n: '手に入れた' }], 'shine'); }, 'evolve', !f.ok); go.dataset.k = 'fuse'; c.append(go); p.append(c);
  }
  window.UIX.fuseExtra(p);
  p.append(el('h2', '', '素材を選ぶ'));
  const grid = el('div', 'fusegrid');
  const one = fuseA && !fuseB ? fuseA : !fuseA ? fuseB : null, known = one ? C.knownEffects(state) : null;
  const fresh = (id) => !!one && id !== one && C.isNewEffect(state, C.fusion(state, one, id), known);
  if (one) p.append(el('p', 'sub', '<i class="newfx">新</i> の印は、まだ持っていない固有効果が生まれる相手です。'));
  { const r = el('div', 'filters sorting'); r.append(...sortRow()); p.append(r); }
  sortSkills(Object.keys(state.skills)).forEach((id) => { const k = C.SKILL[id], lv = state.skills[id].lv, b = btn(`${fresh(id) ? '<i class="newfx">新</i>' : ''}${k.n}<small>${D.ELEMENTS[k.el].n}・${D.RANKS[k.rank].n}・Lv${lv}</small>`, () => { if (fuseA === id) fuseA = null; else if (fuseB === id) fuseB = null; else if (!fuseA) fuseA = id; else fuseB = id; $('#panel').scrollTop = 0; }, 't-' + k.type + (fuseA === id || fuseB === id ? ' on' : ''), lv < 5); grid.append(b); });
  p.append(grid, el('h2', '', `秘伝の組み合わせ <small>${Object.keys(state.secrets).length}/${C.SECRET.length}</small>`));
  p.append(el('ul', 'secrets', C.SECRET.map((h) => (state.secrets[h.id] ? `<li class="found">★ ${h.n}</li>` : `<li>？？？ ― ${h.hint}${h.awk > state.awaken.n ? '（覚醒が必要）' : ''}</li>`)).join('')));
}
function pAwaken(p) {
  if (!C.has(state, 'awaken')) return;
  const q = C.awakenNeed(state), n = state.awaken.n, ok = C.canAwaken(state), done = state.beaten.filter(Boolean).length;
  p.append(el('h2', '', `覚醒 <small>${n ? '現在：第' + n + '覚醒「' + C.awakenName(n) + '」' : 'まだ眠っている'}</small>`));
  const mk = (good, t) => `<span class="${good ? 'ok' : 'ng'}">${t}</span>`;
  const box = el('article', 'item awake' + (ok ? ' ready' : ''), `<header><b>第${q.n}覚醒「${C.awakenName(q.n)}」</b></header><p class="sub">全能力+9%に加えて、道を1つ選んで伸ばす${q.n <= 6 ? '。覚醒の固有スキルを習得' : ''}</p><p class="cost">${mk(state.lv >= q.lv, 'Lv' + q.lv)}${mk(done >= q.areas, '制覇' + done + '/' + q.areas)}${mk(state.gold >= q.gold, '魔晶' + fmt(q.gold))}${mk(state.mats[q.mat] >= q.count, D.AREAS[q.mat].mat + fmt(state.mats[q.mat]) + '/' + q.count)}</p>`);
  box.id = 'awakebox';
  const row = el('div', 'picks');
  for (const [k, v] of Object.entries(C.PICKS)) { const b = btn(`${v.n}<small>${v.d}（${state.awaken[k]}回）</small>`, () => { if (!C.awaken(state, k, (x) => game.emit(x))) return false; F.celebrate('awaken'); drain(); modal(`第${state.awaken.n}覚醒`, `<div class="get" style="--c:#9ffcff"><strong>${C.awakenName(state.awaken.n)}</strong><p>${v.n}。魔核が新たな力に目覚めた</p></div>`, [{ n: '受け入れる' }], 'shine'); }, 'pk-' + k, !ok); b.dataset.k = 'awaken'; row.append(b); }
  box.append(row); p.append(box);
}
/* ---- 戦闘中の操作ボタン ---- */
/* 画面上の位置 ⇔ 戦闘の絵の中の位置 */
let mini = false;
function fit() { const cv = $('#cv'), w = cv.clientWidth, h = cv.clientHeight, k = Math.min(w / cv.width, h / cv.height) || 1; return { k, ox: (w - cv.width * k) / 2, oy: (h - cv.height * k) / 2 }; }
function toScreen(x, y) { const f = fit(), [cx, cy] = F.toCanvas(x, y, mini); return [f.ox + cx * f.k, f.oy + cy * f.k]; }
function toWorld(ev) { const f = fit(), r = $('#cv').getBoundingClientRect(); return F.toWorld((ev.clientX - r.left - f.ox) / f.k, (ev.clientY - r.top - f.oy) / f.k, mini); }
function setMini() {
  mini = tab !== 'battle' && state.settings.mini !== false;
  document.body.classList.toggle('mini', mini);
  const cv = $('#cv'), h = mini ? F.MH : F.H; if (cv.height !== h) cv.height = h;
}
function updateRush() {
  const g = game, c = g.core, r = g.rush, cb = $('#corebtn'), box = $('#rush'), fb = $('#finishbtn');
  cb.hidden = !c;
  if (c) { const [x, y] = toScreen(F.FX + c.x * 95, F.FY + c.y * 70); const st = $('#stage'); cb.style.left = Math.max(34, Math.min(st.clientWidth - 34, x)) + 'px'; cb.style.top = Math.max(34, Math.min(st.clientHeight - 34, y)) + 'px'; cb.style.setProperty('--p', (c.t / c.max) * 100 + '%'); }
  box.hidden = !r;
  if (r) {
    const head = $('#rushhead'), slashing = r.phase === 'slash';
    head.children[0].textContent = slashing ? (r.auto ? '追撃中（オート）' : window.PSTYLE ? window.PSTYLE.rushWord('なぞって斬れ！') : 'なぞって斬れ！') : '締めの一撃！';
    head.children[1].textContent = `${r.show || r.n} 斬`; head.children[2].style.width = Math.max(0, r.t / (slashing ? r.max : C.RUSH.finish)) * 100 + '%';
    fb.hidden = slashing;
    if (!slashing) { const now = g.finishGrade() === 2; fb.classList.toggle('now', now); fb.lastElementChild.textContent = r.auto ? 'おまかせ' : now ? '今！' : '待て'; fb.firstElementChild.style.transform = `scale(${1 + Math.max(0, r.t - C.RUSH.perfect[0] - .15) * 1.15})`; }
  }
  const ab = $('#rushbtn'), has = C.has(state, 'core'); ab.hidden = !has; ab.parentElement.classList.toggle('three', has); ab.textContent = '追撃：' + (state.settings.autoRush ? 'オート' : '手動'); ab.setAttribute('aria-pressed', !!state.settings.autoRush);
}
function bindRush() {
  let last = null;
  const box = $('#rush');
  const cut = (ev, angle) => { const [x, y] = toWorld(ev); F.aim(x, y, angle); if (game.slash()) drain(); };
  box.onpointerdown = (ev) => { ev.preventDefault(); F.unlock(); try { box.setPointerCapture(ev.pointerId); } catch (e) {} last = [ev.clientX, ev.clientY]; cut(ev, null); };
  box.onpointermove = (ev) => { if (!last) return; const dx = ev.clientX - last[0], dy = ev.clientY - last[1]; if (Math.hypot(dx, dy) < 30) return; last = [ev.clientX, ev.clientY]; cut(ev, Math.atan2(dy, dx)); };
  box.onpointerup = box.onpointercancel = () => (last = null);
  $('#finishbtn').onpointerdown = (ev) => { ev.preventDefault(); ev.stopPropagation(); F.unlock(); game.finish(); drain(); updateStage(); };
  $('#finishbtn').onclick = (ev) => { if (ev.detail === 0) { game.finish(); drain(); } };
  $('#corebtn').onpointerdown = (ev) => { ev.preventDefault(); F.unlock(); game.breakCore(); drain(); updateStage(); };
  $('#corebtn').onclick = (ev) => { if (ev.detail === 0) { game.breakCore(); drain(); } };
  $('#rushbtn').onclick = () => { F.unlock(); F.SFX.tap(); state.settings.autoRush = !state.settings.autoRush; save(); updateRush(); };
  /* スマホでは、押して消えたボタンの「クリック」が下の絵に届くことがある。絵の上で押し始めた時だけ戦闘へ移る */
  let onView = false;
  document.addEventListener('pointerdown', (ev) => { onView = ev.target === $('#cv'); }, { capture: true });
  $('#cv').onclick = () => { const ok = onView; onView = false; if (mini && ok) setTab('battle'); };
  document.addEventListener('keydown', (ev) => { if (ev.code !== 'Space' || /TEXTAREA|INPUT|BUTTON/.test(ev.target.tagName)) return; ev.preventDefault(); if (game.core) game.breakCore(); else if (game.rush) { if (game.rush.phase === 'slash') game.slash(); else game.finish(); } drain(); });
}
function updateStage() {
  const s = state, h = game.hero, e = game.enemy;
  updateRush();
  const bb = $('#burstbtn'); bb.hidden = !C.has(s, 'burst');
  const fv = game.fever, full = s.burst >= 100 && !fv, on = !!fv || h.burstT > 0;
  bb.style.setProperty('--p', (on ? 100 : s.burst) + '%'); bb.classList.toggle('ready', full); bb.classList.toggle('on', on); bb.lastElementChild.textContent = on ? '暴走中' : full ? '押せ！' : Math.floor(s.burst) + '%';
  const pb = $('#parrybtn'), charging = !!(C.has(s, 'parry') && e && !e.done && e.charge > 0 && h.hp > 0);
  pb.hidden = !charging || !!game.rush;
  if (charging) { const now = !e.parryLock && e.charge <= game.parryWindow(); pb.className = e.parryLock ? 'locked' : now ? 'now' : ''; pb.firstElementChild.textContent = e.parryLock ? '早すぎた' : now ? '今だ！見切れ！' : '見切り…待て'; pb.lastElementChild.textContent = e.parryLock ? '盾スキルで防ごう' : now ? '押す！' : 'ゲージが残りわずかで押す'; pb.style.setProperty('--p', (e.charge / e.chargeT) * 100 + '%'); pb.style.setProperty('--w', (game.parryWindow() / e.chargeT) * 100 + '%'); }
  const eb = $('#eatbtn'), f = game.offer; eb.hidden = !f || charging || !!game.rush || holding();
  if (f) { eb.classList.toggle('big', f.big); eb.children[1].textContent = f.name + 'の力'; eb.lastElementChild.style.width = Math.max(0, (f.t / f.max) * 100) + '%'; }
  const chip = $('#newchip'), n = T.pending(s, game); chip.hidden = !n || performance.now() < holdUntil || charging || mini || !!game.core || !!game.rush; if (n) chip.textContent = `！新要素「${n.label}」 案内を見る`;
}
/* 序盤は使う画面だけを出し、進むにつれて増やす。案内を切っている人には全部出す */
const TABS = {
  skill: { n: 'スキル', ok: (s) => s.totalKills >= 3 },
  grow: { n: '成長', ok: (s) => s.lv >= 3 },
  gear: { n: '装備', ok: (s) => s.eliteWins >= 2 || Object.keys(s.items).length > 0 || s.gear.weapon > 0 },
  world: { n: '世界', ok: (s) => s.bossWins >= 1 || s.unlocked >= 1 },
  book: { n: '図鑑', ok: (s) => s.eliteWins >= 1 || s.bossWins >= 1 || s.unlocked >= 1 },
};
const tabOpen = (t) => !TABS[t] || state.tutOff || state.unlocked >= 1 || TABS[t].ok(state);
let openedFor = null, openTabs = new Set();
function updateTabs() {
  const first = openedFor !== state; openedFor = state; if (first) openTabs = new Set();
  const fresh = [];
  document.querySelectorAll('#tabs button, #subtabs button[data-t]').forEach((b) => {
    const t = b.dataset.t, on = tabOpen(t); b.hidden = !on;
    if (on && !openTabs.has(t)) { openTabs.add(t); if (!first && TABS[t]) { fresh.push(TABS[t].n); b.classList.add('born'); setTimeout(() => b.classList.remove('born'), 2400); } }
  });
  if (fresh.length && performance.now() >= holdUntil) toast(`「${fresh.join('」「')}」の画面が開きました`);
}
/* 長い説明は1行にして、押すと全部読める */
const openHelp = new Set();
function foldHelp(p) {
  p.querySelectorAll(':scope > p.sub').forEach((x) => {
    const t = x.textContent; if (/^[⚠※]/.test(t)) return;
    x.classList.add('help'); if (x.scrollWidth <= x.clientWidth + 1) { x.classList.remove('help'); return; }
    const k = t.slice(0, 12), set = (on) => { x.classList.toggle('open', on); x.setAttribute('aria-expanded', on); };
    x.tabIndex = 0; x.setAttribute('role', 'button'); set(openHelp.has(k));
    x.onclick = () => { F.unlock(); F.SFX.tap(); const on = !openHelp.has(k); if (on) openHelp.add(k); else openHelp.delete(k); set(on); };
    x.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); x.onclick(); } };
  });
}
function renderPanel() {
  dirty = false; if (tab === 'battle') return;
  const p = $('#panel'), y = p.scrollTop; p.innerHTML = ''; ({ skill: pSkill, grow: pGrow, gear: pGear, world: pWorld, book: pBook, sys: pSys })[tab](p); foldHelp(p); if (window.UIX.after) window.UIX.after(p); window.UIX.decorate(p, tab, { skill: skillView, gear: gearView, world: worldView }[tab] || ''); p.scrollTop = y;
}
const act = (fn) => () => { F.unlock(); if (fn() !== false) { F.SFX.tap(); save(); } renderPanel(); };
function btn(label, fn, cls = '', disabled = false) { const b = el('button', cls, label); b.disabled = disabled; b.onclick = act(fn); return b; }

function applySettings() { document.body.classList.toggle('bigtext', state.settings.textSize === 2); document.documentElement.style.setProperty('--fs', [1, 1.12, 1.25][state.settings.textSize] || 1); }
function segment(p, items, now, set) {
  const seg = el('div', 'seg');
  for (const [v, label] of items) { const b = el('button', '', label); b.setAttribute('aria-pressed', now === v); b.dataset.k = v + 'tab'; b.onclick = () => { F.unlock(); F.SFX.tap(); set(v); $('#panel').scrollTop = 0; renderPanel(); }; seg.append(b); }
  if (items.length <= 4) seg.classList.add('few');
  p.append(seg);
}
function pKen(p) {
  const s = state, n = C.kenSlots(s), w = C.worn(s), lock = game.bossMode;
  p.append(el('h2', '', `権能 <small>装着 ${w.length}/${n}枠　所持 ${Object.keys(s.kens).length}/${C.KEN.length}</small>`));
  if (lock) p.append(el('p', 'hint', 'ボス戦・試練の最中は付け替えできません。'));
  const slots = el('div', 'kenslots');
  for (let i = 0; i < 5; i++) { const id = w[i], k = id && C.KENID[id], b = btn(i >= n ? '<small>未解放</small>' : k ? `<b>${k.n}</b><small>外す</small>` : '<small>空き</small>', () => { if (!k || lock) return false; C.toggleKen(s, id); }, k ? 'filled' : i >= n ? 'locked' : 'empty'); if (k) b.style.setProperty('--k', C.FAM[k.fam].c); slots.append(b); }
  p.append(slots);
  const next = C.SLOTS.find((x) => !x.ok(s)); if (next) p.append(el('p', 'sub', `次の枠：${next.d}`));
  const r = C.resonance(s);
  p.append(el('ul', 'reson', Object.entries(C.FAM).map(([k, f]) => `<li class="${r.includes(k) ? 'found' : ''}" style="--k:${f.c}"><b>${f.n}の共鳴</b> ${w.filter((id) => C.KENID[id].fam === k).length}/3　${f.d}</li>`).join('')));
  const auto = el('div', 'row'); for (const [m, label] of [['boss', 'おまかせ：ボス用'], ['idle', 'おまかせ：放置用']]) auto.append(btn(label, () => { C.autoKen(s, m); }, '', lock || !n)); p.append(auto);
  p.append(el('h2', '', '構成の保存 <small>スキル・権能</small>'));
  s.presets.forEach((q, i) => { const row = el('div', 'row preset'); row.append(el('span', '', `構成${i + 1}<small>${q ? q.ken.map((id) => C.KENID[id] && C.KENID[id].n).filter(Boolean).join('・') || '権能なし' : '未保存'}</small>`), btn('保存', () => { C.savePreset(s, i); toast(`構成${i + 1}に保存した`); }), btn('呼び出す', () => { if (!C.loadPreset(s, i)) return false; buildSkillBar(); toast(`構成${i + 1}に切り替えた`); }, 'primary', !q || lock)); p.append(row); });
  p.append(el('h2', '', '権能の一覧'));
  const list = el('div', 'kenlist');
  const src = (k) => { if (k.src === 'trial') { const t = C.TRIALS.find((x) => x.ken === k.id); return `試練「${t.n}」を突破`; } if (k.src === 'hidden') return '秘境を制覇して入手'; const q = C.CONDS[k.id]; return `${q.hint}（${fmt(Math.min(q.goal, q.val(s)))}/${fmt(q.goal)}${q.unit}）`; };
  C.KEN.slice().sort((a, b) => !!s.kens[b.id] - !!s.kens[a.id]).forEach((k) => {
    const own = s.kens[k.id], using = w.includes(k.id), c = el('article', 'item ken' + (using ? ' on' : '') + (own ? '' : ' closed'), `<header><span class="rank" style="--c:${C.FAM[k.fam].c}">${C.FAM[k.fam].n}</span><b>${k.n}</b><em>${using ? '装着中' : own ? '所持' : '未入手'}</em></header><p>${k.d}</p>${own ? '' : `<p class="sub">${src(k)}</p>`}`);
    c.style.setProperty('--k', C.FAM[k.fam].c);
    if (own) c.append(btn(using ? '外す' : '装着する', () => { if (!C.toggleKen(s, k.id)) { toast('空き枠がありません。先に外してください'); return false; } }, '', lock));
    list.append(c);
  });
  p.append(list);
}
function pTrials(p) {
  p.append(el('h2', '', `高難易度の試練 <small>突破 ${Object.keys(state.trials).length}/${C.TRIALS.length}</small>`), el('p', 'sub', '好きな時に挑めます。弱点以外の攻撃は通りにくく、大技が速いので、属性をそろえて見切りましょう。負けても失うものはなく、解析で有利になります。'));
  C.TRIALS.forEach((t, i) => {
    const can = game.canTrial(i), done = state.trials[t.ken], k = C.KENID[t.ken], weak = (D.WEAK[t.el] || []).map((x) => D.ELEMENTS[x].n).join('・');
    const c = el('article', 'item area trial ch3' + (can ? '' : ' closed')), head = el('div', 'ahead'); head.append(thumb(t.def, 64, !can));
    head.append(el('div', '', `<b>${can ? t.n : '？？？'}</b><p class="sub">${can ? `${elTag(t.el)} 弱点：<b>${weak}</b>` : `エリアを${t.need}制覇で挑戦可能`}${done ? '　★突破済み' : ''}</p><p class="sub gain">権能「${k.n}」：${k.d}</p>`));
    c.append(head);
    if (can) { const row = el('div', 'row'); row.append(btn('弱点に合わせて装備', () => { C.autoEquip(state, t.el); C.autoKen(state, 'boss'); buildSkillBar(); toast('試練に向けた構成にした'); }), btn(done ? '再挑戦' : '挑戦する', () => { if (!game.startTrial(i)) return false; F.reset(); F.SFX.warn(); setTab('battle'); F.say(t.n, '#ff6a7a', 1.8, 52); }, 'primary')); c.append(row); }
    p.append(c);
  });
}
function pHidden(p) {
  p.append(el('h2', '', `秘境 <small>発見 ${Object.keys(state.found).length}/${C.hiddenAreas.length}</small>`), el('p', 'sub', '条件を満たすと現れる土地。制覇すると、それぞれの権能が手に入ります。'));
  for (const { a, i } of C.hiddenAreas) {
    const q = C.SECRETS[a.id], found = state.found[a.id], k = C.KENID[q.ken];
    const c = el('article', 'item area ch1' + (state.area === i ? ' here' : '') + (found ? '' : ' closed')), head = el('div', 'ahead'); head.append(thumb(a.boss, 64, !found));
    head.append(el('div', '', `<b>${found ? a.n : '？？？'}</b><p class="sub">${found ? `敵Lv ${a.lv}〜　${state.beaten[i] ? '★制覇済み' : `第${state.region[i] + 1}区 ${state.progress[i]}/${a.need[state.region[i]]}`}` : `手がかり：${q.hint}`}</p>${found ? '' : `<p class="sub">${fmt(Math.min(q.goal, q.val(state)))}/${fmt(q.goal)}${q.unit}</p>`}<p class="sub gain">権能「${k.n}」</p>`));
    c.append(head);
    if (found) c.append(btn(state.area === i ? '現在地' : 'ここで戦う', () => { if (!game.setArea(i)) return false; F.reset(); setTab('battle'); story(); }, 'primary', state.area === i));
    if (found) window.UIX.areaExtra(c, i);
    p.append(c);
  }
}
function pSkill(p) {
  const seg = el('div', 'seg');
  for (const [v, label] of [['list', 'スキル一覧'], ['fuse', '融合']]) { const b = el('button', '', label); b.setAttribute('aria-pressed', skillView === v); b.dataset.k = v + 'tab'; b.onclick = () => { F.unlock(); F.SFX.tap(); skillView = v; $('#panel').scrollTop = 0; renderPanel(); }; seg.append(b); }
  if (C.has(state, 'fuse')) p.append(seg); else skillView = 'list';
  if (skillView === 'fuse') return pFuse(p);
  const n = C.slotCount(state);
  p.append(el('h2', '', `装備中のスキル <small>${n}/6枠　${C.slotHint(state)}</small>`));
  const eq = el('div', 'equip');
  for (let i = 0; i < n; i++) { const id = state.slots[i]; const sb = btn(id ? C.SKILL[id].n : '空き', () => { if (!id) return false; state.slots[i] = null; buildSkillBar(); }, id ? 'filled t-' + C.SKILL[id].type : 'empty'); sb.dataset.slot = i; eq.append(sb); }
  const quick = el('div', 'row'), foe = C.isEndless(state) ? null : D.AREAS[state.area].boss.el;
  const law = C.isEndless(state) ? null : C.lawOf(state.area);
  const qa = btn('おまかせ装備', () => { C.autoEquip(state, foe, law); buildSkillBar(); toast('この土地に合う、強いスキルを装備した'); }), qu = btn('装備中を一括強化', () => { const c = C.upgradeEquipped(state); if (!c) { toast('魔晶が足りないか、強化の上限です'); return false; } F.SFX.level(); buildSkillBar(); toast(`${c}回強化した`); });
  quick.append(qa, qu);
  if (law) p.append(el('p', 'law', window.UIX.lawText(law)));
  p.append(eq, quick, el('p', 'sub', `装備中をタップで外せます。「おまかせ装備」は今の土地のボスに有利な構成を選びます。強化は現在Lv${C.skillCap(state)}まで。`));
  window.UIX.bulkSkill(p);
  const ids = Object.keys(state.skills);
  const base = ids.filter((id) => BASEIDS.has(id)).length, made = ids.length - base;
  p.append(el('h2', '', `習得スキル <small>${base}/${D.SKILLS.length}種${made ? `　＋進化・融合 ${made}` : ''}</small>`));
  const chips = el('div', 'chips');
  for (const [k, v] of [['all', '全部'], ...Object.entries(D.TYPES)]) { const b = el('button', 'chip t-' + k, v); b.setAttribute('aria-pressed', typeFilter === k); b.onclick = () => { typeFilter = k; renderPanel(); }; chips.append(b); }
  p.append(chips);
  const f = el('div', 'filters');
  const sel = el('select'); sel.setAttribute('aria-label', '属性で絞り込み'); sel.innerHTML = '<option value="all">すべての属性</option>' + Object.entries(D.ELEMENTS).map(([k, v]) => `<option value="${k}">${v.n}属性</option>`).join(''); sel.value = skillFilter; sel.onchange = () => { skillFilter = sel.value; renderPanel(); };
  const pu = el('select'); pu.setAttribute('aria-label', '目的で絞り込み'); pu.dataset.k = 'purpose'; pu.innerHTML = Object.entries(C.PURPOSE).map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); pu.value = skillAim; pu.onchange = () => { skillAim = pu.value; allSkills = false; renderPanel(); };
  f.append(pu, sel); p.append(f); const sr = el('div', 'filters sorting'); sr.append(...sortRow()); p.append(sr);
  const order = Object.keys(D.ELEMENTS);
  const list = ids.filter((id) => (skillFilter === 'all' || C.SKILL[id].el === skillFilter) && (typeFilter === 'all' || C.SKILL[id].type === typeFilter) && C.purpose(state, id, skillAim));
  sortSkills(list);
  /* 数が多いので、最初は装備中・進化できるもの・上から12個 */
  const third1 = list.find((id) => C.thirdInfo(state, id));
  const keep = list.filter((id, i) => allSkills || i < 12 || id === third1 || (skillAim === 'all' && (state.slots.includes(id) || C.isSealed(state, id) || C.canEvolve(state, id))));
  if (!list.length) p.append(el('p', 'hint', '条件に合うスキルはありません。'));
  for (const id of keep) {
    const k = C.SKILL[id], me = state.skills[id], pw = C.skillPower(state, id), pl = C.proLevel(me.pro), on = state.slots.indexOf(id);
    const sup = 1 + (pw - 1) * .35;
    const fx = [k.pow ? `威力 ${Math.round(k.pow * pw * 100)}%${k.hits ? ' ×' + k.hits + '回' : ''}` : '', k.heal ? `回復 最大HPの${Math.round(Math.min(.9, k.heal * sup) * 100)}%` : '', k.shield ? `盾 最大HPの${Math.round(Math.min(1.2, k.shield * sup) * 100)}%` : '', k.atkUp ? `攻撃+${Math.round(k.atkUp[0] * sup * 100)}%(${k.atkUp[1]}秒)` : '', window.UIX.fxWords(k), `再使用 ${C.cooldown(state, id)}秒`].filter(Boolean).join('／');
    const c = el('article', 'item skillcard t-' + k.type);
    c.innerHTML = `<header>${typeTag(k.type)}${rankTag(k.rank)}${elTag(k.el)}<em>Lv${me.lv}</em></header><h4>${k.n}</h4><p>${k.d}</p><p class="num">${fx}</p><p class="sub">熟練度 ${pl}・${window.NAMES.pro(pl)}（${Math.floor(me.pro)}）${k.branch ? '　第3進化' : k.stage ? '　進化' + k.stage + '段階' : ''}${k.fused ? '　融合スキル' : ''}</p>`;
    const row = el('div', 'row');
    const eb = btn(C.isSealed(state, id) ? '熟成中' : on >= 0 && on < n ? '外す' : '装備', () => { if (C.isSealed(state, id)) return false; if (on >= 0 && on < n) state.slots[on] = null; else { const free = state.slots.findIndex((x, i) => !x && i < n); if (free < 0) { toast('空き枠がありません。装備中を外してください'); return false; } state.slots[free] = id; } buildSkillBar(); }); eb.dataset.k = 'equip'; c.dataset.id = id; row.append(eb);
    const cost = C.upgradeCost(state, id);
    const capped = me.lv >= C.skillCap(state), up = btn(capped ? '上限（制覇で解放）' : `強化 ${fmt(cost)}魔晶`, () => { if (!C.upgradeSkill(state, id)) return false; F.SFX.level(); toast(`${k.n} が Lv${me.lv} になった`); buildSkillBar(); }, 'primary', capped || state.gold < cost); up.dataset.k = 'upskill'; row.append(up);
    const q = C.evolveNeed(state, id);
    if (q) {
      const ready = C.canEvolve(state, id), m = D.AREAS[q.mat].mat, mk = (ok, t) => `<span class="${ok ? 'ok' : 'ng'}">${t}</span>`;
      c.append(el('p', 'cost', `進化：${mk(me.lv >= q.lv, 'Lv' + q.lv)}${mk(pl >= q.pro, '熟練度' + q.pro)}${mk(state.gold >= q.gold, '魔晶' + fmt(q.gold))}${mk(state.mats[q.mat] >= q.n, m + q.n)}`));
      if (ready) { const ev = btn('進化させる！', () => { const nid = C.evolve(state, id, (x) => game.emit(x)); if (!nid) return false; F.celebrate('evolve'); drain(); modal('スキルが進化した', skillCard(nid), [{ n: '手に入れた' }], 'shine'); }, 'evolve'); ev.dataset.k = 'evolve'; row.append(ev); }
    }
    c.append(row); const folds = el('div', 'folds'); window.UIX.third(folds, id); window.UIX.mark(folds, id); window.UIX.cond(folds, id); c.append(folds); p.append(c);
  }
  if (list.length > keep.length || allSkills) p.append(btn(allSkills ? '▲ たたむ' : `▼ ほか${list.length - keep.length}個のスキルを見る`, () => { allSkills = !allSkills; }, 'wide'));
}
function pGrow(p) {
  const st = C.heroStats(state), R = D.rankup(state.lv);
  p.append(el('h2', '', `位階「${R.cur.n}」<small>全能力 ×${R.cur.m.toFixed(2)}</small>`));
  p.append(el('p', 'sub', `次の位階「${R.next.n}」はLv${R.next.lv}（あと${R.next.lv - state.lv}）。位階に上限はありません。`));
  p.append(el('dl', 'stats', [['最大HP', fmt(st.hp)], ['攻撃力', fmt(st.atk)], ['防御力', fmt(st.def)], ['攻撃間隔', st.spd.toFixed(2) + '秒'], ['会心率', Math.round(st.crit * 100) + '%'], ['次のLvまで', fmt(C.expNeed(state.lv) - state.exp)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')));
  p.append(el('h2', '', `能力値の割り振り <small>残り ${fmt(state.pts)}pt</small>`));
  for (const [k, n, d] of [['str', '力', '攻撃力'], ['vit', '体', '最大HP'], ['grd', '守', '防御力']]) {
    const r = el('div', 'alloc s-' + k, `<span><b>${n}</b> ${fmt(state.stat[k])}<small>${d}</small></span>`);
    for (const [l, v] of [['+1', 1], ['+10', 10], ['全部', 1e12]]) r.append(btn(l, () => C.addStat(state, k, v), '', !state.pts));
    p.append(r);
  }
  const row = el('div', 'row'), a = btn('おまかせで割り振る', () => C.spreadStats(state), 'primary', !state.pts), b = btn('自動割り振り ' + (state.autoStat ? 'ON' : 'OFF'), () => { state.autoStat = !state.autoStat; if (state.autoStat) C.spreadStats(state); });
  a.dataset.k = 'spread'; b.dataset.k = 'autostat'; b.setAttribute('aria-pressed', state.autoStat); row.append(a, b); p.append(row);
  window.UIX.endgame(p);
  window.UIX.lineage(p);
  pAwaken(p);
  p.append(el('h2', '', '属性の熟練 <small>使うほど、その属性が強くなる</small>'));
  const learned = Object.keys(D.ELEMENTS).filter((k) => k !== 'none' && state.elem[k]);
  p.append(learned.length ? el('dl', 'stats', learned.map((k) => `<div><dt style="color:${D.ELEMENTS[k].c}">${D.ELEMENTS[k].n} ${window.NAMES.elem(C.elemLv(state, k))}<small> ${C.elemLv(state, k)}</small></dt><dd>+${C.elemLv(state, k) * 2}%</dd></div>`).join('')) : el('p', 'sub', '属性スキルを使うと育ちます。'));
  p.append(el('h2', '', '成長の仕組み'), el('p', 'sub', 'レベルが上がるほど強くなり、節目で位階が上がって姿が変わります。スキルは「スキル」で強化・進化・融合、武器と防具は「装備」で鍛え、主の素材からは特別な武具を作れます。'));
}
/* 画面の中の開閉。閉じている中身は描かない */
const folds = {};
function fold(p, key, label, def = false) {
  const open = folds[key] ?? def, b = el('button', 'wide fold', `${label}　${open ? '▲' : '▼'}`); b.dataset.k = key + 'tab'; b.setAttribute('aria-expanded', open);
  b.onclick = () => { F.unlock(); F.SFX.tap(); folds[key] = !open; renderPanel(); }; p.append(b); return open;
}
function pGear(p) {
  const bulkAt = () => window.UIX.bulkGear(p);
  const gs = [['gear', '装備']]; if (C.has(state, 'regalia') || C.masoOpen(state)) gs.push(['maso', C.masoOpen(state) ? '魔装' : '遺装']); if (C.open(state) || Object.keys(state.kens).length) gs.push(['ken', '権能']);
  if (!gs.some((x) => x[0] === gearView)) gearView = 'gear';
  if (gs.length > 1) segment(p, gs, gearView, (v) => (gearView = v));
  if (gearView === 'ken') return pKen(p);
  if (gearView === 'maso') { if (C.has(state, 'regalia')) window.UIX.regalia(p); if (C.masoOpen(state)) window.UIX.maso(p); return; }
  const cap = C.gearCap(state);
  p.append(el('h2', '', `装備の鍛錬 <small>現在+${cap}まで（制覇で上限アップ）</small>`));
  bulkAt();
  for (const [k, g] of Object.entries(C.GEAR)) {
    const c = C.gearCost(state, k), a = D.AREAS[c.mat], have = state.mats[c.mat], lv = state.gear[k], capped = lv >= cap;
    const it = el('article', 'item gear g-' + k, `<header><span class="type">${g.kind}</span><b>${C.gearName(state, k)}</b><em>+${lv}</em></header><p class="num">1段階ごとに ${g.d}</p><div class="meter mile"><i style="width:${(lv % 10) * 10}%"></i></div><p class="sub">+${(Math.floor(lv / 10) + 1) * 10}で名前が変わる${k === 'charm' ? '' : '（性能がさらに+10%）'}</p><p class="cost"><span class="${state.gold >= c.gold ? 'ok' : 'ng'}">魔晶 ${fmt(state.gold)}/${fmt(c.gold)}</span><span class="${have >= c.n ? 'ok' : 'ng'}">${a.mat} ${fmt(have)}/${c.n}</span></p>${have < c.n ? `<p class="sub">「${a.n}」の魔物・番人・ボスから手に入ります</p>` : ''}`);
    const x = btn(capped ? '上限（エリア制覇で解放）' : c.mat > state.unlocked ? `「${a.n}」の解放が必要` : '鍛える', () => { const was = C.gearName(state, k); if (!C.upgradeGear(state, k)) return false; if (C.gearName(state, k) !== was) window.UIX.gearUp(k, C.gearName(state, k)); F.SFX.boom(); toast(`${C.gearName(state, k)} +${state.gear[k]}`); }, 'primary', capped || state.gold < c.gold || have < c.n);
    x.dataset.k = 'gear-' + k; it.append(x); p.append(it);
  }
  if (C.has(state, 'bmat') && fold(p, 'crest', `主の武具（${Object.keys(state.crest).length}/${C.CREST.length}）${state.crestOn >= 0 ? '・装備中「' + C.CREST[state.crestOn][1] + '」' : ''}`)) window.UIX.crest(p);
  const bag = C.ITEMS.reduce((a, x) => a + (state.items[x.id] || 0), 0);
  if ((bag || state.proof || state.mutants || C.lordCount(state)) && fold(p, 'items', `道具袋${state.proof || state.mutants || C.lordCount(state) ? '・異界の証' : ''}（道具${bag}個）`)) window.UIX.items(p);
  { const b = btn('持ち物の数を一の位まで見る', () => { window.UIX.holdings(); }, 'wide'); b.dataset.k = 'exact'; p.append(b); }
  p.append(btn(`素材の一覧　${allMats ? '▲' : '▼'}`, () => { allMats = !allMats; }, 'wide'));
  if (allMats) p.append(el('dl', 'stats', D.AREAS.map((a, i) => (i <= state.unlocked && (state.mats[i] || i === state.area) ? `<div><dt>${a.mat}</dt><dd>${fmt(state.mats[i])}</dd></div>` : '')).join('')));
}
function pGoal(p) {
  window.UIX.goals(p);
  window.UIX.bulkGoal(p);
  if (window.UIX.crave) window.UIX.crave(p);
  p.append(el('h2', '', '使命 <small>達成すると次の目標が現れます</small>'));
  const ms = el('div'); ms.id = 'missions';
  /* 受け取れるものはすべて、ほかは達成が近い順に3つまで */
  const all = Object.keys(C.MISSIONS).map((k) => [k, C.mission(state, k)]).filter((x) => x[1].show).sort((a, b) => b[1].ready - a[1].ready || b[1].val / b[1].goal - a[1].val / a[1].goal);
  const limit = Math.max(3, all.filter((x) => x[1].ready).length), shown = allMissions ? all : all.slice(0, limit);
  for (const [k, m] of shown) {
    const it = el('article', 'item quest' + (m.ready ? ' ready' : ''), `<header><b>${m.n}</b><em>${m.done ? '完了' : fmt(m.val) + '/' + fmt(m.goal)}</em></header><div class="meter mile"><i style="width:${(m.val / m.goal) * 100}%"></i></div><p class="sub">報酬：${m.gold ? `魔晶${fmt(m.gold)}・ポイント${m.pts}・${D.AREAS[m.ai].mat}${m.mats}` : ''}</p>`);
    it.querySelector('p.sub').insertAdjacentHTML('beforeend', '　' + window.UIX.itemTags(m.item));
    if (m.ready) it.append(btn('報酬を受け取る', () => { if (!C.claim(state, k)) return false; F.SFX.learn(); toast(Object.keys(m.item).length ? `使命達成！ ${C.rewardText(m.item)}も手に入れた` : '使命達成！報酬を受け取った'); }, 'primary'));
    ms.append(it);
  }
  p.append(ms);
  if (all.length > limit) p.append(btn(allMissions ? '▲ たたむ' : `▼ ほかの使命 ${all.length - limit}件`, () => { allMissions = !allMissions; }, 'wide'));
  window.UIX.quests(p);
  window.UIX.titles(p);
}
const mapOpen = new Map();
function worldViews() {
  const ws = [['map', '地図'], ['goal', '目標']]; if (C.has(state, 'bounty')) ws.push(['bounty', '賞金首']); if (C.trialsOpen(state)) ws.push(['trial', '試練']); if (C.open(state)) ws.push(['hidden', '秘境']);
  if (state.unlocked >= D.BASE) ws.push(['corr', '回廊']);
  if (window.UIX.arenaOpen && window.UIX.arenaOpen()) ws.push(['arena', '闘技場']);
  ws.push(['road', '道しるべ']);
  return ws;
}
function pWorld(p) {
  const ws = worldViews();
  if (!ws.some((x) => x[0] === worldView)) worldView = 'map';
  if (ws.length > 1) segment(p, ws, worldView, (v) => (worldView = v));
  if (worldView === 'goal') return pGoal(p);
  if (worldView === 'road') return window.UIX.road(p);
  if (worldView === 'corr') return window.UIX.corridor(p);
  if (worldView === 'arena') return window.UIX.arena(p);
  if (worldView === 'bounty') return window.UIX.bounty(p);
  if (worldView === 'trial') return pTrials(p); if (worldView === 'hidden') return pHidden(p);
  window.UIX.nameless(p);
  p.append(el('h2', '', `世界 <small>制覇 ${state.beaten.slice(0, D.MAIN).filter(Boolean).length}/${C.open(state) ? D.MAIN : D.BASE}</small>`));
  p.append(chapterChips(Math.floor(Math.min(state.unlocked, D.MAIN - 1))));
  const ch = chapterView;
  p.append(el('h3', 'chapter ch' + (ch % 4), D.CHAPTERS[ch]));
  D.AREAS.forEach((a, i) => {
    if (a.ch !== ch || i > state.unlocked + 1) return;
    const open = i <= state.unlocked, here = state.area === i, c = el('article', 'item area compact ch' + (a.ch % 4) + (here ? ' here' : '') + (open ? '' : ' closed'));
    c.dataset.area = i;
    const need = a.need[state.region[i]], prog = state.progress[i], pct = state.beaten[i] ? 100 : Math.min(100, Math.round((prog / Math.max(1, need)) * 100));
    const head = el('div', 'ahead'); head.append(thumb(a.boss, 52, !open));
    const info = el('div', 'ainfo', `<b>${open ? a.n : '？？？'}</b><p class="sub">敵Lv ${a.lv}〜　${state.beaten[i] ? '★制覇済み' : open ? `第${state.region[i] + 1}区 ${prog}/${need}` : `「${D.AREAS[i - 1].n}」制覇で解放`}</p>${open ? `<div class="meter mini"><i style="width:${pct}%"></i></div>` : ''}`);
    head.append(info); c.append(head);
    const d = el('div', 'adetail');
    if (open) {
      d.insertAdjacentHTML('beforeend', `<p class="sub">ボス：${a.boss.n}　素材：${a.mat}</p>`);
      if (D.UNLOCK[a.id] && !state.beaten[i]) d.insertAdjacentHTML('beforeend', `<p class="sub gain">制覇特典：${D.UNLOCK[a.id]}</p>`);
      if (C.lawOf(i)) d.append(el('p', 'law', window.UIX.lawText(C.lawOf(i))));
      d.insertAdjacentHTML('beforeend', window.UIX.bossLine(i)); const t = el('div', 'thumbs'); a.enemies.forEach((e) => t.append(thumb(e, 44, !state.kills[e.id]))); d.append(t);
      const go = btn(here ? '現在地' : '戦う', () => { game.setArea(i); F.reset(); setTab('battle'); story(); }, 'primary go', here); go.setAttribute('aria-label', here ? '現在地' : `${a.n}で戦う`); head.append(go);
      window.UIX.areaExtra(d, i);
      const isOpen = mapOpen.has(i) ? mapOpen.get(i) : here; c.classList.toggle('open', isOpen);
      info.onclick = () => { const o = !c.classList.contains('open'); c.classList.toggle('open', o); mapOpen.set(i, o); };
      info.setAttribute('role', 'button'); info.tabIndex = 0; info.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); info.onclick(); } };
    }
    c.append(d); p.append(c);
  });
  const open = state.unlocked >= D.BASE;
  const c = el('article', 'item area ch3' + (C.isEndless(state) ? ' here' : '') + (open ? '' : ' closed'), `<b>${open ? '無限回廊' : '？？？'}</b><p class="sub">${open ? `入口から潜る挑戦。自己記録 第${state.deep}層。深く潜るほど強化上限が伸びる` : `全${D.AREAS.length}エリア制覇で解放される、終わりのない世界`}</p>`);
  if (open) { const b = btn('回廊の画面へ', () => { worldView = 'corr'; $('#panel').scrollTop = 0; }, 'primary'); b.dataset.k = 'tocorr'; c.append(b); }
  p.append(c);
}
function pBook(p) {
  if (C.has(state, 'dex')) segment(p, [['foe', '魔物'], ['dex', 'スキル']], bookView, (v) => (bookView = v)); else bookView = 'foe';
  if (bookView === 'dex') return window.UIX.dex(p);
  const all = [...D.AREAS.flatMap((a) => [...a.enemies, a.boss]), D.RARE], seen = all.filter((e) => state.kills[e.id]).length;
  p.append(el('h2', '', `魔物図鑑 <small>${seen}/${all.length}種</small>`), el('p', 'sub', `総討伐 ${fmt(state.totalKills)}　ボス撃破 ${fmt(state.bossWins)}。同じ魔物を倒し続けると、その力は必ず習得できます（序盤は5体、以降は12体）。`));
  const top = D.AREAS[Math.min(state.unlocked, D.MAIN - 1)].ch, hid = Object.keys(state.found).length > 0;
  if (chapterView === null || (chapterView > top && !(hid && chapterView === 16))) chapterView = D.AREAS[state.area < D.AREAS.length ? state.area : 0].ch;
  const chips = el('div', 'chapters');
  for (const c of [...Array(top + 1).keys(), ...(hid ? [16] : [])]) { const b = el('button', 'ch' + (c % 4), c === 16 ? '秘境' : `${c + 1}章`); b.setAttribute('aria-pressed', c === chapterView); b.onclick = () => { chapterView = c; renderPanel(); }; chips.append(b); }
  p.append(chips);
  const full = [...D.AREAS.filter((a) => a.ch === chapterView).flatMap((a) => [...a.enemies, a.boss]), ...(chapterView === 0 ? [D.RARE] : [])];
  const wants = (e) => !state.skills[C.hooks.alias(state, e.skill)] && !state.skills[e.skill], left = full.filter(wants);
  const only = el('button', 'only', `力を未習得の魔物だけ（${left.length}）`); only.dataset.k = 'foeonly'; only.setAttribute('aria-pressed', foeOnly); only.onclick = () => { F.unlock(); F.SFX.tap(); foeOnly = !foeOnly; renderPanel(); }; p.append(only);
  const list = foeOnly ? left : full;
  if (foeOnly && !list.length) p.append(el('p', 'hint', 'この章の魔物の力は、すべて習得しました。'));
  const grid = el('div', 'book');
  for (const e of list) {
    const k = state.kills[e.id] || 0, b = el('button', 'entry'); b.append(thumb(e, 78, !k), el('span', '', k ? e.n : '？？？'));
    b.onclick = () => { F.unlock(); F.SFX.tap(); const sk = C.SKILL[e.skill]; const body = el('div', 'mbody'); body.append(thumb(e, 190, !k)); body.append(el('div', '', k ? `<p>${elTag(e.el)} 弱点：${D.WEAK[e.el].map((x) => D.ELEMENTS[x].n).join('・') || 'なし'}</p><p>討伐数 ${fmt(k)}</p><p>喰らえる力：${state.skills[e.skill] ? sk.n : '？？？'} ${rankTag(sk.rank)}</p>${e.hint ? `<p class="hint">${e.hint}</p>` : ''}` : '<p class="sub">まだ倒していない魔物。</p>')); modal(k ? e.n : '？？？', body, [{ n: '閉じる' }]); };
    grid.append(b);
  }
  p.append(grid);
}
function pSys(p) {
  window.UIX.tales(p);
  window.UIX.best(p);
  p.append(el('h2', '', '音'));
  const s = state.settings, r4 = el('div', 'row');
  r4.append(btn('BGM ' + (s.bgm !== false ? 'ON' : 'OFF'), () => { s.bgm = s.bgm === false; }), btn('効果音 ' + (s.sound ? 'ON' : 'OFF'), () => { s.sound = !s.sound; }));
  p.append(r4);
  for (const [k, n] of [['bgmVol', 'BGMの音量'], ['vol', '効果音の音量']]) {
    const bar = el('input'); bar.type = 'range'; bar.min = 0; bar.max = 1; bar.step = .05; bar.value = s[k]; bar.dataset.k = k; bar.setAttribute('aria-label', n);
    bar.oninput = () => { s[k] = +bar.value; }; bar.onchange = () => { F.unlock(); if (k === 'vol') F.SFX.coin(); save(); };
    p.append(el('p', 'sub', n), bar);
  }
  p.append(el('h2', '', '画面と振動'));
  const choice = (n, items, now, set) => { const row = el('div', 'row'); for (const [v, label, k] of items) { const b = btn(label, () => { set(v); applySettings(); save(); }); b.dataset.k = k; b.setAttribute('aria-pressed', now === v); row.append(b); } p.append(el('p', 'sub', n), row); };
  choice('文字の大きさ（戦闘画面の絵の中の文字は変わりません）', [[0, '標準', 'fs0'], [1, '大', 'fs1'], [2, '特大', 'fs2']], s.textSize, (v) => { s.textSize = v; });
  const quake = !s.shake ? 2 : s.shakeSoft ? 1 : 0;
  choice('画面の揺れと閃光', [[0, '標準', 'quake0'], [1, '弱め', 'quake1'], [2, '揺れなし', 'quake2']], quake, (v) => { s.shake = v < 2; s.shakeSoft = v === 1; });
  const r6 = el('div', 'row'), vibe = btn('端末の振動 ' + (s.vibe ? 'ON' : 'OFF'), () => { s.vibe = !s.vibe; if (s.vibe && navigator.vibrate) navigator.vibrate(30); }); vibe.dataset.k = 'vibe';
  r6.append(vibe, btn('ミニ戦闘窓 ' + (s.mini !== false ? 'ON' : 'OFF'), () => { s.mini = s.mini === false; setMini(); }));
  p.append(r6);
  if (!navigator.vibrate) p.append(el('p', 'sub', '※この端末（ブラウザ）は振動に対応していません。'));
  window.UIX.lightButton(p);
  window.UIX.autoOps(p);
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
    modal('このデータに置き換えますか？', `${s.debugData && !window.MODE.debug ? '<p class="warn"><b>これはデバッグ用に作ったデータです。本編の記録が置き換わります。</b></p>' : ''}<p>読み込むデータ：Lv${s.lv}／討伐${fmt(s.totalKills)}</p><p>現在のデータ：Lv${state.lv}／討伐${fmt(state.totalKills)}</p><p class="sub">現在のデータは「直前に戻す」で復元できます。</p>`, [{ n: '置き換える', cls: 'primary', f: () => { save(); store.set(PREV, JSON.stringify(state)); start(s); save(); autoBackup(); setTab('battle'); toast('復元しました'); } }, { n: 'やめる' }]);
  };
  const file = el('input'); file.type = 'file'; file.accept = '.txt,text/plain'; file.hidden = true; file.onchange = () => { const f = file.files[0]; if (f) f.text().then(restore); file.value = ''; };
  const r2 = el('div', 'row'); const b1 = el('button', '', '貼り付けた文字列を読み込む'); b1.onclick = () => restore(box.value); const b2 = el('button', '', 'ファイルから読み込む'); b2.onclick = () => file.click(); r2.append(b1, b2, file); p.append(r2);
  const r3 = el('div', 'row');
  for (const [k, n] of [[AUTO, '予備セーブから戻す'], [PREV, '直前に戻す']]) { const raw = store.get(k); const b = el('button', '', n); b.disabled = !raw; b.onclick = () => { try { restore(C.exportSave(JSON.parse(raw))); } catch (e) { toast('読み込めませんでした'); } }; r3.append(b); }
  p.append(r3);
  p.append(el('h2', '', '案内（チュートリアル）'));
  const r5 = el('div', 'row'); r5.append(btn('最初から案内を見る', () => { state.tut = {}; state.tutOff = false; T.replay(); setTab('battle'); }, 'primary'), btn(state.tutOff ? '案内 OFF' : '案内 ON', () => { state.tutOff = !state.tutOff; T.reset(); })); p.append(r5);
  const seen = T.COURSES.filter((c) => c.when(state, game));
  if (seen.length) {
    p.append(btn(`案内を見返す（${seen.length}件）　${showCourses ? '▲' : '▼'}`, () => { showCourses = !showCourses; }, 'wide'));
    if (showCourses) { const g = el('div', 'courselist'); for (const c of seen) { const b = btn(c.label, () => { state.tutOff = false; setTab('battle'); T.begin(c.id, state); return false; }); b.dataset.course = c.id; g.append(b); } p.append(g); }
  }
  p.append(el('h2', '', '遊び方'), el('p', 'sub', '通常攻撃は自動。スキルは下のボタンで発動します。敵を倒すと魔核がその力を喰らい、スキルを習得します。ボスが赤く光ったら大技の合図。「見切り」を直前に押すと反撃できます。盾やひるみのスキルでも防げます。弱点属性は1.7倍。番人やボスに負けるたび、魔核が敵を解析して有利になります。オート発動はボスの大技に合わせた対応をしません。<br>先へ進むと新しい要素が1つずつ解放されます。<br>48エリア制覇後は、上位世界・高難易度の試練・秘境が開き、常時効果の「権能」を装着できます。<br>暴走ゲージが満ちたら「魔核暴走」を押すと、魔物の大群を一掃し、現れた大物に「魔核解放」して締めます（主との戦いでは、その場で解放します）。主との戦いと暴走では「弱点コア」が光り、押して砕くと画面をなぞって追撃、縮む輪に合わせて押すと連携フィニッシュ（オートにもできます）。暴走を重ねると「暴走の型」と「位階」が身につきます。<br>ほかの画面では上のミニ窓で戦闘が続き、窓を押すと戦闘画面へ戻ります。撃破後の「喰らう」は少しの成長で、運が良いとスキルも得られます（押さなくても進めます）。<br>閉じている間も最大12時間ぶん、起動中より低い効率で経験値・魔晶・素材が貯まります。'));
  p.append(el('h2', '', '最初からやり直す'));
  const del = el('button', 'danger', 'データを消去'); del.onclick = () => modal('本当に消去しますか？', '<p>現在の冒険をすべて消して最初から始めます。直前のデータは「直前に戻す」に残ります。</p>', [{ n: '消去する', cls: 'danger', f: () => { store.set(PREV, JSON.stringify(state)); start(C.newState(Date.now())); save(); autoBackup(); setTab('battle'); story(); } }, { n: 'やめる' }]); p.append(del);
  window.UIX.bugReport(p);
  const ver = el('p', 'sub ver', `無窮の魔核 v${D.VERSION}`); p.append(ver);
  if (window.UIX.devEntry) window.UIX.devEntry(p, ver);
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
  modal('不在の間の成果', `<p class="sub">${h ? h + '時間' : ''}${m}分${r.capped ? `（上限の${r.capHours}時間）` : ''}</p><dl class="stats"><div><dt>討伐</dt><dd>${fmt(r.kills)}</dd></div><div><dt>経験値</dt><dd>${fmt(r.exp)}</dd></div><div><dt>魔晶</dt><dd>${fmt(r.gold)}</dd></div><div><dt>素材</dt><dd>${fmt(r.mats)}</dd></div></dl><p class="sub">今の装備と技で実際に戦わせて計算します（遊んでいる時のおよそ半分。1時間を超えた分はゆるやかに増えます）</p><p>Lv ${before} → <b>${state.lv}</b></p>`, [{ n: '受け取る', cls: 'primary' }]);
}

/* 「できること」から、その場所を開く */
function go(t, view, x) {
  if (t === 'skill') { skillView = view; skillFilter = typeFilter = skillAim = 'all'; }
  if (t === 'gear') { gearView = view; if (x && x.fold) folds[x.fold] = true; }
  if (t === 'world') { worldView = view; if (x.chapter !== undefined) chapterView = x.chapter; }
  setTab(t);
}
function inviteCourse(st) { F.SFX.learn(); modal('新しくできることがあります', `<div class="get" style="--c:#6fe8ff"><strong>${st.label}</strong><p>押す場所を順に示して案内します（${st.steps.length}手順）。</p></div><p class="sub">「あとで」を選んでも、画面上の「！」や「記録」からいつでも見られます。</p>`, [{ n: 'あとで' }, { n: '案内を見る', cls: 'primary', f: () => T.begin(st.id, state) }], 'invite'); }
window.UIK = { tabOpen, worldViews, get paused() { return !$('#modal').hidden || !$('#story').hidden || holding() || T.paused; }, fold, go, invite: inviteCourse, load: (s) => { start(s); setTab('battle'); updateTabs(); }, welcome: () => welcome(), clearModals: () => { queue.length = 0; holdUntil = 0; showModal(); $('#story').hidden = true; }, el, btn, segment, modal, toast, rankTag, elTag, typeTag, thumb, skillCard, save, buildSkillBar, drain, setTab, render: () => renderPanel(), get state() { return state; }, get game() { return game; } };


/* ---- 起動とループ ---- */
function boot() {
  const fresh = !store.get(KEY) && !store.get(AUTO);
  start(load());
  const cv = $('#cv'), g = cv.getContext('2d'); cv.width = F.W; cv.height = F.H;
  A.coreIcon($('#logo').getContext('2d'), 96);
  const press = (sel, fn) => { $(sel).onpointerdown = (ev) => { ev.preventDefault(); F.unlock(); fn(); drain(); updateStage(); }; $(sel).onclick = (ev) => { if (ev.detail === 0) { fn(); drain(); } }; };
  press('#burstbtn', () => { if (!game.unleash()) toast(game.fever ? '暴走中です' : state.burst >= 100 ? '今は暴走できません。次の敵を待ちましょう' : '戦いと「喰らう」でゲージが溜まります'); });
  press('#parrybtn', () => game.parry()); press('#eatbtn', () => game.eat()); bindRush();
  $('#newchip').onclick = () => { F.unlock(); F.SFX.tap(); const n = T.pending(state, game); if (n) T.begin(n.id, state); };
  document.querySelectorAll('#tabs button, #subtabs button[data-t]').forEach((b) => (b.onclick = () => { F.unlock(); F.SFX.tap(); setTab(b.dataset.t); const n = T.pending(state, game, b.dataset.t); if (n && !n.steps) T.begin(n.id, state, game); }));
  $('#bossbtn').onclick = () => { F.unlock(); if (C.isEndless(state) && !(game.trial >= 0 && game.trial !== null) && !(game.bountyAt >= 0 && game.bountyAt !== null) && !(game.lordAt >= 0 && game.lordAt !== null)) { if (state.run) window.UIX.runLeave(); else window.UIX.runEnter(); return; } if (game.bossMode) game.retreat(); else if (game.challenge()) { F.reset(); F.SFX.warn(); F.say(C.isEndless(state) ? '階層の主、出現' : D.AREAS[state.area].boss.n, '#ff6a7a', 1.6, 46); } drain(); };
  $('#autobtn').onclick = () => { F.unlock(); F.SFX.tap(); state.autoSkill = !state.autoSkill; save(); };
  $('#goalbox').onclick = () => { if (!tabOpen('world')) { toast('最初の主を倒すと「世界」の画面が開きます'); return; } worldView = 'goal'; setTab('world'); };
  document.addEventListener('pointerdown', () => F.unlock(), { capture: true });
  document.addEventListener('keydown', (e) => { const n = +e.key; if (n >= 1 && n <= 6) { F.unlock(); game.use(n - 1); drain(); } });
  let hiddenAt = null;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); hiddenAt = Date.now(); frozen = true; } else { frozen = false; if (hiddenAt) { welcome(); hiddenAt = null; last = performance.now(); } } });
  window.addEventListener('pagehide', () => { if (!document.hidden) save(); });
  /* 別のタブで同じゲームを開いた場合は、古い方の保存を止める（巻き戻りと二重報酬の防止） */
  window.addEventListener('storage', (e) => { if (e.key === KEY + '-owner' && e.newValue !== me) { stopped = true; game = Object.assign(game, { tick() {} }); queue.length = 0; modal('別の画面でゲームが開かれました', '<p>こちらの画面は停止しました。ここで続けるには再読み込みしてください。</p>', [{ n: '再読み込み', f: () => location.reload() }]); } });
  const me = String(Math.random()); store.set(KEY + '-owner', me);

  setTab('battle'); updateTabs();
  if (fresh) modal('無窮の魔核', '<p class="story">喰らうほどに、際限なく強くなる。</p><p class="sub">通常攻撃は自動です。下のスキルボタンで力を放ち、敵を倒して新しい能力を喰らいましょう。</p>', [{ n: 'はじめる', cls: 'primary', f: () => window.UIX.prologue() }], 'shine');
  else { if (loadNote) modal('お知らせ', `<p>${loadNote}</p>`, [{ n: 'OK', f: () => story() }]); welcome(); }
  save();

  let held = 0, odd = false, last = performance.now(), acc = 0, t = 0, uiT = 0, saveT = 0, backT = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; t += dt;
    if (document.hidden) return;
    /* 長い停止（画面ロックなど）は放置報酬に切り替える */
    if (Date.now() - state.lastSeen > 90000 && !frozen) welcome();
    window.UIX.tick();
    const paused = !$('#modal').hidden || !$('#story').hidden || holding() || T.paused;
    if (!paused) { acc += dt; while (acc >= .05) { game.tick(.05); acc -= .05; } drain(); }
    /* 軽量モードは、絵の更新を一回おきにする */
    held += dt; if ((tab === 'battle' || mini) && (!state.settings.light || (odd = !odd))) { F.render(g, game, t, held, mini); updateStage(); held = 0; } else if (!state.settings.light) held = 0;
    if ((uiT += dt) > .1) { uiT = 0; updateBattle(); updateTabs(); window.UIX.dots(); const nt = T.pendingAll(state, game); document.querySelectorAll('#tabs button, #subtabs button[data-t]').forEach((b) => b.classList.toggle('notice', nt.some((x) => x.tab === b.dataset.t))); T.update({ state, game, tab, busy: !$('#story').hidden || !$('#modal').hidden || performance.now() < holdUntil || stopped || window.UIX.lootBusy(), save, refresh: () => { dirty = true; renderPanel(); buildSkillBar(); updateBattle(); }, go: (t, view, x) => (view ? go(t, view, x || {}) : setTab(t)), invite: inviteCourse, praise: (m) => { toast(m); F.SFX.learn(); }, prepare: (step) => { skillFilter = typeFilter = 'all'; skillView = step.view || 'list'; worldView = 'map'; gearView = 'gear'; bookView = 'foe'; renderPanel(); } }); }
    if ((saveT += dt) > 10) { saveT = 0; save(); if (dirty && (tab === 'world' || tab === 'book' || tab === 'gear' || tab === 'grow')) renderPanel(); }
    if ((backT += dt) > 600) { backT = 0; autoBackup(); }
  }
  requestAnimationFrame(frame);
  setTimeout(autoBackup, 30000);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const had = !!navigator.serviceWorker.controller; let told = false;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !told) { told = true; modal('新しい版があります', '<p>再読み込みすると更新されます。セーブはそのまま残ります。</p>', [{ n: '再読み込み', cls: 'primary', f: () => { save(); location.reload(); } }, { n: 'あとで' }]); } });
  }
  window.__game = () => game;
}
boot();
})();
