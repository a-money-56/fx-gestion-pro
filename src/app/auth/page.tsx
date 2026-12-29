'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Lock, Mail, Eye, EyeOff, MessageCircle, Zap, Shield } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const WHATSAPP_NUMBER = '237656653038';

function AuthContent() {
  const searchParams = useSearchParams();
  const { login, user, isInitialized } = useAuth();
  
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [abonnementMessage, setAbonnementMessage] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    nomComplet: '',
  });

  useEffect(() => {
    const statut = searchParams.get('abonnement');
    if (statut === 'requis') {
      setAbonnementMessage('Votre compte est en attente d\'activation. Choisissez une offre ci-dessous.');
    } else if (statut === 'expire') {
      setAbonnementMessage('Votre abonnement a expiré. Renouvelez pour continuer.');
    }
  }, [searchParams]);

  useEffect(() => {
    if (user && !searchParams.get('abonnement')) {
      window.location.href = '/dashboard';
    }
  }, [user, searchParams]);

  const handleCarteClick = (plan: 'mensuel' | 'annuel') => {
    const nom = user?.nomComplet || formData.nomComplet || 'Nouveau client';
    const typeAbonnement = plan === 'mensuel' ? 'Mensuel (1 000 FCFA/mois)' : 'Annuel (5 000 FCFA/an)';
    const message = `${nom} souhaite faire activer son compte pour l'abonnement ${typeAbonnement}`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Une erreur est survenue');

      if (!isLogin) {
        login(
          { id: data.utilisateur.id, email: data.utilisateur.email, nomComplet: data.utilisateur.nomComplet, role: data.utilisateur.role },
          ''
        );
        toast.success('Compte créé avec succès !');
      } else {
        login(data.user, '');
        toast.success('Connexion réussie !');
      }

      // ✅ CRUCIAL : Vérifier que le cookie est bien posé AVANT de naviguer
      // Cela élimine la course entre le serveur et le navigateur mobile
      let retries = 0;
      const maxRetries = 10;

      const checkCookieAndRedirect = () => {
        fetch('/api/auth/me', { credentials: 'include' })
          .then(r => {
            if (r.ok) {
              // Cookie confirmé → navigation sécurisée
              const callbackUrl = searchParams.get('callbackUrl');
              const safeRedirect = (callbackUrl && callbackUrl !== '/' && callbackUrl !== '/dashboard')
                ? callbackUrl
                : '/dashboard';
              window.location.replace(safeRedirect);
            } else if (retries < maxRetries) {
              // Cookie pas encore posé → réessayer dans 100ms
              retries++;
              setTimeout(checkCookieAndRedirect, 100);
            } else {
              // Timeout → forcer la navigation quand même
              window.location.replace('/dashboard');
            }
          })
          .catch(() => {
            if (retries < maxRetries) {
              retries++;
              setTimeout(checkCookieAndRedirect, 100);
            } else {
              window.location.replace('/dashboard');
            }
          });
      };

      checkCookieAndRedirect();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };    

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-600/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-3xl relative z-10 space-y-6">
        
        {/* En-tête */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br from-brand-600 to-purple-600 shadow-lg shadow-brand-600/20 mb-4">
            <span className="text-white font-bold text-xl">f(x)</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">Gestion Pro</h1>
          <p className="text-gray-400 text-sm">Pôle General SARL</p>
        </div>

        {/* ✅ Cartes minimalistes sur UNE SEULE LIGNE */}
        {abonnementMessage && (
          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-900 rounded-xl shadow-lg p-4 border border-amber-200 dark:border-amber-800/50">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg shrink-0">
                  <MessageCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">Activation requise</p>
                  <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{abonnementMessage}</p>
                </div>
              </div>
            </div>

            {/* ✅ 2 cartes épurées sur UNE LIGNE */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Mensuel */}
              <div
                onClick={() => handleCarteClick('mensuel')}
                className="bg-white dark:bg-gray-900 rounded-xl shadow-md p-4 border border-gray-200 dark:border-gray-700 hover:border-brand-500 hover:shadow-lg transition-all cursor-pointer group active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5 text-brand-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">Mensuel</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">1 000 FCFA/mois</p>
                    </div>
                  </div>
                  <MessageCircle className="w-4 h-4 text-gray-400 group-hover:text-green-500 transition-colors" />
                </div>
                <p className="text-[11px] text-center text-brand-600 dark:text-brand-400 font-semibold mt-3 group-hover:underline">
                  Cliquez pour activer →
                </p>
              </div>
              {/* Annuel */}
              {/* Annuel */}
              <div
                onClick={() => handleCarteClick('annuel')}
                className="bg-white dark:bg-gray-900 rounded-xl shadow-md p-4 border border-gray-200 dark:border-gray-700 hover:border-brand-500 hover:shadow-lg transition-all cursor-pointer group active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5 text-brand-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">Annuel</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">5 000 FCFA/an</p>
                    </div>
                  </div>
                  <MessageCircle className="w-4 h-4 text-gray-400 group-hover:text-green-500 transition-colors" />
                </div>
                <p className="text-[11px] text-center text-brand-600 dark:text-brand-400 font-semibold mt-3 group-hover:underline">
                  Cliquez pour activer →
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Formulaire de connexion (taille compacte max-w-md) */}
        <div className="flex justify-center">
          <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl shadow-black/20 p-6 sm:p-8 border border-gray-200 dark:border-gray-800">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6 text-center">
              {isLogin ? 'Connexion à votre espace' : 'Créer un compte entreprise'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Nom complet</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      required={!isLogin}
                      placeholder="Jean Dupont"
                      className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg py-2.5 pl-10 pr-4 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all"
                      value={formData.nomComplet}
                      onChange={e => setFormData({...formData, nomComplet: e.target.value})}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    required
                    placeholder="vous@entreprise.com"
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg py-2.5 pl-10 pr-4 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all"
                    value={formData.email}
                    onChange={e => setFormData({...formData, email: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Mot de passe</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg py-2.5 pl-10 pr-10 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all"
                    value={formData.password}
                    onChange={e => setFormData({...formData, password: e.target.value})}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-2.5 rounded-lg transition-all shadow-lg shadow-brand-600/20 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
              >
                {loading ? 'Traitement en cours...' : (isLogin ? 'Se connecter' : 'Créer mon compte')}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-800 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {isLogin ? 'Pas encore de compte ?' : 'Déjà un compte ?'}{' '}
                <button
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setFormData({ email: '', password: '', nomComplet: '' });
                  }}
                  className="text-brand-600 dark:text-brand-400 font-semibold hover:underline transition-colors"
                >
                  {isLogin ? "S'inscrire" : 'Se connecter'}
                </button>
              </p>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-gray-600 dark:text-gray-500">
          © 2026 Pôle General SARL — f(x) Gestion Pro
        </p>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-white">Chargement...</div>
      </div>
    }>
      <AuthContent />
    </Suspense>
  );
}