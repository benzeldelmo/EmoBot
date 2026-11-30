import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, reduce, tick, view, SLEEP_MS } from './controller.js';

const mood = s => view(s).mood;
const pick = s => { const v = view(s); return { mood: v.mood, action: v.action }; };

test('starts neutral with no action', () => {
  assert.deepEqual(pick(initialState(0)), { mood: 'neutral', action: null });
});

test('process-added bounces happily, then returns to neutral', () => {
  let s = reduce(initialState(0), { type: 'process-added' }, 0);
  assert.deepEqual(pick(s), { mood: 'happy', action: 'bounce' });
  s = tick(s, 5000);
  assert.deepEqual(pick(s), { mood: 'neutral', action: null });
});

test('chat: thinking, talking while typing, happy when done, then neutral', () => {
  let s = reduce(initialState(0), { type: 'chat-sent' }, 0);
  assert.equal(mood(s), 'thinking');
  s = reduce(s, { type: 'chat-typing' }, 100);
  assert.equal(mood(s), 'talking');
  s = reduce(s, { type: 'chat-done' }, 2000);
  assert.equal(mood(s), 'happy');
  s = tick(s, 10000);
  assert.equal(mood(s), 'neutral');
});

test('event spam keeps one one-shot, never a queue', () => {
  let s = initialState(0);
  for (let t = 0; t < 20; t++) s = reduce(s, { type: 'process-added' }, t);
  assert.equal(mood(s), 'happy');
  assert.ok(s.oneShot && typeof s.oneShot === 'object' && !Array.isArray(s.oneShot));
  for (const v of Object.values(s)) assert.ok(!Array.isArray(v), 'no arrays in state');
  s = tick(s, 19 + 5000);
  assert.equal(mood(s), 'neutral');
});

test('repeated one-shots bump seq so the animation replays', () => {
  const a = reduce(initialState(0), { type: 'process-added' }, 0);
  const b = reduce(a, { type: 'process-added' }, 10);
  assert.notEqual(view(a).seq, view(b).seq);
});

test('sleeps after 60 s idle, measured in real time, and wakes on activity', () => {
  assert.equal(SLEEP_MS, 60000);
  let s = initialState(0);
  assert.equal(tick(s, 59999).asleep, false);
  s = tick(s, 60000);
  assert.equal(s.asleep, true);
  assert.equal(mood(s), 'sleepy');
  s = tick(s, 300000); // tab was hidden for minutes: still one sleeping state
  assert.equal(s.asleep, true);
  s = reduce(s, { type: 'activity' }, 300001);
  assert.equal(s.asleep, false);
  assert.equal(view(s).action, 'wake');
});

test('any real event counts as activity', () => {
  let s = tick(initialState(0), 60000);
  s = reduce(s, { type: 'poke' }, 60001);
  assert.equal(s.asleep, false);
  assert.equal(s.lastActive, 60001);
});

test('one-shot beats sustained, which comes back afterwards', () => {
  let s = reduce(initialState(0), { type: 'run-start' }, 0);
  assert.equal(mood(s), 'loading');
  s = reduce(s, { type: 'poke' }, 10);
  assert.equal(mood(s), 'happy');
  s = tick(s, 5000);
  assert.equal(mood(s), 'loading');
});

test('run-error: worried first, then sad', () => {
  let s = reduce(initialState(0), { type: 'run-error' }, 0);
  assert.equal(mood(s), 'worried');
  s = tick(s, 5000);
  assert.equal(mood(s), 'sad');
});

test('invalid input stays worried until fixed', () => {
  let s = reduce(initialState(0), { type: 'invalid-input' }, 0);
  assert.deepEqual(pick(s), { mood: 'worried', action: 'point-down' });
  s = tick(s, 5000);
  assert.equal(mood(s), 'worried');
  s = reduce(s, { type: 'input-valid' }, 5001);
  assert.equal(mood(s), 'neutral');
});

test('unknown events change nothing and do not throw', () => {
  const s = initialState(0);
  assert.deepEqual(pick(reduce(s, { type: 'nope' }, 1)), pick(s));
});
