import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { AppState, Platform } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
export type Invite = { id: string; owner: boolean; state: 'pending'|'accepted'; other_name: string|null; expires_at: string };
export type PairState = { name: string|null; couple_id?: string|null; partner_name?: string|null; invites?: Invite[] };
type Context = { session: Session|null; loading: boolean; state: PairState|null; error: string; refresh: () => Promise<void> };
const State = createContext<Context|null>(null);
export function SessionProvider({children}: React.PropsWithChildren) {
  const [session,setSession] = useState<Session|null>(null);
  const [loading,setLoading] = useState(true);
  const [snapshot,setSnapshot] = useState<{uid:string;state:PairState}|null>(null);
  const [error,setError] = useState('');
  const seq = useRef(0);
  useEffect(() => {
    const client=supabase;
    if(!client){setLoading(false); return;}
    let alive = true;
    const {data:{subscription}} = client.auth.onAuthStateChange((_event,s) => { if(alive){setSession(s);setLoading(false);} });
    const syncRefresh = (state: string) => { if(Platform.OS !== 'web') { if(state==='active') void client.auth.startAutoRefresh(); else void client.auth.stopAutoRefresh(); } };
    syncRefresh(AppState.currentState ?? 'inactive');
    const appSub = AppState.addEventListener('change', syncRefresh);
    return () => {alive=false;subscription.unsubscribe(); appSub.remove(); if(Platform.OS !== 'web') void client.auth.stopAutoRefresh();};
  },[]);
  const uid = session?.user.id;
  const refresh = useCallback(async () => {
    const request = ++seq.current;
    if (!uid || !supabase) {setSnapshot(null);return;}
    const {data,error:err} = await supabase.rpc('lovas_state');
    if (request !== seq.current) return;
    if(err){setSnapshot(null);setError(err.message);return;}
    setError('');setSnapshot({uid,state:data as PairState});
  },[uid]);
  useEffect(() => { void refresh(); const timer = setInterval(()=>{void refresh();},5000); return () => {++seq.current;clearInterval(timer);}; },[refresh]);
  return <State.Provider value={{session,loading,state:snapshot && snapshot.uid===uid ? snapshot.state : null,error,refresh}}>{children}</State.Provider>;
}
export function useSession(){const ctx=useContext(State);if(!ctx)throw new Error('Missing session provider');return ctx;}
export async function rpc<T=void>(name:string,args:Record<string,unknown>={}){if(!supabase)throw new Error('Backend is not configured');const {data,error}=await supabase.rpc(name,args);if(error)throw error;return data as T;}
