import { useAuth } from '@/context/AuthContext';

export function useApi() {
  const { token, isInitialized } = useAuth();

  const secureFetch = async (url: string, options: RequestInit = {}) => {
    // ✅ Empêche les requêtes prématurées qui causeraient une erreur 401 et une déconnexion
    if (!isInitialized) {
      throw new Error('Authentification en cours d\'initialisation');
    }

    const headers: Record<string, string> = {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(options.headers as Record<string, string> | undefined),
    };

    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401) {
      window.location.href = '/auth';
      throw new Error('Session expirée');
    }

    return response;
  };

  return { secureFetch, isInitialized };
}