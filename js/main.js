import * as THREE from '../lib/three.module.min.js';
import { FACES, genLevel, createSim, isBoss, HALF, CANNON_Z, LINE_Z, BASE_Z, MAXP, MAXE } from './sim.js';
import { createFX } from './fx.js';
import { t as T, getLang, setLang, applyDom } from './i18n.js';
import { createCastleFX } from './castle.js';
import { CHAMPS, CANNONS, MOBS, champMaxLv, champUpShards, champUpCoins, regionOf, KEYS_PER_CHEST, chestRewards, makeMissions, applyMission, MTEXT, PASS_TIERS, PASS_XP, seasonOf, passReward } from './meta.js';
import { initAds, showRewarded, maybeInterstitial, setNoAds } from './ads.js';
import { iapInit, buyNoAds, restoreNoAds, buyPass } from './iap.js';
import { CFG, fetchRemote } from './config.js';
import { EV_UNLOCK, TICKETS_PER_DAY, AD_TICKETS_PER_DAY, KINDS, MILESTONES, weekOf, dayKey, eventLevel, league, milestoneReward, rankReward } from './event.js';
import { initAnalytics, progression, design, adEvent, coins as trackCoins, fbEvent, errorEvent } from './analytics.js';
window.addEventListener('error', (e) => errorEvent((e.message || 'error') + ' @' + (e.filename || '').split('/').pop() + ':' + (e.lineno || 0)));
window.addEventListener('unhandledrejection', (e) => errorEvent('promise: ' + (e.reason && (e.reason.message || e.reason))));
const FXD = createFX();

const $ = (id) => document.getElementById(id);
const TEST = /[?&]test/.test(location.search);

// ---------- save ----------
const KEY = 'gumli_rush_v1';
const DEF = { lv: 1, stars: {}, coins: 0, up: { rate: 0, multi: 0, champ: 0, income: 0 }, b: { mine: 0, wall: 0, hall: 0, barracks: 0 }, mineT: 0, skin: 'mint', owned: ['mint'], daily: { n: 0, last: '' }, skinP: 0, freeT: 0, tier: '', att: {}, tutG: 0, noAds: 0, champSel: 'crown', champs: { crown: { lv: 1, sh: 0, own: 1 }, bomber: { lv: 1, sh: 0, own: 0 }, tank: { lv: 1, sh: 0, own: 0 }, frost: { lv: 1, sh: 0, own: 0 } }, keys: 0, mis: { day: '', list: [], bonus: 0 }, sound: 1, music: 1, tut: 0, tutU: 0, mobSel: 'jelly', mobs: { jelly: { lv: 1, sh: 0, own: 1 }, knight: { lv: 1, sh: 0, own: 0 }, archer: { lv: 1, sh: 0, own: 0 } }, canSel: 'classic', cans: { classic: { lv: 1, sh: 0, own: 1 }, twin: { lv: 1, sh: 0, own: 0 }, rapid: { lv: 1, sh: 0, own: 0 }, fan: { lv: 1, sh: 0, own: 0 } }, pass: { s: -1, xp: 0, cf: 0, cp: 0, prem: -1 }, ev: { wk: -1, lv: 0, h: 0, end: 0, best: 0, bc: 0, ms: 0, day: '', used: 0, ads: 0, runs: 0, prev: null } };
function load() {
  const d = JSON.parse(JSON.stringify(DEF));
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') {
      if (Number.isFinite(s.lv) && s.lv >= 1) d.lv = Math.floor(s.lv);
      if (Number.isFinite(s.coins) && s.coins >= 0) d.coins = Math.floor(s.coins);
      if (s.stars && typeof s.stars === 'object') d.stars = s.stars;
      if (s.up && typeof s.up === 'object') for (const k in d.up) d.up[k] = Math.max(0, Math.min(10, s.up[k] | 0));
      d.sound = s.sound === 0 ? 0 : 1; d.music = s.music === 0 ? 0 : 1; d.tut = s.tut ? 1 : 0;
      if (s.b && typeof s.b === 'object') for (const k in d.b) d.b[k] = Math.max(0, Math.min(5, s.b[k] | 0));
      if (Number.isFinite(s.mineT)) d.mineT = s.mineT;
      if (Number.isFinite(s.skinP)) d.skinP = Math.max(0, Math.min(100, s.skinP));
      if (Number.isFinite(s.freeT)) d.freeT = s.freeT;
      if (['low', 'mid', 'high'].includes(s.tier)) d.tier = s.tier;
      if (s.att && typeof s.att === 'object') d.att = s.att;
      d.tutG = s.tutG ? 1 : 0; d.noAds = s.noAds ? 1 : 0;
      if (s.champs && typeof s.champs === 'object') for (const k in d.champs) if (s.champs[k]) d.champs[k] = { lv: Math.max(1, Math.min(10, s.champs[k].lv | 0)), sh: Math.max(0, s.champs[k].sh | 0), own: k === 'crown' || s.champs[k].own ? 1 : 0 };
      if (typeof s.champSel === 'string' && d.champs[s.champSel] && d.champs[s.champSel].own) d.champSel = s.champSel;
      if (Number.isFinite(s.keys)) d.keys = Math.max(0, Math.min(30, s.keys | 0));
      if (s.mis && Array.isArray(s.mis.list)) d.mis = { day: String(s.mis.day || ''), list: s.mis.list, bonus: s.mis.bonus ? 1 : 0 };
      if (Array.isArray(s.owned)) d.owned = Array.from(new Set(['mint', ...s.owned.filter(x => typeof x === 'string')]));
      if (typeof s.skin === 'string' && d.owned.includes(s.skin)) d.skin = s.skin;
      if (s.cans && typeof s.cans === 'object') for (const k in d.cans) if (s.cans[k]) d.cans[k] = { lv: Math.max(1, Math.min(10, s.cans[k].lv | 0)), sh: Math.max(0, s.cans[k].sh | 0), own: k === 'classic' || s.cans[k].own ? 1 : 0 };
      if (typeof s.canSel === 'string' && d.cans[s.canSel] && d.cans[s.canSel].own) d.canSel = s.canSel;
      if (s.mobs && typeof s.mobs === 'object') for (const k in d.mobs) if (s.mobs[k]) d.mobs[k] = { lv: Math.max(1, Math.min(10, s.mobs[k].lv | 0)), sh: Math.max(0, s.mobs[k].sh | 0), own: k === 'jelly' || s.mobs[k].own ? 1 : 0 };
      if (typeof s.mobSel === 'string' && d.mobs[s.mobSel] && d.mobs[s.mobSel].own) d.mobSel = s.mobSel;
      d.tutU = s.tutU ? 1 : 0;
      if (s.pass && typeof s.pass === 'object') { const q = s.pass, n = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0); d.pass = { s: Number.isFinite(q.s) ? Math.floor(q.s) : -1, xp: n(q.xp), cf: Math.min(PASS_TIERS, n(q.cf)), cp: Math.min(PASS_TIERS, n(q.cp)), prem: Number.isFinite(q.prem) ? Math.floor(q.prem) : -1 }; }
      if (s.ev && typeof s.ev === 'object') { const e = s.ev, n = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0); d.ev = { wk: Number.isFinite(e.wk) ? Math.floor(e.wk) : -1, lv: n(e.lv), h: n(e.h), end: n(e.end), best: n(e.best), bc: n(e.bc), ms: Math.min(MILESTONES.length, n(e.ms)), day: String(e.day || ''), used: n(e.used), ads: Math.min(AD_TICKETS_PER_DAY, n(e.ads)), runs: n(e.runs), prev: e.prev && Number.isFinite(e.prev.rank) ? { wk: e.prev.wk | 0, rank: Math.max(1, e.prev.rank | 0), claimed: e.prev.claimed ? 1 : 0 } : null }; }
      if (s.daily && typeof s.daily === 'object') d.daily = { n: Math.max(0, s.daily.n | 0), last: String(s.daily.last || '') };
    }
  } catch (e) { /* corrupted save: start fresh */ }
  return d;
}
const S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } }

// ---------- renderer ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: S.tier !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
} catch (e) {
  $('err').style.display = 'flex';
  throw e;
}
// performance tiers: measured on the first levels, then kept (can drop during play)
const TIERS = { high: { cap: 1500, pr: 2, sh: true, hp: 1, feet: true, fx: 1 }, mid: { cap: 1000, pr: 1.5, sh: true, hp: 0.85, feet: true, fx: 0.75 }, low: { cap: 650, pr: 1, sh: false, hp: 0.7, feet: false, fx: 0.5 } };
let tier = S.tier || 'high', resScale = 1;
function setPR() { renderer.setPixelRatio(Math.max(0.6, Math.min(window.devicePixelRatio || 1, TIERS[tier].pr) * resScale)); }
function applyTier() { setPR(); try { shadows.visible = TIERS[tier].sh; applyLOD(); } catch (e) { /* not built yet */ } }
setPR();
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 400);
scene.add(new THREE.HemisphereLight(0xffffff, 0xb6a8d0, 1.6));
const sun = new THREE.DirectionalLight(0xfff2dd, 2.4); sun.position.set(-12, 30, 18); scene.add(sun);

const THEMES = [
  { sky: 0x4fb4ff, hor: 0xd8f1ff, fog: 0xcdeaff, ground: 0x6fd05a, lane: 0xf6e7c8, rail: 0xffffff, deco: 0x37a84a, cloud: 0xffffff },   // meadow
  { sky: 0xff8f5a, hor: 0xffe3a8, fog: 0xffdca8, ground: 0xe9b768, lane: 0xf8ead0, rail: 0xfff3dd, deco: 0x5fae3f, cloud: 0xfff1e0 },   // desert
  { sky: 0x6fb2ff, hor: 0xeaf6ff, fog: 0xdcefff, ground: 0xf4f9ff, lane: 0xc3d3ea, rail: 0x7fa8d9, deco: 0x2e7d5b, cloud: 0xffffff },   // snow
  { sky: 0x120a3a, hor: 0x6a3fb0, fog: 0x3a2a70, ground: 0x3c2f66, lane: 0x9a91c4, rail: 0xd7cfff, deco: 0x7a4bd6, cloud: 0x8f7fd0 },   // night
];

// ---------- helpers ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const lam = (c, o = {}) => new THREE.MeshToonMaterial(Object.assign({ color: c, gradientMap: grad }, o));
function inst(geo, mat, max) {
  const m = new THREE.InstancedMesh(geo, mat, max);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.count = 0; m.frustumCulled = false; scene.add(m); return m;
}
function setM(a, i, x, y, z, sx, sy, sz) {
  const o = i * 16;
  a[o] = sx; a[o + 1] = 0; a[o + 2] = 0; a[o + 3] = 0;
  a[o + 4] = 0; a[o + 5] = sy; a[o + 6] = 0; a[o + 7] = 0;
  a[o + 8] = 0; a[o + 9] = 0; a[o + 10] = sz; a[o + 11] = 0;
  a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
}
function label(w, h, scale) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  sp.scale.set(scale * w / h, scale, 1); sp.renderOrder = 5;
  return { cv, ctx, tex, sp, last: null };
}
function drawText(L, text, fill, stroke) {
  if (L.last === text) return; L.last = text;
  const { ctx, cv } = L; ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.font = `900 ${Math.floor(cv.height * 0.72)}px "Arial Rounded MT Bold","Trebuchet MS",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = cv.height * 0.14; ctx.strokeStyle = stroke; ctx.strokeText(text, cv.width / 2, cv.height / 2 + 2);
  ctx.fillStyle = fill; ctx.fillText(text, cv.width / 2, cv.height / 2 + 2);
  L.tex.needsUpdate = true;
}
function drawHP(L, v, max) {
  const key = v + '/' + max; if (L.last === key) return; L.last = key;
  const { ctx, cv } = L; const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  ctx.font = `900 ${Math.floor(H * 0.5)}px "Arial Rounded MT Bold","Trebuchet MS",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 9; ctx.strokeStyle = '#2a0f3a'; ctx.strokeText(String(Math.max(0, v)), W / 2, H * 0.32);
  ctx.fillStyle = '#fff'; ctx.fillText(String(Math.max(0, v)), W / 2, H * 0.32);
  const bw = W * 0.8, bx = (W - bw) / 2, by = H * 0.68, bh = H * 0.2;
  ctx.fillStyle = '#2a0f3a'; roundRect(ctx, bx - 4, by - 4, bw + 8, bh + 8, 10); ctx.fill();
  ctx.fillStyle = '#ff4d6d'; roundRect(ctx, bx, by, Math.max(0, bw * v / max), bh, 7); ctx.fill();
  L.tex.needsUpdate = true;
}
function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---------- static world ----------
const world = new THREE.Group(); scene.add(world);
function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
// paving stones for the lane
const laneTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#cfc6bd'; g.fillRect(0, 0, w, h);
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const y = r * h / rows, off = r % 2 ? w / 6 : 0;
    for (let k = -1; k < 3; k++) {
      const x = off + k * w / 3, sh = 232 + Math.floor(Math.random() * 20);
      g.fillStyle = `rgb(${sh},${sh - 6},${sh - 14})`;
      g.beginPath(); g.roundRect ? g.roundRect(x + 4, y + 4, w / 3 - 8, h / rows - 8, 10) : g.rect(x + 4, y + 4, w / 3 - 8, h / rows - 8); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 10, y + 8, w / 3 - 24, 4);
    }
  }
}, 2, 8);
// grass with blades and patches
const grassTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.3})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 26, 0, 6.3); g.fill(); }
  for (let i = 0; i < 900; i++) { const x = Math.random() * w, y = Math.random() * h, c = 150 + Math.random() * 70; g.strokeStyle = `rgba(${c - 40},${c},${c - 60},.55)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 4, y - 5 - Math.random() * 5); g.stroke(); }
}, 40, 40);
const groundMat = lam(0x78c95f, { map: grassTex }), laneMat = lam(0xf1e2c4, { map: laneTex }), railMat = lam(0xffffff), decoMat = lam(0x3f9e4a);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -1.2, -20); world.add(ground);
const LANE_LEN = 52, LANE_C = (CANNON_Z + 6 + BASE_Z - 6) / 2;
const lane = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 + 0.6, 1.4, LANE_LEN), laneMat); lane.position.set(0, -0.7, LANE_C); world.add(lane);
// lane borders: stone curbs + wooden fence
for (const sx of [-1, 1]) {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, LANE_LEN), railMat); rail.position.set(sx * (HALF + 0.3), 0.1, LANE_C); world.add(rail);
}
{
  const n = Math.floor(LANE_LEN / 2.2) * 2, wood = lam(0xb07a4a);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 1.1, 0.22), wood, n), d = new THREE.Object3D(); let k = 0;
  for (let z = CANNON_Z + 5; z > BASE_Z - 4 && k < n; z -= 2.2) for (const sx of [-1, 1]) { d.position.set(sx * (HALF + 0.85), 0.55, z); d.updateMatrix(); posts.setMatrixAt(k++, d.matrix); }
  posts.count = k; world.add(posts);
  for (const sx of [-1, 1]) for (const y of [0.45, 0.85]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, LANE_LEN), wood); b.position.set(sx * (HALF + 0.85), y, LANE_C); world.add(b); }
  // flowers and pebbles on the grass
  const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), lam(0xffffff), 260);
  const cols = [0xff6bb0, 0xffd23d, 0xffffff, 0x9b7bff, 0xff8a5a].map(c => new THREE.Color(c)); k = 0;
  for (let i = 0; i < 260; i++) { const sx = i % 2 ? 1 : -1; d.position.set(sx * (HALF + 1.3 + Math.random() * 9), -0.05, CANNON_Z + 8 - Math.random() * 62); d.scale.setScalar(0.7 + Math.random() * 0.8); d.updateMatrix(); fl.setMatrixAt(k, d.matrix); fl.setColorAt(k, cols[i % cols.length]); k++; }
  world.add(fl);
  const rk = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), lam(0xa79fb5, { flatShading: true }), 40); k = 0;
  for (let i = 0; i < 40; i++) { const sx = i % 2 ? 1 : -1; d.position.set(sx * (HALF + 2 + Math.random() * 12), -0.25, CANNON_Z + 6 - Math.random() * 60); d.scale.set(0.6 + Math.random(), 0.4 + Math.random() * 0.6, 0.6 + Math.random()); d.rotation.set(0, Math.random() * 6, 0); d.updateMatrix(); rk.setMatrixAt(k++, d.matrix); }
  d.rotation.set(0, 0, 0); world.add(rk);
  // distant hills for depth
  const hillMat = lam(0x5dbb52, { flatShading: true }); world.userData.hillMat = hillMat;
  for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(10 + Math.random() * 8, 10, 6, 0, 6.3, 0, 1.6), hillMat); h.position.set(-60 + i * 15 + Math.random() * 6, -4, BASE_Z - 32 - Math.random() * 20); h.scale.y = 0.55 + Math.random() * 0.3; world.add(h); }
}
// hazard line
{
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const c = cv.getContext('2d');
  for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#1c1030' : '#ffd23d'; c.beginPath(); c.moveTo(i * 16, 32); c.lineTo(i * 16 + 16, 32); c.lineTo(i * 16 + 32, 0); c.lineTo(i * 16 + 16, 0); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 0.9), new THREE.MeshBasicMaterial({ map: t }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02, LINE_Z); world.add(m);
}
// decorations: round trees / crystals on both sides
const decoTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 6), lam(0x8a5a3c), 80);
const decoTop = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.4, 0), decoMat, 80);
decoTop.material.flatShading = true;
{
  const dummy = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < 80; i++) {
    const side = i % 2 ? 1 : -1, x = side * (HALF + 3 + ((i * 37) % 11) * 1.4), z = CANNON_Z + 8 - (i >> 1) * 2.4 - (i % 3);
    const s = 0.8 + ((i * 13) % 7) * 0.12;
    dummy.position.set(x, -0.4, z); dummy.scale.set(s, s, s); dummy.rotation.set(0, i, 0); dummy.updateMatrix(); decoTrunk.setMatrixAt(k, dummy.matrix);
    dummy.position.y = 1.2 * s; dummy.updateMatrix(); decoTop.setMatrixAt(k, dummy.matrix); k++;
  }
  world.add(decoTrunk, decoTop);
}
// sky dome with gradient + drifting clouds
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x4fb4ff) }, hor: { value: new THREE.Color(0xd8f1ff) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.6 + 0.08, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.7)), 1.0); }',
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), skyMat); sky.renderOrder = -1; scene.add(sky);
const cloudMat = lam(0xffffff);
const clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), cloudMat, 60); clouds.frustumCulled = false; scene.add(clouds);
const CL = Array.from({ length: 15 }, (_, i) => ({ x: -60 + i * 9 + Math.random() * 6, y: 14 + Math.random() * 10, z: -55 - Math.random() * 40, s: 2 + Math.random() * 2.5, v: 0.6 + Math.random() * 0.8 }));
function updClouds(dt) {
  const d = new THREE.Object3D(); let k = 0;
  for (const c of CL) {
    c.x += c.v * dt; if (c.x > 80) c.x = -80;
    for (let j = 0; j < 4; j++) {
      d.position.set(c.x + (j - 1.5) * c.s * 0.9, c.y + (j % 2) * c.s * 0.35, c.z + (j % 3) * 0.6);
      const sc = c.s * (j === 1 || j === 2 ? 1.25 : 0.85); d.scale.set(sc, sc * 0.8, sc); d.updateMatrix(); clouds.setMatrixAt(k++, d.matrix);
    }
  }
  clouds.count = k; clouds.instanceMatrix.needsUpdate = true;
}
function applyTheme(th) {
  const T = THEMES[th] || THEMES[0];
  skyMat.uniforms.top.value.setHex(T.sky); skyMat.uniforms.hor.value.setHex(T.hor); cloudMat.color.setHex(T.cloud);
  scene.background = new THREE.Color(T.hor); scene.fog = new THREE.Fog(T.fog, 80, 170);
  groundMat.color.setHex(T.ground); if (world.userData.hillMat) world.userData.hillMat.color.setHex(T.deco); laneMat.color.setHex(T.lane); railMat.color.setHex(T.rail); decoMat.color.setHex(T.deco);
}

// ---------- cannon ----------
const cannon = new THREE.Group();
{
  const mint = lam(0x2fe0aa), white = lam(0xffffff), dark = lam(0x2b1747), gold = lam(0xffd23d);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 14), mint); body.scale.set(1, 0.8, 1); body.position.y = 1.0; cannon.add(body);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 2.2, 16), white); barrel.rotation.x = Math.PI / 2 - 0.18; barrel.position.set(0, 1.35, -1.0); cannon.add(barrel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.12, 8, 18), gold); ring.position.set(0, 1.55, -2.05); ring.rotation.x = -0.18; cannon.add(ring);
  for (const x of [-1, 1]) for (const z of [-0.5, 0.7]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14), dark); w.rotation.z = Math.PI / 2; w.position.set(x * 1.05, 0.42, z); cannon.add(w);
  }
  for (const x of [-0.38, 0.38]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), dark); e.position.set(x, 1.35, 0.95); cannon.add(e); }
  const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 8), lam(0x2fae4f)); sprout.position.set(0, 2.05, 0.2); sprout.rotation.z = 0.3; cannon.add(sprout);
  cannon.userData.barrel = barrel; cannon.userData.mint = mint;
}
cannon.position.set(0, 0, CANNON_Z); scene.add(cannon);

// ---------- crowds (instanced) ----------
// ---------- character geometry ----------
// gumdrop body: wide soft bottom, round top (centered like the old sphere, radius ~0.42)
function gumdropGeo(seg = 14) {
  const pts = [[0, -0.40], [0.26, -0.39], [0.40, -0.32], [0.46, -0.16], [0.45, 0.02], [0.40, 0.17], [0.30, 0.31], [0.16, 0.40], [0, 0.43]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, seg); g.computeVertexNormals(); return g;
}
function mergeGeos(parts) {
  let n = 0; const ps = parts.map(([g, m]) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); n += q.attributes.position.count; return q; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const q of ps) { pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; q.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
}
const M4 = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// two-leaf sprout on a little stem
function sproutGeo() {
  const leaf = new THREE.SphereGeometry(0.5, 6, 3), stem = new THREE.CylinderGeometry(0.025, 0.035, 0.16, 4, 1, true);
  return mergeGeos([[stem, M4(0, 0.04, 0, 0, 0, 0, 1, 1, 1)], [leaf, M4(-0.1, 0.13, 0, 0, 0, 0.55, 0.32, 0.07, 0.16)], [leaf, M4(0.1, 0.13, 0, 0, 0, -0.55, 0.32, 0.07, 0.16)]]);
}
function helmGeo() {
  const dome = new THREE.SphereGeometry(0.34, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), plume = new THREE.BoxGeometry(0.07, 0.2, 0.3), rim = new THREE.CylinderGeometry(0.36, 0.36, 0.05, 10, 1, true);
  return mergeGeos([[dome, M4(0, -0.13, 0, 0, 0, 0, 1, 0.85, 1)], [rim, M4(0, -0.12, 0, 0, 0, 0, 1, 1, 1)], [plume, M4(0, 0.2, 0.02, 0, 0, 0, 1, 1, 1)]]);
}
function hoodGeo() {
  const cone = new THREE.ConeGeometry(0.3, 0.5, 8), quiver = new THREE.CylinderGeometry(0.06, 0.06, 0.4, 5);
  return mergeGeos([[cone, M4(0, 0.06, 0.04, -0.35, 0, 0, 1, 1, 1)], [quiver, M4(0.18, -0.2, 0.3, 0.5, 0, -0.3, 1, 1, 1)]]);
}
const BODY = gumdropGeo(12), BODY_MID = gumdropGeo(10), BODY_LO = gumdropGeo(7), BODY_HI = gumdropGeo(22), SPROUT = sproutGeo(), FOOT = new THREE.IcosahedronGeometry(0.5, 0);
// level of detail per quality tier (many hundreds of copies are drawn, so every triangle counts)
function applyLOD() {
  const g = tier === 'low' ? BODY_LO : tier === 'mid' ? BODY_MID : BODY;
  pBody.geometry = g; eBody.geometry = g; ghosts.geometry = g;
}
function setMRx(a, i, x, y, z, sx, sy, sz, rx) {
  const o = i * 16, c = Math.cos(rx), sn = Math.sin(rx);
  a[o] = sx; a[o + 1] = 0; a[o + 2] = 0; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = c * sy; a[o + 6] = sn * sy; a[o + 7] = 0;
  a[o + 8] = 0; a[o + 9] = -sn * sz; a[o + 10] = c * sz; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
}

// jelly wobble: every Gumli/Grumpling squashes and stretches on its own rhythm (vertex shader)
const jellyT = { value: 0 };
function jelly(mat, speed = 14, amt = 0.1) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uJT = jellyT;
    sh.vertexShader = 'uniform float uJT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  float jph = uJT * ${speed.toFixed(1)} + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 1.3;
  float jsq = sin(jph) * ${amt.toFixed(3)};
  transformed.y *= 1.0 + jsq;
  transformed.xz *= 1.0 - jsq * 0.6;
  transformed.x += sin(jph * 0.5 + position.y * 3.0) * ${(amt * 0.3).toFixed(3)};
#endif`);
    // glossy jelly: soft rim light + a sharp specular highlight
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{
  vec3 vdir = normalize(vViewPosition);
  float rim = pow(1.0 - clamp(dot(normal, vdir), 0.0, 1.0), 2.6);
  vec3 ldir = normalize(vec3(-0.35, 0.85, 0.45));
  float spec = pow(max(dot(reflect(-ldir, normal), vdir), 0.0), 28.0);
  outgoingLight += diffuseColor.rgb * rim * 0.55 + vec3(spec * 0.55);
}
#include <opaque_fragment>`);
  };
  return mat;
}
const pBody = inst(BODY, jelly(lam(0x34e3b0)), MAXP);
const giantMat = jelly(lam(0x34e3b0), 6, 0.07);
const pSprout = inst(SPROUT, lam(0x2fae4f), MAXP);
const HATS = { jelly: [SPROUT, 0x2fae4f], knight: [helmGeo(), 0xd7deec], archer: [hoodGeo(), 0x3f7a2a] };
function styleMob(id) { const h = HATS[id] || HATS.jelly; pSprout.geometry = h[0]; pSprout.material.color.setHex(h[1]); }
// arrows of Archer Gumlis
const ARROWS = [], arrowMesh = inst(new THREE.BoxGeometry(0.14, 0.14, 1.2), lam(0xffe14d, { emissive: 0x8a5a00, emissiveIntensity: 0.6 }), 90), arrowDummy = new THREE.Object3D();
function arrowsClear() { ARROWS.length = 0; arrowMesh.count = 0; }
function arrowShot(e) { if (ARROWS.length < 90) ARROWS.push({ x0: e.x, z0: e.z, x1: e.ex, z1: e.ez, t: 0 }); }
function arrowsUpdate(dt) {
  let n = 0;
  for (let i = ARROWS.length - 1; i >= 0; i--) {
    const a = ARROWS[i]; a.t += dt / 0.3; if (a.t >= 1) { ARROWS.splice(i, 1); burst(a.x1, 0.9, a.z1, 3, 3, 4); continue; }
    const k = a.t, x = a.x0 + (a.x1 - a.x0) * k, z = a.z0 + (a.z1 - a.z0) * k, y = 1.1 + Math.sin(k * Math.PI) * 1.2;
    arrowDummy.position.set(x, y, z); arrowDummy.rotation.set(-Math.cos(k * Math.PI) * 0.5, Math.atan2(a.x1 - a.x0, a.z1 - a.z0), 0); arrowDummy.updateMatrix();
    arrowMesh.setMatrixAt(n++, arrowDummy.matrix);
  }
  arrowMesh.count = n; arrowMesh.instanceMatrix.needsUpdate = true;
}
const footMat = lam(0x1fa982), pFeet = inst(FOOT, footMat, MAXP * 2 + 120);
const gLabels = [];
const gBody = inst(BODY_HI, giantMat, 12);
for (let i = 0; i < 12; i++) { const L = label(256, 128, 1.6); L.sp.visible = false; scene.add(L.sp); gLabels.push(L); }
const gSprout = inst(SPROUT, lam(0x2fae4f), 12);
const cBody = inst(BODY_HI, jelly(lam(0x19d6ff), 9, 0.08), 60);
const cCrown = inst(new THREE.CylinderGeometry(0.3, 0.24, 0.26, 6, 1, true), lam(0xffd23d, { side: THREE.DoubleSide }), 60);
const eBody = inst(BODY, jelly(lam(0xffffff), 12, 0.08), MAXE);
const eFeet = inst(FOOT, lam(0x3a1a6e), MAXE * 2);
const eArm = inst(FOOT, lam(0x6b3ad0), MAXE * 2);
// death animation: body squashes flat, then leaves a jelly splat that shrinks away
const ghostMat = jelly(lam(0xffffff), 20, 0.05);
const ghosts = inst(BODY, ghostMat, 260);
ghosts.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(260 * 3), 3); ghosts.instanceColor.setUsage(THREE.DynamicDrawUsage);
const splatGeo = new THREE.CircleGeometry(0.5, 12); splatGeo.rotateX(-Math.PI / 2);
const splats = inst(splatGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }), 260);
splats.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(260 * 3), 3); splats.instanceColor.setUsage(THREE.DynamicDrawUsage); splats.renderOrder = 1;
const DG = [], DS = [];
const skinRGB = [0.2, 0.89, 0.69];
function deathFx(x, z, kind) {
  if (DG.length >= 250) return;
  const s = kind === 2 ? 2.8 : kind === 1 ? 1.3 : 1.3;
  const c = kind === 0 ? skinRGB : kind === 2 ? ECOL[1] : ECOL[0];
  DG.push({ x, z, t: 0, s, c, flip: kind === 0 ? -1 : 1 });
}
function updDeaths(dt) {
  const ga = ghosts.instanceMatrix.array, gc = ghosts.instanceColor.array, sa = splats.instanceMatrix.array, sc = splats.instanceColor.array;
  let n = 0;
  for (let i = 0; i < DG.length; i++) {
    const d = DG[i]; d.t += dt;
    if (d.t >= 0.16) { if (DS.length < 250) DS.push({ x: d.x, z: d.z, t: 0, r: d.s * 0.75, c: d.c }); DG[i] = DG[DG.length - 1]; DG.pop(); i--; continue; }
    const k = d.t / 0.16, sy = 1 - 0.85 * k, sxz = 1 + 0.75 * k;
    setM(ga, n, d.x, 0.42 * d.s * 1.1 * sy, d.z, d.s * sxz, d.s * 1.1 * sy, d.s * sxz);
    gc[n * 3] = d.c[0]; gc[n * 3 + 1] = d.c[1]; gc[n * 3 + 2] = d.c[2]; n++;
  }
  ghosts.count = n; ghosts.instanceMatrix.needsUpdate = true; ghosts.instanceColor.needsUpdate = true;
  let m = 0;
  for (let i = 0; i < DS.length; i++) {
    const d = DS[i]; d.t += dt;
    if (d.t >= 1.3) { DS[i] = DS[DS.length - 1]; DS.pop(); i--; continue; }
    const k = d.t / 1.3, r = d.r * (1 - k * k * k) * (d.t < 0.08 ? d.t / 0.08 : 1);
    setM(sa, m, d.x, 0.04, d.z, r * 2, 1, r * 1.7);
    sc[m * 3] = d.c[0] * 0.85; sc[m * 3 + 1] = d.c[1] * 0.85; sc[m * 3 + 2] = d.c[2] * 0.85; m++;
  }
  splats.count = m; splats.instanceMatrix.needsUpdate = true; splats.instanceColor.needsUpdate = true;
}
eBody.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXE * 3), 3); eBody.instanceColor.setUsage(THREE.DynamicDrawUsage);
const ECOL = [[0.55, 0.3, 1], [0.42, 0.18, 0.82], [1, 0.32, 0.6], [0.55, 0.3, 1], [1, 0.55, 0.1]];
// soft round shadows under every unit
const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(20,8,40,.55)'); r.addColorStop(1, 'rgba(20,8,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const shGeo = new THREE.PlaneGeometry(1, 1); shGeo.rotateX(-Math.PI / 2);
const shadows = inst(shGeo, new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }), MAXP + MAXE + 60);
shadows.renderOrder = 1;
const aura = inst(new THREE.TorusGeometry(0.9, 0.12, 6, 20).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23d, transparent: true, opacity: 0.85 }), 60);
const eEye = inst(new THREE.SphereGeometry(0.1, 7, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXE * 2);
const ePupil = inst(new THREE.SphereGeometry(0.055, 5, 4), new THREE.MeshBasicMaterial({ color: 0x1c1030 }), MAXE * 2);
const eHorn = inst(new THREE.ConeGeometry(0.08, 0.24, 5), lam(0x4a1f8f), MAXE * 2);
const eBrow = inst(new THREE.BoxGeometry(0.2, 0.055, 0.05), new THREE.MeshBasicMaterial({ color: 0x1c1030 }), MAXE * 2);
const eMouth = inst(new THREE.BoxGeometry(0.16, 0.045, 0.05), new THREE.MeshBasicMaterial({ color: 0x1c1030 }), MAXE);
function setMRz(a, i, x, y, z, sx, sy, sz, rz) {
  const o = i * 16, c = Math.cos(rz), sn = Math.sin(rz);
  a[o] = c * sx; a[o + 1] = sn * sx; a[o + 2] = 0; a[o + 3] = 0; a[o + 4] = -sn * sy; a[o + 5] = c * sy; a[o + 6] = 0; a[o + 7] = 0;
  a[o + 8] = 0; a[o + 9] = 0; a[o + 10] = sz; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
}
const MAXFX = 800;
const fx = inst(new THREE.IcosahedronGeometry(0.14, 0), lam(0xffffff), MAXFX);
fx.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXFX * 3), 3);
fx.instanceColor.setUsage(THREE.DynamicDrawUsage);
const FX = { n: 0, x: new Float32Array(MAXFX), y: new Float32Array(MAXFX), z: new Float32Array(MAXFX), vx: new Float32Array(MAXFX), vy: new Float32Array(MAXFX), vz: new Float32Array(MAXFX), l: new Float32Array(MAXFX), c: new Float32Array(MAXFX * 3) };
const FXC = [[0.2, 0.9, 0.7], [0.55, 0.3, 1], [1, 0.82, 0.24], [1, 1, 1], [0.6, 0.55, 0.5], [1, 0.3, 0.4], [0.75, 0.8, 0.9]];
function burst(x, y, z, n, ci, spd = 4) {
  n = Math.max(1, Math.round(n * TIERS[tier].fx));
  const col = FXC[ci] || FXC[3];
  for (let k = 0; k < n; k++) {
    if (FX.n >= MAXFX) return;
    const i = FX.n++;
    FX.x[i] = x; FX.y[i] = y; FX.z[i] = z;
    const a = Math.random() * 6.283, s = spd * (0.4 + Math.random());
    FX.vx[i] = Math.cos(a) * s; FX.vz[i] = Math.sin(a) * s; FX.vy[i] = 2 + Math.random() * spd;
    FX.l[i] = 0.45 + Math.random() * 0.35;
    FX.c[i * 3] = col[0]; FX.c[i * 3 + 1] = col[1]; FX.c[i * 3 + 2] = col[2];
  }
}
function updFX(dt) {
  const a = fx.instanceMatrix.array, ca = fx.instanceColor.array;
  let j = 0;
  for (let i = 0; i < FX.n; i++) {
    FX.l[i] -= dt; if (FX.l[i] <= 0) continue;
    FX.vy[i] -= 14 * dt; FX.x[i] += FX.vx[i] * dt; FX.y[i] += FX.vy[i] * dt; FX.z[i] += FX.vz[i] * dt;
    if (FX.y[i] < 0.1) { FX.y[i] = 0.1; FX.vy[i] *= -0.4; FX.vx[i] *= 0.7; FX.vz[i] *= 0.7; }
    if (i !== j) { FX.x[j] = FX.x[i]; FX.y[j] = FX.y[i]; FX.z[j] = FX.z[i]; FX.vx[j] = FX.vx[i]; FX.vy[j] = FX.vy[i]; FX.vz[j] = FX.vz[i]; FX.l[j] = FX.l[i]; FX.c[j * 3] = FX.c[i * 3]; FX.c[j * 3 + 1] = FX.c[i * 3 + 1]; FX.c[j * 3 + 2] = FX.c[i * 3 + 2]; }
    const s = Math.min(1, FX.l[j] * 2.5);
    setM(a, j, FX.x[j], FX.y[j], FX.z[j], s, s, s);
    ca[j * 3] = FX.c[j * 3]; ca[j * 3 + 1] = FX.c[j * 3 + 1]; ca[j * 3 + 2] = FX.c[j * 3 + 2];
    j++;
  }
  FX.n = j; fx.count = j; fx.instanceMatrix.needsUpdate = true; fx.instanceColor.needsUpdate = true;
}

const CF = createCastleFX(scene, lam);

// expanding impact rings on the ground
const RINGS = [];
{
  const g = new THREE.RingGeometry(0.7, 1, 32); g.rotateX(-Math.PI / 2);
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 2; scene.add(m); RINGS.push({ m, t: 1, s: 1 }); }
}
function ring(x, z, size = 3, col = 0xffffff) {
  const r = RINGS.find(q => q.t >= 1) || RINGS[0];
  r.t = 0; r.s = size; r.m.position.set(x, 0.06, z); r.m.material.color.setHex(col); r.m.visible = true;
}
function updRings(dt) {
  for (const r of RINGS) { if (r.t >= 1) continue; r.t = Math.min(1, r.t + dt * 2.6); const k = 1 - Math.pow(1 - r.t, 3); r.m.scale.setScalar(0.3 + k * r.s); r.m.material.opacity = (1 - r.t) * 0.85; if (r.t >= 1) r.m.visible = false; }
}

const CH_STYLE = { crown: [0x19d6ff, 0xffd23d, 1.4], bomber: [0xff6a2b, 0x2a1838, 1.4], tank: [0x7e8fb5, 0xdfe6f2, 1.7], frost: [0xbff4ff, 0x7fe0ff, 4.2] };
function styleChampion(id) {
  const st = CH_STYLE[id] || CH_STYLE.crown;
  cBody.material.color.setHex(st[0]); cCrown.material.color.setHex(st[1]); aura.material.color.setHex(st[1] === 0x2a1838 ? 0xff8a1a : st[1]);
  aura.material.opacity = id === 'frost' ? 0.45 : 0.85; aura.userData.scale = st[2]; cBody.userData.big = id === 'tank' ? 1.45 : 1;
}
// cannon looks: barrel colour, twin barrel, fan barrel
const ULT_LV = 4;
{ const b2 = new THREE.Mesh(cannon.userData.barrel.geometry, cannon.userData.barrel.material); b2.visible = false; cannon.add(b2); cannon.userData.barrel2 = b2; }
function styleCannon(id) {
  const u = cannon.userData, c = (CANNONS.find(k => k.id === id) || CANNONS[0]).color, b = u.barrel, b2 = u.barrel2;
  if (!u.bmat) { u.bmat = b.material.clone(); b.material = u.bmat; b2.material = u.bmat; }
  u.bmat.color.setHex(id === 'classic' ? 0xffffff : c);
  b.scale.set(id === 'fan' ? 1.5 : id === 'rapid' ? 0.75 : 1, id === 'rapid' ? 1.25 : 1, id === 'fan' ? 0.75 : 1);
  b.position.x = id === 'twin' ? -0.42 : 0; b2.visible = id === 'twin';
  b2.rotation.copy(b.rotation); b2.position.set(0.42, b.position.y, b.position.z); b2.scale.copy(b.scale);
}
// Candy Meteor
const METEORS = [];
{ const g = new THREE.IcosahedronGeometry(1.4, 1), cols = [0xff6bb0, 0xffd23d, 0x4cc3ff, 0x3ff0b8];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(g, lam(cols[i % 4], { emissive: cols[i % 4], emissiveIntensity: 0.55 })); m.visible = false; scene.add(m); METEORS.push({ m, t: 0, T: 1, x: 0, z: 0 }); } }
function meteorsClear() { for (const q of METEORS) { q.m.visible = false; q.t = 0; } }
function meteorFall(x, z, t) { const q = METEORS.find(k => !k.m.visible); if (!q) return; q.x = x; q.z = z; q.t = t; q.T = t; q.m.visible = true; }
function meteorsUpdate(dt) {
  for (const q of METEORS) {
    if (!q.m.visible) continue;
    q.t -= dt; if (q.t <= 0) { q.m.visible = false; continue; }
    const k = q.t / q.T; q.m.position.set(q.x + k * 9, 0.9 + k * 34, q.z + k * 6); q.m.rotation.x += dt * 8; q.m.rotation.y += dt * 5;
    if (Math.random() < 0.7) burst(q.m.position.x, q.m.position.y, q.m.position.z, 1, 3, 2);
  }
}
// ---------- level objects ----------
let levelGroup = null, gateObjs = [], bladeObjs = [], baseObj = null, bossObj = null, hpLabel = null, debris = [];
const disposables = [];
function track(o) { disposables.push(o); return o; }
function clearLevel() {
  if (levelGroup) scene.remove(levelGroup);
  for (const d of disposables) { try { d.dispose(); } catch (e) { /* ignore */ } }
  CF.dispose(); CF.clearFX(); DG.length = 0; DS.length = 0;
  disposables.length = 0; gateObjs = []; bladeObjs = []; baseObj = null; bossObj = null; hpLabel = null; levelGroup = null; debris = [];
}
const FACE_COL = [0xffc21f, 0xff3d5e, 0x2fe0aa, 0x2a1838];
function faceText(i) { const f = FACES[i]; return f[0] === 'x' ? '×' + f[1] : f[0] === '/' ? '÷' + f[1] : '💀'; }
function gateColor(g) { return g.op === 'R' ? FACE_COL[g.fi] : g.op === 'M' ? 0xa45cff : g.op === '-' || g.op === '/' ? 0xff3d5e : g.op === 'x' ? (g.val >= 4 ? 0xffc21f : g.val >= 3 ? 0x2fe0aa : 0x26b6ff) : 0x7b5cff; }
function gateText(g) { return g.op === 'R' ? faceText(g.fi) : g.op === 'M' ? T('MERGE {a}/{b}', { a: g.held, b: g.val }) : g.op === 'x' ? '×' + g.val : g.op === '+' ? '+' + g.val : g.op === '/' ? '÷2' : '−' + Math.max(0, g.left); }
function buildGate(g) {
  const grp = new THREE.Group();
  const col = gateColor(g);
  const panelMat = track(new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: 0.7, emissive: col, emissiveIntensity: 0.25 }));
  const pg = track(new THREE.BoxGeometry(g.w, 1.9, 0.25));
  const panel = new THREE.Mesh(pg, panelMat); panel.position.y = 1.0; grp.add(panel);
  const postMat = track(lam(0xffffff)), postG = track(new THREE.BoxGeometry(0.32, 2.5, 0.42));
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(postG, postMat); p.position.set(sx * g.w / 2, 1.25, 0); grp.add(p); }
  const topG = track(new THREE.BoxGeometry(g.w + 0.32, 0.3, 0.42)); const top = new THREE.Mesh(topG, postMat); top.position.y = 2.4; grp.add(top);
  const L = label(g.op === 'M' ? 768 : 256, 128, 1.9); track(L.tex); track(L.sp.material);
  drawText(L, gateText(g), '#ffffff', '#1c1030');
  L.sp.position.set(0, 1.2, 0.4); grp.add(L.sp);
  grp.position.set(g.x, 0, g.z);
  grp.userData = { panelMat, flash: 0, col, L, bounce: 0, acc: 0, accT: 0, trap: g.op === '-' || g.op === '/', gone: 0, held: -1 };
  if (g.op === 'R') {
    const bulbs = []; const bm = track(new THREE.SphereGeometry(0.12, 8, 6));
    for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(bm, track(new THREE.MeshBasicMaterial({ color: 0xffffff }))); m.position.set(-g.w / 2 + 0.25 + k * (g.w - 0.5) / 9, 2.4, 0.25); grp.add(m); bulbs.push(m); }
    grp.userData.bulbs = bulbs; grp.userData.fi = -1;
  }
  if (g.op === 'M') {
    L.sp.scale.set(6.4, 1.07, 1); L.sp.position.y = 2.0;
    const fillMat = track(new THREE.MeshBasicMaterial({ color: 0xffd23d, transparent: true, opacity: 0.85 }));
    const fill = new THREE.Mesh(track(new THREE.BoxGeometry(g.w - 0.3, 1.7, 0.3)), fillMat); fill.position.y = 0.15; fill.scale.y = 0.001; grp.add(fill);
    const sw = new THREE.Mesh(track(new THREE.TorusGeometry(0.75, 0.12, 8, 24)), track(lam(0xffffff))); sw.position.set(0, 0.95, 0.2); grp.add(sw);
    grp.userData.fill = fill; grp.userData.swirl = sw;
  }
  levelGroup.add(grp);
  return grp;
}
function buildBase() {
  CF.build(BASE_Z);
  const L = label(256, 128, 4.6); track(L.tex); track(L.sp.material); L.sp.position.set(0, 12.5, BASE_Z); levelGroup.add(L.sp); hpLabel = L;
  return { userData: {}, castle: true };
}
function buildBoss() {
  const grp = new THREE.Group();
  const rock = track(lam(0x6b5a8e, { flatShading: true })), rock2 = track(lam(0x4d3f6e, { flatShading: true })), glow = track(new THREE.MeshBasicMaterial({ color: 0xffe14d })), mouth = track(new THREE.MeshBasicMaterial({ color: 0xff3d6e }));
  const body = new THREE.Mesh(track(new THREE.IcosahedronGeometry(2.6, 1)), rock); body.position.y = 2.6; body.scale.set(1, 1.05, 0.9); grp.add(body);
  const head = new THREE.Mesh(track(new THREE.IcosahedronGeometry(1.5, 1)), rock2); head.position.set(0, 5.4, 0.4); grp.add(head);
  for (const x of [-0.6, 0.6]) { const e = new THREE.Mesh(track(new THREE.SphereGeometry(0.3, 10, 8)), glow); e.position.set(x, 5.6, 1.7); grp.add(e); }
  const m = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.3, 0.2)), mouth); m.position.set(0, 4.9, 1.75); grp.add(m);
  const armG = track(new THREE.IcosahedronGeometry(1.1, 0));
  const arms = [];
  for (const x of [-3, 3]) { const a = new THREE.Mesh(armG, rock2); a.position.set(x, 2.6, 0.4); a.scale.set(0.9, 1.5, 0.9); grp.add(a); arms.push(a); }
  const crystals = track(new THREE.ConeGeometry(0.4, 1.4, 5)), cm = track(lam(0xff6bb0, { emissive: 0xff2d8a, emissiveIntensity: 0.4 }));
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(crystals, cm); c.position.set(-1.6 + i * 0.8, 4.6 + Math.sin(i) * 0.3, -1.4); c.rotation.x = -0.5; grp.add(c); }
  grp.userData.arms = arms; grp.userData.body = body;
  const L = label(256, 128, 4.2); track(L.tex); track(L.sp.material); levelGroup.add(L.sp); hpLabel = L;
  levelGroup.add(grp);
  return grp;
}

function buildBlade(b) {
  const grp = new THREE.Group();
  const steel = track(lam(0xdfe6f2)), red = track(lam(0xff3d5e)), dark = track(lam(0x3a2a55));
  const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.25, 1, 8)), dark); post.position.y = 0.5; grp.add(post);
  const rot = new THREE.Group(); rot.position.y = 0.9; grp.add(rot);
  const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12)), red); rot.add(hub);
  const armG = track(new THREE.BoxGeometry(2.3, 0.12, 0.34));
  for (let k = 0; k < 2; k++) { const a = new THREE.Mesh(armG, steel); a.rotation.y = k * Math.PI / 2; rot.add(a); }
  const tipG = track(new THREE.ConeGeometry(0.16, 0.5, 6));
  for (let k = 0; k < 4; k++) { const tp = new THREE.Mesh(tipG, red); const an = k * Math.PI / 2; tp.position.set(Math.cos(an) * 1.2, 0, Math.sin(an) * 1.2); tp.rotation.z = -Math.PI / 2; tp.rotation.y = -an; rot.add(tp); }
  grp.userData.rot = rot; grp.position.set(b.x, 0, b.z);
  levelGroup.add(grp); return grp;
}
// break an object into flying pieces
function shatter(obj, power = 14) {
  if (!obj) return;
  obj.updateMatrixWorld(true);
  const parts = []; obj.traverse(o => { if (o.isMesh) parts.push(o); });
  const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3(), c = new THREE.Vector3();
  obj.getWorldPosition(c);
  for (const m of parts) {
    m.matrixWorld.decompose(wp, wq, ws);
    m.parent.remove(m); levelGroup.add(m);
    m.position.copy(wp); m.quaternion.copy(wq); m.scale.copy(ws);
    const dir = wp.clone().sub(c); dir.y = Math.abs(dir.y) + 2; dir.normalize();
    debris.push({ m, vx: (dir.x * 1.4 + (Math.random() - 0.5)) * power * 0.7, vy: 8 + Math.random() * power, vz: (Math.random() - 0.7) * power * 0.5, rx: (Math.random() - 0.5) * 10, rz: (Math.random() - 0.5) * 10 });
  }
}
function updDebris(dt) {
  for (const d of debris) {
    if (d.done) continue;
    d.vy -= 30 * dt; d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt;
    d.m.rotation.x += d.rx * dt; d.m.rotation.z += d.rz * dt;
    if (d.m.position.y < -0.2 && d.vy < 0) { d.m.position.y = -0.2; d.vy *= -0.35; d.vx *= 0.6; d.vz *= 0.6; d.rx *= 0.5; d.rz *= 0.5; if (Math.abs(d.vy) < 1.5) d.done = true; }
  }
}

// ---------- audio ----------
let ac = null, popBudget = 0, sfxGain = null, musGain = null, musSrc = null;
const SND = {}, RAW = {}, ACTIVE = {};
const SND_NAMES = ['pop', 'squish', 'gate', 'trap', 'blade', 'coin', 'hit', 'boom', 'boom_s', 'shot', 'champ', 'stomp', 'merge', 'star', 'praise', 'click', 'whoosh', 'win', 'lose', 'music'];
for (const n of SND_NAMES) fetch('audio/' + n + '.mp3').then(r => (r.ok ? r.arrayBuffer() : null)).then(b => { if (b) { RAW[n] = b; decodeAll(); } }).catch(() => {});
function decodeAll() {
  if (!ac) return;
  for (const n in RAW) { const b = RAW[n]; delete RAW[n]; ac.decodeAudioData(b).then(buf => { SND[n] = buf; }).catch(() => {}); }
}
function audioInit() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      sfxGain = ac.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(ac.destination);
      musGain = ac.createGain(); musGain.gain.value = 0.38; musGain.connect(ac.destination);
      decodeAll();
    } catch (e) { ac = null; }
  }
  if (ac && ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {});
}
const LIMIT = { pop: 6, squish: 6, gate: 5, hit: 4, blade: 3, coin: 4, trap: 3 };
function play(n, vol = 1, rate = 1) {
  if (!S.sound || !ac || ac.state !== 'running' || !SND[n]) return false;
  if ((ACTIVE[n] | 0) >= (LIMIT[n] || 3)) return true;
  try {
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = SND[n]; src.playbackRate.value = rate; g.gain.value = vol;
    src.connect(g); g.connect(sfxGain); ACTIVE[n] = (ACTIVE[n] | 0) + 1;
    src.onended = () => { ACTIVE[n]--; }; src.start();
  } catch (e) { return false; }
  return true;
}
function tone(f, d, type = 'sine', vol = 0.12, slide = 0) {
  if (!S.sound || !ac || ac.state !== 'running') return;
  try {
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(sfxGain || ac.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) { /* ignore audio errors */ }
}
const rr = (a, b) => a + Math.random() * (b - a);
const sfx = {
  pop() { if (popBudget-- > 0) play('pop', 0.45, rr(0.85, 1.25)) || tone(380 + Math.random() * 380, 0.07, 'triangle', 0.05, 160); },
  squish() { if (popBudget-- > 0) play('squish', 0.35, rr(0.85, 1.2)); },
  shot() { play('shot', 0.28, rr(0.9, 1.15)) || tone(220, 0.06, 'square', 0.025, 120); },
  gate() { if (popBudget-- > 0) { combo = Math.min(combo + 1, 24); play('gate', 0.42, Math.pow(1.06, combo) * 0.9) || tone(520 * Math.pow(1.06, combo), 0.09, 'sine', 0.06); } },
  trap() { if (popBudget-- > 0) play('trap', 0.4) || tone(180, 0.1, 'sawtooth', 0.05, 90); },
  blade() { if (popBudget-- > 0) play('blade', 0.3, rr(0.9, 1.3)); },
  champ() { play('champ', 0.8) || tone(300, 0.35, 'sawtooth', 0.08, 900); },
  hit() { if (popBudget-- > 0) play('hit', 0.4, rr(0.8, 1.2)) || tone(120, 0.08, 'square', 0.04, 60); },
  stomp() { play('stomp', 0.9, rr(0.9, 1.05)); },
  merge() { play('merge', 0.8); },
  praise(i) { play('praise', 0.75, Math.pow(2, (i * 2) / 12)) || [0, 4, 7, 12].forEach((n, k) => setTimeout(() => tone(523 * Math.pow(2, (n + i * 2) / 12), 0.16, 'triangle', 0.1), k * 60)); },
  star(i) { play('star', 0.8, Math.pow(2, (i * 4) / 12)) || tone(660 * Math.pow(1.26, i), 0.25, 'triangle', 0.12); },
  boom() { play('boom', 1) || tone(90, 0.6, 'sawtooth', 0.16, 30); },
  boomS() { play('boom_s', 0.7, rr(0.9, 1.1)); },
  whoosh() { play('whoosh', 0.5); },
  win() { play('win', 0.85) || [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 120)); },
  lose() { play('lose', 0.8) || [400, 300, 200].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sawtooth', 0.08), i * 160)); },
  click() { play('click', 0.6) || tone(660, 0.06, 'triangle', 0.08); },
  coin(k = 0) { play('coin', 0.45, 1 + k * 0.03) || tone(988, 0.08, 'square', 0.05); },
};
window.__sfxCoin = (k) => sfx.coin(k);

// ---------- game state ----------
let sim = null, mode = 'menu', curLv = 1, shake = 0, input = { down: false, lastX: 0 }, resultShown = false, menuT = 0;
let lvlStats = { champs: 0, giants: 0, x10: 0 }, hitStop = 0, hitStopCd = 0, kick = 0, gateStats = {}, fpsAcc = 0, fpsN = 0, lowFpsT = 0, cheer = 0, combo = 0, comboT = 0, timeScale = 1, slowT = 0, winCam = 0, praiseLv = 0, peakArmy = 0, dmgAcc = 0, dmgT = 0, vibT = 0, lastReward = 0;
const PRAISE = [[60, 'NICE!', '#3ff0b8'], [160, 'GREAT!', '#4cc3ff'], [320, 'AWESOME!', '#ffd23d'], [600, 'INCREDIBLE!', '#ff6bb0'], [1000, 'UNSTOPPABLE!', '#ff8a1a'], [1400, 'LEGENDARY!', '#ffffff']];
const v3 = new THREE.Vector3();
function toScreen(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * vw, (1 - v3.y) / 2 * vh]; }
function haptic(ms, gap = 90) { const n = performance.now(); if (n - vibT < gap) return; vibT = n; vib(ms); }

function startLevel(n) { sfx.whoosh(); FXD.transition(() => startLevelNow(n)); }
let evRun = false;
function startLevelNow(n, Lpre) {
  clearLevel();
  curLv = n; evRun = !!Lpre;
  genLevel.scale = CFG.difficulty_mult * TIERS[tier].hp;
  const L = Lpre || genLevel(n);
  sim = createSim(L, Object.assign({}, S.up, S.b, { cap: Math.min(CFG.max_units, TIERS[tier].cap), champType: S.champSel, champLv: S.champs[S.champSel].lv, cannon: S.canSel, canLv: S.cans[S.canSel].lv, mob: S.mobSel, mobLv: S.mobs[S.mobSel].lv, ult: evRun || n >= ULT_LV }));
  styleChampion(S.champSel); styleCannon(S.canSel); styleMob(S.mobSel); arrowsClear(); meteorsClear(); $('ult').style.display = sim.ultOn ? 'grid' : 'none'; lastUlt = -1; lvlStats = { champs: 0, giants: 0, x10: 0 };
  if (!evRun) { S.att[n] = (S.att[n] | 0) + 1; save(); }
  gateStats = {}; fpsAcc = 0; fpsN = 0;
  if (!evRun) progression('start', n, undefined, { attempt: S.att[n], tier });
  applyTheme(L.theme);
  levelGroup = new THREE.Group(); scene.add(levelGroup);
  gateObjs = sim.gates.map(buildGate);
  bladeObjs = sim.blades.map(buildBlade);
  combo = 0; timeScale = 1; slowT = 0; winCam = 0; praiseLv = 0; peakArmy = 0; dmgAcc = 0;
  if (L.boss) bossObj = buildBoss(); else baseObj = buildBase();
  cannon.position.x = 0; cannon.visible = true; resultShown = false; FX.n = 0;
  $('lvl').textContent = evRun ? T('WEEKLY CUP') : L.boss ? T('BOSS · {n}', { n }) : T('LEVEL {n}', { n });
  $('evHud').style.display = evRun ? 'flex' : 'none'; $('hudCoins').style.display = evRun ? 'none' : ''; $('lvl').classList.remove('low'); evHudS = -1; evHudT = -1; $('restart').style.display = evRun ? 'none' : '';
  show('hud'); mode = 'play';
  if (evRun) setTimeout(() => banner(T('DESTROY AS MANY CASTLES AS YOU CAN!')), 200);
  $('hint').style.display = (!S.tut && n === 1) ? 'block' : 'none';
  if (L.boss) setTimeout(() => banner(T('BOSS FIGHT!')), 200);
  tipIdx = 0; $('tip').classList.remove('on');
  clearTimeout(bannerT); $('banner').classList.remove('on');
}
let bannerT = 0;
function banner(txt) {
  const b = $('banner'); b.textContent = txt; b.classList.add('on');
  clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), 1300);
}

function show(id) {
  for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', s.id === id);
  $('priv').style.display = id === 'home' ? 'block' : 'none';
  if (id !== 'hud') $('hint').style.display = 'none';
  refreshCoins();
}
function refreshCoins() {
  for (const e of document.querySelectorAll('.coins')) e.textContent = fmt(S.coins);
  for (const e of document.querySelectorAll('.keys')) e.textContent = Math.min(S.keys, 99) + '/' + KEYS_PER_CHEST;
  try { refreshHome(); } catch (e) { /* before init */ }
  $('play').textContent = T('PLAY · LEVEL {n}', { n: S.lv });
  let ns = null; try { ns = nextSkin(); } catch (e) { ns = null; }
  document.querySelector('.gift').style.display = ns ? 'flex' : 'none';
  $('homeSkin').style.width = S.skinP + '%'; $('homeSkinT').textContent = T('New skin {n}%', { n: S.skinP });
}
function fmt(v) { return v >= 10000 ? (v / 1000).toFixed(1) + 'k' : String(v); }

// ---------- result ----------
let pend = null;
function nextSkin() { return SKINS.find(k => !k.ev && !k.pass && !S.owned.includes(k.id)) || null; }
function skinCss(k) { const c = '#' + k.c.toString(16).padStart(6, '0'); return `radial-gradient(circle at 35% 30%,#fff9,${c} 55%)`; }
function finish(win) {
  if (resultShown) return; resultShown = true; mode = 'result';
  input.down = false; if (sim) sim.firing = false;
  if (win) {
    const stars = sim.stars();
    const coins = Math.round((30 + curLv * 8) * (1 + 0.2 * S.up.income) * (1 + (stars - 1) * 0.25) * CFG.coin_mult);
    sendLevelEnd('complete', stars);
    if (sim.revived) design('revive:win');
    const prev = S.stars[curLv] | 0; if (stars > prev) S.stars[curLv] = stars;
    if (curLv === S.lv) S.lv = curLv + 1;
    const before = S.skinP; if (nextSkin()) S.skinP = Math.min(100, S.skinP + (isBoss(curLv) ? Math.round(CFG.skin_per_win * 1.5) : CFG.skin_per_win));
    const keysBefore = S.keys; S.keys = Math.min(30, S.keys + (isBoss(curLv) ? KEYS_PER_CHEST : 1));
    pend = { win: true, coins, stars, before, after: S.skinP, lv: curLv, claimed: false, keysBefore };
    passXP(10 + stars * 5 + (isBoss(curLv) ? 15 : 0), 'win');
    missionsUpdate({ win: true, stars, army: peakArmy, champs: lvlStats.champs, giants: lvlStats.giants, x10: lvlStats.x10, chain: sim.maxChain });
    save(); sfx.win(); vib(80);
    setTimeout(showWin, 2700);
  } else {
    sfx.lose(); vib([80, 60, 80]);
    pend = { win: false, coins: Math.round((5 + curLv * 2) * CFG.coin_mult), lv: curLv, claimed: false };
    passXP(3, 'lose');
    missionsUpdate({ win: false, stars: 0, army: peakArmy, champs: lvlStats.champs, giants: lvlStats.giants, x10: lvlStats.x10, chain: sim.maxChain });
    sendLevelEnd('fail', 0);
    setTimeout(() => (sim && !sim.revived && CFG.revive_enabled ? offerRevive() : showLose()), 900);
  }
}
function sendLevelEnd(result, stars) {
  if (!sim) return;
  progression(result, curLv, sim.t, { time_sec: Math.round(sim.t), army_peak: peakArmy, stars, attempt: S.att[curLv] | 0, revived: sim.revived ? 1 : 0, tier });
  for (const k in gateStats) design('gate:' + k + ':pass', gateStats[k]);
  design('level:army_peak', peakArmy);
  if (sim.maxChain) design('hook:chain:len', sim.maxChain);
  if (fpsN > 0) { design('perf:fps', Math.round(fpsAcc / fpsN)); design('perf:tier:' + tier); }
  if (curLv === 3 && result === 'complete') fbEvent('tutorial_complete');
}
function showWin() {
  if (!pend || !pend.win) return;
  $('rLv').textContent = T(isBoss(pend.lv) ? 'BOSS {n}' : 'LEVEL {n}', { n: pend.lv });
  $('rTitle').textContent = T(isBoss(pend.lv) ? 'REGION CONQUERED!' : 'COMPLETE!');
  const kr = $('rKeys'), kOld = Math.min(KEYS_PER_CHEST, pend.keysBefore), kNew = Math.min(KEYS_PER_CHEST, S.keys);
  kr.innerHTML = Array.from({ length: KEYS_PER_CHEST }, (_, i) => `<i class="${i < kOld ? 'on' : ''}">🔑</i>`).join('');
  for (let i = kOld; i < kNew; i++) setTimeout(() => { kr.children[i].className = 'on'; play('coin', 0.5, 1.5); }, 1200 + (i - kOld) * 200);
  kr.style.display = 'flex';
  const st = $('rStars').children; $('rStars').style.display = 'block';
  for (let i = 0; i < 3; i++) { st[i].className = ''; st[i].style.animationDelay = ''; }
  for (let i = 0; i < pend.stars; i++) setTimeout(() => { st[i].className = 'on'; sfx.star(i); haptic(20, 0); }, 350 + i * 260);
  countUp($('rCoins'), 0, pend.coins, 700, '+');
  const ns = nextSkin(), sk = $('rSkin');
  if (ns || pend.before < 100) {
    sk.style.display = 'flex'; $('rSkinBall').style.background = skinCss(ns || SKINS[0]);
    $('rSkinBar').style.transition = 'none'; $('rSkinBar').style.width = pend.before + '%'; $('rSkinPct').textContent = pend.before + '%';
    setTimeout(() => { $('rSkinBar').style.transition = ''; $('rSkinBar').style.width = pend.after + '%'; countUp($('rSkinPct'), pend.before, pend.after, 900, '', '%'); }, 1100);
  } else sk.style.display = 'none';
  $('rX3').style.display = 'block'; $('rX3').innerHTML = T('🎬 CLAIM {n}', { n: `<span class="coin" style="display:inline-block;width:22px;height:22px;vertical-align:-3px"></span>${pend.coins * CFG.reward_mult}` });
  adEvent('offer', true, 'x3');
  $('rNext').textContent = T('CONTINUE'); $('rNext').className = 'btn g';
  show('result'); FXD.confetti();
}
function showLose() {
  pend = pend || { win: false, coins: 5 + curLv * 2, lv: curLv, claimed: false };
  if (!pend.claimed) { pend.claimed = true; S.coins += pend.coins; save(); }
  $('rLv').textContent = T(isBoss(pend.lv) ? 'BOSS {n}' : 'LEVEL {n}', { n: pend.lv });
  $('rTitle').textContent = T('DEFEATED'); $('rStars').style.display = 'none'; $('rSkin').style.display = 'none'; $('rKeys').style.display = 'none';
  $('rCoins').textContent = '+' + pend.coins; $('rX3').style.display = 'none';
  $('rNext').textContent = T('TRY AGAIN'); $('rNext').className = 'btn g';
  show('result');
}
function countUp(el, a, b, ms, pre = '', post = '') {
  const t0 = performance.now();
  const f = () => { const k = Math.min(1, (performance.now() - t0) / ms); el.textContent = pre + Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))) + post; if (k < 1) requestAnimationFrame(f); };
  f();
}
function claim(mult, then) {
  if (!pend || pend.claimed) { if (then) then(); return; }
  pend.claimed = true;
  const add = pend.coins * mult, start = S.coins; S.coins += add; save();
  trackCoins(true, add, 'level', mult > 1 ? 'level_x' + mult : 'level');
  const r = $('rCoins').getBoundingClientRect(), target = document.querySelector('#result .coins');
  if (target) target.textContent = fmt(start);
  sfx.coin();
  FXD.coinFly(r.left + r.width / 2, r.top + r.height / 2, target ? target.parentElement : $('rCoins'), Math.min(14, 5 + mult * 3),
    (k) => { if (target) target.textContent = fmt(Math.round(start + add * k / Math.min(14, 5 + mult * 3))); if (k % 2 === 0) sfx.coin(k); },
    () => { refreshCoins(); setTimeout(() => { if (then) then(); }, 250); });
}
function afterWin(usedAd) {
  if (S.keys >= KEYS_PER_CHEST) { S.keys -= KEYS_PER_CHEST; save(); openChest('key', () => afterWin(usedAd)); return; }
  const go = () => {
    if (!usedAd) maybeInterstitial(curLv, false).then(() => startLevel(curLv + 1)); else startLevel(curLv + 1);
  };
  if (S.skinP >= 100) {
    const ns = nextSkin();
    if (ns) {
      S.owned.push(ns.id); S.skinP = 0; save(); design('skin:unlock:' + ns.id);
      $('nsBall').style.background = skinCss(ns); $('nsName').textContent = T('{name} Gumli', { name: T(ns.name) });
      show('newskin'); FXD.confetti(); sfx.praise(3);
      $('nsUse').onclick = () => { sfx.click(); S.skin = ns.id; save(); applySkin(); go(); };
      $('nsLater').onclick = () => { sfx.click(); go(); };
      return;
    }
    S.skinP = 0; save();
  }
  go();
}
let revTimer = 0;
function offerRevive() {
  show('revive'); let n = Math.max(2, Math.round(CFG.revive_sec)); adEvent('offer', true, 'revive'); design('revive:offer'); $('revN').textContent = n; const ring = $('revRing');
  ring.style.transition = 'none'; ring.style.strokeDashoffset = 0; void ring.offsetWidth;
  ring.style.transition = `stroke-dashoffset ${n}s linear`; ring.style.strokeDashoffset = 276.5;
  clearInterval(revTimer);
  revTimer = setInterval(() => { n--; $('revN').textContent = Math.max(0, n); if (n <= 0) { clearInterval(revTimer); if ($('revive').classList.contains('on')) showLose(); } }, 1000);
}
function doRevive() {
  clearInterval(revTimer);
  design('revive:accept');
  showRewarded('revive').then((ok) => {
    if (!ok || !sim) { showLose(); return; }
    sim.revive(CFG.revive_shield); pend = null; resultShown = false; mode = 'play'; show('hud'); FXD.praise(T('REVIVED!'), '#3ff0b8'); sfx.praise(2); shake = 0.4;
  });
}
function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* not supported */ } }

// ---------- events from sim ----------
function bigHit(x, z, size = 4) {
  shake = Math.max(shake, 0.45); kick = 0.6; ring(x, z, size, 0xffd23d); sfx.boomS(); haptic(30, 0);
  if (hitStopCd <= 0) { hitStop = 0.06; hitStopCd = 0.35; }
}
const EVLOG = [];
function handleEvents() {
  const evs = sim.events;
  for (let i = 0; i < evs.length; i++) {
    const e = evs[i];
    if (TEST && EVLOG.length < 4000) EVLOG.push([sim.t, e.k, (e.c | 0) || (e.f | 0), e.d | 0]);
    switch (e.k) {
      case 'pop': deathFx(e.x, e.z, e.c | 0); burst(e.x, 0.6, e.z, e.c === 2 ? 16 : e.c === 1 ? 5 : 3, e.c === 0 ? 0 : 1); if (e.c === 0) sfx.squish(); else sfx.pop(); if (e.c === 2) ring(e.x, e.z, 2.5, 0x8b4dff); break;
      case 'gate': { const gg = sim.gates[e.g]; if (gg) { const key = gg.op === 'x' ? 'x' + gg.val : gg.op === 'R' ? '' : 'plus'; if (key) gateStats[key] = (gateStats[key] | 0) + 1; if (curLv === 1 && !S.tutG) { S.tutG = 1; save(); design('tutorial:step:2'); } } const o = gateObjs[e.g]; if (o) { const u = o.userData; u.flash = 0.18; u.bounce = 0.22; u.acc += e.n || 0; } comboT = 0.8; sfx.gate(); haptic(8); break; }
      case 'absorb': { const ag = sim.gates[e.g]; if (ag) { const key = ag.op === '-' ? 'minus' : ag.op === 'R' ? '' : 'div'; if (!key) { /* counted by rouletteHit */ } else gateStats[key] = (gateStats[key] | 0) + 1; } const o = gateObjs[e.g]; if (o) { o.userData.flash = 0.15; const g = sim.gates[e.g]; if (g.op === '-') drawText(o.userData.L, gateText(g), '#ffffff', '#1c1030'); } burst(e.x, 1, e.z, 3, 5, 3); sfx.trap(); break; }
      case 'gatebreak': { const o = gateObjs[e.g]; if (o) { o.userData.gone = 0.001; burst(o.position.x, 1.2, o.position.z, 40, 5, 7); ring(o.position.x, o.position.z, 4, 0xff3d5e); } sfx.boomS(); shake = Math.max(shake, 0.3); haptic(40, 0); break; }
      case 'blade': if (Math.random() < 0.5) burst(e.x, 0.9, e.z, 2, 6, 6); sfx.blade(); break;
      case 'shot': cannon.userData.recoil = 0.12; if (Math.random() < 0.3) sfx.shot(); break;
      case 'champ': lvlStats.champs++; cannon.userData.recoil = 0.35; sfx.champ(); ring(e.x, CANNON_Z - 2, 3, 0xffd23d); FXD.praise(T('CHAMPION!'), '#ffd23d'); shake = Math.max(shake, 0.3); haptic(35, 0); burst(e.x, 1.5, CANNON_Z - 2, 30, 2, 6); break;
      case 'basehit': if (baseObj) baseObj.userData.hit = 0.15; dmgAcc += e.d; burst(e.x, 1.2, BASE_Z + 2, e.d > 1 ? 20 : 2, e.d > 1 ? 2 : 4, 5); sfx.hit(); haptic(5, 160); if (e.d > 1) bigHit(e.x, BASE_Z + 3); break;
      case 'bosshit': dmgAcc += e.d; burst(e.x, 1.5, e.z, e.d > 1 ? 20 : 2, e.d > 1 ? 2 : 4, 5); sfx.hit(); haptic(5, 160); if (e.d > 1) bigHit(e.x, e.z); break;
      case 'wave': banner(T('INCOMING!')); break;
      case 'roulette': if (Math.random() < 0.5) play('click', 0.18, 1.6); break;
      case 'rouletteHit': { if (e.f === 0) lvlStats.x10++; gateStats['roulette_' + FACES[e.f][0] + FACES[e.f][1]] = (gateStats['roulette_' + FACES[e.f][0] + FACES[e.f][1]] | 0) + 1; const o = gateObjs[e.g]; if (o) { o.userData.flash = 0.15; if (e.f === 0 && o.userData.jackT !== Math.floor(sim.t)) { o.userData.jackT = Math.floor(sim.t); const [sx, sy] = toScreen(o.position.x, 3.2, o.position.z); FXD.float(sx, sy, '×10!', 'gold'); ring(o.position.x, o.position.z, 3, 0xffc21f); } } break; }
      case 'champboom': {
        burst(e.x, 1, e.z, 50, 2, 9); burst(e.x, 1.2, e.z, 30, 5, 8); ring(e.x, e.z, 7, 0xff8a1a); ring(e.x, e.z, 4, 0xffffff); CF.dust(e.x, 0.6, e.z, 4, 5, 0x9a8a7a);
        sfx.boom(); shake = Math.max(shake, 0.55); haptic(40, 0); if (hitStopCd <= 0) { hitStop = 0.07; hitStopCd = 0.4; }
        if (e.killed > 2) { const [sx, sy] = toScreen(e.x, 3, e.z); FXD.float(sx, sy, T('BOOM ×{n}', { n: e.killed }), 'gold'); }
        break;
      }
      case 'bomb': {
        burst(e.x, 0.8, e.z, 14 + e.chain * 3, 2, 7); burst(e.x, 1, e.z, 8, 5, 6); ring(e.x, e.z, 4.8, 0xff8a1a); CF.dust(e.x, 0.6, e.z, 2.2, 2, 0x9a8a7a);
        play('boom_s', 0.55, Math.min(2, 0.9 + e.chain * 0.12)); shake = Math.max(shake, 0.2 + Math.min(0.4, e.chain * 0.05)); haptic(12, 60);
        if (e.chain >= 3 && e.chain > (sim.chainShown | 0)) { sim.chainShown = e.chain; FXD.praise(T('CHAIN ×{n}!', { n: e.chain }), '#ff8a1a'); if (e.chain >= 5 && hitStopCd <= 0) { hitStop = 0.05; hitStopCd = 0.4; } }
        break;
      }
      case 'mergeIn': { const o = gateObjs[e.g]; if (o) { o.userData.flash = 0.1; o.userData.bounce = Math.max(o.userData.bounce, 0.08); } gateStats.merge = (gateStats.merge | 0) + 1; if (popBudget-- > 0) play('pop', 0.3, 1.4 + Math.random() * 0.3); haptic(6, 120); break; }
      case 'giant': lvlStats.giants++; burst(e.x, 1.5, e.z, 60, 0, 8); burst(e.x, 2, e.z, 30, 2, 6); ring(e.x, e.z, 6, 0xa45cff); sfx.merge(); FXD.praise(T('GIANT GUMLI!'), '#3ff0b8'); shake = Math.max(shake, 0.5); hitStop = 0.08; haptic(60, 0); design('hook:merge:giant', e.hp); break;
      case 'giantgrow': { const [sx, sy] = toScreen(e.x, 4, e.z); FXD.float(sx, sy, T('BIGGER!'), 'gold'); play('merge', 0.6, 1.3); ring(e.x, e.z, 4, 0x3ff0b8); break; }
      case 'stomp': CF.dust(e.x, 0.3, e.z, 2.5, 2); ring(e.x, e.z, e.r * 1.1, 0xffffff); burst(e.x, 0.3, e.z, 8, 4, 5); sfx.stomp(); shake = Math.max(shake, 0.22); haptic(15, 200); break;
      case 'giantdie': burst(e.x, 1.5, e.z, 50, 0, 8); sfx.boomS(); break;
      case 'shield': burst(e.x, 1, LINE_Z, 10, 3, 4); tone(900, 0.1, 'triangle', 0.06, 500); break;
      case 'win': {
        shake = 0.9; timeScale = 0.22; slowT = 1.1; winCam = 0.0001; $('flash').style.opacity = 0.7; setTimeout(() => { $('flash').style.opacity = 0; }, 140);
        sfx.boom(); vib([60, 40, 120]);
        if (baseObj) { burst(0, 4, BASE_Z, 120, 1, 12); burst(0, 5, BASE_Z, 60, 2, 10); CF.collapse(); ring(0, BASE_Z, 14, 0xffffff); if (hpLabel) hpLabel.sp.visible = false; }
        if (bossObj) { burst(sim.boss.x, 3, sim.boss.z, 160, 4, 12); burst(sim.boss.x, 4, sim.boss.z, 60, 2, 10); shatter(bossObj, 14); for (let k = 0; k < 16; k++) CF.dust(sim.boss.x + (Math.random() - 0.5) * 6, Math.random() * 5, sim.boss.z, 5, 1, 0xb8a8cc); setTimeout(() => sim && sim.boss && CF.coinFountain(sim.boss.x, 3, sim.boss.z, 45), 450); ring(sim.boss.x, sim.boss.z, 12, 0xffffff); if (hpLabel) hpLabel.sp.visible = false; }
        for (let j = 0; j < sim.E.n; j++) burst(sim.E.x[j], 0.6, sim.E.z[j], 4, 1, 5);
        sim.E.n = 0; break;
      }
      case 'castle': {
        burst(0, 4, BASE_Z, 90, 1, 12); burst(0, 5, BASE_Z, 40, 2, 10); CF.collapse(); ring(0, BASE_Z, 14, 0xffffff); sfx.boom(); shake = Math.max(shake, 0.6); haptic(60, 0);
        FXD.praise(T('CASTLE {n}!', { n: e.n }), e.n >= 7 ? '#ffd23d' : e.n >= 5 ? '#ff6bb0' : '#3ff0b8'); sfx.praise(Math.min(5, e.n)); hitStop = 0.06;
        if (hpLabel) hpLabel.sp.visible = false;
        const ms = MILESTONES.findIndex(m => m.c === e.n); if (ms >= 0 && ms >= S.ev.ms) setTimeout(() => banner(T('🏆 MILESTONE {n}!', { n: ms + 1 })), 500);
        const lvAt = sim; setTimeout(() => { if (sim === lvAt && sim.state === 'play' && baseObj) { CF.build(BASE_Z, null, true); if (hpLabel) hpLabel.sp.visible = true; } }, 1300);
        break;
      }
      case 'done': banner(T('TIME!')); break;
      case 'meteorFall': meteorFall(e.x, e.z, e.t); break;
      case 'arrow': arrowShot(e); if (popBudget-- > 0 && Math.random() < 0.3) play('whoosh', 0.12, 2.2); break;
      case 'ult': $('tip').classList.remove('on'); FXD.praise(T('CANDY METEOR!'), '#ff6bb0'); play('whoosh', 0.9, 0.7); haptic(40, 0); design('ult:use'); break;
      case 'meteor': burst(e.x, 1, e.z, 40, 2, 9); burst(e.x, 1.2, e.z, 20, 5, 7); ring(e.x, e.z, 6.5, 0xff6bb0); ring(e.x, e.z, 3.5, 0xffffff); CF.dust(e.x, 0.6, e.z, 4, 4, 0xffb8d8); sfx.boomS(); shake = Math.max(shake, 0.45); haptic(30, 0); break;
      case 'breach': shake = 0.7; burst(e.x, 1, LINE_Z, 40, 1, 7); sfx.boom(); break;
    }
  }
  evs.length = 0;
}

// ---------- render crowds ----------
function renderCrowds(t) {
  const P = sim ? sim.P : { n: 0 }, E = sim ? sim.E : { n: 0 };
  const pa = pBody.instanceMatrix.array, sa = pSprout.instanceMatrix.array, ca = cBody.instanceMatrix.array, cr = cCrown.instanceMatrix.array, fa = pFeet.instanceMatrix.array;
  const ga = gBody.instanceMatrix.array, gsa = gSprout.instanceMatrix.array;
  const LAUNCH_Z = CANNON_Z - 1.4, LEAN = -0.2, SL = Math.sin(LEAN);
  let np = 0, nc = 0, ng = 0, nf = 0;
  const useFeet = TIERS[tier].feet;
  const feet = (x, z, S, ph, speed, hop = 0) => {
    if (!useFeet) return;
    for (let k = 0; k < 2 && nf < MAXP * 2 + 120; k++) {
      const fp = t * speed + ph + k * Math.PI, lift = Math.max(0, Math.sin(fp)) * 0.12 * S;
      setM(fa, nf++, x + (k ? 0.17 : -0.17) * S, 0.07 * S + hop * 0.85 + lift, z + Math.cos(fp) * 0.12 * S, 0.2 * S, 0.15 * S, 0.27 * S);
    }
  };
  for (let i = 0; i < P.n; i++) {
    const x = P.x[i], z = P.z[i], ty = P.t[i], ph = P.ph[i];
    const b = Math.abs(Math.sin(t * (cheer ? 9 : 13) + ph)) * (cheer ? 1.1 : 0.22);
    if (ty === 3) {
      if (ng >= 12) continue;
      const gs = sim.giantR(P.hp[i]) * 3.3, gb = Math.abs(Math.sin(t * 6 + ph)) * 0.35 * gs * 0.4, cy = 0.42 * gs * 1.1 + gb;
      setMRx(ga, ng, x, cy, z, gs, gs * 1.12, gs, LEAN * 0.6);
      setM(gsa, ng, x, cy + 0.43 * gs * 1.12, z + SL * 0.6 * 0.43 * gs, gs * 1.3, gs * 1.3, gs * 1.3);
      feet(x, z, gs, ph, 6, gb);
      const L = gLabels[ng]; drawText(L, String(P.hp[i]), '#ffffff', '#0b5b45'); L.sp.visible = true; L.sp.position.set(x, cy + 0.6 * gs + 1.6, z); ng++;
      continue;
    }
    if (ty === 1) {
      if (nc >= 60) continue;
      const bg = cBody.userData.big || 1, S = 2.1 * bg, cy = 0.42 * S * 1.1 + b;
      setMRx(ca, nc, x, cy, z, S, S * 1.1, S, LEAN * 0.7); setM(cr, nc, x, cy + 0.5 * S, z + SL * 0.35 * S, 1.6 * bg, 1.6 * bg, 1.6 * bg);
      feet(x, z, S, ph, 10, b); nc++;
      continue;
    }
    // normal Gumli: lean forward, hop, step with both feet; pops out of the barrel in an arc
    const S = 1.3; let y = 0.42 * S * 1.1 + b;
    const d = LAUNCH_Z - z;
    if (P.m[i] === 0 && d >= 0 && d < 2.6) y += Math.sin(d / 2.6 * Math.PI) * 1.4;
    setMRx(pa, np, x, y, z, S, S * 1.1, S, LEAN);
    setM(sa, np, x, y + 0.43 * S * 1.1 - 0.02, z + SL * 0.43 * S, S, S, S);
    feet(x, z, S, ph, 13, y - 0.42 * S * 1.1); np++;
  }
  pBody.count = np; pSprout.count = np; cBody.count = nc; cCrown.count = nc; gBody.count = ng; gSprout.count = ng; pFeet.count = nf;
  for (let i = ng; i < 12; i++) gLabels[i].sp.visible = false;
  const sh = shadows.instanceMatrix.array, au = aura.instanceMatrix.array; let ns = 0;
  for (let i = 0; i < P.n && ns < MAXP; i++) { const ty = P.t[i], w = ty === 1 ? 2.6 : ty === 3 ? sim.giantR(P.hp[i]) * 3 : 1.25; setM(sh, ns++, P.x[i], 0.03, P.z[i], w, 1, w); }
  const asc = aura.userData.scale || 1.4;
  for (let i = 0; i < nc; i++) { const o = i * 16, pl = 1 + Math.sin(t * 8 + i) * 0.08; setM(au, i, ca[o + 12], 0.12, ca[o + 14], asc * pl, 1, asc * pl); }
  aura.count = nc;
  const ea = eBody.instanceMatrix.array, ey = eEye.instanceMatrix.array, pu = ePupil.instanceMatrix.array, ho = eHorn.instanceMatrix.array, efa = eFeet.instanceMatrix.array, eaa = eArm.instanceMatrix.array;
  let ne = 0;
  for (let i = 0; i < E.n; i++) {
    const ty = E.t[i], s = ty === 1 ? 2.8 : ty === 2 ? 1.05 : 1.3, x = E.x[i], z = E.z[i], ph = E.ph[i], spd = ty === 2 ? 20 : ty === 1 ? 8 : 12;
    const b = Math.abs(Math.sin(t * spd + ph)) * 0.2 * s, y = 0.42 * s * 1.1 + b;
    setMRx(ea, ne, x, y, z, s, s * 1.1, s, 0.12);
    const cc = ECOL[ty] || ECOL[0], ci = ne * 3, pul = ty === 4 && Math.sin(t * 14 + ph) > 0.3 ? 0.35 : 0;
    eBody.instanceColor.array[ci] = cc[0]; eBody.instanceColor.array[ci + 1] = Math.max(0, cc[1] - pul); eBody.instanceColor.array[ci + 2] = cc[2];
    if (ns < MAXP + MAXE + 60) setM(sh, ns++, x, 0.03, z, 1.3 * s, 1, 1.3 * s);
    for (let k = 0; k < 2; k++) {
      const ox = (k ? 0.15 : -0.15) * s, j = ne * 2 + k, zf = z + 0.05 * s;
      setM(ey, j, x + ox, y + 0.1 * s, zf + 0.35 * s, s, s * 1.2, s * 0.6);
      setM(pu, j, x + ox, y + 0.08 * s, zf + 0.42 * s, s, s * 1.2, s * 0.6);
      setM(ho, j, x + (k ? 0.2 : -0.2) * s, y + 0.48 * s, z + 0.06 * s, s, s, s);
      setMRz(eBrow.instanceMatrix.array, j, x + (k ? 0.15 : -0.15) * s, y + 0.27 * s, zf + 0.37 * s, s, s, s, k ? 0.5 : -0.5);
      if (!useFeet) continue;
      const fp = t * spd + ph + k * Math.PI, lift = Math.max(0, Math.sin(fp)) * 0.14 * s;
      setM(efa, j, x + (k ? 0.17 : -0.17) * s, 0.07 * s + b * 0.85 + lift, z - Math.cos(fp) * 0.12 * s, 0.2 * s, 0.15 * s, 0.27 * s);
      const aw = 0.75 + Math.sin(t * spd * 0.8 + ph + k * 2) * 0.45;
      setMRz(eaa, j, x + (k ? 0.44 : -0.44) * s, y + 0.06 * s, z + 0.05 * s, 0.11 * s, 0.24 * s, 0.11 * s, k ? aw : -aw);
    }
    setM(eMouth.instanceMatrix.array, ne, x, y - 0.1 * s, z + 0.45 * s, s, s, s);
    ne++;
  }
  eBrow.count = ne * 2; eMouth.count = ne; eFeet.count = useFeet ? ne * 2 : 0; eArm.count = useFeet ? ne * 2 : 0;
  eBody.count = ne; eEye.count = ne * 2; ePupil.count = ne * 2; eHorn.count = ne * 2; shadows.count = ns;
  eBody.instanceColor.needsUpdate = true;
  for (const m of [pBody, pSprout, pFeet, cBody, cCrown, gBody, gSprout, eBody, eEye, ePupil, eHorn, eBrow, eMouth, eFeet, eArm, shadows, aura]) m.instanceMatrix.needsUpdate = true;
}

// ---------- camera ----------
let vw = 1, vh = 1;
function resize() {
  vw = Math.max(1, window.innerWidth); vh = Math.max(1, window.innerHeight);
  renderer.setSize(vw, vh, false);
  camera.aspect = vw / vh;
  // keep the whole lane width visible on narrow (portrait) screens
  const needH = 16, dist = 17;
  const hf = 2 * Math.atan(needH / 2 / dist);
  const vf = 2 * Math.atan(Math.tan(hf / 2) / camera.aspect);
  camera.fov = Math.min(85, Math.max(50, THREE.MathUtils.radToDeg(vf)));
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
const camBase = new THREE.Vector3(0, 19, CANNON_Z + 9), camLook = new THREE.Vector3(0, 0, -8);

// ---------- input ----------
const cv = $('c');
cv.addEventListener('pointerdown', (e) => {
  audioInit();
  if (mode === 'village') { pickPad(e); return; }
  if (mode !== 'play') return;
  input.down = true; input.lastX = e.clientX; input.id = e.pointerId;
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  if (!S.tut) { S.tut = 1; save(); $('hint').style.display = 'none'; design('tutorial:step:1'); fbEvent('tutorial_begin'); }
});
cv.addEventListener('pointermove', (e) => {
  if (!input.down || mode !== 'play' || !sim) return;
  const dx = e.clientX - input.lastX; input.lastX = e.clientX;
  sim.cx += dx * (HALF * 2 * 1.25) / Math.min(vw, 520);
});
const up = () => { input.down = false; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
window.addEventListener('keydown', (e) => {
  if (mode !== 'play' || !sim) return;
  if (e.key === 'ArrowLeft') sim.cx -= 0.8; if (e.key === 'ArrowRight') sim.cx += 0.8; if (e.key === ' ') input.down = true;
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') input.down = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
document.addEventListener('contextmenu', (e) => e.preventDefault());

function pause() { if (mode !== 'play') return; mode = 'paused'; input.down = false; show('pause'); }

// ---------- UI wiring ----------
function on(id, fn) { $(id).addEventListener('click', () => { audioInit(); sfx.click(); fn(); }); }
on('play', () => startLevel(S.lv));
on('toLevels', () => { buildGrid(); show('levels'); });
on('toShop', () => { buildShop(); show('shop'); });
on('toVillage', enterVillage);
on('langBtn', () => { setLang(getLang() === 'tr' ? 'en' : 'tr'); $('langBtn').textContent = getLang().toUpperCase(); refreshCoins(); design('lang:' + getLang()); });
$('langBtn').textContent = getLang().toUpperCase(); applyDom();
on('toChamps', () => { buildChamps(); show('champs'); });
for (const t of document.querySelectorAll('.atab')) t.addEventListener('click', () => { sfx.click(); armTab = t.dataset.a; buildChamps(); });
on('toMissions', () => { buildMissions(); show('missions'); });
on('misBonus', () => { if (!S.mis.list.every(m => m.claimed) || S.mis.bonus) return; S.mis.bonus = 1; save(); passXP(30, 'daily_chest'); openChest('daily', () => { buildMissions(); show('missions'); }); });
$('chBox').addEventListener('click', () => { audioInit(); chestOpen(); });
on('chMore', () => { if (!chestState || chestState.extra) return; showRewarded('chest_more').then((ok) => { if (!ok) return; const then = chestState.then; chestState.extra = true; openChest('ad', then); chestState.extra = true; }); });
on('chDone', () => { const then = chestState && chestState.then; chestState = null; if (then) then(); else goHome(); });
on('vBuy', buyBuilding);
on('vCollect', collectMine);
on('dClaim', claimDaily);
on('mus', () => { S.music = S.music ? 0 : 1; save(); $('mus').style.opacity = S.music ? 1 : 0.45; });
$('mus').style.opacity = S.music ? 1 : 0.45;
for (const t of document.querySelectorAll('.tab:not(.atab)')) t.addEventListener('click', () => { sfx.click(); shopTab = t.dataset.t; buildShop(); });
for (const b of document.querySelectorAll('.back')) b.addEventListener('click', () => { sfx.click(); goHome(); });
on('pauseBtn', pause);
$('ult').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); audioInit(); if (sim && mode === 'play' && sim.useUlt()) { lastUlt = -1; } });
on('resume', () => { show('hud'); mode = 'play'; });
on('restart', () => startLevel(curLv));
on('quit', () => (evRun ? goEvent() : goHome()));
on('toEvent', () => { if (S.lv < EV_UNLOCK) { FXD.praise(T('Opens at level {n}', { n: EV_UNLOCK }), '#ffd23d'); return; } buildEvent(); show('event'); design('event:open'); });
on('evPlay', startEvent);
on('toPass', () => { buildPass(); show('pass'); design('pass:open'); });
on('psClaim', passClaimAll);
on('psBuy', () => { if (passPrem()) return; design('iap:pass:tap'); buyPass().then((ok) => { if (!ok) return; passEnsure(); S.pass.prem = S.pass.s; save(); design('iap:pass:buy'); FXD.confetti(); sfx.praise(4); buildPass(); }); });
on('evAd', () => { if (S.ev.ads >= AD_TICKETS_PER_DAY) return; showRewarded('event_ticket').then((ok) => { if (!ok) return; evEnsure(); S.ev.ads = Math.min(AD_TICKETS_PER_DAY, S.ev.ads + 1); save(); sfx.coin(); buildEvent(); }); });
on('evPrevB', () => { const pv = S.ev.prev; if (!pv || pv.claimed) return; const r = rankReward(pv.rank, S.lv); pv.claimed = 1; S.coins += r.coins; S.keys = Math.min(30, S.keys + r.keys); save(); trackCoins(true, r.coins, 'event', 'rank'); design('event:rank_reward', pv.rank); sfx.coin(); FXD.confetti(); buildEvent(); refreshCoins(); });
on('erAgain', () => evAfterResult(startEvent));
on('erOk', () => evAfterResult(goEvent));
on('rNext', () => { if (pend && pend.win) claim(1, () => afterWin(false)); else maybeInterstitial(curLv, true).then(() => startLevel(curLv)); });
on('rX3', () => { if (!pend || pend.claimed) return; design('reward:x3:accept'); showRewarded('x3').then((ok) => { if (ok) claim(CFG.reward_mult, () => afterWin(true)); }); });
on('rRetry', () => claim(1, () => startLevel(curLv)));
on('rHome', () => claim(1, goHome));
on('revYes', doRevive);
on('revNo', () => { clearInterval(revTimer); showLose(); });
on('dClaim2', () => showRewarded('daily_x2').then((ok) => { if (ok) claimDaily(2); }));
on('vCollect2', () => showRewarded('mine_x2').then((ok) => { if (ok) collectMine(2); }));
on('snd', () => { S.sound = S.sound ? 0 : 1; save(); $('snd').textContent = S.sound ? '🔊' : '🔇'; });
$('snd').textContent = S.sound ? '🔊' : '🔇';

function goHome() { sfx.whoosh(); FXD.transition(goHomeNow); }
function goHomeNow() {
  mode = 'menu'; clearLevel(); sim = null; applyTheme(Math.floor((S.lv - 1) / 5) % 4); show('home'); checkDaily();
}
function enterVillage() {
  mode = 'village'; clearLevel(); sim = null; applyTheme(0);
  if (S.b.mine && !S.mineT) { S.mineT = Date.now(); save(); }
  refreshVillage(); refreshMineBtn(); selPad = null;
  for (const p of pads) p.userData.pad.material.color.setHex(0xc9b48f);
  $('vPanel').style.display = 'none'; $('vHint').style.display = 'block';
  show('village');
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pickPad(e) {
  ndc.set((e.clientX / vw) * 2 - 1, -(e.clientY / vh) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(pads, true)[0];
  if (!hit) return;
  let o = hit.object; while (o && !pads.includes(o)) o = o.parent;
  if (o) { sfx.click(); $('vHint').style.display = 'none'; selectPad(o); }
}
function buyBuilding() {
  if (!selPad) return;
  const k = selPad.userData.b.k, lv = S.b[k];
  if (lv >= 5 || S.coins < BCOST[lv]) return;
  if (k === 'mine') { S.coins += mineStored(); S.mineT = Date.now(); }
  S.coins -= BCOST[lv]; S.b[k] = lv + 1; save(); trackCoins(false, BCOST[lv], 'building', k + '_' + (lv + 1));
  refreshVillage(); selectPad(selPad); refreshCoins(); refreshMineBtn(); sfx.coin(); vib(30);
  const p = selPad.position; burst(VX + p.x, 2, p.z, 40, 2, 6);
}
function collectMine(mult = 1) {
  const v = mineStored() * mult; if (v < 1) return;
  S.coins += v; S.mineT = Date.now(); save(); refreshCoins(); refreshMineBtn(); sfx.coin(); trackCoins(true, v, 'mine', mult > 1 ? 'mine_x2' : 'mine');
  const p = pads[0].position; burst(VX + p.x, 2, p.z, 30, 2, 6);
}
const DAILY = [50, 75, 100, 150, 200, 300, 500];
function dayStr(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function checkDaily() {
  const today = dayStr(new Date());
  if (S.daily.last === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (S.daily.last !== dayStr(y)) S.daily.n = 0;
  const n = S.daily.n % 7;
  adEvent('offer', true, 'daily_x2');
  $('days').innerHTML = DAILY.map((c, i) => `<div class="${i < n ? 'got' : i === n ? 'today' : ''}">${T('Day {n}', { n: i + 1 })}<span class="coin"></span>${c}</div>`).join('');
  show('daily');
}
function claimDaily(mult = 1) {
  const today = dayStr(new Date()); if (S.daily.last === today) { show('home'); return; }
  const n = S.daily.n % 7; S.coins += DAILY[n] * (mult === 2 ? 2 : 1); trackCoins(true, DAILY[n] * (mult === 2 ? 2 : 1), 'daily', 'day' + (n + 1)); S.daily = { n: S.daily.n + 1, last: today }; save();
  sfx.coin(); show('home');
}

function buildGrid() {
  const g = $('grid'); g.innerHTML = '';
  const max = Math.max(S.lv + 8, 30);
  for (let n = 1; n <= max; n++) {
    const c = document.createElement('div');
    const locked = n > S.lv, st = S.stars[n] | 0;
    c.className = 'card' + (isBoss(n) ? ' boss' : '') + (locked ? ' lock' : '') + (n === S.lv ? ' cur' : '');
    c.innerHTML = `<div class="n">${locked ? '🔒' : n}</div><div class="st">${'★'.repeat(st)}<span>${'★'.repeat(3 - st)}</span></div>`;
    if (!locked) c.addEventListener('click', () => { sfx.click(); startLevel(n); });
    g.appendChild(c);
  }
  setTimeout(() => { const cur = g.querySelector('.cur'); if (cur) cur.scrollIntoView({ block: 'center' }); }, 0);
}
const UPS = [
  { k: 'rate', ic: '⚡', name: 'Fire Rate', desc: 'Launch Gumlis faster' },
  { k: 'multi', ic: '👯', name: 'Double Shot', desc: 'Chance to launch 2 at once' },
  { k: 'champ', ic: '👑', name: 'Champion', desc: 'Champion charges faster' },
  { k: 'income', ic: '💰', name: 'Income', desc: '+20% coins per level' },
];
function upCost(lv) { return Math.round(60 * Math.pow(1.75, lv) * CFG.upgrade_cost_mult); }
let shopTab = 'ups';
function buildSkins() {
  const box = $('ups'); box.innerHTML = '';
  for (const k of SKINS) {
    const own = S.owned.includes(k.id), sel = S.skin === k.id, col = '#' + k.c.toString(16).padStart(6, '0');
    const d = document.createElement('div'); d.className = 'up' + (sel ? ' sel' : '');
    d.innerHTML = `<div class="sw" style="background:radial-gradient(circle at 35% 30%,#fff8,${col} 55%)"></div><div class="tx"><b>${T(k.name)}</b><small>${T(own ? (sel ? 'Equipped' : 'Owned') : 'Gumli color')}</small></div>
      <button class="btn ${sel ? 'd' : own ? 'g' : 'o'}" ${sel || (!own && (k.ev || k.pass || S.coins < k.cost)) ? 'disabled' : ''}>${sel ? T('IN USE') : own ? T('USE') : k.ev ? '🏆' : k.pass ? '🎫' : `<span class="coin"></span>${fmt(k.cost)}`}</button>`;
    if (k.ev && !own) d.querySelector('small').textContent = T('Weekly Cup crown prize');
    if (k.pass && !own) d.querySelector('small').textContent = T('Gumli Pass reward');
    d.querySelector('button').addEventListener('click', () => {
      if (!S.owned.includes(k.id)) { if (k.ev || k.pass) return; if (S.coins < k.cost) return; S.coins -= k.cost; S.owned.push(k.id); sfx.coin(); trackCoins(false, k.cost, 'skin', k.id); design('skin:buy:' + k.id); }
      S.skin = k.id; save(); applySkin(); buildShop(); refreshCoins();
    });
    box.appendChild(d);
  }
}
function buildShop() {
  for (const t of document.querySelectorAll('.tab:not(.atab)')) t.classList.toggle('on', t.dataset.t === shopTab);
  if (shopTab === 'skins') return buildSkins();
  const box = $('ups'); box.innerHTML = '';
  const na = document.createElement('div'); na.className = 'up';
  const naBtn = S.noAds ? `<button class="btn d" disabled>✓</button>` : IAP.available ? `<button class="btn g" data-a="buy">${IAP.price || 'BUY'}</button>` : `<button class="btn d" disabled style="font-size:11px">${T('Available in the Android app')}</button>`;
  na.innerHTML = `<div class="ic">🚫</div><div class="tx"><b>${T(S.noAds ? 'Ads removed ✓' : 'Remove Ads')}</b><small>${T('No more ads between levels. Bonus videos stay optional.')}</small>${IAP.native && !S.noAds ? `<small><a href="#" data-a="restore" style="color:#ffd23d">${T('Restore purchases')}</a></small>` : ''}</div>${naBtn}`;
  const bb = na.querySelector('[data-a=buy]'); if (bb) bb.addEventListener('click', () => { sfx.click(); design('iap:noads:tap'); buyNoAds().then((ok) => { if (ok) { grantNoAds('buy'); } }); });
  const rb = na.querySelector('[data-a=restore]'); if (rb) rb.addEventListener('click', (e) => { e.preventDefault(); restoreNoAds().then((ok) => { if (ok) grantNoAds('restore'); }); });
  box.appendChild(na);
  const wait = Math.max(0, CFG.free_coins_cd_min * 60 - (Date.now() - S.freeT) / 1000), gift = 100 + S.lv * 15;
  if (wait <= 0) adEvent('offer', true, 'free_coins');
  const fr = document.createElement('div'); fr.className = 'up';
  fr.innerHTML = `<div class="ic">🎁</div><div class="tx"><b>${T('Free coins')}</b><small>${wait > 0 ? T('Ready in {n} min', { n: Math.ceil(wait / 60) }) : T('Watch a short video')}</small></div><button class="btn ad" ${wait > 0 ? 'disabled' : ''}>🎬 <span class="coin"></span>${fmt(gift)}</button>`;
  fr.querySelector('button').addEventListener('click', () => showRewarded('free_coins').then((ok) => { if (!ok) return; trackCoins(true, gift, 'reward', 'free_coins'); S.coins += gift; S.freeT = Date.now(); save(); sfx.coin(); buildShop(); refreshCoins(); }));
  box.appendChild(fr);
  for (const u of UPS) {
    const lv = S.up[u.k], maxed = lv >= 10, cost = upCost(lv);
    const d = document.createElement('div'); d.className = 'up';
    d.innerHTML = `<div class="ic">${u.ic}</div><div class="tx"><b>${T(u.name)}</b><small>${T(u.desc)}</small><div class="lvbar">${Array.from({ length: 10 }, (_, i) => `<i class="${i < lv ? 'f' : ''}"></i>`).join('')}</div></div>
      <button class="btn ${maxed ? 'd' : 'o'}" ${maxed || S.coins < cost ? 'disabled' : ''}>${maxed ? T('MAX') : `<span class="coin"></span>${fmt(cost)}`}</button>`;
    d.querySelector('button').addEventListener('click', () => {
      if (S.up[u.k] >= 10 || S.coins < upCost(S.up[u.k])) return;
      const c = upCost(S.up[u.k]); S.coins -= c; S.up[u.k]++; save(); sfx.coin(); buildShop(); refreshCoins();
      trackCoins(false, c, 'upgrade', u.k + '_' + S.up[u.k]); design('upgrade:' + u.k + ':' + S.up[u.k]);
    });
    box.appendChild(d);
  }
}


// ---------- skins ----------
const SKINS = [
  { id: 'mint', name: 'Mint', c: 0x34e3b0, cost: 0 },
  { id: 'bubble', name: 'Bubblegum', c: 0xff7fc8, cost: 400 },
  { id: 'lemon', name: 'Lemon', c: 0xffe04d, cost: 900 },
  { id: 'sky', name: 'Sky', c: 0x4cc3ff, cost: 1600 },
  { id: 'lava', name: 'Lava', c: 0xff6a2b, cost: 2800 },
  { id: 'snow', name: 'Snowball', c: 0xf2f6ff, cost: 4000 },
  { id: 'gold', name: 'Golden', c: 0xffc21f, cost: 6000 },
  { id: 'trophy', name: 'Trophy', c: 0xb46bff, cost: 0, ev: 1 }, // Weekly Cup crown prize only
  { id: 'neon', name: 'Neon', c: 0x39ff6a, cost: 0, pass: 1 }, // Gumli Pass premium
  { id: 'royal', name: 'Royal', c: 0x5b3dff, cost: 0, pass: 1 },
];
function applySkin() {
  const sk = SKINS.find(k => k.id === S.skin) || SKINS[0];
  document.documentElement.style.setProperty('--skin', '#' + sk.c.toString(16).padStart(6, '0'));
  const cc = new THREE.Color(sk.c); skinRGB[0] = cc.r; skinRGB[1] = cc.g; skinRGB[2] = cc.b;
  pBody.material.color.setHex(sk.c); giantMat.color.setHex(sk.c); footMat.color.setHex(sk.c).multiplyScalar(0.72); cannon.userData.mint.color.setHex(sk.c);
  FXC[0] = [((sk.c >> 16) & 255) / 255, ((sk.c >> 8) & 255) / 255, (sk.c & 255) / 255];
}
applySkin();

// ---------- village (base building) ----------
const VX = 140;
const BLD = [
  { k: 'mine', name: 'Gold Mine', ic: '⛏️', pos: [-4.6, -4.2], desc: (l) => T('Makes {n} coins per hour (stores up to 8 h)', { n: MINE[l] }) },
  { k: 'hall', name: 'Champion Hall', ic: '👑', pos: [4.6, -4.2], desc: (l) => T('Champions are {n}% stronger', { n: 25 * l }) },
  { k: 'barracks', name: 'Barracks', ic: '🏕️', pos: [-4.6, 4.4], desc: (l) => T('{n} free Gumlis rush out at the start', { n: 12 * l }) },
  { k: 'wall', name: 'Shield Wall', ic: '🛡️', pos: [4.6, 4.4], desc: (l) => T('Blocks the first {n} Grumplings that reach your line', { n: 3 * l }) },
];
const MINE = [0, 30, 70, 130, 220, 350];
const BCOST = [150, 400, 900, 2000, 4500];
const village = new THREE.Group(); village.position.set(VX, 0, 0); scene.add(village);
{
  const island = new THREE.Mesh(new THREE.CylinderGeometry(13, 11, 2.4, 40), lam(0x78c95f)); island.position.y = -1.2; village.add(island);
  const dirt = new THREE.Mesh(new THREE.CylinderGeometry(13.05, 11.05, 1.4, 40, 1, true), lam(0x9a6a45)); dirt.position.y = -1.7; village.add(dirt);
  const path = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 20), lam(0xf1e2c4)); path.position.y = 0.02; village.add(path);
  const path2 = new THREE.Mesh(new THREE.BoxGeometry(18, 0.05, 2.2), lam(0xf1e2c4)); path2.position.y = 0.03; village.add(path2);
  // big Gumli statue in the middle
  const st = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.8, 16), lam(0xd9d2e8)); ped.position.y = 0.4; st.add(ped);
  const bod = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 16), cannon.userData.mint); bod.scale.set(1, 1.15, 1); bod.position.y = 2; st.add(bod);
  for (const x of [-0.38, 0.38]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), lam(0x1c1030)); e.position.set(x, 2.25, 0.98); st.add(e); }
  const spr = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 8), lam(0x2fae4f)); spr.position.set(0, 3.4, 0); spr.rotation.z = 0.3; st.add(spr);
  village.add(st); village.userData.statue = st;
  const tg = new THREE.IcosahedronGeometry(1.2, 0), tm = lam(0x3f9e4a, { flatShading: true });
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.3, t = new THREE.Mesh(tg, tm); t.position.set(Math.cos(a) * 11, 1, Math.sin(a) * 11 - 0.5); t.scale.setScalar(0.8 + (i % 3) * 0.2); village.add(t); }
}
const pads = [];
for (const b of BLD) {
  const g = new THREE.Group(); g.position.set(b.pos[0], 0, b.pos[1]);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 5.2), lam(0xc9b48f)); pad.position.y = 0.12; g.add(pad);
  const L = label(256, 128, 1.6); L.sp.position.set(0, 1.4, 0); g.add(L.sp);
  const model = new THREE.Group(); g.add(model);
  g.userData = { b, pad, L, model, lv: -1 };
  village.add(g); pads.push(g);
}
function mk(geo, col, x, y, z, o = {}) { const m = new THREE.Mesh(geo, lam(col, o)); m.position.set(x, y, z); return m; }
function buildModel(g) {
  const { b, model } = g.userData; const lv = S.b[b.k];
  for (const c of [...model.children]) { model.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
  g.userData.lv = lv;
  if (lv <= 0) { g.userData.L.sp.visible = true; drawText(g.userData.L, '+ ' + BCOST[0], '#ffd23d', '#1c1030'); return; }
  g.userData.L.sp.visible = false;
  const s = 0.95 + lv * 0.08;
  if (b.k === 'mine') {
    model.add(mk(new THREE.ConeGeometry(2, 2.6, 6), 0x8a7a6a, 0, 1.3, -0.6, { flatShading: true }));
    model.add(mk(new THREE.BoxGeometry(1.1, 1.3, 0.4), 0x1c1030, 0, 0.7, 1.05));
    for (let i = 0; i < lv + 1; i++) model.add(mk(new THREE.OctahedronGeometry(0.35), 0xffd23d, -1.4 + i * 0.6, 0.35, 1.6, { emissive: 0xffa000, emissiveIntensity: 0.3 }));
    model.add(mk(new THREE.BoxGeometry(1.2, 0.6, 0.8), 0x8a5a3c, 1.5, 0.45, 1.4));
  } else if (b.k === 'hall') {
    model.add(mk(new THREE.BoxGeometry(3.2, 2.4, 2.6), 0xf4f0ff, 0, 1.2, 0));
    { const m_ = mk(new THREE.ConeGeometry(2.4, 1.8, 4), 0x2fe0aa, 0, 3.3, 0); m_.rotation.y = Math.PI / 4; model.add(m_); }
    model.add(mk(new THREE.CylinderGeometry(0.5, 0.42, 0.45, 6, 1, true), 0xffd23d, 0, 4.4, 0, { side: THREE.DoubleSide }));
    model.add(mk(new THREE.BoxGeometry(0.9, 1.3, 0.1), 0x1c1030, 0, 0.65, 1.31));
  } else if (b.k === 'barracks') {
    for (const x of [-1, 1]) { { const m_ = mk(new THREE.ConeGeometry(1.3, 2.2, 4), x < 0 ? 0xff7fc8 : 0x4cc3ff, x * 1.1, 1.1, 0); m_.rotation.y = Math.PI / 4; model.add(m_); } }
    model.add(mk(new THREE.CylinderGeometry(0.06, 0.06, 3), 0x8a5a3c, 0, 1.5, -1.6));
    model.add(mk(new THREE.BoxGeometry(1, 0.6, 0.05), 0x2fe0aa, 0.5, 2.7, -1.6));
  } else {
    for (let i = -2; i <= 2; i++) { model.add(mk(new THREE.BoxGeometry(0.95, 1.6, 1), 0xb8b0c8, i * 0.95, 0.8, 0.6)); if (i % 2 === 0) model.add(mk(new THREE.BoxGeometry(0.6, 0.5, 1), 0xb8b0c8, i * 0.95, 1.85, 0.6)); }
    { const m_ = mk(new THREE.CylinderGeometry(0.8, 0.8, 0.15, 6), 0x4cc3ff, 0, 1.2, 1.15, { emissive: 0x2288ff, emissiveIntensity: 0.4 }); m_.rotation.x = Math.PI / 2; model.add(m_); }
  }
  model.scale.setScalar(s);
}
function refreshVillage() { for (const g of pads) if (g.userData.lv !== S.b[g.userData.b.k]) buildModel(g); }
refreshVillage();
function mineStored() {
  const lv = S.b.mine; if (!lv) return 0;
  const hrs = Math.min(8, Math.max(0, (Date.now() - (S.mineT || Date.now())) / 3600000));
  return Math.floor(hrs * MINE[lv]);
}
let selPad = null;
function selectPad(g) {
  selPad = g; const b = g.userData.b, lv = S.b[b.k];
  $('vName').textContent = `${b.ic} ${T(b.name)}` + (lv ? '  ·  ' + T('Lv {n}', { n: lv }) : '');
  $('vDesc').textContent = lv ? b.desc(lv) : T('Not built yet. ') + b.desc(1);
  const btn = $('vBuy');
  if (lv >= 5) { btn.innerHTML = T('MAX LEVEL'); btn.disabled = true; btn.className = 'btn d'; }
  else { const c = BCOST[lv]; btn.innerHTML = `${T(lv ? 'UPGRADE' : 'BUILD')} <span class="coin"></span>${fmt(c)}`; btn.disabled = S.coins < c; btn.className = 'btn o'; }
  if (lv < 5) $('vNext').textContent = T('Next: ') + b.desc(lv + 1); else $('vNext').textContent = '';
  for (const p of pads) p.userData.pad.material.color.setHex(p === g ? 0x3ff0b8 : 0xc9b48f);
  $('vPanel').style.display = 'block';
}
function refreshMineBtn() {
  const v = mineStored(), b = $('vCollect');
  b.style.display = S.b.mine ? 'flex' : 'none';
  b.innerHTML = `${T('COLLECT')} <span class="coin"></span>${fmt(v)}`; b.disabled = v < 1;
  const b2 = $('vCollect2'); b2.style.display = S.b.mine && v >= 10 ? 'block' : 'none';
}


// ---------- tips & music ----------
const TIPS = {
  1: [[4, 'Shoot through gates to multiply them!']],
  2: [[0.5, 'Bigger numbers make more Gumlis']],
  3: [[0.5, 'Big Grumplings take many hits']],
  4: [[0.5, 'Some gates move. Time your shots!']],
  5: [[0.8, 'Stop the boss before it reaches your line!']],
  6: [[0.5, 'Get stronger in the Shop and the Village']],
  7: [[0.5, 'Merge 25 Gumlis into a GIANT!']],
  8: [[0.5, '×10 or skull? Time your shot!']],
  9: [[0.5, 'Dodge the spinning blade!']],
  11: [[0.5, 'Hit the bomb Grumplings. Their blasts chain!']],
  12: [[0.5, 'The ×4 gate moves. Catch it!']],
  13: [[0.5, 'Giants grow bigger through × gates!']],
  14: [[0.5, 'Red gates eat your Gumlis. Avoid them!']],
  16: [[0.5, 'Two blades! Watch the timing.']],
  17: [[0.5, 'Take the ×4, then dodge the ÷2!']],
  18: [[0.5, 'Follow the moving gates!']],
  19: [[0.5, 'Fast Grumplings! Keep shooting.']],
  21: [[0.5, 'Bombs + a Giant = huge chain!']],
  22: [[0.5, 'Zigzag: left, right, left!']],
  23: [[0.5, 'Stack all the multipliers!']],
  24: [[0.5, 'Two roulettes. Feeling lucky?']],
  26: [[0.5, 'Catch the fast ×4 and skip the red gate!']],
  27: [[0.5, 'Grow a GIANT and smash through!']],
  28: [[0.5, 'Blade storm! Stay in the gaps.']],
  29: [[0.5, 'Everything at once. You can do it!']],
};
let tipIdx = 0, tipOff = 0;
function tips() {
  const list = TIPS[curLv]; const el = $('tip');
  if (tipOff && sim.t > tipOff) { el.classList.remove('on'); tipOff = 0; }
  if (!list || tipIdx >= list.length || sim.t < list[tipIdx][0]) return;
  el.textContent = T(list[tipIdx][1]); el.classList.add('on'); tipOff = sim.t + 4; tipIdx++;
}
function music() {
  const want = S.music && ac && ac.state === 'running' && SND.music && !document.hidden;
  if (want && !musSrc) {
    try {
      musSrc = ac.createBufferSource(); musSrc.buffer = SND.music; musSrc.loop = true;
      musSrc.loopStart = 0; musSrc.loopEnd = Math.min(SND.music.duration, 32);
      musSrc.connect(musGain); musGain.gain.setValueAtTime(0, ac.currentTime); musGain.gain.linearRampToValueAtTime(0.38, ac.currentTime + 1.2);
      musSrc.start();
    } catch (e) { musSrc = null; }
  } else if (!want && musSrc) { try { musSrc.stop(); } catch (e) { /* ignore */ } musSrc = null; }
}
setInterval(music, 300);
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });


// ---------- champions, chests, missions, regions ----------
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
function champCss(c) { return `background:radial-gradient(circle at 35% 30%,#fff9,${hex(c.color)} 55%);--acc:${hex((CH_STYLE[c.id] || CH_STYLE.crown)[1])}`; }
let armTab = 'champs';
function buildChamps() {
  const g = $('cgrid'); g.innerHTML = '';
  for (const t of document.querySelectorAll('.atab')) t.classList.toggle('on', t.dataset.a === armTab);
  const isCan = armTab === 'cans', isMob = armTab === 'mobs', LIST = isCan ? CANNONS : isMob ? MOBS : CHAMPS;
  for (const c of LIST) {
    const st = stOf(c), own = !!st.own, sel = (isCan ? S.canSel : isMob ? S.mobSel : S.champSel) === c.id, maxed = st.lv >= champMaxLv;
    const need = own ? champUpShards(st.lv) : c.unlock, cost = champUpCoins(st.lv);
    const d = document.createElement('div'); d.className = 'ccard' + (sel ? ' sel' : '') + (own ? '' : ' lock');
    let btns;
    if (!own) btns = `<button class="btn ${st.sh >= c.unlock ? 'g' : 'd'}" data-a="unlock" ${st.sh >= c.unlock ? '' : 'disabled'}>${st.sh >= c.unlock ? T('UNLOCK') : '🔒 ' + st.sh + '/' + c.unlock}</button>`;
    else btns = `<button class="btn ${sel ? 'd' : 'g'}" data-a="sel" ${sel ? 'disabled' : ''}>${sel ? T(isCan || isMob ? 'EQUIPPED' : 'IN BATTLE') : T('USE')}</button>` +
      (maxed ? `<button class="btn d" disabled>${T('MAX')}</button>` : `<button class="btn o" data-a="up" ${st.sh >= need && S.coins >= cost ? '' : 'disabled'}>⬆ <span class="coin" style="display:inline-block;width:16px;height:16px;vertical-align:-2px"></span>${fmt(cost)}</button>`);
    d.innerHTML = `${cardBall(c)}<b>${T(c.name)}</b><span class="lv">${own ? T('Level {n}', { n: st.lv }) : T('Locked')}</span><small>${T(c.desc)}</small>
      <div class="gbar"><i style="width:${Math.min(100, st.sh / need * 100)}%"></i></div><span class="lv">🃏 ${st.sh}/${maxed ? '—' : need}</span>${btns}`;
    d.querySelectorAll('button[data-a]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.a; sfx.click();
      if (a === 'unlock' && st.sh >= c.unlock) { st.sh -= c.unlock; st.own = 1; if (isCan) S.canSel = c.id; else if (isMob) S.mobSel = c.id; else S.champSel = c.id; design((isCan ? 'cannon' : isMob ? 'mob' : 'champ') + ':unlock:' + c.id); FXD.confetti(); sfx.praise(2); }
      else if (a === 'sel') { if (isCan) S.canSel = c.id; else if (isMob) S.mobSel = c.id; else S.champSel = c.id; }
      else if (a === 'up' && st.sh >= need && S.coins >= cost) { st.sh -= need; S.coins -= cost; st.lv++; trackCoins(false, cost, isCan ? 'cannon' : isMob ? 'mob' : 'champion', c.id + '_' + st.lv); design((isCan ? 'cannon' : isMob ? 'mob' : 'champ') + ':up:' + c.id + ':' + st.lv); sfx.coin(); }
      save(); buildChamps(); refreshCoins();
    }));
    g.appendChild(d);
  }
}
function champReady() { return CHAMPS.concat(CANNONS, MOBS).some(c => { const st = stOf(c); return st.own ? st.lv < champMaxLv && st.sh >= champUpShards(st.lv) && S.coins >= champUpCoins(st.lv) : st.sh >= c.unlock; }); }
// shards go to the champion or cannon closest to unlocking / upgrading
function stOf(c) { return CANNONS.includes(c) ? S.cans[c.id] : MOBS.includes(c) ? S.mobs[c.id] : S.champs[c.id]; }
function shardTarget() {
  const all = CHAMPS.concat(CANNONS, MOBS), locked = all.filter(c => !stOf(c).own);
  if (locked.length) return locked.sort((a, b) => (a.unlock - stOf(a).sh) - (b.unlock - stOf(b).sh))[0];
  return all.filter(c => stOf(c).lv < champMaxLv).sort((a, b) => stOf(a).lv - stOf(b).lv)[0] || CHAMPS[0];
}
function cardBall(c) { if (MOBS.includes(c)) return `<div class="cball mob ${c.id}" style="background:radial-gradient(circle at 35% 30%,#fff9,${hex(SKINS.find(k => k.id === S.skin).c)} 55%);--acc:${hex(c.color)}"></div>`;
  return CANNONS.includes(c) ? `<div class="cball can ${c.id}" style="background:radial-gradient(circle at 35% 30%,#fff9,${hex(c.color)} 55%);--brl:${c.id === 'classic' ? '#ffffff' : hex(c.color)}"></div>` : `<div class="cball" style="${champCss(c)}"></div>`; }
let chestState = null;
function openChest(kind, then) {
  const r = chestRewards(S.lv), tgt = shardTarget();
  chestState = { kind, then, r, tgt, opened: false, extra: false };
  $('chTitle').textContent = T(kind === 'daily' ? 'DAILY CHEST!' : kind === 'ad' ? 'BONUS CHEST!' : kind === 'event' ? 'CUP CHEST!' : kind === 'pass' ? 'PASS CHEST!' : 'CHEST!');
  $('chBox').className = 'chestbox shake'; $('chHint').style.display = 'block'; $('chRew').innerHTML = '';
  $('chMore').style.display = 'none'; $('chDone').style.display = 'none';
  show('chest'); play('whoosh', 0.6); design('chest:' + kind);
}
function chestOpen() {
  if (!chestState || chestState.opened) return;
  chestState.opened = true; const { r, tgt } = chestState;
  $('chBox').className = 'chestbox open'; $('chHint').style.display = 'none'; sfx.boomS(); sfx.praise(3); vib([30, 30, 60]);
  S.coins += r.coins; stOf(tgt).sh += r.shards; save(); trackCoins(true, r.coins, 'chest', chestState.kind);
  $('chRew').innerHTML = `<div class="rw"><div class="coin" style="width:44px;height:44px"></div>+${r.coins}</div><div class="rw" style="animation-delay:.25s">${cardBall(tgt)}🃏 +${r.shards}<small style="font-size:12px">${T(tgt.name)}</small></div>`;
  setTimeout(() => { FXD.confetti(); $('chDone').style.display = 'block'; if (!chestState.extra && chestState.kind !== 'ad') { $('chMore').style.display = 'block'; adEvent('offer', true, 'chest_more'); } }, 600);
  refreshCoins();
}
function missionsEnsure() {
  const today = dayStr(new Date());
  if (S.mis.day !== today || !S.mis.list.length) { S.mis = { day: today, list: makeMissions(today, S.lv), bonus: 0 }; save(); }
}
function missionsUpdate(st) {
  missionsEnsure(); let newly = 0;
  for (const m of S.mis.list) { const was = m.done; applyMission(m, st); if (m.done && !was) newly++; }
  save(); if (newly) setTimeout(() => FXD.praise(T('MISSION DONE!'), '#3ff0b8'), 900);
}
function misClaimable() { missionsEnsure(); return S.mis.list.filter(m => m.done && !m.claimed).length + (S.mis.list.every(m => m.claimed) && !S.mis.bonus ? 1 : 0); }
function buildMissions() {
  missionsEnsure();
  const box = $('mlist'); box.innerHTML = '';
  for (const m of S.mis.list) {
    const d = document.createElement('div'); d.className = 'mis' + (m.claimed ? ' claimed' : '');
    d.innerHTML = `<div class="tx"><b>${T(MTEXT[m.id] || m.text, { n: m.n })}</b><div class="gbar"><i style="width:${m.prog / m.n * 100}%"></i></div><small>${m.prog}/${m.n}</small></div>
      <button class="btn ${m.done && !m.claimed ? 'g' : 'd'}" ${m.done && !m.claimed ? '' : 'disabled'}>${m.claimed ? '✓' : `<span class="coin" style="display:inline-block;width:16px;height:16px;vertical-align:-2px"></span>${m.coins} +🔑`}</button>`;
    d.querySelector('button').addEventListener('click', () => {
      if (!m.done || m.claimed) return; m.claimed = true; S.coins += m.coins; S.keys = Math.min(30, S.keys + 1); save(); passXP(20, 'mission'); sfx.coin(); trackCoins(true, m.coins, 'mission', m.id); design('mission:claim:' + m.id); buildMissions(); refreshCoins();
    });
    box.appendChild(d);
  }
  const all = S.mis.list.every(m => m.claimed), b = $('misBonus');
  b.disabled = !all || !!S.mis.bonus; b.textContent = T(S.mis.bonus ? '✓ DAILY CHEST OPENED' : all ? '🎁 OPEN DAILY CHEST' : '🎁 Finish all 3 for a chest');
  const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
  $('misReset').textContent = T('New missions in {n} h', { n: Math.ceil((mid - now) / 3600000) });
}
// ---------- Gumli Pass ----------
function passEnsure() {
  const se = seasonOf(new Date());
  if (S.pass.s !== se.id) { S.pass = { s: se.id, xp: 0, cf: 0, cp: 0, prem: S.pass.prem === se.id ? se.id : -1 }; save(); }
  return se;
}
function passTier() { return Math.min(PASS_TIERS, Math.floor(S.pass.xp / PASS_XP)); }
function passPrem() { return S.pass.prem === S.pass.s; }
function passXP(n, src) {
  passEnsure(); const before = passTier();
  S.pass.xp = Math.min(PASS_TIERS * PASS_XP, S.pass.xp + n); save();
  design('pass:xp:' + src, n);
  if (passTier() > before) setTimeout(() => FXD.praise(T('PASS TIER {n}!', { n: passTier() }), '#4cc3ff'), 1400);
}
function passClaimable() { passEnsure(); const t = passTier(); return (t - S.pass.cf) + (passPrem() ? t - S.pass.cp : 0); }
function grantReward(r, src, chests) {
  if (r.coins) { S.coins += r.coins; trackCoins(true, r.coins, 'pass', src); }
  if (r.keys) S.keys = Math.min(30, S.keys + r.keys);
  if (r.skin && !S.owned.includes(r.skin)) { S.owned.push(r.skin); design('skin:unlock:' + r.skin); }
  if (r.chest) chests.n += r.chest;
}
function openChests(n, then) { if (n <= 0) { then(); return; } openChest('pass', () => openChests(n - 1, then)); }
function passClaimAll() {
  passEnsure(); const t = passTier(), chests = { n: 0 }; let any = false;
  while (S.pass.cf < t) { S.pass.cf++; grantReward(passReward(S.pass.cf, false), 'free' + S.pass.cf, chests); any = true; }
  if (passPrem()) while (S.pass.cp < t) { S.pass.cp++; grantReward(passReward(S.pass.cp, true), 'prem' + S.pass.cp, chests); any = true; }
  if (!any) return;
  save(); sfx.coin(); FXD.confetti(); refreshCoins(); design('pass:claim', t);
  openChests(chests.n, () => { buildPass(); show('pass'); });
}
function passRewardHtml(r) {
  const out = [];
  if (r.skin) { const k = SKINS.find(x => x.id === r.skin); out.push(`<span class="psk" style="background:${skinCss(k)}"></span>${T(k.name)}`); }
  if (r.chest) out.push('🎁' + (r.chest > 1 ? '×' + r.chest : ''));
  if (r.keys) out.push('🔑×' + r.keys);
  if (r.coins) out.push(`<span class="coin" style="display:inline-block;width:15px;height:15px;vertical-align:-2px"></span>${fmt(r.coins)}`);
  return out.join(' ');
}
function buildPass() {
  const se = passEnsure(), t = passTier(), prem = passPrem();
  $('psEnds').textContent = T('Season ends in {t}', { t: fmtLeft(se.end - Date.now()) });
  $('psTier').textContent = t; const into = t >= PASS_TIERS ? PASS_XP : S.pass.xp - t * PASS_XP;
  $('psBar').style.width = (into / PASS_XP * 100) + '%'; $('psXp').textContent = t >= PASS_TIERS ? T('MAX') : into + '/' + PASS_XP + ' XP';
  const pb = $('psBuy');
  if (prem) { pb.disabled = true; pb.textContent = T('Premium active ✓'); }
  else if (IAP.native && IAP.passPrice) { pb.disabled = false; pb.textContent = T('Unlock Premium · {p}', { p: IAP.passPrice }); }
  else { pb.disabled = true; pb.textContent = T('Premium: available in the Android app'); }
  const c = passClaimable(); $('psClaim').disabled = c <= 0; $('psClaim').textContent = c > 0 ? T('CLAIM ALL ({n})', { n: c }) : T('Win levels to earn XP');
  const box = $('psList'); box.innerHTML = '';
  for (let i = 1; i <= PASS_TIERS; i++) {
    const d = document.createElement('div'), reached = i <= t;
    d.className = 'prow' + (reached ? ' on' : '') + (i === t + 1 ? ' next' : '');
    const fc = i <= S.pass.cf ? ' got' : '', pc = i <= S.pass.cp ? ' got' : '';
    d.innerHTML = `<div class="pcell free${fc}">${passRewardHtml(passReward(i, false))}</div><div class="ptier">${i}</div><div class="pcell prem${pc}${prem ? '' : ' lock'}">${prem ? '' : '🔒 '}${passRewardHtml(passReward(i, true))}</div>`;
    box.appendChild(d);
  }
  const nx = box.children[Math.max(0, t - 2)]; if (nx) setTimeout(() => nx.scrollIntoView({ block: 'start' }), 30);
}
// ---------- Weekly Cup ----------
let evHudS = -1, evHudT = -1, evRes = null;
function evEnsure() {
  const w = weekOf(new Date()), E = S.ev, today = dayKey();
  if (E.wk !== w.wk) {
    let prev = E.prev && !E.prev.claimed ? E.prev : null;
    if (E.wk >= 0 && E.runs > 0 && E.h > 0 && E.end > 0) {
      const me = league(E.wk, E.end - 1000, E.h, E.best).find(x => x.me); prev = { wk: E.wk, rank: me.rank, claimed: 0 };
    }
    S.ev = { wk: w.wk, lv: Math.max(EV_UNLOCK, S.lv), h: 0, end: w.end, best: 0, bc: 0, ms: 0, day: E.day, used: E.used, ads: E.ads, runs: 0, prev };
  }
  if (S.ev.day !== today) { S.ev.day = today; S.ev.used = 0; S.ev.ads = 0; }
  if (!S.ev.h) S.ev.h = evLevel().baseHP;
  save();
  return w;
}
function evLevel() { genLevel.scale = CFG.difficulty_mult * TIERS[tier].hp; const w = weekOf(new Date()); return eventLevel(w.wk, S.ev.lv || S.lv, w.kind); }
function evTickets() { return Math.max(0, TICKETS_PER_DAY + S.ev.ads - S.ev.used); }
function fmtBig(v) { return v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? (v / 1000).toFixed(1) + 'k' : String(v); }
function fmtLeft(ms) { const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return d > 0 ? T('{d}d {h}h', { d, h }) : T('{h}h {m}m', { h, m: m % 60 }); }
function rewardText(r) {
  const out = [];
  if (r.coins) out.push(`<span class="coin" style="display:inline-block;width:18px;height:18px;vertical-align:-3px"></span> ${fmt(r.coins)}`);
  if (r.keys) out.push('🔑 ×' + r.keys);
  if (r.chest) out.push('🎁 ' + T('Chest'));
  if (r.crown) out.push('🏆 ' + T('Trophy Gumli'));
  return out.join(' &nbsp; ');
}
function buildEvent() {
  const w = evEnsure(), E = S.ev, K = KINDS[w.kind];
  $('evIcon').textContent = K.icon; $('evName').textContent = T(K.name); $('evDesc').textContent = T(K.desc);
  $('evEnds').textContent = T('Ends in {t}', { t: fmtLeft(w.end - Date.now()) });
  $('evTk').textContent = evTickets();
  // milestones
  const ms = $('evMs'); ms.innerHTML = '';
  MILESTONES.forEach((m, i) => {
    const r = milestoneReward(m, E.lv), done = i < E.ms, d = document.createElement('div');
    d.className = 'evm' + (done ? ' done' : i === E.ms ? ' next' : '');
    d.innerHTML = `<div class="evmi">${done ? '✓' : m.k === 'coins' ? '💰' : m.k === 'keys' ? '🔑' : m.k === 'chest' ? '🎁' : '🏆'}</div><b>🏰 ${m.c}</b><small>${rewardText(r)}</small>`;
    ms.appendChild(d);
  });
  const nx = MILESTONES[E.ms];
  $('evBest').innerHTML = (E.runs ? T('Best: {s} · {c} castles', { s: '<b>' + fmtBig(E.best) + '</b>', c: E.bc }) + ' · ' : '') + (nx ? T(nx.c === 1 ? 'Next prize at 1 castle' : 'Next prize at {n} castles', { n: nx.c }) : T('All prizes won!'));
  const tk = evTickets();
  $('evPlay').innerHTML = tk > 0 ? T('PLAY') + ' · 🎟️ ' + tk : T('No tickets left today');
  $('evPlay').disabled = tk <= 0;
  const canAd = E.ads < AD_TICKETS_PER_DAY; $('evAd').style.display = canAd ? '' : 'none';
  if (canAd) { $('evAd').innerHTML = T('🎬 Watch a video: +1 ticket ({n} left)', { n: AD_TICKETS_PER_DAY - E.ads }); }
  $('evRefill').textContent = tk > 0 ? '' : T('New tickets in {t}', { t: fmtLeft(new Date(new Date().setHours(24, 0, 0, 0)) - Date.now()) });
  // last week's prize
  const pv = E.prev, pb = $('evPrev');
  if (pv && !pv.claimed) { const r = rankReward(pv.rank, S.lv); pb.style.display = 'flex'; $('evPrevT').innerHTML = T('Last week you finished #{n}!', { n: pv.rank }) + '<br><small>' + rewardText(r) + '</small>'; } else pb.style.display = 'none';
  // league
  const lb = $('evLb'); lb.innerHTML = '';
  const rows = league(E.wk, Date.now(), E.h, E.best), me = rows.find(x => x.me);
  for (const x of rows) {
    const d = document.createElement('div'); d.className = 'lbr' + (x.me ? ' me' : '') + (x.rank <= 3 ? ' top' : '');
    d.innerHTML = `<span class="lbn">${x.rank <= 3 ? ['🥇', '🥈', '🥉'][x.rank - 1] : x.rank}</span><span class="lbname">${x.me ? T('YOU') : x.name}</span><b>${x.me && !E.best ? '—' : fmtBig(x.score)}</b>`;
    lb.appendChild(d);
  }
  $('evRankNow').textContent = E.best ? T('Your rank: #{n}', { n: me.rank }) : T('Play to join the league');
}
function goEvent() { sfx.whoosh(); FXD.transition(() => { mode = 'menu'; clearLevel(); sim = null; evRun = false; applyTheme(Math.floor((S.lv - 1) / 5) % 4); buildEvent(); show('event'); }); }
function startEvent() {
  evEnsure(); if (evTickets() <= 0) return;
  S.ev.used++; save();
  const w = weekOf(new Date()), L = evLevel(); S.ev.h = L.baseHP; save();
  design('event:start:' + KINDS[w.kind].id); fbEvent('event_start');
  sfx.whoosh(); FXD.transition(() => startLevelNow(S.lv, L));
}
function evHud() {
  const sc = sim.score(), tl = Math.max(0, Math.ceil(sim.L.event.dur - sim.t));
  if (sc !== evHudS) { evHudS = sc; $('evScore').textContent = fmtBig(sc); }
  if (tl !== evHudT) { evHudT = tl; $('lvl').textContent = '⏱ ' + Math.floor(tl / 60) + ':' + String(tl % 60).padStart(2, '0'); $('lvl').classList.toggle('low', tl <= 10); if (tl <= 5 && tl > 0 && mode === 'play') play('click', 0.5, 1.8); }
  $('evCastles').textContent = '🏰 ×' + sim.castles;
}
function finishEvent() {
  if (resultShown) return; resultShown = true; mode = 'result';
  input.down = false; sim.firing = false;
  const E = S.ev, sc = sim.score(), c = sim.castles, w = weekOf(new Date());
  const before = E.best ? league(E.wk, Date.now(), E.h, E.best).find(x => x.me).rank : 0;
  const best = sc > E.best; if (best) E.best = sc; E.bc = Math.max(E.bc, c); E.runs++; passXP(12 + c * 2, 'event');
  const rew = []; let chest = false, crownSkin = false;
  while (E.ms < MILESTONES.length && MILESTONES[E.ms].c <= c) {
    const r = milestoneReward(MILESTONES[E.ms], E.lv); E.ms++; rew.push(r);
    if (r.coins) { S.coins += r.coins; trackCoins(true, r.coins, 'event', 'milestone' + E.ms); }
    if (r.keys) S.keys = Math.min(30, S.keys + r.keys);
    if (r.chest) chest = true;
    if (r.crown && !S.owned.includes('trophy')) { S.owned.push('trophy'); crownSkin = true; design('skin:unlock:trophy'); }
    design('event:milestone:' + E.ms);
  }
  const after = league(E.wk, Date.now(), E.h, E.best).find(x => x.me).rank;
  save();
  design('event:end:' + KINDS[w.kind].id, sc); design('event:castles', c);
  evRes = { sc, c, best, before, after, rew, chest, crownSkin };
  if (sim.state === 'lose') { sfx.lose(); vib([80, 60, 80]); } else { sfx.win(); vib(80); }
  setTimeout(showEventResult, sim.state === 'lose' ? 1000 : 1400);
}
function showEventResult() {
  const r = evRes; if (!r) return;
  $('erTitle').textContent = T(sim && sim.state === 'lose' ? 'THEY BROKE THROUGH!' : 'TIME!');
  countUp($('erScore'), 0, r.sc, 900);
  $('erCastles').textContent = T('🏰 {n} castles destroyed', { n: r.c });
  $('erBest').style.display = r.best ? 'block' : 'none';
  $('erRank').innerHTML = r.before && r.after < r.before ? T('League rank #{a} → #{b}', { a: r.before, b: '<b>' + r.after + '</b>' }) : T('League rank #{n}', { n: '<b>' + r.after + '</b>' });
  $('erRew').innerHTML = r.rew.length ? '<div class="ermsg t">' + T('PRIZES WON!') + '</div>' + r.rew.map(x => '<div class="erchip">' + rewardText(x) + '</div>').join('') + (r.crownSkin ? '<div class="erchip gold">' + T('New skin: Trophy Gumli!') + '</div>' : '') : '';
  const tk = evTickets();
  $('erAgain').style.display = tk > 0 ? '' : 'none'; $('erAgain').innerHTML = T('PLAY AGAIN') + ' · 🎟️ ' + tk;
  show('evres'); if (r.best || r.rew.length) FXD.confetti();
  refreshCoins();
}
function evAfterResult(next) {
  const r = evRes; evRes = null;
  if (r && r.chest) { openChest('event', next); return; }
  next();
}
function refreshHome() {
  const r = regionOf(S.lv); $('regName').textContent = '⚔️ ' + T(r.base) + (r.num ? ' ' + r.num : '');
  $('regCastles').innerHTML = Array.from({ length: 5 }, (_, i) => { const n = r.first + i, boss = i === 4; return `<i class="${n < S.lv ? 'done' : n === S.lv ? 'cur' : ''}${boss ? ' boss' : ''}">${boss ? '👹' : n < S.lv ? '✓' : n}</i>`; }).join('');
  const mc = misClaimable(); $('misBadge').textContent = mc; $('misBadge').classList.toggle('on', mc > 0);
  $('champBadge').textContent = '!'; $('champBadge').classList.toggle('on', champReady());
  const pc = passClaimable(); $('passBadge').textContent = pc; $('passBadge').classList.toggle('on', pc > 0); $('passHomeT').textContent = T('Tier {n}', { n: passTier() });
  const eb = $('toEvent'), open = S.lv >= EV_UNLOCK;
  eb.classList.toggle('locked', !open);
  if (!open) { $('evHomeT').textContent = T('Opens at level {n}', { n: EV_UNLOCK }); $('evBadge').classList.remove('on'); }
  else { const w = evEnsure(), tk = evTickets(), pv = S.ev.prev && !S.ev.prev.claimed; $('evHomeT').textContent = KINDS[w.kind].icon + ' ' + T(KINDS[w.kind].name) + ' · ' + fmtLeft(w.end - Date.now()); $('evBadge').textContent = pv ? '!' : tk; $('evBadge').classList.toggle('on', pv || tk > 0); }
}

// ---------- main loop ----------
const STEP = 1 / 60;
let manualClock = false, nextFrameT = 0, lastChamp = -1, lastUlt = -1, fpsEma = 60, lowResT = 0, highResT = 0;
let acc = 0, last = performance.now(), hpT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  // cap at ~60 fps: 90/120 Hz phones would otherwise draw up to twice as often and heat up
  if (now < nextFrameT - 2) return;
  nextFrameT = Math.max(nextFrameT + 1000 / 60, now);
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (manualClock) return;
  try { tick(dt); } catch (e) { console.error(e); errorEvent('tick: ' + (e && e.message)); }
}
function perf(dt) {
  if (TEST || !CFG.perf_auto || dt <= 0) return;
  const f = 1 / dt; fpsAcc += f; fpsN++;
  // dynamic resolution: render fewer pixels while the phone struggles, go back up when it is smooth
  fpsEma += (f - fpsEma) * 0.05;
  if (fpsEma < 45) { lowResT += dt; highResT = 0; } else if (fpsEma > 57) { highResT += dt; lowResT = 0; } else { lowResT = 0; highResT = 0; }
  if (lowResT > 1.5 && resScale > 0.62) { resScale = Math.max(0.6, resScale - 0.1); setPR(); lowResT = 0; }
  if (highResT > 5 && resScale < 1) { resScale = Math.min(1, resScale + 0.1); setPR(); highResT = 0; }
  if (!S.tier && fpsN === 240) { const a = fpsAcc / fpsN; tier = a >= 50 ? 'high' : a >= 33 ? 'mid' : 'low'; S.tier = tier; save(); applyTier(); if (sim) sim.cap = Math.min(sim.cap, TIERS[tier].cap); design('perf:tier_set:' + tier, Math.round(a)); }
  lowFpsT = f < 28 ? lowFpsT + dt : Math.max(0, lowFpsT - dt);
  if (lowFpsT > 4 && tier !== 'low') { tier = tier === 'high' ? 'mid' : 'low'; S.tier = tier; save(); applyTier(); lowFpsT = 0; if (sim) sim.cap = Math.min(sim.cap, TIERS[tier].cap); design('perf:tier_drop:' + tier); }
}
function tick(dt, draw = true) {
  popBudget = 4;
  const t = now();
  slowT -= dt; if (slowT <= 0) timeScale += (1 - timeScale) * Math.min(1, dt * 3);
  hitStopCd -= dt; jellyT.value = t;
  let sdt = dt * timeScale;
  if (hitStop > 0) { hitStop -= dt; sdt = 0; }
  if (sim && (mode === 'play' || mode === 'result' || mode === 'paused')) {
    if (mode === 'play') {
      perf(dt);
      sim.firing = input.down;
      acc += sdt;
      let k = 0;
      while (acc >= STEP && k < 6) { sim.step(STEP); acc -= STEP; k++; }
      if (k === 6) acc = 0;
      handleEvents();
      if (sim.state !== 'play') { if (sim.L.event) finishEvent(); else finish(sim.state === 'win'); }
      if (evRun && sim) evHud();
    }
    handleEvents();
    comboT -= dt; if (comboT <= 0) combo = 0;
    if (sim.state === 'win') { const P = sim.P; for (let i = 0; i < P.n; i++) { P.z[i] = Math.max(BASE_Z + 1, P.z[i] - 4 * sdt); } cheer = 1; } else cheer = 0;
    // gates
    for (let i = 0; i < gateObjs.length; i++) {
      const o = gateObjs[i], g = sim.gates[i], u = o.userData; o.position.x = g.x;
      u.flash = Math.max(0, u.flash - sdt); u.bounce = Math.max(0, u.bounce - sdt);
      u.panelMat.emissiveIntensity = 0.25 + Math.sin(t * 4 + i) * 0.08 + u.flash * 4;
      const sc = 1 + Math.sin(u.bounce * 28) * u.bounce * 0.9;
      if (u.gone) { u.gone += sdt * 3; const k2 = Math.max(0, 1 - u.gone); o.scale.set(k2, k2 * 1.3, k2); if (k2 <= 0) o.visible = false; }
      else o.scale.set(sc, sc, 1);
      if (g.op === 'M' && u.held !== g.held) { u.held = g.held; drawText(u.L, gateText(g), '#ffffff', '#3b1a73'); const k2 = g.held / g.val; u.fill.scale.y = Math.max(0.001, k2); u.fill.position.y = 0.15 + 1.7 * k2 / 2; }
      if (u.swirl) u.swirl.rotation.z = t * 4;
      if (g.op === 'R') {
        if (u.fi !== g.fi) { u.fi = g.fi; drawText(u.L, faceText(g.fi), '#ffffff', '#1c1030'); u.panelMat.color.setHex(FACE_COL[g.fi]); u.panelMat.emissive.setHex(FACE_COL[g.fi]); u.bounce = Math.max(u.bounce, 0.1); }
        for (let k = 0; k < u.bulbs.length; k++) u.bulbs[k].material.color.setHex(((k + Math.floor(t * 12)) % 3 === 0) ? 0xffd23d : 0xffffff);
      }
      u.accT -= dt;
      if (u.acc >= 5 && u.accT <= 0) { const [sx, sy] = toScreen(g.x + (Math.random() - 0.5) * g.w * 0.6, 3, g.z); FXD.float(sx, sy - Math.random() * 30, '+' + u.acc, u.acc >= 20 ? 'big' : ''); u.acc = 0; u.accT = 0.6; }
    }
    for (let i = 0; i < bladeObjs.length; i++) { const b = sim.blades[i], o = bladeObjs[i]; o.position.x = b.x; o.userData.rot.rotation.y = b.a; }
    // base / boss
    hpT -= dt; dmgT -= dt;
    if (baseObj && sim.state !== 'win') {
      if (baseObj.userData.hit) { baseObj.userData.hit = 0; CF.damage(sim.baseHP / sim.baseMax); }
      if (hpT <= 0) drawHP(hpLabel, sim.baseHP, sim.baseMax);
      if (dmgAcc > 0 && dmgT <= 0) { const [sx, sy] = toScreen((Math.random() - 0.5) * 6, 7, BASE_Z + 2); FXD.float(sx, sy, '-' + dmgAcc, 'dmg'); dmgAcc = 0; dmgT = 0.3; }
    }
    if (bossObj && sim.boss && sim.state !== 'win') {
      const b = sim.boss;
      bossObj.position.set(b.x, 0, b.z);
      const sw = Math.sin(t * 3);
      bossObj.userData.arms[0].rotation.x = sw * 0.5; bossObj.userData.arms[1].rotation.x = -sw * 0.5;
      bossObj.userData.body.scale.set(1 + b.hit, 1.05 - b.hit, 0.9 + b.hit);
      bossObj.rotation.z = Math.sin(t * 6) * 0.04;
      hpLabel.sp.position.set(b.x, 9.5, b.z);
      if (hpT <= 0) drawHP(hpLabel, b.hp, b.max);
      if (dmgAcc > 0 && dmgT <= 0) { const [sx, sy] = toScreen(b.x + (Math.random() - 0.5) * 3, 7, b.z); FXD.float(sx, sy, '-' + dmgAcc, 'dmg'); dmgAcc = 0; dmgT = 0.3; }
    }
    if (hpT <= 0) hpT = 0.05;
    // cannon
    const cu = cannon.userData; cu.recoil = Math.max(0, (cu.recoil || 0) - dt);
    cannon.position.x += (sim.cx - cannon.position.x) * Math.min(1, dt * 20);
    cannon.rotation.z = (sim.cx - cannon.position.x) * -0.08;
    cu.barrel.position.z = -1.0 + cu.recoil * 2.5;
    cannon.scale.set(1 + cu.recoil * 0.4, 1 - cu.recoil * 0.3, 1 + cu.recoil * 0.4);
    const cp = Math.min(100, Math.round(sim.champProgress() * 100)); if (cp !== lastChamp) { lastChamp = cp; $('champ').firstElementChild.style.width = cp + '%'; }
    if (sim.ultOn) { const uc = Math.round(sim.ultCharge() * 100); if (uc !== lastUlt) { lastUlt = uc; const ub = $('ult'); ub.style.setProperty('--p', uc + '%'); ub.classList.toggle('ready', uc >= 100); if (uc >= 100 && !S.tutU && mode === 'play') { S.tutU = 1; save(); const el = $('tip'); el.textContent = T('Candy Meteor is ready. Tap it!'); el.classList.add('on'); tipOff = sim.t + 4; } } }
    const sp = $('shieldPill'); if (sim.shieldMax > 0) { sp.style.display = 'flex'; $('shieldN').textContent = sim.shield; } else sp.style.display = 'none';
    // army size + praise
    const army = sim.P.n, an = $('armyN');
    if (an.textContent !== String(army)) { if (army > peakArmy + 25) { $('army').classList.add('bump'); setTimeout(() => $('army').classList.remove('bump'), 120); } an.textContent = army; }
    if (army > peakArmy) peakArmy = army;
    if (mode === 'play' && praiseLv < PRAISE.length && army >= PRAISE[praiseLv][0]) { FXD.praise(T(PRAISE[praiseLv][1]), PRAISE[praiseLv][2]); sfx.praise(praiseLv); haptic(25, 0); praiseLv++; }
    tips();
  } else {
    menuT += dt;
  }
  renderCrowds(t);
  updFX(sdt);
  updDebris(sdt);
  updDeaths(sdt);
  CF.update(sdt); meteorsUpdate(sdt); arrowsUpdate(sdt);
  updRings(dt);
  updClouds(dt);
  FXD.updConfetti(dt);
  // camera
  shake = Math.max(0, shake - dt * 1.6);
  const s = shake * shake * 1.2;
  if (mode === 'village') {
    camera.position.set(VX + Math.sin(menuT * 0.2) * 1.2, 19, 16.5); camera.lookAt(VX, 0, 1.2);
    village.userData.statue.position.y = Math.abs(Math.sin(menuT * 2)) * 0.3;
  } else if (mode === 'menu') {
    camera.position.set(Math.sin(menuT * 0.15) * 5, 17, CANNON_Z + 8); camera.lookAt(camLook);
  } else {
    let px = camBase.x, py = camBase.y, pz = camBase.z, lx = camLook.x, ly = camLook.y, lz = camLook.z;
    if (winCam > 0) {
      winCam = Math.min(1, winCam + dt * 1.2); const k = winCam * winCam * (3 - 2 * winCam);
      const tx = sim && sim.boss ? sim.boss.x : 0, tz = sim && sim.boss ? sim.boss.z : BASE_Z;
      px += (tx * 0.4 - px) * k; py += (17 - py) * k; pz += (tz + 25 - pz) * k; lx += (tx - lx) * k; ly += (3 - ly) * k; lz += (tz - lz) * k;
    }
    kick = Math.max(0, kick - dt * 4);
    camera.position.set(px + (Math.random() - 0.5) * s, py + (Math.random() - 0.5) * s - kick * 0.5, pz - kick);
    camera.lookAt(lx, ly, lz);
  }
  if (draw) renderer.render(scene, camera);
}
const t0 = performance.now();
function now() { return (performance.now() - t0) / 1000; }
applyTheme(Math.floor((S.lv - 1) / 5) % 4);
refreshCoins();
applyTier();
requestAnimationFrame(frame);
if (!TEST) checkDaily();
initAds();
const IAP = { available: false, price: '', native: !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativePurchases) };
function grantNoAds(how) { S.noAds = 1; save(); setNoAds(true); design('iap:noads:' + how); fbEvent('purchase_no_ads', { how }); sfx.praise(3); FXD.confetti(); if ($('shop').classList.contains('on')) buildShop(); }
setNoAds(!!S.noAds);
iapInit().then((r) => { Object.assign(IAP, r); if (r.owned && !S.noAds) grantNoAds('restore'); if (!r.owned && S.noAds && r.available) { /* trust local flag; Play refunds are rare */ } }); initAnalytics(); fetchRemote();
fbEvent('app_open_game', { level: S.lv, tier });
// Android back button (Capacitor app)
try {
  const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (App) App.addListener('backButton', () => {
    if (mode === 'play') pause();
    else if (mode === 'paused') { show('hud'); mode = 'play'; }
    else if (mode === 'menu' && $('home').classList.contains('on')) App.exitApp();
    else goHome();
  });
} catch (e) { /* not in the app */ }
if ('serviceWorker' in navigator && location.protocol === 'https:' && /github\.io$/.test(location.hostname)) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// test hooks (only with ?test in the URL)
if (TEST) {
  window.GR = {
    start: (n) => startLevelNow(n), event: () => { S.lv = Math.max(S.lv, EV_UNLOCK); evEnsure(); const L = evLevel(); S.ev.h = L.baseHP; startLevelNow(S.lv, L); }, evEnd: () => { if (sim) sim.t = 999; }, buildEvent: () => { buildEvent(); show('event'); }, finish: () => { if (sim) { sim.baseHP = 0; if (sim.boss) sim.boss.hp = 0; } }, refresh: () => refreshCoins(), get sim() { return sim; }, get mode() { return mode; }, S,
    tick: (dt, d) => tick(dt, d !== false),
    renderInfo: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
    setTier: (t) => { tier = t; applyTier(); },
    cam: (p, l) => { camBase.set(p[0], p[1], p[2]); camLook.set(l[0], l[1], l[2]); },
    capture: (on) => { document.body.classList.toggle('capture', !!on); manualClock = !!on; },
    caption: (html) => { $('cap').innerHTML = html; },
    evlog: () => EVLOG.splice(0),
    simT: () => (sim ? sim.t : 0),
    padXY: (i) => { const v = new THREE.Vector3(); pads[i].getWorldPosition(v); v.y = 0.5; v.project(camera); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh]; }, hold: (v) => { input.down = v; }, setX: (x) => { if (sim) sim.cx = x; },
  };
}
