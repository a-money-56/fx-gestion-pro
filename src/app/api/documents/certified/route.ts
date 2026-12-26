import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkPermission } from '@/lib/apiAuth';
import { generateCertifiedPdf, CertifiedDocumentData } from '@/lib/certifiedPdfGenerator';
import QRCode from 'qrcode';

export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (!checkPermission(user, 'factures')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { documentType, numero, date, clientNom, lignes, totalHt, totalTva, totalTtc } = body;

    if (!numero || !lignes || lignes.length === 0) {
      return NextResponse.json({ error: 'Données du document incomplètes' }, { status: 400 });
    }

    // ✅ CORRECTION : Récupération infaillible de l'entrepriseId
    let entrepriseId = user.entrepriseId;
    
    // 1. Essayer de le trouver via l'email si le token est incomplet
    if (!entrepriseId && user.email) {
      const dbUser = await prisma.utilisateur.findUnique({ 
        where: { email: user.email }, 
        select: { entrepriseId: true } 
      });
   entrepriseId = dbUser?.entrepriseId ?? undefined;
    }

    // 🚨 2. FILET DE SÉCURITÉ ULTIME (surtout pour le Owner)
    // Si le lien est toujours null en base, on prend la première entreprise du système (Pôle General SARL)
    if (!entrepriseId) {
      const defaultEntreprise = await prisma.entreprise.findFirst({
        orderBy: { createdAt: 'asc' } // Prend la plus ancienne (la vôtre)
      });
      entrepriseId = defaultEntreprise?.id;
      
      if (!entrepriseId) {
        return NextResponse.json({ error: 'Aucune entreprise configurée dans le système.' }, { status: 400 });
      }
    }

    if (!entrepriseId) {
      return NextResponse.json({ error: 'Aucune entreprise associée à cet utilisateur.' }, { status: 400 });
    }

    const entreprise = await prisma.entreprise.findUnique({
      where: { id: entrepriseId }
    });

    if (!entreprise) {
      return NextResponse.json({ error: 'Entreprise non trouvée' }, { status: 404 });
    }

    // ✅ CORRECTION 2 : Génération du QR Code LOCALEMENT (Instantané, pas de fetch externe)
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const validationUrl = `${baseUrl}/verify/${numero}-${Date.now()}`;
    
    // Génère une image PNG en Base64 directement en mémoire (quelques millisecondes)
    const qrCodeDataUrl = await QRCode.toDataURL(validationUrl, { 
      width: 150, 
      margin: 1,
      color: { dark: '#000000', light: '#ffffff' }
    });

    const documentData: CertifiedDocumentData = {
      type: documentType || 'FACTURE',
      numero,
      date: new Date(date).toLocaleDateString('fr-FR'),
      clientNom,
      lignes: lignes.map((l: any) => ({
        designation: l.designation,
        quantite: parseInt(l.quantite),
        prixUnitaire: parseFloat(l.prixUnitaire),
        total: parseFloat(l.totalLigne || l.total)
      })),
      totalHt: parseFloat(totalHt),
      totalTva: parseFloat(totalTva),
      totalTtc: parseFloat(totalTtc),
      validationUrl,
      qrCodeDataUrl, // ✅ On passe l'image déjà générée au moteur PDF
      signatures: body.signatures || [],         // ✅ Chaîne de signatures
      cachetImageBase64: body.cachetImageBase64 || undefined // ✅ Cachet officiel

    };

    // 4. Génération du PDF via notre Micro-Service
    const pdfBuffer = await generateCertifiedPdf(
      {
        nom: entreprise.nom,
        adresse: entreprise.adresse,
        ville: entreprise.ville,
        pays: entreprise.pays,
        telephone: entreprise.telephone,
        email: entreprise.email,
        nui: entreprise.nui,
        rc: entreprise.rc,
        logoPath: entreprise.logoPath,
        headerImagePath: entreprise.headerImagePath
      }, 
      documentData
    );

    // 5. Renvoi du fichier binaire au navigateur
    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${documentType}-${numero}.pdf"`,
      },
    });

  } catch (error: any) {
    console.error('❌ Erreur génération PDF certifié:', error);
    return NextResponse.json({ error: 'Erreur serveur: ' + error.message }, { status: 500 });
  }
}