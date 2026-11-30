import React, { useEffect } from 'react';
import { ArrowRight, ChevronDown, FileDown, Play, Scale, Sparkles } from 'lucide-react';
import { SoundToggle, ThemeToggle } from './Controls.jsx';
import Mascot from './mascot/Mascot.jsx';
import HeroCluster from './mascot/HeroCluster.jsx';
import './landing.css';

// Demo numbers: the default P1–P3 set, as computed by the engine (FCFS run).
const demoBlocks = [
  { pid: 'P1', len: 5, color: '#0B57D0', ink: '#FFFFFF' },
  { pid: 'P2', len: 3, color: '#FBBC05', ink: '#1F1F1F' },
  { pid: 'P3', len: 1, color: '#137333', ink: '#FFFFFF' },
];

const features = [
  { icon: Play, title: 'Simulate four algorithms', text: 'FCFS, SJF, SRTF and Priority, with an exact Gantt chart.', tone: 'blue' },
  { icon: Scale, title: 'Compare them side by side', text: 'Every metric per process, and which algorithm waits least.', tone: 'red' },
  { icon: FileDown, title: 'Export a one-page PDF', text: 'The chart, table and comparison, ready for your report.', tone: 'green' },
];

const steps = [
  { bot: 'blue', title: 'Add processes', text: 'Arrival and burst times. IDs are numbered for you.' },
  { bot: 'red', title: 'Choose an algorithm', text: 'FCFS, SJF, SRTF or Priority.' },
  { bot: 'yellow', title: 'Run and learn', text: 'Read the schedule, compare, and ask EmoBot why.' },
];

const faqs = [
  { q: 'Do I need an account?', a: 'No. Open the simulator and start. Nothing to sign up for.' },
  { q: 'What do AT, BT, CT, TAT, WT and RT mean?', a: 'Arrival Time, Burst Time (CPU time needed), Completion Time, Turnaround Time (CT − AT), Waiting Time (TAT − BT) and Response Time (first start − AT).' },
  { q: 'How are ties broken?', a: 'The process that arrived earlier goes first. If they arrived together, the lower process number goes first.' },
  { q: 'Is EmoBot an AI chatbot?', a: 'Its chat can use Google Gemini to explain your results; otherwise it answers from fixed rules. Either way, every schedule and metric is calculated by the EmoBot Python engine, never by the AI.' },
  { q: 'How do I save my results?', a: 'On the results screen, press Export PDF and choose Save as PDF in the print dialog.' },
  { q: 'It says it cannot reach the engine.', a: 'The calculations run in a small Python server. If you run EmoBot on your own computer, start it with python app.py in the backend folder, then try again.' },
];

// Sections slide in once as they scroll into view (skipped under reduced motion).
function useReveal() {
  useEffect(() => {
    const root = document.documentElement;
    const els = [...document.querySelectorAll('[data-reveal]')];
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      els.forEach(e => e.classList.add('in'));
      return undefined;
    }
    root.classList.add('reveal-on');
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => io.observe(e));
    return () => { io.disconnect(); root.classList.remove('reveal-on'); };
  }, []);
}

export default function Landing({ theme, onToggleTheme, bot, meet }) {
  useReveal();
  return (
    <div className="landing">
      <header className="nav">
        <a className="brand" href="#">
          <Mascot variant="icon" color={bot} size={34} track={false} />
          <strong>EmoBot</strong>
        </a>
        <nav aria-label="Main">
          <a href="#app">Simulator</a>
          <a href="#how">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="nav-tools">
          <SoundToggle />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <a className="btn btn-primary btn-pill nav-cta" href="#app">Start simulating</a>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="hero-badge hero-in" style={{ '--i': 0 }}><Sparkles size={16} aria-hidden="true" /> CPU scheduling learning buddy</p>
          <h1 className="hero-in" style={{ '--i': 1 }}>CPU scheduling, made <span>visible</span>.</h1>
          <p className="hero-sub hero-in" style={{ '--i': 2 }}>Add processes, pick an algorithm, and watch the schedule take shape. Four EmoBots help you understand every number.</p>
          <div className="hero-cta hero-in" style={{ '--i': 3 }}>
            <a className="btn btn-primary btn-pill btn-lg" href="#app">Start simulating <Play size={18} aria-hidden="true" /></a>
            <a className="btn btn-outline btn-pill btn-lg" href="#how">See how it works</a>
          </div>
          <p className="tagline hero-in" style={{ '--i': 4 }}>“Ambot sa imo, EmoBot na ang bahala!”</p>
        </div>
        <div className="hero-art hero-in" style={{ '--i': 2 }}>
          <HeroCluster />
          <p className="cluster-hint" aria-hidden="true"><span className="hint-mouse">Hover, click, or drag Blue Bot</span><span className="hint-touch">Tap a bot, or drag Blue Bot</span></p>
        </div>
      </section>

      <section className="strip" aria-label="What you can do">
        {features.map(({ icon: Icon, title, text, tone }) => (
          <article key={title} className={`strip-item tone-${tone}`} data-reveal>
            <span className="strip-icon"><Icon size={22} aria-hidden="true" /></span>
            <div><h2>{title}</h2><p>{text}</p></div>
          </article>
        ))}
      </section>

      <section className="section" id="demo" aria-labelledby="demo-title">
        <h2 id="demo-title" data-reveal>See it in action</h2>
        <div className="win" data-reveal aria-hidden="true">
          <div className="win-bar"><span>EmoBot · FCFS results</span></div>
          <div className="win-body">
            <div className="mini-bento">
              <div className="mt mt-timeline">
                <b className="mt-title">Gantt chart</b>
                <div className="mini-tl">
                  {demoBlocks.map(b => <div key={b.pid} className="mini-block" style={{ flexGrow: b.len, background: b.color, color: b.ink }}>{b.pid}</div>)}
                </div>
                <div className="mini-ticks"><span style={{ flexGrow: 5 }}>0</span><span style={{ flexGrow: 3 }}>5</span><span style={{ flexGrow: 1 }}>8</span><span>9</span></div>
              </div>
              <div className="mt mt-stat"><small>Average TAT</small><b>6.33</b></div>
              <div className="mt mt-stat"><small>Average WT</small><b>3.33</b></div>
              <div className="mt mt-chat">
                <Mascot variant="head" color={bot} size={36} track={false} />
                <p>P3 waited 6 units. It arrived last, so FCFS ran it last.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {meet}

      <section className="section" id="how" aria-labelledby="how-title">
        <h2 id="how-title" data-reveal>How it works</h2>
        <ol className="how">
          {steps.map((s, i) => (
            <li key={s.title} className={`how-step tone-${s.bot}`} data-reveal style={{ '--d': i }}>
              <Mascot color={s.bot} variant="compact" size={64} track={false} mood="happy" />
              <div><h3><span className="how-n" aria-hidden="true">{i + 1}</span>{s.title}</h3><p>{s.text}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="section" id="faq" aria-labelledby="faq-title">
        <h2 id="faq-title" data-reveal>Questions</h2>
        <div className="faq" data-reveal>
          {faqs.map(f => (
            <details key={f.q}>
              <summary>{f.q}<ChevronDown size={20} aria-hidden="true" /></summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="closer" data-reveal>
          <div className="closer-bots" aria-hidden="true">
            {['red', 'blue', 'yellow', 'green'].map((b, i) => (
              <Mascot key={b} color={b} size={i === 1 ? 120 : 92} pose={i === 1 ? 'wave' : 'cheer'} mood={i === 2 ? 'playful' : 'happy'} track={false} />
            ))}
          </div>
          <div className="closer-copy">
            <h2>Ready to start?</h2>
            <p>Simulate, compare and understand CPU scheduling with EmoBot.</p>
            <a className="btn btn-primary btn-pill btn-lg" href="#app">Start simulating <ArrowRight size={18} aria-hidden="true" /></a>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-inner">
          <span>EmoBot · made by AmbotSaEmo</span>
          <nav aria-label="Footer">
            <a href="#app">Simulator</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
