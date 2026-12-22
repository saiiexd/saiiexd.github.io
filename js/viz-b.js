/* viz-b.js — animated mechanism pictures for six project tiles.
   Contract: window.VIZ[repo] = { bg, fg, init(W,H) -> state, draw(ctx,W,H,t,s,p) }.
   Pictures only; no measured numbers. Deterministic (hash-based), no Math.random. */
(function () {
  const V = (window.VIZ = window.VIZ || {});

  const INK = '#111110', PAPER = '#ece8df', PAPER2 = '#f6f3ec', OR = '#ff4f1a',
    CO = '#2b3dff', FO = '#0b1711', LI = '#d2ff3d', MU = '#8d887e', WH = '#ffffff';
  const FONT = '500 10px "JetBrains Mono", ui-monospace, monospace';
  const TAU = Math.PI * 2;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const seg = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
  const mod = (a, n) => ((a % n) + n) % n;

  // integer hash -> [0,1)  (deterministic "randomness" without allocation)
  function hash(i) {
    let x = Math.imul(i | 0, 0x9e3779b1) ^ 0x5bd1e995;
    x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d);
    x ^= x >>> 12; x = Math.imul(x, 0x297a2d39);
    x ^= x >>> 15;
    return (x >>> 0) / 4294967296;
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function label(ctx, str, x, y, col, align) {
    ctx.font = FONT;
    ctx.fillStyle = col;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function tick(ctx, x, y, sz, col, lw) {
    ctx.strokeStyle = col; ctx.lineWidth = lw || 2;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - sz, y);
    ctx.lineTo(x - sz * 0.3, y + sz * 0.7);
    ctx.lineTo(x + sz, y - sz * 0.7);
    ctx.stroke();
  }

  function cross(ctx, x, y, sz, col, lw) {
    ctx.strokeStyle = col; ctx.lineWidth = lw || 2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - sz, y - sz); ctx.lineTo(x + sz, y + sz);
    ctx.moveTo(x + sz, y - sz); ctx.lineTo(x - sz, y + sz);
    ctx.stroke();
  }

  function arrowHead(ctx, x, y, ang, sz, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - sz * Math.cos(ang - 0.45), y - sz * Math.sin(ang - 0.45));
    ctx.lineTo(x - sz * Math.cos(ang + 0.45), y - sz * Math.sin(ang + 0.45));
    ctx.closePath();
    ctx.fill();
  }

  function cylinder(ctx, cx, cy, w, h, stroke, fill, lw) {
    const rx = w / 2, ry = Math.max(3, w * 0.16), y0 = cy - h / 2 + ry, y1 = cy + h / 2 - ry;
    ctx.lineWidth = lw || 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - rx, y0);
    ctx.lineTo(cx - rx, y1);
    ctx.ellipse(cx, y1, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(cx + rx, y0);
    ctx.ellipse(cx, y0, rx, ry, 0, 0, Math.PI, true);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = stroke; ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, y0, rx, ry, 0, 0, TAU);
    ctx.stroke();
  }

  function lock(ctx, x, y, sz, body, hole) {
    // padlock centred at x,y; sz ~ body width
    const bw = sz, bh = sz * 0.8;
    ctx.strokeStyle = body; ctx.lineWidth = Math.max(1.4, sz * 0.16);
    ctx.beginPath();
    ctx.arc(x, y - bh * 0.15, sz * 0.3, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = body;
    rr(ctx, x - bw / 2, y - bh * 0.15, bw, bh, 1.5);
    ctx.fill();
    if (hole) { ctx.fillStyle = hole; ctx.fillRect(x - 0.8, y + bh * 0.1, 1.6, bh * 0.35); }
  }

  // Animation clock: speeds up while hovered without jumping.
  function clock(s, t, p, mult) {
    if (s.lt == null || t < s.lt) s.ck = t;
    else s.ck += (t - s.lt) * (p && p.over ? mult : 1);
    s.lt = t;
    return s.ck;
  }

  /* ------------------------------------------------------------------ */
  /* 1. Kafka pipeline with idempotent consumer                          */
  /* ------------------------------------------------------------------ */
  const EV_PAT = 'aabacaadac';
  V['Distributed-Event-Streaming-Platform'] = {
    bg: INK,
    fg: PAPER,
    init(W, H) {
      const top = 48, bot = H - 76, ch = bot - top;
      const m = Math.max(14, W * 0.05);
      const aw = clamp(W * 0.12, 40, 64), bh = 28;
      const kw = clamp(W * 0.2, 58, 120), kh = 42;
      const pw = clamp(W * 0.1, 34, 50), ph = 36;
      const cy = top + ch * 0.36;
      const x0 = m + aw / 2, x3 = W - m - pw / 2;
      const x1 = lerp(x0, x3, 0.36), x2 = lerp(x0, x3, 0.68);
      const dlqY = cy + Math.min(ch * 0.47, 96);
      return { aw, bh, kw, kh, pw, ph, cy, x0, x1, x2, x3, dlqY, rowY: [cy - 13, cy, cy + 13] };
    },
    draw(ctx, W, H, t, s, p) {
      const T = clock(s, t, p, 2.2) + 6;
      const { aw, bh, kw, kh, pw, ph, cy, x0, x1, x2, x3, dlqY, rowY } = s;
      ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);

      // connectors
      ctx.strokeStyle = 'rgba(236,232,223,0.22)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0 + aw / 2, cy); ctx.lineTo(x1 - kw / 2, cy);
      ctx.moveTo(x1 + kw / 2, cy); ctx.lineTo(x2 - aw / 2, cy);
      ctx.moveTo(x2 + aw / 2, cy); ctx.lineTo(x3 - pw / 2, cy);
      ctx.stroke();
      ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(x2, cy + bh / 2); ctx.lineTo(x2, dlqY - 10); ctx.stroke();
      ctx.setLineDash([]);

      // nodes
      ctx.strokeStyle = 'rgba(236,232,223,0.7)'; ctx.lineWidth = 1.5;
      rr(ctx, x0 - aw / 2, cy - bh / 2, aw, bh, 5); ctx.stroke();
      rr(ctx, x2 - aw / 2, cy - bh / 2, aw, bh, 5); ctx.stroke();
      rr(ctx, x1 - kw / 2, cy - kh / 2, kw, kh, 5); ctx.stroke();
      // partition rows: a log of cells
      const cell = 6, kxL = x1 - kw / 2 + 6, kxR = x1 + kw / 2 - 6;
      ctx.fillStyle = 'rgba(236,232,223,0.12)';
      for (let r = 0; r < 3; r++) {
        for (let x = kxL; x + cell <= kxR; x += cell + 2) ctx.fillRect(x, rowY[r] - 4, cell, 8);
      }
      cylinder(ctx, x3, cy, pw, ph, 'rgba(236,232,223,0.7)', null, 1.5);
      // DLQ bin
      const bw = 46;
      ctx.strokeStyle = 'rgba(255,79,26,0.8)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x2 - bw / 2, dlqY - 9); ctx.lineTo(x2 - bw / 2 + 4, dlqY + 11);
      ctx.lineTo(x2 + bw / 2 - 4, dlqY + 11); ctx.lineTo(x2 + bw / 2, dlqY - 9);
      ctx.stroke();

      const ly = cy + 34;
      label(ctx, 'API', x0, ly, MU);
      label(ctx, 'Kafka', x1, ly, MU);
      label(ctx, 'Consumer', x2, ly, MU);
      label(ctx, 'Postgres', x3, ly, MU);
      label(ctx, 'DLQ', x2 - bw / 2 - 8, dlqY + 1, OR, 'right');

      // events
      const P = 0.42, LIFE = 6.3;
      const iEnd = Math.floor(T / P), iStart = Math.ceil((T - LIFE) / P);
      const cR = 16 + Math.min(6, aw * 0.1), cCy = cy - bh / 2 - 6;
      for (let i = iStart; i <= iEnd; i++) {
        const a = T - i * P;
        if (a < 0) continue;
        const sc = EV_PAT[mod(i, 10)];
        const ry = rowY[(hash(i) * 3) | 0];
        let x, y, col = PAPER, al = 1, rad = 3.5;
        if (a < 0.7) { const k = ease(a / 0.7); x = lerp(x0 + aw / 2, kxL, k); y = lerp(cy, ry, k); }
        else if (a < 1.9) { x = lerp(kxL, kxR, (a - 0.7) / 1.2); y = ry; }
        else if (a < 2.5) { const k = ease((a - 1.9) / 0.6); x = lerp(kxR, x2, k); y = lerp(ry, cy, k); }
        else {
          const b = a - 2.5;
          x = x2; y = cy;
          if (sc === 'a') {
            if (b < 0.35) { /* processing */ }
            else if (b < 1.05) { x = lerp(x2, x3, ease((b - 0.35) / 0.7)); col = LI; }
            else {
              if (b < 1.9) { const q = 1 - seg(b, 1.5, 1.9); ctx.globalAlpha = q; tick(ctx, x3, cy - ph / 2 - 10, 5, LI, 2); ctx.globalAlpha = 1; }
              continue;
            }
          } else if (sc === 'b') {
            if (b < 1.0) {
              col = MU; al = 1 - b; y = cy - b * 10;
              ctx.globalAlpha = al; label(ctx, 'dup', x2, cy - bh / 2 - 9, MU); ctx.globalAlpha = 1;
            } else continue;
          } else if (sc === 'c') {
            if (b < 0.3) { col = OR; }
            else if (b < 1.3) {
              const u = ease((b - 0.3) / 1.0), th = lerp(-0.35, Math.PI + 0.35, u);
              x = x2 + cR * Math.cos(th); y = cCy - cR * Math.sin(th) + 4; col = OR;
              ctx.strokeStyle = 'rgba(255,79,26,0.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]);
              ctx.beginPath(); ctx.arc(x2, cCy + 4, cR, -0.35 - 0.0, -Math.PI - 0.35, true); ctx.stroke();
              ctx.setLineDash([]);
              arrowHead(ctx, x2 - cR * Math.cos(0.35), cCy + 4 + cR * Math.sin(0.35), Math.PI / 2 + 0.5, 5, 'rgba(255,79,26,0.8)');
            } else if (b < 1.6) { /* retry inside consumer */ }
            else if (b < 2.3) { x = lerp(x2, x3, ease((b - 1.6) / 0.7)); col = LI; }
            else {
              if (b < 3.1) { ctx.globalAlpha = 1 - seg(b, 2.7, 3.1); tick(ctx, x3, cy - ph / 2 - 10, 5, LI, 2); ctx.globalAlpha = 1; }
              continue;
            }
          } else { // 'd' negative amount -> DLQ
            const off = (mod(Math.floor(i / 10), 4) - 1.5) * 8;
            col = OR;
            if (b < 0.3) { /* reject */ }
            else if (b < 0.9) { const k = (b - 0.3) / 0.6; x = lerp(x2, x2 + off, k); y = lerp(cy, dlqY + 5, k * k); }
            else { x = x2 + off; y = dlqY + 5; al = 1 - seg(b, 3.2, 3.8); if (al <= 0) continue; }
          }
        }
        ctx.globalAlpha = al;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
    },
  };

  /* ------------------------------------------------------------------ */
  /* 2. Go workers claiming jobs with SKIP LOCKED                        */
  /* ------------------------------------------------------------------ */
  V['distributed-task-queue'] = {
    bg: OR,
    fg: INK,
    init(W, H) {
      const top = 62, bot = H - 76, ch = bot - top;
      const m = Math.max(14, W * 0.05);
      const sw = clamp(W * 0.3, 80, 190), sx = m;
      const pitch = ch / 6, chh = Math.min(pitch - 5, 26);
      const dw = clamp(W * 0.14, 38, 70), dx = W - m - dw;
      const ww = clamp(W * 0.19, 54, 100);
      const wx = sx + sw + (dx - (sx + sw) - ww) / 2;
      const wh = clamp(ch * 0.19, 24, 34), wg = clamp(ch * 0.12, 8, 20);
      const wy = [0, 1, 2].map((k) => top + ch / 2 + (k - 1) * (wh + wg));
      return { top, bot, ch, m, sw, sx, pitch, chh, dw, dx, ww, wx, wh, wy };
    },
    draw(ctx, W, H, t, s, p) {
      const T = clock(s, t, p, 2) + 0.6;
      const { top, bot, ch, sw, sx, pitch, chh, dw, dx, ww, wx, wh, wy } = s;
      ctx.fillStyle = OR; ctx.fillRect(0, 0, W, H);
      const R = 3.4, r = Math.floor(T / R), ph = T - r * R;
      const fail = mod(r, 3) === 1;
      const slotY = (pos) => top + pos * pitch + (pitch - chh) / 2;

      label(ctx, 'jobs', sx, top - 12, INK, 'left');
      label(ctx, 'done', dx + dw, top - 12, INK, 'right');

      // claim state per card k (0..2)
      const lockAt = [1.0, 1.0, 1.6];
      const depart = [2.5, fail ? 2.95 : 2.5, 2.5];
      const owner = [0, 2, 1]; // worker index holding card k
      const sh = ph < 0.5 ? 3 * (1 - ease(ph / 0.5)) : 0;

      // done pile + dead tray geometry
      const doneBot = top + ch * 0.5, deadTop = top + ch * 0.7;
      const maxBars = Math.floor((doneBot - top) / 4);
      let arrivedDone = 0, arrivedDead = 0;
      for (let k = 0; k < 3; k++) {
        const fin = ph >= depart[k] + 0.5;
        if (fin) { if (fail && k === 1) arrivedDead++; else arrivedDone++; }
      }
      const doneCount = mod(r, 4) * 3 - (mod(r, 4) > 1 ? 1 : 0) + arrivedDone;
      ctx.fillStyle = INK;
      for (let i = 0; i < Math.min(doneCount, maxBars); i++) ctx.fillRect(dx + 4, doneBot - 4 - i * 4, dw - 8, 2.5);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(dx, doneBot); ctx.lineTo(dx + dw, doneBot); ctx.stroke();
      // dead tray
      ctx.beginPath();
      ctx.moveTo(dx, deadTop); ctx.lineTo(dx, bot); ctx.lineTo(dx + dw, bot); ctx.lineTo(dx + dw, deadTop);
      ctx.stroke();
      label(ctx, 'dead letter', dx + dw, deadTop - 9, INK, 'right');
      const deadCount = 1 + mod(Math.floor(r / 3), 2) + arrivedDead;
      for (let i = 0; i < deadCount; i++) {
        rr(ctx, dx + 5, bot - 8 - i * 7, dw - 10, 5, 1.5);
        ctx.fillStyle = PAPER; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
      }

      // stack of job cards
      for (let k = 0; k < 6; k++) {
        const pos = k + sh;
        if (pos > 6) continue;
        let al = clamp(6 - pos, 0, 1);
        const y = slotY(pos);
        const claimed = k < 3 && ph >= lockAt[k] && ph < depart[k];
        if (k < 3 && ph >= depart[k]) continue; // flying (drawn below)
        ctx.globalAlpha = al;
        rr(ctx, sx, y, sw, chh, 4);
        if (claimed) { ctx.fillStyle = INK; ctx.fill(); }
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = claimed ? 'rgba(236,232,223,0.55)' : 'rgba(17,17,16,0.45)';
        const lh = Math.max(2, chh * 0.14);
        ctx.fillRect(sx + 8, y + chh * 0.32, sw * 0.42, lh);
        ctx.fillRect(sx + 8, y + chh * 0.6, sw * 0.26, lh);
        if (claimed) {
          const pop = ease(seg(ph, lockAt[k], lockAt[k] + 0.15));
          lock(ctx, sx + sw - 13, y + chh / 2, 8 * (0.6 + 0.4 * pop), OR, INK);
        }
        ctx.globalAlpha = 1;
      }

      // worker reach lines
      const cardMid = (pos) => slotY(pos) + chh / 2;
      const ex = sx + sw;
      ctx.lineWidth = 1.5; ctx.strokeStyle = INK;
      for (let w = 0; w < 3; w++) {
        const wyc = wy[w] + wh / 2;
        let tgtY, ext, al = 1;
        if (w === 0) { tgtY = cardMid(0); ext = ease(seg(ph, 0.5, 1.0)); al = 1 - seg(ph, 2.5, 2.7); }
        else if (w === 2) { tgtY = cardMid(1); ext = ease(seg(ph, 0.5, 1.0)); al = 1 - seg(ph, depart[1], depart[1] + 0.2); }
        else {
          ext = ease(seg(ph, 0.55, 1.05));
          const sk = ease(seg(ph, 1.2, 1.6));
          tgtY = cardMid(sk * 2);
          al = 1 - seg(ph, 2.5, 2.7);
          if (ph > 1.05 && ph < 1.9) {
            // ghost of the attempted (locked) claim + "skip"
            const ga = 1 - seg(ph, 1.2, 1.9);
            ctx.globalAlpha = ga * 0.6; ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(wx, wyc); ctx.lineTo(ex + 3, cardMid(0)); ctx.stroke();
            ctx.setLineDash([]); ctx.globalAlpha = 1;
          }
          if (ph > 1.1 && ph < 2.1) {
            ctx.globalAlpha = 1 - seg(ph, 1.8, 2.1);
            label(ctx, 'skip', lerp(ex, wx, 0.5), lerp(cardMid(sk * 2), wyc, 0.5) - 9, INK);
            ctx.globalAlpha = 1;
          }
        }
        if (al <= 0 || ext <= 0) continue;
        const tx = lerp(wx, ex + 3, ext), ty = lerp(wyc, tgtY, ext);
        ctx.globalAlpha = al;
        ctx.strokeStyle = INK;
        ctx.beginPath(); ctx.moveTo(wx, wyc); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(tx, ty, 2.5, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }

      // workers
      for (let w = 0; w < 3; w++) {
        const y = wy[w];
        const card = w === 0 ? 0 : w === 2 ? 1 : 2;
        let prog = seg(ph, lockAt[card], 2.4), flash = 0;
        if (fail && w === 2) {
          if (ph < 1.7) prog = seg(ph, 1.0, 1.7);
          else if (ph < 1.95) { prog = 1; flash = Math.sin((ph - 1.7) * 25) > 0 ? 1 : 0; }
          else if (ph < 2.6) prog = seg(ph, 1.95, 2.6);
          else { prog = 1; flash = ph < depart[1] ? (Math.sin((ph - 2.6) * 25) > 0 ? 1 : 0) : 0; }
        }
        if (ph >= depart[card]) prog = 0;
        rr(ctx, wx, y, ww, wh, 5);
        ctx.fillStyle = flash ? PAPER : OR; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
        label(ctx, 'go-' + (w + 1), wx + 8, y + wh * 0.4, INK, 'left');
        ctx.fillStyle = 'rgba(17,17,16,0.25)';
        ctx.fillRect(wx + 8, y + wh - 7, ww - 16, 3);
        ctx.fillStyle = INK;
        ctx.fillRect(wx + 8, y + wh - 7, (ww - 16) * prog, 3);
        if (fail && w === 2 && ph > 1.7 && ph < 2.2) {
          ctx.globalAlpha = 1 - seg(ph, 1.95, 2.2);
          label(ctx, 'retry', wx + ww / 2, y + wh + 9, INK);
          ctx.globalAlpha = 1;
        }
      }

      // flying cards -> done pile / dead tray
      for (let k = 0; k < 3; k++) {
        if (ph < depart[k]) continue;
        const q = ease(seg(ph, depart[k], depart[k] + 0.5));
        if (q >= 1) continue;
        const dead = fail && k === 1;
        const y0 = slotY(k), ty = dead ? bot - 8 - (deadCount - 1) * 7 : doneBot - 4 - Math.min(doneCount, maxBars - 1) * 4;
        const x = lerp(sx, dx + 4, q), y = lerp(y0, ty, q);
        const w = lerp(sw, dw - 8, q), h = lerp(chh, dead ? 5 : 3, q);
        rr(ctx, x, y, w, h, 3);
        ctx.fillStyle = dead ? PAPER : INK; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
      }
    },
  };

  /* ------------------------------------------------------------------ */
  /* 3. Workflow DAG: topo execution, saga compensation, cycle rejected  */
  /* ------------------------------------------------------------------ */
  const WF_EDGES = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5], [5, 6]];
  V['workflow-orchestrator'] = {
    bg: PAPER2,
    fg: INK,
    init(W, H) {
      const top = 48, bot = H - 76, ch = bot - top;
      const m = Math.max(16, W * 0.06);
      const nr = clamp(Math.min(W * 0.035, ch * 0.08), 9, 14);
      const cy = top + ch * 0.62, dy = clamp(ch * 0.26, 26, 48);
      const lx = (l) => lerp(m + nr, W - m - nr, l / 4);
      const nodes = [
        [lx(0), cy], [lx(1), cy - dy], [lx(1), cy + dy], [lx(2), cy - dy], [lx(2), cy + dy], [lx(3), cy], [lx(4), cy],
      ];
      return { nodes, nr, cy, dy, top };
    },
    draw(ctx, W, H, t, s, p) {
      const T = clock(s, t, p, 1.8);
      const { nodes, nr, dy } = s;
      const L = 12, ph = mod(T, L);
      ctx.fillStyle = PAPER2; ctx.fillRect(0, 0, W, H);

      // node states
      const run = (k) => 0.3 + k * 0.65; // k in 0..5
      const comp = (k) => 5.4 + (5 - k) * 0.5; // compensation start for node k
      const gRun = 4.1, gFail = 4.8;
      const state = (k) => {
        // returns 0 idle, 1 running, 2 done, 3 failed, 4 compensating
        if (k === 6) {
          if (ph >= gFail && ph < 8.6) return 3;
          if (ph >= gRun && ph < gFail) return 1;
          return 0;
        }
        if (ph < run(k)) return 0;
        if (ph < run(k) + 0.5) return 1;
        if (ph < comp(k)) return 2;
        if (ph < comp(k) + 0.4) return 4;
        return 0;
      };

      // edges
      for (let e = 0; e < WF_EDGES.length; e++) {
        const [u, v] = WF_EDGES[e];
        const [ax, ay] = nodes[u], [bx, by] = nodes[v];
        const ang = Math.atan2(by - ay, bx - ax);
        const sx = ax + Math.cos(ang) * (nr + 2), sy = ay + Math.sin(ang) * (nr + 2);
        const ex = bx - Math.cos(ang) * (nr + 3), ey = by - Math.sin(ang) * (nr + 3);
        const su = state(u), sv = state(v);
        const lit = (su === 2 || su === 4) && sv !== 0;
        ctx.strokeStyle = lit ? INK : 'rgba(17,17,16,0.28)';
        ctx.lineWidth = lit ? 1.6 : 1.2;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
        arrowHead(ctx, ex, ey, ang, 6, lit ? INK : 'rgba(17,17,16,0.35)');
        // compensation: orange reverse arrow from v back to u
        if (u <= 5) {
          const c0 = comp(u) - 0.15, q = seg(ph, c0, c0 + 0.35), fade = 1 - seg(ph, c0 + 0.9, c0 + 1.4);
          if (q > 0 && fade > 0 && ph < 8.6) {
            const rx = lerp(ex, sx, q), ry = lerp(ey, sy, q);
            ctx.globalAlpha = fade;
            ctx.strokeStyle = OR; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(rx, ry); ctx.stroke();
            arrowHead(ctx, rx, ry, ang + Math.PI, 7, OR);
            ctx.globalAlpha = 1;
          }
        }
      }

      // nodes
      for (let k = 0; k < 7; k++) {
        const [x, y] = nodes[k], st = state(k);
        ctx.beginPath(); ctx.arc(x, y, nr, 0, TAU);
        if (st === 2) { ctx.fillStyle = INK; ctx.fill(); }
        else if (st === 3) { ctx.fillStyle = OR; ctx.fill(); }
        else { ctx.fillStyle = PAPER2; ctx.fill(); }
        ctx.strokeStyle = st === 4 ? OR : st === 3 ? OR : INK;
        ctx.lineWidth = st === 4 ? 2.5 : 1.6; ctx.stroke();
        if (st === 2) { ctx.fillStyle = LI; ctx.beginPath(); ctx.arc(x, y, nr * 0.32, 0, TAU); ctx.fill(); }
        if (st === 1) {
          const a0 = T * 6;
          ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(x, y, nr + 4, a0, a0 + 1.8); ctx.stroke();
        }
        if (st === 3) cross(ctx, x, y, nr * 0.38, WH, 2);
        if (st === 4) {
          // un-filling: shrinking ink disk
          const q = 1 - seg(ph, comp(k), comp(k) + 0.4);
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, nr * 0.85 * q, 0, TAU); ctx.fill();
        }
      }

      // labels
      if (ph > 5.1 && ph < 8.8) {
        ctx.globalAlpha = seg(ph, 5.1, 5.4) * (1 - seg(ph, 8.4, 8.8));
        label(ctx, 'compensate', nodes[6][0] + nr, nodes[6][1] + nr + 14, OR, 'right');
        ctx.globalAlpha = 1;
      }

      // attempted cycle edge F -> B (would form B -> D -> F -> B)
      if (ph > 8.6 && ph < 11.3) {
        const [fx, fy] = nodes[5], [bx, by] = nodes[1];
        const cx = (fx + bx) / 2, cyy = Math.max(s.top - 4, by - dy * 1.8);
        const draw = ease(seg(ph, 8.6, 9.3));
        const fade = 1 - seg(ph, 10.7, 11.3);
        const flash = ph > 9.3 && ph < 10.0 ? (Math.sin((ph - 9.3) * 22) > 0 ? 1 : 0) : ph >= 10.0 ? 1 : 0;
        ctx.globalAlpha = fade;
        ctx.strokeStyle = flash ? OR : INK; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
        ctx.beginPath();
        const N = 24;
        let lx = fx, ly = fy - nr;
        ctx.moveTo(lx, ly);
        for (let i = 1; i <= N * draw; i++) {
          const u = i / N, iu = 1 - u;
          lx = iu * iu * fx + 2 * iu * u * cx + u * u * bx;
          ly = iu * iu * (fy - nr) + 2 * iu * u * cyy + u * u * (by - nr);
          ctx.lineTo(lx, ly);
        }
        ctx.stroke(); ctx.setLineDash([]);
        if (draw >= 1) arrowHead(ctx, bx + 1, by - nr - 2, Math.PI / 2 + 0.6, 6, flash ? OR : INK);
        if (ph > 9.6) {
          const mx = 0.25 * fx + 0.5 * cx + 0.25 * bx, my = 0.25 * (fy - nr) + 0.5 * cyy + 0.25 * (by - nr);
          const pop = ease(seg(ph, 9.6, 9.8));
          ctx.fillStyle = PAPER2; ctx.beginPath(); ctx.arc(mx, my, 8 * pop, 0, TAU); ctx.fill();
          cross(ctx, mx, my, 5 * pop, OR, 2.4);
          label(ctx, 'cycle rejected', mx, my - 15, OR);
        }
        ctx.globalAlpha = 1;
      }
    },
  };

  /* ------------------------------------------------------------------ */
  /* 4. verdict-ai: parallel fetch -> writer -> critic -> refiner -> report */
  /* ------------------------------------------------------------------ */
  const VD_W = [0.82, 0.62, 0.88, 0.5, 0.72];
  const VD_FIX = [0, 0.7, 0, 0.66, 0];
  V['verdict-ai'] = {
    bg: CO,
    fg: WH,
    init(W, H) {
      const top = 48, bot = H - 76, ch = bot - top;
      const m = Math.max(14, W * 0.04);
      const bw = clamp(W * 0.085, 32, 46), bh = clamp(ch * 0.3, 40, 52);
      const cy = top + ch * 0.5;
      const sw = 26, shh = 20;
      const xs0 = m + sw / 2;
      const xEnd = W - m - bw / 2;
      const gap = (xEnd - (xs0 + sw / 2 + 14 + bw / 2)) / 3;
      const x1 = xs0 + sw / 2 + 14 + bw / 2;
      const xs = [x1, x1 + gap, x1 + 2 * gap, x1 + 3 * gap];
      const dyS = clamp(ch * 0.24, 24, 40);
      return { m, bw, bh, cy, sw, shh, xs0, xs, dyS, top };
    },
    draw(ctx, W, H, t, s, p) {
      const T = clock(s, t, p, 1.8);
      const { m, bw, bh, cy, sw, shh, xs0, xs, dyS } = s;
      const ph = mod(T + 8.2, 10);
      ctx.fillStyle = CO; ctx.fillRect(0, 0, W, H);
      const sy = [cy - dyS, cy + dyS];

      // edges
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let k = 0; k < 2; k++) { ctx.moveTo(xs0 + sw / 2, sy[k]); ctx.lineTo(xs[0] - bw / 2, cy); }
      for (let k = 0; k < 3; k++) { ctx.moveTo(xs[k] + bw / 2, cy); ctx.lineTo(xs[k + 1] - bw / 2, cy); }
      ctx.stroke();
      for (let k = 0; k < 3; k++) arrowHead(ctx, xs[k + 1] - bw / 2, cy, 0, 5, 'rgba(255,255,255,0.6)');

      // sources
      for (let k = 0; k < 2; k++) {
        const x = xs0 - sw / 2, y = sy[k] - shh / 2;
        rr(ctx, x, y, sw, shh, 3);
        ctx.strokeStyle = WH; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.beginPath();
        if (k === 0) {
          ctx.moveTo(x + 4, y + 14); ctx.lineTo(x + 9, y + 10); ctx.lineTo(x + 14, y + 12); ctx.lineTo(x + 21, y + 5);
        } else {
          ctx.moveTo(x + 5, y + 6); ctx.lineTo(x + 21, y + 6);
          ctx.moveTo(x + 5, y + 10); ctx.lineTo(x + 21, y + 10);
          ctx.moveTo(x + 5, y + 14); ctx.lineTo(x + 15, y + 14);
        }
        ctx.lineWidth = 1.2; ctx.stroke();
      }
      label(ctx, 'market data', m, sy[0] - shh / 2 - 9, WH, 'left');
      label(ctx, 'news', m, sy[1] + shh / 2 + 10, WH, 'left');

      // doc position
      const stops = [[1.3, 2.4], [3.2, 4.6], [5.4, 7.0], [7.8, 9.4]];
      let dx = xs[0], at = -1;
      if (ph < 1.3) dx = xs[0];
      else {
        for (let k = 0; k < 4; k++) {
          const [a, b] = stops[k];
          if (ph >= a && ph < b) { dx = xs[k]; at = k; break; }
          if (k < 3 && ph >= b && ph < stops[k + 1][0]) { dx = lerp(xs[k], xs[k + 1], ease((ph - b) / (stops[k + 1][0] - b))); break; }
          if (k === 3 && ph >= b) { dx = xs[3]; at = 3; }
        }
      }

      // stations
      const names = ['writer', 'critic', 'refiner', 'report'];
      for (let k = 0; k < 4; k++) {
        const active = at === k;
        rr(ctx, xs[k] - bw / 2, cy - bh / 2, bw, bh, 5);
        if (k === 3 && ph > 7.8) { ctx.fillStyle = 'rgba(255,255,255,' + (0.14 * seg(ph, 7.8, 8.2)).toFixed(3) + ')'; ctx.fill(); }
        ctx.strokeStyle = active ? WH : 'rgba(255,255,255,0.5)';
        ctx.lineWidth = active ? 2 : 1.4; ctx.stroke();
        label(ctx, names[k], xs[k], cy + bh / 2 + 11, active ? WH : 'rgba(255,255,255,0.75)');
      }

      // parallel fetch packets
      if (ph < 1.4) {
        const q = ease(seg(ph, 0.1, 1.25));
        ctx.fillStyle = WH;
        for (let k = 0; k < 2; k++) {
          const x = lerp(xs0 + sw / 2, xs[0] - bw / 2, q), y = lerp(sy[k], cy, q);
          ctx.globalAlpha = 1 - seg(ph, 1.25, 1.4);
          ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // document card
      if (ph >= 1.3) {
        const docked = at === 1 || at === 2;
        const sc = docked ? 1.15 : 1;
        const dw = Math.min(bw - 8, 26) * sc, dh = Math.min(bh - 10, 34) * sc;
        const x = dx - dw / 2, y = cy - dh / 2;
        const al = 1 - seg(ph, 9.4, 9.95);
        ctx.globalAlpha = al;
        rr(ctx, x, y, dw, dh, 2.5);
        ctx.fillStyle = WH; ctx.fill();
        const lx = x + dw * 0.14, lw = dw * 0.72, lh = Math.max(1.6, dh * 0.055);
        for (let i = 0; i < 5; i++) {
          const ly = y + dh * (0.18 + i * 0.16);
          let wq = ease(seg(ph, 1.4 + i * 0.18, 1.58 + i * 0.18));
          let width = VD_W[i];
          const flawed = VD_FIX[i] > 0;
          let strike = 0;
          if (flawed) {
            const mk = i === 1 ? 3.5 : 3.9; // critic marks
            const er = i === 1 ? 5.6 : 6.3; // refiner erase start
            strike = ease(seg(ph, mk, mk + 0.3)) * (1 - seg(ph, er, er + 0.3));
            if (ph >= er) {
              // erase then redraw clean
              const e1 = seg(ph, er, er + 0.3), r1 = ease(seg(ph, er + 0.3, er + 0.6));
              if (r1 > 0) { width = VD_FIX[i]; wq = r1; }
              else wq = 1 - e1;
            }
          }
          ctx.fillStyle = 'rgba(43,61,255,0.75)';
          ctx.fillRect(lx, ly - lh / 2, lw * width * wq, lh);
          if (strike > 0) {
            ctx.strokeStyle = OR; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(lx - 1, ly + 0.5); ctx.lineTo(lx - 1 + (lw * width + 2) * strike, ly - 0.5);
            ctx.stroke();
            // margin mark
            ctx.fillStyle = OR;
            ctx.beginPath(); ctx.arc(x + dw - 3, ly, 1.6 * strike, 0, TAU); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
    },
  };

  /* ------------------------------------------------------------------ */
  /* 5. Fraud scoring on a synthetic transaction stream                  */
  /* ------------------------------------------------------------------ */
  V['real-time-fraud-detection'] = {
    bg: FO,
    fg: PAPER,
    init(W, H) {
      const top = 48, bot = H - 76, ch = bot - top;
      const m = Math.max(14, W * 0.05);
      const bandY = top + ch * 0.42;
      const laneY = bandY + clamp(ch * 0.34, 34, 66);
      const x0 = m + 28, x1 = W - m - 34;
      const gateX = lerp(x0, x1, 0.46);
      const speed = (x1 - x0) / 5.5;
      const dt = 6 / speed;
      return { top, m, bandY, laneY, x0, x1, gateX, speed, dt };
    },
    draw(ctx, W, H, t, s, p) {
      const T = clock(s, t, p, 1.8) + 6;
      const { top, m, bandY, laneY, x0, x1, gateX, speed, dt } = s;
      ctx.fillStyle = FO; ctx.fillRect(0, 0, W, H);

      label(ctx, 'synthetic stream', m, top + 2, MU, 'left');

      // kafka source
      ctx.strokeStyle = 'rgba(236,232,223,0.6)'; ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) { rr(ctx, m, bandY - 12 + i * 8, 18, 6, 1.5); ctx.stroke(); }
      label(ctx, 'kafka', m + 9, bandY + 24, MU);
      // postgres sink
      cylinder(ctx, W - m - 12, bandY, 22, 26, 'rgba(236,232,223,0.6)', null, 1.2);
      label(ctx, 'postgres', W - m - 12, bandY + 24, MU, 'center');

      // baseline + flagged lane
      ctx.strokeStyle = 'rgba(236,232,223,0.14)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x0, bandY); ctx.lineTo(x1, bandY); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,79,26,0.4)'; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(gateX + 30, laneY); ctx.lineTo(x1, laneY); ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'flagged', gateX - 8, laneY, OR, 'right');

      // ticks
      const maxAge = (x1 - x0) / speed;
      const iEnd = Math.floor(T / dt), iStart = Math.ceil((T - maxAge) / dt);
      const pulseFlag = p && p.over ? 0.86 : 0.9;
      for (let i = iStart; i <= iEnd; i++) {
        const x = x0 + (T - i * dt) * speed;
        if (x < x0 || x > x1) continue;
        const h = 3 + hash(i) * hash(i + 7) * 30;
        const flagged = hash(i * 3 + 101) > pulseFlag;
        const score = flagged ? 0.8 + hash(i + 5) * 0.2 : hash(i + 5) * 0.55;
        let y = bandY, col = 'rgba(236,232,223,0.5)';
        if (x >= gateX) {
          col = 'rgba(236,232,223,0.85)';
          if (flagged) {
            const k = ease(seg(x, gateX + 4, gateX + 40));
            y = lerp(bandY, laneY, k);
            col = OR;
            const pr = seg(x, gateX, gateX + 26);
            if (pr < 1) {
              ctx.strokeStyle = 'rgba(255,79,26,' + (1 - pr).toFixed(3) + ')'; ctx.lineWidth = 1.5;
              ctx.beginPath(); ctx.arc(x, bandY, 4 + pr * 14, 0, TAU); ctx.stroke();
            }
          }
          // score bar
          const sb = 3 + score * 14, sbBase = y - h / 2 - 4;
          ctx.fillStyle = flagged ? OR : 'rgba(210,255,61,0.75)';
          ctx.fillRect(x - 1.2, sbBase - sb, 2.4, sb);
        }
        ctx.strokeStyle = col; ctx.lineWidth = flagged && x >= gateX ? 2 : 1.4;
        ctx.beginPath(); ctx.moveTo(x, y - h / 2); ctx.lineTo(x, y + h / 2); ctx.stroke();
      }

      // model gate
      const gh = 44;
      ctx.fillStyle = 'rgba(11,23,17,0.6)';
      ctx.fillRect(gateX - 5, bandY - gh / 2, 10, gh);
      ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gateX - 5, bandY - gh / 2); ctx.lineTo(gateX - 5, bandY + gh / 2);
      ctx.moveTo(gateX + 5, bandY - gh / 2); ctx.lineTo(gateX + 5, bandY + gh / 2);
      ctx.moveTo(gateX - 9, bandY - gh / 2); ctx.lineTo(gateX + 9, bandY - gh / 2);
      ctx.moveTo(gateX - 9, bandY + gh / 2); ctx.lineTo(gateX + 9, bandY + gh / 2);
      ctx.stroke();
      label(ctx, 'model', gateX, bandY - gh / 2 - 10, PAPER);
    },
  };

  /* ------------------------------------------------------------------ */
  /* 6. credit-risk-prediction: a fork of a teammate's repository        */
  /* ------------------------------------------------------------------ */
  V['credit-risk-prediction'] = {
    bg: PAPER,
    fg: INK,
    init(W, H) {
      const top = 48, bot = H - 76, ch = bot - top;
      const m = Math.max(16, W * 0.06);
      const cy = top + ch * 0.6;
      const gy = clamp(ch * 0.17, 18, 32);
      const N = clamp(Math.round((W - 2 * m) / 62), 5, 10);
      const xs = [];
      for (let i = 0; i < N; i++) xs.push(lerp(m + 6, W - m - 6, i / (N - 1)));
      return { m, top, mainY: cy - gy, forkY: cy + gy, xs, N };
    },
    draw(ctx, W, H, t, s, p) {
      const T = clock(s, t, p, 1);
      const { m, top, mainY, forkY, xs, N } = s;
      const L = 12, ph = mod(T, L);
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);

      // FORK badge
      ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
      const letters = 'FORK', sp = 11, bwid = sp * 4 + 16, bx = W - m - bwid, by = top;
      rr(ctx, bx, by, bwid, 24, 4);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < 4; i++) ctx.fillText(letters[i], bx + 8 + sp * (i + 0.5), by + 12.5);

      const fade = 1 - seg(ph, 11.0, 11.9);
      const grow = seg(ph, 0.2, 8.6) * (N - 1); // main head in commit units
      const fgrow = seg(ph, 1.0, 9.4) * (N - 1); // fork follows behind
      const hx = lerp(xs[0], xs[N - 1], grow / (N - 1));
      const fx = lerp(xs[0], xs[N - 1], fgrow / (N - 1));
      const sp0 = xs[1] - xs[0];
      const bendEnd = xs[0] + sp0 * 0.65;

      ctx.globalAlpha = fade;
      // main line
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(xs[0], mainY); ctx.lineTo(hx, mainY); ctx.stroke();
      // fork branch (curve off commit 0, then parallel)
      if (fgrow > 0) {
        ctx.strokeStyle = CO; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xs[0], mainY);
        const bq = clamp((fx - xs[0]) / (bendEnd - xs[0]), 0, 1);
        const N2 = 12;
        for (let i = 1; i <= N2 * bq; i++) {
          const u = i / N2;
          const x = lerp(xs[0], bendEnd, u);
          const y = lerp(mainY, forkY, ease(u));
          ctx.lineTo(x, y);
        }
        if (fx > bendEnd) ctx.lineTo(fx, forkY);
        ctx.stroke();
      }
      // mirror links + commits
      const hov = p && p.over ? p.x : -1e9;
      for (let i = 0; i < N; i++) {
        const x = xs[i];
        const pm = ease(seg(grow, i - 0.15, i + 0.1));
        const pf = i === 0 ? 0 : ease(seg(fgrow, i - 0.15, i + 0.1));
        const near = Math.abs(hov - x) < sp0 / 2;
        if (pf > 0) {
          const fresh = 1 - seg(fgrow, i + 0.1, i + 0.8);
          ctx.strokeStyle = near ? 'rgba(43,61,255,0.8)' : 'rgba(141,136,126,' + (0.25 + 0.5 * fresh).toFixed(3) + ')';
          ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
          ctx.beginPath(); ctx.moveTo(x, mainY + 6); ctx.lineTo(x, forkY - 6); ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath(); ctx.arc(x, forkY, 4.5 * pf, 0, TAU);
          ctx.fillStyle = PAPER; ctx.fill();
          ctx.strokeStyle = CO; ctx.lineWidth = near ? 2.4 : 1.8; ctx.stroke();
        }
        if (pm > 0) {
          ctx.fillStyle = INK;
          ctx.beginPath(); ctx.arc(x, mainY, (near ? 6 : 5) * pm, 0, TAU); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      label(ctx, 'upstream', xs[0] - 4, mainY - 15, INK, 'left');
      label(ctx, 'fork', xs[0] - 4, forkY + 4, CO, 'left');
    },
  };
})();
