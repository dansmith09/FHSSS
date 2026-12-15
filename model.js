'use strict';
const periods={Weekly:52,Fortnightly:26,Monthly:12,Quarterly:4,Annually:1};
const yearly=(amount,frequency)=>Number(amount||0)*periods[frequency];
const positive=x=>Math.max(0,x);
function taxParts(x){
 const bracket=positive(x-18200)*.15+positive(x-45000)*.15+positive(x-135000)*.07+positive(x-190000)*.08;
 const lito=positive(700-.05*Math.min(7500,positive(x-37500))-.015*positive(x-45000));
 const levy=Math.min(x*.02,positive(x-28011)*.1);
 return {income:positive(bracket-lito),levy};
}
function tax(x){const t=taxParts(x);return t.income+t.levy}
function repayment(x){return x<=69528?0:x<=129717?(x-69528)*.15:x<=186050?9028+(x-129717)*.17:x*.1}
function afterTax(g,help){return g-tax(g)-(help?repayment(g):0)}
function estimateBuyer(p){
 let gross=0,salary=0;
 const help=p.help==='Yes', streams=[];
 for(const stream of p.streams){
  let amount=yearly(stream.amount,stream.freq);
  if(stream.basis==='Net'){const before=afterTax(gross,help);let low=0,high=amount*3+100;
   for(let i=0;i<55;i++){const mid=(low+high)/2;if(afterTax(gross+mid,help)-before<amount)low=mid;else high=mid}amount=(low+high)/2;
  }
  streams.push(amount);gross+=amount;if(stream.kind==='Salary or wages')salary+=amount;
 }
 return {gross,salary,streams,net:afterTax(gross,help),withheld:salary-afterTax(salary,help),help:help?repayment(gross):0};
}
const dayMs=86400000,fyOf=t=>t.getUTCFullYear()+(t.getUTCMonth()>=6?1:0);
function simulateFHSS({people,cash,assets,saving,goal,bankRate,sic,start,expectedReturns=[]}){
 const pool=people.map(p=>({...estimateBuyer(p),usedFY:Number(p.usedFY||0),usedLife:Math.max(Number(p.usedFY||0),Number(p.usedLife||0)),otherSuper:Number(p.otherSuper||0),paid:0,annual:0,release:0,refundDue:0,ledger:[]}));
 const day0=new Date(start+'T00:00:00Z'),initialFY=fyOf(day0);
 let bank=cash,side=cash,bankInterest=0,sideInterest=0,bankTax=0,sideTax=0,refunds=0,prev=day0,lastFY=initialFY,bankMonth=null,fhMonth=null,chosen=null;
 const history=[];
 const interestTax=interest=>pool.reduce((acc,p)=>acc+(tax(p.gross+1)-tax(p.gross))*interest/pool.length,0);
 for(let m=0;m<=120;m++){
  const t=new Date(Date.UTC(day0.getUTCFullYear(),day0.getUTCMonth()+m,1));
  t.setUTCDate(Math.min(day0.getUTCDate(),new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate()));
  const fy=fyOf(t),days=(t-prev)/dayMs, growth=Math.pow(1+sic/100/365,days);
  if(m){
   const bi=bank*bankRate/100*days/365,si=side*bankRate/100*days/365,bt=interestTax(bi),st=interestTax(si);
   bank+=bi-bt+saving;side+=si-st+saving;bankInterest+=bi;sideInterest+=si;bankTax+=bt;sideTax+=st;
   pool.forEach(p=>p.release*=growth);
  }
  if(fy!==lastFY){pool.forEach(p=>{p.refundDue+=tax(p.gross)-tax(p.gross-p.annual);p.annual=0});lastFY=fy}
  if(t.getUTCMonth()===9){pool.forEach(p=>{refunds+=p.refundDue;side+=p.refundDue;p.refundDue=0})}
  const taxOnRelease=p=>{const income=positive(p.gross-p.annual),base=taxParts(income),top=taxParts(income+p.release);
   return positive(positive(top.income-p.release*.3)-base.income+top.levy-base.levy)};
  const loggedReturns=m?expectedBy(expectedReturns,t.toISOString().slice(0,10)):0;
  const snapshot=()=>{const release=pool.reduce((n,p)=>n+p.release,0),releaseTax=pool.reduce((n,p)=>n+taxOnRelease(p),0),paid=pool.reduce((n,p)=>n+p.paid,0);
   return {m,loggedReturns,bank:bank+assets+loggedReturns,fh:side+assets+release-releaseTax+loggedReturns,bankInterest,sideInterest,bankTax,sideTax,paid,release,releaseTax,earnings:release-paid*.85,refunds,side,bankCash:bank,assets,ledger:pool.flatMap((p,i)=>p.ledger.map(l=>({...l,buyer:i+1})))}
  };
  let point=snapshot();
  if(point.fh<goal&&fhMonth===null){
   const limits=pool.map(p=>p.gross>60000?positive(Math.min(15000-(fy===initialFY?p.usedFY:0)-p.annual,50000-p.usedLife-p.paid,32500-Math.min(32500,p.salary*.12)-p.otherSuper-(fy===initialFY?p.usedFY:0)-p.annual)):0);
   const total=limits.reduce((a,b)=>a+b,0),available=Math.min(side,total);
   pool.forEach((p,i)=>{const contribution=total?available*limits[i]/total:0;if(contribution<.01)return;
    p.annual+=contribution;p.paid+=contribution;side-=contribution;
    p.release+=contribution*.85*Math.pow(1+sic/100/365,t.getUTCDate()-1);
    p.ledger.push({date:t.toISOString().slice(0,10),fy,amount:contribution});
   });
   side=positive(side);point=snapshot();
  }
  history.push({m,bank:point.bank,fh:point.fh});
  if(bankMonth===null&&point.bank>=goal)bankMonth=m;
  if(fhMonth===null&&point.fh>=goal){fhMonth=m;chosen=point}
  if(bankMonth!==null&&fhMonth!==null)break;
  if(m===120&&!chosen)chosen=point;
  prev=t;
 }
 return {bankMonth,fhMonth,chosen,history};
}

// Compare identical deposits on identical dates, independently of the cash-flow forecast.
function potentialForBuyer(person,index,start,end,position,priorDeductions){
 const {gross,salary}=estimateBuyer(person);
 const firstFY=fyOf(new Date(start)),lastFY=fyOf(new Date(end));
 const usedFY=Math.max(Number(person.usedFY||0),position.years[firstFY]||0);
 const usedLife=Math.max(usedFY,Number(person.usedLife||0),position.used);
 let remaining=position.received||d.fhssSteps?.[index]?.release||d.fhssSteps?.[index]?.determination?0:positive(50000-usedLife);
 const rows=[];
 let paid=0,saving=0,earnings=0,interest=0,later=0,extraRoom=0;
 const income=positive(gross-priorDeductions);
 const annualTax=(amount,fy)=>taxForFY(amount,fy)+taxParts(amount).levy;
 let releaseIncome=lastFY===firstFY?income:gross;
 for(let fy=firstFY;fy<=lastFY&&remaining>0;fy++){
  const date=fy===firstFY?start:(fy-1)+'-07-01';
  if(date>=end)break;
  const already=fy===firstFY?usedFY:0;
  const base=fy===firstFY?income:gross;
  const amount=Math.min(remaining,positive(15000-already),base);
  if(!amount)continue;
  const reduction=annualTax(base,fy)-annualTax(base-amount,fy);
  const days=(Date.parse(end)-Date.parse(date))/dayMs;
  const marginal=annualTax(base+1,fy)-annualTax(base,fy);
  const bankGain=amount*Math.expm1(days*Math.log1p(d.bankRate/100*(1-marginal)/365));
  const monthStart=Date.parse(date.slice(0,7)+'-01');
  const deemedDays=(Date.parse(end)-monthStart)/dayMs+1;
  const gain=amount*.85*Math.expm1(deemedDays*Math.log1p(d.sic/100/365));
  const room=positive(32500-salary*.12-Number(person.otherSuper||0)-already);
  extraRoom+=positive(amount-room);
  if(fy===lastFY)releaseIncome=base-amount;
  if(end<fy+'-10-01')later+=reduction;
  paid+=amount;remaining-=amount;saving+=reduction;earnings+=gain;interest+=bankGain;
  rows.push({date,fy,amount,reduction});
 }
 const releaseTax=amount=>{
  const taxAfterOffset=positive(taxForFY(releaseIncome+amount,lastFY)-amount*.30);
  return taxAfterOffset-taxForFY(releaseIncome,lastFY)+taxParts(releaseIncome+amount).levy-taxParts(releaseIncome).levy;
 };
 const principalTax=releaseTax(paid*.85);
 const earningsTax=releaseTax(paid*.85+earnings)-principalTax;
 const contributions=saving-paid*.15-principalTax;
 const growth=earnings-earningsTax-interest;
 return {rows,paid,saving,earnings,interest,principalTax,earningsTax,contributions,growth,later,extraRoom,benefit:contributions+growth};
}
