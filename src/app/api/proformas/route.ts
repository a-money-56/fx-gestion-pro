import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

// GET : Récupérer toutes les proformas
export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;

  try {
    const proformas = await prisma.proforma.findMany({
      where: { entrepriseId: user?.entrepriseId || null },
      include: {
        client: true,
        lignes: true,
      },
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(proformas);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST : Créer une nouvelle proforma
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;

  try {
    const body = await request.json();
    const { clientId, dateProforma, dateValidite, lignes, notes } = body;

    if (!clientId || !dateProforma || !lignes || lignes.length === 0) {
      return NextResponse.json({ error: 'Données incomplètes' }, { status: 400 });
    }

    // Calculer les totaux
    let totalHt = 0;
    let totalTva = 0;
    const lignesWithTotals = lignes.map((l: any) => {
      const ligneHt = l.quantite * l.prixUnitaire;
      const ligneTva = ligneHt * (l.tauxTva / 100);
      totalHt += ligneHt;
      totalTva += ligneTva;
      return {
        ...l,
        totalLigne: ligneHt + ligneTva
      };
    });

    // Générer le numéro
    const year = new Date(dateProforma).getFullYear();
    const month = String(new Date(dateProforma).getMonth() + 1).padStart(2, '0');
    const count = await prisma.proforma.count({
      where: {
        dateProforma: {
          gte: new Date(`${year}-${month}-01`),
          lt: new Date(`${year}-${Number(month) === 12 ? year + 1 : year}-${Number(month) === 12 ? 1 : Number(month) + 1}-01`)
        }
      }
    });
    const numero = `PRO-${year}${month}-${String(count + 1).padStart(3, '0')}`;

    const proforma = await prisma.proforma.create({
      data: {
        numero,
        clientId,
        entrepriseId: user?.entrepriseId || null,
        dateProforma: new Date(dateProforma),
        dateValidite: dateValidite ? new Date(dateValidite) : null,
        totalHt,
        totalTva,
        totalTtc: totalHt + totalTva,
        notes,
        createdById: user!.id,
        lignes: {
          create: lignesWithTotals
        }
      },
      include: {
        client: true,
        lignes: true
      }
    });

    return NextResponse.json(proforma, { status: 201 });
  } catch (err: any) {
    console.error('Erreur création proforma:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
   // Force update for Vercel build
