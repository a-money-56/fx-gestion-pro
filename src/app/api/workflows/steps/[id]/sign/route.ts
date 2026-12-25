import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  // ✅ GARDE FOUS : Vérifier qu'on a au moins un identifiant
  if (!user || (!user.id && !user.email)) {
    return NextResponse.json({ 
      error: 'Session invalide : Identifiant utilisateur manquant dans le token.' 
    }, { status: 401 });
  }

  try {
    const stepId = params.id;
    const body = await request.json();
    const { signatureImage } = body;

    if (!signatureImage) {
      return NextResponse.json({ error: 'Image de signature manquante' }, { status: 400 });
    }

    // 1. Récupérer l'étape cible
    const targetStep = await prisma.validationStep.findUnique({
      where: { id: stepId },
      include: { workflow: true }
    });

    if (!targetStep) {
      return NextResponse.json({ error: 'Étape introuvable' }, { status: 404 });
    }

    if (targetStep.statut !== 'ATTENTE') {
      return NextResponse.json({ error: 'Cette étape a déjà été traitée.' }, { status: 409 });
    }

    // 2. VÉRIFICATION DE L'ORDRE CHRONOLOGIQUE
    const previousSteps = await prisma.validationStep.findMany({
      where: {
        workflowId: targetStep.workflowId,
        orderIndex: { lt: targetStep.orderIndex }
      }
    });

    const allPreviousSigned = previousSteps.every(s => s.statut === 'SIGNE');
    if (!allPreviousSigned) {
      return NextResponse.json({ 
        error: 'Ordre de validation incorrect. Veuillez attendre que les étapes précédentes soient validées.' 
      }, { status: 403 });
    }

    // 3. ✅ CORRECTION CRUCIALE : Récupérer l'utilisateur en DB
    // On utilise l'ID s'il existe, sinon on fallback sur l'EMAIL
    const dbUser = await prisma.utilisateur.findUnique({
      where: user.id ? { id: user.id } : { email: user.email! },
      select: { 
        id: true, 
        email: true,
        nomComplet: true,
        role: true, 
        poste: true 
      }
    });

    if (!dbUser) {
      console.error("❌ Utilisateur non trouvé en base pour ID/Email:", user.id || user.email);
      return NextResponse.json({ error: 'Utilisateur introuvable en base de données.' }, { status: 404 });
    }

    // 4. VÉRIFICATION DES PERMISSIONS (LOGS DE DEBUG)
    let hasPermission = false;

    console.log("🔍 DEBUG PERMISSIONS WORKFLOW:");
    console.log("User DB ID:", dbUser.id);
    console.log("User DB Role:", dbUser.role);
    console.log("User DB Poste:", dbUser.poste);
    console.log("Step userIdRequired:", targetStep.userIdRequired);
    console.log("Step roleRequired:", targetStep.roleRequired);

    if (targetStep.userIdRequired) {
      hasPermission = (dbUser.id === targetStep.userIdRequired);
      console.log("-> Vérification par ID utilisateur:", hasPermission);
    } else if (targetStep.roleRequired) {
      const userRoleClean = (dbUser.role || '').toUpperCase().trim();
      const userPosteClean = (dbUser.poste || '').toUpperCase().trim();
      const requiredRoleClean = targetStep.roleRequired.toUpperCase().trim();

      console.log("-> Comparaison Role/Poste:");
      console.log("   User Role Clean:", userRoleClean);
      console.log("   User Poste Clean:", userPosteClean);
      console.log("   Required Clean:", requiredRoleClean);

      hasPermission =
        userRoleClean === requiredRoleClean ||
        userPosteClean === requiredRoleClean ||
        userPosteClean.includes(requiredRoleClean) ||
        requiredRoleClean.includes(userPosteClean);

      console.log("-> Résultat vérification Role/Poste:", hasPermission);
    }

    if (!hasPermission) {
      return NextResponse.json({ 
        error: `Accès refusé. Votre profil (Rôle: "${dbUser.role}", Poste: "${dbUser.poste}") ne correspond pas à l'exigence de cette étape (Requis: "${targetStep.roleRequired}" ou ID: "${targetStep.userIdRequired}").` 
      }, { status: 403 });
    }

    // 5. SAUVEGARDE DE LA SIGNATURE
    await prisma.validationStep.update({
      where: { id: stepId },
      data: {
        statut: 'SIGNE',
        signatureImage,
        signedByUserId: dbUser.id,
        signedAt: new Date()
      }
    });

    // 6. MISE À JOUR DU STATUT GLOBAL
    const remainingSteps = await prisma.validationStep.count({
      where: { workflowId: targetStep.workflowId, statut: 'ATTENTE' }
    });

    await prisma.documentWorkflow.update({
      where: { id: targetStep.workflowId },
      data: { statut: remainingSteps === 0 ? 'COMPLETE' : 'EN_COURS' }
    });

    return NextResponse.json({ success: true, message: 'Signature enregistrée avec succès' });

  } catch (err: any) {
    console.error('❌ Erreur signature:', err);
    return NextResponse.json({ error: err.message || 'Erreur serveur' }, { status: 500 });
  }
}