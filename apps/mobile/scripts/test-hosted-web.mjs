// Exercise the exported web build with an isolated browser and mocked OAuth, never with real Google credentials.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const origin=process.env.EXPO_PUBLIC_LOVAS_WEB_ORIGIN;
const backend=process.env.EXPO_PUBLIC_SUPABASE_URL;
const local=process.env.LOVAS_TEST_LOCAL_URL??'http://127.0.0.1:8082';
assert(origin?.startsWith('https://')&&backend?.startsWith('https://'));
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const ctxt=await browser.newContext();
let authUrl, exchange, exchangeCount=0;
await ctxt.route(origin+'/**', async route=>{
 const u=new URL(route.request().url());const r=await fetch(local+u.pathname+u.search);await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});
});
await ctxt.route(backend+'/**',async route=>{
 const u=new URL(route.request().url());
 if(u.pathname==='/auth/v1/authorize'){authUrl=u;return route.fulfill({status:200,contentType:'text/html',body:'<h1>Mock Google only</h1>'});}
 if(u.pathname==='/auth/v1/token'){exchangeCount++;exchange=route.request().postDataJSON();return route.fulfill({status:400,contentType:'application/json',headers:{'access-control-allow-origin':origin},body:JSON.stringify({message:'Expected mock rejection'})});}
 return route.fulfill({status:404,contentType:'application/json',body:'{}'});
});
try {
 const page=await ctxt.newPage(); await page.goto(origin);
 await page.getByRole('button',{name:'Continue with Google'}).waitFor();assert.equal(await page.getByRole('button',{name:'Send email code'}).count(),0);
 const tabMarker=await page.evaluate(()=>sessionStorage.getItem('lovas-pkce-tab'));assert(tabMarker);
 const other=await ctxt.newPage();await other.goto(origin);await other.getByRole('button',{name:'Continue with Google'}).waitFor();assert.notEqual(await other.evaluate(()=>sessionStorage.getItem('lovas-pkce-tab')),tabMarker);
 await page.getByRole('button',{name:'Continue with Google'}).click();await page.waitForURL(backend+'/auth/v1/authorize?**');assert.equal(authUrl.searchParams.get('provider'),'google');assert.equal(authUrl.searchParams.get('redirect_to'),origin+'/auth/callback');assert.equal(authUrl.searchParams.get('code_challenge_method'),'s256');
 await page.goto(origin+'/auth/callback?code=synthetic-code'); await page.getByRole('button',{name:'Return to sign-in'}).waitFor(); await page.waitForURL(origin+'/auth/callback');assert.equal(new URL(page.url()).search,'');assert.equal(exchangeCount,1);assert.equal(exchange.auth_code,'synthetic-code');assert.equal(createHash('sha256').update(exchange.code_verifier).digest('base64url'),authUrl.searchParams.get('code_challenge'));
 assert.equal(await page.evaluate(()=>localStorage.length),0);
 await other.goto(origin+'/auth/callback?code=one&code=two');await other.getByRole('button',{name:'Return to sign-in'}).waitFor();assert.equal(exchangeCount,1);await other.waitForURL(origin+'/auth/callback');assert.equal(new URL(other.url()).search,'');
 const direct=await fetch(local+'/auth/v1/otp',{method:'POST'});assert.equal(direct.status,405);const read=await fetch(local+'/rest/v1/rpc/lovas_state');assert.equal(read.status,404);
 console.log('Hosted web OAuth isolation, PKCE and callback rejection checks passed.');
}finally{await browser.close();}
