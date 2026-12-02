import { defineConfig, type Plugin } from 'vite';
import { openStore } from './src/core/store';
import { createLedgerApi } from './src/web/api';

function ledgerApiPlugin(): Plugin {
  const db = process.env.LEDGER_DB || 'ledger.json';
  const api = createLedgerApi(openStore(db));
  const handler = (req: any, res: any, next: any) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== '/api/ledger') return next();
    if (req.method === 'GET') {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(api.get()));
      return;
    }
    if (req.method === 'POST') {
      let raw = '';
      req.on('data', (c: Buffer) => (raw += c));
      req.on('end', () => {
        let body: unknown;
        try { body = JSON.parse(raw); } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, errors: ['invalid JSON body'] }));
          return;
        }
        const mode = url.searchParams.get('mode') === 'merge' ? 'merge' : 'replace';
        const result = api.post(body, { mode });
        res.statusCode = result.ok ? 200 : 422;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(result));
      });
      return;
    }
    res.statusCode = 405;
    res.end('method not allowed');
  };
  return {
    name: 'ledger-api',
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}

export default defineConfig({
  root: 'web',
  plugins: [ledgerApiPlugin()],
});
