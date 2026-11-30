// Pre-launch gate decision for the Vercel Routing Middleware (middleware.js). Mirrors backend/gate.py.
// Token = "<expiry ms>.<hex HMAC-SHA256('team:<expiry ms>', TEAM_SESSION_SECRET)>".

// December 2, 2026, 7:30 AM Asia/Manila (UTC+8) = 2026-12-01 23:30 UTC.
export const LAUNCH_AT_MS = 1796167800000;
const COOKIE = 'emobot_team';

// What a locked visitor may still load: the lock page, its own bundle and pictures, and the two gate APIs.
const OPEN = [/^\/lock\.html$/, /^\/assets\/lock-[\w-]+\.(js|css)$/, /^\/brand\/lock\//, /^\/favicon\.svg$/, /^\/api\/launch-status$/, /^\/api\/unlock$/];

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

export async function validToken(token, secret, now) {
  if (!secret || !token || !token.includes('.')) return false;
  const [exp, sig] = token.split('.', 2);
  if (!/^\d+$/.test(exp) || Number(exp) <= now) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`team:${exp}`)));
  if (expected.length !== sig.length) return false;
  let diff = 0; // constant-time compare
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

const cookieValue = (header, name) => (header || '').split(/;\s*/).find(c => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? '';

// 'pass' = serve normally · 'lock' = show the lock page · 'deny' = 403 for the API · 'home' = launched, leave the lock page
export async function decide({ path, cookie, now, env }) {
  const on = ['1', 'true', 'yes'].includes(String(env.LAUNCH_GATE || '').toLowerCase());
  const launchAt = Number(env.LAUNCH_AT_MS) || LAUNCH_AT_MS;
  if (!on || now >= launchAt) return on && path === '/lock.html' ? 'home' : 'pass';
  if (OPEN.some(re => re.test(path))) return 'pass';
  if (await validToken(cookieValue(cookie, COOKIE), env.TEAM_SESSION_SECRET, now)) return 'pass';
  return path.startsWith('/api/') ? 'deny' : 'lock';
}
