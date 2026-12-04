/* BGM：外部の音源を使わず、その場で音を合成する（オフラインのまま） */
(function () {
const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
/* root=基準の音 chords=和音の進行（基準からの半音） bpm lead=旋律に使う音 drum=打楽器 */
const MOODS = {
  field0: { root: 50, bpm: 72, chords: [[0, 7, 15], [-4, 3, 12], [-2, 5, 14], [-5, 2, 10]], lead: [12, 14, 15, 19, 22, 24] },
  field1: { root: 45, bpm: 66, chords: [[0, 7, 15], [1, 8, 16], [-4, 3, 12], [-5, 2, 11]], lead: [12, 13, 15, 19, 20] },
  field2: { root: 52, bpm: 80, chords: [[0, 7, 14], [5, 12, 21], [-2, 5, 12], [3, 10, 19]], lead: [12, 14, 17, 19, 21, 24] },
  field3: { root: 47, bpm: 62, chords: [[0, 7, 16], [2, 9, 18], [-5, 2, 11], [-3, 4, 12]], lead: [14, 16, 18, 19, 23] },
  boss: { root: 40, bpm: 138, chords: [[0, 7, 12], [0, 7, 12], [1, 8, 13], [-2, 5, 10]], lead: [12, 15, 18, 19, 24], drum: true },
  story: { root: 53, bpm: 54, chords: [[0, 7, 16], [-3, 4, 12], [-7, 0, 9], [-5, 2, 11]], lead: [12, 16, 19, 21, 23], soft: true },
  ending: { root: 55, bpm: 60, chords: [[0, 7, 16], [5, 12, 21], [-3, 4, 12], [-5, 2, 11]], lead: [12, 14, 16, 19, 21, 24], soft: true },
};
let ac, out, timer, mood = '', step = 0, next = 0, on = true, vol = .6, seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function unlock() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = 0; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3200; out.connect(f); f.connect(ac.destination); }
  if (ac.state !== 'running') ac.resume();
  if (!timer) timer = setInterval(pump, 120);
}
function voice(type, m, at, dur, v, attack = .02) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = N(m);
  g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + .05);
}
function kick(at, v) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(120, at); o.frequency.exponentialRampToValueAtTime(38, at + .18); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0001, at + .22); o.connect(g); g.connect(out); o.start(at); o.stop(at + .25); }
function pump() {
  if (!ac || ac.state !== 'running') return;
  const want = on && !document.hidden && mood ? vol * .22 : 0; out.gain.setTargetAtTime(want, ac.currentTime, .4);
  const M = MOODS[mood]; if (!M || !want) { next = 0; return; }
  const beat = 60 / M.bpm / 2; if (next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + .4) {
    const bar = Math.floor(step / 8), i = step % 8, ch = M.chords[bar % M.chords.length], r = M.root;
    if (i === 0) { for (const n of ch) voice('triangle', r + n, next, beat * 8.4, .16, M.soft ? 1.2 : .5); voice('sine', r + ch[0] - 12, next, beat * 8, .34, .1); }
    if (M.drum) { if (i % 2 === 0) kick(next, .5); voice('sawtooth', r + ch[0] - (i % 4 === 3 ? 0 : 12), next, beat * .8, .09); if (i % 4 === 2) voice('square', r + 36 + ch[1], next, .05, .03); }
    else voice('sine', r + ch[(i * (bar % 2 ? 2 : 1)) % 3] + 12, next, beat * 2.4, i % 2 ? .05 : .09);
    if (rnd() < (M.drum ? .22 : .17) && i % 2 === 0) voice(M.drum ? 'square' : 'triangle', r + M.lead[Math.floor(rnd() * M.lead.length)] + 12, next, beat * (M.soft ? 6 : 3.5), M.drum ? .05 : .11, M.soft ? .12 : .03);
    next += beat; step++;
  }
}
function set(m) { if (m !== mood) { mood = MOODS[m] ? m : ''; step = 0; seed = 7 + m.length * 131; } }
window.BGM = { unlock, set, options(o) { on = o.bgm !== false; vol = o.bgmVol ?? o.vol; }, get mood() { return mood; }, MOODS };
})();
