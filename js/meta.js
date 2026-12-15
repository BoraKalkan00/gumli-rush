// Long-term goals: champion collection, keys + chests, daily missions, regions to conquer.
export const CHAMPS = [
  { id: 'crown', name: 'King Gumli', color: 0x19d6ff, unlock: 0, desc: 'Tough royal Gumli. Smashes through crowds.' },
  { id: 'bomber', name: 'Boom Gumli', color: 0xff6a2b, unlock: 10, desc: 'Explodes on the first enemy it meets and blasts everything around.' },
  { id: 'tank', name: 'Tank Gumli', color: 0x7e8fb5, unlock: 20, desc: 'Huge and slow. Takes 3× the hits and hits the castle 2× harder.' },
  { id: 'frost', name: 'Frost Gumli', color: 0xbff4ff, unlock: 30, desc: 'Freezing aura slows every Grumpling near it.' },
];
export const champMaxLv = 10;
export const champUpShards = (lv) => 5 + lv * 5;          // shards to go from lv to lv+1
export const champUpCoins = (lv) => Math.round(150 * Math.pow(1.6, lv - 1));
export const champPower = (lv) => 1 + 0.15 * (lv - 1);

export const REGIONS = ['Sunny Meadow', 'Dusty Dunes', 'Frost Peaks', 'Shadow Woods'];
export function regionOf(level) { const r = Math.floor((level - 1) / 5); return { idx: r, base: REGIONS[r % 4], num: r >= 4 ? Math.floor(r / 4) + 1 : 0, name: REGIONS[r % 4] + (r >= 4 ? ' ' + (Math.floor(r / 4) + 1) : ''), first: r * 5 + 1 }; }

export const KEYS_PER_CHEST = 3;
export function chestRewards(level, rnd = Math.random) {
  const coins = Math.round((120 + level * 25) * (0.8 + rnd() * 0.5));
  const shards = 4 + Math.floor(rnd() * 5) + Math.floor(level / 10);
  return { coins, shards };
}

const MDEFS = [
  { id: 'win', text: 'Win {n} levels', tiers: [2, 4, 6], min: 1 },
  { id: 'army', text: 'Reach an army of {n}', tiers: [150, 350, 700], min: 1 },
  { id: 'stars', text: 'Earn {n} stars', tiers: [6, 9, 15], min: 1 },
  { id: 'champ', text: 'Launch {n} Champions', tiers: [5, 12, 20], min: 1 },
  { id: 'giant', text: 'Create {n} Giant Gumlis', tiers: [1, 3, 6], min: 7 },
  { id: 'x10', text: 'Hit ×10 on the roulette {n} times', tiers: [5, 20, 40], min: 8 },
  { id: 'chain', text: 'Make a chain of {n} explosions', tiers: [3, 4, 6], min: 11 },
];
export const MTEXT = Object.fromEntries(MDEFS.map(m => [m.id, m.text]));
function seeded(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
export function makeMissions(day, level) {
  const r = seeded(day), pool = MDEFS.filter(m => level >= m.min), out = [];
  const tier = level < 6 ? 0 : level < 20 ? 1 : 2;
  while (out.length < 3 && pool.length) {
    const m = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const n = m.tiers[tier];
    out.push({ id: m.id, text: m.text.replace('{n}', n), n, prog: 0, done: false, claimed: false, coins: 80 + level * 12 + tier * 60 });
  }
  return out;
}
// stats from one level -> mission progress ('army' and 'chain' are best-in-one-level goals)
export function applyMission(m, st) {
  if (m.claimed) return;
  const add = { win: st.win ? 1 : 0, stars: st.stars || 0, champ: st.champs || 0, giant: st.giants || 0, x10: st.x10 || 0 }[m.id];
  if (m.id === 'army') m.prog = Math.max(m.prog, st.army || 0);
  else if (m.id === 'chain') m.prog = Math.max(m.prog, st.chain || 0);
  else m.prog += add || 0;
  if (m.prog >= m.n) { m.prog = m.n; m.done = true; }
}
