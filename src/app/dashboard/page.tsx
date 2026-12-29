'use client';

import { useState, useEffect } from 'react';
import { DollarSign, Clock, TrendingDown, Package, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useApi } from '@/hooks/useApi';

export default function DashboardPage() {
  const { secureFetch } = useApi();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);

  // ✅ ÉTAPE 1 : Vérifier le cookie AVANT tout rendu
  useEffect(() => {
    let cancelled = false;

    const verifySession = async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        if (!cancelled) {
          if (res.ok) {
            setVerified(true);
          } else {
            // Cookie invalide ou absent → redirection UNIQUE sans boucle
            window.location.replace('/auth');
          }
        }
      } catch {
        if (!cancelled) {
          window.location.replace('/auth');
        }
      }
    };

    verifySession();
    return () => { cancelled = true; };
  }, []);

  // ✅ ÉTAPE 2 : Charger les stats UNIQUEMENT après vérification
  useEffect(() => {
    if (!verified) return;

    const fetchStats = async () => {
      try {
        const res = await secureFetch('/api/dashboard/stats');
        const data = await res.json();
        setStats(data);
      } catch (error) {
        console.error('Erreur chargement dashboard:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [verified]);

  const formatPrice = (p: number) => new Intl.NumberFormat('fr-FR').format(p) + ' FCFA';

  // ✅ Ne RIEN rendre tant que le cookie n'est pas vérifié
  // Cela empêche le flash dashboard→auth→dashboard
  if (!verified || loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        <span className="ml-3 text-gray-500 dark:text-gray-400">Chargement...</span>
      </div>
    );
  }

  const statsData = [
    { title: "Chiffre d'affaires", value: stats?.caTotal || 0, currency: 'FCFA', icon: DollarSign, gradient: 'from-blue-500 to-blue-700' },
    { title: 'Factures en attente', value: stats?.facturesEnAttente || 0, currency: '', icon: Clock, gradient: 'from-amber-500 to-amber-700' },
    { title: 'Dépenses du mois', value: stats?.depensesMois || 0, currency: 'FCFA', icon: TrendingDown, gradient: 'from-red-500 to-red-700' },
    { title: 'Articles en stock', value: stats?.articlesStock || 0, currency: 'unités', icon: Package, gradient: 'from-emerald-500 to-emerald-700' },
  ];

  return (
    <div className="space-y-6 min-w-0">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Tableau de bord</h1>
        <p className="text-sm mt-1 text-gray-500 dark:text-gray-400">Vue d'ensemble réelle de l'activité</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statsData.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="widget-card p-5 flex flex-col justify-between">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg mb-4 bg-gradient-to-br ${stat.gradient}`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex items-baseline gap-2 overflow-hidden">
                  <span className="text-2xl font-bold truncate text-gray-900 dark:text-white">
                    {typeof stat.value === 'number'
                      ? (stat.currency === 'FCFA' ? formatPrice(stat.value) : stat.value)
                      : stat.value}
                  </span>
                  {stat.currency && stat.currency !== 'FCFA' && (
                    <span className="text-sm font-medium text-gray-500 dark:text-gray-400">{stat.currency}</span>
                  )}
                </div>
                <p className="text-xs mt-1 truncate text-gray-500 dark:text-gray-400">{stat.title}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 widget-card p-5">
          <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Activités récentes</h3>
          <div className="space-y-3">
            {!stats?.activites || stats.activites.length === 0 ? (
              <p className="text-sm text-center py-4 text-gray-500 dark:text-gray-400">Aucune activité récente</p>
            ) : (
              stats.activites.map((activity: any) => (
                <div key={activity.id} className="flex items-center gap-3 p-3 rounded-xl border bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${activity.status === 'success' ? 'bg-green-100 dark:bg-green-900/30' : 'bg-blue-100 dark:bg-blue-900/30'}`}>
                    {activity.status === 'success' ? (
                      <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                    ) : (
                      <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate text-gray-900 dark:text-white">{activity.message}</p>
                    <p className="text-[10px] mt-0.5 text-gray-500 dark:text-gray-400">{activity.time}</p>
                  </div>
                  <span className={`text-xs font-bold whitespace-nowrap ${activity.amount.startsWith('+') ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {activity.amount}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="widget-card p-5">
          <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Alertes</h3>
          <div className="space-y-3">
            <div className="p-3 rounded-xl border bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800/30">
              <div className="flex items-center gap-2 mb-1.5">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                <span className="text-xs font-bold text-red-600 dark:text-red-400">Stock critique</span>
              </div>
              <p className="text-[10px] text-gray-600 dark:text-gray-400">{stats?.alertes?.stockCritique || 0} article(s) sous le seuil minimum</p>
            </div>

            <div className="p-3 rounded-xl border bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/30">
              <div className="flex items-center gap-2 mb-1.5">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400">Factures en retard</span>
              </div>
              <p className="text-[10px] text-gray-600 dark:text-gray-400">{stats?.alertes?.facturesRetard || 0} facture(s) dépassent l'échéance</p>
            </div>

            <div className="p-3 rounded-xl border bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800/30">
              <div className="flex items-center gap-2 mb-1.5">
                <DollarSign className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400">Trésorerie nette</span>
              </div>
              <p className="text-[10px] text-gray-600 dark:text-gray-400">Solde estimé : {formatPrice(stats?.alertes?.tresorerie || 0)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}