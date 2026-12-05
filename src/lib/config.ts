/**
 * Satu-satunya file yang boleh membaca environment.
 * Produksi/Docker: window.__ENV__ (ditulis entrypoint ke /env.js).
 * Dev/build statis: import.meta.env.PUBLIC_*.
 */

declare global {
  interface Window {
    __ENV__?: {
      SUPABASE_URL?: string;
      SUPABASE_ANON_KEY?: string;
      SITE_URL?: string;
      APP_NAME?: string;
    };
  }
}

export interface AppConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  siteUrl: string;
  appName: string;
}

const DEFAULT_APP_NAME = 'CodeHollow';

function required(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`${name} belum diisi. Lengkapi di .env lalu jalankan ulang.`);
  }
  return value;
}

/** Mengembalikan nama platform dari window.__ENV__.APP_NAME, PUBLIC_APP_NAME, atau default. */
export function getAppName(): string {
  const runtime = typeof window !== 'undefined' ? window.__ENV__ : undefined;
  return runtime?.APP_NAME || import.meta.env.PUBLIC_APP_NAME || DEFAULT_APP_NAME;
}

export function getConfig(): AppConfig {
  const runtime = typeof window !== 'undefined' ? window.__ENV__ : undefined;
  return {
    supabaseUrl: required(
      runtime?.SUPABASE_URL ?? import.meta.env.PUBLIC_SUPABASE_URL,
      'PUBLIC_SUPABASE_URL',
    ),
    supabaseAnonKey: required(
      runtime?.SUPABASE_ANON_KEY ?? import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
      'PUBLIC_SUPABASE_ANON_KEY',
    ),
    siteUrl: required(
      runtime?.SITE_URL ?? import.meta.env.PUBLIC_SITE_URL,
      'PUBLIC_SITE_URL',
    ),
    appName: getAppName(),
  };
}
