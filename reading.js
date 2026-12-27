// Turns the lines on each palm into a reading, from text written in advance.
// Nothing here is generated: each measurement picks one of the sentences below.
const Reading = (() => {
  const join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const MAIN = ['heart', 'head', 'life'];

  // What a measured line is like, in words the sentences below are filed under.
  // The limits sit around the middle of the hands the tracing was tested on.
  function traits(id, m) {
    if (!m) return null;
    const t = { clear: m.ink >= .8, broken: m.gap > .12 };
    if (id === 'heart') { t.end = m.a[0] < -.2 ? 'index' : m.a[0] > .06 ? 'short' : 'middle'; t.curve = Math.abs(m.bow) > .085 ? 'curved' : 'straight'; }
    if (id === 'head') { t.slope = m.drop > 38.5 ? 'sloping' : m.drop < 33.5 ? 'level' : 'gentle'; t.length = m.b[0] > .58 ? 'long' : m.b[0] < .36 ? 'short' : 'medium'; }
    if (id === 'life') { t.sweep = m.reach > .12 ? 'wide' : m.reach < -.02 ? 'close' : 'even'; t.length = m.len > 1.7 ? 'long' : m.len < 1.35 ? 'short' : 'medium'; }
    return t;
  }

  // What was seen, in plain words
  const SEEN = {
    heart: t => `${t.curve === 'curved' ? 'curves up' : 'runs fairly straight'} and ends ${{ index: 'near the index finger', middle: 'under the middle finger', short: 'before it reaches the middle finger' }[t.end]}`,
    head: t => `is ${{ long: 'long', short: 'short', medium: 'of middling length' }[t.length]} and ${{ sloping: 'slopes toward the wrist', level: 'stays fairly level', gentle: 'slopes gently' }[t.slope]}`,
    life: t => `${{ wide: 'sweeps wide into the palm', close: 'keeps close to the thumb', even: 'makes an even curve round the thumb' }[t.sweep]} and is ${{ long: 'long', short: 'short', medium: 'of middling length' }[t.length]}`,
  };
  const ink = t => t.broken ? 'with a gap in it' : t.clear ? 'clearly marked' : 'faint in places';

  // Western: the line's subject, then what this line is like
  const WEST = {
    heart: {
      core: 'The heart line shows how you love and how readily you show it.',
      end: { index: 'Yours reaches toward the index finger, which is read as idealistic, with high hopes of the people you love.', middle: 'Yours ends under the middle finger, which is read as warm but self-protective, giving trust in stages.', short: 'Yours stops before the middle finger, which is read as love shown to a few people, through deeds more than words.' },
      curve: { curved: 'Its upward curve suggests affection that is spoken and shown.', straight: 'Its straighter path suggests feeling that is thought through before it is shared.' },
    },
    head: {
      core: 'The head line describes how you think, not how clever you are.',
      slope: { sloping: 'Yours slopes toward the wrist, which leans to imagination, stories and possibilities.', level: 'Yours stays fairly level, which is read as practical, factual and hard to distract.', gentle: 'Yours slopes gently, which is read as a balance of common sense and imagination.' },
      length: { long: 'Its length suggests a mind that likes to go into detail before it settles.', short: 'A shorter line is read as quick, direct thinking that prefers a clear point.', medium: 'Its middling length suggests someone who weighs things up without getting stuck.' },
    },
    life: {
      core: 'The life line is read for energy, roots and changes of direction, not for how long you will live.',
      sweep: { wide: 'Yours sweeps wide into the palm, which suggests an outgoing nature that spends energy freely.', close: 'Yours keeps close to the thumb, which suggests someone who guards their energy and chooses where it goes.', even: 'Yours makes an even curve, which suggests a steady pace between activity and rest.' },
      length: { long: 'Its long run is read as steady roots.', short: 'Its shorter run is read as a life that draws on more than one source of strength.', medium: 'Its middling run is read as an ordinary share of settled times and changes.' },
    },
  };
  const WEST_INK = { clear: { heart: 'It is clearly marked, which is read as feelings you know well.', head: 'It is clearly marked, which is read as good concentration.', life: 'It is clearly marked, which is read as reliable stamina.' }, faint: { heart: 'It is faint in places, which is read as feelings that take time to settle.', head: 'It is faint in places, which is read as attention that shifts with interest.', life: 'It is faint in places, which is read as energy that comes and goes.' }, broken: { heart: 'The gap is read as a pause or a change of heart along the way.', head: 'The gap is read as a change of mind that mattered.', life: 'The gap is read as a move or a fresh start.' } };

  // Indian and Chinese: the classical subject, then the classical rule on quality
  const INDIA = {
    heart: ['This is Ayu rekha, the uppermost line, which the Sanskrit texts name for long life and not for love. The Garuda Purana singles out one that runs from the little finger to the forefinger.', t => t.end === 'index' ? 'Yours goes most of that way, which is the form the text praises.' : 'Yours stops before the forefinger, so it has the favoured start without the full reach.', ['The Brihat Samhita links deep, glossy lines with wealth, and yours is clearly marked.', 'The Brihat Samhita prefers deep, glossy lines, and yours is fainter, so the sign is a quiet one.']],
    head: ['This is Dhana rekha, which lies between the other two and is read for wealth. The texts read it for fortune, not for the way a person thinks.', () => '', ['Deep, glossy lines go with riches in the Brihat Samhita. Yours is clearly marked, so it counts as a good sign for prosperity.', 'Deep, glossy lines go with riches in the Brihat Samhita. Yours is fainter, which the text would call a modest sign for prosperity.']],
    life: ["This is Pitri rekha, the father's line, which begins at the base of the thumb. An early text reads it for knowledge, and the Samudrika-tilaka reads the first line from the thumb for family.", () => '', ['Yours is clearly marked, so family and learning are both well placed by the usual rule that deep lines are good.', 'Yours is faint in places, so by the usual rule that deep lines are good, family and learning ask for more care.']],
  };
  const CHINA = {
    heart: ['This is the heaven line, tiān wén 天紋. The Mayi Xiangfa gives it to the ruler and the father, and reads it for high or low standing.', ['Its rule is that deep and fine is favourable. Yours is clearly marked, which is a good sign for position and for help from those above you.', 'Its rule is that deep and fine is favourable. Yours is fainter, so standing is read as something earned slowly.']],
    head: ['This is the human line, rén wén 人紋. The Mayi Xiangfa says it shows the worthy and the foolish, and decides wealth or poverty, so character and fortune are read as one matter.', ['Yours is clearly marked, which is the favoured form for both.', 'Yours is faint in places, which is the weaker form, so the old advice would be to build up both with care.']],
    life: ['This is the earth line, dì wén 地紋. The Mayi Xiangfa gives it to the minister and the mother, the ground that everything else stands on.', ['Yours is clearly marked, so by the rule of deep and fine the ground is firm.', 'Yours is faint in places, so by the rule of deep and fine the ground needs tending.']],
  };

  const SUBJECT = {
    heart: { western: 'how you love', indian: 'long life', chinese: 'rank and those above you' }, head: { western: 'how you think', indian: 'wealth', chinese: 'character and fortune' }, life: { western: 'energy and change', indian: 'family and learning', chinese: 'the mother and the ground you stand on' },
    fate: { western: 'direction in work', indian: 'high position', chinese: 'boldness and office' }, bracelets: { western: 'the foundation of the hand', indian: 'honour' }, marriage: { western: 'close attachments', chinese: 'the household' }, sun: { western: 'recognition' }, mercury: { western: 'talk and trade' }, girdle: { western: 'sensitivity' },
  };
  const CLOSE = {
    heart: t => ({ curved: 'Taken as one, it is a line about being open with people.', straight: 'Taken as one, it is a line about choosing people with care.' })[t.curve],
    head: t => ({ sloping: 'Taken as one, it favours making something of your ideas.', level: 'Taken as one, it favours plain sense and steady gains.', gentle: 'Taken as one, it favours ideas that are tested against facts.' })[t.slope],
    life: t => ({ wide: 'Taken as one, it speaks of someone who has strength to share.', close: 'Taken as one, it speaks of someone who does best on home ground.', even: 'Taken as one, it speaks of steady ground and a steady pace.' })[t.sweep],
  };

  // Which palms a tradition reads, best first: the one that leads, then the other
  const palmsOf = (rule, hands) => rule.use.map(s => ({ side: s, ...hands[s] }));

  function west(id, palms) {
    const have = palms.filter(p => p.lines[id]); if (!have.length) return 'This line was not found on the palm that Western palmistry reads.';
    const t = have[0].lines[id].t, w = WEST[id], keys = Object.keys(w).filter(k => k !== 'core');
    const out = [w.core, ...keys.map(k => w[k][t[k]]), WEST_INK[t.broken ? 'broken' : t.clear ? 'clear' : 'faint'][id]];
    if (have[1]) { const o = have[1].lines[id].t, differ = keys.filter(k => o[k] !== t[k]); out.push(differ.length ? `On the ${have[1].side} palm, for what you started with, it ${SEEN[id](o)}, so this is a side of you that has changed.` : `The ${have[1].side} palm, for what you started with, shows much the same, so this has been with you from early on.`); }
    return out.join(' ');
  }
  function old(id, t, book) { const [core, a, b] = book[id], own = typeof a === 'function' ? a(t) : '', q = typeof a === 'function' ? b : a; return [core, own, t.broken && book === INDIA ? 'There is a gap in yours, and the Garuda Purana prefers a line that is whole.' : q[t.clear ? 0 : 1]].filter(Boolean).join(' '); }

  function together(id, on, palms, t) {
    const subj = SUBJECT[id] || {}, by = on.filter(([k]) => subj[k]), out = [];
    if (by.length > 1) out.push(`The same crease stands for ${join(by.map(([k, n]) => `${subj[k]} in the ${n} reading`))}.`);
    if (t && on.length > 1) { const c = palms.map(p => p.lines[id]?.t.clear); out.push(c.every(Boolean) ? 'All of them favour a clear line, and you have one.' : c.some(Boolean) ? 'All of them favour a clear line, and yours is clearer on one palm than on the other.' : 'All of them favour a clear line, so a fainter one is a quieter sign in each.'); }
    if (t && CLOSE[id]) out.push(CLOSE[id](t));
    if (!t && by.length < 2 && on.length > 1) out.push(by.length ? `Only the ${by[0][1]} reading gives this line a meaning of its own, so it adds detail without changing the whole.` : '');
    if (!out.join('')) out.push('This adds detail to the main lines without changing them.');
    return out.filter(Boolean).join(' ');
  }

  // Hand form, from what the person says about their palm and fingers
  const ELEMENT = {
    'square short': ['Earth', 'steady', 'A square palm with shorter fingers is the Earth hand. It is read as practical, patient and loyal, with a liking for things that can be made, mended or grown.', { think: 'practical', feel: 'reserved' }],
    'square long': ['Air', 'quick-minded', 'A square palm with long fingers is the Air hand. It is read as curious and talkative, quick to compare ideas and happiest with something to work out.', { think: 'practical', feel: 'open' }],
    'long short': ['Fire', 'lively', 'A long palm with shorter fingers is the Fire hand. It is read as warm, active and impatient to begin, with energy that others tend to follow.', { think: 'imaginative', feel: 'open' }],
    'long long': ['Water', 'sensitive', 'A long palm with long fingers is the Water hand. It is read as intuitive and receptive, quick to pick up a mood and in need of quiet time.', { think: 'imaginative', feel: 'reserved' }],
  };

  // hands: { left|right: { lines: { id: { t } }, marks: [{ type, place }] } }
  // rules: from rulesFor(); on: the traditions being read; form: { palm, fingers, mount }
  function make({ hands, rules, on, form }) {
    const used = [...new Set(on.flatMap(([k]) => rules[k].use))], all = used.map(s => ({ side: s, ...hands[s] })), items = [];
    const lead = palmsOf(rules.western, hands), both = all.length > 1;
    const text = (id, k) => { const l = palmsOf(rules[k], hands).find(p => p.lines[id])?.lines[id]; return l && (k === 'indian' ? old(id, l.t, INDIA) : old(id, l.t, CHINA)); };
    for (const { id, name, ...line } of LINES) {
      const with_ = all.filter(p => p.lines[id]); if (!with_.length) continue;
      const it = { id, title: name }, main = MAIN.includes(id);
      const say = p => `On the ${p.side} palm it ${main ? `${SEEN[id](p.lines[id].t)}, and is ${ink(p.lines[id].t)}` : `is ${ink(p.lines[id].t)}`}.`;
      it.seen = with_.map(say).join(' ') + (both && with_.length < all.length ? ` It was not found on the ${all.find(p => !p.lines[id]).side} palm.` : '');
      for (const [k, n] of on) it[k] = !palmsOf(rules[k], hands).some(p => p.lines[id]) ? `${n} palmistry reads your ${rules[k].label}, where this line was not found.` : !main ? line[k][1] : k === 'western' ? west(id, lead) : text(id, k);
      it.together = together(id, on, with_, main ? (lead.find(p => p.lines[id]) || with_[0]).lines[id].t : null); items.push(it);
    }
    for (const m of MARKS) {
      const at = all.flatMap(p => p.marks.filter(x => x.type === m[0]).map(x => ({ side: p.side, place: x.place }))); if (!at.length) continue;
      const it = { id: 'mark', title: m[0], seen: `You marked this ${join(at.map(a => `on the ${a.side} palm${a.place ? `, ${a.place}` : ''}`))}.` };
      for (const [k, n] of on) it[k] = rules[k].use.some(s => at.some(a => a.side === s)) ? m[2 + TRADITIONS.indexOf(k)] : `${n} palmistry reads your ${rules[k].label}, where you did not mark this.`;
      it.together = on.length > 1 ? 'The traditions name marks separately, so take the one that fits the shape you see best.' : 'A mark adds colour to the lines around it and is not read alone.'; items.push(it);
    }
    const mount = MOUNTS.find(m => m.id === form.mount);
    if (mount) items.push({ id: 'mount', title: `Fullest part: ${mount.name.toLowerCase()}`, seen: 'You chose this as the fullest part of your palm.', ...Object.fromEntries(on.map(([k]) => [k, `${mount[k][0]}. ${mount[k][1]}`])), together: 'The fullest part of the hand is read as the place where energy gathers, whichever name it is given.' });

    // The whole
    const T = id => lead.find(p => p.lines[id])?.lines[id].t, h = T('heart'), d = T('head'), l = T('life'), el = ELEMENT[`${form.palm} ${form.fingers}`], whole = [];
    const adj = el?.[1] || { wide: 'open', close: 'careful', even: 'even' }[l?.sweep] || 'quiet';
    const parts = [`${/^[aeiou]/.test(adj) ? 'An' : 'A'} ${adj} hand`]; if (h) parts.push(h.curve === 'curved' ? 'a warm heart' : 'a careful heart'); if (d) parts.push({ sloping: 'a wandering mind', level: 'a clear head', gentle: 'a balanced mind' }[d.slope]);
    const w1 = []; if (el) w1.push(`Your hand has the ${el[0]} form, which is read as ${el[1]} by nature.`);
    if (h) w1.push(`In love and friendship you come across as ${h.curve === 'curved' ? 'someone who lets people know they matter' : 'someone who thinks before showing much'}, ${{ index: 'with high hopes of those you choose', middle: 'and trust is given in stages', short: 'and a few people get most of your care' }[h.end]}.`);
    if (d) w1.push(`Your thinking is ${{ sloping: 'imaginative, and it follows a thought to see where it leads', level: 'practical, and it goes for what can be checked', gentle: 'balanced, with room for both facts and ideas' }[d.slope]}${{ long: ', though you may take your time over it', short: ', and you like to get to the point', medium: '' }[d.length]}.`);
    if (l) w1.push(`Your energy ${{ wide: 'goes outward, and you have some to spare for other people', close: 'is kept for what matters most to you', even: 'runs at a steady pace' }[l.sweep]}.`);
    if (w1.length) whole.push(w1.join(' '));
    if (lead.length > 1) { const same = MAIN.filter(id => lead.every(p => p.lines[id]) && Object.keys(WEST[id]).every(k => lead[0].lines[id].t[k] === lead[1].lines[id].t[k])), moved = MAIN.filter(id => lead.every(p => p.lines[id]) && !same.includes(id)); const N = ids => join(ids.map(i => i)); if (same.length + moved.length) whole.push(`Western palmistry compares your two hands. ${moved.length ? `The ${N(moved)} line${moved.length > 1 ? 's have' : ' has'} changed from the ${lead[1].side} palm to the ${lead[0].side}, which is read as something you have worked on or lived through.` : `The main lines match on both, which is read as staying close to how you started.`}${moved.length && same.length ? ` The ${N(same)} line${same.length > 1 ? 's match' : ' matches'}, so that part of you has held steady.` : ''}`); }
    const oldWay = (k, words) => { const ps = palmsOf(rules[k], hands)[0], ids = MAIN.filter(id => ps.lines[id]); if (!ids.length) return ''; const good = ids.filter(id => ps.lines[id].t.clear && !ps.lines[id].t.broken), weak = ids.filter(id => !good.includes(id)); return `${good.length ? `it finds ${join(good.map(id => words[id]))} clearly marked, which it counts as favourable` : 'it finds the main lines fine and light, which it counts as a quiet hand'}${good.length && weak.length ? `, and ${join(weak.map(id => words[id]))} fainter` : ''}`; };
    const says = []; for (const [k, n, words] of [['indian', 'Indian', { heart: 'the line of long life', head: 'the line of wealth', life: "the father's line" }], ['chinese', 'Chinese', { heart: 'the heaven line of rank', head: 'the human line of character and fortune', life: 'the earth line of the mother' }]]) if (on.some(([x]) => x === k)) { const s = oldWay(k, words); if (s) says.push(`The ${n} reading looks at your ${rules[k].label} alone, and ${s}.`); }
    if (says.length) whole.push(says.join(' '));
    const extra = items.filter(i => !MAIN.includes(i.id)).map(i => i.id === 'mount' ? 'the fullest part of your palm' : i.id === 'mark' ? `the ${i.title.toLowerCase()} mark` : `the ${i.title.toLowerCase()}`);
    whole.push(`${extra.length ? `You also have ${join(extra)}, read below. ` : ''}${on.length > 1 ? 'The traditions ask different questions of the same hand, so where they differ, both can stand.' : 'Take what rings true and leave the rest.'}`);

    const out = { headline: join(parts), whole, items };
    if (el && (h || d)) {
      const lines = { think: d && { sloping: 'imaginative', level: 'practical' }[d.slope], feel: h && (h.curve === 'curved' ? 'open' : 'reserved') }, keys = ['think', 'feel'].filter(k => lines[k]), hit = keys.filter(k => lines[k] === el[3][k]).length;
      const verdict = !keys.length ? 'partly' : hit === keys.length ? 'agree' : hit ? 'partly' : 'clash';
      out.split = { form: el[2], verdict,
        lines: [d && { sloping: 'The head line leans to imagination.', level: 'The head line leans to plain facts.', gentle: 'The head line sits between facts and imagination.' }[d.slope], h && (h.curve === 'curved' ? 'The heart line is open and shows its feelings.' : 'The heart line is reserved and thinks its feelings through.'), l && { wide: 'The life line reaches outward.', close: 'The life line stays near home.', even: 'The life line keeps an even course.' }[l.sweep]].filter(Boolean).join(' '),
        meaning: { agree: 'The form is your temperament and the lines are what you do with it. Here they say the same thing, which is read as someone at ease in their own nature.', partly: 'The form is your temperament and the lines are what you do with it. Here they agree in part, which is read as a nature you have stretched in one direction.', clash: 'The form is your temperament and the lines are what you do with it. Here they pull apart, which is read as someone who has learned to act against habit.' }[verdict] };
    }
    out.ask = [h && (h.curve === 'curved' ? 'Who hears from you less often than they should?' : 'Who would be glad to be told what you already feel?'), d && { sloping: 'Which idea of yours deserves a first small step this month?', level: 'Where might a guess serve you better than another fact?', gentle: 'Which decision have you already made, but not yet acted on?' }[d.slope], !h && !d && l && 'What gives you energy, and how often do you do it?'].filter(Boolean);
    return out;
  }
  return { traits, make };
})();
const TRADITIONS = ['western', 'indian', 'chinese'];
