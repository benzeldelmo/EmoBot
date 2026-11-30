// Mood controller: app events in, one resolved {mood, action, seq} out. Pure, so it's unit-tested.
// Priority: a one-shot reaction beats sleep, which beats the sustained mood. A new one-shot replaces
// the old one (never queues), so event spam can't pile up animations.
import { ACTIONS } from './model.js';

export const SLEEP_MS = 60000;
const DEFAULT_SHOT_MS = 900;

export const initialState = now => ({ sustained: 'neutral', oneShot: null, lastActive: now, asleep: false, seq: 0 });

// type -> { shot?: [mood, action|null], sustain?: mood }
const EVENTS = {
  'algorithm-picked': { shot: ['curious', 'point-right'] },
  'process-added': { shot: ['happy', 'bounce'] },
  'process-removed': { shot: ['surprised', null] },
  'process-limit': { shot: ['worried', null] },
  'invalid-input': { shot: ['worried', 'point-down'], sustain: 'worried' },
  'input-valid': { sustain: 'neutral' },
  'run-start': { sustain: 'loading' },
  'run-done': { shot: ['celebrating', 'celebrate'], sustain: 'neutral' },
  'run-error': { shot: ['worried', null], sustain: 'sad' },
  'idle-gap-seen': { shot: ['focused', 'point-left'] },
  'compare-shown': { shot: ['happy', 'present'] },
  'chat-sent': { sustain: 'thinking' },
  'chat-typing': { sustain: 'talking' },
  'chat-done': { shot: ['happy', null], sustain: 'neutral' },
  'chat-failed': { shot: ['worried', null], sustain: 'neutral' },
  'chat-unclear': { shot: ['confused', null], sustain: 'neutral' },
  poke: { shot: ['happy', 'bounce'] },
  'double-poke': { shot: ['celebrating', 'celebrate'] },
  hover: { shot: ['curious', null] },
  activity: {},
};

const shot = (state, mood, action, now) => ({
  ...state,
  oneShot: { mood, action, until: now + (ACTIONS[action]?.ms ?? DEFAULT_SHOT_MS) },
  seq: state.seq + 1,
});

export function reduce(state, event, now) {
  const rule = EVENTS[event?.type];
  if (!rule) return state;
  let s = { ...state, lastActive: now };
  if (s.asleep) s = shot({ ...s, asleep: false }, 'neutral', 'wake', now);
  if (rule.sustain) s.sustained = rule.sustain;
  if (rule.shot) s = shot(s, rule.shot[0], rule.shot[1], now);
  return s;
}

export function tick(state, now) {
  let s = state;
  if (s.oneShot && now >= s.oneShot.until) s = { ...s, oneShot: null };
  if (!s.asleep && now - s.lastActive >= SLEEP_MS) s = { ...s, asleep: true };
  return s;
}

export function view(state) {
  if (state.oneShot) return { mood: state.oneShot.mood, action: state.oneShot.action, seq: state.seq };
  if (state.asleep) return { mood: 'sleepy', action: 'sleep', seq: state.seq };
  return { mood: state.sustained, action: null, seq: state.seq };
}
