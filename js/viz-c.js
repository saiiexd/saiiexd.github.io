/* viz-c.js: animated canvas pictures for 7 project tiles (vanilla JS, no libraries).
   Contract: window.VIZ[repo] = { bg, fg, init(W,H) -> state, draw(ctx,W,H,t,s,p) }.
   Every loop is timed so that the frame at t=8 (reduced motion) is the complete picture. */
(function () {
  const V = (window.VIZ = window.VIZ || {});

  const INK = '#111110', PAPER = '#ece8df', PAPER2 = '#f6f3ec', ORANGE = '#ff4f1a',
    COBALT = '#2b3dff', FOREST = '#0b1711', LIME = '#d2ff3d', GREY = '#8d887e', WHITE = '#ffffff';
  const MONO = '500 10px "JetBrains Mono", ui-monospace, monospace';
  // Top ~44px (badge row) and bottom ~70px (title bar) are covered: draw in the band between.
  const TOP = 46, BOT = 72;
  function band(H) { const y0 = TOP, y1 = H - BOT; return { y0, y1, B: y1 - y0, cy: (y0 + y1) / 2 }; }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const prog = (t, a, d) => clamp((t - a) / d, 0, 1);
  const eo = (x) => 1 - Math.pow(1 - x, 3);
  const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const lerp = (a, b, k) => a + (b - a) * k;
  function gauss(r) { return (r() + r() + r() + r() - 2) / 0.577; }
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  }
  function tick(ctx, x, y, sz, col, lw) {
    ctx.strokeStyle = col; ctx.lineWidth = lw || 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - sz * 0.5, y); ctx.lineTo(x - sz * 0.12, y + sz * 0.38); ctx.lineTo(x + sz * 0.55, y - sz * 0.42);
    ctx.stroke();
  }
  function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ---------------------------------------------------------------- 1 */
  V['llm-document-extraction'] = {
    bg: ORANGE, fg: INK,
    init(W, H) {
      const b = band(H);
      const rw = clamp(Math.min(b.B * 0.9 * 0.74, W * 0.32), 80, 150), rh = Math.min(clamp(b.B * 0.9, 96, 220), rw * 1.45);
      const gapc = clamp(W * 0.13, 34, 120), colW = 92;
      const x0 = (W - (rw + gapc + colW)) / 2;
      const rows = [
        { f: 0.08, x: 0.22, w: 0.56, field: 0, bold: true },
        { f: 0.16, x: 0.3, w: 0.4 },
        { f: 0.27, x: 0.1, w: 0.42, field: 1 },
        { f: 0.35, x: 0.1, w: 0.74, field: 2 },
        { f: 0.47, x: 0.1, w: 0.46, price: true },
        { f: 0.55, x: 0.1, w: 0.36, price: true },
        { f: 0.63, x: 0.1, w: 0.52, price: true },
        { f: 0.72, sep: true },
        { f: 0.81, x: 0.1, w: 0.28, field: 3, price: true, bold: true },
      ];
      return { rw, rh, rows, cx: x0 + rw / 2, cy: b.cy, colX: x0 + rw + gapc, keys: ['company', 'date', 'address', 'total'] };
    },
    draw(ctx, W, H, t, s, p) {
      const C = 9.5, ph = t % C;
      const fade = 1 - prog(ph, 8.9, 0.6);
      ctx.fillStyle = ORANGE; ctx.fillRect(0, 0, W, H);
      const { rw, rh, rows, cx, cy } = s;
      let ang = -0.07;
      if (p && p.over) ang += (p.x / W - 0.5) * 0.08;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const toWorld = (lx, ly) => [cx + lx * ca - ly * sa, cy + lx * sa + ly * ca];
      const scanStart = 0.6, scanDur = 2.6;
      const sp = prog(ph, scanStart, scanDur);

      // receipt
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(ang);
      const x0 = -rw / 2, y0 = -rh / 2;
      // shadow
      ctx.fillStyle = INK; ctx.globalAlpha = 0.18;
      ctx.fillRect(x0 + 5, y0 + 6, rw, rh - 6);
      ctx.globalAlpha = 1;
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x0 + rw, y0); ctx.lineTo(x0 + rw, y0 + rh - 6);
      const teeth = Math.max(6, Math.round(rw / 9)), tw = rw / teeth;
      for (let i = 0; i < teeth; i++) {
        ctx.lineTo(x0 + rw - tw * (i + 0.5), y0 + rh);
        ctx.lineTo(x0 + rw - tw * (i + 1), y0 + rh - 6);
      }
      ctx.closePath(); ctx.fill();
      const inW = rw;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], ly = y0 + 8 + r.f * (rh - 16);
        if (r.sep) {
          ctx.fillStyle = GREY; ctx.globalAlpha = 0.6;
          for (let x = x0 + 0.1 * inW; x < x0 + 0.9 * inW; x += 5) ctx.fillRect(x, ly, 2.5, 1);
          ctx.globalAlpha = 1; continue;
        }
        const lh = r.bold ? 4 : 3;
        const passed = r.field !== undefined && sp * 1.0 >= r.f;
        if (passed) {
          ctx.fillStyle = LIME; ctx.globalAlpha = fade;
          ctx.fillRect(x0 + r.x * inW - 3, ly - 3, r.w * inW + 6, lh + 6);
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = r.field !== undefined ? INK : GREY;
        ctx.globalAlpha = r.field !== undefined ? 0.75 : 0.7;
        ctx.fillRect(x0 + r.x * inW, ly, r.w * inW, lh);
        if (r.price) ctx.fillRect(x0 + 0.72 * inW, ly, 0.18 * inW, lh);
        ctx.globalAlpha = 1;
      }
      // scan line
      if (sp > 0 && sp < 1) {
        const sy = y0 + sp * rh;
        const a = Math.min(1, sp * 8, (1 - sp) * 8);
        ctx.globalAlpha = 0.18 * a; ctx.fillStyle = ORANGE;
        ctx.fillRect(x0 - 6, sy - 14, rw + 12, 14);
        ctx.globalAlpha = a; ctx.fillStyle = ORANGE;
        ctx.fillRect(x0 - 8, sy - 1, rw + 16, 2);
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // right column: JSON braces + key chips
      const colX = s.colX;
      const chipH = 16, gap = 5, cy0 = cy - (4 * (chipH + gap) - gap) / 2;
      const ba = prog(ph, 0.9, 0.4) * fade;
      ctx.font = MONO; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = 0.7 * ba;
      ctx.fillText('{', colX - 2, cy0 - 11);
      ctx.fillText('}', colX - 2, cy0 + 4 * (chipH + gap) + 5);
      ctx.globalAlpha = 1;
      for (let k = 0; k < 4; k++) {
        const r = rows.find((q) => q.field === k);
        const tk = scanStart + r.f * scanDur;
        const fp = eio(prog(ph, tk, 0.7));
        if (fp <= 0) continue;
        const ly = -rh / 2 + 8 + r.f * (rh - 16);
        const [sx, sy] = toWorld(-rw / 2 + r.x * rw, ly);
        const tx = colX + 8, ty = cy0 + k * (chipH + gap);
        const x = lerp(sx, tx, fp), y = lerp(sy, ty, fp) - Math.sin(fp * Math.PI) * 18;
        const label = '"' + s.keys[k] + '"';
        ctx.font = MONO;
        const cw = ctx.measureText(label).width + 30;
        const w = lerp(r.w * rw, cw, fp);
        ctx.globalAlpha = fade * Math.min(1, fp * 3);
        ctx.fillStyle = INK; rrect(ctx, x, y, w, chipH, 3); ctx.fill();
        if (fp > 0.6) {
          ctx.globalAlpha = fade * prog(fp, 0.6, 0.4);
          ctx.fillStyle = PAPER; ctx.textBaseline = 'middle';
          ctx.fillText(label, x + 8, y + chipH / 2 + 0.5);
          tick(ctx, x + w - 11, y + chipH / 2, 8, LIME, 1.6);
        }
        ctx.globalAlpha = 1;
      }
      ctx.textBaseline = 'alphabetic';
    },
  };

  /* ---------------------------------------------------------------- 2 */
  V['hybrid-rag-financial-qa'] = {
    bg: COBALT, fg: WHITE,
    init(W, H) {
      const b = band(H), Y0 = b.y0 + 4, BB = b.B - 6;
      const r = mulberry32(57638);
      const cl = [];
      for (let k = 0; k < 7; k++) {
        cl.push({ x: W * (0.15 + 0.7 * r()), y: Y0 + BB * (0.2 + 0.6 * r()), sx: W * (0.05 + 0.06 * r()), sy: BB * (0.08 + 0.09 * r()) });
      }
      const n = 600, xs = new Float32Array(n), ys = new Float32Array(n), al = new Float32Array(n), ph = new Float32Array(n), sz = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let x, y, tries = 0;
        do {
          const c = cl[i % 7];
          if (i % 11 === 0) { x = W * (0.06 + 0.88 * r()); y = Y0 + BB * r(); }
          else { x = c.x + gauss(r) * c.sx; y = c.y + gauss(r) * c.sy; }
          tries++;
        } while ((x < 10 || x > W - 10 || y < Y0 || y > Y0 + BB) && tries < 20);
        xs[i] = x; ys[i] = y; al[i] = 0.3 + 0.6 * r(); ph[i] = r() * 6.28; sz[i] = 1.2 + 0.9 * r();
      }
      const minD = clamp(W * 0.06, 20, 40), maxD = clamp(W * 0.22, 70, 140);
      const near = (qx, qy) => {
        const best = [-1, -1, -1, -1, -1], bd = [1e9, 1e9, 1e9, 1e9, 1e9];
        for (let i = 0; i < n; i++) {
          const dx = xs[i] - qx, dy = ys[i] - qy, d = Math.hypot(dx, dy);
          if (d < minD || d > maxD) continue;
          let a = Math.atan2(dy, dx) + Math.PI; // 0..2pi
          const k = Math.min(4, Math.floor(a / (Math.PI * 2 / 5)));
          const score = Math.abs(d - (minD + maxD) / 2);
          if (score < bd[k]) { bd[k] = score; best[k] = i; }
        }
        // fill empty sectors with the nearest unused dots
        const used = new Set(best.filter((i) => i >= 0));
        for (let k = 0; k < 5; k++) if (best[k] < 0) {
          let bi = -1, bv = 1e9;
          for (let i = 0; i < n; i++) { if (used.has(i)) continue; const d = (xs[i] - qx) ** 2 + (ys[i] - qy) ** 2; if (d < bv && d > minD * minD) { bv = d; bi = i; } }
          best[k] = bi; used.add(bi);
        }
        return best;
      };
      const qs = [];
      for (let k = 0; k < 8; k++) {
        const i = Math.floor(r() * n);
        const qx = clamp(xs[i] + (r() - 0.5) * 60, 30, W - 30), qy = clamp(ys[i] + (r() - 0.5) * 30, Y0 + 6, Y0 + BB - 6);
        // the fan reaches a little further than the 5 nearest: pick from the nearest ring
        qs.push({ x: qx, y: qy, hits: near(qx, qy) });
      }
      return { y0: b.y0, y1: b.y1, n, xs, ys, al, ph, sz, qs, near };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = COBALT; ctx.fillRect(0, 0, W, H);
      const C = 5, ph = t % C;
      const { n, xs, ys, al, sz } = s;
      ctx.fillStyle = WHITE;
      for (let i = 0; i < n; i++) {
        ctx.globalAlpha = al[i] * (0.75 + 0.25 * Math.sin(t * 1.3 + s.ph[i]));
        ctx.fillRect(xs[i] - sz[i] / 2, ys[i] - sz[i] / 2, sz[i], sz[i]);
      }
      ctx.globalAlpha = 1;
      let q, hits, live = false;
      if (p && p.over && p.y > s.y0 - 10 && p.y < s.y1 + 10) { q = { x: p.x, y: p.y }; hits = s.near(p.x, p.y); live = true; }
      else { q = s.qs[Math.floor(t / C) % s.qs.length]; hits = q.hits; }
      const fa = live ? 1 : prog(ph, 0.15, 0.3) * (1 - prog(ph, 4.3, 0.6));
      if (fa > 0) {
        for (let j = 0; j < hits.length; j++) {
          const bp = live ? 1 : eo(prog(ph, 0.5 + j * 0.12, 0.45));
          if (bp <= 0) continue;
          const dx = xs[hits[j]], dy = ys[hits[j]];
          ctx.strokeStyle = LIME; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.85 * fa;
          ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(lerp(q.x, dx, bp), lerp(q.y, dy, bp)); ctx.stroke();
          if (bp >= 1) {
            const pulse = 0.5 + 0.5 * Math.sin(t * 4 + j);
            ctx.globalAlpha = fa; ctx.fillStyle = WHITE;
            ctx.beginPath(); ctx.arc(dx, dy, 3.2, 0, 6.283); ctx.fill();
            ctx.globalAlpha = fa * (0.35 + 0.35 * pulse); ctx.strokeStyle = LIME; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(dx, dy, 7 + pulse * 2, 0, 6.283); ctx.stroke();
          }
        }
        // query point
        const qa = live ? 1 : eo(prog(ph, 0.15, 0.4));
        ctx.globalAlpha = fa; ctx.fillStyle = LIME;
        ctx.beginPath(); ctx.arc(q.x, q.y, 4.5 * qa, 0, 6.283); ctx.fill();
        const rp = (t * 0.8) % 1;
        ctx.globalAlpha = fa * (1 - rp) * 0.8; ctx.strokeStyle = LIME; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(q.x, q.y, 6 + rp * 14, 0, 6.283); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  };

  /* ---------------------------------------------------------------- 3 */
  V['business-analytics-decision-intelligence'] = {
    bg: FOREST, fg: '#e9f0e6',
    init(W, H) {
      const b = band(H);
      const N = 700, sel = Math.round((N * 763) / 2768);
      const R = Math.min(b.B * 0.48, W * 0.21);
      const cx = Math.min(W * 0.42, W - 8 - 84 - 33 - R), cy = b.cy;
      const c = R / Math.sqrt(N);
      const xs = new Float32Array(N), ys = new Float32Array(N), rs = new Float32Array(N);
      const ga = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < N; i++) {
        const r = c * Math.sqrt(i + 0.5), a = i * ga;
        xs[i] = cx + r * Math.cos(a); ys[i] = cy + r * Math.sin(a); rs[i] = r;
      }
      return { N, sel, R, cx, cy, c, xs, ys, rs, rSel: c * Math.sqrt(sel + 0.5) + c * 0.4 };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = FOREST; ctx.fillRect(0, 0, W, H);
      const C = 10, ph = t % C;
      const fade = 1 - prog(ph, 9.2, 0.7);
      const rp = eo(prog(ph, 0.6, 1.6));
      const rr = s.rSel * rp;
      const { N, xs, ys, rs } = s;
      const hov = p && p.over;
      for (let i = 0; i < N; i++) {
        const on = rs[i] <= rr && i < s.sel;
        let size = 1.7 + 0.35 * Math.sin(t * 2 - rs[i] * 0.06);
        let a;
        if (on) { ctx.fillStyle = LIME; a = fade; size += 0.8; }
        else { ctx.fillStyle = PAPER; a = 0.28; }
        if (hov) {
          const d2 = (xs[i] - p.x) ** 2 + (ys[i] - p.y) ** 2;
          if (d2 < 900) { const k = 1 - d2 / 900; size += 1.4 * k; a = Math.min(1, a + 0.5 * k); }
        }
        if (on && fade < 1) {
          // during the fade, draw the base dot underneath
          ctx.globalAlpha = 0.28 * (1 - fade); const f = ctx.fillStyle; ctx.fillStyle = PAPER;
          ctx.fillRect(xs[i] - 0.85, ys[i] - 0.85, 1.7, 1.7); ctx.fillStyle = f;
        }
        ctx.globalAlpha = a;
        ctx.fillRect(xs[i] - size / 2, ys[i] - size / 2, size, size);
      }
      // ripple ring
      const ring = prog(ph, 0.6, 2.2);
      if (ring > 0 && ring < 1) {
        ctx.globalAlpha = 0.7 * (1 - ring); ctx.strokeStyle = LIME; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(s.cx, s.cy, s.rSel * eo(ring) * 1.15 + 2, 0, 6.283); ctx.stroke();
      }
      if (rp >= 1) {
        ctx.globalAlpha = 0.45 * fade; ctx.strokeStyle = LIME; ctx.lineWidth = 1;
        ctx.setLineDash([2, 4]);
        ctx.beginPath(); ctx.arc(s.cx, s.cy, s.rSel + 3, 0, 6.283); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
      // leader line from the selected core to a tiny label
      const la = prog(ph, 2.0, 0.5) * fade;
      if (la > 0) {
        const ang = -0.5, r0 = s.rSel + 5;
        const sx = s.cx + Math.cos(ang) * r0, sy = s.cy + Math.sin(ang) * r0;
        const ex = s.cx + s.R + 14, ey = s.cy - s.R * 0.55;
        const lp = eo(prog(ph, 2.0, 0.5));
        ctx.globalAlpha = 0.8 * la; ctx.strokeStyle = LIME; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(sx, sy);
        ctx.lineTo(lerp(sx, ex, lp), lerp(sy, ey, lp)); ctx.lineTo(lerp(sx, ex, lp) + 14 * lp, lerp(sy, ey, lp)); ctx.stroke();
        ctx.font = MONO; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.globalAlpha = la; ctx.fillStyle = LIME;
        ctx.fillText('763 / 2,768', ex + 19, ey);
        ctx.fillStyle = '#e9f0e6'; ctx.globalAlpha = 0.55 * la;
        ctx.fillText('get £10 offer', ex + 19, ey + 14);
      }
      ctx.globalAlpha = 1;
    },
  };

  /* ---------------------------------------------------------------- 4 */
  V['medical-report-ai'] = {
    bg: PAPER, fg: INK,
    init(W, H) {
      const b = band(H);
      const r = mulberry32(4242);
      const pw = clamp(W * 0.3, 96, 180);
      const cw = clamp(W * 0.26, 88, 170), ch = 58, gap = clamp(W * 0.1, 30, 70);
      const ph = Math.min(b.B - 4, pw * 1.32);
      const px = Math.max(16, (W - (pw + gap + cw + 10 + 46)) / 2), py = b.cy - ph / 2;
      const lineGap = 8.5;
      const nl = Math.floor((ph - 26) / lineGap);
      const lines = [];
      for (let i = 0; i < nl; i++) lines.push({ y: py + 18 + i * lineGap, w: (i % 5 === 4 ? 0.45 : 0.62 + 0.33 * r()) });
      const hl = [];
      const picks = [1, 3, 5, 7, 9, 11].filter((i) => i < nl);
      for (let k = 0; k < picks.length; k++) {
        const L = lines[picks[k]];
        const st = 0.08 + r() * Math.max(0.05, L.w - 0.4), len = 0.18 + r() * 0.14;
        hl.push({ li: picks[k], st, len, type: k % 2 });
        L.hl = true;
      }
      const cx = px + pw + gap, cy = b.cy - 33;
      return { px, py, pw, ph, lines, hl, cw, ch, cx, cy };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
      const C = 9.2, ph = t % C;
      const fade = 1 - prog(ph, 8.6, 0.55);
      const { px, py, pw, lines, hl, cw, ch, cx, cy } = s;
      const pad = 12, iw = pw - pad * 2;
      // page
      ctx.fillStyle = INK; ctx.globalAlpha = 0.1; ctx.fillRect(px + 4, py + 5, pw, s.ph);
      ctx.globalAlpha = 1; ctx.fillStyle = WHITE; ctx.fillRect(px, py, pw, s.ph);
      ctx.fillStyle = INK; ctx.globalAlpha = 0.8; ctx.fillRect(px + pad, py + 8, iw * 0.4, 3.5);
      const flow = prog(ph, 2.8, 1.8);
      for (let i = 0; i < lines.length; i++) {
        const L = lines[i];
        ctx.fillStyle = GREY; ctx.globalAlpha = 0.65 * (1 - 0.55 * eio(flow) * fade);
        ctx.fillRect(px + pad, L.y, iw * L.w, 2.5);
      }
      // highlights
      for (let k = 0; k < hl.length; k++) {
        const h = hl[k], L = lines[h.li];
        const hp = eo(prog(ph, 0.5 + k * 0.35, 0.3));
        if (hp <= 0) continue;
        ctx.globalAlpha = 0.9 * fade;
        ctx.fillStyle = h.type ? COBALT : ORANGE;
        ctx.fillRect(px + pad + iw * h.st, L.y - 2, iw * h.len * hp, 6.5);
      }
      // ghost lines flowing into the summary card
      const sl = [0, 1, 2].map((j) => ({ x: cx + 10, y: cy + 22 + j * 11, w: (cw - 20) * [0.9, 0.78, 0.55][j] }));
      for (let i = 0; i < lines.length; i++) {
        const gp = eio(prog(ph, 2.8 + i * 0.07, 0.8));
        if (gp <= 0 || gp >= 1) continue;
        const L = lines[i], tg = sl[i % 3];
        ctx.globalAlpha = 0.55 * (1 - gp);
        ctx.fillStyle = GREY;
        ctx.fillRect(lerp(px + pad, tg.x, gp), lerp(L.y, tg.y, gp), lerp(iw * L.w, tg.w, gp), 2.5);
      }
      // arrow
      ctx.globalAlpha = 0.7; ctx.strokeStyle = GREY; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      const ax = (px + pw + cx) / 2, ay = cy + ch / 2;
      ctx.beginPath(); ctx.moveTo(ax - 4, ay - 5); ctx.lineTo(ax + 2, ay); ctx.lineTo(ax - 4, ay + 5); ctx.stroke();
      // summary card
      const ca = prog(ph, 2.7, 0.4) * fade;
      if (ca > 0) {
        ctx.globalAlpha = ca;
        ctx.font = MONO; ctx.fillStyle = GREY; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('summary', cx, cy - 6);
        ctx.fillStyle = INK; ctx.globalAlpha = 0.1 * ca; ctx.fillRect(cx + 3, cy + 4, cw, ch);
        ctx.globalAlpha = ca; ctx.fillStyle = WHITE; ctx.fillRect(cx, cy, cw, ch);
        ctx.fillStyle = INK; ctx.fillRect(cx, cy, 3, ch);
        ctx.fillRect(cx + 10, cy + 10, (cw - 20) * 0.35, 3);
        const lp = eo(prog(ph, 3.0, 1.4));
        for (let j = 0; j < 3; j++) {
          ctx.fillStyle = INK; ctx.globalAlpha = 0.6 * ca;
          ctx.fillRect(sl[j].x, sl[j].y, sl[j].w * lp, 3);
        }
      }
      // entity chips
      const chx = cx + cw + 10;
      const chw = Math.min(46, W - chx - 12);
      for (let k = 0; k < hl.length; k++) {
        const h = hl[k], L = lines[h.li];
        const fp = eio(prog(ph, 3.4 + k * 0.15, 0.6));
        if (fp <= 0) continue;
        const sx = px + pad + iw * h.st, sy = L.y - 2;
        const tx = chx, ty = cy + k * 11;
        const w = lerp(iw * h.len, chw * (h.type ? 0.8 : 1), fp);
        ctx.globalAlpha = fade;
        ctx.fillStyle = h.type ? COBALT : ORANGE;
        rrect(ctx, lerp(sx, tx, fp), lerp(sy, ty, fp), w, lerp(6.5, 8, fp), 4); ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };

  /* ---------------------------------------------------------------- 5 */
  V['ai-rubric-generator'] = {
    bg: LIME, fg: INK,
    init(W, H) {
      const b = band(H);
      const m = 16, Lw = 12 + 12 * 6.05;
      const cardW = clamp(W * 0.2, 56, 128), g = clamp(W * 0.05, 12, 36);
      const D = Math.max(70, Math.min(b.B * 0.92, W - 2 * m - cardW - Lw - 2 * g));
      const total = cardW + g + D + g + Lw, x0 = (W - total) / 2;
      const cy = b.cy;
      const thick = D * 0.17, R = D / 2 - thick / 2;
      const cardH = Math.min(b.B * 0.94, cardW * 1.35);
      const w = [40, 25, 20, 15], lab = ['relevance', 'depth', 'structure', 'clarity'];
      const arcs = []; let a0 = -Math.PI / 2;
      for (let i = 0; i < 4; i++) { const a1 = a0 + (w[i] / 100) * Math.PI * 2; arcs.push({ a0, a1 }); a0 = a1; }
      return { cardX: x0, cardW, cardH, cardY: cy - cardH / 2, cx: x0 + cardW + g + D / 2, cy, R, thick, lx: x0 + cardW + g + D + g, w, lab, arcs };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = LIME; ctx.fillRect(0, 0, W, H);
      const C = 9.6, ph = t % C;
      const fade = 1 - prog(ph, 9.0, 0.6);
      const shade = [1, 0.72, 0.48, 0.28];
      const { cx, cy, R, thick, arcs } = s;
      let hi = -1;
      if (p && p.over) {
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
        if (d > R - thick && d < R + thick) {
          let a = Math.atan2(dy, dx); if (a < -Math.PI / 2) a += Math.PI * 2;
          for (let i = 0; i < 4; i++) if (a >= arcs[i].a0 && a < arcs[i].a1) hi = i;
        }
      }
      // faint track
      ctx.strokeStyle = INK; ctx.globalAlpha = 0.08; ctx.lineWidth = thick;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.stroke();
      const gap = 0.035;
      for (let i = 0; i < 4; i++) {
        const ap = eio(prog(ph, 0.5 + i * 0.8, 0.7));
        if (ap <= 0) continue;
        const a0 = arcs[i].a0 + gap / 2, a1 = arcs[i].a1 - gap / 2;
        ctx.globalAlpha = shade[i] * fade; ctx.strokeStyle = INK; ctx.lineCap = 'butt';
        ctx.lineWidth = thick + (hi === i ? 6 : 0);
        ctx.beginPath(); ctx.arc(cx, cy, R, a0, a0 + (a1 - a0) * ap); ctx.stroke();
      }
      ctx.globalAlpha = 0.6; ctx.font = MONO; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('weights', cx, cy);
      // legend
      ctx.textAlign = 'left';
      for (let i = 0; i < 4; i++) {
        const la = prog(ph, 0.9 + i * 0.8, 0.3) * fade;
        const y = cy - 27 + i * 18;
        ctx.globalAlpha = shade[i] * la; ctx.fillStyle = INK;
        ctx.fillRect(s.lx, y - 3.5, 7, 7);
        ctx.globalAlpha = la * (hi === -1 || hi === i ? 1 : 0.45);
        ctx.fillText(s.lab[i] + ' ' + s.w[i], s.lx + 12, y + 0.5);
      }
      // essay card
      const { cardX: x, cardY: y, cardW: w, cardH: h } = s;
      ctx.globalAlpha = 1; ctx.fillStyle = INK; ctx.globalAlpha = 0.12; ctx.fillRect(x + 4, y + 5, w, h);
      ctx.globalAlpha = 1; ctx.fillStyle = PAPER2; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = INK; ctx.globalAlpha = 0.85; ctx.fillRect(x + 9, y + 10, w * 0.45, 3.5);
      const rowsTop = y + 24, rowGap = (h - 34) / 4;
      for (let i = 0; i < 4; i++) {
        const done = prog(ph, 0.5 + i * 0.8 + 0.7, 0.2) * fade;
        const gy = rowsTop + i * rowGap;
        for (let j = 0; j < 2; j++) {
          ctx.fillStyle = done > 0.5 ? INK : GREY;
          ctx.globalAlpha = done > 0.5 ? 0.55 : 0.6;
          ctx.fillRect(x + 9, gy + j * 7, (w - 34) * (j ? 0.62 : 0.95), 2.5);
        }
        ctx.globalAlpha = 0.35; ctx.strokeStyle = INK; ctx.lineWidth = 1;
        ctx.strokeRect(x + w - 17.5, gy - 2.5, 10, 10);
        if (done > 0) { ctx.globalAlpha = done; tick(ctx, x + w - 12.5, gy + 2.5, 8, INK, 1.7); }
      }
      ctx.globalAlpha = 1;
    },
  };

  /* ---------------------------------------------------------------- 6 */
  V['offline-ocr'] = {
    bg: INK, fg: PAPER,
    init(W, H) {
      const b = band(H);
      const cols = 28, rows = 20;
      const cs = clamp(Math.floor(Math.min((W * 0.44) / cols, (b.B - 30) / rows)), 3, 8);
      const bw = cols * cs, bh = rows * cs;
      const gapJ = clamp(W * 0.07, 18, 44), jW = clamp(W * 0.3, 90, 220);
      const bx = Math.max(16, (W - (bw + gapJ + jW)) / 2), by = b.cy - bh / 2 + 4;
      const r = mulberry32(1999);
      const ink = new Uint8Array(cols * rows);
      const bands = [[3, 4], [9, 4], [15, 3]];
      for (const [r0, bhgt] of bands) {
        let c = 2;
        const end = cols - 2 - Math.floor(r() * 6);
        while (c < end - 3) {
          const wl = 2 + Math.floor(r() * 3);
          for (let g = 0; g < wl && c + 3 <= end; g++) {
            for (let yy = 0; yy < bhgt; yy++) for (let xx = 0; xx < 3; xx++) {
              const stroke = xx === 0 && r() < 0.7;
              if (stroke || r() < 0.45) ink[(r0 + yy) * cols + c + xx] = 1;
            }
            c += 4;
          }
          c += 2;
        }
      }
      const v = new Float32Array(cols * rows), th = new Uint8Array(cols * rows), fl = new Float32Array(cols * rows);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const light = 0.86 - 0.14 * (x / cols) * (y / rows) - 0.05 * (y / rows);
        v[i] = ink[i] ? 0.3 + (r() - 0.5) * 0.2 : light + (r() - 0.5) * 0.18;
        th[i] = v[i] < 0.55 ? 0 : 1;
        fl[i] = r() * 6.28;
      }
      const jx = bx + bw + gapJ;
      const jx2 = Math.min(W - 16, jx + jW);
      const jl = [];
      for (let k = 0; k < 4; k++) jl.push({ kw: 16 + r() * 14, vw: 0.4 + r() * 0.55 });
      return { cols, rows, cs, bw, bh, bx, by, v, th, fl, jx, jx2, jl };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
      const C = 9.6, ph = t % C;
      const fadeAll = prog(ph, 0, 0.3) * (1 - prog(ph, 9.1, 0.45));
      const { cols, rows, cs, bw, bh, bx, by, v, th, fl } = s;
      const wp = eio(prog(ph, 0.6, 1.6));
      const wx = bx + bw * wp;
      ctx.fillStyle = PAPER;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = y * cols + x, X = bx + x * cs, Y = by + y * cs;
        let a;
        if (X + cs / 2 < wx) a = th[i];
        else a = v[i] + 0.04 * Math.sin(t * 4 + fl[i]);
        if (a <= 0.02) continue;
        ctx.globalAlpha = a * fadeAll;
        ctx.fillRect(X, Y, cs - 0.4, cs - 0.4);
      }
      ctx.globalAlpha = 0.5; ctx.strokeStyle = GREY; ctx.lineWidth = 1;
      ctx.strokeRect(bx - 3.5, by - 3.5, bw + 7, bh + 7);
      if (wp > 0 && wp < 1) {
        const la = Math.min(1, wp * 10, (1 - wp) * 10) * fadeAll;
        ctx.globalAlpha = la; ctx.fillStyle = LIME;
        ctx.fillRect(wx - 0.75, by - 9, 1.5, bh + 18);
        ctx.font = MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('otsu', wx, by - 13);
      }
      // JSON output
      const { jx, jx2, jl } = s;
      const ja = prog(ph, 2.3, 0.3) * fadeAll;
      if (ja > 0) {
        ctx.globalAlpha = ja; ctx.strokeStyle = PAPER; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        const y0 = by + 4, y1 = by + bh - 4, ym = (y0 + y1) / 2, bwid = 6;
        const brace = (x, d) => {
          ctx.beginPath();
          ctx.moveTo(x + d * bwid, y0);
          ctx.quadraticCurveTo(x, y0, x, y0 + bwid);
          ctx.lineTo(x, ym - bwid);
          ctx.quadraticCurveTo(x, ym, x - d * bwid, ym);
          ctx.quadraticCurveTo(x, ym, x, ym + bwid);
          ctx.lineTo(x, y1 - bwid);
          ctx.quadraticCurveTo(x, y1, x + d * bwid, y1);
          ctx.stroke();
        };
        brace(jx + bwid, 1);
        brace(jx2 - bwid, -1);
        const ix = jx + bwid * 2 + 8, iw = jx2 - bwid * 2 - 8 - ix;
        const lg = Math.min(18, (y1 - y0 - 20) / 4);
        const top = ym - (lg * 3) / 2;
        let cursor = null;
        for (let k = 0; k < jl.length; k++) {
          const lp = prog(ph, 2.5 + k * 0.55, 0.5);
          if (lp <= 0) continue;
          const y = top + k * lg - 1.5;
          const kw = Math.min(jl[k].kw, iw * 0.3), vmax = (iw - kw - 10) * jl[k].vw;
          const kp = Math.min(1, lp * 2.2), vp = prog(lp, 0.4, 0.6);
          ctx.fillStyle = GREY; ctx.globalAlpha = ja;
          ctx.fillRect(ix, y, kw * kp, 3);
          if (kp >= 1) { ctx.fillStyle = PAPER; ctx.fillRect(ix + kw + 3, y, 2, 3); }
          ctx.fillStyle = PAPER; ctx.fillRect(ix + kw + 9, y, vmax * vp, 3);
          cursor = [lp < 1 ? (vp > 0 ? ix + kw + 9 + vmax * vp : ix + kw * kp) + 3 : ix + kw + 9 + vmax + 3, y];
        }
        if (cursor && Math.sin(t * 7) > -0.2) {
          ctx.fillStyle = LIME; ctx.globalAlpha = ja; ctx.fillRect(cursor[0], cursor[1] - 3, 5, 9);
        }
      }
      ctx.globalAlpha = 1;
    },
  };

  /* ---------------------------------------------------------------- 7 */
  V['ai-workspace'] = {
    bg: PAPER2, fg: INK,
    init(W, H) {
      const bd = band(H);
      const gap = clamp(W * 0.07, 18, 56);
      const colW = clamp((W - 32 - 2 * gap) / 3, 78, 140);
      const total = 3 * colW + 2 * gap, x0 = (W - total) / 2;
      const fh = bd.B < 140 ? 7 : 8, hh = 17;
      const hgt = (n) => hh + 6 + n * fh;
      const hR = hgt(2);
      const vg = clamp((bd.B - 3 * hR) / 2, 4, 18);
      const rTot = 3 * hR + 2 * vg, yR = bd.cy - rTot / 2;
      const mid = yR + rTot / 2;
      const boxes = [
        { name: 'users', x: x0, w: colW, n: 3, fk: -1, t0: 0.3 },
        { name: 'workspaces', x: x0 + colW + gap, w: colW, n: 3, fk: 1, t0: 1.5 },
        { name: 'notes', x: x0 + 2 * (colW + gap), w: colW, n: 2, fk: 1, t0: 2.75 },
        { name: 'tasks', x: x0 + 2 * (colW + gap), w: colW, n: 2, fk: 1, t0: 2.95 },
        { name: 'documents', x: x0 + 2 * (colW + gap), w: colW, n: 2, fk: 1, t0: 3.15 },
      ];
      boxes[0].h = hgt(3); boxes[0].y = mid - boxes[0].h / 2;
      boxes[1].h = hgt(3); boxes[1].y = mid - boxes[1].h / 2;
      for (let k = 0; k < 3; k++) { boxes[2 + k].h = hR; boxes[2 + k].y = yR + k * (hR + vg); }
      const r = mulberry32(77);
      for (const b of boxes) b.fw = Array.from({ length: b.n }, () => 0.35 + r() * 0.4);
      // connectors as polylines
      const conns = [];
      const b0 = boxes[0], b1 = boxes[1];
      conns.push({ pts: [[b0.x + b0.w, b0.y + b0.h / 2], [b1.x, b1.y + b1.h / 2]], t0: 0.95 });
      for (let k = 0; k < 3; k++) {
        const c = boxes[2 + k], sx = b1.x + b1.w, sy = b1.y + b1.h / 2, ex = c.x, ey = c.y + c.h / 2, mx = (sx + ex) / 2;
        conns.push({ pts: [[sx, sy], [mx, sy], [mx, ey], [ex, ey]], t0: 2.15 + k * 0.2 });
      }
      for (const c of conns) {
        let L = 0; c.seg = [];
        for (let i = 1; i < c.pts.length; i++) { const d = Math.hypot(c.pts[i][0] - c.pts[i - 1][0], c.pts[i][1] - c.pts[i - 1][1]); c.seg.push(d); L += d; }
        c.L = L;
      }
      return { boxes, conns, fh, hh };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = PAPER2; ctx.fillRect(0, 0, W, H);
      const C = 10, ph = t % C;
      const fade = 1 - prog(ph, 9.3, 0.6);
      // dot grid
      ctx.fillStyle = GREY; ctx.globalAlpha = 0.28;
      for (let y = 10; y < H; y += 20) for (let x = 10; x < W; x += 20) ctx.fillRect(x, y, 1, 1);
      // tag
      ctx.globalAlpha = 1; ctx.font = MONO; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText('scaffold').width + 14;
      const u = s.boxes[0], tgx = Math.round(u.x) + 0.5, tgy = Math.round(u.y - 27) + 0.5;
      ctx.strokeStyle = INK; ctx.lineWidth = 1; rrect(ctx, tgx, tgy, tw, 17, 8.5); ctx.stroke();
      ctx.fillStyle = INK; ctx.fillText('scaffold', tgx + 7, tgy + 9);
      // connectors
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const c of s.conns) {
        const cp = eio(prog(ph, c.t0, 0.65));
        if (cp <= 0) continue;
        ctx.globalAlpha = 0.75 * fade;
        let rem = c.L * cp;
        ctx.beginPath(); ctx.moveTo(c.pts[0][0], c.pts[0][1]);
        for (let i = 1; i < c.pts.length && rem > 0; i++) {
          const d = c.seg[i - 1], k = Math.min(1, rem / d);
          ctx.lineTo(lerp(c.pts[i - 1][0], c.pts[i][0], k), lerp(c.pts[i - 1][1], c.pts[i][1], k));
          rem -= d;
        }
        ctx.stroke();
        if (cp >= 1) {
          // crow's foot (one-to-many) at the child end
          const [ex, ey] = c.pts[c.pts.length - 1];
          ctx.beginPath();
          ctx.moveTo(ex - 7, ey); ctx.lineTo(ex, ey - 4.5);
          ctx.moveTo(ex - 7, ey); ctx.lineTo(ex, ey + 4.5);
          ctx.moveTo(ex - 7, ey); ctx.lineTo(ex, ey);
          ctx.stroke();
          const [sx, sy] = c.pts[0];
          ctx.beginPath(); ctx.moveTo(sx + 4, sy - 4); ctx.lineTo(sx + 4, sy + 4); ctx.stroke();
        }
      }
      // boxes
      for (const b of s.boxes) {
        const bp = prog(ph, b.t0, 0.5);
        if (bp <= 0) continue;
        const fp = prog(ph, b.t0 + 0.35, 0.45);
        const hov = p && p.over && p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h;
        const per = 2 * (b.w + b.h);
        if (fp > 0) {
          ctx.globalAlpha = fade * fp;
          if (hov) { ctx.fillStyle = ORANGE; ctx.fillRect(b.x + 3, b.y + 3, b.w, b.h); }
          ctx.fillStyle = WHITE; ctx.fillRect(b.x, b.y, b.w, b.h);
        }
        ctx.globalAlpha = fade; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
        ctx.setLineDash([per * eio(bp), per]);
        ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
        ctx.setLineDash([]);
        if (fp > 0) {
          ctx.globalAlpha = fade * fp;
          ctx.fillStyle = INK; ctx.fillRect(b.x, b.y + s.hh, b.w, 1);
          ctx.font = MONO; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(b.name, b.x + 8, b.y + s.hh / 2 + 1);
          for (let i = 0; i < b.n; i++) {
            const fy = b.y + s.hh + 5 + i * s.fh;
            const gw = (b.w - 30) * b.fw[i] * eo(prog(ph, b.t0 + 0.55 + i * 0.12, 0.4));
            ctx.fillStyle = i === 0 ? ORANGE : i === b.fk ? COBALT : GREY;
            ctx.fillRect(b.x + 8, fy, 4, 4);
            ctx.fillStyle = GREY; ctx.globalAlpha = fade * fp * 0.7;
            ctx.fillRect(b.x + 16, fy + 0.75, gw, 2.5);
            ctx.globalAlpha = fade * fp;
          }
        }
      }
      ctx.globalAlpha = 1;
    },
  };
})();
