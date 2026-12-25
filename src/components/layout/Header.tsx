'use client';

import { useEffect, useState } from 'react';
import { Bell, Search, Menu, AlertTriangle, Clock, FileText } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext'; // ✅ AJOUTÉ

interface HeaderProps {
  onMenuToggle: () => void;
  children?: React.ReactNode;
}

export default function Header({ onMenuToggle, children }: HeaderProps) {
  const { secureFetch } = useApi();
  const { isInitialized } = useAuth(); // ✅ AJOUTÉ
  const [user, setUser] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    const userData = localStorage.getItem('fx_user');
    if (userData && userData !== 'undefined' && userData !== 'null') {
      try { setUser(JSON.parse(userData)); } catch (error) { localStorage.removeItem('fx_user'); }
    }

    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // ✅ CORRECTION CRUCIALE : Ne pas lancer la requête tant que l'auth n'est pas initialisée
    if (!isInitialized) return;

    const fetchNotifications = async () => {
      try {
        const res = await secureFetch('/api/notifications');
        if (res.ok) {
          const data = await res.json();
          setNotifications(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        // On garde le console.error pour le debug, mais il n'apparaîtra plus en boucle au chargement
        console.error('Erreur chargement notifications:', error);
      }
    };
    
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 300000); // Rafraîchir toutes les 5 min
    return () => clearInterval(interval);
  }, [isInitialized]); // ✅ isInitialized ajouté aux dépendances

  const formatDate = (date: Date) => date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  const getIcon = (type: string) => {
    if (type === 'stock') return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
    if (type === 'facture') return <Clock className="w-4 h-4 text-red-500" />;
    return <FileText className="w-4 h-4 text-brand-600" />;
  };

  return (
    <header className="bg-white dark:bg-dark-surface border-b border-gray-200 dark:border-dark-border px-4 lg:px-8 py-3 sticky top-0 z-30 transition-colors duration-300">
      <div className="flex items-center justify-between gap-4">
        <button onClick={onMenuToggle} className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-bg text-gray-900 dark:text-dark-text transition-colors">
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex-1 min-w-0">
          <h2 className="text-base lg:text-xl font-bold text-gray-900 dark:text-dark-text truncate">
            Bonjour, <span className="text-brand-600">{user?.nomComplet?.split(' ')[0] || 'Utilisateur'}</span>
          </h2>
          <p className="text-[10px] lg:text-xs text-gray-500 dark:text-dark-muted capitalize mt-0.5 hidden sm:block">
            {formatDate(currentTime)}
          </p>
        </div>

        <div className="flex items-center gap-2 lg:gap-4">
          <div className="hidden md:flex items-center gap-2 bg-gray-50 dark:bg-dark-bg border border-gray-200 dark:border-dark-border rounded-md px-3 py-2 w-48 lg:w-64 focus-within:ring-2 focus-within:ring-brand-500/20 transition-all shadow-sm">
            <Search className="w-4 h-4 text-gray-400 dark:text-dark-muted" />
            <input type="text" placeholder="Rechercher..." className="bg-transparent text-sm text-gray-900 dark:text-dark-text placeholder:text-gray-400 dark:placeholder:text-dark-muted outline-none flex-1 font-medium" />
          </div>

          <button onClick={() => setShowSearch(!showSearch)} className="md:hidden w-9 h-9 rounded-md bg-gray-50 dark:bg-dark-bg border border-gray-200 dark:border-dark-border flex items-center justify-center hover:bg-gray-100 dark:hover:bg-dark-hover transition-all">
            <Search className="w-4 h-4 text-gray-500 dark:text-dark-muted" />
          </button>

          <div className="relative">
            <button onClick={() => setShowNotifications(!showNotifications)} className="relative w-9 h-9 rounded-md bg-gray-50 dark:bg-dark-bg border border-gray-200 dark:border-dark-border flex items-center justify-center hover:bg-gray-100 dark:hover:bg-dark-hover transition-all flex-shrink-0">
              <Bell className="w-4 h-4 text-gray-500 dark:text-dark-muted" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center border-2 border-white dark:border-dark-surface">
                  {notifications.length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 overflow-hidden animate-fade-in-up">
                <div className="p-3 border-b border-gray-200 dark:border-gray-700 font-semibold text-gray-900 dark:text-white text-sm">
                  Notifications
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-sm text-center text-gray-500 dark:text-gray-400">Aucune notification</p>
                  ) : (
                    notifications.map((notif) => (
                      <div key={notif.id} className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700/50 flex gap-3 transition-colors cursor-pointer">
                        <div className="mt-0.5">{getIcon(notif.type)}</div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 dark:text-white font-medium truncate">{notif.message}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{notif.time}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-dark-border">
            {children}
          </div>

          <div className="w-9 h-9 rounded-md bg-brand-600 flex items-center justify-center flex-shrink-0 shadow-sm">
            <span className="text-white font-bold text-xs">{user?.nomComplet?.charAt(0).toUpperCase() || 'U'}</span>
          </div>
        </div>
      </div>

      {showSearch && (
        <div className="md:hidden mt-3 flex items-center gap-2 bg-gray-50 dark:bg-dark-bg border border-gray-200 dark:border-dark-border rounded-md px-3 py-2 animate-fade-in-up">
          <Search className="w-4 h-4 text-gray-500 dark:text-dark-muted" />
          <input type="text" placeholder="Rechercher..." className="bg-transparent text-sm text-gray-900 dark:text-dark-text placeholder:text-gray-500 dark:placeholder:text-dark-muted outline-none flex-1" autoFocus />
        </div>
      )}
    </header>
  );
}