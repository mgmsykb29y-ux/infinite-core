/* 中盤の新要素の画面 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK;
let dexEl = 'all', dexOwn = 'all', dexPage = 0, open = null;
const X = (window.UIX = window.UIX || {});

X.dex = function (p) {
  const { el, state, rankTag, elTag, typeTag } = K(), all = C.dex(state), own = all.filter((x) => x.owned).length;
  p.append(el('h2', '', `スキル図鑑 <small>${own}/${all.length}種　融合で生んだ数 ${Object.keys(state.skills).filter((i) => C.SKILL[i].fused).length}</small>`));
  const row = el('div', 'filters');
  const a = el('select'); a.setAttribute('aria-label', '属性'); a.innerHTML = '<option value="all">すべての属性</option>' + Object.entries(D.ELEMENTS).map(([k, v]) => `<option value="${k}">${v.n}属性</option>`).join(''); a.value = dexEl; a.onchange = () => { dexEl = a.value; dexPage = 0; K().render(); };
  const b = el('select'); b.setAttribute('aria-label', '入手状況'); b.innerHTML = '<option value="all">すべて</option><option value="no">未習得のみ</option><option value="yes">習得済みのみ</option>'; b.value = dexOwn; b.onchange = () => { dexOwn = b.value; dexPage = 0; K().render(); };
  row.append(a, b); p.append(row);
  const list = all.filter((x) => (dexEl === 'all' || x.k.el === dexEl) && (dexOwn === 'all' || (dexOwn === 'yes') === x.owned)).sort((x, y) => x.k.rank - y.k.rank);
  const pages = Math.max(1, Math.ceil(list.length / 30)); dexPage = Math.min(dexPage, pages - 1);
  const box = el('div', 'dex');
  for (const x of list.slice(dexPage * 30, dexPage * 30 + 30)) {
    const c = el('button', 'dexrow' + (x.owned ? '' : ' no'), `<span>${rankTag(x.k.rank)} ${elTag(x.k.el)} <b>${x.owned ? x.k.n : '？？？'}</b></span><small>${x.src}</small>`);
    c.onclick = () => { F.unlock(); F.SFX.tap(); open = open === x.id ? null : x.id; K().render(); };
    if (open === x.id) {
      let more = '';
      if (x.owned) { const e1 = C.ensure(x.id + '+'), e2 = e1 && C.ensure(x.id + '++'); more += `<p>${x.k.d}</p>`; if (e1 && !/^aw/.test(x.id)) more += `<p class="sub">進化：${e1.n}${e2 ? ' → ' + e2.n : ''}</p>`; more += `<p class="sub">融合：Lv5以上で他のスキルと融合できる${x.fuse.length ? '。秘伝：' + x.fuse.join('・') : ''}</p>`; }
      else more = `<p class="sub">${D.TYPES[x.k.type]}の力。手がかり：${x.src}。同じ魔物を倒し続けると必ず喰らえます。</p>`;
      c.append(el('div', '', `${typeTag(x.k.type)}${more}`));
    }
    box.append(c);
  }
  p.append(box);
  if (pages > 1) { const n = el('div', 'row'); const go = (d) => () => { dexPage += d; document.querySelector('#panel').scrollTop = 0; K().render(); }; const l = el('button', '', '前へ'), r = el('button', '', '次へ'); l.disabled = !dexPage; r.disabled = dexPage >= pages - 1; l.onclick = go(-1); r.onclick = go(1); n.append(l, el('span', 'page', `${dexPage + 1}/${pages}`), r); p.append(n); }
};

X.lineage = function (p) {
  const { el, btn, state, game, toast, modal } = K(); if (!C.has(state, 'line')) return;
  const n = C.lineStageOf(state), next = C.LINE_AT[n], cost = C.lineCost(state);
  p.append(el('h2', '', `異形の系譜 <small>${state.line ? C.LINES[state.line].names[n - 1] : '未選択'}　第${n}段階</small>`));
  p.append(el('p', 'sub', `主人公の進化の道。${next ? `制覇${next}エリアで次の段階へ。` : '最終段階。'}${state.line ? `選び直しは魔晶${fmt(cost)}（成長も習得したスキルも失いません）。` : '最初の選択は無料です。'}`));
  for (const [id, l] of Object.entries(C.LINES)) {
    const on = state.line === id, c = el('article', 'item line' + (on ? ' on' : ''), `<header><b style="color:${l.c}">${l.n}</b><em>${on ? '選択中' : ''}</em></header>${l.d.map((d, i) => `<p class="${on && i === n - 1 ? 'gain' : 'sub'}">${i + 1}段階 ${l.names[i]}：${d}　＋スキル「${C.SKILL[`ln_${id}${i + 1}`].n}」</p>`).join('')}`);
    c.style.setProperty('--c', l.c);
    if (!on) { const b = btn(state.line ? `この系譜へ（魔晶${fmt(cost)}）` : 'この系譜を選ぶ', () => { if (game.bossMode) { toast('ボス戦中は変えられません'); return false; } if (!C.chooseLine(state, id, (x) => game.emit(x))) return false; F.celebrate('awaken'); K().drain(); K().buildSkillBar(); }, 'primary', state.gold < cost); b.dataset.k = 'line-' + id; c.append(b); }
    p.append(c);
  }
};

/* 戦闘画面の追加ボタン */
X.stage = function () {
  const { state, game } = K(), b = document.querySelector('#stancebtn'); b.hidden = !C.has(state, 'stance');
  if (b.hidden) return;
  const [k] = C.stanceOf(game), s = C.STANCES[k]; b.style.setProperty('--c', s.c);
  const label = state.stance === 'auto' ? 'おまかせ' : '構え'; const html = `<small>${label}</small><b>${s.n}</b>`; if (b.dataset.v !== html) { b.dataset.v = html; b.innerHTML = html; }
};
X.bind = function () {
  const b = document.querySelector('#stancebtn');
  b.onclick = () => { const { state, game, toast, save } = K(); F.unlock(); C.nextStance(state); const [k] = C.stanceOf(game); F.SFX.tap(); toast(state.stance === 'auto' ? 'おまかせ構え：状況に合わせて切り替える（効果は控えめ）' : `${C.STANCES[k].n}：${C.STANCES[k].d}`); save(); X.stage(); };
};
X.event = function (e) {
  if (e.t === 'lineage') { const { modal, save, buildSkillBar } = K(), l = C.LINES[e.line]; buildSkillBar(); save(); F.celebrate('awaken'); modal('異形へと進化した', `<div class="get" style="--c:${l.c}"><span>${l.n}　第${e.stage}段階</span><strong>${l.names[e.stage - 1]}</strong><p>${l.d[e.stage - 1]}</p></div>`, [{ n: '受け入れる' }], 'shine'); }
};
})();
