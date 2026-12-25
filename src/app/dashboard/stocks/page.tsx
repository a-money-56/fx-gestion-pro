'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Search, X, Package, AlertTriangle, CheckCircle, XCircle, FileText } from 'lucide-react';
import { useApi } from '@/hooks/useApi'; // ✅ AJOUTÉ

interface Article {
  id: string;
  reference: string;
  nom: string;
  prixAchat: number;
  prixVente: number;
  quantiteStock: number;
  seuilAlerte: number;
  statutStock: 'disponible' | 'faible' | 'rupture';
  uniteMesure: string;
  categorie?: string;
  suiviStock?: boolean;
}

export default function StocksPage() {
  const { secureFetch } = useApi(); // ✅ AJOUTÉ
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'stock' | 'catalogue'>('stock');
  
  const [formData, setFormData] = useState({
    reference: '',
    nom: '',
    prixAchat: '',
    prixVente: '',
    quantiteStock: '0',
    seuilAlerte: '5',
    uniteMesure: 'unité',
    categorie: '',
  });

  useEffect(() => { fetchArticles(); }, []);

  // ✅ FONCTION DE CHARGEMENT SÉCURISÉE
  const fetchArticles = async () => {
    try {
      const res = await secureFetch('/api/articles');
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur de chargement');
      }
      const data = await res.json();
      
      // ✅ SÉCURITÉ ABSOLUE : On s'assure que data est bien un tableau
      if (Array.isArray(data)) {
        setArticles(data);
      } else {
        setArticles([]);
      }
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message || 'Erreur lors du chargement des stocks');
      }
      setArticles([]); // Force un tableau vide en cas d'erreur
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let res;
      if (editingArticle) {
        res = await secureFetch(`/api/articles/${editingArticle.id}`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
      } else {
        res = await secureFetch('/api/articles', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
      }

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur lors de la sauvegarde');
      }

      toast.success(editingArticle ? 'Article modifié !' : 'Article ajouté au stock !');
      resetForm();
      fetchArticles();
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message);
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet article ?')) return;
    try {
      const res = await secureFetch(`/api/articles/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur lors de la suppression');
      }
      toast.success('Article supprimé');
      fetchArticles();
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message);
      }
    }
  };

  const handleEdit = (article: Article) => {
    setEditingArticle(article);
    setFormData({
      reference: article.reference,
      nom: article.nom,
      prixAchat: article.prixAchat.toString(),
      prixVente: article.prixVente.toString(),
      quantiteStock: article.quantiteStock.toString(),
      seuilAlerte: article.seuilAlerte.toString(),
      uniteMesure: article.uniteMesure,
      categorie: article.categorie || '',
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      reference: '',
      nom: '',
      prixAchat: '',
      prixVente: '',
      quantiteStock: '0',
      seuilAlerte: '5',
      uniteMesure: 'unité',
      categorie: '',
    });
    setEditingArticle(null);
    setShowForm(false);
  };

  const formatPrice = (price: number) => new Intl.NumberFormat('fr-FR').format(price) + ' FCFA';

  const getStatutBadge = (statut: string) => {
    if (statut === 'disponible') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 border border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800"><CheckCircle className="w-3 h-3" /> Disponible</span>;
    }
    if (statut === 'faible') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700 border border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800"><AlertTriangle className="w-3 h-3" /> Stock Faible</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700 border border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800"><XCircle className="w-3 h-3" /> Rupture</span>;
  };

  // ✅ FILTRAGE SÉCURISÉ
  const safeArticles = Array.isArray(articles) ? articles : [];
  const filteredArticles = safeArticles.filter(a => {
    const matchSearch = a.nom.toLowerCase().includes(searchTerm.toLowerCase()) || a.reference.toLowerCase().includes(searchTerm.toLowerCase());
    if (activeTab === 'stock') {
      return matchSearch && a.suiviStock === true;
    }
    return matchSearch;
  });

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* ✅ EN-TÊTE ADAPTATIF */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Inventaire & Catalogue</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">{safeArticles.length} article(s) au total</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px]">
          <Plus className="w-5 h-5" /> Nouvel Article
        </button>
      </div>

      {/* ✅ ONGLETS ADAPTATIFS */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab('stock')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'stock' ? 'border-brand-600 text-brand-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <Package className="w-4 h-4" /> Inventaire (Stock)
        </button>
        <button
          onClick={() => setActiveTab('catalogue')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'catalogue' ? 'border-brand-600 text-brand-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4" /> Catalogue Complet
        </button>
      </div>

      {/* ✅ STATS RAPIDES ADAPTATIVES */}
      {activeTab === 'stock' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="widget-card p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{safeArticles.filter(a => a.suiviStock && a.statutStock === 'disponible').length}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">En stock</p>
            </div>
          </div>
          <div className="widget-card p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{safeArticles.filter(a => a.suiviStock && a.statutStock === 'faible').length}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Stock faible</p>
            </div>
          </div>
          <div className="widget-card p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0">
              <XCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{safeArticles.filter(a => a.suiviStock && a.statutStock === 'rupture').length}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">En rupture</p>
            </div>
          </div>
        </div>
      )}

      {/* ✅ BARRE DE RECHERCHE ADAPTATIVE */}
      <div className="widget-card p-3 lg:p-4 flex items-center gap-3">
        <Search className="w-5 h-5 text-gray-500 dark:text-gray-400 flex-shrink-0" />
        <input
          type="text"
          placeholder="Rechercher par nom ou référence..."
          className="bg-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 outline-none flex-1 text-sm lg:text-base min-h-[44px]"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Modal Formulaire */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className="widget-card w-full max-w-2xl p-4 lg:p-6 animate-fade-in-up my-4 sm:my-0 max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 lg:mb-6 sticky top-0 bg-surface pb-2 border-b border-border">
              <h3 className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">
                {editingArticle ? 'Modifier l\'article' : 'Nouvel article'}
              </h3>
              <button onClick={resetForm} className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white min-h-[44px] min-w-[44px] flex items-center justify-center">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 lg:space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Référence *</label>
                  <input required className="input-field min-h-[44px]" value={formData.reference} onChange={e => setFormData({...formData, reference: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Nom *</label>
                  <input required className="input-field min-h-[44px]" value={formData.nom} onChange={e => setFormData({...formData, nom: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Prix d'achat (FCFA)</label>
                  <input type="number" step="0.01" className="input-field min-h-[44px]" value={formData.prixAchat} onChange={e => setFormData({...formData, prixAchat: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Prix de vente (FCFA) *</label>
                  <input type="number" step="0.01" required className="input-field min-h-[44px]" value={formData.prixVente} onChange={e => setFormData({...formData, prixVente: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Quantité</label>
                  <input type="number" className="input-field min-h-[44px]" value={formData.quantiteStock} onChange={e => setFormData({...formData, quantiteStock: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Seuil alerte</label>
                  <input type="number" className="input-field min-h-[44px]" value={formData.seuilAlerte} onChange={e => setFormData({...formData, seuilAlerte: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Unité</label>
                  <input className="input-field min-h-[44px]" value={formData.uniteMesure} onChange={e => setFormData({...formData, uniteMesure: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Catégorie</label>
                <input className="input-field min-h-[44px]" value={formData.categorie} onChange={e => setFormData({...formData, categorie: e.target.value})} placeholder="Ex: Fournitures, Électronique..." />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-3 lg:pt-4 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={resetForm} className="btn-secondary flex-1 min-h-[44px]">Annuler</button>
                <button type="submit" className="btn-primary flex-1 min-h-[44px]">{editingArticle ? 'Enregistrer' : 'Ajouter au stock'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ✅ TABLEAU STOCKS ADAPTATIF ET SÉCURISÉ */}
      <div className="widget-card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">Chargement...</div>
        ) : filteredArticles.length === 0 ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">Aucun article trouvé ou accès refusé.</div>
        ) : (
          <div className="overflow-x-auto -mx-4 lg:mx-0 px-4 lg:px-0">
            <table className="erp-table min-w-[700px] w-full">
              <thead>
                <tr>
                  <th className="min-w-[200px]">Article</th>
                  <th className="w-[140px]">Prix Vente</th>
                  <th className="w-[120px]">Stock</th>
                  <th className="w-[140px]">Statut</th>
                  <th className="w-[120px] text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredArticles.map((article) => (
                  <tr key={article.id} className="bg-white dark:bg-transparent border-b border-gray-200 dark:border-gray-700">
                    <td className="py-3">
                      <p className="font-semibold text-gray-900 dark:text-white text-sm lg:text-base">{article.nom}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Ref: {article.reference}</p>
                      {article.categorie && <p className="text-[10px] text-brand-600 mt-1">{article.categorie}</p>}
                    </td>
                    <td className="text-sm lg:text-base text-brand-600 font-medium py-3">
                      {formatPrice(article.prixVente)}
                    </td>
                    <td className="text-sm lg:text-base text-gray-900 dark:text-white py-3">
                      {article.suiviStock ? (
                        <>
                          {article.quantiteStock} <span className="text-gray-500 dark:text-gray-400 text-xs">{article.uniteMesure}</span>
                        </>
                      ) : (
                        <span className="text-xs text-gray-500 dark:text-gray-400 italic">Service / Non suivi</span>
                      )}
                    </td>
                    <td className="py-3">
                      {article.suiviStock ? getStatutBadge(article.statutStock) : (
                        <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800">
                          Catalogue
                        </span>
                      )}
                    </td>
                    <td className="text-right py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(article)}
                          className="p-2 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-900/30 dark:text-brand-400 dark:hover:bg-brand-900/50 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(article.id)}
                          className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                        >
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
    </div>
  );
}