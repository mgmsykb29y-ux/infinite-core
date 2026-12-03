/* v8：要素の整理（核具・構えの廃止、道具と通貨の統合）と、進み方の調整。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage13.js') : root.CORE, D = node ? require('./data4.js') : root.DATA;
const { Game, hooks } = C, P = Game.prototype;

/* ---------- 解放の間隔をならす。核具と構えは廃止（解放しない） ---------- */
const AT = { eat: 2, core: 3, burst: 5, parry: 7, evolve: 8, bmat: 11, fuse: 13, awaken: 15, recall: 18, line: 20, blood: 24, bounty: 26, mark: 28, regalia: 32, third: 40, };
for (const u of C.UNLOCKS) if (AT[u.k] !== undefined) u.area = AT[u.k];
C.UNLOCKS.sort((a, b) => a.area - b.area);

/* ---------- 道具：似た物をまとめる ---------- */
const ITEMMAP = { pro: 'exp', gauge: 'hunt', smith: 'gold', shard: 'mats' };
const BREMOVED = ['venom', 'flame', 'horn', 'salt', 'ward', 'wedge'];
const bold = Object.fromEntries(BREMOVED.map((id) => [id, C.BITEM[id]]));
for (let i = C.ITEMS.length - 1; i >= 0; i--) if (ITEMMAP[C.ITEMS[i].id]) C.ITEMS.splice(i, 1);
for (const [a, b] of Object.entries(ITEMMAP)) C.ITEM[a] = C.ITEM[b];
for (let i = C.BITEMS.length - 1; i >= 0; i--) if (BREMOVED.includes(C.BITEMS[i].id)) C.BITEMS.splice(i, 1);
const remap = (r) => { const out = {}; for (const [k, n] of Object.entries(r || {})) { const id = ITEMMAP[k] || k; out[id] = (out[id] || 0) + n; } return out; };
function normalize(s) {
  for (const [a, b] of Object.entries(ITEMMAP)) if (s.items[a]) { s.items[b] = Math.min(999, (s.items[b] || 0) + s.items[a]); delete s.items[a]; }
  if (s.mutcore > 0) { s.proof += s.mutcore; s.mutcore = 0; }
}
for (const q of C.QUESTS) q.r = remap(q.r);
for (const h of C.HIDDEN) h.r = remap(h.r);
const q09 = C.QUESTS.find((q) => q.id === 'q09');
Object.assign(q09, { n: '主の武具を作る', from: 11, goal: 1, val: (s) => Object.keys(s.crest || {}).length });
const mission = C.mission, claim = C.claim, claimQuest = C.claimQuest;
C.mission = (s, k) => { const m = mission(s, k); return m.item ? { ...m, item: remap(m.item) } : m; };
C.claim = (s, k) => { const r = claim(s, k); normalize(s); return r && r.item ? { ...r, item: remap(r.item) } : r; };
C.claimQuest = (s, id) => { const r = claimQuest(s, id); normalize(s); return r; };

/* ---------- 通貨：変異核と回廊の証を「異界の証」にまとめる ---------- */
C.TRADES.length = 0;

/* ---------- 節目の主：8エリアごとの大きな報酬 ---------- */
const MILE = [7, 15, 23, 31, 39, 47, 55, 63];
const mileReward = (n) => ({ stones: 2 + n, proof: 4 + n * 2, items: { exp: 2, pts: 1, gold: 2 } });
function grantMiles(s, ev) {
  const got = [], sum = { stones: 0, proof: 0, items: {} };
  MILE.forEach((a, n) => {
    if (!s.beaten[a] || s.miles[a]) return; s.miles[a] = 1; const r = mileReward(n); got.push(n + 1);
    s.stones += r.stones; s.proof += r.proof; sum.stones += r.stones; sum.proof += r.proof; for (const [k, v] of Object.entries(r.items)) { C.give(s, k, v); sum.items[k] = (sum.items[k] || 0) + v; }
  });
  if (got.length && ev) ev({ t: 'mile', area: MILE[got[got.length - 1] - 1], n: got[got.length - 1], count: got.length, r: sum });
}
const nextMile = (s) => { const a = MILE.find((x) => !s.beaten[x]); return a === undefined ? null : { area: a, n: MILE.indexOf(a) + 1, left: a + 1 - s.unlocked, r: mileReward(MILE.indexOf(a)) }; };

/* ---------- 目標を3段で示す：すぐ／しばらく／ずっと ---------- */
function goals(s) {
  const out = { now: [], mid: [], long: [] };
  if (!C.isEndless(s)) { const a = D.AREAS[s.area]; out.now.push(s.beaten[s.area] ? (s.area < s.unlocked ? '次の地へ進む' : `素材「${a.mat}」を集める`) : `${a.n}の主「${a.boss.n}」を倒す`); }
  else out.now.push(`回廊の第${s.endless + 2}層へ`);
  const ready = Object.keys(C.MISSIONS).filter((k) => { const m = C.mission(s, k); return m.show && m.ready; }).length + C.QUESTS.filter((q) => C.quest(s, q).ready).length;
  if (ready) out.now.push(`使命の報酬が${ready}件受け取れる`);
  const u = C.UNLOCKS.find((x) => x.area > s.unlocked && !C.has(s, x.k));
  if (u) out.mid.push(`あと${u.area - s.unlocked}エリアで「${u.n}」が解放`);
  const m = nextMile(s); if (m) out.mid.push(`節目の主「${D.AREAS[m.area].boss.n}」まであと${m.left}エリア（追想の結晶${m.r.stones}・異界の証${m.r.proof}）`);
  if (C.has(s, 'bmat')) { const i = s.beaten.findIndex((v, k) => v && C.CREST[k] && !s.crest[k] && (s.bmat[k] || 0) >= 3); if (i >= 0) out.mid.push(`「${C.CREST[i][1]}」を作る（${C.CREST[i][0]} ${Math.min(5, s.bmat[i])}/5）`); }
  if (s.unlocked < D.BASE) out.long.push(`全${D.BASE}エリア制覇と、上位世界への到達（あと${D.BASE - s.unlocked}）`);
  else if (s.unlocked < D.MAIN) out.long.push(`上位世界を越える（あと${D.MAIN - s.unlocked}エリア）`);
  else out.long.push(`無限回廊の深みへ（現在 第${s.endless + 1}層）`);
  if (C.has(s, 'recall')) out.long.push(`追想の第3段階：${Object.values(s.recall).filter((v) => v >= 3).length}/${D.AREAS.length}体`);
  out.long.push(`主の武具：${Object.keys(s.crest).length}/${D.AREAS.length}　称号：${C.TITLES.filter((t) => C.earned(s, t.id)).length}/${C.TITLES.length}`);
  return out;
}

/* ---------- 保存 ---------- */
/* 解放を後ろへ動かした要素は、前の版ですでに届いていた人から取り上げない */
const OLD = { burst: 4, parry: 5, evolve: 6, bmat: 6, fuse: 10, awaken: 12, recall: 14 };
const prevExtra = hooks.extra, prevClean = hooks.sanitize;
hooks.extra = () => ({ ...prevExtra(), miles: {}, notice8: null, v8: 1, kept: {} });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const int = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(Math.min(v, 1e9)) : 0);
  const note = { relics: 0, gold: 0, items: 0 };
  s.v8 = 1; s.kept = Object.fromEntries(Object.keys(OLD).filter((k) => raw.v8 ? (raw.kept || {})[k] : s.unlocked >= OLD[k]).map((k) => [k, 1]));
  /* 核具は費用と素材を返す */
  for (const id of Object.keys(s.relics)) { const r = C.RELIC[id]; if (!r) continue; const c = C.relicCost(r); s.gold += c.gold; s.mats[c.mat] += c.n; note.relics++; note.gold += c.gold; }
  s.relics = {}; s.worn = []; if (Array.isArray(s.presets)) for (const p of s.presets) if (p && p.worn) p.worn = [];
  const items = raw.items || {};
  for (const [a, b] of Object.entries(ITEMMAP)) if (int(items[a])) { const n = Math.min(999, int(items[a])); s.items[b] = Math.min(999, (s.items[b] || 0) + n); note.items += n; }
  for (const id of BREMOVED) {
    const n = Math.min(99, int((raw.bitems || {})[id])); if (!n) continue;
    for (const [i, v] of Object.entries(bold[id].need)) s.bmat[i] = (s.bmat[i] || 0) + v * n;
    s.gold += C.biGold(bold[id]) * n; note.items += n;
  }
  if (BREMOVED.includes(s.bslot)) s.bslot = '';
  s.miles = Object.fromEntries(MILE.filter((a) => (raw.miles || {})[a]).map((a) => [a, 1]));
  s.notice8 = note.relics || note.items ? note : raw.notice8 && typeof raw.notice8 === 'object' ? { relics: int(raw.notice8.relics), gold: int(raw.notice8.gold), items: int(raw.notice8.items) } : null;
  normalize(s);
};

/* ---------- 戦闘 ---------- */
const tick = P.tick, win = P.win;
P.win = function () { const r = win.apply(this, arguments); normalize(this.s); grantMiles(this.s, (x) => this.emit(x)); return r; };
P.tick = function (dt) {
  if ((this.v8 = (this.v8 || 0) + dt) > 2) { this.v8 = 0; normalize(this.s); grantMiles(this.s, (x) => this.emit(x)); }
  return tick.call(this, dt);
};

/* ---------- 敵の強さの調整（tests の自動プレイで合わせた値）：[エリア番号, 倍率] ---------- */
const EASE = [[0, 1], [7, .97], [10, .86], [15, .78], [19, .65], [23, .56], [27, .59], [31, .68], [39, .75], [47, .76], [63, .85]];
const lerp = (pts, x) => { let p = pts[0]; for (const q of pts) { if (x <= q[0]) return q === p ? q[1] : p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]); p = q; } return p[1]; };
const scale = hooks.scale;
hooks.scale = (ai, kind) => { const [h, a] = scale(ai, kind), k = lerp(C.EASE, ai); return [h * k, a * Math.sqrt(k)]; };

Object.assign(C, { ITEMMAP, MILE, nextMile, mileReward, goals, EASE });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
