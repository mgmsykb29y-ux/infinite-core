/* 第3段階の装飾 */
(function () {
const TAU = Math.PI * 2, prev = window.ARTX, { pg, glowDot, shape } = window.ART.h;
window.ARTX = function (c, a, has, r) {
  if (has('nova')) { glowDot(c, 0, -10, 205, r, .35); for (let i = 0; i < 16; i++) { const t = (i / 16) * TAU, l = i % 2 ? 195 : 215; pg(c, [Math.cos(t - .05) * 150, -10 + Math.sin(t - .05) * 150, Math.cos(t) * l, -10 + Math.sin(t) * l, Math.cos(t + .05) * 150, -10 + Math.sin(t + .05) * 150], r, r, 12, 1); } }
  if (has('rune')) { c.save(); c.strokeStyle = r; c.shadowColor = r; c.shadowBlur = 16; c.lineWidth = 3; c.globalAlpha = .85; c.beginPath(); c.ellipse(0, 150, 170, 34, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(0, 150, 130, 25, 0, 0, TAU); c.stroke(); for (let i = 0; i < 10; i++) { const t = (i / 10) * TAU, x = Math.cos(t) * 150, y = 150 + Math.sin(t) * 29; c.strokeRect(x - 6, y - 6, 12, 12); } c.restore(); }
  prev(c, a, has, r);
  if (has('shard')) [[-160, -60, 1], [158, -45, .85], [-125, -145, .7], [128, -150, .8], [-175, 50, .6], [178, 55, .65]].forEach(([x, y, s], i) => shape(c, [x, y - 40 * s, x + 15 * s, y - 6 * s, x + 6 * s, y + 34 * s, x - 14 * s, y + 5 * s, x - 4 * s, y - 22 * s, x - 2 * s, y - 32 * s, x, y - 40 * s], i % 2 ? '#ffe27a' : '#ffffff', r, 18, 2));
};
})();
