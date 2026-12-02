// 로그인: 누구인지 고르고 그 사람 비밀번호를 입력. 맞으면 이 기기(브라우저/홈 화면 앱)에 저장하고 모든 요청에 같이 보냄.
// 진짜 검사·권한 확인은 Apps Script(PASSWORDS 스크립트 속성)가 함. 이 화면은 입력받는 문일 뿐.
const AUTH = { user: 'familyUser', key: 'familyKey', admin: 'familyAdmin' };
let unlock;
const unlocked = new Promise(ok => { unlock = ok; });
const me = () => localStorage.getItem(AUTH.user);
const isAdmin = () => localStorage.getItem(AUTH.admin) === '1'; // 화면 표시용. 실제 권한은 서버가 확인
const memberName = id => (MEMBERS.find(([m]) => m === id) || [, id])[1];

// text/plain 이라 CORS 사전 요청 없이 Apps Script로 보낼 수 있음
const post = body => fetch(API_URL, { method: 'POST', body: JSON.stringify(body) }).then(r => r.json());

function logout() {
  Object.values(AUTH).forEach(k => localStorage.removeItem(k));
  location.reload();
}

// 페이지에서 서버를 부를 때 쓰는 함수. 로그인이 끝날 때까지 기다렸다가 보냄.
async function api(body) {
  await unlocked;
  const out = await post({ ...body, user: me(), key: localStorage.getItem(AUTH.key) });
  if (out.auth === false) logout(); // 비밀번호가 바뀐 경우
  if (!out.ok) throw new Error(out.error);
  return out;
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
