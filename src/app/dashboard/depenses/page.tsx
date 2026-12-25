'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Loader2, FileText, Eye } from 'lucide-react';
import { createWorker } from 'tesseract.js';
import { useApi } from '@/hooks/useApi'; // ✅ AJOUTÉ

interface Depense {
  id: string;
  categorie: string;
  montant: number;
  dateDepense: string;
  description: string;
  justificatifPath: string | null;
}

export default function DepensesPage() {
  const { secureFetch } = useApi(); // ✅ AJOUTÉ
  const [depenses, setDepenses] = useState<Depense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [ocrRawText, setOcrRawText] = useState('');
  const [uploadedFilePath, setUploadedFilePath] = useState('');
  const [viewedImage, setViewedImage] = useState<string | null>(null);
  const [worker, setWorker] = useState<any>(null);

  // États pour l'export PDF
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfDateDebut, setPdfDateDebut] = useState(new Date().toISOString().split('T')[0]);
  const [pdfDateFin, setPdfDateFin] = useState(new Date().toISOString().split('T')[0]);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const [formData, setFormData] = useState({
    categorie: 'Fournitures',
    montant: '',
    dateDepense: new Date().toISOString().split('T')[0],
    description: '',
  });

  // Précharger le moteur OCR
  useEffect(() => {
    const initWorker = async () => {
      try {
        const w = await createWorker('fra');
        setWorker(w);
      } catch (error) { console.error('Erreur préchargement OCR:', error); }
    };
    initWorker();
    return () => { if (worker) worker.terminate(); };
  }, []);

  useEffect(() => { fetchData(); }, []);

  // ✅ FONCTION DE CHARGEMENT SÉCURISÉE
  const fetchData = async () => {
    try {
      const res = await secureFetch('/api/depenses');
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur de chargement');
      }
      const data = await res.json();
      
      // ✅ SÉCURITÉ ABSOLUE : On s'assure que data est bien un tableau
      if (Array.isArray(data)) {
        setDepenses(data);
      } else {
        setDepenses([]);
      }
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message || 'Erreur chargement des dépenses');
      }
      setDepenses([]); // Force un tableau vide en cas d'erreur pour éviter le crash du .map()
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/') || file.name.match(/\.(jpg|jpeg|png|webp)$/i);
    if (!isImage) toast.error('Veuillez utiliser une image (JPG, PNG) pour l\'extraction auto.');

    setIsScanning(true);
    const loadingToast = toast.loading('Analyse en cours...');

    try {
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);
      const res = await secureFetch('/api/extract-file', { method: 'POST', body: formDataUpload });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur sauvegarde');
      }
      const data = await res.json();
      setUploadedFilePath(data.filePath);

      if (isImage) {
        let extractedText = '';
        if (worker) {
          const { data: ocrData } = await worker.recognize(file);
          extractedText = ocrData.text;
        } else {
          const { data: ocrData } = await (await import('tesseract.js')).recognize(file, 'fra');
          extractedText = ocrData.text;
        }

        setOcrRawText(extractedText);

        const totalMatch = extractedText.match(/(?:total|ttc|net\s+a\s+payer|montant|solde|à\s+payer).*?(\d[\d\s.,]*)/i);
        if (totalMatch && totalMatch[1]) {
          const cleanNumber = parseFloat(totalMatch[1].replace(/\s/g, '').replace(',', '.'));
          if (!isNaN(cleanNumber) && cleanNumber > 0) {
            setFormData(prev => ({ ...prev, montant: cleanNumber.toString() }));
          }
        }

        const dateMatch = extractedText.match(/(\d{2}[-/]\d{2}[-/]\d{4})/);
        if (dateMatch) {
          const parts = dateMatch[1].split(/[-/]/);
          setFormData(prev => ({ ...prev, dateDepense: `${parts[2]}-${parts[1]}-${parts[0]}` }));
        }

        toast.success('Analyse terminée !', { id: loadingToast });
      } else {
        toast.success('Fichier sauvegardé !', { id: loadingToast });
      }
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message || 'Échec du traitement', { id: loadingToast });
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.montant || parseFloat(formData.montant) <= 0) return toast.error('Montant invalide');

    try {
      const res = await secureFetch('/api/depenses', {
        method: 'POST',
        body: JSON.stringify({ ...formData, justificatifPath: uploadedFilePath }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur création');
      }

      toast.success('Dépense enregistrée !');
      setShowForm(false);
      setFormData({ categorie: 'Fournitures', montant: '', dateDepense: new Date().toISOString().split('T')[0], description: '' });
      setOcrRawText('');
      setUploadedFilePath('');
      fetchData();
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message);
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette dépense ?')) return;
    try {
      const res = await secureFetch(`/api/depenses?id=${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur suppression');
      }
      toast.success('Dépense supprimée');
      fetchData();
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message);
      }
    }
  };

  // Fonction pour générer le PDF (côté client)
  const handleGeneratePdf = async () => {
    if (!pdfDateDebut || !pdfDateFin) {
      return toast.error('Veuillez sélectionner les dates');
    }

    // Filtrer les dépenses par période
    const depensesFiltrees = depenses.filter((d) => {
      const dateDepense = new Date(d.dateDepense);
      const debut = new Date(pdfDateDebut);
      const fin = new Date(pdfDateFin);
      return dateDepense >= debut && dateDepense <= fin;
    });

    if (depensesFiltrees.length === 0) {
      return toast.error('Aucune dépense trouvée pour cette période');
    }

    setIsGeneratingPdf(true);
    const loadingToast = toast.loading('Génération du PDF en cours...');

    try {
      // Import dynamique de jspdf (évite les erreurs de build)
      const { generateDepensesPDF } = await import('@/lib/pdfGenerator');

      generateDepensesPDF(depensesFiltrees, pdfDateDebut, pdfDateFin);

      toast.success('PDF téléchargé avec succès !', { id: loadingToast });
      setShowPdfModal(false);
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Erreur lors de la génération du PDF', { id: loadingToast });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const formatPrice = (p: number) => new Intl.NumberFormat('fr-FR').format(p) + ' FCFA';

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* ✅ EN-TÊTE ADAPTATIF */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Dépenses</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Suivi des charges et frais divers</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <button
            onClick={() => setShowPdfModal(true)}
            className="btn-secondary flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px]"
          >
            <FileText className="w-5 h-5" /> Exporter PDF
          </button>
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px]">
            <Plus className="w-5 h-5" /> Nouvelle Dépense
          </button>
        </div>
      </div>

      {/* Modal Formulaire Nouvelle Dépense */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className="widget-card w-full max-w-2xl p-4 lg:p-6 my-4 sm:my-0 animate-fade-in-up">
            <div className="flex justify-between items-center mb-4 lg:mb-6">
              <h3 className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">Enregistrer une dépense</h3>
              <button onClick={() => { setShowForm(false); setOcrRawText(''); }} className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white min-h-[44px] min-w-[44px]">&times;</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Catégorie *</label>
                  <select className="input-field min-h-[44px]" value={formData.categorie} onChange={e => setFormData({...formData, categorie: e.target.value})}>
                    <option>Fournitures</option>
                    <option>Loyer</option>
                    <option>Électricité / Eau</option>
                    <option>Internet / Téléphone</option>
                    <option>Transport</option>
                    <option>Maintenance</option>
                    <option>Autre</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Montant (FCFA) *</label>
                  <input type="number" step="0.01" required className="input-field min-h-[44px]" value={formData.montant} onChange={e => setFormData({...formData, montant: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Date *</label>
                <input type="date" required className="input-field min-h-[44px]" value={formData.dateDepense} onChange={e => setFormData({...formData, dateDepense: e.target.value})} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Description / Bénéficiaire</label>
                <input className="input-field min-h-[44px]" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Ex: Achat papier, Facture ENEO..." />
              </div>

              {/* ✅ ZONE SCAN ADAPTATIVE */}
              <div className="bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-800 rounded-xl p-3 lg:p-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-brand-700 dark:text-brand-400 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Scanner le justificatif (Image)
                  </label>
                  {isScanning && <Loader2 className="w-4 h-4 text-brand-600 animate-spin" />}
                </div>
                <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} disabled={isScanning} className="block w-full text-xs text-gray-500 dark:text-gray-400 file:mr-4 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brand-600 file:text-white hover:file:bg-brand-700 cursor-pointer min-h-[44px]" />
                {ocrRawText && (
                  <details className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <summary className="cursor-pointer hover:text-gray-900 dark:hover:text-white">Voir le texte extrait</summary>
                    <pre className="mt-2 p-2 bg-gray-100 dark:bg-black/30 rounded text-gray-900 dark:text-gray-300 whitespace-pre-wrap max-h-32 overflow-y-auto">{ocrRawText}</pre>
                  </details>
                )}
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={() => { setShowForm(false); setOcrRawText(''); }} className="btn-secondary flex-1 min-h-[44px]">Annuler</button>
                <button type="submit" className="btn-primary flex-1 min-h-[44px]">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Export PDF */}
      {showPdfModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="widget-card w-full max-w-md p-6 animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Exporter le rapport PDF</h3>
              <button
                onClick={() => setShowPdfModal(false)}
                className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Date de début</label>
                <input
                  type="date"
                  className="input-field min-h-[44px]"
                  value={pdfDateDebut}
                  onChange={(e) => setPdfDateDebut(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Date de fin</label>
                <input
                  type="date"
                  className="input-field min-h-[44px]"
                  value={pdfDateFin}
                  onChange={(e) => setPdfDateFin(e.target.value)}
                />
              </div>

              {/* Raccourcis de période */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const today = new Date().toISOString().split('T')[0];
                    setPdfDateDebut(today);
                    setPdfDateFin(today);
                  }}
                  className="text-xs px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-brand-50 hover:text-brand-600 border border-gray-200 dark:border-gray-700 transition-colors"
                >
                  Aujourd'hui
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
                    const today = now.toISOString().split('T')[0];
                    setPdfDateDebut(firstDay);
                    setPdfDateFin(today);
                  }}
                  className="text-xs px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-brand-50 hover:text-brand-600 border border-gray-200 dark:border-gray-700 transition-colors"
                >
                  Ce mois
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    const firstDay = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
                    const today = now.toISOString().split('T')[0];
                    setPdfDateDebut(firstDay);
                    setPdfDateFin(today);
                  }}
                  className="text-xs px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-brand-50 hover:text-brand-600 border border-gray-200 dark:border-gray-700 transition-colors"
                >
                  Cette année
                </button>
              </div>

              <div className="flex gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setShowPdfModal(false)}
                  className="btn-secondary flex-1 min-h-[44px]"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleGeneratePdf}
                  disabled={isGeneratingPdf}
                  className="btn-primary flex-1 min-h-[44px] disabled:opacity-50"
                >
                  {isGeneratingPdf ? 'Génération...' : 'Générer PDF'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ TABLEAU DÉPENSES ADAPTATIF ET SÉCURISÉ */}
      <div className="widget-card overflow-hidden">
        {loading ? <div className="p-12 text-center text-gray-500 dark:text-gray-400">Chargement...</div> : (!Array.isArray(depenses) || depenses.length === 0) ? <div className="p-12 text-center text-gray-500 dark:text-gray-400">Aucune dépense enregistrée ou accès refusé.</div> : (
          <div className="overflow-x-auto -mx-4 lg:mx-0 px-4 lg:px-0">
            <table className="erp-table min-w-[900px] w-full">
              <thead>
                <tr>
                  <th className="w-[130px]">Date</th>
                  <th className="w-[160px]">Catégorie</th>
                  <th className="hidden sm:table-cell min-w-[250px]">Description</th>
                  <th className="w-[140px] text-right">Montant</th>
                  <th className="w-[120px] text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(depenses) && depenses.map((d) => (
                  <tr key={d.id} className="bg-white dark:bg-transparent border-b border-gray-200 dark:border-gray-700">
                    <td className="text-gray-500 dark:text-gray-400 whitespace-nowrap py-3">
                      {new Date(d.dateDepense).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="py-3">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-50 text-brand-700 border border-brand-200 dark:bg-brand-900/30 dark:text-brand-300 dark:border-brand-800 whitespace-nowrap">
                        {d.categorie}
                      </span>
                    </td>
                    <td className="hidden sm:table-cell text-gray-900 dark:text-white truncate max-w-[300px] py-3" title={d.description || '-'}>
                      {d.description || '-'}
                    </td>
                    <td className="font-bold text-red-600 dark:text-red-400 text-right whitespace-nowrap py-3">
                      -{formatPrice(d.montant)}
                    </td>
                    <td className="text-right py-3">
                      <div className="flex items-center justify-end gap-2">
                        {d.justificatifPath && (
                          <button onClick={() => setViewedImage(d.justificatifPath)} className="p-2 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-900/30 dark:text-brand-400 dark:hover:bg-brand-900/50 min-h-[44px] min-w-[44px] flex items-center justify-center" title="Voir justificatif">
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        <button onClick={() => handleDelete(d.id)} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 min-h-[44px] min-w-[44px] flex items-center justify-center" title="Supprimer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modale pour afficher l'image du justificatif */}
      {viewedImage && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setViewedImage(null)}>
          <div className="relative max-w-4xl w-full">
            <button onClick={() => setViewedImage(null)} className="absolute -top-10 right-0 text-white hover:text-gray-300 text-2xl">✕</button>
            <img src={viewedImage} alt="Justificatif" className="w-full h-auto rounded-lg shadow-2xl" />
          </div>
        </div>
      )}
    </div>
  );
}