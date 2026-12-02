// 홈 화면 아래 20% 영역에서 졸라맨 가족 4명이 춤추며 왔다갔다 함 (장식용, 클릭은 그대로 통과)
(() => {
  const FAMILY = [
    { h: .88, skirt: null },        // 아빠 (점프할 여유를 남겨 영역보다 조금 작게)
    { h: .84, skirt: '#f783ac' },   // 엄마
    { h: .66, skirt: '#9775fa' },   // 소은
    { h: .58, skirt: '#ffa94d' },   // 가민
  ];
  const NS = 'http://www.w3.org/2000/svg', INK = '#4a3b2a';
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:20vh;pointer-events:none;overflow:hidden;z-index:5';
  document.body.append(stage);

  const make = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  };

  // 정면을 보는 졸라맨. 좌표계: 가운데 x=0, 키 120 (머리 위 0 ~ 발 106, 위아래로 뛸 여유 포함)
  function figure({ h, skirt }) {
    const svg = make('svg', { viewBox: '-30 0 60 120' });
    svg.style.cssText = `position:absolute;left:0;bottom:0;height:${h * 100}%;aspect-ratio:1/2;overflow:visible;visibility:hidden`;
    const body = make('g', { stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round', fill: 'none' }, svg);
    const leg = () => { const g = make('g', {}, body); make('line', { x1: 0, y1: 0, x2: 0, y2: 40 }, g); return g; };
    const legL = leg(), legR = leg();
    make('line', { x1: 0, y1: 24, x2: 0, y2: 66 }, body);
    if (skirt) make('polygon', { points: '-4,52 4,52 17,80 -17,80', fill: skirt, 'stroke-linejoin': 'round' }, body);
    const arm = () => { const g = make('g', {}, body); make('line', { x1: 0, y1: 0, x2: 0, y2: 28 }, g); return g; };
    const armL = arm(), armR = arm();
    make('circle', { cx: 0, cy: 14, r: 10, fill: '#fff' }, body);
    make('path', { d: 'M-4,16 Q0,20 4,16', 'stroke-width': 2 }, body); // 웃는 입
    stage.append(svg);
    return { svg, body, armL, armR, legL, legR, h, skirt };
  }

  // 춤 동작: 위상 p 에서 팔·다리 각도(도, 0 = 아래로 곧게, 왼팔·왼다리는 + 가 바깥쪽)와 몸 들썩임·기울기
// 팔은 145도까지만 (더 올리면 머리 뒤로 숨음)
  const MOVES = {
    walk:  p => ({ la: 20 + 15 * Math.sin(p), ra: 20 - 15 * Math.sin(p), ll: 8 + 10 * Math.sin(p), rl: 8 - 10 * Math.sin(p), bob: 2 * Math.abs(Math.sin(p)), tilt: 0 }),
    wave:  p => ({ la: 125 + 20 * Math.sin(p), ra: 125 - 20 * Math.sin(p), ll: 10, rl: 10, bob: 2 * Math.abs(Math.sin(p)), tilt: 8 * Math.sin(p) }),
    jump:  p => { const s = Math.abs(Math.sin(p)); return { la: 60 + 80 * s, ra: 60 + 80 * s, ll: 5 + 20 * s, rl: 5 + 20 * s, bob: 12 * s, tilt: 0 }; },
    disco: p => ({ la: 90 + 50 * Math.sin(p), ra: 90 - 50 * Math.sin(p), ll: 12 + 8 * Math.sin(p), rl: 12 - 8 * Math.sin(p), bob: 3 * Math.abs(Math.sin(p)), tilt: 10 * Math.sin(p) }),
    twist: p => ({ la: 70 + 30 * Math.sin(p * 2), ra: 70 - 30 * Math.sin(p * 2), ll: 15 + 10 * Math.sin(p), rl: 15 - 10 * Math.sin(p), bob: 3 * Math.abs(Math.sin(p * 2)), tilt: 14 * Math.sin(p) }),
  };

  function pose(f, m) {
    f.body.setAttribute('transform', `translate(0 ${-m.bob}) rotate(${m.tilt} 0 66)`);
    f.armL.setAttribute('transform', `translate(-1 34) rotate(${m.la})`);
    f.armR.setAttribute('transform', `translate(1 34) rotate(${-m.ra})`);
    f.legL.setAttribute('transform', `translate(-1 66) rotate(${m.ll})`);
    f.legR.setAttribute('transform', `translate(1 66) rotate(${-m.rl})`);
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
