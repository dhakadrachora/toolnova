/** All values are user assumptions. No network or storage. */
export function solarEstimate({kw,isSpecial,quote,bill,generation,selfUse,tariff}) {
  const valid=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
  if(!valid(kw,0,100)||typeof isSpecial!=='boolean'||!valid(generation,0,300)||!valid(selfUse,0,100)
    ||(quote!==null&&!valid(quote,0,5e7))||(bill!==null&&!valid(bill,0,1e6))||(tariff!==null&&!valid(tariff,0,500)))return null;
  const subsidy=Math.round(Math.min(kw,2)*(isSpecial?33000:30000)+Math.min(Math.max(kw-2,0),1)*(isSpecial?19800:18000));
  const net=quote===null?null:Math.max(0,quote-subsidy);
  const avoided=tariff===null?null:kw*generation*(selfUse/100)*tariff;
  const savings=avoided===null?null:Math.min(avoided,bill??Infinity);
  return {subsidy,net,savings,payback:net!==null&&savings>0?net/(savings*12):null};
}
/** Monthly contributions at END of month, constant effective annual return. */
export function sipEstimate({monthly,months,annual}) {
  if(!Number.isFinite(monthly)||monthly<0||monthly>1e7||!Number.isInteger(months)||months<1||months>600
    ||!Number.isFinite(annual)||annual< -99.9||annual>50)return null;
  const monthlyRate=Math.expm1(Math.log1p(annual/100)/12);
  let value=0; for(let month=0;month<months;month++)value=value*(1+monthlyRate)+monthly;
  const invested=monthly*months;
  return {invested,value,change:value-invested};
}
const money=v=>v===null?'Not entered':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Math.round(v));
const put=(id,v)=>document.getElementById(id).textContent=v;
function bind(form,calculate,render){
  if(!form)return;
  const results=document.getElementById('estimate-result'),error=document.getElementById('estimate-error');
  const clear=()=>{results.hidden=true;error.textContent='';};
  form.addEventListener('input',clear);form.addEventListener('change',clear);form.addEventListener('reset',clear);form.addEventListener('invalid',clear,true);
  form.addEventListener('submit',e=>{e.preventDefault();clear();const value=calculate();
    if(!value){error.textContent='Enter numbers within the displayed limits.';return;}
    render(value);results.hidden=false;results.focus();});
}
export function setupPlanning() {
  const el=id=>document.getElementById(id);
  const n=id=>el(id).value===''?null:el(id).valueAsNumber;
  bind(el('solar-form'),()=>solarEstimate({kw:n('capacity'),isSpecial:el('region').value==='special',quote:n('quote'),bill:n('bill'),generation:n('generation'),selfUse:n('self-use'),tariff:n('tariff')}),r=>{
    put('subsidy-result',money(r.subsidy));put('net-result',money(r.net));put('savings-result',money(r.savings));put('payback-result',r.payback===null?'Not available':r.payback.toFixed(1)+' years');
  });
  bind(el('sip-form'),()=>sipEstimate({monthly:n('monthly'),months:n('months'),annual:n('annual')}),r=>{
    put('invested-result',money(r.invested));put('value-result',money(r.value));put('change-result',money(r.change));
  });
}
if(typeof document!=='undefined')setupPlanning();
