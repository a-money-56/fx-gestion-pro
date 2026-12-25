'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { FileText, Loader2, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const formatPrice = (p: number) => new Intl.NumberFormat('fr-FR').format(p) + ' FCFA';
const formatDate = (d: string) => new Date(d).toLocaleDateString('fr-FR');

export default function RapportsPage() {
  const [dateDebut, setDateDebut] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [dateFin, setDateFin] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  const generateRapport = (data: any, dateDebut: string, dateFin: string) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // PAGE 1
    doc.setFillColor(0, 168, 232);
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('f(x) Pôle General', 14, 20);
    doc.setFontSize(12);
    doc.text('Rapport de Gestion', 14, 30);
    doc.setFontSize(10);
    doc.text(`Période : ${formatDate(dateDebut)} au ${formatDate(dateFin)}`, pageWidth - 14, 20, { align: 'right' });
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.text('Indicateurs Clés', 14, 60);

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

    // PAGE 2
    doc.addPage();
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text('Analyse Commerciale', 14, 20);

    let currentY = 35;

    if (data.topClients && data.topClients.length > 0) {
      doc.setFontSize(12);
      doc.text('Top 10 Clients', 14, currentY);
      autoTable(doc, {
        startY: currentY + 5,
        head: [['Rang', 'Client', 'Nb Factures', 'CA']],
        body: data.topClients.map((c: any, i: number) => [i + 1, c.nom, c.nbFactures, formatPrice(c.ca)]),
        theme: 'grid',
        headStyles: { fillColor: [0, 168, 232], textColor: 255, fontStyle: 'bold' },
        bodyStyles: { fontSize: 9 },
        alternateRowStyles: { fillColor: [245, 245, 245] },
      });
      currentY = (doc as any).lastAutoTable?.finalY + 15 || 150;
    }

    if (data.topArticles && data.topArticles.length > 0) {
      doc.setFontSize(12);
      doc.text('Top 10 Articles', 14, currentY);
      autoTable(doc, {
        startY: currentY + 5,
        head: [['Rang', 'Désignation', 'Qté', 'CA']],
        body: data.topArticles.map((a: any, i: number) => [i + 1, a.designation, a.qte, formatPrice(a.ca)]),
        theme: 'grid',
        headStyles: { fillColor: [0, 168, 232], textColor: 255, fontStyle: 'bold' },
        bodyStyles: { fontSize: 9 },
        alternateRowStyles: { fillColor: [245, 245, 245] },
      });
    }

    // PAGE 3
    doc.addPage();
    doc.setFontSize(16);
    doc.text('Synthèse Comptable', 14, 20);
    
    autoTable(doc, {
      startY: 30,
      head: [['Indicateur', 'Montant']],
      body: [
        ['Total Débits', formatPrice(data.compta.totalDebit)],
        ['Total Crédits', formatPrice(data.compta.totalCredit)],
        ['Écart', formatPrice(Math.abs(data.compta.totalDebit - data.compta.totalCredit))],
      ],
      theme: 'grid',
      headStyles: { fillColor: [0, 168, 232], textColor: 255, fontStyle: 'bold' },
    });

    // Pied de page
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`Page ${i} sur ${pageCount}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
    }

    doc.save(`rapport-global-${Date.now()}.pdf`);
  };

  const handleGenerate = async () => {
    setLoading(true);
    const loadingToast = toast.loading('Préparation du rapport...');

    try {
      const res = await fetch('/api/rapports/global', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dateDebut, dateFin }),
      });

      if (!res.ok) throw new Error('Erreur API');
      const data = await res.json();

      generateRapport(data, dateDebut, dateFin);
      toast.success('Rapport téléchargé !', { id: loadingToast });
    } catch (error) {
      console.error(error);
      toast.error('Erreur génération', { id: loadingToast });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-white">Rapports de Gestion</h1>
        <p className="text-gray-400 text-sm mt-1">Générez des rapports PDF complets.</p>
      </div>

      <div className="widget-card p-6 max-w-2xl">
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-pole-lightBlue" /> Rapport Mensuel Global
        </h2>
        <p className="text-sm text-gray-400 mb-6">
          Rapport de 3 pages : indicateurs clés, top clients/articles, synthèse comptable.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Date de début</label>
            <input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} className="input-field min-h-[44px]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Date de fin</label>
            <input type="date" value={dateFin} onChange={(e) => setDateFin(e.target.value)} className="input-field min-h-[44px]" />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          <button onClick={() => {
            const now = new Date();
            setDateDebut(new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]);
            setDateFin(now.toISOString().split('T')[0]);
          }} className="text-xs px-3 py-1.5 rounded-lg bg-pole-dark/50 text-gray-300 hover:bg-pole-lightBlue/20 hover:text-pole-lightBlue border border-pole-border/50 transition-colors">
            Ce mois-ci
          </button>
          <button onClick={() => {
            const now = new Date();
            setDateDebut(new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0]);
            setDateFin(now.toISOString().split('T')[0]);
          }} className="text-xs px-3 py-1.5 rounded-lg bg-pole-dark/50 text-gray-300 hover:bg-pole-lightBlue/20 hover:text-pole-lightBlue border border-pole-border/50 transition-colors">
            Cette année
          </button>
        </div>

        <button 
          onClick={handleGenerate} 
          disabled={loading}
          className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
          {loading ? 'Génération...' : 'Générer le Rapport PDF'}
        </button>
      </div>
    </div>
  );
}