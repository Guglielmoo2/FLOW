import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

export const Login: React.FC = () => {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('from') ?? '/';

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signupDone, setSignupDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
        navigate(returnTo, { replace: true });
      } else {
        await signUp(email, password);
        setSignupDone(true);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Errore. Riprova.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 pb-10">
      {/* Logo */}
      <div className="mb-10 text-center">
        <h1 className="font-headline text-4xl font-black tracking-tighter text-primary drop-shadow-[0_0_24px_rgba(204,151,255,0.5)] italic">
          FLOW
        </h1>
        <p className="text-on-surface-variant text-sm mt-1 font-medium">Nightlife Experience</p>
      </div>

      {signupDone ? (
        <div className="w-full max-w-sm text-center space-y-4 bg-surface-container rounded-2xl p-6 border border-white/5">
          <div className="text-3xl">✉️</div>
          <p className="font-semibold text-on-surface">Controlla la tua email</p>
          <p className="text-sm text-on-surface-variant">
            Abbiamo inviato un link di conferma a <strong>{email}</strong>.
          </p>
          <button
            onClick={() => setSignupDone(false)}
            className="text-primary text-sm font-semibold"
          >
            Torna al login
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
          {/* Toggle login / signup */}
          <div className="flex bg-surface-container-high rounded-full p-1 border border-white/5 mb-6">
            {(['login', 'signup'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => { setMode(m); setError(null); }}
                className={`flex-1 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all duration-300 ${
                  mode === m
                    ? 'bg-primary text-on-primary shadow-lg shadow-primary/30'
                    : 'text-on-surface-variant'
                }`}
              >
                {m === 'login' ? 'Accedi' : 'Registrati'}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              required
              autoComplete="email"
              className="w-full bg-surface-container-high border border-white/10 rounded-xl px-4 py-3.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className="w-full bg-surface-container-high border border-white/10 rounded-xl px-4 py-3.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
            />
          </div>

          {error && (
            <p className="text-error text-xs font-medium px-1">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-primary text-on-primary font-bold text-sm uppercase tracking-widest shadow-lg shadow-primary/30 hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            {mode === 'login' ? 'Accedi' : 'Registrati'}
          </button>

          <p className="text-center text-xs text-on-surface-variant pt-2">
            Accedendo accetti i{' '}
            <span className="text-primary">Termini di Servizio</span>
          </p>
        </form>
      )}
    </div>
  );
};
