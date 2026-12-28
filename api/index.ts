import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createServerApp } from '../server';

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
    console.error('FEGGY API startup error:', error);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Payment service failed to start. Please retry shortly.' });
    }
  }
}
