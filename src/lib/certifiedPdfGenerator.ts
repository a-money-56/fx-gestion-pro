import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import fs from 'fs';
import path from 'path';

export interface EntrepriseData {
  nom: string;
  adresse?: string | null;
  ville?: string | null;
  pays?: string | null;
  telephone?: string | null;
  email?: string | null;
  nui?: string | null;
  rc?: string | null;
  logoPath?: string | null;
  headerImagePath?: string | null;
}

export interface SignatureData {
  nomEmploye: string;
  poste: string;
  signatureImageBase64?: string;
}

export interface CertifiedDocumentData {
  type: 'FACTURE' | 'PROFORMA' | 'BON_COMMANDE' | 'DEVIS' | 'COTATION';
  numero: string;
  date: string;
  clientNom: string;
  lignes: { designation: string; quantite: number; prixUnitaire: number; total: number }[];
  totalHt: number;
  totalTva: number;
  totalTtc: number;
  statutPaiement?: string;
  validationUrl: string;
  qrCodeDataUrl: string;
  signatures?: SignatureData[];
  cachetImageBase64?: string;
}

export async function generateCertifiedPdf(
  entreprise: EntrepriseData, 
  data: CertifiedDocumentData
): Promise<Buffer> {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  
  // 1. PETIT QR CODE EN HAUT AU CENTRE
  let yOffset = 0;
  if (data.qrCodeDataUrl) {
    const qrSize = 15;
    const qrX = (pageWidth - qrSize) / 2;
    doc.addImage(data.qrCodeDataUrl, 'PNG', qrX, 10, qrSize, qrSize);
    doc.setFontSize(6);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 100, 100);
    doc.text('DOC. CERTIFIÉ', pageWidth / 2, 10 + qrSize + 3, { align: 'center' });
    yOffset = 25;
  }

  // 2. EN-TÊTE (Logo réel uniquement si uploadé)
  if (entreprise.logoPath) {
    try {
      const imgPath = path.join(process.cwd(), 'public', entreprise.logoPath);
      if (fs.existsSync(imgPath)) {
        const imgBuffer = fs.readFileSync(imgPath);
        const base64 = imgBuffer.toString('base64');
        doc.addImage(base64, 'JPEG', pageWidth - 50, 15 + yOffset, 35, 35);
      }
    } catch (e) { /* Pas de logo = pas de cercle bizarre */ }
  }
  // ✅ SUPPRIMÉ : Le cercle bleu "f(x)" simulé

  // Informations entreprise (gauche)
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  const shortCompanyName = entreprise.nom.length > 35 ? entreprise.nom.substring(0, 35) + '...' : entreprise.nom;
  doc.text(shortCompanyName, margin, 20 + yOffset);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(80, 80, 80);
  
  const addressLines = doc.splitTextToSize(`${entreprise.adresse || 'Adresse non renseignée'}`, 75);
  doc.text(addressLines, margin, 26 + yOffset);
  
  const cityLines = doc.splitTextToSize(`${entreprise.ville || 'Ville'}, ${entreprise.pays || 'Cameroun'}`, 75);
  doc.text(cityLines, margin, 32 + yOffset);
  
  const emailLines = doc.splitTextToSize(entreprise.email || 'Email non renseigné', 75);
  doc.text(emailLines, margin, 38 + yOffset);
  
  const phoneLines = doc.splitTextToSize(entreprise.telephone || 'Téléphone non renseigné', 75);
  doc.text(phoneLines, margin, 44 + yOffset);

  // 3. BLOCS D'INFORMATIONS GRISÉS
  const blockY = 55 + yOffset;
  const blockHeight = 45;
  const blockWidth = (pageWidth - margin * 2 - 10) / 2;

  // Bloc Émission (gauche)
  doc.setFillColor(240, 240, 240);
  doc.rect(margin, blockY, blockWidth, blockHeight, 'F');
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.setFont('helvetica', 'bold');
  doc.text('Date d\'émission', margin + 5, blockY + 10);
  doc.text('Émis par', margin + 5, blockY + 20);
  doc.text('Détail de livraison', margin + 5, blockY + 30);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 0, 0);
  doc.text(data.date, margin + 45, blockY + 10);
  doc.text(shortCompanyName, margin + 45, blockY + 20);
  doc.text('À la réception du bon de commande', margin + 45, blockY + 30);

  // Bloc Destinataire (droite)
  const destX = margin + blockWidth + 10;
  doc.setFillColor(240, 240, 240);
  doc.rect(destX, blockY, blockWidth, blockHeight, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(60, 60, 60);
  doc.text('Destinataire', destX + 5, blockY + 10);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 0, 0);
  
  const clientLines = doc.splitTextToSize(data.clientNom, 75);
  doc.text(clientLines, destX + 5, blockY + 20);
  doc.text('Adresse du client', destX + 5, blockY + 35);

  // 4. TITRE FACTURE
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(`${data.type} n° ${data.numero}`, pageWidth / 2, blockY + blockHeight + 20, { align: 'center' });

  // 5. TABLEAU 100% DYNAMIQUE
  const tableStartY = blockY + blockHeight + 30;
  const tableBody = data.lignes.map(l => [
    l.designation,
    l.quantite.toString(),
    'unité',
    `${new Intl.NumberFormat('fr-FR').format(l.prixUnitaire)} FCFA`,
    `${new Intl.NumberFormat('fr-FR').format(l.total)} FCFA`
  ]);

  autoTable(doc, {
    startY: tableStartY,
    head: [['Désignation des produits ou prestations', 'Qté', 'Unité', 'Prix unitaire HT', 'TOTAL HT']],
    body: tableBody,
    theme: 'grid',
    headStyles: { fillColor: [220, 38, 38], textColor: 255, fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: 0, lineColor: 0, lineWidth: 0.3 },
    columnStyles: { 
      0: { cellWidth: 80, overflow: 'linebreak' },
      1: { cellWidth: 20, halign: 'center' }, 
      2: { cellWidth: 25, halign: 'center' }, 
      3: { cellWidth: 40, halign: 'right' }, 
      4: { cellWidth: 45, halign: 'right' } 
    },
    margin: { left: margin, right: margin },
  });

  let currentY = (doc as any).lastAutoTable.finalY + 15;
  
  if (currentY + 60 > pageHeight) {
    doc.addPage();
    currentY = 20;
  }

  // 6. PIED DE PAGE : TOTAUX ET SIGNATURES
  const footerY = currentY;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Signature & Cachet :', margin, footerY + 10);

  let sigX = margin;
  const sigWidth = 45;
  let sigRowY = footerY + 15;
  
  if (data.signatures && data.signatures.length > 0) {
    data.signatures.forEach((sig, index) => {
      if (sigX + sigWidth > (pageWidth / 2)) {
        sigX = margin;
        sigRowY += 40;
      }

      doc.setDrawColor(200, 200, 200);
      doc.rect(sigX, sigRowY, sigWidth, 25);

      if (sig.signatureImageBase64) {
        doc.addImage(sig.signatureImageBase64, 'PNG', sigX + 2, sigRowY + 2, sigWidth - 4, 18);
      }

      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      const shortName = sig.nomEmploye.length > 12 ? sig.nomEmploye.substring(0, 12) + '..' : sig.nomEmploye;
      doc.text(shortName, sigX + sigWidth/2, sigRowY + 30, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.text(sig.poste, sigX + sigWidth/2, sigRowY + 34, { align: 'center' });

      sigX += sigWidth + 10;
    });
  } else {
    doc.setDrawColor(200, 200, 200);
    doc.rect(margin, footerY + 15, 60, 25);
  }

  // ✅ CACHET NUMÉRIQUE UNIQUEMENT SI IMAGE UPLOADÉE (plus de cercle simulé)
  if (data.cachetImageBase64) {
    const stampX = (sigX > margin + 10 && sigX < pageWidth / 2) ? sigX : margin + 60;
    const stampY = sigRowY;
    doc.addImage(data.cachetImageBase64, 'PNG', stampX, stampY, 40, 40);
  }
  // ✅ SUPPRIMÉ : Le cachet simulé avec cercle bleu "Entreprise & Douala"

  // Totaux à droite
  const rightColX = pageWidth - margin - 60;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Total HT :', rightColX, footerY + 15);
  doc.text(`${new Intl.NumberFormat('fr-FR').format(data.totalHt)} FCFA`, pageWidth - margin, footerY + 15, { align: 'right' });
  
  doc.text('Total TVA :', rightColX, footerY + 21);
  doc.text(`${new Intl.NumberFormat('fr-FR').format(data.totalTva)} FCFA`, pageWidth - margin, footerY + 21, { align: 'right' });
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(192, 0, 0);
  doc.text('Total TTC :', rightColX, footerY + 30);
  doc.text(`${new Intl.NumberFormat('fr-FR').format(data.totalTtc)} FCFA`, pageWidth - margin, footerY + 30, { align: 'right' });
  doc.setTextColor(0, 0, 0);

  // Tampon PAYÉ
  if (data.statutPaiement === 'reglee') {
    doc.saveGraphicsState();
    // @ts-ignore
    doc.setGState(new (doc as any).GState({ opacity: 0.3 }));
    doc.setTextColor(16, 185, 129);
    doc.setFontSize(50);
    doc.setFont('helvetica', 'bold');
    doc.text('PAYÉ', pageWidth / 2, footerY + 80, { angle: 45, align: 'center' });
    doc.restoreGraphicsState();
  }

  const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
  return pdfBuffer;
}