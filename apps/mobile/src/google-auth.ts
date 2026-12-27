import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase';
import { GOOGLE_REDIRECT, readGoogleCode, readWebGoogleCode } from './oauth-callback';
import { trustedWebOrigin } from './web-origin';

// Synthetic preview remains separate. Hosted web is enabled only at the configured origin.
export const googleAuthEnabled = (Platform.OS !== 'web' || !!trustedWebOrigin()) && !!supabase && process.env.EXPO_PUBLIC_LOVAS_GOOGLE_AUTH === '1' && process.env.EXPO_PUBLIC_LOVAS_DEV_PROXY !== '1' && /^https:///.test(process.env.EXPO_PUBLIC_SUPABASE_URL ?? '');
let inFlight = false;
export async function signInWithGoogle(): Promise<void> {
  if (!supabase || !googleAuthEnabled) throw new Error('Google sign-in is not configured for this build.');
  if (inFlight) return;
  inFlight = true;
  try {
    const redirectTo = Platform.OS === 'web' ? trustedWebOrigin() + '/auth/callback' : GOOGLE_REDIRECT;
    const { data, error } = await supabase.auth.signInWithOAuth({provider:'google', options:{redirectTo, skipBrowserRedirect:true, scopes:'openid email profile', queryParams:{prompt:'select_account'}}});
    if (error || !data.url) throw new Error('Could not start Google sign-in. Please try again.');
    if (Platform.OS === 'web') { window.location.assign(data.url); return; }
    const result = await WebBrowser.openAuthSessionAsync(data.url, GOOGLE_REDIRECT);
    if (result.type !== 'success') return; // cancelled/dismissed: nothing is signed in
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(readGoogleCode(result.url));
    if (exchangeError) throw new Error('Could not finish Google sign-in. Please try again.');
  } finally { inFlight = false; }
}

let webExchange: Promise<void> | undefined;
export function finishWebGoogleSignIn(): Promise<void> {
  if (webExchange) return webExchange;
  webExchange = (async () => {
    const origin = trustedWebOrigin();
    if (!origin || !supabase || Platform.OS !== 'web') throw new Error('Google sign-in is not configured for this browser.');
    const raw = window.location.href;
    // Remove the temporary code or error from the URL before any network request.
    window.history.replaceState(window.history.state, '', '/auth/callback');
    const code = readWebGoogleCode(raw, origin);
    const {error} = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw new Error('Could not finish Google sign-in. Please try again.');
  })();
  return webExchange;
}
