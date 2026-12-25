'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, FileText, Users, Package,
  Calculator, FileSpreadsheet, Settings, LogOut,
  TrendingUp, CreditCard, X, BarChart3, MessageSquare, Shield,
  FileCheck // ✅ AJOUTÉ pour Proformas
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const allMenuItems = [
  { name: 'Tableau de bord', href: '/dashboard', icon: LayoutDashboard, section: 'dashboard', role: 'all' },
  { name: 'Factures', href: '/dashboard/factures', icon: FileText, section: 'factures', role: 'all' },
  { name: 'Proformas', href: '/dashboard/proformas', icon: FileCheck, section: 'proformas', role: 'all' }, // ✅ AJOUTÉ
  { name: 'Clients', href: '/dashboard/clients', icon: Users, section: 'clients', role: 'all' },
  { name: 'Fournisseurs', href: '/dashboard/fournisseurs', icon: CreditCard, section: 'fournisseurs', role: 'all' },
  { name: 'Stocks', href: '/dashboard/stocks', icon: Package, section: 'stocks', role: 'all' },
  { name: 'Dépenses', href: '/dashboard/depenses', icon: TrendingUp, section: 'depenses', role: 'all' },
  { name: 'Besoins', href: '/dashboard/besoins', icon: MessageSquare, section: 'besoins', role: 'all' },
  { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart3, section: 'analytics', role: 'all' },
  { name: 'Comptabilité', href: '/dashboard/comptabilite', icon: Calculator, section: 'comptabilite', role: 'admin' },
  { name: 'Rapports', href: '/dashboard/rapports', icon: FileSpreadsheet, section: 'rapports', role: 'admin' },
  { name: 'Employés', href: '/dashboard/utilisateurs', icon: Users, section: 'utilisateurs', role: 'admin' },

  // STRICTEMENT RÉSERVÉ AU PROPRIÉTAIRE (ownerOnly: true)
  { name: 'Abonnés', href: '/dashboard/abonnes', icon: Shield, section: 'abonnes', ownerOnly: true },

  { name: 'Paramètres', href: '/dashboard/parametres', icon: Settings, section: 'parametres', role: 'admin' },
];

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout, isAdmin, isInitialized } = useAuth();

  // Parse des permissions utilisateur
  let userPermissions: string[] = [];
  if (user?.permissions) {
    try {
      const parsed = JSON.parse(user.permissions);
      userPermissions = Array.isArray(parsed) ? parsed : [];
    } catch {}
  }

  // Filtrage intelligent et strict
  const menuItems = allMenuItems.filter(item => {
    // 1. RÈGLE ABSOLUE : Si le menu est marqué 'ownerOnly', on vérifie STRICTEMENT isOwner
    if (item.ownerOnly) {
      return user?.isOwner === true;
    }

    // 2. Les admins voient tout le reste (sauf les ownerOnly gérés au-dessus)
    if (isAdmin) return true;

    // 3. Si l'utilisateur a des permissions définies, on vérifie la section
    if (userPermissions.length > 0) {
      return userPermissions.includes(item.section);
    }

    // 4. Sinon, on affiche les sections 'all'
    return item.role === 'all';
  });

  const handleLinkClick = () => {
    if (window.innerWidth < 1024) onClose();
  };

  // Éviter le flash de contenu avant le chargement de l'utilisateur
  if (!isInitialized) {
    return null;
  }

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden" onClick={onClose} />
      )}

      <aside className={`
        fixed inset-y-0 left-0 z-50 lg:static lg:z-auto
        w-64 bg-gray-900 text-white border-r border-gray-800
        transform transition-transform duration-300 ease-in-out flex flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="h-16 px-5 border-b border-gray-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-brand-600 flex items-center justify-center font-bold text-lg shrink-0">
            f(x)
          </div>
          <h1 className="text-lg font-bold tracking-tight text-white truncate">Gestion Pro</h1>
          <button onClick={onClose} className="lg:hidden ml-auto p-1 hover:bg-white/10 rounded text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 overflow-y-auto space-y-1">
          <p className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
            Menu Principal
          </p>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={handleLinkClick}
                className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-all mb-1 ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-md'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-800 bg-gray-950/50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-xs font-bold shrink-0 text-white">
              {user?.nomComplet?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.nomComplet || 'Utilisateur'}</p>
              <p className="text-xs text-gray-400 truncate capitalize">
                {user?.isOwner ? 'Propriétaire' : (user?.role || 'Employé')}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 text-xs text-gray-400 hover:text-white hover:bg-white/10 rounded transition-colors"
          >
            <LogOut className="w-4 h-4" /> Déconnexion
          </button>
        </div>
      </aside>
    </>
  );
}