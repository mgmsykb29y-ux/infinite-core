/* 物語の挿絵と、結末の一枚絵。外部の画像は使わず、すべて線と面で描く。
   挿絵は 320×150、結末の一枚絵は 320×420 の座標で描く */
(function (root) {
const TAU = Math.PI * 2;
let c, W = 320, H = 150, seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a, b) => a + rnd() * (b - a);

/* ---------- 下地 ---------- */
function fill(col) { c.fillStyle = col; c.fill(); }
function line(col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
function rect(x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function oval(x, y, rx, ry, col, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); if (col) fill(col); }
function poly(pts, col, close = true) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); if (close) c.closePath(); if (col) fill(col); }
function path(d, col) { c.beginPath(); d(c); if (col) fill(col); }
function grad(y0, y1, stops) { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function sky(...stops) { rect(0, 0, W, H, grad(0, H, stops)); }
function glow(x, y, r, col, a = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; rect(x - r, y - r, r * 2, r * 2, g); c.restore(); }
function stars(n, y1 = H * .7, col = '#e8f0ff') { for (let i = 0; i < n; i++) { c.globalAlpha = R(.25, .95); oval(R(0, W), R(0, y1), R(.3, 1.1), R(.3, 1.1), col); } c.globalAlpha = 1; }
function moon(x, y, r, dark) { glow(x, y, r * 4, '#c8d8ff', .35); oval(x, y, r, r, '#eef3ff'); if (dark) oval(x + r * .45, y - r * .2, r * .9, r * .9, dark); }
function ridge(y, amp, col, step = 20) { const p = [[-5, H + 5], [-5, y]]; for (let x = 0; x <= W + step; x += step) p.push([x, y - R(0, amp)]); p.push([W + 5, H + 5]); poly(p, col); }
function hill(y, h, col) { path(() => { c.moveTo(-5, H + 5); c.lineTo(-5, y); c.quadraticCurveTo(W * .35, y - h, W * .65, y - h * .3); c.quadraticCurveTo(W * .85, y + h * .2, W + 5, y - h * .5); c.lineTo(W + 5, H + 5); }, col); }
function grass(x0, x1, y, n, col, len = 7) { c.beginPath(); for (let i = 0; i < n; i++) { const x = R(x0, x1), l = R(len * .4, len); c.moveTo(x, y + R(0, 6)); c.quadraticCurveTo(x + R(-2, 2), y - l * .6, x + R(-4, 4), y - l); } line(col, .8); }
function motes(n, col, y0 = 0, y1 = H) { for (let i = 0; i < n; i++) { c.globalAlpha = R(.2, .8); oval(R(0, W), R(y0, y1), R(.5, 1.6), R(.5, 1.6), col); } c.globalAlpha = 1; }

/* ---------- 人と物 ---------- */
function crystal(x, y, s) { glow(x, y, s * 6, '#c060ff', .8); poly([[x, y - s * 1.6], [x + s, y], [x, y + s * 1.6], [x - s, y]], '#1a0826'); line('#e0a8ff', s * .3); }
/* 主人公：外套の後ろ姿に近い影。s=大きさ */
function hero(x, y, s = 1, o = {}) {
  const body = o.body || '#0b0a16', rim = o.rim || '#9fb4ff';
  c.save(); c.translate(x, y); c.scale(s * (o.flip ? -1 : 1), s);
  if (o.pose === 'lie') {
    path(() => { c.moveTo(-26, 0); c.quadraticCurveTo(-14, -11, 6, -9); c.quadraticCurveTo(18, -8, 24, -1); c.lineTo(24, 2); c.lineTo(-26, 2); }, body); line(rim, .7);
    oval(-27, -5, 6, 5.5, body); line(rim, .7);
  } else {
    const k = o.pose === 'kneel' || o.pose === 'sit' ? .68 : 1;
    path(() => { c.moveTo(-8, -35 * k); c.quadraticCurveTo(-12, -20 * k, -15, 0); c.lineTo(-4, -3); c.lineTo(2, 1); c.lineTo(13, 0); c.quadraticCurveTo(12, -20 * k, 8, -35 * k); c.quadraticCurveTo(0, -40 * k, -8, -35 * k); }, body); line(rim, .7);
    oval(0, -43 * k, 6.2, 6.6, body); line(rim, .7);
    path(() => { c.moveTo(-6.5, -44 * k); c.quadraticCurveTo(-2, -54 * k, 7, -47 * k); c.lineTo(3, -47 * k); c.quadraticCurveTo(-2, -45 * k, -6.5, -40 * k); }, body); line(rim, .5);
  }
  c.restore();
  if (o.core !== false) { const dy = o.pose === 'lie' ? -6 : o.pose ? -18 : -27; crystal(x + (o.pose === 'lie' ? -10 : 0) * s, y + dy * s, 1.8 * s); }
}
/* ユナ：肩までの髪と、長い裾。手帳を持つ */
function yuna(x, y, s = 1, o = {}) {
  const body = o.body || '#3a1a2a', rim = o.rim || '#ffd2b4', sit = o.pose ? .66 : 1;
  c.save(); c.translate(x, y); c.scale(s * (o.flip ? -1 : 1), s);
  path(() => { c.moveTo(-5, -31 * sit); c.quadraticCurveTo(-7, -17 * sit, o.pose ? -17 : -12, 0); c.quadraticCurveTo(0, 3, o.pose ? 17 : 12, 0); c.quadraticCurveTo(7, -17 * sit, 5, -31 * sit); }, body); line(rim, .7);
  oval(0, -37 * sit, 5.6, 6, '#e9c4ac');
  path(() => { c.moveTo(-7.5, -30 * sit); c.quadraticCurveTo(-10, -46 * sit, 0, -45 * sit); c.quadraticCurveTo(10, -46 * sit, 7.5, -30 * sit); c.quadraticCurveTo(5.5, -35 * sit, 5, -40 * sit); c.quadraticCurveTo(-1, -37 * sit, -5, -40 * sit); c.quadraticCurveTo(-5.5, -35 * sit, -7.5, -30 * sit); }, '#2a1410'); line(rim, .5);
  if (o.book !== false) { poly([[3, -23 * sit], [14, -26 * sit], [15, -18 * sit], [4, -15 * sit]], '#efe0bc'); line('#7a5a38', .8); }
  c.restore();
}
function bell(x, y, s = 1, from) {
  if (from) { c.beginPath(); c.moveTo(from[0], from[1]); c.quadraticCurveTo((from[0] + x) / 2 + 3, (from[1] + y) / 2 + 4, x, y - 6 * s); line('#e07a6a', Math.max(.7, s * .8)); }
  glow(x, y, s * 14, '#ffe6a0', .28);
  path(() => { c.moveTo(x - 6 * s, y + 5 * s); c.quadraticCurveTo(x - 6 * s, y - 7 * s, x, y - 7 * s); c.quadraticCurveTo(x + 6 * s, y - 7 * s, x + 6 * s, y + 5 * s); }, grad(y - 7 * s, y + 5 * s, ['#fff0b8', '#b07a28'])); line('#5a3a10', .6);
  rect(x - 7 * s, y + 4.4 * s, 14 * s, 1.8 * s, '#c8922e'); oval(x, y + 8 * s, 1.8 * s, 1.8 * s, '#5a3a10');
}
function rings(x, y, n, r0, step, col) { for (let i = 0; i < n; i++) { c.globalAlpha = .7 * (1 - i / n); c.beginPath(); c.arc(x, y, r0 + i * step, 0, TAU); line(col, 1); } c.globalAlpha = 1; }
function page(x, y, w, h, rot, rows = 6, ink = '#5a4630') {
  c.save(); c.translate(x, y); c.rotate(rot); rect(-w / 2, -h / 2, w, h, '#efe2c0'); c.strokeStyle = '#8a7048'; c.lineWidth = .6; c.strokeRect(-w / 2, -h / 2, w, h);
  for (let i = 0; i < rows; i++) { const yy = -h / 2 + (h / (rows + 1)) * (i + 1); c.beginPath(); let px = -w / 2 + 3; c.moveTo(px, yy); const end = w / 2 - 3 - R(0, w * .35); while (px < end) { px += R(1.5, 3.5); c.lineTo(px, yy + R(-1.1, 1.1)); } line(ink, .55); }
  c.restore();
}
function tree(x, y, s, col = '#0a1410') { c.save(); c.translate(x, y); c.scale(s, s); poly([[-3, 0], [-1.5, -30], [1.5, -30], [3, 0]], col); for (const [dx, dy, r] of [[0, -40, 15], [-11, -31, 10], [11, -32, 11], [2, -52, 10]]) oval(dx, dy, r, r * .85, col); c.restore(); }
function well(x, y, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); rect(-11, -12, 22, 12, '#4a4652'); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-11, -4 * i); c.lineTo(11, -4 * i); line('#23202a', .6); } oval(0, -12, 11, 3, '#0a0810'); line('#8a869a', 1); poly([[-12, -12], [-12, -28], [-9, -28], [-9, -12]], '#3a2a1c'); poly([[12, -12], [12, -28], [9, -28], [9, -12]], '#3a2a1c'); poly([[-16, -27], [0, -36], [16, -27]], '#4a2a20'); c.restore(); }
function throne(x, y, s, col = '#14101e', rim = '#8a70c0') { c.save(); c.translate(x, y); c.scale(s, s); poly([[-22, 0], [-18, -20], [-16, -62], [-9, -52], [0, -74], [9, -52], [16, -62], [18, -20], [22, 0]], col); line(rim, .8); rect(-24, -22, 48, 5, col); c.strokeStyle = rim; c.lineWidth = .6; c.strokeRect(-24, -22, 48, 5); rect(-25, -34, 6, 14, col); rect(19, -34, 6, 14, col); c.restore(); }
function egg(x, y, rx, ry, glowCol = '#ffcf90') { glow(x, y, ry * 2.2, glowCol, .4); path(() => { c.moveTo(x, y - ry); c.bezierCurveTo(x + rx * .9, y - ry, x + rx * 1.15, y + ry, x, y + ry); c.bezierCurveTo(x - rx * 1.15, y + ry, x - rx * .9, y - ry, x, y - ry); }, grad(y - ry, y + ry, ['#fff2dc', '#c89870', '#4a2c3a'])); c.beginPath(); let px = x - rx * .35, py = y - ry * .75; c.moveTo(px, py); for (let i = 0; i < 6; i++) { px += R(-5, 8); py += R(3, ry * .22); c.lineTo(px, py); } line('#3a1820', 1.1); }
function rift(x, y, h, col = '#b0f0ff') { const L = [], Rr = []; for (let i = 0; i <= 10; i++) { const t = i / 10, w = Math.sin(t * Math.PI) * h * .13 + .3, j = R(-4, 4); L.push([x - w + j, y - h / 2 + h * t]); Rr.unshift([x + w + j + R(-2, 2), y - h / 2 + h * t]); } glow(x, y, h * .8, col, .55); poly([...L, ...Rr], '#f4ffff'); line(col, 2.4); }
function thread(pts, col, w = .9) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i + 2 < pts.length; i += 3) c.bezierCurveTo(...pts[i], ...pts[i + 1], ...pts[i + 2]); line(col, w); }
/* 横たわる、あるいは立つ巨きな影 */
function stone(x, y, w, h, col, rim) { path(() => { c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h + w / 2); c.arc(x, y - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y); }, col); if (rim) line(rim, .7); }
function dragon(x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  /* 背の翼：卵を覆うように */
  path(() => { c.moveTo(34, -40); c.quadraticCurveTo(4, -86, -62, -60); c.quadraticCurveTo(-44, -52, -50, -34); c.quadraticCurveTo(-30, -44, -26, -26); c.quadraticCurveTo(-6, -42, 2, -22); c.quadraticCurveTo(18, -32, 34, -18); }, '#4a1618'); line('#ff8a60', 1);
  thread([[34, -40], [10, -64], [-26, -70], [-62, -60]], '#c04a3a', 1);
  /* 胴と首 */
  c.beginPath(); c.moveTo(-70, 16); c.bezierCurveTo(-30, 36, 40, 34, 52, 6); c.bezierCurveTo(60, -14, 46, -34, 34, -36); line('#2a0c14', 20); line('#6a2020', 15);
  c.beginPath(); c.moveTo(34, -36); c.bezierCurveTo(14, -40, 22, -66, 40, -62); line('#6a2020', 10);
  poly([[34, -70], [58, -64], [66, -56], [48, -54], [34, -58]], '#6a2020'); line('#ff8a60', .8);
  poly([[38, -68], [24, -84], [44, -70]], '#d8a878'); poly([[46, -68], [40, -86], [52, -68]], '#d8a878');
  oval(50, -63, 2.2, 1.6, '#ffe070'); glow(50, -63, 10, '#ffd040', .8);
  c.restore();
}

/* ---------- 場面ごとの絵 ---------- */
const S = {
  p() { sky('#050a20', '#14204a', '#2a1840'); stars(70, 90); moon(262, 30, 11, '#10183c'); ridge(104, 26, '#0e1430'); hill(122, 14, '#0c1c1c'); grass(0, 320, 132, 160, '#2c5048', 10); hero(128, 128, 1.35, { pose: 'lie' }); yuna(192, 131, 1.25, { pose: 'sit', flip: true }); motes(14, '#c8a0ff', 70, 130); },
  c1() { sky('#0a1a1c', '#1c3a2c', '#1a1430'); stars(30, 60); ridge(100, 22, '#102218'); tree(34, 118, 1.2); tree(66, 112, .8); hill(124, 10, '#0c1812'); well(262, 122, 1.25); yuna(152, 130, 1.4, { pose: 'sit' }); hero(98, 130, 1.3, {}); grass(0, 320, 136, 100, '#2c5a40'); page(186, 62, 20, 26, .2, 5); page(214, 46, 16, 21, -.25, 4); },
  y1() { sky('#141c22', '#22303a', '#14202c'); c.beginPath(); for (let i = 0; i < 130; i++) { const x = R(-20, 330), y = R(-10, 150); c.moveTo(x, y); c.lineTo(x - 4, y + 11); } line('#8ab0d055', .7); rect(0, 108, 320, 42, '#2a1c14'); rect(0, 108, 320, 3, '#6a4a30');
    for (let i = 4; i >= 0; i--) page(118 + i * 2, 118 - i * 3.2, 96, 24, -.03, i ? 0 : 3);
    for (const x of [92, 118, 144]) oval(x, 108, 1.8, 1.8, '#3a2a1c'); thread([[92, 108], [96, 84], [114, 132], [118, 108], [124, 80], [138, 130], [144, 108], [160, 66], [200, 70], [226, 92]], '#e0604c', 1.6); c.beginPath(); c.moveTo(214, 82); c.lineTo(262, 120); line('#d8dce8', 2.4); oval(218, 85.5, 1, 3, '#2a1c14', -.75); yuna(52, 108, 1.5, { pose: 'sit', book: false }); },
  c2() { sky('#1c0c0c', '#241420', '#101c34'); for (const x of [-1, 1]) { poly([[196 + x * 4, 16], [196 + x * 64, 34], [196 + x * 64, 128], [196 + x * 4, 128]], '#171220'); line('#6a5478', 1.2); } for (let i = 0; i < 5; i++) { oval(186, 40 + i * 20, 1.4, 1.4, '#9a80a8'); oval(206, 40 + i * 20, 1.4, 1.4, '#9a80a8'); }
    rect(0, 128, 320, 22, '#0c0810');
    /* 顔のところだけが白く抜けた肖像 */
    c.save(); c.translate(72, 62); c.rotate(-.06); rect(-31, -40, 62, 80, '#6a5030'); rect(-26, -35, 52, 70, '#2a2030'); path(() => { c.moveTo(-22, 35); c.quadraticCurveTo(-18, 6, 0, 6); c.quadraticCurveTo(18, 6, 22, 35); }, '#5a3a44'); oval(0, -10, 17, 20, '#3a2418'); glow(0, -8, 28, '#ffffff', .5); oval(0, -8, 11, 14, '#f6f4fa'); c.restore();
    hero(128, 132, 1.2, { pose: 'sit' }); yuna(250, 132, 1.25, { pose: 'sit', flip: true }); motes(20, '#ffffff', 20, 90); },
  c3() { sky('#100418', '#2a0c30', '#2a1020'); for (const x of [30, 74, 248, 292]) { rect(x - 8, 0, 16, 122, '#170a20'); rect(x - 8, 0, 3, 122, '#3a2048'); } rect(0, 120, 320, 30, '#0e0612'); poly([[110, 120], [210, 120], [196, 106], [124, 106]], '#22102a'); throne(160, 106, 1.15, '#1a0c24', '#b05ac0');
    c.save(); c.translate(102, 132); c.scale(1.25, 1.25); path(() => { c.moveTo(-34, 4); c.quadraticCurveTo(-18, -16, 14, -9); c.lineTo(36, 4); }, '#2a0a18'); line('#c04a6a', .8); oval(-30, -6, 7, 6.4, '#2a0a18'); line('#c04a6a', .8); poly([[-34, -10], [-44, -20], [-28, -13]], '#d8c0a8'); c.restore();
    poly([[134, 118], [139, 112], [144, 119], [138, 123]], '#6a6476'); line('#c8c4d8', .6); hero(224, 134, 1.45, { rim: '#d890ff' }); motes(22, '#ff80b0'); },
  y2() { sky('#6a3a18', '#38202c', '#1c1430'); ridge(88, 16, '#2a1824'); rect(0, 118, 320, 32, '#2a1a12');
    const stall = (x, w, col) => { rect(x - w / 2, 78, 3, 44, '#3a2416'); rect(x + w / 2 - 3, 78, 3, 44, '#3a2416'); rect(x - w / 2 - 4, 102, w + 8, 18, '#5a3a22'); for (let i = 0; i < 7; i++) { const sx = x - w / 2 - 8 + i * ((w + 16) / 7), sw = (w + 16) / 7; path(() => { c.moveTo(sx, 66); c.lineTo(sx + sw, 66); c.lineTo(sx + sw, 80); c.arc(sx + sw / 2, 80, sw / 2, 0, Math.PI); c.closePath(); }, i % 2 ? '#e8d8b8' : col); } for (let i = 0; i < 6; i++) oval(x - w / 2 + 6 + i * (w / 6), 99, 4, 4, ['#c8503c', '#d89a38', '#6a9a4a'][i % 3]); };
    stall(62, 70, '#a03a30'); stall(262, 76, '#2c6a6a'); bell(240, 90, .9, [240, 80]); bell(284, 92, .7, [284, 80]); yuna(178, 134, 1.4, { book: false, flip: true }); hero(136, 134, 1.35); oval(163, 110, 5, 5, '#d89a38'); oval(160, 108, 1.5, 1.5, '#fff2c8'); motes(24, '#ffd890', 20, 80); },
  c4() { sky('#03020c', '#14102c', '#3a1c30'); stars(90, 120); ridge(124, 12, '#140c1c'); egg(176, 68, 40, 54); rect(0, 132, 320, 18, '#0a060e'); hero(84, 136, .9, { rim: '#ffcf90' }); yuna(66, 137, .85, {}); motes(30, '#ffd8a8', 20, 120); },
  y3() { sky('#101830', '#2a2448', '#4a2c38'); stars(36, 70); hill(130, 20, '#101420'); c.beginPath(); c.moveTo(-6, 18); c.bezierCurveTo(70, 40, 150, 8, 236, 34); line('#140c0c', 9); c.beginPath(); c.moveTo(110, 22); c.quadraticCurveTo(140, 44, 150, 54); line('#140c0c', 3.4); for (let i = 0; i < 26; i++) oval(R(0, 240), R(6, 40), R(4, 9), R(2.5, 5), '#14221c', R(-1, 1)); bell(134, 92, 2, [128, 24]); bell(192, 102, 2, [190, 24]); thread([[134, 78], [150, 108], [178, 66], [192, 88]], '#e07a6a', .8); grass(0, 320, 136, 90, '#34485a'); },
  c5() { sky('#041424', '#143048', '#20103a'); stars(60, 100); for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-10, 24 + k * 16); c.bezierCurveTo(80, -6 + k * 22, 170, 66 + k * 8, 330, 14 + k * 20); c.globalAlpha = .22; line(['#60ffc0', '#60c8ff', '#b080ff'][k], 13); c.globalAlpha = 1; } rift(232, 54, 96); path(() => { c.moveTo(-5, 155); c.lineTo(-5, 122); c.quadraticCurveTo(90, 100, 190, 104); c.lineTo(202, 112); c.lineTo(186, 155); }, '#0c1420'); hero(174, 106, 1.15, { rim: '#b0f0ff' }); yuna(116, 114, 1.1, { book: false }); thread([[130, 94], [142, 86], [156, 98], [168, 86]], '#e07a6a', 1); bell(150, 94, .8); },
  c6() { sky('#0c0818', '#181028', '#2c1818'); stars(26, 60); oval(160, 106, 128, 34, '#1c1420'); oval(160, 104, 88, 22, '#2a1c24'); line('#7a5a50', 1);
    const seats = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU - Math.PI / 2; seats.push([160 + Math.cos(a) * 112, 102 + Math.sin(a) * 31, .5 + (Math.sin(a) + 1) * .17, i]); }
    seats.sort((a, b) => a[1] - b[1]); for (const [x, y, s, i] of seats) { throne(x, y, s, '#150f1e', i === 6 ? '#ff90c0' : '#a88a70'); if (i === 6) { hero(x, y - 5, s * .9, { pose: 'sit', rim: '#ff90c0' }); bell(x + 14, y - 14, .6); rings(x + 14, y - 14, 4, 8, 6, '#ffe6a0'); } } },
  c7() { sky('#201438', '#14183a', '#0c1c2c'); motes(60, '#a8c8ff'); const mem = (x, y, w, h, rot, kind) => { c.save(); c.translate(x, y); c.rotate(rot); glow(0, 0, w, '#8ab0ff', .25); rect(-w / 2, -h / 2, w, h, grad(-h / 2, h / 2, ['#4a6a9a', '#c89870'])); c.strokeStyle = '#e8e0ff'; c.lineWidth = 1; c.strokeRect(-w / 2, -h / 2, w, h); const f = '#241a30';
      if (kind === 0) { rect(-w / 2, h * .22, w, h * .28, '#3a6a8a'); oval(-3, 3, 4, 4, f); poly([[-9, 17], [-3, 5], [4, 12], [8, 18]], f); oval(7, 14, 2, 1, '#bfe8ff'); } else if (kind === 1) { for (const [dx, s] of [[-8, 1], [8, .72]]) { oval(dx, 12 - 18 * s, 4 * s, 4 * s, f); poly([[dx - 6 * s, h / 2], [dx, 14 - 14 * s], [dx + 6 * s, h / 2]], f); } c.beginPath(); c.moveTo(-5, 4); c.lineTo(5, 8); line(f, 1.4); } else { rect(-w * .34, 5, w * .68, 5, f); oval(-w * .22, 2, 4, 4, f); rect(-w * .14, 1, w * .36, 5, '#8a4a50'); oval(9, -10, 5, 5, '#f0e8d0'); } c.restore(); };
    mem(52, 52, 54, 44, -.14, 0); mem(262, 44, 58, 46, .12, 1); mem(232, 112, 46, 36, -.08, 2); hero(124, 128, 1.15, { pose: 'sit' }); poly([[132, 105], [146, 100], [160, 107], [147, 112]], '#efe2c0'); line('#7a5a38', .8); thread([[147, 101], [150, 74], [110, 60], [80, 54]], '#a8c8ff88', .8); },
  c8() { sky('#24160a', '#201820', '#0a1830'); const gear = (x, y, r, n, col) => { c.save(); c.translate(x, y); c.rotate(R(0, 1)); for (let i = 0; i < n; i++) { c.rotate(TAU / n); rect(-r * .09, -r * 1.18, r * .18, r * .26, col); } oval(0, 0, r, r, col); oval(0, 0, r * .55, r * .55, '#161018'); c.restore(); }; gear(34, 26, 34, 14, '#4a3418'); gear(296, 126, 44, 18, '#3a2a18'); gear(268, 14, 18, 10, '#5a421e');
    page(126, 80, 82, 104, -.07, 11); page(208, 78, 82, 104, .07, 5); c.beginPath(); c.moveTo(168, 28); c.lineTo(166, 132); line('#7a5a38', 1.4); bell(250, 70, 1.5, [286, 40]); rings(250, 70, 5, 16, 9, '#ffe6a0'); },
  y4() { sky('#0a140e', '#182820', '#2c2410'); stars(40, 80); rift(262, 34, 54, '#8ad8d0'); ridge(104, 14, '#0e1810'); poly([[30, 62], [84, 34], [138, 62]], '#1c120c'); rect(40, 62, 88, 58, '#2a1c12'); rect(52, 74, 30, 32, '#0e0a08'); rect(98, 74, 18, 18, '#0e0a08'); rect(24, 110, 150, 6, '#6a4a2c'); rect(0, 128, 320, 22, '#0c100a'); yuna(142, 110, 1.15, { pose: 'sit', book: false }); bell(168, 90, 1.1, [151, 94]); rings(168, 90, 4, 12, 9, '#ffe6a0'); for (let i = 0; i < 10; i++) page(48 + (i % 5) * 7, 108 - Math.floor(i / 5) * 4, 8, 3.4, 0, 0); well(228, 130, 1); },
  c9() { sky('#2c0c08', '#2a1018', '#1c1024'); motes(50, '#ff9a60'); ridge(112, 30, '#1c0a0c'); egg(150, 96, 22, 29); dragon(160, 106, 1.05); rect(0, 136, 320, 14, '#0e0608'); hero(272, 138, 1.15, { rim: '#ff9a70', flip: true }); },
  c10() { sky('#14082c', '#101840', '#082424'); stars(24); for (let i = 0; i < 26; i++) { const x = i * 13 + R(-4, 4); thread([[x, -6], [x + R(-20, 20), 40], [x + R(-24, 24), 80], [x + R(-8, 8), R(70, 156)]], ['#8a70d055', '#60c0b055', '#d0a0e044'][i % 3], .7); }
    path(() => { c.moveTo(-8, 122); c.quadraticCurveTo(60, 96, 112, 90); c.lineTo(150, 84); c.quadraticCurveTo(168, 80, 184, 86); c.lineTo(214, 88); c.quadraticCurveTo(220, 93, 212, 95); c.lineTo(180, 96); c.lineTo(208, 101); c.quadraticCurveTo(212, 108, 201, 108); c.lineTo(164, 106); c.quadraticCurveTo(140, 118, 112, 114); c.quadraticCurveTo(60, 130, -8, 158); }, '#171226'); line('#9fb4ff', 1);
    thread([[116, 90], [110, 98], [112, 110], [120, 115]], '#e0604c', 2.4); oval(117, 91, 3.4, 3.4, '#e0604c'); thread([[117, 91], [150, 60], [168, 118], [190, 96], [206, 80], [180, 70], [196, 87], [220, 110], [250, 70], [330, 30]], '#ff8a70', .9); bell(106, 134, 1.4, [115, 112]); },
  c11() { sky('#241c0c', '#2a2018', '#14202c'); for (const [x, y, col] of [[48, 34, '#e07050'], [92, 20, '#60b0e0'], [262, 30, '#a0d070'], [292, 62, '#c090f0']]) { glow(x, y, 34, col, .6); oval(x, y, 5, 5, col); } motes(34, '#ffe8c0', 0, 100); rect(0, 118, 320, 32, '#2c1c10'); rect(0, 118, 320, 3, '#7a5434');
    path(() => { c.moveTo(140, 118); c.quadraticCurveTo(146, 98, 158, 92); c.lineTo(156, 84); c.quadraticCurveTo(146, 62, 166, 56); c.quadraticCurveTo(188, 62, 176, 84); c.lineTo(176, 92); c.quadraticCurveTo(190, 98, 196, 118); }, '#a8764c'); line('#e8c098', 1); c.beginPath(); c.moveTo(157, 70); c.quadraticCurveTo(161, 67, 164, 70); c.moveTo(169, 69); c.quadraticCurveTo(173, 66, 176, 70); line('#4a2c18', 1);
    for (const s of [-1, 1]) path(() => { const x = 168 + s * 74; c.moveTo(x + s * 80, 150); c.quadraticCurveTo(x + s * 26, 98, x - s * 14, 88); c.quadraticCurveTo(x - s * 38, 84, x - s * 42, 92); c.quadraticCurveTo(x - s * 22, 94, x - s * 18, 100); c.quadraticCurveTo(x - s * 40, 104, x - s * 34, 112); c.quadraticCurveTo(x - s * 4, 108, x + s * 4, 120); c.lineTo(x + s * 36, 150); }, '#1a1220'); },
  y5() { sky('#2a2434', '#1c1824', '#0c0c14'); page(160, 82, 214, 158, -.025, 12, '#4a3a28'); rect(224, 6, 44, 146, '#efe2c000'); c.save(); c.translate(272, 80); c.rotate(.04); for (let i = 0; i < 4; i++) { const x = -i * 7; c.beginPath(); let y = -52 + i * 5; c.moveTo(x, y); while (y < 40 - i * 9) { y += R(2, 4); c.lineTo(x + R(-1.6, 1.6), y); } line('#b0503c', .8); } c.restore(); oval(150, 128, 20, 12, '#b08a5a33'); crystal(22, 128, 5); bell(300, 126, 1.2, [286, 150]); },
  c12() { sky('#000000', '#160c2c', '#2a1648'); stars(50, 120); glow(160, 40, 90, '#9060ff', .45); for (let i = 0; i < 6; i++) { const w = 60 + i * 34, y = 92 + i * 10; rect(160 - w / 2, y, w, 10, i % 2 ? '#181028' : '#20163a'); rect(160 - w / 2, y, w, 1, '#8a70c0'); } throne(160, 92, 1.1, '#100a1c', '#c8b0ff'); hero(160, 144, 1.15, { rim: '#c8b0ff' }); motes(20, '#d8c8ff', 10, 100); },
  c13() { sky('#041c24', '#0c2034', '#1c0c34'); stars(80); for (let k = 0; k < 7; k++) { c.beginPath(); const x = 150 + k * 20; c.moveTo(x, -10); c.bezierCurveTo(x - 34, 40, x + 34, 96, x - 10, 160); c.globalAlpha = .2; line(['#ff80c0', '#ffc070', '#a0ff90', '#70e0ff', '#a090ff', '#ff80c0', '#ffffff'][k], 15); c.globalAlpha = .5; line('#ffffff', .5); c.globalAlpha = 1; } path(() => { c.moveTo(-5, 155); c.lineTo(-5, 120); c.quadraticCurveTo(70, 108, 130, 124); c.lineTo(150, 155); }, '#08141c'); hero(104, 120, 1.25, { rim: '#80ffe0' }); glow(172, 84, 42, '#ffffff', .35); },
  c14() { sky('#1c1c0c', '#181820', '#0c0c1c'); moon(52, 30, 9, '#1c1c14'); ridge(96, 16, '#16140e'); for (const [x, y, w, h] of [[40, 112, 22, 40], [92, 104, 16, 30], [276, 112, 28, 62], [318, 102, 18, 36], [226, 100, 14, 26]]) { stone(x, y, w, h, '#2a2830', '#6a6878'); c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(x - w * .3, y - h * .62 + i * 5); c.lineTo(x + w * R(0, .3), y - h * .62 + i * 5 + R(-3, 3)); } line('#0c0a10', 1.4); } rect(0, 112, 320, 38, '#0e0e12'); stone(168, 134, 46, 86, '#34323e', '#a8a4bc'); for (let i = 0; i < 3; i++) page(168, 74 + i * 11, 28, .1, 0, 1, '#f0e8ff'); hero(122, 138, 1.25, { rim: '#e8e0a0' }); c.beginPath(); c.moveTo(136, 112); c.lineTo(158, 86); line('#e0e4f0', 2); grass(0, 320, 142, 60, '#3a3a28'); },
  c15() { sky('#06142c', '#201850', '#4a1040'); stars(50, 66); moon(238, 34, 13); rect(0, 78, 320, 72, grad(78, 150, ['#3a1450', '#06101c'])); c.save(); c.globalAlpha = .4; moon(238, 124, 13); c.restore(); for (let i = 0; i < 40; i++) { const y = R(80, 148), x = R(0, 320); c.beginPath(); c.moveTo(x, y); c.lineTo(x + R(6, 26), y); line('#b090ff44', .8); } poly([[-5, 155], [-5, 128], [120, 108], [150, 155]], '#171024'); for (let i = 0; i < 9; i++) { const t = i / 9; oval(48 + t * 96 + (i % 2) * 5, 140 - t * 40, 3.4 * (1 - t * .6), 1.6 * (1 - t * .6), '#7a5a9a', -.5); } hero(42, 142, 1.2); c.save(); c.globalAlpha = .42; hero(184, 92, .75, { body: '#8a80c0', rim: '#e8e0ff', core: false }); c.restore(); },
  c16() { sky('#000000', '#0c0c14', '#303040'); glow(160, 66, 70, '#ffffff', .22); oval(160, 52, 2, 2, '#ffffff'); rings(160, 52, 5, 9, 12, '#a8a8c0'); rect(0, 122, 320, 1, '#6a6a80'); rect(176, 100, 70, 4, '#8a8aa0'); rect(182, 104, 3, 22, '#8a8aa0'); rect(237, 104, 3, 22, '#8a8aa0'); page(205, 96, 26, 8, -.05, 1); oval(262, 114, 8, 9, '#c8c8e0'); oval(262, 100, 5.5, 5.5, '#e8e8ff'); hero(96, 126, 1.2, { pose: 'sit', rim: '#ffffff' }); bell(130, 96, 1, [108, 106]); },
  nm() { sky('#101018', '#2a2a40', '#5a5a70'); motes(30, '#e8e8ff'); rect(0, 124, 320, 26, '#14141c'); hero(88, 130, 1.4, { pose: 'sit' }); c.save(); c.globalAlpha = .75; hero(232, 130, 1.4, { pose: 'kneel', flip: true, body: '#c8c8da', rim: '#ffffff', core: false }); c.restore(); for (let i = 0; i < 9; i++) page(218 - i * 12 + R(-6, 6), 60 + Math.sin(i * .9) * 20, 11, 14, R(-.6, .6), 3); },
};
/* ---------- 結末の一枚絵（縦長） ---------- */
const E = {
  home() { sky('#0c1c34', '#2a3a60', '#c8805a', '#f0c080', '#6a4420'); stars(30, 110); glow(236, 214, 150, '#ffd0a0', .75); oval(236, 222, 26, 26, '#fff0d0'); ridge(250, 40, '#4a3a58', 26); ridge(276, 26, '#2c2c40', 22); hill(318, 30, '#1c2a1c'); rect(0, 330, 320, 90, '#17220f');
    /* 土台と、苔むした石碑 */
    for (let i = 0; i < 9; i++) stone(150 + i * 17, 352 + (i % 2) * 3, 17, 11, '#4a463e', '#8a8470'); stone(238, 346, 34, 58, '#6a6658', '#c8c0a0'); for (let i = 0; i < 40; i++) oval(238 + R(-17, 17), R(318, 346), R(1, 3), R(.8, 2), '#5a8a3c');
    tree(284, 350, 2.6, '#101a0e'); c.beginPath(); c.moveTo(276, 276); c.quadraticCurveTo(244, 258, 214, 262); line('#101a0e', 4); bell(222, 288, 1.7, [222, 262]); rings(222, 288, 3, 18, 10, '#fff0c0');
    hero(104, 372, 2.5, { pose: 'sit', core: false, rim: '#ffd8a8' }); page(138, 338, 34, 24, -.18, 5); for (let i = 0; i < 14; i++) rect(30 + (i % 2) * 2, 384 - i * 4.4, 40, 3.8, i % 2 ? '#a86a48' : '#d8c8a0');
    grass(0, 320, 394, 260, '#5a8a44', 18); grass(0, 320, 416, 200, '#34562a', 22); motes(40, '#fff4d0', 150, 360); },
  throne() { sky('#05020c', '#14061c', '#38305a', '#1c1430'); stars(90, 260); glow(160, 120, 170, '#8a60d0', .5); egg(160, 104, 56, 76, '#c8a8ff');
    for (let i = 0; i < 7; i++) { const w = 110 + i * 36, y = 288 + i * 15; rect(160 - w / 2, y, w, 15, i % 2 ? '#140e24' : '#1c1432'); rect(160 - w / 2, y, w, 1.2, '#7a64a8'); }
    throne(160, 290, 2.7, '#0e0818', '#c8b0ff'); hero(160, 282, 2.1, { pose: 'sit', rim: '#e0d0ff' }); bell(214, 262, 1.5, [182, 246]);
    /* 下界の鈴の祭り */
    rect(0, 393, 320, 27, '#0a0612'); for (let i = 0; i < 16; i++) { const x = 8 + i * 20.5, y = 400 + R(-4, 4); bell(x, y, .55, [x, 388]); } thread([[0, 386], [80, 400], [150, 374], [160, 388], [200, 400], [260, 376], [320, 386]], '#e07a6a', .9); motes(60, '#d8c0ff', 0, 280); },
  infinite() { sky('#06001a', '#2a0a48', '#7a1450', '#d0607a', '#2a0c28'); stars(130, 250);
    for (let k = 0; k < 4; k++) { c.save(); c.translate(160, 130); c.rotate(-.35 + k * .06); c.beginPath(); c.ellipse(0, 0, 100 + k * 17, 26 + k * 7, 0, 0, TAU); c.globalAlpha = .55 - k * .1; line(['#ffd0f0', '#c090ff', '#80c8ff', '#ffd890'][k], 2); c.restore(); }
    glow(160, 130, 130, '#ff90c0', .6); oval(160, 130, 66, 66, grad(64, 196, ['#bfe8ff', '#4a8ac0', '#2a5a58', '#14203c'])); line('#ffe8f8', 1.2);
    c.save(); c.beginPath(); c.arc(160, 130, 66, 0, TAU); c.clip(); for (let i = 0; i < 12; i++) oval(160 + R(-56, 56), 130 + R(-52, 52), R(6, 20), R(3, 9), '#6aa860aa', R(-.6, .6)); for (let i = 0; i < 10; i++) oval(160 + R(-56, 56), 130 + R(-58, 40), R(8, 24), R(1.2, 3), '#ffffff77'); c.restore();
    ridge(330, 34, '#3a1038', 24); hill(366, 26, '#1c0820'); rect(0, 376, 320, 44, '#14061a');
    hero(150, 378, 2.7, { rim: '#ffb0d8' }); for (const s of [-1, 1]) thread([[150 + s * 12, 304], [150 + s * 60, 280], [150 + s * 20, 220], [160 + s * 40, 188]], '#ffd0f088', 1.2);
    tree(262, 378, 1.7, '#12040e'); well(46, 386, 1.3); bell(240, 318, 1.8, [250, 292]); rings(240, 318, 5, 20, 12, '#ffe8c0'); grass(0, 320, 392, 200, '#5a2a50', 14); motes(70, '#ffe0f0', 0, 380); },
};

function render(canvas, id) {
  const end = !!E[id], f = E[id] || S[id]; if (!f) return false;
  W = 320; H = end ? 420 : 150; const k = 2;
  canvas.width = W * k; canvas.height = H * k; c = canvas.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H);
  seed = 11; for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  f();
  /* 縁を少し沈めて、絵をまとめる */
  const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .72); g.addColorStop(0, '#00000000'); g.addColorStop(1, '#000000a0'); rect(0, 0, W, H, g);
  return true;
}
root.ILLUST = { render, has: (id) => !!(S[id] || E[id]), scenes: Object.keys(S), endings: Object.keys(E) };
})(window);
