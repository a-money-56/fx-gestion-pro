import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkPermission } from '@/lib/apiAuth';

// ✅ GET - Lister UNIQUEMENT les clients de l'entreprise connectée
export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'clients')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const clients = await prisma.client.findMany({ 
      where: { 
        entrepriseId: user!.entrepriseId // ✅ Utilisation de ! pour dire à TypeScript que user n'est pas null
      },
      orderBy: { createdAt: 'desc' } 
    });
    return NextResponse.json(clients);
  } catch (error) {
    console.error('Erreur lecture clients:', error);
    return NextResponse.json({ error: 'Erreur lors de la récupération' }, { status: 500 });
  }
}

// ✅ POST - Créer un client et le lier AUTOMATIQUEMENT à l'entreprise connectée
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'clients')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { nom, email, telephone, adresse, ville, pays, notes } = body;

    if (!nom) {
      return NextResponse.json({ error: 'Le nom est requis' }, { status: 400 });
    }

    const client = await prisma.client.create({
      data: { 
        nom, 
        email, 
        telephone, 
        adresse, 
        ville, 
        pays: pays || 'Cameroun', 
        notes,
        entrepriseId: user!.entrepriseId // ✅ Utilisation de ! pour dire à TypeScript que user n'est pas null
      },
    });

    return NextResponse.json(client, { status: 201 });
  } catch (error) {
    console.error('Erreur création client:', error);
    return NextResponse.json({ error: 'Erreur lors de la création' }, { status: 500 });
  }
}