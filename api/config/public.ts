import type { VercelRequest, VercelResponse } from '@vercel/node';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  const secret = process.env.PAYSTACK_SECRET_KEY || '';
  const publicKey = process.env.VITE_PAYSTACK_PUBLIC_KEY || '';
  const paystackConfigured = /^(sk_test_|sk_live_)/.test(secret) && /^(pk_test_|pk_live_)/.test(publicKey);
  return res.status(200).json({
    paystackConfigured,
    paystackPublicKey: /^(pk_test_|pk_live_)/.test(publicKey) ? publicKey : '',
    cloudinaryConfigured: Boolean(process.env.CLOUDINARY_CLOUD_NAME && (process.env.CLOUDINARY_UPLOAD_PRESET || (process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET))),
    cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    termiiConfigured: Boolean(process.env.TERMII_API_KEY),
    resendConfigured: Boolean(process.env.RESEND_API_KEY),
  });
}
