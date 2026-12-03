/* 異形の系譜で変わる主人公の姿。back=体の後ろ、front=体の前 */
(function () {
const TAU = Math.PI * 2, A = window.ART;
function path(c, p, fill, line, blur = 14) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = line; c.shadowColor = line; c.shadowBlur = blur; c.lineWidth = 3; c.stroke(); c.shadowBlur = 0; }
A.lineage = function (c, line, n, t, front) {
  if (!line || !n) return;
  const b = Math.sin(t * 2.4) * 4, flap = Math.sin(t * 2) * .07; c.save(); c.translate(0, b);
  if (line === 'ryu') {
    if (!front) {
      c.save(); c.lineCap = 'round'; c.strokeStyle = '#5a1c08'; c.shadowColor = '#ff7a20'; c.shadowBlur = 14; c.lineWidth = 16 + n * 4; c.beginPath(); c.moveTo(-10, 40); c.bezierCurveTo(-90, 90, -150 - n * 10, 150, -110 + Math.sin(t * 2) * 26, 165); c.stroke(); c.restore();
      if (n >= 2) for (const s of [-1, 1]) { c.save(); c.translate(s * 20, -55); c.scale(s, 1); c.rotate(flap - .15); path(c, [0, 0, 70 + n * 16, -85, 165 + n * 16, -90, 135 + n * 8, -40, 155, -5, 105, -10, 110, 35, 65, 12, 30, 40], 'rgba(90,28,10,.92)', '#ff9a4a'); c.restore(); }
    } else {
      for (const s of [-1, 1]) path(c, [s * 12, -112, s * (34 + n * 8), -140 - n * 12, s * (30 + n * 14), -175 - n * 14, s * (20 + n * 5), -138, s * 6, -122], '#3a1206', '#ffb060', 10);
      if (n >= 3) for (let i = 0; i < 3; i++) path(c, [-16 + i * 3, -48 + i * 22, 0, -38 + i * 22, 16 - i * 3, -48 + i * 22, 0, -26 + i * 22], '#b04a10', '#ffd08a', 8);
    }
  }
  if (line === 'ma') {
    if (!front) {
      for (let w = 0; w < (n >= 3 ? 2 : 1); w++) for (const s of [-1, 1]) { c.save(); c.translate(s * 18, -50 + w * 45); c.scale(s * (1 - w * .22), 1 - w * .22); c.rotate(flap + w * .45 - .1); const L = 110 + n * 30; path(c, [0, 0, L * .45, -L * .75, L * 1.2, -L * .55, L * .9, -L * .3, L * 1.05, -L * .02, L * .68, -L * .1, L * .62, L * .25, L * .35, L * .02, L * .12, L * .22], 'rgba(40,4,62,.92)', '#c46bff', 18); c.restore(); }
    } else {
      for (const s of [-1, 1]) path(c, [s * 14, -108, s * 50, -128, s * (56 + n * 6), -170 - n * 10, s * 38, -138, s * 10, -124], '#1c0230', '#e08aff', 12);
      if (n >= 2) { c.fillStyle = '#ff3d9a'; c.shadowColor = '#ff3d9a'; c.shadowBlur = 20; c.beginPath(); c.ellipse(0, -122, 5, 11, 0, 0, TAU); c.fill(); }
    }
  }
  if (line === 'ten') {
    if (!front) {
      for (let w = 0; w < n; w++) for (const s of [-1, 1]) { c.save(); c.translate(s * 16, -58 + w * 34); c.scale(s * (1 - w * .17), 1 - w * .17); c.rotate(flap * (w % 2 ? -1 : 1) + w * .38 - .25); for (let i = 0; i < 6; i++) { c.save(); c.rotate(-.5 + i * .19); path(c, [10, -6, 90 + (5 - i) * 18, -26, 120 + (5 - i) * 18, -4, 70, 14, 10, 6], 'rgba(255,246,214,.82)', '#ffd45a', 10); c.restore(); } c.restore(); }
    } else {
      c.strokeStyle = '#ffe9a0'; c.shadowColor = '#ffd45a'; c.shadowBlur = 22; c.lineWidth = 6; c.beginPath(); c.ellipse(0, -168, 40 + n * 5, 11, 0, 0, TAU); c.stroke();
      if (n >= 3) { c.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * .5; c.beginPath(); c.moveTo(Math.cos(a) * 62, -168 + Math.sin(a) * 19); c.lineTo(Math.cos(a) * 84, -168 + Math.sin(a) * 27); c.stroke(); } }
    }
  }
  c.restore();
};
})();
