// Turns a palm photo into a black and white print with the creases emphasised.
// Everything runs in the browser on plain arrays; nothing here uses the network.
const Vision = (() => {
  const MAX = 1000; // longest side worked on, in pixels

  function blur(src, w, h, sigma) { // three box passes, close to a gaussian
    const r = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2));
    let a = src, b = new Float32Array(w * h);
    for (let pass = 0; pass < 3; pass++) {
      const t = new Float32Array(w * h), n = 2 * r + 1;
      for (let y = 0; y < h; y++) {
        const o = y * w; let s = 0;
        for (let i = -r; i <= r; i++) s += a[o + Math.min(w - 1, Math.max(0, i))];
        for (let x = 0; x < w; x++) {
          t[o + x] = s / n;
          s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
        }
      }
      b = new Float32Array(w * h);
      const s = new Float32Array(w);
      for (let i = -r; i <= r; i++) { const o = Math.min(h - 1, Math.max(0, i)) * w; for (let x = 0; x < w; x++) s[x] += t[o + x]; }
      for (let y = 0; y < h; y++) {
        const add = Math.min(h - 1, y + r + 1) * w, sub = Math.max(0, y - r) * w, o = y * w;
        for (let x = 0; x < w; x++) { b[o + x] = s[x] / n; s[x] += t[add + x] - t[sub + x]; }
      }
      a = b;
    }
    return b;
  }

  // Connected regions of a 0/1 map: a label per pixel and the size of each label.
  function regions(map, w, h) {
    const lab = new Int32Array(w * h), size = [0], stack = new Int32Array(w * h);
    for (let i = 0; i < map.length; i++) {
      if (!map[i] || lab[i]) continue;
      const id = size.length; let top = 0, n = 0;
      stack[top++] = i; lab[i] = id;
      while (top) {
        const p = stack[--top], x = p % w, y = (p - x) / w; n++;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy;
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          const q = Y * w + X;
          if (map[q] && !lab[q]) { lab[q] = id; stack[top++] = q; }
        }
      }
      size.push(n);
    }
    return { lab, size };
  }

  // Finds the hand by comparing colour with the middle of the picture, so it
  // makes no assumption about skin tone. Returns null when it is not confident.
  function findHand(d, w, h) {
    const k = Math.max(1, Math.round(Math.max(w, h) / 250)), W = Math.floor(w / k), H = Math.floor(h / k);
    const Y = new Float32Array(W * H), B = new Float32Array(W * H), R = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = (y * k * w + x * k) * 4, r = d[p], g = d[p + 1], b = d[p + 2], i = y * W + x, s = r + g + b + 30;
      Y[i] = (0.3 * r + 0.59 * g + 0.11 * b) / 255; R[i] = r / s; B[i] = b / s;
    }
    const y1 = blur(Y, W, H, 1.5), b1 = blur(B, W, H, 1.5), r1 = blur(R, W, H, 1.5);
    const med = a => { const v = []; for (let y = H * .4 | 0; y < H * .68; y++) for (let x = W * .36 | 0; x < W * .64; x++) v.push(a[y * W + x]); v.sort((p, q) => p - q); return v[v.length >> 1]; };
    const my = med(y1), mb = med(b1), mr = med(r1), dist = new Float32Array(W * H);
    for (let i = 0; i < dist.length; i++) dist[i] = Math.hypot((r1[i] - mr) * 9, (b1[i] - mb) * 9, (y1[i] - my) * 1.1);
    // Otsu's threshold on the distances
    const hist = new Float64Array(64); let sum = 0;
    for (const v of dist) { const j = Math.min(63, v * 64 | 0); hist[j]++; sum += j; }
    let best = 0, cut = 20, n0 = 0, s0 = 0; const N = dist.length;
    for (let t = 0; t < 63; t++) {
      n0 += hist[t]; s0 += t * hist[t]; const n1 = N - n0; if (!n0 || !n1) continue;
      const v = n0 * n1 * (s0 / n0 - (sum - s0) / n1) ** 2; if (v > best) { best = v; cut = t + 1; }
    }
    const thr = Math.min(.5, Math.max(.16, cut / 64));
    let m = new Float32Array(W * H); for (let i = 0; i < N; i++) m[i] = dist[i] < thr ? 1 : 0;
    const { lab, size } = regions(m, W, H), count = {};
    for (let y = H * .4 | 0; y < H * .68; y++) for (let x = W * .36 | 0; x < W * .64; x++) { const l = lab[y * W + x]; if (l) count[l] = (count[l] || 0) + 1; }
    const id = +Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    if (!id || size[id] < N * .12 || size[id] > N * .93) return null;
    for (let i = 0; i < N; i++) m[i] = lab[i] === id ? 1 : 0;
    // Fill holes: anything not reachable from the border belongs to the hand
    const inv = m.map(v => 1 - v), out = regions(inv, W, H), edge = new Set();
    for (let x = 0; x < W; x++) { edge.add(out.lab[x]); edge.add(out.lab[(H - 1) * W + x]); }
    for (let y = 0; y < H; y++) { edge.add(out.lab[y * W]); edge.add(out.lab[y * W + W - 1]); }
    for (let i = 0; i < N; i++) if (!m[i] && !edge.has(out.lab[i])) m[i] = 1;
    m = blur(m, W, H, 1.6);
    let x0 = W, x1 = 0, y0 = H, yb = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x] > .5) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); yb = Math.max(yb, y); }
    const pad = Math.round(Math.max(W, H) * .02);
    const at = (x, y) => { // smooth lookup at full size
      const u = Math.min(W - 1.001, Math.max(0, x / k)), v = Math.min(H - 1.001, Math.max(0, y / k)), i = u | 0, j = v | 0, f = u - i, g = v - j, q = j * W + i;
      return (m[q] * (1 - f) + m[q + 1] * f) * (1 - g) + (m[q + W] * (1 - f) + m[q + W + 1] * f) * g;
    };
    return { at, box: [Math.max(0, x0 - pad) * k, Math.max(0, y0 - pad) * k, Math.min(W, x1 + pad) * k, Math.min(H, yb + pad) * k] };
  }

  function draw(img, sx, sy, sw, sh, turn) {
    const s = Math.min(1, MAX / Math.max(sw, sh)), w = Math.max(1, Math.round(sw * s)), h = Math.max(1, Math.round(sh * s)), c = document.createElement('canvas');
    const side = turn % 2; c.width = side ? h : w; c.height = side ? w : h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.translate(c.width / 2, c.height / 2); g.rotate(turn * Math.PI / 2); g.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
    return c;
  }

  // Step 1: straighten, find the hand, crop to it.
  function prepare(img, turn = 0, cut = true) {
    let full = draw(img, 0, 0, img.width, img.height, turn), hand = null;
    if (cut) {
      hand = findHand(full.getContext('2d').getImageData(0, 0, full.width, full.height).data, full.width, full.height);
      if (hand) {
        const [x0, y0, x1, y1] = hand.box, S = Math.max(img.width, img.height) / Math.max(full.width, full.height);
        // Crop from the original so that detail is not thrown away
        const big = document.createElement('canvas'), side = turn % 2, q = Math.min(1, 2400 / Math.max(img.width, img.height));
        const bw = img.width * q, bh = img.height * q; big.width = side ? bh : bw; big.height = side ? bw : bh;
        const g = big.getContext('2d'); g.translate(big.width / 2, big.height / 2); g.rotate(turn * Math.PI / 2); g.drawImage(img, -bw / 2, -bh / 2, bw, bh);
        const f = S * q, small = draw(big, x0 * f, y0 * f, (x1 - x0) * f, (y1 - y0) * f, 0), kx = (x1 - x0) / small.width, ky = (y1 - y0) / small.height, at = hand.at;
        const box = [x0 / full.width, y0 / full.height, x1 / full.width, y1 / full.height]; full = small; hand = { box, at: (x, y) => at(x0 + x * kx, y0 + y * ky) };
      }
    }
    return { photo: full, hand };
  }

  // Step 2: measure how crease-like every pixel is.
  function analyse({ photo, hand }) {
    const w = photo.width, h = photo.height, N = w * h, d = photo.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const g = new Float32Array(N), mask = new Float32Array(N).fill(1), S = Math.max(w, h);
    for (let i = 0; i < N; i++) g[i] = 0.25 * d[i * 4] + 0.6 * d[i * 4 + 1] + 0.15 * d[i * 4 + 2];
    if (hand) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) mask[y * w + x] = Math.min(1, Math.max(0, (hand.at(x, y) - .42) * 6));
    // Even out the light, ignoring the background
    const gm = new Float32Array(N); for (let i = 0; i < N; i++) gm[i] = g[i] * mask[i];
    const A = blur(gm, w, h, S / 28), M = blur(mask, w, h, S / 28), flat = new Float32Array(N);
    for (let i = 0; i < N; i++) { const base = A[i] / Math.max(.02, M[i]); flat[i] = mask[i] * Math.min(1.6, g[i] / Math.max(8, base)) + (1 - mask[i]); }
    // Dark valleys at three widths
    const R = new Float32Array(N), T = new Float32Array(N);
    for (const sig of [S / 620, S / 360, S / 210]) {
      const b = blur(flat, w, h, sig), q = Math.max(1, Math.round(sig)), f = sig * sig / (q * q);
      for (let y = 2 * q; y < h - 2 * q; y++) for (let x = 2 * q; x < w - 2 * q; x++) {
        const i = y * w + x, c = b[i];
        const xx = b[i + q] + b[i - q] - 2 * c, yy = b[i + q * w] + b[i - q * w] - 2 * c, xy = (b[i + q * w + q] + b[i - q * w - q] - b[i + q * w - q] - b[i - q * w + q]) / 4;
        const t = Math.sqrt((xx - yy) ** 2 / 4 + xy * xy), e1 = (xx + yy) / 2 + t, e2 = (xx + yy) / 2 - t;
        const v = (e1 - Math.max(0, Math.abs(e2)) * .7) * f;
        if (v > R[i]) { R[i] = v; T[i] = .5 * Math.atan2(2 * xy, xx - yy) + Math.PI / 2; } // direction along the crease
      }
    }
    // Reward pixels whose neighbours continue the same crease; pores and noise fade
    const L = new Float32Array(N), len = Math.round(S / 45), step = 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (R[i] <= 0 || mask[i] < .5) continue;
      let s = R[i], n = 1;
      for (const dir of [1, -1]) {
        let px = x, py = y, a = T[i] + (dir < 0 ? Math.PI : 0);
        for (let k = 0; k < len; k += step) {
          px += Math.cos(a) * step; py += Math.sin(a) * step;
          const X = Math.round(px), Y = Math.round(py); n++;
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          const j = Y * w + X; if (R[j] <= 0) continue;
          let e = T[j]; const turn = Math.cos(e - a); if (turn < 0) e += Math.PI;
          if (Math.abs(turn) < .8) continue;
          s += R[j]; a = Math.atan2(Math.sin(a) * .6 + Math.sin(e) * .4, Math.cos(a) * .6 + Math.cos(e) * .4);
        }
      }
      L[i] = s / n;
    }
    // Drop the silhouette, which is an edge and not a crease
    if (hand) { const inner = blur(mask, w, h, S / 110); for (let i = 0; i < N; i++) L[i] *= Math.min(1, Math.max(0, (inner[i] - .9) * 11)); }
    const pick = []; for (let i = 0; i < N; i += 7) if (mask[i] > .5) pick.push(L[i]);
    pick.sort((a, b) => a - b); const top = pick[pick.length * .96 | 0] || 1e-4;
    for (let i = 0; i < N; i++) L[i] = Math.min(1.5, L[i] / Math.min(.022, Math.max(top, .004)));
    const line = blur(L, w, h, .8);
    return { w, h, flat, line, dir: T, mask, contrast: top };
  }

  // Step 3: paint. detail runs 0 (main creases only) to 1 (every fine line).
  function paint(a, detail = .5, mode = 'ink') {
    const { w, h, flat, line, mask } = a, N = w * h, hi = .95 - detail * .6, lo = hi * .5;
    const on = new Uint8Array(N); for (let i = 0; i < N; i++) on[i] = line[i] > lo ? 1 : 0;
    const { lab, size } = regions(on, w, h), peak = new Float32Array(size.length);
    for (let i = 0; i < N; i++) if (lab[i] && line[i] > peak[lab[i]]) peak[lab[i]] = line[i];
    const min = Math.max(w, h) * (.13 - detail * .09), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let i = 0; i < N; i++) {
      const l = lab[i], ok = l && peak[l] > hi && size[l] > min;
      let ink = ok ? Math.min(1, (line[i] - lo) / (hi - lo + .12) + .25) : 0;
      let v = 255;
      if (mode === 'ink') { const s = Math.min(1, Math.max(0, .5 + (flat[i] - 1) * 2.6)); v = 255 - mask[i] * (74 - s * 60); }
      v *= 1 - ink * .96;
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // Pulls a roughly placed line onto the nearest real crease (cheapest path).
  function snap(a, pts) { // pts in percent of the picture
    const k = Math.max(2, Math.round(Math.max(a.w, a.h) / 260)), W = Math.floor(a.w / k), H = Math.floor(a.h / k), cost = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) m = Math.max(m, a.line[(y * k + j) * a.w + x * k + i]); cost[y * W + x] = 1 / (.12 + Math.min(1, m)); }
    const P = pts.map(([x, y]) => [Math.min(W - 1, Math.max(0, x / 100 * W)), Math.min(H - 1, Math.max(0, y / 100 * H))]);
    const reach = Math.max(W, H) * .05; // how far a line may move
    const off = (x, y) => { let b = Infinity; for (let n = 0; n < P.length - 1; n++) { const [ux, uy] = P[n], [vx, vy] = P[n + 1], L2 = (vx - ux) ** 2 + (vy - uy) ** 2 || 1, t = Math.min(1, Math.max(0, ((x - ux) * (vx - ux) + (y - uy) * (vy - uy)) / L2)); b = Math.min(b, Math.hypot(x - ux - t * (vx - ux), y - uy - t * (vy - uy))); } return b; };
    const land = ([x, y]) => { let b = null, s = Infinity; const r = Math.ceil(reach);
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = Math.round(x) + i, Y = Math.round(y) + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const v = cost[Y * W + X] + Math.hypot(i, j) / r * 3; if (v < s) { s = v; b = [X, Y]; } } return b; };
    // One path from end to end inside a corridor round the suggested line
    const [ax, ay] = land(P[0]), [bx, by] = land(P[P.length - 1]), D = new Float64Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1), heap = [];
    const push = (v, i) => { let c = heap.push([v, i]) - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break;[heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const t = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let c = 0; for (;;) { let m = c, l = 2 * c + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === c) break;[heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return t; };
    const start = ay * W + ax, goal = by * W + bx; D[start] = 0; push(0, start);
    while (heap.length) {
      const [v, i] = pop(); if (v > D[i]) continue; if (i === goal) break; const x = i % W, y = (i - x) / W;
      for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) {
        const X = x + q, Y = y + j; if ((!q && !j) || X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const o = off(X, Y) / reach; if (o > 1.6) continue;
        const nv = v + (cost[Y * W + X] + o * o * 1.2) * (q && j ? 1.414 : 1), t = Y * W + X; if (nv < D[t]) { D[t] = nv; from[t] = i; push(nv, t); }
      }
    }
    const out = []; for (let i = goal; i >= 0; i = from[i]) out.push([(i % W + .5) / W * 100, (Math.floor(i / W) + .5) / H * 100]);
    if (out.length < 2) return pts;
    out.reverse();
    // Smooth the staircase
    return out.map((p, i) => { let x = 0, y = 0, n = 0; for (let j = Math.max(0, i - 4); j <= Math.min(out.length - 1, i + 4); j++) { x += out[j][0]; y += out[j][1]; n++; } return [+(x / n).toFixed(2), +(y / n).toFixed(2)]; }).filter((p, i, all) => i % 3 === 0 || i === all.length - 1);
  }

  return { prepare, analyse, paint, snap };
})();
