import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

export async function PUT(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    // Récupération infaillible de l'entrepriseId
    let entrepriseId = user.entrepriseId;
    if (!entrepriseId && user.email) {
      const dbUser = await prisma.utilisateur.findUnique({ 
        where: { email: user.email }, 
        select: { entrepriseId: true } 
      });
   entrepriseId = dbUser?.entrepriseId ?? undefined;
    }
    if (!entrepriseId) {
      const defaultEntreprise = await prisma.entreprise.findFirst({ orderBy: { createdAt: 'asc' } });
      entrepriseId = defaultEntreprise?.id;
    }
    if (!entrepriseId) {
      return NextResponse.json({ error: 'Aucune entreprise trouvée' }, { status: 400 });
    }

    const body = await request.json();

    const updateData = {
      nom: body.nom,
      adresse: body.adresse || null,
      ville: body.ville || null,
      pays: body.pays || null,
      nui: body.nui || null,
      rc: body.rc || null,
      ice: body.ice || null,
      telephone: body.telephone || null,
      email: body.email || null,
      siteWeb: body.siteWeb || null,
      ecommerceUrl: body.ecommerceUrl || null,   // ✅ AJOUTÉ
      autresSites: body.autresSites || null,     // ✅ AJOU
      servicesDesc: body.servicesDesc || null,
      headerColor: body.headerColor || null,
    };

    await prisma.entreprise.update({
      where: { id: entrepriseId },
      data: updateData
    });

    return NextResponse.json({ success: true, message: 'Paramètres enregistrés' });

  } catch (error: any) {
    console.error('Erreur sauvegarde entreprise:', error);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    let entrepriseId = user.entrepriseId;
    if (!entrepriseId && user.email) {
      const dbUser = await prisma.utilisateur.findUnique({ 
        where: { email: user.email }, 
        select: { entrepriseId: true } 
      });
      entrepriseId = dbUser?.entrepriseId ?? undefined;
    }
    if (!entrepriseId) {
      const defaultEntreprise = await prisma.entreprise.findFirst({ orderBy: { createdAt: 'asc' } });
      entrepriseId = defaultEntreprise?.id;
    }

    const entreprise = await prisma.entreprise.findUnique({
      where: { id: entrepriseId! }
    });

    return NextResponse.json(entreprise);

  } catch (error: any) {
    return NextResponse.json({ error: 'Erreur lecture' }, { status: 500 });
  }
}
