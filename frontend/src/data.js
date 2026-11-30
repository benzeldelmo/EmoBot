// Dev: Flask on its own port. Production (Vercel): same origin, /api is a serverless function.
export const API = import.meta.env?.DEV ? 'http://127.0.0.1:5000' : '';

export const algorithms = [
  { id: 'FCFS', name: 'First Come, First Served', short: 'FCFS', detail: 'Runs processes in arrival order. A long job can make short jobs wait.' },
  { id: 'SJF', name: 'Shortest Job First', short: 'SJF', detail: 'Non-preemptive. Picks the ready process with the shortest burst time.' },
  { id: 'SRTF', name: 'Shortest Remaining Time First', short: 'SRTF', detail: 'Preemptive SJF. A newly arrived shorter job can interrupt the running one.' },
  { id: 'PRIORITY', name: 'Priority Scheduling', short: 'Priority', detail: 'Picks by priority value. Choose whether it can interrupt and which number wins.' },
];

// Same limits as backend/scheduler.py, checked here first so the form explains them.
export const LIMITS = { processes: 20, time: 100, priority: 99, question: 500 };

// Each EmoBot represents one algorithm.
export const ALGO_BOT = { FCFS: 'blue', SJF: 'red', SRTF: 'yellow', PRIORITY: 'green' };
export const BOT_ALGO = Object.fromEntries(Object.entries(ALGO_BOT).map(([a, b]) => [b, a]));

export const TIE_RULE = 'Ties go to the earlier arrival, then the lower process number.';

// Process IDs are positional (P1..Pn) and never typed, so they are always unique.
export const pidOf = i => `P${i + 1}`;

export const initialProcesses = [
  { arrivalTime: 0, burstTime: 5, priority: 2 },
  { arrivalTime: 1, burstTime: 3, priority: 1 },
  { arrivalTime: 2, burstTime: 1, priority: 3 },
];

// Gantt palette from Google's colours. LIGHT_BLOCKS take dark text, the rest white; AA checked by tokens.test.js.
export const blockColors = ['#0B57D0', '#FBBC05', '#137333', '#C5221F', '#A8C7FA', '#F6AEA9'];
export const LIGHT_BLOCKS = ['#FBBC05', '#A8C7FA', '#F6AEA9'];
// One color per process number, shared by the Gantt chart, legend and tables.
export function colorOf(pid) {
  const bg = blockColors[(Number(pid.slice(1)) - 1) % blockColors.length];
  return { bg, ink: LIGHT_BLOCKS.includes(bg) ? '#1F1F1F' : '#FFFFFF' };
}

// Gantt axis ticks: every unit for short runs, about 16 ticks for long ones, always ending at the makespan.
export function ticksFor(span) {
  const step = span <= 24 ? 1 : Math.ceil(span / 16);
  const ticks = [];
  for (let t = 0; t <= span; t += step) ticks.push(t);
  if (ticks[ticks.length - 1] !== span) ticks.push(span);
  return ticks;
}

const whole = (v, min, max) => {
  const s = String(v).trim();
  const n = Number(s);
  return s !== '' && Number.isInteger(n) && n >= min && n <= max;
};

export function problemsFor(processes) {
  const issues = [];
  processes.forEach((p, i) => {
    const id = pidOf(i);
    if (!whole(p.arrivalTime, 0, LIMITS.time)) issues.push(`${id}: arrival time must be a whole number from 0 to ${LIMITS.time}.`);
    if (!whole(p.burstTime, 1, LIMITS.time)) issues.push(`${id}: burst time must be a whole number from 1 to ${LIMITS.time}.`);
    if (!whole(p.priority, 0, LIMITS.priority)) issues.push(`${id}: priority must be a whole number from 0 to ${LIMITS.priority}.`);
  });
  if (processes.length > LIMITS.processes) issues.push(`Use at most ${LIMITS.processes} processes.`);
  return issues;
}

// Split a reply into sentences so each one gets its own line. Decimals like 6.33 stay intact.
export const sentences = text => String(text).split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/).filter(Boolean);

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
  return GENERIC_ANSWER;
}

const GENERIC_ANSWER = 'I can explain the algorithms, the Gantt chart, ties, the comparison, and the metrics. Try: waiting time, turnaround time, response time.';
export const isGenericAnswer = text => text === GENERIC_ANSWER;

// Which path produced a chat reply, so the mascot can react (worried on failure, confused when unclear).
export function classifyReply({ ok, status, threw, usedGemini, ruleText }) {
  if (usedGemini && ok) return 'gemini';
  if (status === 429) return 'rate-limited';
  if (threw || (usedGemini && !ok)) return 'failed';
  if (isGenericAnswer(ruleText)) return 'unclear';
  return 'rule';
}

// Self-checks (run once in dev).
if (import.meta.env?.DEV) {
  const mk = wt => ({ averages: { waitingTime: wt, turnaroundTime: wt } });
  console.assert(compareText({ FCFS: mk(3), SJF: mk(1), SRTF: mk(1), PRIORITY: mk(2) }).startsWith('SJF and SRTF had the lowest'), 'compareText tie');
  console.assert(compareText({ FCFS: mk(2), SJF: mk(2), SRTF: mk(2), PRIORITY: mk(2) }).startsWith('All four'), 'compareText equal');
  console.assert(ticksFor(9).length === 10 && ticksFor(40).at(-1) === 40 && ticksFor(40).length <= 18, 'ticksFor');
  console.assert(colorOf('P7').bg === blockColors[0], 'colorOf wraps');
  console.assert(sentences('P2 waited 4 units. Its WT is 6.33 on average! Why? Ask.').length === 4, 'sentences split');
  console.assert(sentences('Average WT is 6.33 units.').length === 1, 'sentences keeps decimals');
  console.assert(problemsFor([{ arrivalTime: 0, burstTime: 101, priority: 1 }]).length === 1, 'burst limit');
}
