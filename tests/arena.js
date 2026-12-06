// 闘技場の計測：おまかせ(auto)と、考えて操作する(expert)の違い
//   node tests/arena.js [preset] [kind] [maxStage]
const C = require('../js/debug.js'), D = require('../js/data4.js');
const SK = C.SKILL;
function bot(g, a, mode, t) {
  const s = g.s, h = g.hero, e = g.enemy, max = C.heroStats(s).hp;
  if (!e || e.done) return;
  if (mode === 'auto') return;
  const n = C.slotCount(s);
  if (e.charge > 0 && e.charge < 2.2) { for (let i = 0; i < n; i++) { const k = SK[s.slots[i]]; if (k && (k.shield || (k.st && k.st[0] === 'stun')) && g.canUse(i)) { g.use(i); break; } } if (g.canParry && g.canParry() && e.charge <= .9) g.parry(); }
  const ready = []; for (let i = 0; i < n; i++) if (g.canUse(i)) ready.push(i);
  if (a.kind === 'adapt') {
    let pick = -1, pv = -1;
    for (const i of ready) { const k = SK[s.slots[i]]; if (k.type === 'heal' && h.hp > max * .55) continue; if (k.type === 'def' && (h.shield > 0 || h.hp > max * .6)) continue; if (k.st && k.st[0] === 'stun' && e.chargeCd < 5) continue; const rs = Math.min(.7, a.res[k.el] || 0); if (rs > .35 && h.hp > max * .5) continue; const v = (k.pow || .2) * (1 - rs); if (v > pv) { pv = v; pick = i; } }
    if (pick >= 0) g.use(pick);
  } else if (a.kind === 'steal') {
    if (a.stolen.some((x) => x.t < 1.4)) for (const i of ready) { const k = SK[s.slots[i]]; if (k.shield && h.shield <= 0) { g.use(i); break; } }
    if (a.tele > 0) {
      if (a.tele < 1.9) { let b = -1, bv = -1; for (const i of ready) { const k = SK[s.slots[i]], v = (k.pow || 0) * (k.hits || 1) * (1 + k.rank * .12); if (v > bv) { bv = v; b = i; } } if (b >= 0) g.use(b); for (const i of ready) if (g.canUse(i) && SK[s.slots[i]].pow > 3) g.use(i); }
    } else { const i = ready.find((x) => { const k = SK[s.slots[x]]; return !(k.type === 'heal' && h.hp > max * .6) && !(k.type === 'def' && h.shield > 0); }); if (i !== undefined && g.rng() < .5) g.use(i); }
  } else if (a.kind === 'bank') {
    const pre = g.arenaCost('mend');
    if (h.hp < max * .42 && g.arenaBuy('mend')) return;
    if (e.charge > 0 && e.charge < 1.8 && h.shield <= 0 && g.arenaBuy('ward')) return;
    if (e.age > 6 && e.age < 8 && g.arenaBuy('surge')) return;
    if (e.age > 20 && !a.did20 && (a.did20 = true) && g.arenaBuy('freeze')) return;
    if (ready.length >= 4 && e.age > 10 && g.arenaBuy('reset')) return;
    const i = ready.find((x) => { const k = SK[s.slots[x]]; return !(k.type === 'heal' && h.hp > max * .6) && !(k.type === 'def' && h.shield > 0); }); if (i !== undefined) g.use(i);
  }
}
function fight(preset, kind, st, mode, seed) {
  const s = C.DEBUG.make(preset, 1e12); s.autoSkill = mode === 'auto'; s.settings.autoBurst = false; s.settings.autoEat = false;
  s.run = null; s.area = Math.min(s.area, 40);
  const g = new C.Game(s, (() => { let x = seed; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); })()); g.setArea(s.area);
  if (mode === 'expert') s.autoSkill = false;
  s.arena.clears[kind] = Math.max(0, st - 1);
  if (!g.startArena(kind, st)) return { err: 'start' };
  let t = 0, res = null;
  while (t < 400) {
    g.tick(.1); t += .1; if (g.arena) bot(g, g.arena, mode, t);
    for (const v of g.events) { if (v.t === 'arenawin') res = { win: true, t, spent: v.spent }; if (v.t === 'arenalose') res = { win: false, t }; }
    g.events.length = 0; if (res) break;
  }
  return res || { win: false, t, to: true };
}
if (require.main === module) {
  const preset = process.argv[2] || 'end', only = process.argv[3], top = +process.argv[4] || 14, N = +process.env.N || 5;
  const s0 = C.DEBUG.make(preset, 1e12); console.log(`${preset} Lv${s0.lv}`);
  for (const kind of C.ARENA.KEYS) {
    if (only && only !== kind) continue;
    const line = [];
    const stages = (process.env.STAGES || '').split(',').filter(Boolean).map(Number); for (const st of stages.length ? stages : Array.from({ length: top }, (_, i) => i + 1).filter((x) => x < 6 || x % 2 === 0)) {
      const r = {}; for (const mode of ['auto', 'expert']) { let w = 0, tt = 0; for (let k = 0; k < N; k++) { const x = fight(preset, kind, st, mode, 7 + k * 31 + st); if (x.err) { console.log('ERR', x.err); process.exit(1); } w += x.win ? 1 : 0; tt += x.t; } r[mode] = `${w}/${N}@${Math.round(tt / N)}s`; }
      line.push(`第${st}:${r.auto}|${r.expert}`);
    }
    console.log(kind.padEnd(6), line.join('  '));
  }
}
module.exports = { fight };
