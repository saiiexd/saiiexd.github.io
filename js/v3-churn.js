/* ==========================================================================
   WORLD 03 — churn. 2,768 dots = the 2,768 customers in the test month.
   Pick who gets a £10 retention offer and see the estimated 3-month result.
   REAL: the number of customers, how many each policy contacts, and the £
   result (from js/data.js, the repo's policy simulation).
   ILLUSTRATIVE: where each dot sits and which dot is which. Dots are laid out
   in a sunflower spiral, highest predicted risk in the centre.
   ========================================================================== */
(function () {
  const root = document.querySelector('.w-churn');
  if (!root || !window.DATA) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = root.querySelector('.swarm'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
  const moneyEl = root.querySelector('.money'), subEl = root.querySelector('.result .sub');
  const N = 2768;
  const pol = Object.fromEntries(window.DATA.churn.policies.map(p => [p.policy, p]));
  const POLICIES = {
    everyone: { p: pol['Contact everyone'], label: 'everyone' },
    spend:    { p: pol['Spend only'], label: 'the biggest spenders' },
    model:    { p: pol['Model: expected value'], label: 'the customers my model picks' },
    hindsight:{ p: pol['Perfect foresight (upper bound)'], label: 'perfect hindsight (impossible in practice)' },
  };

  // Deterministic random numbers so the picture is the same on every visit.
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dots = Array.from({ length: N }, (_, i) => ({ i, spend: rnd(), luck: rnd(), r: 0, a: 0, s: 0, c: 0, lit: 0, tl: 0, delay: 0 }));
  // i = risk rank (0 = highest risk, centre). Big spenders = top 1,121 by spend (unrelated to risk).
  const bySpend = [...dots].sort((a, b) => b.spend - a.spend);
  const sets = {
    everyone: new Set(dots.map(d => d.i)),
    spend: new Set(bySpend.slice(0, POLICIES.spend.p.contacted).map(d => d.i)),
    model: new Set(dots.slice(0, POLICIES.model.p.contacted).map(d => d.i)),
    // hindsight: 500 customers who would really have been saved; mostly high-risk, not exactly the model's set
    hindsight: new Set([...dots].slice(0, 1500).sort((a, b) => a.luck - b.luck).slice(0, POLICIES.hindsight.p.contacted).map(d => d.i)),
  };

  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, unit = 0, mouse = { x: -1e4, y: -1e4, on: false };
  function layout() {
    const r = box.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = W / 2; cy = H / 2;
    const R = Math.min(W, H) * 0.47;
    unit = R / Math.sqrt(N);
    const GA = Math.PI * (3 - Math.sqrt(5));            // golden angle
    dots.forEach(d => { d.r = unit * Math.sqrt(d.i + 0.5); d.a = d.i * GA; d.delay = d.r / R; });
  }

  // Animated money counter
  let shown = 0, target = 0, t0 = 0, from = 0;
  const fmt = v => (v < 0 ? '−' : v > 0 ? '+' : '') + '£' + Math.abs(Math.round(v)).toLocaleString('en-GB');

  let current = null, switchedAt = 0;
  function select(key, user) {
    if (user) autoplay = false;
    current = key; switchedAt = performance.now();
    const set = sets[key];
    dots.forEach(d => { d.tl = set.has(d.i) ? 1 : 0; });
    root.querySelectorAll('.policies button').forEach(b => b.classList.toggle('on', b.dataset.p === key));
    const P = POLICIES[key].p;
    from = shown; target = P.net_value; t0 = performance.now();
    subEl.textContent = `${P.contacted.toLocaleString('en-GB')} of ${N.toLocaleString('en-GB')} customers get the offer · estimated 3-month result`;
    if (reduce) { dots.forEach(d => { d.lit = d.tl; }); shown = target; paintMoney(); draw(); }
  }
  function paintMoney() {
    moneyEl.textContent = fmt(shown);
    moneyEl.classList.toggle('pos', shown > 0.5); moneyEl.classList.toggle('neg', shown < -0.5);
  }

  function draw(now = performance.now()) {
    ctx.clearRect(0, 0, W, H);
    const since = (now - switchedAt) / 1000, R = Math.min(W, H) * 0.47;
    const lens = Math.min(W, H) * 0.12, lens2 = lens * lens;
    const base = Math.max(1.2, unit * 0.42);
    for (const d of dots) {
      // ripple: dots switch in a wave from the centre outward
      if (!reduce && since > d.delay * 0.55) d.lit += (d.tl - d.lit) * 0.14;
      let x = cx + Math.cos(d.a) * d.r, y = cy + Math.sin(d.a) * d.r, s = base * (1 + d.lit * 0.55);
      if (mouse.on) {
        const dx = x - mouse.x, dy = y - mouse.y, q = dx * dx + dy * dy;
        if (q < lens2) { const f = 1 - q / lens2; x += dx * f * 0.35; y += dy * f * 0.35; s *= 1 + f * 1.3; }
      }
      ctx.fillStyle = d.lit > 0.5 ? `rgba(210,255,61,${0.55 + d.lit * 0.45})` : `rgba(159,179,166,${0.22 + (1 - d.lit) * 0.12})`;
      ctx.beginPath(); ctx.arc(x, y, s, 0, 6.2832); ctx.fill();
    }
    if (mouse.on) { ctx.strokeStyle = 'rgba(210,255,61,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, lens * 0.9, 0, 6.2832); ctx.stroke(); }
    // centre label
    // labels on small dark tags so they stay readable over lit dots
    ctx.font = '500 10.5px "JetBrains Mono", monospace'; ctx.textBaseline = 'middle';
    const tag = (txt, x, y, align) => {
      const w = ctx.measureText(txt).width + 14, x0 = align === 'right' ? x - w : x - w / 2;
      ctx.fillStyle = 'rgba(11,23,17,.88)'; ctx.fillRect(x0, y - 10, w, 20);
      ctx.fillStyle = '#e9f0e6'; ctx.textAlign = 'left'; ctx.fillText(txt, x0 + 7, y + 1);
    };
    tag('HIGHEST RISK', cx, cy, 'center');
    tag('LOWER RISK ↘', W - 2, H - 12, 'right');
  }

  let raf = 0, visible = false, autoplay = true, lastAuto = 0;
  const order = ['everyone', 'spend', 'model', 'hindsight'];
  function loop(now) {
    if (shown !== target) {
      const p = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - p, 3);
      shown = from + (target - from) * e; if (p === 1) shown = target; paintMoney();
    }
    if (autoplay && now - lastAuto > 3600) { lastAuto = now; select(order[(order.indexOf(current) + 1) % order.length]); }
    draw(now); raf = requestAnimationFrame(loop);
  }

  root.querySelectorAll('.policies button').forEach(b => b.addEventListener('click', () => select(b.dataset.p, true)));
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; if (reduce) draw(); });
  cv.addEventListener('pointerleave', () => { mouse.on = false; if (reduce) draw(); });
  addEventListener('resize', () => { layout(); draw(); });

  layout();
  select('everyone');
  if (reduce) { autoplay = false; draw(); return; }
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf) { lastAuto = performance.now(); raf = requestAnimationFrame(loop); }
    else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
  }, { threshold: 0.15 }).observe(box);
})();
