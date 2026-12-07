import 'server-only';
import { NextResponse } from 'next/server';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getAllowedHosts(request: Request): Set<string> {
  const hosts = new Set<string>();

  const hostHeader = request.headers.get('host');
  if (hostHeader) {
    hosts.add(hostHeader.split(',')[0].trim().toLowerCase());
  }

  const forwardedHost = request.headers.get('x-forwarded-host');
  if (forwardedHost) {
    hosts.add(forwardedHost.split(',')[0].trim().toLowerCase());
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl) {
    try {
      hosts.add(new URL(siteUrl).host.toLowerCase());
    } catch {
      // Ignore malformed env var
    }
  }

  const vercelUrl = process.env.VERCEL_URL;
  if (vercelUrl) {
    hosts.add(vercelUrl.trim().toLowerCase());
  }

  return hosts;
}

/**
 * Validates Origin / Referer and Sec-Fetch-Site headers on state-changing requests
 * to block Cross-Site Request Forgery (CSRF).
 */
export function verifyCsrfOrigin(request: Request): boolean {
  if (SAFE_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  const secFetchSite = request.headers.get('sec-fetch-site')?.toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const allowedHosts = getAllowedHosts(request);
  if (allowedHosts.size === 0) {
    return false;
  }

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return false;
      }
      return allowedHosts.has(parsed.host.toLowerCase());
    } catch {
      return false;
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      const parsed = new URL(referer);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return false;
      }
      return allowedHosts.has(parsed.host.toLowerCase());
    } catch {
      return false;
    }
  }

  // Reject state-changing requests with neither Origin nor Referer
  return false;
}

export function applyNoStoreHeaders(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  return response;
}

export function noStoreJson(body: unknown, init?: ResponseInit): NextResponse {
  const res = NextResponse.json(body, init);
  return applyNoStoreHeaders(res);
}
