'use strict';
function faces(count=householdSize(),answers={}){
 return '<span class="houseFaces">'+Array.from({length:count},(_,i)=>{
 const pic=d.portraits?.[i],name=buyerName(i,answers);
 return '<span class="face">'+(pic?'<img src="'+esc(pic)+'" alt="'+esc(name)+'">':esc(name.charAt(0).toUpperCase()))+'</span>'}).join('')+'</span>';
}
function applyAppearance(){
 const root=document.documentElement;
 root.dataset.theme=['coast','clay'].includes(d.theme)?d.theme:'mint';
 root.dataset.mode=d.appearanceMode==='dark'?'dark':'light';
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta){const hue={mint:157,coast:200,clay:18}[root.dataset.theme];meta.content='hsl('+hue+' 36% 13%)'}
}
function themeSettings(){
 const palette={mint:'Eucalyptus',coast:'Coastal blue',clay:'Terracotta'};
 const buttons=(choices,setting,active)=>Object.entries(choices).map(([key,title])=>'<button type="button" class="secondary" aria-pressed="'+(key===active)+'" data-'+setting+'="'+key+'">'+(setting==='palette'?'<i class="swatch '+key+'"></i>':'')+title+'</button>').join('');
 popup('Appearance','<fieldset class="appearanceGroup"><legend>Colour palette</legend><div class="themeChoices">'+buttons(palette,'palette',d.theme||'mint')+'</div></fieldset><fieldset class="appearanceGroup"><legend>Display mode</legend><div class="themeChoices">'+buttons({light:'Light',dark:'Dark'},'mode',d.appearanceMode||'light')+'</div></fieldset>');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-settings],button[data-palette],button[data-mode]');if(!b)return;
 if(b.dataset.palette||b.dataset.mode){
  if(b.dataset.palette)d.theme=b.dataset.palette;else d.appearanceMode=b.dataset.mode;
  persist();render();
 }
 themeSettings();
 if(!b.hasAttribute('data-settings'))modal.querySelector('[data-'+(b.dataset.mode?'mode':'palette')+'="'+(b.dataset.mode||b.dataset.palette)+'"]')?.focus();
});
function formError(message){
 let panel=document.getElementById('fieldError');
 if(!panel){
  panel=document.createElement('dialog');panel.id='fieldError';panel.setAttribute('aria-labelledby','errorTitle');document.body.append(panel);
  panel.innerHTML='<button type="button" class="errorClose" aria-label="Close dialog">×</button><div class="errorGlyph" aria-hidden="true">!</div><h2 id="errorTitle">One quick fix</h2><p></p><button class="action">Got it</button>';
  panel.querySelectorAll('button').forEach(b=>b.onclick=()=>panel.close());
 }
 panel.querySelector('p').textContent=message;if(!panel.open)panel.showModal();
}
// Keep the original form value and events when presenting short choices as buttons.
function exposeChoices(select){
 if(select.dataset.exposed||select.multiple||select.hidden||select.options.length<2||select.options.length>8)return;
 select.dataset.exposed='true';select.hidden=true;
 const group=document.createElement('div');group.className='choiceChips';group.setAttribute('role','group');
 group.setAttribute('aria-label',select.labels?.[0]?.childNodes[0]?.textContent?.trim()||select.name);
 for(const option of select.options){
  if(!option.value||option.text==='Choose an option')continue;
  const b=document.createElement('button');b.type='button';b.textContent=option.text;b.disabled=select.disabled||option.disabled;b.setAttribute('aria-pressed',String(option.selected));
  b.onclick=e=>{e.preventDefault();select.value=option.value;for(const chip of group.children)chip.setAttribute('aria-pressed',String(chip===b));for(const event of ['input','change'])select.dispatchEvent(new Event(event,{bubbles:true}))};
  group.append(b);
 }
 select.after(group);
}
new MutationObserver(records=>{for(const record of records)for(const el of record.addedNodes){if(el.matches?.('select'))exposeChoices(el);el.querySelectorAll?.('select').forEach(exposeChoices)}}).observe(document.body,{childList:true,subtree:true});
function onboardingPhoto(i){
 return '<section class="onboardingPortrait">'+photoTile(i,'Profile photo · optional')+'</section>';
}
