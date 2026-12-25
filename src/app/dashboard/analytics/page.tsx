'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { FileText, Loader2, TrendingUp, TrendingDown, Users, DollarSign } from 'lucide-react';
import { useApi } from '@/hooks/useApi';

const COULEURS = ['#7c3aed', '#ef4444', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#06b6d4', '#84cc16'];

export default function AnalyticsPage() {
  const { secureFetch } = useApi();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dateDebut, setDateDebut] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]);
  const [dateFin, setDateFin] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => { fetchData(); }, [dateDebut, dateFin]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await secureFetch(`/api/analytics?dateDebut=${dateDebut}&dateFin=${dateFin}`);
      if (!res.ok) throw new Error('Erreur chargement');
      const json = await res.json();
      setData(json && typeof json === 'object' ? json : null);
    } catch (error: any) {
      if (error.message !== 'Session expirée') toast.error('Erreur chargement analytics');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (p: number) => new Intl.NumberFormat('fr-FR').format(p) + ' FCFA';

  const totalCA = data?.evolutionCA?.reduce((sum: number, m: any) => sum + m.ca, 0) || 0;
  const totalDepenses = data?.repartitionDepenses?.reduce((sum: number, d: any) => sum + d.total, 0) || 0;
  const marge = totalCA - totalDepenses;
  const nbClients = data?.classementClients?.length || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Tableau de Bord Analytics</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Indicateurs clés de performance</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} className="input-field min-h-[44px] text-sm" />
          <input type="date" value={dateFin} onChange={(e) => setDateFin(e.target.value)} className="input-field min-h-[44px] text-sm" />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-20">
          <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
          <span className="ml-3 text-gray-500 dark:text-gray-400">Chargement...</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="widget-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatPrice(totalCA)}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Chiffre d'affaires</p>
              </div>
            </div>
            <div className="widget-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0">
                <TrendingDown className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatPrice(totalDepenses)}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Dépenses totales</p>
              </div>
            </div>
            <div className="widget-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center flex-shrink-0">
                <DollarSign className="w-6 h-6 text-brand-600 dark:text-brand-400" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${marge >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{formatPrice(marge)}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Marge nette estimée</p>
              </div>
            </div>
            <div className="widget-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{nbClients}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Clients actifs</p>
              </div>
            </div>
          </div>

          <div className="widget-card p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">📈 Évolution du Chiffre d'Affaires</h2>
            {data?.evolutionCA?.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">Aucune donnée</p>
            ) : (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.evolutionCA}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.3} />
                    <XAxis dataKey="mois" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#0f172a' }}
                      formatter={(value: number) => formatPrice(value)}
                    />
                    <Bar dataKey="ca" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="widget-card p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">💸 Répartition des Dépenses</h2>
            {data?.repartitionDepenses?.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">Aucune dépense</p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.repartitionDepenses} dataKey="total" nameKey="categorie" cx="50%" cy="50%" outerRadius={100} label={({ categorie, percent }) => `${categorie} (${(percent * 100).toFixed(0)}%)`} labelLine={false}>
                        {data.repartitionDepenses.map((_: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COULEURS[index % COULEURS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#0f172a' }} formatter={(value: number) => formatPrice(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                  {data.repartitionDepenses.map((d: any, i: number) => {
                    const total = data.repartitionDepenses.reduce((s: number, x: any) => s + x.total, 0);
                    const pct = (d.total / total * 100).toFixed(1);
                    return (
                      <div key={d.categorie} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-200 dark:border-gray-600">
                        <div className="w-4 h-4 rounded-full flex-shrink-0" style={{ backgroundColor: COULEURS[i % COULEURS.length] }} />
                        <span className="text-sm font-medium text-gray-900 dark:text-white flex-1 truncate">{d.categorie}</span>
                        <div className="text-right">
                          <span className="text-sm font-bold text-gray-900 dark:text-white block">{pct}%</span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{formatPrice(d.total)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}