// Finds the hand's own frame (palm, fingers, thumb) and names the creases in it.
// Plain geometry on the device: no model, no network.
const Trace = (() => {
  // Distance to the nearest 0 of a 0/1 map (two-pass chamfer)
  function dist(m, w, h) {
    const d = new Float32Array(w * h), A = 1, B = Math.SQRT2;
    for (let i = 0; i < d.length; i++) d[i] = m[i] ? 1e6 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; let v = d[i];
      if (x) v = Math.min(v, d[i - 1] + A); if (y) { v = Math.min(v, d[i - w] + A); if (x) v = Math.min(v, d[i - w - 1] + B); if (x < w - 1) v = Math.min(v, d[i - w + 1] + B); } if (!x || !y) v = Math.min(v, 1); d[i] = v; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; let v = d[i];
      if (x < w - 1) v = Math.min(v, d[i + 1] + A); if (y < h - 1) { v = Math.min(v, d[i + w] + A); if (x) v = Math.min(v, d[i + w - 1] + B); if (x < w - 1) v = Math.min(v, d[i + w + 1] + B); } if (x === w - 1) v = Math.min(v, 1); d[i] = v; }
    return d;
  }

  // An average open hand seen from the middle of the palm: how often each spot is
  // hand, by distance (1 to 2.6 palm radii) and by angle (clockwise from the
  // fingers in steps of 3 degrees). Thumb on the right. 0 is never, 9 is always.
  const RING = [
    '999999999999985322234568999889999999887777665556677888888999999999999999998876555433322335678889999999999999999999999999',
    '999888999998421111234466899998898876654433332222343577788998889999888887653221000000000000000015678999999999999999999999',
    '998778889873100112334467999999876654322222222211123357778888888877887743311000000000000000000000113577899888789999998999',
    '985679999721000112345689999876654322210011111101123346788888877777775431100000000000000000000000001134789888768998887899',
    '974689998410001123346888886665421111100010000001112335789898887777664321000000000000000000000000000012468888656888877899',
    '952689996100011123357788765431100111000000000000122444689988888866653200000000000000000000000000000011246788655888878899',
    '852699984000011223556877643101110000000000000000112244689888888876653200000000000000000000000000000001124777644798877899',
    '842699982000012224556886531000000000000000000000111234578888878887643100000000000000000000000000000000113577654599867899',
    '831799960000111234557765310000000000000000000001111234467888888887653000000000000000000000000000000000122467664489876899',
    '722799830100011224567753210000000001100000000001111123347888888888454100000000000000000000000000000000012356743369875899',
    '722789721000011124567643110000000000000000000001111123326888888887552000000000000000000000000000000000011246754368875798',
    '612789511100011113555442100000000000000000000001101122115788888875443000000000000000000000000000000000011235644357865798',
    '513787311100001011333331000000000000000000000001102223105688777764330000000000000000000000000000000000001124543247765788',
    '413786200000000001112111000000000000000000000002003532204676775555330000000000000000000000000000000000000113431136765688',
    '313785200000000000111110000000000000000000000012009953003579999990000000000000000000000000000000000000000013331025774688',
    '313674100000000000110000000000000000000000000002009995002599999000000000000000000000000000000000000000000001211024753688',
    '212563000000000000110000000000000000000000000000009960002599990000000000000000000000000000000000000000000000111013442588',
  ];
  // Where the three main lines usually run, in palm radii from the middle of the
  // palm: x away from the thumb, y toward the wrist. sd is how far hands differ.
  const USUAL = {
    heart: { p: [[-0.036,-0.877],[0.026,-0.823],[0.087,-0.768],[0.149,-0.715],[0.214,-0.664],[0.283,-0.618],[0.353,-0.575],[0.425,-0.534],[0.498,-0.496],[0.572,-0.459],[0.648,-0.427],[0.725,-0.396],[0.802,-0.367],[0.879,-0.336],[0.956,-0.305],[1.034,-0.277]], sd: [0.121,0.113,0.105,0.109,0.113,0.117,0.122,0.127,0.133,0.138,0.145,0.151,0.158,0.165,0.17,0.173] },
    head: { p: [[-0.59,-0.8],[-0.501,-0.775],[-0.415,-0.742],[-0.33,-0.707],[-0.249,-0.664],[-0.171,-0.615],[-0.095,-0.563],[-0.02,-0.509],[0.053,-0.454],[0.126,-0.397],[0.197,-0.339],[0.266,-0.279],[0.334,-0.217],[0.399,-0.152],[0.463,-0.087],[0.529,-0.023]], sd: [0.11,0.101,0.094,0.088,0.09,0.096,0.102,0.108,0.116,0.125,0.132,0.136,0.139,0.141,0.152,0.164] },
    life: { p: [[-0.302,-0.626],[-0.246,-0.556],[-0.193,-0.484],[-0.146,-0.407],[-0.106,-0.327],[-0.073,-0.242],[-0.046,-0.156],[-0.023,-0.068],[-0.004,0.021],[0.011,0.11],[0.021,0.2],[0.024,0.29],[0.02,0.38],[0.005,0.466],[-0.021,0.55],[-0.041,0.636]], sd: [0.139,0.139,0.138,0.136,0.135,0.132,0.13,0.13,0.132,0.136,0.14,0.146,0.152,0.157,0.162,0.17] },
  };

  // Finds the palm, which way the fingers point, and which side the thumb is on.
  function hand(an, side) {
    const k = Math.max(1, Math.round(Math.max(an.w, an.h) / 260)), w = Math.floor(an.w / k), h = Math.floor(an.h / k), m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = an.mask[(y * k + (k >> 1)) * an.w + x * k + (k >> 1)] > .5 ? 1 : 0;
    const D = dist(m, w, h); let c = 0; for (let i = 0; i < D.length; i++) if (D[i] > D[c]) c = i;
    const r = D[c], cx = c % w, cy = (c / w) | 0; if (r < 12) return null;
    // Compare the outline with the average hand at every angle, both ways round
    const P = RING.map((_, i) => Array.from({ length: 120 }, (_, j) => { const q = (1 + i / 10) * r, a = j * Math.PI / 60, x = Math.round(cx + q * Math.sin(a)), y = Math.round(cy - q * Math.cos(a)); return x < 0 || y < 0 || x >= w || y >= h ? -1 : m[y * w + x]; }));
    const fit = flip => { let best = { e: Infinity }; for (let s = -59; s <= 60; s++) { let e = 0, n = 0; for (let i = 0; i < P.length; i++) for (let j = 0; j < 120; j++) { const v = P[i][j]; if (v < 0) continue; let t = (j - s + 240) % 120; if (flip) t = (120 - t) % 120; e += (RING[i][t] / 9 - v) ** 2; n++; } e = e / Math.max(1, n) + Math.abs(s) / 60 * .05; if (e < best.e) best = { e, a: s * Math.PI / 60 }; } return best; };
    // Trust the outline over the label when it is clear: the photo may be in the
    // wrong place, or mirrored by a front camera.
    const R = fit(false), L = fit(true), looks = Math.abs(R.e - L.e) > .02 ? (R.e < L.e ? 'right' : 'left') : null, is = looks || side || (R.e < L.e ? 'right' : 'left'), use = is === 'right' ? R : L;
    return frame({ c: [cx * k, cy * k], r: r * k, a: use.a, f: is === 'right' ? -1 : 1, off: use.e, looks });
  }
  // Moves between the hand's frame and the picture
  function frame(o) { const C = Math.cos(o.a), S = Math.sin(o.a); o.to = ([x, y]) => [o.c[0] + o.r * (x * o.f * C - y * S), o.c[1] + o.r * (x * o.f * S + y * C)]; o.from = ([X, Y]) => { const u = (X - o.c[0]) / o.r, v = (Y - o.c[1]) / o.r; return [(u * C + v * S) * o.f, v * C - u * S]; }; return o; }

  const len = p => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
  function even(p, n) { const L = len(p), out = []; let i = 1, d = 0; for (let k = 0; k < n; k++) { const t = L * k / (n - 1); while (i < p.length - 1) { const s = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d + s >= t) break; d += s; i++; } const s = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) || 1, u = Math.min(1, (t - d) / s); out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u]); } return out; }

  // Follows the three main lines. `usual` can be swapped for testing.
  function lines(an, h, usual = USUAL, [PR, OFF, BEND, KEEP] = [.02, .1, .2, .2]) {
    const spot = (x, y) => { const [X, Y] = h.to([x, y]), i = Math.round(X), j = Math.round(Y); return i < 0 || j < 0 || i >= an.w || j >= an.h ? -1 : j * an.w + i; };
    const at = (x, y) => { const i = spot(x, y); return i < 0 ? 0 : Math.min(1, an.line[i]); };
    // The same, but a crease that runs across the wanted direction counts for little
    const along = (x, y, a) => { const i = spot(x, y); return i < 0 ? 0 : Math.min(1, an.line[i]) * (.15 + .85 * Math.cos(an.dir[i] - a) ** 2); };
    const turn = ([x, y]) => { const C = Math.cos(h.a), S = Math.sin(h.a); return Math.atan2(x * h.f * S + y * C, x * h.f * C - y * S); }; // a direction, as seen in the picture
    // 1. Shift, turn and stretch all three together to sit on this hand's creases
    const soft = new Map(), near = (x, y, a) => { const n = Math.round(a * 8), k = (Math.round(x * 40) * 1000 + Math.round(y * 40)) * 100 + n; let v = soft.get(k); if (v === undefined) { v = 0; const t = turn([Math.cos(n / 8), Math.sin(n / 8)]); for (let dx = -.075; dx <= .076; dx += .025) for (let dy = -.075; dy <= .076; dy += .025) v = Math.max(v, along(x + dx, y + dy, t) * (1 - Math.hypot(dx, dy) * 6)); soft.set(k, v); } return v; };
    const ids = Object.keys(usual), warp = (q, [x, y]) => [q[0] + x * q[3] - y * q[2], q[1] + y * q[4] + x * q[2]], sd = [.1, .1, .09, .09, .09], zero = [0, 0, 0, 1, 1];
    const lean = {}; for (const id of ids) lean[id] = usual[id].p.map((_, i, p) => { const s = p[Math.max(0, i - 1)], e = p[Math.min(p.length - 1, i + 1)]; return Math.atan2(e[1] - s[1], e[0] - s[0]); });
    const score = q => { let s = 0; for (const id of ids) usual[id].p.forEach((p, i) => { s += near(...warp(q, p), lean[id][i] + q[2]); }); return s / ids.length / 16 - q.reduce((v, x, i) => v + ((x - zero[i]) / sd[i]) ** 2, 0) * PR; };
    // Refine the few best starting places, since the first good one can be a wrong fit
    let starts = [[score(zero), zero]];
    for (let sx = -.12; sx <= .13; sx += .06) for (let sy = -.12; sy <= .37; sy += .06) for (let t = -.12; t <= .13; t += .06) { const n = [sx, sy, t, 1, 1]; starts.push([score(n), n]); }
    starts = starts.sort((a, b) => b[0] - a[0]).filter((s, i, all) => !all.slice(0, i).some(o => Math.hypot(o[1][0] - s[1][0], o[1][1] - s[1][1]) < .1)).slice(0, 6);
    let q = zero, best = -Infinity;
    for (let [v0, c0] of starts) { for (const step of [.04, .02]) for (let again = true, n = 0; again && n < 12; n++) { again = false; for (let i = 0; i < 5; i++) for (const d of [step, -step]) { const c = c0.slice(); c[i] += d; const v = score(c); if (v > v0 + 1e-6) { v0 = v; c0 = c; again = true; } } } if (v0 > best) { best = v0; q = c0; } }
    // 2. Follow each crease near its usual place
    const out = {}, taken = [];
    for (const id of ids) {
      let p = usual[id].p.map(x => warp(q, x)); const n = 16, a = p[0], b = p[n - 1], u = [a[0] - p[2][0], a[1] - p[2][1]], v = [b[0] - p[n - 3][0], b[1] - p[n - 3][1]];
      p = even([[a[0] + u[0] * 1.2, a[1] + u[1] * 1.2], ...p, [b[0] + v[0] * 1.8, b[1] + v[1] * 1.8]], 64);
      const N = 25, W = .3, off = j => (j / (N - 1) * 2 - 1) * W, nor = p.map((_, i) => { const s = p[Math.max(0, i - 2)], e = p[Math.min(63, i + 2)], d = Math.hypot(e[0] - s[0], e[1] - s[1]); return [-(e[1] - s[1]) / d, (e[0] - s[0]) / d]; });
      const face = nor.map(([x, y]) => turn([y, -x]));
      const pos = (i, j) => [p[i][0] + nor[i][0] * off(j), p[i][1] + nor[i][1] * off(j)];
      const V = p.map((_, i) => Array.from({ length: N }, (_, j) => { const [x, y] = pos(i, j); let s = Math.max(along(x, y, face[i]), along(x + nor[i][0] * .008, y + nor[i][1] * .008, face[i]), along(x - nor[i][0] * .008, y - nor[i][1] * .008, face[i])); for (const t of taken) if (Math.hypot(t[0] - x, t[1] - y) < .05) s *= .35; return s - (off(j) / .2) ** 2 * OFF; }));
      const S = [V[0].slice()], F = [];
      for (let i = 1; i < 64; i++) { S.push([]); F.push([]); for (let j = 0; j < N; j++) { let m = -Infinity, g = j; for (let d = -2; d <= 2; d++) { const t = S[i - 1][j + d]; if (t === undefined) continue; const c = t - d * d * BEND; if (c > m) { m = c; g = j + d; } } S[i].push(m + V[i][j]); F[i - 1].push(g); } }
      let j = S[63].indexOf(Math.max(...S[63])); const path = Array(64); for (let i = 63; i >= 0; i--) { path[i] = pos(i, j); if (i) j = F[i - 1][j]; }
      const ink = path.map(([x, y], i) => Math.max(along(x, y, face[i]), along(x + nor[i][0] * .012, y + nor[i][1] * .012, face[i]), along(x - nor[i][0] * .012, y - nor[i][1] * .012, face[i])));
      // 3. Keep the stretch that is really there
      let from = 0, to = 63, top = -Infinity; for (let s = 0; s < 64; s++) { let t = 0; for (let e = s; e < 64; e++) { t += ink[e] - KEEP - (e < 6 || e > 52 ? .15 : 0); if (t > top) { top = t; from = s; to = e; } } }
      const kept = path.slice(from, to + 1), ks = ink.slice(from, to + 1), mean = ks.reduce((s, x) => s + x, 0) / ks.length; let gap = 0, run = 0; for (const x of ks) { run = x < .15 ? run + 1 : 0; gap = Math.max(gap, run); }
      out[id] = { pts: kept, len: len(kept), ink: mean, gap: gap * len(p) / 63, sure: Math.min(1, mean / .55) * Math.min(1, len(kept) / (len(usual[id].p) * .7)) };
      taken.push(...kept);
    }
    return out;
  }
  // What can be said about a line: how long, how bowed, how clear, where it ends.
  // pts are in the hand's frame, from the thumb side or the top.
  function measure(an, h, pts) {
    const p = even(pts, 40), a = p[0], b = p[39], cx = b[0] - a[0], cy = b[1] - a[1], chord = Math.hypot(cx, cy) || 1e-6;
    const bow = p.reduce((m, q) => { const v = ((q[0] - a[0]) * cy - (q[1] - a[1]) * cx) / chord; return Math.abs(v) > Math.abs(m) ? v : m; }, 0) / chord;
    let ink = 0, gap = 0, run = 0;
    for (const q of p) { const [X, Y] = h.to(q), i = Math.round(X), j = Math.round(Y); let v = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = i + dx, y = j + dy; if (x >= 0 && y >= 0 && x < an.w && y < an.h) v = Math.max(v, an.line[y * an.w + x]); } v = Math.min(1, v); ink += v / 40; run = v < .15 ? run + 1 : 0; gap = Math.max(gap, run / 39); }
    return { a, b, len: len(p), bow, drop: Math.atan2(cy, Math.abs(cx)) * 180 / Math.PI, reach: Math.max(...p.map(q => q[0])), ink, gap };
  }
  return { hand, lines, measure, frame, USUAL };
})();
