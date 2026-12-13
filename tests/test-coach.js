const { load } = require('./harness');
const pc = n => ((n % 12) + 12) % 12;
let fails = [], checks = 0;
const ok = (c, m) => { checks++; if (!c) fails.push(m); };

// A. Pitch detection on synthetic guitar-like tones
function tone(midi, sr, opts = {}) {
  const f = 440 * 2 ** ((midi - 69) / 12), b = new Float32Array(2048);
  const amps = opts.amps || [1, .6, .45, .3, .25, .18, .12, .08];
  for (let i = 0; i < 2048; i++) {
    const t = (i + (opts.off || 0)) / sr; let v = 0;
    amps.forEach((a, h) => { const fh = f * (h + 1) * (1 + 0.0004 * (h + 1) ** 2); v += a * Math.sin(2 * Math.PI * fh * t + h); });
    b[i] = (opts.amp ?? .2) * v * Math.exp(-t * 2) + (Math.random() - .5) * (opts.noise ?? .01);
  }
  return b;
}
const { win } = load();
const BT = win.BT;
let det = 0, detOk = 0;
for (const sr of [44100, 48000]) for (let m = 40; m <= 86; m++) for (const variant of [{}, { amps: [.25, 1, .6, .4, .3, .2] }, { amp: .03 }, { noise: .05 }]) {
  const f = BT.detect(tone(m, sr, variant), sr); det++;
  const got = f > 0 ? Math.round(69 + 12 * Math.log2(f / 440)) : null;
  if (got === m) detOk++; else fails.push(`detect midi ${m} sr ${sr} ${JSON.stringify(variant)} -> ${got}`);
}
ok(BT.detect(new Float32Array(2048), 48000) === -1, 'silence should give no pitch');
let noiseHits = 0; for (let k = 0; k < 50; k++) { const b = new Float32Array(2048).map(() => (Math.random() - .5) * .3); if (BT.detect(b, 48000) > 0) noiseHits++; }
ok(noiseHits <= 5, `noise read as pitch ${noiseHits}/50`);

// B. Timing judgement math
ok(Math.abs(BT.nearestErr(1.03, [0, .5, 1, 1.5]) - .03) < 1e-9, 'nearestErr late');
ok(Math.abs(BT.nearestErr(1.46, [0, .5, 1, 1.5]) + .04) < 1e-9, 'nearestErr early');
win.close();

// C. End-to-end coach with a fake microphone playing scripted notes in real time
function scenario(label, { notes, offset, expectNope, expectWhy, seconds = 11, genre = 'blues', scale = 'blues', bpm = 92 }) {
  return new Promise(res => {
    const T0 = performance.now(), clock = { now: 1 };
    const played = [], seen = new Set();
    let BTr, startedAt = null;
    const env = load({
      mic: true, clock,
      signal(b, ctx) {
        const now = clock.now, sr = ctx.sampleRate, g = BTr.grid;
        if (BTr && startedAt != null) for (let gi = 0; gi < g.length; gi++) {
          const gt = g[gi]; const key = gt.toFixed(4);
          if (seen.has(key)) continue; seen.add(key);
          // skip count-in bar; play on every other eighth note (quarters)
          if (gt < startedAt + 0.1 + (60 / BTr.st.bpm) * 4 - 0.01) continue;
          if (Math.round((gt - startedAt - .1) / (30 / BTr.st.bpm)) % 2) continue;
          played.push({ t: gt + offset, m: notes[played.length % notes.length] });
        }
        for (let i = 0; i < 2048; i++) {
          const ts = now - (2047 - i) / sr; let v = 0;
          for (const p of played) { const dt = ts - p.t; if (dt < 0 || dt > 1.5) continue; const f = 440 * 2 ** ((p.m - 69) / 12); v += .25 * Math.exp(-dt / .45) * (Math.sin(2 * Math.PI * f * dt) + .5 * Math.sin(4 * Math.PI * f * dt + 1) + .3 * Math.sin(6 * Math.PI * f * dt + 2)); }
          b[i] = v;
        }
      },
    });
    const { win, errs, audio } = env; BTr = win.BT;
    const d = win.document, $ = s => d.querySelector(s);
    const tk = setInterval(() => { clock.now = 1 + (performance.now() - T0) / 1000; }, 2);
    Object.assign(BTr.st, { genre, key: 9, minor: true, scale, meter: '4/4', bpm, auto: true, tol: 'relaxed', count: true });
    BTr.refresh();
    let goodMarks = 0, badMarks = 0, nopeSeen = false, whyText = '', demoSeen = false, restarted = false, timerMoved = false;
    (async () => {
      $('#micb').click();
      await new Promise(r => setTimeout(r, 100));
      ok($('#micb').classList.contains('on'), label + ': mic did not turn on: ' + $('#liveMsg').textContent);
      startedAt = clock.now; $('#play').click();
      const samp = setInterval(() => {
        const c = $('#liveNote').className; if (c === 'ok') goodMarks++; if (c === 'bad') badMarks++;
        if (!$('#nope').hidden) { nopeSeen = true; whyText = $('#nopeWhy').textContent; }
        if (($('#livel') || {}).innerHTML?.includes('#7cc4ff')) demoSeen = true;
        if (nopeSeen && demoSeen && $('#play').classList.contains('on')) restarted = true;
        if ($('#tmk').style.opacity === '1') timerMoved = true;
      }, 30);
      setTimeout(() => {
        clearInterval(samp); clearInterval(tk);
        ok(errs.length === 0, label + ': script errors ' + errs.join('|'));
        ok(audio.log.errors.length === 0, label + ': audio errors ' + audio.log.errors.slice(0, 3).join('|'));
        ok(timerMoved, label + ': timing marker never moved');
        if (expectNope) {
          ok(nopeSeen, label + ': expected Nope');
          ok(win.speechSynthesis.spoken.includes('Nope'), label + ': Nope was not spoken');
          ok(!expectWhy || expectWhy.test(whyText), label + `: reason "${whyText}"`);
          ok(demoSeen, label + ': demo lick never lit the fretboard');
          ok(restarted, label + ': track did not restart after the demo');
        } else {
          ok(!nopeSeen, label + `: unexpected Nope "${whyText}"`);
          ok(goodMarks > 0 && badMarks === 0, label + `: marks good ${goodMarks} bad ${badMarks}`);
          ok($('#play').classList.contains('on'), label + ': track stopped');
        }
        console.log(JSON.stringify({ label, notesPlayed: played.length, nopeSeen, whyText, demoSeen, restarted, goodMarks, badMarks }));
        win.close(); res();
      }, seconds * 1000 + (expectNope ? 9000 : 0));
    })();
  });
}

(async () => {
  const inScale = [57, 60, 62, 64, 67, 69, 72, 64]; // A C D E G A C E
  await scenario('in time, in scale', { notes: inScale, offset: 0, expectNope: false });
  await scenario('wrong notes', { notes: [58, 66, 58, 66], offset: 0, expectNope: true, expectWhy: /outside/ });
  await scenario('late', { notes: inScale, offset: 0.12, expectNope: true, expectWhy: /behind/ });
  await scenario('early', { notes: inScale, offset: -0.1, expectNope: true, expectWhy: /ahead/, genre: 'rock', scale: 'mpent', bpm: 120 });
  await scenario('in time, rock 120', { notes: inScale, offset: 0, expectNope: false, genre: 'rock', scale: 'mpent', bpm: 120 });
  console.log(JSON.stringify({ detections: det, detectionsCorrect: detOk, checks, fails: fails.length }));
  console.log(fails.slice(0, 30).join('\n'));
  process.exit(0);
})();
