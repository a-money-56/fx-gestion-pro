import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkPermission } from '@/lib/apiAuth';

// ✅ GET - Récupérer UNIQUEMENT les besoins de l'entreprise connectée
export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'besoins')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const auteurId = searchParams.get('auteurId');
    const type = searchParams.get('type');

    // ✅ FILTRE CRUCIAL : On commence toujours par l'entrepriseId
    let whereClause: any = {
      entrepriseId: user.entrepriseId
    };

    // Si ce n'est pas un admin, on ne lui montre que ses propres besoins (en plus du filtre entreprise)
    if (auteurId && user.role !== 'admin') {
      whereClause.auteurId = auteurId;
    }

    // Si un type est spécifié (CLIENT ou INTERNE), on filtre aussi
    if (type) {
      whereClause.type = type;
    }

    const besoins = await prisma.besoin.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(besoins);
  } catch (error) {
    console.error('Erreur lecture besoins:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// ✅ POST - Créer un besoin et le lier AUTOMATIQUEMENT à l'entreprise
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'besoins')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { titre, description, auteurId, auteurNom, type } = body;

    if (!titre || !description || !auteurId) {
      return NextResponse.json({ error: 'Titre, description et auteur requis' }, { status: 400 });
    }

    const besoin = await prisma.besoin.create({
      data: {
        titre,
        description,
        auteurId,
        auteurNom,
        type: type || 'INTERNE',
        statut: 'en_attente',
        entrepriseId: user.entrepriseId, // ✅ LIAISON CRUCIALE
      },
    });

    return NextResponse.json(besoin, { status: 201 });
  } catch (error: any) {
    console.error('Erreur création besoin:', error);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}