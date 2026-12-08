/**
 * NHCLC Typing Master - Google Apps Script Web App
 *
 * Setup Instructions:
 * 1. Open your Google Sheet:
 *    https://docs.google.com/spreadsheets/d/1YWu7C9AewApFGlLhkSHtptg_HA8g_10YL00W499cjTo/edit
 * 2. Click Extensions -> Apps Script.
 * 3. Paste this entire code into Code.gs and save (Ctrl+S).
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 * 5. Set "Execute as": Me, and "Who has access": Anyone.
 * 6. Click Deploy, authorize permissions, and copy the Web App URL.
 * 7. Paste the Web App URL into "Sheet Setup" in NHCLC Typing Master
 *    (or into DEFAULT_GOOGLE_SHEET_URL in app.js).
 */

const SPREADSHEET_ID = '1YWu7C9AewApFGlLhkSHtptg_HA8g_10YL00W499cjTo';
const SHEET_NAME = 'Results';

function doGet() {
  return jsonResponse({ ok: true, service: 'NHCLC Typing Master Sheet Logger' });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    if (data.action === 'ping') {
      return jsonResponse({ ok: true, message: 'Connected to NHCLC Typing Master Results Sheet' });
    }

    const ss = SPREADSHEET_ID
      ? SpreadsheetApp.openById(SPREADSHEET_ID)
      : SpreadsheetApp.getActiveSpreadsheet();

    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow([
        'Timestamp',
        'Report ID',
        'Student Name',
        'Roll Number',
        'Language',
        'Lesson',
        'Mode',
        'Duration',
        'WPM',
        'Gross WPM',
        'Accuracy (%)',
        'Marks (/100)',
        'Grade',
        'Total Words',
        'Correct Words',
        'Incorrect Words',
        'Skipped Words',
        'Extra Words',
        'Backspaces',
        'Completion (%)'
      ]);
    }

    const timestamp = data.date ? new Date(data.date) : new Date();
    const row = [
      timestamp,
      data.report_id || '',
      data.student_name || '',
      data.roll_number || '',
      data.language || '',
      data.lesson || '',
      data.mode || '',
      data.duration || '',
      Number(data.wpm ?? 0),
      Number(data.gross_wpm ?? 0),
      Number(data.accuracy ?? 0),
      Number(data.marks ?? 0),
      data.grade || '',
      Number(data.total_words ?? 0),
      Number(data.correct_words ?? 0),
      Number(data.incorrect_words ?? 0),
      Number(data.skipped_words ?? 0),
      Number(data.extra_words ?? 0),
      data.backspaces ?? 0,
      Number(data.completion_rate ?? 0)
    ];

    sheet.appendRow(row);
    return jsonResponse({ ok: true, report_id: data.report_id || '' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
