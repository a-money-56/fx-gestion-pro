import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const getStatutStock = (quantite: number, seuil: number) => {
  if (quantite === 0) return 'rupture';
  if (quantite <= seuil) return 'faible';
  return 'disponible';
};

// PUT - Modifier un article
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const quantite = parseInt(body.quantiteStock) || 0;
    const seuil = parseInt(body.seuilAlerte) || 5;
    const statutStock = getStatutStock(quantite, seuil);

    const article = await prisma.article.update({
      where: { id: params.id },
      data: {
        reference: body.reference,
        nom: body.nom,
        description: body.description,
        prixAchat: parseFloat(body.prixAchat) || 0,
        prixVente: parseFloat(body.prixVente),
        quantiteStock: quantite,
        seuilAlerte: seuil,
        statutStock,
        uniteMesure: body.uniteMesure,
        categorie: body.categorie,
      },
    });

    return NextResponse.json(article);
  } catch (error) {
    console.error('Erreur modification article:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// DELETE - Supprimer un article
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.article.delete({
      where: { id: params.id },
    });
    return NextResponse.json({ message: 'Article supprimé' });
  } catch (error) {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}