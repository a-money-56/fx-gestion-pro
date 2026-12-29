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

  // ✅ Ne JAMAIS intercepter les routes publiques
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // ✅ Ignorer les fichiers statiques
  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const token = request.cookies.get('token')?.value;

  // ✅ Pas de token
  if (!token) {
    // Si déjà sur /auth → NE PAS rediriger (anti-boucle)
    if (pathname.startsWith('/auth')) return NextResponse.next();
    // Sinon → rediriger vers /auth SANS callbackUrl pour / et /dashboard
    if (pathname === '/' || pathname === '/dashboard') {
      return NextResponse.redirect(new URL('/auth', request.url));
    }
    const authUrl = new URL('/auth', request.url);
    authUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(authUrl);
  }

  // ✅ Token existe → décoder
  const decoded = decodeJwtPayload(token);

  if (!decoded) {
    const response = NextResponse.redirect(new URL('/auth', request.url));
    response.cookies.delete('token');
    return response;
  }

  // ✅ Vérifier expiration JWT
  if (decoded.exp && decoded.exp * 1000 < Date.now()) {
    const response = NextResponse.redirect(new URL('/auth', request.url));
    response.cookies.delete('token');
    return response;
  }

  // ✅ Propriétaire → accès illimité
  if (decoded.isOwner === true) {
    return NextResponse.next();
  }

  // ✅ Vérifier abonnement
  if (decoded.statutAbonnement !== 'actif') {
    const authUrl = new URL('/auth', request.url);
    authUrl.searchParams.set('abonnement', 'requis');
    return NextResponse.redirect(authUrl);
  }

  // ✅ Vérifier date fin abonnement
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