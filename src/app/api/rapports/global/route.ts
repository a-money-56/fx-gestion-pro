import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    const body = await request.json();
    const { dateDebut, dateFin } = body;

    const dateFilter = {
      gte: new Date(dateDebut),
      lte: new Date(dateFin),
    };

    // ✅ FILTRE CRUCIAL : Toutes les requêtes sont limitées à l'entreprise
    const entrepriseFilter = { entrepriseId: user.entrepriseId };

    // 1. Indicateurs Clés (KPI)
    const caTotal = await prisma.factureClient.aggregate({
      where: { ...entrepriseFilter, dateFacture: dateFilter, statutPaiement: { in: ['reglee', 'partiellement_reglee'] } },
      _sum: { totalTtc: true },
    });

    const depensesTotales = await prisma.depense.aggregate({
      where: { ...entrepriseFilter, dateDepense: dateFilter },
      _sum: { montant: true },
    });

    const resultatNet = (caTotal._sum.totalTtc || 0) - (depensesTotales._sum.montant || 0);

    // 2. Top 10 Clients
    const facturesClients = await prisma.factureClient.findMany({
      where: { ...entrepriseFilter, dateFacture: dateFilter, statutPaiement: { in: ['reglee', 'partiellement_reglee'] } },
      include: { client: true },
    });

    const clientsMap = facturesClients.reduce((acc: any, f: any) => {
      if (!acc[f.clientId]) acc[f.clientId] = { nom: f.client.nom, ca: 0, nbFactures: 0 };
      acc[f.clientId].ca += f.totalTtc;
      acc[f.clientId].nbFactures += 1;
      return acc;
    }, {});
    const topClients = Object.values(clientsMap).sort((a: any, b: any) => b.ca - a.ca).slice(0, 10);

    // 3. Top 10 Articles
    const lignes = await prisma.ligneFacture.findMany({
      where: { 
        facture: { 
          ...entrepriseFilter,
          dateFacture: dateFilter 
        } 
      },
    });
    const articlesMap = lignes.reduce((acc: any, l: any) => {
      if (!acc[l.designation]) acc[l.designation] = { designation: l.designation, qte: 0, ca: 0 };
      acc[l.designation].qte += l.quantite;
      acc[l.designation].ca += l.totalLigne;
      return acc;
    }, {});
    const topArticles = Object.values(articlesMap).sort((a: any, b: any) => b.qte - a.qte).slice(0, 10);

    // 4. Résumé Comptable
    const ecritures = await prisma.ecriture.findMany({
      where: { ...entrepriseFilter, date: dateFilter },
      include: { lignes: true },
    });
    let totalDebit = 0, totalCredit = 0;
    ecritures.forEach(e => e.lignes.forEach(l => { totalDebit += l.debit; totalCredit += l.credit; }));

    return NextResponse.json({
      kpi: { ca: caTotal._sum.totalTtc || 0, depenses: depensesTotales._sum.montant || 0, resultat: resultatNet },
      topClients,
      topArticles,
      compta: { totalDebit, totalCredit, nbEcritures: ecritures.length },
    });
  } catch (error) {
    console.error('Erreur rapport global:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}