/* v12.1 身につけた魔装が主人公の姿に表れる。敵を隠さないよう、体のまわりに収める */
(function () {
const TAU = Math.PI * 2, A = window.ART;
const TC = ['', '', '#ffb23d', '#ff6a7a', '#8ffff0'];
function poly(c, p, fill, line, blur = 10, lw = 2) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.shadowColor = line; c.shadowBlur = blur; c.lineWidth = lw; c.stroke(); c.shadowBlur = 0; } }
const stroke = (c, col, lw, blur = 12) => { c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = blur; c.lineWidth = lw; };
const seed = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
const sword = (c, len, col) => poly(c, [0, -len, 7, -len + 16, 4, 0, 13, 4, 3, 8, 3, 20, -3, 20, -3, 8, -13, 4, -4, 0, -7, -len + 16], 'rgba(240,248,255,.85)', col, 14);

/* 秘奥ごとの姿 [後ろ, 前] */
const SP = {
  s_halo: [(c, t, col) => { c.translate(0, -105); A.glowDot(c, 0, 0, 150, col, .45); c.rotate(t * .35); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); poly(c, [-9, -100, 0, -140 - (i % 2) * 22, 9, -100], i % 2 ? '#ffd45a' : col, col, 18); } stroke(c, col, 7, 26); c.beginPath(); c.arc(0, 0, 98, 0, TAU); c.stroke(); }],
  s_stop: [(c, t, col) => { c.translate(-6, -16); A.glowDot(c, 0, 0, 150, col, .25); stroke(c, col, 5, 18); for (const r of [140, 118]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } for (let i = 0; i < 12; i++) { c.save(); c.rotate((i * TAU) / 12); poly(c, [-5, -138, 5, -138, 3, -120, -3, -120], '#fff', col, 8, 1); c.restore(); } c.rotate((Math.floor(t * 3) * TAU) / 24); c.lineWidth = 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -134); c.stroke(); }],
  s_blades: [(c, t, col) => { [-1.75, -1.2, -.7, -2.3, -2.85].forEach((a, i) => { c.save(); c.translate(-24 + Math.cos(a) * 128, -36 + Math.sin(a) * 128 + Math.sin(t * 2 + i) * 9); c.rotate(a + Math.PI / 2); A.glowDot(c, 0, -40, 46, col, .5); sword(c, 90, '#7fd8ff'); c.restore(); }); }],
  s_clone: [(c, t) => { for (const [x, al, d] of [[-118, .28, .7], [-72, .5, .35]]) { c.save(); c.translate(x + Math.sin(t * 1.4 + d) * 10, 4); c.globalAlpha *= al; A.glowDot(c, 0, 0, 120, '#b48cff', .8); A.hero(c, t - d, 0, 0); c.restore(); } }],
  s_vamp: [(c, t, col) => { const f = Math.sin(t * 2.2) * .1; for (let i = 0; i < 6; i++) { c.save(); c.translate(-20, -56); c.rotate(.75 - i * .27 + f); poly(c, [0, 0, -70, -22, -196 + i * 14, -4, -150 + i * 12, 4, -168 + i * 13, 20, -60, 12], 'rgba(205,16,52,.88)', col, 20, 3); c.restore(); } for (let i = 0; i < 8; i++) { const p = (t * .6 + i / 8) % 1; A.glowDot(c, -110 + seed(i) * 200, -60 + p * 220, 13 * (1 - p) + 4, col, 1 - p); } }],
  s_flame: [(c, t, col) => { c.globalCompositeOperation = 'lighter'; A.glowDot(c, 0, 110, 160, col, .5); for (let i = 0; i < 11; i++) { const x = -125 + i * 25, h = 100 + Math.sin(t * 7 + i * 1.9) * 38 + seed(i) * 80; c.globalAlpha = .58; poly(c, [x - 19, 172, x - 8, 172 - h * .6, x + Math.sin(t * 5 + i) * 13, 172 - h, x + 10, 172 - h * .45, x + 19, 172], i % 2 ? col : '#ffa41e', null); } }, (c, t, col) => { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const x = -90 + i * 30, h = 34 + Math.sin(t * 9 + i * 2.7) * 20; c.globalAlpha = .7; poly(c, [x - 12, 174, x + Math.sin(t * 6 + i) * 8, 174 - h, x + 12, 174], i % 2 ? '#ffd45a' : col, null); } c.globalAlpha = 1; for (let i = 0; i < 12; i++) { const p = (t * .9 + i / 12) % 1; A.glowDot(c, Math.sin(i * 5.3) * 105, 160 - p * 290, 12 * (1 - p) + 4, i % 2 ? col : '#ffd45a', 1 - p); } }],
  s_frost: [(c, t, col) => { A.glowDot(c, 0, 100, 165, col, .45); for (let i = 0; i < 7; i++) { const x = -120 + i * 38, h = 34 + seed(i + 3) * 58; poly(c, [x - 14, 176, x - 3 + (i - 3) * 5, 176 - h, x + 14, 176], 'rgba(170,235,255,.7)', col, 14); } }, (c, t, col) => { for (let i = 0; i < 7; i++) { const a = t * .8 + (i * TAU) / 7; c.save(); c.translate(Math.cos(a) * 122, 66 + Math.sin(a) * 40); c.rotate(Math.sin(a * 2) * .4); poly(c, [0, -36, 12, -6, 0, 22, -12, -6], 'rgba(220,250,255,.92)', col, 18, 2.5); c.restore(); } }],
  s_bolt: [(c, t, col) => { A.glowDot(c, 0, 0, 150, col, .22 + .18 * seed(Math.floor(t * 11))); }, (c, t, col) => { const n = Math.floor(t * 11); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const q = n * 7 + i * 31; if (seed(q) < .25) continue; let x = -125 + seed(q + 1) * 230, y = -170 + seed(q + 2) * 250; const pts = [[x, y]]; for (let j = 0; j < 5; j++) { x += (seed(q + 3 + j) - .5) * 70; y += 16 + seed(q + 9 + j) * 22; pts.push([x, y]); } for (const [w, k] of [[10, col], [3.5, '#fff']]) { stroke(c, k, w, 18); c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); } } }],
  s_meteor: [null, (c, t, col) => { for (let i = 0; i < 3; i++) { const a = t * 1.5 + (i * TAU) / 3, x = Math.cos(a) * 124, y = -145 + Math.sin(a) * 38; for (let j = 6; j > 0; j--) A.glowDot(c, Math.cos(a - j * .14) * 124, -145 + Math.sin(a - j * .14) * 38, 34 - j * 3.5, j < 3 ? '#ffe27a' : col, .8 - j * .1); c.save(); c.translate(x, y); c.rotate(t * 3 + i); poly(c, [-17, -7, -3, -19, 17, -5, 10, 16, -11, 13], '#5a2a14', col, 20, 3); c.restore(); } }],
  s_judge: [(c, t, col) => { c.translate(-4, -214 + Math.sin(t * 2) * 7); A.glowDot(c, 0, 50, 105, col, .55); for (const s of [-1, 1]) poly(c, [s * 12, 6, s * 78, -22, s * 58, 2, s * 86, 6, s * 52, 18, s * 66, 34, s * 12, 22], 'rgba(255,240,190,.85)', col, 18); c.rotate(Math.PI); c.translate(0, -34); c.scale(1.35, 1.35); sword(c, 74, col); }],
  s_dragon: [(c, t, col) => dragon(c, t, col, false), (c, t, col) => dragon(c, t, col, true)],
  s_void: [(c, t, col) => { c.translate(-98, -112 + Math.sin(t * 1.5) * 10); A.glowDot(c, 0, 0, 110, col, .75); c.fillStyle = '#050008'; c.beginPath(); c.arc(0, 0, 42, 0, TAU); c.fill(); stroke(c, col, 5, 24); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, 0, 62 + i * 12, 15 + i * 6, -.5 + i * .5, t * (3 - i), t * (3 - i) + 4.4); c.lineWidth = 3; c.stroke(); } }],
};
/* 主人公の翼は大きいので、後ろの飾りは手前にも薄く重ねて見せる */
const OVER = { s_halo: .55, s_stop: .5, s_blades: .9, s_vamp: .6, s_void: .9, s_flame: .22 };
function dragon(c, t, col, front) {
  for (let i = 26; i >= 0; i--) {
    const a = t * 1.5 - i * .17, z = Math.sin(a); if ((z > 0) !== front) continue;
    const x = Math.cos(a) * 130, y = 30 + z * 42 - Math.sin(a * .5) * 46, r = i ? 17 - i * .48 : 22;
    c.fillStyle = i % 3 ? '#0f6a4a' : col; c.shadowColor = col; c.shadowBlur = 10; c.beginPath(); c.arc(x, y, Math.max(2.5, r), 0, TAU); c.fill(); c.shadowBlur = 0;
    if (!i) { poly(c, [x - 6, y - 12, x - 20, y - 30, x - 2, y - 15], '#e8fff4', col, 8); poly(c, [x + 4, y - 13, x + 12, y - 32, x + 11, y - 9], '#e8fff4', col, 8); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - Math.sin(a) * 6, y - 3, 3.5, 0, TAU); c.fill(); }
  }
}

/* 秘以上の品は、武器・防具・装飾それぞれが姿に出る。格が上がるほど豪華になる */
const GEAR = {
  w(c, t, n, col, k, front) {
    c.translate(48, -5); c.rotate(.72 - k * 1.7 + Math.sin(t * 2.4) * .03); c.globalCompositeOperation = 'lighter';
    if (!front) { A.glowDot(c, 0, -110, 62 + n * 10, col, .35); return; }
    stroke(c, col, 3, 20);
    for (let s = -1; s <= (n >= 3 ? 1 : -1); s += 2) { c.beginPath(); for (let y = -30; y >= -190; y -= 10) { const x = s * (17 + Math.sin(y * .07 + t * 9 * s) * 8); y === -30 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    if (n >= 3) for (let i = 0; i < 4; i++) { const y = -48 - i * 38 - ((t * 30) % 38); A.glowDot(c, 0, y, 13, '#fff', .8); }
    if (n >= 4) poly(c, [0, -215, 10, -196, 0, -178, -10, -196], '#fff', col, 18);
  },
  a(c, t, n, col, k, front) {
    if (!front) { A.glowDot(c, -6, 20, 105 + n * 12, col, .22 + .06 * Math.sin(t * 3)); if (n >= 3) { stroke(c, col, 3, 16); c.beginPath(); c.ellipse(0, 166, 108, 20, 0, 0, TAU); c.stroke(); if (n >= 4) { c.beginPath(); c.ellipse(0, 166, 84, 15, 0, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { const a = t * .7 + (i * TAU) / 8; A.glowDot(c, Math.cos(a) * 96, 166 + Math.sin(a) * 18, 11, '#fff', .9); } } } return; }
    for (const s of [-1, 1]) { poly(c, [s * 24, -66, s * 50, -88, s * 62, -62, s * 44, -46], 'rgba(30,22,52,.95)', col, 14); if (n >= 3) poly(c, [s * 46, -84, s * 64, -122, s * 60, -76], col, '#fff', 12, 1.5); if (n >= 4) poly(c, [s * 56, -72, s * 86, -96, s * 66, -60], col, '#fff', 12, 1.5); }
    poly(c, [0, -48, 9, -34, 0, -16, -9, -34], '#fff', col, 16);
  },
  c(c, t, n, col, k, front) {
    const m = n - 1;
    for (let i = 0; i < m; i++) { const a = -t * 1.4 + (i * TAU) / m, z = Math.sin(a); if ((z > 0) !== front) continue; const x = Math.cos(a) * 100, y = -42 + z * 26; A.glowDot(c, x, y, 20, col, .8); poly(c, [x, y - 11, x + 7, y, x, y + 11, x - 7, y], '#fff', col, 12, 1.5); }
  },
};
/* front=false は体の後ろ、true は体の前 */
A.masoLook = function (c, s, t, lunge, front) {
  const C = window.CORE; if (!C.masoWorn || !s.maso) return;
  const worn = C.masoWorn(s); if (!worn.length) return;
  const k = lunge > 0 ? Math.sin((1 - lunge / .3) * Math.PI) : 0, b = Math.sin(t * 2.4) * 4, calm = s.settings && s.settings.calm;
  c.save(); c.translate(k * 55, b - k * 40); if (calm) c.globalAlpha *= .55;
  const sp = [...new Set(worn.flatMap((it) => C.masoSpecials(it)))];
  for (const key of sp.slice(0, 5)) {
    const f = SP[key] && SP[key][front ? 1 : 0], col = C.MASO.AFFIX[key].c;
    if (front && OVER[key]) { c.save(); c.globalAlpha *= OVER[key]; SP[key][0](c, t, col); c.restore(); }
    if (f) { c.save(); f(c, t, col); c.restore(); }
  }
  for (const it of worn) { const n = C.masoTier(it); if (n < 2) continue; c.save(); GEAR[it.k](c, t, n, n === 4 ? `hsl(${(t * 45) % 360},95%,72%)` : TC[n], k, front); c.restore(); }
  c.restore();
};
A.MASOSP = Object.keys(SP);
})();
