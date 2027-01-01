/* Pure ledger model; usable in both the browser and Node tests. */
(function(root){'use strict';
const KEY='2lakh-chitti-fork-ledger-v2';
const LEGACY_KEY='2lakh-chitti-payments-v1';
const defaults=()=>({version:2,plan:{name:'2 Lakhs Chitti',start:'2027-01',months:20,base:10000,after:12000,firstPayout:190000,step:2000,firstPayoutMonths:2},members:[],payments:[],payouts:[]});
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:0}).format(n);
const amount=n=>Math.round(n*100)/100;
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const monthLabel=(start,i)=>{const [y,m]=start.split('-').map(Number);return new Date(Date.UTC(y,m-1+i,1)).toLocaleDateString('en-IN',{month:'short',year:'numeric',timeZone:'UTC'});};
const currentMonth=(plan,today=new Date())=>{const [y,m]=plan.start.split('-').map(Number);return Math.max(0,Math.min(plan.months-1,(today.getFullYear()-y)*12+today.getMonth()-m+1));};
const dateToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const scheduled=(plan,i)=>amount(plan.firstPayout+plan.step*Math.max(0,i-(plan.firstPayoutMonths??1)+1));
const payoutFor=(s,memberId)=>s.payouts.find(p=>p.memberId===memberId);
const due=(s,memberId,i)=>{const p=payoutFor(s,memberId);return p&&i>p.month?s.plan.after:s.plan.base;};
const paymentFor=(s,memberId,i)=>s.payments.find(p=>p.memberId===memberId&&p.month===i);
const paid=(s,memberId,i)=>paymentFor(s,memberId,i)?.amount??0;
const status=(d,p)=>p>d?'Overpaid':p===d?'Paid':p>0?'Partial':'Pending';
const monthly=(s,i)=>s.members.reduce((a,m)=>{let d=due(s,m.id,i),p=paid(s,m.id,i);return{due:amount(a.due+d),paid:amount(a.paid+p),pending:amount(a.pending+Math.max(0,d-p)),complete:a.complete+(p>=d?1:0),over:amount(a.over+Math.max(0,p-d))};},{due:0,paid:0,pending:0,complete:0,over:0});
const memberTotals=(s,id,through=s.plan.months-1)=>{let d=0,p=0,o=0;for(let i=0;i<=through;i++){const x=due(s,id,i),y=paid(s,id,i);d+=x;p+=y;o+=Math.max(0,x-y)}return{due:amount(d),paid:amount(p),pending:amount(o)}};
const calc=(plan,i,actual=scheduled(plan,i))=>{const before=amount(plan.base*(i+1)),remaining=amount(plan.after*(plan.months-i-1)),total=amount(before+remaining);return {payout:actual,before,remaining,total,net:amount(actual-total)};};
const isMoney=(x,positive=false)=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1000000000&&(!positive||x>0)&&Math.abs(x*100-Math.round(x*100))<1e-5;
const isText=(x,n=250)=>typeof x==='string'&&x.length<=n;
const isDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
const assert=(condition,message)=>{if(!condition)throw Error(message)};
function validate(s){assert(s&&typeof s==='object'&&s.version===2,'Unsupported backup format.');const p=s.plan;assert(p&&isText(p.name,80)&&p.name.trim()&&typeof p.start==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(p.start)&&Number(p.start.slice(0,4))>=1900&&Number(p.start.slice(0,4))<=2200&&Number.isInteger(p.months)&&p.months>=1&&p.months<=120,'Invalid plan name, start month or duration.');assert(p.firstPayoutMonths===undefined||(Number.isInteger(p.firstPayoutMonths)&&p.firstPayoutMonths>=1&&p.firstPayoutMonths<=p.months),'Invalid number of months at the initial payout.');assert(isMoney(p.base,true)&&isMoney(p.after,true)&&isMoney(p.firstPayout,true)&&isMoney(p.step)&&isMoney(scheduled(p,p.months-1),true),'Invalid plan amounts.');assert(Array.isArray(s.members)&&s.members.length<=p.months,'Member count exceeds plan capacity.');const members=new Set();for(const m of s.members){assert(m&&isText(m.id,100)&&m.id&&!members.has(m.id)&&isText(m.name,80)&&m.name.trim()&&isText(m.contact,80)&&isText(m.notes,500),'Invalid or duplicate member.');members.add(m.id)}assert(Array.isArray(s.payments)&&s.payments.length<=p.months*p.months,'Invalid payments list.');const payments=new Set();const validMonth=m=>Number.isInteger(m)&&m>=0&&m<p.months;for(const x of s.payments){const k=`${x?.memberId}:${x?.month}`;assert(x&&members.has(x.memberId)&&validMonth(x.month)&&!payments.has(k)&&isMoney(x.amount,true)&&(x.date===''||isDate(x.date))&&isText(x.reference,120)&&isText(x.notes,500),'Invalid or duplicate payment.');payments.add(k)}assert(Array.isArray(s.payouts)&&s.payouts.length<=p.months,'Invalid payouts list.');const paidMembers=new Set(),paidMonths=new Set();for(const x of s.payouts){assert(x&&members.has(x.memberId)&&validMonth(x.month)&&!paidMembers.has(x.memberId)&&!paidMonths.has(x.month)&&isMoney(x.amount,true)&&isDate(x.date)&&isText(x.reference,120)&&isText(x.notes,500),'Invalid payout or duplicate member/month.');paidMembers.add(x.memberId);paidMonths.add(x.month)}return s;}
function clean(s){validate(s);const {name,start,months,base,after,firstPayout,step,firstPayoutMonths=1}=s.plan;return {version:2,plan:{name,start,months,base,after,firstPayout,step,firstPayoutMonths},members:s.members.map(({id,name,contact,notes})=>({id,name,contact,notes})),payments:s.payments.map(({memberId,month,amount,date,reference,notes})=>({memberId,month,amount,date,reference,notes})),payouts:s.payouts.map(({memberId,month,amount,date,reference,notes})=>({memberId,month,amount,date,reference,notes}))};}
// The legacy tracker only stored paid flags and dates, not amounts or member identities.
function parseLegacy(raw){const input=typeof raw==='string'?JSON.parse(raw):raw;assert(input&&typeof input==='object'&&!Array.isArray(input),'Invalid legacy payment data.');const rows=[];for(const [key,value] of Object.entries(input)){assert(/^(0|[1-9]|1[0-9])$/.test(key)&&value&&typeof value==='object'&&!Array.isArray(value),'Invalid legacy month record.');assert(value.paid===undefined||typeof value.paid==='boolean','Invalid legacy payment status.');assert(value.date===undefined||value.date===''||isDate(value.date),'Invalid legacy payment date.');if(value.paid===true)rows.push({month:Number(key),amount:10000,date:value.date||''});}return rows.sort((a,b)=>a.month-b.month);}
function parseLegacyCSV(raw){const lines=raw.replace(/^\ufeff/,'').trim().split(/\r?\n/);assert(lines.shift()==='Month,Due,Status,Date','Expected CSV exported by the original payment tracker.');assert(lines.length===20,'Expected all 20 legacy schedule months.');const data={};for(let i=0;i<20;i++){const [label,due,status,date,...extra]=lines[i].split(',');const year=i<12?'27':'28',month=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][i%12];assert(!extra.length&&label===`${month}-${year}`&&due==='10000'&&['Paid','Pending'].includes(status)&&typeof date==='string','Unexpected legacy CSV row.');data[i]={paid:status==='Paid',date};}return parseLegacy(data);}
function migrateLegacy(s,memberId,rows){assert(s.plan.start==='2027-01'&&s.plan.months===20&&s.plan.base===10000,'Legacy records are for Jan 2027–Aug 2028 at ₹10,000. Restore the matching plan before importing.');assert(s.members.some(m=>m.id===memberId),'Select an existing member.');const next=clean(s);let imported=0,skipped=0;for(const row of rows){assert(Number.isInteger(row.month)&&row.month>=0&&row.month<20&&row.amount===10000&&(row.date===''||isDate(row.date)),'Invalid legacy receipt.');if(paymentFor(next,memberId,row.month)){skipped++;continue;}next.payments.push({memberId,month:row.month,amount:10000,date:row.date,reference:'',notes:'Imported from original tracker'+(row.date?'':'; payment date not recorded')});imported++;}return{state:clean(next),imported,skipped};}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const csvCell=x=>{let v=String(x??'');if(/^[\s\t\r]*[=+\-@]/.test(v)&&typeof x!=='number')v="'"+v;return '"'+v.replaceAll('"','""')+'"';};
const csv=rows=>'\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
function throughMonth(plan, today=new Date()){
  const [year,month]=plan.start.split('-').map(Number);
  const offset=(today.getFullYear()-year)*12+today.getMonth()-month+1;
  return Math.max(-1,Math.min(plan.months-1,offset));
}
function backupAge(date,today=dateToday()){
  if(!isDate(date)||date>today)return null;
  return (Date.parse(today)-Date.parse(date))/86400000;
}
const M={throughMonth,backupAge,KEY,LEGACY_KEY,parseLegacy,parseLegacyCSV,migrateLegacy,defaults,money,amount,id,monthLabel,currentMonth,dateToday,scheduled,payoutFor,due,paymentFor,paid,status,monthly,memberTotals,calc,validate,clean,esc,csv};if(typeof module!=='undefined'&&module.exports)module.exports=M;else root.Ledger=M;
})(typeof globalThis!=='undefined'?globalThis:this);
