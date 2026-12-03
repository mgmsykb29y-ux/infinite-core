/* 融合の固有効果と触媒、主の素材と武具、戦闘道具、追想戦、特殊個体。画面に依存しない */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./stage12.js') : root.CORE, D = node ? require('./data4.js') : root.DATA, D5 = node ? require('./data5.js') : root.DATA5;
const { SKILL, Game, hooks } = C, P = Game.prototype;
const { PAIR, SEC, CAT, CREST, BITEMS, PAST, PASTEND } = D5;

/* ---------- 融合の固有効果 ----------
   新しく作る（作り直す）融合技は id が fx|・fy| で始まる。以前に作った fz|・fh| はそのまま */
const key = (a, b) => [a, b].sort().join('+');
const PAIRS = Object.fromEntries(PAIR.map((p) => [key(p.a, p.b), p]));
const NSTAT = { none: 'break', fire: 'burn', water: 'break', wind: 'break', earth: 'break', thunder: 'stun', ice: 'stun', light: 'weak', dark: 'weak', poison: 'poison', blood: 'weak', space: 'break', time: 'stun' };
const STN = { burn: '燃焼', poison: '毒', weak: '弱体', break: '防御崩し', stun: 'ひるみ' };
/* 攻撃がないと意味のない効果。守りや回復の技に付いたときは、小さな攻撃も足す */
const NEEDPOW = ['burnUp', 'stack', 'twice', 'extra', 'shieldDmg', 'chargeUp', 'stunUp', 'fullUp', 'debuffUp', 'healDmg', 'pierce', 'lowFoe', 'lowSelf', 'crit3', 'firstUp', 'longUp', 'execTwice', 'grow', 'charge', 'stunPierce', 'noRes', 'weakHit', 'noEvade', 'noWall', 'drainShield', 'stunCrit', 'feast', 'burstTwice', 'carryOver', 'statusUp', 'powUp'];
const needsPow = (f) => NEEDPOW.some((k) => f[k] !== undefined);
function parseCat(c) { if (!c || c === '-') return null; const [i, sig] = c.split('.'); return CAT[sig] && CREST[+i] ? { i: +i, sig } : null; }
function addFx(k, f, rank) {
  if (!k.pow && needsPow(f)) k.pow = +(2 + rank * .25).toFixed(2);
  if (f.quick) k.cd = Math.max(3, +(k.cd * f.quick).toFixed(1));
  if (f.statusUp) { if (k.st) k.st = [k.st[0], Math.min(1, +(k.st[1] + .2).toFixed(2)), +(k.st[2] * 1.4).toFixed(1)]; else if (f.stat) k.st = [f.stat, .7, f.stat === 'stun' ? 1.8 : 9]; }
  k.fxs.push(f);
}
function withEffects(k, pair, catId) {
  k.fxs = []; k.unique = true;
  if (pair) { k.react = pair.n; k.reactD = pair.d; addFx(k, pair.f, k.rank); }
  const c = parseCat(catId);
  if (c) { const [n, d, f] = CAT[c.sig]; k.cat = { i: c.i, sig: c.sig, n, d }; addFx(k, f, k.rank); k.d += `　触媒「${CREST[c.i][0]}」：${d}。`; k.n = `${k.n}・${n}`; }
  return k;
}
function ensureUnique(id) {
  if (typeof id !== 'string' || !(id.startsWith('fx|') || id.startsWith('fy|'))) return null;
  const part = id.split('|');
  if (part[0] === 'fy') {
    const [, hid, r, cat = '-'] = part, b = C.ensure(`fh|${hid}|${r}`); if (!b || !SEC[hid]) return null;
    const k = { ...b, id }, [d, f] = SEC[hid];
    k.d = `${b.d}。専用効果：${d}。`;
    return withEffects(k, { n: '秘伝', d, f }, cat);
  }
  if (part.length < 7) return null;
  const [, p, q, type, mix, r, cat] = part, b = C.ensure(`fz|${p}|${q}|${type}|${mix}|${r}`); if (!b) return null;
  const k = { ...b, id };
  let pair = PAIRS[key(p, q)];
  if (b.react && p !== q) pair = { n: b.react, d: b.reactD, f: {} }; /* 今までの反応19通り */
  else if (!pair && (p === 'none' || q === 'none')) {
    const el = p === 'none' ? q : p, st = NSTAT[el];
    pair = { n: el === 'none' ? '純核' : `${D.ELEMENTS[el].n}核`, d: `${STN[st]}が起きやすく、長く続く`, f: { statusUp: 1, stat: st, ...(el === 'none' ? { powUp: .15 } : {}) } };
  }
  if (!b.react && pair) { k.n = `${pair.n}の${b.n.split('の').pop()}`; k.d = `【融合】${D.ELEMENTS[p].n}と${D.ELEMENTS[q].n}の力。固有効果「${pair.n}」：${pair.d}。`; }
  else k.d = b.d;
  return withEffects(k, pair, cat);
}
hooks.ensure = ensureUnique;
const modern = (id) => id.startsWith('fz|') ? `fx|${id.slice(3)}|-` : id.startsWith('fh|') ? `fy|${id.slice(3)}|-` : id;
const rootOf = (id) => id.replace(/(\+|\*[ab])+$/, '');
const bare = (id) => rootOf(id).split('|').slice(0, rootOf(id).startsWith('fy|') ? 3 : rootOf(id).startsWith('fh|') ? 3 : 6).join('|').replace(/^fx\|/, 'fz|').replace(/^fy\|/, 'fh|');
const owners = (s) => [...Object.keys(s.skills), ...Object.keys(s.evolved)];
const prevFusion = C.fusion, prevFuse = C.fuse;
const catOk = (s, c) => { const x = parseCat(c); return !!(x && (s.bmat[x.i] || 0) >= 1 && C.bossInfo(x.i).sig.concat('base').includes(x.sig)); };
function catalysts(s) {
  const out = [];
  for (let i = 0; i < CREST.length; i++) { if (!(s.bmat[i] > 0)) continue; const sig = C.bossInfo(i).sig; for (const k of sig.length ? sig : ['base']) out.push({ id: `${i}.${k}`, i, sig: k, n: CAT[k][0], d: CAT[k][1], mat: CREST[i][0], have: s.bmat[i] }); }
  return out;
}
C.fusion = (s, a, b, cat) => {
  const f = prevFusion(s, a, b); if (!f) return null;
  const use = cat && catOk(s, cat) ? cat : '-';
  const id = modern(f.id) .replace(/\|-$/, '|' + use), out = C.ensure(id), base = bare(id);
  const had = owners(s).find((x) => bare(x) === base);
  return { ...f, id, out, cat: use === '-' ? null : use, owned: !!had, had: had ? C.hooks.alias(s, rootOf(had)) : null, ok: C.has(s, 'fuse') && !had && !f.low && !f.sealed && s.gold >= f.cost.gold && s.mats[f.cost.mat] >= f.cost.n };
};
C.fuse = (s, a, b, ev, cat) => {
  const f = C.fusion(s, a, b, cat); if (!f || !f.ok) return null;
  s.gold -= f.cost.gold; s.mats[f.cost.mat] -= f.cost.n; s.fusions++; if (f.secret) s.secrets[f.out.secret] = 1;
  if (f.cat) s.bmat[parseCat(f.cat).i]--;
  C.learn(s, f.id, ev); s.skills[f.id].lv = Math.max(s.skills[f.id].lv, Math.floor((s.skills[a].lv + s.skills[b].lv) * .4));
  return f.id;
};
C.suggestFusion = (s) => {
  const ids = Object.keys(s.skills).filter((id) => s.skills[id].lv >= 5).sort((a, b) => SKILL[b].rank - SKILL[a].rank || s.skills[b].lv - s.skills[a].lv).slice(0, 24);
  let best = null;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const f = C.fusion(s, ids[i], ids[j]); if (f && f.ok) { const v = f.rank * 10 + (f.secret ? 25 : 0) - i * .1; if (!best || v > best.v) best = { a: ids[i], b: ids[j], v }; } }
  return best;
};
/* 作り直し：持っている融合技に固有効果を付ける、または触媒を付け替える。レベルと熟練は引き継ぐ */
function remakeInfo(s, id, cat) {
  const k = SKILL[id]; if (!s.skills[id] || !k || !/^f[xyzh]\|/.test(id)) return null;
  const root = rootOf(id), old = parseCat(root.startsWith('fx|') ? root.split('|')[6] : root.startsWith('fy|') ? root.split('|')[3] : null);
  const m = modern(root), use = cat && catOk(s, cat) ? cat : old ? `${old.i}.${old.sig}` : '-';
  const next = m.split('|').slice(0, m.startsWith('fy|') ? 3 : 6).join('|') + '|' + use, nid = next + id.slice(root.length), out = C.ensure(nid);
  const rank = SKILL[root] ? C.ensure(root).rank : k.rank, cost = { gold: Math.floor(180 * Math.pow(rank + 1, 2.8) * .5), mat: Math.max(0, Math.min(s.unlocked, rank * 4, D.MAIN - 1)), n: 6 + rank * 4 };
  const changed = nid !== id, useCat = changed && cat && catOk(s, cat);
  return { id: nid, out, cost, root, next, cat: useCat ? cat : null, changed, ok: changed && !!out && C.has(s, 'fuse') && s.gold >= cost.gold && s.mats[cost.mat] >= cost.n };
}
function remake(s, id, cat, ev) {
  const r = remakeInfo(s, id, cat); if (!r || !r.ok) return null;
  s.gold -= r.cost.gold; s.mats[r.cost.mat] -= r.cost.n; if (r.cat) s.bmat[parseCat(r.cat).i]--;
  const mv = (x) => (x === r.root || x.startsWith(r.root + '+') || x.startsWith(r.root + '*') ? r.next + x.slice(r.root.length) : x);
  const me = s.skills[id]; delete s.skills[id]; s.skills[r.id] = me;
  s.evolved = Object.fromEntries(Object.entries(s.evolved).map(([a, b]) => [mv(a), mv(b)]));
  s.slots = s.slots.map((x) => (x === id ? r.id : x));
  if (s.marks && s.marks.on && s.marks.on[r.root] !== undefined) { s.marks.on[r.next] = s.marks.on[r.root]; delete s.marks.on[r.root]; }
  if (SKILL[r.id].secret) s.secrets[SKILL[r.id].secret] = 1;
  s.remakes++; ev && ev({ t: 'remade', id: r.id });
  return r.id;
}

/* ---------- 主の素材と、主の武具 ---------- */
const CRESTMAX = 5, NEEDMAT = 5;
const crestScale = (lv) => 1 + .15 * (lv - 1);
const cfx = (s, k) => { const i = s.crestOn; if (!(i >= 0) || !s.crest[i]) return 0; const v = CREST[i][3][k]; return v ? v * crestScale(s.crest[i]) : 0; };
const crestCost = (i) => Math.floor(250 * Math.pow(i + 2, 2.1));
function crestInfo(s, i) {
  const lv = s.crest[i] || 0, have = s.bmat[i] || 0;
  if (!lv) { const gold = crestCost(i); return { lv, have, need: NEEDMAT, gold, stone: 0, ok: have >= NEEDMAT && s.gold >= gold }; }
  const stone = lv + 1, gold = Math.floor(crestCost(i) * lv * .6);
  return { lv, have, need: 0, gold, stone, max: lv >= CRESTMAX, ok: lv < CRESTMAX && s.stones >= stone && s.gold >= gold };
}
function forgeCrest(s, i, ev) {
  const q = crestInfo(s, i); if (!q.ok) return false;
  s.gold -= q.gold; if (q.need) s.bmat[i] -= q.need; s.stones -= q.stone; s.crest[i] = q.lv + 1; if (s.crestOn < 0) s.crestOn = i;
  ev && ev({ t: 'crest', i, lv: q.lv + 1 }); return true;
}
const wearCrest = (s, i) => { if (i >= 0 && !s.crest[i]) return false; s.crestOn = i; return true; };

/* ---------- 戦闘道具：1枠。1回の戦いに1回 ---------- */
const BITEM = Object.fromEntries(BITEMS.map((x) => [x.id, x]));
const biGold = (b) => Math.floor(120 * Math.pow(Math.max(...Object.keys(b.need).map(Number)) + 2, 1.7));
const canMake = (s, id) => { const b = BITEM[id]; return !!b && s.gold >= biGold(b) && Object.entries(b.need).every(([i, n]) => (s.bmat[i] || 0) >= n) && (s.bitems[id] || 0) < 99; };
function makeItem(s, id) {
  if (!canMake(s, id)) return false; const b = BITEM[id];
  s.gold -= biGold(b); for (const [i, n] of Object.entries(b.need)) s.bmat[i] -= n; s.bitems[id] = (s.bitems[id] || 0) + 1; if (!s.bslot) s.bslot = id; return true;
}
P.itemLimit = function () { return cfx(this.s, 'x_item2') ? 2 : 1; };
P.canBattleItem = function () {
  const s = this.s, id = s.bslot, e = this.enemy; if (!id || !(s.bitems[id] > 0) || !e || e.done || e.hp <= 0 || this.hero.hp <= 0 || id === 'revive') return false;
  if (this.recall && this.recall.rules.includes('noitem')) return false;
  return (this.itemUses || 0) < this.itemLimit();
};
const spend = (g) => { const s = g.s, id = s.bslot; g.itemUses = (g.itemUses || 0) + 1; s.bitems[id]--; if (!s.bitems[id]) delete s.bitems[id]; s.bitemsUsed++; g.emit({ t: 'bitem', id, n: BITEM[id].n }); };
P.useBattleItem = function () {
  if (!this.canBattleItem()) return false;
  const s = this.s, id = s.bslot, e = this.enemy, h = this.hero, max = C.heroStats(s).hp; spend(this);
  if (id === 'potion') { h.hp = Math.min(max, h.hp + max * .5); this.emit({ t: 'heal', v: Math.round(max * .5) }); }
  if (id === 'ward') { h.shield = Math.max(h.shield, Math.round(max * .8)); h.shieldT = 10; this.emit({ t: 'shield', v: h.shield }); }
  if (id === 'surge') { s.burst = 100; this.emit({ t: 'burstready' }); }
  if (id === 'rewind') for (const k in this.cds) this.cds[k] = 0;
  if (id === 'wedge') { e.barrier = 0; e.st.break = { t: 15, atk: 0 }; if (e.sg) e.sg.veil = 99; }
  if (id === 'hush') { e.charge = 0; e.chargeCd = 14; e.st.stun = { t: 2.5 }; this.emit({ t: 'interrupt' }); }
  if (id === 'flame') { this.direct(Math.min(e.max * .12, this.effAtk() * 14), 'fire'); if (this.enemy === e && !e.done) e.st.burn = { t: 14, atk: this.effAtk() * 1.6 }; }
  if (id === 'venom') e.st.poison = { t: 25, atk: this.effAtk() * 2.2 };
  if (id === 'mirror') e.mirrorT = 10;
  if (id === 'horn') e.horn = true;
  if (id === 'salt') this.salted = true;
  return true;
};
function autoItem(g) {
  const s = g.s, id = s.bslot, e = g.enemy, h = g.hero; if (!g.canBattleItem() || !(e.boss || e.elite || e.king)) return;
  const max = C.heroStats(s).hp, low = h.hp < max * .4;
  const when = { potion: low, ward: e.charge > 0 && !h.shield, surge: s.burst < 60 && e.boss && C.has(s, 'burst'), rewind: e.boss && e.age > 8 && s.slots.filter((x) => x && g.cds[x] > 3).length >= 3, wedge: e.barrier > 0, hush: e.charge > 0, flame: e.age > 3, venom: e.age > 3, mirror: e.age > 3, horn: e.age > 1, salt: e.age > 1 && C.has(s, 'eat') };
  if (when[id]) g.useBattleItem();
}

/* ---------- 追想戦：倒した主の過去と、縛りをつけて戦う。操作はすべて手動 ---------- */
const RULES = { noheal: '回復禁止', noshield: '盾禁止', time90: '制限時間90秒', slot3: 'スキルは左の3枠だけ', noelem: '主と同じ属性の技は禁止', noburst: '魔核解放禁止', noitem: '戦闘道具禁止', bigup: '大技の傷が1.5倍', half: 'HP半分で開始', cd13: '再使用が1.3倍' };
const RKEYS = Object.keys(RULES);
function recallRules(i, st) {
  const out = []; const el = D.AREAS[i].boss.el;
  for (let k = 0; out.length < st; k++) { const r = RKEYS[(i * 3 + k * 7 + Math.floor(k / 10)) % RKEYS.length]; if (!out.includes(r) && !(r === 'noelem' && el === 'none') && !(r === 'half' && out.includes('noheal')) && !(r === 'noheal' && out.includes('half'))) out.push(r); }
  return out;
}
const recallNext = (s, i) => Math.min(3, (s.recall[i] || 0) + 1);
const canRecall = (s, i) => i >= 0 && i < D.AREAS.length && !!s.beaten[i] && C.has(s, 'recall');
const canRematch = (s, i) => i >= 0 && i < D.AREAS.length && !!s.beaten[i];
P.rematch = function (i) { if (!canRematch(this.s, i) || !this.setArea(i)) return false; this.bossMode = true; this.rematching = true; this.enemy = null; this.wait = .8; this.reset(); this.cds = {}; return true; };
P.startRecall = function (i, st = recallNext(this.s, i)) {
  if (!canRecall(this.s, i) || st < 1 || st > recallNext(this.s, i)) return false;
  const back = this.s.area; if (!this.rematch(i)) return false;
  this.recall = { i, st, rules: recallRules(i, st), back }; return true;
};
const endRecall = (g) => { g.recall = null; };
const RSTR = [.65, .75, .85];
function empower(g, e) {
  const s = g.s, { i, st } = g.recall, a = D.AREAS[i];
  /* いま挑んでいる前線の主と同じくらいの強さまで底上げする */
  const own = a.hidden ? a.ai : i, ai = Math.max(own, Math.min(D.MAIN - 1, s.unlocked - 1)), fa = D.AREAS[ai], next = D.AREAS[ai + 1];
  const lv = Math.max(e.lv, fa.lv + Math.round((next && !next.hidden ? next.lv - fa.lv : 12) * .85));
  const x = C.enemyStats(a.boss, e.lv, 'boss', own), y = C.enemyStats(a.boss, lv, 'boss', ai), f = RSTR[st - 1];
  e.max = e.hp = Math.round(e.max * Math.max(1, y.hp / x.hp) * f); e.atk = Math.round(e.atk * Math.max(1, y.atk / x.atk) * f); e.dfn = Math.round(e.dfn * Math.max(1, y.def / x.def));
  e.lv = lv; e.ai = ai; e.name = a.boss.n; e.tint = 190; e.recall = true;
}

/* ---------- 特殊個体：合わせて約1% ---------- */
const SPECIAL = {
  treasure: { n: '宝持ち', p: .0025, c: '#ffd45a', d: '20秒で逃げる。魔晶と素材をたっぷり持っている' },
  veteran: { n: '古強者', p: .0025, c: '#ff8a5a', d: '体力と攻撃が高い。素材10倍と主の素材' },
  twin: { n: '双子影', p: .002, c: '#a78bff', d: '一度倒しても立ち上がる。経験値4倍' },
  merchant: { n: '行商魔物', p: .002, c: '#6fe8a0', d: '襲ってこない。取引するか、戦うか選べる' },
  king: { n: '色違いの王', p: .001, c: '#ff6ad5', d: 'とても強い王。討てば称号と大きな報酬' },
};
const SPKEYS = Object.keys(SPECIAL);
function makeSpecial(g, e, k) {
  const q = SPECIAL[k]; e.special = k; e.name = `${q.n}・${e.def.n}`;
  if (k === 'treasure') { e.life = e.age + 20; e.gold *= 25; }
  if (k === 'veteran') { e.max = e.hp = e.max * 3; e.atk = Math.round(e.atk * 1.35); e.tint = 20; }
  if (k === 'twin') { e.exp *= 4; e.tint = 260; e.twin = 1; }
  if (k === 'merchant') { e.peace = 8; e.tint = 120; e.offer = merchantOffer(g); }
  if (k === 'king') { e.king = true; e.max = e.hp = e.max * 7; e.atk = Math.round(e.atk * 1.8); e.exp *= 12; e.gold *= 20; e.tint = 300; e.life = 45; e.elite = false; e.chargeCd = 6; }
  g.emit({ t: 'special', k, name: e.name });
}
function merchantOffer(g) {
  const s = g.s, price = Math.round((5 + 1.5 * s.lv) * 18), list = [{ k: 'item', n: '道具の包み（経験の書と素材箱）' }, { k: 'bmat', n: '倒した主の素材×1' }];
  if (C.has(s, 'mark')) list.push({ k: 'mark', n: '刻印1つ' });
  return { price, ...list[Math.floor(g.rng() * list.length)] };
}
const bossPick = (g) => { const list = g.s.beaten.map((v, i) => (v && CREST[i] ? i : -1)).filter((i) => i >= 0); return list.length ? list[Math.floor(g.rng() * list.length)] : -1; };
P.trade = function () {
  const e = this.enemy, s = this.s; if (!e || e.special !== 'merchant' || !(e.peace > 0) || e.done) return false;
  const q = e.offer; if (s.gold < q.price || (q.k === 'bmat' && bossPick(this) < 0)) return false;
  s.gold -= q.price; let got = q.n;
  if (q.k === 'item') { s.items.exp = Math.min(999, (s.items.exp || 0) + 1); s.items.mats = Math.min(999, (s.items.mats || 0) + 1); }
  if (q.k === 'bmat') { const i = bossPick(this); s.bmat[i] = (s.bmat[i] || 0) + 1; got = CREST[i][0] + '×1'; }
  if (q.k === 'mark') C.giveMark(s, (x) => this.emit(x));
  s.specials.merchant = (s.specials.merchant || 0) + 1; this.emit({ t: 'traded', got }); e.done = true; this.enemy = null; this.wait = .8; return true;
};
P.provoke = function () { const e = this.enemy; if (!e || !(e.peace > 0)) return false; e.peace = 0; return true; };

/* 戦いに直接与える傷（遅れて当たる追撃など） */
P.direct = function (v, el = 'none') {
  const e = this.enemy; if (!e || e.done || e.hp <= 0) return 0;
  const d = Math.max(1, Math.round(v)); e.hp -= d; this.emit({ t: 'dmg', v: d, el, extra: true });
  if (e.hp <= 0) this.win(); return d;
};

/* ---------- 保存 ---------- */
C.UNLOCKS.push({ k: 'bmat', area: 6, n: '主の素材と製作' }, { k: 'recall', area: 14, n: '追想戦' });
C.UNLOCKS.sort((a, b) => a.area - b.area);
const prevExtra = hooks.extra, prevClean = hooks.sanitize, prevFx = hooks.fx, prevPrepare = hooks.prepare;
hooks.extra = () => ({ ...prevExtra(), bmat: {}, stones: 0, crest: {}, crestOn: -1, bitems: {}, bslot: '', bitemsUsed: 0, recall: {}, specials: {}, remakes: 0, fxSeen: 1 });
hooks.sanitize = (raw, s) => {
  prevClean(raw, s);
  const int = (v, max) => (Number.isFinite(v) && v > 0 ? Math.floor(Math.min(v, max)) : 0);
  const byBoss = (o, max) => Object.fromEntries(Object.keys(o || {}).filter((k) => CREST[+k] && String(+k) === k).map((k) => [k, int(o[k], max)]).filter((x) => x[1]));
  s.bmat = byBoss(raw.bmat, 9999);
  /* 前の版ですでに倒した主の分は、まとめて受け取れる */
  if (!raw.bmat) s.beaten.forEach((v, i) => { if (v && CREST[i]) s.bmat[i] = 3; });
  s.stones = int(raw.stones, 1e6); s.crest = byBoss(raw.crest, CRESTMAX); s.crestOn = Number.isInteger(raw.crestOn) && s.crest[raw.crestOn] ? raw.crestOn : -1;
  s.bitems = Object.fromEntries(BITEMS.map((b) => [b.id, int((raw.bitems || {})[b.id], 99)]).filter((x) => x[1])); s.bslot = BITEM[raw.bslot] ? raw.bslot : ''; s.bitemsUsed = int(raw.bitemsUsed, 1e9);
  s.recall = byBoss(raw.recall, 3); s.specials = Object.fromEntries(SPKEYS.map((k) => [k, int((raw.specials || {})[k], 1e9)]).filter((x) => x[1])); s.remakes = int(raw.remakes, 1e9);
  for (const k of ['autoItem', 'calm']) s.settings[k] = !!(raw.settings || {})[k];
};
hooks.prepare = (raw) => { if (prevPrepare) prevPrepare(raw); Object.keys(raw.skills || {}).forEach((id) => C.ensure(id)); };
const FXKEYS = new Set(['gold', 'def', 'hp', 'crit', 'status', 'atk', 'burst', 'care', 'boss', 'swing', 'mats', 'exp', 'cdr', 'critdmg', 'full', 'low', 'luck', 'eatTime', 'gain', 'elem', 'parry', 'skill']);
hooks.fx = (s, k) => prevFx(s, k) + (FXKEYS.has(k) && s.crest ? cfx(s, k) : 0);

/* ---------- 戦闘 ---------- */
const o = {};
for (const k of ['spawn', 'use', 'hit', 'hurt', 'win', 'lose', 'tick', 'eat', 'setArea', 'retreat', 'canUse', 'canBurst', 'autoUse', 'spdRate', 'unleash']) o[k] = P[k];
const maxhp = (g) => C.heroStats(g.s).hp;
const heal = (g, v, spill) => { const h = g.hero, max = maxhp(g); if (h.hp <= 0 || v <= 0) return; const room = max - h.hp; h.hp = Math.min(max, h.hp + v); g.emit({ t: 'heal', v: Math.round(v) }); if (spill && v > room) guard(g, v - room); };
const guard = (g, v) => { const h = g.hero, max = maxhp(g); h.shield = Math.round(Math.min(max * 1.2, h.shield + v * (1 + cfx(g.s, 'x_shield')))); h.shieldT = Math.max(h.shieldT || 0, 8); };

P.setArea = function (i) { const r = o.setArea.call(this, i); if (r) { this.recall = null; this.rematching = false; this.later = []; } return r; };
P.retreat = function () { this.recall = null; this.rematching = false; return o.retreat.call(this); };
P.spawn = function () {
  o.spawn.call(this);
  const s = this.s, e = this.enemy; if (!e) return;
  this.itemUses = 0; this.later = []; this.fxUsed = {}; this.stacks = {}; this.nine = 0; this.dodges = 0; this.alts = 0;
  if (this.recall) {
    if (e.boss && s.area === this.recall.i) {
      empower(this, e); const r = this.recall.rules;
      if (r.includes('half')) this.hero.hp = Math.min(this.hero.hp, maxhp(this) / 2);
      if (r.includes('noshield')) this.hero.shield = 0;
      this.emit({ t: 'recall', i: this.recall.i, st: this.recall.st, rules: r });
    } else this.recall = null;
  }
  if (!e.boss && !e.elite && !e.def.rare && !e.mutant && !e.bounty && !e.nameless && e.lord === undefined && s.unlocked >= 6 && this.trial == null) {
    let r = this.rng(), k = null; for (const x of SPKEYS) { if (r < SPECIAL[x].p) { k = x; break; } r -= SPECIAL[x].p; }
    if (k) makeSpecial(this, e, k);
  }
  /* 持ち越した守り */
  if (this.carry) { const v = this.carry; this.carry = 0; heal(this, maxhp(this) * v); guard(this, maxhp(this) * v); }
  if (this.carryPoison) { this.carryPoison = false; e.st.poison = { t: 12, atk: this.effAtk() }; }
  if (cfx(s, 'x_start')) guard(this, maxhp(this) * cfx(s, 'x_start'));
  if (cfx(s, 'x_delay')) { e.timer += cfx(s, 'x_delay'); e.chargeCd += cfx(s, 'x_delay'); }
  if (cfx(s, 'x_slow')) e.def = { ...e.def, spd: e.def.spd * (1 + cfx(s, 'x_slow')) };
  if (e.sg) { if (cfx(s, 'x_mute')) for (const k of ['veil', 'mirage', 'seal', 'strip', 'chill', 'sap', 'shift']) if (typeof e.sg[k] === 'number') e.sg[k] += cfx(s, 'x_mute'); }
};
P.canUse = function (i) {
  if (!o.canUse.call(this, i)) return false;
  const r = this.recall; if (!r || !this.enemy.recall) return true;
  if (r.rules.includes('slot3') && i >= 3) return false;
  if (r.rules.includes('noelem')) { const k = SKILL[this.s.slots[i]], el = D.AREAS[r.i].boss.el; if (k.el === el || k.el2 === el) return false; }
  return true;
};
P.canBurst = function () { return o.canBurst.call(this) && !(this.recall && this.recall.rules.includes('noburst')); };
P.autoUse = function () { if (this.recall) return; return o.autoUse.call(this); };
P.unleash = function () { const r = o.unleash.call(this); if (r && cfx(this.s, 'x_burstTime')) this.hero.burstT += cfx(this.s, 'x_burstTime'); return r; };
P.spdRate = function () { const h = this.haste; return o.spdRate.call(this) * (h && h.t > 0 ? h.m : 1) * (1 - cfx(this.s, 'x_atkSpd')); };

/* 融合技を使う前の威力の倍率 */
function before(g, k, e, m) {
  const h = g.hero, ratio = h.hp / maxhp(g);
  for (const f of k.fxs) {
    if (f.burnUp && e.st.burn) m.mul *= 1 + f.burnUp;
    if (f.stack) { const n = g.stacks[k.id] || 0; m.mul *= 1 + f.stack * n; g.stacks[k.id] = Math.min(3, n + 1); }
    if (f.chargeUp && e.charge > 0) m.mul *= 1 + f.chargeUp;
    if (f.stunUp && e.st.stun) m.mul *= 1 + f.stunUp;
    if (f.fullUp) m.mul *= 1 + f.fullUp * Math.max(0, ratio * 2 - 1);
    if (f.debuffUp) m.mul *= 1 + f.debuffUp * Object.keys(e.st).length;
    if (f.lowFoe && e.hp < e.max * f.lowFoe[0]) { m.mul *= 1 + f.lowFoe[1]; m.sure = true; }
    if (f.lowSelf) m.mul *= 1 + f.lowSelf * Math.max(0, 1 - ratio);
    if (f.powUp) m.mul *= 1 + f.powUp;
    if (f.crit3 && g.rng() < f.crit3) { m.mul *= 3; g.emit({ t: 'sig', text: `${k.react || '融合'}！ 威力3倍`, good: true }); }
    if (f.firstUp && e.age < 5) m.mul *= 1 + f.firstUp;
    if (f.longUp) m.mul *= 1 + f.longUp * Math.min(1, e.age / 60);
    if (f.pierce) m.pierce = Math.max(m.pierce, f.pierce);
    if (f.stunPierce && e.st.stun) m.pierce = 1;
    if (f.noRes) m.nores = true;
    if (f.weakHit) m.weak = true;
    if (f.noEvade) { if (e.sg) e.sg.dodge = 0; if (e.ab) e.ab.mirage = 0; }
    if (f.noWall && !e.st.break) e.st.break = { t: 3, atk: 0 };
    if (f.strip) e.barrier = 0;
  }
}
/* 使ったあとの効果 */
function after(g, k, e, dealt) {
  const h = g.hero, s = g.s, max = maxhp(g), alive = () => g.enemy === e && !e.done, ratio = () => h.hp / max, el = k.el;
  const later = (t, v) => g.later.push({ t, v, el, e }), once = (n) => !g.fxUsed[n] && (g.fxUsed[n] = true);
  for (const f of k.fxs) {
    if (f.cost && h.hp > 0) h.hp = Math.max(1, h.hp - max * f.cost);
    if (f.cleanse) { if (h.buffs.atk && h.buffs.atk.v < 0) delete h.buffs.atk; g.ward = Math.max(g.ward || 0, 6); }
    if (f.heal) heal(g, max * f.heal);
    if (f.healLow) heal(g, max * f.healLow * (1 + 2 * Math.max(0, 1 - ratio())));
    if (f.healBrink && ratio() < .35) heal(g, max * f.healBrink);
    if (f.overheal) heal(g, max * f.overheal, true);
    if (f.shield) { guard(g, max * f.shield); g.emit({ t: 'shield', v: h.shield }); }
    if (f.shieldLost) guard(g, max * f.shieldLost * Math.max(.1, 1 - ratio()));
    if (f.shieldDmg && dealt) guard(g, Math.min(max * .35, dealt * f.shieldDmg));
    if (f.healDmg && dealt) heal(g, Math.min(max * .3, dealt * f.healDmg));
    if (f.drainShield && dealt) heal(g, Math.min(max * .4, dealt * f.drainShield), true);
    if (f.regen) h.buffs.regen = { t: f.regen[1], v: f.regen[0] };
    if (f.refund) g.later.push({ t: 6, heal: f.refund });
    if (f.rewind) { const v = (g.recent || 0) * f.rewind; if (v > 0) heal(g, Math.min(max * .4, v)); g.recent = 0; }
    if (f.endure) g.endure = Math.max(g.endure || 0, f.endure);
    if (f.dodge) g.dodges = Math.min(3, (g.dodges || 0) + f.dodge);
    if (f.mirror) g.mirror = { r: f.mirror[0], t: f.mirror[1] };
    if (f.haste) g.haste = { m: f.haste[0], t: f.haste[1] };
    if (f.gauge) g.gauge(f.gauge);
    if (f.cut) for (const x in g.cds) if (x !== k.id) g.cds[x] = Math.max(0, g.cds[x] - f.cut);
    if (f.nine) g.nine = f.nine;
    if (f.ward) g.ward = f.ward;
    if (f.alt) { g.alts++; if (g.alts % 2) { if (alive()) g.direct(Math.min(e.max * .15, g.effAtk() * 9), el); } else heal(g, max * .2); }
    if (!alive()) { if (e.done && f.carryOver) g.carry = f.carryOver; if (e.done && f.feast) g.feast = true; continue; }
    if (f.twice && dealt) later(f.twice[1], dealt * f.twice[0]);
    if (f.extra) later(.35, (dealt || g.effAtk() * 3) * f.extra);
    if (f.execTwice && dealt) later(.5, dealt * f.execTwice * (1 - e.hp / e.max));
    if (f.grow && dealt) { const n = g.stacks['g' + k.id] = Math.min(5, (g.stacks['g' + k.id] || 0) + 1); for (let i = 1; i <= n; i++) later(.15 * i, dealt * f.grow * .6); }
    if (f.burstTwice && h.burstT > 0 && dealt) later(.4, dealt);
    if (f.breakSure) e.st.break = { t: 9, atk: 0 };
    if (f.burnLong) e.st.burn = { t: f.burnLong, atk: g.effAtk() };
    if (f.detonate) { if (e.st.burn) { const v = e.st.burn.atk * .4 * e.st.burn.t; delete e.st.burn; g.direct(Math.min(e.max * .12, v), 'fire'); } else e.st.burn = { t: 10, atk: g.effAtk() }; }
    if (f.slow) e.slow = { v: f.slow[0], t: f.slow[1] };
    if (f.noheal) e.noheal = f.noheal;
    if (f.dotUp) { e.dotUp = { v: f.dotUp[0], t: f.dotUp[1] }; if (!e.st.poison && !e.st.burn) e.st.poison = { t: 10, atk: g.effAtk() }; }
    if (f.ramp) { e.st.poison = { t: 16, atk: g.effAtk() }; e.ramp = e.ramp || .01; }
    if (f.para) e.para = f.para;
    if (f.delay) { if (e.charge > 0) { e.charge += f.delay; } else e.chargeCd += f.delay; e.timer += .5; }
    if (f.carry) g.carryPoison = true;
    if (f.sap && (e.sapped || 0) < 3) { e.sapped = (e.sapped || 0) + 1; e.atk = Math.round(e.atk * (1 - f.sap)); }
    if (f.defDown && (e.worn || 0) < 4) { e.worn = (e.worn || 0) + 1; e.dfn = Math.round(e.dfn * (1 - f.defDown)); }
    if (f.stun) g.status('stun', f.stun[0], f.stun[1]);
    if (f.stunCrit && g.critted) g.status('stun', 1, 1.6);
    if (f.mute && (e.abil || e.sig) && !e.muted) { e.muted = { t: f.mute, abil: e.abil, sig: e.sig }; e.abil = []; if (e.sig) e.sig = []; g.emit({ t: 'sig', text: '敵の能力を封じた', good: true }); }
    if (f.erase) { if (e.boss || e.elite) { e.charge = 0; e.chargeCd = Math.max(e.chargeCd, 0) + 12; } else e.timer += 2; }
    if (f.silence && (e.boss || e.elite)) { e.charge = 0; e.chargeCd = f.silence; } else if (f.silence) e.timer += 3;
    if (f.interrupt && e.charge > 0) { e.charge = 0; e.chargeCd = 11; g.status('stun', 1, 2); g.emit({ t: 'interrupt' }); g.direct(Math.min(e.max * .1, g.effAtk() * 8 * f.interrupt), el); }
    if (f.maxcut && (e.cuts || 0) < 3) { e.cuts = (e.cuts || 0) + 1; g.direct(Math.min(e.max * f.maxcut, g.effAtk() * 12), el); }
    if (f.gravity) g.direct(Math.min(e.hp * f.gravity, g.effAtk() * 10), el);
  }
}
P.use = function (i) {
  if (!this.canUse(i)) return false;
  const s = this.s, id = s.slots[i], k = SKILL[id], e = this.enemy, slotX = cfx(s, 'x_slot2');
  if (e.peace > 0) { e.peace = 0; e.timer = 1.5; }
  const m = { mul: 1, pierce: cfx(s, 'x_pierce'), nores: false, weak: false, sure: false };
  if (k.fxs) before(this, k, e, m);
  if (this.nextEl && this.nextEl.t > 0 && this.nextEl.els.includes(k.el)) { m.mul *= 1 + this.nextEl.v; this.nextEl = null; }
  if (k.pow) {
    if (k.hits > 1) m.mul *= 1 + cfx(s, 'x_multi');
    if (this.lastEl) m.mul *= 1 + (this.lastEl === k.el ? cfx(s, 'x_same') : cfx(s, 'x_switch'));
    if (cfx(s, 'x_double') && this.rng() < cfx(s, 'x_double')) { m.mul *= 2; this.emit({ t: 'sig', text: '虚の一撃！ 威力2倍', good: true }); }
  }
  const was = { dfn: e.dfn, shield: this.hero.shield, hp: this.hero.hp }, rec = this.recall && e.recall ? this.recall.rules : null;
  if (m.pierce) e.dfn = Math.round(e.dfn * (1 - Math.min(1, m.pierce)));
  this.fxm = m; this.dealt = 0; this.critted = false; const r = o.use.call(this, i); this.fxm = null;
  if (m.pierce && !(k.fxs && k.fxs.some((f) => f.defDown))) e.dfn = was.dfn;
  if (!r) return r;
  this.lastEl = k.el;
  const dealt = this.dealt;
  if (slotX && i === 1) this.cds[id] *= 1 - slotX;
  if (k.fxs) {
    if (!this.seenFx) this.seenFx = new Set();
    if (!this.fxUsed['b' + id] && (k.secret || k.cat)) { this.fxUsed['b' + id] = true; this.emit({ t: 'banner', id }); }
    this.emit({ t: 'fusionfx', id });
    after(this, k, e, dealt);
    for (const f of k.fxs) if (f.charge) this.nextEl = { els: f.charge.slice(0, 2), v: f.charge[2], t: 15 };
  }
  if (k.heal && cfx(s, 'x_healHit') && this.enemy === e && !e.done) this.direct(this.effAtk() * 4 * cfx(s, 'x_healHit'), 'light');
  if (k.shield && cfx(s, 'x_shield') && this.hero.shield > was.shield) this.hero.shield = Math.round(this.hero.shield * (1 + cfx(s, 'x_shield')));
  if (cfx(s, 'x_echo') && dealt && this.enemy === e && !e.done && this.rng() < cfx(s, 'x_echo')) this.later.push({ t: .3, v: dealt, el: k.el, e });
  if (cfx(s, 'x_reset') && this.rng() < cfx(s, 'x_reset')) this.cds[id] = 0;
  if (cfx(s, 'x_pro') && s.skills[id]) s.skills[id].pro += cfx(s, 'x_pro');
  if (rec) { if (rec.includes('cd13') && this.cds[id] > 0) this.cds[id] *= 1.3; if (rec.includes('noheal')) this.hero.hp = Math.min(this.hero.hp, was.hp); if (rec.includes('noshield')) this.hero.shield = 0; }
  return r;
};
P.hit = function (raw, el, opt = {}) {
  const e = this.enemy, s = this.s; if (!e || e.hp <= 0) return 0;
  const h = this.hero, m = this.fxm && !opt.auto && !opt.swing ? this.fxm : null;
  if (m) {
    raw *= m.mul;
    const cur = this.mult(el);
    if (m.nores && cur < 1) raw /= cur;
    if (m.weak && cur <= 1.2) raw *= 1.35;
  }
  if (e.mirrorT > 0) { const cur = this.mult(el); if (cur < 1.7) raw *= 1.7 / cur; }
  if (el !== 'none') raw *= 1 + cfx(s, 'x_el_' + el);
  if (cfx(s, 'x_weak') && this.mult(el) > 1.5) raw *= 1 + cfx(s, 'x_weak');
  if (cfx(s, 'x_burn') && e.st.burn) raw *= 1 + cfx(s, 'x_burn');
  if (cfx(s, 'x_poison') && e.st.poison) raw *= 1 + cfx(s, 'x_poison');
  if (cfx(s, 'x_shieldPow') && h.shield > 0) raw *= 1 + cfx(s, 'x_shieldPow');
  if (this.mult(el) < 1) raw *= 1 + cfx(s, 'x_noAdv') * (1 / this.mult(el) - 1);
  if (e.recall) raw *= 1 + cfx(s, 'x_recall');
  if (opt.auto && !opt.swing && (el === 'fire' || el === 'poison')) { if (e.dotUp) raw *= 1 + e.dotUp.v; if (e.ramp) raw *= 1 + Math.min(1.5, e.ramp / 8); if (e.st.stun && e.ramp) raw *= 1.5; }
  if (opt.swing && cfx(s, 'x_trueSight') && e.sg && e.sg.dodge > 0 && this.rng() < cfx(s, 'x_trueSight')) e.sg.dodge = 0;
  const at = this.events.length;
  if (m && m.sure) { const c = this.critRate; this.critRate = () => 1; var d = o.hit.call(this, raw, el, opt); this.critRate = c; } else d = o.hit.call(this, raw, el, opt);
  if (m) { this.dealt += d; if (this.events.slice(at).some((x) => x.t === 'dmg' && x.crit)) this.critted = true; }
  if (opt.swing && this.enemy === e && !e.done) {
    let extra = 0; if (cfx(s, 'x_swing2') && this.rng() < cfx(s, 'x_swing2')) extra = 1; if (this.triple > 0 && h.shield > 0) extra += 2;
    for (let i = 0; i < extra && this.enemy === e && !e.done; i++) o.hit.call(this, raw, el, { auto: true });
  }
  return d;
};
P.hurt = function (v, big, raw) {
  const e = this.enemy, s = this.s, h = this.hero;
  if (!raw && e && !e.done) {
    if (e.peace > 0) return;
    if (this.dodges > 0) { this.dodges--; this.emit({ t: 'dodge' }); return; }
    if (cfx(s, 'x_null') && this.rng() < cfx(s, 'x_null')) { this.emit({ t: 'dodge' }); return; }
    if (big) { v *= 1 - cfx(s, 'x_bigCut'); if (this.recall && e.recall && this.recall.rules.includes('bigup')) v *= 1.5; }
    if (cfx(s, 'x_brinkDef') && h.hp < maxhp(this) * .3) v *= 1 - cfx(s, 'x_brinkDef');
    if (this.nine > 0) v *= .6;
  }
  const was = h.hp, wasShield = h.shield;
  const r = o.hurt.call(this, v, big, raw);
  const took = Math.max(0, was - Math.max(0, h.hp)) + Math.max(0, wasShield - h.shield);
  if (!raw && took > 0) {
    this.recent = (this.recent || 0) + took;
    if (this.enemy === e && e && !e.done) {
      let back = this.mirror && this.mirror.t > 0 ? took * this.mirror.r : 0;
      if (this.nine > 0) { this.nine--; back += took * .5; }
      if (back) this.direct(Math.min(back, e.max * .06), 'ice');
      if (this.leech > 0 && this.enemy === e) heal(this, maxhp(this) * .02);
    }
  }
  return r;
};
P.lose = function () {
  const s = this.s, h = this.hero, e = this.enemy;
  if (e && !e.done) {
    const stand = this.endure && !this.fxUsed.endure ? ((this.fxUsed.endure = true), this.endure) : cfx(s, 'x_stand') && this.rng() < cfx(s, 'x_stand') ? .12 : 0;
    if (stand) { h.hp = maxhp(this) * stand; this.emit({ t: 'undying' }); return; }
    if (s.bslot === 'revive' && s.bitems.revive > 0 && (this.itemUses || 0) < this.itemLimit() && !(this.recall && this.recall.rules.includes('noitem'))) { spend(this); h.hp = maxhp(this) * .4; this.emit({ t: 'undying' }); return; }
  }
  if (this.recall && e && e.recall) {
    const i = this.recall.i, st = this.recall.st; endRecall(this); this.rematching = false; h.hp = 0; this.bossMode = false; this.enemy = null; this.wait = 2.5; this.endure = 0;
    this.emit({ t: 'recalllose', i, st }); return;
  }
  this.endure = 0; this.rematching = false;
  return o.lose.call(this);
};
P.win = function () {
  const e = this.enemy, s = this.s; if (!e || e.done) return;
  if (e.twin && !this.rush) { e.twin = 0; e.hp = e.max * .6; e.st = {}; this.emit({ t: 'sig', text: '影がもう一度立ち上がった' }); return; }
  if (e.recall && this.recall) {
    if (this.rush && !this.rush.final) { e.hp = 1; return; }
    const { i, st } = this.recall, first = (s.recall[i] || 0) < st; e.done = true; e.hp = 0;
    let mat = 0, stone = 0;
    if (st === 1) mat = first ? 3 : 1; if (st === 2) stone = first ? 3 : 2; if (st === 3) { stone = first ? 5 : 3; mat = 1; }
    s.bmat[i] = (s.bmat[i] || 0) + mat; s.stones += stone; if (first) s.recall[i] = st; s.bossWins++; s.totalKills++; delete s.analysis[this.key(e)];
    this.emit({ t: 'win', exp: 0, gold: 0, mats: 0, area: i, boss: true });
    endRecall(this); this.rematching = false; this.bossMode = false; this.wait = 2.4; if (this.resetRush) this.resetRush();
    this.emit({ t: 'recallwin', i, st, first, mat, stone }); return;
  }
  const areaBoss = e.boss && !e.bounty && !e.nameless && e.lord === undefined && !C.isEndless(s) && this.trial == null && CREST[s.area];
  const i = s.area, first = areaBoss && !s.beaten[i], k = e.special, horn = e.horn, before = areaBoss || horn ? s.mats.reduce((a, b) => a + b, 0) : 0;
  const r = o.win.call(this); if (!e.done) return r;
  this.endure = 0;
  const say = (x) => this.emit(x);
  if (areaBoss) {
    let n = first ? 3 : 1; if (cfx(s, 'x_bmat') && this.rng() < cfx(s, 'x_bmat')) n++;
    s.bmat[i] = Math.min(9999, (s.bmat[i] || 0) + n); this.rematching = false;
    if (C.has(s, 'bmat')) say({ t: 'bmat', i, n, first });
  }
  if (horn) { const got = s.mats.reduce((a, b) => a + b, 0) - before; s.mats[Math.min(D.MAIN - 1, e.ai)] += Math.max(3, got); }
  if (cfx(s, 'x_kill')) heal(this, maxhp(this) * cfx(s, 'x_kill'));
  if (k) {
    s.specials[k] = (s.specials[k] || 0) + 1; const ai = Math.min(D.MAIN - 1, C.isEndless(s) ? D.BASE - 1 : e.ai);
    if (k === 'treasure') s.mats[ai] += 40;
    if (k === 'veteran') { s.mats[ai] += 10; const b = bossPick(this); if (b >= 0) s.bmat[b] = (s.bmat[b] || 0) + 1; }
    if (k === 'king') { s.mats[ai] += 60; s.pts += 10; if (s.autoStat) C.spreadStats(s); for (let n = 0; n < 3; n++) { const b = bossPick(this); if (b >= 0) s.bmat[b] = (s.bmat[b] || 0) + 1; } s.stones += 1; }
    say({ t: 'specialwin', k });
  }
  return r;
};
P.eat = function (eff = 1) {
  const s = this.s, f = this.offer; if (!f) return o.eat.call(this, eff);
  let k = eff * (this.feast ? 2 : 1); this.feast = false;
  if (cfx(s, 'x_eatExp')) f.exp *= 1 + cfx(s, 'x_eatExp');
  if (this.salted) { this.salted = false; const rng = this.rng; let first = true; this.rng = () => { const v = rng(); if (first) { first = false; return v * .2; } return v; }; const r = o.eat.call(this, k); this.rng = rng; return r; }
  return o.eat.call(this, k);
};
const SEEK = ['ward', 'leech', 'triple'];
P.tick = function (dt) {
  const s = this.s, h = this.hero, e = this.enemy;
  for (const n of SEEK) if (this[n] > 0) this[n] -= dt;
  if (this.haste && (this.haste.t -= dt) <= 0) this.haste = null;
  if (this.mirror && (this.mirror.t -= dt) <= 0) this.mirror = null;
  if (this.nextEl) this.nextEl.t -= dt;
  if (this.recent) this.recent = Math.max(0, this.recent - this.recent * dt / 6);
  const live = e && !e.done && h.hp > 0;
  let hp0 = h.hp, foe0 = live ? e.hp : 0, cds = null;
  if (live) {
    if (e.peace > 0) {
      e.peace -= dt; if (e.peace <= 0) { this.emit({ t: 'fled' }); this.enemy = null; this.wait = .8; return; }
      for (const k in this.cds) this.cds[k] = Math.max(0, this.cds[k] - dt); return;
    }
    if (e.slow) { e.timer += dt * e.slow.v; if ((e.slow.t -= dt) <= 0) e.slow = null; }
    if (e.dotUp && (e.dotUp.t -= dt) <= 0) e.dotUp = null;
    if (e.ramp) e.ramp = e.st.poison ? e.ramp + dt : 0;
    if (e.mirrorT > 0) e.mirrorT -= dt;
    if (e.para && e.st.poison && (e.paraT = (e.paraT || 0) + dt) > 5) { e.paraT = 0; this.status('stun', 1, .9); }
    if (e.noheal > 0) e.noheal -= dt;
    if (e.muted && (e.muted.t -= dt) <= 0) { e.abil = e.muted.abil; e.sig = e.muted.sig; e.muted = null; }
    if (this.ward > 0 || cfx(s, 'x_unseal')) cds = { ...this.cds };
    for (const q of this.later) {
      q.t -= dt; if (q.t > 0 || q.gone) continue; q.gone = true;
      if (q.heal) heal(this, maxhp(this) * q.heal); else if (q.e === this.enemy && !e.done) this.direct(Math.min(q.v, e.max * .35), q.el);
    }
    this.later = this.later.filter((q) => !q.gone);
    if (this.enemy !== e || e.done) return o.tick.call(this, dt);
    if (this.recall && e.recall && this.recall.rules.includes('time90') && e.age > 90) { this.emit({ t: 'sig', text: '時間切れ' }); this.endure = 0; this.fxUsed.endure = true; this.itemUses = 9; this.lose(); return; }
    if (s.settings.autoItem && !this.recall) autoItem(this);
    hp0 = h.hp; foe0 = e.hp;
  }
  /* 追想戦は手動のみ */
  let keep = null;
  if (this.recall) { keep = [s.settings.autoBurst, s.settings.autoEat]; s.settings.autoBurst = s.settings.autoEat = false; }
  const r = o.tick.call(this, dt);
  if (keep) [s.settings.autoBurst, s.settings.autoEat] = keep;
  if (live && this.enemy === e && !e.done && h.hp > 0) {
    if (e.noheal > 0 && e.hp > foe0) e.hp = foe0;
    if (cds) { const less = this.ward > 0 ? 1 : cfx(s, 'x_unseal'); for (const k in this.cds) if (this.cds[k] > (cds[k] || 0) + .5 && !this.casting) this.cds[k] -= (this.cds[k] - (cds[k] || 0)) * less; }
    if (this.ward > 0 && h.buffs.atk && h.buffs.atk.v < 0) delete h.buffs.atk;
    if (cfx(s, 'x_regen')) h.hp = Math.min(maxhp(this), h.hp + maxhp(this) * cfx(s, 'x_regen') * dt);
    if (cfx(s, 'x_miasma') && ((e.abil && e.abil.includes('miasma')) || (e.sig && e.sig.includes('miasma')))) h.hp = Math.min(maxhp(this), h.hp + maxhp(this) * .0065 * cfx(s, 'x_miasma') * dt);
    if (this.recall && e.recall) { if (this.recall.rules.includes('noheal')) h.hp = Math.min(h.hp, hp0); if (this.recall.rules.includes('noshield')) h.shield = 0; }
  }
  return r;
};

/* 鍛錬費と強化費の戻り */
const refund = (fn, k) => function (s, ...a) { const g = s.gold, r = fn(s, ...a), spent = g - s.gold; if (spent > 0 && s.crest) s.gold += Math.floor(spent * cfx(s, k)); return r; };
C.upgradeGear = refund(C.upgradeGear, 'x_gearCost');
C.upgradeSkill = refund(C.upgradeSkill, 'x_skillCost');
C.upgradeEquipped = refund(C.upgradeEquipped, 'x_skillCost');

/* ---------- 称号 ---------- */
const past = (s) => Object.values(s.recall || {}).filter((v) => v >= 3).length;
const T = (id, n, d, val, goal, fx, fd) => ({ id, n, d, val, goal, fx, fd });
const NT = [
  T('t_past5', '記憶を拾う者', '追想の第3段階を5体の主で達成', past, 5, { exp: .06 }, '経験値+6%'),
  T('t_past20', '過去の聞き手', '追想の第3段階を20体の主で達成', past, 20, { atk: .08 }, '攻撃力+8%'),
  T('t_past70', 'すべての主を覚える者', '追想の第3段階を全70体で達成', past, 70, { atk: .1, hp: .1 }, '攻撃力と最大HP+10%'),
  T('t_king', '王を見分ける目', '色違いの王を討つ', (s) => (s.specials || {}).king || 0, 1, { luck: .1 }, '喰らうの運+10%'),
];

C.TITLES.push(...NT); for (const t of NT) C.TITLE[t.id] = t;

C.calmFx = () => false;
Object.assign(C, { PAIRS, CAT, CREST, BITEMS, BITEM, PAST, PASTEND, RULES, SPECIAL, ensureUnique, catalysts, parseCat, remakeInfo, remake, CRESTMAX, crestScale, crestInfo, forgeCrest, wearCrest, cfx, biGold, canMake, makeItem, recallRules, recallNext, canRecall, canRematch });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
