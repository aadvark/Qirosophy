{
  const $ = id => document.getElementById(id), all = q => document.querySelectorAll(q);
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const clamp = v => Math.min(1, Math.max(0, v)), ease = v => v * v * (3 - 2 * v);

  /* The four main lines, in the coordinates of the 900 by 1200 palm artwork */
  const LINES = [
    { d: 'M716 742C600 745 475 725 408 632', color: '#ce2d19', at: [80, 59.5] },
    { d: 'M262 772C380 760 520 810 655 905', color: '#1d55c4', at: [75, 73.5] },
    { d: 'M262 762C400 765 480 900 425 1062', color: '#0c7c59', at: [28, 82] },
    { d: 'M490 1050C475 930 490 800 462 668', color: '#a35f00', at: [58, 90.5] },
  ];
  all('.trace').forEach(s => { s.innerHTML = LINES.map((l, i) => `<path pathLength="1" d="${l.d}" style="--i:${i}"/>`).join(''); });
  all('.lines').forEach(s => { s.innerHTML = LINES.map((l, i) => `<g style="--i:${i};--c:${l.color}"><path class="case" pathLength="1" d="${l.d}"/><path class="line" pathLength="1" d="${l.d}"/></g>`).join(''); });

  /* Three traditions */
  const SCHOOLS = {
    western: { title: 'Modern palmistry', text: 'Names lines and mounts after classical planets, and leans toward character more than prophecy.', names: ['Heart line', 'Head line', 'Life line', 'Fate line'], means: ['Love and feeling', 'How you think', 'Energy and roots', 'Direction in work'], left: 'Read for everyone', right: 'Read for everyone' },
    indian: { title: 'Hastarekha and Samudrika Shastra', text: 'Follows the Garuda Purana, the Brihat Samhita and related texts, which prize signs such as the fish, conch and lotus.', names: ['Ayu rekha', 'Dhana rekha', 'Pitri rekha', 'Urdhva rekha'], means: ['Long life', 'Wealth', 'The father’s line', 'High position'], left: 'Read for a woman', right: 'Read for a man' },
    chinese: { title: 'Shǒu xiàng 手相', text: 'Follows the Mayi Xiangfa 麻衣相法, a classic manual that reads the three main lines as heaven, human and earth.', names: ['Tiān wén 天紋', 'Rén wén 人紋', 'Dì wén 地紋', 'Yù zhù wén 玉柱紋'], means: ['Heaven, for rank', 'Human, for character', 'Earth, for the mother', 'The jade pillar, for boldness'], left: 'Read for a man', right: 'Read for a woman' },
  };
  const press = (prefix, key) => all(`[id^="${prefix}-"]`).forEach(b => b.setAttribute('aria-pressed', b.id === `${prefix}-${key}`));
  function school(key) {
    const s = SCHOOLS[key]; press('t', key);
    $('school').innerHTML = `<h3>${s.title}</h3><p>${s.text}</p><ul>${s.means.map((m, i) => `<li style="--c:${LINES[i].color}">${m}</li>`).join('')}</ul>`;
    document.querySelector('.tags').innerHTML = s.names.map((n, i) => `<b style="--i:${i};--c:${LINES[i].color};left:${LINES[i].at[0]}%;top:${LINES[i].at[1]}%">${n}</b>`).join('');
    for (const side of ['left', 'right']) $(side).querySelector('span').textContent = s[side];
  }
  Object.keys(SCHOOLS).forEach(k => { $('t-' + k).onclick = () => school(k); });
  school('western');

  /* Hand shapes: palm width, palm height, finger length */
  const SHAPES = {
    earth: { size: [168, 168, 104], text: 'Square palm, short fingers' },
    air: { size: [160, 160, 156], text: 'Square palm, long fingers' },
    water: { size: [132, 194, 156], text: 'Long palm, long fingers' },
    fire: { size: [140, 206, 104], text: 'Long palm, short fingers' },
  };
  let size = [...SHAPES.earth.size], run = 0;
  function hand([w, h, f]) {
    const left = 196 - w / 2, top = 392 - h, gap = 5, fw = (w - gap * 3) / 4;
    const fingers = [[.88, -3], [1, -1], [.93, 1.5], [.74, 5]].map(([k, turn], i) => {
      const x = left + i * (fw + gap), len = f * k + 34;
      return `<rect class="body" x="${x}" y="${top + 34 - len}" width="${fw}" height="${len}" rx="${fw / 2}" transform="rotate(${turn} ${x + fw / 2} ${top + 30})"/>`;
    }).join('');
    const tx = left + 20, ty = top + h * .72, tl = f * .72 + 52;
    const at = (x, y) => `${left + x * w} ${top + y * h}`;
    $('morph').innerHTML = `${fingers}<rect class="body" x="${tx - fw * .56}" y="${ty - tl}" width="${fw * 1.12}" height="${tl + 20}" rx="${fw * .56}" transform="rotate(-42 ${tx} ${ty})"/><rect class="body" x="${left}" y="${top}" width="${w}" height="${h}" rx="38"/>
      <path class="crease" d="M${at(1, .3)}C${at(.75, .34)} ${at(.45, .3)} ${at(.36, .1)}M${at(.04, .36)}C${at(.35, .34)} ${at(.62, .46)} ${at(.86, .66)}M${at(.04, .36)}C${at(.4, .4)} ${at(.52, .68)} ${at(.4, .96)}"/>`;
  }
  function shape(key) {
    press('s', key); $('shape').textContent = SHAPES[key].text;
    const from = [...size], to = SHAPES[key].size, id = ++run, t0 = performance.now();
    if (still.matches) { size = [...to]; hand(size); return; }
    const tick = now => {
      if (id !== run) return;
      const t = clamp((now - t0) / 650), k = 1 - (1 - t) ** 3 * Math.cos(t * 5);
      size = from.map((v, i) => v + (to[i] - v) * k); hand(size);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  Object.keys(SHAPES).forEach(k => { $('s-' + k).onclick = () => shape(k); });
  hand(size);

  /* Marks, with a short meaning */
  const MARKS = [
    ['Cross', 'M8 8L32 32M32 8L8 32', 'A turning point'],
    ['Star', 'M20 5L20 35M7 12L33 28M33 12L7 28', 'A sudden, striking event'],
    ['Triangle', 'M20 6L34 32L6 32Z', 'Skill and balance'],
    ['Square', 'M8 8H32V32H8Z', 'Protection'],
    ['Island', 'M4 20H11C15 9 25 9 29 20C25 31 15 31 11 20M29 20H36', 'Divided energy'],
    ['Grille', 'M8 13H32M8 20H32M8 27H32M13 8V32M20 8V32M27 8V32', 'Strong but scattered energy'],
    ['Trident', 'M20 36V8M20 20C9 20 9 14 9 8M20 20C31 20 31 14 31 8', 'Success from several sources'],
    ['Fish', 'M5 13C15 5 27 9 30 20C27 31 15 35 5 27M5 13L30 20L36 12M30 20L36 28M5 13C2 18 2 22 5 27', 'Generosity in Indian texts, high office in Chinese ones'],
  ];
  $('marks').innerHTML = MARKS.map((m, i) => `<li style="--i:${i}"><svg viewBox="2 2 36 36" aria-hidden="true"><path pathLength="1" d="${m[1]}"/></svg><b>${m[0]}</b><span>${m[2]}</span></li>`).join('');

  /* The logo, one stroke at a time: palm, tail, creases, then each finger from the base up */
  const LOGO = [
    ['M133 106A46 46 0 1 1 41 106A46 46 0 1 1 133 106', 10.5], ['M42 105C78 101 97 121 111 135C121 145 130 151 143 149', 9.5], ['M132 103C111 109 90 103 83 80', 7], ['M42 109C72 110 85 127 78 150', 7],
    ...['M23.9 90.3L17.2 81', 'M9.6 70.5L3.4 62', 'M54 51.1L51.2 42.4', 'M47.2 30.1L44.7 22.5', 'M40.8 10.3L38.6 3.6', 'M76.2 44.9L74.7 32.8', 'M73.2 20L71.9 9.4', 'M70.3 -3.4L69.2 -12.6', 'M98.8 45.1L100.3 34.9', 'M102.1 22.1L103.3 13.2', 'M105.1 .5L106.2 -7.3', 'M121.9 52.3L124.3 46.3', 'M129.1 34.3L131.4 28.7', 'M136.2 16.8L138.3 11.5'].map(d => [d, 10.5]),
  ];
  const mark = document.querySelector('.mark');
  mark.innerHTML = LOGO.map(([d, w], i) => `<path pathLength="1" d="${d}" stroke-width="${w}" style="--i:${i}"/>`).join('');

  /* Drawings that play when they come into view */
  if (!still.matches && 'IntersectionObserver' in window) {
    const drawn = [$('marks'), mark];
    drawn.forEach(e => e.classList.add('wait'));
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('wait'); seen.unobserve(e.target); } }), { threshold: .3 });
    drawn.forEach(e => seen.observe(e));
  }

  /* Scroll: photo, then ink, then lines, then the finished reading */
  const stage = $('stage'), steps = document.querySelector('.steps'), step = document.querySelector('.step'), fan = $('fan'), tilt = document.querySelector('.tilt'), named = document.querySelector('.named');
  const set = (e, k, v) => e.style.setProperty(k, v.toFixed(3));
  let queued = false;
  function paint() {
    queued = false;
    const vh = innerHeight, narrow = innerWidth <= 760, r = steps.getBoundingClientRect(), h = step.offsetHeight;
    const p = narrow ? (vh * .74 - r.top) / h - .18 : (vh * .5 - r.top) / h - .5; // 0 as step one is read, 3 at step four
    const soft = v => still.matches ? (v > .5 ? 1 : 0) : ease(clamp(v));
    set(stage, '--scan', soft((p - .25) / .7)); set(stage, '--draw', still.matches ? soft(p - 1) : clamp((p - 1.2) / .75)); set(stage, '--sheet', soft((p - 2.3) / .6));
    if (still.matches) return;
    set(tilt, '--sy', clamp(scrollY / vh));
    const fr = fan.getBoundingClientRect(); set(fan, '--o', ease(clamp((vh - fr.top) / (vh * .5 + fr.height * .5))));
    const nr = named.getBoundingClientRect(); set(named, '--draw', clamp((vh * .85 - nr.top) / (nr.height * .75)));
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  set(named, '--draw', 1);
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); still.addEventListener('change', queue); paint();

  /* The hero print leans toward the pointer */
  document.querySelector('.hero').addEventListener('pointermove', e => {
    if (still.matches || e.pointerType === 'touch') return;
    set(tilt, '--rx', e.clientX / innerWidth * 2 - 1); set(tilt, '--ry', e.clientY / innerHeight * 2 - 1);
  });
}
