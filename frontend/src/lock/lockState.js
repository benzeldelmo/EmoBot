// Lock-screen state machine: one place decides which group picture shows and what the bots say,
// so animations and pictures never fight. Pure, so it's unit-tested.

export const POSES = {
  guarding: '/brand/lock/team-guarding.webp',
  curious: '/brand/lock/team-curious.webp',
  privacy: '/brand/lock/team-privacy.webp',
  verifying: '/brand/lock/team-verifying.webp',
  denied: '/brand/lock/team-denied.webp',
  unlocked: '/brand/lock/team-unlocked.webp',
};

const SAY = {
  guarding: '', // idle: the page copy already says it; the bubble only speaks when the bots react
  curious: 'Hmm... are you one of us?',
  privacy: "We won't peek!",
  verifying: 'Checking your access...',
  denied: "Nice try! That's not the team password.",
};

const at = (s, pose, extra = {}) => ({ ...s, pose, say: SAY[pose] ?? s.say, ...extra });

export const initial = { pose: 'guarding', say: SAY.guarding, busy: false, revealed: false, done: false };

export function next(s, e) {
  if (s.done) return s; // unlocked or launched: nothing changes it back
  switch (e.type) {
    case 'focus': return s.busy ? s : at(s, s.revealed ? 'privacy' : 'curious');
    case 'blur': return s.busy || !e.empty ? s : at(s, 'guarding');
    case 'type': return s.busy ? s : at(s, s.revealed ? 'privacy' : 'curious');
    case 'reveal': return s.busy ? { ...s, revealed: e.shown } : at(s, e.shown ? 'privacy' : 'curious', { revealed: e.shown });
    case 'submit': return s.busy ? s : at(s, 'verifying', { busy: true });
    case 'fail': return at(s, 'denied', { busy: false });
    case 'success': return { ...s, pose: 'unlocked', say: "You're in! Welcome back, teammate.", busy: false, done: true };
    case 'launched': return { ...s, pose: 'unlocked', say: "We're live! Ready to learn?", busy: false, done: true };
    default: return s;
  }
}

// Whole days / hours / minutes / seconds left; never negative.
export function countdown(msLeft) {
  const t = Math.max(0, Math.floor(msLeft / 1000));
  return { days: Math.floor(t / 86400), hours: Math.floor(t / 3600) % 24, minutes: Math.floor(t / 60) % 60, seconds: t % 60 };
}
