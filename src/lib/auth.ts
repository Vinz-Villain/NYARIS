export const ADMIN_COOKIE_NAME = 'nyaris_admin_session';

const DEFAULT_ADMIN_PASSWORD = 'nyaris-admin-2026';

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
}

function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || getAdminPassword();
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function createAdminSessionToken(): Promise<string> {
  const payload = 'admin';
  const sig = await hmacSha256Hex(getSessionSecret(), payload);
  return `${payload}.${sig}`;
}

export async function verifyAdminSessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [payload, sig] = token.split('.');
  if (payload !== 'admin' || !sig) return false;
  const expected = await hmacSha256Hex(getSessionSecret(), payload);
  return sig === expected;
}
