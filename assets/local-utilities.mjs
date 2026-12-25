// Pure helpers used by the three browser-only utilities. No network or storage.
const maxInput = 256 * 1024;
const suspiciousText = s => /^[\t\r\n]/u.test(s) || /^[=+\-@＝＋－＠]/u.test(s.trimStart());
const csvQuote = s => '"' + s.replace(/"/g, '""') + '"';

// Only flat JSON objects are accepted. Tokenize after syntax validation so a
// numeric lexeme is never regenerated from a rounded JavaScript Number.
export function jsonToCsv(input, {escapeFormulas = false} = {}) {
  if (typeof input !== 'string' || !input.trim()) throw Error('Paste a JSON array of objects.');
  if (new TextEncoder().encode(input).length > maxInput) throw Error('Input must be at most 256 KiB.');
  try { JSON.parse(input); } catch { throw Error('Invalid JSON syntax. Check quotes, commas and brackets.'); }
  const tokens = input.match(/"(?:[^"\\]|\\[\s\S])*"|[{}\[\],:]|[^\s{}\[\],:"]+/gu) || [];
  let pos=0;
  const take = expected => { const actual=tokens[pos++]; if(actual!==expected) throw Error('Use a nonempty array of flat JSON objects.'); };
  const rows=[], columns=new Set();
  take('[');
  if (tokens[pos]===']') throw Error('Add at least one object with a field.');
  while(true){
    take('{'); const row=new Map();
    if(tokens[pos]!=='}') while(true){
      const keyToken=tokens[pos++];
      if(!keyToken?.startsWith('"'))throw Error('Use a nonempty array of flat JSON objects.');
      const key=JSON.parse(keyToken);
      if(row.has(key))throw Error('Duplicate field names in one object are not supported.');
      take(':'); const token=tokens[pos++];
      if(token==='{'||token==='[')throw Error('Nested objects and arrays are not supported. Flatten them first.');
      let field;
      if(token.startsWith('"'))field={text:JSON.parse(token),string:true};
      else if(token==='null')field={text:'',string:false};
      else if(token==='true'||token==='false')field={text:token,string:false};
      else {
        const number=Number(token);
        if(!Number.isFinite(number)||(Number.isInteger(number)&&!Number.isSafeInteger(number)))
          throw Error('A numeric value exceeds the safe integer or finite range. Quote large identifiers as JSON strings.');
        field={text:token,string:false};
      }
      row.set(key,field);columns.add(key);
      if(columns.size>100)throw Error('Maximum 100 columns.');
      if(tokens[pos]!==',')break;
      pos++;
    }
    take('}');rows.push(row);
    if(rows.length>2000)throw Error('Maximum 2,000 rows.');
    if(tokens[pos]!==',')break;
    pos++;
  }
  take(']');
  if(pos!==tokens.length||!columns.size)throw Error('Add at least one object with a field.');
  let protectedCells=0;
  const cell=(value,isText)=>{
    if(/[\uD800-\uDFFF]/u.test(value)||/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/u.test(value))throw Error('Unsupported control characters or invalid Unicode text. Review the source.');
    if(isText&&suspiciousText(value)){
      if(!escapeFormulas)throw Error('Formula-like text detected. Review the value, or explicitly enable apostrophe escaping.');
      protectedCells++;value="'"+value;
    }
    return csvQuote(value);
  };
  const keys=[...columns], lines=[keys.map(k=>cell(k,true)).join(',')];
  for(const row of rows) lines.push(keys.map(k=>{const v=row.get(k);return v?cell(v.text,v.string):csvQuote('');}).join(','));
  const csv=lines.join('\r\n')+'\r\n';
  if(new TextEncoder().encode(csv).length>3*1024*1024)throw Error('Output exceeds 3 MiB; use a smaller batch.');
  return {csv,rows:rows.length,columns:keys.length,protectedCells};
}

// Date-only Gregorian comparisons use UTC arithmetic: no time zone or DST
// changes. The explicit month-end rule clamps an anniversary to month's last day.
const date = (year, month, day) => {const a=new Date(0);a.setUTCFullYear(year,month-1,day);a.setUTCHours(0,0,0,0);return a;};
const daysInMonth=(year,month)=>date(year,month+1,0).getUTCDate();
export function parseCalendarDate(value){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if(!m)throw Error('Enter both dates in YYYY-MM-DD format.');
  const [y,mo,d]=m.slice(1).map(Number);
  if(y<1||y>9999||mo<1||mo>12||d<1||d>daysInMonth(y,mo))throw Error('Enter a valid calendar date.');
  return date(y,mo,d);
}
const clamped=(y,m,d)=>date(y,m,Math.min(d,daysInMonth(y,m)));
const addMonths=(a,n)=>{
  const absolute=a.getUTCFullYear()*12+a.getUTCMonth()+n;
  return clamped(Math.floor(absolute/12),absolute%12+1,a.getUTCDate());
};
export function calendarAge(birth, asOf){
  const start=parseCalendarDate(birth),end=parseCalendarDate(asOf);
  if(start>end)throw Error('Date of birth must not be after the as-of date.');
  let years=end.getUTCFullYear()-start.getUTCFullYear();
  let anniversary=clamped(start.getUTCFullYear()+years,start.getUTCMonth()+1,start.getUTCDate());
  if(anniversary>end){years--;anniversary=clamped(start.getUTCFullYear()+years,start.getUTCMonth()+1,start.getUTCDate());}
  let months=0;
  while(months<11&&addMonths(anniversary,months+1)<=end)months++;
  const days=Math.round((end-addMonths(anniversary,months))/86400000);
  const totalDays=Math.round((end-start)/86400000);
  return {years,months,days,totalDays};
}
export function localCalendarToday(now=new Date()){
  return [String(now.getFullYear()).padStart(4,'0'),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
}

export function previewMetadata(title, description, inputUrl){
  title=title.trim();description=description.trim();inputUrl=inputUrl.trim();
  if(!title||!description)throw Error('Enter both a page title and a description.');
  if(title.length>300||description.length>1000||inputUrl.length>2048)throw Error('Input too long. Maximum title 300, description 1,000, URL 2,048 characters.');
  let url=null;
  if(inputUrl){
    try{
      url=new URL(inputUrl);
      if(!/^https?:\/\//i.test(inputUrl)||!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error();
    }catch{throw Error('Enter a complete HTTP or HTTPS URL without credentials, or leave it blank.');}
  }
  return {title,description,url:inputUrl||'No URL entered',host:url?.hostname||'No URL entered'};
}
