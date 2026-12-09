// 홈 화면 아래 30% 영역에서 가족 4명이 춤추며 왔다갔다 함 (장식용, 클릭은 그대로 통과)
// 그림체 두 가지: 'flat' 테두리 없는 플랫 일러스트 / 'sd' 대두 애니 캐릭터. 관리자가 관리 화면에서 고름 (서버 charStyle)
(() => {
  // 꾸미기: 관리 화면에서 각자 고른 look(프로필에 저장)이 기본 모습 위에 덮임
  const BASE = { hair: 'short', hairColor: '#4a2c17', top: 'tshirt', topColor: '#ffffff', bottom: 'shorts', bottomColor: '#495057', shoes: 'sneakers', shoeColor: '#ffffff', face: 'photo', hat: 'none', glasses: 'none', bag: 'none', bagColor: '#8d5524' };
  const FAMILY = [
    // h: 영역 높이 대비 키 (왕관 쓰고 점프할 여유를 남겨 1보다 작게). 기본 가방은 평일에만, 직접 고른 가방은 늘 듦
    { id: 'dad', h: .8, look: { hair: 'tuft', shoes: 'hightop', bag: 'briefcase' }, lookSd: { bag: 'briefcase' } },                                            // 아빠: 흰 반팔·반바지, 흰 농구화, 서류가방
    { id: 'mom', h: .76, look: { hair: 'long', top: 'dress', topColor: '#f783ac', shoes: 'flats', shoeColor: '#212529', bag: 'handbag', bagColor: '#e64980' }, lookSd: { hair: 'long', top: 'dress', topColor: '#f783ac', shoeColor: '#212529', bag: 'handbag', bagColor: '#e64980' } }, // 엄마: 원피스, 검정 플랫, 손가방
    { id: 'daughter1', h: .6, look: { hair: 'braid', top: 'dress', topColor: '#9775fa', bag: 'backpack', bagColor: '#ff6b6b' }, lookSd: { hair: 'braid', top: 'dress', topColor: '#9775fa', bag: 'backpack', bagColor: '#ff6b6b' } },   // 소은: 책가방, 한 갈래 땋은 머리
    { id: 'daughter2', h: .53, look: { hair: 'pigtails', top: 'dress', topColor: '#ffa94d', bag: 'backpack', bagColor: '#20c997' }, lookSd: { hair: 'pigtails', top: 'dress', topColor: '#ffa94d', bag: 'backpack', bagColor: '#20c997', expr: 'open' } }, // 가민: 양갈래 땋은 머리
  ];
  const BASE_SD = { hair: 'short', hairColor: '#4a2c17', eye: 'brown', eyeShape: 'round', expr: 'smile', top: 'tshirt', topColor: '#ffffff', bottom: 'shorts', bottomColor: '#495057', shoeColor: '#ffffff',
    face: 'photo', hat: 'none', glasses: 'none', bag: 'none', bagColor: '#8d5524', item: 'none' };
  const lookOf = (id, look) => { const f = FAMILY.find(x => x.id === id); return STYLE === 'sd' ? { ...BASE_SD, ...f.lookSd, ...look } : { ...BASE, ...f.look, ...look }; };
  const NS = 'http://www.w3.org/2000/svg', INK = '#2b2118', SKIN = '#F4C7A1'; // INK: 눈·입·안경 같은 선만, 나머지는 테두리 없이 면으로
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const sin = Math.sin, abs = Math.abs;
  let fireworksOn = false; // 움직임 줄이기 설정이면 아래에서 일찍 return 하므로 위에 둠

  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:30vh;pointer-events:none;overflow:visible;clip-path:inset(-300% 0 0 0);z-index:5'; // 키만큼 뛰어도 위는 안 잘리고, 화면 밖 양옆만 숨김
  document.body.append(stage);

  const make = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  };

  const mixHex = (hex, to, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + to * t).toString(16).padStart(2, '0')).join('');
  const paint = color => ({ fill: color, stroke: 'none' }); // 플랫: 단색 면, 테두리 없음
  // 땋은 머리: (x1,y1)에서 (x2,y2)까지 엇갈린 매듭 + 끝에 리본과 머리끝
  function braid(body, x1, y1, x2, y2, ribbon, HAIR) {
    const parent = make('g', {}, body), n = 5;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
      make('ellipse', { cx: x + (i % 2 ? 1 : -1) * .8, cy: y, rx: 2.8, ry: 3.3, fill: HAIR, stroke: mixHex(HAIR, 255, .18), 'stroke-width': .8 }, parent);
    }
    make('circle', { cx: x2, cy: y2 + 3.5, r: 2.2, fill: ribbon }, parent);
    make('path', { d: `M${x2 - 2},${y2 + 5} L${x2},${y2 + 10} L${x2 + 2},${y2 + 5} Z`, fill: HAIR }, parent);
    return parent;
  }

  // 정면을 보는 캐릭터. 좌표계: 가운데 x=0, 키 120 (머리 위 4 ~ 발 106, 위아래로 뛸 여유 포함)
  // 팔 = 위팔(16) + 아래팔(15), 다리 = 허벅지(21) + 정강이(21). 관절마다 g 를 겹쳐서 팔꿈치·무릎이 따로 굽혀짐
  // 그림체마다 뼈대 치수가 다름: 어깨·엉덩이 높이, 어깨·엉덩이 관절 간격(SX·LX), 위팔·아래팔, 머리 가운데 높이, 손잡을 때 팔 펴는 정도
  const RIGS = { flat: { SHOULDER: 32, HIP: 64, SX: 6, LX: 3, ARM1: 16, ARM2: 15, HEADY: 14, GAP: .7 },
                 sd: { SHOULDER: 73.3, HIP: 95.5, SX: 9.5, LX: 4.75, ARM1: 8.316, ARM2: 7.722, HEADY: 40.8, GAP: .95 } }; // sd 는 도안 좌표 × .594
  let STYLE, SHOULDER, HIP, SX, LX, ARM1, ARM2, HEADY, GAP;
  const setStyle = s => { STYLE = RIGS[s] ? s : 'sd'; ({ SHOULDER, HIP, SX, LX, ARM1, ARM2, HEADY, GAP } = RIGS[STYLE]); };
  setStyle((() => { try { return JSON.parse(localStorage.getItem('cache:load')).charStyle; } catch { return 'sd'; } })()); // 지난번 받은 그림체로 먼저 그림
  function limb(parent, upperLen, lowerLen, cloth, lowerCloth) {
    const upper = make('g', {}, parent);
    make('line', { x1: 0, y1: 0, x2: 0, y2: upperLen, stroke: SKIN }, upper);
    const lower = make('g', { transform: `translate(0 ${upperLen})` }, upper);
    make('line', { x1: 0, y1: 0, x2: 0, y2: lowerLen, stroke: SKIN }, lower);
    // 소매·바짓가랑이: 팔다리보다 굵은 둥근 선 (위팔·허벅지, 긴 옷은 아래까지 같이 움직임)
    // 위아래 옷이 이어지면 둘 다 관절 한가운데서 끝나게 해서 굽혀도 둥근 끝이 겹쳐 매끄럽게 이어짐
    const sleeve = (c, g, toJoint, fromJoint) => c && make('line', { x1: 0, y1: fromJoint ? 0 : Math.max(0, c.y + c.width / 2 - 1), x2: 0, y2: toJoint ? upperLen : c.y + c.height - c.width / 2, stroke: c.fill, 'stroke-width': c.width * .85 }, g);
    sleeve(cloth, upper, !!lowerCloth, false); sleeve(lowerCloth, lower, false, true);
    return { upper, lower, upperLen };
  }

  // 신발: 정강이 끝(y=21)에 붙어 다리와 같이 움직임. sneakers 운동화, hightop 농구화(발목까지), flats 플랫슈즈, heels 구두
  function shoe(parent, kind, color) {
    const g = make('g', { stroke: 'none' }, parent);
    if (kind === 'flats') {
      make('path', { d: 'M-5.5,24.5 Q-5.5,20.5 -1.5,20.5 L2,20.5 Q5.5,21 5.5,24.5 Z', fill: color }, g); // 굽 없는 납작한 신
      make('path', { d: 'M-1.5,21.5 Q0,22.8 1.5,21.5', fill: 'none', stroke: '#868e96', 'stroke-width': .9 }, g); // 앞코 리본
    } else if (kind === 'heels') {
      make('path', { d: 'M-5,22 Q0,18.5 5,22 L5.5,24.5 L-5.5,24.5 Z', fill: color }, g);
      make('rect', { x: -1, y: 24.5, width: 2, height: 2.5, fill: mixHex(color, 0, .4) }, g); // 굽
    } else if (kind === 'hightop') {
      make('path', { d: 'M-4.5,15 L4.5,15 L5.5,22 Q6.5,23 6.5,24.5 L-6.5,24.5 Q-6.5,23 -5.5,22 Z', fill: color }, g);
      make('rect', { x: -6.8, y: 24.5, width: 13.6, height: 2.2, rx: 1, fill: '#dee2e6' }, g); // 밑창
      make('path', { d: 'M-4,21 Q0,18.5 4,20', fill: 'none', stroke: '#adb5bd', 'stroke-width': 1.2 }, g); // 옆 줄무늬
      make('line', { x1: -3, y1: 16.5, x2: 3, y2: 16.5, stroke: '#adb5bd', 'stroke-width': 1 }, g); // 발목 테
    } else {
      make('path', { d: 'M-5.5,24 Q-6,20 -2,19.5 L3,19.5 Q6,20.5 6,24 Z', fill: color }, g);
      make('rect', { x: -6, y: 24, width: 12.5, height: 2, rx: 1, fill: '#74c0fc' }, g); // 밑창
      make('path', { d: 'M-2,21 L2,21 M-1.5,22.5 L2.5,22.5', stroke: '#74c0fc', 'stroke-width': 1 }, g); // 끈
    }
  }

  // 상의 몸통. 원피스·코트는 무릎 위까지 내려옴
  function torso(body, top, color) {
    const S = SHOULDER;
    const c = paint(color), tee = `M-8,${S - 4} L8,${S - 4} L9,${HIP - 6} L-9,${HIP - 6} Z`;
    const detail = (d, extra = {}) => make('path', { d, fill: 'none', stroke: mixHex(color, 0, .3), 'stroke-width': 1.2, ...extra }, body);
    if (top === 'dress') return make('path', { d: `M-6,${S - 5} L6,${S - 5} L8,${S + 8} L18,${HIP + 14} Q0,${HIP + 18} -18,${HIP + 14} L-8,${S + 8} Z`, ...c, 'stroke-width': 2.5 }, body);
    else if (top === 'tank') make('path', { d: `M-7,${S - 1} L-5,${S - 5} L-3,${S - 1} L3,${S - 1} L5,${S - 5} L7,${S - 1} L9,${HIP - 6} L-9,${HIP - 6} Z`, ...c, 'stroke-width': 2 }, body); // 나시: 가는 어깨끈
    else if (top === 'coat') {
      const coat = make('g', {}, body); // 단추·선까지 같이 흔들리게 묶음
      make('path', { d: `M-8,${S - 4} L8,${S - 4} L12,${HIP + 14} L-12,${HIP + 14} Z`, ...c, 'stroke-width': 2 }, coat);
      body = coat;
      detail(`M0,${S - 1} L0,${HIP + 14} M-5,${S - 4} L0,${S + 4} L5,${S - 4}`);
      for (const y of [S + 8, S + 18, S + 28]) make('circle', { cx: 2.5, cy: y, r: 1, fill: INK, 'stroke-width': 0 }, body);
      return coat;
    } else {
      make('path', { d: tee, ...(top === 'leather' ? { fill: color, stroke: mixHex(color, 0, .4) } : c), 'stroke-width': 2 }, body);
      if (top === 'shirt') { // 셔츠: 깃 + 단추
        make('path', { d: `M-5,${S - 4} L0,${S + 2} L5,${S - 4} L2,${S - 4} L0,${S - 1} L-2,${S - 4} Z`, fill: mixHex(color, 0, .12) }, body); // 깃
        for (const y of [S + 6, S + 14, S + 22]) make('circle', { cx: 0, cy: y, r: .9, fill: INK, 'stroke-width': 0 }, body);
      } else if (top === 'leather') { // 가죽자켓: 열린 앞섶 사이로 흰 티 + 옷깃 + 지퍼 + 반짝임
        make('path', { d: `M-3,${S - 4} L3,${S - 4} L3,${HIP - 6} L-3,${HIP - 6} Z`, fill: '#fff', 'stroke-width': 1 }, body);
        make('path', { d: `M-8,${S - 4} L-3,${S - 4} L-3,${S + 8} Z M8,${S - 4} L3,${S - 4} L3,${S + 8} Z`, fill: mixHex(color, 0, .3), 'stroke-width': 1 }, body);
        detail(`M-6,${S + 6} L-6,${S + 20}`, { stroke: '#fff', opacity: .5, 'stroke-width': 1.5 });
      } else if (top === 'hoodie') { // 후드티: 끈 두 줄 + 앞주머니
        detail(`M-2,${S - 3} L-2.5,${S + 6} M2,${S - 3} L2.5,${S + 6}`);
        make('path', { d: `M-6,${HIP - 16} L6,${HIP - 16} L8,${HIP - 7} L-8,${HIP - 7} Z`, fill: mixHex(color, 0, .12) }, body); // 앞주머니
      }
    }
  }
  // 소매: [위팔, 아래팔]. 반팔·원피스·나시는 위팔만 짧게(또는 없음), 나머지는 손목까지
  function sleeves(top, color) {
    if (top === 'dress' || top === 'tank') return [null, null];
    if (top === 'tshirt') return [{ x: -4.5, y: -3, width: 9, height: 11, fill: color }, null];
    return [{ x: -4.5, y: -3, width: 9, height: 19, fill: color }, { x: -4, y: -1, width: 8, height: 13, fill: color }];
  }

  function figureFlat(fam, look, parent) {
    const L = lookOf(fam.id, look), HAIR = L.hairColor, dress = L.top === 'dress';
    // 흔들리는 것들: 치마·원피스·코트·긴 머리·땋은 머리가 몸 움직임보다 한 박자 늦게 살랑 (pose 에서 돌림)
    const sways = [], sway = (el, x, y, k) => el && sways.push({ el, x, y, k, ph: rand(0, 6) });
    const svg = make('svg', { viewBox: '-30 0 60 120' });
    svg.style.cssText = `position:absolute;left:0;bottom:0;height:${fam.h * 100}%;aspect-ratio:1/2;overflow:visible;visibility:hidden`;
    const body = make('g', { stroke: 'none', 'stroke-width': 5.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, svg);
    // 슈퍼맨 망토: 날 때만 보이고 펄럭임 (몸 맨 뒤)
    const cape = make('path', { d: `M-7,${SHOULDER - 4} L7,${SHOULDER - 4} L15,${HIP + 16} Q7,${HIP + 11} 0,${HIP + 17} Q-7,${HIP + 11} -15,${HIP + 16} Z`, ...paint('#fa5252'), 'stroke-width': 2, display: 'none' }, body);
    const pants = !dress && L.bottom === 'pants';
    // 반바지는 무릎까지(허벅지 길이 21), 긴바지는 정강이까지
    const thigh = !dress && L.bottom !== 'skirt' && { x: pants ? -4.5 : -5, y: -2, width: pants ? 9 : 10, height: pants ? 23 : 20, fill: L.bottomColor };
    const shin = pants && { x: -4, y: -1, width: 8, height: 19, fill: L.bottomColor };
    const legL = limb(body, 21, 21, thigh, shin), legR = limb(body, 21, 21, thigh, shin);
    for (const leg of [legL, legR]) shoe(leg.lower, L.shoes, L.shoeColor);
    const bags = []; // 가방 그림들 (보이기·숨기기를 한 번에)
    // 책가방: 몸 뒤에 있어서 양옆만 보이고, 어깨끈은 옷 위로
    if (L.bag === 'backpack') bags.push(make('rect', { x: -12, y: SHOULDER - 3, width: 24, height: 28, rx: 5, ...paint(L.bagColor), 'stroke-width': 2, display: 'none' }, body));
    // 후드: 목 뒤로 늘어진 모자 (몸 뒤)
    if (L.top === 'hoodie') make('path', { d: `M-11,${SHOULDER - 8} Q-13,${SHOULDER + 2} 0,${SHOULDER + 3} Q13,${SHOULDER + 2} 11,${SHOULDER - 8} Z`, ...paint(L.topColor), 'stroke-width': 2 }, body);
    // 긴 머리·파마 뒷부분은 몸 뒤로
    if (L.hair === 'long') sway(make('path', { d: 'M-12,10 Q-15,30 -12,44 Q0,47 12,44 Q15,30 12,10 Q0,-1 -12,10 Z', fill: HAIR }, body), 0, 12, .7);
    make('line', { x1: 0, y1: 24, x2: 0, y2: HIP, stroke: SKIN }, body); // 몸통
    if (!dress) {
      if (L.bottom === 'skirt') sway(make('path', { d: `M-9,${HIP - 8} L9,${HIP - 8} L16,${HIP + 12} Q0,${HIP + 16} -16,${HIP + 12} Z`, ...paint(L.bottomColor), 'stroke-width': 2 }, body), 0, HIP - 8, .8); // 치마
      else make('rect', { x: -9, y: HIP - 8, width: 18, height: 10, ...paint(L.bottomColor), 'stroke-width': 2, rx: 2 }, body); // 바지 허리
    }
    sway(torso(body, L.top, L.topColor), 0, SHOULDER - 4, .45); // 원피스·코트
    if (L.bag === 'backpack') bags.push(make('path', { d: `M-5,${SHOULDER - 4} L-7,${SHOULDER + 14} M5,${SHOULDER - 4} L7,${SHOULDER + 14}`, stroke: mixHex(L.bagColor, 0, .3), 'stroke-width': 3, display: 'none' }, body));
    if (L.bag === 'shoulder') { // 어깨끈가방: 왼쪽 어깨에서 오른쪽 허리로 가로지르는 끈 + 작은 가방
      const g = make('g', { display: 'none', 'stroke-width': 1.5, stroke: mixHex(L.bagColor, 0, .45) }, body);
      make('path', { d: `M-6,${SHOULDER - 4} L9,${HIP - 6}`, stroke: mixHex(L.bagColor, 0, .45), 'stroke-width': 2.2 }, g);
      make('rect', { x: 5, y: HIP - 8, width: 11, height: 9, rx: 2, ...paint(L.bagColor) }, g);
      make('path', { d: `M5,${HIP - 5} L16,${HIP - 5}`, 'stroke-width': 1.2 }, g);
      bags.push(g);
    }
    // 한 갈래: 왼쪽 어깨 앞으로 / 양갈래: 양쪽 귀 옆으로
    if (L.hair === 'braid') sway(braid(body, -9, 22, -11, 42, '#ffd43b', HAIR), -9, 22, 1.2);
    if (L.hair === 'pigtails') { sway(braid(body, -12, 15, -17, 31, '#ff6b6b', HAIR), -12, 15, 1.4); sway(braid(body, 12, 15, 17, 31, '#ff6b6b', HAIR), 12, 15, 1.4); }
    const [sleeve, cuff] = sleeves(L.top, L.topColor);
    const armL = limb(body, 16, 15, sleeve, cuff), armR = limb(body, 16, 15, sleeve, cuff);
    // 손에 든 가방: 오른손 끝에 매달려 팔을 어떻게 움직여도 아래로 늘어짐 (pose 에서 회전을 되돌림)
    let handBag = null;
    if (L.bag === 'briefcase') {
      handBag = make('g', { display: 'none', 'stroke-width': 2, stroke: mixHex(L.bagColor, 0, .45) }, armR.lower);
      make('path', { d: 'M-3,2 L-3,-1 L3,-1 L3,2', fill: 'none' }, handBag); // 손잡이
      make('rect', { x: -9, y: 2, width: 18, height: 13, rx: 2, fill: L.bagColor, stroke: 'none' }, handBag);
      make('line', { x1: -9, y1: 7, x2: 9, y2: 7 }, handBag);
    } else if (L.bag === 'handbag') {
      handBag = make('g', { display: 'none', 'stroke-width': 2, stroke: mixHex(L.bagColor, 0, .45) }, armR.lower);
      make('path', { d: 'M-4,4 Q0,-3 4,4', fill: 'none' }, handBag); // 손잡이
      make('path', { d: 'M-7,4 L7,4 L9,14 L-9,14 Z', fill: L.bagColor, stroke: 'none' }, handBag);
    }
    if (handBag) bags.push(handBag);
    // 머리: 프로필 사진이 있으면 얼굴 가면처럼 둥글게 씌움
    const clipId = `face-${fam.id}`;
    make('circle', { cx: 0, cy: 14, r: 11 }, make('clipPath', { id: clipId }, make('defs', {}, svg)));
    make('circle', { cx: 0, cy: 14, r: 11, fill: SKIN, stroke: 'none' }, body); // 살색 얼굴
    // 사진이 없을 때 그리는 얼굴: 반짝이는 동그란 눈, 발그레한 볼, 웃는 입 (사진을 올리면 통째로 숨김)
    const smile = make('g', {}, body);
    for (const x of [-4, 4]) {
      make('circle', { cx: x, cy: 12.8, r: 1.35, fill: INK }, smile); // 점 눈
    }
    make('path', { d: 'M-2.4,17 Q0,19 2.4,17', stroke: INK, 'stroke-width': 1.3 }, smile);
    const face = make('image', { x: -11, y: 3, width: 22, height: 22, 'clip-path': `url(#${clipId})`, preserveAspectRatio: 'xMidYMid slice', display: 'none' }, body);
    // 안경: 사진 얼굴 위에도 씀
    if (L.glasses !== 'none') {
      const g = make('g', { stroke: INK, 'stroke-width': 1.2, fill: L.glasses === 'sun' ? '#212529' : 'none' }, body);
      for (const x of [-4.5, 4.5]) make('circle', { cx: x, cy: 12.5, r: 3.3 }, g);
      make('path', { d: 'M-1.2,12 Q0,11 1.2,12', fill: 'none' }, g);
    }
    // 머리카락 한·두·세 가닥 (pose 에서 흔들흔들)
    const strands = L.hat !== 'helmet' && { tuft: [0], two: [-12, 12], three: [-22, 0, 22] }[L.hair];
    const tuft = strands && make('g', {}, body);
    if (strands) for (const a of strands) make('path', { d: 'M0,3.5 Q-3,-4 1,-8 Q4.5,-11 2,-14.5', stroke: HAIR, 'stroke-width': 2.2, fill: 'none', transform: `rotate(${a} 0 3.5)` }, tuft);
    if (L.hair === 'perm') { // 파마: 머리 둘레에 꼬불꼬불 동그라미
      for (let a = -200; a <= 20; a += 20) { const r = a * Math.PI / 180; make('circle', { cx: 12 * Math.cos(r), cy: 13 + 12 * Math.sin(r), r: 3.6, fill: HAIR }, body); }
    } else if (L.hair === 'part') { // 가르마: 왼쪽에서 갈라 오른쪽으로 넘긴 앞머리
      make('path', { d: 'M-12,15 Q-13,1 -4,1.8 Q-7,6 -12,15 Z M-3,1.6 Q13,1 12,15 Q7,5 -3,1.6 Z', fill: HAIR }, body);
    } else if (['short', 'long', 'braid', 'pigtails'].includes(L.hair)) { // 앞머리: 이마를 덮는 머리 윗부분
      make('path', { d: 'M-12,15 Q-13,1 0,1.5 Q13,1 12,15 Q8,7 0,8 Q-8,7 -12,15 Z', fill: HAIR }, body);
    }
    // 모자: 야구모자 / 머리 리본
    if (L.hat === 'cap') {
      make('path', { d: 'M-11,9 Q-11,-1 0,-1 Q11,-1 11,9 Z', ...paint('#339af0'), 'stroke-width': 1.5 }, body);
      make('path', { d: 'M-13,9 Q0,13 13,9 Q0,6.5 -13,9 Z', fill: '#1971c2', 'stroke-width': 1.5 }, body); // 챙
    } else if (L.hat === 'helmet') { // 오토바이 탈 때: 흰 풀페이스 헬멧 (얼굴은 짙은 바이저 너머)
      make('path', { d: 'M-15,13 C-15,-5 15,-5 15,13 C15,24 9,27 0,27 C-9,27 -15,24 -15,13 Z', fill: '#ffffff', stroke: '#495057', 'stroke-width': 1.3 }, body);
      make('path', { d: 'M-12,9 Q0,6 12,9 L11,17 Q0,19 -11,17 Z', fill: '#343a40', stroke: 'none' }, body);
      make('path', { d: 'M-8,10 Q-3,8.5 1,9', fill: 'none', stroke: '#ffffff', 'stroke-width': 1.2, opacity: .7 }, body);
    } else if (L.hat === 'bow') {
      make('path', { d: 'M7,2 L1,-2 L1,6 Z M7,2 L13,-2 L13,6 Z', fill: '#ff6b6b', 'stroke-width': 1.3 }, body);
      make('circle', { cx: 7, cy: 2, r: 1.8, fill: '#c92a2a', 'stroke-width': 1 }, body);
    }
    // 생일 왕관
    const crown = make('path', { d: 'M-9,4 L-10,-8 L-5,-2 L0,-11 L5,-2 L10,-8 L9,4 Z', fill: '#FFD43B', 'stroke-width': 2, display: 'none' }, body);
    const hit = make('rect', { x: -16, y: 0, width: 32, height: 108, fill: 'transparent' }, svg);
    hit.style.cssText = 'pointer-events:none;cursor:pointer';
    parent.append(svg);
    return { svg, hit, lookKey: JSON.stringify(look || {}), style: 'flat', tuft, cape, body, armL, armR, legL, legR, h: fam.h, id: fam.id, fam, sways, bags, handBag, face, smile, crown };
  }

  // ===== 대두(SD) 그림체: 머리가 키의 60%, 짧은 팔다리, 진한 갈색 테두리 =====
  // 도안 좌표(너비 200, 가운데 x=100, 정수리 16 ~ 발 196)로 그려서 DT 로 캐릭터 좌표(키 120)에 맞춤
  const K = .594, DT = `translate(0 4) scale(${K}) translate(-100 -16)`, SK = `scale(${K})`;
  const SD_INK = '#3d2b1f', SD_SKIN = '#ffe4cf';
  const EYES = { brown: '#6b4226', taupe: '#7d6b5d', blue: '#3b7dd8', orange: '#d9480f', pink: '#e64980', purple: '#7048e8', green: '#2f9e44', black: '#343a40' };
  const CLUMPS = 'L150,100 Q151,80 146,72 Q140,70 136,86 Q132,70 124,66 Q116,68 112,84 Q108,66 100,64 Q92,66 88,84 Q84,68 76,66 Q68,70 64,86 Q60,70 54,72 Q49,80 50,100 Z'; // 뾰족한 앞머리 다발
  const SO = (fill, w = 3) => ({ fill, stroke: SD_INK, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  const sdFat = (p, d, color, w) => { // 테두리 있는 굵은 선
    make('path', { d, fill: 'none', stroke: SD_INK, 'stroke-width': w + 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, p);
    make('path', { d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, p);
  };
  const sdThin = (p, d, w = 1.8) => make('path', { d, fill: 'none', stroke: SD_INK, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, p);
  const flip = d => d.replace(/(-?\d+\.?\d*),/g, (m, x) => (200 - x) + ','); // 도안 좌표에서 좌우 뒤집기
  // 팔다리 (길이·굵기는 도안 단위). 관절 g 는 캐릭터 좌표, 그 안의 그림만 SK 로 줄임
  function sdLimb(parent, l1, l2, w, cloth1, cloth2) {
    const line = (g, len, color, width) => make('line', { x1: 0, y1: 0, x2: 0, y2: len, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g);
    const cloth = (g, c) => c && sdFat(g, `M0,${c.from || 0} L0,${c.to}`, c.color, c.w);
    const upper = make('g', {}, parent);
    line(make('g', { transform: SK }, upper), l1, SD_INK, w + 5);
    const lower = make('g', { transform: `translate(0 ${l1 * K})` }, upper), end = make('g', { transform: SK }, lower);
    line(end, l2, SD_INK, w + 5); line(end, l2, SD_SKIN, w); cloth(end, cloth2);
    const top = make('g', { transform: SK }, upper); // 위팔 살색을 아래팔 테두리 위에 덮어 팔꿈치에 금이 안 보이게
    line(top, l1, SD_SKIN, w); cloth(top, cloth1);
    return { upper, lower, upperLen: l1 * K, end };
  }

  function figureSd(fam, look, parent) {
    const L = lookOf(fam.id, look), H = L.hairColor, c = L.topColor, B = L.bottomColor, top = L.top;
    const sways = [], sway = (el, x, y, k) => el && sways.push({ el, x, y, k, ph: rand(0, 6) });
    const svg = make('svg', { viewBox: '-30 0 60 120' });
    svg.style.cssText = `position:absolute;left:0;bottom:0;height:${fam.h * 100}%;aspect-ratio:1/2;overflow:visible;visibility:hidden`;
    const body = make('g', {}, svg), D = () => make('g', { transform: DT }, body);
    const long = top === 'dress' || top === 'frill', dark = mixHex(c, 0, .45);
    // 슈퍼맨 망토: 날 때만 (몸 맨 뒤)
    const cape = make('g', { display: 'none' }, body);
    make('path', { d: 'M84,126 L116,126 L136,188 Q118,180 100,190 Q82,180 64,188 Z', ...SO('#fa5252'), transform: DT }, cape);
    // 뒷머리
    let g = D();
    const hp = (d, p = g) => make('path', { d, ...SO(H) }, p), dome = () => make('ellipse', { cx: 100, cy: 72, rx: 57, ry: 55, ...SO(H) }, g);
    switch (L.hair) {
      case 'bob': hp('M42,78 C38,14 162,14 158,78 L162,132 Q152,142 140,132 L60,132 Q48,142 38,132 Z'); break;
      case 'braid': hp('M44,76 C40,14 160,14 156,76 L158,126 Q100,138 42,126 Z'); break;
      case 'long': sway(hp('M44,76 C40,14 160,14 156,76 L164,176 Q150,184 138,172 L134,140 L66,140 L62,172 Q50,184 36,176 Z'), 100, 60, .4); break;
      case 'hime': sway(hp('M44,76 C40,14 160,14 156,76 L160,182 L40,182 Z'), 100, 60, .3); break;
      case 'wavy': sway(hp('M44,76 C40,14 160,14 156,76 C172,108 150,130 168,158 C172,176 152,188 140,174 L134,140 L66,140 L60,174 C48,188 28,176 32,158 C50,130 28,108 44,76 Z'), 100, 60, .4); break;
      case 'buns': for (const x of [50, 150]) { make('circle', { cx: x, cy: 34, r: 21, ...SO(H) }, g); sdThin(g, `M${x - 8},30 Q${x},22 ${x + 8},32`, 1.6); } dome(); break;
      case 'twintail': case 'pigtails': {
        const low = L.hair === 'pigtails';
        for (const f of [d => d, flip]) {
          const t = make('g', {}, g), [x] = f(`${low ? 58 : 60},`).split(','), y = low ? 102 : 54;
          hp(f(low ? 'M56,96 C22,104 18,152 32,174 C40,150 48,128 64,110 Z' : 'M58,48 C6,36 -8,130 22,178 C34,140 42,100 68,70 Z'), t);
          sway(t, +x, y, 1.3);
        }
        dome();
        for (const f of [d => d, flip]) { const [x] = f(`${low ? 58 : 60},`).split(','); make('circle', { cx: +x, cy: low ? 102 : 54, r: 6.5, ...SO(low ? '#ffd43b' : '#ff6b6b', 2.5) }, g); }
        break;
      }
      case 'buzz': break; // 군인 머리: 뒷머리 없이 두피에 딱 붙음 (앞머리 쪽에서 그림)
      default: dome();
    }
    const bags = [];
    if (L.bag === 'backpack') bags.push(make('rect', { x: 76, y: 128, width: 48, height: 38, rx: 10, ...SO(L.bagColor), display: 'none' }, D()));
    if (top === 'cape') sway(make('path', { d: 'M82,124 L118,124 L136,184 Q100,190 64,184 Z', ...SO(dark) }, D()), 100, 124, .6); // 마법사 망토
    // 다리·신발 (아주 짧게). 반바지·긴바지는 다리에 붙어 같이 움직임
    const pants = !long && L.bottom === 'pants', shorts = !long && L.bottom === 'shorts';
    const thigh = (pants || shorts) && { from: -2, to: pants ? 8.5 : 6, w: 13, color: B }, shin = pants && { from: -1, to: 6, w: 12, color: B };
    const legL = sdLimb(body, 8.5, 8.5, 10, thigh, shin), legR = sdLimb(body, 8.5, 8.5, 10, thigh, shin);
    for (const leg of [legL, legR]) make('ellipse', { cx: 0, cy: 12.5, rx: 10.5, ry: 6.5, ...SO(L.shoeColor, 2.6) }, leg.end);
    // 하의 → 상의
    g = D();
    const tee = color => make('path', { d: 'M83,124 Q100,121 117,124 L121,168 L79,168 Z', ...SO(color) }, g);
    const neck = () => sdThin(g, 'M93,123 Q100,128 107,123', 2);
    if (L.bottom === 'skirt' && !long) {
      const s = make('g', {}, g);
      make('path', { d: 'M79,158 L121,158 L132,182 Q100,188 68,182 Z', ...SO(B) }, s);
      for (const x of [-14, -5, 5, 14]) sdThin(s, `M${100 + x * .6},160 L${100 + x},184`, 1.4);
      sway(s, 100, 158, .8);
    } else if (!long) make('path', { d: 'M78,160 L122,160 L122,172 L78,172 Z', ...SO(B) }, g); // 바지 허리
    switch (top) {
      case 'dress': case 'frill': {
        const s = make('g', {}, g);
        if (top === 'frill') for (let x = -26; x <= 26; x += 8.6) make('circle', { cx: 100 + x, cy: 183 + 2 * (1 - (x / 30) ** 2), r: 5, ...SO('#fff', 2) }, s);
        make('path', { d: 'M84,124 Q100,121 116,124 L118,140 L130,180 Q100,187 70,180 L82,140 Z', ...SO(c) }, s);
        if (top === 'frill') { make('path', { d: 'M90,123 L100,133 L110,123 Q100,120 90,123 Z', ...SO('#fff', 2) }, s); make('circle', { cx: 100, cy: 146, r: 5, ...SO('#ffd43b', 2) }, s); make('circle', { cx: 100, cy: 146, r: 2, fill: '#e64980' }, s); }
        else sdThin(s, 'M91,122 Q100,130 109,122', 2);
        sway(s, 100, 124, .45);
        break;
      }
      case 'tank': make('path', { d: 'M86,126 L114,126 L118,162 L82,162 Z', ...SO(c) }, g); for (const x of [-11, 11]) sdThin(g, `M${100 + x},126 L${100 + x * 1.05},120`, 3); break;
      case 'suspenders': tee(c); neck(); for (const s of [-1, 1]) { sdFat(g, `M${100 + s * 9},125 L${100 + s * 10},162`, B, 3.5); make('circle', { cx: 100 + s * 10, cy: 158, r: 2, fill: '#ffd43b', stroke: SD_INK, 'stroke-width': 1 }, g); } break;
      case 'overalls': tee(c); neck();
        make('path', { d: 'M86,138 L114,138 L116,164 L84,164 Z', ...SO(B) }, g);
        for (const s of [-1, 1]) { sdFat(g, `M${100 + s * 13},125 L${100 + s * 12},140`, B, 3.5); make('circle', { cx: 100 + s * 11, cy: 142, r: 2.2, fill: SD_INK }, g); }
        make('rect', { x: 92, y: 145, width: 16, height: 10, rx: 2, ...SO(mixHex(B, 255, .2), 2) }, g); break;
      case 'sailor': tee(c); make('path', { d: 'M86,123 L100,142 L114,123 L119,131 L100,150 L81,131 Z', ...SO(c, 2.4) }, g); sdThin(g, 'M84,127 L100,146 L116,127', 1.6);
        make('path', { d: 'M93,141 L107,141 L100,152 Z M100,141 L92,158 M100,141 L108,158', ...SO('#fa5252', 2.2) }, g); break;
      case 'jacket': tee('#fff'); make('path', { d: 'M83,124 L94,123 L93,168 L79,168 Z M117,124 L106,123 L107,168 L121,168 Z', ...SO(c) }, g); break;
      case 'cape': tee(c); make('path', { d: 'M80,124 Q100,140 120,124 L124,134 Q100,150 76,134 Z', ...SO(dark) }, g); make('circle', { cx: 100, cy: 139, r: 3, ...SO('#ffd43b', 1.6) }, g); break;
      case 'coat': {
        const s = make('g', {}, g);
        make('path', { d: 'M83,124 Q100,121 117,124 L128,180 L72,180 Z', ...SO(c) }, s);
        make('path', { d: 'M93,123 L107,123 L106,166 L94,166 Z', ...SO('#fff', 2) }, s);
        make('path', { d: 'M98,126 L102,126 L103,148 L100,152 L97,148 Z', ...SO('#495057', 1.6) }, s);
        make('path', { d: 'M83,124 L93,123 L90,140 Z M117,124 L107,123 L110,140 Z', ...SO(mixHex(c, 0, .2), 2) }, s);
        sway(s, 100, 124, .35);
        break;
      }
      default: tee(c); neck();
    }
    if (L.bag === 'backpack') { const s = make('g', { display: 'none' }, g); for (const x of [-11, 11]) sdFat(s, `M${100 + x},125 L${100 + x * 1.1},152`, mixHex(L.bagColor, 0, .2), 3.5); bags.push(s); }
    if (L.bag === 'shoulder') {
      const s = make('g', { display: 'none' }, g);
      sdFat(s, 'M85,125 L116,158', mixHex(L.bagColor, 0, .3), 3);
      make('rect', { x: 108, y: 152, width: 20, height: 15, rx: 3, ...SO(L.bagColor, 2.4) }, s);
      bags.push(s);
    }

    // 머리. 프로필 사진을 쓰면 그린 얼굴·앞머리 대신 동그란 사진
    const head = D(), smile = make('g', {}, head);
    make('path', { d: 'M50,74 C50,30 150,30 150,74 C150,112 128,128 100,128 C72,128 50,112 50,74 Z', ...SO(SD_SKIN) }, smile);
    for (const s of [-1, 1]) {
      const cx = 100 + s * 26, cy = 99;
      make('ellipse', { cx: 100 + s * 36, cy: 114, rx: 9, ry: 5, fill: '#ff8fa3', opacity: .5 }, smile); // 볼터치
      for (let i = -1; i <= 1; i++) make('path', { d: `M${100 + s * 36 + i * 4 - 1},116 l2,-4`, stroke: '#e8667f', 'stroke-width': 1.3, 'stroke-linecap': 'round' }, smile);
      if (L.expr === 'wink' && s > 0) { sdThin(smile, `M${cx - 8},${cy - 5} L${cx + 4},${cy} L${cx - 8},${cy + 5}`, 3.4); continue; }
      if (L.expr === 'happy') { sdThin(smile, `M${cx - 9},${cy + 3} Q${cx},${cy - 10} ${cx + 9},${cy + 3}`, 3.4); continue; } // 눈웃음 ^^
      if (L.expr === 'sleep') { sdThin(smile, `M${cx - 9},${cy + 1} Q${cx},${cy + 7} ${cx + 9},${cy + 1}`, 3.4); continue; } // 감은 눈
      if (L.expr === 'heart') { make('path', { d: `M${cx},${cy + 10} C${cx - 16},${cy} ${cx - 10},${cy - 13} ${cx},${cy - 5} C${cx + 10},${cy - 13} ${cx + 16},${cy} ${cx},${cy + 10} Z`, ...SO('#ff4d6d', 2.2) }, smile); continue; }
      const shape = L.eyeShape;
      if (shape === 'dot') { make('ellipse', { cx, cy: cy + 2, rx: 5, ry: 6.5, fill: '#1d130c' }, smile); make('circle', { cx: cx + 1.8, cy: cy - .5, r: 1.8, fill: '#fff' }, smile); continue; }
      if (shape === 'line') { sdThin(smile, `M${cx - 9},${cy + 2} Q${cx},${cy - 1} ${cx + 9},${cy + 2}`, 3.4); continue; } // 실눈
      // 크기·기울기는 눈 전체를 묶어 변형 (처진 눈은 바깥 끝이 아래로)
      const [k, tilt] = { big: [1.25, 0], small: [.75, 0], droopy: [1, 12], up: [1, -12] }[shape] || [1, 0];
      const e = make('g', { transform: `translate(${cx} ${cy}) rotate(${s * tilt}) scale(${k}) translate(${-cx} ${-cy})` }, smile);
      make('ellipse', { cx, cy, rx: 9, ry: 10.5, fill: '#fff' }, e);
      make('ellipse', { cx, cy: cy + 1, rx: 7.8, ry: 9.5, fill: EYES[L.eye] || EYES.brown }, e);
      make('ellipse', { cx, cy: cy - 3.5, rx: 7.2, ry: 5, fill: '#000', opacity: .35 }, e); // 눈동자 위쪽 그늘
      make('ellipse', { cx, cy: cy + .5, rx: shape === 'cat' ? 1.5 : 3.6, ry: shape === 'cat' ? 7.5 : 4.8, fill: '#1d130c' }, e); // 고양이 눈은 세로 동공
      make('ellipse', { cx, cy: cy + 6, rx: 4.5, ry: 2.2, fill: '#fff', opacity: .35 }, e);
      if (shape === 'sparkle') make('path', { d: `M${cx + 3},${cy - 9} Q${cx + 3.6},${cy - 4.6} ${cx + 8},${cy - 4} Q${cx + 3.6},${cy - 3.4} ${cx + 3},${cy + 1} Q${cx + 2.4},${cy - 3.4} ${cx - 2},${cy - 4} Q${cx + 2.4},${cy - 4.6} ${cx + 3},${cy - 9} Z`, fill: '#fff' }, e); // 별 반짝이
      else make('circle', { cx: cx + 3, cy: cy - 4, r: 3, fill: '#fff' }, e);
      make('circle', { cx: cx - 3, cy: cy + 4, r: 1.4, fill: '#fff' }, e);
      sdThin(e, `M${cx - 10},${cy - 6} Q${cx},${cy - 14} ${cx + 10},${cy - 6} l${s * 2.5},-2.5`, 3.6); // 속눈썹
      sdThin(e, `M${cx - 4},${cy + 11.5} Q${cx},${cy + 12.5} ${cx + 4},${cy + 11.5}`, 1.2);
      if (shape === 'half') { // 반쯤 감은 눈: 위 눈꺼풀이 눈 윗부분을 덮음
        make('path', { d: `M${cx - 13},${cy - 16} L${cx + 13},${cy - 16} L${cx + 13},${cy - 1} Q${cx},${cy + 1} ${cx - 13},${cy - 1} Z`, fill: SD_SKIN }, e);
        sdThin(e, `M${cx - 10},${cy - 1} Q${cx},${cy + 1} ${cx + 10},${cy - 1} l${s * 2.5},-1.5`, 3.6);
      }
    }
    if (L.expr === 'sad') { // 눈물 한 방울
      make('path', { d: 'M136,108 Q132,116 136,119 Q140,116 136,108 Z', fill: '#74c0fc', stroke: '#339af0', 'stroke-width': 1 }, smile);
    }
    const mouth = { open: ['M94,113 Q100,124 106,113 Z', '#e03131'], happy: ['M94,113 Q100,124 106,113 Z', '#e03131'], heart: ['M94,113 Q100,124 106,113 Z', '#e03131'],
      cat: ['M93,113 Q96.5,118 100,113 Q103.5,118 107,113', 'none'], wow: ['M100,111 C95,111 95,121 100,121 C105,121 105,111 100,111 Z', '#c92a2a'],
      sad: ['M95,117 Q100,112 105,117', 'none'], sleep: ['M97,115 L103,115', 'none'], tongue: ['M94,113 Q100,117 106,113', 'none'] }[L.expr] || ['M95,113 Q100,118 105,113', 'none'];
    if (L.expr === 'tongue') make('path', { d: 'M97,114 L97,119 Q100,123 103,119 L103,114 Z', ...SO('#ff8787', 1.8) }, smile); // 메롱
    make('path', { d: mouth[0], ...SO(mouth[1], 2.2) }, smile);
    if (L.expr === 'sleep') for (const [x, y, k] of [[150, 60, 1], [160, 48, .75]]) sdThin(smile, `M${x},${y} l${8 * k},0 l${-8 * k},${8 * k} l${8 * k},0`, 2); // Zz
    hp({ hime: 'M44,106 C38,10 162,10 156,106 L148,106 L148,80 Q100,84 52,80 L52,106 Z',
         buzz: 'M47,80 C45,24 155,24 153,80 L147,80 Q146,66 138,64 Q100,58 62,64 Q54,66 53,80 Z',
         spiky: 'M44,100 L34,58 L18,42 L44,40 L38,14 L66,26 L76,-2 L94,20 L112,-4 L120,22 L146,8 L144,36 L174,36 L160,60 L156,100 ' + CLUMPS }[L.hair] || 'M44,100 C38,10 162,10 156,100 ' + CLUMPS, smile);
    if (L.hair === 'hime') for (const f of [d => d, flip]) hp(f('M44,100 L42,142 L58,142 L58,96 Z'), smile); // 옆머리
    if (L.hair === 'side') for (const f of [d => d, flip]) hp(f('M46,90 C40,110 42,130 50,144 C56,130 58,110 58,92 Z'), smile);
    if (L.hair === 'buzz') for (const [x, y] of [[72, 50], [86, 44], [100, 42], [114, 44], [128, 50], [79, 56], [93, 51], [107, 51], [121, 56]]) make('circle', { cx: x, cy: y, r: 1.3, fill: mixHex(H, 0, .35) }, smile); // 짧게 깎은 결
    else if (L.hair !== 'spiky') {
      for (const d of ['M100,26 Q96,46 100,62', 'M76,32 Q68,50 76,64', 'M124,32 Q132,50 124,64']) sdThin(smile, d, 1.4); // 머리결
      for (const d of ['M62,46 Q70,34 82,30', 'M90,26 Q100,24 110,26', 'M118,30 Q130,34 138,46']) make('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: .45 }, smile); // 윤기
    }
    const clipId = `face-${fam.id}`;
    make('circle', { cx: 100, cy: 82, r: 47 }, make('clipPath', { id: clipId }, make('defs', {}, svg)));
    const face = make('image', { x: 53, y: 35, width: 94, height: 94, 'clip-path': `url(#${clipId})`, preserveAspectRatio: 'xMidYMid slice', display: 'none' }, head);
    if (L.glasses !== 'none') {
      for (const s of [-1, 1]) make('circle', { cx: 100 + s * 26, cy: 99, r: 14, fill: L.glasses === 'sun' ? '#212529' : '#fff', 'fill-opacity': L.glasses === 'sun' ? .9 : .25, stroke: SD_INK, 'stroke-width': 3 }, head);
      sdThin(head, 'M88,97 Q100,91 112,97', 3);
    }
    const hat = {
      ribbon: () => { make('path', { d: 'M100,22 L70,6 L72,38 Z M100,22 L130,6 L128,38 Z', ...SO('#ff6b6b') }, head); make('circle', { cx: 100, cy: 22, r: 7, ...SO('#e03131') }, head); },
      straw: () => { make('ellipse', { cx: 100, cy: 30, rx: 64, ry: 11, ...SO('#f3dba8') }, head); make('path', { d: 'M66,30 C66,-6 134,-6 134,30 Z', ...SO('#f3dba8') }, head); make('path', { d: 'M66,22 Q100,30 134,22 L134,30 Q100,36 66,30 Z', ...SO('#f06595', 2.2) }, head); },
      headband: () => sdFat(head, 'M48,66 Q100,46 152,66', '#fa5252', 9),
      witch: () => { make('ellipse', { cx: 100, cy: 28, rx: 64, ry: 11, ...SO('#3b5bdb') }, head); make('path', { d: 'M66,26 L106,-34 L134,26 Z', ...SO('#3b5bdb') }, head); make('path', { d: 'M68,18 L132,18 L134,26 L66,26 Z', ...SO('#ffd43b', 2.2) }, head); for (const [x, y] of [[96, 2], [112, -10]]) make('circle', { cx: x, cy: y, r: 2, fill: '#ffd43b' }, head); },
      helmet: () => { // 풀페이스: 머리·턱까지 감싸고, 눈 자리는 짙은 바이저
        make('path', { d: 'M38,84 C38,-18 162,-18 162,84 C162,130 138,146 100,146 C62,146 38,130 38,84 Z', ...SO('#ffffff') }, head);
        make('path', { d: 'M50,70 Q100,56 150,70 L146,108 Q100,120 54,108 Z', ...SO('#343a40', 2.6) }, head);
        sdThin(head, 'M62,76 Q80,68 100,67', 3).setAttribute('stroke', '#ffffff99');
        for (const x of [88, 100, 112]) sdThin(head, `M${x},126 L${x},136`, 2.2); },
      beret: () => { make('ellipse', { cx: 100, cy: 24, rx: 58, ry: 19, ...SO('#c9a27c') }, head); hp('M98,6 L100,-2 L104,6', head); },
    }[L.hat];
    if (hat) hat();
    // 땋은 머리: 오른쪽 어깨 앞으로
    if (L.hair === 'braid') {
      const b = make('g', {}, D()); // 흔들림(transform)이 DT 를 덮어쓰지 않게 한 겹 안쪽
      for (let i = 0; i < 6; i++) make('ellipse', { cx: 140 + i * 1.6, cy: 122 + i * 9, rx: 8 - i * .5, ry: 6.5, ...SO(H) }, b);
      make('circle', { cx: 149, cy: 176, r: 4.5, ...SO('#ff6b6b', 2.4) }, b);
      sway(b, 140, 116, 1.2);
    }
    // 삐침 머리 한 가닥: pose 에서 살랑살랑 (캐릭터 좌표 0,3.5 를 축으로)
    const tuft = L.hair === 'short' && L.hat === 'none' ? make('g', {}, body) : null;
    if (tuft) make('path', { d: 'M98,16 C90,-4 116,-10 118,4 C112,-2 102,2 106,16 Z', ...SO(H), transform: DT }, tuft);
    const crown = make('path', { d: 'M-9,4 L-10,-8 L-5,-2 L0,-11 L5,-2 L10,-8 L9,4 Z', ...SO('#FFD43B', 1.3), display: 'none' }, body);

    // 팔: 머리 앞 (번쩍 들어도 안 가려짐). 반팔은 위팔 일부, 재킷·코트는 손목까지
    const sl = long || top === 'tank' ? [null, null] : top === 'jacket' || top === 'coat' ? [{ to: 14, w: 13, color: c }, { to: 9, w: 12, color: c }] : [{ to: top === 'cape' ? 8 : 9, w: 13, color: top === 'cape' ? dark : c }, null];
    const armL = sdLimb(body, 14, 13, 9, ...sl), armR = sdLimb(body, 14, 13, 9, ...sl);
    // 손에 든 가방(오른손)·물건(왼손): 팔을 어떻게 움직여도 곧게 (pose 에서 회전을 되돌림)
    const holder = arm => { const h = make('g', { display: 'none' }, arm.lower); return [h, make('g', { transform: SK }, h)]; };
    let handBag = null;
    if (L.bag === 'briefcase' || L.bag === 'handbag') {
      const [h, p] = holder(armR); handBag = h; bags.push(h);
      if (L.bag === 'briefcase') { sdThin(p, 'M-5,6 v-5 h10 v5', 2.4); make('rect', { x: -12, y: 5, width: 24, height: 16, rx: 3, ...SO(L.bagColor, 2.6) }, p); sdThin(p, 'M-12,11 h24', 1.6); }
      else { sdThin(p, 'M-5,8 Q0,-4 5,8', 2.2); make('rect', { x: -8, y: 6, width: 16, height: 12, rx: 3, ...SO(L.bagColor, 2.6) }, p); }
    }
    let held = null;
    if (L.item !== 'none') {
      const [h, p] = holder(armL); held = h; show(h, true);
      if (L.item === 'icecream') { make('path', { d: 'M-5,-4 L5,-4 L0,10 Z', ...SO('#f4c27a', 2.2) }, p); make('circle', { cx: 0, cy: -9, r: 7, ...SO('#ff922b', 2.2) }, p); }
      else if (L.item === 'wand') { sdFat(p, 'M0,12 L0,-30', '#ffd43b', 3); make('circle', { cx: 0, cy: -38, r: 8, ...SO('#ffd43b', 2.6) }, p); make('circle', { cx: 0, cy: -38, r: 4, fill: '#f06595' }, p); }
      else if (L.item === 'phone') { make('rect', { x: -6, y: -16, width: 12, height: 20, rx: 2, ...SO('#495057', 2.4) }, p); make('rect', { x: -3.5, y: -13, width: 7, height: 13, fill: '#74c0fc' }, p); }
      else if (L.item === 'magnifier') { sdFat(p, 'M0,4 L4,-10', '#8d5524', 3); make('circle', { cx: 6, cy: -18, r: 8, ...SO('#d0ebff', 2.6) }, p); }
    }
    for (const arm of [armL, armR]) make('circle', { cx: 0, cy: 13, r: 6.5, ...SO(SD_SKIN, 2.6) }, make('g', { transform: SK }, arm.lower)); // 손 (든 것 위로)
    const hit = make('rect', { x: -30, y: 0, width: 60, height: 112, fill: 'transparent' }, svg);
    hit.style.cssText = 'pointer-events:none;cursor:pointer';
    parent.append(svg);
    return { svg, hit, lookKey: JSON.stringify(look || {}), style: 'sd', tuft, cape, body, armL, armR, legL, legR, h: fam.h, id: fam.id, fam, sways, bags, handBag, held, face, smile, crown };
  }
  const figure = (fam, look, parent = stage) => (STYLE === 'sd' ? figureSd : figureFlat)(fam, look, parent);

  // 춤 동작: 위상 p 에서 관절 각도(도)와 몸 들썩임(bob)·기울기(tilt)
  // 어깨 ls/rs·엉덩이 lh/rh: 0 = 아래로 곧게, + = 바깥쪽으로 들어 올림
  // 팔꿈치 le/re: + = 바깥·위쪽으로 굽힘, - = 몸 쪽으로 (허리에 손)
  // 무릎 lk/rk: + = 정강이가 몸 가운데 쪽으로 굽음
  // 어깨는 140도까지만 (더 올리면 팔이 머리 뒤로 숨음)
  const MOVES = {
    walk:  p => ({ ls: 15 + 12 * sin(p), le: 15 + 10 * sin(p), rs: 15 - 12 * sin(p), re: 15 - 10 * sin(p),
                   lh: 6 + 12 * sin(p), lk: 22 * Math.max(0, sin(p + 1.2)), rh: 6 - 12 * sin(p), rk: 22 * Math.max(0, -sin(p + 1.2)), bob: 2 * abs(sin(p)), tilt: 0 }),
    wave:  p => ({ ls: 120 + 15 * sin(p), le: 30 + 35 * sin(p * 2), rs: 120 - 15 * sin(p), re: 30 - 35 * sin(p * 2),
                   lh: 10, lk: 15 * abs(sin(p)), rh: 10, rk: 15 * abs(sin(p)), bob: 3 * abs(sin(p)), tilt: 8 * sin(p) }),
    jump:  p => { const s = abs(sin(p)); return { ls: 50 + 85 * s, le: 40 * (1 - s), rs: 50 + 85 * s, re: 40 * (1 - s),
                   lh: 18 - 10 * s, lk: 45 * (1 - s), rh: 18 - 10 * s, rk: 45 * (1 - s), bob: 12 * s, tilt: 0 }; }, // 앉았다가 뛰어오름
    disco: p => ({ ls: 95 + 40 * sin(p), le: 10 + 20 * sin(p), rs: 45, re: -110, // 한 손은 하늘 찌르기, 한 손은 허리에
                   lh: 12 + 6 * sin(p), lk: 20 + 20 * sin(p), rh: 8, rk: 10, bob: 3 * abs(sin(p)), tilt: 10 * sin(p) }),
    twist: p => ({ ls: 60 + 25 * sin(p * 2), le: 80, rs: 60 - 25 * sin(p * 2), re: 80, // 팔꿈치 90도로 꺾고 흔들기
                   lh: 15 + 10 * sin(p), lk: 30 + 15 * sin(p), rh: 15 - 10 * sin(p), rk: 30 - 15 * sin(p), bob: 3 * abs(sin(p * 2)), tilt: 14 * sin(p) }),
    robot: p => { const a = Math.tanh(3 * sin(p)) / Math.tanh(3); return { ls: 90, le: 90 * a, rs: 90, re: -90 * a, // 로봇 춤: 각지지만 끊기지 않게
                   lh: 10, lk: 5 + 5 * a, rh: 10, rk: 5 - 5 * a, bob: 1 + a, tilt: 0 }; },
    floss: p => ({ ls: 40 + 35 * sin(p), le: 10, rs: 40 - 35 * sin(p), re: 10, // 두 팔을 같은 쪽으로 휙휙, 엉덩이는 반대로
                   lh: 8 - 4 * sin(p), lk: 10, rh: 8 + 4 * sin(p), rk: 10, bob: 1.5 * abs(sin(p)), tilt: -9 * sin(p) }),
    chicken: p => { const s = abs(sin(p * 2)); return { ls: 35 + 30 * s, le: -120, rs: 35 + 30 * s, re: -120, // 닭춤: 손은 겨드랑이, 팔꿈치 퍼덕퍼덕
                   lh: 12, lk: 25 * s, rh: 12, rk: 25 * (1 - s), bob: 2 * s, tilt: 5 * sin(p) }; },
    kick:  p => ({ ls: 45, le: -110, rs: 45, re: -110, // 캉캉: 허리에 손 얹고 다리 번갈아 차기
                   lh: 5 + 50 * Math.max(0, sin(p)), lk: 0, rh: 5 + 50 * Math.max(0, -sin(p)), rk: 0, bob: 2 * abs(sin(p)), tilt: 6 * sin(p) }),
    clap:  p => ({ ls: 135, le: 22 + 22 * sin(p * 2), rs: 135, re: 22 + 22 * sin(p * 2), // 머리 위에서 짝짝
                   lh: 10, lk: 18 * abs(sin(p)), rh: 10, rk: 18 * abs(sin(p)), bob: 3 * abs(sin(p)), tilt: 0 }),
    // 우리집: 핸들 잡기. 화면 왼쪽이 앞(+ 각도 팔이 왼쪽으로 감): 한 팔은 앞으로, 한 팔은 몸 앞을 가로질러. 졸라맨은 팔이 길고 어깨가 높아 더 아래로
    ride:  p => ({ ls: STYLE === 'sd' ? 80 : 22, le: 10, rs: STYLE === 'sd' ? -70 : -16, re: -10, lh: 20, lk: 25, rh: 6, rk: 10, bob: 0, tilt: 6 }), // 자전거: 서서 페달
    moto:  p => ({ ls: STYLE === 'sd' ? 85 : 60, le: 5, rs: STYLE === 'sd' ? -75 : -50, re: -5, lh: 72, lk: 78, rh: 72, rk: 78, bob: 0, tilt: 8 }), // 오토바이: 앉아서
    pour:  p => ({ ls: 75, le: 15, rs: 15, re: 15, lh: 6, lk: 0, rh: 6, rk: 0, bob: 0, tilt: 0 }), // 물뿌리개를 앞(왼쪽)으로 내밀기
    sit:   p => ({ ls: 22, le: -35, rs: 22, re: -35, lh: 72, lk: 78, rh: 72, rk: 78, bob: 0, tilt: 0 }), // 오른다리도 (빠지면 다리가 머리 위에 그려짐) // 우리집: 무릎을 벌리고 앉아 손은 무릎 쪽에
    swim:  p => ({ ls: 70 + 65 * sin(p), le: 15, rs: 70 - 65 * sin(p), re: 15, // 자유형: 팔을 번갈아 크게 돌리기
                   lh: 8 + 6 * sin(p * 2), lk: 12, rh: 8 - 6 * sin(p * 2), rk: 12, bob: 2 * abs(sin(p)), tilt: 5 * sin(p) }),
  };

  // 왼쪽 관절은 + 회전(시계방향 = 바깥쪽), 오른쪽은 거울처럼 - 회전
  function setLimb(l, x, y, side, outer, bend) {
    l.upper.setAttribute('transform', `translate(${x} ${y}) rotate(${side * outer})`);
    l.lower.setAttribute('transform', `translate(0 ${l.upperLen}) rotate(${side * bend})`);
  }
  function pose(f, m) {
    f.body.setAttribute('transform', `translate(0 ${-m.bob}) rotate(${m.roll || 0} 0 60) rotate(${m.tilt} 0 ${HIP})`);
    if (f.tuft) { // 머리카락 한 가닥: 늘 살랑살랑 + 몸이 기울면 반대로, 높이 뛰면 더 크게 휘청
      const t = performance.now() / 1000;
      f.tuft.setAttribute('transform', `rotate(${22 * sin(t * 5) - m.tilt * .8 + Math.min(abs(m.bob), 60) * .4 * sin(t * 11)} 0 3.5)`);
    }
    if (f.sways.length) { // 몸이 기울면 반대로 + 늘 살랑살랑 + 들썩이는 만큼 조금 더
      const t = performance.now() / 1000;
      for (const w of f.sways) w.el.setAttribute('transform', `rotate(${w.k * (-.7 * m.tilt + 3 * sin(t * 3.2 + w.ph) + Math.min(abs(m.bob), 20) * .25 * sin(t * 9 + w.ph))} ${w.x} ${w.y})`);
    }
    setLimb(f.armL, -SX, SHOULDER - 1, 1, m.ls, m.le); // 어깨는 옷 가장자리에서
    setLimb(f.armR, SX, SHOULDER - 1, -1, m.rs, m.re);
    setLimb(f.legL, -LX, HIP, 1, m.lh, -m.lk);
    setLimb(f.legR, LX, HIP, -1, m.rh, -m.rk);
    // 오른팔은 -(어깨+팔꿈치) 만큼, 몸은 tilt 만큼 돌아가 있으니 그만큼 되돌려야 가방이 곧게 늘어짐
    if (f.handBag) f.handBag.setAttribute('transform', `translate(0 ${ARM2}) rotate(${m.rs + m.re - m.tilt - (m.roll || 0)})`);
    if (f.held) f.held.setAttribute('transform', `translate(0 ${ARM2}) rotate(${-(m.ls + m.le) - m.tilt - (m.roll || 0)})`); // 왼손에 든 것은 늘 위로
  }

  const show = (el, on) => el && el.setAttribute('display', on ? 'inline' : 'none');
  // 관리 화면 미리보기: box 안에 그 사람 캐릭터을 그려 제자리에서 손 흔들기. defaults: 기본 모습
  let previewFig = null;
  // 얼굴: 프로필 사진(face 'photo' 이고 사진이 있을 때) 또는 그린 캐릭터 얼굴
  const setFace = (f, photo, look) => {
    const use = !!photo && lookOf(f.id, look).face !== 'drawn';
    if (use) f.face.setAttribute('href', photo);
    show(f.face, use); show(f.smile, !use);
  };
  window.dancerPreview = (box, id, look, photo, style) => {
    if (style) setStyle(style);
    box.replaceChildren();
    previewFig = figure(FAMILY.find(f => f.id === id), look, box);
    previewFig.svg.style.cssText = 'height:100%;aspect-ratio:1/2;overflow:visible';
    previewFig.bags.forEach(b => show(b, true));
    setFace(previewFig, photo, look);
    const tick = () => { if (!previewFig) return; pose(previewFig, MOVES.wave(performance.now() / 300)); requestAnimationFrame(tick); };
    if (!window.dancerPreview.running) { window.dancerPreview.running = true; tick(); }
    else pose(previewFig, MOVES.wave(0));
  };
  window.dancerPreview.defaults = (id, style) => { if (style) setStyle(style); return lookOf(id, {}); };
  // 우리집: 캐릭터(대두 sd / 졸라맨 flat)를 한 자세로 그린 SVG 글자 (캔버스에 그림으로 그려 씀). 팔·모자가 안 잘리게 위아래 옆으로 여유를 둠
  // 얼굴은 프로필 설정대로: 사진이 있고 '프로필 사진'이면 사진, 아니면 그린 얼굴 (사진은 data URL 이라 그림 안에 그대로 들어감)
  window.dancerSnapshot = (id, look, move, phase, style = 'sd', photo = '') => {
    setStyle(style);
    const f = figure(FAMILY.find(x => x.id === id), look, document.createElement('div'));
    setFace(f, photo, look); f.bags.forEach(b => show(b, true));
    pose(f, MOVES[move](phase));
    Object.entries({ viewBox: '-40 -24 80 144', width: 160, height: 288 }).forEach(([k, v]) => f.svg.setAttribute(k, v));
    f.svg.removeAttribute('style'); f.hit.remove();
    return new XMLSerializer().serializeToString(f.svg);
  };
  if (window.DANCERS_PREVIEW_ONLY) return; // 관리 화면·우리집: 춤추는 무대는 띄우지 않음

  const dancers = FAMILY.map(f => figure(f));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 꾸미기가 바뀌면 그 사람 그림만 새로 그려서 같은 자리에 바꿔 끼움 (움직임 상태는 f 에 그대로)
  function restyle(f, look) {
    const n = figure(f.fam, look);
    n.svg.style.visibility = f.svg.style.visibility;
    n.svg.style.transform = f.svg.style.transform;
    n.hit.style.pointerEvents = f.hit.style.pointerEvents;
    n.hit.onpointerdown = f.hit.onpointerdown;
    f.svg.replaceWith(n.svg);
    Object.assign(f, n);
    if (reduced) pose(f, MOVES.walk(0));
  }

  // 홈 화면이 가족 정보를 불러오면 부름: 얼굴 사진, 생일 왕관·폭죽, 평일 가방
  // shortcut: 날짜는 이 함수가 불릴 때 기준, 페이지를 자정 넘어 켜 두면 새로고침해야 바뀜
  window.updateDancers = ({ profiles = {}, holidays = {}, charStyle }) => {
    const all = !!charStyle && charStyle !== STYLE; // 관리자가 그림체를 바꿨으면 모두 새로 그림
    if (all) setStyle(charStyle);
    const t = new Date(), pad = n => String(n).padStart(2, '0');
    const today = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
    const weekday = t.getDay() !== 0 && t.getDay() !== 6 && !holidays[today];
    let anyBirthday = false;
    for (const f of dancers) {
      const p = profiles[f.id] || {};
      const look = p[STYLE === 'sd' ? 'lookSd' : 'look']; // 그림체마다 꾸민 모습이 따로 저장됨
      if (all || JSON.stringify(look || {}) !== f.lookKey) restyle(f, look);
      setFace(f, p.photo, look);
      const bday = !!p.birth && p.birth.slice(5) === today.slice(5);
      anyBirthday ||= bday;
      show(f.crown, bday);
      const picked = !!(look && look.bag); // 직접 고른 가방은 주말에도 듦
      f.bags.forEach(b => show(b, weekday || picked));
    }
    if (anyBirthday) fireworks();
  };

  // 움직임 줄이기 설정이면 멈춘 채로 서 있기만
  if (reduced) {
    dancers.forEach((f, i) => {
      f.svg.style.visibility = 'visible';
      f.svg.style.transform = `translateX(calc(${15 + i * 20}vw - 50%))`;
      pose(f, MOVES.walk(0));
    });
    return;
  }

  const widthOf = f => stage.clientHeight * f.h / 2;
  const now = () => performance.now() / 1000;

  // 화면 밖에서 잠깐 쉬었다가 왼쪽이나 오른쪽 끝에서 다시 등장
  function enter(f) {
    f.dir = Math.random() < .5 ? 1 : -1;
    f.x = f.dir > 0 ? -widthOf(f) : innerWidth + widthOf(f);
    f.waiting = false;
    f.svg.style.visibility = 'visible';
    change(f, true);
    f.vel = f.dir * f.speed; f.facing = f.dir; f.tempoNow = f.tempo; f.cur = null;
  }
  function leave(f) {
    f.waiting = true;
    f.wakeAt = now() + rand(1, 5);
    f.svg.style.visibility = 'hidden';
  }
  // 몇 초마다 춤·속도를 바꾸고, 가끔 제자리 춤을 추거나 뒤로 돌아감
  function change(f, entering) {
    f.move = pick(Object.keys(MOVES).filter(k => k !== 'sit')); // 앉기는 우리집 전용
    f.speed = !entering && Math.random() < .3 ? 0 : rand(35, 90);
    if (!entering && Math.random() < .25) f.dir *= -1;
    f.tempo = rand(5, 9);
    f.nextAt = now() + rand(1.5, 4);
  }

  dancers.forEach((f, i) => { f.phase = rand(0, 6); f.waiting = true; f.hold = 0; f.wakeAt = now() + i * rand(.5, 2); });

  // ---- 누르면 방귀를 뿡! 뀌며 제 키만큼 점프: 움츠렸다가 → 뿡과 함께 솟구쳐 → 포물선으로 내려와 → 착지하며 무릎을 굽힘 ----
  const CROUCH = .16, AIR = .95, LAND = .22, JUMP_H = 104; // JUMP_H: 캐릭터 키(발~정수리)만큼, 캐릭터 좌표 단위
  function jumpPose(f, t) {
    const s = t - f.jumpAt;
    if (s < CROUCH) { const k = s / CROUCH; // 움츠리기
      return { m: { ls: 25, le: 30, rs: 25, re: 30, lh: 22 * k, lk: 55 * k, rh: 22 * k, rk: 55 * k, bob: -6 * k, tilt: 0 }, done: false }; }
    if (s < CROUCH + AIR) { const k = (s - CROUCH) / AIR, up = 4 * k * (1 - k); // 포물선 (중력처럼 올라갈수록 느려짐)
      return { m: { ls: 135 - 30 * k, le: 20 + 30 * sin(s * 18), rs: 135 - 30 * k, re: 20 - 30 * sin(s * 18), // 깜짝 놀라 팔을 번쩍
        lh: 25 * up, lk: 60 * up, rh: 25 * up, rk: 60 * up, bob: JUMP_H * up, tilt: 6 * sin(k * Math.PI * 2) }, done: false }; }
    const k = Math.min(1, (s - CROUCH - AIR) / LAND), sq = sin(k * Math.PI); // 착지하며 쿵
    return { m: { ...MOVES.walk(0), lk: 45 * sq, rk: 45 * sq, lh: 18 * sq, rh: 18 * sq, bob: -5 * sq }, done: k >= 1 };
  }
  // 방귀 구름: 엉덩이 높이에서 뭉게뭉게 퍼지며 사라짐 (캐릭터 뒤에, 뛴 자리에 남음)
  function fart(f) {
    const k = scaleOf(f), puff = make('svg', { viewBox: '-40 -26 80 52' });
    puff.style.cssText = `position:absolute;left:${f.x}px;bottom:${(120 - HIP - 4) * k}px;width:${46 * k}px;overflow:visible;transform:translateX(-50%)`;
    const look = { fill: '#E9FAC8', stroke: '#94d82d', 'stroke-width': 2.2 };
    [[-14, 6, 11], [0, -2, 14], [15, 6, 11], [-4, 12, 10], [10, 14, 8]].forEach(([cx, cy, r]) => make('circle', { cx, cy, r, ...look }, puff));
    const txt = make('text', { x: 0, y: -18, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#5c940d', 'font-family': 'Gaegu, sans-serif' }, puff);
    txt.textContent = '뿡!';
    stage.insertBefore(puff, f.svg);
    const side = (Math.random() < .5 ? -1 : 1) * 12 * k;
    puff.animate([
      { transform: 'translateX(-50%) scale(.2)', opacity: 1 },
      { transform: `translate(calc(-50% + ${side / 2}px), ${4 * k}px) scale(1.1)`, opacity: .95, offset: .3 },
      { transform: `translate(calc(-50% + ${side}px), ${-8 * k}px) scale(1.6)`, opacity: 0 }
    ], { duration: 1300, easing: 'ease-out', fill: 'forwards' });
    setTimeout(() => puff.remove(), 1400);
  }
  function hop(f) {
    if (f.waiting || !f.cur || f.jumpAt != null || f.magic) return;
    if (f.group) endGroup(); // 손잡고 있었으면 다 같이 손을 놓음
    f.jumpAt = now(); f.farted = false;
  }
  dancers.forEach(f => {
    f.hit.style.pointerEvents = 'all';
    f.hit.onpointerdown = e => { e.preventDefault(); hop(f); }; // restyle 이 새 그림에 그대로 옮겨 붙임
  });

  // ---- 가끔 한 명이 마법을 부림: ❄️ 주문을 외워 눈 내리기 / 💖 다른 가족에게 하트 날리기 / 🦸 하늘로 솟아 슈퍼맨처럼 날아다니기 ----
  let magicBusy = false, nextMagicAt = now() + rand(12, 20);
  // 무대 위 잠깐 나타났다 사라지는 그림 (하트·반짝이): x 는 화면, y 는 무대 바닥에서 위로(px)
  function fx(x, y, size, html, frames, duration, easing = 'ease-in-out') {
    const d = document.createElement('div');
    d.style.cssText = `position:absolute;left:${x - size / 2}px;bottom:${y - size / 2}px;width:${size}px;height:${size}px`;
    d.innerHTML = html;
    stage.append(d);
    d.animate(frames, { duration, easing, fill: 'forwards' });
    setTimeout(() => d.remove(), duration + 100);
  }
  const HEART = '<svg viewBox="-13 -12 26 24" width="100%" height="100%"><path d="M0,10 C-15,0 -11,-13 0,-4 C11,-13 15,0 0,10 Z" fill="#ff6b8b" stroke="#c2255c" stroke-width="2"/></svg>';
  const STAR = '<svg viewBox="-10 -10 20 20" width="100%" height="100%"><path d="M0,-9 L2.5,-2.5 L9,0 L2.5,2.5 L0,9 L-2.5,2.5 L-9,0 L-2.5,-2.5 Z" fill="#FFE066" stroke="#f59f00" stroke-width="1.2"/></svg>';
  const headAt = f => ({ x: f.x, y: (120 - HEADY + (f.cur ? f.cur.bob : 0)) * scaleOf(f) });

  function startMagic(t) {
    if (fourDueAt - t < 10) { nextMagicAt = t + 5; return; } // 곧 넷이 손잡을 때라 마법은 잠깐 미룸
    const free = dancers.filter(f => !f.waiting && !f.group && f.jumpAt == null && f.x > 40 && f.x < innerWidth - 40);
    if (!free.length) { nextMagicAt = t + 3; return; }
    const f = pick(free), others = dancers.filter(o => o !== f && !o.waiting && !o.magic && o.x > 0 && o.x < innerWidth);
    const type = pick(['snow', 'fly', ...(others.length ? ['heart'] : [])]);
    f.magic = { type, t0: t };
    if (type === 'heart') f.magic.target = pick(others);
    if (type === 'fly') {
      const W = innerWidth, far = f.x < W / 2 ? .88 : .12;
      Object.assign(f.magic, { stage: 'up', targets: [far * W, (1 - far) * W, rand(.2, .8) * W], alt: innerHeight * .36 / scaleOf(f), x0: f.x });
    }
    magicBusy = true;
  }
  function endMagic(f, t) {
    f.magic = null;
    f.cur.roll = 0;
    show(f.cape, false);
    change(f);
    magicBusy = false;
    nextMagicAt = t + rand(15, 30);
  }

  // 마법 한 프레임: 자세(m)를 정하고, 끝났으면 true
  function magicStep(f, t, dt) {
    const g = f.magic, s = t - g.t0;
    let m, done = false;
    if (g.type === 'snow') { // 하늘에 두 팔을 휘저으며 주문 → 반짝반짝 → 눈·벚꽃·하트·별이 펑펑
      f.dir = f.facing < 0 ? -1 : 1;
      f.vel = ease(f.vel, 0, 6, dt);
      const w1 = sin(s * 14), w2 = sin(s * 9);
      m = { ls: 130 + 10 * w1, le: 30 + 25 * w2, rs: 130 - 10 * w1, re: 30 - 25 * w2, lh: 10, lk: 8 + 6 * abs(sin(s * 6)), rh: 10, rk: 8 + 6 * abs(sin(s * 6)), bob: 2 * abs(sin(s * 6)), tilt: 4 * sin(s * 3), roll: 0 };
      if (!g.sparkled && s > .2) {
        g.sparkled = true;
        const h = headAt(f), k = scaleOf(f);
        for (let i = 0; i < 6; i++) {
          const a = rand(-2.6, -.5), r = rand(18, 34) * k;
          fx(h.x + Math.cos(a) * r, h.y + 10 * k - Math.sin(a) * r, 12 * k, STAR,
            [{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.2) rotate(90deg)', opacity: 1, offset: .4 }, { transform: 'scale(0) rotate(180deg)', opacity: 0 }], 900 + i * 120);
        }
      }
      if (!g.fired && s > 1.3) { g.fired = true; letItSnow(pick(['snow', 'petal', 'heart', 'star'])); }
      done = s > 2.2;
    } else if (g.type === 'heart') { // 손으로 하트를 만들었다가 → 상대에게 하트 세 개를 휙휙 → 받은 사람은 폴짝
      const tgt = g.target;
      f.dir = Math.sign(tgt.x - f.x) || 1;
      f.vel = ease(f.vel, 0, 6, dt);
      m = s < .7
        ? { ls: 140, le: -95, rs: 140, re: -95, lh: 8, lk: 6, rh: 8, rk: 6, bob: 2 * abs(sin(s * 8)), tilt: 0, roll: 0 }
        : { ls: 30, le: 20, rs: 95 + 10 * sin(s * 10), re: 10, lh: 14, lk: 10, rh: 6, rk: 4, bob: 0, tilt: -6, roll: 0 };
      g.sent = g.sent || 0;
      if (s > .7 + g.sent * .18 && g.sent < 3) {
        g.sent++;
        const k = scaleOf(f), from = { x: f.x + f.dir * 16 * k, y: (120 - SHOULDER - 2) * k }, to = headAt(tgt);
        const dx = to.x - from.x, dy = to.y - from.y, arc = .35 * abs(dx) + 40;
        fx(from.x, from.y, 24 * k, HEART, [
          { transform: 'translate(0,0) scale(.3)', opacity: 1 },
          { transform: `translate(${dx / 2}px, ${-(dy / 2 + arc)}px) scale(1.1)`, offset: .5 },
          { transform: `translate(${dx}px, ${-dy}px) scale(.9)`, opacity: 1, offset: .85 },
          { transform: `translate(${dx}px, ${-dy - 12}px) scale(1.7)`, opacity: 0 }], 1100, 'linear');
      }
      if (!g.hit && s > 1.65) { g.hit = true; tgt.bumpAt = t; } // 첫 하트가 닿을 즈음
      done = s > 2.3;
    } else { // 슈퍼맨: 쑥 솟아 가로로 누워 날아다니다가 → 사뿐히 내려옴
      const fly = { ls: 20, le: 10, rs: 165, re: 0, lh: 4, lk: 4 + 6 * sin(t * 9), rh: 6, rk: 4 - 6 * sin(t * 9), tilt: 0 };
      show(f.cape, true);
      f.cape.setAttribute('transform', `rotate(${7 * sin(t * 13)} 0 ${SHOULDER - 4})`);
      if (g.stage === 'up') {
        const p = Math.min(1, s / 1.1), e = 1 - (1 - p) ** 3;
        f.vel = ease(f.vel, 0, 6, dt);
        m = { ...fly, bob: g.alt * e, roll: 90 * Math.min(1, p * 1.4) };
        if (p >= 1) { g.stage = 'cruise'; g.idx = 0; }
      } else if (g.stage === 'cruise') {
        const goal = g.targets[g.idx], d = goal - f.x;
        f.dir = Math.sign(d) || 1;
        f.vel = ease(f.vel, f.dir * 300, 2.2, dt);
        m = { ...fly, bob: g.alt + 8 * sin(t * 3), roll: 90 };
        if (abs(d) < 25) { g.idx++; if (g.idx >= g.targets.length) { g.stage = 'down'; g.downAt = t; } }
      } else {
        const p = Math.min(1, (t - g.downAt) / 1.2), e = p * p * (3 - 2 * p);
        f.vel = ease(f.vel, 0, 4, dt);
        m = { ...(p < .7 ? fly : MOVES.walk(0)), bob: g.alt * (1 - e), roll: 90 * (1 - e), tilt: 0 };
        done = p >= 1;
      }
    }
    return { m, done };
  }

  // 화면 위에서 살랑살랑 내림: snow 눈송이 / petal 벚꽃잎 / heart 하트 / star 별 (8초 동안 내리고, 다 떨어지면 사라짐)
  let snowCanvas = null, snowUntil = 0, snowKind = 'snow';
  const FALL = {
    snow: (ctx, r) => { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#74c0fc'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); },
    petal: (ctx, r) => { // 끝이 살짝 갈라진 분홍 꽃잎
      ctx.fillStyle = '#ffc9de'; ctx.strokeStyle = '#f783ac';
      ctx.beginPath(); ctx.moveTo(0, r * 1.3); ctx.quadraticCurveTo(-r * 1.4, 0, -r * .5, -r * 1.3); ctx.lineTo(0, -r * .8); ctx.lineTo(r * .5, -r * 1.3); ctx.quadraticCurveTo(r * 1.4, 0, 0, r * 1.3); ctx.fill(); ctx.stroke();
    },
    heart: (ctx, r) => {
      ctx.fillStyle = '#ff6b8b'; ctx.strokeStyle = '#c2255c';
      ctx.beginPath(); ctx.moveTo(0, r); ctx.bezierCurveTo(-r * 1.6, 0, -r * 1.1, -r * 1.4, 0, -r * .4); ctx.bezierCurveTo(r * 1.1, -r * 1.4, r * 1.6, 0, 0, r); ctx.fill(); ctx.stroke();
    },
    star: (ctx, r) => {
      ctx.fillStyle = '#FFE066'; ctx.strokeStyle = '#f59f00';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * .45 : r * 1.2; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    },
  };
  function letItSnow(kind = 'snow') {
    snowUntil = performance.now() + 8000;
    snowKind = kind; // 이미 내리는 중이면 이제부터 이걸로 (떨어지는 것들은 그대로)
    if (snowCanvas) return;
    const cv = snowCanvas = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4';
    document.body.append(cv);
    const ctx = cv.getContext('2d');
    let flakes = [], prev = performance.now();
    (function tick(ms) {
      const dt = Math.min((ms - prev) / 1000, .1), w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1;
      prev = ms;
      if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (ms < snowUntil) for (let i = 0; i < w / 400 * 60 * dt; i++) flakes.push({ kind: snowKind, x: rand(0, w), y: -10, r: rand(2, 5.5) * (snowKind === 'snow' ? 1 : 1.3), vy: rand(40, 95), a: rand(10, 30), ph: rand(0, 6), rot: rand(0, 6), vr: rand(-2, 2) });
      flakes = flakes.filter(fl => fl.y < h + 10);
      ctx.lineWidth = 1.2;
      for (const fl of flakes) {
        fl.y += fl.vy * dt; fl.ph += dt * 1.5; fl.rot += fl.vr * dt; // 꽃잎·별은 빙글빙글
        ctx.save(); ctx.translate(fl.x + fl.a * sin(fl.ph), fl.y); ctx.rotate(fl.rot);
        FALL[fl.kind](ctx, fl.r);
        ctx.restore();
      }
      if (ms < snowUntil || flakes.length) requestAnimationFrame(tick);
      else { cv.remove(); snowCanvas = null; }
    })(prev);
  }

  // ---- 가끔 2~4명이 나란히 서서 손잡고 춤추기 ----
  // 모이는 동안은 각자 자리(slotX)로 걸어가고, 다 모이면 같은 박자로 발을 구르며 함께 좌우로 흔들림
  const scaleOf = f => stage.clientHeight * f.h / 120;         // 캐릭터 좌표 1 = 몇 px
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // 손잡고 추는 춤 (다리·들썩임만, 팔은 옆 사람 손을 잡음). i = 줄에서 몇 번째
  const GROUP_MOVES = {
    stomp:  p => HOLD(p),                                                                              // 발 구르기
    wave:   (p, i) => { const s = Math.max(0, sin(p * .7 - i * .9)); return { lh: 8, lk: 30 * s, rh: 8, rk: 30 * s, bob: 9 * s, tilt: 0 }; }, // 파도타기: 한 명씩 차례로 폴짝
    bounce: p => { const s = abs(sin(p * .6)); return { lh: 10 * s, lk: 35 * s, rh: 10 * s, rk: 35 * s, bob: 11 * s, tilt: 0 }; },          // 다 같이 깡충
    kick:   p => ({ lh: 5 + 45 * Math.max(0, sin(p * .8)), lk: 0, rh: 5 + 45 * Math.max(0, -sin(p * .8)), rk: 0, bob: 2 * abs(sin(p * .8)), tilt: 0 }), // 캉캉 줄
    raise:  p => HOLD(p),                                                                              // 만세: 잡은 손을 다 같이 번쩍 (meetPoint 에서 손 높이)
  };
  const HOLD = p => ({ lh: 10 + 8 * sin(p), lk: 30 * Math.max(0, sin(p)), rh: 10 - 8 * sin(p), rk: 30 * Math.max(0, -sin(p)), bob: 3 * abs(sin(p)), tilt: 0 });
  let group = null, nextGroupAt = now() + rand(8, 15);
  // 넷이 다 같이 손잡기는 적어도 30초에 한 번: 손을 잡은 때부터 21초 뒤에 다시 모이기 시작 (넓은 화면에서 모이는 데 몇 초 걸리므로 여유)
  let fourDueAt = now() + 20;

  function startGroup(t, four) {
    nextGroupAt = t + rand(15, 35);
    const mixed = dancers.slice().sort(() => Math.random() - .5);
    const up = mixed.filter(f => f.jumpAt == null && !f.magic); // 뛰거나 마법 부리는 사람은 빼고
    const n = four || (up.length >= 4 && Math.random() < .5) ? 4 : 2; // 2명 또는 4명 (3명은 없음)
    const members = [...up.filter(f => !f.waiting), ...up.filter(f => f.waiting)].slice(0, n); // 화면에 있는 사람 먼저
    if (members.length !== n) { if (four) fourDueAt = t + 1; return; } // 넷이 안 되면(점프 중 등) 1초 뒤 다시
    members.forEach(f => { if (f.waiting) enter(f); });
    members.sort((a, b) => a.x - b.x);
    // 이웃끼리 어깨 사이 = 양쪽 어깨폭 + 팔 길이의 70% 씩 (팔을 조금 굽혀 손이 닿는 거리)
    const gaps = members.slice(1).map((f, i) => { const a = members[i]; return (SX + GAP * (ARM1 + ARM2)) * (scaleOf(a) + scaleOf(f)); });
    const total = gaps.reduce((x, y) => x + y, 0), margin = Math.max(...members.map(widthOf));
    const cx = total + 2 * margin < innerWidth ? clamp(rand(.3, .7) * innerWidth, total / 2 + margin, innerWidth - total / 2 - margin) : innerWidth / 2;
    let x = cx - total / 2;
    members.forEach((f, i) => { if (i) x += gaps[i - 1]; f.slotX = x; });
    group = { members, phase: 0, sway: 0, up: 0, formed: false, giveUpAt: t + 15, dance: pick(Object.keys(GROUP_MOVES)) };
    members.forEach(f => { f.group = group; });
  }
  function endGroup() {
    for (const f of group.members) { f.group = null; change(f); }
    group = null;
  }

  // 2관절 팔의 역기구학: 어깨에서 (바깥쪽 dx, 아래쪽 dy) 만큼 떨어진 곳에 손이 가도록 [어깨, 팔꿈치] 각도(도). 팔꿈치는 아래로 굽음
  function reach(dx, dy) {
    const D = clamp(Math.hypot(dx, dy), ARM1 - ARM2 + .5, ARM1 + ARM2 - .01);
    const phi = Math.atan2(dx, dy);
    const alpha = Math.acos((ARM1 * ARM1 + D * D - ARM2 * ARM2) / (2 * ARM1 * D));
    const beta = Math.acos((ARM1 * ARM1 + ARM2 * ARM2 - D * D) / (2 * ARM1 * ARM2));
    return [(phi - alpha) * 180 / Math.PI, (Math.PI - beta) * 180 / Math.PI];
  }
  // 어깨 위치(px): x 는 화면, y 는 무대 바닥에서 위로. side -1 = 왼쪽 어깨, +1 = 오른쪽
  const shoulderAt = (f, side) => { const k = scaleOf(f); return { x: f.x + side * SX * k, y: (120 - (SHOULDER - 1) + f.cur.bob) * k }; };
  // 왼쪽 사람 A 의 오른손과 오른쪽 사람 B 의 왼손이 만날 곳: 둘 다 닿는 높이 중 낮은 쪽 (팔이 살짝 늘어지게)
  function meetPoint(A, B) {
    const a = shoulderAt(A, 1), b = shoulderAt(B, -1);
    const la = (ARM1 + ARM2) * .95 * scaleOf(A), lb = (ARM1 + ARM2) * .95 * scaleOf(B);
    const x = a.x + (b.x - a.x) * la / (la + lb);
    const va = Math.sqrt(Math.max(0, la * la - (x - a.x) ** 2)), vb = Math.sqrt(Math.max(0, lb * lb - (b.x - x) ** 2));
    const lo = Math.max(a.y - va, b.y - vb), hi = Math.min(a.y + va, b.y + vb);
    return { x, y: lo <= hi ? lo + (hi - lo) * (.25 + .7 * group.up) : (a.y + b.y) / 2 }; // up: 만세할 때 닿는 데까지 높이
  }
  // 그 점에 손을 뻗는 팔 각도. 맨 끝 사람의 바깥 팔은 신나게 위로 흔듦
  function armTo(f, side, m) {
    if (!m) return [125 + 12 * sin(group.phase), 25];
    const k = scaleOf(f), sh = shoulderAt(f, side);
    return reach(side * (m.x - sh.x) / k, (sh.y - m.y) / k);
  }

  // 부드럽게: 값이 목표로 순간이동하지 않고 rate(1/초) 빠르기로 따라감 (프레임 속도와 무관)
  const ease = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
  const LEGS = ['lh', 'lk', 'rh', 'rk'];

  let last = now();
  function frame() {
    const t = now(), dt = Math.min(t - last, .1); // 탭을 다녀오면 한 번에 순간이동하지 않게
    last = t;
    const fourDue = t >= fourDueAt;
    if (fourDue && group && group.members.length < 4) endGroup(); // 둘이 손잡고 있었으면 놓고 넷이 모임
    if (!group && (t >= nextGroupAt || fourDue)) startGroup(t, fourDue);
    if (!magicBusy && t >= nextMagicAt) startMagic(t);
    if (group) {
      group.phase += 5 * dt;
      group.sway = group.dance === 'kick' ? 0 : 18 * sin(group.phase * .35); // 캉캉은 제자리에서
      group.up = group.dance === 'raise' && group.formed ? Math.max(0, sin(group.phase * .4)) : 0;
      if (!group.formed && group.members.every(f => !f.waiting && abs(f.slotX - f.x) < 6)) { group.formed = true; group.endAt = t + rand(7, 12); if (group.members.length === 4) fourDueAt = t + 21; }
      if (t > (group.formed ? group.endAt : group.giveUpAt)) endGroup();
    }
    for (const f of dancers) {
      if (f.waiting) { if (t >= f.wakeAt) enter(f); else continue; }
      if (f.jumpAt != null) { // 점프 중: 가던 방향으로 조금 흘러가며 점프 동작만
        const { m, done } = jumpPose(f, t), w = widthOf(f);
        if (!f.farted && t - f.jumpAt >= CROUCH) { f.farted = true; fart(f); }
        f.vel = ease(f.vel, f.vel * .3, 3, dt);
        f.x += f.vel * dt;
        for (const k in m) f.cur[k] = ease(f.cur[k], m[k], 16, dt);
        f.cur.bob = m.bob; // 높이는 포물선 그대로 (부드럽게 하면 둥실 떠 보임)
        f.svg.style.transform = `translateX(${f.x - w / 2}px) scaleX(${f.facing})`;
        pose(f, f.cur);
        if (done) { f.jumpAt = null; change(f); }
        continue;
      }
      if (f.magic) { // 마법 부리는 중
        const { m, done } = magicStep(f, t, dt), w = widthOf(f);
        f.facing = ease(f.facing, f.dir, 7, dt);
        f.x += f.vel * dt;
        for (const k in m) f.cur[k] = ease(f.cur[k] ?? m[k], m[k], 12, dt);
        f.cur.bob = m.bob; f.cur.roll = m.roll; // 높이·눕기는 계산한 그대로
        f.svg.style.transform = `translateX(${f.x - w / 2}px) scaleX(${f.facing})`;
        pose(f, f.cur);
        if (done) endMagic(f, t);
        continue;
      }
      const g = f.group;
      if (g) { // 내 자리로 가서 앞을 보고 서기
        const goal = f.slotX + (g.formed ? g.sway : 0), d = goal - f.x;
        f.dir = abs(d) > 6 && !g.formed ? Math.sign(d) : 1;
        f.vel = ease(f.vel, clamp(d * 3, -110, 110), 4, dt);
      } else {
        if (t >= f.nextAt) change(f);
        f.vel = ease(f.vel, f.dir * f.speed, 2.5, dt);   // 서서히 출발·멈춤
      }
      f.hold = ease(f.hold, g && g.formed ? 1 : 0, 4, dt);
      f.facing = ease(f.facing, f.dir, 7, dt);          // 뒤돌 때 몸이 돌아가듯 좁아졌다 넓어짐
      f.tempoNow = ease(f.tempoNow, f.tempo, 2, dt);
      f.x += f.vel * dt;
      f.phase += f.tempoNow * dt;
      const w = widthOf(f);
      if ((f.vel > 0 && f.x > innerWidth + w) || (f.vel < 0 && f.x < -w)) { leave(f); continue; }
      // 이동 중엔 다리가 걷는 속도에 맞춰 걸음 (발이 미끄러지지 않게), 팔·몸은 지금 춤 그대로
      f.stride = (f.stride || 0) + Math.abs(f.vel) / (w * .12) * dt;
      const target = f.group && f.group.formed ? { ...MOVES.walk(0), ...GROUP_MOVES[f.group.dance](f.group.phase, f.group.members.indexOf(f)) } : MOVES[f.move](f.phase);
      const walking = Math.min(Math.abs(f.vel) / 50, 1) * (1 - f.hold);
      if (walking > 0) { const wl = MOVES.walk(f.stride); for (const k of LEGS) target[k] += (wl[k] - target[k]) * walking; }
      if (f.bumpAt != null) { // 하트를 맞으면 기뻐서 폴짝
        const p = (t - f.bumpAt) / .5;
        if (p >= 1) f.bumpAt = null; else target.bob += 16 * sin(Math.PI * p);
      }
      // 춤이 바뀌어도 관절이 새 자세로 자연스럽게 이어짐
      if (!f.cur) f.cur = { ...target };
      if (f.hold > .01 && group && f.group === group) { // 옆 사람 손을 향해 팔을 뻗음
        const i = group.members.indexOf(f), L = group.members[i - 1], R = group.members[i + 1];
        const [ls, le] = armTo(f, -1, L && meetPoint(L, f)), [rs, re] = armTo(f, 1, R && meetPoint(f, R));
        const h = f.hold;
        target.ls += (ls - target.ls) * h; target.le += (le - target.le) * h;
        target.rs += (rs - target.rs) * h; target.re += (re - target.re) * h;
      }
      for (const k in target) f.cur[k] = ease(f.cur[k], target[k], 12, dt);
      f.svg.style.transform = `translateX(${f.x - w / 2}px) scaleX(${f.facing})`;
      pose(f, f.cur);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // 생일날 하루 종일 화면 곳곳에서 터지는 폭죽 (움직임 줄이기 설정이면 안 함)
  function fireworks() {
    if (fireworksOn || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    fireworksOn = true;
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4';
    document.body.append(cv);
    const ctx = cv.getContext('2d');
    const COLORS = ['#ff6b6b', '#FFD43B', '#69db7c', '#4dabf7', '#da77f2', '#ffa94d', '#ffffff'];
    let sparks = [], nextBurst = 0, prev = performance.now();
    function burst(w, h) {
      const x = rand(.1, .9) * w, y = rand(.08, .5) * h, color = pick(COLORS), n = 36 + Math.floor(rand(0, 24)), speed = rand(120, 220);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, v = speed * rand(.6, 1);
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color: Math.random() < .2 ? pick(COLORS) : color });
      }
    }
    function tick(ms) {
      const dt = Math.min((ms - prev) / 1000, .1);
      prev = ms;
      const dpr = devicePixelRatio || 1, w = innerWidth, h = innerHeight;
      if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (ms > nextBurst) { burst(w, h); nextBurst = ms + rand(500, 1400); }
      sparks = sparks.filter(s => (s.life -= dt * .8) > 0);
      for (const s of sparks) {
        s.vy += 140 * dt; s.vx *= .985; s.vy *= .985; // 중력과 공기 저항
        s.x += s.vx * dt; s.y += s.vy * dt;
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
})();
