'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { X, Plus, Trash2, ShieldCheck, User, Users } from 'lucide-react';
import { useApi } from '@/hooks/useApi';

interface StepConfig {
  orderIndex: number;
  posteLabel: string;
  roleRequired: string;
  userIdRequired: string;
}

export default function InitWorkflowModal({ 
  isOpen, 
  onClose, 
  documentId, 
  documentType 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  documentId: string; 
  documentType: string;
}) {
  const { secureFetch } = useApi();
  
  const [availableRoles, setAvailableRoles] = useState<string[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  
  const [steps, setSteps] = useState<StepConfig[]>([
    { orderIndex: 0, posteLabel: '', roleRequired: '', userIdRequired: '' }
  ]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchMetadata();
    }
  }, [isOpen]);

  const fetchMetadata = async () => {
    setLoadingData(true);
    try {
      // 1. Récupérer les rôles uniques disponibles
      const resRoles = await secureFetch('/api/roles/list');
      if (resRoles.ok) {
        const data = await resRoles.json();
        setAvailableRoles(data || []);
      }

      // 2. ✅ CORRIGÉ : Appel à /api/utilisateurs (votre route réelle)
      // On récupère tous les utilisateurs actifs pour la liste déroulante
      const resEmps = await secureFetch('/api/utilisateurs?active=true'); 
      if (resEmps.ok) {
        const data = await resEmps.json();
        // Filtrer pour ne garder que ceux qui ont un nom complet et sont actifs
        const activeUsers = Array.isArray(data) 
          ? data.filter(u => u.nomComplet && u.estActif !== false) 
          : [];
        setEmployees(activeUsers);
      } else {
        console.warn('Impossible de charger les employés depuis /api/utilisateurs');
      }
    } catch (error) {
      console.error('Erreur chargement metadata:', error);
      toast.error('Impossible de charger la liste des rôles/employés.');
    } finally {
      setLoadingData(false);
    }
  };

  const addStep = () => {
    setSteps([...steps, { 
      orderIndex: steps.length, 
      posteLabel: '', 
      roleRequired: '', 
      userIdRequired: '' 
    }]);
  };

  const removeStep = (index: number) => {
    if (steps.length <= 1) return;
    const newSteps = steps.filter((_, i) => i !== index);
    setSteps(newSteps.map((s, i) => ({ ...s, orderIndex: i })));
  };

  const updateStep = (index: number, field: keyof StepConfig, value: string) => {
    const newSteps = [...steps];
    (newSteps[index] as any)[field] = value;
    
    // Logique exclusive : Si on choisit un rôle, on vide l'utilisateur spécifique et vice versa
    if (field === 'roleRequired' && value) {
      newSteps[index].userIdRequired = '';
    } else if (field === 'userIdRequired' && value) {
      newSteps[index].roleRequired = '';
    }
    
    setSteps(newSteps);
  };

  const handleSave = async () => {
    for (let step of steps) {
      if (!step.posteLabel.trim()) {
        return toast.error(`Étape ${step.orderIndex + 1} : Le libellé est requis.`);
      }
      if (!step.roleRequired && !step.userIdRequired) {
        return toast.error(`Étape ${step.orderIndex + 1} : Veuillez sélectionner un Rôle OU un Employé spécifique.`);
      }
    }

    setSaving(true);
    try {
      const res = await secureFetch('/api/workflows/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentType,
          documentId,
          steps: steps.map(s => ({
            orderIndex: s.orderIndex,
            posteLabel: s.posteLabel,
            roleRequired: s.roleRequired || null,
            userIdRequired: s.userIdRequired || null
          }))
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur serveur');
      }
      
      toast.success('Workflow de validation activé !');
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Échec de la configuration');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  // Classes utilitaires pour garantir la lisibilité en Dark/Light Mode
  const inputClass = "w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-brand-500 outline-none transition-colors";
  const selectOptionClass = "bg-white dark:bg-gray-800 text-gray-900 dark:text-white";

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="widget-card w-full max-w-3xl p-6 max-h-[90vh] overflow-y-auto shadow-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700">
        
        {/* HEADER */}
        <div className="flex justify-between items-center mb-6 border-b pb-4 border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-bold flex items-center gap-2 text-gray-900 dark:text-white">
            <ShieldCheck className="w-6 h-6 text-brand-600" />
            Configurer la Chaîne de Validation
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors text-gray-500 dark:text-gray-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-300 mb-6 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800">
          💡 <strong>Conseil :</strong> Pour chaque étape, choisissez soit un <strong>Rôle</strong> (n'importe qui ayant ce poste peut signer), soit un <strong>Employé spécifique</strong>.
        </p>

        {loadingData && (
          <div className="py-10 text-center text-gray-500 animate-pulse">Chargement des employés et rôles...</div>
        )}

        {!loadingData && (
          <div className="space-y-4 mb-6">
            {steps.map((step, idx) => (
              <div key={idx} className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 bg-gray-50 dark:bg-gray-800/50 relative shadow-sm">
                
                <div className="absolute -top-3 left-4 bg-brand-600 text-white text-xs font-bold px-2 py-1 rounded-md shadow-sm">
                  Étape {idx + 1}
                </div>

                {steps.length > 1 && (
                  <button 
                    onClick={() => removeStep(idx)} 
                    className="absolute top-2 right-2 text-red-400 hover:text-red-600 p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    title="Supprimer cette étape"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* 1. LIBELLÉ SUR DOCUMENT */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1">
                      Libellé affiché sur le PDF
                    </label>
                    <input 
                      type="text" 
                      placeholder="Ex: Directeur Général..."
                      className={inputClass}
                      value={step.posteLabel}
                      onChange={(e) => updateStep(idx, 'posteLabel', e.target.value)}
                    />
                  </div>

                  {/* 2. SÉLECTION PAR RÔLE */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                      <Users className="w-3 h-3" /> Par Rôle / Poste
                    </label>
                    <select 
                      className={`${inputClass} ${step.userIdRequired ? 'opacity-50 cursor-not-allowed' : ''}`}
                      value={step.roleRequired}
                      onChange={(e) => updateStep(idx, 'roleRequired', e.target.value)}
                      disabled={!!step.userIdRequired}
                    >
                      <option value="" className={selectOptionClass}>-- Choisir un rôle --</option>
                      {availableRoles.map(role => (
                        <option key={role} value={role} className={selectOptionClass}>
                          {role.replace(/_/g, ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                    {step.userIdRequired && (
                      <p className="text-[10px] text-orange-500 mt-1 italic">Désactivé car un employé spécifique est choisi.</p>
                    )}
                  </div>

                  {/* 3. SÉLECTION PAR EMPLOYÉ */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                      <User className="w-3 h-3" /> Ou Par Employé Précis
                    </label>
                    <select 
                      className={`${inputClass} ${step.roleRequired ? 'opacity-50 cursor-not-allowed' : ''}`}
                      value={step.userIdRequired}
                      onChange={(e) => updateStep(idx, 'userIdRequired', e.target.value)}
                      disabled={!!step.roleRequired}
                    >
                      <option value="" className={selectOptionClass}>-- Choisir un employé --</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id} className={selectOptionClass}>
                          {emp.nomComplet} ({emp.poste || emp.role})
                        </option>
                      ))}
                    </select>
                    {step.roleRequired && (
                      <p className="text-[10px] text-orange-500 mt-1 italic">Désactivé car un rôle est choisi.</p>
                    )}
                  </div>

                </div>
              </div>
            ))}
          </div>
        )}

        {/* FOOTER ACTIONS */}
        <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700">
          <button 
            onClick={addStep} 
            disabled={loadingData}
            className="btn-secondary flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <Plus className="w-4 h-4" /> Ajouter une étape
          </button>
          
          <div className="flex gap-3">
            <button onClick={onClose} className="btn-secondary px-4 py-2 text-sm">Annuler</button>
            <button 
              onClick={handleSave} 
              disabled={saving || loadingData}
              className="btn-primary px-6 py-2 text-sm flex items-center gap-2 shadow-md"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Sauvegarde...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" /> Activer la Validation
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
