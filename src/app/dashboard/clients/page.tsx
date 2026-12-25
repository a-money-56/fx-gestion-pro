'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Search, X, Mail, Phone } from 'lucide-react';
import { useApi } from '@/hooks/useApi';

interface Client {
  id: string;
  nom: string;
  email?: string;
  telephone?: string;
  adresse?: string;
  ville?: string;
  pays: string;
  notes?: string;
}

export default function ClientsPage() {
  const { secureFetch } = useApi();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    nom: '', email: '', telephone: '', adresse: '', ville: '', pays: 'Cameroun', notes: '',
  });

  useEffect(() => { fetchClients(); }, []);

  const fetchClients = async () => {
    try {
      const res = await secureFetch('/api/clients');
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur chargement');
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setClients(data);
      } else {
        setClients([]);
      }
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message || 'Erreur chargement');
      }
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingClient ? 'PUT' : 'POST';
      const url = editingClient ? `/api/clients/${editingClient.id}` : '/api/clients';
      const res = await secureFetch(url, {
        method,
        body: JSON.stringify(formData),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur');
      }
      toast.success(editingClient ? 'Client modifié !' : 'Client ajouté !');
      resetForm();
      fetchClients();
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message);
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer ce client ?')) return;
    try {
      const res = await secureFetch(`/api/clients/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur suppression');
      }
      toast.success('Client supprimé');
      fetchClients();
    } catch (error: any) {
      if (error.message !== 'Session expirée') {
        toast.error(error.message);
      }
    }
  };

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setFormData({
      nom: client.nom, email: client.email || '', telephone: client.telephone || '',
      adresse: client.adresse || '', ville: client.ville || '', pays: client.pays, notes: client.notes || '',
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({ nom: '', email: '', telephone: '', adresse: '', ville: '', pays: 'Cameroun', notes: '' });
    setEditingClient(null);
    setShowForm(false);
  };

  const safeClients = Array.isArray(clients) ? clients : [];
  const filteredClients = safeClients.filter(c =>
    c.nom.toLowerCase().includes(searchTerm.toLowerCase()) || c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Clients</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">{safeClients.length} client(s) enregistré(s)</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px]">
          <Plus className="w-5 h-5" /> Nouveau Client
        </button>
      </div>

      <div className="widget-card p-3 lg:p-4 flex items-center gap-3">
        <Search className="w-5 h-5 text-gray-500 dark:text-gray-400 flex-shrink-0" />
        <input type="text" placeholder="Rechercher par nom ou email..." className="bg-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 outline-none flex-1 text-sm lg:text-base min-h-[44px]" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className="widget-card w-full max-w-lg p-4 lg:p-6 animate-fade-in-up my-4 sm:my-0">
            <div className="flex items-center justify-between mb-4 lg:mb-6">
              <h3 className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">{editingClient ? 'Modifier' : 'Nouveau client'}</h3>
              <button onClick={resetForm} className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white min-h-[44px] min-w-[44px] flex items-center justify-center"><X className="w-6 h-6" /></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 lg:space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Nom complet *</label>
                <input required className="input-field min-h-[44px]" value={formData.nom} onChange={e => setFormData({...formData, nom: e.target.value})} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Email</label>
                  <input type="email" className="input-field min-h-[44px]" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Téléphone</label>
                  <input className="input-field min-h-[44px]" value={formData.telephone} onChange={e => setFormData({...formData, telephone: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Ville</label>
                <input className="input-field min-h-[44px]" value={formData.ville} onChange={e => setFormData({...formData, ville: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Notes</label>
                <textarea rows={3} className="input-field resize-none" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={resetForm} className="btn-secondary flex-1 min-h-[44px]">Annuler</button>
                <button type="submit" className="btn-primary flex-1 min-h-[44px]">{editingClient ? 'Enregistrer' : 'Ajouter'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="widget-card overflow-hidden">
        {loading ? <div className="p-12 text-center text-gray-500 dark:text-gray-400">Chargement...</div> : filteredClients.length === 0 ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">Aucun client trouvé ou accès refusé</div>
        ) : (
          <div className="overflow-x-auto -mx-4 lg:mx-0 px-4 lg:px-0">
            <table className="erp-table min-w-[600px] w-full">
              <thead>
                <tr>
                  <th className="min-w-[180px]">Nom</th>
                  <th className="min-w-[200px]">Contact</th>
                  <th className="hidden sm:table-cell w-[120px]">Ville</th>
                  <th className="w-[120px] text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.map((client) => (
                  <tr key={client.id} className="bg-white dark:bg-transparent border-b border-gray-200 dark:border-gray-700">
                    <td className="py-3">
                      <p className="font-semibold text-gray-900 dark:text-white text-sm lg:text-base">{client.nom}</p>
                      {client.notes && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate max-w-[150px] lg:max-w-[200px]">{client.notes}</p>}
                    </td>
                    <td className="py-3">
                      {client.email && <p className="text-xs lg:text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1"><Mail className="w-3 h-3" />{client.email}</p>}
                      {client.telephone && <p className="text-xs lg:text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1"><Phone className="w-3 h-3" />{client.telephone}</p>}
                    </td>
                    <td className="hidden sm:table-cell text-xs lg:text-sm text-gray-600 dark:text-gray-300 py-3">{client.ville || '-'}</td>
                    <td className="text-right py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => handleEdit(client)} className="p-2 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-900/30 dark:text-brand-400 dark:hover:bg-brand-900/50 min-h-[44px] min-w-[44px] flex items-center justify-center"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(client.id)} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 min-h-[44px] min-w-[44px] flex items-center justify-center"><Trash2 className="w-4 h-4" /></button>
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