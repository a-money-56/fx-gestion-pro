import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkPermission } from '@/lib/apiAuth';

// ✅ GET - Récupérer UNIQUEMENT les fournisseurs de l'entreprise connectée
export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'fournisseurs')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const fournisseurs = await prisma.fournisseur.findMany({ 
      where: { 
        entrepriseId: user.entrepriseId // ✅ FILTRE CRUCIAL
      },
      orderBy: { nom: 'asc' } 
    });
    return NextResponse.json(fournisseurs);
  } catch (error) {
    console.error('Erreur lecture fournisseurs:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// ✅ POST - Créer un fournisseur et le lier AUTOMATIQUEMENT à l'entreprise
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'fournisseurs')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { nom, email, telephone, adresse, ville, pays, specialite, notes } = body;

    if (!nom) return NextResponse.json({ error: 'Le nom est requis' }, { status: 400 });

    const fournisseur = await prisma.fournisseur.create({
      data: {
        nom,
        email: email || null,
        telephone: telephone || null,
        adresse: adresse || null,
        ville: ville || null,
        pays: pays || 'Cameroun',
        specialite: specialite || null,
        notes: notes || null,
        entrepriseId: user.entrepriseId, // ✅ LIAISON CRUCIALE
      },
    });

    return NextResponse.json(fournisseur, { status: 201 });
  } catch (error: any) {
    console.error('Erreur création fournisseur:', error);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}

// ✅ PUT - Modifier un fournisseur (en vérifiant qu'il appartient bien à l'entreprise)
export async function PUT(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'fournisseurs')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    if (!id) return NextResponse.json({ error: 'ID manquant' }, { status: 400 });

    const body = await request.json();
    
    // ✅ SÉCURITÉ : On s'assure que le fournisseur modifié appartient à l'entreprise
    const fournisseur = await prisma.fournisseur.update({
      where: { 
        id,
        entrepriseId: user.entrepriseId 
      },
      data: {
        nom: body.nom,
        email: body.email || null,
        telephone: body.telephone || null,
        adresse: body.adresse || null,
        ville: body.ville || null,
        pays: body.pays || 'Cameroun',
        specialite: body.specialite || null,
        notes: body.notes || null,
      },
    });

    return NextResponse.json(fournisseur);
  } catch (error: any) {
    console.error('Erreur modification fournisseur:', error);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}

// ✅ DELETE - Supprimer un fournisseur (en vérifiant qu'il appartient bien à l'entreprise)
export async function DELETE(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'fournisseurs')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    if (!id) return NextResponse.json({ error: 'ID manquant' }, { status: 400 });

    // ✅ SÉCURITÉ MAXIMALE : On s'assure que la suppression ne concerne que l'entreprise de l'utilisateur
    await prisma.fournisseur.delete({ 
      where: { 
        id,
        entrepriseId: user.entrepriseId 
      } 
    });
    
    return NextResponse.json({ message: 'Fournisseur supprimé' });
  } catch (error: any) {
    console.error('Erreur suppression fournisseur:', error);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}