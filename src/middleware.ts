import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_ROUTES = ['/auth', '/api/auth', '/activation'];

// ✅ Fonction native pour décoder le JWT (Compatible Edge Runtime, 0 dépendance)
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
  } catch (e) {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Laisser passer les routes publiques et fichiers statiques
  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname.startsWith(route));
  if (isPublicRoute || pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname.includes('.')) {
    return NextResponse.next();
  }

  // 2. Vérifier la présence du cookie token
  const token = request.cookies.get('token')?.value;
  
  if (!token) {
    const authUrl = new URL('/auth', request.url);
    authUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(authUrl);
  }

  // 3. Décoder le token avec notre fonction native
  const decoded = decodeJwtPayload(token);
  
  if (!decoded) {
    // Token corrompu ou invalide
    const authUrl = new URL('/auth', request.url);
    return NextResponse.redirect(authUrl);
  }

  // 4. Si c'est le propriétaire (isOwner), accès illimité
  if (decoded.isOwner === true) {
    return NextResponse.next();
  }

  // 5. Vérifier le statut d'abonnement
  if (decoded.statutAbonnement !== 'actif') {
    const authUrl = new URL('/auth', request.url);
    authUrl.searchParams.set('abonnement', 'requis');
    return NextResponse.redirect(authUrl);
  }

  // 6. Vérifier la date d'expiration
  if (decoded.dateFinAbonnement) {
    const dateFin = new Date(decoded.dateFinAbonnement);
    if (dateFin < new Date()) {
      const authUrl = new URL('/auth', request.url);
      authUrl.searchParams.set('abonnement', 'expire');
      return NextResponse.redirect(authUrl);
    }
  }

  // Tout est bon, laisser passer
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};