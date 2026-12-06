/* 暴走への参加：指の動きごとの操作と、型ごとの戦い方。操作しなければ自動で進み、報酬は同じ
   ゲーム側の進み方は stage20.js */
(function () {
const C = window.CORE, F = window.FXS, P = C.Game.prototype, K = () => window.UIK;
const $ = (s) => document.querySelector(s), el = (t, id, html) => { const e = document.createElement(t); if (id) e.id = id; if (html !== undefined) e.innerHTML = html; return e; };
const R = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, W = 720, H = 760;
/* on＝いまの暴走に参加している（毎コマ決める） */
let on = false, win = null, fx = [], words = [], cur = null;
const cv = el('canvas', 'pcv'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
const pad = el('div', 'pad'); pad.hidden = true;
const tip = el('div', 'ptip', '<b></b><small></small><i></i>'); tip.hidden = true;
const pick = el('div', 'ppick'); pick.hidden = true;
$('#stage').append(cv, pad, tip, pick);
const STYLE = [['claw', '爪', '引き裂く', '#ff4f6a'], ['wing', '翼', '薙ぎ払う', '#7ff4ff'], ['flame', '魔炎', '焼き尽くす', '#d07bff']];
STYLE.forEach(([id, n, d, c]) => { const b = el('button', '', `<b>${n}</b><small>${d}</small>`); b.style.setProperty('--c', c); b.dataset.k = id; b.onclick = () => choose(id, true); pick.append(b); });
const said = [];
const say = (s, c, size = 96, y = 230) => { said.push(s); if (said.length > 60) said.shift(); words.push({ s, c, size, y, t: 0 }); };

const PHASE = C.PLAY.phase, NEXT = { lord: 'spin', spin: 'hold', hold: 'bow', bow: 'out' };
const slow = () => !!win && win.kind === 'hold' && win.holding !== null;
{ const d = window.SWARM.draw; window.SWARM.draw = (c, dt, k) => d(c, slow() ? dt * .35 : dt, k); }

function open(kind, sec, title, sub) {
  win = { born: performance.now(), kind, left: sec, max: sec, pts: [], down: false, holding: null };
  tip.hidden = false; tip.className = kind; tip.children[0].textContent = title; tip.children[1].textContent = sub;
  pad.hidden = kind === 'pick'; pick.hidden = kind !== 'pick';
}
function close() { if (win && win.kind === 'spin') endSpin(); if (win && win.kind === 'lord' && window.SWARM.lordOff) window.SWARM.lordOff(); win = null; tip.hidden = true; pad.hidden = true; pick.hidden = true; }

const at = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
const buzz = (v) => { if (K().game.s.settings.vibe !== false && navigator.vibrate && navigator.userActivation?.hasBeenActive) try { navigator.vibrate(v); } catch (e) {} };
function strikeLord() {
  const f = K().game.fever; if (!f) return; win = null; tip.hidden = true; pad.hidden = true; say('撃ち抜け！', '#ffd45a', 96, 620);
  window.SWARM.pierce((n) => { if (K().game.fever === f) f.kills += n; say('主討ち・大誘爆！', '#ffd45a', 78, 600); }); buzz([50, 40, 50, 40, 160]);
}
const radius = (t) => 340 - 270 * (t / .9), TARGET = 140;
function release() {
  const r = radius(win.holding), d = Math.abs(r - TARGET), grade = d <= 32 ? 2 : d <= 75 ? 1 : 0, f = K().game.fever; close(); if (!f) return;
  window.SWARM.boom(grade, (n) => { f.kills += n; });
  say(['爆発', '大爆発！', '天地崩壊！！'][grade], ['#bfe8ff', '#ffd45a', '#ff8ae0'][grade], [84, 104, 112][grade], 600);
  buzz(grade === 2 ? [90, 40, 180] : 60);
}
const DRAG = ['spin', 'bow', 'seal', 'star', 'slam'];
/* ---------- 章の主：魔星陣（光る点を順に結ぶ）と、天墜（持ち上げて叩き落とす） ---------- */
const CHAP = ['star', 'slam'], ORDER = [0, 2, 4, 1, 3, 0];
const SY = 450, STAR = (i) => ({ x: 360 + Math.cos(-Math.PI / 2 + i * TAU / 5) * 225, y: SY + Math.sin(-Math.PI / 2 + i * TAU / 5) * 225 });
function openStar() { open('star', 4.2, '光る点を順になぞって結べ', ''); Object.assign(win, { idx: 0, down: false, now: null }); }
function openSlam() { open('slam', 3, '上へ持ち上げて → 下へ叩き落とせ', ''); Object.assign(win, { down: false, top: false, now: null, y0: 0, vel: [] }); }
function starTouch(p) {
  win.now = p; let hit = false;
  while (win.idx < ORDER.length) { const t = STAR(ORDER[win.idx]); if (Math.hypot(p.x - t.x, p.y - t.y) > 100) break; win.idx++; hit = true; F.SFX.slash(Math.min(4, win.idx)); buzz(25); shake(5 + win.idx * 2); }
  if (hit && win.idx >= ORDER.length) chapEnd();
}
function slamMove(p) {
  const now = performance.now(); win.now = p; win.vel.push({ ...p, t: now }); while (win.vel.length > 1 && now - win.vel[0].t > 120) win.vel.shift();
  if (!win.top && win.y0 - p.y > 170) { win.top = true; win.high = p.y; say('今だ、叩き落とせ！', '#ffd45a', 64, 640); F.SFX.slash(3); buzz(40); }
  if (win.top) { win.high = Math.min(win.high, p.y); if (p.y - win.high > 220) { const a = win.vel[0], v = (p.y - a.y) / Math.max(16, now - a.t); win.power = v > 2.4 ? 2 : 1; chapEnd(); } }
}
function chapEnd() {
  const f = K().game.fever, w = win, kind = w.kind; close(); if (!f) return;
  if (kind === 'star') {
    const q = w.idx >= ORDER.length ? 2 : w.idx >= 4 ? 1 : 0; f.striking = q ? .25 : .05;
    if (!q) return;
    add('boss-star', q === 2 ? 1.5 : .9, { p: q }); say(q === 2 ? '魔星陣・完成！' : '魔星陣', '#ffd45a', q === 2 ? 92 : 70, 620); F.SFX.burst(); if (q === 2) F.SFX.parry(); shake(14 + q * 10); buzz([60, 30, 60, 30, 160]);
  } else {
    f.delay = Math.min(f.delay, .15);
    if (!w.power) { f.act = .1; return; }
    f.act = .4; add('boss-fall', 1.4, { p: w.power }); say(w.power === 2 ? '天墜・星砕き！！' : '天墜！', w.power === 2 ? '#ff8ae0' : '#ffd45a', w.power === 2 ? 96 : 88, 200); F.SFX.burst(); F.SFX.parry(); shake(26 + w.power * 12); buzz([100, 40, 220]);
  }
}
function drawStar(prog, glow, al) {
  x.save(); x.globalAlpha = al; x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#ffd45a'; x.lineWidth = 4; x.beginPath(); x.arc(360, SY, 250, 0, TAU); x.stroke();
  for (const [w, c] of [[30, 'rgba(180,80,255,.45)'], [13, '#ffd45a'], [4, '#fff']]) { x.strokeStyle = c; x.lineWidth = w + glow; x.beginPath(); for (let i = 0; i < prog; i++) { const p = STAR(ORDER[i]); x[i ? 'lineTo' : 'moveTo'](p.x, p.y); } x.stroke(); }
  x.restore();
}
function drawChapWindow() {
  const now = performance.now() / 1000; x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(8,0,16,.5)'; x.fillRect(0, 0, W, H);
  if (win.kind === 'star') {
    drawStar(win.idx, 0, 1);
    if (win.down && win.now && win.idx > 0) { const p = STAR(ORDER[win.idx - 1]); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(win.now.x, win.now.y); x.stroke(); }
    if (win.idx < ORDER.length) { const t = STAR(ORDER[win.idx]); x.setLineDash([14, 16]); x.lineDashOffset = -now * 90; x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 5; if (win.idx) { const p = STAR(ORDER[win.idx - 1]); x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(t.x, t.y); x.stroke(); } x.setLineDash([]); }
    for (let i = 0; i < 5; i++) { const p = STAR(i), next = win.idx < ORDER.length && ORDER[win.idx] === i, done = ORDER.slice(0, win.idx).includes(i), r = next ? 52 + Math.sin(now * 12) * 9 : 34; x.beginPath(); x.arc(p.x, p.y, r, 0, TAU); x.fillStyle = next ? '#fff' : done ? '#ffd45a' : '#3a1850'; x.fill(); x.lineWidth = 7; x.strokeStyle = next ? '#ff4fb0' : '#ffd45a'; x.stroke(); if (next) { x.fillStyle = '#2a0030'; x.font = '900 40px serif'; x.fillText(win.idx ? '次' : '始', p.x, p.y + 2); } }
  } else {
    const p = win.down && win.now ? win.now : { x: 360, y: 430 + Math.sin(now * 5) * 8 };
    x.globalCompositeOperation = 'lighter'; x.strokeStyle = win.top ? '#ff8ae0' : '#7ff4ff'; x.lineWidth = 16;
    const dir = win.top ? 1 : -1; for (let i = 0; i < 3; i++) { const y = (win.top ? 330 : 260) + dir * ((now * 2.4 + i / 3) % 1) * (win.top ? 240 : -150); x.globalAlpha = 1 - ((now * 2.4 + i / 3) % 1) * .7; x.beginPath(); x.moveTo(280, y - dir * 40); x.lineTo(360, y + dir * 20); x.lineTo(440, y - dir * 40); x.stroke(); }
    x.globalAlpha = 1; for (const [r, c] of [[100, 'rgba(160,60,255,.35)'], [62, 'rgba(255,212,90,.8)'], [30, '#fff']]) { x.fillStyle = c; x.beginPath(); x.arc(p.x, p.y, r + Math.sin(now * 17) * 4, 0, TAU); x.fill(); }
    x.globalCompositeOperation = 'source-over'; x.font = '900 60px serif'; x.lineWidth = 12; x.strokeStyle = '#1a0014'; x.strokeText(win.top ? '下へ！' : '上へ！', 360, 690); x.fillStyle = '#fff'; x.fillText(win.top ? '下へ！' : '上へ！', 360, 690);
  }
  x.restore();
}
function drawChap(e) {
  const k = e.t / e.d; x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (e.id === 'boss-title') {
    const al = Math.min(1, k * 6) * Math.min(1, (1 - k) * 4), h = 150 * Math.min(1, k * 7);
    x.globalAlpha = al * .92; x.fillStyle = '#0a0012'; x.fillRect(0, 110 - h / 2, W, h); x.fillStyle = '#ffd45a'; x.fillRect(0, 110 - h / 2, W, 5); x.fillRect(0, 105 + h / 2, W, 5);
    x.globalAlpha = al; x.font = '900 44px serif'; x.fillStyle = '#ffb0e0'; x.fillText(`第${e.ch}章の主`, 360 - (1 - Math.min(1, k * 4)) * 500, 78); x.font = '900 62px serif'; x.fillStyle = '#fff'; x.fillText(e.name, 360 + (1 - Math.min(1, k * 4)) * 500, 140, 690);
  } else if (e.id === 'boss-star') {
    drawStar(ORDER.length, 14 * (1 - k), Math.min(1, (1 - k) * 1.6));
    x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const p = STAR(i), q = Math.min(1, k * 2.6), px = p.x + (GX - p.x) * q, py = p.y + (GY - p.y) * q; x.strokeStyle = i % 2 ? '#ffd45a' : '#d07bff'; x.lineWidth = 22 * (1 - k); x.globalAlpha = 1 - k; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(px, py); x.stroke(); }
    if (k > .35) { const q = (k - .35) / .65; for (const [r, c] of [[420, '#a040ff'], [260, '#ffd45a'], [120, '#fff']]) { x.globalAlpha = (1 - q) * .8; x.fillStyle = c; x.beginPath(); x.arc(GX, GY, r * eo(q) * (e.p === 2 ? 1 : .6), 0, TAU); x.fill(); } }
  } else {
    const fall = Math.min(1, k / .22), q = Math.max(0, (k - .22) / .78); x.globalCompositeOperation = 'lighter';
    if (fall < 1) { const y = -200 + fall * fall * (GY + 230); for (const [w, c] of [[230, 'rgba(150,50,255,.45)'], [110, '#ffd45a'], [40, '#fff']]) { x.fillStyle = c; x.beginPath(); x.moveTo(GX - w / 2, y); x.lineTo(GX + w / 2, y); x.lineTo(GX, y - 520); x.fill(); x.beginPath(); x.arc(GX, y, w / 2, 0, TAU); x.fill(); } }
    else {
      const o = K().game.s.settings; x.globalAlpha = Math.max(0, 1 - q * 3.5) * (o.shake === false ? .2 : o.shakeSoft || o.light ? .4 : .75); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      x.globalAlpha = 1 - q; for (let i = 0; i < 3; i++) { const r = eo(Math.min(1, q * (1.6 - i * .35))) * 620; x.strokeStyle = ['#fff', '#ffd45a', '#d07bff'][i]; x.lineWidth = 40 * (1 - q); x.beginPath(); x.ellipse(GX, GY + 130, r, r * .32, 0, 0, TAU); x.stroke(); }
      for (let i = 0; i < 13; i++) { const a = -Math.PI + i * Math.PI / 12, L = (260 + (i % 3) * 150) * eo(Math.min(1, q * 2)); x.strokeStyle = i % 2 ? '#ffd45a' : '#ff6ad5'; x.lineWidth = 26 * (1 - q); x.beginPath(); x.moveTo(GX, GY + 130); x.lineTo(GX + Math.cos(a) * L, GY + 130 + Math.sin(a) * L); x.stroke(); }
    }
  }
  x.restore();
}
pad.onpointerdown = (e) => {
  if (!win) return; e.preventDefault(); const p = at(e), k = win.kind;
  { const f = K().game.fever; if (f) { f.touched = true; f.idle = false; } }
  if (CHAP.includes(k)) { if (performance.now() - win.born < 150) return; try { pad.setPointerCapture(e.pointerId); } catch (_) {} win.down = true; win.id = e.pointerId; if (k === 'star') starTouch(p); else { win.y0 = p.y; win.top = false; win.vel = []; slamMove(p); } return; }
  if (k === 'lord') { const l = window.SWARM.state && window.SWARM.state.lord; if (l && Math.hypot(p.x - l.x, p.y - l.y) < 165) strikeLord(); else { win.miss = { ...p, t: performance.now() }; F.SFX.tap(); } return; }
  try { pad.setPointerCapture(e.pointerId); } catch (_) {}
  if (k === 'spin') { win.down = true; win.id = e.pointerId; win.prev = null; win.head = null; win.trail = []; return; }
  /* 直前の操作の勢いで、次の受付を誤って使わないようにする */
  if (k === 'parry' && performance.now() - win.born < 200) return;
  if (k === 'bow') { if (!win.start) { win.start = p; win.now = p; win.id = e.pointerId; F.SFX.tap(); } return; }
  if (k === 'eyes') { if (performance.now() - win.born < 120) return; win.taps++; win.hit = performance.now(); if (win.taps >= 2) { win.o = 1; gapEnd(true); } else { win.o = .42; win.left = Math.max(win.left, .9); say('もう一度！', '#fff', 72, 600); F.SFX.slash(1); shake(12); buzz(40); } return; }
  if (k === 'seal') { if (!win.grab && Math.hypot(p.x - win.em.x, p.y - win.em.y) < 200) { win.grab = true; win.id = e.pointerId; win.vel = [{ ...p, t: performance.now() }]; F.SFX.tap(); buzz(30); } else win.miss = { ...p, t: performance.now() }; return; }
  if (k === 'parry') { gapTap(p); return; }
  if (k === 'hold') { win.down = true; win.holding = 0; F.SFX.tap(); }
};
pad.onpointermove = (e) => {
  if (!win || !DRAG.includes(win.kind)) return; e.preventDefault(); const p = at(e), k = win.kind;
  if (CHAP.includes(k)) { if (win.down && e.pointerId === win.id) (k === 'star' ? starTouch : slamMove)(p); return; }
  if (k === 'spin') { if (e.pointerId === win.id) spinMove(p); }
  else if (k === 'bow') { if (win.start && e.pointerId === win.id) win.now = p; }
  else if (win.grab && e.pointerId === win.id) { win.em.x = p.x; win.em.y = p.y; const now = performance.now(); win.vel.push({ ...p, t: now }); while (win.vel.length > 1 && now - win.vel[0].t > 130) win.vel.shift(); }
};
pad.onpointerup = pad.onpointercancel = (e) => {
  if (!win) return; const k = win.kind;
  if (k === 'hold') { if (win.down) { win.down = false; /* 一瞬の接触は、押していないことにする */ if (win.holding < .18) win.holding = null; else release(); } }
  else if (k === 'spin') { if (e.pointerId === win.id) win.down = false; }
  else if (CHAP.includes(k)) { if (e.pointerId === win.id) { win.down = false; if (k === 'slam') { win.top = false; win.vel = []; } } }
  else if (k === 'bow') { if (win.start && e.pointerId === win.id) { if (e.type === 'pointercancel') win.start = null; else bowRelease(); } }
  else if (k === 'seal') { if (win.grab && e.pointerId === win.id) { if (e.type === 'pointercancel') win.grab = false; else sealRelease(); } }
};
pad.addEventListener('gesturestart', (e) => e.preventDefault());

function choose(id, mine) {
  const f = K().game.fever; if (!f || !win || win.kind !== 'pick' || mine && performance.now() - win.born < 200) return; close();
  f.style = id; f.striking = .1; f.beat = 1; f.delay = Math.max(f.delay, 1.6); if (mine) f.idle = false; const s = STYLE.find((q) => q[0] === id);
  say(`${s[1]}の解放`, s[3], 88, 640); strike(id, 1); if (mine) buzz([60, 30, 120]);
}
function strike(id, power) {
  fx.push({ id, t: 0, d: 1.35, p: power, hit: 0, parts: Array.from({ length: id === 'claw' ? 40 : 80 }, () => ({ a: R(0, TAU), r: R(0, 1), v: R(.4, 1.4), s: R(.5, 1.4), o: R(0, .5) })) });
  F.SFX.burst();
}
const GX = 455, GY = 360;
function shake(px) { const o = K().game.s.settings; if (o.shake === false) return; const s = $('#stage'); s.style.setProperty('--q', px * (o.shakeSoft ? .4 : 1) + 'px'); s.classList.remove('pq'); void s.offsetWidth; s.classList.add('pq'); }
function drawStrike(e) {
  const { t, p } = e, ease = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
  x.save(); x.globalCompositeOperation = 'lighter'; x.translate(GX, GY); x.scale(p, p); x.translate(-GX, -GY);
  const beat = (i, when) => { if (t > when && e.hit < i) { e.hit = i; shake(8 + i * 5 * p); i === 3 ? F.SFX.boom() : F.SFX.slash(i + 2); } };
  if (e.id === 'claw') {
    beat(1, .08); beat(2, .42); beat(3, .8);
    for (const [when, ang, w] of [[.06, 2.2, 1], [.4, .95, 1], [.78, 1.57, 1.7]]) {
      const k = (t - when) / .5; if (k <= 0 || k >= 1) continue;
      for (let i = -1; i <= 1; i++) {
        x.save(); x.translate(GX, GY); x.rotate(ang); const q = ease(k * 3.4), L = 420 * w, fade = 1 - k * k, y = i * 82 * w;
        for (const [wd, c, a] of [[64, '#b0002a', .45], [30, '#ff4f6a', .9], [9, '#ffffff', 1]]) { x.globalAlpha = a * fade; x.fillStyle = c; x.beginPath(); x.moveTo(-L, y - 40); x.quadraticCurveTo(0, y - wd * w * (1 - k) - 22, -L + 2 * L * q, y + 40); x.quadraticCurveTo(0, y + wd * w * (1 - k) + 14, -L, y - 40); x.fill(); }
        x.restore();
      }
    }
    for (const q of e.parts) { const k = (t - .8 - q.o * .2) / .5; if (k <= 0 || k >= 1) continue; x.globalAlpha = 1 - k; x.fillStyle = '#ff4f6a'; x.save(); x.translate(GX + Math.cos(q.a) * k * 420 * q.v, GY + Math.sin(q.a) * k * 420 * q.v + k * k * 160); x.rotate(q.a); x.fillRect(-16 * q.s, -4, 32 * q.s, 8); x.restore(); }
  } else if (e.id === 'wing') {
    beat(1, .1); beat(2, .5); beat(3, .82);
    const open = ease(t / .35), flap = Math.sin(Math.min(1, Math.max(0, (t - .35) / .4)) * Math.PI / 2);
    for (const side of [-1, 1]) for (let i = 0; i < 11; i++) {
      const a = -1.57 + side * (.25 + i * .17) * open + side * flap * 1.15, L = (330 - Math.abs(i - 4) * 22) * open;
      x.save(); x.translate(150, 470); x.rotate(a); x.globalAlpha = Math.max(0, 1 - (t - .9) / .4) * .8; x.fillStyle = i % 2 ? '#7ff4ff' : '#e8fdff'; x.beginPath(); x.moveTo(20, 0); x.quadraticCurveTo(L * .6, -26, L, 0); x.quadraticCurveTo(L * .6, 20, 20, 0); x.fill(); x.restore();
    }
    for (const q of e.parts) { const k = (t - .42 - q.o * .6) / .38; if (k <= 0 || k >= 1) continue; const y = GY + (q.r - .5) * 360, px = 120 + k * 700, py = 470 + (y - 470) * Math.min(1, k * 1.7); x.save(); x.translate(px, py); x.rotate(Math.atan2(y - 470, 600) * (1 - k)); x.globalAlpha = .9; x.fillStyle = '#bff8ff'; x.beginPath(); x.moveTo(60 * q.s, 0); x.lineTo(-30 * q.s, -9); x.lineTo(-90 * q.s, 0); x.lineTo(-30 * q.s, 9); x.fill(); x.restore(); }
    const k = (t - .82) / .5; if (k > 0 && k < 1) { x.globalAlpha = 1 - k; x.strokeStyle = '#fff'; x.lineWidth = 60 * (1 - k); x.beginPath(); x.arc(GX - 330, GY + 60, 180 + ease(k) * 520, -.9, .65); x.stroke(); }
  } else {
    beat(1, .1); beat(2, .5); beat(3, .78);
    const k = Math.max(0, Math.min(1, (t - .45) / .85)), sig = ease(t / .4);
    x.save(); x.translate(GX, 560); x.scale(1, .3); x.globalAlpha = Math.max(0, 1 - (t - 1) / .35); for (const [r, c] of [[230, '#d07bff'], [160, '#ff4fb0']]) { x.strokeStyle = c; x.lineWidth = 12; x.beginPath(); x.arc(0, 0, r * sig, t * 5, t * 5 + 5.6); x.stroke(); x.beginPath(); for (let i = 0; i <= 5; i++) { const a = -t * 3 + i * TAU / 5 * 2; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * sig, Math.sin(a) * r * sig); } x.stroke(); } x.restore();
    if (k > 0) { const wd = (70 + 110 * ease(k * 3)) * (1 - k * k); const g = x.createLinearGradient(GX - wd, 0, GX + wd, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.3, '#7a1cff'); g.addColorStop(.5, '#fff0ff'); g.addColorStop(.7, '#ff2f9f'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 1 - k * k; x.fillStyle = g; x.fillRect(GX - wd, 0, wd * 2, 600); }
    for (const q of e.parts) { const u = (t - .35 - q.o) / .7; if (u <= 0 || u >= 1) continue; const px = GX + Math.cos(q.a) * (40 + q.r * 150) + Math.sin(u * 8 + q.a) * 24, py = 580 - u * 520 * q.v, s = 26 * q.s * (1 - u); x.globalAlpha = 1 - u; x.fillStyle = q.r > .5 ? '#ff4fb0' : '#d07bff'; x.beginPath(); x.moveTo(px, py - s * 2.4); x.quadraticCurveTo(px + s * 1.3, py, px, py + s); x.quadraticCurveTo(px - s * 1.3, py, px, py - s * 2.4); x.fill(); }
  }
  if (t > .78 && t < 1.05) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = (1.05 - t) / .27 * (K().game.s.settings.shake === false ? .15 : K().game.s.settings.shakeSoft ? .25 : .45); x.fillStyle = STYLE.find((q) => q[0] === e.id)[3]; x.fillRect(0, 0, W, H); }
  x.restore();
}
function drawWindow() {
  const now = performance.now() / 1000;
  if (GAPS.includes(win.kind)) return drawGapWindow();
  if (CHAP.includes(win.kind)) return drawChapWindow();
  if (win.kind === 'spin') {
    const n = turns(); x.save(); x.textAlign = 'center'; x.lineJoin = x.lineCap = 'round';
    if (win.trail.length > 1 && win.down) { x.globalCompositeOperation = 'lighter'; for (const [w, c, al] of [[34, '#7a3cff', .4], [14, '#7ff4ff', .85], [5, '#fff', 1]]) { x.globalAlpha = al; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); win.trail.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q.x, q.y)); x.stroke(); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
    if (n < .45) { const a = now * 5.5, cx = 360, cy = 420; x.strokeStyle = '#7ff4ff'; x.lineWidth = 12; for (let i = 0; i < 14; i++) { x.globalAlpha = i / 14; x.beginPath(); x.arc(cx, cy, 120, a - 3.6 + i * .26, a - 3.6 + (i + 1) * .26); x.stroke(); } x.globalAlpha = 1; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + Math.cos(a) * 120, cy + Math.sin(a) * 120, 30, 0, TAU); x.fill(); x.font = '900 52px serif'; x.lineWidth = 10; x.strokeStyle = '#00131c'; x.strokeText('指で回せ！', cx, cy + 210); x.fillText('指で回せ！', cx, cy + 210); }
    else { x.font = '900 60px serif'; x.lineWidth = 12; x.strokeStyle = '#00131c'; const s = `${n.toFixed(1)} 回転`; x.strokeText(s, 180, 130); if (n >= .8) { x.font = '900 30px serif'; x.strokeText('指を止めると収束', 200, 215); x.fillStyle = '#fff'; x.fillText('指を止めると収束', 200, 215); x.font = '900 60px serif'; } x.fillStyle = n >= 4 ? '#ffd45a' : '#bff8ff'; x.fillText(s, 180, 130); x.fillStyle = '#000a'; x.fillRect(50, 150, 260, 18); x.fillStyle = n >= 4 ? '#ffd45a' : '#7ff4ff'; x.fillRect(50, 150, 260 * Math.min(1, n / 4), 18); }
    x.restore(); return;
  }
  if (win.kind === 'bow') {
    const v = win.start ? bowAim() : { a: UP, len: 0, p: 0 }, pull = win.start ? Math.min(300, v.len) * .6 : 0, c = v.p > .85 ? '#ff8ae0' : v.p > .45 ? '#ffd45a' : '#7ff4ff';
    x.save(); x.fillStyle = 'rgba(6,0,14,.2)'; x.fillRect(0, 0, W, H); x.translate(BOW.x, BOW.y); x.rotate(v.a); x.lineCap = 'round';
    const bend = pull * .35, sh = win.start ? Math.sin(now * 60) * v.p * 3 : 0;
    x.shadowColor = c; x.shadowBlur = 26; x.strokeStyle = c; x.lineWidth = 18; x.beginPath(); x.moveTo(-50 - bend, -190 + bend * .4); x.quadraticCurveTo(150, 0, -50 - bend, 190 - bend * .4); x.stroke(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(-50 - bend, -190 + bend * .4); x.lineTo(-50 - pull, sh); x.lineTo(-50 - bend, 190 - bend * .4); x.stroke();
    x.strokeStyle = '#fff'; x.lineWidth = 9 + v.p * 10; x.beginPath(); x.moveTo(-50 - pull, sh); x.lineTo(170 - pull * .3, 0); x.stroke(); x.fillStyle = c; x.beginPath(); x.moveTo(230 - pull * .3, 0); x.lineTo(160 - pull * .3, -34); x.lineTo(160 - pull * .3, 34); x.fill();
    if (win.start) { x.setLineDash([20, 20]); x.globalAlpha = .6; x.lineWidth = 6; x.beginPath(); x.moveTo(250, 0); x.lineTo(520, 0); x.stroke(); x.setLineDash([]); x.globalAlpha = .3 + v.p * .6; x.beginPath(); x.arc(-50 - pull, 0, 20 + v.p * 60 + sh * 3, 0, TAU); x.fillStyle = c; x.fill(); }
    x.restore();
    x.save(); x.textAlign = 'center'; x.lineWidth = 12; x.strokeStyle = '#1a0014';
    if (!win.start) { const k = (now * .9) % 1, px = 360, py = 420 + eo(k) * 230; x.globalAlpha = 1 - k * k; x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 30, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 7; x.setLineDash([14, 14]); x.beginPath(); x.moveTo(360, 420); x.lineTo(px, py); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; x.strokeStyle = '#1a0014'; x.lineWidth = 12; }
    const s = !win.start ? '下へ引いて放せ！' : v.p > .85 ? '最大！ 離せ！' : `引き絞り ${Math.round(v.p * 100)}%`; x.font = '900 54px serif'; x.strokeText(s, 360, 225); x.fillStyle = v.p > .85 ? '#ff8ae0' : '#fff'; x.fillText(s, 360, 225); x.restore(); return;
  }
  if (win.kind === 'lord') {
    const l = window.SWARM.state && window.SWARM.state.lord; if (!l) return; const k = (now * 1.6) % 1;
    x.save(); x.translate(l.x, l.y); x.strokeStyle = '#fff'; x.lineWidth = 7; x.globalAlpha = 1 - k; x.beginPath(); x.arc(0, 0, 220 - k * 100, 0, TAU); x.stroke(); x.globalAlpha = 1; x.rotate(now * 2); for (let i = 0; i < 4; i++) { x.rotate(TAU / 4); x.beginPath(); x.arc(0, 0, 150, -.35, .35); x.stroke(); } x.restore();
    x.save(); x.fillStyle = '#fff'; x.strokeStyle = '#3a1c00'; x.lineWidth = 10; x.font = '900 52px serif'; x.textAlign = 'center'; x.strokeText('主を押せ！', l.x, l.y + 190); x.fillText('主を押せ！', l.x, l.y + 190);
    if (win.miss) { const u = (performance.now() - win.miss.t) / 350; if (u < 1) { x.globalAlpha = 1 - u; x.strokeStyle = '#aaa'; x.lineWidth = 5; x.beginPath(); x.arc(win.miss.x, win.miss.y, 20 + u * 60, 0, TAU); x.stroke(); } }
    x.restore();
  } else if (win.kind === 'hold') {
    const cx = 360, cy = 400, h = win.holding;
    x.save(); x.strokeStyle = '#ffd45a'; x.lineWidth = 26; x.globalAlpha = .55; x.beginPath(); x.arc(cx, cy, TARGET, 0, TAU); x.stroke(); x.globalAlpha = 1; x.lineWidth = 4; x.stroke();
    if (h === null) { x.fillStyle = 'rgba(255,255,255,.85)'; x.font = '900 56px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('長押し', cx, cy); }
    else { const r = radius(h), near = Math.abs(r - TARGET) <= 32; x.strokeStyle = near ? '#ffffff' : '#7ff4ff'; x.lineWidth = near ? 18 : 10; x.beginPath(); x.arc(cx, cy, Math.max(20, r), 0, TAU); x.stroke(); x.fillStyle = near ? '#fff' : '#7ff4ff'; x.globalAlpha = .25 + h * .4; x.beginPath(); x.arc(cx, cy, 30 + h * 55, 0, TAU); x.fill(); if (near) { x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = '900 70px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('今！', cx, cy); } }
    x.restore();
  }
}
/* 型ごとの戦い方：姿、通常の一撃、弱点コア、追撃、締め */
const AIM = { x: 450, y: 360 }, HERO = { x: 175, y: 480 };
const eo = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
const TYPE = {
  claw: { c: '#ff4f6a', move: 'flurry', rush: 'なぞって引き裂け！', fin: ['裂爪', '裂爪・十字裂き', '裂爪・次元裂き！！'] },
  wing: { c: '#7ff4ff', move: 'leap', rush: 'なぞって羽刃を放て！', fin: ['羽撃ち', '天翔・急降下', '天翔・堕星！！'] },
  flame: { c: '#d07bff', move: 'cast', rush: 'なぞって爆ぜさせろ！', fin: ['火柱', '魔炎・隕火', '魔炎・焦天！！'] },
};
const styled = () => { const f = K() && K().game.fever; return on && f && f.style ? f.style : null; };
/* 描画の状態を初期に戻す（幅を入れ直すと、積み残した保存も消える） */
function wipe() { cv.width = W; }
const add = (kind, d, o = {}) => { if (fx.length > (K().game.s.settings.light ? 14 : 60)) fx.shift(); fx.push({ id: kind, t: 0, d, hit: 0, p: 1, seed: R(0, 99), ...o }); };
function claws(px, py, a, L, w, k, n = 3) {
  if (k >= 1) return;
  const q = eo(k * 3), fade = 1 - k * k;
  x.save(); x.translate(px, py); x.rotate(a);
  for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * w * 1.9, off = Math.abs(i - (n - 1) / 2) * 18; for (const [m, c, al] of [[1.9, '#9a0028', .45], [1, '#ff4f6a', .95], [.3, '#ffffff', 1]]) { x.globalAlpha = al * fade; x.fillStyle = c; x.beginPath(); x.moveTo(-L + off, y - 12); x.quadraticCurveTo(0, y - w * m * (1 - k) - 8, -L + 2 * L * q - off, y + 12); x.quadraticCurveTo(0, y + w * m * (1 - k) * .45 + 5, -L + off, y - 12); x.fill(); } }
  x.restore();
}
function feather(px, py, a, s, al, c = '#e8fdff') { x.save(); x.translate(px, py); x.rotate(a); x.globalAlpha = Math.max(0, al); x.fillStyle = c; x.beginPath(); x.moveTo(46 * s, 0); x.quadraticCurveTo(5 * s, -13 * s, -40 * s, 0); x.quadraticCurveTo(5 * s, 9 * s, 46 * s, 0); x.fill(); x.restore(); }
function flames(px, py, r, k, seed, n = 11) {
  x.save();
  const g = x.createRadialGradient(px, py, 0, px, py, r * (.4 + eo(k) * 1.1)); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#ff6ad5'); g.addColorStop(.65, 'rgba(130,40,255,.6)'); g.addColorStop(1, 'rgba(60,0,120,0)'); x.globalAlpha = 1 - k * k; x.fillStyle = g; x.beginPath(); x.arc(px, py, r * (.4 + eo(k) * 1.1), 0, TAU); x.fill();
  for (let i = 0; i < n; i++) { const a = seed + i * TAU / n, d = r * (.35 + eo(k) * 1.25), qx = px + Math.cos(a) * d, qy = py + Math.sin(a) * d - k * 70, s = r * .2 * (1 - k); x.fillStyle = i % 2 ? '#ff4fb0' : '#b06bff'; x.beginPath(); x.moveTo(qx + Math.cos(a) * s * .6, qy - s * 2.6); x.quadraticCurveTo(qx + s * 1.3, qy, qx, qy + s); x.quadraticCurveTo(qx - s * 1.3, qy, qx + Math.cos(a) * s * .6, qy - s * 2.6); x.fill(); }
  x.restore();
}
/* 解放中の姿 */
function form(id, t) {
  x.save(); x.globalCompositeOperation = 'lighter'; x.translate(HERO.x, HERO.y);
  if (id === 'wing') for (const side of [-1, 1]) for (let i = 0; i < 7; i++) feather(side * (46 + i * 17), -70 - Math.sin(i * .55) * 70 + i * 9 + Math.sin(t * 5 - i * .5) * 12, side > 0 ? -.75 + i * .22 : Math.PI + .75 - i * .22, 1.5 - i * .09, .5, i % 2 ? '#7ff4ff' : '#e8fdff');
  if (id === 'claw') for (const [dx, dy, a] of [[95, 5, .35], [-80, 40, 2.6]]) { x.save(); x.translate(dx, dy + Math.sin(t * 6 + dx) * 8); x.rotate(a); for (let i = -1; i <= 1; i++) { x.globalAlpha = .75; x.fillStyle = '#ff4f6a'; x.beginPath(); x.moveTo(0, i * 22 - 7); x.quadraticCurveTo(70, i * 30 - 20, 108, i * 34 + 14); x.quadraticCurveTo(58, i * 28 + 2, 0, i * 22 + 7); x.fill(); } x.restore(); }
  if (id === 'flame') { for (let i = 0; i < 16; i++) { const u = (t * .9 + i * .173) % 1, px = Math.sin(i * 2.4 + t * 3) * (80 - u * 40), py = 110 - u * 280, s = 17 * (1 - u); x.globalAlpha = .75 * (1 - u); x.fillStyle = i % 2 ? '#ff4fb0' : '#a45bff'; x.beginPath(); x.moveTo(px, py - s * 2.5); x.quadraticCurveTo(px + s * 1.3, py, px, py + s); x.quadraticCurveTo(px - s * 1.3, py, px, py - s * 2.5); x.fill(); } for (let i = 0; i < 3; i++) { const a = t * 3 + i * TAU / 3, px = Math.cos(a) * 125, py = -45 + Math.sin(a) * 50, g = x.createRadialGradient(px, py, 0, px, py, 28); g.addColorStop(0, '#fff'); g.addColorStop(.4, '#ff6ad5'); g.addColorStop(1, 'rgba(90,0,160,0)'); x.globalAlpha = .95; x.fillStyle = g; x.beginPath(); x.arc(px, py, 28, 0, TAU); x.fill(); } }
  x.restore();
}
function drawType(e) {
  const k = e.t / e.d; if (k < 0 || k >= 1) return;
  x.save(); x.globalCompositeOperation = 'lighter';
  const beat = (i, when, f) => { if (e.t > when && e.hit < i) { e.hit = i; f(); } };
  if (e.id === 'c-hit') { claws(e.x, e.y, e.a, 150, 15, k); for (let i = 0; i < 6; i++) { const a = e.seed + i; x.globalAlpha = 1 - k; x.fillStyle = '#ff4f6a'; x.fillRect(e.x + Math.cos(a) * k * 190, e.y + Math.sin(a) * k * 150 + k * k * 120, 14, 6); } }
  else if (e.id === 'w-hit') {
    const q = Math.min(1, k / .45), px = HERO.x + (e.x - HERO.x) * q, py = HERO.y - 60 + (e.y - HERO.y + 60) * q - Math.sin(q * Math.PI) * 110 * (e.seed % 2 ? 1 : -1), a = Math.atan2(e.y - py, e.x - px || 1);
    if (q < 1) { x.save(); x.translate(px, py); x.rotate(a); x.strokeStyle = '#7ff4ff'; x.lineWidth = 16; x.beginPath(); x.arc(-34, 0, 52, -1.15, 1.15); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(-34, 0, 54, -.95, .95); x.stroke(); x.restore(); for (let i = 1; i < 4; i++) feather(px - Math.cos(a) * i * 42, py - Math.sin(a) * i * 42, a, .8, .6 - i * .13); }
    else { const u = (k - .45) / .55; x.globalAlpha = 1 - u; x.strokeStyle = '#e8fdff'; x.lineWidth = 14 * (1 - u); x.beginPath(); x.ellipse(e.x, e.y, 30 + u * 130, 14 + u * 52, e.a, 0, TAU); x.stroke(); for (let i = 0; i < 7; i++) { const b = e.seed + i * .9; feather(e.x + Math.cos(b) * u * 170, e.y + Math.sin(b) * u * 130 + u * u * 60, b + u * 3, .75, 1 - u); } }
  } else if (e.id === 'f-hit') { flames(e.x, e.y, 74, k, e.seed, 9); }
  else if (e.id === 'c-break') { claws(AIM.x, AIM.y, .75, 310, 30, k); claws(AIM.x, AIM.y, 2.4, 310, 30, Math.max(0, k - .12)); }
  else if (e.id === 'w-break') { for (let i = 0; i < 4; i++) { const u = k * 1.5 - i * .14; if (u <= 0 || u >= 1) continue; x.globalAlpha = 1 - u; x.strokeStyle = i % 2 ? '#fff' : '#7ff4ff'; x.lineWidth = 30 * (1 - u); x.beginPath(); x.ellipse(AIM.x, AIM.y + 90 - i * 70, 70 + u * 250, 22 + u * 60, 0, u * 5, u * 5 + 4.8); x.stroke(); } for (let i = 0; i < 22; i++) { const a = i + k * 9; feather(AIM.x + Math.cos(a) * (90 + k * 200), AIM.y + 170 - ((i * 37) % 330) - k * 130, a + 1.57, 1, 1 - k); } }
  else if (e.id === 'f-break') { for (let i = -2; i <= 2; i++) { const u = k * 1.4 - Math.abs(i) * .1; if (u > 0 && u < 1) flames(AIM.x + i * 105, AIM.y + 140 - eo(u) * 120, 88, u, i, 8); } }
  /* 締め：型ごとの大技。判定が良いほど大きい */
  else if (e.id === 'c-fin') {
    const g = e.g; beat(1, .05, () => shake(14)); beat(2, .55, () => { shake(14 + g * 8); F.SFX.boom(); });
    for (let i = 0; i < 3 + g * 2; i++) claws(AIM.x + Math.sin(i * 7) * 70, AIM.y + Math.cos(i * 5) * 60, i * 1.35 + .4, 380, 22, (e.t - i * .07) / .45, 3);
    const u = (e.t - .55) / .85; if (u > 0 && u < 1) { for (let i = -1; i <= 1; i++) claws(360, 380 + i * 12, 2.15, 620, 34 + g * 14, u * .9, 3); x.globalCompositeOperation = 'source-over'; if (g) for (let i = -1; i <= 1; i++) { x.save(); x.translate(360, 380); x.rotate(2.15); x.globalAlpha = Math.max(0, 1 - u * 1.8); x.fillStyle = '#050002'; x.strokeStyle = '#ff2a55'; x.lineWidth = 5; const w = 18 * g * (1 - u * .6); x.beginPath(); x.moveTo(-600, i * 130); x.lineTo(0, i * 130 - w); x.lineTo(600, i * 130); x.lineTo(0, i * 130 + w); x.closePath(); x.fill(); x.stroke(); x.restore(); } }
  } else if (e.id === 'w-fin') {
    const g = e.g; beat(1, .05, () => F.SFX.slash(3)); beat(2, .62, () => { shake(16 + g * 9); F.SFX.boom(); });
    if (e.t < .55) { const u = eo(e.t / .55); for (let i = 0; i < 26; i++) { const a = -1.57 + (i - 13) * .13; feather(HERO.x + Math.cos(a) * u * (210 + (i % 3) * 60), HERO.y - u * 170 + Math.sin(a) * u * 210, a, 1.5, 1 - e.t); } x.globalAlpha = .8 * (1 - u); x.fillStyle = '#e8fdff'; x.fillRect(HERO.x - 40 * (1 - u), 0, 80 * (1 - u), HERO.y); }
    const d = (e.t - .42) / .22; if (d > 0 && e.t < .95) { const q = eo(d), fade = 1 - Math.max(0, (e.t - .64) / .31); x.save(); x.translate(40, -60); x.rotate(Math.atan2(AIM.y + 60, AIM.x - 40)); const L = Math.hypot(AIM.x - 40, AIM.y + 60); for (const [w, c, al] of [[100 + g * 40, '#0a8cc0', .35], [46 + g * 20, '#7ff4ff', .85], [14 + g * 7, '#fff', 1]]) { x.globalAlpha = al * fade; x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * q * .8, -w, L * q + 40, 0); x.quadraticCurveTo(L * q * .8, w, 0, 0); x.fill(); } x.restore(); }
    const u = (e.t - .62) / .8; if (u > 0 && u < 1) { for (let i = 0; i < 2 + g; i++) { const v = u * 1.2 - i * .12; if (v <= 0 || v >= 1) continue; x.globalAlpha = 1 - v; x.strokeStyle = i % 2 ? '#7ff4ff' : '#fff'; x.lineWidth = 34 * (1 - v); x.beginPath(); x.arc(AIM.x, AIM.y, 40 + eo(v) * 420, 0, TAU); x.stroke(); } for (let i = 0; i < 24 + g * 22; i++) { const a = i * 2.4, r = eo(u) * (180 + (i % 7) * 55); feather(AIM.x + Math.cos(a) * r, AIM.y + Math.sin(a) * r * .85 + u * u * 140, a + u * 4, 1.1, 1 - u); } }
  } else if (e.id === 'f-fin') {
    const g = e.g; beat(1, .05, () => F.SFX.burst()); beat(2, .58, () => { shake(18 + g * 10); F.SFX.boom(); });
    const d = e.t / .58; if (d < 1) { const q = d * d, px = 80 + (AIM.x - 80) * q, py = -160 + (AIM.y + 160) * q, r = 60 + g * 34; for (let i = 5; i >= 0; i--) { const bx = px - (AIM.x - 80) * i * .045, by = py - (AIM.y + 160) * i * .045, gr = x.createRadialGradient(bx, by, 0, bx, by, r * (1.5 - i * .17)); gr.addColorStop(0, i ? '#ff6ad5' : '#fff'); gr.addColorStop(.45, '#a23bff'); gr.addColorStop(1, 'rgba(40,0,90,0)'); x.globalAlpha = 1 - i * .13; x.fillStyle = gr; x.beginPath(); x.arc(bx, by, r * (1.5 - i * .17), 0, TAU); x.fill(); } }
    const u = (e.t - .58) / .85; if (u > 0 && u < 1) { flames(AIM.x, AIM.y + 20, 190 + g * 60, u, 1, 18); for (let i = 0; i < 3 + g * 2; i++) { const px = 70 + (i * 151) % 600, v = u * 1.4 - i * .06; if (v <= 0 || v >= 1) continue; const w = 52 * (1 - v), gr = x.createLinearGradient(px - w, 0, px + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, i % 2 ? '#ff6ad5' : '#c58bff'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 1 - v; x.fillStyle = gr; x.fillRect(px - w, 0, w * 2, H); flames(px, 640, 56, v, i, 7); } }
  }
  if (e.id.endsWith('-fin') && e.g === 2 && e.t > .56 && e.t < .8) { x.globalAlpha = (.8 - e.t) / .24 * (K().game.s.settings.shake === false ? .15 : .55); x.fillStyle = TYPE[{ c: 'claw', w: 'wing', f: 'flame' }[e.id[0]]].c; x.fillRect(0, 0, W, H); }
  x.restore();
}
/* fx.js から呼ぶ差し替え口：型を選んでいる間は、今までの白い斬撃の代わりに型の攻撃を出す */
window.PSTYLE = {
  on: () => !!styled(),
  move: (d) => { const s = styled(); return s ? TYPE[s].move : d; },
  slash(px, py, a, n) { const s = styled(); if (!s) return false; add(s[0] + '-hit', s === 'wing' ? .5 : .42, { x: px, y: py, a, seed: n * 1.7 + 1 }); if (s === 'flame' && n % 4 === 0) shake(7); return true; },
  swing() { const s = styled(); if (!s) return false; add(s[0] + '-hit', .45, { x: AIM.x + R(-70, 70), y: AIM.y + R(-60, 60), a: R(-1.2, 1.2), seed: R(1, 40) }); return true; },
  broke() { const s = styled(); if (s) add(s[0] + '-break', .85); },
  finish(g) { const s = styled(); if (!s) return false; add(s[0] + '-fin', 1.45, { g }); say(TYPE[s].fin[g], TYPE[s].c, [70, 76, 80][g], 650); return true; },
  rushWord: (d) => { const s = styled(); return s ? TYPE[s].rush : d; },
};

/* 型選びから弱点コアまでの合間：毎回どれか一つ（弾く・開眼・奥義陣） */
const GAPS = ['parry', 'eyes', 'seal'];
const PARRY = { at: 1.15, early: .32, late: .22 };
let bag = [], lastGap = '';
/* 三つを一巡する。同じものは続けない */
function nextGap() {
  if (!bag.length) { bag = GAPS.slice().sort(() => Math.random() - .5); if (bag[bag.length - 1] === lastGap) bag.unshift(bag.pop()); }
  return (lastGap = bag.pop());
}
function openGap(kind) {
  if (kind === 'parry') { open('parry', PARRY.at + PARRY.late, '当たる瞬間に押して弾け', ''); F.SFX.ready(); }
  else if (kind === 'eyes') { open('eyes', quick(K().game.fever, 1.8), '2回押して開眼', ''); Object.assign(win, { taps: 0, o: 0 }); F.SFX.core && F.SFX.core(); }
  else { open('seal', quick(K().game.fever, 2.2), '紋章を掴んで投げろ', ''); Object.assign(win, { em: { ...HOME }, grab: false, vel: [] }); F.SFX.ready(); }
}
const FLAV = {
  claw: { parry: '掴んで砕いた！', eyes: '獣眼・開眼', seal: '大爪で掴んだ！', g: '爪' },
  wing: { parry: 'かわして背後へ！', eyes: '天眼・開眼', seal: '空へ打ち上げた！', g: '翼' },
  flame: { parry: '爆炎で相殺！', eyes: '魔眼・開眼', seal: '炎の檻！', g: '炎' },
};
function gapEnd(ok) {
  const f = K().game.fever, w = win, kind = w.kind; close(); if (!f) return;
  const id = f.style || 'claw', c = TYPE[id].c, fl = FLAV[id];
  f.delay = .9; /* 技の余韻を見せてから弱点コア */
  if (kind === 'parry') {
    if (ok) { f.act = .2; add('g-parry', 1.05, { s: id }); say('ガキーン！！', '#ffffff', 112, 200); say(fl.parry, c, 62, 600); F.SFX.parry(); shake(34); buzz([90, 30, 190]); }
    else { f.act = .15; add('g-guard', .55, { s: id }); say('受け止めた', '#cfd6ee', 66, 600); F.SFX.slash(1); shake(10); }
  } else if (!ok) { f.act = .15; }
  else if (kind === 'eyes') { f.act = .2; shake(14); add('g-eyes', 1.2, { s: id }); say(fl.eyes, c, 84, 610); F.SFX.burst(); buzz([60, 40, 160]); }
  else { f.act = .2; add('g-seal', 1.15, { s: id, ...w.hitAt }); say(fl.seal, c, 70, 620); F.SFX.slash(3); shake(18); buzz([70, 40, 130]); }
}
function gapTap() {
  if (win.spent) return; const d = (win.max - win.left) - PARRY.at;
  if (d >= -PARRY.early) gapEnd(true); else { win.spent = true; say('早い！', '#aab', 60, 230); F.SFX.tap(); }
}
function eye(px, py, w, open_, c, tilt) {
  x.save(); x.translate(px, py); x.rotate(tilt); const h = Math.max(3, w * .34 * open_);
  x.shadowColor = c; x.shadowBlur = 45; x.fillStyle = c; x.beginPath(); x.moveTo(-w, 0); x.quadraticCurveTo(-w * .1, -h * 1.9, w, -h * .35); x.quadraticCurveTo(w * .15, h * 1.25, -w, 0); x.fill();
  if (open_ > .3) { x.shadowBlur = 0; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, -h * .1, w * .3, h * .55, 0, 0, TAU); x.fill(); x.fillStyle = '#14000c'; x.beginPath(); x.ellipse(0, -h * .1, w * .055, h * .62, 0, 0, TAU); x.fill(); }
  x.restore();
}
function eyes(op, c, a = 1, y = 330) { x.save(); x.globalAlpha = a; eye(215, y, 120, op, c, .2); eye(505, y, 120, op, c, -.2); x.restore(); }
function emblem(px, py, r, id, a = 1, spin = performance.now() / 1000) {
  const c = TYPE[id].c; x.save(); x.translate(px, py); x.globalAlpha = a;
  const g = x.createRadialGradient(0, 0, 0, 0, 0, r * 1.5); g.addColorStop(0, 'rgba(20,0,30,.92)'); g.addColorStop(.65, 'rgba(20,0,30,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * 1.5, 0, TAU); x.fill();
  x.strokeStyle = c; x.shadowColor = c; x.shadowBlur = 28; x.lineWidth = 10; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.lineWidth = 4; x.beginPath(); x.arc(0, 0, r * .76, 0, TAU); x.stroke();
  x.save(); x.rotate(spin); for (let i = 0; i < 10; i++) { x.rotate(TAU / 10); x.beginPath(); x.moveTo(r * .78, 0); x.lineTo(r * .98, 0); x.stroke(); } x.beginPath(); for (let i = 0; i <= 3; i++) { const q = i * TAU / 3; x[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r * .76, Math.sin(q) * r * .76); } x.stroke(); x.restore();
  x.fillStyle = '#fff'; x.font = `900 ${r * .86}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(FLAV[id].g, 0, r * .04); x.restore();
}
const IMPACT = { x: 235, y: 420 };
function crescent(k) {
  const px = 640 + (IMPACT.x - 640) * k * k, py = -90 + (IMPACT.y + 90) * k * k, s = .55 + k * .85;
  x.save(); x.translate(px, py); x.rotate(2.38); x.scale(s, s); x.globalCompositeOperation = 'lighter';
  for (const [r, c, a] of [[175, '#7a0018', .7], [150, '#ff2a3c', .95], [118, '#ffd0c0', 1]]) { x.globalAlpha = a; x.fillStyle = c; x.beginPath(); x.arc(0, 0, r, -1.25, 1.25); x.quadraticCurveTo(r * 1.05 - 85, 0, Math.cos(-1.25) * r, Math.sin(-1.25) * r); x.fill(); }
  for (let i = -2; i <= 2; i++) { x.globalAlpha = .6; x.fillStyle = '#ff2a3c'; x.fillRect(-260 - Math.abs(i) * 20, i * 52, 200, 7); }
  x.restore();
}
function drawGapWindow() {
  const sid = (K().game.fever && K().game.fever.style) || 'claw', c = TYPE[sid].c, el_ = win.max - win.left, now = performance.now() / 1000;
  if (win.kind === 'parry') {
    const k = Math.min(1.12, el_ / PARRY.at), near = el_ >= PARRY.at - PARRY.early && !win.spent;
    x.save(); x.fillStyle = `rgba(60,0,8,${.1 + k * .15})`; x.fillRect(0, 0, W, H); crescent(k);
    x.strokeStyle = '#ffd45a'; x.lineWidth = 16; x.globalAlpha = .7; x.beginPath(); x.arc(IMPACT.x, IMPACT.y, 82, 0, TAU); x.stroke();
    x.globalAlpha = 1; x.strokeStyle = near ? '#fff' : '#ff6a6a'; x.lineWidth = near ? 18 : 8; x.beginPath(); x.arc(IMPACT.x, IMPACT.y, Math.max(40, 82 + (1 - k) * 280), 0, TAU); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${near ? 80 : 54}px serif`; x.lineWidth = 12; x.strokeStyle = '#2a0006'; const s = win.spent ? '…' : near ? '今！' : '構えろ'; x.strokeText(s, IMPACT.x, IMPACT.y + 160); x.fillStyle = near ? '#fff' : '#ffb0a0'; x.fillText(s, IMPACT.x, IMPACT.y + 160); x.restore();
  } else if (win.kind === 'eyes') {
    const o = win.o || 0, k = (now * 1.7) % 1; x.save(); x.fillStyle = `rgba(2,0,6,${Math.min(.8, el_ * 6)})`; x.fillRect(0, 0, W, H); eyes(.1 + o * 1.05 + Math.sin(now * 9) * .03, c);
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 58px serif'; x.fillText(win.taps ? 'もう一度押せ！' : '2回押せ！', 360, 480);
    x.strokeStyle = c; x.lineWidth = 8; x.globalAlpha = 1 - k; x.beginPath(); x.arc(360, 600, 30 + k * 80, 0, TAU); x.stroke(); x.globalAlpha = 1;
    for (let i = 0; i < 2; i++) { x.fillStyle = i < win.taps ? c : '#fff4'; x.beginPath(); x.arc(325 + i * 70, 600, 22, 0, TAU); x.fill(); }
    x.restore();
  } else {
    const k = (now * .8) % 1;
    if (!win.grab) { win.em.x += (HOME.x - win.em.x) * .18; win.em.y += (HOME.y + Math.sin(now * 3) * 8 - win.em.y) * .18; }
    const near = Math.hypot(AIM.x - win.em.x, AIM.y - win.em.y) < 170;
    x.save(); x.fillStyle = 'rgba(8,0,16,.25)'; x.fillRect(0, 0, W, H);
    x.translate(AIM.x, AIM.y); x.rotate(now); x.strokeStyle = near ? '#fff' : c; x.lineWidth = near ? 16 : 7; x.setLineDash([34, 24]); x.beginPath(); x.arc(0, 0, near ? 175 : 150, 0, TAU); x.stroke(); x.setLineDash([]); x.restore();
    emblem(win.em.x, win.em.y, win.grab ? 112 : 100, sid);
    x.save(); x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = '#14001e'; x.fillStyle = '#fff'; x.font = '900 44px serif'; const s = near && win.grab ? '離せ！' : win.grab ? '大物へ投げろ' : '掴んで投げろ'; x.strokeText(s, 360, 680); x.fillText(s, 360, 680);
    if (!win.grab) { const px = HOME.x + (AIM.x - HOME.x) * eo(k), py = HOME.y + (AIM.y - HOME.y) * eo(k); x.globalAlpha = 1 - k * k; x.fillStyle = '#fff'; x.beginPath(); x.arc(px + 40, py + 40, 24, 0, TAU); x.fill(); }
    x.restore();
  }
}
function drawGap(e) {
  const k = e.t / e.d; if (k < 0 || k >= 1) return; const id = e.s, c = TYPE[id].c;
  const beat = (i, when, f) => { if (e.t > when && e.hit < i) { e.hit = i; f(); } };
  x.save();
  if (e.id === 'g-parry') {
    const u = e.t / e.d; if (e.t < .12) { x.globalAlpha = (.12 - e.t) / .12 * (K().game.s.settings.shake === false ? .25 : .85); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); }
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) { const a = i * 2.4 + e.seed, r0 = eo(u * 1.6) * (80 + (i % 6) * 75); x.globalAlpha = 1 - u; x.strokeStyle = i % 3 ? '#ffe66a' : '#fff'; x.lineWidth = 7 * (1 - u); x.beginPath(); x.moveTo(IMPACT.x + Math.cos(a) * r0 * .6, IMPACT.y + Math.sin(a) * r0 * .6); x.lineTo(IMPACT.x + Math.cos(a) * (r0 + 60), IMPACT.y + Math.sin(a) * (r0 + 60)); x.stroke(); }
    for (let i = 0; i < 12; i++) { const a = -1.9 + i * .31, r = 40 + eo(u) * (240 + (i % 4) * 60); x.save(); x.translate(IMPACT.x + Math.cos(a) * r, IMPACT.y + Math.sin(a) * r + u * u * 260); x.rotate(a + u * 8); x.globalAlpha = 1 - u * u; x.fillStyle = i % 2 ? '#ff2a3c' : '#ffd0c0'; x.beginPath(); x.moveTo(-34, 0); x.lineTo(14, -15); x.lineTo(40, 8); x.fill(); x.restore(); }
    beat(1, .38, () => { shake(20); F.SFX.boom(); add(id === 'claw' ? 'c-break' : id === 'wing' ? 'w-break' : 'f-break', .65); });
  } else if (e.id === 'g-guard') { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - k; x.strokeStyle = c; x.lineWidth = 20 * (1 - k); x.beginPath(); x.arc(IMPACT.x, IMPACT.y, 90 + k * 130, -2.3, .7); x.stroke(); }
  else if (e.id === 'g-eyes') {
    if (e.t < .6) { const o = eo(e.t / .14); x.fillStyle = `rgba(2,0,6,.94)`; x.fillRect(0, 0, W, H); x.save(); x.translate(360, 330); const z = 1 + e.t * .35; x.scale(z, z); x.translate(-360, -330); eyes(o * 1.15, c); x.restore(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const y = (i * 97 + e.t * 2600) % 760; x.globalAlpha = .35; x.fillStyle = c; x.fillRect((i * 211) % 720, y, 4, 90); } }
    else { const u = (e.t - .6) / .6; x.fillStyle = `rgba(2,0,6,${.94 * (1 - u * 2.4)})`; if (u < .41) x.fillRect(0, 0, W, H); x.save(); x.translate(360, 200); x.rotate(-.1); x.globalAlpha = 1 - Math.max(0, u - .55) / .45; x.fillStyle = '#0a0010'; x.fillRect(-520, -80, 1040, 160); x.fillStyle = c; x.fillRect(-520, -88, 1040, 8); x.fillRect(-520, 80, 1040, 8); x.translate(-360 + (1 - eo(u * 4)) * 700, -330); x.save(); x.translate(360, 330); x.scale(.72, .72); x.translate(-360, -330); eyes(1.1, c, x.globalAlpha); x.restore(); x.restore(); }
    beat(1, .6, () => { shake(26); F.SFX.boom(); add(id === 'claw' ? 'c-break' : id === 'wing' ? 'w-break' : 'f-break', .6); });
  } else {
    const fly = Math.min(1, e.t / .22);
    if (fly < 1) emblem(e.x + (AIM.x - e.x) * eo(fly), e.y + (AIM.y - e.y) * eo(fly), 135 + fly * 90, id, 1, e.t * 20);
    else {
      const u = (e.t - .22) / .93, fade = 1 - Math.max(0, u - .65) / .35, q = eo(u * 3.5);
      x.save(); x.translate(AIM.x, 570); x.scale(1, .3); emblem(0, 0, 200, id, .8 * fade, e.t * 4); x.restore();
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade;
      if (id === 'claw') { const cl = fade; for (const side of [-1, 1]) { x.save(); x.translate(AIM.x + side * (390 - q * 170), AIM.y + 20); x.scale(side, 1); x.globalCompositeOperation = 'source-over'; x.globalAlpha = cl * .95; x.lineJoin = 'round';
        for (let i = -1; i <= 1; i++) { const y = i * 120; x.beginPath(); x.moveTo(170, y * .35 - 34); x.bezierCurveTo(40, y - 85, -100, y - 55, -150 + Math.abs(i) * 22, y * .45 + 55); x.bezierCurveTo(-80, y + 2, 30, y + 5, 170, y * .35 + 34); x.closePath(); x.fillStyle = '#6a0020'; x.fill(); x.strokeStyle = '#ff6a80'; x.lineWidth = 8; x.stroke(); x.beginPath(); x.moveTo(150, y * .35 - 16); x.bezierCurveTo(30, y - 62, -80, y - 40, -135 + Math.abs(i) * 22, y * .45 + 38); x.strokeStyle = '#ffd0d8'; x.lineWidth = 3; x.stroke(); }
        x.beginPath(); x.ellipse(185, 0, 62, 100, 0, 0, TAU); x.fillStyle = '#4a0018'; x.fill(); x.strokeStyle = '#ff4f6a'; x.lineWidth = 8; x.stroke(); x.restore(); } }
      else if (id === 'wing') { for (let i = 0; i < 6; i++) { const v = (u * 2.2 + i / 6) % 1; x.globalAlpha = fade * (1 - v); x.strokeStyle = i % 2 ? '#fff' : '#7ff4ff'; x.lineWidth = 18 * (1 - v); x.beginPath(); x.ellipse(AIM.x, 580 - v * 520, 200 - v * 70, 48, 0, v * 9, v * 9 + 5); x.stroke(); } for (let i = 0; i < 26; i++) { const v = (u * 1.8 + i * .137) % 1; feather(AIM.x + Math.sin(i * 3 + v * 9) * 190, 620 - v * 640, -1.57 + Math.sin(i), 1, fade * (1 - v)); } }
      else { for (let i = 0; i < 9; i++) { const px = AIM.x - 220 + i * 55, top = 560 - q * (430 - Math.abs(i - 4) * 22), g = x.createLinearGradient(px - 22, 0, px + 22, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, i % 2 ? '#ff6ad5' : '#d8a6ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = fade; x.fillStyle = g; x.fillRect(px - 22, top, 44, 580 - top); } for (let i = 0; i < 22; i++) { const v = (u * 2 + i * .173) % 1; x.globalAlpha = fade * (1 - v); x.fillStyle = i % 2 ? '#ff4fb0' : '#b06bff'; x.beginPath(); x.arc(AIM.x - 220 + (i * 83) % 440, 560 - v * 420, 18 * (1 - v), 0, TAU); x.fill(); } }
    }
    beat(1, .22, () => { shake(24); F.SFX.boom(); });
  }
  x.restore();
}

/* 群れの場面の進行：主 → 竜巻 → 収束 → 魔矢。前の演出が残っていても、次の操作をすぐ出す */
const quick = (f, sec) => (f.idle ? sec * .65 : sec);
function openStep(f, step) {
  f.step = step; f.waited = 0;
  if (step === 'lord') { open('lord', quick(f, 1.7), '主を押せ', ''); window.SWARM.lordOn(); }
  else if (step === 'spin') openSpin(quick(f, 2.5 + Math.max(0, Math.min(1.5, (f.max - C.FEVER.swarm) * .18))));
  else if (step === 'hold') open('hold', quick(f, 1.4), '長押し → 輪が重なったら離す', '');
  else openBow(quick(f, 1.6));
}
function chain(f) {
  const id = win.id; close(); f.touched = false; f.idle = false; openStep(f, 'hold');
  Object.assign(win, { down: true, id, holding: 0, chained: true }); tip.children[0].textContent = 'そのまま → 輪が重なったら離す'; f.touched = true; F.SFX.tap(); buzz(40);
}
function flow(f, dt) {
  f.age = (f.age || 0) + dt;
  if (!f.step) { if (!f.started && f.age > .2 && window.SWARM.state && f.t >= (PHASE.lord[0] - .012) * f.max) { f.started = true; openStep(f, 'lord'); } return; }
  if (win) {
    if (win.kind === 'spin') {
      if (!win.full && turns() >= 4) { win.full = true; win.left = Math.min(win.left, .45); }
      /* 回した指を止めるか、時間が来た時に触れていれば、そのまま長押しになる */
      if (win.down && turns() >= .8 && (performance.now() - win.moved > 220 || win.left <= dt + .02)) chain(f);
    }
    return;
  }
  if (f.step === 'out') { if (f.outT > 0) f.outT -= dt; return; }
  /* 一度も触れられなかった受付の後は、次を短くして先へ進む */
  const n = NEXT[f.step]; if (!n) return;
  if (n !== 'out' && f.t < (PHASE[n][0] - .012) * f.max) return; /* 次の場面が始まってから操作を出す */
  f.idle = !f.touched; f.touched = false;
  if (n === 'out') { f.step = 'out'; f.outT = .45; } else openStep(f, n);
}

/* 参加するのは、設定がONで、戦闘画面を見ている時。途中で目を離した暴走は、最後まで自動で進める */
function watching() { return !document.hidden && !document.body.classList.contains('mini') && (document.body.dataset.tab || 'battle') === 'battle'; }
function join(f, g) {
  if (!f) return false;
  if (g.s.settings.rampage === false || f.dropped || !watching()) { if (f.live || !f.dropped) { f.dropped = true; if (f === cur) close(); fx = []; words = []; } f.live = false; return false; }
  return (f.live = true);
}
let last = performance.now(), held = false;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, Math.max(0, ((now || performance.now()) - last) / 1000)); last = now || performance.now();
  const g = K() && K().game; if (!g) return; const f = g.fever, src = $('#cv');
  if (f !== cur) { close(); cur = f; fx = []; words = []; }
  on = join(f, g);
  $('#stage').classList.toggle('live', on); document.body.classList.toggle('rampage', on);
  cv.hidden = !on; if (!on) { if (win) close(); return; }
  cv.style.left = pad.style.left = src.offsetLeft + 'px'; cv.style.top = pad.style.top = src.offsetTop + 'px'; cv.style.width = pad.style.width = src.offsetWidth + 'px'; cv.style.height = pad.style.height = src.offsetHeight + 'px';
  /* 知らせや案内が出ている間は、受付の時間を止めて下の画面を押せるようにする */
  const wait = !!K().paused;
  if (win) { if (wait) { pad.hidden = true; pick.hidden = true; tip.hidden = true; held = true; } else if (held) { held = false; tip.hidden = false; pad.hidden = win.kind === 'pick'; pick.hidden = win.kind !== 'pick'; } }
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
  if (f.mode === 'result') {
    /* 締めの帯を、自動で閉じるまでの長さに合わせる */
    const bar = !f.shown && document.querySelector('#fover .fbox button i'); if (bar) bar.style.animationDuration = f.wait + 's';
    f.shown = (f.shown || 0) + dt; if (win) close(); fx = []; words = []; return; }
  if (wait) return;
  if (f.mode === 'swarm') { twisterCount(f); flow(f, dt); }
  else if (f.chapter && f.mode === 'finale' && !f.didS && !f.cored) { f.didS = 1; const e = f.target; add('boss-title', 1.7, { ch: f.chapter, name: e ? e.name.replace(/【.*?】/, '') : '' }); openStar(); F.SFX.burst(); }
  else if ((f.mode === 'giant' || f.mode === 'finale') && !f.didD && !f.cored && !(f.chapter && (win || f.striking > 0))) { if (win && win.kind !== 'pick') close(); f.didD = 1; open('pick', quick(f, 1.8), '解放の型を選べ', ''); }
  else if (win && win.kind !== 'pick' && !GAPS.includes(win.kind) && !CHAP.includes(win.kind)) close();
  if (f.act > 0) f.act -= dt;
  if (f.beat > 0) f.beat -= dt;
  if ((f.mode === 'giant' || f.mode === 'finale') && f.style && !f.didE && !win && !(f.striking > 0) && !(f.beat > 0) && !f.cored && f.delay > 0) { f.didE = 1; openGap(nextGap()); }
  if (f.chapter && f.mode === 'finale' && f.didE && !f.didT && !win && !(f.striking > 0) && !(f.act > 0) && !f.cored && f.delay > 0) { f.didT = 1; openSlam(); }
  if (win && (GAPS.includes(win.kind) || CHAP.includes(win.kind) || win.kind === 'pick') && (f.cored || (f.mode !== 'giant' && f.mode !== 'finale'))) close();
  if (f.striking > 0) f.striking -= dt;
  if (win) {
    if (win.kind === 'hold' && win.holding !== null) { win.holding += dt; if (radius(win.holding) <= 62) release(); }
    else if ((win.kind === 'bow' && win.start || win.kind === 'seal' && win.grab || CHAP.includes(win.kind) && win.down) && (win.held = (win.held || 0) + dt) < 3) { /* 操作中 */ }
    else { win.left -= dt; if (win.left <= 0 && win.kind === 'bow' && win.start) bowRelease(); else if (win.left <= 0) { if (win.kind === 'pick') choose(STYLE[Math.floor(Math.random() * 3)][0], false); else if (GAPS.includes(win.kind)) gapEnd(false); else if (CHAP.includes(win.kind)) chapEnd(); else close(); } }
  }
  /* 型選びと合間の間は、弱点コアを待たせる */
  f.freeze = !!(win && (win.kind === 'pick' || GAPS.includes(win.kind) || CHAP.includes(win.kind))) || f.striking > 0 || f.act > 0;
  drawTaps(dt);
  const sid = styled(); if (sid && f.mode !== 'down') form(sid, (now || 0) / 1000);
  for (const e of fx.slice()) {
    e.t += dt;
    /* 一つの演出が描けなくても、その演出だけを捨てて描画の状態を戻す */
    try { if (e.id.startsWith('boss-')) drawChap(e); else if (e.id.startsWith('g-')) drawGap(e); else if (e.id.includes('-')) drawType(e); else drawStrike(e); } catch (err) { e.t = e.d; wipe(); if (window.MODE) window.MODE.note(`演出 ${e.id}: ${err.stack || err.message}`); }
  }
  fx = fx.filter((e) => e.t < e.d);
  /* 指の案内は、残っている演出より手前に描く */
  if (win) { tip.children[2].style.width = Math.max(0, win.left / win.max) * 100 + '%'; drawWindow(); }
  for (const w of words) { w.t += dt; const q = Math.min(1, w.t / .13), k = win ? .62 : 1; x.save(); x.translate(W / 2, win ? (win.kind === 'bow' ? 715 : 185) : w.y); x.rotate(-.06); x.scale((2 - q) * k, (2 - q) * k); x.globalAlpha = w.t > .7 ? Math.max(0, (1 - w.t) / .3) : 1; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `900 ${w.size}px serif`; x.lineWidth = 18; x.strokeStyle = '#1a0014'; x.strokeText(w.s, 0, 0); x.fillStyle = w.c; x.fillText(w.s, 0, 0); x.restore(); }
  words = words.filter((w) => w.t < 1);
}

/* ---------- 指の動きごとの操作 ---------- */
function openSpin(sec) { open('spin', sec, '指で円を描け', ''); Object.assign(win, { turn: 0, dir: 1, trail: [], prev: null, head: null, step: 0 }); }
const turns = () => Math.abs(win.turn) / TAU;
function spinMove(q) {
  if (!win.down) return; const now = performance.now(); win.trail.push({ ...q, t: now }); while (win.trail.length && now - win.trail[0].t > 700) win.trail.shift();
  if (!win.prev) { win.prev = q; return; }
  const dx = q.x - win.prev.x, dy = q.y - win.prev.y; if (Math.hypot(dx, dy) < 16) return; const h = Math.atan2(dy, dx);
  if (win.head !== null) { const d = Math.atan2(Math.sin(h - win.head), Math.cos(h - win.head)); if (Math.abs(d) < 2) win.turn += d; }
  win.head = h; win.prev = q; win.moved = now; if (turns() < .45) return;
  win.dir = Math.sign(win.turn) || 1; const c = win.trail.reduce((m, o) => ({ x: m.x + o.x / win.trail.length, y: m.y + o.y / win.trail.length }), { x: 0, y: 0 });
  window.SWARM.twister(c.x, Math.max(220, Math.min(540, c.y)), Math.min(1, turns() / 4), win.dir);
  const s = Math.floor(turns() / 1.3); if (s > win.step) { win.step = s; say(['', '竜巻！', '大竜巻！！', '天衝く魔嵐！！！'][Math.min(3, s)], ['', '#bff8ff', '#7ff4ff', '#ffd45a'][Math.min(3, s)], 70 + Math.min(3, s) * 10, 640); shake(10 + s * 6); F.SFX.slash(Math.min(4, s + 1)); buzz(30 + s * 25); }
}
let spun = 0;
function endSpin() { const f = K().game.fever, w = win; if (!f || f.mode !== 'swarm') return; const n = turns(); spun = n; if (f.live && n >= 1) K().game.record('spin', Math.floor(n * 10) / 10); const k = window.SWARM.twisterEnd(); if (k) { f.kills += k; if (n >= 1) say(`魔竜巻 ${n.toFixed(0)}回転`, '#7ff4ff', 70, 560); buzz([60, 40, 140]); } }
/* 回した分だけ撃破が増える（毎コマ数える） */
function twisterCount(f) { const s = window.SWARM.state; if (s && s.tw) { f.kills += s.tw.n - (s.tw.got || 0); s.tw.got = s.tw.n; } }

const BOW = { x: 360, y: 500 }, UP = -Math.PI / 2;
function openBow(sec) { open('bow', sec, '下へ引いて離せ', ''); }
function bowAim() { const s = win.start, q = win.now, dx = s.x - q.x, dy = s.y - q.y, len = Math.hypot(dx, dy); /* 引いた向きの反対へ飛ぶ。必ず上向きに収める */ const tilt = dy < 0 ? Math.max(-.7, Math.min(.7, Math.atan2(dx, -dy))) : 0; return { a: UP + tilt, len, p: Math.max(0, Math.min(1, (len - 40) / 180)) }; }
function bowRelease() {
  const f = K().game.fever, v = bowAim(); if (v.len < 50) { win.start = null; return; } close(); if (!f) return;
  const g = v.p > .85 ? 2 : v.p > .45 ? 1 : 0; say(['魔矢！', '剛魔矢！！', '星穿ちの魔矢！！！'][g], ['#bfe8ff', '#ffd45a', '#ff8ae0'][g], [84, 96, 80][g], 600); window.SWARM.arrow(v.a, v.p, (n) => { f.kills += n; }); shake(16 + g * 9); buzz([40 + g * 30, 30, 90 + g * 50]);
}

/* 瞳：好きな場所を2回押して開く */
const HOME = { x: 185, y: 520 };
function sealRelease() {
  const e = win.em, q = win.vel, dt = q.length > 1 ? Math.max(30, q[q.length - 1].t - q[0].t) : 1, vx = q.length > 1 ? (q[q.length - 1].x - q[0].x) / dt : 0, vy = q.length > 1 ? (q[q.length - 1].y - q[0].y) / dt : 0, v = Math.hypot(vx, vy), tx = AIM.x - e.x, ty = AIM.y - e.y, td = Math.hypot(tx, ty) || 1;
  win.grab = false; if (td < 170 || v > .7 && (vx * tx + vy * ty) / (v * td) > .75 && Math.hypot(e.x - HOME.x, e.y - HOME.y) > 50) { win.hitAt = { x: e.x, y: e.y }; gapEnd(true); }
}

let taps = [], tapN = 0, tapAt = 0;
/* 受付の合間も、押せば手応えが返る */
$('#stage').addEventListener('pointerdown', (e) => {
  const g = K().game, f = g.fever, now = performance.now();
  if (!on || !f || win || f.mode === 'result' || g.core || g.rush || e.target.closest('button') || now - tapAt < 150) return;
  tapAt = now; tapN++; const p = at(e), s = f.style || 'wing';
  if (f.mode === 'swarm') { f.kills += window.SWARM.poke(p.x, p.y); }
  else { taps.push({ ...p, t: 0, d: .45, a: R(-1.2, 1.2), s, seed: R(1, 40) }); F.SFX.slash(tapN % 4 + 1); shake(8); }
  buzz(20);
});
function drawTaps(dt) {
  for (const e of taps) { e.t += dt; if (e.t < e.d) add(e.s[0] + '-hit', e.d, { x: e.x, y: e.y, a: e.a, seed: e.seed }), e.t = e.d; }
  taps = [];
}

/* ---------- なぞる速さ（斬数の数え方に使う） ---------- */
let stroke = [];
$('#app').addEventListener('pointermove', (e) => {
  if (!e.target.closest || !e.target.closest('#rush')) return; const now = performance.now(); stroke.push({ x: e.clientX, y: e.clientY, t: now }); while (stroke.length && now - stroke[0].t > 140) stroke.shift();
  let d = 0; for (let i = 1; i < stroke.length; i++) d += Math.hypot(stroke[i].x - stroke[i - 1].x, stroke[i].y - stroke[i - 1].y);
  if (K().game) K().game.stroke = stroke.length < 2 ? 0 : d / Math.max(60, now - stroke[0].t);
}, true);
const base = F.event;
F.event = function (e) {
  if (e.t === 'slashes') { if (!e.n) return; const c = { 神速: '#ff8ae0', 烈: '#ffd45a', 鋭: '#7ff4ff' }[e.rank] || '#dfe4ff'; say(`${e.n}斬${e.rank ? '・' + e.rank : ''}`, c, 88, 190); return; }
  return base.call(this, e);
};
/* 結果発表は、札が出そろった後ならどこを押しても閉じる */
document.addEventListener('click', (e) => { const f = K().game && K().game.fever, box = e.target.closest && e.target.closest('#fover'); if (box && f && f.mode === 'result' && f.shown > 1.8 && !e.target.closest('button')) { const ok = box.querySelector('button.primary'); if (ok) ok.click(); } });
requestAnimationFrame(frame);
window.RAMP = { said: () => said, win: () => win && { chained: win.chained, kind: win.kind, o: win.o, em: win.em, left: win.left }, lord: () => { const l = window.SWARM.state && window.SWARM.state.lord; return l && { x: l.x, y: l.y }; } };
/* 版を上げた人への知らせ（暴走を使ったことがある場合だけ、一度） */
const uiTick = window.UIX.tick;
window.UIX.tick = function () {
  uiTick(); const { state: s, game, modal, save } = K();
  if (!s.notice15 || game.rush || game.fever) return;
  s.notice15 = false; save();
  modal('暴走に参加できるようになりました', '<p>暴走中に<b>指の動きで参加</b>できます。群れの主を押す、円を描く、長押し、下へ引いて離す、型を選ぶ。画面の案内の通りに動かすだけです。</p><p class="sub">押さなくても進み、報酬は同じです。使わない場合は「記録」タブの「暴走の操作」をOFFにしてください。</p>', [{ n: 'OK', cls: 'primary' }]);
};
})();
