import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = url && anonKey ? createClient(url, anonKey, { auth: { flowType: 'implicit', detectSessionInUrl: true, persistSession: true } }) : null;

export function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

/** Redirect target for email/OAuth links. Supabase appends the session in the hash; main.tsx hands it to the client, then opens #/account. */
export function accountRedirectUrl() {
  return window.location.href.split('#')[0].split('?')[0];
}

/** True when the page was opened from a sign-in link (works even on another device: no stored verifier needed). */
export function isAuthCallback() {
  return /(^|[#&])(access_token|error_description)=/.test(window.location.hash);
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
