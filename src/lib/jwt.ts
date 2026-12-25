import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fx-pole-general-secret-key-2026';

// ✅ MISE À JOUR : Alignement parfait avec src/lib/apiAuth.ts et la base de données Prisma
export interface TokenPayload {
  id: string; // ✅ Changé de 'userId' à 'id' (C'était la cause de l'erreur Prisma)
  email: string;
  role: string;
  poste?: string; // ✅ AJOUTÉ : Crucial pour la validation du workflow par poste/fonction
  permissions: string[];
  
  // Champs pour le système d'abonnement et multi-tenant
  isOwner?: boolean;
  entrepriseId?: string | null;
  statutAbonnement?: string;
  dateFinAbonnement?: Date | string | null;
}

export function generateToken(payload: TokenPayload): string {
  // La durée peut être ajustée selon vos besoins (ex: '7d' pour 7 jours)
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
    return decoded;
  } catch (error) {
    console.error("❌ Erreur de vérification du token JWT:", error);
    return null;
  }
}