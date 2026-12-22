/* ==========================================================================
   v3 shared bits: scroll reveals, command palette (Ctrl+K), email copy.
   (Palette and email code carried over unchanged from v2.)
   ========================================================================== */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
$$('.rv').forEach(el => io.observe(el));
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

