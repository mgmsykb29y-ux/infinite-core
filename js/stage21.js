/* 暴走の自己ベスト・章の主の特別な暴走・まとめて操作。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage20.js') : root.CORE;
const D = node ? require('./data4.js') : root.DATA;
const hooks = C.hooks, P = C.Game.prototype;

const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), best: { slash: 0, spin: 0, kill: 0 } });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const b = raw.best || {}, v = (x) => (Number.isFinite(x) && x > 0 ? Math.min(1e9, Math.round(x * 10) / 10) : 0);
  s.best = { slash: v(b.slash), spin: v(b.spin), kill: v(b.kill) };
  s.settings.light = (raw.settings || {}).light === true;
};

/* ---------- 自己ベスト：指で参加した暴走だけを数える。報酬は変わらない ---------- */
const BEST = { slash: ['最多の斬数', '斬'], spin: ['魔竜巻の最大回転', '回転'], kill: ['一度の暴走の撃破', '体'] };
P.record = function (k, v) {
  const b = this.s.best; v = Math.round(v * 10) / 10; if (!BEST[k] || !(v > b[k])) return false;
  const old = b[k]; b[k] = v; (this.news = this.news || {})[k] = { v, old }; return true;
};
const slash = P.slash;
P.slash = function (auto = false) { const r = this.rush, ok = slash.apply(this, arguments); if (ok && !auto && r && this.fever && this.fever.live) r.hand = true; return ok; };
const finish = P.finish;
P.finish = function () {
  const r = this.rush, f = this.fever, hand = r && r.hand, n = r && (r.show || r.n), ok = finish.apply(this, arguments);
  if (ok && f && f.live && hand) this.record('slash', n);
  return ok;
};
const emit = P.emit;
P.emit = function (ev) {
  if (ev.t === 'fever') this.news = null;
  if (ev.t === 'feverres') {
    const f = this.fever; if (f && f.touched && ev.r.kind === 'swarm') this.record('kill', ev.r.kills);
    ev.r.best = this.news; this.news = null;
  }
  return emit.call(this, ev);
};

/* ---------- 章の主：章の最後のエリアの主に暴走を使うと、専用の場面が入る ---------- */
const lastOfChapter = (i) => i >= 0 && i < D.MAIN && (i + 1 >= D.MAIN || D.AREAS[i + 1].ch !== D.AREAS[i].ch);
const unleash = P.unleash;
P.unleash = function () {
  const ok = unleash.apply(this, arguments), f = this.fever;
  if (ok && !this.releasing && f && f.kind === 'place' && this.bossMode && !this.recall && !this.rematching && !(this.trial >= 0 && this.trial !== null) && lastOfChapter(this.s.area)) f.chapter = D.AREAS[this.s.area].ch + 1;
  return ok;
};
const tick = P.tick;
P.tick = function (dt) {
  const f = this.fever;
  /* 専用の場面を操作している間は、互いの攻撃も止める */
  if (f && f.chapter && f.live && f.freeze) { this.hero.timer = Math.max(this.hero.timer, .2); if (this.enemy) this.enemy.timer = Math.max(this.enemy.timer, .5); }
  return tick.call(this, dt);
};

/* ---------- まとめて操作 ---------- */
function claimList(s) {
  return [...Object.keys(C.MISSIONS).filter((k) => { const m = C.mission(s, k); return m.show !== false && m.ready; }).map((k) => ['m', k]),
    ...C.QUESTS.filter((q) => { const x = C.quest(s, q); return x.ready && !x.done && s.unlocked >= q.from; }).map((q) => ['q', q.id])];
}
function claimAll(s) {
  let n = 0;
  for (let guard = 0; guard < 300; guard++) {
    const l = claimList(s); if (!l.length) break; let did = 0;
    for (const [t, k] of l) if (t === 'm' ? C.claim(s, k) : C.claimQuest(s, k)) did++;
    n += did; if (!did) break;
  }
  return n;
}
/* 低い装備から順に、払える限り鍛える */
function forgeAll(s) {
  let n = 0;
  while (n < 2000) { const k = Object.keys(C.GEAR).sort((a, b) => s.gear[a] - s.gear[b]).find((x) => { const c = C.gearCost(s, x); return s.gear[x] < C.gearCap(s) && s.gold >= c.gold && s.mats[c.mat] >= c.n; }); if (!k || !C.upgradeGear(s, k)) break; n++; }
  return n;
}
const evolveList = (s) => (C.has(s, 'evolve') ? Object.keys(s.skills).filter((id) => !C.isSealed(s, id) && C.canEvolve(s, id)) : []);
function evolveAll(s, ev) {
  const done = [];
  for (const id of evolveList(s)) if (C.canEvolve(s, id)) { const to = C.evolve(s, id, ev); if (to) done.push([id, to]); }
  return done;
}

/* 目的で絞り込む */
const PURPOSE = { all: '目的：指定なし', foe: '主の弱点を突く', care: '回復・守り', up: '今すぐ強化できる', evo: '今すぐ進化できる', spare: '未装備を強い順' };
function purpose(s, id, p) {
  const k = C.SKILL[id], me = s.skills[id];
  if (p === 'foe') { const a = D.AREAS[Math.min(s.area, D.MAIN - 1)]; return !!(k.pow && D.WEAK[a.boss.el] && D.WEAK[a.boss.el].includes(k.el)); }
  if (p === 'care') return !!(k.heal || k.shield);
  if (p === 'up') return me.lv < C.skillCap(s) && s.gold >= C.upgradeCost(s, id);
  if (p === 'evo') return C.has(s, 'evolve') && C.canEvolve(s, id);
  if (p === 'spare') return !s.slots.includes(id);
  return true;
}

Object.assign(C, { BEST, lastOfChapter, claimList, claimAll, forgeAll, evolveList, evolveAll, PURPOSE, purpose });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
