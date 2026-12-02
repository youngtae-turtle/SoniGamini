// 홈 화면 아래 30% 영역에서 졸라맨 가족 4명이 춤추며 왔다갔다 함 (장식용, 클릭은 그대로 통과)
(() => {
  const FAMILY = [
    { h: .88, outfit: 'dad', shirt: '#4dabf7', shorts: '#495057' }, // 아빠: 반팔·반바지 (점프할 여유를 남겨 영역보다 조금 작게)
    { h: .84, outfit: 'dress', dress: '#f783ac' },                   // 엄마: 원피스
    { h: .66, outfit: 'dress', dress: '#9775fa' },                   // 소은
    { h: .58, outfit: 'dress', dress: '#ffa94d' },                   // 가민
  ];
  const NS = 'http://www.w3.org/2000/svg', INK = '#4a3b2a';
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const sin = Math.sin, abs = Math.abs;

  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:30vh;pointer-events:none;overflow:hidden;z-index:5';
  document.body.append(stage);

  const make = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  };

  // 정면을 보는 졸라맨. 좌표계: 가운데 x=0, 키 120 (머리 위 4 ~ 발 106, 위아래로 뛸 여유 포함)
  // 팔 = 위팔(16) + 아래팔(15), 다리 = 허벅지(21) + 정강이(21). 관절마다 g 를 겹쳐서 팔꿈치·무릎이 따로 굽혀짐
  const SHOULDER = 32, HIP = 64;
  function limb(parent, upperLen, lowerLen, cloth) {
    const upper = make('g', {}, parent);
    make('line', { x1: 0, y1: 0, x2: 0, y2: upperLen }, upper);
    const lower = make('g', { transform: `translate(0 ${upperLen})` }, upper);
    make('line', { x1: 0, y1: 0, x2: 0, y2: lowerLen }, lower);
    if (cloth) make('rect', { ...cloth, 'stroke-width': 2, rx: 2 }, upper); // 반팔 소매·반바지 가랑이는 위팔·허벅지와 같이 움직임
    return { upper, lower, upperLen };
  }

  function figure(fam) {
    const svg = make('svg', { viewBox: '-30 0 60 120' });
    svg.style.cssText = `position:absolute;left:0;bottom:0;height:${fam.h * 100}%;aspect-ratio:1/2;overflow:visible;visibility:hidden`;
    const body = make('g', { stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, svg);
    const dad = fam.outfit === 'dad';
    const shortsLeg = dad && { x: -5, y: -2, width: 10, height: 12, fill: fam.shorts };
    const legL = limb(body, 21, 21, shortsLeg), legR = limb(body, 21, 21, shortsLeg);
    make('line', { x1: 0, y1: 24, x2: 0, y2: HIP }, body); // 몸통
    if (dad) {
      make('rect', { x: -9, y: HIP - 8, width: 18, height: 10, fill: fam.shorts, 'stroke-width': 2, rx: 2 }, body); // 반바지 허리
      make('path', { d: `M-8,${SHOULDER - 4} L8,${SHOULDER - 4} L9,${HIP - 6} L-9,${HIP - 6} Z`, fill: fam.shirt, 'stroke-width': 2 }, body); // 티셔츠
    } else {
      // 원피스: 어깨에서 무릎 위까지 퍼지는 모양 (다리는 치맛자락 아래로 나옴)
      make('path', { d: `M-6,${SHOULDER - 5} L6,${SHOULDER - 5} L8,${SHOULDER + 8} L18,${HIP + 14} Q0,${HIP + 18} -18,${HIP + 14} L-8,${SHOULDER + 8} Z`, fill: fam.dress, 'stroke-width': 2 }, body);
    }
    const sleeve = dad && { x: -4.5, y: -3, width: 9, height: 11, fill: fam.shirt };
    const armL = limb(body, 16, 15, sleeve), armR = limb(body, 16, 15, sleeve);
    make('circle', { cx: 0, cy: 14, r: 10, fill: '#fff' }, body);
    make('path', { d: 'M-4,16 Q0,20 4,16', 'stroke-width': 2 }, body); // 웃는 입
    stage.append(svg);
    return { svg, body, armL, armR, legL, legR, h: fam.h };
  }

  // 춤 동작: 위상 p 에서 관절 각도(도)와 몸 들썩임(bob)·기울기(tilt)
  // 어깨 ls/rs·엉덩이 lh/rh: 0 = 아래로 곧게, + = 바깥쪽으로 들어 올림
  // 팔꿈치 le/re: + = 바깥·위쪽으로 굽힘, - = 몸 쪽으로 (허리에 손)
  // 무릎 lk/rk: + = 정강이가 몸 가운데 쪽으로 굽음
  // 어깨는 140도까지만 (더 올리면 팔이 머리 뒤로 숨음)
  const MOVES = {
    walk:  p => ({ ls: 15 + 12 * sin(p), le: 15 + 10 * sin(p), rs: 15 - 12 * sin(p), re: 15 - 10 * sin(p),
                   lh: 6 + 8 * sin(p), lk: 12 * abs(sin(p)), rh: 6 - 8 * sin(p), rk: 12 * abs(sin(p + 1.6)), bob: 2 * abs(sin(p)), tilt: 0 }),
    wave:  p => ({ ls: 120 + 15 * sin(p), le: 30 + 35 * sin(p * 2), rs: 120 - 15 * sin(p), re: 30 - 35 * sin(p * 2),
                   lh: 10, lk: 15 * abs(sin(p)), rh: 10, rk: 15 * abs(sin(p)), bob: 3 * abs(sin(p)), tilt: 8 * sin(p) }),
    jump:  p => { const s = abs(sin(p)); return { ls: 50 + 85 * s, le: 40 * (1 - s), rs: 50 + 85 * s, re: 40 * (1 - s),
                   lh: 18 - 10 * s, lk: 45 * (1 - s), rh: 18 - 10 * s, rk: 45 * (1 - s), bob: 12 * s, tilt: 0 }; }, // 앉았다가 뛰어오름
    disco: p => ({ ls: 95 + 40 * sin(p), le: 10 + 20 * sin(p), rs: 45, re: -110, // 한 손은 하늘 찌르기, 한 손은 허리에
                   lh: 12 + 6 * sin(p), lk: 20 + 20 * sin(p), rh: 8, rk: 10, bob: 3 * abs(sin(p)), tilt: 10 * sin(p) }),
    twist: p => ({ ls: 60 + 25 * sin(p * 2), le: 80, rs: 60 - 25 * sin(p * 2), re: 80, // 팔꿈치 90도로 꺾고 흔들기
                   lh: 15 + 10 * sin(p), lk: 30 + 15 * sin(p), rh: 15 - 10 * sin(p), rk: 30 - 15 * sin(p), bob: 3 * abs(sin(p * 2)), tilt: 14 * sin(p) }),
    robot: p => { const a = sin(p) > 0 ? 1 : 0; return { ls: 90, le: a ? 90 : -90, rs: 90, re: a ? -90 : 90, // 각진 로봇 춤
                   lh: 10, lk: 10 * a, rh: 10, rk: 10 * (1 - a), bob: 2 * a, tilt: 0 }; },
  };

  // 왼쪽 관절은 + 회전(시계방향 = 바깥쪽), 오른쪽은 거울처럼 - 회전
  function setLimb(l, x, y, side, outer, bend) {
    l.upper.setAttribute('transform', `translate(${x} ${y}) rotate(${side * outer})`);
    l.lower.setAttribute('transform', `translate(0 ${l.upperLen}) rotate(${side * bend})`);
  }
  function pose(f, m) {
    f.body.setAttribute('transform', `translate(0 ${-m.bob}) rotate(${m.tilt} 0 ${HIP})`);
    setLimb(f.armL, -6, SHOULDER - 1, 1, m.ls, m.le); // 어깨는 옷 가장자리에서
    setLimb(f.armR, 6, SHOULDER - 1, -1, m.rs, m.re);
    setLimb(f.legL, -3, HIP, 1, m.lh, -m.lk);
    setLimb(f.legR, 3, HIP, -1, m.rh, -m.rk);
  }

  const dancers = FAMILY.map(figure);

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

  dancers.forEach((f, i) => { f.phase = rand(0, 6); f.waiting = true; f.wakeAt = now() + i * rand(.5, 2); });

  let last = now();
  function frame() {
    const t = now(), dt = Math.min(t - last, .1); // 탭을 다녀오면 한 번에 순간이동하지 않게
    last = t;
    for (const f of dancers) {
      if (f.waiting) { if (t >= f.wakeAt) enter(f); else continue; }
      if (t >= f.nextAt) change(f);
      f.x += f.dir * f.speed * dt;
      f.phase += f.tempo * dt;
      const w = widthOf(f);
      if ((f.dir > 0 && f.x > innerWidth + w) || (f.dir < 0 && f.x < -w)) { leave(f); continue; }
      f.svg.style.transform = `translateX(${f.x - w / 2}px) scaleX(${f.dir})`;
      pose(f, MOVES[f.move](f.phase));
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
