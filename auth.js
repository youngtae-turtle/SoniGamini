// 가족 비밀번호: 처음 한 번 입력하면 이 기기(브라우저/홈 화면 앱)에 저장하고, 모든 요청에 같이 보냄.
// 진짜 검사는 Apps Script(FAMILY_PASSWORD 스크립트 속성)가 함. 이 화면은 입력받는 문일 뿐.
const KEY_STORE = 'familyKey';
let unlock;
const unlocked = new Promise(ok => { unlock = ok; });

// text/plain 이라 CORS 사전 요청 없이 Apps Script로 보낼 수 있음
const post = body => fetch(API_URL, { method: 'POST', body: JSON.stringify(body) }).then(r => r.json());

// 페이지에서 서버를 부를 때 쓰는 함수. 비밀번호가 확인될 때까지 기다렸다가 보냄.
async function api(body) {
  await unlocked;
  const out = await post({ ...body, key: localStorage.getItem(KEY_STORE) });
  if (out.auth === false) { localStorage.removeItem(KEY_STORE); location.reload(); } // 비밀번호가 바뀐 경우
  if (!out.ok) throw new Error(out.error);
  return out;
}

if (localStorage.getItem(KEY_STORE)) unlock();
else {
  const gate = document.createElement('div');
  gate.innerHTML = `
    <style>
      #gate { position: fixed; inset: 0; z-index: 99; background: #FFF6CC; display: grid; place-items: center; font-family: 'Gaegu', sans-serif; color: #4a3b2a; }
      #gate form { display: flex; flex-direction: column; gap: .75rem; width: min(85vw, 320px); text-align: center; }
      #gate h2 { font-size: 2.6rem; margin: 0; }
      #gate input { font: inherit; font-size: 1.4rem; padding: .5rem .75rem; border: 2px solid #4a3b2a; border-radius: .75rem; text-align: center; }
      #gate button { font: inherit; font-size: 1.5rem; padding: .4rem; border: 2px solid #4a3b2a; border-radius: 999px; background: #FFD43B; color: #4a3b2a; cursor: pointer; }
      #gate button:disabled { opacity: .6; }
      #gate label { font-size: 1.5rem; }
      #gate p { margin: 0; font-size: 1.2rem; min-height: 1.4em; }
    </style>
    <div id="gate">
      <form>
        <h2>곰김중무</h2>
        <label for="gate-key">가족 비밀번호를 입력해주세요</label>
        <input id="gate-key" type="password" autocomplete="current-password" required>
        <button type="submit">들어가기</button>
        <p role="alert"></p>
      </form>
    </div>`;
  document.body.append(gate);
  const form = gate.querySelector('form'), input = gate.querySelector('input'), msg = gate.querySelector('p'), btn = gate.querySelector('button');
  input.focus();
  form.onsubmit = async e => {
    e.preventDefault();
    btn.disabled = true;
    msg.textContent = '확인하는 중…';
    try {
      const out = await post({ action: 'ping', key: input.value });
      if (!out.ok) throw new Error(out.error);
      localStorage.setItem(KEY_STORE, input.value);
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
