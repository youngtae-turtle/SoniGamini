// ===== 비밀 정원 놀거리 (garden3d.js 가 gardenPlayBuild·Open·Live·Light·Tap·Frame 을 부름) =====
// 14 꽃 심고 키우기: 🌱 로 내 앞에 씨앗을 심고, 하루 한 번 물을 주면 씨앗 → 새싹 → 꽃봉오리 → 꽃 (물 준 날 3일)
// 15 정원 꾸미기: 🪴 로 장식을 내 앞에 놓음. 꽃·장식은 Firebase gardenWorld 에 저장되어 가족 모두 같은 정원 (같이 접속이 될 때만). 치우기는 놓은 사람만
// 16 연못 낚시 · 17 나비 잡기 · 오늘의 보물(하루 3개, 사람마다 자리가 다름): 📖 도감은 gardenDex/<내 아이디> (같이 접속이 안 되면 이 기기에만)
// 18 📷 사진: 가족이 옆에 모여 손 흔들고 찰칵 → 일상기록에 올리거나 저장 · 19 정자 앞 게시판: 다가오는 일정과 여행 사진 (누르면 크게)
// 20 화질: ⚡ 로 자동·높음·보통·낮음. 자동이면 버벅일 때 한 단계씩 낮춤 (빛 번짐 → 그림자 해상도 → 그림자·풀 절반)
const PLANTS = [['해바라기', '#ffd43b', '🌻'], ['튤립', '#ff6b6b', '🌷'], ['장미', '#e64980', '🌹'], ['데이지', '#ffffff', '🌼'], ['수국', '#74c0fc', '💠']];
const DECOR = [['화분', '🪴'], ['등불', '🏮'], ['바람개비', '🎡'], ['새집', '🐦'], ['버섯', '🍄'], ['돌탑', '🪨'], ['곰 인형', '🧸'], ['플라밍고', '🦩']];
const FISH = [['붕어', '🐟', 30], ['송사리', '🐟', 25], ['잉어', '🐠', 15], ['금붕어', '🐠', 10], ['미꾸라지', '🪱', 8], ['헌 장화', '👢', 8], ['메기', '🐟', 6], ['무지개송어', '🌈', 4], ['비단잉어', '🎏', 2], ['황금잉어', '✨', .7]];
const BUGS = [['배추흰나비', '#f8f9fa'], ['노랑나비', '#ffd43b'], ['호랑나비', '#ffa94d'], ['제비나비', '#495057'], ['부전나비', '#91a7ff']];
const GEMS = [['네잎클로버', '🍀'], ['도토리', '🌰'], ['조개껍데기', '🐚'], ['반짝돌', '💎'], ['옛날 동전', '🪙'], ['깃털', '🪶']];
const TOYS = [['비치볼', '⚽', [3.5, 27.5]], ['꽃바구니', '🧺', [-3.8, 26]], ['물뿌리개', '🚿', [10.5, -4]]]; // 주울 수 있는 장난감 [이름, 그림, 처음 자리]
const MAX_THINGS = 60, POND = [28, 0], BOARD = { x: 3.8, z: -24.5 }; // 꽃·장식 각각 최대 개수, 연못 가운데, 게시판 자리
const QUALITY = [['auto', '⚡', '자동'], ['2', '✨', '높음'], ['1', '🙂', '보통'], ['0', '🐢', '낮음']];
const kstDay = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
const gp = { hold: null, toys: [], plants: {}, decor: {}, dex: null, unsub: [], geos: {}, mats: {}, glow: [], spin: [], fish: null, ctxKey: '', gems: [], samples: [], board: null };
const $g = id => document.getElementById(id);
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); }; // 붕어를 / 잉어를 · 장화를
const emptyDex = () => ({ fish: {}, bug: {}, gem: {}, found: {}, gift: {} });

// ----- 만들기 -----
function gardenPlayBuild() {
  const T = gd.T;
  // 게시판 (정자 앞): 나무 기둥 둘 + 글·사진을 그린 판
  const bg = new T.Group(); bg.position.set(BOARD.x, 0, BOARD.z); bg.rotation.y = -.35; gd.scene.add(bg);
  for (const sd of [-1, 1]) pmesh(bg, pgeo('post', () => new T.BoxGeometry(.16, 3.2, .16)), '#8a6a4f', sd * 1.7, 1.6, -.05);
  pmesh(bg, pgeo('boardback', () => new T.BoxGeometry(3.6, 2.3, .12)), '#8a6a4f', 0, 2.05, -.08);
  pmesh(bg, pgeo('boardroof', () => new T.BoxGeometry(3.9, .14, .5)), '#c0684f', 0, 3.28, 0);
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 640 }), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  gp.board = { c, tex, mesh: new T.Mesh(new T.PlaneGeometry(3.4, 2.125), new T.MeshStandardMaterial({ map: tex, roughness: .9 })), events: [], photos: [] };
  gp.board.mesh.position.set(0, 2.05, .0); bg.add(gp.board.mesh); gd.blocks.push([BOARD.x, BOARD.z, 1.5]);
  drawBoard();
  // 낚시찌와 낚싯줄
  gp.bob = pmesh(gd.scene, pgeo('bob', () => new T.SphereGeometry(.13, 10, 8)), '#ff6b6b', 0, 0, 0); gp.bob.visible = false;
  gp.line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: '#f8f9fa' })); gp.line.visible = false; gd.scene.add(gp.line);
  // 오늘의 보물 반짝이 셋
  gp.gemMeshes = [0, 1, 2].map(() => { const m = pmesh(gd.scene, pgeo('gem', () => new T.OctahedronGeometry(.2, 0)), new T.MeshStandardMaterial({ color: '#fff3bf', emissive: '#ffe066', emissiveIntensity: 1.5, roughness: .2 }), 0, .5, 0); m.castShadow = false; m.visible = false; return m; });
  // 주울 수 있는 장난감 셋 (이 기기에서만, 정원을 다시 열면 제자리)
  gp.toys = TOYS.map(([name, emoji, home], i) => { const g = toyMesh(i); g.position.set(home[0], 0, home[1]); gd.scene.add(g); return { i, name, emoji, home, g }; });
  // 왼쪽 도구 줄
  const tools = $g('gtools');
  for (const [key, label, aria] of [['seed', '🌱', '씨앗 심기'], ['decor', '🪴', '정원 꾸미기'], ['photo', '📷', '사진 찍기'], ['dex', '📖', '도감'], ['q', '⚡', '화질']]) {
    const b = Object.assign(document.createElement('button'), { textContent: label, title: aria, ariaLabel: aria }); b.dataset.t = key; tools.append(b);
  }
  gardenFunBuild();
  tools.onclick = e => { const b = e.target.closest('button'); if (!b || !b.dataset.t) return; ({ seed: seedMenu, decor: decorMenu, photo: takePhoto, dex: showDex, q: cycleQuality })[b.dataset.t](); }; // 🪄·🙌 는 따로 열림
  $g('gctx').onclick = e => { const b = e.target.closest('button'); if (b && gp.ctxActs) gp.ctxActs[+b.dataset.i](); };
}
function toyMesh(i) {
  const T = gd.T, g = new T.Group();
  if (i === 0) { ['#ff6b6b', '#ffffff', '#4dabf7', '#ffd43b'].forEach((c, k) => pmesh(g, pgeo('ball' + k, () => new T.SphereGeometry(.3, 12, 10, k * Math.PI / 2, Math.PI / 2)), pmat(c, { flatShading: false }), 0, .3, 0)); } // 비치볼
  else if (i === 1) { pmesh(g, pgeo('basket', () => new T.LatheGeometry([[0, 0], [.28, 0], [.36, .32], [.34, .34]].map(([x, y]) => new T.Vector2(x, y)), 12)), pmat('#c8955f', { side: T.DoubleSide }), 0, 0, 0); pmesh(g, pgeo('bhandle', () => new T.TorusGeometry(.32, .03, 6, 16, Math.PI)), '#a9805a', 0, .32, 0); for (let k = 0; k < 6; k++) pmesh(g, pgeo('bflower', () => new T.IcosahedronGeometry(.08, 0)), ['#ff8fab', '#ffd43b', '#ffffff'][k % 3], Math.cos(k) * .18, .34, Math.sin(k) * .18); } // 꽃바구니
  else { pmesh(g, pgeo('can', () => new T.CylinderGeometry(.2, .23, .38, 12)), '#51cf66', 0, .19, 0); const sp = pmesh(g, pgeo('spout', () => new T.CylinderGeometry(.03, .05, .45, 6)), '#40c057', .28, .3, 0); sp.rotation.z = -.9; pmesh(g, pgeo('chandle', () => new T.TorusGeometry(.14, .03, 6, 12, Math.PI)), '#40c057', -.12, .38, 0).rotation.z = .6; } // 물뿌리개
  return g;
}
function pgeo(key, make) { return gp.geos[key] ||= make(); }
function pmat(c, o = {}) { return gp.mats[c + JSON.stringify(o)] ||= new gd.T.MeshStandardMaterial({ color: c, roughness: .8, flatShading: true, ...o }); }
function pmesh(parent, geo, m, x, y, z) { const o = new gd.T.Mesh(geo, typeof m === 'string' ? pmat(m) : m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; }

// ----- 열 때·같이 접속 -----
function gardenPlayOpen() {
  $g('gpanel').hidden = true; stopFish(); gp.ctxKey = ''; setCtx([]);
  if (!gd.db) gp.dex = gp.dex || JSON.parse(localStorage.getItem('garden:dex') || 'null') || emptyDex();
  placeGems();
  const left = gp.gems.filter(gm => !gm.found).length;
  clearTimeout(gp.gemT); if (left) gp.gemT = setTimeout(() => { if (!gardenBox.hidden) gardenMsg(`💎 오늘의 보물 ${left}개가 정원 어딘가에 숨어 있어요 · 가까이 가면 반짝여요`, 5000); }, 7600);
  const mode = localStorage.getItem('garden:q') || 'auto';
  setQuality(mode === 'auto' ? +(localStorage.getItem('garden:autoq') || 2) : +mode);
  if (!gp.boardLoaded) { gp.boardLoaded = true; loadBoard(); }
  gardenFunOpen();
}
function gardenPlayLive(on) {
  for (const off of gp.unsub) off(); gp.unsub = [];
  if (!on || !gd.db) return;
  gp.unsub.push(gd.db.on('gardenWorld', v => syncWorld(v || {})));
  gp.unsub.push(gd.db.on('gardenBall', funBall));
  gp.unsub.push(gd.db.on('gardenDex/' + me(), v => { gp.dex = { ...emptyDex(), ...(v || {}) }; placeGems(); }));
}
function saveDex(path, val) {
  let o = gp.dex; const ks = path.split('/'); ks.slice(0, -1).forEach(k => { o = o[k] ||= {}; }); o[ks[ks.length - 1]] = val;
  if (gd.db) gd.db.set(`gardenDex/${me()}/${path}`, val).catch(() => {}); else localStorage.setItem('garden:dex', JSON.stringify(gp.dex));
}
function gardenPlayLight(lampsOn) { for (const m of gp.glow) m.emissiveIntensity = lampsOn ? 2.5 : .15; }

// ----- 14·15 꽃과 장식: 가족 모두 같은 정원 -----
function syncWorld(v) {
  for (const [kind, store, build] of [['plants', gp.plants, plantMesh], ['decor', gp.decor, decorMesh]]) {
    const now = v[kind] || {};
    for (const id of Object.keys(store)) if (!now[id]) { gd.scene.remove(store[id].g); delete store[id]; }
    for (const [id, o] of Object.entries(now)) {
      const key = JSON.stringify(o), had = store[id]; if (had && had.key === key) continue;
      if (had) { gd.scene.remove(had.g); gp.spin = gp.spin.filter(s => s.g !== had.g); }
      const g = build(o); g.position.set(o.x, 0, o.z); gd.scene.add(g); store[id] = { key, v: o, g };
    }
  }
  funSync(v); // 소원·선물·오리·눈사람 (garden3d-fun.js)
}
const stageOf = o => Math.min(3, o.n | 0);
function plantMesh(o) {
  const T = gd.T, g = new T.Group(), st = stageOf(o), k = PLANTS[o.k] ? o.k : 0, c = PLANTS[k][1];
  pmesh(g, pgeo('mound', () => new T.SphereGeometry(.4, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2)), '#7a5c45', 0, 0, 0).scale.y = .45;
  if (st === 0) { pmesh(g, pgeo('seed', () => new T.IcosahedronGeometry(.07, 0)), '#c9a46a', 0, .2, 0); return g; }
  const h = [0, .3, .75, k === 0 ? 1.6 : 1.05][st];
  pmesh(g, pgeo('stem' + h, () => { const s = new T.CylinderGeometry(.03, .045, h, 5); s.translate(0, h / 2, 0); return s; }), '#4f9a4a', 0, .15, 0);
  for (const sd of [-1, 1]) { const l = pmesh(g, pgeo('leaf', () => new T.SphereGeometry(.17, 7, 4)), '#5fae55', sd * .15, .15 + h * .4, 0); l.scale.set(1, .3, .55); l.rotation.z = sd * .4; }
  const top = .15 + h;
  if (st === 2) { const b = pmesh(g, pgeo('bud', () => new T.SphereGeometry(.12, 8, 6)), '#86c27f', 0, top + .08, 0); b.scale.y = 1.4; pmesh(g, pgeo('budtip', () => new T.SphereGeometry(.07, 6, 4)), c, 0, top + .2, 0); return g; }
  const head = new T.Group(); head.position.y = top; g.add(head);
  if (k === 0 || k === 3) { // 해바라기·데이지: 꽃잎 고리 + 가운데
    const big = k === 0, pr = big ? .32 : .2;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, p = pmesh(head, pgeo('petal' + big, () => new T.SphereGeometry(big ? .13 : .08, 6, 4)), c, Math.cos(a) * pr, 0, Math.sin(a) * pr); p.scale.set(1.8, .35, .8); p.rotation.y = -a; }
    pmesh(head, pgeo('disk' + big, () => new T.CylinderGeometry(big ? .22 : .1, big ? .22 : .1, .08, 12)), big ? '#6b4423' : '#fab005', 0, .02, 0);
    head.rotation.x = big ? -.6 : -.3;
  } else if (k === 1) { pmesh(head, pgeo('tulip', () => new T.LatheGeometry([[0, 0], [.14, .05], [.18, .22], [.13, .36]].map(([x, y]) => new T.Vector2(x, y)), 6)), pmat(c, { side: T.DoubleSide }), 0, 0, 0); }
  else if (k === 2) { pmesh(head, pgeo('rose', () => new T.IcosahedronGeometry(.2, 1)), c, 0, .12, 0); pmesh(head, pgeo('rosein', () => new T.IcosahedronGeometry(.13, 0)), '#a61e4d', 0, .24, 0); }
  else { for (let i = 0; i < 9; i++) pmesh(head, pgeo('hyd', () => new T.IcosahedronGeometry(.11, 0)), i % 3 ? c : '#b197fc', Math.cos(i * 2.4) * .16 * Math.sqrt(i / 9 + .2), .1 + (i % 3) * .07, Math.sin(i * 2.4) * .16 * Math.sqrt(i / 9 + .2)); }
  return g;
}
function decorMesh(o) {
  const T = gd.T, g = new T.Group(), k = o.k; g.rotation.y = o.r || 0;
  const cyl = (r1, r2, h, n = 8) => pgeo(`c${r1},${r2},${h},${n}`, () => new T.CylinderGeometry(r1, r2, h, n)), sph = (r, d = 1) => pgeo(`s${r},${d}`, () => new T.IcosahedronGeometry(r, d));
  if (k === 0) { pmesh(g, pgeo('pot', () => new T.LatheGeometry([[0, 0], [.32, 0], [.42, .5], [.46, .55], [0, .55]].map(([x, y]) => new T.Vector2(x, y)), 10)), '#d9714e', 0, 0, 0); pmesh(g, sph(.45), '#5fae55', 0, .9, 0); for (let i = 0; i < 5; i++) pmesh(g, sph(.08, 0), ['#ff8fab', '#ffd43b', '#ffffff'][i % 3], Math.cos(i * 1.3) * .35, 1 + (i % 2) * .2, Math.sin(i * 1.3) * .35); }
  else if (k === 1) { pmesh(g, cyl(.05, .07, 1.4), '#4f535d', 0, .7, 0); const m = new T.MeshStandardMaterial({ color: '#ffe8a3', emissive: '#ffb84d', emissiveIntensity: .15 }); gp.glow.push(m); pmesh(g, pgeo('lamp', () => new T.BoxGeometry(.4, .5, .4)), m, 0, 1.65, 0); pmesh(g, pgeo('lamproof', () => new T.ConeGeometry(.36, .3, 4)), '#c92a2a', 0, 2.05, 0).rotation.y = Math.PI / 4; if (typeof night !== 'undefined') m.emissiveIntensity = night ? 2.5 : .15; }
  else if (k === 2) { pmesh(g, cyl(.04, .05, 1.6), '#f8f9fa', 0, .8, 0); const w = new T.Group(); w.position.set(0, 1.6, .08); g.add(w); ['#ff6b6b', '#ffd43b', '#4dabf7', '#51cf66'].forEach((c, i) => { const b = pmesh(w, pgeo('blade', () => { const s = new T.ConeGeometry(.22, .5, 3); s.translate(0, .28, 0); return s; }), pmat(c, { side: T.DoubleSide }), 0, 0, 0); b.rotation.z = i * Math.PI / 2; b.scale.z = .2; }); gp.spin.push({ g, w }); }
  else if (k === 3) { pmesh(g, cyl(.05, .06, 1.7), '#8a6a4f', 0, .85, 0); pmesh(g, pgeo('bhouse', () => new T.BoxGeometry(.5, .5, .5)), '#f6b77c', 0, 1.95, 0); pmesh(g, pgeo('broof', () => new T.ConeGeometry(.45, .35, 4)), '#4dabf7', 0, 2.37, 0).rotation.y = Math.PI / 4; pmesh(g, cyl(.08, .08, .05, 10), '#3b2a1e', 0, 2, .25).rotation.x = Math.PI / 2; }
  else if (k === 4) { pmesh(g, cyl(.12, .16, .45), '#fff9db', 0, .22, 0); const cap = pmesh(g, pgeo('cap', () => new T.SphereGeometry(.42, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)), '#e03131', 0, .4, 0); cap.scale.y = .7; for (let i = 0; i < 5; i++) pmesh(g, sph(.05, 0), '#ffffff', Math.cos(i * 1.26) * .25, .62, Math.sin(i * 1.26) * .25); }
  else if (k === 5) { [[.42, .1], [.33, .34], [.24, .54], [.15, .7]].forEach(([r, y], i) => { const s = pmesh(g, sph(r, 1), ['#adb5bd', '#868e96', '#ced4da', '#adb5bd'][i], (i % 2) * .04, y, 0); s.scale.y = .55; }); }
  else if (k === 6) { pmesh(g, sph(.32), '#c08a5a', 0, .32, 0); pmesh(g, sph(.26), '#c08a5a', 0, .8, 0); for (const sd of [-1, 1]) { pmesh(g, sph(.1, 0), '#a0703f', sd * .2, 1.02, 0); pmesh(g, sph(.11, 0), '#c08a5a', sd * .3, .4, .12); } pmesh(g, sph(.1, 0), '#f1d9b5', 0, .76, .22); pmesh(g, sph(.035, 0), '#2b2b2b', 0, .8, .31); }
  else { pmesh(g, cyl(.02, .02, .9, 4), '#e64980', -.06, .45, 0); pmesh(g, cyl(.02, .02, .9, 4), '#e64980', .06, .45, 0); const b = pmesh(g, sph(.28), '#f783ac', 0, 1, 0); b.scale.set(1.5, .8, .9); const n = pmesh(g, cyl(.04, .05, .7, 5), '#f783ac', .3, 1.4, 0); n.rotation.z = -.4; pmesh(g, sph(.11, 0), '#f783ac', .44, 1.75, 0); pmesh(g, pgeo('beak', () => new T.ConeGeometry(.05, .16, 4)), '#343a40', .56, 1.71, 0).rotation.z = -1.9; }
  return g;
}
function spotProblem(x, z) {
  if (Math.hypot(x, z) > GR - 1.5) return '울타리에 너무 가까워요';
  if (Math.abs(x) < 2 || Math.abs(z) < 2 || Math.hypot(x, z) < 7.8) return '길 위에는 놓을 수 없어요';
  if ([[13, 13], [-13, 13], [13, -13], [-13, -13]].some(([a, b]) => Math.hypot(x - a, z - b) < 6.7)) return '꽃밭 안에는 놓을 수 없어요';
  if (gd.blocks.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + .7)) return '여기는 자리가 없어요';
  if (Math.hypot(x, z + 30) < 5) return '정자 안은 비워 둬요';
  if ((gp.zones || []).some(([zx, zz, zr]) => Math.hypot(x - zx, z - zz) < zr)) return '놀이터·모닥불 자리예요';
  if (Object.values(fs.builds).some(o => Math.hypot(x - o.x, z - o.z) < 1.6)) return '바로 옆에 다른 게 있어요';
  if ([...Object.values(gp.plants), ...Object.values(gp.decor)].some(o => Math.hypot(x - o.v.x, z - o.v.z) < 1.1)) return '바로 옆에 다른 게 있어요';
}
function spotAhead() { // 내 앞 1.6 (카메라가 보는 쪽)
  const p = gd.people[ctrl]; if (!p) return null;
  const x = Math.round((p.x - Math.sin(gd.yaw) * 1.6) * 100) / 100, z = Math.round((p.z - Math.cos(gd.yaw) * 1.6) * 100) / 100, bad = spotProblem(x, z);
  if (bad) { gardenMsg(`🙅 ${bad} · 잔디 빈 곳에서 해 봐요`); return null; }
  return { x, z };
}
const needLive = () => { if (gd.db) return true; gardenMsg('🌐 꽃 심기·꾸미기는 같이 접속이 될 때 할 수 있어요'); return false; };
function seedMenu() {
  if (!needLive()) return;
  panel(`<h3>🌱 무슨 씨앗을 심을까요?</h3><p>내 앞 잔디에 심어요 · 하루 한 번 물을 주면 3일 만에 꽃이 펴요</p><div class="grid">${PLANTS.map(([n, , e], i) => `<button data-k="${i}">${e} ${n}</button>`).join('')}</div>`, b => {
    const k = +b.dataset.k, at = spotAhead(); if (!at) return;
    if (Object.keys(gp.plants).length >= MAX_THINGS) return gardenMsg('정원에 꽃이 가득해요 · 하나 치우고 심어요');
    $g('gpanel').hidden = true;
    gd.db.set('gardenWorld/plants/' + gd.db.key(), { k, ...at, by: me(), at: Date.now(), n: 0, d: '' }).then(() => say(gd.people[ctrl], `${PLANTS[k][2]} 씨앗 심었어요!`), err => gardenMsg('심지 못했어요: ' + err.message));
  });
}
function decorMenu() {
  if (!needLive()) return;
  panel(`<h3>🪴 무엇을 놓을까요?</h3><p>내 앞에 놓여요 · 가까이 가면 🗑 로 치울 수 있어요 (놓은 사람만)</p><div class="grid">${DECOR.map(([n, e], i) => `<button data-k="${i}">${e} ${n}</button>`).join('')}</div>`, b => {
    const k = +b.dataset.k, at = spotAhead(); if (!at) return;
    if (Object.keys(gp.decor).length >= MAX_THINGS) return gardenMsg('장식이 가득해요 · 하나 치우고 놓아요');
    $g('gpanel').hidden = true;
    gd.db.set('gardenWorld/decor/' + gd.db.key(), { k, ...at, r: Math.round((gd.yaw + Math.PI) * 100) / 100, by: me(), at: Date.now() }).then(() => gardenBeep(700), err => gardenMsg('놓지 못했어요: ' + err.message));
  });
}
function water(id) {
  const it = gp.plants[id]; if (!it || !gd.db) return; const o = it.v, today = kstDay(), p = gd.people[ctrl];
  if (o.d === today) return say(p, '💧 오늘은 벌써 물을 줬어요 · 내일 또!');
  const n = (o.n | 0) + 1;
  gd.db.set('gardenWorld/plants/' + id, { ...o, n, d: today }).then(() => say(p, n >= 3 && (o.n | 0) < 3 ? `${PLANTS[o.k][2]} 꽃이 활짝 폈어요!` : n >= 3 ? '💧 촉촉하게~' : '💧 쑥쑥 자라라~'), err => gardenMsg('물을 주지 못했어요: ' + err.message));
}
function removeThing(kind, id) { if (gd.db) gd.db.remove(`gardenWorld/${kind}/${id}`).then(() => gardenBeep(440), err => gardenMsg('치우지 못했어요: ' + err.message)); }

// ----- 줍기·놓기: 장난감과 내가 놓은 장식을 들고 다니다가 내 앞에 놓음 -----
// 드는 법: two 두 손 앞에 (공·장식) · can·basket 오른손에 늘어뜨려 · flower 가슴 앞에 한 손 · stick 막대를 길게 앞으로 (마시멜로)
const HOLD3 = { two: [0, .78, .42, .6, 0], can: [-.42, .3, .12, .5, -Math.PI / 2], basket: [-.44, .28, .08, .45, 0], flower: [-.14, .95, .34, .45, 0] }; // x, 아래 끝 높이, z, 가장 긴 쪽, 돌림 (물뿌리개 주둥이는 앞으로)
function holdMesh(g, p = gd.people[ctrl], kind = g.userData.kind || 'two') {
  const T = gd.T; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.userData.kind = kind;
  if (kind === 'stick') { g.position.set(0, .95, .3); g.rotation.x = -.35; }
  else {
    const [x, y, z, big, ry] = HOLD3[kind] || HOLD3.two; g.rotation.y = ry; g.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(g), sz = box.getSize(new T.Vector3()), k = Math.min(1, big / Math.max(sz.x, sz.y, sz.z));
    g.scale.setScalar(k); g.position.set(x, y - box.min.y * k, z); g.userData.lift = -box.min.y * k; g.userData.tall = sz.y * k; g.userData.deep = sz.z * k;
  }
  g.userData.base = { x: g.position.x, y: g.position.y, z: g.position.z, rx: g.rotation.x, ry: g.rotation.y }; // 몸짓은 이 자리를 기준으로 (heldFrame)
  p.rig.root.add(g); p.holding = true; p.holdKind = kind;
}
function gardenPickUp(it) {
  const p = gd.people[ctrl]; if (!p || gp.hold) return;
  if (it.type === 'toy') { gd.scene.remove(it.g); holdMesh(it.g, p, ['two', 'basket', 'can'][it.toy.i] || 'two'); gp.hold = it; }
  else {
    if (!gd.db) return; gp.hold = { ...it, busy: true }; // 서버에서 지우고 나서 손에 듦 (그 사이 두 번 누르지 않게)
    gd.db.remove('gardenWorld/decor/' + it.id).then(() => { const g = decorMesh(it.v); holdMesh(g, p, 'two'); gp.hold = { ...it, g }; gp.ctxKey = ''; }, err => { gp.hold = null; gardenMsg('들지 못했어요: ' + err.message); });
  }
  gp.ctxKey = ''; gardenBeep(760); startAct(p, GEST.pick); say(p, `${it.name} 들었다!`, 1600);
}
function placeHeld() {
  const h = gp.hold, p = gd.people[ctrl]; if (!h || h.busy || !p) return;
  const f = p.facing ?? 0, x = Math.round((p.x + Math.sin(f) * 1.2) * 100) / 100, z = Math.round((p.z + Math.cos(f) * 1.2) * 100) / 100;
  if (h.type === 'bouquet') { releaseHeld(); return say(p, '꽃을 내려놨어요 🌷', 1600); }
  const putDown = () => { startAct(p, GEST.pick); p.rig.root.remove(h.g); delete h.g.userData.base; p.holding = false; gp.hold = null; gp.ctxKey = ''; gardenBeep(520); };
  if (h.type === 'toy') {
    if (Math.hypot(x, z) > GR - 1 || gd.blocks.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + .3)) return gardenMsg('🙅 여기는 놓을 수 없어요 · 빈 곳을 보고 놓아요');
    putDown(); h.g.scale.setScalar(1); h.g.rotation.set(0, f, 0); h.g.position.set(x, 0, z); gd.scene.add(h.g); return;
  }
  const bad = spotProblem(x, z); if (bad) return gardenMsg(`🙅 ${bad} · 잔디 빈 곳을 보고 놓아요`);
  if (!gd.db) return gardenMsg('🌐 같이 접속이 끊겨서 지금은 놓을 수 없어요');
  h.busy = true;
  gd.db.set('gardenWorld/decor/' + gd.db.key(), { k: h.v.k, x, z, r: Math.round((f + Math.PI) * 100) / 100, by: me(), at: Date.now() }).then(putDown, err => { h.busy = false; gardenMsg('놓지 못했어요: ' + err.message); });
}
function gardenDrop() { // 정원을 나갈 때: 들고 있던 것은 제자리로
  const h = gp.hold, p = gd.people[ctrl]; if (!h) return; gp.hold = null;
  if (p) { p.holding = false; if (h.g) p.rig.root.remove(h.g); }
  if (h.type === 'toy') { h.g.scale.setScalar(1); h.g.rotation.set(0, 0, 0); h.g.position.set(h.toy.home[0], 0, h.toy.home[1]); gd.scene.add(h.g); }
  else if (h.type === 'decor' && gd.db) gd.db.set('gardenWorld/decor/' + h.id, h.v).catch(() => {});
}

// ----- 16 낚시 · 17 나비·보물 -----
function startFish() {
  const p = gd.people[ctrl], dx = p.x - POND[0], dz = p.z - POND[1], d = Math.hypot(dx, dz) || 1;
  gp.fish = { phase: 'wait', until: performance.now() + 1500 + Math.random() * 3500, x: POND[0] + dx / d * 2.6, z: POND[1] + dz / d * 2.6, px: p.x, pz: p.z };
  p.seat = p.sitting = null; p.tx = p.x; p.tz = p.z; gardenBeep(520); startAct(p, GEST.cast);
}
function stopFish() { gp.fish = null; if (gp.bob) gp.bob.visible = gp.line.visible = false; gp.ctxKey = ''; }
function hookFish() {
  const f = gp.fish; if (!f || f.phase !== 'bite') return;
  let r = Math.random() * FISH.reduce((a, x) => a + x[2], 0), i = 0; while ((r -= FISH[i][2]) > 0) i++;
  const [name, e] = FISH[i], had = (gp.dex.fish || {})[i] | 0; saveDex('fish/' + i, had + 1); stopFish();
  startAct(gd.people[ctrl], GEST.reel); say(gd.people[ctrl], `${e} ${name}!`); gardenMsg(`🎣 ${josa(name, '을', '를')} 낚았어요${had ? '' : ' · 🆕 도감에 새로!'} (${Object.keys(gp.dex.fish).length}/${FISH.length})`);
}
function catchBug(fl) {
  const p = gd.people[ctrl];
  startAct(p, GEST.catch);
  if (Math.random() < .3) { fl.ph += 2.5; return say(p, '훨훨~ 놓쳤다!'); }
  const [name] = BUGS[fl.kind], had = (gp.dex.bug || {})[fl.kind] | 0; fl.gone = performance.now() + 60000; saveDex('bug/' + fl.kind, had + 1);
  say(p, `🦋 ${name}!`); gardenMsg(`🦋 ${josa(name, '을', '를')} 잡았다가 놓아 줬어요${had ? '' : ' · 🆕 도감에 새로!'} (${Object.keys(gp.dex.bug).length}/${BUGS.length})`); gardenBeep(990);
}
function placeGems() { // 오늘 날짜와 내 아이디로 정해지는 자리 셋 (사람마다 다르고 날마다 바뀜)
  if (!gp.dex || !gp.gemMeshes) return;
  let h = 0; for (const ch of kstDay() + me()) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0;
  const rnd = () => { h = Math.imul(h ^ h >>> 15, 2246822507) + 0x9e3779b9 >>> 0; return h / 4294967296; };
  const bits = (gp.dex.found || {})[kstDay()] | 0; gp.gems = [];
  for (let i = 0, tries = 0; i < 3 && tries < 400; tries++) {
    const a = rnd() * Math.PI * 2, r = 9 + rnd() * 25, x = Math.cos(a) * r, z = Math.sin(a) * r, kind = Math.floor(rnd() * GEMS.length);
    if (Math.abs(x) < 2 || Math.abs(z) < 2 || Math.hypot(x, z + 30) < 5 || [[13, 13], [-13, 13], [13, -13], [-13, -13]].some(([p, q]) => Math.hypot(x - p, z - q) < 6.7) || gd.blocks.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + .5)) continue; // 길·정자·꽃밭·나무·연못은 피함 (장식 옆은 괜찮음)
    gp.gems.push({ i, x, z, kind, found: !!(bits & 1 << i) }); i++;
  }
}
function pickGem(gm) {
  gm.found = true; const bits = (gp.dex.found || {})[kstDay()] | 0; saveDex('found/' + kstDay(), bits | 1 << gm.i);
  const [name, e] = GEMS[gm.kind], had = (gp.dex.gem || {})[gm.kind] | 0; saveDex('gem/' + gm.kind, had + 1);
  const left = gp.gems.filter(g => !g.found).length;
  startAct(gd.people[ctrl], GEST.pick); say(gd.people[ctrl], `${e} 찾았다!`); gardenMsg(`💎 ${josa(name, '을', '를')} 찾았어요 · ${left ? `오늘 보물 ${left}개 남았어요` : '오늘 보물을 다 찾았어요! 내일 또 숨어요'}`); gardenBeep(1320);
}
function showDex() {
  const d = gp.dex || emptyDex(), sec = (title, list, got, pick) => `<h4>${title} ${Object.keys(got).length}/${list.length}</h4><div class="grid">${list.map((x, i) => got[i] ? `<span class="dex">${pick(x)} ${x[0]} ×${got[i]}</span>` : '<span class="dex">❓</span>').join('')}</div>`;
  const mine = Object.values(gp.plants).filter(o => o.v.by === me()), bloom = mine.filter(o => stageOf(o.v) === 3).length;
  panel(`<h3>📖 ${memberName(me())}의 정원 도감</h3>${sec('🎣 물고기', FISH, d.fish || {}, x => x[1])}${sec('🦋 나비', BUGS, d.bug || {}, () => '🦋')}${sec('💎 보물', GEMS, d.gem || {}, x => x[1])}<h4>🌱 내가 심은 꽃 ${mine.length}송이 · 활짝 핀 꽃 ${bloom}송이</h4><h4>🎁 받은 선물</h4><p>${Object.entries(d.gift || {}).map(([w, n]) => `${memberName(w)} ${n}번`).join(' · ') || '아직 없어요'}</p>${gd.db ? '' : '<p>같이 접속이 안 될 때 모은 건 이 기기에만 저장돼요</p>'}`);
}

// ----- 18 사진 -----
async function takePhoto() {
  const p = gd.people[ctrl]; if (!p) return;
  $g('gpanel').hidden = true;
  if (!gd.live) { let i = 0; for (const q of Object.values(gd.people)) if (q !== p) { i++; const off = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 1.3; q.seat = q.sitting = null; q.x = q.tx = p.x + Math.cos(gd.yaw) * off; q.z = q.tz = p.z - Math.sin(gd.yaw) * off; q.next = performance.now() + 15000; wave(q); } } // 혼자 노는 정원: 가족이 옆에 모임
  wave(p); say(p, '하나, 둘, 셋! 📷', 1600);
  await new Promise(r => setTimeout(r, 700));
  if (gardenBox.hidden) return;
  if (gd.bloom.enabled) gd.comp.render(); else gd.ren.render(gd.scene, gd.cam); // 그린 바로 뒤에 베껴야 그림이 남아 있음
  const src = gd.ren.domElement, k = Math.min(1, 1600 / Math.max(src.width, src.height)), c = Object.assign(document.createElement('canvas'), { width: Math.round(src.width * k), height: Math.round(src.height * k) }), x = c.getContext('2d');
  x.drawImage(src, 0, 0, c.width, c.height);
  const fs = Math.round(c.height * .045); x.font = `700 ${fs}px Gaegu, sans-serif`; x.textAlign = 'right'; x.fillStyle = '#fff'; x.shadowColor = '#0008'; x.shadowBlur = 6;
  x.fillText(`🌷 비밀 정원 · ${kstDay().replace(/-/g, '.')}`, c.width - fs * .6, c.height - fs * .6);
  const photo = c.toDataURL('image/jpeg', .88);
  const fl = Object.assign(document.createElement('div'), { className: 'gflash' }); gardenBox.append(fl); setTimeout(() => fl.remove(), 500); gardenBeep(1500);
  panel(`<h3>📷 찰칵!</h3><img src="${photo}" alt="정원에서 찍은 사진"><p><input id="gcap" maxlength="150" value="비밀 정원에서 📷" aria-label="사진 설명"></p><p><button data-a="up">📤 일상기록에 올리기</button> <a class="btn" download="비밀정원-${kstDay()}.jpg" href="${photo}">💾 저장</a></p>`, async b => {
    if (b.dataset.a !== 'up' || typeof api === 'undefined') return;
    b.disabled = true; b.textContent = '올리는 중…';
    try { await api({ action: 'daily-add', photo, caption: $g('gcap').value.trim() }); $g('gpanel').hidden = true; gardenMsg('📤 일상기록에 올렸어요'); }
    catch (err) { b.disabled = false; b.textContent = '📤 다시 올리기'; gardenMsg('올리지 못했어요: ' + err.message); }
  });
}

// ----- 19 게시판: 다가오는 일정(달력·D-Day)과 최근 여행 사진 둘 -----
async function loadBoard() {
  try {
    const load = (typeof cacheGet === 'function' && cacheGet('load')) || await api({ action: 'load' }), today = kstDay();
    gp.board.events = (load.events || []).filter(e => e.date >= today).sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 10);
    drawBoard();
    const tl = (typeof cacheGet === 'function' && cacheGet('trip-list')) || await api({ action: 'trip-list' });
    const trips = (tl.trips || []).filter(t => (t.photos || []).length).sort((a, b) => a.start < b.start ? 1 : -1).slice(0, 2);
    for (const t of trips) {
      const out = await api({ action: 'trip-photo', id: t.id, fileId: t.photos[0] }), im = new Image();
      await new Promise(ok => { im.onload = im.onerror = ok; im.src = out.photo; });
      gp.board.photos.push({ im, title: t.title || t.place || '여행' }); drawBoard();
    }
  } catch (e) { console.warn('garden board', e); }
}
const dLabel = date => { const n = Math.round((Date.parse(date) - Date.parse(kstDay())) / 864e5); return n ? `D-${n}` : '오늘!'; };
function drawBoard() {
  const { c, tex, events, photos } = gp.board, x = c.getContext('2d');
  x.fillStyle = '#c8955f'; x.fillRect(0, 0, 1024, 640); x.fillStyle = '#fffdf6'; x.fillRect(24, 24, 976, 592);
  x.fillStyle = '#4a3b2a'; x.font = '700 58px Gaegu, sans-serif'; x.fillText('📌 우리 가족 게시판', 56, 100);
  x.font = '700 38px Gaegu, sans-serif';
  const wishes = recentWishes(), rows = events.slice(0, wishes.length ? 3 : 6);
  if (!rows.length) x.fillText('다가오는 일정이 없어요', 64, 190);
  rows.forEach((e, i) => { x.fillStyle = e.dday ? '#e8590c' : '#4a3b2a'; x.fillText(`${e.date.slice(5).replace('-', '/')} ${memberName(e.who)} · ${e.text}`.slice(0, 22), 64, 180 + i * 64); x.fillStyle = '#868e96'; x.fillText(dLabel(e.date), 470, 180 + i * 64); });
  if (wishes.length) { // 분수에 빈 소원 (하루)
    x.fillStyle = '#4a3b2a'; x.font = '700 42px Gaegu, sans-serif'; x.fillText('🪙 오늘의 소원', 56, 420); x.font = '700 34px Gaegu, sans-serif';
    wishes.slice(0, 3).forEach((w, i) => { x.fillStyle = '#5c7cfa'; x.fillText(`${memberName(w.by)}: ${w.text}`.slice(0, 24), 64, 476 + i * 50); });
  }
  photos.forEach(({ im, title }, i) => {
    const px = 600, py = 64 + i * 276, w = 360, h = 230; x.fillStyle = '#8a6a4f'; x.fillRect(px - 10, py - 10, w + 20, h + 20);
    if (im.naturalWidth) { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / s, sh = h / s; x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, px, py, w, h); }
    x.fillStyle = '#fffdf6cc'; x.fillRect(px, py + h - 46, w, 46); x.fillStyle = '#4a3b2a'; x.font = '700 30px Gaegu, sans-serif'; x.fillText(`✈ ${title}`.slice(0, 16), px + 12, py + h - 14);
  });
  tex.needsUpdate = true;
}
function gardenPlayTap(rc) {
  if (!gp.board || !rc.intersectObject(gp.board.mesh)[0]) return false;
  const ev = gp.board.events;
  panel(`<h3>📌 우리 가족 게시판</h3>${ev.length ? `<ul class="glist">${ev.map(e => `<li>${e.date.slice(5).replace('-', '/')} <b>${memberName(e.who)}</b> ${String(e.text).replace(/</g, '&lt;')} <small>${dLabel(e.date)}</small></li>`).join('')}</ul>` : '<p>다가오는 일정이 없어요</p>'}${recentWishes().length ? `<h4>🪙 오늘의 소원</h4><ul class="glist">${recentWishes().map(w => `<li><b>${memberName(w.by)}</b> ${String(w.text).replace(/</g, '&lt;')}</li>`).join('')}</ul>` : ''}<p><a class="btn" href="calendar.html">📅 달력</a> <a class="btn" href="dday.html">⏳ D-Day</a> <a class="btn" href="travel.html">✈ 여행기록</a></p>`);
  return true;
}

// ----- 20 화질 -----
function setQuality(q, why) {
  gd.q = q; const pr = [.75, 1, Math.min(1.5, devicePixelRatio || 1)][q];
  gd.ren.setPixelRatio(pr); gd.comp.setPixelRatio(pr); gd.w = 0; // 다음 프레임에 크기를 다시 맞춤
  gd.bloom.enabled = q === 2;
  const size = q === 2 ? 2048 : 1024; if (gd.sun.shadow.mapSize.x !== size) { gd.sun.shadow.mapSize.set(size, size); if (gd.sun.shadow.map) { gd.sun.shadow.map.dispose(); gd.sun.shadow.map = null; } }
  gd.sun.castShadow = !night && q > 0; setOutlines(q > 0);
  if (gd.grass) gd.grass.count = q === 0 ? Math.floor(gd.ng / 2) : gd.ng;
  const b = document.querySelector('#gtools [data-t="q"]'), mode = localStorage.getItem('garden:q') || 'auto';
  if (b) b.textContent = QUALITY.find(([m]) => m === mode)[1];
  gp.samples = []; if (why) gardenMsg(why);
}
function cycleQuality() {
  const mode = localStorage.getItem('garden:q') || 'auto', next = QUALITY[(QUALITY.findIndex(([m]) => m === mode) + 1) % QUALITY.length];
  localStorage.setItem('garden:q', next[0]);
  setQuality(next[0] === 'auto' ? +(localStorage.getItem('garden:autoq') || 2) : +next[0], `${next[1]} 화질: ${next[2]}${next[0] === 'auto' ? ' (버벅이면 저절로 낮춰요)' : ''}`);
}

// ----- 상황에 맞는 버튼 (액션 버튼 + 왼쪽 위 목록) -----
function setCtx(list) {
  const key = '#' + list.map(([l]) => l).join('|'); if (key === gp.ctxKey) return; // '#': 빈 목록도 '' (다시 그리기) 와 달라야 버튼이 비워짐
  gp.ctxKey = key;
  const [main, ...rest] = list, b = $g('gact'); gp.actMain = main && main[1]; // 첫째는 점프 밑 액션 버튼(E 키), 나머지는 가운데 아래
  if (b) { const l = main ? main[0] : '✋ 줍기·놓기'; b.textContent = l.split(' ')[0]; b.title = b.ariaLabel = l + ' (E 키)'; b.disabled = !main; } // 버튼엔 그림만, 무엇을 하는지는 이름표로
  gp.ctxActs = rest.map(([, act]) => act);
  $g('gctx').innerHTML = rest.map(([l], i) => `<button data-i="${i}">${l}</button>`).join('');
}
function panel(html, onClick) {
  const el = $g('gpanel'); el.innerHTML = html + '<p><button data-x>닫기</button></p>'; el.hidden = false; el.scrollTop = 0;
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) { el.hidden = true; return; } if (onClick) onClick(b); };
}

// ----- 매 프레임 -----
function gardenPlayFrame(now, dt, me3) {
  const t = now / 1000, mode = localStorage.getItem('garden:q') || 'auto';
  if (mode === 'auto' && dt > 0 && dt < .25 && !document.hidden) { // 자동 화질: 120번 그린 평균이 초당 24번보다 느리면 한 단계 낮추고, 초당 50번보다 빠르면 다시 올림 (예전에 낮춘 채로 굳지 않게)
    gp.samples.push(dt);
    if (gp.samples.length >= 120) { const avg = gp.samples.reduce((a, b) => a + b) / gp.samples.length; gp.samples = []; if (avg < 1 / 50 && gd.q < 2) { localStorage.setItem('garden:autoq', gd.q + 1); setQuality(gd.q + 1); } else if (avg > 1 / 24 && gd.q > 0) { localStorage.setItem('garden:autoq', gd.q - 1); setQuality(gd.q - 1, `⚡ 화면이 버벅여서 화질을 ${gd.q === 2 ? '보통' : '낮음'}으로 낮췄어요`); } }
  }
  for (const it of Object.values(gp.plants)) it.g.rotation.z = Math.sin(t * 1.6 + it.v.x) * .05;
  for (const s of gp.spin) s.w.rotation.z = t * 4;
  for (const [i, m] of gp.gemMeshes.entries()) { const gm = gp.gems[i], d = gm && Math.hypot(gm.x - me3.x, gm.z - me3.z); m.visible = !!gm && !gm.found && d < 9; if (m.visible) { m.position.set(gm.x, .45 + Math.sin(t * 3 + i) * .12, gm.z); m.rotation.y = t * 2; m.material.emissiveIntensity = 1 + (9 - d) / 3 + Math.sin(t * 8) * .5; } }
  const f = gp.fish;
  if (f) {
    if (Math.hypot(me3.x - f.px, me3.z - f.pz) > 1.2) stopFish(); // 걸어가면 그만
    else {
      if (f.phase === 'wait' && now > f.until) { f.phase = 'bite'; f.until = now + 900; gardenBeep(1100); gp.ctxKey = ''; }
      else if (f.phase === 'bite' && now > f.until) { stopFish(); say(gd.people[ctrl], '앗, 놓쳤다!'); }
      if (gp.fish) {
        const dip = f.phase === 'bite' ? -.12 + Math.sin(t * 30) * .05 : Math.sin(t * 2) * .02;
        gp.bob.visible = gp.line.visible = true; gp.bob.position.set(f.x, .2 + dip, f.z);
        const pa = gp.line.geometry.attributes.position; pa.setXYZ(0, me3.x, 1.5, me3.z); pa.setXYZ(1, f.x, .2 + dip, f.z); pa.needsUpdate = true;
      }
    }
  }
  gardenFunFrame(now, dt, me3);
  if (now - (gp.ctxAt || 0) < 150) return; gp.ctxAt = now; // 버튼은 0.15초마다 다시 봄
  if (gp.fish) return setCtx(gp.fish.phase === 'bite' ? [['❗ 낚아채기!', hookFish]] : [['🎣 기다리는 중… (그만)', stopFish]]);
  const list = [], near = (o, r) => Math.hypot(o.x - me3.x, o.z - me3.z) < r;
  funCtx(list, me3, 'first'); // 찾았다·먹기·선물·물뿌리개·공 차기
  if (gp.hold) { if (gp.hold.type !== 'mallow') list.push([`🤲 ${gp.hold.name} 놓기`, placeHeld]); }
  else { // 가장 가까운 주울 것: 장난감, 내가 놓은 장식(같이 접속일 때)
    const can = [...gp.toys.map(t => [t.g.position, t.name, () => gardenPickUp({ type: 'toy', toy: t, name: t.name, g: t.g })]),
      ...(gd.db ? Object.entries(gp.decor).filter(([, o]) => o.v.by === me()).map(([id, o]) => [o.v, DECOR[o.v.k][0], () => gardenPickUp({ type: 'decor', id, v: o.v, name: DECOR[o.v.k][0] })]) : [])]
      .map(c => [...c, Math.hypot(c[0].x - me3.x, c[0].z - me3.z)]).filter(c => c[3] < 1.6).sort((a, b) => a[3] - b[3])[0];
    if (can) list.push([`✋ ${can[1]} 줍기`, can[2]]);
  }
  const gm = gp.gems.find(g => !g.found && near(g, 1.8)); if (gm) list.push(['💎 보물 줍기', () => pickGem(gm)]);
  const fl = !night && gd.flies.find(b => b.grp.visible && near(b.grp.position, 2.3)); if (fl) list.push([`🦋 ${BUGS[fl.kind][0]} 잡기`, () => catchBug(fl)]);
  const pd = Math.hypot(me3.x - POND[0], me3.z - POND[1]); if (pd > 5.3 && pd < 8.5) list.push(['🎣 낚시하기', startFish]);
  funCtx(list, me3, 'more'); // 물뿌리개 안내·꽃 꺾기·소원·오리·마시멜로·숨바꼭질·눈사람 (물 주기는 이제 물뿌리개로)
  const mine = [...Object.entries(gp.decor).map(([id, o]) => ['decor', id, o, DECOR[o.v.k][0]]), ...Object.entries(gp.plants).map(([id, o]) => ['plants', id, o, PLANTS[o.v.k][0]])]
    .filter(([, , o]) => o.v.by === me() && near(o.v, 1.6)).sort((a, b) => Math.hypot(a[2].v.x - me3.x, a[2].v.z - me3.z) - Math.hypot(b[2].v.x - me3.x, b[2].v.z - me3.z))[0];
  if (mine) list.push([`🗑 ${mine[3]} 치우기`, () => removeThing(mine[0], mine[1])]);
  setCtx(list.slice(0, 4));
}
