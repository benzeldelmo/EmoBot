import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, initialBot, saveBot } from './prefs.js';

let store;
const fakeStorage = () => ({
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
});
const throwing = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
const useStorage = s => Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true, writable: true });

beforeEach(() => { store = {}; useStorage(fakeStorage()); });

test('the four bots', () => assert.deepEqual(BOTS, ['blue', 'red', 'yellow', 'green']));

test('no saved bot means blue', () => assert.equal(initialBot(), 'blue'));

test('a saved bot is restored', () => {
  store['emobot-bot'] = 'green';
  assert.equal(initialBot(), 'green');
});

test('an unknown saved value falls back to blue', () => {
  store['emobot-bot'] = 'purple';
  assert.equal(initialBot(), 'blue');
});

test('blocked storage (private mode) falls back to blue without throwing', () => {
  useStorage(throwing);
  assert.equal(initialBot(), 'blue');
});

test('saveBot stores known bots only', () => {
  saveBot('red');
  assert.equal(store['emobot-bot'], 'red');
  saveBot('purple');
  assert.equal(store['emobot-bot'], 'red');
});

test('saveBot with blocked storage does not throw', () => {
  useStorage(throwing);
  assert.doesNotThrow(() => saveBot('red'));
});
