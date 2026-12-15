'use strict';

// The demo directory travels with the app, so referral codes resolve on a fresh device.
const professionals=[
 {code:'MAYA24',role:'adviser',name:'Maya Chen',firm:'Harbour Planning'},
 {code:'LIAM38',role:'broker',name:'Liam Morris',firm:'Coastal Lending'},
 {code:'NORA57',role:'adviser',name:'Nora Singh',firm:'Grove Advice'},
 {code:'THEO62',role:'broker',name:'Theo Lane',firm:'Northside Mortgages'}
];
const roleNames={adviser:'Financial adviser',broker:'Mortgage broker'};
const householdRoot='fha-onboarding-v2';
const householdSelection='fha-demo-household';
const professionalSession='fha-demo-pro';
const directoryEntry=code=>professionals.find(p=>p.code===String(code||'').trim().toUpperCase());
const clientKey=()=>sessionStorage.getItem(householdSelection)||householdRoot;
const referralParams=()=>new URLSearchParams(location.search);
function removeReferral(){
 const url=new URL(location.href);
 url.searchParams.delete('ref');
 url.searchParams.delete('via');
 history.replaceState(null,'',url);
}
function referralName(p){
 return '<div class="proIdentity"><span class="proAvatar">'+p.name.split(' ').map(word=>word[0]).join('')+'</span><div><strong>'+p.name+'</strong><small>'+roleNames[p.role]+' · '+p.firm+'</small></div></div>';
}
function professionalAccess(){
 return '<button type="button" class="secondary proEntry" data-act="go:professionals">'+icon('shield')+' Professional login</button>';
}
function portalShell(title,content){
 document.body.classList.remove('walkMode');
 document.body.classList.add('onboard');
 document.title=title+' · First Home Advantage';
 $('#header').innerHTML='<div class="wrap top"><div class="brand">'+icon('brand')+' First Home Advantage</div><span class="chip">Demo</span></div>';
 $('#nav').innerHTML='';
 $('#app').innerHTML='<div class="proPage stack">'+content+'</div>';
}
function professionalLogin(){
 portalShell('Professional login',jump('Back to buyer view',d.provider?'profile':'home','back')+
 page('Professional login','Choose an approved demo profile. Access and client sharing are simulated in this browser.','Professional access')+
 Object.keys(roleNames).map(role=>'<section class="card stack"><h2>'+roleNames[role]+'</h2>'+professionals.filter(p=>p.role===role).map(p=>'<button class="proAccount" data-pro-login="'+p.code+'">'+referralName(p)+'<span>Sign in</span></button>').join('')+'</section>').join('')+
 '<small>Fictional professionals · For testing with demo households only.</small>');
}
function teamSection(){
 const rows=Object.entries(roleNames).map(([role,title])=>{
  const p=directoryEntry(d.team?.[role]?.code);
  return '<div class="teamLine">'+(p?referralName(p)+'<button type="button" class="textbutton" data-unlink="'+p.code+'">Remove</button>':'<strong>'+title+'</strong><button type="button" class="secondary" data-add-team>Link by code</button>')+'</div>';
 });
 return '<section class="card" id="yourTeam"><h2>Your team</h2><p>Linked professionals can see your household name, journey progress, purchase month and estimated review dates in this demo.</p>'+rows.join('')+(Object.keys(d.team||{}).length?shareControls():'')+'<div class="foot"><button type="button" class="textbutton" data-add-team>Add or change a code</button></div></section>';
}
function referralForm(code=''){
 return '<form id="referralCode" class="stack"><label class="field">Referral code<input name="ref" autocomplete="off" autocapitalize="characters" placeholder="Enter your code" maxlength="24" value="'+esc(code)+'" required></label><p class="refError" role="alert"></p><button class="action">Check code</button></form>';
}
function confirmReferral(p){
 const current=directoryEntry(d.team?.[p.role]?.code);
 const existing=current===p;
 const replacement=current&&!existing?'<p>This replaces '+current.name+' and ends their access.</p>':'';
 return referralName(p)+(existing?'<p>Already on your team.</p>':'<p>Linking shares your household name, journey stage, deposit progress, purchase month and estimated finance and FHSS review timing in this browser.</p>'+replacement)+
 '<div class="foot"><button class="action" data-confirm-team="'+p.code+'">'+(existing?'Continue':'Add to my team')+'</button><button class="secondary" data-other-code>Use another code</button></div>';
}
function referralScreen(){
 const code=referralParams().get('ref')||'',p=directoryEntry(code);
 portalShell('Your team',page('Who’s helping you buy?','You can link a financial adviser and a mortgage broker now or later in Profile.','Optional · Your team')+
 '<section class="card stack" id="referralBody">'+(p?confirmReferral(p):referralForm(code))+'</section>'+
 '<button class="secondary" data-finish-team>'+(Object.keys(d.team||{}).length?'Continue':'Skip for now')+'</button>'+
 '<small>Demo codes · MAYA24 for a financial adviser and LIAM38 for a mortgage broker.</small>');
}
function openTeamEditor(){
 popup('Link a professional','<div id="referralBody">'+referralForm()+'</div>');
}
function finishReferral(){
 removeReferral();delete d.referralSetup;
 if(d.newBuyer){delete d.newBuyer;startQuick()}
 else {persist();go('profile')}
}
function referralSummary(){
 const draft=d.walk?.answers||{};
 const names=d.names||[draft.name0,draft.buyers==='Couple'?draft.name1:''].filter(Boolean).join(' & ');
 const done=journeyState().map(s=>s.complete);
 const stage=d.settled?(d.protected?'Journey complete':journeyGroups[5].name):d.walk?'Setting up · '+(flowSteps()[d.walk.at]?.group||'Household details'):journeyGroups[done.indexOf(false)]?.name||'Journey complete';
 return {name:names||'New household',stage,completed:done.filter(Boolean).length,stageCount:6,
  desired:d.desired||draft.desired||'',funded:d.goalDone?percent():null,
  gap:d.goalDone?Math.max(0,target()-availablePurchaseFunds()):null,
  monthly:d.financeDone?d.monthly:null,updated:today(),settlement:d.settlement,settled:d.settled,approved:completed()[4],protected:d.protected,extra:Object.values(d.team||{}).some(l=>l.details)?permittedSummary():null,
  advice:!!d.bookings.adviser?.done,adviceDate:d.bookings.adviser?.date,
  brokerDate:d.bookings.broker?.done?'':d.bookings.broker?.date,
  income:finishedIncome(buyersData()),contributed:loggedRecords().length>0,
  released:buyersData().every((_,i)=>!!d.fhssSteps?.[i]?.withdrawal)};
}
function localHouseholds(){
 const result=[];
 for(let i=0;i<localStorage.length;i++){
  const id=localStorage.key(i);
  if(id!==householdRoot&&!id.startsWith(householdRoot+'-client-'))continue;
  try{
   const data=JSON.parse(localStorage.getItem(id));
   if(data?.provider)result.push({id,name:data.names||data.walk?.answers?.name0||'New household',team:data.team,summary:data.sharedProgress});
  }catch{continue}
 }
 return result;
}
function reviewTiming(s){
 if(s.settled)return {finance:'Purchased',advice:'Purchased',due:false};
 const now=today(),targetMonth=s.desired?.slice(0,7);
 let finance='Add a purchase date',due=false;
 if(s.approved)finance='Pre-approved';
 else if(s.brokerDate&&s.brokerDate>=now)finance='Meeting · '+niceDay(s.brokerDate);
 else if(s.gap==null||!s.income||s.monthly==null)finance='Awaiting financial details';
 else if(s.gap>0&&!(s.monthly>0))finance='Savings rate needed';
 else if(targetMonth){
  const months=s.gap>0?Math.ceil(s.gap/s.monthly):0;
  const deposit=new Date((s.updated||now)+'T00:00:00Z');
  deposit.setUTCDate(1);deposit.setUTCMonth(deposit.getUTCMonth()+months);
  const review=new Date(targetMonth+'-01T00:00:00Z');
  review.setUTCMonth(review.getUTCMonth()-3);
  const when=new Date(Math.max(+review,+deposit));
  due=Number.isFinite(+when)&&when<=new Date(now+'T00:00:00Z');
  finance=!Number.isFinite(+when)?'Review savings rate':due?'Review now':when.toLocaleDateString('en-AU',{month:'short',year:'numeric',timeZone:'UTC'});
 }
 let advice='Awaiting income and goal';
 if(s.released)advice='Release recorded';
 else if(s.advice)advice='Advice meeting complete';
 else if(s.adviceDate&&s.adviceDate>=now)advice='Meeting · '+niceDay(s.adviceDate);
 else if(s.contributed||s.income&&targetMonth){advice=s.contributed?'Review contributions now':'Discuss now';due=true}
 return {finance,advice,due};
}
function referralLink(p,tag){
 const url=new URL(location.origin+location.pathname);
 url.searchParams.set('ref',p.code);
 if(tag)url.searchParams.set('via',tag);
 return url.href;
}
function clientRows(records){
 if(!records.length)return '<p class="strip">No matching referrals yet. Share your link or try a new demo buyer.</p>';
 return records.map(record=>{
  const {summary:s,tag}=record;
  const timing=reviewTiming(s);
  return '<details class="clientRecord"><summary><strong>'+esc(s.name)+'</strong><small>'+esc(s.stage)+' · '+s.completed+'/'+(s.stageCount||8)+' stages complete</small></summary>'+
   '<div class="fundLines"><div><span>Purchase target</span><b>'+(s.desired?esc(s.desired.slice(0,7)):'Pending')+'</b></div><div><span>Deposit progress</span><b>'+(s.funded==null?'Pending':s.funded+'%')+'</b></div></div>'+
   '<small>Updated '+niceDay(s.updated)+(tag?' · '+esc(tag):'')+'</small>'+professionalWork(record)+'</details><div class="reviewDates"><div><small>Finance application review</small><strong>'+timing.finance+'</strong></div><div><small>FHSS advice</small><strong>'+timing.advice+'</strong></div></div>';
 }).map(row=>'<article class="card clientCard">'+row+'</article>').join('');
}
function proDashboard(){
 const p=directoryEntry(sessionStorage.getItem(professionalSession));
 if(!p)return professionalLogin();
 const tag=localStorage.getItem('fha-source-'+p.code)||'';
 const clients=localHouseholds().filter(x=>x.team?.[p.role]?.code===p.code&&x.summary).map(x=>({id:x.id,summary:x.summary,tag:x.team[p.role].tag,link:x.team[p.role],work:readWork(x.id,x.team[p.role])}));
 clients.sort((a,b)=>Number(reviewTiming(b.summary).due)-Number(reviewTiming(a.summary).due)||a.summary.name.localeCompare(b.summary.name));
 portalShell('Referred clients','<div class="spread">'+referralName(p)+'<button class="textbutton" data-pro-exit>Sign out</button></div>'+
 '<section class="proHero"><div class="eyebrow">Professional dashboard</div><h1>Referred clients</h1><div class="proStats"><div><strong>'+clients.length+'</strong>Households</div><div><strong>'+clients.filter(x=>reviewTiming(x.summary).due).length+'</strong>Review now</div></div></section>'+
 pipeline(clients)+'<section class="card stack"><div class="spread"><h2>Invite a buyer</h2><button class="secondary" data-copy="code">'+p.code+' · Copy</button></div>'+
 '<form id="createInvite" class="stack"><label class="field">Custom link label<input name="tag" maxlength="40" placeholder="e.g. June workshop" value="'+esc(tag)+'"></label><button class="secondary">Create referral link</button></form>'+
 '<input aria-label="Referral link" readonly id="inviteUrl" value="'+esc(referralLink(p,tag))+'"><div class="foot"><button class="action" data-copy="url">Copy link</button><button class="secondary" data-preview-invite>Try as new buyer</button></div>'+
 '<small>Use a general label. It appears in the link. This demo shows clients saved in this browser only.</small></section>'+
 '<div class="spread"><h2>Client progress</h2><button class="textbutton" data-pro-refresh>Refresh</button></div>'+
 '<input type="search" id="clientSearch" placeholder="Search by household, stage or label" aria-label="Search clients"><div class="stack" id="clientRows">'+clientRows(clients)+'</div>'+
 '<details class="card"><summary>How review timing works</summary><p>Finance review uses the later of three months before the target purchase and the projected deposit month. It uses current purchase funds and a constant monthly savings rate, excluding outstanding gifts and tax returns. It does not assess credit eligibility.</p><p>FHSS discussions are flagged once income and a purchase date are recorded or contributions begin. Bookings and completed reviews take priority. These are illustrative contact prompts.</p></details>'+
 '<button class="secondary" data-buyer-switch>Switch demo household</button>');
 $('#clientSearch').oninput=e=>{
  const q=e.target.value.trim().toLowerCase();
  $('#clientRows').innerHTML=clientRows(clients.filter(x=>[x.summary.name,x.summary.stage,x.tag].join(' ').toLowerCase().includes(q)));
 };
}
function switchBuyer(id,invite){
 sessionStorage.removeItem(professionalSession);
 sessionStorage.setItem(householdSelection,id);
 const destination=new URL(invite||location.pathname+'#profile',location.href);
 history.replaceState(null,'',destination);
 location.reload();
}
function selectBuyer(){
 popup('Demo households','<div class="stack">'+localHouseholds().map(x=>'<button class="secondary" data-buyer-key="'+esc(x.id)+'">'+esc(x.name)+(x.id===key?' · Current':'')+'</button>').join('')+'<button class="action" data-new-buyer>Start a new household</button></div>');
}
function renderPortal(r){
 if(r==='professionals'){professionalLogin();return true}
 if(r==='portal'){proDashboard();return true}
 if(d.provider&&(d.referralSetup||referralParams().has('ref')||r==='referral')){referralScreen();return true}
 return false;
}
document.addEventListener('submit',e=>{
 const f=e.target;
 if(f.id==='referralCode'){
  e.preventDefault();
  const p=directoryEntry(f.elements.ref.value);
  if(!p){f.querySelector('.refError').textContent='We couldn’t find that code. Check it or try another.';return}
  $('#referralBody').innerHTML=confirmReferral(p);
 }
 if(f.id==='createInvite'){
  e.preventDefault();
  const p=directoryEntry(sessionStorage.getItem(professionalSession));
  if(!p)return;
  const tag=f.elements.tag.value.trim();
  localStorage.setItem('fha-source-'+p.code,tag);
  $('#inviteUrl').value=referralLink(p,tag);
  toast('Referral link ready.');
 }
});
document.addEventListener('click',async e=>{
 const button=e.target.closest('button');
 if(!button)return;
 const a=button.dataset;
 if(a.proLogin&&directoryEntry(a.proLogin)){
  sessionStorage.setItem(professionalSession,a.proLogin);
  go('portal');return;
 }
 if('proExit' in a){sessionStorage.removeItem(professionalSession);go('professionals');return}
 if('proRefresh' in a){proDashboard();return}
 if('buyerSwitch' in a){selectBuyer();return}
 if(a.buyerKey){switchBuyer(a.buyerKey);return}
 if('newBuyer' in a||'previewInvite' in a){
  const invite='previewInvite' in a?$('#inviteUrl').value:location.pathname;
  switchBuyer(householdRoot+'-client-'+crypto.randomUUID(),invite);return;
 }
 if(a.copy){
  const p=directoryEntry(sessionStorage.getItem(professionalSession));
  const value=a.copy==='code'?p.code:$('#inviteUrl').value;
  try{await navigator.clipboard.writeText(value);toast(a.copy==='code'?'Code copied.':'Referral link copied.')}
  catch{popup('Copy manually','<input aria-label="Copy this text" readonly value="'+esc(value)+'">');modal.querySelector('input').select()}
  return;
 }
 if('addTeam' in a){openTeamEditor();return}
 if('otherCode' in a){$('#referralBody').innerHTML=referralForm();return}
 if('finishTeam' in a){finishReferral();return}
 if(a.confirmTeam){
  const p=directoryEntry(a.confirmTeam);
  if(!p)return;
  const before=d.team;
  const old=before?.[p.role];
  const tag=directoryEntry(referralParams().get('ref'))===p?(referralParams().get('via')||'').slice(0,40):'';
  d.team={...before,[p.role]:old?.code===p.code?old:{code:p.code,tag,since:today(),connection:crypto.randomUUID()}};
  if(!persist()){d.team=before;return}
  if(old&&old.code!==p.code)localStorage.removeItem(workKey(key,old.code,old));
  if(modal.open){modal.close();render();toast('Your team has been updated.');return}
  removeReferral();
  if(Object.keys(d.team).length===2){finishReferral();return}
  $('#referralBody').innerHTML=referralName(p)+'<p>Added to your team.</p><button class="action" data-finish-team>Continue</button><button class="secondary" data-other-code>Link another professional</button>';
  const skip=document.querySelector('.proPage > [data-finish-team]');if(skip)skip.remove();
  return;
 }
 if(a.unlink){
  const p=directoryEntry(a.unlink);
  popup('Remove '+p.name+'?','<p>This ends their access to your progress in the demo.</p><button class="action" data-remove-team="'+p.code+'">Remove from team</button>');return;
 }
 if(a.removeTeam){
  const p=directoryEntry(a.removeTeam);
  const prior=d.team;d.team={...prior};delete d.team[p.role];
  if(!persist()){d.team=prior;return}
  localStorage.removeItem(workKey(key,p.code,prior[p.role]));
  modal.close();render();toast('Team updated.');
 }
});
window.addEventListener('storage',e=>{
 if(route()==='portal'&&(e.key?.startsWith(householdRoot)||e.key?.startsWith('fha-work:')))proDashboard();
 if(e.key?.startsWith('fha-work:'+key+':')&&['team','home'].includes(route()))render();
});
