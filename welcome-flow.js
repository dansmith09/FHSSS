'use strict';
function startFlow(){if(!d.walk)d.walk={at:0,version:7,answers:{}};d.guided=false;persist();go('setup')}
function flowSteps(legacy=false,includeAgreement=true,includeFHSS=true,offerPay=true,includeFamily=true,askSuper=true){
 if(d.walk.quick)return quickSteps();
 const a=d.walk.answers,steps=[],push=(id,group,title,why,kind,extra={})=>steps.push({id,group,title,why,kind,...extra});
 push('buyers','Your household','Let’s start your first-home journey! Who’s buying?','This sets how many incomes to include in your household forecast.','choice',{options:['Individual','Couple'],initial:d.buyers});
 const count=(a.buyers||d.buyers)==='Couple'?2:1;
 for(let i=0;i<count;i++)push('name'+i,'Your household',i?'What’s your partner’s first name?':'What’s your first name?','We’ll use first names for individual income, paydays and savings check-ins.','text',{label:'First name',initial:d.buyerNames?.[i]||''});
 push('location','Your goal','Where would you love to live?','Your target location puts your property goal in context.','text',{initial:d.location});
 push('price','Your goal','What price are you aiming for?','The purchase price sets the dollar value of your target deposit.','money',{initial:d.price||'',min:1});
 push('pct','Your goal','What deposit feels right?','We use this percentage and the purchase price to calculate your deposit target.','number',{initial:d.pct||5,min:0.01,max:100,note:'5% is the starting assumption. The government scheme has residency, home ownership, owner-occupier, lender and local price-cap requirements. <a href="https://firsthomebuyers.gov.au/faqs" target="_blank" rel="noopener">Check eligibility</a>.'});
 push('desired','Your goal','When would you like to buy?','This records the date you’re working towards.','purchaseMonth',{initial:d.desired});
 push('costs','Your goal','What should we allow for purchase costs?',purchaseCostNote,'money',{initial:d.costs});
 for(let i=0;i<count;i++){
 if(i===1&&d.partnerInvite)continue;
 const person=d.people?.[i]||blankBuyer(),group=buyerName(i,a)+' · income';
 push('type'+i,group,'Where does your main income come from?','Salary and business income are treated differently when estimating employer withholding.','choice',{options:['Salary or wages','Sole trader profit','Business owner distribution','Investment income','Other taxable income'],initial:person.streams[0].kind});
 if(includeAgreement&&(a['type'+i]||person.streams[0].kind)==='Salary or wages')push('agreement'+i,group,buyerName(i,a)+', what’s your employment agreement?','Your broker can use this to understand your income and the evidence you may need.','choice',{options:agreementTypes,initial:person.streams[0].agreement});
 push('pay'+i,group,buyerName(i,a)+', how much do you earn?','Your pay, frequency and gross or net choice let us estimate annual take-home income. You can add secondary income in Finances.','income',{initial:person.streams[0]});
 push('help'+i,group,'Do you have a HELP debt?','HELP repayments affect the income available to save.','choice',{options:['Yes','No'],initial:person.help});
 }
 push('incomeTotal','Household snapshot','Your income, together.','Estimated annual household income from the figures you’ve entered.','total');
 if(includeFamily)push('familySupport','Your home purchase fund','Will family help you buy your home?','Choose any options you’re considering. A financial adviser can discuss what this means for your family’s finances. A mortgage broker can explain how lenders assess each option.','family',{initial:d.familySupport||[]});
 push('cash','Your assets','How much cash can you put towards your home?','This is your starting cash deposit.','money',{initial:d.entered.cash?d.cash:''});
 if(!legacy)push('hasInvest','Your assets','Do you have any investments?','You can separate investments for your home from those you plan to keep.','choice',{options:['Yes','No'],initial:d.houseInvest||d.invest?'Yes':''});
 if(legacy||a.hasInvest==='Yes'){
 push('houseInvest','Your assets','How much will you put towards your home?','Enter the net sale proceeds you expect to use.','money',{initial:d.entered.houseInvest?d.houseInvest:''});
 push('invest','Your assets','How much will you keep invested?','These investments stay outside your purchase fund.','money',{initial:d.entered.invest?d.invest:''});
 }
 if(includeFHSS)for(let i=0;i<count;i++){
  const prior=a['superHistory'+i]??d.superHistory?.[i]??(Number(a['fhss'+i]??d.fhssOpening?.[i]?.amount)>0?'Yes':'');
  if(askSuper)push('superHistory'+i,'Your home purchase fund',buyerName(i,a)+', have you ever personally contributed to your super fund?','Think of money you added yourself, including extra pay you chose to salary sacrifice. Leave out compulsory employer contributions. Some voluntary contributions may help fund your first home through the First Home Super Saver scheme.','choice',{options:['Yes','No'],initial:prior});
  if(askSuper&&prior!=='Yes')continue;
  push('fhss'+i,'Your home purchase fund',buyerName(i,a)+', how much super could go towards your home?','If you already have an estimate, enter the amount you expect to receive through the scheme after withholding. You can leave this for later.','money',{initial:d.fhssOpening?.[i]?.amount??0});
  if(Number(a['fhss'+i])>0)push('fhssDate'+i,'Your home purchase fund','When was that estimate current?', 'Tracker contributions through this date are already included. Only later contributions add to the estimate.', 'date',{initial:d.fhssOpening?.[i]?.date||today(),max:today()});
 }

 push('assetTotal','Household snapshot','Your assets at a glance.','These totals reflect the balances you’ve provided.','total');
 push('housing','Your spending','What does housing cost you?','Rent or housing payments are deducted from take-home income before estimating savings.','frequency',{initial:{amount:d.budget?.housing??'',freq:d.budget?.housingFreq||'Weekly'}});
 push('method','Your spending','How would you like to work out your savings?','Use your spending, your savings history or an amount you feel comfortable setting aside.','choice',{options:['Enter expenses','Use past savings','Estimate savings'],initial:d.budget?.method||'Enter expenses'});
 if((a.method||d.budget?.method)==='Use past savings'){
 push('saved','Your spending','How much have you saved over the period?','Enter new household savings only, excluding asset transfers and starting balances.','money',{initial:d.budget?.saved??''});
 push('durationUnit','Your spending','How would you like to enter the period?','Use the length of time you saved or choose an exact start date.','choice',{options:['Months','Weeks','Start date'],initial:'Months'});
 if(a.durationUnit==='Start date')push('since','Your spending','Since what date?','We use elapsed days to estimate your monthly savings.','date',{max:dayBefore(today()),initial:d.budget?.since||''});
 else push('duration','Your spending','Over how many '+(a.durationUnit==='Weeks'?'weeks':'months')+'?','This turns your actual savings into a monthly rate.','number',{label:a.durationUnit==='Weeks'?'Weeks':'Months',min:0.01,max:1200,initial:''});
 push('spendTotal','Household snapshot','Your estimated spending.','Your take-home income is allocated between housing, savings and other living costs.','total');
 }else if((a.method||d.budget?.method)==='Estimate savings'){
  push('savingEstimate','Your spending','How much could you comfortably save?','If you’re unsure, choose a cautious household amount you could put aside in a typical pay period. We’ll use it to estimate your other living costs.','frequency',{initial:{amount:d.budget?.estimate??'',freq:d.budget?.estimateFreq||'Fortnightly'}});
  push('spendTotal','Household snapshot','Your estimated spending.','These figures use the savings amount you think you can sustain.','total');
 }else push('rest','Your spending','What about your other living costs?','After housing and other spending, the remaining take-home income gives us your savings capacity. You can also estimate spending from your savings history in Finances.','frequency',{initial:{amount:d.budget?.rest??'',freq:d.budget?.restFreq||'Monthly'}});
 for(let i=0;i<count;i++){if((!legacy&&depositCovered(a))||d.tracks?.[i])continue;const name=buyerName(i,a),group=name+' · payday savings';
 if(offerPay){push('track'+i,group,name+', would you like to track your paydays?', 'Log what you save each pay, or set this up later from Home.', 'choice',{options:['Set up tracking','Maybe later']});if(a['track'+i]!=='Set up tracking')continue}
 push('cycle'+i,group,name+', how often are you paid?','Your savings target and history follow your individual pay cycle.','choice',{options:Object.keys(cyclePeriods),initial:a['pay'+i]?.freq||suggestedCycle(i)});
 push('anchor'+i,group,'Which payday starts your tracking?','This date anchors your own savings check-ins.','date',{initial:today(),min:'2000-01-01'});
 const pace=goalPace(a,i,a['cycle'+i],a['anchor'+i]);
 push('saveGoal'+i,group,name+', what will you save each payday?',pace.text,'money',{min:0,initial:pace.amount??''});}
 push('finish','Ready when you are','Your home-buying snapshot is ready.','You can revisit your answers and fill any gaps in Finances or Journey.','total');
 return steps;
}
function flowPeople(a){
 const count=(a.buyers||d.buyers)==='Couple'?2:1;
 return Array.from({length:count},(_,i)=>{const p=structuredClone(d.people?.[i]||blankBuyer());Object.assign(p.streams[0],a['pay'+i]||{});if(a['type'+i])p.streams[0].kind=a['type'+i];p.streams[0].agreement=p.streams[0].kind==='Salary or wages'?(a['agreement'+i]||p.streams[0].agreement||''):'';if(a['help'+i])p.help=a['help'+i];return p});
}
function budgetFromFlow(a){
 if(!a.housing||!finishedIncome(flowPeople(a)))return null;
 const net=flowPeople(a).map(estimateBuyer).reduce((n,p)=>n+p.net,0)/12,housing=yearly(a.housing.amount,a.housing.freq)/12;
 if((a.method||d.budget?.method)==='Estimate savings'){
  const estimate=a.savingEstimate;if(!estimate||estimate.amount==='')return null;
  const monthly=yearly(estimate.amount,estimate.freq)/12,rest=net-housing-monthly;
  return {net,monthly,rest,expenses:net-monthly,invalid:rest<0};
 }
 if((a.method||d.budget?.method)==='Use past savings'){const days=a.durationUnit==='Start date'?(Date.parse(today())-Date.parse(a.since))/86400000:Number(a.duration)*(a.durationUnit==='Weeks'?7:365.25/12);if(!(days>0)||a.saved===undefined)return null;const monthly=Number(a.saved)/days*365.25/12,rest=net-housing-monthly;return {net,monthly,rest,expenses:net-monthly,invalid:rest<0}}
 if(!a.rest)return null;const rest=yearly(a.rest.amount,a.rest.freq)/12,expenses=housing+rest;return {net,expenses,monthly:Math.max(0,net-expenses),rest};
}
function countMoney(value){return '<strong class="tickMoney" data-count="'+value+'" aria-label="'+money(value)+'">'+money(value)+'</strong>'}
function animateNumbers(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(const el of document.querySelectorAll('[data-count]')){const v=Number(el.dataset.count),start=performance.now();const draw=now=>{if(!el.isConnected)return;const f=Math.min(1,(now-start)/700);el.textContent=money(Math.round(v*(1-(1-f)**3)));if(f<1)requestAnimationFrame(draw)};requestAnimationFrame(draw)}}
function flowTotal(s,a){if(s.id==='incomeTotal'){
 const p=flowPeople(a);if(!finishedIncome(p))return '<p class="flowPending">Add the remaining income and HELP details in Finances for a household estimate.</p>';const v=p.map(estimateBuyer);return countMoney(v.reduce((n,p)=>n+p.net,0))+'<p>Estimated household take-home per year</p>'+incomeBars(p)}
 if(s.id==='assetTotal'){let keys=['cash','houseInvest','invest'],value=k=>Number(a[k]??d[k]);return familyGift(a)>0||expectedReturn(a)>0||fhssAvailable(a)>0||keys.some(k=>a[k]!==undefined||d.entered[k])?countMoney(keys.reduce((n,k)=>n+value(k),fhssAvailable(a)+expectedReturn(a)+familyGift(a)))+'<p>Reported assets · '+money(value('cash')+value('houseInvest')+fhssAvailable(a)+expectedReturn(a)+familyGift(a))+' towards your home</p>'+investmentBars(a):'<p>Add balances in Finances to see your asset total.</p>'}
 if(s.id==='spendTotal'){const b=budgetFromFlow(a);return b&&!b.invalid?countMoney(b.monthly)+'<p>Estimated monthly savings · '+money(b.rest)+' other living costs per month</p>':'<p>Check the income, housing, savings amount and dates. The estimate needs a consistent household cash flow.</p>'}
 const items=flowPeople(a).map((_,i)=>a['track'+i]==='Set up tracking'&&a['saveGoal'+i]&&a['anchor'+i]&&a['cycle'+i]?'<div>'+esc(buyerName(i,a))+': '+money(+a['saveGoal'+i])+' · '+esc(a['cycle'+i])+'</div>':'').join('');
 return finalSnapshot(a)+items;
}
function flowControl(s,a){
 const v=d.walk.partial?.[s.id]??a[s.id]??s.initial??'';
 if(s.kind==='family')return familyFields(v,true,d.walk.partial?.giftAmount??a.giftAmount??d.giftAmount??'');
 if(s.id.startsWith('anchor'))return paydayCalendar('answer',v||today());
 if(s.kind==='purchaseMonth')return purchasePicker(v);
 if(s.kind==='total')return flowTotal(s,a)+'<button type="button" class="reviewLink" data-review-flow="'+s.id+'">This doesn’t look right · Edit answers</button>';
 const skipSuper=s.id.startsWith('superHistory')||/^fhss[0-9]+$/.test(s.id)?'<button type="button" class="familyUndecided" data-super-later><strong>Skip for now</strong><small>Learn about the scheme in Learn or speak with a financial adviser in Optimise your plan.</small></button>':'';
 if(skipSuper&&s.kind==='money')return skipSuper+num('answer','Estimated amount ($)',v,true);
 if(s.kind==='choice')return skipSuper+'<div class="flowChoices">'+s.options.map(x=>'<label><input type="radio" name="answer" value="'+esc(x)+'" '+(v===x?'checked':'')+' required><span>'+esc(x)+'</span></label>').join('')+'</div>';
 if(s.kind==='income'||s.kind==='frequency')return '<div class="flowAmount">'+num('amount','Amount ($)',v.amount??'',true)+'</div><div class="formgrid">'+sel('freq','Frequency',Object.keys(periods),v.freq||'Monthly')+(s.kind==='income'?sel('basis','Gross or take-home',['Gross','Net'],v.basis||'Gross'):'')+'</div><p id="walkAnnual"></p>';
 const type=s.kind==='text'?'text':s.kind==='date'?'date':'number';
 return '<label class="field flowEntry">'+({money:'Amount ($)',number:s.label||'Deposit (%)',date:'Date',text:s.label||'Suburb or location'}[s.kind])+'<input '+(s.kind==='money'?'data-money':'')+' name="answer" required type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'inputmode="decimal" step="any" min="'+(s.min??0)+'" max="'+(s.max??999999999)+'"':'maxlength="120" '+(s.min?'min="'+s.min+'"':'')+' '+(s.max?'max="'+s.max+'"':''))+'></label>';
}
function showFlow(){
 if(!d.walk)d.walk={at:0,version:7,answers:{}};const a=d.walk.answers,steps=flowSteps();d.walk.at=Math.max(0,Math.min(d.walk.at,steps.length-1));const s=steps[d.walk.at],i=d.walk.at;
 $('#header').innerHTML='';$('#nav').innerHTML='';$('#app').innerHTML='<section class="walk '+(s.kind==='total'?'walkTotal':'')+'"><div class="walkTop"><span>'+icon('brand')+' First Home Advantage</span><button type="button" data-walk="exit">Save & exit</button></div><div class="walkRail"><i style="width:'+((i+1)/steps.length*100)+'%"></i></div><form id="walkQuestion" class="walkBody" data-question="'+s.id+'"><div class="walkKicker">'+esc(s.group)+' · '+(i+1)+' / '+steps.length+'</div>'+(s.id==='buyers'&&d.portraits?.[0]?faces(1,a):'')+'<h1 tabindex="-1">'+esc(s.title)+'</h1><p class="walkWhy">'+esc(s.why)+'</p>'+(s.id.startsWith('saveGoal')?splitPicker(a):'')+flowControl(s,a)+(!d.walk.quick&&s.id==='name0'?onboardingPhoto(0):'')+(!d.walk.quick&&s.id==='name1'?onboardingPhoto(1)+partnerPanel():'')+(s.note?'<p class="walkNote">'+s.note+'</p>':'')+'<div class="walkActions">'+(i?'<button type="button" class="walkBack" data-walk="back">Back</button>':'')+'<button class="flowNext">'+(s.id==='finish'?'Open my dashboard':d.walk.quick&&i===steps.length-1?'See my snapshot':'Continue')+'</button></div>'+(s.kind==='total'||s.id.startsWith('superHistory')||/^fhss[0-9]+$/.test(s.id)?'':'<button type="button" class="walkSkip" data-walk="skip">'+(s.id.startsWith('fhss')?'Skip and learn about FHSS later':'Skip this question')+'</button>')+'</form></section>';
 document.title=s.title+' · First Home Advantage';$('#app h1').focus({preventScroll:true});annualWalk();animateNumbers();window.scrollTo(0,0);
}
function annualWalk(){const f=$('#walkQuestion'),out=$('#walkAnnual');if(f&&out)out.textContent=f.elements.amount.value===''?'':money(yearly(f.elements.amount.value,f.elements.freq.value))+' per year'}
function advanceFlow(){if(d.walk.quick&&d.walk.at===flowSteps().length-1){saveQuick();return}if(d.walk.partial)delete d.walk.partial[flowSteps()[d.walk.at].id];if(d.walk.editReturn){const dest=d.walk.editReturn;delete d.walk.editReturn;d.walk.at=Math.max(0,flowSteps().findIndex(s=>s.id===dest))}else d.walk.at++;persist();render()}
function finishFlow(){
 const a=d.walk.answers;if(a.customShare!=null)d.customShare=Number(a.customShare);if(a.split)d.paySplit=a.split;if(a.hasInvest)d.holdsInvest=a.hasInvest;
 if(a.familySupport){d.familySupport=a.familySupport;d.giftAmount=familyGift(a)}
 for(const k of ['location','buyers','desired','price','pct','costs','cash','houseInvest','invest','superBal','assets','loan','credit','help'])if(a[k]!==undefined){d[k]=typeof base[k]==='number'?Number(a[k]):a[k];d.entered[k]=true}
 d.buyerNames=flowPeople(a).map((_,i)=>buyerName(i,a));d.names=d.buyerNames.join(' & ');
 for(let i=0;i<householdSize();i++)if(a['superHistory'+i]){(d.superHistory??={})[i]=a['superHistory'+i]}
 for(let i=0;i<householdSize();i++)if(a['fhss'+i]!==undefined&&a['superHistory'+i]!=='Later'&&a['superHistory'+i]!=='No'){d.fhssOpening??={};const amount=Number(a['fhss'+i]),old=d.fhssOpening[i],date=a['fhssDate'+i]||old?.date||today();if(!amount)delete d.fhssOpening[i];else if(old?.amount!==amount||old.date!==date)d.fhssOpening[i]={amount,date,updated:Date.now()}}
 d.goalDone=!!(d.price&&d.pct&&d.location&&d.buyers&&d.desired);
 d.people=[...flowPeople(a),...(d.people||[]).slice(householdSize())];
 const b=budgetFromFlow(a);if(b&&!b.invalid){d.budget={housing:a.housing.amount,housingFreq:a.housing.freq,rest:(a.method||d.budget?.method)==='Enter expenses'?a.rest?.amount??b.rest:b.rest,restFreq:(a.method||d.budget?.method)==='Enter expenses'?a.rest?.freq||'Monthly':'Monthly',estimate:a.savingEstimate?.amount,estimateFreq:a.savingEstimate?.freq,method:a.method||d.budget?.method||'Enter expenses',saved:a.saved,since:a.durationUnit==='Start date'?a.since:new Date(Date.parse(today())-Math.round((+a.duration||0)*(a.durationUnit==='Weeks'?7:365.25/12))*86400000).toISOString().slice(0,10)};d.income=b.net;d.other=0;d.expenses=b.expenses;d.monthly=b.monthly;d.financeDone=d.entered.cash===true}
 for(let i=0;i<householdSize();i++)if(a['track'+i]==='Set up tracking'&&!d.tracks?.[i]&&a['saveGoal'+i]&&a['cycle'+i]&&a['anchor'+i])saveCycle(a['cycle'+i],a['anchor'+i],Number(a['saveGoal'+i]),i);
 if(d.financeDone){d.quick=false;delete d.quickSavings}d.walk=null;d.guided=false;scenario=d.monthly;persist();go('home');
}
document.addEventListener('input',e=>{if(e.target.form?.id==='walkQuestion')annualWalk()});
document.addEventListener('submit',e=>{if(e.target.id!=='walkQuestion')return;e.preventDefault();
 const f=e.target,s=flowSteps()[d.walk.at];if(s.id==='finish'){finishFlow();return}if(s.id==='spendTotal'&&budgetFromFlow(d.walk.answers)?.invalid){formError('Savings plus housing exceed take-home income. Go back and check the amount or period.');return}
 if(s.kind==='income'||s.kind==='frequency'){const val={amount:f.elements.amount.value,freq:f.elements.freq.value};if(s.kind==='income')val.basis=f.elements.basis.value;d.walk.answers[s.id]=val}
 else if(s.kind==='family'){const selected=familySelection(f);if(!selected.length){formError('Choose an option, or skip this question for now.');return}d.walk.answers[s.id]=selected;d.walk.answers.giftAmount=selected.includes('gift')?Number(f.elements.giftAmount.value):0;if(d.walk.partial)delete d.walk.partial.giftAmount}
 else if(s.kind!=='total')d.walk.answers[s.id]=f.elements.answer.value;
 if(s.id.startsWith('superHistory')&&f.elements.answer.value==='No'){
  const i=s.id.slice('superHistory'.length);
  delete d.walk.answers['fhss'+i];delete d.walk.answers['fhssDate'+i];
 }
 if(s.id==='buyers'&&f.elements.answer.value==='Individual')delete d.partnerInvite;
 if(s.id==='hasInvest'&&f.elements.answer.value==='No'){for(const k of ['invest','houseInvest']){d.walk.answers[k]='0';if(d.walk.partial)delete d.walk.partial[k]}}
 if(s.kind==='purchaseMonth'&&!f.elements.answer.value){formError('Choose a year and month to continue.');return}
 advanceFlow();
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-walk]');if(!b)return;const a=b.dataset.walk;
 if(a==='start'){startFlow();return}
 if(a==='exit'){const f=$('#walkQuestion'),s=flowSteps()[d.walk.at];if(s.kind==='family'){d.walk.partial??={};d.walk.partial.giftAmount=f.elements.giftAmount.value}if(s.kind!=='total'){const value=s.kind==='family'?familySelection(f):(s.kind==='income'||s.kind==='frequency')?{amount:f.elements.amount.value,freq:f.elements.freq.value,...(s.kind==='income'?{basis:f.elements.basis.value}:{})}:f.elements.answer.value;d.walk.partial={...d.walk.partial,[s.id]:value}}persist();go('home');return}
 if(a==='back'){d.walk.at=Math.max(0,d.walk.at-1);persist();render();return}
 if(a==='skip'){const s=flowSteps()[d.walk.at];popup('Skip this question?','<p>'+esc(s.why)+'</p><p>'+(s.kind==='family'?'You can revisit family support in Secure Finance. Your estimates still use your own recorded funds and income.':'You can add this later. Estimates that need this answer will wait until you provide it.')+'</p><div class="foot"><button class="action" data-act="close">Answer question</button><button class="secondary" data-walk="confirm">Skip for now</button></div>');return}
 if(a==='confirm'){modal.close();delete d.walk.answers[flowSteps()[d.walk.at].id];advanceFlow()}
});


document.addEventListener('click',e=>{
 if(!e.target.closest('[data-super-later]'))return;
 const step=flowSteps()[d.walk.at],i=step.id.match(/[0-9]+$/)[0];
 if(step.id.startsWith('superHistory'))d.walk.answers[step.id]='Later';
 delete d.walk.answers['fhss'+i];delete d.walk.answers['fhssDate'+i];
 advanceFlow();
});
function restoreWalkPosition(){
 if(d.budget?.method==='Estimate from savings')d.budget.method='Use past savings';
 if(d.walk?.answers.method==='Estimate from savings')d.walk.answers.method='Use past savings';
 const walk=d.walk;
 if(!walk||walk.version===7)return;
 const old=flowSteps(![2,3,4,5,6].includes(walk.version),walk.version>=3,walk.version>=4,walk.version>=5,walk.version>=6,false)[walk.at]?.id||'finish';
 if(['invest','houseInvest'].includes(old)||Number(walk.answers.houseInvest)||Number(walk.answers.invest))walk.answers.hasInvest='Yes';
 for(let i=0;i<2;i++)if(walk.answers['cycle'+i]||['cycle','anchor','saveGoal'].some(k=>old===k+i))walk.answers['track'+i]='Set up tracking';
 const dest=/^fhss[0-9]+$/.test(old)?old.replace('fhss','superHistory'):old;
 const index=flowSteps().findIndex(s=>s.id===dest);
 walk.at=index<0?flowSteps().length-1:index;
 walk.version=7;persist();
}

document.addEventListener('change',e=>{
 if(!['split','customShare'].includes(e.target.name)||e.target.form?.id!=='walkQuestion')return;
 const a=d.walk.answers,f=e.target.form;a.split=f.elements.split.value;a.customShare=Number(f.elements.customShare.value);
 for(let i=0;i<2;i++){const key='saveGoal'+i,p=goalPace(a,i,a['cycle'+i],a['anchor'+i]);if(p.amount!=null){a[key]=String(p.amount);if(d.walk.partial)delete d.walk.partial[key]}}
 persist();render();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-review-flow],[data-edit-step]');if(!b)return;
 if(b.hasAttribute('data-edit-step')){
  d.walk.editReturn=flowSteps()[d.walk.at].id;d.walk.at=flowSteps().findIndex(q=>q.id===b.dataset.editStep);modal.close();persist();render();return;
 }
 const section=b.dataset.reviewFlow,steps=flowSteps().filter(q=>q.kind!=='total'&&(section==='finish'||(section==='incomeTotal'?q.group.endsWith(' · income'):section==='assetTotal'?['Your assets','Your home purchase fund'].includes(q.group):q.group==='Your spending')));
 popup('Which answer would you like to change?','<div class="stack">'+steps.map(q=>'<button type="button" class="secondary" data-edit-step="'+q.id+'">'+esc(q.group)+' · '+esc(q.title)+'</button>').join('')+((section==='incomeTotal'||section==='finish')&&d.partnerInvite?'<button class="secondary" data-partner="open">Review partner income</button>':'')+'</div>');
});
document.addEventListener('input',e=>{
 if(e.target.name!=='customShare'||e.target.form?.id!=='walkQuestion')return;
 const a=d.walk.answers,pct=Number(e.target.value);e.target.form.querySelector('[data-share-label]').textContent=buyerName(0,a)+' '+pct+'% · '+buyerName(1,a)+' '+(100-pct)+'%';
});

document.addEventListener('click',e=>{
 if(!e.target.closest('[data-review-debts]'))return;
 const a=d.walk.answers;
 const fields=['loan','credit','help'].map(k=>num(k,snapshotFields[k]+' ($)',a[k]??(d.entered[k]||d[k]?d[k]:''))).join('');
 popup('Review debt balances','<form class="stack" id="reviewDebtBalances"><p>Enter the amount currently owed. Leave a balance blank if you haven’t checked it yet.</p>'+fields+'<button class="action">Update snapshot</button></form>');
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='reviewDebtBalances')return;
 e.preventDefault();
 const values=new FormData(e.target),a=d.walk.answers;
 for(const k of ['loan','credit','help']){
  const raw=values.get(k);
  if(raw!=='')a[k]=Number(raw);else delete a[k];
 }
 modal.close();persist();render();
});
