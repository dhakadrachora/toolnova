import {jsonToCsv,calendarAge,localCalendarToday,previewMetadata} from './local-utilities.mjs';
const $=id=>document.getElementById(id);
const form=$('utility-form'),mode=form.dataset.utility;
let objectUrl=null;
function status(text, error=false){$('utility-status').textContent=text;$('utility-status').className='status '+(error?'error':'ok');}
function clearResult(){
  $('utility-result').hidden=true;
  if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
  if($('csv-download'))$('csv-download').removeAttribute('href');
  if($('csv-output'))$('csv-output').value='';
  for(const e of document.querySelectorAll('[data-result]'))e.textContent='';
}
function run(){
  clearResult();
  try{
    if(mode==='csv'){
      const result=jsonToCsv($('json-input').value,{escapeFormulas:$('escape-formulas').checked});
      $('csv-output').value=result.csv;
      objectUrl=URL.createObjectURL(new Blob([result.csv],{type:'text/csv;charset=utf-8'}));
      $('csv-download').href=objectUrl;
      status(result.rows+' rows, '+result.columns+' columns. '+(result.protectedCells?result.protectedCells+' formula-like text cells prefixed with an apostrophe. Review before opening.':'CSV ready. Review before opening.'));
    }else if(mode==='age'){
      const result=calendarAge($('birth-date').value,$('as-of-date').value);
      $('age-text').textContent=[[result.years,'year'],[result.months,'month'],[result.days,'day']].map(([n,unit])=>n+' '+unit+(n===1?'':'s')).join(', ');
      $('total-days').textContent=result.totalDays.toLocaleString('en-US')+' days';
      status('Calendar calculation ready. Check the official rule for eligibility.');
    }else if(mode==='meta'){
      const result=previewMetadata($('meta-title').value,$('meta-description').value,$('meta-url').value);
      for(const type of ['search','social']){
        $(type+'-title').textContent=result.title;
        $(type+'-description').textContent=result.description;
        $(type+'-address').textContent=type==='search'?result.url:result.host;
      }
      status('Illustrative text previews ready. No live page was fetched.');
    }
    $('utility-result').hidden=false;
  }catch(error){status(error.message||'Processing failed.',true);}
}
form.addEventListener('submit',event=>{event.preventDefault();run();});
form.addEventListener('input',()=>{clearResult();status('Input changed. Select '+({csv:'Convert to CSV',age:'Calculate age',meta:'Preview text cards'}[mode])+' again.');});
$('utility-clear').addEventListener('click',()=>{
  form.reset();
  if(mode==='age'){$('birth-date').value='';$('as-of-date').value=localCalendarToday();}
  if(mode==='csv')$('json-input').value='';
  if(mode==='meta')for(const id of ['meta-title','meta-description','meta-url'])$(id).value='';
  clearResult();status('Cleared.');
});
$('utility-example').addEventListener('click',()=>{
  if(mode==='csv'){$('json-input').value='[{"name":"Notebook","quantity":2},{"name":"Pen, blue","quantity":4,"cost":12.5}]';$('escape-formulas').checked=false;}
  if(mode==='age'){$('birth-date').value='2000-02-29';$('as-of-date').value='2026-02-28';}
  if(mode==='meta'){$('meta-title').value='Resize a Photo to 300 × 300 Pixels';$('meta-description').value='Set square image dimensions, then inspect and save the result.';$('meta-url').value='https://example.com/resize-photo';}
  run();
});
if(mode==='age')$('as-of-date').value=localCalendarToday();
if(mode==='csv')$('csv-copy').addEventListener('click',async()=>{
  if($('utility-result').hidden)return;
  try{await navigator.clipboard.writeText($('csv-output').value);status('Copied.');}
  catch{$('csv-output').select();status('Select and copy the text manually.');}
});
