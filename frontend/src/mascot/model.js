// EmoBot mascot model: colours, expressions, actions and the pure maths behind gaze and blinking.
// Rendering lives in Mascot.jsx; this file has no React so it can be unit-tested with node --test.

// body = main shell, rim = lighter face ring, trim = exact Google colour (lower band), foot = feet.
export const COLORS = {
  blue: { body: '#A8C7FA', rim: '#D2E3FC', trim: '#4285F4', foot: '#3367D6' },
  red: { body: '#F6AEA9', rim: '#FAD2CF', trim: '#EA4335', foot: '#C5221F' },
  yellow: { body: '#FDE293', rim: '#FEEFC3', trim: '#FBBC05', foot: '#E8A600' },
  green: { body: '#A8DAB5', rim: '#CEEAD6', trim: '#34A853', foot: '#188038' },
};

export const VARIANTS = ['full', 'head', 'compact', 'icon'];

export const EYE_SHAPES = ['pill', 'arc-up', 'arc-down', 'half', 'wide', 'dot', 'closed', 'squint'];

// mouth: null | smile | open | o | flat | wavy | frown | small | talk
// fx: null | zzz | sweat | sparkle | question | exclaim | dots
export const EXPRESSIONS = {
  neutral: { eyes: 'pill', mouth: null, fx: null, tilt: 0 },
  happy: { eyes: 'arc-up', mouth: 'smile', fx: null, tilt: 0 },
  thinking: { eyes: 'half', mouth: 'flat', fx: 'dots', tilt: -6 },
  focused: { eyes: 'squint', mouth: 'flat', fx: null, tilt: 0 },
  confused: { eyes: 'pill', mouth: 'wavy', fx: 'question', tilt: 8 },
  worried: { eyes: 'wide', mouth: 'wavy', fx: 'sweat', tilt: -3 },
  excited: { eyes: 'wide', mouth: 'open', fx: 'sparkle', tilt: 0 },
  celebrating: { eyes: 'arc-up', mouth: 'open', fx: 'sparkle', tilt: 0 },
  sleepy: { eyes: 'half', mouth: null, fx: 'zzz', tilt: 4 },
  surprised: { eyes: 'wide', mouth: 'o', fx: 'exclaim', tilt: 0 },
  sad: { eyes: 'arc-down', mouth: 'frown', fx: null, tilt: -2 },
  frustrated: { eyes: 'squint', mouth: 'frown', fx: null, tilt: 0 },
  curious: { eyes: 'pill', mouth: 'small', fx: null, tilt: 7 },
  talking: { eyes: 'pill', mouth: 'talk', fx: null, tilt: 0 },
  loading: { eyes: 'dot', mouth: null, fx: 'dots', tilt: 0 },
};

// arms: which arm pose to show while the action plays (null = arms hidden).
export const ACTIONS = {
  wave: { ms: 1200, arms: 'wave' },
  walk: { ms: 1600, arms: null },
  jump: { ms: 700, arms: 'up' },
  bounce: { ms: 600, arms: null },
  'point-left': { ms: 1400, arms: 'point-left' },
  'point-right': { ms: 1400, arms: 'point-right' },
  'point-up': { ms: 1400, arms: 'point-up' },
  'point-down': { ms: 1400, arms: 'point-down' },
  peek: { ms: 1800, arms: null },
  sit: { ms: 1500, arms: null },
  sleep: { ms: 2000, arms: null },
  wake: { ms: 900, arms: 'up' },
  present: { ms: 1600, arms: 'present' },
  celebrate: { ms: 1500, arms: 'up' },
};

// Pupil offset toward the pointer, clamped to maxTravel. No pointer (touch ended) = look straight ahead.
export function gazeTarget(eye, pointer, maxTravel) {
  if (!pointer) return { dx: 0, dy: 0 };
  const vx = pointer.x - eye.x;
  const vy = pointer.y - eye.y;
  const len = Math.hypot(vx, vy);
  if (len === 0) return { dx: 0, dy: 0 };
  const k = Math.min(len, maxTravel) / len;
  return { dx: vx * k, dy: vy * k };
}

// Small head lean toward the pointer's side, never more than maxDeg.
export function headTilt(eye, pointer, maxDeg = 6) {
  if (!pointer) return 0;
  return maxDeg * Math.tanh((pointer.x - eye.x) / 300);
}

// Next blink in 2–6 s; about one in seven is a double blink. Returns one delay, never a backlog.
export function nextBlinkDelay(rand = Math.random) {
  return { delay: 2000 + rand() * 4000, double: rand() < 0.15 };
}
