import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAppName, getConfig } from '../src/lib/config';

const ENV_KEYS = [
  'PUBLIC_SUPABASE_URL',
  'PUBLIC_SUPABASE_ANON_KEY',
  'PUBLIC_SITE_URL',
  'PUBLIC_APP_NAME',
] as const;

function setBuildEnv(values: Partial<Record<(typeof ENV_KEYS)[number], string>>) {
  for (const key of ENV_KEYS) {
    const v = values[key];
    if (v === undefined) delete import.meta.env[key];
    else import.meta.env[key] = v;
  }
}

afterEach(() => {
  setBuildEnv({});
  vi.unstubAllGlobals();
});

describe('getConfig', () => {
  it('membaca nilai dari import.meta.env saat dev/build', () => {
    vi.stubGlobal('window', {});
    setBuildEnv({
      PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
      PUBLIC_SUPABASE_ANON_KEY: 'anon',
      PUBLIC_SITE_URL: 'http://localhost:8080',
      PUBLIC_APP_NAME: 'CodeHollow',
    });
    expect(getConfig()).toEqual({
      supabaseUrl: 'https://x.supabase.co',
      supabaseAnonKey: 'anon',
      siteUrl: 'http://localhost:8080',
      appName: 'CodeHollow',
    });
  });

  it('window.__ENV__ (runtime Docker) menimpa nilai build', () => {
    vi.stubGlobal('window', {
      __ENV__: {
        SUPABASE_URL: 'https://runtime.supabase.co',
        SUPABASE_ANON_KEY: 'runtime-anon',
        SITE_URL: 'https://codehollow.example',
        APP_NAME: 'Runtime!',
      },
    });
    expect(getConfig().supabaseUrl).toBe('https://runtime.supabase.co');
    expect(getConfig().appName).toBe('Runtime!');
  });

  it('melempar error yang menyebut nama variabel wajib yang kosong', () => {
    vi.stubGlobal('window', {});
    setBuildEnv({ PUBLIC_SITE_URL: 'http://localhost:8080' });
    expect(() => getConfig()).toThrowError(/PUBLIC_SUPABASE_URL/);
  });

  it('PUBLIC_APP_NAME opsional, default CodeHollow', () => {
    vi.stubGlobal('window', {});
    setBuildEnv({
      PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
      PUBLIC_SUPABASE_ANON_KEY: 'anon',
      PUBLIC_SITE_URL: 'http://localhost:8080',
    });
    expect(getConfig().appName).toBe('CodeHollow');
    expect(getAppName()).toBe('CodeHollow');
  });
});
