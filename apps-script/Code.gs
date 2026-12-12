// 곰김중무 사이트용: 파일 업로드(→ Drive 폴더) + 가족 프로필 + 가족 달력 읽기/저장
// 배포: 웹 앱, 실행 사용자 = 나, 액세스 = 모든 사용자
// 코드를 바꾸면(저장소 루트에서, 주소 유지):
//   npx @google/clasp push && npx @google/clasp deploy -i AKfycbye_N1yFCk1X8ji0tTcEprtuJUFShcuJDMWgrXB78gHnNzvwdMicq6_-wI7P31m9JC-NQ
const FOLDER_ID = '19K9Yrnc2utNKypJI-YqGnxmnVgU2qQp1';
const MAX_BYTES = 20 * 1024 * 1024;
const MEMBERS = ['dad', 'mom', 'daughter1', 'daughter2'];
const ADMINS = ['dad', 'mom']; // 비밀번호 변경 등 관리 기능을 쓸 수 있는 사람
const MAX_PHOTO_CHARS = 300 * 1024; // 브라우저에서 256px JPEG로 줄여 보냄
const MAX_INTRO = 200;
const MAX_NAME = 20;
const MAX_EVENT_TEXT = 100;
const MOODS = ['좋아', '신나', '그냥', '슬퍼', '화나', '피곤']; // 요청은 한마디(say)로 대체
const MAX_SAY = 40;
// 캐릭터 꾸미기: dancers.js 가 그릴 수 있는 것만 받음
const LOOK_OPTIONS = { hair: ['none', 'tuft', 'two', 'three', 'short', 'part', 'perm', 'long', 'braid', 'pigtails'],
  top: ['tshirt', 'longsleeve', 'tank', 'shirt', 'hoodie', 'leather', 'coat', 'dress'], bottom: ['shorts', 'pants', 'skirt'],
  shoes: ['sneakers', 'hightop', 'flats', 'heels'], hat: ['none', 'cap', 'bow'], glasses: ['none', 'round', 'sun'],
  bag: ['none', 'handbag', 'shoulder', 'backpack', 'briefcase'], face: ['photo', 'drawn'] };
const LOOK_COLORS = ['hairColor', 'topColor', 'bottomColor', 'shoeColor', 'bagColor'];
// 대두(SD) 그림체 꾸미기는 따로 저장 (profile.lookSd). 그림체는 관리자가 고름 (스크립트 속성 CHAR_STYLE)
const LOOK_OPTIONS_SD = { hair: ['short', 'bob', 'long', 'braid', 'buns', 'hime', 'twintail', 'pigtails', 'spiky', 'side', 'wavy', 'buzz'],
  top: ['tshirt', 'dress', 'frill', 'tank', 'suspenders', 'overalls', 'sailor', 'jacket', 'cape', 'coat'], bottom: ['shorts', 'skirt', 'pants'],
  eye: ['brown', 'taupe', 'blue', 'orange', 'pink', 'purple', 'green', 'black'], eyeShape: ['round', 'big', 'small', 'dot', 'line', 'cat', 'sparkle', 'droopy', 'up', 'half'], expr: ['smile', 'open', 'wink', 'cat', 'happy', 'heart', 'wow', 'sad', 'sleep', 'tongue'],
  hat: ['none', 'ribbon', 'straw', 'headband', 'witch', 'beret'], glasses: ['none', 'round', 'sun'],
  bag: ['none', 'handbag', 'shoulder', 'backpack', 'briefcase'], item: ['none', 'icecream', 'wand', 'phone', 'magnifier'], face: ['photo', 'drawn'] };
const LOOK_COLORS_SD = ['hairColor', 'topColor', 'bottomColor', 'shoeColor', 'bagColor'];
const CHAR_STYLES = ['sd', 'flat'];
const charStyle_ = () => PropertiesService.getScriptProperties().getProperty('CHAR_STYLE') || 'sd';

// 모든 요청은 POST + 접속한 사람(user) + 그 사람 비밀번호(key).
// (body.who 는 프로필·달력의 대상이라 접속자는 user 로 따로 받음)
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!checkUser_(body.user, body.key)) return json_({ ok: false, auth: false, error: '비밀번호가 맞지 않아요' });
    track_(body.user, body.action);
    if (body.action === 'ping') return json_({ ok: true, admin: ADMINS.includes(body.user) });
    if (body.action === 'set-password') return json_(setPassword_(body));
    if (body.action === 'storage-open') { checkVault_(body.vault); return json_({ ok: true, url: `https://drive.google.com/drive/folders/${FOLDER_ID}` }); }
    if (body.action === 'load') { backfillStarLog_(); return json_({ ok: true, profiles: loadProfiles_(), events: loadEvents_(), holidays: loadHolidays_(), trips: tripSummaries_(), charStyle: charStyle_() }); }
    if (body.action === 'profile') return json_({ ok: true, profiles: saveProfile_(body) });
    if (body.action === 'mood') return json_({ ok: true, profiles: saveMood_(body) });
    if (body.action === 'look') return json_({ ok: true, profiles: saveLook_(body) });
    if (body.action === 'char-style') return json_({ ok: true, charStyle: setCharStyle_(body) });
    if (body.action === 'say') return json_({ ok: true, profiles: saveSay_(body) });
    if (body.action === 'news') return json_({ ok: true, news: news_() });
    if (body.action === 'family-news') return json_({ ok: true, issues: familyNews_() });
    if (body.action === 'translate') return json_({ ok: true, text: translate_(body) });
    if (body.action === 'trip-list') return json_({ ok: true, trips: loadTrips_(), profiles: loadProfiles_() });
    if (body.action === 'trip-save') return json_({ ok: true, trips: saveTrip_(body) });
    if (body.action === 'trip-delete') return json_({ ok: true, trips: deleteTrip_(body) });
    if (body.action === 'trip-photo-add') return json_({ ok: true, trips: addTripPhoto_(body) });
    if (body.action === 'trip-photo') return json_({ ok: true, photo: tripPhoto_(body) });
    if (body.action === 'trip-receipt-add') return json_({ ok: true, trips: addTripReceipt_(body) });
    if (body.action === 'trip-receipt') return json_({ ok: true, file: tripReceipt_(body) });
    if (body.action === 'trip-receipt-delete') return json_({ ok: true, trips: deleteTripReceipt_(body) });
    if (body.action === 'trip-photo-delete') return json_({ ok: true, trips: deleteTripPhoto_(body) });
    if (body.action === 'event-add') return json_({ ok: true, events: addEvent_(body) });
    if (body.action === 'event-delete') return json_({ ok: true, events: deleteEvent_(body) });
    if (body.action === 'house') return json_({ ok: true, house: loadHouse_(), profiles: loadProfiles_() });
    if (body.action === 'house-edit') return json_({ ok: true, house: editHouse_(body) });
    if (body.action === 'garden-token') return json_({ ok: true, token: gardenToken_(body.user) });
    if (body.action === 'daily-list') return json_({ ok: true, posts: loadPosts_(), profiles: loadProfiles_() });
    if (body.action === 'daily-photo') return json_({ ok: true, photo: dailyPhoto_(body) });
    if (body.action === 'daily-add') return json_({ ok: true, posts: addPost_(body) });
    if (body.action === 'daily-delete') return json_({ ok: true, posts: deletePost_(body) });
    if (body.action === 'daily-comment') return json_({ ok: true, posts: addComment_(body) });
    if (body.action === 'daily-uncomment') return json_({ ok: true, posts: deleteComment_(body) });
    checkVault_(body.vault); // 보관소 올리기도 보관소 비밀번호가 있어야
    return json_(upload_(body));
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

// 접속왕·업데이트왕용 기록: 스크립트 속성 ACTIVITY { 'YYYY-MM-DD'(한국): { 아이디: [접속한 시간대 비트, 그날 한 업데이트 종류 비트] } }, 최근 14일
// 접속 = 하루 중 들어온 시간대 수, 업데이트 = 하루에 한 저장 종류 수 (가구를 백 번 옮겨도 '우리집' 1번)
const WRITES_ = ['profile', 'mood', 'look', 'say', 'char-style', 'trip-save', 'trip-photo-add', 'trip-receipt-add', 'event-add', 'house-edit', 'daily-add', 'daily-comment'];
const bits_ = n => n.toString(2).replace(/0/g, '').length;
function track_(user, action) {
  try {
    const props = PropertiesService.getScriptProperties(), k = new Date(Date.now() + 9 * 3600e3), day = k.toISOString().slice(0, 10);
    const all = JSON.parse(props.getProperty('ACTIVITY') || '{}'), was = (all[day] || {})[user] || [0, 0], w = WRITES_.indexOf(action);
    const now = [was[0] | 1 << k.getUTCHours(), w < 0 ? was[1] : was[1] | 1 << w];
    if (now[0] === was[0] && now[1] === was[1]) return; // 바뀐 게 없으면 저장 안 함 (대부분의 요청)
    (all[day] = all[day] || {})[user] = now;
    Object.keys(all).forEach(d => { if (d < ymdAdd_(day, -14)) delete all[d]; });
    // shortcut: 잠금 없이 저장해 두 가족이 같은 순간 처음 들어오면 한쪽 기록이 빠질 수 있음, 정확히 세야 하면 withLock_ 로
    props.setProperty('ACTIVITY', JSON.stringify(all));
  } catch (e) {} // 기록을 못 해도 본 요청은 그대로
}

// 비밀번호는 스크립트 속성 PASSWORDS {아이디: 비밀번호} 에만 둠 (코드·GitHub에 넣지 않음).
// 아직 없으면 모두 FAMILY_PASSWORD 로 시작
function passwords_() {
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty('PASSWORDS');
  if (saved) return JSON.parse(saved);
  const first = props.getProperty('FAMILY_PASSWORD');
  if (!first) throw new Error('가족 비밀번호가 아직 설정되지 않았어요'); // 설정 전엔 아무도 못 들어오게
  return Object.fromEntries(MEMBERS.map(m => [m, first]));
}

function checkUser_(user, key) {
  if (MEMBERS.includes(user) && key && passwords_()[user] === key) return true;
  Utilities.sleep(1000); // 비밀번호를 마구 대입해 보기 어렵게
  return false;
}

// 보관소: 가족 비밀번호와 따로 스크립트 속성 STORAGE_PASSWORD 로 한 번 더 잠금 (관리 화면에서 아빠·엄마가 정함)
const VAULT = '__vault';
function checkVault_(vault) {
  const pw = PropertiesService.getScriptProperties().getProperty('STORAGE_PASSWORD');
  if (!pw) throw new Error('보관소 비밀번호가 아직 없어요. 아빠·엄마가 관리 화면에서 정해 주세요');
  if (String(vault || '') !== pw) { Utilities.sleep(1000); throw new Error('보관소 비밀번호가 맞지 않아요'); }
}

function setPassword_({ user, target, newKey }) {
  if (!ADMINS.includes(user)) throw new Error('아빠·엄마만 비밀번호를 바꿀 수 있어요');
  if (!MEMBERS.includes(target) && target !== VAULT) throw new Error('알 수 없는 가족이에요');
  newKey = String(newKey || '');
  if (newKey.length < 4) throw new Error('비밀번호는 4자 이상이어야 해요');
  if (target === VAULT) { PropertiesService.getScriptProperties().setProperty('STORAGE_PASSWORD', newKey); return { ok: true }; }
  return withLock_(() => {
    const all = passwords_();
    all[target] = newKey;
    PropertiesService.getScriptProperties().setProperty('PASSWORDS', JSON.stringify(all));
    return { ok: true };
  });
}

function upload_({ name, type, data }) {
  const bytes = Utilities.base64Decode(data);
  if (bytes.length > MAX_BYTES) throw new Error('파일이 너무 커요 (최대 20MB)');
  const blob = Utilities.newBlob(bytes, type || 'application/octet-stream', name || 'upload');
  const file = DriveApp.getFolderById(FOLDER_ID).createFile(blob);
  return { ok: true, name: file.getName() };
}

function saveProfile_({ user, who, name, birth, intro, photo }) {
  if (!MEMBERS.includes(who)) throw new Error('알 수 없는 가족이에요');
  if (who !== user) throw new Error('내 프로필만 고칠 수 있어요');
  if (birth && !/^\d{4}-\d{2}-\d{2}$/.test(String(birth))) throw new Error('태어난 날 형식이 올바르지 않아요');
  if (photo && (typeof photo !== 'string' || !photo.startsWith('data:image/jpeg;base64,') || photo.length > MAX_PHOTO_CHARS)) {
    throw new Error('사진 형식이 올바르지 않아요');
  }
  return withLock_(() => {
    const all = loadProfiles_();
    const prev = all[who] || {};
    all[who] = {
      ...prev, // 기분·한마디는 그대로 둠
      name: String(name || '').trim().slice(0, MAX_NAME),
      birth: birth || '',
      intro: String(intro || '').slice(0, MAX_INTRO),
      photo: photo || prev.photo || '',
      updated: Date.now(),
    };
    saveProfiles_(all);
    return all;
  });
}

// 번역기: Apps Script 에 들어 있는 구글 번역(LanguageApp). 한국어·일본어·영어만
const LANGS = ['ko', 'ja', 'en'];
const MAX_TRANSLATE = 2000;
function translate_({ text, from, to }) {
  text = String(text || '').trim().slice(0, MAX_TRANSLATE);
  if (!text) throw new Error('번역할 글을 적어주세요');
  if (!LANGS.includes(from) || !LANGS.includes(to) || from === to) throw new Error('언어를 다시 골라주세요');
  return LanguageApp.translate(text, from, to);
}

// 기분은 본인만 바꿈. mood 가 비면 기분 지우기
function saveMood_({ user, mood }) {
  mood = String(mood || '');
  if (mood && !MOODS.includes(mood)) throw new Error('알 수 없는 기분이에요');
  return withLock_(() => {
    const all = loadProfiles_();
    const { wish, wishKind, ...rest } = all[user] || {}; // 예전 '요청' 내용은 지움
    all[user] = { ...rest, mood, moodAt: Date.now() };
    saveProfiles_(all);
    return all;
  });
}

// 캐릭터 꾸미기는 본인만. look 이 비면 기본 모습으로
function saveLook_({ user, look, style }) {
  look = look || {};
  const sd = style === 'sd', opts = sd ? LOOK_OPTIONS_SD : LOOK_OPTIONS, key = sd ? 'lookSd' : 'look';
  const clean = {};
  for (const k in opts) if (opts[k].includes(look[k])) clean[k] = look[k];
  for (const k of sd ? LOOK_COLORS_SD : LOOK_COLORS) if (/^#[0-9a-f]{6}$/i.test(look[k])) clean[k] = look[k].toLowerCase();
  return withLock_(() => {
    const all = loadProfiles_();
    all[user] = { ...(all[user] || {}), [key]: clean };
    saveProfiles_(all);
    return all;
  });
}

// 캐릭터 그림체(기존 / 대두)는 가족 누구나 바꿈. 모든 가족 화면에 같이 적용
function setCharStyle_({ style }) {
  if (!CHAR_STYLES.includes(style)) throw new Error('없는 그림체예요');
  PropertiesService.getScriptProperties().setProperty('CHAR_STYLE', style);
  return style;
}

// 한마디(말풍선)는 본인만 바꿈. 비면 지우기
function saveSay_({ user, say }) {
  say = String(say || '').trim().slice(0, MAX_SAY);
  return withLock_(() => {
    const all = loadProfiles_();
    all[user] = { ...(all[user] || {}), say, sayAt: Date.now() };
    saveProfiles_(all);
    return all;
  });
}

// 달력 할 일: [{ id, who, by 적은 사람, date: 'YYYY-MM-DD', text, dday, help, note, created }]  dday 면 홈에 D-Day 로 보임
// help: 가족을 도운 일 (note = 도움 내용) → 그 주 가족 뉴스가 나올 때 who 에게 별 1개 (그 전에 지우면 없음)
const MAX_HELP_NOTE = 200;
function addEvent_({ user, who, date, text, dday, help, note }) {
  if (!MEMBERS.includes(who)) throw new Error('알 수 없는 가족이에요');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) throw new Error('날짜 형식이 올바르지 않아요');
  text = String(text || '').trim().slice(0, MAX_EVENT_TEXT);
  if (!text) throw new Error('할 일을 적어주세요');
  return withLock_(() => {
    const events = loadEvents_();
    events.push({ id: Utilities.getUuid(), who, by: user, date, text, dday: dday === true, help: help === true, note: help === true ? String(note || '').trim().slice(0, MAX_HELP_NOTE) : '', created: Date.now() });
    saveEvents_(events);
    return events;
  });
}

function deleteEvent_({ id }) {
  return withLock_(() => {
    const events = loadEvents_().filter(ev => ev.id !== id);
    saveEvents_(events);
    return events;
  });
}

// 두 사람이 동시에 저장해도 서로 덮어쓰지 않게
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// 프로필·달력·일상기록·여행기록은 'SoniGamini' 폴더 안 JSON 파일 하나씩에 저장
// 이 사이트의 모든 데이터(JSON 파일·사진 폴더·보관소 폴더)는 내 Drive 'SoniGamini' 폴더 안에 둠.
// 처음 한 번 이름으로 찾아 아이디를 DATA_FOLDER_ID 에 저장 (그 뒤엔 폴더 이름을 바꾸거나 옮겨도 그대로 씀)
function dataFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('DATA_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  const found = DriveApp.getFoldersByName('SoniGamini');
  if (!found.hasNext()) throw new Error("Drive 에 'SoniGamini' 폴더가 없어요");
  const folder = found.next();
  if (found.hasNext()) throw new Error("Drive 에 'SoniGamini' 폴더가 여러 개예요. 하나만 남겨주세요");
  props.setProperty('DATA_FOLDER_ID', folder.getId());
  return folder;
}

function jsonFile_(key, name, empty) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(key);
  if (id) return DriveApp.getFileById(id);
  const file = dataFolder_().createFile(name, empty, MimeType.PLAIN_TEXT);
  props.setProperty(key, file.getId());
  return file;
}
const profileFile_ = () => jsonFile_('PROFILE_FILE_ID', '곰김중무-프로필.json', '{}');
const eventFile_ = () => jsonFile_('EVENT_FILE_ID', '곰김중무-달력.json', '[]');

// Drive 파일 읽기는 요청마다 ~1초라, 내용을 스크립트 캐시(최대 6시간)에도 둠.
// 모든 저장은 writeJson_ 을 거치므로 캐시가 Drive 와 어긋나지 않음 (캐시 한 칸 100KB 를 넘으면 캐시 없이 Drive 에서 읽음)
const CACHE_SECONDS = 6 * 60 * 60;
function readJson_(fileFn, cacheKey, empty) {
  const cache = CacheService.getScriptCache(), hit = cache.get(cacheKey);
  if (hit) return JSON.parse(hit);
  // 캐시는 잠금을 쥐고 읽은 내용으로만 채움: 잠금 없이 읽은 옛 내용이 저장 직후 캐시에 들어가면
  // 6시간 동안 옛 모습이 보임 (우리집에서 고정한 가구가 풀려 보이던 문제)
  const lock = LockService.getScriptLock(), held = lock.hasLock(), mine = !held && lock.tryLock(5000);
  try {
    const text = fileFn().getBlob().getDataAsString() || empty;
    if (held || mine) try { cache.put(cacheKey, text, CACHE_SECONDS); } catch (e) {}
    return JSON.parse(text);
  } finally { if (mine) lock.releaseLock(); }
}
function writeJson_(fileFn, cacheKey, data) {
  const text = JSON.stringify(data), cache = CacheService.getScriptCache();
  fileFn().setContent(text);
  try { cache.put(cacheKey, text, CACHE_SECONDS); } catch (e) { cache.remove(cacheKey); } // 못 넣으면 옛 내용이 남지 않게 지움
  return data;
}

const loadProfiles_ = () => readJson_(profileFile_, 'json:profiles', '{}');
const loadEvents_ = () => readJson_(eventFile_, 'json:events', '[]');
const saveProfiles_ = all => writeJson_(profileFile_, 'json:profiles', all);
const saveEvents_ = events => writeJson_(eventFile_, 'json:events', events);

// 우리집: 가족이 같이 꾸미는 집 하나. { items: [{ id, t 종류, x, y 바닥 가운데, f 뒤집힘, c 색 번호 }], chars: { 아이디: { x, y } }, rooms: { 방 이름: { wp 벽지, light 조명 } } }
// 종류·방 이름·벽지/조명 개수는 dreamhouse.html 의 ITEMS·ROOMS·WALLPAPERS·LIGHTS 와 같아야 함.
// 좌표: x 는 캠핑카~마당(-1600~6000), y 는 땅 밑 멀리 그려 둔 캠핑카 안(바닥 20000)까지
const HOUSE_ITEMS = ['bed', 'sofa', 'armchair', 'table', 'chair', 'desk', 'shelf', 'wardrobe', 'tv', 'lamp', 'desklamp', 'plant', 'flower',
  'fridge', 'stove', 'counter', 'bathtub', 'toilet', 'basin', 'rug', 'frame', 'clock', 'mirror', 'teddy', 'cat', 'dog', 'piano', 'lounger', 'parasol', 'cake', 'laptop', 'slide', 'sandbox', 'bench', 'doghouse',
  'tent', 'campfire', 'hammock', 'campchair', 'lantern', 'cooler', 'firewood', 'grill', 'bike', 'roundtree', 'pine', 'yflower', 'oflower', 'tulip', 'sunflower', 'grass', 'flowerbed', 'bush', 'stones', 'pathstone', 'pool',
  'bunny', 'doll', 'dino', 'ball', 'robot', 'toycar', 'blocks', 'duck', 'rocket', 'drum'];
const HOUSE_ROOMS = ['부엌', '거실', '화장실', '방1', '방2', '방3', '방4', '별채', '옥탑방', '캠핑카 안'], HOUSE_WALLPAPERS = 10, HOUSE_LIGHTS = 10, HOUSE_CURTAINS = 5;
const HOUSE_EMPTY = '{"items":[],"chars":{}}', HOUSE_MAX = 600; // 돌 바닥을 칸마다 깔아 길을 만들 수 있게 넉넉히
const houseFile_ = () => jsonFile_('HOUSE_FILE_ID', '곰김중무-꿈집.json', HOUSE_EMPTY);
const loadHouse_ = () => readJson_(houseFile_, 'json:house', HOUSE_EMPTY);
// 2026-12 방 높이 340 → 400: 집 안(x 200~3740)에서 예전 높이대로 위층일수록 더 올림 (옥탑방 -180, 옥상·별채 -120, 2층 -60). house.rh 로 한 번만
function roomHeight_(house) {
  const up = o => { if (!o || o.x < 200 || o.x > 3740 || o.y > 840) return; o.y -= o.y <= 100 ? 180 : o.y <= 476 ? 120 : 60; };
  (house.items || []).forEach(up); Object.values(house.chars || {}).forEach(up);
}
function editHouse_({ user, who, op, id, t, x, y, f, c, k, g, room, wp, light, curtain, wear, hat, shoe, bag, hold }) {
  const pos = { x: Math.max(-1600, Math.min(7000, Math.round(+x || 0))), y: Math.max(-1000, Math.min(20100, Math.round(+y || 0))) }; // 옥탑방은 0 위(음수)
  const pick = (v, n) => Math.max(0, Math.min(n - 1, Math.round(+v || 0)));
  const look = { f: !!f, c: Math.max(0, Math.min(9, Math.round(+c || 0))), k: !!k, g: /^[a-z0-9]{4,16}$/.test(String(g || '')) ? String(g) : '' }; // k: 고정(못 옮김), g: 그룹(같이 움직임)
  return withLock_(() => {
    // 고칠 때는 캐시 말고 파일에서: 동시에 읽던 요청이 옛 내용을 캐시에 넣어 두면, 치운 가구가 다음 저장 때 되살아남
    const house = JSON.parse(houseFile_().getBlob().getDataAsString() || HOUSE_EMPTY);
    if (!house.rh) { roomHeight_(house); house.rh = 1; }
    const mover = MEMBERS.includes(who) ? who : user; // 위치는 가족 누구의 캐릭터든 옮길 수 있음 (옷은 자기 것만)
    if (op === 'me') house.chars[mover] = { ...house.chars[mover], ...pos, hold: /^[a-z0-9]{4,16}$/.test(String(hold)) ? String(hold) : '' }; // 입은 옷(wear)은 그대로, hold: 안고 다니는 장난감 id
    else if (op === 'acc') { // 옷장 소품: 모자·가방은 종류 이름, 신발은 색 ('' = 프로필 그대로)
      const ok = v => /^(#[0-9a-f]{6}|[a-z]{0,12})$/.test(String(v || '')) ? String(v || '') : '';
      house.chars[user] = { ...house.chars[user], acc: { hat: ok(hat), shoe: ok(shoe), bag: ok(bag) } };
    }
    else if (op === 'wear') house.chars[user] = { ...house.chars[user], wear: wear === 'pj' ? 'pj' : '' }; // 옷장: 잠옷 / 외출복
    else if (op === 'room') {
      if (!HOUSE_ROOMS.includes(room)) throw new Error('없는 방이에요');
      house.rooms = { ...house.rooms, [room]: { wp: pick(wp, HOUSE_WALLPAPERS), light: pick(light, HOUSE_LIGHTS), curtain: pick(curtain, HOUSE_CURTAINS) } };
    }
    else if (op === 'migrate') {} // roomHeight_ 만 하고 저장
    else if (!/^[a-z0-9]{4,16}$/.test(String(id))) throw new Error('잘못된 가구예요');
    else if (op === 'add') {
      if (!HOUSE_ITEMS.includes(t)) throw new Error('없는 가구예요');
      if (house.items.length >= HOUSE_MAX) throw new Error('집이 꽉 찼어요. 가구를 좀 치워 주세요');
      if (!house.items.some(i => i.id === id)) house.items.push({ id, t, ...pos, ...look }); // 다시 보내도 두 번 안 들어감
    } else if (op === 'move') { const it = house.items.find(i => i.id === id); if (it) Object.assign(it, pos, look); }
    else if (op === 'remove') house.items = house.items.filter(i => i.id !== id);
    else throw new Error('모르는 요청이에요');
    return writeJson_(houseFile_, 'json:house', house);
  });
}

// 한국 공휴일: 구글 '대한민국의 휴일' 공개 캘린더에서 '공휴일'만 골라 { 'YYYY-MM-DD': 이름 } 으로. 6시간 캐시
// (대체공휴일·선거일 같은 임시공휴일도 구글이 넣어 줌)
const HOLIDAY_ICS = 'https://calendar.google.com/calendar/ical/ko.south_korea%23holiday%40group.v.calendar.google.com/public/basic.ics';
// 뉘우스: 어린이 신문 '소년한국일보' 새 기사 중 10개를 하루 한 번 골라 요약해 둠 (그날 처음 열 때, 한국 시간 기준)
// { 'YYYY-MM-DD': [{ title, summary, link, date }] } 받은 날부터 7일(오늘 포함)만 'SoniGamini' 폴더의 JSON 에 보관, 그보다 오래된 건 지움
const NEWS_FEED = 'https://www.kidshankook.kr/rss/allArticle.xml';
const NEWS_PER_DAY = 10, NEWS_DAYS = 7;
const newsFile_ = () => jsonFile_('NEWS_FILE_ID', '곰김중무-뉴스.json', '{}');
const kst = ms => Utilities.formatDate(new Date(ms), 'Asia/Seoul', 'yyyy-MM-dd');
// 일주일 지난 날짜는 빼고 돌려줌 (저장할 때도 같은 기준으로 지움)
const recentNews_ = all => { const cutoff = kst(Date.now() - (NEWS_DAYS - 1) * 864e5); return Object.fromEntries(Object.entries(all).filter(([d]) => d >= cutoff)); };
function news_() {
  const today = kst(Date.now());
  const all = recentNews_(readJson_(newsFile_, 'json:news', '{}'));
  if (all[today] && all[today].every(n => n.summary)) return all; // 요약 없는 기사가 섞인 목록이면 다시 고름
  return withLock_(() => {
    const fresh = recentNews_(readJson_(newsFile_, 'json:news', '{}'));
    if (fresh[today] && fresh[today].every(n => n.summary)) return fresh; // 그사이 다른 가족이 먼저 받아 둠
    let picked;
    const shownBefore = new Set(Object.entries(fresh).filter(([d]) => d !== today).flatMap(([, list]) => list.map(n => n.link))); // 지난날 보여준 기사는 빼고
    try { picked = fetchNews_(shownBefore); }
    catch (err) { if (Object.keys(fresh).length) return fresh; throw new Error('뉴스를 가져오지 못했어요'); } // 신문사가 잠깐 안 되면 지난 뉴스라도
    if (!picked.length) return fresh;
    fresh[today] = picked;
    return writeJson_(newsFile_, 'json:news', fresh);
  });
}
function fetchNews_(seen) {
  const res = UrlFetchApp.fetch(NEWS_FEED, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error(`feed ${res.getResponseCode()}`);
  const clean = t => String(t || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
  const tag = (item, name) => clean((item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`)) || [])[1]);
  const out = [];
  for (const item of res.getContentText('UTF-8').split('<item>').slice(1)) {
    const title = tag(item, 'title'), link = tag(item, 'link'), text = tag(item, 'description');
    const summary = summarize_(text);
    // 본문 없는 기사, 같은 내용을 제목만 바꿔 두 번 낸 기사는 뺌
    if (!title || !summary || !/^https:\/\/www\.kidshankook\.kr\//.test(link) || seen.has(link) || out.some(n => n.summary === summary)) continue;
    out.push({ title, summary, link, date: tag(item, 'pubDate').slice(0, 10) });
    if (out.length >= NEWS_PER_DAY) break;
  }
  return out;
}
// 요약: 기사 첫머리 한두 문장 (어린이 신문 기사는 첫 문장에 핵심이 있음), 200자 안쪽
function summarize_(text) {
  const sents = text.replace(/…$/, '').split(/(?<=다\.)\s*/).map(x => x.trim()).filter(Boolean);
  let out = sents[0] || text;
  if (!out) return '';
  if (sents[1] && out.length < 90 && out.length + sents[1].length < 200) out += ' ' + sents[1];
  return out.length > 200 ? out.slice(0, 199) + '…' : out;
}

// 가족 뉴스: 매주 일요일 오전 10시(한국 시간)에 지난 일주일(일~토) 일상·달력·D-Day·여행 기록을 기사로 정리한 '호'가 나옴.
// 일요일 10시 이후 누군가 처음 열 때 만들어 'SoniGamini' 폴더 JSON 에 보관 { '호 날짜(일요일)': {...} }, 최근 12주치
const FAMILY_NEWS_WEEKS = 12, FAMILY_NEWS_V = 3, FAMILY_NEWS_HOUR = 10; // V: 정리 방식을 고치면 올림 → 이번 주 호를 다시 만듦
const familyNewsFile_ = () => jsonFile_('FAMILY_NEWS_FILE_ID', '곰김중무-가족뉴스.json', '{}');
const ymdAdd_ = (ymd, days) => { const d = new Date(`${ymd}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
// 지금 기준으로 가장 최근에 나온 호의 날짜 (오전 10시가 지난 일요일)
function familyIssueDate_(ms) {
  const k = new Date(ms + 9 * 3600e3); // 한국 시간을 UTC 칸에 놓고 계산
  const back = k.getUTCDay() === 0 && k.getUTCHours() < FAMILY_NEWS_HOUR ? 7 : k.getUTCDay();
  return ymdAdd_(k.toISOString().slice(0, 10), -back);
}
function familyNews_() {
  const issue = familyIssueDate_(Date.now());
  const all = readJson_(familyNewsFile_, 'json:familynews', '{}');
  if (all[issue] && all[issue].v === FAMILY_NEWS_V) return all;
  return withLock_(() => {
    const fresh = readJson_(familyNewsFile_, 'json:familynews', '{}');
    if (fresh[issue] && fresh[issue].v === FAMILY_NEWS_V) return fresh;
    fresh[issue] = buildFamilyIssue_(issue);
    giveStars_(issue, fresh[issue].awards);
    Object.keys(fresh).sort().reverse().slice(FAMILY_NEWS_WEEKS).forEach(d => delete fresh[d]);
    return writeJson_(familyNewsFile_, 'json:familynews', fresh);
  });
}
// 호의 별 [{ id, why }] 하나마다 별 1개 → profile.stars, 받은 이유는 profile.starLog [{ d: 호 날짜, why }] (프로필에서 별을 누르면 보임). 호마다 한 번만 (정리 방식을 고쳐 같은 호를 다시 만들어도 또 주지 않음: STARS_ISSUE = 마지막으로 별을 준 호)
// 별 받은 이유 설명 (왕마다 무엇을 세었는지)
const KING_HOW_ = { 기록왕: '지난주 일상·달력·여행 기록을 가장 많이 남겼어요', 업데이트왕: '지난주 프로필·기분·우리집·여행 등을 가장 여러 가지 고치고 꾸몄어요',
  접속왕: '지난주 가장 여러 시간대에 들어왔어요', 도움왕: '지난주 가족 글에 댓글로 응원하고 달력에 도움을 가장 많이 적었어요' };
const kingWhy_ = k => `${k.emoji} ${k.title}: ${KING_HOW_[k.title] || ''} (${k.what}${k.ids.length > 1 ? `, ${k.who.join('·')} 공동` : ''}) → 별 1개`;
// 이유를 남기기 전에 준 별(12월 6일 호)은 보관된 그 호의 왕 기록으로 한 번 채워 넣음
function backfillStarLog_() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('STARLOG_DONE')) return;
  withLock_(() => {
    if (props.getProperty('STARLOG_DONE')) return;
    const given = props.getProperty('STARS_ISSUE') || '', issues = readJson_(familyNewsFile_, 'json:familynews', '{}'), all = loadProfiles_();
    Object.keys(issues).sort().reverse().filter(d => d <= given && issues[d].kings && !issues[d].awards).forEach(d => issues[d].kings.forEach(k => k.ids.forEach(id => {
      const p = all[id] || {}, log = p.starLog || [];
      if (log.length < (p.stars || 0)) all[id] = { ...p, starLog: [{ d, why: kingWhy_(k) }, ...log] }; // 앞에 붙임: 목록은 오래된 것부터
    })));
    saveProfiles_(all);
    props.setProperty('STARLOG_DONE', '1');
  });
}
function giveStars_(issue, awards) {
  const props = PropertiesService.getScriptProperties();
  if ((props.getProperty('STARS_ISSUE') || '') >= issue) return;
  const all = loadProfiles_();
  awards.forEach(({ id, why }) => { const p = all[id] || {}; all[id] = { ...p, stars: (p.stars || 0) + 1, starLog: [...(p.starLog || []), { d: issue, why }] }; });
  saveProfiles_(all);
  props.setProperty('STARS_ISSUE', issue);
}
function buildFamilyIssue_(issue) {
  const from = ymdAdd_(issue, -7), to = ymdAdd_(issue, -1), nextTo = ymdAdd_(issue, 6);
  const kstDay = ms => Utilities.formatDate(new Date(ms), 'Asia/Seoul', 'yyyy-MM-dd');
  const inWeek = d => d >= from && d <= to;
  const profiles = loadProfiles_(), events = loadEvents_(), posts = loadPosts_(), trips = loadTrips_();
  const name = id => (profiles[id] && profiles[id].name) || ({ dad: '아빠', mom: '엄마', daughter1: '소은', daughter2: '가민' })[id] || id;
  const count = {}; const add = (id, n = 1) => { count[id] = (count[id] || 0) + n; };

  const weekEvents = events.filter(e => inWeek(e.date)).sort((a, b) => a.date.localeCompare(b.date))
    .map(e => { add(e.who); return { date: e.date, who: name(e.who), text: e.text, dday: !!e.dday, help: !!e.help, note: e.note || '' }; });
  const weekPosts = posts.filter(p => inWeek(kstDay(p.created))).sort((a, b) => a.created - b.created)
    .map(p => { add(p.user); return { id: p.id, who: name(p.user), date: kstDay(p.created), caption: p.caption, comments: (p.comments || []).length, talk: (p.comments || []).map(c => ({ who: name(c.user), text: c.text })) }; });
  const weekTrips = trips.filter(t => (t.start <= to && t.end >= from) || inWeek(kstDay(t.created)))
    .map(t => { add(t.user); return { id: t.id, title: t.title, place: t.place, start: t.start, end: t.end, photos: t.photos.length, members: t.members.map(name), story: t.story || ((t.days || []).find(d => d.story) || {}).story || '' }; });
  const birthdaysIn = (a, b) => MEMBERS.filter(id => profiles[id] && profiles[id].birth).flatMap(id => {
    const md = profiles[id].birth.slice(5);
    return [a, b].map(x => `${x.slice(0, 4)}-${md}`).filter((d, i, arr) => arr.indexOf(d) === i && d >= a && d <= b).map(date => ({ date, who: name(id) }));
  });
  const next = {
    events: events.filter(e => e.date >= issue && e.date <= nextTo).sort((a, b) => a.date.localeCompare(b.date)).map(e => ({ date: e.date, who: name(e.who), text: e.text, dday: !!e.dday })),
    birthdays: birthdaysIn(issue, nextTo),
    trips: trips.filter(t => t.start >= issue && t.start <= nextTo).map(t => ({ id: t.id, title: t.title, place: t.place, start: t.start, end: t.end })),
  };
  // 이번 주 왕: 기록(일상·달력·여행 수), 업데이트·접속(ACTIVITY), 도움(다른 가족 글에 단 댓글). 같은 수면 함께 왕
  const visits = {}, updates = {}, helps = {}, activity = JSON.parse(PropertiesService.getScriptProperties().getProperty('ACTIVITY') || '{}');
  Object.keys(activity).filter(inWeek).forEach(d => Object.entries(activity[d]).forEach(([id, [h, w]]) => { visits[id] = (visits[id] || 0) + bits_(h); updates[id] = (updates[id] || 0) + bits_(w); }));
  posts.forEach(p => (p.comments || []).forEach(c => { if (c.user !== p.user && inWeek(kstDay(c.created))) helps[c.user] = (helps[c.user] || 0) + 1; }));
  const helped = events.filter(e => e.help && inWeek(e.date));
  helped.forEach(e => { helps[e.who] = (helps[e.who] || 0) + 1; }); // 달력에 적은 도움도 도움왕에 셈
  const king = (title, emoji, tally, what) => {
    const n = Math.max(0, ...MEMBERS.map(id => tally[id] || 0)), ids = MEMBERS.filter(id => n && tally[id] === n);
    return ids.length ? { title, emoji, ids, who: ids.map(name), what: what(n) } : null;
  };
  const kings = [king('기록왕', '👑', count, n => `기록 ${n}개`), king('업데이트왕', '🛠️', updates, n => `업데이트 ${n}번`),
    king('접속왕', '🏃', visits, n => `접속 ${n}번`), king('도움왕', '🤝', helps, n => `도움·응원 ${n}번`)].filter(Boolean);
  // 이번 호에 줄 별: 왕마다 1개 + 달력 도움 1건마다 1개
  const awards = kings.flatMap(k => k.ids.map(id => ({ id, why: kingWhy_(k) })))
    .concat(helped.map(e => ({ id: e.who, why: `🤝 달력에 적은 도움 '${e.text}'${e.note ? ` (${e.note})` : ''} 1건으로 별 1개` })));
  const birthdays = birthdaysIn(from, to);
  const ddays = events.filter(e => e.dday && e.date > to).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2)
    .map(e => ({ text: e.text, who: name(e.who), days: Math.round((new Date(`${e.date}T00:00:00Z`) - new Date(`${issue}T00:00:00Z`)) / 864e5) }));
  const articles = familyArticles_({ posts: weekPosts, events: weekEvents, trips: weekTrips, birthdays, ddays, kings });
  return {
    v: FAMILY_NEWS_V, issue, from, to, made: Date.now(),
    headline: articles.length ? articles[0].title : '[조용한 한 주] 기록 없이 지나간 일주일… "이번 주엔 일상을 함께 남겨요"',
    kings, awards, articles,
    events: weekEvents, posts: weekPosts.map(({ talk, ...p }) => p), trips: weekTrips, birthdays, next, // 댓글 글은 기사로만 (뉴스 파일이 캐시 한 칸을 넘지 않게)
  };
}
// 받침이 있으면 앞 글자, 없으면 뒤 글자 (은/는, 이/가, 을/를, 과/와). 한글이 아니면 뒤 글자
const josa_ = (w, pair) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? pair[0] : pair[1]); };
const quote_ = (t, n = 40) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const WEEKDAY_ = ['일', '월', '화', '수', '목', '금', '토'];
const dayName_ = ymd => { const [, m, d] = ymd.split('-').map(Number); return `${m}월 ${d}일(${WEEKDAY_[new Date(`${ymd}T00:00:00Z`).getUTCDay()]})`; };
// 글·댓글의 목소리: 낱말로 가늠 (한 글이 여러 목소리에 들 수 있음). 분위기 = 일상 글에 쓰는 꾸밈말
const VOICES_ = [['웃음', /ㅋ|ㅎㅎ|하하|웃겨|웃기|재밌|재미/, '즐거운'], ['칭찬', /최고|멋져|멋지|멋있|예쁘|이쁘|귀여|잘했|대단|훌륭|짱|굿|👍/, '뿌듯한'],
  ['사랑', /사랑|♥|❤|💕|😍|보고 ?싶/, '따뜻한'], ['응원', /화이팅|파이팅|힘내|응원|할 수 있|홧팅/, '힘찬'],
  ['부러움', /부럽|나도|가고 ?싶|먹고 ?싶|하고 ?싶/, '설레는'], ['걱정', /괜찮|조심|아프|걱정|힘들|속상|슬퍼/, '마음 쓰이는']];
const voicesOf_ = t => VOICES_.filter(([, re]) => re.test(String(t || '')));
const toneOf_ = t => (voicesOf_(t)[0] || [, , '소소한'])[2];
// 댓글 묶음 → [[목소리, 건수, [댓글…]]] 많은 순
function tallyVoices_(talk) {
  const by = {};
  talk.forEach(c => voicesOf_(c.text).forEach(([v]) => (by[v] = by[v] || []).push(c)));
  return Object.entries(by).map(([v, cs]) => [v, cs.length, cs]).sort((a, b) => b[1] - a[1]);
}
// 지난주 기록을 살펴 기사로: 중요한 것부터 (여행 → 생일 → D-Day → 일상 → 일상 글 → 여론 → 달력 → 이번 주 왕). 맨 앞 기사 제목이 1면 헤드라인
function familyArticles_({ posts, events, trips, birthdays, ddays, kings }) {
  const out = [], add = (tag, title, body) => out.push({ tag, title, body });
  for (const t of trips) {
    const who = t.members.length > 1 ? `${t.members.join('·')} 등 ${t.members.length}명` : t.members[0] || '가족', where = t.place ? `${t.place}에서` : '';
    add('여행', `[여행] ${t.place ? `${quote_(t.place, 14)}에 간 ` : ''}가족, '${quote_(t.title, 24)}' 여행 다녀와`,
      `${josa_(who, '이가')} ${dayName_(t.start)}${t.end !== t.start ? `부터 ${dayName_(t.end)}까지` : ''} ${where} '${quote_(t.title, 30)}' 여행을 다녀왔다.` +
      (t.photos ? ` 이번 여행에서 남긴 사진은 모두 ${t.photos}장으로, 가족들의 즐거운 표정이 고스란히 담긴 것으로 알려졌다.` : '') +
      (t.story ? ` 여행기에는 "${quote_(t.story, 60)}"라는 소감이 적혀 있었다.` : ' 자세한 여행 이야기는 여행기록에서 확인할 수 있다.'));
  }
  for (const b of birthdays) add('생일', `[축하] ${b.who} 생일 맞아… "축하해!" 가족 축하 이어져`, `${dayName_(b.date)}은 ${b.who}의 생일이었다. 가족들은 한마음으로 ${josa_(b.who, '을를')} 축하하며 뜻깊은 하루를 보낸 것으로 전해졌다.`);
  const hit = events.filter(e => e.dday);
  for (const e of hit) add('D-Day', `[D-Day] 손꼽아 기다린 '${quote_(e.text, 20)}', 드디어 그날`, `${josa_(e.who, '이가')} D-Day로 정해 두고 기다려 온 '${quote_(e.text, 30)}' 날이 ${dayName_(e.date)} 마침내 찾아왔다. 오랜 기다림 끝에 맞은 날인 만큼 가족들의 관심이 집중됐다.`);
  if (ddays.length) add('D-Day', `[카운트다운] '${quote_(ddays[0].text, 20)}' D-${ddays[0].days}… 기대감 커져`,
    ddays.map(d => `${josa_(d.who, '이가')} 기다리는 '${quote_(d.text, 30)}'까지는 이제 ${d.days}일 남았다.`).join(' ') + ' 가족들의 기대감도 점점 높아지고 있다.');
  if (posts.length) {
    const by = {}; posts.forEach(p => { by[p.who] = (by[p.who] || 0) + 1; });
    const [best, n] = Object.entries(by).sort((a, b) => b[1] - a[1])[0], hot = posts.slice().sort((a, b) => b.comments - a.comments)[0];
    add('일상', `[일상] 한 주간 사진 ${posts.length}장… 가장 부지런한 기록은 ${best}`,
      `지난주 일상기록에는 모두 ${posts.length}장의 사진이 올라왔다. ${Object.keys(by).length}명의 가족이 일상을 나눴고, 그중 ${josa_(best, '이가')} ${n}장으로 가장 활발하게 기록을 남겼다.` +
      (hot.comments ? ` 특히 ${hot.who}의 "${quote_(hot.caption || '사진', 30)}" 게시물에는 댓글 ${hot.comments}개가 달리며 가장 큰 관심을 모았다.` : hot.caption ? ` ${josa_(hot.who, '은는')} "${quote_(hot.caption, 30)}"라는 글과 함께 사진을 올렸다.` : ''));
  }
  // 가족이 직접 쓴 일상 글: 댓글 많은 순으로 3개까지, 글 분위기와 댓글 반응을 함께
  for (const p of posts.filter(p => p.caption).sort((a, b) => b.comments - a.comments).slice(0, 3)) {
    const tone = toneOf_(p.caption), [top] = tallyVoices_(p.talk), first = p.talk[0];
    add('일상', `[일상] ${p.who} "${quote_(p.caption, 18)}"… ${tone} 하루 기록`,
      `${dayName_(p.date)}, ${josa_(p.who, '은는')} 일상기록에 "${quote_(p.caption, 60)}"라고 적었다. 글에서는 ${tone} 분위기가 묻어났다.` +
      (!p.comments ? ' 아직 댓글이 달리지 않아 가족들의 첫 반응을 기다리고 있다.'
        : ` 이 글에는 댓글 ${p.comments}개가 달렸으며${top ? ` 주로 ${top[0]} 반응이었다` : ' 소소한 대화가 오갔다'}.` +
          ` ${josa_((top ? top[2][0] : first).who, '은는')} "${quote_((top ? top[2][0] : first).text, 30)}"라는 댓글을 남겼다.`));
  }
  // 여론: 지난주 일상에 달린 댓글 전체에서 어떤 목소리가 많았나
  const talk = posts.flatMap(p => p.talk);
  if (talk.length) {
    const voices = tallyVoices_(talk), [v, n, cs] = voices[0] || [];
    add('여론', v ? `[여론] 가족 댓글 ${talk.length}개 분석… "${v}" 목소리 가장 커` : `[여론] 가족 댓글 ${talk.length}개… 소소한 대화 이어져`,
      `지난주 일상기록에 달린 댓글 ${talk.length}개를 살펴봤다. ` +
      (v ? `${voices.map(([x, k]) => `${x} ${k}건`).join(', ')} 순으로 나타났으며, 가장 많이 들린 목소리는 ${josa_(v, ['으로', '로'])} 전체 댓글의 ${Math.round(n / talk.length * 100)}%를 차지했다. ` +
          cs.slice(0, 2).map(c => `${josa_(c.who, '은는')} "${quote_(c.text, 30)}"`).join(', ') + `라고 말했다.` +
          (voices.some(([x]) => x === '걱정') && v !== '걱정' ? ' 한편 걱정하는 목소리도 있어 서로 살피는 마음이 엿보였다.' : '')
        : `특정한 반응이 두드러지기보다는 "${quote_(talk[0].text, 30)}" 같은 일상 대화가 오갔다.`));
  }
  const helped = events.filter(e => e.help);
  if (helped.length) add('도움', `[미담] 지난주 가족 도움 ${helped.length}건… "고마워요" 별 ⭐ 선물`,
    helped.slice(0, 4).map(e => `${dayName_(e.date)} ${josa_(e.who, '은는')} '${quote_(e.text, 20)}'${e.note ? `(${quote_(e.note, 40)})` : ''}로 가족을 도왔다.`).join(' ') +
    ` 도움을 준 가족에게는 한 건마다 별 1개씩이 주어졌다.`);
  const plain = events.filter(e => !e.dday);
  if (plain.length) {
    const per = {}; plain.forEach(e => { per[e.date] = (per[e.date] || 0) + 1; });
    const [busy, k] = Object.entries(per).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    add('달력', `[생활] 지난주 일정 ${plain.length}건… 가장 바빴던 날은 ${dayName_(busy)}`,
      `가족 달력에는 지난 한 주 동안 ${plain.length}건의 일정이 기록됐다. ${plain.slice(0, 3).map(e => `'${quote_(e.text, 16)}'`).join(', ')} 등이 이어졌으며,` +
      (k > 1 ? ` 특히 ${dayName_(busy)}에는 일정이 ${k}건이나 몰려 가장 바쁜 하루를 보냈다.` : ' 하루에 한 건씩 차분하게 일정을 소화했다.'));
  }
  if (kings.length) add('왕', `[인물] 이번 주 ${kings.map(k => k.title).join('·')} 발표… 별 ⭐ 1개씩`,
    kings.map(k => `${k.title}은 ${k.who.join('·')}(${k.what})`).join(', ') + '. 왕에 오른 가족에게는 왕마다 별 1개씩이 주어졌다. 다음 주에는 누가 왕관을 쓸지 관심이 모인다.');
  return out;
}

function loadHolidays_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('holidays');
  if (hit) return JSON.parse(hit);
  const out = {};
  try {
    const ics = UrlFetchApp.fetch(HOLIDAY_ICS).getContentText().replace(/\r?\n[ \t]/g, ''); // 접힌 줄 펴기
    for (const ev of ics.split('BEGIN:VEVENT').slice(1)) {
      const date = (ev.match(/^DTSTART;VALUE=DATE:(\d{4})(\d{2})(\d{2})/m) || []).slice(1).join('-');
      const name = ((ev.match(/^SUMMARY:(.*)$/m) || [])[1] || '').trim().replace(/^쉬는 날 (.+)$/, '$1 대체공휴일');
      if (!date || !name || !/^DESCRIPTION:공휴일/m.test(ev)) continue; // 어버이날 같은 기념일은 빼기
      out[date] = out[date] ? `${out[date]}, ${name}` : name;
    }
  } catch (err) {
    return {}; // 공휴일을 못 불러와도 달력은 보이게 (캐시 안 함 → 다음에 다시 시도)
  }
  cache.put('holidays', JSON.stringify(out), 6 * 60 * 60);
  return out;
}

// 처음 한 번 Apps Script 편집기에서 실행해 '외부 주소 접속' 권한을 허용하는 용도
function authorizeHolidays() {
  CacheService.getScriptCache().remove('holidays');
  Logger.log(JSON.stringify(loadHolidays_()));
}

// 일상기록: 사진은 내 Drive '곰김중무-일상기록' 폴더(비공개)에, 글·댓글은 JSON 파일 하나에.
// posts: [{ id, user, fileId, caption, created, comments: [{ id, user, text, created }] }]
// 사진은 공개 링크 없이 이 스크립트를 거쳐서만 보여줌
const MAX_DAILY_PHOTO_CHARS = 4 * 1024 * 1024; // 브라우저에서 긴 변 1600px JPEG로 줄여 보냄
const MAX_CAPTION = 150;
const MAX_COMMENT = 100;
const postFile_ = () => jsonFile_('POST_FILE_ID', '곰김중무-일상기록.json', '[]');
const loadPosts_ = () => readJson_(postFile_, 'json:posts', '[]');
const savePosts_ = posts => writeJson_(postFile_, 'json:posts', posts);

function dailyFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('DAILY_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  const folder = dataFolder_().createFolder('곰김중무-일상기록');
  props.setProperty('DAILY_FOLDER_ID', folder.getId());
  return folder;
}

function findPost_(posts, id) {
  const post = posts.find(p => p.id === id);
  if (!post) throw new Error('지워졌거나 없는 글이에요');
  return post;
}
const canEdit_ = (user, owner) => user === owner || ADMINS.includes(user); // 본인 또는 아빠·엄마

function dailyPhoto_({ id }) {
  const post = findPost_(loadPosts_(), id);
  return 'data:image/jpeg;base64,' + Utilities.base64Encode(DriveApp.getFileById(post.fileId).getBlob().getBytes());
}

function addPost_({ user, caption, photo }) {
  if (typeof photo !== 'string' || !photo.startsWith('data:image/jpeg;base64,') || photo.length > MAX_DAILY_PHOTO_CHARS) {
    throw new Error('사진 형식이 올바르지 않아요');
  }
  const blob = Utilities.newBlob(Utilities.base64Decode(photo.split(',')[1]), 'image/jpeg', `${user}-${Date.now()}.jpg`);
  const file = dailyFolder_().createFile(blob);
  return withLock_(() => {
    const posts = loadPosts_();
    posts.unshift({ id: Utilities.getUuid(), user, fileId: file.getId(), caption: String(caption || '').trim().slice(0, MAX_CAPTION), created: Date.now(), comments: [] });
    return savePosts_(posts);
  });
}

function deletePost_({ user, id }) {
  return withLock_(() => {
    const posts = loadPosts_(), post = findPost_(posts, id);
    if (!canEdit_(user, post.user)) throw new Error('내가 올린 사진만 지울 수 있어요');
    try { DriveApp.getFileById(post.fileId).setTrashed(true); } catch (err) {} // 사진 파일이 이미 없어도 글은 지움
    return savePosts_(posts.filter(p => p.id !== id));
  });
}

// 여행기록: [{ id, user, title, place, start, end, members: [아이디], story, photos: [fileId], created }]
// 사진은 일상기록과 같은 비공개 Drive 폴더에, 이 스크립트를 거쳐서만 보여줌
const MAX_TRIP_STORY = 3000;
// 날짜별 일정·블로그: days = [{ date, plan, story, stay, stayCost, receipts: { stay: 파일 id } }]
// 이동수단: rides = [{ id, kind: rent|flight|train, date, dep, arr, info, cost, receipt: 파일 id }]
const DAY_KINDS = ['stay', 'rent', 'flight', 'train'], RIDE_KINDS = ['rent', 'flight', 'train'];
const MAX_DAYS = 31, MAX_PLAN = 1000, MAX_RIDES = 40;
const MAX_RECEIPT_CHARS = 8 * 1024 * 1024; // 사진은 브라우저에서 줄여 보내고, PDF 는 약 6MB 까지
const cost_ = v => Math.max(0, Math.min(1e9, Math.round(Number(v) || 0)));
const time_ = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')) ? String(v) : '';
const isDate_ = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const receiptIds_ = trip => (trip.days || []).flatMap(d => Object.values(d.receipts || {})).concat((trip.rides || []).map(r => r.receipt).filter(Boolean));
// 예전엔 렌트·비행기·기차를 날짜 칸 안에 적었음 → 이동수단 목록으로 바꿔 읽음 (id = 날짜-종류, 화면도 같은 규칙)
const legacyRides_ = days => (days || []).flatMap(d => RIDE_KINDS.filter(k => d[k]).map(k => ({
  id: `${d.date}-${k}`, kind: k, date: d.date, dep: d[k + 'Dep'] || '', arr: d[k + 'Arr'] || '', info: d[k + 'Info'] || '', cost: d[k + 'Cost'] || 0, receipt: (d.receipts || {})[k] || '' })));
const ridesOf_ = trip => trip.rides || legacyRides_(trip.days);
// 보낸 일정 중 여행 기간 안의 날만 남기고, 영수증은 서버에 있던 것을 그대로 이어 붙임 (영수증은 따로 올림)
function cleanDays_(days, start, end, oldDays) {
  const old = {};
  (oldDays || []).forEach(d => { old[d.date] = d; });
  const seen = {};
  return (Array.isArray(days) ? days : []).filter(d => d && isDate_(d.date) && d.date >= start && d.date <= end && !seen[d.date] && (seen[d.date] = true))
    .slice(0, MAX_DAYS).map(d => {
      const had = old[d.date] && old[d.date].receipts && old[d.date].receipts.stay;
      return { date: d.date, plan: String(d.plan || '').slice(0, MAX_PLAN), story: String(d.story || '').slice(0, MAX_TRIP_STORY),
        stay: String(d.stay || '').trim().slice(0, 40), stayCost: cost_(d.stayCost), receipts: had ? { stay: had } : {} };
    });
}
function cleanRides_(rides, start, end, oldRides) {
  const old = {};
  (oldRides || []).forEach(r => { old[r.id] = r; });
  const seen = {};
  return (Array.isArray(rides) ? rides : []).filter(r => r && RIDE_KINDS.includes(r.kind) && /^[\w-]{1,40}$/.test(String(r.id)) && !seen[r.id] && (seen[r.id] = true))
    .slice(0, MAX_RIDES).map(r => ({ id: String(r.id), kind: r.kind, date: isDate_(r.date) && r.date >= start && r.date <= end ? r.date : '',
      dep: time_(r.dep), arr: time_(r.arr), info: String(r.info || '').trim().slice(0, 100), cost: cost_(r.cost), receipt: (old[r.id] && old[r.id].receipt) || '' }));
}
const trash_ = id => { try { DriveApp.getFileById(id).setTrashed(true); } catch (err) {} };
const MAX_TRIP_PHOTOS = 100; // 날짜별 블로그로 사진이 늘어서 넉넉히
const tripFile_ = () => jsonFile_('TRIP_FILE_ID', '곰김중무-여행기록.json', '[]');
const loadTrips_ = () => readJson_(tripFile_, 'json:trips', '[]');
const saveTrips_ = trips => writeJson_(tripFile_, 'json:trips', trips);
// 달력용: 여행 기간만 (이야기·사진 목록은 빼고)
const tripSummaries_ = () => loadTrips_().map(({ id, title, place, start, end }) => ({ id, title, place, start, end }));
function findTrip_(trips, id) {
  const trip = trips.find(t => t.id === id);
  if (!trip) throw new Error('지워졌거나 없는 여행이에요');
  return trip;
}

function saveTrip_({ user, id, title, place, start, end, members, story, days, rides }) {
  title = String(title || '').trim().slice(0, 40);
  if (!title) throw new Error('여행 이름을 적어주세요');
  const date = /^\d{4}-\d{2}-\d{2}$/;
  if (!date.test(String(start)) || !date.test(String(end || start))) throw new Error('날짜를 골라주세요');
  if (String(end || start) < start) throw new Error('끝나는 날이 시작하는 날보다 빨라요');
  const fields = { title, place: String(place || '').trim().slice(0, 40), start, end: end || start,
    members: (Array.isArray(members) ? members : []).filter(m => MEMBERS.includes(m)),
    story: String(story || '').slice(0, MAX_TRIP_STORY) };
  return withLock_(() => {
    const trips = loadTrips_();
    if (id) { // 고치기는 가족 누구나
      const trip = findTrip_(trips, id);
      const before = receiptIds_(trip), oldRides = ridesOf_(trip);
      Object.assign(trip, fields, { days: cleanDays_(days, fields.start, fields.end, trip.days), rides: cleanRides_(rides, fields.start, fields.end, oldRides) });
      const kept = receiptIds_(trip);
      before.filter(f => !kept.includes(f)).forEach(trash_); // 빠진 날·지운 이동수단의 영수증은 휴지통으로
      const left = {};
      trip.days.forEach(d => { left[d.date] = true; });
      Object.keys(trip.photoDate || {}).forEach(f => { if (!left[trip.photoDate[f]]) delete trip.photoDate[f]; }); // 빠진 날의 사진은 날짜 없는 사진으로
    } else trips.push({ id: Utilities.getUuid(), user, ...fields, days: cleanDays_(days, fields.start, fields.end), rides: cleanRides_(rides, fields.start, fields.end), photos: [], created: Date.now() });
    return saveTrips_(trips);
  });
}

function deleteTrip_({ user, id }) {
  return withLock_(() => {
    const trips = loadTrips_(), trip = findTrip_(trips, id);
    if (!canEdit_(user, trip.user)) throw new Error('만든 사람과 아빠·엄마만 지울 수 있어요');
    trip.photos.concat(receiptIds_(trip)).forEach(trash_);
    return saveTrips_(trips.filter(t => t.id !== id));
  });
}

// 사진은 한 장씩 올림 (요청 하나에 큰 사진 여러 장을 담지 않게). 가족 누구나 추가 가능, 지우기는 만든 사람·아빠·엄마 (여행 지우기도)
// date 를 주면 그날 블로그에 붙음 (trip.photoDate[파일 id] = 날짜)
function addTripPhoto_({ user, id, photo, date }) {
  if (typeof photo !== 'string' || !photo.startsWith('data:image/jpeg;base64,') || photo.length > MAX_DAILY_PHOTO_CHARS) {
    throw new Error('사진 형식이 올바르지 않아요');
  }
  const check = findTrip_(loadTrips_(), id);
  if (check.photos.length >= MAX_TRIP_PHOTOS) throw new Error(`사진은 여행마다 ${MAX_TRIP_PHOTOS}장까지예요`);
  const file = dailyFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(photo.split(',')[1]), 'image/jpeg', `trip-${user}-${Date.now()}.jpg`));
  return withLock_(() => {
    const trips = loadTrips_();
    const trip = findTrip_(trips, id);
    trip.photos.push(file.getId());
    if (date && (trip.days || []).some(d => d.date === date)) (trip.photoDate = trip.photoDate || {})[file.getId()] = date;
    return saveTrips_(trips);
  });
}

// 영수증: 날짜·종류(숙소/렌트/비행기/기차)마다 한 장. 새로 올리면 예전 것은 휴지통으로
// 영수증: 숙소는 날짜마다(date + kind 'stay'), 이동수단은 하나마다(ride) 한 장. 새로 올리면 예전 것은 휴지통으로. 가족 누구나
function receiptSlot_(trip, { date, kind, ride }) {
  if (ride) { const r = (trip.rides || []).find(x => x.id === ride); return r && { get: () => r.receipt, set: f => { r.receipt = f; } }; }
  const day = DAY_KINDS.includes(kind) && (trip.days || []).find(d => d.date === date); // 예전 날짜 칸 이동수단 영수증도 지울 수 있게
  return day && { get: () => (day.receipts || {})[kind], set: f => { day.receipts = day.receipts || {}; if (f) day.receipts[kind] = f; else delete day.receipts[kind]; } };
}
function addTripReceipt_({ user, id, date, kind, ride, file }) {
  const m = typeof file === 'string' && file.length <= MAX_RECEIPT_CHARS && /^data:(image\/jpeg|application\/pdf);base64,/.exec(file);
  if (!m) throw new Error('영수증은 사진이나 PDF(6MB까지)만 올릴 수 있어요');
  if (!ride && kind !== 'stay') throw new Error('알 수 없는 영수증이에요');
  if (!receiptSlot_(findTrip_(loadTrips_(), id), { date, kind, ride })) throw new Error('영수증을 붙일 곳이 없어요');
  const blob = Utilities.newBlob(Utilities.base64Decode(file.split(',')[1]), m[1], `receipt-${ride || date + '-' + kind}-${Date.now()}.${m[1] === 'application/pdf' ? 'pdf' : 'jpg'}`);
  const fileId = dailyFolder_().createFile(blob).getId();
  return withLock_(() => {
    const trips = loadTrips_(), slot = receiptSlot_(findTrip_(trips, id), { date, kind, ride });
    if (!slot) { trash_(fileId); throw new Error('영수증을 붙일 곳이 없어요'); }
    if (slot.get()) trash_(slot.get());
    slot.set(fileId);
    return saveTrips_(trips);
  });
}
function tripReceipt_({ id, fileId }) {
  if (!receiptIds_(findTrip_(loadTrips_(), id)).includes(fileId)) throw new Error('없는 영수증이에요'); // 여행에 있는 영수증만 꺼내 줌
  const blob = DriveApp.getFileById(fileId).getBlob();
  return `data:${blob.getContentType()};base64,${Utilities.base64Encode(blob.getBytes())}`;
}
function deleteTripReceipt_({ user, id, date, kind, ride }) {
  return withLock_(() => {
    const trips = loadTrips_(), slot = receiptSlot_(findTrip_(trips, id), { date, kind, ride });
    if (!slot || !slot.get()) throw new Error('없는 영수증이에요');
    trash_(slot.get());
    slot.set('');
    return saveTrips_(trips);
  });
}

function tripPhoto_({ id, fileId }) {
  if (!findTrip_(loadTrips_(), id).photos.includes(fileId)) throw new Error('없는 사진이에요'); // 여행에 있는 사진만 꺼내 줌
  return 'data:image/jpeg;base64,' + Utilities.base64Encode(DriveApp.getFileById(fileId).getBlob().getBytes());
}

function deleteTripPhoto_({ user, id, fileId }) {
  return withLock_(() => {
    const trips = loadTrips_(), trip = findTrip_(trips, id);
    if (!canEdit_(user, trip.user)) throw new Error('만든 사람과 아빠·엄마만 사진을 지울 수 있어요');
    if (!trip.photos.includes(fileId)) throw new Error('없는 사진이에요');
    try { DriveApp.getFileById(fileId).setTrashed(true); } catch (err) {}
    trip.photos = trip.photos.filter(f => f !== fileId);
    if (trip.photoDate) delete trip.photoDate[fileId];
    return saveTrips_(trips);
  });
}

function addComment_({ user, id, text }) {
  text = String(text || '').trim().slice(0, MAX_COMMENT);
  if (!text) throw new Error('댓글을 적어주세요');
  return withLock_(() => {
    const posts = loadPosts_();
    findPost_(posts, id).comments.push({ id: Utilities.getUuid(), user, text, created: Date.now() });
    return savePosts_(posts);
  });
}

function deleteComment_({ user, id, commentId }) {
  return withLock_(() => {
    const posts = loadPosts_(), post = findPost_(posts, id);
    const c = post.comments.find(c => c.id === commentId);
    if (!c) return posts;
    if (!canEdit_(user, c.user)) throw new Error('내가 쓴 댓글만 지울 수 있어요');
    post.comments = post.comments.filter(c => c.id !== commentId);
    return savePosts_(posts);
  });
}

// 3D 정원 같이 접속(Firebase Realtime Database): 가족 비밀번호를 확인한 사람에게만 Firebase 출입증(custom token, 1시간)을 만들어 줌.
// 스크립트 속성 FIREBASE_SA_EMAIL·FIREBASE_SA_KEY = Firebase 서비스 계정의 client_email·private_key (코드·GitHub에 넣지 않음)
// 출입증에 family: true 를 넣어 두고, firebase.rules.json 이 그걸 보고 읽기·쓰기를 허락함
function gardenToken_(user) {
  const props = PropertiesService.getScriptProperties(), email = props.getProperty('FIREBASE_SA_EMAIL'), key = props.getProperty('FIREBASE_SA_KEY');
  if (!email || !key) throw new Error('정원 같이 접속이 아직 설정되지 않았어요');
  const now = Math.floor(Date.now() / 1000), b64 = s => Utilities.base64EncodeWebSafe(s).replace(/=+$/, '');
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64(JSON.stringify({ iss: email, sub: email, aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid: user, claims: { family: true } }));
  const sig = b64(Utilities.computeRsaSha256Signature(head + '.' + claim, key.replace(/\\n/g, '\n'))); // 키를 붙여 넣을 때 줄바꿈이 \n 글자로 들어와도 됨
  return head + '.' + claim + '.' + sig;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

