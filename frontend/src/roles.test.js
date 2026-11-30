import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The four EmoBots are just EmoBots: no role labels anywhere a bot is named.
for (const f of ['mascot/BotPicker.jsx', 'mascot/BotMenu.jsx', 'Landing.jsx', 'Simulator.jsx']) {
  test(`${f} gives the bots no roles`, () => {
    const src = readFileSync(new URL(`./${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /\brole: '(Guide|Alerts|Thinking|Success)'|\b(Guide|Alerts|Success) Bot\b/);
    assert.doesNotMatch(src, /'(Guide|Alerts|Thinking|Success)'/);
  });
}
