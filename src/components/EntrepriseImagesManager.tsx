'use client';

import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Upload, Loader2, Image as ImageIcon, Building2, Stamp, PanelTop, Palette } from 'lucide-react';
import { useApi } from '@/hooks/useApi';

interface EntrepriseData {
  nom?: string;
  logoPath?: string | null;
  headerImagePath?: string | null;
  cachetPath?: string | null;
  headerColor?: string | null;
}

type ImageType = 'logo' | 'header' | 'cachet';

export default function EntrepriseImagesManager() {
  const { secureFetch, isInitialized } = useApi();
  
  // États pour les données de l'entreprise
  const [data, setData] = useState<EntrepriseData>({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<ImageType | null>(null);
  
  // États pour la couleur d'en-tête
  const [headerColor, setHeaderColor] = useState<string>('#1e40af');
  const [savingColor, setSavingColor] = useState(false);

  // Références pour les inputs file
  const logoRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLInputElement>(null);
  const cachetRef = useRef<HTMLInputElement>(null);

  // Chargement initial des données
  useEffect(() => {
    if (isInitialized) {
      fetchEntrepriseData();
    }
  }, [isInitialized]);

  const fetchEntrepriseData = async () => {
    try {
      const res = await secureFetch('/api/entreprise/upload');
      if (!res.ok) throw new Error('Erreur réseau');
      const json = await res.json();
      
      setData(json || {});
      
      // Initialiser la couleur depuis la base si elle existe
      if (json.headerColor) {
        setHeaderColor(json.headerColor);
      }
    } catch (error) {
      console.error(error);
      toast.error('Impossible de charger les paramètres de l\'entreprise');
    } finally {
      setLoading(false);
    }
  };

  // Gestion de l'upload d'image
  const handleUpload = async (type: ImageType, file: File) => {
    if (!file.type.startsWith('image/')) return toast.error('Veuillez choisir une image (PNG, JPG)');
    if (file.size > 5 * 1024 * 1024) return toast.error('Image trop lourde (max 5 MB)');

    setUploading(type);
    const loadingToast = toast.loading('Upload en cours...');
    
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', type);

      const res = await secureFetch('/api/entreprise/upload', { method: 'POST', body: fd });
      const json = await res.json();
      
      if (!res.ok) throw new Error(json.error || 'Erreur upload');

      toast.success('Image enregistrée !', { id: loadingToast });
      await fetchEntrepriseData(); // Recharger pour voir l'aperçu
    } catch (e: any) {
      toast.error(e.message || 'Erreur lors de l\'upload', { id: loadingToast });
    } finally {
      setUploading(null);
    }
  };

  // Gestion du changement de couleur
  const handleColorChange = async (color: string) => {
    setHeaderColor(color); // Mise à jour immédiate pour l'UI
    setSavingColor(true);
    
    try {
      const res = await secureFetch('/api/entreprise/update-header-color', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headerColor: color })
      });
      
      if (res.ok) {
        toast.success('Couleur sauvegardée !');
      } else {
        throw new Error('Échec de la sauvegarde');
      }
    } catch (error) {
      toast.error('Erreur lors de la sauvegarde de la couleur');
      // Optionnel : revertir la couleur si échec
      // setHeaderColor(data.headerColor || '#1e40af'); 
    } finally {
      setSavingColor(false);
    }
  };

  // Palette de couleurs prédéfinies
  const colorPalette = [
    { name: 'Bleu professionnel', value: '#1e40af' },
    { name: 'Rouge vif', value: '#dc2626' },
    { name: 'Vert entreprise', value: '#059669' },
    { name: 'Orange dynamique', value: '#ea580c' },
    { name: 'Violet élégant', value: '#7c3aed' },
    { name: 'Noir classique', value: '#1f2937' },
    { name: 'Rose moderne', value: '#db2777' },
    { name: 'Cyan tech', value: '#0891b2' },
  ];

  if (loading) {
    return (
      <div className="widget-card p-10 text-center">
        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-brand-600" />
        <p className="text-sm opacity-70">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Section Header Info */}
      <div className="widget-card p-4 lg:p-5">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Images & Apparence</h3>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Personnalisez l'apparence de vos documents certifiés pour votre entreprise ({data.nom || '—'}).
        </p>
      </div>

      {/* Grille des uploads d'images */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[
          { type: 'logo', title: 'Logo', desc: 'Haut droite documents.', icon: Building2, path: data.logoPath, ref: logoRef, class: 'h-24 w-24 object-contain' },
          { type: 'header', title: 'Entête (Bannière)', desc: 'Remplace le texte si défini.', icon: PanelTop, path: data.headerImagePath, ref: headerRef, class: 'h-24 w-full object-contain' },
          { type: 'cachet', title: 'Cachet Numérique', desc: 'Apposable par autorisés.', icon: Stamp, path: data.cachetPath, ref: cachetRef, class: 'h-28 w-28 object-contain' },
        ].map((card) => {
          const Icon = card.icon;
          const isBusy = uploading === card.type as ImageType;
          
          return (
            <div key={card.type} className="widget-card p-5 flex flex-col">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                </div>
                <h4 className="font-bold text-gray-900 dark:text-white text-sm">{card.title}</h4>
              </div>

              <p className="text-xs text-gray-600 dark:text-gray-300 mb-4 min-h-[40px]">{card.desc}</p>

              <div className="flex-1 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-3 flex items-center justify-center bg-gray-50 dark:bg-gray-800/40 mb-4">
                {card.path ? (
                  <img src={card.path} alt={card.title} className={card.class} />
                ) : (
                  <div className="text-center py-4">
                    <ImageIcon className="w-7 h-7 mx-auto mb-1 text-gray-400" />
                    <p className="text-xs text-gray-500 dark:text-gray-400">Aucune image</p>
                  </div>
                )}
              </div>

              <input
                ref={card.ref}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUpload(card.type as ImageType, f);
                  e.target.value = '';
                }}
              />

              <button
                onClick={() => card.ref.current?.click()}
                disabled={isBusy}
                className="btn-primary w-full min-h-[44px] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {card.path ? 'Remplacer' : 'Importer'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Section Couleur d'En-tête */}
      <div className="widget-card p-5">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center">
            <Palette className="w-5 h-5 text-brand-600 dark:text-brand-400" />
          </div>
          <h4 className="font-bold text-gray-900 dark:text-white text-sm">Couleur de l'en-tête</h4>
        </div>

        <p className="text-xs text-gray-600 dark:text-gray-300 mb-4">
          Cette couleur sera utilisée pour l'en-tête généré dynamiquement (si aucune bannière n'est uploadée) et accentuera les titres/tableaux.
        </p>

        {/* Grille de couleurs */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 mb-6">
          {colorPalette.map((color) => (
            <button
              key={color.value}
              onClick={() => handleColorChange(color.value)}
              disabled={savingColor}
              className={`relative h-12 rounded-lg border-2 transition-all ${
                headerColor === color.value
                  ? 'border-gray-900 dark:border-white scale-105 shadow-lg ring-2 ring-offset-2 ring-brand-500'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-400'
              }`}
              style={{ backgroundColor: color.value }}
              title={color.name}
            >
              {headerColor === color.value && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg className="w-5 h-5 text-white drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Aperçu en direct */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-800/40">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 font-medium">Aperçu :</p>
          <div style={{
            height: '6px',
            background: `linear-gradient(90deg, ${headerColor} 0%, ${headerColor}dd 100%)`,
            marginBottom: '10px',
            borderRadius: '3px'
          }} />
          <h3 style={{
            fontSize: '18px',
            fontWeight: 'bold',
            color: headerColor,
            margin: '0 0 5px 0'
          }}>
            {data.nom || 'Nom de votre entreprise'}
          </h3>
          <p style={{ fontSize: '9px', color: '#666', margin: 0 }}>
            Adresse, Ville, Pays | Tél: 656653038 | Email: contact@entreprise.com
          </p>
          <div style={{
            marginTop: '8px',
            paddingTop: '6px',
            borderTop: `2px solid ${headerColor}`,
            fontSize: '8px',
            color: '#555',
            textAlign: 'center'
          }}>
            <strong style={{ color: headerColor }}>NUI:</strong> 123456789 | <strong style={{ color: headerColor }}>RC:</strong> RC-12345
          </div>
        </div>
        
        {savingColor && (
          <div className="mt-2 text-xs text-center text-brand-600 animate-pulse">Sauvegarde...</div>
        )}
      </div>

      {/* Note informative */}
      <div className="widget-card p-4 border-l-4 border-brand-500">
        <p className="text-xs text-gray-600 dark:text-gray-300">
          ℹ️ Les <strong>signatures des employés</strong> ne s'importent pas ici : elles sont réalisées
          <strong> en direct dans l'application</strong> par chaque personne autorisée de la chaîne de validation.
          Seul le <strong>cachet officiel</strong> est une image statique car il appartient à l'entreprise.
        </p>
      </div>
    </div>
  );
}