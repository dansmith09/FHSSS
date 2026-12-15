'use strict';

function purchasePicker(value) {
 const first = Number(today().slice(0,4));
 const year = d.walk.selectedYear;
 const start = d.walk.yearPage || Math.max(first, Number(value?.slice(0,4)) || first);
 const buttons = year ? Array.from({length:12}, (_,i)=>{
   const month = String(i+1).padStart(2,'0');
   const prefix = year+'-'+month;
   const label = new Intl.DateTimeFormat('en-AU',{month:'short',timeZone:'UTC'}).format(new Date(prefix+'-01T12:00Z'));
   return '<button type="button" data-month="'+prefix+'" '+(prefix<today().slice(0,7)?'disabled':'')+'>'+label+'</button>';
 }) : Array.from({length:6},(_,i)=>'<button type="button" data-year="'+(start+i)+'">'+(start+i)+'</button>');
 return '<div id="purchasePicker"><input type="hidden" name="answer" value="'+esc(value||'')+'"><strong>'+(year?'Choose a month in '+year:'Choose a year')+'</strong><div class="dateTiles">'+buttons.join('')+'</div><div class="pickerLinks">'+(year?'<button type="button" data-year-page="'+year+'">Change year</button>':(start>first?'<button type="button" data-year-page="'+Math.max(first,start-6)+'">Earlier years</button>':'')+'<button type="button" data-year-page="'+(start+6)+'">Later years</button>')+'</div></div>';
}
document.addEventListener('click',e=>{
 const form=e.target.closest('#walkQuestion');
 if(!form)return;
 if(e.target.matches('input[type=radio]')){form.requestSubmit();return}
 const button=e.target.closest('[data-month],[data-year],[data-year-page]');
 if(!button)return;
 if(button.dataset.month){
   const [y,m]=button.dataset.month.split('-').map(Number);
   form.elements.answer.value=new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);
   delete d.walk.selectedYear;
   form.requestSubmit();return;
 }
 if(button.dataset.year)d.walk.selectedYear=Number(button.dataset.year);
 else {delete d.walk.selectedYear;d.walk.yearPage=Number(button.dataset.yearPage)}
 document.querySelector('#purchasePicker').outerHTML=purchasePicker('');
 document.querySelector('#purchasePicker .dateTiles button:not(:disabled)')?.focus();
});

function displayAmount(raw) {
 if(!raw)return '';
 const [whole, fraction]=raw.split('.');
 return '$'+(whole||'0').replace(/\B(?=(\d{3})+(?!\d))/g,',')+(fraction===undefined?'':'.'+fraction);
}
function formatDollarField(raw){
 const input=document.createElement('input');
 input.type='text';input.inputMode='decimal';input.placeholder='$0';
 input.required=raw.required;input.disabled=raw.disabled;input.id=raw.id;raw.removeAttribute('id');
 const min=Number(raw.min||0),max=Number(raw.max||Infinity);
 raw.type='hidden';raw.after(input);input.value=displayAmount(raw.value);
 input.addEventListener('input',()=>{
   const before=input.value.slice(0,input.selectionStart).replace(/[$,]/g,'').length;
   const value=input.value.replace(/[$,\s]/g,'');
   if(!/^\d*(\.\d{0,2})?$/.test(value)){input.setCustomValidity('Enter a dollar amount with up to two decimal places.');raw.value='';return}
   raw.value=value==='.'?'':value;
   input.setCustomValidity(value&&(Number(value)<min||Number(value)>max)?'Enter an amount between '+money(min)+' and '+money(max)+'.':'');
   input.value=displayAmount(value);
   let pos=0,count=0;
   while(pos<input.value.length&&count<before){if(!'$,'.includes(input.value[pos]))count++;pos++}
   input.setSelectionRange(pos,pos);
 });
 input.addEventListener('blur',()=>{if(input.validity.valid&&raw.value){raw.value=String(Number(raw.value));input.value=displayAmount(raw.value)}});
}
function installDollarFields(root){
 const sel='input[type=number][data-money]';
 if(root.matches?.(sel))formatDollarField(root);
 root.querySelectorAll?.(sel).forEach(formatDollarField);
}
new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)installDollarFields(node)}).observe(document.body,{childList:true,subtree:true});
