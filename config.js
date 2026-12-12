// apps-script/Code.gs 웹 앱 배포 URL (모든 페이지 공용)
const API_URL = 'https://script.google.com/macros/s/AKfycbye_N1yFCk1X8ji0tTcEprtuJUFShcuJDMWgrXB78gHnNzvwdMicq6_-wI7P31m9JC-NQ/exec';
// 가족 구성원 [아이디, 이름] — apps-script/Code.gs 의 MEMBERS 와 아이디가 같아야 함
const MEMBERS = [['dad', '아빠'], ['mom', '엄마'], ['daughter1', '소은'], ['daughter2', '가민']];
// 3D 정원 같이 접속: Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹)의 firebaseConfig 를 그대로 (공개돼도 되는 값). null 이면 혼자 노는 정원
const FIREBASE = null;
