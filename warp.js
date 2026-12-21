/* 穿梭星尘：天空底色上的缓慢漂浮的星点；翻页 / 拆包时沿径向拉成曲速线，做出「穿过去」的感觉 */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const host = document.getElementById('card');
  if (!host) return;

  const cv = document.createElement('canvas');
  cv.className = 'warp-canvas';
  cv.setAttribute('aria-hidden', 'true');
  host.appendChild(cv);
  const cx = cv.getContext('2d');

  let W = 1, H = 1, dpr = 1, stars = [], raf = 0, mx = 0, my = 0, tmx = 0, tmy = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const BURST = 820;
  let burst = null;          // { t0, dir }

  function makeStars() {
    const n = Math.max(46, Math.min(110, Math.round(W * H / 12500)));
    stars = Array.from({ length: n }, () => ({
      x: Math.random(), y: Math.random(),
      z: rnd(.28, 1),                 // 景深：越大越快、越亮、越靠前
      r: rnd(.7, 1.5),
      tw: rnd(.7, 1.9),               // 闪烁频率
      ph: rnd(0, 6.28),
      blue: Math.random() < .32,      // 一部分星点用主题灰蓝
      drift: rnd(.5, 1.4)
    }));
  }
  function fit() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = host.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeStars();
  }
  fit();
  window.addEventListener('resize', fit);

  window.addEventListener('pointermove', e => {
    tmx = (e.clientX / window.innerWidth - .5) * 2;
    tmy = (e.clientY / window.innerHeight - .5) * 2;
  }, { passive: true });

  window.__warpBurst = dir => { burst = { t0: performance.now(), dir: dir || 1 }; };

  // 星点在「曲速进度 p」(0..1) 时的位置：从慢漂浮（p=0）平滑加速到飞出去（p=1）
  function posAt(s, p, t) {
    const cxx = W * .5, cyy = H * .5;
    const dx = s.x - .5, dy = s.y - .5;
    if (!p) {
      // 静止：缓慢左移的漂浮 + 鼠标视差
      const driftX = ((s.x - t * .000011 * s.drift * (0.4 + s.z)) % 1 + 1) % 1;
      return [driftX * W + mx * 16 * s.z, (s.y + Math.sin(t * .00022 + s.ph) * .006) * H + my * 10 * s.z];
    }
    const k = p * p * (3 - 2 * p);                       // smoothstep
    const travel = 1 + Math.pow(k, 1.6) * (0.55 + s.z * 1.9) * 2.25;
    const bias = burst ? burst.dir * .16 * k * s.z : 0;  // 向前翻时整体略向一侧拉
    return [cxx + dx * travel * W + bias * W, cyy + dy * travel * H];
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    mx += (tmx - mx) * .06; my += (tmy - my) * .06;
    cx.clearRect(0, 0, W, H);

    let p = 0, b = null;
    if (burst) {
      p = (t - burst.t0) / BURST;
      if (p >= 1) { burst = null; p = 0; }
      else b = burst;
    }

    // 曲速时中心的一点柔光
    if (p > 0) {
      const a = Math.sin(Math.min(1, p) * Math.PI) * .22;
      const g = cx.createRadialGradient(W * .5, H * .5, 0, W * .5, H * .5, Math.max(W, H) * .55);
      g.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`);
      g.addColorStop(.55, `rgba(226,236,250,${(a * .45).toFixed(3)})`);
      g.addColorStop(1, 'rgba(226,236,250,0)');
      cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    }

    cx.lineCap = 'round';
    for (const s of stars) {
      const twinkle = .55 + .45 * Math.sin(t * .0011 * s.tw + s.ph);
      if (!p) {
        const [x, y] = posAt(s, 0, t);
        const a = (.16 + .5 * s.z) * twinkle;
        cx.fillStyle = s.blue ? `rgba(93,122,168,${(a * .85).toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`;
        cx.beginPath(); cx.arc(x, y, s.r * (.6 + s.z * .7), 0, 6.2832); cx.fill();
      } else {
        const p0 = Math.max(0, p - .085);
        const [x0, y0] = posAt(s, p0, t);
        const [x1, y1] = posAt(s, p, t);
        const fade = Math.pow(1 - p, .55);
        const a = Math.min(.85, (.12 + .62 * s.z) * fade * twinkle);
        cx.strokeStyle = s.blue ? `rgba(120,150,198,${a.toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`;
        cx.lineWidth = s.r * (.7 + s.z * .9);
        cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
        if (b && p < .8) { cx.fillStyle = `rgba(255,255,255,${(a * .9).toFixed(3)})`; cx.beginPath(); cx.arc(x1, y1, s.r * .8 * (1 - p * .4), 0, 6.2832); cx.fill(); }
      }
    }
  }
  raf = requestAnimationFrame(frame);
  // 页面切到后台时省电
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!raf) raf = requestAnimationFrame(frame);
  });
})();
