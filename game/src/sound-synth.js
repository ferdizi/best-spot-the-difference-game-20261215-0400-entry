// Sound synth: tiny WebAudio chimes, no audio files. A bright two-note
// sparkle on a find, a low buzz on a mistake, a soft harp on a win.

let audioContext = null;

function ensureContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(freq, startOffset, duration, type, volume) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + startOffset;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function playFindChime(combo) {
  const base = 660 + Math.min(combo, 6) * 60;
  tone(base, 0, 0.22, "sine", 0.22);
  tone(base * 1.5, 0.09, 0.3, "sine", 0.2);
  tone(base * 2, 0.18, 0.34, "triangle", 0.14);
}

export function playMistakeBuzz() {
  tone(150, 0, 0.24, "sawtooth", 0.12);
  tone(112, 0.05, 0.28, "sawtooth", 0.1);
}

export function playHintPing() {
  tone(1046, 0, 0.35, "sine", 0.16);
  tone(1568, 0.14, 0.4, "sine", 0.12);
}

export function playWinFanfare() {
  [523, 659, 784, 1046, 784, 1046].forEach((freq, i) => {
    tone(freq, i * 0.13, 0.42, "triangle", 0.2);
  });
}

export function playClickTick() {
  tone(880, 0, 0.08, "triangle", 0.1);
}
