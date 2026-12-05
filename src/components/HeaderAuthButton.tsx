import { useEffect, useState } from 'react';
import { hasKnownUser, isSupabaseConfigured, markKnownUser } from '../lib/auth-hint';

interface Props {
  /** On landing page, display Sign up when visitor has no saved session/account history in browser. */
  detectSignup?: boolean;
}

/** Navbar auth action: shows Keluar when signed in, or Sign in / Sign up rock button for guests. */
export default function HeaderAuthButton({ detectSignup = false }: Props) {
  const [knownUser, setKnownUser] = useState(!detectSignup);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const pressedImg = new Image();
    pressedImg.src = '/button_rock_pressed.png';

    if (detectSignup && hasKnownUser()) {
      setKnownUser(true);
    }

    if (!isSupabaseConfigured()) return;

    let active = true;
    import('../lib/supabase')
      .then(({ supabase }) => supabase.auth.getSession())
      .then(({ data }) => {
        if (!active || !data.session?.user) return;
        markKnownUser();
        setKnownUser(true);
        setSignedIn(true);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [detectSignup]);

  async function logout(): Promise<void> {
    setBusy(true);
    try {
      const { supabase } = await import('../lib/supabase');
      const { error } = await supabase.auth.signOut();
      if (!error) {
        window.location.replace('/login');
        return;
      }
    } catch {
      // Ignore network errors and restore button state.
    }
    setBusy(false);
  }

  if (signedIn) {
    return (
      <button
        type="button"
        onClick={logout}
        disabled={busy}
        className="login-rock-btn login-rock-btn-sm login-rock-btn-inline font-pixel-ui px-3 text-sm font-bold whitespace-nowrap"
      >
        Keluar
      </button>
    );
  }

  const showSignUp = detectSignup && !knownUser;
  const label = showSignUp ? 'Sign up' : 'Sign in';
  const href = showSignUp ? '/login?mode=signup' : '/login';

  return (
    <a
      href={href}
      className="login-rock-btn login-rock-btn-sm login-rock-btn-inline font-pixel-ui px-3 text-sm font-bold whitespace-nowrap"
    >
      {label}
    </a>
  );
}
