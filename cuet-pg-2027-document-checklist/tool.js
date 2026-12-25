const rules = {
 match: ['Check your name and date of birth on your Class 10 certificate or marksheet. Use those details on the application. If another document differs, consult NTA before submitting.', 'NTA CUET PG notices','https://nta.gov.in/exams/cuet-pg/'],
 aadhaar: ['If your Aadhaar details are wrong or outdated, check UIDAI’s official update guidance.', 'UIDAI update guidance','https://uidai.gov.in/en/updating-data-on-aadhaar'],
 locker: ['Complete DigiLocker Re-KYC before registration under NTA FAQ question 7; check the official passport-based alternative for eligible non-Indian/OCI applicants or NRIs without Aadhaar.', 'DigiLocker','https://www.digilocker.gov.in/'],
 category: ['Check the details and validity of your applicable category certificate. Follow the latest NTA bulletin for final requirements.', 'NTA CUET PG notices','https://nta.gov.in/exams/cuet-pg/'],
 disability: ['If applicable, check the validity of your disability/UDID and writing-limitation certificates and each readable 50–300 KB PDF.', 'Official UDID portal','https://www.swavlambancard.gov.in/'],
 livephoto: ['Get your camera/webcam or the official registered-mobile QR option ready for live capture in the NTA form. A separate scanned photo cannot replace live capture.', 'NTA CUET PG notices','https://nta.gov.in/exams/cuet-pg/'],
 scannedphoto: ['Check your own recent scanned colour passport photo, white background, about 80% face visible including ears and no mask, readable JPG/JPEG 10–200 KB. If oversized, compress and check the minimum and clarity too.', '200 KB photo compressor','/compress-image-to-200kb/'],
 signature: ['Check your own readable scanned signature in JPG/JPEG, 10–50 KB. If oversized, compress and verify the actual minimum and legibility.', '50 KB JPG compressor','/compress-image-to-50kb/']
};
function pending(answers) {
  return Object.keys(rules).filter(k => !['ok', 'na'].includes(answers[k])).map(k => rules[k]);
}
if (typeof document !== 'undefined') {
  const f = document.getElementById('quiz'), result = document.getElementById('result'), list = document.getElementById('next'), status = document.getElementById('status');
  f.addEventListener('submit', ev => {
    ev.preventDefault();
    const items = pending(Object.fromEntries(Object.keys(rules).map(k => [k, document.getElementById(k).value])));
    list.replaceChildren(); list.hidden = !items.length;
    status.textContent = items.length ? items.length + (items.length === 1 ? ' item to check' : ' items to check') : 'Your self-check is complete';
    for (const [instruction,label,href] of items) {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = href; a.textContent = label; li.append(instruction + ' ',a); list.append(li);
    }
    result.hidden = false; result.focus();
  });
  f.addEventListener('reset', () => { result.hidden = true; list.replaceChildren(); });
}
if (typeof module !== 'undefined') module.exports = {pending};
