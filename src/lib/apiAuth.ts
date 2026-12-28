import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from './jwt';

export interface TokenPayload {
  id: string;
  email: string;
  role: string;
  poste?: string;
  entrepriseId?: string;
  permissions?: string[];
  isOwner?: boolean;
}

export async function authenticateRequest(request: NextRequest): Promise<{
  user: TokenPayload | null;
  error: NextResponse | null;
}> {
  // ✅ 1. Essayer le cookie en premier (mécanisme principal)
  let token = request.cookies.get('token')?.value;

  // ✅ 2. Fallback sur le header Authorization (pour compatibilité)
  if (!token) {
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }
  }

  // ✅ 3. Aucun token trouvé
  if (!token) {
    return {
      user: null,
      error: NextResponse.json({ error: 'Non authentifié : Token manquant' }, { status: 401 }),
    };
  }

  // ✅ 4. Vérifier le token
  const user = verifyToken(token) as TokenPayload | null;

  if (!user || !user.id || !user.email) {
    console.error('❌ Token invalide ou payload incomplet. User reçu:', user);
    return {
      user: null,
      error: NextResponse.json({ error: 'Token invalide, expiré ou incomplet' }, { status: 401 }),
    };
  }

  console.log('✅ Utilisateur authentifié:', {
    id: user.id,
    email: user.email,
    role: user.role,
    entrepriseId: user.entrepriseId,
  });

  return { user, error: null };
}

export function checkPermission(
  user: TokenPayload,
  requiredSection: string
): boolean {
  if (user.role === 'admin' || user.role === 'super_admin' || user.isOwner) return true;
  if (!user.permissions || user.permissions.length === 0) return true;
  return user.permissions.includes(requiredSection);
}