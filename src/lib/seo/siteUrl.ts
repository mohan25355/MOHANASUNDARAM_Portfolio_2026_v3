const DEFAULT_PRODUCTION_URL = 'https://www.mohanasundaram.site';

export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return DEFAULT_PRODUCTION_URL;

  try {
    const parsed = new URL(raw);
    // Bare mohanasundaram.site redirects (308) to https://www.mohanasundaram.site in production
    if (parsed.hostname.toLowerCase() === 'mohanasundaram.site') {
      parsed.hostname = 'www.mohanasundaram.site';
      return parsed.toString().replace(/\/+$/, '');
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return DEFAULT_PRODUCTION_URL;
  }
}
