// Real instrument samples, loop a section, move to another key, favorites and resume, record and play back, install and offline.
const fs = require('fs'), path = require('path');
const { load } = require('./harness');
const ROOT = fs.existsSync(path.join(__dirname, '..', 'index.html')) ? path.join(__dirname, '..') : '/home/user/backtrack';
const FILE = path.join(ROOT, 'index.html');
const pc = n => ((n % 12) + 12) % 12, J = JSON.stringify;
let fails = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 200) console.log('FAIL', m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const setSong = (BT, s) => { Object.assign(BT.st, { key: s.key, minor: s.minor, genre: s.g, meter: s.m, bpm: s.bpm, scale: s.sc }); BT.st.custom = { on: true, text: s.text, len: s.len, song: s.id }; BT.st.tr = 0; };
const setStyle = (BT, g, me, key, minor) => { Object.assign(BT.st, { genre: g, meter: me, key, minor, bpm: BT.G[g].bpm, scale: BT.G[g].sc[minor ? 'min' : 'maj'] }); BT.st.custom = { on: false, text: '', len: 1, song: '' }; BT.st.tr = 0; };
const fakeSamples = (BT, only) => { const m = {}; for (const [k] of BT.smpList()) if (!only || only.some(o => k.startsWith(o))) m[k] = { buf: { tag: k, duration: 3.16, getChannelData: () => new Float32Array(8) }, g: 1 }; BT.setSamples(m); return m; };
function run(BT, bars) { const m = BT.METERS[BT.st.meter], sd = 60 / BT.st.bpm / m.SB; BT.reset(); let t = 1; const seen = [];
  for (let i = 0; i < m.S * bars; i++) { BT.sched(t); if (i % m.S === 0) seen.push(BT.bar); BT.adv(); t += sd; } return seen; }

(async () => {
  const env = load({ file: FILE }), { win, audio, errs } = env, BT = win.BT, $ = s => win.document.querySelector(s);
  const ctx = new win.AudioContext(); BT.setAc(ctx);

  // A. Sample files: every file the app asks for exists, is small, and the README credits them
  const list = BT.smpList();
  ok(list.length === 94, 'sample count ' + list.length);
  for (const [k, u] of list) { const f = path.join(ROOT, u); ok(fs.existsSync(f) && fs.statSync(f).size > 1000 && fs.statSync(f).size < 60000, 'sample file ' + u); }
  const pitched = { bass: [28, 56], ubass: [28, 56], steel: [40, 76], clean: [40, 80], od: [40, 68], dist: [40, 68], piano: [52, 88], organ: [52, 80], epiano: [52, 80], clav: [52, 80] };
  for (const [d, [lo, hi]] of Object.entries(pitched)) for (let m = lo; m <= hi; m += 4) ok(list.some(([k]) => k === d + '/' + m), 'listed ' + d + m);
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  ok(/FluidR3/.test(readme) && /Frank Wen/.test(readme) && /MIT/.test(readme), 'README credits the samples');
  ok(fs.existsSync(path.join(ROOT, 'samples', 'LICENSE.txt')), 'sample licence file');

  // B. No samples: the synth plays exactly as before
  ok(BT.smpState === 'off', 'samples are off until audio starts');
  for (const g of Object.keys(BT.G)) { setStyle(BT, g, '4/4', 9, true); audio.log.oscs.length = 0; audio.log.smp.length = 0; run(BT, 2);
    ok(audio.log.smp.length === 0 && audio.log.oscs.some(o => o.fn === 'bass'), g + ' synth fallback'); }

  // C. With samples loaded every part plays a recorded instrument at the right pitch
  const full = fakeSamples(BT);
  const want = { blues: 'organ', rock: 'dist', neosoul: 'epiano', pop: 'steel', jazz: 'epiano', funk: 'clav', reggae: 'clean', metal: 'dist', ballad: 'epiano' };
  for (const g of Object.keys(BT.G)) for (const me of Object.keys(BT.METERS)) { setStyle(BT, g, me, 4, false); audio.log.oscs.length = 0; audio.log.smp.length = 0; run(BT, 2);
    const tags = audio.log.smp.map(x => x.tag), L = g + ' ' + me;
    ok(tags.includes('kit/kick') || tags.includes('kit/ride'), L + ' sampled drums');
    ok(tags.some(t => t.startsWith(BT.G[g].bt === 'upright' ? 'ubass/' : 'bass/')), L + ' sampled bass');
    ok(tags.some(t => t.startsWith(want[g] + '/')), L + ' sampled ' + want[g]);
    ok(!audio.log.oscs.some(o => ['kick', 'bass', 'keys', 'dist'].includes(o.fn)), L + ' no synth left ' + [...new Set(audio.log.oscs.map(o => o.fn))]);
    for (const x of audio.log.smp) { const st = Math.abs(12 * Math.log2(x.n.playbackRate.value)); ok(st <= 2.0001, L + ' pitch shift ' + st + ' ' + x.tag); if (x.tag.startsWith('kit/')) ok(x.n.playbackRate.value === 1, 'drums unshifted'); } }
  // the sampled bass plays the same note the synth would
  { setStyle(BT, 'rock', '4/4', 9, true); audio.log.smp.length = 0; run(BT, 1); const b = audio.log.smp.find(x => x.tag.startsWith('bass/'));
    const m = +b.tag.split('/')[1] + 12 * Math.log2(b.n.playbackRate.value); ok(pc(Math.round(m)) === 9 && Math.abs(m - Math.round(m)) < 1e-6, 'rock bass plays A ' + m); }
  // crunch songs use the overdriven guitar, power chords use distortion
  { const s = BT.SONGS.find(x => x.id === 'stairway'); setSong(BT, s); audio.log.smp.length = 0; run(BT, 1); ok(audio.log.smp.some(x => x.tag.startsWith('od/')), 'crunch uses overdriven guitar'); }
  // lead lines and bends use the clean guitar with a pitch bend
  { setStyle(BT, 'blues', '4/4', 9, true); BT.st.crLevel = 'hard'; let bent = 0, leads = 0;
    for (let i = 0; i < 40; i++) { const ph = BT.makePhrase(0); audio.log.smp.length = 0; BT.playPhrase(2, ph); const cl = audio.log.smp.filter(x => x.tag.startsWith('clean/')); leads += cl.length;
      ok(cl.length === ph.notes.length, 'every lead note sampled');
      ph.notes.forEach((n, j) => { const x = cl[j]; if (!x) return; const m = +x.tag.split('/')[1] + 12 * Math.log2(x.n.playbackRate.value); ok(Math.abs(m - n.m) < 1e-6, 'lead pitch ' + m + ' vs ' + n.m);
        if (n.up) { bent++; const lin = x.n.playbackRate.ev.find(e => e[0] === 'lin'); ok(lin && Math.abs(lin[1] / x.n.playbackRate.value - Math.pow(2, n.up / 12)) < 1e-9, 'bend ramps up ' + n.up); } }); }
    ok(bent > 5 && leads > 100, 'bends were tested ' + bent); BT.st.crLevel = 'normal'; }
  // only some samples: the missing parts fall back to the synth
  fakeSamples(BT, ['kit/']); setStyle(BT, 'rock', '4/4', 9, true); audio.log.oscs.length = 0; audio.log.smp.length = 0; run(BT, 1);
  ok(audio.log.smp.some(x => x.tag === 'kit/kick') && audio.log.oscs.some(o => o.fn === 'bass') && audio.log.oscs.some(o => o.fn === 'dist'), 'partial samples fall back per instrument');
  // the Sound switch
  BT.setSamples(full); $('#snd-synth').click(); ok(BT.st.real === false && $('#snd-synth').getAttribute('aria-pressed') === 'true' && /Synth/.test($('#sndMsg').textContent), 'synth switch');
  audio.log.smp.length = 0; audio.log.oscs.length = 0; run(BT, 1); ok(audio.log.smp.length === 0 && audio.log.oscs.some(o => o.fn === 'kick'), 'synth switch plays synth');
  $('#snd-real').click(); audio.log.smp.length = 0; run(BT, 1); ok(BT.st.real && audio.log.smp.length > 0, 'real switch plays samples');
  ok(audio.log.errors.length === 0, 'audio errors ' + audio.log.errors.slice(0, 3).join(' | '));

  // D. Loading: fetches every file once, from the same site, then turns on; if loading fails the synth plays
  {
    const urls = []; const e2 = load({ file: FILE, fetch: u => { urls.push(u); return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }); } });
    const B2 = e2.win.BT; ok(B2.smpState === 'off', 'not loaded before play'); e2.win.document.querySelector('#play').click(); ok(B2.smpState === 'loading', 'loading on play ' + B2.smpState);
    ok(/Loading/.test(e2.win.document.querySelector('#sndMsg').textContent), 'loading message');
    for (let i = 0; i < 100 && B2.smpState === 'loading'; i++) await sleep(10);
    ok(B2.smpState === 'on' && urls.length === 94 && new Set(urls).size === 94 && urls.every(u => /^samples\/[a-z]+\/[A-Za-z0-9]+\.mp3$/.test(u)), 'loaded all ' + B2.smpState + ' ' + urls.length);
    ok(/Real drums/.test(e2.win.document.querySelector('#sndMsg').textContent), 'ready message');
    e2.win.document.querySelector('#play').click(); ok(e2.errs.length === 0 && e2.audio.log.errors.length === 0, 'loader errors ' + e2.errs.join('|') + e2.audio.log.errors.slice(0, 2).join('|')); e2.win.close();
    const e3 = load({ file: FILE, fetch: () => Promise.resolve({ ok: false, status: 404 }) }), B3 = e3.win.BT; e3.win.document.querySelector('#play').click();
    for (let i = 0; i < 100 && B3.smpState === 'loading'; i++) await sleep(10);
    ok(B3.smpState === 'fail' && /could not load/.test(e3.win.document.querySelector('#sndMsg').textContent), 'failed load falls back ' + B3.smpState);
    e3.audio.log.oscs.length = 0; const c3 = new e3.win.AudioContext(); B3.setAc(c3); run(B3, 1); ok(e3.audio.log.oscs.some(o => o.fn === 'kick') && e3.audio.log.smp.length === 0, 'synth after failed load');
    e3.win.document.querySelector('#play').click(); ok(e3.errs.length === 0, 'fail errors ' + e3.errs.join('|')); e3.win.close();
    const e4 = load({ file: FILE }); e4.win.document.querySelector('#play').click(); await sleep(20);
    ok(e4.win.BT.smpState === 'fail' && e4.errs.length === 0, 'no fetch at all falls back ' + e4.win.BT.smpState); e4.win.document.querySelector('#play').click(); e4.win.close();
  }

  // E. Loop a section, for styles, songs and typed chords, in every meter
  BT.setSamples({}, 'off');
  for (const s of BT.SONGS) { setSong(BT, s); const n = BT.prog().bars.length; if (n < 2) continue; const a = Math.min(2, n), b = Math.min(n, a + 1);
    BT.setLoop(a, b, true); const seen = run(BT, 10); ok(seen.every(x => x >= a - 1 && x <= b - 1) && seen.includes(a - 1) && seen.includes(b - 1), `loop ${s.id} ${a}-${b} ${seen}`);
    BT.setLoop(a, b, false); const all = run(BT, n + 1); ok(J(all.slice(0, n)) === J([...Array(n).keys()]), 'loop off plays every bar ' + s.id); }
  for (const me of Object.keys(BT.METERS)) { setStyle(BT, 'blues', me, 9, true); BT.setLoop(9, 10, true); const seen = run(BT, 7); ok(J(seen) === J([8, 9, 8, 9, 8, 9, 8]), 'blues loop ' + me + ' ' + seen); }
  { BT.st.custom = { on: true, text: 'Am G | F | C E7', len: 1, song: '' }; BT.setLoop(2, 3, true); const seen = run(BT, 5); ok(J(seen) === J([1, 2, 1, 2, 1]), 'typed chords loop ' + seen);
    BT.st.custom = { on: true, text: 'Am G', len: 1, song: '' }; BT.st.loop = { on: true, a: 5, b: 8 }; ok(J(BT.loopRange(BT.prog())) === J([1, 1]), 'loop clamps to a shorter song');
    const seen2 = run(BT, 3); ok(J(seen2) === J([1, 1, 1]), 'clamped loop plays ' + seen2); }
  // loop controls
  { setSong(BT, BT.SONGS.find(x => x.id === 'hotel')); BT.st.loop = { on: false, a: 1, b: 4 }; BT.refresh();
    ok($('#loopA').options.length === 8 && /^Bar 1: Bm$/.test($('#loopA').options[0].textContent) && /^Bar 8: F♯7$/.test($('#loopB').options[7].textContent), 'loop options ' + $('#loopB').options[7].textContent);
    $('#loopA').value = '5'; $('#loopA').dispatchEvent(new win.Event('change')); ok(BT.st.loop.on && BT.st.loop.a === 5 && BT.st.loop.b === 5, 'start after end moves the end');
    $('#loopB').value = '7'; $('#loopB').dispatchEvent(new win.Event('change')); ok(BT.st.loop.a === 5 && BT.st.loop.b === 7 && /bars 5 to 7 of 8/.test($('#loopMsg').textContent), 'loop message ' + $('#loopMsg').textContent);
    $('#loopOn').checked = false; $('#loopOn').dispatchEvent(new win.Event('change')); ok(!BT.st.loop.on && /all 8 bars/.test($('#loopMsg').textContent), 'loop off');
    $('#loopOn').checked = true; $('#loopOn').dispatchEvent(new win.Event('change')); ok(BT.st.loop.on && BT.st.loop.a === 5 && BT.st.loop.b === 7, 'loop back on keeps the bars'); }
  // call and response keeps its call, again, your turn rhythm inside a loop
  { setStyle(BT, 'rock', '4/4', 9, true); BT.setLoop(2, 2, true); BT.st.crLevel = 'easy'; Object.assign(BT.cr, { on: true, start: 0, phrase: null, hold: false });
    const m = BT.METERS['4/4'], sd = 60 / BT.st.bpm / m.SB; BT.reset(); let t = 1, calls = 0; const ph = [];
    for (let i = 0; i < m.S * 9; i++) { if (i % m.S === 0) { const before = audio.log.oscs.length; BT.sched(t); ph.push(audio.log.oscs.slice(before).some(o => o.fn === 'pluck') ? 'p' : '-'); } else BT.sched(t); BT.adv(); t += sd; }
    ok(ph.join('') === 'pp-pp-pp-', 'loop with easy call and response ' + ph.join('')); BT.cr.on = false; BT.st.crLevel = 'normal'; BT.setLoop(1, 4, false); }

  // F. Move to another key
  for (const s of BT.SONGS) for (const d of [-5, -3, -1, 1, 2, 4, 6]) {
    setSong(BT, s); BT.refresh(); const p0 = BT.prog(), bpm = BT.st.bpm, g = BT.st.genre, me = BT.st.meter;
    BT.transpose(d); const p1 = BT.prog(), L = `${s.id} ${d}`;
    ok(!p1.err && p1.length === p0.length && J(p1.bars) === J(p0.bars), L + ' same bars');
    ok(p1.every((c, i) => c.q === p0[i].q && c.r === pc(p0[i].r + d)), L + ' chords move ' + p1.map(c => c.name).join(' '));
    ok(BT.st.key === pc(s.key + d) && BT.st.minor === s.minor && BT.st.bpm === bpm && BT.st.genre === g && BT.st.meter === me && BT.st.custom.song === s.id && BT.st.custom.on, L + ' keeps song, groove, tempo');
    ok(BT.st.tr === (d > 6 ? d - 12 : d) && $('#preset').value === s.id && /Moved (up|down)/.test($('#presetTip').textContent) && !$('#trReset').hidden, L + ' shows the move');
    ok(!/[♯♭]/.test(BT.st.custom.text), L + ' typeable chord names');
    $('#trReset').click(); const p2 = BT.prog(); ok(BT.st.key === s.key && BT.st.tr === 0 && p2.every((c, i) => c.r === p0[i].r && c.q === p0[i].q) && $('#trReset').hidden, L + ' back to the original');
  }
  { const s = BT.SONGS.find(x => x.id === 'hotel'); setSong(BT, s); BT.refresh(); $('#trUp').click(); $('#trUp').click();
    ok(BT.st.custom.text === 'C#m G#7 B F# A E F#m G#7' && /^C♯ minor$/.test($('#trv').textContent), 'Hotel California up 2: ' + BT.st.custom.text);
    for (let i = 0; i < 12; i++) $('#trUp').click(); ok(BT.st.tr === 2 && BT.st.key === 1, 'twelve half steps come round ' + BT.st.tr);
    $('#trDown').click(); $('#trDown').click(); $('#trDown').click(); ok(BT.st.tr === -1 && BT.st.custom.text === 'Bbm F7 Ab Eb Gb Db Ebm F7', 'down 1: ' + BT.st.custom.text);
    $('#chords').value = BT.st.custom.text; $('#usec').click(); ok(BT.st.custom.song === 'hotel' && BT.st.tr === -1 && BT.st.key === 10, 'Play these keeps the moved song');
    $('#play').click();
    $('#k-2') && $('#k-2').click(); }
  { BT.st.custom = { on: true, text: 'C/G Am | F G7', len: 1, song: '' }; BT.st.key = 0; BT.st.minor = false; BT.st.tr = 0; BT.transpose(2); ok(BT.st.custom.text === 'D/A Bm | G A7', 'slash chords and bars: ' + BT.st.custom.text); }
  { setStyle(BT, 'blues', '4/4', 9, true); BT.refresh(); BT.transpose(3); ok(BT.st.key === 0 && BT.st.tr === 0 && !BT.st.custom.on && $('#trReset').hidden && /C minor/.test($('#trv').textContent), 'style key moves'); }
  { const s = BT.SONGS.find(x => x.id === 'numb'); setSong(BT, s); BT.refresh(); BT.transpose(1); win.document.querySelector('[data-k="4"]').click(); ok(!BT.st.custom.on && BT.st.tr === 0, 'picking a key goes back to the style'); }

  // G. Favorites and resume
  { const e = load({ file: FILE }), B = e.win.BT, $e = s => e.win.document.querySelector(s);
    const s = B.SONGS.find(x => x.id === 'thrill'); const sel = $e('#preset'); sel.value = s.id; sel.dispatchEvent(new e.win.Event('change'));
    $e('#spd-75').click(); B.setLoop(9, 10, true); B.transpose(-2); $e('#v-chord').click();
    $e('#favName').value = '<b>Thrill drill</b>'; $e('#favSave').click();
    ok(B.favGet().length === 1 && B.favGet()[0].name === '<b>Thrill drill</b>' && $e('#favs').querySelectorAll('[data-fav]').length === 1 && !$e('#favs').querySelector('b'), 'saved and shown as text');
    const snap = J(B.st);
    $e('#offc').click(); $e('[data-g="funk"]').click(); $e('#spd-100').click(); B.st.loop = { on: false, a: 1, b: 4 }; $e('#v-scale').click();
    $e('#favName').value = ''; $e('#favSave').click(); ok(B.favGet()[1].name === 'A minor Funk, 100 bpm', 'default name ' + B.favGet()[1].name);
    $e('#favs').querySelector('[data-fav="0"]').click();
    ok(B.st.custom.on && B.st.custom.song === 'thrill' && B.st.speed === .75 && B.st.loop.on && B.st.loop.a === 9 && B.st.tr === -2 && B.st.key === 9 && B.st.view === 'chord' && B.st.genre === 'blues', 'favorite loads everything');
    ok(B.prog()[0].name === 'Am7' && $e('#preset').value === 'thrill' && !$e('#offc').hidden, 'favorite chords moved ' + B.prog()[0].name);
    $e('#favName').value = '<b>Thrill drill</b>'; $e('#favSave').click(); ok(B.favGet().length === 2, 'same name replaces');
    // reload: the last session and the favorites come back
    const store = { backtrack1: e.win.localStorage.getItem('backtrack1'), backtrack1favs: e.win.localStorage.getItem('backtrack1favs') };
    const r = load({ file: FILE, storage: store }), R = r.win.BT, $r = s => r.win.document.querySelector(s);
    ok(R.st.custom.on && R.st.custom.song === 'thrill' && R.st.tr === -2 && R.st.loop.on && R.st.loop.a === 9 && R.st.speed === .75 && R.prog()[0].name === 'Am7', 'resume last session');
    ok(/Picked up where you left off: The Thrill Is Gone/.test($r('#toast').textContent) && !$r('#offc').hidden && $r('#favs').querySelectorAll('[data-fav]').length === 2, 'resume message and favorites');
    $r('#offc').click(); ok(!R.st.custom.on && R.st.tr === 0 && $r('#preset').value === '', 'resumed song can be turned off');
    $r('#favs').querySelector('[data-del="1"]').click(); ok(R.favGet().length === 1 && R.favGet()[0].name === '<b>Thrill drill</b>', 'delete a favorite');
    const bad = load({ file: FILE, storage: { backtrack1favs: '{oops', backtrack1: J({ genre: 'blues', meter: '4/4', scale: 'blues', key: 99, bpm: 'x', tr: 40, loop: 'no', custom: { on: true, text: 'Q', song: 'x' } }) } });
    ok(bad.errs.length === 0 && bad.win.BT.favGet().length === 0 && bad.win.BT.st.key === 9 && bad.win.BT.st.tr === 0 && !bad.win.BT.st.custom.on && bad.win.BT.st.bpm >= 40, 'bad saved data is ignored');
    ok(e.errs.length === 0 && r.errs.length === 0, 'favorites errors ' + e.errs.concat(r.errs).join('|')); e.win.close(); r.win.close(); bad.win.close(); }

  // H. Record and play back, on the device only
  { const rcd = { types: ['audio/mp4'] }; const e = load({ file: FILE, mic: true, recorder: rcd }), B = e.win.BT, $e = s => e.win.document.querySelector(s);
    $e('#recb').click(); for (let i = 0; i < 50 && !B.rec; i++) await sleep(5);
    ok(B.rec && B.rec.state === 'recording' && B.rec.mimeType === 'audio/mp4' && /Stop recording/.test($e('#recb').textContent) && $e('#recb').classList.contains('on'), 'recording starts');
    ok($e('#play').classList.contains('on'), 'the track starts with the recording');
    ok(e.win.navigator.audioSession.type === 'play-and-record', 'mic session while recording');
    ok(e.audio.log.mdest && B.rec.stream === e.audio.log.mdest.stream, 'records the mixed stream');
    $e('#recb').click(); await sleep(20);
    ok(!B.rec && B.takes.length === 1 && /^blob:/.test(B.takes[0].url), 'take saved');
    const a = $e('#takes audio'), dl = $e('#takes a[download]'); ok(a && a.getAttribute('src') === B.takes[0].url && dl && dl.getAttribute('download') === 'jam-room-take-1.m4a', 'play back and download');
    ok(/Take 1/.test($e('#takes').textContent) && /A minor/.test($e('#takes').textContent), 'take label ' + $e('#takes').textContent.slice(0, 60));
    ok(e.win.navigator.audioSession.type === 'playback', 'back to playback after recording');
    $e('#play').classList.contains('on') && $e('#play').click();
    $e('#recb').click(); for (let i = 0; i < 50 && !B.rec; i++) await sleep(5); $e('#play').click(); await sleep(20);
    ok(!B.rec && B.takes.length === 2 && $e('#takes').querySelectorAll('.take').length === 2 && /Take 2/.test($e('#takes .take b').textContent), 'stopping the track stops the recording, newest first');
    $e('#takes [data-delt="1"]').click(); ok(B.takes.length === 1 && B.takes[0].n === 2, 'delete a take');
    ok(!/fetch|XMLHttpRequest|sendBeacon/.test(fs.readFileSync(FILE, 'utf8').match(/\/\* record and play back[\s\S]*?\/\* install/)[0]), 'recording code never uploads');
    ok(e.errs.length === 0 && e.audio.log.errors.length === 0, 'record errors ' + e.errs.join('|')); e.win.close();
    const w = load({ file: FILE, mic: true, recorder: { types: ['audio/webm;codecs=opus'] } }); w.win.document.querySelector('#recb').click(); await sleep(30); w.win.document.querySelector('#recb').click(); await sleep(20);
    ok(w.win.document.querySelector('#takes a[download]').getAttribute('download') === 'jam-room-take-1.webm', 'webm download name'); w.win.close();
    const saves = []; const cl = load({ file: FILE, mic: true, recorder: { types: ['audio/mp4'] }, claude: { use: n => Promise.resolve(n === 'downloads' ? { save: r => (saves.push(r), Promise.resolve({ status: 'saved' })) } : null) } });
    await sleep(10); cl.win.document.querySelector('#recb').click(); await sleep(30); cl.win.document.querySelector('#recb').click(); await sleep(20);
    cl.win.document.querySelector('#takes a[download]').click(); await sleep(10);
    ok(saves.length === 1 && saves[0].filename === 'jam-room-take-1.m4a' && saves[0].data instanceof cl.win.Blob, 'download goes through the app viewer when offered'); cl.win.close();
    const no = load({ file: FILE, mic: true }); no.win.document.querySelector('#recb').click(); await sleep(20);
    ok(!no.win.BT.rec && /Recording does not work/.test(no.win.document.querySelector('#toast').textContent) && no.errs.length === 0, 'no recorder in this browser'); no.win.close();
    const mf = load({ file: FILE, micFail: true, recorder: {} }); mf.win.document.querySelector('#recb').click(); await sleep(20);
    ok(!mf.win.BT.rec && /microphone is not available/.test(mf.win.document.querySelector('#toast').textContent) && mf.errs.length === 0, 'mic refused'); mf.win.close(); }

  // I. Install and offline
  { const html = fs.readFileSync(FILE, 'utf8');
    ok(/<link rel="manifest" href="manifest.webmanifest">/.test(html) && /apple-touch-icon" href="icons\/icon-180.png"/.test(html), 'manifest and touch icon linked');
    const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
    ok(man.short_name === 'Jam Room' && man.display === 'standalone' && man.start_url === './', 'manifest fields');
    for (const ic of man.icons.concat([{ src: 'icons/icon-180.png', sizes: '180x180' }])) { const b = fs.readFileSync(path.join(ROOT, ic.src)); const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
      ok(b.slice(1, 4).toString() === 'PNG' && `${w}x${h}` === ic.sizes, 'icon ' + ic.src + ' ' + w); }
    ok(man.icons.some(i => i.purpose === 'maskable'), 'maskable icon');
    // run the service worker against a fake cache and network
    const src = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), H = {}, store = new Map(); let net = true; const fetched = [];
    const caches = { open: async () => ({ addAll: async fs2 => { for (const f of fs2) { ok(f === './' || fs.existsSync(path.join(ROOT, f)), 'precached file exists ' + f); store.set(f, 'R:' + f); } }, put: async (k, v) => store.set(typeof k === 'string' ? k : new URL(k.url).pathname.slice(1), v) }),
      keys: async () => ['old-cache', 'jam-room-v1'], delete: async k => (H.deleted = k, true), match: async r => store.get(typeof r === 'string' ? r : new URL(r.url).pathname.slice(1)) };
    const self = { addEventListener: (n, f) => H[n] = f, skipWaiting: () => {}, clients: { claim: () => {} } };
    const fetchF = async r => { fetched.push(r.url || r); if (!net) throw new Error('offline'); return { ok: true, type: 'basic', clone() { return this; }, tag: 'net' }; };
    new Function('self', 'caches', 'fetch', 'location', src)(self, caches, fetchF, { origin: 'https://aneeshkp.github.io' });
    let w; H.install({ waitUntil: p => w = p }); await w; ok(store.size === 101 && store.has('samples/kit/kick.mp3') && store.has('index.html'), 'install caches the app and samples ' + store.size);
    H.activate({ waitUntil: p => w = p }); await w; ok(H.deleted === 'old-cache', 'old caches removed');
    const ev = (url, mode) => { let res; H.fetch({ request: { url, method: 'GET', mode }, respondWith: p => res = p }); return res; };
    net = false; ok(await ev('https://aneeshkp.github.io/Backtrack/', 'navigate') === 'R:index.html', 'offline page from cache');
    ok(await ev('https://aneeshkp.github.io/samples/kit/kick.mp3') === 'R:samples/kit/kick.mp3', 'offline sample from cache');
    net = true; const pg = await ev('https://aneeshkp.github.io/Backtrack/', 'navigate'); ok(pg.tag === 'net', 'online page from the network');
    ok(ev('https://example.com/x.js') === undefined, 'other sites pass through');
    ok(/serviceWorker\.register\('sw\.js'\)/.test(html), 'registers the service worker');
  }

  ok(errs.length === 0, 'page errors ' + errs.join(' | '));
  console.log(J({ checks, fails })); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack); process.exit(2); });
