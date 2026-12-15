// ===== 3D 비밀 정원: 우리집 하단 잔디의 아치 문으로 들어가는 곳 (dreamhouse.html 의 openGarden) =====
// three.js 는 처음 들어갈 때만 불러옴 (주소는 dreamhouse.html 의 importmap). dreamhouse.html 의 sprites·MEMBERS·ctrl·night·fx·sfxOn·toast 를 씀
// 조종: 땅을 누르면 걸어감 · 밀면 카메라가 돎(위아래로 밀면 높이) · 두 손가락·휠로 가까이 · 조이스틱·방향키·WASD · 의자·놀이기구를 두 번 누르면 앉거나 탐 · 아치 문으로 나감
// 하늘·해는 지금 시각을 따라가고(7시~19시 낮, 노을), 풍경은 달마다 계절이 바뀜 (주소 끝에 ?season=4 처럼 달을 붙이면 미리 보기)
// 놀거리(꽃 키우기·꾸미기·낚시·나비·보물·게시판·화질 조절)는 garden3d-play.js (gardenPlay* 함수)
// 같이 접속: config.js 의 FIREBASE 가 있으면 정원에 들어온 가족끼리 자리·앉기·인사·말풍선이 실시간으로 보임 (gardenLive). 없으면 다른 가족은 혼자 거니는 모습
const gardenBox = document.getElementById('garden3d'), GR = 37; // GR: 생울타리 안쪽 반지름 (아치 문은 남쪽 +z)
const gd = { raf: 0, keys: new Set(), yaw: 0, pitch: .45, dist: 10, people: {}, joy: null, ptrs: new Map(), time: { value: 0 } };
const gardenSeason = () => {
  const m = +(new URLSearchParams(location.search).get('season') || new Date().getMonth() + 1);
  return { m, s: m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter' };
};
const SEASON_LOOK = { // 땅, 잎(여럿), 서쪽 큰 나무 잎, 떨어지는 것 [색, 개수], 이름
  spring: { ground: '#93d27a', leaves: ['#f7c6d9', '#fbd5e3', '#86c27f'], fall: ['#ffc9de', 260], name: '봄 · 벚꽃' },
  summer: { ground: '#78c463', leaves: ['#5fae55', '#69b45f', '#4f9a4a'], fall: null, name: '여름' },
  autumn: { ground: '#b8c46a', leaves: ['#f08c3a', '#e8590c', '#fab005', '#c9752e'], fall: ['#f08c3a', 220], name: '가을 · 단풍' },
  winter: { ground: '#eef2f5', leaves: ['#3d7a4f', '#356b45'], fall: ['#ffffff', 500], name: '겨울 · 눈' },
};
const GARDEN_LINES = { spring: ['벚꽃이 활짝 폈네!', '꽃잎이 날려요 🌸', '봄바람 좋다~'], summer: ['분수 시원하다!', '나비 잡으러 갈래?', '햇살 좋다 ☀️'], autumn: ['단풍 예쁘다 🍁', '낙엽 밟는 소리!', '선선해서 좋아'], winter: ['눈이 와요 ⛄', '손 시려워~', '트리 반짝반짝 🎄'] };

async function openGarden(open) {
  if (!open && gd.runMode) grunEnd(true);
  if (!open && gp.hold) gardenDrop(); // 같이 접속을 끊기 전에 들고 있던 장식을 되돌려 놓음
  gardenBox.hidden = !open; cancelAnimationFrame(gd.raf); gd.keys.clear(); gardenSound(false); gardenLive(false);
  if (!open) { dirty = true; return; }
  try {
    if (!gd.T) [gd.T, gd.A] = await Promise.all([import('three'), Promise.all(['objects/Sky.js', 'geometries/RoundedBoxGeometry.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/UnrealBloomPass.js', 'postprocessing/OutputPass.js', 'utils/BufferGeometryUtils.js'].map(f => import('three/addons/' + f))).then(ms => Object.assign({}, ...ms))]);
  } catch { gardenBox.hidden = true; return toast('정원을 불러오지 못했어요'); }
  if (gardenBox.hidden) return; // 불러오는 동안 닫음
  if (!gd.scene) gardenBuild();
  gardenPeople(); gardenLight(true); gd.yaw = 0; gd.last = 0; gd.camAt = null;
  gardenSound(true); gardenLive(true); gardenPlayOpen(); gd.raf = requestAnimationFrame(gardenFrame);
}

// ----- 만들기 -----
function gardenBuild() {
  const T = gd.T, A = gd.A, { s: season, m: month } = gardenSeason(), look = SEASON_LOOK[season];
  gd.season = season;
  const scene = gd.scene = new T.Scene(), ren = gd.ren = new T.WebGLRenderer({ antialias: true });
  ren.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  ren.toneMapping = T.ACESFilmicToneMapping; gardenBox.prepend(ren.domElement);
  ren.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); if (typeof gardenTrouble === 'function') gardenTrouble('휴대폰 그래픽 메모리가 모자라 화면이 꺼졌어요 · 🔄 새로 받기를 눌러요'); });
  scene.fog = new T.Fog('#cfe8f5', 60, 420); scene.background = new T.Color('#cfe8f5');
  gd.cam = new T.PerspectiveCamera(50, 1, .1, 800);
  // 빛: 하늘빛 + 해(그림자) + 하늘 그림(Sky)에서 뽑은 주변광
  scene.add(gd.hemi = new T.HemisphereLight('#ffffff', '#6aa85c', .6));
  const sun = gd.sun = new T.DirectionalLight('#fff3d6', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 160 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  scene.add(sun, sun.target);
  gd.sky = new A.Sky(); gd.sky.scale.setScalar(1000); scene.add(gd.sky); gd.pmrem = new T.PMREMGenerator(ren);
  // 재료: 모두 거친 표준 재료 (주변광을 받음), 낮은 다각형으로 각지게
  const mats = {}, mat = (c, o = {}) => mats[c + JSON.stringify(o)] ||= new T.MeshStandardMaterial({ color: c, roughness: .9, flatShading: true, ...o });
  const add = (geo, m, x, y, z, { flat, cast = true, ry = 0, parent = scene } = {}) => {
    const o = new T.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.rotation.y = ry; if (flat) o.rotation.x = -Math.PI / 2;
    o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
  };
  gd.blocks = [[0, 0, 4.2]]; gd.seats = []; gd.seatMeshes = []; // blocks: 못 지나가는 곳 [x, z, 반지름], seats: 앉는 자리
  // 땅과 길
  gd.ground = add(new T.CircleGeometry(650, 64), look.ground, 0, 0, 0, { flat: 1, cast: false });
  const stone = season === 'winter' ? '#dde3e8' : '#e6dccb';
  add(new T.PlaneGeometry(3.2, 2 * GR + 3), stone, 0, .02, 1.5, { flat: 1, cast: false }); add(new T.PlaneGeometry(2 * GR, 3.2), stone, 0, .02, 0, { flat: 1, cast: false });
  add(new T.RingGeometry(4.6, 7.2, 48), stone, 0, .03, 0, { flat: 1, cast: false });
  for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = 2 + (i % 13) * 2.6; if (r > 7.5) add(new T.CylinderGeometry(.35, .38, .06, 7), '#cfc4b0', (i % 2 ? 1 : -1) * (.5 + (i % 3) * .4), .05, (a % 1 > .5 ? 1 : -1) * r, { cast: false }); } // 길 위 납작 돌
  // 생울타리 (둥근 상자), 남쪽 입구와 서쪽 문(바깥 길)만 비움
  const hedge = new A.RoundedBoxGeometry(4.6, 2.4, 1.8, 3, .5), hedgeC = season === 'winter' ? '#4a7a55' : season === 'autumn' ? '#6f9a45' : '#4f9a4a';
  for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2; if (i === 14 || i === 28) continue; add(hedge, hedgeC, Math.cos(a) * (GR + 1.6), 1.2, Math.sin(a) * (GR + 1.6), { ry: -a + Math.PI / 2 }); }
  if (season === 'winter') for (let i = 0; i < 56; i++) { if (i === 14 || i === 28) continue; const a = i / 56 * Math.PI * 2; add(new A.RoundedBoxGeometry(4.7, .3, 1.9, 2, .14), '#ffffff', Math.cos(a) * (GR + 1.6), 2.45, Math.sin(a) * (GR + 1.6), { ry: -a + Math.PI / 2 }); }
  // 입구 장미 아치
  const white = mat('#fbf6ec', { flatShading: false, roughness: .6 });
  add(new T.TorusGeometry(2.3, .16, 10, 32, Math.PI), white, 0, 3.2, GR + 1.6); add(new T.TorusGeometry(2.3, .12, 8, 32, Math.PI), white, 0, 3.2, GR + 1.1);
  for (const sd of [-1, 1]) for (const dz of [1.1, 1.6]) add(new T.CylinderGeometry(.14, .16, 3.2, 8), white, sd * 2.3, 1.6, GR + dz);
  const rose = new T.IcosahedronGeometry(.24, 0), roses = ['#f06595', '#ff8787', '#fcc2d7', '#e64980'];
  for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI; add(rose, roses[i % 4], Math.cos(a) * 2.3, 3.2 + Math.sin(a) * 2.3, GR + 1.35 + (i % 2 ? .25 : -.25)); }
  // 서쪽 문: 담쟁이 아치, 나가면 바깥 길 달리기 (garden3d-run.js)
  const wg = new T.Group(); wg.rotation.y = -Math.PI / 2; scene.add(wg);
  add(new T.TorusGeometry(2.3, .16, 10, 32, Math.PI), white, 0, 3.2, GR + 1.6, { parent: wg }); add(new T.TorusGeometry(2.3, .12, 8, 32, Math.PI), white, 0, 3.2, GR + 1.1, { parent: wg });
  for (const sd of [-1, 1]) for (const dz of [1.1, 1.6]) add(new T.CylinderGeometry(.14, .16, 3.2, 8), white, sd * 2.3, 1.6, GR + dz, { parent: wg });
  for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI; add(rose, ['#5fae55', '#4f9a4a', '#ffd43b', '#74c0fc'][i % 4], Math.cos(a) * 2.3, 3.2 + Math.sin(a) * 2.3, GR + 1.35 + (i % 2 ? .25 : -.25), { parent: wg }); }
  { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const cx = c.getContext('2d'); cx.font = '700 58px Gaegu, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 10; cx.strokeStyle = '#ffffff'; cx.strokeText('바깥 길', 256, 50); cx.fillStyle = '#2b6cb0'; cx.fillText('바깥 길', 256, 50); const sg = canvasSprite(c, 1.1); sg.position.set(-(GR + 1.4), 6.4, 0); scene.add(sg); }
  // 분수 (돌아가는 단면으로 깎은 돌)
  const lathe = pts => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 40);
  const stoneM = mat('#efe4d2', { flatShading: false, roughness: .8 });
  add(lathe([[0, 0], [3.7, 0], [3.8, .2], [3.6, .95], [3.25, .95], [3.2, .3], [0, .3]]), stoneM, 0, 0, 0);
  add(lathe([[.5, 0], [.35, .4], [.3, 1.6], [.45, 2], [1.5, 2.3], [1.55, 2.45], [1.35, 2.45], [.4, 2.25], [.2, 3.2], [0, 3.3]]), stoneM, 0, .3, 0);
  gd.water = mat('#5fb4ef', { flatShading: false, roughness: .05, metalness: .1, transparent: true, opacity: .85 });
  add(new T.CircleGeometry(3.25, 40), gd.water, 0, .85, 0, { flat: 1, cast: false }); add(new T.CircleGeometry(1.35, 24), gd.water, 0, 2.7, 0, { flat: 1, cast: false });
  const NS = 420, sp = new Float32Array(NS * 3); gd.sprayInfo = Array.from({ length: NS }, (_, i) => ({ ph: Math.random(), a: Math.random() * 7, v: .9 + Math.random() * .5, top: i % 3 })); // 물줄기 알갱이
  const sprayGeo = new T.BufferGeometry(); sprayGeo.setAttribute('position', new T.BufferAttribute(sp, 3));
  gd.spray = new T.Points(sprayGeo, new T.PointsMaterial({ color: '#e7f5ff', size: .13, transparent: true, opacity: .85, depthWrite: false })); scene.add(gd.spray);
  // 연못 (동쪽): 반짝이는 물, 흔들리는 연잎, 퍼지는 물결
  add(lathe([[5.6, 0], [5.9, .12], [5.6, .25], [5.2, .2]]), '#bfb5a3', 28, 0, 0, { cast: false });
  add(new T.CircleGeometry(5.4, 40), gd.water, 28, .12, 0, { flat: 1, cast: false }); gd.blocks.push([28, 0, 5.8]);
  gd.pads = Array.from({ length: 7 }, (_, i) => add(new T.CylinderGeometry(.6, .6, .03, 12, 1, false, .3, 5.8), '#40c057', 28 + Math.cos(i * 1.3) * (1.5 + i % 3), .15, Math.sin(i * 1.3) * (1.5 + i % 3), { cast: false }));
  gd.ripples = Array.from({ length: 3 }, (_, i) => { const r = add(new T.RingGeometry(.9, 1, 32), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }), 28, .14, 0, { flat: 1, cast: false }); r.userData.ph = i / 3; return r; });
  if (season === 'winter') gd.water.color.set('#cfe8f7'); // 겨울엔 살짝 언 빛
  // 바람에 흔들리는 풀·꽃 (정점 셰이더에서 높이만큼 흔듦)
  const windy = (m, amp) => { m.onBeforeCompile = sh => { sh.uniforms.uTime = gd.time; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 wp0 = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.); float hh = max(position.y, 0.);
    transformed.x += sin(uTime * 1.8 + wp0.x * .35 + wp0.z * .2) * ${amp.toFixed(3)} * hh * hh;
    transformed.z += cos(uTime * 1.3 + wp0.x * .2 + wp0.z * .4) * ${(amp * .6).toFixed(3)} * hh * hh;`); }; return m; };
  const onPathOrThing = (x, z) => Math.abs(x) < 2.2 || Math.abs(z) < 2.2 || Math.hypot(x, z) < 7.8 || Math.hypot(x - 28, z) < 6.3 || Math.hypot(x, z + 30) < 5;
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), E = new T.Euler(), col = new T.Color();
  const place = (im, i, x, y, z, ry, sc, sy = sc) => { im.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S.set(sc, sy, sc))); };
  if (season !== 'winter') {
    const blade = new T.PlaneGeometry(.12, .55, 1, 3); blade.translate(0, .275, 0);
    const pos = blade.attributes.position; for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) * (1 - pos.getY(i) / .6)); // 끝으로 갈수록 가늘게
    const NG = 9000, grass = new T.InstancedMesh(blade, windy(new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 1 }), .55), NG);
    let ng = 0;
    for (let i = 0; ng < NG && i < NG * 3; i++) {
      const a = Math.random() * 7, r = Math.sqrt(Math.random()) * (GR + .5), x = Math.cos(a) * r, z = Math.sin(a) * r; if (onPathOrThing(x, z)) continue;
      place(grass, ng, x, 0, z, Math.random() * 3, .8 + Math.random() * .7); grass.setColorAt(ng++, col.set(look.ground).offsetHSL(0, 0, Math.random() * .1 - .08));
    }
    grass.count = gd.ng = ng; gd.grass = grass; grass.receiveShadow = true; scene.add(grass);
  }
  // 꽃밭 네 칸: 줄기 + 꽃송이 (계절마다 다른 꽃, 겨울엔 눈 덮인 화단)
  const petals = { spring: ['#f06595', '#ffd43b', '#b197fc', '#ffffff', '#ff8fab'], summer: ['#ff6b6b', '#ffd43b', '#ffa94d', '#da77f2', '#ffffff'], autumn: ['#e8590c', '#fab005', '#c2255c', '#f08c3a', '#ffe066'], winter: ['#c92a2a', '#ffffff'] }[season];
  const NF = 4 * 110, stem = new T.CylinderGeometry(.025, .03, .6, 4); stem.translate(0, .3, 0);
  const head = new T.IcosahedronGeometry(.17, 0); head.translate(0, .62, 0);
  const stems = new T.InstancedMesh(stem, windy(new T.MeshStandardMaterial({ color: '#4f9a4a', roughness: 1 }), .35), NF), heads = new T.InstancedMesh(head, windy(new T.MeshStandardMaterial({ roughness: .7, flatShading: true }), .35), NF);
  let n = 0;
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    add(lathe([[6.4, 0], [6.4, .25], [6.1, .3], [0, .3]]), '#b5a48c', sx * 13, 0, sz * 13, { cast: false }); add(new T.CircleGeometry(6.1, 32), '#7a5c45', sx * 13, .31, sz * 13, { flat: 1, cast: false }); // 겨울에도 꽃밭 흙은 눈에 덮이지 않음
    for (let i = 0; i < 110; i++, n++) {
      const a = i * 2.39996, r = Math.sqrt((i + .5) / 110) * 5.6, x = sx * 13 + Math.cos(a) * r, z = sz * 13 + Math.sin(a) * r, k = .8 + (i % 5) * .12;
      place(stems, n, x, .3, z, a, 1, k); place(heads, n, x, .3, z, a, season === 'winter' ? .001 : 1, k); heads.setColorAt(n, col.set(petals[(i * 7 + sx * 3 + sz * 5 + 9) % petals.length]));
    }
  }
  stems.castShadow = heads.castShadow = true; if (season !== 'winter') scene.add(stems, heads); // 겨울 화단은 눈만
  // 나무 네 가지: 0 전나무(층층 원뿔) · 1 둥근 나무 · 2 미루나무(길쭉) · 3 자작나무(흰 줄기). 12월엔 모든 나무에 반짝이는 꼬마전구 줄과 꼭대기 별
  gd.canopies = []; gd.treeSpots = []; const xmas = month === 12, bulbs = [], tops = [], snowy = season === 'winter';
  const snowLeaf = ['#f4f7f9', '#e2eaf0', '#6f9a7a'];
  const tree = (x, z, k = 1, kind = 0, leaf = look.leaves, solid = true, star = true) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = Math.random() * 7; scene.add(g);
    let topY, shape; // shape(u): 아래(0)~위(1) 높이에서 [y, 반지름] → 전구 줄을 감는 자리
    if (kind === 0) {
      const fir = snowy ? leaf : ['#2f7a4a', '#3b8a55'];
      add(new T.CylinderGeometry(.25 * k, .35 * k, 1.4 * k, 6), '#8a6a4f', 0, .7 * k, 0, { parent: g });
      for (let j = 0; j < 3; j++) { const r = (2 - j * .5) * k, y = (1.4 + j * 1.3) * k; add(new T.ConeGeometry(r, 2 * k, 7), fir[j % fir.length], 0, y + k, 0, { parent: g }); if (snowy) add(new T.ConeGeometry(r * .55, .8 * k, 7), '#ffffff', 0, y + 1.65 * k, 0, { parent: g }); }
      topY = 6.2 * k; shape = u => [(1.1 + 4.6 * u) * k, (2.05 - 1.85 * u) * k];
    } else if (kind === 1 || kind === 3) {
      const birch = kind === 3, tall = birch ? 3.6 : 2.6, lf = snowy ? snowLeaf : leaf;
      add(new T.CylinderGeometry((birch ? .15 : .22) * k, (birch ? .2 : .38) * k, tall * k, 6), birch ? '#f1efe9' : '#8a6a4f', 0, tall / 2 * k, 0, { parent: g });
      if (birch) for (let j = 0; j < 5; j++) add(new T.BoxGeometry(.22 * k, .05 * k, .36 * k), '#3b3b3b', 0, (.5 + j * .6) * k, 0, { parent: g, ry: j * 1.3, cast: false }); // 자작나무 검은 무늬
      const top = new T.Group(); top.position.y = (tall - .2) * k; g.add(top); gd.canopies.push(top);
      const blobs = birch ? [[0, 1, 0, 1.1], [.8, .5, .3, .8], [-.7, .6, -.3, .85], [.1, 1.8, .1, .8]] : [[0, 1.4, 0, 1.7], [1.1, .8, .3, 1.2], [-1, .9, -.4, 1.25], [.2, .7, -1.1, 1.1], [-.3, 2.3, .2, 1.1]];
      for (const [dx, dy, dz, r] of blobs) add(new T.IcosahedronGeometry(r * k, 1), lf[Math.floor(Math.random() * lf.length)], dx * k, dy * k, dz * k, { parent: top });
      const c = (tall + (birch ? .8 : 1.3)) * k, R = (birch ? 1.45 : 2.05) * k;
      topY = c + R * 1.05; shape = u => { const y = c + R * (u * 1.8 - .9); return [y, Math.sqrt(Math.max(0, R * R - (y - c) ** 2)) + .1 * k]; };
    } else {
      const pop = snowy ? '#2f6b43' : { spring: '#7cc46a', summer: '#3f8a4a', autumn: '#e8b923' }[season];
      add(new T.CylinderGeometry(.18 * k, .28 * k, 2 * k, 6), '#8a6a4f', 0, k, 0, { parent: g });
      const c = 4.4 * k, ry = 3.3 * k, rx = 1.15 * k, body = add(new T.IcosahedronGeometry(1, 1), pop, 0, c, 0, { parent: g }); body.scale.set(rx, ry, rx);
      if (snowy) { const cap = add(new T.IcosahedronGeometry(1, 1), '#ffffff', 0, c + ry * .55, 0, { parent: g }); cap.scale.set(rx * .75, ry * .45, rx * .75); }
      topY = c + ry; shape = u => { const y = c + ry * (u * 1.8 - .9); return [y, rx * Math.sqrt(Math.max(0, 1 - ((y - c) / ry) ** 2)) + .12 * k]; };
    }
    if (solid) gd.blocks.push([x, z, .7 * k]);
    gd.treeSpots.push([x, z, (kind === 2 ? 1.5 : 2.4) * k]); // 카메라가 잎 속에 들어가지 않게
    if (xmas) {
      const n = Math.round(26 * k + 8), ph = Math.random() * 7;
      for (let i = 0; i < n; i++) { const u = i / n, [y, r] = shape(u), a = ph + u * 4.5 * Math.PI * 2; bulbs.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); }
      if (star) tops.push([x, topY + .35 * k, z, k]);
    }
  };
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, x = Math.cos(a) * 29, z = Math.sin(a) * 29; if (z > 20 && Math.abs(x) < 9 || Math.hypot(x - 28, z) < 9) continue; tree(x, z, .9 + (i % 3) * .15, i % 4); }
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2 + .1, r = 46 + (i % 4) * 7; tree(Math.cos(a) * r, Math.sin(a) * r, 1.2 + (i % 3) * .3, (i * 3 + 1) % 4, look.leaves, false); } // 울타리 밖 숲
  // 서쪽 큰 나무: 봄 벚꽃·여름 느티나무·가을 단풍·겨울 크리스마스 트리 (12월엔 반짝이 장식과 별)
  if (season === 'winter') {
    tree(-28, 0, 1.6, 0, ['#2f6b43', '#2b5f3c'], true, month !== 12);
    if (month === 12) {
      gd.ornaments = [];
      for (let i = 0; i < 26; i++) { const y = 2.6 + (i / 26) * 5.6, r = (1 - i / 30) * 2.9 * (1 - (y - 2.6) / 8), a = i * 2.4; const o = add(new T.SphereGeometry(.17, 10, 8), new T.MeshStandardMaterial({ color: ['#ff6b6b', '#ffd43b', '#74c0fc', '#f783ac'][i % 4], emissive: ['#ff6b6b', '#ffd43b', '#74c0fc', '#f783ac'][i % 4], emissiveIntensity: .4, roughness: .3 }), -28 + Math.cos(a) * r, y, Math.sin(a) * r, { cast: false }); gd.ornaments.push(o); }
      gd.star = add(new T.OctahedronGeometry(.45, 0), new T.MeshStandardMaterial({ color: '#ffd43b', emissive: '#ffd43b', emissiveIntensity: 2 }), -28, 9.6, 0, { cast: false });
    }
  } else tree(-28, 0, 1.7, 1, season === 'summer' ? ['#4f9a4a', '#5fae55'] : season === 'spring' ? ['#f7b6cf', '#fbd5e3', '#f9c6d9'] : ['#e03131', '#f76707', '#fab005']);
  // 벤치 넷 (분수를 봄) + 정자 둥근 의자: 누르면 가서 앉음
  const benchM = mat('#c8955f', { flatShading: false, roughness: .75 }), iron = mat('#4f535d', { flatShading: false, roughness: .5 });
  for (const a of [.25, 1.82, 3.39, 4.96]) {
    const g = new T.Group(); g.position.set(Math.cos(a) * 8.6, 0, Math.sin(a) * 8.6); g.rotation.y = -a + Math.PI / 2; scene.add(g); // 등받이가 바깥, 분수를 봄
    for (let j = 0; j < 3; j++) add(new T.BoxGeometry(2.8, .08, .22), benchM, 0, .62, -.3 + j * .27, { parent: g });
    for (let j = 0; j < 2; j++) add(new T.BoxGeometry(2.8, .22, .07), benchM, 0, 1.0 + j * .3, .5, { parent: g });
    for (const sd of [-1, 1]) { add(new T.BoxGeometry(.08, .62, .8), iron, sd * 1.25, .31, .05, { parent: g }); add(new T.BoxGeometry(.08, .75, .07), iron, sd * 1.25, .95, .5, { parent: g }); }
    const hit = add(new T.BoxGeometry(3, 1.4, 1.2), new T.MeshBasicMaterial({ visible: false }), 0, .7, 0, { parent: g, cast: false }); // 누르기 쉬운 판
    for (const dx of [-.7, .7]) { gd.seats.push({ x: g.position.x + Math.cos(a) * 0 + dx * Math.sin(a), z: g.position.z - dx * Math.cos(a), y: .66, face: Math.atan2(-Math.cos(a), -Math.sin(a)), hit }); }
    gd.seatMeshes.push(hit); gd.blocks.push([g.position.x, g.position.z, .9]);
  }
  // 북쪽 정자: 여섯 기둥, 지붕, 둥근 의자
  const gz = -30;
  add(new T.CylinderGeometry(4.2, 4.4, .3, 6), '#efe4d2', 0, .15, gz, { cast: false });
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; if (i === 1) continue; add(new T.CylinderGeometry(.16, .18, 3.4, 8), white, Math.cos(a) * 3.7, 1.85, gz + Math.sin(a) * 3.7); gd.blocks.push([Math.cos(a) * 3.7, gz + Math.sin(a) * 3.7, .3]); }
  add(new T.ConeGeometry(4.8, 2.2, 6), season === 'winter' ? '#ffffff' : '#c0684f', 0, 4.65, gz, { ry: Math.PI / 6 }); add(new T.SphereGeometry(.25, 8, 6), '#c9a24b', 0, 5.85, gz);
  const ring = add(new T.TorusGeometry(2.1, .3, 6, 24, Math.PI * 1.4), benchM, 0, .62, gz, { ry: 0 }); ring.rotation.x = -Math.PI / 2; ring.rotation.z = -Math.PI * .2; // 빈 곳은 남쪽 입구, 자리는 북쪽
  const gHit = add(new T.CylinderGeometry(2.6, 2.6, 1.2, 12), new T.MeshBasicMaterial({ visible: false }), 0, .6, gz, { cast: false });
  for (const a of [-2.2, -1.57, -.94]) gd.seats.push({ x: Math.cos(a) * 2.1, z: gz + Math.sin(a) * 2.1, y: .9, face: Math.atan2(-Math.cos(a), -Math.sin(a)), hit: gHit }); // y: 둥근 의자 윗면
  gd.seatMeshes.push(gHit);
  // 가로등 넷: 밤엔 불이 켜짐
  gd.lamps = [];
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * 9.6, z = Math.sin(a) * 9.6;
    add(new T.CylinderGeometry(.08, .12, 3.4, 8), iron, x, 1.7, z); add(new T.ConeGeometry(.42, .35, 6), iron, x, 3.95, z);
    const bulb = add(new T.IcosahedronGeometry(.28, 1), new T.MeshStandardMaterial({ color: '#fff3bf', emissive: '#ffd36e', emissiveIntensity: 0 }), x, 3.55, z, { cast: false });
    const pl = new T.PointLight('#ffd89a', 0, 16, 1.6); pl.position.set(x, 3.4, z); scene.add(pl); gd.lamps.push([bulb, pl]); gd.blocks.push([x, z, .25]);
  }
  if (xmas) gardenXmas(add, mat, bulbs, tops);
  gardenBackdrop(add, mat);
  gardenBake();
  // 나비 (밤엔 숨음)
  gd.flies = Array.from({ length: 8 }, (_, i) => {
    const grp = new T.Group(), wing = new T.MeshStandardMaterial({ color: BUGS[i % BUGS.length][1], side: T.DoubleSide, roughness: .6 }), w = new T.CircleGeometry(.22, 6);
    for (const sd of [-1, 1]) { const piv = new T.Group(), m = new T.Mesh(w, wing); m.position.x = sd * .2; m.scale.y = .75; piv.add(m); grp.add(piv); }
    scene.add(grp); return { grp, kind: i % BUGS.length, gone: 0, ph: i * 1.7, cx: [13, -13, 13, -13, 0, 28, -20, 20][i], cz: [13, 13, -13, -13, -24, 0, 22, 22][i] };
  });
  // 떨어지는 것(꽃잎·낙엽·눈), 반딧불, 별
  const pts = (n, color, size, opts = {}) => { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); const p = new T.Points(geo, new T.PointsMaterial({ color, size, transparent: true, depthWrite: false, ...opts })); scene.add(p); return p; };
  if (look.fall) { gd.fall = pts(look.fall[1], look.fall[0], season === 'winter' ? .16 : .2); gd.fallInfo = Array.from({ length: look.fall[1] }, () => ({ x: (Math.random() - .5) * 60, y: Math.random() * 16, z: (Math.random() - .5) * 60, v: .5 + Math.random() * .8, ph: Math.random() * 7 })); }
  if (season !== 'winter') { gd.bugs = pts(70, '#d8f5a2', .22, { blending: T.AdditiveBlending }); gd.bugInfo = Array.from({ length: 70 }, () => ({ x: (Math.random() - .5) * 64, z: (Math.random() - .5) * 64, ph: Math.random() * 7 })); }
  gd.stars = pts(700, '#ffffff', 1.1, { fog: false, sizeAttenuation: false }); const sa = gd.stars.geometry.attributes.position;
  for (let i = 0; i < 700; i++) { const u = Math.random() * 7, v = Math.random() * .9 + .08; sa.setXYZ(i, Math.cos(u) * Math.cos(v) * 300, Math.sin(v) * 300, Math.sin(u) * Math.cos(v) * 300); }
  gd.moon = add(new T.SphereGeometry(6, 20, 14), new T.MeshBasicMaterial({ color: '#fff9db', fog: false }), -120, 150, -200, { cast: false });
  // 후처리: 은은한 빛 번짐 (가로등·별·트리 장식)
  gd.comp = new A.EffectComposer(ren); gd.comp.addPass(new A.RenderPass(scene, gd.cam));
  gd.bloom = new A.UnrealBloomPass(new T.Vector2(256, 256), .35, .5, .85); gd.comp.addPass(gd.bloom); gd.comp.addPass(new A.OutputPass());
  gardenInput(); gardenPlayBuild();
}

// ----- 해·하늘: 지금 시각을 따라감 (night 는 우리집 🌙 설정과 같음) -----
function gardenLight(force) {
  const T = gd.T, now = new Date(), h = now.getHours() + now.getMinutes() / 60;
  const elev = night ? -10 : Math.max(3, Math.sin(Math.PI * (h - 6) / 13) * 62), az = (h - 6) / 13 * 180 + 90; // 해 높이·방향(도)
  const key = night ? 'n' : Math.round(elev);
  if (!force && key === gd.lightKey) return; gd.lightKey = key;
  const sunset = !night && elev < 16, scene = gd.scene;
  const u = gd.sky.material.uniforms; u.turbidity.value = sunset ? 8 : 4; u.rayleigh.value = sunset ? 3 : 1.4; u.mieCoefficient.value = .005; u.mieDirectionalG.value = .8;
  const dir = new T.Vector3().setFromSphericalCoords(1, T.MathUtils.degToRad(90 - elev), T.MathUtils.degToRad(az)); u.sunPosition.value.copy(dir);
  gd.sun.position.copy(dir).multiplyScalar(80); gd.sky.visible = !night; gd.stars.visible = gd.moon.visible = night;
  if (gd.envRT) gd.envRT.dispose();
  if (night) { scene.environment = null; scene.background = new T.Color('#141c3d'); }
  else { const env = new T.Scene(); env.add(gd.sky); gd.envRT = gd.pmrem.fromScene(env); scene.add(gd.sky); scene.environment = gd.envRT.texture; scene.background = null; }
  scene.fog.color.set(night ? '#141c3d' : sunset ? '#f2c9a6' : '#d6ebf5');
  gd.sun.color.set(sunset ? '#ffb27a' : '#fff3d6'); gd.sun.intensity = night ? .25 : sunset ? 1.6 : 2.6; gd.sun.castShadow = !night && gd.q !== 0; // 화질 '낮음'이면 그림자 없음
  gd.hemi.color.set(night ? '#4a5a9a' : '#ffffff'); gd.hemi.intensity = night ? .5 : .6;
  gd.ren.toneMappingExposure = night ? 1 : sunset ? .85 : .8;
  const lampsOn = night || elev < 8;
  for (const [bulb, pl] of gd.lamps) { bulb.material.emissiveIntensity = lampsOn ? 3 : 0; pl.intensity = night ? 30 : lampsOn ? 10 : 0; }
  gd.bloom.strength = night ? .8 : .3; gd.bloom.threshold = night ? .85 : gd.season === 'winter' ? 2 : 1.1; // 낮에 하얀 눈·벽이 번져 뿌옇게 보이지 않게 (등불·장식만 빛남)
  if (gd.season === 'winter') { scene.fog.near = 70; scene.fog.far = 440; } if (gd.bugs) gd.bugs.visible = night;
  gardenPlayLight(lampsOn);
}

// ----- 사람: 가족마다 그림판(캐릭터 그림)·이름표·말풍선 -----
function textCanvas(text, { font = '700 44px Gaegu, sans-serif', pad = 18, bg = '#fffdf6', fg = '#4a3b2a', tail = false } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = font; const w = Math.ceil(x.measureText(text).width) + pad * 2, h = 64 + (tail ? 18 : 0);
  c.width = w; c.height = h; x.font = font;
  if (bg) { x.fillStyle = bg; x.strokeStyle = '#4a3b2a'; x.lineWidth = 4; x.beginPath(); x.roundRect(2, 2, w - 4, 60, 28); if (tail) { x.moveTo(w / 2 - 12, 60); x.lineTo(w / 2, h - 2); x.lineTo(w / 2 + 12, 60); } x.fill(); x.stroke(); if (tail) { x.fillRect(w / 2 - 10, 56, 20, 6); } }
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; if (!bg) { x.strokeStyle = '#fff'; x.lineWidth = 8; x.strokeText(text, w / 2, 33); } x.fillText(text, w / 2, 33); return c;
}
function canvasSprite(c, height) { const T = gd.T, t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthWrite: false, fog: false })); s.scale.set(height * c.width / c.height, height, 1); s.renderOrder = 5; if (night) s.material.color.set('#b9b9c9'); return s; } // 밤엔 빛 번짐에 하얗게 뜨지 않게
const gardenMsg = (text, ms = 3500) => { const help = document.getElementById('gardenhelp'); help.textContent = text; help.style.opacity = 1; clearTimeout(gd.helpT); gd.helpT = setTimeout(() => { help.style.opacity = 0; }, ms); };
function say(p, text, ms = 3200) {
  if (p === gd.people[ctrl]) { p.sayText = text; p.sayAt = Date.now(); gardenSend(true); } // 같이 접속이면 가족 화면에도
  if (p.bubble) { gd.scene.remove(p.bubble); p.bubble.material.map.dispose(); p.bubble.material.dispose(); }
  p.bubble = canvasSprite(textCanvas(text, { tail: true }), .62); p.bubble.center.set(.5, 0); p.bubbleUntil = performance.now() + ms; p.bubbleT0 = performance.now(); gd.scene.add(p.bubble);
  gardenBeep(text === '👋 안녕!' ? 880 : 660);
}
function gardenPeople() { // 조종하는 사람은 입구 안쪽에, 다른 가족은 정원 여기저기
  const T = gd.T;
  MEMBERS.forEach(([id], i) => {
    let p = gd.people[id];
    if (!p) {
      const rig = homeRig(id), spr = rig.root;
      const shadow = new T.Mesh(new T.CircleGeometry(.5, 20), new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .2, depthWrite: false })); shadow.rotation.x = -Math.PI / 2;
      const tag = canvasSprite(textCanvas(memberName(id), { bg: '', font: '700 40px Gaegu, sans-serif' }), .38); tag.center.set(.5, 0);
      gd.scene.add(spr, shadow, tag); p = gd.people[id] = { id, rig, spr, shadow, tag };
    }
    const a = i * 1.9 + 1;
    Object.assign(p, id === ctrl ? { x: 0, z: GR - 9 } : { x: Math.cos(a) * 16, z: Math.sin(a) * 16 }, { act: null, faceT: id === ctrl ? 0 : Math.random() * 6, exit: false, next: performance.now() + 1500 + i * 900, seat: null, sitting: null, waveUntil: 0, nextTalk: performance.now() + 5000 + Math.random() * 8000 });
    p.tx = p.x; p.tz = p.z;
    if (p.bubble) { gd.scene.remove(p.bubble); p.bubble = null; }
  });
  gardenFormsOpen();
}
const homeRig = id => makeChar(id, { ...(window.dancerPreview ? dancerPreview.defaults(id) : {}), ...(sprites[id] && sprites[id].look) }, sprites[id] && sprites[id].photo); // 우리집에서 꾸민 모습 그대로
const sitDrop = p => p.rig && p.rig.form ? 0 : .55 * (CHAR_H[p.id] || 1); // 발(바닥)에서 엉덩이까지: 원래 모습만. 변신한 모습은 formAnim 이 몸을 내려 엉덩이를 맞춤
const seatTaken = (st, who) => Object.values(gd.people).some(q => q !== who && (q.seat === st || q.sitting === st));
function wave(p) { startAct(p, ACT.wave); }

// ----- 누르기·끌기·조이스틱·키 -----
function gardenInput() {
  const T = gd.T, cv3 = gd.ren.domElement;
  cv3.addEventListener('pointerdown', e => { gd.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); gd.down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: gd.ptrs.size > 1 }; cv3.setPointerCapture(e.pointerId); });
  cv3.addEventListener('pointermove', e => {
    const d = gd.down, pp = gd.ptrs.get(e.pointerId); if (!d || !pp) return;
    if (gd.ptrs.size === 2) { // 두 손가락: 벌리면 가까이
      const [a, b] = [...gd.ptrs.values()], before = Math.hypot(a.x - b.x, a.y - b.y); pp.x = e.clientX; pp.y = e.clientY;
      const after = Math.hypot(a.x - b.x, a.y - b.y); gd.dist = Math.max(4, Math.min(22, gd.dist * before / (after || 1))); d.moved = true; return;
    }
    pp.x = e.clientX; pp.y = e.clientY;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.moved = true;
    if (d.moved) { gd.yaw -= (e.clientX - d.lx) * .008; gd.pitch = Math.max(.12, Math.min(1.2, gd.pitch + (e.clientY - d.ly) * .004)); d.lx = e.clientX; d.ly = e.clientY; }
  });
  const up = e => {
    gd.ptrs.delete(e.pointerId); const d = gd.down; if (gd.ptrs.size) return; gd.down = null; if (!d || d.moved || e.type === 'pointercancel' || gd.runMode) return; // 바깥 길에선 눌러 걷기·앉기 없음
    const rc = new T.Raycaster(), r = cv3.getBoundingClientRect(), me3 = gd.people[ctrl]; if (!me3) return;
    rc.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), gd.cam);
    if (gardenPlayTap(rc)) return; // 게시판 등
    const sh = rc.intersectObjects(gd.seatMeshes)[0];
    if (sh) { // 의자·그네·시소·모닥불: 두 번 누르면 비어 있는 가까운 자리로 가서 앉거나 탐 (한 번은 그냥 그쪽으로 걸어감)
      const now = performance.now(), dbl = gd.seatTap && now - gd.seatTap.t < 500 && gd.seatTap.o === sh.object; gd.seatTap = dbl ? null : { t: now, o: sh.object };
      if (!dbl) gardenMsg('두 번 누르면 앉거나 타요', 1600);
    }
    if (sh && !gd.seatTap) {
      const st = gd.seats.filter(s => s.hit === sh.object && !seatTaken(s, me3)).sort((a, b) => Math.hypot(a.x - sh.point.x, a.z - sh.point.z) - Math.hypot(b.x - sh.point.x, b.z - sh.point.z))[0];
      if (st) { me3.seat = st; me3.sitting = null; me3.tx = st.x; me3.tz = st.z; me3.exit = false; return; }
    }
    const hit = rc.intersectObject(gd.ground)[0]; if (!hit) return;
    me3.seat = me3.sitting = null; me3.tx = hit.point.x; me3.tz = hit.point.z; me3.exit = hit.point.z > GR - 1 && Math.abs(hit.point.x) < 2.3; // 아치 문을 누르면 걸어 나감
  };
  cv3.addEventListener('pointerup', up); cv3.addEventListener('pointercancel', up);
  cv3.addEventListener('wheel', e => { e.preventDefault(); gd.dist = Math.max(4, Math.min(22, gd.dist + e.deltaY * .01)); }, { passive: false });
  addEventListener('keydown', e => { if (!gardenBox.hidden && !(e.target.closest && e.target.closest('input, textarea'))) gd.keys.add(e.key.toLowerCase()); });
  addEventListener('keyup', e => gd.keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => gd.keys.clear());
  const joy = document.getElementById('gjoy'), knob = joy.firstChild;
  const joyMove = e => { const r = joy.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } gd.joy = { x, y }; knob.style.transform = `translate(${x * R * .6}px, ${y * R * .6}px)`; };
  joy.addEventListener('pointerdown', e => { joy.setPointerCapture(e.pointerId); joyMove(e); });
  joy.addEventListener('pointermove', e => { if (gd.joy) joyMove(e); });
  for (const ev of ['pointerup', 'pointercancel']) joy.addEventListener(ev, () => { gd.joy = null; knob.style.transform = ''; });
  gardenActsUI(); gardenFormsUI();
  const exit = Object.assign(document.createElement('button'), { textContent: '🚪', ariaLabel: '정원에서 나가기', title: '나가기' }); exit.onclick = () => openGarden(false);
  document.getElementById('gtools').prepend(exit); // 왼쪽 맨 위
}

// ----- 소리: 우리집 효과음(fx, 🔔)으로. 분수 물소리는 가까울수록 크게, 낮엔 새, 밤엔 귀뚜라미 -----
let gardenNoise = null;
function noiseBuf() { if (gardenNoise) return gardenNoise; const n = fx.sampleRate * 2, b = fx.createBuffer(1, n, fx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return gardenNoise = b; }
const fxOk = () => typeof fx !== 'undefined' && fx && sfxOn && fx.state === 'running';
function gardenSound(on) {
  if (gd.water3) { try { gd.water3.src.stop(); if (gd.water3.wind) gd.water3.wind.src.stop(); } catch {} gd.water3 = null; }
  if (!on || !fxOk()) return;
  const src = fx.createBufferSource(), bp = fx.createBiquadFilter(), v = fx.createGain(); src.buffer = noiseBuf(); src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = .6; v.gain.value = 0;
  src.connect(bp).connect(v).connect(fx.destination); src.start(); gd.water3 = { src, v };
  // 바람: 낮은 쉬익 소리가 천천히 커졌다 작아졌다 (겨울엔 조금 더 세게)
  const ws = fx.createBufferSource(), lp = fx.createBiquadFilter(), wv = fx.createGain(); ws.buffer = noiseBuf(); ws.loop = true; lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 1.5; wv.gain.value = 0;
  ws.connect(lp).connect(wv).connect(fx.destination); ws.start(); gd.water3.wind = { src: ws, lp, v: wv }; gd.birdAt = 0;
}
function windFrame(t) { // 매 프레임: 바람 세기·높낮이가 살랑살랑
  const w = gd.water3 && gd.water3.wind; if (!w) return;
  const gust = .5 + .5 * Math.sin(t * .23) * Math.sin(t * .071 + 1), base = gd.season === 'winter' ? .022 : .013;
  w.v.gain.setTargetAtTime(base * (.35 + gust), fx.currentTime, .5); w.lp.frequency.setTargetAtTime(300 + gust * 380, fx.currentTime, .5);
}
function birdFrame(now) { // 낮에만 가끔 새가 지저귐 (겨울엔 드물게) · 짹짹·삐요·쪼로롱 중 하나, 왼쪽·오른쪽 여기저기서
  if (night || !gd.water3 || now < gd.birdAt) return;
  gd.birdAt = now + (gd.season === 'winter' ? 9000 : 3500) + Math.random() * (gd.season === 'winter' ? 14000 : 7000);
  const t0 = fx.currentTime, pan = fx.createStereoPanner(), v = fx.createGain(); pan.pan.value = Math.random() * 1.6 - .8; v.gain.value = .9; v.connect(pan).connect(fx.destination);
  const kind = Math.floor(Math.random() * 3), n = kind === 2 ? 6 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 3), hi = 2600 + Math.random() * 1800;
  for (let i = 0; i < n; i++) {
    const s = t0 + i * (kind === 2 ? .07 : .16), d = kind === 2 ? .05 : kind === 1 ? .14 : .08, o = fx.createOscillator(), g = fx.createGain(); o.type = 'sine';
    if (kind === 1) { o.frequency.setValueAtTime(hi, s); o.frequency.exponentialRampToValueAtTime(hi * .6, s + d); } // 삐요 (내려감)
    else { o.frequency.setValueAtTime(hi * .8, s); o.frequency.exponentialRampToValueAtTime(hi * (kind === 2 ? 1.1 + (i % 2) * .15 : 1.3), s + d); } // 짹·쪼로롱 (올라감)
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.028, s + .01); g.gain.exponentialRampToValueAtTime(.0005, s + d);
    o.connect(g).connect(v); o.start(s); o.stop(s + d + .02);
  }
}
function gardenBeep(f) { if (!fxOk()) return; const t = fx.currentTime, o = fx.createOscillator(), v = fx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + .08); v.gain.setValueAtTime(.05, t); v.gain.exponentialRampToValueAtTime(.0005, t + .18); o.connect(v).connect(fx.destination); o.start(t); o.stop(t + .2); }
function footstep(onPath) {
  if (!fxOk()) return; const t = fx.currentTime, src = fx.createBufferSource(), f = fx.createBiquadFilter(), v = fx.createGain();
  src.buffer = noiseBuf(); f.type = onPath ? 'bandpass' : 'lowpass'; f.frequency.value = onPath ? 900 : 1800; v.gain.setValueAtTime(onPath ? .07 : .045, t); v.gain.exponentialRampToValueAtTime(.0005, t + .09);
  src.connect(f).connect(v).connect(fx.destination); src.start(t, Math.random() * 1.5, .1);
}
function birdOrCricket() {
  if (!fxOk()) return; const t0 = fx.currentTime, pan = fx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - .8; pan.connect(fx.destination);
  if (night) { for (let i = 0; i < 6; i++) { const t = t0 + i * .07, o = fx.createOscillator(), v = fx.createGain(); o.frequency.value = 4400; v.gain.setValueAtTime(.012, t); v.gain.exponentialRampToValueAtTime(.0003, t + .05); o.connect(v).connect(pan); o.start(t); o.stop(t + .06); } return; }
  const base = 2200 + Math.random() * 1500;
  for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) { const t = t0 + i * .16, o = fx.createOscillator(), v = fx.createGain(); o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.6, t + .09); v.gain.setValueAtTime(.025, t); v.gain.exponentialRampToValueAtTime(.0005, t + .12); o.connect(v).connect(pan); o.start(t); o.stop(t + .13); }
}

// ----- 매 프레임 -----
function gardenFrame(now) {
  if (gardenBox.hidden) return;
  gd.raf = requestAnimationFrame(gardenFrame);
  const { ren, cam } = gd, dt = Math.min(.05, (now - (gd.last || now)) / 1000), t = now / 1000; gd.last = now; gd.time.value = t;
  const w = innerWidth, h = innerHeight; if (gd.w !== w || gd.h !== h) { gd.w = w; gd.h = h; ren.setSize(w, h, false); gd.comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  if (now - (gd.lightAt || 0) > 30000) { gd.lightAt = now; gardenLight(); }
  if (!gd.water3 && fxOk()) gardenSound(true); // 첫 터치 뒤에야 소리를 낼 수 있음
  if (now > (gd.nextBird || 0)) { gd.nextBird = now + (night ? 1500 : 3000) + Math.random() * 5000; birdOrCricket(); }
  // 조종: 키·조이스틱은 카메라 기준 방향으로
  const k = gd.keys, j = gd.joy || { x: 0, y: 0 };
  const fwd = (k.has('arrowup') || k.has('w')) - (k.has('arrowdown') || k.has('s')) - j.y, side = (k.has('arrowright') || k.has('d')) - (k.has('arrowleft') || k.has('a')) + j.x;
  const me3 = gd.people[ctrl];
  if (me3 && gd.runMode) grunDrive(me3, side, dt); // 🛣️ 바깥 길 (garden3d-run.js)
  else if (me3 && gvOf(me3)) gvDrive(me3, fwd, side, dt); // 🚗 타고 있으면 탈것을 몰고 (garden3d-ride.js)
  else if (me3 && Math.hypot(fwd, side) > .15) {
    const hyp = Math.hypot(fwd, side), k1 = Math.min(1, hyp) / hyp * 1.2; // 대각선도 같은 빠르기
    me3.tx = me3.x + (-Math.sin(gd.yaw) * fwd + Math.cos(gd.yaw) * side) * k1; me3.tz = me3.z + (-Math.cos(gd.yaw) * fwd - Math.sin(gd.yaw) * side) * k1;
    me3.seat = me3.sitting = null; me3.exit = me3.z > GR - 1.8 && Math.abs(me3.x) < 2.3 && me3.tz > me3.z; // 문 앞에서 문 쪽으로 걸으면 나감
  }
  for (const [id] of MEMBERS) {
    const p = gd.people[id]; if (!p) continue;
    const mine = id === ctrl, live = gd.live && !mine; // live: 같이 접속 중인 다른 가족 (자리는 gardenRemote 가 정함)
    p.spr.visible = p.tag.visible = !live || !!p.live; if (live && !p.live) { p.shadow.visible = false; if (p.bubble) p.bubble.visible = false; continue; } // 정원에 없는 가족은 안 보임
    if (p.bubble) p.bubble.visible = true;
    if (!live && !mine && now > p.next) { // 다른 가족: 걷다가 벤치에 앉았다가
      p.next = now + 6000 + Math.random() * 8000; p.sitting = null;
      const free = gd.seats.filter(s => !seatTaken(s, p));
      if (Math.random() < .35 && free.length) { p.seat = free[Math.floor(Math.random() * free.length)]; p.tx = p.seat.x; p.tz = p.seat.z; }
      else { p.seat = null; const a = Math.random() * 7, r = 8 + Math.random() * 24; p.tx = Math.cos(a) * r; p.tz = Math.sin(a) * r; }
    }
    if (!live && !mine && now > p.nextTalk) { p.nextTalk = now + 9000 + Math.random() * 14000; if (me3 && Math.hypot(p.x - me3.x, p.z - me3.z) < 16) say(p, GARDEN_LINES[gd.season][Math.floor(Math.random() * 3)]); }
    let moving = false;
    if (!p.sitting) {
      const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), step = Math.min(d, (mine || live ? 5 : 2.2) * dt); moving = d > .05;
      if (moving) { p.x += dx / d * step; p.z += dz / d * step; if (d > .2) p.faceT = Math.atan2(dx, dz); }
      if (!p.seat || d > 2) for (const [bx, bz, br] of gd.blocks) { const ex = p.x - bx, ez = p.z - bz, e = Math.hypot(ex, ez); if (e < br + .4) { p.x = bx + ex / (e || 1) * (br + .4); p.z = bz + ez / (e || 1) * (br + .4); } } // 분수·나무·연못은 돌아감
      const r = Math.hypot(p.x, p.z); if (r > GR) { if (mine && p.exit) return openGarden(false); if (mine && p.x < 0 && Math.abs(p.z) < 2.2) { grunStart(); continue; } p.x *= GR / r; p.z *= GR / r; } // 울타리 밖으로는 못 감 (아치 문만) // 서쪽 문으로 나가면 바깥 길
      if (mine && p.exit && !moving) return openGarden(false);
      if (p.seat && d < .3) { p.sitting = p.seat; p.seat = null; p.x = p.sitting.x; p.z = p.sitting.z; moving = false; } // 벤치에 닿으면 앉음
      if (mine && moving && now > (gd.nextStep || 0)) { gd.nextStep = now + 330; footstep(Math.abs(p.x) < 1.6 || Math.abs(p.z) < 1.6 || Math.hypot(p.x, p.z) < 7.2); }
    }
    const hh = CHAR_H[id] || 1, lift = animChar(p, now, dt, moving) * hh, y = p.sitting ? p.sitting.y - sitDrop(p) : 0; // 앉으면 엉덩이가 의자에
    p.spr.position.set(p.x, y, p.z); p.shadow.position.set(p.x, .06, p.z); p.shadow.visible = !p.sitting; p.shadow.scale.setScalar(hh * (1 - Math.min(.5, lift * .4))); p.tag.position.set(p.x, y + lift + 2.2 * hh, p.z); p.tag.visible = p.spr.visible && !p.bubble;
    if (p.bubble) {
      if (now > p.bubbleUntil) { gd.scene.remove(p.bubble); p.bubble.material.map.dispose(); p.bubble.material.dispose(); p.bubble = null; }
      else { const u = Math.min(1, (now - p.bubbleT0) / 160), sc = .62 * (u < 1 ? .6 + .5 * Math.sin(u * Math.PI / 2) : 1); p.bubble.position.set(p.x, y + lift + 2.3 * hh, p.z); const c = p.bubble.material.map.image; p.bubble.scale.set(sc * c.width / c.height, sc, 1); }
    }
  }
  peopleFx(now, dt);
  gardenSend();
  // 부드러운 카메라: 내 캐릭터 뒤에서 따라감
  const f = me3 || { x: 0, z: 0 }; let cd = gd.dist; // 뒤에 나무가 있으면 카메라를 앞으로 당김
  while (cd > 3 && gd.treeSpots.some(([x, z, r]) => Math.hypot(f.x + Math.sin(gd.yaw) * Math.cos(gd.pitch) * cd - x, f.z + Math.cos(gd.yaw) * Math.cos(gd.pitch) * cd - z) < r)) cd -= .5;
  const want = new gd.T.Vector3(f.x + Math.sin(gd.yaw) * Math.cos(gd.pitch) * cd, 1.4 + Math.sin(gd.pitch) * cd, f.z + Math.cos(gd.yaw) * Math.cos(gd.pitch) * cd);
  if (!gd.camAt) gd.camAt = want.clone(); else gd.camAt.lerp(want, 1 - Math.exp(-dt * 7));
  cam.position.copy(gd.camAt); cam.lookAt(f.x, 1.3, f.z);
  gd.sun.target.position.set(f.x, 0, f.z); gd.sun.position.copy(gd.sky.material.uniforms.sunPosition.value).multiplyScalar(80).add(gd.sun.target.position);
  if (gd.water3) { const d = Math.hypot(f.x, f.z); gd.water3.v.gain.setTargetAtTime(Math.max(0, .09 * (1 - d / 26)) ** 1.2, fx.currentTime, .2); windFrame(t); birdFrame(now); }
  // 분수 물줄기
  const sp3 = gd.spray.geometry.attributes.position;
  gd.sprayInfo.forEach((q, i) => {
    const u = (t * .9 + q.ph) % 1, T0 = q.top ? 1.1 : .75, s = u * T0, top = q.top ? 3.6 : 2.75, out = q.top ? .55 : 1.1;
    sp3.setXYZ(i, Math.cos(q.a) * out * q.v * s * 1.6, top + (q.top ? 3.2 : 1.2) * s - 4.9 * s * s, Math.sin(q.a) * out * q.v * s * 1.6);
  });
  sp3.needsUpdate = true;
  gd.ripples.forEach((r, i) => { const u = (t * .25 + r.userData.ph) % 1; r.scale.setScalar(.3 + u * 3.5); r.material.opacity = (1 - u) * .45; r.position.x = 28 + Math.cos(i * 2.1) * 2; r.position.z = Math.sin(i * 2.1) * 2; });
  gd.pads.forEach((pd, i) => { pd.position.y = .15 + Math.sin(t * 1.2 + i) * .015; pd.rotation.y = Math.sin(t * .3 + i) * .2; });
  for (const c of gd.canopies) c.rotation.z = Math.sin(t * .9 + c.parent.position.x) * .025;
  if (gd.bulbs && t - gd.bulbs.at > .12) xmasTwinkle(t);
  if (gd.ornaments) { gd.ornaments.forEach((o, i) => { o.material.emissiveIntensity = (Math.sin(t * 3 + i * 1.7) > .3 ? 2.2 : .3) * (night ? 1.3 : .6); }); gd.star.rotation.y = t; }
  for (const fl of gd.flies) { fl.grp.visible = !night && !(fl.gone > now); if (!fl.grp.visible) continue; // 잡은 나비는 1분 뒤 다시 나타남
    const a = t * .5 + fl.ph; fl.grp.position.set(fl.cx + Math.cos(a) * 3 + Math.sin(a * 2.3), 1.2 + Math.sin(t * 1.7 + fl.ph) * .5, fl.cz + Math.sin(a) * 3); fl.grp.rotation.y = -a; fl.grp.children.forEach((wg, jj) => { wg.rotation.z = (jj ? -1 : 1) * Math.sin(t * 16 + fl.ph) * 1.1; }); }
  if (gd.fall) { // 꽃잎·낙엽·눈: 내 둘레 60×60 안에서 내리고 돌고
    const fp = gd.fall.geometry.attributes.position, snow = gd.season === 'winter';
    gd.fallInfo.forEach((q, i) => { q.y -= q.v * dt * (snow ? 1.2 : .8); if (q.y < 0) { q.y = 14 + Math.random() * 3; q.x = f.x + (Math.random() - .5) * 60; q.z = f.z + (Math.random() - .5) * 60; } fp.setXYZ(i, q.x + Math.sin(t * .8 + q.ph) * (snow ? .4 : 1.2), q.y, q.z + Math.cos(t * .6 + q.ph) * (snow ? .4 : 1.2)); });
    fp.needsUpdate = true;
  }
  if (gd.bugs && gd.bugs.visible) { const bp = gd.bugs.geometry.attributes.position; gd.bugInfo.forEach((q, i) => bp.setXYZ(i, q.x + Math.sin(t * .4 + q.ph) * 2, .6 + Math.sin(t * .9 + q.ph * 2) * .5 + .4, q.z + Math.cos(t * .3 + q.ph) * 2)); bp.needsUpdate = true; gd.bugs.material.opacity = .6 + Math.sin(t * 3) * .3; }
  gardenPlayFrame(now, dt, f);
  if (gd.bloom.enabled) gd.comp.render(); else ren.render(gd.scene, cam); // 화질 '보통·낮음'이면 빛 번짐 없이 바로 그림
}

// ----- 같이 접속 (Firebase Realtime Database) -----
// /garden/<접속한 사람 아이디> = { as: 보여 주는 캐릭터, x, z, seat: 앉은 자리 번호(-1), wave·sayAt: 시각(ms), say: 말, t: 서버 시각 }
// 출입증은 우리집 서버(Code.gs garden-token)가 가족 비밀번호를 확인한 뒤 줌. 나가거나 창을 닫으면 내 자리는 지워짐 (onDisconnect)
const FB_V = '10.12.2';
async function gardenLive(on) {
  if (!on) { if (gd.db) gvLeave(gd.db); const L = gd.live; gd.live = null; gd.db = null; gardenPlayLive(false); for (const p of Object.values(gd.people)) p.live = false; if (L) { L.unsub(); L.F.remove(L.mine).catch(() => {}); } return; }
  if (typeof FIREBASE === 'undefined' || !FIREBASE || gd.liveBusy) return;
  gd.liveBusy = true;
  try {
    const [A, U, D] = await Promise.all(['app', 'auth', 'database'].map(n => import(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-${n}.js`)));
    const app = A.getApps()[0] || A.initializeApp(FIREBASE), auth = U.getAuth(app);
    if (!auth.currentUser || auth.currentUser.uid !== me()) await U.signInWithCustomToken(auth, (await api({ action: 'garden-token' })).token);
    if (gardenBox.hidden || gd.live) return; // 기다리는 동안 나감
    const db = D.getDatabase(app), mine = D.ref(db, 'garden/' + me());
    await D.onDisconnect(mine).remove();
    gd.live = { F: D, mine, sent: '', at: 0, names: '' };
    gd.live.unsub = D.onValue(D.ref(db, 'garden'), snap => gardenRemote(snap.val() || {}));
    gd.db = { set: (path, v) => D.set(D.ref(db, path), v), remove: path => D.remove(D.ref(db, path)), on: (path, cb) => D.onValue(D.ref(db, path), sn => cb(sn.val())), key: () => D.push(D.ref(db, 'gardenWorld/plants')).key, gone: path => D.onDisconnect(D.ref(db, path)).remove() };
    gardenPlayLive(true); gardenFormsLive();
    gardenSend(true);
  } catch (e) { console.warn('garden live', e); gardenMsg('같이 접속이 지금은 안 돼요 · 혼자 둘러봐요'); }
  finally { gd.liveBusy = false; }
}
function gardenSend(force) { // 내 자리: 움직이는 동안 0.2초마다, 가만히 있으면 10초마다 (살아 있다는 표시)
  const L = gd.live, p = gd.people[ctrl], now = performance.now(); if (!L || !p || !force && now - L.at < 200) return;
  const v = { as: ctrl, x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, seat: p.sitting ? gd.seats.indexOf(p.sitting) : -1, wave: p.actCode || 0, say: (p.sayText || '').slice(0, 40), sayAt: p.sayAt || 0 };
  const key = JSON.stringify(v); if (!force && key === L.sent && now - L.at < 10000) return;
  L.sent = key; L.at = now; L.F.set(L.mine, { ...v, t: L.F.serverTimestamp() }).catch(() => {});
}
function gardenRemote(all) { // 가족 자리를 받으면: 그리로 걸어가고, 앉고, 손 흔들고, 말풍선
  const now = Date.now(), seen = {};
  for (const [uid, v] of Object.entries(all)) if (uid !== me() && v && gd.people[v.as] && v.as !== ctrl && now - (v.t || 0) < 30000) seen[v.as] = { ...v, uid }; // 30초 넘게 소식 없는 자리는 꺼진 기기
  for (const [id, name] of MEMBERS) {
    const p = gd.people[id], v = seen[id]; if (!p || id === ctrl) continue;
    if (!v) { p.live = false; continue; }
    if (!p.live) { p.x = v.x; p.z = v.z; p.live = true; } p.uid = v.uid; // uid: 선물 받는 곳 // 막 들어온 가족은 그 자리에 나타남
    const st = gd.seats[v.seat]; p.seat = null;
    if (st) { p.sitting = st; p.x = st.x; p.z = st.z; } else { p.sitting = null; p.tx = v.x; p.tz = v.z; }
    gvRemoteSeat(p); // 🚗 탈것을 타고 있으면 다시 태움 (garden3d-ride.js)
    if (v.wave && v.wave !== p.seenWave) { p.seenWave = v.wave; const i = v.wave % 100; if (now - (v.wave - i) < 4000) startAct(p, actOf(i) ? i : ACT.wave); } // 행동 번호는 끝 두 자리
    if (v.sayAt && v.sayAt !== p.seenSay) { p.seenSay = v.sayAt; if (now - v.sayAt < 4000) say(p, v.say); }
  }
  const names = MEMBERS.filter(([id]) => seen[id]).map(([, n]) => n).join(', ');
  if (names !== gd.live.names) { gd.live.names = names; gardenMsg(names ? `🌐 정원에 같이 있어요: ${names}` : '🌐 지금은 정원에 나 혼자예요 · 가족이 들어오면 보여요'); }
}

// ----- 12월: 크리스마스 꾸미기 (모든 나무 꼬마전구·별, 울타리·아치·정자·분수 전구, 선물·지팡이 사탕·눈사람·화환) -----
function gardenXmas(add, mat, bulbs, tops) {
  const T = gd.T, scene = gd.scene, ring = (cx, cz, r, y, n, skip) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (skip && skip(a)) continue; bulbs.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]); } };
  ring(0, 0, GR + 1.6 + .95, 2.62, 200, a => Math.abs(a - Math.PI / 2) < .07 || Math.abs(a - Math.PI) < .07); ring(0, 0, GR + 1.6 - .95, 2.62, 190, a => Math.abs(a - Math.PI / 2) < .07 || Math.abs(a - Math.PI) < .07); // 생울타리 위 양쪽
  for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI; bulbs.push([Math.cos(a) * 2.55, 3.2 + Math.sin(a) * 2.55, GR + 1.1]); } // 아치
  ring(0, 0, 3.85, 1.02, 40); ring(0, .3, 1.6, 2.85, 18); // 분수 가장자리
  for (let i = 0; i < 6; i++) { const a0 = i / 6 * Math.PI * 2, a1 = (i + 1) / 6 * Math.PI * 2; for (let j = 0; j < 7; j++) { const u = j / 7, x = Math.cos(a0) * (1 - u) + Math.cos(a1) * u, z = Math.sin(a0) * (1 - u) + Math.sin(a1) * u; bulbs.push([x * 4.75, 3.5, -30 + z * 4.75]); } } // 정자 지붕 끝
  for (const [b] of gd.lamps) for (let j = 0; j < 9; j++) { const a = j * 1.6; bulbs.push([b.position.x + Math.cos(a) * .17, .4 + j * .35, b.position.z + Math.sin(a) * .17]); } // 가로등 기둥 감기
  // 전구: 하나의 InstancedMesh (색은 빨강·노랑·초록·파랑·흰색, 반짝임은 xmasTwinkle)
  const COLS = ['#ff4d4d', '#ffd43b', '#51cf66', '#4dabf7', '#ffffff', '#f783ac'], bm = new T.InstancedMesh(new T.SphereGeometry(.14, 6, 5), new T.MeshBasicMaterial(), bulbs.length), M = new T.Matrix4(), col = new T.Color();
  gd.bulbs = { mesh: bm, base: bulbs.map((_, i) => col.set(COLS[i % COLS.length]).clone()), ph: bulbs.map(() => Math.random() * 7), at: 0 };
  bulbs.forEach(([x, y, z], i) => { bm.setMatrixAt(i, M.makeTranslation(x, y, z)); bm.setColorAt(i, gd.bulbs.base[i]); });
  scene.add(bm);
  const sm = new T.InstancedMesh(new T.OctahedronGeometry(.42, 0), gd.starMat = new T.MeshBasicMaterial({ color: '#ffd43b' }), tops.length); // 꼭대기 별
  tops.forEach(([x, y, z, k], i) => sm.setMatrixAt(i, M.makeScale(k, k * 1.15, k * .45).setPosition(x, y, z))); scene.add(sm);
  // 선물 상자: 큰 트리 둘레
  const GIFT = [['#e03131', '#ffd43b'], ['#1971c2', '#ffffff'], ['#2f9e44', '#e03131'], ['#f08c00', '#1971c2'], ['#ae3ec9', '#ffd43b'], ['#ffffff', '#e03131']];
  for (let i = 0; i < 9; i++) {
    const a = -1.3 + i * .33, r = 3.1 + (i % 2) * .7, x = -28 + Math.cos(a) * r, z = Math.sin(a) * r, w = .55 + (i % 3) * .18, h = .45 + (i % 2) * .25, [c1, c2] = GIFT[i % GIFT.length];
    add(new T.BoxGeometry(w, h, w), c1, x, h / 2, z, { ry: a }); add(new T.BoxGeometry(w + .02, h + .02, .1), c2, x, h / 2, z, { ry: a }); add(new T.BoxGeometry(.1, h + .02, w + .02), c2, x, h / 2, z, { ry: a });
    add(new T.TorusGeometry(.12, .04, 5, 10), c2, x, h + .08, z, { ry: a });
  }
  // 지팡이 사탕: 큰 길 양쪽
  const caneR = mat('#e03131', { flatShading: false, roughness: .4 }), caneW = mat('#ffffff', { flatShading: false, roughness: .4 });
  const canes = [[2, 12], [-2, 18], [2, 24], [-2, 30], [2, -12], [-2, -18], [12, 2], [18, -2], [-12, -2], [-18, 2]];
  for (const [x, z] of canes) {
    for (let j = 0; j < 6; j++) add(new T.CylinderGeometry(.09, .09, .3, 8), j % 2 ? caneW : caneR, x, .15 + j * .3, z);
    const hook = add(new T.TorusGeometry(.25, .09, 6, 12, Math.PI), caneR, x, 1.8, z, { ry: Math.random() * 7 }); hook.translateX(.25); // 반원 한쪽 끝이 막대 위에
  }
  // 눈사람 셋 (당근 코, 목도리, 모자)
  for (const [x, z, ry] of [[24, 12, -2.6], [-21, -14, .7], [-7, 30, -1.4]]) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); gd.blocks.push([x, z, 1]);
    const sn = mat('#ffffff', { flatShading: false, roughness: .9 });
    add(new T.SphereGeometry(.95, 16, 12), sn, 0, .8, 0, { parent: g }); add(new T.SphereGeometry(.68, 16, 12), sn, 0, 2.05, 0, { parent: g }); add(new T.SphereGeometry(.48, 16, 12), sn, 0, 3.0, 0, { parent: g });
    add(new T.ConeGeometry(.08, .45, 8), '#f76707', 0, 3.0, .6, { parent: g }).rotation.x = Math.PI / 2;
    for (const sd of [-1, 1]) add(new T.SphereGeometry(.06, 6, 5), '#222222', sd * .17, 3.13, .42, { parent: g });
    add(new T.TorusGeometry(.5, .11, 6, 16), '#e03131', 0, 2.58, 0, { parent: g }).rotation.x = Math.PI / 2;
    add(new T.CylinderGeometry(.33, .33, .5, 12), '#2b2b2b', 0, 3.6, 0, { parent: g }); add(new T.CylinderGeometry(.5, .5, .06, 14), '#2b2b2b', 0, 3.36, 0, { parent: g });
    for (const sd of [-1, 1]) { const arm = add(new T.CylinderGeometry(.04, .05, 1.1, 5), '#6b4f3a', sd * 1.05, 2.25, 0, { parent: g }); arm.rotation.z = sd * -1.0; }
  }
  // 화환: 아치 안쪽, 정자 앞
  for (const [x, y, z, ry, r] of [[0, 4.4, GR + .9, 0, .75], [0, 3.2, -25.7, 0, .55]]) {
    const w = add(new T.TorusGeometry(r, r * .3, 8, 20), '#2b8a3e', x, y, z, { ry, cast: false });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(new T.SphereGeometry(r * .1, 6, 5), '#e03131', x + Math.cos(a) * r, y + Math.sin(a) * r, z - .12 * Math.sign(z), { cast: false }); }
    add(new T.ConeGeometry(r * .25, r * .5, 4), '#e03131', x - r * .22, y - r, z, { cast: false }).rotation.z = Math.PI / 2; add(new T.ConeGeometry(r * .25, r * .5, 4), '#e03131', x + r * .22, y - r, z, { cast: false }).rotation.z = -Math.PI / 2;
  }
  // 아치 위 글씨
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const cx = c.getContext('2d');
  cx.font = '700 60px Gaegu, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 10; cx.strokeStyle = '#ffffff'; cx.strokeText('메리 크리스마스', 256, 50); cx.fillStyle = '#c92a2a'; cx.fillText('메리 크리스마스', 256, 50);
  const sign = canvasSprite(c, 1.1); sign.position.set(0, 6.4, GR + 1.4); scene.add(sign);
}
function xmasTwinkle(t) { // 꼬마전구: 저마다 다른 박자로 켜졌다 꺼졌다 (낮에도 빛나게 밝게)
  const b = gd.bulbs, on = night ? 1.8 : 2.6, c = new gd.T.Color(); b.at = t;
  b.base.forEach((bc, i) => { const k = Math.sin(t * 2.2 + b.ph[i]) + Math.sin(t * 3.7 + b.ph[i] * 2) > .1 ? on : .35; b.mesh.setColorAt(i, c.copy(bc).multiplyScalar(k)); });
  b.mesh.instanceColor.needsUpdate = true; gd.starMat.color.setRGB(1, .83, .23).multiplyScalar((night ? 1.6 : 2.2) * (.8 + .2 * Math.sin(t * 2)));
}
// ----- 배경: 북쪽 너머 우리집, 동·서·남쪽 멀리 드문드문 산 -----
function gardenBackdrop(add, mat) {
  const T = gd.T, scene = gd.scene, snowy = gd.season === 'winter';
  try { // 우리집 그림(가구까지)을 판에 붙임. 실패해도 정원은 그대로
    const x0 = 120, y0 = ATT_TOP - 70, w = X1 + 110 - x0, h = HG + 40 - y0, k = 1600 / w, c = document.createElement('canvas'); c.width = 1600; c.height = Math.round(h * k);
    const cx = c.getContext('2d'), keep = g;
    try { g = cx; cx.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); drawHouse(); for (const it of sorted()) if (!holderOf(it)) drawItem(it, cx); g = cx; drawRailing(); } finally { g = keep; houseKey = ''; }
    cx.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); cx.globalAlpha = 1; cx.fillStyle = '#000'; cx.globalCompositeOperation = 'destination-in'; cx.beginPath(); // 집 모양만 남김 (하늘·잔디는 지움)
    cx.rect(156, F3 - 64, X1 + 92 - 156, HG + 34 - F3 + 64); cx.rect(AX - 50, AT - 40, X1 + 98 - AX, F3 - AT + 40);
    cx.moveTo(AX - 96, ATT_F + 8); cx.lineTo(CX, ATT_TOP - 58); cx.lineTo(X1 + 96, ATT_F + 8); cx.closePath(); cx.fill();
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const H3 = 46, house = new T.Mesh(new T.PlaneGeometry(H3 * c.width / c.height, H3), new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .4, color: night ? '#9096c0' : '#ffffff' }));
    house.position.set(0, H3 / 2 - 1.2, -150); scene.add(house);
  } catch (e) { console.warn('garden backdrop house', e); }
  // 산: [각도(0 동쪽·π/2 남쪽·π 서쪽), 거리, 높이, 너비, 모양]
  const MT = [[-.85, 250, 46, 60, 1], [-.35, 220, 70, 55, 0], [.05, 270, 52, 90, 3], [.45, 230, 38, 70, 1], [.95, 260, 80, 60, 2], [1.4, 240, 44, 75, 1], [1.85, 280, 64, 50, 0], [2.35, 235, 36, 80, 3], [2.8, 265, 74, 65, 2], [3.3, 225, 50, 55, 0], [3.75, 270, 40, 95, 1], [4.0, 245, 60, 50, 0]];
  const GREEN = snowy ? ['#8aa196', '#93a8a0', '#9aaab4'] : ['#6f9a7e', '#7ea389', '#88a3a8'];
  MT.forEach(([a, d, h0, w0, kind], i) => {
    const h = h0 * .75, w = w0 * .8, x = Math.cos(a) * d, z = Math.sin(a) * d, m = mat(GREEN[i % 3]), opt = { cast: false };
    const peak = (px, pz, ph, pr) => { add(new T.ConeGeometry(pr, ph, 7), m, px, ph / 2, pz, opt); if (snowy || ph > 60) add(new T.ConeGeometry(pr * .32, ph * .32, 7), '#f8f9fa', px, ph * .84, pz, opt); };
    if (kind === 0) peak(x, z, h, w / 2);
    else if (kind === 2) { peak(x, z, h, w / 2); peak(x + Math.sin(a) * w * .45, z - Math.cos(a) * w * .45, h * .7, w * .42); } // 봉우리 둘
    else if (kind === 1) { const hill = add(new T.SphereGeometry(w / 2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), snowy ? '#e6ecf0' : GREEN[(i + 1) % 3], x, 0, z, opt); hill.scale.y = h / (w / 2); } // 둥근 언덕
    else { add(new T.CylinderGeometry(w * .28, w / 2, h * .7, 8), m, x, h * .35, z, opt); if (snowy) add(new T.CylinderGeometry(w * .28, w * .3, 1.5, 8), '#f8f9fa', x, h * .7, z, opt); } // 평평한 산
  });
}

// ----- 움직이지 않는 것(나무·울타리·벤치·장식·산…)을 재료마다 하나로 합침: 한 장면을 천 번 넘게 나눠 그리던 것을 수십 번으로 (폰에서 버벅이지 않게) -----
function gardenBake() {
  const T = gd.T, skip = new Set([gd.ground, ...gd.pads, ...gd.ripples, ...(gd.ornaments || []), gd.star, ...gd.lamps.map(l => l[0]), ...gd.seatMeshes]), moving = new Set(gd.canopies), groups = new Map(), done = [];
  gd.scene.updateMatrixWorld(true);
  gd.scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || skip.has(o) || !o.material.isMeshStandardMaterial || o.material.transparent || o.material === gd.water) return;
    for (let a = o.parent; a; a = a.parent) if (moving.has(a)) return; // 바람에 흔들리는 잎은 그대로
    const key = o.material.uuid + (o.castShadow ? '+' : '-'); if (!groups.has(key)) groups.set(key, { m: o.material, cast: o.castShadow, geos: [] });
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    groups.get(key).geos.push(g.applyMatrix4(o.matrixWorld)); done.push(o);
  });
  for (const { m, cast, geos } of groups.values()) {
    if (geos.some(g => !g.attributes.uv)) for (const g of geos) g.deleteAttribute('uv'); // 합치려면 모두 같은 속성이어야 함
    const merged = gd.A.mergeGeometries(geos); if (!merged) continue;
    const mesh = new T.Mesh(merged, m); mesh.castShadow = cast; mesh.receiveShadow = true; gd.scene.add(mesh);
  }
  for (const o of done) o.parent.remove(o);
  gd.baked = done.length;
}
