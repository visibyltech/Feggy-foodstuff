import appPromise from '../server';

// Route all /api/* requests through the shared Express app on Vercel.
export default async function handler(req: any, res: any) {
  try {
    const app = await appPromise;
    return app(req, res);
  } catch (error) {
    console.error('API application startup failed:', error);
    return res.status(500).json({ error: 'Server API failed to start. Please try again shortly.' });
  }
}
