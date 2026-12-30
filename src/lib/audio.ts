let ctx: AudioContext | undefined;

/** Call from a tap so mobile browsers allow sound later. */
export function unlockAudio() {
  try { ctx ??= new AudioContext(); void ctx.resume(); } catch { /* no audio */ }
}
function tone(freq: number, at: number, len: number) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.18, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + len);
}
export const checkSound = () => { unlockAudio(); tone(880, 0, 0.09); tone(1320, 0.07, 0.12); };
export const chime = () => { [660, 880, 1175].forEach((f, i) => tone(f, i * 0.18, 0.35)); navigator.vibrate?.([120, 60, 120]); };
