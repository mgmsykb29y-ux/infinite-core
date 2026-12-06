/* 暴走への参加：操作に合わせて場面が進み、追撃は短く速くなる。報酬は変わらない。画面に依存しない
   f.live は「いま画面で見ていて、操作を受け付けている」しるし。画面側が毎回立てる */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage19.js') : root.CORE;
const hooks = C.hooks, P = C.Game.prototype;

/* 数値の調整はここ */
const PLAY = {
  rush: 3.2, gap: .05, auto: 0, pace: .8,          /* 追撃の秒数 / なぞりの間隔 / おまかせの斬撃を速める分 */
  down: C.FEVER.down, show: C.FEVER.show,                     /* 締めの余韻 / 結果発表を閉じるまで（型の習得がある時は長いまま） */
  stuck: 9,                                /* 画面側の操作が届かないまま、この秒数を超えたら通常の進み方に戻す */
  ranks: [[100, '神速'], [65, '烈'], [38, '鋭']],
  /* 群れの場面：主 → 竜巻 → 収束 → 魔矢。割合は大群の一掃の絵の区切り */
  phase: { lord: [.095, .385], spin: [.395, .655], hold: [.665, .845], bow: [.855, .95] },
};
const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), notice15: false });
/* 旧版で暴走を使っていた人には、操作が増えたことを一度だけ知らせる */
hooks.sanitize = (raw, s) => { prevClean(raw, s); s.notice15 = raw.notice15 === undefined ? raw.bursts > 0 : raw.notice15 === true; s.settings.rampage = (raw.settings || {}).rampage !== false; };
const live = (g) => !!(g.fever && g.fever.live);

P.slashRank = (n) => (PLAY.ranks.find((r) => n >= r[0]) || [0, ''])[1];
const tick = P.tick;
P.tick = function (dt) {
  const f = this.fever;
  if (!f) return tick.call(this, dt);
  if (!f.live) { delete f.step; delete f.want; f.freeze = false; }
  const t0 = f.t, d0 = f.delay, m0 = f.mode, r = this.rush;
  /* 短くした分、おまかせの斬撃は速くする */
  if (f.live && r && r.auto && r.phase === 'slash') r.acc += dt * PLAY.auto;
  const out = tick.call(this, dt);
  if (this.fever !== f) return out;
  if (f.live) {
    if (m0 === 'swarm' && f.mode === 'swarm') {
      /* 操作が一つ済んだら次の場面へ飛ぶ。受付中は場面の終わりで待つ */
      /* 演出は元の流れのまま、操作の間隔が広がるよう少しゆっくり進める。操作の場面の終わりでは、次を待つ */
      delete f.want; f.t = t0 + (f.t - t0) * PLAY.pace;
      if (f.step && PLAY.phase[f.step]) { f.t = Math.min(f.t, PLAY.phase[f.step][1] * f.max); if ((f.waited = (f.waited || 0) + dt) > PLAY.stuck) delete f.step; }
    }
    if (f.freeze && d0 > 0 && (f.frozen = (f.frozen || 0) + dt) < PLAY.stuck + (f.chapter ? 9 : 0)) f.delay = d0;
    if (m0 !== f.mode && f.mode === 'down') f.wait = PLAY.down;
    if (m0 !== f.mode && f.mode === 'result' && !(f.result && (f.result.passive || f.result.rank))) f.wait = PLAY.show;
  }
  return out;
};

const brk = P.breakCore;
P.breakCore = function (auto) { const ok = brk.call(this, auto); if (ok && live(this)) this.rush.t = this.rush.max = PLAY.rush; return ok; };
const gap = P.rushGap;
P.rushGap = function () { return live(this) ? PLAY.gap : gap.call(this); };
/* 斬数：速くなぞるほど多く数える。ダメージの計算に使う数（r.n）と上限は今まで通り */
const slash = P.slash;
P.slash = function (auto = false) {
  const r = this.rush; if (!live(this) || !r || r.phase !== 'slash') return slash.call(this, auto);
  const v = auto ? 0 : this.stroke || 0, gain = () => (auto ? (this.rng() < .35 ? 2 : 1) : v > 3.2 ? 3 : v > 1.5 ? 2 : 1) + (this.rng() < .08 ? 3 : 0);
  const before = r.show || r.n;
  if (r.n < this.rushMax()) { const n = r.n; r.show = before + gain(); const ok = slash.call(this, auto); if (!ok || r.n === n) r.show = before; return ok; }
  if (!auto) r.auto = false;
  if (!this.enemy || this.enemy.done || r.since < this.rushGap()) return false;
  r.since = 0; r.show = before + gain(); this.emit({ t: 'slash', n: r.show, auto }); return true;
};
const finish = P.finish;
P.finish = function (auto = false) {
  const r = this.rush, f = this.fever, n = r && (r.show || r.n), ok = finish.call(this, auto);
  if (ok && f && f.live) { f.slashes = n; this.emit({ t: 'slashes', n, rank: this.slashRank(n) }); }
  return ok;
};

Object.assign(C, { PLAY });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
