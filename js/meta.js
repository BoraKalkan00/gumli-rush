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

// Cannons: collected and upgraded with shards from chests, like champions.
export const CANNONS = [
  { id: 'classic', name: 'Jelly Cannon', color: 0x2fe0aa, unlock: 0, desc: 'A steady stream of Gumlis. Good at everything.' },
  { id: 'twin', name: 'Twin Cannon', color: 0x4cc3ff, unlock: 15, desc: 'Two barrels: fires 2 Gumlis side by side.' },
  { id: 'rapid', name: 'Rapid Cannon', color: 0xff6bb0, unlock: 25, desc: 'Fires super fast. Champions come a bit slower.' },
  { id: 'fan', name: 'Fan Cannon', color: 0xffc21f, unlock: 35, desc: 'Fires 3 Gumlis at once in a fan.' },
];

// Gumli Pass: 28-day seasons, 30 tiers, a free track and a premium track (one purchase per season).
export const PASS_TIERS = 30, PASS_XP = 60, SEASON_DAYS = 28;
export function seasonOf(date = new Date()) {
  const d0 = Date.UTC(2026, 0, 5), day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - d0) / 86400000);
  const id = Math.floor(day / SEASON_DAYS), startDay = id * SEASON_DAYS;
  const end = new Date(2026, 0, 5); end.setDate(end.getDate() + startDay + SEASON_DAYS);
  return { id, end: end.getTime() };
}
export function passReward(tier, premium) {
  if (!premium) {
    if (tier === PASS_TIERS) return { chest: 1, coins: 1000 };
    if (tier % 5 === 0) return { chest: 1 };
    if (tier % 3 === 0) return { keys: 1 };
    return { coins: 80 + tier * 15 };
  }
  if (tier === 10) return { skin: 'neon' };
  if (tier === PASS_TIERS) return { skin: 'royal', chest: 2 };
  if (tier % 5 === 0) return { chest: 2 };
  if (tier % 3 === 0) return { keys: 2, coins: 150 + tier * 20 };
  return { coins: 200 + tier * 25 };
}

// Gumli types fired by the cannon (the whole army is one type; pick it in the Armory)
export const MOBS = [
  { id: 'jelly', name: 'Jelly Gumli', color: 0x34e3b0, unlock: 0, desc: 'Quick and bouncy. The classic.' },
  { id: 'knight', name: 'Shield Gumli', color: 0xc9d3e6, unlock: 20, desc: 'Takes 2 hits and hits the castle twice as hard. A bit slower.' },
  { id: 'archer', name: 'Archer Gumli', color: 0x4f9a35, unlock: 30, desc: 'Shoots arrows at Grumplings and the castle while running.' },
];
