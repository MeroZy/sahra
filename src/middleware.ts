import { NextResponse, type NextRequest } from 'next/server';
import { verifyToken } from '@/lib/session-token';

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'no-referrer');
  res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return res;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get('auth_session')?.value;
  const session = await verifyToken(sessionCookie, 'session');
  const isAuthenticated = Boolean(session);

  const isProtected =
    pathname.startsWith('/dashboard') || pathname.startsWith('/soccer-pool');

  if (isProtected && !isAuthenticated) {
    const loginUrl = new URL('/', request.url);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  if (pathname === '/' && isAuthenticated) {
    const dashboardUrl = new URL('/dashboard', request.url);
    return applySecurityHeaders(NextResponse.redirect(dashboardUrl));
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ['/', '/dashboard/:path*', '/soccer-pool/:path*', '/api/:path*'],
};
