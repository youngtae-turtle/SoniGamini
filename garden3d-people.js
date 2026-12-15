// ===== 비밀 정원의 3D 가족 캐릭터와 행동 (garden3d.js 가 makeChar·animChar·startAct·peopleFx 를 부름) =====
// 캐릭터: 우리집에서 꾸민 모습(sprites[id].look = 머리·눈·표정·옷·신발·모자·안경·가방·소품)을 그대로 3D 로. 만화 같은 3단 명암 + 검은 테두리
// 얼굴은 그린 얼굴(눈동자 반짝임·볼터치·표정), 가끔 눈을 깜빡임. 사진 얼굴은 3D 에선 그린 얼굴로 바꿔 씀
// 행동 12가지: 🦘 점프(따로 버튼·스페이스) + 🙌 같이 놀자! 메뉴의 11가지. 행동마다 몸짓 + 말풍선이 같이 나오고, 같이 접속이면 가족 화면에도 보임
// (가족 화면에 보내기: 우리 garden 자리의 wave 칸에 '시각(0.1초 단위)*100 + 행동 번호' 를 실음 — 보안 규칙을 바꾸지 않으려고)
const CHAR_H = { dad: 1, mom: .95, daughter1: .82, daughter2: .76 }; // 키 (아이들은 작게)
const SKIN3 = '#ffe2cc', INK3 = '#3d2b1f';
const EYE3 = { brown: '#6b4226', taupe: '#7d6b5d', blue: '#3b7dd8', orange: '#d9480f', pink: '#e64980', purple: '#7048e8', green: '#2f9e44', black: '#343a40' };
const ACTS = [ // [아이콘, 이름, 몸짓, 말, 길이(초)]
  ['🦘', '점프', 'jump', '', .75],
  ['👋', '인사', 'wave', '안녕! 👋', 2.2],
  ['💃', '춤추기', 'dance', '신난다~ 🎵', 4.5],
  ['🎤', '노래하기', 'sing', '랄라라~ 🎶', 4.5],
  ['🙌', '같이 놀자!', 'play', '같이 놀자!', 2.6],
  ['💖', '사랑해', 'heart', '사랑해 💖', 2.6],
  ['👏', '박수', 'clap', '짝짝짝! 👏', 2.2],
  ['😆', '웃기', 'laugh', 'ㅋㅋㅋ 😆', 2.4],
  ['🙇', '꾸벅', 'bow', '고마워요 🙇', 2],
  ['🤸', '빙글빙글', 'spin', '빙글빙글~ 🌀', 1.6],
  ['🙋', '여기야!', 'here', '여기야! 🙋', 2.2],
  ['😴', '졸려', 'sleepy', '졸려… 💤', 3.6],
];
const ACT = Object.fromEntries(ACTS.map(([, , k], i) => [k, i]));
const GESTS = [ // 물건을 쓰는 몸짓 (메뉴에는 없음, 번호는 50부터 · 가족 화면에도 같은 번호로 감)
  ['⚽', '차기', 'kick', '', .6], ['🚿', '물 붓기', 'pour', '', 1.1], ['🤲', '줍기', 'pick', '', .9], ['🎁', '건네기', 'give', '', 1], ['🪙', '던지기', 'throw', '', .8],
  ['🎣', '낚싯대 던지기', 'cast', '', 1], ['🎣', '끌어올리기', 'reel', '', .9], ['⛄', '굴리기', 'push', '', 1.1], ['😋', '먹기', 'eat', '', 1.1], ['🦋', '잡기', 'catch', '', .8],
];
const GEST = Object.fromEntries(GESTS.map(([, , k], i) => [k, 50 + i]));
const actOf = i => ACTS[i] || GESTS[i - 50];
const STAND_UP = ['jump', 'dance', 'play', 'bow', 'spin']; // 앉아 있으면 일어나서 하는 것 (나머지는 앉은 채로)
// 가까운 가족(혼자 노는 정원)이 받아 주는 행동과 말
const REPLY = { wave: ['wave', '👋 안녕!'], dance: ['dance', '나도 춤출래! 💃'], sing: ['clap', '와~ 잘한다! 👏'], play: ['play', '좋아! 😆'], heart: ['heart', '나도 사랑해 💖'], clap: ['clap', '짝짝짝!'],
  laugh: ['laugh', 'ㅋㅋㅋ'], bow: ['bow', '천만에요~'], spin: ['spin', '나도 빙글!'], here: ['wave', '어디~?'], sleepy: ['sleepy', '나도 졸려… 💤'], jump: ['jump', ''] };

// ----- 재료: 3단 명암 만화 재료 + 테두리(법선 방향으로 부풀린 뒷면) -----
function toonMat(c) {
  const T = gd.T;
  if (!gd.toonGrad) { gd.toonGrad = new T.DataTexture(new Uint8Array([165, 220, 255]), 3, 1, T.RedFormat); gd.toonGrad.minFilter = gd.toonGrad.magFilter = T.NearestFilter; gd.toonGrad.needsUpdate = true; }
  return (gd.toonMats ||= {})[c] ||= new T.MeshToonMaterial({ color: c, gradientMap: gd.toonGrad });
}
function outlineMat() {
  return gd.olMat ||= new gd.T.ShaderMaterial({ side: gd.T.BackSide, uniforms: { c: { value: new gd.T.Color(INK3) } },
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .016, 1.); }',
    fragmentShader: 'uniform vec3 c; void main() { gl_FragColor = vec4(c, 1.); }' });
}
function part(parent, geo, color, x = 0, y = 0, z = 0, ol = true) {
  const T = gd.T, m = new T.Mesh(geo, typeof color === 'string' ? toonMat(color) : color); m.position.set(x, y, z); m.castShadow = true; parent.add(m);
  if (ol) { const o = new T.Mesh(geo, outlineMat()); o.userData.ol = 1; o.visible = gd.q !== 0; m.add(o); }
  return m;
}
const cg = (key, make) => (gd.charGeos ||= {})[key] ||= make(); // 모양은 모두 같이 씀

// ----- 얼굴 그림 (머리 앞쪽에 붙이는 조각에 입힘) -----
function faceTex(look, kind) { // kind: base(꾸민 표정) · blink · happy · sing · sleep · open
  const T = gd.T, c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), x = c.getContext('2d'), ec = EYE3[look.eye] || EYE3.brown;
  const ex = look.expr || 'smile', eyes = kind === 'blink' || kind === 'sleep' ? 'line' : kind === 'happy' ? 'arc' : kind === 'base' ? ({ wink: 'wink', happy: 'arc', sleep: 'line' }[ex] || 'open') : 'open';
  const mouth = kind === 'sing' ? 'o' : kind === 'happy' ? 'D' : kind === 'sleep' ? 'small' : kind === 'open' ? 'D' : ({ open: 'D', happy: 'D', cat: 'cat', wow: 'o', sad: 'sad', tongue: 'tongue', sleep: 'small' }[ex] || 'smile');
  x.lineCap = x.lineJoin = 'round'; x.strokeStyle = INK3;
  const ell = (cx, cy, rx, ry, fill) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fillStyle = fill; x.fill(); };
  for (const sd of [-1, 1]) { const g = x.createRadialGradient(128 + sd * 70, 182, 2, 128 + sd * 70, 182, 22); g.addColorStop(0, '#ff8fa3aa'); g.addColorStop(1, '#ff8fa300'); ell(128 + sd * 70, 182, 24, 13, g); } // 볼터치
  const eye = (cx, cy, k) => {
    x.lineWidth = 6;
    if (k === 'line') { x.beginPath(); x.moveTo(cx - 20, cy + 6); x.quadraticCurveTo(cx, cy + 16, cx + 20, cy + 6); x.stroke(); return; }
    if (k === 'arc') { x.beginPath(); x.moveTo(cx - 20, cy + 10); x.quadraticCurveTo(cx, cy - 16, cx + 20, cy + 10); x.stroke(); return; }
    if (look.eyeShape === 'dot') { ell(cx, cy + 4, 11, 14, '#1d130c'); ell(cx + 4, cy - 1, 4, 4, '#ffffff'); return; }
    ell(cx, cy, 24, 31, '#ffffff');
    const g = x.createLinearGradient(0, cy - 28, 0, cy + 30); g.addColorStop(0, '#1d140f'); g.addColorStop(.45, ec); g.addColorStop(1, '#ffffffcc'); ell(cx, cy + 3, 20, 27, g);
    ell(cx, cy + 5, 9, 12, '#140d09'); ell(cx - 7, cy - 8, 7.5, 9, '#ffffff'); ell(cx + 7, cy + 13, 3.5, 3.5, '#ffffffdd'); // 눈동자·반짝임
    x.lineWidth = 7; x.beginPath(); x.ellipse(cx, cy + 1, 25, 31, 0, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); // 윗 속눈썹 줄
  };
  eye(80, 134, eyes === 'wink' ? 'open' : eyes); eye(176, 134, eyes === 'wink' ? 'arc' : eyes);
  x.lineWidth = 5; x.beginPath();
  if (mouth === 'smile') { x.arc(128, 190, 13, .18 * Math.PI, .82 * Math.PI); x.stroke(); }
  else if (mouth === 'D') { x.moveTo(113, 192); x.quadraticCurveTo(128, 222, 143, 192); x.closePath(); x.fillStyle = '#c2255c'; x.fill(); x.stroke(); ell(128, 207, 7, 4, '#ff8fab'); }
  else if (mouth === 'o') { ell(128, 202, 9, 12, '#c2255c'); x.beginPath(); x.ellipse(128, 202, 9, 12, 0, 0, 7); x.stroke(); }
  else if (mouth === 'cat') { x.moveTo(114, 194); x.quadraticCurveTo(121, 204, 128, 194); x.quadraticCurveTo(135, 204, 142, 194); x.stroke(); }
  else if (mouth === 'sad') { x.arc(128, 206, 11, 1.2 * Math.PI, 1.8 * Math.PI); x.stroke(); }
  else if (mouth === 'tongue') { x.arc(128, 190, 13, .18 * Math.PI, .82 * Math.PI); x.stroke(); ell(132, 203, 7, 6, '#ff6b81'); }
  else { ell(128, 200, 5, 4, '#c2255c'); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ----- 캐릭터 만들기: root(발) > body(들썩) > hips > 다리 둘 · torso > 팔 둘 · 머리 -----
function makeChar(id, look, photo) {
  const T = gd.T, root = new T.Group(), R = .5, H = look.hairColor || '#4a2c17', top = look.top || 'tshirt', bottom = look.bottom || 'shorts', tc = look.topColor || '#ffffff', bc = look.bottomColor || '#495057';
  const dress = ['dress', 'frill'].includes(top), longSleeve = ['longsleeve', 'jacket', 'coat', 'hoodie', 'leather', 'shirt', 'cape'].includes(top), bare = top === 'tank';
  const body = new T.Group(); root.add(body);
  const hips = new T.Group(); hips.position.y = .62; body.add(hips);
  const rig = { root, body, hips };
  // 다리·신발
  for (const sd of [-1, 1]) {
    const leg = new T.Group(); leg.position.set(sd * .12, 0, 0); hips.add(leg); rig[sd < 0 ? 'legR' : 'legL'] = leg;
    part(leg, cg('leg', () => new T.CapsuleGeometry(.085, .36, 4, 10)), bottom === 'pants' && !dress ? bc : SKIN3, 0, -.28, 0);
    if (bottom === 'shorts' && !dress) part(leg, cg('shortleg', () => new T.CylinderGeometry(.11, .1, .2, 10)), bc, 0, -.08, 0, false);
    const shoe = part(leg, cg('shoe', () => new T.SphereGeometry(.11, 12, 8)), look.shoeColor || '#ffffff', 0, -.55, .05); shoe.scale.set(1, .7, 1.45);
  }
  // 몸통 (옷 종류마다)
  const torso = new T.Group(); hips.add(torso); rig.torso = torso;
  const shirtC = ['overalls', 'suspenders'].includes(top) ? '#f8f9fa' : tc;
  part(torso, cg('torso', () => new T.CapsuleGeometry(.2, .26, 6, 14)), shirtC, 0, .27, 0);
  const lathe = (key, pts) => cg(key, () => new T.LatheGeometry(pts.slice().reverse().map(([a, b]) => new T.Vector2(a, b)), 20));
  if (dress) { part(torso, lathe('dress', [[.2, .12], [.24, -.05], [.36, -.34], [.37, -.37], [0, -.37]]), tc, 0, 0, 0); if (top === 'frill') part(torso, cg('frill', () => new T.TorusGeometry(.36, .045, 6, 24)), '#ffffff', 0, -.35, 0, false).rotation.x = Math.PI / 2; }
  else if (bottom === 'skirt') part(torso, lathe('skirt', [[.21, .06], [.25, -.05], [.33, -.24], [0, -.24]]), bc, 0, 0, 0);
  else part(torso, cg('waist', () => new T.CylinderGeometry(.205, .2, .16, 14)), bc, 0, .04, 0, false); // 바지·반바지 허리
  if (['coat', 'jacket'].includes(top)) part(torso, lathe('coat' + top, top === 'coat' ? [[.22, .3], [.24, 0], [.3, -.36], [0, -.36]] : [[.22, .3], [.23, 0], [.25, -.08], [0, -.08]]), tc, 0, 0, 0);
  if (['overalls', 'suspenders'].includes(top)) { part(torso, cg('bib', () => new T.BoxGeometry(.26, .22, .06)), bc, 0, .25, .17, false); for (const sd of [-1, 1]) part(torso, cg('strap', () => new T.BoxGeometry(.05, .3, .05)), bc, sd * .1, .42, .15, false).rotation.x = -.25; }
  if (top === 'sailor') { const col = part(torso, cg('collar', () => new T.BoxGeometry(.44, .05, .26)), '#1c3f94', 0, .5, -.06, false); col.rotation.x = .15; part(torso, cg('tie', () => new T.ConeGeometry(.06, .16, 4)), '#e03131', 0, .38, .2, false).rotation.x = Math.PI; }
  if (top === 'cape') { const cape = part(torso, cg('cape', () => new T.CylinderGeometry(.24, .4, .75, 16, 1, true, Math.PI * .6, Math.PI * .8)), toonMat2(tc), 0, .15, 0, false); }
  if (top === 'hoodie') part(torso, cg('hood', () => new T.TorusGeometry(.2, .07, 8, 16)), tc, 0, .5, -.05).rotation.x = Math.PI / 2.4;
  // 팔 (어깨에서 아래로) + 소매 + 손
  for (const sd of [-1, 1]) {
    const arm = new T.Group(); arm.position.set(sd * .26, .47, 0); torso.add(arm); rig[sd < 0 ? 'armR' : 'armL'] = arm;
    part(arm, cg('arm', () => new T.CapsuleGeometry(.062, .3, 4, 10)), bare || dress && top !== 'frill' ? SKIN3 : longSleeve ? tc : SKIN3, 0, -.2, 0);
    if (!bare && !longSleeve) { const sl = part(arm, cg('sleeve', () => new T.CapsuleGeometry(.085, .06, 4, 10)), shirtC === '#f8f9fa' ? '#f8f9fa' : tc, 0, -.07, 0, false); sl.scale.set(1, 1, 1); }
    rig[sd < 0 ? 'handR' : 'handL'] = part(arm, cg('hand', () => new T.SphereGeometry(.075, 12, 8)), SKIN3, 0, -.4, 0);
  }
  // 머리: 얼굴(그림 조각)·머리카락·모자·안경
  const head = new T.Group(); head.position.y = .52; torso.add(head); rig.head = head;
  part(head, cg('neck', () => new T.CylinderGeometry(.07, .08, .14, 10)), SKIN3, 0, .02, 0, false);
  part(head, cg('head', () => new T.SphereGeometry(R, 40, 28)), SKIN3, 0, .45, 0);
  const usePhoto = !!photo && look.face !== 'drawn'; // 우리집처럼: 사진 얼굴이면 그린 얼굴·앞머리 대신 사진이 얼굴 앞을 덮음
  const faceMat = usePhoto ? new T.MeshBasicMaterial() : new T.MeshToonMaterial({ gradientMap: gd.toonGrad, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); // 사진은 우리집처럼 그늘 없이
  const face = new T.Mesh(usePhoto ? photoGeo(R) : cg('face', () => new T.SphereGeometry(R * 1.004, 40, 24, Math.PI / 2 - .95, 1.9, .95, 1.25)), faceMat); face.position.y = .45; head.add(face);
  rig.face = face; rig.faces = {}; rig.look = look; rig.photo = usePhoto;
  if (usePhoto) { const im = new Image(); im.onload = () => { faceMat.map = photoTex(im); faceMat.needsUpdate = true; }; im.src = photo; }
  hair3(head, look, H, R, usePhoto);
  hat3(head, look.hat || 'none');
  glasses3(head, look.glasses || 'none');
  bag3(rig, look.bag || 'none', look.bagColor || '#8d5524');
  item3(rig, look.item || 'none');
  const mic = part(rig.handR, cg('mic', () => new T.CylinderGeometry(.035, .02, .2, 8)), '#343a40', 0, .02, .1); mic.rotation.x = Math.PI / 2; part(mic, cg('micball', () => new T.SphereGeometry(.055, 10, 8)), '#adb5bd', 0, .12, 0, false); mic.visible = false; rig.mic = mic;
  root.scale.setScalar(CHAR_H[id] || 1);
  if (!usePhoto) setFace(rig, 'base');
  return rig;
}
function toonMat2(c) { const m = toonMat(c).clone(); m.side = gd.T.DoubleSide; return m; }
const onHead = (R, th, ph, r = 1) => [-R * r * Math.cos(ph) * Math.sin(th), .45 + R * r * Math.cos(th), R * r * Math.sin(ph) * Math.sin(th)]; // 머리 겉면의 점 (ph = π/2 가 얼굴 쪽)
function hair3(head, look, H, R, photo) {
  const T = gd.T, st = look.hair || 'short';
  if (st === 'none') return;
  const backLen = st === 'buzz' ? 2.0 : ['bob', 'long', 'hime', 'wavy'].includes(st) ? 2.55 : 2.3;
  if (photo) { // 사진 얼굴: 뒷머리만 (긴 머리는 등 뒤로 더)
    part(head, cg('pback' + backLen, () => new T.SphereGeometry(R * 1.08, 36, 18, Math.PI, Math.PI, 0, backLen)), toonMat2(H), 0, .45, 0);
    if (!['long', 'hime', 'wavy'].includes(st)) return;
  } else {
    part(head, cg('cap', () => new T.SphereGeometry(R * 1.07, 36, 18, 0, Math.PI * 2, 0, 1.22)), H, 0, .45, 0);
    part(head, cg('back' + backLen, () => new T.SphereGeometry(R * 1.08, 36, 18, Math.PI / 2 + .9, Math.PI * 2 - 1.8, 0, backLen)), toonMat2(H), 0, .45, 0);
  }
  if (photo) { const c = part(head, cg('curtain', () => new T.CapsuleGeometry(.4, .55, 6, 16)), H, 0, .05, -.26); c.scale.set(1.15, 1, .42); return; }
  if (st !== 'buzz') for (let i = -2; i <= 2; i++) { // 앞머리
    const [x, y, z] = onHead(R, 1.02 + Math.abs(i) * .08, Math.PI / 2 + i * .3, 1.05), b = part(head, cg('bang', () => new T.SphereGeometry(.15, 12, 8)), H, x, y, z);
    b.lookAt(0, .45, 0); b.scale.set(1.15 - Math.abs(i) * .1, .95, .42); b.rotation.z += i * .12;
  }
  const tail = (key, len, r) => cg(key, () => { const g = new T.CapsuleGeometry(r, len, 4, 10); g.translate(0, -len / 2 - r, 0); return g; });
  const tie = c => cg('tie' + c, () => new T.SphereGeometry(.06, 10, 8));
  if (['long', 'hime', 'wavy'].includes(st)) { const c = part(head, cg('curtain', () => new T.CapsuleGeometry(.4, .55, 6, 16)), H, 0, .05, -.2); c.scale.set(1.02, 1, .42); }
  if (st === 'wavy') for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) part(head, cg('wave', () => new T.SphereGeometry(.13, 10, 8)), H, sd * .42, .2 - i * .2, -.05 - i * .03);
  if (st === 'hime') for (const sd of [-1, 1]) { const l = part(head, cg('lock', () => new T.BoxGeometry(.12, .5, .08)), H, sd * .43, .2, .18); l.rotation.z = sd * .05; }
  if (st === 'bob') for (const sd of [-1, 1]) part(head, cg('bobside', () => new T.SphereGeometry(.2, 12, 10)), H, sd * .4, .2, -.02).scale.set(.7, 1.1, 1);
  if (st === 'twintail') for (const sd of [-1, 1]) { const g = new T.Group(); g.position.set(sd * .48, .7, -.08); head.add(g); part(g, tail('tt', .62, .12), H, 0, 0, 0).rotation.z = sd * .25; part(g, tie('#ff6b6b'), '#ff6b6b', 0, 0, 0, false); (head.userData.tails ||= []).push(g); }
  if (st === 'pigtails') for (const sd of [-1, 1]) { const g = new T.Group(); g.position.set(sd * .44, .3, -.12); head.add(g); part(g, tail('pt', .26, .1), H, 0, 0, 0).rotation.z = sd * .5; part(g, tie('#ff6b6b'), '#ff6b6b', 0, 0, 0, false); (head.userData.tails ||= []).push(g); }
  if (st === 'side') { const g = new T.Group(); g.position.set(.46, .62, -.12); head.add(g); part(g, tail('sd', .55, .12), H, 0, 0, 0).rotation.z = .35; part(g, tie('#ffd43b'), '#ffd43b', 0, 0, 0, false); (head.userData.tails ||= []).push(g); }
  if (st === 'braid') { const g = new T.Group(); g.position.set(0, .2, -.44); head.add(g); for (let i = 0; i < 6; i++) part(g, cg('braid' + i, () => new T.SphereGeometry(.12 - i * .012, 10, 8)), H, 0, -i * .14, -i * .02).scale.set(1, 1.2, 1); part(g, tie('#ffd43b'), '#ffd43b', 0, -.82, -.1, false); (head.userData.tails ||= []).push(g); }
  if (st === 'buns') for (const sd of [-1, 1]) part(head, cg('bun', () => new T.SphereGeometry(.17, 14, 10)), H, sd * .3, .88, -.06);
  if (st === 'spiky') for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, s = part(head, cg('spike', () => new T.ConeGeometry(.12, .32, 6)), H, Math.cos(a) * .28, .88, Math.sin(a) * .28 - .05); s.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); }
  if (['tuft', 'two', 'three'].includes(st)) for (let i = 0, n = { tuft: 1, two: 2, three: 3 }[st]; i < n; i++) { const s = part(head, cg('strand', () => new T.TorusGeometry(.09, .025, 6, 12, Math.PI * 1.4)), H, (i - (n - 1) / 2) * .1, 1.0, 0); s.rotation.y = Math.PI / 2; }
  if (st === 'perm') for (let i = 0; i < 14; i++) { const [x, y, z] = onHead(R, .35 + (i % 3) * .3, i * .9, 1.06); part(head, cg('curl', () => new T.SphereGeometry(.13, 10, 8)), H, x, y, z); }
}
function hat3(head, hat) {
  const T = gd.T, y = .45;
  if (hat === 'ribbon' || hat === 'bow') { const g = new T.Group(); g.position.set(0, y + .5, .04); g.rotation.x = -.3; head.add(g); for (const sd of [-1, 1]) { const w = part(g, cg('bowwing', () => new T.ConeGeometry(.16, .3, 8)), '#ff6b6b', sd * .15, 0, 0); w.rotation.z = sd * Math.PI / 2; } part(g, cg('bowknot', () => new T.SphereGeometry(.05, 8, 6)), '#e03131', 0, 0, 0, false); }
  if (hat === 'straw') { part(head, cg('brim', () => new T.CylinderGeometry(.85, .85, .035, 36)), '#f3dba8', 0, y + .36, 0); part(head, cg('crown', () => new T.CylinderGeometry(.42, .5, .26, 24)), '#f3dba8', 0, y + .5, 0); part(head, cg('band', () => new T.CylinderGeometry(.505, .505, .07, 24)), '#f06595', 0, y + .41, 0, false); }
  if (hat === 'headband') { const b = part(head, cg('hb', () => new T.TorusGeometry(.49, .06, 8, 40)), '#fa5252', 0, y + .3, -.02); b.rotation.x = Math.PI / 2 - .5; }
  if (hat === 'witch') { part(head, cg('wbrim', () => new T.CylinderGeometry(.8, .8, .035, 36)), '#5f3dc4', 0, y + .38, 0); const c = part(head, cg('wcone', () => new T.ConeGeometry(.42, .95, 24)), '#5f3dc4', 0, y + .85, -.04); c.rotation.x = -.18; part(head, cg('wband', () => new T.CylinderGeometry(.43, .43, .08, 24)), '#ffd43b', 0, y + .43, 0, false); }
  if (hat === 'beret') { const b = part(head, cg('beret', () => new T.SphereGeometry(.52, 24, 12)), '#c92a2a', .05, y + .38, -.02); b.scale.y = .32; b.rotation.z = -.22; }
  if (hat === 'cap') { part(head, cg('capdome', () => new T.SphereGeometry(.54, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2)), '#4dabf7', 0, y + .02, 0); const bill = part(head, cg('bill', () => new T.CylinderGeometry(.3, .3, .03, 20, 1, false, 0, Math.PI)), '#4dabf7', 0, y + .05, .42); bill.rotation.y = -Math.PI / 2; }
}
function glasses3(head, gl) {
  if (gl === 'none') return;
  const T = gd.T;
  for (const sd of [-1, 1]) {
    const ring = part(head, cg('lens', () => new T.TorusGeometry(.145, .022, 8, 28)), '#3d2b1f', sd * .2, .36, .5, false); ring.rotation.y = sd * .38; // 우리집처럼 동그랗고 큰 안경
    ring.add(new T.Mesh(cg('lensin', () => new T.CircleGeometry(.14, 24)), new T.MeshBasicMaterial({ color: gl === 'sun' ? '#212529' : '#ffffff', transparent: true, opacity: gl === 'sun' ? .9 : .25 })));
  }
  part(head, cg('bridge', () => new T.BoxGeometry(.12, .022, .022)), '#3d2b1f', 0, .38, .56, false);
}
function bag3(rig, bag, c) {
  const T = gd.T;
  if (bag === 'handbag') { const b = part(rig.handL, cg('hbag', () => new T.BoxGeometry(.22, .17, .09)), c, 0, -.15, 0); part(b, cg('hhandle', () => new T.TorusGeometry(.07, .015, 6, 14, Math.PI)), c, 0, .08, 0, false); }
  if (bag === 'briefcase') { const b = part(rig.handL, cg('brief', () => new T.BoxGeometry(.3, .22, .08)), c, 0, -.18, 0); part(b, cg('bhandle', () => new T.TorusGeometry(.05, .015, 6, 12, Math.PI)), '#343a40', 0, .11, 0, false); }
  if (bag === 'shoulder') { part(rig.torso, cg('sbag', () => new T.BoxGeometry(.2, .18, .08)), c, .27, .05, .06); const s = part(rig.torso, cg('sstrap', () => new T.BoxGeometry(.04, .62, .03)), c, .02, .3, .2, false); s.rotation.z = .7; }
  if (bag === 'backpack') { const b = part(rig.torso, cg('pack', () => new T.CapsuleGeometry(.17, .14, 4, 10)), c, 0, .28, -.27); b.scale.z = .6; for (const sd of [-1, 1]) part(rig.torso, cg('pstrap', () => new T.BoxGeometry(.04, .3, .04)), c, sd * .12, .32, .18, false); }
}
function item3(rig, item) {
  const T = gd.T, h = rig.item = new T.Group(); rig.handR.add(h);
  if (item === 'icecream') { const c = part(h, cg('cone', () => new T.ConeGeometry(.06, .18, 10)), '#e0a458', 0, .05, .06); c.rotation.x = Math.PI; part(h, cg('scoop', () => new T.SphereGeometry(.075, 10, 8)), '#fcc2d7', 0, .17, .06); }
  if (item === 'wand') { part(h, cg('stick', () => new T.CylinderGeometry(.012, .012, .35, 6)), '#ffffff', 0, .12, .05, false); part(h, cg('star', () => new T.OctahedronGeometry(.07, 0)), '#ffd43b', 0, .3, .05); }
  if (item === 'phone') part(h, cg('phone', () => new T.BoxGeometry(.08, .15, .02)), '#343a40', 0, .04, .07);
  if (item === 'magnifier') { part(h, cg('mlens', () => new T.TorusGeometry(.07, .015, 6, 16)), '#868e96', 0, .2, .05, false); part(h, cg('mhandle', () => new T.CylinderGeometry(.015, .015, .14, 6)), '#8a6a4f', 0, .06, .05, false); }
}
function photoGeo(R) {
  return cg('photoface', () => { const g = new gd.T.SphereGeometry(R * 1.006, 40, 30, 0, Math.PI, 0, Math.PI), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / (R * 2.1), .5 + p.getY(i) / (R * 2.1)); return g; });
}
function photoTex(im) { // 가운데를 정사각형으로 잘라 (우리집 'slice' 와 같음)
  const T = gd.T, c = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), x = c.getContext('2d'), k = Math.min(im.width, im.height);
  x.fillStyle = SKIN3; x.fillRect(0, 0, 512, 512); x.drawImage(im, (im.width - k) / 2, (im.height - k) / 2, k, k, 0, 0, 512, 512);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function setFace(rig, kind) {
  if (rig.faceKind === kind) return; rig.faceKind = kind;
  const m = rig.face.material; m.map = rig.faces[kind] ||= faceTex(rig.look, kind); m.needsUpdate = true;
}
function setOutlines(on) { for (const p of Object.values(gd.people)) if (p.rig) p.rig.root.traverse(o => { if (o.userData.ol) o.visible = on; }); }

// ----- 행동 -----
function startAct(p, i) {
  const a = actOf(i); if (!a) return;
  p.act = { i, name: a[2], t0: performance.now(), dur: a[4] * 1000, fx: 0 };
  if (STAND_UP.includes(a[2]) && p.sitting) { p.sitting = null; p.tx = p.x; p.tz = p.z; }
  if (p === gd.people[ctrl]) { p.actCode = Math.floor(Date.now() / 100) * 100 + i; p.faceT = gd.yaw; gardenSend(true); } // 내 행동은 카메라를 보고, 가족 화면에도
  if (a[2] === 'jump') gardenBeep(520);
}
function doAct(i) { // 내가 고른 행동: 몸짓 + 말, 혼자 노는 정원이면 가까운 가족이 받아 줌
  if (gd.runMode) { if (i === ACT.jump) grunJump(); return; } // 바깥 길: 🦘 는 탈것째 뛰기
  const me3 = gd.people[ctrl]; if (!me3) return; const [, , name, text] = ACTS[i];
  startAct(me3, i); if (text) say(me3, text);
  if (name === 'play') for (const q of Object.values(gd.people)) if (q !== me3 && !gd.live && Math.hypot(q.x - me3.x, q.z - me3.z) < 18) { q.seat = q.sitting = null; q.tx = me3.x + (Math.random() - .5) * 3; q.tz = me3.z + (Math.random() - .5) * 3; q.next = performance.now() + 12000; }
  if (gd.live) return;
  for (const q of Object.values(gd.people)) if (q !== me3 && Math.hypot(q.x - me3.x, q.z - me3.z) < 14) setTimeout(() => {
    if (gardenBox.hidden) return; const [act, line] = REPLY[name] || REPLY.wave;
    q.faceT = Math.atan2(me3.x - q.x, me3.z - q.z); startAct(q, ACT[act]); if (line) say(q, line);
  }, name === 'play' ? 1500 : 400 + Math.random() * 900);
}
function gardenActsUI() { // 오른쪽 아래 🦘 점프 + 액션 버튼 (그림만), 왼쪽 위 도구 줄에 🙌 같이 놀자 (누르면 행동 11가지)
  const bar = document.getElementById('gemote'), menu = document.getElementById('gacts');
  const jump = Object.assign(document.createElement('button'), { textContent: '🦘', className: 'big', ariaLabel: '점프 (스페이스)', title: '점프 (스페이스)' }); jump.onpointerdown = e => { e.preventDefault(); jump.t = performance.now(); doAct(ACT.jump); }; jump.onclick = () => { if (performance.now() - (jump.t || 0) > 700) doAct(ACT.jump); }; // 누르는 순간 점프: 다른 손가락으로 조이스틱을 잡고 있으면 폰은 click 을 안 보내서
  const open = Object.assign(document.createElement('button'), { textContent: '🙌', ariaLabel: '같이 놀자! 행동 고르기', title: '같이 놀자!' }); open.ariaExpanded = 'false';
  open.onclick = () => { menu.hidden = !menu.hidden; open.ariaExpanded = String(!menu.hidden); const fm = document.getElementById('gforms'); if (fm) fm.hidden = true; };
  const act = Object.assign(document.createElement('button'), { id: 'gact', textContent: '✋', className: 'big', disabled: true, ariaLabel: '줍기·놓기·행동 (E 키)', title: '줍기·놓기·행동 (E 키)' });
  act.onclick = () => gp.actMain && gp.actMain(); // 줍기·놓기, 가까운 것에 맞는 행동 (garden3d-play.js 가 정함)
  bar.append(jump, act); document.getElementById('gtools').append(open);
  menu.innerHTML = ACTS.slice(1).map(([e, n], k) => `<button data-i="${k + 1}">${e} ${n}</button>`).join('');
  menu.onclick = e => { const b = e.target.closest('button'); if (!b) return; menu.hidden = true; open.ariaExpanded = 'false'; doAct(+b.dataset.i); };
  addEventListener('keydown', e => { if (!gardenBox.hidden && e.key === ' ' && !(e.target.closest && e.target.closest('input, textarea, button'))) { e.preventDefault(); doAct(ACT.jump); } if (!gardenBox.hidden && e.key.toLowerCase() === 'e' && !(e.target.closest && e.target.closest('input, textarea')) && gp.actMain) gp.actMain(); }); // 스페이스: 점프 · E: 액션
}

// ----- 몸짓 (매 프레임) -----
const ease = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
function animChar(p, now, dt, moving) {
  const r = p.rig, t = now / 1000; if (!r) return 0;
  if (r.form) return formAnim(p, now, dt, moving); // 🪄 변신한 모습 (garden3d-forms.js)
  let ll = 0, rl = 0, la = 0, ra = 0, laz = .1, raz = -.1, ty = 0, tz = 0, hx = 0, hz = 0, by = 0, spin = 0, face = 'base', mic = false;
  if (p.sitting) { const st = p.sitting; ll = rl = -1.45; la = ra = -.45; laz = .15; raz = -.15; // 앉은 자리에 맞게 손: 그네는 줄을, 시소는 손잡이를 잡고, 모닥불 앞에선 손을 쬠
    if (st.swing) { la = ra = -2.75; laz = .22; raz = -.22; } else if (st.saw) { la = ra = -1.25; laz = .2; raz = -.2; } else if (st.camp && night) { la = ra = -1.2; laz = .3; raz = -.3; } }
  else if (moving) { const s = Math.sin(t * 11); ll = s * .7; rl = -s * .7; if (!p.holding) { la = -s * .6; ra = s * .6; } by = Math.abs(Math.cos(t * 11)) * .05; tz = s * .03; }
  else { by = Math.sin(t * 2.2 + p.x) * .008; hz = Math.sin(t * .7 + p.z) * .05; } // 숨쉬기
  if (p.holding && !p.sitting) { const hk = p.holdKind; if (hk === 'can' || hk === 'basket') { ra = -.2; raz = -.12; } else if (hk === 'flower') { ra = -1.35; raz = .35; } else if (hk === 'stick') { ra = -1.25; raz = -.05; } else { la = ra = -1.15; laz = .28; raz = -.28; } } // 물건마다 드는 손
  if (p === gd.people[ctrl] && typeof gp !== 'undefined' && gp.fish) { la = ra = -1.05; laz = .2; raz = -.2; } // 낚싯대를 두 손으로
  const a = p.act;
  if (a) {
    const u = (now - a.t0) / a.dur, k = Math.min(1, (now - a.t0) / 250) * Math.min(1, (a.dur - (now - a.t0)) / 250); // k: 시작·끝을 부드럽게
    if (u >= 1) p.act = null;
    else switch (a.name) {
      case 'jump': { const s = Math.sin(Math.PI * u); by += 3.6 * u * (1 - u); ll = rl = -.7 * s; laz = 2.3 * s + .1; raz = -2.3 * s - .1; face = 'happy'; break; }
      case 'wave': raz = -2.5 * k + Math.sin(t * 12) * .35 * k; la *= 1 - k; face = 'open'; break;
      case 'dance': { const b = t * 6.5, s = Math.sin(b); by += Math.abs(s) * .12 * k; spin = Math.sin(b / 2) * .5 * k; laz = .1 + (1.7 + s * .8) * k; raz = -.1 - (1.7 - s * .8) * k; if (!p.sitting) { ll = s * .35 * k; rl = -s * .35 * k; } tz = s * .15 * k; hz = s * .22 * k; face = 'happy'; break; }
      case 'sing': { ra = -2.1 * k; raz = .35 * k; laz = .1 + (1 + Math.sin(t * 3)) * .45 * k; tz = Math.sin(t * 2.6) * .12 * k; hz = Math.sin(t * 2.6) * .18 * k; hx = -.1 * k; mic = true; face = Math.floor(t / .32) % 3 ? 'sing' : 'happy';
        if (now > a.fx) { a.fx = now + 520; fxEmoji(p, ['🎵', '🎶', '♪'][Math.floor(Math.random() * 3)]); } break; }
      case 'play': by += Math.abs(Math.sin(t * 8)) * .22 * k; laz = .1 + (2.6 + Math.sin(t * 16) * .2) * k; raz = -.1 - (2.6 + Math.sin(t * 16) * .2) * k; face = 'happy'; break;
      case 'heart': laz = .1 + 2.65 * k; raz = -.1 - 2.65 * k; la = ra = -.35 * k; hz = Math.sin(t * 3) * .1; face = 'happy'; if (!a.fx) { a.fx = 1; fxEmoji(p, '💖', 1.4); } break;
      case 'clap': { const c = Math.abs(Math.sin(t * 13)); la = ra = -1.25 * k; laz = (.1 - .55 * c) * k; raz = (-.1 + .55 * c) * k; face = 'happy'; if (now > a.fx) { a.fx = now + 480; gardenBeep(1800); } break; }
      case 'laugh': by += Math.abs(Math.sin(t * 14)) * .06 * k; hx = -.3 * k; ty = -.12 * k; la = ra = -.55 * k; laz = -.2 * k; raz = .2 * k; face = 'happy'; break;
      case 'bow': { const d = Math.sin(Math.PI * Math.min(1, u * 1.25)) * .85; ty = d; hx = d * .25; la = ra = -d * .4; face = 'blink'; break; }
      case 'spin': spin = ease(u) * Math.PI * 4; laz = .1 + 1.4 * k; raz = -.1 - 1.4 * k; by += Math.sin(Math.PI * u) * .15; face = 'happy'; break;
      case 'here': raz = -2.95 * k + Math.sin(t * 9) * .12 * k; laz = .55 * k; by += Math.max(0, Math.sin(Math.PI * u * 3)) * .08 * (u < .34); face = 'open'; break;
      case 'kick': { const s = Math.sin(Math.PI * u); rl = -1.5 * s; ll = .25 * s; laz = .1 + .7 * s; raz = -.1 - .7 * s; ty = -.15 * s; face = 'open'; break; }
      case 'pour': ra = -1.1 * k; raz = -.1; ty = .22 * k; hx = .2 * k; break;
      case 'pick': { const s = Math.sin(Math.PI * u); ty = .75 * s; hx = .2 * s; la = ra = -.7 * s; by -= .12 * s; break; }
      case 'give': la = ra = -1.45 * k; laz = .12; raz = -.12; ty = .15 * k; face = 'happy'; break;
      case 'throw': ra = u < .45 ? -2.9 * ease(u / .45) : -2.9 + 1.9 * ease((u - .45) / .55); raz = -.15; ty = u < .45 ? -.12 * k : .18 * k; face = 'open'; break;
      case 'cast': la = ra = u < .4 ? -2.7 * ease(u / .4) : -2.7 + 1.6 * ease((u - .4) / .6); laz = .15; raz = -.15; break;
      case 'reel': la = ra = -1.3 + Math.sin(t * 14) * .25 * k; laz = .15; raz = -.15; ty = -.2 * k; face = 'happy'; break;
      case 'push': ty = .55 * k; la = ra = -1 + Math.sin(t * 9) * .3 * k; by -= .15 * k; if (!p.sitting) { ll = Math.sin(t * 9) * .25 * k; rl = -ll; } break;
      case 'eat': ra = -2.1 * k; raz = .55 * k; hx = -.12 * k; face = Math.floor(t / .2) % 2 ? 'sing' : 'happy'; break;
      case 'catch': ra = -2.9 + 2.2 * ease(u); raz = -.2; by += Math.sin(Math.PI * u) * .25; face = 'open'; break;
      case 'sleepy': hz = (.38 + Math.sin(t * 1.4) * .08) * k; hx = .18 * k; tz = Math.sin(t * 1.4) * .05; la = ra = .1; face = 'sleep'; if (now > a.fx) { a.fx = now + 900; fxEmoji(p, '💤', .9); } break;
    }
  }
  if (face === 'base' && !p.act) { if (now > (p.blinkAt || 0)) p.blinkAt = now + 2500 + Math.random() * 3000; if (p.blinkAt - now > 2350 && p.blinkAt - now < 2500) face = 'blink'; } // 가끔 깜빡
  r.legL.rotation.x = ll; r.legR.rotation.x = rl;
  r.armL.rotation.set(la, 0, laz); r.armR.rotation.set(ra, 0, raz);
  r.torso.rotation.set(ty, 0, tz); r.head.rotation.set(hx, 0, hz); r.body.position.y = by;
  r.mic.visible = mic; r.item.visible = !mic; if (r.photo) r.face.material.color.set(night ? '#8a90b8' : '#ffffff'); // 밤엔 사진도 어둡게
  if (!r.photo) setFace(r, face);
  for (const tl of r.head.userData.tails || []) tl.rotation.z = Math.sin(t * (moving ? 11 : 2)) * (moving ? .18 : .05); // 묶은 머리가 흔들림
  heldFrame(p, now);
  turnChar(p, dt, spin);
  return by; // 이름표·말풍선도 같이 뜸
}
// 손에 든 물건도 몸짓을 따라감: 손이 있으면 손에 붙어서, 없으면(장난감 친구) 정한 자리에서 기울이고 내밀고
function heldFrame(p, now) {
  const a = p.act, u = a ? (now - a.t0) / a.dur : 0, k = a ? Math.min(1, (now - a.t0) / 250) * Math.min(1, (a.dur - (now - a.t0)) / 250) : 0, s = Math.sin(Math.PI * Math.min(1, u));
  const r = p.rig, hands = r.hands || (r.handR && [r.handR, r.handL]); let hr, hl;
  for (const g of r.root.children) { const b = g.userData.base; if (!b) continue;
    let dx = 0, dy = 0, dz = 0, rx = 0;
    if (hands && hands[0] && !p.sitting) { // 손 자리 (캐릭터 기준 좌표)
      if (!hr) { r.root.updateMatrixWorld(true); hr = r.root.worldToLocal(hands[0].getWorldPosition(new gd.T.Vector3())); hl = r.root.worldToLocal(hands[1].getWorldPosition(new gd.T.Vector3())); }
      const kd = g.userData.kind, two = kd === 'two', grip = kd === 'can' || kd === 'basket' ? (g.userData.tall || .4) * .9 : two ? (g.userData.tall || .4) * .5 : kd === 'flower' ? (g.userData.tall || .4) * .45 : 0;
      const hx = two ? (hr.x + hl.x) / 2 : hr.x, hy = two ? (hr.y + hl.y) / 2 : hr.y, hz = two ? (hr.z + hl.z) / 2 + (g.userData.deep || .3) * .35 : hr.z;
      g.position.set(hx, hy - grip + (g.userData.lift || 0), hz); g.rotation.set(b.rx + (a && a.name === 'pour' ? .95 * k : 0), b.ry, 0);
      continue;
    }
    switch (a && a.name) {
      case 'pour': rx = .95 * k; dz = .12 * k; dy = .1 * k; break;
      case 'give': dz = .4 * k; dy = .12 * k; break;
      case 'eat': dy = .45 * k; dz = -.2 * k; rx = -.6 * k; break;
      case 'pick': dy = -.4 * s; dz = .1 * s; break;
      case 'push': dz = .1 * k; break;
    }
    if (g.userData.kind === 'stick') rx += Math.sin(now / 300) * .04; // 불 앞에서 살살 돌림
    g.position.set(b.x + dx, b.y + dy, b.z + dz); g.rotation.set(b.rx + rx, b.ry, 0);
  }
}
function turnChar(p, dt, spin) {
  const goal = p.sitting ? p.sitting.face : p.faceT ?? 0; let df = ((goal - (p.facing ?? goal)) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; // 가장 가까운 쪽으로 돎
  p.facing = (p.facing ?? goal) + df * Math.min(1, dt * 10); p.rig.root.rotation.y = p.facing + spin;
}
// 머리 위로 떠오르는 그림 글자 (🎵 💖 💤)
function fxEmoji(p, text, size = .55) {
  const s = canvasSprite(textCanvas(text, { bg: '', font: '64px sans-serif' }), size), h = CHAR_H[p.id] || 1;
  s.position.set(p.x + (Math.random() - .5) * .5, (p.sitting ? p.sitting.y : 0) + 2.2 * h, p.z); gd.scene.add(s);
  (gd.fx3 ||= []).push({ s, t0: performance.now(), dx: (Math.random() - .5) * .6 });
}
function peopleFx(now, dt) {
  gd.fx3 = (gd.fx3 || []).filter(f => {
    const u = (now - f.t0) / 1600; if (u >= 1) { gd.scene.remove(f.s); f.s.material.map.dispose(); f.s.material.dispose(); return false; }
    f.s.position.y += dt * .8; f.s.position.x += f.dx * dt; f.s.material.opacity = 1 - u * u; return true;
  });
}
