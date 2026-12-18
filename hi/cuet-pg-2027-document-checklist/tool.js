const rules = {
 match: ['दसवीं की मार्कशीट पर अपना नाम और जन्मतिथि देखें। NTA के अनुसार फ़ॉर्म में वही विवरण भरें। अंतर हो तो आवेदन से पहले आधिकारिक सहायता लें।','NTA परीक्षा पेज','https://nta.gov.in/exams/cuet-pg/'],
 aadhaar: ['आधार में गलती दिखे तो UIDAI की अपडेट सलाह देखें।','UIDAI की मदद','https://uidai.gov.in/en/updating-data-on-aadhaar'],
 locker: ['DigiLocker इस्तेमाल कर रहे हैं तो अपने खाते की Re-KYC देखें। NTA अपना ही लॉगिन इस्तेमाल करने की सलाह देता है।','DigiLocker','https://www.digilocker.gov.in/'],
 category: ['अपनी श्रेणी के प्रमाणपत्र की जानकारी और वैधता जाँचें। अंतिम नियम NTA के 2027 बुलेटिन में देखें।','NTA परीक्षा पेज','https://nta.gov.in/exams/cuet-pg/'],
 disability: ['जहाँ लागू हो, UDID या दिव्यांगता प्रमाणपत्र की जानकारी और वैधता जाँचें।','आधिकारिक UDID पोर्टल','https://www.swavlambancard.gov.in/']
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
