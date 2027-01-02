const test=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');
test('all six pages render without runtime errors and escape member names',()=>{const els={};const fake=()=>({innerHTML:'',textContent:'',hidden:false,dataset:{},addEventListener(){},classList:{toggle(){}},setAttribute(){},removeAttribute(){}});const doc={getElementById(id){return els[id]??=fake()},querySelectorAll(){return[]},addEventListener(){}};const c={document:doc,localStorage:{getItem(){return null},setItem(){}},window:{addEventListener(){}},navigator:{},location:{protocol:'https:'},console,Date,Intl,setTimeout,clearTimeout,URL,Blob};vm.createContext(c);for(const file of ['model.js','app.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),c);assert.ok(els.app.innerHTML.includes('Overview'));vm.runInContext(`state.members=[{id:'t',name:'<Test>',contact:'',notes:''}]; state.payouts=[{memberId:'t',month:0,amount:190000,date:'2027-01-01',reference:'',notes:''}];month=1;`,c);for(const page of ['dashboard','members','payments','payouts','calculator','settings']){const html=vm.runInContext(`pages.${page}()`,c);assert.ok(html.length>200);assert.ok(!html.includes('<Test>'));if(page==='payments')assert.ok(html.includes('₹12,000'));}
 const remove=vm.runInContext("btn('Remove','remove-payment','danger')",c);
 assert.match(remove,/type="button"/);
 assert.match(els.app.innerHTML,/Last backup: Never/);
});

test('mobile navigation and ledger actions remain discoverable',()=>{
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
 assert.equal(html.match(/<button data-tab=/g).length,6);
 assert.doesNotMatch(source,/Review the payout schedule and/);
 const tableSource=source.slice(source.indexOf('function table('),source.indexOf('const empty='));
 const context={esc:require('../model').esc};
 vm.runInNewContext(tableSource,context);
 const row=context.table(['Member','Due','Paid','Action'],['<tr><td>A</td><td>10</td><td>0</td><td>Edit</td></tr>']);
 assert.match(row,/table-wrap responsive/);
 assert.match(row,/data-label="Action">Edit/);
});
