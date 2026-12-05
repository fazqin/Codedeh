import { useEffect, useState } from 'react';
import { hasKnownUser, isSupabaseConfigured, markKnownUser } from '../lib/auth-hint';

interface Props {
  /** On landing page, display Sign up when visitor has no saved session/account history in browser. */
  detectSignup?: boolean;
}

/** Navbar Sign in / Sign up rock button that switches to Sign up for unregistered visitors on landing page. */
export default function HeaderAuthButton({ detectSignup = false }: Props) {
  const [knownUser, setKnownUser] = useState(!detectSignup);

  useEffect(() => {
    const pressedImg = new Image();
    pressedImg.src = '/button_rock_pressed.png';

    if (!detectSignup) return;

    if (hasKnownUser()) {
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
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [detectSignup]);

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
