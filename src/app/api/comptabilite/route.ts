import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkPermission } from '@/lib/apiAuth';

// ✅ GET - Récupérer les données comptables ISOLÉES
export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  if (!checkPermission(user, 'comptabilite')) return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    
    // ✅ FILTRE CRUCIAL pour toutes les requêtes comptables
    const entrepriseFilter = { entrepriseId: user.entrepriseId };

    // === PLAN COMPTABLE ===
    if (type === 'comptes') {
      const comptes = await prisma.compte.findMany({
        where: { ...entrepriseFilter, estActif: true },
        orderBy: { numero: 'asc' },
      });
      return NextResponse.json(comptes);
    }

    // === JOURNAL DES ÉCRITURES ===
    if (type === 'ecritures') {
      const ecritures = await prisma.ecriture.findMany({
        where: entrepriseFilter,
        include: {
          lignes: {
            include: { compte: true },
            orderBy: { id: 'asc' },
          },
        },
        orderBy: { date: 'desc' },
      });
      return NextResponse.json(ecritures);
    }

    // === BALANCE GÉNÉRALE ===
    if (type === 'balance') {
      const lignes = await prisma.ligneEcriture.findMany({
        where: {
          ecriture: entrepriseFilter
        },
        include: { compte: true },
      });

      const balance: Record<string, any> = {};
      
      lignes.forEach((ligne) => {
        const num = ligne.compte.numero;
        if (!balance[num]) {
          balance[num] = {
            numero: num,
            libelle: ligne.compte.libelle,
            classe: ligne.compte.classe,
            totalDebit: 0,
            totalCredit: 0,
          };
        }
        balance[num].totalDebit += ligne.debit || 0;
        balance[num].totalCredit += ligne.credit || 0;
      });

      const balanceArray = Object.values(balance)
        .map((b: any) => ({
          ...b,
          soldeDebit: b.totalDebit > b.totalCredit ? b.totalDebit - b.totalCredit : 0,
          soldeCredit: b.totalCredit > b.totalDebit ? b.totalCredit - b.totalDebit : 0,
        }))
        .sort((a: any, b: any) => a.numero.localeCompare(b.numero));

      return NextResponse.json(balanceArray);
    }

    return NextResponse.json({ error: 'Type invalide. Utilisez: comptes, ecritures ou balance' }, { status: 400 });
  } catch (error: any) {
    console.error('❌ [API Compta] Erreur:', error.message);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}

// ✅ POST - Créer une écriture manuelle (liée à l'entreprise)
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  // ✅ VÉRIFICATION AJOUTÉE : Rassure TypeScript que user n'est pas null
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }
  
  if (!checkPermission(user, 'comptabilite')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { date, libelle, pieceRef, lignes } = body;

    if (!date || !libelle || !lignes || lignes.length === 0) {
      return NextResponse.json({ error: 'Données incomplètes' }, { status: 400 });
    }

    const totalDebit = lignes.reduce((sum: number, l: any) => sum + (parseFloat(l.debit) || 0), 0);
    const totalCredit = lignes.reduce((sum: number, l: any) => sum + (parseFloat(l.credit) || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      return NextResponse.json({ error: `Écriture non équilibrée. Débit: ${totalDebit}, Crédit: ${totalCredit}` }, { status: 400 });
    }

    const ecriture = await prisma.ecriture.create({
      data: {
        date: new Date(date),
        libelle,
        pieceRef: pieceRef || null,
        type: 'manuel',
        entrepriseId: user.entrepriseId, // ✅ LIAISON CRUCIALE
        lignes: {
          create: lignes.map((l: any) => ({
            compteId: l.compteId,
            debit: parseFloat(l.debit) || 0,
            credit: parseFloat(l.credit) || 0,
            libelle: l.libelle || null,
          })),
        },
      },
      include: { lignes: { include: { compte: true } } },
    });

    return NextResponse.json(ecriture, { status: 201 });
  } catch (error: any) {
    console.error('❌ [API Compta POST] Erreur:', error.message);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}

// ✅ PUT - Modifier une écriture (en vérifiant qu'elle appartient à l'entreprise)
export async function PUT(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  // ✅ VÉRIFICATION AJOUTÉE : Rassure TypeScript que user n'est pas null
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }
  
  if (!checkPermission(user, 'comptabilite')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, date, libelle, pieceRef, lignes, estValidee } = body;

    if (!id) return NextResponse.json({ error: 'ID manquant' }, { status: 400 });

    const totalDebit = lignes.reduce((sum: number, l: any) => sum + (parseFloat(l.debit) || 0), 0);
    const totalCredit = lignes.reduce((sum: number, l: any) => sum + (parseFloat(l.credit) || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      return NextResponse.json({ error: `Écriture non équilibrée. Débit: ${totalDebit}, Crédit: ${totalCredit}` }, { status: 400 });
    }

    await prisma.ligneEcriture.deleteMany({ where: { ecritureId: id } });

    const ecriture = await prisma.ecriture.update({
      where: { 
        id,
        entrepriseId: user.entrepriseId // ✅ SÉCURITÉ : On ne modifie que les écritures de son entreprise
      },
      data: {
        date: new Date(date),
        libelle,
        pieceRef: pieceRef || null,
        estValidee: estValidee !== undefined ? estValidee : false,
        type: 'ajuste',
        lignes: {
          create: lignes.map((l: any) => ({
            compteId: l.compteId,
            debit: parseFloat(l.debit) || 0,
            credit: parseFloat(l.credit) || 0,
            libelle: l.libelle || null,
          })),
        },
      },
      include: { lignes: { include: { compte: true } } },
    });

    return NextResponse.json(ecriture);
  } catch (error: any) {
    console.error('❌ [API Compta PUT] Erreur:', error.message);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}