/* 中盤の新要素の画面 */
(function () {
const C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK;
const X = (window.UIX = window.UIX || {});

X.lineage = function (p) {
  const { el, btn, state, game, toast } = K(); if (!C.has(state, 'line')) return;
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

X.event = function (e) {
  if (e.t === 'lineage') { const { modal, save, buildSkillBar } = K(), l = C.LINES[e.line]; buildSkillBar(); save(); F.celebrate('awaken'); modal('異形へと進化した', `<div class="get" style="--c:${l.c}"><span>${l.n}　第${e.stage}段階</span><strong>${l.names[e.stage - 1]}</strong><p>${l.d[e.stage - 1]}</p></div>`, [{ n: '受け入れる' }], 'shine'); }
};
})();
