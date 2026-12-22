/* ==========================================================================
   WORLD 01 (receipts) and WORLD 02 (retrieval cloud).
   Everything shown as model output is REAL recorded output from the repos
   (js/data.js). Receipt lines in grey and dot positions are illustrative.
   ========================================================================== */
(function () {
  const D = window.DATA; if (!D) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const onceVisible = (el, fn) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { threshold: .3 }); o.observe(el); };

  /* ---------------- WORLD 01: receipts ---------------- */
  const ex = document.querySelector('.w-ex');
  if (ex) {
    const R = D.extraction.receipts, F = ['company', 'date', 'address', 'total'];
    const rc = ex.querySelector('.receipt-body'), scan = ex.querySelector('.scan'), json = ex.querySelector('.json'),
          score = ex.querySelector('[data-score]'), thumbs = ex.querySelector('.thumbs');
    let cur = 0, mode = 'base', touched = false, timers = [];
    thumbs.innerHTML = R.map((r, i) => {
      const loss = F.some(f => !r.ft.exact[f]);
      return `<button data-i="${i}" class="${loss ? 'loss' : ''}" aria-label="Receipt ${esc(r.id)}${loss ? ', fine-tuned model still wrong' : ''}">${esc(r.id.slice(-4))}</button>`;
    }).join('');
    const line = (w = 100) => `<div class="ln" style="width:${w}%"></div>`;
    function paintReceipt() {
      const g = R[cur].gold;
      rc.innerHTML = `<div class="co"><mark>${esc(g.company)}</mark></div><div class="ad"><mark>${esc(g.address)}</mark></div>
        ${line(70)}${line(90)}<div class="rw"><span>DATE</span><span><mark>${esc(g.date)}</mark></span></div>${line(100)}${line(84)}${line(92)}${line(60)}
        <div class="rw tot"><span>TOTAL</span><span><mark>${esc(g.total)}</mark></span></div>${line(50)}
        <div class="note">Highlighted: the labelled fields. Grey lines stand in for the OCR text, which is not republished.</div>`;
    }
    function run() {
      timers.forEach(clearTimeout); timers = [];
      const r = R[cur], p = r[mode];
      ex.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
      thumbs.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.i === cur));
      json.innerHTML = `<div class="p">{</div>` + F.map(f => `
        <div class="row" data-f="${f}"><span>&nbsp;&nbsp;<span class="k">"${f}"</span><span class="p">:</span> "${esc(p.fields[f])}"
          ${p.exact[f] ? '' : `<span class="lbl">&nbsp;&nbsp;label: "${esc(r.gold[f])}"</span>`}</span>
          <span class="${p.exact[f] ? 'ok' : 'no'}" aria-label="${p.exact[f] ? 'correct' : 'wrong'}">${p.exact[f] ? '✓' : '✗'}</span></div>`).join('') + `<div class="p">}</div>`;
      const ok = F.filter(f => p.exact[f]).length;
      score.textContent = `${ok} / 4`;
      const rows = [...json.querySelectorAll('.row')];
      if (reduce) { rows.forEach(r => r.classList.add('in')); return; }
      scan.classList.remove('go'); void scan.offsetWidth; scan.classList.add('go');
      rows.forEach((row, i) => timers.push(setTimeout(() => row.classList.add('in'), 700 + i * 180)));
    }
    thumbs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; touched = true; cur = +b.dataset.i; paintReceipt(); run(); });
    ex.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => { touched = true; mode = b.dataset.mode; run(); }));
    paintReceipt(); run();
    // First time it scrolls into view: show the base model, then flip to the fine-tuned one.
    onceVisible(ex.querySelector('.ex-stage'), () => { mode = 'base'; run(); if (!reduce) setTimeout(() => { if (!touched) { mode = 'ft'; run(); } }, 2600); });
  }

  /* ---------------- WORLD 02: retrieval cloud ---------------- */
  const rg = document.querySelector('.w-rag');
  if (rg) {
    const runs = D.rag.runs;
    const box = rg.querySelector('.cloud'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
    const qs = rg.querySelector('.qs'), ans = rg.querySelector('.ans'), src = rg.querySelector('.src'), tm = rg.querySelector('.timing');
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    // 1,600 dots standing in for 57,638 posts, in a few loose topic clusters
    const centres = Array.from({ length: 7 }, () => [rnd() * 1.2 - .6, rnd() * 1.2 - .6]);
    const dots = Array.from({ length: 1600 }, (_, i) => { const c = centres[i % centres.length]; return { x: c[0] + gauss() * .17, y: c[1] + gauss() * .17, ph: rnd() * 6.28 }; })
      .filter(d => Math.hypot(d.x, d.y) < .95);
    let W = 0, H = 0, dpr = 1, cur = -1, picked = [], focus = null, beamT = 0, typing = 0;
    function layout() { const r = box.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    const P = (d, t) => [W / 2 + (d.x + Math.sin(t / 2400 + d.ph) * .006) * W * .5, H / 2 + (d.y + Math.cos(t / 2700 + d.ph) * .006) * H * .5];
    function choose(i, user) {
      cur = i; const r = runs[i];
      qs.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
      // pick 5 dots near a spot in the cloud (illustrative positions)
      // fan of 5 beams: one post per direction, at mid-to-far distance (positions illustrative)
      seed = 101 + i * 37; const a0 = rnd() * 6.28, n = r.sources.length, used = new Set();
      picked = r.sources.map((src, k) => {
        const a = a0 + (k - (n - 1) / 2) * 0.62, rr = .42 + rnd() * .38, tx = Math.cos(a) * rr, ty = Math.sin(a) * rr;
        let best = null, bd = 1e9;
        for (const d of dots) { if (used.has(d)) continue; const q = Math.hypot(d.x - tx, d.y - ty); if (q < bd) { bd = q; best = d; } }
        used.add(best); return { d: best, label: src.label };
      });
      beamT = performance.now(); focus = null;
      typeAnswer(r);
      tm.innerHTML = `<span class="mono">Search ${(r.ms.bm25 + r.ms.dense + r.ms.fusion).toFixed(0)} ms</span><span class="mono">Answer ${r.seconds} s</span><span class="mono">Recorded ${esc(D.rag.recorded_at)}</span>`;
      const first = (r.answer.match(/\[(D\d)\]/) || [])[1] || r.sources[0]?.label;
      showSource(first);
    }
    function showSource(label) {
      const r = runs[cur], s = r.sources.find(x => x.label === label); focus = label;
      ans.querySelectorAll('.cite').forEach(c => c.classList.toggle('on', c.dataset.l === label));
      src.innerHTML = s ? `<span class="mono">${esc(label)} · FiQA post ${esc(s.doc_id)}</span>${esc(s.text.replace(/^"+|"+$/g, ''))}…` : '';
    }
    function typeAnswer(r) {
      const id = ++typing;
      const html = esc(r.answer).replace(/\[(D\d)\]/g, (m, l) => `<button class="cite" data-l="${l}" aria-label="Show source ${l}">${l}</button>`)
        + (r.abstained ? ' <span class="mono" style="color:var(--lime)">(declined to answer)</span>' : '');
      if (reduce) { ans.innerHTML = html; return; }
      // type the visible text, keeping citation chips whole
      const parts = html.split(/(<button[^>]*>D\d<\/button>|<span[^>]*>[^<]*<\/span>)/);
      let out = '', pi = 0, ci = 0;
      (function step() {
        if (id !== typing) return;
        if (pi >= parts.length) { ans.innerHTML = out; ans.querySelectorAll('.cite').forEach(c => c.classList.toggle('on', c.dataset.l === focus)); return; }
        const part = parts[pi];
        if (part.startsWith('<')) { out += part; pi++; ci = 0; }
        else { const n = Math.min(part.length - ci, 3); out += part.slice(ci, ci + n); ci += n; if (ci >= part.length) { pi++; ci = 0; } }
        ans.innerHTML = out + '<span class="caret"></span>';
        setTimeout(step, 14);
      })();
    }
    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      const s = Math.max(1.6, W / 330);
      ctx.fillStyle = 'rgba(255,255,255,.58)';
      for (const d of dots) { const [x, y] = P(d, t); ctx.fillRect(x, y, s, s); }
      const q = [W / 2, H / 2], prog = reduce ? 1 : Math.min(1, (t - beamT) / 700);
      if (picked.length) {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, 6.28); ctx.fill();
        ctx.font = '600 10.5px "JetBrains Mono", monospace'; ctx.textBaseline = 'middle';
        picked.forEach(({ d, label }, k) => {
          const [x, y] = P(d, t), p = Math.max(0, Math.min(1, prog * 1.6 - k * .12));
          const on = focus === label;
          ctx.strokeStyle = on ? 'rgba(210,255,61,.95)' : 'rgba(255,255,255,.55)'; ctx.lineWidth = on ? 2 : 1;
          ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + (x - q[0]) * p, q[1] + (y - q[1]) * p); ctx.stroke();
          if (p >= 1) {
            ctx.fillStyle = on ? '#d2ff3d' : '#fff'; ctx.beginPath(); ctx.arc(x, y, on ? 6 : 4.5, 0, 6.28); ctx.fill();
            const w = ctx.measureText(label).width + 10; ctx.fillStyle = on ? '#d2ff3d' : '#fff';
            ctx.fillRect(x + 8, y - 9, w, 18); ctx.fillStyle = '#2b3dff'; ctx.fillText(label, x + 13, y + 1);
          }
        });
        ctx.fillStyle = '#fff'; ctx.fillText('QUERY', q[0] + 9, q[1] - 12);
      }
    }
    qs.innerHTML = runs.map((r, i) => `<button>${esc(r.q)}</button>`).join('');
    qs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose([...qs.children].indexOf(b), true); });
    ans.addEventListener('click', e => { const c = e.target.closest('.cite'); if (c) showSource(c.dataset.l); });
    addEventListener('resize', () => { layout(); draw(performance.now()); });
    layout(); choose(0);
    let raf = 0;
    const loop = t => { draw(t); raf = requestAnimationFrame(loop); };
    if (reduce) draw(0);
    else new IntersectionObserver(([e]) => { if (e.isIntersecting && !raf) raf = requestAnimationFrame(loop); else if (!e.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; } }).observe(box);
    onceVisible(rg.querySelector('.rag-stage'), () => choose(cur));
  }
})();
