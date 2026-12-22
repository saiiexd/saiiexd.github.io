/* ==========================================================================
   The actual numbers behind every chart on the site, in one place.
   Sources: project READMEs and the recorded demo data (js/data.js).
   ========================================================================== */
(function () {
  const gbp = v => (v < 0 ? '−' : '+') + '£' + Math.abs(Math.round(v)).toLocaleString('en-GB');
  const gbpTick = v => v === 0 ? '0' : (v < 0 ? '−' : '+') + '£' + Math.abs(v / 1000) + 'k';

  const FIG = {
    // Extraction: exact match per field, same model before vs after fine-tuning (test, 347 receipts)
    fields: {
      fn: 'paired', opts: {
        aria: 'Exact match per field: base model vs fine-tuned',
        aLabel: 'Base (no fine-tuning)', bLabel: 'Fine-tuned (mine)', max: 100, step: 25, unit: '%',
        groups: [
          { label: 'Company', a: 73.2, b: 94.8 },
          { label: 'Date', a: 97.4, b: 98.6 },
          { label: 'Address', a: 47.3, b: 83.3 },
          { label: 'Total', a: 82.1, b: 97.1 },
        ] } },
    // Extraction: field accuracy for every system
    systems: {
      fn: 'bars', opts: {
        aria: 'Field accuracy by system', max: 100, step: 25, tick: t => t + '%', fmt: v => v.toFixed(1) + '%',
        rows: [
          { label: 'Qwen3-1.7B + QLoRA (mine)', value: 93.4, emph: true, note: '1,566 MB peak VRAM, 3.61 s median' },
          { label: 'Qwen3-4B via Ollama', value: 80.0, note: 'larger model, 5.56 s median' },
          { label: 'Qwen3-1.7B base', value: 75.0, note: 'same model, no fine-tuning' },
          { label: 'Qwen3-0.6B base', value: 67.4 },
        ] } },
    // RAG: nDCG@10 on 648 test questions
    retrieval: {
      fn: 'bars', opts: {
        aria: 'nDCG at 10 by retrieval setup', max: 0.4, step: 0.1, tick: t => t.toFixed(1), fmt: v => v.toFixed(3),
        rows: [
          { label: 'Hybrid, weighted RRF (selected)', value: 0.391, emph: true, note: 'chosen on dev, run once on test' },
          { label: 'Dense + MiniLM rerank', value: 0.383, note: 'not significantly different from hybrid' },
          { label: 'Dense only', value: 0.377, note: 'hybrid beats it, 95% CI [+0.004, +0.023]' },
          { label: 'BM25 only (from scratch)', value: 0.243, note: 'BEIR paper reports 0.236' },
        ] } },
    // Churn: PR-AUC on the held-out month
    prauc: {
      fn: 'bars', opts: {
        aria: 'PR-AUC by model', min: 0, max: 0.6, step: 0.2, tick: t => t.toFixed(1), fmt: v => v.toFixed(3),
        rows: [
          { label: 'LightGBM (mine)', value: 0.596, emph: true, note: '95% CI 0.566–0.628' },
          { label: 'Logistic regression, all features', value: 0.592 },
          { label: 'Logistic regression, RFM', value: 0.581 },
          { label: 'Recency rule', value: 0.544 },
          { label: 'Random guessing', value: 0.393, note: '= the churn rate, 39.3%' },
        ] } },
    // Churn: simulated 3-month result of each offer policy
    offers: {
      fn: 'diverging', opts: {
        aria: 'Estimated profit or loss by offer policy', min: -12000, max: 12000, step: 6000, tick: gbpTick, fmt: gbp,
        rows: [
          { label: 'Offer to everyone', value: -10226.7749, note: '2,768 customers contacted' },
          { label: 'Biggest spenders only', value: -727.6109, note: '1,121 customers contacted' },
          { label: 'Customers my model picks', value: 2147.4989, emph: true, note: '763 customers contacted' },
          { label: 'Perfect hindsight (not possible)', value: 9206.125, note: 'upper bound, 500 customers' },
        ] } },
  };

  function mountAll() {
    document.querySelectorAll('[data-fig]').forEach(box => {
      const f = FIG[box.dataset.fig];
      if (!f) return;
      const opts = box.dataset.art ? Object.assign({}, f.opts, { art: true }) : f.opts;
      Charts[f.fn](box, opts);
    });
  }
  window.FIG = FIG;
  if (document.readyState !== 'loading') mountAll(); else document.addEventListener('DOMContentLoaded', mountAll);
})();
