// Lightweight local stand-in for `vercel dev` — runs the same handler
// functions directly over plain Node http, with no Vercel account/login
// required. Good enough for local testing; use `vercel dev` or a real
// deployment for anything that needs to behave exactly like production.
import { config } from 'dotenv';
import { join } from 'path';
import http from 'http';
import { URL } from 'url';

config({ path: join(__dirname, '.env.local') });

const routes: Record<string, () => Promise<any>> = {
  '/api/ask': () => import('./src/ask').then((m) => m.default),
  '/api/register-token': () => import('./src/register-token').then((m) => m.default),
  '/api/send-reminder': () => import('./src/send-reminder').then((m) => m.default),
  '/api/delete-account': () => import('./src/delete-account').then((m) => m.default),
  '/api/dev-login': () => import('./src/dev-login').then((m) => m.default),
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
  const loadHandler = routes[url.pathname];

  if (!loadHandler) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Not found' }));
    return;
  }

  let raw = '';
  for await (const chunk of req) raw += chunk;
  let body: any = {};
  try { body = raw ? JSON.parse(raw) : {}; } catch { /* leave as {} */ }

  const vercelReq = Object.assign(req, {
    body,
    query: Object.fromEntries(url.searchParams),
  });

  const vercelRes = Object.assign(res, {
    status(code: number) {
      res.statusCode = code;
      return vercelRes;
    },
    json(data: unknown) {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(data));
      return vercelRes;
    },
  });

  try {
    const handler = await loadHandler();
    await handler(vercelReq, vercelRes);
  } catch (err) {
    console.error(`[dev-server] ${url.pathname}`, err);
    if (!res.writableEnded) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Internal error' }));
    }
  }
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Dev API server listening on http://localhost:${PORT}`);
  console.log('Routes:', Object.keys(routes).join(', '));
});
