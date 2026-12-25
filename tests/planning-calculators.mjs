import assert from 'node:assert/strict';
import {solarEstimate,sipEstimate,setupPlanning} from '../assets/planning-calculators.mjs';
const eq=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,actual+' != '+expected);
const base={kw:3,isSpecial:false,quote:180000,bill:null,generation:120,selfUse:60,tariff:8};
const res=solarEstimate(base);assert.deepEqual({subsidy:res.subsidy,net:res.net,savings:res.savings},{subsidy:78000,net:102000,savings:1728});eq(res.payback,102000/20736);
assert.equal(solarEstimate({...base,kw:1.5}).subsidy,45000);
assert.equal(solarEstimate({...base,kw:2.5}).subsidy,69000);
assert.equal(solarEstimate({...base,kw:5}).subsidy,78000);
assert.equal(solarEstimate({...base,isSpecial:true}).subsidy,85800);
assert.equal(solarEstimate({...base,bill:1000}).savings,1000);
assert.equal(solarEstimate({...base,quote:10000}).net,0);
assert.equal(solarEstimate({...base,tariff:null}).payback,null);
assert.equal(solarEstimate({...base,selfUse:0}).payback,null);
assert.equal(solarEstimate({...base,quote:null}).net,null);
assert.equal(solarEstimate({...base,kw:-1}),null);
assert.equal(solarEstimate({...base,kw:Infinity}),null);
const zero=sipEstimate({monthly:5000,months:60,annual:0});assert.deepEqual(zero,{invested:300000,value:300000,change:0});
for(const annual of [5,-5,12,-99.9,0.000001]){
 const value=sipEstimate({monthly:5000,months:60,annual});
 const m=Math.expm1(Math.log1p(annual/100)/12);
 const expected=Array.from({length:60},(_,i)=>5000*Math.pow(1+m,i)).reduce((a,b)=>a+b,0);
 eq(value.value,expected);assert.equal(Math.sign(value.change),Math.sign(annual));
}
assert.equal(sipEstimate({monthly:5000,months:1,annual:50}).value,5000);
assert.deepEqual(sipEstimate({monthly:0,months:600,annual:-99.9}),{invested:0,value:0,change:0});
for(const bad of [{monthly:-1,months:12,annual:0},{monthly:1,months:0,annual:0},{monthly:1,months:1.1,annual:0},{monthly:1,months:12,annual:-100},{monthly:1,months:12,annual:NaN},{monthly:null,months:12,annual:1}])assert.equal(sipEstimate(bad),null);
// Synthetic form event tests exercise the same DOM binding, rendering and stale-result invalidation.
function fakeForm(ids,values){
 const map=new Map();for(const id of [...ids,'estimate-result','estimate-error']){
   const listeners={};map.set(id,{value:String(values[id]??''),valueAsNumber:values[id]===undefined?NaN:Number(values[id]),textContent:'',hidden:true,focused:false,
     addEventListener(event,fn){listeners[event]=fn;},fire(event){listeners[event]?.({preventDefault(){}})},focus(){this.focused=true;}});
 }
 globalThis.document={getElementById:id=>map.get(id)??null};
 setupPlanning();return map;
}
let m=fakeForm(['solar-form','capacity','region','quote','bill','generation','self-use','tariff','subsidy-result','net-result','savings-result','payback-result'],{capacity:3,region:'standard',quote:180000,generation:120,'self-use':60,tariff:8});
m.get('solar-form').fire('submit');assert.equal(m.get('estimate-result').hidden,false);assert.equal(m.get('estimate-result').focused,true);assert.equal(m.get('subsidy-result').textContent,'₹78,000');assert.equal(m.get('net-result').textContent,'₹1,02,000');assert.equal(m.get('payback-result').textContent,'4.9 years');m.get('solar-form').fire('input');assert.equal(m.get('estimate-result').hidden,true);
m=fakeForm(['sip-form','monthly','months','annual','invested-result','value-result','change-result'],{monthly:5000,months:60,annual:0});
m.get('sip-form').fire('submit');assert.equal(m.get('value-result').textContent,'₹3,00,000');assert.equal(m.get('change-result').textContent,'₹0');m.get('annual').value='-5';m.get('annual').valueAsNumber=-5;m.get('sip-form').fire('change');assert.equal(m.get('estimate-result').hidden,true);m.get('sip-form').fire('submit');assert.match(m.get('change-result').textContent,/^-/);m.get('sip-form').fire('reset');assert.equal(m.get('estimate-result').hidden,true);
delete globalThis.document;
console.log('PASS solar bands & capped savings, SIP positive/zero/negative, validation, actual form binding and stale result clearing');
