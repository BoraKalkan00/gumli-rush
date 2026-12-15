const L_ULT = (L) => (L.n >= 4 || !!L.event);
import { genLevel, createSim, CANNON_Z } from '../js/sim.js';
const upCost = lv => Math.round(60 * Math.pow(1.75, lv));
function play(n, up) {
  const s = createSim(genLevel(n), Object.assign({}, up, { ult: L_ULT(genLevel(n)) })); s.firing = true;
  while (s.state === 'play' && s.t < 300) {
    let tx = null, zz = -2;
    for (let i = 0; i < s.E.n; i++) if (s.E.z[i] > zz) { zz = s.E.z[i]; tx = s.E.x[i]; }
    if (tx === null) { let best=null,bv=-1; const rowZ=Math.max(...s.gates.map(g=>g.z)); for(const g of s.gates) if(g.z===rowZ&&!g.dead){const v=g.op==='x'?g.val*3:g.op==='+'?g.val:g.op==='M'?6:g.op==='R'?7:-1; if(v>bv){bv=v;best=g;}} if(best){const tt=(CANNON_Z-best.z)/5.4; tx = best.amp? Math.max(-7+best.w/2,Math.min(7-best.w/2,best.x0+Math.sin((s.t+tt)*best.sp+best.ph)*best.amp)) : best.x;} else tx=0; }
    s.cx += Math.max(-0.22, Math.min(0.22, tx - s.cx)); if (s.ultCharge() >= 1) s.useUlt();
    s.step(1/60); s.events.length = 0;
  }
  return s;
}
const up = { rate: 0, multi: 0, champ: 0, income: 0 }; let coins = 0, tries = 0;
const out = []; const N = +(process.argv[2] || 50);
for (let n = 1; n <= N; n++) {
  let att = 0, s;
  do { s = play(n, up); att++; tries++;
    if (s.state === 'win') { const st = s.stars(); coins += Math.round((30 + n * 8) * (1 + 0.2 * up.income) * (1 + (st - 1) * 0.25)); }
    else coins += 5 + n * 2;
    // greedy buy: cheapest of rate/multi/champ/income
    for (;;) { const k = ['rate','multi','champ','income'].filter(k=>up[k]<10).sort((a,b)=>up[a]-up[b])[0]; if (!k || coins < upCost(up[k])) break; coins -= upCost(up[k]); up[k]++; }
  } while (s.state !== 'win' && att < 8);
  out.push(n + (genLevel(n).boss ? 'B' : '') + ':' + att + '/' + s.t.toFixed(0) + 's/' + s.stars() + '★');
}
console.log(out.join(' '), '\ntries', tries);
