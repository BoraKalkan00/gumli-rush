// DOM overlay effects: floating numbers, praise words, flying coins, confetti, screen transitions.
export function createFX() {
  const layer = document.getElementById('fxl');
  const pool = [];
  for (let i = 0; i < 28; i++) {
    const d = document.createElement('div'); d.className = 'fl'; layer.appendChild(d);
    d.addEventListener('animationend', () => { d.style.display = 'none'; d.busy = false; });
    pool.push(d);
  }
  function float(x, y, text, cls = '') {
    const d = pool.find(p => !p.busy); if (!d) return;
    d.busy = true; d.textContent = text; d.className = 'fl ' + cls;
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.display = 'block';
    d.style.animation = 'none'; void d.offsetWidth; d.style.animation = '';
  }
  const pr = document.getElementById('praise');
  let prT = 0;
  function praise(text, color) {
    pr.textContent = text; pr.style.color = color || '#ffd23d';
    pr.classList.remove('on'); void pr.offsetWidth; pr.classList.add('on');
    clearTimeout(prT); prT = setTimeout(() => pr.classList.remove('on'), 1100);
  }
  function coinFly(fx, fy, target, n, onEach, onDone) {
    const r = target.getBoundingClientRect(), tx = r.left + 14, ty = r.top + r.height / 2;
    let done = 0;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div'); c.className = 'coin flyc';
      const sx = fx + (Math.random() - 0.5) * 120, sy = fy + (Math.random() - 0.5) * 80;
      c.style.left = sx + 'px'; c.style.top = sy + 'px'; document.body.appendChild(c);
      const delay = 80 + i * 45;
      c.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 0 }, { transform: 'translate(0,0) scale(1.3)', opacity: 1, offset: 0.25 }, { transform: `translate(${tx - sx}px,${ty - sy}px) scale(.8)`, opacity: 1 }],
        { duration: 750, delay, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).onfinish = () => {
        c.remove(); done++; if (onEach) onEach(done);
        target.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 160 });
        if (done === n && onDone) onDone();
      };
    }
    if (n === 0 && onDone) onDone();
  }
  // confetti on a canvas
  const cv = document.getElementById('conf'), ctx = cv.getContext('2d');
  let parts = [], confT = 0;
  function confetti() {
    cv.width = innerWidth; cv.height = innerHeight; parts = [];
    const cols = ['#3ff0b8', '#ffd23d', '#ff6bb0', '#4cc3ff', '#a06bff', '#ffffff'];
    for (let i = 0; i < 160; i++) parts.push({ x: innerWidth / 2 + (Math.random() - 0.5) * 80, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 16, vy: -8 - Math.random() * 12, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 7, c: cols[i % cols.length] });
    confT = 2.6; cv.style.display = 'block';
  }
  function updConfetti(dt) {
    if (confT <= 0) return;
    confT -= dt; ctx.clearRect(0, 0, cv.width, cv.height);
    for (const p of parts) {
      p.vy += 26 * dt; p.vx *= 0.99; p.x += p.vx * 60 * dt * 0.5; p.y += p.vy * 60 * dt * 0.5; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.globalAlpha = Math.min(1, confT); ctx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); ctx.restore();
    }
    if (confT <= 0) { ctx.clearRect(0, 0, cv.width, cv.height); cv.style.display = 'none'; }
  }
  const iris = document.getElementById('iris');
  let irisBusy = false;
  function transition(mid) {
    if (irisBusy) { mid(); return; }
    irisBusy = true;
    iris.className = 'close';
    setTimeout(() => { try { mid(); } finally { iris.className = 'open'; setTimeout(() => { iris.className = ''; irisBusy = false; }, 420); } }, 380);
  }
  return { float, praise, coinFly, confetti, updConfetti, transition };
}
