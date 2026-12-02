import { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function AuthBar() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function logout() {
    setBusy(true);
    setError('');
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
    else window.location.replace('/login');
    setBusy(false);
  }

  return (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 text-sm">
      <div className="flex items-center gap-4">
        <a href="/" className="font-semibold text-slate-900">Codingdeh!</a>
        <a href="/playground" className="text-slate-600 hover:text-slate-900 hover:underline">Playground</a>
      </div>
      <div className="flex items-center gap-3">
        {error && <span role="alert" className="text-red-700">{error}</span>}
        <button type="button" onClick={logout} disabled={busy} className="rounded border border-slate-300 px-3 py-1 text-slate-700 hover:bg-slate-50 disabled:opacity-50">Keluar</button>
      </div>
    </header>
  );
}
