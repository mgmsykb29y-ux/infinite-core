/* v12：魔装の画面と、装備が落ちた時の演出 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX, M = C.MASO;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

/* 原案の簡単な絵：剣・鎧・指輪 */
const ICON = {
  w: '<path d="M34 4l8 0 0 8-18 20-8-8zM12 26l12 12-4 4-4-4-8 8-4-4 8-8-4-4z"/>',
  a: '<path d="M10 8l8-4 5 5 5-5 8 4 4 12-8 3v19H14V23l-8-3z"/>',
  c: '<path d="M23 3l8 8-8 8-8-8zM23 16a14 14 0 1 0 .1 0zm0 6a8 8 0 1 1-.1 0z" fill-rule="evenodd"/>',
  r: '<path d="M7 33V11l9 9 7-15 7 15 9-9v22zM9 37h28v5H9z"/>',
};
/* 格が上がるほど、絵の飾りが増える：稀=輪、秘=四方の刃、神=後光と翼、唯一=回る紋 */
const deco = (n, sc) => {
  let d = '';
  if (n >= 3) d += '<g class="rays">' + Array.from({ length: 12 }, (_, i) => `<path d="M23 -5l1.4 8h-2.8z" transform="rotate(${i * 30} 23 23)"/>`).join('') + '</g><path class="wing" d="M9 24C0 22-5 14-7 5c6 6 10 6 15 7-5 0-8-1-10-3 2 6 6 9 12 10zM37 24c9-2 14-10 16-19-6 6-10 6-15 7 5 0 8-1 10-3-2 6-6 9-12 10z"/>';
  if (n >= 2) d += '<path class="spike" d="M23-2l3.5 7h-7zM23 48l-3.5-7h7zM-2 23l7-3.5v7zM48 23l-7 3.5v-7z"/>';
  if (n >= 1) d += '<circle class="hoop" cx="23" cy="23" r="21.5"/>';
  if (n >= 4 || sc) d += `<circle class="spin" cx="23" cy="23" r="25.5"${sc ? ` style="stroke:${sc}"` : ''}/>`;
  return d;
};
const icon = (k, n = 0, sc = '') => `<svg class="t${n}" viewBox="0 0 46 46" aria-hidden="true">${deco(n, sc)}<g class="glyph"${n >= 1 ? ' transform="translate(5.75 5.75) scale(.75)"' : ''}>${ICON[k]}</g></svg>`;
const spColor = (it) => { const k = C.masoSpecials(it)[0]; return k ? M.AFFIX[k].c : ''; };
const tag = (it) => { const q = C.masoQual(it); return `<span class="mq" style="--c:${q.c}">${q.n}</span>`; };
const lineHtml = (it) => `<ul class="mlines">${C.masoInfo(it).map((x) => `<li class="${x.sp ? 'sp' : ''}${x.top ? ' top' : ''}"${x.sp ? ` style="--sc:${x.c}"` : ''}>${x.sp ? '<em>秘奥</em>' : ''}${x.top ? '<em class="kiwami">極</em>' : ''}${x.t}</li>`).join('')}</ul>`;

/* ---------- 落ちた時の演出 ---------- */
const queue = []; let box = null, timer = 0;
const busy = () => !!box || queue.length > 0;
function show() {
  if (box || !queue.length) return;
  const q = queue.shift(), s = K().state;
  box = el('div', 'loot' + (q.big ? ' big' : '') + (q.level >= 2 ? ' high' : '') + (q.sc ? ' special' : '')); box.id = 'loot'; box.style.setProperty('--c', q.color); box.setAttribute('role', 'status');
  const card = el('div', 'lootcard', `<span class="lootico">${icon(q.icon, q.tier || 0, q.sc)}</span><div><p class="loothead">${q.head}</p><p class="lootname">${q.tag}<b>${q.name}</b></p>${q.body}${q.note ? `<p class="lootnote">${q.note}</p>` : ''}</div>`);
  const row = el('div', 'row');
  if (q.equip && !C.masoIsOn(s, C.masoFind(s, q.equip) || {})) { const b = el('button', 'primary', '装備する'); b.dataset.k = 'lootequip'; b.onclick = (ev) => { ev.stopPropagation(); C.masoEquip(K().state, q.equip); F.SFX.level(); K().save(); K().render(); close(); }; row.append(b); }
  const ok = el('button', '', queue.length ? `次へ（あと${queue.length}）` : '閉じる'); ok.dataset.k = 'lootok'; ok.onclick = (ev) => { ev.stopPropagation(); close(); }; row.append(ok);
  card.append(row); box.append(el('i', 'lootbeam'), el('i', 'lootflash'));
  for (let i = 0; i < 6 + q.level * 6; i++) { const p = el('i', 'lootspark'); p.style.setProperty('--x', Math.round(Math.random() * 100) + '%'); p.style.setProperty('--d', (Math.random() * .5).toFixed(2) + 's'); box.append(p); }
  box.append(card); document.body.append(box);
  F.unlock();
  if (q.level >= 3) F.celebrate('awaken'); else if (q.level === 2) F.celebrate('evolve'); else if (q.level === 1) F.SFX.learn(); else F.SFX.coin();
  if (K().state.settings.vibe !== false && q.level < 2 && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate(30 + q.level * 30); } catch (e) {}
  const stay = q.big ? 7000 : queue.length > 2 ? 1500 : 2600 + q.level * 500;
  timer = setTimeout(close, stay);
}
function close() { clearTimeout(timer); if (box) box.remove(); box = null; if (queue.length) setTimeout(show, 120); }
function lootItem(e) {
  const it = e.item, s = K().state, q = C.masoQual(it), kind = M.KINDS[it.k].n, level = it.u ? 3 : it.q, auto = e.result === 'auto';
  const worn = C.masoIsOn(s, it);
  queue.push({ color: q.c, level, big: !!it.u, icon: it.k, tier: C.masoTier(it), sc: spColor(it), head: it.u ? `唯一品の${kind}を手に入れた！` : `${kind}がドロップ！`, tag: tag(it), name: C.masoName(it), body: lineHtml(it),
    note: auto ? `自動で分解した → 魔装片+${M.QUAL[it.q].ash}` : worn ? '空いていたので装備した' : '装備タブの「魔装」に入った', equip: auto || worn ? 0 : it.id });
  /* たまり過ぎた時は、質の低いものから演出を省く */
  while (queue.length > 6) { const i = queue.findIndex((x) => x.level === Math.min(...queue.map((y) => y.level))); queue.splice(i, 1); }
  show();
}
function lootRegalia(id) {
  const p = C.PART[id];
  queue.push({ color: '#ffd45a', level: 2, big: false, icon: 'r', head: '遺装がドロップ！', tag: '<span class="mq" style="--c:#ffd45a">遺装</span>', name: p.n, body: '', note: '装備タブの「遺装」に入った' });
  show();
}
X.lootBusy = busy; X.lootClose = () => { queue.length = 0; close(); }; X.lootShow = lootItem;
const prevEvent = X.event;
X.event = function (e) {
  if (e.t === 'loot') { lootItem(e); K().save(); return; }
  if (e.t === 'regalia') { K().save(); lootRegalia(e.id); return; }
  prevEvent(e);
};

/* ---------- 装備タブ「魔装」 ---------- */
let filter = 'all', open = 0, showUni = false;
function itemCard(it) {
  const { el: h, btn, state: s, game, save, toast, modal, render } = K(), on = C.masoIsOn(s, it);
  const c = h('article', 'item masocard' + (on ? ' on' : ''), `<header><span class="lootico mini">${icon(it.k, C.masoTier(it), spColor(it))}</span>${tag(it)}<b>${C.masoName(it)}</b><em>${M.KINDS[it.k].n}・第${it.d}層</em></header>${lineHtml(it)}`);
  c.dataset.id = it.id; c.dataset.kind = it.k; if (C.masoSpecials(it).length) { c.classList.add('sp'); c.style.setProperty('--sc', spColor(it)); } c.style.setProperty('--c', C.masoQual(it).c);
  const row = h('div', 'row');
  const e = btn(on ? '外す' : '装備する', () => { C.masoEquip(s, it.id); F.SFX.level(); save(); }, on ? '' : 'primary'); e.dataset.k = 'masoequip'; row.append(e);
  if (!it.u) {
    const cost = C.masoRerollCost(it), r = btn(`引き直し（欠片${cost}）`, () => { open = open === it.id ? 0 : it.id; }, '', !!s.maso.pend || s.maso.ash < cost); r.dataset.k = 'masoreroll'; row.append(r);
  }
  c.append(row);
  if (!it.u) {
    const row2 = h('div', 'row');
    const l = btn(it.lock ? '鍵：かけた' : '鍵をかける', () => { C.masoLock(s, it.id); save(); }); l.dataset.k = 'masolock'; l.setAttribute('aria-pressed', it.lock);
    const d = btn(`分解する（欠片+${M.QUAL[it.q].ash}）`, () => { modal('分解しますか？', `<p>「${C.masoName(it)}」を分解して、魔装片を${M.QUAL[it.q].ash}得ます。元には戻せません。</p>`, [{ n: 'やめる' }, { n: '分解する', cls: 'danger', f: () => { C.masoDismantle(s, it.id); F.SFX.coin(); save(); render(); } }]); return false; }, '', on || it.lock); d.dataset.k = 'masoscrap';
    row2.append(l, d); c.append(row2);
  }
  if (open === it.id && !s.maso.pend && !it.u) {
    c.append(h('p', 'sub', '引き直したい能力を選んでください。新しい能力を見てから、入れ替えるか決められます（欠片は戻りません）。'));
    C.masoLines(it).forEach((t, i) => { const b = btn(t, () => { if (!C.masoReroll(game, it.id, i)) return false; open = 0; F.SFX.learn(); save(); }, 'wide'); b.dataset.k = 'masoline' + i; c.append(b); });
  }
  return c;
}
const MSORT = { score: ['性能順', (x) => C.masoScore(x)], tier: ['格の順', (x) => C.masoTier(x)], depth: ['階層順', (x) => x.d], got: ['入手順', (x) => x.id] };
let msort = 'score', mdown = true;
function pendCard() {
  const { el: h, btn, state: s, save } = K(), p = s.maso.pend, it = C.masoFind(s, p.id), next = { ...it, a: it.a.map((x, i) => (i === p.i ? p.a : x)) };
  const c = h('article', 'item masopend', `<header><b>引き直しの結果：${C.masoName(it)}</b></header><p class="sub">今の能力</p><p class="old">${C.masoLines(it)[p.i]}</p><p class="sub">新しい能力</p><p class="new">${C.masoLines(next)[p.i]}</p>`);
  c.id = 'masopend';
  const row = h('div', 'row');
  const a = btn('入れ替える', () => { C.masoSettle(s, true); F.celebrate('evolve'); save(); }, 'primary'); a.dataset.k = 'masotake';
  const b = btn('今のままにする', () => { C.masoSettle(s, false); save(); }); b.dataset.k = 'masokeep';
  row.append(a, b); c.append(row); return c;
}
X.maso = function (p) {
  const { el: h, btn, state: s, save, modal, render } = K(), m = s.maso;
  p.append(h('h2', '', `魔装 <small>所持 ${C.masoNormal(s).length}/${M.LIMIT}　唯一品 ${Object.keys(m.found).length}/${M.UNIQUES.length}　魔装片 ${fmt(m.ash)}</small>`),
    h('p', 'sub', '無限回廊の挑戦で、階の主が落とす装備。能力はランダム。武器・防具・装飾を1つずつ身につけられ、今の装備の鍛錬とは別に効きます。深い層ほど、また制約を重く背負うほど、良い品が落ちます。秘と神には、主人公の姿まで変える「秘奥」が付くことがあります。倒れても失いません。'),
    h('p', 'hint masopity', `神の天井：${m.dry >= M.PITY ? '<b>次に第50層より先で落ちる品は必ず神</b>' : `第50層より先で、神でない品があと${M.PITY - m.dry}個落ちたら、その次は必ず神`}`));
  const slots = h('div', 'masoslots');
  for (const [k, v] of Object.entries(M.KINDS)) {
    const it = m.on[k] && C.masoFind(s, m.on[k]);
    const c = h('button', 'masoslot' + (it ? '' : ' empty'), `<span class="lootico">${icon(k, it ? C.masoTier(it) : 0, it ? spColor(it) : '')}</span><small>${v.n}</small><b>${it ? C.masoName(it) : '空き'}</b>${it ? tag(it) : ''}`);
    if (it) c.style.setProperty('--c', C.masoQual(it).c);
    c.dataset.slot = k; c.onclick = () => { F.unlock(); F.SFX.tap(); filter = k; render(); }; slots.append(c);
  }
  p.append(slots);
  if (m.pend) p.append(pendCard());
  if (!m.inv.length) { p.append(h('p', 'hint', 'まだ持っていません。「世界」→「回廊」で挑戦し、階の主を倒すと手に入ります。第20層より先の主がときどき落とし、第50層ごとの主は稀以上を必ず落とします。')); const b = btn('回廊へ行く', () => { K().go('world', 'corr', {}); return false; }, 'primary wide'); b.dataset.k = 'masotocorr'; p.append(b); }
  const keep = h('div', 'row masokeeprow');
  [['全部残す', 0], ['稀以上', 1], ['秘以上', 2], ['神だけ', 3]].forEach(([n, v]) => { const b = btn(n, () => { m.keep = v; save(); }); b.dataset.k = 'keep' + v; b.setAttribute('aria-pressed', m.keep === v); keep.append(b); });
  p.append(h('p', 'sub', '自動分解：ここより低い質の品は、拾った時に魔装片になります'), keep);
  const junk = C.masoSweepList(s, 1).length;
  const sw = btn(`精と稀をまとめて分解（${junk}件）`, () => { modal('まとめて分解', `<p>装備中と鍵をかけた品を除く、精と稀の${junk}件を分解します。</p>`, [{ n: 'やめる' }, { n: '分解する', cls: 'danger', f: () => { C.masoSweep(s, 1); F.SFX.coin(); save(); render(); } }]); return false; }, 'wide', !junk); sw.dataset.k = 'masosweep'; p.append(sw);
  if (m.inv.length) {
    const chips = h('div', 'chips');
    for (const [k, n] of [['all', '全部'], ...Object.entries(M.KINDS).map(([k, v]) => [k, v.n])]) { const b = h('button', 'chip', n); b.setAttribute('aria-pressed', filter === k); b.dataset.mf = k; b.onclick = () => { F.unlock(); F.SFX.tap(); filter = k; render(); }; chips.append(b); }
    p.append(chips);
    const bar = h('div', 'filters sorting'), so = h('select'); so.dataset.k = 'masosort'; so.setAttribute('aria-label', '魔装の並び順'); so.innerHTML = Object.entries(MSORT).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join(''); so.value = msort; so.onchange = () => { msort = so.value; render(); };
    const dir = btn(mdown ? '降順 ↓' : '昇順 ↑', () => { mdown = !mdown; }, 'dir'); dir.dataset.k = 'masodir'; bar.append(so, dir); p.append(bar);
    const key = MSORT[msort][1], list = m.inv.filter((x) => filter === 'all' || x.k === filter).sort((a, b) => C.masoIsOn(s, b) - C.masoIsOn(s, a) || (mdown ? key(b) - key(a) : key(a) - key(b)) || C.masoScore(b) - C.masoScore(a));
    for (const it of list) p.append(itemCard(it));
  }
  const u = btn(`唯一品の手配書（${Object.keys(m.found).length}/${M.UNIQUES.length}）　${showUni ? '▲' : '▼'}`, () => { showUni = !showUni; }, 'wide'); u.dataset.k = 'unitab'; p.append(u);
  if (showUni) {
    p.append(h('p', 'sub', `条件を満たした挑戦で10層の区切りを越えるたびに手に入る機会があります（1回の挑戦で1つまで。${M.UNI_WAIT}回外れると次は確定）。`));
    const ul = h('ul', 'secrets unilist', M.UNIQUES.map((x) => { const got = m.found[x.id]; return `<li class="${got ? 'found' : ''}"><b>${got ? '✓ ' : ''}${x.n}</b>（${M.KINDS[x.kind].n}）<br><small>${C.masoNeed(x)}</small><br><small>能力：${x.a.map((k) => M.AFFIX[k].word).join('・')}</small></li>`; }).join(''));
    ul.id = 'unilist'; p.append(ul);
  }
};
})();
