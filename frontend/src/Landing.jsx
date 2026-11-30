import React, { useEffect } from 'react';
import { ArrowRight, ChevronDown, FileDown, Play } from 'lucide-react';
import { SoundToggle, ThemeToggle } from './Controls.jsx';
import Mascot from './mascot/Mascot.jsx';
import Wordmark from './Wordmark.jsx';
import './landing.css';

// Demo numbers: the default P1–P3 set, as computed by the engine (FCFS run).
const demoBlocks = [
  { pid: 'P1', len: 5, color: '#0B57D0', ink: '#FFFFFF' },
  { pid: 'P2', len: 3, color: '#FBBC05', ink: '#1F1F1F' },
  { pid: 'P3', len: 1, color: '#137333', ink: '#FFFFFF' },
];

const demoWaits = [
  { id: 'FCFS', wt: 3.33 },
  { id: 'SJF', wt: 2.67 },
  { id: 'SRTF', wt: 1.67 },
  { id: 'Priority', wt: 3.33 },
];


const faqs = [
  { q: 'Do I need an account?', a: 'No. Open the simulator and start. Nothing to sign up for.' },
  { q: 'What do AT, BT, CT, TAT, WT and RT mean?', a: 'Arrival Time, Burst Time (CPU time needed), Completion Time, Turnaround Time (CT − AT), Waiting Time (TAT − BT) and Response Time (first start − AT).' },
  { q: 'How are ties broken?', a: 'The process that arrived earlier goes first. If they arrived together, the lower process number goes first.' },
  { q: 'Is EmoBot an AI chatbot?', a: 'Its chat can use Google Gemini to explain your results; otherwise it answers from fixed rules. Either way, every schedule and metric is calculated by the EmoBot Python engine, never by the AI.' },
  { q: 'How do I save my results?', a: 'On the results screen, press Export PDF and choose Save as PDF in the print dialog.' },
  { q: 'It says it cannot reach the engine.', a: 'The calculations run in a small Python server. If you run EmoBot on your own computer, start it with python app.py in the backend folder, then try again.' },
];

// The glow follows the pointer while it hovers a glow field (CSS does the rest).
const trackGlow = e => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
  e.currentTarget.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
};

// Sections slide in once as they scroll into view (skipped under reduced motion).
function useReveal() {
  useEffect(() => {
    const root = document.documentElement;
    const els = [...document.querySelectorAll('[data-reveal]')];
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      els.forEach(e => e.setAttribute('data-shown', ''));
      document.querySelectorAll('.how li').forEach(li => li.classList.add('lit')); // still: show the finished line
      document.querySelector('.how')?.style.setProperty('--p', '1');
      return undefined;
    }
    root.classList.add('reveal-on');
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.setAttribute('data-shown', ''); io.unobserve(en.target); } // an attribute, not a class: React re-renders className and would wipe it
    }), { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => io.observe(e));

    // The How-it-works line fills as you scroll and lights each step it passes.
    const how = document.querySelector('.how');
    const steps = how ? [...how.querySelectorAll('li')] : [];
    const clamp = v => Math.min(1, Math.max(0, v));
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!how) return;
      const r = how.getBoundingClientRect();
      const p = clamp((window.innerHeight * 0.85 - r.top) / (r.height + window.innerHeight * 0.3));
      how.style.setProperty('--p', p.toFixed(3));
      steps.forEach((li, i) => li.classList.toggle('lit', p >= i / steps.length + 0.05));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      io.disconnect();
      root.classList.remove('reveal-on');
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
}

export default function Landing({ theme, onToggleTheme, bot, meet }) {
  useReveal();
  return (
    <div className="landing">
      <header className="nav">
        <a className="brand" href="#" aria-label="EmoBot home"><Wordmark size={28} /></a>
        <nav aria-label="Main">
          <a href="#app">Simulator</a>
          <a href="#how">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="nav-tools">
          <SoundToggle />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <a className="btn btn-primary btn-pill nav-cta" href="#app">Start Simulating</a>
        </div>
      </header>

      <div className="glow-field hero-field" onPointerMove={trackGlow}>
        <section className="hero">
          <div className="hero-copy">
            <h1 className="hero-in" style={{ '--i': 0 }}>CPU scheduling doesn’t have to be <span>confusing</span>.</h1>
            <p className="hero-sub hero-in" style={{ '--i': 1 }}>Meet the EmoBots, your study buddies for CPU scheduling. Run the algorithms, watch every process on the timeline, get your results instantly, and learn the ideas one step at a time.</p>
            <div className="hero-cta hero-in" style={{ '--i': 2 }}>
              <a className="btn btn-primary btn-pill btn-lg" href="#app">Start Simulating <Play size={18} aria-hidden="true" /></a>
              <a className="btn btn-outline btn-pill btn-lg" href="#meet">Meet the EmoBots</a>
            </div>
            <p className="hero-note hero-in" style={{ '--i': 3 }}>Free to use. No sign-ups. Learn at your own pace.</p>
          </div>
          <div className="hero-art hero-in" style={{ '--i': 1 }}>
            <img src="/brand/emobots-hero.webp" width="1536" height="1024" fetchpriority="high" alt="The four EmoBots in Blue, Red, Yellow and Green, ready to help" />
          </div>
        </section>
      </div>

      <section className="section" id="features" aria-labelledby="features-title">
        <h2 id="features-title" data-reveal>Everything you need, in one place</h2>
        <div className="bento">
          <article className="tile b-algos" data-reveal style={{ '--d': 0 }}>
            <h3>Four schedulers.<br /><span>One click apart.</span></h3>
            <ul className="algo-big">
              {[['FCFS', 'blue', 'First come, first served'], ['SJF', 'red', 'Shortest job first'], ['SRTF', 'yellow', 'Shortest remaining time'], ['Priority', 'green', 'Preemptive or not']].map(([name, b, text]) => (
                <li key={name}><Mascot variant="head" color={b} size={36} track={false} /><span><b>{name}</b>{text}</span></li>
              ))}
            </ul>
          </article>
          <article className="tile b-bot" data-reveal style={{ '--d': 1 }}>
            <Mascot color={bot} size={120} mood="happy" />
            <h3>One EmoBot per algorithm.</h3>
            <p>Blue runs FCFS, Red runs SJF, Yellow runs SRTF and Green runs Priority. They tell you what went right or wrong.</p>
          </article>
          <article className="tile b-metrics" data-reveal style={{ '--d': 0 }}>
            <h3>Every metric, per process.</h3>
            <p>CT, TAT, WT and RT for each process, plus the averages and the formulas under the table.</p>
          </article>
          <article className="tile b-compare" data-reveal style={{ '--d': 1 }}>
            <h3>Compare all four.</h3>
            <div className="bars" aria-label="Average waiting time by algorithm for the sample processes">
              {demoWaits.map((d, i) => (
                <div key={d.id} className="bar-row">
                  <span>{d.id}</span>
                  <i style={{ width: `${(d.wt / 3.33) * 100}%`, '--i': i }} className={d.id === 'SRTF' ? 'best' : ''} />
                  <b>{d.wt}</b>
                </div>
              ))}
            </div>
            <p>Average waiting time on the same processes.</p>
          </article>
          <article className="tile b-pdf" data-reveal style={{ '--d': 2 }}>
            <FileDown size={44} strokeWidth={1.6} />
            <h3>One-page PDF.</h3>
            <p>Export the Gantt chart, table and comparison for your report.</p>
          </article>
        </div>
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
        <h2 id="how-title" data-reveal>Three steps. That’s it.</h2>
        <ol className="how">
          <li className="tile" data-reveal style={{ '--d': 0 }}><span className="how-n">1</span><h3>Pick an algorithm.</h3><p>FCFS, SJF, SRTF or Priority.</p></li>
          <li className="tile" data-reveal style={{ '--d': 1 }}><span className="how-n">2</span><h3>Enter processes.</h3><p>Arrival, burst and priority. IDs are numbered for you.</p></li>
          <li className="tile" data-reveal style={{ '--d': 2 }}><span className="how-n">3</span><h3>Run and compare.</h3><p>Read the results, then export a PDF.</p></li>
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
        <div className="closer glow-field" data-reveal onPointerMove={trackGlow}>
          <img className="closer-art" src="/brand/emobots-study.webp" width="1536" height="1024" loading="lazy" alt="The four EmoBots studying together with books, a laptop and a phone" />
          <div className="closer-copy">
            <h2>Ready to start?</h2>
            <p>Simulate, compare and understand CPU scheduling with the EmoBots.</p>
            <a className="btn btn-primary btn-pill btn-lg" href="#app">Start Simulating <ArrowRight size={18} aria-hidden="true" /></a>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <Wordmark size={24} />
            <p>A free CPU scheduling simulator with four study buddies. Made for students learning operating systems.</p>
          </div>
          <nav className="footer-col" aria-label="Product">
            <h2>Product</h2>
            <a href="#app">Simulator</a>
            <a href="#meet">Meet the EmoBots</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="footer-col">
            <h2>Developers</h2>
            <p>Made by AmbotSaEmo, a student developer group.</p>
            <a href="https://github.com/benzeldelmo/EmoBot" target="_blank" rel="noreferrer">GitHub repository</a>
            <a href="https://github.com/benzeldelmo/EmoBot/issues" target="_blank" rel="noreferrer">Contact us (GitHub issues)</a>
          </div>
          <nav className="footer-col" aria-label="Legal">
            <h2>Legal</h2>
            <a href="#privacy">Privacy Policy</a>
            <a href="#terms">Terms of Use</a>
          </nav>
        </div>
        <p className="footer-base">© 2026 AmbotSaEmo · EmoBots</p>
      </footer>
    </div>
  );
}
