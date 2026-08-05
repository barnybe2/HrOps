import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const publicRoutes = ['/'];

const ACCESS_TOKEN_COOKIE = 'accessToken';
const AUTH_FLAG_COOKIE = '__auth';
const ROLE_COOKIE = 'userRole';

export function middleware(request: NextRequest) {
  const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const authFlag = request.cookies.get(AUTH_FLAG_COOKIE)?.value;
  const role = request.cookies.get(ROLE_COOKIE)?.value;

  const { pathname } = request.nextUrl;

  const isPublicRoute = publicRoutes.includes(pathname);
  const isAuthenticated = Boolean(token && authFlag);

  // ── NO AUTH ──────────────────────────
  if (!isAuthenticated && !isPublicRoute) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // ── AUTH EXISTS ──────────────────────
  if (isAuthenticated) {
    // Prevent authenticated users from returning to login page
    if (pathname === '/') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // ── ADMIN ROUTES ───────────────────
    if (pathname.startsWith('/dashboard/admin') && role !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // ── HR ROUTES ──────────────────────
    if (pathname.startsWith('/dashboard/hr') && role !== 'HR_ADMIN') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/dashboard/:path*'],
};