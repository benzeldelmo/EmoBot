// Timing for the "Start simulating" launch: EmoBots fly up while smoke rises and covers the swap.
export function launchTimeline(reduced) {
  return reduced ? { swapAt: 100, endAt: 200 } : { swapAt: 1100, endAt: 1700 };
}

// A second click (or Back) during a launch must not start another one.
export const canLaunch = phase => phase === 'idle';
