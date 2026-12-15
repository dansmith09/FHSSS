'use strict';
const fhssStages=[
 ['determination','Determination received','Record the date you received your FHSS determination.'],
 ['release','Release requested','Record the date you requested release from the ATO.'],
 ['withdrawal','Withdrawal received','Record when the FHSS money arrived in your bank account.'],
 ['notified','ATO notified','Record when you notified the ATO of your property purchase.']
];
const noticeStates=['Not lodged','Lodged','Acknowledged by fund'];
const sources=['Other funds','Deposit savings · already reflected','Deposit savings · subtract now','Purchase investments · subtract now','Purchase investments · already reflected'];
const appliedInvest=r=>r?.source===sources[3]?Number(r.amount):0;
const recordFY=r=>fyOf(new Date(r.date+'T12:00:00Z'));
const fyName=y=>(y-1)+'–'+String(y).slice(-2);
const roundCash=v=>Math.round(v*100)/100;
const appliedCash=r=>r?.source===sources[2]?Number(r.amount):0;
function loggedRecords(){return d.contrib.map((r,index)=>({...r,index})).filter(r=>(r.buyer??0)<householdSize())}
function fhssAwards(add){
 const rows=loggedRecords();
 add('fhss-contribution','First super contribution','Record a voluntary super contribution in the FHSS tracker.',rows.length,'layers');
 const byYear=new Map();
 for(const r of rows){
  const buyer=r.buyer??0,fy=recordFY(r),key=buyer+'-'+fy;
  if(!byYear.has(key))byYear.set(key,{buyer,fy,rows:[]});
  byYear.get(key).rows.push(r);
 }
 for(const [key,g] of [...byYear].sort((a,b)=>a[1].fy-b[1].fy||a[1].buyer-b[1].buyer)){
  const prefix=esc(buyerName(g.buyer))+'’s ';
  add('super-record-'+key,prefix+'contribution recorded · FY '+fyName(g.fy),'Record a contribution received by the fund in this financial year.',true,'layers');
  const planned=g.rows.filter(plansDeduction);
  if(!planned.length)continue;
  const stages=[
   ['notice','Notices lodged','Lodge notices covering the planned personal deductions.',r=>noticeStates.indexOf(r.notice)>0],
   ['ack','Notices acknowledged','Record the fund’s acknowledgement for each planned deduction.',r=>r.notice===noticeStates[2]],
   ['claim','Deductions claimed','Record all acknowledged amounts claimed in this year’s tax return.',r=>r.notice===noticeStates[2]&&Number(r.noticeAmount)>0&&Number(r.claimed)>=Number(r.noticeAmount)]
  ];
  for(const [id,title,desc,test] of stages){const done=planned.filter(test).length;add('super-'+id+'-'+key,prefix+title.toLowerCase()+' · FY '+fyName(g.fy),desc+' '+done+' of '+planned.length+' contributions complete.',done===planned.length,'doc',true)}
 }
 annualFHSS(add);
}
function portraits(){
 return '<div class="portraitPair">'+buyersData().map((_,i)=>{const name=buyerName(i),photo=d.portraits?.[i];return '<figure>'+(photo?'<img alt="'+esc(name)+'’s profile photo" src="'+esc(photo)+'">':'<span class="portraitInitial">'+esc(name.charAt(0).toUpperCase())+'</span>')+'<figcaption>'+esc(name)+'</figcaption></figure>'}).join('')+'</div>';
}
function photoTile(i,label){
 return '<label class="photoDrop" data-photo-drop="'+i+'"><input data-portrait="'+i+'" type="file" accept="image/*">'+(d.portraits?.[i]?'<img src="'+esc(d.portraits[i])+'" alt="">':'<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" aria-hidden="true"><path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/></svg>')+'<strong>'+esc(label)+'</strong><span>'+(d.portraits?.[i]?'Upload another photo or drag one here':'Tap to upload or drag a photo here')+'</span></label>'+(d.portraits?.[i]?'<button type="button" class="secondary" data-clear-photo="'+i+'">Remove photo</button>':'');
}
function photoSettings(){return '<section class="card"><h2>Profile photos</h2>'+buyersData().map((_,i)=>photoTile(i,buyerName(i)+'’s profile photo')).join('')+'</section>'}
function ledgerCard(){return '<section class="card mini"><div class="eyebrow">'+icon('layers')+' First Home Super Saver</div><h2>Your FHSS tracker</h2><p>Track contributions, transfers from savings, deductions and release milestones.</p>'+jump('Open FHSS tracker','fhss','action')+'</section>'}
function taxForFY(income,fy){
 const x=Math.max(0,income),rate=fy<=2026?.16:fy===2027?.15:.14;
 const gross=positive(x-18200)*rate+positive(x-45000)*(.30-rate)+positive(x-135000)*.07+positive(x-190000)*.08;
 const offset=positive(700-.05*Math.min(7500,positive(x-37500))-.015*positive(x-45000));
 return positive(gross-offset);
}
function taxGroups(rows,people=buyersData()){
 const groups=new Map();
 for(const r of rows){const fy=recordFY(r),buyer=r.buyer??0,key=buyer+'-'+fy;
  if(!groups.has(key))groups.set(key,{key,fy,buyer,claimed:0,sacrifice:0,amount:0,planned:0,settled:0});
  const g=groups.get(key);
  if(plansDeduction(r)){
   const planned=personalDeduction(r);
   g.planned+=planned;
   if(r.returnSettled)g.settled+=Math.min(planned,Number(r.claimed)||0);
  }
  g.amount+=r.amount;if(r.kind==='Salary sacrifice')g.sacrifice+=r.amount;g.claimed+=Number(r.claimed)||0;
 }
 return [...groups.values()].sort((a,b)=>b.fy-a.fy||a.buyer-b.buyer).map(g=>{
  const person=people[g.buyer],override=d.fhssIncome?.[g.key];
  const hasPay=person?.streams?.some(stream=>stream.amount!==''&&stream.amount!=null&&Number.isFinite(Number(stream.amount)));
  const stated=hasPay?estimateBuyer(person):null;
  const income=override??(stated?Math.round(stated.salary||stated.gross):null);
  const known=g.fy>=2025&&income!=null;
  const personal=!g.claimed?0:known?taxForFY(income,g.fy)-taxForFY(income-g.claimed,g.fy):null;
  const payroll=!g.sacrifice?0:known?taxForFY(income+g.sacrifice,g.fy)-taxForFY(income,g.fy):null;
  const saving=personal==null||payroll==null?null:personal+payroll;
  const outstanding=g.planned>g.settled;
  const expected=outstanding&&known?roundCash(Math.max(0,taxForFY(income-g.settled,g.fy)-taxForFY(income-g.planned,g.fy))):outstanding?null:0;
  return {...g,income,saving,personal,payroll,override,expected};
 });
}
function releaseSummary(i){
 const now=fhssPosition(i),target=d.desired&&d.desired>today()?d.desired:today(),projected=fhssPosition(i,{},target);
 return '<section class="releaseSummary"><h3>'+esc(buyerName(i))+'’s FHSS estimate</h3><div class="summary">'+sum('Available on release',money(now.available))+sum('Deemed earnings through '+niceDay(now.end),money(now.earnings))+(projected.end>now.end?sum('Projected earnings by '+niceDay(projected.end),money(projected.earnings))+sum('Estimated net release by that date',money(projected.available)):'')+'</div></section>';
}
function contributionHistory(rows){
 if(!rows.length)return '<p>Your first contribution will appear here.</p>';
 const years=[...new Set(rows.map(recordFY))].sort((a,b)=>b-a);
 return years.map(y=>'<section class="historyYear"><h3>Financial year '+fyName(y)+'</h3>'+buyersData().map((_,i)=>{
  const records=rows.filter(r=>recordFY(r)===y&&(r.buyer??0)===i).sort((a,b)=>b.date.localeCompare(a.date));if(!records.length)return '';
  const planned=records.filter(plansDeduction),position=fhssPosition(i);
  const steps=[['Contributions made',records.length,records.length],['Notice of intent lodged',planned.filter(r=>noticeStates.indexOf(r.notice)>0).length,planned.length],['Fund acknowledgement received',planned.filter(r=>r.notice===noticeStates[2]).length,planned.length],['Deduction claimed in tax return',planned.filter(r=>r.notice===noticeStates[2]&&r.noticeAmount>0&&r.claimed>=r.noticeAmount).length,planned.length]];
  return '<h4 data-contribution-year="'+i+'-'+y+'">'+esc(buyerName(i))+'’s contributions</h4><ol class="claimSteps">'+steps.map(([title,done,n])=>'<li class="'+(n&&done===n?'complete':'')+'"><span>'+title+'</span><small>'+(n?done+' / '+n:'No personal deduction planned')+'</small></li>').join('')+'</ol>'+records.map(r=>{
   const original=d.contrib[r.index],gain=position.byEntry.get(original);
   return '<div class="task"><strong>'+money(r.amount)+' · '+niceDay(r.date)+'</strong><p>'+esc(r.kind||'Earlier contribution')+' · '+esc(r.source||'Source unrecorded')+'<br>'+(gain===undefined?'No separately modelled earnings':money(gain)+' estimated deemed earnings')+(r.kind==='Personal contribution'?'<br>'+esc(r.notice||'Notice status unrecorded')+' · '+money(r.claimed||0)+' claimed':'')+'</p><button class="secondary" data-ledger="'+r.index+'">Edit contribution</button></div>';
  }).join('');
 }).join('')+'</section>').join('');
}

function taxBaselineForm(g){
 const confirmed=g.override!=null,fy=fyName(g.fy),buyer=esc(buyerName(g.buyer));
 return '<form class="stack taxBaseline '+(confirmed?'incomeConfirmed':'incomeUnconfirmed')+'" data-key="'+g.key+'"><strong>'+(confirmed?'✓ Income confirmed for FY '+fy:'Confirm actual taxable income for FY '+fy)+'</strong><small>'+(confirmed?'Using '+buyer+'’s confirmed figure for this year.':g.income==null?'Enter '+buyer+'’s figure for this year.':'The estimate currently uses '+buyer+'’s annualised income from the fact finder. Check it against this year’s figures.')+'</small>'+num('baseline','Annual taxable income after salary sacrifice, before personal super deductions ($)',g.income??'',true)+'<small>Include other taxable income and relevant deductions. If starting with final taxable income, add back the personal super deduction being modelled.</small><button class="secondary">'+(confirmed?'Update confirmed income':'Confirm income for FY '+fy)+'</button></form>';
}

function ledgerPage(){
 const rows=loggedRecords(),groups=taxGroups(rows),pending=groups.filter(g=>g.saving==null),saving=groups.reduce((n,g)=>n+(g.saving||0),0);
 const total=fn=>rows.reduce((sum,r)=>sum+fn(r),0);
 return jump('‹ Finances','snapshot','back')+page('Your FHSS tracker','Record actual contributions and follow each buyer’s progress.')+'<div class="stack ledger">'+fhssDashboard()+deductionPlanControls()+'<section class="card"><div class="summary">'+sum('Voluntary contributions',money(total(r=>r.amount)))+sum('Transferred from cash or purchase investments',money(total(r=>sources.slice(1).includes(r.source)?r.amount:0)))+sum('Expected tax return',expectedReturnLabel(groups))+sum('Personal deductions claimed',money(total(r=>Number(r.claimed)||0)))+sum('Estimated income tax saved',pending.length?(pending.length===groups.length?'Estimate pending':money(saving)+' · partial'):money(saving))+'</div><button class="action" data-ledger="new">Record contribution</button></section><section class="card"><h2>Available on FHSS release</h2>'+buyersData().map((_,i)=>releaseSummary(i)).join('')+'<p>Deemed earnings compound daily on the eligible release portion using quarterly <a href="https://www.ato.gov.au/tax-rates-and-codes/shortfall-interest-charge-rates" target="_blank" rel="noopener">ATO SIC rates</a>. Estimates stop at your recorded determination. If you only record the release request or receipt, its date stands in for the determination. A future purchase date illustrates a determination on that date, using the assumed SIC rate after December 2026. The available amount includes estimated withholding. Your opening net estimate already covers entries through its date.</p>'+jump('Edit opening estimate','finances','secondary')+trackerReminders()+'</section><section class="card"><h2>Contribution history</h2>'+contributionHistory(rows)+'</section><section class="card"><h2>Income tax saved by financial year</h2><p>We compare estimated resident income tax with and without your recorded salary sacrifice and personal deductions claimed. A lodged notice alone produces no deduction saving. Figures include the low income tax offset and exclude Medicare, HELP, contributions tax in super and tax on release. They show a personal income tax reduction, not a refund or net scheme benefit.</p>'+groups.map(g=>'<div class="task"><strong>'+esc(buyerName(g.buyer))+' · '+fyName(g.fy)+'</strong><p>'+'Expected tax return · '+(g.expected==null?'Add income details':money(g.expected))+'<br>'+money(g.claimed)+' claimed · '+money(g.sacrifice)+' salary sacrificed<br>'+(g.saving==null?'Estimate pending':money(g.saving)+' estimated income tax saved<br>'+money(g.personal)+' from claims · '+money(g.payroll)+' from salary sacrifice')+'</p>'+(g.fy<2025?'<small>Tax savings estimates begin in 2024–25.</small>':'')+taxBaselineForm(g)+'</div>').join('')+'</section>'+buyersData().map((_,i)=>'<section class="card"><h2>'+esc(buyerName(i))+'’s FHSS milestones</h2><form data-steps="'+i+'" class="stack mini">'+fhssStages.map(([k,l])=>'<label class="field">'+l+'<input name="'+k+'" type="date" max="'+today()+'" value="'+esc(d.fhssSteps?.[i]?.[k]||'')+'"></label>').join('')+'<button class="secondary">Save milestones</button></form></section>').join('')+'<p class="muted">Recorded totals show money contributed. Your ATO determination sets your eligible release amount. Update your cash snapshot when released money arrives. <a href="'+ato+'" target="_blank" rel="noopener">ATO scheme guidance</a></p></div>';
}
function contributionDialog(index){
 const r=d.contrib[index]||{},edit=!!d.contrib[index];
 popup(edit?'Edit contribution':'Record contribution','<form id="ledgerEntry" data-index="'+index+'" class="stack mini"><label class="field">Contributor<select name="buyer">'+buyersData().map((_,i)=>'<option value="'+i+'" '+(i===(r.buyer??0)?'selected':'')+'>'+esc(buyerName(i))+'</option>').join('')+'</select></label><label class="field">Date received by fund<input name="date" type="date" min="2017-07-01" max="'+today()+'" value="'+esc(r.date||today())+'" required></label>'+num('amount','Contribution amount ($)',r.amount??'',true)+sel('kind','Contribution type',['Personal contribution','Salary sacrifice'],r.kind)+'<div class="stack" data-personal>'+sel('source','Where did the money come from?',sources,r.source||sources[2])+cellNotice(r)+'</div><label><input type="checkbox" name="eligible" '+(r.eligible!==false?'checked':'')+'> Include as an eligible voluntary FHSS contribution</label><button class="action">Save contribution</button>'+(edit?'<button type="button" class="secondary" data-remove-record="'+index+'">Remove record</button>':'')+'</form>');ledgerVisibility();
}
function cellNotice(r){return '<small>Choose “subtract now” to reduce the selected purchase balance. Choose “already reflected” when your balance already accounts for the transfer.</small>'+sel('deductionChoice','Personal tax deduction',deductionOptions,r.deductionChoice||(r.intent?deductionOptions[1]:deductionOptions[0]))+sel('notice','Notice of intent',noticeStates,r.notice)+'<small>Choose Plan to claim if you intend to deduct this personal contribution. The estimated income tax reduction counts towards your home purchase fund until settled.</small><div data-noticed>'+num('noticeAmount','Amount covered by notice ($)',(r.noticeAmount>0?r.noticeAmount:r.amount)??'')+'</div><div data-claimed><label class="claimConfirm"><input name="claimRecorded" type="checkbox" '+(r.claimed>0?'checked':'')+'> I have claimed this deduction in my tax return</label>'+num('claimed','Amount claimed in tax return ($)',(r.claimed>0?r.claimed:r.noticeAmount||r.amount)??'')+'<small>The suggested claim is saved when you confirm you have claimed it.</small><label class="claimConfirm"><input type="checkbox" name="returnSettled" '+(r.returnSettled?'checked':'')+'> The ATO has settled this claim and I have accounted for the outcome in my savings.</label><small>This removes the settled portion from expected assets. Enter any cash received in your next savings snapshot.</small></div>'}
function setSuggestedAmount(field,value){
 field.value=value??'';
 if(field.type==='hidden'&&field.nextElementSibling)field.nextElementSibling.value=displayAmount(field.value);
}
function syncContributionDefaults(f){
 const old=d.contrib[Number(f.dataset.index)];
 if(!f.dataset.defaultsReady){
  if(old?.noticeAmount>0&&Number(old.noticeAmount)!==Number(old.amount))f.dataset.noticeEdited='yes';
  if(old?.claimed>0&&Number(old.claimed)!==Number(old.noticeAmount))f.dataset.claimEdited='yes';
  f.dataset.defaultsReady='yes';
 }
 if(!f.dataset.noticeEdited)setSuggestedAmount(f.elements.noticeAmount,f.elements.amount.value);
 if(!f.dataset.claimEdited)setSuggestedAmount(f.elements.claimed,f.elements.noticeAmount.value);
}
document.addEventListener('input',e=>{
 const f=e.target.form;if(f?.id!=='ledgerEntry')return;
 const field=e.target.name?e.target:e.target.previousElementSibling;
 if(field?.name==='noticeAmount')f.dataset.noticeEdited='yes';
 if(field?.name==='claimed')f.dataset.claimEdited='yes';
 if(['amount','noticeAmount','claimed'].includes(field?.name))syncContributionDefaults(f);
});
function ledgerVisibility(){const f=$('#ledgerEntry');if(!f)return;syncContributionDefaults(f);f.querySelector('[data-personal]').hidden=f.elements.kind.value==='Salary sacrifice';f.querySelector('[data-noticed]').hidden=f.elements.notice.value===noticeStates[0];f.querySelector('[data-claimed]').hidden=f.elements.notice.value!==noticeStates[2]}
function recordChange(index,next){
 const old=d.contrib[index],cash=roundCash(d.cash+appliedCash(old)-appliedCash(next));
 const investments=roundCash(d.houseInvest+appliedInvest(old)-appliedInvest(next));
 if(investments<0){formError('The transfer exceeds your purchase investments. Check your balance or choose another source.');return}
 if(cash<0){formError('The transfer exceeds your available cash. Check the amount or update your savings snapshot.');return}
 const before=structuredClone(d);
 if(next){if(old)d.contrib[index]=next;else d.contrib.push(next)}else d.contrib.splice(index,1);
 if(appliedCash(old)!==appliedCash(next)){d.cash=cash;d.entered.cash=true}
 if(appliedInvest(old)!==appliedInvest(next)){d.houseInvest=investments;d.entered.houseInvest=true}
 if(!persist()){d=before;return}
 modal.close();render();
 if(!next){toast('Contribution removed.');return}
 const group=plansDeduction(next)&&expectedReturnGroups().find(g=>g.buyer===(next.buyer??0)&&g.fy===recordFY(next));
 toast(!group?'Contribution saved.':group.expected===null?'Contribution saved. Check the financial year and income in the tracker for your estimate.':'Contribution saved. Expected tax return for '+buyerName(group.buyer)+' for FY '+fyName(group.fy)+' · '+money(group.expected)+'.');
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-ledger],[data-remove-record],[data-confirm-remove],[data-clear-photo]');if(!button)return;
 if(button.hasAttribute('data-ledger')){contributionDialog(button.dataset.ledger==='new'?-1:Number(button.dataset.ledger));return}
 if(button.hasAttribute('data-remove-record')){const i=Number(button.dataset.removeRecord);popup('Remove contribution?','<p>This removes the record and its claimed deduction. Any investment transfer made by this tracker returns to purchase investments.'+(appliedCash(d.contrib[i])?' The '+money(appliedCash(d.contrib[i]))+' deducted by this tracker will return to cash savings.':'')+'</p><button class="action" data-confirm-remove="'+i+'">Remove contribution</button> '+btn('Cancel','close','secondary'));return}
 if(button.hasAttribute('data-confirm-remove')){recordChange(Number(button.dataset.confirmRemove),null);return}
 rememberPhotoForm(button.form);
 const i=Number(button.dataset.clearPhoto),prior=d.portraits[i];delete d.portraits[i];if(!persist()){d.portraits[i]=prior;return}render();toast('Photo removed.');
});
document.addEventListener('change',async e=>{
 if(e.target.form?.id==='ledgerEntry'){ledgerVisibility();return}
 if(!e.target.hasAttribute('data-portrait'))return;
 rememberPhotoForm(e.target.form);
 await savePortrait(Number(e.target.dataset.portrait),e.target.files?.[0]);
});
for(const type of ['dragover','dragleave','drop'])document.addEventListener(type,e=>{
 const tile=e.target.closest('[data-photo-drop]');if(!tile)return;e.preventDefault();tile.classList.toggle('dragging',type==='dragover');if(type==='drop'){rememberPhotoForm(tile.closest('form'));savePortrait(Number(tile.dataset.photoDrop),e.dataTransfer.files[0])}
});
function rememberPhotoForm(form){
 if(form?.id==='partnerStep')rememberPartnerStep();
 if(form?.id==='walkQuestion'){d.walk.partial??={};d.walk.partial[form.dataset.question]=form.elements.answer.value}
}
async function savePortrait(i,file){
 if(!file)return;const url=URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();const side=Math.min(img.width,img.height),canvas=document.createElement('canvas');canvas.width=canvas.height=320;canvas.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,320,320);d.portraits??={};const old=d.portraits[i];d.portraits[i]=canvas.toDataURL('image/jpeg',.84);if(!persist()){d.portraits[i]=old;return}render();toast('Profile photo updated.')}catch{formError('Choose a readable photo, such as a JPEG or PNG.')}finally{URL.revokeObjectURL(url)}
}
document.addEventListener('submit',e=>{
 const f=e.target;if(!f.matches('#ledgerEntry,.taxBaseline,[data-steps]'))return;e.preventDefault();
 const v=Object.fromEntries(new FormData(f));
 if(f.id==='ledgerEntry'){
  const personal=v.kind==='Personal contribution',noticed=personal&&v.notice!==noticeStates[0],noticeAmount=noticed?Number(v.noticeAmount):0,claimed=personal&&v.notice===noticeStates[2]&&v.claimRecorded==='on'?Number(v.claimed):0;
  if(!(Number(v.amount)>0)||noticed&&!(noticeAmount>0)||noticeAmount>Number(v.amount)||claimed>noticeAmount){formError('Check the amounts. The claim must fit within the notice, and the notice within the contribution.');return}
  recordChange(Number(f.dataset.index),{buyer:Number(v.buyer),date:v.date,created:d.contrib[Number(f.dataset.index)]?.created??(Number(f.dataset.index)<0?Date.now():0),amount:Number(v.amount),kind:v.kind,eligible:v.eligible==='on',deductionChoice:personal?v.deductionChoice:deductionOptions[2],intent:personal&&v.deductionChoice===deductionOptions[1],source:personal?v.source:'Payroll',notice:personal?v.notice:'Not applicable',noticeAmount,claimed,returnSettled:claimed>0&&v.returnSettled==='on'});return
 }
 const prior=structuredClone(d);
 if(f.matches('.taxBaseline')){if(v.baseline==null||v.baseline.trim()===''||!Number.isFinite(Number(v.baseline))||Number(v.baseline)<0){formError('Enter the taxable income for this financial year.');return}(d.fhssIncome??={})[f.dataset.key]=Number(v.baseline)}
 else{(d.fhssSteps??={})[f.dataset.steps]=v}
 if(!persist()){d=prior;return}render();toast('Tracker updated.');
});
