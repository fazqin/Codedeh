import { useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function AuthGuard() {
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && !data.session) window.location.replace('/login');
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && !session) window.location.replace('/login');
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return null;
}
