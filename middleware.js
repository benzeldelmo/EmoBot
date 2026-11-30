// Vercel Routing Middleware: runs before every page, file and API request.
// Before launch, visitors without a valid team cookie only get the lock page (see edge/gate.mjs).
import { decide } from './edge/gate.mjs';

export default async function middleware(request) {
  const url = new URL(request.url);
  const verdict = await decide({ path: url.pathname, cookie: request.headers.get('cookie'), now: Date.now(), env: process.env });
  if (verdict === 'lock') return new Response(null, { headers: { 'x-middleware-rewrite': new URL('/lock.html', url).toString(), 'cache-control': 'no-store' } });
  if (verdict === 'deny') return Response.json({ error: "EmoBots isn't open yet.", code: 'locked' }, { status: 403 });
  if (verdict === 'home') return Response.redirect(new URL('/', url), 307);
  return new Response(null, { headers: { 'x-middleware-next': '1' } });
}
