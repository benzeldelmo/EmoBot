import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// No personality roles (Guide/Alerts/...) on the bots; each one stands for an algorithm instead.
for (const f of ['mascot/BotPicker.jsx', 'Landing.jsx', 'Simulator.jsx']) {
  test(`${f} gives the bots no roles`, () => {
    const src = readFileSync(new URL(`./${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /\brole: '(Guide|Alerts|Thinking|Success)'|\b(Guide|Alerts|Success) Bot\b/);
    assert.doesNotMatch(src, /'(Guide|Alerts|Thinking|Success)'/);
  });
}
