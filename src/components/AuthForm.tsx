import { useState } from 'react';
import type { FormEvent } from 'react';
import { getConfig } from '../lib/config';
import { supabase } from '../lib/supabase';

export default function AuthForm() {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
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
      if (result.error) setError(result.error.message);
      else if (mode === 'signup') setMessage('Pendaftaran berhasil. Periksa email untuk verifikasi sebelum masuk.');
      else if (mode === 'reset') setMessage('Tautan reset password dikirim bila email terdaftar.');
      else window.location.replace('/');
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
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
    <form onSubmit={submit} className="space-y-4 rounded border border-slate-200 p-5">
      <h1 className="text-2xl font-bold">
        {mode === 'login' ? 'Masuk' : mode === 'signup' ? 'Daftar' : 'Reset password'}
      </h1>
      <div>
        <label htmlFor="email" className="mb-1 block font-semibold">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded border border-slate-300 p-2"
        />
      </div>
      {!resetMode && (
        <div>
          <label htmlFor="password" className="mb-1 block font-semibold">Password</label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded border border-slate-300 p-2"
          />
        </div>
      )}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {message && <p role="status" className="text-green-700">{message}</p>}
      <button type="submit" disabled={busy} className="w-full rounded bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50">
        {busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : mode === 'signup' ? 'Daftar' : 'Kirim tautan reset'}
      </button>
      {mode === 'login' && (
        <button type="button" onClick={() => switchMode('reset')} className="w-full text-sm text-blue-700 underline">
          Lupa password?
        </button>
      )}
      <button type="button" onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')} className="w-full text-sm text-blue-700 underline">
        {switchLabel}
      </button>
    </form>
  );
}
