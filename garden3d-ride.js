// ===== 비밀 정원 🚗 탈것: 1인용 오픈카·오토바이·자전거·망아지를 불러 타고 다니기 (이 기기에서만, 가족에겐 걷는 모습으로 보임) =====
// garden3d.js 가 gvOf·gvDrive 를, garden3d-play.js 가 gardenGvBuild·gvCtx·gardenGvFrame 을 부름. 우리집의 rideOf·RIDES 와 이름이 겹치지 않게 gv 를 씀
// shortcut: 탈 것은 내 기기에서만 보임 (같이 접속 규칙 garden/<id> 에 칸을 늘리면 그때 가족에게도 보이게)
const GV = [ // [이름, 그림, 빠르기, 도는 빠르기, 엉덩이 높이, 앉는 자리(앞뒤), 부딪힘 반지름]
  ['오픈카', '🚗', 10, 2.3, .78, -.25, 1.1],
  ['오토바이', '🏍️', 12, 3, .98, -.25, .7],
  ['자전거', '🚲', 7.5, 3.2, 1.05, -.2, .6],
  ['망아지', '🐴', 8.5, 3.4, 1.42, -.1, .7],
];
const gv = { veh: null, riding: false };

function gvBar(g, a, b, r, c) { // 두 점 사이 막대
  const T = gd.T, A = new T.Vector3(...a), B = new T.Vector3(...b), len = A.distanceTo(B);
  const m = pmesh(g, pgeo('gvbar' + r, () => new T.CylinderGeometry(r, r, 1, 6)), c, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  m.scale.y = len; m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return m;
}
function gvMesh(k) { // 앞이 +z
  const T = gd.T, g = new T.Group(), wheels = [], legs = [];
  const box = (w, h, d, c, x, y, z) => pmesh(g, new T.BoxGeometry(w, h, d), c, x, y, z);
  const wheel = (r, w, x, y, z) => { const m = pmesh(g, pgeo('gvwh' + r + w, () => new T.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2)), '#26262b', x, y, z); pmesh(m, pgeo('gvhub' + r, () => new T.CylinderGeometry(r * .45, r * .45, w + .02, 8).rotateZ(Math.PI / 2)), '#ced4da', 0, 0, 0); wheels.push([m, r]); };
  if (k === 0) { // 1인용 오픈카: 빨간 몸통, 앞 유리, 운전대, 바퀴 넷
    box(1.5, .45, 2.6, '#e03131', 0, .5, 0); box(1.4, .22, .95, '#e03131', 0, .83, .78); box(1.4, .26, .55, '#e03131', 0, .85, -1.02);
    box(.85, .2, .7, '#343a40', 0, .78, -.3); box(.85, .65, .14, '#343a40', 0, 1.05, -.62); // 의자
    const glass = pmesh(g, new T.BoxGeometry(1.2, .34, .05), pmat('#a5d8ff', { transparent: true, opacity: .55 }), 0, 1.1, .3); glass.rotation.x = -.35;
    const st = pmesh(g, pgeo('gvsteer', () => new T.TorusGeometry(.17, .03, 6, 14)), '#212529', 0, 1.02, .12); st.rotation.x = -1.1;
    for (const sx of [-1, 1]) { pmesh(g, pgeo('gvlamp', () => new T.SphereGeometry(.1, 8, 6)), pmat('#fff3bf', { emissive: '#ffe066', emissiveIntensity: .8 }), sx * .5, .62, 1.3); for (const sz of [-1, 1]) wheel(.32, .24, sx * .78, .32, sz * .85); }
  } else if (k === 1) { // 오토바이: 파란 몸통, 기름통, 핸들
    wheel(.36, .16, 0, .36, .78); wheel(.36, .18, 0, .36, -.72);
    box(.3, .32, 1.05, '#1c7ed6', 0, .68, 0); box(.42, .26, .5, '#1c7ed6', 0, .95, .28); box(.34, .1, .6, '#212529', 0, .92, -.25);
    gvBar(g, [0, .36, .78], [0, 1.18, .55], .04, '#adb5bd'); gvBar(g, [-.38, 1.2, .55], [.38, 1.2, .55], .03, '#212529');
    pmesh(g, pgeo('gvlamp', () => new T.SphereGeometry(.1, 8, 6)), pmat('#fff3bf', { emissive: '#ffe066', emissiveIntensity: .8 }), 0, 1.02, .72);
    gvBar(g, [.12, .45, -.3], [.12, .5, -.95], .05, '#868e96'); // 배기통
  } else if (k === 2) { // 자전거: 초록 몸체, 바구니
    for (const z of [.6, -.6]) { const w = pmesh(g, pgeo('gvtire', () => new T.TorusGeometry(.36, .04, 6, 20).rotateY(Math.PI / 2)), '#26262b', 0, .38, z); for (let i = 0; i < 3; i++) { const s = pmesh(w, pgeo('gvspoke', () => new T.BoxGeometry(.015, .7, .015)), '#ced4da', 0, 0, 0); s.rotation.x = i * Math.PI / 3; } wheels.push([w, .36]); }
    const c = '#2f9e44';
    gvBar(g, [0, .38, -.6], [0, .98, -.2], .035, c); gvBar(g, [0, .38, -.6], [0, .45, .05], .035, c); gvBar(g, [0, .45, .05], [0, .98, -.2], .035, c);
    gvBar(g, [0, .45, .05], [0, 1.0, .45], .035, c); gvBar(g, [0, .98, -.2], [0, 1.0, .45], .035, c); gvBar(g, [0, .38, .6], [0, 1.1, .48], .035, '#adb5bd');
    gvBar(g, [-.3, 1.12, .48], [.3, 1.12, .48], .025, '#212529'); box(.22, .07, .3, '#212529', 0, 1.02, -.22);
    box(.36, .22, .26, '#c8955f', 0, 1.0, .68); // 바구니
  } else { // 망아지: 갈색 몸, 다리 넷(걸으면 움직임), 갈기·꼬리, 빨간 안장
    const brown = '#a9714b', dark = '#5c3b26';
    const body = pmesh(g, pgeo('gvpbody', () => new T.CapsuleGeometry(.34, .8, 6, 12).rotateX(Math.PI / 2)), brown, 0, 1.0, 0);
    for (const [x, z] of [[-.18, .42], [.18, .42], [-.18, -.42], [.18, -.42]]) { const leg = new T.Group(); leg.position.set(x, .95, z); g.add(leg); pmesh(leg, pgeo('gvleg', () => new T.CylinderGeometry(.08, .065, .9, 6).translate(0, -.45, 0)), brown, 0, 0, 0); pmesh(leg, pgeo('gvhoof', () => new T.CylinderGeometry(.08, .09, .1, 6)), dark, 0, -.9, 0); legs.push(leg); }
    gvBar(g, [0, 1.15, .5], [0, 1.65, .8], .16, brown);
    const head = pmesh(g, pgeo('gvhead', () => new T.CapsuleGeometry(.15, .32, 4, 8).rotateX(Math.PI / 2 - .5)), brown, 0, 1.72, .98);
    pmesh(g, pgeo('gvnose', () => new T.SphereGeometry(.12, 8, 6)), '#d9a37a', 0, 1.6, 1.17);
    for (const sx of [-1, 1]) { pmesh(g, pgeo('gvear', () => new T.ConeGeometry(.05, .16, 5)), brown, sx * .08, 1.95, .9); pmesh(g, pgeo('gveye', () => new T.SphereGeometry(.035, 6, 4)), '#111', sx * .12, 1.78, 1.04); }
    for (let i = 0; i < 4; i++) pmesh(g, pgeo('gvmane', () => new T.BoxGeometry(.06, .18, .14)), dark, 0, 1.4 + i * .14, .52 + i * .1);
    const tail = gvBar(g, [0, 1.1, -.62], [0, .65, -.85], .06, dark);
    box(.6, .08, .55, '#c92a2a', 0, 1.36, -.05); box(.5, .14, .1, '#c92a2a', 0, 1.43, -.3); // 안장
    g.userData.tail = tail; g.userData.body = body; g.userData.head = head;
  }
  g.userData.wheels = wheels; g.userData.legs = legs;
  return g;
}

function gvMenu() {
  panel(`<h3>🚗 무엇을 타고 다닐까요?</h3><p>내 앞에 불러와요 · 가까이 가서 액션 버튼으로 타고 내려요</p><div class="grid">${GV.map(([n, e], i) => `<button data-k="${i}">${e} ${n}</button>`).join('')}</div>`, b => { $g('gpanel').hidden = true; gvSummon(+b.dataset.k); });
}
function gvSummon(k) {
  const p = gd.people[ctrl]; if (!p) return;
  const wasRiding = gv.riding; gvGetOff(true);
  if (gv.veh) gd.scene.remove(gv.veh.g);
  let x = p.x - Math.sin(gd.yaw) * 2.4, z = p.z - Math.cos(gd.yaw) * 2.4; const r = Math.hypot(x, z), max = GR - 2.2; if (r > max) { x *= max / r; z *= max / r; }
  const [name, emoji, , , y, back] = GV[k], g = gvMesh(k), h = gd.yaw + Math.PI; // 카메라가 보는 쪽을 향해 놓임
  g.position.set(x, 0, z); g.rotation.y = h; gd.scene.add(g);
  gv.veh = { k, g, x, z, h, speed: 0, roll: 0, seat: { x, z, y, face: h, saw: 1, back, gv: true } };
  gardenBeep(880); fxEmoji({ x, z, sitting: null }, '✨');
  if (wasRiding) gvGetOn(); else say(p, `${emoji} ${name} 왔다! 가까이 가서 타 봐요`, 2600);
}
function gvGetOn() {
  const p = gd.people[ctrl], v = gv.veh; if (!p || !v) return;
  if (gp.hold) return gardenMsg('들고 있는 걸 먼저 내려놓아요');
  p.seat = null; p.sitting = v.seat; p.exit = false; gv.riding = true; gvPlace(p); gardenBeep(660); gp.ctxKey = '';
}
function gvGetOff(quiet) {
  const p = gd.people[ctrl], v = gv.veh; if (!gv.riding) return; gv.riding = false;
  if (p && v && p.sitting === v.seat) p.sitting = null;
  if (p && v) gvGetOffSpot(p, v);
  v && (v.speed = 0); if (!quiet) gardenBeep(440); gp.ctxKey = '';
}
const gvOf = p => gv.riding && gv.veh && p === gd.people[ctrl] && p.sitting === gv.veh.seat ? gv.veh : null;
function gvPlace(p) { const v = gv.veh, s = v.seat; s.x = v.x + Math.sin(v.h) * s.back; s.z = v.z + Math.cos(v.h) * s.back; s.face = v.h; p.x = p.tx = s.x; p.z = p.tz = s.z; }
function gvDrive(p, fwd, side, dt) { // 조이스틱 방향(카메라 기준)으로 돌면서 나아감
  const v = gv.veh, [, , top, turn, , , rad] = GV[v.k], mag = Math.min(1, Math.hypot(fwd, side));
  let want = 0;
  if (mag > .15) {
    const dx = -Math.sin(gd.yaw) * fwd + Math.cos(gd.yaw) * side, dz = -Math.cos(gd.yaw) * fwd - Math.sin(gd.yaw) * side;
    const dh = ((Math.atan2(dx, dz) - v.h) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    v.h += Math.max(-turn * dt, Math.min(turn * dt, dh)); want = top * mag * (Math.abs(dh) > 1.6 ? .35 : 1); // 뒤로 돌 땐 천천히
  }
  v.speed += (want - v.speed) * Math.min(1, dt * (want > v.speed ? 2.2 : 3.5));
  v.x += Math.sin(v.h) * v.speed * dt; v.z += Math.cos(v.h) * v.speed * dt;
  for (const [bx, bz, br] of gd.blocks) { const ex = v.x - bx, ez = v.z - bz, e = Math.hypot(ex, ez); if (e < br + rad) { v.x = bx + ex / (e || 1) * (br + rad); v.z = bz + ez / (e || 1) * (br + rad); v.speed *= .7; } }
  const r = Math.hypot(v.x, v.z), max = GR - rad - .3; if (r > max) { v.x *= max / r; v.z *= max / r; v.speed *= .7; } // 울타리 안에서만
  gvPlace(p);
}
function gvCtx(list, me3) { // 액션 버튼: 타고 있으면 내리기, 가까우면 타기
  const v = gv.veh; if (!v) return;
  if (gvOf(me3)) return list.push([`⬇️ ${GV[v.k][0]}에서 내리기`, () => gvGetOff()]);
  if (Math.hypot(v.x - me3.x, v.z - me3.z) < (v.k === 0 ? 2.4 : 1.9)) list.push([`${GV[v.k][1]} ${GV[v.k][0]} 타기`, gvGetOn]);
}
function gardenGvFrame(now, dt) {
  const v = gv.veh; if (!v) return;
  const p = gd.people[ctrl]; if (gv.riding && (!p || p.sitting !== v.seat)) { gv.riding = false; v.speed = 0; if (p && !p.sitting) gvGetOffSpot(p, v); } // 다른 일로 일어났으면 옆에 내림
  if (!gv.riding) v.speed *= Math.max(0, 1 - dt * 4);
  const t = now / 1000, { wheels, legs, tail } = v.g.userData;
  v.g.position.set(v.x, 0, v.z); v.g.rotation.y = v.h;
  for (const [w, r] of wheels) w.rotation.x += v.speed * dt / r;
  if (legs.length) { // 망아지: 빠를수록 크게 걷고, 등이 살짝 들썩임
    v.roll += v.speed * dt * 1.6; const a = Math.min(.6, v.speed * .08);
    legs.forEach((l, i) => { l.rotation.x = Math.sin(v.roll + (i === 0 || i === 3 ? 0 : Math.PI)) * a; });
    const bob = Math.abs(Math.sin(v.roll)) * Math.min(.08, v.speed * .012); v.g.position.y = bob; v.seat.y = GV[3][4] + bob;
    tail.rotation.z = Math.sin(t * 2.5) * .25;
  }
  if (gv.riding && p && v.speed > 1 && now > (gv.nextSnd || 0)) { gv.nextSnd = now + (v.k === 3 ? 260 : 400); if (v.k === 3) gardenBeep(220 + Math.random() * 30); else if (v.k !== 2) gardenBeep(90 + v.speed * 6); } // 따각따각·부릉
}
function gvGetOffSpot(p, v) { const d = v.k === 0 ? 1.5 : 1.2; p.x = p.tx = v.x + Math.cos(v.h) * d; p.z = p.tz = v.z - Math.sin(v.h) * d; } // 옆으로 내림
function gardenGvBuild() {
  const b = Object.assign(document.createElement('button'), { textContent: '🚗', title: '탈것 부르기', ariaLabel: '탈것 부르기' });
  b.onclick = gvMenu; const tools = $g('gtools'); tools.insertBefore(b, tools.querySelector('[data-t="dex"]')); // 🪴 꾸미기 다음
}
