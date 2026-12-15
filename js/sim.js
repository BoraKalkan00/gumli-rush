import { evHP } from './evtable.js';
// Gumli Rush — pure game simulation (no rendering). Runs in browser and in Node for balance tests.
import { TUNE } from './tune.js';
export const HALF = 7, CANNON_Z = 16, LINE_Z = 13.8, BASE_Z = -22, MAXP = 1500, MAXE = 800;
const GX0 = -9, GZ0 = -44, GCOLS = 18, GROWS = 76;

export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isBoss(n) { return n % 5 === 0; }
export const FACES = [['x', 10], ['/', 2], ['x', 3], ['K', 0]];

// [interval multiplier, champion shot multiplier, barrel offsets]
// Gumli types: [hp, speed x, arrow cooldown (0 = none)]
export const MOB_T = { jelly: [1, 1, 0], knight: [2, 0.88, 0], archer: [1, 1, 1.35] };
export const CANNON_T = { classic: [1, 1, [0]], twin: [1.6, 1, [-0.5, 0.5]], rapid: [0.74, 1.6, [0]], fan: [2.3, 1, [-0.9, 0, 0.9]] };
export function genLevel(n, o = {}) {
  n = Math.max(1, Math.floor(n));
  const r = rng(o.seed !== undefined ? o.seed : n * 7919 + 13);
  const boss = o.seed !== undefined ? false : isBoss(n);
  const L = { n, boss };
  const hp = Math.round((1500 + Math.min(n, 20) * 500 + Math.max(0, n - 20) * 230) * (TUNE[n - 1] || TUNE[TUNE.length - 1] || 1) * (genLevel.scale || 1));
  L.baseHP = boss ? 0 : hp;
  L.bossHP = boss ? Math.round(hp * (n <= 5 ? 0.28 : 0.6)) : 0;
  L.rate = Math.min(0.7 + n * 0.32, 10);
  L.burstEvery = Math.max(8 - n * 0.12, 4);
  L.burstCount = Math.min(4 + Math.floor(n * 1.6), 60);
  L.bruteEvery = n >= 3 ? Math.max(15 - n * 0.35, 5) : 0;
  L.bruteHP = 6 + Math.floor(n / 3);
  if (boss) { L.rate *= 0.6; L.burstCount = Math.round(L.burstCount * 0.6); }
  if (n <= 2) { L.rate *= 0.55; L.burstCount = n === 1 ? 0 : 4; }
  L.par = 24 + n * 0.85;
  L.theme = Math.floor((n - 1) / 5) % 4;

  const nRows = Math.min(2 + Math.floor((n + 1) / 4), 5);
  const zTop = 8, zBot = -12;
  const gates = [];
  const mult = (best) => {
    const pool = [['x', 2], ['+', 3]];
    if (n >= 3) pool.push(['x', 3]);
    if (n >= 8) pool.push(['+', 5]);
    if (n >= 12) pool.push(['x', 4]);
    if (best) return n >= 3 && r() < 0.5 ? (n >= 12 && r() < 0.4 ? ['x', 4] : ['x', 3]) : ['x', 2];
    return pool[Math.floor(r() * pool.length)];
  };
  let chainX = (r() - 0.5) * 5; // gates chain along a path the player can follow
  for (let i = 0; i < nRows; i++) {
    const z = nRows === 1 ? 0 : zTop - (i * (zTop - zBot)) / (nRows - 1);
    const pattern = r();
    if (n <= 2 || pattern < 0.4) {
      const w = 5.2 + r() * 1.2;
      const [op, val] = mult(i === 0 || n <= 2);
      const lim = HALF - w / 2 - 0.2;
      const x0 = Math.max(-lim, Math.min(lim, chainX + (r() - 0.5) * 3));
      const g = { op, val, w, z, x0 };
      if (n >= 4 && r() < 0.45) { g.amp = Math.min(lim, 1.5 + r() * 2.5); g.sp = 0.5 + r() * 0.7; g.ph = r() * 6.28; g.x0 = Math.max(-lim + g.amp, Math.min(lim - g.amp, x0)) || 0; }
      chainX = g.x0;
      gates.push(g);
    } else {
      const w = 4.6 + r() * 0.8;
      const a = mult(true), b = n >= 6 && r() < 0.45 ? (r() < 0.5 ? ['-', 8 + n * 2] : ['/', 2]) : mult(false);
      const bestLeft = chainX < 0 ? r() < 0.75 : r() < 0.25;
      gates.push({ op: a[0], val: a[1], w, z, x0: bestLeft ? -3.6 : 3.6 });
      gates.push({ op: b[0], val: b[1], w, z, x0: bestLeft ? 3.6 : -3.6 });
      chainX = bestLeft ? -3.6 : 3.6;
    }
  }
  // Roulette gate: risk/reward on the first row
  if (o.roulette || (n >= 8 && (n === 8 || r() < 0.32))) {
    const rowZ = gates[0].z;
    for (let k = gates.length - 1; k >= 0; k--) if (Math.abs(gates[k].z - rowZ) < 0.01) gates.splice(k, 1);
    const left = r() < 0.5;
    gates.push({ op: 'R', val: 0, w: 4.8, z: rowZ, x0: left ? -3.6 : 3.6 });
    gates.push({ op: 'x', val: 2, w: 4.8, z: rowZ, x0: left ? 3.6 : -3.6 });
  }
  L.bombs = n >= 11 ? Math.min(0.06 + (n - 11) * 0.004, 0.16) : 0;
  // Giant Gumli merge gate
  if (o.giant || (n >= 7 && nRows >= 2 && (n === 7 || r() < 0.38))) {
    const row = Math.floor(nRows / 2), rowZ = zTop - (row * (zTop - zBot)) / (nRows - 1);
    for (let k = gates.length - 1; k >= 0; k--) if (Math.abs(gates[k].z - rowZ) < 0.01) gates.splice(k, 1);
    gates.push({ op: 'M', val: Math.min(120, 5 * Math.round((20 + n * 1.5) / 5)), w: 6.6, z: rowZ, x0: 0 });
    gates.sort((a, b) => b.z - a.z);
  }
  gates.sort((a, b) => b.z - a.z);
  gates.forEach((g, i) => { g.id = i; g.held = 0; g.fi = 0; g.ft = 0.45; g.x = g.x0; g.amp = g.amp || 0; g.sp = g.sp || 0; g.ph = g.ph || 0; g.left = g.op === '-' ? g.val : 0; g.cnt = 0; });
  L.gates = gates;
  // spinning blades between gate rows
  L.blades = [];
  if (n >= 8 && nRows >= 2) {
    const nb = n >= 16 && r() < 0.5 ? 2 : r() < 0.55 ? 1 : 0;
    for (let k = 0; k < nb; k++) {
      const row = Math.floor(r() * (nRows - 1));
      const z = zTop - ((row + 0.5) * (zTop - zBot)) / (nRows - 1);
      L.blades.push({ x0: 0, x: 0, z, amp: 3.5 + r() * 1.5, sp: 0.7 + r() * 0.6, ph: r() * 6.28, r: 1.15, a: 0 });
    }
  }
  L.runners = n >= 10 ? Math.min(0.12 + (n - 10) * 0.01, 0.3) : 0;
  const H = o.seed !== undefined ? null : HAND[n];
  if (H) {
    // hand-made level: fixed gates/blades, each one teaches one thing
    L.gates = H.g.map((q, i) => ({ op: q[0], val: q[1], x0: q[2], z: q[3], w: q[4] || 5.2, amp: q[5] || 0, sp: q[6] || 0, ph: 0, x: q[2], id: i, held: 0, fi: 0, ft: 0.45, left: q[0] === '-' ? q[1] : 0, cnt: 0 }));
    L.blades = (H.b || []).map(q => ({ x0: q[0], x: q[0], z: q[1], amp: q[2], sp: q[3], ph: 0, r: 1.15, a: 0 }));
    if (H.brute !== undefined) L.bruteEvery = H.brute;
    if (H.bombs !== undefined) L.bombs = H.bombs;
    if (H.runners !== undefined) L.runners = H.runners;
  }
  return L;
}
// Weekly Cup level: 60 seconds, castles keep coming back stronger, score = total damage.
// kind 0 giant (merge gate), 1 lucky (roulette), 2 boom (chain bombs), 3 gold (better multipliers)
export const EVENT_DUR = 60, EV_GROW = 1.15;
export function genEvent(week, lv, kind) {
  const n = Math.max(6, Math.min(80, Math.floor(lv)));
  const L = genLevel(n, { seed: week * 104729 + kind * 7 + n, giant: kind === 0, roulette: kind === 1 });
  L.n = 5000 + (week % 1000); L.boss = false; L.bossHP = 0;
  L.baseHP = Math.round(evHP(n) * (kind === 3 ? 2.2 : 1) * (genLevel.scale || 1)); // gold week gates hit much harder
  L.event = { dur: EVENT_DUR, kind };
  if (kind === 2) L.bombs = Math.max(L.bombs, 0.16);
  if (kind === 3) for (const g of L.gates) { if (g.op === 'x') g.val = Math.min(5, g.val + 1); else if (g.op === '+') g.val += 5; else if (g.op === '-' || g.op === '/') { g.op = 'x'; g.val = 2; g.left = 0; } }
  return L;
}
// [op, value, x, z, width, moveAmp, moveSpeed]; blades: [x, z, amp, speed]
export const HAND = {
  1: { g: [['x', 2, 0, 6, 7.5], ['x', 2, 0, -5, 7.5]], brute: 0 },
  2: { g: [['+', 5, 0, 7, 7], ['x', 2, -2.5, -1, 6], ['x', 2, 0, -9, 7.5]], brute: 0 },
  3: { g: [['x', 3, -3.6, 6, 4.8], ['x', 2, 3.6, 6, 4.8], ['x', 2, -2.5, -5, 6]], brute: 12 },
  4: { g: [['x', 3, 0, 5, 4.8, 4.2, 0.9], ['+', 5, 3.6, -3, 4.8], ['x', 2, -3.6, -3, 4.8], ['x', 2, 0, -10, 7]], brute: 11 },
  5: { g: [['x', 2, 0, 7, 7], ['x', 3, -2, -1, 5.5], ['x', 2, 0, -9, 7]] },
  6: { g: [['x', 3, 3.6, 7, 4.8], ['-', 20, -3.6, 7, 4.8], ['x', 2, 2.5, -2, 6], ['+', 5, 0, -10, 7]], brute: 10 },
  7: { g: [['x', 2, 0, 7, 7], ['M', 25, 0, -1, 6.6], ['x', 3, 0, -9, 6.6]], brute: 10 },
  8: { g: [['R', 0, -3.6, 7, 4.8], ['x', 2, 3.6, 7, 4.8], ['x', 2, 0, -3, 7], ['+', 5, -2.5, -10, 6]], brute: 9 },
  9: { g: [['x', 3, 0, 7, 6], ['x', 2, -3.6, -6, 4.8], ['/', 2, 3.6, -6, 4.8]], b: [[0, 1, 4.5, 0.9]], brute: 9 },
  10: { g: [['x', 3, -3.6, 8, 4.8], ['/', 2, 3.6, 8, 4.8], ['M', 30, -1, 0, 6.6], ['x', 2, 0, -9, 7]], b: [[0, 4, 4.5, 0.8]] },
  // 11-30: each level has one idea; bosses on 15/20/25/30
  11: { g: [['x', 3, 0, 7, 7], ['x', 2, -3.6, -2, 4.8], ['+', 10, 3.6, -2, 4.8], ['x', 2, 0, -10, 7]], bombs: 0.14, brute: 9 },
  12: { g: [['x', 2, 0, 8, 7], ['x', 4, 0, 1, 4.2, 4.5, 0.8], ['x', 2, -3.6, -8, 4.8], ['/', 2, 3.6, -8, 4.8]], brute: 9 },
  13: { g: [['x', 2, -3.6, 8, 4.8], ['x', 3, 3.6, 8, 4.8], ['M', 30, 0, 0, 6.6], ['x', 3, 0, -8, 7]], brute: 9 },
  14: { g: [['R', 0, -3.6, 8, 4.8], ['x', 3, 3.6, 8, 4.8], ['x', 2, 0, 0, 6, 2.5, 0.9], ['-', 30, -3.6, -9, 4.8], ['x', 3, 3.6, -9, 4.8]] },
  15: { g: [['x', 3, 0, 7, 7], ['+', 10, -3.6, 0, 4.8], ['x', 2, 3.6, 0, 4.8], ['x', 3, 0, -8, 5.5, 3.5, 0.7]] },
  16: { g: [['x', 3, 0, 8, 7], ['x', 2, 0, -2, 7], ['x', 3, 0, -11, 7]], b: [[0, 3, 4.5, 0.9], [0, -6.5, 4.5, 1.1]] },
  17: { g: [['x', 4, -3.6, 8, 4.8], ['x', 2, 3.6, 8, 4.8], ['/', 2, -3.6, 0, 4.8], ['x', 2, 3.6, 0, 4.8], ['x', 3, 0, -9, 7]] },
  18: { g: [['x', 3, 0, 8, 4.2, 4.5, 0.7], ['x', 2, 0, 1, 4.2, 4.5, 1.0], ['M', 35, 0, -5, 6.6], ['x', 3, 0, -11, 4.2, 4.5, 0.9]] },
  19: { g: [['x', 3, 0, 8, 7], ['+', 15, -3.6, 0, 4.8], ['x', 2, 3.6, 0, 4.8], ['x', 3, 0, -9, 7]], runners: 0.32, brute: 8 },
  20: { g: [['R', 0, 0, 8, 6], ['x', 3, 0, 1, 7], ['M', 40, 0, -5, 6.6], ['x', 2, 0, -11, 7]] },
  21: { g: [['x', 3, -3.6, 8, 4.8], ['+', 15, 3.6, 8, 4.8], ['M', 40, 0, 0, 6.6], ['x', 3, 0, -9, 7]], bombs: 0.2 },
  22: { g: [['x', 3, -3.6, 8, 4.8], ['/', 2, 3.6, 8, 4.8], ['/', 2, -3.6, 0, 4.8], ['x', 4, 3.6, 0, 4.8], ['x', 3, -3.6, -9, 4.8], ['/', 2, 3.6, -9, 4.8]] },
  23: { g: [['x', 2, 0, 8, 7.5], ['x', 2, 0, 3, 7.5], ['x', 2, 0, -2.5, 7.5], ['x', 2, 0, -7, 7.5], ['x', 3, 0, -11.5, 7.5]], b: [[0, 0.3, 4.5, 1.0]] },
  24: { g: [['R', 0, -3.6, 8, 4.8], ['R', 0, 3.6, 8, 4.8], ['x', 3, 0, 0, 7], ['M', 45, 0, -9, 6.6]] },
  25: { g: [['x', 3, 0, 8, 5.5, 3, 0.8], ['x', 4, -3.6, 0, 4.8], ['-', 40, 3.6, 0, 4.8], ['M', 50, 0, -6, 6.6], ['x', 2, 0, -11.5, 7]], b: [[0, -3, 4.5, 1.0]] },
  26: { g: [['x', 3, 0, 8, 7], ['x', 4, 0, 1, 4.2, 4.5, 1.1], ['-', 40, -3.6, -6, 4.8], ['x', 3, 3.6, -6, 4.8], ['x', 2, 0, -11.5, 7]], b: [[0, -2.5, 4.5, 1.2]] },
  27: { g: [['x', 3, -3.6, 8, 4.8], ['x', 3, 3.6, 8, 4.8], ['M', 45, 0, 1, 6.6], ['x', 3, 0, -5, 7], ['x', 2, 0, -11, 7]], b: [[0, -8, 4.5, 1.0]], bombs: 0.18 },
  28: { g: [['x', 3, 0, 8, 7], ['x', 3, 0, 0, 7], ['x', 3, 0, -9, 7]], b: [[0, 4, 4.8, 1.2], [0, -4.5, 4.8, 1.3]], runners: 0.3 },
  29: { g: [['R', 0, -3.6, 8, 4.8], ['x', 3, 3.6, 8, 4.8], ['x', 4, 0, 2, 4.2, 4.5, 1.0], ['/', 2, -3.6, -4, 4.8], ['x', 3, 3.6, -4, 4.8], ['M', 50, 0, -10, 6.6]], b: [[0, -1, 4.5, 1.1]] },
  30: { g: [['x', 3, 0, 8, 5.5, 3, 0.8], ['R', 0, -3.6, 2, 4.8], ['x', 3, 3.6, 2, 4.8], ['M', 50, 0, -4, 6.6], ['x', 4, 0, -10, 4.8, 4, 1.0]], b: [[0, -7, 4.5, 1.2]] },
  // capture-only levels for store/ad videos
  901: { g: [['x', 2, 0, 8, 7.5], ['x', 3, 0, 3, 7.5], ['x', 2, 0, -2, 7.5], ['x', 3, 0, -7, 7.5], ['x', 4, 0, -11, 7.5]], brute: 0 },
  902: { g: [['x', 3, 0, 8, 7.5], ['M', 40, 0, 1, 6.6], ['x', 3, 0, -6, 7], ['x', 2, 0, -11, 7]], brute: 6 },
  903: { g: [['R', 0, 0, 7, 7], ['x', 3, 0, -2, 7], ['x', 2, 0, -9, 7]], brute: 0 },
  904: { g: [['x', 3, 0, 8, 7.5], ['x', 2, 0, 1, 7.5]], brute: 4 },
  906: { g: [['x', 3, 0, 9, 7.5], ['x', 2, 0, 5, 7.5]], brute: 6 },
};

function pool(max) {
  return { n: 0, x: new Float32Array(max), z: new Float32Array(max), hp: new Int16Array(max), t: new Uint8Array(max), m: new Uint32Array(max), ph: new Float32Array(max), st: new Float32Array(max) };
}

export function createSim(L, up = {}) {
  const r = rng(L.n * 31 + 7);
  const lvUp = (k) => Math.max(0, Math.min(10, up[k] | 0));
  const s = {
    L, t: 0, cx: 0, firing: false, fireT: 0, shots: 0, state: 'play', kills: 0,
    interval: Math.max(0.05, 0.125 * Math.pow(0.93, lvUp('rate'))),
    multi: lvUp('multi') * 0.08,
    champNeed: Math.max(18, 42 - lvUp('champ') * 3),
    meteors: [], ultBase: 0, ultNeed: 55, ultOn: !!up.ult, ultUses: 0,
    P: pool(MAXP), E: pool(MAXE),
    bombs: [], maxChain: 0,
    gates: L.gates.map(g => Object.assign({}, g)), blades: L.blades.map(b => Object.assign({}, b)),
    baseHP: L.baseHP, baseMax: L.baseHP,
    boss: L.boss ? { x: 0, z: BASE_Z + 6, hp: L.bossHP, max: L.bossHP, r: 2.7, hit: 0 } : null,
    spawnAcc: 0, burstT: 8, bruteT: L.bruteEvery || 0,
    events: [],
    shield: Math.max(0, (up.wall | 0) * 3), shieldMax: Math.max(0, (up.wall | 0) * 3),
    champMul: 1 + 0.25 * Math.max(0, up.hall | 0),
    reserve: Math.max(0, (up.barracks | 0) * 12),
    cap: Math.max(200, Math.min(MAXP, up.cap || MAXP)),
    ctype: up.champType || 'crown',
    castles: 0, scoreBase: 0,
  };
  s.score = () => s.scoreBase + Math.max(0, s.baseMax - Math.max(0, s.baseHP));
  { // cannon type: [interval x, champion shots x, barrel offsets]; level makes it fire faster
    const C = CANNON_T[up.cannon] || CANNON_T.classic, clv = Math.max(1, Math.min(10, up.canLv | 0 || 1));
    s.interval *= C[0] * Math.pow(0.96, clv - 1); s.offs = C[2];
    s.champNeed = Math.max(6, Math.round(s.champNeed / C[0] * C[1]));
    const M = MOB_T[up.mob] || MOB_T.jelly, mlv = Math.max(1, Math.min(10, up.mobLv | 0 || 1));
    s.unitHP = M[0]; s.unitSpd = M[1]; s.arrowCd = M[2] ? M[2] * Math.pow(0.95, mlv - 1) : 0; s.multi += 0.02 * (mlv - 1); }
  { const pw = (1 + 0.15 * Math.max(0, (up.champLv || 1) - 1)) * s.champMul;
    const T = { crown: [14, 14, 3.5], bomber: [10, 30, 3.8], tank: [42, 28, 2.6], frost: [14, 14, 3.5] }[s.ctype] || [14, 14, 3.5];
    s.champHP = Math.round(T[0] * pw); s.champDmg = Math.round(T[1] * pw); s.champSpd = T[2]; }
  const P = s.P, E = s.E;
  const head = new Int32Array(GCOLS * GROWS), next = new Int32Array(MAXP);
  const pRowN = new Float32Array(GROWS), pRowX = new Float32Array(GROWS), eRowN = new Float32Array(GROWS), eRowX = new Float32Array(GROWS);
  function rows(A, N, X) {
    N.fill(0); X.fill(0);
    for (let i = 0; i < A.n; i++) { if (A.hp[i] <= 0) continue; const rw = Math.floor(A.z[i] - GZ0); if (rw >= 0 && rw < GROWS) { N[rw]++; X[rw] += A.x[i]; } }
  }
  // steer x toward the crowd of the other side found in rows ahead (dir: -1 = toward smaller z)
  function steerTarget(x, z, dir, N, X) {
    const r0 = Math.floor(z - GZ0);
    let n = 0, sx = 0;
    for (let k = 1; k <= 5; k++) { const rw = r0 + dir * k; if (rw < 0 || rw >= GROWS) break; n += N[rw]; sx += X[rw]; }
    if (n < 1) return x;
    const tx = sx / n;
    return Math.abs(tx - x) < 4 ? tx : x;
  }
  const ev = (e) => { if (s.events.length < 3000) s.events.push(e); };

  function spawnP(x, z, t, m) {
    if (P.n >= s.cap) return -1;
    const i = P.n++;
    P.x[i] = Math.max(-HALF + 0.45, Math.min(HALF - 0.45, x)); P.z[i] = z; P.t[i] = t; P.hp[i] = t === 1 ? s.champHP : t === 0 ? s.unitHP : 1; P.m[i] = m; P.ph[i] = r() * 6.28; P.st[i] = 0.4;
    return i;
  }
  function spawnE(x, z, t) {
    if (E.n >= MAXE) return -1;
    const i = E.n++;
    E.x[i] = Math.max(-HALF + 0.6, Math.min(HALF - 0.6, x)); E.z[i] = z; E.t[i] = t; E.hp[i] = t === 1 ? L.bruteHP : 1; E.m[i] = 0; E.ph[i] = r() * 6.28;
    return i;
  }
  s.champProgress = () => s.shots / s.champNeed;
  // Candy Meteor ultimate: charged by kills, drops 7 meteors on the enemies closest to your line
  s.ultCharge = () => (s.ultOn ? Math.min(1, (s.kills - s.ultBase) / s.ultNeed) : 0);
  s.useUlt = () => {
    if (!s.ultOn || s.state !== 'play' || s.meteors.length || s.ultCharge() < 1) return false;
    s.ultBase = 1e9; s.ultUses++;
    const idx = []; for (let e = 0; e < E.n; e++) if (E.hp[e] > 0) idx.push(e);
    idx.sort((a, b) => E.z[b] - E.z[a]);
    for (let k = 0; k < 7; k++) {
      let x, z;
      if (idx.length) { const e = idx[Math.min(idx.length - 1, Math.floor(r() * Math.min(idx.length, 30)))]; x = E.x[e] + (r() - 0.5) * 1.5; z = E.z[e] - 1.2; }
      else { x = (r() - 0.5) * 10; z = BASE_Z + 4 + r() * 6; }
      x = Math.max(-HALF + 1, Math.min(HALF - 1, x)); z = Math.max(BASE_Z + 2, Math.min(LINE_Z - 2, z));
      const t = 0.45 + k * 0.14; s.meteors.push({ x, z, t }); ev({ k: 'meteorFall', x, z, t });
    }
    ev({ k: 'ult' });
    return true;
  };
  function meteorHit(m) {
    const R2 = 3.3 * 3.3, boss = s.boss; let killed = 0;
    for (let e = 0; e < E.n; e++) {
      if (E.hp[e] <= 0) continue;
      const dx = E.x[e] - m.x, dz = E.z[e] - m.z;
      if (dx * dx + dz * dz < R2) { E.hp[e] -= E.t[e] === 1 ? 8 : 2; if (E.hp[e] <= 0) { killed++; s.kills++; ev({ k: 'pop', x: E.x[e], z: E.z[e], c: E.t[e] === 1 ? 2 : 1 }); if (E.t[e] === 4) queueBomb(E.x[e], E.z[e], 0); } }
    }
    if (boss && boss.hp > 0) { const dx = boss.x - m.x, dz = boss.z - m.z; if (dx * dx + dz * dz < 25) { const d = Math.round(boss.max * 0.03); boss.hp -= d; boss.hit = 0.12; ev({ k: 'bosshit', x: boss.x, z: boss.z, d }); } }
    else if (!boss && m.z < BASE_Z + 6 && s.baseHP > 0) { const d = Math.round(s.baseMax * 0.025); s.baseHP -= d; ev({ k: 'basehit', x: m.x, z: m.z, d }); }
    ev({ k: 'meteor', x: m.x, z: m.z, killed });
  }
  const giantR = (hp) => 1.0 + Math.min(1.8, Math.sqrt(hp) * 0.12);
  s.giantR = giantR;

  function shoot() {
    s.shots++;
    const z = CANNON_Z - 1.4;
    if (s.shots >= s.champNeed) {
      s.shots = 0;
      spawnP(s.cx, z, 1, 0);
      ev({ k: 'champ', x: s.cx });
    } else {
      for (const o of s.offs) spawnP(s.cx + o + (r() - 0.5) * 0.3, z, 0, 0);
      if (r() < s.multi) spawnP(s.cx + (r() < 0.5 ? -0.7 : 0.7), z, 0, 0);
      ev({ k: 'shot', x: s.cx });
    }
  }

  s.step = function (dt) {
    if (s.state !== 'play') return;
    s.t += dt;
    for (const g of s.gates) {
      if (g.amp) g.x = Math.max(-HALF + g.w / 2, Math.min(HALF - g.w / 2, g.x0 + Math.sin(s.t * g.sp + g.ph) * g.amp));
    }
    for (const b of s.blades) { b.x = b.x0 + Math.sin(s.t * b.sp + b.ph) * b.amp; b.a += dt * 9; }
    for (let gi = 0; gi < s.gates.length; gi++) { const g = s.gates[gi]; if (g.op !== 'R') continue; g.ft -= dt; if (g.ft <= 0) { g.ft = 0.45; g.fi = (g.fi + 1) % FACES.length; ev({ k: 'roulette', g: gi }); } }
    for (let k = s.meteors.length - 1; k >= 0; k--) { const m = s.meteors[k]; m.t -= dt; if (m.t <= 0) { s.meteors.splice(k, 1); meteorHit(m); if (!s.meteors.length) s.ultBase = s.kills; } }
    // bombs waiting to go off (chain reactions)
    for (let k = s.bombs.length - 1; k >= 0; k--) { const b = s.bombs[k]; b.t -= dt; if (b.t <= 0) { s.bombs.splice(k, 1); explode(b); } }
    s.cx = Math.max(-HALF + 0.8, Math.min(HALF - 0.8, s.cx));
    if (s.reserve > 0 && s.t > 0.3) {
      const k = Math.min(s.reserve, 2); s.reserve -= k;
      for (let j = 0; j < k; j++) spawnP((r() - 0.5) * 10, CANNON_Z - 2 - r(), 0, 0);
    }
    s.fireT -= dt;
    if (s.firing && s.fireT <= 0) { s.fireT = s.interval; shoot(); }

    rows(P, pRowN, pRowX); rows(E, eRowN, eRowX);
    // player units
    const boss = s.boss;
    for (let i = 0; i < P.n; i++) {
      if (P.hp[i] <= 0) continue;
      const champ = P.t[i] === 1, giant = P.t[i] === 3;
      const pz = P.z[i];
      const z = pz - (champ ? s.champSpd : giant ? 3.1 : 5.4 * s.unitSpd) * dt;
      P.z[i] = z;
      let x = P.x[i];
      if (boss && boss.hp > 0 && z - boss.z < 7) {
        const d = boss.x - x; x += Math.max(-3.5 * dt, Math.min(3.5 * dt, d)); P.x[i] = x;
      }
      if (z < BASE_Z - 2) { P.hp[i] = 0; continue; }
      if (!(boss && z - boss.z < 7)) {
        const tx = steerTarget(x, z, -1, eRowN, eRowX);
        x += Math.max(-1.6 * dt, Math.min(1.6 * dt, tx - x)); P.x[i] = x;
      }
      for (let gi = 0; gi < s.gates.length; gi++) {
        const g = s.gates[gi];
        const bit = 1 << gi;
        if (!g.dead && pz > g.z && z <= g.z && (P.m[i] & bit) === 0 && Math.abs(x - g.x) < g.w / 2) {
          P.m[i] |= bit;
          let gop = g.op, gval = g.val;
          if (gop === 'R') { const f = FACES[g.fi]; gop = f[0]; gval = f[1]; ev({ k: 'rouletteHit', g: gi, f: g.fi }); }
          if (gop === 'K') { if (giant) { P.hp[i] = Math.max(1, Math.ceil(P.hp[i] / 2)); continue; } if (!champ) { P.hp[i] = 0; ev({ k: 'absorb', g: gi, x, z }); break; } continue; }
          if (gop === '/' && g.op === 'R') { if (giant) { P.hp[i] = Math.max(1, Math.ceil(P.hp[i] / 2)); continue; } g.cnt++; if (!champ && g.cnt % 2 === 0) { P.hp[i] = 0; ev({ k: 'absorb', g: gi, x, z }); break; } continue; }
          if (giant) {
            if (gop === 'x') { P.hp[i] = Math.min(2500, P.hp[i] * gval); ev({ k: 'giantgrow', x, z, g: gi }); }
            else if (g.op === '+') { P.hp[i] = Math.min(2500, P.hp[i] + g.val * 4); ev({ k: 'giantgrow', x, z, g: gi }); }
            else if (g.op === '-') { const d = Math.min(P.hp[i], g.left); P.hp[i] -= d; g.left -= d; if (g.left <= 0) { g.dead = true; ev({ k: 'gatebreak', g: gi }); } if (P.hp[i] <= 0) { ev({ k: 'pop', x, z, c: 0 }); break; } }
            else if (g.op === '/') { P.hp[i] = Math.max(1, Math.ceil(P.hp[i] / 2)); ev({ k: 'absorb', g: gi, x, z }); }
            continue;
          }
          if (g.op === 'M') {
            if (champ) continue;
            P.hp[i] = 0; g.held++; ev({ k: 'mergeIn', g: gi });
            if (g.held >= g.val) { g.held -= g.val; const gi2 = spawnP(g.x + (r() - 0.5) * 3, g.z - 1.8, 3, P.m[i] | bit); if (gi2 >= 0) { P.hp[gi2] = g.val; ev({ k: 'giant', x: g.x, z: g.z - 1.8, hp: g.val }); } else g.held += g.val; }
            break;
          }
          if (g.op === '-') {
            if (champ) { g.left = 0; } else { g.left--; P.hp[i] = 0; }
            ev({ k: 'absorb', g: gi, x, z });
            if (g.left <= 0) { g.dead = true; ev({ k: 'gatebreak', g: gi }); }
            if (P.hp[i] <= 0) break;
            continue;
          }
          if (g.op === '/') {
            g.cnt++;
            if (!champ && g.cnt % 2 === 0) { P.hp[i] = 0; ev({ k: 'absorb', g: gi, x, z }); break; }
            continue;
          }
          let extra = gop === 'x' ? gval - 1 : gval;
          if (champ) extra *= 3;
          let made = 0;
          for (let k = 0; k < extra; k++) {
            if (spawnP(x + (r() - 0.5) * 1.4, z - 0.15 - r() * 0.9, 0, P.m[i]) >= 0) made++;
          }
          ev({ k: 'gate', g: gi, n: made });
        }
      }
      if (P.hp[i] <= 0) continue;
      if (s.arrowCd && !champ && !giant) { // Archer Gumli: shoots the nearest Grumpling ahead
        P.st[i] -= dt;
        if (P.st[i] <= 0) {
          P.st[i] = s.arrowCd; let best = -1, bd = 26;
          for (let e = 0; e < E.n; e++) { if (E.hp[e] <= 0) continue; const dz = z - E.z[e]; if (dz < 0 || dz > 5) continue; const dx = E.x[e] - x, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = e; } }
          if (best >= 0) {
            E.hp[best]--; ev({ k: 'arrow', x, z, ex: E.x[best], ez: E.z[best] });
            if (E.hp[best] <= 0) { s.kills++; ev({ k: 'pop', x: E.x[best], z: E.z[best], c: E.t[best] === 1 ? 2 : 1 }); if (E.t[best] === 4) queueBomb(E.x[best], E.z[best], 0); }
          } else if (boss && boss.hp > 0 && z - boss.z < 8) { boss.hp--; boss.hit = 0.08; ev({ k: 'arrow', x, z, ex: boss.x, ez: boss.z }); ev({ k: 'bosshit', x: boss.x, z: boss.z, d: 1 }); }
          else if (!boss && s.baseHP > 0 && z - BASE_Z < 10) { s.baseHP--; ev({ k: 'arrow', x, z, ex: x, ez: BASE_Z + 2 }); ev({ k: 'basehit', x, z: BASE_Z + 3, d: 1 }); }
        }
      }
      if (!champ && !giant) {
        let cut = false;
        for (const b of s.blades) { const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz < b.r * b.r) { cut = true; break; } }
        if (cut) { P.hp[i] = 0; ev({ k: 'pop', x, z, c: 0 }); ev({ k: 'blade', x, z }); continue; }
      }
      if (boss && boss.hp > 0) {
        const dx = x - boss.x, dz = z - boss.z, rr = boss.r + (champ ? 0.8 : giant ? giantR(P.hp[i]) : 0.4);
        if (dx * dx + dz * dz < rr * rr) {
          const dmg = champ ? s.champDmg : giant ? P.hp[i] * 2 : P.hp[i];
          boss.hp -= dmg; boss.hit = 0.12; P.hp[i] = 0;
          ev({ k: 'bosshit', x, z, d: dmg });
          continue;
        }
      }
      if (!boss && z <= BASE_Z + 3.4 + (giant ? giantR(P.hp[i]) - 0.5 : 0)) {
        const dmg = champ ? s.champDmg : giant ? P.hp[i] * 2 : P.hp[i];
        s.baseHP -= dmg; P.hp[i] = 0;
        ev({ k: 'basehit', x, z, d: dmg });
      }
    }

    // enemies (frost champions slow everything around them)
    const frost = [];
    if (s.ctype === 'frost') for (let i = 0; i < P.n; i++) if (P.t[i] === 1 && P.hp[i] > 0) frost.push(P.x[i], P.z[i]);
    for (let i = 0; i < E.n; i++) {
      if (E.hp[i] <= 0) continue;
      let slow = 1;
      for (let f = 0; f < frost.length; f += 2) { const dx = E.x[i] - frost[f], dz = E.z[i] - frost[f + 1]; if (dx * dx + dz * dz < 13) { slow = 0.3; break; } }
      E.z[i] += (E.t[i] === 1 ? 1.8 : E.t[i] === 2 ? 4.1 : 2.9) * dt * slow;
      for (const b of s.blades) { const dx = E.x[i] - b.x, dz = E.z[i] - b.z; if (dx * dx + dz * dz < b.r * b.r && E.t[i] !== 1) { E.hp[i] = 0; s.kills++; ev({ k: 'pop', x: E.x[i], z: E.z[i], c: 1 }); ev({ k: 'blade', x: E.x[i], z: E.z[i] }); if (E.t[i] === 4) queueBomb(E.x[i], E.z[i], 0); break; } }
      if (E.hp[i] <= 0) continue;
      const tx = steerTarget(E.x[i], E.z[i], 1, pRowN, pRowX);
      E.x[i] += Math.max(-2.2 * dt, Math.min(2.2 * dt, tx - E.x[i]));
      if (E.z[i] >= LINE_Z) {
        if (s.shield > 0) { s.shield -= E.t[i] === 1 ? Math.min(s.shield, 3) : 1; E.hp[i] = 0; ev({ k: 'shield', x: E.x[i] }); }
        else { s.state = 'lose'; ev({ k: 'breach', x: E.x[i] }); }
      }
    }
    if (boss && boss.hp > 0) {
      boss.z += 0.34 * dt; boss.hit = Math.max(0, boss.hit - dt);
      if (boss.z + boss.r >= LINE_Z) { s.state = 'lose'; ev({ k: 'breach', x: boss.x }); }
    }

    // collisions (spatial hash on player units)
    head.fill(-1);
    for (let i = 0; i < P.n; i++) {
      if (P.hp[i] <= 0) continue;
      if (P.t[i] === 3) { giantStep(i, dt); continue; }
      const c = Math.floor(P.x[i] - GX0), rw = Math.floor(P.z[i] - GZ0);
      if (c < 0 || c >= GCOLS || rw < 0 || rw >= GROWS) continue;
      const h = rw * GCOLS + c; next[i] = head[h]; head[h] = i;
    }
    for (let e = 0; e < E.n; e++) {
      if (E.hp[e] <= 0) continue;
      const brute = E.t[e] === 1, re = brute ? 0.95 : 0.42, span = brute ? 2 : 1;
      const ex = E.x[e], ez = E.z[e];
      const c0 = Math.floor(ex - GX0), r0 = Math.floor(ez - GZ0);
      outer:
      for (let rw = r0 - span; rw <= r0 + span; rw++) {
        if (rw < 0 || rw >= GROWS) continue;
        for (let c = c0 - span; c <= c0 + span; c++) {
          if (c < 0 || c >= GCOLS) continue;
          for (let p = head[rw * GCOLS + c]; p !== -1; p = next[p]) {
            if (P.hp[p] <= 0) continue;
            const rp = P.t[p] === 1 ? 0.85 : 0.42, rr = re + rp;
            const dx = P.x[p] - ex, dz = P.z[p] - ez;
            if (dx * dx + dz * dz < rr * rr) {
              if (P.t[p] === 1 && s.ctype === 'bomber') { P.hp[p] = 0; explode({ x: P.x[p], z: P.z[p], chain: 0, r: 3.2, champ: true }); if (E.hp[e] <= 0) break outer; continue; }
              const d = Math.min(P.hp[p], E.hp[e]);
              P.hp[p] -= d; E.hp[e] -= d;
              if (P.hp[p] <= 0) ev({ k: 'pop', x: P.x[p], z: P.z[p], c: 0 });
              if (E.hp[e] <= 0) { s.kills++; ev({ k: 'pop', x: ex, z: ez, c: brute ? 2 : 1 }); if (E.t[e] === 4) queueBomb(ex, ez, 0); break outer; }
            }
          }
        }
      }
    }

    // compact
    compact(P); compact(E);

    // spawner
    if (s.t > 1.5) {
      s.spawnAcc += L.rate * dt;
      while (s.spawnAcc >= 1) { s.spawnAcc -= 1; const q = r(); spawnE((r() - 0.5) * 2 * (HALF - 1), spawnZ(), q < L.runners ? 2 : q < L.runners + (L.bombs || 0) ? 4 : 0); }
      s.burstT -= dt;
      if (s.burstT <= 0) {
        s.burstT = L.burstEvery;
        if (L.burstCount > 0) ev({ k: 'wave' });
        const cx = (r() - 0.5) * 2 * (HALF - 2.5);
        for (let k = 0; k < L.burstCount; k++) spawnE(cx + (r() - 0.5) * 4, spawnZ() - r() * 3, r() < (L.bombs || 0) * 1.5 ? 4 : 0);
      }
      if (L.bruteEvery) {
        s.bruteT -= dt;
        if (s.bruteT <= 0) { s.bruteT = L.bruteEvery; spawnE((r() - 0.5) * 2 * (HALF - 2), spawnZ(), 1); }
      }
    }

    if (s.state === 'play' && L.event) {
      if (s.baseHP <= 0) { s.scoreBase += s.baseMax; s.castles++; s.baseMax = Math.round(s.baseMax * EV_GROW); s.baseHP = s.baseMax; ev({ k: 'castle', n: s.castles }); }
      if (s.t >= L.event.dur) { s.state = 'done'; ev({ k: 'done' }); }
    } else if (s.state === 'lose' && L.event) ev({ k: 'lose' });
    else if (s.state === 'play') {
      if (boss ? boss.hp <= 0 : s.baseHP <= 0) {
        s.state = 'win';
        if (boss) boss.hp = 0; else s.baseHP = 0;
        ev({ k: 'win' });
      }
    } else if (s.state === 'lose') ev({ k: 'lose' });
  };

  function spawnZ() { return BASE_Z + 3.8; }
  function queueBomb(x, z, chain) { if (s.bombs.length < 60) s.bombs.push({ x, z, chain, t: chain ? 0.13 : 0.05 }); }
  function explode(b) {
    const R2 = (b.r || 2.4) * (b.r || 2.4); let killed = 0;
    for (let e = 0; e < E.n; e++) {
      if (E.hp[e] <= 0) continue;
      const dx = E.x[e] - b.x, dz = E.z[e] - b.z;
      if (dx * dx + dz * dz < R2) { E.hp[e] -= E.t[e] === 1 ? 3 : 1; if (E.hp[e] <= 0) { killed++; s.kills++; ev({ k: 'pop', x: E.x[e], z: E.z[e], c: E.t[e] === 1 ? 2 : 1 }); if (E.t[e] === 4) queueBomb(E.x[e], E.z[e], b.chain + 1); } }
    }
    if (!b.champ) s.maxChain = Math.max(s.maxChain, b.chain + 1);
    ev({ k: b.champ ? 'champboom' : 'bomb', x: b.x, z: b.z, chain: b.chain + 1, killed });
  }
  function giantStep(i, dt) {
    const gx = P.x[i], gz = P.z[i], R0 = giantR(P.hp[i]);
    // body contact: trades hp with enemies it touches
    for (let e = 0; e < E.n && P.hp[i] > 0; e++) {
      if (E.hp[e] <= 0) continue;
      const dx = E.x[e] - gx, dz = E.z[e] - gz, rr = R0 + (E.t[e] === 1 ? 0.95 : 0.42);
      if (dx * dx + dz * dz < rr * rr) { const d = Math.min(P.hp[i], E.hp[e]); P.hp[i] -= d; E.hp[e] -= d; if (E.hp[e] <= 0) { s.kills++; ev({ k: 'pop', x: E.x[e], z: E.z[e], c: E.t[e] === 1 ? 2 : 1 }); if (E.t[e] === 4) queueBomb(E.x[e], E.z[e], 0); } }
    }
    if (P.hp[i] <= 0) { ev({ k: 'giantdie', x: gx, z: gz }); return; }
    // stomp: every 0.7 s crushes enemies around it for free
    P.st[i] -= dt;
    if (P.st[i] <= 0) {
      P.st[i] = 0.7; const SR2 = (R0 + 2.2) * (R0 + 2.2); let hit = 0;
      for (let e = 0; e < E.n; e++) {
        if (E.hp[e] <= 0) continue;
        const dx = E.x[e] - gx, dz = E.z[e] - gz;
        if (dx * dx + dz * dz < SR2) { E.hp[e] -= E.t[e] === 1 ? 3 : 1; hit++; if (E.hp[e] <= 0) { s.kills++; ev({ k: 'pop', x: E.x[e], z: E.z[e], c: E.t[e] === 1 ? 2 : 1 }); if (E.t[e] === 4) queueBomb(E.x[e], E.z[e], 0); } }
      }
      ev({ k: 'stomp', x: gx, z: gz, r: R0 + 2.2, hit });
    }
  }

  function compact(A) {
    let j = 0;
    for (let i = 0; i < A.n; i++) {
      if (A.hp[i] > 0) {
        if (i !== j) { A.x[j] = A.x[i]; A.z[j] = A.z[i]; A.hp[j] = A.hp[i]; A.t[j] = A.t[i]; A.m[j] = A.m[i]; A.ph[j] = A.ph[i]; A.st[j] = A.st[i]; }
        j++;
      }
    }
    A.n = j;
  }

  s.revive = function (shield = 5) {
    for (let i = 0; i < E.n; i++) if (E.z[i] > LINE_Z - 16) { E.hp[i] = 0; ev({ k: 'pop', x: E.x[i], z: E.z[i], c: E.t[i] === 1 ? 2 : 1 }); }
    compact(E);
    if (s.boss) s.boss.z = Math.max(BASE_Z + 4, s.boss.z - 12);
    s.shield += shield; s.shieldMax = Math.max(s.shieldMax, s.shield);
    s.state = 'play'; s.revived = true;
  };
  s.stars = function () {
    if (s.state !== 'win') return 0;
    return s.t <= L.par ? 3 : s.t <= L.par * 1.4 ? 2 : 1;
  };
  return s;
}
