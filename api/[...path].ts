import { createServerApp } from '../server';
import type { VercelRequest, VercelResponse } from '@vercel/node';

// Vercel catch-all functions receive the path relative to /api in some runtimes.
// Express routes are registered with the /api prefix, so normalize it before dispatch.
let appPromise: ReturnType<typeof createServerApp> | undefined;
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    appPromise ??= createServerApp();
    const app = await appPromise;

    const originalUrl = req.url || '/';
    if (!originalUrl.startsWith('/api/')) {
      req.url = originalUrl === '/' ? '/api/' : `/api${originalUrl.startsWith('/') ? '' : '/'}${originalUrl}`;
    }

    return app(req, res);
  } catch (error) {
    console.error('API application startup failed:', error);
    return res.status(500).json({ error: 'Server API failed to start. Please try again shortly.' });
  }
}
