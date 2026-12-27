{
const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SIDES = ['left', 'right'], KEY = 'qirosophy-v1', TRAD = [['western', 'Western'], ['indian', 'Indian'], ['chinese', 'Chinese']];
const byId = Object.fromEntries(LINES.map(l => [l.id, l]));
const hands = { left: { side: 'left' }, right: { side: 'right' } };
let looked = false, reading = null, downloads = null, edit = null;

/* The drawn hand. The left palm is the right one mirrored. */
const FINGERS = [['M118 270L92 142', 46], ['M168 262L155 78', 51], ['M221 258L223 52', 53], ['M274 266L294 86', 51], ['M286 420C322 390 340 350 368 292', 58]];
const PALM = 'M95 258Q170 220 299 246Q318 330 306 420Q290 470 268 500L268 560L142 560L142 505Q92 440 95 258Z';
const handShape = () => { const g = (c, e) => FINGERS.map(([d, w]) => `<path d="${d}" fill="none" stroke="var(${c})" stroke-width="${w + e}" stroke-linecap="round"/>`).join('') + `<path d="${PALM}" fill="var(${c})" stroke="var(${c})" stroke-width="${e || .1}" stroke-linejoin="round"/>`; return g('--edge', 7) + g('--palm', 0); };
const guide = side => `<svg viewBox="40 14 370 526" aria-hidden="true"><g ${side === 'left' ? 'transform="matrix(-1 0 0 1 450 0)"' : ''}>${handShape()}${LINES.slice(0, 5).map(l => `<path d="${l.d}" fill="none" stroke="var(--edge)" stroke-width="4" stroke-linecap="round"/>`).join('')}</g></svg>`;

/* Capture plates */
$('plates').innerHTML = SIDES.map(s => `<section class="plate" id="p-${s}" aria-labelledby="h-${s}">
  <h3 id="h-${s}">${s === 'left' ? 'Left' : 'Right'} palm</h3>
  <div class="paper" id="paper-${s}">${guide(s)}</div>
  <p class="status" id="st-${s}" role="status"></p>
  <div class="row empty">
    <label class="btn main take">Take photo<input id="cam-${s}" type="file" accept="image/*" capture="environment"></label>
    <label class="btn choose">Choose photo<input id="pick-${s}" type="file" accept="image/*"></label>
    <button class="btn webcam" id="web-${s}" hidden>Use webcam</button>
  </div>
  <div class="tools">
    <div class="seg" role="group" aria-label="View">${[['ink', 'Print'], ['lines', 'Lines'], ['photo', 'Photo']].map(([v, n]) => `<button data-view="${v}" aria-pressed="${v === 'ink'}">${n}</button>`).join('')}</div>
    <label class="slide" for="d-${s}">Line detail<input id="d-${s}" type="range" min="0" max="100" value="50"></label>
    <div class="fix" id="fix-${s}"></div>
    <label class="check" id="lw-${s}" hidden><input id="lab-${s}" type="checkbox" checked>Label the lines</label>
    <div class="row"><button class="btn small" data-do="turn">Rotate</button><button class="btn small" data-do="cut" aria-pressed="true">Hide background</button><button class="btn small" data-do="save" hidden>Save image</button><button class="btn small" data-do="clear">Retake</button></div>
  </div></section>`).join('');

const store = () => { try { localStorage.setItem(KEY, JSON.stringify(snapshot())); } catch { /* storage full or blocked: the page still works */ } };
const snapshot = () => ({ dom: $('dom').value, as: $('as').value, palm: $('palm').value, fingers: $('fingers').value, mount: $('mount').value, reading, hands: SIDES.map(s => { const h = hands[s]; return h.src ? { side: s, src: h.src, turn: h.turn, cut: h.cut, detail: h.detail, view: h.view, obs: h.obs } : null; }) });

const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const pause = () => new Promise(r => setTimeout(r, 30));

async function setPhoto(side, file) {
  const h = hands[side], st = $('st-' + side), url = URL.createObjectURL(file);
  st.textContent = 'Developing the print…';
  try {
    const img = await loadImg(url), k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    Object.assign(h, { src: c.toDataURL('image/jpeg', .85), turn: 0, cut: true, detail: .5, view: 'ink', obs: null });
    clearReading(); await develop(side); store();
  } catch { st.textContent = 'That file could not be opened as a photo. Try a JPEG or PNG.'; }
  finally { URL.revokeObjectURL(url); }
}

async function develop(side) {
  const h = hands[side]; $('st-' + side).textContent = 'Developing the print…'; await pause();
  const img = await loadImg(h.src); h.prep = Vision.prepare(img, h.turn, h.cut); await pause();
  h.an = Vision.analyse(h.prep); h.frame = null;
  const soft = h.an.contrast < .006;
  if (!h.obs) findLines(side);
  $('st-' + side).textContent = h.cut && !h.prep.hand ? 'The hand blends into the background, so the whole photo is used. A plain, contrasting background helps.' : soft ? 'The creases are faint here. Light from one side and a slightly cupped palm bring them out.' : h.obs.unsure ? 'The outline of this hand was hard to follow. Check the lines below, or try a plain background with your fingers apart.' : h.obs.looks && h.obs.looks !== side ? `This looks like a ${h.obs.looks} hand. If the photos are swapped, retake them. If your camera mirrors its pictures, carry on.` : '';
  show(side);
}

/* Finding the lines, on this device */
const frameOf = side => { const h = hands[side]; return h.frame ||= Trace.hand(h.an, side) || Trace.frame({ c: [h.an.w / 2, h.an.h * .62], r: Math.min(h.an.w, h.an.h) * .3, a: 0, f: side === 'left' ? 1 : -1, off: 1, looks: null }); };
const pct = (h, [x, y]) => [+(x / h.an.w * 100).toFixed(2), +(y / h.an.h * 100).toFixed(2)], px = (h, [x, y]) => [x / 100 * h.an.w, y / 100 * h.an.h];
const MAIN = ['heart', 'head', 'life'];
function findLines(side) {
  const h = hands[side], f = frameOf(side), got = Trace.lines(h.an, f);
  h.obs = { found: true, looks: f.looks, unsure: f.off > .17, marks: [], lines: MAIN.filter(id => got[id].len > .5 && got[id].ink > .3).map(id => ({ id, path: got[id].pts.map(p => pct(h, f.to(p))) })) };
  for (const l of h.obs.lines) l.clarity = measure(side, l).ink < .8 ? 'faint' : 'clear';
}
// Runs from the thumb side (heart, head) or from the top (life), however it was drawn
function measure(side, l) {
  const h = hands[side], f = frameOf(side); let p = l.path.map(q => f.from(px(h, q)));
  const k = l.id === 'heart' || l.id === 'head' ? 0 : 1; if (p[0][k] > p.at(-1)[k]) p = p.reverse();
  return Trace.measure(h.an, f, p);
}
const placeOf = (side, m) => { const h = hands[side], [x, y] = frameOf(side).from(px(h, [m.x, m.y])); return Math.hypot(x, y) < .3 ? 'in the hollow of the palm' : y < -1.25 ? 'on a finger' : y < -.45 ? (x < -.3 ? 'under the index finger' : x < .15 ? 'under the middle finger' : x < .55 ? 'under the ring finger' : 'under the little finger') : x < -.2 ? 'at the base of the thumb' : x > .35 ? 'on the outer edge' : y > .9 ? 'near the wrist' : 'in the middle of the palm'; };

/* Checking, redrawing and adding lines */
const HOW = { heart: 'from under the fingers to the outer edge', head: 'from the thumb side across the palm', life: 'from above the thumb down to the wrist', fate: 'from the wrist up toward the middle finger', sun: 'up toward the ring finger', mercury: 'from the wrist up toward the little finger', marriage: 'on the edge, below the little finger', girdle: 'the curve above the heart line', bracelets: 'the crease across the wrist' };
function showFix(side) {
  const h = hands[side], box = $('fix-' + side); if (!h.obs) { box.innerHTML = ''; return; }
  const has = id => h.obs.lines.some(l => l.id === id && l.path?.length > 1), e = edit?.side === side ? edit : null, mark = e?.kind === 'mark';
  box.innerHTML = `<h4>Check the lines</h4><p>${e ? (mark ? `Tap the ${e.id.toLowerCase()} on your palm.` : `Draw the ${byId[e.id].name.toLowerCase()} with your finger, ${HOW[e.id]}. It settles onto the nearest crease.`) : 'Tap a line to redraw or remove it, or to add one you can see.'}</p>
  <div class="chips">${LINES.map(l => `<button type="button" id="ln-${side}-${l.id}" data-line="${l.id}" aria-pressed="${!!e && e.id === l.id}" class="${has(l.id) ? 'on' : ''}" style="--c:${l.color}">${has(l.id) ? '' : '+ '}${l.name}</button>`).join('')}</div>
  <div class="row">${e ? `${!mark && has(e.id) ? `<button type="button" class="btn small" data-fix="drop">Remove this line</button>` : ''}<button type="button" class="btn small" data-fix="end">Done</button>` : `<label class="pickmark">Add a mark<select id="mk-${side}"><option value="">choose</option>${MARKS.filter(m => !m[0].startsWith('Joined')).map(m => `<option>${m[0]}</option>`).join('')}</select></label>${h.obs.marks.length ? `<button type="button" class="btn small" data-fix="unmark">Remove last mark</button>` : ''}`}</div>`;
}
function setEdit(e) { const was = edit?.side; edit = e; if (was && was !== e?.side) show(was); if (e) { hands[e.side].view === 'lines' && (hands[e.side].view = 'photo'); $('lab-' + e.side).checked = true; show(e.side); $('paper-' + e.side).scrollIntoView({ block: 'nearest' }); } else if (was) show(was); }
function changed(side) { clearReading(); show(side); store(); }
function drawOn(side, pic) {
  const h = hands[side]; pic.classList.add('drawing'); let pts = null, svg = null;
  const at = e => { const b = pic.querySelector('canvas').getBoundingClientRect(); return [Math.min(100, Math.max(0, (e.clientX - b.left) / b.width * 100)), Math.min(100, Math.max(0, (e.clientY - b.top) / b.height * 100))]; };
  pic.onpointerdown = e => { e.preventDefault(); if (edit.kind === 'mark') { const [x, y] = at(e); h.obs.marks.push({ type: edit.id, x, y }); edit = null; changed(side); return; } pic.setPointerCapture(e.pointerId); pts = [at(e)]; svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('class', 'ink'); svg.innerHTML = `<polyline fill="none" stroke="${byId[edit.id].color}" stroke-width="5" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>`; pic.append(svg); };
  pic.onpointermove = e => { if (!pts) return; const p = at(e), q = pts.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1) return; pts.push(p); svg.firstChild.setAttribute('points', pts.map(p => p.join()).join(' ')); };
  pic.onpointercancel = () => { pts = null; svg?.remove(); };
  pic.onpointerup = () => { if (!pts) return; const p = pts, id = edit.id; pts = null; svg.remove(); if (p.length < 4) return;
    const l = { id, path: Vision.snap(h.an, p.filter((_, i) => i % Math.ceil(p.length / 10) === 0 || i === p.length - 1)) }; l.clarity = measure(side, l).ink < .8 ? 'faint' : 'clear';
    h.obs.lines = [...h.obs.lines.filter(x => x.id !== id), l]; edit = null; changed(side); };
}

function show(side) {
  const h = hands[side], plate = $('p-' + side), paper = $('paper-' + side); plate.classList.toggle('full', !!h.an);
  if (!h.an) { paper.innerHTML = guide(side); refresh(); return; }
  const pic = h.view === 'photo' ? h.prep.photo : Vision.paint(h.an, h.detail, h.view);
  pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', `${side} palm, ${h.view === 'photo' ? 'photo' : 'black and white with creases emphasised'}`);
  const box = document.createElement('div'); box.className = 'pic'; box.append(pic);
  if (h.obs) { const o = document.createElement('div'); o.innerHTML = overlay(h); o.className = 'over'; o.hidden = !$('lab-' + side).checked; box.append(o); }
  if (edit?.side === side) drawOn(side, box);
  paper.replaceChildren(box);
  plate.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === h.view));
  plate.querySelector('[data-do=cut]').setAttribute('aria-pressed', h.cut); $('d-' + side).value = h.detail * 100; $('d-' + side).disabled = h.view === 'photo';
  showFix(side); $('lw-' + side).hidden = !h.obs; plate.querySelector('[data-do=save]').hidden = !downloads; refresh();
}

const linesOf = h => (h.obs?.lines || []).filter(l => byId[l.id] && l.path?.length > 1);
function overlay(h) {
  const w = h.an.w, H = h.an.h, u = Math.max(w, H) / 100, used = [];
  let s = '';
  for (const casing of [true, false]) for (const l of linesOf(h)) s += `<polyline points="${l.path.map(p => `${p[0] * w / 100},${p[1] * H / 100}`).join(' ')}" fill="none" stroke="${casing ? '#fff' : byId[l.id].color}" stroke-width="${u * (casing ? 1.7 : .85)}" stroke-linecap="round" stroke-linejoin="round" ${!casing && l.clarity === 'faint' ? `stroke-dasharray="${u * 1.6} ${u * 1.3}"` : ''}/>`;
  const marks = h.obs.marks.map((m, i) => `<circle cx="${m.x * w / 100}" cy="${m.y * H / 100}" r="${u * 2.2}" fill="none" stroke="#111" stroke-width="${u * .4}"/><text x="${m.x * w / 100 + u * 2.8}" y="${m.y * H / 100 + u}" class="tag" font-size="${u * 2.8}" stroke-width="${u}">${esc(m.type)}</text>`).join('');
  for (const l of linesOf(h)) {
    const p = l.path[l.path.length >> 1], len = byId[l.id].name.length * u * 1.6; let x = Math.min(w - len - u, Math.max(u, p[0] * w / 100 + u)), y = p[1] * H / 100 - u * 1.2;
    while (used.some(q => Math.abs(q[1] - y) < u * 3.4 && x < q[0] + q[2] && q[0] < x + len)) y += u * 3.5;
    used.push([x, y, len]); s += `<text x="${x}" y="${y}" class="tag" fill="${byId[l.id].color}" font-size="${u * 3.1}" stroke-width="${u}">${byId[l.id].name}</text>`;
  }
  return `<svg viewBox="0 0 ${w} ${H}">${s}${marks}</svg>`;
}

for (const side of SIDES) {
  const h = hands[side], plate = $('p-' + side);
  for (const id of ['cam-', 'pick-']) $(id + side).addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) setPhoto(side, f); });
  $('paper-' + side).addEventListener('dragover', e => e.preventDefault());
  $('paper-' + side).addEventListener('drop', e => { e.preventDefault(); const f = [...e.dataTransfer.files].find(f => f.type.startsWith('image/')); if (f) setPhoto(side, f); });
  $('d-' + side).addEventListener('input', e => { h.detail = e.target.value / 100; cancelAnimationFrame(h.raf); h.raf = requestAnimationFrame(() => show(side)); });
  $('d-' + side).addEventListener('change', store); $('lab-' + side).addEventListener('change', () => show(side)); $('web-' + side).onclick = () => webcam(side);
  plate.addEventListener('change', e => { if (e.target.id === 'mk-' + side && e.target.value) setEdit({ side, kind: 'mark', id: e.target.value }); });
  plate.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.view) { h.view = b.dataset.view; show(side); store(); }
    const act = b.dataset.do; if (b.dataset.line) setEdit(edit?.side === side && edit.id === b.dataset.line ? null : { side, kind: 'line', id: b.dataset.line });
    if (b.dataset.fix === 'end') setEdit(null);
    if (b.dataset.fix === 'drop') { h.obs.lines = h.obs.lines.filter(l => l.id !== edit.id); edit = null; changed(side); }
    if (b.dataset.fix === 'unmark') { h.obs.marks.pop(); changed(side); }
    if (!act) return; if (edit?.side === side) edit = null;
    if (act === 'clear') { for (const k of Object.keys(h)) if (k !== 'side') delete h[k]; $('st-' + side).textContent = ''; clearReading(); show(side); store(); }
    if (act === 'turn' || act === 'cut') { if (act === 'turn') h.turn = (h.turn + 1) % 4; else h.cut = !h.cut; h.obs = null; clearReading(); await develop(side); store(); }
    if (act === 'save') saveImage(side);
  });
}

// A print with its labels drawn in, as one picture.
async function flat(h, src, labels) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  if (h.obs && labels) { const s = overlay(h).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" font-family="sans-serif" font-weight="700" `).replaceAll('class="tag"', 'stroke="#fff" paint-order="stroke" stroke-linejoin="round"'); g.drawImage(await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)), 0, 0); }
  return c;
}
async function saveImage(side) {
  const c = await flat(hands[side], $('paper-' + side).querySelector('canvas'), $('lab-' + side).checked);
  try { await downloads.save({ filename: `qirosophy-${side}-palm.png`, data: await new Promise(r => c.toBlob(r, 'image/png')) }); } catch { $('st-' + side).textContent = 'The image was not saved.'; }
}

async function savePdf() {
  const b = $('pdf'), say = t => { $('pdfsay').textContent = t; }; b.disabled = true; say('Setting the pages…');
  try {
    const palms = []; for (const s of SIDES) if (hands[s].an) palms.push({ side: s, canvas: await flat(hands[s], Vision.paint(hands[s].an, hands[s].detail, 'ink'), true) });
    const when = new Date(reading.at || Date.now()), sel = $('dom'), data = await ReadingPDF.make({ reading, palms, hand: [...sel.options].find(o => o.value === reading.hand)?.text || sel.selectedOptions[0].text, date: when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) });
    say('');
    try { await downloads.save({ filename: 'qirosophy-reading.pdf', data }); say('PDF saved.'); } catch { say('The PDF was not saved.'); }
  } catch { say('The PDF could not be made. Please try again.'); }
  finally { b.disabled = false; }
}

/* Taking a photo. On an ordinary page and in the Android app, Take photo opens the
   phone's own camera through the file input. Inside claude.ai that input may only
   offer saved pictures, so there the page tries a live camera view instead, and says
   so plainly when the host does not allow one. */
const hosted = self !== top || !!window.claude?.hot;
let stream = null;
const stopCam = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; if ($('camera').open) $('camera').close(); };
const NOCAM = 'This view cannot open the camera. Take the picture with your phone’s camera app, then tap Choose photo.';
function noCamera() { document.querySelectorAll('.take,.webcam').forEach(b => b.hidden = true); document.querySelectorAll('.choose').forEach(b => b.classList.add('main')); }
async function webcam(side, back) {
  const st = $('st-' + side), wait = setTimeout(() => { st.textContent = 'Still waiting for the camera. If nothing opens, use Choose photo.'; }, 6000); st.textContent = 'Opening the camera…';
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 }, ...(back ? { facingMode: { ideal: 'environment' } } : {}) } }); }
  catch { st.textContent = NOCAM; noCamera(); return; }
  finally { clearTimeout(wait); }
  st.textContent = ''; $('video').srcObject = stream; $('camtitle').textContent = `Hold your ${side} palm to the camera`; $('camera').showModal();
  $('snap').onclick = () => { const v = $('video'), c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; if (!c.width) return; c.getContext('2d').drawImage(v, 0, 0); c.toBlob(b => { stopCam(); setPhoto(side, b); }, 'image/jpeg', .92); };
}
if (hosted) {
  for (const s of SIDES) $('cam-' + s).addEventListener('click', e => { e.preventDefault(); webcam(s, true); });
  // Where the host can tell us beforehand that there is no camera, do not offer one
  Promise.resolve(window.claude?.use?.('permissions')).then(p => p?.state?.('camera')).then(v => { if (v === 'unavailable') noCamera(); }).catch(() => {});
}
$('nocam').onclick = stopCam; $('camera').addEventListener('close', stopCam);
if (!hosted && navigator.mediaDevices?.getUserMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) document.querySelectorAll('.webcam').forEach(b => b.hidden = false);

/* Which palm each tradition reads, given the answers and the palms there are */
function rulesFor(got) {
  const rules = handRules($('dom').value, $('as').value);
  for (const [t, r] of Object.entries(rules)) {
    if (r.off) { rules[t] = { ...r }; continue; }
    const want = r.equal ? [r.lead, r.other] : [r.lead];
    r.use = want.filter(s => got.includes(s)); r.missing = want.filter(s => !got.includes(s));
    // A tradition never borrows the palm it does not read
    if (!r.use.length) r.off = `${r.why} Add that palm to include it.`;
    r.label = r.use.length > 1 ? 'both palms' : `${r.use[0] || r.lead} palm`;
  }
  return rules;
}
const active = rules => TRAD.filter(([t]) => !rules[t].off);
function showRules() {
  const got = SIDES.filter(s => hands[s].an), rules = rulesFor(got.length ? got : SIDES);
  $('rules').innerHTML = TRAD.map(([t, n]) => { const r = rules[t], head = r.off ? 'Not included yet' : r.label[0].toUpperCase() + r.label.slice(1); return `<div><h4>${n}</h4><p><b>${head}</b>${r.off || r.why + (r.missing.length ? ` Your ${r.missing[0]} palm is missing, so only half of this is read.` : '')}</p></div>`; }).join('');
}

/* The reading, put together from text written in advance */
$('go').onclick = () => {
  const got = SIDES.filter(s => hands[s].an); if (!got.length) return; if (edit) setEdit(null);
  const rules = rulesFor(got), on = active(rules), seen = Object.fromEntries(got.map(s => [s, {
    lines: Object.fromEntries(linesOf(hands[s]).map(l => [l.id, { t: Reading.traits(l.id, measure(s, l)) }])),
    marks: hands[s].obs.marks.map(m => ({ type: m.type, place: Number.isFinite(m.x) ? placeOf(s, m) : m.where || '' })),
  }]));
  if (!got.some(s => Object.keys(seen[s].lines).length)) { $('progress').textContent = 'Add at least one line above, and the reading can begin.'; return; }
  $('progress').textContent = '';
  reading = { ...Reading.make({ hands: seen, rules, on, form: { palm: $('palm').value, fingers: $('fingers').value, mount: $('mount').value } }), at: Date.now(), hand: $('dom').value, palms: Object.fromEntries(on.map(([t]) => [t, rules[t].label])) };
  renderReading(); refresh(); store(); scrolled.interpretation = 0; goTo('interpretation');
};

function refresh() {
  showRules();
  const n = SIDES.filter(s => hands[s].an).length, go = $('go');
  go.textContent = reading ? 'Read again' : n === 1 ? 'Read this palm' : 'Read my palms'; go.disabled = !n; $('clear').hidden = !n;
  $('hint').textContent = !n ? 'Add both palms, because the traditions read different hands. One is enough to start.' : !$('as').value ? 'Answer “Read me as” to add the Indian and Chinese readings. Without it, the reading is Western only.' : n === 1 ? 'Add the other palm so that every tradition can read the hand it asks for.' : '';
}
function clearReading() { reading = null; $('reading').hidden = true; $('progress').textContent = ''; refresh(); }

const readIn = r => TRAD.filter(([t]) => !r.palms || r.palms[t]);
function renderReading() {
  const r = reading; if (!r) return;
  const v = { agree: 'Form and lines agree', partly: 'Form and lines partly agree', clash: 'Form and lines pull apart' }[r.split?.verdict] || 'Form and lines';
  $('reading').innerHTML = `<div class="band gold"><div class="top"><h2>${esc(r.headline)}</h2>${document.querySelector('.brand svg').outerHTML}</div><div class="whole">${(Array.isArray(r.whole) ? r.whole : [r.whole]).map(p => `<p>${esc(p)}</p>`).join('')}</div>
  ${Array.isArray(r.ask) && r.ask.length ? `<div class="ask"><h3>To think about</h3>${r.ask.map(q => `<p>${esc(q)}</p>`).join('')}</div>` : ''}<div class="row"><button class="btn main big" id="pdf" hidden>Save as PDF</button><button class="btn big" id="copy">Copy reading</button></div><p id="pdfsay" class="status" role="status"></p></div>
  <div class="band"><h2>Line by line</h2>${r.items.map(i => `<article class="item"><header><h3 ${byId[i.id] ? `style="--c:${byId[i.id].color}"` : ''}>${esc(i.title)}</h3><p>${esc(i.seen)}</p></header><div class="three">${readIn(r).map(([t, n]) => `<div><h4>${n}${r.palms ? `, ${esc(r.palms[t])}` : ''}</h4><p>${esc(i[t])}</p></div>`).join('')}</div><p class="tog"><b>Together</b> ${esc(i.together)}</p></article>`).join('')}</div>
  ${r.split ? `<div class="band blush"><h2>${v}</h2><div class="two"><div class="card"><h3>Chirognomy, the form</h3><p>${esc(r.split.form)}</p></div><div class="card"><h3>Chiromancy, the lines</h3><p>${esc(r.split.lines)}</p></div></div><p class="mean">${esc(r.split.meaning)}</p></div>` : ''}`;
  $('reading').hidden = false; $('pdf').onclick = savePdf; offerPdf();
  $('copy').onclick = async e => { const t = [r.headline, '', ...[].concat(r.whole), '', ...r.items.flatMap(i => [i.title, i.seen, ...readIn(r).map(([k, n]) => `${n}${r.palms ? ` (${r.palms[k]})` : ''}: ${i[k]}`), `Together: ${i.together}`, '']), ...(r.split ? [v, `Form: ${r.split.form}`, `Lines: ${r.split.lines}`, r.split.meaning] : [])].join('\n'); try { await navigator.clipboard.writeText(t); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copy is blocked here'; } };
}

function offerPdf() { if (!$('pdf')) return; $('pdf').hidden = !downloads; if (looked && !downloads) $('pdfsay').textContent = 'This view cannot save files. Open Qirosophy in your own browser to save a PDF.'; }

$('clear').onclick = () => { edit = null; for (const id of ['as', 'palm', 'fingers', 'mount']) $(id).value = ''; for (const s of SIDES) { for (const k of Object.keys(hands[s])) if (k !== 'side') delete hands[s][k]; $('st-' + s).textContent = ''; show(s); } clearReading(); try { localStorage.removeItem(KEY); } catch {} };
for (const id of ['dom', 'as', 'palm', 'fingers', 'mount']) $(id).onchange = () => { refresh(); store(); };
$('mount').innerHTML = '<option value="">not sure</option>' + MOUNTS.filter(m => m.id !== 'plain').map(m => `<option value="${m.id}">${m.name.toLowerCase()}</option>`).join('');

/* Palm map */
let pick = 'heart', layer = 'lines';
function map() {
  const mt = layer === 'mounts';
  $('map').innerHTML = `<svg viewBox="40 14 370 530" role="group" aria-label="Right palm">${handShape()}${LINES.map(l => `<path d="${l.d}" fill="none" stroke="${!mt && l.id === pick ? 'var(--hot)' : 'var(--edge)'}" stroke-width="${!mt && l.id === pick ? 8 : 3}" opacity="${mt ? .25 : 1}" stroke-linecap="round"/>${mt ? '' : `<path d="${l.d}" data-id="${l.id}" fill="none" stroke="transparent" stroke-width="24" style="cursor:pointer"/>`}`).join('')}${mt ? MOUNTS.map(m => `<circle data-id="${m.id}" cx="${m.x}" cy="${m.y}" r="21" fill="${m.id === pick ? 'var(--hot)' : 'var(--edge)'}" style="cursor:pointer"/>`).join('') : ''}</svg>`;
  $('names').innerHTML = (mt ? MOUNTS : LINES).map(l => `<button data-id="${l.id}" aria-pressed="${l.id === pick}">${l.name}</button>`).join('');
  const it = (mt ? MOUNTS : LINES).find(l => l.id === pick);
  $('says').innerHTML = `<h3>${it.name}</h3>` + TRAD.map(([t, n]) => { const [a, b] = it[t]; return `<div><h4>${n}</h4><p><b>${a}</b><br>${b}</p></div>`; }).join('');
  document.querySelectorAll('[data-layer]').forEach(b => b.setAttribute('aria-pressed', b.dataset.layer === layer));
}
$('atlas').addEventListener('click', e => { const b = e.target.closest('[data-id],[data-layer]'); if (!b) return; if (b.dataset.layer) { layer = b.dataset.layer; pick = layer === 'lines' ? 'heart' : 'venus'; } else pick = b.dataset.id; const had = document.activeElement?.dataset?.id; map(); if (had) $('names').querySelector(`[data-id="${pick}"]`)?.focus(); });
$('marks').innerHTML = MARKS.map(m => `<article class="item"><h3 class="mk"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="${m[1]}"/></svg>${m[0]}</h3><div class="three">${TRAD.map(([, n], i) => `<div><h4>${n}</h4><p>${m[i + 2]}</p></div>`).join('')}</div></article>`).join('');
$('form').innerHTML = FORM.map(f => `<div><h3>${f[0]}</h3><p>${f[1]}</p></div>`).join('');
$('branches').innerHTML = BRANCHES.map((b, i) => `<div class="card">${i ? `<svg viewBox="70 230 260 280" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" aria-hidden="true"><g transform="matrix(-1 0 0 1 400 0)">${LINES.slice(0, 4).map(l => `<path d="${l.d}"/>`).join('')}</g></svg>` : '<img src="design/art/hand-outline-white.png" alt="">'}<h3>${b[0]}</h3><b>${b[1]}</b><p>${b[2]}</p></div>`).join('');
$('schools').innerHTML = SCHOOLS.map(b => `<div><h3>${b[0]}</h3><b>${b[1]}</b><p>${b[2]}</p></div>`).join('');
$('history').innerHTML = ORIGINS.map(o => `<div><dt>${o[0]}</dt><dd>${o[1]}</dd></div>`).join('');
map();

/* Start: bring back what was here before a reload */
async function start(d) {
  let s = d?.hands ? d : null; if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (s) { if (s.dom) $('dom').value = s.dom; for (const id of ['as', 'palm', 'fingers', 'mount']) if (s[id]) $(id).value = s[id]; for (const p of s.hands || []) if (p) { const { side, ...rest } = p; Object.assign(hands[side], rest); try { await develop(side); } catch { delete hands[side].src; } } reading = s.reading || null; renderReading(); }
  refresh();
}
window.claude?.hot?.snapshot(snapshot);
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
refresh();
// Saving goes through the host when there is one (claude.ai, the Android app), and
// through an ordinary download on a plain website.
const link = { save: async ({ filename, data }) => { const a = document.createElement('a'), u = URL.createObjectURL(data); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } };
(window.claude?.use ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : Promise.resolve(link)).then(d => { downloads = d; looked = true; offerPdf(); for (const s of SIDES) if (hands[s].an) show(s); });

// Three screens. Each keeps its own scroll position, and Back moves between them.
const VIEWS = ['reader', 'interpretation', 'origins'], scrolled = {}; let view = 'reader';
const viewOf = () => VIEWS.find(v => location.hash === '#' + v) || 'reader';
function showView(v) {
  if (v === view) return; scrolled[view] = scrollY; view = v;
  for (const id of VIEWS) $('view-' + id).hidden = id !== v;
  document.querySelectorAll('.tabs a').forEach(a => a.dataset.view === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo({ top: scrolled[v] || 0, behavior: 'instant' });
}
function goTo(v) {
  if (v === view) return scrollTo({ top: 0 });
  showView(v); $('view-' + v).focus({ preventScroll: true });
  try { history.pushState(null, '', '#' + v); } catch { /* some hosts do not allow it; the screens still switch */ }
}
document.querySelectorAll('a[data-view]').forEach(a => a.onclick = e => { e.preventDefault(); goTo(a.dataset.view); });
addEventListener('popstate', () => showView(viewOf())); showView(viewOf());
}
