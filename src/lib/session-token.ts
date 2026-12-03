import type { PersonaId } from '@/lib/constants';

export interface SessionPayload {
  scope: 'gate' | 'session';
  persona?: PersonaId;
  exp: number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.SITE_PASSWORD ||
    'sahra-dev-fallback-secret-do-not-use-in-prod'
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signToken(payload: SessionPayload): Promise<string> {
  const dataBytes = encoder.encode(JSON.stringify(payload));
  const dataB64 = toBase64Url(dataBytes);
  const key = await importHmacKey();
  const sigBuffer = await globalThis.crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(dataB64)
  );
  const sigB64 = toBase64Url(new Uint8Array(sigBuffer));
  return `${dataB64}.${sigB64}`;
}

export async function verifyToken(
  token: string | undefined | null,
  expectedScope: 'gate' | 'session'
): Promise<SessionPayload | null> {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [dataB64, sigB64] = parts;
  const sigBytes = fromBase64Url(sigB64);
  const dataBytes = fromBase64Url(dataB64);
  if (!sigBytes || !dataBytes) return null;

  try {
    const key = await importHmacKey();
    const valid = await globalThis.crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(dataB64)
    );
    if (!valid) return null;

    const payload = JSON.parse(decoder.decode(dataBytes)) as SessionPayload;
    if (
      !payload ||
      payload.scope !== expectedScope ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Date.now()
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
