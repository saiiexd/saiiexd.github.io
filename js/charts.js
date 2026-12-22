/* ==========================================================================
   Tiny SVG chart helpers (no library). Every chart is drawn at the real pixel
   width of its box and redrawn on resize, so text never shrinks on phones.
   Marks follow the dataviz rules: bars <= 24px, 4px rounded data end, square
   at the baseline, 2px gap between touching bars, hairline grid, value at tip.
   Colours: my model = --gold-mark, baseline = --base-mark.
   ========================================================================== */
(function () {
  const css = getComputedStyle(document.documentElement);
  const GOLD = css.getPropertyValue('--gold-mark').trim() || '#b8913f';
  const BASE = css.getPropertyValue('--base-mark').trim() || '#6e6a62';
  const NS = 'http://www.w3.org/2000/svg';

  // A horizontal bar with a 4px rounded end (right side) and a square start.
  function barPath(x0, y, w, h, r = 4) {
    if (w <= 0) return '';
    r = Math.min(r, w, h / 2);
    if (w >= 0) return `M${x0},${y}H${x0 + w - r}Q${x0 + w},${y} ${x0 + w},${y + r}V${y + h - r}Q${x0 + w},${y + h} ${x0 + w - r},${y + h}H${x0}Z`;
  }
  // Same, but growing to the left (for negative values).
  function barPathLeft(x0, y, w, h, r = 4) {
    if (w <= 0) return '';
    r = Math.min(r, w, h / 2);
    return `M${x0},${y}H${x0 - w + r}Q${x0 - w},${y} ${x0 - w},${y + r}V${y + h - r}Q${x0 - w},${y + h} ${x0 - w + r},${y + h}H${x0}Z`;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Shared: wire hover tooltips onto elements with data-tip.
  function wireTips(box) {
    let tip = box.querySelector('.tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; box.appendChild(tip); }
    box.querySelectorAll('[data-tip]').forEach(el => {
      const show = () => {
        const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
        tip.innerHTML = el.dataset.tip;
        tip.style.left = (r.left - b.left + r.width / 2) + 'px';
        tip.style.top = (r.top - b.top) + 'px';
        tip.classList.add('on');
        box.classList.add('hovering');
        box.querySelectorAll(`.bar[data-k="${el.dataset.k}"]`).forEach(m => m.classList.add('on'));
      };
      const hide = () => { tip.classList.remove('on'); box.classList.remove('hovering');
        box.querySelectorAll('.bar.on').forEach(m => m.classList.remove('on')); };
      el.addEventListener('mouseenter', show); el.addEventListener('mouseleave', hide);
      el.addEventListener('focus', show); el.addEventListener('blur', hide);
    });
  }

  /* Paired bars: for each group, baseline (grey) above, my model (gold) below. */
  function paired(box, o) {
    const W = Math.max(280, box.clientWidth), labW = o.art ? 0 : Math.min(120, W * .22), valW = 64;
    const plotW = W - labW - valW, h = o.art ? 16 : 18, gap = 2, groupGap = o.art ? 22 : 26;
    const labelH = o.art ? 20 : 0;
    const gH = labelH + h * 2 + gap;
    const H = o.groups.length * gH + (o.groups.length - 1) * groupGap + 26;
    const x = v => labW + (v / o.max) * plotW;
    let s = `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria)}">`;
    // grid + axis ticks
    for (let t = 0; t <= o.max; t += o.step) {
      s += `<line class="gridl" x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 22}"/>`;
      s += `<text x="${x(t)}" y="${H - 6}" text-anchor="middle">${t}${o.unit || ''}</text>`;
    }
    o.groups.forEach((g, i) => {
      const y0 = i * (gH + groupGap);
      if (o.art) s += `<text class="lab" x="0" y="${y0 + 13}">${esc(g.label)}</text>`;
      else s += `<text class="lab" x="0" y="${y0 + h + 6}">${esc(g.label)}</text>`;
      const ya = y0 + labelH, yb = ya + h + gap, k = 'g' + i;
      s += `<path class="bar" data-k="${k}" fill="${BASE}" d="${barPath(labW, ya, x(g.a) - labW, h)}"/>`;
      s += `<path class="bar" data-k="${k}" fill="${GOLD}" d="${barPath(labW, yb, x(g.b) - labW, h)}"/>`;
      s += `<text x="${x(g.a) + 8}" y="${ya + h - 4}">${g.a.toFixed(1)}</text>`;
      s += `<text class="val" x="${x(g.b) + 8}" y="${yb + h - 4}">${g.b.toFixed(1)}</text>`;
      const tip = `<b>${esc(g.label)}</b><br>${esc(o.aLabel)}: ${g.a.toFixed(1)}${o.unit || ''}<br>${esc(o.bLabel)}: ${g.b.toFixed(1)}${o.unit || ''}`;
      s += `<rect class="hit" data-k="${k}" tabindex="0" data-tip="${esc(tip)}" x="0" y="${y0}" width="${W}" height="${gH}"/>`;
    });
    box.innerHTML = s + '</svg>';
    wireTips(box);
  }

  /* Single series of horizontal bars; the row with emph:true is gold, the rest grey. */
  function bars(box, o) {
    const W = Math.max(280, box.clientWidth), narrow = W < 520;
    const labW = narrow ? 0 : Math.min(260, W * .38), valW = 70, plotW = W - labW - valW, h = 20, rowGap = narrow ? 34 : 16;
    const rowH = (narrow ? 18 : 0) + h;
    const H = o.rows.length * rowH + (o.rows.length - 1) * rowGap + 26;
    const lo = o.min || 0, x = v => labW + ((v - lo) / (o.max - lo)) * plotW;
    let s = `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria)}">`;
    for (let t = lo; t <= o.max + 1e-9; t += o.step) {
      s += `<line class="gridl" x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 22}"/>`;
      s += `<text x="${x(t)}" y="${H - 6}" text-anchor="middle">${o.tick ? o.tick(t) : t}</text>`;
    }
    o.rows.forEach((r, i) => {
      const y0 = i * (rowH + rowGap), yb = y0 + (narrow ? 18 : 0), k = 'r' + i;
      s += `<text class="lab" x="0" y="${narrow ? y0 + 12 : yb + h - 5}">${esc(r.label)}</text>`;
      s += `<path class="bar" data-k="${k}" fill="${r.emph ? GOLD : BASE}" d="${barPath(labW, yb, x(r.value) - labW, h)}"/>`;
      s += `<text class="${r.emph ? 'val' : ''}" x="${x(r.value) + 8}" y="${yb + h - 5}">${o.fmt(r.value)}</text>`;
      s += `<rect class="hit" data-k="${k}" tabindex="0" data-tip="${esc(`<b>${esc(r.label)}</b><br>${o.fmt(r.value)}${r.note ? '<br>' + esc(r.note) : ''}`)}" x="0" y="${y0}" width="${W}" height="${rowH}"/>`;
    });
    box.innerHTML = s + '</svg>';
    wireTips(box);
  }

  /* Diverging bars around zero (profit right, loss left). */
  function diverging(box, o) {
    const W = Math.max(280, box.clientWidth), narrow = W < 560;
    const labW = narrow ? 0 : Math.min(250, W * .34), h = 20, rowGap = narrow ? 36 : 18;
    const rowH = (narrow ? 18 : 0) + h;
    const H = o.rows.length * rowH + (o.rows.length - 1) * rowGap + 26;
    const plotL = labW + 70, plotR = W - 70;
    const span = o.max - o.min, x = v => plotL + ((v - o.min) / span) * (plotR - plotL), x0 = x(0);
    let s = `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria)}">`;
    for (let t = o.min; t <= o.max + 1e-9; t += o.step) {
      s += `<line class="gridl" x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 22}"/>`;
      s += `<text x="${x(t)}" y="${H - 6}" text-anchor="middle">${o.tick(t)}</text>`;
    }
    s += `<line class="axis" x1="${x0}" x2="${x0}" y1="0" y2="${H - 22}"/>`;
    o.rows.forEach((r, i) => {
      const y0 = i * (rowH + rowGap), yb = y0 + (narrow ? 18 : 0), k = 'd' + i, w = Math.abs(x(r.value) - x0);
      s += `<text class="lab" x="${narrow ? 0 : 0}" y="${narrow ? y0 + 12 : yb + h - 5}">${esc(r.label)}</text>`;
      const d = r.value >= 0 ? barPath(x0, yb, w, h) : barPathLeft(x0, yb, w, h);
      s += `<path class="bar" data-k="${k}" fill="${r.emph ? GOLD : BASE}" d="${d}"/>`;
      const tx = r.value >= 0 ? x(r.value) + 8 : x(r.value) - 8;
      s += `<text class="${r.emph ? 'val' : ''}" text-anchor="${r.value >= 0 ? 'start' : 'end'}" x="${tx}" y="${yb + h - 5}">${o.fmt(r.value)}</text>`;
      s += `<rect class="hit" data-k="${k}" tabindex="0" data-tip="${esc(`<b>${esc(r.label)}</b><br>${o.fmt(r.value)}${r.note ? '<br>' + esc(r.note) : ''}`)}" x="0" y="${y0}" width="${W}" height="${rowH}"/>`;
    });
    box.innerHTML = s + '</svg>';
    wireTips(box);
  }

  // Draw now and on resize.
  function mount(box, fn, opts) {
    const draw = () => fn(box, opts);
    draw();
    let w = box.clientWidth;
    new ResizeObserver(() => { if (Math.abs(box.clientWidth - w) > 4) { w = box.clientWidth; draw(); } }).observe(box);
  }

  window.Charts = { paired: (b, o) => mount(b, paired, o), bars: (b, o) => mount(b, bars, o), diverging: (b, o) => mount(b, diverging, o) };
})();
