import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { decide } from '../edge/gate.mjs';

// backend/.env (git-ignored) holds the gate settings for local runs, same names as on Vercel.
function backendEnv() {
  try {
    return Object.fromEntries(readFileSync(resolve(import.meta.dirname, '../backend/.env'), 'utf8')
      .split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#') && l.includes('='))
      .map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
  } catch { return {}; }
}

// Local copy of the Vercel middleware: before launch, the app's own address shows the lock screen
// unless you have the team cookie. (Pages only; the API is gated by the Flask backend.)
function devLaunchGate() {
  return {
    name: 'dev-launch-gate',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url.split('?')[0];
        if (!['/', '/index.html', '/lock.html'].includes(path)) return next();
        const verdict = await decide({ path, cookie: req.headers.cookie, now: Date.now(), env: { ...backendEnv(), ...process.env } });
        if (verdict === 'lock') req.url = '/lock.html';
        if (verdict === 'home') { res.statusCode = 307; res.setHeader('Location', '/'); return res.end(); }
        return next();
      });
    },
  };
}

// Two pages: the app (index.html) and the pre-launch lock screen (lock.html). The lock page's
// files are named lock-*.js/css so the Vercel middleware can serve them while the app stays locked.
export default defineConfig({
  plugins: [devLaunchGate()],
  // Same-origin /api in development too, so the team cookie works exactly as on Vercel.
  server: { proxy: { '/api': 'http://127.0.0.1:5000' } },
  build: {
    modulePreload: { polyfill: false }, // a shared polyfill chunk would be blocked on the lock page
    rollupOptions: {
      input: { index: resolve(import.meta.dirname, 'index.html'), lock: resolve(import.meta.dirname, 'lock.html') },
    },
  },
});
