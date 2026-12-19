import { GOOGLE_SHEET_WEBAPP_URL, DEFAULT_DURATION_MINUTES, LEARNING_MINUTES } from './config.js';
import { DOM } from './dom.js';
import { state } from './state.js';
import { fetchWithTimeout } from './network.js';
import { syncDurationControl, updateStartButtonState } from './setup.js';
import { extractWords } from './words.js';
import { appendLessonParagraphs, highlightWordStates, renderLearningAssist } from './display.js';
import { updateStats } from './metrics.js';
import { formatTime } from './utils.js';
import { pauseTimer, resumeTimer, startTimer } from './timer.js';

export async function startPractice() {
  if (DOM.startButton.disabled) return;

  const selectedLesson = state.lessons.find((lesson) => String(lesson.id) === DOM.lessonSelect.value);
  if (!selectedLesson || extractWords(selectedLesson.text).length === 0) {
    alert('Please select a valid lesson.');
    return;
  }

  const roll = DOM.rollInput.value.trim();
  const webhookUrl = (GOOGLE_SHEET_WEBAPP_URL || '').trim();
  if (webhookUrl) {
    DOM.startButton.disabled = true;
    DOM.startButton.textContent = 'Verifying Roll No...';
    let check;
    try {
      const res = await fetchWithTimeout(
        `${webhookUrl}?action=verifyRoll&roll=${encodeURIComponent(roll)}`, {}, 15000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      check = await res.json();
    } catch {
      alert('Unable to verify Roll Number. Please check internet connection.');
      return;
    } finally {
      DOM.startButton.textContent = 'Start Practice';
      updateStartButtonState();
    }
    if (!check || !check.allowed) {
      alert((check && check.message) || 'Only Active students listed in Student Record can start typing.');
      return;
    }
    if (check.student && check.student.name) {
      DOM.nameInput.value = check.student.name;
    }
  }

  state.student.name = DOM.nameInput.value.trim();
  state.student.roll = roll;
  state.student.mode = DOM.modeSelect.value;
  state.activeLesson = selectedLesson;
  state.baseText = selectedLesson.text;
  state.originalWords = extractWords(selectedLesson.text);
  state.wordElements = [];
  state.typedWords = [];
  state.currentPartialWord = '';
  state.currentWordIndex = 0;
  state.lastAlignment = null;
  state.backspaceCount = 0;
  state.isFinished = false;
  state.isComposing = false;
  state.lastReportData = null;
  state.timerStarted = false;
  state.timerEverStarted = false;
  state.isPaused = false;
  state.isHelpOpen = false;
  state.helpWasPaused = false;
  state.pausedAt = 0;
  const minutes = state.student.mode === 'learning' ? LEARNING_MINUTES : Number(DOM.durationSelect.value);
  state.durationSeconds = minutes * 60;
  state.timerSeconds = state.durationSeconds;
  state.startTimestamp = 0;
  state.endTimestamp = 0;
  clearInterval(state.timerId);

  DOM.setupCard.classList.add('hidden');
  DOM.appShell.classList.add('practice-active');
  DOM.appShell.classList.remove('report-active');
  DOM.practiceCard.classList.remove('hidden');
  DOM.resultsCard.classList.add('hidden');
  DOM.sheetSaveStatus?.classList.add('hidden');
  DOM.inputField.value = '';
  DOM.inputField.disabled = false;
  DOM.inputField.focus();

  DOM.textDisplay.innerHTML = '';
  appendLessonParagraphs(selectedLesson.text, 0);

  DOM.timerDisplay.textContent = formatTime(state.timerSeconds);
  DOM.lessonTitle.textContent = selectedLesson.title;
  DOM.modeTitle.textContent = state.student.mode === 'learning' ? 'Learning' : 'Test';
  DOM.statsRow.classList.toggle('hidden', state.student.mode === 'test');
  DOM.assistCard.classList.toggle('hidden', state.student.mode === 'test');
  DOM.progressTrack.classList.toggle('hidden', state.student.mode === 'test');
  DOM.submitButton.textContent = state.student.mode === 'test' ? 'Submit Test' : 'Finish Practice';
  DOM.helpButton.classList.toggle('hidden', state.student.mode !== 'learning');
  DOM.pauseButton.classList.remove('hidden');
  DOM.practiceOverlay.classList.add('hidden');
  DOM.textDisplay.classList.remove('practice-hidden');
  DOM.inputField.classList.remove('practice-hidden');
  DOM.assistCard.classList.remove('practice-hidden');
  DOM.statsRow.classList.remove('practice-hidden');
  DOM.progressTrack.classList.remove('practice-hidden');

  updateStats();

  if (state.student.mode === 'learning') {
    highlightWordStates();
    renderLearningAssist();
  } else {
    DOM.assistCard.innerHTML = '<strong>Test mode</strong><div>No live assistance during the test.</div>';
  }
  startTimer();
}
export function goToDashboard() {
  clearInterval(state.timerId);
  state.timerStarted = false;
  state.timerEverStarted = false;
  state.isPaused = false;
  state.isHelpOpen = false;
  state.helpWasPaused = false;
  state.pausedAt = 0;
  state.isFinished = false;
  DOM.resultsCard.classList.add('hidden');
  DOM.practiceCard.classList.add('hidden');
  DOM.setupCard.classList.remove('hidden');
  DOM.appShell.classList.remove('practice-active');
  DOM.appShell.classList.remove('report-active');
  DOM.practiceOverlay.classList.add('hidden');
  DOM.textDisplay.classList.remove('practice-hidden');
  DOM.inputField.classList.remove('practice-hidden');
  DOM.assistCard.classList.remove('practice-hidden');
  DOM.statsRow.classList.remove('practice-hidden');
  DOM.progressTrack.classList.remove('practice-hidden');
  DOM.pauseButton.disabled = false;
  DOM.inputField.value = '';
  DOM.inputField.disabled = false;
  DOM.assistCard.innerHTML = '';
  DOM.timerDisplay.textContent = formatTime(Number(DOM.durationSelect.value) * 60);
  DOM.wpmDisplay.textContent = '0 WPM';
  DOM.accuracyDisplay.textContent = '100%';
  DOM.progressDisplay.textContent = '0%';
  DOM.progressFill.style.width = '0%';
  updateStartButtonState();
}

export function resetSession() {
  clearInterval(state.timerId);
  state.timerStarted = false;
  state.timerEverStarted = false;
  state.isPaused = false;
  state.isHelpOpen = false;
  state.helpWasPaused = false;
  state.pausedAt = 0;
  state.startTimestamp = 0;
  state.endTimestamp = 0;
  state.isFinished = false;
  state.originalWords = [];
  state.wordElements = [];
  state.typedWords = [];
  state.currentPartialWord = '';
  state.currentWordIndex = 0;
  state.lastAlignment = null;
  state.timerSeconds = 0;
  state.durationSeconds = 0;
  state.backspaceCount = 0;
  state.lastReportData = null;

  DOM.setupCard.classList.remove('hidden');
  DOM.practiceCard.classList.add('hidden');
  DOM.appShell.classList.remove('practice-active');
  DOM.appShell.classList.remove('report-active');
  DOM.resultsCard.classList.add('hidden');
  DOM.inputField.value = '';
  DOM.inputField.disabled = false;
  DOM.nameInput.value = '';
  DOM.rollInput.value = '';
  DOM.languageSelect.value = state.language;
  DOM.lessonSelect.value = '';
  DOM.modeSelect.value = '';
  syncDurationControl();
  DOM.durationSelect.value = DEFAULT_DURATION_MINUTES;
  DOM.timerDisplay.textContent = formatTime(Number(DEFAULT_DURATION_MINUTES) * 60);
  DOM.wpmDisplay.textContent = '0 WPM';
  DOM.accuracyDisplay.textContent = '100%';
  DOM.progressDisplay.textContent = '0%';
  DOM.progressFill.style.width = '0%';
  DOM.assistCard.innerHTML = '';
  DOM.practiceOverlay.classList.add('hidden');
  DOM.textDisplay.classList.remove('practice-hidden');
  DOM.inputField.classList.remove('practice-hidden');
  DOM.assistCard.classList.remove('practice-hidden');
  DOM.statsRow.classList.remove('practice-hidden');
  DOM.progressTrack.classList.remove('practice-hidden');
  DOM.pauseButton.disabled = false;
  updateStartButtonState();
}

function hidePracticeContent() {
  DOM.textDisplay.classList.add('practice-hidden');
  DOM.inputField.classList.add('practice-hidden');
  DOM.assistCard.classList.add('practice-hidden');
  DOM.statsRow.classList.add('practice-hidden');
  DOM.progressTrack.classList.add('practice-hidden');
}

function showPracticeContent() {
  DOM.textDisplay.classList.remove('practice-hidden');
  DOM.inputField.classList.remove('practice-hidden');
  DOM.assistCard.classList.remove('practice-hidden');
  DOM.statsRow.classList.remove('practice-hidden');
  DOM.progressTrack.classList.remove('practice-hidden');
}

export function openPause() {
  if (state.isFinished || state.isHelpOpen) return;
  pauseTimer();
  hidePracticeContent();
  DOM.practiceOverlayTitle.textContent = 'Practice Paused';
  DOM.practiceOverlayBody.innerHTML = '<p>Typing is paused. The timer is stopped and lesson content is hidden.</p>';
  DOM.practiceOverlayClose.textContent = 'Resume Practice';
  DOM.practiceOverlay.classList.remove('hidden');
  DOM.pauseButton.disabled = true;
}

export function openHelp() {
  if (state.isFinished || state.isHelpOpen) return;
  state.helpWasPaused = state.isPaused;
  if (!state.isPaused) pauseTimer();
  state.isHelpOpen = true;
  hidePracticeContent();
  DOM.practiceOverlayTitle.textContent = 'Learning Mode Help';
  DOM.practiceOverlayBody.innerHTML =
    '<iframe class="help-guide-frame" src="./Remington_GAIL.html" title="Remington GAIL typing guide"></iframe>';
  DOM.practiceOverlayClose.textContent = 'Close Help';
  DOM.practiceOverlay.classList.remove('hidden');
  DOM.inputField.blur();
}

export function closePracticeOverlay() {
  if (state.isHelpOpen) {
    state.isHelpOpen = false;
    if (state.helpWasPaused) {
      state.isPaused = true;
      DOM.practiceOverlayTitle.textContent = 'Practice Paused';
      DOM.practiceOverlayBody.innerHTML = '<p>Typing is paused. The timer is stopped and lesson content is hidden.</p>';
      DOM.practiceOverlayClose.textContent = 'Resume Practice';
      return;
    }
  }

  resumeTimer();
  DOM.practiceOverlay.classList.add('hidden');
  showPracticeContent();
  DOM.pauseButton.disabled = false;
  if (state.timerEverStarted) DOM.inputField.focus();
}
