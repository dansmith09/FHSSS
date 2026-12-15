'use strict';
let projectionCache={};
function comparison(rate=d.monthly){
 if(!d.goalDone||target()<=0)return {link:'stage1',field:'price',action:'Set your property goal',reason:'Enter the target price to size your deposit.'};
 if(!finishedIncome(buyersData()))return {link:'finances',field:'amount0_0',action:'Complete individual incomes',reason:'Add each buyer’s income, pay frequency and HELP status so their own tax rate can be used.'};
 if(!d.financeDone||!d.budget)return {link:'finances',field:'housing',action:'Complete the household budget',reason:'Add available cash, housing costs and spending or savings history to project both paths.'};
 if(availablePurchaseFunds()>=target())return {met:true};
 const incomplete=buyersData().findIndex((person,i)=>{const opening=d.fhssOpening?.[i];return opening?.amount>0&&!fhssPosition(i).received&&!opening.usedLife&&!Number(person.usedLife)&&!loggedRecords().some(r=>(r.buyer??0)===i&&r.kind&&r.date<=opening.date)});
 if(incomplete>=0)return {link:'finances',field:'usedLife'+incomplete,action:'Add prior FHSS contributions',reason:'Enter the gross FHSS limit already used for '+esc(buyerName(incomplete))+' so the strategy can estimate the remaining contribution room.'};
 const input={people:buyersData().map((person,i)=>{const p=fhssPosition(i);return {...person,usedFY:Math.max(person.usedFY||0,p.years[p.year]||0),usedLife:p.received?50000:Math.max(person.usedLife||0,p.used)}}),cash:d.cash,assets:d.houseInvest+fhssAvailable(),expectedReturns:expectedReturnGroups().map(({fy,expected})=>({fy,expected})),saving:rate,goal:target(),bankRate:d.bankRate,sic:d.sic,start:today()};
 const key=JSON.stringify(input);if(projectionCache.key!==key)projectionCache={key,result:simulateFHSS(input)};
 const sim=projectionCache.result,point=sim.chosen;
 return {sim,point,amount:Math.round(point.fh-point.bank),date:sim.fhMonth===null?'Beyond 10 years':dateAt(sim.fhMonth),bankDate:sim.bankMonth===null?'Beyond 10 years':dateAt(sim.bankMonth)};
}
function comparisonChart(model){
 const {sim,point}=model,data=sim.history.slice(0,Math.max(2,point.m+1));
 const max=Math.max(target(),...data.map(x=>Math.max(x.bank,x.fh)),1),x=i=>55+440*i/Math.max(1,data.length-1),y=v=>130-110*v/max;
 const line=(k,c)=>'<polyline fill="none" stroke="'+c+'" stroke-width="3" points="'+data.map((p,i)=>x(i)+','+y(p[k])).join(' ')+'"/>';
 return '<div class="legend"><span><i></i>Bank account</span><span><i class="green"></i>FHSS + bank</span></div><svg class="graph" viewBox="0 0 530 160" role="img" aria-label="Bank and FHSS purchase funds by month"><g fill="var(--muted)" font-size="12">'+[0,.5,1].map(n=>'<text x="1" y="'+(y(max*n)+4)+'">'+money(max*n/1000)+'k</text><line x1="55" x2="500" y1="'+y(max*n)+'" y2="'+y(max*n)+'" stroke="var(--line)"/>').join('')+line('bank','var(--chart-2)')+line('fh','var(--chart-1)')+'<text x="55" y="154">Today</text><text x="500" y="154" text-anchor="end">'+dateAt(point.m)+'</text></g></svg>';
}
function explanation(m){let p=m.point;const row=(l,a,b)=>'<tr><th scope="row">'+l+'</th><td>'+a+'</td><td>'+b+'</td></tr>';
 return '<details class="explain"><summary>Explain this graph</summary><p>Both paths start with the same cash and receive the same monthly savings. Figures below compare funds available in '+dateAt(p.m)+(m.sim.fhMonth===null?' at the end of the ten-year illustration.':', the first modelled month the FHSS path can fund the purchase.')+'</p><div class="tableScroll"><table><thead><tr><th>At comparison date</th><th>Bank</th><th>FHSS + bank</th></tr></thead><tbody>'+
 row('Personal deductible contributions','—',money(p.paid))+row('Contributions tax (15%)','—',money(p.paid*.15))+row('Deemed earnings','—',money(p.earnings))+row('Gross FHSS release','—',money(p.release))+row('Estimated release tax after 30% offset','—',money(p.releaseTax))+row('Deduction tax savings received','—',money(p.refunds))+row('Bank interest before tax',money(p.bankInterest),money(p.sideInterest))+row('Tax on bank interest',money(p.bankTax),money(p.sideTax))+row('Cash in bank',money(p.bankCash),money(p.side))+row('Earmarked investment proceeds',money(d.houseInvest),money(d.houseInvest))+row('Existing estimated FHSS release',money(fhssAvailable()),money(fhssAvailable()))+row('Expected tax returns from recorded contributions',money(p.loggedReturns),money(p.loggedReturns))+row('Available for purchase',money(p.bank),money(p.fh))+row('Deposit-ready month',m.bankDate,m.date)+'</tbody></table></div><p class="muted">Cash balances already include net bank interest and any earlier tax refunds. The FHSS path adds the estimated net release to that cash and earmarked assets.</p></details>';
}
function ledger(m){const rows=m.point.ledger.map(l=>'<tr><td>'+l.date+'</td><td>'+esc(buyerName(l.buyer-1))+'</td><td>'+l.fy+'</td><td>'+money(l.amount)+'</td></tr>').join('');return '<details><summary>Projected contributions</summary>'+(rows?'<div class="tableScroll"><table><tr><th>Date</th><th>Member</th><th>FY ending</th><th>Amount</th></tr>'+rows+'</table></div>':'<p>No eligible contributions were modelled with these inputs.</p>')+'</details>'}
function assumptions(){return '<details><summary>Rates and modelling assumptions</summary><p>Models buyers above $60,000 individual gross income as potentially eligible. That threshold is a planning assumption. Each buyer must separately qualify for FHSS. Available cash is shared in proportion to unused cap room. We limit new deductible contributions to $15,000 per person per financial year, $50,000 lifetime and estimated concessional cap room after employer super (12% of salary), other contributions and prior usage.</p><p>Assumes valid deductions, no carry-forward caps, no Division 293 tax, and successful release at the first deposit-ready month. Deemed earnings compound daily from the start of the contribution month to the assumed determination. The October–December 2026 SIC rate is held constant unless edited. Deduction benefits are projected from October following each financial year. Past-due expected returns are included from the next projected month. Actual timing and assessment outcomes vary. Release tax uses incremental resident tax and Medicare after the 30% offset. The model reserves positive release tax and excludes later release-related refunds.</p><p>Bank interest accrues on unallocated cash, split equally between buyers and taxed at their estimated marginal rates including Medicare. Both scenarios use today’s income, budget and 2026–27 tax settings for up to ten years. Investment proceeds are held flat. Readiness reflects deposit and costs only. Allow time for actual ATO processing.</p>'+form('rates','Projection rates',field('bankRate','Illustrative bank interest (% p.a.)','number')+field('sic','Assumed FHSS deemed rate (% p.a.)','number'))+'<p><a href="'+ato+'" target="_blank" rel="noopener">ATO FHSS guidance</a> · <a href="https://www.ato.gov.au/tax-rates-and-codes/shortfall-interest-charge-rates" target="_blank" rel="noopener">ATO quarterly SIC rates</a></p></details>'}
function comparisonPanel(){const m=comparison();return potentialPanel()+'<section class="card"><div class="eyebrow">Savings projection</div><h2>When could you reach your goal?</h2><p>This forecast uses your available cash and savings rate and stops at deposit readiness. It can differ from the full-contribution scenario above.</p>'+(m.link?'<p>'+m.reason+'</p>'+strategyLink(m):m.met?'<p>Your available deposit already covers your target.</p>':'<div class="summary">'+sum('Cash-flow difference at '+dateAt(m.point.m),signedMoney(m.amount))+sum('FHSS deposit ready',m.date)+'</div>'+comparisonChart(m)+explanation(m)+ledger(m)) + assumptions()+'</section>'}


function potentialBenefit(){
 const start=today();
 let end=d.desired;
 if(end?.length===7){
  const [year,month]=end.split('-').map(Number);
  end=new Date(Date.UTC(year,month,0)).toISOString().slice(0,10);
 }
 if(!end||!Number.isFinite(Date.parse(end))||end<=start)return {link:'stage1',field:'desired',action:'Set a future purchase date',reason:'Choose when you expect to buy so we can count the financial years available.'};
 const people=buyersData(),prior=taxGroups(loggedRecords());
 const buyers=[];
 for(const [i,person] of people.entries()){
  if(!finishedIncome([person]))return {link:'finances',field:'amount'+i+'_0',action:'Complete '+esc(buyerName(i))+'’s income',reason:'Add income and HELP details for each buyer to estimate the deduction.'};
  const position=fhssPosition(i),opening=d.fhssOpening?.[i];
  if(opening?.amount&&!position.received&&!opening.usedLife&&!Number(person.usedLife)&&!loggedRecords().some(r=>(r.buyer??0)===i&&r.kind&&r.date<=opening.date))return {link:'finances',field:'usedLife'+i,action:'Add prior FHSS contributions',reason:'Enter the gross amount already counted for '+esc(buyerName(i))+' to check remaining FHSS room.'};
  const deductions=prior.find(g=>g.buyer===i&&g.fy===position.year)?.planned||0;
  buyers.push(potentialForBuyer(person,i,start,end,position,deductions));
 }
 const total=k=>buyers.reduce((sum,p)=>sum+p[k],0);
 return {buyers,total,amount:Math.round(total('benefit')),date:new Date(end).toLocaleDateString('en-AU',{month:'short',year:'numeric',timeZone:'UTC'})};
}
function potentialPanel(){
 const result=potentialBenefit();
 if(result.link)return '<section class="card"><h2>Potential benefit</h2><p>'+result.reason+'</p>'+strategyLink(result)+'</section>';
 const {buyers,total,amount,date}=result;
 const initial=buyers.reduce((sum,buyer)=>sum+buyer.rows.filter(r=>r.date===today()).reduce((n,r)=>n+r.amount,0),0);
 const funding=initial>d.cash?'<p class="strip">This scenario assumes '+money(initial)+' contributed now. Your recorded cash is '+money(d.cash)+'. See the savings projection below for a cash-based estimate.</p>':'';
 const row=(title,value)=>'<div><span>'+title+'</span><b>'+value+'</b></div>';
 const details=buyers.map((buyer,i)=>'<details><summary>'+esc(buyerName(i))+' · '+money(buyer.paid)+' contributed · '+signedMoney(Math.round(buyer.benefit))+' benefit</summary>'+
 (buyer.rows.length?'<div class="fundLines">'+buyer.rows.map(r=>row(niceDay(r.date),money(r.amount))).join('')+'</div><p>Estimated tax reduction including Medicare · '+money(buyer.saving)+'</p>':'<p>No further eligible contributions modelled for this buyer.</p>')+
 (buyer.extraRoom>0?'<p class="strip">This scenario needs an estimated '+money(buyer.extraRoom)+' in additional concessional cap room. Check eligibility for carry-forward amounts with an adviser.</p>':'')+'</details>').join('');
 return '<section class="card fundFeature"><h2>Potential benefit</h2><strong class="fundTotal">'+signedMoney(amount)+'</strong><p>Compared with saving the same amounts in a bank account through '+date+'.</p>'+funding+'<div class="fundLines">'+
 row('Deductible contributions',money(total('paid')))+row('Tax reduction incl. Medicare',money(total('saving')))+row('Contributions tax',money(-total('paid')*.15))+row('Release tax on contributions',money(-total('principalTax')))+row('Net contribution benefit',signedMoney(Math.round(total('contributions'))))+row('Deemed earnings after release tax',money(total('earnings')-total('earningsTax')))+row('Less after-tax bank interest',money(-total('interest')))+row('Net earnings difference',signedMoney(Math.round(total('growth'))))+'</div>'+
 (total('later')>.5?'<p class="strip">'+money(total('later'))+' of the estimated tax reduction may arrive after purchase. The total includes this later benefit.</p>':'')+
 '<p>Assumes each buyer can fund and deduct up to $15,000 now and each 1 July before purchase, within their remaining $50,000 lifetime FHSS limit. Recorded contributions reduce the available room.</p>'+details+
 '<details><summary>How this estimate works</summary><p>We assume sufficient cash, eligibility, valid notices and any needed carry-forward cap room. We use each buyer’s annual income, estimated resident tax and Medicare, 15% contributions tax and the 30% FHSS tax offset on the assessable release including deemed earnings. The comparison uses '+d.sic+'% deemed earnings and '+d.bankRate+'% bank interest before personal tax. Rates are held constant. Tax savings are kept aside without interest.</p><p>We assume determination on the target date and tax savings from October after each financial year. Allow time for processing. The estimate covers new contributions only, excludes Division 293 tax and assumes no changes to personal circumstances.</p><a href="'+ato+'" target="_blank" rel="noopener">ATO FHSS guidance</a></details></section>';
}
