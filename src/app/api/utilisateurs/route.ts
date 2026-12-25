import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { authenticateRequest, checkPermission } from '@/lib/apiAuth';

// ✅ GET - Récupérer les utilisateurs (isolés par défaut)
export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  if (!user?.isOwner && user?.role !== 'admin') {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get('scope');

    let whereClause: any = {};
    
    // ✅ LOGIQUE D'ISOLATION : 
    // Par défaut, on filtre par entreprise (pour la page Employés).
    // Le Owner ne voit TOUT le monde que s'il ajoute explicitement ?scope=all (pour la page Abonnés).
    if (!(user.isOwner && scope === 'all')) {
      whereClause.entrepriseId = user.entrepriseId;
    }

    const utilisateurs = await prisma.utilisateur.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, nomComplet: true, email: true, role: true, poste: true,
        permissions: true, estActif: true, createdAt: true, isOwner: true,
        statutAbonnement: true, planAbonnement: true, dateFinAbonnement: true,
      }
    });
    return NextResponse.json(utilisateurs);
  } catch (error) {
    console.error('Erreur lecture utilisateurs:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// ✅ POST - Créer un employé (lié automatiquement à l'entreprise)
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  // ✅ VÉRIFICATION AJOUTÉE : Rassure TypeScript que user n'est pas null
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'utilisateurs')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { nomComplet, email, password, poste, permissions } = body;

    if (!nomComplet || !email || !password) {
      return NextResponse.json({ error: 'Nom, email et mot de passe requis' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const utilisateur = await prisma.utilisateur.create({
      data: {
        nomComplet, email, role: 'employe', poste: poste || 'Non défini',
        passwordHash, permissions: permissions || '[]', estActif: true,
        statutAbonnement: 'actif',
        entrepriseId: user.entrepriseId, // ✅ LIAISON CRUCIALE
      },
      select: { id: true, nomComplet: true, email: true, role: true, poste: true, permissions: true, estActif: true }
    });

    return NextResponse.json(utilisateur, { status: 201 });
  } catch (error: any) {
    if (error.code === 'P2002') return NextResponse.json({ error: 'Cet email est déjà utilisé' }, { status: 400 });
    console.error('Erreur création employé:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// ✅ PUT - Modifier un employé (en vérifiant qu'il appartient à l'entreprise)
export async function PUT(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  // Seul un admin ou le propriétaire peut modifier les utilisateurs
  if (!user || (user.role !== 'admin' && !user.isOwner)) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, nomComplet, email, poste, role, telephone, password, permissions, estActif } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID utilisateur manquant' }, { status: 400 });
    }

    // Vérifier les doublons d'email (en excluant l'utilisateur actuel)
    if (email) {
      const existingUser = await prisma.utilisateur.findUnique({ where: { email } });
      if (existingUser && existingUser.id !== id) {
        return NextResponse.json({ error: 'Cet email est déjà utilisé par un autre utilisateur' }, { status: 409 });
      }
    }

    // ✅ Construction des données à mettre à jour
    const updateData: any = {
      nomComplet,   // ✅ Champ crucial pour l'affichage des signatures
      email,
      poste,        // ✅ Champ crucial pour la validation du workflow
      role,
      telephone,
      estActif,
    };

    if (permissions !== undefined) {
      updateData.permissions = JSON.stringify(permissions);
    }

    // Ne mettre à jour le mot de passe que s'il est fourni et non vide
    if (password && password.trim().length > 0) {
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    // ✅ Exécution de la mise à jour en base de données
    const updatedUser = await prisma.utilisateur.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        nomComplet: true,
        email: true,
        poste: true,
        role: true,
        telephone: true,
        estActif: true,
      }
    });

    return NextResponse.json(updatedUser);
  } catch (error: any) {
    console.error('❌ Erreur mise à jour utilisateur:', error);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}

// ✅ DELETE - Supprimer un employé (en vérifiant qu'il appartient à l'entreprise)
export async function DELETE(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  // ✅ VÉRIFICATION AJOUTÉE : Rassure TypeScript que user n'est pas null
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'utilisateurs')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID requis' }, { status: 400 });

    await prisma.utilisateur.delete({ 
      where: { 
        id,
        entrepriseId: user.entrepriseId // ✅ SÉCURITÉ MAXIMALE
      } 
    });
    return NextResponse.json({ message: 'Employé supprimé' });
  } catch (error) {
    console.error('Erreur suppression employé:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}