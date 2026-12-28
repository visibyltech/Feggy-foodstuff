import firebaseConfig from '../../firebase-applet-config.json';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const secretIsValid = (value: string | undefined): value is string => Boolean(value && /^(sk_test_|sk_live_)/.test(value));
const validReference = /^[a-zA-Z0-9_-]{4,128}$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    const header = req.headers.authorization;
    if (typeof header !== 'string' || !header.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required.' });
    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId;
    if (!projectId || projectId === 'remixed-project-id') return res.status(503).json({ error: 'Firebase server authentication is not configured.' });
    const app = getApps().length ? getApps()[0] : initializeApp({ projectId });
    const user = await getAuth(app).verifyIdToken(header.slice(7).trim());
    const reference = String(req.query.reference || '');
    if (!validReference.test(reference)) return res.status(400).json({ error: 'Invalid Paystack reference.' });
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secretIsValid(secret)) return res.status(503).json({ error: 'Paystack secret key is not configured. Set PAYSTACK_SECRET_KEY in Vercel and redeploy.' });
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${secret}` } });
    const payload = await response.json() as { status?: boolean; message?: string; data?: { status?: string; reference?: string; amount?: number; currency?: string; channel?: string; paid_at?: string; gateway_response?: string; customer?: { email?: string }; metadata?: Record<string, unknown> } };
    if (!response.ok || !payload.status || !payload.data) return res.status(502).json({ error: payload.message || 'Paystack verification failed.' });
    const payment = payload.data;
    if (payment.status !== 'success' || payment.currency !== 'NGN') return res.status(402).json({ error: `Transaction not paid or invalid currency (${payment.status || 'unknown'}).` });
    if (payment.customer?.email && user.email && payment.customer.email.toLowerCase() !== user.email.toLowerCase()) return res.status(403).json({ error: 'This payment belongs to a different customer account.' });
    return res.status(200).json({ verified: true, reference: payment.reference, amountNgn: Math.round((payment.amount || 0) / 100), currency: payment.currency, channel: payment.channel || 'card', paidAt: payment.paid_at || new Date().toISOString(), gatewayResponse: payment.gateway_response || 'Approved', customerEmail: payment.customer?.email || user.email || '', metadata: payment.metadata || {} });
  } catch (error) {
    console.error('Paystack verify serverless error:', error);
    return res.status(401).json({ error: 'Could not authenticate payment verification. Please sign in again.' });
  }
}
