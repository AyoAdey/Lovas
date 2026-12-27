import React,{useRef,useState} from 'react';
import {View,StyleSheet,Text} from 'react-native';
import { useSession,rpc } from '../../src/session';
import { useCoupleFeed,readableError,type Mood,type MoodName } from '../../src/couple-feed';
import {Screen,Heading,Body,Card,Field,Button,ErrorText,colors} from '../../src/ui';
const moods:MoodName[]=['Happy','Calm','Tired','Low','Stressed'];
export default function Home(){const {state,session}=useSession();if(!state?.couple_id||!session)return null;return <HomeContent key={session.user.id+':'+state.couple_id} pair={state.couple_id} name={state.name??'there'} partner={state.partner_name??'Your partner'}/>;}
function HomeContent({pair,name,partner}:{pair:string;name:string;partner:string}){
 const{rows,ready,error,refresh}=useCoupleFeed<Mood>('lovas_moods');const own=rows.find(m=>m.mine),other=rows.find(m=>!m.mine);const[note,setNote]=useState(''),[busy,setBusy]=useState(false),[actionError,setActionError]=useState('');const running=useRef(false);
 async function act(fn:()=>Promise<unknown>){if(running.current)return;running.current=true;setBusy(true);setActionError('');try{await fn();setNote('');await refresh();}catch(e){setActionError(readableError(e))}finally{running.current=false;setBusy(false);}}
 return <Screen><Heading>Hi, {name}</Heading><Card><Text style={styles.kicker}>YOUR LOVAS SPACE</Text><Heading>Your space together</Heading><Body>Connected with {partner}. Your partner confirmed the invitation.</Body></Card>
 <Card><Text style={styles.kicker}>THEIR CHECK-IN</Text>{other?<><Text style={styles.mood}>{partner} is {other.mood}</Text>{other.note?<Body>{other.note}</Body>:null}<Body>Shared {new Date(other.shared_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</Body></>:<Body>{ready?'No mood shared right now.':'Checking for a shared mood…'}</Body>}</Card>
 <Card><Text style={styles.kicker}>YOUR CHECK-IN</Text><Heading>How are you feeling?</Heading><Body>Share only what you want your partner to see. A check-in expires after 24 hours and you can withdraw it anytime.</Body>{own?<><Text style={styles.mood}>You shared: {own.mood}</Text>{own.note?<Body>{own.note}</Body>:null}<Button label='Withdraw my mood' secondary disabled={busy} onPress={()=>void act(()=>rpc('lovas_withdraw_mood',{p_pair:pair}))}/></>:null}
 <Field accessibilityLabel='Optional shared note' placeholder='Add a note (optional)' value={note} onChangeText={setNote} maxLength={200} editable={!busy} multiline/>
 <View style={styles.choices}>{moods.map(m=><View key={m} style={styles.choice}><Button label={'Share '+m} secondary disabled={busy} onPress={()=>void act(()=>rpc('lovas_share_mood',{p_pair:pair,p_mood:m,p_note:note}))}/></View>)}</View><ErrorText message={actionError||error}/></Card><Body>Check-ins update while the app is open.</Body></Screen>;
}
const styles=StyleSheet.create({kicker:{color:colors.accent,fontSize:12,letterSpacing:1.1,fontWeight:'700'},mood:{fontSize:20,fontWeight:'600',color:colors.ink},choices:{flexDirection:'row',flexWrap:'wrap',gap:8},choice:{minWidth:130,flexGrow:1}});
