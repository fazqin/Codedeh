import { useEffect, useState, type SyntheticEvent } from 'react';
import { markKnownUser } from '../lib/auth-hint';
import { getConfig } from '../lib/config';
import { supabase } from '../lib/supabase';

function readUrlAuthParams(): {
  initialMode: 'login' | 'signup' | 'reset';
  oauthError: string;
} {
  if (typeof window === 'undefined') return { initialMode: 'login', oauthError: '' };
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const modeParam = query.get('mode');
  const initialMode =
    modeParam === 'signup' || modeParam === 'reset' ? modeParam : 'login';
  const rawError =
    query.get('error_description') ?? hash.get('error_description') ?? '';
  return { initialMode, oauthError: rawError };
}

export default function AuthForm() {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { initialMode, oauthError } = readUrlAuthParams();
    if (initialMode !== 'login') setMode(initialMode);
    if (oauthError) setError(oauthError);

    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active && data.session?.user) {
          markKnownUser();
          window.location.replace('/#katalog');
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const siteUrl = getConfig().siteUrl.replace(/\/$/, '');
      const result = mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : mode === 'signup'
          ? await supabase.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: `${siteUrl}/` },
            })
          : await supabase.auth.resetPasswordForEmail(email, {
              redirectTo: `${siteUrl}/login`,
            });
      if (result.error) {
        setError(result.error.message);
      } else if (mode === 'signup') {
        markKnownUser();
        setMessage('Pendaftaran berhasil. Periksa email untuk verifikasi sebelum masuk.');
      } else if (mode === 'reset') {
        setMessage('Tautan reset password dikirim bila email terdaftar.');
      } else {
        markKnownUser();
        window.location.replace('/#katalog');
      }
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  async function continueWithGoogle() {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const siteUrl = getConfig().siteUrl.replace(/\/$/, '');
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${siteUrl}/`,
        },
      });
      if (oauthError) {
        setError(oauthError.message);
        setBusy(false);
      }
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
      setBusy(false);
    }
  }

  function switchMode(next: 'login' | 'signup' | 'reset') {
    setMode(next);
    setError('');
    setMessage('');
  }

  const switchLabel = mode === 'login' ? 'Belum punya akun? Daftar' : 'Kembali ke Masuk';

  const resetMode = mode === 'reset';

  return (
    <form
      onSubmit={submit}
      className="login-frame-card relative space-y-3.5 text-[var(--pixel-text)]"
    >
      <h1 className="font-pixel-display text-center text-lg text-[var(--pixel-text)] drop-shadow-[0_2px_0_rgba(5,10,9,0.9)] sm:text-xl">
        {mode === 'login' ? 'Masuk' : mode === 'signup' ? 'Daftar' : 'Reset password'}
      </h1>
      <div>
        <label htmlFor="email" className="font-pixel-ui mb-1 block text-sm font-semibold text-[var(--pixel-text)] drop-shadow-[0_1px_0_rgba(5,10,9,0.85)]">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="login-stone-input login-stone-input-email text-sm sm:text-base"
        />
      </div>
      {!resetMode && (
        <div>
          <label htmlFor="password" className="font-pixel-ui mb-1 block text-sm font-semibold text-[var(--pixel-text)] drop-shadow-[0_1px_0_rgba(5,10,9,0.85)]">Password</label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="login-stone-input login-stone-input-password text-sm sm:text-base"
          />
        </div>
      )}
      {error && <p role="alert" className="text-sm text-[var(--pixel-error)]">{error}</p>}
      {message && <p role="status" className="text-sm text-[var(--pixel-success)]">{message}</p>}
      <button
        type="submit"
        disabled={busy}
        className="login-rock-btn font-pixel-ui text-base font-bold"
      >
        {busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : mode === 'signup' ? 'Daftar' : 'Kirim tautan reset'}
      </button>
      {!resetMode && (
        <>
          <div className="flex items-center gap-2 py-0.5 text-xs text-[var(--pixel-muted)]">
            <span className="h-px flex-1 bg-[var(--pixel-border)]" aria-hidden="true" />
            <span className="font-pixel-ui uppercase">atau</span>
            <span className="h-px flex-1 bg-[var(--pixel-border)]" aria-hidden="true" />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={continueWithGoogle}
            className="login-rock-btn login-rock-btn-sm font-pixel-ui gap-2 text-sm font-bold"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4 shrink-0"
            >
              <path
                fill="#4285F4"
                d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4c-.2 1.2-.9 2.2-1.9 2.9v2.4h3.1c1.8-1.7 3-4.2 3-7.1z"
              />
              <path
                fill="#34A853"
                d="M12 22c2.7 0 5-.9 6.6-2.4l-3.1-2.4c-.9.6-2 .9-3.5.9-2.7 0-5-1.8-5.8-4.3H3v2.5C4.6 19.6 8 22 12 22z"
              />
              <path
                fill="#FBBC05"
                d="M6.2 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.7H3C2.4 9 2 10.4 2 12s.4 3 1 4.3l3.2-2.5z"
              />
              <path
                fill="#EA4335"
                d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8 2 4.6 4.4 3 7.7l3.2 2.5c.8-2.5 3.1-4.3 5.8-4.3z"
              />
            </svg>
            <span>{mode === 'signup' ? 'Sign up dengan Google' : 'Sign in dengan Google'}</span>
          </button>
        </>
      )}
      {mode === 'login' && (
        <button type="button" onClick={() => switchMode('reset')} className="login-rock-btn login-rock-btn-sm font-pixel-ui text-sm font-semibold">
          Lupa password?
        </button>
      )}
      <button type="button" onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')} className="login-rock-btn login-rock-btn-sm font-pixel-ui text-sm font-semibold">
        {switchLabel}
      </button>
    </form>
  );
}
