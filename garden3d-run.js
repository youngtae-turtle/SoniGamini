// ===== 비밀 정원 서쪽 문 밖 🛣️ 바깥 길: 탈것을 타고 앞으로 달리며 장애물을 피하고 🦘 로 뛰어넘는 놀이 =====
// 정원에서 멀리 떨어진 곳(GRX, 안개 너머)에 길을 깔고, 내 캐릭터·탈것(garden3d-ride.js)을 그대로 데려가 달림
// garden3d.js 가 grunStart(서쪽 문)·grunDrive(조종)·grunEnd(나갈 때)를, garden3d-people.js 의 doAct 가 grunJump 를, garden3d-ride.js 가 grunFrame 을 부름
const GRX = -1600, GRUN_W = 3.4; // 길 가운데 x, 좌우로 갈 수 있는 끝
const grun = { built: false, root: null, obs: [], scen: [], dash: [], hud: null };

function grunBuild() {
  const T = gd.T, root = grun.root = new T.Group(), s = gd.season, snowy = s === 'winter'; gd.scene.add(root);
  const flat = (w, d, c, y) => { const m = pmesh(root, new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), c, GRX, y, 0); m.castShadow = false; return m; };
  grun.ground = flat(420, 760, SEASON_LOOK[s].ground, -.01);
  grun.road = flat(9, 760, snowy ? '#d5dde4' : '#b9a383', .01);
  grun.edges = [-4.5, 4.5].map(x => { const m = flat(.35, 760, snowy ? '#9fb3c4' : '#8a7454', .02); m.position.x = GRX + x; return m; });
  for (let i = 0; i < 26; i++) { const d = pmesh(root, pgeo('rundash', () => new T.BoxGeometry(.22, .03, 2.2)), '#fffdf6', GRX, .03, -i * 6); d.castShadow = false; grun.dash.push(d); }
  // 길가 풍경: 나무·덤불·바위·작은 집 (뒤로 지나가면 앞으로 다시 씀)
  const leaf = { spring: ['#f7b6cf', '#fbd5e3', '#7cc46a'], summer: ['#4f9a4a', '#3f8a4a', '#5fae55'], autumn: ['#e8590c', '#fab005', '#c2255c'], winter: ['#f4f7f9', '#e2eaf0', '#dfe8ee'] }[s];
  for (let i = 0; i < 90; i++) {
    const g = new T.Group(), k = i % 9;
    if (k < 4) { pmesh(g, pgeo('runtrunk', () => new T.CylinderGeometry(.18, .26, 1.6, 6)), '#7a5236', 0, .8, 0); for (let j = 0; j < 3; j++) pmesh(g, pgeo('runfir' + j, () => new T.ConeGeometry(1.6 - j * .4, 1.8, 7)), j === 2 && snowy ? '#ffffff' : snowy ? '#2f6b43' : '#2f7a4a', 0, 1.9 + j * 1.05, 0); }
    else if (k < 7) { pmesh(g, pgeo('runtrunk', () => new T.CylinderGeometry(.18, .26, 1.6, 6)), '#7a5236', 0, .8, 0); const c = pmesh(g, pgeo('runround', () => new T.IcosahedronGeometry(1.5, 1)), leaf[i % 3], 0, 2.6, 0); c.scale.y = .85; }
    else if (k === 7) { const b = pmesh(g, pgeo('runbush', () => new T.IcosahedronGeometry(.8, 1)), snowy ? '#e9eef2' : '#5fae55', 0, .45, 0); b.scale.y = .7; }
    else if (i % 2) { pmesh(g, pgeo('runhouse', () => new T.BoxGeometry(2.6, 1.8, 2.2)), ['#fff3bf', '#ffd8a8', '#d0ebff'][i % 3], 0, .9, 0); const r = pmesh(g, pgeo('runroof', () => new T.ConeGeometry(2.2, 1.3, 4)), snowy ? '#ffffff' : '#c0684f', 0, 2.45, 0); r.rotation.y = Math.PI / 4; pmesh(g, pgeo('rundoor', () => new T.BoxGeometry(.6, 1, .05)), '#8a5a3a', 0, .5, 1.12); }
    else pmesh(g, pgeo('runrock', () => new T.DodecahedronGeometry(.7, 0)), '#9aa1a8', 0, .35, 0);
    grun.scen.push(g); root.add(g); grunPlaceScen(g, -Math.random() * 300 + 20);
  }
  // 멀리 산 (나와 함께 움직여 늘 저 앞에 보임)
  grun.far = new T.Group(); root.add(grun.far);
  for (let i = 0; i < 9; i++) { const h = 50 + (i * 37) % 45, x = (i - 4) * 70 + (i % 2 ? 15 : -10), z = -330 - (i % 3) * 40; pmesh(grun.far, new T.ConeGeometry(h * .9, h, 7), snowy ? '#b8c4cc' : ['#7ea389', '#88a3a8', '#6f9a7e'][i % 3], x, h / 2, z).castShadow = false; pmesh(grun.far, new T.ConeGeometry(h * .3, h * .33, 7), '#f8f9fa', x, h * .84, z).castShadow = false; }
  grun.light = new T.PointLight('#fff1c9', 0, 40, 1.2); root.add(grun.light); // 밤에 앞을 비추는 등
  // 위쪽 알림판: 🏡 돌아가기 · 하트 · 거리 · 별
  const hud = grun.hud = Object.assign(document.createElement('div'), { id: 'grun', hidden: true });
  hud.innerHTML = '<button type="button">🏡 돌아가기</button><span class="hud" aria-live="off"></span>';
  hud.querySelector('button').onclick = () => grunEnd();
  gardenBox.append(hud); grun.built = true;
}
function grunPlaceScen(g, z) { const side = Math.random() < .5 ? -1 : 1; g.position.set(GRX + side * (7 + Math.random() * 40), 0, z); g.rotation.y = Math.random() * 6; g.scale.setScalar(.8 + Math.random() * .6); }

function grunStart() { // 서쪽 문을 지나면: 탈것에 태워 바깥 길로
  if (gd.runMode) return; const p = gd.people[ctrl]; if (!p) return;
  if (gp.hold) gardenDrop();
  if (!grun.built) grunBuild();
  if (!gv.veh) { const k = +localStorage.getItem('garden:gvk') || 0; gvSummon(k, +localStorage.getItem('garden:gvc' + k) || 0); }
  if (!gv.riding) gvGetOn(); if (!gv.riding) return;
  gd.runMode = true; grun.root.visible = true; grun.hud.hidden = false; gardenBox.classList.add('running');
  grun.keep = { dist: gd.dist, pitch: gd.pitch }; gd.yaw = 0; gd.pitch = .32; gd.dist = 8; gd.camAt = null;
  const v = gv.veh; v.x = GRX; v.z = 0; v.h = Math.PI;
  grun.dash.forEach((d, i) => { d.position.z = -i * 6; }); grun.scen.forEach(g => grunPlaceScen(g, -Math.random() * 300 + 20)); grunReset();
  gardenMsg('🛣️ 바깥 길! 조이스틱으로 피하고 🦘 로 뛰어넘어요', 2800);
}
function grunReset() {
  for (const o of grun.obs) grun.root.remove(o.g); grun.obs = [];
  const v = gv.veh; Object.assign(grun, { x: 0, jy: 0, vy: 0, speed: 0, hearts: 3, stars: 0, inv: 0, over: false, startZ: v.z, nextZ: v.z - 45, hudText: '' });
  $g('gpanel').hidden = true;
}
function grunEnd(leaving) { // 🏡 돌아가기: 서쪽 문 안쪽에 탄 채로 돌아옴
  if (!gd.runMode) return; gd.runMode = false;
  for (const o of grun.obs) grun.root.remove(o.g); grun.obs = [];
  grun.root.visible = false; grun.hud.hidden = true; gardenBox.classList.remove('running'); $g('gpanel').hidden = true;
  Object.assign(gd, grun.keep || {}); gd.camAt = null; gd.sky.position.set(0, 0, 0);
  const v = gv.veh, p = gd.people[ctrl]; if (!v) return;
  v.x = -(GR - 4); v.z = 0; v.h = Math.PI / 2; v.speed = 0; v.jy = 0; v.g.visible = true; gd.yaw = -Math.PI / 2;
  if (p && gv.riding) gvPlace(p);
  if (!leaving) gardenMsg('🏡 정원으로 돌아왔어요', 1800);
}
function grunJump() { if (!grun.over && grun.jy <= .001) { grun.vy = 8.6; gardenBeep(700); } }
function grunDrive(p, side, dt) { // 앞으로는 저절로, 좌우는 조이스틱·화살표
  const v = gv.veh; if (!v) return;
  if (!grun.over) grun.speed = Math.min(30, grun.speed + dt * (grun.speed < 12 ? 9 : .25)); else grun.speed *= Math.max(0, 1 - dt * 3);
  const sd = Math.max(-1, Math.min(1, side));
  grun.x = Math.max(-GRUN_W, Math.min(GRUN_W, grun.x + sd * 8.5 * dt));
  grun.vy -= 22 * dt; grun.jy = Math.max(0, grun.jy + grun.vy * dt); if (!grun.jy) grun.vy = 0;
  v.x = GRX + grun.x; v.z -= grun.speed * dt; v.h = Math.PI - sd * .3; v.speed = grun.speed; v.jy = grun.jy;
  gvPlace(p);
}
const GRUN_OBS = [ // [이름, 반폭, 반깊이, 높이(이보다 높이 뛰면 넘음)]
  ['바위', .75, .6, .95], ['통나무', 1.35, .35, .7], ['구멍', 1.05, .9, .12], ['고깔', .35, .35, .8],
];
function grunSpawn(z) {
  const T = gd.T, snowy = gd.season === 'winter', lanes = [-2.6, 0, 2.6], free = Math.floor(Math.random() * 3), n = grun.startZ - z > 300 && Math.random() < .5 ? 2 : 1;
  for (let i = 0, used = 0; i < 3 && used < n; i++) {
    if (i === free) continue; used++;
    const k = Math.floor(Math.random() * GRUN_OBS.length), [, w, d, h] = GRUN_OBS[k], g = new T.Group(), x = lanes[i] + (Math.random() - .5) * .8;
    if (k === 0) { const r = pmesh(g, pgeo('runob0', () => new T.DodecahedronGeometry(.8, 0)), snowy ? '#f1f3f5' : '#868e96', 0, .55, 0); r.rotation.set(Math.random(), Math.random(), 0); }
    else if (k === 1) pmesh(g, pgeo('runob1', () => new T.CylinderGeometry(.35, .35, 2.7, 8).rotateZ(Math.PI / 2)), '#8a5a3a', 0, .35, 0);
    else if (k === 2) { const c = pmesh(g, pgeo('runob2', () => new T.CircleGeometry(1.05, 16).rotateX(-Math.PI / 2)), snowy ? '#5c8fb8' : '#3d5a80', 0, .03, 0); c.castShadow = false; c.scale.z = .85; }
    else { pmesh(g, pgeo('runob3', () => new T.ConeGeometry(.33, .8, 10)), '#ff6b2c', 0, .4, 0); pmesh(g, pgeo('runob3b', () => new T.CylinderGeometry(.27, .29, .12, 10)), '#ffffff', 0, .35, 0); }
    g.position.set(GRX + x, 0, z); grun.root.add(g); grun.obs.push({ g, k, x, z, w, d, h });
  }
  if (Math.random() < .6) { // 별: 빈 줄에, 가끔은 높이 떠서 뛰어야 먹음
    const high = Math.random() < .3, g = new T.Group(); pmesh(g, pgeo('runstar', () => new T.OctahedronGeometry(.32, 0)), pmat('#ffd43b', { emissive: '#ffd43b', emissiveIntensity: .9 }), 0, 0, 0).castShadow = false;
    g.position.set(GRX + lanes[free], high ? 2.4 : 1.1, z - 3); grun.root.add(g); grun.obs.push({ g, star: true, high, x: lanes[free], z: z - 3 });
  }
}
function grunFrame(now, dt) {
  const v = gv.veh, me3 = gd.people[ctrl]; if (!v || !me3) return;
  const pz = v.z, px = GRX + grun.x;
  for (const m of [grun.ground, grun.road, ...grun.edges]) m.position.z = pz - 300;
  for (const d of grun.dash) if (d.position.z > pz + 14) d.position.z -= 26 * 6;
  for (const g of grun.scen) if (g.position.z > pz + 25) grunPlaceScen(g, g.position.z - 320);
  grun.far.position.set(0, 0, pz); gd.sky.position.set(px, 0, pz); // 하늘 그림은 정원 둘레만 덮어서 따라오게 grun.light.position.set(px, 3.2, pz - 5); grun.light.intensity = night ? 45 : 0;
  while (grun.nextZ > pz - 140) { grunSpawn(grun.nextZ); grun.nextZ -= Math.max(10, 24 - (grun.startZ - pz) / 120) + Math.random() * 7; }
  for (let i = grun.obs.length - 1; i >= 0; i--) {
    const o = grun.obs[i]; if (o.z > pz + 8) { grun.root.remove(o.g); grun.obs.splice(i, 1); continue; }
    const dx = Math.abs(o.x - grun.x), dz = Math.abs(o.z - pz);
    if (o.star) { o.g.rotation.y += dt * 3; if (dx < 1.1 && dz < 1 && (o.high ? grun.jy > .8 : grun.jy < 1.3)) { grun.stars++; gardenBeep(1320); grun.root.remove(o.g); grun.obs.splice(i, 1); } continue; }
    if (grun.over || now < grun.inv || dx > o.w + .5 || dz > o.d + .5 || grun.jy > o.h) continue;
    grun.hearts--; grun.inv = now + 1500; grun.speed *= .4; gardenBeep(180); fxEmoji(me3, o.k === 2 ? '💦' : '💥', .8); say(me3, o.k === 2 ? '풍덩!' : '아야!', 1200);
    if (grun.hearts <= 0) grunOver();
  }
  v.g.visible = !(now < grun.inv && Math.floor(now / 110) % 2); // 부딪힌 뒤 잠깐 깜빡 (그동안은 안 다침)
  const m = Math.max(0, Math.round(grun.startZ - pz)), txt = `${'❤️'.repeat(Math.max(0, grun.hearts))}${'🤍'.repeat(3 - Math.max(0, grun.hearts))}  ${m} m  ⭐ ${grun.stars}`;
  if (txt !== grun.hudText) { grun.hudText = txt; grun.hud.lastChild.textContent = txt; }
}
function grunOver() {
  grun.over = true; const m = Math.round(grun.startZ - gv.veh.z), best = +localStorage.getItem('garden:runBest') || 0, isBest = m > best;
  if (isBest) localStorage.setItem('garden:runBest', m);
  panel(`<h3>🏁 다 달렸어요!</h3><p>달린 거리 <b>${m} m</b> · ⭐ ${grun.stars}개</p><p>${isBest ? '🎉 새 최고 기록!' : `최고 기록 ${best} m`}</p><div class="grid"><button data-r="again">🔁 다시 달리기</button><button data-r="home">🏡 정원으로 돌아가기</button></div>`, b => { if (b.dataset.r === 'again') grunReset(); else if (b.dataset.r === 'home') grunEnd(); });
}
