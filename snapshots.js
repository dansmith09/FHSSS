'use strict';
const purchaseCostNote='Starting allowance: $2,000 for conveyancing and searches, $600 for inspections and $400 for settlement or lender fees. Add any transfer duty, registration costs or other charges that apply to your purchase.';
function buyerName(i,a={}){return String(a['name'+i]||d.buyerNames?.[i]||('Buyer '+(i+1))).trim()}
function snapshotBars(rows){const max=Math.max(1,...rows.map(r=>r[1]));return '<div class="snapBars">'+rows.map(([label,val],i)=>'<div><div class="spread"><span>'+label+'</span><b>'+money(val)+'</b></div><div class="snapRail"><i style="width:'+Math.max(0,val/max*100)+'%;--tone:'+'var(--chart-'+(i%4+1)+')'+'"></i></div></div>').join('')+'</div>'}
function incomeBars(people){if(!finishedIncome(people))return '';const sums=people.map(estimateBuyer).reduce((s,p)=>({gross:s.gross+p.gross,net:s.net+p.net,help:s.help+p.help}),{gross:0,net:0,help:0});return snapshotBars([['Estimated gross income',sums.gross],['Estimated income tax and Medicare',sums.gross-sums.net-sums.help],...(sums.help>0?[['Estimated HELP repayments',sums.help]]:[]),['Estimated take-home income',sums.net]])}
function investmentBars(a={}){return snapshotBars([['Cash towards purchase',Number(a.cash??d.cash)],['Investments towards purchase',Number(a.houseInvest??d.houseInvest)],['Estimated FHSS release',fhssAvailable(a)],['Expected tax return',expectedReturn(a)],...(hasFamilyGift(a)?[['Expected family cash gift',familyGift(a)]]:[]),['Investments to keep',Number(a.invest??d.invest)]])}
function incomeWeights(a){
 const people=Object.keys(a).some(k=>k!=='split')?flowPeople(a):buyersData();
 if(people.length!==2||!finishedIncome(people))return null;
 const net=people.map(p=>estimateBuyer(p).net),total=net[0]+net[1];return total>0?net.map(v=>v/total):null;
}
function splitPicker(a={}){
 if((a.buyers||d.buyers)!=='Couple')return '';
 const weights=incomeWeights(a),mode=a.split||d.paySplit||'Equal';
 const pct=Number(a.customShare??d.customShare??50);
 return '<div class="splitControl"><label class="field">Split your household savings goal<select name="split"><option value="Equal">50 / 50</option><option value="Income" '+(mode==='Income'&&weights?'selected':'')+' '+(weights?'':'disabled')+'>By income</option><option value="Custom" '+(mode==='Custom'?'selected':'')+'>Custom split</option></select></label><label class="field" data-custom-share '+(mode==='Custom'?'':'hidden')+'><span data-share-label>'+esc(buyerName(0,a))+' '+pct+'% · '+esc(buyerName(1,a))+' '+(100-pct)+'%</span><input type="range" name="customShare" aria-label="First buyer’s share" min="0" max="100" value="'+pct+'"></label>'+(weights?'':'<small>Complete both incomes to use an income split.</small>')+'</div>';
}
function goalPace(a,i,freq,anchor){
 const get=k=>a[k]??d[k],date=get('desired'),goal=Number(get('price'))*Number(get('pct'))/100+Number(get('costs')),start=today(),days=(Date.parse(date)-Date.parse(start))/86400000;
 if(!date||!get('price')||!get('pct'))return {text:'Add your target price, deposit percentage and purchase date for a payday estimate.'};
 const cashKnown=a.cash!==undefined||d.entered.cash;
 if(!cashKnown)return {text:'Add your current deposit savings to calculate the amount still needed.'};
 const gap=Math.max(0,goal-Number(get('cash'))-Number(get('houseInvest'))-familyGift(a)-fhssAvailable(a)-expectedBy(expectedReturnGroups(a),date)),when=niceDay(date);
 if(gap===0)return {text:'Your projected purchase funds cover the '+money(goal)+' upfront target.'};
 if(!(days>0))return {text:'Your purchase date has arrived. Update it to see a forward savings target.'};
 let count=0;if(anchor&&freq){for(let j=0;j<100000;j++){const day=cycleDate(anchor,freq,j);if(day>date)break;if(day>=start)count++}}
 const couple=get('buyers')==='Couple',mode=a.split||d.paySplit,pct=Number(a.customShare??d.customShare??50)/100,weights=couple&&mode==='Custom'?[pct,1-pct]:couple&&mode==='Income'?incomeWeights(a):null,share=couple?gap*(weights?weights[i]:.5):gap,amount=count?Math.ceil(share/count):null;
 return {amount,text:'To reach '+money(goal)+' upfront by '+when+' ('+days+' days), your household needs another '+money(gap)+', about '+money(gap/days*365.25/12)+' per month. '+(count?(couple?(weights?'Using a '+Math.round(weights[i]*100)+(mode==='Custom'?'% custom share, ':'% take-home income share, '):'Split equally, '):'')+buyerName(i,a)+' would save '+money(amount)+' over each of '+count+' remaining paydays.':anchor?'There are no scheduled paydays left before this date.':'Choose a payday to calculate your share.')};
}

function snapshotBreakdown(title,rows){
 const colour=i=>'var(--chart-'+(i%4+1)+')';
 const segments=rows.map(([,n],i)=>n>0?'<i style="flex:'+n+';background:'+colour(i)+'"></i>':'').join('');
 return '<h4>'+title+'</h4><div class="snapshotStack" aria-hidden="true">'+segments+'</div><dl>'+rows.map(([label,n],i)=>'<div><dt><i style="background:'+colour(i)+'"></i>'+label+'</dt><dd>'+(n==null?'Not entered':money(n))+'</dd></div>').join('')+'</dl>';
}
function finalSnapshot(a){
 const balance=k=>a[k]!=null?Number(a[k]):d.entered[k]||d[k]?Number(d[k]):null;
 const assets=[['Cash for your home',balance('cash')],['Purchase investments',balance('houseInvest')],['Investments to keep',balance('invest')],['Estimated FHSS release',fhssAvailable(a)],['Expected tax return',expectedReturn(a)],...(hasFamilyGift(a)?[['Expected family cash gift',familyGift(a)]]:[])];
 if((a.hasInvest??d.holdsInvest)==='No'){assets[1][1]=0;assets[2][1]=0}
 const debts=[['Outstanding loans',balance('loan')],['Credit card balances',balance('credit')],['HELP debt',balance('help')]];
 const total=rows=>rows.reduce((v,[,n])=>v+(n||0),0);
 const position='<section class="readyCard"><h3>Household balance sheet</h3><strong>'+money(total(assets)-total(debts))+'</strong><p>Net position from recorded balances. Unentered balances are excluded.</p>'+snapshotBreakdown('Assets · '+money(total(assets)),assets)+snapshotBreakdown('Liabilities · '+money(total(debts))+' recorded',debts)+'<button type="button" class="secondary" data-review-debts>Review debt balances</button></section>';
 const people=flowPeople(a);
 let flows='<p>Complete each buyer’s income and HELP details to see household cash flow.</p>';
 if(finishedIncome(people)){
  const estimates=people.map(estimateBuyer),gross=estimates.reduce((v,p)=>v+p.gross,0),net=estimates.reduce((v,p)=>v+p.net,0),help=estimates.reduce((v,p)=>v+p.help,0);
  const housing=a.housing??(d.budget?{amount:d.budget.housing,freq:d.budget.housingFreq}:null);
  const budget=budgetFromFlow({...a,housing});
  const h=housing?yearly(housing.amount,housing.freq):null;
  const rest=budget&&!budget.invalid?budget.rest*12:!a.housing&&!a.method&&!a.rest&&d.financeDone&&h!=null?Math.max(0,d.expenses*12-h):null;
  const surplus=h!=null&&rest!=null?net-h-rest:null;
  const rows=[['Income tax and Medicare',gross-net-help],...(help?[['HELP repayments',help]]:[]),['Housing spending',h],['Lifestyle spending',rest],['Savings capacity',surplus==null?null:Math.max(0,surplus)]];
  flows='<strong>'+money(gross)+'</strong><p>Estimated gross household income per year · '+money(net)+' take-home</p>'+snapshotBreakdown('Annual income and spending',rows)+(surplus!=null&&surplus<0?'<p>Spending exceeds take-home income by '+money(-surplus)+' per year.</p>':rest==null?'<p>Complete spending details to estimate savings capacity.</p>':'');
 }
 return '<div class="readyCharts">'+position+'<section class="readyCard"><h3>Household cash flow</h3>'+flows+'</section></div>';
}
