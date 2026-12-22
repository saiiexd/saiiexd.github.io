/* ==========================================================================
   HERO — "fit the particles to the name".
   Thousands of particles start as random noise and are pulled toward the
   pixels of my name, with noise that cools over time (like annealing).
   The cursor injects noise; a click re-initialises everything.
   The log shows the REAL error of this simulation: mean distance (px) between
   each particle and its target. Nothing in the log is a model metric.
   ========================================================================== */
(function () {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const cv = hero.querySelector('canvas'), ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => hero.querySelector(s);
  const out = { step: $('[data-step]'), err: $('[data-err]'), state: $('[data-state]'), n: $('[data-n]'), spark: $('.spark path') };
  const INK = '#111110', ORANGE = '#ff4f1a';

  let W = 0, H = 0, dpr = 1, P = [], step = 0, temp = 1, hist = [], mouse = { x: -1e4, y: -1e4, vx: 0, vy: 0, on: false };

  // Sample target points from my name drawn on an offscreen canvas.
  function targets() {
    const off = document.createElement('canvas'), o = off.getContext('2d');
    off.width = W; off.height = H;
    const twoLines = W < 760;
    const lines = twoLines ? ['SAI', 'VENKAT'] : ['SAI VENKAT'];
    let size = twoLines ? Math.min(W * 0.36, H * 0.26) : Math.min(W * 0.205, H * 0.42);
    o.font = `${size}px Anton, Impact, sans-serif`;
    const widest = Math.max(...lines.map(l => o.measureText(l).width));
    size *= Math.min(1, (W * 0.93) / widest);
    o.font = `${size}px Anton, Impact, sans-serif`;
    o.textAlign = 'center'; o.textBaseline = 'alphabetic'; o.fillStyle = '#000';
    const lh = size * 0.92, total = lh * lines.length;
    const top = H * (twoLines ? 0.42 : 0.47) - total / 2;
    lines.forEach((l, i) => o.fillText(l, W / 2, top + lh * (i + 1) - size * 0.08));
    const data = o.getImageData(0, 0, W, H).data;
    // Pick a grid step so we end up with roughly 4,000–6,500 particles.
    let gap = Math.max(3, Math.round(Math.sqrt((W * H) / 34000)));
    const pts = [];
    for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap) if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
    return pts;
  }

  function build(scatter = true) {
    const r = hero.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = Math.round(r.width); H = Math.round(r.height);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const T = targets();
    P = T.map(([tx, ty], i) => ({
      tx, ty,
      x: scatter ? Math.random() * W : tx, y: scatter ? Math.random() * H : ty,
      vx: 0, vy: 0,
      // a few "hard examples" in orange: they converge last
      hard: Math.random() < 0.06, k: 0.018 + Math.random() * 0.03,
    }));
    if (out.n) out.n.textContent = P.length.toLocaleString('en-GB');
    step = 0; temp = scatter ? 1 : 0; hist = [];
    if (out.state) out.state.textContent = scatter ? 'training' : 'converged';
  }

  function reinit() { // click: re-initialise weights
    P.forEach(p => { p.x = Math.random() * W; p.y = Math.random() * H; p.vx = p.vy = 0; });
    step = 0; temp = 1; hist = [];
    if (out.state) out.state.textContent = 'weights re-initialised';
  }

  function tick() {
    step++;
    temp *= 0.985;                                   // the noise cools down
    const R = Math.min(140, W * 0.11), R2 = R * R;
    let err = 0;
    for (const p of P) {
      const k = p.hard ? p.k * 0.55 : p.k;
      let ax = (p.tx - p.x) * k, ay = (p.ty - p.y) * k;
      // annealing noise
      const n = temp * (p.hard ? 5 : 3);
      ax += (Math.random() - 0.5) * n; ay += (Math.random() - 0.5) * n;
      // cursor = noise brush: push away + jitter
      if (mouse.on) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const f = (1 - d2 / R2) * 9;
          const d = Math.sqrt(d2) || 1;
          ax += (dx / d) * f + mouse.vx * 0.06 + (Math.random() - 0.5) * f;
          ay += (dy / d) * f + mouse.vy * 0.06 + (Math.random() - 0.5) * f;
        }
      }
      p.vx = (p.vx + ax) * 0.86; p.vy = (p.vy + ay) * 0.86;
      p.x += p.vx; p.y += p.vy;
      err += Math.hypot(p.tx - p.x, p.ty - p.y);
    }
    err /= P.length || 1;
    mouse.vx *= 0.8; mouse.vy *= 0.8;
    return err;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const s = W < 760 ? 1.7 : 2.1;
    ctx.fillStyle = INK;
    for (const p of P) if (!p.hard) ctx.fillRect(p.x, p.y, s, s);
    ctx.fillStyle = ORANGE;
    for (const p of P) if (p.hard) ctx.fillRect(p.x, p.y, s + .4, s + .4);
  }

  function report(err) {
    if (!out.err) return;
    hist.push(err); if (hist.length > 120) hist.shift();
    if (step % 3 === 0) {
      out.step.textContent = String(step).padStart(5, '0');
      out.err.textContent = err.toFixed(2) + ' px';
      if (err < 1.2 && temp < 0.05 && out.state.textContent !== 'converged') out.state.textContent = 'converged';
      else if (err > 6 && out.state.textContent === 'converged') out.state.textContent = 'noise added, re-fitting';
      // sparkline of the error, log scale
      const w = 330, h = 34, max = Math.log(1 + Math.max(...hist));
      out.spark.setAttribute('d', hist.map((v, i) => `${i ? 'L' : 'M'}${(i / 119) * w},${h - (Math.log(1 + v) / (max || 1)) * (h - 2) - 1}`).join(''));
    }
  }

  let raf = 0, visible = true;
  function loop() { const e = tick(); draw(); report(e); raf = requestAnimationFrame(loop); }

  hero.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (mouse.on) { mouse.vx = x - mouse.x; mouse.vy = y - mouse.y; }
    mouse.x = x; mouse.y = y; mouse.on = true;
  });
  hero.addEventListener('pointerleave', () => { mouse.on = false; });
  hero.addEventListener('click', e => { if (!e.target.closest('a, button')) reinit(); });

  // Pause when the hero is off screen.
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (reduce) return;
    if (visible && !raf) loop(); else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
  }).observe(hero);

  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(false); draw(); }, 150); });

  // Wait for the display font, otherwise the name is sampled from a fallback face.
  (document.fonts ? document.fonts.load('100px Anton') : Promise.resolve()).then(() => {
    build(!reduce);
    if (reduce) { draw(); if (out.state) out.state.textContent = 'converged (motion reduced)'; }
    else if (!raf && visible) loop();
  });
})();
