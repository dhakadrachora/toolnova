export function graphemes(text,language='en'){
  const normalized=text.normalize('NFC');
  if(typeof Intl.Segmenter!=='function')throw Error('This browser needs Unicode grapheme segmentation support. Please use a current browser.');
  return Array.from(new Intl.Segmenter(language,{granularity:'grapheme'}).segment(normalized),part=>part.segment);
}
export function typingMetrics(target,typed,elapsedMs,language='en'){
  if(!Number.isFinite(elapsedMs)||elapsedMs<0)throw Error('Invalid elapsed time.');
  const a=graphemes(target,language),b=graphemes(typed,language);
  let correct=0;for(let i=0;i<b.length;i++)if(a[i]===b[i])correct++;
  return {typed:b.length,correct,accuracy:b.length?correct/b.length*100:0,grossWpm:elapsedMs>0?b.length/5/(elapsedMs/60000):0,correctWpm:elapsedMs>0?correct/5/(elapsedMs/60000):0};
}
const passages={
 en:'Every morning the library opens a quiet room for visitors. A small desk near the window holds a notebook and a pencil. Students can read, make notes, and discuss a question after they finish the exercise. A useful practice habit is to type a short passage slowly, check each word, and correct mistakes before increasing the pace. A steady routine is often easier to maintain than a long session that leaves your hands tired. Take a brief break between rounds and notice which letters cause trouble. When you return, repeat the same passage once, then choose a different one to check whether your improvement carries over. Keep a record of the time, the correct characters, and the final accuracy. Compare sessions of the same length instead of assuming a quicker score always means better typing. Remember that a comfortable chair, a relaxed wrist, and a clear screen can help make practice more pleasant.',
 hi:'सुबह पुस्तकालय का शांत कमरा पढ़ने वालों के लिए खुलता है। खिड़की के पास एक छोटी मेज पर कॉपी और पेंसिल रखी है। विद्यार्थी पहले पाठ पढ़ते हैं और फिर अपने प्रश्न लिखते हैं। टाइपिंग का अभ्यास करते समय हर शब्द को ध्यान से पढ़ना उपयोगी होता है। यदि कोई अक्षर गलत लिखा जाए तो उसे ठीक करके आगे बढ़ें। धीरे धीरे गति बढ़ाने से सही शब्द लिखने की आदत बन सकती है। अभ्यास के दो दौर के बीच थोड़ा आराम करें और देखें कि किन मात्राओं या संयुक्त अक्षरों में कठिनाई होती है। अगले दौर में वही अनुच्छेद दोबारा लिखें और फिर नया पाठ चुनें। अपने समय और शुद्धता का रिकॉर्ड रखें। समान समय वाले अभ्यासों की तुलना करें। तेज गति के साथ सही वर्तनी भी जरूरी है। आरामदायक कुर्सी पर बैठकर हाथ ढीले रखें और स्क्रीन पर पाठ स्पष्ट दिखाई देने दें।'
};
export function passageFor(language){if(!(language in passages))throw Error('Unknown language.');return passages[language];}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id), lang=$('typing-language'), duration=$('typing-duration'), target=$('typing-passage'), input=$('typing-input'), start=$('typing-start'), finish=$('typing-finish'), reset=$('typing-reset'), status=$('typing-status');
 let started=null,deadline=0,timer=null,composing=false,committed='',finished=false;
 function display(ms){const m=typingMetrics(target.textContent,committed,ms,lang.value);$('typing-gross').textContent=m.grossWpm.toFixed(1);$('typing-correct').textContent=m.correctWpm.toFixed(1);$('typing-accuracy').textContent=m.accuracy.toFixed(1)+'%';$('typing-count').textContent=m.correct+' / '+m.typed;}
 function end(now){if(started===null||finished)return;finished=true;clearInterval(timer);timer=null;const elapsed=Math.max(0,Math.min(now,deadline)-started);display(elapsed);$('typing-left').textContent=Math.max(0,Math.ceil((deadline-now)/1000))+' s';input.disabled=true;finish.disabled=true;status.textContent='Session ended after '+(elapsed/1000).toFixed(1)+' seconds. Results describe your final text, not an official exam score.';}
 function tick(){if(started===null||finished)return;const now=performance.now();if(now>=deadline){end(deadline);return;}$('typing-left').textContent=Math.ceil((deadline-now)/1000)+' s';display(now-started);}
 function initialize(){clearInterval(timer);timer=null;started=null;finished=false;composing=false;committed='';input.value='';input.disabled=true;input.lang=lang.value;target.textContent=passageFor(lang.value);target.lang=lang.value;lang.disabled=false;duration.disabled=false;start.disabled=false;finish.disabled=true;$('typing-left').textContent=duration.value+' s';display(0);status.textContent='Choose a language, duration, and select Start.';}
 try{initialize();}catch(e){start.disabled=true;status.textContent=e.message;throw e;}
 lang.addEventListener('change',initialize);duration.addEventListener('change',initialize);reset.addEventListener('click',initialize);
 start.addEventListener('click',()=>{if(started!==null)return;started=performance.now();deadline=started+Number(duration.value)*1000;input.disabled=false;lang.disabled=true;duration.disabled=true;start.disabled=true;finish.disabled=false;input.focus();status.textContent='Type the displayed text. Correct mistakes with Backspace; paste is disabled.';timer=setInterval(tick,100);tick();});
 finish.addEventListener('click',()=>end(performance.now()));
 input.addEventListener('paste',e=>e.preventDefault());input.addEventListener('drop',e=>e.preventDefault());
 input.addEventListener('compositionstart',()=>{composing=true;});input.addEventListener('compositionend',()=>{composing=false;if(!finished&&performance.now()<deadline){committed=input.value;tick();}});
 input.addEventListener('input',()=>{if(started===null||finished)return;if(performance.now()>=deadline){end(deadline);return;}if(!composing){committed=input.value;tick();}});
 window.addEventListener('pagehide',()=>clearInterval(timer));
}
