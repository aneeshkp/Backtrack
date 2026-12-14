// Practice speed, tuner, Start here guide, call and response levels, full chord view, tuned-down switch, scale follows the chord.
const { load } = require('./harness');
const pc = n => ((n % 12) + 12) % 12, J = JSON.stringify, midi = f => 69 + 12 * Math.log2(f / 440);
let fails = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 300) console.log('FAIL', m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let freq = 0; const clock = { now: 1 }, T0 = Date.now();
const env = load({ mic: true, clock, signal(b, ctx) { const sr = ctx.sampleRate; for (let i = 0; i < b.length; i++) { const t = clock.now - (b.length - i) / sr; b[i] = freq ? .3 * Math.sin(2 * Math.PI * freq * t) + .12 * Math.sin(4 * Math.PI * freq * t + 1) : 0; } } });
const { win, audio, errs } = env, BT = win.BT, $ = s => win.document.querySelector(s);
const tk = setInterval(() => { clock.now = 1 + (Date.now() - T0) / 1000; }, 2);
const setStyle = (g, me, key, minor) => { Object.assign(BT.st, { genre: g, meter: me, key, minor, bpm: BT.G[g].bpm, scale: BT.G[g].sc[minor ? 'min' : 'maj'] }); BT.st.custom = { on: false, text: '', len: 1, song: '' }; };
const setSong = s => { Object.assign(BT.st, { key: s.key, minor: s.minor, genre: s.g, meter: s.m, bpm: s.bpm, scale: s.sc }); BT.st.custom = { on: true, text: s.text, len: s.len, song: s.id }; };

(async () => {
  // A. Call and response levels: every phrase fills the bar, stays in the scale and the window, ends on a chord note
  const stat = { easy: [0, 0], normal: [0, 0], hard: [0, 0] }; let hardBends2 = 0;
  function phrases(label) {
    const S = BT.METERS[BT.st.meter].S, p = BT.prog(), iv = BT.SCALES[BT.st.scale].i;
    for (const lv of ['easy', 'normal', 'hard']) { BT.st.crLevel = lv;
      for (const pos of [0, 1, 3, 5]) { BT.st.pos = pos; const w0 = BT.posWindow(pos) || BT.posWindow(1), w = lv === 'hard' ? [Math.max(1, w0[0] - 1), Math.min(15, w0[1] + 1)] : w0;
        for (let bar = 0; bar < Math.min(p.bars.length, 3); bar++) for (let rep = 0; rep < 2; rep++) {
          const ph = BT.makePhrase(bar), L = `${label} ${lv} pos${pos}`; stat[lv][0]++; stat[lv][1] += ph.notes.length;
          ok(ph.u === (lv === 'hard' ? 1 : 2) && ph.level === lv, L + ' unit');
          const tot = ph.notes.reduce((a, n) => a + n.len, 0); ok(tot * ph.u === S, `${L} fills the bar ${tot}*${ph.u} vs ${S}`);
          ok(ph.notes.length >= (lv === 'easy' ? 2 : 3), L + ' notes ' + ph.notes.length);
          let at = 0; for (const n of ph.notes) { ok(n.at === at, L + ' timing'); at += n.len; ok(n.m === BT.OPEN[n.i] + n.f, L + ' position');
            ok(iv.includes(pc(n.m - BT.st.key)) || (n.out && n === ph.notes[ph.notes.length - 1]), `${L} note outside the scale`);
            ok(n.f >= w[0] && n.f <= w[1], `${L} fret ${n.f} outside ${w}`);
            if (lv === 'easy') ok(n.i >= 3 && !n.up, L + ' easy uses G, B, e and no bends');
            if (n.up) { const tones = BT.Q[n.ch.q].map(x => pc(n.ch.r + x)); ok(n.i >= 3 && tones.includes(pc(n.m + n.up)), L + ' bend lands on a chord note'); } }
          const nb = ph.notes.filter(n => n.up).length; ok(nb <= (lv === 'hard' ? 2 : lv === 'normal' ? 1 : 0), L + ' bends ' + nb); if (lv === 'hard' && nb === 2) hardBends2++;
          const ln = ph.notes[ph.notes.length - 1], ch = p[BT.chordAt(p, bar % p.bars.length, Math.min(S - 1, ln.at * ph.u), S).i];
          ok(BT.Q[ch.q].map(x => pc(ch.r + x)).includes(pc(ln.m)), `${L} ends on a note of ${ch.name}`);
          ok(ph.tab.split('  ').length === ph.notes.length, L + ' tab');
          ok(lv === 'easy' ? /Copy it exactly/.test(ph.why) : /Answer/.test(ph.why), L + ' why ' + ph.why);
        } } }
    BT.st.crLevel = 'normal';
  }
  for (const g of Object.keys(BT.G)) for (const me of Object.keys(BT.METERS)) for (const [k, mi] of [[9, true], [4, false]]) { setStyle(g, me, k, mi); phrases(`${g} ${me} ${k}`); }
  for (const s of BT.SONGS) { setSong(s); phrases('song ' + s.id); }
  const avg = lv => stat[lv][1] / stat[lv][0];
  ok(avg('easy') < avg('normal') && avg('normal') < avg('hard'), `notes per call grow with level ${avg('easy').toFixed(1)} ${avg('normal').toFixed(1)} ${avg('hard').toFixed(1)}`);
  ok(hardBends2 > 20, 'hard calls sometimes have two bends: ' + hardBends2);
  for (const SB of [4, 6]) for (const S of SB === 4 ? [16, 12] : [12, 24]) for (let i = 0; i < 200; i++) { const r = BT.rhythmHard(S, SB); ok(r.reduce((a, b) => a + b, 0) === S, `hard rhythm ${S}`); let a = 0; const beats = new Set(); for (const x of r) { beats.add(Math.floor(a / SB)); a += x; } ok(beats.size === S / SB, 'a note in every beat'); }
  for (const e8 of [6, 8, 12]) for (let i = 0; i < 50; i++) ok(BT.rhythmEasy(e8).reduce((a, b) => a + b, 0) === e8, 'easy rhythm ' + e8);

  // B. Sequencer: Easy plays the call twice then leaves a bar; Hard plays on the 16th grid
  const ctx = new win.AudioContext(); BT.setAc(ctx);
  for (const me of Object.keys(BT.METERS)) {
    setStyle('blues', me, 9, true); BT.st.pos = 1; BT.st.crLevel = 'easy'; Object.assign(BT.cr, { on: true, start: 0, phrase: null, hold: false });
    const m = BT.METERS[me], sd = 60 / BT.st.bpm / m.SB, bl = m.S * sd; audio.log.oscs.length = 0; BT.reset(); let t = 1;
    for (let i = 0; i < m.S * 3; i++) { BT.sched(t); BT.adv(); t += sd; }
    const lead = audio.log.oscs.filter(o => o.fn === 'pluck'), ph = BT.cr.phrase, b0 = lead.filter(o => o.t < 1 + bl), b1 = lead.filter(o => o.t >= 1 + bl && o.t < 1 + 2 * bl), b2 = lead.filter(o => o.t >= 1 + 2 * bl);
    ok(b0.length === ph.notes.length && b1.length === ph.notes.length && b2.length === 0, `${me} easy: call, call again, your bar ${b0.length} ${b1.length} ${b2.length}`);
    ok(b0.every((o, k) => Math.abs(midi(o.n.frequency.value) - midi(b1[k].n.frequency.value)) < .01), me + ' easy repeat is the same call');
    BT.st.crLevel = 'hard'; Object.assign(BT.cr, { start: 0, phrase: null }); audio.log.oscs.length = 0; BT.reset(); t = 1; BT.st.genre = 'rock';
    for (let i = 0; i < m.S * 2; i++) { BT.sched(t); BT.adv(); t += sd; }
    const hl = audio.log.oscs.filter(o => o.fn === 'pluck'), hp = BT.cr.phrase;
    ok(hl.length === hp.notes.length && hl.every(o => o.t < 1 + bl), me + ' hard call in its bar');
    ok(hl.every((o, k) => Math.abs((o.t - 1) / sd - hp.notes[k].at) < 1e-6 || BT.pat().sw), me + ' hard notes on 16ths');
    BT.cr.on = false; BT.st.crLevel = 'normal';
  }
  // C. Practice speed
  setStyle('blues', '4/4', 9, true); BT.st.bpm = 100; BT.refresh();
  ok($('#spd-100').getAttribute('aria-pressed') === 'true' && BT.bpmNow() === 100, 'full speed by default');
  $('#spd-75').click(); ok(BT.st.speed === .75 && BT.bpmNow() === 75 && /75 bpm · 75%/.test($('#info').textContent) && /100 bpm \(playing at 75\)/.test($('#bpmv').textContent), 'speed 75 ' + $('#info').textContent + ' / ' + $('#bpmv').textContent);
  $('#spd-50').click(); ok(BT.bpmNow() === 50 && $('#spd-50').getAttribute('aria-pressed') === 'true', 'speed 50');
  { BT.st.crLevel = 'normal'; BT.reset(); const ph = BT.makePhrase(0); audio.log.oscs.length = 0; BT.playPhrase(2, ph); const pl = audio.log.oscs.filter(o => o.fn === 'pluck'), sd = 60 / 50 / 4;
    ok(pl.every((o, k) => Math.abs(o.t - (2 + ph.notes[k].at * 2 * sd)) < 1e-6 || (ph.notes[k].at % 2 === 1)), 'call follows the practice speed'); }
  $('#preset').value = 'hotel'; $('#preset').onchange({ target: { value: 'hotel' } }); ok(BT.st.bpm === 74 && BT.bpmNow() === 37, 'song keeps the practice speed');
  $('#spd-100').click(); ok(BT.bpmNow() === 74, 'back to full speed');

  // D. Full chord view
  setStyle('jazz', '4/4', 0, false); BT.refresh(); $('#v-chord').click();
  ok(BT.st.view === 'chord' && /^Full chord: /.test($('#soloT').textContent) && !$('#poss').hidden && $('#scales').hidden && !$('#scaleNotes').hidden && $('#sets').hidden && $('#cages').hidden, 'chord view controls');
  for (let r = 0; r < 12; r++) for (const q of Object.keys(BT.Q)) { const ch = { r, q, name: 'x' }, fc = BT.fullChord(ch), tones = new Set(BT.Q[q].map(x => pc(r + x)));
    let want = 0; for (let i = 0; i < 6; i++) for (let f = 0; f <= 15; f++) if (tones.has(pc(BT.OPEN[i] + f))) want++;
    ok(fc.length === want && fc.every(n => tones.has(pc(BT.OPEN[n.i] + n.f)) && pc(r + n.x) === pc(BT.OPEN[n.i] + n.f)), `full chord ${r} ${q}`);
    ok(fc.some(n => n.x === 0), `full chord ${r} ${q} has the root`); ok(fc.every(n => BT.chordDeg(q, n.x)), 'degree labels'); }
  ok(BT.chordDeg('9', 14) === '9' && BT.chordDeg('7b9', 13) === '♭9' && BT.chordDeg('dim7', 9) === '♭♭7' && BT.chordDeg('m7', 10) === '♭7' && BT.chordDeg('maj7', 11) === '7' && BT.chordDeg('5', 12) === 'R', 'degree names');
  ok(BT.chordCol(0) === '#ff5a47' && BT.chordCol(4) === '#e0b885' && BT.chordCol(7) === '#fbeee7' && BT.chordCol(10) === '#c79bff' && BT.chordCol(14) === '#7cc4ff', 'degree colours');
  win.eval('setChord({r:7,q:"9",name:"G9"},null)');
  ok($('#soloT').textContent === 'Full chord: G9' && $('#lay').querySelectorAll('g').length === BT.fullChord({ r: 7, q: '9' }).length, 'all G9 notes drawn');
  ok([...$('#scaleNotes').querySelectorAll('small')].map(x => x.textContent).join(',') === 'R,3,5,♭7,9' && /9th/.test($('#legend').textContent) && /7th/.test($('#legend').textContent), 'G9 notes and legend ' + $('#scaleNotes').textContent);
  $('#p-2').click(); { const w = BT.posWindow(2), gs = [...$('#lay').querySelectorAll('g')]; ok(gs.some(g => g.getAttribute('opacity') === '1') && gs.some(g => g.getAttribute('opacity') === '0.22'), 'position dims notes outside it ' + w); }
  win.eval('setChord({r:9,q:"5",name:"A5"},null)'); ok(/power chord/.test($('#tipx').textContent), 'power chord tip');
  $('#p-0').click(); $('#v-scale').click(); ok(!$('#scales').hidden, 'back to scale view');

  // E. Scale follows the chord
  const MOD = { Ionian: [0, 2, 4, 5, 7, 9, 11], Dorian: [0, 2, 3, 5, 7, 9, 10], Mixolydian: [0, 2, 4, 5, 7, 9, 10], Aeolian: [0, 2, 3, 5, 7, 8, 10], Phrygian: [0, 1, 3, 5, 7, 8, 10], Lydian: [0, 2, 4, 6, 7, 9, 11], Locrian: [0, 1, 3, 5, 6, 8, 10] };
  for (let k = 0; k < 12; k++) for (const mi of [false, true]) { BT.st.key = k; BT.st.minor = mi;
    for (let r = 0; r < 12; r++) for (const q of Object.keys(BT.Q)) { const fs = BT.chordScale({ r, q }); ok(fs.root === r && BT.Q[q].every(x => fs.iv.includes(pc(x))) && fs.iv[0] === 0 && fs.n, `follow ${k}${mi ? 'm' : ''} ${r} ${q} ${J(fs)}`);
      if (MOD[fs.n]) ok(J(fs.iv) === J(MOD[fs.n]), 'mode shape ' + fs.n); } }
  const cs = (k, mi, r, q) => { BT.st.key = k; BT.st.minor = mi; return BT.chordScale({ r, q }).n; };
  ok(cs(0, false, 2, 'm7') === 'Dorian' && cs(0, false, 7, '7') === 'Mixolydian' && cs(0, false, 5, 'maj7') === 'Lydian' && cs(0, false, 0, 'maj7') === 'Ionian' && cs(0, false, 11, 'm7b5') === 'Locrian', 'C major modes');
  ok(cs(9, true, 4, '7') === 'Phrygian dominant' && cs(9, true, 9, 'm7') === 'Aeolian' && cs(9, false, 9, '7') === 'Mixolydian' && cs(9, false, 2, '7') === 'Mixolydian' && cs(0, false, 2, 'dim7') === 'diminished', 'minor V and blues');
  setStyle('blues', '4/4', 9, false); BT.refresh(); $('#v-scale').click(); $('#followb').click();
  ok(BT.st.follow && $('#followb').getAttribute('aria-pressed') === 'true' && $('#scales').hidden && /^Following A7: A Mixolydian/.test($('#soloT').textContent), 'follow on ' + $('#soloT').textContent);
  win.eval('setChord({r:2,q:"7",name:"D7"},null)'); ok(/^Following D7: D Mixolydian/.test($('#soloT').textContent), 'follow title changes with the chord');
  { const want = new Set(BT.chordScale({ r: 2, q: '7' }).iv.map(x => pc(2 + x))); let n = 0, all = 0; for (let i = 0; i < 6; i++) for (let f = 0; f <= 15; f++) if (want.has(pc(BT.OPEN[i] + f))) n++; all = $('#lay').querySelectorAll('g:not(.bend)').length; ok(n === all, `follow draws D Mixolydian ${n} vs ${all}`); }
  ok(BT.judgeNote(66, 0).pitchOk, 'F♯ fits D7 when following'); // F# is the 3rd of D7, outside A mix-scale? still ok either way
  BT.st.scale = 'mpent'; win.eval('setChord({r:4,q:"7",name:"E7"},null)'); ok(BT.judgeNote(61, 0).pitchOk && !BT.judgeNote(60, 0).pitchOk, 'coach judges against E Mixolydian while following');
  $('#followb').click(); ok(!BT.st.follow && !$('#scales').hidden && /^Solo with the/.test($('#soloT').textContent), 'follow off');

  // F. Tuned down a half step
  setStyle('rock', '4/4', 4, true); BT.refresh();
  const sounds = (fr, i) => pc(BT.OPEN[i] + fr[i]);
  const checkShapes = L => { for (let r = 0; r < 12; r++) for (const q of Object.keys(BT.Q)) { const fr = BT.shapeFor(r, q); if (!fr) continue; const tones = BT.Q[q].map(x => pc(r + x)), ps = fr.map((f, i) => f == null ? null : sounds(fr, i)).filter(x => x != null);
      ok(ps.every(p => tones.includes(p)) && ps.includes(r), `${L} shape ${r} ${q} ${J(fr)}`); }
    for (let r = 0; r < 12; r++) for (const q of ['maj', 'min', '7', 'm7']) for (const sh of BT.cagedShapes({ r, q })) { const tq = BT.triadQ({ r, q }).map(x => pc(r + x)); ok(sh.fr.every((f, i) => f == null || tq.includes(sounds(sh.fr, i))) && sh.fr.some((f, i) => f != null && sounds(sh.fr, i) === r), `${L} CAGED ${r} ${q} ${sh.n}`); } };
  checkShapes('standard');
  $('#tdown').checked = true; $('#tdown').onchange({ target: $('#tdown') });
  ok(J([...BT.OPEN]) === J([39, 44, 49, 54, 58, 63]) && BT.st.tuneDown, 'strings tuned down');
  checkShapes('tuned down');
  ok(J(BT.shapeFor(3, 'min')) === J([0, 2, 2, 0, 0, 0]), 'E♭m open shape');
  win.eval('setChord({r:3,q:"min",name:"E♭m"},{r:11,q:"maj",name:"B"})');
  ok($('#cb1n').textContent === 'Now: E♭m · Em shape' && $('#cb2n').textContent === 'Next: B · C shape', 'shape names ' + $('#cb1n').textContent + ' / ' + $('#cb2n').textContent);
  ok($('#fb').textContent.includes('E♭') && $('#fb').textContent.includes('B♭'), 'string names on the fretboard');
  BT.st.pos = 1; ok(BT.posWindow(1)[0] === 1, 'E♭ minor box 1 starts at fret 1 when tuned down: ' + BT.posWindow(1)); // E♭ on a tuned-down low string is fret 0, so the box sits where E minor's does
  ok(BT.tuneRead(77.78).str === 'low E♭ string' && BT.tuneRead(77.78).ok, 'tuner targets E♭');
  $('#tdown').checked = false; $('#tdown').onchange({ target: $('#tdown') }); ok(J([...BT.OPEN]) === J([40, 45, 50, 55, 59, 64]) && !$('#cb1n').textContent.includes('shape'), 'back to standard');

  // G. Tuner
  for (const [i, m] of [[0, 40], [1, 45], [2, 50], [3, 55], [4, 59], [5, 64]]) for (const c of [-40, -12, -4, 0, 3, 9, 45]) { const r = BT.tuneRead(440 * 2 ** ((m + c / 100 - 69) / 12));
    ok(r.i === i && Math.abs(r.c - c) <= 1 && r.ok === (Math.abs(c) <= 5) && r.msg === (Math.abs(c) <= 5 ? 'In tune' : c < 0 ? 'Tune up' : 'Tune down'), `tuneRead ${m} ${c} ${J(r)}`); }
  ok(BT.tuneRead(82.41).str === 'low E string' && BT.tuneRead(329.6).str === 'high E string', 'string names');
  BT.refresh(); $('#play').click(); ok($('#play').classList.contains('on'), 'track playing');
  $('#tunb').click(); await sleep(150);
  ok(BT.tun && !$('#tuner').hidden && !$('#play').classList.contains('on') && $('#tunb').textContent === 'Close the tuner', 'tuner opens and stops the track');
  freq = 110 * 2 ** (-20 / 1200); await sleep(500);
  ok($('#tuNote').textContent === 'A' && $('#tuMsg').textContent === 'Tune up' && /^A string, -2\d cents/.test($('#tuStr').textContent), 'flat A: ' + $('#tuStr').textContent + ' / ' + $('#tuMsg').textContent);
  ok(parseFloat($('#tuk').style.left) < 50, 'needle left of centre');
  freq = 196 * 2 ** (15 / 1200); await sleep(500); ok($('#tuMsg').textContent === 'Tune down' && /^G string/.test($('#tuStr').textContent), 'sharp G ' + $('#tuStr').textContent);
  freq = 82.4069; await sleep(500); ok($('#tuMsg').textContent === 'In tune' && $('#tuNote').className === 'ok', 'low E in tune ' + $('#tuStr').textContent);
  freq = 0; $('#play').click(); await sleep(50); ok(!BT.tun && $('#tuner').hidden && $('#play').classList.contains('on'), 'play closes the tuner'); $('#play').click();
  $('#tunb').click(); await sleep(100); $('#tunb').click(); ok(!BT.tun && $('#tunb').textContent === 'Tuner', 'tuner closes');

  // H. Start here guide
  ok(!$('#guide').hidden && $('#guideShow').hidden, 'guide shows for new players');
  $('#gSong').click(); ok(BT.st.custom.song === 'knockin' && BT.st.speed === .75 && $('#preset').value === 'knockin', 'guide loads an easy song slowed down');
  BT.st.view = 'caged'; $('#gBox').click(); ok(BT.st.view === 'scale' && BT.st.pos === 1 && $('#p-1').getAttribute('aria-pressed') === 'true', 'guide shows position 1');
  $('#gChord').click(); ok(BT.st.view === 'chord' && $('#v-chord').getAttribute('aria-pressed') === 'true', 'guide shows the full chord');
  $('#gCr').click(); ok(BT.st.crLevel === 'easy' && BT.cr.on && $('#crl-easy').getAttribute('aria-pressed') === 'true' && /^Easy/.test($('#crWhy').textContent), 'guide starts easy call and response');
  $('#crl-hard').click(); ok(BT.st.crLevel === 'hard' && /^Hard/.test($('#crWhy').textContent) && BT.cr.phrase === null, 'level chips');
  $('#crb').click(); $('#play').classList.contains('on') && $('#play').click();
  $('#gTune').click(); await sleep(100); ok(BT.tun, 'guide opens the tuner'); $('#tunb').click();
  $('#guideHide').click(); ok($('#guide').hidden && !$('#guideShow').hidden && BT.st.guide === false, 'hide the guide');
  const saved = win.localStorage.getItem('backtrack1');
  $('#guideShow').click(); ok(!$('#guide').hidden && $('#guideShow').hidden, 'show the guide again');
  ok(errs.length === 0, 'page errors ' + errs.join(' | '));
  clearInterval(tk);
  // I. Saved settings come back
  const e2 = load({ storage: { backtrack1: saved } }), B2 = e2.win.BT, $2 = s => e2.win.document.querySelector(s);
  ok($2('#guide').hidden && B2.st.speed === .75 && B2.st.crLevel === 'hard' && $2('#spd-75').getAttribute('aria-pressed') === 'true', 'settings persist');
  const e3 = load({ storage: { backtrack1: J(Object.assign(JSON.parse(saved), { tuneDown: true, view: 'chord', speed: 3, crLevel: 'x' })) } }), B3 = e3.win.BT;
  ok(J([...B3.OPEN]) === J([39, 44, 49, 54, 58, 63]) && e3.win.document.querySelector('#tdown').checked && B3.st.speed === 1 && B3.st.crLevel === 'normal' && /^Full chord/.test(e3.win.document.querySelector('#soloT').textContent), 'tuned down and bad values on reload');
  ok(e2.errs.length === 0 && e3.errs.length === 0, 'reload errors ' + e2.errs.concat(e3.errs).join(' | '));
  console.log(J({ phrases: stat, checks, fails })); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack); process.exit(2); });
