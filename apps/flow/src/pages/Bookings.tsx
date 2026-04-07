import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';

export const Bookings: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-6 pb-32">
        <Ticket size={40} className="text-primary/40" />
        <p className="font-headline font-bold text-lg text-on-surface text-center">
          I tuoi biglietti
        </p>
        <p className="text-on-surface-variant text-sm text-center">
          Accedi per vedere le tue prenotazioni.
        </p>
        <button
          onClick={() => navigate('/login?from=/bookings')}
          className="px-8 py-3 rounded-xl bg-primary text-on-primary font-bold text-sm uppercase tracking-widest shadow-lg shadow-primary/25 active:scale-95 transition-all"
        >
          Accedi
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      <Header title="I miei biglietti" />
      <main className="pt-[calc(4rem+env(safe-area-inset-top,0px))] px-5">
        <div className="flex flex-col items-center justify-center pt-20 gap-4">
          <Ticket size={48} className="text-primary/30" />
          <p className="text-on-surface-variant text-sm text-center">
            Le tue prenotazioni appariranno qui.
          </p>
          <button
            onClick={() => navigate('/')}
            className="text-primary text-sm font-semibold"
          >
            Esplora eventi
          </button>
        </div>
      </main>
    </div>
  );
};
