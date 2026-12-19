import { state } from './state.js';
import { normalizeForMatch } from './words.js';

export function alignWordSequences(origWords, typedWords) {
  const m = typedWords.length;
  if (m === 0) {
    return {
      origStatus: [],
      typedStatus: [],
      correctCount: 0,
      incorrectCount: 0,
      skippedCount: 0,
      extraCount: 0,
      nextOrigIndex: 0
    };
  }

  // An exact common prefix is already aligned. Keep it stable on repeated words
  // and avoid building a matrix for a correctly typed passage.
  let prefix = 0;
  while (prefix < m && prefix < origWords.length &&
    normalizeForMatch(origWords[prefix]) === normalizeForMatch(typedWords[prefix])) {
    prefix++;
  }
  if (prefix > 0) {
    const tail = alignWordSequences(origWords.slice(prefix), typedWords.slice(prefix));
    const correct = Array(prefix).fill('correct');
    return {
      ...tail, origStatus: correct.concat(tail.origStatus),
      typedStatus: correct.concat(tail.typedStatus),
      correctCount: prefix + tail.correctCount, nextOrigIndex: prefix + tail.nextOrigIndex
    };
  }

  const MATCH = 10;
  const MISMATCH = -5;
  const GAP = -6;

  // Beyond this bound even m matches plus the necessary skips score worse
  // than m substitutions. Shorter originals are searched in full.
  const n = Math.min(origWords.length, m + Math.floor(m * (MATCH - MISMATCH) / -GAP));
  const origNorm = origWords.slice(0, n).map(normalizeForMatch);
  const typedNorm = typedWords.map(normalizeForMatch);
  const cols = m + 1;
  let previous = new Int32Array(cols);
  let current = new Int32Array(cols);
  const dir = new Uint8Array((n + 1) * cols);

  for (let j = 1; j <= m; j++) {
    previous[j] = j * GAP;
    dir[j] = 3;
  }

  let bestI = 0;
  let bestScore = previous[m];
  for (let i = 1; i <= n; i++) {
    const oWord = origNorm[i - 1];
    const rowOffset = i * cols;
    current[0] = i * GAP;
    dir[rowOffset] = 2;

    for (let j = 1; j <= m; j++) {
      const isMatch = oWord === typedNorm[j - 1];
      const diagScore = previous[j - 1] + (isMatch ? MATCH : MISMATCH);
      const upScore = previous[j] + GAP;
      const leftScore = current[j - 1] + GAP;

      if (diagScore >= upScore && diagScore >= leftScore) {
        current[j] = diagScore;
        dir[rowOffset + j] = 1;
      } else if (upScore >= leftScore) {
        current[j] = upScore;
        dir[rowOffset + j] = 2;
      } else {
        current[j] = leftScore;
        dir[rowOffset + j] = 3;
      }
    }
    if (current[m] > bestScore) {
      bestScore = current[m];
      bestI = i;
    }
    [previous, current] = [current, previous];
  }

  const origStatus = new Array(bestI).fill('skipped');
  const typedStatus = new Array(m).fill('extra');

  let i = bestI;
  let j = m;
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;
  let extraCount = 0;

  while (i > 0 || j > 0) {
    const move = dir[i * cols + j];
    if (i > 0 && j > 0 && move === 1) {
      if (origNorm[i - 1] === typedNorm[j - 1]) {
        origStatus[i - 1] = 'correct';
        typedStatus[j - 1] = 'correct';
        correctCount += 1;
      } else {
        origStatus[i - 1] = 'incorrect';
        typedStatus[j - 1] = 'incorrect';
        incorrectCount += 1;
      }
      i -= 1;
      j -= 1;
    } else if (i > 0 && (j === 0 || move === 2)) {
      origStatus[i - 1] = 'skipped';
      skippedCount += 1;
      i -= 1;
    } else {
      typedStatus[j - 1] = 'extra';
      extraCount += 1;
      j -= 1;
    }
  }

  return {
    origStatus,
    typedStatus,
    correctCount,
    incorrectCount,
    skippedCount,
    extraCount,
    nextOrigIndex: bestI
  };
}

export function alignCurrentInput() {
  return alignWordSequences(state.originalWords, state.typedWords);
}
