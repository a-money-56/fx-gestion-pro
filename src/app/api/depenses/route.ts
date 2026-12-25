import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkPermission } from '@/lib/apiAuth';

// ✅ GET - Lister UNIQUEMENT les dépenses de l'entreprise connectée
export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'depenses')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const depenses = await prisma.depense.findMany({ 
      where: { 
        entrepriseId: user.entrepriseId // ✅ FILTRE CRUCIAL : Isolement des dépenses
      },
      orderBy: { dateDepense: 'desc' } 
    });
    return NextResponse.json(depenses);
  } catch (error) {
    console.error('Erreur lecture dépenses:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// ✅ POST - Créer une dépense et la lier AUTOMATIQUEMENT à l'entreprise
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'depenses')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { categorie, montant, dateDepense, description, justificatifPath } = body;

    if (!categorie || !montant || !dateDepense) {
      return NextResponse.json({ error: 'Catégorie, montant et date sont requis' }, { status: 400 });
    }

    const depense = await prisma.depense.create({
      data: {
        categorie,
        montant: parseFloat(montant),
        dateDepense: new Date(dateDepense),
        description: description || '',
        justificatifPath: justificatifPath || null,
        entrepriseId: user.entrepriseId, // ✅ LIAISON CRUCIALE : La dépense appartient à cette entreprise
      },
    });

    return NextResponse.json(depense, { status: 201 });
  } catch (error) {
    console.error('Erreur création dépense:', error);
    return NextResponse.json({ error: 'Erreur lors de la création' }, { status: 500 });
  }
}

// ✅ DELETE - Supprimer une dépense (en vérifiant qu'elle appartient bien à l'entreprise)
export async function DELETE(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'depenses')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'ID requis' }, { status: 400 });

    // ✅ SÉCURITÉ MAXIMALE : On s'assure que la dépense supprimée appartient bien à l'entreprise de l'utilisateur
    await prisma.depense.delete({ 
      where: { 
        id,
        entrepriseId: user.entrepriseId 
      } 
    });
    
    return NextResponse.json({ message: 'Dépense supprimée' });
  } catch (error) {
    console.error('Erreur suppression dépense:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}