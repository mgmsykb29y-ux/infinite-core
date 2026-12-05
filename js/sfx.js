/* 重低音と金属の効果音（その場で合成）。ctx を渡して作るので、書き出して確かめられる */
(function (root) {
function make(ac, dest) {
  const sr = ac.sampleRate;
  const out = ac.createGain(); out.gain.value = .9;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 6; comp.ratio.value = 8; comp.attack.value = .004; comp.release.value = .18;
  const lim = ac.createWaveShaper(); const lc = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; lc[i] = Math.tanh(x * 1.25) * .95; } lim.curve = lc;
  out.connect(comp); comp.connect(lim); lim.connect(dest || ac.destination);
  /* 残響：金属の余韻と空間の広さ */
  const verb = ac.createConvolver(), ir = ac.createBuffer(2, Math.floor(sr * 1.4), sr);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = .22; verb.connect(wet); wet.connect(out);
  const nb = ac.createBuffer(1, sr * 2, sr); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const drive = ac.createWaveShaper(); const dc = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; dc[i] = Math.tanh(x * 3.2); } drive.curve = dc; const dg = ac.createGain(); dg.gain.value = .6; drive.connect(dg); dg.connect(out);
  function env(t, v, d, a = .003) { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); return g; }
  function osc(type, f0, f1, t, d, v, to, send, a) { const o = ac.createOscillator(), g = env(t, v, d, a); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); o.connect(g); g.connect(to || out); if (send) g.connect(verb); o.start(t); o.stop(t + d + .05); }
  function noise(t, d, v, type, f0, f1, q = .8, send, a) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = env(t, v, d, a); s.buffer = nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); s.connect(f); f.connect(g); g.connect(out); if (send) g.connect(verb); s.start(t, Math.random()); s.stop(t + d + .05); }
  /* 腹に来る低音。小さなスピーカーでも感じるよう、歪ませた倍音を重ねる */
  function sub(t, f, d, v) { osc('sine', f * 2.4, f * .55, t, d, v); osc('sine', f * 3.2, f, t, d * .6, v * .7, drive); osc('triangle', f * 4.4, f * 1.5, t, d * .35, v * .45, drive); noise(t, d * .5, v * .6, 'lowpass', 520, 60); }
  /* 金属の響き：整数倍でない倍音を重ねる */
  function metal(t, base, d, v) { [1, 1.483, 1.932, 2.546, 2.63, 3.897, 5.12].forEach((r, i) => { const f = base * r * (1 + (Math.random() - .5) * .012); osc(i % 2 ? 'square' : 'triangle', f, f * .985, t, d * (1 - i * .09), v * (i % 2 ? .35 : .75) / (1 + i * .22), null, true, .001); osc('sine', f * 1.006, f * .99, t, d * .8, v * .25, null, false, .001); }); }
  const clack = (t, v) => { noise(t, .045, v, 'highpass', 5200, 3000, .7, true, .001); noise(t, .09, v * .8, 'bandpass', 2600, 1400, 2.5, true, .001); };
  const now = () => ac.currentTime + .005;
  const S = {
    /* 斬撃：ザシュッ＋ドッ */
    slash(n = 0, at = 0) { const t = now() + at; noise(t, .1, .5, 'bandpass', 6500, 1100, 1.4); sub(t, 52, .16, .42); metal(t, 760 + (n % 8) * 55, .16, .09); },
    /* ガキン：追撃の一太刀 */
    gakin(n = 0, at = 0) { const t = now() + at; clack(t, .75); metal(t, 620 + (n % 6) * 70, .34, .17); sub(t, 58, .2, .55); },
    /* ガキィィーン！！ */
    gakiin(power = 1, at = 0) { const t = now() + at; clack(t, 1); noise(t, .22, .8, 'highpass', 9000, 2200, .7, true, .001); metal(t, 523, 1.15 * power + .35, .3); metal(t + .018, 784, .8 * power + .2, .14); sub(t, 46, .75 * power + .25, 1); sub(t + .07, 34, .9 * power, .7); noise(t + .02, .9 * power, .5, 'lowpass', 1800, 50, .8, true); },
    /* ドゴォン */
    boom(v = 1, at = 0) { const t = now() + at; sub(t, 40, 1.1, v); noise(t, 1.1, .7 * v, 'lowpass', 2400, 45, .8, true); noise(t, .12, .6 * v, 'bandpass', 1500, 500, 1); },
    /* 暴走の発動：吸い込んで、叩きつける */
    fever() { const t = now(); noise(t, .42, .55, 'bandpass', 180, 6000, 1.6, false, .38); osc('sawtooth', 38, 160, t, .44, .4, drive, false, .35); this.gakiin(1.25, .43); this.boom(1, .45); osc('sawtooth', 55, 52, t + .5, 1.6, .22, drive); },
    /* 弱点コアを砕く：ガシャァン */
    crack() { const t = now(); clack(t, 1); for (let i = 0; i < 9; i++) { const f = 1800 + Math.random() * 3800; osc('triangle', f, f * .8, t + Math.random() * .13, .14 + Math.random() * .2, .12, null, true, .001); } noise(t, .45, .8, 'highpass', 7000, 1500, .7, true, .001); sub(t, 44, .6, 1); metal(t, 410, .5, .16); },
    /* 吸い寄せ：低い唸りがせり上がる */
    gather() { const t = now(); osc('sawtooth', 28, 120, t, 1.7, .42, drive, false, 1.55); noise(t, 1.7, .5, 'bandpass', 120, 3800, 2.2, true, 1.55); },
    /* 抜刀：一瞬の静けさに澄んだ音 */
    draw() { const t = now(); clack(t + .1, .6); osc('sine', 2400, 3600, t + .1, .4, .16, null, true); },
    annihilate() { this.gakiin(1.7); this.boom(1, .02); this.gakiin(1, .14); const t = now(); sub(t + .2, 28, 1.9, 1); noise(t + .05, 2, .75, 'lowpass', 3200, 32, .8, true); },
    release() { const t = now(); this.boom(.8); osc('sawtooth', 55, 330, t, .5, .3, drive, false, .35); this.gakin(5, .05); },
    rank(k = 0) { this.gakiin(.55 + k * .2); },
    finish(grade = 1) { const t = now(); if (grade < 1) { this.gakin(0); this.boom(.7, .02); return; } for (let i = 0; i < 3; i++) this.gakin(i + 2, i * .055); this.gakiin(grade === 2 ? 1.5 : 1, .2); this.boom(1, .23); if (grade === 2) { this.gakiin(.9, .44); sub(t + .46, 30, 1.7, .9); noise(t + .46, 1.8, .5, 'lowpass', 900, 35, .8, true); } },
    reveal(tier) { const t = now(); if (tier === 2) { this.gakiin(1.1); [1047, 1319, 1568, 2093].forEach((f, i) => osc('triangle', f, f, t + .12 + i * .06, .6, .14, null, true)); } else if (tier === 1) { this.gakin(3); osc('triangle', 1319, 1319, t + .05, .35, .13, null, true); } else { sub(t, 60, .18, .45); metal(t, 700, .2, .1); } },
    tick(i) { const t = now(); osc('square', 220 + i * 60, 180 + i * 50, t, .05, .09); sub(t, 55 + i * 3, .07, .2); },
    warn() { const t = now(); for (let i = 0; i < 3; i++) { sub(t + i * .3, 36, .28, .9); osc('sawtooth', 110, 104, t + i * .3, .24, .22, drive); } },
    evolve() { const t = now(); osc('sawtooth', 32, 190, t, 1, .4, drive, false, .85); noise(t, 1, .5, 'bandpass', 150, 5200, 1.5, false, .9); this.gakiin(1.6, 1); this.boom(1, 1.03); [262, 392, 523, 784, 1047].forEach((f, i) => osc('sawtooth', f, f, t + 1.15 + i * .09, 1.1, .09, null, true, .02)); },
  };
  S.out = out;
  return S;
}
root.PSFX = { make };
})(typeof window !== 'undefined' ? window : globalThis);
