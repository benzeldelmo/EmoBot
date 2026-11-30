import React, { useEffect, useRef, useState } from 'react';
import Mascot from './Mascot.jsx';
import { BOTS } from '../prefs.js';
import { BOT_INFO } from './BotPicker.jsx';

// Top-bar avatar (like a Google account button) that opens a menu to switch EmoBot.
export default function BotMenu({ value, onChange, mood = 'neutral', action = null, seq = 0 }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const items = useRef([]);

  useEffect(() => {
    if (!open) return undefined;
    items.current[Math.max(0, BOTS.indexOf(value))]?.focus();
    const onDown = e => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, value]);

  const onKey = e => {
    if (e.key === 'Escape') { setOpen(false); wrap.current?.querySelector('.bot-avatar-btn')?.focus(); return; }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = items.current.indexOf(document.activeElement);
    items.current[(i + step + BOTS.length) % BOTS.length]?.focus();
  };

  return (
    <div className="bot-menu" ref={wrap} onKeyDown={onKey} onBlur={e => { if (!wrap.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <button
        type="button"
        className="bot-avatar-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Your EmoBot: ${BOT_INFO[value].name}. Change`}
        title="Change your EmoBot"
        onClick={() => setOpen(o => !o)}
      >
        <Mascot color={value} variant="head" size={34} mood={mood} action={action} seq={seq} />
      </button>
      {open && (
        <div className="bot-menu-pop">
          <p className="bot-menu-title" aria-hidden="true">Your EmoBot</p>
          <div className="bot-menu-list" role="menu" aria-label="Choose your EmoBot">
          {BOTS.map((bot, i) => (
            <button
              key={bot}
              ref={el => { items.current[i] = el; }}
              type="button"
              role="menuitemradio"
              aria-checked={bot === value}
              className={bot === value ? 'on' : ''}
              onClick={() => { onChange(bot); setOpen(false); }}
            >
              <Mascot color={bot} variant="head" size={32} track={false} mood={bot === value ? 'happy' : 'neutral'} />
              <b>{BOT_INFO[bot].name}</b>
            </button>
          ))}
          </div>
        </div>
      )}
    </div>
  );
}
