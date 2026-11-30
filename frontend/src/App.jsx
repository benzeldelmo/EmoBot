import React, { useEffect, useRef, useState } from 'react';
import Landing from './Landing.jsx';
import Simulator from './Simulator.jsx';
import Gallery from './mascot/Gallery.jsx';
import Mascot from './mascot/Mascot.jsx';
import { applyTheme, initialTheme, initialBot, saveBot, sfx } from './prefs.js';
import { MascotProvider } from './mascot/MascotProvider.jsx';

// Hash routing: #app opens the simulator; any other hash (#features, #faq...) stays on the landing page.
const isApp = () => window.location.hash === '#app';
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const [app, setApp] = useState(isApp);
  const [boot, setBoot] = useState(null); // null | 'in' | 'out'
  const [theme, setTheme] = useState(initialTheme);
  const [bot, setBotState] = useState(initialBot);
  const setBot = b => { saveBot(b); setBotState(b); };
  const appRef = useRef(app);
  appRef.current = app;

  useEffect(() => { applyTheme(theme); }, [theme]);
  const toggleTheme = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    const timers = [];
    const onHash = () => {
      const next = isApp();
      if (next === appRef.current) return;
      if (next && !reduced()) {
        // Landing → simulator: boot screen, swap underneath, then fade out.
        sfx.whoosh();
        setBoot('in');
        timers.push(setTimeout(() => { setApp(true); window.scrollTo(0, 0); setBoot('out'); }, 1200));
        timers.push(setTimeout(() => setBoot(null), 1650));
      } else {
        setApp(next);
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => { window.removeEventListener('hashchange', onHash); timers.forEach(clearTimeout); };
  }, []);

  // One soft tap for every button and link; elements with their own sound opt out with data-sound="none".
  useEffect(() => {
    const onClick = e => {
      const el = e.target.closest('button, a, summary');
      if (el && !el.disabled && el.dataset.sound !== 'none') sfx.tap();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Dev-only mascot test page.
  if (import.meta.env.DEV && window.location.hash === '#mascots') return <Gallery />;

  return (
    <MascotProvider>
      {app ? <Simulator theme={theme} onToggleTheme={toggleTheme} bot={bot} onBot={setBot} /> : <Landing theme={theme} onToggleTheme={toggleTheme} bot={bot} />}
      {boot && (
        <div className={`boot ${boot}`} role="status" aria-live="polite">
          <Mascot color={bot} size={140} mood="excited" action="walk" track={false} />
          <p>Starting EmoBot…</p>
          <div className="boot-bar" aria-hidden="true"><i /></div>
        </div>
      )}
    </MascotProvider>
  );
}
