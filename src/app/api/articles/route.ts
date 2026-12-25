import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkPermission } from '@/lib/apiAuth';

const getStatutStock = (quantite: number, seuil: number) => {
  if (quantite === 0) return 'rupture';
  if (quantite <= seuil) return 'faible';
  return 'disponible';
};

// ✅ GET - Lister UNIQUEMENT les articles de l'entreprise connectée
export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'stocks')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const articles = await prisma.article.findMany({ 
      where: { 
        entrepriseId: user.entrepriseId // ✅ FILTRE CRUCIAL : Isolement des stocks
      },
      orderBy: { createdAt: 'desc' } 
    });
    return NextResponse.json(articles);
  } catch (error) {
    console.error('Erreur lecture articles:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// ✅ POST - Créer un article et le lier AUTOMATIQUEMENT à l'entreprise
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'stocks')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { reference, nom, description, prixAchat, prixVente, quantiteStock, seuilAlerte, uniteMesure, categorie } = body;

    if (!reference || !nom || !prixVente) {
      return NextResponse.json({ error: 'Référence, nom et prix de vente requis' }, { status: 400 });
    }

    const quantite = parseInt(quantiteStock) || 0;
    const seuil = parseInt(seuilAlerte) || 5;
    const statutStock = getStatutStock(quantite, seuil);

    const article = await prisma.article.create({
      data: {
        reference,
        nom,
        description,
        prixAchat: parseFloat(prixAchat) || 0,
        prixVente: parseFloat(prixVente),
        quantiteStock: quantite,
        seuilAlerte: seuil,
        statutStock,
        uniteMesure: uniteMesure || 'unité',
        categorie,
        entrepriseId: user.entrepriseId, // ✅ LIAISON CRUCIALE : L'article appartient à cette entreprise
      },
    });

    return NextResponse.json(article, { status: 201 });
  } catch (error) {
    console.error('Erreur création article:', error);
    return NextResponse.json({ error: 'Erreur lors de la création' }, { status: 500 });
  }
}