# Gumli Rush

Mobile crowd-shooter: hold to launch Gumlis, drag to aim them through multiplier gates, smash the Grumpling castle or the rock boss.

- `index.html`, `js/main.js` — 3D rendering (Three.js), menus, village, shop
- `js/sim.js` — game simulation (no rendering), also runs in Node
- `js/tune.js` — per-level HP table made by bot playtests (`node tools/tune.mjs 100`)
- `tools/prog.mjs` — plays levels 1–N with a bot that buys upgrades, to check difficulty
