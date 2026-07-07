/**
 * TODO 앱 <-> 구글 시트 연동용 Apps Script.
 * 이 파일은 로컬에서 실행되지 않습니다. 구글 시트의 확장 프로그램 > Apps Script 편집기에
 * 그대로 붙여넣고 웹 앱으로 배포해서 사용하세요 (배포 방법은 README.md 참고).
 *
 * 시트 1행은 헤더로 사용: ID | 할일내용 | 입력날짜 | 완료날짜 | 완료여부
 */

const SHEET_NAME = 'todos';
const HEADERS = ['ID', '할일내용', '입력날짜', '완료날짜', '완료여부'];

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0].join('') === '') {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }
  return sheet;
}

function rowToTodo(row) {
  return {
    id: String(row[0]),
    text: row[1],
    createdAt: row[2],
    completedAt: row[3] || null,
    completed: row[4] === true || row[4] === 'TRUE',
  };
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function readAllTodos() {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  return rows.filter((r) => r[0] !== '').map(rowToTodo);
}

function findRowIndexById(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 2; // sheet row number
  }
  return -1;
}

function doGet(e) {
  const action = (e.parameter.action || 'list');
  if (action === 'list') {
    return jsonResponse({ ok: true, todos: readAllTodos() });
  }
  return jsonResponse({ ok: false, error: 'unknown action' });
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonResponse({ ok: false, error: 'invalid JSON body' });
  }

  const action = body.action;
  const sheet = getSheet();

  if (action === 'create') {
    const id = String(Date.now()) + '-' + Math.floor(Math.random() * 1000);
    const createdAt = new Date().toISOString();
    sheet.appendRow([id, body.text, createdAt, '', false]);
    return jsonResponse({ ok: true, todo: { id, text: body.text, createdAt, completedAt: null, completed: false } });
  }

  if (action === 'update') {
    const rowIndex = findRowIndexById(sheet, body.id);
    if (rowIndex === -1) return jsonResponse({ ok: false, error: 'not found' });
    const completed = !!body.completed;
    const completedAt = completed ? new Date().toISOString() : '';
    sheet.getRange(rowIndex, 4, 1, 2).setValues([[completedAt, completed]]);
    return jsonResponse({ ok: true, id: body.id, completed, completedAt: completedAt || null });
  }

  if (action === 'delete') {
    const rowIndex = findRowIndexById(sheet, body.id);
    if (rowIndex === -1) return jsonResponse({ ok: false, error: 'not found' });
    sheet.deleteRow(rowIndex);
    return jsonResponse({ ok: true, id: body.id });
  }

  return jsonResponse({ ok: false, error: 'unknown action' });
}
