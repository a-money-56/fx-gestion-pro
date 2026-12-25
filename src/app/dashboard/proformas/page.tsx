'use client';

import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Loader2, FileText, Package, Download, GitBranch, CheckCircle, FileCheck, RefreshCw } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { ProformaTemplate } from '@/components/ProformaTemplate';
import InitWorkflowModal from '@/components/modals/InitWorkflowModal';
import DocumentValidationPanel from '@/components/DocumentValidationPanel';

interface Client { id: string; nom: string; }
interface Article { id: string; nom: string; prixVente: number; suiviStock?: boolean; }

export default function ProformasPage() {
  const { secureFetch, isInitialized } = useApi();
  const { isAdmin } = useAuth();

  const [proformas, setProformas] = useState<any[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const pdfRef = useRef<HTMLDivElement>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [proformaToPrint, setProformaToPrint] = useState<any>(null);
  const [tempSignatures, setTempSignatures] = useState<any[]>([]);

  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [selectedProformaForWorkflow, setSelectedProformaForWorkflow] = useState<any>(null);

  const [showValidationPanel, setShowValidationPanel] = useState(false);
  const [selectedProformaForValidation, setSelectedProformaForValidation] = useState<any>(null);

  const [entrepriseData, setEntrepriseData] = useState({
    nom: 'Pole General SARL',
    adresse: 'Akwa rue castelnau', ville: 'Douala', pays: 'Cameroun',
    email: 'polegeneralsarl@gmail.com', telephone: '656653038 / 682835427',
    nui: '', rc: '', ice: '', siteWeb: '', ecommerceUrl: '', autresSites: '', servicesDesc: '',
    headerColor: '#1e40af',
    logoPath: null as string | null,
    headerImagePath: null as string | null,
    cachetPath: null as string | null,
  });

  const [formData, setFormData] = useState({
    clientNom: '', clientId: '',
    dateProforma: new Date().toISOString().split('T')[0],
    dateValidite: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // +30 jours
    notes: '',
    lignes: [{ designation: '', quantite: 1, prixUnitaire: 0, tauxTva: 19.25 }] as any[],
  });

  useEffect(() => {
    if (isInitialized) {
      fetchData();
      fetchEntrepriseInfo();
    }
  }, [isInitialized]);

  const fetchEntrepriseInfo = async () => {
    try {
      const res = await secureFetch('/api/entreprise/settings');
      if (!res.ok) return;
      const json = await res.json();
      setEntrepriseData(prev => ({
        ...prev,
        nom: json.nom || prev.nom,
        adresse: json.adresse || prev.adresse,
        ville: json.ville || prev.ville,
        pays: json.pays || prev.pays,
        email: json.email || prev.email,
        telephone: json.telephone || prev.telephone,
        nui: json.nui || prev.nui,
        rc: json.rc || prev.rc,
        ice: json.ice || prev.ice,
        siteWeb: json.siteWeb || prev.siteWeb,
        ecommerceUrl: json.ecommerceUrl || prev.ecommerceUrl,
        autresSites: json.autresSites || prev.autresSites,
        servicesDesc: json.servicesDesc || prev.servicesDesc,
        headerColor: json.headerColor || prev.headerColor,
        logoPath: json.logoPath || prev.logoPath,
        headerImagePath: json.headerImagePath || prev.headerImagePath,
        cachetPath: json.cachetPath || prev.cachetPath,
      }));
    } catch (e) {
      console.warn('Erreur chargement infos entreprise:', e);
    }
  };

  const fetchData = async () => {
    try {
      const [proRes, cliRes, artRes] = await Promise.all([
        secureFetch('/api/proformas'),
        secureFetch('/api/clients'),
        secureFetch('/api/articles')
      ]);
      const proData = await proRes.json();
      const cliData = await cliRes.json();
      const artData = await artRes.json();

      setProformas(Array.isArray(proData) ? proData : []);
      setClients(Array.isArray(cliData) ? cliData : []);
      setArticles(Array.isArray(artData) ? artData : []);
    } catch (error: any) {
      if (error.message !== 'Session expirée') toast.error('Erreur chargement des données');
      setProformas([]); setClients([]); setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async (proforma: any) => {
    setGeneratingPdf(true);
    try {
      // Récupérer le workflow
      let signaturesList: any[] = [];
      try {
        const resWf = await secureFetch(`/api/workflows/PROFORMA/${proforma.id}`);
        if (resWf.ok) {
          const wfData = await resWf.json();
          if (wfData?.steps) {
            const signedSteps = wfData.steps.filter((s: any) => s.statut === 'SIGNE' && s.signatureImage);
            signaturesList = signedSteps.map((s: any) => ({
              nomEmploye: s.signedByNom || 'Signataire',
              poste: s.signedByPoste || s.posteLabel,
              signatureImageBase64: s.signatureImage,
              dateSignature: s.signedAt ? new Date(s.signedAt).toISOString() : undefined
            }));
          }
        }
      } catch (e) {
        console.warn('Pas de workflow', e);
      }

      setTempSignatures(signaturesList);
      setProformaToPrint(proforma);
      await new Promise(resolve => setTimeout(resolve, 500));

      if (!pdfRef.current) {
        toast.error('Template introuvable');
        return;
      }

      const canvas = await html2canvas(pdfRef.current, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
      const imgData = canvas.toDataURL('image/png', 0.95);
      const pdf = new jsPDF('p', 'mm', 'a4');
      pdf.addImage(imgData, 'PNG', 0, 0, pdf.internal.pageSize.getWidth(), (canvas.height * pdf.internal.pageSize.getWidth()) / canvas.width);
      pdf.save(`Proforma-${proforma.numero}.pdf`);
      toast.success('Proforma PDF générée !');
    } catch (error: any) {
      toast.error(error.message || 'Erreur génération PDF');
    } finally {
      setGeneratingPdf(false);
      setProformaToPrint(null);
    }
  };

  const addLigne = () => setFormData({ ...formData, lignes: [...formData.lignes, { designation: '', quantite: 1, prixUnitaire: 0, tauxTva: 19.25 }] });
  const removeLigne = (index: number) => setFormData({ ...formData, lignes: formData.lignes.filter((_, i) => i !== index) });

  const updateLigne = (index: number, field: string, value: any) => {
    const newLignes = [...formData.lignes];
    newLignes[index][field] = value;
    if (field === 'designation') {
      const article = articles.find(a => a.nom.toLowerCase() === value.toLowerCase());
      if (article) newLignes[index].prixUnitaire = article.prixVente;
    }
    setFormData({ ...formData, lignes: newLignes });
  };

  const addToCatalog = async (nom: string, prixVente: number, suiviStock: boolean) => {
    try {
      const res = await secureFetch('/api/articles', {
        method: 'POST',
        body: JSON.stringify({
          reference: `ART-${Date.now().toString().slice(-6)}`,
          nom: nom.trim(),
          prixVente: parseFloat(prixVente.toString()),
          prixAchat: 0,
          quantiteStock: 0,
          seuilAlerte: 5,
          uniteMesure: 'unité',
          categorie: 'Divers',
          suiviStock
        })
      });
      if (!res.ok) throw new Error();
      const newArticle = await res.json();
      setArticles(prev => [...prev, newArticle]);
      toast.success(`"${nom}" ajouté au ${suiviStock ? 'stock' : 'catalogue'} !`);
    } catch { toast.error('Erreur lors de l\'ajout'); }
  };

  const calculateTotals = () => {
    let ht = 0, tva = 0;
    formData.lignes.forEach(l => {
      const ligneHt = l.quantite * l.prixUnitaire;
      ht += ligneHt;
      tva += ligneHt * (l.tauxTva / 100);
    });
    return { ht, tva, ttc: ht + tva };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientNom.trim()) return toast.error('Le nom du client est requis');
    if (formData.lignes.some(l => !l.designation || l.quantite <= 0)) return toast.error('Lignes incomplètes');
    try {
      let finalClientId = formData.clientId;
      if (!finalClientId) {
        const clientRes = await secureFetch('/api/clients', { method: 'POST', body: JSON.stringify({ nom: formData.clientNom }) });
        if (!clientRes.ok) throw new Error();
        finalClientId = (await clientRes.json()).id;
      }
      const res = await secureFetch('/api/proformas', {
        method: 'POST',
        body: JSON.stringify({
          clientId: finalClientId,
          dateProforma: formData.dateProforma,
          dateValidite: formData.dateValidite || null,
          lignes: formData.lignes,
          notes: formData.notes
        }),
      });
      if (!res.ok) throw new Error();
      toast.success('Proforma créée avec succès !');
      setShowForm(false);
      setFormData({
        clientNom: '', clientId: '',
        dateProforma: new Date().toISOString().split('T')[0],
        dateValidite: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        notes: '',
        lignes: [{ designation: '', quantite: 1, prixUnitaire: 0, tauxTva: 19.25 }]
      });
      fetchData();
    } catch (error: any) {
      if (error.message !== 'Session expirée') toast.error('Erreur création');
    }
  };

  const formatPrice = (p: number) => new Intl.NumberFormat('fr-FR').format(p) + ' FCFA';
  const totals = calculateTotals();

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold flex items-center gap-2">
            <FileCheck className="w-7 h-7 text-brand-600" />
            Proformas
          </h1>
          <p className="text-sm opacity-70">{Array.isArray(proformas) ? proformas.length : 0} proforma(s) émise(s)</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px]">
          <Plus className="w-5 h-5" /> Nouvelle Proforma
        </button>
      </div>

      {/* INFO BOX */}
      <div className="widget-card p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          💡 <strong>Proforma :</strong> Offre commerciale valable pour une durée déterminée. Une fois acceptée et signée, elle peut être convertie en facture.
        </p>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className="widget-card w-full max-w-4xl p-4 lg:p-6 my-4 sm:my-0 max-h-[95vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 lg:mb-6 sticky top-0 bg-surface dark:bg-dark-surface pb-2 border-b border-border dark:border-dark-border">
              <h3 className="text-lg lg:text-xl font-bold">Créer une Proforma</h3>
              <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded min-h-[44px] min-w-[44px] flex items-center justify-center">&times;</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="block text-sm font-medium mb-1 opacity-70">Client *</label>
                  <input list="clients-list" placeholder="Tapez un nom..." className="input-field min-h-[44px]" value={formData.clientNom} onChange={e => {
                    setFormData({ ...formData, clientNom: e.target.value });
                    const found = clients.find(c => c.nom.toLowerCase() === e.target.value.toLowerCase());
                    setFormData(prev => ({ ...prev, clientId: found ? found.id : '' }));
                  }} required />
                  <datalist id="clients-list">{clients.map(c => <option key={c.id} value={c.nom} />)}</datalist>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 opacity-70">Date *</label>
                  <input type="date" required className="input-field min-h-[44px]" value={formData.dateProforma} onChange={e => setFormData({ ...formData, dateProforma: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 opacity-70">Valable jusqu'au *</label>
                  <input type="date" required className="input-field min-h-[44px]" value={formData.dateValidite} onChange={e => setFormData({ ...formData, dateValidite: e.target.value })} />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium opacity-70">Articles / Services</label>
                  <button type="button" onClick={addLigne} className="text-sm text-brand-600 hover:underline font-medium">+ Ajouter</button>
                </div>
                <div className="space-y-2">
                  {formData.lignes.map((ligne, idx) => {
                    const isKnownArticle = articles.some(a => a.nom.toLowerCase() === ligne.designation.toLowerCase());
                    return (
                      <div key={idx} className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-start sm:items-center bg-gray-50 dark:bg-gray-800/50 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                        <div className="col-span-2 sm:col-span-5 flex flex-col gap-1">
                          <input list="articles-list" placeholder="Désignation..." className="input-field text-sm min-h-[44px]" value={ligne.designation} onChange={e => updateLigne(idx, 'designation', e.target.value)} />
                          {!isKnownArticle && ligne.designation.length > 3 && ligne.prixUnitaire > 0 && (
                            <div className="flex flex-wrap gap-2">
                              <button type="button" onClick={() => addToCatalog(ligne.designation, ligne.prixUnitaire, false)} className="text-[10px] bg-blue-100 dark:bg-blue-900/30 text-blue-700 border border-blue-200 dark:border-blue-800 px-2 py-1 rounded-lg flex items-center gap-1"><FileText className="w-3 h-3" /> Catalogue</button>
                              <button type="button" onClick={() => addToCatalog(ligne.designation, ligne.prixUnitaire, true)} className="text-[10px] bg-green-100 dark:bg-green-900/30 text-green-700 border border-green-200 dark:border-green-800 px-2 py-1 rounded-lg flex items-center gap-1"><Package className="w-3 h-3" /> Stock</button>
                            </div>
                          )}
                        </div>
                        <div className="col-span-1 sm:col-span-2"><input type="number" min="1" placeholder="Qté" className="input-field text-sm min-h-[44px]" value={ligne.quantite} onChange={e => updateLigne(idx, 'quantite', e.target.value)} /></div>
                        <div className="col-span-1 sm:col-span-2"><input type="number" min="0" step="0.01" placeholder="Prix U." className="input-field text-sm min-h-[44px]" value={ligne.prixUnitaire} onChange={e => updateLigne(idx, 'prixUnitaire', e.target.value)} /></div>
                        <div className="col-span-1 sm:col-span-1"><input type="number" min="0" step="0.01" placeholder="TVA %" className="input-field text-sm min-h-[44px]" value={ligne.tauxTva} onChange={e => updateLigne(idx, 'tauxTva', e.target.value)} /></div>
                        <div className="col-span-1 sm:col-span-1 text-right text-xs sm:text-sm font-bold py-2 sm:py-0">{formatPrice(ligne.quantite * ligne.prixUnitaire * (1 + ligne.tauxTva/100))}</div>
                        <div className="col-span-1 sm:col-span-1 text-right flex sm:block justify-end">
                          {formData.lignes.length > 1 && (<button type="button" onClick={() => removeLigne(idx)} className="text-red-600 hover:text-red-700 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center sm:inline-flex"><Trash2 className="w-4 h-4" /></button>)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 opacity-70">Notes / Conditions particulières</label>
                <textarea rows={2} className="input-field w-full resize-none" value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} placeholder="Ex: Livraison sous 7 jours, paiement à la commande..."></textarea>
              </div>

              <div className="flex justify-end">
                <div className="w-full sm:w-72 space-y-2 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="flex justify-between text-sm opacity-70"><span>Total HT</span><span>{formatPrice(totals.ht)}</span></div>
                  <div className="flex justify-between text-sm opacity-70"><span>TVA</span><span>{formatPrice(totals.tva)}</span></div>
                  <div className="flex justify-between text-lg font-bold border-t border-gray-200 dark:border-gray-700 pt-2 mt-2"><span>Total TTC</span><span className="text-brand-600">{formatPrice(totals.ttc)}</span></div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1 min-h-[44px]">Annuler</button>
                <button type="submit" className="btn-primary flex-1 min-h-[44px]">Créer la proforma</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="widget-card overflow-hidden">
        {loading ? <div className="p-12 text-center opacity-70">Chargement...</div> : !Array.isArray(proformas) || proformas.length === 0 ? <div className="p-12 text-center opacity-70">Aucune proforma.</div> : (
          <div className="overflow-x-auto -mx-4 lg:mx-0 px-4 lg:px-0">
            <table className="erp-table min-w-[800px] w-full">
              <thead>
                <tr><th className="w-[120px]">N°</th><th className="min-w-[150px]">Client</th><th className="hidden sm:table-cell w-[130px]">Date</th><th className="hidden md:table-cell w-[130px]">Valide jusqu'au</th><th className="w-[140px] text-right">Montant TTC</th><th className="w-[100px] text-center">Statut</th><th className="w-[180px] text-center">Actions</th></tr>
              </thead>
              <tbody>
                {proformas.map((p) => {
                  const isExpired = p.dateValidite && new Date(p.dateValidite) < new Date();
                  const statutBadge = p.statut === 'convertie' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                    p.statut === 'acceptee' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                    p.statut === 'refusee' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                    isExpired ? 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400' :
                    'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
                  const statutLabel = p.statut === 'convertie' ? 'Convertie' :
                    p.statut === 'acceptee' ? 'Acceptée' :
                    p.statut === 'refusee' ? 'Refusée' :
                    isExpired ? 'Expirée' : 'En cours';

                  return (
                    <tr key={p.id}>
                      <td className="font-mono text-brand-600 whitespace-nowrap py-3">{p.numero}</td>
                      <td className="font-medium truncate max-w-[200px] py-3" title={p.client?.nom}>{p.client?.nom}</td>
                      <td className="hidden sm:table-cell whitespace-nowrap py-3 opacity-70">{new Date(p.dateProforma).toLocaleDateString('fr-FR')}</td>
                      <td className="hidden md:table-cell whitespace-nowrap py-3 opacity-70">{p.dateValidite ? new Date(p.dateValidite).toLocaleDateString('fr-FR') : '-'}</td>
                      <td className="font-bold text-right whitespace-nowrap py-3">{formatPrice(p.totalTtc)}</td>
                      <td className="text-center py-3">
                        <span className={`text-[10px] lg:text-xs font-medium uppercase px-2 py-1 rounded border ${statutBadge}`}>{statutLabel}</span>
                      </td>
                      <td className="text-center py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => handleDownloadPdf(p)} disabled={generatingPdf} className="p-2 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-900/30 dark:text-brand-400 disabled:opacity-50" title="Télécharger PDF">
                            {generatingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                          </button>
                          {isAdmin && (
                            <button onClick={() => { setSelectedProformaForWorkflow(p); setShowWorkflowModal(true); }} className="p-2 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400" title="Configurer la validation">
                              <GitBranch className="w-4 h-4" />
                            </button>
                          )}
                          <button onClick={() => { setSelectedProformaForValidation(p); setShowValidationPanel(true); }} className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400" title="Voir / Signer">
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Composants cachés pour PDF */}
      {proformaToPrint && (
        <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
          <ProformaTemplate
            ref={pdfRef}
            data={{
              numero: proformaToPrint.numero,
              dateProforma: proformaToPrint.dateProforma,
              dateValidite: proformaToPrint.dateValidite,
              clientNom: proformaToPrint.client?.nom || 'Client',
              lignes: proformaToPrint.lignes || [],
              totalHt: proformaToPrint.totalHt,
              totalTva: proformaToPrint.totalTva,
              totalTtc: proformaToPrint.totalTtc,
              qrCodeDataUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`https://votre-app.com/proforma/${proformaToPrint.numero}`)}`,
              signatures: tempSignatures,
              cachetImageBase64: undefined,
              entreprise: entrepriseData
            }}
          />
        </div>
      )}

      {/* Modales */}
      {selectedProformaForWorkflow && (
        <InitWorkflowModal
          isOpen={showWorkflowModal}
          onClose={() => { setShowWorkflowModal(false); setSelectedProformaForWorkflow(null); }}
          documentId={selectedProformaForWorkflow.id}
          documentType="PROFORMA"
        />
      )}

      {selectedProformaForValidation && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="widget-card w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto relative">
            <button onClick={() => { setShowValidationPanel(false); setSelectedProformaForValidation(null); }} className="absolute top-4 right-4 text-gray-500 hover:text-gray-700">✕</button>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><FileCheck className="w-5 h-5 text-brand-600" /> Validation de la Proforma</h3>
            <DocumentValidationPanel documentId={selectedProformaForValidation.id} documentType="PROFORMA" />
            <div className="mt-6 pt-4 border-t text-right">
              <button onClick={() => { setShowValidationPanel(false); setSelectedProformaForValidation(null); }} className="btn-secondary px-4 py-2">Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}