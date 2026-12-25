import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier reçu' }, { status: 400 });
    }

    // 1. Sauvegarder le fichier
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'factures');
    await mkdir(uploadDir, { recursive: true });
    
    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const timestamp = Date.now();
    const filePath = `/uploads/factures/${timestamp}-${safeFileName}`;
    const fullPath = path.join(uploadDir, `${timestamp}-${safeFileName}`);
    
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(fullPath, buffer);

    // 2. Créer une version compressée/thumbnail pour l'affichage
    let thumbnailPath = null;
    if (file.type.startsWith('image/')) {
      // Pour les images, on crée un thumbnail compressé (version simplifiée)
      // Note: Pour une vraie compression, il faudrait installer 'sharp' ou 'jimp'
      // Ici on sauvegarde juste le chemin pour référence
      const thumbFileName = `thumb_${timestamp}-${safeFileName}`;
      thumbnailPath = `/uploads/factures/${thumbFileName}`;
      await writeFile(path.join(uploadDir, thumbFileName), buffer);
    }

    return NextResponse.json({ 
      filePath: filePath,
      thumbnailPath: thumbnailPath,
      fileType: file.type,
      fileName: file.name,
      fileSize: file.size
    });

  } catch (error: any) {
    console.error('❌ [BACKEND] Erreur:', error);
    return NextResponse.json({ error: 'Erreur lors de la sauvegarde' }, { status: 500 });
  }
}