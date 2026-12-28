import type { VercelRequest, VercelResponse } from '@vercel/node';
import serverApp from '../server';

// Vercel only deploys functions inside /api. The Express server in server.ts
// must be explicitly exposed here so /api/paystack/* reaches its handlers.
const appPromise = serverApp;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const app = await appPromise;
    return app(req, res);
  } catch (error) {
    console.error('FEGGY API startup error:', error);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Payment service failed to start. Please retry shortly.' });
    }
  }
}
