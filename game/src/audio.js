// Procedural WebAudio: paper, fire and ink. No audio files —
// every sound is synthesized on the first user gesture.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
    startFireLoop();
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(g); g.connect(master);
  osc.start(); osc.stop(ctx.currentTime + dur);
}

function noise(dur, gain = 0.15, filterFreq = 1200) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start();
}

function startFireLoop() {
  // low crackling bed: filtered noise with slow random swells
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 2.4 + (Math.random() < 0.0006 ? (Math.random() - 0.5) * 0.9 : 0);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.16;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start();
}

export const sfx = {
  playCard: () => { noise(0.14, 0.12, 2400); tone(520, 0.12, 'triangle', 0.1, 760); },
  hit: () => { noise(0.16, 0.22, 700); tone(140, 0.18, 'sawtooth', 0.12, 70); },
  block: () => tone(340, 0.14, 'triangle', 0.14, 260),
  burn: () => noise(0.3, 0.16, 900),
  draw: () => noise(0.1, 0.07, 3200),
  gold: () => { tone(1180, 0.1, 'sine', 0.1); setTimeout(() => tone(1560, 0.14, 'sine', 0.1), 60); },
  heal: () => tone(660, 0.3, 'sine', 0.12, 880),
  hurt: () => tone(220, 0.22, 'sawtooth', 0.14, 110),
  turn: () => tone(440, 0.1, 'triangle', 0.08),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.14), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'triangle', 0.13), i * 160)),
  click: () => tone(700, 0.06, 'triangle', 0.07),
};
