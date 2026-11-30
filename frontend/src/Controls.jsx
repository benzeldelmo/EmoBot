import React, { useState } from 'react';
import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { isMuted, setMuted } from './prefs.js';

export function ThemeToggle({ theme, onToggle }) {
  const dark = theme === 'dark';
  return (
    <button className="icon-toggle" onClick={onToggle} aria-pressed={dark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

export function SoundToggle() {
  const [off, setOff] = useState(isMuted());
  return (
    <button className="icon-toggle" onClick={() => { setMuted(!off); setOff(!off); }} aria-label={off ? 'Turn sounds on' : 'Turn sounds off'} aria-pressed={!off} title={off ? 'Sounds off' : 'Sounds on'}>
      {off ? <VolumeX size={18} /> : <Volume2 size={18} />}
    </button>
  );
}
