'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { Settings, Shield, Building2, Bell, Palette, Database, ArrowLeft, Image as ImageIcon, FileText } from 'lucide-react';
import EntrepriseImagesManager from '@/components/EntrepriseImagesManager';
import EntrepriseFullSettings from '@/components/EntrepriseFullSettings'; 
import DocumentsManager from './documents/page'; // ✅ AJOUT

export default function ParametresPage() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<string | null>(null);

  // CORRECTION du "location is not defined"
  useEffect(() => {
    if (isAdmin === false) router.replace('/dashboard');
  }, [isAdmin, router]);

  if (!isAdmin) return null;

  const settingsSections = [
    { key: 'images', icon: ImageIcon, title: 'Images des documents', desc: 'Logo, entête (bannière), cachet officiel', active: true },
    { key: 'entreprise', icon: Building2, title: 'Informations entreprise', desc: 'Nom, adresse, NUI, RC, ICE, Services', active: true }, // ✅ ACTIVÉ
      { key: 'documents', icon: FileText, title: 'Types de Documents', desc: 'Proformas, Bons de commande, Fiches de paie...', active: true }, // ✅ AJOUT
    { key: 'securite', icon: Shield, title: 'Sécurité & Accès', desc: 'Politique de mots de passe, sessions actives', active: false },
    { key: 'notifications', icon: Bell, title: 'Notifications', desc: 'Alertes stock, rappels échéances, emails', active: false },
    { key: 'personnalisation', icon: Palette, title: 'Personnalisation', desc: 'Thème, couleurs, police, langue', active: false },
    { key: 'donnees', icon: Database, title: 'Données & Sauvegardes', desc: 'Export base, restauration, archivage', active: false },
  ];

  // === VUE DÉTAILLÉE : Images des documents ===
  if (activeSection === 'images') {
    return (
      <div className="space-y-4 lg:space-y-6">
        <button
          onClick={() => setActiveSection(null)}
          className="flex items-center gap-2 text-sm font-medium text-brand-600 dark:text-brand-400 hover:underline min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" /> Retour aux paramètres
        </button>
        <EntrepriseImagesManager />
      </div>
    );
  }

  // === VUE DÉTAILLÉE : Informations Entreprise (NOUVEAU) ===
  if (activeSection === 'entreprise') {
    return (
      <div className="space-y-4 lg:space-y-6">
        <button
          onClick={() => setActiveSection(null)}
          className="flex items-center gap-2 text-sm font-medium text-brand-600 dark:text-brand-400 hover:underline min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" /> Retour aux paramètres
        </button>
        <EntrepriseFullSettings />
      </div>
    );
  }
  // === VUE DÉTAILLÉE : Types de Documents ===
if (activeSection === 'documents') {
  return (
    <div className="space-y-4 lg:space-y-6">
      <button
        onClick={() => setActiveSection(null)}
        className="flex items-center gap-2 text-sm font-medium text-brand-600 dark:text-brand-400 hover:underline min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4" /> Retour aux paramètres
      </button>
      <DocumentsManager />
    </div>
  );
}

  // === VUE GRILLE (design d'origine conservé) ===
  return (
    <div className="space-y-4 lg:space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Paramètres</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm">Configuration globale de l'application</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {settingsSections.map((section) => {
          const Icon = section.icon;
          return (
            <div
              key={section.key}
              onClick={() => section.active && setActiveSection(section.key)}
              className={`widget-card p-6 transition-colors group ${
                section.active
                  ? 'cursor-pointer hover:border-brand-300 dark:hover:border-brand-700'
                  : 'opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center mb-4 group-hover:bg-brand-100 dark:group-hover:bg-brand-900/50 transition-colors">
                <Icon className="w-6 h-6 text-brand-600 dark:text-brand-400" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">{section.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{section.desc}</p>
              {section.active && (
                <span className="inline-block mt-3 text-[10px] font-bold uppercase px-2 py-1 rounded bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  Disponible
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="widget-card p-6 text-center text-gray-500 dark:text-gray-400">
        <Settings className="w-8 h-8 mx-auto mb-3 opacity-50" />
        <p className="text-sm">Les autres sections seront activées progressivement.</p>
      </div>
    </div>
  );
}