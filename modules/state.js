import { STORAGE_KEYS, safeStorage } from './config.js';

export const state = {
  lessons: [],
  activeLesson: null,
  baseText: '',
  originalWords: [],
  wordElements: [],
  typedWords: [],
  currentPartialWord: '',
  currentWordIndex: 0,
  lastAlignment: null,
  timerStarted: false,
  timerId: null,
  startTimestamp: 0,
  endTimestamp: 0,
  timerSeconds: 0,
  durationSeconds: 0,
  timerEverStarted: false,
  pausedAt: 0,
  isPaused: false,
  isHelpOpen: false,
  helpWasPaused: false,
  backspaceCount: 0,
  isComposing: false,
  isFinished: false,
  isSavingSheet: false,
  lastReportData: null,
  theme: safeStorage.get(STORAGE_KEYS.theme) || 'day',
  student: {
    name: '',
    roll: '',
    mode: 'learning'
  },
  language: 'english'
};
