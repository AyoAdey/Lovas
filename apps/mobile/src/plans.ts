export type Plan = {id:string;revision:number;status:'proposed'|'confirmed'|'declined'|'cancelled';mine:boolean;title:string;starts_at:string;timezone:string;location:string|null;note:string|null;reminder_minutes:15|60|1440|null};
export const dateIdeas=[{title:'Coffee walk',detail:'Take a walk and try a new coffee spot.'},{title:'Movie night',detail:'Pick a movie, make snacks and settle in.'},{title:'Cook together',detail:'Make a meal neither of you has tried.'},{title:'Picnic',detail:'Pack something simple and find a quiet park.'}];
export function localDateKey(date:Date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
export function localTime(date:Date){return String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0');}
export function localZone(){return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}
export function parseLocalPlan(date:string,time:string,now=Date.now()){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time))throw new Error('Enter date YYYY-MM-DD and time HH:MM (24-hour).');
 const [y,m,d]=date.split('-').map(Number),[h,min]=time.split(':').map(Number);const result=new Date(y,m-1,d,h,min,0,0);
 if(!Number.isFinite(result.getTime())||result.getFullYear()!==y||result.getMonth()!==m-1||result.getDate()!==d||result.getHours()!==h||result.getMinutes()!==min)throw new Error('Choose a valid date and local time.');
 if(result.getTime()<=now)throw new Error('Choose a future date and time.');return result.toISOString();
}
export function formatPlanDate(iso:string){return new Date(iso).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});}
export function upcomingPlans(plans:Plan[],now=Date.now()){return plans.filter(p=>p.status==='confirmed'&&new Date(p.starts_at).getTime()>now).sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at));}
export function reminderDue(plan:Plan,now=Date.now()){const start=Date.parse(plan.starts_at);return plan.status==='confirmed'&&plan.reminder_minutes!==null&&now<start&&now>=start-plan.reminder_minutes*60000;}
export function monthDays(year:number,month:number){const offset=new Date(year,month,1).getDay();const count=new Date(year,month+1,0).getDate();return [...Array.from({length:offset},()=>null),...Array.from({length:count},(_,i)=>new Date(year,month,i+1))];}
