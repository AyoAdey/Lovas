import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { trustedWebOrigin } from './web-origin';
const localWeb = Platform.OS === 'web' && process.env.EXPO_PUBLIC_LOVAS_DEV_PROXY === '1' && typeof window !== 'undefined';
// Give each fresh tab/page its own Auth storage key, reusing it only across a PKCE callback.
// This prevents Supabase's BroadcastChannel from sharing sessions between independent tabs.
function hostedStorageKey(): string | null {
  if (Platform.OS !== 'web' || !trustedWebOrigin()) return null;
  try {
    const marker='lovas-pkce-tab';
    const returning=window.location.pathname === '/auth/callback' && (window.location.search.length > 0 || window.location.hash.length > 0);
    let id=returning ? window.sessionStorage.getItem(marker) : null;
    if (!id || !/^[0-9a-f-]{36}$/.test(id)) id=window.crypto.randomUUID();
    window.sessionStorage.setItem(marker,id);
    return 'lovas-web-'+id;
  } catch {return null;}
}
const hostedKey=hostedStorageKey();
const hostedWeb=!!hostedKey;
const url = localWeb ? window.location.origin : Platform.OS !== 'web' || hostedWeb ? process.env.EXPO_PUBLIC_SUPABASE_URL : undefined;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
// Native sessions use OS-protected storage. Hosted web persists only the one-time PKCE verifier in the current tab; tokens stay in memory.
const storage = {
  getItem: (k: string) => SecureStore.getItemAsync(k),
  setItem: (k: string, v: string) => SecureStore.setItemAsync(k, v),
  removeItem: (k: string) => SecureStore.deleteItemAsync(k),
};
const memory = new Map<string, string>();
const verifierKey = (k: string) => k.endsWith('-code-verifier');
const webStorage = {
  getItem: (k: string) => verifierKey(k) ? window.sessionStorage.getItem(k) : memory.get(k) ?? null,
  setItem: (k: string, v: string) => { if (verifierKey(k)) window.sessionStorage.setItem(k,v); else memory.set(k,v); },
  removeItem: (k: string) => { if (verifierKey(k)) window.sessionStorage.removeItem(k); else memory.delete(k); },
};
export const supabase = url && key ? createClient(url, key, { auth: {
  ...(Platform.OS === 'web' ? hostedWeb ? { storage: webStorage, storageKey: hostedKey! } : {} : { storage }),
  persistSession: Platform.OS !== 'web' || hostedWeb, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce',
}}) : null;
