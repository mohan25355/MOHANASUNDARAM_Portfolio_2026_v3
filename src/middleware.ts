import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE } from '@/lib/auth/constants';
import { verifySessionSignatureEdge } from '@/lib/auth/edgeSession';

function applySecurityHeaders(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/api/auth/')) {
    const res = NextResponse.next();
    return applySecurityHeaders(res);
  }

  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  const validEdgeSession = await verifySessionSignatureEdge(token, sessionSecret);

  if (pathname.startsWith('/api/admin')) {
    if (!validEdgeSession) {
      const res = NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
      return applySecurityHeaders(res);
    }
    const res = NextResponse.next();
    return applySecurityHeaders(res);
  }

  if (pathname.startsWith('/admin')) {
    if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) {
      const res = NextResponse.next();
      return applySecurityHeaders(res);
    }

    if (!validEdgeSession) {
      const loginUrl = new URL('/admin/login', request.url);
      const res = NextResponse.redirect(loginUrl);
      if (token) {
        res.cookies.delete(ADMIN_SESSION_COOKIE);
      }
      return applySecurityHeaders(res);
    }

    const res = NextResponse.next();
    return applySecurityHeaders(res);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*', '/api/auth/:path*'],
};
