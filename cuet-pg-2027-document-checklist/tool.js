const rules = {
 match: ['Check your name and date of birth on your Class 10 certificate or marksheet. Use those details on the application. If another document differs, consult NTA before submitting.', 'NTA CUET PG notices','https://nta.gov.in/exams/cuet-pg/'],
 aadhaar: ['If your Aadhaar details are wrong or outdated, check UIDAI’s official update guidance.', 'UIDAI update guidance','https://uidai.gov.in/en/updating-data-on-aadhaar'],
 locker: ['If you are using DigiLocker, check Re-KYC on your own account. Use your own credentials for the official application.', 'DigiLocker','https://www.digilocker.gov.in/'],
 category: ['Check the details and validity of your applicable category certificate. Follow the latest NTA bulletin for final requirements.', 'NTA CUET PG notices','https://nta.gov.in/exams/cuet-pg/'],
 disability: ['If applicable, check the details and validity of your UDID or disability certificate.', 'Official UDID portal','https://www.swavlambancard.gov.in/']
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
