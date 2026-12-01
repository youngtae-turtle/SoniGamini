// 곰김중무 사이트용: 파일 업로드(→ Drive 폴더) + 가족 프로필 읽기/저장
// 배포: 웹 앱, 실행 사용자 = 나, 액세스 = 모든 사용자
// 코드를 바꾸면(저장소 루트에서, 주소 유지):
//   npx @google/clasp push && npx @google/clasp deploy -i AKfycbye_N1yFCk1X8ji0tTcEprtuJUFShcuJDMWgrXB78gHnNzvwdMicq6_-wI7P31m9JC-NQ
const FOLDER_ID = '19K9Yrnc2utNKypJI-YqGnxmnVgU2qQp1';
const MAX_BYTES = 20 * 1024 * 1024;
const MEMBERS = ['dad', 'mom', 'daughter1', 'daughter2'];
const MAX_PHOTO_CHARS = 300 * 1024; // 브라우저에서 256px JPEG로 줄여 보냄
const MAX_INTRO = 200;

function doGet() {
  return json_({ ok: true, profiles: loadProfiles_() });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.action === 'profile') return json_({ ok: true, profiles: saveProfile_(body) });
    return json_(upload_(body));
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function upload_({ name, type, data }) {
  const bytes = Utilities.base64Decode(data);
  if (bytes.length > MAX_BYTES) throw new Error('파일이 너무 커요 (최대 20MB)');
  const blob = Utilities.newBlob(bytes, type || 'application/octet-stream', name || 'upload');
  const file = DriveApp.getFolderById(FOLDER_ID).createFile(blob);
  return { ok: true, name: file.getName() };
}

function saveProfile_({ who, intro, photo }) {
  if (!MEMBERS.includes(who)) throw new Error('알 수 없는 가족이에요');
  if (photo && (typeof photo !== 'string' || !photo.startsWith('data:image/jpeg;base64,') || photo.length > MAX_PHOTO_CHARS)) {
    throw new Error('사진 형식이 올바르지 않아요');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000); // 두 사람이 동시에 저장해도 서로 덮어쓰지 않게
  try {
    const all = loadProfiles_();
    const prev = all[who] || {};
    all[who] = { intro: String(intro || '').slice(0, MAX_INTRO), photo: photo || prev.photo || '', updated: Date.now() };
    profileFile_().setContent(JSON.stringify(all));
    return all;
  } finally {
    lock.releaseLock();
  }
}

// 프로필은 내 Drive의 "곰김중무-프로필.json" 한 파일에 저장 (업로드 폴더와 분리)
function profileFile_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PROFILE_FILE_ID');
  if (id) return DriveApp.getFileById(id);
  const file = DriveApp.createFile('곰김중무-프로필.json', '{}', MimeType.PLAIN_TEXT);
  props.setProperty('PROFILE_FILE_ID', file.getId());
  return file;
}

function loadProfiles_() {
  return JSON.parse(profileFile_().getBlob().getDataAsString() || '{}');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
