/* 戦闘への関与：弱点コアを砕く → 追撃（なぞって斬る） → 縮む輪に合わせて締める。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage3.js') : root.CORE;
const hooks = C.hooks, P = C.Game.prototype;

/* 数値の調整はここ。ボスと番人には控えめに効く */
const RUSH = { core: 6, time: 5, finish: 1.3, gap: .08, max: 40, slash: [.9, .45], base: [7, 5], per: [.25, .2], grade: [.35, .6, 1], perfect: [.15, .5], good: .85 };

const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), cores: 0, finishes: 0 });
hooks.sanitize = (raw, s) => { prevClean(raw, s); for (const k of ['cores', 'finishes']) s[k] = Number.isFinite(raw[k]) && raw[k] > 0 ? Math.floor(Math.min(raw[k], 1e12)) : 0; };

const o = {};
for (const k of ['tick', 'win', 'lose', 'setArea', 'retreat', 'challenge', 'startTrial']) o[k] = P[k];
const alive = (g) => !!(g.enemy && !g.enemy.done && g.enemy.hp > 0 && g.hero.hp > 0);
const big = (e) => e.boss || e.elite;
P.rushMax = function () { return RUSH.max; };
P.rushGap = function () { return RUSH.gap; };
P.coreDelay = function (boss) { return boss ? 20 + this.rng() * 8 : 30 + this.rng() * 10; };
P.resetRush = function () { this.core = null; this.rush = null; this.coreT = null; };
function calm(e) { e.charge = 0; e.chargeCd = Math.max(e.chargeCd, 7); }

P.breakCore = function (auto = false) {
  if (!this.core || !alive(this)) return false;
  const e = this.enemy; this.core = null; this.s.cores++;
  this.rush = { phase: 'slash', t: RUSH.time, max: RUSH.time, n: 0, since: 1, auto, acc: 0, final: false };
  calm(e); e.barrier = 0; e.st.stun = { t: 1 };
  this.emit({ t: 'rush', auto }); return true;
};
P.slash = function (auto = false) {
  const r = this.rush; if (!r || r.phase !== 'slash' || !alive(this)) return false;
  if (!auto) r.auto = false; /* 一度でも自分で斬れば、締めも自分の手に戻る */
  if (r.since < this.rushGap() || r.n >= this.rushMax()) return false;
  r.since = 0; r.n++; const e = this.enemy;
  this.emit({ t: 'slash', n: r.n, auto });
  this.hit(this.effAtk() * RUSH.slash[big(e) ? 1 : 0], 'none', { auto: true });
  return true;
};
P.finishGrade = function () { const r = this.rush; return !r || r.phase !== 'finish' ? 0 : r.t >= RUSH.perfect[0] && r.t <= RUSH.perfect[1] ? 2 : r.t <= RUSH.good && r.t > 0 ? 1 : 0; };
P.finish = function (auto = false) {
  const r = this.rush; if (!r || r.phase !== 'finish' || !alive(this)) return false;
  if (!auto && r.t > RUSH.finish - .2) return false; /* 斬っている勢いで誤って押さないように */
  const s = this.s, e = this.enemy, k = big(e) ? 1 : 0, grade = auto ? (r.auto && r.t > 0 ? 1 : 0) : this.finishGrade();
  const gold = grade ? Math.round(e.gold * (k ? grade * .25 : grade === 2 ? 8 : 3)) : 0;
  s.gold += gold;
  if (grade === 2) { s.finishes++; for (const id in this.cds) this.cds[id] = 0; this.gauge(25); }
  this.emit({ t: 'finish', grade, n: r.n, gold });
  r.final = true;
  const power = (RUSH.base[k] + r.n * RUSH.per[k]) * RUSH.grade[grade];
  delete e.st.stun;
  this.hit(this.effAtk() * power, 'none');
  this.rush = null; this.coreT = this.coreDelay(this.bossMode);
  if (this.enemy === e && !e.done) { e.st.stun = { t: 1.5 }; calm(e); }
  return true;
};

P.win = function () {
  const e = this.enemy, r = this.rush; if (!e || e.done) return;
  /* 追撃中の番人とボス、締めを待つ敵は、最後の一撃まで倒れない */
  if (r && !r.final && (big(e) || r.phase === 'finish')) { e.hp = 1; return; }
  const before = this.offer;
  o.win.call(this);
  /* コアや追撃の最中は、小さな「喰らう」を重ねて出さない */
  if ((this.core || this.rush) && this.offer && this.offer !== before && !this.offer.big) { if (C.kenOn(this.s, 'boushoku')) this.eat(.6); else this.offer = null; }
};
P.lose = function () { const r = o.lose.call(this); if (!this.enemy) this.resetRush(); return r; };
for (const k of ['setArea', 'retreat', 'challenge', 'startTrial']) P[k] = function (...a) { const r = o[k].apply(this, a); if (r !== false) this.resetRush(); return r; };

P.tick = function (dt) {
  const r = this.rush, s = this.s;
  if (r) {
    if (alive(this)) {
      const e = this.enemy; calm(e); e.st.stun = { t: 1 };
      r.since += dt;
      if (r.phase === 'slash') {
        r.t -= dt;
        if (r.auto && (r.acc += dt) >= .25) { r.acc = 0; this.slash(true); }
        if (this.rush === r && r.t <= 0) { r.phase = 'finish'; r.t = RUSH.finish; this.emit({ t: 'finishready' }); }
      } else {
        r.t -= dt;
        if (r.auto && r.t <= .6) this.finish(true); else if (r.t <= 0) this.finish(true);
      }
    }
    o.tick.call(this, dt);
    if (this.rush && this.hero.hp > 0 && (!this.enemy || this.enemy.done)) this.wait = Math.min(this.wait, .25);
    return;
  }
  o.tick.call(this, dt);
  if (!C.has(s, 'core')) return;
  if (this.coreT === null || this.coreT === undefined) this.coreT = s.cores ? this.coreDelay(this.bossMode) : 6;
  if (!alive(this) || this.rush) return;
  const e = this.enemy, c = this.core;
  if (c) {
    c.t -= dt;
    if (big(e)) e.chargeCd = Math.max(e.chargeCd, c.t + 1);
    if (s.settings.autoRush && c.t < c.max - 1.2) this.breakCore(true);
    else if (c.t <= 0 || e.charge > 0) { this.core = null; this.coreT = this.coreDelay(this.bossMode); this.emit({ t: 'corefade' }); }
    return;
  }
  /* ボスが現れたら、長く待たせない */
  if (this.bossMode && this.coreT > 14) this.coreT = 8 + this.rng() * 6;
  if ((this.coreT -= dt) <= 0 && !this.offer && !(e.charge > 0)) {
    this.core = { t: RUSH.core, max: RUSH.core, x: this.rng() * 2 - 1, y: this.rng() * 2 - 1 };
    if (big(e)) e.chargeCd = Math.max(e.chargeCd, RUSH.core + 1);
    this.emit({ t: 'core' });
  }
};

Object.assign(C, { RUSH });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
