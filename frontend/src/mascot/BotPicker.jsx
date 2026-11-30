import React, { useRef, useState } from 'react';
import Mascot from './Mascot.jsx';
import { BOTS } from '../prefs.js';

export const BOT_INFO = {
  blue: { name: 'Blue Bot', role: 'Guide' },
  red: { name: 'Red Bot', role: 'Alerts' },
  yellow: { name: 'Yellow Bot', role: 'Thinking' },
  green: { name: 'Green Bot', role: 'Success' },
};

// Four live robots as a radio group. The chosen one waves.
export default function BotPicker({ value, onChange }) {
  const [wave, setWave] = useState(0);
  const refs = useRef({});
  const choose = bot => { onChange(bot); setWave(w => w + 1); };
  const onKey = e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = BOTS[(BOTS.indexOf(value) + step + BOTS.length) % BOTS.length];
    choose(next);
    refs.current[next]?.focus();
  };
  return (
    <div className="bot-picker" role="radiogroup" aria-label="Choose your EmoBot" onKeyDown={onKey}>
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
            className={`bot-option bot-${bot} ${on ? 'on' : ''}`}
            onClick={() => choose(bot)}
          >
            <Mascot color={bot} variant="full" size={84} mood={on ? 'happy' : 'neutral'} action={on && wave ? 'wave' : null} seq={wave} />
            <span className="bot-name">{BOT_INFO[bot].name}</span>
            <span className="bot-role">{BOT_INFO[bot].role}</span>
          </button>
        );
      })}
    </div>
  );
}
