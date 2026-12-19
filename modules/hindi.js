// Match committed Unicode, never emulate the Windows IME or repair spelling.
// Keep hyphens, dashes, nasal marks and vowel order distinct.
export function cleanHindi(text) {
  return text.replace(/[\u200B-\u200F\u2060\uFEFF]/gu,'');
}
export function hindiKey(text) {
  return cleanHindi(text).normalize('NFC');
}
export function hindiHint(target,typed) {
  const a=hindiKey(target), b=hindiKey(typed);
  if(a===b)return '';
  if(a.includes('ाँ')&&b.includes('ॉं'))return 'ा + ँ चाहिए। आपने ॉ + ं लिखा है। मा के बाद Shift+W से मॉ बन सकता है।';
  if(a.includes('ँ')&&!b.includes('ँ'))return 'चंद्रबिंदु ँ (U+0901) जाँचें। अनुस्वार ं अलग है।';
  if(a.includes('-')&&!b.includes('-'))return 'हाइफ़न के लिए Shift+5 दबाएँ।';
  if(a.includes('़')&&!b.includes('़'))return 'नुक्ता जाँचें। Esc के नीचे वाली key दबाएँ।';
  const i=[...a].findIndex((c,j)=>c!==[...b][j]);
  const show=c=>c?'U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0'):'समाप्त';
  const j=i<0?[...a].length:i;
  return 'पहला अंतर • लक्ष्य '+show([...a][j])+' / आपकी टाइपिंग '+show([...b][j]);
}
