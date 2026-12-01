// 곰김중무 사이트 업로드 버튼이 보낸 파일을 내 Drive 폴더에 저장한다.
// 배포: 웹 앱, 실행 사용자 = 나, 액세스 = 모든 사용자
const FOLDER_ID = '19K9Yrnc2utNKypJI-YqGnxmnVgU2qQp1';
const MAX_BYTES = 20 * 1024 * 1024;

function doPost(e) {
  try {
    const { name, type, data } = JSON.parse(e.postData.contents);
    const bytes = Utilities.base64Decode(data);
    if (bytes.length > MAX_BYTES) throw new Error('파일이 너무 커요 (최대 20MB)');
    const blob = Utilities.newBlob(bytes, type || 'application/octet-stream', name || 'upload');
    const file = DriveApp.getFolderById(FOLDER_ID).createFile(blob);
    return json_({ ok: true, name: file.getName() });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
