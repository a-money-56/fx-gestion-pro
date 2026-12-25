'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Plus, CheckCircle, XCircle, FileText, Loader2, Clock, Building2, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/hooks/useApi';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface Besoin {
  id: string;
  auteurId: string;
  auteurNom: string;
  titre: string;
  description: string;
  type: 'INTERNE' | 'CLIENT'; // ✅ NOUVEAU
  statut: 'en_attente' | 'approuve' | 'rejete';
  createdAt: string;
  adminNote?: string;
}

export default function BesoinsPage() {
  const { user, isAdmin } = useAuth();
  const { secureFetch } = useApi();
  const [besoins, setBesoins] = useState<Besoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'INTERNE' | 'CLIENT'>('INTERNE'); // ✅ NOUVEAU : Onglet actif
  
  const [formData, setFormData] = useState({ 
    titre: '', 
    description: '',
    type: 'INTERNE' as 'INTERNE' | 'CLIENT' // ✅ NOUVEAU : Type par défaut
  });

  // ✅ Recharge les besoins quand l'onglet change
  useEffect(() => { 
    fetchBesoins(); 
  }, [activeTab]);

  const fetchBesoins = async () => {
    setLoading(true);
    try {
      // ✅ Ajout du paramètre ?type= à l'URL
      const res = await secureFetch(`/api/besoins?type=${activeTab}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur chargement');
      }
      const data = await res.json();
      setBesoins(Array.isArray(data) ? data : []);
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message || 'Erreur chargement des besoins');
      }
      setBesoins([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await secureFetch('/api/besoins', {
        method: 'POST',
        // ✅ Envoi du type sélectionné
        body: JSON.stringify({ 
          ...formData, 
          auteurId: user?.id, 
          auteurNom: user?.nomComplet 
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur soumission');
      }
      toast.success('Votre besoin a été soumis !');
      setShowForm(false);
      setFormData({ titre: '', description: '', type: activeTab }); // Réinitialise avec l'onglet actuel
      fetchBesoins();
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatut = async (id: string, nouveauStatut: 'approuve' | 'rejete') => {
    try {
      const res = await secureFetch(`/api/besoins/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ statut: nouveauStatut }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur mise à jour');
      }
      toast.success(`Besoin ${nouveauStatut === 'approuve' ? 'approuvé' : 'rejeté'} !`);
      fetchBesoins();
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message);
      }
    }
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const typeLabel = activeTab === 'INTERNE' ? 'Besoins Entreprise' : 'Demandes Clients';

    doc.setFontSize(20);
    doc.setTextColor(124, 58, 237);
    doc.text('f(x) Gestion Pro', 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Registre des ${typeLabel}`, 14, 27);
    doc.setFontSize(10);
    doc.setTextColor(0);
    doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')}`, pageWidth - 14, 20, { align: 'right' });

    doc.setFontSize(16);
    doc.text(`Liste des ${typeLabel.toLowerCase()}`, 14, 40);

    const tableData = besoins.map((b: any) => [
      b.auteurNom,
      b.titre,
      new Date(b.createdAt).toLocaleDateString('fr-FR'),
      b.statut === 'en_attente' ? 'En attente' : b.statut === 'approuve' ? 'Approuvé' : 'Rejeté',
    ]);

    autoTable(doc, {
      startY: 48,
      head: [['Auteur', 'Titre', 'Date', 'Statut']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [124, 58, 237], textColor: 255, fontStyle: 'bold' },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    doc.save(`besoins-${activeTab.toLowerCase()}-${Date.now()}.pdf`);
    toast.success('PDF téléchargé !');
  };

  const safeBesoins = Array.isArray(besoins) ? besoins : [];
  const displayedBesoins = isAdmin ? safeBesoins : safeBesoins.filter(b => b.auteurId === user?.id);

  // Ouvrir le formulaire avec le type de l'onglet actif par défaut
  const openForm = () => {
    setFormData({ titre: '', description: '', type: activeTab });
    setShowForm(true);
  };

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Boîte à Besoins</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Gérez les demandes internes et les devis clients</p>
        </div>
        <div className="flex gap-2">
          {isAdmin && (
            <button onClick={exportPDF} className="btn-secondary flex items-center justify-center gap-2 min-h-[44px]">
              <FileText className="w-5 h-5" /> Exporter PDF
            </button>
          )}
          <button onClick={openForm} className="btn-primary flex items-center justify-center gap-2 min-h-[44px]">
            <Plus className="w-5 h-5" /> Nouveau besoin
          </button>
        </div>
      </div>

      {/* ✅ NOUVEAU : SYSTÈME D'ONGLETS */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab('INTERNE')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors min-h-[48px] ${
            activeTab === 'INTERNE'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Entreprise (Interne)
        </button>
        <button
          onClick={() => setActiveTab('CLIENT')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors min-h-[48px] ${
            activeTab === 'CLIENT'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          <Users className="w-4 h-4" />
          Clients (Devis / Externe)
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="widget-card w-full max-w-md p-6 animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Nouveau : {activeTab === 'INTERNE' ? 'Besoin Entreprise' : 'Demande Client'}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white text-xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* ✅ NOUVEAU : Sélecteur de type dans le formulaire */}
              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Type de demande *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, type: 'INTERNE'})}
                    className={`p-3 rounded-lg border-2 text-sm font-medium transition-all flex flex-col items-center gap-1 ${
                      formData.type === 'INTERNE'
                        ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/20 text-brand-600'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                    }`}
                  >
                    <Building2 className="w-5 h-5" />
                    Entreprise
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, type: 'CLIENT'})}
                    className={`p-3 rounded-lg border-2 text-sm font-medium transition-all flex flex-col items-center gap-1 ${
                      formData.type === 'CLIENT'
                        ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/20 text-brand-600'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                    }`}
                  >
                    <Users className="w-5 h-5" />
                    Client
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Titre *</label>
                <input 
                  required 
                  className="input-field min-h-[44px]" 
                  value={formData.titre} 
                  onChange={e => setFormData({...formData, titre: e.target.value})} 
                  placeholder={formData.type === 'INTERNE' ? "Ex: Manque de chaises ergonomiques" : "Ex: Devis pour 10 ordinateurs"} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Description détaillée *</label>
                <textarea 
                  required 
                  rows={4} 
                  className="input-field resize-none" 
                  value={formData.description} 
                  onChange={e => setFormData({...formData, description: e.target.value})} 
                  placeholder={formData.type === 'INTERNE' ? "Décrivez le manquement ou la suggestion d'amélioration..." : "Décrivez les besoins du client, les quantités, spécifications..."} 
                />
              </div>
              <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1 min-h-[44px]">Annuler</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1 min-h-[44px] disabled:opacity-50">
                  {submitting ? 'Soumission...' : 'Soumettre'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="widget-card overflow-hidden">
        {loading ? <div className="p-12 text-center text-gray-500 dark:text-gray-400">Chargement...</div> : displayedBesoins.length === 0 ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">
            {activeTab === 'INTERNE' 
              ? 'Aucun besoin interne exprimé pour le moment.' 
              : 'Aucune demande client pour le moment.'}
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {displayedBesoins.map((b) => (
              <div key={b.id} className="p-4 lg:p-6 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {b.type === 'CLIENT' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800">
                          <Users className="w-3 h-3" /> Client
                        </span>
                      )}
                      {b.type === 'INTERNE' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-purple-100 text-purple-700 border border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800">
                          <Building2 className="w-3 h-3" /> Interne
                        </span>
                      )}
                      <h3 className="text-base font-bold text-gray-900 dark:text-white truncate">{b.titre}</h3>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Par <span className="font-medium text-gray-700 dark:text-gray-300">{b.auteurNom}</span> • {new Date(b.createdAt).toLocaleDateString('fr-FR')}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {b.statut === 'en_attente' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700 border border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800">
                        <Clock className="w-3 h-3" /> En attente
                      </span>
                    )}
                    {b.statut === 'approuve' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 border border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800">
                        <CheckCircle className="w-3 h-3" /> Approuvé
                      </span>
                    )}
                    {b.statut === 'rejete' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700 border border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800">
                        <XCircle className="w-3 h-3" /> Rejeté
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-4 whitespace-pre-wrap">{b.description}</p>

                {isAdmin && b.statut === 'en_attente' && (
                  <div className="flex gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <button onClick={() => updateStatut(b.id, 'approuve')} className="btn-primary text-xs py-2 px-4 min-h-[36px]">
                      <CheckCircle className="w-4 h-4" /> Approuver
                    </button>
                    <button onClick={() => updateStatut(b.id, 'rejete')} className="btn-secondary text-xs py-2 px-4 min-h-[36px] text-red-600 dark:text-red-400 border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20">
                      <XCircle className="w-4 h-4" /> Rejeter
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}