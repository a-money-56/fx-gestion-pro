import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

export async function PUT(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    let entrepriseId = user.entrepriseId;
    if (!entrepriseId && user.email) {
      const dbUser = await prisma.utilisateur.findUnique({ 
        where: { email: user.email }, 
        select: { entrepriseId: true } 
      });
      entrepriseId = dbUser?.entrepriseId ?? undefined;
    }
    if (!entrepriseId) {
      const defaultEntreprise = await prisma.entreprise.findFirst({ orderBy: { createdAt: 'asc' } });
      entrepriseId = defaultEntreprise?.id;
    }
    if (!entrepriseId) {
      return NextResponse.json({ error: 'Aucune entreprise trouvée' }, { status: 400 });
    }

    const body = await request.json();
    const { headerColor } = body;

    if (!headerColor || !/^#[0-9A-F]{6}$/i.test(headerColor)) {
      return NextResponse.json({ error: 'Couleur invalide (format attendu: #RRGGBB)' }, { status: 400 });
    }

    await prisma.entreprise.update({
      where: { id: entrepriseId },
      data: { headerColor }
    });

    return NextResponse.json({ success: true, headerColor });

  } catch (error: any) {
    console.error('Erreur mise à jour couleur:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
