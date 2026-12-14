// Loads Backtrack's index.html in jsdom with a validating Web Audio mock.
const fs = require('fs');
const { JSDOM } = require('jsdom');

function makeAudio(win, opts = {}) {
  const log = { oscs: [], errors: [], sources: 0, smp: [] };
  const clock = opts.clock || { now: 0 };
  const chk = (ok, msg) => { if (!ok) { log.errors.push(msg + ' @' + new Error().stack.split('\n')[3]); } };
  const fin = (...a) => a.every(Number.isFinite);
  class Param {
    constructor(v) { this._v = v; this.ev = []; }
    get value() { return this._v; }
    set value(v) { chk(Number.isFinite(v), `param value ${v}`); this._v = v; }
    setValueAtTime(v, t) { chk(fin(v, t) && t >= 0, `setValueAtTime ${v} ${t}`); this.ev.push(['set', v, t]); return this; }
    linearRampToValueAtTime(v, t) { chk(fin(v, t) && t >= 0, `linRamp ${v} ${t}`); this.ev.push(['lin', v, t]); return this; }
    exponentialRampToValueAtTime(v, t) { chk(fin(v, t) && v > 0 && t >= 0, `expRamp ${v} ${t}`); this.ev.push(['exp', v, t]); return this; }
    setTargetAtTime(v, t, tc) { chk(fin(v, t, tc) && tc > 0 && t >= 0, `setTarget ${v} ${t} ${tc}`); this.ev.push(['tgt', v, t, tc]); return this; }
    cancelScheduledValues() { return this; }
  }
  class Node {
    constructor(ctx, kind) { this.ctx = ctx; this.kind = kind; this.outs = []; }
    connect(d) { chk(d && (d instanceof Node || d.kind), 'connect to non-node ' + this.kind); this.outs.push(d); return d; }
    disconnect() { this.outs = []; }
  }
  class Ctx {
    constructor() { this.sampleRate = opts.sr || 48000; this.state = 'running'; this.baseLatency = 0.005; this.outputLatency = 0; this.destination = new Node(this, 'dest'); }
    get currentTime() { return clock.now; }
    resume() { return Promise.resolve(); }
    createGain() { const n = new Node(this, 'gain'); n.gain = new Param(1); return n; }
    createOscillator() {
      const n = new Node(this, 'osc'); n.type = 'sine'; n.frequency = new Param(440); n.detune = new Param(0);
      n.start = t => { chk(fin(t) && t >= 0, 'osc start ' + t); n.t0 = t; const stack = new Error().stack; const fn = (stack.split('\n').slice(2).map(l => (l.match(/at (\w+)/) || [])[1]).find(f => ['keys', 'dist', 'pluck', 'bass', 'tone', 'kick'].includes(f))) || '?'; log.oscs.push({ n, fn, t }); };
      n.stop = t => { chk(fin(t) && t >= (n.t0 ?? 0), 'osc stop ' + t); };
      return n;
    }
    createBiquadFilter() { const n = new Node(this, 'filt'); n.type = 'lowpass'; n.frequency = new Param(350); n.Q = new Param(1); n.gain = new Param(0); return n; }
    createWaveShaper() { const n = new Node(this, 'shaper'); n.curve = null; return n; }
    createDynamicsCompressor() { const n = new Node(this, 'comp'); for (const k of ['threshold', 'ratio', 'attack', 'release', 'knee']) n[k] = new Param(0); return n; }
    createBuffer(ch, len, sr) { const d = new Float32Array(len); return { getChannelData: () => d, length: len, sampleRate: sr, duration: len / sr }; }
    createBufferSource() { const n = new Node(this, 'src'); n.playbackRate = new Param(1); n.start = (t, o) => { chk(fin(t) && t >= 0, 'src start ' + t); log.sources++; if (n.buffer && n.buffer.tag) { log.smp.push({ tag: n.buffer.tag, t, n }); n.t0 = t; } }; n.stop = t => chk(fin(t) && t >= (n.t0 ?? 0), 'src stop ' + t); return n; }
    createMediaStreamDestination() { const n = new Node(this, 'mdest'); n.stream = { id: 'mix' }; log.mdest = n; return n; }
    decodeAudioData(b) { return Promise.resolve(this.createBuffer(1, 100, 48000)); }
    createAnalyser() { const n = new Node(this, 'analyser'); n.fftSize = 2048; n.getFloatTimeDomainData = b => (opts.signal ? opts.signal(b, this) : b.fill(0)); return n; }
    createMediaStreamSource() { return new Node(this, 'micsrc'); }
  }
  win.AudioContext = Ctx;
  return { log, clock, Ctx };
}

function load(opts = {}) {
  const html = fs.readFileSync(opts.file || require('path').join(__dirname, '..', 'index.html'), 'utf8');
  let audio;
  const errs = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/',
    beforeParse(win) {
      audio = makeAudio(win, opts);
      win.addEventListener('error', e => errs.push(String(e.error && e.error.stack || e.message)));
      win.SpeechSynthesisUtterance = function (t) { this.text = t; };
      win.speechSynthesis = { spoken: [], speak(u) { this.spoken.push(u.text); }, cancel() {} };
      win.navigator.audioSession = { type: 'auto', history: [] };
      { const as = win.navigator.audioSession; let t = 'auto'; Object.defineProperty(as, 'type', { get: () => t, set: v => { t = v; as.history.push(v); } }); }
      if (opts.micFail) Object.defineProperty(win.navigator, 'mediaDevices', { value: { getUserMedia: async () => { throw new win.DOMException('Permission denied', 'NotAllowedError'); } } });
      if (opts.mic) Object.defineProperty(win.navigator, 'mediaDevices', { value: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
      win.HTMLElement.prototype.scrollTo = function () {};
      if (opts.recorder) {
        win.MediaRecorder = class { constructor(stream, o) { this.stream = stream; this.mimeType = (o && o.mimeType) || 'audio/webm'; this.state = 'inactive'; opts.recorder.made = (opts.recorder.made || 0) + 1; opts.recorder.last = this; }
          static isTypeSupported(t) { return (opts.recorder.types || ['audio/mp4']).includes(t); }
          start() { this.state = 'recording'; }
          stop() { this.state = 'inactive'; this.ondataavailable && this.ondataavailable({ data: new win.Blob(['abc'], { type: this.mimeType }) }); setTimeout(() => this.onstop && this.onstop(), 0); } };
        win.URL.createObjectURL = b => 'blob:take-' + (opts.recorder.urls = (opts.recorder.urls || 0) + 1);
        win.URL.revokeObjectURL = () => {};
      }
      if (opts.fetch) win.fetch = opts.fetch;
      if (opts.claude) win.claude = opts.claude;
      if (opts.storage) for (const [k, v] of Object.entries(opts.storage)) win.localStorage.setItem(k, v);
    },
  });
  return { dom, win: dom.window, audio, errs };
}
module.exports = { load };
