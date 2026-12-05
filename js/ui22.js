/* 自己ベスト、まとめて操作、目的の絞り込み、軽量モード、不具合報告 */
(function () {
const D = window.DATA, C = window.CORE, F = window.FXS, fmt = F.fmt, K = () => window.UIK, X = window.UIX;
const $ = (q) => document.querySelector(q);
const num = (k, v) => (k === 'spin' ? v.toFixed(1) : fmt(v));

/* ---------- 自己ベスト ---------- */
X.best = function (p) {
  const { el, state: s } = K(); if (!C.has(s, 'burst')) return;
  p.append(el('h2', '', '暴走の自己ベスト <small>指で参加した暴走の記録。報酬は変わりません</small>'),
    el('dl', 'stats best', Object.entries(C.BEST).map(([k, [n, u]]) => `<div><dt>${n}</dt><dd>${s.best[k] ? num(k, s.best[k]) + u : '―'}</dd></div>`).join('')));
};
const event = F.event;
F.event = function (e) {
  const out = event.apply(this, arguments);
  if (e.t === 'feverres' && e.r.best) {
    const lines = Object.entries(e.r.best).map(([k, x]) => `自己ベスト更新　${C.BEST[k][0]} <b>${num(k, x.v)}${C.BEST[k][1]}</b>${x.old ? `<small>（前回 ${num(k, x.old)}）</small>` : ''}`);
    const box = $('#fover:not([hidden]) .fbox'), line = $('#fnote:not([hidden])');
    if (box) { const d = document.createElement('div'); d.className = 'newbest'; d.innerHTML = lines.join('<br>'); box.insertBefore(d, box.querySelector('.cards')); }
    else if (line) line.insertAdjacentHTML('beforeend', lines.map((t) => `<em>${t}</em>`).join(''));
  }
  return out;
};

/* ---------- まとめて操作：できることがある時だけ出す ---------- */
const names = (l) => l.slice(0, 20).join('、') + (l.length > 20 ? `　ほか${l.length - 20}個` : '');
const wide = (label, key, fn) => { const { btn } = K(), b = btn(label, fn, 'primary wide bulk'); b.dataset.k = key; return b; };
X.bulkGoal = function (p) {
  const { state: s, toast } = K(), n = C.claimList(s).length; if (!n) return;
  p.append(wide(`使命の報酬をまとめて受け取る（${n}件〜）`, 'claimall', () => { const c = C.claimAll(s); F.SFX.learn(); toast(`使命の報酬を${c}件受け取った`); }));
};
X.bulkGear = function (p) {
  const { state: s, toast } = K(), can = Object.keys(C.GEAR).some((k) => { const c = C.gearCost(s, k); return s.gear[k] < C.gearCap(s) && s.gold >= c.gold && s.mats[c.mat] >= c.n; });
  if (!can) return;
  p.append(wide('払える限り、まとめて鍛える', 'forgeall', () => { const c = C.forgeAll(s); F.SFX.boom(); toast(`装備を${c}段階鍛えた`); }));
};
X.bulkSkill = function (p) {
  const { state: s, modal, game, drain, toast, buildSkillBar, save, render } = K(), l = C.evolveList(s); if (l.length < 2) return;
  p.append(wide(`進化できる${l.length}個をまとめて進化`, 'evolveall', () => {
    modal('まとめて進化', `<p>次のスキルを進化させます。魔晶と素材を使い、足りなくなった分はそのまま残ります。</p><p class="sub">${names(l.map((id) => C.SKILL[id].n))}</p>`, [{ n: 'やめる' }, { n: '進化させる', cls: 'primary', f: () => {
      const done = C.evolveAll(s, (x) => game.emit(x)); buildSkillBar(); save(); F.celebrate('evolve'); drain(); render(); toast(`${done.length}個のスキルが進化した`);
      modal('進化したスキル', `<p>${done.slice(0, 20).map(([a, b]) => `${C.SKILL[a].n} → <b>${C.SKILL[b].n}</b>`).join('<br>')}${done.length > 20 ? `<br>ほか${done.length - 20}個` : ''}</p>`, [{ n: 'OK', cls: 'primary' }]);
    } }]);
  }));
};

/* ---------- 軽量モード ---------- */
X.lightButton = function (row) {
  const { btn, state: s, save } = K(), b = btn('軽量モード ' + (s.settings.light ? 'ON' : 'OFF'), () => { s.settings.light = !s.settings.light; apply(); save(); }, 'wide'); b.dataset.k = 'light'; b.setAttribute('aria-pressed', !!s.settings.light);
  row.append(b, K().el('p', 'sub', '火花の数と画面の更新回数を減らします。動きが重い、端末が熱くなる時に。'));
};
function apply() { const g = K() && K().game; if (g) document.body.classList.toggle('light', !!g.s.settings.light); }
const tick = X.tick;
X.tick = function () { apply(); return tick.apply(this, arguments); };

/* ---------- 持ち物の数を一の位まで ---------- */
const full = (v) => { v = Math.floor(v || 0); return v.toLocaleString('en-US'); };
function holdings() {
  const { el, state: s, modal } = K(), body = el('div', 'mbody exact');
  const group = (title, rows) => { rows = rows.filter(Boolean); if (rows.length) body.append(el('h3', '', title), el('dl', '', rows.map(([n, v, u]) => `<div><dt>${n}</dt><dd>${v}${u ? `<small>${u}</small>` : ''}</dd></div>`).join(''))); };
  const row = (n, v) => [n, full(v), v >= 100000 ? fmt(v) : ''];
  group('基本', [row('魔晶', s.gold), row('経験値', s.exp), row('次のLvまで', Math.max(0, C.expNeed(s.lv) - s.exp)), row('レベル', s.lv), row('能力ポイント', s.pts), s.stones ? row('秘石', s.stones) : null, s.proof ? row('異界の証', s.proof) : null, s.maso && s.maso.ash ? row('魔装片', s.maso.ash) : null, s.shards ? row('遺片', s.shards) : null]);
  group('道具', C.ITEMS.filter((x) => s.items[x.id]).map((x) => row(x.n, s.items[x.id])));
  group('主の素材', Object.entries(s.bmat || {}).filter(([i, v]) => v && C.CREST[i]).map(([i, v]) => row(C.CREST[i][0], v)));
  group('土地の素材', D.AREAS.map((a, i) => (s.mats[i] ? row(a.mat, s.mats[i]) : null)));
  group('記録', [row('討伐数', s.totalKills), row('主の撃破', s.bossWins), row('番人の撃破', s.eliteWins), row('暴走', s.bursts || 0)]);
  if ([s.gold, s.exp, s.pts, ...s.mats].some((v) => v > Number.MAX_SAFE_INTEGER)) body.append(el('p', 'sub', '※約9007兆を超える数は、下の方の桁がおおよその値になります。'));
  modal('持ち物の数', body, [{ n: '閉じる', cls: 'primary' }]);
}
X.holdings = holdings;
{ const m = document.querySelector('.money'); m.setAttribute('role', 'button'); m.tabIndex = 0; m.setAttribute('aria-label', '持ち物の数を見る'); m.addEventListener('click', () => { holdings(); }); }

/* ---------- 不具合報告：外には何も送らない。文章を作ってコピーするだけ ---------- */
function report(withSave) {
  const { state: s, game } = K(), a = D.AREAS[s.area], errs = window.MODE.errors();
  const lines = ['【無窮の魔核 不具合報告】', '（ここに起きたことを書いてください：何をしたら、どうなったか）', '',
    `版: ${D.VERSION}　保存枠: ${window.MODE.debug ? 'デバッグ用' : '本編'}`, `日時: ${new Date().toString()}`, `端末: ${navigator.userAgent}`,
    `画面: ${innerWidth}×${innerHeight}（倍率${devicePixelRatio}）　ホーム画面から起動: ${navigator.standalone || matchMedia('(display-mode: standalone)').matches ? 'はい' : 'いいえ'}`,
    `進行: Lv${s.lv}　場所: ${a ? a.n : '回廊'}　制覇: ${s.beaten.filter(Boolean).length}　討伐: ${s.totalKills}　暴走: ${s.bursts}回`,
    `状態: 主戦${game.bossMode ? 'あり' : 'なし'}　暴走中${game.fever ? game.fever.mode : 'なし'}`, `設定: ${JSON.stringify(s.settings)}`, '',
    `直近のエラー: ${errs.length ? '' : 'なし'}`, ...errs.map((e) => `- ${e.at} v${e.v} ${e.mode} ×${e.n}\n  ${e.text}`)];
  if (withSave) lines.push('', 'セーブ:', C.exportSave(s));
  return lines.join('\n');
}
X.bugReport = function (p) {
  const { el, btn, toast, save } = K(), n = window.MODE.errors().length;
  p.append(el('h2', '', `不具合の報告 <small>控えているエラー ${n}件</small>`), el('p', 'sub', '状況をまとめた文章を作ってコピーします。自動ではどこにも送りません。Claudeとの会話などに貼り付けてください。'));
  const box = el('textarea'); box.id = 'report'; box.rows = 5; box.hidden = true; box.setAttribute('aria-label', '不具合報告の文章');
  const row = el('div', 'row');
  for (const [label, key, with_] of [['状況だけコピー', 'report', false], ['セーブも付けてコピー', 'reportsave', true]]) {
    const b = el('button', '', label); b.dataset.k = key;
    b.onclick = () => { F.unlock(); F.SFX.tap(); if (with_) save(); box.hidden = false; box.value = report(with_); box.select(); const ok = () => toast('コピーしました'), ng = () => toast('下の欄を長押しして全選択・コピーしてください'); if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(ok, ng); else ng(); };
    row.append(b);
  }
  p.append(row, box);
  if (n) p.append(btn('控えたエラーを消す', () => { window.MODE.clearErrors(); }, 'wide'));
};
window.REPORT = report;
})();
