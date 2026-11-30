import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, FileDown, MessageCircle, Play, Plus, Send, Trash2, Trophy, X } from 'lucide-react';
import { API, ALGO_BOT, BOT_ALGO, algorithms, initialProcesses, colorOf, ticksFor, pidOf, problemsFor, compareText, answerFor, classifyReply, sentences, LIMITS, TIE_RULE } from './data.js';
import { sfx } from './prefs.js';
import { SoundToggle, ThemeToggle } from './Controls.jsx';
import BotPicker, { BOT_INFO } from './mascot/BotPicker.jsx';
import { trapTab } from './focus.js';
import Mascot from './mascot/Mascot.jsx';
import Wordmark from './Wordmark.jsx';
import { useMascot } from './mascot/MascotProvider.jsx';

const quickQuestions = ['What is waiting time?', 'How do ties work?', 'How do I read the Gantt chart?'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const seenWelcome = () => { try { return sessionStorage.getItem('emobot-welcomed') === '1'; } catch { return false; } };

function Gantt({ result }) {
  const span = result.makespan || 1;
  const pct = v => `${(v / span) * 100}%`;
  const bounds = new Set(result.segments.flatMap(s => [s.start, s.end]));
  const pids = [...new Set(result.segments.map(s => s.pid))].sort((a, b) => (a === 'IDLE') - (b === 'IDLE') || a.localeCompare(b, undefined, { numeric: true }));
  return (
    <div className="gantt" style={{ '--units': span }}>
      <div className="g-track">
        {result.segments.map((s, i) => {
          const idle = s.pid === 'IDLE';
          const c = idle ? null : colorOf(s.pid);
          const len = s.end - s.start;
          return (
            <div key={i} className={`g-blk ${idle ? 'idle' : ''} ${len / span < 0.045 ? 'narrow' : ''}`}
              style={{ left: pct(s.start), width: pct(len), background: c?.bg, color: c?.ink, '--i': i }}
              data-tip={`${s.pid} · ${s.start}–${s.end} (${len} unit${len === 1 ? '' : 's'})`}>
              <b>{idle ? 'Idle' : s.pid}</b>
            </div>
          );
        })}
      </div>
      <div className="g-axis" aria-hidden="true">
        {ticksFor(span).map(t => <span key={t} className={bounds.has(t) ? 'major' : ''} style={{ left: pct(t) }}>{t}</span>)}
      </div>
      <ul className="g-legend">
        {pids.map(p => (
          <li key={p}><i className={p === 'IDLE' ? 'idle' : ''} style={{ background: p === 'IDLE' ? undefined : colorOf(p).bg }} />{p === 'IDLE' ? 'Idle CPU' : p}</li>
        ))}
      </ul>
    </div>
  );
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Reveals a bot reply a few characters at a time. Screen readers get the full text at once.
function Typed({ text, onStart, onTick, onDone }) {
  const [n, setN] = useState(() => (reducedMotion() ? text.length : 0));
  useEffect(() => { onStart?.(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (n >= text.length) { onDone?.(); return; }
    const id = setTimeout(() => setN(v => Math.min(text.length, v + 2)), 16);
    onTick?.();
    return () => clearTimeout(id);
  }, [n, text]); // eslint-disable-line react-hooks/exhaustive-deps
  const parts = sentences(text.slice(0, n));
  return (
    <>
      <span className="sr-only">{text}</span>
      {parts.map((t, j) => (
        <p key={j} aria-hidden="true">{t}{j === parts.length - 1 && n < text.length && <span className="caret" />}</p>
      ))}
    </>
  );
}

function Welcome({ onClose, bot, onPick }) {
  const btn = useRef(null);
  const box = useRef(null);
  // Mount-only: re-running on every parent render (onClose is a new function each time) stole focus mid-keypress.
  useEffect(() => {
    const before = document.activeElement; // give focus back here when the dialog closes
    btn.current?.focus();
    return () => before?.focus?.();
  }, []);
  // Keys are handled on the dialog itself, so no window listener can be torn down between key events.
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } else trapTab(e, box.current); };
  const [wave, setWave] = useState(0);
  const choose = b => { onPick(b); setWave(w => w + 1); };
  const algo = algorithms.find(a => a.id === BOT_ALGO[bot]);
  return (
    <div className="welcome-scrim" onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} className="welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title" aria-describedby="welcome-desc" onKeyDown={onKey}>
        <button type="button" className="icon-btn welcome-close" aria-label="Close" onClick={onClose}><X size={20} /></button>
        <div className={`welcome-preview tone-${bot}`}>
          <Mascot color={bot} size={168} mood="happy" action={wave ? 'jump' : null} seq={wave} />
          <p className="welcome-name">{BOT_INFO[bot].name} · {algo.short}</p>
          <p className="welcome-algo">{algo.detail}</p>
        </div>
        <div className="welcome-body">
          <header>
            <h2 id="welcome-title">Meet the EmoBots</h2>
            <p id="welcome-desc">Each EmoBot runs one scheduling algorithm. Pick one to start; you can switch anytime.</p>
          </header>
          <BotPicker value={bot} onChange={choose} />
          <p className="welcome-tag">“Ambot sa imo, EmoBot na ang bahala!”</p>
          <ol className="welcome-steps" aria-label="How it works">
            <li><b>1</b>Pick an algorithm</li>
            <li><b>2</b>Enter processes</li>
            <li><b>3</b>Run and compare</li>
          </ol>
          <footer className="welcome-actions">
            <button ref={btn} className="btn btn-primary btn-pill btn-lg" onClick={onClose}>Start with {algo.short}</button>
          </footer>
        </div>
      </div>
    </div>
  );
}

export default function Simulator({ theme, onToggleTheme, bot, onBot }) {
  const [view, setView] = useState('setup'); // setup | loading | results
  const [algorithm, setAlgorithm] = useState(() => BOT_ALGO[bot] ?? 'FCFS');
  const algoBot = ALGO_BOT[algorithm]; // the EmoBot for the selected algorithm does the talking
  const [processes, setProcesses] = useState(initialProcesses);
  const [priorityMode, setPriorityMode] = useState('non-preemptive');
  const [lowerNumberHigher, setLowerNumberHigher] = useState(true);
  const [run, setRun] = useState(null); // snapshot of the last successful run
  const [error, setError] = useState('');
  const [chat, setChat] = useState([{ from: 'bot', text: 'Hi! Ask me anything about CPU scheduling or about your results.' }]);
  // What the EmoBot beside the Run button is saying (outside the chat).
  const [speech, setSpeech] = useState(null); // { text, id }
  const speak = text => setSpeech({ text, id: Date.now() });
  useEffect(() => {
    if (!speech) return undefined;
    const t = setTimeout(() => setSpeech(null), 6000);
    return () => clearTimeout(t);
  }, [speech]);
  const [question, setQuestion] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [asking, setAsking] = useState(false); // waiting for the answer
  const [answering, setAnswering] = useState(false); // answer is being typed out
  const [welcome, setWelcome] = useState(() => !seenWelcome());
  const [gemini, setGemini] = useState(false);
  const chatEnd = useRef(null);

  useEffect(() => { chatEnd.current?.scrollIntoView({ block: 'nearest' }); }, [chat]);
  useEffect(() => {
    fetch(`${API}/api/health`).then(r => r.json()).then(d => setGemini(!!d.gemini)).catch(() => setGemini(false));
  }, []);

  const selected = algorithms.find(a => a.id === algorithm);
  const issues = problemsFor(processes);
  const mascot = useMascot();
  const { emit } = mascot;
  const poke = { onClick: () => emit({ type: 'poke' }), onDoubleClick: () => emit({ type: 'double-poke' }), onPointerEnter: e => e.pointerType === 'mouse' && emit({ type: 'hover' }) };

  // The guide reacts when the form turns invalid and calms down once it's fixed.
  const invalid = issues.length > 0;
  const firstCheck = useRef(true);
  useEffect(() => {
    if (firstCheck.current) { firstCheck.current = false; return; }
    emit({ type: invalid ? 'invalid-input' : 'input-valid' });
  }, [invalid, emit]);
  const scrollChat = () => chatEnd.current?.scrollIntoView({ block: 'nearest' });

  const closeWelcome = () => {
    try { sessionStorage.setItem('emobot-welcomed', '1'); } catch { /* ignore */ }
    setWelcome(false);
  };

  const pickAlgorithm = a => {
    setAlgorithm(a.id);
    onBot(ALGO_BOT[a.id]);
    emit({ type: 'algorithm-picked' });
    speak(`${BOT_INFO[ALGO_BOT[a.id]].name} runs ${a.short}. ${a.detail}`);
  };

  const updateProcess = (index, field, value) => {
    setProcesses(prev => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
    setError('');
  };

  const addProcess = () => {
    if (processes.length >= LIMITS.processes) return;
    setProcesses(prev => [...prev, { arrivalTime: 0, burstTime: 1, priority: 1 }]);
    emit({ type: processes.length + 1 >= LIMITS.processes ? 'process-limit' : 'process-added' });
  };
  const removeProcess = index => {
    setProcesses(prev => prev.filter((_, i) => i !== index));
    emit({ type: 'process-removed' });
  };

  const runAll = async () => {
    if (issues.length) return;
    sfx.run();
    setError('');
    setView('loading');
    emit({ type: 'run-start' });
    const payload = processes.map((p, i) => ({
      pid: pidOf(i),
      arrivalTime: Number(p.arrivalTime),
      burstTime: Number(p.burstTime),
      priority: Number(p.priority),
    }));
    const call = async id => {
      const res = await fetch(`${API}/api/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ algorithm: id, processes: payload, priorityMode, lowerNumberHigher }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to run simulation.');
      return [id, data];
    };
    try {
      // All four run for the comparison; the short wait keeps the loading state readable.
      const [entries] = await Promise.all([Promise.all(algorithms.map(a => call(a.id))), sleep(1100)]);
      const all = Object.fromEntries(entries);
      setRun({ algorithm, all, priorities: payload.map(p => p.priority), priorityMode, lowerNumberHigher });
      setView('results');
      emit({ type: 'run-done' });
      sfx.success();
    } catch (e) {
      const msg = e instanceof TypeError ? 'Cannot reach the EmoBot engine. Start the backend (python app.py) and try again.' : e.message;
      setError(msg);
      setView('setup');
      emit({ type: 'run-error' });
      sfx.error();
    }
  };

  // What Gemini sees: the real inputs and engine results, so it explains instead of inventing numbers.
  const chatContext = () => {
    const last = run && run.all[run.algorithm];
    return {
      screen: view,
      selectedAlgorithm: selected.name,
      priorityRules: algorithm === 'PRIORITY' ? { priorityMode, winner: lowerNumberHigher ? 'lowest number' : 'highest number' } : undefined,
      processes: processes.map((p, i) => ({ pid: pidOf(i), arrivalTime: p.arrivalTime, burstTime: p.burstTime, priority: p.priority })),
      lastRun: last && {
        algorithm: run.algorithm,
        makespan: last.makespan,
        gantt: last.segments,
        perProcess: last.processes,
        averages: last.averages,
        comparison: Object.fromEntries(algorithms.map(a => [a.id, run.all[a.id].averages])),
      },
    };
  };

  const ask = async text => {
    const q = text.trim().slice(0, LIMITS.question);
    if (!q || asking) return;
    setAsking(true);
    const key = Date.now();
    setQuestion('');
    setChat(c => [...c, { from: 'me', text: q }, { from: 'bot', key, pending: true, text: '' }]);
    emit({ type: 'chat-sent' });
    const ruleText = answerFor(q);
    const outcome = { ok: false, status: null, threw: false, usedGemini: gemini, ruleText };
    let answerText = ruleText;
    if (gemini) {
      try {
        const res = await fetch(`${API}/api/ask`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: q, context: chatContext() }),
        });
        outcome.ok = res.ok;
        outcome.status = res.status;
        const data = await res.json();
        if (res.ok) answerText = data.answer;
        else if (res.status === 429) answerText = data.error;
      } catch { outcome.threw = true; /* engine offline: keep the rule-based answer */ }
    }
    // kind decides how the robot reacts once the reply has finished typing.
    const reply = { from: 'bot', text: answerText, typed: true, answer: true, kind: classifyReply(outcome) };
    setChat(c => c.map(m => (m.key === key ? reply : m)));
    setAsking(false);
    setAnswering(true);
  };

  const exportPdf = () => {
    setTableOpen(true);
    document.querySelector('.res-details')?.setAttribute('open', ''); // print the table even if collapsed on mobile
    const title = document.title;
    document.title = `EmoBot ${algorithms.find(a => a.id === run.algorithm).short} results`; // becomes the PDF file name
    window.print();
    document.title = title;
  };

  const result = run?.all[run.algorithm];
  const runAlgo = run && algorithms.find(a => a.id === run.algorithm);
  const waits = run ? algorithms.map(a => run.all[a.id].averages.waitingTime) : [];
  const maxWait = Math.max(...waits, 0);
  const bestWait = Math.min(...waits);

  // Point at an idle gap / present the comparison the first time each comes into view after a run.
  // Waits for the celebration to finish so the reactions don't cut each other off.
  const ganttRef = useRef(null);
  const cmpRef = useRef(null);
  const hasIdle = !!result?.segments.some(sg => sg.pid === 'IDLE');
  useEffect(() => {
    if (view !== 'results' || !('IntersectionObserver' in window)) return undefined;
    const watch = [[cmpRef.current, 'compare-shown']];
    if (hasIdle) watch.unshift([ganttRef.current, 'idle-gap-seen']);
    const observers = [];
    const start = setTimeout(() => watch.forEach(([el, type], k) => {
      if (!el) return;
      const io = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        io.disconnect();
        setTimeout(() => emit({ type }), k * 1600);
      }, { threshold: 0.6 });
      io.observe(el);
      observers.push(io);
    }), 1800);
    return () => { clearTimeout(start); observers.forEach(io => io.disconnect()); };
  }, [view, run, hasIdle, emit]);

  const [tableOpen, setTableOpen] = useState(() => !window.matchMedia?.('(max-width: 600px)').matches);

  return (
    <div className="sim">
      <header className="sim-bar">
        <a className="brand" href="#" aria-label="EmoBot home">
          <Wordmark size={24} />
        </a>
        <ol className="steps" aria-label="Progress">
          <li className={view !== 'results' ? 'current' : 'done'} aria-current={view !== 'results' ? 'step' : undefined}>
            <span>{view === 'results' ? <Check size={12} /> : 1}</span>Setup
          </li>
          <li className={view === 'results' ? 'current' : ''} aria-current={view === 'results' ? 'step' : undefined}>
            <span>2</span>Results
          </li>
        </ol>
        <div className="bar-tools">
          <SoundToggle />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button className="btn btn-ghost chat-toggle" onClick={() => setChatOpen(true)} aria-label="Open EmoBot chat">
            <MessageCircle size={18} /> <span>Ask EmoBot</span>
          </button>
        </div>
      </header>

      <div className="sim-body">
        <main className="sim-main">
          {view === 'setup' && (
            <div className="setup">
              <section className="tile algo-tile" aria-labelledby="algo-title">
                <h2 id="algo-title">Algorithm</h2>
                <div className="algo-list" role="radiogroup" aria-labelledby="algo-title">
                  {algorithms.map(a => (
                    <button key={a.id} role="radio" aria-checked={algorithm === a.id} className={`algo ${algorithm === a.id ? 'on' : ''}`} onClick={() => pickAlgorithm(a)}>
                      <Mascot variant="head" color={ALGO_BOT[a.id]} size={28} track={false} mood={algorithm === a.id ? 'happy' : 'neutral'} />
                      <span className="algo-name">{a.name}</span>
                      <span className="algo-code">{a.short}</span>
                    </button>
                  ))}
                </div>
                <p className="algo-detail">{selected.detail}</p>

                {algorithm === 'PRIORITY' && (
                  <div className="prio-opts">
                    <div className="opt">
                      <span>Interrupt a running process?</span>
                      <div className="seg" role="group" aria-label="Preemption">
                        <button aria-pressed={priorityMode === 'non-preemptive'} className={priorityMode === 'non-preemptive' ? 'on' : ''} onClick={() => setPriorityMode('non-preemptive')}>No</button>
                        <button aria-pressed={priorityMode === 'preemptive'} className={priorityMode === 'preemptive' ? 'on' : ''} onClick={() => setPriorityMode('preemptive')}>Yes</button>
                      </div>
                    </div>
                    <div className="opt">
                      <span>Which number wins?</span>
                      <div className="seg" role="group" aria-label="Winning number">
                        <button aria-pressed={lowerNumberHigher} className={lowerNumberHigher ? 'on' : ''} onClick={() => setLowerNumberHigher(true)}>Lowest</button>
                        <button aria-pressed={!lowerNumberHigher} className={!lowerNumberHigher ? 'on' : ''} onClick={() => setLowerNumberHigher(false)}>Highest</button>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              <section className="tile proc-tile" aria-labelledby="proc-title">
                <div className="tile-top">
                  <h2 id="proc-title">Processes <span className="count">{processes.length}</span></h2>
                  <button className="btn btn-soft btn-sm" onClick={addProcess} disabled={processes.length >= LIMITS.processes} title={processes.length >= LIMITS.processes ? `Up to ${LIMITS.processes} processes` : undefined}><Plus size={16} /> Add process</button>
                </div>
                <div className="proc-scroll">
                  <table className="proc-table">
                    <thead>
                      <tr><th>Process</th><th>Arrival (AT)</th><th>Burst (BT)</th>{algorithm === 'PRIORITY' && <th>Priority</th>}<th><span className="sr-only">Remove</span></th></tr>
                    </thead>
                    <tbody>
                      {processes.map((p, i) => (
                        <tr key={i}>
                          <td><span className="pid"><i style={{ background: colorOf(pidOf(i)).bg }} />{pidOf(i)}</span></td>
                          <td><input aria-label={`${pidOf(i)} arrival time`} type="number" min="0" max={LIMITS.time} inputMode="numeric" value={p.arrivalTime} onChange={e => updateProcess(i, 'arrivalTime', e.target.value)} /></td>
                          <td><input aria-label={`${pidOf(i)} burst time`} type="number" min="1" max={LIMITS.time} inputMode="numeric" value={p.burstTime} onChange={e => updateProcess(i, 'burstTime', e.target.value)} /></td>
                          {algorithm === 'PRIORITY' && <td><input aria-label={`${pidOf(i)} priority`} type="number" min="0" max={LIMITS.priority} inputMode="numeric" value={p.priority} onChange={e => updateProcess(i, 'priority', e.target.value)} /></td>}
                          <td>
                            <button className="icon-btn" aria-label={`Remove ${pidOf(i)}`} title={`Remove ${pidOf(i)}`} onClick={() => removeProcess(i)} disabled={processes.length === 1}>
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="run-bar">
                  <div className="guide-slot">
                    <Mascot variant="compact" color={algoBot} size={52} mood={mascot.mood} action={mascot.action} seq={mascot.seq} {...poke} />
                  </div>
                  <p key={speech?.id ?? 'rule'} className={`bubble ${error || issues.length ? 'msg-err' : 'msg-ok'}`} role={error || issues.length ? 'alert' : 'status'}>
                    {error || (issues.length ? `${issues[0]}${issues.length > 1 ? ` (${issues.length - 1} more)` : ''}` : speech?.text ?? TIE_RULE)}
                  </p>
                  <button className="btn btn-primary" data-sound="none" disabled={issues.length > 0} onClick={runAll}>Run {selected.short} <Play size={16} /></button>
                </div>
              </section>
            </div>
          )}

          {view === 'loading' && (
            <div className="loading" role="status">
              <Mascot variant="full" color={algoBot} size={150} mood={mascot.mood} action={mascot.action} seq={mascot.seq} />
              <p>Scheduling {processes.length} processes with {selected.short}…</p>
              <div className="loader" aria-hidden="true"><i /><i /><i /><i /></div>
            </div>
          )}

          {view === 'results' && result && (
            <div className="results">
              <section className="tile res-top drop" style={{ '--i': 0 }}>
                <div className="res-bot">
                  <Mascot variant="compact" color={ALGO_BOT[run.algorithm]} size={56} mood={mascot.mood} action={mascot.action} seq={mascot.seq} {...poke} />
                </div>
                <div className="res-title">
                  <h1>{runAlgo.name}</h1>
                  <p>
                    {result.processes.length} processes · finished at time {result.makespan}
                    {run.algorithm === 'PRIORITY' && ` · ${run.priorityMode}, ${run.lowerNumberHigher ? 'lowest' : 'highest'} number wins`}
                  </p>
                  <p className="bubble res-bubble" role="status">Done! {runAlgo.short} finished {result.processes.length} processes at time {result.makespan}.</p>
                </div>
                <div className="res-actions no-print">
                  <button className="btn btn-ghost" onClick={() => setView('setup')}><ArrowLeft size={16} /> Edit setup</button>
                  <button className="btn btn-primary" onClick={exportPdf}><FileDown size={16} /> Export PDF</button>
                </div>
              </section>

              <section ref={ganttRef} className="tile res-gantt drop" style={{ '--i': 1 }} aria-labelledby="g-title">
                <h2 id="g-title">Gantt chart</h2>
                <Gantt result={result} />
              </section>

              <section className="tile res-avg drop" style={{ '--i': 2 }} aria-labelledby="a-title">
                <h2 id="a-title">Averages</h2>
                <dl className="avgs">
                  <div><dt>Turnaround (TAT)</dt><dd>{result.averages.turnaroundTime}</dd></div>
                  <div><dt>Waiting (WT)</dt><dd>{result.averages.waitingTime}</dd></div>
                  <div><dt>Response (RT)</dt><dd>{result.averages.responseTime}</dd></div>
                </dl>
              </section>

              <section className="tile res-table drop" style={{ '--i': 3 }} aria-labelledby="t-title">
                <details className="res-details" open={tableOpen} onToggle={e => setTableOpen(e.currentTarget.open)}>
                <summary><h2 id="t-title">Per-process results</h2></summary>
                <div className="table-scroll">
                  <table className="data">
                    <thead><tr><th>Process</th><th>AT</th><th>BT</th>{run.algorithm === 'PRIORITY' && <th>Priority</th>}<th>CT</th><th>TAT</th><th>WT</th><th>RT</th></tr></thead>
                    <tbody>
                      {result.processes.map((p, i) => (
                        <tr key={p.pid} className="row-drop" style={{ '--i': i }}>
                          <td><span className="pid-cell"><i style={{ background: colorOf(p.pid).bg }} />{p.pid}</span></td>
                          <td>{p.arrivalTime}</td>
                          <td>{p.burstTime}</td>
                          {run.algorithm === 'PRIORITY' && <td>{run.priorities[Number(p.pid.slice(1)) - 1]}</td>}
                          <td>{p.completionTime}</td>
                          <td>{p.turnaroundTime}</td>
                          <td>{p.waitingTime}</td>
                          <td>{p.responseTime}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="formula">TAT = CT − AT · WT = TAT − BT · RT = first start − AT</p>
                </details>
              </section>

              <section ref={cmpRef} className="tile res-cmp drop" style={{ '--i': 4 }} aria-labelledby="c-title">
                <h2 id="c-title">Comparison</h2>
                <table className="data cmp">
                  <thead><tr><th>Algorithm</th><th>TAT</th><th>WT</th><th>RT</th></tr></thead>
                  <tbody>
                    {algorithms.map((a, i) => {
                      const r = run.all[a.id];
                      const wt = r.averages.waitingTime;
                      return (
                        <tr key={a.id} className={a.id === run.algorithm ? 'mine' : ''}>
                          <td><span className="cmp-algo"><Mascot variant="head" color={ALGO_BOT[a.id]} size={22} track={false} />{a.short}</span>{wt === bestWait && <Trophy size={13} className="best-ico" aria-label="lowest waiting time" />}</td>
                          <td>{r.averages.turnaroundTime}</td>
                          <td className="wt-cell"><i style={{ width: `${maxWait ? (wt / maxWait) * 100 : 0}%`, '--i': i }} /><span>{wt}</span></td>
                          <td>{r.averages.responseTime}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="cmp-text">{compareText(run.all)}</p>
              </section>
            </div>
          )}
        </main>

        <aside className={`chat ${chatOpen ? 'open' : ''}`} aria-label="EmoBot guide">
          <div className="chat-head">
            <Mascot variant="head" color={algoBot} size={40} mood={mascot.mood} action={mascot.action} seq={mascot.seq} {...poke} />
            <div>
              <strong>EmoBot</strong>
              <span className={asking || answering ? 'status-live' : ''} aria-live="polite">{asking ? 'Thinking…' : answering ? 'Answering…' : 'Scheduling guide'}</span>
            </div>
            <button className="icon-btn chat-close" onClick={() => setChatOpen(false)} aria-label="Close chat"><X size={18} /></button>
          </div>
          <div className="chat-log" aria-live="polite">
            {chat.map((m, i) => (
              <div key={i} className={`msg msg-${m.from}`}>
                {m.pending
                  ? <span className="thinking"><span className="shimmer">Thinking</span><span className="typing" aria-hidden="true"><i /><i /><i /></span></span>
                  : m.typed
                    ? <Typed
                        text={m.text}
                        onTick={scrollChat}
                        onStart={() => m.answer && emit({ type: 'chat-typing' })}
                        onDone={() => {
                          setAnswering(false);
                          if (m.answer) emit({ type: m.kind === 'failed' || m.kind === 'rate-limited' ? 'chat-failed' : m.kind === 'unclear' ? 'chat-unclear' : 'chat-done' });
                        }}
                      />
                    : sentences(m.text).map((t, j) => <p key={j}>{t}</p>)}
              </div>
            ))}
            <div ref={chatEnd} />
          </div>
          <div className="chat-quick">
            {quickQuestions.map(q => <button key={q} onClick={() => ask(q)} disabled={asking}>{q}</button>)}
          </div>
          <form className="chat-input" onSubmit={e => { e.preventDefault(); ask(question); }}>
            <label className="sr-only" htmlFor="ask">Ask EmoBot</label>
            <input id="ask" value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask EmoBot…" maxLength={LIMITS.question} />
            <button type="submit" aria-label="Send question" disabled={asking}><Send size={16} /></button>
          </form>
          {gemini && <p className="chat-note">Your questions and process table are sent to Google Gemini. Schedules and metrics always come from the EmoBot engine.</p>}
        </aside>
        {chatOpen && <div className="scrim" onClick={() => setChatOpen(false)} />}
      </div>

      {welcome && <Welcome onClose={closeWelcome} bot={algoBot} onPick={b => pickAlgorithm(algorithms.find(a => a.id === BOT_ALGO[b]))} />}
    </div>
  );
}
