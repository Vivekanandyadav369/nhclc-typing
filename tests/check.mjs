import assert from 'node:assert/strict';
import { state } from '../modules/state.js';
import { normalizeForMatch as key, parseTypedInput, extractWords } from '../modules/words.js';
import { alignWordSequences as align } from '../modules/alignment.js';

let count = 0;
function check(a,b,expected=true) {
  assert.equal(key(a) === key(b), expected, a+' vs '+b);
  assert.equal(align([a],[b]).correctCount, Number(expected), a+' vs '+b);
  count++;
}
state.language='hindi';
for (const letter of 'अआइईउऊऋॠऌॡएऐओऔऑऍकखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळक़ख़ग़ज़ड़ढ़फ़य़०१२३४५६७८९।॥') {
  check(letter,letter.normalize('NFD'));
}
for (const base of ['क','क्ष','ज्ञ','श्र','त्र','प्र','र्य','फ़','ड़']) {
  for (const vowel of ['','ा','ि','ी','ु','ू','ृ','ॄ','ॅ','े','ै','ॉ','ो','ौ','ॢ','ॣ']) {
    for (const nasal of ['','ँ','ं']) check(base+vowel+nasal,(base+vowel+nasal).normalize("NFD"));
  }
}
for(const dash of '-‐‑‒–—−﹘﹣－') check('दिन-रात','दिन'+dash+'रात',dash==='-');
for(const pair of [['माँ','मँा'],['हाँ','हाऀ'],['आँख','अाँख'],['किताब','कि﻿ताब'],
  ['क्षेत्र','क्‍षेत्र'],['श्रद्धा','श्‌रद्धा'],['फ़ैसला','फै़सला'],['कौन','काैन'],
  ['कॉलेज','काॅलेज'],['सोना','साेना'],['हिंदी','हंिदी'],['दुःख','दुःख']]) check(...pair,['किताब','क्षेत्र','श्रद्धा','दुःख'].includes(pair[0]));
for(const pair of [['हँस','हंस'],['माँ','मा'],['दिन','दीन'],['कुल','कूल'],['कला','किला'],
 ['फल','फ़ल'],['कल','कल्'],['कौ','को'],['कृ','क्रि'],['आना-जाना','आनाजाना'],['।','॥']]) check(...pair,false);
const target=extractWords('माँ दिन-रात हिंदी पढ़ती हैं।');
const typed='माँ दिन-रात\nहिंदी पढ़ती हैं।';
assert.equal(parseTypedInput(typed).partialWord,'हैं।');
assert.equal(align(target,parseTypedInput(typed,true).completedWords).correctCount,5);
assert.equal(align(target,extractWords('मा दिन-रात हिंदी पढ़ती हैं।')).correctCount,4);
assert.equal(align(target,extractWords('माँ दिन-रात हिंदी पढ़ती हैं।')).correctCount,5);
check('माँ','मॉं',false);
state.language='english';
check('day-night','day–night',false);
check('Hello','hello',false);
check("don't","don’t");
console.log(count+' comparison cases passed, plus parsing, correction and alignment checks.');
