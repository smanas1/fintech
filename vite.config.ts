import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

interface VercelLikeRequest extends IncomingMessage {
  query: Record<string, string | string[]>;
  body: unknown;
}

interface VercelLikeResponse extends ServerResponse {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => VercelLikeResponse;
  send: (data: unknown) => VercelLikeResponse;
}

function readRawBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer | string) => {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    });
    req.on('end', () => {
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

function parseQuery(searchParams: URLSearchParams): Record<string, string | string[]> {
  const query: Record<string, string | string[]> = {};
  for (const [key, value] of searchParams.entries()) {
    const existing = query[key];
    if (existing === undefined) {
      query[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      query[key] = [existing, value];
    }
  }
  return query;
}

function attachResponseHelpers(res: ServerResponse): VercelLikeResponse {
  const wrapped = res as VercelLikeResponse;

  wrapped.status = (code: number) => {
    wrapped.statusCode = code;
    return wrapped;
  };

  wrapped.json = (data: unknown) => {
    if (!wrapped.headersSent) {
      wrapped.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    wrapped.end(JSON.stringify(data));
    return wrapped;
  };

  wrapped.send = (data: unknown) => {
    if (data === undefined || data === null) {
      wrapped.end();
      return wrapped;
    }
    if (typeof data === 'object' && !Buffer.isBuffer(data)) {
      return wrapped.json(data);
    }
    wrapped.end(data);
    return wrapped;
  };

  return wrapped;
}

function localVercelApiPlugin(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '');
  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }

  return {
    name: 'local-vercel-api-middleware',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url ?? '/';
        if (!rawUrl.startsWith('/api/')) {
          return next();
        }

        const apiRes = attachResponseHelpers(res);

        try {
          const parsedUrl = new URL(rawUrl, 'http://localhost');
          const relativePath = parsedUrl.pathname
            .replace(/^\/api\//, '')
            .replace(/\/+$/, '');

          if (
            !relativePath ||
            relativePath.includes('..') ||
            relativePath.startsWith('_') ||
            relativePath.includes('/_')
          ) {
            return apiRes.status(404).json({ error: 'API route not found' });
          }

          const filePath = path.resolve(process.cwd(), 'api', `${relativePath}.ts`);
          if (!fs.existsSync(filePath)) {
            return apiRes.status(404).json({ error: 'API route not found' });
          }

          const apiReq = req as VercelLikeRequest;
          apiReq.query = parseQuery(parsedUrl.searchParams);

          const method = (req.method ?? 'GET').toUpperCase();
          if (method !== 'GET' && method !== 'HEAD') {
            const rawBody = await readRawBody(req);
            if (!rawBody.trim()) {
              apiReq.body = {};
            } else {
              try {
                apiReq.body = JSON.parse(rawBody);
              } catch {
                return apiRes.status(400).json({ error: 'Invalid JSON request body' });
              }
            }
          } else {
            apiReq.body = {};
          }

          const mod = await server.ssrLoadModule(`/api/${relativePath}.ts`);
          const handler = mod?.default;
          if (typeof handler !== 'function') {
            return apiRes.status(500).json({ error: `API route /api/${relativePath} has no default handler` });
          }

          await handler(apiReq, apiRes);

          if (!apiRes.writableEnded) {
            apiRes.end();
          }
        } catch (error) {
          console.error('[local-api-middleware]', error);
          if (!apiRes.headersSent) {
            const message = error instanceof Error ? error.message : 'Internal server error';
            apiRes.status(500).json({ error: message });
          } else if (!apiRes.writableEnded) {
            apiRes.end();
          }
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localVercelApiPlugin(mode)],
}));
