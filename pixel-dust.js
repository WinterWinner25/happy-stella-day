/* Pixel dust + fluid + click pulse — 移植自参考站的鼠标交互 */
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // 创建两层 canvas：像素尘埃 + 流体光晕
  // 挂在天空卡 #card 内部、位于内容层（.deck z-index:2）之下：只在天空底色上留下拖尾，不会盖住玻璃面板里的内容
  const cv = document.createElement('canvas');
  cv.className = 'pd-canvas';
  const fl = document.createElement('canvas');
  fl.className = 'pd-fluid';
  const host = document.getElementById('card') || document.body;
  host.insertBefore(fl, host.firstChild);
  host.insertBefore(cv, host.firstChild);
  // 指针落在白色面板 / 弹层 / 导航上时不产生尘埃和点击脉冲
  const overUI = t => !!(t && t.closest && t.closest('.glass,.nav,.pager,.music-btn,.packview,.char-modal,.lightbox,.toast,.tip'));
  let ox = 0, oy = 0;

  const fx = fl.getContext('2d');
  const cx = cv.getContext('2d');
  const blobs = [], cells = new Map(), pulses = [];
  const CELL = 6, DOT = 3, LIFE = 480, SPREAD = 175, FOLLOW = .07, FS = .5;
  let raf = 0, dpr = 1, prev = 0, target = null, em = null, lastMove = 0;

  const fit = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    const r = host.getBoundingClientRect();
    ox = r.left; oy = r.top;
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    cv.width = w * dpr; cv.height = h * dpr;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    fl.width = w * FS; fl.height = h * FS;
    fl.style.width = w + 'px'; fl.style.height = h + 'px';
  };
  fit(); addEventListener('resize', fit);

  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

  const frame = t => {
    const dt = Math.min(64, t - (prev || t)); prev = t;
    if (target && em) {
      const nx = em.x + (target.x - em.x) * FOLLOW;
      const ny = em.y + (target.y - em.y) * FOLLOW;
      const d = Math.hypot(nx - em.x, ny - em.y);
      if (!muted && d > 2 && t - lastMove < 90) {
        blobs.push({ x: nx, y: ny, vx: (nx - em.x) * .9, vy: (ny - em.y) * .9, r: 90 + Math.min(80, d * 3.4), l: 1 });
      }
      em = { x: nx, y: ny };
      const n = muted ? 0 : Math.min(120, Math.round(d * 5));
      for (let i = 0; i < n; i++) {
        const sp = SPREAD * (Math.random() < .55 ? .38 : 1);
        const gx = Math.round((em.x + gauss() * sp) / CELL);
        const gy = Math.round((em.y + gauss() * sp) / CELL);
        const key = gx * 4096 + gy;
        const c = cells.get(key);
        if (c) c.l = Math.min(1, c.l + .3);
        else cells.set(key, { x: gx, y: gy, l: .45 + Math.random() * .55 });
      }
    }
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.fillStyle = 'rgb(16,54,99)';
    for (const [k, c] of cells) {
      c.l -= dt / LIFE;
      if (c.l <= 0) { cells.delete(k); continue; }
      cx.globalAlpha = c.l * .18 * (.72 + .28 * Math.sin(t * .011 + c.x * .9 + c.y * 1.3));
      cx.fillRect(c.x * CELL * dpr, c.y * CELL * dpr, DOT * dpr, DOT * dpr);
    }
    fx.clearRect(0, 0, fl.width, fl.height);
    fx.globalCompositeOperation = 'source-over';
    for (let i = blobs.length - 1; i >= 0; i--) {
      const o = blobs[i], k = dt / 16.7;
      o.x += o.vx * k; o.y += o.vy * k;
      o.vx *= Math.pow(.93, k); o.vy *= Math.pow(.93, k);
      o.r += 2 * k; o.l -= dt / 1000;
      if (o.l <= 0) { blobs.splice(i, 1); continue; }
      const sp = Math.hypot(o.vx, o.vy), ang = Math.atan2(o.vy, o.vx), str = 1 + Math.min(1.6, sp * .12);
      fx.save(); fx.translate(o.x * FS, o.y * FS); fx.rotate(ang); fx.scale(str, 1 / Math.sqrt(str));
      const pr = o.r * (1 + .07 * Math.sin(t * .009 + o.x * .02));
      const g = fx.createRadialGradient(0, 0, 0, 0, 0, pr * FS);
      g.addColorStop(0, `rgba(236,243,253,${(o.l * o.l * .2).toFixed(3)})`);
      g.addColorStop(.6, `rgba(222,233,250,${(o.l * o.l * .095).toFixed(3)})`);
      g.addColorStop(1, 'rgba(222,233,250,0)');
      fx.fillStyle = g; fx.beginPath(); fx.arc(0, 0, pr * FS, 0, Math.PI * 2); fx.fill(); fx.restore();
    }
    cx.fillStyle = 'rgb(16,54,99)';
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i], q = (t - p.t0) / 700;
      if (q >= 1) { pulses.splice(i, 1); continue; }
      const r = 6 + (1 - Math.pow(1 - q, 3)) * 90;
      const steps = Math.max(10, Math.round(2 * Math.PI * r / CELL)), seen = new Set();
      cx.globalAlpha = (1 - q) * .22;
      for (let k = 0; k < steps; k++) {
        const a = k / steps * Math.PI * 2;
        const v = Math.sin(k * 12.9898 + p.seed) * 43758.5453;
        if (v - Math.floor(v) < .25) continue;
        const gx = Math.round((p.x + Math.cos(a) * r) / CELL), gy = Math.round((p.y + Math.sin(a) * r) / CELL), key = gx * 4096 + gy;
        if (seen.has(key)) continue; seen.add(key);
        cx.fillRect(gx * CELL * dpr, gy * CELL * dpr, DOT * dpr, DOT * dpr);
      }
    }
    const moving = target && em && Math.hypot(target.x - em.x, target.y - em.y) > .5;
    raf = cells.size || blobs.length || pulses.length || moving ? requestAnimationFrame(frame) : (prev = 0);
  };

  let muted = false;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    muted = overUI(e.target);
    target = { x: e.clientX - ox, y: e.clientY - oy };
    if (!em) em = { ...target };
    lastMove = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { target = em = null; });
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button) return;
    if (overUI(e.target)) return;          // 白框里的点击不出现脉冲/尘埃，避免遮住内容
    const px = e.clientX - ox, py = e.clientY - oy;
    const t = performance.now();
    pulses.push({ x: px, y: py, t0: t, seed: Math.random() * 99 });
    blobs.push({ x: px, y: py, vx: 0, vy: 0, r: 60, l: .8 });
    for (let i = 0; i < 40; i++) {
      const sp = 40 * (Math.random() < .6 ? .5 : 1);
      const gx = Math.round((px + gauss() * sp) / CELL), gy = Math.round((py + gauss() * sp) / CELL);
      cells.set(gx * 4096 + gy, { x: gx, y: gy, l: .5 + Math.random() * .5 });
    }
    if (!raf) raf = requestAnimationFrame(frame);
  });
})();
