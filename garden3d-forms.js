// 정원 🪄 변신 — 1 어린이타입 · 2 동글판타지 (.gtest 미리보기에서 옮겨 온 그대로) · 3 인간형 (Mixamo, models/)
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
function formLibFan() { // [이름, 아이?, 설명, 만들기(g)]
  const THREE = gd.T;
  const DS = THREE.DoubleSide;
  const M = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .5, ...o });
  const cloth = (c, o) => M(c, { roughness: .85, sheen: .7, sheenRoughness: .6, sheenColor: new THREE.Color('#ffffff'), side: DS, ...o });
  const leather = c => M(c, { roughness: .55, clearcoat: .3, clearcoatRoughness: .5 });
  const metal = c => M(c, { metalness: .9, roughness: .25, clearcoat: .5 });
  const gold = () => metal('#e0b040');
  const wood = c => M(c || '#8a5a35', { roughness: .7 });
  const glow = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.4 });
  const skinM = c => M(c, { roughness: .55, sheen: .25, sheenColor: new THREE.Color('#ffd5c0'), clearcoat: .08 });
  const hairM = c => M(c, { roughness: .45, sheen: .8, sheenRoughness: .35, sheenColor: new THREE.Color('#ffffff'), side: DS });
  const DARK = M('#2a1d1a', { roughness: .2, clearcoat: 1 });

  function add(par, geo, mat, x = 0, y = 0, z = 0, s) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (s) m.scale.set(...s); par.add(m); return m; }
  const S = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
  const tube = (r1, r2, len, seg = 20) => { const g = new THREE.CylinderGeometry(r2, r1, len, seg); g.translate(0, -len / 2, 0); return g; }; // 위(0)에서 아래(-len)로
  function lathe(pts, seg = 32) { // 겉면 법선이 바깥을 보게
    const mk = p => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    let geo = mk(pts); const n = geo.attributes.normal, p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (Math.hypot(x, z) > .02) { if (n.getX(i) * x + n.getZ(i) * z < 0) geo = mk([...pts].reverse()); break; } }
    return geo;
  }

  // ----- 사람 몸 (H 키, hr 몇 등신) -----
  function human(g, o) { const r = human_(g, o); g.userData.h = r; return r; } // 팔을 움직이려고 기억해 둠
  function human_(g, o) {
    const H = o.H, hh = H / o.hr, kid = o.hr < 6, f = o.f, stocky = o.stocky ? 1.3 : 1;
    const headR = hh * .5, headY = H - hh * .5, chinY = H - hh, shY = chinY - hh * .2, hipY = H * (kid ? .46 : o.stocky ? .4 : .5);
    const sw = hh * (kid ? .8 : .98) * stocky * (f ? .86 : 1), hipW = sw * (f ? .9 : .78), waist = sw * (f ? .6 : .74) * (o.stocky ? 1.15 : 1), chest = sw * .84;
    const skin = skinM(o.skin || '#f2c4a2'), shirt = o.shirtM || cloth(o.shirt || '#ffffff'), pants = o.pantsM || cloth(o.pants || '#5c4a3a');
    const body = new THREE.Group(); g.add(body);
    const L = shY - hipY;
    add(body, lathe([[0, hipY - hh * .3], [hipW * .7, hipY - hh * .26], [hipW * .95, hipY - hh * .12], [hipW, hipY], [waist, hipY + L * .42], [chest, hipY + L * .72], [sw * .9, shY - hh * .14], [sw * .78, shY - hh * .02], [sw * .5, shY + hh * .08], [hh * .24, shY + hh * .14]]), shirt, 0, 0, 0, [1, 1, .62]);
    add(body, tube(hh * .21, hh * .25, chinY + hh * .15 - shY), skin, 0, chinY + hh * .15, 0); // 목
    // 머리
    const head = new THREE.Group(); head.position.y = headY; body.add(head);
    add(head, S(headR, 40, 30), skin, 0, 0, 0, [.84, 1, .92]);
    add(head, S(headR * .62, 24, 16), skin, 0, -headR * .45, headR * .18, [1, .8, .95]); // 턱
    const ey = kid ? -headR * .12 : -headR * .04, es = headR * (kid ? .18 : .14);
    for (const sd of [-1, 1]) {
      add(head, S(es, 20, 14), M('#ffffff', { roughness: .2 }), sd * headR * .33, ey, headR * .8, [1, .8, .5]);
      const iris = add(head, S(es * .72, 20, 14), M(o.eye || '#3b2a20', { roughness: .1, clearcoat: 1 }), sd * headR * .33, ey - es * .05, headR * .84, [1, 1.05, .5]);
      add(head, S(es * .2, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), sd * headR * .33 - es * .2, ey + es * .25, headR * .9);
      const br = add(head, new THREE.BoxGeometry(es * 1.9, es * .28, es * .3), hairM(o.brow || o.hair || '#3b2a20'), sd * headR * .34, ey + es * 1.35, headR * .82); br.rotation.z = sd * (o.angry ? .25 : -.1);
      if (o.elf) { const e = add(head, new THREE.ConeGeometry(headR * .16, headR * .75, 12), skin, sd * headR * .86, headR * .15, -headR * .05); e.rotation.z = -sd * 1.05; e.rotation.x = -.35; }
      else add(head, S(headR * .17, 12, 10), skin, sd * headR * .83, -headR * .05, -headR * .02, [.5, 1, .8]);
      if (kid || f) add(head, new THREE.CircleGeometry(headR * .14, 20), new THREE.MeshBasicMaterial({ color: '#ff8f8f', transparent: true, opacity: .35 }), sd * headR * .48, -headR * .3, headR * .78).lookAt(sd * headR * 3, -headR, headR * 4);
    }
    add(head, S(headR * .1, 12, 10), skin, 0, -headR * .22, headR * .92, [1, .9, 1.1]); // 코
    const mo = add(head, new THREE.TorusGeometry(headR * .12, headR * .025, 8, 16, Math.PI), M(f || kid ? '#d2556a' : '#9a4a44'), 0, -headR * .45, headR * .83); mo.rotation.z = Math.PI;
    // 머리카락
    const hm = hairM(o.hair || '#3b2a20'), st = o.hairStyle || 'short';
    if (st !== 'none') {
      const cap = add(head, new THREE.SphereGeometry(headR * 1.08, 40, 20, 0, Math.PI * 2, 0, Math.PI * .52), hm, 0, headR * .05, -headR * .04, [.88, 1, .97]); cap.rotation.x = -.18;
      add(head, S(headR * .5, 20, 12), hm, -headR * .3, headR * .62, headR * .5, [1.3, .45, .7]); // 앞머리
      if (st === 'long' || st === 'pony' || st === 'bun' || st === 'twin') add(head, S(headR * 1.02, 32, 20), hm, 0, -headR * .05, -headR * .2, [.9, 1, .92]);
      if (st === 'long') add(head, new THREE.CylinderGeometry(headR * .95, headR * 1.15, hh * 1.5, 28, 1, true, Math.PI / 2, Math.PI), hm, 0, -hh * .65, -headR * .1, [.9, 1, .75]);
      if (st === 'pony') { add(head, S(headR * .25), hm, 0, headR * .3, -headR * .95); const p = add(head, new THREE.CapsuleGeometry(headR * .22, hh * .8, 6, 14), hm, 0, -hh * .35, -headR * 1.1); p.rotation.x = .15; }
      if (st === 'bun') add(head, S(headR * .38), hm, 0, headR * .75, -headR * .55);
      if (st === 'twin') for (const sd of [-1, 1]) { add(head, S(headR * .24), hm, sd * headR * .78, headR * .25, -headR * .35); const p = add(head, new THREE.CapsuleGeometry(headR * .2, hh * .55, 6, 14), hm, sd * headR * .95, -hh * .25, -headR * .4); p.rotation.z = sd * .15; }
    }
    if (o.beard) { const bm = hairM(o.beard); add(head, S(headR * .7, 28, 20), bm, 0, -headR * .7, headR * .4, [1, o.beardLong || 1.2, .7]); for (const sd of [-1, 1]) { const m = add(head, new THREE.CapsuleGeometry(headR * .08, headR * .35, 6, 10), bm, sd * headR * .2, -headR * .33, headR * .85); m.rotation.z = sd * 1.2; } }
    // 팔: 어깨 → 팔꿈치 → 손 (손 그룹에 물건을 쥠)
    const up = L * (kid ? .62 : .66), fore = L * (kid ? .55 : .6), arms = {};
    for (const sd of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(sd * sw * .92, shY - hh * .1, 0); a.rotation.z = sd * .16; body.add(a);
      add(a, S(hh * .2 * stocky, 20, 14), o.sleeveM || shirt, 0, 0, 0);
      add(a, tube(hh * .18 * stocky, hh * .14 * stocky, up), o.sleeveM || shirt);
      const el = new THREE.Group(); el.position.y = -up; a.add(el); el.rotation.x = -.28;
      add(el, tube(hh * .14 * stocky, hh * .1 * stocky, fore), o.foreM || (o.shortSleeve ? skin : o.sleeveM || shirt));
      if (o.glove) add(el, tube(hh * .13 * stocky, hh * .13 * stocky, fore * .35), o.glove, 0, -fore * .65, 0);
      const hand = new THREE.Group(); hand.position.y = -fore - hh * .12; el.add(hand);
      add(hand, S(hh * .13 * stocky, 16, 12), o.glove || skin, 0, 0, 0, [.75, 1.1, .55]);
      arms[sd < 0 ? 'L' : 'R'] = { a, el, hand };
    }
    // 다리
    const knee = hipY * .52;
    for (const sd of [-1, 1]) {
      const x = sd * hipW * .55;
      add(body, tube(hh * .3 * stocky * (f ? 1.05 : 1), hh * .21 * stocky, hipY - knee + hh * .05), pants, x, hipY, 0);
      add(body, tube(hh * .2 * stocky, hh * .13 * stocky, knee - hh * .06), o.bootsM && o.highBoots ? o.bootsM : pants, x, knee, 0);
      if (o.bootsM && !o.highBoots) add(body, tube(hh * .19 * stocky, hh * .17 * stocky, knee * .45), o.bootsM, x, knee * .5, 0);
      add(body, new THREE.CapsuleGeometry(hh * .13 * stocky, hh * .36, 6, 12), o.bootsM || leather('#4a3428'), x, hh * .09, hh * .14).rotation.x = Math.PI / 2;
    }
    // 옷 덧붙이기
    if (o.robe) add(body, lathe([[waist * 1.02, hipY + L * .35], [hipW * 1.05, hipY], [hipW * 1.25 + (hipY - .05) * .32, .05], [0, .05]]), o.robe, 0, 0, 0, [1, 1, .8]);
    if (o.skirt) add(body, lathe([[waist * 1.03, hipY + L * .3], [hipW * 1.1, hipY], [hipW * 1.15 + o.skirt * .45, hipY - o.skirt], [0, hipY - o.skirt]]), o.skirtM, 0, 0, 0, [1, 1, .85]);
    if (o.belt) add(body, new THREE.TorusGeometry(waist * 1.08, hh * .05, 8, 32), o.belt, 0, hipY + L * .22, 0, [1, .62 / 1, 1]).rotation.x = Math.PI / 2;
    if (o.cape) add(body, new THREE.CylinderGeometry(sw * .95, sw * 1.6, shY - o.capeTo, 30, 1, true, Math.PI / 2, Math.PI), o.cape, 0, (shY + o.capeTo) / 2, -hh * .08, [1, 1, .62]);
    return { H, hh, headR, head, body, arms, shY, hipY, sw, waist, L, handY: shY - hh * .1 - up - fore - hh * .1 };
  }

  // ----- 물건 -----
  const sword = (len, mat) => { const s = new THREE.Group(); add(s, new THREE.BoxGeometry(.05, len, .014), mat || metal('#dfe6ee'), 0, len / 2 + .07, 0); add(s, new THREE.ConeGeometry(.036, .07, 4), mat || metal('#dfe6ee'), 0, len + .1, 0, [1, 1, .3]); add(s, new THREE.BoxGeometry(.2, .03, .04), gold(), 0, .06, 0); add(s, tube(.018, .018, .12), leather('#4a2f20'), 0, .05, 0); add(s, S(.026), gold(), 0, -.08, 0); return s; };
  const staff = (len, top) => { const s = new THREE.Group(); add(s, new THREE.CylinderGeometry(.018, .024, len, 10), wood('#6b4423'), 0, 0, 0); if (top) top(s, len / 2); return s; };

  // ----- 10명 -----
  const CHARS = [
    ['기사', 0, '은빛 갑옷과 푸른 망토 · 검과 방패', g => {
      const p = human(g, { H: 1.8, hr: 6.8, hair: '#4a3020', shirtM: metal('#c9d1da'), sleeveM: metal('#b8c2cc'), pantsM: metal('#aab4be'), bootsM: metal('#8f9aa5'), highBoots: true, glove: metal('#8f9aa5'), cape: cloth('#2f5fd0'), capeTo: .35, belt: leather('#5a3b28'), angry: true });
      for (const sd of [-1, 1]) add(p.body, S(p.hh * .3, 24, 16, 0), metal('#d5dce4'), sd * p.sw * .92, p.shY - p.hh * .02, 0, [1, .7, 1]);
      add(p.body, new THREE.CircleGeometry(p.hh * .18, 24), gold(), 0, p.hipY + p.L * .62, p.sw * .55 * .62 + .02);
      const sw = sword(.85); sw.rotation.x = Math.PI * .58; p.arms.R.hand.add(sw);
      const sh = new THREE.Group(); p.arms.L.el.add(sh); sh.position.set(-.06, -p.L * .35, .02); sh.rotation.z = Math.PI / 2;
      add(sh, new THREE.CylinderGeometry(.24, .24, .04, 6), cloth('#2f5fd0', { side: THREE.FrontSide }), 0, 0, 0, [1, 1, 1.25]); add(sh, new THREE.CylinderGeometry(.25, .25, .03, 6, 1, true), gold(), 0, 0, 0, [1, 1, 1.25]); add(sh, new THREE.CylinderGeometry(.06, .06, .05, 16), gold(), 0, -.03, 0);
    }],
    ['대마법사', 0, '별무늬 보라 로브 · 긴 수염 · 빛나는 지팡이', g => {
      const robe = cloth('#5f3dc4'), p = human(g, { H: 1.82, hr: 7, hair: '#e9ecef', beard: '#f1f3f5', beardLong: 2.4, brow: '#e9ecef', shirtM: robe, robe, sleeveM: robe, belt: gold(), skin: '#e8b896' });
      const hat = new THREE.Group(); hat.position.y = p.headR * .6; hat.rotation.x = -.12; p.head.add(hat);
      add(hat, new THREE.CylinderGeometry(p.headR * 2.1, p.headR * 2.1, .02, 36), robe, 0, 0, 0);
      const cone = add(hat, new THREE.ConeGeometry(p.headR * 1.1, p.hh * 1.9, 32), robe, 0, p.hh * .95, -.04); cone.rotation.x = -.25;
      for (let i = 0; i < 5; i++) add(hat, new THREE.OctahedronGeometry(.025), gold(), Math.cos(i * 1.3) * p.headR * .9, .08 + i * .06, Math.sin(i * 1.3) * p.headR * .9 * .9);
      p.arms.R.a.rotation.x = -.35; const s = staff(1.75, (s, top) => { add(s, S(.07), glow('#74c0fc'), 0, top + .06, 0); add(s, new THREE.TorusGeometry(.08, .012, 8, 24), gold(), 0, top + .06, 0); }); s.position.y = .875 - p.handY - .05; s.rotation.x = .3; p.arms.R.hand.add(s);
    }],
    ['엘프 궁수', 0, '뾰족 귀 · 숲빛 옷 · 활과 화살통', g => {
      const p = human(g, { H: 1.78, hr: 7.1, f: 1, elf: 1, hair: '#f4d58d', hairStyle: 'long', eye: '#2f9e44', shirt: '#2b8a3e', sleeveM: cloth('#2b8a3e'), pants: '#5c4033', bootsM: leather('#6b4a2f'), highBoots: true, belt: leather('#8a5a35'), skirt: .28, skirtM: cloth('#37b24d'), cape: cloth('#1e5631'), capeTo: .7, skin: '#f6d2b8' });
      add(p.head, new THREE.TorusGeometry(p.headR * .98, .01, 8, 40), gold(), 0, p.headR * .35, 0, [.9, 1, 1]).rotation.x = Math.PI / 2 - .2;
      const bow = new THREE.Group(), r = .5; const arc = new THREE.TorusGeometry(r, .016, 8, 40, Math.PI * .8); arc.rotateZ(-Math.PI * .4); add(bow, arc, wood('#7a4a28'), -r * .6, 0, 0);
      add(bow, new THREE.CylinderGeometry(.003, .003, 2 * r * Math.sin(Math.PI * .4), 4), M('#ffffff'), -r * .6 + r * Math.cos(Math.PI * .4), 0, 0); bow.rotation.y = -Math.PI / 2; p.arms.L.hand.add(bow);
      const q = new THREE.Group(); q.position.set(.1, p.shY - .25, -p.hh * .45); q.rotation.z = -.35; p.body.add(q); add(q, new THREE.CylinderGeometry(.06, .05, .5, 16), leather('#7a4a28'));
      for (let i = 0; i < 4; i++) { add(q, new THREE.CylinderGeometry(.005, .005, .25, 4), wood('#c8955f'), (i - 1.5) * .025, .32, 0); add(q, new THREE.ConeGeometry(.02, .06, 3), cloth('#f8f9fa'), (i - 1.5) * .025, .42, 0); }
    }],
    ['성직자', 0, '하얀 로브와 금장식 · 치유의 지팡이', g => {
      const robe = cloth('#f8f9fa'), p = human(g, { H: 1.72, hr: 6.9, f: 1, hair: '#c2410c', hairStyle: 'pony', eye: '#1971c2', shirtM: robe, sleeveM: robe, robe, belt: gold(), skin: '#f8d6c0' });
      add(p.body, new THREE.BoxGeometry(.06, .62, .01), gold(), 0, p.hipY - .12, p.sw * .78 * .8 + .03); add(p.body, new THREE.BoxGeometry(.16, .05, .01), gold(), 0, p.hipY + p.L * .6, p.sw * .55 + .03);
      add(p.head, new THREE.TorusGeometry(p.headR * .95, .012, 8, 40), gold(), 0, p.headR * .45, 0, [.9, 1, 1]).rotation.x = Math.PI / 2 - .25;
      p.arms.R.a.rotation.x = -.35; const s = staff(1.6, (s, top) => { add(s, new THREE.TorusGeometry(.1, .016, 10, 30), gold(), 0, top + .1, 0); add(s, S(.04), glow('#ffe066'), 0, top + .1, 0); for (const sd of [-1, 1]) add(s, S(.05, 12, 8), cloth('#ffffff'), sd * .12, top + .02, 0, [1.4, .5, .3]); }); s.position.y = .8 - p.handY - .05; s.rotation.x = .3; p.arms.R.hand.add(s);
    }],
    ['드워프 전사', 0, '작고 다부진 몸 · 땋은 붉은 수염 · 도끼', g => {
      const p = human(g, { H: 1.35, hr: 4.9, stocky: 1, hair: '#b8461b', beard: '#c9541f', beardLong: 2, brow: '#b8461b', shirt: '#8c5a3c', sleeveM: cloth('#8c5a3c'), shirtM: metal('#9aa4ae'), pants: '#5a4636', bootsM: leather('#3b2a20'), belt: gold(), angry: true, skin: '#e7b08c' });
      const helm = add(p.head, new THREE.SphereGeometry(p.headR * 1.1, 32, 16, 0, Math.PI * 2, 0, Math.PI * .5), metal('#b0b8c0'), 0, p.headR * .1, -p.headR * .03, [.9, 1, .97]);
      add(p.head, new THREE.TorusGeometry(p.headR * .99, .02, 8, 40), gold(), 0, p.headR * .12, -p.headR * .03, [.9, 1, .98]).rotation.x = Math.PI / 2;
      for (const sd of [-1, 1]) { const h = add(p.head, new THREE.ConeGeometry(p.headR * .18, p.headR * .9, 16), M('#f1e3c7', { roughness: .4 }), sd * p.headR * .95, p.headR * .55, 0); h.rotation.z = -sd * .9; }
      const ax = new THREE.Group(); ax.rotation.x = Math.PI * .55; p.arms.R.hand.add(ax); add(ax, tube(.022, .022, .75), wood('#6b4423'), 0, .55, 0);
      const blade = new THREE.CylinderGeometry(.2, .2, .025, 24, 1, false, 0, Math.PI); add(ax, blade, metal('#dfe6ee'), .02, .52, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2);
    }],
    ['도적', 0, '두건과 가죽 갑옷 · 쌍단검', g => {
      const p = human(g, { H: 1.78, hr: 7, hair: '#1f1f24', eye: '#5f3dc4', shirtM: leather('#3d3a4a'), sleeveM: cloth('#2b2a33'), pants: '#2b2a33', bootsM: leather('#1f1a17'), highBoots: true, glove: leather('#1f1a17'), belt: leather('#6b4a2f'), cape: cloth('#3b3355'), capeTo: .75, angry: true });
      add(p.head, new THREE.SphereGeometry(p.headR * 1.14, 36, 20, 0, Math.PI * 2, 0, Math.PI * .6), cloth('#3b3355'), 0, p.headR * .02, -p.headR * .12, [.92, 1.05, 1.05]).rotation.x = -.35;
      add(p.head, new THREE.CylinderGeometry(p.headR * .85, p.headR * .95, p.headR * .55, 28, 1, true, -Math.PI * .6, Math.PI * 1.2), cloth('#2b2a33'), 0, -p.headR * .55, 0, [.95, 1, 1.02]); // 얼굴 가리개
      for (const s of ['L', 'R']) { const d = sword(.3, metal('#c9d1da')); d.rotation.x = Math.PI * (s === 'R' ? .55 : .45); d.scale.setScalar(.9); p.arms[s].hand.add(d); }
    }],
    ['꼬마 기사', 1, '커다란 투구 · 나무 칼 · 빨간 방패', g => {
      const p = human(g, { H: 1.2, hr: 4.6, hair: '#5c3a21', shirt: '#4dabf7', shirtM: metal('#c9d1da'), sleeveM: cloth('#4dabf7'), pants: '#364fc7', bootsM: leather('#6b4a2f'), belt: leather('#8a5a35'), cape: cloth('#e03131'), capeTo: .3 });
      const helm = new THREE.Group(); helm.position.y = p.headR * .2; p.head.add(helm);
      add(helm, new THREE.SphereGeometry(p.headR * 1.18, 32, 16, 0, Math.PI * 2, 0, Math.PI * .5), metal('#d5dce4'), 0, 0, 0, [.92, 1.05, 1]);
      add(helm, new THREE.ConeGeometry(.04, .2, 12), cloth('#e03131'), 0, p.headR * 1.3, -.02).rotation.x = -.6;
      const sw = sword(.45, wood('#c8955f')); sw.rotation.x = -Math.PI * .1; sw.position.z = .03; p.arms.R.a.rotation.x = -.9; p.arms.R.hand.add(sw);
      const sh = new THREE.Group(); p.arms.L.el.add(sh); sh.position.set(-.05, -p.L * .3, 0); sh.rotation.z = Math.PI / 2;
      add(sh, new THREE.CylinderGeometry(.17, .17, .035, 32), cloth('#e03131', { side: THREE.FrontSide })); add(sh, new THREE.TorusGeometry(.17, .015, 8, 32), gold(), 0, 0, 0).rotation.x = Math.PI / 2; add(sh, S(.04, 12, 8), gold(), 0, -.025, 0);
    }],
    ['견습 마법사', 1, '큰 모자 · 별 지팡이 · 보라 망토', g => {
      const p = human(g, { H: 1.18, hr: 4.5, f: 1, hair: '#f08c00', hairStyle: 'twin', eye: '#7048e8', shirt: '#ffffff', sleeveM: cloth('#ffffff'), skirt: .28, skirtM: cloth('#845ef7'), pants: '#f1f3f5', bootsM: leather('#5f3dc4'), highBoots: true, cape: cloth('#5f3dc4'), capeTo: .25, belt: gold() });
      const hat = new THREE.Group(); hat.position.y = p.headR * .55; hat.rotation.z = .12; p.head.add(hat);
      add(hat, new THREE.CylinderGeometry(p.headR * 2, p.headR * 2, .02, 36), cloth('#5f3dc4'));
      const c = add(hat, new THREE.ConeGeometry(p.headR * 1.05, p.hh * 1.3, 32), cloth('#5f3dc4'), .03, p.hh * .62, 0); c.rotation.z = -.3;
      add(hat, new THREE.CylinderGeometry(p.headR * 1.06, p.headR * 1.06, .05, 32, 1, true), cloth('#ffd43b'), 0, .035, 0);
      p.arms.R.a.rotation.x = -1.1; const w = new THREE.Group(); w.rotation.x = -.3; p.arms.R.hand.add(w); add(w, tube(.012, .01, .32), wood('#8a5a35'), 0, .3, 0); add(w, new THREE.OctahedronGeometry(.055), glow('#ffd43b'), 0, .34, 0, [1, 1, .4]);
    }],
    ['숲의 요정', 1, '꽃 머리띠 · 나뭇잎 옷 · 반짝 날개', g => {
      const p = human(g, { H: 1.12, hr: 4.4, f: 1, hair: '#8ce99a', hairStyle: 'long', eye: '#0ca678', shirt: '#69db7c', sleeveM: cloth('#69db7c'), shortSleeve: 1, skirt: .3, skirtM: cloth('#40c057'), pants: '#f8d6c0', bootsM: leather('#2b8a3e'), skin: '#ffe1cf' });
      for (let i = 0; i < 7; i++) { const a = -Math.PI * .1 + i / 6 * Math.PI * 1.2; add(p.head, S(.035, 12, 8), cloth(['#ff8787', '#ffd43b', '#f783ac', '#ffffff', '#b197fc'][i % 5]), Math.cos(a) * p.headR * .95 * .88, p.headR * .55, Math.sin(a) * p.headR * .8); }
      const wm = M('#d0f4ff', { transmission: .8, thickness: .05, roughness: .1, iridescence: 1, side: THREE.DoubleSide, transparent: true, opacity: .85 });
      for (const sd of [-1, 1]) for (const [y, s, a] of [[.12, .3, .5], [-.08, .2, .9]]) { const w = add(p.body, new THREE.CircleGeometry(s, 32), wm, sd * s * .9, p.shY + y - .1, -p.hh * .3, [1, .55, 1]); w.rotation.set(0, sd * .5, sd * a); }
    }],
    ['꼬마 공주', 1, '분홍 드레스 · 왕관 · 하트 지팡이', g => {
      const dress = cloth('#f783ac'), p = human(g, { H: 1.15, hr: 4.5, f: 1, hair: '#ffe066', hairStyle: 'long', eye: '#1c7ed6', shirtM: dress, sleeveM: cloth('#fcc2d7'), shortSleeve: 1, robe: dress, belt: cloth('#ffffff'), skin: '#ffe1cf' });
      const cr = new THREE.Group(); cr.position.y = p.headR * .78; p.head.add(cr); add(cr, new THREE.CylinderGeometry(p.headR * .5, p.headR * .55, .07, 24, 1, true), gold());
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(cr, new THREE.ConeGeometry(.025, .07, 8), gold(), Math.cos(a) * p.headR * .5, .06, Math.sin(a) * p.headR * .5); }
      add(cr, S(.025, 12, 8), glow('#ff6b9d'), 0, .02, p.headR * .55);
      for (let i = 0; i < 3; i++) add(p.body, new THREE.TorusGeometry(p.waist * (1.4 + i * .35), .012, 8, 40), cloth('#ffffff'), 0, p.hipY - .1 - i * .15, 0, [1, .85, 1]).rotation.x = Math.PI / 2;
      p.arms.R.a.rotation.x = -.8; const w = new THREE.Group(); w.rotation.x = -.5; p.arms.R.hand.add(w); add(w, tube(.012, .012, .3), gold(), 0, .28, 0);
      const hs = new THREE.Shape(); hs.moveTo(0, -.05); hs.bezierCurveTo(-.09, .01, -.04, .07, 0, .03); hs.bezierCurveTo(.04, .07, .09, .01, 0, -.05);
      add(w, new THREE.ExtrudeGeometry(hs, { depth: .02, bevelEnabled: true, bevelSize: .006, bevelThickness: .006 }), glow('#ff6b9d'), 0, .33, -.01);
    }],
  ];

  // ----- 카드 + 장면 -----
  return CHARS.map(([n, , d, b]) => [n, d, b]);
}

// ----- 🪄 변신: 고른 모습으로 바꾸기 -----
// 모습 번호: '' 원래 모습 · a0~a9 어린이타입 · b0~b9 동글판타지 · h0~h4 인간형 (models/h*.glb, 움직임은 models/anims.glb)
const HUMANS = ['민트 단발', '빨간 원피스', '곱슬 양갈래', '모션캡처 아저씨', '황금 갑옷 전사'];
const FORM_H = 2.1; // 원래 정원 캐릭터 키
const formLibs = () => gd.formLibs ||= { a: formLibToy(), b: formLibFan() };
const formName = code => !code ? '원래 모습' : code[0] === 'h' ? HUMANS[+code.slice(1)] : formLibs()[code[0]][+code.slice(1)][0];
const formOk = code => code === '' || /^[ab]\d$/.test(code) && !!formLibs()[code[0]][+code[1]] || /^h\d$/.test(code) && +code[1] < HUMANS.length;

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
  const rig = fitForm(id, model), mix = new T.AnimationMixer(model), hips = model.getObjectByName('mixamorigHips');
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
  if (r.mix) { // 인간형: 진짜 움직임 (서기·걷기·달리기·점프)
    const want = name === 'jump' ? 'jump' : moving && !p.sitting ? (p === gd.people[ctrl] || p.live ? 'run' : 'walk') : 'idle', next = r.acts[want] || r.acts.idle;
    if (next && next !== r.cur) { next.reset().play(); if (r.cur) next.crossFadeFrom(r.cur, .2, false); r.cur = next; }
    r.mix.update(dt); if (p.sitting) by = .55; // 앉는 움직임이 없어서 의자 위에 섬
    if (name === 'jump') by += 3.6 * u * (1 - u); // 몸짓만 하지 않고 실제로 떠오름
  } else { // 어린이·동글판타지: 통통 튀며
    if (moving) { by = Math.abs(Math.sin(t * 9)) * .14; sway = Math.sin(t * 9) * .08; } else by = Math.abs(Math.sin(t * 2.2 + p.x)) * .02;
    if (name === 'jump') by += 3.6 * u * (1 - u);
    if (['dance', 'play', 'laugh', 'clap'].includes(name)) by += Math.abs(Math.sin(t * 8)) * .18 * k;
    if (r.arms) { const s = moving ? Math.sin(t * 9) * .6 : 0, up = ['wave', 'here', 'heart', 'play', 'dance'].includes(name) ? 2.4 * k : 0; r.arms.L.a.rotation.x = -s; r.arms.R.a.rotation.x = s; r.arms.R.a.rotation.z = .16 + up; if (name !== 'wave' && name !== 'here') r.arms.L.a.rotation.z = -.16 - up; }
    if (r.bulb) r.bulb.material.emissiveIntensity = 1.5 + Math.sin(t * 6) * 1.2;
    if (r.wobble) r.wobble.scale.set(1.05 + Math.sin(t * 5) * .04, .85 - Math.sin(t * 5) * .04, 1 + Math.sin(t * 5) * .04);
  }
  r.body.position.y = by; r.body.rotation.set(tilt, 0, sway);
  turnChar(p, dt, spin);
  return by;
}
const FORM_FX = { sing: '🎵', heart: '💖', sleepy: '💤', laugh: '😆', clap: '👏', wave: '👋' };

// ----- 메뉴 + 가족 모습 받기 -----
function gardenFormsUI() {
  const bar = document.getElementById('gemote'), menu = Object.assign(document.createElement('div'), { id: 'gforms', hidden: true });
  const open = Object.assign(document.createElement('button'), { textContent: '🪄 변신 ▾', className: 'big', ariaLabel: '변신할 모습 고르기' }); open.ariaExpanded = 'false';
  open.onclick = () => { if (menu.hidden) fill(); menu.hidden = !menu.hidden; open.ariaExpanded = String(!menu.hidden); document.getElementById('gacts').hidden = true; };
  const fill = () => {
    const L = formLibs(), cur = (gd.people[ctrl] || {}).form || '';
    const sec = (title, codes) => `<b>${title}</b>` + codes.map(c => `<button data-f="${c}"${c === cur ? ' class="on"' : ''}>${formName(c)}</button>`).join('');
    menu.innerHTML = sec('🏠 원래대로', ['']) + sec('1 · 어린이타입', L.a.map((_, i) => 'a' + i)) + sec('2 · 동글판타지', L.b.map((_, i) => 'b' + i)) + sec('3 · 인간형', HUMANS.map((_, i) => 'h' + i));
  };
  menu.onclick = e => { const b = e.target.closest('button'); if (!b) return; menu.hidden = true; open.ariaExpanded = 'false'; const p = gd.people[ctrl]; if (!p) return; if (b.dataset.f[0] === 'h') gardenMsg('🪄 변신하는 중…', 2000); setForm(p, b.dataset.f, true); };
  bar.prepend(open); bar.parentNode.append(menu);
}
function gardenFormsOpen() { // 정원에 들어올 때: 내 모습은 이 기기에 저장한 것
  const p = gd.people[ctrl]; if (p) setForm(p, localStorage.getItem('garden:form:' + ctrl) || '');
}
function gardenFormsLive() { // 가족이 고른 모습 (같이 접속하지 않아도 정원에 그 모습으로 나옴)
  if (!gd.db || gd.formsOn === gd.db) return; gd.formsOn = gd.db;
  const mine = localStorage.getItem('garden:form:' + ctrl) || ''; gd.db.set('gardenWorld/forms/' + ctrl, mine).catch(() => {});
  gd.db.on('gardenWorld/forms', all => { for (const [id, code] of Object.entries(all || {})) if (id !== ctrl && gd.people[id]) setForm(gd.people[id], typeof code === 'string' ? code : ''); });
}
