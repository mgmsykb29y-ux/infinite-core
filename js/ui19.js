/* 魔核暴走の画面：大群の一掃、解放の稲妻、暴走中だけの重低音、結果発表、次の型までの目印 */
(function () {
const C = window.CORE, D = window.DATA, A = window.ART, F = window.FXS, K = () => window.UIK;
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const R = (a, b) => a + Math.random() * (b - a);
const game = () => K() && K().game;
const goal = el('div'); goal.id = 'fgoal'; goal.hidden = true; goal.innerHTML = '<p><i></i></p><b></b><small></small>';
$('#app').insertBefore(goal, $('main'));
const cv = el('canvas'); cv.id = 'fcv'; $('#stage').append(cv); const x = cv.getContext('2d');
const over = el('div'); over.id = 'fover'; over.hidden = true; document.body.append(over);
const relBar = el('div'); relBar.id = 'rel'; relBar.hidden = true; relBar.innerHTML = '<b>魔核解放中　弱点コアを砕き、締めろ</b>'; $('#stage').append(relBar);
const note = el('div'); note.id = 'fnote'; note.hidden = true; $('#stage').append(note);
const flashEl = el('div'); flashEl.id = 'fflash'; document.body.append(flashEl);
/* 設定「画面の揺れと閃光」「端末の振動」「効果音」を、暴走の演出にも効かせる */
const opt = () => (game() && game().s.settings) || {};
const quake = () => { const o = opt(); return o.shake === false ? { shake: 0, flash: .22 } : o.shakeSoft ? { shake: .4, flash: .55 } : { shake: 1, flash: 1 }; };
function flash(c) { flashEl.style.filter = `opacity(${quake().flash})`; flashEl.style.background = c; flashEl.classList.remove('on'); void flashEl.offsetWidth; flashEl.classList.add('on'); }
function buzz(p) { if (opt().vibe !== false && navigator.vibrate && navigator.userActivation?.hasBeenActive) try { navigator.vibrate(p); } catch (e) {} }

/* ---- 効果音：重低音と金属は暴走中だけ。それ以外は元の音のまま ---- */
let S = null, actx = null, vol = null;
function audio() { try { if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); vol = actx.createGain(); vol.connect(actx.destination); S = window.PSFX.make(actx, vol); } if (actx.state !== 'running') actx.resume(); } catch (e) {} }
document.addEventListener('pointerdown', audio, { capture: true });
const snd = (name, ...a) => { const o = opt(); if (S && o.sound !== false && actx.state === 'running' && !document.hidden) { vol.gain.value = Math.min(1.05, (o.vol ?? .6) / .6); S[name](...a); } };
const raging = () => { const g = game(), f = g && g.fever; return !!f && f.mode !== 'result'; };
const O = Object.assign({}, F.SFX), during = (name, f) => (...a) => (raging() && S ? f(...a) : O[name] && O[name](...a));
Object.assign(F.SFX, {
  swing: during('swing', () => {}), crit: during('crit', () => snd('gakin', 4)), boom: during('boom', () => snd('boom', .85)),
  parry: during('parry', () => snd('gakiin', 1)), win: during('win', () => { snd('gakiin', 1.2); snd('boom', 1, .1); }),
  burst: during('burst', () => snd('release')), crack: during('crack', () => snd('crack')), core: during('core', () => snd('warn')), slash: during('slash', (k = 0) => snd('gakin', k)),
});
const base = F.event;
F.event = function (e) {
  if (e.t === 'fever') return begin(e.kind);
  if (e.t === 'feverres') return result(e.r);
  if (e.t === 'feverend') { close(); return; }
  const g = game();
  /* 解放中の斬撃は二重になる */
  if (e.t === 'slash' && raging() && g.hero.burstT > 0) { base.call(this, e); const q = F.SFX.slash; F.SFX.slash = () => {}; try { base.call(this, { t: 'slash', n: e.n + 1, auto: true }); } finally { F.SFX.slash = q; } return; }
  if (e.t === 'finish' && raging() && S) { const b = F.SFX.boom, q = F.SFX.parry; F.SFX.boom = F.SFX.parry = () => {}; try { base.call(this, e); } finally { F.SFX.boom = b; F.SFX.parry = q; } snd('finish', e.grade); return; }
  return base.call(this, e);
};

/* ---- 大群の一掃（本体は swarm.js） ---- */
let shown = 0, rank = 0, pop = 0, word = null, ready = false;
const RANKS = [[10, '殲滅', '#9ffcff'], [40, '鏖殺', '#ffe66a'], [80, '魔王無双', '#ff8ae0']];
/* 位階が上がると、無双の姿が変わる */
const lineStage = C.lineStageOf, maso = A.masoLook;
if (lineStage) C.lineStageOf = (s) => (s.feverStage ? s.feverStage : lineStage(s));
if (maso) A.masoLook = function (c, s, ...a) {
  if (!s.feverMaso) return maso.call(this, c, s, ...a);
  const w = C.masoWorn, sp = C.masoSpecials, t = C.masoTier; C.masoWorn = () => [{ k: 'w' }]; C.masoSpecials = () => ['s_halo', 's_flame']; C.masoTier = () => 3;
  try { maso.call(this, c, s, ...a); } finally { C.masoWorn = w; C.masoSpecials = sp; C.masoTier = t; }
};
function dress() {
  const s = game().s, r = C.feverRank(s); if (!r) return s;
  const p = Object.create(s); if (!s.line) p.line = 'ma'; p.feverStage = r >= 2 ? 3 : 2; p.feverMaso = r >= 2; return p;
}
function foes(s) {
  const a = D.AREAS[Math.min(s.area, D.AREAS.length - 1)];
  return ((a && a.enemies) || D.AREAS[D.MAIN - 1].enemies).slice(0, 5);
}
function begin(kind) {
  audio(); flash('radial-gradient(circle,#fff,#ff2a8a 40%,transparent 75%)'); snd('fever'); buzz([80, 40, 160]); close(); note.hidden = true;
  shown = 0; rank = 0; pop = 0; word = null; ready = false;
  if (kind === 'swarm') { window.SWARM.reset({ defs: foes(game().s), state: dress, quake, snd: (n, ...a) => { snd(n, ...a); if (n === 'annihilate') buzz([120, 40, 220]); } }); ready = true; }
  else F.say('魔核暴走！！', '#ff7ad0', 1.6, 90);
}
function aura(W, H) {
  x.save(); x.globalCompositeOperation = 'lighter';
  const v = x.createRadialGradient(W / 2, H / 2, W * .3, W / 2, H / 2, W * .74); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(20,190,255,${.26 + .12 * Math.random()})`); x.fillStyle = v; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) {
    const side = Math.floor(R(0, 4)); let px = side < 2 ? R(0, W) : side === 2 ? 0 : W, py = side === 0 ? 0 : side === 1 ? H : R(0, H);
    const pts = [[px, py]]; for (let k = 0; k < 5; k++) { px += (W / 2 - px) * .08 + R(-36, 36); py += (H / 2 - py) * .08 + R(-36, 36); pts.push([px, py]); }
    for (const [w, c, a] of [[10, '#1fb8ff', .3], [3, '#e8fdff', .85]]) { x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); pts.forEach((q, k) => x[k ? 'lineTo' : 'moveTo'](q[0], q[1])); x.stroke(); }
  }
  for (let i = 0; i < 14; i++) { const t = (performance.now() / 700 + i * .137) % 1; x.globalAlpha = 1 - t; x.fillStyle = '#7ff4ff'; x.fillRect(90 + (i * 41) % 210 + Math.sin(t * 9 + i) * 14, 660 - t * 460, 4, 24); }
  x.restore();
}
function draw(dt) {
  const g = game(), f = g.fever, src = $('#cv');
  cv.hidden = !raging(); if (cv.hidden) return;
  cv.style.left = src.offsetLeft + 'px'; cv.style.top = src.offsetTop + 'px'; cv.style.width = src.offsetWidth + 'px'; cv.style.height = src.offsetHeight + 'px';
  if (cv.width !== src.width) { cv.width = src.width; cv.height = src.height; }
  const W = cv.width, H = cv.height; x.clearRect(0, 0, W, H);
  if (f.mode !== 'swarm') { if (f.kind === 'swarm' && ready) window.SWARM.pile(x, dt); if (g.hero.burstT > 0) aura(W, H); return; }
  if (!ready) return;
  const k = Math.min(1, f.t / f.max), ph = window.SWARM.phaseOf(k);
  window.SWARM.draw(x, dt, k);
  /* 数える体数は、実際に進む体数に合わせる（演出の勢いで増える） */
  const total = f.goal > 0 ? Math.round(f.goal * Math.min(1, f.kills / 200)) : f.kills; if (total !== shown) { shown = total; pop = 1; } pop = Math.max(0, pop - dt * 9);
  if (ph === 'intro') return;
  while (rank < RANKS.length && total >= RANKS[rank][0]) { word = { s: RANKS[rank][1], c: RANKS[rank][2], t: 0 }; rank++; snd('rank', rank - 1); buzz([60, 30, 90]); }
  x.save(); x.lineJoin = 'round'; x.textAlign = 'right';
  const size = 78 + pop * 12 + Math.min(34, total / 4);
  x.transform(1, 0, -.18, 1, 20, 0);
  const g1 = x.createLinearGradient(0, 40, 0, 130); g1.addColorStop(0, '#fff'); g1.addColorStop(.55, total >= 80 ? '#ff8ae0' : '#ffd45a'); g1.addColorStop(1, '#ff2f6f');
  x.font = `900 ${size}px serif`; x.lineWidth = 14; x.strokeStyle = '#1a0014'; x.strokeText(total, W - 106, 128); x.fillStyle = g1; x.fillText(total, W - 106, 128);
  x.font = '900 38px serif'; x.lineWidth = 9; x.strokeText('撃破', W - 18, 126); x.fillStyle = '#fff'; x.fillText('撃破', W - 18, 126); x.restore();
  x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(24, 20, W - 48, 10); x.fillStyle = '#ff4fb0'; x.fillRect(24, 20, (W - 48) * (1 - k), 10);
  if (word && word.t < .85 && ph !== 'final') { word.t += dt; const q = Math.min(1, word.t / .12); x.save(); x.translate(W / 2, 215); x.rotate(-.07); x.scale(2.1 - 1.1 * q, 2.1 - 1.1 * q); x.globalAlpha = word.t > .62 ? Math.max(0, (.85 - word.t) / .23) : 1; x.textAlign = 'center'; x.lineJoin = 'round'; x.font = '900 104px serif'; x.lineWidth = 18; x.strokeStyle = '#1a0014'; x.strokeText(word.s, 0, 0); x.fillStyle = word.c; x.fillText(word.s, 0, 0); x.restore(); }
}

/* ---- 結果発表（放っておいても閉じて、戦いが続く） ---- */
const TIER = [['良', '#8fd8ff'], ['秀', '#ffd860'], ['極', '#ff6ad5']];
let timers = [];
const later = (ms, f) => timers.push(setTimeout(f, ms));
function close() { timers.forEach(clearTimeout); timers = []; over.hidden = true; over.innerHTML = ''; }
const text = (c) => (c.v ? c.d + F.fmt(c.v) : c.d);
function extras(r) { return [r.passive && `暴走の型「${r.passive.n}」を習得：${r.passive.d}`, r.rank && `暴走の位階が「${r.rank}」に！ 攻撃と最大HP+3%`].filter(Boolean); }
function result(r) {
  close();
  const mini = document.body.classList.contains('mini');
  if (r.kind !== 'swarm' || mini) {
    note.innerHTML = `<b>暴走の締め！</b> 経験値+${F.fmt(r.exp)}　魔晶+${F.fmt(r.gold)}<small>${r.cards.map((c) => `${c.n} ${text(c)}`).join('／')}</small>${extras(r).map((t) => `<em>${t}</em>`).join('')}`;
    note.hidden = false; clearTimeout(note.t); note.t = setTimeout(() => (note.hidden = true), extras(r).length ? 6000 : 3800);
    if (r.passive || r.rank) F.SFX.learn();
    if (r.kind === 'swarm') game().closeFever();
    return;
  }
  note.hidden = true; over.hidden = false; const box = el('div', 'fbox'); over.append(box);
  box.append(el('h2', '', r.grade === 2 ? '完璧な暴走！' : '暴走終了'));
  const count = el('div', 'count', '<b>0</b>撃破'); box.append(count, el('p', 'sub', `経験値 +${F.fmt(r.exp)}　魔晶 +${F.fmt(r.gold)}（倒した分を含む）`));
  if (r.cleared) box.append(el('p', 'sub gain', r.left > 0 ? `エリアの進み +${r.cleared}　番人まで あと${r.left}体` : `エリアの進み +${r.cleared}　番人が現れた！`));
  const t0 = performance.now(); (function up() { const k = Math.min(1, (performance.now() - t0) / 700); count.firstChild.textContent = Math.round(r.kills * k); if (k < 1 && !over.hidden) requestAnimationFrame(up); })();
  const row = el('div', 'cards'); box.append(row); let at = 600;
  r.cards.forEach((c) => {
    const card = el('div', 'card spin', '<span>？</span>'); row.append(card);
    later(at, () => { let i = 0; const flick = () => { if (i++ < 5) { card.style.setProperty('--c', TIER[i % 3][1]); F.SFX.tap(); later(60 + i * 8, flick); } else { card.classList.remove('spin'); card.classList.add('t' + c.tier); card.style.setProperty('--c', TIER[c.tier][1]); card.innerHTML = `<em>${TIER[c.tier][0]}</em><b>${c.n}</b><small>${text(c)}</small>`; if (c.tier === 2) { flash('rgba(255,106,213,.6)'); F.SFX.boom(); buzz([60, 40, 120]); } else F.SFX.learn(); } }; flick(); });
    at += 520;
  });
  const ok = el('button', 'primary', '狩りに戻る<i></i>');
  extras(r).forEach((t) => later(at, () => { box.insertBefore(el('div', 'passive', `<b>${t}</b>`), ok); F.SFX.learn(); flash('rgba(255,80,200,.45)'); }));
  box.append(ok);
  ok.onclick = () => { F.unlock(); close(); game().closeFever(); K().drain(); };
}

/* ---- 次の型までの目印 ---- */
let held = 0, odd = false, last = performance.now();
function paint(dt) {
  const g = game(); if (!g) return;
  const f = g.fever, s = g.s, on = C.has(s, 'burst');
  if (!f || f.mode !== 'result') { if (!over.hidden) close(); }
  const rel = !!f && f.mode !== 'swarm' && g.hero.burstT > 0; $('#stage').classList.toggle('released', rel); relBar.hidden = !rel;
  $('#stage').classList.toggle('raging', raging());
  /* 横の暴走ゲージは出さず、右下の丸いゲージに一本化。次の型の情報は目標欄へ */
  goal.hidden = true;
  if (false) {
    const p = C.feverNextPassive(s), r = C.feverNextRank(s);
    const title = f ? '暴走中！' : s.burst >= 100 ? '魔核暴走できる！' : `暴走ゲージ ${Math.floor(s.burst)}%`;
    const sub = p ? `次の型「${p.n}」まで暴走あと${p.at - s.bursts}回` : r ? `次の位階「${r.n}」まで暴走あと${r.at - s.bursts}回` : '暴走の極み';
    const b = goal.querySelector('b'), m = goal.querySelector('small');
    if (b.textContent !== title) b.textContent = title; if (m.textContent !== sub) m.textContent = sub;
    goal.querySelector('i').style.width = (f ? 100 : s.burst) + '%'; goal.classList.toggle('hot', !f && s.burst >= 100);
  }
  /* 軽量モードは、暴走の絵の更新を一回おきにする */
  held += dt; if (!s.settings.light || (odd = !odd)) { draw(held); held = 0; }
}
(function loop(now) { requestAnimationFrame(loop); const t = now || performance.now(), dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; paint(dt); })();
window.UIX.burstNext = () => { const s = game() && game().s; if (!s || !C.has(s, 'burst')) return ''; const p = C.feverNextPassive(s), r = C.feverNextRank(s); return p ? `次の型「${p.n}」まで暴走あと${p.at - s.bursts}回` : r ? `次の位階「${r.n}」まで暴走あと${r.at - s.bursts}回` : '暴走の極み'; };
window.FEVERUI = { state: () => ({ raging: raging(), shown: !over.hidden }) };
})();
