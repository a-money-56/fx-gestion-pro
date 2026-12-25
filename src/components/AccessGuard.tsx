'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Loader2 } from 'lucide-react';

export default function AccessGuard({ children }: { children: React.ReactNode }) {
  const { user, isInitialized } = useAuth();
  const router = useRouter();

  // ✅ ÉTAPE CRUCIALE : TOUS les hooks DOIVENT être déclarés ici, 
  // AVANT tout retour conditionnel (if/return).
  useEffect(() => {
    if (isInitialized && !user) {
      router.replace('/auth');
    }
  }, [isInitialized, user, router]);

  // ✅ Seulement APRÈS les hooks, on peut faire des retours conditionnels
  if (!isInitialized || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white dark:bg-gray-900">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        <span className="ml-2 text-gray-600 dark:text-gray-300">Chargement...</span>
      </div>
    );
  }

  // ✅ Si tout est bon, on affiche le contenu protégé
  return <>{children}</>;
}