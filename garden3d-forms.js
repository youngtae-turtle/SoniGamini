// 정원 🪄 변신 — 🧸 장난감 친구 (.gtest 미리보기에서 옮겨 온 그대로) · 🧑 사람 친구 (Mixamo, models/)
// garden3d.js 의 gd·homeRig, garden3d-people.js 의 CHAR_H·ACT·startAct·say·fxEmoji·ease·turnChar 를 씀
function formLibToy() { // [이름, 설명, 만들기(g)]
  const THREE = gd.T, { RoundedBoxGeometry } = gd.A;
  // ----- 재료 -----
  const M = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .45, ...o });
  const gloss = c => M(c, { roughness: .25, clearcoat: 1, clearcoatRoughness: .15 });        // 반짝이는 비닐
  const clay = c => M(c, { roughness: .95 });                                                  // 점토
  const fuzz = c => M(c, { roughness: .9, sheen: 1, sheenRoughness: .5, sheenColor: new THREE.Color('#ffffff') }); // 보송한 털·천
  const flat = color => new THREE.MeshStandardMaterial({ color, roughness: .8, flatShading: true }); // 로우폴리
  const metal = c => M(c, { metalness: .85, roughness: .28, clearcoat: .6 });
  const glow = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.2 });
  const SKIN = '#ffcfae', BLACK = gloss('#1d1d24'), WHITE = gloss('#ffffff'), BLUSH = new THREE.MeshBasicMaterial({ color: '#ff8fa3', transparent: true, opacity: .55 });

  function add(par, geo, mat, x = 0, y = 0, z = 0, s) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (s) m.scale.set(...s); par.add(m); return m; }
  const S = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
  const lumpy = (geo, amt = .025) => { const p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 9.1) * Math.sin(v.y * 7.3 + 1) * Math.sin(v.z * 8.7 + 2); v.multiplyScalar(1 + n * amt); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; };

  // 큰 반짝 눈 + 볼터치 (머리 중심 기준, r = 머리 반지름)
  function face(head, r, { eye = .17, gap = .36, y = .02, blush = true, eyeMat = BLACK, mouth = true } = {}) {
    for (const sd of [-1, 1]) {
      const e = add(head, S(r * eye, 24, 16), eyeMat, sd * r * gap, r * y, r * .9, [1, 1.18, .55]);
      const er = r * eye; add(e, S(er * .32, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), -er * .3, er * .35, er * .8);
      if (blush) add(head, new THREE.CircleGeometry(r * .13, 20), BLUSH, sd * r * .58, -r * .2, r * .84).lookAt(sd * r * 3, -r * .6, r * 4);
    }
    if (mouth) { const m = add(head, new THREE.TorusGeometry(r * .09, r * .022, 8, 16, Math.PI), BLACK, 0, -r * .2, r * .96); m.rotation.z = Math.PI; }
  }
  const limb = (par, mat, x, y, z, len = .4, r = .11) => add(par, new THREE.CapsuleGeometry(r, len, 6, 14), mat, x, y, z);

  // ----- 10가지 -----
  const CHARS = [
    ['비닐 피규어', '반짝이는 장난감 피규어 · 지금 가족 모습 그대로 업그레이드', g => {
      const skin = gloss(SKIN), shirt = gloss('#ff8787'), pants = gloss('#4dabf7');
      add(g, new RoundedBoxGeometry(.75, .62, .5, 4, .2), shirt, 0, .72, 0);
      for (const sd of [-1, 1]) { limb(g, pants, sd * .18, .25, 0, .22, .13); limb(g, skin, sd * .48, .78, 0, .25, .1).rotation.z = sd * .5; add(g, S(.14), gloss('#fff'), sd * .18, .07, .06, [1, .7, 1.3]); }
      const h = new THREE.Group(); h.position.y = 1.55; g.add(h); add(h, S(.62), skin);
      add(h, S(.66, 32, 16, 0), gloss('#5c3a21'), 0, .08, -.05, [1, .9, 1]).geometry = new THREE.SphereGeometry(.66, 32, 16, 0, Math.PI * 2, 0, Math.PI * .5);
      add(h, S(.2), gloss('#5c3a21'), .3, .42, .38, [1.4, .7, .7]);
      face(h, .62);
    }],
    ['말랑 점토', '손으로 빚은 클레이 인형 · 포근하고 따뜻한 느낌', g => {
      const body = clay('#ffc078'), skin = clay('#ffd2b0');
      add(g, lumpy(new THREE.CapsuleGeometry(.36, .35, 8, 20)), body, 0, .62, 0);
      for (const sd of [-1, 1]) { add(g, lumpy(S(.16)), clay('#d9480f'), sd * .17, .1, .05, [1, .7, 1.3]); add(g, lumpy(S(.12)), skin, sd * .45, .7, .05); }
      const h = new THREE.Group(); h.position.y = 1.45; g.add(h); add(h, lumpy(S(.58), .03), skin);
      add(h, lumpy(S(.3), .05), clay('#c2255c'), 0, .5, 0, [1.3, .6, 1.2]);
      for (const sd of [-1, 1]) add(h, S(.07, 12, 8), clay('#2b2b2b'), sd * .2, .05, .55);
      add(h, new THREE.TorusGeometry(.1, .03, 8, 16, Math.PI), clay('#2b2b2b'), 0, -.12, .56).rotation.z = Math.PI;
      for (const sd of [-1, 1]) add(h, S(.08, 12, 8), clay('#ff8fa3'), sd * .34, -.1, .47, [1, .6, .4]);
    }],
    ['로우폴리', '각진 면이 보이는 게임 스타일 · 가볍고 빠름', g => {
      const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
      add(g, new THREE.CylinderGeometry(.28, .4, .7, 7), flat('#69db7c'), 0, .6, 0);
      for (const sd of [-1, 1]) { add(g, new THREE.CylinderGeometry(.1, .12, .35, 5), flat('#364fc7'), sd * .16, .15, 0); add(g, ico(.11, 0), flat('#ffcf9e'), sd * .45, .55, 0); }
      const h = new THREE.Group(); h.position.y = 1.35; g.add(h); add(h, ico(.5), flat('#ffcf9e'));
      add(h, ico(.52, 1), flat('#e8590c'), 0, .18, -.06, [1, .75, 1]);
      for (const sd of [-1, 1]) add(h, new THREE.BoxGeometry(.1, .14, .05), flat('#212529'), sd * .17, -.02, .46);
    }],
    ['곰돌이', '보송보송 곰 · "곰김중무"의 곰!', g => {
      const fur = fuzz('#a0673a'), light = fuzz('#f1d1a8');
      add(g, S(.5), fur, 0, .62, 0, [1, 1.05, .9]); add(g, S(.32), light, 0, .6, .25, [1, 1.1, .6]);
      for (const sd of [-1, 1]) { add(g, S(.17), fur, sd * .25, .12, .08, [1, .8, 1.25]); add(g, S(.15), fur, sd * .5, .7, .1, [1, 1.4, 1]); }
      const h = new THREE.Group(); h.position.y = 1.45; g.add(h); add(h, S(.58), fur);
      for (const sd of [-1, 1]) { add(h, S(.2), fur, sd * .42, .42, 0, [1, 1, .6]); add(h, S(.12), light, sd * .42, .42, .07, [1, 1, .4]); }
      add(h, S(.24), light, 0, -.15, .44, [1.1, .8, .7]); add(h, S(.08), BLACK, 0, -.07, .62, [1.2, .8, .8]);
      face(h, .58, { gap: .35, y: .15, mouth: false });
    }],
    ['토끼', '긴 귀 하얀 토끼 · 깡충 점프가 잘 어울려요', g => {
      const fur = fuzz('#fbf7f2'), pink = fuzz('#ffc9d6');
      add(g, S(.42), fur, 0, .58, 0, [1, 1.1, .95]);
      add(g, S(.14), fur, 0, .4, -.42);
      for (const sd of [-1, 1]) { add(g, S(.15), fur, sd * .2, .1, .1, [1, .7, 1.5]); add(g, S(.12), fur, sd * .42, .65, .1, [1, 1.3, 1]); }
      const h = new THREE.Group(); h.position.y = 1.35; g.add(h); add(h, S(.52), fur, 0, 0, 0, [1.05, .95, 1]);
      for (const sd of [-1, 1]) { const e = new THREE.Group(); e.position.set(sd * .2, .4, 0); e.rotation.z = -sd * .15; h.add(e); add(e, S(.13), fur, 0, .45, 0, [1, 3.6, .55]); add(e, S(.08), pink, 0, .45, .04, [1, 4.6, .4]); }
      add(h, S(.06), gloss('#ff8fa3'), 0, -.08, .52, [1.3, .9, .7]);
      face(h, .52, { gap: .4, y: .08, mouth: false });
    }],
    ['아기 공룡', '초록 공룡 · 등에 뿔, 꼬리 살랑살랑', g => {
      const sk = gloss('#69c46b'), belly = gloss('#fff3bf'), spike = gloss('#ff922b');
      add(g, S(.5), sk, 0, .6, 0, [1, 1.1, 1]); add(g, S(.36), belly, 0, .55, .22, [1, 1.2, .6]);
      const tail = add(g, new THREE.ConeGeometry(.26, .9, 20), sk, 0, .35, -.6); tail.rotation.x = -1.2;
      for (const sd of [-1, 1]) { add(g, S(.18), sk, sd * .27, .12, .05, [1, .8, 1.3]); add(g, S(.12), sk, sd * .5, .7, .15); }
      const h = new THREE.Group(); h.position.y = 1.4; g.add(h); add(h, S(.55), sk, 0, 0, 0, [1, .95, 1]); add(h, S(.32), sk, 0, -.15, .38, [1.2, .7, .8]);
      for (let i = 0; i < 5; i++) { const sp = add(i < 2 ? h : g, new THREE.ConeGeometry(.1, .24, 12), spike, 0, 0, 0); if (i < 2) { sp.position.set(0, .5 - i * .2, -.28 - i * .18); sp.rotation.x = -.5 - i * .4; } else { sp.position.set(0, 1.0 - (i - 2) * .3, -.47 - (i - 2) * .05); sp.rotation.x = -1.2 - (i - 2) * .15; } }
      face(h, .55, { gap: .38, y: .25, mouth: false });
      add(h, new THREE.TorusGeometry(.12, .025, 8, 16, Math.PI), BLACK, 0, -.2, .63).rotation.z = Math.PI;
    }],
    ['꼬마 로봇', '반짝 금속 · 화면 얼굴, 안테나 불빛', g => {
      const body = metal('#adb5bd'), acc = gloss('#4dabf7');
      add(g, new RoundedBoxGeometry(.8, .7, .55, 4, .14), body, 0, .7, 0);
      add(g, new THREE.CircleGeometry(.14, 24), glow('#ff6b6b'), 0, .75, .28);
      for (const sd of [-1, 1]) { add(g, new THREE.CylinderGeometry(.12, .15, .3, 16), acc, sd * .2, .18, 0); const a = limb(g, body, sd * .52, .7, 0, .25, .09); a.rotation.z = sd * .4; add(g, S(.1), acc, sd * .62, .46, 0); }
      const h = new THREE.Group(); h.position.y = 1.45; g.add(h);
      add(h, new RoundedBoxGeometry(1, .78, .8, 5, .22), body);
      add(h, new RoundedBoxGeometry(.78, .5, .1, 4, .08), gloss('#1b2735'), 0, 0, .38);
      for (const sd of [-1, 1]) add(h, new THREE.CapsuleGeometry(.06, .08, 4, 12), glow('#3bc9db'), sd * .17, .03, .44);
      add(h, new THREE.TorusGeometry(.08, .02, 8, 16, Math.PI), glow('#3bc9db'), 0, -.1, .44).rotation.z = Math.PI;
      add(h, new THREE.CylinderGeometry(.02, .02, .3, 8), body, 0, .52, 0); g.userData.bulb = add(h, S(.08), glow('#ffd43b'), 0, .7, 0);
      for (const sd of [-1, 1]) add(h, new THREE.CylinderGeometry(.12, .12, .08, 20), acc, sd * .52, 0, 0).rotation.z = Math.PI / 2;
    }],
    ['젤리 슬라임', '말랑 반투명 젤리 · 통통 튀며 다녀요', g => {
      const jelly = new THREE.MeshPhysicalMaterial({ color: '#74c0fc', transmission: .9, thickness: .8, roughness: .08, ior: 1.35, clearcoat: 1, attenuationColor: new THREE.Color('#1c7ed6'), attenuationDistance: 1.2 });
      const b = add(g, S(.75, 48, 32), jelly, 0, .62, 0, [1.05, .85, 1]);
      const geo = b.geometry, p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -.3) p.setY(i, -.3 - (y + .3) * .15); } geo.computeVertexNormals();
      for (const [x, y, z, r] of [[.25, .5, -.1, .08], [-.3, .35, .1, .05], [.05, .25, .2, .06]]) add(g, S(r, 12, 8), M('#ffffff', { transmission: 1, roughness: 0, thickness: .1 }), x, y, z);
      const h = new THREE.Group(); h.position.y = .75; g.add(h); face(h, .7, { gap: .32, y: .05, eye: .14 });
      g.userData.wobble = b;
    }],
    ['우주비행사', '하얀 우주복 · 반사되는 유리 헬멧', g => {
      const suit = fuzz('#f8f9fa'), trim = gloss('#ff922b');
      add(g, new RoundedBoxGeometry(.8, .72, .6, 4, .25), suit, 0, .72, 0);
      add(g, new RoundedBoxGeometry(.65, .7, .3, 4, .12), suit, 0, .75, -.42);
      add(g, new THREE.BoxGeometry(.3, .18, .04), gloss('#4dabf7'), 0, .78, .31);
      for (const sd of [-1, 1]) { add(g, new THREE.CylinderGeometry(.15, .17, .3, 18), suit, sd * .2, .2, 0); add(g, new THREE.CylinderGeometry(.18, .18, .1, 18), trim, sd * .2, .07, 0); limb(g, suit, sd * .52, .72, 0, .25, .12).rotation.z = sd * .45; }
      const h = new THREE.Group(); h.position.y = 1.5; g.add(h);
      add(h, S(.66), suit); add(h, new THREE.TorusGeometry(.5, .07, 12, 32), trim, 0, -.5, 0).rotation.x = Math.PI / 2;
      add(h, S(.5, 32, 24), M('#2a3a6a', { metalness: .9, roughness: .05, clearcoat: 1 }), 0, .02, .36, [1.05, .85, .7]);
      add(h, S(.08, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), -.2, .2, .7, [1.4, .7, .5]);
    }],
    ['펭귄', '뒤뚱뒤뚱 아기 펭귄 · 겨울 정원에 딱', g => {
      const blk = gloss('#2b2f3a'), wh = gloss('#ffffff'), org = gloss('#ff922b');
      add(g, S(.55), blk, 0, .7, 0, [1, 1.25, .95]); add(g, S(.45), wh, 0, .62, .17, [1, 1.25, .75]);
      for (const sd of [-1, 1]) { const w = add(g, S(.2), blk, sd * .55, .75, 0, [.35, 1.3, .8]); w.rotation.z = sd * .35; add(g, S(.14), org, sd * .17, .05, .15, [1.1, .4, 1.5]); }
      const h = new THREE.Group(); h.position.y = 1.5; g.add(h); add(h, S(.5), blk);
      add(h, S(.4), wh, 0, -.06, .17, [1.05, .85, .8]);
      const bk = add(h, new THREE.ConeGeometry(.09, .22, 16), org, 0, -.1, .55); bk.rotation.x = Math.PI / 2;
      face(h, .5, { gap: .3, y: .12, mouth: false });
    }],
  ];
  return CHARS;
}

// ----- 🪄 변신: 고른 모습으로 바꾸기 -----
// 모습 번호: '' 원래 모습 · a0~a9 장난감 친구 · h0~h4 사람 친구 (models/h*.glb, 움직임은 models/anims.glb)
const HUMANS = ['민트 단발', '빨간 원피스', '곱슬 양갈래', '모션캡처 아저씨', '황금 갑옷 전사'];
const FORM_H = 2.1; // 원래 정원 캐릭터 키
const formLibs = () => gd.formLibs ||= { a: formLibToy() };
const formName = code => !code ? '원래 모습' : code[0] === 'h' ? HUMANS[+code.slice(1)] : formLibs()[code[0]][+code.slice(1)][0];
const formOk = code => code === '' || /^a\d$/.test(code) && !!formLibs()[code[0]][+code[1]] || /^h\d$/.test(code) && +code[1] < HUMANS.length;

function fitForm(id, model) { // 발은 땅에, 키는 원래 캐릭터와 같게 (가족마다 CHAR_H 로 줄임)
  const T = gd.T, root = new T.Group(), body = new T.Group(), inner = new T.Group(); root.add(body); body.add(inner); inner.add(model);
  model.updateMatrixWorld(true); const box = new T.Box3().setFromObject(model), k = FORM_H / Math.max(.01, box.max.y - box.min.y);
  inner.scale.setScalar(k); inner.position.y = -box.min.y * k; root.scale.setScalar(CHAR_H[id] || 1);
  return { root, body };
}
async function humanAssets(i) { // 처음 고를 때만 불러옴
  const g = gd.formGlb ||= {};
  if (!g.mods) g.mods = Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')]).then(([a, b]) => ({ loader: new a.GLTFLoader(), clone: b.clone }));
  const { loader, clone } = await g.mods;
  g.anims ||= loader.loadAsync('models/anims.glb');
  g[i] ||= loader.loadAsync(`models/h${i}.glb`);
  const [anims, m] = await Promise.all([g.anims, g[i]]);
  return { clips: anims.animations, model: clone(m.scene) };
}
async function makeForm(id, code) {
  const T = gd.T;
  if (code[0] !== 'h') {
    const build = formLibs()[code[0]][+code.slice(1)][2];
    const g = new T.Group(); build(g);
    const rig = fitForm(id, g); return Object.assign(rig, { form: code, arms: g.userData.h && g.userData.h.arms, bulb: g.userData.bulb, wobble: g.userData.wobble });
  }
  const { clips, model } = await humanAssets(+code.slice(1));
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); // 움직이는 뼈 때문에 가끔 사라지는 것 막기
  const rig = fitForm(id, model), mix = new T.AnimationMixer(model), hips = model.getObjectByName('mixamorigHips'), bone = n => model.getObjectByName('mixamorig' + n);
  rig.hands = [bone('RightHand'), bone('LeftHand')];
  rig.bones = Object.fromEntries(['RightArm', 'RightForeArm', 'RightHand', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightUpLeg', 'RightLeg', 'RightFoot', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'Hips', 'Spine1'].map(n => [n, bone(n)]));
  const acts = {};
  for (const c0 of clips) { // 엉덩이 높이는 이 캐릭터 다리 길이에 맞춤
    const c = c0.clone(), hp = c.tracks.find(t => /Hips\.position$/.test(t.name));
    if (hp && hips) { const v = hp.values, ref = clips[0].tracks.find(t => /Hips\.position$/.test(t.name)).values[1], k = hips.position.y / (ref || 1); for (let j = 0; j < v.length; j += 3) { v[j] = hips.position.x; v[j + 1] *= k; v[j + 2] = hips.position.z; } }
    acts[c.name] = mix.clipAction(c);
  }
  if (acts.jump) { acts.jump.setLoop(T.LoopOnce); acts.jump.clampWhenFinished = true; }
  return Object.assign(rig, { form: code, mix, acts, cur: null });
}
async function setForm(p, code, save) {
  code = formOk(code || '') ? code || '' : '';
  if ((p.form || '') === code) return; p.form = code; const tok = p.formTok = {};
  let rig;
  try { rig = code ? await makeForm(p.id, code) : homeRig(p.id); }
  catch (e) { console.warn('form', e); p.form = ''; if (save) gardenMsg('변신하지 못했어요 · 다시 해 봐요'); return; }
  if (p.formTok !== tok || !gd.scene) return; // 그새 다른 모습을 고름
  const old = p.rig, held = old.root.children.filter(c => c !== old.body); if (held.length) rig.root.add(...held); // 들고 있던 것은 그대로
  rig.root.visible = old.root.visible; gd.scene.remove(old.root); gd.scene.add(rig.root); p.rig = rig; p.spr = rig.root;
  if (save && p === gd.people[ctrl]) {
    localStorage.setItem('garden:form:' + ctrl, code);
    if (gd.db) gd.db.set('gardenWorld/forms/' + ctrl, code).catch(() => {});
    say(p, code ? `🪄 짠! ${formName(code)}` : '🪄 원래 모습으로!'); startAct(p, ACT.spin);
  }
}
// 매 프레임: 변신한 모습의 몸짓 (원래 모습은 animChar 가 함). 돌려주는 값은 몸이 뜬 높이
function formAnim(p, now, dt, moving) {
  const r = p.rig, t = now / 1000, a = p.act, u = a ? (now - a.t0) / a.dur : 0;
  if (a && u >= 1) p.act = null;
  const name = p.act && p.act.name, k = a ? Math.min(1, (now - a.t0) / 250) * Math.min(1, (a.dur - (now - a.t0)) / 250) : 0;
  let by = 0, spin = 0, tilt = 0, sway = 0;
  if (name === 'spin') spin = ease(u) * Math.PI * 4;
  if (name === 'dance') spin = Math.sin(t * 3.2) * .5 * k;
  if (name === 'bow') tilt = Math.sin(Math.PI * Math.min(1, u * 1.25)) * .5;
  if (name && now > (a.fx || 0) && FORM_FX[name]) { a.fx = now + 700; fxEmoji(p, FORM_FX[name]); }
  if (r.mix) { // 사람 친구: 진짜 움직임 (서기·걷기·달리기·점프)
    const want = name === 'jump' ? 'jump' : moving && !p.sitting ? (p === gd.people[ctrl] || p.live ? 'run' : 'walk') : 'idle', next = r.acts[want] || r.acts.idle;
    if (next && next !== r.cur) { next.reset().play(); if (r.cur) next.crossFadeFrom(r.cur, .2, false); r.cur = next; }
    r.mix.update(dt);
    if (name === 'jump') by += 3.6 * u * (1 - u); // 몸짓만 하지 않고 실제로 떠오름
    if (r.bones.RightArm) humanPose(p, r, name, u, k, t);
    if (p.sitting && r.bones.Hips) { r.body.position.y = 0; r.root.updateMatrixWorld(true); by += .12 - (r.bones.Hips.getWorldPosition(V(4)).y - r.root.position.y) / r.root.scale.y; } // 엉덩이를 자리 윗면에
  } else { // 장난감 친구: 통통 튀며
    if (p.sitting) by = -.45; else if (moving) { by = Math.abs(Math.sin(t * 9)) * .14; sway = Math.sin(t * 9) * .08; } else by = Math.abs(Math.sin(t * 2.2 + p.x)) * .02; // 앉기: 몸이 굽지 않아서 자리 앞 끝에 걸터앉아 다리를 늘어뜨림
    if (name === 'jump') by += 3.6 * u * (1 - u);
    if (['dance', 'play', 'laugh', 'clap'].includes(name)) by += Math.abs(Math.sin(t * 8)) * .18 * k;
    const s = Math.sin(Math.PI * Math.min(1, u)); // 손발이 없어서 몸 전체로 (차기·붓기·줍기·던지기…)
    switch (name) {
      case 'kick': tilt -= .35 * s; by += .35 * s; break;
      case 'pour': case 'give': tilt += .3 * k; break;
      case 'pick': tilt += .7 * s; break;
      case 'throw': case 'cast': tilt += (u < .4 ? -.35 : .35) * k; spin += Math.sin(Math.PI * u) * .5; break;
      case 'reel': tilt -= .3 * k; by += Math.abs(Math.sin(t * 14)) * .08 * k; break;
      case 'push': tilt += .45 * k; sway += Math.sin(t * 9) * .12 * k; break;
      case 'eat': tilt -= .15 * k + Math.abs(Math.sin(t * 10)) * .08 * k; break;
      case 'catch': by += .5 * s; tilt += .2 * s; break;
    }
    if (r.arms) { const s = moving ? Math.sin(t * 9) * .6 : 0, up = ['wave', 'here', 'heart', 'play', 'dance'].includes(name) ? 2.4 * k : p.sitting && p.sitting.swing ? 2.7 : 0; r.arms.L.a.rotation.x = -s; r.arms.R.a.rotation.x = s; r.arms.R.a.rotation.z = .16 + up; if (name !== 'wave' && name !== 'here') r.arms.L.a.rotation.z = -.16 - up; } // 그네: 두 팔로 줄을
    if (r.bulb) r.bulb.material.emissiveIntensity = 1.5 + Math.sin(t * 6) * 1.2;
    if (r.wobble) r.wobble.scale.set(1.05 + Math.sin(t * 5) * .04, .85 - Math.sin(t * 5) * .04, 1 + Math.sin(t * 5) * .04);
  }
  r.body.position.y = by; r.body.position.z = p.sitting && !r.mix ? .3 : 0; r.body.rotation.set(tilt, 0, sway);
  heldFrame(p, now);
  turnChar(p, dt, spin);
  return by;
}
// 사람 친구: 걷기·서기 움직임 위에 팔·다리·허리를 물건과 몸짓에 맞게 더 돌림 (방향은 캐릭터 기준: 앞 +z, 위 +y, 오른쪽 -x)
const _v = [], V = i => _v[i] ||= new gd.T.Vector3(), _q = [], Q = i => _q[i] ||= new gd.T.Quaternion();
function aimBone(r, b, c, dir, w) { // 뼈 b 를 돌려서 다음 뼈 c 쪽이 dir 을 보게 (w 만큼)
  if (!b || !c || w <= 0) return;
  const d = V(0).set(...dir).normalize().applyQuaternion(r.root.getWorldQuaternion(Q(0)));
  const cur = c.getWorldPosition(V(1)).sub(b.getWorldPosition(V(2))).normalize();
  const want = Q(1).setFromUnitVectors(cur, d).multiply(b.getWorldQuaternion(Q(2))), local = b.parent.getWorldQuaternion(Q(3)).invert().multiply(want);
  b.quaternion.slerp(local, Math.min(1, w)); b.updateMatrixWorld(true);
}
function bendBone(r, b, ang) { // 허리를 앞(+)·뒤(-)로
  if (!b || !ang) return;
  const ax = V(3).set(1, 0, 0).applyQuaternion(r.root.getWorldQuaternion(Q(0))), want = Q(1).setFromAxisAngle(ax, ang).multiply(b.getWorldQuaternion(Q(2)));
  b.quaternion.copy(b.parent.getWorldQuaternion(Q(3)).invert().multiply(want)); b.updateMatrixWorld(true);
}
function humanPose(p, r, name, u, k, t) {
  const B = r.bones, s = Math.sin(Math.PI * Math.min(1, u)), R = (up, fore, w) => { aimBone(r, B.RightArm, B.RightForeArm, up, w); aimBone(r, B.RightForeArm, B.RightHand, fore, w); }, L = (up, fore, w) => { aimBone(r, B.LeftArm, B.LeftForeArm, up, w); aimBone(r, B.LeftForeArm, B.LeftHand, fore, w); };
  r.root.updateMatrixWorld(true);
  const hk = p.holding && !p.sitting ? p.holdKind : (p === gd.people[ctrl] && typeof gp !== 'undefined' && gp.fish ? 'rod' : null);
  if (hk === 'two' || hk === 'rod') { R([-.15, -.55, 1], [.45, .05, 1], 1); L([.15, -.55, 1], [-.45, .05, 1], 1); }
  if (hk === 'flower') R([.1, -.8, .6], [.6, .55, .55], 1);
  if (hk === 'stick') R([0, -.35, 1], [0, -.05, 1], 1);
  const st = p.sitting;
  if (st) { // 앉기: 허벅지는 앞으로, 종아리는 아래로 · 손은 자리에 맞게 (무릎·그네 줄·시소 손잡이·모닥불)
    for (const [a, b, c] of [['RightUpLeg', 'RightLeg', 'RightFoot'], ['LeftUpLeg', 'LeftLeg', 'LeftFoot']]) { aimBone(r, B[a], B[b], [0, -.1, 1], 1); aimBone(r, B[b], B[c], [0, -1, .15], 1); }
    if (st.swing) { R([-.12, 1, .05], [-.02, 1, .1], 1); L([.12, 1, .05], [.02, 1, .1], 1); }
    else if (st.saw) { R([-.1, -.55, 1], [0, -.35, 1], 1); L([.1, -.55, 1], [0, -.35, 1], 1); }
    else if (st.camp && night) { R([-.1, -.4, 1], [0, .15, 1], 1); L([.1, -.4, 1], [0, .15, 1], 1); }
    else if (!hk) { R([-.05, -1, .45], [0, -.35, 1], 1); L([.05, -1, .45], [0, -.35, 1], 1); } // 손은 무릎 위
  }
  switch (name) {
    case 'kick': aimBone(r, B.RightUpLeg, B.RightLeg, [0, -.45, 1], s); break;
    case 'pour': R([0, -.35, 1], [0, -.6, 1], k); bendBone(r, B.Spine1, .25 * k); break;
    case 'pick': bendBone(r, B.Spine1, .75 * s); R([0, -1, .4], [0, -1, .3], s); L([0, -1, .4], [0, -1, .3], s); break;
    case 'give': R([-.1, -.1, 1], [0, 0, 1], k); L([.1, -.1, 1], [0, 0, 1], k); bendBone(r, B.Spine1, .12 * k); break;
    case 'throw': R(u < .45 ? [-.2, 1, -.25] : [0, .1, 1], u < .45 ? [0, 1, .1] : [0, -.2, 1], k); break;
    case 'cast': { const up = u < .4; R(up ? [-.1, 1, .1] : [-.1, .2, 1], up ? [0, 1, .2] : [0, .1, 1], k); L(up ? [.1, 1, .1] : [.1, .2, 1], up ? [0, 1, .2] : [0, .1, 1], k); break; }
    case 'reel': { const y = .25 + Math.sin(t * 14) * .2; R([-.15, y - .3, 1], [.3, y, 1], k); L([.15, y - .3, 1], [-.3, y, 1], k); bendBone(r, B.Spine1, -.15 * k); break; }
    case 'push': bendBone(r, B.Spine1, .5 * k); { const z = Math.sin(t * 9) * .3; R([-.1, -.7, 1 + z], [0, -.6, 1], k); L([.1, -.7, 1 - z], [0, -.6, 1], k); } break;
    case 'eat': R([-.1, -.7, .5], [.45, 1, .25], k); break;
    case 'catch': R(u < .3 ? [0, 1, .2] : [0, -.2 + (1 - u), 1], [0, .4, 1], s); break;
  }
}
const FORM_FX = { sing: '🎵', heart: '💖', sleepy: '💤', laugh: '😆', clap: '👏', wave: '👋' };

// ----- 메뉴 + 가족 모습 받기 -----
function gardenFormsUI() {
  const bar = document.getElementById('gemote'), menu = Object.assign(document.createElement('div'), { id: 'gforms', hidden: true });
  const open = Object.assign(document.createElement('button'), { textContent: '🪄', ariaLabel: '변신할 모습 고르기', title: '변신' }); open.ariaExpanded = 'false';
  open.onclick = () => { if (menu.hidden) fill(); menu.hidden = !menu.hidden; open.ariaExpanded = String(!menu.hidden); document.getElementById('gacts').hidden = true; };
  const fill = () => {
    const L = formLibs(), cur = (gd.people[ctrl] || {}).form || '';
    const sec = (title, codes) => `<b>${title}</b>` + codes.map(c => `<button data-f="${c}"${c === cur ? ' class="on"' : ''}>${formName(c)}</button>`).join('');
    menu.innerHTML = sec('🏠 원래대로', ['']) + sec('🧸 장난감 친구', L.a.map((_, i) => 'a' + i)) + sec('🧑 사람 친구', HUMANS.map((_, i) => 'h' + i));
  };
  menu.onclick = e => { const b = e.target.closest('button'); if (!b) return; menu.hidden = true; open.ariaExpanded = 'false'; const p = gd.people[ctrl]; if (!p) return; if (b.dataset.f[0] === 'h') gardenMsg('🪄 변신하는 중…', 2000); setForm(p, b.dataset.f, true); };
  document.getElementById('gtools').append(open); bar.parentNode.append(menu); // 왼쪽 위 도구 줄
}
function gardenFormsOpen() { // 정원에 들어올 때: 내 모습은 이 기기에 저장한 것
  const p = gd.people[ctrl]; if (p) setForm(p, localStorage.getItem('garden:form:' + ctrl) || '');
}
function gardenFormsLive() { // 가족이 고른 모습 (같이 접속하지 않아도 정원에 그 모습으로 나옴)
  if (!gd.db || gd.formsOn === gd.db) return; gd.formsOn = gd.db;
  const mine = localStorage.getItem('garden:form:' + ctrl) || ''; gd.db.set('gardenWorld/forms/' + ctrl, mine).catch(() => {});
  gd.db.on('gardenWorld/forms', all => { for (const [id, code] of Object.entries(all || {})) if (id !== ctrl && gd.people[id]) setForm(gd.people[id], typeof code === 'string' ? code : ''); });
}
