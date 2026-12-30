import { useState } from 'react';
import { Moon, Sun, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useTheme } from '../context/ThemeContext';
import { GoogleIcon } from './GoogleIcon';

export function Auth() {
  const { theme, toggleTheme } = useTheme();
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingGuest, setLoadingGuest] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    if (!supabase) return;
    setError(null);
    setLoadingGoogle(true);
    const { error: authErr } = await supabase.auth.signInWithOAuth({ provider: 'google' });
    if (authErr) {
      setError('Google ile giriş başlatılamadı. Tekrar deneyin.');
      setLoadingGoogle(false);
    }
  };

  const handleGuestLogin = async () => {
    if (!supabase) return;
    setError(null);
    setLoadingGuest(true);
    const { error: authErr } = await supabase.auth.signInAnonymously();
    if (authErr) {
      setError('Misafir girişi şu an kullanılamıyor.');
      setLoadingGuest(false);
    }
  };

  const busy = loadingGoogle || loadingGuest;

  return (
    <div className="min-h-[100dvh] bg-canvas flex flex-col items-center justify-center px-5 py-10 relative">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Temayı değiştir"
        className="pressable-sm fixed right-5 h-10 w-10 rounded-full surface-card flex items-center justify-center text-ink-secondary"
        style={{ top: 'max(20px, env(safe-area-inset-top, 0px))' }}
      >
        {theme === 'light' ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
      </button>

      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="h-16 w-16 rounded-[20px] hero-treasury flex items-center justify-center mb-5">
            <svg viewBox="0 0 64 64" className="h-10 w-10" fill="none" aria-hidden="true">
              <path
                d="M14 44L22 20H42L50 44H14Z"
                fill="url(#kenz-ingot)"
                stroke="#F6DC93"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M22 20L27 30H37L42 20" stroke="#151518" strokeOpacity="0.35" strokeWidth="1.6" />
              <defs>
                <linearGradient id="kenz-ingot" x1="16" y1="20" x2="48" y2="44" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#F5D57A" />
                  <stop offset="0.6" stopColor="#D4A024" />
                  <stop offset="1" stopColor="#9A6B06" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <h1 className="text-[30px] font-bold tracking-[-0.025em] text-ink-primary">Kenz</h1>
          <p className="text-[15px] text-ink-secondary mt-1.5 max-w-[260px] leading-relaxed">
            Altın, gümüş ve döviz birikimlerinizi sade ve güncel takip edin.
          </p>
        </div>

        <div className="surface-card rounded-3xl p-6 space-y-3">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={busy}
            className="w-full py-3.5 px-4 rounded-2xl bg-surface border border-hairline text-ink-primary font-semibold text-[15px] flex items-center justify-center gap-3 pressable hover-surface disabled:opacity-50"
          >
            {loadingGoogle ? (
              <Loader className="h-5 w-5 animate-spin text-bullion" />
            ) : (
              <>
                <GoogleIcon className="h-5 w-5" />
                <span>Google ile Giriş Yap</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleGuestLogin}
            disabled={busy}
            className="w-full py-3.5 px-4 rounded-2xl bg-bullion text-bullion-ink font-semibold text-[15px] flex items-center justify-center pressable hover-accent disabled:opacity-50"
          >
            {loadingGuest ? (
              <Loader className="h-5 w-5 animate-spin" />
            ) : (
              <span>Misafir Olarak Devam Et</span>
            )}
          </button>

          {error && (
            <p className="text-[13px] text-loss bg-loss-soft rounded-xl px-3.5 py-2.5 text-center" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
