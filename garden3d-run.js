// ===== 비밀 정원 서쪽 문 밖 🛣️ 바깥 길: 탈것을 타고 앞으로 달리며 장애물을 피하고 🦘 로 뛰어넘는 놀이 =====
// 정원에서 멀리 떨어진 곳(GRX, 안개 너머)에 길을 깔고, 내 캐릭터·탈것(garden3d-ride.js)을 그대로 데려가 달림
// garden3d.js 가 grunStart(서쪽 문)·grunDrive(조종)·grunEnd(나갈 때)를, garden3d-people.js 의 doAct 가 grunJump 를, garden3d-ride.js 가 grunFrame 을 부름
const GRX = -1600, GRUN_W = 3.4; // 길 가운데 x, 좌우로 갈 수 있는 끝
const grun = { built: false, root: null, obs: [], scen: [], dash: [], segs: [], hud: null };

function grunBuild() {
  const T = gd.T, root = grun.root = new T.Group(), s = gd.season, snowy = s === 'winter'; gd.scene.add(root);
  const flat = (w, d, c, y) => { const m = pmesh(root, new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), c, GRX, y, 0); m.castShadow = false; return m; };
  grun.ground = flat(420, 760, SEASON_LOOK[s].ground, -.03); // 구간 땅 밑 바탕
  grun.road = flat(9, 760, snowy ? '#d5dde4' : '#b9a383', .01);
  grun.edges = [-4.5, 4.5].map(x => { const m = flat(.35, 760, snowy ? '#9fb3c4' : '#8a7454', .02); m.position.x = GRX + x; return m; });
  for (let i = 0; i < 26; i++) { const d = pmesh(root, pgeo('rundash', () => new T.BoxGeometry(.22, .03, 2.2)), '#fffdf6', GRX, .03, -i * 6); d.castShadow = false; grun.dash.push(d); }
  // 땅 구간 넷 (풍경마다 땅 색·물), 길가 물건 아흔 개: 뒤로 지나가면 앞으로 옮겨 그 자리 풍경으로 다시 만듦
  grun.segs = [0, 1, 2, 3].map(() => { const sg = new T.Group(); root.add(sg); const gm = pmesh(sg, pgeo('rtground', () => new T.PlaneGeometry(420, GRUN_L).rotateX(-Math.PI / 2)), '#7cb35a', GRX, 0, 0); gm.castShadow = false; const w = pmesh(sg, pgeo('rtwater', () => new T.PlaneGeometry(1, GRUN_L).rotateX(-Math.PI / 2)), '#3fa9f5', GRX, .02, 0); w.castShadow = false; sg.userData = { ground: gm, water: w }; return sg; });
  for (let i = 0; i < 90; i++) { const g = new T.Group(); grun.scen.push(g); root.add(g); }
  // 멀리 산 (나와 함께 움직여 늘 저 앞에 보임)
  grun.far = new T.Group(); root.add(grun.far);
  for (let i = 0; i < 9; i++) { const h = 50 + (i * 37) % 45, x = (i - 4) * 70 + (i % 2 ? 15 : -10), z = -330 - (i % 3) * 40; pmesh(grun.far, new T.ConeGeometry(h * .9, h, 7), snowy ? '#b8c4cc' : ['#7ea389', '#88a3a8', '#6f9a7e'][i % 3], x, h / 2, z).castShadow = false; pmesh(grun.far, new T.ConeGeometry(h * .3, h * .33, 7), '#f8f9fa', x, h * .84, z).castShadow = false; }
  // 도착 문: 10가지 풍경 끝 (체크무늬 현수막)
  const fin = grun.fin = new T.Group(); root.add(fin);
  for (const sx of [-1, 1]) pmesh(fin, pgeo('rtfpole', () => new T.CylinderGeometry(.18, .2, 5, 8)), '#ffffff', GRX + sx * 5.2, 2.5, 0);
  { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#212529' : '#ffffff'; x.fillRect(i * 16, j * 16, 16, 16); } const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; pmesh(fin, new T.BoxGeometry(10.8, 1.2, .15), new T.MeshStandardMaterial({ map: tex, roughness: .8 }), GRX, 4.6, 0); }
  { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.font = '700 64px Gaegu, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.strokeStyle = '#ffffff'; x.strokeText('도착!', 256, 50); x.fillStyle = '#e03131'; x.fillText('도착!', 256, 50); const sg = canvasSprite(c, 1.4); sg.position.set(GRX, 6.3, 0); fin.add(sg); }
  // 도착 문 너머: 정원 울타리와 담쟁이 문 (지나가면 정원으로)
  const home = grun.home = new T.Group(), snowy2 = gd.season === 'winter'; root.add(home);
  for (const sd of [-1, 1]) for (let x = 5; x < 80; x += 3) { pmesh(home, pgeo('rthedge', () => new T.BoxGeometry(3.05, 2.6, 2.2)), '#3f7d3f', GRX + sd * (x + 1.5), 1.3, 0).castShadow = false; if (snowy2) pmesh(home, pgeo('rthcap', () => new T.BoxGeometry(3.1, .3, 2.3)), '#ffffff', GRX + sd * (x + 1.5), 2.7, 0).castShadow = false; }
  pmesh(home, pgeo('rtarch', () => new T.TorusGeometry(4.6, .25, 10, 32, Math.PI)), '#ffffff', GRX, 3.4, 0);
  for (const sd of [-1, 1]) pmesh(home, pgeo('rtapost', () => new T.CylinderGeometry(.25, .28, 3.4, 8)), '#ffffff', GRX + sd * 4.6, 1.7, 0);
  for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI; pmesh(home, pgeo('rtrose', () => new T.IcosahedronGeometry(.32, 0)), ['#5fae55', '#ff8fab', '#4f9a4a', '#ffd43b'][i % 4], GRX + Math.cos(a) * 4.6, 3.4 + Math.sin(a) * 4.6, (i % 2 ? .3 : -.3)); }
  { const c = document.createElement('canvas'); c.width = 512; c.height = 112; const x = c.getContext('2d'); x.fillStyle = '#fff9db'; x.beginPath(); x.roundRect(8, 8, 496, 96, 28); x.fill(); x.lineWidth = 8; x.strokeStyle = '#8a5a3a'; x.stroke(); x.font = '700 62px Gaegu, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2b8a3e'; x.fillText('비밀 정원', 256, 58); const sg = canvasSprite(c, 1.5); sg.position.set(GRX, 9, 0); home.add(sg); }
  for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const g = new T.Group(); g.position.set(GRX + sd * (6.5 + i * 2.2), 0, 3 + (i % 2) * 1.5); GRUN_MAKE.flowers(g); home.add(g); }
  for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { const g = new T.Group(); g.position.set(GRX + sd * (9 + i * 9), 0, -8 - (i % 2) * 6); GRUN_MAKE.round(g, snowy2); g.scale.setScalar(1.4); home.add(g); }
  for (const sd of [-1, 1]) { const g = new T.Group(); g.position.set(GRX + sd * 5.6, 0, 2.2); GRUN_MAKE.lamp(g); home.add(g); }
  // 문 안쪽: 길 대신 잔디·돌길·꽃밭·나무 (정원 안이 보이게)
  pmesh(home, pgeo('rtlawn', () => new T.PlaneGeometry(170, 120).rotateX(-Math.PI / 2)), snowy2 ? '#eef2f5' : '#7cc46a', GRX, .05, -61.2).castShadow = false;
  for (let i = 0; i < 14; i++) pmesh(home, pgeo('rtstep', () => new T.CylinderGeometry(.9, .9, .06, 10)), '#d9cbb5', GRX + (i % 2 ? .5 : -.5), .08, -2.5 - i * 2).castShadow = false;
  for (const [x, z, r] of [[-9, -10, 3], [10, -14, 3.6], [-14, -24, 3.2], [8, -30, 2.8]]) { pmesh(home, pgeo('rtbed', () => new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2)), '#7a5c45', GRX + x, .07, z).scale.set(r, 1, r); for (let i = 0; i < 4; i++) { const g = new T.Group(); g.position.set(GRX + x + Math.cos(i * 1.6) * r * .5, .05, z + Math.sin(i * 1.6) * r * .5); if (!snowy2) GRUN_MAKE.flowers(g); home.add(g); } }
  { const g = new T.Group(); g.position.set(GRX - 3, .05, -42); GRUN_MAKE.house(g, snowy2); g.scale.setScalar(2.2); home.add(g); }
  grun.light = new T.PointLight('#fff1c9', 0, 40, 1.2); root.add(grun.light); // 밤에 앞을 비추는 등
  // 위쪽 알림판: 🏡 돌아가기 · 하트 · 거리 · 별
  const hud = grun.hud = Object.assign(document.createElement('div'), { id: 'grun', hidden: true });
  hud.innerHTML = '<button type="button">🏡 돌아가기</button><span class="hud" aria-live="off"></span>';
  hud.querySelector('button').onclick = () => grunEnd();
  gardenBox.append(hud); grun.built = true;
}

function grunStart() { // 서쪽 문을 지나면: 탈것에 태워 바깥 길로
  if (gd.runMode) return; const p = gd.people[ctrl]; if (!p) return;
  if (gp.hold) gardenDrop();
  if (!grun.built) grunBuild();
  if (!gv.veh) { const k = +localStorage.getItem('garden:gvk') || 0; gvSummon(k, +localStorage.getItem('garden:gvc' + k) || 0); }
  if (!gv.riding) gvGetOn(); if (!gv.riding) return;
  gd.runMode = true; grun.root.visible = true; grun.hud.hidden = false; gardenBox.classList.add('running');
  grun.keep = { dist: gd.dist, pitch: gd.pitch }; gd.yaw = 0; gd.pitch = .32; gd.dist = 8; gd.camAt = null;
  const v = gv.veh; v.x = GRX; v.z = 0; v.h = Math.PI;
  grunReset();
  gardenMsg('🛣️ 바깥 길! 조이스틱으로 피하고 🦘 로 뛰어넘어요', 2800);
}
function grunReset() {
  for (const o of grun.obs) grun.root.remove(o.g); grun.obs = [];
  const v = gv.veh; grunZones(v.z); Object.assign(grun, { x: 0, jy: 0, vy: 0, speed: 0, hearts: 3, stars: 0, inv: 0, over: false, startZ: v.z, nextZ: v.z - 45, hudText: '', t0: performance.now(), done: '' });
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
  if (!grun.over) grun.speed = Math.min(30, grun.speed + dt * (grun.speed < 12 ? 9 : .25)); else if (grun.done) grun.speed += (9 - grun.speed) * Math.min(1, dt * 1.5); else grun.speed *= Math.max(0, 1 - dt * 3);
  if (grun.done) side = Math.max(-1, Math.min(1, -grun.x)); // 도착 뒤엔 저절로 길 가운데로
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
  for (const g of grun.scen) { if (g.position.z > pz + 25) grunPlaceScen(g, g.position.z - 345); else if (g.userData.spin) g.userData.spin.rotation.z += dt * 1.2; }
  const zi = Math.max(0, Math.floor((grun.zone0 - pz) / GRUN_L));
  for (const sg of grun.segs) if (sg.idx < zi - 1) grunSeg(sg, sg.idx + 4); // 지나간 땅 구간은 저 앞 구간으로
  if (zi !== grun.zoneNow && zi < GRUN_THEMES.length) { grun.zoneNow = zi; if (zi > 0 || grun.startZ - pz > 1) gardenMsg(GRUN_THEMES[grunThemeAt(pz)][0], 1800); }
  grun.far.position.set(0, 0, pz); gd.sky.position.set(px, 0, pz); grun.light.position.set(px, 3.2, pz - 5); grun.light.intensity = night ? 45 : 0; // 하늘 그림은 정원 둘레만 덮어서 따라오게
  if (!grun.over && pz <= grun.finishZ) grunFinish();
  if (grun.done && pz <= grun.gateZ + 1) { grunEnd(true); gardenMsg(grun.done, 5000); return; }
  while (grun.nextZ > pz - 140 && grun.nextZ > grun.finishZ + 15) { grunSpawn(grun.nextZ); grun.nextZ -= Math.max(10, 24 - (grun.startZ - pz) / 120) + Math.random() * 7; }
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
function grunFinish() { // 10가지 풍경을 다 돌면: 도착 문을 지나 멈추고 정원으로 돌아감
  grun.over = true; const m = Math.round(grun.startZ - gv.veh.z), sec = Math.round((performance.now() - grun.t0) / 1000), bestT = +localStorage.getItem('garden:runBestTime') || 0, isBest = !bestT || sec < bestT;
  if (isBest) localStorage.setItem('garden:runBestTime', sec); if (m > (+localStorage.getItem('garden:runBest') || 0)) localStorage.setItem('garden:runBest', m);
  gardenBeep(1047); setTimeout(() => gardenBeep(1319), 150); setTimeout(() => gardenBeep(1568), 300); fxEmoji(gd.people[ctrl], '🎉', .9);
  gardenMsg('🏁 도착! 10가지 풍경을 다 돌았어요 · 정원 문으로 들어가요', 3000);
  grun.done = `🎉 완주! ${Math.floor(sec / 60)}분 ${sec % 60}초 · ⭐ ${grun.stars}개${isBest ? ' · 새 최고 기록!' : ` · 최고 ${Math.floor(bestT / 60)}분 ${bestT % 60}초`}`;
}
function grunOver() {
  grun.over = true; const m = Math.round(grun.startZ - gv.veh.z), best = +localStorage.getItem('garden:runBest') || 0, isBest = m > best;
  if (isBest) localStorage.setItem('garden:runBest', m);
  panel(`<h3>🏁 다 달렸어요!</h3><p>달린 거리 <b>${m} m</b> · ⭐ ${grun.stars}개</p><p>${isBest ? '🎉 새 최고 기록!' : `최고 기록 ${best} m`}</p><div class="grid"><button data-r="again">🔁 다시 달리기</button><button data-r="home">🏡 정원으로 돌아가기</button></div>`, b => { if (b.dataset.r === 'again') grunReset(); else if (b.dataset.r === 'home') grunEnd(); });
}

// ----- 길가 풍경 10가지: 260 m 마다 바뀜 (순서는 달릴 때마다 섞음) -----
const GRUN_L = 260;
const GRUN_THEMES = [ // [이름, 땅 색, 겨울엔 눈 덮임?, 물 {x: 길 가운데서, w, c}, 물건들 [[이름, 무게, 쪽 L·R·B, 가까이, 멀리]]]
  ['🌲 숲길', '#7cb35a', true, null, [['fir', 4], ['round', 3], ['bush', 2], ['rock', 1]]],
  ['🌷 꽃밭', '#8fcf6a', false, null, [['flowers', 6], ['sunflower', 3], ['round', 1, 'B', 14, 45]]],
  ['🏖️ 바닷가', '#f2dfa7', false, { x: -112, w: 190, c: '#3fa9f5' }, [['palm', 3, 'L', 6, 14], ['umbrella', 2, 'L', 6, 14], ['palm', 3, 'R'], ['umbrella', 2, 'R', 7, 25], ['sandcastle', 2, 'R', 7, 20]]],
  ['🏘️ 마을', '#a5d070', true, null, [['house', 5, 'B', 8, 30], ['fence', 2, 'B', 6, 8], ['lamp', 2, 'B', 5.5, 6.5], ['round', 2]]],
  ['🏜️ 사막', '#e8c27a', false, null, [['cactus', 5], ['dune', 3, 'B', 12, 45], ['rock', 1], ['pyramid', 1, 'B', 40, 80]]],
  ['🚜 농장', '#b5d36b', true, null, [['barn', 2, 'B', 12, 35], ['hay', 4], ['windmill', 1, 'B', 15, 40], ['fence', 3, 'B', 6, 8]]],
  ['🏙️ 도시', '#c3c9cf', false, null, [['tower', 7, 'B', 8, 30], ['lamp', 3, 'B', 5.5, 6.5]]],
  ['🍭 사탕나라', '#ffc9de', false, null, [['lollipop', 3], ['cane', 2], ['cupcake', 2], ['gumdrop', 3]]],
  ['🍄 버섯숲', '#5f9e4e', false, null, [['mushroom', 6], ['bush', 1], ['fir', 1, 'B', 15, 45]]],
  ['🦆 호숫가', '#9ccc65', true, { x: 42, w: 56, c: '#5fb4ef' }, [['reeds', 4, 'R', 12, 14.5], ['round', 3, 'L'], ['bush', 2, 'L'], ['duck', 2, 'R', 18, 55]]],
];
const GRUN_MAKE = { // 길가 물건 (g 에 붙임, 앞은 +z, 바닥은 y 0)
  trunk(g, h = 1.6) { pmesh(g, pgeo('rttrunk' + h, () => new gd.T.CylinderGeometry(.18, .26, h, 6)), '#7a5236', 0, h / 2, 0); },
  fir(g, snow) { GRUN_MAKE.trunk(g); for (let j = 0; j < 3; j++) pmesh(g, pgeo('rtfir' + j, () => new gd.T.ConeGeometry(1.6 - j * .4, 1.8, 7)), j === 2 && snow ? '#ffffff' : '#2f7a4a', 0, 1.9 + j * 1.05, 0); },
  round(g, snow) { GRUN_MAKE.trunk(g); const lf = { spring: ['#f7b6cf', '#fbd5e3', '#7cc46a'], summer: ['#4f9a4a', '#3f8a4a', '#5fae55'], autumn: ['#e8590c', '#fab005', '#c2255c'], winter: ['#f4f7f9', '#e2eaf0', '#dfe8ee'] }[snow ? 'winter' : gd.season === 'winter' ? 'summer' : gd.season]; pmesh(g, pgeo('rtround', () => new gd.T.IcosahedronGeometry(1.5, 1)), lf[Math.floor(Math.random() * 3)], 0, 2.6, 0).scale.y = .85; },
  bush(g, snow) { pmesh(g, pgeo('rtbush', () => new gd.T.IcosahedronGeometry(.8, 1)), snow ? '#e9eef2' : '#5fae55', 0, .45, 0).scale.y = .7; },
  rock(g) { pmesh(g, pgeo('rtrock', () => new gd.T.DodecahedronGeometry(.7, 0)), '#9aa1a8', 0, .35, 0); },
  house(g, snow) { const T = gd.T; pmesh(g, pgeo('rthouse', () => new T.BoxGeometry(2.6, 1.8, 2.2)), ['#fff3bf', '#ffd8a8', '#d0ebff', '#ffe3e3'][Math.floor(Math.random() * 4)], 0, .9, 0); const r = pmesh(g, pgeo('rtroof', () => new T.ConeGeometry(2.2, 1.3, 4)), snow ? '#ffffff' : ['#c0684f', '#4dabf7', '#5c7cfa'][Math.floor(Math.random() * 3)], 0, 2.45, 0); r.rotation.y = Math.PI / 4; pmesh(g, pgeo('rtdoor', () => new T.BoxGeometry(.6, 1, .05)), '#8a5a3a', 0, .5, 1.12); for (const sx of [-1, 1]) pmesh(g, pgeo('rtwin', () => new T.BoxGeometry(.45, .45, .05)), pmat('#ffe8a3', { emissive: '#ffd43b', emissiveIntensity: night ? 1 : .1 }), sx * .8, 1.1, 1.12); },
  fence(g, snow) { const T = gd.T; for (const z of [-2, 0, 2]) pmesh(g, pgeo('rtpost', () => new T.BoxGeometry(.15, 1, .15)), '#f8f0e3', 0, .5, z); for (const y of [.4, .8]) pmesh(g, pgeo('rtrail', () => new T.BoxGeometry(.08, .12, 4.2)), snow ? '#ffffff' : '#f8f0e3', 0, y, 0); g.userData.noTurn = true; },
  lamp(g) { const T = gd.T; pmesh(g, pgeo('rtpole', () => new T.CylinderGeometry(.07, .09, 3.4, 6)), '#495057', 0, 1.7, 0); pmesh(g, pgeo('rtbulb', () => new T.SphereGeometry(.25, 10, 8)), pmat('#fff3bf', { emissive: '#ffe066', emissiveIntensity: night ? 2 : .2 }), 0, 3.5, 0); },
  flowers(g) { const T = gd.T, cs = ['#ff6b6b', '#ffd43b', '#da77f2', '#ffffff', '#ff8fab', '#74c0fc']; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .3 + (i % 3) * .45; pmesh(g, pgeo('rtstem', () => new T.CylinderGeometry(.03, .03, .5, 4)), '#4f9a4a', Math.cos(a) * r, .25, Math.sin(a) * r); pmesh(g, pgeo('rtbloom', () => new T.IcosahedronGeometry(.16, 0)), cs[(i + Math.floor(Math.random() * 6)) % 6], Math.cos(a) * r, .55, Math.sin(a) * r); } },
  sunflower(g) { const T = gd.T; pmesh(g, pgeo('rtsfstem', () => new T.CylinderGeometry(.06, .08, 2.4, 6)), '#4f9a4a', 0, 1.2, 0); const h = pmesh(g, pgeo('rtsf', () => new T.CylinderGeometry(.55, .55, .1, 12).rotateX(Math.PI / 2)), '#ffd43b', 0, 2.5, .05); pmesh(h, pgeo('rtsfc', () => new T.CylinderGeometry(.25, .25, .14, 10).rotateX(Math.PI / 2)), '#6b4423', 0, 0, .02); g.userData.noTurn = true; },
  palm(g) { const T = gd.T; let x = 0, y = 0; for (let i = 0; i < 6; i++) { const s = pmesh(g, pgeo('rtpalm', () => new T.CylinderGeometry(.16, .2, .8, 6)), '#a0764c', x, y + .4, 0); s.rotation.z = -i * .06; x += .05 * i; y += .78; } for (let i = 0; i < 7; i++) { const l = pmesh(g, pgeo('rtfrond', () => new T.BoxGeometry(.35, .06, 2.2).translate(0, 0, 1.1)), '#3f9142', x, y, 0); l.rotation.set(.5, i / 7 * Math.PI * 2, 0); } pmesh(g, pgeo('rtcoco', () => new T.SphereGeometry(.16, 6, 5)), '#6b4423', x + .2, y - .15, .1); },
  umbrella(g) { const T = gd.T; pmesh(g, pgeo('rtupole', () => new T.CylinderGeometry(.04, .04, 2.2, 5)), '#ffffff', 0, 1.1, 0); pmesh(g, pgeo('rtutop', () => new T.ConeGeometry(1.3, .6, 8)), ['#ff6b6b', '#4dabf7', '#ffd43b', '#f783ac'][Math.floor(Math.random() * 4)], 0, 2.2, 0); pmesh(g, pgeo('rttowel', () => new T.BoxGeometry(.9, .04, 1.8)), ['#ffffff', '#74c0fc', '#ffa8a8'][Math.floor(Math.random() * 3)], .9, .03, .3); },
  sandcastle(g) { const T = gd.T, c = '#e6c77f'; pmesh(g, pgeo('rtsc', () => new T.BoxGeometry(1.6, .7, 1.6)), c, 0, .35, 0); for (const [x, z] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) { pmesh(g, pgeo('rtsct', () => new T.CylinderGeometry(.25, .3, 1.1, 8)), c, x, .55, z); pmesh(g, pgeo('rtscr', () => new T.ConeGeometry(.3, .35, 8)), c, x, 1.27, z); } pmesh(g, pgeo('rtflag', () => new T.BoxGeometry(.03, .5, .3)), '#ff6b6b', .7, 1.7, .85); },
  cactus(g) { const T = gd.T, c = '#3f9142'; pmesh(g, pgeo('rtcac', () => new T.CapsuleGeometry(.32, 2.2, 4, 8)), c, 0, 1.4, 0); for (const sx of [-1, 1]) { pmesh(g, pgeo('rtcarm', () => new T.CapsuleGeometry(.18, .6, 4, 6)), c, sx * .55, 1.6 + sx * .2, 0); pmesh(g, pgeo('rtcarm2', () => new T.CapsuleGeometry(.18, .35, 4, 6).rotateZ(Math.PI / 2)), c, sx * .4, 1.25 + sx * .2, 0); } if (Math.random() < .4) pmesh(g, pgeo('rtcflw', () => new T.IcosahedronGeometry(.14, 0)), '#ff8fab', 0, 2.75, 0); },
  dune(g) { pmesh(g, pgeo('rtdune', () => new gd.T.SphereGeometry(4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)), '#e3b866', 0, 0, 0).scale.set(1.4, .35, 1); },
  pyramid(g) { const p = pmesh(g, pgeo('rtpyr', () => new gd.T.ConeGeometry(9, 9, 4)), '#d9b25f', 0, 4.5, 0); p.rotation.y = Math.PI / 4; },
  barn(g, snow) { const T = gd.T; pmesh(g, pgeo('rtbarn', () => new T.BoxGeometry(4, 3, 5)), '#c92a2a', 0, 1.5, 0); const r = pmesh(g, pgeo('rtbroof', () => new T.CylinderGeometry(2.4, 2.4, 5.2, 3).rotateX(Math.PI / 2)), snow ? '#ffffff' : '#5c3b26', 0, 3.4, 0); r.rotation.z = Math.PI / 2; r.scale.set(.75, 1, 1); pmesh(g, pgeo('rtbdoor', () => new T.BoxGeometry(1.8, 2, .05)), '#f8f0e3', 0, 1, 2.52); },
  hay(g) { pmesh(g, pgeo('rthay', () => new gd.T.CylinderGeometry(.8, .8, 1.3, 12).rotateZ(Math.PI / 2)), '#e9c46a', 0, .8, 0); },
  windmill(g) { const T = gd.T; pmesh(g, pgeo('rtwm', () => new T.CylinderGeometry(.9, 1.5, 6, 8)), '#f8f0e3', 0, 3, 0); pmesh(g, pgeo('rtwmr', () => new T.ConeGeometry(1.2, 1.4, 8)), '#c0684f', 0, 6.7, 0); const b = new T.Group(); b.position.set(0, 5.6, 1.3); g.add(b); for (let i = 0; i < 4; i++) { const s = pmesh(b, pgeo('rtblade', () => new T.BoxGeometry(.5, 3.4, .06).translate(0, 1.7, 0)), '#fffdf6', 0, 0, 0); s.rotation.z = i * Math.PI / 2; } g.userData.spin = b; g.userData.noTurn = true; },
  tower(g) { const T = gd.T, h = 6 + 2 * Math.floor(Math.random() * 7), w = 3 + Math.floor(Math.random() * 3); const b = pmesh(g, pgeo('rttower' + h + 'x' + w, () => new T.BoxGeometry(w, h, w)), ['#adb5bd', '#ced4da', '#a5d8ff', '#ffd8a8', '#d0bfff'][Math.floor(Math.random() * 5)], 0, h / 2, 0); b.castShadow = false; const lit = pmat('#ffe8a3', { emissive: '#ffd43b', emissiveIntensity: night ? 1.2 : .05 }); for (let y = 1.5; y < h - .5; y += 1.6) for (const x of [-w / 4, w / 4]) pmesh(g, pgeo('rtbwin', () => new T.BoxGeometry(.6, .7, .05)), lit, x, y, w / 2 + .03).castShadow = false; g.userData.noTurn = true; },
  lollipop(g) { const T = gd.T; pmesh(g, pgeo('rtlstick', () => new T.CylinderGeometry(.07, .07, 2.6, 6)), '#ffffff', 0, 1.3, 0); const c = ['#ff6b6b', '#cc5de8', '#ffd43b', '#4dabf7'][Math.floor(Math.random() * 4)]; pmesh(g, pgeo('rtlpop', () => new T.CylinderGeometry(.9, .9, .2, 20).rotateX(Math.PI / 2)), c, 0, 3.2, 0); pmesh(g, pgeo('rtlring', () => new T.TorusGeometry(.55, .1, 6, 20)), '#ffffff', 0, 3.2, .12); g.userData.noTurn = true; },
  cane(g) { const T = gd.T; for (let i = 0; i < 6; i++) pmesh(g, pgeo('rtcane', () => new T.CylinderGeometry(.18, .18, .5, 8)), i % 2 ? '#ffffff' : '#e03131', 0, .25 + i * .5, 0); const h = pmesh(g, pgeo('rtcaneh', () => new T.TorusGeometry(.45, .18, 6, 12, Math.PI)), '#e03131', .45, 3, 0); h.rotation.z = 0; },
  cupcake(g) { const T = gd.T; pmesh(g, pgeo('rtcup', () => new T.CylinderGeometry(1, .75, 1, 12)), ['#ffa8a8', '#a5d8ff', '#b2f2bb'][Math.floor(Math.random() * 3)], 0, .5, 0); pmesh(g, pgeo('rtcream', () => new T.SphereGeometry(1.05, 12, 8)), '#fff0f6', 0, 1.25, 0).scale.y = .7; pmesh(g, pgeo('rtcherry', () => new T.SphereGeometry(.22, 8, 6)), '#e03131', 0, 2, 0); },
  gumdrop(g) { pmesh(g, pgeo('rtgum', () => new gd.T.SphereGeometry(.8, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2)), pmat(['#ff6b6b', '#51cf66', '#fcc419', '#845ef7', '#ff922b'][Math.floor(Math.random() * 5)], { roughness: .3 }), 0, 0, 0).scale.y = 1.3; },
  mushroom(g) { const T = gd.T, s = 1 + Math.random() * 1.6; g.scale.setScalar(s); pmesh(g, pgeo('rtmst', () => new T.CylinderGeometry(.3, .4, 1.4, 8)), '#fff9db', 0, .7, 0); pmesh(g, pgeo('rtmcap', () => new T.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)), ['#e03131', '#f08c00', '#9c36b5'][Math.floor(Math.random() * 3)], 0, 1.3, 0).scale.y = .7; for (let i = 0; i < 5; i++) pmesh(g, pgeo('rtmdot', () => new T.SphereGeometry(.12, 6, 4)), '#ffffff', Math.cos(i * 1.26) * .6, 1.75, Math.sin(i * 1.26) * .6); g.userData.keepScale = true; },
  reeds(g) { const T = gd.T; for (let i = 0; i < 7; i++) { const x = (Math.random() - .5) * 1.2, z = (Math.random() - .5) * 1.2, h = 1.2 + Math.random(); pmesh(g, pgeo('rtreed', () => new T.CylinderGeometry(.03, .04, 1, 4)), '#6a8f3a', x, h / 2, z).scale.y = h; pmesh(g, pgeo('rtcat', () => new T.CapsuleGeometry(.07, .25, 3, 5)), '#6b4423', x, h + .1, z); } },
  duck(g) { const T = gd.T; g.position.y = .05; pmesh(g, pgeo('rtduck', () => new T.SphereGeometry(.4, 8, 6)), '#ffffff', 0, .3, 0).scale.set(1, .7, 1.3); pmesh(g, pgeo('rtduckh', () => new T.SphereGeometry(.22, 8, 6)), '#2b8a3e', 0, .7, .35); pmesh(g, pgeo('rtbeak', () => new T.ConeGeometry(.08, .2, 5).rotateX(Math.PI / 2)), '#ff922b', 0, .68, .6); },
};
function grunThemeAt(z) { if (grun.finishZ && z < grun.finishZ) return 1; const i = Math.max(0, Math.floor((grun.zone0 - z) / GRUN_L)); return grun.order[i % grun.order.length]; }
function grunZones(z0) { // 달리기를 시작할 때: 풍경 순서를 섞고 땅·물·길가 물건을 새로 깖
  grun.zone0 = z0 + 30; grun.finishZ = grun.zone0 - GRUN_THEMES.length * GRUN_L; grun.gateZ = grun.finishZ - 45; if (grun.fin) { grun.fin.position.z = grun.finishZ; grun.home.position.z = grun.gateZ; } const o = GRUN_THEMES.map((_, i) => i).slice(1).sort(() => Math.random() - .5); grun.order = [0, ...o]; grun.zoneNow = -1; // 처음은 늘 숲길
  grun.segs.forEach((s, i) => grunSeg(s, i - 1));
  grun.dash.forEach((d, i) => { d.position.z = z0 - i * 6; });
  grun.scen.forEach(g => grunPlaceScen(g, z0 - Math.random() * 320 + 25));
}
function grunSeg(s, idx) { // 땅 한 구간 (길이 GRUN_L): 그 구간 풍경의 땅 색과 물
  const [, ground, snowOK, water] = GRUN_THEMES[idx >= GRUN_THEMES.length ? 1 : grun.order[Math.max(0, idx) % grun.order.length]], snow = snowOK && gd.season === 'winter';
  s.idx = idx; s.position.z = grun.zone0 - idx * GRUN_L - GRUN_L / 2; s.userData.ground.material = pmat(snow ? '#eef2f5' : ground);
  s.userData.water.visible = !!water; if (water) { s.userData.water.position.x = GRX + water.x; s.userData.water.scale.x = water.w; s.userData.water.material = pmat(snow ? '#8ec5ef' : water.c, { roughness: .15 }); }
}
function grunPlaceScen(g, z) { // 길가 물건 하나: 그 자리 풍경에서 골라 새로 만듦
  const [, , snowOK, , items] = GRUN_THEMES[grunThemeAt(z)], snow = snowOK && gd.season === 'winter';
  let r = Math.random() * items.reduce((a, it) => a + it[1], 0), it = items[0]; for (const x of items) { r -= x[1]; if (r <= 0) { it = x; break; } }
  const [name, , side = 'B', near = 7, far = 45] = it, sd = side === 'L' ? -1 : side === 'R' ? 1 : Math.random() < .5 ? -1 : 1;
  g.clear(); g.scale.setScalar(1); g.userData = {}; g.position.set(GRX + sd * (near + Math.random() * (far - near)), 0, z); GRUN_MAKE[name](g, snow);
  g.rotation.y = g.userData.noTurn ? (sd < 0 ? Math.PI / 2 : -Math.PI / 2) : Math.random() * 6; // 울타리·건물 등은 길을 봄
  if (!g.userData.keepScale) g.scale.setScalar(.8 + Math.random() * .5);
}
