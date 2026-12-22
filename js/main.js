/* ==========================================================================
   Sai Venkat — portfolio v2. Plain JavaScript, no libraries.
   1 loader · 2 cursor · 3 clock · 4 header + scroll rail · 5 reveals
   6 marquee · 7 stacked cards · 8 manifesto · 9 magnetic button
   10 chapters (case pages) · 11 command palette + email
   ========================================================================== */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* 1. Loader — a ruler measures 0 → 100, then the page is revealed.
      Shown once per browser tab session; skipped with reduced motion. */
function startPage() { document.body.classList.remove('loading'); document.body.classList.add('ready'); revealHero(); }
const loader = $('.loader');
if (loader && !reduce && !sessionStorage.getItem('sv-seen')) {
  document.body.classList.add('loading');
  const count = $('.loader-count b'), fill = $('.ruler .fill');
  const t0 = performance.now(), dur = 1500;
  (function tick(now) {
    const p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
    const n = Math.round(e * 100);
    count.textContent = String(n).padStart(2, '0');
    fill.style.width = n + '%';
    if (p < 1) return requestAnimationFrame(tick);
    sessionStorage.setItem('sv-seen', '1');
    setTimeout(() => { loader.classList.add('done'); startPage(); }, 180);
    setTimeout(() => loader.remove(), 1300);
  })(t0);
} else {
  loader?.remove();
  requestAnimationFrame(startPage);
}
function revealHero() { $$('[data-hero]').forEach((el, i) => setTimeout(() => el.classList.add('in'), 120 + i * 110)); }

/* 2. Cursor — a dot plus a gold ring that grows into a label over links that ask for it */
if (finePointer && !reduce) {
  const ring = document.createElement('div'), dot = document.createElement('div');
  ring.className = 'cursor'; ring.innerHTML = '<span></span>'; dot.className = 'cursor-dot';
  document.body.append(ring, dot);
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; document.body.classList.add('has-cursor');
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`; });
  document.addEventListener('mouseleave', () => document.body.classList.remove('has-cursor'));
  (function follow() { rx += (mx - rx) * .18; ry += (my - ry) * .18;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`; requestAnimationFrame(follow); })();
  document.addEventListener('mouseover', e => {
    const t = e.target.closest('[data-cursor], a, button');
    const big = !!t?.dataset?.cursor && !e.target.closest('.card-r, .chart');
    ring.classList.toggle('big', big);
    ring.classList.toggle('small', !!t && !big);
    if (t?.dataset?.cursor) ring.firstChild.textContent = t.dataset.cursor;
  });
}

/* 3. Clock — local time in India */
function tickClock() {
  const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).format(new Date());
  $$('[data-clock]').forEach(c => { c.textContent = t; });
}
tickClock(); setInterval(tickClock, 15000);

/* 4. Header hides on scroll down, returns on scroll up. The rail shows how far you've read. */
const header = $('.top'), rail = $('.rail');
let lastY = scrollY, vel = 0;
addEventListener('scroll', () => {
  const y = scrollY, dy = y - lastY;
  vel = dy; lastY = y;
  if (header) { header.classList.toggle('hide', dy > 4 && y > 300 && !$('.pal.open')); if (dy < -4) header.classList.remove('hide');
    header.classList.toggle('solid', y > 40); }
  if (rail) { const p = clamp(y / (document.documentElement.scrollHeight - innerHeight), 0, 1);
    rail.firstElementChild.style.top = (p * 100) + '%'; rail.lastElementChild.style.top = (p * 100) + '%';
    rail.lastElementChild.textContent = String(Math.round(p * 100)).padStart(2, '0'); }
}, { passive: true });

/* 5. Reveals — lines slide up from a mask; blocks fade up; numbers count up */
function countUp(el) {
  const target = el.dataset.count, dec = (target.split('.')[1] || '').length, end = parseFloat(target);
  if (reduce) return;
  const t0 = performance.now(), dur = 1500;
  (function f(now) { const p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
    el.textContent = (end * e).toFixed(dec); if (p < 1) requestAnimationFrame(f); else el.textContent = target; })(t0);
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target;
  if (el.dataset.count) countUp(el); else el.classList.add('in');
  io.unobserve(el);
}), { threshold: .18, rootMargin: '0px 0px -6% 0px' });
$$('.rv, .lines:not([data-hero]), [data-count]').forEach(el => io.observe(el));

/* 6. Marquee — drifts slowly, speeds up with scroll velocity and follows the scroll direction */
$$('.marquee-track').forEach(track => {
  track.innerHTML += track.innerHTML;               // two copies so it loops seamlessly
  let x = 0, dir = -1, speed = 0;
  (function loop() {
    if (!reduce) {
      if (Math.abs(vel) > 0.5) dir = vel > 0 ? -1 : 1;
      speed += ((0.6 + Math.min(Math.abs(vel), 60) * 0.22) - speed) * 0.08;
      vel *= 0.9;
      x += dir * speed;
      const half = track.scrollWidth / 2;
      if (x <= -half) x += half; if (x > 0) x -= half;
      track.style.transform = `translate3d(${x}px,0,0)`;
    }
    requestAnimationFrame(loop);
  })();
});

/* 7. Stacked cards — each card sticks; the one underneath shrinks and darkens as the next arrives */
const cards = $$('.card');
function stack() {
  if (reduce || innerWidth <= 1080) { cards.forEach(c => { c.style.transform = ''; c.style.setProperty('--dim-o', 0); }); return; }
  cards.forEach((c, i) => {
    const next = cards[i + 1];
    if (!next) return;
    const r = next.getBoundingClientRect(), stickTop = innerHeight * .11;
    const p = clamp(1 - (r.top - stickTop) / (innerHeight * .8), 0, 1);   // 0 → next far away, 1 → next on top
    c.style.transform = `scale(${1 - p * .06}) translateY(${-p * 14}px)`;
    c.style.setProperty('--dim-o', (p * .55).toFixed(3));
  });
}
if (cards.length) { addEventListener('scroll', stack, { passive: true }); addEventListener('resize', stack); stack(); }

/* 8. Manifesto — words light up in reading order as the section scrolls past */
const mani = $('.manifesto');
if (mani) {
  const p = $('p', mani);
  // wrap each word in a span, keeping <em> words gold
  const walk = node => [...node.childNodes].map(n => n.nodeType === 3
    ? n.textContent.split(/(\s+)/).map(w => w.trim() ? `<span class="w">${w}</span>` : w).join('')
    : `<${n.tagName.toLowerCase()}>${walk(n)}</${n.tagName.toLowerCase()}>`).join('');
  p.innerHTML = walk(p);
  const words = $$('.w', p);
  const onScroll = () => {
    const r = mani.getBoundingClientRect();
    const prog = clamp(-r.top / (r.height - innerHeight), 0, 1);
    const n = Math.round(prog * 1.15 * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  if (!reduce) { addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
}

/* 9. Magnetic button — leans toward the cursor */
if (finePointer && !reduce) $$('[data-magnet]').forEach(b => {
  b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect();
    b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`; });
  b.addEventListener('mouseleave', () => { b.style.transform = ''; });
});

/* 10. Chapters (case pages) — highlight the chapter being read */
const chapLinks = $$('.chapters a');
if (chapLinks.length) {
  const secs = chapLinks.map(a => $(a.getAttribute('href')));
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    chapLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-40% 0px -55% 0px' });
  secs.forEach(s => s && cio.observe(s));
}

/* 11. Command palette (Ctrl+K / ⌘K) and email copy */
const EMAIL = 'saivenkat262005@gmail.com';
const root = document.documentElement.dataset.root || '';
const commands = [
  { label: 'Receipt extraction — case study', hint: 'project', go: root + 'work/extraction.html' },
  { label: 'Hybrid RAG — case study', hint: 'project', go: root + 'work/rag.html' },
  { label: 'Customer churn — case study', hint: 'project', go: root + 'work/churn.html' },
  { label: 'Receipt extraction — live demo', hint: 'demo', go: 'https://saiiexd.github.io/llm-document-extraction/' },
  { label: 'Hybrid RAG — live demo', hint: 'demo', go: 'https://saiiexd.github.io/hybrid-rag-financial-qa/' },
  { label: 'Customer churn — live demo', hint: 'demo', go: 'https://saiiexd.github.io/business-analytics-decision-intelligence/' },
  { label: 'Fine-tuned model on Hugging Face', hint: 'model', go: 'https://huggingface.co/saiiexd/qwen3-1.7b-qlora-receipt-extraction' },
  { label: 'Receipt world — play', hint: 'section', go: root + 'index.html#extraction' },
  { label: 'RAG world — play', hint: 'section', go: root + 'index.html#rag' },
  { label: 'Churn world — play', hint: 'section', go: root + 'index.html#churn' },
  { label: 'All projects (training log)', hint: 'section', go: root + 'index.html#log' },
  { label: 'Contact', hint: 'section', go: root + 'index.html#contact' },
  { label: 'GitHub', hint: 'link', go: 'https://github.com/saiiexd' },
  { label: 'LinkedIn', hint: 'link', go: 'https://www.linkedin.com/in/saivenkat7/' },
  { label: 'Copy email address', hint: 'action', run: copyEmail },
];
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
function copyEmail() {
  // The clipboard API only exists on https or localhost; elsewhere, open the mail app instead.
  if (!navigator.clipboard) { location.href = 'mailto:' + EMAIL; return; }
  navigator.clipboard.writeText(EMAIL).then(() => toast('Email copied — ' + EMAIL), () => { location.href = 'mailto:' + EMAIL; });
}
const pal = $('.pal');
if (pal) {
  const input = $('input', pal), list = $('ul', pal);
  let shown = commands, sel = 0;
  const render = () => {
    const q = input.value.trim().toLowerCase();
    shown = commands.filter(c => (c.label + ' ' + c.hint).toLowerCase().includes(q));
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    list.innerHTML = shown.length ? shown.map((c, i) => `<li role="option" aria-selected="${i === sel}" class="${i === sel ? 'sel' : ''}" data-i="${i}"><span>${c.label}</span><span class="mono">${c.hint}</span></li>`).join('')
      : '<div class="empty">Nothing matches. Try “demo” or “rag”.</div>';
  };
  const open = () => { pal.classList.add('open'); input.value = ''; sel = 0; render(); input.focus(); };
  const close = () => pal.classList.remove('open');
  const run = c => { if (!c) return; close(); if (c.run) return c.run();
    if (c.go.startsWith('http')) window.open(c.go, '_blank', 'noopener'); else location.href = c.go; };
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.classList.contains('open') ? close() : open(); }
    if (!pal.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); render(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); render(); }
    if (e.key === 'Enter') run(shown[sel]);
  });
  input.addEventListener('input', () => { sel = 0; render(); });
  list.addEventListener('click', e => { const li = e.target.closest('li'); if (li) run(shown[+li.dataset.i]); });
  pal.addEventListener('click', e => { if (e.target === pal) close(); });
  $$('[data-palette]').forEach(b => b.addEventListener('click', open));
}
$$('[data-copy-email]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); copyEmail(); }));
const isMac = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');
$$('[data-kbd]').forEach(k => { k.textContent = isMac ? '⌘K' : 'Ctrl K'; });
$$('[data-top]').forEach(b => b.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })));
