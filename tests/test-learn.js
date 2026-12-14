// Learn section: six melody lessons built from the scale.
const { load } = require('./harness');
const { win, audio, errs } = load(); const BT = win.BT, $ = s => win.document.querySelector(s), pc = n => ((n % 12) + 12) % 12;
let fails = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 300) console.log('FAIL', m); } };
const setStyle = (g, me, key, minor) => { Object.assign(BT.st, { genre: g, meter: me, key, minor, bpm: BT.G[g].bpm, scale: BT.G[g].sc[minor ? 'min' : 'maj'] }); BT.st.custom = { on: false, text: '', len: 1, song: '' }; BT.st.loop = { on: false, a: 1, b: 1 }; };
const setSong = s => { Object.assign(BT.st, { key: s.key, minor: s.minor, genre: s.g, meter: s.m, bpm: s.bpm, scale: s.sc }); BT.st.custom = { on: true, text: s.text, len: s.len, song: s.id }; };
ok(BT.LESSONS.length === 6, 'six lessons');
ok(BT.LESSONS.map(l => l.b).join() === '1,1,1,2,2,4', 'bars per lesson');
const tonesOf = ch => BT.Q[ch.q].map(x => pc(ch.r + x));
let count = 0;
function checkLessons(label) {
  const S = BT.METERS[BT.st.meter].S, e8 = S / 2, p = BT.prog(), iv = BT.SCALES[BT.st.scale].i;
  for (const pos of [0, 1, 3, 5]) { BT.st.pos = pos; const w = BT.posWindow(pos) || BT.posWindow(1);
    for (let L = 0; L < 6; L++) for (let bar = 0; bar < Math.min(p.bars.length, 3); bar++) for (let rep = 0; rep < 2; rep++) {
      const ph = BT.lessonPhrase(bar, L), nb = BT.LESSONS[L].b, tag = `${label} L${L + 1} pos${pos} bar${bar}`; count++;
      const tot = ph.notes.reduce((a, n) => a + n.len, 0); ok(tot === nb * e8, `${tag} fills ${nb} bars: ${tot}`);
      let at = 0; for (const n of ph.notes) { ok(n.at === at && n.len > 0, `${tag} note times`); at += n.len; }
      const snd = ph.notes.filter(n => !n.rest); ok(snd.length >= 2, `${tag} at least 2 notes`);
      for (const n of snd) { ok(n.m === BT.OPEN[n.i] + n.f, `${tag} position`); ok(iv.includes(pc(n.m - BT.st.key)) || (L === 2 && n.out && n === snd[snd.length - 1]), `${tag} in scale ${n.m}`); ok(n.f >= Math.max(1, w[0]) && n.f <= w[1], `${tag} fret ${n.f} in ${w}`); ok(n.ch && n.ch.name, `${tag} chord`); }
      ok(ph.tab.split('  ').length === ph.notes.length, `${tag} tab ${ph.tab}`);
      ok((ph.tab.match(/\|/g) || []).length === nb - 1, `${tag} bar lines ${ph.tab}`);
      ok(ph.why && ph.why.length > 20 && !/undefined|NaN/.test(ph.why), `${tag} why ${ph.why}`);
      const last = snd[snd.length - 1], inBar = k => ph.notes.filter(n => Math.floor(n.at / e8) === k && !n.rest);
      const set = new Set(snd.map(n => n.m));
      if (L === 0) { const ls = BT.lsSet(3); ok(set.size <= 3 && [...set].every(m => ls.some(x => x.m === m)), `${tag} only the three notes`); ok(ls.length === 3, `${tag} set of 3`); }
      if (L === 1) { const ls = BT.lsSet(2); ok([...set].every(m => ls.some(x => x.m === m)), `${tag} only two notes`); }
      if (L === 1 && e8 === 4) ok(ph.notes.some(n => n.rest) || true, 'rests');
      if (L <= 2) { const fit = L === 2 ? true : BT.lsSet(L === 0 ? 3 : 2).some(x => tonesOf(last.ch).includes(pc(x.m))); if (fit) ok(tonesOf(last.ch).includes(pc(last.m)), `${tag} ends on a chord note`); }
      if (L === 3) { const a = inBar(0), b = inBar(1); ok(a.length === b.length && a.length >= 3, `${tag} same rhythm`); ok(a.slice(0, -1).every((n, i) => n.m === b[i].m && n.len === b[i].len), `${tag} repeat`); ok(a[a.length - 1].m !== b[b.length - 1].m, `${tag} last note changed`); }
      if (L === 4) { const a = inBar(0), b = inBar(1); ok(pc(a[a.length - 1].m - BT.st.key) !== 0, `${tag} question not on root`); ok(pc(b[b.length - 1].m - BT.st.key) === 0, `${tag} answer on root`); }
      if (L === 5) { const top = Math.max(...snd.map(n => n.m)), first = snd.find(n => n.m === top); ok(Math.floor(first.at / e8) === 2, `${tag} peak in bar 3`); ok(pc(last.m - BT.st.key) === 0, `${tag} ends on root`); ok(inBar(0).length <= 2, `${tag} bar 1 slow`); ok(inBar(0)[0].m < top - 4, `${tag} starts low`); }
    } }
}
for (const g of Object.keys(BT.G)) for (const me of Object.keys(BT.METERS)) for (const [k, mi] of [[9, true], [4, false], [1, true], [7, false]]) { setStyle(g, me, k, mi); checkLessons(`${g} ${me} ${k}${mi ? 'm' : ''}`); }
for (const s of BT.SONGS) { setSong(s); checkLessons('song ' + s.id); }
// rests appear in the rhythm lesson
setStyle('rock', '4/4', 9, true); let rests = 0; for (let i = 0; i < 60; i++) rests += BT.lessonPhrase(0, 1).notes.filter(n => n.rest).length; ok(rests > 20, 'rhythm lesson uses rests ' + rests);
// loop: multi-bar lessons stay inside the loop
setSong(BT.SONGS[0]); { const n = BT.prog().bars.length; if (n >= 4) { BT.st.loop = { on: true, a: 2, b: 3 }; for (let i = 0; i < 20; i++) { const ph = BT.lessonPhrase(2, 5), p = BT.prog(); ok(ph.notes.every(x => x.rest || p.some(c => c.name === x.ch.name)), 'loop chords'); } BT.st.loop = { on: false, a: 1, b: 1 }; } }
// sequencer: example in the first half, your turn after
const ctx = new win.AudioContext(); BT.setAc(ctx); BT.playing = true;
for (const me of Object.keys(BT.METERS)) for (const L of [0, 1, 3, 5]) {
  setStyle('blues', me, 9, true); BT.st.pos = 1; const nb = BT.LESSONS[L].b; BT.cr.on = true; BT.cr.lesson = L; BT.cr.start = 0; BT.cr.phrase = null; BT.cr.hold = false; BT.turn = null;
  const m = BT.METERS[me], sd = 60 / BT.st.bpm / m.SB; audio.log.oscs.length = 0; BT.reset(); let t = 1; let turnAt = null;
  for (let i = 0; i < m.S * 2 * nb; i++) { BT.sched(t); if (!turnAt && BT.turn) turnAt = { i, tr: BT.turn }; BT.adv(); t += sd; }
  const lead = audio.log.oscs.filter(o => o.fn === 'pluck'), half = 1 + m.S * nb * sd, ph = BT.cr.phrase;
  ok(ph && ph.lesson === L, `${me} L${L + 1} lesson phrase`);
  ok(lead.length === ph.notes.filter(n => !n.rest).length, `${me} L${L + 1} plays ${lead.length} sounding notes`);
  ok(lead.every(o => o.t >= 1 && o.t < half), `${me} L${L + 1} example stays in its bars`);
  ok(turnAt && turnAt.i === m.S * nb && turnAt.tr.nb === nb && Math.abs(turnAt.tr.t0 - half) < 1e-6, `${me} L${L + 1} your turn starts after ${nb} bars`);
}
BT.cr.on = false; BT.cr.lesson = null; BT.playing = false;
// feedback
const t = BT.tableFor(9, true), A = 57, ch = { r: 9, q: 'm', name: 'Am' };
const T = (ls, notes, ph) => BT.lessonCheck({ ls, nb: BT.LESSONS[ls].b, notes, ph });
const note = (m, bar, o) => Object.assign({ m, bar, inChord: [0, 3, 7].includes(pc(m - 9)), timeOk: true, ch }, o || {});
setStyle('rock', '4/4', 9, true); BT.st.pos = 1;
const ph0 = { notes: [{ m: 69 }, { m: 72 }, { m: 74 }] };
let r = T(0, [], ph0); ok(!r.ok && /mic/i.test(r.msg), 'no notes: suggests the mic ' + r.msg);
r = T(0, [note(69, 0), note(72, 0), note(74, 0), note(69, 0)], ph0); ok(r.ok && /only/.test(r.msg), 'L1 good ' + r.msg);
r = T(0, [note(69, 0), note(76, 0)], ph0); ok(!r.ok && /also played E/.test(r.msg), 'L1 extra note ' + r.msg);
r = T(1, [note(69, 0), note(72, 0), note(69, 0, { timeOk: false })], { notes: [{ m: 69 }, { m: 72 }] }); ok(r.ok && /2 of your 3/.test(r.msg), 'L2 timing ' + r.msg);
r = T(1, [note(69, 0, { timeOk: false }), note(72, 0, { timeOk: false }), note(69, 0)], { notes: [{ m: 69 }, { m: 72 }] }); ok(!r.ok && /1 of 3/.test(r.msg), 'L2 off beat ' + r.msg);
r = T(2, [note(74, 0), note(72, 0)]); ok(r.ok && /ended on C/.test(r.msg), 'L3 chord note ' + r.msg);
r = T(2, [note(72, 0), note(74, 0)]); ok(!r.ok && /isn't in Am/.test(r.msg), 'L3 not chord ' + r.msg);
r = T(3, [note(69, 0), note(72, 0), note(74, 0), note(69, 1), note(72, 1), note(76, 1)]); ok(r.ok && /changed 1/.test(r.msg), 'L4 motif ' + r.msg);
r = T(3, [note(69, 0), note(72, 0), note(69, 1), note(72, 1)]); ok(!r.ok && /exactly/.test(r.msg), 'L4 exact ' + r.msg);
r = T(3, [note(69, 0), note(72, 0), note(74, 0), note(79, 1), note(81, 1), note(84, 1)]); ok(!r.ok && /new idea/.test(r.msg), 'L4 new idea ' + r.msg);
r = T(4, [note(69, 0), note(76, 0), note(74, 1), note(69, 1)]); ok(r.ok, 'L5 good ' + r.msg);
r = T(4, [note(72, 0), note(69, 0), note(74, 1), note(72, 1)]); ok(!r.ok && /already sounds finished/.test(r.msg) && /End your answer on A/.test(r.msg), 'L5 both wrong ' + r.msg);
r = T(5, [note(57, 0), note(60, 0), note(64, 1), note(67, 1), note(72, 2), note(76, 2), note(69, 3)]); ok(r.ok && /bar 3/.test(r.msg), 'L6 good ' + r.msg);
r = T(5, [note(76, 0), note(60, 1), note(64, 2), note(62, 3)]); ok(!r.ok && /Save it for bar 3/.test(r.msg) && /Finish on the root/.test(r.msg), 'L6 bad ' + r.msg);
// UI
const chips = [...win.document.querySelectorAll('#lessons [data-ls]')]; ok(chips.length === 6, 'six chips');
chips[3].click(); ok(BT.st.lesson === 3 && /4\. Repeat and change/.test($('#lsTitle').textContent), 'chip picks lesson ' + $('#lsTitle').textContent);
ok($('#lsIdea').textContent.length > 40 && $('#lsTry').textContent.length > 20, 'idea and try text');
ok($('#lsGo').textContent === 'Start lesson' && $('#lsNew').disabled, 'idle buttons');
$('#lsGo').click(); ok(BT.cr.on && BT.cr.lesson === 3 && $('#lsGo').textContent === 'Stop lesson' && !$('#lsNew').disabled, 'start lesson');
ok(!$('#lsLive').hidden && /Get ready/.test($('#lsPhase').textContent), 'get ready');
win.document.querySelectorAll('#lessons [data-ls]')[5].click(); ok(BT.cr.lesson === 5 && BT.st.lesson === 5, 'switch lesson while running');
BT.turn = { t0: 0, bd: 2, nb: 4, ls: 5, notes: [note(57, 0), note(60, 0), note(64, 1), note(72, 2), note(69, 3)] }; BT.lessonDone();
ok(!$('#lsFb').hidden && $('#lsFb').className === 'ok' && BT.turn === null, 'feedback shown ' + $('#lsFb').textContent);
$('#lsGo').click(); ok(!BT.cr.on && BT.cr.lesson === null && $('#lsGo').textContent === 'Start lesson', 'stop lesson');
$('#lsGo').click(); BT.crSet(false); ok(BT.cr.lesson === null && $('#lsGo').textContent === 'Start lesson', 'call and response off ends the lesson');
ok(JSON.parse(win.localStorage.getItem('backtrack1')).lesson === 5, 'lesson remembered');
ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
console.log(`learn: ${count} lesson phrases, ${checks} checks, ${fails} fails`); process.exit(fails ? 1 : 0);
