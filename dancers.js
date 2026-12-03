// 홈 화면 아래 30% 영역에서 졸라맨 가족 4명이 춤추며 왔다갔다 함 (장식용, 클릭은 그대로 통과)
(() => {
  // 꾸미기: 관리 화면에서 각자 고른 look(프로필에 저장)이 기본 모습 위에 덮임
  const BASE = { hair: 'short', hairColor: '#4a2c17', top: 'tshirt', topColor: '#ffffff', bottom: 'shorts', bottomColor: '#495057', shoes: 'sneakers', shoeColor: '#ffffff', face: 'photo', hat: 'none', glasses: 'none', bag: 'none', bagColor: '#8d5524' };
  const FAMILY = [
    // h: 영역 높이 대비 키 (왕관 쓰고 점프할 여유를 남겨 1보다 작게). 기본 가방은 평일에만, 직접 고른 가방은 늘 듦
    { id: 'dad', h: .8, look: { hair: 'tuft', shoes: 'hightop', bag: 'briefcase' } },                                            // 아빠: 흰 반팔·반바지, 흰 농구화, 서류가방
    { id: 'mom', h: .76, look: { hair: 'long', top: 'dress', topColor: '#f783ac', shoes: 'flats', shoeColor: '#212529', bag: 'handbag', bagColor: '#e64980' } }, // 엄마: 원피스, 검정 플랫, 손가방
    { id: 'daughter1', h: .6, look: { hair: 'braid', top: 'dress', topColor: '#9775fa', bag: 'backpack', bagColor: '#ff6b6b' } },   // 소은: 책가방, 한 갈래 땋은 머리
    { id: 'daughter2', h: .53, look: { hair: 'pigtails', top: 'dress', topColor: '#ffa94d', bag: 'backpack', bagColor: '#20c997' } }, // 가민: 양갈래 땋은 머리
  ];
  const lookOf = (id, look) => ({ ...BASE, ...FAMILY.find(f => f.id === id).look, ...look });
  const NS = 'http://www.w3.org/2000/svg', INK = '#4a3b2a', SKIN = '#F9CBA7'; // 팔다리·몸통·얼굴 모두 살색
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

  // ---- 색연필로 칠한 옷: 연한 바탕에 같은 색 빗금을 고르지 않게 긋고, 테두리는 같은 색을 진하게 ----
  // (움직이는 그림이라 매 프레임 계산되는 필터 대신 가벼운 무늬(pattern)로)
  const defs = make('defs', {}, make('svg', { width: 0, height: 0, style: 'position:absolute' }, stage));
  const mixHex = (hex, to, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + to * t).toString(16).padStart(2, '0')).join('');
  const crayonFill = color => {
    if (color === '#ffffff') return { fill: color, stroke: '#868e96' }; // 흰색은 빗금 없이 단색
    const id = `crayon-${color.slice(1)}`;
    if (!document.getElementById(id)) {
      const pat = make('pattern', { id, patternUnits: 'userSpaceOnUse', width: 6, height: 6, patternTransform: 'rotate(38)' }, defs);
      make('rect', { width: 6, height: 6, fill: mixHex(color, 255, .55) }, pat);
      make('line', { x1: -1, y1: 1.3, x2: 7, y2: 1.1, stroke: color, 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: .95 }, pat);
      make('line', { x1: -1, y1: 4.2, x2: 7, y2: 4.4, stroke: color, 'stroke-width': 1.7, 'stroke-linecap': 'round', opacity: .7 }, pat);
    }
    return { fill: `url(#${id})`, stroke: mixHex(color, 0, .3) };
  };
  // 땋은 머리: (x1,y1)에서 (x2,y2)까지 엇갈린 매듭 + 끝에 리본과 머리끝
  function braid(parent, x1, y1, x2, y2, ribbon, HAIR) {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
      make('ellipse', { cx: x + (i % 2 ? 1 : -1) * .8, cy: y, rx: 2.8, ry: 3.3, fill: HAIR, stroke: INK, 'stroke-width': 1.2 }, parent);
    }
    make('circle', { cx: x2, cy: y2 + 3.5, r: 2.2, fill: ribbon, stroke: INK, 'stroke-width': 1 }, parent);
    make('path', { d: `M${x2 - 2},${y2 + 5} L${x2},${y2 + 10} L${x2 + 2},${y2 + 5} Z`, fill: HAIR, stroke: INK, 'stroke-width': 1 }, parent);
  }

  // 정면을 보는 졸라맨. 좌표계: 가운데 x=0, 키 120 (머리 위 4 ~ 발 106, 위아래로 뛸 여유 포함)
  // 팔 = 위팔(16) + 아래팔(15), 다리 = 허벅지(21) + 정강이(21). 관절마다 g 를 겹쳐서 팔꿈치·무릎이 따로 굽혀짐
  const SHOULDER = 32, HIP = 64;
  function limb(parent, upperLen, lowerLen, cloth, lowerCloth) {
    const upper = make('g', {}, parent);
    make('line', { x1: 0, y1: 0, x2: 0, y2: upperLen, stroke: SKIN }, upper);
    const lower = make('g', { transform: `translate(0 ${upperLen})` }, upper);
    make('line', { x1: 0, y1: 0, x2: 0, y2: lowerLen, stroke: SKIN }, lower);
    if (cloth) make('rect', { ...cloth, ...crayonFill(cloth.fill), 'stroke-width': 2, rx: 2 }, upper); // 반팔 소매·바지 가랑이는 위팔·허벅지와 같이 움직임
    if (lowerCloth) make('rect', { ...lowerCloth, ...crayonFill(lowerCloth.fill), 'stroke-width': 2, rx: 2 }, lower); // 긴바지 아랫단은 정강이와 같이
    return { upper, lower, upperLen };
  }

  // 신발: 정강이 끝(y=21)에 붙어 다리와 같이 움직임. sneakers 운동화, hightop 농구화(발목까지), flats 플랫슈즈, heels 구두
  function shoe(parent, kind, color) {
    const g = make('g', { 'stroke-width': 1.3, stroke: INK }, parent);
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
  const S = SHOULDER;
  function torso(body, top, color) {
    const c = crayonFill(color), tee = `M-8,${S - 4} L8,${S - 4} L9,${HIP - 6} L-9,${HIP - 6} Z`;
    const detail = (d, extra = {}) => make('path', { d, fill: 'none', 'stroke-width': 1.2, ...extra }, body);
    if (top === 'dress') make('path', { d: `M-6,${S - 5} L6,${S - 5} L8,${S + 8} L18,${HIP + 14} Q0,${HIP + 18} -18,${HIP + 14} L-8,${S + 8} Z`, ...c, 'stroke-width': 2.5 }, body);
    else if (top === 'tank') make('path', { d: `M-7,${S - 1} L-5,${S - 5} L-3,${S - 1} L3,${S - 1} L5,${S - 5} L7,${S - 1} L9,${HIP - 6} L-9,${HIP - 6} Z`, ...c, 'stroke-width': 2 }, body); // 나시: 가는 어깨끈
    else if (top === 'coat') {
      make('path', { d: `M-8,${S - 4} L8,${S - 4} L12,${HIP + 14} L-12,${HIP + 14} Z`, ...c, 'stroke-width': 2 }, body);
      detail(`M0,${S - 1} L0,${HIP + 14} M-5,${S - 4} L0,${S + 4} L5,${S - 4}`);
      for (const y of [S + 8, S + 18, S + 28]) make('circle', { cx: 2.5, cy: y, r: 1, fill: INK, 'stroke-width': 0 }, body);
    } else {
      make('path', { d: tee, ...(top === 'leather' ? { fill: color, stroke: mixHex(color, 0, .4) } : c), 'stroke-width': 2 }, body);
      if (top === 'shirt') { // 셔츠: 깃 + 단추
        make('path', { d: `M-5,${S - 4} L0,${S + 2} L5,${S - 4} L2,${S - 4} L0,${S - 1} L-2,${S - 4} Z`, fill: '#fff', 'stroke-width': 1.2 }, body);
        for (const y of [S + 6, S + 14, S + 22]) make('circle', { cx: 0, cy: y, r: .9, fill: INK, 'stroke-width': 0 }, body);
      } else if (top === 'leather') { // 가죽자켓: 열린 앞섶 사이로 흰 티 + 옷깃 + 지퍼 + 반짝임
        make('path', { d: `M-3,${S - 4} L3,${S - 4} L3,${HIP - 6} L-3,${HIP - 6} Z`, fill: '#fff', 'stroke-width': 1 }, body);
        make('path', { d: `M-8,${S - 4} L-3,${S - 4} L-3,${S + 8} Z M8,${S - 4} L3,${S - 4} L3,${S + 8} Z`, fill: mixHex(color, 0, .3), 'stroke-width': 1 }, body);
        detail(`M-6,${S + 6} L-6,${S + 20}`, { stroke: '#fff', opacity: .5, 'stroke-width': 1.5 });
      } else if (top === 'hoodie') { // 후드티: 끈 두 줄 + 앞주머니
        detail(`M-2,${S - 3} L-2.5,${S + 6} M2,${S - 3} L2.5,${S + 6}`);
        make('path', { d: `M-6,${HIP - 16} L6,${HIP - 16} L8,${HIP - 7} L-8,${HIP - 7} Z`, ...c, 'stroke-width': 1.2 }, body);
      }
    }
  }
  // 소매: [위팔, 아래팔]. 반팔·원피스·나시는 위팔만 짧게(또는 없음), 나머지는 손목까지
  function sleeves(top, color) {
    if (top === 'dress' || top === 'tank') return [null, null];
    if (top === 'tshirt') return [{ x: -4.5, y: -3, width: 9, height: 11, fill: color }, null];
    return [{ x: -4.5, y: -3, width: 9, height: 19, fill: color }, { x: -4, y: -1, width: 8, height: 13, fill: color }];
  }

  function figure(fam, look, parent = stage) {
    const L = lookOf(fam.id, look), HAIR = L.hairColor, dress = L.top === 'dress';
    const svg = make('svg', { viewBox: '-30 0 60 120' });
    svg.style.cssText = `position:absolute;left:0;bottom:0;height:${fam.h * 100}%;aspect-ratio:1/2;overflow:visible;visibility:hidden`;
    const body = make('g', { stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, svg);
    // 슈퍼맨 망토: 날 때만 보이고 펄럭임 (몸 맨 뒤)
    const cape = make('path', { d: `M-7,${SHOULDER - 4} L7,${SHOULDER - 4} L15,${HIP + 16} Q7,${HIP + 11} 0,${HIP + 17} Q-7,${HIP + 11} -15,${HIP + 16} Z`, ...crayonFill('#fa5252'), 'stroke-width': 2, display: 'none' }, body);
    const pants = !dress && L.bottom === 'pants';
    // 반바지는 무릎까지(허벅지 길이 21), 긴바지는 정강이까지
    const thigh = !dress && L.bottom !== 'skirt' && { x: pants ? -4.5 : -5, y: -2, width: pants ? 9 : 10, height: pants ? 23 : 20, fill: L.bottomColor };
    const shin = pants && { x: -4, y: -1, width: 8, height: 19, fill: L.bottomColor };
    const legL = limb(body, 21, 21, thigh, shin), legR = limb(body, 21, 21, thigh, shin);
    for (const leg of [legL, legR]) shoe(leg.lower, L.shoes, L.shoeColor);
    const bags = []; // 가방 그림들 (보이기·숨기기를 한 번에)
    // 책가방: 몸 뒤에 있어서 양옆만 보이고, 어깨끈은 옷 위로
    if (L.bag === 'backpack') bags.push(make('rect', { x: -12, y: SHOULDER - 3, width: 24, height: 28, rx: 5, ...crayonFill(L.bagColor), 'stroke-width': 2, display: 'none' }, body));
    // 후드: 목 뒤로 늘어진 모자 (몸 뒤)
    if (L.top === 'hoodie') make('path', { d: `M-11,${SHOULDER - 8} Q-13,${SHOULDER + 2} 0,${SHOULDER + 3} Q13,${SHOULDER + 2} 11,${SHOULDER - 8} Z`, ...crayonFill(L.topColor), 'stroke-width': 2 }, body);
    // 긴 머리·파마 뒷부분은 몸 뒤로
    if (L.hair === 'long') make('path', { d: 'M-12,10 Q-15,30 -12,44 Q0,47 12,44 Q15,30 12,10 Q0,-1 -12,10 Z', fill: HAIR, stroke: INK, 'stroke-width': 1.5 }, body);
    make('line', { x1: 0, y1: 24, x2: 0, y2: HIP, stroke: SKIN }, body); // 몸통
    if (!dress) {
      if (L.bottom === 'skirt') make('path', { d: `M-9,${HIP - 8} L9,${HIP - 8} L16,${HIP + 12} Q0,${HIP + 16} -16,${HIP + 12} Z`, ...crayonFill(L.bottomColor), 'stroke-width': 2 }, body); // 치마
      else make('rect', { x: -9, y: HIP - 8, width: 18, height: 10, ...crayonFill(L.bottomColor), 'stroke-width': 2, rx: 2 }, body); // 바지 허리
    }
    torso(body, L.top, L.topColor);
    if (L.bag === 'backpack') bags.push(make('path', { d: `M-5,${SHOULDER - 4} L-7,${SHOULDER + 14} M5,${SHOULDER - 4} L7,${SHOULDER + 14}`, stroke: mixHex(L.bagColor, 0, .3), 'stroke-width': 3, display: 'none' }, body));
    if (L.bag === 'shoulder') { // 어깨끈가방: 왼쪽 어깨에서 오른쪽 허리로 가로지르는 끈 + 작은 가방
      const g = make('g', { display: 'none', 'stroke-width': 1.5 }, body);
      make('path', { d: `M-6,${SHOULDER - 4} L9,${HIP - 6}`, stroke: mixHex(L.bagColor, 0, .45), 'stroke-width': 2.2 }, g);
      make('rect', { x: 5, y: HIP - 8, width: 11, height: 9, rx: 2, ...crayonFill(L.bagColor) }, g);
      make('path', { d: `M5,${HIP - 5} L16,${HIP - 5}`, 'stroke-width': 1.2 }, g);
      bags.push(g);
    }
    // 한 갈래: 왼쪽 어깨 앞으로 / 양갈래: 양쪽 귀 옆으로
    if (L.hair === 'braid') braid(body, -9, 22, -11, 42, '#ffd43b', HAIR);
    if (L.hair === 'pigtails') { braid(body, -12, 15, -17, 31, '#ff6b6b', HAIR); braid(body, 12, 15, 17, 31, '#ff6b6b', HAIR); }
    const [sleeve, cuff] = sleeves(L.top, L.topColor);
    const armL = limb(body, 16, 15, sleeve, cuff), armR = limb(body, 16, 15, sleeve, cuff);
    // 손에 든 가방: 오른손 끝에 매달려 팔을 어떻게 움직여도 아래로 늘어짐 (pose 에서 회전을 되돌림)
    let handBag = null;
    if (L.bag === 'briefcase') {
      handBag = make('g', { display: 'none', 'stroke-width': 2 }, armR.lower);
      make('path', { d: 'M-3,2 L-3,-1 L3,-1 L3,2', fill: 'none' }, handBag); // 손잡이
      make('rect', { x: -9, y: 2, width: 18, height: 13, rx: 2, fill: L.bagColor }, handBag);
      make('line', { x1: -9, y1: 7, x2: 9, y2: 7 }, handBag);
    } else if (L.bag === 'handbag') {
      handBag = make('g', { display: 'none', 'stroke-width': 2 }, armR.lower);
      make('path', { d: 'M-4,4 Q0,-3 4,4', fill: 'none' }, handBag); // 손잡이
      make('path', { d: 'M-7,4 L7,4 L9,14 L-9,14 Z', fill: L.bagColor }, handBag);
    }
    if (handBag) bags.push(handBag);
    // 머리: 프로필 사진이 있으면 얼굴 가면처럼 둥글게 씌움
    const clipId = `face-${fam.id}`;
    make('circle', { cx: 0, cy: 14, r: 11 }, make('clipPath', { id: clipId }, make('defs', {}, svg)));
    make('circle', { cx: 0, cy: 14, r: 11, fill: SKIN, stroke: 'none' }, body); // 살색 얼굴
    // 사진이 없을 때 그리는 얼굴: 반짝이는 동그란 눈, 발그레한 볼, 웃는 입 (사진을 올리면 통째로 숨김)
    const smile = make('g', {}, body);
    for (const x of [-4, 4]) {
      make('ellipse', { cx: x, cy: 12.2, rx: 1.7, ry: 2.2, fill: INK, stroke: 'none' }, smile);
      make('circle', { cx: x + .6, cy: 11.3, r: .65, fill: '#fff', stroke: 'none' }, smile); // 눈 속 반짝임
      make('circle', { cx: x * 1.65, cy: 16.6, r: 1.9, fill: '#ff8fa3', opacity: .55, stroke: 'none' }, smile);
    }
    make('path', { d: 'M-3,16.6 Q0,19.6 3,16.6', 'stroke-width': 1.7 }, smile);
    const face = make('image', { x: -11, y: 3, width: 22, height: 22, 'clip-path': `url(#${clipId})`, preserveAspectRatio: 'xMidYMid slice', display: 'none' }, body);
    // 안경: 사진 얼굴 위에도 씀
    if (L.glasses !== 'none') {
      const g = make('g', { 'stroke-width': 1.2, fill: L.glasses === 'sun' ? '#212529' : 'none' }, body);
      for (const x of [-4.5, 4.5]) make('circle', { cx: x, cy: 12.5, r: 3.3 }, g);
      make('path', { d: 'M-1.2,12 Q0,11 1.2,12', fill: 'none' }, g);
    }
    // 머리카락 한·두·세 가닥 (pose 에서 흔들흔들)
    const strands = { tuft: [0], two: [-12, 12], three: [-22, 0, 22] }[L.hair];
    const tuft = strands && make('g', {}, body);
    if (strands) for (const a of strands) make('path', { d: 'M0,3.5 Q-3,-4 1,-8 Q4.5,-11 2,-14.5', stroke: HAIR, 'stroke-width': 2.2, fill: 'none', transform: `rotate(${a} 0 3.5)` }, tuft);
    if (L.hair === 'perm') { // 파마: 머리 둘레에 꼬불꼬불 동그라미
      for (let a = -200; a <= 20; a += 20) { const r = a * Math.PI / 180; make('circle', { cx: 12 * Math.cos(r), cy: 13 + 12 * Math.sin(r), r: 3.6, fill: HAIR, 'stroke-width': 1 }, body); }
    } else if (L.hair === 'part') { // 가르마: 왼쪽에서 갈라 오른쪽으로 넘긴 앞머리
      make('path', { d: 'M-12,15 Q-13,1 -4,1.8 Q-7,6 -12,15 Z M-3,1.6 Q13,1 12,15 Q7,5 -3,1.6 Z', fill: HAIR, stroke: INK, 'stroke-width': 1.5 }, body);
    } else if (['short', 'long', 'braid', 'pigtails'].includes(L.hair)) { // 앞머리: 이마를 덮는 머리 윗부분
      make('path', { d: 'M-12,15 Q-13,1 0,1.5 Q13,1 12,15 Q8,7 0,8 Q-8,7 -12,15 Z', fill: HAIR, stroke: INK, 'stroke-width': 1.5 }, body);
    }
    // 모자: 야구모자 / 머리 리본
    if (L.hat === 'cap') {
      make('path', { d: 'M-11,9 Q-11,-1 0,-1 Q11,-1 11,9 Z', ...crayonFill('#339af0'), 'stroke-width': 1.5 }, body);
      make('path', { d: 'M-13,9 Q0,13 13,9 Q0,6.5 -13,9 Z', fill: '#1971c2', 'stroke-width': 1.5 }, body); // 챙
    } else if (L.hat === 'bow') {
      make('path', { d: 'M7,2 L1,-2 L1,6 Z M7,2 L13,-2 L13,6 Z', fill: '#ff6b6b', 'stroke-width': 1.3 }, body);
      make('circle', { cx: 7, cy: 2, r: 1.8, fill: '#c92a2a', 'stroke-width': 1 }, body);
    }
    // 생일 왕관
    const crown = make('path', { d: 'M-9,4 L-10,-8 L-5,-2 L0,-11 L5,-2 L10,-8 L9,4 Z', fill: '#FFD43B', 'stroke-width': 2, display: 'none' }, body);
    const hit = make('rect', { x: -16, y: 0, width: 32, height: 108, fill: 'transparent' }, svg);
    hit.style.cssText = 'pointer-events:none;cursor:pointer';
    parent.append(svg);
    return { svg, hit, lookKey: JSON.stringify(look || {}), tuft, cape, body, armL, armR, legL, legR, h: fam.h, id: fam.id, fam, bags, handBag, face, smile, crown };
  }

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
    setLimb(f.armL, -6, SHOULDER - 1, 1, m.ls, m.le); // 어깨는 옷 가장자리에서
    setLimb(f.armR, 6, SHOULDER - 1, -1, m.rs, m.re);
    setLimb(f.legL, -3, HIP, 1, m.lh, -m.lk);
    setLimb(f.legR, 3, HIP, -1, m.rh, -m.rk);
    // 오른팔은 -(어깨+팔꿈치) 만큼, 몸은 tilt 만큼 돌아가 있으니 그만큼 되돌려야 가방이 곧게 늘어짐
    if (f.handBag) f.handBag.setAttribute('transform', `translate(0 15) rotate(${m.rs + m.re - m.tilt - (m.roll || 0)})`);
  }

  const show = (el, on) => el && el.setAttribute('display', on ? 'inline' : 'none');
  // 관리 화면 미리보기: box 안에 그 사람 졸라맨을 그려 제자리에서 손 흔들기. defaults: 기본 모습
  let previewFig = null;
  // 얼굴: 프로필 사진(face 'photo' 이고 사진이 있을 때) 또는 그린 졸라맨 얼굴
  const setFace = (f, photo, look) => {
    const use = !!photo && lookOf(f.id, look).face !== 'drawn';
    if (use) f.face.setAttribute('href', photo);
    show(f.face, use); show(f.smile, !use);
  };
  window.dancerPreview = (box, id, look, photo) => {
    box.replaceChildren();
    previewFig = figure(FAMILY.find(f => f.id === id), look, box);
    previewFig.svg.style.cssText = 'height:100%;aspect-ratio:1/2;overflow:visible';
    previewFig.bags.forEach(b => show(b, true));
    setFace(previewFig, photo, look);
    const tick = () => { if (!previewFig) return; pose(previewFig, MOVES.wave(performance.now() / 300)); requestAnimationFrame(tick); };
    if (!window.dancerPreview.running) { window.dancerPreview.running = true; tick(); }
    else pose(previewFig, MOVES.wave(0));
  };
  window.dancerPreview.defaults = id => lookOf(id, {});
  if (window.DANCERS_PREVIEW_ONLY) return; // 관리 화면: 춤추는 무대는 띄우지 않음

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
  window.updateDancers = ({ profiles = {}, holidays = {} }) => {
    const t = new Date(), pad = n => String(n).padStart(2, '0');
    const today = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
    const weekday = t.getDay() !== 0 && t.getDay() !== 6 && !holidays[today];
    let anyBirthday = false;
    for (const f of dancers) {
      const p = profiles[f.id] || {};
      if (JSON.stringify(p.look || {}) !== f.lookKey) restyle(f, p.look);
      setFace(f, p.photo, p.look);
      const bday = !!p.birth && p.birth.slice(5) === today.slice(5);
      anyBirthday ||= bday;
      show(f.crown, bday);
      const picked = !!(p.look && p.look.bag); // 직접 고른 가방은 주말에도 듦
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
    f.move = pick(Object.keys(MOVES));
    f.speed = !entering && Math.random() < .3 ? 0 : rand(35, 90);
    if (!entering && Math.random() < .25) f.dir *= -1;
    f.tempo = rand(5, 9);
    f.nextAt = now() + rand(1.5, 4);
  }

  dancers.forEach((f, i) => { f.phase = rand(0, 6); f.waiting = true; f.hold = 0; f.wakeAt = now() + i * rand(.5, 2); });

  // ---- 누르면 방귀를 뿡! 뀌며 제 키만큼 점프: 움츠렸다가 → 뿡과 함께 솟구쳐 → 포물선으로 내려와 → 착지하며 무릎을 굽힘 ----
  const CROUCH = .16, AIR = .95, LAND = .22, JUMP_H = 104; // JUMP_H: 졸라맨 키(발~정수리)만큼, 졸라맨 좌표 단위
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
  // 방귀 구름: 엉덩이 높이에서 뭉게뭉게 퍼지며 사라짐 (졸라맨 뒤에, 뛴 자리에 남음)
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
  const headAt = f => ({ x: f.x, y: (120 - 14 + (f.cur ? f.cur.bob : 0)) * scaleOf(f) });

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
    if (g.type === 'snow') { // 하늘에 두 팔을 휘저으며 주문 → 반짝반짝 → 눈이 펑펑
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
      if (!g.fired && s > 1.3) { g.fired = true; letItSnow(); }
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
        const k = scaleOf(f), from = { x: f.x + f.dir * 16 * k, y: (120 - 34) * k }, to = headAt(tgt);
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

  // 눈: 화면 위에서 하얀 눈송이가 살랑살랑 내림 (8초 동안 내리고, 다 떨어지면 사라짐)
  let snowCanvas = null, snowUntil = 0;
  function letItSnow() {
    snowUntil = performance.now() + 8000;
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
      if (ms < snowUntil) for (let i = 0; i < w / 400 * 60 * dt; i++) flakes.push({ x: rand(0, w), y: -10, r: rand(2, 5.5), vy: rand(40, 95), a: rand(10, 30), ph: rand(0, 6) });
      flakes = flakes.filter(fl => fl.y < h + 10);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 1.2;
      for (const fl of flakes) {
        fl.y += fl.vy * dt; fl.ph += dt * 1.5;
        ctx.beginPath(); ctx.arc(fl.x + fl.a * sin(fl.ph), fl.y, fl.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      if (ms < snowUntil || flakes.length) requestAnimationFrame(tick);
      else { cv.remove(); snowCanvas = null; }
    })(prev);
  }

  // ---- 가끔 2~4명이 나란히 서서 손잡고 춤추기 ----
  // 모이는 동안은 각자 자리(slotX)로 걸어가고, 다 모이면 같은 박자로 발을 구르며 함께 좌우로 흔들림
  const ARM1 = 16, ARM2 = 15;                                  // 위팔·아래팔 (limb 과 같은 길이)
  const scaleOf = f => stage.clientHeight * f.h / 120;         // 졸라맨 좌표 1 = 몇 px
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
    const gaps = members.slice(1).map((f, i) => { const a = members[i]; return (6 + .7 * (ARM1 + ARM2)) * (scaleOf(a) + scaleOf(f)); });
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
  const shoulderAt = (f, side) => { const k = scaleOf(f); return { x: f.x + side * 6 * k, y: (120 - (SHOULDER - 1) + f.cur.bob) * k }; };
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
