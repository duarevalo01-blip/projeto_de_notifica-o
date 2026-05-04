/** Sons sintéticos (Web Audio) — sem ficheiros externos. */

export const SOUND_LABELS: Record<string, string> = {
  "soft-bell": "Sino suave",
  "digital-ping": "Ping digital",
  "gentle-chime": "Carilhão",
  "urgent-beep": "Alerta",
  "minimal-tick": "Tique mínimo",
};

let audioCtx: AudioContext | null = null;

function ctx(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}

function beep(freq: number, duration: number, type: OscillatorType = "sine", gain = 0.12) {
  const c = ctx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.value = gain;
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + duration);
}

export function playNotificationSound(soundId: string) {
  const c = ctx();
  if (c.state === "suspended") void c.resume();

  switch (soundId) {
    case "soft-bell":
      beep(880, 0.35, "sine", 0.1);
      setTimeout(() => beep(660, 0.4, "sine", 0.08), 120);
      break;
    case "digital-ping":
      beep(1200, 0.08, "square", 0.06);
      setTimeout(() => beep(1800, 0.06, "square", 0.05), 70);
      break;
    case "gentle-chime":
      [523.25, 659.25, 783.99].forEach((f, i) => {
        setTimeout(() => beep(f, 0.45, "triangle", 0.07), i * 160);
      });
      break;
    case "urgent-beep":
      for (let i = 0; i < 4; i++) setTimeout(() => beep(800, 0.12, "sawtooth", 0.09), i * 140);
      break;
    case "minimal-tick":
      beep(2000, 0.03, "sine", 0.04);
      break;
    default:
      beep(600, 0.2);
  }
}
