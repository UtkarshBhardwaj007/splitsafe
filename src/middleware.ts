import { NextRequest, NextResponse } from 'next/server';

// NOTE: We cannot use jsonwebtoken in middleware because it requires Node.js crypto
// which is not available in Edge Runtime. API routes handle their own auth.

const publicPaths = [
  '/',
  '/login',
  '/register',
  '/api/auth/login',
  '/api/auth/register',
  '/api/cron/auto-approve',
];

const isPublicPath = (pathname: string) => {
  return publicPaths.some((path) => {
    if (path === pathname) return true;
    if (path.endsWith('*') && pathname.startsWith(path.slice(0, -1))) return true;
    return false;
  });
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public paths without any checks
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Allow static files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // For API routes, let the route handlers do their own auth
  // They run in Node.js runtime and can use jsonwebtoken
  if (pathname.startsWith('/api')) {
    return NextResponse.next();
  }

  // For protected pages (dashboard, groups, wallet), check if token exists
  // We can't verify it in Edge Runtime, but we can check if it's present
  const hasToken = request.cookies.has('auth_token') ||
    request.headers.get('Authorization')?.startsWith('Bearer ');

  if (!hasToken) {
    // No token at all, redirect to login
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Token exists, allow through - actual verification happens in API routes
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
