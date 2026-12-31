import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig(({ mode }) => {
  // Load server secrets for local API handlers; these values are never added to the client bundle.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));
  return {
  plugins: [
    {
      name: 'agrovana-local-phase-suggestions-api',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url || '/', 'http://localhost');
          const isGenerate = url.pathname === '/api/phase-suggestions';
          const decisionMatch = url.pathname.match(/^\/api\/phase-suggestions\/([^/]+)\/decision$/);
          if (!isGenerate && !decisionMatch) return next();
          try {
            const chunks: Buffer[] = [];
            for await (const chunk of req) chunks.push(Buffer.from(chunk));
            const rawBody = Buffer.concat(chunks).toString('utf8');
            const apiReq = req as typeof req & { body?: unknown; query?: Record<string, string> };
            apiReq.body = rawBody ? JSON.parse(rawBody) : {};
            apiReq.query = decisionMatch ? { id: decodeURIComponent(decisionMatch[1]) } : {};
            const apiRes = res as typeof res & { status: (code: number) => any; json: (body: unknown) => any };
            apiRes.status = (code) => { res.statusCode = code; return apiRes; };
            apiRes.json = (body) => {
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify(body));
              return apiRes;
            };
            const modulePath = isGenerate
              ? '/api/_routes/phase-suggestions/index.ts'
              : '/api/_routes/phase-suggestions/decision.ts';
            const handlerModule = await server.ssrLoadModule(modulePath) as { default: (request: unknown, response: unknown) => Promise<unknown> };
            await handlerModule.default(apiReq, apiRes);
          } catch (error) {
            if (!res.headersSent) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Local API gagal diproses.' }));
            }
          }
        });
      },
    },
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  };
});
