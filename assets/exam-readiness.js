'use strict';
const form=document.getElementById('readiness-form');
if(form){
 const hi=document.documentElement.lang==='hi',result=document.getElementById('readiness-result'),next=document.getElementById('readiness-next'),status=document.getElementById('readiness-status');
 const clear=()=>{result.hidden=true;next.replaceChildren();};
 form.addEventListener('change',clear);
 form.addEventListener('reset',clear);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!form.reportValidity())return;
  next.replaceChildren();
  const pending=[...form.querySelectorAll('select[data-readiness]')].filter(el=>el.value!=='ok'&&el.value!=='na');
  for(const el of pending){
   const item=el.closest('.checklist-item'), label=item.querySelector('label').textContent, note=item.querySelector('[data-next-note]'), li=document.createElement('li'), strong=document.createElement('strong');
   strong.textContent=label;li.append(strong,document.createElement('br'));
   for(const child of note.childNodes)li.append(child.cloneNode(true));
   next.append(li);
  }
  status.textContent=pending.length?(hi?'बाकी जाँच: '+pending.length:pending.length+(pending.length===1?' item to check':' items to check')):(hi?'तैयारी की स्व-जाँच पूरी':'Your preparation self-check is complete');
  next.hidden=!pending.length;result.hidden=false;result.focus();
 });
}
