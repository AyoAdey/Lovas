import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
async function shot(page,name){const folder=process.env.LOVAS_TEST_SHOTS;if(folder){await mkdir(folder,{recursive:true});await page.screenshot({path:join(folder,name+'.png')});}assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'No horizontal page overflow');}
const url=process.env.LOVAS_TEST_WEB_URL??'http://127.0.0.1:8098';
const mail=process.env.LOVAS_TEST_MAIL_URL??'http://127.0.0.1:54324';
for(const endpoint of [url,mail]) assert.ok(['127.0.0.1','localhost'].includes(new URL(endpoint).hostname),'Local test endpoints only');
const browser=await chromium.launch({headless:true});
const run=Date.now();
const errors=[];
async function otp(email){
 for(let i=0;i<50;i++){
  const inbox=await (await fetch(mail+'/api/v1/messages')).json();
  const msg=inbox.messages?.find(m=>m.To?.some(t=>t.Address===email));
  if(msg){const item=await (await fetch(mail+'/api/v1/message/'+msg.ID)).json();const code=(item.Text??'').match(/\b(\d{6})\b/)?.[1]??(item.HTML??'').match(/>(\d{6})</)?.[1];if(code)return code;}
  await new Promise(r=>setTimeout(r,400));
 }
 throw new Error('No local verification code');
}
async function account(label,device){
 const context=await browser.newContext({viewport:device,isMobile:true,hasTouch:true});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const email='lovas-ui-'+run+'-'+label.toLowerCase().replaceAll(' ','-')+'@example.com';
 await page.goto(url);await page.getByLabel('Email address').fill(email);await page.getByRole('button',{name:'Send email code'}).click();
 await page.getByLabel('Email verification code').fill(await otp(email));await page.getByRole('button',{name:'Verify and continue'}).click();
 await page.getByLabel('Display name').fill(label);await page.getByRole('button',{name:'Save profile'}).click();
 await page.getByText('Hi, '+label,{exact:true}).waitFor();return {context,page};
}
try{
 const {page:a}=await account('Partner A',{width:390,height:844});
 const {page:b}=await account('Partner B',{width:412,height:915});
 await a.getByRole('button',{name:'Create private invitation'}).click();
 const code=await a.getByText(/^[0-9a-f]{64}$/).textContent();assert.ok(code);
 await b.getByLabel('Invitation code').fill(code);await b.getByRole('button',{name:'Review invitation'}).click();
 await b.getByText('Invitation from Partner A. Accept only if you recognize them.').waitFor();await b.getByRole('button',{name:'Accept invitation'}).click();
 await b.getByText('Waiting for Partner A to confirm.').waitFor();assert.equal(await b.getByText('Your space together').count(),0);
 await a.getByRole('button',{name:'Refresh status'}).click();await a.getByRole('button',{name:'Confirm partner'}).click();
 await a.getByText('Connected with Partner B.',{exact:false}).waitFor();await b.getByText('Connected with Partner A.',{exact:false}).waitFor({timeout:15000});
 await a.getByTestId('lovas-hero').waitFor();await shot(a,'home');await shot(b,'home-second');console.log('PASS: two isolated browser contexts, real OTP, invitation, dual consent, connected home');
 if(process.argv.includes('--anniversary')){
  await a.getByRole('button',{name:'Next home slide'}).click();await a.getByText('LOOKING FORWARD',{exact:true}).waitFor();await a.getByRole('button',{name:'Next home slide'}).click();await a.getByText('MOMENTS WE KEEP',{exact:true}).waitFor();await a.getByRole('button',{name:'Show Anniversary slide'}).click();
  await a.getByRole('button',{name:'Set or review anniversary'}).click();await a.getByLabel('Relationship start date').fill('2021-04-10');await a.getByRole('button',{name:'Propose anniversary date'}).click();await a.getByText(/Your proposed date:/).waitFor();
  await b.getByRole('button',{name:'Set or review anniversary'}).click();await b.getByRole('button',{name:'Agree to partner’s anniversary'}).waitFor({timeout:15000});await b.getByRole('button',{name:'Agree to partner’s anniversary'}).click();await b.getByText(/^Together since /).waitFor();await a.getByText(/^Together since /).waitFor({timeout:15000});
  await a.getByText('Home',{exact:true}).click();await b.getByText('Home',{exact:true}).click();await a.getByText(/days together · Since/).waitFor();await b.getByText(/days together · Since/).waitFor();await shot(a,'anniversary');await shot(b,'anniversary-second');console.log('PASS: carousel controls and shared anniversary agreement from two accounts');
 }

 if(process.argv.includes('--features')){
  await a.getByRole('button',{name:'Check in',exact:true}).click();await a.getByLabel('Optional shared note').fill('A good day');await a.getByRole('button',{name:'Share Happy'}).click();await b.getByText('Partner A is Happy',{exact:true}).waitFor({timeout:15000});await b.getByText('A good day',{exact:true}).waitFor();await a.getByRole('button',{name:'Withdraw my mood'}).click();await b.getByText('Partner A is Happy',{exact:true}).waitFor({state:'hidden',timeout:15000});
  await a.getByText('Chat',{exact:true}).click();await b.getByText('Chat',{exact:true}).click();
  await a.getByRole('textbox',{name:'Message',exact:true}).fill('Hello from A');await a.getByRole('button',{name:'Send message'}).click();await b.getByText('Hello from A',{exact:true}).waitFor({timeout:15000});
  await b.getByRole('textbox',{name:'Message',exact:true}).fill('Hello from B');await b.getByRole('button',{name:'Send message'}).click();await a.getByText('Hello from B',{exact:true}).waitFor({timeout:15000});
  await shot(a,'chat');console.log('PASS: real mood sharing and two-way chat between accounts');
 }
 if(process.argv.includes('--plans')){
  await a.getByText('Plans',{exact:true}).click();await b.getByText('Plans',{exact:true}).click();
  await a.getByRole('button',{name:'Ideas view'}).click();await shot(a,'ideas');await a.getByRole('button',{name:'Use Coffee walk'}).click();await a.getByLabel('Location (optional)').fill('Park gate');
  const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);const monthChanged=tomorrow.getMonth()!==new Date().getMonth();
  const date=tomorrow.getFullYear()+'-'+String(tomorrow.getMonth()+1).padStart(2,'0')+'-'+String(tomorrow.getDate()).padStart(2,'0');
  await a.getByLabel('Plan date').fill(date);await a.getByLabel('Plan time').fill('19:00');await a.getByRole('button',{name:'Send proposal'}).click();
  await a.getByText('AWAITING PARTNER',{exact:true}).waitFor();await b.getByText('YOUR RESPONSE NEEDED',{exact:true}).waitFor({timeout:15000});
  await a.getByRole('button',{name:'Calendar view'}).click();await b.getByRole('button',{name:'Calendar view'}).click();if(monthChanged){await a.getByRole('button',{name:'Next month'}).click();await b.getByRole('button',{name:'Next month'}).click();}
  assert.equal(await a.getByText('Calendar: Coffee walk',{exact:true}).count(),0);assert.equal(await b.getByText('Calendar: Coffee walk',{exact:true}).count(),0);
  await b.getByRole('button',{name:'Dates view'}).click();await b.getByRole('button',{name:'Accept plan'}).click();await a.getByText('Calendar: Coffee walk',{exact:true}).waitFor({timeout:15000});await b.getByRole('button',{name:'Calendar view'}).click();if(monthChanged) await b.getByRole('button',{name:'Next month'}).click();await b.getByText('Calendar: Coffee walk',{exact:true}).waitFor();await shot(b,'calendar');await a.getByRole('button',{name:'Dates view'}).click();await b.getByRole('button',{name:'Dates view'}).click();
  await a.getByRole('button',{name:'Remind me 1 hour before'}).click();await a.getByText('My reminder: 1 hour before',{exact:true}).waitFor();await b.getByText('My reminder: Off',{exact:true}).waitFor();
  await b.getByRole('button',{name:'Reschedule plan'}).click();await b.getByLabel('Plan time').fill('20:00');await b.getByRole('button',{name:'Send revised proposal'}).click();
  await a.getByText('YOUR RESPONSE NEEDED',{exact:true}).waitFor({timeout:15000});await a.getByRole('button',{name:'Calendar view'}).click();await b.getByRole('button',{name:'Calendar view'}).click();if(monthChanged){await a.getByRole('button',{name:'Next month'}).click();await b.getByRole('button',{name:'Next month'}).click();}await a.getByText('Calendar: Coffee walk',{exact:true}).waitFor({state:'hidden'});await b.getByText('Calendar: Coffee walk',{exact:true}).waitFor({state:'hidden'});await a.getByRole('button',{name:'Dates view'}).click();
  await a.getByRole('button',{name:'Accept plan'}).click();await b.getByText('Calendar: Coffee walk',{exact:true}).waitFor({timeout:15000});await a.getByText('My reminder: Off',{exact:true}).waitFor();
  await a.getByText('Home',{exact:true}).click();await a.waitForURL('**/home');await a.getByTestId('next-confirmed-plan').waitFor();assert.equal(await a.getByTestId('next-confirmed-plan').textContent(),'Coffee walk');await a.getByRole('link',{name:'Open Plans'}).click();
  await a.getByRole('button',{name:'Cancel plan'}).click();await a.getByRole('button',{name:'Confirm cancellation'}).click();await b.getByText('Calendar: Coffee walk',{exact:true}).waitFor({state:'hidden',timeout:15000});
  await b.getByRole('button',{name:'Ideas view'}).click();await b.getByRole('button',{name:'Use Movie night'}).click();await b.getByLabel('Plan date').fill(date);await b.getByLabel('Plan time').fill('21:00');await b.getByRole('button',{name:'Send proposal'}).click();
  await a.getByRole('button',{name:'Decline plan'}).waitFor({timeout:15000});await a.getByRole('button',{name:'Decline plan'}).click();await b.getByText('AWAITING PARTNER',{exact:true}).waitFor({state:'hidden',timeout:15000});await b.getByRole('button',{name:'Show past and closed plans'}).click();await b.getByText('DECLINED',{exact:true}).waitFor();
  console.log('PASS: date idea proposal, bilateral acceptance, confirmed calendar, private reminder, reschedule requires new consent, Home next plan, cancellation and decline');
 }
 if(process.argv.includes('--us')){
  await a.getByRole('tab',{name:'Us',exact:true}).click();await b.getByRole('tab',{name:'Us',exact:true}).click();
  await a.getByLabel('Your daily answer').fill('A private answer');await a.getByRole('button',{name:'Submit my answer'}).click();
  await b.getByText('Partner A has answered. Their response stays hidden until you answer.',{exact:true}).waitFor({timeout:15000});assert.equal(await b.getByText('A private answer',{exact:true}).count(),0);
  await b.getByRole('button',{name:'Skip today'}).click();await b.getByText("You skipped today's question. No pressure; you can still answer today.",{exact:true}).waitFor();assert.equal(await b.getByText('A private answer',{exact:true}).count(),0);
  await a.getByRole('button',{name:'Edit my answer'}).click();await a.getByLabel('Your daily answer').fill('A revised private answer');await a.getByRole('button',{name:'Submit my answer'}).click();await a.getByText('A revised private answer',{exact:true}).waitFor();assert.equal(await b.getByText('A revised private answer',{exact:true}).count(),0);
  await b.getByLabel('Your daily answer').fill('B private answer');await b.getByRole('button',{name:'Submit my answer'}).click();await b.getByText('A revised private answer',{exact:true}).waitFor();await a.getByText('B private answer',{exact:true}).waitFor({timeout:15000});await shot(a,'us');
  await a.getByRole('button',{name:'Add a memory'}).click();await a.getByLabel('Memory title').fill('Rainy day coffee');await a.getByLabel('Memory note').fill('A lovely small moment');await a.getByRole('button',{name:'Share memory'}).click();await b.getByText('Rainy day coffee',{exact:true}).waitFor({timeout:15000});await b.getByText('A lovely small moment',{exact:true}).waitFor();assert.equal(await b.getByRole('button',{name:'Remove my memory'}).count(),0);
  await a.getByRole('button',{name:'Remove my memory'}).click();await a.getByRole('button',{name:'Confirm remove memory'}).click();await b.getByText('Rainy day coffee',{exact:true}).waitFor({state:'hidden',timeout:15000});
  console.log('PASS: questions hide until mutual reveal, skip and revise, shared memory and owner removal');
 }
 if(!process.argv.includes('--us')) await b.getByRole('tab',{name:'Us',exact:true}).click();if(!await b.getByRole('button',{name:'Leave relationship',exact:true}).isVisible())await b.getByRole('button',{name:'Relationship settings',exact:true}).click();await b.getByRole('button',{name:'Leave relationship',exact:true}).click();await b.getByRole('button',{name:'Yes, leave relationship'}).click();
 await b.getByRole('button',{name:'Create private invitation'}).waitFor();await a.getByRole('button',{name:'Create private invitation'}).waitFor({timeout:15000});
 await a.getByText('Your space together').waitFor({state:'hidden'});await a.getByText('Hello from B',{exact:true}).waitFor({state:'hidden'});assert.deepEqual(errors,[]);
 console.log('PASS: unilateral unlink revokes both UI sessions, no page errors');
}catch(error){console.error(error.message);for(const c of browser.contexts())for(const p of c.pages())console.error('Page',p.url(),(await p.locator('body').innerText()).slice(0,600));process.exitCode=1;}
finally{await browser.close();}
