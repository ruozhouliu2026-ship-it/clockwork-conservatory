// Tiny WebAudio bleeps, generated locally. No audio files, no network.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.12, type = 'sine', gain = 0.06, when = 0, slide = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const sfx = {
  get muted() { return muted; },
  toggleMute() { muted = !muted; return muted; },
  click() { tone(660, 0.07, 'triangle', 0.04); },
  step() { tone(180, 0.05, 'sine', 0.015); },
  pickup() { tone(523, 0.12, 'triangle', 0.06); tone(784, 0.16, 'triangle', 0.06, 0.09); },
  unlock() { tone(392, 0.1, 'square', 0.03); tone(587, 0.18, 'triangle', 0.06, 0.1); },
  valve() { tone(140, 0.5, 'sawtooth', 0.025, 0, 220); },
  steam() { tone(900, 0.7, 'sine', 0.02, 0, -500); tone(1200, 0.6, 'sine', 0.015, 0.15, -700); },
  chime() { [659, 880, 1108, 1318].forEach((f, i) => tone(f, 0.35, 'sine', 0.05, i * 0.13)); },
  hoot() { tone(340, 0.18, 'sine', 0.05, 0, -60); tone(300, 0.25, 'sine', 0.05, 0.22, -50); },
  deny() { tone(220, 0.16, 'triangle', 0.045, 0, -60); },
};
