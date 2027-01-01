const test=require('node:test');const assert=require('node:assert/strict');const L=require('../model.js');
const member=(id='a')=>({id,name:'Member '+id,contact:'',notes:''});const record=(memberId='a',month=0,amount=190000)=>({memberId,month,amount,date:'2027-01-01',reference:'',notes:''});
test('default schedule spans January 2027 through August 2028',()=>{const p=L.defaults().plan;assert.equal(L.monthLabel(p.start,0),'Jan 2027');assert.equal(L.monthLabel(p.start,19),'Aug 2028');assert.equal(L.scheduled(p,19),226000);});
test('first, midpoint and final lifting math',()=>{const p=L.defaults().plan;assert.deepEqual(L.calc(p,0),{payout:190000,before:10000,remaining:228000,total:238000,net:-48000});assert.equal(L.calc(p,12).net,-2000);assert.equal(L.calc(p,19).net,26000);});
test('increased due only after lifting month',()=>{let s=L.defaults();s.members.push(member());s.payouts.push(record('a',5,200000));assert.equal(L.due(s,'a',4),10000);assert.equal(L.due(s,'a',5),10000);assert.equal(L.due(s,'a',6),12000);assert.equal(L.memberTotals(s,'a').due,228000);L.validate(s)});
test('partial and overpayment remain separate',()=>{let s=L.defaults();s.members.push(member(),member('b'));s.payments.push(record('a',0,15000),record('b',0,4000));assert.deepEqual(L.monthly(s,0),{due:20000,paid:19000,pending:6000,complete:1,over:5000});assert.equal(L.status(10000,4000),'Partial');});
test('invalid backup entries rejected',()=>{let s=L.defaults();s.members.push(member());s.payouts.push(record(),record('a',1));assert.throws(()=>L.validate(s),/duplicate/);s.payouts=[];s.payments.push(record('missing',0,10000));assert.throws(()=>L.validate(s),/Invalid/);});
test('backup removes unrelated fields and accepts valid records',()=>{let s=L.defaults();s.members.push({...member(),untrusted:'x'});s.payments.push(record('a',0,10000));assert.equal(L.clean(s).members[0].untrusted,undefined);assert.deepEqual(L.clean(L.clean(s)),L.clean(s));});
test('escaping and formula injection protection',()=>{assert.equal(L.esc('<img src=x>'),'&lt;img src=x&gt;');assert.equal(L.csv([['=cmd',-12,'x,y']]),'\ufeff"\'=cmd","-12","x,y"');});
test('Confirmed schedule and older backup compatibility',()=>{let s=L.defaults();s.plan.firstPayoutMonths=2;assert.equal(L.scheduled(s.plan,0),190000);assert.equal(L.scheduled(s.plan,1),190000);assert.equal(L.scheduled(s.plan,19),226000);L.validate(s);delete s.plan.firstPayoutMonths;assert.equal(L.clean(s).plan.firstPayoutMonths,1);});
test('migrate only legacy paid months without inventing dates or overwriting receipts',()=>{let s=L.defaults();s.members.push(member());s.payments.push(record('a',0,8000));const rows=L.parseLegacy({'0':{paid:true,date:'2027-01-01'},'1':{paid:true},'2':{paid:false,date:'2027-03-01'},'4':{date:'2027-05-01'}});const r=L.migrateLegacy(s,'a',rows);assert.equal(r.imported,1);assert.equal(r.skipped,1);assert.equal(r.state.payments[0].amount,8000);assert.equal(r.state.payments[1].date,'');assert.equal(r.state.payments[1].amount,10000);assert.equal(s.payments.length,1);assert.equal(L.migrateLegacy(r.state,'a',rows).imported,0);});
test('reject malformed legacy data and unmatched plan',()=>{assert.throws(()=>L.parseLegacy('bad'));assert.throws(()=>L.parseLegacy({'1':{paid:true,date:'2027-02-31'}}));assert.throws(()=>L.parseLegacy({'20':{paid:true}}));let s=L.defaults();s.members.push(member());s.plan.start='2028-01';assert.throws(()=>L.migrateLegacy(s,'a',[{month:0,amount:10000,date:''}]),/Legacy records/);});
test('legacy CSV import accepts exact original format and preserves missing dates',()=>{const months=['Jan-27','Feb-27','Mar-27','Apr-27','May-27','Jun-27','Jul-27','Aug-27','Sep-27','Oct-27','Nov-27','Dec-27','Jan-28','Feb-28','Mar-28','Apr-28','May-28','Jun-28','Jul-28','Aug-28'];const csv=['Month,Due,Status,Date',...months.map((m,i)=>`${m},10000,${i===0?'Paid':'Pending'},`)].join('\n');assert.deepEqual(L.parseLegacyCSV(csv),[{month:0,amount:10000,date:''}]);assert.throws(()=>L.parseLegacyCSV(csv.replace('10000','12000')));});

test('new schedule and calendar balances',()=>{
 const s=L.defaults();
 assert.deepEqual([0,1,2,3,19].map(i=>L.scheduled(s.plan,i)),[190000,190000,192000,194000,226000]);
 s.members.push(member());s.payouts.push(record());s.payments.push(record('a',0,6000));
 const owing=date=>L.memberTotals(s,'a',L.throughMonth(s.plan,date)).pending;
 assert.equal(owing(new Date(2026,11,31)),0);
 assert.equal(owing(new Date(2027,1,1)),16000);
 assert.equal(owing(new Date(2030,0,1)),232000);
 s.plan.firstPayoutMonths=1;
 assert.equal(L.scheduled(L.clean(s).plan,19),228000);
});
test('backup ages use calendar days',()=>{
 assert.equal(L.backupAge(null),null);
 assert.equal(L.backupAge('2027-01-01','2027-01-08'),7);
});
