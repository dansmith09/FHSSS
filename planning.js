'use strict';
const dutySources={
 NSW:'https://www.revenue.nsw.gov.au/taxes-duties-levies-royalties/transfer-duty/understanding-transfer-duty/calculate-transfer-duty',
 VIC:'https://www.sro.vic.gov.au/land-transfer-duty/land-transfer-stamp-duty-calculator',
 QLD:'https://qro.qld.gov.au/property/calculators/transfer-duty-estimator',
 ACT:'https://www.revenue.act.gov.au/help-and-resources/calculators/calculate-your-conveyance-duty',
 SA:'https://www.revenuesa.sa.gov.au/stampduty/calculate-stamp-duty',
 WA:'https://www.wa.gov.au/organisation/department-of-treasury-and-finance/transfer-duty-assessment',
 TAS:'https://www.tro.tas.gov.au/Calculator/Duty',
 NT:'https://treasury.nt.gov.au/dtf/territory-revenue-office'
};
function costPlanner(){
 const saved=d.dutyPlan;
 return '<form class="card stack" id="dutyPlanner"><h2>Check your purchase costs</h2><p>Choose the property’s state or territory. Use its official guidance to check duty and concessions, then enter the amount here.</p>'+
 sel('region','Where are you buying?',Object.keys(dutySources),saved?.region||'NSW')+
 '<a id="dutyGuide" target="_blank" rel="noopener" href="'+dutySources[saved?.region||'NSW']+'">Check duty with the revenue office</a>'+
 num('duty','Transfer duty after concessions ($)',saved?.duty??'',true)+num('other','Other costs, excluding duty ($)',saved?.other??d.costs,true)+
 '<small>Include conveyancing, inspections and registration. Saving replaces the total purchase costs in your goal.</small><button class="action">Apply costs to goal</button></form>';
}
function housingModel(values){
 const loan=Math.max(0,values.price-values.deposit);
 const payment=monthlyLoanRepayment(loan,values.rate,values.term);
 return {...values,loan,payment,now:values.income-values.rent-values.living,after:values.income-payment-values.ownership-values.living};
}
function modelValues(form){
 return Object.fromEntries(['price','deposit','rate','term','income','rent','living','ownership'].map(k=>[k,Number(form.elements[k].value)]));
}
function comparisonBudget(v){
 const row=(label,a,b)=>'<tr><th scope="row">'+label+'</th><td>'+money(a)+'</td><td>'+money(b)+'</td></tr>';
 return '<div class="eyebrow">Monthly cash flow</div><div class="tableScroll"><table><thead><tr><th>Household</th><th>Today</th><th>After buying</th></tr></thead><tbody>'+
 row('Take-home',v.income,v.income)+row('Rent / housing',v.rent,0)+row('Mortgage',0,v.payment)+row('Ownership',0,v.ownership)+row('Other spending',v.living,v.living)+row('Remaining',v.now,v.after)+'</tbody></table></div>'+
 '<p class="strip">'+money(Math.abs(v.after))+(v.after<0?' monthly shortfall':' left each month')+' · '+money(v.loan)+' loan</p>';
}
function affordPage(){
 const rent=d.budget?yearly(d.budget.housing,d.budget.housingFreq)/12:0;
 const defaults={price:d.price,deposit:Math.min(d.price,Math.round(Math.max(d.price*d.pct/100,availablePurchaseFunds()+familyGift()-d.costs))),rate:d.powerSettings?.rate??6,term:d.powerSettings?.years??30,income:Math.round(d.income),rent:Math.round(rent),living:Math.round(positive(d.expenses-rent)),ownership:0};
 const scenarios=d.scenarios||[];
 return jump('‹ Finances','snapshot','back')+page('Life after purchase','Try different homes, rates and budgets. Each comparison uses your own monthly assumptions.')+
 '<div class="grid"><form class="card stack" id="lifeModel"><label class="field">Property or scenario name<input name="label" maxlength="100" placeholder="e.g. Two-bedroom apartment"></label>'+
 (d.properties.length?'<div class="choiceChips">'+d.properties.map((p,i)=>'<button type="button" data-shortlist="'+i+'">'+esc(p.address)+'</button>').join('')+'</div>':'')+
 '<div class="formgrid">'+num('price','Property price ($)',defaults.price||'',true)+num('deposit','Deposit excluding costs ($)',defaults.deposit,true)+
 '<label class="field">Loan rate (%)<input name="rate" type="number" min="0" max="30" step=".01" value="'+defaults.rate+'" required></label><label class="field">Term in years<input type="number" name="term" min="1" max="40" value="'+defaults.term+'" required></label>'+
 num('income','Monthly take-home ($)',defaults.income||'',true)+num('rent','Current housing ($/month)',d.budget?defaults.rent:'',true)+num('living','Other spending and debts ($/month)',d.budget?defaults.living:'',true)+num('ownership','Rates, strata, insurance & upkeep ($/month)','',true)+'</div><button class="action">Save comparison</button></form>'+
 '<div class="stack"><section class="card" id="lifeResult" aria-live="polite">'+comparisonBudget(housingModel(defaults))+'</section><small>Illustrative principal and interest, constant rate. Blank fields count as zero in the preview. Allow separately for upfront costs. Saving a scenario leaves your goal intact.</small>'+
 (scenarios.length?'<section class="card"><h2>Compare homes</h2>'+scenarios.map((s,i)=>'<details><summary>'+esc(s.label)+' · '+money(s.after)+'/mo left</summary><p>'+money(s.price)+' · '+money(s.deposit)+' deposit · '+s.rate+'% over '+s.term+' years</p>'+comparisonBudget(s)+'<button class="secondary" data-load-model="'+i+'">Edit a copy</button> <button class="textbutton" data-remove-model="'+i+'">Remove</button></details>').join('')+'</section>':'')+'</div></div>';
}
function updateLife(form){
 const values=modelValues(form);
 $('#lifeResult').innerHTML=values.deposit>values.price?'Deposit exceeds the price.':values.term<1||values.term>40||values.rate>30||values.rate<0?'Check the rate and term.':comparisonBudget(housingModel(values));
}
document.addEventListener('input',e=>{
 if(e.target.form?.id==='lifeModel')updateLife(e.target.form);
 if(e.target.form?.id==='dutyPlanner'&&e.target.name==='region'){
  $('#dutyGuide').href=dutySources[e.target.value];
  setSuggestedAmount(e.target.form.elements.duty,'');
 }
});
document.addEventListener('submit',e=>{
 const f=e.target;
 if(f.id==='dutyPlanner'){
  e.preventDefault();
  d.dutyPlan={region:f.elements.region.value,duty:+f.elements.duty.value,other:+f.elements.other.value};
  d.costs=d.dutyPlan.duty+d.dutyPlan.other;d.entered.costs=true;
  refresh('Purchase costs updated.');return;
 }
 if(f.id!=='lifeModel')return;
 e.preventDefault();
 const v=modelValues(f);
 if(v.price<=0||v.deposit>v.price){formError('Check the property price and deposit.');return}
 const list=d.scenarios??=[];
 list.push({...housingModel(v),label:f.elements.label.value.trim()||'Home '+(list.length+1)});
 if(!persist()){list.pop();return}
 render();toast('Comparison saved.');
});
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-shortlist],[data-load-model],[data-remove-model]');if(!button)return;
 const f=$('#lifeModel'),a=button.dataset;
 if(a.removeModel!=null){d.scenarios.splice(+a.removeModel,1);refresh('Comparison removed.');return}
 if(a.shortlist!=null){f.elements.label.value=d.properties[a.shortlist].address;return}
 const s=d.scenarios[a.loadModel];f.elements.label.value=s.label;
 for(const key of Object.keys(modelValues(f)))setSuggestedAmount(f.elements[key],s[key]);
 updateLife(f);f.scrollIntoView({block:'start'});
});

function recordedAdvantage(){
 const rows=loggedRecords().filter(r=>r.eligible!==false);
 if(!rows.length)return {reason:'Record an eligible contribution to compare it with bank savings.'};
 const taxRows=taxGroups(rows);
 if(taxRows.some(g=>g.saving==null)||!finishedIncome(buyersData()))return {reason:'Confirm income for each buyer and financial year to compare the two paths.'};
 let bank=0,release=0,taxSaved=0;
 for(const [i,person] of buyersData().entries()){
  const entries=rows.filter(r=>(r.buyer??0)===i);
  if(!entries.length)continue;
  const p=fhssPosition(i);
  if(d.fhssOpening?.[i]?.amount||p.used+.01<entries.reduce((n,r)=>n+r.amount,0)||p.received)return {reason:'The comparison needs a matching contribution and release history. Opening estimates, amounts beyond FHSS limits and completed withdrawals are excluded.'};
  const gross=estimateBuyer(person).gross;
  const marginal=tax(gross+1)-tax(gross);
  release+=p.available;
  for(const row of entries){
   const days=positive((Date.parse(p.end)-Date.parse(row.date))/dayMs);
   bank+=row.amount*Math.pow(1+d.bankRate/100*(1-marginal)/365,days);
  }
  for(const group of taxRows.filter(g=>g.buyer===i))taxSaved+=group.saving;
 }
 return {bank,release,taxSaved,delta:release+taxSaved-bank};
}
function fhssDashboard(){
 const current=recordFY({date:today()}),end=current+'-06-30';
 const days=Math.ceil((Date.parse(end)-Date.parse(today()))/dayMs);
 const actual=recordedAdvantage(),potential=potentialBenefit(),notice=upcomingNotice();
 const people=buyersData().map((person,i)=>{
  const p=fhssPosition(i),used=Math.max(p.years[current]||0,+person.usedFY||0);
  const lifetime=positive(50000-Math.max(used,p.used,+person.usedLife||0));
  const room=p.received||d.fhssSteps?.[i]?.determination||d.fhssSteps?.[i]?.release?0:Math.min(lifetime,positive(15000-used));
  const records=loggedRecords().filter(r=>(r.buyer??0)===i&&recordFY(r)===current&&plansDeduction(r));
  const taxGroup=taxGroups(loggedRecords()).find(g=>g.buyer===i&&g.fy===current);
  const state=!records.length?'No planned claims':records.every(r=>r.claimed>=personalDeduction(r))?'Claimed':records.some(r=>!noticeStates.includes(r.notice)||r.notice===noticeStates[0])?'Notice due':records.every(r=>r.notice===noticeStates[2])?'Acknowledged':'Awaiting fund';
  return '<section class="card"><h3>'+esc(buyerName(i))+' · FY '+fyName(current)+'</h3>'+progress(100*used/15000)+'<div class="summary">'+sum('Contributions counted',money(used))+sum('Annual room',money(room))+sum('Lifetime room',money(lifetime))+sum('Notice and claim',state)+sum('Estimated tax saved',taxGroup?.saving===null?'Confirm income':money(taxGroup?.saving||0))+'</div></section>';
 }).join('');
 return '<section class="proHero"><div class="eyebrow">30 June '+current+'</div><h2>'+days+' days to financial year end</h2><p>Check contribution limits, fund processing times and suitability with your adviser.</p><button class="action mint" data-ledger="new">Record contribution</button></section>'+
 (notice?'<section class="card stack"><h2>'+esc(buyerName(notice.buyer??0))+'’s next step</h2><p>Review the notice and claim for '+money(notice.amount)+' on '+niceDay(notice.date)+'.</p><div class="foot"><button class="action" data-ledger="'+notice.index+'">Update record</button>'+jump('Show me how','lesson6')+jump('Ask my adviser','team')+'</div></section>':'')+
 '<div class="grid">'+people+'</div><section class="card"><h2>Your FHSS advantage</h2>'+
 (actual.reason?'<p>'+actual.reason+'</p>':'<div class="summary">'+sum('Recorded strategy vs bank',signedMoney(Math.round(actual.delta)))+sum('Estimated release',money(actual.release))+sum('Estimated tax saved',money(actual.taxSaved))+sum('Bank alternative',money(actual.bank))+'</div><p>Estimate using logged eligible contributions, net release and recorded claims or salary sacrifice tax savings. Bank interest uses the same dates and gross amounts at '+d.bankRate+'% after allowing for personal tax. Unclaimed deductions are excluded.</p>')+
 (potential.link?strategyLink(potential):'<p>Potential additional benefit through '+potential.date+' · <b>'+signedMoney(potential.amount)+'</b></p><details><summary>Review future contributions</summary>'+potentialPanel()+'</details>')+
 '<div class="foot">'+jump('FHSS guide','lesson0')+jump('Contribution history guide','lesson3')+jump('Speak with an adviser','team')+'</div></section>';
}
