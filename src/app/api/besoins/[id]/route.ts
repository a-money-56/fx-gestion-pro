import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

interface Params {
  params: { id: string };
}

// PUT - Mettre à jour le statut d'un besoin (Approuvé / Rejeté)
export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { id } = params;
    const body = await request.json();
    const { statut } = body;

    if (!['approuve', 'rejete'].includes(statut)) {
      return NextResponse.json({ error: 'Statut invalide. Utilisez "approuve" ou "rejete"' }, { status: 400 });
    }

    const besoin = await prisma.besoin.update({
      where: { id },
      data: { statut },
    });

    return NextResponse.json(besoin);
  } catch (error: any) {
    console.error('Erreur mise à jour besoin:', error);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}

// DELETE - Supprimer un besoin (Optionnel, utile pour l'admin)
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id } = params;
    
    await prisma.besoin.delete({ where: { id } });
    return NextResponse.json({ message: 'Besoin supprimé' });
  } catch (error: any) {
    console.error('Erreur suppression besoin:', error);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}