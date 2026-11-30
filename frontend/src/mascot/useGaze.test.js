import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Minimal browser stand-ins: an event target for window and a synchronous animation frame.
const listeners = {};
globalThis.window = {
  addEventListener: (t, fn) => { (listeners[t] ??= new Set()).add(fn); },
  removeEventListener: (t, fn) => { listeners[t]?.delete(fn); },
};
globalThis.requestAnimationFrame = fn => setTimeout(fn, 16);
globalThis.cancelAnimationFrame = id => clearTimeout(id);
const fire = (t, e) => listeners[t]?.forEach(fn => fn(e));

const { subscribePointer } = await import('./useGaze.js');

test('gaze recentres when a touch turns into a scroll (pointercancel)', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const seen = [];
  const off = subscribePointer(p => seen.push(p));
  fire('pointerdown', { clientX: 40, clientY: 50, pointerType: 'touch' });
  mock.timers.tick(16);
  assert.deepEqual(seen.at(-1), { x: 40, y: 50 });
  fire('pointercancel', { pointerType: 'touch' });
  mock.timers.tick(1200); // touch timer fires and schedules a frame
  mock.timers.tick(16);
  assert.equal(seen.at(-1), null);
  off();
  mock.timers.reset();
});

test('listeners are removed when the last robot unsubscribes', () => {
  const off = subscribePointer(() => {});
  off();
  for (const t of ['pointermove', 'pointerdown', 'pointerup', 'pointercancel']) assert.equal(listeners[t]?.size ?? 0, 0, t);
});
