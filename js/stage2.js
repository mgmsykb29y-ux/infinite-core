/* 操作の要素（魔核解放・喰らう・分かれ道・見切り）と、第2段階（進化・融合・属性・装備製作・覚醒） */
(function (root) {
const node = typeof module !== 'undefined';
const C = node ? require('./core.js') : root.CORE, D = node ? require('./data3.js') : root.DATA;
const { SKILL, Game, hooks } = C;
const TOP = D.RANKS.length - 1;

/* ---------- スキル追加：覚醒の固有能力 ---------- */
const S = (id, n, el, rank, type, cd, o, d) => { const k = { id, n, el, rank, type, cd, d, ...o }; D.SKILLS.push(k); SKILL[id] = k; };
S('aw1', '核覚の波動', 'none', 3, 'atk', 12, { pow: 9, st: ['stun', 1, 2] }, '【覚醒】魔核の波動で敵を打ち、動きを止める');
S('aw2', '喰界の顎', 'dark', 4, 'atk', 13, { pow: 12, drain: .5 }, '【覚醒】世界ごと喰らい、大きく回復する');
S('aw3', '不滅の核殻', 'light', 5, 'def', 16, { shield: 1, reflect: .6 }, '【覚醒】受けた力を跳ね返す、核の殻');
S('aw4', '超越の号令', 'none', 6, 'sup', 22, { atkUp: [1.2, 12], regen: [.04, 12] }, '【覚醒】攻撃力と生命力を同時に引き上げる');
S('aw5', '星核崩壊', 'space', 8, 'atk', 18, { pow: 4, hits: 8, st: ['break', 1, 12] }, '【覚醒】星の核を砕く力');
S('aw6', '無窮転生', 'time', 9, 'heal', 24, { heal: .9, shield: .8, atkUp: [.8, 10] }, '【覚醒】終わりを何度でも始まりに変える');

/* ---------- 属性の熟練 ---------- */
const elemLv = (s, el) => Math.min(20, Math.floor(Math.sqrt((s.elem[el] || 0) / 25)));

/* ---------- 装備製作（核具） ---------- */
const R = (id, n, area, fx, d) => ({ id, n, area, fx, d });
const RELICS = [
  R('wolfring', '狼牙の指輪', 1, { atk: .08 }, '攻撃力+8%'), R('slimecharm', '粘核のお守り', 2, { hp: .1 }, '最大HP+10%'),
  R('rootpouch', '妖樹の喰袋', 3, { luck: .6 }, '「喰らう」の幸運が上がる'), R('bonebell', '送り骨の鈴', 5, { gain: .3 }, '魔核ゲージが30%速く溜まる'),
  R('sandglass', '王墓の砂時計', 6, { eatTime: 3, win: .25 }, '喰らう猶予+3秒・見切りの受付が広がる'), R('flameheart', '灼熱の心核', 7, { burst: .35 }, '魔核解放中の攻撃力がさらに上がる'),
  R('frosteye', '霊峰の氷眼', 8, { crit: .08 }, '会心率+8%'), R('mirrorplate', '深淵の鏡板', 9, { parry: .6 }, '見切りの反撃ダメージ+60%'),
  R('cogheart', '古代の歯車心', 10, { cdr: .12 }, 'スキルの再使用が12%速い'), R('kingseal', '魔王の印章', 11, { atk: .18 }, '攻撃力+18%'),
  R('halo', '堕天の光輪', 12, { hp: .18, def: .18 }, 'HPと防御+18%'), R('soulcup', '冥魂の杯', 13, { drain: .04 }, '通常攻撃で生命を吸う'),
  R('starmap', '星海の海図', 14, { gold: .6, mats: .5 }, '魔晶と素材が増える'), R('titanbelt', '巨神の帯', 15, { hp: .3 }, '最大HP+30%'),
  R('voidlens', '虚空の単眼鏡', 17, { elem: .15 }, '全属性のダメージ+15%'), R('dreampillow', 'まどろみの首飾り', 24, { luck: 1, exp: .12 }, '喰らう幸運と経験値が上がる'),
  R('suncore', '陽鉄の炉心', 30, { burst: .5, gain: .25 }, '魔核解放が強く、速くなる'), R('dragonfang', '始祖竜の牙飾り', 35, { atk: .3, crit: .06 }, '攻撃力+30%・会心+6%'),
  R('fatethread', '運命の結い糸', 40, { win: .3, parry: 1 }, '見切りが易しく、反撃が重くなる'), R('endring', '無窮の環', 46, { atk: .35, hp: .35, cdr: .1 }, '全てを大きく底上げする'),
];
const RELIC = Object.fromEntries(RELICS.map((r) => [r.id, r]));
const relicSlots = (s) => (s.unlocked >= 24 ? 3 : s.unlocked >= 10 ? 2 : s.unlocked >= 1 ? 1 : 0);
function relicCost(r) { return { gold: Math.floor(250 * Math.pow(r.area + 1, 2.1)), mat: r.area - 1 < 0 ? 0 : r.area - 1, n: 25 + r.area * 3 }; }
const canCraft = (s, id) => { const r = RELIC[id], c = relicCost(r); return !s.relics[id] && s.unlocked >= r.area && s.gold >= c.gold && s.mats[c.mat] >= c.n; };
function craft(s, id) { if (!canCraft(s, id)) return false; const c = relicCost(RELIC[id]); s.gold -= c.gold; s.mats[c.mat] -= c.n; s.relics[id] = 1; if (s.worn.length < relicSlots(s)) s.worn.push(id); return true; }
function wear(s, id) { const i = s.worn.indexOf(id); if (i >= 0) { s.worn.splice(i, 1); return true; } if (!s.relics[id] || s.worn.length >= relicSlots(s)) return false; s.worn.push(id); return true; }
const rfx = (s, k) => s.worn.reduce((a, id) => a + ((RELIC[id] && RELIC[id].fx[k]) || 0), 0);

/* ---------- 覚醒 ---------- */
const AWAKE_NAMES = ['核の目覚め', '喰界', '不滅', '超越', '星核', '無窮', '創世', '原初', '終焉超え', '無限'];
const awakenName = (n) => AWAKE_NAMES[n - 1] || `第${n}の深化`;
const PICKS = { power: { n: '攻の覚醒', d: '攻撃力+12%' }, guard: { n: '護の覚醒', d: '最大HPと防御+12%' }, hunger: { n: '喰の覚醒', d: '喰らう幸運と魔核ゲージの溜まりが上がる' } };
function awakenNeed(s) {
  const n = s.awaken.n;
  return { n: n + 1, lv: 20 + n * 40 + (n > 5 ? (n - 5) * 20 : 0), areas: 2 + n * 4 + (n > 5 ? (n - 5) * 2 : 0), gold: Math.floor(1500 * Math.pow(n + 1, 3.4)), mat: Math.min(D.AREAS.length - 1, 1 + n * 4), count: 25 + n * 15 };
}
const clearedCount = (s) => s.beaten.filter(Boolean).length;
function canAwaken(s) { const q = awakenNeed(s); return s.lv >= q.lv && clearedCount(s) >= q.areas && s.gold >= q.gold && s.mats[q.mat] >= q.count; }
function awaken(s, pick, ev) {
  if (!PICKS[pick] || !canAwaken(s)) return false;
  const q = awakenNeed(s); s.gold -= q.gold; s.mats[q.mat] -= q.count; s.awaken.n++; s.awaken[pick]++;
  if (s.awaken.n <= 6) C.learn(s, 'aw' + s.awaken.n, ev);
  return true;
}

/* ---------- 進化 ---------- */
const PRE = { fire: '紅蓮', water: '蒼海', wind: '翠嵐', earth: '剛岩', thunder: '迅雷', ice: '極氷', light: '聖光', dark: '冥闇', poison: '猛毒', space: '次元', time: '刻限', none: '真' };
const NAMED = { ember: '焔王の礫', mend: '聖女の祈り', slimeguard: '王粘体の鎧', rush: '百鬼乱打', sonic: '震界の咆哮', fang: '餓狼の大牙', spore: '腐界の胞子', coreburst: '魔核崩界' };
function evolveDef(base) {
  const stage = (base.stage || 0) + 1, k = { ...base, id: base.id + '+', base: base.base || base.id, stage, rank: Math.min(TOP, base.rank + 1), cd: Math.max(3, +(base.cd - .5).toFixed(1)) };
  const root = SKILL[k.base];
  k.n = stage === 1 ? NAMED[k.base] || `${PRE[root.el]}・${root.n}` : `極・${NAMED[k.base] || root.n}`;
  const extra = [];
  if (k.pow) { k.pow = +(k.pow * 1.18).toFixed(2); if (!k.st && !['none', 'wind', 'space'].includes(k.el)) { k.st = [{ fire: 'burn', poison: 'poison', ice: 'stun', thunder: 'stun', time: 'stun', earth: 'break', water: 'break', light: 'weak', dark: 'weak' }[k.el], .45, ['ice', 'thunder', 'time'].includes(k.el) ? 1.5 : 8]; extra.push('属性の追加効果'); } else if (!k.drain) { k.drain = .12; extra.push('生命吸収'); } else if (!k.st2) { k.st2 = ['break', .6, 8]; extra.push('防御崩し'); } }
  if (k.heal) { k.heal = Math.min(.95, +(k.heal * 1.12).toFixed(2)); if (!k.regen) { k.regen = [.025, 8]; extra.push('再生'); } }
  if (k.shield) { k.shield = +(k.shield * 1.18).toFixed(2); if (!k.reflect) { k.reflect = .25; extra.push('反射'); } else if (!k.regen) { k.regen = [.02, 8]; extra.push('再生'); } }
  if (k.atkUp) { k.atkUp = [+(k.atkUp[0] * 1.15).toFixed(2), k.atkUp[1] + 1]; if (!k.regen) { k.regen = [.02, 8]; extra.push('再生'); } }
  k.d = `【進化${stage}】${root.d}${extra.length ? `。${extra.join('・')}が加わる` : '。威力が上がる'}`;
  return k;
}
function ensureEvolved(id) {
  if (SKILL[id]) return SKILL[id]; if (!id.endsWith('+')) return null;
  const b = ensure(id.slice(0, -1)); if (!b || (b.stage || 0) >= 2) return null;
  return (SKILL[id] = evolveDef(b));
}
function evolveNeed(s, id) {
  const k = SKILL[id], me = s.skills[id]; if (!k || !me || (k.stage || 0) >= 2 || k.rank >= TOP || k.id.startsWith('aw')) return null;
  const st = k.stage || 0;
  return { lv: (st ? 16 : 7) + k.rank, pro: st ? 3 : 1, gold: Math.floor(220 * Math.pow(k.rank + 1, 2.6) * (st ? 3 : 1)), mat: Math.max(0, Math.min(s.unlocked, k.rank * 4 + 1 + st * 3, D.AREAS.length - 1)), n: 15 + k.rank * 6 + st * 15 };
}
const canEvolve = (s, id) => { const q = evolveNeed(s, id); return !!q && s.skills[id].lv >= q.lv && C.proLevel(s.skills[id].pro) >= q.pro && s.gold >= q.gold && s.mats[q.mat] >= q.n; };
function evolve(s, id, ev) {
  if (!canEvolve(s, id)) return null;
  const q = evolveNeed(s, id), next = ensureEvolved(id + '+'), me = s.skills[id];
  s.gold -= q.gold; s.mats[q.mat] -= q.n; delete s.skills[id];
  s.skills[next.id] = { lv: Math.max(1, Math.ceil(me.lv * .85)), pro: me.pro }; s.evolved[id] = next.id;
  s.slots = s.slots.map((x) => (x === id ? next.id : x)); s.evolutions++; ev && ev({ t: 'evolved', id: next.id });
  return next.id;
}

/* ---------- 融合 ----------
   一般＋一般は希少まで。同じ階級同士は1段階まで上がる。違う階級同士は高い方のまま。素材のスキルは失われない */
const WORD = { fire: '焔', water: '蒼', wind: '嵐', earth: '岩', thunder: '雷', ice: '氷', light: '光', dark: '冥', poison: '毒', space: '界', time: '刻', none: '核' };
const TAIL = { atk: ['牙', '連刃', '大槌', '神槍'], def: ['障壁', '結界', '城塞', '神盾'], heal: ['癒し', '祈り', '恵み', '福音'], sup: ['昂り', '闘気', '覇気', '神威'], sp: ['呪縛', '楔', '封印', '断絶'] };
const ST = { fire: 'burn', poison: 'poison', ice: 'stun', thunder: 'stun', time: 'stun', earth: 'break', water: 'break', light: 'weak', dark: 'weak', wind: 'break', space: 'break', none: 'break' };
function fusedType(a, b) {
  const t = [a, b];
  if (a === b) return a;
  if (t.includes('sp')) return 'sp';
  if (t.includes('atk')) return 'atk';
  if (t.includes('def')) return 'def';
  return 'heal';
}
function fusedDef(id) {
  const [tag, p, q, type, mix, r] = id.split('|'), rank = +r;
  if (tag !== 'fz' || !D.ELEMENTS[p] || !D.ELEMENTS[q] || !TAIL[type] || !D.RANKS[rank]) return null;
  const other = mix.split('.').find((x) => x !== type) || type, k = { id, el: p, el2: q, rank, type, fused: true };
  const tier = Math.min(3, Math.floor(rank / 2.5)), st = [ST[q], ['stun'].includes(ST[q]) ? .5 : .8, ST[q] === 'stun' ? 1.8 : 9];
  if (type === 'atk') { Object.assign(k, { cd: 10, pow: rank % 2 ? 2.6 : 9.5, st }); if (rank % 2) k.hits = 4 + (rank > 4); if (other === 'heal') k.drain = .35; if (other === 'def') k.shield = .3; if (other === 'sup') k.atkUp = [.3, 8]; if (other === 'atk') k.pow = +(k.pow * 1.15).toFixed(2); }
  if (type === 'def') { Object.assign(k, { cd: 14, shield: .65, reflect: .35 }); if (other === 'heal') k.heal = .25; if (other === 'sup') k.atkUp = [.4, 8]; if (other === 'def') k.shield = .95; }
  if (type === 'heal') { Object.assign(k, { cd: 17, heal: .45, regen: [.03, 8] }); if (other === 'sup') k.atkUp = [.5, 9]; if (other === 'heal') k.heal = .65; }
  if (type === 'sup') Object.assign(k, { cd: 19, atkUp: [.95, 11], regen: [.02, 11] });
  if (type === 'sp') { Object.assign(k, { cd: 12, pow: 5, st: ['stun', 1, 2.8] }); if (ST[q] !== 'stun') k.st2 = st; if (other === 'def') k.shield = .4; if (other === 'heal') k.drain = .4; }
  k.n = `${p === q ? '双' + WORD[p] : WORD[p] + WORD[q]}の${TAIL[type][tier]}`;
  const eff = [k.pow && (k.hits ? k.hits + '連撃' : '攻撃'), k.drain && '生命吸収', k.shield && '盾', k.reflect && '反射', k.heal && '回復', k.regen && '再生', k.atkUp && '攻撃力上昇', (k.st || k.st2) && '追加効果'].filter(Boolean);
  k.d = `【融合】${D.ELEMENTS[p].n}と${D.ELEMENTS[q].n}の力。${eff.join('・')}${p !== q && k.pow ? '。弱点を突ける方の属性で当たる' : ''}`;
  return k;
}
/* 隠し融合。階級の上がり方は通常と同じで、効果が特別 */
const H = (id, a, b, n, el, type, cd, o, d, hint, awk = 0) => ({ id, a, b, n, el, type, cd, o, d, hint, awk });
const SECRET = [
  H('h1', 'ember', 'mend', '再誕の灯', 'fire', 'heal', 15, { heal: .5, atkUp: [.5, 9] }, '回復しながら闘志を燃やす', '最初から持っていた二つの力'),
  H('h2', 'slimeguard', 'rush', '乱打する粘壁', 'water', 'def', 11, { shield: .5, pow: 1.3, hits: 3 }, '守りながら殴り返す', '草原の守りと小鬼の手数'),
  H('h3', 'sonic', 'web', '無音の檻', 'wind', 'sp', 11, { pow: 4, st: ['stun', 1, 4] }, '長く確実に動きを止める', '音と糸、どちらも敵を止める'),
  H('h4', 'spore', 'wisp', '腐炎の宴', 'poison', 'atk', 10, { pow: 4, st: ['burn', 1, 14], st2: ['poison', 1, 14] }, '燃焼と猛毒を同時に刻む', '胞子は炎でよく燃える'),
  H('h5', 'drain', 'curse', '魂縛りの晩餐', 'dark', 'atk', 12, { pow: 8, drain: .8, st: ['weak', 1, 12] }, '奪い、弱らせ、満たされる', '啜る力と衰えさせる力'),
  H('h6', 'lance', 'frost', '凍光の聖槍', 'ice', 'atk', 11, { pow: 14, st: ['stun', 1, 2.5] }, '光速の氷槍', '白い光と墓の冷気', 1),
  H('h7', 'bonewall', 'warcry', '不屈の戦城', 'earth', 'def', 14, { shield: .8, atkUp: [.8, 10] }, '城を背に吼える', '骨の壁と戦いの声'),
  H('h8', 'coreburst', 'instinct', '核心解放', 'none', 'atk', 9, { pow: 7, atkUp: [.4, 8] }, '魔核そのものの衝撃', '魔核から生まれた二つの力', 1),
];
const secretFor = (s, a, b) => { const x = (s.skills[a] && (SKILL[a].base || a)), y = (s.skills[b] && (SKILL[b].base || b)); return SECRET.find((h) => (h.a === x && h.b === y) || (h.a === y && h.b === x)); };
const rankLimit = (s) => Math.min(TOP, 1 + Math.floor(s.unlocked / 5));
function fusionRank(s, a, b) { const x = SKILL[a].rank, y = SKILL[b].rank; return x === y ? Math.max(x, Math.min(x + 1, rankLimit(s))) : Math.max(x, y); }
function ensureSecret(id) {
  const [, hid, r] = id.split('|'), h = SECRET.find((x) => x.id === hid), rank = +r; if (!h || !D.RANKS[rank]) return null;
  return (SKILL[id] = { id, n: h.n, el: h.el, rank, type: h.type, cd: h.cd, d: '【秘伝融合】' + h.d, fused: true, secret: hid, ...h.o });
}
function ensure(id) {
  if (typeof id !== 'string') return null; if (SKILL[id]) return SKILL[id];
  if (id.endsWith('+')) return ensureEvolved(id);
  if (id.startsWith('fh|')) return ensureSecret(id);
  const k = fusedDef(id); return k ? (SKILL[id] = k) : null;
}
function fusion(s, a, b) {
  if (a === b || !s.skills[a] || !s.skills[b]) return null;
  const rank = fusionRank(s, a, b), sec = secretFor(s, a, b), secOk = sec && s.awaken.n >= sec.awk;
  let id;
  if (secOk) id = `fh|${sec.id}|${rank}`;
  else {
    let x = SKILL[a], y = SKILL[b]; if (y.rank > x.rank || (y.rank === x.rank && y.el < x.el)) [x, y] = [y, x];
    id = `fz|${x.el}|${y.el}|${fusedType(x.type, y.type)}|${[x.type, y.type].sort().join('.')}|${rank}`;
  }
  const out = ensure(id), cost = { gold: Math.floor(180 * Math.pow(rank + 1, 2.8)), mat: Math.max(0, Math.min(s.unlocked, rank * 4, D.AREAS.length - 1)), n: 12 + rank * 8 };
  const low = s.skills[a].lv < 5 || s.skills[b].lv < 5, owned = !!s.skills[id] || !!s.evolved[id];
  return { id, out, rank, cost, secret: !!secOk, owned, low, ok: !low && !owned && s.gold >= cost.gold && s.mats[cost.mat] >= cost.n };
}
function fuse(s, a, b, ev) {
  const f = fusion(s, a, b); if (!f || !f.ok) return null;
  s.gold -= f.cost.gold; s.mats[f.cost.mat] -= f.cost.n; s.fusions++; if (f.secret) s.secrets[f.out.secret] = 1;
  C.learn(s, f.id, ev); s.skills[f.id].lv = Math.max(s.skills[f.id].lv, Math.floor((s.skills[a].lv + s.skills[b].lv) * .4));
  return f.id;
}

/* ---------- 分かれ道 ---------- */
const ROADS = { strong: { n: '強敵の道', d: '敵が強い。経験値1.5倍・素材2倍', c: '#ff6b6b' }, treasure: { n: '宝の道', d: '魔晶2倍・素材増。喰らう幸運も上昇', c: '#ffd45a' }, calm: { n: '癒しの道', d: '敵の攻撃が弱まり、少しずつ回復', c: '#6fe08a' } };
const BLESS = { fury: { n: '猛攻の加護', d: '攻撃力+15%' }, eye: { n: '鋭眼の加護', d: '会心率+10%' }, wall: { n: '鉄壁の加護', d: 'HP・防御+15%' }, core: { n: '共鳴の加護', d: '魔核ゲージ+50%' }, haste: { n: '研鑽の加護', d: '再使用-10%・熟練2倍' }, glut: { n: '貪食の加護', d: '喰らう幸運が上昇' } };
const pathKey = (s) => (C.isEndless(s) ? 'x' + s.endless : s.area + ':' + s.region[s.area]);
const road = (s) => (s.path && s.path.id && s.path.key === pathKey(s) ? s.path : null);
const bless = (s, k) => { const p = road(s); return !!p && p.bless === k; };
const way = (s, k) => { const p = road(s); return !!p && p.id === k; };

/* ---------- 能力への反映 ---------- */
const luck = (s) => rfx(s, 'luck') + s.awaken.hunger * .35 + (way(s, 'treasure') ? .5 : 0) + (bless(s, 'glut') ? .8 : 0);
hooks.stats = (s, st) => {
  if (!s.awaken) return st;
  const base = Math.pow(1.09, s.awaken.n), w = bless(s, 'wall') ? .15 : 0;
  st.atk = Math.round(st.atk * base * (1 + .12 * s.awaken.power) * (1 + rfx(s, 'atk') + (bless(s, 'fury') ? .15 : 0)));
  st.hp = Math.round(st.hp * base * (1 + .12 * s.awaken.guard) * (1 + rfx(s, 'hp') + w));
  st.def = Math.round(st.def * base * (1 + .12 * s.awaken.guard) * (1 + rfx(s, 'def') + w));
  st.crit = Math.min(.8, st.crit + rfx(s, 'crit') + (bless(s, 'eye') ? .1 : 0));
  return st;
};
/* 後半の敵は、進化・覚醒などで伸びる分だけ強くなる */
/* エリアごとの敵の強さの倍率。tests/sim.js の自動プレイで合わせた値 */
const HP = [1, 1.4, 2.1, 3.6, 6, 9, 11.52, 12.38, 12.61, 12.48, 12.36, 12.24, 12.12, 12.0, 11.88, 11.76, 11.64, 11.52, 11.4, 11.29, 11.18, 11.09, 11.21, 12.36, 15.01, 18.06, 20.72, 21.72, 22.52, 27.64, 35.51, 40.04, 47.04, 58.09, 62.38, 62.66, 68.77, 79.16, 89.29, 101.66, 116.03, 127.9, 136.13, 155.66, 188.08, 207.57, 214.46, 219.89];
const TUNE = { hp: HP.map((v, i) => [i, v]), atk: HP.map((v, i) => [i, i < 3 ? 1 + i * .05 : +Math.min(5, Math.pow(v, .42)).toFixed(2)]), boss: [[0, 1], [2, 1], [7, 1.15], [15, 1.35], [47, 1.6]] };
const curve = (pts, x) => { let p = pts[0]; for (const q of pts) { if (x <= q[0]) return q === p ? q[1] : p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]); p = q; } return p[1]; };
hooks.scale = (ai, kind) => { const b = kind === 'boss' ? curve(TUNE.boss, ai) : 1; return [curve(TUNE.hp, ai) * b, curve(TUNE.atk, ai) * (kind === 'boss' ? 1 + (b - 1) * .5 : 1)]; };
C.TUNE = TUNE;
hooks.extra = () => ({ burst: 0, path: null, relics: {}, worn: [], awaken: { n: 0, power: 0, guard: 0, hunger: 0 }, elem: {}, evolved: {}, secrets: {}, eats: 0, parries: 0, bursts: 0, evolutions: 0, fusions: 0 });
hooks.prepare = (raw) => { Object.keys(raw.skills || {}).forEach(ensure); };
hooks.sanitize = (raw, s) => {
  const n = (x, max = 1e12) => (Number.isFinite(x) && x >= 0 ? Math.min(x, max) : 0);
  s.burst = n(raw.burst, 100); for (const k of ['eats', 'parries', 'bursts', 'evolutions', 'fusions']) s[k] = Math.floor(n(raw[k]));
  s.awaken = { n: 0, power: 0, guard: 0, hunger: 0 }; for (const k in s.awaken) s.awaken[k] = Math.floor(n((raw.awaken || {})[k], 999));
  s.relics = Object.fromEntries(Object.keys(raw.relics || {}).filter((k) => RELIC[k]).map((k) => [k, 1]));
  s.worn = (Array.isArray(raw.worn) ? raw.worn : []).filter((k, i, a) => s.relics[k] && a.indexOf(k) === i).slice(0, 3);
  s.elem = {}; for (const k in D.ELEMENTS) if (raw.elem && raw.elem[k]) s.elem[k] = n(raw.elem[k]);
  s.evolved = {}; for (const [k, v] of Object.entries(raw.evolved || {})) if (typeof v === 'string' && ensure(v)) s.evolved[k] = v;
  s.secrets = { ...(raw.secrets || {}) };
  const p = raw.path; s.path = p && typeof p.key === 'string' && Array.isArray(p.opts) && p.opts.every((o) => ROADS[o.id] && BLESS[o.bless]) ? { ...p, id: ROADS[p.id] ? p.id : null } : null;
};
hooks.alias = (s, id) => { let i = 0; while (s.evolved && s.evolved[id] && i++ < 3) id = s.evolved[id]; ensure(id); return id; };
/* 先へ進むほど、新しく覚えるスキルは高いレベルから始まる */
hooks.learned = (s, id) => { s.skills[id].lv = Math.max(1, Math.min(C.skillCap(s), Math.floor(s.unlocked * 1.1))); };
const baseCooldown = C.cooldown;

/* ---------- 戦闘中の操作 ---------- */
const P = Game.prototype, o = {};
for (const k of ['spawn', 'use', 'hit', 'hurt', 'win', 'tick', 'mult', 'effAtk', 'setArea', 'lose']) o[k] = P[k];
P.gauge = function (v) { const s = this.s; if (this.hero.burstT > 0) return; const was = s.burst; s.burst = Math.min(100, s.burst + v * (1 + rfx(s, 'gain') + s.awaken.hunger * .12 + (bless(s, 'core') ? .5 : 0))); if (was < 100 && s.burst >= 100) this.emit({ t: 'burstready' }); };
P.canBurst = function () { return this.s.burst >= 100 && this.enemy && !this.enemy.done && this.hero.hp > 0 && !(this.hero.burstT > 0); };
P.unleash = function () {
  if (!this.canBurst()) return false;
  const s = this.s, h = this.hero; s.burst = 0; s.bursts++; h.burstT = 8; for (const k in this.cds) this.cds[k] = 0;
  this.emit({ t: 'burst' }); this.hit(this.effAtk() * 7, 'none'); return true;
};
P.effAtk = function () { return o.effAtk.call(this) * (this.hero.burstT > 0 ? 1.8 + rfx(this.s, 'burst') : 1); };
P.cdRate = function () { return (this.hero.burstT > 0 ? 2.2 : 1) * (1 + rfx(this.s, 'cdr') + (bless(this.s, 'haste') ? .1 : 0)); };
P.spdRate = function () { return this.hero.burstT > 0 ? .55 : 1; };
P.mult = function (el) { return o.mult.call(this, el) * (el === 'none' ? 1 : 1 + .02 * elemLv(this.s, el) + rfx(this.s, 'elem')); };
P.parryWindow = function () { return 1.15 + rfx(this.s, 'win'); };
P.canParry = function () { const e = this.enemy; return !!(e && !e.done && e.charge > 0 && !e.parryLock && this.hero.hp > 0); };
P.counter = function () {
  const e = this.enemy, s = this.s, h = this.hero; e.charge = 0; e.chargeCd = 11; e.st.stun = { t: 2.2 }; s.parries++;
  const max = C.heroStats(s).hp; h.hp = Math.min(max, h.hp + max * .12); this.gauge(28); this.emit({ t: 'parry' });
  this.hit(this.effAtk() * 11 * (1 + rfx(s, 'parry')), 'none');
};
P.parry = function () {
  if (!this.canParry()) return false;
  if (this.enemy.charge > this.parryWindow()) { this.enemy.parryLock = true; this.emit({ t: 'parrymiss' }); return false; }
  this.counter(); return true;
};
P.use = function (i) {
  if (!this.canUse(i)) return false;
  const s = this.s, sk = SKILL[s.slots[i]], e = this.enemy, perfect = !this.auto && e.charge > 0 && e.charge <= this.parryWindow() && (sk.shield || (sk.st && sk.st[0] === 'stun'));
  s.elem[sk.el] = (s.elem[sk.el] || 0) + 1; if (sk.el2 && sk.el2 !== sk.el) s.elem[sk.el2] = (s.elem[sk.el2] || 0) + 1;
  if (bless(s, 'haste')) s.skills[s.slots[i]].pro += 1;
  if (perfect) this.counter();
  if (this.enemy !== e || e.done) { this.cds[sk.id] = baseCooldown(s, sk.id); return true; }
  const r = o.use.call(this, i); this.gauge(4); return r;
};
P.hit = function (raw, el, opt = {}) {
  const e = this.enemy; if (!e || e.hp <= 0) return 0;
  if (opt.auto) { this.gauge(1.3); const d = rfx(this.s, 'drain'); if (d && this.hero.hp > 0) { const max = C.heroStats(this.s).hp; this.hero.hp = Math.min(max, this.hero.hp + max * d * .5); } }
  return o.hit.call(this, raw, el, opt);
};
P.hurt = function (v, big) { this.gauge(big ? 8 : 1.2); return o.hurt.call(this, v * (way(this.s, 'calm') ? .72 : 1), big); };
P.spawn = function () {
  o.spawn.call(this);
  const e = this.enemy, s = this.s;
  if (e.elite) e.chargeCd = 6;
  if (way(s, 'strong')) { e.max = Math.round(e.max * 1.2); e.hp = e.max; e.atk = Math.round(e.atk * 1.15); e.exp = Math.round(e.exp * 1.5); e.strong = true; }
  if (way(s, 'treasure')) e.gold *= 2;
  e.gold = Math.round(e.gold * (1 + rfx(s, 'gold'))); e.exp = Math.round(e.exp * (1 + rfx(s, 'exp')));
};
P.win = function () {
  const e = this.enemy, s = this.s; if (!e || e.done) return;
  const strong = way(s, 'strong'), treasure = way(s, 'treasure'), extra = rfx(s, 'mats'), area = C.isEndless(s) ? Math.floor(this.rng() * D.AREAS.length) : s.area;
  o.win.call(this);
  let m = 0; if (strong && this.rng() < .5) m += e.boss ? 15 : e.elite ? 7 : 1; if (treasure && this.rng() < .45) m += 1; if (extra && this.rng() < extra) m += e.boss ? 8 : 1; s.mats[area] += m;
  this.gauge(1.5);
  if (!this.offer || e.boss || e.elite || e.def.rare) {
    if (e.boss || e.elite || e.def.rare || !(this.eatCd > 0)) { this.offer = { t: 5 + rfx(s, 'eatTime'), max: 5 + rfx(s, 'eatTime'), lv: e.lv, exp: e.exp, gold: e.gold, skill: e.def.skill, name: e.name, big: e.boss || e.elite || !!e.def.rare, area }; this.emit({ t: 'eatoffer' }); }
  }
};
const TIERS = [{ n: '喰らった', c: '#cfd3e6' }, { n: '美味！', c: '#6fe8a0' }, { n: '極上！！', c: '#c58bff' }, { n: '神の味！！！', c: '#ffd45a' }];
/* 喰らう：少しの成長。運が良いほど大きく、稀にスキルを得る */
P.eat = function () {
  const f = this.offer, s = this.s; if (!f) return null;
  this.offer = null; this.eatCd = 3; s.eats++;
  const lk = luck(s), k = (f.big ? 2 : 1) * (1 + lk), roll = this.rng();
  const p3 = .012 * k, p2 = p3 + .055 * k, p1 = p2 + .2 * (1 + lk * .4);
  const tier = roll < p3 ? 3 : roll < p2 ? 2 : roll < p1 ? 1 : 0, gains = [];
  const exp = Math.max(1, Math.round(f.exp * (f.big ? .3 : 1) * [.15, .45, 1.5, 2.5][tier] * C.expMod(s.lv, f.lv)));
  gains.push('経験値+' + exp.toLocaleString('en-US'));
  if (tier === 0 && this.rng() < .35) { s.mats[f.area] += 1; gains.push(D.AREAS[f.area].mat + '+1'); }
  if (tier === 1) { s.pts += 1; gains.push('能力ポイント+1'); for (const id of s.slots) if (id) s.skills[id].pro += 2; }
  if (tier === 2) { s.pts += 3; s.gold += f.gold * 6; s.mats[f.area] += 4; gains.push('ポイント+3', '魔晶と素材'); }
  let skill = null;
  if (tier === 3) {
    const has = (id) => s.skills[hooks.alias(s, id)];
    if (!has(f.skill)) skill = f.skill;
    else { const pool = D.AREAS.slice(0, Math.min(D.AREAS.length, s.unlocked + 2)).flatMap((a) => [...a.enemies, a.boss].map((x) => x.skill)).filter((id, i, a) => !has(id) && a.indexOf(id) === i); if (pool.length) skill = pool[Math.floor(this.rng() * pool.length)]; }
    if (skill) gains.push(`スキル「${SKILL[skill].n}」`);
    else { const id = s.slots.filter((x) => x && s.skills[x].lv < C.skillCap(s))[0]; if (id) { s.skills[id].lv++; gains.push(`「${SKILL[id].n}」Lv+1`); } else { s.pts += 8; gains.push('ポイント+8'); } }
  }
  const max = C.heroStats(s).hp; if (this.hero.hp > 0) this.hero.hp = Math.min(max, this.hero.hp + max * .05);
  this.gauge(5); this.emit({ t: 'eat', tier, name: TIERS[tier].n, c: TIERS[tier].c, gains });
  if (skill) C.learn(s, skill, (x) => this.emit(x));
  C.gainExp(s, exp, (x) => this.emit(x)); if (s.autoStat) C.spreadStats(s);
  return { tier, gains, skill };
};
/* 分かれ道：区に入るたびに3択。選ばなくても戦いは続く */
P.checkPath = function () {
  const s = this.s; if (s.eliteWins < 1 || (!C.isEndless(s) && s.beaten[s.area])) return;
  const key = pathKey(s); if (s.path && s.path.key === key) return;
  const keys = Object.keys(BLESS), opts = Object.keys(ROADS).map((id) => ({ id, bless: keys.splice(Math.floor(this.rng() * keys.length), 1)[0] }));
  s.path = { key, opts, id: null, bless: null, t: 25 }; this.emit({ t: 'pathoffer' });
};
P.pathPending = function () { const s = this.s; return !!(s.path && !s.path.id && s.path.key === pathKey(s) && (C.isEndless(s) || !s.beaten[s.area])); };
P.choose = function (i) { if (!this.pathPending()) return false; const p = this.s.path, x = p.opts[i]; if (!x) return false; p.id = x.id; p.bless = x.bless; this.emit({ t: 'path', id: x.id, bless: x.bless }); if (this.enemy && !this.enemy.done && !this.enemy.boss && !this.enemy.elite) { this.enemy = null; this.wait = .5; } return true; };
P.tick = function (dt) {
  const h = this.hero, s = this.s;
  if (h.burstT > 0 && (h.burstT -= dt) <= 0) { h.burstT = 0; this.emit({ t: 'burstend' }); }
  if (this.offer && (this.offer.t -= dt) <= 0) { this.offer = null; this.eatCd = 3; }
  else if (!this.offer && this.eatCd > 0) this.eatCd -= dt;
  this.checkPath();
  if (this.pathPending() && s.path.t > 0) s.path.t -= dt;
  if (way(s, 'calm') && h.hp > 0) { const max = C.heroStats(s).hp; h.hp = Math.min(max, h.hp + max * .008 * dt); }
  return o.tick.call(this, dt);
};
P.setArea = function (i) { const r = o.setArea.call(this, i); if (r) { this.offer = null; this.hero.burstT = 0; } return r; };
P.lose = function () { this.offer = null; this.hero.burstT = 0; return o.lose.call(this); };

/* おまかせ装備：守り1つ・回復1つ・残りは与えるダメージが大きい攻撃 */
function autoEquip(s, foeEl) {
  const ids = Object.keys(s.skills), n = C.slotCount(s), pick = [];
  const mult = (el) => (!foeEl ? 1 : D.WEAK[foeEl].includes(el) ? 1.7 : el === foeEl && el !== 'none' ? .55 : 1);
  const val = (id) => { const k = SKILL[id], p = C.skillPower(s, id); return k.pow ? (k.pow * (k.hits || 1) * p * Math.max(mult(k.el), k.el2 ? mult(k.el2) : 0)) / k.cd : 0; };
  const best = (f, v) => ids.filter((i) => f(SKILL[i]) && !pick.includes(i)).sort((a, b) => v(b) - v(a))[0];
  const guard = (id) => { const k = SKILL[id]; return (k.shield || 0) * (1 + (C.skillPower(s, id) - 1) * .35) / k.cd; };
  const cure = (id) => { const k = SKILL[id]; return (k.heal || 0) * (1 + (C.skillPower(s, id) - 1) * .35) / k.cd; };
  const g = best((k) => k.shield, guard); if (g) pick.push(g); const h = best((k) => k.heal, cure); if (h) pick.push(h);
  ids.filter((i) => SKILL[i].pow && !pick.includes(i)).sort((a, b) => val(b) - val(a)).slice(0, n - pick.length).forEach((i) => pick.push(i));
  ids.filter((i) => !pick.includes(i)).slice(0, Math.max(0, n - pick.length)).forEach((i) => pick.push(i));
  for (let i = 0; i < s.slots.length; i++) s.slots[i] = i < n ? pick[i] || null : null;
}
/* 装備中のスキルを、安い順に魔晶が足りる限り強化する */
function upgradeEquipped(s) {
  let count = 0;
  for (let i = 0; i < 500; i++) { const c = s.slots.filter((id) => id && s.skills[id].lv < C.skillCap(s)).sort((a, b) => C.upgradeCost(s, a) - C.upgradeCost(s, b))[0]; if (!c || !C.upgradeSkill(s, c)) break; count++; }
  return count;
}
/* いま融合できる組み合わせのうち、階級が高いもの */
function suggestFusion(s) {
  const ids = Object.keys(s.skills).filter((id) => s.skills[id].lv >= 5).sort((a, b) => SKILL[b].rank - SKILL[a].rank || s.skills[b].lv - s.skills[a].lv).slice(0, 24);
  let best = null;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const f = fusion(s, ids[i], ids[j]); if (f && f.ok) { const v = f.rank * 10 + (f.secret ? 25 : 0) - i * .1; if (!best || v > best.v) best = { a: ids[i], b: ids[j], v }; } }
  return best;
}
Object.assign(C, { suggestFusion, autoEquip, upgradeEquipped, elemLv, RELICS, RELIC, relicSlots, relicCost, canCraft, craft, wear, PICKS, awakenName, awakenNeed, canAwaken, awaken, evolveNeed, canEvolve, evolve, fusion, fuse, SECRET, ensure, ROADS, BLESS, pathKey, road, luck });
if (node) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
