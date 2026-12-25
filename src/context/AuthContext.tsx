'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  nomComplet: string;
  role: 'admin' | 'employe' | 'super_admin';
  permissions?: string;
  isOwner?: boolean; // ✅ NOUVEAU : Pour votre accès illimité
  statutAbonnement?: string; // ✅ NOUVEAU : Pour vérifier l'état
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isInitialized: boolean;
  login: (userData: User, token: string) => void;
  logout: () => void;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('fx_user');
    const storedToken = localStorage.getItem('fx_token');

    if (storedUser && storedUser !== 'undefined' && storedUser !== 'null') {
      try {
        setUser(JSON.parse(storedUser));
        if (storedToken) setToken(storedToken);
      } catch (error) {
        console.error('Erreur de parsing du user:', error);
        localStorage.removeItem('fx_user');
        localStorage.removeItem('fx_token');
        // On supprime aussi le cookie au cas où
        document.cookie = 'token=; path=/; max-age=0; SameSite=Lax';
      }
    }
    setIsInitialized(true);
  }, []);

  const login = (userData: User, authToken: string) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('fx_user', JSON.stringify(userData));
    localStorage.setItem('fx_token', authToken);
    
    // ✅ CORRECTION CRUCIALE : Écrire le cookie pour que le Middleware le voie !
    // max-age=604800 secondes = 7 jours
    document.cookie = `token=${authToken}; path=/; max-age=604800; SameSite=Lax`;
    
    setIsInitialized(true);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('fx_user');
    localStorage.removeItem('fx_token');
    
    // ✅ CORRECTION CRUCIALE : Supprimer le cookie pour que le Middleware bloque l'accès
    document.cookie = 'token=; path=/; max-age=0; SameSite=Lax';
    
    setIsInitialized(true);
    window.location.href = '/auth';
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      isInitialized, 
      login, 
      logout, 
      isAdmin: user?.role === 'admin' || user?.role === 'super_admin' || user?.isOwner === true 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider');
  }
  return context;
}