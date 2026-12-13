const { load } = require('./harness');
const { win, audio, errs } = load();
const BT = win.BT;
const pc = n => ((n % 12) + 12) % 12;
const midi = f => 69 + 12 * Math.log2(f / 440);
let fails = [], checks = 0;
const ok = (c, m) => { checks++; if (!c) fails.push(m); };

// 1. Sequencer sweep: every genre x meter x key x mode
const ctx = new win.AudioContext();
BT.setAc(ctx);
const genres = Object.keys(BT.G), meters = Object.keys(BT.METERS);
let runs = 0;
for (const g of genres) for (const me of meters) for (let k = 0; k < 12; k++) for (const minor of [false, true]) {
  Object.assign(BT.st, { genre: g, meter: me, key: k, minor, bpm: BT.G[g].bpm });
  const m = BT.METERS[me], p = BT.prog(), P = BT.pat();
  ok(P.k.length === m.S && P.s.length === m.S && P.c.length === m.S && P.bb.length === m.S && (!P.h || P.h.length === m.S) && (!P.r || P.r.length === m.S) && (!P.ar || P.ar.length === m.S), `pattern length ${g} ${me}`);
  audio.log.oscs.length = 0;
  BT.reset();
  const sd = 60 / BT.st.bpm / m.SB, bars = p.length, bd = sd * m.S;
  let t = 1;
  for (let i = 0; i < m.S * bars; i++) { BT.sched(t); BT.adv(); t += sd; }
  runs++;
  for (const o of audio.log.oscs) {
    const bar = Math.floor((o.t - 1 + 1e-6) / bd), ch = p[bar % bars], tones = BT.Q[ch.q].map(i => pc(ch.r + i));
    const f = o.n.frequency.value, mm = midi(f);
    if (o.fn === 'keys' || o.fn === 'dist' || o.fn === 'pluck') {
      const good = tones.includes(pc(Math.round(mm))) || tones.includes(pc(Math.round(midi(f / 3))));
      ok(good, `chord note ${g} ${me} key${k} ${minor ? 'min' : 'maj'} ${ch.name} got midi ${mm.toFixed(2)} via ${o.fn}`);
    }
    if (o.fn === 'bass') {
      const rel = pc(Math.round(mm) - ch.r), beatPos = ((o.t - 1) % bd) / sd;
      const walkApproach = P.bb.includes('W') && Math.round(beatPos) % m.SB === 0 && Math.floor(Math.round(beatPos) / m.SB) === 3;
      ok(mm > 27.5 && mm < 54, `bass range ${g} ${mm}`);
      ok(walkApproach || tones.includes(pc(Math.round(mm))) || [9, 10].includes(rel), `bass note ${g} ${me} ${ch.name} rel ${rel}`);
    }
  }
  ok(audio.log.oscs.some(o => o.fn === 'bass'), `no bass ${g} ${me}`);
  ok(audio.log.oscs.some(o => ['keys', 'dist', 'pluck'].includes(o.fn)), `no chords ${g} ${me}`);
}

// 2. Progression names (spot checks against theory)
const name = (g, k, minor) => { Object.assign(BT.st, { genre: g, key: k, minor }); return BT.prog().map(c => c.name).join(' '); };
ok(name('blues', 9, true) === 'Am7 Dm7 Am7 Am7 Dm7 Dm7 Am7 Am7 F7 E7 Am7 E7', 'A minor blues: ' + name('blues', 9, true));
ok(name('blues', 4, false) === 'E7 A7 E7 E7 A7 A7 E7 E7 B7 A7 E7 B7', 'E blues: ' + name('blues', 4, false));
ok(name('jazz', 0, false) === 'Dm7 G7 Cmaj7 Cmaj7', 'C jazz: ' + name('jazz', 0, false));
ok(name('jazz', 9, true) === 'Bm7♭5 E7♭9 Am7 Am7', 'A minor jazz: ' + name('jazz', 9, true));
ok(name('pop', 7, false) === 'G D Em C', 'G pop: ' + name('pop', 7, false));
ok(name('rock', 4, true) === 'E5 D5 C5 D5', 'E minor rock: ' + name('rock', 4, true));
ok(name('neosoul', 2, false) === 'Dadd9 Bm7 Gmaj7 Gadd9', 'D neo-soul: ' + name('neosoul', 2, false));
ok(name('pop', 1, false) === 'D♭ A♭ B♭m G♭', 'Db pop: ' + name('pop', 1, false));
ok(name('pop', 6, false) === 'F♯ C♯ D♯m B', 'F# pop: ' + name('pop', 6, false));
ok(name('blues', 7, true) === 'Gm7 Cm7 Gm7 Gm7 Cm7 Cm7 Gm7 Gm7 E♭7 D7 Gm7 D7', 'G minor blues: ' + name('blues', 7, true));

// 3. Chord shapes: every root x every quality in use
const OPEN = BT.OPEN, quals = new Set();
for (const g of genres) for (const md of ['maj', 'min']) for (const [, q] of BT.G[g][md]) quals.add(q);
let shapes = 0;
for (const q of quals) for (let r = 0; r < 12; r++) {
  const fr = BT.shapeFor(r, q); shapes++;
  ok(fr && fr.length === 6, `no shape ${r} ${q}`); if (!fr) continue;
  const played = fr.map((f, i) => f == null ? null : OPEN[i] + f).filter(x => x != null);
  const pcs = played.map(pc), tones = BT.Q[q].map(i => pc(r + i));
  ok(fr.every(f => f == null || (f >= 0 && f <= 17)), `fret range ${r} ${q} ${fr}`);
  ok(pcs.every(x => tones.includes(x)), `wrong note in shape ${r} ${q} ${fr}`);
  ok(pc(Math.min(...played)) === r, `bass note not root ${r} ${q} ${fr}`);
  if (q !== '5') ok(pcs.includes(pc(r + BT.Q[q][1])), `no third ${r} ${q} ${fr}`);
  const sev = BT.Q[q].find(i => i === 10 || i === 11); if (sev) ok(pcs.includes(pc(r + sev)), `no seventh ${r} ${q} ${fr}`);
  if (/9/.test(q)) ok(pcs.includes(pc(r + 2)) || pcs.includes(pc(r + 1)), `no ninth ${r} ${q} ${fr}`);
  const fret = fr.filter(f => f > 0); if (fret.length) ok(Math.max(...fret) - Math.min(...fret) <= 4, `span ${r} ${q} ${fr}`);
  ok(played.length >= 3, `too few strings ${r} ${q}`);
}
// known shapes
const J = a => JSON.stringify(a);
ok(J(BT.shapeFor(0, 'maj')) === J([null, 3, 2, 0, 1, 0]), 'C open');
ok(J(BT.shapeFor(5, 'maj')) === J([1, 3, 3, 2, 1, 1]), 'F barre ' + J(BT.shapeFor(5, 'maj')));
ok(J(BT.shapeFor(11, 'min')) === J([null, 2, 4, 4, 3, 2]), 'Bm ' + J(BT.shapeFor(11, 'min')));
ok(J(BT.shapeFor(9, 'm7')) === J([null, 0, 2, 0, 1, 0]), 'Am7 ' + J(BT.shapeFor(9, 'm7')));
ok(J(BT.shapeFor(0, '9')) === J([null, 3, 2, 3, 3, 3]), 'C9 ' + J(BT.shapeFor(0, '9')));

// 4. Triads on each string set, for every chord in use
let triadShapes = 0;
for (const q of quals) for (let r = 0; r < 12; r++) for (const set of [0, 1, 2]) {
  for (const minor of [false, true]) {
    BT.st.minor = minor; BT.st.key = r;
    const ch = { r, q }, tq = BT.triadQ(ch), tr = BT.triads(ch, set), tones = tq.map(i => pc(r + i));
    ok(new Set(tr.map(s => s.inv)).size === 3, `triad inversions missing ${r} ${q} set${set}: ${tr.map(s => s.inv)}`);
    for (const s of tr) {
      triadShapes++;
      const pcs = s.strs.map((si, j) => pc(OPEN[si] + s.fr[j]));
      ok(J([...pcs].sort()) === J([...tones].sort()), `triad notes ${r} ${q} ${pcs} vs ${tones}`);
      s.deg.forEach((d, j) => { const iv = pc(pcs[j] - r); ok((d === 'R' && iv === 0) || (/3/.test(d) && (iv === 3 || iv === 4)) || (/5/.test(d) && (iv === 7 || iv === 6)), `triad label ${d} for interval ${iv}`); });
      ok(Math.max(...s.fr) - Math.min(...s.fr) <= 4, 'triad span');
    }
  }
}
// power chords take the key's third
BT.st.key = 4; BT.st.minor = true; ok(J(BT.triadQ({ r: 4, q: '5' })) === J([0, 3, 7]) && J(BT.triadQ({ r: 0, q: '5' })) === J([0, 4, 7]), 'power chord triad quality in E minor');

// 5. Scale positions: each position holds the root and two or more notes on every string
for (const s of Object.keys(BT.SCALES)) for (let k = 0; k < 12; k++) for (let p = 1; p <= 5; p++) {
  Object.assign(BT.st, { key: k, scale: s, pos: p });
  const w = BT.posWindow(p), iv = BT.SCALES[s].i;
  ok(w[0] >= 0 && w[1] <= 16, `window range ${s} ${k} ${p} ${w}`);
  let roots = 0;
  for (let i = 0; i < 6; i++) { let n = 0; for (let f = w[0]; f <= w[1]; f++) { const rel = pc(OPEN[i] + f - k); if (iv.includes(rel)) n++; if (rel === 0) roots++; } ok(n >= 2, `position ${p} of ${s} in key ${k}: string ${i} has ${n}`); }
  ok(roots >= 1, `no root in position ${p} ${s} ${k}`);
  // licks stay in the scale and on real frets
  for (let L = 0; L < 4; L++) for (const nt of BT.lickNotes([[0, 1], [1, 1], [2, 1], [3, 1], [4, 2], [5, 1], [-1, 1]])) {
    ok(iv.includes(pc(nt.m - k)), `lick note out of scale ${s} ${k}`);
    ok(nt.pos && OPEN[nt.pos[0]] + nt.pos[1] === nt.m, `lick position wrong ${s} ${k} ${nt.m} ${nt.pos}`);
  }
}
// Box 1 of A minor pentatonic starts at fret 5
Object.assign(BT.st, { key: 9, scale: 'mpent' }); ok(J(BT.posWindow(1)) === J([5, 9]), 'A minor pent box 1 ' + J(BT.posWindow(1)));
ok(J(BT.SCALES.mix.i) === J([0, 2, 3, 4, 5, 7, 9, 10]), 'mix scale = major ∪ minor pentatonic');

// 6. UI render for every combination: no script errors
const $ = s => win.document.querySelector(s);
for (const g of genres) for (const me of meters) {
  $(`#g-${g}`).click(); $(`#me-${me.replace('/', '-')}`).click();
  for (const v of ['scale', 'triads']) { $(`#v-${v}`).click(); }
  for (const sc of win.document.querySelectorAll('#scales [data-sc]')) sc.click();
  for (const p of win.document.querySelectorAll('#poss [data-p]')) p.click();
  ok(win.document.querySelectorAll('#strum .sl').length >= me.length, 'strum slots');
}
$('#v-triads').click(); for (const s of win.document.querySelectorAll('#sets [data-set]')) s.click();
ok(win.document.querySelectorAll('#fb circle').length >= 16, 'triad fretboard dots');
$('#v-scale').click();

ok(audio.log.errors.length === 0, 'audio param errors: ' + audio.log.errors.slice(0, 5).join(' | '));
ok(errs.length === 0, 'script errors: ' + errs.join(' | '));
console.log(JSON.stringify({ sequencerRuns: runs, chordShapesChecked: shapes, triadShapesChecked: triadShapes, checks, fails: fails.length }));
console.log([...new Set(fails.map(f=>f.replace(/key\d+|[A-G][♯♭]?\S*/g,'*')))].slice(0,40).join('\n'));
win.close();
process.exit(0);
