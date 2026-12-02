// 홈 화면 아래 30% 영역에서 졸라맨 가족 4명이 춤추며 왔다갔다 함 (장식용, 클릭은 그대로 통과)
(() => {
  const FAMILY = [
    // h: 영역 높이 대비 키 (왕관 쓰고 점프할 여유를 남겨 1보다 작게). bag: 평일에 드는 가방
    { id: 'dad', h: .8, outfit: 'dad', shirt: '#4dabf7', shorts: '#495057', bag: 'briefcase' }, // 아빠: 반팔·반바지, 서류가방
    { id: 'mom', h: .76, outfit: 'dress', dress: '#f783ac', bag: 'handbag', hair: 'long' },     // 엄마: 원피스, 손가방, 긴 머리
    { id: 'daughter1', h: .6, outfit: 'dress', dress: '#9775fa', bag: 'backpack', pack: '#ff6b6b', hair: 'braid' },   // 소은: 책가방, 한 갈래 땋은 머리
    { id: 'daughter2', h: .53, outfit: 'dress', dress: '#ffa94d', bag: 'backpack', pack: '#20c997', hair: 'pigtails' }, // 가민: 양갈래 땋은 머리
  ];
  const NS = 'http://www.w3.org/2000/svg', INK = '#4a3b2a';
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
    const id = `crayon-${color.slice(1)}`;
    if (!document.getElementById(id)) {
      const pat = make('pattern', { id, patternUnits: 'userSpaceOnUse', width: 6, height: 6, patternTransform: 'rotate(38)' }, defs);
      make('rect', { width: 6, height: 6, fill: mixHex(color, 255, .55) }, pat);
      make('line', { x1: -1, y1: 1.3, x2: 7, y2: 1.1, stroke: color, 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: .95 }, pat);
      make('line', { x1: -1, y1: 4.2, x2: 7, y2: 4.4, stroke: color, 'stroke-width': 1.7, 'stroke-linecap': 'round', opacity: .7 }, pat);
    }
    return { fill: `url(#${id})`, stroke: mixHex(color, 0, .3) };
  };
  const HAIR = '#4a2c17';
  // 땋은 머리: (x1,y1)에서 (x2,y2)까지 엇갈린 매듭 + 끝에 리본과 머리끝
  function braid(parent, x1, y1, x2, y2, ribbon) {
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
  function limb(parent, upperLen, lowerLen, cloth) {
    const upper = make('g', {}, parent);
    make('line', { x1: 0, y1: 0, x2: 0, y2: upperLen }, upper);
    const lower = make('g', { transform: `translate(0 ${upperLen})` }, upper);
    make('line', { x1: 0, y1: 0, x2: 0, y2: lowerLen }, lower);
    if (cloth) make('rect', { ...cloth, ...crayonFill(cloth.fill), 'stroke-width': 2, rx: 2 }, upper); // 반팔 소매·반바지 가랑이는 위팔·허벅지와 같이 움직임
    return { upper, lower, upperLen };
  }

  function figure(fam) {
    const svg = make('svg', { viewBox: '-30 0 60 120' });
    svg.style.cssText = `position:absolute;left:0;bottom:0;height:${fam.h * 100}%;aspect-ratio:1/2;overflow:visible;visibility:hidden`;
    const body = make('g', { stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, svg);
    const dad = fam.outfit === 'dad';
    const shortsLeg = dad && { x: -5, y: -2, width: 10, height: 12, fill: fam.shorts };
    const legL = limb(body, 21, 21, shortsLeg), legR = limb(body, 21, 21, shortsLeg);
    // 책가방: 몸 뒤에 있어서 양옆만 보이고, 어깨끈은 옷 위로 (평일에만 보임)
    // 긴 머리 뒷부분은 몸 뒤로
    if (fam.hair === 'long') make('path', { d: 'M-12,10 Q-15,30 -12,44 Q0,47 12,44 Q15,30 12,10 Q0,-1 -12,10 Z', fill: HAIR, stroke: INK, 'stroke-width': 1.5 }, body);
    const packBack = fam.bag === 'backpack' && make('rect', { x: -12, y: SHOULDER - 3, width: 24, height: 28, rx: 5, ...crayonFill(fam.pack), 'stroke-width': 2, display: 'none' }, body);
    make('line', { x1: 0, y1: 24, x2: 0, y2: HIP }, body); // 몸통
    if (dad) {
      make('rect', { x: -9, y: HIP - 8, width: 18, height: 10, ...crayonFill(fam.shorts), 'stroke-width': 2, rx: 2 }, body); // 반바지 허리
      make('path', { d: `M-8,${SHOULDER - 4} L8,${SHOULDER - 4} L9,${HIP - 6} L-9,${HIP - 6} Z`, ...crayonFill(fam.shirt), 'stroke-width': 2 }, body); // 티셔츠
    } else {
      // 원피스: 어깨에서 무릎 위까지 퍼지는 모양 (다리는 치맛자락 아래로 나옴)
      make('path', { d: `M-6,${SHOULDER - 5} L6,${SHOULDER - 5} L8,${SHOULDER + 8} L18,${HIP + 14} Q0,${HIP + 18} -18,${HIP + 14} L-8,${SHOULDER + 8} Z`, ...crayonFill(fam.dress), 'stroke-width': 2.5 }, body);
    }
    const packStraps = fam.bag === 'backpack' && make('path', { d: `M-5,${SHOULDER - 4} L-7,${SHOULDER + 14} M5,${SHOULDER - 4} L7,${SHOULDER + 14}`, stroke: fam.pack, 'stroke-width': 3, display: 'none' }, body);
    // 큰딸: 한 갈래로 땋아 왼쪽 어깨 앞으로 / 막내: 양쪽 귀 옆으로 두 갈래
    if (fam.hair === 'braid') braid(body, -9, 22, -11, 42, '#ffd43b');
    if (fam.hair === 'pigtails') { braid(body, -12, 15, -17, 31, '#ff6b6b'); braid(body, 12, 15, 17, 31, '#ff6b6b'); }
    const sleeve = dad && { x: -4.5, y: -3, width: 9, height: 11, fill: fam.shirt };
    const armL = limb(body, 16, 15, sleeve), armR = limb(body, 16, 15, sleeve);
    // 손에 든 가방: 오른손 끝에 매달려 팔을 어떻게 움직여도 아래로 늘어짐 (pose 에서 회전을 되돌림)
    let handBag = null;
    if (fam.bag === 'briefcase') {
      handBag = make('g', { display: 'none', 'stroke-width': 2 }, armR.lower);
      make('path', { d: 'M-3,2 L-3,-1 L3,-1 L3,2', fill: 'none' }, handBag); // 손잡이
      make('rect', { x: -9, y: 2, width: 18, height: 13, rx: 2, fill: '#8d5524' }, handBag);
      make('line', { x1: -9, y1: 7, x2: 9, y2: 7 }, handBag);
    } else if (fam.bag === 'handbag') {
      handBag = make('g', { display: 'none', 'stroke-width': 2 }, armR.lower);
      make('path', { d: 'M-4,4 Q0,-3 4,4', fill: 'none' }, handBag); // 손잡이
      make('path', { d: 'M-7,4 L7,4 L9,14 L-9,14 Z', fill: '#e64980' }, handBag);
    }
    // 머리: 프로필 사진이 있으면 얼굴 가면처럼 둥글게 씌움
    const clipId = `face-${fam.id}`;
    make('circle', { cx: 0, cy: 14, r: 11 }, make('clipPath', { id: clipId }, make('defs', {}, svg)));
    make('circle', { cx: 0, cy: 14, r: 11, fill: '#FFDDC1' }, body); // 살색 얼굴
    // 사진이 없을 때 그리는 얼굴: 반짝이는 동그란 눈, 발그레한 볼, 웃는 입 (사진을 올리면 통째로 숨김)
    const smile = make('g', {}, body);
    for (const x of [-4, 4]) {
      make('ellipse', { cx: x, cy: 12.2, rx: 1.7, ry: 2.2, fill: INK, stroke: 'none' }, smile);
      make('circle', { cx: x + .6, cy: 11.3, r: .65, fill: '#fff', stroke: 'none' }, smile); // 눈 속 반짝임
      make('circle', { cx: x * 1.65, cy: 16.6, r: 1.9, fill: '#ff8fa3', opacity: .55, stroke: 'none' }, smile);
    }
    make('path', { d: 'M-3,16.6 Q0,19.6 3,16.6', 'stroke-width': 1.7 }, smile);
    const face = make('image', { x: -11, y: 3, width: 22, height: 22, 'clip-path': `url(#${clipId})`, preserveAspectRatio: 'xMidYMid slice', display: 'none' }, body);
    make('circle', { cx: 0, cy: 14, r: 11, 'stroke-width': 3 }, body); // 얼굴 테두리
    // 아빠: 정수리에 머리카락 한 가닥 (pose 에서 흔들흔들)
    const tuft = dad && make('path', { d: 'M0,3.5 Q-3,-4 1,-8 Q4.5,-11 2,-14.5', stroke: HAIR, 'stroke-width': 2.2, fill: 'none' }, body);
    // 앞머리 (여자 셋): 이마를 덮는 머리 윗부분
    if (fam.hair) make('path', { d: 'M-12,15 Q-13,1 0,1.5 Q13,1 12,15 Q8,7 0,8 Q-8,7 -12,15 Z', fill: HAIR, stroke: INK, 'stroke-width': 1.5 }, body);
    // 생일 왕관
    const crown = make('path', { d: 'M-9,4 L-10,-8 L-5,-2 L0,-11 L5,-2 L10,-8 L9,4 Z', fill: '#FFD43B', 'stroke-width': 2, display: 'none' }, body);
    const hit = make('rect', { x: -16, y: 0, width: 32, height: 108, fill: 'transparent' }, svg);
    hit.style.cssText = 'pointer-events:none;cursor:pointer';
    stage.append(svg);
    return { svg, hit, tuft, body, armL, armR, legL, legR, h: fam.h, id: fam.id, packBack, packStraps, handBag, face, smile, crown };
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
  };

  // 왼쪽 관절은 + 회전(시계방향 = 바깥쪽), 오른쪽은 거울처럼 - 회전
  function setLimb(l, x, y, side, outer, bend) {
    l.upper.setAttribute('transform', `translate(${x} ${y}) rotate(${side * outer})`);
    l.lower.setAttribute('transform', `translate(0 ${l.upperLen}) rotate(${side * bend})`);
  }
  function pose(f, m) {
    f.body.setAttribute('transform', `translate(0 ${-m.bob}) rotate(${m.tilt} 0 ${HIP})`);
    if (f.tuft) { // 머리카락 한 가닥: 늘 살랑살랑 + 몸이 기울면 반대로, 높이 뛰면 더 크게 휘청
      const t = performance.now() / 1000;
      f.tuft.setAttribute('transform', `rotate(${22 * sin(t * 5) - m.tilt * .8 + Math.min(abs(m.bob), 60) * .4 * sin(t * 11)} 0 3.5)`);
    }
    setLimb(f.armL, -6, SHOULDER - 1, 1, m.ls, m.le); // 어깨는 옷 가장자리에서
    setLimb(f.armR, 6, SHOULDER - 1, -1, m.rs, m.re);
    setLimb(f.legL, -3, HIP, 1, m.lh, -m.lk);
    setLimb(f.legR, 3, HIP, -1, m.rh, -m.rk);
    // 오른팔은 -(어깨+팔꿈치) 만큼, 몸은 tilt 만큼 돌아가 있으니 그만큼 되돌려야 가방이 곧게 늘어짐
    if (f.handBag) f.handBag.setAttribute('transform', `translate(0 15) rotate(${m.rs + m.re - m.tilt})`);
  }

  const dancers = FAMILY.map(figure);

  // 홈 화면이 가족 정보를 불러오면 부름: 얼굴 사진, 생일 왕관·폭죽, 평일 가방
  // shortcut: 날짜는 이 함수가 불릴 때 기준, 페이지를 자정 넘어 켜 두면 새로고침해야 바뀜
  const show = (el, on) => el && el.setAttribute('display', on ? 'inline' : 'none');
  window.updateDancers = ({ profiles = {}, holidays = {} }) => {
    const t = new Date(), pad = n => String(n).padStart(2, '0');
    const today = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
    const weekday = t.getDay() !== 0 && t.getDay() !== 6 && !holidays[today];
    let anyBirthday = false;
    for (const f of dancers) {
      const p = profiles[f.id] || {};
      if (p.photo) f.face.setAttribute('href', p.photo);
      show(f.face, p.photo); show(f.smile, !p.photo);
      const bday = !!p.birth && p.birth.slice(5) === today.slice(5);
      anyBirthday ||= bday;
      show(f.crown, bday);
      show(f.handBag, weekday); show(f.packBack, weekday); show(f.packStraps, weekday);
    }
    if (anyBirthday) fireworks();
  };

  // 움직임 줄이기 설정이면 멈춘 채로 서 있기만
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
    ], { duration: 1300, easing: 'ease-out' }).onfinish = () => puff.remove();
  }
  function hop(f) {
    if (f.waiting || !f.cur || f.jumpAt != null) return;
    if (f.group) endGroup(); // 손잡고 있었으면 다 같이 손을 놓음
    f.jumpAt = now(); f.farted = false;
  }
  dancers.forEach(f => {
    f.hit.style.pointerEvents = 'all';
    f.hit.addEventListener('pointerdown', e => { e.preventDefault(); hop(f); });
  });

  // ---- 가끔 2~4명이 나란히 서서 손잡고 춤추기 ----
  // 모이는 동안은 각자 자리(slotX)로 걸어가고, 다 모이면 같은 박자로 발을 구르며 함께 좌우로 흔들림
  const ARM1 = 16, ARM2 = 15;                                  // 위팔·아래팔 (limb 과 같은 길이)
  const scaleOf = f => stage.clientHeight * f.h / 120;         // 졸라맨 좌표 1 = 몇 px
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const HOLD = p => ({ lh: 10 + 8 * sin(p), lk: 30 * Math.max(0, sin(p)), rh: 10 - 8 * sin(p), rk: 30 * Math.max(0, -sin(p)), bob: 3 * abs(sin(p)), tilt: 0 });
  let group = null, nextGroupAt = now() + rand(8, 15);

  function startGroup(t) {
    nextGroupAt = t + rand(15, 35);
    const mixed = dancers.slice().sort(() => Math.random() - .5);
    const up = mixed.filter(f => f.jumpAt == null); // 뛰고 있는 사람은 빼고
    const n = up.length >= 4 && Math.random() < .5 ? 4 : 2; // 2명 또는 4명 (3명은 없음)
    const members = [...up.filter(f => !f.waiting), ...up.filter(f => f.waiting)].slice(0, n); // 화면에 있는 사람 먼저
    if (members.length !== n) return;
    members.forEach(f => { if (f.waiting) enter(f); });
    members.sort((a, b) => a.x - b.x);
    // 이웃끼리 어깨 사이 = 양쪽 어깨폭 + 팔 길이의 70% 씩 (팔을 조금 굽혀 손이 닿는 거리)
    const gaps = members.slice(1).map((f, i) => { const a = members[i]; return (6 + .7 * (ARM1 + ARM2)) * (scaleOf(a) + scaleOf(f)); });
    const total = gaps.reduce((x, y) => x + y, 0), margin = Math.max(...members.map(widthOf));
    const cx = total + 2 * margin < innerWidth ? clamp(rand(.3, .7) * innerWidth, total / 2 + margin, innerWidth - total / 2 - margin) : innerWidth / 2;
    let x = cx - total / 2;
    members.forEach((f, i) => { if (i) x += gaps[i - 1]; f.slotX = x; });
    group = { members, phase: 0, sway: 0, formed: false, giveUpAt: t + 15 };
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
    return { x, y: lo <= hi ? lo + (hi - lo) * .25 : (a.y + b.y) / 2 };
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
    if (!group && t >= nextGroupAt) startGroup(t);
    if (group) {
      group.phase += 5 * dt;
      group.sway = 18 * sin(group.phase * .35);
      if (!group.formed && group.members.every(f => !f.waiting && abs(f.slotX - f.x) < 6)) { group.formed = true; group.endAt = t + rand(7, 12); }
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
      const target = f.group && f.group.formed ? { ...MOVES.walk(0), ...HOLD(f.group.phase) } : MOVES[f.move](f.phase);
      const walking = Math.min(Math.abs(f.vel) / 50, 1) * (1 - f.hold);
      if (walking > 0) { const wl = MOVES.walk(f.stride); for (const k of LEGS) target[k] += (wl[k] - target[k]) * walking; }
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
