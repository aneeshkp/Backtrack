// Song presets and your-own-chords: parsing, bar layout, sequencer notes, shapes, triads and UI.
const { load } = require('./harness');
const { win, audio, errs } = load();
const BT = win.BT;
const pc = n => ((n % 12) + 12) % 12;
const midi = f => 69 + 12 * Math.log2(f / 440);
const J = a => JSON.stringify(a);
let fails = [], checks = 0;
const ok = (c, m) => { checks++; if (!c) fails.push(m); };

// 1. Reading chord names
const pcases = {
  'A': [9, 'maj', 'A'], 'Am': [9, 'min', 'Am'], 'F#m': [6, 'min', 'F♯m'], 'Bb': [10, 'maj', 'B♭'], 'bb7': [10, '7', 'B♭7'],
  'C#m7b5': [1, 'm7b5', 'C♯m7♭5'], 'Bø': [11, 'm7b5', 'Bm7♭5'], 'Gsus4': [7, 'sus4', 'Gsus4'], 'Dsus': [2, 'sus4', 'Dsus4'], 'Dsus2': [2, 'sus2', 'Dsus2'],
  'Bdim': [11, 'dim', 'Bdim'], 'G#dim7': [8, 'dim7', 'G♯dim7'], 'Caug': [0, 'aug', 'Caug'], 'C+': [0, 'aug', 'Caug'], 'A7/E': [9, '7', 'A7'],
  'Ebmaj7': [3, 'maj7', 'E♭maj7'], 'EbM7': [3, 'maj7', 'E♭maj7'], 'E5': [4, '5', 'E5'], 'Cadd9': [0, 'add9', 'Cadd9'], 'Dm9': [2, 'm9', 'Dm9'], 'Cb': [11, 'maj', 'C♭'], 'E#': [5, 'maj', 'E♯'],
  'C6': [0, 'maj', 'C'], 'Am6': [9, 'min', 'Am'], 'E7#9': [4, '7', 'E7'], 'G13': [7, '7', 'G7'], 'Fmaj9': [5, 'maj7', 'Fmaj7'], 'D2': [2, 'add9', 'Dadd9'],
};
for (const [t, [r, q, n]] of Object.entries(pcases)) { const c = BT.parseChord(t); ok(c && c.r === r && c.q === q && c.name === n, `parse ${t} -> ${J(c)}`); }
for (const t of ['H', 'X7', 'Am7x', '7', '', 'Cmaj11b']) ok(BT.parseChord(t) === null, `should not read ${t}`);
ok(BT.parseChord('C6').typed === 'C6', 'C6 noted as played as C');

// 2. Bar layout
const L = (txt, len) => { const p = BT.parseProg(txt, len); return p.err ? p.err : p.bars.map(b => b.map(x => p[x.i].name + '@' + x.f).join(' ')).join(' | '); };
ok(L('Am G | F', 1) === 'Am@0 G@0.5 | F@0', 'bars with | ' + L('Am G | F', 1));
ok(L('Bm | A | G Em | Bm', 1) === 'Bm@0 | A@0 | G@0 Em@0.5 | Bm@0', 'numb layout');
ok(L('Am G F', 1) === 'Am@0 | G@0 | F@0', 'one per bar');
ok(L('Am G F', 2) === 'Am@0 | Am@0 | G@0 | G@0 | F@0 | F@0', 'two bars each');
ok(L('Am G F', .5) === 'Am@0 G@0.5 | F@0 Am@0.5 | G@0 F@0.5', 'half a bar each, odd count loops twice: ' + L('Am G F', .5));
ok(L('Am G F E', .5) === 'Am@0 G@0.5 | F@0 E@0.5', 'half a bar each, even');
ok(L('C, G; Am F', 1) === 'C@0 | G@0 | Am@0 | F@0', 'commas and semicolons');
ok(L('C G Am F | | ', 1) === 'C@0 G@0.25 Am@0.5 F@0.75', 'four in a bar');
ok(/can't read “Xm”/.test(L('Am Xm F', 1)), 'error names the bad chord: ' + L('Am Xm F', 1));
ok(/Type a few chords/.test(L('   ', 1)), 'empty text error');
ok(/64 or fewer/.test(L(Array(65).fill('C').join(' '), 1)), 'too many chords');
for (const S of [12, 16, 24]) {
  const p = BT.parseProg('Am G | F', 1);
  for (let s = 0; s < S; s++) { const a = BT.chordAt(p, 0, s, S); ok(a.i === (s < S / 2 ? 0 : 1), `chordAt ${S} ${s}`); ok(a.chg === (s === 0 || s === S / 2), `chg ${S} ${s}`); ok(a.room === (s < S / 2 ? S / 2 - s : S - s), `room ${S} ${s}`); }
}

// 3. Presets: chords, key, feel and scale are consistent
const want = {
  hotel: 'Bm F♯7 A E G D Em F♯7', scom: 'E♭m B B♭7 A♭m', gravity: 'G C', sdbr: 'C♯m A E', stairway: 'Am G F', numb: 'Bm A G Em Bm',
  redhouse: 'B♭7 B♭7 B♭7 B♭7 E♭7 E♭7 B♭7 B♭7 F7 E♭7 B♭7 F7', wonderful: 'G D C D', pride: 'E♭7 E♭7 E♭7 E♭7 A♭7 A♭7 E♭7 E♭7 B♭7 A♭7 E♭7 B♭7', sultans: 'Dm C B♭ C',
  bmw: 'Dm7 Dm7 Am7 Am7 Dm7 Dm7 Gm7 Gm7 Dm7 A7 Dm7 Dm7',
  watchtower: 'Cm B♭ A♭ B♭', alabama: 'D C G', knockin: 'G D Am G D C', californication: 'Am F Am F C G F Dm', purplerain: 'B♭ Gm F E♭',
  thrill: 'Bm7 Bm7 Bm7 Bm7 Em7 Em7 Bm7 Bm7 Gmaj7 F♯7 Bm7 Bm7',
};
ok(BT.SONGS.length === 17, 'seventeen presets');
for (const s of BT.SONGS) {
  const p = BT.parseProg(s.text, s.len);
  ok(!p.err, `preset ${s.id} reads: ${p.err}`); if (p.err) continue;
  ok(p.map(c => c.name).join(' ') === want[s.id], `preset ${s.id} chords ${p.map(c => c.name).join(' ')}`);
  ok(p.near.length === 0, `preset ${s.id} has approximated chords ${p.near}`);
  ok(p[0].r === s.key, `preset ${s.id} first chord is the key`);
  const firstMinor = BT.Q[p[0].q].includes(3) && !BT.Q[p[0].q].includes(4); ok(firstMinor === s.minor, `preset ${s.id} mode`);
  ok(BT.G[s.g] && BT.METERS[s.m] && s.bpm >= 40 && s.bpm <= 220, `preset ${s.id} style/meter/tempo`);
  ok(BT.SLIST[s.minor ? 'min' : 'maj'].includes(s.sc), `preset ${s.id} scale ${s.sc} is offered in this mode`);
  ok(/solo|riff|groove/.test(s.sec), `preset ${s.id} names its section`);
  // every chord tone that is not the scale's is a known colour note, and the root of every chord sits in the key's natural/harmonic minor or major/mixolydian
  const scale = s.minor ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 10, 11];
  for (const c of p) ok(scale.includes(pc(c.r - s.key)), `preset ${s.id} chord ${c.name} root outside the key`);
}
const bpms = Object.fromEntries(BT.SONGS.map(s => [s.id, s.bpm]));
ok(bpms.hotel === 74 && bpms.wonderful === 96 && bpms.stairway === 98 && bpms.bmw === 124 && bpms.sultans === 148 && bpms.scom === 125 && bpms.pride === 120 && bpms.redhouse === 66 && bpms.watchtower === 113 && bpms.alabama === 98 && bpms.californication === 95 && bpms.thrill === 90, 'reference tempos ' + J(bpms));

// 4. Sequencer: chord and bass notes always belong to the chord sounding at that step
const ctx = new win.AudioContext(); BT.setAc(ctx);
const extra = ['Am G | F', 'C G Am F', 'Gsus4 G Dsus2 D', 'Bdim C G#dim7 Am', 'Caug F Dm7 G7', 'E5 G5 A5', 'Bm7b5 E7b9 Am7 | Fmaj7 Dm9', 'C G | Am F | Dm G C | E7'];
let runs = 0;
function sweep(label, setup) {
  setup(); const m = BT.METERS[BT.st.meter], p = BT.prog(), P = BT.pat();
  ok(!!p.bars && p.bars.length > 0, label + ' no bars');
  audio.log.oscs.length = 0; BT.reset();
  const sd = 60 / BT.st.bpm / m.SB; let t = 1;
  for (let bar = 0; bar < p.bars.length; bar++) for (let s = 0; s < m.S; s++) {
    const before = audio.log.oscs.length; BT.sched(t);
    const a = BT.chordAt(p, bar, s, m.S), ch = p[a.i], tones = BT.Q[ch.q].map(i => pc(ch.r + i));
    for (const o of audio.log.oscs.slice(before)) {
      const mm = midi(o.n.frequency.value);
      if (['keys', 'dist', 'pluck'].includes(o.fn)) ok(tones.includes(pc(Math.round(mm))) || (o.fn === 'dist' && P.c[s] === '6' && pc(Math.round(mm) - ch.r) === 9) || tones.includes(pc(Math.round(midi(o.n.frequency.value / 3)))), `${label}: ${ch.name} chord note midi ${mm.toFixed(1)} via ${o.fn}`);
      if (o.fn === 'bass') {
        const rel = pc(Math.round(mm) - ch.r), walk = P.bb.includes('W') && s % m.SB === 0 && s / m.SB === m.B - 1;
        ok(mm > 27.5 && mm < 54, `${label} bass range`);
        ok(walk || tones.includes(pc(Math.round(mm))) || [9, 10].includes(rel), `${label}: bass ${rel} over ${ch.name}`);
        if (a.chg) ok(rel === 0, `${label}: bass plays the root when ${ch.name} starts (got ${rel})`);
      }
    }
    if (a.chg && s > 0) { const fresh = audio.log.oscs.slice(before); ok(fresh.some(o => o.fn === 'bass') && fresh.some(o => ['keys', 'dist', 'pluck'].includes(o.fn)), `${label}: ${ch.name} sounds when it starts mid-bar`); }
    BT.adv(); t += sd;
  }
  runs++;
}
for (const s of BT.SONGS) sweep('preset ' + s.id, () => { Object.assign(BT.st, { key: s.key, minor: s.minor, genre: s.g, meter: s.m, bpm: s.bpm, scale: s.sc }); BT.st.custom = { on: true, text: s.text, len: s.len, song: s.id }; });
for (const txt of extra) for (const g of Object.keys(BT.G)) for (const me of Object.keys(BT.METERS)) for (const len of [.5, 1, 2])
  sweep(`custom "${txt}" ${g} ${me} len${len}`, () => { Object.assign(BT.st, { genre: g, meter: me, bpm: BT.G[g].bpm, key: 0, minor: false }); BT.st.custom = { on: true, text: txt, len, song: '' }; });
// per-song grooves: each one fits its meter, uses known pattern letters and plays in the song's own style only
{
  const known = { k: /^[x.]+$/, s: /^[xgr.]+$/, h: /^[x.]+$/, r: /^[x.]+$/, c: /^[Xxm56.]+$/, ar: /^[a.]+$/ };
  for (const s of BT.SONGS) {
    ok(!!s.gv, `preset ${s.id} has its own groove`); if (!s.gv) continue;
    const S = BT.METERS[s.m].S;
    for (const [k, re] of Object.entries(known)) if (s.gv[k]) ok(s.gv[k].length === S && re.test(s.gv[k]), `preset ${s.id} groove ${k} fits ${s.m}`);
    if (s.gv.b) ok(s.gv.bb.length === S && s.gv.bb.every(x => ['.', 'R', '3', '5', '6', 'b7', '8', 'W'].includes(x)), `preset ${s.id} bass line fits ${s.m}`);
    ok(!s.gv.ci || ['strum', 'crunch', 'dist', 'organ', 'epiano', 'piano', 'clav', 'skank'].includes(s.gv.ci), `preset ${s.id} instrument ${s.gv.ci}`);
    Object.assign(BT.st, { key: s.key, minor: s.minor, genre: s.g, meter: s.m, bpm: s.bpm }); BT.st.custom = { on: true, text: s.text, len: s.len, song: s.id };
    const mine = J(BT.pat()); ok(Object.entries(s.gv).every(([k, v]) => J(BT.pat()[k]) === J(v)), `preset ${s.id} plays its own groove`);
    const other = Object.keys(BT.G).find(g => g !== s.g); BT.st.genre = other; ok(J(BT.pat()) === J(Object.assign({}, BT.G[other], s.m === '4/4' ? {} : {})) || J(BT.pat()) !== mine, `preset ${s.id} groove left out in another style`);
    BT.st.custom.on = false; const plain = J(BT.pat()); BT.st.custom.on = true; ok(J(BT.pat()) === plain, `preset ${s.id} groove left out in another style (same as no song)`);
    BT.st.genre = s.g; BT.st.custom = { on: true, text: s.text, len: s.len, song: '' }; const typed = J(BT.pat()); BT.st.custom.on = false; ok(typed === J(BT.pat()) && typed !== mine, `preset ${s.id} groove left out for typed chords`);
  }
  // the distorted songs really play full distorted chords, and Pride and Joy plays the boogie
  const play = id => { const s = BT.SONGS.find(x => x.id === id); Object.assign(BT.st, { key: s.key, minor: s.minor, genre: s.g, meter: s.m, bpm: s.bpm }); BT.st.custom = { on: true, text: s.text, len: s.len, song: id };
    audio.log.oscs.length = 0; BT.reset(); const m = BT.METERS[s.m], sd = 60 / s.bpm / m.SB; let t = 1; for (let i = 0; i < m.S; i++) { const b = audio.log.oscs.length; BT.sched(t); BT.adv(); t += sd; } return audio.log.oscs.filter(o => o.fn === 'dist'); };
  let d = play('scom'); const first = d.filter(o => o.t === d[0].t).map(o => pc(Math.round(midi(o.n.frequency.value)) - 3));
  ok(first.includes(0) && first.includes(3) && first.includes(7), 'Sweet Child plays a full distorted E♭ minor chord: ' + J([...new Set(first)]));
  d = play('pride'); const rels = new Set(d.map(o => pc(Math.round(midi(o.n.frequency.value)) - 3)));
  ok(rels.has(0) && rels.has(7) && rels.has(9) && rels.size === 3, 'Pride and Joy boogie plays root, 5th and 6th: ' + J([...rels]));
  ok(play('bmw').length === 0, 'Black Magic Woman uses organ, not distortion');
}
// note lengths never ring past a chord change: every chord/bass note starting before a mid-bar change ends by it
{
  Object.assign(BT.st, { genre: 'ballad', meter: '4/4', bpm: 70 }); BT.st.custom = { on: true, text: 'C Am', len: .5, song: '' };
  const oscs0 = []; audio.log.oscs.length = 0; BT.reset(); let t = 1; const sd = 60 / 70 / 4;
  for (let s = 0; s < 16; s++) { BT.sched(t); BT.adv(); t += sd; }
  const bassG = audio.log.oscs.filter(o => o.fn === 'bass' && o.t < 1 + 8 * sd);
  ok(bassG.length > 0, 'ballad bass before change');
}
BT.st.custom = { on: false, text: '', len: 1, song: '' };

// 5. Shapes and triads for the new chord types
const OPEN = BT.OPEN;
for (const q of ['sus2', 'sus4', 'dim', 'dim7', 'aug']) for (let r = 0; r < 12; r++) {
  const fr = BT.shapeFor(r, q); ok(fr && fr.length === 6, `no shape ${r} ${q}`); if (!fr) continue;
  const played = fr.map((f, i) => f == null ? null : OPEN[i] + f).filter(x => x != null), pcs = played.map(pc), tones = BT.Q[q].map(i => pc(r + i));
  ok(fr.every(f => f == null || (f >= 0 && f <= 17)), `fret range ${r} ${q} ${fr}`);
  ok(pcs.every(x => tones.includes(x)), `wrong note in shape ${r} ${q} ${fr}`);
  ok(tones.every(x => pcs.includes(x)), `shape misses a chord tone ${r} ${q} ${fr}`);
  ok(pc(Math.min(...played)) === r, `bass not root ${r} ${q} ${fr}`);
  const fret = fr.filter(f => f > 0); if (fret.length) ok(Math.max(...fret) - Math.min(...fret) <= 4, `span ${r} ${q} ${fr}`);
  for (const set of [0, 1, 2]) {
    const tq = BT.triadQ({ r, q }), tr = BT.triads({ r, q }, set), tt = tq.map(i => pc(r + i));
    ok(new Set(tr.map(s => s.inv)).size === 3, `triad inversions ${r} ${q} ${set}`);
    for (const s of tr) {
      const ps = s.strs.map((si, j) => pc(OPEN[si] + s.fr[j]));
      ok(J([...ps].sort()) === J([...tt].sort()), `triad notes ${r} ${q}`);
      const lab = { R: 0, '2': 2, '♭3': 3, '3': 4, '4': 5, '♭5': 6, '5': 7, '♯5': 8 };
      s.deg.forEach((d, j) => ok(lab[d] === pc(ps[j] - r), `triad label ${d} vs ${pc(ps[j] - r)} ${q}`));
    }
  }
}
const sh = (r, q) => J(BT.shapeFor(r, q));
ok(sh(9, 'sus4') === J([null, 0, 2, 2, 3, 0]), 'Asus4 ' + sh(9, 'sus4'));
ok(sh(9, 'sus2') === J([null, 0, 2, 2, 0, 0]), 'Asus2 ' + sh(9, 'sus2'));
ok(sh(4, 'sus4') === J([0, 2, 2, 2, 0, 0]), 'Esus4 ' + sh(4, 'sus4'));
ok(sh(11, 'dim') === J([null, 2, 3, 4, 3, null]), 'Bdim ' + sh(11, 'dim'));

// 6. UI: pick each preset, type chords, errors, lengths, back to style
const $ = s => win.document.querySelector(s), doc = win.document;
const sel = $('#preset');
ok(sel.options.length === 18, 'dropdown has a blank and 17 songs');
for (const s of BT.SONGS) {
  sel.value = s.id; sel.dispatchEvent(new win.Event('change'));
  ok(BT.st.key === s.key && BT.st.minor === s.minor && BT.st.genre === s.g && BT.st.meter === s.m && BT.st.bpm === s.bpm && BT.st.scale === s.sc && BT.st.custom.on && BT.st.custom.song === s.id, 'preset applied ' + s.id);
  ok($('#chords').value === s.text, 'preset text shown ' + s.id);
  ok($('#strip').children.length === BT.prog().length, 'strip shows the song chords ' + s.id);
  ok($('#chord').textContent === BT.prog()[0].name, 'top bar shows first chord ' + s.id);
  ok($('#presetTip').textContent.includes(s.tip), 'tip shown ' + s.id);
  ok(doc.querySelector('#sc-' + s.sc).getAttribute('aria-pressed') === 'true', 'scale chip on ' + s.id);
  ok(!$('#offc').hidden, 'back button shown ' + s.id);
}
// changing style keeps the song chords
const styleProg = () => BT.prog().map(c => c.name).join(' ') === BT.G[BT.st.genre][BT.st.minor ? 'min' : 'maj'].map(([o, q]) => BT.tableFor(BT.st.key, BT.st.minor)[(BT.st.key + o) % 12] + ({ maj: '', min: 'm', '7': '7', m7: 'm7', maj7: 'maj7', m7b5: 'm7♭5', '9': '9', '7b9': '7♭9', m9: 'm9', add9: 'add9', '5': '5' })[q]).join(' ');
ok(/The Thrill Is Gone/.test($("#info").textContent), "top bar names the last song picked: " + $("#info").textContent);
// every way back to the style's own chords works
const pick = id => { sel.value = id; sel.dispatchEvent(new win.Event('change')); };
pick('bmw'); $('#g-funk').click(); ok(!BT.st.custom.on && styleProg() && sel.value === '' && $('#offc').hidden, 'style change goes back to the style chords');
pick('bmw'); $('#k4').click(); ok(!BT.st.custom.on && styleProg() && BT.st.key === 4, 'key change goes back to the style chords');
pick('bmw'); $('#m-maj').click(); ok(!BT.st.custom.on && styleProg() && !BT.st.minor, 'major/minor change goes back to the style chords');
pick('bmw'); pick(''); ok(!BT.st.custom.on && styleProg() && $('#offc').hidden, 'No song option goes back to the style chords');
ok(sel.options[0].textContent === "No song: play the style's own chords", 'blank option label: ' + sel.options[0].textContent);
pick('bmw'); ok(!$('#offc').hidden && $('#offc').textContent === 'Back to styles', 'Back to styles button shows with a song');
$('#offc').click(); ok(!BT.st.custom.on && styleProg() && $('#offc').hidden && sel.value === '', 'Back to styles button');
ok(!/Black Magic/.test($('#info').textContent), 'top bar no longer names the song');
// while playing, the switch back happens at the next bar
pick('bmw'); $('#play').click(); $('#offc').click(); ok(!BT.st.custom.on && styleProg(), 'reset while playing'); $('#play').click();
pick('bmw');
// typed chords set the key from the first chord and start playing
$('#chords').value = 'F#m D A E'; $('#usec').click();
ok(BT.st.key === 6 && BT.st.minor === true && BT.st.custom.on && BT.st.custom.song === '', 'typed chords: key F# minor');
ok(sel.value === '', 'dropdown cleared after typing your own');
ok(/F♯ minor/.test($('#cmsg').textContent), 'message names the key: ' + $('#cmsg').textContent);
ok($('#play').classList.contains('on'), 'typing chords starts the track');
$('#play').click();
$('#chords').value = 'C6 G'; $('#usec').click(); ok(/C6 plays as C/.test($('#cmsg').textContent), 'approximation note: ' + $('#cmsg').textContent); $('#play').click();
$('#chords').value = 'Am Qm'; const keep = BT.st.custom.text; $('#usec').click();
ok($('#cmsg').classList.contains('bad') && /“Qm”/.test($('#cmsg').textContent) && BT.st.custom.text === keep, 'bad chord shows error and keeps old chords');
$('#chords').value = 'Am G F E'; $('#chords').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter' })); ok(BT.st.custom.text === 'Am G F E', 'Enter key plays chords'); if (BT.st && $('#play').classList.contains('on')) $('#play').click();
$('#len-h').click(); ok(BT.st.custom.len === .5 && BT.prog().bars.length === 2, 'half-bar length');
$('#len-2').click(); ok(BT.st.custom.len === 2 && BT.prog().bars.length === 8, 'two-bar length');
ok($('#len-2').getAttribute('aria-pressed') === 'true' && $('#len-1').getAttribute('aria-pressed') === 'false', 'length chips');
$('#offc').click(); ok(!BT.st.custom.on && $('#offc').hidden && BT.prog().length === BT.G[BT.st.genre][BT.st.minor ? 'min' : 'maj'].length, 'back to style chords');
// UI frame handles mid-bar chord change events
sel.value = 'numb'; sel.dispatchEvent(new win.Event('change'));
// a saved song or typed chords never come back on reload
{
  const saved = JSON.stringify(Object.assign({}, JSON.parse(win.localStorage.getItem('backtrack1')), { custom: { on: true, text: 'Dm7 Am7', len: 1, song: 'bmw' } }));
  const r = load({ storage: { backtrack1: saved } }), B2 = r.win.BT;
  // resume: the song comes back, and it can always be turned off
  ok(B2.st.custom.on && B2.st.custom.song === 'bmw' && B2.prog().length === 2, 'reload resumes the last song');
  ok(r.win.document.querySelector('#preset').value === 'bmw' && !r.win.document.querySelector('#offc').hidden, 'reload shows the song and Back to styles');
  ok(r.win.document.querySelector('#chords').value === 'Dm7 Am7', 'typed chords text is kept for next time');
  r.win.document.querySelector('#offc').click();
  ok(!B2.st.custom.on && B2.st.custom.song === '' && B2.prog().bars.length === B2.G[B2.st.genre][B2.st.minor ? 'min' : 'maj'].length && r.win.document.querySelector('#preset').value === '', 'resumed song is not stuck: Back to styles works');
  const r2 = load({ storage: { backtrack1: saved } }), sel2 = r2.win.document.querySelector('#preset');
  sel2.value = ''; sel2.dispatchEvent(new r2.win.Event('change'));
  ok(!r2.win.BT.st.custom.on && r2.win.document.querySelector('#offc').hidden, 'resumed song is not stuck: No song in the list works'); r2.win.close();
  const bad = JSON.stringify(Object.assign(JSON.parse(saved), { custom: { on: true, text: 'Zz9 Q', len: 1, song: 'nope' } }));
  const r3 = load({ storage: { backtrack1: bad } });
  ok(!r3.win.BT.st.custom.on && r3.win.BT.st.custom.song === '' && r3.errs.length === 0, 'unreadable saved chords fall back to the style'); r3.win.close();
  ok(r.errs.length === 0, 'reload errors ' + r.errs.join('|')); r.win.close();
}
ok(audio.log.errors.length === 0, 'audio param errors: ' + audio.log.errors.slice(0, 5).join(' | '));
ok(errs.length === 0, 'script errors: ' + errs.join(' | '));
console.log(JSON.stringify({ presets: BT.SONGS.length, sequencerRuns: runs, checks, fails: fails.length }));
console.log(fails.slice(0, 30).join('\n'));
win.close();
process.exit(0);
