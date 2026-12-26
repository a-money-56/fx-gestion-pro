import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';
import fs from 'fs';
import path from 'path';

// ✅ POST - Uploader une image d'entreprise (logo, entête, cachet)
export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    // Récupération infaillible de l'entrepriseId (comme pour certified)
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

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const type = formData.get('type') as string; // 'logo', 'header', 'cachet'

    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 });
    }

    // Validation du type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Le fichier doit être une image' }, { status: 400 });
    }

    // Validation de la taille (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'L\'image ne doit pas dépasser 5MB' }, { status: 400 });
    }

    // Validation du type d'image
    const validTypes = ['logo', 'header', 'cachet'];
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: 'Type d\'image non valide (logo, header, cachet)' }, { status: 400 });
    }

    // Créer le dossier uploads s'il n'existe pas
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Générer un nom de fichier unique
    const timestamp = Date.now();
    const extension = file.name.split('.').pop();
    const filename = `${type}-${entrepriseId}-${timestamp}.${extension}`;
    const filepath = path.join(uploadsDir, filename);

    // Sauvegarder le fichier
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(filepath, buffer);

    const relativePath = `/uploads/${filename}`;

    // Mettre à jour la base de données selon le type
    let updateData: any = {};
    switch (type) {
      case 'logo':
        updateData.logoPath = relativePath;
        break;
      case 'header':
        updateData.headerImagePath = relativePath;
        break;
      case 'cachet':
        updateData.cachetPath = relativePath;
        break;
    }

    await prisma.entreprise.update({
      where: { id: entrepriseId },
      data: updateData
    });

    return NextResponse.json({ 
      success: true, 
      path: relativePath,
      message: 'Image uploadée avec succès'
    });

  } catch (error: any) {
    console.error('Erreur upload image:', error);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}

// ✅ GET - Récupérer les infos de l'entreprise (pour afficher les images actuelles)
export async function GET(request: NextRequest) {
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

    const entreprise = await prisma.entreprise.findUnique({
      where: { id: entrepriseId! },
      select: {
        nom: true,
        adresse: true,
        ville: true,
        pays: true,
        telephone: true,
        email: true,
        nui: true,
        rc: true,
        logoPath: true,
        headerImagePath: true,
        cachetPath: true
      }
    });

    return NextResponse.json(entreprise);

  } catch (error: any) {
    console.error('Erreur lecture entreprise:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
