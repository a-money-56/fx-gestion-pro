import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { statutPaiement, montantPaye } = body;

    const facture = await prisma.factureClient.update({
      where: { id: params.id },
      data: {
        statutPaiement: statutPaiement,
        montantPaye: montantPaye !== undefined ? montantPaye : undefined,
      },
      include: { client: { select: { nom: true } }, lignes: true },
    });

    return NextResponse.json(facture);
  } catch (error) {
    console.error('Erreur mise à jour facture:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.factureClient.delete({
      where: { id: params.id },
    });
    return NextResponse.json({ message: 'Facture supprimée' });
  } catch (error) {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}