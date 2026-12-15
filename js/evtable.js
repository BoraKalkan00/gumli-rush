// First-castle HP for the Weekly Cup per player level. Smoothed from tools/evraw.mjs (the progression
// bot's median run destroys about 3.5 castles). Linear between the points.
export const EVH = [[6, 850], [10, 900], [14, 4800], [30, 5300], [50, 5800], [80, 6600]];
export function evHP(n) {
  if (n <= EVH[0][0]) return EVH[0][1];
  for (let i = 1; i < EVH.length; i++) if (n <= EVH[i][0]) { const [a, ha] = EVH[i - 1], [b, hb] = EVH[i]; return Math.round(ha + (hb - ha) * (n - a) / (b - a)); }
  return EVH[EVH.length - 1][1];
}
