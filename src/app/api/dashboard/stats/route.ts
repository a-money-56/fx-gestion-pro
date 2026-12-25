import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;

  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // ✅ FILTRE CRUCIAL : Toutes les requêtes sont filtrées par entrepriseId
    const entrepriseFilter = { entrepriseId: user.entrepriseId };

    // 1. Chiffre d'affaires total (factures réglées ou partiellement)
    const caTotal = await prisma.factureClient.aggregate({
      where: { 
        ...entrepriseFilter,
        statutPaiement: { in: ['reglee', 'partiellement_reglee'] } 
      },
      _sum: { totalTtc: true },
    });

    // 2. Factures en attente
    const facturesEnAttente = await prisma.factureClient.count({
      where: { 
        ...entrepriseFilter,
        statutPaiement: 'non_reglee' 
      },
    });

    // 3. Dépenses du mois en cours
    const depensesMois = await prisma.depense.aggregate({
      where: { 
        ...entrepriseFilter,
        dateDepense: { gte: startOfMonth } 
      },
      _sum: { montant: true },
    });

    // 4. Nombre d'articles en stock (quantité > 0)
    const articlesStock = await prisma.article.count({
      where: { 
        ...entrepriseFilter,
        quantiteStock: { gt: 0 } 
      },
    });

    // 5. Activités récentes (4 dernières factures)
    const dernieresFactures = await prisma.factureClient.findMany({
      where: entrepriseFilter,
      take: 4,
      orderBy: { createdAt: 'desc' },
      include: { client: { select: { nom: true } } },
    });

    const activites = dernieresFactures.map(f => ({
      id: f.id,
      message: `Facture #${f.numero} ${f.statutPaiement === 'reglee' ? 'payée' : 'en attente'} par ${f.client.nom}`,
      amount: `${f.statutPaiement === 'reglee' ? '+' : ''}${f.totalTtc.toLocaleString('fr-FR')} FCFA`,
      time: 'Récemment',
      status: f.statutPaiement === 'reglee' ? 'success' : 'info'
    }));

    // 6. Alertes
    const allArticles = await prisma.article.findMany({
      where: entrepriseFilter,
    });
    const stockCritiqueCount = allArticles.filter(a => a.quantiteStock <= a.seuilAlerte).length;

    const facturesRetard = await prisma.factureClient.count({
      where: {
        ...entrepriseFilter,
        statutPaiement: 'non_reglee',
        dateEcheance: { lt: now },
      },
    });

    // Trésorerie simplifiée (CA total - Dépenses totales)
    const totalDepenses = await prisma.depense.aggregate({ 
      where: entrepriseFilter,
      _sum: { montant: true } 
    });
    const tresorerie = (caTotal._sum.totalTtc || 0) - (totalDepenses._sum.montant || 0);

    return NextResponse.json({
      caTotal: caTotal._sum.totalTtc || 0,
      facturesEnAttente,
      depensesMois: depensesMois._sum.montant || 0,
      articlesStock,
      activites,
      alertes: {
        stockCritique: stockCritiqueCount,
        facturesRetard,
        tresorerie,
      }
    });
  } catch (error) {
    console.error('Erreur stats dashboard:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}