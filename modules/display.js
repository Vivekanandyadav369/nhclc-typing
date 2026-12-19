import { hindiHint } from './hindi.js';
import { DOM } from './dom.js';
import { state } from './state.js';
import { extractWords, normalizeForMatch } from './words.js';
import { escapeHtml } from './utils.js';

export function appendLessonParagraphs(text, startWordIndex) {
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

export function highlightWordStates(alignment = state.lastAlignment) {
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

export function scrollCurrentWord(index) {
  const currentElement = state.wordElements[index];
  if (currentElement) {
    currentElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

export function renderLearningAssist(partial = state.currentPartialWord) {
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

  let hint = '';
  if (state.language !== 'english' && !state.isComposing && partial &&
      (partial.includes('ॉं') && current.includes('ाँ') ||
       partial.length===current.length && !normalizeForMatch(current).startsWith(normalizeForMatch(partial)))) {
    hint = hindiHint(current,partial);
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
    ${hint ? '<small role="status">'+escapeHtml(hint)+'</small>' : ''}
  `;
}
