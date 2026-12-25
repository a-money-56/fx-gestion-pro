import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// POST - Générer automatiquement les écritures comptables
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { depuis } = body; // 'factures', 'depenses', 'toutes'

    const resultats = { ecrituresCreees: 0, erreurs: [] as string[] };

    // === GÉNÉRATION DEPUIS LES FACTURES CLIENTS ===
    if (depuis === 'factures' || depuis === 'toutes') {
      const factures = await prisma.factureClient.findMany({
        include: { lignes: true, client: true },
      });
      
      // Pour simplifier, on génère pour toutes les factures qui n'ont pas déjà une écriture liée
      const ecrituresExistantes = await prisma.ecriture.findMany({
        where: { genereDepuis: 'facture_client' },
      });
      const idsFacturesTraitees = new Set(
        ecrituresExistantes.map(e => e.genereDeId).filter(Boolean)
      );

      for (const facture of factures) {
        if (idsFacturesTraitees.has(facture.id)) continue;

        try {
          // Écriture de vente : D 411 Client / C 701 Ventes + C 442 TVA
          await prisma.ecriture.create({
            data: {
              date: facture.dateFacture,
              libelle: `Facture ${facture.numero} - ${facture.client.nom}`,
              pieceRef: facture.numero,
              type: 'automatique',
              genereDepuis: 'facture_client',
              genereDeId: facture.id,
              lignes: {
                create: [
                  {
                    // Chercher le compte 411000
                    compte: { connect: { numero: '411000' } },
                    debit: facture.totalTtc,
                    credit: 0,
                    libelle: `Client ${facture.client.nom}`,
                  },
                  {
                    compte: { connect: { numero: '701000' } },
                    debit: 0,
                    credit: facture.totalHt,
                    libelle: `Vente ${facture.numero}`,
                  },
                  {
                    compte: { connect: { numero: '442000' } },
                    debit: 0,
                    credit: facture.totalTva,
                    libelle: `TVA ${facture.numero}`,
                  },
                ],
              },
            },
          });
          resultats.ecrituresCreees++;
        } catch (err: any) {
          resultats.erreurs.push(`Facture ${facture.numero}: ${err.message}`);
        }
      }
    }

    // === GÉNÉRATION DEPUIS LES DÉPENSES ===
    if (depuis === 'depenses' || depuis === 'toutes') {
      const depenses = await prisma.depense.findMany();

      const ecrituresExistantes = await prisma.ecriture.findMany({
        where: { genereDepuis: 'depense' },
      });
      const idsDepensesTraitees = new Set(
        ecrituresExistantes.map(e => e.genereDeId).filter(Boolean)
      );

      for (const depense of depenses) {
        if (idsDepensesTraitees.has(depense.id)) continue;

        try {
          // Déterminer le compte de charge selon la catégorie
          let compteCharge = '607000'; // Par défaut : services extérieurs
          if (depense.categorie === 'Loyer') compteCharge = '613000';
          else if (depense.categorie === 'Électricité / Eau') compteCharge = '614000';
          else if (depense.categorie === 'Internet / Téléphone') compteCharge = '626000';
          else if (depense.categorie === 'Fournitures') compteCharge = '601000';

          // Écriture : D 6xx Charge / C 521 Banque (ou 571 Caisse)
          await prisma.ecriture.create({
            data: {
              date: depense.dateDepense,
              libelle: `Dépense - ${depense.categorie}: ${depense.description || 'Sans description'}`,
              pieceRef: `DEP-${depense.id.substring(0, 8)}`,
              type: 'automatique',
              genereDepuis: 'depense',
              genereDeId: depense.id,
              lignes: {
                create: [
                  {
                    compte: { connect: { numero: compteCharge } },
                    debit: depense.montant,
                    credit: 0,
                    libelle: depense.description || depense.categorie,
                  },
                  {
                    compte: { connect: { numero: '521000' } }, // Banque par défaut
                    debit: 0,
                    credit: depense.montant,
                    libelle: 'Paiement banque',
                  },
                ],
              },
            },
          });
          resultats.ecrituresCreees++;
        } catch (err: any) {
          resultats.erreurs.push(`Dépense ${depense.id}: ${err.message}`);
        }
      }
    }

    return NextResponse.json(resultats);
  } catch (error) {
    console.error('Erreur auto-génération:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}