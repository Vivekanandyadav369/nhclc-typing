import { DOM } from './dom.js';
import { state } from './state.js';
import { syncDurationControl, updateStartButtonState, applyTheme } from './setup.js';
import { attachEvents } from './events.js';
import { loadLessons } from './lessons.js';

export async function init() {
  attachEvents();
  syncDurationControl();
  applyTheme(state.theme);
  state.language = DOM.languageSelect.value || state.language;
  await loadLessons(state.language);
  updateStartButtonState();
}
