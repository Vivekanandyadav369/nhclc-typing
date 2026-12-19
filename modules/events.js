import { DOM } from './dom.js';
import { state } from './state.js';
import { syncDurationControl, updateStartButtonState, toggleTheme } from './setup.js';
import { loadLessons } from './lessons.js';
import { startPractice, goToDashboard, resetSession, openPause, openHelp, closePracticeOverlay } from './session.js';
import { moveCaretToEnd, handleKeydown, handleTyping } from './typing.js';
import { finishTest, openPrintReport } from './report.js';
import { saveResultToGoogleSheet } from './sheets.js';

export function attachEvents() {
  DOM.modeSelect.addEventListener('change', syncDurationControl);
  [DOM.nameInput, DOM.rollInput, DOM.languageSelect, DOM.lessonSelect, DOM.modeSelect].forEach((element) => {
    element.addEventListener('input', updateStartButtonState);
    element.addEventListener('change', updateStartButtonState);
  });

  DOM.startButton.addEventListener('click', startPractice);
  DOM.languageSelect.addEventListener('change', async () => {
    await loadLessons(DOM.languageSelect.value);
    DOM.lessonSelect.value = '';
    updateStartButtonState();
  });
  DOM.submitButton.addEventListener('click', () => finishTest(false));
  DOM.resetButton.addEventListener('click', resetSession);
  DOM.helpButton.addEventListener('click', openHelp);
  DOM.pauseButton.addEventListener('click', openPause);
  DOM.practiceOverlayClose.addEventListener('click', closePracticeOverlay);
  document.addEventListener('keydown', (event) => {
    if (
      event.code === 'Space' &&
      !DOM.setupCard.classList.contains('hidden') &&
      !DOM.startButton.disabled &&
      !event.target.closest?.('input, select, textarea, button')
    ) {
      event.preventDefault();
      startPractice();
    }
  });
  DOM.dashboardButton.addEventListener('click', goToDashboard);
  DOM.saveSheetButton?.addEventListener('click', saveResultToGoogleSheet);
  DOM.printReportButton.addEventListener('click', openPrintReport);
  DOM.themeToggle.addEventListener('click', toggleTheme);

  const field = DOM.inputField;
  field.spellcheck = false;
  field.addEventListener('pointerdown', (event) => {
    // Focus the field without letting the pointer choose an insertion point.
    event.preventDefault();
    if (!field.disabled) field.focus();
    moveCaretToEnd();
  });
  field.addEventListener('focus', moveCaretToEnd);
  field.addEventListener('click', moveCaretToEnd);
  field.addEventListener('select', moveCaretToEnd);
  document.addEventListener('selectionchange', () => {
    if (document.activeElement === field) moveCaretToEnd();
  });
  for (const name of ['selectstart', 'dragstart', 'cut', 'contextmenu']) {
    field.addEventListener(name, (event) => event.preventDefault());
  }
  field.addEventListener('beforeinput', (event) => {
    const type = event.inputType || '';

    // Count deletions here: beforeinput also fires for Android/IME keyboards,
    // where keydown reports keyCode 229 and no usable key.
    if (
      !state.isComposing && !event.isComposing &&
      state.student.mode === 'test' &&
      !state.isFinished &&
      ['deleteContentBackward', 'deleteWordBackward', 'deleteSoftLineBackward', 'deleteHardLineBackward'].includes(type) &&
      field.value.length > 0
    ) {
      state.backspaceCount += 1;
    }

    if (state.isComposing || event.isComposing) return;
    moveCaretToEnd();
    if (['historyUndo', 'historyRedo', 'insertReplacementText', 'deleteByCut',
      'deleteByDrag', 'insertFromDrop'].includes(type) ||
      (state.student.mode === 'learning' && type.startsWith('delete'))) {
      event.preventDefault();
    }
  });
  DOM.inputField.addEventListener('compositionstart', () => {
    state.isComposing = true;
  });
  DOM.inputField.addEventListener('compositionend', (event) => {
    state.isComposing = false;
    moveCaretToEnd();
    handleTyping(event);
  });
  DOM.inputField.addEventListener('keydown', handleKeydown);
  DOM.inputField.addEventListener('input', handleTyping);
  DOM.inputField.addEventListener('paste', (event) => event.preventDefault());
  DOM.inputField.addEventListener('drop', (event) => event.preventDefault());
}
