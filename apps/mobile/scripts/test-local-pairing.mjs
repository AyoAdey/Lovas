import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
const url=process.env.LOVAS_TEST_SUPABASE_URL ?? 'http://127.0.0.1:54321';
const mail=process.env.LOVAS_TEST_MAIL_URL ?? 'http://127.0.0.1:54324';
const key=process.env.LOVAS_TEST_ANON_KEY;
for(const endpoint of [url,mail]) assert.ok(['127.0.0.1','localhost'].includes(new URL(endpoint).hostname),'Use only an isolated local development service');
assert.ok(key,'Set LOVAS_TEST_ANON_KEY to the local public/anon key');
const run=Date.now();
async function account(label){
 const email='lovas-'+run+'-'+label.toLowerCase().replaceAll(' ','-')+'@example.com';
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {error}=await client.auth.signInWithOtp({email});if(error)throw error;
 let code;
 for(let i=0;i<30&&!code;i++){
  const inbox=await (await fetch(mail+'/api/v1/messages')).json();
  const msg=inbox.messages?.find(m=>m.To?.some(t=>t.Address===email));
  if(msg){const item=await (await fetch(mail+'/api/v1/message/'+msg.ID)).json();code=(item.Text??'').match(/\b(\d{6})\b/)?.[1]??(item.HTML??'').match(/>(\d{6})</)?.[1];}
  if(!code)await new Promise(r=>setTimeout(r,500));
 }
 assert.ok(code,'No OTP delivered to local mail catcher');
 const {data,error:verifyError}=await client.auth.verifyOtp({email,token:code,type:'email'});if(verifyError)throw verifyError;assert.ok(data.session);
 await rpc(client,'lovas_profile',{name:label});return client;
}
async function rpc(client,name,args={}){const {data,error}=await client.rpc(name,args);if(error)throw error;return data;}
const a=await account('Partner A'), b=await account('Partner B');
const code=await rpc(a,'lovas_create_invite');assert.equal(code.length,64);
assert.equal((await rpc(b,'lovas_preview_invite',{code})).owner_name,'Partner A');
await rpc(b,'lovas_accept_invite',{code});
assert.equal((await rpc(b,'lovas_state')).couple_id,null);
const pending=await rpc(a,'lovas_state');assert.equal(pending.couple_id,null);
await assert.rejects(()=>rpc(b,'lovas_confirm_invite',{invite_id:pending.invites[0].id}));
const pair=await rpc(a,'lovas_confirm_invite',{invite_id:pending.invites[0].id});
assert.equal((await rpc(a,'lovas_state')).partner_name,'Partner B');
assert.equal((await rpc(b,'lovas_state')).couple_id,pair);
assert.ok((await a.from('couple_members').select('*')).error,'Direct access must be denied');
const unauth=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
await assert.rejects(()=>rpc(unauth,'lovas_state'));
await rpc(b,'lovas_leave');assert.equal((await rpc(a,'lovas_state')).couple_id,null);assert.equal((await rpc(b,'lovas_state')).couple_id,null);
await a.auth.signOut();await b.auth.signOut();
console.log('PASS: real local email OTP, independent sessions, invitation consent, direct/anonymous denial, mutual unlink');
