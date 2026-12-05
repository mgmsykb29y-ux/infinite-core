/* 大群の一掃：疾駆の斬撃 → 剣の嵐 → 吸い寄せ → 一刀両断 */
(function () {
const W = 720, H = 760, TAU = Math.PI * 2;
const R = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (k) => 1 - Math.pow(1 - clamp(k), 3);
const COL = ['#ff4fb0', '#ffd45a', '#7ff4ff', '#c07bff', '#ffffff'];
let A, env, st;
/* にじむ光は一度だけ描いて使い回す（スマホで重くしない） */
const glows = new Map();
function glow(c, x, y, r, col, a = 1) {
  let g = glows.get(col);
  if (!g) { g = document.createElement('canvas'); g.width = g.height = 128; const k = g.getContext('2d'), q = k.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.18, col); q.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = q; k.fillRect(0, 0, 128, 128); glows.set(col, g); }
  const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = o;
}
const tints = new Map();
function silhouette(sp, key, col) {
  const k = key + col; let t = tints.get(k);
  if (!t) { t = document.createElement('canvas'); t.width = t.height = 200; const x = t.getContext('2d'); x.drawImage(sp, 0, 0, 200, 200); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, 200, 200); tints.set(k, t); }
  return t;
}
const small = new Map();
function sprite(def) { let s = small.get(def.id); if (!s) { s = document.createElement('canvas'); s.width = s.height = 240; s.getContext('2d').drawImage(A.sprite(def), 0, 0, 240, 240); small.set(def.id, s); } return s; }

function reset(e) {
  A = window.ART; env = e;
  st = { t: 0, foes: [], halves: [], cuts: [], waves: [], sparks: [], shards: [], pillars: [], hero: { x: 150, y: 520, fx: 150, fy: 520, tx: 150, ty: 520, m: 1, d: .1, face: 1 }, trail: [], flash: 0, fcol: '#fff', shake: 0, stop: 0, zoom: 0, next: .0, blade: 0, wave: 0, phase: '', final: null, boom: false, snd: 0 };
}
const snd = (n, ...a) => env.snd(n, ...a);
function addFoe(x, y, o = {}) { const def = pick(env.defs), f = { def, x, y, sx: x, sy: y, s: R(125, 190), r: R(-.2, .2), age: 0, mark: 0, ang: 0, ...o }; st.foes.push(f); return f; }
function flash(col, a) { st.flash = Math.max(st.flash, a); st.fcol = col; }
const light = () => !!(window.UIK && window.UIK.game && window.UIK.game.s.settings.light);
function spark(x, y, col, n, v = 700, len = 1) { if (light()) n = Math.ceil(n * .3); for (let i = 0; i < n && st.sparks.length < 520; i++) { const a = R(0, TAU), s = R(v * .25, v); st.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, d: R(.22, .6), c: i % 4 ? col : '#fff', w: R(2, 5), len }); } }
function shard(x, y) { if (st.shards.length < (light() ? 40 : 190)) st.shards.push({ x, y, vx: R(-260, 260), vy: R(-520, -160), s: R(6, 13), r: R(0, 3), vr: R(-9, 9), c: Math.random() < .12 ? '#ff6ad5' : Math.random() < .55 ? '#ffd45a' : '#7ff4ff', rest: false, floor: R(0, 1) }); }
/* 敵を、斬った角度で真っ二つにする */
function split(f, ang, col = '#ff4fb0', force = 1) {
  const i = st.foes.indexOf(f); if (i >= 0) st.foes.splice(i, 1);
  const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
  for (const side of [1, -1]) if (st.halves.length < 90) st.halves.push({ def: f.def, x: f.x, y: f.y, s: f.s, r: f.r, ang, side, vx: nx * side * R(90, 240) * force + R(-70, 70), vy: ny * side * R(90, 240) * force - R(40, 190), vr: side * R(.8, 3.5), t: 0, d: R(.45, .8) });
  spark(f.x, f.y, col, 9, 720 * force); glow0.push({ x: f.x, y: f.y, c: col, t: 0 });
  shard(f.x, f.y); if (Math.random() < .5) shard(f.x, f.y);
}
let glow0 = [];
function cut(x1, y1, x2, y2, col, w = 26, d = .34) { st.cuts.push({ x1, y1, x2, y2, c: col, w, t: 0, d }); }
function dashTo(x, y, d = .09) { const h = st.hero; h.fx = h.x; h.fy = h.y; h.tx = x; h.ty = y; h.m = 0; h.d = d; if (Math.abs(x - h.x) > 20) h.face = x > h.x ? 1 : -1; }

function phaseOf(k) { return k < .09 ? 'intro' : k < .39 ? 'dash' : k < .66 ? 'storm' : k < .85 ? 'gather' : 'final'; }
function update(dt, k) {
  const h = st.hero, ph = phaseOf(k);
  if (ph !== st.phase) {
    st.phase = ph; st.next = 0;
    if (ph === 'storm') { dashTo(360, 430, .16); flash('#c07bff', .8); snd('gakiin', .8); st.shake = 24; for (const f of st.foes.slice()) split(f, R(-1, 1), '#c07bff'); }
    if (ph === 'gather') { dashTo(130, 520, .2); flash('#7ff4ff', .6); snd('gather'); }
    if (ph === 'final') { st.final = { t: 0, done: false }; for (let i = st.foes.length; i < 30; i++) addFoe(450 + R(-190, 190), 330 + R(-190, 170), { s: R(90, 160) }); snd('draw'); }
  }
  if (ph === 'dash') {
    if ((st.next -= dt) <= 0) {
      st.next = .36; const left = h.x < 360, y1 = R(310, 570), y2 = R(310, 570), x1 = left ? 90 : 630, x2 = left ? 630 : 90, a = Math.atan2(y2 - y1, x2 - x1), col = pick(COL.slice(0, 4)), group = [];
      for (let i = 0; i < 6; i++) { const q = .14 + i * .145; group.push(addFoe(x1 + (x2 - x1) * q + R(-24, 24), y1 + (y2 - y1) * q + R(-90, 34), { s: R(130, 185) })); }
      st.pending = { t: .2, group, a, col, x1, y1, x2, y2 };
      h.x = x1; h.y = y1; dashTo(x2, y2, .085); cut(x1 - (x2 - x1) * .2, y1 - (y2 - y1) * .2, x2 + (x2 - x1) * .2, y2 + (y2 - y1) * .2, col, 30, .4); st.shake = Math.max(st.shake, 10); snd('slash', st.snd++);
    }
  }
  if (st.pending) { const p = st.pending; for (const f of p.group) f.mark += dt; if ((p.t -= dt) <= 0) { st.pending = null; for (const f of p.group) if (st.foes.includes(f)) split(f, p.a, p.col, 1.15); flash(p.col, .38); st.stop = .06; st.shake = 22; st.zoom = .7; snd('gakin', st.snd++); } }
  if (ph === 'storm') {
    st.blade += dt;
    if ((st.next -= dt) <= 0) { st.next = .065; const a = R(0, TAU); addFoe(360 + Math.cos(a) * 520, 400 + Math.sin(a) * 460, { vin: R(620, 900) }); }
    for (const f of st.foes.slice()) { if (!f.vin) continue; const dx = 360 - f.x, dy = 410 - f.y, d = Math.hypot(dx, dy); f.x += dx / d * f.vin * dt; f.y += dy / d * f.vin * dt; if (d < R(200, 285)) split(f, Math.atan2(dy, dx) + Math.PI / 2 + R(-.4, .4), pick(['#c07bff', '#ff4fb0', '#7ff4ff']), 1.2); }
    if ((st.wave -= dt) <= 0) { st.wave = .52; const a = R(0, TAU), col = pick(COL.slice(0, 4)); st.waves.push({ a, t: 0, d: .42, c: col }); cut(360 - Math.cos(a) * 460, 410 - Math.sin(a) * 460, 360 + Math.cos(a) * 460, 410 + Math.sin(a) * 460, col, 20, .26); st.shake = Math.max(st.shake, 14); snd('gakin', st.snd++); }
  }
  if (ph === 'gather') {
    if ((st.next -= dt) <= 0 && st.foes.length < 34) { st.next = .05; const a = R(0, TAU); addFoe(450 + Math.cos(a) * 520, 330 + Math.sin(a) * 480, { orbit: a, rad: 500, target: R(15, 175) }); }
    for (const f of st.foes) { if (f.orbit === undefined) continue; f.rad += (f.target - f.rad) * Math.min(1, dt * 3.4); f.orbit += dt * (1.2 + 240 / (f.rad + 40)); f.x = 450 + Math.cos(f.orbit) * f.rad; f.y = 330 + Math.sin(f.orbit) * f.rad * .82; f.r += dt * 2.4; }
    st.shake = Math.max(st.shake, 3 + (k - .66) * 55);
  }
  if (ph === 'final' && st.final) {
    const f = st.final; f.t += dt;
    if (!f.done && f.t > .52) {
      f.done = true; flash('#fff', 1); st.shake = 46; st.zoom = 1.4; snd('annihilate');
      for (const x of st.foes.slice()) split(x, -.6, pick(COL), 2.3);
      for (let i = 0; i < 90; i++) shard(450 + R(-150, 150), 330 + R(-120, 120));
      spark(450, 330, '#ffd45a', 190, 1500, 1.6);
      for (let i = 0; i < 6; i++) st.pillars.push({ x: 60 + i * 124 + R(-25, 25), t: -i * .045, d: .8, c: pick(COL.slice(0, 4)) });
      st.waves.push({ ring: 1, t: 0, d: .7, c: '#fff' }, { ring: 1, t: -.12, d: .8, c: '#ff4fb0' });
    }
  }
  h.m = Math.min(1, h.m + dt / h.d); const q = ease(h.m); h.x = h.fx + (h.tx - h.fx) * q; h.y = h.fy + (h.ty - h.fy) * q;
  if (h.m < 1 || Math.random() < dt * 5) st.trail.push({ x: h.x, y: h.y, face: h.face, t: 0 });
}

function background(c, k, ph) {
  const g = c.createLinearGradient(0, 0, 0, H); const top = ph === 'storm' ? '#1c0636' : ph === 'gather' ? '#021a2c' : '#26031c';
  g.addColorStop(0, '#05010a'); g.addColorStop(.55, top); g.addColorStop(1, '#050008'); c.fillStyle = g; c.fillRect(-80, -80, W + 160, H + 160);
  c.save(); c.globalCompositeOperation = 'lighter';
  const cx = ph === 'gather' || ph === 'final' ? 450 : 360, cy = ph === 'gather' || ph === 'final' ? 330 : 400;
  glow(c, cx, cy, 430, ph === 'storm' ? '#7a1cff' : ph === 'gather' ? '#0a8cc0' : '#c0106a', .55 + .12 * Math.sin(st.t * 18));
  /* 放射する集中線 */
  for (let i = 0; i < 46; i++) { const a = i * TAU / 46 + st.t * (ph === 'gather' ? .9 : .15), p = (st.t * (ph === 'gather' ? -1.6 : 2.3) + i * .37) % 1, u = p < 0 ? p + 1 : p, r0 = 130 + u * 430, r1 = r0 + 60 + (i % 5) * 28; c.strokeStyle = i % 3 ? '#ff4fb0' : '#ffd45a'; c.globalAlpha = .1 + .22 * u; c.lineWidth = 1.5 + (i % 4); c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.stroke(); }
  /* 足元の魔法陣 */
  c.globalAlpha = .6; c.translate(360, 640); c.scale(1, .28);
  for (const [r, n, sp, col] of [[340, 24, .5, '#ff4fb0'], [260, 6, -.9, '#c07bff'], [170, 12, 1.6, '#ffd45a']]) { c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= n; i++) { const a = st.t * sp + i * TAU / n * (n === 6 ? 2 : 1), rr = i % 2 || n === 6 ? r : r - 62; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } c.stroke(); }
  c.restore();
}
function foe(c, f, white) {
  const sp = sprite(f.def); c.save(); c.translate(f.x, f.y); c.rotate(f.r); const born = ease(f.age / .12), s = f.s * (1.5 - .5 * born); c.globalAlpha *= born;
  if (white) { c.drawImage(silhouette(sp, f.def.id, '#ff1f6a'), -s / 2 - 11, -s / 2 + 5, s, s); c.drawImage(silhouette(sp, f.def.id, '#2fd8ff'), -s / 2 + 8, -s / 2 - 4, s, s); c.drawImage(silhouette(sp, f.def.id, '#fff0fa'), -s / 2, -s / 2, s, s); c.globalAlpha *= .3; c.drawImage(sp, -s / 2, -s / 2, s, s); }
  else { const sh = silhouette(sp, f.def.id, '#ff2f8f'); c.globalAlpha *= .55; c.drawImage(sh, -s / 2 - 7, -s / 2, s, s); c.globalAlpha /= .55; c.drawImage(sp, -s / 2, -s / 2, s, s); if (f.mark > 0 && Math.floor(st.t * 30) % 2) c.drawImage(silhouette(sp, f.def.id, '#ffffff'), -s / 2, -s / 2, s, s); }
  c.restore();
}
function half(c, h) {
  const a = 1 - Math.pow(h.t / h.d, 2); c.save(); c.globalAlpha = Math.max(0, a); c.translate(h.x, h.y); c.rotate(h.vr * h.t);
  c.rotate(h.ang); c.beginPath(); c.rect(-h.s, h.side > 0 ? 0 : -h.s, h.s * 2, h.s); c.clip(); c.rotate(-h.ang + h.r);
  const sp = sprite(h.def); c.drawImage(h.t < .07 ? silhouette(sp, h.def.id, '#ffffff') : sp, -h.s / 2, -h.s / 2, h.s, h.s);
  c.restore();
  /* 断面の光 */
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, 1 - h.t / .3); c.translate(h.x, h.y); c.rotate(h.vr * h.t + h.ang); c.fillStyle = '#ffd6f2'; c.fillRect(-h.s * .38, -2.5, h.s * .76, 5); c.restore();
}
function blade(c, x, y, a, len, col, alpha = 1) {
  c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha *= alpha; glow(c, 0, 0, len * .55, col, .55);
  c.fillStyle = col; c.beginPath(); c.moveTo(len * .62, 0); c.lineTo(len * .2, -11); c.lineTo(-len * .38, -6); c.lineTo(-len * .38, 6); c.lineTo(len * .2, 11); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(len * .58, 0); c.lineTo(len * .12, -3.5); c.lineTo(-len * .36, 0); c.lineTo(len * .12, 3.5); c.fill(); c.fillRect(-len * .42, -15, 6, 30); c.restore();
}
function drawHero(c, x, y, face, alpha, aura) {
  const s = env.state(); c.save(); c.translate(x, y); c.scale(face * .92, .92);
  if (aura) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 190 + aura * 120, '#ff2f9f', .35 + aura * .45); c.restore(); }
  c.globalAlpha = alpha; const ls = s.line ? window.CORE.lineStageOf(s) : 0, lunge = st.hero.m < 1 ? .15 : 0;
  if (alpha === 1) { A.lineage(c, s.line, ls, st.t, false); if (A.masoLook) A.masoLook(c, s, st.t, lunge, false); }
  A.hero(c, st.t, window.DATA.rankup(s.lv).i, lunge);
  if (alpha === 1) { A.lineage(c, s.line, ls, st.t, true); if (A.masoLook) A.masoLook(c, s, st.t, lunge, true); }
  c.restore();
}
let ghost = null;
function afterimages(c) {
  if (!ghost) { ghost = document.createElement('canvas'); ghost.width = ghost.height = 220; }
  const g = ghost.getContext('2d'); g.clearRect(0, 0, 220, 220); g.save(); g.translate(110, 110); g.scale(.5, .5); A.hero(g, st.t, window.DATA.rankup(env.state().lv).i, .15); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ff4fc8'; g.fillRect(-220, -220, 440, 440); g.restore();
  c.save(); c.globalCompositeOperation = 'lighter'; for (const t of st.trail) { c.globalAlpha = Math.max(0, .5 * (1 - t.t / .28)); c.save(); c.translate(t.x, t.y); c.scale(t.face, 1); c.drawImage(ghost, -202, -202, 404, 404); c.restore(); } c.restore();
}
function slashes(c, dt) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const s of st.cuts) {
    s.t += dt; const p = s.t / s.d; if (p >= 1) continue; const head = ease(p * 3.2), tail = ease(p * 1.5 - .3);
    const x1 = s.x1 + (s.x2 - s.x1) * tail, y1 = s.y1 + (s.y2 - s.y1) * tail, x2 = s.x1 + (s.x2 - s.x1) * head, y2 = s.y1 + (s.y2 - s.y1) * head;
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    for (const [w, col, al] of [[s.w * 2.4, s.c, .28], [s.w, s.c, .8], [s.w * .34, '#ffffff', 1]]) { const ww = w * (1 - p); c.globalAlpha = al * (1 - p * p); c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(mx + nx * ww, my + ny * ww); c.lineTo(x2, y2); c.lineTo(mx - nx * ww * .35, my - ny * ww * .35); c.fill(); }
    glow(c, x2, y2, 70 * (1 - p), s.c, .9);
  }
  st.cuts = st.cuts.filter((s) => s.t < s.d);
  c.restore();
}
function effects(c, dt) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const w of st.waves) {
    w.t += dt; if (w.t < 0 || w.t >= w.d) continue; const p = w.t / w.d, r = 60 + ease(p) * (w.ring ? 620 : 400);
    c.strokeStyle = w.c; c.globalAlpha = 1 - p;
    if (w.ring) { c.lineWidth = 46 * (1 - p) + 3; c.beginPath(); c.arc(450, 330, r, 0, TAU); c.stroke(); }
    else for (const [d, lw] of [[0, 38], [Math.PI, 38], [0, 11], [Math.PI, 11]]) { c.lineWidth = lw * (1 - p) + 2; c.strokeStyle = lw < 20 ? '#fff' : w.c; c.beginPath(); c.arc(360, 410, r, w.a + d - 1.05 + p * 2, w.a + d + 1.05 + p * 2); c.stroke(); }
  }
  st.waves = st.waves.filter((w) => w.t < w.d);
  for (const p of st.pillars) { p.t += dt; if (p.t < 0 || p.t >= p.d) continue; const q = p.t / p.d, wd = 70 * (1 - q) * ease(q * 7); const g = c.createLinearGradient(p.x - wd, 0, p.x + wd, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.35, p.c); g.addColorStop(.5, '#fff'); g.addColorStop(.65, p.c); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 1 - q * q; c.fillStyle = g; c.fillRect(p.x - wd, -80, wd * 2, H + 100); glow(c, p.x, 650, 130 * (1 - q), p.c, 1); }
  st.pillars = st.pillars.filter((p) => p.t < p.d);
  for (const g of glow0) { g.t += dt; c.globalAlpha = 1; glow(c, g.x, g.y, 60 + g.t * 480, g.c, Math.max(0, 1 - g.t / .24)); }
  glow0 = glow0.filter((g) => g.t < .24).slice(-24);
  for (const s of st.sparks) { s.t += dt; s.vx *= Math.pow(.06, dt); s.vy = s.vy * Math.pow(.06, dt) + 520 * dt; s.x += s.vx * dt; s.y += s.vy * dt; c.globalAlpha = Math.max(0, 1 - s.t / s.d); c.strokeStyle = s.c; c.lineWidth = s.w; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * .045 * s.len, s.y - s.vy * .045 * s.len); c.stroke(); }
  st.sparks = st.sparks.filter((s) => s.t < s.d);
  c.restore();
}
/* 戦利品の結晶。大物との戦いの間も足元に残る */
function pile(c, dt) {
  if (!st) return;
  const n = st.shards.length;
  for (const s of st.shards) {
    if (!s.rest) { s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; const fl = H - 14 - s.floor * Math.min(1, n / 190) * 74 * Math.max(0, 1 - Math.abs(s.x - W / 2) / (W / 2)); if (s.y > fl && s.vy > 0) { s.y = fl; s.rest = true; s.x = Math.max(10, Math.min(W - 10, s.x)); s.r = R(-.5, .5); } }
    c.save(); c.translate(s.x, s.y); c.rotate(s.r); c.fillStyle = s.c; c.beginPath(); c.moveTo(0, -s.s * 1.5); c.lineTo(s.s * .8, 0); c.lineTo(0, s.s * 1.1); c.lineTo(-s.s * .8, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.moveTo(0, -s.s * 1.5); c.lineTo(0, 0); c.lineTo(-s.s * .8, 0); c.fill(); c.restore();
  }
  c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i += 9) { const s = st.shards[i]; glow(c, s.x, s.y, 22 + 12 * Math.sin(st.t * 6 + i), s.c, .55); } c.restore();
}
function cutin(c, k) {
  const p = k / .09; if (p >= 1) return;
  c.save(); c.translate(360, 330); c.rotate(-.13);
  const open = ease(p * 4) * (1 - ease((p - .78) * 4.5)), slide = (1 - ease(p * 3.5)) * 800;
  c.fillStyle = '#000'; c.fillRect(-520, -92 * open, 1040, 184 * open);
  c.fillStyle = '#ff2f9f'; c.fillRect(-520 - slide, -104 * open, 1040, 12 * open); c.fillRect(-520 + slide, 92 * open, 1040, 12 * open);
  c.beginPath(); c.rect(-520, -92 * open, 1040, 184 * open); c.clip();
  c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? 'rgba(255,60,160,.5)' : 'rgba(255,212,90,.4)'; const x = 520 - ((st.t * (1900 + (i % 5) * 380) + i * 211) % 1100); c.fillRect(x, -88 + i * 7, 190, 2 + i % 3); } c.globalCompositeOperation = 'source-over';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 128px serif'; c.lineJoin = 'round'; c.lineWidth = 18; c.strokeStyle = '#5a0038'; c.strokeText('魔核暴走', slide * .6, 4); const g = c.createLinearGradient(0, -60, 0, 60); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#ffd45a'); g.addColorStop(1, '#ff4fb0'); c.fillStyle = g; c.fillText('魔核暴走', slide * .6, 4);
  c.restore();
}
function draw(c, rdt, k) {
  let dt = rdt; if (st.stop > 0) { st.stop -= rdt; dt = rdt * .08; }
  const ph0 = phaseOf(k), fin = st.final;
  if (fin && fin.t < .52 && ph0 === 'final') dt = rdt * .12; /* 抜刀の瞬間は時が遅くなる */
  st.t += dt; update(ph0 === 'final' ? rdt : dt, k);
  for (const f of st.foes) { f.age += dt; }
  for (const h of st.halves) { h.t += dt; h.vy += 620 * dt; h.x += h.vx * dt; h.y += h.vy * dt; }
  st.halves = st.halves.filter((h) => h.t < h.d);
  for (const t of st.trail) t.t += rdt; st.trail = st.trail.filter((t) => t.t < .28).slice(-9);
  st.shake *= Math.pow(.006, rdt); st.zoom = Math.max(0, st.zoom - rdt * 3.4); st.flash = Math.max(0, st.flash - rdt * 3.6);
  const ph = st.phase, hold = ph === 'final' && fin && !fin.done;
  c.save();
  const z = 1 + st.zoom * .09 + (ph === 'gather' ? (k - .66) * .5 : 0); c.translate(360, 380); c.scale(z, z); const q = env.quake ? env.quake() : { shake: 1, flash: 1 }, sh = st.shake * q.shake; c.rotate((Math.random() - .5) * sh * .0016); c.translate(-360 + R(-sh, sh) * .8, -380 + R(-sh, sh) * .8);
  background(c, k, ph);
  if (ph === 'gather') { c.save(); glow(c, 450, 330, 210, '#7ff4ff', .45); c.fillStyle = '#02000a'; c.beginPath(); c.arc(450, 330, 36 + (k - .66) * 330, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? '#c07bff' : '#7ff4ff'; c.lineWidth = 7 - i; c.beginPath(); const r = 60 + (k - .66) * 330 + i * 30; c.arc(450, 330, r, st.t * (7 - i) + i, st.t * (7 - i) + i + 3.6); c.stroke(); } c.restore(); }
  if (hold) { c.fillStyle = `rgba(0,0,6,${.88})`; c.fillRect(-80, -80, W + 160, H + 160); }
  for (const f of st.foes) foe(c, f, hold);
  for (const h of st.halves) half(c, h);
  afterimages(c);
  if (ph === 'storm') { c.save(); c.globalCompositeOperation = 'lighter'; const grow = ease(st.blade / .35); for (let ring = 0; ring < 2; ring++) { const n = ring ? 6 : 10, rr = (ring ? 150 : 250) * grow, sp = ring ? -9 : 6.4; for (let i = 0; i < n; i++) { const a = st.t * sp + i * TAU / n; for (let g = 3; g >= 0; g--) { const aa = a - g * .09 * Math.sign(sp); blade(c, 360 + Math.cos(aa) * rr, 410 + Math.sin(aa) * rr * .86, aa + Math.PI / 2 * Math.sign(sp), ring ? 92 : 125, ring ? '#ffd45a' : g ? '#c07bff' : '#ff4fb0', g ? .2 : 1); } } } c.restore(); }
  const charge = ph === 'gather' ? clamp((k - .66) / .19) : hold ? 1 : 0;
  drawHero(c, st.hero.x, st.hero.y, st.hero.face, 1, ph === 'intro' ? clamp(k / .09) : charge || .15);
  if (charge) { c.save(); c.globalCompositeOperation = 'lighter'; blade(c, st.hero.x + 40, st.hero.y - 130, -1.05, 150 + charge * 230, '#ff4fb0', .9); for (let i = 0; i < 14; i++) { const a = R(0, TAU), r = R(80, 230); c.strokeStyle = '#ffd6f2'; c.globalAlpha = R(.2, .8); c.lineWidth = R(1, 4); c.beginPath(); c.moveTo(st.hero.x + Math.cos(a) * r, st.hero.y - 40 + Math.sin(a) * r); c.lineTo(st.hero.x + Math.cos(a) * r * .5, st.hero.y - 40 + Math.sin(a) * r * .5); c.stroke(); } c.restore(); }
  slashes(c, hold ? 0 : dt);
  effects(c, dt);
  /* 一刀両断：画面を斜めに断つ一線 */
  if (ph === 'final' && fin) {
    const t = fin.t;
    if (t > .12) { c.save(); c.globalCompositeOperation = 'lighter'; const q = ease((t - .12) / .09), fade = t < .52 ? 1 : Math.max(0, 1 - (t - .52) / .55), wd = t < .52 ? 5 : 105 * fade; c.translate(360, 380); c.rotate(-.6); for (const [m, col, al] of [[2.6, '#ff2f9f', .4], [1, '#ffd45a', .85], [.36, '#fff', 1]]) { c.globalAlpha = al * fade; c.fillStyle = col; c.beginPath(); c.moveTo(-640, 0); c.quadraticCurveTo(0, -wd * m - 2, -640 + 1280 * q, 0); c.quadraticCurveTo(0, wd * m + 2, -640, 0); c.fill(); } c.restore(); }
  }
  c.restore();
  pile(c, dt);
  if (ph === 'final' && fin && fin.done) {
    const q = fin.t - .52;
    if (q < .22) { /* 画面そのものがずれる */ const off = 34 * (1 - q / .22); const buf = st.buf || (st.buf = document.createElement('canvas')); buf.width = c.canvas.width; buf.height = c.canvas.height; buf.getContext('2d').drawImage(c.canvas, 0, 0); c.clearRect(0, 0, W, H); for (const side of [1, -1]) { c.save(); c.translate(360, 380); c.rotate(-.6); c.beginPath(); c.rect(-900, side > 0 ? 0 : -900, 1800, 900); c.clip(); c.translate(side * off, side * off * .3); c.rotate(.6); c.translate(-360, -380); c.drawImage(buf, 0, 0); c.restore(); } }
    if (q > .16) { const s = ease((q - .16) / .18); c.save(); c.translate(360, 300); c.scale(2.2 - 1.2 * s, 2.2 - 1.2 * s); c.rotate(-.08); c.globalAlpha = s; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 190px serif'; c.lineJoin = 'round'; c.lineWidth = 24; c.strokeStyle = '#2a0018'; c.strokeText('一掃', 0, 0); const g = c.createLinearGradient(0, -90, 0, 90); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#ffd45a'); g.addColorStop(1, '#ff2f6f'); c.fillStyle = g; c.fillText('一掃', 0, 0); c.restore(); }
  }
  cutin(c, k);
  if (st.flash > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(.9, st.flash) * (env.quake ? env.quake().flash : 1); c.fillStyle = st.fcol; c.fillRect(0, 0, W, H); c.restore(); }
  /* 画面の縁を締める */
  const v = c.createRadialGradient(360, 380, 270, 360, 380, 540); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.72)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
}
/* ---------- 参加操作（ui21 から呼ぶ） ---------- */
let run = null;
function kill(f, ang, col, force) { if (st.foes.includes(f)) { split(f, ang, col, force); return 1; } return 0; }
/* 群れの主を撃ち抜く */
function lordOn() { if (!st) return; st.lord = addFoe(500, 300, { s: 250 }); st.foes.pop(); st.lord.base = { x: 500, y: 300 }; st.lt = 0; for (let i = 0; i < 12; i++) addFoe(450 + R(-230, 230), 330 + R(-200, 190), { s: R(95, 140) }); }
function lordOff() { if (st) st.lord = null; }
function hold() { st.pending = null; st.next = Math.max(st.next, 1.3); }
function pierce(done) {
  if (!st || !st.lord) return;
  const l = st.lord, h = st.hero, x0 = h.x, y0 = h.y, a = Math.atan2(l.y - y0, l.x - x0); hold();
  for (let i = st.foes.length; i < 30; i++) { const b = R(0, TAU), r = R(120, 340); addFoe(l.x + Math.cos(b) * r, l.y + Math.sin(b) * r * .9, { s: R(85, 135) }); }
  run = { t: 0, x0, y0, x: l.x, y: l.y, a, done, n: 0, hit: false };
  cut(x0, y0, l.x + Math.cos(a) * 520, l.y + Math.sin(a) * 520, '#ffd45a', 90, .6); cut(x0, y0, l.x + Math.cos(a) * 520, l.y + Math.sin(a) * 520, '#ffffff', 28, .45);
  flash('#ffffff', .5); st.shake = 24; snd('slash', st.snd++);
}
function step(dt) {
  if (!st) return;
  if (st.lord) { const l = st.lord; st.lt += dt; l.age += dt; l.x = l.base.x + Math.sin(st.lt * 2.1) * 95; l.y = l.base.y + Math.sin(st.lt * 3.3) * 50; }
  if (!run) return; run.t += dt; const r = run, h = st.hero;
  hold(); {
    const q = Math.min(1, r.t / .16); h.x = h.fx = h.tx = r.x0 + (r.x + Math.cos(r.a) * 150 - r.x0) * q; h.y = h.fy = h.ty = r.y0 + (r.y + Math.sin(r.a) * 150 - r.y0) * q; h.m = 1;
    if (q < 1) st.trail.push({ x: h.x, y: h.y, face: h.face, t: 0 });
    if (!r.hit && r.t > .16) { r.hit = true; const l = st.lord; st.lord = null; if (l) { st.foes.push(l); split(l, r.a, '#ffd45a', 2.4); r.n++; } flash('#ffd45a', .8); st.shake = 46; st.zoom = 1.3; st.stop = .14; spark(r.x, r.y, '#ffd45a', 90, 1100, 1.4); st.waves.push({ ring: 1, t: 0, d: .6, c: '#ffd45a' }); snd('gakiin', 1.2); }
    /* 誘爆：主を中心に、輪が広がるように弾ける */
    if (r.hit) { const R0 = (r.t - .3) * 760; let k = 0; for (const f of st.foes.slice()) if (Math.hypot(f.x - r.x, f.y - r.y) < R0 && k < 4) { k++; r.n++; spark(f.x, f.y, '#ff8a3c', 16, 620, 1); st.pillars.push({ x: f.x, t: 0, d: .35, c: r.n % 2 ? '#ffd45a' : '#ff6a3c' }); split(f, Math.atan2(f.y - r.y, f.x - r.x), r.n % 2 ? '#ffd45a' : '#ff6a3c', 1.5); }
      if (k) { st.shake = Math.max(st.shake, 20); if (r.n % 6 < k) snd('boom', .6); } }
    if (r.t > 1.0) { const d = r.done, n = r.n; run = null; flash('#ffffff', .6); st.shake = 34; snd('boom', 1.1); d && d(n); }
  }
}
/* 魔竜巻：円を描くほど育つ ／ 魔矢：引き絞って放つ ／ 追い打ち */
function poke(x, y) { if (!st) return 0; for (let i = 0; i < 3; i++) addFoe(x + R(-80, 80), y + R(-70, 70), { s: R(80, 120) }); const a = R(-1, 1); cut(x - Math.cos(a) * 190, y - Math.sin(a) * 190, x + Math.cos(a) * 190, y + Math.sin(a) * 190, '#ffffff', 34, .3); let n = 0; for (const f of st.foes.slice()) if (Math.hypot(f.x - x, f.y - y) < 150) { n++; split(f, a, '#ff4fb0', 1.3); } flash('#ff4fb0', .18); st.shake = Math.max(st.shake, 10); snd('slash', st.snd++); return n; }
function twister(x, y, p, dir) { if (!st) return; if (!st.tw) { st.tw = { x, y, p, dir, a: 0, feed: 0, kill: 0, n: 0 }; flash('#7ff4ff', .35); snd('draw'); } Object.assign(st.tw, { tx: x, ty: y, p, dir }); }
function stepTwister(dt) {
  const w = st && st.tw; if (!w || !dt) return; w.x += (w.tx - w.x) * Math.min(1, dt * 9); w.y += (w.ty - w.y) * Math.min(1, dt * 9); w.a += dt * (5 + w.p * 14) * w.dir;
  const reach = 170 + w.p * 330; if ((w.feed -= dt) <= 0 && st.foes.length < 30) { w.feed = .11 - w.p * .06; const b = R(0, TAU); addFoe(w.x + Math.cos(b) * reach, w.y + Math.sin(b) * reach * .8, { s: R(80, 130) }); }
  for (const f of st.foes) { const dx = f.x - w.x, dy = f.y - w.y, d = Math.hypot(dx, dy); if (d > reach + 60) continue; delete f.orbit; delete f.vin; const a = Math.atan2(dy, dx) + dt * w.dir * (2.5 + w.p * 6), nd = Math.max(20, d - dt * (90 + w.p * 330)); f.x = w.x + Math.cos(a) * nd; f.y = w.y + Math.sin(a) * nd - dt * 60 * w.p; f.r += dt * 9 * w.dir; }
  if ((w.kill -= dt) <= 0) { const f = st.foes.find((q) => Math.hypot(q.x - w.x, q.y - w.y) < 75 + w.p * 60); if (f) { w.kill = .1 - w.p * .065; w.n++; split(f, w.a + 1.57, w.n % 2 ? '#7ff4ff' : '#d07bff', 1.5 + w.p); if (w.n % 4 === 0) snd('slash', st.snd++); } }
  st.shake = Math.max(st.shake, 3 + w.p * 15); st.pending = null; st.next = Math.max(st.next, .4);
}
function twisterEnd() {
  const w = st && st.tw; if (!w) return 0; st.tw = null; const list = st.foes.slice(); list.forEach((f, i) => split(f, i * 2.4, i % 2 ? '#7ff4ff' : '#d07bff', 1.8 + w.p));
  flash('#bff8ff', .45 + w.p * .45); st.shake = 20 + w.p * 34; st.zoom = .6 + w.p * .8; spark(w.x, w.y, '#7ff4ff', 50 + w.p * 110, 800 + w.p * 700, 1.4); st.waves.push({ ring: 1, t: 0, d: .6, c: '#7ff4ff' }, { ring: 1, t: -.1, d: .7, c: '#d07bff' }); for (let i = 0; i < 3 + Math.round(w.p * 7); i++) st.pillars.push({ x: 60 + R(0, 600), t: -i * .03, d: .6, c: i % 2 ? '#7ff4ff' : '#d07bff' }); snd('boom', .7 + w.p * .4); if (w.p > .6) snd('gakiin', 1.1); return list.length;
}
function drawTwister(c) {
  const w = st && st.tw; if (!w) return; const h = 230 + w.p * 330, top = w.y - h * .72;
  c.save(); c.globalCompositeOperation = 'lighter'; glow(c, w.x, w.y, 110 + w.p * 170, '#7a3cff', .55); c.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const u = i / 11, y = top + (1 - u) * h, rx = 22 + u * (80 + w.p * 190), ox = Math.sin(w.a * .35 + i * .8) * 22 * (1 + w.p); for (let j = 0; j < 2; j++) { const a = w.a * (1.5 - u * .6) + i * .9 + j * Math.PI; for (const [wd, col, al] of [[13 + w.p * 9, i % 2 ? '#7ff4ff' : '#d07bff', .5], [3.5, '#ffffff', .85]]) { c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.ellipse(w.x + ox, y, rx, rx * .25, 0, a, a + 1.9 + w.p * .8); c.stroke(); } } }
  c.restore();
}
function arrow(a, p, done) {
  if (!st) return; const x0 = 360, y0 = 540; for (let i = st.foes.length; i < 24; i++) { const d = R(120, 600), s = R(-120, 120); addFoe(x0 + Math.cos(a) * d - Math.sin(a) * s, y0 + Math.sin(a) * d + Math.cos(a) * s, { s: R(80, 130) }); }
  hold(); st.arrow = { x0, y0, a, p, t: 0, n: 0, done }; flash('#ffffff', .4 + p * .3); st.shake = 18 + p * 20; snd('slash', st.snd++); snd('gakiin', .8 + p * .4);
}
function drawArrow(c, dt) {
  const w = st && st.arrow; if (!w) return; w.t += dt; const reach = Math.min(1, w.t / .2) * 1000, ux = Math.cos(w.a), uy = Math.sin(w.a); hold();
  let k = 0; for (const f of st.foes.slice()) { const dx = f.x - w.x0, dy = f.y - w.y0, al = dx * ux + dy * uy, off = Math.abs(-dx * uy + dy * ux); if (al < reach && off < 110 + w.p * 130 + Math.max(0, w.t - .3) * 900 && k < 5) { k++; w.n++; split(f, w.a + (-dx * uy + dy * ux > 0 ? 1.2 : -1.2), w.n % 2 ? '#ffd45a' : '#ff4fb0', 1.6 + w.p); } }
  const fade = 1 - Math.max(0, (w.t - .3) / .55); if (fade > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(w.x0, w.y0); c.rotate(w.a); for (const [wd, col, al] of [[150 + w.p * 150, '#7a1cff', .35], [70 + w.p * 80, '#ff4fb0', .7], [30 + w.p * 34, '#ffd45a', .95], [11 + w.p * 12, '#ffffff', 1]]) { const h = wd * fade; c.globalAlpha = al * fade; c.fillStyle = col; c.beginPath(); c.moveTo(-60, 0); c.quadraticCurveTo(reach * .7, -h, reach + 90, 0); c.quadraticCurveTo(reach * .7, h, -60, 0); c.fill(); } for (let i = 0; i < 3; i++) { const v = (w.t * 2.4 + i / 3) % 1; c.globalAlpha = fade * (1 - v); c.strokeStyle = '#fff'; c.lineWidth = 9 * (1 - v); c.beginPath(); c.ellipse(v * 620, 0, 20 + v * 40, 60 + v * 150 * (.5 + w.p), 0, 0, TAU); c.stroke(); } c.restore(); }
  if (w.t > .75) { st.arrow = null; st.zoom = .8 + w.p * .6; flash('#ffffff', .5); snd('boom', .8 + w.p * .4); w.done && w.done(w.n); }
}
/* 主の絵 */
function over(c) {
  if (!st) return; const l = st.lord, now = performance.now() / 1000;
  if (l) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, l.x, l.y, 190, '#ffb020', .75); c.strokeStyle = '#ffd45a'; c.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = now * 1.6 + i * TAU / 12; c.beginPath(); c.moveTo(l.x + Math.cos(a) * 135, l.y + Math.sin(a) * 135); c.lineTo(l.x + Math.cos(a) * 175, l.y + Math.sin(a) * 175); c.stroke(); } c.restore(); foe(c, l, false); c.save(); c.fillStyle = '#ffd45a'; c.strokeStyle = '#3a1c00'; c.lineWidth = 6; c.beginPath(); const y = l.y - l.s * .52; c.moveTo(l.x - 50, y); c.lineTo(l.x - 56, y - 52); c.lineTo(l.x - 24, y - 26); c.lineTo(l.x, y - 66); c.lineTo(l.x + 24, y - 26); c.lineTo(l.x + 56, y - 52); c.lineTo(l.x + 50, y); c.closePath(); c.stroke(); c.fill(); c.restore(); }
}
function boom(grade, done) {
  if (!st) return;
  const list = st.foes.slice(); for (let i = list.length; i < 12 + grade * 10; i++) list.push(addFoe(450 + R(-150, 150), 330 + R(-130, 140), { s: R(90, 160) }));
  list.forEach((f) => split(f, R(-3, 3), pick(COL), 1.4 + grade * .6));
  flash(grade === 2 ? '#ffffff' : '#7ff4ff', .55 + grade * .22); st.shake = 24 + grade * 16; st.zoom = .6 + grade * .45; st.stop = .05 + grade * .04;
  spark(450, 330, '#7ff4ff', 50 + grade * 80, 900 + grade * 320, 1.4); for (let i = 0; i < 30 + grade * 30; i++) shard(450 + R(-120, 120), 330 + R(-100, 100));
  st.waves.push({ ring: 1, t: 0, d: .6, c: '#7ff4ff' }); if (grade) st.waves.push({ ring: 1, t: -.1, d: .7, c: '#ff4fb0' });
  for (let i = 0; i < grade * 4; i++) st.pillars.push({ x: 70 + i * 82 + R(-20, 20), t: -i * .03, d: .75, c: pick(COL.slice(0, 4)) });
  snd('boom', .7 + grade * .25); if (grade) snd('gakiin', .9 + grade * .2); if (grade === 2) snd('annihilate');
  done && done(list.length);
}
{ const d0 = draw; draw = (c, dt, k) => { step(dt); stepTwister(dt); d0(c, dt, k); over(c); drawTwister(c); drawArrow(c, dt); }; const r0 = reset; reset = (e) => { run = null; r0(e); }; }
window.SWARM = { reset, draw, pile, phaseOf, lordOn, lordOff, pierce, poke, twister, twisterEnd, arrow, boom, get state() { return st; } };
})();
