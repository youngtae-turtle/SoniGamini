// 로그인: 누구인지 고르고 그 사람 비밀번호를 입력. 맞으면 이 기기(브라우저/홈 화면 앱)에 저장하고 모든 요청에 같이 보냄.
// 진짜 검사·권한 확인은 Apps Script(PASSWORDS 스크립트 속성)가 함. 이 화면은 입력받는 문일 뿐.
const AUTH = { user: 'familyUser', key: 'familyKey', admin: 'familyAdmin' };
let unlock;
const unlocked = new Promise(ok => { unlock = ok; });
const me = () => localStorage.getItem(AUTH.user);
const isAdmin = () => localStorage.getItem(AUTH.admin) === '1'; // 화면 표시용. 실제 권한은 서버가 확인
const memberName = id => (MEMBERS.find(([m]) => m === id) || [, id])[1];

// text/plain 이라 CORS 사전 요청 없이 Apps Script로 보낼 수 있음
// ms 를 주면 그 시간 안에 답이 없을 때 요청을 끊음
const post = (body, ms) => {
  const ctl = new AbortController(), timer = ms && setTimeout(() => ctl.abort(), ms);
  return fetch(API_URL, { method: 'POST', body: JSON.stringify(body), signal: ctl.signal }).then(r => r.json()).finally(() => clearTimeout(timer));
};
// 읽기만 하는 요청: 서버가 가끔 멈칫해도 '불러오는 중…'에 갇히지 않게 20초 제한 + 한 번 더 시도
// (저장·업로드는 다시 보내면 두 번 저장될 수 있고, 큰 파일은 오래 걸려서 제한을 두지 않음)
const READS = ['ping', 'load', 'daily-list', 'daily-photo', 'translate', 'trip-list', 'trip-photo', 'trip-receipt', 'news', 'family-news', 'house'];

// 서버(Apps Script)는 답이 2~3초 걸려서, 마지막으로 받은 목록을 이 기기에 저장해 두고 화면을 먼저 그림
const CACHED = ['load', 'daily-list', 'trip-list', 'news', 'family-news', 'house'];
const cacheGet = action => { try { return JSON.parse(localStorage.getItem(`cache:${action}`)); } catch { return null; } };
const cachePut = (action, v) => { try { localStorage.setItem(`cache:${action}`, JSON.stringify(v)); } catch {} }; // 저장 공간이 꽉 차면 그냥 안 함

function logout() {
  Object.values(AUTH).forEach(k => localStorage.removeItem(k));
  CACHED.forEach(a => localStorage.removeItem(`cache:${a}`)); // 같은 기기를 쓰는 다음 사람에게 남기지 않음
  location.reload();
}

// 페이지에서 서버를 부를 때 쓰는 함수. 로그인이 끝날 때까지 기다렸다가 보냄.
async function api(body) {
  await unlocked;
  const read = READS.includes(body.action), send = () => post({ ...body, user: me(), key: localStorage.getItem(AUTH.key) }, read ? 20000 : 0);
  let out;
  try { out = await send(); } catch (err) { if (!read) throw err; out = await send(); }
  if (out.auth === false) logout(); // 비밀번호가 바뀐 경우
  if (!out.ok) throw new Error(out.error);
  if (CACHED.includes(body.action)) cachePut(body.action, out);
  else { // 저장·삭제 결과로 받은 최신 목록도 저장본에 반영 (다른 화면으로 가도 옛것이 안 보이게)
    const load = cacheGet('load'), list = cacheGet('daily-list');
    if (load && (out.profiles || out.events || out.trips)) cachePut('load', { ...load, ...(out.profiles && { profiles: out.profiles }), ...(out.events && { events: out.events }), ...(out.trips && { trips: out.trips }) });
    if (list && (out.profiles || out.posts)) cachePut('daily-list', { ...list, ...(out.profiles && { profiles: out.profiles }), ...(out.posts && { posts: out.posts }) });
    const trips = cacheGet('trip-list');
    if (trips && out.trips) cachePut('trip-list', { ...trips, trips: out.trips });
    const house = cacheGet('house');
    if (house && out.house) cachePut('house', { ...house, house: out.house });
  }
  return out;
}

// 저장본이 있으면 바로 show(저장본), 서버 답이 오면 show(새 데이터) 한 번 더
async function cachedApi(action, show) {
  const old = cacheGet(action);
  if (old) show(old);
  const out = await api({ action });
  show(out);
  return out;
}

// 처음 화면·우리집 말고 모든 페이지 왼쪽 위에 뒤로가기. 이 사이트에서 왔으면 그 화면으로, 아니면(바로 열었을 때) 윗단계로
if (!/(^|\/)(index\.html)?$/.test(location.pathname) && !/dreamhouse\.html$/.test(location.pathname)) {
  const back = Object.assign(document.createElement('a'), {
    href: /(ladder|roulette)\.html$/.test(location.pathname) ? 'games.html' : './',
    textContent: '←', title: '뒤로가기', ariaLabel: '뒤로가기',
    onclick: e => { if (document.referrer.startsWith(location.origin) && history.length > 1) { e.preventDefault(); history.back(); } },
  });
  back.style.cssText = 'position:absolute;top:.75rem;left:.75rem;z-index:50;width:2.6rem;height:2.6rem;display:grid;place-items:center;font:700 1.6rem/1 sans-serif;color:#4a3b2a;background:#FFD43B;border:2px solid #4a3b2a;border-radius:50%;text-decoration:none;';
  document.body.append(back);
}

if (me() && localStorage.getItem(AUTH.key)) unlock();
else {
  const gate = document.createElement('div');
  gate.innerHTML = `
    <style>
      #gate { position: fixed; inset: 0; z-index: 99; background: #FFF6CC; display: grid; place-items: center; font-family: 'Gaegu', sans-serif; color: #4a3b2a; }
      #gate form, #gate .who { display: flex; flex-direction: column; gap: .75rem; width: min(85vw, 320px); text-align: center; }
      #gate h2 { font-size: 2.6rem; margin: 0; }
      #gate input { font: inherit; font-size: 1.4rem; padding: .5rem .75rem; border: 2px solid #4a3b2a; border-radius: .75rem; text-align: center; }
      #gate button { font: inherit; font-size: 1.5rem; padding: .4rem; border: 2px solid #4a3b2a; border-radius: 999px; background: #FFD43B; color: #4a3b2a; cursor: pointer; }
      #gate button.plain { background: none; border: 0; font-size: 1.2rem; text-decoration: underline; }
      #gate button:disabled { opacity: .6; }
      #gate label, #gate .who p { font-size: 1.5rem; margin: 0; }
      #gate [hidden] { display: none; }
      #gate form p { margin: 0; font-size: 1.2rem; min-height: 1.4em; }
    </style>
    <div id="gate">
      <div class="who">
        <h2>곰김중무</h2>
        <p>누구인가요?</p>
        ${MEMBERS.map(([id, name]) => `<button type="button" data-id="${id}">${name}</button>`).join('')}
      </div>
      <form hidden>
        <h2>곰김중무</h2>
        <label for="gate-key"></label>
        <input id="gate-key" type="password" autocomplete="current-password" required>
        <button type="submit">들어가기</button>
        <button type="button" class="plain">다른 사람 고르기</button>
        <p role="alert"></p>
      </form>
    </div>`;
  document.body.append(gate);
  const who = gate.querySelector('.who'), form = gate.querySelector('form'), input = form.querySelector('input'),
        label = form.querySelector('label'), msg = form.querySelector('p'), btn = form.querySelector('[type=submit]');
  let picked;
  who.onclick = e => {
    if (!e.target.dataset.id) return;
    picked = e.target.dataset.id;
    label.textContent = `${memberName(picked)} 비밀번호를 입력해주세요`;
    msg.textContent = input.value = '';
    who.hidden = true; form.hidden = false;
    input.focus();
  };
  form.querySelector('.plain').onclick = () => { form.hidden = true; who.hidden = false; };
  form.onsubmit = async e => {
    e.preventDefault();
    btn.disabled = true;
    msg.textContent = '확인하는 중…';
    try {
      const out = await post({ action: 'ping', user: picked, key: input.value });
      if (!out.ok) throw new Error(out.error);
      localStorage.setItem(AUTH.user, picked);
      localStorage.setItem(AUTH.key, input.value);
      localStorage.setItem(AUTH.admin, out.admin ? '1' : '0');
      gate.remove();
      unlock();
    } catch (err) {
      msg.textContent = err.message || '연결하지 못했어요';
      input.select();
    } finally {
      btn.disabled = false;
    }
  };
}
