import React, { useRef } from 'react';
import Mascot from './Mascot.jsx';
import { BOTS } from '../prefs.js';
import { BOT_ALGO, algorithms } from '../data.js';

export const BOT_INFO = {
  blue: { name: 'Blue Bot' },
  red: { name: 'Red Bot' },
  yellow: { name: 'Yellow Bot' },
  green: { name: 'Green Bot' },
};

// One card per EmoBot, each with its algorithm (one radio group). Arrow keys move the choice; Tab enters on the chosen card.
export default function BotPicker({ value, onChange }) {
  const refs = useRef({});
  const onKey = e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = BOTS[(BOTS.indexOf(value) + step + BOTS.length) % BOTS.length];
    onChange(next);
    refs.current[next]?.focus();
  };
  return (
    <div className="pick-cards" role="radiogroup" aria-label="Choose your EmoBot" onKeyDown={onKey}>
      {BOTS.map(bot => {
        const on = bot === value;
        return (
          <button
            key={bot}
            ref={el => { refs.current[bot] = el; }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className={`pick-card tone-${bot} ${on ? 'on' : ''}`}
            onClick={() => onChange(bot)}
          >
            <Mascot color={bot} variant="head" size={40} track={false} mood={on ? 'happy' : 'neutral'} />
            <span className="pick-text"><b>{BOT_INFO[bot].name}</b><small>{algorithms.find(a => a.id === BOT_ALGO[bot]).short}</small></span>
            <i className="pick-check" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
