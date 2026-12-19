import { state } from './state.js';

import { cleanHindi, hindiKey } from './hindi.js';

export function parseTypedInput(typedValue, includeAll = false) {
  const normalized = cleanWordBoundaries(typedValue).replace(/\r\n/g, '\n');
  const endsWithWhitespace = /\s$/.test(normalized);
  const rawTokens = normalized
    .trim()
    .split(/\s+/)
    .map(normalizeDisplayToken)
    .filter(Boolean);

  if (rawTokens.length === 0) {
    return { completedWords: [], partialWord: '' };
  }

  if (includeAll || endsWithWhitespace) {
    return { completedWords: rawTokens, partialWord: '' };
  }

  const partialWord = rawTokens.pop();
  return { completedWords: rawTokens, partialWord };
}

export function extractWords(text) {
  return cleanWordBoundaries(text)
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\s+/)
    .map(normalizeDisplayToken)
    .filter(Boolean);
}

export function cleanWordBoundaries(text) {
  // A BOM inside a Hindi word is invisible but JavaScript treats it as whitespace.
  return state.language === 'english' ? text : cleanHindi(text);
}

export function normalizeDisplayToken(token) {
  return String(token || '')
    .normalize('NFC')
    .replace(/[\u200B\uFEFF]/g, '')
    .trim();
}

export function normalizeForMatch(token) {
  if (state.language !== 'english') return hindiKey(normalizeDisplayToken(token));
  return normalizeDisplayToken(token)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, ' ');
}
