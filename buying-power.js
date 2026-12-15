'use strict';
function borrowingCeiling(gross,loans,cardLimit,cardBalance){
 const debts=Math.max(0,loans||0)+Math.max(0,cardLimit||0,cardBalance||0);
 return {debts,ceiling:Math.max(0,Math.floor(6*gross-debts))};
}
function targetBorrowing(price,fraction,cost,funds){
 return Math.max(0,price-Math.max(price*fraction,funds-cost));
}
function monthlyLoanRepayment(amount,rate,years){
 const months=years*12,r=rate/1200;
 return r===0?amount/months:amount*r/-Math.expm1(-months*Math.log1p(r));
}
function hasFamilyGift(a={}){return (a.familySupport??d.familySupport??[]).includes('gift')}
function familyGift(a={}){return hasFamilyGift(a)?Math.max(0,Number(a.giftAmount??d.giftAmount)||0):0}
function giftField(amount){
 return num('giftAmount','Expected family cash gift ($)',amount)+'<small>Enter only the amount still to come. When you receive it, add it to cash savings and reduce this amount by the same amount.</small>';
}
function buyingEstimate(net,rest,funds,price,fraction,cost,rate,years,ceiling){
 const cash=Math.max(0,funds-cost),payment=Math.max(0,net-rest);
 const monthlyRate=(rate+3)/1200;
 const serviceable=Math.floor(payment*(-Math.expm1(-years*12*Math.log1p(monthlyRate)))/monthlyRate);
 const capacity=Math.min(serviceable,ceiling);
 const depositLimit=Math.floor(cash/fraction),incomeLimit=Math.floor(cash+capacity);
 const upfront=price*fraction+cost,assetGap=Math.max(0,upfront-funds);
 const loanNeeded=targetBorrowing(price,fraction,cost,funds);
 return {payment,capacity,depositLimit,incomeLimit,upfront,assetGap,loanNeeded,loanGap:Math.max(0,loanNeeded-capacity),priceNow:Math.min(incomeLimit,depositLimit)};
}
function spendingBenchmark(size,uplift){
 // ABS HES Table 9.1, total goods and services less selected-dwelling housing.
 const weekly=size===2?1376.79-247.32:712.25-185.31;
 const years=Math.max(0,(Date.parse(today())-Date.UTC(2016,5,30))/31557600000);
 return weekly*52/12*Math.pow(1+uplift/100,years);
}
const familyOptions=[
 ['gift','Cash gift','Family gives you money towards the purchase with no repayment expected. Include it in cash savings once received.'],
 ['equity','Equity pledge','Family offers equity in their property as security. This can form part of a guarantee and puts the pledged property at risk.'],
 ['guarantee','Loan guarantee','Family agrees to cover the guaranteed amount if you cannot repay. A broker can explain the amount, security and release conditions.'],
 ['unsure','Still discussing it','You can explore the options together before deciding.'],
 ['none','No family assistance planned','Plan using your household’s own funds.']
];
function familyFields(selected,onboarding=false,amount=d.giftAmount??''){
 const first=onboarding?'<button type="button" class="familyUndecided" data-family-unsure aria-pressed="'+selected.includes('unsure')+'"><strong>Still discussing this</strong><small>Continue and revisit family support later.</small></button>':'';
 return first+'<fieldset class="familyOptions"><legend>Choose all that apply</legend>'+familyOptions.filter(([key])=>!onboarding||key!=='unsure').map(([key,title,detail])=>'<label><input type="checkbox" name="familyOption" value="'+key+'" '+(selected.includes(key)?'checked':'')+'><span><strong>'+title+'</strong><small>'+detail+'</small></span></label>').join('')+'</fieldset><div data-gift-field '+(selected.includes('gift')?'':'hidden')+'>'+giftField(amount)+'</div>';
}
function familySelection(form){return Array.from(form.querySelectorAll('[name="familyOption"]:checked'),el=>el.value)}
document.addEventListener('change',e=>{
 if(e.target.name!=='familyOption')return;
 const exclusive=value=>value==='none'||value==='unsure';
 for(const el of e.target.form.querySelectorAll('[name="familyOption"]')){
  if(e.target.checked&&el!==e.target&&(exclusive(e.target.value)||exclusive(el.value)))el.checked=false;
 }
 e.target.form.querySelector('[data-gift-field]').hidden=!familySelection(e.target.form).includes('gift');
});
function familySummary(){
 const choices=familyOptions.filter(([key])=>d.familySupport?.includes(key));
 return '<p><b>Family support</b> · '+(choices.map(x=>x[1]).join(', ')||'No details added')+' <button type="button" class="reviewLink" data-family-edit>'+ (choices.length?'Update':'Add details')+'</button></p>';
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-family-unsure]')){d.walk.answers.familySupport=['unsure'];advanceFlow();return}
 if(e.target.closest('[data-family-edit]'))popup('Family support','<form id="familyEdit" class="stack">'+familyFields(d.familySupport||[])+'<button class="action">Save family support</button></form>');
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='familyEdit')return;
 e.preventDefault();
 const before=d.familySupport,oldGift=d.giftAmount;
 d.familySupport=familySelection(e.target);
 d.giftAmount=hasFamilyGift()?Number(e.target.elements.giftAmount.value):0;
 if(!persist()){d.familySupport=before;d.giftAmount=oldGift;return}
 modal.close();render();toast('Family support updated.');
});
function brokerPrompt(){
 const days=d.desired?(Date.parse(d.desired)-Date.parse(today()))/86400000:null;
 const text=days!==null&&days>=0&&days<=90?'Your target purchase is approaching. Ask your broker whether you are ready to seek conditional pre-approval.':'A broker can review your budget and borrowing range now. Time conditional pre-approval for when you are ready to make offers.';
 return '<div class="brokerPrompt"><h3>Explore your options with a broker</h3>'+familySummary()+'<p>If your parents can go guarantor, their property may provide security for part of the deposit. This could help you buy with less cash upfront. The lender still assesses your repayments, and your parents could have to pay if you cannot.</p><p>A mortgage broker can compare lenders, check whether borrowing above this estimate is realistic and explain family guarantee options. A financial adviser can help your family weigh the impact on their finances.</p>'+jump('Discuss with a financial adviser','stage3','secondary')+'<p>'+text+' Pre-approvals expire. Your lender sets the validity period and may reassess your circumstances.</p>'+booking('broker','Meet a mortgage broker')+'</div>';
}
function buyingPowerCard(){
 const needs=[];
 if(!(d.price>0&&d.pct>0&&d.pct<=100))needs.push(jump('Set your price and deposit','stage1','secondary'));
 if(!d.entered.cash)needs.push(jump('Add available purchase funds','snapshot','secondary'));
 if(!finishedIncome(buyersData())||!d.budget)needs.push(jump('Complete income and spending','finances','secondary'));
 const head='<section class="card powerCard"><div class="eyebrow">'+icon('home')+' Buying power</div><h2>What could you buy today?</h2>';
 if(needs.length)return head+'<p>Compare the price your income can support with the deposit and purchase costs you can cover today.</p><div class="foot">'+needs.join('')+'</div>'+brokerPrompt()+'</section>';
 const {gross,net,debts,ceiling,rest,funds,rate,years,uplift,x,benchmark,reference,lo,hi}=householdBorrowing();
 const loan=targetBorrowing(d.price,d.pct/100,d.costs,funds+familyGift());
 const repayment=monthlyLoanRepayment(loan,rate,years);
 const scenarios='<h3>Potential borrowing range</h3><strong class="rangeValue">'+(lo===hi?money(lo):money(lo)+' – '+money(hi))+'</strong><p>Expense-based floor to six-times-income planning ceiling.</p><div class="fundLines"><div><span>6× income ceiling for a new loan</span><b>'+money(ceiling)+'</b></div><div><span>Your expenses · '+money(rest)+'/mo</span><b>'+money(x.capacity)+'</b></div><div><span>Australian '+(householdSize()===2?'couple-only':'one-person')+' benchmark · '+money(benchmark)+'/mo</span><b>'+money(reference.capacity)+'</b></div></div><p>'+(lo===hi?'The expense-based floor reaches the income ceiling. ':'')+'Your repayment capacity can bring the estimate below the 6× ceiling. The spending benchmark shows how a different expense assessment could change the result. Lenders verify actual expenses, debts and their own minimums. Higher declared spending can reduce the amount available.</p>';
 const barrier=ceiling>=loan?'Your target loan fits within the income ceiling. You may be eligible. A broker can check your deposit and the repayments you can afford.':'Your target loan exceeds the planning ceiling. A broker can review your options.';
 return head+'<strong class="powerValue">'+money(x.priceNow)+'</strong><small>Illustrative purchase price assuming any FHSS funds are released. Pending tax returns are excluded.</small><p class="strip"><b>'+barrier+'</b><br>Goal property · '+money(d.price)+'</p><div class="powerRow"><strong>Upfront funds</strong><span>'+money(funds)+' available · '+money(x.upfront)+' needed</span><b>'+(x.assetGap?money(Math.ceil(x.assetGap))+' short':'Covered')+'</b></div><div class="powerRow"><strong>Borrowing power</strong><span>'+money(x.capacity)+' estimated loan · '+money(x.loanNeeded)+' needed'+(familyGift()?' before the family gift':'')+'</span><b>'+(x.loanGap?money(Math.ceil(x.loanGap))+' short':'Within estimate')+'</b></div>'+scenarios+'<section class="strip"><h3>Indicative loan repayment</h3><strong>'+money(repayment)+' per month</strong><p>On a target loan of '+money(loan)+' at '+rate+'% over '+years+' years. Principal and interest, excluding fees.'+(familyGift()?' Assumes your expected '+money(familyGift())+' family gift is received before purchase.':'')+'</p></section>'+brokerPrompt()+'<details><summary>How we calculate your borrowing range</summary><p><strong>Your lower estimate · '+money(lo)+'</strong></p><p>We run two tests, one with your recorded non-housing expenses and one with the spending benchmark. Each uses monthly take-home pay less the expenses in that scenario. If expenses meet or exceed income, the repayment budget is zero. This gives monthly repayment budgets of '+money(x.payment)+' and '+money(reference.payment)+' respectively.</p><p>We convert each payment to a principal-and-interest loan over '+years+' years at an assessment rate of '+(Number(rate)+3).toFixed(1)+'%. We apply the income ceiling to each result and display the smaller amount as the floor. The upper end is the six-times-income ceiling. A lender could assess a lower amount.</p><p>For the upper limit we take six times your household’s annual gross income ('+money(gross)+') and subtract '+money(debts)+' in recorded loans and card limits. We use the card balance if the recorded limit is lower. HELP repayments affect take-home pay. The HELP balance is excluded from this debt calculation.</p><p>From 1 February 2026, APRA allows banks to write up to 20% of their in-scope new owner-occupier lending at a debt-to-income ratio of six or higher. We use six as a planning ceiling. A lender may approve a different amount after assessing your application. <a href="https://www.apra.gov.au/system/files/2025-11/Implementation%20Details%20-%20DTI%20limit.pdf" target="_blank" rel="noopener">APRA’s debt-to-income lending limits</a></p><p>We start with '+money(net)+' monthly take-home after estimated tax and HELP. We allow '+money(rest)+' for ongoing monthly living costs and debt repayments, assuming current housing costs end at purchase.</p><p>With '+d.pct+'% down and '+money(d.costs)+' reserved for costs, your deposit supports a price of '+money(x.depositLimit)+'. Your available funds plus the estimated loan support '+money(x.incomeLimit)+'. The lower figure sets today’s estimate. For the goal loan we assume at least the target deposit and use any additional available purchase funds.</p><p>The comparison uses Australian Bureau of Statistics 2015–16 Household Expenditure Survey, Table 9.1. Weekly spending excluding current housing was $1,129.47 for a couple without children and $526.94 for one person. We apply an illustrative '+uplift+'% annual uplift from June 2016. Change it below. The reference excludes housing and does not model your specific debt repayments or dependants. <a href="https://www.abs.gov.au/statistics/economy/finance/household-expenditure-survey-australia-summary-results/2015-16" target="_blank" rel="noopener">ABS household expenditure data</a></p><p>The rate, term and spending benchmark uplift below are planning assumptions. We add a 3 percentage point assessment buffer. Lenders also assess credit limits, dependants, expenses, property and eligibility. Check that purchase costs include applicable duty.</p><a href="https://www.apra.gov.au/news-and-publications/apra-keeps-macroprudential-policy-settings-steady-heightened-risk-environment" target="_blank" rel="noopener">APRA serviceability buffer</a><form class="stack powerSettings">'+[['rate','Loan rate (%)',rate,0,20],['years','Loan term (years)',years,1,40],['uplift','Annual benchmark cost uplift (%)',uplift,0,10]].map(([k,label,v,min,max])=>'<label class="field">'+label+'<input type="number" name="'+k+'" min="'+min+'" max="'+max+'" step="'+(k==='years'?'1':'.1')+'" required value="'+v+'"></label>').join('')+'<button class="secondary">Update estimate</button></form></details><small>Illustrative lending estimate. A broker or lender can assess your application.</small></section>';
}
document.addEventListener('submit',e=>{if(!e.target.matches('.powerSettings'))return;e.preventDefault();const data=new FormData(e.target);d.powerSettings=Object.fromEntries(['rate','years','uplift'].map(k=>[k,Number(data.get(k))]));persist();render();toast('Buying power updated.')});

function householdBorrowing(){
 const incomes=buyersData().map(estimateBuyer);
 const gross=incomes.reduce((sum,p)=>sum+p.gross,0),net=incomes.reduce((sum,p)=>sum+p.net/12,0);
 const {debts,ceiling}=borrowingCeiling(gross,d.loan,d.cardLimit,d.credit);
 const rest=Math.max(0,d.expenses-yearly(d.budget.housing,d.budget.housingFreq)/12),funds=availablePurchaseFunds();
 const {rate=6,years=30,uplift=3}=d.powerSettings||{};
 const x=buyingEstimate(net,rest,funds,d.price,d.pct/100,d.costs,rate,years,ceiling);
 const benchmark=spendingBenchmark(householdSize(),uplift),reference=buyingEstimate(net,benchmark,funds,d.price,d.pct/100,d.costs,rate,years,ceiling);
 const lo=Math.min(x.capacity,reference.capacity),hi=ceiling;
 return {gross,net,debts,ceiling,rest,funds,rate,years,uplift,x,benchmark,reference,lo,hi};
}
