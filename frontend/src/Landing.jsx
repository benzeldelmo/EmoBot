import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, FileDown } from 'lucide-react';
import { SoundToggle, ThemeToggle } from './Controls.jsx';
import Mascot from './mascot/Mascot.jsx';
import Family from './mascot/Family.jsx';
import { prefersReducedMotion } from './mascot/useGaze.js';

// A small robot peeks in from the right edge of the closing banner once, when it scrolls into view.
function Peek({ bot }) {
  const ref = useRef(null);
  const [seq, setSeq] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { setSeq(1); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <span ref={ref} className="peek" aria-hidden="true">
      {seq > 0 && <Mascot color={bot} variant="compact" size={64} mood="curious" action="peek" seq={seq} />}
    </span>
  );
}

// Demo numbers: the default P1–P3 set, as computed by the engine (FCFS run + average WT per algorithm).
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
  { q: 'Is EmoBot an AI chatbot?', a: 'Its chat can use Google Gemini to explain your results when a Gemini API key is set up; otherwise it answers from fixed rules. Either way, every schedule and metric is calculated by the EmoBot Python engine, never by the AI.' },
  { q: 'How do I save my results?', a: 'On the results screen, press Export PDF and choose Save as PDF in the print dialog.' },
  { q: 'It says it cannot reach the engine.', a: 'The calculations run in a small Python server on your computer. Start it with python app.py in the backend folder, then try again.' },
];

function useScrollScenes() {
  useEffect(() => {
    const root = document.documentElement;
    const els = [...document.querySelectorAll('[data-reveal]')];
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);
    if (still) { els.forEach(e => e.classList.add('in')); return; }
    root.classList.add('reveal-on');
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => io.observe(e));

    // Scroll-linked: the hero shot grows to full size, the step line fills and lights each step.
    const shot = document.querySelector('.hero-shot');
    const how = document.querySelector('.how');
    const steps = how ? [...how.querySelectorAll('li')] : [];
    const clamp = v => Math.min(1, Math.max(0, v));
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      if (shot) shot.style.setProperty('--s', (0.9 + 0.1 * clamp((vh - shot.getBoundingClientRect().top) / (vh * 0.85))).toFixed(3));
      if (how) {
        const r = how.getBoundingClientRect();
        const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
        how.style.setProperty('--p', p.toFixed(3));
        steps.forEach((li, i) => li.classList.toggle('lit', p >= i / steps.length + 0.05));
      }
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

export default function Landing({ theme, onToggleTheme, bot }) {
  useScrollScenes();
  return (
    <div className="landing">
      <header className="nav">
        <a className="brand" href="#">
          <Mascot variant="icon" color={bot} size={30} track={false} />
          <strong>EmoBot</strong>
        </a>
        <nav aria-label="Main">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="nav-tools">
          <SoundToggle />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <a className="btn btn-primary btn-pill btn-sm" href="#app">Open simulator</a>
        </div>
      </header>

      <section className="hero">
        <h1 className="hero-in" style={{ '--i': 0 }}>CPU scheduling,<br />made visible.</h1>
        <p className="hero-in" style={{ '--i': 1 }}>EmoBot is an interactive learning assistant and simulator for CPU scheduling algorithms. Add processes and get the Gantt chart and every metric. Free, no sign-up.</p>
        <div className="hero-cta hero-in" style={{ '--i': 2 }}>
          <a className="btn btn-primary btn-pill" href="#app">Start simulating</a>
          <a className="link-more" href="#how">See how it works <ChevronRight size={18} /></a>
        </div>
        <p className="tagline hero-in" style={{ '--i': 3 }}>“Ambot sa imo, EmoBot na ang bahala!”</p>

        <div className="hero-family hero-in" style={{ '--i': 4 }}>
          <Family size={92} />
          <p className="family-hint"><span className="hint-mouse">Move your cursor around us · drag Blue Bot</span><span className="hint-touch">Tap and drag Blue Bot</span></p>
        </div>

        <div className="hero-shot hero-in" style={{ '--i': 5 }} aria-hidden="true">
          <div className="win">
            <div className="win-bar"><i /><i /><i /><span>EmoBot · FCFS results</span></div>
            <div className="win-body">
              <div className="mini-bento">
                <div className="mt mt-timeline">
                  <b className="mt-title">Gantt chart</b>
                  <div className="mini-tl">
                    {demoBlocks.map((b, i) => (
                      <div key={b.pid} className="mini-block" style={{ flexGrow: b.len, background: b.color, color: b.ink, animationDelay: `${0.7 + i * 0.3}s` }}>{b.pid}</div>
                    ))}
                  </div>
                  <div className="mini-ticks"><span style={{ flexGrow: 5 }}>0</span><span style={{ flexGrow: 3 }}>5</span><span style={{ flexGrow: 1 }}>8</span><span>9</span></div>
                </div>
                <div className="mt mt-stat"><small>Average TAT</small><b>6.33</b></div>
                <div className="mt mt-stat"><small>Average WT</small><b>3.33</b></div>
                <div className="mt mt-chat">
                  <Mascot variant="head" color={bot} size={32} track={false} />
                  <p>P3 waited 6 units. It arrived last, so FCFS ran it last.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="features" aria-labelledby="features-title">
        <h2 id="features-title" data-reveal>Everything the project asks for.</h2>
        <div className="bento">
          <article className="tile b-algos" data-reveal style={{ '--d': 0 }}>
            <h3>Four schedulers.<br /><span>One click apart.</span></h3>
            <ul className="algo-big">
              <li><b>FCFS</b>First come, first served</li>
              <li><b>SJF</b>Shortest job first</li>
              <li><b>SRTF</b>Shortest remaining time</li>
              <li><b>Priority</b>Preemptive or not</li>
            </ul>
          </article>
          <article className="tile b-bot" data-reveal style={{ '--d': 1 }}>
            <Mascot color={bot} size={120} mood="happy" />
            <h3>Meet your EmoBot.</h3>
            <p>Pick Blue, Red, Yellow or Green. It guides you, reacts to your runs, and answers with Gemini.</p>
          </article>
          <article className="tile b-metrics" data-reveal style={{ '--d': 0 }}>
            <p className="kicker-big">CT · TAT · WT · RT</p>
            <h3>Every metric, per process.</h3>
            <p>Plus the averages, with the formulas right under the table.</p>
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

      <section className="section" id="how" aria-labelledby="how-title">
        <h2 id="how-title" data-reveal>Three steps. That’s it.</h2>
        <ol className="how">
          <li className="tile" data-reveal style={{ '--d': 0 }}><span className="how-n">1</span><h3>Pick an algorithm.</h3><p>FCFS, SJF, SRTF or Priority.</p></li>
          <li className="tile" data-reveal style={{ '--d': 1 }}><span className="how-n">2</span><h3>Enter processes.</h3><p>Arrival, burst and priority. IDs are numbered for you.</p></li>
          <li className="tile" data-reveal style={{ '--d': 2 }}><span className="how-n">3</span><h3>Run and compare.</h3><p>Read the results, then export a PDF.</p></li>
        </ol>
      </section>

      <section className="section" id="faq" aria-labelledby="faq-title">
        <h2 id="faq-title" data-reveal>Questions.</h2>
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
          <Mascot variant="head" color={bot} size={88} mood="happy" />
          <Peek bot={bot === 'green' ? 'yellow' : 'green'} />
          <h2>Ready when you are.</h2>
          <a className="btn btn-primary btn-pill" href="#app">Start simulating <ArrowRight size={18} /></a>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-inner">
          <span>EmoBot · AmbotSaEmo · PT 101 Topic 1: CPU Scheduling</span>
          <nav aria-label="Footer">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
            <a href="#app">Simulator</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
