import assert from 'node:assert/strict';
import {test} from 'node:test';
import {jsonToCsv,calendarAge,localCalendarToday,previewMetadata} from '../assets/local-utilities.mjs';

test('CSV columns union in source order and escaped commas, quotes, line breaks, nulls',()=>{
 const result=jsonToCsv('[{"name":"Pen, blue","n":2,"note":"a\\\"b\\nline"},{"n":3,"extra":true},{"name":null}]');
 assert.deepEqual(result,{csv:'"name","n","note","extra"\r\n"Pen, blue","2","a""b\nline",""\r\n"","3","","true"\r\n"","","",""\r\n',rows:3,columns:4,protectedCells:0});
});
test('CSV numeric lexemes preserved without silently rounding unsafe integers',()=>{
 assert.match(jsonToCsv('[{"decimal":0.1200,"small":1e-3,"zero":-0}]').csv,/"0.1200","1e-3","-0"/);
 for(const raw of ['9007199254740993','1e400','1e21'])assert.throws(()=>jsonToCsv('[{"id":'+raw+'}]'),/safe integer or finite range/);
 assert.match(jsonToCsv('[{"id":"9007199254740993"}]').csv,/"9007199254740993"/);
});
test('CSV malformed, nested, duplicates, empty input and shape rejected',()=>{
 for(const input of ['','{}','[]','[{}]','[{"x":1,}]','[{"x":[1]}]','[{"x":{"v":1}}]','[{"x":1,"x":2}]','[null]'])assert.throws(()=>jsonToCsv(input));
 assert.throws(()=>jsonToCsv('[{"x":"'+ 'a'.repeat(300000)+'"}]'),/256 KiB/);
 assert.throws(()=>jsonToCsv(String.raw`[{"x":"\uD800"}]`),/invalid Unicode/);
 assert.match(jsonToCsv('[{"x":"😀"}]').csv,/😀/);
});
test('formula-like headers and text require explicit escaping, including Unicode markers',()=>{
 for(const raw of ['[{"x":"=1+1"}]','[{"@x":"hello"}]','[{"x":"  +2"}]','[{"x":"＝1"}]','[{"x":"\\tfoo"}]','[{"x":"\\nbar"}]'])assert.throws(()=>jsonToCsv(raw),/Formula-like text/);
 const result=jsonToCsv('[{"=head":"-text","qty":-3}]',{escapeFormulas:true});
 assert.equal(result.protectedCells,2);
 assert.equal(result.csv,'"\'=head","qty"\r\n"\'-text","-3"\r\n');
});
test('ordinary age, zero, leap birth, month-end and invalid dates',()=>{
 assert.deepEqual(calendarAge('2000-03-15','2026-04-20'),{years:26,months:1,days:5,totalDays:9532});
 assert.deepEqual(calendarAge('2026-01-01','2026-01-01'),{years:0,months:0,days:0,totalDays:0});
 assert.deepEqual(calendarAge('2000-02-29','2026-02-28'),{years:26,months:0,days:0,totalDays:9496});
 assert.deepEqual(calendarAge('2025-01-31','2025-02-28'),{years:0,months:1,days:0,totalDays:28});
 assert.deepEqual(calendarAge('0001-01-01','0001-01-02'),{years:0,months:0,days:1,totalDays:1});
 assert.deepEqual(calendarAge('2024-02-28','2024-03-01'),{years:0,months:0,days:2,totalDays:2});
 assert.throws(()=>calendarAge('2025-02-29','2026-01-01'),/valid calendar/);
 assert.throws(()=>calendarAge('2026-01-02','2026-01-01'),/must not be after/);
 assert.throws(()=>calendarAge('2026-13-01','2026-01-01'),/valid calendar/);
 assert.match(localCalendarToday(),/^\d{4}-\d{2}-\d{2}$/);
});
test('meta preview text remains literal, URL optional, unsupported schemes and credentials rejected',()=>{
 assert.deepEqual(previewMetadata('  <img src=x>  ',' test ', 'https://example.com/x'),{title:'<img src=x>',description:'test',url:'https://example.com/x',host:'example.com'});
 assert.equal(previewMetadata('Title','Description','').host,'No URL entered');
 for(const url of ['javascript:alert(1)','ftp://example.com','example.com','https://user:secret@example.com'])assert.throws(()=>previewMetadata('title','desc',url),/HTTP or HTTPS/);
 assert.throws(()=>previewMetadata('  ','title',''),/both/);
 assert.throws(()=>previewMetadata('t','  ','https://example.com'),/both/);
});
