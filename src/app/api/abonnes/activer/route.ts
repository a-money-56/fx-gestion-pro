import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'secret-par-defaut-changez-le';

export async function POST(request: NextRequest) {
  try {
    // 1. Récupérer le token (cookie OU header Authorization)
    let token = request.cookies.get('token')?.value;
    if (!token) {
      const authHeader = request.headers.get('authorization');
      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }
    if (!token) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    // 2. Décoder le token et vérifier que c'est le PROPRIÉTAIRE
    let decoded: any;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return NextResponse.json({ error: 'Token invalide' }, { status: 401 });
    }

    // 3. Récupérer l'utilisateur appelant et vérifier isOwner
    const appelant = await prisma.utilisateur.findUnique({
      where: { id: decoded.id },  // ✅ corrigé: decoded.id au lieu de decoded.userId
      select: { id: true, isOwner: true, role: true },
    });
    
    if (!appelant || (!appelant.isOwner && appelant.role !== 'super_admin')) {
      return NextResponse.json(
        { error: 'Accès refusé. Seuls les propriétaires peuvent activer des abonnements.' },
        { status: 403 }
      );
    }

    // 4. Récupérer les données de la requête
    const { utilisateurId, plan } = await request.json();

    if (!utilisateurId || !plan) {
      return NextResponse.json({ error: 'Données manquantes' }, { status: 400 });
    }

    if (!['mensuel', 'annuel'].includes(plan)) {
      return NextResponse.json({ error: 'Plan invalide' }, { status: 400 });
    }

    // 5. Calculer la nouvelle date de fin (à partir d'aujourd'hui ou de la date actuelle si encore valide)
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id: utilisateurId },
    });

    if (!utilisateur) {
      return NextResponse.json({ error: 'Utilisateur introuvable' }, { status: 404 });
    }

    const maintenant = new Date();
    const dateDeBase = utilisateur.dateFinAbonnement && utilisateur.dateFinAbonnement > maintenant
      ? utilisateur.dateFinAbonnement
      : maintenant;

    const nouvelleDateFin = new Date(dateDeBase);
    if (plan === 'mensuel') {
      nouvelleDateFin.setMonth(nouvelleDateFin.getMonth() + 1);
    } else {
      nouvelleDateFin.setFullYear(nouvelleDateFin.getFullYear() + 1);
    }

    // 6. Mettre à jour l'utilisateur
    const utilisateurMisAJour = await prisma.utilisateur.update({
      where: { id: utilisateurId },
      data: {
        statutAbonnement: 'actif',
        planAbonnement: plan,
        dateFinAbonnement: nouvelleDateFin,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Abonnement ${plan} activé jusqu'au ${nouvelleDateFin.toLocaleDateString('fr-FR')}`,
      utilisateur: utilisateurMisAJour,
    });
  } catch (error) {
    console.error('Erreur activation abonnement:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}