import { GOOGLE_SHEET_WEBAPP_URL, SAVE_BUTTON_LABEL } from './config.js';
import { DOM } from './dom.js';
import { state } from './state.js';
import { fetchWithTimeout } from './network.js';
import { showStatus } from './utils.js';

// ==========================================================================
// Google Sheet Integration (URL configured in GOOGLE_SHEET_WEBAPP_URL above)
// The server confirms the save or returns the applicable daily limit.
// ==========================================================================
export async function saveResultToGoogleSheet() {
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
