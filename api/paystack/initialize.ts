import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import crypto from 'node:crypto';

const secretIsValid = (value: string | undefined): value is string => Boolean(value && /^(sk_test_|sk_live_)/.test(value));

async function verifyUser(req: VercelRequest) {
  const header = req.headers.authorization;
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) throw new Error('AUTH_REQUIRED');
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId;
  if (!projectId || projectId === 'remixed-project-id') throw new Error('FIREBASE_PROJECT_ID_MISSING');
  const app = getApps().length ? getApps()[0] : initializeApp({ projectId });
  return getAuth(app).verifyIdToken(header.slice(7).trim());
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    const user = await verifyUser(req);
    if (!user.email) return res.status(400).json({ error: 'Authenticated customer email is required.' });
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secretIsValid(secret)) return res.status(503).json({ error: 'Paystack secret key is not configured on this deployment. Set PAYSTACK_SECRET_KEY in Vercel and redeploy.' });
    const amountNgn = typeof req.body?.amountNgn === 'number' ? req.body.amountNgn : Number(req.body?.amountNgn);
    if (!Number.isFinite(amountNgn) || amountNgn < 100 || amountNgn > 50_000_000) return res.status(400).json({ error: 'Invalid payment amount in Naira.' });
    const reference = `FEGGY-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : process.env.APP_URL;
    const callbackUrl = typeof req.body?.callbackUrl === 'string' && req.body.callbackUrl.startsWith('https://')
      ? req.body.callbackUrl : origin ? `${origin.replace(/\/$/, '')}/checkout` : undefined;
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email, amount: Math.round(amountNgn * 100), currency: 'NGN', reference,
        callback_url: callbackUrl,
        metadata: { ...(req.body?.metadata ?? {}), userId: user.uid, purpose: typeof req.body?.purpose === 'string' ? req.body.purpose : 'order' },
      }),
    });
    const payload = await response.json() as { status?: boolean; message?: string; data?: { authorization_url?: string; access_code?: string; reference?: string } };
    if (!response.ok || !payload.status || !payload.data?.reference) return res.status(502).json({ error: payload.message || 'Paystack could not initialize the transaction.' });
    return res.status(200).json({ reference: payload.data.reference, authorizationUrl: payload.data.authorization_url, accessCode: payload.data.access_code, amountKobo: Math.round(amountNgn * 100), email: user.email });
  } catch (error) {
    if (error instanceof Error && error.message === 'AUTH_REQUIRED') return res.status(401).json({ error: 'Sign in before payment.' });
    if (error instanceof Error && error.message === 'FIREBASE_PROJECT_ID_MISSING') return res.status(503).json({ error: 'Firebase server authentication is not configured.' });
    console.error('Paystack initialize serverless error:', error);
    return res.status(401).json({ error: 'Could not authenticate checkout. Please sign in again.' });
  }
}
