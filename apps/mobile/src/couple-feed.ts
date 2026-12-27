import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { rpc, useSession } from './session';
export type Message = {id:string;mine:boolean;body:string;sent_at:string};
export type MoodName = 'Happy'|'Calm'|'Tired'|'Low'|'Stressed';
export type Mood = {mine:boolean;mood:MoodName;note:string|null;shared_at:string;expires_at:string};
export function readableError(e:unknown){return String((e as {message?:string})?.message??'Please try again');}
export function useCoupleFeed<T>(rpcName:'lovas_messages'|'lovas_moods'|'lovas_plans'|'lovas_questions'|'lovas_memories'|'lovas_relationship_dates'){
 const {session,state}=useSession(); const pair=state?.couple_id;const key=pair&&session?.user.id?session.user.id+':'+pair:null;
 const [snapshot,setSnapshot]=useState<{key:string;rows:T[]}|null>(null);
 const [error,setError]=useState(''); const seq=useRef(0); const active=useRef(false);
 const refresh=useCallback(async()=>{
  const id=++seq.current;if(!pair||!key||!active.current)return;
  try{const rows=await rpc<T[]>(rpcName,{p_pair:pair});if(active.current&&id===seq.current){setSnapshot({key,rows});setError('');}}
  catch(e){if(active.current&&id===seq.current){setSnapshot(null);setError(readableError(e));}}
 },[pair,key,rpcName]);
 useFocusEffect(useCallback(()=>{active.current=true;void refresh();const timer=setInterval(()=>void refresh(),3000);return()=>{active.current=false;++seq.current;clearInterval(timer);setSnapshot(null);setError('');};},[refresh]));
 return {rows:snapshot?.key===key?snapshot?.rows??[]:[],ready:!!snapshot&&snapshot.key===key,error,refresh};
}
