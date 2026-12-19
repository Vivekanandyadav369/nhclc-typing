import { DOM } from './dom.js';
import { state } from './state.js';
import { getRemainingSeconds } from './clock.js';
import { updateStats } from './metrics.js';
import { finishTest } from './report.js';
import { formatTime } from './utils.js';

export function startTimer() {
  if (state.timerStarted || state.isPaused || state.isHelpOpen || state.isFinished) return;
  state.timerStarted = true;
  state.timerEverStarted = true;
  const now = Date.now();
  if (!state.startTimestamp) state.startTimestamp = now;
  state.endTimestamp = now + state.timerSeconds * 1000;
  clearInterval(state.timerId);

  state.timerId = window.setInterval(() => {
    const remaining = getRemainingSeconds();
    state.timerSeconds = remaining;
    DOM.timerDisplay.textContent = formatTime(remaining);
    updateStats(state.lastAlignment);
    if (remaining <= 0) {
      finishTest(true);
    }
  }, 250);
}

export function pauseTimer() {
  if (state.timerStarted) {
    const remaining = getRemainingSeconds();
    state.timerSeconds = remaining;
  }
  if (state.timerStarted) {
    clearInterval(state.timerId);
    state.timerStarted = false;
  }
  if (!state.pausedAt) state.pausedAt = Date.now();
  state.isPaused = true;
  DOM.timerDisplay.textContent = formatTime(state.timerSeconds);
}

export function resumeTimer() {
  if (!state.isPaused) return;
  if (state.pausedAt) {
    if (state.startTimestamp) state.startTimestamp += Date.now() - state.pausedAt;
    state.pausedAt = 0;
  }
  state.isPaused = false;
  state.isHelpOpen = false;
  if (state.timerEverStarted && state.timerSeconds > 0) startTimer();
  DOM.timerDisplay.textContent = formatTime(state.timerSeconds);
}
