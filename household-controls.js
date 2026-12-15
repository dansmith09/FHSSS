'use strict';
function paydayCalendar(name,value,month=(value||today()).slice(0,7)){
 const [year,m]=month.split('-').map(Number),first=new Date(Date.UTC(year,m-1,1));
 const offset=(first.getUTCDay()+6)%7,count=new Date(Date.UTC(year,m,0)).getUTCDate();
 const caption=first.toLocaleDateString('en-AU',{month:'long',year:'numeric',timeZone:'UTC'});
 const adjacent=n=>new Date(Date.UTC(year,m-1+n,1)).toISOString().slice(0,7);
 let days='';
 for(let n=0;n<offset;n++)days+='<span></span>';
 for(let n=1;n<=count;n++){
  const date=month+'-'+String(n).padStart(2,'0');
  days+='<button type="button" data-payday="'+date+'" aria-label="'+niceDay(date)+'" aria-pressed="'+(date===value)+'" '+(date===today()?'aria-current="date"':'')+'>'+n+'</button>';
 }
 return '<section class="payCalendar" aria-label="Choose payday"><input type="hidden" name="'+name+'" value="'+esc(value)+'"><div class="calHead"><button type="button" data-cal-month="'+adjacent(-1)+'" aria-label="Previous month">‹</button><strong aria-live="polite">'+caption+'</strong><button type="button" data-cal-month="'+adjacent(1)+'" aria-label="Next month">›</button></div><div class="calDays">'+['Mo','Tu','We','Th','Fr','Sa','Su'].map(x=>'<small>'+x+'</small>').join('')+days+'</div><p>Selected payday · '+niceDay(value)+'</p></section>';
}
function partnerPanel(){
 if((d.walk?.answers.buyers||d.buyers)!=='Couple')return '';
 const invite=d.partnerInvite;
 return '<div class="partnerPanel">'+(invite?'<strong>'+ (invite.done?'Partner details completed':'Partner invitation ready')+'</strong><p>'+esc(invite.email)+' · '+esc(invite.mobile)+'</p><button type="button" class="secondary" data-partner="open">'+(invite.done?'Review partner details':'Open partner preview')+'</button> ':'')+'<button type="button" class="'+(invite?'textbutton':'secondary')+'" data-partner="invite">'+(invite?'Edit invitation':'Invite my partner')+'</button></div>';
}
function inviteDialog(){
 const v=d.partnerInvite||{};
 popup('Invite my partner','<form class="stack" id="partnerInvite"><p>Your partner can enter their own income details. In the full app, accepting the invitation would link your accounts to one household.</p><p class="strip">Demo invitation · Use example details. Preview the handoff on this device. No email or SMS is sent.</p><label class="field">Partner’s email<input type="email" name="email" autocomplete="off" required maxlength="254" value="'+esc(v.email)+'"></label><label class="field">Partner’s mobile<input type="tel" name="mobile" autocomplete="off" required maxlength="24" placeholder="04xx xxx xxx" value="'+esc(v.mobile)+'"></label><button class="action">Save demo invitation</button></form>');
}
function partnerDialog(){
 const a=d.walk?.answers||{},person=d.people?.[1]||blankBuyer(),s=person.streams[0],pay=a.pay1||s;
 if(!d.partnerDraft)d.partnerDraft={step:'invite',values:{firstName:a.name1||d.buyerNames?.[1]||'',kind:a.type1||s.kind,agreement:a.agreement1||s.agreement||'',partnerPay:pay.amount??'',freq:pay.freq,basis:pay.basis,help:a.help1||person.help}};
 d.partnerReturn=route()==='setup'?'setup':'profile';modal.close();persist();go('partner');
}
function partnerQuestions(v){
 const host=d.walk?.answers.name0||d.buyerNames?.[0]||'Your partner';
 const questions=[['invite',host+' has invited you to start saving for your first home together!', 'Picture the day you get the keys. Add your details and see what you can save together.'],['firstName','What’s your first name?','Your name identifies your share of the household plan.'],['kind','Where does your main income come from?','Your income source helps us estimate take-home pay.',['Salary or wages','Sole trader profit','Business owner distribution','Investment income','Other taxable income']]];
 if(v.kind==='Salary or wages')questions.push(['agreement','What’s your employment agreement?','Your broker can use this when discussing income evidence.',agreementTypes]);
 return questions.concat([['partnerPay',(v.firstName||'And you')+', how much do you earn?','Choose gross or take-home income and the frequency that matches your payslip.'],['help','Do you have a HELP debt?','This helps estimate your take-home pay.',['Yes','No']],['review','Ready to add your details?','Your answers will be saved to the household on this device.']]);
}
function partnerScreen(){
 const draft=d.partnerDraft;if(!draft||!d.partnerInvite){go('profile');return}
 if(['freq','basis'].includes(draft.step))draft.step='partnerPay';
 const v=draft.values,steps=partnerQuestions(v),i=Math.max(0,steps.findIndex(s=>s[0]===draft.step)),[key,title,why,choices]=steps[i];
 const person=structuredClone(d.people?.[1]||blankBuyer());Object.assign(person.streams[0],{amount:v.partnerPay,basis:v.basis,freq:v.freq,kind:v.kind});person.help=v.help;
 let entry=key==='invite'?faces(1,d.walk?.answers||{}):choices?'<div class="flowChoices">'+choices.map(x=>'<label><input type="radio" name="value" required value="'+esc(x)+'" '+(x===v[key]?'checked':'')+'><span>'+esc(x)+'</span></label>').join('')+'</div>':key==='partnerPay'?num('value','Income per payment ($)',v[key],true)+sel('freq','Frequency',Object.keys(periods),v.freq)+sel('basis','Gross or take-home',['Gross','Net'],v.basis)+'<p id="partnerAnnual">'+money(yearly(v.partnerPay,v.freq))+' per year</p>':key==='firstName'?'<label class="field flowEntry">First name<input name="value" required maxlength="80" value="'+esc(v[key])+'"></label>':(finishedIncome([person])?countMoney(estimateBuyer(person).net)+'<p>Estimated annual take-home income</p>'+incomeBars([person]):'<p>Complete your income and HELP details for an estimate.</p>')+'<button type="button" class="reviewLink" data-partner-edit>This doesn’t look right · Edit answers</button>';
 $('#nav').innerHTML='';$('#header').innerHTML='';$('#app').innerHTML='<section class="walk '+(key==='review'?'walkTotal':'')+'"><div class="walkTop"><span>'+icon('brand')+' First Home Advantage</span><button type="button" data-partner-exit>Save &amp; exit</button></div><div class="walkRail"><i style="width:'+((i+1)/steps.length*100)+'%"></i></div><form id="partnerStep" class="walkBody"><div class="walkKicker">Your household · '+(i+1)+' / '+steps.length+'</div><h1 tabindex="-1">'+esc(title)+'</h1><p class="walkWhy">'+esc(why)+'</p>'+entry+(key==='firstName'?onboardingPhoto(1):'')+'<div class="walkActions">'+(i?'<button type="button" class="walkBack" data-partner-back>Back</button>':'')+'<button class="flowNext">'+(key==='review'?'Save my details':key==='invite'?'Let’s do this':'Continue')+'</button></div>'+(!['invite','review'].includes(key)?'<button type="button" class="walkSkip" data-partner-skip>Skip this question</button>':'')+'</form></section>';
 document.title=title+' · First Home Advantage';$('#app h1').focus();animateNumbers();window.scrollTo(0,0);
}
function rememberPartnerStep(){const f=$('#partnerStep'),input=f?.elements.value;if(input)d.partnerDraft.values[d.partnerDraft.step]=input.value.trim();if(f?.elements.freq){d.partnerDraft.values.freq=f.elements.freq.value;d.partnerDraft.values.basis=f.elements.basis.value}}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-partner-exit]')){rememberPartnerStep();persist();go(d.partnerReturn);return}
 if(e.target.closest('[data-partner-back]')){rememberPartnerStep();const steps=partnerQuestions(d.partnerDraft.values),i=steps.findIndex(s=>s[0]===d.partnerDraft.step);d.partnerDraft.step=steps[Math.max(0,i-1)][0];persist();render();return}
 if(e.target.matches('#partnerStep input[type=radio]'))e.target.form.requestSubmit();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-partner],[data-cal-month],[data-payday]');if(!b)return;
 if(b.dataset.partner==='invite'){
  const name=document.querySelector('#walkQuestion[data-question="name1"] [name="answer"]');
  if(name&&name.value.trim()){d.walk.answers.name1=name.value.trim();if(d.walk.partial)delete d.walk.partial.name1}
  inviteDialog();return
 }
 if(b.dataset.partner==='open'){partnerDialog();return}
 if(b.dataset.partner==='resume'){
  modal.close();
  if(document.querySelector('#walkQuestion[data-question="name1"]'))advanceFlow();
  return
 }
 const cal=b.closest('.payCalendar'),input=cal.querySelector('input'),next=b.dataset.payday||input.value,month=b.dataset.calMonth||next.slice(0,7);
 const parent=cal.parentElement;cal.outerHTML=paydayCalendar(input.name,next,month);
 const active=parent.querySelector('.payCalendar');
 active.querySelector(b.dataset.payday?'[aria-pressed=true]':'[aria-label="'+b.getAttribute('aria-label')+'"]')?.focus({preventScroll:true});
 if(b.dataset.payday)active.querySelector('input').dispatchEvent(new Event('input',{bubbles:true}));
});
document.addEventListener('submit',e=>{
 const f=e.target;if(!['partnerInvite','partnerStep'].includes(f.id))return;e.preventDefault();
 let data=Object.fromEntries(new FormData(f));const walk=d.walk,question=walk&&flowSteps()[walk.at]?.id;
 if(f.id==='partnerInvite'){
  const mobile=data.mobile.trim(),digits=mobile.replace(/[ ()-]/g,'');
  if(!(digits.startsWith('+61')?/^\+614\d{8}$/:/^(04\d{8}|\+[1-9]\d{7,14})$/).test(digits)){formError('Enter a mobile number starting with 04, or include the international country code.');f.elements.mobile.focus();return}
  d.partnerInvite={...d.partnerInvite,email:data.email.trim(),mobile};
 }else{
  rememberPartnerStep();const draft=d.partnerDraft;data=draft.values;
  if(draft.step==='firstName'&&!data.firstName){formError('Enter your first name.');return}
  if(draft.step!=='review'){if(draft.editing){delete draft.editing;draft.step='review';persist();render();return}const steps=partnerQuestions(data),i=steps.findIndex(s=>s[0]===draft.step);draft.step=steps[i+1][0];persist();render();return}
  const name=data.firstName.trim()||buyerName(1,walk?.answers||{}),pay={amount:data.partnerPay,freq:data.freq,basis:data.basis},agreement=data.kind==='Salary or wages'?data.agreement:'';
  if(walk){Object.assign(walk.answers,{name1:name,type1:data.kind,pay1:pay,help1:data.help,agreement1:agreement});for(const k of ['name1','type1','pay1','help1','agreement1'])if(walk.partial)delete walk.partial[k]}
  else{
   const p=d.people[1]||blankBuyer();Object.assign(p.streams[0],pay,{kind:data.kind,agreement});p.help=data.help;p.firstName=name;d.people[1]=p;
   d.buyerNames=[buyerName(0),name];d.names=d.buyerNames.join(' & ');
   if(finishedIncome(buyersData())){d.income=buyersData().reduce((n,b)=>n+estimateBuyer(b).net,0)/12;if(d.budget){if(['Use past savings','Estimate savings'].includes(d.budget.method))d.expenses=positive(d.income-d.monthly);else d.monthly=positive(d.income-d.expenses);scenario=d.monthly}}
  }
  d.partnerInvite.done=true;delete d.partnerDraft;
 }
 if(walk&&question){const index=flowSteps().findIndex(s=>s.id===question);if(index>=0)walk.at=index}
 if(!persist())return;
 modal.close();if(f.id==='partnerStep')go(d.partnerReturn);else render();
 if(f.id==='partnerInvite')popup('Your shared journey starts here!',faces(1,walk?.answers||{})+'<p>Your invitation is ready. Pass this device to '+esc(walk?.answers.name1||d.buyerNames?.[1]||'your partner')+' to join you, or open their preview later from Profile.</p><div class="foot"><button class="action" data-partner="open">Open partner preview</button><button class="secondary" data-partner="resume">Continue my setup</button></div>');
 else toast('Partner details saved to your household.');
});
// Keep the browser’s field constraints and present their feedback inside the app.
let invalidGroup=false;
document.addEventListener('invalid',e=>{
 e.preventDefault();if(invalidGroup)return;invalidGroup=true;queueMicrotask(()=>{invalidGroup=false});
 const field=e.target,label=field.labels?.[0]?.textContent.trim().split('\n')[0]?.slice(0,70);
 field.closest('details:not([open])')?.setAttribute('open','');
 field.focus({preventScroll:false});formError((label?label+' · ':'')+field.validationMessage);
},true);
document.addEventListener('input',e=>{
 const f=e.target.form;if(f?.id==='partnerStep'&&f.elements.freq)$('#partnerAnnual').textContent=money(yearly(f.elements.value.value,f.elements.freq.value))+' per year';
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-partner-edit],[data-edit-partner],[data-partner-skip],[data-confirm-partner-skip]');if(!b)return;
 const draft=d.partnerDraft,steps=partnerQuestions(draft.values),index=steps.findIndex(q=>q[0]===draft.step);
 if(b.hasAttribute('data-partner-edit')){popup('Which answer would you like to change?','<div class="stack">'+steps.slice(1,-1).map(([key,title])=>'<button class="secondary" data-edit-partner="'+key+'">'+esc(title)+'</button>').join('')+'</div>');return}
 if(b.hasAttribute('data-edit-partner')){draft.editing=true;draft.step=b.dataset.editPartner}
 else if(b.hasAttribute('data-partner-skip')){popup('Skip this question?','<p>'+esc(steps[index][2])+'</p><p>Return to this answer from your summary or Profile.</p><button class="secondary" data-confirm-partner-skip>Skip for now</button> '+btn('Answer question','close'));return}
 else{draft.values[draft.step]='';draft.step=draft.editing?'review':steps[index+1][0];delete draft.editing}
 modal.close();persist();render();
});
