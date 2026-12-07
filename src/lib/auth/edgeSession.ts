import { MIN_SESSION_SECRET_LENGTH } from './constants';

export interface ParsedSessionToken {
  sid: string;
  expiresAt: number;
  signature: string;
}

const HEX_64_REGEX = /^[a-f0-9]{64}$/;

export function parseSessionToken(token?: string | null): ParsedSessionToken | null {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [sid, expiresAtStr, signature] = parts;
  if (!HEX_64_REGEX.test(sid) || !HEX_64_REGEX.test(signature)) {
    return null;
  }

  if (!/^\d{10,16}$/.test(expiresAtStr)) {
    return null;
  }

  const expiresAt = Number(expiresAtStr);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= 0) {
    return null;
  }

  return { sid, expiresAt, signature };
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function normalizeSecret(secret: string | undefined | null): string {
  if (!secret) return '';
  const trimmed = secret.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * Edge-compatible HMAC-SHA256 verification for Middleware.
 * Node.js server layouts and API routes also validate revocation in MongoDB.
 */
export async function verifySessionSignatureEdge(
  token: string | undefined | null,
  rawSecret: string | undefined | null
): Promise<ParsedSessionToken | null> {
  const secret = normalizeSecret(rawSecret);
  if (!secret || secret.length < MIN_SESSION_SECRET_LENGTH) {
    return null;
  }

  const parsed = parseSessionToken(token);
  if (!parsed) return null;

  if (parsed.expiresAt <= Date.now()) {
    return null;
  }

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );

    const payload = `${parsed.sid}.${parsed.expiresAt}`;
    const sigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
    const expectedHex = Array.from(new Uint8Array(sigBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    if (!constantTimeEqualHex(parsed.signature, expectedHex)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}
