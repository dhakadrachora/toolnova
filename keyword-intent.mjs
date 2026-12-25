// Search intent is mapped to existing, working tools; no fabricated rankings,
// ratings, search volume, hidden keyword blocks or new doorway pages.
const rows = [
// Source-backed current recruitment/entrance-document intent; verified autocomplete terms and relevant language variants.
["jee-main-2027-document-checklist","JEE Main 2027 document checklist","JEE Main 2027 Photo, Signature & Document Checklist | ToolNova","Prepare for JEE Main 2027 Session 2: scanned JPG photo 10–200 KB, signature 10–100 KB, PDF documents and separate live photo. Independent self-check.","jee main photo size 2027; jee main signature size in kb; JEE Main Session 2 photo and signature; JEE 2027 PDF document size","Forms"],
["hi/jee-main-2027-document-checklist","JEE Main 2027 फोटो सिग्नेचर चेकलिस्ट","JEE Main 2027 फोटो, सिग्नेचर और दस्तावेज़ चेकलिस्ट | ToolNova","JEE Main 2027 सत्र 2 के लिए फोटो 10–200 KB, सिग्नेचर 10–100 KB, PDF दस्तावेज़ और लाइव फोटो की तैयारी जाँचें।","JEE Main सत्र 2 दस्तावेज़; जेईई मेन फोटो साइज़; JEE Main सिग्नेचर कितने KB; जेईई मेन 2027 पीडीएफ","Forms"],
["nabard-grade-a-2026-photo-signature-checklist","NABARD Grade A 2026 photo signature size","NABARD Grade A 2026 Photo & Signature Checklist | ToolNova","NABARD Grade A 2026–27: check scanned photo 20–50 KB, signature 10–20 KB, thumb, declaration and separate live photo before 11 January 2027.","nabard grade a photo size; nabard grade a handwritten declaration 2026; nabard grade a thumb impression size; NABARD Grade A signature 10–20 KB","Forms"],
// Four genuine Hindi equivalents; exact observed India completions mixed with related wording.
["hi/compress-image-to-20kb","फोटो 20 KB तक करें","फोटो 20 KB तक करें ऑनलाइन | ToolNova","फोटो या सिग्नेचर को 20,000 बाइट तक JPG में कंप्रेस करें। असली और नई फ़ाइल का साइज़ व प्रीव्यू देखें। कोई अपलोड नहीं।","फोटो 20 kb jpg में कन्वर्ट; photo ko 20 kb mein kaise banaen; फोटो 20 केबी कैसे करें","Image"],
["hi/signature-resizer","सिग्नेचर का आकार ऑनलाइन बदलें","सिग्नेचर का आकार बदलें – पिक्सेल व KB | ToolNova","सिग्नेचर की चौड़ाई और ऊँचाई पिक्सेल में तय करें। वैकल्पिक अधिकतम KB सेट करके JPG डाउनलोड करें। कोई अपलोड नहीं।","सिग्नेचर साइज; signature resize hindi; सिग्नेचर पिक्सेल और केबी","Forms"],
["hi/jpg-to-pdf","फोटो से PDF कैसे बनाएं","JPG फोटो से PDF बनाएं – KB सीमा | ToolNova","तस्वीरों से PDF बनाएं और वैकल्पिक न्यूनतम व अधिकतम KB सीमा तय करें। हर फोटो अलग पन्ने पर, कोई फ़ाइल अपलोड नहीं।","jpg to pdf converter hindi; JPG से PDF बनाएं; फोटो की पीडीएफ; मार्कशीट की फोटो से PDF 100 से 300 KB","PDF"],
["hi/merge-pdf","PDF कैसे जोड़ें","PDF जोड़ें ऑनलाइन – कई PDF एक बनाएं | ToolNova","कई PDF फाइलें चुनें या खींचें, क्रम बदलें और एक PDF डाउनलोड करें। अधिकतम 20 फाइलें, हर फाइल 30 MiB तक।","pdf join kaise kare; merge pdf hindi; कई पीडीएफ एक करें","PDF"],
['json-to-csv','JSON to CSV converter','JSON to CSV Converter Online | ToolNova','Convert a flat JSON array into a CSV table in your browser. Validate input, review formula-like cells, and download UTF-8 CSV.','json array to csv; json csv download; convert flat json records; json spreadsheet converter','Text'],
['age-calculator','age calculator by date of birth','Age Calculator by Date of Birth | ToolNova','Calculate calendar years, months and days between two dates with a clear month-end convention and total elapsed days.','age calculator online; date of birth age; calculate age as of date; age in years months days; उम्र कैलकुलेटर','Planning'],
['meta-checker','meta title and description preview','Meta Title & Description Preview – Google & X | ToolNova','Preview illustrative Google and X text cards from a title, description and optional URL. No live metadata or indexing check.','meta checker; seo title preview; google snippet preview; social card text preview; meta description preview','Text'],
['base64-decoder','Base64 decoder online','Base64 Decoder Online (UTF-8 Text) | ToolNova','Decode standard Base64 to readable UTF-8 text in your browser. Copy the result; invalid or non-text input is rejected.','base64 decode string; decode base64 utf8; base64 to text','Text'],
['base64-encoder','Base64 encoder online','Base64 Encoder Online (UTF-8 Text) | ToolNova','Encode plain text and Unicode into standard Base64, then copy the result. Base64 is encoding, not encryption.','text to base64; encode base64 string; utf8 encoder','Text'],
['blur-image','blur image online','Blur Image Online – Adjustable Photo Blur | ToolNova','Blur an entire photo with an adjustable 0–20 filter. Preview the result and save a JPEG; not a targeted redaction tool.','photo blur; blur picture; blur filter','Image'],
['compress-image','image compressor online','Image Compressor Online – Reduce Photo Size | ToolNova','Reduce image file size in KB with a custom maximum or a photo preset. Preview the JPG and check the actual size before downloading.','image size reducer; reduce image size in kb; photo compressor; jpeg compressor; image mb to kb','Image'],
['compress-pdf','compress scanned PDF','Compress Scanned PDF Online – Set KB Limit | ToolNova','Rebuild an unsigned scan within an optional PDF byte range, when possible. Keep signed originals unchanged; verify readability.','pdf compressor; pdf size reducer; shrink scanned pdf; compress scanned pdf under 200 kb; unsigned aadhaar scan pdf size','PDF'],
['crop-image','crop image online','Crop Image Online – Change Aspect Ratio | ToolNova','Crop a picture from the center to a chosen aspect ratio, preview it, and download a JPG. Keep the original photograph.','photo crop; image cropper; crop picture aspect ratio','Image'],
['cuet-pg-2027-document-checklist','CUET PG 2027 document checklist','CUET PG 2027 Document Checklist & Readiness | ToolNova','Check CUET PG 2027 form document readiness, including Class 10 details, Aadhaar, DigiLocker and applicable certificates. No document upload.','cuet pg 2027 form documents; cuet pg registration documents required; document readiness','Forms'],
['flip-image','flip image online','Flip Image Online – Mirror a Photo | ToolNova','Mirror a photo horizontally or vertically, preview the flipped picture and download the JPG in your browser.','mirror image; flip photo horizontal vertical; reverse picture','Image'],
['grayscale-image','grayscale image converter','Grayscale Image Converter – Black and White | ToolNova','Convert a color photograph to grayscale with a browser-based filter. Preview its tones and save a separate JPG.','black and white photo converter; convert image to grayscale; monochrome photo','Image'],
['hi/compress-image-to-50kb','फोटो 50 KB कैसे करें','फोटो 50 KB कैसे करें? JPG कंप्रेसर | ToolNova','फोटो को 50,000 बाइट तक कम करें। असली और नई JPG का साइज़, पिक्सेल और प्रीव्यू देखें। फ़ाइल अपलोड नहीं होती।','photo ko 50 kb kaise kare; 50 kb photo hindi; फोटो का साइज 50 केबी','Image'],
['hi/cuet-pg-2027-document-checklist','CUET PG 2027 फॉर्म डॉक्यूमेंट','CUET PG 2027 फॉर्म डॉक्यूमेंट चेकलिस्ट हिंदी | ToolNova','CUET PG 2027 फॉर्म के लिए आधार, दसवीं की मार्कशीट, श्रेणी प्रमाणपत्र और DigiLocker की व्यक्तिगत चेकलिस्ट हिंदी में बनाएँ।','cuet pg 2027 documents hindi; cuet pg form kaise bhare documents; फॉर्म दस्तावेज़','Forms'],
['image-brightness','image brightness editor','Image Brightness Editor Online | ToolNova','Adjust the brightness of a dark or bright photo, check the preview and download your edited JPEG.','brighten image; lighten photo; photo brightness adjustment','Image'],
['image-contrast','image contrast editor','Image Contrast Editor – Adjust Photo Contrast | ToolNova','Adjust contrast to change how light and dark areas stand out. Preview the edited image and save a JPG copy.','increase image contrast; photo contrast adjust; contrast filter','Image'],
['image-converter','image converter online','Image Converter Online – JPG, PNG & WebP | ToolNova','Convert a supported image into JPG, PNG or WebP in your browser. Choose an output format, inspect the preview and download.','photo format converter; convert picture file type; image format change','Image'],
['invert-image','invert image colors','Invert Image Colors Online – Photo Negative | ToolNova','Invert the colors of an entire image to create a negative effect. Preview it and save a JPG without replacing the original.','negative image converter; invert photo; color inversion','Image'],
['jpg-to-pdf','JPG to PDF converter','JPG to PDF Converter – Optional KB Range | ToolNova','Combine images into a PDF in file order. Apply an optional KB range; download only if the finished file meets your limits.','image to pdf converter free; photos to pdf; multiple jpg to pdf; jpeg to pdf; marksheet photo to pdf 100 to 300 kb','PDF'],
['jpg-to-png','JPG to PNG converter','JPG to PNG Converter Online Free | ToolNova','Convert JPG or JPEG to PNG in your browser. Check the preview and download your converted file; lost JPG detail is not restored.','jpeg to png; convert jpg into png; jpg png online','Image'],
['json-formatter','JSON formatter online','JSON Formatter & Validator Online | ToolNova','Validate JSON syntax and format it for readability. Paste JSON, process and copy the result without converting large numbers to rounded values.','json pretty print; json beautifier; json validator','Text'],
['lowercase-text','lowercase text converter','Lowercase Text Converter Online | ToolNova','Convert uppercase or mixed-case letters to lowercase. Paste text, process it, then copy the result.','convert text to lowercase; lowercase letters; small letters converter','Text'],
['merge-pdf','merge PDF online','Merge PDF Online – Combine PDF Files | ToolNova','Combine PDF documents into one file. Arrange the selected PDFs in your preferred order before merging and downloading.','pdf merger; combine pdf documents; join pdf files','PDF'],
['pan-dsc-photo-signature-resizer','PAN DSC photo and signature resizer','PAN DSC Photo and Signature Resizer | ToolNova','Prepare genuine colour scans for Protean DSC new PAN Forms 93/94: verified 200 DPI JPEG density metadata, derived pixels, 20 KB photo and 10 KB signature caps.','pan dsc photo signature size; pan card photo signature resize; pan card photo signature resize tool; pan card photo signature resizer online; pan card photo signature resize nsdl; pan photo signature size; pan photo 20 kb; pan signature 10 kb; pan dsc form 93 94 image size','Forms'],
['tnpsc-photo-name-date-maker','TNPSC photo with name and date maker','TNPSC Photo With Name and Date Maker | ToolNova','Create a 130 × 170 TNPSC photo with your exact name and actual studio photo date; check the JPEG byte size against Notification 14/2026.','tnpsc photo with name and date; tnpsc photo name date; tnpsc photo with name and date online; tnpsc photo editor with name and date online; tnpsc photo resizer with name and date; tnpsc photo name and date online free; tnpsc exam photo name and date; tnpsc photo size 130x170; passport photo with name and date maker; tnpsc photograph.jpg','Forms'],
['passport-photo-maker','passport photo maker online','Passport Photo Maker – 35 × 45 mm | ToolNova','Create a centered 413 × 531 pixel layout for a 35 × 45 mm passport photo at 300 DPI. Verify official photo rules before submitting.','passport size photo maker; 35x45 mm photo; passport photo dimensions','Image'],
['pdf-to-jpg','PDF to JPG converter','PDF to JPG Converter – Page or ZIP | ToolNova','Convert a PDF page to a JPEG or export all pages as a ZIP of images. Preview the result and keep the original PDF.','pdf to image; pdf page to jpg; pdf to jpeg converter','PDF'],
['png-to-webp','PNG to WebP converter','PNG to WebP Converter Online Free | ToolNova','Convert PNG graphics to WebP, preview the output and compare file sizes. Preserve transparency where supported by your browser.','convert png to webp; png webp online; webp image converter','Image'],
['upi-qr-generator','UPI QR code generator','UPI QR Code Generator with Optional Amount | ToolNova','Create a UPI-format QR PNG with a recipient ID, label and optional amount. Check the decoded details; this independent tool does not send or verify payments.','upi format qr maker; upi id to qr image; generate upi qr png','Text'],
['writer-helper','local writing helper','Local Writing Helper – Templates and Summary | ToolNova','Try local caption templates, Hinglish word hints, phrase simplification and extractive summaries. No AI model, account, detector or external text upload.','caption templates; Hinglish word hints; plain language rewrite; extractive summary','Text'],
['qr-code-generator','QR code generator online','QR Code Generator – Link or Text to QR | ToolNova','Create a QR code from a website link or short text and download the PNG. Test the saved code with a scanner before sharing.','free qr code generator; url to qr code; text to qr code; qr png','Text'],
['remove-duplicate-lines','remove duplicate lines','Remove Duplicate Lines from Text Online | ToolNova','Remove repeated lines while retaining the first occurrence in their original order. Paste text, process, and copy the result.','duplicate line remover; deduplicate text lines; remove repeated lines','Text'],
['remove-extra-spaces','remove extra spaces','Remove Extra Spaces from Text Online | ToolNova','Trim and normalize whitespace in copied text. Consecutive spaces and other whitespace are collapsed; keep original formatting if needed.','whitespace remover; remove double spaces; trim text','Text'],
['remove-image-metadata','remove image metadata','Remove Image Metadata – EXIF Remover | ToolNova','Re-encode a supported photo as a new JPG without its original EXIF metadata. Check the export before sharing sensitive photographs.','exif remover; remove photo metadata; remove location metadata from photo','Image'],
['resize-image','resize image online','Resize Image Online – Custom Pixel Dimensions | ToolNova','Resize a photo to a custom width and height in pixels. Keep the aspect ratio if needed, preview it and download the JPG.','image resizer; picture resize online; image pixel converter; change image dimensions','Image'],
['resume-builder','resume builder online','Free Resume Builder – Student & Fresher CV | ToolNova','Create a simple resume with education, skills and experience. Preview it and use your browser’s print dialog to save a PDF.','student resume maker; fresher resume builder; cv maker free; resume pdf','Forms'],
['reverse-text','reverse text online','Reverse Text Online – Backwards Text Tool | ToolNova','Reverse text with Unicode-aware character handling. Paste a sample, process, and copy your backwards text.','text reverser; reverse string; backwards text','Text'],
['rotate-image','rotate image online','Rotate Image Online – 90°, 180° or 270° | ToolNova','Rotate a photo by 90, 180 or 270 degrees. Check the orientation in the preview and download a separate JPG.','photo rotation; rotate picture; turn image','Image'],
['rotate-pdf','rotate PDF online','Rotate PDF Online – Change Page Orientation | ToolNova','Rotate every page in a PDF by the selected angle. Download the rotated copy and check the page orientation.','pdf rotator; rotate pdf pages; fix pdf orientation','PDF'],
['sepia-image','sepia photo filter','Sepia Photo Filter Online | ToolNova','Apply a warm sepia effect to a color photograph. Inspect the result and save a separate JPEG of your edited picture.','sepia image converter; vintage photo filter; sepia picture','Image'],
['signature-resizer','signature resizer online','Signature Resizer Online – Pixels & KB | ToolNova','Resize a signature to custom pixels such as 140 × 60 and set an optional JPG size cap. Check your form’s current rules and readability.','signature size converter; signature resize in kb; signature 140x60; 10kb to 20kb signature size','Image'],
['sort-lines','sort lines alphabetically','Sort Lines Alphabetically Online | ToolNova','Sort the lines of pasted text alphabetically and copy the result. Useful for lists, names and other line-separated text.','alphabetical text sorter; sort lines online; sort list alphabetically','Text'],
['split-pdf','split PDF online','Split PDF Online – Extract Selected Pages | ToolNova','Extract selected PDF page numbers or page ranges into a new PDF. Enter a range such as 1,3-5, process and download.','extract pdf pages; pdf splitter; separate pdf pages','PDF'],
['title-case','title case converter','Title Case Converter – Capitalize Words | ToolNova','Capitalize the first letter of each word in pasted text. This is simple word capitalization rather than editorial title-style rules.','capitalize text; capitalize first letter of each word; title case online','Text'],
['uppercase-text','uppercase text converter','Uppercase Text Converter Online | ToolNova','Convert lowercase or mixed-case text to uppercase letters. Process and copy the result without changing the original input.','capital letters converter; convert text to uppercase; all caps','Text'],
['url-decoder','URL decoder online','URL Decoder Online – Decode URL Components | ToolNova','Decode percent-encoded text in a URL component. Paste the encoded text to read the decoded output; invalid encoding is rejected.','percent decode; decode url string; uri decoder','Text'],
['url-encoder','URL encoder online','URL Encoder Online – Encode URL Components | ToolNova','Encode a text value as a URL component using percent encoding. Copy it for a query parameter or other encoded URL value.','percent encoding; encode url string; uri component encoder','Text'],
['webp-to-jpg','WebP to JPG converter','WebP to JPG Converter Online Free | ToolNova','Convert WebP to a JPEG for a website, app or form accepting JPG. Preview the image before downloading; JPG does not support transparency.','webp to jpeg; convert webp to jpg; webp jpg online','Image'],
['solid-background-remover','solid background remover','Solid Color Background Remover – Transparent PNG | ToolNova','Remove an edge-connected plain colour from JPG, PNG or WebP locally. Preview and download a transparent PNG. Not an AI cutout tool.','remove solid color background; transparent PNG maker; plain background remover','Image'],
['typing-speed-test','Hindi English typing speed test','Hindi and English Typing Speed Test | ToolNova','Practise Hindi or English typing with 30, 60 or 120 second timers, Unicode-aware estimated WPM and final-text accuracy.','Hindi typing practice; English typing speed; typing accuracy test; हिंदी टाइपिंग','Text'],
['word-counter','word counter online','Word Counter Online – Words & Characters | ToolNova','Count words, characters and estimated reading time as you type or paste text. Clear the field to start a new count.','word count tool; character counter; reading time calculator','Text']
];

const map = new Map(rows.map(([route,keyword,title,description,variants,category])=>[route,{keyword,title,description,variants,category}]));
const kbNotes={
 10:'Useful for a small JPG attachment or signature with a strict upload ceiling.',
 15:'Useful when a form sets a 15 KB maximum for a small photo or scan.',
 20:'For photo or signature uploads that specify a 20 KB maximum, check any minimum too.',
 25:'Fit a small document image within a 25 KB size ceiling and inspect fine text.',
 30:'Reduce photo file size for a form with a 30 KB upload limit.',
 40:'Prepare a 40 KB or smaller JPG for uploads with a strict size limit.',
 50:'Use this preset when a photo must be under 50,000 bytes.',
 60:'Make a smaller JPG for a form with a 60 KB maximum.',
 75:'Keep a readable image under a 75 KB upload limit.',
 100:'Reduce a photo to a 100 KB maximum and check any minimum required.',
 150:'Reduce a JPG or PNG to a JPEG within a 150 KB upload cap.',
 200:'Convert a photo to JPEG within a 200 KB file limit.',
 300:'Check a 100–300 KB range or set a 300 KB maximum and inspect the exact bytes.',
 500:'Make a JPEG of up to 500,000 bytes for a larger attachment.'
};
// Relevant exact Google India autocomplete completions observed 25 Dec 2026.
// These improve on-site search aliases; they are not search-volume estimates.
const observedKb={10:'10 kb photo size converter',15:'compress image to 15 kb jpg',20:'compress image to 20 kb jpg',25:'compress photo to 25 kb',30:'compress image to 30 kb jpg',40:'compress image to 40 kb jpg',50:'50 kb photo size converter',60:'compress photo to 60 kb',75:'compress photo to 75 kb',100:'compress image to 100 kb jpg',150:'compress image to 150 kb jpg',200:'compress image to 200 kb jpg',500:'compress image to 500 kb jpg'};
for(const [raw,note] of Object.entries(kbNotes)){
 const kb=Number(raw),route='compress-image-to-'+kb+'kb';
 const variations='compress jpg to '+kb+'kb; '+kb+' kb photo size jpg; photo compress '+kb+' kb; '+kb+'kb image converter; reduce image size to '+kb+'kb'+(observedKb[kb]?'; '+observedKb[kb]:'');
 map.set(route,{keyword:'compress image to '+kb+' KB',title:'Compress Image to '+kb+' KB Online | ToolNova',description:note+' Preview the compressed image and download a JPG. Check the exact file size.',variants:variations,category:'Image'});
}
map.set('compress-image-to-300kb',{keyword:'compress JPG to 300 KB',title:'Compress JPG to 300 KB Online Free | ToolNova',description:'Compress JPG or PNG to 300 KB free. Set a maximum or check a 100–300 KB range, preview the JPEG and confirm the actual file size before download.',variants:'compress image to 300kb; 300 kb jpg converter; compress upto 300kb; 100 to 300kb jpg converter; reduce image size to 300kb; jpg size reducer 300 kb',category:'Image'});
map.get('compress-image-to-20kb').variants+='; photo ko 10 se 20 kb kaise banaye; 20 kb photo kaise banaye online; resize image to 20kb jpg; 10kb to 20kb photo size';
map.get('compress-image-to-50kb').variants+='; resize image to 50kb; 50kb photo size jpg';
map.get('compress-image-to-100kb').variants+='; photo convert into 100 kb; image size reducer 100 kb';
map.get('compress-image-to-200kb').variants+='; compress jpeg to 200kb online free; 200 kb photo size jpg';
const pixelNotes={
 '100x100':'Make a small square 100 × 100 pixel image.',
 '150x150':'Prepare a square 150 × 150 picture for a form or profile.',
 '200x200':'Prepare a 200 × 200 pixel square photo or thumbnail.',
 '300x300':'Resize a photo to exactly 300 × 300 pixels with an optional JPG file-size cap.',
 '600x600':'Make a 600 × 600 square picture for an upload requiring those dimensions.',
 '1080x1080':'Resize a square image to 1080 × 1080 pixels for a square post.',
 '1080x1920':'Prepare a portrait 1080 × 1920 image for a 9:16 story or vertical display.',
 '1200x628':'Prepare a 1200 × 628 pixel landscape image for a link preview.'
};
for(const [size,note] of Object.entries(pixelNotes)){
 const pretty=size.replace('x',' × ');
 map.set('resize-image-'+size,{keyword:size+' photo resizer',title:size+' Photo Resizer Online | ToolNova',description:note+' Choose crop, fit or stretch and download the JPG.',variants:size+' image converter; '+size+' pixel image resizer; resize image '+size+'; picture resize '+size+(size==='300x300'?'':'; '+(size==='1200x628'?'image resizer 1200x628':size+' image resizer')),category:'Image'});
}
map.get('resize-image-300x300').title='300x300 Photo Resizer Online Free | ToolNova';
map.get('resize-image-300x300').variants+='; 300*300 photo resize; picture resize 300*300; 300 x 300 pixel image converter; 300x300 image resizer; resize 300x300';
map.get('resize-image-1200x628').title='1200x628 Image Resizer for Link Previews | ToolNova';
map.get('resize-image-1200x628').variants+='; open graph image size; link preview image resizer';
map.get('resize-image-1080x1920').variants+='; 9:16 image resizer; vertical story size';
map.get('resize-image-1080x1080').variants+='; square post image size';

map.set('solar-subsidy-estimator',{keyword:'PM Surya Ghar solar subsidy calculator',title:'PM Surya Ghar Solar Subsidy Estimator | ToolNova',description:'Estimate reference rooftop solar CFA, remaining quote and illustrative energy savings from your inputs. Check official MNRE eligibility.',variants:'solar subsidy estimator; pm surya ghar cfa calculator; rooftop solar payback; home solar cost',category:'Planning'});
map.set('sip-calculator',{keyword:'SIP calculator',title:'SIP Calculator – Illustrative Monthly Investments | ToolNova',description:'Model monthly contributions at a hypothetical annual rate, including zero and negative returns. Educational illustration, not investment advice.',variants:'systematic investment calculator; monthly SIP estimate; sip return calculator',category:'Planning'});


// Additional relevant exact completions from Google India autocomplete, plus
// named Search Console queries for the two existing 300-size pages (Nov 26–Dec 23).
// Unverified related phrases remain separate above; no branded competitor,
// unsupported size, AI, unrelated payment/eligibility or volume claims.
const observedAliases = {
 "json-to-csv": [
  "json to csv file converter",
  "json to csv excel"
 ],
 "age-calculator": [
  "age calculator by dob online",
  "age calculator for govt exams"
 ],
 "meta-checker": [
  "meta title and description preview tool",
  "title tag and meta description preview",
  "google search snippet preview"
 ],
 "solid-background-remover": [
  "solid color background remover"
 ],
 "typing-speed-test": [
  "hindi english typing test",
  "typing speed test hindi online",
  "typing speed test hindi & english"
 ],
 "solar-subsidy-estimator": [
  "solar rooftop subsidy calculator"
 ],
 "sip-calculator": [
  "sip calculator monthly investment"
 ],
 "upi-qr-generator": [
  "upi qr code generator with amount",
  "upi qr code generator without amount"
 ],
 "compress-image-to-300kb": [
  "300 kb picture size",
  "photo 300kb jpg",
  "compress photo 300kb"
 ],
 "resize-image-300x300": [
  "photo resizer 300x300",
  "300x300 photo resize online",
  "300x300 image converter 100 kb"
 ],
 "signature-resizer": [
  "signature resize 10 to 20 kb",
  "signature resize width and height in px"
 ],
 "cuet-pg-2027-document-checklist": [
  "cuet pg 2027 documents required"
 ],
 "hi/compress-image-to-50kb": [
  "photo ko 50 kb mein kaise karen",
  "photo ko 50 kb se kam kaise kare"
 ],
 "compress-pdf": [
  "compress scanned pdf file size",
  "compress scanned pdf online"
 ],
 "resize-image": [
  "resize image to exact pixels online"
 ],
 "remove-image-metadata": [
  "remove image metadata online"
 ],
 "resume-builder": [
  "resume maker fresher pdf",
  "resume builder for freshers with no experience"
 ],
 "flip-image": [
  "flip image online horizontal"
 ],
 "image-brightness": [
  "photo brightness editor"
 ],
 "lowercase-text": [
  "lowercase letters converter"
 ],
 "uppercase-text": [
  "caps text converter"
 ]
};
for(const [route,phrases] of Object.entries(observedAliases)){
 const item=map.get(route);
 const present=new Set([item.keyword,...item.variants.split(';')].map(x=>x.trim().toLowerCase()));
 const additions=phrases.filter(x=>!present.has(x.toLowerCase()));
 if(additions.length)item.variants+='; '+additions.join('; ');
}

export const keywordIntent=map;
const escape=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export function applyKeywordIntent(html,route){
 const item=map.get(route);
 if(!item)return html;
 if(item.title.length>65||item.description.length>165)throw Error('Metadata length: '+route+' '+item.title.length+' '+item.description.length);
 html=html.replace(/<title>[\s\S]*?<\/title>/i,'<title>'+escape(item.title)+'</title>').replace(/<meta name="description" content="[^"]*">/i,'<meta name="description" content="'+escape(item.description)+'">');
 // Enrich genuinely short introductions, while preserving detailed page-specific
 // instructions, official notices and existing high-value search landing copy.
 if(!route.startsWith('hi/')&&!route.includes('cuet-pg')){
  html=html.replace(/(<\/h1>\s*<p class="muted">)([^<]*)(<\/p>)/i,(whole,start,body,end)=>body.trim().split(/\s+/).length<19?start+escape(item.description)+end:whole);
 }
 return html;
}
export function searchIntentDirectory(html,available){
 const entries=[...map].filter(([route])=>available.has(route));
 const links=entries.map(([route,item])=>'<a class="intent-result" data-category="'+escape(item.category)+'" data-keywords="'+escape(item.keyword+'; '+item.variants)+'" href="/'+route+'/">'+escape(item.title.replace(/\s*\| ToolNova$/,''))+'</a>').join('');
 const searchable=html.replace('</form>','</form><section id="intent-results" class="panel hidden" hidden aria-label="Matching tools"><h2 id="intent-results-heading">Matching tools and size presets</h2><div class="directory-links">'+links+'</div></section>');
 const extraRoutes=['upi-qr-generator','writer-helper'].filter(route=>available.has(route)&&!html.includes('href="/'+route+'/"'));
 const visible=extraRoutes.map(route=>'<li><a href="/'+route+'/">'+escape(map.get(route).title.replace(/\s*\| ToolNova$/,''))+'</a></li>').join('');
 return visible?searchable.replace('</main>','<section class="panel"><h2>More local browser utilities</h2><ul>'+visible+'</ul></section></main>'):searchable;
}

