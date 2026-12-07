export const ADMIN_SESSION_COOKIE = 'admin_session';

// 8 hours maximum session lifetime
export const SESSION_TTL_SECONDS = 8 * 60 * 60;
export const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;

// Persistent login rate limiting: 5 failed attempts in 15 minutes -> 15 minute lockout
export const RATE_LIMIT_MAX_ATTEMPTS = 5;
export const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const RATE_LIMIT_LOCKOUT_MS = 15 * 60 * 1000;

export const MIN_SESSION_SECRET_LENGTH = 32;
