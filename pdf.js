// Lays the reading out as an A4 PDF with real, selectable text.
const ReadingPDF = (() => {
  const LOOK = { red: '#ce2d19', gold: '#f6b42c', ink: '#1b1416', blush: '#fbe3dc', deepred: '#a8200e', soft: '#5e4c4a', white: '#ffffff', rule: '#e9cfc7' };
  const W = 210, H = 297, M = 18, PT = 0.3528; // millimetres; PT turns points into them
  const han = c => /[\u2e80-\u9fff\uf900-\ufaff]/.test(c);

  const load = src => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)?.dataset.done) return ok(); const s = document.createElement('script'); s.src = src; s.onload = () => { s.dataset.done = 1; ok(); }; s.onerror = () => { s.remove(); no(new Error(src)); }; document.head.append(s); });
  const ready = () => Promise.all([load('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'), load('pdf-fonts.js')]);

  async function make({ reading: r, palms, hand, date }) {
    await ready();
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
    for (const k of ['body', 'bold', 'title', 'han']) { doc.addFileToVFS(k + '.ttf', PDF_FONTS[k]); doc.addFont(k + '.ttf', k, 'normal'); }
    doc.setProperties({ title: `Qirosophy: ${r.headline}`, creator: 'Qirosophy' });
    const T = [['western', 'Western'], ['indian', 'Indian'], ['chinese', 'Chinese']].filter(([t]) => !r.palms || r.palms[t]), names = T.map(t => t[1]);
    let y = M;

    // Text: plain characters in the chosen font, Chinese ones in the serif
    const clean = s => String(s ?? '').normalize('NFC').replace(/[\u2e80-\u9fff\uf900-\ufaff]/g, c => PDF_FONTS.hanChars.includes(c) ? c : '').replace(/[^\u0000-\u024f\u2010-\u2026\u2e80-\u9fff]/g, '').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim();
    const runs = s => s.match(/[\u2e80-\u9fff\uf900-\ufaff]+|[^\u2e80-\u9fff\uf900-\ufaff]+/g) || [];
    const width = (s, f, z) => runs(s).reduce((n, t) => { doc.setFont(han(t[0]) ? 'han' : f).setFontSize(z); return n + doc.getTextWidth(t); }, 0);
    const put = (s, x, yy, f, z, c) => { doc.setTextColor(c); for (const t of runs(s)) { doc.setFont(han(t[0]) ? 'han' : f).setFontSize(z); doc.text(t, x, yy); x += doc.getTextWidth(t); } };
    const wrap = (s, w, f, z) => { const out = []; let line = ''; for (const word of clean(s).split(' ')) { const next = line ? line + ' ' + word : word; if (line && width(next, f, z) > w) { out.push(line); line = word; } else line = next; } if (line) out.push(line); return out; };
    const block = (lines, x, top, f, z, lead, c) => { lines.forEach((l, i) => put(l, x, top + z * PT * .82 + i * lead, f, z, c)); return top + lines.length * lead; };

    // The hand mark, drawn from the logo's own coordinates
    const logo = (x, yy, size, c) => {
      const k = size / 184, X = n => x + (n + 5) * k, Y = n => yy + (n + 23) * k;
      doc.setDrawColor(c).setLineCap('round');
      doc.setLineWidth(10.5 * k).circle(X(87), Y(106), 46 * k, 'S');
      for (const [a, b, p, q] of [[54, 51.1, 51.2, 42.4], [47.2, 30.1, 44.7, 22.5], [40.8, 10.3, 38.6, 3.6], [76.2, 44.9, 74.7, 32.8], [73.2, 20, 71.9, 9.4], [70.3, -3.4, 69.2, -12.6], [98.8, 45.1, 100.3, 34.9], [102.1, 22.1, 103.3, 13.2], [105.1, .5, 106.2, -7.3], [121.9, 52.3, 124.3, 46.3], [129.1, 34.3, 131.4, 28.7], [136.2, 16.8, 138.3, 11.5], [23.9, 90.3, 17.2, 81], [9.6, 70.5, 3.4, 62]]) doc.line(X(a), Y(b), X(p), Y(q));
      const curve = (w, sx, sy, ...c) => { doc.setLineWidth(w * k); doc.lines(c.map((v, i) => { const [ox, oy] = i ? c[i - 1].slice(4) : [sx, sy]; return v.map((n, j) => (n - (j % 2 ? oy : ox)) * k); }), X(sx), Y(sy), [1, 1], 'S', false); };
      curve(7, 132, 103, [111, 109, 90, 103, 83, 80]); curve(7, 42, 109, [72, 110, 85, 127, 78, 150]); curve(9.5, 42, 105, [78, 101, 97, 121, 111, 135], [121, 145, 130, 151, 143, 149]);
    };

    const page = () => { doc.addPage(); y = M + 11; };
    const room = h => { if (y + h > H - M - 6) page(); };
    const heading = (s, keep = 40) => { const l = wrap(s, W - 2 * M, 'title', 25); room(l.length * 10 + keep); y = block(l, M, y, 'title', 25, 10, LOOK.ink) + 5; };
    const para = (s, z = 11.5, lead = 6, f = 'body', c = LOOK.ink, w = W - 2 * M) => { for (const l of wrap(s, w, f, z)) { room(lead); y = block([l], M, y, f, z, lead, c); } y += lead * .5; };

    // Cover
    doc.setFillColor(LOOK.red).rect(0, 0, W, H, 'F');
    logo(M - 1, 17, 24, LOOK.white); put('Qirosophy', M + 27, 34, 'title', 30, LOOK.white);
    y = block(wrap(r.headline, W - 2 * M, 'title', 38), M, 54, 'title', 38, 14.5, LOOK.white) + 8;
    const foot = H - 30, n = palms.length, gap = 8, cw = n > 1 ? (W - 2 * M - gap) / 2 : 120, top = y, boxH = foot - top - 8;
    palms.forEach((p, i) => {
      const x = n > 1 ? M + i * (cw + gap) : (W - cw) / 2, pad = 6, k = Math.min((cw - 2 * pad) / p.canvas.width, (boxH - 2 * pad - 9) / p.canvas.height), w = p.canvas.width * k, h = p.canvas.height * k;
      doc.setFillColor(LOOK.white).roundedRect(x, top, cw, boxH, 6, 6, 'F');
      put(`${p.side === 'left' ? 'Left' : 'Right'} palm`, x + pad, top + pad + 5, 'title', 15, LOOK.ink);
      doc.addImage(p.canvas.toDataURL('image/jpeg', .92), 'JPEG', x + (cw - w) / 2, top + pad + 9 + (boxH - 2 * pad - 9 - h) / 2, w, h);
    });
    put(`A reading in ${names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0]} palmistry`, M, foot + 6, 'bold', 12, LOOK.white);
    put(clean(`${date}. Writes with: ${hand}.`), M, foot + 12.5, 'body', 12, LOOK.white);

    // The whole reading
    page(); heading('The whole reading');
    for (const p of [].concat(r.whole)) para(p, 12.5, 6.7);
    if (r.split) {
      const v = { agree: 'Form and lines agree', partly: 'Form and lines partly agree', clash: 'Form and lines pull apart' }[r.split.verdict] || 'Form and lines';
      const w = (W - 2 * M - 10) / 2, a = wrap(r.split.form, w, 'body', 11), b = wrap(r.split.lines, w, 'body', 11), m = wrap(r.split.meaning, W - 2 * M, 'bold', 12), h = Math.max(a.length, b.length) * 5.7;
      y += 5; room(h + m.length * 6.2 + 34); heading(v, 0);
      put('Chirognomy, the form', M, y + 4, 'bold', 12, LOOK.red); put('Chiromancy, the lines', M + w + 10, y + 4, 'bold', 12, LOOK.red); y += 7;
      block(a, M, y, 'body', 11, 5.7, LOOK.ink); block(b, M + w + 10, y, 'body', 11, 5.7, LOOK.ink); y += h + 4;
      y = block(m, M, y, 'bold', 12, 6.2, LOOK.ink) + 4;
    }
    const asks = [].concat(r.ask || []);
    if (asks.length) { const l = asks.map(q => wrap(q, W - 2 * M - 16, 'body', 12)), h = l.flat().length * 6.2 + asks.length * 2 + 18; y += 4; room(h); doc.setFillColor(LOOK.gold).roundedRect(M, y, W - 2 * M, h, 6, 6, 'F'); put('To think about', M + 8, y + 10, 'title', 16, LOOK.ink); let t = y + 14; for (const q of l) t = block(q, M + 8, t, 'body', 12, 6.2, LOOK.ink) + 2; y += h; }

    // Line by line: three traditions side by side, never split over a page
    page(); heading('Line by line');
    const g = 7, col = (W - 2 * M - (T.length - 1) * g) / T.length;
    for (const it of r.items) {
      const seen = wrap(it.seen, W - 2 * M, 'body', 11), cols = T.map(([k]) => wrap(it[k], col, 'body', 10)), tog = wrap(it.together, W - 2 * M - 12, 'bold', 11), ch = Math.max(...cols.map(c => c.length)) * 5.1;
      const color = LINES.find(l => l.id === it.id)?.color || LOOK.ink;
      room(9 + seen.length * 5.7 + 9 + ch + 3 + tog.length * 5.7 + 17);
      doc.setFillColor(color).roundedRect(M, y, W - 2 * M, 1.6, .8, .8, 'F'); y += 5;
      y = block([clean(it.title)], M, y, 'title', 16, 8, LOOK.ink);
      y = block(seen, M, y, 'body', 11, 5.7, LOOK.soft) + 3;
      T.forEach(([, name], i) => { put(clean(r.palms ? `${name}, ${r.palms[T[i][0]]}` : name), M + i * (col + g), y + 3.6, 'bold', 10.5, LOOK.red); block(cols[i], M + i * (col + g), y + 5.5, 'body', 10, 5.1, LOOK.ink); });
      y += 5.5 + ch + 3; doc.setFillColor(LOOK.blush).roundedRect(M, y, W - 2 * M, tog.length * 5.7 + 7, 5, 5, 'F'); y = block(tog, M + 6, y + 3.2, 'bold', 11, 5.7, LOOK.ink) + 13;
    }

    const total = doc.getNumberOfPages();
    for (let i = 2; i <= total; i++) { doc.setPage(i); doc.setFillColor(LOOK.red).rect(0, 0, W, 6, 'F'); logo(W - M - 13, 10, 14, LOOK.red); put('Qirosophy. Palmistry is folklore for reflection, not a prediction or advice.', M, H - 11, 'body', 9, LOOK.soft); const s = `${i} of ${total}`; put(s, W - M - width(s, 'body', 9), H - 11, 'body', 9, LOOK.soft); }
    return doc.output('blob');
  }
  return { make };
})();
