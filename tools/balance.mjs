import { genLevel, createSim, CANNON_Z } from '../js/sim.js';
function play(n, mode, up={}) {
  const s = createSim(genLevel(n), up); s.firing = true;
  const dt = 1/60;
  while (s.state === 'play' && s.t < 240) {
    if (mode === 'smart') {
      // aim at best gate of the first row in front of cannon, leading moving gates
      let best = null, bv = -1;
      const rowZ = Math.max(...s.gates.map(g => g.z));
      for (const g of s.gates) if (g.z === rowZ) { const v = g.op === 'x' ? g.val * 3 : g.val; if (v > bv) { bv = v; best = g; } }
      if (best) {
        const tt = (CANNON_Z - best.z) / 5.4;
        const fx = best.amp ? Math.sin((s.t + tt) * best.sp + best.ph) * best.amp + best.x0 : best.x;
        s.cx += Math.max(-0.25, Math.min(0.25, fx - s.cx));
      }
    } else if (mode === 'human') {
      let tx = null, zz = 2;
      for (let i = 0; i < s.E.n; i++) if (s.E.z[i] > zz) { zz = s.E.z[i]; tx = s.E.x[i]; }
      if (tx === null) { let best=null,bv=-1; const rowZ=Math.max(...s.gates.map(g=>g.z)); for(const g of s.gates) if(g.z===rowZ){const v=g.op==='x'?g.val*3:g.val; if(v>bv){bv=v;best=g;}} tx = best ? best.x : 0; }
      s.cx += Math.max(-0.2, Math.min(0.2, tx - s.cx));
    } else if (mode === 'sweep') s.cx = Math.sin(s.t * 0.8) * 5;
    s.step(dt); s.events.length = 0;
  }
  return [s.state, s.t.toFixed(0), s.stars(), s.P.n];
}
const up = process.argv[2] ? JSON.parse(process.argv[2]) : {};
for (let n = 1; n <= +(process.argv[3]||30); n++) console.log(n, genLevel(n).boss ? 'B' : ' ', 'smart', play(n, 'smart', up).join(' '), '| sweep', play(n, 'sweep', up).join(' '), '| human', play(n, 'human', up).join(' '), '| idle', play(n, 'idle', up).join(' '));
