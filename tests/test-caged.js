// Heading and CAGED shapes: every shape is a real chord shape in the right place, and the view works.
const { load } = require('./harness');
let fails = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 30) console.log('FAIL', m); } };
(() => {
  const { win, errs } = load(); const BT = win.BT;
  const $ = s => win.document.querySelector(s), pc = n => ((n % 12) + 12) % 12, J = JSON.stringify;
  ok(win.document.title === "Aneesh Puttur's Jam Room", 'page title ' + win.document.title);
  ok($('h1 b').textContent === "Aneesh Puttur's Jam Room" && /Guitar backing track helper/.test($('h1').textContent), 'heading ' + $('h1').textContent);
  let n = 0;
  for (let r = 0; r < 12; r++) for (const q of ['maj', 'min', '7', 'm7', 'maj7', 'sus4', 'dim', '5']) {
    const ch = { r, q }, sh = BT.cagedShapes(ch), mi = BT.triadQ(ch).includes(3), tones = (mi ? [0, 3, 7] : [0, 4, 7]).map(i => pc(r + i));
    ok(new Set(sh.map(s => s.n)).size === 5, `all five shapes ${r} ${q}: ${sh.map(s => s.n)}`);
    for (let i = 1; i < sh.length; i++) ok(sh[i].lo >= sh[i - 1].lo, 'sorted along the neck');
    for (const s of sh) {
      n++; const played = s.fr.map((f, i) => f == null ? null : BT.OPEN[i] + f).filter(x => x != null), pcs = played.map(pc);
      ok(s.fr.every(f => f == null || (f >= 0 && f <= 15)), `fret range ${r} ${q} ${s.n} ${s.fr}`);
      ok(pcs.every(x => tones.includes(x)) && tones.every(x => pcs.includes(x)), `${s.n} shape notes ${r} ${q} ${s.fr}`);
      ok(pc(Math.min(...played)) === r, `${s.n} shape has the root lowest ${r} ${q} ${s.fr}`);
      ok(s.hi - s.lo <= 3, `${s.n} shape span ${s.fr}`);
    }
    // the five shapes cover the neck: consecutive shapes overlap or touch
    const first = sh.slice(0, 5); for (let i = 1; i < first.length; i++) ok(first[i].lo <= first[i - 1].hi + 1, `shapes link up ${r} ${q} ${first[i - 1].n}${first[i].n}`);
    // after E shape comes D, then C, and so on (the CAGED order wraps)
    const ord = 'CAGED'; for (let i = 1; i < first.length; i++) ok(ord[(ord.indexOf(first[i - 1].n) + 1) % 5] === first[i].n, `CAGED order ${r} ${q} ${first.map(s => s.n).join('')}`);
  }
  // known shapes: C major is the open C chord, A major's E shape is the 5th-fret barre
  ok(J(BT.cagedShapes({ r: 0, q: 'maj' }).find(s => s.n === 'C').fr) === J([null, 3, 2, 0, 1, 0]), 'C shape of C');
  ok(J(BT.cagedShapes({ r: 9, q: 'maj' }).find(s => s.n === 'E').fr) === J([5, 7, 7, 6, 5, 5]), 'E shape of A');
  ok(J(BT.cagedShapes({ r: 9, q: 'min' }).find(s => s.n === 'E').fr) === J([5, 7, 7, 5, 5, 5]), 'E shape of Am');
  // UI
  $('#v-caged').click();
  ok($('#v-caged').getAttribute('aria-pressed') === 'true' && !$('#cages').hidden && $('#sets').hidden && $('#scales').hidden, 'CAGED view chips');
  ok(/^CAGED shapes of /.test($('#soloT').textContent), 'CAGED title ' + $('#soloT').textContent);
  const boxes = () => [...$('#fb').querySelectorAll('rect[rx="10"]')];
  ok(boxes().length >= 5, 'five boxes drawn: ' + boxes().length);
  ok([...$('#fb').querySelectorAll('text')].some(t => t.textContent === 'R'), 'roots marked');
  for (let i = 0; i < 6; i++) { $('#cg-' + i).click(); const b = $('#cg-' + i); ok(b.getAttribute('aria-pressed') === 'true', 'shape chip ' + b.textContent);
    if (b.textContent !== 'All') ok(boxes().filter(r => r.parentNode.getAttribute('opacity') === '1').length >= 1 && boxes().filter(r => r.parentNode.getAttribute('opacity') === '1').every(r => r.nextSibling.textContent === b.textContent), 'only the chosen shape is bright ' + b.textContent); }
  $('#cg-0').click();
  // the title follows the chord while playing a song
  const sel = $('#preset'); sel.value = 'scom'; sel.dispatchEvent(new win.Event('change'));
  ok($('#soloT').textContent === 'CAGED shapes of ' + BT.prog()[0].name, 'title follows the song chord: ' + $('#soloT').textContent);
  $('#v-scale').click(); ok(!$('#scales').hidden && $('#cages').hidden, 'back to scale view');
  ok(errs.length === 0, 'page errors ' + errs.join(' | '));
  console.log(JSON.stringify({ shapesChecked: n, checks, fails })); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
