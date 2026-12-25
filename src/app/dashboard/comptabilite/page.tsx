'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { 
  Plus, Edit3, Trash2, CheckCircle, XCircle, Loader2, 
  FileText, Zap, BookOpen, Scale, TrendingUp 
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useApi } from '@/hooks/useApi';

type Vue = 'journal' | 'balance' | 'comptes';

interface Compte {
  id: string;
  numero: string;
  libelle: string;
  classe: number;
  type: string;
}

interface LigneEcriture {
  id: string;
  compteId: string;
  compte: Compte;
  debit: number;
  credit: number;
  libelle?: string;
}

interface Ecriture {
  id: string;
  date: string;
  libelle: string;
  pieceRef?: string;
  type: string;
  estValidee: boolean;
  lignes: LigneEcriture[];
}

export default function ComptabilitePage() {
const [vue, setVue] = useState('journal');
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [ecritures, setEcritures] = useState<Ecriture[]>([]);
  const [balance, setBalance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingEcriture, setEditingEcriture] = useState<Ecriture | null>(null);
  const [generating, setGenerating] = useState(false);
  const { secureFetch } = useApi();
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    libelle: '',
    pieceRef: '',
    lignes: [{ compteId: '', debit: '0', credit: '0', libelle: '' }],
  });

  useEffect(() => {
    fetchData();
  }, [vue]);

const fetchData = async () => {
  setLoading(true);
  try {
    const [comptesRes, ecrituresRes, balanceRes] = await Promise.all([
      secureFetch('/api/comptabilite?type=comptes'),
      secureFetch('/api/comptabilite?type=ecritures'),
      secureFetch('/api/comptabilite?type=balance'),
    ]);

    const comptesData = await comptesRes.json();
    const ecrituresData = await ecrituresRes.json();
    const balanceData = await balanceRes.json();

    setComptes(Array.isArray(comptesData) ? comptesData : []);
    setEcritures(Array.isArray(ecrituresData) ? ecrituresData : []);
    setBalance(Array.isArray(balanceData) ? balanceData : []);

    if (balanceData?.error) console.error('Erreur balance:', balanceData.error);
    if (ecrituresData?.error) console.error('Erreur ecritures:', ecrituresData.error);
    if (comptesData?.error) console.error('Erreur comptes:', comptesData.error);
  } catch (error: any) {
    if (error.message !== 'Session expirée') {
      console.error('Erreur chargement:', error);
      toast.error('Erreur chargement des données comptables');
    }
  } finally {
    setLoading(false);
  }
};

const handleAutoGenerate = async () => {
  if (!confirm('Générer automatiquement les écritures comptables à partir des factures et dépenses ?')) return;

  setGenerating(true);
  const loadingToast = toast.loading('Génération en cours...');

  try {
    const res = await secureFetch('/api/comptabilite/auto-generate', {
      method: 'POST',
      body: JSON.stringify({ depuis: 'toutes' }),
    });
    const data = await res.json();

    if (data.ecrituresCreees > 0) {
      toast.success(`${data.ecrituresCreees} écriture(s) générée(s) !`, { id: loadingToast });
    } else {
      toast.success('Aucune nouvelle écriture à générer', { id: loadingToast });
    }

    if (data.erreurs.length > 0) {
      console.warn('Erreurs:', data.erreurs);
    }

    fetchData();
  } catch (error: any) {
    if (error.message !== 'Session expirée') {
      toast.error('Erreur génération', { id: loadingToast });
    }
  } finally {
    setGenerating(false);
  }
};

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  const totalDebit = formData.lignes.reduce((s, l) => s + parseFloat(l.debit || '0'), 0);
  const totalCredit = formData.lignes.reduce((s, l) => s + parseFloat(l.credit || '0'), 0);

  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    return toast.error(`Écriture non équilibrée ! Débit: ${totalDebit}, Crédit: ${totalCredit}`);
  }

  try {
    const url = '/api/comptabilite';
    const method = editingEcriture ? 'PUT' : 'POST';
    const body = editingEcriture
      ? { id: editingEcriture.id, ...formData }
      : formData;

    const res = await secureFetch(url, {
      method,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error);
    }

    toast.success(editingEcriture ? 'Écriture modifiée !' : 'Écriture créée !');
    setShowForm(false);
    setEditingEcriture(null);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      libelle: '',
      pieceRef: '',
      lignes: [{ compteId: '', debit: '0', credit: '0', libelle: '' }],
    });
    fetchData();
  } catch (error: any) {
    if (error.message !== 'Session expirée') {
      toast.error(error.message || 'Erreur');
    }
  }
};

  const handleEdit = (ecriture: Ecriture) => {
    setEditingEcriture(ecriture);
    setFormData({
      date: new Date(ecriture.date).toISOString().split('T')[0],
      libelle: ecriture.libelle,
      pieceRef: ecriture.pieceRef || '',
      lignes: ecriture.lignes.map(l => ({
        compteId: l.compteId,
        debit: l.debit.toString(),
        credit: l.credit.toString(),
        libelle: l.libelle || '',
      })),
    });
    setShowForm(true);
  };

  const addLigne = () => {
    setFormData({
      ...formData,
      lignes: [...formData.lignes, { compteId: '', debit: '0', credit: '0', libelle: '' }],
    });
  };

  const removeLigne = (index: number) => {
    setFormData({
      ...formData,
      lignes: formData.lignes.filter((_, i) => i !== index),
    });
  };

  const updateLigne = (index: number, field: string, value: string) => {
    const newLignes = [...formData.lignes];
    newLignes[index] = { ...newLignes[index], [field]: value };
    setFormData({ ...formData, lignes: newLignes });
  };

  const formatPrice = (p: number) => new Intl.NumberFormat('fr-FR').format(p) + ' FCFA';

  const exportBalancePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(20);
    doc.setTextColor(0, 168, 232);
    doc.text('f(x) Pôle General', 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text('Gestion & Comptabilité', 14, 27);
    doc.setFontSize(10);
    doc.setTextColor(0);
    doc.text(`Balance au ${new Date().toLocaleDateString('fr-FR')}`, pageWidth - 14, 20, { align: 'right' });

    doc.setFontSize(16);
    doc.text('Balance Générale', 14, 40);

    const tableData = balance.map((b: any) => [
      b.numero,
      b.libelle,
      formatPrice(b.totalDebit),
      formatPrice(b.totalCredit),
      formatPrice(b.soldeDebit),
      formatPrice(b.soldeCredit),
    ]);

    autoTable(doc, {
      startY: 48,
      head: [['N° Compte', 'Libellé', 'Débit', 'Crédit', 'Solde Débiteur', 'Solde Créditeur']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [0, 168, 232], textColor: 255, fontStyle: 'bold', fontSize: 9 },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      columnStyles: { 
        2: { halign: 'right', cellWidth: 35 },
        3: { halign: 'right', cellWidth: 35 },
        4: { halign: 'right', cellWidth: 35 },
        5: { halign: 'right', cellWidth: 35 },
      },
    });

    doc.save(`balance-${Date.now()}.pdf`);
    toast.success('Balance exportée !');
  };

const safeBalance = Array.isArray(balance) ? balance : [];
const totalDebitBalance = safeBalance.reduce((s: number, b: any) => s + (b.totalDebit || 0), 0);
const totalCreditBalance = safeBalance.reduce((s: number, b: any) => s + (b.totalCredit || 0), 0);

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* En-tête */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white">Comptabilité</h1>
          <p className="text-gray-400 text-sm mt-1">Gestion des écritures comptables</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <button 
            onClick={handleAutoGenerate}
            disabled={generating}
            className="btn-secondary flex items-center justify-center gap-2 min-h-[44px] disabled:opacity-50"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            Auto-générer
          </button>
          <button 
            onClick={() => { setShowForm(true); setEditingEcriture(null); }}
            className="btn-primary flex items-center justify-center gap-2 min-h-[44px]"
          >
            <Plus className="w-5 h-5" /> Nouvelle Écriture
          </button>
        </div>
      </div>

      {/* Onglets */}
      <div className="flex gap-2 border-b border-pole-border">
        {[
          { id: 'journal', label: 'Journal', icon: BookOpen },
          { id: 'balance', label: 'Balance', icon: Scale },
          { id: 'comptes', label: 'Plan Comptable', icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setVue(tab.id as Vue)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                vue === tab.id
                  ? 'border-pole-lightBlue text-pole-lightBlue'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-20">
          <Loader2 className="w-8 h-8 text-pole-lightBlue animate-spin" />
        </div>
      ) : (
        <>
          {/* VUE JOURNAL */}
          {vue === 'journal' && (
            <div className="widget-card overflow-hidden">
              {ecritures.length === 0 ? (
                <div className="p-12 text-center text-gray-400">
                  <p className="mb-4">Aucune écriture comptable</p>
                  <button onClick={handleAutoGenerate} className="btn-primary">
                    <Zap className="w-4 h-4 inline mr-2" />
                    Générer automatiquement
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px]">
                    <thead>
                      <tr className="border-b border-pole-border bg-pole-dark/30">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Date</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Pièce</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Libellé</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Débit</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Crédit</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Statut</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ecritures.map((e) => {
                        const totalDebit = e.lignes.reduce((s, l) => s + l.debit, 0);
                        const totalCredit = e.lignes.reduce((s, l) => s + l.credit, 0);
                        return (
                          <tr key={e.id} className="border-b border-pole-border/50 hover:bg-pole-dark/30">
                            <td className="px-4 py-3 text-xs text-gray-300">{new Date(e.date).toLocaleDateString('fr-FR')}</td>
                            <td className="px-4 py-3 text-xs font-mono text-pole-lightBlue">{e.pieceRef || '-'}</td>
                            <td className="px-4 py-3 text-sm text-white">
                              {e.libelle}
                              <span className={`ml-2 text-[10px] px-2 py-0.5 rounded ${
                                e.type === 'automatique' ? 'bg-green-500/20 text-green-400' :
                                e.type === 'ajuste' ? 'bg-yellow-500/20 text-yellow-400' :
                                'bg-pole-lightBlue/20 text-pole-lightBlue'
                              }`}>
                                {e.type}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right text-sm font-medium text-white">{formatPrice(totalDebit)}</td>
                            <td className="px-4 py-3 text-right text-sm font-medium text-white">{formatPrice(totalCredit)}</td>
                            <td className="px-4 py-3 text-center">
                              {e.estValidee ? (
                                <CheckCircle className="w-4 h-4 text-green-400 mx-auto" />
                              ) : (
                                <XCircle className="w-4 h-4 text-yellow-400 mx-auto" />
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button onClick={() => handleEdit(e)} className="p-2 rounded-lg bg-pole-lightBlue/10 text-pole-lightBlue hover:bg-pole-lightBlue/20">
                                <Edit3 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* VUE BALANCE */}
          {vue === 'balance' && (
            <div className="widget-card overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-pole-border">
                <h3 className="text-lg font-bold text-white">Balance Générale</h3>
                <button onClick={exportBalancePDF} className="btn-secondary flex items-center gap-2 min-h-[44px]">
                  <FileText className="w-4 h-4" /> Exporter PDF
                </button>
              </div>
              {balance.length === 0 ? (
                <div className="p-12 text-center text-gray-400">Aucune donnée</div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px]">
                      <thead>
                        <tr className="border-b border-pole-border bg-pole-dark/30">
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase">N° Compte</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Libellé</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Débit</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Crédit</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Solde D.</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Solde C.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {balance.map((b: any) => (
                          <tr key={b.numero} className="border-b border-pole-border/50 hover:bg-pole-dark/30">
                            <td className="px-4 py-3 text-sm font-mono text-pole-lightBlue">{b.numero}</td>
                            <td className="px-4 py-3 text-sm text-white">{b.libelle}</td>
                            <td className="px-4 py-3 text-right text-sm text-gray-300">{formatPrice(b.totalDebit)}</td>
                            <td className="px-4 py-3 text-right text-sm text-gray-300">{formatPrice(b.totalCredit)}</td>
                            <td className="px-4 py-3 text-right text-sm font-bold text-green-400">{b.soldeDebit > 0 ? formatPrice(b.soldeDebit) : '-'}</td>
                            <td className="px-4 py-3 text-right text-sm font-bold text-red-400">{b.soldeCredit > 0 ? formatPrice(b.soldeCredit) : '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-pole-dark/50 border-t-2 border-pole-border">
                          <td colSpan={2} className="px-4 py-3 text-sm font-bold text-white">TOTAUX</td>
                          <td className="px-4 py-3 text-right text-sm font-bold text-white">{formatPrice(totalDebitBalance)}</td>
                          <td className="px-4 py-3 text-right text-sm font-bold text-white">{formatPrice(totalCreditBalance)}</td>
                          <td colSpan={2}></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  {Math.abs(totalDebitBalance - totalCreditBalance) > 0.01 && (
                    <div className="p-4 bg-red-500/10 border-t border-red-500/30 text-red-400 text-sm text-center">
                      ⚠️ La balance n'est pas équilibrée ! Écart : {formatPrice(Math.abs(totalDebitBalance - totalCreditBalance))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

{/* VUE PLAN COMPTABLE - RESPONSIVE */}
{vue === 'comptes' && (
  <div className="widget-card overflow-hidden">
    <div className="p-4 border-b border-pole-border">
      <h3 className="text-lg font-bold text-white">Plan Comptable SYSCOHADA</h3>
      <p className="text-xs text-gray-400 mt-1">{comptes.length} compte(s) actif(s)</p>
    </div>

    {/* Vue Desktop (tableau) */}
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full min-w-[600px]">
        <thead>
          <tr className="border-b border-pole-border bg-pole-dark/30">
            <th className="text-left px-4 lg:px-6 py-3 text-xs font-semibold text-gray-400 uppercase">N° Compte</th>
            <th className="text-left px-4 lg:px-6 py-3 text-xs font-semibold text-gray-400 uppercase">Libellé</th>
            <th className="text-left px-4 lg:px-6 py-3 text-xs font-semibold text-gray-400 uppercase">Classe</th>
            <th className="text-left px-4 lg:px-6 py-3 text-xs font-semibold text-gray-400 uppercase">Type</th>
          </tr>
        </thead>
        <tbody>
          {comptes.map((c) => (
            <tr key={c.id} className="border-b border-pole-border/50 hover:bg-pole-dark/30">
              <td className="px-4 lg:px-6 py-3 text-sm font-mono text-pole-lightBlue">{c.numero}</td>
              <td className="px-4 lg:px-6 py-3 text-sm text-white">{c.libelle}</td>
              <td className="px-4 lg:px-6 py-3 text-sm text-gray-300">Classe {c.classe}</td>
              <td className="px-4 lg:px-6 py-3">
                <span className={`text-xs px-2 py-1 rounded ${
                  c.type === 'actif' ? 'bg-green-500/20 text-green-400' :
                  c.type === 'passif' ? 'bg-red-500/20 text-red-400' :
                  c.type === 'charge' ? 'bg-yellow-500/20 text-yellow-400' :
                  'bg-pole-lightBlue/20 text-pole-lightBlue'
                }`}>
                  {c.type}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    {/* Vue Mobile (cartes) */}
    <div className="md:hidden p-4 space-y-3">
      {comptes.map((c) => (
        <div key={c.id} className="bg-pole-dark/50 border border-pole-border/50 rounded-xl p-4">
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-pole-lightBlue">{c.numero}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded ${
                c.type === 'actif' ? 'bg-green-500/20 text-green-400' :
                c.type === 'passif' ? 'bg-red-500/20 text-red-400' :
                c.type === 'charge' ? 'bg-yellow-500/20 text-yellow-400' :
                'bg-pole-lightBlue/20 text-pole-lightBlue'
              }`}>
                {c.type}
              </span>
            </div>
            <span className="text-[10px] text-gray-500">Classe {c.classe}</span>
          </div>
          <p className="text-sm text-white font-medium">{c.libelle}</p>
        </div>
      ))}
    </div>

    {comptes.length === 0 && (
      <div className="p-12 text-center text-gray-400">
        <p className="mb-2">Aucun compte dans le plan comptable</p>
        <p className="text-xs">Exécutez : <code className="bg-pole-dark px-2 py-1 rounded">npx tsx prisma/seed-comptabilite.ts</code></p>
      </div>
    )}
  </div>
)}
        </>
      )}

      {/* MODAL FORMULAIRE ÉCRITURE */}
      {showForm && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className="widget-card w-full max-w-4xl p-4 lg:p-6 my-4 sm:my-0 animate-fade-in-up max-h-[95vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg lg:text-xl font-bold text-white">
                {editingEcriture ? 'Modifier l\'écriture' : 'Nouvelle écriture comptable'}
              </h3>
              <button onClick={() => { setShowForm(false); setEditingEcriture(null); }} className="p-2 text-gray-400 hover:text-white min-h-[44px] min-w-[44px] flex items-center justify-center">
                
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Date *</label>
                  <input type="date" required className="input-field min-h-[44px]" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-300 mb-1">Libellé *</label>
                  <input required className="input-field min-h-[44px]" value={formData.libelle} onChange={e => setFormData({...formData, libelle: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Référence pièce</label>
                <input className="input-field min-h-[44px]" value={formData.pieceRef} onChange={e => setFormData({...formData, pieceRef: e.target.value})} placeholder="Ex: FAC-2025-001" />
              </div>

              {/* Lignes */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-300">Lignes d'écriture</label>
                  <button type="button" onClick={addLigne} className="text-sm text-pole-lightBlue hover:underline">+ Ajouter une ligne</button>
                </div>
                <div className="space-y-2">
                  {formData.lignes.map((ligne, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-pole-dark/50 p-3 rounded-xl border border-pole-border/50">
                      <div className="col-span-5">
                        <select className="input-field text-sm min-h-[44px]" value={ligne.compteId} onChange={e => updateLigne(idx, 'compteId', e.target.value)}>
                          <option value="">Sélectionner un compte</option>
                          {comptes.map(c => (
                            <option key={c.id} value={c.id}>{c.numero} - {c.libelle}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-2">
                        <input type="number" step="0.01" placeholder="Débit" className="input-field text-sm min-h-[44px]" value={ligne.debit} onChange={e => updateLigne(idx, 'debit', e.target.value)} />
                      </div>
                      <div className="col-span-2">
                        <input type="number" step="0.01" placeholder="Crédit" className="input-field text-sm min-h-[44px]" value={ligne.credit} onChange={e => updateLigne(idx, 'credit', e.target.value)} />
                      </div>
                      <div className="col-span-2">
                        <input placeholder="Libellé" className="input-field text-sm min-h-[44px]" value={ligne.libelle} onChange={e => updateLigne(idx, 'libelle', e.target.value)} />
                      </div>
                      <div className="col-span-1 text-right">
                        {formData.lignes.length > 1 && (
                          <button type="button" onClick={() => removeLigne(idx)} className="p-2 text-red-400 hover:text-red-300">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totaux */}
              <div className="flex justify-end">
                <div className="w-full sm:w-96 space-y-2 bg-pole-dark/50 p-4 rounded-xl border border-pole-border/50">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Total Débit :</span>
                    <span className="font-bold text-green-400">{formatPrice(formData.lignes.reduce((s, l) => s + parseFloat(l.debit || '0'), 0))}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Total Crédit :</span>
                    <span className="font-bold text-red-400">{formatPrice(formData.lignes.reduce((s, l) => s + parseFloat(l.credit || '0'), 0))}</span>
                  </div>
                  {Math.abs(formData.lignes.reduce((s, l) => s + parseFloat(l.debit || '0'), 0) - formData.lignes.reduce((s, l) => s + parseFloat(l.credit || '0'), 0)) > 0.01 && (
                    <div className="text-xs text-red-400 text-center pt-2 border-t border-pole-border">
                      ⚠️ Écriture non équilibrée
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-pole-border">
                <button type="button" onClick={() => { setShowForm(false); setEditingEcriture(null); }} className="btn-secondary flex-1 min-h-[44px]">Annuler</button>
                <button type="submit" className="btn-primary flex-1 min-h-[44px]">
                  {editingEcriture ? 'Enregistrer les modifications' : 'Créer l\'écriture'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}