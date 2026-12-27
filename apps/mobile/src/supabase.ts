import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
const url = Platform.OS === 'web' && process.env.EXPO_PUBLIC_LOVAS_DEV_PROXY === '1' && typeof window !== 'undefined' ? window.location.origin : process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
// No persistence in browser previews; native sessions use OS-protected storage.
const storage = {
  getItem: (k: string) => SecureStore.getItemAsync(k),
  setItem: (k: string, v: string) => SecureStore.setItemAsync(k, v),
  removeItem: (k: string) => SecureStore.deleteItemAsync(k),
};
export const supabase = url && key ? createClient(url, key, { auth: {
  ...(Platform.OS === 'web' ? {} : { storage }),
  persistSession: Platform.OS !== 'web', autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce',
}}) : null;
