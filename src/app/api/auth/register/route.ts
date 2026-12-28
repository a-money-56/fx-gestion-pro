import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { generateToken } from '@/lib/jwt';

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

    // Créer automatiquement une Entreprise pour ce nouvel admin
    const entreprise = await prisma.entreprise.create({
      data: {
        nom: nomComplet,
      },
    });

    // Créer l'utilisateur et le lier à cette nouvelle entreprise
    const utilisateur = await prisma.utilisateur.create({
      data: {
        email,
        passwordHash,
        nomComplet,
        telephone,
        role: 'admin',
        statutAbonnement: 'inactif',
        entrepriseId: entreprise.id,
      },
    });

    // Générer le token
    const token = generateToken({
      id: utilisateur.id,
      email: utilisateur.email,
      role: utilisateur.role,
      permissions: [],
      entrepriseId: utilisateur.entrepriseId,
      isOwner: utilisateur.isOwner,
      statutAbonnement: utilisateur.statutAbonnement,
    });

    // ✅ CRÉER LE COOKIE HTTPONLY (compatible mobile)
    const response = NextResponse.json(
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

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 jours
    });

    return response;
  } catch (error) {
    console.error('Erreur inscription:', error);
    return NextResponse.json(
      { error: "Erreur lors de l'inscription" },
      { status: 500 }
    );
  }
}