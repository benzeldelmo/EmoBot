// Per-viewer preferences (theme, sound) and the synthesized click sounds.
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode: keep in memory only */ } };

export function initialTheme() {
  const saved = read('emobot-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  write('emobot-theme', theme);
}

// The four EmoBots a student can pick. Default Blue (the guide).
export const BOTS = ['blue', 'red', 'yellow', 'green'];
export function initialBot() {
  const saved = read('emobot-bot');
  return BOTS.includes(saved) ? saved : 'blue';
}
export function saveBot(bot) {
  if (BOTS.includes(bot)) write('emobot-bot', bot);
}

let muted = read('emobot-muted') === '1';
export const isMuted = () => muted;
export function setMuted(v) { muted = v; write('emobot-muted', v ? '1' : '0'); }

// Web Audio synth: no audio files. The context starts on the first user gesture.
let ctx;
function tone(freq, dur, { type = 'sine', gain = 0.05, to, delay = 0 } = {}) {
  if (muted) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* audio unavailable: stay silent */ }
}

export const sfx = {
  tap: () => tone(520, 0.07, { type: 'triangle', to: 780, gain: 0.04 }),
  toggle: () => tone(880, 0.06, { type: 'sine', to: 660, gain: 0.04 }),
  run: () => { tone(392, 0.1, { gain: 0.04 }); tone(523, 0.1, { gain: 0.04, delay: 0.08 }); },
  success: () => { tone(523, 0.12, { gain: 0.05 }); tone(659, 0.12, { gain: 0.05, delay: 0.1 }); tone(784, 0.22, { gain: 0.05, delay: 0.2 }); },
  error: () => tone(260, 0.2, { type: 'square', to: 180, gain: 0.025 }),
  whoosh: () => tone(300, 0.35, { type: 'sine', to: 900, gain: 0.035 }),
};
