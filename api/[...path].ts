import { createServerApp } from '../server';
import type { VercelRequest, VercelResponse } from '@vercel/node';

// Vercel catch-all function for all /api/* routes. Keep the Express app
// initialized once per warm function instance and pass the original path through.
let appPromise: ReturnType<typeof createServerApp> | undefined;
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    appPromise ??= createServerApp();
    const app = await appPromise;
    return app(req, res);
  } catch (error) {
    console.error('API application startup failed:', error);
    return res.status(500).json({ error: 'Server API failed to start. Please try again shortly.' });
  }
}
