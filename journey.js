'use strict';

// Keep the saved stage IDs and bookmarks while grouping related work in the navigation.
const journeyGroups=[
 {name:'Set your goal',pages:[1],icon:'target'},
 {name:'Know your position',pages:[2],icon:'finances'},
 {name:'Unlock your advantage',pages:[3],icon:'spark'},
 {name:'Build your deposit',pages:[4,6],icon:'layers'},
 {name:'Buy your home',pages:[5,7],icon:'home'},
 {name:'Protect your position',pages:[8],icon:'shield'}
];
function journeyState(){
 const done=completed();
 return journeyGroups.map(({name,icon,pages},i)=>{
  const complete=[done[0],done[1],done[2]||d.checks.strategyReview,done[3],done[6],done[7]][i]||i<5&&d.settled;
  const active=[d.price,d.people?.length,d.bookings.adviser||d.contrib.length,d.cash||d.houseInvest||d.contrib.length,d.properties.length||d.contract||d.approval!=='Not started'||d.bookings.broker,d.bookings.protection||protectionSteps.some(([k])=>d.checks[k])][i];
  const destination=pages.length===1?pages[0]:i===3?(done[2]&&!done[5]?6:4):(done[4]||d.contract||d.properties.length||d.settled?7:5);
  return {name,icon,complete,active,destination};
 });
}
function journeyStrip(){
 const states=journeyState(),count=states.filter(x=>x.complete).length;
 return '<section class="card stack"><div class="spread"><h2>Your journey</h2><b>'+count+' / 6</b></div>'+progress(count/6*100)+stageRows()+'</section>';
}
function stageRows(){
 const states=journeyState(),next=states.findIndex(x=>!x.complete);
 return states.map((s,i)=>'<button class="stage" data-act="go:stage'+s.destination+'">'+ico(s.complete?'check':s.icon)+'<span><small>Stage '+(i+1)+'</small><strong>'+s.name+'</strong></span><span class="status '+(s.complete?'done':s.active||i===next?'active':'')+'">'+(s.complete?'Completed':s.active||i===next?'In progress':'Upcoming')+'</span></button>').join('');
}
function journey(){
 return page('Your journey','Explore any stage at your own pace.')+'<div class="grid"><div class="stack">'+journeyStrip()+adminChecklist()+jump('Browse all tutorials','learn')+'</div><div class="stack">'+nextCard()+achievementList()+'</div></div>';
}
function stage(n){
 const index=journeyGroups.findIndex(group=>group.pages.includes(n));
 const group=journeyGroups[index],state=journeyState()[index];
 const tabs=group.pages.length>1?'<div class="choiceChips stageTabs">'+group.pages.map(id=>'<button aria-pressed="'+(id===n)+'" data-act="go:stage'+id+'">'+({4:'Savings',6:'Implementation',5:'Secure finance',7:'Property & settlement'})[id]+'</button>').join('')+'</div>':'';
 const tutorial=[0,3,0,4,10,6,9,11][n-1];
 const extras={
  1:()=>costPlanner(),2:()=>readinessCard(),
  3:()=>'<section class="card">'+check('strategyReview','I’ve reviewed my savings options')+'</section>',
  4:()=>ledgerCard()+(depositCovered()?'':payCard()+jump('See payday history','savings')),
  5:()=>jump('Model life after purchase','afford','action'),
  6:()=>jump('Open document vault','vault'),
  7:()=>jump('Compare homes and repayments','afford','action')
 };
 return jump('‹ Your journey','journey','back')+page(group.name,'','Stage '+(index+1)+' of 6 · '+(state.complete?'Completed':state.active?'In progress':'Upcoming'))+tabs+
 '<div class="stack">'+[goals,finances,optimise,depositStage,broker,execute,buy,protect][n-1]()+(extras[n]?.()||'')+jump('Learn · '+lessons[tutorial][0],'lesson'+tutorial,'secondary')+'</div>';
}
function quickSteps(){
 const a=d.walk.answers,count=a.buyers==='Couple'?2:1;
 const steps=[{id:'buyers',kind:'choice',title:'Who’s buying?',options:['Individual','Couple'],why:'We’ll work out an estimate for each buyer.'}];
 for(let i=0;i<count;i++)steps.push({id:'name'+i,kind:'text',label:'First name',title:i?'What’s your partner’s first name?':'What’s your first name?',why:'We’ll personalise each buyer’s estimate.'});
 steps.push(
  {id:'location',kind:'text',title:'Where would you love to live?',why:'A suburb or region is enough to start.'},
  {id:'price',kind:'money',min:1,title:'What price are you aiming for?',why:'We’ll start with a 5% deposit and $3,000 for other costs. Check duty and eligibility when you refine your goal.'},
  {id:'desired',kind:'purchaseMonth',title:'When would you like to buy?',why:'Your target month sets the time available to save.'},
  {id:'cash',kind:'money',title:'How much have you saved?',why:'Include cash already set aside for the purchase.'}
 );
 for(let i=0;i<count;i++)steps.push({id:'pay'+i,kind:'income',initial:blankStream(),title:buyerName(i,a)+', how much do you earn?',why:'Start with your main pay. We’ll assume salary and no HELP debt until you confirm your details.'});
 steps.push({id:'savingEstimate',kind:'frequency',title:count===2?'How much could you save together?':'How much could you save?',why:'Choose a comfortable amount after your everyday costs.',initial:{amount:'',freq:'Fortnightly'}});
 return steps.map(s=>({...s,group:'First home snapshot'}));
}
function saveQuick(){
 const a=d.walk.answers;
 const previous=structuredClone(d);
 d.buyers=a.buyers||'Individual';
 d.buyerNames=flowPeople(a).map((_,i)=>buyerName(i,a));d.names=d.buyerNames.join(' & ');
 for(const k of ['price','cash','desired','location'])if(a[k]!==undefined){d[k]=['cash','price'].includes(k)?Number(a[k]):a[k];d.entered[k]=true}
 d.people=flowPeople(a).map(p=>({...p,help:p.help||'No'}));
 d.goalDone=!!(d.location&&d.price&&d.desired);
 d.quick=true;d.quickSavings=a.savingEstimate;
 d.monthly=a.savingEstimate?yearly(a.savingEstimate.amount,a.savingEstimate.freq)/12:0;
 d.income=buyersData().reduce((n,p)=>n+estimateBuyer(p).net/12,0);
 d.walk=null;scenario=d.monthly;
 if(!persist()){d=previous;scenario=d.monthly;return}
 go('discover');
}
function quickResult(){
 const benefit=potentialBenefit(),income=finishedIncome(buyersData());
 const gross=buyersData().reduce((sum,p)=>sum+estimateBuyer(p).gross,0);
 const ceiling=borrowingCeiling(gross,d.loan,d.cardLimit,d.credit).ceiling;
 const bench=buyingEstimate(d.income,spendingBenchmark(householdSize(),3),d.cash,d.price,d.pct/100,d.costs,6,30,ceiling);
 const estimate=income&&gross>0?money(bench.capacity)+' – '+money(ceiling):'Add income';
 return '<div class="stack discover">'+page('Your first home snapshot',esc(d.location||'Your starting point'))+
 '<section class="card"><div class="summary">'+sum('Target property',d.price?money(d.price):'Set a price')+sum('Estimated upfront costs',d.price?money(target()):'Pending')+sum('Saved',d.entered.cash?money(d.cash):'Pending')+sum('Remaining',d.price&&d.entered.cash?money(gap()):'Pending')+'</div><h3>Indicative borrowing range</h3><strong>'+estimate+'</strong><p>Uses benchmark spending, a 6% loan rate plus a 3-point buffer, a 30-year term and a six-times-income ceiling. Confirm your debts, income and expenses next.</p></section>'+
 '<section class="proHero"><div class="eyebrow">Potential FHSS advantage</div>'+(benefit.link?strategyLink(benefit):countMoney(benefit.amount)+'<p>Illustrative difference versus bank savings through '+benefit.date+', assuming maximum eligible contributions and deductions.</p>'+jump('Show me how','stage3','action mint'))+'</section>'+
 '<p>Starting assumptions include salary income, no HELP debt, a 5% deposit and $3,000 in costs before duty. These are estimates.</p>'+refineButton()+jump('Open my dashboard','home')+jump('Add a referral code','referral')+'</div>';
}
function refineButton(){
 return '<button class="action" data-refine>Refine my snapshot</button>';
}
function startQuick(){
 d.walk={quick:true,version:7,at:0,answers:{}};d.guided=false;persist();go('setup');
}
function upcomingNotice(){
 return loggedRecords().find(r=>plansDeduction(r)&&(r.notice!==noticeStates[2]||Number(r.claimed||0)<personalDeduction(r)));
}
function nextAction(){
 if(d.walk)return ['Continue your setup','Pick up where you left off.','Resume','setup'];
 if(d.settled)return d.protected?['You’re a homeowner','Revisit your completed milestones.','View achievements','journey']:['Protect your position','Check cover, commitments and the people who depend on you.','Start a review','stage8'];
 if(d.contract)return ['Settlement '+(d.settlement?niceDay(d.settlement):'checklist'),'Confirm conditions, inspection and key collection.','Review settlement','stage7'];
 if(!d.goalDone)return ['Set your purchase goal','Add a location, price and purchase date.','Set my goal','stage1'];
 if(upcomingNotice())return ['Review your super paperwork','Check outstanding notices, acknowledgements and deductions.','Open FHSS tracker','fhss'];
 const assigned=teamWork().find(x=>!x.done);
 if(assigned)return ['Your team needs an update',assigned.text,'Review request','team'];
 if(completed()[4])return ['Your pre-approval expires '+niceDay(d.expiry),'Compare shortlisted homes and prepare for inspections.','Explore properties','stage7'];
 for(const role of ['broker','adviser'])if(d.bookings[role]&&!d.bookings[role].done)return ['Prepare for your '+role+' meeting',niceDay(d.bookings[role].date)+' · '+d.bookings[role].time+' Sydney time','Review appointment','team'];
 if(d.quick||!d.financeDone)return ['Refine your snapshot','Confirm income, spending and the assets available to buy.','Review details','refine'];
 if(depositCovered()||d.desired&&Date.parse(d.desired)-Date.parse(today())<=90*dayMs)return ['Check mortgage readiness','Review borrowing power, documents and timing with a broker.','Secure finance','stage5'];
 if(d.bookings.adviser?.done){
  const idx=tasks.findIndex((t,i)=>!d.checks['t'+i]&&t[2].every(k=>d.checks['t'+k]));
  if(idx>=0)return ['Put your plan into action',tasks[idx][0],'Review tasks','stage6'];
 }
 if(!d.bookings.adviser&&!d.checks.strategyReview)return ['Explore your advantage','Review the contribution assumptions and discuss your options.','Explore my plan','stage3'];
 return ['Check in on your deposit','Record current balances and see what has changed.','Update balances','snapshot'];
}
function nextCard(){
 const [title,detail,label,routeName]=nextAction();
 return '<section class="card next"><div class="eyebrow">'+icon('spark')+' Next step</div><h2>'+esc(title)+'</h2><p>'+esc(detail)+'</p>'+(routeName==='refine'?refineButton():jump(label,routeName,'action mint'))+'</section>';
}
function readinessCard(){
 const readyFunds=availablePurchaseFunds(),needed=targetBorrowing(d.price,d.pct/100,d.costs,readyFunds);
 const complete=d.goalDone&&d.financeDone&&d.budget&&finishedIncome(buyersData());
 const row=(k,v)=>'<div><span>'+k+'</span><b>'+v+'</b></div>';
 let finance='Add income and spending';
 if(complete){
  const {x}=householdBorrowing();
  finance=needed<=x.capacity?'Within estimate':money(needed-x.capacity)+' above estimate';
 }
 return '<section class="card stack"><h2>Purchase readiness</h2><div class="fundLines">'+
 row('Upfront funds',!d.goalDone||!d.entered.cash?'Add details':readyFunds>=target()?'Covered':money(target()-readyFunds)+' to go')+
 row('Target loan',d.goalDone?money(needed):'Set a goal')+row('Repayment test',finance)+
 row('Finance documents',Array.from({length:4},(_,i)=>d.checks['b'+i]).filter(Boolean).length+' / 4')+
 row('Pre-approval',completed()[4]?'Current':d.expiry&&d.expiry<today()?'Review expiry':esc(d.approval))+'</div><small>Assumes FHSS release. Pending gifts and tax returns are excluded. Estimates only.</small>'+jump('Review borrowing power','stage5')+jump('Compare life after purchase','afford','action')+'</section>';
}
function homePanels(goal,intro){
 if(d.walk?.quick)return intro+'<div class="stack">'+nextCard()+jump('View journey','journey')+'</div>';
 const loan=d.goalDone&&d.financeDone&&d.budget&&finishedIncome(buyersData())?householdBorrowing():null;
 const date=d.financeDone?ready():d.goalDone&&d.entered.cash&&d.monthly>0?dateAt(months()):'Add details';
 const checkin=d.snapshots?.at(-1)?.time||d.startDate;
 const due=Date.parse(today())-Date.parse(checkin)>=30*dayMs;
 const value=d.settled?'':d.contrib.length&&!d.bookings.adviser?.done?metric('layers','','FHSS tracker',money(fhssAvailable()),'Estimated net release','fhss'):strategyTile();
 const review=due&&!d.settled?'<button class="setupbar" data-act="go:snapshot">Monthly check-in due · Update your balances</button>':'';
 const hero=d.settled?'<section class="proHero"><div class="eyebrow">Settlement complete</div><h1>You’re a homeowner!</h1><p>'+esc(d.purchaseAddress)+'</p></section>':goal;
 return intro+'<div class="dashboardGrid"><div class="stack">'+hero+nextCard()+review+
 (d.goalDone&&!d.settled?'<section class="card"><div class="spread"><h2>Deposit forecast</h2><b>'+date+'</b></div><p>Target purchase · '+niceDay(d.desired)+'</p>'+(d.financeDone&&!depositCovered()&&!d.bookings.adviser?.done?projection():'')+'</section>':'')+'</div><div class="stack">'+
 (d.settled?'':'<div class="dashboardMetrics">'+value+metric('trend','','Monthly savings',d.financeDone||d.quickSavings?money(d.monthly):'Add details','Payday tracking','savings')+metric('home','','Borrowing power',loan?money(loan.lo)+' – '+money(loan.hi):'Explore','Review your position','stage5')+'</div>')+
 (d.settled?'':readinessCard())+recentAward()+jump('See your journey','journey')+'</div></div>';
}
function teamPage(){
 return page('Your team','Your professional contacts, appointments and shared work.')+'<div class="grid"><div class="stack">'+teamSection()+workPanel()+jump('Document vault','vault')+'</div><div class="stack">'+
 ['adviser','broker','protection'].map(role=>'<section class="card"><h2>'+({adviser:'Financial advice',broker:'Mortgage broker',protection:'Protection review'})[role]+'</h2><p>'+esc(directoryEntry(d.team?.[role==='protection'?'adviser':role]?.code)?.name||'Demo appointment')+'</p>'+booking(role,'Book a meeting')+'</section>').join('')+'</div></div>';
}
document.addEventListener('click',e=>{
 if(!e.target.closest('[data-refine]'))return;
 if(!d.walk){
  d.walk={version:7,at:0,answers:{buyers:d.buyers||'Individual',method:d.quickSavings?'Estimate savings':d.budget?.method||'Enter expenses',savingEstimate:d.quickSavings}};
  d.walk.at=flowSteps().findIndex(s=>s.id==='pct');
 }
 startFlow();
});

function adminChecklist(){
 const items=milestones().filter(m=>!isCelebration(m));
 return '<details class="card"><summary>Tasks and records · '+items.filter(m=>m.met).length+' / '+items.length+'</summary>'+items.map(m=>'<a class="awardTile '+(m.met?'lit':'')+'" href="#'+achievementDestination(m.id)[0]+'" data-achievement="'+m.id+'">'+ico(m.met?'check':m.icon)+'<span><strong>'+m.name+'</strong><small>'+m.description+'</small></span></a>').join('')+'</details>';
}
