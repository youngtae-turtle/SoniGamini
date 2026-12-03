// 홈 화면 아래 30% 영역에서 가족 4명이 춤추며 왔다갔다 함 (장식용, 클릭은 그대로 통과)
// 그림체: 큰 머리·반짝이는 눈의 대두(SD) 애니 캐릭터
(() => {
  // 꾸미기: 관리 화면에서 각자 고른 look(프로필에 저장)이 기본 모습 위에 덮임
  const BASE = { hair: 'short', hairColor: '#4a2c17', top: 'tshirt', topColor: '#ffffff', bottom: 'shorts', bottomColor: '#495057', shoes: 'sneakers', shoeColor: '#ffffff',
    face: 'photo', expr: 'smile', eyeColor: '#6b4226', hat: 'none', glasses: 'none', bag: 'none', bagColor: '#8d5524', item: 'none' };
  const FAMILY = [
    // h: 영역 높이 대비 키 (왕관 쓰고 점프할 여유를 남겨 1보다 작게). 기본 가방은 평일에만, 직접 고른 가방은 늘 듦
    { id: 'dad', h: .8, look: { shoes: 'hightop', bag: 'briefcase' } },                                                              // 아빠: 삐침 머리, 흰 반팔·반바지, 흰 농구화, 서류가방
    { id: 'mom', h: .76, look: { hair: 'long', top: 'dress', topColor: '#f783ac', shoes: 'flats', shoeColor: '#212529', bag: 'handbag', bagColor: '#e64980', eyeColor: '#7a4a2a' } }, // 엄마: 원피스, 검정 플랫, 손가방
    { id: 'daughter1', h: .6, look: { hair: 'braid', top: 'dress', topColor: '#9775fa', bag: 'backpack', bagColor: '#ff6b6b' } },   // 소은: 책가방, 한 갈래 땋은 머리
    { id: 'daughter2', h: .53, look: { hair: 'pigtails', top: 'dress', topColor: '#ffa94d', bag: 'backpack', bagColor: '#20c997', expr: 'open', eyeColor: '#7a4a2a' } }, // 가민: 양갈래
  ];
  const lookOf = (id, look) => ({ ...BASE, ...FAMILY.find(f => f.id === id).look, ...look });
  const NS = 'http://www.w3.org/2000/svg', INK = '#3d2b1f', SKIN = '#ffe3cc'; // 그림체: 대두(SD) 애니, 진한 갈색 테두리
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
  const O = (fill, w = 1.3) => ({ fill, stroke: INK, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }); // 테두리 있는 면
  // 테두리 있는 굵은 선: 진한 선을 깔고 그 위에 색 선
  const fat = (parent, d, color, w) => {
    make('path', { d, fill: 'none', stroke: INK, 'stroke-width': w + 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
    return make('path', { d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
  };
  const flip = d => d.replace(/(-?\d+\.?\d*),/g, (m, x) => (200 - x) + ','); // 머리 좌표(가운데 x=100)에서 좌우 뒤집기

  // 정면을 보는 캐릭터. 좌표계: 가운데 x=0, 키 120 (정수리 0 ~ 발 112). 머리가 몸만 한 대두
  // 머리는 너비 200 짜리 좌표(가운데 x=100)로 그려서 HEAD 로 줄여 붙임
  const HEAD = 'translate(0 -11.44) scale(.52) translate(-100 0)';
  const SHOULDER = 62, HIP = 82, SX = 8.5, NECK = 58; // SX: 어깨 관절이 가운데서 떨어진 거리
  const ARM1 = 11, ARM2 = 10, LEG1 = 13, LEG2 = 13;  // 위팔·아래팔, 허벅지·정강이
  // 팔다리: 관절마다 g 를 겹쳐서 팔꿈치·무릎이 따로 굽혀짐. cloth = 소매·바짓가랑이 {to, w, color}
  function limb(parent, upperLen, lowerLen, w, cloth, lowerCloth) {
    const line = (g, len, color, width) => make('line', { x1: 0, y1: 0, x2: 0, y2: len, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g);
    const sleeve = (c, g) => c && fat(g, `M0,${c.from ?? 0} L0,${c.to}`, c.color, c.w);
    const upper = make('g', {}, parent);
    line(upper, upperLen, INK, w + 2.4);
    const lower = make('g', { transform: `translate(0 ${upperLen})` }, upper);
    line(lower, lowerLen, INK, w + 2.4); line(lower, lowerLen, SKIN, w);
    sleeve(lowerCloth, lower);
    line(upper, upperLen, SKIN, w); // 위팔 살색을 아래팔 테두리 위에 덮어 팔꿈치에 금이 안 보이게
    sleeve(cloth, upper);
    return { upper, lower, upperLen };
  }
  const hand = (arm, w) => make('circle', { cx: 0, cy: ARM2, r: w * .75, ...O(SKIN, 1.1) }, arm.lower);

  // 신발: 정강이 끝에 붙어 다리와 같이 움직임
  function shoe(parent, kind, color) {
    const y = LEG2, g = make('g', {}, parent);
    if (kind === 'hightop') make('rect', { x: -3.4, y: y - 5, width: 6.8, height: 6, rx: 1.6, ...O(color, 1.1) }, g); // 발목까지
    const low = kind === 'flats' || kind === 'heels';
    make('path', { d: `M-4.6,${y + 3} Q-5,${y - (low ? 0 : 1.8)} 0,${y - (low ? .5 : 1.8)} Q5,${y - (low ? 0 : 1.8)} 4.8,${y + 3} Z`, ...O(color, 1.1) }, g);
    if (kind === 'heels') make('rect', { x: -.9, y: y + 3, width: 1.8, height: 2.2, fill: INK }, g); // 굽
    else if (kind === 'flats') make('circle', { cx: 0, cy: y + .6, r: .9, fill: mixHex(color, 255, .5) }, g); // 앞코 장식
    else make('path', { d: `M-4.5,${y + 1.6} h9.2`, stroke: INK, 'stroke-width': .8 }, g); // 밑창 선
  }

  // 상의. 원피스·코트는 흔들리도록 묶어서 돌려줌
  const LONG = ['dress', 'frill'];
  function torso(body, L) {
    const c = L.topColor, tee = `M-10,${NECK + 1} Q0,${NECK - 1} 10,${NECK + 1} L12,${HIP} L-12,${HIP} Z`;
    const thin = (d, g = body, w = .9) => make('path', { d, fill: 'none', stroke: INK, 'stroke-width': w, 'stroke-linecap': 'round' }, g);
    if (LONG.includes(L.top)) {
      const g = make('g', {}, body);
      if (L.top === 'frill') for (let x = -14; x <= 14; x += 4.7) make('circle', { cx: x, cy: HIP + 12.6 + 1.4 * (1 - (x / 17) ** 2), r: 2.5, ...O('#fff', .9) }, g); // 밑단 프릴
      make('path', { d: `M-8,${NECK} Q0,${NECK - 2} 8,${NECK} L10,${NECK + 8} L17,${HIP + 12} Q0,${HIP + 15} -17,${HIP + 12} L-10,${NECK + 8} Z`, ...O(c) }, g);
      make('path', { d: `M-4.5,${NECK - .5} L0,${NECK + 5} L4.5,${NECK - .5} Q0,${NECK - 2} -4.5,${NECK - .5} Z`, ...O('#fff', 1) }, g); // 흰 깃
      thin(`M-9.6,${NECK + 9} Q0,${NECK + 11} 9.6,${NECK + 9}`, g, .8); // 허리선
      if (L.top === 'frill') make('circle', { cx: 0, cy: NECK + 12, r: 2, ...O('#ffd43b', .9) }, g); // 가운데 보석
      return g;
    }
    if (L.top === 'coat') { // 탐정 코트: 무릎까지, 허리띠, 단추
      const g = make('g', {}, body);
      make('path', { d: `M-10,${NECK + 1} Q0,${NECK - 1} 10,${NECK + 1} L14,${HIP + 12} L-14,${HIP + 12} Z`, ...O(c) }, g);
      make('path', { d: `M-4,${NECK} L0,${NECK + 7} L4,${NECK} Z`, ...O('#fff', 1) }, g);
      thin(`M0,${NECK + 7} L0,${HIP + 12}`, g, .8);
      make('rect', { x: -11.5, y: HIP - 8, width: 23, height: 3, ...O(mixHex(c, 0, .35), .8) }, g); // 허리띠
      for (const y of [NECK + 10, NECK + 15]) for (const x of [-3, 3]) make('circle', { cx: x, cy: y, r: .9, fill: INK }, g);
      return g;
    }
    make('path', { d: tee, ...O(c) }, body);
    if (L.top === 'sailor') { // 세라복: 넓은 흰 깃 + 빨간 스카프
      make('path', { d: `M-9,${NECK} L0,${NECK + 10} L9,${NECK} L11.5,${NECK + 5} L0,${NECK + 15} L-11.5,${NECK + 5} Z`, ...O('#fff', 1) }, body);
      thin(`M-10,${NECK + 3.5} L0,${NECK + 12.5} L10,${NECK + 3.5}`, body, .7);
      make('path', { d: `M-3.5,${NECK + 11} L3.5,${NECK + 11} L0,${NECK + 18} Z`, ...O('#fa5252', .9) }, body);
    } else if (L.top === 'suspenders') { // 멜빵: 하의 색 끈 두 줄
      for (const x of [-5, 5]) { fat(body, `M${x},${NECK + 1} L${x * 1.1},${HIP - 2}`, L.bottomColor, 1.6); make('circle', { cx: x, cy: NECK + 15, r: .9, fill: '#ffd43b', stroke: INK, 'stroke-width': .5 }, body); }
      thin(`M-4,${NECK} Q0,${NECK + 3.5} 4,${NECK}`);
    } else if (L.top === 'overalls') { // 멜빵바지: 가슴판 + 주머니
      make('path', { d: `M-7,${NECK + 8} L7,${NECK + 8} L8,${HIP} L-8,${HIP} Z`, ...O(L.bottomColor, 1) }, body);
      for (const x of [-6, 6]) fat(body, `M${x * 1.1},${NECK + 1} L${x},${NECK + 9}`, L.bottomColor, 1.5);
      make('rect', { x: -3.5, y: NECK + 11, width: 7, height: 5, rx: 1, ...O(mixHex(L.bottomColor, 255, .25), .8) }, body);
      thin(`M-4,${NECK} Q0,${NECK + 3.5} 4,${NECK}`);
    } else if (L.top === 'jacket') { // 열린 재킷 사이로 흰 티
      make('path', { d: `M-3.5,${NECK} L3.5,${NECK} L3.5,${HIP} L-3.5,${HIP} Z`, ...O('#fff', 1) }, body);
      make('path', { d: `M-10,${NECK + 1} L-3.5,${NECK} L-3.5,${NECK + 10} Z M10,${NECK + 1} L3.5,${NECK} L3.5,${NECK + 10} Z`, ...O(mixHex(c, 0, .2), .9) }, body);
    } else thin(`M-4,${NECK} Q0,${NECK + 3.5} 4,${NECK}`); // 반팔 티·망토 안 티
  }
  // 소매: [위팔, 아래팔]. 원피스는 퍼프 소매, 재킷·코트는 손목까지
  function sleeves(top, color) {
    if (LONG.includes(top)) return [{ to: 3, w: 8.5, color }, null];
    if (top === 'jacket' || top === 'coat') return [{ to: ARM1, w: 6.8, color }, { to: ARM2 - 2.5, w: 6.4, color }];
    return [{ to: 5.5, w: 7, color }, null];
  }

  // 머리 (HEAD 좌표). back: 얼굴 뒤에 그릴 뒷머리, front: 앞머리 모양
  const BANGS = {
    std: 'M44,96 C38,20 162,20 156,96 L150,98 L146,70 L136,82 L126,62 L114,78 L104,58 L94,78 L82,62 L72,82 L62,68 L54,98 Z',
    blunt: 'M44,100 C38,20 162,20 156,100 L150,100 L148,74 Q100,80 52,74 L50,100 Z',
    spiky: 'M44,96 L36,62 L24,46 L46,44 L40,20 L66,30 L74,4 L94,24 L110,0 L120,26 L142,12 L144,40 L170,40 L162,62 L156,96 L150,98 L146,72 L136,84 L126,62 L114,80 L104,58 L94,80 L82,62 L72,84 L62,70 L54,98 Z',
  };
  function backHair(g, L, sway) {
    const H = L.hairColor, hp = d => make('path', { d, ...O(H, 2.5) }, g), dome = () => make('ellipse', { cx: 100, cy: 74, rx: 54, ry: 46, ...O(H, 2.5) }, g);
    const tie = (cx, cy, color) => make('circle', { cx, cy, r: 6, ...O(color, 2.2) }, g);
    switch (L.hair) {
      case 'long': sway(hp('M46,84 C40,22 160,22 154,84 L160,170 Q148,178 136,168 L132,140 L68,140 L64,168 Q52,178 40,170 Z'), 100, 60, .5); break;
      case 'hime': sway(hp('M46,84 C40,22 160,22 154,84 L158,180 L42,180 Z'), 100, 60, .4); break;
      case 'bob': hp('M42,84 C36,20 164,20 158,84 L160,128 Q150,136 140,128 L60,128 Q50,136 40,128 Z'); break;
      case 'braid': {
        hp('M46,84 C40,22 160,22 154,84 L156,128 Q100,140 44,128 Z');
        const b = make('g', {}, g);
        for (let i = 0; i < 6; i++) make('ellipse', { cx: 148 + i * 1.3, cy: 126 + i * 9, rx: 7.5 - i * .4, ry: 6, ...O(H, 2.5) }, b);
        make('circle', { cx: 155.5, cy: 178, r: 4, ...O('#ffd43b', 2) }, b);
        make('path', { d: 'M151,181 L156,194 L160,181 Z', ...O(H, 2.5) }, b);
        sway(b, 148, 120, 1.2);
        break;
      }
      case 'pigtails': case 'twintail': {
        const low = L.hair === 'pigtails';
        dome();
        for (const f of [d => d, flip]) {
          const tail = make('g', {}, g);
          make('path', { d: f(low ? 'M54,92 C22,100 16,150 32,174 C40,150 46,128 62,108 Z' : 'M56,52 C12,46 2,124 22,166 C30,130 40,98 64,74 Z'), ...O(H, 2.5) }, tail);
          const [x] = f(`${low ? 56 : 58},`).split(','), y = low ? 100 : 58;
          sway(tail, +x, y, 1.4);
          tie(+x, y, low ? '#ffd43b' : '#ff6b6b');
        }
        break;
      }
      case 'buns': for (const x of [52, 148]) make('circle', { cx: x, cy: 38, r: 19, ...O(H, 2.5) }, g); dome(); break;
      default: dome(); // short, spiky
    }
  }
  // 모자 (HEAD 좌표)
  function hat(g, kind) {
    const p = (d, fill, w = 2.5) => make('path', { d, ...O(fill, w) }, g);
    if (kind === 'ribbon') { p('M100,30 L68,14 L70,46 Z M100,30 L132,14 L130,46 Z', '#ff6b6b'); make('circle', { cx: 100, cy: 30, r: 7, ...O('#e03131', 2.5) }, g); }
    else if (kind === 'cap') { p('M50,56 C50,8 150,8 150,56 Z', '#339af0'); p('M40,58 Q100,72 160,58 Q100,46 40,58 Z', '#1971c2'); }
    else if (kind === 'straw') { make('ellipse', { cx: 100, cy: 42, rx: 68, ry: 13, ...O('#f3d9a4', 2.5) }, g); p('M64,42 C64,6 136,6 136,42 Z', '#f3d9a4'); p('M64,36 Q100,42 136,36 L136,42 Q100,48 64,42 Z', '#f06595', 2); }
    else if (kind === 'witch') { make('ellipse', { cx: 100, cy: 38, rx: 70, ry: 12, ...O('#3b5bdb', 2.5) }, g); p('M64,36 L110,-34 L136,36 Z', '#3b5bdb'); p('M66,30 L134,30 L136,36 L64,36 Z', '#ffd43b', 2); }
    else if (kind === 'beret') { make('ellipse', { cx: 100, cy: 32, rx: 60, ry: 20, ...O('#c9a27c', 2.5) }, g); p('M98,12 L100,4 L104,12', '#c9a27c'); }
    else if (kind === 'headband') fat(g, 'M46,68 Q100,40 154,68', '#fa5252', 9);
  }
  // 손에 든 것 (손 위치가 원점, 위로 곧게 세움)
  function item(parent, kind) {
    const g = make('g', { display: 'none' }, parent);
    if (kind === 'wand') { fat(g, 'M0,2 L0,-11', '#ffd43b', 1.4); make('path', { d: 'M0,-18 L1.6,-14.6 L5,-14 L2.4,-11.6 L3,-8 L0,-9.8 L-3,-8 L-2.4,-11.6 L-5,-14 L-1.6,-14.6 Z', ...O('#ff8cc6', .9) }, g); }
    else if (kind === 'magnifier') { fat(g, 'M0,2 L0,-5', '#8d5524', 1.6); make('circle', { cx: 0, cy: -9.5, r: 4.4, ...O('#d0ebff', 1.3) }, g); }
    else if (kind === 'icecream') { make('path', { d: 'M-2.8,-2.5 L2.8,-2.5 L0,4 Z', ...O('#f4c27a', .9) }, g); make('circle', { cx: 0, cy: -5, r: 3.6, ...O('#ffc9e3', .9) }, g); }
    else if (kind === 'balloon') { make('path', { d: 'M0,0 Q2,-8 0,-16', fill: 'none', stroke: INK, 'stroke-width': .6 }, g); make('ellipse', { cx: 0, cy: -21, rx: 5, ry: 6, ...O('#ff6b6b', 1) }, g); }
    else return null;
    return g;
  }

  function figure(fam, look, parent = stage) {
    const L = lookOf(fam.id, look), long = LONG.includes(L.top);
    // 흔들리는 것들: 치마·원피스·코트·긴 머리·땋은 머리가 몸 움직임보다 한 박자 늦게 살랑 (pose 에서 돌림)
    const sways = [], sway = (el, x, y, k) => el && sways.push({ el, x, y, k, ph: rand(0, 6) });
    const svg = make('svg', { viewBox: '-30 0 60 120' });
    svg.style.cssText = `position:absolute;left:0;bottom:0;height:${fam.h * 100}%;aspect-ratio:1/2;overflow:visible;visibility:hidden`;
    const body = make('g', {}, svg);
    // 슈퍼맨 망토: 날 때만 보이고 펄럭임 (몸 맨 뒤)
    const cape = make('path', { d: `M-8,${NECK} L8,${NECK} L16,${HIP + 14} Q8,${HIP + 9} 0,${HIP + 15} Q-8,${HIP + 9} -16,${HIP + 14} Z`, ...O('#fa5252'), display: 'none' }, body);
    backHair(make('g', { transform: HEAD }, body), L, sway);
    const bags = []; // 가방 그림들 (보이기·숨기기를 한 번에)
    // 책가방: 몸 뒤에 있어서 양옆만 보이고, 어깨끈은 옷 위로
    if (L.bag === 'backpack') bags.push(make('rect', { x: -13.5, y: NECK + 1, width: 27, height: 22, rx: 6, ...O(L.bagColor), display: 'none' }, body));
    // 마법사 망토 (옷): 몸 뒤로 길게
    if (L.top === 'cape') sway(make('path', { d: `M-9,${NECK} L9,${NECK} L18,${HIP + 15} Q0,${HIP + 18} -18,${HIP + 15} Z`, ...O(mixHex(L.topColor, 0, .35)) }, body), 0, NECK, .6);
    // 다리: 반바지는 무릎 위까지, 긴바지는 발목까지
    const pants = !long && L.bottom === 'pants', skirt = !long && L.bottom === 'skirt';
    const thigh = !long && !skirt && { from: -1, to: pants ? LEG1 + 1 : 8, w: 7.2, color: L.bottomColor };
    const shin = pants && { from: -1, to: LEG2 - 3, w: 6.6, color: L.bottomColor };
    const legL = limb(body, LEG1, LEG2, 5, thigh, shin), legR = limb(body, LEG1, LEG2, 5, thigh, shin);
    for (const leg of [legL, legR]) shoe(leg.lower, L.shoes, L.shoeColor);
    make('rect', { x: -3, y: NECK - 4, width: 6, height: 7, ...O(SKIN, 1) }, body); // 목
    if (skirt) { // 주름치마
      const s = make('g', {}, body);
      make('path', { d: `M-12,${HIP - 3} L12,${HIP - 3} L17,${HIP + 11} Q0,${HIP + 14} -17,${HIP + 11} Z`, ...O(L.bottomColor) }, s);
      for (const x of [-6, 0, 6]) make('path', { d: `M${x * .7},${HIP - 1} L${x},${HIP + 11.5}`, stroke: INK, 'stroke-width': .7 }, s);
      sway(s, 0, HIP - 3, .8);
    } else if (!long) make('rect', { x: -12, y: HIP - 3, width: 24, height: 6, rx: 1.5, ...O(L.bottomColor) }, body); // 바지 허리
    sway(torso(body, L), 0, NECK, .45); // 원피스·코트
    if (L.top === 'cape') make('circle', { cx: 0, cy: NECK + 1.5, r: 1.8, ...O('#ffd43b', .8) }, body); // 망토 단추
    if (L.bag === 'backpack') { const g = make('g', { display: 'none' }, body); for (const x of [-6, 6]) fat(g, `M${x},${NECK + 1} L${x * 1.15},${NECK + 16}`, mixHex(L.bagColor, 0, .2), 1.8); bags.push(g); }
    if (L.bag === 'shoulder') { // 어깨끈가방: 왼쪽 어깨에서 오른쪽 허리로 가로지르는 끈 + 작은 가방
      const g = make('g', { display: 'none' }, body);
      fat(g, `M-8,${NECK + 1} L9,${HIP - 4}`, mixHex(L.bagColor, 0, .3), 1.2);
      make('rect', { x: 5, y: HIP - 7, width: 11, height: 9, rx: 2, ...O(L.bagColor) }, g);
      make('path', { d: `M5,${HIP - 4} h11`, stroke: INK, 'stroke-width': .8 }, g);
      bags.push(g);
    }

    // 머리. 프로필 사진이 있으면 그린 얼굴·앞머리 대신 동그란 사진
    const head = make('g', { transform: HEAD }, body);
    const smile = make('g', {}, head); // 그린 얼굴 (사진을 쓰면 통째로 숨김)
    make('path', { d: 'M50,80 C50,36 150,36 150,80 C150,114 128,134 100,134 C72,134 50,114 50,80 Z', ...O(SKIN, 2.5) }, smile);
    for (const side of [-1, 1]) {
      const cx = 100 + side * 21, cy = 96;
      make('ellipse', { cx: 100 + side * 31, cy: 114, rx: 8, ry: 4.5, fill: '#ff8fa3', opacity: .55 }, smile); // 볼터치
      for (let i = -1; i <= 1; i++) make('path', { d: `M${100 + side * 31 + i * 4 - 1},116 l2,-4`, stroke: '#e8667f', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, smile);
      if (L.expr === 'wink' && side > 0) { make('path', { d: `M${cx - 10},${cy + 2} Q${cx},${cy - 10} ${cx + 10},${cy + 2}`, fill: 'none', stroke: INK, 'stroke-width': 3.6, 'stroke-linecap': 'round' }, smile); continue; }
      make('ellipse', { cx, cy, rx: 9.5, ry: 11.5, ...O('#fff', 1.5) }, smile);
      make('ellipse', { cx, cy: cy + 1, rx: 8, ry: 10.5, fill: L.eyeColor }, smile);
      make('ellipse', { cx, cy, rx: 4.2, ry: 5.8, fill: '#1d130c' }, smile);
      make('ellipse', { cx, cy: cy + 6.5, rx: 5, ry: 2.6, fill: '#fff', opacity: .35 }, smile);
      make('circle', { cx: cx - 3, cy: cy - 4.5, r: 3.3, fill: '#fff' }, smile);
      make('circle', { cx: cx + 3.5, cy: cy + 3, r: 1.5, fill: '#fff' }, smile);
      make('path', { d: `M${cx - 11},${cy - 6} Q${cx},${cy - 16} ${cx + 11},${cy - 6}`, fill: 'none', stroke: INK, 'stroke-width': 3.6, 'stroke-linecap': 'round' }, smile);
    }
    const mouth = { open: ['M94,117 Q100,127 106,117 Z', '#e03131'], cat: ['M92,116 Q96,121 100,116 Q104,121 108,116', 'none'] }[L.expr] || ['M95,118 Q100,122 105,118', 'none'];
    make('path', { d: mouth[0], ...O(mouth[1], 2) }, smile);
    make('path', { d: BANGS[{ spiky: 'spiky', bob: 'blunt', hime: 'blunt' }[L.hair] || 'std'], ...O(L.hairColor, 2.5) }, smile);
    if (L.hair === 'hime') for (const f of [d => d, flip]) make('path', { d: f('M44,96 L44,138 L58,138 L56,88 Z'), ...O(L.hairColor, 2.5) }, smile); // 옆머리
    if (L.hair !== 'spiky') make('path', { d: 'M70,42 Q100,30 130,42', fill: 'none', stroke: mixHex(L.hairColor, 255, .35), 'stroke-width': 5, 'stroke-linecap': 'round', opacity: .7 }, smile); // 머리 윤기
    const clipId = `face-${fam.id}`;
    make('circle', { cx: 100, cy: 84, r: 50 }, make('clipPath', { id: clipId }, make('defs', {}, svg)));
    const face = make('image', { x: 50, y: 34, width: 100, height: 100, 'clip-path': `url(#${clipId})`, preserveAspectRatio: 'xMidYMid slice', display: 'none' }, head);
    // 안경: 사진 얼굴 위에도 씀
    if (L.glasses === 'round' || L.glasses === 'sun') {
      const g = make('g', { stroke: INK, 'stroke-width': 3, fill: L.glasses === 'sun' ? '#212529' : 'none', 'fill-opacity': .9 }, head);
      for (const x of [79, 121]) make('circle', { cx: x, cy: 96, r: 15 }, g);
      make('path', { d: 'M94,94 Q100,89 106,94', fill: 'none' }, g);
    }
    hat(head, L.hat);
    // 삐침 머리(짧은 머리): pose 에서 살랑살랑
    const tuft = L.hair === 'short' && L.hat === 'none' ? make('g', {}, head) : null;
    if (tuft) make('path', { d: 'M98,30 C92,12 114,6 117,18 C111,12 103,16 105,30 Z', ...O(L.hairColor, 2.5) }, tuft);
    // 생일 왕관
    const crown = make('path', { d: 'M-9,4 L-10,-8 L-5,-2 L0,-11 L5,-2 L10,-8 L9,4 Z', ...O('#FFD43B'), display: 'none' }, body);

    // 팔은 머리 앞에 (번쩍 들어도 안 가려짐)
    const [sleeve, cuff] = sleeves(L.top, L.topColor);
    const armL = limb(body, ARM1, ARM2, 4.2, sleeve, cuff), armR = limb(body, ARM1, ARM2, 4.2, sleeve, cuff);
    // 손에 든 가방: 오른손 끝에 매달려 팔을 어떻게 움직여도 아래로 늘어짐 (pose 에서 회전을 되돌림)
    let handBag = null;
    if (L.bag === 'briefcase') {
      handBag = make('g', { display: 'none' }, armR.lower);
      make('path', { d: 'M-2.5,2 L-2.5,-.5 L2.5,-.5 L2.5,2', fill: 'none', stroke: INK, 'stroke-width': 1.2 }, handBag); // 손잡이
      make('rect', { x: -6.5, y: 2, width: 13, height: 9, rx: 1.5, ...O(L.bagColor, 1.1) }, handBag);
      make('path', { d: 'M-6.5,5.5 h13', stroke: INK, 'stroke-width': .8 }, handBag);
    } else if (L.bag === 'handbag') {
      handBag = make('g', { display: 'none' }, armR.lower);
      make('path', { d: 'M-3,4 Q0,-2.5 3,4', fill: 'none', stroke: INK, 'stroke-width': 1.1 }, handBag);
      make('path', { d: 'M-5,3.5 L5,3.5 L4,10 L-4,10 Z', ...O(L.bagColor, 1.1) }, handBag);
    }
    if (handBag) bags.push(handBag);
    const held = item(armL.lower, L.item); // 왼손에 든 것 (요술봉·돋보기 등)
    show(held, true);
    hand(armL, 4.2); hand(armR, 4.2);
    const hit = make('rect', { x: -26, y: 0, width: 52, height: 112, fill: 'transparent' }, svg);
    hit.style.cssText = 'pointer-events:none;cursor:pointer';
    parent.append(svg);
    return { svg, hit, lookKey: JSON.stringify(look || {}), tuft, cape, body, armL, armR, legL, legR, h: fam.h, id: fam.id, fam, sways, bags, handBag, held, face, smile, crown };
  }

  // 춤 동작: 위상 p 에서 관절 각도(도)와 몸 들썩임(bob)·기울기(tilt)
  // 어깨 ls/rs·엉덩이 lh/rh: 0 = 아래로 곧게, + = 바깥쪽으로 들어 올림
  // 팔꿈치 le/re: + = 바깥·위쪽으로 굽힘, - = 몸 쪽으로 (허리에 손)
  // 무릎 lk/rk: + = 정강이가 몸 가운데 쪽으로 굽음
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
      f.tuft.setAttribute('transform', `rotate(${22 * sin(t * 5) - m.tilt * .8 + Math.min(abs(m.bob), 60) * .4 * sin(t * 11)} 102 30)`);
    }
    if (f.sways.length) { // 몸이 기울면 반대로 + 늘 살랑살랑 + 들썩이는 만큼 조금 더
      const t = performance.now() / 1000;
      for (const w of f.sways) w.el.setAttribute('transform', `rotate(${w.k * (-.7 * m.tilt + 3 * sin(t * 3.2 + w.ph) + Math.min(abs(m.bob), 20) * .25 * sin(t * 9 + w.ph))} ${w.x} ${w.y})`);
    }
    setLimb(f.armL, -SX, SHOULDER - 1, 1, m.ls, m.le); // 어깨는 옷 가장자리에서
    setLimb(f.armR, SX, SHOULDER - 1, -1, m.rs, m.re);
    setLimb(f.legL, -4.5, HIP, 1, m.lh, -m.lk);
    setLimb(f.legR, 4.5, HIP, -1, m.rh, -m.rk);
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
  const headAt = f => ({ x: f.x, y: (120 - 32 + (f.cur ? f.cur.bob : 0)) * scaleOf(f) });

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
        const k = scaleOf(f), from = { x: f.x + f.dir * 16 * k, y: (120 - SHOULDER) * k }, to = headAt(tgt);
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
    // 이웃끼리 어깨 사이 = 양쪽 어깨폭 + 팔 길이의 80% 씩 (큰 머리끼리 너무 겹치지 않게)
    const gaps = members.slice(1).map((f, i) => { const a = members[i]; return (SX + .8 * (ARM1 + ARM2)) * (scaleOf(a) + scaleOf(f)); });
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
