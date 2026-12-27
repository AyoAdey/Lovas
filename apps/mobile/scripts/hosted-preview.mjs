// Static-only hosted backend preview. Keep its Codespaces port private.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
const port=Number(process.env.LOVAS_HOSTED_PORT??8082);
const root=resolve(process.argv[2]??'dist');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store'); res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('Referrer-Policy','no-referrer'); res.setHeader('X-Frame-Options','DENY'); res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
  try {
    if (!['GET','HEAD'].includes(req.method??'')) {res.writeHead(405);return res.end();}
    const url=new URL(req.url??'/','http://127.0.0.1');
    if (url.pathname.startsWith('/auth/v1/') || url.pathname.startsWith('/rest/v1/')) {res.writeHead(404);return res.end();}
    let file=resolve(root,'.'+decodeURIComponent(url.pathname));
    if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);return res.end();}
    try {if((await stat(file)).isDirectory())file=resolve(file,'index.html');await stat(file);}catch{if(extname(file)){res.writeHead(404);return res.end();}file=resolve(root,'index.html');}
    const content=await readFile(file); res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');return res.end(req.method==='HEAD'?undefined:content);
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
server.listen(port,'127.0.0.1',()=>console.log('Lovas hosted web preview listening on '+port+'. Keep this port private.'));
