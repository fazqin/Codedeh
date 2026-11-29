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
    <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 text-sm">
      <a href="/" className="font-semibold">Codingdeh!</a>
      <div className="flex items-center gap-3">
        {error && <span role="alert" className="text-red-700">{error}</span>}
        <button type="button" onClick={logout} disabled={busy} className="rounded border border-slate-400 px-3 py-1 disabled:opacity-50">Keluar</button>
      </div>
    </div>
  );
}
