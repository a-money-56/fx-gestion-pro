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
  nomComplet?: string;
}

export async function authenticateRequest(request: NextRequest): Promise<{
  user: TokenPayload | null;
  error: NextResponse | null;
}> {
  let token = request.cookies.get('token')?.value;

  if (!token) {
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }
  }

  if (!token) {
    return {
      user: null,
      error: NextResponse.json({ error: 'Non authentifié' }, { status: 401 }),
    };
  }

  const user = verifyToken(token) as TokenPayload | null;

  if (!user || !user.id || !user.email) {
    return {
      user: null,
      error: NextResponse.json({ error: 'Token invalide' }, { status: 401 }),
    };
  }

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