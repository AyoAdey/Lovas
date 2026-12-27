import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase';
import { GOOGLE_REDIRECT, readGoogleCode } from './oauth-callback';

// Keep the existing private browser preview synthetic and separate from real test accounts.
export const googleAuthEnabled = Platform.OS !== 'web' && !!supabase && process.env.EXPO_PUBLIC_LOVAS_GOOGLE_AUTH === '1' && process.env.EXPO_PUBLIC_LOVAS_DEV_PROXY !== '1' && /^https:///.test(process.env.EXPO_PUBLIC_SUPABASE_URL ?? '');
let inFlight = false;
export async function signInWithGoogle(): Promise<void> {
  if (!supabase || !googleAuthEnabled) throw new Error('Google sign-in is not configured for this build.');
  if (inFlight) return;
  inFlight = true;
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({provider:'google', options:{redirectTo:GOOGLE_REDIRECT, skipBrowserRedirect:true, scopes:'openid email profile', queryParams:{prompt:'select_account'}}});
    if (error || !data.url) throw new Error('Could not start Google sign-in. Please try again.');
    const result = await WebBrowser.openAuthSessionAsync(data.url, GOOGLE_REDIRECT);
    if (result.type !== 'success') return; // cancelled/dismissed: nothing is signed in
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(readGoogleCode(result.url));
    if (exchangeError) throw new Error('Could not finish Google sign-in. Please try again.');
  } finally { inFlight = false; }
}
