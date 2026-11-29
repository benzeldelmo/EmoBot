export const API = 'http://127.0.0.1:5000';

export const algorithms = [
  { id: 'FCFS', name: 'First Come, First Served', short: 'FCFS', detail: 'Runs processes in arrival order. A long job can make short jobs wait.' },
  { id: 'SJF', name: 'Shortest Job First', short: 'SJF', detail: 'Non-preemptive. Picks the ready process with the shortest burst time.' },
  { id: 'SRTF', name: 'Shortest Remaining Time First', short: 'SRTF', detail: 'Preemptive SJF. A newly arrived shorter job can interrupt the running one.' },
  { id: 'PRIORITY', name: 'Priority Scheduling', short: 'Priority', detail: 'Picks by priority value. Choose whether it can interrupt and which number wins.' },
];

export const TIE_RULE = 'Ties go to the earlier arrival, then the lower process number.';

// Process IDs are positional (P1..Pn) and never typed, so they are always unique.
export const pidOf = i => `P${i + 1}`;

export const initialProcesses = [
  { arrivalTime: 0, burstTime: 5, priority: 2 },
  { arrivalTime: 1, burstTime: 3, priority: 1 },
  { arrivalTime: 2, burstTime: 1, priority: 3 },
];

// Gantt palette: violet steps. LIGHT_BLOCKS take ink text (contrast ≥5.8), the rest white (≥6.5).
export const blockColors = ['#6236E8', '#C9B8FF', '#4B22C4', '#9D7BFF', '#2E1585', '#B39BFF'];
export const LIGHT_BLOCKS = ['#C9B8FF', '#9D7BFF', '#B39BFF'];
// One color per process number, shared by the Gantt chart, legend and tables.
export function colorOf(pid) {
  const bg = blockColors[(Number(pid.slice(1)) - 1) % blockColors.length];
  return { bg, ink: LIGHT_BLOCKS.includes(bg) ? '#17122B' : '#FFFFFF' };
}

// Gantt axis ticks: every unit for short runs, about 16 ticks for long ones, always ending at the makespan.
export function ticksFor(span) {
  const step = span <= 24 ? 1 : Math.ceil(span / 16);
  const ticks = [];
  for (let t = 0; t <= span; t += step) ticks.push(t);
  if (ticks[ticks.length - 1] !== span) ticks.push(span);
  return ticks;
}

const whole = (v, min) => {
  const s = String(v).trim();
  return s !== '' && Number.isInteger(Number(s)) && (min === undefined || Number(s) >= min);
};

export function problemsFor(processes) {
  const issues = [];
  processes.forEach((p, i) => {
    const id = pidOf(i);
    if (!whole(p.arrivalTime, 0)) issues.push(`${id}: arrival time must be a whole number, 0 or more.`);
    if (!whole(p.burstTime, 1)) issues.push(`${id}: burst time must be a whole number, 1 or more.`);
    if (!whole(p.priority)) issues.push(`${id}: priority must be a whole number.`);
  });
  return issues;
}

// Short comparison text from { FCFS: result, SJF: result, ... }.
export function compareText(results) {
  const rows = Object.entries(results).map(([id, r]) => ({ id, wt: r.averages.waitingTime, tat: r.averages.turnaroundTime }));
  const best = rows.reduce((a, b) => (b.wt < a.wt ? b : a));
  const worst = rows.reduce((a, b) => (b.wt > a.wt ? b : a));
  if (best.wt === worst.wt) return `All four algorithms gave the same average waiting time (${best.wt}) for this set.`;
  const label = id => algorithms.find(a => a.id === id).short;
  const tied = rows.filter(r => r.wt === best.wt).map(r => label(r.id));
  return `${tied.join(' and ')} had the lowest average waiting time (${best.wt}). ${label(worst.id)} had the highest (${worst.wt}), so short jobs waited longest there.`;
}

export function answerFor(text) {
  const q = text.trim().toLowerCase();
  if (q.includes('waiting')) return 'Waiting Time (WT) is how long a process sits in the ready queue. WT = TAT − BT.';
  if (q.includes('turnaround')) return 'Turnaround Time (TAT) is the total time from arrival until completion. TAT = CT − AT.';
  if (q.includes('response')) return 'Response Time (RT) is the wait until a process first gets the CPU. RT = first start − AT.';
  if (q.includes('gantt') || q.includes('timeline')) return 'The Gantt chart shows which process used the CPU over time. Each block is one continuous run. IDLE means nothing was ready.';
  if (q.includes('priority')) return 'Priority scheduling picks by priority value. The setting decides whether the lower or higher number wins. Other algorithms ignore priority.';
  if (q.includes('tie')) return TIE_RULE;
  if (q.includes('compare') || q.includes('best')) return 'The comparison runs all four algorithms on your processes and ranks them by average waiting time.';
  return 'I can explain the algorithms, the Gantt chart, ties, the comparison, and the metrics. Try: waiting time, turnaround time, response time.';
}

// Self-check for compareText (runs once in dev).
if (import.meta.env?.DEV) {
  const mk = wt => ({ averages: { waitingTime: wt, turnaroundTime: wt } });
  console.assert(compareText({ FCFS: mk(3), SJF: mk(1), SRTF: mk(1), PRIORITY: mk(2) }).startsWith('SJF and SRTF had the lowest'), 'compareText tie');
  console.assert(compareText({ FCFS: mk(2), SJF: mk(2), SRTF: mk(2), PRIORITY: mk(2) }).startsWith('All four'), 'compareText equal');
  console.assert(ticksFor(9).length === 10 && ticksFor(40).at(-1) === 40 && ticksFor(40).length <= 18, 'ticksFor');
  console.assert(colorOf('P7').bg === blockColors[0], 'colorOf wraps');
}
