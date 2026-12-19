import { DOM } from './dom.js';
import { state } from './state.js';
import { parseTypedInput, extractWords, cleanWordBoundaries } from './words.js';
import { alignCurrentInput } from './alignment.js';
import { startTimer } from './timer.js';
import { getRemainingSeconds } from './clock.js';
import { appendLessonParagraphs, highlightWordStates, scrollCurrentWord, renderLearningAssist } from './display.js';
import { updateStats } from './metrics.js';
import { finishTest } from './report.js';

export function moveCaretToEnd() {
  const field = DOM.inputField;
  if (state.isComposing || field.disabled) return;
  const end = field.value.length;
  if (field.selectionStart !== end || field.selectionEnd !== end) {
    field.setSelectionRange(end, end);
  }
}

export function handleKeydown(event) {
  if (state.isFinished || state.isPaused || state.isHelpOpen || state.isComposing || event.isComposing || event.keyCode === 229) return;

  moveCaretToEnd();
  const key = event.key || '';
  const shortcut = event.ctrlKey || event.metaKey;
  if (key.startsWith('Arrow') || ['Home', 'End', 'PageUp', 'PageDown'].includes(key) ||
    (shortcut && !event.altKey && ['a', 'z', 'y', 'x'].includes(key.toLowerCase()))) {
    event.preventDefault();
    return;
  }

  // Backspace is blocked in Learning Mode. In Test Mode it is allowed and
  // counted in the beforeinput handler (which also covers Android/IME).
  if (key === 'Backspace') {
    if (state.student.mode === 'learning') event.preventDefault();
    return;
  }

  if (key === 'Enter' && !state.isComposing) {
    event.preventDefault();
    const start = DOM.inputField.selectionStart;
    const end = DOM.inputField.selectionEnd;
    const value = DOM.inputField.value;
    DOM.inputField.value = value.slice(0, start) + '\n' + value.slice(end);
    DOM.inputField.setSelectionRange(start + 1, start + 1);
    DOM.inputField.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

export function handleTyping(event) {
  if (state.isFinished || state.isPaused || state.isHelpOpen) return;

  const typedValue = (event && event.target ? event.target.value : DOM.inputField.value) || '';
  if (!state.timerStarted && typedValue.trim() !== '') {
    startTimer();
  }

  if (state.isComposing || event?.isComposing) {
    // Preview the IME's current word without scoring uncommitted characters.
    if (state.student.mode === 'learning') {
      const preview = /\S+$/.exec(cleanWordBoundaries(typedValue));
      renderLearningAssist(preview ? preview[0] : '');
    }
    return;
  }

  const parsed = parseTypedInput(typedValue, false);
  const sameCompletedWords = state.lastAlignment &&
    parsed.completedWords.length === state.typedWords.length &&
    parsed.completedWords.every((word, index) => word === state.typedWords[index]);
  state.typedWords = parsed.completedWords;
  state.currentPartialWord = parsed.partialWord;

  const alignment = sameCompletedWords ? state.lastAlignment : alignCurrentInput();
  state.lastAlignment = alignment;
  state.currentWordIndex = alignment.nextOrigIndex;

  if (
    state.originalWords.length - state.currentWordIndex <= 1 &&
    !sameCompletedWords &&
    state.timerSeconds > 0 &&
    state.baseText.trim() !== ''
  ) {
    const startIdx = state.originalWords.length;
    const moreWords = extractWords(state.baseText);
    state.originalWords = state.originalWords.concat(moreWords);
    appendLessonParagraphs(state.baseText, startIdx);
  }

  if (state.student.mode === 'learning') {
    highlightWordStates(alignment);
    renderLearningAssist();
    updateStats(alignment);
  } else {
    scrollCurrentWord(state.currentWordIndex);
    updateStats(alignment);
  }

  if (state.timerStarted && getRemainingSeconds() <= 0) {
    finishTest(true);
  }
}
