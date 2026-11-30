// Pre-launch lock screen: the EmoBots guard the app until launch. Plain JS (no React) so the
// app's own code is never sent to locked visitors. The server (middleware + API) does the real gating.
import { initial, next, POSES, countdown } from './lockState.js';
import './lock.css';

const API = import.meta.env?.DEV ? 'http://127.0.0.1:5000' : '';
const LAUNCH_FALLBACK = 1796167800000; // Dec 2, 2026, 7:30 AM PHT, used only if the server can't be reached
const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);

const art = $('art');
const imgs = [$('img-a'), $('img-b')];
const say = $('say');
const pw = $('pw');
const eye = $('eye');
const go = $('go');
const form = $('team');
const err = $('pw-err');
// Errors live next to the field (announced, red border); the bubble stays playful.
const setError = text => { err.textContent = text; pw.setAttribute('aria-invalid', text ? 'true' : 'false'); };

// Preload every pose so switching never flickers or shifts the layout.
Object.values(POSES).forEach(src => { const i = new Image(); i.src = src; });

// ---- state machine → picture and words ----
let state = initial;
let shown = POSES.guarding;
let front = 0;
let showId = 0;
function show(src) {
  if (src === shown) return;
  shown = src;
  const id = ++showId;
  const back = imgs[1 - front];
  back.src = src;
  // Only the latest change swaps; an older one finishing late must not hide both pictures.
  const swap = () => { if (id !== showId) return; back.classList.add('is-front'); imgs[front].classList.remove('is-front'); front = 1 - front; };
  if (back.decode) back.decode().then(swap, swap); else swap();
}
function dispatch(event) {
  const was = state;
  state = next(state, event);
  if (state === was) return;
  show(POSES[state.pose]);
  if (state.say !== was.say) say.textContent = state.say;
  go.disabled = state.busy || state.done;
  form.classList.toggle('is-busy', state.busy);
}

// ---- server time and countdown ----
let offset = 0; // server clock minus this device's clock
let launchAt = LAUNCH_FALLBACK;
const nowServer = () => Date.now() + offset;
async function status() {
  const res = await fetch(`${API}/api/launch-status`, { cache: 'no-store' });
  const data = await res.json();
  offset = data.now - Date.now();
  launchAt = data.launchAt;
  return data;
}

const nums = Object.fromEntries([...document.querySelectorAll('.cd-num')].map(el => [el.dataset.unit, el]));
function paint() {
  const parts = countdown(launchAt - nowServer());
  for (const [unit, el] of Object.entries(nums)) {
    const text = String(parts[unit]).padStart(2, '0');
    if (el.textContent !== text) {
      el.textContent = text;
      if (!reduced) { el.classList.remove('roll'); void el.offsetWidth; el.classList.add('roll'); }
    }
  }
  return launchAt - nowServer();
}
let checking = false;
async function tick() {
  if (paint() > 0 || checking || state.done) return;
  checking = true; // countdown hit zero: ask the server, which has the final say
  try {
    const data = await status();
    if (data.launched) celebrateAndEnter('launched');
  } catch { /* try again next tick */ }
  checking = false;
}
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) status().then(tick, tick); });
status().then(data => { if (data.launched) window.location.replace('/'); else tick(); }, () => tick());

// ---- password form (behind the "Part of the team?" link) ----
const toggle = $('team-toggle');
const openTeam = open => {
  form.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  if (open) pw.focus(); else { setError(''); dispatch({ type: 'blur', empty: true }); toggle.focus(); }
};
toggle.addEventListener('click', () => openTeam(form.hidden));
form.addEventListener('keydown', e => { if (e.key === 'Escape' && !pw.value && !state.busy) openTeam(false); });
pw.addEventListener('focus', () => dispatch({ type: 'focus' }));
pw.addEventListener('blur', () => dispatch({ type: 'blur', empty: !pw.value }));
pw.addEventListener('input', () => { form.classList.remove('shake'); art.classList.remove('shake'); setError(''); dispatch({ type: 'type' }); });
eye.addEventListener('click', () => {
  const show = pw.type === 'password';
  pw.type = show ? 'text' : 'password';
  eye.setAttribute('aria-pressed', String(show));
  eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  eye.classList.toggle('is-on', show);
  dispatch({ type: 'reveal', shown: show });
  pw.focus();
});

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (state.busy || state.done) return;
  if (!pw.value) { setError('Type the team password first.'); pw.focus(); return; }
  dispatch({ type: 'submit' });
  try {
    const res = await fetch(`${API}/api/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw.value }),
    });
    if (res.ok) { celebrateAndEnter('success'); return; }
    const data = await res.json().catch(() => ({}));
    dispatch({ type: 'fail' });
    // Wrong password: the bots' bubble already says so; the field just turns red (and is described by the bubble).
    setError(res.status === 429 ? data.error || 'Too many tries. Wait a minute, then try again.' : '');
    pw.setAttribute('aria-invalid', 'true');
    shake();
    pw.select();
  } catch {
    dispatch({ type: 'fail' });
    setError("We couldn't reach the server. Check your connection and try again.");
    shake();
  }
});

function shake() {
  if (reduced) return;
  for (const el of [form, art]) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
}

function celebrateAndEnter(kind) {
  dispatch({ type: kind });
  art.classList.add('cheer');
  confetti();
  setTimeout(() => {
    document.body.classList.add('leaving');
    setTimeout(() => window.location.replace('/'), reduced ? 0 : 450);
  }, reduced ? 900 : 1700);
}

// ---- playful bits: poke, parallax, calm when idle ----
const LINES = ['Nothing gets past us!', "We're on guard duty!", 'Almost time!', 'See you at launch!'];
let lineIdx = -1;
$('art-btn').addEventListener('click', () => {
  if (state.done) return;
  lineIdx = (lineIdx + 1 + Math.floor(Math.random() * (LINES.length - 1))) % LINES.length;
  say.textContent = LINES[lineIdx];
  if (!reduced) { art.classList.remove('bounce'); void art.offsetWidth; art.classList.add('bounce'); }
});

if (!reduced) {
  let frame = 0;
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      art.style.setProperty('--px', `${(x * 14).toFixed(1)}px`);
      art.style.setProperty('--py', `${(y * 10).toFixed(1)}px`);
      art.style.setProperty('--rot', `${(x * 3).toFixed(2)}deg`);
    });
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    art.style.setProperty('--px', '0px'); art.style.setProperty('--py', '0px'); art.style.setProperty('--rot', '0deg');
  });
}

let idleTimer = 0;
const wake = () => { document.body.classList.remove('calm'); clearTimeout(idleTimer); idleTimer = setTimeout(() => document.body.classList.add('calm'), 20000); };
['pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach(t => window.addEventListener(t, wake, { passive: true }));
wake();

// ---- Google-coloured confetti ----
function confetti() {
  if (reduced) return;
  const canvas = $('confetti');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colors = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];
  const bits = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
    w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, c: colors[Math.floor(Math.random() * 4)],
  }));
  const end = performance.now() + 2200;
  const draw = t => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const b of bits) {
      b.vy += 0.38; b.x += b.vx; b.y += b.vy; b.r += b.vr; b.vx *= 0.99;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
    }
    if (t < end) requestAnimationFrame(draw); else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(draw);
}
