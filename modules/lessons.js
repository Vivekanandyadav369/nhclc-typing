import { DOM } from './dom.js';
import { state } from './state.js';
import { fetchJson } from './network.js';
import { updateStartButtonState } from './setup.js';

let lessonLoadToken = 0;
export async function loadLessons(language = state.language) {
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

export async function resolveLessonBasePath(language) {
  const candidates = language === 'english'
    ? ['english_lessions', 'lessons/english', 'lessons']
    : ['hindi_lessions', 'lessons/hindi', 'lessons'];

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

export function renderLessonOptions() {
  DOM.lessonSelect.innerHTML = '<option value="">Select a lesson</option>';
  state.lessons.forEach((lesson) => {
    const option = document.createElement('option');
    option.value = lesson.id;
    option.textContent = lesson.title;
    DOM.lessonSelect.appendChild(option);
  });
}
