'use client';

import { useRouter } from 'next/navigation';
import { MessageCircle, LogOut, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

// ⚠️ VÉRIFIEZ VOTRE NUMÉRO WHATSAPP ICI
const WHATSAPP_NUMBER = '237656653038';

export default function ActivationPage() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleWhatsAppClick = () => {
    const nom = user?.nomComplet || 'Client';
    const email = user?.email || 'email@exemple.com';
    const message = encodeURIComponent(
      `Bonjour f(x) Gestion Pro,\n\nJe viens de créer mon compte et je souhaite l'activer.\n\n👤 Nom : ${nom}\n📧 Email : ${email}\n\nMerci de bien vouloir m'assister pour la souscription.`
    );
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, '_blank');
  };

  const handleLogout = () => {
    logout();
    router.push('/auth');
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Carte centrale épurée */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl shadow-black/20 p-8 border border-gray-200 dark:border-gray-800 text-center">
          
          {/* Icône de statut */}
          <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-8 h-8 text-amber-600 dark:text-amber-400" />
          </div>

          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Connexion réussie !
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
            Bonjour <span className="font-semibold text-gray-900 dark:text-white">{user?.nomComplet}</span>.<br/>
            Votre compte a bien été créé, mais il est actuellement <span className="font-semibold text-amber-600 dark:text-amber-400">en attente d'activation</span>.
          </p>

          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 mb-6 text-left border border-gray-100 dark:border-gray-800">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Pour accéder à toutes les fonctionnalités de <strong>f(x) Gestion Pro</strong>, veuillez contacter notre équipe pour finaliser votre abonnement (dès 1 000 FCFA/mois).
            </p>
            <button
              onClick={handleWhatsAppClick}
              className="w-full flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold py-3 px-4 rounded-lg transition-all shadow-sm hover:shadow-md active:scale-[0.98]"
            >
              <MessageCircle className="w-5 h-5" />
              Contacter le support pour activer
            </button>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 font-medium py-2 px-4 rounded-lg transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            Se déconnecter
          </button>
        </div>

        <p className="text-center text-xs text-gray-600 dark:text-gray-500 mt-8">
          © 2026 Pôle General SARL — f(x) Gestion Pro
        </p>
      </div>
    </div>
  );
}