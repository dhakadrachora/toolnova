const rules = {
 match: ['दसवीं की मार्कशीट पर अपना नाम और जन्मतिथि देखें। NTA के अनुसार फ़ॉर्म में वही विवरण भरें। अंतर हो तो आवेदन से पहले आधिकारिक सहायता लें।','NTA परीक्षा पेज','https://nta.gov.in/exams/cuet-pg/'],
 aadhaar: ['आधार में गलती दिखे तो UIDAI की अपडेट सलाह देखें।','UIDAI की मदद','https://uidai.gov.in/en/updating-data-on-aadhaar'],
 locker: ['NTA FAQ 7 के अनुसार पंजीकरण से पहले अपने DigiLocker की Re-KYC पूरी करें; गैर-भारतीय/OCI या बिना आधार वाले NRI का लागू पासपोर्ट विकल्प आधिकारिक FAQ से जाँचें।','DigiLocker','https://www.digilocker.gov.in/'],
 category: ['अपनी श्रेणी के प्रमाणपत्र की जानकारी और वैधता जाँचें। अंतिम नियम NTA के 2027 बुलेटिन में देखें।','NTA परीक्षा पेज','https://nta.gov.in/exams/cuet-pg/'],
 disability: ['जहाँ लागू हो, UDID/दिव्यांगता और लिखने में कठिनाई के जरूरी प्रमाणपत्र की वैधता और साफ 50–300 KB PDF जाँचें।','आधिकारिक UDID पोर्टल','https://www.swavlambancard.gov.in/'],
 livephoto: ['आधिकारिक आवेदन में कैमरा/वेबकैम या रजिस्टर्ड मोबाइल का QR विकल्प तैयार रखें। अलग स्कैन फोटो लाइव फोटो का विकल्प नहीं है।','NTA परीक्षा पेज','https://nta.gov.in/exams/cuet-pg/'],
 scannedphoto: ['सफेद पृष्ठभूमि, कान सहित लगभग 80% चेहरा, बिना मास्क वाली अपनी साफ रंगीन स्कैन फोटो JPG/JPEG में 10–200 KB जाँचें। फ़ाइल बड़ी हो तो जरूरत के अनुसार घटाएँ, न्यूनतम सीमा और स्पष्टता भी जाँचें।','200 KB फोटो कंप्रेसर','/compress-image-to-200kb/'],
 signature: ['अपने साफ स्कैन सिग्नेचर को JPG/JPEG में 10–50 KB जाँचें। बड़ी फ़ाइल घटाएँ और वास्तविक न्यूनतम सीमा व स्ट्रोक साफ देखें।','हिंदी 50 KB कंप्रेसर','/hi/compress-image-to-50kb/']
};
function pending(answers) {
 return Object.keys(rules).filter(key => answers[key] !== 'ok' && answers[key] !== 'na').map(key => rules[key]);
}
if (typeof document !== 'undefined') {
 const f = document.getElementById('quiz'), result = document.getElementById('result'), list = document.getElementById('next'), status = document.getElementById('status');
 f.addEventListener('submit', ev => {
  ev.preventDefault();
  const items = pending(Object.fromEntries(Object.keys(rules).map(key => [key, document.getElementById(key).value])));
  list.replaceChildren();
  list.hidden = !items.length;
  status.textContent = items.length ? items.length === 1 ? 'अभी 1 चीज़ जाँचनी है' : 'अभी ' + items.length + ' चीज़ें जाँचनी हैं' : 'तुम्हारी स्व-जाँच पूरी';
  for (const [instruction, label, href] of items) {
   const li = document.createElement('li'), a = document.createElement('a');
   a.href = href; a.textContent = label;
   li.append(instruction + ' ', a); list.append(li);
  }
  result.hidden = false;
  result.focus();
 });
 f.addEventListener('reset', () => { result.hidden = true; list.replaceChildren(); });
}
if (typeof module !== 'undefined') module.exports = {pending};
