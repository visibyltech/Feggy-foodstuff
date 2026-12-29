import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'node:crypto';

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'feggy-foodstuffs';
let cachedCerts: Record<string, string> | null = null;
let certsExpireAt = 0;

function decodeBase64Url(value: string): Buffer {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized + '='.repeat((4 - normalized.length % 4) % 4), 'base64');
}

async function verifyFirebaseToken(req: VercelRequest) {
  const auth = req.headers.authorization;
  if (typeof auth !== 'string' || !auth.startsWith('Bearer ')) throw new Error('AUTH_REQUIRED');
  const token = auth.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('INVALID_TOKEN');
  const header = JSON.parse(decodeBase64Url(parts[0]).toString('utf8')) as { alg?: string; kid?: string };
  const claims = JSON.parse(decodeBase64Url(parts[1]).toString('utf8')) as {
    aud?: string; iss?: string; sub?: string; exp?: number; email?: string; email_verified?: boolean;
  };
  if (header.alg !== 'RS256' || !header.kid) throw new Error('INVALID_TOKEN');
  if (claims.aud !== PROJECT_ID || claims.iss !== 'https://securetoken.google.com/' + PROJECT_ID
      || !claims.sub || !claims.exp || claims.exp <= Math.floor(Date.now() / 1000)) throw new Error('INVALID_TOKEN');
  if (!cachedCerts || Date.now() >= certsExpireAt) {
    const certResponse = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
    if (!certResponse.ok) throw new Error('FIREBASE_CERT_FETCH_FAILED');
    cachedCerts = await certResponse.json() as Record<string, string>;
    const maxAge = Number((certResponse.headers.get('cache-control') || '').match(/max-age=(\d+)/)?.[1] || 3600);
    certsExpireAt = Date.now() + maxAge * 1000;
  }
  const cert = cachedCerts[header.kid];
  if (!cert) throw new Error('FIREBASE_SIGNING_CERT_NOT_FOUND');
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(parts[0] + '.' + parts[1]);
  verifier.end();
  if (!verifier.verify(cert, decodeBase64Url(parts[2]))) throw new Error('INVALID_TOKEN_SIGNATURE');
  return { uid: claims.sub, email: claims.email || '' };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    const user = await verifyFirebaseToken(req);
    if (!user.email) return res.status(400).json({ error: 'Authenticated customer email is required.' });
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret || !/^(sk_test_|sk_live_)/.test(secret)) return res.status(503).json({ error: 'Paystack secret key is not configured in Vercel.' });
    const amountNgn = typeof req.body?.amountNgn === 'number' ? req.body.amountNgn : Number(req.body?.amountNgn);
    if (!Number.isFinite(amountNgn) || amountNgn < 100 || amountNgn > 50000000) return res.status(400).json({ error: 'Invalid payment amount in Naira.' });
    const reference = 'FEGGY-' + Date.now() + '-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : process.env.APP_URL;
    const callbackUrl = typeof req.body?.callbackUrl === 'string' && req.body.callbackUrl.startsWith('https://')
      ? req.body.callbackUrl : origin ? origin.replace(/\/$/, '') + '/checkout' : undefined;
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        email: user.email, amount: Math.round(amountNgn * 100), currency: 'NGN', reference, callback_url: callbackUrl,
        metadata: { ...(req.body?.metadata || {}), userId: user.uid, purpose: typeof req.body?.purpose === 'string' ? req.body.purpose : 'order' }
      }),
      signal: AbortSignal.timeout(20000)
    });
    const payload = await response.json().catch(() => null) as any;
    if (!response.ok || !payload?.status || !payload?.data?.authorization_url || !payload?.data?.reference) {
      console.error('Paystack initialize rejected', response.status, payload?.message || 'empty or invalid JSON');
      return res.status(502).json({ error: payload?.message || 'Paystack initialization failed at gateway (HTTP ' + response.status + ').' });
    }
    return res.status(200).json({
      reference: payload.data.reference, authorizationUrl: payload.data.authorization_url,
      accessCode: payload.data.access_code, amountKobo: Math.round(amountNgn * 100), email: user.email
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown payment initialization error';
    console.error('Feggy Paystack initialize failure:', message);
    if (message === 'AUTH_REQUIRED') return res.status(401).json({ error: 'Sign in before payment.' });
    return res.status(500).json({ error: 'Payment initialization server failure: ' + message });
  }
}
