// Local templates and dictionary hints, not a language model or detector.
const TONES={
  friendly:t=>[
    'A little note about '+t+'. What would you add?',
    'Taking a moment to share '+t+'. Thanks for stopping by!',
    'Today’s topic: '+t+'. Tell me what you think.'
  ],
  professional:t=>[
    'A closer look at '+t+'. Here is the topic for discussion.',
    'Sharing an update about '+t+'. Feedback is welcome.',
    'Starting a conversation on '+t+'. What should we explore next?'
  ],
  short:t=>['Topic of the day: '+t+'.','A moment for '+t+'.',t+' — what’s your take?']
};
const HINTS=Object.freeze({
  aaj:'today',kal:'yesterday or tomorrow (check context)',main:'I or in (check context)',mai:'I',mein:'in or I (check context)',
  aap:'you (respectful)',tum:'you (informal)',hum:'we',abhi:'now',phir:'then or again',ghar:'home',
  kaam:'work',padhai:'studies',dost:'friend',baat:'conversation or matter',khana:'food or to eat',
  chai:'tea',paani:'water',jaldi:'quickly or soon',dheere:'slowly',acha:'good or okay',achha:'good or okay',
  nahi:'not',nhi:'not',aur:'and or more',lekin:'but',kyunki:'because',shukriya:'thank you',
  namaste:'greeting',gaya:'went',aaya:'came',chahiye:'needed or wanted',milna:'meet or receive'
});
const STOP=new Set('a an and are as at be been but by for from had has have he her him his in is it its of on or our she that the their them they this to was were what when which who will with you your'.split(' '));

function guard(input,limit=16000){
  if(typeof input!=='string'||input.length>limit||!input.trim())throw Error('Enter text within the stated character limit.');
  return input.trim();
}
export function captionTemplates(topic,tone='friendly'){
  topic=guard(topic,200).replace(/\s+/gu,' ');
  if(!Object.hasOwn(TONES,tone))throw Error('Choose a supported tone.');
  return TONES[tone](topic);
}

export function hinglishHints(input){
  input=guard(input);
  const known=[],seen=new Set();
  for(const match of input.matchAll(/[A-Za-z]+/g)){
    const key=match[0].toLowerCase();
    if(Object.hasOwn(HINTS,key)&&!seen.has(key)){seen.add(key);known.push(key+' → '+HINTS[key])}
  }
  return known;
}

export function plainRewrite(input){
  input=guard(input);
  // Same eight rules as ToolNova owner's standalone Plain Language Rewrite.
  const map={'in order to':'to','due to the fact that':'because','prior to':'before','at this point in time':'now','a number of':'several','with regard to':'about','on a regular basis':'regularly','utilize':'use'};
  const pattern=/\b(?:due to the fact that|at this point in time|on a regular basis|with regard to|in order to|a number of|prior to|utilize)\b/gi;
  let changes=0;
  const text=input.replace(/(?<=\S)[ \t]{2,}(?=\S)/g,' ').replace(pattern,m=>{
    changes++;const next=map[m.toLowerCase()];
    if(m===m.toUpperCase())return next.toUpperCase();
    return m[0]===m[0].toUpperCase()?next[0].toUpperCase()+next.slice(1):next;
  });
  return {text,changes};
}
export function splitSentences(input){
  const source=guard(input),parts=[];
  const boundary=/([.!?।]+)[”’"')\]]*(?:\s+|$)/gu;
  const abbreviation=/(?:^|[^\p{L}])(?:Mr|Mrs|Ms|Mx|Dr|Prof|Sr|Jr|St|Capt|Gen|Lt|Sgt|[A-Z]|e\.g|i\.e|vs|No)\.$/iu;
  let start=0;
  for(const m of source.matchAll(boundary)){
    const end=m.index+m[0].length;
    if(m[1]==='.'&&end<source.length&&abbreviation.test(source.slice(start,m.index+1)))continue;
    parts.push(source.slice(start,end).trim());start=end;
  }
  if(start<source.length)parts.push(source.slice(start).trim());
  return parts.filter(Boolean);
}
export function extractSummary(input,count=2){
  if(![2,4,6].includes(count))throw Error('Choose 2, 4 or 6 sentences.');
  const sentences=splitSentences(input);
  if(sentences.length<=count)return {text:sentences.join('\n\n'),selected:sentences.length,total:sentences.length};
  const words=sentences.map(s=>new Set((s.toLowerCase().match(/\p{L}{3,}/gu)||[]).filter(w=>!STOP.has(w))));
  const freq=new Map();for(const group of words)for(const w of group)freq.set(w,(freq.get(w)||0)+1);
  const ranked=sentences.map((sentence,i)=>{
    const weight=[...words[i]].reduce((sum,w)=>sum+Math.min(4,freq.get(w)),0)/Math.max(1,words[i].size);
    return {sentence,i,score:weight+(i===0?0.5:0)};
  }).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,count).sort((a,b)=>a.i-b.i);
  return {text:ranked.map(x=>x.sentence).join('\n\n'),selected:ranked.length,total:sentences.length};
}
export function makeWriterResult({mode,input,tone='friendly',count=2}){
  if(mode==='caption')return {text:captionTemplates(input,tone).join('\n\n'),status:'Three template ideas. Edit for truth and tone before posting.'};
  if(mode==='hinglish'){
    const hints=hinglishHints(input);
    return {text:hints.join('\n'),status:hints.length?'Word hints only; review context and create your own translation.':'No listed words found. This small dictionary is not a translator; try a shorter known example.'};
  }
  if(mode==='rewrite'){
    const result=plainRewrite(input);
    return {text:result.text,status:result.changes+' listed phrase changes. Compare the output with your original.'};
  }
  if(mode==='summary'){
    const result=extractSummary(input,count);
    return {text:result.text,status:'Selected '+result.selected+' of '+result.total+' detected sentences. Read the original for context.'};
  }
  throw Error('Choose a writing mode.');
}
export function setupWriter(doc,clipboard=globalThis.navigator?.clipboard){
  const el=id=>doc.getElementById(id),mode=el('writer-mode'),input=el('writer-input'),output=el('writer-output'),tone=el('writer-tone'),count=el('writer-count'),status=el('writer-status'),copy=el('writer-copy');
  const result=el('writer-result');
  function invalidate(){output.value='';result.hidden=true;copy.disabled=true;status.textContent='';status.className='status'}
  function configure(){
    el('writer-tone-field').hidden=mode.value!=='caption';
    el('writer-count-field').hidden=mode.value!=='summary';
    input.maxLength=mode.value==='caption'?200:16000;
    el('writer-hint').textContent=mode.value==='caption'?'Enter a topic (up to 200 characters). Other modes accept up to 16,000 characters.':mode.value==='hinglish'?'Paste romanised Hindi words or short mixed-language text; this provides dictionary hints.':'Paste English text, up to 16,000 characters. Compare the result with the original.';
    // Do not silently truncate input when switching mode.
    invalidate();
  }
  mode.addEventListener('change',configure);
  for(const control of [input,tone,count])control.addEventListener(control===input?'input':'change',invalidate);
  el('writer-clear').addEventListener('click',()=>{input.value='';invalidate();input.focus()});
  el('writer-form').addEventListener('submit',event=>{
    event.preventDefault();invalidate();
    try{
      const made=makeWriterResult({mode:mode.value,input:input.value,tone:tone.value,count:Number(count.value)});
      output.value=made.text;result.hidden=!made.text;copy.disabled=!made.text;status.textContent=made.status;status.className='status ok';
    }catch(error){status.textContent=error.message;status.className='status error'}
  });
  copy.addEventListener('click',async()=>{
    if(!output.value)return;
    try{await clipboard.writeText(output.value);status.textContent='Copied. Review before sharing.'}
    catch{output.focus();output.select();status.textContent='Select and copy the result manually.'}
  });
  configure();
}
if(typeof document!=='undefined')setupWriter(document);
