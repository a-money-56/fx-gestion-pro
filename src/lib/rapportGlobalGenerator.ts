import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const formatPrice = (p: number) => new Intl.NumberFormat('fr-FR').format(p) + ' FCFA';
const formatDate = (d: string) => new Date(d).toLocaleDateString('fr-FR');

export const generateRapportGlobal = (data: any, dateDebut: string, dateFin: string) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // ==========================================
  // PAGE 1 : COUVERTURE ET INDICATEURS CLÉS
  // ==========================================
  doc.setFillColor(0, 168, 232); // Bleu Pôle
  doc.rect(0, 0, pageWidth, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.text('f(x) Pôle General', 14, 20);
  doc.setFontSize(12);
  doc.text('Rapport de Gestion Mensuel', 14, 30);
  
  doc.setFontSize(10);
  doc.text(`Période : ${formatDate(dateDebut)} au ${formatDate(dateFin)}`, pageWidth - 14, 20, { align: 'right' });
  doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`, pageWidth - 14, 30, { align: 'right' });

  // KPI Box
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.text('Indicateurs Clés de Performance', 14, 60);

  const drawKPI = (label: string, value: string, y: number, color: number[]) => {
    doc.setFillColor(245, 245, 245);
    doc.roundedRect(14, y, pageWidth - 28, 25, 3, 3, 'F');
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(label, 20, y + 10);
    doc.setFontSize(14);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(value, 20, y + 20);
  };

  drawKPI('Chiffre d\'Affaires', formatPrice(data.kpi.ca), 70, [0, 168, 232]);
  drawKPI('Total Dépenses', formatPrice(data.kpi.depenses), 105, [227, 24, 55]);
  drawKPI('Résultat Net', formatPrice(data.kpi.resultat), 140, data.kpi.resultat >= 0 ? [16, 185, 129] : [227, 24, 55]);

  // ==========================================
  // PAGE 2 : TOP CLIENTS & ARTICLES
  // ==========================================
  doc.addPage();
  doc.setFontSize(16);
  doc.setTextColor(0, 0, 0);
  doc.text('Analyse Commerciale', 14, 20);

  // Top Clients
  doc.setFontSize(12);
  doc.text('Top 10 Clients par Chiffre d\'Affaires', 14, 35);
  
  if (data.topClients.length > 0) {
    autoTable(doc, {
      startY: 40,
      head: [['Rang', 'Client', 'Nb Factures', 'CA Généré']],
      body: data.topClients.map((c: any, i: number) => [i + 1, c.nom, c.nbFactures, formatPrice(c.ca)]),
      theme: 'grid',
      headStyles: { fillColor: [0, 168, 232], textColor: 255, fontStyle: 'bold' },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      columnStyles: { 2: { halign: 'center' }, 3: { halign: 'right' } },
    });
  } else {
    doc.setFontSize(10);
    doc.setTextColor(150);
    doc.text('Aucune donnée pour cette période.', 14, 45);
  }

  // Top Articles
  const finalY1 = (doc as any).lastAutoTable.finalY || 45;
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text('Top 10 Articles / Services les plus vendus', 14, finalY1 + 15);

  if (data.topArticles.length > 0) {
    autoTable(doc, {
      startY: finalY1 + 20,
      head: [['Rang', 'Désignation', 'Qté Totale', 'CA Généré']],
      body: data.topArticles.map((a: any, i: number) => [i + 1, a.designation, a.qte, formatPrice(a.ca)]),
      theme: 'grid',
      headStyles: { fillColor: [0, 168, 232], textColor: 255, fontStyle: 'bold' },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      columnStyles: { 2: { halign: 'center' }, 3: { halign: 'right' } },
    });
  }

  // ==========================================
  // PAGE 3 : RÉSUMÉ COMPTABLE
  // ==========================================
  doc.addPage();
  doc.setFontSize(16);
  doc.setTextColor(0, 0, 0);
  doc.text('Synthèse Comptable', 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Nombre d'écritures comptables sur la période : ${data.compta.nbEcritures}`, 14, 30);

  autoTable(doc, {
    startY: 40,
    head: [['Indicateur Comptable', 'Montant (FCFA)']],
    body: [
      ['Total des Débits', formatPrice(data.compta.totalDebit)],
      ['Total des Crédits', formatPrice(data.compta.totalCredit)],
      ['Écart (Doit être nul)', formatPrice(Math.abs(data.compta.totalDebit - data.compta.totalCredit))],
    ],
    theme: 'grid',
    headStyles: { fillColor: [0, 168, 232], textColor: 255, fontStyle: 'bold' },
    bodyStyles: { fontSize: 11 },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
  });

  // Pied de page sur toutes les pages
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `f(x) Pôle General - Document confidentiel généré automatiquement | Page ${i} sur ${pageCount}`,
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    );
  }

  doc.save(`rapport-global-${dateDebut}_au_${dateFin}.pdf`);
};