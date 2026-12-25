import { NextRequest, NextResponse } from 'next/server';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import fs from 'fs';
import path from 'path';
import { authenticateRequest, checkPermission } from '@/lib/apiAuth';

export async function POST(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!checkPermission(user!, 'factures')) {
    return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { facture } = body;

    // Charger le modèle Word
    const templatePath = path.join(process.cwd(), 'public', 'templates', 'modele-facture.docx');
    const content = fs.readFileSync(templatePath, 'binary');
    const zip = new PizZip(content);

    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
    });

    // Préparer les données pour le remplissage
    const data = {
      clientNom: facture.client?.nom || 'Client',
      numero: facture.numero,
      dateFacture: new Date(facture.dateFacture).toLocaleDateString('fr-FR'),
      dateEcheance: facture.dateEcheance ? new Date(facture.dateEcheance).toLocaleDateString('fr-FR') : '-',
      totalHt: new Intl.NumberFormat('fr-FR').format(facture.totalHt) + ' FCFA',
      totalTva: new Intl.NumberFormat('fr-FR').format(facture.totalTva) + ' FCFA',
      totalTtc: new Intl.NumberFormat('fr-FR').format(facture.totalTtc) + ' FCFA',
      statutPaiement: facture.statutPaiement === 'reglee' ? 'PAYÉ' : '',
      lignes: facture.lignes.map((l: any) => ({
        designation: l.designation,
        quantite: l.quantite.toString(),
        prixUnitaire: new Intl.NumberFormat('fr-FR').format(l.prixUnitaire) + ' FCFA',
        totalLigne: new Intl.NumberFormat('fr-FR').format(l.totalLigne) + ' FCFA',
      })),
    };

    // Remplir le modèle
    doc.render(data);

    // Générer le buffer du fichier
    const buf = doc.getZip().generate({ type: 'nodebuffer' });
    
    // Retourner le fichier binaire (conversion Buffer -> Uint8Array pour compatibilité NextResponse)
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename=facture-${facture.numero}.docx`,
      },
    });

  } catch (error: any) {
    console.error('Erreur génération Word:', error);
    return NextResponse.json({ error: error.message || 'Erreur serveur' }, { status: 500 });
  }
}