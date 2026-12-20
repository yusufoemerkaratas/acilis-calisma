import { useSettings } from "../store/settings";

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Short filtered noise burst: sounds like a piece set down on wood. */
function knock(volume: number, freq: number, length: number) {
  const ac = audio();
  if (!ac) return;
  const frames = Math.floor(ac.sampleRate * length);
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / frames, 4);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 1.2;
  const gain = ac.createGain();
  gain.gain.value = volume;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

function tone(freq: number, length: number, volume = 0.08) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + length);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + length);
}

const enabled = () => useSettings.getState().sound;

export const sounds = {
  move() {
    if (enabled()) knock(0.9, 1800, 0.06);
  },
  capture() {
    if (!enabled()) return;
    knock(1, 1200, 0.09);
    setTimeout(() => knock(0.7, 2200, 0.05), 35);
  },
  correct() {
    if (!enabled()) return;
    tone(880, 0.12);
    setTimeout(() => tone(1320, 0.15), 90);
  },
  wrong() {
    if (enabled()) tone(220, 0.25, 0.1);
  },
};

export function playMoveSound(san: string) {
  if (san.includes("x")) sounds.capture();
  else sounds.move();
}
