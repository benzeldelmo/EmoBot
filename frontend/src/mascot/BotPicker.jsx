import React, { useRef, useState } from 'react';
import Mascot from './Mascot.jsx';
import { BOTS } from '../prefs.js';

export const BOT_INFO = {
  blue: { name: 'Blue Bot' },
  red: { name: 'Red Bot' },
  yellow: { name: 'Yellow Bot' },
  green: { name: 'Green Bot' },
};

// The four EmoBots on one stage. Pick one: it waves and steps forward, the others turn to look at it.
export default function BotPicker({ value, onChange }) {
  const [wave, setWave] = useState(0);
  const refs = useRef({});
  const choose = bot => { onChange(bot); setWave(w => w + 1); };
  const picked = BOTS.indexOf(value);
  const onKey = e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = BOTS[(picked + step + BOTS.length) % BOTS.length];
    choose(next);
    refs.current[next]?.focus();
  };
  return (
    <div className="bot-stage" role="radiogroup" aria-label="Choose your EmoBot" onKeyDown={onKey}>
      {BOTS.map((bot, i) => {
        const on = bot === value;
        return (
          <button
            key={bot}
            ref={el => { refs.current[bot] = el; }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className={`bot-option ${on ? 'on' : ''}`}
            onClick={() => choose(bot)}
          >
            <Mascot
              color={bot}
              size={92}
              mood={on ? 'happy' : 'neutral'}
              action={on && wave ? 'wave' : null}
              seq={wave}
              lookAt={on ? null : i < picked ? 'right' : 'left'}
            />
            <span className="bot-name">{BOT_INFO[bot].name}</span>
          </button>
        );
      })}
    </div>
  );
}
