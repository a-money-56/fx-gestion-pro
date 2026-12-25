import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

// GET : Récupérer tous les types de documents de l'entreprise
export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    // 1. Récupérer les types existants pour cette entreprise
    let types = await prisma.documentType.findMany({
      where: { entrepriseId: user.entrepriseId || null },
      orderBy: { createdAt: 'asc' }
    });

    // 2. Si aucun type n'existe, initialiser avec les types par défaut
    if (types.length === 0) {
      const defaultTypes = [
        {
          code: 'FACTURE',
          nom: 'Facture Client',
          description: 'Document de vente facturé aux clients',
          icone: 'FileText',
          workflowEnabled: true,
          prefixeNumero: 'FAC-',
          defaultSteps: JSON.stringify([
            { posteLabel: 'Responsable Commercial', roleRequired: 'responsable achat/vente' },
            { posteLabel: 'Directeur Général', roleRequired: 'admin' }
          ])
        },
        {
          code: 'PROFORMA',
          nom: 'Proforma',
          description: 'Devis / Facture proforma avant validation',
          icone: 'FileSpreadsheet',
          workflowEnabled: false,
          prefixeNumero: 'PRO-'
        },
        {
          code: 'BON_COMMANDE',
          nom: 'Bon de Commande',
          description: 'Commande passée aux fournisseurs',
          icone: 'ShoppingCart',
          workflowEnabled: false,
          prefixeNumero: 'BC-'
        },
        {
          code: 'FICHE_PAIE',
          nom: 'Fiche de Paie',
          description: 'Bulletin de salaire des employés',
          icone: 'Wallet',
          workflowEnabled: true,
          prefixeNumero: 'FP-',
          defaultSteps: JSON.stringify([
            { posteLabel: 'Comptable', roleRequired: 'comptable' },
            { posteLabel: 'Directeur Général', roleRequired: 'admin' }
          ])
        },
        {
          code: 'ATTESTATION',
          nom: 'Attestation / Certificat',
          description: 'Attestation de stage, de travail, etc.',
          icone: 'Award',
          workflowEnabled: true,
          prefixeNumero: 'ATT-',
          defaultSteps: JSON.stringify([
            { posteLabel: 'DRH', roleRequired: 'admin' },
            { posteLabel: 'Directeur Général', roleRequired: 'admin' }
          ])
        },
        {
          code: 'DEVIS',
          nom: 'Devis',
          description: 'Proposition commerciale chiffrée',
          icone: 'Calculator',
          workflowEnabled: false,
          prefixeNumero: 'DEV-'
        },
        {
          code: 'AVOIR',
          nom: "Facture d'Avoir",
          description: 'Note de crédit / remboursement',
          icone: 'RotateCcw',
          workflowEnabled: true,
          prefixeNumero: 'AV-'
        },
        {
          code: 'RAPPORT',
          nom: 'Rapport / Compte-rendu',
          description: 'Documents internes de reporting',
          icone: 'BarChart3',
          workflowEnabled: false,
          prefixeNumero: 'RAP-'
        }
      ];

      for (const type of defaultTypes) {
        await prisma.documentType.create({
          data: {
            ...type,
            entrepriseId: user.entrepriseId || null
          }
        });
      }

      // Récupérer la liste fraîchement créée
      types = await prisma.documentType.findMany({
        where: { entrepriseId: user.entrepriseId || null },
        orderBy: { createdAt: 'asc' }
      });
    }

    return NextResponse.json(types);
  } catch (err: any) {
    console.error('❌ Erreur GET document-types:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST : Créer un nouveau type de document
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user || (user.role !== 'admin' && !user.isOwner)) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { code, nom, description, icone, workflowEnabled, defaultSteps, prefixeNumero } = body;

    if (!code || !nom) {
      return NextResponse.json({ error: 'Code et nom requis' }, { status: 400 });
    }

    // Vérifier l'unicité du code
    const existing = await prisma.documentType.findUnique({ where: { code } });
    if (existing) {
      return NextResponse.json({ error: 'Ce code existe déjà' }, { status: 409 });
    }

    const newType = await prisma.documentType.create({
      data: {
        code: code.toUpperCase(),
        nom,
        description: description || null,
        icone: icone || 'FileText',
        workflowEnabled: workflowEnabled || false,
        defaultSteps: defaultSteps ? JSON.stringify(defaultSteps) : null,
        prefixeNumero: prefixeNumero || '',
        entrepriseId: user.entrepriseId || null
      }
    });

    return NextResponse.json(newType, { status: 201 });
  } catch (err: any) {
    console.error('❌ Erreur POST document-types:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PUT : Mettre à jour un type de document
export async function PUT(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user || (user.role !== 'admin' && !user.isOwner)) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, nom, description, icone, workflowEnabled, defaultSteps, prefixeNumero, estActif } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID requis' }, { status: 400 });
    }

    const updated = await prisma.documentType.update({
      where: { id },
      data: {
        nom,
        description: description || null,
        icone: icone || 'FileText',
        workflowEnabled: workflowEnabled || false,
        defaultSteps: defaultSteps ? JSON.stringify(defaultSteps) : null,
        prefixeNumero: prefixeNumero || '',
        estActif: estActif !== undefined ? estActif : true
      }
    });

    return NextResponse.json(updated);
  } catch (err: any) {
    console.error('❌ Erreur PUT document-types:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE : Supprimer un type de document
export async function DELETE(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user || (user.role !== 'admin' && !user.isOwner)) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID requis' }, { status: 400 });

    // Vérifier qu'aucun workflow n'utilise ce type
    const workflowsCount = await prisma.documentWorkflow.count({
      where: { documentType: id }
    });

    if (workflowsCount > 0) {
      return NextResponse.json({ 
        error: `Impossible de supprimer : ${workflowsCount} workflow(s) utilise(nt) ce type.` 
      }, { status: 409 });
    }

    await prisma.documentType.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('❌ Erreur DELETE document-types:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}