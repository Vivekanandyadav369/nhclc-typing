import { DEFAULT_DURATION_MINUTES, LEARNING_MINUTES, STORAGE_KEYS, safeStorage } from './config.js';
import { DOM } from './dom.js';
import { state } from './state.js';

export function syncDurationControl() {
  const select = DOM.durationSelect;
  const learning = DOM.modeSelect.value === 'learning';
  const fixedOption = select.querySelector('[data-learning-duration]');
  if (learning && !fixedOption) {
    select.dataset.testMinutes = select.value || DEFAULT_DURATION_MINUTES;
    const option = new Option(LEARNING_MINUTES + ' Minutes', String(LEARNING_MINUTES));
    option.dataset.learningDuration = 'true';
    select.add(option);
    option.selected = true;
  } else if (!learning && fixedOption) {
    fixedOption.remove();
    select.value = select.dataset.testMinutes || DEFAULT_DURATION_MINUTES;
  }
  select.disabled = learning;
}
export function updateStartButtonState() {
  const nameFilled = DOM.nameInput.value.trim() !== '';
  const rollFilled = DOM.rollInput.value.trim() !== '';
  const languageSelected = DOM.languageSelect.value !== '';
  const lessonSelected = DOM.lessonSelect.value !== '';
  const modeSelected = DOM.modeSelect.value !== '';
  DOM.startButton.disabled = !(nameFilled && rollFilled && languageSelected && lessonSelected && modeSelected);
}

export function toggleTheme() {
  state.theme = state.theme === 'day' ? 'night' : 'day';
  safeStorage.set(STORAGE_KEYS.theme, state.theme);
  applyTheme(state.theme);
}

export function applyTheme(theme) {
  document.body.dataset.theme = theme;
  DOM.themeToggle.textContent = theme === 'day' ? '🌙 Night Mode' : '☀️ Day Mode';
  DOM.themeToggle.setAttribute('aria-pressed', theme === 'night' ? 'true' : 'false');
}
