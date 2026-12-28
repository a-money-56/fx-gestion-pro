'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Shield, User, Loader2, CheckCircle, XCircle, Eye, Pencil, Briefcase, Users as UsersIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useApi } from '@/hooks/useApi';

interface Utilisateur {
  id: string;
  nomComplet: string;
  email: string;
  role: 'admin' | 'employe';
  poste?: string; // ✅ CHAMP CLÉ POUR LE WORKFLOW
  telephone?: string;
  estActif: boolean;
  permissions?: string; // JSON string
}

export default function EmployesPage() {
  const { user, isAdmin, isInitialized } = useAuth();
  const router = useRouter();
  const { secureFetch } = useApi();

  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<Utilisateur | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    nomComplet: '',
    email: '',
    password: '',
    poste: '', // ✅ AJOUTÉ AU FORM DATA
    telephone: '',
    role: 'employe' as 'admin' | 'employe',
    permissions: [] as string[],
  });

  // Redirection si non admin
  useEffect(() => {
    if (!isInitialized || !user) return;
    if (!isAdmin) {
      router.replace('/dashboard');
    } else {
      fetchUsers();
    }
  }, [isInitialized, user, isAdmin, router]);

  const fetchUsers = async () => {
    try {
      const res = await secureFetch('/api/utilisateurs');
      if (res.ok) {
        const data = await res.json();
        // On garde tous les utilisateurs (admins inclus potentiellement si besoin, mais ici focus employes)
        // Pour le workflow, on veut voir les postes des employés ET des admins/DG
        setUtilisateurs(Array.isArray(data) ? data : []);
      } else {
        throw new Error('Erreur chargement');
      }
    } catch (error) {
      console.error(error);
      toast.error('Impossible de charger la liste des utilisateurs.');
      setUtilisateurs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (u: Utilisateur) => {
    setEditingUser(u);
    let perms: string[] = [];
    try {
      if (u.permissions) perms = JSON.parse(u.permissions);
    } catch (e) {}
    
    setFormData({
      nomComplet: u.nomComplet,
      email: u.email,
      password: '', // Vide car on ne change pas le mot de passe par défaut en édition
      poste: u.poste || '',
      telephone: u.telephone || '',
      role: u.role,
      permissions: perms,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nomComplet || !formData.email) {
      return toast.error('Nom et Email requis');
    }
    if (!editingUser && !formData.password) {
      return toast.error('Mot de passe requis pour la création');
    }
    if (!formData.poste.trim()) {
       // Optionnel : Avertir si pas de poste, mais laisser passer
       // toast.warning('Aucun poste défini. Cet employé ne pourra pas signer via Rôle.');
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        permissions: JSON.stringify(formData.permissions),
      };

      let url = '/api/utilisateurs';
      let method = 'POST';

      if (editingUser) {
        url = '/api/utilisateurs'; // Votre API semble utiliser PUT sur la même route avec ID dans body
        method = 'PUT';
        (payload as any).id = editingUser.id;
        // Si pas de nouveau mot de passe fourni, on l'enlève du payload pour ne pas casser le hash existant
        if (!payload.password) delete (payload as any).password;
      }

      const res = await secureFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur serveur');
      }

      toast.success(editingUser ? 'Employé mis à jour' : 'Employé créé');
      setShowForm(false);
      setEditingUser(null);
      resetForm();
      fetchUsers();
    } catch (error: any) {
      toast.error(error.message || 'Erreur sauvegarde');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (u: Utilisateur) => {
    try {
      const res = await secureFetch('/api/utilisateurs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: u.id, estActif: !u.estActif })
      });
      if (res.ok) {
        toast.success(u.estActif ? 'Désactivé' : 'Réactivé');
        fetchUsers();
      } else {
        toast.error('Erreur mise à jour statut');
      }
    } catch (e) {
      toast.error('Erreur réseau');
    }
  };

  const deleteUser = async (id: string) => {
    if (!confirm('Supprimer définitivement cet utilisateur ?')) return;
    try {
      const res = await secureFetch(`/api/utilisateurs?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Utilisateur supprimé');
        fetchUsers();
      } else {
        toast.error('Erreur suppression');
      }
    } catch (e) {
      toast.error('Erreur réseau');
    }
  };

  const resetForm = () => {
    setFormData({
      nomComplet: '',
      email: '',
      password: '',
      poste: '',
      telephone: '',
      role: 'employe',
      permissions: [],
    });
  };

  if (!isInitialized || !user) {
    return <div className="p-10 text-center"><Loader2 className="animate-spin mx-auto" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <UsersIcon className="w-6 h-6 text-brand-600" />
            Gestion des Employés & Postes
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Définissez les <strong>Postes/Fonctions</strong> pour permettre la validation automatique des documents.
          </p>
        </div>
        <button 
          onClick={() => { resetForm(); setEditingUser(null); setShowForm(true); }} 
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Nouvel Employé
        </button>
      </div>

      {/* Liste */}
      <div className="widget-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center"><Loader2 className="animate-spin mx-auto" /></div>
        ) : utilisateurs.length === 0 ? (
          <div className="p-10 text-center text-gray-500">Aucun employé trouvé.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="erp-table w-full min-w-[800px]">
              <thead>
                <tr>
                  <th>Nom Complet</th>
                  <th>Email</th>
                  <th className="bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300">
                    Poste / Fonction <span className="text-xs opacity-70">(Clé Workflow)</span>
                  </th>
                  <th>Rôle</th>
                  <th>Statut</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {utilisateurs.map((u) => (
                  <tr key={u.id} className={!u.estActif ? 'opacity-50 bg-red-50/30' : ''}>
                    <td className="font-medium">{u.nomComplet}</td>
                    <td className="text-sm opacity-70">{u.email}</td>
                    <td>
                      {u.poste ? (
                        <span className="inline-block px-2 py-1 rounded bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200 text-xs font-bold border border-purple-200 dark:border-purple-800">
                          {u.poste}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400 italic">Non défini</span>
                      )}
                    </td>
                    <td>
                      <span className={`text-xs px-2 py-1 rounded ${u.role === 'admin' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <button 
                        onClick={() => toggleStatus(u)}
                        className={`flex items-center gap-1 text-xs font-medium ${u.estActif ? 'text-green-600 hover:text-green-700' : 'text-red-600 hover:text-red-700'}`}
                      >
                        {u.estActif ? <CheckCircle className="w-3 h-3"/> : <XCircle className="w-3 h-3"/>}
                        {u.estActif ? 'Actif' : 'Inactif'}
                      </button>
                    </td>
                    <td className="text-right space-x-2">
                      <button 
                        onClick={() => handleEdit(u)}
                        className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                        title="Modifier"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => deleteUser(u.id)}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL FORMULAIRE */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="widget-card w-full max-w-md p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {editingUser ? 'Modifier l\'employé' : 'Nouvel Employé'}
              </h3>
              <button onClick={() => { setShowForm(false); setEditingUser(null); }} className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">&times;</button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nom Complet *</label>
                <input 
                  required 
                  className="input-field w-full" 
                  value={formData.nomComplet} 
                  onChange={e => setFormData({...formData, nomComplet: e.target.value})} 
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Email *</label>
                <input 
                  required 
                  type="email" 
                  className="input-field w-full" 
                  value={formData.email} 
                  onChange={e => setFormData({...formData, email: e.target.value})} 
                />
              </div>

              {!editingUser && (
                <div>
                  <label className="block text-sm font-medium mb-1">Mot de passe temporaire *</label>
                  <input 
                    required 
                    type="password" 
                    className="input-field w-full" 
                    value={formData.password} 
                    onChange={e => setFormData({...formData, password: e.target.value})} 
                  />
                </div>
              )}

              {/* ✅ CHAMP CRUCIAL POUR LE WORKFLOW */}
              <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg border border-purple-200 dark:border-purple-800">
                <label className="block text-sm font-bold mb-1 text-purple-800 dark:text-purple-200 flex items-center gap-1">
                  <Briefcase className="w-4 h-4" /> Poste / Fonction *
                </label>
                <p className="text-[10px] text-purple-600 dark:text-purple-300 mb-2">
                  Ex: "Chef de Service", "Directeur Technique". Ce texte sera utilisé pour autoriser la signature dans les workflows.
                </p>
                <input 
                  className="input-field w-full bg-white dark:bg-gray-800" 
                  placeholder="Ex: Responsable Achats"
                  value={formData.poste} 
                  onChange={e => setFormData({...formData, poste: e.target.value})} 
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Téléphone</label>
                <input 
                  className="input-field w-full" 
                  value={formData.telephone} 
                  onChange={e => setFormData({...formData, telephone: e.target.value})} 
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Rôle Système</label>
                <select 
                  className="input-field w-full"
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value as any})}
                >
                  <option value="employe">Employé Standard</option>
                  <option value="admin">Administrateur / DG</option>
                </select>
              </div>

              <div className="pt-4 border-t flex justify-end gap-3">
                <button type="button" onClick={() => { setShowForm(false); setEditingUser(null); }} className="btn-secondary px-4 py-2">Annuler</button>
                <button type="submit" disabled={submitting} className="btn-primary px-4 py-2 flex items-center gap-2">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {editingUser ? 'Enregistrer' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
