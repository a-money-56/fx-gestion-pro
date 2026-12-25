import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkPermission } from '@/lib/apiAuth';

// ✅ GET - Lister UNIQUEMENT les factures de l'entreprise connectée (y compris pour le Owner)
export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;

  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'factures')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    // ✅ NOUVELLE LOGIQUE : Tout le monde (y compris le Owner) ne voit QUE les factures de son entreprise
    const factures = await prisma.factureClient.findMany({
      where: { entrepriseId: user.entrepriseId },
      include: {
        client: { select: { nom: true } },
        lignes: true
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(factures);
  } catch (error) {
    console.error('Erreur lecture factures:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// ✅ POST - Créer une nouvelle facture et la lier AUTOMATIQUEMENT à l'entreprise
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;

  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'factures')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { clientId, dateFacture, dateEcheance, lignes, notes, fichierJointPath } = body;

    if (!clientId || !lignes || lignes.length === 0) {
      return NextResponse.json({ error: 'Client et au moins une ligne requis' }, { status: 400 });
    }

    let totalHt = 0;
    let totalTva = 0;

    const lignesData = lignes.map((ligne: any) => {
      const ht = ligne.quantite * ligne.prixUnitaire;
      const tva = ht * (ligne.tauxTva / 100);
      const total = ht + tva;

      totalHt += ht;
      totalTva += tva;

      return {
        designation: ligne.designation,
        quantite: parseInt(ligne.quantite),
        prixUnitaire: parseFloat(ligne.prixUnitaire),
        tauxTva: parseFloat(ligne.tauxTva) || 19.25,
        totalLigne: total,
      };
    });

    const totalTtc = totalHt + totalTva;

    const date = new Date();
    const numero = `FAC-${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}${String(date.getDate()).padStart(2,'0')}-${Math.floor(Math.random() * 1000)}`;

    const facture = await prisma.factureClient.create({
      data: {
        numero,
        clientId,
        dateFacture: new Date(dateFacture),
        dateEcheance: dateEcheance ? new Date(dateEcheance) : null,
        totalHt,
        totalTva,
        totalTtc,
        notes,
        fichierJointPath: fichierJointPath || null,
        entrepriseId: user.entrepriseId,
        lignes: {
          create: lignesData,
        },
      },
      include: { lignes: true },
    });

    return NextResponse.json(facture, { status: 201 });
  } catch (error) {
    console.error('Erreur création facture:', error);
    return NextResponse.json({ error: 'Erreur lors de la création' }, { status: 500 });
  }
}