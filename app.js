// ============================================================================
// CONFIGURATION: Paste your deployed Google Apps Script Web App URL below
// before deploying to Vercel. Students will not see any setup button.
// ============================================================================
const GOOGLE_SHEET_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbyv9MuS1-cxBNRRhcDzqjzV6VjRsQgn0BgH53Z3v6hcplQsZF6EpUa5jx4yTyfxf-ElgQ/exec';
const APP_BASE_URL = new URL('./', document.currentScript?.src || window.location.href);

const DOM = {
  setupCard: document.getElementById('setup-card'),
  practiceCard: document.getElementById('practice-card'),
  resultsCard: document.getElementById('results-card'),
  envWarning: document.getElementById('env-warning'),
  nameInput: document.getElementById('student-name'),
  rollInput: document.getElementById('roll-number'),
  languageSelect: document.getElementById('language-select'),
  lessonSelect: document.getElementById('lesson-select'),
  modeSelect: document.getElementById('mode-select'),
  durationSelect: document.getElementById('duration-select'),
  startButton: document.getElementById('start-button'),
  textDisplay: document.getElementById('text-display'),
  inputField: document.getElementById('input-field'),
  timerDisplay: document.getElementById('timer-display'),
  lessonTitle: document.getElementById('lesson-title'),
  modeTitle: document.getElementById('mode-title'),
  wpmDisplay: document.getElementById('wpm-display'),
  accuracyDisplay: document.getElementById('accuracy-display'),
  progressDisplay: document.getElementById('progress-display'),
  progressFill: document.getElementById('progress-fill'),
  assistCard: document.getElementById('assist-card'),
  statsRow: document.querySelector('.stats-row'),
  progressTrack: document.getElementById('progress-track'),
  themeToggle: document.getElementById('theme-toggle'),
  submitButton: document.getElementById('submit-button'),
  resetButton: document.getElementById('reset-button'),
  studentNameResult: document.getElementById('student-name-result'),
  studentRollResult: document.getElementById('student-roll-result'),
  lessonNameResult: document.getElementById('lesson-name-result'),
  modeResult: document.getElementById('mode-result'),
  durationResult: document.getElementById('duration-result'),
  wpmResult: document.getElementById('wpm-result'),
  accuracyResult: document.getElementById('accuracy-result'),
  correctResult: document.getElementById('correct-result'),
  incorrectResult: document.getElementById('incorrect-result'),
  backspaceResult: document.getElementById('backspace-result'),
  marksResult: document.getElementById('marks-result'),
  originalComparison: document.getElementById('original-comparison'),
  typedComparison: document.getElementById('typed-comparison'),
  dashboardButton: document.getElementById('dashboard-button'),
  saveSheetButton: document.getElementById('save-sheet-button'),
  sheetSaveStatus: document.getElementById('sheet-save-status'),
  printReportButton: document.getElementById('print-report-button'),
  reportTitle: document.getElementById('report-title'),
  reportSubtitle: document.getElementById('report-subtitle'),
  reportTimestamp: document.getElementById('report-timestamp')
};

const DEFAULT_DURATION_MINUTES = '15';
const LEARNING_MINUTES = 13;
const SAVE_BUTTON_LABEL = 'Save';
const STORAGE_KEYS = {
  theme: 'nhclc_typing_theme',
  reportData: 'typingReportData'
};

// localStorage can throw (private mode, blocked storage, quota). Never let it break the app.
const safeStorage = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }
};

// fetch that gives up after `ms` milliseconds so buttons never stay stuck.
async function fetchWithTimeout(url, options = {}, ms = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const state = {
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

let lessonLoadToken = 0;

init().catch((error) => console.error('Init failed:', error));

async function init() {
  attachEvents();
  syncDurationControl();
  applyTheme(state.theme);
  state.language = DOM.languageSelect.value || state.language;
  await loadLessons(state.language);
  updateStartButtonState();
}

function syncDurationControl() {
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

function attachEvents() {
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
      state.student.mode === 'test' &&
      !state.isFinished &&
      type.startsWith('delete') &&
      !['deleteByCut', 'deleteByDrag', 'deleteCompositionText'].includes(type) &&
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

function updateStartButtonState() {
  const nameFilled = DOM.nameInput.value.trim() !== '';
  const rollFilled = DOM.rollInput.value.trim() !== '';
  const languageSelected = DOM.languageSelect.value !== '';
  const lessonSelected = DOM.lessonSelect.value !== '';
  const modeSelected = DOM.modeSelect.value !== '';
  DOM.startButton.disabled = !(nameFilled && rollFilled && languageSelected && lessonSelected && modeSelected);
}

function toggleTheme() {
  state.theme = state.theme === 'day' ? 'night' : 'day';
  safeStorage.set(STORAGE_KEYS.theme, state.theme);
  applyTheme(state.theme);
}

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  DOM.themeToggle.textContent = theme === 'day' ? '🌙 Night Mode' : '☀️ Day Mode';
  DOM.themeToggle.setAttribute('aria-pressed', theme === 'night' ? 'true' : 'false');
}

async function loadLessons(language = state.language) {
  const token = ++lessonLoadToken;
  state.language = language;
  state.lessons = [];
  DOM.lessonSelect.innerHTML = '<option value="">Loading lessons...</option>';
  DOM.envWarning?.classList.add('hidden');
  updateStartButtonState();

  try {
    const basePath = await resolveLessonBasePath(language);
    if (!basePath) {
      throw new Error('No lesson manifest found for the selected language.');
    }

    const manifest = await fetchJson(`${basePath}/manifest.json`);
    const entries = (manifest.lessons || []).filter((entry) => entry && entry.id != null && entry.file);
    const loadedLessons = await Promise.all(entries.map(async (entry) => {
      const lessonData = await fetchJson(`${basePath}/${entry.file}`);
      return {
        id: String(entry.id),
        title: entry.title,
        file: entry.file,
        text: lessonData.text || lessonData.content || ''
      };
    }));

    if (token !== lessonLoadToken) return; // a newer load superseded this one
    state.lessons = loadedLessons;
    renderLessonOptions();
  } catch (error) {
    if (token !== lessonLoadToken) return;
    console.error('Unable to load lessons:', error);
    state.lessons = [];
    DOM.lessonSelect.innerHTML = '<option value="">Lessons unavailable</option>';
    if (window.location.protocol === 'file:' && DOM.envWarning) {
      DOM.envWarning.textContent =
        'Cannot load lesson JSON files via file:// due to browser security. Please run via Live Server or Vercel.';
      DOM.envWarning.classList.remove('hidden');
    }
  } finally {
    if (token === lessonLoadToken) updateStartButtonState();
  }
}

async function resolveLessonBasePath(language) {
  const candidates = language === 'english'
    ? ['english_lessions', 'lessons/english', 'lessons']
    : ['hindi_lessions', 'lessons', 'lessons/hindi'];

  for (const candidate of candidates) {
    try {
      const manifest = await fetchJson(`${candidate}/manifest.json`);
      if (manifest && Array.isArray(manifest.lessons) && manifest.lessons.length > 0) {
        return candidate;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function renderLessonOptions() {
  DOM.lessonSelect.innerHTML = '<option value="">Select a lesson</option>';
  state.lessons.forEach((lesson) => {
    const option = document.createElement('option');
    option.value = lesson.id;
    option.textContent = lesson.title;
    DOM.lessonSelect.appendChild(option);
  });
}

async function startPractice() {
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
  const minutes = state.student.mode === 'learning' ? LEARNING_MINUTES : Number(DOM.durationSelect.value);
  state.durationSeconds = minutes * 60;
  state.timerSeconds = state.durationSeconds;
  state.startTimestamp = 0;
  state.endTimestamp = 0;
  clearInterval(state.timerId);

  DOM.setupCard.classList.add('hidden');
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

  updateStats();

  if (state.student.mode === 'learning') {
    highlightWordStates();
    renderLearningAssist();
  } else {
    DOM.assistCard.innerHTML = '<strong>Test mode</strong><div>No live assistance during the test.</div>';
  }
}

function moveCaretToEnd() {
  const field = DOM.inputField;
  if (state.isComposing || field.disabled) return;
  const end = field.value.length;
  if (field.selectionStart !== end || field.selectionEnd !== end) {
    field.setSelectionRange(end, end);
  }
}

function handleKeydown(event) {
  if (state.isFinished || state.isComposing || event.isComposing || event.keyCode === 229) return;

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

function handleTyping(event) {
  if (state.isFinished) return;

  const typedValue = (event && event.target ? event.target.value : DOM.inputField.value) || '';
  if (!state.timerStarted && typedValue.trim() !== '') {
    startTimer();
  }

  if (state.isComposing || event?.isComposing) {
    // Preview the IME's current word without scoring uncommitted characters.
    if (state.student.mode === 'learning') {
      const preview = /\S+$/.exec(typedValue);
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
  state.currentWordIndex = Math.min(alignment.nextOrigIndex, Math.max(0, state.originalWords.length - 1));

  if (
    state.originalWords.length - state.currentWordIndex <= 15 &&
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

function parseTypedInput(typedValue, includeAll = false) {
  const normalized = cleanWordBoundaries(typedValue).replace(/\r\n/g, '\n');
  const endsWithWhitespace = /\s$/.test(normalized);
  const rawTokens = normalized
    .trim()
    .split(/\s+/)
    .map(normalizeDisplayToken)
    .filter(Boolean);

  if (rawTokens.length === 0) {
    return { completedWords: [], partialWord: '' };
  }

  if (includeAll || endsWithWhitespace) {
    return { completedWords: rawTokens, partialWord: '' };
  }

  const partialWord = rawTokens.pop();
  return { completedWords: rawTokens, partialWord };
}

function extractWords(text) {
  return cleanWordBoundaries(text)
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\s+/)
    .map(normalizeDisplayToken)
    .filter(Boolean);
}

function cleanWordBoundaries(text) {
  // A BOM inside a Hindi word is invisible but JavaScript treats it as whitespace.
  return state.language === 'english' ? text : text.replace(/\uFEFF/g, '');
}

function normalizeDisplayToken(token) {
  return String(token || '')
    .normalize('NFC')
    .replace(/[\u200B\uFEFF]/g, '')
    .trim();
}

function normalizeForMatch(token) {
  const text = normalizeDisplayToken(token)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, ' ');
  if (state.language === 'english') return text;
  // Ignore shaping and direction controls when grading a Hindi word.
  // Preserve the nukta, vowel marks, nasal signs, halant and punctuation.
  return text.replace(/[\u200C-\u200F\u2060]/g, '').normalize('NFC');
}

function alignWordSequences(origWords, typedWords) {
  const m = typedWords.length;
  if (m === 0) {
    return {
      origStatus: [],
      typedStatus: [],
      correctCount: 0,
      incorrectCount: 0,
      skippedCount: 0,
      extraCount: 0,
      nextOrigIndex: 0
    };
  }

  const windowLimit = Math.min(origWords.length, m + 60);
  const n = windowLimit;
  const origNorm = new Array(n);
  const typedNorm = new Array(m);

  for (let i = 0; i < n; i++) origNorm[i] = normalizeForMatch(origWords[i]);
  for (let j = 0; j < m; j++) typedNorm[j] = normalizeForMatch(typedWords[j]);

  // Integer scores (original 2 / -1 / -1.2 scaled by 5) so math is exact.
  const MATCH = 10;
  const MISMATCH = -5;
  const GAP = -6;

  const cols = m + 1;
  const dp = new Int32Array((n + 1) * cols);
  const dir = new Uint8Array((n + 1) * cols);

  for (let i = 1; i <= n; i++) {
    dp[i * cols] = i * GAP;
    dir[i * cols] = 2;
  }
  for (let j = 1; j <= m; j++) {
    dp[j] = j * GAP;
    dir[j] = 3;
  }

  for (let i = 1; i <= n; i++) {
    const oWord = origNorm[i - 1];
    const rowOffset = i * cols;
    const prevRowOffset = (i - 1) * cols;

    for (let j = 1; j <= m; j++) {
      const isMatch = oWord === typedNorm[j - 1];
      const diagScore = dp[prevRowOffset + (j - 1)] + (isMatch ? MATCH : MISMATCH);
      const upScore = dp[prevRowOffset + j] + GAP;
      const leftScore = dp[rowOffset + (j - 1)] + GAP;

      if (diagScore >= upScore && diagScore >= leftScore) {
        dp[rowOffset + j] = diagScore;
        dir[rowOffset + j] = 1;
      } else if (upScore >= leftScore) {
        dp[rowOffset + j] = upScore;
        dir[rowOffset + j] = 2;
      } else {
        dp[rowOffset + j] = leftScore;
        dir[rowOffset + j] = 3;
      }
    }
  }

  let bestI = n;
  let bestScore = -Infinity;
  for (let i = 0; i <= n; i++) {
    const score = dp[i * cols + m];
    if (score > bestScore) {
      bestScore = score;
      bestI = i;
    }
  }

  const origStatus = new Array(bestI).fill('skipped');
  const typedStatus = new Array(m).fill('extra');

  let i = bestI;
  let j = m;
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;
  let extraCount = 0;

  while (i > 0 || j > 0) {
    const move = dir[i * cols + j];
    if (i > 0 && j > 0 && move === 1) {
      if (origNorm[i - 1] === typedNorm[j - 1]) {
        origStatus[i - 1] = 'correct';
        typedStatus[j - 1] = 'correct';
        correctCount += 1;
      } else {
        origStatus[i - 1] = 'incorrect';
        typedStatus[j - 1] = 'incorrect';
        incorrectCount += 1;
      }
      i -= 1;
      j -= 1;
    } else if (i > 0 && (j === 0 || move === 2)) {
      origStatus[i - 1] = 'skipped';
      skippedCount += 1;
      i -= 1;
    } else {
      typedStatus[j - 1] = 'extra';
      extraCount += 1;
      j -= 1;
    }
  }

  return {
    origStatus,
    typedStatus,
    correctCount,
    incorrectCount,
    skippedCount,
    extraCount,
    nextOrigIndex: bestI
  };
}

function alignCurrentInput() {
  // A missing or additional Hindi word must not shift the rest of the lesson.
  const align = state.student.mode === 'learning' && state.language === 'english'
    ? alignLearningWords : alignWordSequences;
  return align(state.originalWords, state.typedWords);
}

function alignLearningWords(origWords, typedWords) {
  const comparedCount = Math.min(origWords.length, typedWords.length);
  const origStatus = new Array(comparedCount);
  const typedStatus = new Array(typedWords.length).fill('extra');
  let correctCount = 0;
  let incorrectCount = 0;

  for (let index = 0; index < comparedCount; index += 1) {
    const status = normalizeForMatch(origWords[index]) === normalizeForMatch(typedWords[index])
      ? 'correct'
      : 'incorrect';
    origStatus[index] = status;
    typedStatus[index] = status;
    if (status === 'correct') {
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }
  }

  return {
    origStatus,
    typedStatus,
    correctCount,
    incorrectCount,
    skippedCount: 0,
    extraCount: typedWords.length - comparedCount,
    nextOrigIndex: comparedCount
  };
}

function startTimer() {
  if (state.timerStarted) return;
  state.timerStarted = true;
  state.startTimestamp = Date.now();
  state.endTimestamp = state.startTimestamp + state.durationSeconds * 1000;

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

function getRemainingSeconds() {
  if (!state.timerStarted) return state.durationSeconds;
  return Math.max(0, Math.ceil((state.endTimestamp - Date.now()) / 1000));
}

function getElapsedSeconds() {
  if (!state.startTimestamp) return 0;
  return Math.max(1, Math.min(state.durationSeconds, Math.round((Date.now() - state.startTimestamp) / 1000)));
}

function appendLessonParagraphs(text, startWordIndex) {
  const paragraphs = text.replace(/\r\n/g, '\n').split(/\n+/).filter((p) => p.trim() !== '');
  let wordIndex = startWordIndex;
  const fragment = document.createDocumentFragment();

  paragraphs.forEach((paragraph) => {
    const pEl = document.createElement('p');
    pEl.className = 'lesson-para';
    const words = extractWords(paragraph);

    words.forEach((word) => {
      const span = document.createElement('span');
      span.className = 'word';
      span.dataset.wordIndex = String(wordIndex);
      span.textContent = word;
      pEl.appendChild(span);
      pEl.appendChild(document.createTextNode(' '));
      state.wordElements[wordIndex] = span;
      wordIndex += 1;
    });

    fragment.appendChild(pEl);
  });

  DOM.textDisplay.appendChild(fragment);
}

function highlightWordStates(alignment = state.lastAlignment) {
  if (state.student.mode !== 'learning') return;

  const origStatus = alignment ? alignment.origStatus : [];
  const currentIdx = state.currentWordIndex;
  const targetWord = state.originalWords[currentIdx] || '';
  const partial = state.currentPartialWord;
  const hasLiveTypo =
    state.language === 'english' && partial !== '' &&
    !normalizeForMatch(targetWord).startsWith(normalizeForMatch(partial));

  state.wordElements.forEach((el, index) => {
    if (!el) return;
    el.classList.remove('current', 'typo', 'correct', 'incorrect', 'skipped');

    if (index < origStatus.length) {
      el.classList.add(origStatus[index]);
    } else if (index === currentIdx) {
      el.classList.add('current');
      if (hasLiveTypo) {
        el.classList.add('typo');
      }
    }
  });

  scrollCurrentWord(currentIdx);
}

function scrollCurrentWord(index) {
  const currentElement = state.wordElements[index];
  if (currentElement) {
    currentElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function renderLearningAssist(partial = state.currentPartialWord) {
  if (state.student.mode !== 'learning') return;

  const current = state.originalWords[state.currentWordIndex] || '';
  const next = state.originalWords[state.currentWordIndex + 1] || '';
  let typingClass = '';
  if (partial && !state.isComposing) {
    if (normalizeForMatch(current).startsWith(normalizeForMatch(partial))) {
      typingClass = 'match';
    } else if (state.language === 'english') {
      typingClass = 'typo';
    }
  }

  const card = (label, word, status = '') =>
    `<div class="assist-chip ${status}"><span class="assist-label">${label}</span><b>${escapeHtml(word || '—')}</b></div>`;
  DOM.assistCard.innerHTML = `
    <strong>Live Word Sync</strong>
    <div class="assist-sync-row">
      ${card('Target', current)}
      ${card('Typing', partial, typingClass)}
      ${card('Next', next)}
    </div>
  `;
}

function calculateMetrics(alignment = state.lastAlignment, elapsedOverride = null) {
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
  const accuracy = denominator > 0 ? Math.round((correctWordCount / denominator) * 100) : 100;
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

function updateStats(alignment = state.lastAlignment) {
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

function generateReportId(now) {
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

function finishTest(isTimeout = false) {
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
  DOM.resultsCard.classList.remove('hidden');
}

function renderAlignedWords(words, statuses) {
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

function openPrintReport() {
  if (state.lastReportData) {
    safeStorage.set(STORAGE_KEYS.reportData, JSON.stringify(state.lastReportData));
  }
  window.open('./report.html', '_blank');
}

// ==========================================================================
// Google Sheet Integration (URL configured in GOOGLE_SHEET_WEBAPP_URL above)
// The server confirms the save or returns the applicable daily limit.
// ==========================================================================
async function saveResultToGoogleSheet() {
  if (!state.lastReportData || state.isSavingSheet) return;

  const webhookUrl = (GOOGLE_SHEET_WEBAPP_URL || '').trim();
  if (!webhookUrl) {
    showStatus(
      DOM.sheetSaveStatus,
      'error',
      'Google Sheet URL is not configured in app.js yet. Please ask your instructor to set GOOGLE_SHEET_WEBAPP_URL.'
    );
    return;
  }

  state.isSavingSheet = true;
  DOM.saveSheetButton.disabled = true;
  DOM.saveSheetButton.textContent = '⏳ Saving...';
  showStatus(DOM.sheetSaveStatus, 'info', 'Saving result to Google Sheet...');

  const payload = {
    action: 'saveResult',
    ...state.lastReportData
  };

  try {
    const response = await fetchWithTimeout(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }, 20000);
    const result = await response.json();
    if (!response.ok || result?.ok !== true) {
      showStatus(DOM.sheetSaveStatus, 'error', result?.error || 'The server could not save this report.');
      DOM.saveSheetButton.textContent = SAVE_BUTTON_LABEL;
      return;
    }
    const message = result.already_saved
      ? `This report is already saved (Report ID: ${payload.report_id}).`
      : `Saved to Google Sheet (Report ID: ${payload.report_id}).`;
    DOM.saveSheetButton.textContent = '✅ Saved to Sheet';
    showStatus(DOM.sheetSaveStatus, 'success', message);
  } catch {
    showStatus(DOM.sheetSaveStatus, 'error',
      'Could not confirm the save. Check your connection and retry the same report.');
    DOM.saveSheetButton.textContent = SAVE_BUTTON_LABEL;
  } finally {
    state.isSavingSheet = false;
    DOM.saveSheetButton.disabled = false;
  }
}

function showStatus(element, type, message) {
  if (!element) return;
  element.className = `save-status ${type}`;
  element.textContent = message;
  element.classList.remove('hidden');
}

function goToDashboard() {
  clearInterval(state.timerId);
  state.timerStarted = false;
  state.isFinished = false;
  DOM.resultsCard.classList.add('hidden');
  DOM.practiceCard.classList.add('hidden');
  DOM.setupCard.classList.remove('hidden');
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

function resetSession() {
  clearInterval(state.timerId);
  state.timerStarted = false;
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
  updateStartButtonState();
}

function formatTime(seconds) {
  const safeSeconds = Math.max(0, seconds);
  const mins = String(Math.floor(safeSeconds / 60)).padStart(2, '0');
  const secs = String(safeSeconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function fetchJson(url) {
  const resolvedUrl = new URL(url, APP_BASE_URL).toString();
  const response = await fetchWithTimeout(resolvedUrl, {}, 15000);
  if (!response.ok) {
    throw new Error(`Failed to load ${resolvedUrl}`);
  }
  return response.json();
}
