/**
 * Admin gate password — from env only (GAS v47 parity: Script Property, no fallbacks).
 * Missing ADMIN_PASSWORD ⇒ the gate stays closed with a clear configuration message;
 * guides arriving via personal ?g= links are unaffected.
 */
export function getGateConfigError() {
  if ((process.env.ADMIN_PASSWORD || '').trim()) return '';
  return 'לא הוגדרה סיסמת שער — הגדירו משתנה סביבה בשם ADMIN_PASSWORD (ראה README)';
}

export function validateGatePassword(password) {
  const expected = (process.env.ADMIN_PASSWORD || '').trim();
  if (!expected) return false;
  return String(password || '').trim() === expected;
}
