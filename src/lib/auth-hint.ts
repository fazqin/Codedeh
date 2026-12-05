const KNOWN_USER_STORAGE_KEY = 'codehollow:known_user';

/** Tandai bahwa pengguna pernah masuk atau mendaftar di browser ini. */
export function markKnownUser(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KNOWN_USER_STORAGE_KEY, '1');
  } catch {
    // Abaikan bila penyimpanan lokal diblokir browser.
  }
}

/** Periksa apakah browser ini memiliki riwayat akun yang pernah terdaftar/masuk. */
export function hasKnownUser(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(KNOWN_USER_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Periksa apakah variabel lingkungan Supabase sudah tersedia di client sebelum memanggil SDK. */
export function isSupabaseConfigured(): boolean {
  if (typeof window !== 'undefined' && window.__ENV__?.SUPABASE_URL && window.__ENV__?.SUPABASE_ANON_KEY) {
    return true;
  }
  return Boolean(import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_ANON_KEY);
}
