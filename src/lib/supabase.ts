import { createClient } from '@supabase/supabase-js';
import { getConfig } from './config';

export const supabase = createClient(
  getConfig().supabaseUrl,
  getConfig().supabaseAnonKey,
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
);
