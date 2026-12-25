import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { generateToken } from '@/lib/jwt';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    const user = await prisma.utilisateur.findUnique({
      where: { email },
      select: {
        id: true,
        nomComplet: true,
        email: true,
        role: true,
        poste: true, // ✅ AJOUTÉ : Crucial pour la validation du workflow par poste/fonction
        permissions: true,
        estActif: true,
        passwordHash: true,
        isOwner: true,
        statutAbonnement: true,
        dateFinAbonnement: true,
        entrepriseId: true,
      }
    });

    if (!user || !user.estActif) {
      return NextResponse.json({ error: 'Utilisateur non trouvé ou inactif' }, { status: 401 });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Mot de passe incorrect' }, { status: 401 });
    }

    // Parser les permissions
    let permissions: string[] = [];
    try {
      const parsed = JSON.parse(user.permissions || '[]');
      permissions = Array.isArray(parsed) ? parsed : [];
    } catch {}

    // ✅ GÉNÉRER LE TOKEN JWT AVEC LES CHAMPS CORRIGÉS
    const token = generateToken({
      id: user.id, // ✅ CHANGÉ DE 'userId' À 'id' (C'était la cause de l'erreur Prisma)
      email: user.email,
      role: user.role,
      poste: user.poste || undefined, // ✅ AJOUTÉ : Pour la comparaison dans l'API de signature
      permissions,
      isOwner: user.isOwner,
      statutAbonnement: user.statutAbonnement,
      dateFinAbonnement: user.dateFinAbonnement,
      entrepriseId: user.entrepriseId,
    });

    const { passwordHash, ...userWithoutPassword } = user;
    
    return NextResponse.json({ 
      user: userWithoutPassword,
      token 
    });
  } catch (error) {
    console.error('Erreur connexion:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}