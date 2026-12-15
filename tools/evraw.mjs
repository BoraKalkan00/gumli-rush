// Raw damage in a 60 s Weekly Cup run (castle never falls) for the progression bot, per player level.
// Output: /tmp/evraw_out.js (copy the smoothed points into js/evtable.js by hand) with the first-castle HP that makes the bot's median run about 3.5 castles.
const L_ULT = (L) => (L.n >= 4 || !!L.event);
import { genLevel, genEvent, createSim, CANNON_Z } from '../js/sim.js';
import { writeFileSync } from 'fs';
const upCost = lv => Math.round(60 * Math.pow(1.75, lv));
function run(L, up) {
  const s = createSim(L, Object.assign({}, up, { ult: L_ULT(L) })); s.firing = true;
  while (s.state === 'play' && s.t < 300) {
    let tx = null, zz = -2;
    for (let i = 0; i < s.E.n; i++) if (s.E.z[i] > zz) { zz = s.E.z[i]; tx = s.E.x[i]; }
    if (tx === null) { let best = null, bv = -1; const rowZ = Math.max(...s.gates.map(g => g.z)); for (const g of s.gates) if (g.z === rowZ && !g.dead) { const v = g.op === 'x' ? g.val * 3 : g.op === '+' ? g.val : g.op === 'M' ? 6 : g.op === 'R' ? 7 : -1; if (v > bv) { bv = v; best = g; } } if (best) { const tt = (CANNON_Z - best.z) / 5.4; tx = best.amp ? Math.max(-7 + best.w / 2, Math.min(7 - best.w / 2, best.x0 + Math.sin((s.t + tt) * best.sp + best.ph) * best.amp)) : best.x; } else tx = 0; }
    s.cx += Math.max(-0.22, Math.min(0.22, tx - s.cx)); if (s.ultCharge() >= 1) s.useUlt();
    s.step(1 / 60); s.events.length = 0;
  }
  return s;
}
const up = { rate: 0, multi: 0, champ: 0, income: 0 }; let coins = 0; const raw = {};
const K = (Math.pow(1.15, 3) - 1) / 0.15 + Math.pow(1.15, 3) * 0.5;
for (let n = 1; n <= 80; n++) {
  let s, a = 0;
  do { s = run(genLevel(n), up); a++; coins += s.state === 'win' ? Math.round((30 + n * 8) * (1 + 0.2 * up.income)) : 5 + n * 2;
    for (;;) { const k = ['rate', 'multi', 'champ', 'income'].filter(k => up[k] < 10).sort((x, y) => up[x] - up[y])[0]; if (!k || coins < upCost(up[k])) break; coins -= upCost(up[k]); up[k]++; }
  } while (s.state !== 'win' && a < 8);
  if (n >= 6 && (n % 4 === 2 || n === 80)) {
    const v = [];
    for (let kind = 0; kind < 4; kind++) for (const wk of [2950, 2963]) { const L = genEvent(wk + kind, n, kind); L.baseHP = 1e9; const e = run(L, up); v.push(e.score() / (e.t / 60)); }
    v.sort((x, y) => x - y); const med = (v[3] + v[4]) / 2;
    raw[n] = Math.round(med / K); console.log(n, Math.round(med), raw[n], v.map(Math.round).join(','));
  }
}
writeFileSync('/tmp/evraw_out.js', '// first-castle HP per player level for the Weekly Cup, made by tools/evraw.mjs\nexport const EVH = ' + JSON.stringify(raw) + ';\n');
