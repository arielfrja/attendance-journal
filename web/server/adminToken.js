/**
 * Stateless admin credential: the server derives admin-ness from its own gate
 * (env password), not from client claims. Token = `${expiryMs}.${hmac(expiryMs)}`,
 * HMAC-SHA256 keyed with ADMIN_PASSWORD. 12h validity — one working session.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

const TTL_MS = 12 * 60 * 60 * 1000;

function signature(payload) {
  return createHmac('sha256', (process.env.ADMIN_PASSWORD || '').trim()).update(payload).digest('hex');
}

export function issueAdminToken() {
  const expiry = String(Date.now() + TTL_MS);
  return `${expiry}.${signature(expiry)}`;
}

export function validateAdminToken(token) {
  if (!process.env.ADMIN_PASSWORD) return false;
  const [expiry, sig] = String(token || '').split('.');
  if (!expiry || !sig || !/^\d+$/.test(expiry)) return false;
  if (Number(expiry) < Date.now()) return false;
  const expected = signature(expiry);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
