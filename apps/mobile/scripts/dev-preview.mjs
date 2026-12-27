// Local synthetic-account development preview. Never deploy this proxy publicly.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
const port=Number(process.env.LOVAS_PREVIEW_PORT??8081);
const root=resolve(process.argv[2]??'dist');
const origins=new Set(['http://127.0.0.1:'+port,'http://localhost:'+port]);
if(process.env.CODESPACE_NAME&&process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN) origins.add('https://'+process.env.CODESPACE_NAME+'-'+port+'.'+process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN);
const auth=new Map([['/auth/v1/otp','POST'],['/auth/v1/verify','POST'],['/auth/v1/token','POST'],['/auth/v1/logout','POST'],['/auth/v1/user','GET']]);
const rpcs=new Set(['lovas_profile','lovas_state','lovas_create_invite','lovas_preview_invite','lovas_accept_invite','lovas_confirm_invite','lovas_cancel_invite','lovas_leave','lovas_messages','lovas_send_message','lovas_moods','lovas_share_mood','lovas_withdraw_mood','lovas_plans','lovas_plan_propose','lovas_plan_reschedule','lovas_plan_respond','lovas_plan_cancel','lovas_plan_reminder','lovas_questions','lovas_question_answer','lovas_memories','lovas_memory_add','lovas_memory_remove','lovas_relationship_dates','lovas_relationship_date_set']);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf'};
function fail(res,status,msg){res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify({message:msg}));}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 try{
  const url=new URL(req.url??'/','http://127.0.0.1');
  if(url.pathname.startsWith('/auth/v1/')||url.pathname.startsWith('/rest/v1/')){
   // Codespaces forwards same-origin HTTPS requests with Origin rewritten to localhost.
   // Accept that exact rewrite only when the browser also supplies the private preview's referer.
   const forwardedOrigin=process.env.CODESPACE_NAME&&process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN?'https://'+process.env.CODESPACE_NAME+'-'+port+'.'+process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:null;
   const rewritten=!!forwardedOrigin&&req.headers.origin==='https://localhost:'+port&&req.headers.host==='localhost:'+port&&req.headers['sec-fetch-site']==='same-origin'&&typeof req.headers.referer==='string'&&new URL(req.headers.referer).origin===forwardedOrigin;
   if(req.headers.origin&&!origins.has(req.headers.origin)&&!rewritten)return fail(res,403,'Unexpected origin');
   if(req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site']))return fail(res,403,'Same-origin API requests only');
   const rpcName=url.pathname.startsWith('/rest/v1/rpc/')?url.pathname.slice('/rest/v1/rpc/'.length):'';
   if(!(auth.get(url.pathname)===req.method||(req.method==='POST'&&rpcs.has(rpcName))))return fail(res,404,'Endpoint not enabled in development preview');
   let bytes=0;const chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>64000)return fail(res,413,'Request too large');chunks.push(chunk);}
   const body=Buffer.concat(chunks);
   // The mail catcher is local, but prevent accidental use of personal email addresses.
   if(['/auth/v1/otp','/auth/v1/verify'].includes(url.pathname)){
    let data;try{data=JSON.parse(body.toString('utf8'));}catch{return fail(res,400,'Expected JSON');}
    if(typeof data.email!=='string'||!data.email.toLowerCase().endsWith('@example.com'))return fail(res,400,'Use a fictional @example.com email in this development preview');
   }
   const headers={};for(const k of ['authorization','apikey','content-type','accept','x-client-info','x-supabase-api-version','prefer']){const v=req.headers[k];if(typeof v==='string')headers[k]=v;}
   const upstream=await fetch('http://127.0.0.1:54321'+url.pathname+url.search,{method:req.method,headers,body:body.length?body:undefined,redirect:'manual',signal:AbortSignal.timeout(10000)});
   const contentType=upstream.headers.get('content-type');if(contentType)res.setHeader('Content-Type',contentType);
   res.statusCode=upstream.status;res.end(Buffer.from(await upstream.arrayBuffer()));return;
  }
  if(!['GET','HEAD'].includes(req.method??''))return fail(res,405,'Method not allowed');
  let path=resolve(root,'.'+decodeURIComponent(url.pathname));if(path!==root&&!path.startsWith(root+sep))return fail(res,403,'Invalid path');
  try{if((await stat(path)).isDirectory())path=resolve(path,'index.html');await stat(path);}catch{if(extname(path))return fail(res,404,'Not found');path=resolve(root,'index.html');}
  const content=await readFile(path);res.setHeader('Content-Type',types[extname(path)]??'application/octet-stream');res.end(req.method==='HEAD'?undefined:content);
 }catch{if(!res.headersSent)fail(res,502,'Development server unavailable');else res.end();}
});
server.listen(port,'127.0.0.1',()=>console.log('Lovas local preview listening on '+port+'. Keep the forwarded port private.'));
