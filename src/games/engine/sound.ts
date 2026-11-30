// Tiny Web Audio sound kit: no audio files needed.
const KEY = "braingym-muted";
let muted =
  typeof localStorage !== "undefined" && localStorage.getItem(KEY) === "1";
const listeners = new Set<() => void>();

export const getMuted = () => muted;
export function subscribeMuted(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function setMuted(value: boolean) {
  muted = value;
  localStorage.setItem(KEY, value ? "1" : "0");
  listeners.forEach((l) => l());
}

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  delay: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.12,
) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

// C-major pentatonic: any order of notes sounds pleasant.
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

export const sfx = {
  note: (i: number) => tone(NOTES[i % NOTES.length], 0, 0.3, "triangle", 0.13),
  flip: () => tone(700, 0, 0.07, "triangle", 0.05),
  good: () => {
    tone(880, 0, 0.12);
    tone(1318.51, 0.08, 0.22);
  },
  bad: () => tone(180, 0, 0.2, "square", 0.035),
  tick: () => tone(1046.5, 0, 0.05, "sine", 0.04),
  win: () =>
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, i * 0.12, 0.35, "triangle", 0.12),
    ),
};
