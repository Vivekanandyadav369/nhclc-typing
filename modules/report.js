import { SAVE_BUTTON_LABEL, STORAGE_KEYS, safeStorage } from './config.js';
import { DOM } from './dom.js';
import { state } from './state.js';
import { parseTypedInput } from './words.js';
import { alignCurrentInput } from './alignment.js';
import { getElapsedSeconds } from './clock.js';
import { calculateMetrics } from './metrics.js';
import { formatTime, escapeHtml } from './utils.js';

export function generateReportId(now) {
  const date =
    now.getFullYear() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0');
  let rand;
  try {
    rand = Array.from(
      crypto.getRandomValues(new Uint8Array(4)),
      (b) => b.toString(16).padStart(2, '0')
    ).join('').toUpperCase();
  } catch {
    rand = Math.random().toString(16).slice(2, 10).toUpperCase().padEnd(8, '0');
  }
  return `TTR-${date}-${rand}`;
}

export function finishTest(isTimeout = false) {
  if (state.isFinished) return;
  state.isFinished = true;
  clearInterval(state.timerId);

  const elapsed = state.timerStarted
    ? isTimeout
      ? state.durationSeconds
      : getElapsedSeconds()
    : 0;
  state.timerStarted = false;
  DOM.inputField.disabled = true;

  const finalParsed = parseTypedInput(DOM.inputField.value, true);
  state.typedWords = finalParsed.completedWords;
  state.currentPartialWord = '';
  const finalAlignment = alignCurrentInput();
  state.lastAlignment = finalAlignment;

  const metrics = calculateMetrics(finalAlignment, Math.max(1, elapsed));
  const now = new Date();
  const reportId = generateReportId(now);

  state.lastReportData = {
    report_id: reportId,
    date: now.toISOString(),
    student_name: state.student.name || 'Student',
    roll_number: state.student.roll || 'N/A',
    language: state.language === 'english' ? 'English' : 'Hindi',
    lesson: state.activeLesson?.title || 'Selected lesson',
    mode: state.student.mode === 'learning' ? 'Learning Mode' : 'Test Mode',
    duration: formatTime(metrics.elapsed),
    marks: metrics.marks,
    grade: metrics.grade,
    wpm: metrics.wpm,
    gross_wpm: metrics.grossWpm,
    accuracy: metrics.accuracy,
    total_words: metrics.totalTypedWords,
    correct_words: metrics.correctWordCount,
    incorrect_words: metrics.incorrectWords,
    skipped_words: metrics.skippedWords,
    extra_words: metrics.extraWords,
    backspaces: state.student.mode === 'test' ? state.backspaceCount : 'Not tracked',
    completion_rate: metrics.completionRate
  };

  safeStorage.set(STORAGE_KEYS.reportData, JSON.stringify(state.lastReportData));

  DOM.studentNameResult.textContent = state.lastReportData.student_name;
  DOM.studentRollResult.textContent = state.lastReportData.roll_number;
  DOM.lessonNameResult.textContent = state.lastReportData.lesson;
  DOM.modeResult.textContent = state.lastReportData.mode;
  DOM.durationResult.textContent = state.lastReportData.duration;
  DOM.reportTitle.textContent = `${state.lastReportData.lesson} • ${state.student.mode === 'learning' ? 'Learning' : 'Test'}`;
  DOM.reportSubtitle.textContent = `${state.lastReportData.student_name} • ${state.lastReportData.roll_number} • ${state.lastReportData.language} • ${reportId}`;
  DOM.reportTimestamp.textContent = `Generated on ${now.toLocaleString()}`;
  DOM.wpmResult.textContent = `${metrics.wpm} WPM (${metrics.grossWpm} Gross)`;
  DOM.accuracyResult.textContent = `${metrics.accuracy}%`;
  DOM.correctResult.textContent = `${metrics.correctWordCount} / ${metrics.totalTypedWords}`;
  DOM.incorrectResult.textContent = `${metrics.incorrectWords}`;
  DOM.backspaceResult.textContent = state.student.mode === 'test' ? `${state.backspaceCount}` : 'Disabled';
  DOM.marksResult.textContent = `${metrics.marks}/100 (${metrics.grade})`;

  const origSlice = state.originalWords.slice(0, finalAlignment.origStatus.length);
  DOM.originalComparison.innerHTML = renderAlignedWords(origSlice, finalAlignment.origStatus);
  DOM.typedComparison.innerHTML = renderAlignedWords(state.typedWords, finalAlignment.typedStatus);

  if (DOM.saveSheetButton) {
    DOM.saveSheetButton.disabled = false;
    DOM.saveSheetButton.textContent = SAVE_BUTTON_LABEL;
  }
  DOM.sheetSaveStatus?.classList.add('hidden');

  DOM.practiceCard.classList.add('hidden');
  DOM.appShell.classList.remove('practice-active');
  DOM.appShell.classList.add('report-active');
  DOM.resultsCard.classList.remove('hidden');
}

export function renderAlignedWords(words, statuses) {
  if (!words.length) {
    return '<span style="color: var(--text-muted)">No words recorded.</span>';
  }
  return words
    .map((word, index) => {
      const status = statuses[index] || 'correct';
      return `<span class="compare-word ${status}">${escapeHtml(word)}</span>`;
    })
    .join(' ');
}

export function openPrintReport() {
  if (state.lastReportData) {
    safeStorage.set(STORAGE_KEYS.reportData, JSON.stringify(state.lastReportData));
  }
  window.open('./report.html', '_blank');
}
