/* ==========================================================================
   Replays on the case-study pages. They show REAL recorded outputs from the
   project repos (js/data.js) — nothing here is generated or simulated.
   ========================================================================== */
(function () {
  const D = window.DATA;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ERR = { gold_not_in_ocr: 'label not in OCR text', truncated: 'cut short', extra_text: 'extra text',
    wrong_amount_picked: 'wrong amount picked', punctuation_only: 'punctuation only', partial_overlap: 'partial overlap',
    wrong_date: 'wrong date', other: 'other error' };

  /* 1. Receipt replay: pick a receipt, flip between the base model and my fine-tuned model */
  const ex = document.querySelector('[data-replay="extraction"]');
  if (ex && D) {
    const rs = D.extraction.receipts;
    let cur = 0, mode = 'ft';
    const picks = ex.querySelector('.picks'), body = ex.querySelector('.fields'), score = ex.querySelector('[data-score]');
    picks.innerHTML = rs.map((r, i) => {
      const fails = ['company', 'date', 'address', 'total'].filter(f => !r.ft.exact[f]).length;
      return `<button data-i="${i}" class="${i === 0 ? 'on' : ''}">${esc(r.id)}${fails ? ' · still wrong' : ''}</button>`;
    }).join('');
    const draw = () => {
      const r = rs[cur], p = r[mode], F = ['company', 'date', 'address', 'total'];
      const ok = F.filter(f => p.exact[f]).length;
      score.textContent = `${ok} / 4 fields exact`;
      body.innerHTML = F.map(f => `
        <div class="field">
          <span class="mono">${f}</span>
          <span class="v">${esc(p.fields[f]) || '<em>(empty)</em>'}
            ${p.exact[f] ? '' : `<small>Label: ${esc(r.gold[f])}${p.errors[f] ? ' · ' + esc(ERR[p.errors[f]] || p.errors[f]) : ''}</small>`}</span>
          <span class="${p.exact[f] ? 'ok' : 'no'}" aria-label="${p.exact[f] ? 'correct' : 'wrong'}">${p.exact[f] ? '✓' : '✗'}</span>
        </div>`).join('');
    };
    picks.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      cur = +b.dataset.i; picks.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    ex.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode; ex.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b)); draw(); }));
    draw();
  }

  /* 2. RAG replay: one of the 9 recorded questions, its cited answer and the sources */
  const rg = document.querySelector('[data-replay="rag"]');
  if (rg && D) {
    const runs = D.rag.runs;
    let cur = 0;
    const picks = rg.querySelector('.picks'), ans = rg.querySelector('.answer'), src = rg.querySelector('.source'), tm = rg.querySelector('.timing');
    picks.innerHTML = runs.map((r, i) => `<button data-i="${i}" class="${i === 0 ? 'on' : ''}">${esc(r.q)}</button>`).join('');
    const showSource = (run, label) => {
      const s = run.sources.find(x => x.label === label);
      if (!s) return;
      src.innerHTML = `<span class="mono">${esc(label)} · FiQA post ${esc(s.doc_id)}</span>${esc(s.text.replace(/^"+|"+$/g, ''))}…`;
      ans.querySelectorAll('.cite').forEach(c => c.classList.toggle('on', c.dataset.l === label));
    };
    const draw = () => {
      const r = runs[cur];
      if (r.abstained) {
        ans.innerHTML = esc(r.answer) + ' <span class="mono" style="color:var(--gold)">(the model declined to answer)</span>';
      } else {
        // turn [D1][D3] into clickable chips
        ans.innerHTML = esc(r.answer).replace(/\[(D\d)\]/g, (m, l) => `<button class="cite" data-l="${l}" aria-label="Show source ${l}">${l}</button>`);
      }
      const first = (r.answer.match(/\[(D\d)\]/) || [])[1] || (r.sources[0] && r.sources[0].label);
      if (first) showSource(r, first); else src.innerHTML = '';
      tm.innerHTML = `<span class="mono">Search ${(r.ms.bm25 + r.ms.dense + r.ms.fusion).toFixed(0)} ms</span><span class="mono">Answer ${r.seconds} s</span><span class="mono">Recorded ${esc(D.rag.recorded_at)}</span>`;
    };
    ans.addEventListener('click', e => { const c = e.target.closest('.cite'); if (c) showSource(runs[cur], c.dataset.l); });
    picks.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      cur = +b.dataset.i; picks.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
  }

  /* 3. Churn: customers the model scored on the last snapshot, with its reasons */
  const ch = document.querySelector('[data-replay="churn"]');
  if (ch && D) {
    const c = D.churn;
    ch.querySelector('[data-meta]').textContent = `Scored ${c.scored.toLocaleString('en-GB')} customers on ${c.snapshot} · offer recommended for ${c.offers.toLocaleString('en-GB')}`;
    ch.querySelector('.cust').innerHTML = c.customers.map(x => `
      <article>
        <div class="mono" style="display:flex;justify-content:space-between"><span>Customer ${esc(x.customer_id)}</span><span>Send offer</span></div>
        <div class="p">${Math.round(x.churn_probability * 100)}<small class="mono" style="margin-left:6px">% risk</small></div>
        <div class="meter"><i style="width:${(x.churn_probability * 100).toFixed(1)}%"></i></div>
        <ul>${x.top_reasons.split(' · ').map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="mono" style="margin-top:14px">£${Math.round(x.revenue_90d).toLocaleString('en-GB')} spent in last 90 days</p>
      </article>`).join('');
  }
})();
