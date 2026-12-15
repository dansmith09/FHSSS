'use strict';
// Published annual SIC rates, ordered by quarter from July 2017.
const quarterlySIC=[4.73,4.70,4.72,4.77,4.96,4.96,4.94,4.96,4.54,3.98,3.91,3.89,3.10,3.10,3.02,3.01,3.04,3.01,3.04,3.07,4,5.31,6.06,6.46,6.90,7.15,7.38,7.34,7.36,7.38,7.42,7.17,6.78,6.61,6.65,6.96,7.43,7.51];
function deemedEarnings(amount,date,end){
 if(!amount||date<'2017-07-01'||date>end)return 0;
 let t=Date.parse(date<'2018-07-01'?'2017-07-01':date.slice(0,7)+'-01'),last=Date.parse(end)+86400000,factor=1;
 while(t<last){
  const day=new Date(t),y=day.getUTCFullYear(),q=Math.floor(day.getUTCMonth()/3),next=Math.min(last,Date.UTC(y,3*q+3,1));
  const rate=quarterlySIC[(y-2017)*4+q-2]??Number(d.sic??7.51);
  const divisor=(Date.UTC(y+1,0,1)-Date.UTC(y,0,1))/86400000;
  factor*=Math.pow(1+rate/100/divisor,(next-t)/86400000);t=next;
 }
 return amount*(factor-1);
}

// A dated opening estimate replaces the release value of contributions through that date.
function fhssPosition(i,a={},asAt=today()){
 const end=d.fhssSteps?.[i]?.determination||d.fhssSteps?.[i]?.release||d.fhssSteps?.[i]?.withdrawal||asAt,byEntry=new Map();let earnings=0;

 const person=d.people?.[i]||blankBuyer(),saved=d.fhssOpening?.[i];
 const opening=Number(a['fhss'+i])>0?{amount:Number(a['fhss'+i]),date:a['fhssDate'+i]||saved?.date||today(),updated:Date.now()}:a['fhss'+i]!==undefined?null:saved;
 const rows=(d.contrib||[]).filter(r=>(r.buyer??0)===i&&r.kind&&r.eligible!==false).slice().sort((a,b)=>a.date.localeCompare(b.date)||(a.kind==='Salary sacrifice')-(b.kind==='Salary sacrifice'));
 const years={},year=recordFY({date:today()});let used=0,assessable=0,afterTaxPart=0;
 // Allocate same-day non-concessional amounts first.
 const parts=rows.flatMap(r=>{
  const covered=opening&&(r.date<opening.date||r.date===opening.date&&(r.created||0)<=(opening.updated||0));
  const deductible=r.kind==='Salary sacrifice'?r.amount:personalDeduction(r);
  return [{row:r,date:r.date,amount:r.amount-deductible,con:false,covered},{row:r,date:r.date,amount:deductible,con:true,covered}];
 }).sort((a,b)=>Number(!!b.covered)-Number(!!a.covered)||a.date.localeCompare(b.date)||Number(a.con)-Number(b.con));
 let reserved=false;
 function reserveOpening(){
  if(!opening||reserved)return;reserved=true;
  const y=recordFY(opening),extraFY=Math.max(0,(opening.usedFY||0)-(years[y]||0));
  years[y]=(years[y]||0)+extraFY;used=Math.min(50000,Math.max(used+extraFY,Number(opening.usedLife||0)));
 }
 for(const part of parts){
  if(part.date<'2017-07-01'||part.date>end)continue;
  if(!part.covered)reserveOpening();
  const y=recordFY(part),take=Math.max(0,Math.min(part.amount,15000-(years[y]||0),50000-used));
  used+=take;years[y]=(years[y]||0)+take;
  if(part.covered)continue;
  const gain=deemedEarnings(take*(part.con ? 0.85 : 1),part.date,end);
  earnings+=gain;byEntry.set(part.row,(byEntry.get(part.row)||0)+gain);
  if(part.con)assessable+=take*.85;else afterTaxPart+=take;
 }
 reserveOpening();
 const known=finishedIncome([person]),gross=known?estimateBuyer(person).gross:0;
 assessable+=earnings;
 const withholding=known?Math.max(0,tax(gross+assessable)-tax(gross)-assessable*.30):assessable*.17;
 const received=!!d.fhssSteps?.[i]?.withdrawal;
 return {years,used,year,received,earnings,end,byEntry,available:received?0:roundCash(Number(opening?.amount||0)+afterTaxPart+assessable-withholding)};
}
function fhssAvailable(a={}){const count=(a.buyers||d.buyers)==='Couple'?2:1;return Array.from({length:count},(_,i)=>fhssPosition(i,a).available).reduce((n,x)=>n+x,0)}
function personalDeduction(row){
 if(!plansDeduction(row))return 0;
 return Math.min(Number(row.amount)||0,Number(row.noticeAmount)||Number(row.amount)||0);
}
function expectedReturnGroups(a){
 const people=a?flowPeople(a):buyersData();
 return taxGroups(d.contrib.filter(r=>(r.buyer??0)<people.length),people);
}
function expectedReturn(a){return expectedReturnGroups(a).reduce((sum,g)=>sum+(g.expected||0),0)}
function expectedReturnLabel(groups){
 const valued=groups.filter(g=>g.expected>0),pending=groups.some(g=>g.expected===null);
 const amount=valued.reduce((s,g)=>s+g.expected,0);
 return pending?(valued.length?money(amount)+' · partial':'Estimate pending'):money(amount);
}
function availablePurchaseFunds(){return d.cash+d.houseInvest+fhssAvailable()}
function purchaseFunds(){return availablePurchaseFunds()+expectedReturn()+familyGift()}
function expectedBy(groups,date){
 return groups.reduce((sum,g)=>sum+(g.expected>0&&date>=g.fy+'-10-01'?g.expected:0),0);
}
const deductionOptions=['Use my plan','Plan to claim','No deduction planned'];
function plansDeduction(r){
 if(r.kind!=='Personal contribution')return false;
 if(noticeStates.indexOf(r.notice)>0||Number(r.claimed)>0)return true;
 if(r.deductionChoice===deductionOptions[2])return false;
 return r.deductionChoice===deductionOptions[1]||r.intent||!!d.deductionPlan?.[r.buyer??0];
}
function deductionPlanControls(){
 return '<details class="card"><summary>Personal deduction reminders</summary><p>Switch on reminders for a buyer whose plan includes claiming personal super contributions. This covers earlier and future entries. You can change the choice on an individual contribution. Record a tax return claim once your fund has acknowledged a valid notice. <a href="https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/investments-insurance-and-super/personal-super-contributions" target="_blank" rel="noopener">ATO guidance on personal contributions</a></p>'+buyersData().map((_,i)=>'<label class="noticeRow"><span>'+esc(buyerName(i))+' · follow my deduction plan</span><input type="checkbox" data-deduction-plan="'+i+'" '+(d.deductionPlan?.[i]?'checked':'')+'></label>').join('')+'</details>';
}
document.addEventListener('change',e=>{
 if(!e.target.matches('[data-deduction-plan]'))return;
 const before=structuredClone(d);(d.deductionPlan??={})[e.target.dataset.deductionPlan]=e.target.checked;
 if(!persist()){d=before;render();return}render();toast('Deduction reminders updated.');
});
function trackerReminders(){
 const grouped=new Map(),current=recordFY({date:today()});
 for(const r of loggedRecords().filter(plansDeduction)){
  const stage=noticeStates.indexOf(r.notice),fy=recordFY(r);
  const amount=stage===2?roundCash(Number(r.noticeAmount||0)-Number(r.claimed||0)):Number(r.noticeAmount||r.amount);
  if(amount<=0)continue;
  const key=[r.buyer??0,fy,stage].join('-');
  if(!grouped.has(key))grouped.set(key,{buyer:r.buyer??0,fy,stage,amount:0,rows:[]});
  const group=grouped.get(key);group.amount+=amount;group.rows.push(r);
 }
 return [...grouped.values()].sort((a,b)=>a.fy-b.fy||a.buyer-b.buyer).map(g=>{
  const label=g.stage===2?(g.fy<current?'Review your tax return and record the deduction claimed.':'Keep the acknowledgement for your tax return after 30 June '+g.fy+'.'):g.stage===1?'Follow up your fund’s acknowledgement.':g.fy+1<current?'Check notice timing and eligibility with your tax adviser.':'Lodge your notice of intent with your fund before requesting release.';
  return '<details class="deductionReminder"><summary><b>'+esc(buyerName(g.buyer))+' · FY '+fyName(g.fy)+'</b><span>'+label+'</span><strong>'+money(g.amount)+(g.stage===2?' still to record':'')+'</strong></summary>'+g.rows.map(r=>'<div class="noticeRow"><span>'+niceDay(r.date)+' · '+money(r.amount)+'</span><button class="secondary" data-ledger="'+r.index+'">'+(g.stage===2?'Record claim':'Update notice')+'</button></div>').join('')+'</details>';
 }).join('');
}
function fundsCard(){
 return '<section class="card fundFeature"><div class="eyebrow">'+icon('layers')+' First Home Super Saver</div><h2>Your home purchase fund</h2><strong class="fundTotal">'+money(purchaseFunds())+'</strong><div class="fundLines">'+[['Cash savings',d.cash],['Investments for your home',d.houseInvest],...(hasFamilyGift()?[['Expected family cash gift',familyGift()]]:[]),['Estimated FHSS available on release',fhssAvailable()],['Expected tax return <button type="button" class="taxInfo" data-tax-info aria-label="About the expected tax return" aria-haspopup="dialog">ⓘ</button>',expectedReturnLabel(expectedReturnGroups())]].map(([l,v])=>'<div><span>'+l+'</span><b>'+(typeof v==='number'?money(v):v)+'</b></div>').join('')+'</div><div class="fundButtons"><button class="action" data-ledger="new">Record contribution</button>'+(hasFamilyGift()?'<button class="secondary" data-family-edit>Edit family gift</button>':'')+jump('View FHSS tracker','fhss','secondary')+'</div>'+trackerReminders()+'</section>';
}
function openingForm(){if(d.deferFHSS)return '<section class="card"><div class="eyebrow">Optional · First Home Super Saver</div><h2>Explore FHSS when you’re ready</h2><button class="secondary" data-toggle-opening>Enter FHSS details</button> '+jump('Learn about FHSS','lesson0','secondary')+'</section>';return '<section class="card"><div class="eyebrow">Optional · First Home Super Saver</div><h2>Already have FHSS funds?</h2><p>Add the estimated amount you expect to receive after withholding, using your latest ATO figures. Entries through this date are included. A new transfer recorded today after saving today’s estimate adds to it. Use the optional gross totals to account for contribution limits already used.</p><form id="openingFunds" class="stack">'+buyersData().map((_,i)=>num('opening'+i,esc(buyerName(i))+' · estimated net release ($)',d.fhssOpening?.[i]?.amount??0)+'<label class="field">Estimate as at<input type="date" name="asAt'+i+'" max="'+today()+'" value="'+esc(d.fhssOpening?.[i]?.date||today())+'" required></label><details><summary>Contribution limits already used</summary>'+num('openingFY'+i,'Eligible gross contributions in the estimate’s financial year ($)',d.fhssOpening?.[i]?.usedFY??'')+num('openingLife'+i,'Eligible gross contributions across all years through this estimate ($)',d.fhssOpening?.[i]?.usedLife??'')+'</details>').join('')+'<button class="secondary">Save FHSS estimate</button></form><p><button type="button" class="secondary" data-toggle-opening>Skip and revisit later</button></p>'+jump('Learn about FHSS','lesson0','link')+'</section>'}
document.addEventListener('submit',e=>{
 if(e.target.id!=='openingFunds')return;e.preventDefault();const form=new FormData(e.target),before=structuredClone(d);
 for(let i=0;i<householdSize();i++){const annual=Number(form.get('openingFY'+i)),life=Number(form.get('openingLife'+i));if(annual>15000||life>50000||life<annual){formError('Check the gross totals. Lifetime usage includes the selected financial year.');return}}
 d.fhssOpening={...d.fhssOpening};
 buyersData().forEach((_,i)=>{const v=form.get('opening'+i);if(!Number(v)&&!Number(form.get('openingFY'+i))&&!Number(form.get('openingLife'+i)))delete d.fhssOpening[i];else d.fhssOpening[i]={amount:Number(v),date:form.get('asAt'+i),updated:before.fhssOpening?.[i]?.amount===Number(v)&&before.fhssOpening[i].date===form.get('asAt'+i)?before.fhssOpening[i].updated:Date.now(),usedFY:Number(form.get('openingFY'+i)),usedLife:Number(form.get('openingLife'+i))}});
 if(!persist()){d=before;return}render();toast('Purchase funds updated.');
});
function annualFHSS(add){
 buyersData().forEach((_,i)=>{
  const p=fhssPosition(i),years=new Set(Object.keys(p.years).map(Number)),end=d.desired?recordFY({date:d.desired.length===7?d.desired+'-01':d.desired}):p.year;
  if(!p.received&&d.desired&&d.price&&target()>purchaseFunds()){let room=50000-p.used;for(let y=p.year;y<=end&&room>0;y++){const need=15000-(p.years[y]||0);const limitDate=Math.min(Date.parse(d.desired),Date.UTC(y,5,30)),monthsLeft=Math.max(0,(limitDate-Date.parse(today()))/2629800000);const feasible=(d.cash+Math.max(0,d.monthly)*monthsLeft)/householdSize();if(room>=need&&feasible>=need+(y-p.year)*15000)years.add(y);room-=need}}
  for(const y of [...years].sort()){const amount=p.years[y]||0;if(!amount&&(y<p.year||y>end||p.received))continue;
   add('fhss-annual-'+i+'-'+y,esc(buyerName(i))+'’s FHSS limit · FY '+fyName(y),money(amount)+' of $15,000 in recorded eligible contributions. An optional milestone within your purchase timeline.',amount>=15000,'flag')}
 });
}

document.addEventListener('click',e=>{if(!e.target.closest('[data-toggle-opening]'))return;d.deferFHSS=!d.deferFHSS;persist();render()});

document.addEventListener('click',e=>{
 if(e.target.closest('[data-tax-info]'))popup('Expected tax return','<p>The expected tax return is the estimated income tax reduction from planned personal deductions. Your assessment may refund it or offset tax owing. Salary sacrifice is handled through payroll.</p>');
});
