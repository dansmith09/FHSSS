'use strict';

// Keep professional notes outside the household save so edits in a second tab survive.
function workKey(id,code,team){
 return 'fha-work:'+id+':'+code+':'+(team.connection||'original');
}
function readWork(id,link){
 return JSON.parse(localStorage.getItem(workKey(id,link.code,link))||'[]');
}
function teamWork(){
 return Object.values(d.team||{}).flatMap(link=>readWork(key,link).map(item=>({...item,code:link.code})));
}
function shareControls(){
 return Object.values(d.team||{}).map(link=>{
  const p=directoryEntry(link.code);
  return '<label class="task"><input type="checkbox" data-consent="'+p.role+'" '+(link.details?'checked':'')+'> Share financial summary with '+p.name+'</label>';
 }).join('')+'<small>Optional summary includes your goal price, household income, borrowing range, FHSS estimate, team and latest snapshot. Files stay private until you attach one to a request.</small>';
}
function permittedSummary(){
 const loan=d.goalDone&&d.financeDone&&d.budget&&finishedIncome(buyersData())?householdBorrowing():null;
 const opportunity=potentialBenefit();
 return {price:d.price,net:d.income,range:loan?money(loan.lo)+' – '+money(loan.hi):'Pending',benefit:opportunity.link?null:opportunity.amount,
  contacts:Object.values(d.team||{}).map(link=>directoryEntry(link.code).name).join(', '),snapshot:d.snapshots?.at(-1)?.time.slice(0,10)};
}
function workPanel(){
 const items=teamWork();
 return '<section class="card stack"><h2>From your team</h2>'+(items.length?items.map(item=>{
  const p=directoryEntry(item.code);
  return '<article class="request"><small>'+p.name+' · '+item.kind+' · '+niceDay(item.date)+'</small><h3>'+esc(item.text)+'</h3>'+
   (item.kind==='Document request'?item.file?'<p>Shared · '+esc(item.file.name)+'</p><button class="textbutton" data-revoke="'+item.id+'">Withdraw document</button>':'<label class="field">Attach and share a demo file with '+p.name+'<input type="file" data-reply="'+item.id+'" accept=".pdf,.png,.jpg,.jpeg"></label>':
   '<button class="secondary" data-complete-work="'+item.id+'">'+(item.done?'Reopen':item.kind==='Strategy update'?'Acknowledge':'Mark complete')+'</button>')+'</article>';
 }).join(''):'<p>Tasks, requests and strategy updates from linked professionals will appear here.</p>')+'</section>';
}
function pipeline(clients){
 const counts=[
  ['New this month',x=>x.link.since?.slice(0,7)===today().slice(0,7)],
  ['FHSS review',x=>reviewTiming(x.summary).advice.endsWith('now')],
  ['Finance review',x=>reviewTiming(x.summary).finance==='Review now'],
  ['Within 90 days',x=>!x.summary.settled&&x.summary.desired>=today()&&(Date.parse(x.summary.desired)-Date.parse(today()))/dayMs<=90],
  ['Protection review',x=>x.summary.settled&&!x.summary.protected],
  ['June reviews',x=>!x.summary.settled&&x.summary.contributed&&!x.summary.released&&[4,5,6].includes(Number(today().slice(5,7)))],
  ['Recently settled',x=>x.summary.settled&&x.summary.settlement&&(Date.parse(today())-Date.parse(x.summary.settlement))/dayMs<=90],
  ['Open requests',x=>x.work.some(w=>!w.done)]
 ];
 return '<section class="card"><h2>Client pipeline</h2><div class="summary">'+counts.map(([name,test])=>sum(name,clients.filter(test).length)).join('')+'</div></section>';
}
function professionalWork(record){
 const s=record.summary,details=record.link.details?s.extra:null;
 return (details?'<div class="summary">'+sum('Target price',details.price?money(details.price):'Pending')+sum('Monthly take-home',details.net?money(details.net):'Pending')+sum('Borrowing range',esc(details.range))+sum('Potential FHSS benefit',details.benefit==null?'Pending':signedMoney(details.benefit))+sum('Last snapshot',details.snapshot?niceDay(details.snapshot):'Pending')+sum('Team',esc(details.contacts))+'</div>':'<p>Financial summary sharing is off.</p>')+
 '<h3>Next contact</h3><p>'+esc(record.work.find(w=>!w.done)?.date||[reviewTiming(s).finance,reviewTiming(s).advice].join(' · '))+'</p>'+
 record.work.map(w=>'<div class="request"><small>'+w.kind+' · '+niceDay(w.date)+' · '+(w.done?'Complete':'Open')+'</small><p>'+esc(w.text)+'</p>'+(w.file?downloadDocument(w.file):'')+'</div>').join('')+
 '<form class="stack assignWork" data-household="'+esc(record.id)+'">'+sel('kind','Send to buyer',['Task','Document request','Strategy update'],'Task')+
 '<label class="field">Details<textarea name="text" maxlength="500" required></textarea></label><label class="field">Follow up on<input type="date" name="date" min="'+today()+'" value="'+today()+'" required></label><button class="action">Send to Team tab</button></form>';
}
function saveWork(id,link,items){
 try{localStorage.setItem(workKey(id,link.code,link),JSON.stringify(items));return true}
 catch{formError('Browser storage is full. Remove a demo attachment and try again.');return false}
}
document.addEventListener('submit',e=>{
 const f=e.target;if(!f.matches('.assignWork'))return;
 e.preventDefault();
 const p=directoryEntry(sessionStorage.getItem(professionalSession)),id=f.dataset.household;
 const link=localHouseholds().find(x=>x.id===id)?.team?.[p?.role];
 if(!p||link?.code!==p.code){formError('This household is no longer linked.');return}
 const text=f.elements.text.value.trim();if(!text){formError('Enter a task or message.');return}
 const items=readWork(id,link);
 items.push({id:crypto.randomUUID(),kind:f.elements.kind.value,text,date:f.elements.date.value,done:false});
 items.sort((a,b)=>a.date.localeCompare(b.date));
 if(saveWork(id,link,items)){proDashboard();toast('Added to the buyer’s Team tab.')}
});
function respondToWork(id,change){
 const link=Object.values(d.team||{}).find(l=>readWork(key,l).some(w=>w.id===id));
 if(!link)return;
 const items=readWork(key,link);
 change(items.find(w=>w.id===id));
 if(saveWork(key,link,items))render();
}
function downloadDocument(file){
 return '<a download="'+esc(file.name)+'" href="'+esc(file.url)+'">'+esc(file.name)+'</a>';
}
function vaultPage(){
 const existing=Object.entries(d.files).map(([i,file])=>'<div class="request"><small>'+esc(tasks[i]?.[0]||'Saved document')+'</small><p>'+downloadDocument(file)+'</p>'+btn('Remove','removeFile:'+i,'secondary')+'</div>').join('');
 return jump('‹ Finances','snapshot','back')+page('Document vault','Use fictional PDFs or images only. This demo stores up to 500 KB per file in this browser.')+
 '<section class="card stack"><label class="field">Add a document<input type="file" data-vault accept=".pdf,.png,.jpg,.jpeg"></label>'+ (existing||'<p>Documents you add here or attach to your plan will appear here.</p>')+jump('View team requests','team')+'</section>';
}
document.addEventListener('change',e=>{
 const input=e.target,a=input.dataset;
 if(a.consent){
  const link=d.team[a.consent];link.details=input.checked;
  if(!persist()){link.details=!input.checked;input.checked=link.details;return}
  toast(link.details?'Summary shared.':'Summary sharing stopped.');return;
 }
 if(!a.reply&&!input.hasAttribute('data-vault'))return;
 const file=input.files?.[0];if(!file)return;
 if(file.size>500000||!['application/pdf','image/png','image/jpeg'].includes(file.type)){formError('Choose a PDF, JPEG or PNG up to 500 KB.');return}
 const reader=new FileReader();
 reader.onerror=()=>formError('Couldn’t read this file.');
 reader.onload=()=>{
  const data={name:file.name,url:reader.result};
  if(a.reply)respondToWork(a.reply,w=>{w.file=data;w.done=true});
  else{const id=crypto.randomUUID();d.files[id]=data;if(!persist()){delete d.files[id];return}render()}
 };
 reader.readAsDataURL(file);
});
function isCelebration(m){
 return /^(cash|share|fhss-annual|tax-saved|settled|approved|protected|plan$|goals$|picture$|fhss-contribution|ato-)/.test(m.id);
}
function recentAward(){
 const item=milestones().filter(m=>isCelebration(m)&&d.earned?.[m.id]).sort((a,b)=>d.earned[b.id].localeCompare(d.earned[a.id]))[0];
 if(!item)return '';
 return '<section class="card"><div class="eyebrow">Recent milestone</div><h3>'+item.name+'</h3><button type="button" class="secondary" data-share-award="'+item.id+'">Share milestone</button></section>';
}
function drawAward(){
 const canvas=$('#awardCanvas'),ctx=canvas.getContext('2d');
 const m=milestones().find(x=>x.id===canvas.dataset.award);
 const visible=$('#showAmount').checked;
 ctx.fillStyle='#103b31';ctx.fillRect(0,0,1080,1350);
 ctx.fillStyle='#baf4d8';ctx.beginPath();ctx.arc(920,1190,396,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#fffdf4';ctx.textAlign='center';ctx.font='bold 48px sans-serif';ctx.fillText('First Home Advantage',540,150);
 ctx.font='bold 64px sans-serif';ctx.fillText(d.names||'Our first home',540,390,950);
 ctx.font='bold 85px sans-serif';ctx.fillText(visible?m.name.replace(/&amp;/g,'&'):'Milestone unlocked!',540,555,950);
 ctx.font='50px sans-serif';ctx.fillText(d.settled?'Officially a homeowner':percent()+'% of our deposit goal',540,690,945);
 ctx.fillStyle='#103b31';ctx.font='bold 210px sans-serif';ctx.fillText('✓',848,1170);
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const a=b.dataset;
 if(a.completeWork)respondToWork(a.completeWork,w=>w.done=!w.done);
 if(a.revoke)respondToWork(a.revoke,w=>{delete w.file;w.done=false});
 if(a.shareAward){
  popup('Share your milestone','<canvas id="awardCanvas" width="1080" height="1350" data-award="'+esc(a.shareAward)+'"></canvas><label class="task"><input type="checkbox" id="showAmount"> Include milestone title and amounts</label><div class="foot"><button class="action" data-export-card>Share or save image</button></div>');
  $('#showAmount').onchange=drawAward;drawAward();
 }
 if('exportCard' in a){
  const canvas=$('#awardCanvas');
  const file=new File([await new Promise(resolve=>canvas.toBlob(resolve))],'first-home-milestone.png',{type:'image/png'});
  if(navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file]});return}catch(error){if(error.name==='AbortError')return}
  }
  const link=document.createElement('a');link.href=canvas.toDataURL();link.download=file.name;link.click();
 }
});
