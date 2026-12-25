'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Save, Loader2, Building2, Phone, Mail, Globe, ShoppingCart, Link as LinkIcon } from 'lucide-react';
import { useApi } from '@/hooks/useApi';

interface EntrepriseForm {
  nom: string;
  adresse: string;
  ville: string;
  pays: string;
  nui: string;
  rc: string;
  ice: string;
  telephone: string;
  email: string;
  siteWeb: string;
  ecommerceUrl: string;   // ✅ AJOUTÉ
  autresSites: string;    // ✅ AJOUTÉ
  servicesDesc: string;
  headerColor: string;
}

export default function EntrepriseFullSettings() {
  const { secureFetch, isInitialized } = useApi();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EntrepriseForm>({
    nom: '',
    adresse: '',
    ville: '',
    pays: 'Cameroun',
    nui: '',
    rc: '',
    ice: '',
    telephone: '',
    email: '',
    siteWeb: '',
    ecommerceUrl: '',   // ✅ AJOUTÉ
    autresSites: '',    // ✅ AJOUTÉ
    servicesDesc: '',
    headerColor: '#1e40af',
  });

  useEffect(() => {
    if (isInitialized) fetchCurrentData();
  }, [isInitialized]);

  const fetchCurrentData = async () => {
    try {
      const res = await secureFetch('/api/entreprise/settings');
      if (res.ok) {
        const data = await res.json();
        setForm(prev => ({
          ...prev,
          nom: data.nom || '',
          adresse: data.adresse || '',
          ville: data.ville || '',
          pays: data.pays || 'Cameroun',
          nui: data.nui || '',
          rc: data.rc || '',
          ice: data.ice || '',
          telephone: data.telephone || '',
          email: data.email || '',
          siteWeb: data.siteWeb || '',
          ecommerceUrl: data.ecommerceUrl || '',   // ✅ AJOUTÉ
          autresSites: data.autresSites || '',     // ✅ AJOUTÉ
          servicesDesc: data.servicesDesc || '',
          headerColor: data.headerColor || '#1e40af',
        }));
      }
    } catch (e) {
      toast.error('Erreur chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof EntrepriseForm, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nom.trim()) return toast.error('Le nom de l\'entreprise est obligatoire');

    setSaving(true);
    const loadingToast = toast.loading('Enregistrement...');
    
    try {
      const res = await secureFetch('/api/entreprise/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      if (!res.ok) throw new Error('Échec sauvegarde');
      
      toast.success('Paramètres mis à jour !', { id: loadingToast });
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de la sauvegarde', { id: loadingToast });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center"><Loader2 className="animate-spin mx-auto" /></div>;
  }

  return (
    <div className="widget-card p-6 max-w-4xl mx-auto">
      <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
        <Building2 className="w-6 h-6 text-brand-600" />
        Profil Complet de l'Entreprise
      </h3>

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* SECTION 1 : IDENTITÉ */}
        <fieldset className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <legend className="sr-only">Identité</legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">Nom de l'entreprise *</label>
              <input 
                type="text" 
                required 
                className="input-field w-full min-h-[44px]" 
                value={form.nom} 
                onChange={(e) => handleChange('nom', e.target.value)} 
              />
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">Adresse Physique</label>
              <textarea 
                rows={2}
                className="input-field w-full resize-none" 
                value={form.adresse} 
                onChange={(e) => handleChange('adresse', e.target.value)} 
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Ville</label>
              <input 
                type="text" 
                className="input-field w-full min-h-[44px]" 
                value={form.ville} 
                onChange={(e) => handleChange('ville', e.target.value)} 
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Pays</label>
              <input 
                type="text" 
                className="input-field w-full min-h-[44px]" 
                value={form.pays} 
                onChange={(e) => handleChange('pays', e.target.value)} 
              />
            </div>
          </div>
        </fieldset>

        {/* SECTION 2 : INFORMATIONS FISCALES & LÉGALES */}
        <fieldset className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
          <legend className="sr-only">Fiscal</legend>
          <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">Infos Administratives</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1 opacity-70">NUI</label>
              <input 
                type="text" 
                className="input-field w-full min-h-[44px] text-sm" 
                value={form.nui} 
                onChange={(e) => handleChange('nui', e.target.value)} 
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 opacity-70">R.C.</label>
              <input 
                type="text" 
                className="input-field w-full min-h-[44px] text-sm" 
                value={form.rc} 
                onChange={(e) => handleChange('rc', e.target.value)} 
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 opacity-70">ICE</label>
              <input 
                type="text" 
                className="input-field w-full min-h-[44px] text-sm" 
                value={form.ice} 
                onChange={(e) => handleChange('ice', e.target.value)} 
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 opacity-70 flex items-center gap-1">
                <Globe className="w-3 h-3" /> Site Web
              </label>
              <input 
                type="url" 
                placeholder="https://..."
                className="input-field w-full min-h-[44px] text-sm" 
                value={form.siteWeb} 
                onChange={(e) => handleChange('siteWeb', e.target.value)} 
              />
            </div>
                        <div>
              <label className="block text-xs font-medium mb-1 opacity-70 flex items-center gap-1">
                <ShoppingCart className="w-3 h-3" /> Site E-commerce
              </label>
              <input 
                type="url" 
                placeholder="https://boutre.com"
                className="input-field w-full min-h-[44px] text-sm" 
                value={form.ecommerceUrl} 
                onChange={(e) => handleChange('ecommerceUrl', e.target.value)} 
              />
            </div>
            
            <div>
              <label className="block text-xs font-medium mb-1 opacity-70 flex items-center gap-1">
                <LinkIcon className="w-3 h-3" /> Autres Sites / Liens Utiles
              </label>
              <input 
                type="text" 
                placeholder="LinkedIn, Facebook, etc. (séparés par virgules)"
                className="input-field w-full min-h-[44px] text-sm" 
                value={form.autresSites} 
                onChange={(e) => handleChange('autresSites', e.target.value)} 
              />
            </div>
          </div>
        </fieldset>

        {/* SECTION 3 : CONTACTS */}
        <fieldset className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
          <legend className="sr-only">Contacts</legend>
          <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">Coordonnées</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1 opacity-70 flex items-center gap-1">
                <Phone className="w-3 h-3" /> Téléphone
              </label>
              <input 
                type="tel" 
                className="input-field w-full min-h-[44px] text-sm" 
                value={form.telephone} 
                onChange={(e) => handleChange('telephone', e.target.value)} 
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 opacity-70 flex items-center gap-1">
                <Mail className="w-3 h-3" /> Email
              </label>
              <input 
                type="email" 
                className="input-field w-full min-h-[44px] text-sm" 
                value={form.email} 
                onChange={(e) => handleChange('email', e.target.value)} 
              />
            </div>
          </div>
        </fieldset>

        {/* SECTION 4 : SERVICES & APPARENCE */}
        <fieldset className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
          <legend className="sr-only">Services</legend>
          <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">Activités & Style</h4>
          
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Description des Services / Activités Principales</label>
            <p className="text-xs text-gray-500 mb-2">Ex: "Construction, Vente de matériaux, Ingénierie civile"</p>
            <textarea 
              rows={3}
              className="input-field w-full resize-none text-sm" 
              placeholder="Listez vos principaux métiers..."
              value={form.servicesDesc} 
              onChange={(e) => handleChange('servicesDesc', e.target.value)} 
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Couleur Principale (Documents)</label>
            <div className="flex items-center gap-3">
              <input 
                type="color" 
                className="w-12 h-12 rounded cursor-pointer border border-gray-300"
                value={form.headerColor}
                onChange={(e) => handleChange('headerColor', e.target.value)}
              />
              <span className="text-sm font-mono">{form.headerColor}</span>
            </div>
          </div>
        </fieldset>

        {/* BOUTON SAVE */}
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
          <button 
            type="submit" 
            disabled={saving}
            className="btn-primary flex items-center gap-2 px-6 py-2 min-h-[44px]"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Enregistrer les modifications
          </button>
        </div>

      </form>
    </div>
  );
}