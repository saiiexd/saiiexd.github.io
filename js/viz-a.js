/* viz-a.js — animated canvas pictures for six project tiles.
   Contract: window.VIZ[repo] = { bg, fg, init(W,H), draw(ctx,W,H,t,s,p) }.
   Only real numbers are printed; dot positions/orbits are illustrative. */
(function () {
  const V = (window.VIZ = window.VIZ || {});

  const INK = '#111110', PAPER = '#ece8df', PAPER2 = '#f6f3ec', ORANGE = '#ff4f1a',
    COBALT = '#2b3dff', FOREST = '#0b1711', LIME = '#d2ff3d', GREY = '#8d887e', WHITE = '#ffffff';
  const FONT = '500 10px "JetBrains Mono", ui-monospace, monospace';
  const TAU = Math.PI * 2;
  // Badge row covers the top ~44px, title overlay the bottom ~70px.
  const TOPB = 46, BOTB = 72;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const easeOut = (x) => { x = clamp(x, 0, 1); return 1 - (1 - x) * (1 - x) * (1 - x); };
  const easeBack = (x) => { x = clamp(x, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
  }

  // Small pill tooltip, kept inside the canvas and above the title overlay.
  function tip(ctx, text, x, y, W, H, bg, fg) {
    ctx.font = FONT;
    const tw = ctx.measureText(text).width, pw = tw + 12, ph = 18;
    let px = clamp(x - pw / 2, 4, W - pw - 4);
    let py = y - ph - 8;
    if (py < TOPB) py = y + 10;
    py = clamp(py, TOPB, H - BOTB - ph);
    ctx.fillStyle = bg;
    rrect(ctx, px, py, pw, ph, 4); ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, px + 6, py + ph / 2 + 0.5);
  }

  /* 1. LLM reliability: four 60-dot grids, same answers, four graders */
  V['llm-reliability-and-evaluation-platform'] = {
    bg: INK, fg: PAPER,
    init(W, H) {
      const groups = [
        { a: 'closed book', b: ['closed', 'book'], n: 8 },
        { a: 'exact match', b: ['exact', 'match'], n: 18 },
        { a: 'SQuAD match', b: ['SQuAD', 'match'], n: 26 },
        { a: 'LLM judge', b: ['LLM', 'judge'], n: 35 },
      ];
      const padX = 14, gw = (W - padX * 2) / 4;
      const oneLine = gw >= 84;
      const L = oneLine ? 14 : 26;
      const gy1 = H - BOTB - 2 - L - 6;
      const room = gy1 - TOPB - 20; // space for count labels
      const wCap = Math.min((gw * 0.78) / 6, 15);
      const bracket = (room - 24) / 10 >= Math.min(8.5, wCap);
      const pitch = Math.min((bracket ? room - 24 : room) / 10, wCap);
      const r = pitch * 0.34;
      const cx = [];
      for (let g = 0; g < 4; g++) cx.push(padX + gw * (g + 0.5));
      const top = gy1 - pitch * 10;
      // Dot k: fill from bottom-left, row-major, so passed dots read as a bar.
      const dx = new Float32Array(60), dy = new Float32Array(60);
      for (let k = 0; k < 60; k++) {
        dx[k] = (k % 6 - 2.5) * pitch;
        dy[k] = gy1 - (Math.floor(k / 6) + 0.5) * pitch;
      }
      return { groups, gw, oneLine, gy1, pitch, r, cx, top, dx, dy, padX, bracket };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
      const { groups, cx, dx, dy, r, top, gy1, gw, oneLine, pitch } = s;
      let hov = -1;
      if (p && p.over && p.y < H - 70) hov = clamp(Math.floor((p.x - s.padX) / gw), 0, 3);

      // "retrieval" bracket over groups 1..3
      const by = top - 26;
      const bx0 = cx[1] - 3 * pitch, bx1 = cx[3] + 3 * pitch;
      const ba = easeOut((t - 1.6) / 0.6);
      if (ba > 0 && s.bracket) {
        ctx.globalAlpha = ba;
        ctx.strokeStyle = GREY; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx0, by + 4); ctx.lineTo(bx0, by); ctx.lineTo(bx1, by); ctx.lineTo(bx1, by + 4);
        ctx.stroke();
        ctx.font = FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        const lab = '+ retrieval', lw = ctx.measureText(lab).width + 10, mx = (bx0 + bx1) / 2;
        ctx.fillStyle = INK; ctx.fillRect(mx - lw / 2, by - 6, lw, 8);
        ctx.fillStyle = GREY; ctx.fillText(lab, mx, by + 4);
        // thin divider between closed book and retrieval columns
        ctx.setLineDash([2, 3]);
        const sx = (cx[0] + cx[1]) / 2;
        ctx.beginPath(); ctx.moveTo(sx, top - 4); ctx.lineTo(sx, gy1 + 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      for (let g = 0; g < 4; g++) {
        const G = groups[g];
        const tL = 2.0 + g * 0.8;
        for (let k = 0; k < 60; k++) {
          const t0 = g * 0.15 + k * 0.012;
          const e = easeOut((t - t0) / 0.5);
          if (e <= 0) continue;
          const x = cx[g] + dx[k];
          const y = -10 + (dy[k] + 10) * e;
          const lit = k < G.n && t >= tL + k * (0.6 / G.n);
          if (lit) {
            const sh = t > 5.6 ? 0.82 + 0.18 * Math.sin(t * 2 - k * 0.35 - g) : 1;
            ctx.globalAlpha = sh;
            ctx.fillStyle = ORANGE;
          } else {
            ctx.globalAlpha = 0.2 * e + (hov === g ? 0.1 : 0);
            ctx.fillStyle = PAPER;
          }
          ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;

        // count above the column (counts up while lighting)
        if (t >= tL) {
          const c = Math.min(G.n, Math.ceil(((t - tL) / 0.6) * G.n));
          ctx.font = hov === g ? FONT : '600 13px "JetBrains Mono", ui-monospace, monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = hov === g ? ORANGE : PAPER;
          ctx.fillText(hov === g ? c + ' / 60 passed' : String(c), cx[g], top - 7);
        }
        // label below
        ctx.font = FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillStyle = hov === g ? PAPER : GREY;
        if (oneLine) ctx.fillText(G.a, cx[g], gy1 + 6);
        else { ctx.fillText(G.b[0], cx[g], gy1 + 5); ctx.fillText(G.b[1], cx[g], gy1 + 17); }
      }
    },
  };

  /* 2. Customer support AI: 10x10 confusion matrix heatmap */
  const CM = [[330,68,0,0,1,12,0,0,0,74],[9,379,0,0,6,85,0,1,1,266],[2,16,5,0,1,23,0,0,0,20],[0,13,0,14,2,15,0,0,0,50],[2,54,0,0,197,37,0,0,3,296],[4,74,0,0,7,443,1,0,3,381],[9,29,0,0,3,47,58,0,0,99],[6,38,0,0,4,26,0,16,0,63],[0,13,0,0,4,14,0,0,89,85],[4,72,0,0,10,73,0,0,5,1288]];
  V['customer-support-ai'] = {
    bg: PAPER2, fg: INK,
    init(W, H) {
      const top = TOPB + 4, bottom = H - BOTB - 6;
      const size = Math.min(bottom - top, W - 150);
      const cell = Math.floor(size / 10);
      const mw = cell * 10;
      const mx = Math.round((W - mw) / 2), my = Math.round(top + (bottom - top - mw) / 2);
      const a = new Float32Array(100);
      for (let i = 0; i < 10; i++) {
        let sum = 0;
        for (let j = 0; j < 10; j++) sum += CM[i][j];
        for (let j = 0; j < 10; j++) a[i * 10 + j] = CM[i][j] === 0 ? 0.035 : 0.08 + 0.92 * Math.pow(CM[i][j] / sum, 0.55);
      }
      return { cell, mw, mx, my, a };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = PAPER2; ctx.fillRect(0, 0, W, H);
      const { cell, mw, mx, my, a } = s;
      const g = cell > 12 ? 2 : 1;
      let hi = -1, hj = -1;
      if (p && p.over) {
        const j = Math.floor((p.x - mx) / cell), i = Math.floor((p.y - my) / cell);
        if (i >= 0 && i < 10 && j >= 0 && j < 10) { hi = i; hj = j; }
      }
      for (let i = 0; i < 10; i++) {
        for (let j = 0; j < 10; j++) {
          const e = easeOut((t - 0.15 - (i + j) * 0.07) / 0.45);
          if (e <= 0) continue;
          const x = mx + j * cell, y = my + i * cell;
          let al = a[i * 10 + j] * e;
          if (hi >= 0 && i !== hi && j !== hj) al *= 0.45;
          ctx.globalAlpha = al;
          ctx.fillStyle = i === j ? ORANGE : INK;
          ctx.fillRect(x + g / 2, y + g / 2, cell - g, cell - g);
        }
      }
      ctx.globalAlpha = 1;
      // diagonal outlines with a gentle travelling pulse
      ctx.strokeStyle = ORANGE; ctx.lineWidth = 1.5;
      for (let k = 0; k < 10; k++) {
        const e = easeOut((t - 0.15 - 2 * k * 0.07) / 0.45);
        if (e <= 0) continue;
        ctx.globalAlpha = e * (t > 2 ? 0.55 + 0.45 * Math.sin(t * 2.2 - k * 0.6) : 1);
        ctx.strokeRect(mx + k * cell + 0.75, my + k * cell + 0.75, cell - 1.5, cell - 1.5);
      }
      ctx.globalAlpha = 1;
      // tiny axis hints and accuracy
      const la = easeOut((t - 1.2) / 0.6);
      ctx.globalAlpha = la;
      ctx.font = FONT; ctx.fillStyle = GREY;
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.save();
      ctx.translate(mx - 6, my); ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText('← true', 0, 0);
      ctx.restore();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = INK;
      ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('57%', mx + mw + 10, my);
      ctx.font = FONT; ctx.fillStyle = GREY;
      ctx.fillText('accuracy', mx + mw + 10, my + 19);
      ctx.fillText('4,950', mx + mw + 10, my + 36);
      ctx.fillText('tickets', mx + mw + 10, my + 49);
      ctx.textBaseline = 'bottom';
      ctx.fillText('rows true', mx + mw + 10, my + mw - 13);
      ctx.fillText('cols pred', mx + mw + 10, my + mw);
      ctx.globalAlpha = 1;
      if (hi >= 0) {
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
        ctx.strokeRect(mx + hj * cell + 0.75, my + hi * cell + 0.75, cell - 1.5, cell - 1.5);
        const n = CM[hi][hj];
        tip(ctx, fmt(n) + (n === 1 ? ' ticket' : ' tickets'), mx + (hj + 0.5) * cell, my + hi * cell, W, H, INK, PAPER2);
      }
    },
  };

  /* 3. Retail analytics: RFM segment treemap with swimming customer dots */
  V['retail-analytics-platform'] = {
    bg: FOREST, fg: PAPER,
    init(W, H) {
      const segs = [
        { name: 'Regular', n: 2873, fa: 0.06 },
        { name: 'At Risk', n: 1523, fa: 0.1 },
        { name: 'Loyal', n: 1008, fa: 0.15 },
        { name: 'Best', n: 474, fa: 0.22 },
      ];
      const total = 5878, gap = 4;
      const x0 = 12, y0 = TOPB + 2, x1 = W - 12, y1 = H - BOTB - 4;
      const w = x1 - x0, h = y1 - y0;
      const lw = w * segs[0].n / total;
      const rest = total - segs[0].n;
      const rh = h * segs[1].n / rest;
      const lw2 = (w - lw) * segs[2].n / (segs[2].n + segs[3].n);
      const R = [
        [x0, y0, lw - gap / 2, h],
        [x0 + lw + gap / 2, y0, w - lw - gap / 2, rh - gap / 2],
        [x0 + lw + gap / 2, y0 + rh + gap / 2, lw2 - gap, h - rh - gap / 2],
        [x0 + lw + lw2 + gap / 2, y0 + rh + gap / 2, w - lw - lw2 - gap / 2, h - rh - gap / 2],
      ];
      const rnd = mulberry32(5878);
      let N = 0;
      for (const sg of segs) N += Math.round(sg.n / 10);
      const bx = new Float32Array(N), by = new Float32Array(N), ax = new Float32Array(N), ay = new Float32Array(N),
        wx = new Float32Array(N), wy = new Float32Array(N), ph = new Float32Array(N), seg = new Uint8Array(N);
      let k = 0;
      segs.forEach((sg, si) => {
        const [rx, ry, rw, rhh] = R[si];
        sg.r = R[si];
        const cnt = Math.round(sg.n / 10);
        for (let c = 0; c < cnt; c++, k++) {
          const A = 3 + rnd() * 5;
          const ix = Math.min(A + 3, rw / 2 - 1), iy = Math.min(A + 3, rhh / 2 - 1);
          bx[k] = rx + ix + rnd() * (rw - 2 * ix);
          by[k] = ry + iy + rnd() * (rhh - 2 * iy);
          ax[k] = Math.min(A, ix - 2); ay[k] = Math.min(A, iy - 2);
          wx[k] = 0.3 + rnd() * 0.5; wy[k] = 0.3 + rnd() * 0.5;
          ph[k] = rnd() * TAU; seg[k] = si;
        }
      });
      return { segs, N, bx, by, ax, ay, wx, wy, ph, seg };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = FOREST; ctx.fillRect(0, 0, W, H);
      const { segs, N, bx, by, ax, ay, wx, wy, ph, seg } = s;
      let hov = -1;
      if (p && p.over) {
        for (let i = 0; i < 4; i++) {
          const r = segs[i].r;
          if (p.x >= r[0] && p.x <= r[0] + r[2] && p.y >= r[1] && p.y <= r[1] + r[3]) hov = i;
        }
      }
      for (let i = 0; i < 4; i++) {
        const sg = segs[i], r = sg.r;
        const e = easeOut((t - i * 0.25) / 0.7);
        if (e <= 0) continue;
        ctx.globalAlpha = e * (sg.fa + (hov === i ? 0.08 : 0));
        ctx.fillStyle = LIME;
        rrect(ctx, r[0], r[1], r[2], r[3], 4); ctx.fill();
        ctx.globalAlpha = e * (hov === i ? 1 : 0.55);
        ctx.strokeStyle = LIME; ctx.lineWidth = 1;
        rrect(ctx, r[0] + 0.5, r[1] + 0.5, r[2] - 1, r[3] - 1, 4); ctx.stroke();
      }
      ctx.fillStyle = LIME;
      for (let k = 0; k < N; k++) {
        const si = seg[k];
        const e = easeOut((t - 0.6 - si * 0.25 - (k % 40) * 0.02) / 0.8);
        if (e <= 0) continue;
        ctx.globalAlpha = e * (hov === -1 || hov === si ? 0.85 : 0.35);
        const x = bx[k] + ax[k] * Math.sin(t * wx[k] + ph[k]);
        const y = by[k] + ay[k] * Math.sin(t * wy[k] + ph[k] * 1.7);
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      ctx.globalAlpha = 1;
      // labels
      ctx.font = FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      for (let i = 0; i < 4; i++) {
        const sg = segs[i], r = sg.r;
        const e = easeOut((t - 1.2 - i * 0.15) / 0.5);
        if (e <= 0) continue;
        ctx.globalAlpha = e;
        const nm = sg.name, ct = fmt(sg.n);
        const tw = Math.max(ctx.measureText(nm).width, ctx.measureText(ct).width);
        ctx.fillStyle = FOREST;
        rrect(ctx, r[0] + 4, r[1] + 4, tw + 8, 28, 3); ctx.fill();
        ctx.fillStyle = PAPER; ctx.fillText(nm, r[0] + 8, r[1] + 7);
        ctx.fillStyle = LIME; ctx.fillText(ct, r[0] + 8, r[1] + 19);
      }
      ctx.globalAlpha = 1;
    },
  };

  /* 4. Exo-intel: habitability candidates orbiting a star */
  const EXO = [['Gliese 12 b', 0.908], ['TRAPPIST-1 f', 0.865], ['TRAPPIST-1 e', 0.829], ['TRAPPIST-1 c', 0.794], ['TRAPPIST-1 g', 0.792], ['LP 791-18 d', 0.772], ['TRAPPIST-1 b', 0.740], ['Kepler-138 e', 0.734], ['Kepler-54 c', 0.713], ['TRAPPIST-1 d', 0.703], ['Kepler-49 e', 0.697]];
  V['exo-intel'] = {
    bg: COBALT, fg: WHITE,
    init(W, H) {
      const rnd = mulberry32(1211);
      const cy = (TOPB + H - BOTB) / 2, cx = W * 0.34;
      const ryMax = (H - BOTB - TOPB) / 2 + 6;
      const rxMax = Math.min(W * 0.6, ryMax * 3.2);
      const k = ryMax / rxMax;
      const hz = 0.56;
      const pl = EXO.map(([name, sc], i) => {
        const off = (i === 0 ? 0 : (i % 2 ? 1 : -1)) * (0.035 + Math.ceil(i / 2) * 0.072);
        const rn = clamp(hz + off, 0.14, 0.97);
        return {
          name, sc, rx: rxMax * rn, ry: rxMax * rn * k,
          w: 0.55 / Math.pow(rn + 0.15, 1.5), a0: rnd() * TAU,
          size: (1.6 + Math.pow((sc - 0.68) / 0.23, 1.4) * 3.6) * clamp(H / 300, 0.85, 1.25),
          al: 0.45 + 0.55 * (sc - 0.69) / 0.22,
          x: 0, y: 0,
        };
      });
      const N = Math.round(W * H / 1500);
      const sx = new Float32Array(N), sy = new Float32Array(N), sp = new Float32Array(N);
      for (let i = 0; i < N; i++) { sx[i] = rnd() * W; sy[i] = rnd() * H; sp[i] = rnd() * TAU; }
      return { cx, cy, rxMax, k, hz, pl, N, sx, sy, sp, gctx: null, grad: null };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = COBALT; ctx.fillRect(0, 0, W, H);
      const { cx, cy, rxMax, k, hz, pl } = s;
      const fade = easeOut(t / 1.2);
      // specks
      ctx.fillStyle = WHITE;
      for (let i = 0; i < s.N; i++) {
        ctx.globalAlpha = (0.12 + 0.18 * (0.5 + 0.5 * Math.sin(t * 0.9 + s.sp[i]))) * fade;
        ctx.fillRect(s.sx[i], s.sy[i], 1, 1);
      }
      // habitable zone band
      ctx.globalAlpha = 0.13 * fade;
      ctx.strokeStyle = LIME; ctx.lineWidth = clamp(rxMax * k * 0.16, 7, 18);
      ctx.beginPath(); ctx.ellipse(cx, cy, rxMax * hz, rxMax * hz * k, 0, 0, TAU); ctx.stroke();
      // orbits
      ctx.lineWidth = 1; ctx.strokeStyle = WHITE;
      for (let i = 0; i < pl.length; i++) {
        const e = easeOut((t - 0.2 - i * 0.08) / 0.8);
        ctx.globalAlpha = 0.13 * e;
        ctx.beginPath(); ctx.ellipse(cx, cy, pl[i].rx * (0.6 + 0.4 * e), pl[i].ry * (0.6 + 0.4 * e), 0, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // positions
      for (let i = 0; i < pl.length; i++) {
        const P = pl[i], a = P.a0 + t * P.w * 0.35;
        P.x = cx + Math.cos(a) * P.rx; P.y = cy + Math.sin(a) * P.ry;
        P.back = Math.sin(a) < 0;
      }
      let hov = -1;
      if (p && p.over) {
        let best = 900;
        for (let i = 0; i < pl.length; i++) {
          const d = (pl[i].x - p.x) ** 2 + (pl[i].y - p.y) ** 2;
          if (d < best) { best = d; hov = i; }
        }
      }
      const drawPlanet = (i) => {
        const P = pl[i];
        const e = easeOut((t - 0.5 - i * 0.1) / 0.6);
        if (e <= 0) return;
        ctx.globalAlpha = P.al * e * (hov >= 0 && hov !== i ? 0.55 : 1);
        ctx.fillStyle = i === 0 ? LIME : WHITE;
        ctx.beginPath(); ctx.arc(P.x, P.y, P.size * e, 0, TAU); ctx.fill();
        if (i === hov) {
          ctx.globalAlpha = 1; ctx.strokeStyle = WHITE; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(P.x, P.y, P.size + 5, 0, TAU); ctx.stroke();
        }
      };
      for (let i = 0; i < pl.length; i++) if (pl[i].back) drawPlanet(i);
      // star glow (gradient cached per context)
      if (s.gctx !== ctx) {
        const R = Math.max(30, rxMax * 0.2);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        g.addColorStop(0, 'rgba(255,255,255,0.95)');
        g.addColorStop(0.18, 'rgba(255,255,255,0.75)');
        g.addColorStop(0.45, 'rgba(255,255,255,0.18)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        s.grad = g; s.gctx = ctx; s.gR = R;
      }
      const pulse = 1 + 0.04 * Math.sin(t * 1.6);
      ctx.globalAlpha = fade;
      ctx.fillStyle = s.grad;
      ctx.beginPath(); ctx.arc(cx, cy, s.gR * pulse, 0, TAU); ctx.fill();
      ctx.fillStyle = WHITE;
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(5, s.gR * 0.16), 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      for (let i = 0; i < pl.length; i++) if (!pl[i].back) drawPlanet(i);
      ctx.globalAlpha = 1;
      const show = hov >= 0 ? hov : (t > 2 ? 0 : -1);
      if (show >= 0) {
        const P = pl[show];
        tip(ctx, P.name + ' · ' + P.sc.toFixed(2), P.x, P.y - P.size, W, H, hov >= 0 ? WHITE : 'rgba(17,17,16,0.55)', hov >= 0 ? COBALT : WHITE);
      }
    },
  };

  /* 5. TestLens: beeswarm of score % with tab-switch dots */
  const TL_PCT = [52,71,44,64,70,62,36,59,73,53,47,63,69,69,63,70,67,73,63,65,69,56,38,87,44,73,51,68,58,55,57,74,56,59,52,47,76,69,71,80,67,50,60,80,70,44,70,71,59,72,60,63,70,65,81,55,66,46,80,63,73,67,60,71,77,60,66,81,84,61,27,81,57,69,74,48,66,0,75,74,70,54,65,65,56,50,61,63,60,65,53,65,64,55,60,70,53,59,74,74,77,78,71,74,57,77,75,60,50,68,72,83,75,63,64,38,73,75,72,52,60,68,55,60,74,75,58,29,60,60,68,60,78,53,61,83,0,35,47,71,63,53,75,49,52,81,84,74,71,89,73,61,59];
  const TL_TABS = [0,0,0,0,0,2,0,2,0,0,0,0,0,0,0,0,0,0,4,0,0,0,0,2,0,0,0,0,1,0,4,0,0,0,0,0,1,9,0,1,2,0,2,1,0,1,0,0,0,2,0,0,1,0,1,0,0,0,0,0,0,2,0,0,2,2,0,0,1,0,1,0,0,0,1,1,1,0,0,0,1,1,0,1,1,0,0,0,0,2,1,1,0,2,0,2,0,0,0,0,0,1,0,3,1,0,1,0,0,0,0,0,0,1,1,0,0,0,7,1,1,0,1,1,1,1,0,0,0,0,1,0,0,0,0,2,11,0,0,0,0,2,1,0,0,2,0,2,0,2,0,1,0];
  V['2K25---Internship'] = {
    bg: INK, fg: PAPER,
    init(W, H) {
      const n = TL_PCT.length;
      const x0 = 20, x1 = W - 20;
      const top = TOPB + 22, bottomAxis = H - BOTB - 18;
      const half = (bottomAxis - 10 - top) / 2;
      const r0 = clamp(W / 140, 2.1, 3.6);
      const X = new Float32Array(n), Y = new Float32Array(n), R = new Float32Array(n);
      for (let i = 0; i < n; i++) { X[i] = x0 + (x1 - x0) * TL_PCT[i] / 100; R[i] = r0 + Math.min(TL_TABS[i], 11) * 0.32; }
      // classic beeswarm: place in x order, nearest free offset from centre line
      const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => X[a] - X[b] || R[b] - R[a]);
      const placed = [];
      let maxY = 0;
      for (const i of order) {
        const cands = [0];
        for (const j of placed) {
          const dx = X[i] - X[j], rr = R[i] + R[j] + 0.8;
          if (Math.abs(dx) < rr) {
            const dy = Math.sqrt(rr * rr - dx * dx);
            cands.push(Y[j] + dy, Y[j] - dy);
          }
        }
        cands.sort((a, b) => Math.abs(a) - Math.abs(b));
        for (const c of cands) {
          let ok = true;
          for (const j of placed) {
            const dx = X[i] - X[j], dy = c - Y[j], rr = R[i] + R[j] + 0.8;
            if (dx * dx + dy * dy < rr * rr - 0.01) { ok = false; break; }
          }
          if (ok) { Y[i] = c; break; }
        }
        placed.push(i);
        maxY = Math.max(maxY, Math.abs(Y[i]) + R[i]);
      }
      const sc = maxY > half ? half / maxY : 1;
      const ext = maxY * sc;
      const midY = (top + bottomAxis) / 2 - 6;
      const axisY = Math.min(bottomAxis, midY + ext + 10);
      const rnd = mulberry32(153);
      const fx = new Float32Array(n), fy = new Float32Array(n), d0 = new Float32Array(n), ph = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        Y[i] = midY + Y[i] * sc;
        const a = rnd() * TAU;
        fx[i] = W / 2 + Math.cos(a) * W * 0.7; fy[i] = midY + Math.sin(a) * H * 0.7;
        d0[i] = rnd() * 1.4; ph[i] = rnd() * TAU;
      }
      return { n, x0, x1, axisY, X, Y, R, fx, fy, d0, ph };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
      const { n, x0, x1, axisY, X, Y, R, fx, fy, d0, ph } = s;
      // axis
      ctx.strokeStyle = GREY; ctx.lineWidth = 1; ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.moveTo(x0, axisY + 0.5); ctx.lineTo(x1, axisY + 0.5); ctx.stroke();
      ctx.font = FONT; ctx.fillStyle = GREY; ctx.textBaseline = 'top';
      const ticks = [0, 50, 100];
      for (const v of ticks) {
        const x = x0 + (x1 - x0) * v / 100;
        ctx.beginPath(); ctx.moveTo(x + 0.5, axisY); ctx.lineTo(x + 0.5, axisY + 4); ctx.stroke();
        ctx.textAlign = v === 0 ? 'left' : v === 100 ? 'right' : 'center';
        ctx.fillText(v === 100 ? '100%' : String(v), v === 0 ? x - 2 : v === 100 ? x + 2 : x, axisY + 6);
      }
      ctx.globalAlpha = 1;
      // legend
      ctx.fillStyle = ORANGE;
      const LY = TOPB + 8;
      ctx.beginPath(); ctx.arc(x0 + 3, LY, 3, 0, TAU); ctx.fill();
      ctx.fillStyle = GREY; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('switched tabs', x0 + 11, LY + 0.5);
      ctx.fillStyle = PAPER; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(x0 + 104, LY, 3, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = GREY;
      ctx.fillText('stayed', x0 + 112, LY + 0.5);
      // dots
      let hov = -1;
      if (p && p.over && t > 2) {
        let best = 400;
        for (let i = 0; i < n; i++) {
          const d = (X[i] - p.x) ** 2 + (Y[i] - p.y) ** 2;
          if (d < best) { best = d; hov = i; }
        }
      }
      for (let i = 0; i < n; i++) {
        const e = easeOut((t - d0[i]) / 1.4);
        if (e <= 0) continue;
        const bob = t > 3 ? Math.sin(t * 1.3 + ph[i]) * 0.5 : 0;
        const x = fx[i] + (X[i] - fx[i]) * e;
        const y = fy[i] + (Y[i] - fy[i]) * e + bob;
        const sw = TL_TABS[i] > 0;
        ctx.globalAlpha = (sw ? 1 : 0.5) * (hov >= 0 && hov !== i ? 0.6 : 1);
        ctx.fillStyle = sw ? ORANGE : PAPER;
        ctx.beginPath(); ctx.arc(x, y, R[i], 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (hov >= 0) {
        ctx.strokeStyle = PAPER; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(X[hov], Y[hov], R[hov] + 3, 0, TAU); ctx.stroke();
        const k = TL_TABS[hov];
        const txt = TL_PCT[hov] + '% · ' + (k === 0 ? 'no tab switches' : k === 1 ? '1 tab switch' : k + ' tab switches');
        tip(ctx, txt, X[hov], Y[hov] - R[hov], W, H, PAPER, INK);
      }
    },
  };

  /* 6. Boot Camp 2K24: contribution calendar, Jun–Jul 2024 */
  const BC_COMMITS = { 10: 14, 16: 6, 18: 21, 19: 8, 20: 2, 25: 2, 27: 2, 33: 2, 37: 3, 38: 5, 39: 1, 40: 9, 43: 1 };
  V['Boot-Camp-2K24'] = {
    bg: PAPER, fg: INK,
    init(W, H) {
      const days = 61, lead = 5; // Jun 1 2024 = Saturday (Mon-first index 5)
      const dayW = W >= 360 ? 28 : 0;
      const statW = 72;
      const availW = W - 32 - dayW - statW;
      const top = TOPB + 18, bot = H - BOTB - 4;
      const availH = bot - top;
      const pitch = Math.min(availW / 10, availH / 7, 30);
      const gw = pitch * 10, gh = pitch * 7;
      const gx = Math.round((W - gw - dayW - statW) / 2 + dayW);
      const gy = Math.round(top + (availH - gh) / 2);
      const c = new Uint8Array(days);
      for (const k in BC_COMMITS) c[k] = BC_COMMITS[k];
      return { days, lead, pitch, gx, gy, gw, dayW, c };
    },
    draw(ctx, W, H, t, s, p) {
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
      const { days, lead, pitch, gx, gy, gw, dayW, c } = s;
      const cell = pitch - Math.max(2, pitch * 0.14);
      let hov = -1;
      if (p && p.over) {
        const wk = Math.floor((p.x - gx) / pitch), dw = Math.floor((p.y - gy) / pitch);
        if (wk >= 0 && wk < 10 && dw >= 0 && dw < 7) {
          const d = wk * 7 + dw - lead;
          if (d >= 0 && d < days) hov = d;
        }
      }
      ctx.font = FONT; ctx.textBaseline = 'bottom'; ctx.fillStyle = GREY; ctx.textAlign = 'left';
      ctx.fillText('Jun', gx, gy - 6);
      ctx.fillText('Jul', gx + 5 * pitch, gy - 6); // Jul 1 2024 is a Monday: week 5
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = INK;
      ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('76', gx + gw + 12, gy);
      ctx.font = FONT; ctx.fillStyle = GREY;
      ctx.fillText('commits', gx + gw + 12, gy + 19);
      if (dayW) {
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = GREY;
        ctx.fillText('Mon', gx - dayW, gy + cell / 2);
        ctx.fillText('Wed', gx - dayW, gy + 2 * pitch + cell / 2);
        ctx.fillText('Fri', gx - dayW, gy + 4 * pitch + cell / 2);
      }
      for (let d = 0; d < days; d++) {
        const idx = d + lead, wk = Math.floor(idx / 7), dw = idx % 7;
        const e = easeBack((t - 0.2 - wk * 0.22 - dw * 0.03) / 0.45);
        if (e <= 0) continue;
        const sz = cell * e;
        const x = gx + wk * pitch + (cell - sz) / 2, y = gy + dw * pitch + (cell - sz) / 2;
        const n = c[d];
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#e2ddd2';
        rrect(ctx, x, y, sz, sz, Math.min(3, sz / 4)); ctx.fill();
        if (n > 0) {
          const pulse = t > 3.2 ? 0.08 * Math.sin(t * 1.8 - wk * 0.7) : 0;
          ctx.globalAlpha = clamp(0.3 + 0.7 * Math.sqrt(n / 21) + pulse, 0, 1);
          ctx.fillStyle = ORANGE;
          rrect(ctx, x, y, sz, sz, Math.min(3, sz / 4)); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (hov >= 0) {
        const idx = hov + lead, wk = Math.floor(idx / 7), dw = idx % 7;
        const x = gx + wk * pitch, y = gy + dw * pitch;
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
        rrect(ctx, x - 1, y - 1, cell + 2, cell + 2, 3); ctx.stroke();
        const n = c[hov];
        const date = hov < 30 ? 'Jun ' + (hov + 1) : 'Jul ' + (hov - 29);
        tip(ctx, date + ' · ' + (n === 0 ? 'no commits' : n === 1 ? '1 commit' : n + ' commits'), x + cell / 2, y, W, H, INK, PAPER);
      }
    },
  };
})();
