import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Two pages: the app (index.html) and the pre-launch lock screen (lock.html). The lock page's
// files are named lock-*.js/css so the Vercel middleware can serve them while the app stays locked.
export default defineConfig({
  build: {
    modulePreload: { polyfill: false }, // a shared polyfill chunk would be blocked on the lock page
    rollupOptions: {
      input: { index: resolve(import.meta.dirname, 'index.html'), lock: resolve(import.meta.dirname, 'lock.html') },
    },
  },
});
