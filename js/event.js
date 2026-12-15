// Weekly Cup: one themed 60-second challenge per week (Monday 00:00 local time to the next Monday).
// Rivals in the league are computer-controlled teams; the screen says so. Pure logic, no DOM.
import { rng, genEvent, EV_GROW } from './sim.js';

export const EV_UNLOCK = 6;            // opens after the first boss (level 5)
export const TICKETS_PER_DAY = 3, AD_TICKETS_PER_DAY = 2;
export const KINDS = [
  { id: 'giant', icon: '🟣', name: 'Giant Week', desc: 'Every run has a Merge gate. Build Giant Gumlis!' },
  { id: 'lucky', icon: '🎰', name: 'Lucky Week', desc: 'Every run has a Roulette gate. Go for ×10!' },
  { id: 'boom', icon: '💣', name: 'Boom Week', desc: 'Bomb Grumplings everywhere. Chain the explosions!' },
  { id: 'gold', icon: '✨', name: 'Gold Week', desc: 'Better gates, tougher castles. Smash them all!' },
];
// castles to destroy in one run (60 s)
export const MILESTONES = [
  { c: 1, k: 'coins' }, { c: 3, k: 'keys' }, { c: 5, k: 'chest' }, { c: 7, k: 'crown' },
];
const DAY = 86400000;
function monday(d) { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; }
// week number counted from Monday 5 Jan 1970 in local time (stable across DST)
export function weekOf(date = new Date()) {
  const m = monday(date), start = new Date(m), end = new Date(m); end.setDate(end.getDate() + 7);
  const wk = Math.round((Date.UTC(m.getFullYear(), m.getMonth(), m.getDate()) - Date.UTC(1970, 0, 5)) / (7 * DAY));
  return { wk, kind: ((wk % 4) + 4) % 4, start: start.getTime(), end: end.getTime() };
}
export function dayKey(date = new Date()) { return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate(); }
export function eventLevel(wk, lv, kind) { return genEvent(wk, lv, kind); }
// score of destroying c castles (fractional) when the first castle has h HP
export function castleScore(h, c) { const g = EV_GROW, k = Math.floor(c), f = c - k; return Math.round(h * (Math.pow(g, k) - 1) / (g - 1) + h * Math.pow(g, k) * f); }
export function milestoneReward(m, lv) {
  if (m.k === 'coins') return { coins: 200 + lv * 15 };
  if (m.k === 'keys') return { keys: 2 };
  if (m.k === 'chest') return { chest: 1 };
  return { coins: 600 + lv * 30, crown: 1 };
}
const NAMES = ['Jelly Jam', 'Gummy Gang', 'Sour Squad', 'Bouncy Bunch', 'Mint Mob', 'Lolly Legion', 'Sugar Rush', 'Choco Crew', 'Wobble Wolves', 'Fizzy Few', 'Candy Clan', 'Marsh Mallows', 'Toffee Titans', 'Berry Brigade', 'Pop Rocks', 'Drop Squad', 'Taffy Team', 'Bubble Band', 'Honey Horde', 'Lemon Lords', 'Cherry Bombs', 'Gumball Guild', 'Jelly Knights', 'Sprinkle Pack'];
// 19 rivals; their best grows during the week. h = first-castle HP at the player's level.
export function league(wk, now, h, playerBest) {
  const r = rng(wk * 977 + 3), pool = NAMES.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const w = weekOf(new Date(now)), prog = Math.max(0, Math.min(1, (now - w.start) / (w.end - w.start)));
  const rows = [];
  for (let i = 0; i < 19; i++) {
    const top = 0.7 + r() * 0.3, cmax = 0.6 + Math.pow(i / 18, 1.5) * 7.4 * top;   // spread 0.6 .. ~8 castles
    const start = 0.15 + r() * 0.35;
    const p = Math.min(1, Math.max(0, (prog - start * 0.25) / (1 - start * 0.25)));
    const c = cmax * (0.3 + 0.7 * Math.pow(p, 0.6));
    rows.push({ name: pool[i], score: castleScore(h, c), bot: true });
  }
  rows.push({ name: 'YOU', score: playerBest | 0, me: true });
  rows.sort((a, b) => b.score - a.score || (a.me ? -1 : 1));
  rows.forEach((x, i) => { x.rank = i + 1; });
  return rows;
}
export function rankReward(rank, lv) {
  if (rank === 1) return { coins: 1500 + lv * 40, keys: 6 };
  if (rank <= 3) return { coins: 800 + lv * 25, keys: 3 };
  if (rank <= 10) return { coins: 350 + lv * 12, keys: 1 };
  return { coins: 120 + lv * 5, keys: 0 };
}
