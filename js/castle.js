// Block-built Grumpling castle: loses bricks as its HP drops, then crumbles into a rubble pile with dust and a coin fountain.
// Also owns the dust-cloud and coin-spray effects.
import * as THREE from '../lib/three.module.min.js';

const B = 0.9;
function brickTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#e9e4f2'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(80,60,110,${Math.random() * 0.07})`; g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3); }
  g.strokeStyle = 'rgba(40,20,70,.55)'; g.lineWidth = 5; g.strokeRect(2, 2, 124, 124);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(6, 8); g.lineTo(120, 8); g.moveTo(8, 6); g.lineTo(8, 120); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function softTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export function createCastleFX(scene, mat) {
  // ---------- dust puffs ----------
  const dustTex = softTexture(), puffs = [];
  for (let i = 0; i < 60; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xd8cbb8, transparent: true, depthWrite: false, opacity: 0 }));
    sp.visible = false; sp.renderOrder = 6; scene.add(sp); puffs.push({ sp, life: 0, max: 1, vx: 0, vy: 0, vz: 0, s0: 1, s1: 4 });
  }
  function dust(x, y, z, size = 3, n = 6, color = 0xd8cbb8) {
    for (let k = 0; k < n; k++) {
      const p = puffs.find(q => q.life <= 0); if (!p) return;
      p.life = p.max = 0.9 + Math.random() * 0.9; p.sp.material.color.setHex(color);
      p.sp.position.set(x + (Math.random() - 0.5) * size, y + Math.random() * size * 0.4, z + (Math.random() - 0.5) * size * 0.6);
      p.vx = (Math.random() - 0.5) * 2.5; p.vy = 0.6 + Math.random() * 1.6; p.vz = (Math.random() - 0.3) * 2;
      p.s0 = size * (0.35 + Math.random() * 0.3); p.s1 = size * (1.1 + Math.random() * 0.9); p.sp.visible = true;
    }
  }
  // ---------- coin fountain ----------
  const coinG = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14); coinG.rotateX(Math.PI / 2);
  const coinMesh = new THREE.InstancedMesh(coinG, new THREE.MeshToonMaterial({ color: 0xffc21f, emissive: 0x6a4500 }), 50);
  coinMesh.count = 0; coinMesh.frustumCulled = false; scene.add(coinMesh);
  let coins = [];
  function coinFountain(x, y, z, n = 40) {
    coins = [];
    for (let i = 0; i < Math.min(50, n); i++) { const a = Math.random() * 6.28, sp = 2 + Math.random() * 5; coins.push({ x, y, z, vx: Math.cos(a) * sp, vy: 9 + Math.random() * 9, vz: Math.sin(a) * sp * 0.6 + 3, r: Math.random() * 6, life: 3 + Math.random() }); }
  }

  // ---------- castle ----------
  const bricks = brickTexture();
  const blockG = new THREE.BoxGeometry(B * 0.98, B * 0.98, B * 0.98);
  const blockMat = mat(0xffffff, { map: bricks });
  let castle = null;
  const dummy = new THREE.Object3D();

  function build(z0, palette, rise = false) {
    dispose();
    const P = palette || { wall: 0x7b5aa6, tower: 0x8e6bbd, top: 0x5b3d86, roof: 0xff6bb0, flag: 0xffd23d, eye: 0xffe14d, window: 0x241338 };
    const list = [];
    const add = (ix, iy, iz, col) => list.push({ x: ix * B, y: iy * B + B / 2, z: z0 + iz * B, col });
    const vary = (c, k) => { const cc = new THREE.Color(c); cc.offsetHSL(0, 0, (k % 3 - 1) * 0.035); return cc; };
    // front wall with a gate
    for (let ix = -8; ix <= 8; ix++) for (let iy = 0; iy < 3; iy++) for (let iz = 0; iz >= -1; iz--) {
      if (Math.abs(ix) <= 1 && iy <= 1 && iz === 0) continue;
      add(ix, iy, iz, vary(P.wall, ix * 7 + iy * 3 + iz));
    }
    for (let ix = -8; ix <= 8; ix += 2) add(ix, 3, 0, vary(P.top, ix));
    // two towers (hollow), crenellated
    for (const cx of [-6, 6]) for (let iy = 0; iy < 8; iy++) for (let ix = -1; ix <= 1; ix++) for (let iz = -4; iz <= -2; iz++) {
      if (ix === 0 && iz === -3 && iy < 7) continue;
      const win = iy === 5 && ix === 0 && iz === -2;
      add(cx + ix, iy, iz, win ? new THREE.Color(P.window) : vary(P.tower, ix + iy * 5 + iz));
    }
    for (const cx of [-6, 6]) for (const [ix, iz] of [[-1, -2], [1, -2], [-1, -4], [1, -4]]) add(cx + ix, 8, iz, vary(P.top, ix + iz));
    // keep (hollow shell) with windows and angry glowing eyes
    for (let iy = 0; iy < 7; iy++) for (let ix = -3; ix <= 3; ix++) for (let iz = -7; iz <= -3; iz++) {
      const edge = ix === -3 || ix === 3 || iz === -7 || iz === -3 || iy === 6;
      if (!edge) continue;
      const front = iz === -3;
      let col = vary(P.wall, ix * 3 + iy + iz);
      if (front && iy === 4 && (ix === -2 || ix === 2)) col = new THREE.Color(P.eye);
      else if (front && iy === 2 && Math.abs(ix) === 1) col = new THREE.Color(P.window);
      add(ix, iy, iz, col);
    }
    for (let ix = -3; ix <= 3; ix += 2) for (const iz of [-3, -7]) add(ix, 7, iz, vary(P.top, ix + iz));
    const n = list.length;
    const mesh = new THREE.InstancedMesh(blockG, blockMat, n);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    mesh.frustumCulled = false;
    const B0 = list.map((b, i) => ({ ...b, i, ox: b.x, oy: b.y, oz: b.z, st: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, ax: 0, ay: 0, az: 0, delay: 0 }));
    B0.forEach((b, i) => { mesh.setColorAt(i, b.col); dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
    scene.add(mesh);
    // roofs + flags as separate pieces
    const extras = [];
    const roofM = mat(P.roof), flagM = mat(P.flag, { side: THREE.DoubleSide }), poleM = mat(0x3b2a20);
    const addPiece = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); extras.push({ o, st: 0, vx: 0, vy: 0, vz: 0, ax: 0, az: 0, sway: Math.random() * 6 }); return o; };
    const towerRoof = new THREE.ConeGeometry(2.0, 2.8, 4);
    for (const cx of [-6, 6]) {
      addPiece(towerRoof, roofM, cx * B, 9 * B + 1.4, z0 - 3 * B, Math.PI / 4);
      addPiece(new THREE.CylinderGeometry(0.06, 0.06, 1.6), poleM, cx * B, 9 * B + 3.4, z0 - 3 * B);
      addPiece(new THREE.PlaneGeometry(1.1, 0.7), flagM, cx * B + 0.58, 9 * B + 3.85, z0 - 3 * B).userData.flag = true;
    }
    addPiece(new THREE.ConeGeometry(4.2, 3.2, 4), roofM, 0, 8 * B + 1.5, z0 - 5 * B, Math.PI / 4);
    addPiece(new THREE.CylinderGeometry(0.08, 0.08, 2.2), poleM, 0, 8 * B + 4.2, z0 - 5 * B);
    addPiece(new THREE.PlaneGeometry(1.6, 1), flagM, 0.82, 8 * B + 4.8, z0 - 5 * B).userData.flag = true;
    const door = addPiece(new THREE.BoxGeometry(2.6, 1.9, 0.2), mat(0x3b2a20), 0, 0.95, z0 + 0.3);
    // order in which bricks fall off as the castle takes damage: upper and outer first
    const order = B0.filter(b => b.oy > B).map(b => ({ b, k: b.oy + Math.random() * 2.2 + Math.abs(b.ox) * 0.05 })).sort((a, b) => b.k - a.k).map(q => q.b);
    castle = { mesh, blocks: B0, extras, order, knocked: 0, z0, cx: 0, cy: 3, cz: z0 - 3, collapsed: false, door, dirty: true, hit: 0, rise: 0, riseOff: 0 };
    if (rise) { // a new castle rises out of the ground (Weekly Cup)
      castle.rise = 0.75; castle.riseOff = 11; mesh.position.y = -11;
      for (const e of extras) e.o.position.y -= 11;
      for (let i = 0; i < 18; i++) dust((Math.random() - 0.5) * 16, 0.3, z0 - Math.random() * 6 + 1, 5, 1);
    }
    return castle;
  }
  function launch(b, power, delay = 0) {
    const dx = b.ox - castle.cx, dz = b.oz - castle.cz;
    b.st = 1; b.delay = delay;
    b.vx = dx * 0.35 * power + (Math.random() - 0.5) * 2.5 * power;
    b.vy = (1.5 + Math.random() * 4) * power;
    b.vz = (dz * 0.25 + 1.5 + Math.random() * 3) * power;
    b.ax = (Math.random() - 0.5) * 9; b.ay = (Math.random() - 0.5) * 9; b.az = (Math.random() - 0.5) * 9;
  }
  // frac = remaining HP / max HP. Up to ~45% of the castle crumbles away before the final collapse.
  function damage(frac) {
    if (!castle || castle.collapsed) return;
    const target = Math.floor((1 - Math.max(0, frac)) * castle.order.length * 0.45);
    let k = 0;
    while (castle.knocked < target && k < 6) {
      const b = castle.order[castle.knocked++]; k++;
      if (b.st !== 0) continue;
      launch(b, 0.9);
      if (Math.random() < 0.45) dust(b.ox, b.oy, b.oz, 1.6, 1);
    }
    castle.hit = 0.12;
  }
  function collapse() {
    if (!castle || castle.collapsed) return;
    castle.collapsed = true;
    for (const b of castle.blocks) if (b.st === 0) launch(b, 0.75 + Math.random() * 0.5, (1 - b.oy / 9) * 0.12 + Math.random() * 0.3);
    for (const e of castle.extras) { e.st = 1; e.vx = (Math.random() - 0.5) * 6; e.vy = 6 + Math.random() * 6; e.vz = 2 + Math.random() * 4; e.ax = (Math.random() - 0.5) * 6; e.az = (Math.random() - 0.5) * 6; }
    for (let i = 0; i < 26; i++) dust((Math.random() - 0.5) * 15, Math.random() * 5, castle.z0 - Math.random() * 6, 5, 1);
    setTimeout(() => { if (castle) { for (let i = 0; i < 14; i++) dust((Math.random() - 0.5) * 16, 0.5, castle.z0 - Math.random() * 6 + 1, 6, 1); coinFountain(0, 3, castle.z0 - 2, 45); } }, 450);
  }
  function update(dt) {
    // dust
    for (const p of puffs) {
      if (p.life <= 0) continue;
      p.life -= dt; const k = 1 - p.life / p.max;
      p.sp.position.x += p.vx * dt; p.sp.position.y += p.vy * dt; p.sp.position.z += p.vz * dt; p.vx *= 0.98; p.vy *= 0.97;
      const s = p.s0 + (p.s1 - p.s0) * (1 - Math.pow(1 - k, 2)); p.sp.scale.set(s, s, 1);
      p.sp.material.opacity = Math.min(1, k * 6) * (1 - k) * 0.85;
      if (p.life <= 0) p.sp.visible = false;
    }
    // coins
    if (coins.length) {
      let n = 0; const a = coinMesh;
      for (const c of coins) {
        c.life -= dt; if (c.life <= 0) continue;
        c.vy -= 25 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += dt * 10;
        if (c.y < 0.35) { c.y = 0.35; c.vy *= -0.45; c.vx *= 0.7; c.vz *= 0.7; }
        dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(0, c.r, 0); const s = Math.min(1, c.life * 2); dummy.scale.set(s, s, s); dummy.updateMatrix(); a.setMatrixAt(n++, dummy.matrix);
      }
      a.count = n; a.instanceMatrix.needsUpdate = true; if (!n) coins = [];
    }
    if (!castle) return;
    if (castle.rise > 0) {
      castle.rise = Math.max(0, castle.rise - dt);
      const k = 1 - castle.rise / 0.75, c1 = 1.70158, e = 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); // ease out back
      const off = 11 * (1 - e);
      castle.mesh.position.y = -off;
      for (const x of castle.extras) if (x.st === 0) x.o.position.y += castle.riseOff - off;
      castle.riseOff = off;
      if (Math.random() < 0.5) dust((Math.random() - 0.5) * 16, 0.3, castle.z0 + 0.5, 3, 1);
    }
    let moving = false;
    for (const b of castle.blocks) {
      if (b.st !== 1) continue;
      if (b.delay > 0) { b.delay -= dt; moving = true; continue; }
      b.vy -= 26 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.rx += b.ax * dt; b.ry += b.ay * dt; b.rz += b.az * dt;
      if (b.y < B / 2) {
        b.y = B / 2; b.vy *= -0.3; b.vx *= 0.55; b.vz *= 0.55; b.ax *= 0.5; b.ay *= 0.5; b.az *= 0.5;
        if (Math.abs(b.vy) < 1.2) { b.st = 2; b.rx = Math.round(b.rx / 1.5708) * 1.5708; b.rz = Math.round(b.rz / 1.5708) * 1.5708; }
      }
      dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(b.rx, b.ry, b.rz); dummy.scale.setScalar(1); dummy.updateMatrix(); castle.mesh.setMatrixAt(b.i, dummy.matrix);
      moving = true;
    }
    if (castle.hit > 0) {
      castle.hit = Math.max(0, castle.hit - dt);
      const s = 1 + castle.hit * 0.35;
      for (const b of castle.blocks) if (b.st === 0) { dummy.position.set(b.ox * s, b.oy * (2 - s), castle.z0 + (b.oz - castle.z0) * s); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); castle.mesh.setMatrixAt(b.i, dummy.matrix); }
      moving = true;
    }
    if (moving) castle.mesh.instanceMatrix.needsUpdate = true;
    for (const e of castle.extras) {
      if (e.o.userData.flag && e.st === 0) e.o.rotation.y = Math.sin(performance.now() / 300 + e.sway) * 0.35;
      if (e.st !== 1) continue;
      e.vy -= 24 * dt; e.o.position.x += e.vx * dt; e.o.position.y += e.vy * dt; e.o.position.z += e.vz * dt; e.o.rotation.x += e.ax * dt; e.o.rotation.z += e.az * dt;
      if (e.o.position.y < 0.4) { e.o.position.y = 0.4; e.vy *= -0.25; e.vx *= 0.5; e.vz *= 0.5; e.ax *= 0.4; e.az *= 0.4; if (Math.abs(e.vy) < 1) e.st = 2; }
    }
  }
  function dispose() {
    if (!castle) return;
    scene.remove(castle.mesh); castle.mesh.dispose();
    for (const e of castle.extras) { scene.remove(e.o); if (e.o.geometry) e.o.geometry.dispose(); }
    castle = null;
  }
  function clearFX() { for (const p of puffs) { p.life = 0; p.sp.visible = false; } coins = []; coinMesh.count = 0; }
  return { build, damage, collapse, update, dispose, dust, coinFountain, clearFX, get castle() { return castle; } };
}
