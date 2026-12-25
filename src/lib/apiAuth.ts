import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from './jwt';

// ✅ DÉFINITION EXPLICITE DU PAYLOAD DU TOKEN
// Assurez-vous que ces champs sont bien inclus lors de la création du token JWT (dans jwt.ts)
export interface TokenPayload {
  id: string;
  email: string;
  role: string;
  poste?: string;          // ✅ Ajouté pour la validation workflow
  entrepriseId?: string;   // ✅ Ajouté pour l'isolation des données
  permissions?: string[];
  isOwner?: boolean;
}

export async function authenticateRequest(request: NextRequest): Promise<{ 
  user: TokenPayload | null; 
  error: NextResponse | null 
}> {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      user: null,
      error: NextResponse.json({ error: 'Non authentifié : Token manquant' }, { status: 401 }),
    };
  }

  const token = authHeader.substring(7);
  const user = verifyToken(token) as TokenPayload | null;

  if (!user || !user.id || !user.email) {
    console.error("❌ Token invalide ou payload incomplet. User reçu:", user);
    return {
      user: null,
      error: NextResponse.json({ error: 'Token invalide, expiré ou incomplet' }, { status: 401 }),
    };
  }

  // ✅ LOG DE DEBUG POUR VÉRIFIER CE QUE LE TOKEN CONTIENT VRAIMENT
  console.log("✅ Utilisateur authentifié via Token:", {
    id: user.id,
    email: user.email,
    role: user.role,
    poste: user.poste,
    entrepriseId: user.entrepriseId
  });

  return { user, error: null };
}

export function checkPermission(
  user: TokenPayload,
  requiredSection: string
): boolean {
  // Les admins et propriétaires ont toujours accès
  if (user.role === 'admin' || user.role === 'super_admin' || user.isOwner) return true;
  
  // Si permissions vides ou non définies, accès complet (comportement hérité)
  if (!user.permissions || user.permissions.length === 0) return true;
  
  // Vérification stricte
  return user.permissions.includes(requiredSection);
}