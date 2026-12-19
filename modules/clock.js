import { state } from './state.js';

export function getRemainingSeconds() {
  if (!state.timerStarted) return state.timerSeconds || state.durationSeconds;
  return Math.max(0, Math.ceil((state.endTimestamp - Date.now()) / 1000));
}

export function getElapsedSeconds() {
  if (!state.startTimestamp) return 0;
  return Math.max(1, Math.min(state.durationSeconds, Math.round((Date.now() - state.startTimestamp) / 1000)));
}
