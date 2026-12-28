'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle, Clock, XCircle, Loader2, User, Calendar } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import SignaturePad from '@/components/SignaturePad';

interface StepData {
  id: string;
  orderIndex: number;
  posteLabel: string;
  statut: 'ATTENTE' | 'SIGNE' | 'REJETE';
  signatureImage?: string | null;
  signedByNom?: string;
  signedByPoste?: string;
  signedAt?: string;
}

interface WorkflowData {
  id: string;
  statut: string;
  steps: StepData[];
}

export default function DocumentValidationPanel({ documentId, documentType }: { documentId: string, documentType: string }) {
  const { secureFetch } = useApi();
  const { user } = useAuth();
  
  const [workflow, setWorkflow] = useState<WorkflowData | null>(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [currentSignature, setCurrentSignature] = useState<string | null>(null);

  useEffect(() => {
    fetchWorkflow();
  }, [documentId]);

  const fetchWorkflow = async () => {
    try {
      const res = await secureFetch(`/api/workflows/${documentType}/${documentId}`);
      if (res.ok) {
        const data = await res.json();
        setWorkflow(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async () => {
    if (!workflow || !currentSignature) {
      return toast.error('Veuillez d\'abord dessiner votre signature.');
    }
    
    const currentStep = workflow.steps.find(s => s.statut === 'ATTENTE');
    if (!currentStep) return;

    setSigning(true);
    const loadingToast = toast.loading('Enregistrement de votre validation...');

    try {
      const res = await secureFetch(`/api/workflows/steps/${currentStep.id}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signatureImage: currentSignature })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Échec de la validation');
      }
      
      toast.success('Document validé avec succès !', { id: loadingToast });
      setCurrentSignature(null);
      await fetchWorkflow();
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de la validation', { id: loadingToast });
    } finally {
      setSigning(false);
    }
  };

  if (loading) return <div className="p-4 text-center opacity-50"><Loader2 className="animate-spin mx-auto"/></div>;
  if (!workflow) return <div className="p-4 text-sm text-gray-500 italic">Aucun processus de validation actif pour ce document.</div>;

  const currentStepIndex = workflow.steps.findIndex(s => s.statut === 'ATTENTE');
  const isMyTurn = currentStepIndex !== -1 && (
    (workflow.steps[currentStepIndex] as any).userIdRequired === user?.id || 
    (workflow.steps[currentStepIndex] as any).roleRequired === user?.role ||
    (workflow.steps[currentStepIndex] as any).roleRequired === (user as any)?.poste
  );

  return (
    <div className="widget-card p-5 border-l-4 border-brand-500">
      <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
        <CheckCircle className="w-5 h-5 text-green-500" />
        Processus de Validation du Document
      </h3>

      {/* LISTE DES VALIDATIONS */}
      <div className="space-y-3 mb-6">
        {workflow.steps.map((step, idx) => {
          const isDone = step.statut === 'SIGNE';
          const isPending = step.statut === 'ATTENTE';
          
          return (
            <div key={step.id} className={`p-4 rounded-lg border-2 ${
              isDone ? 'bg-green-50 border-green-300 dark:bg-green-900/20 dark:border-green-700' : 
              isPending ? 'bg-yellow-50 border-yellow-300 dark:bg-yellow-900/20 dark:border-yellow-700' : 
              'bg-gray-50 border-gray-200 dark:bg-gray-800 dark:border-gray-700'
            }`}>
              <div className="flex items-start gap-3">
                {/* Icône de statut */}
                <div className="mt-1 flex-shrink-0">
                  {isDone ? (
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  ) : isPending ? (
                    <Clock className="w-6 h-6 text-yellow-600 animate-pulse" />
                  ) : (
                    <XCircle className="w-6 h-6 text-gray-400" />
                  )}
                </div>
                
                {/* Contenu */}
                <div className="flex-1">
                  <p className="text-sm font-bold text-gray-900 dark:text-white mb-1">
                    {step.posteLabel}
                  </p>
                  
                  {isDone && (
                    <div className="mt-2 space-y-2">
                      {/* Signature image */}
                      {step.signatureImage && (
                        <div className="inline-block bg-white dark:bg-gray-900 p-2 rounded border border-gray-200 dark:border-gray-700">
                          <img src={step.signatureImage} alt="Signature" className="h-12 object-contain" />
                        </div>
                      )}
                      
                      {/* Infos du signataire */}
                      <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          <span className="font-semibold">{step.signedByNom}</span>
                          {step.signedByPoste && <span className="italic">({step.signedByPoste})</span>}
                        </div>
                        {step.signedAt && (
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>Validé le {new Date(step.signedAt).toLocaleDateString('fr-FR')} à {new Date(step.signedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {isPending && isMyTurn && (
                    <p className="text-xs text-brand-600 dark:text-brand-400 font-medium mt-1">
                      👉 C'est à votre tour de valider ce document
                    </p>
                  )}
                  
                  {isPending && !isMyTurn && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      En attente de validation
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ZONE DE SIGNATURE */}
      {isMyTurn && workflow.statut !== 'COMPLETE' && (
        <div className="border-t-2 border-gray-200 dark:border-gray-700 pt-4">
          <label className="block text-sm font-semibold mb-3 text-gray-900 dark:text-white">
            ✍️ Dessinez votre signature ci-dessous pour valider :
          </label>
          
          <SignaturePad 
            onSignatureChange={setCurrentSignature}
            disabled={signing}
          />
          
          <div className="flex justify-end items-center mt-4">
            <button 
              onClick={handleSign}
              disabled={signing || !currentSignature}
              className={`btn-primary flex items-center gap-2 px-6 py-2 text-sm font-semibold ${(!currentSignature || signing) ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {signing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              {signing ? 'Validation en cours...' : 'Valider le document'}
            </button>
          </div>
        </div>
      )}
      
      {!isMyTurn && workflow.statut !== 'COMPLETE' && (
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-lg text-sm font-medium text-center border border-blue-200 dark:border-blue-800">
          ⏳ Ce document est en cours de validation par un autre responsable
        </div>
      )}

      {workflow.statut === 'COMPLETE' && (
        <div className="mt-4 p-3 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg text-sm font-semibold text-center border border-green-300 dark:border-green-700">
          ✅ Ce document a été entièrement validé par tous les responsables
        </div>
      )}
    </div>
  );
}
