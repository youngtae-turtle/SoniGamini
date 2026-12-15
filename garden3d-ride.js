// ===== 비밀 정원 🚗 탈것: 미니카·자전거·망아지를 원하는 색으로 불러 타고 다니기 =====
// garden3d.js 가 gvOf·gvDrive·gvRemoteSeat·gvLeave 를, garden3d-play.js 가 gardenGvBuild·gvCtx·gardenGvFrame 을 부름. 우리집의 rideOf·RIDES 와 이름이 겹치지 않게 gv 를 씀
// 같이 접속이면 gardenWorld/rides/<캐릭터> = { k: 종류, c: 색 번호, x, z, h: 방향, on: 타고 있나 } 로 가족에게도 보임 (나가거나 끊기면 지워짐)
const GV = [ // [이름, 그림, 빠르기, 도는 빠르기, 엉덩이 높이, 앉는 자리(앞뒤), 부딪힘 반지름, 색들 [이름, 색, 둘째 색]]
  ['미니카', '🚗', 10, 2.3, .78, -.25, 1.1, [['빨강', '#e03131'], ['파랑', '#1c7ed6'], ['노랑', '#fab005'], ['초록', '#2f9e44'], ['분홍', '#f06595'], ['하양', '#f1f3f5']]],
  ['자전거', '🚲', 7.5, 3.2, 1.05, -.2, .6, [['초록', '#2f9e44'], ['빨강', '#e03131'], ['파랑', '#1c7ed6'], ['노랑', '#fab005'], ['보라', '#7950f2'], ['검정', '#343a40']]],
  ['망아지', '🐴', 8.5, 3.4, 1.42, -.1, .7, [['갈색', '#a9714b', '#5c3b26'], ['하양', '#f1ece4', '#c9c2b6'], ['검정', '#3b302a', '#15100d'], ['회색', '#9a9a9a', '#5e5e5e'], ['황금', '#d9a441', '#f3e3b3'], ['초코', '#6b4226', '#2b1a10']]],
];
const HORSE = 2;
const gv = { veh: null, riding: false, others: {}, db: null, unsub: null, sent: '', at: 0, denied: false };

function gvBar(g, a, b, r, c) { // 두 점 사이 막대
  const T = gd.T, A = new T.Vector3(...a), B = new T.Vector3(...b), len = A.distanceTo(B);
  const m = pmesh(g, pgeo('gvbar' + r, () => new T.CylinderGeometry(r, r, 1, 6)), c, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  m.scale.y = len; m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return m;
}
function gvMesh(k, ci) { // 앞이 +z
  const T = gd.T, g = new T.Group(), wheels = [], legs = [], [, c, c2] = (GV[k] || GV[0])[7][ci] || GV[k][7][0];
  const box = (w, h, d, col, x, y, z, par = g) => pmesh(par, new T.BoxGeometry(w, h, d), col, x, y, z);
  const wheel = (r, w, x, y, z) => { const m = pmesh(g, pgeo('gvwh' + r + w, () => new T.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2)), '#26262b', x, y, z); pmesh(m, pgeo('gvhub' + r, () => new T.CylinderGeometry(r * .45, r * .45, w + .02, 8).rotateZ(Math.PI / 2)), '#ced4da', 0, 0, 0); wheels.push([m, r]); };
  if (k === 0) { // 1인용 미니카: 몸통, 앞 유리, 운전대, 바퀴 넷
    box(1.5, .45, 2.6, c, 0, .5, 0); box(1.4, .22, .95, c, 0, .83, .78); box(1.4, .26, .55, c, 0, .85, -1.02);
    box(.85, .2, .7, '#343a40', 0, .78, -.3); box(.85, .65, .14, '#343a40', 0, 1.05, -.62); // 의자
    const glass = pmesh(g, new T.BoxGeometry(1.2, .34, .05), pmat('#a5d8ff', { transparent: true, opacity: .55 }), 0, 1.1, .3); glass.rotation.x = -.35;
    const st = pmesh(g, pgeo('gvsteer', () => new T.TorusGeometry(.17, .03, 6, 14)), '#212529', 0, 1.02, .12); st.rotation.x = -1.1;
    for (const sx of [-1, 1]) { pmesh(g, pgeo('gvlamp', () => new T.SphereGeometry(.1, 8, 6)), pmat('#fff3bf', { emissive: '#ffe066', emissiveIntensity: .8 }), sx * .5, .62, 1.3); for (const sz of [-1, 1]) wheel(.32, .24, sx * .78, .32, sz * .85); }
  } else if (k === 1) { // 자전거: 몸체, 바구니
    for (const z of [.6, -.6]) { const w = pmesh(g, pgeo('gvtire', () => new T.TorusGeometry(.36, .04, 6, 20).rotateY(Math.PI / 2)), '#26262b', 0, .38, z); for (let i = 0; i < 3; i++) { const s = pmesh(w, pgeo('gvspoke', () => new T.BoxGeometry(.015, .7, .015)), '#ced4da', 0, 0, 0); s.rotation.x = i * Math.PI / 3; } wheels.push([w, .36]); }
    gvBar(g, [0, .38, -.6], [0, .98, -.2], .035, c); gvBar(g, [0, .38, -.6], [0, .45, .05], .035, c); gvBar(g, [0, .45, .05], [0, .98, -.2], .035, c);
    gvBar(g, [0, .45, .05], [0, 1.0, .45], .035, c); gvBar(g, [0, .98, -.2], [0, 1.0, .45], .035, c); gvBar(g, [0, .38, .6], [0, 1.1, .48], .035, '#adb5bd');
    gvBar(g, [-.3, 1.12, .48], [.3, 1.12, .48], .025, '#212529'); box(.22, .07, .3, '#212529', 0, 1.02, -.22);
    box(.36, .22, .26, '#c8955f', 0, 1.0, .68); // 바구니
  } else { // 망아지: 털색·갈기색, 다리 넷(걸으면 움직임), 큰 머리, 빨간 안장
    pmesh(g, pgeo('gvpbody', () => new T.CapsuleGeometry(.34, .8, 6, 12).rotateX(Math.PI / 2)), c, 0, 1.0, 0);
    for (const [x, z] of [[-.18, .42], [.18, .42], [-.18, -.42], [.18, -.42]]) { const leg = new T.Group(); leg.position.set(x, .95, z); g.add(leg); pmesh(leg, pgeo('gvleg', () => new T.CylinderGeometry(.08, .065, .9, 6).translate(0, -.45, 0)), c, 0, 0, 0); pmesh(leg, pgeo('gvhoof', () => new T.CylinderGeometry(.08, .09, .1, 6)), '#3b302a', 0, -.9, 0); legs.push(leg); }
    gvBar(g, [0, 1.15, .45], [0, 1.68, .78], .2, c); // 굵은 목
    const hg = new T.Group(); hg.position.set(0, 1.78, .95); hg.scale.setScalar(1.6); g.add(hg); // 머리 (예전보다 1.6배)
    pmesh(hg, pgeo('gvhead', () => new T.CapsuleGeometry(.15, .32, 4, 8).rotateX(Math.PI / 2 - .5)), c, 0, 0, 0);
    pmesh(hg, pgeo('gvnose', () => new T.SphereGeometry(.12, 8, 6)), c2 === '#f3e3b3' ? '#f6e7c8' : '#d9a37a', 0, -.12, .19);
    for (const sx of [-1, 1]) { pmesh(hg, pgeo('gvear', () => new T.ConeGeometry(.05, .16, 5)), c, sx * .08, .23, -.08); pmesh(hg, pgeo('gveye', () => new T.SphereGeometry(.035, 6, 4)), '#111', sx * .13, .06, .06); }
    for (let i = 0; i < 4; i++) pmesh(g, pgeo('gvmane', () => new T.BoxGeometry(.07, .2, .16)), c2, 0, 1.4 + i * .15, .44 + i * .1);
    pmesh(hg, pgeo('gvforelock', () => new T.BoxGeometry(.08, .12, .12)), c2, 0, .2, .02);
    g.userData.tail = gvBar(g, [0, 1.1, -.62], [0, .65, -.85], .06, c2);
    box(.6, .08, .55, '#c92a2a', 0, 1.36, -.05); box(.5, .14, .1, '#c92a2a', 0, 1.43, -.3); // 안장
  }
  g.userData.wheels = wheels; g.userData.legs = legs;
  return g;
}
function gvMake(k, c, x, z, h) { // 탈것 하나 (내 것·가족 것 같이 씀)
  const [, , , , y, back] = GV[k], g = gvMesh(k, c); g.position.set(x, 0, z); g.rotation.y = h; gd.scene.add(g);
  return { k, c, g, x, z, h, speed: 0, roll: 0, seat: { x, z, y, face: h, saw: 1, back, gv: true } };
}
function gvAnim(v, dt, t) { // 바퀴 돌기·망아지 걸음
  const { wheels, legs, tail } = v.g.userData;
  const jy = v.jy || 0; v.g.position.set(v.x, jy, v.z); v.g.rotation.y = v.h; v.seat.y = GV[v.k][4] + jy; // jy: 바깥 길에서 뛴 높이
  for (const [w, r] of wheels) w.rotation.x += v.speed * dt / r;
  if (legs.length) { // 빠를수록 크게 걷고, 등이 살짝 들썩임
    v.roll += v.speed * dt * 1.6; const a = Math.min(.6, v.speed * .08);
    legs.forEach((l, i) => { l.rotation.x = Math.sin(v.roll + (i === 0 || i === 3 ? 0 : Math.PI)) * a; });
    const bob = Math.abs(Math.sin(v.roll)) * Math.min(.08, v.speed * .012); v.g.position.y = bob + jy; v.seat.y = GV[HORSE][4] + bob + jy;
    tail.rotation.z = Math.sin(t * 2.5) * .25;
  }
  const s = v.seat; s.x = v.x + Math.sin(v.h) * s.back; s.z = v.z + Math.cos(v.h) * s.back; s.face = v.h;
}

// ----- 부르기: 종류 → 색 -----
function gvMenu() {
  panel(`<h3>🚗 무엇을 타고 다닐까요?</h3><p>고른 뒤 색을 골라요 · 내 앞에 오면 가까이 가서 액션 버튼으로 타고 내려요</p><div class="grid">${GV.map(([n, e], i) => `<button data-k="${i}">${e} ${n}</button>`).join('')}</div>`, b => gvColorMenu(+b.dataset.k));
}
function gvColorMenu(k) {
  const [name, emoji, , , , , , cols] = GV[k], last = +localStorage.getItem('garden:gvc' + k) || 0;
  panel(`<h3>${emoji} 무슨 색 ${name}?</h3><div class="grid">${cols.map(([n, c], i) => `<button data-c="${i}"${i === last ? ' class="on"' : ''}><span style="display:inline-block;width:1em;height:1em;border-radius:50%;vertical-align:-.15em;background:${c};border:1px solid #0004"></span> ${n}</button>`).join('')}</div>`, b => {
    if (!('c' in b.dataset)) return;
    localStorage.setItem('garden:gvc' + k, b.dataset.c); localStorage.setItem('garden:gvk', k); $g('gpanel').hidden = true; gvSummon(k, +b.dataset.c);
  });
}
function gvSummon(k, c = 0) {
  const p = gd.people[ctrl]; if (!p) return;
  const wasRiding = gv.riding; gvGetOff(true);
  if (gv.veh) gd.scene.remove(gv.veh.g);
  let x = p.x - Math.sin(gd.yaw) * 2.4, z = p.z - Math.cos(gd.yaw) * 2.4; const r = Math.hypot(x, z), max = GR - 2.2; if (r > max) { x *= max / r; z *= max / r; }
  gv.veh = gvMake(k, c, x, z, gd.yaw + Math.PI); // 카메라가 보는 쪽을 향해 놓임
  gardenBeep(880); fxEmoji({ x, z, sitting: null }, '✨');
  if (wasRiding) gvGetOn(); else say(p, `${GV[k][1]} ${GV[k][7][c][0]} ${GV[k][0]} 왔다! 가까이 가서 타 봐요`, 2600);
  gvSend(true);
}
function gvGetOn() {
  const p = gd.people[ctrl], v = gv.veh; if (!p || !v) return;
  if (gp.hold) return gardenMsg('들고 있는 걸 먼저 내려놓아요');
  p.seat = null; p.sitting = v.seat; p.exit = false; gv.riding = true; gvPlace(p); gardenBeep(660); gp.ctxKey = ''; gvSend(true);
}
function gvGetOff(quiet) {
  const p = gd.people[ctrl], v = gv.veh; if (!gv.riding) return; gv.riding = false;
  if (p && v && p.sitting === v.seat) p.sitting = null;
  if (p && v) gvGetOffSpot(p, v);
  if (v) v.speed = 0; if (!quiet) gardenBeep(440); gp.ctxKey = ''; gvSend(true);
}
function gvGetOffSpot(p, v) { const d = v.k === 0 ? 1.5 : 1.2; p.x = p.tx = v.x + Math.cos(v.h) * d; p.z = p.tz = v.z - Math.sin(v.h) * d; } // 옆으로 내림
const gvOf = p => gv.riding && gv.veh && p === gd.people[ctrl] && p.sitting === gv.veh.seat ? gv.veh : null;
function gvPlace(p, v = gv.veh) { const s = v.seat; s.x = v.x + Math.sin(v.h) * s.back; s.z = v.z + Math.cos(v.h) * s.back; s.face = v.h; p.x = p.tx = s.x; p.z = p.tz = s.z; }
function gvDrive(p, fwd, side, dt) { // 조이스틱 방향(카메라 기준)으로 돌면서 나아감
  const v = gv.veh, [, , top, turn, , , rad] = GV[v.k], mag = Math.min(1, Math.hypot(fwd, side));
  let want = 0;
  if (mag > .15) {
    const dx = -Math.sin(gd.yaw) * fwd + Math.cos(gd.yaw) * side, dz = -Math.cos(gd.yaw) * fwd - Math.sin(gd.yaw) * side;
    const dh = ((Math.atan2(dx, dz) - v.h) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    v.h = Math.atan2(Math.sin(v.h + Math.max(-turn * dt, Math.min(turn * dt, dh))), Math.cos(v.h + Math.max(-turn * dt, Math.min(turn * dt, dh)))); want = top * mag * (Math.abs(dh) > 1.6 ? .35 : 1); // 뒤로 돌 땐 천천히
  }
  v.speed += (want - v.speed) * Math.min(1, dt * (want > v.speed ? 2.2 : 3.5));
  v.x += Math.sin(v.h) * v.speed * dt; v.z += Math.cos(v.h) * v.speed * dt;
  for (const [bx, bz, br] of gd.blocks) { const ex = v.x - bx, ez = v.z - bz, e = Math.hypot(ex, ez); if (e < br + rad) { v.x = bx + ex / (e || 1) * (br + rad); v.z = bz + ez / (e || 1) * (br + rad); v.speed *= .7; } }
  const r = Math.hypot(v.x, v.z), max = GR - rad - .3; if (r > max && v.x < 0 && Math.abs(v.z) < 2.2) return grunStart(); // 서쪽 문: 바깥 길
  if (r > max) { v.x *= max / r; v.z *= max / r; v.speed *= .7; } // 울타리 안에서만
  gvPlace(p);
}
function gvCtx(list, me3) { // 액션 버튼: 타고 있으면 내리기, 가까우면 타기
  const v = gv.veh; if (!v || gd.runMode) return;
  if (gvOf(me3)) return list.push([`⬇️ ${GV[v.k][0]}에서 내리기`, () => gvGetOff()]);
  if (Math.hypot(v.x - me3.x, v.z - me3.z) < (v.k === 0 ? 2.4 : 1.9)) list.push([`${GV[v.k][1]} ${GV[v.k][0]} 타기`, gvGetOn]);
}

// ----- 같이 접속: 내 탈것 보내기, 가족 탈것 받기 -----
function gvSend(force) {
  if (!gd.db || gv.denied) return; const v = gv.veh, now = performance.now(); if (!force && now - gv.at < 200) return;
  const val = v ? { k: v.k, c: v.c, x: Math.round(v.x * 100) / 100, z: Math.round(v.z * 100) / 100, h: Math.round(v.h * 100) / 100, on: gv.riding } : null, key = JSON.stringify(val);
  if (key === gv.sent) return; gv.sent = key; gv.at = now;
  (val ? gd.db.set('gardenWorld/rides/' + ctrl, val) : gd.db.remove('gardenWorld/rides/' + ctrl)).catch(e => { gv.denied = true; console.warn('garden ride', e); }); // 규칙을 아직 안 바꿨으면 조용히 혼자만 탐
}
function gvLeave(db) { if (gv.veh || gv.sent) db.remove('gardenWorld/rides/' + ctrl).catch(() => {}); gv.sent = ''; } // 정원을 나가면 가족 화면에서 사라짐
function gvSync(all) {
  for (const [id, o] of Object.entries(gv.others)) if (!all[id] || all[id].k !== o.k || all[id].c !== o.c) { gd.scene.remove(o.g); const p = gd.people[id]; if (p && p.sitting === o.seat) p.sitting = null; delete gv.others[id]; }
  for (const [id, d] of Object.entries(all)) {
    if (id === ctrl || !gd.people[id] || !GV[d.k] || !GV[d.k][7][d.c]) continue;
    const o = gv.others[id] ||= gvMake(d.k, d.c, d.x, d.z, d.h);
    Object.assign(o, { tx: d.x, tz: d.z, th: d.h, on: !!d.on });
  }
}
function gvRemoteSeat(p) { const o = gv.others[p.id]; if (o && o.on && p.live) { p.sitting = o.seat; p.seat = null; gvPlace(p, o); } } // gardenRemote 가 세운 뒤 다시 태움
function gvOthersFrame(dt, t) {
  for (const [id, o] of Object.entries(gv.others)) {
    const p = gd.people[id], show = !!(p && p.live); o.g.visible = show; if (!show) { if (p && p.sitting === o.seat) p.sitting = null; continue; }
    const k = 1 - Math.exp(-dt * 8), ox = o.x, oz = o.z; o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k;
    const dh = ((o.th - o.h) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; o.h += dh * k;
    o.speed = dt > 0 ? Math.hypot(o.x - ox, o.z - oz) / dt : 0; gvAnim(o, dt, t);
    if (o.on) { p.sitting = o.seat; p.seat = null; gvPlace(p, o); } else if (p.sitting === o.seat) { p.sitting = null; p.tx = p.x; p.tz = p.z; }
  }
}

function gardenGvFrame(now, dt) {
  const t = now / 1000;
  if (gv.db !== gd.db) { // 같이 접속이 새로 됐거나 끊김
    if (gv.unsub) { gv.unsub(); gv.unsub = null; } gv.db = gd.db; gv.sent = ''; gv.denied = false;
    for (const o of Object.values(gv.others)) gd.scene.remove(o.g); gv.others = {};
    if (gd.db) { gv.unsub = gd.db.on('gardenWorld/rides', all => gvSync(all || {})); if (gd.db.gone) gd.db.gone('gardenWorld/rides/' + ctrl).catch(() => {}); gvSend(true); }
  }
  gvOthersFrame(dt, t); if (gd.runMode) grunFrame(now, dt);
  const v = gv.veh; if (!v) return;
  const p = gd.people[ctrl]; if (gv.riding && (!p || p.sitting !== v.seat)) { gv.riding = false; v.speed = 0; if (p && !p.sitting) gvGetOffSpot(p, v); gvSend(true); } // 다른 일로 일어났으면 옆에 내림
  if (!gv.riding) v.speed *= Math.max(0, 1 - dt * 4);
  gvAnim(v, dt, t); gvSend();
  if (gv.riding && p && v.speed > 1 && now > (gv.nextSnd || 0)) { gv.nextSnd = now + (v.k === HORSE ? 260 : 400); if (v.k === HORSE) gardenBeep(220 + Math.random() * 30); else if (v.k === 0) gardenBeep(90 + v.speed * 6); } // 따각따각·부릉
}
function gardenGvBuild() {
  const b = Object.assign(document.createElement('button'), { textContent: '🚗', title: '탈것 부르기', ariaLabel: '탈것 부르기' });
  b.onclick = gvMenu; const tools = $g('gtools'); tools.insertBefore(b, tools.querySelector('[data-t="dex"]')); // 🪴 꾸미기 다음
}
