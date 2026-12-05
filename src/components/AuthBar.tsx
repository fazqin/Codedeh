import { useEffect, useState } from 'react';
import { markKnownUser } from '../lib/auth-hint';
import { getAppName } from '../lib/config';
import { supabase } from '../lib/supabase';

export default function AuthBar() {
  const [appName, setAppName] = useState(getAppName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setAppName(getAppName());
    markKnownUser();
  }, []);

  async function logout() {
    setBusy(true);
    setError('');
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
    else window.location.replace('/login');
    setBusy(false);
  }

  return (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] px-4 py-2 text-sm text-[var(--pixel-text)] sm:px-6">
      <div className="flex items-center gap-5">
        <a href="/" className="flex items-center gap-3 select-none">
          <img
            src="/Logo.png"
            alt=""
            aria-hidden="true"
            className="size-9 w-auto shrink-0 object-contain select-none sm:size-10"
            style={{ imageRendering: 'pixelated' }}
          />
          <span className="font-pixel-display text-base text-[var(--pixel-accent-soft)] sm:text-lg">{appName}</span>
        </a>
        <nav aria-label="Navigasi utama" className="flex items-center gap-4">
          <a href="/" className="font-pixel-ui text-sm font-medium text-[var(--pixel-text-secondary)] hover:text-[var(--pixel-text)] hover:underline sm:text-base">Beranda</a>
          <a href="/playground" className="font-pixel-ui text-sm font-medium text-[var(--pixel-text-secondary)] hover:text-[var(--pixel-text)] hover:underline sm:text-base">Playground</a>
        </nav>
      </div>
      <div className="flex items-center gap-3">
        {error && <span role="alert" className="text-[var(--pixel-error)]">{error}</span>}
        <button type="button" onClick={logout} disabled={busy} className="stone-btn stone-btn-compact font-pixel-ui px-3 py-1 text-sm font-semibold">Keluar</button>
      </div>
    </header>
  );
}
