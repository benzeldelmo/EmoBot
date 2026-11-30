import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { initialState, reduce, tick, view } from './controller.js';

const now = () => performance.now();
const Ctx = createContext(null);

function reducer(state, msg) {
  return msg.tick ? tick(state, msg.at) : reduce(state, msg.event, msg.at);
}

// Owns the user's robot mood. Screens call emit({type}) and never touch animations directly.
export function MascotProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState(now()));
  const emit = useCallback(event => dispatch({ event, at: now() }), []);

  // Expire one-shots and fall asleep. Paused while the tab is hidden; elapsed time is real time.
  useEffect(() => {
    let id = 0;
    const start = () => { if (!id) id = setInterval(() => dispatch({ tick: true, at: now() }), 1000); };
    const stop = () => { clearInterval(id); id = 0; };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') { dispatch({ tick: true, at: now() }); start(); } else stop();
    };
    const onActivity = () => dispatch({ event: { type: 'activity' }, at: now() });
    // Moving the mouse also counts, but only report it every few seconds to avoid re-render storms.
    let lastMove = 0;
    const onMove = () => { const t = now(); if (t - lastMove > 5000) { lastMove = t; onActivity(); } };
    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVisibility);
    ['pointerdown', 'keydown', 'touchstart'].forEach(t => window.addEventListener(t, onActivity, { passive: true }));
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      ['pointerdown', 'keydown', 'touchstart'].forEach(t => window.removeEventListener(t, onActivity));
    };
  }, []);

  const value = useMemo(() => ({ ...view(state), emit }), [state, emit]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// { mood, action, seq, emit }. Outside a provider it returns a still, neutral robot.
const still = { mood: 'neutral', action: null, seq: 0, emit: () => {} };
export function useMascot() {
  return useContext(Ctx) ?? still;
}
