import React, { useEffect, useRef, useState } from 'react';
import Landing from './Landing.jsx';
import Simulator from './Simulator.jsx';
import Gallery from './mascot/Gallery.jsx';
import Legal from './Legal.jsx';
import LaunchTransition from './mascot/LaunchTransition.jsx';
import MeetStage from './mascot/MeetStage.jsx';
import { launchTimeline, canLaunch } from './mascot/launch.js';
import { applyTheme, initialTheme, initialBot, saveBot, sfx } from './prefs.js';
import { MascotProvider } from './mascot/MascotProvider.jsx';

// Hash routing: #app opens the simulator; any other hash (#features, #faq...) stays on the landing page.
const isApp = () => window.location.hash === '#app';
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const [app, setApp] = useState(isApp);
  const [launching, setLaunching] = useState(false);
  const legalPage = () => ({ '#privacy': 'privacy', '#terms': 'terms' })[window.location.hash] ?? null;
  const [legal, setLegal] = useState(legalPage);
  const phase = useRef('idle');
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
      setLegal(legalPage());
      if (legalPage()) window.scrollTo(0, 0);
      const next = isApp();
      if (next === appRef.current) return;
      if (next) {
        // Landing → simulator: the EmoBots fly off through rising smoke; the page swaps behind the smoke.
        if (!canLaunch(phase.current)) return;
        phase.current = 'running';
        const { swapAt, endAt } = launchTimeline(reduced());
        sfx.whoosh();
        setLaunching(true);
        timers.push(setTimeout(() => { setApp(isApp()); window.scrollTo(0, 0); }, swapAt)); // follows Back pressed mid-launch
        // Settle on whatever the hash says now: a Back/Forward during the smoke was ignored while it ran.
        timers.push(setTimeout(() => { setLaunching(false); phase.current = 'idle'; setApp(isApp()); }, endAt));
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
      {legal ? <Legal page={legal} /> : app ? <Simulator theme={theme} onToggleTheme={toggleTheme} bot={bot} onBot={setBot} /> : <Landing theme={theme} onToggleTheme={toggleTheme} bot={bot} meet={<MeetStage bot={bot} onBot={setBot} />} />}
      {launching && <LaunchTransition reduced={reduced()} />}
    </MascotProvider>
  );
}
