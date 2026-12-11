import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = url && anonKey ? createClient(url, anonKey, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true } }) : null;

export function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

/** Redirect target that works on a sub-folder host (GitHub Pages) with HashRouter. */
export function accountRedirectUrl() {
  const base = window.location.href.split('#')[0].split('?')[0];
  return `${base}#/account`;
}

/** Asks Supabase which OAuth providers are switched on, so we never show a dead button. */
export async function enabledProviders(): Promise<Record<string, boolean>> {
  if (!url || !anonKey) return {};
  try {
    const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: anonKey } });
    if (!response.ok) return {};
    const settings = await response.json();
    return settings.external ?? {};
  } catch {
    return {};
  }
}
