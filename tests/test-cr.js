// Call and response, bends and moving between positions.
const { load } = require('./harness');
const { win, audio, errs } = load(); const BT = win.BT, $ = s => win.document.querySelector(s), pc = n => ((n % 12) + 12) % 12, J = JSON.stringify;
const midi = f => 69 + 12 * Math.log2(f / 440);
let fails = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 4000) console.log('FAIL', m); } };
const setStyle = (g, me, key, minor) => { Object.assign(BT.st, { genre: g, meter: me, key, minor, bpm: BT.G[g].bpm, scale: BT.G[g].sc[minor ? 'min' : 'maj'] }); BT.st.custom = { on: false, text: '', len: 1, song: '' }; };
const setSong = s => { Object.assign(BT.st, { key: s.key, minor: s.minor, genre: s.g, meter: s.m, bpm: s.bpm, scale: s.sc }); BT.st.custom = { on: true, text: s.text, len: s.len, song: s.id }; };
// 1. Phrases: in the scale, in the chosen position, fill the bar, end on a chord note, bends land on chord notes
let phrases = 0, bendsSeen = 0;
function checkPhrases(label) {
  const S = BT.METERS[BT.st.meter].S, p = BT.prog(), iv = BT.SCALES[BT.st.scale].i;
  for (const pos of [0, 1, 2, 3, 4, 5]) { BT.st.pos = pos; const w = BT.posWindow(pos) || BT.posWindow(1);
    for (let bar = 0; bar < Math.min(p.bars.length, 4); bar++) for (let rep = 0; rep < 3; rep++) {
      const ph = BT.makePhrase(bar); phrases++;
      const tot = ph.notes.reduce((a, n) => a + n.len, 0); ok(tot === S / 2, `${label} pos${pos} fills the bar ${tot} vs ${S / 2}`);
      ok(ph.notes.length >= 3, `${label} at least 3 notes`);
      for (const n of ph.notes) {
        ok(n.m === BT.OPEN[n.i] + n.f, `${label} note position`);
        ok(iv.includes(pc(n.m - BT.st.key)) || (n.out && n === ph.notes[ph.notes.length - 1]), `${label} pos${pos} note ${n.m} outside the scale`);
        ok(n.f >= w[0] && n.f <= w[1], `${label} pos${pos} note fret ${n.f} outside ${w}`);
        if (n.up) { bendsSeen++; ok(n.i >= 3 && [1, 2].includes(n.up), 'bend on G, B or e'); const tones = BT.Q[n.ch.q].map(x => pc(n.ch.r + x)); ok(tones.includes(pc(n.m + n.up)), `${label} bend lands on a chord note`); }
      }
      const ln = ph.notes[ph.notes.length - 1], ch = p[BT.chordAt(p, bar % p.bars.length, Math.min(S - 1, ln.at * 2), S).i], tones = BT.Q[ch.q].map(x => pc(ch.r + x));
      ok(tones.includes(pc(ln.m)), `${label} pos${pos} ends on a chord note of ${ch.name}: ${ln.m}`);
      ok(/This call ends on .+, the .+ of .+\./.test(ph.why) && /Answer/.test(ph.why), 'explanation ' + ph.why);
      ok(ph.tab.split('  ').length === ph.notes.length && /^[EADGBe]\d+/.test(ph.tab), 'tab ' + ph.tab);
    } }
}
for (const g of Object.keys(BT.G)) for (const me of Object.keys(BT.METERS)) for (const [k, mi] of [[9, true], [4, false], [1, true]]) { setStyle(g, me, k, mi); checkPhrases(`${g} ${me} ${k}${mi ? 'm' : ''}`); }
for (const s of BT.SONGS) { setSong(s); checkPhrases('song ' + s.id); }
ok(bendsSeen > 100, 'phrases include bends: ' + bendsSeen);
// 2. Sequencer: the call plays in bar 0, nothing from the lead in bar 1, the band plays in both
const ctx = new win.AudioContext(); BT.setAc(ctx);
for (const me of Object.keys(BT.METERS)) {
  setStyle('blues', me, 9, true); BT.st.pos = 1; BT.cr.on = true; BT.cr.start = 0; BT.cr.phrase = null; BT.cr.hold = false;
  const m = BT.METERS[me], sd = 60 / BT.st.bpm / m.SB; audio.log.oscs.length = 0; BT.reset(); let t = 1;
  for (let i = 0; i < m.S * 2; i++) { BT.sched(t); BT.adv(); t += sd; }
  const lead = audio.log.oscs.filter(o => o.fn === 'pluck'), barEnd = 1 + m.S * sd;
  const ph = BT.cr.phrase; ok(ph && lead.length === ph.notes.length, `${me}: call plays ${lead.length} notes`);
  ok(lead.every(o => o.t >= 1 && o.t < barEnd), `${me}: call stays in its bar`);
  ok(lead.every((o, k) => Math.abs(midi(o.n.frequency.value) - ph.notes[k].m) < .01), `${me}: call pitches match`);
  ok(audio.log.oscs.some(o => o.fn === 'bass' && o.t >= barEnd), `${me}: band keeps playing in your bar`);
  // repeat holds the same call, otherwise a new one
  const first = J(ph.notes.map(n => [n.i, n.f, n.len])); BT.cr.hold = true; for (let i = 0; i < m.S * 2; i++) { BT.sched(t); BT.adv(); t += sd; }
  ok(J(BT.cr.phrase.notes.map(n => [n.i, n.f, n.len])) === first, `${me}: repeat keeps the call`);
  BT.cr.hold = false; BT.cr.on = false;
}
// 3. UI
setStyle('rock', '4/4', 9, true); BT.refresh();
ok($('#crb').textContent === 'Call and response' && $('#crBox').hidden, 'button before');
$('#crb').click(); ok(BT.cr.on && !$('#crBox').hidden && $('#play').classList.contains('on') && $('#crb').textContent === 'Stop call and response', 'call and response starts the track');
$('#cragain').click(); ok(BT.cr.hold && $('#cragain').getAttribute('aria-pressed') === 'true', 'repeat toggle');
$('#crnext').click(); ok(!BT.cr.hold && BT.cr.phrase === null, 'new call');
BT.cr.phrase = BT.makePhrase(0); win.eval('renderLive()'); ok($('#livel').querySelectorAll('.crn').length >= 2, 'call notes numbered on the fretboard');
$('#crb').click(); ok(!BT.cr.on && $('#crBox').hidden && $('#livel').querySelectorAll('.crn').length === 0, 'stop call and response');
$('#play').click();
// 4. Bends and moving tips in the scale view
setStyle('blues', '4/4', 9, true); BT.st.scale = 'mpent'; BT.refresh(); $('#v-scale').click(); $('#p-1').click();
ok(J(BT.bends({ r: 9, q: 'm7' }, BT.posWindow(1))) === J([{ i: 3, f: 7, up: 2, to: 4 }, { i: 4, f: 8, up: 2, to: 9 }]), 'A minor box 1 bends: D to E and G to A');
ok(/slide up on the B string from fret 8 \(G\) to fret 10 \(A\)/.test($('#movex').textContent), 'move tip ' + $('#movex').textContent);
ok($('#fb').querySelectorAll('.bend').length >= 1, 'bend tags drawn');
for (let k = 0; k < 12; k++) for (const mi of [true, false]) for (const sc of BT.SLIST[mi ? 'min' : 'maj']) for (const q of ['maj', 'min', '7', 'm7', '5']) {
  Object.assign(BT.st, { key: k, minor: mi, scale: sc }); const ch = { r: pc(k + 7), q }, iv = BT.SCALES[sc].i, tones = BT.Q[q].map(x => pc(ch.r + x));
  for (const b of BT.bends(ch, null)) { const n = BT.OPEN[b.i] + b.f; ok(iv.includes(pc(n - k)) && tones.includes(pc(n + b.up)) && b.f >= 3 && b.i >= 3, `bend ${k} ${sc} ${q} ${J(b)}`); }
  for (let pos = 1; pos <= 5; pos++) { BT.st.pos = pos; const tip = BT.moveTip(); const mm = /from fret (\d+) \((.+?)\) to fret (\d+) \((.+?)\) to land/.exec(tip);
    if (mm) { const a = +mm[1], b = +mm[3], w = BT.posWindow(pos); ok(a >= w[0] && a <= w[1] && b > w[1] && iv.includes(pc(59 + a - k)) && iv.includes(pc(59 + b - k)), `move up ${k} ${sc} pos${pos} ${tip}`); } }
}
$('#p-0').click(); ok(/Pick a position/.test($('#movex').textContent), 'move tip with all positions');
$('#v-triads').click(); ok($('#movex').hidden, 'move tip only in scale view');
ok(errs.length === 0, 'page errors ' + errs.join(' | '));
console.log(J({ phrases, bendsSeen, checks, fails })); process.exit(fails ? 1 : 0);
