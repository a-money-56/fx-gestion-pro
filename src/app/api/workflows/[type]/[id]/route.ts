import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

export async function GET(
  request: NextRequest,
  { params }: { params: { type: string; id: string } }
) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    const documentType = params.type;
    const documentId = params.id;

    const workflow = await prisma.documentWorkflow.findUnique({
      where: {
        documentType_documentId: {
          documentType,
          documentId,
        },
      },
      include: {
        steps: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!workflow) {
      return NextResponse.json(null);
    }

    // ✅ CORRECTION CRUCIALE : Récupérer le nom ET le poste de chaque signataire
    const enrichedSteps = await Promise.all(
      workflow.steps.map(async (step) => {
        let signedByNom = null;
        let signedByPoste = null;
        let signedByEmail = null;

        if (step.signedByUserId) {
          const signer = await prisma.utilisateur.findUnique({
            where: { id: step.signedByUserId },
            select: { 
              nomComplet: true, 
              poste: true,
              email: true 
            }
          });
          
          if (signer) {
            signedByNom = signer.nomComplet;
            signedByPoste = signer.poste;
            signedByEmail = signer.email;
          }
        }

        return {
          id: step.id,
          orderIndex: step.orderIndex,
          posteLabel: step.posteLabel,
          roleRequired: step.roleRequired,
          userIdRequired: step.userIdRequired,
          statut: step.statut,
          signatureImage: step.signatureImage,
          signedByUserId: step.signedByUserId,
          signedAt: step.signedAt,
          signedByNom,      // ✅ Nom complet du signataire
          signedByPoste,    // ✅ Poste du signataire
          signedByEmail,    // ✅ Email du signataire
        };
      })
    );

    return NextResponse.json({
      id: workflow.id,
      statut: workflow.statut,
      documentType: workflow.documentType,
      documentId: workflow.documentId,
      steps: enrichedSteps,
    });

  } catch (err: any) {
    console.error('Erreur récupération workflow:', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}