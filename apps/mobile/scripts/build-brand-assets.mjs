import { readFile, mkdir } from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
const root=resolve(import.meta.dirname,'../../..'),out=resolve(import.meta.dirname,'../assets/brand');
await mkdir(out,{recursive:true});
const source=await readFile(resolve(root,'app.js'),'utf8');
const icons=['home','chat','heart','cal','us','gear','send','lock','check','plus','right','flame','gift','pin','Happy','Calm','Tired','Low','Stressed'];
const browser=await chromium.launch({headless:true});
try{const page=await browser.newPage({viewport:{width:240,height:100},deviceScaleFactor:3});
 for(const name of icons){const match=source.match(new RegExp("(?:^|\\n)\\s*"+name+": '([^']+)'"));if(!match){if(['Happy','Calm','Tired','Low','Stressed'].includes(name))continue;throw Error('Missing icon '+name);}
 await page.setContent('<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#271c2b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:block">'+match[1]+'</svg></body>');
 await page.locator('svg').screenshot({path:resolve(out,name+'.png'),omitBackground:true});}
 const font=(await readFile(resolve(root,'fonts/dancing-script-500.woff2'))).toString('base64');
 await page.setContent('<style>@font-face{font-family:Lovas;src:url(data:font/woff2;base64,'+font+')}body{margin:0;background:transparent}#brand{display:inline-block;color:#271c2b;font:500 42px/1.25 Lovas;letter-spacing:-1.8px;padding:2px 7px 4px}</style><span id="brand">Lovas</span>');await page.evaluate(()=>document.fonts.ready);await page.locator('#brand').screenshot({path:resolve(out,'wordmark.png'),omitBackground:true});
 const photo=(await readFile(resolve(root,'couple.png'))).toString('base64');await page.setViewportSize({width:358,height:291});await page.setContent('<body style="margin:0"><div id="cover" style="width:358px;height:291px;background:linear-gradient(transparent 28%,#210f1870 53%,#190d19eb),url(data:image/png;base64,'+photo+') center 34%/cover,#432632"></div></body>');await page.locator('#cover').screenshot({path:resolve(out,'cover.png')});
}finally{await browser.close();}
