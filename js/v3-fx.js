/* ==========================================================================
   Effects layer (all off under prefers-reduced-motion):
   1. custom cursor with labels   2. split-word headline reveals
   3. scroll-velocity marquee     4. reading progress line
   5. world sections open from a card as they scroll in
   6. magnetic buttons            7. number scramble on reveal
   ========================================================================== */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // 0. top bar turns solid once past the hero, so it never sits on top of content
  const topbar = document.querySelector('.bar'), hero = document.querySelector('.hero');
  if (topbar && hero) { const setBar = () => topbar.classList.toggle('solid', scrollY > hero.offsetHeight - 70); setBar(); addEventListener('scroll', setBar, { passive: true }); }

  // 2. split headlines into words that rise in (text stays in the DOM for readers)
  $$('.split').forEach(h => {
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) { const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { f.append(w); return; }
          const o = document.createElement('span'); o.className = 'w'; const i = document.createElement('span'); i.textContent = w; o.append(i); f.append(o); });
        c.replaceWith(f); }
      else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c); });
    walk(h);
    $$('.w > span', h).forEach((s, k) => s.style.transitionDelay = `${k * 70}ms`);
  });
  const sio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); sio.unobserve(e.target); } }), { threshold: .25 });
  $$('.split').forEach(h => reduce ? h.classList.add('on') : sio.observe(h));

  if (reduce) return;

  // 4. progress line
  const bar = document.createElement('div'); bar.className = 'progress'; document.body.append(bar);

  // 3. marquee: base speed + scroll velocity
  const mq = document.querySelector('.mq-track');
  if (mq) mq.innerHTML += mq.innerHTML; // two copies for a seamless loop
  let mx = 0, lastY = scrollY, vel = 0;

  // 5. worlds open up from a rounded card
  const worlds = $$('.world');

  // 7. scramble numbers once when they reveal
  const GLYPH = '0123456789#%£+−→';
  const scr = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; scr.unobserve(e.target);
    const el = e.target, final = el.textContent, start = performance.now(), dur = 900;
    (function tick(now) { const k = Math.min(1, (now - start) / dur);
      el.textContent = [...final].map((ch, i) => (/[\s.,→–-]/.test(ch) || i / final.length < k) ? ch : GLYPH[(Math.random() * GLYPH.length) | 0]).join('');
      if (k < 1) requestAnimationFrame(tick); else el.textContent = final; })(start);
  }), { threshold: .6 });
  $$('.w-foot b, .big-delta').forEach(el => { if (el.children.length === 0) scr.observe(el); });

  function onFrame() {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    vel += ((y - lastY) - vel) * .12; lastY = y;
    bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    if (mq) { mx -= 0.6 + Math.min(14, Math.abs(vel) * .35); const half = mq.scrollWidth / 2; if (-mx > half) mx += half; mq.style.transform = `translate3d(${mx}px,0,0) skewX(${Math.max(-8, Math.min(8, -vel * .25))}deg)`; }
    for (const s of worlds) { const r = s.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) continue;
      const k = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * .55)));
      const ins = (1 - k) * 5, rad = (1 - k) * 40;
      s.style.clipPath = k >= 1 ? '' : `inset(0 ${ins}% 0 ${ins}% round ${rad}px)`; }
    requestAnimationFrame(onFrame);
  }
  requestAnimationFrame(onFrame);

  if (!fine) return;

  // 1. cursor
  const cur = document.createElement('div'); cur.className = 'cur'; cur.innerHTML = '<i></i><span></span>'; document.body.append(cur);
  const dot = document.createElement('div'); dot.className = 'cur-dot'; document.body.append(dot);
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; dot.style.transform = `translate3d(${x}px,${y}px,0)`; cur.classList.add('vis'); }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.remove('vis'));
  (function follow() { cx += (x - cx) * .18; cy += (y - cy) * .18; cur.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(follow); })();
  document.addEventListener('pointerover', e => {
    const t = e.target.closest('[data-cursor], a, button, canvas');
    const label = t ? (t.dataset.cursor || (t.closest('.hero') && t.tagName === 'CANVAS' ? 'Stir' : t.closest('.swarm, .cloud') ? 'Look' : '')) : '';
    cur.classList.toggle('hov', !!t); cur.classList.toggle('lab', !!label); cur.querySelector('span').textContent = label;
  });
  document.addEventListener('pointerdown', () => cur.classList.add('down')); document.addEventListener('pointerup', () => cur.classList.remove('down'));

  // 6. magnetic buttons
  $$('.go, .policies button, .seg button, .tl-filter button, .stage-foot .links a, .bar .kbtn').forEach(b => {
    b.classList.add('mag');
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.style.transform = `translate(${dx * .18}px, ${dy * .28}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
})();
