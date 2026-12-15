'use strict';
const agreementTypes=['Full-time','Part-time','Casual','Fixed-term contract','Other'];
const snapshotFields={cash:'Cash saved for your home',houseInvest:'Investments for your purchase',invest:'Investments to keep',loan:'Outstanding loans',help:'Outstanding HELP debt',credit:'Credit card balances',cardLimit:'Combined credit limits'};
const videoTopics=[
 ['Pc3vCJ083TI','How the First Home Super Saver Scheme works'],
 ['a8Hix-NwRWo','Linking myGov to the ATO'],
 ['e3A2WrDtOtU','Finding concessional contribution history'],
 ['eahWT6Fzi9A','Personal contributions and the notice of intent'],
 ['nsGmPo_ZV3E','How salary sacrifice works'],
 ['qKfr2xDNvAo','Understanding pre-approval with ANZ'],
 ['Dyp9mLcqNvE','Personal insurance explained']
];
function tutorialPlayer(i){
 const [id,title]=videoTopics[[0,1,2,2,3,4,3,0,0,0,5,6][i]];
 return '<div class="tutorialPlayer"><iframe src="https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&amp;mute=1&amp;playsinline=1&amp;fs=1&amp;controls=1" title="'+title+'" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div><div class="videoCredit"><span>Companion video · '+title+'</span><a href="https://www.youtube.com/watch?v='+id+'" target="_blank" rel="noopener">Watch on YouTube</a></div>';
}
const purchaseSteps=[
 ['inspect','Inspect and compare homes','Visit shortlisted homes and record the address, listing and questions for the agent.'],
 ['contract-review','Review the contract','Ask your solicitor or conveyancer about title, conditions, deposit terms and the rules in your state or territory.'],
 ['reports','Review property reports','Review available property records and strata reports where applicable.'],
 ['building-pest','Building and pest inspection','Arrange the inspection and review the building and pest findings with your inspector before deciding how to proceed.'],
 ['offer','Prepare an offer or auction bid','Agree on your maximum price, confirm finance with your broker and check the sale terms before offering or bidding.'],
 ['sign','Sign and arrange the deposit','Follow your conveyancer’s instructions on signing, exchange and deposit timing. Record the agreed price and dates below.'],
 ['p0','Confirm finance and contract conditions','Check formal loan approval, outstanding conditions and settlement funds with your broker and conveyancer.'],
 ['p1','Complete the final inspection','Check the property’s condition and agreed inclusions. Raise concerns with your conveyancer before settlement.'],
 ['p2','Confirm settlement and key collection','Wait for settlement confirmation from your conveyancer, then record settlement and arrange the keys.']
];
const protectionSteps=[
 ['commitments','Map your mortgage and household costs','Estimate how long savings could cover repayments and essential costs if one income stopped.'],
 ['cover','Check existing personal cover','List insurance held through super, work or personal policies, including benefit amounts and waiting periods.'],
 ['family','Review your family’s needs','Consider who relies on each income and check your beneficiaries and emergency contacts.'],
 ['building','Review home and contents cover','Check building and contents needs separately and confirm when cover should start with your conveyancer and insurer.'],
 ['questions','Prepare for protection advice','Write down questions about life, TPD, trauma and income protection to take to your financial adviser.']
];
function journeyChecklist(title,steps){
 const done=steps.filter(([key])=>d.checks[key]).length;
 return '<section class="card"><div class="spread"><h2>'+title+'</h2><b>'+done+' / '+steps.length+'</b></div>'+progress(done/steps.length*100)+steps.map(([key,label,detail])=>'<div class="journeyCheck">'+check(key,label)+'<p>'+detail+'</p></div>').join('')+'</section>';
}
function milestones(){
 const funds=purchaseFunds(),goal=target(),items=[];
 let group='First Home Goals';
 const add=(id,name,description,met,icon,live=false)=>items.push({id,name,description,met:!!met,icon,group,live});
 add('goal-area','Location chosen','Choose the suburb or area where you want to buy.',d.location,'pin');
 add('goal-price','Price point set','Enter the price of the home you are working towards.',d.price>0,'home');
 add('goal-date','Purchase month set','Choose a target purchase date.',d.desired,'calendar');
 add('goal-deposit','Deposit target set','Confirm your deposit percentage and estimated upfront costs.',d.goalDone||d.entered.pct&&d.entered.costs,'target');
 add('goals','Goal setter','Save your property price, deposit target and purchase timing.',d.goalDone,'target');
 group='Financial Picture Completed';
 buyersData().forEach((person,i)=>add('picture-income-'+i,esc(buyerName(i))+'’s income recorded','Complete income and HELP details to estimate take-home pay.',finishedIncome([person]),'finances'));
 add('picture-cash','Cash savings recorded','Enter the savings already set aside for your home.',d.entered.cash,'finances');
 add('picture-invest','Investments reviewed','Record whether you have investments and which will go towards the purchase.',d.holdsInvest==='No'||d.entered.houseInvest,'layers');
 add('picture-housing','Housing costs recorded','Enter rent or other housing costs and their frequency.',d.budget?.housing!=null&&d.budget.housing!=='','home');
 add('picture-costs','Living costs estimated','Enter regular expenses or estimate them from savings history.',d.financeDone&&d.budget,'finances');
 add('picture','Financial picture completed','Complete your household income and spending details.',d.financeDone,'finances');
 group='Financial Planner Personal Advice';
 add('advice-booked','Adviser meeting booked','Book a simulated appointment to discuss your strategy.',d.bookings.adviser,'calendar');
 add('plan','Plan established','Complete your simulated financial adviser appointment.',d.bookings.adviser?.done,'layers');
 add('advice-reviewed','Personal plan reviewed','Open your personalised plan after the appointment and confirm you have reviewed it.',d.adviceReviewed,'doc');
 add('advice-started','Implementation started','After the adviser meeting, complete the first implementation task that applies to your plan.',d.bookings.adviser?.done&&tasks.some((_,i)=>d.checks['t'+i]),'check');
 add('advice-finalised','Implementation finalised','Complete the implementation checklist, including steps your adviser has agreed are unnecessary.',d.bookings.adviser?.done&&tasks.every((_,i)=>d.checks['t'+i]),'check');
 group='Deposit Savings Progress';
 const milestoneFunds=availablePurchaseFunds()+familyGift();
 const thresholds=new Set([1000,5000,10000]);
 const last=Math.max(10000,Math.floor((d.price?goal:milestoneFunds+5000)/5000)*5000);
 // For exceptionally large targets, keep nearby thresholds and previously earned awards visible.
 const next=Math.max(5000,Math.ceil(milestoneFunds/5000)*5000);
 const first=last<=5000000?5000:Math.max(5000,next-50000);
 for(let amount=first;amount<=Math.min(last,last<=5000000?last:next+50000);amount+=5000)thresholds.add(amount);
 for(const id of Object.keys(d.earned||{}))if(/^cash\d+$/.test(id))thresholds.add(Number(id.slice(4)));
 for(const amount of [...thresholds].sort((a,b)=>a-b))add('cash'+amount,money(amount)+' towards your home','Reach '+money(amount)+' in purchase funds, including your expected family cash gift.',milestoneFunds>=amount,'flag');
 const checkpoints=[[1,10],[2,10],[1,4],[3,10],[1,3],[4,10],[5,10],[6,10],[2,3],[7,10],[3,4],[8,10],[9,10],[10,10]];
 const names={'1/4':'One quarter there','1/3':'One third there','5/10':'Halfway there','2/3':'Two thirds there','3/4':'Three quarters there','10/10':'Deposit ready'};
 for(const [n,b] of checkpoints){
  const key=n+'/'+b,label=b===10?(n*10)+'%':key;
  add('share'+key,names[key]||label+' funded','Reach '+label+' of your deposit and purchase costs.'+(n===b?' Includes expected family cash gifts. Pending tax returns count once settled.':' Includes expected tax returns from recorded deductions.'),d.price>0&&d.pct>0&&goal>0&&(n===b?milestoneFunds:funds)*b>=goal*n,'trend');
 }
 const threshold=item=>{
  if(item.id.startsWith('cash'))return Number(item.id.slice(4));
  const [n,b]=item.id.slice(5).split('/').map(Number);
  return goal*n/b;
 };
 const firstDeposit=items.findIndex(item=>item.group===group);
 const depositItems=items.splice(firstDeposit);
 items.push(...depositItems.sort((left,right)=>threshold(left)-threshold(right)));
 group='Buy Your Property';
 add('approved','Pre-approved','Record a current conditional approval and its expiry date.',completed()[4],'doc');
 for(const [id,title,desc] of purchaseSteps)add('buy-step-'+id,title,desc,d.checks[id],'home');
 add('settled','Homeowner','Confirm settlement on your purchased property.',d.settled,'home');
 group='Protect Your Position';
 for(const [id,title,desc] of protectionSteps)add('protect-step-'+id,title,desc,d.checks[id],'shield');
 add('protect-booked','Protection adviser meeting booked','Book a simulated meeting with a financial adviser to discuss protection.',d.bookings.protection,'calendar');
 add('protected','Protection reviewed','Complete the simulated protection review.',d.protected,'shield');
 group='Super Contributions';
 add('tax-saved','First $1,000 in estimated tax savings','Record tax deductions and salary sacrifice with estimated savings of $1,000.',taxGroups(loggedRecords()).reduce((n,g)=>n+(g.saving||0),0)>=1000,'trend');
 fhssAwards(add);
 buyersData().forEach((_,i)=>{
  group=esc(buyerName(i))+'’s FHSS ATO milestones';
  for(const [key,title,desc] of fhssStages)add('ato-'+i+'-'+key,esc(buyerName(i))+'’s '+title.toLowerCase(),desc,d.fhssSteps?.[i]?.[key],'flag');
 });return items;
}
function newlyEarned(){return milestones().filter(m=>m.met&&!d.earned?.[m.id])}
function achievementDate(m){
 const match=/^ato-(\d+)-(.+)$/.exec(m.id);
 if(match)return d.fhssSteps?.[match[1]]?.[match[2]]||today();
 return today();
}
function initialiseAchievementGroups(){
 if(!d.provider||d.achievementGroupsVersion===4)return;
 const earned={...d.earned};
 for(const m of milestones()){
  if(!m.met||earned[m.id])continue;
  let prior;
  if(m.id.startsWith('goal-'))prior=earned.goals;
  if(m.id.startsWith('picture-'))prior=earned.picture;
  if(m.id==='advice-booked')prior=earned.plan;
  earned[m.id]=prior||achievementDate(m);
 }
 const old=d.earned;d.earned=earned;d.achievementGroupsVersion=4;
 try{localStorage.setItem(key,JSON.stringify(d))}catch{d.earned=old;delete d.achievementGroupsVersion}
}
function achievementDestination(id){
 const goals={'goal-area':'location','goal-price':'price','goal-date':'desired','goal-deposit':'pct'};
 if(goals[id])return ['stage1','[name="'+goals[id]+'"]'];
 if(id==='goals')return ['stage1','[data-form="goals"]'];
 if(id.startsWith('picture-income-'))return ['finances','[data-buyer="'+id.split('-').pop()+'"]'];
 if(id==='picture-cash'||id.startsWith('cash')||id.startsWith('share'))return ['snapshot','#newSnapshot'];
 if(id==='picture-invest')return ['snapshot','[name="houseInvest"]'];
 if(id==='picture-housing'||id==='picture-costs')return ['finances',finishedIncome(buyersData())?'#houseBudget':'#buyerIncome'];
 if(id==='picture')return ['finances','#buyerIncome'];
 if(id==='advice-booked'||id==='plan')return ['stage3','#adviceMeeting'];
 if(id==='advice-reviewed')return ['plan',''];
 if(id.startsWith('advice-'))return ['stage6','#implementationTasks'];
 if(id==='tax-saved')return ['fhss','.ledger'];
 if(id==='approved')return ['stage5','[data-form="approval"]'];
 if(id.startsWith('buy-step-'))return ['stage7','[data-check="'+id.slice(9)+'"]'];
 if(id.startsWith('protect-step-'))return ['stage8','[data-check="'+id.slice(13)+'"]'];
 if(id==='protect-booked'||id==='protected')return ['stage8','#protectionMeeting'];
 if(id==='settled')return ['stage7','[data-form="purchase"]'];
 const atoStep=/^ato-(\d+)-([a-z]+)$/.exec(id);
 if(atoStep)return ['fhss','[data-steps="'+atoStep[1]+'"] [name="'+atoStep[2]+'"]'];
 const annual=/(\d+)-(\d{4})$/.exec(id);
 if(annual)return ['fhss','[data-contribution-year="'+annual[1]+'-'+annual[2]+'"]'];
 return ['fhss','[data-ledger="new"]'];
}
let pendingAchievement='';
document.addEventListener('click',e=>{
 const link=e.target.closest('[data-achievement]');if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();const [where,selector]=achievementDestination(link.dataset.achievement);
 pendingAchievement=selector;if(modal.open)modal.close();go(where);
});
function focusAchievement(){
 if(!pendingAchievement)return;const selector=pendingAchievement;pendingAchievement='';
 requestAnimationFrame(()=>{
  let el=document.querySelector(selector)||document.querySelector('[data-ledger="new"]');if(!el)return;
  for(let parent=el;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
  if(el.type==='hidden'&&el.nextElementSibling)el=el.nextElementSibling;
  if(!el.matches('input,select,button,a,textarea'))el.tabIndex=-1;
  el.focus({preventScroll:true});el.scrollIntoView({block:'center'});
 });
}

function achievementList(){
 const groups=new Map(),items=milestones().filter(isCelebration),earned=d.earned||{},order=new Map(Object.keys(earned).map((id,i)=>[id,i]));
 const unlocked=m=>!!earned[m.id]&&(!m.live||m.met);
 for(const item of items){if(!groups.has(item.group))groups.set(item.group,[]);groups.get(item.group).push(item)}
 function tile(m){
  const date=String(earned[m.id]||'').slice(0,10);
  return '<a href="#'+achievementDestination(m.id)[0]+'" data-achievement="'+esc(m.id)+'" class="awardTile '+(unlocked(m)?'lit':'')+'">'+ico(m.icon)+'<div><strong>'+m.name+'</strong><small>'+m.description+'</small></div><span class="awardState">'+(unlocked(m)?'✓ Earned<br>'+esc(niceDay(date)) :'Upcoming')+'</span></a>'+(unlocked(m)?'<button class="textbutton" data-share-award="'+m.id+'">Share milestone</button>':'');
 }
 const count=items.filter(unlocked).length;
 const sections=[...groups].map(([title,list])=>{
  const past=list.filter(unlocked).sort((a,b)=>String(earned[b.id]).localeCompare(String(earned[a.id]))||order.get(b.id)-order.get(a.id));
  const [next,...future]=list.filter(m=>!unlocked(m));
  const tally=past.length+' / '+list.length+' completed';
  if(!next)return '<details class="milestoneGroup completeGroup"><summary><span class="finishSeal">'+icon('check')+'</span><span><strong>'+title+'</strong><small>Section complete · '+tally+'</small></span><span class="viewGroup">View all</span></summary>'+past.map(tile).join('')+'</details>';
  const disclosure=(label,entries)=>entries.length?'<details><summary>'+label+' ('+entries.length+')</summary>'+entries.map(tile).join('')+'</details>':'';
  return '<section class="milestoneGroup"><div class="spread"><h3>'+title+'</h3><small>'+tally+'</small></div><small>Next milestone</small>'+tile(next)+disclosure('View future milestones',future)+disclosure('View achievement history',past)+'</section>';
 });
 return '<section class="card achievementGroups"><div class="spread"><h2>Achievements</h2><b>'+count+' / '+items.length+'</b></div>'+progress(count/items.length*100)+sections.join('')+'</section>';
}
function showWins(items){
 if(!items.length)return;
 if(modal.open){modal.addEventListener('close',()=>showWins(items),{once:true});return}
 popup('Milestone(s) unlocked','<div class="winPanel"><div class="winEmblem">'+icon('flag')+'</div><span class="eyebrow">'+(items.length>1?items.length+' achievements':'New achievement')+'</span><h2><a href="#'+achievementDestination(items[items.length-1].id)[0]+'" data-achievement="'+esc(items[items.length-1].id)+'">'+items[items.length-1].name+'</a></h2><p>'+items[items.length-1].description+'</p>'+(items.length>1?'<div class="winNames">'+items.slice(0,-1).map(m=>'<a href="#'+achievementDestination(m.id)[0]+'" data-achievement="'+esc(m.id)+'">✓ '+m.name+'</a>').join('')+'</div>':'')+'<button class="action" data-act="close">Continue</button> '+jump('View achievements','profile','secondary')+'</div>');celebrate();
}
function snapshotPage(){
 const history=d.snapshots||[];
 return page('Update your finances','Record today’s balances to see how your purchase fund is tracking.')+
 '<div class="foot">'+jump('FHSS dashboard','fhss','action')+jump('Life after purchase','afford')+jump('Document vault','vault')+'</div>'+fundsCard()+'<form id="newSnapshot" class="card stack snapEditor"><div class="eyebrow">'+icon('finances')+' New snapshot</div><h2>How much have you saved?</h2>'+num('cash','Cash saved for your home ($)',d.entered.cash||d.cash?d.cash:'',true)+
 (hasFamilyGift()?giftField(d.giftAmount??''):'')+'<p class="muted">Enter your total balance today. Your previous snapshots stay in your history.</p><details><summary>Update investments and debts</summary><div class="formgrid">'+Object.entries(snapshotFields).slice(1).map(([k,label])=>num(k,label+' ($)',d.entered[k]||d[k]?d[k]:'')).join('')+'</div></details><button class="action">Save snapshot</button></form>'+
 '<div class="foot">'+jump('Edit income, expenses and financial details','finances','secondary')+'</div><section class="card mini"><h2>Snapshot history</h2>'+(history.length?history.slice().reverse().map((s,i)=>{
 const prev=history[history.length-i-2],sum=s.balances.cash+s.balances.houseInvest+(s.balances.fhss||0)+(s.balances.expectedReturn||0)+(s.balances.giftAmount||0),delta=prev?sum-prev.balances.cash-prev.balances.houseInvest-(prev.balances.fhss||0)-(prev.balances.expectedReturn||0)-(prev.balances.giftAmount||0):0;
 return '<details><summary>'+esc(new Date(s.time).toLocaleString('en-AU',{timeZone:'Australia/Sydney',dateStyle:'medium',timeStyle:'short'}))+' · '+money(sum)+'</summary><p>'+(prev?(delta>=0?'+':'−')+money(Math.abs(delta))+' since previous snapshot':'First recorded purchase fund')+'</p><div class="summary">'+Object.entries({...snapshotFields,...(s.balances.giftAmount!==undefined?{giftAmount:'Expected family cash gift'}:{}),...(s.balances.expectedReturn!==undefined?{expectedReturn:'Expected tax return'}:{}),...(s.balances.fhss!==undefined?{fhss:'Estimated FHSS release'}:{})}).map(([k,l])=>'<div><small>'+l+'</small><b>'+money(s.balances[k])+'</b></div>').join('')+'</div></details>';
 }).join(''):'<p>Your first saved snapshot will appear here.</p>')+'</section>';
}
document.addEventListener('submit',e=>{
 if(e.target.id!=='newSnapshot')return;e.preventDefault();
 const form=new FormData(e.target),before=structuredClone(d),balances={};
 for(const k of Object.keys(snapshotFields)){const raw=form.get(k);balances[k]=Number(raw||0);d[k]=balances[k];d.entered[k]=raw!=='';}
 if(d.houseInvest||d.invest)d.holdsInvest='Yes';
 if(d.credit||d.cardLimit)d.hasCards=true;
 if(hasFamilyGift()){d.giftAmount=Number(form.get('giftAmount')||0);balances.giftAmount=familyGift()}
 balances.fhss=fhssAvailable();balances.expectedReturn=expectedReturn();
 (d.snapshots??=[]).push({time:new Date().toISOString(),balances,goal:target(),monthly:d.monthly,income:d.income,expenses:d.expenses});
 if(!persist()){d=before;return}render();toast('Financial snapshot saved.');
});
