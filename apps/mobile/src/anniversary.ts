export type RelationshipDates={agreed_start:string|null;own_proposal:string|null;partner_proposal:string|null};
const DAY=86400000;
const parts=(s:string)=>s.split('-').map(Number);
const midnight=(y:number,m:number,d:number)=>Date.UTC(y,m-1,d);
export function validStartDate(s:string,now=new Date()){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const [y,m,d]=parts(s),today=midnight(now.getFullYear(),now.getMonth()+1,now.getDate()),v=midnight(y,m,d);
 return y>=1900&&Number.isFinite(v)&&new Date(v).toISOString().slice(0,10)===s&&v<=today;
}
export function anniversaryInfo(start:string,now=new Date()){
 const [y,m,d]=parts(start),year=now.getFullYear(),today=midnight(year,now.getMonth()+1,now.getDate());
 const anniversary=(yr:number)=>{const last=new Date(yr,m,0).getDate();return midnight(yr,m,Math.min(d,last));};
 const thisYear=anniversary(year),target=thisYear>=today?thisYear:anniversary(year+1);
 const together=Math.max(0,Math.round((today-midnight(y,m,d))/DAY)),days=Math.max(0,Math.round((target-today)/DAY));
 return {together,days,next:new Date(target).toISOString().slice(0,10)};
}
export const displayDay=(day:string)=>new Date(day+'T12:00:00Z').toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
