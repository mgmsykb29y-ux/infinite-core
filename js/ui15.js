/* v9：無限回廊の挑戦の画面 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;

const curseLine = (id) => { const x = C.CURSE[id]; return `<b>${x.n}</b><small>${x.d}　<i>報酬+${x.w * 12}%・戦利品の質↑</i></small>`; };
const boonLine = (id) => { const x = C.BOON[id]; return `<b>${x.n}</b><small>${x.d}</small>`; };
const list = (o, T) => Object.entries(o).map(([k, n]) => `<li>${T[k].n}${n > 1 ? ' ×' + n : ''}<small>　${T[k].d}</small></li>`).join('');

function enter() { const { state, game, setTab, drain } = K(); if (!state.run && !state.guideRun) { guide(enter); return false; } if (!C.startRun(game)) return false; F.reset(); setTab('battle'); drain(); return true; }
/* 回廊の案内：初めて挑むときに一度出す。回廊の画面からいつでも読める */
const GUIDE = [
  ['潜る', '第1層から始まる。1層は魔物3体と階層の主。主の前でもHPは全回復しない。'],
  ['選ぶ', '10層ごとに、制約（敵が有利になる）と強化を1つずつ選ぶ。制約が重いほど報酬が増える。'],
  ['拾う', '第20層より先の主がランダムな能力の装備「魔装」を落とすことがある。50層ごとの主は稀以上を必ず落とす。深い層・重い制約ほど良い品になる。'],
  ['終わる', '倒れるか、1体に150秒かかると終了（60秒から敵が猛る）。いつでも帰還できる。記録と手に入れた物は残る。'],
  ['鍛え直す', '20層より先は敵が急に強くなる。終了時に敗因が出るので、装備や技を組み替えて再挑戦。稼ぎ場なら放置で素材を集められる。'],
];
function guide(next) {
  const { state: s, modal, save } = K();
  modal('無限回廊の歩き方', `<ul class="guide10">${GUIDE.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ul>`,
    next ? [{ n: 'あとで' }, { n: '挑戦する', cls: 'primary', f: () => { s.guideRun = 1; save(); next(); } }] : [{ n: '閉じる', cls: 'primary' }], 'guidecard');
}
function leave() {
  const { state, modal, game, drain, save } = K(), run = state.run; if (!run) return;
  const r = C.endReward(run, run.depth);
  modal('回廊から帰還する', `<p>第${run.depth}層まで越えた挑戦を終えます。</p><p class="sub">受け取り：異界の証×${r.proof}・追想の結晶×${r.stones}</p>`, [{ n: '続ける' }, { n: '帰還する', cls: 'primary', f: () => { C.endRun(game, 'return'); F.reset(); drain(); save(); } }]);
}
X.runEnter = enter; X.runLeave = leave;

/* ---------- 回廊の画面（上半分） ---------- */
X.runPanel = function (p) {
  const { el, btn, state: s, game, setTab, drain, save } = K(), run = s.run;
  p.append(el('h2', '', `無限回廊 <small>自己記録 第${s.deep}層${s.deep ? `〈${window.NAMES.zone(s.deep)}〉` : ''}${s.oldFloor ? `　旧回廊の記録 第${s.oldFloor}層` : ''}</small>`),
    el('p', 'sub', '入口から潜る挑戦です。10層ごとに制約と強化を1つずつ選びます。倒れると終わりですが、手に入れた物は残ります。20層より先は敵が急に強くなるので、装備と技の組み方で突破します。1体に150秒かかると押し返されます。'));
  const how = btn('回廊の歩き方', () => { guide(); return false; }, 'wide'); how.dataset.k = 'runguide';
  const go = btn(run ? `挑戦を再開（第${run.depth + 1}層）` : '挑戦する（第1層から）', () => enter(), 'primary wide'); go.dataset.k = 'runstart'; p.append(go, how);
  if (run) {
    p.append(el('article', 'item runbuild', `<header><b>今の挑戦</b><em>報酬×${C.runMult(run)}</em></header><p class="sub">制約</p><ul>${list(run.curses, C.CURSE) || '<li>なし</li>'}</ul><p class="sub">強化</p><ul>${list(run.boons, C.BOON) || '<li>なし</li>'}</ul>`));
    const q = btn('この挑戦を終えて報酬を受け取る', () => { leave(); return false; }, 'wide'); q.dataset.k = 'runend'; p.append(q);
  }
  const here = C.isEndless(s) && !run;
  const farm = btn(here ? `稼ぎ場にいます（第${s.endless + 1}層）` : `稼ぎ場へ（第${C.farmFloor(s) + 1}層・放置向き）`, () => { if (run) return false; game.setArea(D.ENDLESS); F.reset(); setTab('battle'); drain(); }, 'wide', !!run || here); farm.dataset.k = 'farm'; p.append(farm);
  const auto = btn('制約と強化のおまかせ選択 ' + (s.settings.autoPick ? 'ON' : 'OFF'), () => { s.settings.autoPick = !s.settings.autoPick; save(); }, 'wide'); auto.setAttribute('aria-pressed', !!s.settings.autoPick); auto.dataset.k = 'autopick'; p.append(auto);
  p.append(el('p', 'hint', '戦利品：第20層より先の主がランダム能力の装備「魔装」を落とすことがあります。50層ごとの主は稀以上を必ず落とします。'));
  if (run) { const o = C.masoOdds(run.depth, C.runWeight(run)); p.append(el('p', 'hint', `今の戦利品（制約の重さ${Math.round(C.runWeight(run))}）：主1体が落とす確率${(o.drop * 100).toFixed(1)}%・秘${Math.round(o.secret * 100)}%・神${(o.god * 100).toFixed(1)}%・神の天井まで${Math.max(0, C.MASO.PITY - s.maso.dry)}個`)); }
  const tm = btn(`魔装を見る（唯一品 ${Object.keys(s.maso.found).length}/${C.MASO.UNIQUES.length}）`, () => { K().go('gear', 'maso', {}); return false; }, 'wide'); tm.dataset.k = 'tomaso'; p.append(tm);
  p.append(el('p', 'hint', `回廊で手に入る魔晶：+${s.deep}%（最深層1につき+1%）`));
  const fit = C.deepFit(s);
  const grow = el('p', 'hint', fit >= 1 ? `経験値の保証：稼ぎ場で1時間戦うと、レベルが約${C.DEEP_RATE * 100}%上がる` : `経験値の保証：1時間で約${(C.DEEP_RATE * 100 * fit).toFixed(2)}%（最深記録に対して育ちすぎ。記録を伸ばすと戻る）`); grow.id = 'deepgrow'; p.append(grow);
  p.append(el('p', 'hint', `第100層より先は、記録を1層更新するたびにレベル+0.5%`));
  const next = C.DEPTHS.findIndex((d) => !s.dm[d]);
  if (next >= 0) { const r = C.depthReward(next); p.append(el('p', 'hint', `次の節目：第${C.DEPTHS[next]}層 → 追想の結晶×${r.stones}・異界の証×${r.proof}・主人公の光輪が増える`)); }
  const last = s.runs[0]; if (last && C.CAUSE[last.w]) p.append(el('p', 'hint', `前回の敗因：${C.CAUSE[last.w][0]}。${C.CAUSE[last.w][1]}`));
  if (s.runs.length) p.append(el('p', 'sub', `最近の挑戦：${s.runs.map((x) => `第${x.d}層（×${x.m}${C.CAUSE[x.w] ? '・' + C.CAUSE[x.w][0] : ''}）`).join('、')}`));
};

/* ---------- 制約と強化を選ぶ ---------- */
let asking = false;
function askPick() {
  const { state: s, modal, game, save, drain } = K(), run = s.run;
  if (asking || !run || !run.pick || s.settings.autoPick || !C.isEndless(s) || (X.lootBusy && X.lootBusy())) return;
  const first = !s.tut.pickguide && !s.tutOff;
  asking = true; const p = run.pick, done = () => { asking = false; };
  if (!p.curse) {
    const easy = p.curses.slice().sort((a, b) => C.CURSE[a].w - C.CURSE[b].w)[0];
    modal(`第${run.depth}層を越えた：制約を選ぶ`, `${first ? '<p class="firsthint"><b>案内 ①／②</b>まず<b>敵が有利になる「制約」</b>を1つ選びます。迷ったら<b>「まずはこれ」</b>の付いた軽いものを。慣れたら重いものを選ぶと、報酬と戦利品の質が上がります。</p>' : ''}<p class="sub">重い制約ほど、持ち帰る報酬が増え、良い魔装が落ちます（今は×${C.runMult(run)}・戦利品の重さ${Math.round(C.runWeight(run))}）</p>`,
      [...p.curses.map((id) => ({ n: curseLine(id), cls: 'pick curse c-' + id.split(':')[0] + (first && id === easy ? ' rec' : ''), f: () => { C.pickCurse(game, id); done(); save(); askPick(); } })), { n: 'ここで帰還する', f: () => { done(); C.endRun(game, 'return'); F.reset(); drain(); save(); } }], 'picks9');
  } else {
    const good = ['life', 'atk', 'leech', 'second'].find((id) => p.boons.includes(id)) || p.boons[0];
    modal('強化を選ぶ', `${first ? '<p class="firsthint"><b>案内 ②／②</b>次に<b>自分が有利になる「強化」</b>を1つ選びます。迷ったら<b>「まずはこれ」</b>を。倒れにくくなるほど深く潜れます。</p>' : ''}<p class="sub">この挑戦の間だけ続きます。受けた制約：${C.CURSE[p.curse].n}</p>`,
      p.boons.map((id) => ({ n: boonLine(id), cls: 'pick boon' + (first && id === good ? ' rec' : ''), f: () => { s.tut.pickguide = 1; C.pickBoon(game, id); done(); save(); K().buildSkillBar(); } })), 'picks9');
  }
}

const whyHtml = (w) => `<div class="why10box"><h3>敗因：${w.keys.map((k) => C.CAUSE[k][0]).join('・')}</h3><ul>${w.facts.map((x) => `<li>${x}</li>`).join('')}</ul><p>${w.keys.map((k) => C.CAUSE[k][1]).join('<br>')}</p></div>`;

const event = X.event;
X.event = function (e) {
  const { modal, toast, save, buildSkillBar } = K();
  if (e.t === 'pick') return;
  if (e.t === 'skip') { F.say(`駆け抜けた！ +${e.n}層`, '#9fffd0', 1.2); return; }
  if (e.t === 'runstart') { asking = false; toast('回廊に踏み込んだ'); buildSkillBar(); return; }
  if (e.t === 'runend') {
    asking = false; save(); buildSkillBar();
    const st = K().state, tip = st.maso.got && !st.tut.maso && !st.tutOff ? '<p class="firsthint"><b>次はここ</b>手に入れた魔装は<b>「装備」→「魔装」</b>で確かめて身につけます。装備すると次はもっと深く潜れます。</p>' : '';
    modal(e.how === 'fall' ? '回廊で倒れた' : e.how === 'time' ? '回廊に押し返された' : '回廊から帰還した', `<div class="get" style="--c:#d8a8ff"><span>${e.record ? '自己記録を更新！' : `自己記録 第${e.best}層`}</span><strong>第${e.depth}層まで到達</strong><p>異界の証×${e.proof}・追想の結晶×${e.stones}（制約の倍率×${e.mult}）</p></div>${e.why ? whyHtml(e.why) : '<p class="sub">装備や技、権能を組み替えると、もっと深くへ行けます。</p>'}${tip}`, [{ n: '受け取る', cls: 'primary' }, ...(st.maso.got ? [{ n: '魔装を見る', f: () => K().go('gear', 'maso', {}) }] : [])], 'shine why10');
    return;
  }
  if (e.t === 'deeplv') { save(); K().toast(`記録更新：レベルが${fmt(e.up)}上がった（${e.n}層ぶん）`); }
  if (e.t === 'depthmile') { save(); F.celebrate('awaken'); modal(`回廊の節目：第${e.d}層`, `<div class="get" style="--c:#9ffcff"><p>追想の結晶×${e.r.stones}・異界の証×${e.r.proof}</p><p>光輪が${e.rank}本になった</p></div>`, [{ n: '刻む', cls: 'primary' }], 'shine'); return; }
  event(e);
};
const tick = X.tick;
X.tick = function () {
  tick(); const { state: s, modal, save, game } = K();
  askPick();
  $('#stage').classList.toggle('inrun', C.inRun(s));
  const foe = game.enemy; if (C.inRun(s) && foe && !foe.done && foe.age > C.FURY - 15) $('#next').textContent = `${foe.age > C.FURY ? '敵が猛っている！' : 'まもなく敵が猛る'}　押し返されるまで${Math.max(0, Math.ceil(C.LIMIT - foe.age))}秒`;
  const limit = C.usableSlots(s);
  [...$('#skills').children].forEach((b, i) => { if (C.inRun(s) && s.slots[i] && i >= limit) b.classList.add('barred'); });
  if (s.notice9 && !game.rush) { const n = s.notice9; s.notice9 = 0; save(); modal('無限回廊が生まれ変わりました', `<p>回廊は<b>入口から潜る挑戦</b>になりました。</p><ul class="unlock"><li>前の記録（第${n}層）は「旧回廊の記録」として残り、強化の上限もそのままです</li><li>回廊の主の撃破・物語・称号も引き継ぎます</li><li>「世界」→「回廊」から挑戦できます</li></ul>`); }
};
const $ = (q) => document.querySelector(q);

/* ---------- 深さの節目で増える光輪 ---------- */
const crest = window.ART.crestLook;
window.ART.crestLook = function (c, s, t, lunge) {
  crest(c, s, t, lunge);
  const n = C.depthRank(s); if (!n) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const col = ['#9ffcff', '#a8c8ff', '#c9a0ff', '#ff9ae8', '#ff9a9a', '#ffd070', '#fff0a0', '#ffffff', '#9fffc8', '#ffc8f0'][i]; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 12; c.lineWidth = 3.5; c.beginPath(); const a = t * (.5 + i * .12) * (i % 2 ? -1 : 1); c.arc(0, -108, 56 + i * 9, a, a + 1.7 + (i % 3) * .5); c.stroke(); }
  c.restore();
};
})();
