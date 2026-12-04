/* 装備の段階が主人公の姿に表れる。back=体の後ろ、front=体の前 */
(function () {
const TAU = Math.PI * 2, A = window.ART;
const TONE = ['#8d96b8', '#7fd0ff', '#6fe8a0', '#c58bff', '#ff7ab8', '#ff6a4a', '#ffb23d', '#ffe27a', '#e8fbff', '#9ffcff', '#ffc8f4', '#ffffff'];
const tone = (n) => TONE[Math.min(TONE.length - 1, n)];
function path(c, p, fill, line, blur = 10) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = line; c.shadowColor = line; c.shadowBlur = blur; c.lineWidth = 2.5; c.stroke(); c.shadowBlur = 0; }
/* w=武器 a=防具 m=護符 の段階（名前が変わった回数） */
A.gearLook = function (c, w, a, m, t, lunge, front) {
  w = Math.min(w, 9); /* 刃の光と鍔が敵を隠さない大きさで止める */
  const k = lunge > 0 ? Math.sin((1 - lunge / .3) * Math.PI) : 0, b = Math.sin(t * 2.4) * 4;
  c.save(); c.translate(k * 55, b - k * 40);
  if (!front) {
    if (a >= 3) { const s = Math.sin(t * 2.2) * 16, L = Math.min(80, (a - 2) * 14); path(c, [-28, -62, -110 - L + s, 40, -150 - L + s * 1.5, 150 + L * .4, -95 + s, 128, -40, 110, -10, -20], 'rgba(20,14,40,.85)', tone(a), 16); }
    if (w >= 6) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(48, -5); c.rotate(.72 - k * 1.7); A.glowDot(c, 0, -130, 90 + w * 6, tone(w), .35); c.restore(); }
  } else {
    if (a >= 1) for (const s of [-1, 1]) { const g = Math.min(a, 8); path(c, [s * 22, -70, s * (48 + g * 4), -80 - g * 3, s * (62 + g * 4), -52, s * 40, -40, s * 24, -48], '#221c36', tone(a)); if (a >= 4) path(c, [s * (44 + g * 3), -76 - g * 3, s * (62 + g * 6), -108 - g * 4, s * (56 + g * 3), -66], tone(a), '#fff', 6); }
    if (a >= 2) path(c, [0, -44, 11, -28, 0, -8, -11, -28], tone(a), '#fff', 12);
    if (w >= 1) {
      c.save(); c.translate(48, -5); c.rotate(.72 - k * 1.7 + Math.sin(t * 2.4) * .03);
      const L = 180, col = tone(w);
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 18; c.lineWidth = 3 + Math.min(w, 8) * .6; c.beginPath(); c.moveTo(0, -32); c.lineTo(0, -L - Math.min(w, 9) * 7); c.stroke();
      if (w >= 2) for (const s of [-1, 1]) path(c, [s * 20, -24, s * (44 + w * 3), -44 - w * 4, s * 30, -16], '#2a2236', col, 8);
      if (w >= 4) for (let i = 0; i < Math.min(5, w - 2); i++) { const y = -60 - i * 30; c.beginPath(); c.moveTo(-16 - (i % 2) * 6, y + 8); c.lineTo(0, y - 8); c.lineTo(16 + (i % 2) * 6, y + 8); c.stroke(); }
      c.restore();
    }
    if (m >= 1) { const n = Math.min(6, m), col = tone(m); c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const an = t * 1.1 + (i / n) * TAU, x = Math.cos(an) * 108, y = 10 + Math.sin(an) * 30; A.glowDot(c, x, y, 18, col, .9); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill(); } c.restore(); }
  }
  c.restore();
};
/* 主の武具：武器は刃が、防具は胸と肩が、その主の色をまとう */
A.crestLook = function (c, s, t, lunge) {
  const i = s.crestOn; if (!(i >= 0) || !s.crest || !s.crest[i]) return;
  const col = window.CORE.crestColor(i), lv = s.crest[i], k = lunge > 0 ? Math.sin((1 - lunge / .3) * Math.PI) : 0, b = Math.sin(t * 2.4) * 4;
  c.save(); c.translate(k * 55, b - k * 40);
  if (window.CORE.CREST[i][4] === 'w') {
    c.translate(48, -5); c.rotate(.72 - k * 1.7 + Math.sin(t * 2.4) * .03);
    const L = 165 + lv * 7, shape = i % 3;
    c.globalCompositeOperation = 'lighter'; A.glowDot(c, 0, -L * .65, 55 + lv * 8, col, .32);
    if (shape === 0) path(c, [-9, -30, -13, -L + 30, 0, -L - 14, 13, -L + 30, 9, -30], col, '#fff', 20);
    else if (shape === 1) { path(c, [-5, -30, -5, -L, 5, -L, 5, -30], col, '#fff', 14); path(c, [5, -L - 8, 52, -L + 20, 36, -L + 70, 5, -L + 46], col, '#fff', 18); }
    else for (const x of [-18, 0, 18]) path(c, [x - 4, -L + 46, x, -L - 20 + Math.abs(x), x + 4, -L + 46], col, '#fff', 16);
  } else {
    for (const d of [-1, 1]) path(c, [d * 18, -66, d * (58 + lv * 4), -92 - lv * 4, d * (70 + lv * 4), -50, d * 40, -30], 'rgba(30,20,50,.92)', col, 18);
    path(c, [-20, -44, 0, -56, 20, -44, 14, -8, 0, 4, -14, -8], 'rgba(30,20,50,.9)', col, 14); path(c, [0, -38, 8, -26, 0, -12, -8, -26], col, '#fff', 14);
    c.globalCompositeOperation = 'lighter'; A.glowDot(c, 0, -26, 40 + lv * 7, col, .28);
  }
  c.restore();
};
})();
