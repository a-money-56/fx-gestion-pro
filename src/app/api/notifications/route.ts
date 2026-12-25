import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

  try {
    const notifications: any[] = [];
    const today = new Date();

    // 1. Alertes Stock Faible
    const lowStock = await prisma.article.findMany({
      where: { quantiteStock: { lte: prisma.article.fields.seuilAlerte } },
      take: 3,
      select: { nom: true, quantiteStock: true }
    });
    lowStock.forEach(item => {
      notifications.push({
        id: `stock-${item.nom}`,
        type: 'stock',
        message: `Stock faible : ${item.nom} (${item.quantiteStock} restants)`,
        time: 'Maintenant',
      });
    });

    // 2. Factures en retard (si l'utilisateur a accès)
    if (user.role === 'admin' || user.permissions?.includes('factures') || !user.permissions) {
      const overdueInvoices = await prisma.factureClient.findMany({
        where: { statutPaiement: 'non_reglee', dateEcheance: { lt: today } },
        take: 3,
        select: { numero: true, client: { select: { nom: true } } }
      });
      overdueInvoices.forEach(inv => {
        notifications.push({
          id: `facture-${inv.numero}`,
          type: 'facture',
          message: `Facture en retard : ${inv.numero} (${inv.client.nom})`,
          time: 'En retard',
        });
      });
    }

    // 3. Besoins en attente (pour l'admin)
    if (user.role === 'admin' || user.permissions?.includes('besoins') || !user.permissions) {
      const pendingNeeds = await prisma.besoin.findMany({
        where: { statut: 'en_attente' },
        take: 3,
        select: { titre: true, auteurNom: true }
      });
      pendingNeeds.forEach(need => {
        notifications.push({
          id: `besoin-${need.titre}`,
          type: 'besoin',
          message: `Nouveau besoin : "${need.titre}" par ${need.auteurNom}`,
          time: 'Récent',
        });
      });
    }

    // Trier par pertinence et limiter à 10
    return NextResponse.json(notifications.slice(0, 10));
  } catch (error) {
    console.error('Erreur notifications:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}