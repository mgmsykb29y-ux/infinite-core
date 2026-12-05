/* 効果音（その場で合成）と戦闘画面の演出 */
(function () {
const TAU = Math.PI * 2, W = 720, H = 760, FX = 450, FY = 360, HX = 165, HY = 545;
/* ミニ窓は、主人公と敵のいる帯だけを縮めて映す */
const MH = 300, MK = MH / 580, MY = 120;
const toCanvas = (x, y, mini) => (mini ? [360 + (x - 360) * MK, (y - MY) * MK] : [x, y]);
const toWorld = (x, y, mini) => (mini ? [(x - 360) / MK + 360, y / MK + MY] : [x, y]);
/* 動き：主人公の踏み込み・跳躍・背後取り、敵の吹き飛びと突進 */
let act = null, trail = [], knock = 0, foeRush = null, slow = 0, zoom = 0, rushing = false, aimAt = null, ghost = null, blinkSide = 0;
function move(type, d) { act = { type, t: 0, d }; }
function aim(x, y, a) { aimAt = { x, y, a }; }
function heroPose(dt) {
  if (!act) return [0, 0, 0];
  act.t += dt; const p = act.t / act.d; if (p >= 1) { act = null; return [0, 0, 0]; }
  const s = Math.sin(p * Math.PI);
  if (act.type === 'dash') { const k = p < .35 ? p / .35 : 1 - (p - .35) / .65; return [k * 175, -k * 36, k * .12]; }
  if (act.type === 'leap') return [s * 200, -Math.sin(Math.min(1, p * 1.25) * Math.PI) * 235, p < .6 ? -.3 * s : .35 * s];
  if (act.type === 'blink') { if (p > .85) return [0, 0, 0]; return [p < .5 ? 400 : 150 + 60 * s, p < .5 ? -150 : -40, p < .5 ? -.35 : .2]; }
  if (act.type === 'flurry') { const side = blinkSide % 4; return [[170, 380, 120, 330][side], [-40, -190, -230, -20][side], [.2, -.4, .45, -.15][side]]; }
  return [-45 * s, -95 * s, -.14 * s]; /* cast */
}
const R = (a, b) => a + Math.random() * (b - a);
let opts = { sound: true, shake: true, vol: .6 };

/* ---- 音 ---- */
let ac, master, nbuf;
function unlock() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); const comp = ac.createDynamicsCompressor(); master = ac.createGain(); master.connect(comp); comp.connect(ac.destination); nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state !== 'running') ac.resume();
}
const ok = () => opts.sound && ac && ac.state === 'running' && !document.hidden;
function tone(type, f0, f1, dur, vol = .3, at = 0) { if (!ok()) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); master.gain.value = opts.vol; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(v); v.connect(master); o.start(t); o.stop(t + dur + .02); }
function noise(f0, f1, dur, vol = .4, at = 0, type = 'lowpass') { if (!ok()) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); master.gain.value = opts.vol; s.buffer = nbuf; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(v); v.connect(master); s.start(t); s.stop(t + dur + .02); }
const arp = (fs, step = .08, vol = .18, at = 0) => fs.forEach((f, i) => { tone('triangle', f, f, .4, vol, at + i * step); tone('square', f * 2, f * 2, .15, vol * .15, at + i * step); });
const SFX = {
  bell: () => { tone('sine', 2093, 2093, 1.1, .12); tone('sine', 3136, 3120, .7, .06, .01); tone('triangle', 4186, 4160, .35, .03, .02); },
  pulse: () => { tone('sine', 70, 38, .22, .4); tone('sine', 62, 34, .26, .3, .24); },
  page: () => noise(3200, 900, .16, .1, 0, 'bandpass'),
  tap: () => tone('triangle', 700, 1000, .07, .15),
  swing: () => { noise(5000, 800, .09, .16, 0, 'bandpass'); tone('triangle', 210, 70, .1, .15); },
  crit: () => { noise(7000, 900, .18, .35, 0, 'bandpass'); tone('square', 900, 120, .16, .18); },
  hurt: () => { tone('sawtooth', 160, 50, .18, .2); noise(700, 80, .16, .25); },
  boom: () => { noise(1800, 50, .85, .75); tone('sine', 140, 30, .7, .7); },
  shield: () => arp([392, 587, 880], .04, .15), heal: () => arp([523, 659, 784, 1047], .07, .13),
  level: () => arp([523, 659, 784, 1047, 1319], .07, .2), coin: () => { tone('square', 1320, 1320, .05, .08); tone('square', 1760, 1760, .12, .08, .05); },
  learn: () => { arp([440, 554, 659, 880, 1109, 1319], .09, .2); noise(8000, 2000, .8, .12, .1, 'highpass'); },
  warn: () => [0, .22, .44].forEach((t) => tone('square', 620, 590, .14, .22, t)),
  win: () => { noise(2400, 40, 1.4, .8); tone('sine', 120, 28, 1.2, .7); arp([523, 659, 784, 1047, 1319, 1568], .1, .24, .55); },
  lose: () => arp([330, 277, 220, 165], .18, .2),
  fire: () => { noise(300, 2200, .3, .25); noise(1800, 50, .8, .7, .3); tone('sine', 140, 30, .6, .6, .3); },
  thunder: () => [0, .1, .2, .3].forEach((t) => { noise(6000, 300, .18, .45, t, 'highpass'); tone('sawtooth', 1600, 90, .16, .18, t); }),
  ice: () => { [1800, 2400, 3100, 3800].forEach((f, j) => tone('triangle', f, f * .7, .3, .13, j * .06)); noise(7000, 1500, .45, .5, .3, 'highpass'); tone('sine', 180, 40, .4, .5, .3); },
  dark: () => { tone('sawtooth', 50, 220, .45, .22); noise(100, 900, .45, .3); tone('square', 90, 25, .7, .3, .45); noise(900, 40, .7, .65, .45); },
  water: () => { noise(400, 3000, .35, .4, 0, 'bandpass'); noise(2000, 100, .6, .5, .25); tone('sine', 400, 60, .5, .4, .25); },
  wind: () => [0, .09, .18, .27].forEach((t) => noise(900, 6000, .13, .35, t, 'bandpass')),
  earth: () => { noise(500, 40, .8, .85); tone('sine', 90, 25, .8, .75); tone('square', 60, 30, .3, .2, .15); },
  light: () => { arp([988, 1319, 1976], .05, .16); noise(3000, 8000, .5, .25, .1, 'highpass'); tone('sine', 220, 55, .6, .45, .25); },
  poison: () => [0, .08, .15, .24, .3].forEach((t) => tone('sine', R(180, 420), R(500, 900), .09, .22, t)),
  burstready: () => arp([784, 1175, 1568, 2349], .05, .2),
  burst: () => { tone('sawtooth', 60, 900, .5, .35); noise(200, 7000, .5, .4, 0, 'bandpass'); tone('sine', 160, 24, 1.3, .9, .5); noise(3000, 40, 1.5, .9, .5); arp([262, 392, 523, 784, 1047, 1568, 2093], .06, .22, .55); [0, .12, .24].forEach((t) => noise(9000, 2000, .2, .3, .7 + t, 'highpass')); },
  parry: () => { [2637, 3520, 4699].forEach((f) => tone('square', f, f * .98, .35, .12)); noise(9000, 4000, .16, .6, 0, 'highpass'); tone('triangle', 1760, 880, .5, .25, .02); tone('sine', 150, 28, .8, .85, .16); noise(2200, 50, .8, .75, .16); arp([880, 1319, 1760], .06, .18, .3); },
  parrymiss: () => tone('sawtooth', 220, 90, .2, .22),
  path: () => { arp([330, 494, 659, 988], .09, .22); noise(300, 2000, .5, .2, 0, 'bandpass'); },
  eat: () => { tone('sine', 420, 110, .16, .35); tone('sine', 180, 520, .14, .25, .13); noise(900, 120, .2, .25, 0, 'bandpass'); },
  eatgood: () => arp([659, 880, 1109, 1319], .06, .2, .2), eatgreat: () => { tone('sine', 110, 40, .8, .6, .2); arp([523, 784, 1047, 1319, 1568, 2093, 2637], .07, .24, .2); noise(8000, 2000, 1, .2, .25, 'highpass'); },
  evolve: () => { tone('sawtooth', 80, 640, .7, .25); arp([392, 523, 659, 784, 1047, 1319, 1568], .09, .22, .5); tone('sine', 130, 35, .9, .7, .55); noise(4000, 60, 1, .6, .55); },
  awaken: () => { tone('sawtooth', 40, 400, 1.1, .35); noise(100, 5000, 1.1, .35, 0, 'bandpass'); tone('sine', 110, 20, 1.8, .9, 1.1); noise(2500, 30, 2, .9, 1.1); arp([262, 330, 392, 523, 659, 784, 1047, 1319, 1568, 2093], .08, .24, 1.2); },
  none: () => { noise(8000, 1200, .22, .45, 0, 'highpass'); tone('sawtooth', 500, 60, .25, .22); },
  core: () => arp([1568, 2093, 2637, 3136], .05, .14),
  crack: () => { noise(9000, 600, .35, .6, 0, 'highpass'); [2400, 1800, 1200].forEach((f, i) => tone('square', f, f * .4, .18, .14, i * .04)); tone('sine', 150, 30, .6, .8, .05); },
  slash: (n = 0) => { noise(8000, 1500, .08, .26, 0, 'bandpass'); tone('triangle', 500 + Math.min(n, 30) * 45, 180, .07, .13); },
  ready: () => { tone('sine', 300, 1200, .35, .22); arp([880, 1175], .12, .14, .2); },
  space: () => { tone('sawtooth', 3200, 120, .35, .28); noise(5000, 60, .9, .75, .3); tone('sine', 100, 25, .9, .7, .3); },
  time: () => { tone('square', 1200, 1200, .04, .2); tone('square', 900, 900, .04, .2, .15); for (let j = 0; j < 12; j++) { noise(8000, 2000, .07, .28, .3 + j * .05, 'highpass'); tone('triangle', 700 + j * 90, 200, .07, .1, .3 + j * .05); } noise(2500, 50, .8, .7, .95); },
};

/* ---- 画面効果 ---- */
let parts = [], list = [], nums = [], texts = [], shake = 0, flash = null, hurtT = 0, lunge = 0, heroHurt = 0, combo = 0, comboT = 0, dying = null, banner = null;
function burst(x, y, col, n, sp, o = {}) { if (opts.light) n = Math.ceil(n * .35); for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(sp * .2, sp); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + (o.up || 0), g: o.g ?? 300, l: R(.3, o.life || .9), t: 0, s: R(2, o.s || 7), c: col, sh: o.sh || 0 }); } if (parts.length > 700) parts.splice(0, parts.length - 700); }
function quake(p, col) { shake = Math.max(shake, p); if (col) flash = { c: col, a: Math.min(.6, p / 55) }; if (opts.vibe !== false && p > 18 && navigator.vibrate && navigator.userActivation?.hasBeenActive) try { navigator.vibrate(Math.round(p * 2)); } catch (e) {} }
function buzz(p) { if (opts.vibe !== false && navigator.vibrate && navigator.userActivation?.hasBeenActive) try { navigator.vibrate(p); } catch (e) {} }
let absorb = [];
function stage4Event(e) {
  if (e.t === 'lineage') { const c = window.CORE.LINES[e.line].c; list.push({ k: 'column', c, t: 0, d: 1.4 }, { k: 'ring', c, t: 0, d: .9 }); burst(HX, HY, c, 140, 700, { sh: 1, s: 9, life: 1.4 }); quake(40, c); }
  if (e.t === 'core') { SFX.core(); buzz(30); }
  if (e.t === 'rush') { if (window.PSTYLE) window.PSTYLE.broke(); rushing = true; aimAt = null; SFX.crack(); buzz([50, 30, 120]); quake(36, '#ffd1f4'); zoom = 1; say('体勢崩し！！', '#ff9ce6', 1.1, 76); list.push({ k: 'ring', c: '#ffd1f4', t: 0, d: .6 }); burst(FX, FY, '#ffb8ee', 110, 720, { sh: 1, s: 9 }); }
  if (e.t === 'slash') {
    blinkSide++; move(window.PSTYLE ? window.PSTYLE.move('flurry') : 'flurry', .22);
    const a = aimAt && aimAt.a !== null && !e.auto ? aimAt.a : R(-Math.PI, Math.PI), x = aimAt && !e.auto ? Math.max(-150, Math.min(150, aimAt.x - FX)) : R(-80, 80), y = aimAt && !e.auto ? Math.max(-130, Math.min(130, aimAt.y - FY)) : R(-70, 80);
    const c = ['#9ffcff', '#ff8ae0', '#ffe66a'][e.n % 3];
    if (!(window.PSTYLE && window.PSTYLE.slash(FX + x, FY + y, a, e.n))) { list.push({ k: 'slash', c, t: 0, d: .3, a, x, y }); burst(FX + x, FY + y, c, 12, 520, { sh: 1, s: 6 }); } shake = Math.max(shake, 8 + Math.min(10, e.n / 3)); knock = (e.n % 2 ? 26 : -18); SFX.slash(e.n);
  }
  if (e.t === 'finishready') { SFX.ready(); move('leap', 1.4); }
  if (e.t === 'finish') {
    rushing = false; const c = ['#aaaacc', '#8ffcff', '#ffe66a'][e.grade];
    say(['締め', 'フィニッシュ！', '連携フィニッシュ！！'][e.grade], c, 1.2 + e.grade * .5, 50 + e.grade * 20);
    if (e.gold) texts.push({ s: '追撃報酬 魔晶+' + fmt(e.gold), c: '#8ff0ff', t: 0, d: 1.8, y: 330, z: 28 });
    move('blink', .55); if (!(window.PSTYLE && window.PSTYLE.finish(e.grade))) list.push({ k: 'slashes', c, t: 0, d: .6 }); quake(14 + e.grade * 16, e.grade ? c : null);
    if (e.grade) { SFX.boom(); list.push({ k: 'ring', c: '#fff', t: 0, d: .6 }); burst(FX, FY, c, 60 + e.grade * 60, 760, { sh: 1, s: 10 }); }
    if (e.grade === 2) { SFX.parry(); buzz([60, 40, 60, 40, 220]); slow = .7; zoom = 1.4; if (!(window.PSTYLE && window.PSTYLE.on())) list.push({ k: 'rift', c: '#ffe66a', t: -.08, d: .8 }, { k: 'column', c: '#ffe66a', t: 0, d: .9 }); }
  }
}
function stage3Event(e) {
  if (e.t === 'trialwin') { SFX.awaken(); buzz([100, 60, 100, 60, 250]); quake(44, '#ffe66a'); say('試練突破！！', '#ffe66a', 2.4, 96); list.push({ k: 'column', c: '#ffe66a', t: 0, d: 1.3 }, { k: 'ring', c: '#fff', t: 0, d: .8 }); burst(FX, FY, '#ffe66a', 150, 760, { sh: 1, s: 9, life: 1.4 }); }
  if (e.t === 'ken') { SFX.evolve(); buzz([60, 40, 140]); }
  if (e.t === 'found') { SFX.path(); buzz(80); }
  if (e.t === 'undying') { SFX.evolve(); buzz([120, 50, 120]); quake(36, '#ff9a5a'); say('不死！', '#ffb060', 1.8, 80); list.push({ k: 'column', c: '#ff9a5a', t: 0, d: 1 }); }
}
function stage2Event(e) {
  if (e.t === 'burstready') { SFX.burstready(); say('暴走の力が満ちた！', '#8ffcff', 1.6); }
  if (e.t === 'burst') { SFX.burst(); buzz([40, 40, 60, 40, 200]); quake(46, '#bff8ff'); say('魔核解放', '#9ffcff', 2, 110); list.push({ k: 'column', c: '#9ffcff', t: 0, d: 1.4 }, { k: 'ring', c: '#9ffcff', t: 0, d: .7 }, { k: 'ring', c: '#ff6bd5', t: -.2, d: .8 }, { k: 'rift', c: '#ff6bd5', t: 0, d: .8 }); burst(HX, HY, '#9ffcff', 150, 780, { sh: 1, s: 9, life: 1.3 }); burst(FX, FY, '#ff8ae0', 100, 650, { s: 10 }); }
  if (e.t === 'burstend') say('魔核が静まった', '#8aa8b8', 1);
  if (e.t === 'parry') { SFX.parry(); buzz([90, 50, 160]); quake(42, '#ffffff'); say('見切り！！', '#ffe66a', 1.8, 100); list.push({ k: 'guard', c: '#ffe66a', t: 0, d: .7 }, { k: 'slashes', c: '#ffe66a', t: 0, d: .8 }, { k: 'ring', c: '#fff', t: 0, d: .5 }); burst(HX + 100, HY - 60, '#fff4b0', 70, 700, { sh: 1, s: 8 }); burst(FX, FY, '#ffe66a', 90, 650, { sh: 1 }); }
  if (e.t === 'parrymiss') { SFX.parrymiss(); say('早すぎた…', '#aaa', 1); }
  if (e.t === 'eat') { SFX.eat(); if (e.tier >= 3) { SFX.eatgreat(); buzz([50, 40, 50, 40, 150]); quake(32, e.c); } else if (e.tier >= 1) { SFX.eatgood(); buzz(30 * e.tier); quake(8 + e.tier * 8, e.tier > 1 ? e.c : null); }
    for (let i = 0; i < 24 + e.tier * 22; i++) absorb.push({ x: FX + R(-120, 120), y: FY + R(-90, 120), t: -R(0, .25), c: e.c });
    say(e.name, e.c, 1.5 + e.tier * .3, 40 + e.tier * 14); texts.push({ s: e.gains.join('　'), c: '#fff', t: 0, d: 1.8 + e.tier * .4, y: 305, z: e.gains.join('').length > 22 ? 22 : 27 }); texts = texts.slice(-4); }
}
function celebrate(kind) { SFX[kind === 'awaken' ? 'awaken' : 'evolve'](); buzz(kind === 'awaken' ? [100, 60, 100, 60, 300] : [60, 40, 120]); quake(kind === 'awaken' ? 50 : 30, '#fff'); }
function skill(sk) {
  const c = window.DATA.ELEMENTS[sk.el].c, big = sk.rank >= 4;
  lunge = .3; banner = { n: sk.n, c, t: 0 };
  if (!sk.pow) { if (!rushing) move('cast', .5); return; }
  if (!rushing) move(['thunder', 'wind', 'space', 'time', 'dark'].includes(sk.el) ? 'blink' : ['ice', 'poison', 'water'].includes(sk.el) ? 'cast' : 'leap', big ? .62 : .48);
  SFX[sk.el]();
  const k = { fire: 'meteor', thunder: 'bolt', ice: 'spikes', earth: 'spikes', dark: 'void', space: 'rift', time: 'clock', water: 'wave', wind: 'slashes', light: 'pillar', poison: 'bubbles', none: 'slashes' }[sk.el];
  list.push({ k, c, t: 0, d: k === 'clock' ? 1.3 : .8 });
  quake(big ? 30 : 14 + sk.rank * 3, c);
  burst(FX, FY, c, 40 + sk.rank * 20, 450 + sk.rank * 40, { s: 8, sh: sk.el === 'thunder' || sk.el === 'wind' ? 1 : 0, g: sk.el === 'fire' ? -80 : 300 });
  if (big) { list.push({ k: 'ring', c: '#fff', t: 0, d: .6 }); SFX.boom(); }
}
let dn = 0;
function damage(e) {
  const c = e.resist ? '#8c88a0' : e.weak ? '#ffb02e' : e.crit ? '#fff27a' : window.DATA.ELEMENTS[e.el].c;
  nums.push({ x: FX + R(-100, 100), y: FY + R(-70, 80), v: fmt(e.v), c, t: 0, s: e.auto && !e.crit ? 32 : e.weak ? 56 : 44, tag: e.weak ? '弱点!' : e.crit ? '会心!' : e.resist ? '耐性' : '' });
  if (nums.length > 30) nums.shift();
  hurtT = .14; combo++; comboT = 2.2; if (!e.auto) knock = Math.min(70, Math.abs(knock) + (e.crit ? 50 : 32)); else if (!rushing) knock = Math.max(knock, 16);
  if (e.crit) { quake(10); if (performance.now() - dn > 150) { SFX.crit(); dn = performance.now(); } burst(FX, FY, '#fff6b0', 14, 520, { sh: 1, s: 5 }); }
}
/* 秘奥が働いた時 */
let spAt = {};
function special(k) {
  const a = window.CORE.MASO.AFFIX[k]; if (!a) return;
  /* 敵が現れるたびに働くもの・よく働くものは、控えめに間をあけて見せる */
  const quiet = k === 's_clone' || k === 's_blades', gap = quiet ? 900 : k === 's_stop' || k === 's_void' ? 4000 : 250, now = performance.now(); if (now - (spAt[k] || -1e9) < gap) return; spAt[k] = now;
  const c = a.c, push = (kind, d) => list.push({ k: kind, c, t: 0, d });
  if (quiet) { list.push({ k: 'slash', c, t: 0, d: .3, a: R(-1.4, 1.4), x: R(-70, 70), y: R(-60, 60) }); burst(FX, FY, c, 10, 420, { sh: 1, s: 5 }); return; }
  say(a.word, c, 1.1, 62);
  if (k === 's_bolt') { push('bolt', .6); SFX.thunder(); quake(18, c); }
  if (k === 's_meteor') { push('meteor', .8); SFX.fire(); quake(30, c); }
  if (k === 's_dragon') { push('wave', .7); push('ring', .6); SFX.wind(); quake(26, c); burst(FX, FY, c, 60, 620, { sh: 1, s: 8 }); }
  if (k === 's_void') { push('ring', .45); burst(FX, FY, c, 34, 460, { s: 7 }); }
  if (k === 's_stop') { push('ring', .5); burst(FX, FY, c, 20, 200, { g: 0, s: 6 }); }
  if (k === 's_halo') { list.push({ k: 'column', c, t: 0, d: .8 }); burst(HX, HY, c, 40, 360, { g: -300, s: 7 }); }
}
function event(e) {
  stage2Event(e); stage3Event(e); stage4Event(e);
  if (e.t === 'secretart') special(e.k);
  if (e.t === 'dmg') damage(e);
  if (e.t === 'skill') { const sk = window.CORE.SKILL[e.id]; skill(sk); }
  if (e.t === 'swing' && window.PSTYLE && window.PSTYLE.swing()) { lunge = .3; if (!act && !rushing) move(window.PSTYLE.move('dash'), .34); SFX.swing(); }
  else if (e.t === 'swing') { lunge = .3; if (!act && !rushing) move('dash', .34); list.push({ k: 'slash', c: '#9fc4ff', t: 0, d: .26, a: R(-1, -.4), x: R(-40, 40), y: R(-30, 50) }); burst(FX, FY + 20, '#cfe0ff', 8, 340, { s: 4, sh: 1 }); shake = Math.max(shake, 4); SFX.swing(); }
  if (e.t === 'hurt') { heroHurt = .22; foeRush = { t: 0, d: e.big ? .55 : .34, big: e.big }; if (e.absorbed) { list.push({ k: 'guard', c: '#7fe8ff', t: 0, d: .4 }); SFX.shield(); nums.push({ x: HX, y: HY - 190, v: '防御 ' + fmt(e.absorbed), c: '#7fe8ff', t: 0, s: 30, tag: '' }); } if (e.v) { SFX.hurt(); nums.push({ x: HX + R(-40, 40), y: HY - 130, v: fmt(e.v), c: '#ff5d6e', t: 0, s: e.big ? 54 : 30, tag: '' }); } if (e.big) { quake(28, '#ff2244'); SFX.boom(); } else shake = Math.max(shake, 5); }
  if (e.t === 'heal') { SFX.heal(); burst(HX, HY, '#8dffb0', 30, 220, { g: -300, s: 6 }); nums.push({ x: HX, y: HY - 170, v: '+' + fmt(e.v), c: '#8dffb0', t: 0, s: 34, tag: '' }); }
  if (e.t === 'shield') { SFX.shield(); list.push({ k: 'guard', c: '#7fe8ff', t: 0, d: .7 }); }
  if (e.t === 'charge') { SFX.warn(); say('敵が大技を溜めている！', '#ff4455', 2.6); }
  if (e.t === 'interrupt') { say('大技を阻止！', '#7fffd0', 1.6); quake(20, '#7fffd0'); SFX.boom(); }
  if (e.t === 'sig') { say(e.text, e.good ? '#8ffcff' : '#ffb0d0', 1.6, 32); if (!e.good) SFX.dark(); }
  if (e.t === 'dodge') { say('かわした！', '#cfe8ff', .9, 30); }
  if (e.t === 'fusionfx') { const k = window.CORE.SKILL[e.id], E = window.DATA.ELEMENTS, a = E[k.el].c, b = E[k.el2 || k.el].c; burst(FX, FY, a, 26, 520, { s: 8 }); burst(FX, FY, b, 26, 360, { s: 6 }); list.push({ k: 'column', c: b, t: -.12, d: .55 }); if (k.cat) { burst(FX, FY - 60, window.CORE.crestColor(k.cat.i), 30, 600, { g: 500, s: 7 }); SFX.pulse(); } }
  if (e.t === 'banner' && !window.CORE.calmFx()) { const k = window.CORE.SKILL[e.id], c = k.secret ? '#ffd45a' : window.CORE.crestColor(k.cat.i); flash = { c, a: .42 }; shake = Math.max(shake, 22); banner = null; big = { s: k.n, sub: k.secret ? '秘伝融合' : '触媒融合', c, t: 0, d: 1.35 }; SFX.awaken(); }
  if (e.t === 'special') { const q = window.CORE.SPECIAL[e.k]; say(`特殊個体「${q.n}」！`, q.c, 2.2, e.k === 'king' ? 60 : 44); SFX.learn(); if (e.k === 'king') { quake(34, q.c); SFX.warn(); } }
  if (e.t === 'specialwin') { const q = window.CORE.SPECIAL[e.k]; burst(FX, FY, q.c, 90, 700, { g: 600, s: 9 }); quake(30, q.c); SFX.win(); }
  if (e.t === 'recall') { say(e.vow ? '誓約戦' : `追想 第${e.st}段階`, '#9fd8ff', 2.4, 64); flash = { c: '#9fd8ff', a: .35 }; SFX.bell(); }
  if (e.t === 'recallwin') { say('追想を越えた', '#9fd8ff', 2.4, 70); SFX.win(); list.push({ k: 'column', c: '#9fd8ff', t: 0, d: 1.2 }); }
  if (e.t === 'crest') { SFX.evolve(); }
  if (e.t === 'bitem') { SFX.learn(); say(e.n, '#ffe6a0', 1.2, 34); list.push({ k: 'column', c: '#ffe6a0', t: 0, d: .6 }); }
  if (e.t === 'lord') { say('回廊の主', '#d0a0ff', 1.8, 44); SFX.warn(); }
  if (e.t === 'barrier') { say('黒い障壁が展開された', '#c9a0ff', 2); SFX.dark(); }
  if (e.t === 'break') { say('障壁破壊！', '#ffe27a', 1.8); quake(30, '#fff'); burst(FX, FY, '#d8c0ff', 120, 650, { sh: 1 }); SFX.ice(); }
  if (e.t === 'enrage') { say('敵が激昂した！', '#ff6a2a', 2); quake(24, '#ff3300'); SFX.earth(); }
  if (e.t === 'spawn') { combo = 0; knock = 0; foeRush = null; }
  if (e.t === 'fled') say('希少個体は逃げ去った…', '#ddd', 1.5);
}
function kill(en, boss, rare) {
  dying = { en, t: 0, d: boss ? 1.8 : .6, boss, spin: R(1.6, 3.2) };
  if (boss) { slow = 1.1; zoom = 1.2; }
  const c = en.def.art[2];
  burst(FX, FY, c, boss ? 220 : 40, boss ? 720 : 430, { life: boss ? 1.6 : .8, s: boss ? 12 : 7, sh: 1 });
  if (boss || rare) { burst(FX, FY, '#fff', 80, 500); list.push({ k: 'ring', c: '#fff', t: 0, d: .9 }); quake(34, '#fff'); SFX.win(); say('撃　破', '#ffd860', 2, 96); }
  else { SFX.coin(); quake(7); }
}
function levelUp(lv) { SFX.level(); burst(HX, HY, '#ffe29a', 60, 380, { g: -250, s: 8 }); list.push({ k: 'column', c: '#ffe29a', t: 0, d: .9 }); texts.push({ s: 'LEVEL UP  Lv' + lv, c: '#ffe29a', t: 0, d: 1.4, y: 665, z: 34 }); texts = texts.slice(-3); }
let big = null;
function drawBig(g, dt) {
  const b = big; if (!b) return; b.t += dt; const p = b.t / b.d; if (p >= 1) { big = null; return; }
  const W = 720;
  const a = Math.min(1, p * 7, (1 - p) * 5), x = p < .15 ? (1 - p / .15) * -W : p > .85 ? ((p - .85) / .15) * W : 0, y = 330;
  g.save(); g.globalAlpha = a; g.translate(x, 0); g.fillStyle = 'rgba(8,5,18,.86)'; g.fillRect(0, y - 70, W, 140); g.fillStyle = b.c; g.fillRect(0, y - 70, W, 5); g.fillRect(0, y + 65, W, 5);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = b.c; g.shadowBlur = 24; g.fillStyle = b.c; g.font = '900 28px sans-serif'; g.fillText(b.sub, W / 2, y - 34);
  let z = 58; g.font = `900 ${z}px serif`; while (z > 24 && g.measureText(b.s).width > W - 40) g.font = `900 ${(z -= 4)}px serif`; g.fillStyle = '#fff'; g.fillText(b.s, W / 2, y + 20); g.restore();
}
function say(s, c, d = 1.6, z = 42) { texts = texts.filter((x) => x.y !== 250); texts.push({ s, c, t: 0, d, y: 250, z }); }

function fmt(n) { n = Math.floor(n); if (n < 100000) return n.toLocaleString('en-US'); const u = ['万', '億', '兆', '京', '垓', '秭', '穣', '溝', '澗', '正', '載', '極']; let i = -1, x = n; while (x >= 10000 && i < u.length - 1) { x /= 10000; i++; } return (x >= 100 ? Math.floor(x) : x.toFixed(1)) + u[i]; }
const SERIF = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
/* 幅に収まるように文字を縮める */
function fit(g, s, size, max) { g.font = `900 ${size}px ${SERIF}`; const w = g.measureText(s).width; return w > max ? Math.floor(size * max / w) : size; }
function text(g, s, x, y, size, col, glow, align = 'center') { g.font = `900 ${size}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif`; g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = size / 6; g.strokeStyle = '#05030a'; g.strokeText(s, x, y); g.save(); if (glow) { g.shadowColor = glow; g.shadowBlur = 16; } g.fillStyle = col; g.fillText(s, x, y); g.restore(); }

const bgCache = {};
function background(area) {
  if (bgCache[area]) return bgCache[area];
  const D = window.DATA, endless = area >= D.AREAS.length, a = endless ? { sky: ['#05030f', '#2a0a3c'], fog: '#c07bff', id: 'endless' } : D.AREAS[area];
  const cv = document.createElement('canvas'); cv.width = W + 120; cv.height = H + 120; const g = cv.getContext('2d'); g.translate(60, 60);
  let q = g.createLinearGradient(0, 0, 0, 600); q.addColorStop(0, a.sky[0]); q.addColorStop(1, a.sky[1]); g.fillStyle = q; g.fillRect(-60, -60, W + 120, H + 120);
  window.ART.glowDot(g, FX, 220, 420, a.fog, .25);
  const rnd = (i) => { const x = Math.sin(i * 91.7 + area * 13.3) * 43758.5; return x - Math.floor(x); };
  const sil = (col, base, amp, kind) => { g.fillStyle = col; g.beginPath(); g.moveTo(-60, H); g.lineTo(-60, base); for (let x = -60, i = 0; x <= 780; i++) { const w = 30 + rnd(i + base) * 55, h = rnd(i * 3 + base) * amp;
    if (kind === 'hill') g.quadraticCurveTo(x + w / 2, base - h, x + w, base - rnd(i + 5) * 20);
    else if (kind === 'tree') { g.lineTo(x + w * .4, base - h * .3); g.lineTo(x + w * .5, base - h - 60); g.lineTo(x + w * .6, base - h * .3); g.lineTo(x + w, base); }
    else if (kind === 'tomb') { g.lineTo(x + w * .3, base); g.lineTo(x + w * .3, base - h * .6); g.quadraticCurveTo(x + w * .55, base - h, x + w * .8, base - h * .6); g.lineTo(x + w * .8, base); }
    else if (kind === 'pillar') { g.lineTo(x + w * .25, base); g.lineTo(x + w * .25, base - h - 40); g.lineTo(x + w * .65, base - h - 40 - rnd(i) * 30); g.lineTo(x + w * .65, base); g.lineTo(x + w, base); }
    else if (kind === 'castle') { g.lineTo(x, base - h); g.lineTo(x + w * .3, base - h); g.lineTo(x + w * .45, base - h - 70); g.lineTo(x + w * .6, base - h); g.lineTo(x + w * .9, base - h); g.lineTo(x + w * .9, base); }
    else { g.lineTo(x + w * .5, base - h * 1.4); g.lineTo(x + w, base - rnd(i + 2) * 40); } x += w; } g.lineTo(780, H); g.fill(); };
  const k = a.bg || { plain: 'hill', cave: 'peak', forest: 'tree', swamp: 'tree', grave: 'tomb', desert: 'hill', volcano: 'peak', peak: 'peak', abyss: 'pillar', clock: 'castle', castle: 'castle', heaven: 'pillar', hell: 'tomb', star: 'hill', titan: 'pillar', void: 'peak' }[a.id] || 'peak';

  if (a.id === 'plain') { g.fillStyle = '#e8f0d8'; g.beginPath(); g.arc(560, 110, 40, 0, TAU); g.fill(); }
  if (['castle', 'heaven', 'hell', 'star', 'void', 'endless'].includes(a.id) || (a.ch >= 4 && a.ch % 2)) { g.save(); g.shadowColor = a.fog; g.shadowBlur = 50; g.fillStyle = '#030207'; g.beginPath(); g.arc(FX, 230, 150, 0, TAU); g.fill(); g.restore(); }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${rnd(i) * .5})`; g.fillRect(rnd(i + 200) * W, rnd(i + 400) * 280, 2, 2); }
  g.globalAlpha = .55; sil('#0d0a18', 430, 150, k); g.globalAlpha = .9; sil('#080610', 500, 100, k); g.globalAlpha = 1;
  q = g.createLinearGradient(0, 470, 0, H); q.addColorStop(0, '#161020'); q.addColorStop(1, '#040307'); g.fillStyle = q; g.fillRect(-60, 495, W + 120, 330);
  g.strokeStyle = a.fog; g.globalAlpha = .25; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(FX, 520, 110 + i * 80, 22 + i * 15, 0, 0, TAU); g.stroke(); } g.globalAlpha = .45; g.beginPath(); g.ellipse(HX, 710, 105, 17, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
  return (bgCache[area] = { cv, fog: a.fog });
}
/* 絵の左右の余白に、同じ景色を折り返して敷く（土地か大きさが変わった時だけ描く） */
let backKey = '';
function backdrop(cv, bg, area, dim) {
  const box = cv.parentElement; if (!box) return;
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  const key = [area, w, h, dim].join(); let back = box.querySelector('#backdrop');
  if (back && backKey === key) return;
  if (!back) { back = document.createElement('canvas'); back.id = 'backdrop'; box.prepend(back); }
  backKey = key; back.width = w; back.height = h;
  const g = back.getContext('2d'), k = Math.min(w / cv.width, h / cv.height), cw = cv.width * k, ch = cv.height * k, x = (w - cw) / 2, y = (h - ch) / 2;
  const put = (dx, flip) => { g.save(); g.translate(dx, y); if (flip) { g.translate(cw, 0); g.scale(-1, 1); } g.drawImage(bg.cv, 60, 60, W, H, 0, 0, cw, ch); g.restore(); };
  put(x, false); for (let i = 1; i * cw - cw < x; i++) { put(x - cw * i, i % 2 === 1); put(x + cw * i, i % 2 === 1); }
  const side = (x0, x1) => { const q = g.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, 'rgba(0,0,0,.3)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); };
  if (x > 1) { side(0, x); side(w, w - x); }
  if (dim) { g.fillStyle = dim > 1 ? 'rgba(4,0,10,.8)' : 'rgba(10,0,40,.42)'; g.fillRect(0, 0, w, h); }
}
function drawFx(g, f) {
  const p = f.t / f.d, glowDot = window.ART.glowDot; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = f.c; g.fillStyle = f.c; g.shadowColor = f.c; g.shadowBlur = 22;
  if (f.k === 'ring') { g.globalAlpha = 1 - p; g.lineWidth = 24 * (1 - p) + 2; g.beginPath(); g.ellipse(FX, FY, p * 480, p * 360, 0, 0, TAU); g.stroke(); }
  if (f.k === 'meteor') { if (p < .4) { const k = 1 - p / .4, x = FX + k * 270, y = FY - k * 420; for (let i = 0; i < 10; i++) glowDot(g, x + i * 17, y - i * 26, 80 - i * 7, i < 3 ? '#ffe9a0' : f.c, 1 - i / 11); } else { const k = (p - .4) / .6; glowDot(g, FX, FY, 100 + k * 260, f.c, 1 - k); glowDot(g, FX, FY, 60 + k * 120, '#fff0b0', 1 - k); } }
  if (f.k === 'bolt') { g.globalAlpha = 1 - p; for (let j = 0; j < 3; j++) { let x = FX + (j - 1) * 130, y = -20; const pts = [[x, y]]; while (y < FY + 60) { y += 48; x += (FX - x) * .2 + R(-45, 45); pts.push([x, y]); } for (const [lw, c] of [[13, f.c], [4, '#fff']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); } glowDot(g, x, y, 110, f.c, .7); } }
  if (f.k === 'spikes') { g.globalAlpha = 1 - p * p; const k = Math.min(1, p * 4); for (let i = 0; i < 11; i++) { const x = FX - 220 + i * 44, h = (100 + (i * 61) % 170) * k; g.beginPath(); g.moveTo(x - 28, 540); g.lineTo(x + (i - 5) * 9, 540 - h * 1.7); g.lineTo(x + 28, 540); g.globalAlpha = (1 - p * p) * .55; g.fill(); g.lineWidth = 2; g.stroke(); } }
  if (f.k === 'void') { const r = p < .65 ? (p / .65) * 135 : 135 * (1 - (p - .65) / .35); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#050009'; g.shadowBlur = 55; g.beginPath(); g.arc(FX, FY, Math.max(0, r), 0, TAU); g.fill(); g.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = i * .8 + p * 9; g.beginPath(); g.arc(FX, FY, Math.max(1, r + 18 + i * 16 * (1 - p)), a, a + 1.5); g.stroke(); } }
  if (f.k === 'rift') { const o = p < .35 ? p / .35 : 1 - (p - .35) / .65; g.translate(FX, FY); g.rotate(-.5); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-600, 0); g.quadraticCurveTo(0, -90 * o, 600, 0); g.quadraticCurveTo(0, 90 * o, -600, 0); g.fill(); g.lineWidth = 12 * o; g.stroke(); for (let i = -3; i <= 3; i++) { g.lineWidth = 3 * o; g.beginPath(); g.moveTo(i * 76, 0); g.lineTo(i * 110 + 25, (i % 2 ? 1 : -1) * 150 * o); g.stroke(); } }
  if (f.k === 'clock') { g.globalAlpha = Math.min(1, (1 - p) * 3); g.translate(FX, FY); g.lineWidth = 4; for (const r of [210, 188]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.fillRect(-3, -182, 6, 22); } g.save(); g.rotate(Math.min(p, .25) * 25); g.fillRect(-4, -145, 8, 145); g.restore(); for (let i = 0; i < Math.min(12, p * 18); i++) { g.save(); g.rotate(i * 2.4); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-200, 0); g.quadraticCurveTo(0, -9, 200, 0); g.quadraticCurveTo(0, 2, -200, 0); g.fill(); g.restore(); } }
  if (f.k === 'wave') { g.globalAlpha = 1 - p; for (let i = 0; i < 4; i++) { g.lineWidth = 18 - i * 3; g.beginPath(); const x = HX + (FX - HX) * Math.min(1.2, p * 2.2) - i * 55; g.arc(x - 90, FY, 130 + i * 15, -1, 1); g.stroke(); } }
  if (f.k === 'slashes') { g.globalAlpha = 1 - p; for (let i = 0; i < 4; i++) { if (p * 8 < i) continue; g.save(); g.translate(FX + Math.sin(i * 5) * 55, FY + Math.cos(i * 3) * 55); g.rotate(i * 1.9 - .7); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-210, 0); g.quadraticCurveTo(0, -20 * (1 - p), 210, 0); g.quadraticCurveTo(0, 4, -210, 0); g.fill(); g.lineWidth = 3; g.stroke(); g.restore(); } }
  if (f.k === 'pillar') { const w = 190 * Math.sin(Math.min(1, p * 1.4) * Math.PI); const q = g.createLinearGradient(FX - w, 0, FX + w, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.5, '#fffbe0'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(FX - w, -60, w * 2, 610); }
  if (f.k === 'bubbles') { g.globalAlpha = 1 - p; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(FX + Math.sin(i * 4.7) * 150, FY + 130 - p * (150 + (i * 37) % 190) + Math.cos(i) * 30, 8 + (i * 7) % 24, 0, TAU); g.lineWidth = 3; g.stroke(); g.globalAlpha = (1 - p) * .3; g.fill(); g.globalAlpha = 1 - p; } }
  if (f.k === 'slash') { g.globalAlpha = 1 - p; g.translate(FX + f.x, FY + f.y); g.rotate(f.a); g.fillStyle = '#fff'; const l = 200 * Math.min(1, p * 5); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -15 * (1 - p), l, 0); g.quadraticCurveTo(0, 4, -l, 0); g.fill(); g.lineWidth = 3; g.stroke(); }
  if (f.k === 'guard') { g.globalAlpha = 1 - p; g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i / 6) * TAU, r = 135 + p * 25; g.lineTo(HX + Math.cos(a) * r, HY + 10 + Math.sin(a) * r); } g.stroke(); g.globalAlpha *= .15; g.fill(); }
  if (f.k === 'column') { g.globalAlpha = (1 - p) * .7; const q = g.createLinearGradient(0, H, 0, 200); q.addColorStop(0, f.c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(HX - 80 * (1 - p * .5), 200, 160 * (1 - p * .5), 520); }
  g.restore();
}

function render(g, game, t, rdt, mini) {
  const dt = slow > 0 ? rdt * .35 : rdt; slow -= rdt; zoom = Math.max(0, zoom - rdt * 1.6);
  if (!game.rush) rushing = false;
  const s = game.s, bg = background(s.area), A = window.ART, e = game.enemy;
  g.save();
  if (mini) { g.drawImage(bg.cv, 0, 190, W + 120, 400, 0, 0, W, MH); g.translate(360, 0); g.scale(MK, MK); g.translate(-360, -MY); }
  if (zoom > 0) { const z = 1 + Math.min(1, zoom) * .14; g.translate(FX - 70, FY + 60); g.scale(z, z); g.translate(70 - FX, -FY - 60); }
  if (shake > .5 && opts.shake) { const q = opts.shakeSoft ? shake * .4 : shake; g.translate(R(-q, q), R(-q, q)); const z = 1 + q * .0015; g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2); }
  shake *= Math.pow(.004, dt);
  if (!mini) { g.drawImage(bg.cv, -60, -60); backdrop(g.canvas, bg, s.area, game.fever && game.fever.mode === 'swarm' ? 2 : game.rush ? 1 : 0); }
  if (game.rush) { g.fillStyle = 'rgba(10,0,40,.42)'; g.fillRect(-60, -60, W + 120, H + 120); g.save(); g.strokeStyle = '#9ffcff'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { const y = (i * 131 + t * 40) % H, x = W - ((t * (900 + (i % 5) * 220) + i * 233) % (W + 300)); g.globalAlpha = .28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 150, y); g.stroke(); } g.restore(); }
  for (let i = 0; i < 26; i++) { const x = (i * 173 + Math.sin(t + i) * 30) % W, y = H - ((t * (16 + (i % 7) * 8) + i * 97) % H); g.fillStyle = i % 3 ? bg.fog : '#f0c46a'; g.globalAlpha = .22 + .25 * Math.sin(t * 3 + i); g.fillRect(x, y, 3, 3); } g.globalAlpha = 1;
  hurtT -= dt; lunge -= dt; heroHurt -= dt;
  const drawFoe = (en, alpha, scale) => {
    const size = 600 * en.def.art[3] * (en.boss ? .9 : en.elite ? .96 : .84), bob = Math.sin(t * (en.boss ? 1.6 : 2.4)) * (en.st.stun ? 0 : 8);
    const flying = ['bat', 'wisp', 'ghost', 'eye', 'wheel', 'harpy', 'god', 'crystal', 'jelly', 'book', 'sword', 'phoenix', 'voidling', 'whale', 'reaper'].includes(en.def.art[0]);
    const y = flying ? FY - 10 + bob * 2 : 525 - size * .285 + bob * .4;
    let ox = 0, oy = 0, rot = 0;
    if (alpha === 1) {
      ox = knock * .9 + Math.max(0, 1 - en.age * 3.2) * 330; rot = knock * .0022;
      if (foeRush) { const p = foeRush.t / foeRush.d; ox -= Math.sin(p * Math.PI) * (foeRush.big ? 270 : 165); oy -= Math.sin(p * Math.PI) * (foeRush.big ? 90 : 22); rot -= Math.sin(p * Math.PI) * .12; }
      if (game.rush) { oy -= 55 + Math.sin(t * 9) * 8; rot += Math.sin(t * 13) * .06 + .1; }
    } else if (dying) { const p = dying.t / dying.d; if (dying.boss) { ox = R(-14, 14) * (1 - p); oy = p * p * 60; } else { ox = p * 330; oy = -Math.sin(p * Math.PI * .8) * 190; rot = p * dying.spin; } }
    g.save(); g.globalAlpha = alpha; g.translate(FX + ox + (hurtT > 0 ? R(-12, 12) : 0), Math.max(FY - 30, Math.min(FY + 60, y)) + oy); g.rotate(rot); g.scale(scale * (1 + (hurtT > 0 ? .06 : 0)), scale * (1 - (hurtT > 0 ? .05 : 0)));
    if (en.elite) A.glowDot(g, 0, 0, 270, '#ff9a20', .4 + .15 * Math.sin(t * 4));
    if (en.def.rare) A.glowDot(g, 0, 0, 260, '#ffe27a', .5 + .3 * Math.sin(t * 6));
    if (en.enraged) A.glowDot(g, 0, 0, 280, '#ff3a10', .45);
    if (en.charge > 0) { A.glowDot(g, 0, 0, 150 + (en.chargeT - en.charge) * 60, '#ff2040', .75); g.translate(R(-5, 5), R(-5, 5)); }
    const sp = A.sprite(en.def, en.tint); g.drawImage(sp, -size / 2, -size / 2, size, size);
    if (hurtT > 0 && alpha === 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5; g.drawImage(sp, -size / 2, -size / 2, size, size); }
    g.restore();
    if (alpha === 1 && en.barrier > 0) { g.save(); g.strokeStyle = '#c9a0ff'; g.shadowColor = '#8a40ff'; g.shadowBlur = 30; g.lineWidth = 6; g.fillStyle = 'rgba(90,30,160,.22)'; g.beginPath(); g.ellipse(FX, FY, 215, 235, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); }
    if (alpha === 1 && en.st.stun) for (let i = 0; i < 4; i++) A.glowDot(g, FX + Math.cos(t * 5 + i * 1.57) * 100, FY - 150 + Math.sin(t * 5 + i * 1.57) * 22, 18, '#ffe86a');
    if (alpha === 1) for (const [k, c] of [['burn', '#ff6a1f'], ['poison', '#a6ff3a']]) if (en.st[k] && Math.random() < dt * 25) burst(FX + R(-90, 90), FY + R(-30, 110), c, 1, 40, { g: -260, s: 8 });
  };
  knock *= Math.pow(.002, dt); if (foeRush && (foeRush.t += dt) >= foeRush.d) foeRush = null;
  if (e && !e.done) drawFoe(e, 1, 1);
  if (dying) { dying.t += dt; const p = dying.t / dying.d; if (p < 1) drawFoe(dying.en, Math.min(.99, 1.4 * (1 - p)), dying.boss ? 1 + p * .3 : 1 - p * .35); else dying = null; }
  const [px, py, pr] = heroPose(dt);
  if (act) { trail.push([px, py, pr]); if (trail.length > 7) trail.shift(); } else if (trail.length) trail.shift();
  if (trail.length > 1) {
    if (!ghost) { ghost = document.createElement('canvas'); ghost.width = ghost.height = 300; }
    const gg = ghost.getContext('2d'); gg.clearRect(0, 0, 300, 300); gg.save(); gg.translate(150, 150); gg.scale(.5, .5); A.hero(gg, t, window.DATA.rankup(s.lv).i, 0); gg.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < trail.length - 1; i += 2) { const [x, y, r] = trail[i]; g.save(); g.globalAlpha = .1 + i * .035; g.translate(HX + x, HY + y); g.rotate(r); g.drawImage(ghost, -276, -276, 552, 552); g.restore(); } g.restore();
  }
  g.save(); g.translate(HX + px + (heroHurt > 0 ? R(-10, 10) - 22 : 0), HY + py); g.rotate(pr); g.scale(.92, .92);
  if (game.hero.hp <= 0) { g.globalAlpha = .35; g.rotate(-.5); }
  const burstOn = game.hero.burstT > 0, aw = (s.awaken && s.awaken.n) || 0;
  if (aw) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < Math.min(6, aw); i++) { const c = ['#9ffcff', '#ff8ae0', '#ffe66a', '#b6ff9a', '#c58bff', '#ffffff'][i]; g.strokeStyle = c; g.shadowColor = c; g.shadowBlur = 14; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 20, 120 + i * 11, 34 + i * 7, Math.sin(t * .7 + i) * .5, t * (1 + i * .2), t * (1 + i * .2) + 4.2); g.stroke(); } g.restore(); }
  if (burstOn) { A.glowDot(g, 0, 0, 260, '#9ffcff', .5 + .2 * Math.sin(t * 18)); if (Math.random() < dt * 60) burst(HX + R(-110, 110), HY + R(-40, 150), Math.random() < .5 ? '#9ffcff' : '#ff8ae0', 1, 50, { g: -520, s: 9 }); g.scale(1.1, 1.1); }
  const ls = s.line ? window.CORE.lineStageOf(s) : 0; const gt = ['weapon', 'armor', 'charm'].map((k) => Math.floor(s.gear[k] / 10));
  A.lineage(g, s.line, ls, t, false); A.gearLook(g, ...gt, t, lunge, false); if (A.masoLook) A.masoLook(g, s, t, lunge, false); A.hero(g, t, window.DATA.rankup(s.lv).i, lunge); A.gearLook(g, ...gt, t, lunge, true); A.crestLook(g, s, t, lunge); A.lineage(g, s.line, ls, t, true); if (A.masoLook) A.masoLook(g, s, t, lunge, true); g.restore();
  if (game.hero.shield > 0) { g.save(); g.strokeStyle = '#7fe8ff'; g.shadowColor = '#3ad0ff'; g.shadowBlur = 20; g.lineWidth = 4; g.fillStyle = 'rgba(60,180,255,.14)'; g.beginPath(); g.ellipse(HX, HY, 135, 165, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); }
  if (game.hero.buffs.atk && Math.random() < dt * 30) burst(HX + R(-80, 80), HY + R(0, 140), '#ff8a3a', 1, 30, { g: -380, s: 7 });
  list.forEach((f) => (f.t += dt)); list = list.filter((f) => f.t < f.d); list.forEach((f) => f.t >= 0 && drawFx(g, f));
  g.save(); g.globalCompositeOperation = 'lighter'; for (const p of absorb) { p.t += dt; if (p.t < 0) continue; const k = Math.min(1, p.t / .55), q = k * k; A.glowDot(g, p.x + (HX - p.x) * q, p.y + (HY - 10 - p.y) * q - Math.sin(k * Math.PI) * 120, 16 * (1 - k * .5), p.c, 1); } g.restore(); absorb = absorb.filter((p) => p.t < .55);
  g.save(); g.globalCompositeOperation = 'lighter'; for (const p of parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = 1 - p.t / p.l; if (a <= 0) continue; g.globalAlpha = a; g.fillStyle = p.c; if (p.sh) { g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx)); g.fillRect(-p.s * 2, -p.s / 4, p.s * 4 * a, p.s / 2); g.restore(); } else { g.beginPath(); g.arc(p.x, p.y, p.s * a, 0, TAU); g.fill(); } } g.restore(); parts = parts.filter((p) => p.t < p.l);
  for (const n of nums) { n.t += dt; const z = n.s * (1 + Math.max(0, .14 - n.t) * 6); g.globalAlpha = Math.max(0, Math.min(1, (1 - n.t) * 3)); text(g, n.v, n.x, n.y - n.t * 80, z, n.c, n.s > 40 ? n.c : null); if (n.tag) text(g, n.tag, n.x, n.y - n.t * 80 - z * .9, 24, n.c); g.globalAlpha = 1; } nums = nums.filter((n) => n.t < 1);
  g.restore();
  if (flash) { g.globalAlpha = flash.a * (!opts.shake ? .35 : opts.shakeSoft ? .6 : 1); g.fillStyle = flash.c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; flash.a -= dt * 3; if (flash.a <= 0) flash = null; }
  if (mini) return miniHud(g, game, dt);
  /* 上部の敵情報 */
  if (e && !e.done) {
    const D = window.DATA, el = D.ELEMENTS[e.def.el];
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, W, e.boss ? 132 : 104);
    const hp = `HP ${fmt(Math.max(0, e.hp))}`, title = `${e.boss ? '【BOSS】' : e.def.rare ? '【希少】' : ''}${e.name}  Lv${e.lv}`;
    g.font = `900 22px ${SERIF}`; const room = 696 - g.measureText(`HP ${fmt(e.max)}`).width - 24 - 24;
    text(g, title, 24, 42, fit(g, title, 31, room), e.boss ? '#ffb0b8' : e.elite ? '#ffc060' : e.def.rare ? '#ffe27a' : '#fff', null, 'left');
    const known = s.kills[e.def.id] > 0 || e.elite;
    text(g, `${el.n}属性　弱点:${known ? D.WEAK[e.def.el].map((x) => D.ELEMENTS[x].n).join('・') || 'なし' : e.boss ? D.WEAK[e.def.el].map((x) => D.ELEMENTS[x].n).join('・') || 'なし' : '？'}`, 696, 94, 22, el.c, null, 'right');
    bar(g, 24, 55, 672, 18, e.hp / e.max, '#ff7a86', '#8c0f2e');
    if (e.barrier > 0) bar(g, 24, 75, 672, 5, e.barrier / (e.max * .22), '#e0c8ff', '#7a30d0');
    const names = { burn: '燃焼', poison: '毒', stun: 'ひるみ', weak: '衰弱', break: '防御崩し' };
    text(g, Object.keys(e.st).map((k) => names[k]).join(' '), 24, 94, 22, '#ffd08a', null, 'left');
    text(g, hp, 696, 42, 22, '#ddd', null, 'right');
    if (e.boss) { if (e.charge > 0) { bar(g, 24, 104, 672, 20, 1 - e.charge / e.chargeT, '#fff08a', '#ff2a2a'); text(g, window.CORE.has(game.s, 'parry') ? '大技 ！ 見切るか盾で防げ' : '大技 ！ 盾かひるみで防げ', 360, 121, 21, '#fff'); } else text(g, e.def.trait === 'god' ? '再生・激昂・大技' : { charge: '大技を使う', regen: '再生する', barrier: '障壁を張る', breath: '強烈な息吹', armor: '硬い鎧', multi: '三連撃と再生', enrage: '激昂する' }[e.def.trait] || '', 360, 122, 22, '#c9bedd'); }
    const info = abilLine(e), ay = e.boss ? 132 : 104;
    if (info) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, ay, W, 30); text(g, info, 24, ay + 22, info.length > 34 ? 18 : 21, e.boss ? '#ffc8e0' : '#ffe0b0', null, 'left'); }
    const an = game.analysis(); if (an) text(g, `解析${an}：与ダメ+${an * 10}% 被ダメ-${an * 6}%`, 24, (e.boss ? 156 : 122) + (info ? 30 : 0), 21, '#8ff0ff', null, 'left');
    if (e.life) text(g, `逃走まで ${Math.ceil(e.life - e.age)}秒`, 360, 140, 24, '#ffe27a');
  }
  if (banner) { banner.t += dt; const p = banner.t; if (p < .9) { g.save(); g.globalAlpha = Math.min(1, (.9 - p) * 5); const x = W / 2 - (1 - Math.min(1, p * 7)) * 500; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 160, W, 54); g.fillStyle = banner.c; g.fillRect(0, 160, W, 3); g.fillRect(0, 211, W, 3); text(g, banner.n, x, 200, 38, '#fff', banner.c); g.restore(); } else banner = null; }
  texts.forEach((x) => (x.t += dt)); texts = texts.filter((x) => x.t < x.d);
  for (const x of texts) { g.globalAlpha = Math.min(1, (x.d - x.t) * 3); text(g, x.s, 360, x.y + (x.y === 250 ? 30 : -x.t * 25), x.z * (1 + Math.max(0, .15 - x.t) * 4), x.c, x.c); g.globalAlpha = 1; }
  comboT -= dt; if (comboT <= 0) combo = 0;
  drawBig(g, dt);
  if (combo > 2) text(g, combo + ' HIT', 700, 650, 32 + Math.min(18, combo), '#ffe27a', '#ff6a00', 'right');
}
function abilLine(e) {
  const C = window.CORE, E = window.DATA.ELEMENTS, res = e.res ? `　耐性:${E[e.res].n}${e.sres ? '・' + C.STN[e.sres] : ''}` : '';
  if (e.lord !== undefined) return `回廊の主　能力:${e.sig.length}種（${e.def.hint}）`;
  if (e.abil) return `【${e.walker ? '回廊' : e.elite ? '番人級' : C.RANKN[e.rank] || '回廊級'}】${e.abil.map((a) => C.MOB[a][0]).join('・')}${res}`;
  if (e.boss && e.res) return `${e.sig ? `能力:${e.sigName}` : '主'}${res}`;
  return '';
}
function miniHud(g, game, dt) {
  const e = game.enemy, max = window.CORE.heroStats(game.s).hp, h = game.hero;
  if (e && !e.done) { const title = `${e.boss ? '【BOSS】' : ''}${e.name}`; text(g, title, 14, 30, fit(g, title, 24, 374), e.boss ? '#ffb0b8' : '#fff', null, 'left'); bar(g, 400, 14, 306, 18, e.hp / e.max, '#ff7a86', '#8c0f2e'); if (e.charge > 0) { bar(g, 400, 38, 306, 14, 1 - e.charge / e.chargeT, '#fff08a', '#ff2a2a'); text(g, '大技！', 392, 54, 22, '#ff8a8a', null, 'right'); } }
  bar(g, 14, 270, 230, 18, h.hp / max, '#6fe8a0', '#136a46'); text(g, 'HP', 252, 286, 19, '#cfe', null, 'left');
  texts.forEach((x) => (x.t += dt)); texts = texts.filter((x) => x.t < x.d);
  for (const x of texts) if (x.y === 250) { g.globalAlpha = Math.min(1, (x.d - x.t) * 3); text(g, x.s, 360, 130, Math.min(46, x.z * .65), x.c, x.c); g.globalAlpha = 1; }
  banner = null; comboT -= dt; if (comboT <= 0) combo = 0;
}
function bar(g, x, y, w, h, r, a, b) { g.fillStyle = '#000c'; g.fillRect(x, y, w, h); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, r)), h - 4); g.strokeStyle = '#f0c46a99'; g.lineWidth = 1.5; g.strokeRect(x, y, w, h); }
function reset() { act = null; trail = []; knock = 0; foeRush = null; slow = 0; zoom = 0; rushing = false; absorb = []; parts = []; list = []; nums = []; texts = []; dying = null; banner = null; big = null; flash = null; shake = 0; combo = 0; }

window.FXS = { celebrate, aim, toCanvas, toWorld, FX, FY, MH, W, H, unlock, SFX, event, kill, levelUp, say, render, fmt, reset, set options(o) { opts = o; } };
})();
