import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface Depense {
  id: string;
  categorie: string;
  montant: number;
  dateDepense: string;
  description: string;
}

export const generateDepensesPDF = (depenses: Depense[], dateDebut: string, dateFin: string) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(20);
  doc.setTextColor(0, 168, 232);
  doc.text('f(x) PÃ´le General', 14, 20);
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text('Gestion & ComptabilitÃ©', 14, 27);
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(`Rapport gÃ©nÃ©rÃ© le ${new Date().toLocaleDateString('fr-FR')}`, pageWidth - 14, 20, { align: 'right' });

  doc.setFontSize(16);
  doc.setTextColor(0, 0, 0);
  doc.text('Rapport des DÃ©penses', 14, 40);

  doc.setFontSize(11);
  doc.setTextColor(100, 100, 100);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('fr-FR');
  doc.text(`PÃ©riode : ${formatDate(dateDebut)} au ${formatDate(dateFin)}`, 14, 48);

  const totalDepenses = depenses.reduce((sum, d) => sum + d.montant, 0);
  doc.setFillColor(245, 245, 245);
  doc.rect(14, 55, pageWidth - 28, 20, 'F');

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text('Nombre de dÃ©penses :', 20, 63);
  doc.text('Total gÃ©nÃ©ral :', 20, 70);

  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(`${depenses.length}`, pageWidth - 20, 63, { align: 'right' });

  doc.setFontSize(10);
  doc.setTextColor(227, 24, 55);
  doc.text(`${new Intl.NumberFormat('fr-FR').format(totalDepenses)} FCFA`, pageWidth - 20, 70, { align: 'right' });

  const tableData = depenses.map((d) => [
    formatDate(d.dateDepense),
    d.categorie,
    d.description || '-',
    `${new Intl.NumberFormat('fr-FR').format(d.montant)} FCFA`,
  ]);

  autoTable(doc, {
    startY: 82,
    head: [['Date', 'CatÃ©gorie', 'Description', 'Montant']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [0, 168, 232], textColor: 255, fontStyle: 'bold', fontSize: 10 },
    bodyStyles: { fontSize: 9, textColor: 50 },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    columnStyles: { 0: { cellWidth: 30 }, 1: { cellWidth: 40 }, 2: { cellWidth: 'auto' }, 3: { cellWidth: 45, halign: 'right' } },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text('TOTAL :', pageWidth - 70, finalY);
  doc.setTextColor(227, 24, 55);
  doc.text(`${new Intl.NumberFormat('fr-FR').format(totalDepenses)} FCFA`, pageWidth - 14, finalY, { align: 'right' });

  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text('PÃ´le General SARL - Document gÃ©nÃ©rÃ© automatiquement par f(x) Gestion & ComptabilitÃ©', pageWidth / 2, pageHeight - 10, { align: 'center' });

  doc.save(`rapport-depenses-${dateDebut}_au_${dateFin}.pdf`);
};

interface LigneFacture {
  designation: string;
  quantite: number;
  prixUnitaire: number;
  tauxTva: number;
  totalLigne: number;
}

interface FactureData {
  numero: string;
  dateFacture: string;
  dateEcheance: string | null;
  clientNom: string;
  lignes: LigneFacture[];
  totalHt: number;
  totalTva: number;
  totalTtc: number;
  statutPaiement: string;
}

export const generateFacturePDF = (facture: FactureData) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  
  // === EN-TÃŠTE AVEC LOGO ===
  // Logo PÃ´le (cercle bleu stylisÃ© - simulation graphique)
  doc.setDrawColor(0, 120, 200);
  doc.setFillColor(0, 120, 200);
  doc.circle(pageWidth - 35, 25, 18, 'FD');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", 'bold');
  doc.text('pÃ´le', pageWidth - 35, 28, { align: 'center' });
  
  // Informations entreprise (gauche)
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.setFont("helvetica", 'bold');
  doc.text('Pole s.a.r.l', margin, 20);
  
  doc.setFontSize(8);
  doc.setFont("helvetica", 'normal');
  doc.setTextColor(80, 80, 80);
  doc.text('Avenue rue unknown', margin, 26);
  doc.text('Douala', margin, 30);
  doc.text('Cameroun', margin, 34);
  doc.text('polegeneral@gmail.com', margin, 38);
  doc.text('656653038 / 622635427', margin, 42);

  // === BLOCS D'INFORMATIONS GRISÃ‰S ===
  const blockY = 55;
  const blockHeight = 45;
  const blockWidth = (pageWidth - margin * 2 - 10) / 2;
  
  // Bloc Ã‰mission (gauche)
  doc.setFillColor(240, 240, 240);
  doc.rect(margin, blockY, blockWidth, blockHeight, 'F');
  
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.setFont("helvetica", 'bold');
  doc.text('Date d\'Ã©mission', margin + 5, blockY + 10);
  doc.text('Ã‰mis par', margin + 5, blockY + 20);
  doc.text('DÃ©tail de livraison', margin + 5, blockY + 30);
  doc.text('Mode de livraison', margin + 5, blockY + 40);
  
  doc.setFont("helvetica", 'normal');
  doc.setTextColor(0, 0, 0);
  const emitDate = facture.dateFacture ? new Date(facture.dateFacture).toLocaleDateString('fr-FR') : '-';
  doc.text(emitDate, margin + 50, blockY + 10);
  doc.text('Pole general sarl', margin + 50, blockY + 20);
  doc.text('Ã€ la rÃ©ception du bon de commande', margin + 50, blockY + 30);
  doc.text('Physique', margin + 50, blockY + 40);

  // Bloc Destinataire (droite)
  const destX = margin + blockWidth + 10;
  doc.setFillColor(240, 240, 240);
  doc.rect(destX, blockY, blockWidth, blockHeight, 'F');
  
  doc.setFont("helvetica", 'bold');
  doc.setTextColor(60, 60, 60);
  doc.text('Destinataire', destX + 5, blockY + 10);
  
  doc.setFont("helvetica", 'normal');
  doc.setTextColor(0, 0, 0);
  doc.text('PrÃ©nom Nom du client', destX + 5, blockY + 20);
  doc.text('Adresse', destX + 5, blockY + 30);
  doc.text('Douala', destX + 5, blockY + 40);
  doc.text('Cameroun', destX + 5, blockY + 50);

  // === TITRE FACTURE ===
  doc.setFontSize(18);
  doc.setFont("helvetica", 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(`Facture nÂ°${facture.numero}`, pageWidth / 2, blockY + blockHeight + 20, { align: 'center' });

  // === TABLEAU ROUGE/NOIR ===
  const tableStartY = blockY + blockHeight + 35;
  
  // En-tÃªte tableau (fond rouge)
  doc.setFillColor(220, 38, 38); // Rouge vif
  doc.rect(margin, tableStartY, pageWidth - margin * 2, 10, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont("helvetica", 'bold');
  doc.text('DÃ©signation des produits ou prestations', margin + 3, tableStartY + 7);
  doc.text('QuantitÃ©', margin + 90, tableStartY + 7);
  doc.text('UnitÃ©', margin + 115, tableStartY + 7);
  doc.text('Prix unitaire HT', margin + 140, tableStartY + 7);
  doc.text('TOTAL HT', margin + 180, tableStartY + 7);

  // Lignes du tableau (fond blanc, bordures noires)
  let currentY = tableStartY + 10;
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", 'normal');
  doc.setFontSize(9);
  
  facture.lignes.forEach((ligne, index) => {
    const rowHeight = 10;
    
    // Bordures
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.3);
    doc.rect(margin, currentY, pageWidth - margin * 2, rowHeight);
    
    // Contenu
    doc.text(ligne.designation.substring(0, 40), margin + 3, currentY + 7);
    doc.text(ligne.quantite.toString(), margin + 95, currentY + 7, { align: 'center' });
    doc.text('unitÃ©', margin + 118, currentY + 7, { align: 'center' });
    doc.text(`${new Intl.NumberFormat('fr-FR').format(ligne.prixUnitaire)} FCFA`, margin + 185, currentY + 7, { align: 'right' });
    doc.text(`${new Intl.NumberFormat('fr-FR').format(ligne.totalLigne)} FCFA`, margin + 225, currentY + 7, { align: 'right' });
    
    currentY += rowHeight;
  });

  // Lignes vides pour complÃ©ter le tableau (comme sur le modÃ¨le)
  const emptyRows = Math.max(0, 8 - facture.lignes.length);
  for (let i = 0; i < emptyRows; i++) {
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.3);
    doc.rect(margin, currentY, pageWidth - margin * 2, 10);
    currentY += 10;
  }

  // Ligne TOTAL
  doc.setFillColor(240, 240, 240);
  doc.rect(margin, currentY, pageWidth - margin * 2, 10, 'F');
  doc.setFont("helvetica", 'bold');
  doc.text('TOTAL', margin + 3, currentY + 7);

  // === TOTAUX ET SIGNATURE ===
  currentY += 20;
  
  doc.setFont("helvetica", 'normal');
  doc.setFontSize(9);
  doc.text('Offre valable jusqu\'au xx/xx/2020', margin, currentY);
  
  // Total TTC alignÃ© Ã  droite
  doc.setFont("helvetica", 'bold');
  doc.text('Total TTC', pageWidth - margin - 30, currentY);
  doc.text(`${new Intl.NumberFormat('fr-FR').format(facture.totalTtc)} FCFA`, pageWidth - margin, currentY, { align: 'right' });

  // Signature
  currentY += 15;
  doc.setFont("helvetica", 'normal');
  doc.text('Signature', margin, currentY);

  // === CACHET POLE GENERAL (Simulation graphique) ===
  const stampX = margin + 30;
  const stampY = currentY + 25;
  
  // Cercle extÃ©rieur
  doc.setDrawColor(0, 80, 160);
  doc.setLineWidth(1.5);
  doc.circle(stampX, stampY, 22, 'S');
  
  // Cercle intÃ©rieur
  doc.setLineWidth(0.8);
  doc.circle(stampX, stampY, 18, 'S');
  
  // Texte circulaire
  doc.setFontSize(7);
  doc.setFont("helvetica", 'bold');
  doc.setTextColor(0, 80, 160);
  doc.text('POLE GENERAL SARL', stampX, stampY - 8, { align: 'center' });
  doc.text('DOUALA - CAMEROUN', stampX, stampY + 12, { align: 'center' });
  
  // Ã‰toile centrale
  doc.setFontSize(12);
  doc.text('â˜…', stampX, stampY + 3, { align: 'center' });

  // === TAMPON PAYÃ‰ (si applicable) ===
  if (facture.statutPaiement === 'reglee') {
    doc.saveGraphicsState();
    doc.setGState(new (doc as any).GState({ opacity: 0.3 }));
    doc.setTextColor(16, 185, 129);
    doc.setFontSize(50);
    doc.setFont("helvetica", 'bold');
    doc.text('PAYÃ‰', pageWidth / 2, stampY + 60, { angle: 45, align: 'center' });
    doc.restoreGraphicsState();
  }

  doc.save(`facture-${facture.numero}.pdf`);
};

