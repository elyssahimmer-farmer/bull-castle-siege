// raider.js: a Bull night raider (DESIGN §6 "raider", §9 rows 275-330, Gentle handling; research §17b, §17h).
// Vegetius IV.18: while the enemy sleeps, men carry "lamps in lanterns" ("in lanternis portant lucernas"), tear the hides
// off the enemy's engine and set it alight. Four Bulls slip out of the postern at night, creep round the moat, tear a
// hide off the empty Lion ram, set a small bundle of tow and sticks on its roof, touch the lantern to it and run home.
// He's the approved Bull spearman (bullSpear.js: same body, tunic red, boots, faces) with no helmet, no shield and no
// spear: a close dark red hood with a shoulder cape and a short tail (liripipe) behind, as men wore them about 1400, over
// the spearman's mail shirt (to mid-thigh, short sleeves) and red tunic, a small white bull (gold horns) on a red patch on the chest, dark hose, boots, and a belt with a
// knife in its sheath on the left hip (never drawn). Distinctive colour: the dark red hood. Distinctive shape: the hood's
// tail and the crouch, with a small warm lantern held low.
//
//   CHARACTERS.raider.build(ctx, B, kit, rig)                       the sheet's raider (?prop= ?v= ?gait= ?night=1)
//   CHARACTERS.raider.make(ctx, B, kit, rig, { prop: 'lantern' | 'bundle' | 'none', v: 0..3 })
//     prop 'lantern': a hooded iron lantern, one warm pane glowing, hanging low from the right hand (it stays upright
//       whatever the arm does). 'bundle': a bundle of tow and sticks tied with two bands, carried along the right
//       forearm against the side; it lifts above the hands, lying across, when the arms go up to the roof.
//       'none': empty hands (the two who tear the hide off).
//     v: the face under the hood (0 brown, bearded; 1 fair, clean-shaven; 2 dark, bearded; 3 red, full beard).
//   f.lantern, f.glow: the lantern's pivot and a pivot at the centre of its glowing pane (pane faces f.glow's +z).
//   f.glowWorld(v) → v: the pane's world position now (for a scene light). Call after f.set / f.pose.
//   f.addGlow({ light, intensity, distance }) → { pane, light }: an unlit warm pane over the painted one (one extra draw)
//     and, if light is true, a small warm PointLight in front of it; both ride on f.glow. Call before or after the bake.
//   f.bundle: the bundle's pivot. f.prop('lantern' | 'bundle', k) shows a prop 0..1 (hide the bundle once it's on the
//     roof: the fire is siegeworks.js's).
// Moving (Script.walk(points, speed, f, { base: () => ({ creep: 1 }) })):
//   { creep: 1 } the creep: knees bent, body forward, head up and glancing about, long slow steps with each foot planted
//     exactly (the legs solve their own knee angle), the lantern held low ahead. About 0.5-0.7 m/s.
//   { run: 1 }   a light jog home (the spearman's run), the lantern hand keeping its hold. About 2.2-2.6 m/s.
//   no base      the loose walk.
// Poses (add to f.base): stand, crouch, kneelReach (one knee down, both arms up to the eave), reach (standing, both
//   arms up to a higher hide), light (kneeling, the lantern lifted to the roof, the left hand cupped by it),
//   shh (crouched, the left forefinger on his lips: no mouth, so the finger goes where it would be).
// f.anim gives the moving versions for the choreographer, bound to the figure (its base and its prop's hold, f.hold);
// CHARACTERS.raider.anim.x(u, seed, f.base, f.hold) is the same unbound. u runs 0..1:
//   f.anim.stand(t), f.anim.crouch(t)   standing / crouched still, breathing, glancing about (t in seconds)
//   f.anim.tear(u)    ~3 s: reach up, grip, tug twice, pull the hide down and back, crouch again
//   f.anim.place(u)   ~3 s: kneel, lift the bundle up onto the eave, hands away (hide f.bundle at u = PLACE_AT), crouch
//   f.anim.light(u)   ~3.5 s: kneel, lift the lantern to the bundle, hold, lower it, crouch again
//   f.anim.shh(u)     ~3.5 s, the tap moment: down into a crouch, finger to lips, look left and right, back up
//   The finger shows by itself whenever the left hand is at the face; the lantern hangs upright and the bundle lifts
//   across the hands by themselves, so Script blends between any of these work.
//   CHARACTERS.raider.PLACE_AT = 0.56
// The pivots are back at rest when make returns, so the bake binds at rest.
// On the sheet: &prop=bundle|none, &v=2, &gait=creep|run (the walk view), &view=pose&pose=shh, &anim=shh|tear|place|light|creep|run,
//   &yaw=1.57, &p=af0:1.2 (try angles), &night=1 (blue night, the lantern lit).
(function () {
  'use strict';
  window.CHARACTERS = window.CHARACTERS || {};
  const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const win = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));

  const C = { mail: 0x8a8f92, tunic: 0xb5322a, hood: 0x5e1a18, hoodIn: 0x3a1210, hose: 0x4a3c38, boot: 0x5a4030, belt: 0x5a3e28,
    sheath: 0x4a3222, hilt: 0x8a6a44, pommel: 0xb8a070, badge: 0xefe9dc, horns: 0xd9a92c,
    iron: 0x46423e, ironLight: 0x6a645c, pane: 0xffc860, tow: 0xd8c288, towDark: 0xbfa66c, stick: 0x7a5a3a, band: 0x5e4230 };
  // the faces (the soldiers' four, bullSpear.js)
  const VARIANTS = [
    { hair: 0x6a4a30, beard: 'block', beardC: 0x5e402a, skin: 0xf2c9a8 },
    { hair: 0xc89c5c, beard: 'none', beardC: 0xb08848, skin: 0xf5d2b2 },
    { hair: 0x3e2c20, beard: 'block', beardC: 0x34251a, skin: 0xe2b692 },
    { hair: 0x8a4a2a, beard: 'full', beardC: 0x7a3e22, skin: 0xf0c4a0 },
  ];
  // the bull passant and its horns (bullSpear.js), facing dexter: the figure's right, the viewer's left
  const BULL = [[-0.48, 0.42], [-0.66, 0.42], [-0.9, 0.16], [-0.92, -0.02], [-0.7, -0.06], [-0.52, 0.0], [-0.48, -0.14],
    [-0.46, -0.22], [-0.66, -0.34], [-0.64, -0.46], [-0.52, -0.46], [-0.5, -0.36], [-0.36, -0.28],
    [-0.36, -0.66], [-0.2, -0.66], [-0.2, -0.28], [0.3, -0.28], [0.28, -0.66], [0.44, -0.66], [0.46, -0.38], [0.54, -0.66], [0.7, -0.66], [0.7, -0.12],
    [0.72, 0.14], [0.78, -0.3], [0.74, -0.44], [0.92, -0.46], [0.86, -0.3], [0.84, 0.24], [0.72, 0.34], [0.1, 0.36], [-0.2, 0.5], [-0.38, 0.52]];
  const HORNS = [[[-0.64, 0.38], [-0.52, 0.42], [-0.64, 0.58], [-0.8, 0.66], [-0.94, 0.76], [-0.84, 0.6], [-0.72, 0.48]],
    [[-0.5, 0.44], [-0.38, 0.46], [-0.3, 0.6], [-0.3, 0.78], [-0.4, 0.64], [-0.46, 0.54]]];

  // the little red shield the bull sits on, so it reads on the grey mail
  const PATCH = [[-1.12, 0.98], [1.12, 0.98], [1.12, 0.0], [0.95, -0.62], [0, -1.15], [-0.95, -0.62], [-1.12, 0.0]];
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
  const ccw = (p) => (area(p) < 0 ? p.slice().reverse() : p);
  function clip(poly, win) {
    let out = poly;
    for (let i = 0; i < win.length && out.length; i++) {
      const a = win[i], b = win[(i + 1) % win.length], inp = out;
      const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      out = [];
      for (let j = 0; j < inp.length; j++) {
        const p = inp[j], q = inp[(j + 1) % inp.length], sp = side(p), sq = side(q);
        if (sp >= 0) out.push(p);
        if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      }
    }
    return out;
  }

  function rest(f, extra) {
    for (const n of [f.torso, f.head, f.skirt].concat(f.legs, f.knees, f.arms, f.elbows, f.hands)) n.rotation.set(0, 0, 0);
    for (const n of extra || []) if (n) { n.rotation.set(0, 0, 0); n.quaternion.identity(); n.scale.setScalar(1); }
    f.hips.position.y = f.hipY;
    f.root.updateMatrixWorld(true);
  }
  function dims(f) {
    const S = f.spec, headH = f.H / S.heads, R = headH / 2, shHalf = S.shoulder * headH / 2, waistR = shHalf * S.waist;
    const tl = f.chinY - f.hipY, chestR = shHalf * 0.92, armR = Math.max(0.035, shHalf * 0.24);
    const tprof = [[R * 0.32, tl + 0.02], [shHalf * 0.62, tl * 0.99], [shHalf * 0.92, tl * 0.9], [chestR, tl * 0.55], [waistR, 0.0], [waistR * 0.95, -0.04]];
    const rAt = (prof, y) => { for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; if (y <= y0 && y >= y1) return r0 + (r1 - r0) * (y0 - y) / Math.max(1e-6, y0 - y1); } return prof[prof.length - 1][0]; };
    return { R, shHalf, waistR, hemR: waistR * S.hem, chestR, tl, armR, ua: tl * 0.5, fa: tl * 0.45, hs: R * 0.55, torsoR: (y) => rAt(tprof, y), rAt };
  }

  // ---------- the hood: a close cap, a band round the sides and back open at the face (lined dark inside, so you never
  // see through the gap), a short tail behind, and a shoulder cape that follows the arms a little ----------
  function hood(rig, f) {
    const { R, shHalf, tl } = dims(f), h = f.head, c = [0, R * 0.06, -R * 0.05], s = [R * 1.2, R * 1.2, R * 1.2];
    // the face opening is a quarter turn wide, centred on +z (a sphere's phi pi/2); the cap's facets line up with the band's
    const top = 1.12, ph0 = PI * 0.75, phLen = PI * 1.5;
    rig.piece(h, new THREE.SphereGeometry(1, 8, 2, ph0, TAU, 0, top), C.hood, c[0], c[1], c[2], { s });
    rig.piece(h, new THREE.SphereGeometry(1, 6, 3, ph0, phLen, top, 2.48 - top), C.hood, c[0], c[1], c[2], { s });
    // the lining: the same band a little smaller and turned inside out (a mirrored scale flips the winding)
    rig.piece(h, new THREE.SphereGeometry(1, 6, 1, ph0, phLen, top, 2.3 - top), C.hoodIn, c[0], c[1], c[2], { s: [-R * 1.15, R * 1.15, R * 1.15] });
    // a fringe of hair under the brow of the hood
    rig.piece(h, new THREE.SphereGeometry(1, 4, 1, PI * 0.2, PI * 0.6, 0.98, 0.42), f.spec.col.hair, c[0], c[1], c[2], { s: [R * 1.08, R * 1.08, R * 1.08] });
    // the tail (liripipe), from the back of the hood down behind the neck
    const tail = [V(0, R * 0.9, -R * 0.42), V(0, R * 0.7, -R * 1.06), V(0, R * 0.0, -R * 1.27), V(0, -R * 0.78, -R * 1.2)];
    rig.geo(h, window.Blocky.sweep(tail, [R * 0.18, R * 0.24, R * 0.17, R * 0.06], 4, PI / 4), C.hood);
    // the cape over the shoulders, its collar hugging the jaw
    const w = (x) => 0.4 * smooth((Math.abs(x) - shHalf * 0.55) / (shHalf * 0.5));
    rig.lathe(f.torso, [[R * 0.84, tl + 0.07], [shHalf * 1.0, tl * 0.98], [shHalf * 1.25, tl * 0.86], [shHalf * 1.32, tl * 0.76]], 8, C.hood,
      { skin: (x, y, z) => { const k = w(x) * smooth((z + 0.04) / 0.14); return [[f.torso, 1 - k], [f.arms[x > 0 ? 0 : 1], k]]; } });
  }
  // the beard, as on the soldiers
  function beard(rig, f, v) {
    const { R } = dims(f);
    if (v.beard === 'none') return;
    if (v.beard === 'full') rig.ball(f.head, rig.sphere(5, 3), v.beardC, R * 0.74, 0, -R * 0.74, R * 0.38, [1.0, 0.9, 0.8]);
    else rig.ball(f.head, rig.sphere(5, 3), v.beardC, R * 0.62, 0, -R * 0.68, R * 0.4, [1.0, 0.75, 0.8]);
  }
  // the white bull on the chest, folded over the torso's two front facets (its ridge is at +z), a few mm out
  function badge(rig, f) {
    const { torsoR } = dims(f), s = 0.084, cx = 0, cy = dims(f).tl * 0.58, T30 = Math.tan(PI / 6);
    const groups = new Map(), put = (col, tri) => { if (!groups.has(col)) groups.set(col, []); groups.get(col).push(...tri); };
    const halves = [[[-1, -1], [0, -1], [0, 1], [-1, 1]], [[0, -1], [1, -1], [1, 1], [0, 1]]];
    const lift = (x, y, d) => [x, y, torsoR(y) * 0.995 - Math.abs(x) * T30 + d];
    const paint = (pts, col, d) => {
      const P = ccw(pts.map(([x, y]) => [cx + x * s, cy + y * s]));
      const tris = THREE.ShapeUtils.triangulateShape(P.map(([x, y]) => new THREE.Vector2(x, y)), []);
      for (const [a, b, c] of tris) for (const hw of halves) {
        const poly = clip(ccw([P[a], P[b], P[c]]), hw);
        for (let i = 1; i + 1 < poly.length; i++) put(col, [...lift(...poly[0], d), ...lift(...poly[i], d), ...lift(...poly[i + 1], d)]);
      }
    };
    paint(PATCH, C.tunic, 0.005);
    paint(BULL, C.badge, 0.009);
    for (const hn of HORNS) paint(hn, C.horns, 0.011);
    for (const [col, arr] of groups) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      rig.geo(f.torso, g, col);
    }
  }
  // the knife in its sheath on the left hip, hanging from the belt, its hilt up (sheathed: it never comes out)
  function knife(rig, f) {
    const { waistR } = dims(f), a = 1.02, r0 = waistR * 1.18, r1 = waistR * 1.5;
    const top = V(Math.sin(a) * r0, 0.03, Math.cos(a) * r0), bot = V(Math.sin(a + 0.08) * r1, -0.2, Math.cos(a + 0.08) * r1);
    rig.limb(f.torso, top, bot, 0.028, 0.014, C.sheath, 4);
    const up = V(0, 0, 0).subVectors(top, bot).normalize(), g = top.clone().addScaledVector(up, 0.012);
    rig.box(f.torso, C.pommel, 0.075, 0.018, 0.026, g.x, g.y, g.z, [0, a + 0.04, -0.12]);
    rig.limb(f.torso, g, g.clone().addScaledVector(up, 0.085), 0.017, 0.02, C.hilt, 4);
  }
  // the hose's end caps are hidden (in the tunic, at the knee, in the boot), and so is the upper tunic sleeve under the
  // mail sleeve: drop them to save triangles
  function stripCaps(rig, f) {
    const legs = new Set(f.legs.concat(f.knees)), hose = new THREE.Color(C.hose), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
    for (const pc of rig.pieces.slice(f.range[0])) {
      if (!legs.has(pc.nd) || !pc.color.equals(hose)) continue;
      const A = pc.arr, keep = [];
      for (let i = 0; i < A.length; i += 9) {
        a.set(A[i + 3] - A[i], A[i + 4] - A[i + 1], A[i + 5] - A[i + 2]); b.set(A[i + 6] - A[i], A[i + 7] - A[i + 1], A[i + 8] - A[i + 2]);
        if (Math.abs(n.crossVectors(a, b).normalize().y) < 0.9) for (let k = 0; k < 9; k++) keep.push(A[i + k]);
      }
      pc.arr = new Float32Array(keep);
    }
    for (const pc of rig.pieces.slice(f.range[0])) {
      if (f.arms.indexOf(pc.nd) < 0 || pc.arr.length / 9 !== 20) continue;
      const A = pc.arr, keep = [], y0 = pc.nd.getWorldPosition(new THREE.Vector3()).y - 0.01;
      for (let i = 0; i < A.length; i += 9) {
        a.set(A[i + 3] - A[i], A[i + 4] - A[i + 1], A[i + 5] - A[i + 2]); b.set(A[i + 6] - A[i], A[i + 7] - A[i + 1], A[i + 8] - A[i + 2]);
        // under the mail sleeve only the tunic sleeve's bottom cap can show (at the elbow)
        if (Math.abs(n.crossVectors(a, b).normalize().y) > 0.9 && (A[i + 1] + A[i + 4] + A[i + 7]) / 3 < y0 - 0.05) for (let k = 0; k < 9; k++) keep.push(A[i + k]);
      }
      pc.arr = new Float32Array(keep);
    }
  }
  // the mail shirt, as on the approved spearman (bullSpear.js): the kit's torso in mail grey, a mail skirt to mid-thigh
  // over the red tunic with a lip at its hem, and short mail sleeves over the tunic's sleeves
  function mail(rig, f) {
    const { waistR, hemR, armR, ua } = dims(f), hipY = f.hipY, sk = f.spec.skirt, mHem = -hipY * 0.27;
    const robeR = (y) => dims(f).rAt([[waistR * 1.08, -0.06], [hemR, -hipY * sk]], y);
    rig.lathe(f.skirt, [[waistR * 1.04, 0.05], [robeR(mHem) * 1.07 + 0.012, mHem], [robeR(mHem) * 0.99, mHem - 0.014]], 6, C.mail);
    for (const arm of f.arms) rig.limb(arm, V(0, -armR * 0.4, 0), V(0, -ua * 0.98, 0), armR * 1.17, armR * 1.32, C.mail, 5, true);
  }
  // a lid on each forearm sleeve (the kit's is open at the elbow)
  function elbowCaps(rig, f) {
    const { armR } = dims(f);
    for (const el of f.elbows) rig.piece(el, new THREE.CircleGeometry(armR * 0.95, 5), C.tunic, 0, -0.01, 0, { r: [-PI / 2, 0, 0] });
  }
  // the hooded lantern: an iron box on a short bail, a pyramid roof with a knob, one warm pane in the front, a foot
  function lantern(rig, f) {
    const { hs } = dims(f), nd = rig.node(f.hands[1], 0, -hs * 0.35, 0);
    const w = 0.13, h = 0.16, y = -0.07 - h / 2;
    rig.limb(nd, V(0, 0.02, 0), V(0, -0.06, 0), 0.01, 0.01, C.iron, 3, true);
    rig.lathe(nd, [[0.016, -0.03], [0.012, -0.05], [w * 0.74, -0.075]], 4, C.ironLight, { phi0: PI / 4 });
    rig.box(nd, C.iron, w, h, w, 0, y, 0);
    rig.box(nd, C.ironLight, w + 0.022, 0.024, w + 0.022, 0, y - h / 2 - 0.01, 0);
    rig.piece(nd, new THREE.PlaneGeometry(w * 0.64, h * 0.68), C.pane, 0, y + 0.004, w / 2 + 0.003);
    const glow = rig.node(nd, 0, y + 0.004, w / 2 + 0.008);
    return { nd, glow, w, h };
  }
  // the bundle of tow and sticks, tied with two bands, built along its pivot's y (centre at 0)
  function bundle(rig, f) {
    const nd = rig.node(f.hands[1], 0, 0, 0), L = 0.42, r = 0.068;
    rig.limb(nd, V(0, -L / 2, 0), V(0, L / 2, 0), r * 0.92, r, C.tow, 6);
    for (const [x, z, a, b] of [[0.03, 0.02, -0.29, 0.31], [-0.025, -0.03, -0.31, 0.28]])
      rig.limb(nd, V(x, a, z), V(x * 1.4, b, z * 1.4), 0.012, 0.012, C.stick, 3, true);
    for (const y of [-0.12, 0.12]) rig.limb(nd, V(0, y - 0.022, 0), V(0, y + 0.022, 0), r * 1.07, r * 1.07, C.band, 5, true);
    return nd;
  }
  // the left forefinger, shown only when the hand is up at the face (the shh)
  function finger(rig, f) {
    const { hs } = dims(f), nd = rig.node(f.hands[0], 0, -hs * 0.3, hs * 0.02);
    rig.limb(nd, V(0, 0, 0), V(0, -hs * 0.78, 0), hs * 0.13, hs * 0.11, f.spec.col.skin, 4);
    return nd;
  }

  // ---------- gaits ----------
  // the creep: each foot follows a planted line under a crouched hip (two-bone IK for the knee), long slow steps
  function creepPose(f, ph, amt, base, hold) {
    const P = window.FigureKit.P, b = Object.assign({}, f.base, POSES.crouch, hold || {}, base || {});
    const p = P(b), L = f.hipY * 0.5, h = f.hipY * CROUCH_H, a = 0.3 * f.stride * amt, lift = 0.08 * amt;
    for (let i = 0; i < 2; i++) {
      const u = (((ph + i * PI) / TAU) % 1 + 1) % 1;
      let x, y;
      if (u < 0.6) { x = a * (1 - 2 * u / 0.6); y = h; } else { const k = (u - 0.6) / 0.4; x = -a + 2 * a * smooth(k); y = h - lift * Math.sin(PI * k); }
      const d = Math.min(Math.hypot(x, y), 2 * L * 0.999), al = Math.acos(d / (2 * L));
      p['lf' + i] = Math.atan2(x, y) + al; p['k' + i] = 2 * al;
    }
    const s = Math.sin(ph), c = Math.cos(ph);
    p.twist += 0.06 * s * amt; p.roll += 0.03 * c * amt;
    p.af0 -= 0.16 * Math.sin(ph - 0.4) * amt; p.e0 += 0.1 * Math.max(0, Math.sin(ph - 0.4)) * amt;
    p.af1 += 0.07 * Math.sin(ph - 0.4) * amt;
    p.hx += 0.03 * Math.sin(2 * ph + 0.6) * amt;
    // a slow, sneaky look about, once every few steps
    p.hy += 0.38 * Math.sin(ph * 0.25 + f.seed) * amt;
    p.wk = amt;
    return p;
  }
  // the run (bullSpear.js's): longer strides with a moment off the ground; the lantern hand keeps its hold
  function runPose(f, ph, amt, base, hold) {
    const p = window.FigureKit.P(Object.assign({}, f.base, base || {})), b = Object.assign({}, p);
    const q = ph * 0.62, s = Math.sin(q), A = 0.62 * amt;
    const leg = (u) => [A * Math.sin(u), amt * (0.2 + 1.25 * Math.max(0, Math.cos(u)) + 0.15 * Math.max(0, -Math.cos(u)))];
    const [l0, k0] = leg(q), [l1, k1] = leg(q + PI);
    p.lf0 = l0; p.k0 = k0; p.lf1 = l1; p.k1 = k1;
    p.y = 0.045 * amt * (0.5 - 0.5 * Math.cos(2 * q));
    p.lean = b.lean + 0.2 * amt; p.twist = b.twist + 0.12 * s * amt; p.roll = b.roll + 0.03 * Math.cos(q) * amt;
    p.hx = b.hx - 0.16 * amt + 0.05 * Math.sin(2 * q + 0.6) * amt;
    p.af0 = lerp(b.af0, 0.25, amt) - 0.8 * s * amt; p.e0 = lerp(b.e0, 1.4, amt); p.ao0 = lerp(b.ao0, 0.2, amt);
    if (hold) { p.af1 = lerp(b.af1, 0.3, amt) + 0.25 * s * amt; p.e1 = lerp(b.e1, 0.5, amt); }
    else { p.af1 = lerp(b.af1, 0.25, amt) + 0.8 * s * amt; p.e1 = lerp(b.e1, 1.4, amt); p.ao1 = lerp(b.ao1, 0.2, amt); }
    p.wk = amt;
    return p;
  }

  function make(ctx, B, kit, rig, o) {
    o = o || {};
    const prop = o.prop === 'bundle' || o.prop === 'none' ? o.prop : 'lantern';
    const v = VARIANTS[((o.v | 0) % VARIANTS.length + VARIANTS.length) % VARIANTS.length];
    const f = B.make(kit, rig, { preset: 'man', skirt: 0.56, hem: 1.3, mantle: false, hat: 'none', hair: 'none', beard: 'none', staff: 'none', seg: 0.44,
      col: { skin: v.skin, hair: v.hair, robe: C.tunic, top: C.mail, sleeve: C.tunic, pants: C.hose, sandal: C.boot, belt: C.belt } });
    rest(f);
    const D = dims(f);
    stripCaps(rig, f);
    elbowCaps(rig, f);
    mail(rig, f);
    hood(rig, f);
    beard(rig, f, v);
    badge(rig, f);
    knife(rig, f);
    const L = prop === 'lantern' ? lantern(rig, f) : null;
    const bun = prop === 'bundle' ? bundle(rig, f) : null;
    const fin = finger(rig, f);
    f.range[1] = rig.pieces.length;

    // ---------- the pose, with the props following ----------
    const pose0 = f.pose, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qh = new THREE.Quaternion();
    const ACROSS = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, PI / 2)), sw = new THREE.Euler();
    // the bundle along the forearm (hand frame: +y back toward the elbow, +z up when the forearm is level), against the side
    const CARRY_POS = V(0.0, 0.12, 0.1), UP_POS = V(0.27, -D.hs * 0.45, 0.04), tp = V(0, 0, 0), hp = V(0, 0, 0);
    const shown = { lantern: 1, bundle: 1 };
    f.pose = (p) => {
      pose0(p);
      // the short tunic lifts at the front as the thighs come up (a crouch, a kneel)
      const a = (p.lf0 + p.lf1) / 2;
      f.skirt.rotation.x = -(0.1 * a + 0.55 * Math.max(0, a - 0.25));
      f.root.updateMatrixWorld(true);
      // the forefinger, out only while the left hand is up at the face (the shh)
      f.hands[0].getWorldPosition(tp); f.head.getWorldPosition(hp);
      fin.scale.setScalar(Math.max(1e-4, smooth((0.3 - tp.distanceTo(hp)) / 0.1)));
      if (L || bun) { f.root.getWorldQuaternion(qa); f.hands[1].getWorldQuaternion(qh); qh.invert(); }
      if (L) {
        // upright with the body, swinging a touch behind the arm
        sw.set(-0.25 * (p.af1 - 0.2) * (1 - smooth((p.af1 - 1.2) / 0.4)) + 0.05 * p.lean, 0, 0);
        L.nd.quaternion.copy(qh).multiply(qb.copy(qa).multiply(new THREE.Quaternion().setFromEuler(sw)));
        L.nd.scale.setScalar(Math.max(1e-4, shown.lantern));
      }
      if (bun) {
        // carried along the forearm; lifted across above the hands as both arms go up to the roof
        const up = smooth((Math.min(p.af1, p.af0 + 0.4) - 1.5) / 0.6);
        qb.copy(qa).multiply(ACROSS);
        bun.quaternion.identity().slerp(qh.multiply(qb), up);
        bun.position.copy(CARRY_POS).lerp(UP_POS, up);
        bun.scale.setScalar(Math.max(1e-4, shown.bundle));
      }
    };
    f.prop = (name, k) => { shown[name] = clamp(k, 0, 1); };
    f.base = prop === 'lantern' ? { af0: 0.1, ao0: 0.16, e0: 0.35, af1: 0.24, ao1: 0.16, e1: 0.25, hx: 0.04 }
      : prop === 'bundle' ? { af0: 0.1, ao0: 0.16, e0: 0.35, af1: 0.12, ao1: 0.1, e1: 1.45, at1: 0.12, hx: 0.04 }
      : { af0: 0.08, ao0: 0.14, e0: 0.3, af1: 0.08, ao1: 0.14, e1: 0.3, hx: 0.04 };
    // the right arm's hold while crouched or creeping: the lantern low ahead, the bundle along the forearm, or empty and out
    const hold = prop === 'bundle' ? { af1: 0.12, e1: 1.45, ao1: 0.1, at1: 0.12 } : prop === 'lantern' ? { af1: 0.42, e1: 0.85, ao1: 0.12 } : { af1: 0.3, e1: 0.7, ao1: 0.3 };
    const walk = B.walkPose;
    f.gait = (ph, amt, base) => {
      if (base && base.creep) return creepPose(f, ph, amt, base, hold);
      if (base && base.run) return runPose(f, ph, amt, base, prop === 'lantern' || (prop === 'bundle' && shown.bundle > 0.5));
      const p = walk(f, ph, amt, base), b = window.FigureKit.P(Object.assign({}, f.base, base || {}));
      if (prop !== 'none') { p.af1 = b.af1 + 0.4 * (p.af1 - b.af1); p.e1 = b.e1 + 0.3 * (p.e1 - b.e1); }
      return p;
    };
    f.prop_ = prop;
    f.lantern = L ? L.nd : null; f.glow = L ? L.glow : null; f.bundle = bun; f.finger = fin; f.hold = hold;
    // the moving versions, bound to this figure (its base and its prop's hold)
    f.anim = {};
    for (const k in anim) f.anim[k] = (u, seed) => anim[k](u, seed === undefined ? f.seed : seed, f.base, hold);
    f.glowWorld = (out) => (L ? L.glow.getWorldPosition(out) : out);
    f.addGlow = (opt) => {
      opt = opt || {};
      if (!L) return null;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(L.w * 0.66, L.h * 0.7),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd890).convertSRGBToLinear(), toneMapped: false }));
      L.glow.add(pane);
      let light = null;
      if (opt.light) {
        light = new THREE.PointLight(new THREE.Color(0xffb35a).convertSRGBToLinear(), opt.intensity || 1.0, opt.distance || 4, 2);
        light.position.set(0, 0, 0.12);
        L.glow.add(light);
      }
      return { pane, light };
    };
    rest(f, [L && L.nd, bun, fin]);
    return f;
  }

  // ---------- poses (added to the base pose) ----------
  const CROUCH_H = 0.84;   // the crouch's hip height, as a share of standing (the crouch pose's lf 0.57, k 1.15)
  const KNEEL = { lf0: 1.4, k0: 1.45, lf1: 0.05, k1: 1.5, lo0: 0.1, lo1: 0.06 };
  const POSES = {
    stand: {},
    // crouched still: knees bent, body forward, head up, the free arm out a little for balance
    crouch: { lf0: 0.57, k0: 1.15, lf1: 0.57, k1: 1.15, lo0: 0.1, lo1: 0.1, lean: 0.44, hx: -0.42, af0: 0.3, e0: 0.7, ao0: 0.32 },
    // one knee down by the ram, both arms up to the eave
    kneelReach: Object.assign({}, KNEEL, { lean: 0.08, hx: -0.5, af0: 2.3, e0: 0.3, ao0: 0.02, at0: 0.1, af1: 2.3, e1: 0.3, ao1: 0.02, at1: 0.1 }),
    // standing, both arms up to a higher hide
    reach: { lean: 0.02, hx: -0.5, af0: 2.45, e0: 0.25, ao0: 0.12, af1: 2.45, e1: 0.25, ao1: 0.12, at1: 0, lf0: 0.16, k0: 0.1, lf1: -0.12 },
    // kneeling, the lantern lifted forward to the roof, the left hand cupped beside it
    light: Object.assign({}, KNEEL, { lean: 0.05, hx: -0.32, af1: 1.75, e1: 0.25, ao1: 0.1, at1: 0, af0: 1.35, e0: 0.95, ao0: -0.12, at0: 0.3 }),
    // the tap moment: crouched, the left forefinger to his lips
    shh: { lf0: 0.57, k0: 1.15, lf1: 0.57, k1: 1.15, lo0: 0.1, lo1: 0.1, lean: 0.3, hx: -0.22, af0: 1.26, e0: 1.57, ao0: -0.75, at0: 0.13 },
  };

  // ---------- the moving versions ----------
  // Each takes (u or t, seed, base, hold): base is the figure's still pose (f.base), hold its prop's arm hold while
  // crouched (f.hold). f.anim has them bound: f.anim.shh(u).
  const P = (o) => window.FigureKit.P(o);
  const pose = (...o) => P(Object.assign({}, ...o.map((x) => x || {})));
  const mix = (a, b, w) => window.FigureKit.mix(a, b, w);
  const anim = {
    stand(t, seed, base) { return window.Motion.life(t, seed || 2, pose(base), true); },
    crouch(t, seed, base, hold) {
      const p = pose(base, POSES.crouch, hold);
      p.lean += 0.015 * Math.sin(t * 1.4 + (seed || 0));
      p.hy += 0.45 * Math.sin(t * 0.37 + (seed || 0) * 2) * Math.sin(t * 0.19 + (seed || 0));
      return p;
    },
    // reach up, grip, tug twice, pull the hide down and back, crouch again
    tear(u, seed, base, hold) {
      const c = pose(base, POSES.crouch, hold), r = pose(base, POSES.reach);
      const pull = pose(base, { lean: -0.2, hx: -0.1, lf0: 0.42, k0: 0.5, lf1: -0.2, k1: 0.15, af0: 1.15, e0: 1.25, ao0: 0.2, af1: 1.15, e1: 1.25, ao1: 0.2 });
      let p = mix(c, r, smooth(u / 0.22));
      p = mix(p, pull, smooth((u - 0.5) / 0.2));
      p = mix(p, c, smooth((u - 0.8) / 0.2));
      const tug = win(u, 0.26, 0.5, 0.05) * Math.max(0, Math.sin((u - 0.26) / 0.24 * TAU * 2));
      p.af0 -= 0.25 * tug; p.af1 -= 0.25 * tug; p.e0 += 0.3 * tug; p.e1 += 0.3 * tug; p.lean -= 0.05 * tug;
      return p;
    },
    // kneel, lift the bundle up onto the eave, hands away (hide f.bundle at u = PLACE_AT), crouch again
    place(u, seed, base, hold) {
      const c = pose(base, POSES.crouch, hold), k = pose(base, POSES.kneelReach);
      const away = pose(base, KNEEL, { lean: 0.05, hx: -0.4, af0: 0.9, e0: 0.8, af1: 0.9, e1: 0.8 });
      let p = mix(c, k, smooth(u / 0.4));
      p = mix(p, away, smooth((u - 0.56) / 0.16));
      return mix(p, c, smooth((u - 0.8) / 0.2));
    },
    // kneel, lift the lantern to the bundle, hold it there, lower it, crouch again
    light(u, seed, base, hold) {
      const c = pose(base, POSES.crouch, hold), l = pose(base, POSES.light);
      const p = mix(c, l, win(u, 0, 1, 0.28));
      p.hz += 0.06 * win(u, 0.3, 0.7, 0.1) * Math.sin(u * 14);
      return p;
    },
    // the tap moment: down into a crouch, finger to the lips, a look left and right, back up
    shh(u, seed, base, hold) {
      const b = pose(base), c = pose(base, POSES.crouch, hold), s = pose(base, hold, POSES.shh);
      let p = mix(b, c, win(u, 0, 1, 0.16));
      p = mix(p, s, win(u, 0.1, 0.9, 0.14));
      p.hy += 0.45 * Math.sin(smooth((u - 0.32) / 0.4) * TAU) * win(u, 0.3, 0.75, 0.08);
      p.lean += 0.04 * win(u, 0.3, 0.75, 0.1);
      return p;
    },
  };

  // ---------- on the sheet only ----------
  function sheet(ctx, f) {
    const q = new URLSearchParams(location.search), yaw = parseFloat(q.get('yaw')), name = q.get('anim'), gait = q.get('gait');
    const dur = { tear: 3, place: 3, light: 3.5, shh: 3.5 }[name];
    const over = {};
    for (const kv of (q.get('p') || '').split(',')) { const [k, v] = kv.split(':'); if (v !== undefined) over[k] = parseFloat(v); }
    if (gait === 'creep' || gait === 'run') {
      const g = f.gait, flag = { [gait]: 1 };
      f.gait = (ph, amt, base) => g(ph, amt, Object.assign({}, flag, base || {}));
      if (gait === 'creep') f.base = Object.assign({}, f.base, POSES.crouch, f.hold);
    }
    const pose0 = f.pose;
    f.pose = (p) => {
      const t = performance.now() / 1000;
      if (dur) p = f.anim[name]((t % (dur + 1)) / dur);
      // in place, for looking at the gaits from any side: creep at 0.6 m/s, run at 2.4 m/s
      else if (name === 'creep' || name === 'run') p = f.gait(t * (name === 'run' ? 2.4 : 0.6) / f.stride * TAU, 1, { [name]: 1 });
      pose0(Object.assign(p, over));
      if (!isNaN(yaw)) f.root.rotation.y = yaw;
    };
    if (q.get('night') === '1') {
      const R = ctx.root;
      R.background = new THREE.Color(0x1a2240).convertSRGBToLinear();
      const dirs = [];
      R.traverse((o) => {
        if (o.isHemisphereLight) { o.color.set(0x7088c8).convertSRGBToLinear(); o.groundColor.set(0x2a2838).convertSRGBToLinear(); o.intensity = 0.45; }
        if (o.isDirectionalLight) dirs.push(o);
        if (o.isMesh && o.geometry && o.geometry.type === 'CircleGeometry') o.material.color.set(0x5a5c68).convertSRGBToLinear();
      });
      dirs.forEach((d, i) => { d.color.set(0xa8bcff).convertSRGBToLinear(); d.intensity = i === 0 ? 0.35 : 0.06; });
      f.addGlow({ light: true });
    }
    window.__raider = window.__raider || [];
    window.__raider.push(f);
    return f;
  }

  window.CHARACTERS.raider = {
    name: 'Bull night raider',
    note: 'dark red hood and cape over mail and a red tunic, the white bull on his chest, a hooded lantern or a bundle of tow',
    build(ctx, B, kit, rig) {
      const q = new URLSearchParams(location.search);
      const f = make(ctx, B, kit, rig, { prop: q.get('prop') || 'lantern', v: q.get('v') !== null ? +q.get('v') : 0 });
      return sheet(ctx, f);
    },
    make, anim, poses: POSES, PLACE_AT: 0.56, COL: C,
  };
})();
