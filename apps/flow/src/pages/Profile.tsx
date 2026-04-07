import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut } from 'lucide-react';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';

export const Profile: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-6 pb-32">
        <User size={40} className="text-primary/40" />
        <p className="font-headline font-bold text-lg text-on-surface">Profilo</p>
        <p className="text-on-surface-variant text-sm text-center">
          Accedi per vedere il tuo profilo.
        </p>
        <button
          onClick={() => navigate('/login?from=/profile')}
          className="px-8 py-3 rounded-xl bg-primary text-on-primary font-bold text-sm uppercase tracking-widest shadow-lg shadow-primary/25 active:scale-95 transition-all"
        >
          Accedi
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      <Header title="Profilo" />
      <main className="pt-[calc(4rem+env(safe-area-inset-top,0px))] px-5 space-y-6">
        {/* Avatar + info */}
        <div className="flex flex-col items-center pt-10 gap-3">
          <div className="w-20 h-20 rounded-full bg-primary/20 border-2 border-primary/30 flex items-center justify-center">
            <User size={36} className="text-primary/70" />
          </div>
          <div className="text-center">
            <p className="font-headline font-bold text-lg text-on-surface">
              {user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'Utente'}
            </p>
            <p className="text-sm text-on-surface-variant">{user.email}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2 pt-4">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-5 py-4 rounded-2xl bg-surface-container border border-white/5 text-error text-sm font-semibold active:scale-[0.98] transition-transform"
          >
            <LogOut size={18} />
            Esci
          </button>
        </div>
      </main>
    </div>
  );
};
