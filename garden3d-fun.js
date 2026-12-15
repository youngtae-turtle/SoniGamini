// ===== 비밀 정원 놀이 10가지 (액션 버튼으로): garden3d-play.js 가 gardenFunBuild·gardenFunOpen·funSync·funBall·funCtx·gardenFunFrame 을 부름 =====
// 1 공 차기 (혼자면 가족이 차서 돌려줌, 같이 접속이면 gardenBall 로 모두 같은 공)   2 물뿌리개를 들고 꽃에 물 주기
// 3 꽃밭에서 꽃 꺾어 꽃다발 (5송이)   4 들고 있는 것을 가족에게 선물 (같이 접속이면 gardenWorld/gifts/<받는 사람>)
// 5 분수에 동전 던지고 소원 (gardenWorld/wishes, 정자 게시판에 하루)   6 연못 오리 먹이 (gardenWorld/ducks, 10번마다 오리가 한 마리씩 늘어남)
// 7 그네·시소 (앉는 자리라 같이 접속이면 가족에게도 보임, 혼자 시소에 앉으면 가족이 와서 앉음)   8 숨바꼭질 (혼자 정원: 가족이 나무 뒤에 숨음)
// 9 밤 모닥불: 마시멜로 굽기, 통나무에 앉으면 가족이 모여 노래   10 겨울 눈사람·여름 모래성 (gardenWorld/builds, 그달 동안 남음)
const BEDS = [[13, 13], [-13, 13], [13, -13], [-13, -13]], FIRE = [7.5, -18], SWING = [-20, 6], SAW = [-22, -6], GAZEBO = [0, -30];
const fs = { ball: { vx: 0, vy: 0, vz: 0, y: 0, gone: 0 }, ballT: 0, seek: null, ducks: [], fed: 0, fedShown: -1, wishes: {}, builds: {}, buildMesh: {}, parts: [], coins: [], giftSeen: {}, sawA: 0, fetchAt: 0, fetcher: null, campAt: 0, feedAt: 0 };
const kstMonth = () => kstDay().slice(0, 7);
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bedNear = p => BEDS.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 7.6);
const npcs = () => Object.values(gd.people).filter(q => q.id !== ctrl && !gd.live);
const buildKind = () => gd.season === 'winter' ? 0 : gd.season === 'summer' ? 1 : null;
const ball = () => gp.toys[0];

// ----- 만들기 -----
function gardenFunBuild() {
  const T = gd.T, wood = '#c8955f', hitM = new T.MeshBasicMaterial({ visible: false });
  gp.zones = [[...SWING, 4], [...SAW, 3.4], [...FIRE, 3.6]]; // 꽃·장식을 놓지 못하는 곳
  // 그네 둘: 기둥 + 가로대, 줄에 매달린 의자 (자리 face: +x 를 봄)
  const sg = new T.Group(); sg.position.set(SWING[0], 0, SWING[1]); gd.scene.add(sg);
  for (const z of [-2.6, 2.6]) for (const x of [-.9, .9]) { const l = pmesh(sg, pgeo('swleg', () => new T.CylinderGeometry(.07, .09, 3.4, 6)), '#e8590c', x * .5, 1.6, z); l.rotation.z = -x * .28; gd.blocks.push([SWING[0] + x, SWING[1] + z, .25]); }
  const bar = pmesh(sg, pgeo('swbar', () => new T.CylinderGeometry(.07, .07, 5.6, 8)), '#e8590c', 0, 3.15, 0); bar.rotation.x = Math.PI / 2;
  const swHit = pmesh(sg, pgeo('swhit', () => new T.BoxGeometry(1.6, 1.6, 4.4)), hitM, 0, .8, 0); gd.seatMeshes.push(swHit);
  for (const z of [-1.2, 1.2]) {
    const pv = new T.Group(); pv.position.set(0, 3.1, z); sg.add(pv);
    for (const dz of [-.3, .3]) pmesh(pv, pgeo('rope', () => new T.CylinderGeometry(.015, .015, 2.3, 4)), '#d9c7a5', 0, -1.15, dz);
    pmesh(pv, pgeo('swseat', () => new T.BoxGeometry(.5, .07, .72)), wood, 0, -2.33, 0);
    gd.seats.push({ x: SWING[0], z: SWING[1] + z, y: .75, face: Math.PI / 2, hit: swHit, swing: pv, a: 0 });
  }
  // 시소: 가운데 받침 + 판, 양 끝 손잡이 (자리는 서로 마주 봄)
  const ss = new T.Group(); ss.position.set(SAW[0], 0, SAW[1]); gd.scene.add(ss); gd.blocks.push([SAW[0], SAW[1], .45]);
  pmesh(ss, pgeo('sawbase', () => new T.CylinderGeometry(.08, .45, .55, 4)), '#4dabf7', 0, .27, 0);
  fs.plank = new T.Group(); fs.plank.position.y = .55; ss.add(fs.plank);
  pmesh(fs.plank, pgeo('plank', () => new T.BoxGeometry(4.6, .1, .42)), '#ffd43b', 0, 0, 0);
  for (const e of [-1, 1]) { const h = pmesh(fs.plank, pgeo('sawh', () => new T.CylinderGeometry(.04, .04, .5, 6)), '#e03131', e * 1.6, .25, 0); h.castShadow = false; }
  const sawHit = pmesh(ss, pgeo('sawhit', () => new T.BoxGeometry(4.8, 1.2, 1.2)), hitM, 0, .6, 0); gd.seatMeshes.push(sawHit);
  for (const e of [-1, 1]) gd.seats.push({ x: SAW[0] + e * 2, z: SAW[1], y: .62, face: e < 0 ? Math.PI / 2 : -Math.PI / 2, hit: sawHit, saw: e });
  // 모닥불: 돌 고리, 장작, 불꽃(밤에만), 둘러앉는 통나무 셋
  const fg = new T.Group(); fg.position.set(FIRE[0], 0, FIRE[1]); gd.scene.add(fg); gd.blocks.push([FIRE[0], FIRE[1], .9]);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; pmesh(fg, pgeo('fstone', () => new T.IcosahedronGeometry(.2, 0)), '#868e96', Math.cos(a) * .75, .1, Math.sin(a) * .75); }
  for (const a of [.4, 2]) { const l = pmesh(fg, pgeo('flog', () => new T.CylinderGeometry(.09, .09, 1.1, 6)), '#6b4423', 0, .18, 0); l.rotation.set(Math.PI / 2, a, 0); }
  fs.flames = new T.Group(); fg.add(fs.flames);
  [['#ff922b', .42, 1.1], ['#ffd43b', .26, .75], ['#ff6b6b', .3, .85]].forEach(([c, r, h], i) => { const f = new T.Mesh(pgeo('flame' + i, () => new T.ConeGeometry(r, h, 7)), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .9 })); f.position.set((i - 1) * .12, h / 2 + .2, (i % 2) * .1); fs.flames.add(f); });
  fs.fireLight = new T.PointLight('#ff9a3c', 0, 14, 1.6); fs.fireLight.position.set(FIRE[0], 1.4, FIRE[1]); gd.scene.add(fs.fireLight);
  const fHit = pmesh(fg, pgeo('firehit', () => new T.CylinderGeometry(3, 3, 1, 12)), hitM, 0, .5, 0); gd.seatMeshes.push(fHit);
  for (const a of [-.6, 1.5, 3.6]) {
    const x = Math.cos(a) * 2.2, z = Math.sin(a) * 2.2, lg = pmesh(fg, pgeo('seatlog', () => new T.CylinderGeometry(.24, .24, 1.3, 8)), '#8a6a4f', x, .24, z); lg.rotation.set(0, -a, Math.PI / 2);
    gd.seats.push({ x: FIRE[0] + x, z: FIRE[1] + z, y: .5, face: Math.atan2(-x, -z), hit: fHit, camp: true });
  }
  // 오리 여덟 (먹이를 줄수록 늘어남)
  fs.ducks = Array.from({ length: 8 }, (_, i) => {
    const g = new T.Group(); gd.scene.add(g);
    const b = pmesh(g, pgeo('dbody', () => new T.SphereGeometry(.28, 10, 8)), i % 4 === 3 ? '#c8955f' : '#fffdf6', 0, .12, 0); b.scale.set(1, .75, 1.35);
    pmesh(g, pgeo('dhead', () => new T.SphereGeometry(.16, 10, 8)), i % 4 === 3 ? '#2f9e44' : '#fffdf6', 0, .42, .3);
    const bk = pmesh(g, pgeo('dbeak', () => new T.ConeGeometry(.06, .16, 6)), '#ff922b', 0, .4, .48); bk.rotation.x = Math.PI / 2;
    for (const sd of [-1, 1]) pmesh(g, pgeo('deye', () => new T.SphereGeometry(.025, 6, 4)), '#212529', sd * .09, .47, .4);
    const a = i * 2.3, d = { g, x: 28 + Math.cos(a) * 2.5, z: Math.sin(a) * 2.5, tx: 0, tz: 0, next: 0, face: a };
    g.visible = false; return d;
  });
}
function gardenFunOpen() {
  if (fs.seek) for (const h of fs.seek.hiders) { h.q.next = performance.now(); h.q.nextTalk = performance.now() + 5000; }
  fs.seek = null; fs.fetcher = null; fs.ball.vx = fs.ball.vy = fs.ball.vz = 0; fs.ball.y = 0; fs.ball.gone = 0;
  if (!gd.db) { fs.fed = +localStorage.getItem('garden:fed') || 0; fs.wishes = JSON.parse(localStorage.getItem('garden:wishes') || '{}'); }
  updateDucks(true);
}

// ----- 같이 접속: gardenWorld (소원·선물·오리·눈사람) 과 공 -----
function funSync(v) {
  fs.wishes = v.wishes || {}; fs.fed = (v.ducks && v.ducks.n) | 0; updateDucks(); drawBoard();
  const old = Date.now() - 3 * 864e5;
  for (const [id, w] of Object.entries(fs.wishes)) if (w.by === me() && w.at < old) gd.db.remove('gardenWorld/wishes/' + id).catch(() => {}); // 지난 소원은 쓴 사람이 정리
  const mon = kstMonth(), now = v.builds || {};
  for (const [id, o] of Object.entries(now)) if (o.m !== mon && o.by === me()) gd.db.remove('gardenWorld/builds/' + id).catch(() => {}); // 지난달 눈사람은 만든 사람이 정리
  for (const id of Object.keys(fs.buildMesh)) if (!now[id] || now[id].m !== mon) { gd.scene.remove(fs.buildMesh[id].g); delete fs.buildMesh[id]; }
  for (const [id, o] of Object.entries(now)) {
    if (o.m !== mon) continue; const key = JSON.stringify(o), had = fs.buildMesh[id]; if (had && had.key === key) continue;
    if (had) gd.scene.remove(had.g); const g = buildMesh(o); g.position.set(o.x, 0, o.z); g.rotation.y = o.r || 0; gd.scene.add(g); fs.buildMesh[id] = { key, g };
  }
  fs.builds = Object.fromEntries(Object.entries(now).filter(([, o]) => o.m === mon));
  for (const [id, gf] of Object.entries((v.gifts || {})[me()] || {})) { // 나에게 온 선물
    if (fs.giftSeen[id]) continue; fs.giftSeen[id] = 1;
    gardenMsg(`🎁 ${memberName(gf.from)}의 선물: ${gf.item}! 💖`, 6000); gardenBeep(990);
    const d = gp.dex || emptyDex(); saveDex('gift/' + gf.from, ((d.gift || {})[gf.from] | 0) + 1);
    if (gf.item === '꽃다발' && !gp.hold && gd.people[ctrl]) { const g = bouquetMesh(5); holdMesh(g, gd.people[ctrl], 'flower'); gp.hold = { type: 'bouquet', name: '꽃다발', n: 5, g }; gp.ctxKey = ''; }
    gd.db.remove(`gardenWorld/gifts/${me()}/${id}`).catch(() => {});
  }
}
function funBall(v) { // 가족이 찬 공
  if (!v || v.by === me() || v.t <= fs.ballT) return; fs.ballT = v.t;
  const b = ball(); if (!b || gp.hold && gp.hold.toy === b) return;
  b.g.position.set(v.x, 0, v.z); Object.assign(fs.ball, { vx: v.vx, vy: v.vy, vz: v.vz, y: .01, gone: 0 });
}

// ----- 상황 버튼: first 는 들기·놓기보다 먼저, more 는 뒤에 -----
function funCtx(list, me3, phase) {
  const h = gp.hold, now = performance.now();
  if (phase === 'first') {
    if (fs.seek && fs.seek.phase === 'seek') { const hd = fs.seek.hiders.find(x => !x.found && dist2(x.q, me3) < 2.8); if (hd) list.push([`👀 ${memberName(hd.q.id)} 찾았다!`, () => foundHider(hd)]); }
    if (h && h.type === 'mallow') list.push([`😋 마시멜로 먹기 · ${mallowState(h.roast)[0]}`, eatMallow]);
    if (h && h.type === 'bouquet' && h.n < 5 && gd.season !== 'winter' && bedNear(me3)) list.push([`🌷 꽃 한 송이 더 (${h.n}/5)`, pickFlower]);
    if (h && !h.busy && h.type !== 'decor') {
      const q = Object.values(gd.people).filter(q => q.id !== ctrl && q.spr.visible && (!gd.live || q.live) && !(fs.seek && fs.seek.phase !== 'done')).map(q => [q, dist2(q, me3)]).filter(([, d]) => d < 2.4).sort((a, b) => a[1] - b[1])[0];
      if (q) list.push([`🎁 ${memberName(q[0].id)}에게 ${h.name} 주기`, () => give(q[0])]);
    }
    if (h && h.type === 'toy' && h.toy.i === 2) {
      const pl = Object.entries(gp.plants).map(([id, o]) => [id, o, Math.hypot(o.v.x - me3.x, o.v.z - me3.z)]).filter(([, , d]) => d < 2).sort((a, b) => a[2] - b[2])[0];
      if (pl) { const [id, o] = pl, st = stageOf(o.v); list.push([`🚿 물 주기 · ${memberName(o.v.by)}의 ${PLANTS[o.v.k][0]} ${st >= 3 ? '🌸' : `${st}/3`}`, () => { spray(); water(id); }]); }
      else if (bedNear(me3)) list.push(['🚿 꽃밭에 물 주기', () => { spray(); say(me3, gd.season === 'winter' ? '눈 위에 물을…? ❄' : '촉촉~ 🌸', 1800); }]);
    }
    const b = ball(); if (b && !(h && h.toy === b) && !(fs.ball.gone > now) && dist2(b.g.position, me3) < 1.5) list.push(['⚽ 공 차기', () => kick(me3)]);
    return;
  }
  if (!(h && h.type === 'toy' && h.toy.i === 2) && Object.values(gp.plants).some(o => Math.hypot(o.v.x - me3.x, o.v.z - me3.z) < 1.9)) list.push(['💧 물 주기 (물뿌리개 필요)', () => gardenMsg('🚿 물뿌리개를 들고 와서 물을 줘요 · 분수 동쪽에 있어요')]);
  if (night && !h && Math.hypot(me3.x - FIRE[0], me3.z - FIRE[1]) < 3.6) list.push(['🍡 마시멜로 굽기', startMallow]);
  if (gd.season !== 'winter' && !h && bedNear(me3)) list.push(['🌷 꽃 꺾기 (0/5)', pickFlower]);
  const fd = Math.hypot(me3.x, me3.z); if (fd > 4.3 && fd < 6.8) list.push(['🪙 동전 던지고 소원 빌기', wishPanel]);
  const pd = Math.hypot(me3.x - POND[0], me3.z - POND[1]); if (pd > 5.3 && pd < 8.5) list.push(['🍞 오리 먹이 주기', feedDucks]);
  if (!gd.live && !fs.seek && Math.hypot(me3.x - GAZEBO[0], me3.z - GAZEBO[1]) < 5.5) list.push(['🙈 숨바꼭질 하기', startSeek]);
  const k = buildKind();
  if (k !== null) {
    const bd = Object.entries(fs.builds).map(([id, o]) => [id, o, Math.hypot(o.x - me3.x, o.z - me3.z)]).filter(([, o, d]) => d < 2.2 && o.k === k && o.n < 5).sort((a, b) => a[2] - b[2])[0];
    if (bd) list.push([`${k ? '🏰 모래성 쌓기' : '⛄ 눈사람 키우기'} (${bd[1].n}/5)`, () => growBuild(bd[0])]);
    else if (!h && !list.length && !Object.values(fs.builds).some(o => Math.hypot(o.x - me3.x, o.z - me3.z) < 2.2)) list.push([k ? '🏰 모래성 만들기' : '⛄ 눈 굴리기', newBuild]);
  }
}

// ----- 1 공 -----
function kick(from, to) { // to 가 없으면 내가 보는 쪽·공 쪽으로
  const b = ball().g.position; let dx = b.x - from.x, dz = b.z - from.z, sp = 8;
  if (to) { dx = to.x - b.x; dz = to.z - b.z; sp = Math.min(9, Math.hypot(dx, dz) * 1.1 + .5); } // 굴러서 받는 사람 앞쯤에 멈추게
  const d = Math.hypot(dx, dz) || 1, f = from.facing ?? 0; if (!to && d < .2) { dx = Math.sin(f); dz = Math.cos(f); }
  Object.assign(fs.ball, { vx: dx / (Math.hypot(dx, dz) || 1) * sp, vz: dz / (Math.hypot(dx, dz) || 1) * sp, vy: to ? 1.5 : 3.2, y: .01 });
  gardenBeep(330); startAct(from, GEST.kick); if (from === gd.people[ctrl]) { if (gd.db && gd.live) gd.db.set('gardenBall', { x: b.x, z: b.z, vx: fs.ball.vx, vz: fs.ball.vz, vy: fs.ball.vy, t: Date.now(), by: me() }).catch(() => {}); }
  gp.ctxKey = '';
}
function ballFrame(now, dt, me3) {
  const b = ball(), s = fs.ball; if (!b) return;
  if (gp.hold && gp.hold.toy === b || b.g.parent !== gd.scene) { s.vx = s.vy = s.vz = s.y = 0; return; } // 누가 들고 있으면 멈춤
  const g = b.g, p = g.position;
  if (s.gone) { if (now < s.gone) { g.visible = false; return; } s.gone = 0; g.visible = true; const a = Math.atan2(p.z - s.oz, p.x - s.ox); p.set(s.ox + Math.cos(a) * s.or, 0, s.oz + Math.sin(a) * s.or); s.vx = s.vz = 0; say(me3, '퐁! 공이 다시 나왔어요 ⚽', 1800); }
  const speed = Math.hypot(s.vx, s.vz);
  if (speed > .02 || s.y > 0) {
    p.x += s.vx * dt; p.z += s.vz * dt; s.y += s.vy * dt; s.vy -= 12 * dt;
    if (s.y <= 0) { s.y = 0; s.vy = Math.abs(s.vy) > 1.5 ? -s.vy * .5 : 0; const k = Math.max(0, 1 - 1.6 * dt); s.vx *= k; s.vz *= k; if (Math.abs(s.vy) > 1.5) gardenBeep(260); }
    const r = Math.hypot(p.x, p.z); if (r > GR - .6) { const nx = p.x / r, nz = p.z / r, dot = s.vx * nx + s.vz * nz; s.vx -= 2 * dot * nx; s.vz -= 2 * dot * nz; p.x = nx * (GR - .6); p.z = nz * (GR - .6); }
    for (const [bx, bz, br] of gd.blocks) {
      const ex = p.x - bx, ez = p.z - bz, e = Math.hypot(ex, ez); if (e >= br + .3) continue;
      if (br > 4 && s.y < 1) { s.gone = now + 1300; s.ox = bx; s.oz = bz; s.or = br + 1.2; burst(p.x, .4, p.z, { n: 30, color: '#a5d8ff', up: 4, spread: 2.5 }); gardenBeep(180); s.vx = s.vz = s.vy = 0; s.y = 0; break; } // 분수·연못에 퐁당
      const nx = ex / (e || 1), nz = ez / (e || 1), dot = s.vx * nx + s.vz * nz; if (dot < 0) { s.vx -= 1.8 * dot * nx; s.vz -= 1.8 * dot * nz; } p.x = bx + nx * (br + .3); p.z = bz + nz * (br + .3);
    }
    g.rotation.x += s.vz * dt * 3; g.rotation.z -= s.vx * dt * 3;
  }
  p.y = s.y;
  // 혼자 정원: 공이 멈추면 가까운 가족이 와서 나에게 차 줌
  if (gd.live || fs.seek || speed > .2 || s.y > 0) return;
  if (fs.fetcher) {
    const q = fs.fetcher; if (q.sitting || dist2(q, me3) > 30) { fs.fetcher = null; return; }
    if (dist2(q, p) < 1) { q.facing = Math.atan2(me3.x - p.x, me3.z - p.z); kick(q, me3); say(q, '받아! ⚽', 1600); fs.fetcher = null; fs.fetchAt = now + 2500; q.next = now + 4000; }
    else { q.tx = p.x - (me3.x - p.x) / (dist2(me3, p) || 1) * .6; q.tz = p.z - (me3.z - p.z) / (dist2(me3, p) || 1) * .6; }
    return;
  }
  if (now < fs.fetchAt || dist2(me3, p) < 2.5 || dist2(me3, p) > 16) return;
  const q = npcs().filter(q => !q.sitting && !q.holding && dist2(q, p) < 9).sort((a, b) => dist2(a, p) - dist2(b, p))[0];
  if (q) { fs.fetcher = q; q.seat = null; q.next = now + 15000; fs.fetchAt = now + 1000; }
}

// ----- 2 물뿌리개 물줄기 · 반짝이 알갱이 -----
function burst(x, y, z, { n = 20, color = '#74c0fc', up = 2, spread = 1, dir = [0, 0], life = 1100, size = .09 } = {}) {
  const T = gd.T, pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) { pos.set([x, y, z], i * 3); vel.push([dir[0] + (Math.random() - .5) * spread, up * (.6 + Math.random() * .6), dir[1] + (Math.random() - .5) * spread]); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const pts = new T.Points(geo, new T.PointsMaterial({ color, size, transparent: true, depthWrite: false })); gd.scene.add(pts);
  fs.parts.push({ pts, vel, t0: performance.now(), life });
}
function spray() {
  const p = gd.people[ctrl], f = p.facing ?? 0, hh = CHAR_H[ctrl] || 1; startAct(p, GEST.pour);
  burst(p.x + Math.sin(f) * .7 * hh, 1 * hh, p.z + Math.cos(f) * .7 * hh, { n: 36, up: .6, spread: .5, dir: [Math.sin(f) * 1.6, Math.cos(f) * 1.6], life: 900 });
  gardenBeep(1500);
}
function partsFrame(now, dt) {
  fs.parts = fs.parts.filter(o => {
    const u = (now - o.t0) / o.life; if (u >= 1) { gd.scene.remove(o.pts); o.pts.geometry.dispose(); o.pts.material.dispose(); return false; }
    const a = o.pts.geometry.attributes.position;
    o.vel.forEach((v, i) => { v[1] -= 9 * dt; a.setXYZ(i, a.getX(i) + v[0] * dt, Math.max(.05, a.getY(i) + v[1] * dt), a.getZ(i) + v[2] * dt); });
    a.needsUpdate = true; o.pts.material.opacity = 1 - u * u; return true;
  });
}

// ----- 3 꽃다발 · 4 선물 -----
function bouquetMesh(n) {
  const T = gd.T, g = new T.Group();
  const w = pmesh(g, pgeo('wrap', () => new T.ConeGeometry(.22, .5, 8, 1, true)), pmat('#fff0f6', { side: T.DoubleSide }), 0, .25, 0); w.rotation.x = Math.PI;
  pmesh(g, pgeo('ribbon', () => new T.TorusGeometry(.1, .025, 6, 12)), '#f06595', 0, .12, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? .1 : 0; pmesh(g, pgeo('bq', () => new T.IcosahedronGeometry(.09, 0)), ['#ff6b6b', '#ffd43b', '#f783ac', '#ffffff', '#da77f2'][i], Math.cos(a) * r, .55 + (i % 2) * .05, Math.sin(a) * r); }
  for (let i = 0; i < 3; i++) pmesh(g, pgeo('bqleaf', () => new T.SphereGeometry(.07, 6, 4)), '#5fae55', Math.cos(i * 2) * .14, .48, Math.sin(i * 2) * .14).scale.set(1, .4, 1.6);
  return g;
}
function pickFlower() {
  const p = gd.people[ctrl], h = gp.hold;
  if (h && h.type !== 'bouquet') return gardenMsg('🙌 손이 가득 찼어요 · 들고 있는 걸 먼저 놓아요');
  const n = (h ? h.n : 0) + 1; if (h) p.rig.root.remove(h.g);
  const g = bouquetMesh(n); holdMesh(g, p, 'flower'); gp.hold = { type: 'bouquet', name: n >= 5 ? '꽃다발' : '꽃', n, g }; gp.ctxKey = '';
  startAct(p, GEST.pick); gardenBeep(880);
  say(p, n >= 5 ? '💐 꽃다발 완성! 누구에게 줄까?' : `🌷 한 송이 (${n}/5)`, 2000);
}
function releaseHeld() { // 들고 있던 것을 손에서 없앰 (장난감은 제자리로)
  const h = gp.hold, p = gd.people[ctrl]; if (!h) return; gp.hold = null; gp.ctxKey = '';
  if (p) { p.holding = false; if (h.g) p.rig.root.remove(h.g); }
  if (h.type === 'toy') { h.g.scale.setScalar(1); h.g.rotation.set(0, 0, 0); h.g.position.set(h.toy.home[0], 0, h.toy.home[1]); gd.scene.add(h.g); }
}
function give(q) {
  const h = gp.hold, p = gd.people[ctrl]; if (!h || !p) return;
  q.faceT = Math.atan2(p.x - q.x, p.z - q.z); p.faceT = Math.atan2(q.x - p.x, q.z - p.z);
  if (gd.live && q.live) { // 같이 접속한 가족: 서버로 보내면 그 사람 화면에 알림
    if (!gd.db || !q.uid) return gardenMsg('🌐 지금은 선물을 보낼 수 없어요');
    h.busy = true;
    gd.db.set(`gardenWorld/gifts/${q.uid}/${gd.db.key()}`, { from: me(), item: h.name, at: Date.now() }).then(() => { releaseHeld(); startAct(p, GEST.give); say(p, `🎁 ${memberName(q.id)}에게 ${h.name}!`); }, err => { h.busy = false; gardenMsg('보내지 못했어요: ' + err.message); });
    return;
  }
  gp.hold = null; p.holding = false; p.rig.root.remove(h.g); gp.ctxKey = ''; startAct(p, GEST.give);
  holdMesh(h.g, q); q.seat = q.sitting = null; q.tx = q.x; q.tz = q.z; q.next = performance.now() + 7000;
  startAct(q, ACT.heart); say(q, h.type === 'bouquet' ? (h.n >= 5 ? '와~ 꽃다발! 고마워요 💖' : '예쁜 꽃 고마워요 🌷') : h.type === 'mallow' ? '냠냠! 고마워 😋' : `${h.name}! 고마워요 💖`);
  setTimeout(() => { // 조금 들고 있다가: 장난감은 내려놓고, 꽃·마시멜로는 받은 걸로
    q.rig.root.remove(h.g); q.holding = false;
    if (h.type === 'toy') { const f = q.facing ?? 0; h.g.scale.setScalar(1); h.g.rotation.set(0, 0, 0); h.g.position.set(q.x + Math.sin(f) * 1.1, 0, q.z + Math.cos(f) * 1.1); gd.scene.add(h.g); }
  }, 7000);
}

// ----- 5 소원 -----
function wishPanel() {
  panel(`<h3>🪙 분수에 소원 빌기</h3><p>동전을 던지고 소원을 적어요 · 정자 앞 게시판에 하루 동안 붙어요</p><p><input id="gwish" maxlength="40" placeholder="소원을 적어요 (40자)"></p><p><button class="btn" data-w>🪙 던지기</button></p>`, b => {
    if (!('w' in b.dataset)) return;
    const text = $g('gwish').value.trim(); if (!text) return gardenMsg('✏ 소원을 먼저 적어요');
    $g('gpanel').hidden = true; throwCoin();
    const w = { by: me(), text, at: Date.now() };
    if (gd.db) gd.db.set('gardenWorld/wishes/' + gd.db.key(), w).catch(err => gardenMsg('소원을 붙이지 못했어요: ' + err.message));
    else { fs.wishes['l' + w.at] = w; localStorage.setItem('garden:wishes', JSON.stringify(fs.wishes)); drawBoard(); }
    setTimeout(() => say(gd.people[ctrl], '🙏 꼭 이루어지게 해 주세요', 2600), 900);
  });
  setTimeout(() => $g('gwish') && $g('gwish').focus(), 50);
}
function throwCoin() {
  const T = gd.T, p = gd.people[ctrl], m = pmesh(gd.scene, pgeo('coin', () => new T.CylinderGeometry(.08, .08, .02, 14)), pmat('#fcc419', { metalness: .6, roughness: .3 }), p.x, 1.4, p.z);
  const d = Math.hypot(p.x, p.z) || 1; fs.coins.push({ m, x0: p.x, z0: p.z, x1: p.x / d * 2.4, z1: p.z / d * 2.4, t0: performance.now() });
  startAct(p, GEST.throw); gardenBeep(1700);
}
function coinsFrame(now) {
  fs.coins = fs.coins.filter(c => {
    const u = (now - c.t0) / 800; if (u >= 1) { gd.scene.remove(c.m); burst(c.x1, .9, c.z1, { n: 16, color: '#d0ebff', up: 2.5, spread: 1 }); gardenBeep(220); return false; }
    c.m.position.set(c.x0 + (c.x1 - c.x0) * u, 1.4 + Math.sin(u * Math.PI) * 1.6 - u * .5, c.z0 + (c.z1 - c.z0) * u); c.m.rotation.x += .4; return true;
  });
}
const recentWishes = () => Object.values(fs.wishes || {}).filter(w => Date.now() - w.at < 864e5).sort((a, b) => b.at - a.at);

// ----- 6 오리 -----
function updateDucks(quiet) {
  const n = Math.min(8, 3 + Math.floor(fs.fed / 10));
  fs.ducks.forEach((d, i) => { if (i < n && !d.g.visible) { d.g.visible = true; d.next = 0; } else if (i >= n) d.g.visible = false; });
  if (!quiet && fs.fedShown >= 0 && n > fs.fedShown) gardenMsg('🦆 오리 가족이 한 마리 늘었어요!', 4500);
  fs.fedShown = n;
}
function feedDucks() {
  const now = performance.now(); if (now < fs.feedAt) return; fs.feedAt = now + 1500;
  const p = gd.people[ctrl], dx = p.x - POND[0], dz = p.z - POND[1], d = Math.hypot(dx, dz) || 1, tx = POND[0] + dx / d * 3.4, tz = POND[1] + dz / d * 3.4;
  burst(p.x, 1.1, p.z, { n: 14, color: '#e9c98b', up: 2.5, spread: .6, dir: [(tx - p.x) * .9, (tz - p.z) * .9], life: 1000, size: .12 });
  for (const dk of fs.ducks) if (dk.g.visible) { dk.tx = tx + (Math.random() - .5) * 1.4; dk.tz = tz + (Math.random() - .5) * 1.4; dk.next = now + 6000; dk.fast = true; }
  startAct(p, GEST.throw); say(p, '오리야~ 🍞', 1600);
  [0, 260, 900].forEach(ms => setTimeout(() => gardenBeep(ms ? 300 : 420), 500 + ms)); // 꽥꽥
  fs.fed++;
  if (gd.db) gd.db.set('gardenWorld/ducks', { n: fs.fed }).catch(() => {}); else { localStorage.setItem('garden:fed', fs.fed); updateDucks(); }
}
function ducksFrame(now, dt) {
  const t = now / 1000;
  for (const [i, d] of fs.ducks.entries()) {
    if (!d.g.visible) continue;
    if (now > d.next) { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 4; d.tx = POND[0] + Math.cos(a) * r; d.tz = POND[1] + Math.sin(a) * r; d.next = now + 4000 + Math.random() * 5000; d.fast = false; }
    const dx = d.tx - d.x, dz = d.tz - d.z, e = Math.hypot(dx, dz);
    if (e > .1) { const s = Math.min(e, (d.fast ? 1.6 : .6) * dt); d.x += dx / e * s; d.z += dz / e * s; d.face = Math.atan2(dx, dz); }
    d.g.position.set(d.x, .06 + Math.sin(t * 2 + i) * .03, d.z); d.g.rotation.y = d.face;
  }
}

// ----- 7 그네·시소 -----
function seatsFrame(now, dt, me3) {
  const t = now / 1000, rider = st => Object.values(gd.people).find(q => q.sitting === st && q.spr.visible);
  for (const st of gd.seats) {
    if (st.swing) {
      const q = rider(st); st.a = q ? Math.sin(t * 2.3 + st.z) * .55 : st.a * Math.max(0, 1 - dt * 2); st.swing.rotation.z = st.a;
      if (q) { const hh = CHAR_H[q.id] || 1, L = 2.35; q.spr.position.x = st.x + Math.sin(st.a) * L; q.spr.position.y = 3.1 - Math.cos(st.a) * L - sitDrop(q); q.tag.position.x = q.spr.position.x; if (q.bubble) q.bubble.position.x = q.spr.position.x; }
    }
  }
  const ends = gd.seats.filter(s => s.saw);
  if (ends.length) {
    const [a, b] = ends.map(rider), want = a && b ? Math.sin(t * 1.7) * .22 : a ? .22 : b ? -.22 : 0;
    fs.sawA += (want - fs.sawA) * Math.min(1, dt * 3); fs.plank.rotation.z = fs.sawA;
    for (const s of ends) s.y = .62 + s.saw * 2 * Math.sin(fs.sawA);
    const mineEnd = ends.find(s => me3.sitting === s), other = mineEnd && ends.find(s => s !== mineEnd);
    if (mineEnd && !rider(other) && !gd.live && !Object.values(gd.people).some(q => q.seat === other)) { // 혼자 시소: 가까운 가족이 와서 앉음
      const q = npcs().filter(q => !q.holding && !(fs.seek)).sort((x, y) => dist2(x, other) - dist2(y, other))[0];
      if (q) { q.sitting = null; q.seat = other; q.tx = other.x; q.tz = other.z; q.next = now + 25000; say(q, '나도 탈래! 😆', 1800); }
    }
  }
}

// ----- 8 숨바꼭질 (혼자 정원) -----
function startSeek() {
  const hs = npcs(); if (!hs.length) return;
  const spots = gd.treeSpots.filter(([x, z]) => Math.hypot(x, z) < 33).sort(() => Math.random() - .5), now = performance.now();
  fs.seek = { t0: now, phase: 'count', said: 11, hiders: hs.map((q, i) => { const [x, z] = spots[i % spots.length], d = Math.hypot(x, z) || 1; return { q, x: x + x / d * 1.5, z: z + z / d * 1.5, found: false }; }) };
  for (const h of fs.seek.hiders) { const q = h.q; q.seat = q.sitting = null; q.tx = h.x; q.tz = h.z; q.next = Infinity; q.nextTalk = Infinity; say(q, '숨자~ 🙈', 1500); }
  const p = gd.people[ctrl]; startAct(p, ACT.sleepy); say(p, '열까지 셀게! 🙈', 2000);
}
function foundHider(h) {
  const q = h.q, p = gd.people[ctrl]; h.found = true; gp.ctxKey = '';
  q.faceT = Math.atan2(p.x - q.x, p.z - q.z); startAct(q, ACT.jump); say(q, '앗, 들켰다! 😆', 2000); gardenBeep(1200);
  q.next = performance.now() + 3000; q.tx = p.x + (Math.random() - .5) * 2; q.tz = p.z + (Math.random() - .5) * 2;
  if (fs.seek.hiders.every(x => x.found)) {
    const secs = Math.round((performance.now() - fs.seek.t0) / 1000) - 10; fs.seek = null;
    setTimeout(() => { startAct(p, ACT.play); say(p, `다 찾았다! ${secs}초 🎉`, 3000); }, 900);
    for (const x of npcs()) x.nextTalk = performance.now() + 8000;
  }
}
function seekFrame(now) {
  const s = fs.seek; if (!s) return;
  if (s.phase === 'count') {
    const left = 10 - Math.floor((now - s.t0) / 1000);
    if (left < s.said && left > 0) { s.said = left; gardenMsg(`🙈 ${left}…`, 1200); }
    if (left <= 0) { s.phase = 'seek'; for (const h of s.hiders) { h.q.x = h.q.tx = h.x; h.q.z = h.q.tz = h.z; } gardenMsg('🔍 다 숨었어요! 나무 뒤를 살펴봐요 · 가까이 가면 액션 버튼', 4500); gardenBeep(990); }
  }
  for (const h of s.hiders) if (!h.found) { h.q.tag.visible = false; if (h.q.bubble) h.q.bubble.visible = s.phase === 'count'; }
}

// ----- 9 모닥불·마시멜로 -----
function startMallow() {
  const T = gd.T, g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9 });
  const st = pmesh(g, pgeo('mstick', () => new T.CylinderGeometry(.015, .02, 1, 5)), '#8a6a4f', 0, 0, .5); st.rotation.x = Math.PI / 2;
  const mm = new T.Mesh(pgeo('mallow', () => new T.CylinderGeometry(.07, .07, .14, 10)), m); mm.position.set(0, 0, 1.02); mm.rotation.x = Math.PI / 2; g.add(mm);
  holdMesh(g, gd.people[ctrl], 'stick'); // 막대는 길게 앞으로
  gp.hold = { type: 'mallow', name: '마시멜로', g, m, roast: 0 }; gp.ctxKey = ''; say(gd.people[ctrl], '🔥 노릇노릇 구워야지', 1800);
}
const mallowState = r => r < 2 ? ['말랑', '#ffffff', '음~ 말랑말랑 😋'] : r < 6.5 ? ['노릇노릇', '#e8b04a', '노릇노릇 완벽해! 😆'] : r < 9.5 ? ['갈색', '#8b5a2b', '조금 탔지만 맛있어 😅'] : ['까맣게 탐', '#2b2b2b', '으악, 숯이 됐어 😵'];
function eatMallow() { const h = gp.hold, p = gd.people[ctrl]; if (!h || h.eating) return; h.eating = true; const st = mallowState(h.roast); startAct(p, GEST.eat); setTimeout(() => { releaseHeld(); startAct(p, h.roast < 9.5 ? ACT.laugh : ACT.sleepy); say(p, st[2], 2400); }, 1000); gardenBeep(600); }
function fireFrame(now, dt, me3) {
  const t = now / 1000; fs.flames.visible = night;
  if (night) { fs.flames.children.forEach((f, i) => { f.scale.set(1, .8 + Math.sin(t * (7 + i * 3) + i) * .2 + Math.random() * .08, 1); }); fs.fireLight.intensity = 5 + Math.sin(t * 9) * 1.2 + Math.random(); } else fs.fireLight.intensity = 0;
  const h = gp.hold;
  if (h && h.type === 'mallow') {
    if (night && Math.hypot(me3.x - FIRE[0], me3.z - FIRE[1]) < 3.8) { const before = mallowState(h.roast)[0]; h.roast += dt; if (mallowState(h.roast)[0] !== before) gp.ctxKey = ''; }
    h.m.color.set(mallowState(h.roast)[1]); if (h.roast > 9.5 && Math.random() < dt * 6) burst(me3.x + Math.sin(me3.facing || 0) * 1.1, 1.3, me3.z + Math.cos(me3.facing || 0) * 1.1, { n: 3, color: '#868e96', up: 1, spread: .2, life: 900 });
  }
  // 밤에 통나무에 앉으면 (혼자 정원) 가족이 모여 앉고 돌아가며 노래
  if (!night || gd.live || fs.seek || !(me3.sitting && me3.sitting.camp)) return;
  const logs = gd.seats.filter(s => s.camp && !seatTaken(s, me3));
  for (const q of npcs()) if (!q.holding && !(q.seat && q.seat.camp) && !(q.sitting && q.sitting.camp)) { const l = logs.shift(); if (!l) break; q.sitting = null; q.seat = l; q.tx = l.x; q.tz = l.z; q.next = now + 40000; }
  if (now > fs.campAt) { fs.campAt = now + 7000; const sitters = npcs().filter(q => q.sitting && q.sitting.camp); const q = sitters[Math.floor(Math.random() * sitters.length)]; if (q) { startAct(q, Math.random() < .7 ? ACT.sing : ACT.clap); say(q, ['🎵 반짝반짝 작은 별~', '🎶 랄라라~', '🔥 따뜻하다~', '🎵 산토끼 토끼야~'][Math.floor(Math.random() * 4)], 3000); q.next = now + 40000; } }
}

// ----- 10 눈사람·모래성 -----
function buildMesh(o) {
  const T = gd.T, g = new T.Group(), n = o.n | 0;
  if (o.k === 0) {
    const snow = pmat('#f8f9fa', { flatShading: false });
    pmesh(g, pgeo('sb0', () => new T.SphereGeometry(.55, 16, 12)), snow, 0, .5, 0);
    if (n >= 2) { pmesh(g, pgeo('sb1', () => new T.SphereGeometry(.4, 16, 12)), snow, 0, 1.25, 0); for (let i = 0; i < 3; i++) pmesh(g, pgeo('coal', () => new T.SphereGeometry(.045, 6, 4)), '#212529', 0, 1.1 + i * .14, .38 - Math.abs(i - 1) * .02); }
    if (n >= 3) { pmesh(g, pgeo('sb2', () => new T.SphereGeometry(.3, 16, 12)), snow, 0, 1.83, 0); for (const sd of [-1, 1]) pmesh(g, pgeo('coal', () => new T.SphereGeometry(.045, 6, 4)), '#212529', sd * .1, 1.9, .27); const c = pmesh(g, pgeo('carrot', () => new T.ConeGeometry(.05, .28, 8)), '#ff922b', 0, 1.82, .4); c.rotation.x = Math.PI / 2; }
    if (n >= 4) { pmesh(g, pgeo('scarf', () => new T.TorusGeometry(.3, .07, 8, 18)), '#e03131', 0, 1.58, 0).rotation.x = Math.PI / 2; pmesh(g, pgeo('scarft', () => new T.BoxGeometry(.14, .35, .05)), '#e03131', .16, 1.42, .3); }
    if (n >= 5) { pmesh(g, pgeo('hbrim', () => new T.CylinderGeometry(.32, .32, .04, 16)), '#212529', 0, 2.08, 0); pmesh(g, pgeo('htop', () => new T.CylinderGeometry(.21, .22, .36, 16)), '#212529', 0, 2.27, 0); for (const sd of [-1, 1]) { const a = pmesh(g, pgeo('sarm', () => new T.CylinderGeometry(.025, .03, .8, 5)), '#6b4423', sd * .65, 1.42, 0); a.rotation.z = sd * -1.1; } }
  } else {
    const sand = pmat('#e9c98b'), dark = '#c9a46a';
    pmesh(g, pgeo('sand0', () => new T.CylinderGeometry(.95, 1.1, .3, 14)), sand, 0, .15, 0);
    if (n >= 2) pmesh(g, pgeo('keep', () => new T.BoxGeometry(.9, .7, .9)), sand, 0, .65, 0);
    if (n >= 3) for (const [x, z] of [[-.55, -.55], [.55, -.55], [-.55, .55], [.55, .55]]) pmesh(g, pgeo('tower', () => new T.CylinderGeometry(.18, .2, 1, 10)), sand, x, .8, z);
    if (n >= 4) { for (const [x, z] of [[-.55, -.55], [.55, -.55], [-.55, .55], [.55, .55]]) pmesh(g, pgeo('troof', () => new T.ConeGeometry(.22, .3, 10)), dark, x, 1.45, z); pmesh(g, pgeo('door', () => new T.BoxGeometry(.24, .34, .04)), '#8a6a4f', 0, .5, .46); }
    if (n >= 5) { pmesh(g, pgeo('pole', () => new T.CylinderGeometry(.015, .015, .7, 4)), '#495057', 0, 1.35, 0); pmesh(g, pgeo('flag', () => new T.BoxGeometry(.3, .18, .01)), '#ff6b6b', .15, 1.6, 0); for (let i = 0; i < 4; i++) pmesh(g, pgeo('shell', () => new T.SphereGeometry(.06, 6, 4)), ['#ffc9c9', '#ffffff'][i % 2], Math.cos(i * 1.6) * .9, .32, Math.sin(i * 1.6) * .9); }
  }
  return g;
}
function newBuild() {
  if (!needLive()) return; const k = buildKind(); if (k === null) return;
  if (Object.keys(fs.builds).length >= 20) return gardenMsg(k ? '모래성이 가득해요' : '눈사람이 가득해요');
  const p = gd.people[ctrl], f = p.facing ?? 0, x = Math.round((p.x + Math.sin(f) * 1.4) * 100) / 100, z = Math.round((p.z + Math.cos(f) * 1.4) * 100) / 100, bad = spotProblem(x, z);
  if (bad) return gardenMsg(`🙅 ${bad} · 잔디 빈 곳을 보고 해 봐요`);
  startAct(p, GEST.push); gardenBeep(500);
  gd.db.set('gardenWorld/builds/' + gd.db.key(), { k, x, z, r: Math.round((f + Math.PI) * 100) / 100, n: 1, m: kstMonth(), by: me(), at: Date.now() }).then(() => say(p, k ? '🏖 모래를 모았어요 (1/5)' : '❄ 눈을 굴렸어요 (1/5)', 2000), err => gardenMsg('만들지 못했어요: ' + err.message));
}
function growBuild(id) {
  const o = fs.builds[id], p = gd.people[ctrl]; if (!o || !gd.db) return; const n = Math.min(5, o.n + 1);
  startAct(p, GEST.push); gardenBeep(500 + n * 80);
  const lines = o.k ? ['', '', '🏰 성벽을 쌓았어요', '🗼 탑 네 개!', '🚪 지붕이랑 문!', '🚩 깃발 꽂고 완성!'] : ['', '', '⛄ 몸통을 올렸어요', '🥕 머리랑 당근 코!', '🧣 목도리 둘러 주기', '🎩 모자 쓰고 완성!'];
  gd.db.set('gardenWorld/builds/' + id, { ...o, n }).then(() => { say(p, lines[n], 2200); if (n === 5) startAct(p, ACT.play); }, err => gardenMsg('쌓지 못했어요: ' + err.message));
}

// ----- 매 프레임 -----
function gardenFunFrame(now, dt, me3) {
  ballFrame(now, dt, me3); partsFrame(now, dt); coinsFrame(now); ducksFrame(now, dt); seatsFrame(now, dt, me3); seekFrame(now); fireFrame(now, dt, me3);
}
