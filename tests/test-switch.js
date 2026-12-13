// Switching from a song or your own chords to any style keeps drums, bass and chords playing,
// and the iPhone audio session goes back to the speaker after the mic is refused or turned off.
const { load } = require('./harness');
let fails = [], checks = 0;
const ok = (c, m) => { checks++; if (!c) fails.push(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  // 1. Every style and time signature plays drums, bass and chords after a song preset or typed chords
  {
    const clock = { now: 0 };
    const { win, audio, errs } = load({ clock });
    const $ = s => win.document.querySelector(s), sel = $('#preset');
    let now = 0;
    const run = async secs => { const end = now + secs; while (now < end) { now += 0.02; clock.now = now; await sleep(1); } };
    const songs = win.BT.SONGS.map(s => s.id); let i = 0;
    for (const from of ['song', 'own chords']) for (const g of Object.keys(win.BT.G)) for (const me of Object.keys(win.BT.METERS)) {
      if (from === 'song') { sel.value = songs[i++ % songs.length]; sel.dispatchEvent(new win.Event('change')); }
      else { $('#chords').value = 'Am G | F E7'; $('#usec').click(); if ($('#play').classList.contains('on')) $('#play').click(); }
      $('#play').click(); await run(0.5);
      $('#g-' + g).click(); $('#me-' + me.replace('/', '-')).click();
      ok(!win.BT.st.custom.on, `${from} -> ${g}: style chords are back`);
      const n0 = audio.log.oscs.length; await run(7);
      const by = {}; for (const o of audio.log.oscs.slice(n0)) by[o.fn] = (by[o.fn] || 0) + 1;
      ok(by.kick || by.tone, `${from} -> ${g} ${me}: no drums ${JSON.stringify(by)}`);
      ok(by.bass > 0, `${from} -> ${g} ${me}: no bass ${JSON.stringify(by)}`);
      ok((by.keys || 0) + (by.dist || 0) + (by.pluck || 0) > 0, `${from} -> ${g} ${me}: no chords ${JSON.stringify(by)}`);
      $('#play').click(); await run(0.3);
    }
    ok(errs.length === 0, 'script errors ' + errs.join('|'));
    ok(audio.log.errors.length === 0, 'audio errors ' + audio.log.errors.slice(0, 3).join('|'));
    win.close();
  }
  // 2. Mic refused (as inside the app page): the speaker session comes back and the band plays
  {
    const clock = { now: 0 };
    const { win, audio, errs } = load({ clock, micFail: true });
    const $ = s => win.document.querySelector(s), as = win.navigator.audioSession;
    $('#micb').click(); await sleep(30);
    ok(as.type === 'playback', 'after a refused mic the session is playback, got ' + as.type + ' ' + as.history.join(','));
    ok(/not available/.test($('#liveMsg').textContent), 'mic refused message');
    $('#play').click(); let now = 0; while (now < 5) { now += .02; clock.now = now; await sleep(1); }
    const by = {}; for (const o of audio.log.oscs) by[o.fn] = (by[o.fn] || 0) + 1;
    ok(by.bass > 0 && (by.keys || by.dist || by.pluck), 'band plays after a refused mic ' + JSON.stringify(by));
    ok(errs.length === 0, 'script errors ' + errs.join('|'));
    win.close();
  }
  // 3. Mic allowed: record mode while listening, back to playback when listening stops; Play never leaves record mode stuck
  {
    const clock = { now: 0 };
    const { win } = load({ clock, mic: true });
    const $ = s => win.document.querySelector(s), as = win.navigator.audioSession;
    $('#micb').click(); await sleep(30); ok(as.type === 'play-and-record', 'listening uses record mode');
    $('#play').click(); ok(as.type === 'play-and-record', 'play while listening keeps record mode');
    $('#play').click(); $('#micb').click(); ok(as.type === 'playback', 'stop listening goes back to playback');
    as.type = 'play-and-record'; $('#play').click(); ok(as.type === 'playback', 'play resets a stuck record mode when not listening');
    $('#play').click(); win.close();
  }
  console.log(JSON.stringify({ checks, fails: fails.length }));
  console.log(fails.slice(0, 20).join('\n'));
  process.exit(0);
})();
