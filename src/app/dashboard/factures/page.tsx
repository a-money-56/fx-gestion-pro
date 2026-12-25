'use client';

import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Loader2, FileText, Package, Download, ShieldCheck, GitBranch, CheckCircle } from 'lucide-react';
import { createWorker } from 'tesseract.js';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { FactureTemplate } from '@/components/FactureTemplate';
import { CertifiedInvoiceTemplate } from '@/components/CertifiedInvoiceTemplate';
import InitWorkflowModal from '@/components/modals/InitWorkflowModal';
import DocumentValidationPanel from '@/components/DocumentValidationPanel';

interface Client { id: string; nom: string; }
interface Article { id: string; nom: string; prixVente: number; suiviStock?: boolean; }

export default function FacturesPage() {
  const { secureFetch, isInitialized } = useApi();
  const { isAdmin } = useAuth();
  
  const [factures, setFactures] = useState<any[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [isScanning, setIsScanning] = useState(false);
  const [ocrRawText, setOcrRawText] = useState('');
  const [uploadedFilePath, setUploadedFilePath] = useState('');
  const [viewedImage, setViewedImage] = useState<string | null>(null);
  const [worker, setWorker] = useState<any>(null);

  const simplePdfRef = useRef<HTMLDivElement>(null);
  const certifiedPdfRef = useRef<HTMLDivElement>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [invoiceToPrint, setInvoiceToPrint] = useState<any>(null);
  const [pdfMode, setPdfMode] = useState<'simple' | 'certified'>('simple');
  const [tempSignatures, setTempSignatures] = useState<any[]>([]);

  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [selectedFactureForWorkflow, setSelectedFactureForWorkflow] = useState<any>(null);
  
  const [showValidationPanel, setShowValidationPanel] = useState(false);
  const [selectedFactureForValidation, setSelectedFactureForValidation] = useState<any>(null);

  const [entrepriseData, setEntrepriseData] = useState({
    nom: 'Pole General SARL',
    adresse: 'Akwa rue castelnau',
    ville: 'Douala',
    pays: 'Cameroun',
    email: 'polegeneralsarl@gmail.com',
    telephone: '656653038 / 682835427',
    nui: '', rc: '', ice: '', siteWeb: '', ecommerceUrl: '', autresSites: '', servicesDesc: '',
    headerColor: '#dc2626',
    logoPath: null as string | null,
    headerImagePath: null as string | null,
    cachetPath: null as string | null,
  });

  const [formData, setFormData] = useState({
    clientNom: '', clientId: '', dateFacture: new Date().toISOString().split('T')[0],
    dateEcheance: '', notes: '',
    lignes: [{ designation: '', quantite: 1, prixUnitaire: 0, tauxTva: 19.25 }] as any[],
  });

  useEffect(() => {
    const initWorker = async () => {
      try {
        const w = await createWorker('fra');
        setWorker(w);
      } catch (error) { console.error('Erreur préchargement OCR:', error); }
    };
    initWorker();
    return () => { if (worker) worker.terminate(); };
  }, []);

  useEffect(() => {
    if (isInitialized) {
      fetchData();
      fetchEntrepriseInfo();
    }
  }, [isInitialized]);

  const fetchEntrepriseInfo = async () => {
    try {
      const res = await secureFetch('/api/entreprise/settings'); 
      if (!res.ok) throw new Error('Erreur réseau');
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
      console.warn('Impossible de charger les infos entreprise:', e);
    }
  };

  const fetchData = async () => {
    try {
      const [factRes, cliRes, artRes] = await Promise.all([
        secureFetch('/api/factures'),
        secureFetch('/api/clients'),
        secureFetch('/api/articles')
      ]);
      const factData = await factRes.json();
      const cliData = await cliRes.json();
      const artData = await artRes.json();

      setFactures(Array.isArray(factData) ? factData : []);
      setClients(Array.isArray(cliData) ? cliData : []);
      setArticles(Array.isArray(artData) ? artData : []);
    } catch (error: any) {
      if (error.message !== 'Session expirée') toast.error('Erreur chargement des données');
      setFactures([]); setClients([]); setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async (facture: any) => {
    setPdfMode('simple');
    setInvoiceToPrint(facture);
    setGeneratingPdf(true);
    setTimeout(async () => {
      if (!simplePdfRef.current) { setGeneratingPdf(false); return; }
      try {
        const canvas = await html2canvas(simplePdfRef.current, { scale: 1.5, useCORS: true, backgroundColor: '#ffffff', logging: false });
        const imgData = canvas.toDataURL('image/png', 0.8);
        const pdf = new jsPDF('p', 'mm', 'a4');
        pdf.addImage(imgData, 'PNG', 0, 0, pdf.internal.pageSize.getWidth(), (canvas.height * pdf.internal.pageSize.getWidth()) / canvas.width);
        pdf.save(`Facture-${facture.numero}.pdf`);
        toast.success('PDF Standard généré !');
      } catch (error) {
        console.error('Erreur PDF Standard:', error);
        toast.error('Erreur lors de la génération du PDF standard');
      } finally {
        setGeneratingPdf(false);
        setInvoiceToPrint(null);
      }
    }, 100);
  };

  const handleDownloadCertifiedPdf = async (facture: any) => {
    setGeneratingPdf(true);
    try {
      // 1. Charger les infos entreprise fraîches
      const resEnt = await secureFetch('/api/entreprise/settings'); 
      if (!resEnt.ok) throw new Error('Erreur chargement entreprise');
      const freshEntrepriseData = await resEnt.json();
      
      setEntrepriseData(prev => ({
        ...prev,
        nom: freshEntrepriseData.nom || prev.nom,
        adresse: freshEntrepriseData.adresse || prev.adresse,
        ville: freshEntrepriseData.ville || prev.ville,
        pays: freshEntrepriseData.pays || prev.pays,
        email: freshEntrepriseData.email || prev.email,
        telephone: freshEntrepriseData.telephone || prev.telephone,
        nui: freshEntrepriseData.nui || prev.nui,
        rc: freshEntrepriseData.rc || prev.rc,
        ice: freshEntrepriseData.ice || prev.ice,
        siteWeb: freshEntrepriseData.siteWeb || prev.siteWeb,
        ecommerceUrl: freshEntrepriseData.ecommerceUrl || prev.ecommerceUrl,
        autresSites: freshEntrepriseData.autresSites || prev.autresSites,
        servicesDesc: freshEntrepriseData.servicesDesc || prev.servicesDesc,
        headerColor: freshEntrepriseData.headerColor || prev.headerColor,
        logoPath: freshEntrepriseData.logoPath || prev.logoPath,
        headerImagePath: freshEntrepriseData.headerImagePath || prev.headerImagePath,
        cachetPath: freshEntrepriseData.cachetPath || prev.cachetPath,
      }));

      // 2. Récupérer le Workflow et les Signatures VALIDÉES
      let signaturesList: any[] = [];
      try {
        const resWf = await secureFetch(`/api/workflows/FACTURE_CLIENT/${facture.id}`);
        if (resWf.ok) {
          const wfData = await resWf.json();
          if (wfData && wfData.steps) {
            // ✅ FILTRER UNIQUEMENT LES ÉTAPES QUI ONT ÉTÉ SIGNÉES
            const signedSteps = wfData.steps.filter((s: any) => s.statut === 'SIGNE' && s.signatureImage);
            
signaturesList = signedSteps.map((s: any) => {
  console.log("🔍 Données signature reçues de l'API:", {
    signedByNom: s.signedByNom,
    signedByPoste: s.signedByPoste,
    posteLabel: s.posteLabel,
    signedByUserId: s.signedByUserId
  });
  
  return {
    nomEmploye: s.signedByNom || 'Signataire inconnu',
    poste: s.signedByPoste || s.posteLabel || 'Non défini',
    signatureImageBase64: s.signatureImage,
    dateSignature: s.signedAt ? new Date(s.signedAt).toISOString() : undefined
  };
});
          }
        }
      } catch (e) {
        console.warn("Pas de workflow trouvé ou erreur récupération signatures", e);
      }

      console.log("🖊️ Signatures à injecter dans le PDF :", signaturesList);

      // 3. Mettre à jour l'état et attendre que React rende le DOM caché
      setTempSignatures(signaturesList);
      setPdfMode('certified');
      setInvoiceToPrint(facture);

      // ✅ AUGMENTATION DU DÉLAI : 500ms est souvent nécessaire pour que les images Base64 se chargent dans le DOM caché avant le screenshot
      await new Promise(resolve => setTimeout(resolve, 500)); 

      if (!certifiedPdfRef.current) {
        toast.error('Erreur interne : Template non trouvé');
        return;
      }

      // 4. Générer le Canvas -> PDF
      const canvas = await html2canvas(certifiedPdfRef.current, { 
        scale: 2, 
        useCORS: true, 
        backgroundColor: '#ffffff', 
        logging: false, // Mettre à true si vous voulez déboguer html2canvas
        allowTaint: true 
      });

      const imgData = canvas.toDataURL('image/png', 0.95);
      const pdf = new jsPDF('p', 'mm', 'a4');
      pdf.addImage(imgData, 'PNG', 0, 0, pdf.internal.pageSize.getWidth(), (canvas.height * pdf.internal.pageSize.getWidth()) / canvas.width);
      
      pdf.save(`Facture-Certifiee-${facture.numero}.pdf`);
      toast.success('PDF Certifié généré avec signatures !');
      
    } catch (error: any) {
      console.error('❌ Erreur PDF Certifié:', error);
      toast.error(error.message || 'Erreur lors de la génération');
    } finally {
      setGeneratingPdf(false);
      setInvoiceToPrint(null);
    }
  };

  const preprocessImage = async (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas non supporté'));
        const maxWidth = 2000;
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
          const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          const threshold = 128;
          const value = gray > threshold ? 255 : 0;
          data[i] = value; data[i + 1] = value; data[i + 2] = value;
        }
        ctx.putImageData(imageData, 0, 0);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Erreur de conversion canvas'));
        }, 'image/png');
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/') || file.name.match(/\.(jpg|jpeg|png|webp)$/i);
    if (!isImage) {
      toast.error('Pour l\'extraction auto, veuillez utiliser une image (JPG, PNG).');
      return;
    }
    setIsScanning(true);
    const loadingToast = toast.loading('Prétraitement et analyse de l\'image...');
    try {
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);
      const res = await secureFetch('/api/extract-file', { method: 'POST', body: formDataUpload });
      if (!res.ok) throw new Error('Erreur de sauvegarde du fichier');
      const data = await res.json();
      setUploadedFilePath(data.filePath);

      toast.loading('Amélioration de l\'image et lecture du texte...', { id: loadingToast });
      const processedImage = await preprocessImage(file);
      const processedFile = new File([processedImage], 'processed.png', { type: 'image/png' });

      let extractedText = '';
      if (worker) {
        const { data: ocrData } = await worker.recognize(processedFile);
        extractedText = ocrData.text;
      } else {
        const { data: ocrData } = await (await import('tesseract.js')).recognize(processedFile, 'fra');
        extractedText = ocrData.text;
      }

      extractedText = extractedText.replace(/\n\s*\n\s*\n/g, '\n\n').trim();
      setOcrRawText(extractedText);

      const totalMatch = extractedText.match(/(?:total\s*(?:ttc|net)|montant\s*(?:à\s*payer)?|solde)\s*[:\-]?\s*(\d[\d\s.,]*)\s*(?:fcfa|xaf)?/i);
      if (totalMatch && totalMatch[1]) {
        const cleanNumberStr = totalMatch[1].replace(/\s/g, '').replace(',', '.');
        const cleanNumber = parseFloat(cleanNumberStr);
        if (!isNaN(cleanNumber) && cleanNumber > 0) {
          setFormData(prev => ({ ...prev, lignes: [{ designation: 'Montant extrait (OCR)', quantite: 1, prixUnitaire: cleanNumber, tauxTva: 0 }] }));
        }
      }

      let extractedClientName = '';
      const clientLabelMatch = extractedText.match(/(?:facturé\s+à|client|dénomination|raison\s+sociale|nom\s+du\s+client)\s*[:\-]?\s*([A-Za-zÀ-ÿ\s\.\-\']+?)(?=\n{2}|adresse|tél|niui|rc|ice|$)/i);
      if (clientLabelMatch && clientLabelMatch[1]) {
        extractedClientName = clientLabelMatch[1].trim().replace(/\n/g, ' ').substring(0, 60);
      }

      if (!extractedClientName) {
        const cfaoPattern = extractedText.match(/^([A-ZÀ-Ÿ][A-Za-zÀ-\s\.]{3,50}(?:SARL|SA|EURL|GIE)?)/m);
        if (cfaoPattern && cfaoPattern[1].length > 4) {
          extractedClientName = cfaoPattern[1].trim();
        } else {
          const firstLineMatch = extractedText.match(/^([A-Za-zÀ-ÿ\s\.]{4,60})/m);
          if (firstLineMatch && firstLineMatch[1]) {
            const name = firstLineMatch[1].trim();
            if (!name.toLowerCase().match(/facture|bon|commande|objet|société|cfao/)) {
              extractedClientName = name;
            }
          }
        }
      }

      if (extractedClientName) {
        const cleanedName = extractedClientName.replace(/\b(crie|ramone|comanoeeue|infrastructurecrie)\b/gi, '').trim();
        setFormData(prev => ({ ...prev, clientNom: cleanedName || extractedClientName }));
      }

      const dateMatch = extractedText.match(/(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})/);
      if (dateMatch) {
        const parts = dateMatch[1].split(/[-/.]/);
        if (parts.length === 3) {
          let year = parts[2];
          if (year.length === 2) year = '20' + year;
          const month = parts[1].padStart(2, '0');
          const day = parts[0].padStart(2, '0');
          setFormData(prev => ({ ...prev, dateFacture: `${year}-${month}-${day}` }));
        }
      }
      toast.success('Analyse terminée ! Veuillez vérifier les champs pré-remplis.', { id: loadingToast });
    } catch (error: any) {
      toast.error(error.message || 'Échec du traitement de l\'image', { id: loadingToast });
    } finally {
      setIsScanning(false);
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
        body: JSON.stringify({ reference: `ART-${Date.now().toString().slice(-6)}`, nom: nom.trim(), prixVente: parseFloat(prixVente.toString()), prixAchat: 0, quantiteStock: suiviStock ? 0 : 0, seuilAlerte: 5, uniteMesure: 'unité', categorie: 'Divers', suiviStock })
      });
      if (!res.ok) throw new Error();
      const newArticle = await res.json();
      setArticles(prev => [...prev, newArticle]);
      toast.success(`"${nom}" ajouté au ${suiviStock ? 'stock' : 'catalogue'} !`);
    } catch (error) { toast.error('Erreur lors de l\'ajout'); }
  };

  const calculateTotals = () => {
    let ht = 0, tva = 0;
    formData.lignes.forEach(l => { const ligneHt = l.quantite * l.prixUnitaire; ht += ligneHt; tva += ligneHt * (l.tauxTva / 100); });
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
      const res = await secureFetch('/api/factures', {
        method: 'POST',
        body: JSON.stringify({ clientId: finalClientId, dateFacture: formData.dateFacture, dateEcheance: formData.dateEcheance || null, lignes: formData.lignes, notes: ocrRawText ? `[Auto-extrait] ${formData.notes}` : formData.notes, fichierJointPath: uploadedFilePath }),
      });
      if (!res.ok) throw new Error();
      toast.success('Facture créée avec succès !');
      setShowForm(false);
      setFormData({ clientNom: '', clientId: '', dateFacture: new Date().toISOString().split('T')[0], dateEcheance: '', notes: '', lignes: [{ designation: '', quantite: 1, prixUnitaire: 0, tauxTva: 19.25 }] });
      setOcrRawText(''); setUploadedFilePath('');
      fetchData();
    } catch (error: any) { if (error.message !== 'Session expirée') toast.error('Erreur création'); }
  };

  const updateStatut = async (factureId: string, newStatut: string) => {
    try {
      const res = await secureFetch(`/api/factures/${factureId}`, {
        method: 'PUT',
        body: JSON.stringify({ statutPaiement: newStatut, montantPaye: newStatut === 'reglee' ? undefined : 0 }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Statut mis à jour : ${newStatut}`);
      fetchData();
    } catch (error: any) { if (error.message !== 'Session expirée') toast.error('Erreur mise à jour statut'); }
  };

  const formatPrice = (p: number) => new Intl.NumberFormat('fr-FR').format(p) + ' FCFA';
  const totals = calculateTotals();

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Factures Clients</h1>
          <p className="text-sm opacity-70">{Array.isArray(factures) ? factures.length : 0} facture(s) émise(s)</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px]">
          <Plus className="w-5 h-5" /> Nouvelle Facture
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className="widget-card w-full max-w-4xl p-4 lg:p-6 my-4 sm:my-0 max-h-[95vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 lg:mb-6 sticky top-0 bg-surface dark:bg-dark-surface pb-2 border-b border-border dark:border-dark-border">
              <h3 className="text-lg lg:text-xl font-bold">Créer une facture</h3>
              <button onClick={() => { setShowForm(false); setOcrRawText(''); }} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded min-h-[44px] min-w-[44px] flex items-center justify-center">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="block text-sm font-medium mb-1 opacity-70">Client *</label>
                  <input list="clients-list" placeholder="Tapez un nom..." className="input-field min-h-[44px]" value={formData.clientNom} onChange={e => { setFormData({ ...formData, clientNom: e.target.value }); const found = clients.find(c => c.nom.toLowerCase() === e.target.value.toLowerCase()); setFormData(prev => ({ ...prev, clientId: found ? found.id : '' })); }} required />
                  <datalist id="clients-list">{clients.map(c => <option key={c.id} value={c.nom} />)}</datalist>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 opacity-70">Date *</label>
                  <input type="date" required className="input-field min-h-[44px]" value={formData.dateFacture} onChange={e => setFormData({...formData, dateFacture: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 opacity-70">Échéance</label>
                  <input type="date" className="input-field min-h-[44px]" value={formData.dateEcheance} onChange={e => setFormData({...formData, dateEcheance: e.target.value})} />
                </div>
              </div>
              <div className="bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-800 rounded-xl p-3 lg:p-4">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-bold text-brand-600 flex items-center gap-2"><FileText className="w-4 h-4" /> Assistant de saisie rapide</label>
                  {isScanning && <Loader2 className="w-4 h-4 text-brand-600 animate-spin" />}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <input type="file" accept="image/*" onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setIsScanning(true);
                      try {
                        const formDataUpload = new FormData();
                        formDataUpload.append('file', file);
                        const res = await secureFetch('/api/extract-file', { method: 'POST', body: formDataUpload });
                        const data = await res.json();
                        setUploadedFilePath(data.filePath);
                        setViewedImage(data.filePath);
                        toast.success('Image chargée ! Copiez les infos depuis l\'aperçu.');
                      } catch (err) { toast.error('Erreur upload'); } finally { setIsScanning(false); }
                    }} disabled={isScanning} className="block w-full text-xs lg:text-sm opacity-70 file:mr-4 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brand-600 file:text-white hover:file:bg-brand-700 cursor-pointer min-h-[44px]" />
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1">💡 Chargez l'image pour l'afficher en aperçu et copier-coller les infos rapidement.</p>
                  </div>
                  {uploadedFilePath && (
                    <div className="border border-dashed border-brand-300 dark:border-brand-700 rounded-lg p-2 bg-white dark:bg-gray-800">
                      <p className="text-[10px] font-medium text-brand-600 mb-1">Aperçu de la facture :</p>
                      <img src={uploadedFilePath} alt="Aperçu" className="w-full h-24 object-contain rounded cursor-pointer" onClick={() => setViewedImage(uploadedFilePath)} />
                      <button onClick={() => setViewedImage(uploadedFilePath)} className="text-[10px] text-brand-600 hover:underline mt-1"> Agrandir l'image</button>
                    </div>
                  )}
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
              <div className="flex justify-end">
                <div className="w-full sm:w-72 space-y-2 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="flex justify-between text-sm opacity-70"><span>Total HT</span><span>{formatPrice(totals.ht)}</span></div>
                  <div className="flex justify-between text-sm opacity-70"><span>TVA</span><span>{formatPrice(totals.tva)}</span></div>
                  <div className="flex justify-between text-lg font-bold border-t border-gray-200 dark:border-gray-700 pt-2 mt-2"><span>Total TTC</span><span className="text-brand-600">{formatPrice(totals.ttc)}</span></div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button type="button" onClick={() => { setShowForm(false); setOcrRawText(''); }} className="btn-secondary flex-1 min-h-[44px]">Annuler</button>
                <button type="submit" className="btn-primary flex-1 min-h-[44px]">Générer la facture</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="widget-card overflow-hidden">
        {loading ? <div className="p-12 text-center opacity-70">Chargement...</div> : !Array.isArray(factures) || factures.length === 0 ? <div className="p-12 text-center opacity-70">Aucune facture ou accès refusé.</div> : (
          <div className="overflow-x-auto -mx-4 lg:mx-0 px-4 lg:px-0">
            <table className="erp-table min-w-[800px] w-full">
              <thead>
                <tr><th className="w-[120px]">N°</th><th className="min-w-[150px]">Client</th><th className="hidden sm:table-cell w-[130px]">Date</th><th className="w-[140px] text-right">Montant</th><th className="w-[160px]">Statut</th><th className="w-[120px] text-center">Actions PDF</th><th className="w-[100px] text-center">PDF Certifié</th></tr>
              </thead>
              <tbody>
                {factures.map((f) => (
                  <tr key={f.id}><td className="font-mono text-brand-600 whitespace-nowrap py-3">{f.numero}</td><td className="font-medium truncate max-w-[200px] py-3" title={f.client?.nom}>{f.client?.nom}</td><td className="hidden sm:table-cell whitespace-nowrap py-3 opacity-70">{new Date(f.dateFacture).toLocaleDateString('fr-FR')}</td><td className="font-bold text-right whitespace-nowrap py-3">{formatPrice(f.totalTtc)}</td><td className="py-3"><select value={f.statutPaiement} onChange={(e) => updateStatut(f.id, e.target.value)} className={`text-[10px] lg:text-xs font-medium uppercase px-2 py-1 rounded border cursor-pointer w-fit ${f.statutPaiement === 'reglee' ? 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800' : f.statutPaiement === 'partiellement_reglee' ? 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800' : 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800'}`}><option value="non_reglee">Non réglée</option><option value="partiellement_reglee">Partiellement</option><option value="reglee">Réglée</option></select></td><td className="text-center py-3"><button onClick={() => handleDownloadPDF(f)} disabled={generatingPdf} className="p-2 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-900/30 dark:text-brand-400 inline-flex items-center justify-center mx-auto disabled:opacity-50 mr-1" title="Télécharger PDF Standard">{generatingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}</button>{isAdmin && <button onClick={() => { setSelectedFactureForWorkflow(f); setShowWorkflowModal(true); }} className="p-2 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400 inline-flex items-center justify-center mx-auto transition-colors" title="Configurer la chaîne de validation"><GitBranch className="w-4 h-4" /></button>}</td><td className="text-center py-3"><button onClick={() => handleDownloadCertifiedPdf(f)} className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400 inline-flex items-center justify-center mx-auto transition-colors" title="Télécharger PDF Certifié"><ShieldCheck className="w-4 h-4" /></button><button onClick={() => { setSelectedFactureForValidation(f); setShowValidationPanel(true); }} className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 inline-flex items-center justify-center mx-auto transition-colors ml-1" title="Voir l'état de validation / Signer"><CheckCircle className="w-4 h-4" /></button></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewedImage && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setViewedImage(null)}>
          <div className="relative max-w-4xl w-full">
            <button onClick={() => setViewedImage(null)} className="absolute -top-10 right-0 text-white hover:text-gray-300 text-2xl">✕</button>
            <img src={viewedImage} alt="Facture" className="w-full h-auto rounded-lg shadow-2xl" />
          </div>
        </div>
      )}

      {invoiceToPrint && pdfMode === 'simple' && (
        <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
           <FactureTemplate ref={simplePdfRef} data={{ numero: invoiceToPrint.numero, dateFacture: invoiceToPrint.dateFacture, dateEcheance: invoiceToPrint.dateEcheance, clientNom: invoiceToPrint.client?.nom || 'Client', lignes: invoiceToPrint.lignes || [], totalHt: invoiceToPrint.totalHt, totalTva: invoiceToPrint.totalTva, totalTtc: invoiceToPrint.totalTtc, statutPaiement: invoiceToPrint.statutPaiement }} />
        </div>
      )}

      {invoiceToPrint && pdfMode === 'certified' && (
        <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
          <CertifiedInvoiceTemplate ref={certifiedPdfRef} data={{ numero: invoiceToPrint.numero, typeDocument: 'FACTURE', dateFacture: invoiceToPrint.dateFacture, dateEcheance: invoiceToPrint.dateEcheance, clientNom: invoiceToPrint.client?.nom || 'Client', lignes: invoiceToPrint.lignes || [], totalHt: invoiceToPrint.totalHt, totalTva: invoiceToPrint.totalTva, totalTtc: invoiceToPrint.totalTtc, statutPaiement: invoiceToPrint.statutPaiement, qrCodeDataUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`https://votre-app.com/verify/${invoiceToPrint.numero}`)}`, signatures: tempSignatures, cachetImageBase64: undefined, entreprise: entrepriseData }} />
        </div>
      )}

      {selectedFactureForWorkflow && (
        <InitWorkflowModal isOpen={showWorkflowModal} onClose={() => { setShowWorkflowModal(false); setSelectedFactureForWorkflow(null); }} documentId={selectedFactureForWorkflow.id} documentType="FACTURE_CLIENT" />
      )}

      {selectedFactureForValidation && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="widget-card w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto relative">
            <button onClick={() => { setShowValidationPanel(false); setSelectedFactureForValidation(null); }} className="absolute top-4 right-4 text-gray-500 hover:text-gray-700">✕</button>
            <h3 className="text-lg font-bold mb-4">Processus de Validation</h3>
            <DocumentValidationPanel documentId={selectedFactureForValidation.id} documentType="FACTURE_CLIENT" />
            <div className="mt-6 pt-4 border-t text-right">
               <button onClick={() => { setShowValidationPanel(false); setSelectedFactureForValidation(null); }} className="btn-secondary px-4 py-2">Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}