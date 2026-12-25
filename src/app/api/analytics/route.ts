import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const dateDebut = searchParams.get('dateDebut');
    const dateFin = searchParams.get('dateFin');

    // ✅ FILTRE CRUCIAL : Base de toutes les requêtes
    const entrepriseFilter = { entrepriseId: user.entrepriseId };

    // Filtres de période combinés au filtre d'entreprise
    const whereClause: any = { ...entrepriseFilter };
    if (dateDebut && dateFin) {
      whereClause.dateFacture = {
        gte: new Date(dateDebut),
        lte: new Date(dateFin),
      };
    }

    // 1. CA par client (factures réglées ou partiellement réglées)
    const caParClient = await prisma.factureClient.findMany({
      where: {
        ...whereClause,
        statutPaiement: { in: ['reglee', 'partiellement_reglee'] },
      },
      include: { client: true },
    });

    const caParClientAgrege = caParClient.reduce((acc: any, facture: any) => {
      const clientId = facture.clientId;
      if (!acc[clientId]) {
        acc[clientId] = { clientId, nom: facture.client.nom, totalCA: 0, nombreFactures: 0 };
      }
      acc[clientId].totalCA += facture.totalTtc;
      acc[clientId].nombreFactures += 1;
      return acc;
    }, {});

    const classementClients = Object.values(caParClientAgrege).sort((a: any, b: any) => b.totalCA - a.totalCA);

    // 2. Articles les plus vendus
    const lignesFactures = await prisma.ligneFacture.findMany({
      where: whereClause.dateFacture ? {
        facture: { ...entrepriseFilter, dateFacture: whereClause.dateFacture },
      } : {
        facture: entrepriseFilter
      },
    });

    const articlesVentes = lignesFactures.reduce((acc: any, ligne: any) => {
      const designation = ligne.designation;
      if (!acc[designation]) {
        acc[designation] = { designation, quantiteTotale: 0, chiffreAffaire: 0, nombreFactures: 0 };
      }
      acc[designation].quantiteTotale += ligne.quantite;
      acc[designation].chiffreAffaire += ligne.totalLigne;
      acc[designation].nombreFactures += 1;
      return acc;
    }, {});

    const classementArticles = Object.values(articlesVentes).sort((a: any, b: any) => b.quantiteTotale - a.quantiteTotale);

    // 3. CA mensuel
    const facturesMensuelles = await prisma.factureClient.findMany({
      where: { ...whereClause, statutPaiement: { in: ['reglee', 'partiellement_reglee'] } },
    });

    const caMensuel = facturesMensuelles.reduce((acc: any, facture: any) => {
      const date = new Date(facture.dateFacture);
      const mois = date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
      if (!acc[mois]) acc[mois] = { mois, ca: 0 };
      acc[mois].ca += facture.totalTtc;
      return acc;
    }, {});

    const evolutionCA = Object.values(caMensuel).sort((a: any, b: any) => {
      return new Date(a.mois).getTime() - new Date(b.mois).getTime();
    });

    // 4. Dépenses par catégorie
    const depensesWhere: any = { ...entrepriseFilter };
    if (dateDebut && dateFin) {
      depensesWhere.dateDepense = { gte: new Date(dateDebut), lte: new Date(dateFin) };
    }

    const depenses = await prisma.depense.findMany({ where: depensesWhere });

    const depensesParCategorie = depenses.reduce((acc: any, depense: any) => {
      if (!acc[depense.categorie]) acc[depense.categorie] = { categorie: depense.categorie, total: 0 };
      acc[depense.categorie].total += depense.montant;
      return acc;
    }, {});

    const repartitionDepenses = Object.values(depensesParCategorie);

    return NextResponse.json({
      classementClients,
      classementArticles,
      evolutionCA,
      repartitionDepenses,
    });
  } catch (error) {
    console.error('Erreur analytics:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}