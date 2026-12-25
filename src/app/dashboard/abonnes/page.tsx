'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Building2, CheckCircle, XCircle, Clock, Search, Filter, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface Utilisateur {
  id: string;
  email: string;
  nomComplet: string;
  role: string;
  isOwner: boolean;
  statutAbonnement: string;
  planAbonnement: string | null;
  dateFinAbonnement: string | null;
  createdAt: string;
}

export default function AbonnesPage() {
  const router = useRouter();
  // ✅ CORRECTION 1 : On récupère bien le token ici
  const { user, token, isInitialized } = useAuth(); 
  
  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);
  const [loading, setLoading] = useState(true);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<'tous' | 'actifs' | 'inactifs' | 'expires'>('tous');
  const [recherche, setRecherche] = useState('');
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    if (!isInitialized) return;
    if (hasChecked) return;

    if (!user || !token) {
      setHasChecked(true);
      router.replace('/auth');
      return;
    }

    if (!user.isOwner && user.role !== 'super_admin' && user.role !== 'admin') {
      setHasChecked(true);
      toast.error('Accès refusé');
      router.replace('/dashboard');
      return;
    }

    setHasChecked(true);

    const fetchData = async () => {
      try {
        // ✅ CORRECTION 2 : Envoi du token + scope=all pour voir toutes les entreprises
        const res = await fetch('/api/utilisateurs?scope=all', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (res.status === 401) {
          localStorage.removeItem('fx_user');
          localStorage.removeItem('fx_token');
          document.cookie = 'token=; path=/; max-age=0';
          router.replace('/auth');
          return;
        }

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Erreur de chargement');
        }
        
        const data = await res.json();
        
        // ✅ FILTRE : On affiche uniquement les admins qui ne sont PAS le propriétaire (les nouveaux clients)
        const admins = data.filter((u: Utilisateur) => u.role === 'admin' && !u.isOwner);
        setUtilisateurs(admins);
      } catch (error: any) {
        console.error('Erreur chargement abonnés:', error);
        toast.error(error.message || 'Impossible de charger la liste des abonnés');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isInitialized, user, token, router, hasChecked]);

  const activerAbonnement = async (utilisateurId: string, plan: 'mensuel' | 'annuel') => {
    setActivatingId(utilisateurId);
    try {
      const res = await fetch('/api/abonnes/activer', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ utilisateurId, plan }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de l\'activation');
      
      toast.success(data.message);
      
      // ✅ CORRECTION 3 : Rechargement de la liste AVEC scope=all pour maintenir la cohérence
      const resList = await fetch('/api/utilisateurs?scope=all', {
        headers: { 
          'Authorization': `Bearer ${token}`, 
          'Content-Type': 'application/json' 
        }
      });
      
      if (resList.ok) {
        const dataList = await resList.json();
        const admins = dataList.filter((u: Utilisateur) => u.role === 'admin' && !u.isOwner);
        setUtilisateurs(admins);
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setActivatingId(null);
    }
  };

  const utilisateursFiltres = utilisateurs.filter((u) => {
    const matchRecherche = recherche === '' ||
      u.nomComplet.toLowerCase().includes(recherche.toLowerCase()) ||
      u.email.toLowerCase().includes(recherche.toLowerCase());

    if (!matchRecherche) return false;
    if (filtre === 'tous') return true;
    if (filtre === 'actifs') return u.statutAbonnement === 'actif' && u.dateFinAbonnement && new Date(u.dateFinAbonnement) > new Date();
    if (filtre === 'inactifs') return u.statutAbonnement === 'inactif';
    if (filtre === 'expires') return u.dateFinAbonnement && new Date(u.dateFinAbonnement) < new Date();
    return true;
  });

  const getStatutBadge = (u: Utilisateur) => {
    if (u.statutAbonnement === 'actif' && u.dateFinAbonnement && new Date(u.dateFinAbonnement) > new Date()) {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"><CheckCircle className="w-3 h-3" /> Actif</span>;
    }
    if (u.dateFinAbonnement && new Date(u.dateFinAbonnement) < new Date()) {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"><XCircle className="w-3 h-3" /> Expiré</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"><Clock className="w-3 h-3" /> Inactif</span>;
  };

  if (!isInitialized || loading) {
    return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-8 h-8 animate-spin text-brand-600" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-7 h-7 text-brand-600" />
            Gestion des Abonnés
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Activez ou renouvelez les abonnements des entreprises</p>
        </div>
        <div className="px-4 py-2 bg-brand-50 dark:bg-brand-900/20 rounded-lg">
          <p className="text-xs text-gray-500 dark:text-gray-400">Entreprises actives</p>
          <p className="text-xl font-bold text-brand-600">
            {utilisateurs.filter(u => u.statutAbonnement === 'actif' && u.dateFinAbonnement && new Date(u.dateFinAbonnement) > new Date()).length}
          </p>
        </div>
      </div>

      <div className="widget-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Rechercher une entreprise..." 
            value={recherche} 
            onChange={(e) => setRecherche(e.target.value)} 
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50" 
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          {(['tous', 'actifs', 'inactifs', 'expires'] as const).map((f) => (
            <button 
              key={f} 
              onClick={() => setFiltre(f)} 
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${filtre === f ? 'bg-brand-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="widget-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Entreprise</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Statut</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Plan</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Expire le</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {utilisateursFiltres.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-gray-500 dark:text-gray-400">
                    Aucune entreprise trouvée
                  </td>
                </tr>
              ) : (
                utilisateursFiltres.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900 dark:text-white">{u.nomComplet}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">{getStatutBadge(u)}</td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">{u.planAbonnement || '—'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {u.dateFinAbonnement ? new Date(u.dateFinAbonnement).toLocaleDateString('fr-FR') : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => activerAbonnement(u.id, 'mensuel')} 
                          disabled={activatingId === u.id} 
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors"
                        >
                          {activatingId === u.id ? '...' : '+ 1 mois'}
                        </button>
                        <button 
                          onClick={() => activerAbonnement(u.id, 'annuel')} 
                          disabled={activatingId === u.id} 
                          className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors"
                        >
                          {activatingId === u.id ? '...' : '+ 1 an'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}