import { DOM } from './dom.js';
import { state } from './state.js';
import { getRemainingSeconds, getElapsedSeconds } from './clock.js';
import { formatTime } from './utils.js';

export function calculateMetrics(alignment = state.lastAlignment, elapsedOverride = null) {
  const totalTypedWords = state.typedWords.length;
  const originalWordCount = state.originalWords.length;
  const correctWordCount = alignment ? alignment.correctCount : 0;
  const incorrectWords = alignment ? alignment.incorrectCount : 0;
  const skippedWords = alignment ? alignment.skippedCount : 0;
  const extraWords = alignment ? alignment.extraCount : 0;

  const elapsed = elapsedOverride != null ? Math.max(1, elapsedOverride) : Math.max(1, getElapsedSeconds());
  const minutes = elapsed / 60;
  const wpm = totalTypedWords > 0 ? Math.round(correctWordCount / minutes) : 0;
  const grossWpm = totalTypedWords > 0 ? Math.round(totalTypedWords / minutes) : 0;

  const denominator = Math.max(totalTypedWords, correctWordCount + incorrectWords + skippedWords + extraWords);
  const accuracy = denominator > 0 ? Math.round((correctWordCount / denominator) * 100) : (state.isFinished ? 0 : 100);
  const marks = Math.round(Math.min(100, accuracy * 0.7 + (Math.min(wpm, 80) / 80) * 30));
  const completionRate =
    originalWordCount > 0
      ? Math.min(100, Math.round(((alignment ? alignment.nextOrigIndex : 0) / originalWordCount) * 100))
      : 0;

  const grade =
    marks >= 90 ? 'A+' : marks >= 80 ? 'A' : marks >= 70 ? 'B' : marks >= 60 ? 'C' : 'F';

  return {
    totalTypedWords,
    correctWordCount,
    incorrectWords,
    skippedWords,
    extraWords,
    elapsed,
    wpm,
    grossWpm,
    accuracy,
    marks,
    grade,
    completionRate
  };
}

export function updateStats(alignment = state.lastAlignment) {
  if (state.student.mode === 'test') {
    DOM.timerDisplay.textContent = formatTime(getRemainingSeconds());
    DOM.wpmDisplay.textContent = '0 WPM';
    DOM.accuracyDisplay.textContent = '100%';
    DOM.progressDisplay.textContent = '0%';
    DOM.progressFill.style.width = '0%';
    return;
  }

  const metrics = calculateMetrics(alignment);
  DOM.wpmDisplay.textContent = `${metrics.wpm} WPM`;
  DOM.accuracyDisplay.textContent = `${metrics.accuracy}%`;
  DOM.progressDisplay.textContent = `${metrics.completionRate}%`;
  DOM.progressFill.style.width = `${metrics.completionRate}%`;
}
