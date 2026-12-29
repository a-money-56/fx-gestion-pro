import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_ROUTES = ['/auth', '/api/auth', '/activation'];

function decodeJwtPayload(token: string): any {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const token = request.cookies.get('token')?.value;

  if (!token) {
    if (pathname.startsWith('/auth')) return NextResponse.next();
    if (pathname === '/' || pathname === '/dashboard') {
      return NextResponse.redirect(new URL('/auth', request.url));
    }
    const authUrl = new URL('/auth', request.url);
    authUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(authUrl);
  }

  const decoded = decodeJwtPayload(token);

  if (!decoded) {
    const response = NextResponse.redirect(new URL('/auth', request.url));
    response.cookies.delete('token');
    return response;
  }

  if (decoded.exp && decoded.exp * 1000 < Date.now()) {
    const response = NextResponse.redirect(new URL('/auth', request.url));
    response.cookies.delete('token');
    return response;
  }

  if (decoded.isOwner === true) {
    return NextResponse.next();
  }

  if (decoded.statutAbonnement !== 'actif') {
    const authUrl = new URL('/auth', request.url);
    authUrl.searchParams.set('abonnement', 'requis');
    return NextResponse.redirect(authUrl);
  }

  if (decoded.dateFinAbonnement) {
    const dateFin = new Date(decoded.dateFinAbonnement);
    if (dateFin < new Date()) {
      const authUrl = new URL('/auth', request.url);
      authUrl.searchParams.set('abonnement', 'expire');
      return NextResponse.redirect(authUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};