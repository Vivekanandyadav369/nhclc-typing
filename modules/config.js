
// ============================================================================
// CONFIGURATION: Paste your deployed Google Apps Script Web App URL below
// before deploying to Vercel. Students will not see any setup button.
// ============================================================================
export const GOOGLE_SHEET_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbyv9MuS1-cxBNRRhcDzqjzV6VjRsQgn0BgH53Z3v6hcplQsZF6EpUa5jx4yTyfxf-ElgQ/exec';
export const APP_BASE_URL = new URL('../', import.meta.url);
export const DEFAULT_DURATION_MINUTES = '15';
export const LEARNING_MINUTES = 13;
export const SAVE_BUTTON_LABEL = 'Save';
export const STORAGE_KEYS = {
  theme: 'nhclc_typing_theme',
  reportData: 'typingReportData'
};

// localStorage can throw (private mode, blocked storage, quota). Never let it break the app.
export const safeStorage = {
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
