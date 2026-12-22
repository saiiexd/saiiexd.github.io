/* ==========================================================================
   04 — THE WALL: every public repo as a moving picture.
   Data: window.REPOS (js/repos.js). Pictures: window.VIZ[repo name] (js/viz-*.js),
   each { bg, fg, init(W,H), draw(ctx,W,H,t,state,pointer) }.
   Face of a tile = picture + title + one number + badge. Words live in the
   drawer that opens on click. The curve above is a timeline, NOT a metric.
   ========================================================================== */
(function () {
  const sec = document.querySelector('.tlog'); const R = window.REPOS, VIZ = window.VIZ || {};
  if (!sec || !R) return;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const byDate = [...R].sort((a, b) => a.date.localeCompare(b.date));
  const order = [...R.filter(r => r.kind === 'flag'), ...R.filter(r => r.kind !== 'flag').sort((a, b) => b.date.localeCompare(a.date))];
  const idx = r => byDate.indexOf(r);
  const curve = sec.querySelector('.curve'), wall = sec.querySelector('.wall'), filt = sec.querySelector('.tl-filter');
  const t = d => new Date(d + 'T00:00:00Z').getTime();
  const t0 = t('2024-05-01'), t1 = t('2027-01-01');
  const KIND = { flag: 'Flagship', research: 'Research', ml: 'ML / data', systems: 'Systems', app: 'Apps', learn: 'Coursework' };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const when = d => `${MON[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;

  // ---------- picture runner: one rAF loop, only visible canvases draw ----------
  const live = new Set();
  function frame(m, tt) { if (!m.W || m.dead) return; try { m.v.draw(m.ctx, m.W, m.H, tt, m.s, m.p); } catch (e) { console.warn('viz', m.name, e); m.dead = true; } }
  const vio = new IntersectionObserver(es => es.forEach(e => { const m = e.target._m; if (!m) return;
    m.vis = e.isIntersecting; if (m.vis) { if (!m.seen) { m.seen = true; m.t0 = performance.now(); } live.add(m); } else live.delete(m); }), { rootMargin: '80px' });
  function mount(host, r) {
    const v = VIZ[r.name]; if (!v) return null;
    const cv = document.createElement('canvas'); host.prepend(cv);
    const ctx = cv.getContext('2d');
    const m = { name: r.name, v, cv, ctx, W: 0, H: 0, s: null, t0: 0, seen: false, vis: false, p: { x: -1, y: -1, over: false } };
    m.size = () => { const b = { width: host.clientWidth, height: host.clientHeight }, d = Math.min(2, devicePixelRatio || 1); // layout size, ignores tilt/scale transforms
      if (!b.width || !b.height) return; m.W = b.width; m.H = b.height; cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      try { m.s = v.init ? v.init(m.W, m.H) : null; } catch (e) { console.warn('viz init', r.name, e); m.dead = true; }
      if (reduce) frame(m, 8); };
    m.size();
    new ResizeObserver(() => m.size()).observe(host);
    host.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); m.p.x = (e.clientX - b.left) * m.W / b.width; m.p.y = (e.clientY - b.top) * m.H / b.height; m.p.over = true; if (reduce) frame(m, 8); });
    host.addEventListener('pointerleave', () => { m.p.over = false; m.p.x = m.p.y = -1; if (reduce) frame(m, 8); });
    host._m = m; vio.observe(host);
    return m;
  }
  function loop(now) { if (!reduce) live.forEach(m => frame(m, (now - m.t0) / 1000)); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);

  // ---------- tiles ----------
  function tile(r) {
    const v = VIZ[r.name] || {}, bg = v.bg || (r.art && r.art.c) || '#111110', fg = v.fg || (r.art && r.art.fg) || '#ece8df';
    return `<article class="tile${r.span ? ' w2' : ''}" data-i="${idx(r)}" data-kind="${r.kind}" style="--bg:${bg};--fg:${fg}" tabindex="0" role="button" aria-label="${esc(r.title)}: open details" data-cursor="Open">
      <div class="pic"></div><i class="glare"></i>
      <div class="tag mono"><span>${esc(r.badge || KIND[r.kind])}</span><span>${when(r.date)}</span></div>
      <div class="cap"><h4>${esc(r.title)}</h4>${r.big ? `<b class="big">${esc(r.big)}</b>` : ''}</div>
    </article>`;
  }
  wall.innerHTML = order.map(tile).join('');
  wall.querySelectorAll('.tile').forEach(el => mount(el.querySelector('.pic'), byDate[+el.dataset.i]));

  // tilt + glare (desktop only)
  if (fine && !reduce) wall.addEventListener('pointermove', e => {
    const el = e.target.closest('.tile'); if (!el) return; const b = el.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    el.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg'); el.style.setProperty('--ry', ((x - .5) * 9).toFixed(2) + 'deg');
    el.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
  });
  wall.addEventListener('pointerout', e => { const el = e.target.closest('.tile'); if (el && !el.contains(e.relatedTarget)) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); } });

  // staggered entrance
  const tio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); tio.unobserve(e.target); } }), { threshold: .12 });
  wall.querySelectorAll('.tile').forEach((el, k) => { el.style.transitionDelay = reduce ? '0s' : `${(k % 4) * 70}ms`; tio.observe(el); });

  // ---------- drawer ----------
  const dr = document.createElement('div'); dr.className = 'drawer'; dr.setAttribute('role', 'dialog'); dr.setAttribute('aria-modal', 'true'); dr.hidden = true;
  dr.innerHTML = `<div class="dr-back" data-close></div><div class="dr-box"><div class="dr-pic"></div><div class="dr-body"></div><button class="dr-x mono" data-close aria-label="Close">Close ✕</button></div>`;
  document.body.appendChild(dr);
  let drM = null, lastFocus = null;
  function open(i) {
    const r = byDate[i]; lastFocus = document.activeElement;
    const facts = (r.facts || []).map(f => `<div><b>${esc(f.v)}</b><span>${esc(f.l)}</span></div>`).join('');
    const links = [r.world ? `<a href="${r.world}" data-close>Play the world ↓</a>` : '', r.code ? `<a href="${r.code}" target="_blank" rel="noopener">Code ↗</a>` : '', r.demo ? `<a href="${r.demo}" target="_blank" rel="noopener">Live demo ↗</a>` : '', `<a class="ask" href="mailto:saivenkat262005@gmail.com?subject=${encodeURIComponent('About your project: ' + r.title)}">Ask me about it →</a>`].join('');
    const v = VIZ[r.name] || {};
    dr.style.setProperty('--bg', v.bg || '#111110'); dr.style.setProperty('--fg', v.fg || '#ece8df');
    dr.querySelector('.dr-body').innerHTML = `<div class="mono">${esc(r.badge || KIND[r.kind])} · ${when(r.date)}</div><h3>${esc(r.title)}</h3><p>${esc(r.line)}</p>
      ${facts ? `<div class="dr-facts">${facts}</div>` : ''}<div class="dr-stack">${(r.stack || []).map(s => `<span>${esc(s)}</span>`).join('')}</div>
      ${r.note ? `<p class="dr-note">${esc(r.note)}</p>` : ''}<div class="dr-links">${links}</div>`;
    const host = dr.querySelector('.dr-pic'); host.innerHTML = '';
    if (drM) { live.delete(drM); drM = null; }
    dr.hidden = false; document.documentElement.classList.add('dr-open');
    requestAnimationFrame(() => { dr.classList.add('on');
      setTimeout(() => { drM = mount(host, r); if (drM) { drM.seen = true; drM.t0 = performance.now(); live.add(drM); }
        else if (r.img) host.innerHTML = `<img src="${r.img}" alt="${esc(r.alt || '')}">`; }, reduce ? 0 : 120);
      dr.querySelector('.dr-x').focus({ preventScroll: true }); });
    curve.querySelectorAll('.cp').forEach(c => c.classList.toggle('on', +c.dataset.i === i));
  }
  function close() { if (dr.hidden) return; dr.classList.remove('on'); document.documentElement.classList.remove('dr-open');
    if (drM) { live.delete(drM); vio.unobserve(drM.cv.parentNode); drM = null; }
    setTimeout(() => { dr.hidden = true; }, reduce ? 0 : 450); if (lastFocus) lastFocus.focus({ preventScroll: true }); }
  dr.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  addEventListener('keydown', e => { if (dr.hidden) return; if (e.key === 'Escape') close();
    if (e.key === 'Tab') { const f = [...dr.querySelectorAll('.dr-box a, .dr-box button')]; if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
  wall.addEventListener('click', e => { const el = e.target.closest('.tile'); if (el) open(+el.dataset.i); });
  wall.addEventListener('keydown', e => { const el = e.target.closest('.tile'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(+el.dataset.i); } });

  // ---------- timeline curve ----------
  function drawCurve() {
    const W = curve.clientWidth, H = curve.clientHeight, padL = 4, padB = 26;
    const x = d => padL + ((t(d) - t0) / (t1 - t0)) * (W - padL - 8);
    const yc = p => 18 + (H - padB - 32) * (1 - Math.exp(-2.6 * p));
    let path = ''; for (let k = 0; k <= 80; k++) { const p = k / 80; path += `${k ? 'L' : 'M'}${padL + p * (W - padL - 8)},${yc(p)}`; }
    const years = ['2024-07-01', '2025-01-01', '2025-07-01', '2026-01-01', '2026-07-01'];
    curve.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <line class="axis" x1="${padL}" x2="${W}" y1="${H - padB}" y2="${H - padB}"/>
      ${years.map(d => `<line class="axis" x1="${x(d)}" x2="${x(d)}" y1="${H - padB}" y2="${H - padB + 5}"/><text class="xtxt" x="${x(d)}" y="${H - 6}" text-anchor="middle">${d.slice(0, 4)}${d.slice(5, 7) === '07' ? ' · Jul' : ''}</text>`).join('')}
      <text class="ytxt" x="${padL}" y="8">↑ how much I didn't know (not measured)</text>
      <path class="line" d="${path}" pathLength="1"/></svg>` +
      byDate.map((r, i) => `<button class="cp ${r.kind === 'flag' ? 'flag' : ''}" data-i="${i}" style="left:${x(r.date)}px;--d:${300 + i * 55}ms" aria-label="${esc(r.title)}, ${when(r.date)}"><span>${esc(r.title)}</span></button>`).join('');
    const cps = [...curve.querySelectorAll('.cp')], g = Math.min(14, (W - 16) / cps.length);
    const xs = cps.map(cp => parseFloat(cp.style.left));
    for (let k = 1; k < xs.length; k++) xs[k] = Math.max(xs[k], xs[k - 1] + g);
    xs[xs.length - 1] = Math.min(xs[xs.length - 1], W - 8);
    for (let k = xs.length - 2; k >= 0; k--) xs[k] = Math.min(xs[k], xs[k + 1] - g);
    cps.forEach((cp, k) => { cp.style.left = xs[k] + 'px'; const p = (xs[k] - padL) / (W - padL - 8); cp.style.top = yc(Math.max(0, Math.min(1, p))) + 'px'; });
  }
  drawCurve();
  const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { curve.classList.add('drawn'); cio.disconnect(); } }), { threshold: .3 });
  cio.observe(curve);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawCurve, 120); });
  function flash(i) { const el = wall.querySelector(`.tile[data-i="${i}"]`); if (!el || el.style.display === 'none') return;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); el.classList.remove('ping'); void el.offsetWidth; el.classList.add('ping'); }
  curve.addEventListener('click', e => { const b = e.target.closest('.cp'); if (b) flash(+b.dataset.i); });
  wall.addEventListener('pointerover', e => { const el = e.target.closest('.tile'); if (el) curve.querySelectorAll('.cp').forEach(c => c.classList.toggle('on', c.dataset.i === el.dataset.i)); });


  // ---------- hover preview on the index rows: the project's picture follows the cursor ----------
  if (fine && !reduce) {
    const pv = document.createElement('div'); pv.className = 'pv'; document.body.appendChild(pv);
    const cache = {}; let px = 0, py = 0, qx = 0, qy = 0, on = false, cur = null;
    document.querySelectorAll('.w-row[data-viz]').forEach(row => {
      const r = R.find(x => x.name === row.dataset.viz); if (!r || !VIZ[r.name]) return;
      row.addEventListener('pointerenter', e => { qx = px = e.clientX; qy = py = e.clientY; on = true; pv.classList.add('on');
        if (cur) cur.style.display = 'none';
        if (!cache[r.name]) { const h = document.createElement('div'); h.className = 'pv-in'; pv.appendChild(h); cache[r.name] = h;
          pv.style.setProperty('--bg', VIZ[r.name].bg); requestAnimationFrame(() => { const m = mount(h, r); if (m) { m.seen = true; m.t0 = performance.now(); } }); }
        cur = cache[r.name]; cur.style.display = ''; pv.style.setProperty('--bg', VIZ[r.name].bg); });
      row.addEventListener('pointerleave', () => { on = false; pv.classList.remove('on'); });
      row.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; });
    });
    (function follow() { qx += (px - qx) * .14; qy += (py - qy) * .14; const tilt = Math.max(-12, Math.min(12, (px - qx) * .15));
      pv.style.transform = `translate3d(${qx + 28}px, ${qy - 110}px, 0) rotate(${tilt}deg)`; requestAnimationFrame(follow); })();
  }

  // ---------- filters ----------
  const kinds = ['all', ...Object.keys(KIND).filter(k => R.some(r => r.kind === k))];
  filt.innerHTML = kinds.map(k => `<button data-k="${k}" class="${k === 'all' ? 'on' : ''}">${k === 'all' ? `All ${R.length}` : `${KIND[k]} ${R.filter(r => r.kind === k).length}`}</button>`).join('');
  filt.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
    filt.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    wall.querySelectorAll('.tile').forEach(c => { const on = k === 'all' || c.dataset.kind === k; c.style.display = on ? '' : 'none'; if (on && !reduce) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } });
    curve.querySelectorAll('.cp').forEach(c => { c.style.opacity = k === 'all' || byDate[+c.dataset.i].kind === k ? 1 : .15; }); });
})();
