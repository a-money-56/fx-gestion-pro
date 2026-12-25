'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { 
  FileText, FileSpreadsheet, ShoppingCart, Wallet, Award, Calculator, 
  RotateCcw, BarChart3, Plus, Pencil, Trash2, ToggleLeft, ToggleRight, 
  Loader2, X, ShieldCheck, Settings2, Hash
} from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

// Mapping icône -> composant Lucide
const ICON_MAP: Record<string, any> = {
  FileText, FileSpreadsheet, ShoppingCart, Wallet, Award, 
  Calculator, RotateCcw, BarChart3, ShieldCheck, Settings2
};

const AVAILABLE_ICONS = Object.keys(ICON_MAP);

interface DocumentType {
  id: string;
  code: string;
  nom: string;
  description?: string | null;
  icone: string;
  workflowEnabled: boolean;
  defaultSteps?: string | null;
  prefixeNumero: string;
  estActif: boolean;
}

interface StepConfig {
  posteLabel: string;
  roleRequired: string;
}

export default function DocumentsPage() {
  const { secureFetch, isInitialized } = useApi();
  const { isAdmin, isInitialized: authInit } = useAuth();
  const router = useRouter();

  const [types, setTypes] = useState<DocumentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingType, setEditingType] = useState<DocumentType | null>(null);
  const [availableRoles, setAvailableRoles] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    code: '',
    nom: '',
    description: '',
    icone: 'FileText',
    workflowEnabled: false,
    prefixeNumero: '',
    defaultSteps: [] as StepConfig[]
  });

  // Redirection si non admin
  useEffect(() => {
    if (isInitialized && authInit && !isAdmin) {
      router.replace('/dashboard');
    }
  }, [isInitialized, authInit, isAdmin, router]);

  useEffect(() => {
    if (isInitialized && isAdmin) {
      fetchTypes();
      fetchRoles();
    }
  }, [isInitialized, isAdmin]);

  const fetchTypes = async () => {
    try {
      const res = await secureFetch('/api/document-types');
      if (res.ok) {
        const data = await res.json();
        setTypes(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      toast.error('Erreur chargement des types');
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const res = await secureFetch('/api/roles/list');
      if (res.ok) {
        const data = await res.json();
        setAvailableRoles(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.warn('Impossible de charger les rôles');
    }
  };

  const openCreateForm = () => {
    setEditingType(null);
    setFormData({
      code: '',
      nom: '',
      description: '',
      icone: 'FileText',
      workflowEnabled: false,
      prefixeNumero: '',
      defaultSteps: []
    });
    setShowForm(true);
  };

  const openEditForm = (type: DocumentType) => {
    setEditingType(type);
    let steps: StepConfig[] = [];
    try {
      if (type.defaultSteps) steps = JSON.parse(type.defaultSteps);
    } catch {}
    setFormData({
      code: type.code,
      nom: type.nom,
      description: type.description || '',
      icone: type.icone || 'FileText',
      workflowEnabled: type.workflowEnabled,
      prefixeNumero: type.prefixeNumero || '',
      defaultSteps: steps
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code.trim() || !formData.nom.trim()) {
      return toast.error('Le code et le nom sont obligatoires');
    }

    try {
      const url = editingType ? '/api/document-types' : '/api/document-types';
      const method = editingType ? 'PUT' : 'POST';
      const payload = editingType 
        ? { id: editingType.id, ...formData }
        : formData;

      const res = await secureFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur serveur');
      }

      toast.success(editingType ? 'Type mis à jour' : 'Type créé');
      setShowForm(false);
      fetchTypes();
    } catch (err: any) {
      toast.error(err.message || 'Erreur sauvegarde');
    }
  };

  const toggleWorkflow = async (type: DocumentType) => {
    try {
      const res = await secureFetch('/api/document-types', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: type.id,
          nom: type.nom,
          description: type.description,
          icone: type.icone,
          workflowEnabled: !type.workflowEnabled,
          defaultSteps: type.defaultSteps,
          prefixeNumero: type.prefixeNumero
        })
      });
      if (res.ok) {
        toast.success(`Workflow ${!type.workflowEnabled ? 'activé' : 'désactivé'} pour ${type.nom}`);
        fetchTypes();
      }
    } catch {
      toast.error('Erreur mise à jour');
    }
  };

  const deleteType = async (type: DocumentType) => {
    if (!confirm(`Supprimer le type "${type.nom}" ? Cette action est irréversible.`)) return;
    try {
      const res = await secureFetch(`/api/document-types?id=${type.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Type supprimé');
        fetchTypes();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Suppression impossible');
      }
    } catch {
      toast.error('Erreur suppression');
    }
  };

  const addStep = () => {
    setFormData({
      ...formData,
      defaultSteps: [...formData.defaultSteps, { posteLabel: '', roleRequired: '' }]
    });
  };

  const removeStep = (index: number) => {
    setFormData({
      ...formData,
      defaultSteps: formData.defaultSteps.filter((_, i) => i !== index)
    });
  };

  const updateStep = (index: number, field: keyof StepConfig, value: string) => {
    const newSteps = [...formData.defaultSteps];
    newSteps[index][field] = value;
    setFormData({ ...formData, defaultSteps: newSteps });
  };

  const getIcon = (iconName: string) => {
    const Icon = ICON_MAP[iconName] || FileText;
    return <Icon className="w-5 h-5" />;
  };

  if (!isInitialized || !isAdmin) {
    return <div className="p-10 text-center"><Loader2 className="animate-spin mx-auto" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <FileText className="w-7 h-7 text-brand-600" />
            Types de Documents
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Configurez tous les types de documents de votre entreprise et leurs workflows de validation.
          </p>
        </div>
        <button onClick={openCreateForm} className="btn-primary flex items-center gap-2 min-h-[44px]">
          <Plus className="w-4 h-4" /> Nouveau type
        </button>
      </div>

      {/* INFO BOX */}
      <div className="widget-card p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          💡 <strong>Centralisez ici</strong> la configuration commune à tous vos documents (Proformas, Bons de commande, Fiches de paie, Attestations, etc.). 
          Chaque type conserve ses spécificités (préfixe de numérotation, workflow, icône).
        </p>
      </div>

      {/* LISTE DES TYPES */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full p-10 text-center"><Loader2 className="animate-spin mx-auto" /></div>
        ) : types.length === 0 ? (
          <div className="col-span-full p-10 text-center text-gray-500">
            Aucun type de document. Cliquez sur "Nouveau type" pour commencer.
          </div>
        ) : (
          types.map((type) => {
            const Icon = ICON_MAP[type.icone] || FileText;
            const stepsCount = type.defaultSteps ? JSON.parse(type.defaultSteps || '[]').length : 0;
            
            return (
              <div 
                key={type.id} 
                className={`widget-card p-5 transition-all hover:shadow-lg ${!type.estActif ? 'opacity-50' : ''}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleWorkflow(type)}
                      className={`p-1.5 rounded-lg transition-colors ${
                        type.workflowEnabled 
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                          : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                      }`}
                      title={type.workflowEnabled ? 'Désactiver le workflow' : 'Activer le workflow'}
                    >
                      {type.workflowEnabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                    </button>
                    <button
                      onClick={() => openEditForm(type)}
                      className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400"
                      title="Modifier"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteType(type)}
                      className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-gray-900 dark:text-white mb-1">{type.nom}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">
                  {type.description || 'Aucune description'}
                </p>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <Hash className="w-3 h-3" />
                    <span className="font-mono font-semibold">{type.code}</span>
                    {type.prefixeNumero && (
                      <span className="text-gray-400">• Préfixe: <span className="font-mono">{type.prefixeNumero}</span></span>
                    )}
                  </div>
                  
                  <div className={`flex items-center gap-2 ${type.workflowEnabled ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
                    <ShieldCheck className="w-3 h-3" />
                    <span>
                      {type.workflowEnabled 
                        ? `Workflow activé (${stepsCount} étape${stepsCount > 1 ? 's' : ''})` 
                        : 'Workflow désactivé'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MODAL FORMULAIRE */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="widget-card w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-3 border-b">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {editingType ? 'Modifier le type' : 'Nouveau type de document'}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Code unique *</label>
                  <input
                    required
                    disabled={!!editingType}
                    className="input-field w-full min-h-[44px] font-mono uppercase"
                    placeholder="ex: PROFORMA"
                    value={formData.code}
                    onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  />
                  <p className="text-xs text-gray-500 mt-1">Identifiant technique (ex: PROFORMA, BON_COMMANDE)</p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Nom affiché *</label>
                  <input
                    required
                    className="input-field w-full min-h-[44px]"
                    placeholder="ex: Proforma"
                    value={formData.nom}
                    onChange={e => setFormData({ ...formData, nom: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Préfixe de numérotation</label>
                  <input
                    className="input-field w-full min-h-[44px] font-mono"
                    placeholder="ex: PRO-"
                    value={formData.prefixeNumero}
                    onChange={e => setFormData({ ...formData, prefixeNumero: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Icône</label>
                  <select
                    className="input-field w-full min-h-[44px]"
                    value={formData.icone}
                    onChange={e => setFormData({ ...formData, icone: e.target.value })}
                  >
                    {AVAILABLE_ICONS.map(icon => (
                      <option key={icon} value={icon}>{icon}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  rows={2}
                  className="input-field w-full resize-none"
                  placeholder="Description du type de document..."
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              {/* WORKFLOW TOGGLE */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <label className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                      <ShieldCheck className="w-5 h-5 text-brand-600" />
                      Activer le workflow de validation
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      Si activé, les documents de ce type devront être signés selon les étapes définies.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, workflowEnabled: !formData.workflowEnabled })}
                    className={`p-2 rounded-lg ${
                      formData.workflowEnabled 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                        : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                    }`}
                  >
                    {formData.workflowEnabled ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
                  </button>
                </div>

                {/* ÉTAPES PAR DÉFAUT */}
                {formData.workflowEnabled && (
                  <div className="mt-4 space-y-3 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg">
                    <div className="flex justify-between items-center">
                      <p className="text-sm font-semibold">Étapes de validation par défaut</p>
                      <button
                        type="button"
                        onClick={addStep}
                        className="text-xs text-brand-600 hover:underline flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Ajouter une étape
                      </button>
                    </div>

                    {formData.defaultSteps.length === 0 && (
                      <p className="text-xs text-gray-500 italic text-center py-2">
                        Aucune étape. Cliquez sur "Ajouter une étape".
                      </p>
                    )}

                    {formData.defaultSteps.map((step, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <span className="col-span-1 text-xs font-bold text-brand-600">{idx + 1}.</span>
                        <input
                          placeholder="Libellé (ex: DG)"
                          className="input-field col-span-5 min-h-[40px] text-sm"
                          value={step.posteLabel}
                          onChange={e => updateStep(idx, 'posteLabel', e.target.value)}
                        />
                        <select
                          className="input-field col-span-5 min-h-[40px] text-sm"
                          value={step.roleRequired}
                          onChange={e => updateStep(idx, 'roleRequired', e.target.value)}
                        >
                          <option value="">-- Rôle requis --</option>
                          {availableRoles.map(role => (
                            <option key={role} value={role}>{role}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => removeStep(idx)}
                          className="col-span-1 p-2 text-red-500 hover:bg-red-50 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary min-h-[44px]">
                  Annuler
                </button>
                <button type="submit" className="btn-primary min-h-[44px]">
                  {editingType ? 'Enregistrer' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}