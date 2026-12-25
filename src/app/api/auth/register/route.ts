import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth'; // On garde hashPassword depuis auth
import { generateToken } from '@/lib/jwt';  // ✅ CHANGEMENT CRUCIAL : generateToken vient maintenant de jwt

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, nomComplet, telephone } = body;

    if (!email || !password || !nomComplet) {
      return NextResponse.json(
        { error: 'Email, mot de passe et nom complet sont requis' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.utilisateur.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'Cet email est déjà utilisé' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    // ✅ 1. Créer automatiquement une Entreprise pour ce nouvel admin
    const entreprise = await prisma.entreprise.create({
      data: {
        nom: nomComplet, // Le nom de l'entreprise est par défaut le nom de l'admin
      },
    });

    // ✅ 2. Créer l'utilisateur et le lier à cette nouvelle entreprise
    const utilisateur = await prisma.utilisateur.create({
      data: {
        email,
        passwordHash,
        nomComplet,
        telephone,
        role: 'admin', // Un nouvel inscrit est un Admin d'entreprise
        statutAbonnement: 'inactif', // En attente d'activation par le Owner
        entrepriseId: entreprise.id, // ✅ Liaison cruciale pour l'isolation des données
      },
    });

    // ✅ 3. Générer le token en respectant l'interface TokenPayload de src/lib/jwt.ts
    const token = generateToken({
      id: utilisateur.id, // ✅ CORRECTION : 'id' au lieu de 'userId'
      email: utilisateur.email,
      role: utilisateur.role,
      permissions: [],
      entrepriseId: utilisateur.entrepriseId, // ✅ Ajouté pour la sécurité multi-tenant
      isOwner: utilisateur.isOwner,
      statutAbonnement: utilisateur.statutAbonnement,
    });

    return NextResponse.json(
      {
        message: 'Inscription réussie',
        token,
        utilisateur: {
          id: utilisateur.id,
          email: utilisateur.email,
          nomComplet: utilisateur.nomComplet,
          role: utilisateur.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Erreur inscription:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'inscription' },
      { status: 500 }
    );
  }
}
