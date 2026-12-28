import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

export async function POST(request: NextRequest) {
  // ✅ Authentification unique (Suppression du doublon)
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  // Debug: Vérifier si prisma est bien défini
  if (!prisma) {
    console.error('❌ ERREUR CRITIQUE: Le client Prisma est undefined !');
    return NextResponse.json({ 
      error: 'Erreur serveur interne: Base de données non initialisée.' 
    }, { status: 500 });
  }

  // Sécurité : Autoriser Admin, DG, SuperAdmin et Propriétaire
  const isAuthorized = 
    user?.isOwner || 
    user?.role === 'admin' || 
    user?.role === 'super_admin' || 
    user?.role === 'dg';

  if (!isAuthorized) {
    return NextResponse.json({ 
      error: 'Accès refusé. Seul un Administrateur (DG/Admin) peut configurer les validations.' 
    }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { documentType, documentId, steps } = body;

    // Validation des données entrantes
    if (!documentType || !documentId || !Array.isArray(steps)) {
      return NextResponse.json({ error: 'Données invalides' }, { status: 400 });
    }

    // Vérifier si un workflow existe déjà
    const existing = await prisma.documentWorkflow.findUnique({
      where: { documentType_documentId: { documentType, documentId } }
    });
    
    if (existing) {
      return NextResponse.json({ error: 'Un workflow existe déjà pour ce document' }, { status: 409 });
    }

    // Créer le Workflow parent avec ses étapes
    const workflow = await prisma.documentWorkflow.create({
      data: {
        documentType,
        documentId,
        entrepriseId: user?.entrepriseId!, // S'assurer que l'utilisateur a une entreprise
        statut: 'EN_COURS',
        steps: {
          create: steps.map((s: any) => ({
            orderIndex: s.orderIndex,
            posteLabel: s.posteLabel,
            roleRequired: s.roleRequired || null,
            userIdRequired: s.userIdRequired || null,
            statut: 'ATTENTE'
          }))
        }
      }
    });

    return NextResponse.json(workflow, { status: 201 });

  } catch (err: any) {
    console.error('❌ Erreur lors de la création du workflow:', err);
    return NextResponse.json({ 
      error: err.message || 'Erreur inconnue lors de la sauvegarde' 
    }, { status: 500 });
  }
}
