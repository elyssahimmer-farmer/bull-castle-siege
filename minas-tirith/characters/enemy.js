// enemy.js: the Lord of the Nazgûl and the men of Harad (DESIGN §6, "Gentle handling", §9; research §5 "Captains on dark
// horses" and "Haradrim and Mûmakil", §11).
//
// CHARACTERS.enemy.make(ctx, B, kit, rig, { kind, v, token, standard })
//   kind 'witchKing': the Lord of the Nazgûl (research §15). Tall (2.05 m), black robes, "mantled shoulders vast and
//     dark", dark steel gauntlets, a "kingly crown; and yet upon no head visible was it set": the crown sits above an
//     EMPTY hood (no face, no eyes: the dark of the hood is all there is). A long sword; "he lifted high his sword and
//     flames ran down the blade" (V 4): set f.flame (0..1) for a soft warm sheath along the blade (a faint glow at most).
//     Dignified and dark, never frightening: no claws, no glowing eyes, no menace close up. Stands, rides his black horse,
//     and sits the fell beast. Ours: keeping the hood up (in V 4 he flings it back to show the crown on nothing), the
//     crown's pale silver, the sword in the field (V 6 gives him a mace there).
//   kind 'haradrim': a man of Harad (research §15, TT IV 4 and V 6): "Southrons in scarlet": scarlet robes to the knee,
//     a "golden collar", a "corslet of overlapping brazen plates" (brass, with rows of plates), "black plaits of hair
//     braided with gold" (two plaits, gold-bound), and "round spiked shields, painted yellow and black" (quartered, a
//     steel spike). Ours: the long spear, the gold hem and belt, dark trousers and boots, the beards. v 0..3 faces (skin
//     and beard). token: about 300 triangles.
//   kind 'chieftain': the chieftain of the Haradrim, with the STANDARD of the "black serpent upon scarlet" (V 6: a tall
//     pole with a crossbar, the banner rippling) in his right hand (standard: false gives him a spear instead). Ours (the
//     book doesn't describe him): his gilded corslet, scarlet mantle, and gilded helm with a scarlet crest.
// All of them: f.pose(p) / f.set(state) / f.gait(ph, amt, base) as every Blocky figure (the kit's pivots under pieces of
// their own). The long robes are split in two halves that follow the legs, so they walk, and sit a saddle, cleanly.
//
// ---- the Witch-king ----
//   poses: stand (the sword point-down at his right side), raise (the right arm and sword raised: the gesture as Grond
//     strikes), ride (on the horse: the left hand on the reins, the sword point-down along the flank), rideRaise, beast (sitting the fell
//     beast: knees wide and forward, leaning a little forward), beastRaise, strikeUp / strikeDown (on foot, against
//     Éowyn's shield: the sword raised two-handed over the right shoulder / brought down at shield height 1 m ahead).
//   anim.raise(u)    2.4 s: the arm comes up slowly, holds, comes down (works standing, riding or on the beast: pass the
//                    seat pose as base: f.anim.raise(u) uses f.base; CHARACTERS.enemy.anim.raise(u, seed, poses.ride))
//   anim.strike(u)   1.8 s: a slow raise and a stroke that lands on a shield 1 m ahead at u 0.55, back to stand
//   anim.collapse(u) 4 s: THE END (DESIGN §9 345-375). Returns { pose, k }: set f.collapse = k (0..1) every frame,
//                    before f.set / f.pose. He stops, the arms fall, and everything sinks straight down into a heap of
//                    black cloth that spreads flat on the ground; the crown rides down on the hood and comes to rest tipped
//                    on top of the empty mantle; the sword falls flat beside it. At k = 1 only the flat, empty mantle and
//                    the crown lie there (it holds still at k = 1; fade or walk the camera away, never pop it).
//                    f.collapse = 0 puts him back (the loop's reset happens under the smoke, out of sight).
//   Riding: CHARACTERS.enemy.ride.horse = { saddleTop: 1.35, rootY, hipAboveOrigin } for poses.ride: add f.root to the
//     horse's h.seat (horse.js, livery 'witchKing') after the bake at (0, rootY - 1.35, 0). On the sheet &horse=1 shows
//     him on horse.js's witchKing horse.
//   The fell beast: CHARACTERS.enemy.ride.beast = { hipAboveOrigin } for poses.beast: put f.root at
//     y = (the beast's seat top + 0.06) - hipAboveOrigin in the seat's frame, facing the beast's head. Seated poses spread
//     the robe halves along the flanks and swing the mantle back over the beast's (or horse's) back, from the thighs'
//     angle alone (so it blends). On the sheet &beast=1 shows a stand-in back (for checking only).
//
// ---- the Haradrim ----
//   poses: march (the spear upright, the shield carried), ready (the spear levelled at chest height beside the shield; the spear levels whenever at1 < -0.15), thrust, block, cheer
//     (the spear shaken up high: when the black ships come and the enemy cheers), lie; the chieftain also: rally (the
//     standard raised high and waved), ride (on a horse, the same seat numbers as the Witch-king's ride.horse).
//   anim.ready(t), anim.strike(u) 1.3 s (draw back and thrust: the point stops 2.2 m ahead, at a shield, never a face),
//   anim.block(u) 1.1 s, anim.cheer(t), anim.rally(t) (chieftain), anim.flee: walk with base () => ({ run: 1, flee: 1 })
//     at ~2.3 m/s: running away, glancing back over the shoulder, the shield slung round.
//   Falling: the toy-soldier topple. Blend to poses.lie and drive the Script state's pitch and lift with
//     CHARACTERS.enemy.fall(k) (k 0..1 over about 1.4 s); his spear (or the standard) falls flat beside him as he tips
//     past halfway. Close his eyes once he lies (f.eyes.scale.y = 0.1). No injury is shown.
//   The standard cast down (Théoden, V 6): set f.standardDown = k (0..1, over about 1.2 s, every frame): the standard
//     leaves his hand and falls flat on the ground ahead of him to his left, and stays there at k = 1.
//
// On the sheet (char=enemy): &kind=witchKing|haradrim|chieftain, &v=0..3, &token=1, &anim=raise|strike|collapse|ready|
// block|cheer|rally|fall|down (looping), &flame=1 (the Witch-king's blade), &anim=run|flee on the walk view, &view=pose&pose=ride, &horse=1, &beast=1,
// &yaw=0.8, &p=af1:1.2 (try angles), &lineup=1 with &view=pose (the Witch-king and the Haradrim in a row).
(function () {
  'use strict';
  window.CHARACTERS = window.CHARACTERS || {};
  if (window.CHARACTERS.enemy) return;
  const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const Q = new URLSearchParams(location.search);

  const COL = {
    // the Witch-king: warm near-blacks (no pure black), the void of the hood the darkest thing, dull steel, a pale crown
    robe: 0x2a2630, robe2: 0x221f27, mantle: 0x1b1920, mantleIn: 0x141217, void: 0x0b0a0d, gauntlet: 0x4a4b52,
    crown: 0xb3b8c1, crownShade: 0x8a8f99, blade: 0xb9c0c8, hilt: 0x4a4b52, belt: 0x3a3740,
    // the Haradrim
    scarlet: 0xb0281e, scarletDark: 0x8a1f18, gold: 0xd9a92c, goldShade: 0xb08420, brass: 0x9c7436, brassShade: 0x775626,
    shieldYellow: 0xe0b23a, shieldBlack: 0x262224, flame: 0xffb060, flameCore: 0xffe2a8, trousers: 0x3a2e2a, boot: 0x4a3426,
    hair: 0x1e1a18, shaft: 0x8a6a44, steel: 0xc9d0d6, shieldBack: 0x9a7650, serpent: 0x1c1a1c, pole: 0x5a3e28, eye: 0x2b1d16,
  };
  // the Haradrim's faces
  const VARIANTS = [
    { skin: 0x8f5d3c, beard: 'block' },
    { skin: 0x9e6b47, beard: 'none' },
    { skin: 0x7c4f33, beard: 'full' },
    { skin: 0xa8774f, beard: 'block' },
  ];

  // ---------- helpers ----------
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
  const ccw = (p) => (area(p) < 0 ? p.slice().reverse() : p);
  const clipX = (poly, x0, x1) => {
    let out = poly;
    for (const [sg, x] of [[1, x0], [-1, x1]]) {
      const inp = out;
      out = [];
      for (let j = 0; j < inp.length; j++) {
        const p = inp[j], q = inp[(j + 1) % inp.length], sp = sg * (p[0] - x), sq = sg * (q[0] - x);
        if (sp >= -1e-9) out.push(p);
        if ((sp >= -1e-9) !== (sq >= -1e-9)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      }
    }
    return out;
  };
  const geoOf = (arr) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return g; };
  const basis = (sx, sy, sz, pos) => new THREE.Matrix4().makeBasis(V(...sx), V(...sy), V(...sz)).setPosition(pos[0], pos[1], pos[2]);
  // put every kit pivot back at rest so the bake's bind pose is the built pose
  function rest(f) {
    for (const n of [f.torso, f.head, f.skirt].concat(f.legs, f.knees, f.arms, f.elbows)) n.rotation.set(0, 0, 0);
    f.hips.position.y = f.hipY;
    f.root.updateMatrixWorld(true);
  }
  // the kit figure's pivots (its pieces go on a rig that's thrown away), registered on this rig for the bake and shading
  function pivots(B, kit, rig, spec) {
    const f = B.make(kit, kit.makeRig(), spec);
    rig.root.add(f.root);
    f.seed = rig.figures.length * 2.3 + 0.7;
    rig.figures.push(f);
    f.rig = rig;
    rest(f);
    f.range = [rig.pieces.length, 0];
    const S = f.spec, headH = f.H / S.heads, R = headH / 2, shHalf = S.shoulder * headH / 2, waistR = shHalf * S.waist;
    const tl = f.chinY - f.hipY;
    f.d = { R, tl, hipY: f.hipY, shHalf, waistR, chestR: shHalf * 0.92, hemR: waistR * S.hem, armR: Math.max(0.035, shHalf * 0.24),
      ua: tl * 0.5, fa: tl * 0.45, hs: R * 0.55 };
    return f;
  }
  // set a node's world transform to the matrix W (its parent unscaled)
  const _m = new THREE.Matrix4(), _s = V(1, 1, 1);
  function setWorld(node, W) {
    node.parent.updateWorldMatrix(true, false);
    _m.copy(node.parent.matrixWorld).invert().multiply(W).decompose(node.position, node.quaternion, _s);
    node.scale.set(1, 1, 1);
  }
  // blend two world matrices (position and rotation)
  const _pa = V(0, 0, 0), _pb = V(0, 0, 0), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _sa = V(1, 1, 1);
  function blendM(A, Bm, k, out) {
    A.decompose(_pa, _qa, _sa); Bm.decompose(_pb, _qb, _sa);
    return out.compose(_pa.lerp(_pb, k), _qa.slerp(_qb, k), _s.set(1, 1, 1));
  }

  // ---------- the body: head, eyes, torso, arms and legs on the kit's pivots ----------
  // C: skin (null for none: the Witch-king), top, sleeve, cuff (forearm flare), hand, pants, boot; full: more facets
  function body(rig, f, C, full) {
    const { R, tl, hipY, shHalf, waistR, chestR, armR, ua, fa, hs } = f.d;
    if (C.skin) {
      rig.ball(f.head, rig.sphere(full ? 6 : 5, full ? 5 : 4), C.skin, R, 0, 0, 0, [1, 1.04, 0.96]);
      const onFace = (x, y) => R * Math.sqrt(Math.max(0, 0.96 * 0.96 - x * x - y * y)) - R * 0.02;
      for (const s of [-1, 1]) rig.ball(f.eyes, rig.sphere(4, full ? 3 : 2), COL.eye, R * 0.08, s * 0.36 * R, -0.02 * R, onFace(0.36, -0.02));
    }
    rig.lathe(f.torso, full ? [[R * 0.32, tl + 0.02], [shHalf * 0.62, tl * 0.99], [shHalf * 0.92, tl * 0.9], [chestR, tl * 0.55], [waistR, 0.0], [waistR * 0.95, -0.04]]
      : [[R * 0.36, tl + 0.02], [shHalf * 0.9, tl * 0.86], [waistR * 0.98, -0.03]], full ? 6 : 5, C.top);
    for (let i = 0; i < 2; i++) {
      rig.ball(f.arms[i], rig.sphere(full ? 5 : 4, full ? 3 : 2), C.top, armR * 1.15, 0, 0, 0);
      rig.limb(f.arms[i], V(0, 0, 0), V(0, -ua, 0), armR, armR * 1.05, C.sleeve, full ? 5 : 4, true);
      rig.limb(f.elbows[i], V(0, 0.01, 0), V(0, -fa, 0), armR * 1.05, armR * (C.cuff || 1.3), C.sleeve, full ? 5 : 4, true);
      if (full) rig.ball(f.elbows[i], rig.sphere(4, 2), C.sleeve, armR * 1.04, 0, 0, 0);
      rig.ball(f.hands[i], rig.sphere(full ? 5 : 4, full ? 4 : 2), C.hand, hs, 0, -hs * 0.08, 0, [0.44, 0.56, 0.32]);
      if (full) rig.ball(f.hands[i], rig.sphere(4, 2), C.hand, hs * 0.2, (i === 0 ? 1 : -1) * -hs * 0.22, hs * 0.05, hs * 0.12);
      const legR = waistR * 0.26;
      if (full && C.thigh !== false) rig.limb(f.legs[i], V(0, 0.02, 0), V(0, -hipY * 0.5, 0), legR, legR * 0.92, C.pants, 5, true);
      rig.limb(f.knees[i], V(0, 0.01, 0), V(0, -hipY * 0.5 + R * 0.12, 0), legR * 0.92, legR * 0.85, C.pants, full ? 5 : 4, true);
      rig.ball(f.knees[i], rig.sphere(full ? 6 : 4, full ? 3 : 2), C.boot, R * 0.23, 0, -hipY * 0.5 + R * 0.08, R * 0.22, [1, 0.58, 1.5]);
    }
  }
  // a long robe in two halves, each following its own leg (the top with the hips, the middle the thigh, the hem the shin),
  // so it swings when he walks and parts over a saddle. prof: [r, y] top first, y from the hip pivot.
  function splitRobe(rig, f, prof, col, segs, o) {
    const hipY = f.hipY, kneeW = (o && o.knee) || 0.8;
    for (const i of [0, 1]) {
      const skin = (x, y) => {
        const u = clamp((hipY - y) / hipY, 0, 1), wH = 1 - smooth(u / 0.3), k = smooth((u - 0.45) / 0.45) * kneeW, r = 1 - wH;
        return [[f.hips, wH], [f.legs[i], r * (1 - k)], [f.knees[i], r * k]];
      };
      rig.lathe(f.hips, prof, segs, col, { phi0: i === 0 ? 0 : PI, phiLen: PI, skin });
    }
  }
  // seated (both thighs forward): the shins hug the mount, the robe halves part over it
  const seatOf = (p) => smooth((Math.min(p.lf0, p.lf1) - 0.45) / 0.25);

  // ---------- the toy-soldier topple, and props laid down on the ground ----------
  const fall = (k) => {
    k = clamp(k, 0, 1);
    const e = k < 0.85 ? Math.pow(k / 0.85, 2.2) : 1 + 0.04 * Math.sin((k - 0.85) / 0.15 * PI);
    return { pitch: -PI / 2 * e, lift: 0.3 * smooth((e - 0.6) / 0.4) };
  };

  // =====================================================================================================================
  // The Lord of the Nazgûl
  // =====================================================================================================================
  const WK_SPEC = { preset: 'man', height: 2.05, heads: 3.1, hip: 0.32, shoulder: 1.24, waist: 0.7, hem: 1.62, skirt: 1,
    mantle: false, hat: 'none', hair: 'none', beard: 'none', staff: 'none', seg: 0.42,
    col: { skin: COL.robe, robe: COL.robe, top: COL.robe, sleeve: COL.robe } };
  const RIDE_LF = 0.78, RIDE_K = 0.6, RIDE_LO = 0.5, BEAST_LF = 1.05, BEAST_K = 1.0, BEAST_LO = 0.72, SEAT = 0.06;
  function makeWitchKing(ctx, B, kit, rig) {
    const f = pivots(B, kit, rig, WK_SPEC), { R, tl, hipY, shHalf, waistR, chestR, hemR, armR, ua, fa, hs } = f.d;
    body(rig, f, { skin: null, top: COL.robe, sleeve: COL.robe2, cuff: 1.7, hand: COL.gauntlet, pants: COL.robe2, boot: COL.robe2, thigh: false }, true);
    // the robe to the ground, in halves; a dark belt
    const robeProf = [[waistR * 0.98, 0.04], [waistR * 1.08, -0.06], [(waistR + hemR) * 0.55, -hipY * 0.5], [hemR, -hipY + 0.03]];
    splitRobe(rig, f, robeProf, COL.robe, 3, { knee: 0.85 });
    // a high cowl round the neck, filling the hood's opening below
    rig.lathe(f.torso, [[R * 0.8, tl + R * 0.3], [R * 0.88, tl + 0.02], [shHalf * 0.8, tl * 0.93]], 6, COL.void);
    rig.lathe(f.torso, [[waistR * 1.06, 0.06], [waistR * 1.07, -0.03]], 6, COL.belt);
    // the mantle, from the shoulders to the ground round the back, open at the front, on its own pivot so it can swing
    // back as a leg steps back, drape over a mount and spread flat when he falls
    const mantle = rig.node(f.torso, 0, tl, -0.03);
    const rR = (y) => { for (let i = 0; i < robeProf.length - 1; i++) { const [r0, y0] = robeProf[i], [r1, y1] = robeProf[i + 1]; if (y <= y0 && y >= y1) return r0 + (r1 - r0) * (y0 - y) / (y0 - y1); } return hemR; };
    const yOf = (yh) => yh - tl;   // hips-space y to mantle space
    rig.lathe(mantle, [[R * 0.62, 0.05], [shHalf * 1.08, -tl * 0.08], [chestR * 1.16, -tl * 0.5], [waistR * 1.3 + 0.02, yOf(0)],
      [rR(-hipY * 0.5) * 1.16 + 0.04, yOf(-hipY * 0.5)], [hemR * 1.12 + 0.05, yOf(-hipY + 0.05)]], 7, COL.mantle,
    { phi0: PI * 0.36, phiLen: PI * 1.28 });
    // the hood, empty: a full cap over the top, the sides and back open at the face, falling to the shoulders; inside, only
    // the dark
    // (the lining is the same shell mirrored, so its faces look inward: the dark inside a deep hood, nothing else)
    const hs3 = [R * 1.24, R * 1.34, R * 1.36], hin = [-R * 1.2, R * 1.3, R * 1.32], hc = [0, R * 0.12, R * 0.04];
    const cap = new THREE.SphereGeometry(1, 7, 2, 0, PI * 2, 0, 1.0), sides = new THREE.SphereGeometry(1, 7, 3, PI * 0.72, PI * 1.56, 1.0, 1.42);
    rig.piece(f.head, cap, COL.robe, ...hc, { s: hs3 });
    rig.piece(f.head, sides, COL.robe, ...hc, { s: hs3 });
    rig.piece(f.head, cap, COL.void, ...hc, { s: hin });
    rig.piece(f.head, sides, COL.void, ...hc, { s: hin });
    // the crown and the sword hang on pivots of their own (on the rig's root), so they can come to rest on the ground
    f.head.updateWorldMatrix(true, false);
    const hp = V(0, 0, 0); f.head.getWorldPosition(hp);
    const crown = rig.node(null, hp.x, hp.y, hp.z);
    // a ring of seven points round a band, set above the hood
    const cy = R * 0.94, cr = R * 1.03;
    rig.lathe(crown, [[cr * 1.02, cy + R * 0.2], [cr, cy - R * 0.02]], 7, COL.crown, { r: [0.0, PI / 7, 0] });
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * PI * 2, x = Math.sin(a) * cr * 1.0, z = Math.cos(a) * cr * 1.0;
      const g = new THREE.ConeGeometry(R * 0.12, R * 0.4, 3, 1, true);
      rig.piece(crown, g, COL.crown, x, cy + R * 0.36, z, { r: [Math.cos(a) * 0.12, a, -Math.sin(a) * 0.12] });
    }
    f.hands[1].updateWorldMatrix(true, false);
    const hand = V(0, 0, 0); f.hands[1].getWorldPosition(hand);
    const sword = rig.node(null, hand.x, hand.y, hand.z);
    // a long sword: the blade 1.05 m (flattened diamond), a cross guard, a long grip, a pommel (frame: +y along the blade)
    const blade = (a, b, ra, rb) => rig.geo(sword, rig.limbGeo(a, b, ra, rb, 4, true, 0.4).rotateY(PI / 2), COL.blade);
    blade(V(0, 0.09, 0), V(0, 0.98, 0), 0.042, 0.034);
    blade(V(0, 0.98, 0), V(0, 1.12, 0), 0.034, 0.001);
    rig.box(sword, COL.hilt, 0.05, 0.04, 0.28, 0, 0.08, 0);
    rig.limb(sword, V(0, -0.14, 0), V(0, 0.07, 0), 0.022, 0.022, COL.hilt, 4, true);
    rig.ball(sword, rig.sphere(4, 2), COL.hilt, 0.04, 0, -0.16, 0);
    // "flames ran down the blade" (V 4): a soft warm sheath round the blade, hidden unless f.flame > 0 (a faint glow at
    // most: no sparks, no fire anywhere else)
    const flame = rig.node(sword, 0, 0.09, 0);
    rig.geo(flame, rig.limbGeo(V(0, 0, 0), V(0, 0.92, 0), 0.07, 0.045, 4, true, 0.45).rotateY(PI / 2), COL.flame);
    rig.geo(flame, rig.limbGeo(V(0, 0.92, 0), V(0, 1.12, 0), 0.045, 0.004, 4, true, 0.45).rotateY(PI / 2), COL.flameCore);
    f.flame = 0;
    f.range[1] = rig.pieces.length;

    // ---------- the pose with the props ----------
    const pose0 = f.pose, rootM = new THREE.Matrix4(), W = new THREE.Matrix4(), G = new THREE.Matrix4(), T = new THREE.Matrix4();
    const rp = V(0, 0, 0), rq = new THREE.Quaternion(), rs = V(1, 1, 1);
    const swordRot = new THREE.Matrix4(), e1 = new THREE.Euler();
    f.collapse = 0;
    f.pose = (p) => {
      pose0(p);
      const seat = seatOf(p), kneel = p.lf0 > BEAST_LF - 0.15 && p.lf1 > BEAST_LF - 0.15 ? 1 : 0;
      for (let i = 0; i < 2; i++) f.knees[i].rotation.z = (i === 0 ? -1 : 1) * 0.38 * seat;
      // the mantle: swings back with a stepping leg; seated it lifts back over the mount's back and shortens
      const back = Math.max(0, -p.lf0, -p.lf1);
      mantle.rotation.set(-0.45 * back - (0.95 + 0.15 * kneel) * seat, 0, 0);
      mantle.scale.set(1 + 0.12 * seat, 1 - 0.42 * seat, 1 + 0.1 * seat);
      // the collapse: everything sinks straight down and spreads flat
      const k = clamp(f.collapse || 0, 0, 1), e = smooth(k);
      f.root.scale.set(1, 1, 1);
      f.root.updateMatrixWorld(true);
      f.root.matrixWorld.decompose(rp, rq, rs);
      rootM.compose(rp, rq, _s.set(1, 1, 1));
      // the crown rides on the hood (its pivot is the head's, without the squash) ...
      W.copy(f.head.matrixWorld);
      if (e > 0) {
        // ... sinks with the hood, and at the last tips over to rest on top of the heap of cloth
        const hpNow = V(0, 0, 0).setFromMatrixPosition(W);
        // (the band stays where it sits on the hood as the hood squashes down)
        const sy = 1 - 0.955 * e;
        hpNow.y = rp.y + (hpNow.y - rp.y) * sy + R * 0.94 * sy - R * 0.94;
        W.setPosition(hpNow);
        G.compose(V(0.04, 0.09 - R * 0.92, 0.42).applyMatrix4(rootM), rq.clone().multiply(new THREE.Quaternion().setFromEuler(e1.set(0.26, 0.5, 0.12))), _s.set(1, 1, 1));
        blendM(W, G, smooth((k - 0.6) / 0.4), W);
      }
      setWorld(crown, W);
      // while it rides on the spreading heap it spreads with it, so the hood never swallows the band
      const spr = lerp(1 + 0.35 * e, 1, smooth((k - 0.6) / 0.4));
      crown.scale.set(spr, 1, spr);
      // the sword: in the right hand (square to the forearm while the elbow is bent, in line with it as the arm
      // straightens: point down at his side, point up with the arm raised), falling flat beside the heap
      e1.set(PI / 2 + 1.45 * smooth((1.0 - p.e1) / 0.8), 0, 0);
      W.copy(f.hands[1].matrixWorld).multiply(T.makeTranslation(0, -hs * 0.1, 0)).multiply(swordRot.makeRotationFromEuler(e1));
      if (e > 0) {
        G.compose(V(-0.5, 0.03, 0.25).applyMatrix4(rootM), rq.clone().multiply(new THREE.Quaternion().setFromEuler(e1.set(-PI / 2, 0, 0.35))), _s.set(1, 1, 1));
        blendM(W, G, smooth((k - 0.15) / 0.5), W);
      }
      setWorld(sword, W);
      // the flame: grows from the hilt along the blade and flickers gently
      const fl = clamp(f.flame || 0, 0, 1) * (1 - e);
      flame.scale.set(fl > 0.01 ? 1 + 0.06 * Math.sin(performance.now() / 1000 * 7.3) : 1e-4, Math.max(1e-4, fl), fl > 0.01 ? 1 : 1e-4);
      if (e > 0) f.root.scale.set(1 + 0.35 * e, 1 - 0.955 * e, 1 + 0.35 * e);
      if (p.pitch !== undefined) { f.root.rotation.x = p.pitch; f.root.position.y = p.lift || 0; }
    };
    f.base = Object.assign({}, WK.stand);
    // a slow, deliberate walk: shorter steps, little arm swing, the sword hand steady
    f.stride = hipY * 1.35;
    f.gait = (ph, amt, base) => {
      const b = Object.assign({}, f.base, base || {});
      const p = B.walkPose(f, ph, amt * 0.85, b), P0 = window.FigureKit.P(b);
      p.af0 = P0.af0 + (p.af0 - P0.af0) * 0.45; p.af1 = P0.af1 + (p.af1 - P0.af1) * 0.3; p.e1 = P0.e1;
      p.hx = P0.hx + (p.hx - P0.hx) * 0.3; p.hz = P0.hz + (p.hz - P0.hz) * 0.3;
      return p;
    };
    f.kind = 'witchKing'; f.crown = crown; f.sword = sword; f.mantle = mantle;
    f.shadowR = 0.5;
    f.headTop = () => crown.localToWorld(V(0, R * 1.3, 0));
    f.anim = {};
    for (const k in WK_ANIM) f.anim[k] = (u, seed) => WK_ANIM[k](u, seed === undefined ? f.seed : seed, f.base);
    return f;
  }
  const O = (...a) => Object.assign({}, ...a);
  const WK_RIDE = { lf0: RIDE_LF, lf1: RIDE_LF, k0: RIDE_K, k1: RIDE_K, lo0: RIDE_LO, lo1: RIDE_LO, lean: 0.02, hx: 0.06,
    af0: 0.62, e0: 0.75, ao0: 0.12, af1: 0.18, e1: 0.3, ao1: 0.3 };
  const WK_BEAST = { lf0: BEAST_LF, lf1: BEAST_LF, k0: BEAST_K, k1: BEAST_K, lo0: BEAST_LO, lo1: BEAST_LO, lean: 0.12, hx: 0.04,
    af0: 0.7, e0: 0.9, ao0: 0.2, af1: 0.2, e1: 0.3, ao1: 0.35 };
  const WK_RAISE = { af1: 2.6, e1: 0.15, ao1: 0.38, at1: 0, hx: -0.12, lean: -0.03 };
  const WK = {
    // standing: tall and still, the sword point-down at his right side, the left hand a little forward
    stand: { af0: 0.12, e0: 0.35, ao0: 0.1, af1: 0.1, e1: 0.15, ao1: 0.12, hx: 0.1, lo0: 0.05, lo1: 0.05 },
    raise: O({ af0: 0.12, e0: 0.35, ao0: 0.1, hx: 0.1, lo0: 0.05, lo1: 0.05 }, WK_RAISE),
    ride: WK_RIDE, rideRaise: O(WK_RIDE, WK_RAISE),
    beast: WK_BEAST, beastRaise: O(WK_BEAST, WK_RAISE),
    // on foot against Éowyn: raised two-handed over the right shoulder, then down onto her shield 1 m ahead
    strikeUp: { lf0: 0.28, k0: 0.2, lf1: -0.2, k1: 0.1, twist: -0.3, lean: -0.05, af1: 2.5, e1: 1.0, ao1: 0.25, at1: 0.2, af0: 2.2, e0: 1.2, at0: 0.6, ao0: 0.2, hx: -0.1 },
    strikeDown: { lf0: 0.4, k0: 0.35, lf1: -0.25, k1: 0.12, twist: 0.1, lean: 0.22, af1: 1.15, e1: 0.25, ao1: 0.05, at1: 0.3, af0: 1.0, e0: 0.5, at0: 0.6, ao0: 0.1, hx: 0.1 },
    // the moment the stroke lands on him: he stops, arms falling (the collapse starts from here)
    still: { af0: 0.05, e0: 0.1, ao0: 0.06, af1: 0.05, e1: 0.1, ao1: 0.06, hx: 0.18, lean: 0.02 },
  };
  const hipFor = (lf, k, hipY) => hipY * 0.5 * Math.cos(lf) + hipY * 0.5 * Math.cos(lf - k);
  const WKH = WK_SPEC.height * WK_SPEC.hip;
  const RIDE = {
    horse: { saddleTop: 1.35, hipAboveOrigin: hipFor(RIDE_LF, RIDE_K, WKH), rootY: 1.35 + SEAT - hipFor(RIDE_LF, RIDE_K, WKH) },
    beast: { hipAboveOrigin: hipFor(BEAST_LF, BEAST_K, WKH), seat: SEAT },
  };
  const pz = (base, ...o) => window.FigureKit.P(Object.assign({}, base || {}, ...o));
  const mixP = (a, b, w) => window.FigureKit.mix(a, b, w);
  const cl = (u) => clamp(u, 0, 1);
  const accel = (x) => { x = cl(x); return x * x * (2 - x); };
  const winP = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));
  const WK_ANIM = {
    raise: (u, seed, base) => { u = cl(u); return mixP(pz(base), pz(base, WK_RAISE), winP(u, 0, 1, 0.35)); },
    strike: (u, seed, base) => {
      u = cl(u);
      let p = mixP(pz(base), pz(base, WK.strikeUp), smooth(u / 0.42));
      p = mixP(p, pz(base, WK.strikeDown), accel((u - 0.43) / 0.12));
      return mixP(p, pz(base), smooth((u - 0.7) / 0.3));
    },
    collapse: (u, seed, base) => {
      u = cl(u);
      const pose = mixP(pz(base), pz(base, WK.still), smooth(u / 0.25));
      return { pose, k: smooth((u - 0.12) / 0.88) };
    },
  };

  // =====================================================================================================================
  // The Haradrim
  // =====================================================================================================================
  const H_SPEC = { preset: 'man', height: 1.8, heads: 2.9, hip: 0.3, shoulder: 1.1, waist: 0.72, hem: 1.38, skirt: 1,
    mantle: false, hat: 'none', hair: 'none', beard: 'none', staff: 'none', seg: 0.42, col: {} };
  // the round spiked shield "painted yellow and black" (TT IV 4): a shallow cone quartered yellow and black, a dark rim,
  // a steel spike at the boss (shield space: z out of the face)
  function roundShield(rig, node, M, token) {
    const g = (prof, segs, col, phi0, phiLen) => { const geo = rig.latheGeo(prof, segs, 0, 0, phi0, phiLen); geo.rotateX(PI / 2); rig.geo(node, geo.applyMatrix4(M), col); };
    const r = 0.34, face = token ? [[0.07, 0.05], [r, 0.0]] : [[0.07, 0.05], [r * 0.92, 0.01], [r, 0.0]];
    for (let q = 0; q < 4; q++) g(face, token ? 1 : 2, q % 2 ? COL.shieldBlack : COL.shieldYellow, q * PI / 2, PI / 2);
    g([[0.0001, 0.2], [0.07, 0.05]], token ? 4 : 6, COL.steel);
    if (!token) g([[r * 1.0, 0.0], [r * 1.0, -0.018]], 8, COL.shieldBlack);
    g([[r * 0.99, -0.018], [0.0001, -0.03]], token ? 6 : 8, COL.shieldBack);
  }
  // the standard of the black serpent on scarlet: a tall pole with a gold finial and a crossbar, the banner hanging in
  // three upright strips that ripple (each turns a little on the one before)
  const SERPENT = (() => {
    // the serpent's body as a chain of quads along a sinuous line down the banner, its head at the top facing left
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([0.12 * Math.sin(t * PI * 2.3 + 0.4), 0.33 - t * 0.66]); }
    const quads = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], w1 = lerp(0.05, 0.012, i / 12), w2 = lerp(0.05, 0.012, (i + 1) / 12);
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
      quads.push([[x1 + nx * w1, y1 + ny * w1], [x1 - nx * w1, y1 - ny * w1], [x2 - nx * w2, y2 - ny * w2], [x2 + nx * w2, y2 + ny * w2]]);
    }
    const [hx, hy] = pts[0];
    quads.push([[hx - 0.13, hy + 0.04], [hx - 0.02, hy - 0.05], [hx + 0.05, hy + 0.02], [hx - 0.02, hy + 0.09]]);
    return quads;
  })();
  const BW = 0.62, BH = 0.82, NS = 3;
  function standard(rig, f, token) {
    const node = rig.node(f.hands[1], 0, -f.d.hs * 0.1, 0);
    rig.limb(node, V(0, -0.9, 0), V(0, 2.3, 0), 0.026, 0.024, COL.pole, token ? 3 : 5, true);
    rig.limb(node, V(-0.04, 2.22, 0), V(BW + 0.04, 2.22, 0), 0.02, 0.02, COL.pole, 4, true);
    rig.lock(node, V(0, 2.28, 0), V(0, 2.52, 0), 0.05, COL.gold, 0, 1, 4);
    // the strips: each a pivot at its left edge, chained, the banner hanging from the crossbar toward +x
    const sw = BW / NS, strips = [];
    let parent = node;
    for (let i = 0; i < NS; i++) {
      const nd = rig.node(parent, i === 0 ? 0.03 : sw, 0, 0);
      strips.push(nd);
      parent = nd;
    }
    node.updateMatrixWorld(true);
    const top = 2.2, cx = 0.03 + BW / 2, cy = top - BH / 2;
    const tw = 0.006;
    for (let i = 0; i < NS; i++) {
      const nd = strips[i], x0 = 0.03 + i * sw, arr = [], blk = [];
      // the strip, in node space (x across from its own left edge), both faces
      const quad = (a, b, z, out, flip) => {
        const [ax, ay] = a, [bx, by] = b;
        const P = [[ax, ay], [bx, ay], [bx, by], [ax, by]];
        const tri = flip ? [[0, 2, 1], [0, 3, 2]] : [[0, 1, 2], [0, 2, 3]];
        for (const t of tri) for (const j of t) out.push(P[j][0] - x0, P[j][1], z);
      };
      quad([x0, top - BH], [x0 + sw, top], tw, arr, false);
      quad([x0, top - BH], [x0 + sw, top], -tw, arr, true);
      // the serpent's quads, clipped to the strip, on both faces
      for (const q of SERPENT) {
        const poly = ccw(q.map(([x, y]) => [cx + x * (BW / 0.62) * 0.95, cy + y * (BH / 0.82) * 1.0]));
        const c = clipX(poly, x0, x0 + sw);
        if (c.length < 3) continue;
        for (let k = 1; k + 1 < c.length; k++) {
          blk.push(c[0][0] - x0, c[0][1], tw + 0.004, c[k][0] - x0, c[k][1], tw + 0.004, c[k + 1][0] - x0, c[k + 1][1], tw + 0.004);
          blk.push(c[0][0] - x0, c[0][1], -tw - 0.004, c[k + 1][0] - x0, c[k + 1][1], -tw - 0.004, c[k][0] - x0, c[k][1], -tw - 0.004);
        }
      }
      // node space → the strip pivot's bind frame (strips only translate along x before the bake)
      const off = V(0, 0, 0); nd.getWorldPosition(off); const n0 = V(0, 0, 0); node.getWorldPosition(n0);
      const g1 = geoOf(arr), g2 = geoOf(blk);
      rig.geo(nd, g1.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, 0)), COL.scarlet);
      if (blk.length) rig.geo(nd, g2, COL.serpent);
    }
    return { node, strips };
  }
  function spear(rig, f, token) {
    const node = rig.node(f.hands[1], 0, -0.02, 0);
    rig.limb(node, V(0, -1.0, 0), V(0, 1.75, 0), 0.022, 0.02, COL.shaft, token ? 3 : 4, true);
    rig.lock(node, V(0, 1.7, 0), V(0, 2.05, 0), 0.045, COL.steel, 0, 0.45, token ? 3 : 4);
    if (!token) rig.limb(node, V(0, -1.06, 0), V(0, -0.96, 0), 0.026, 0.026, COL.gold, 4, true);
    return node;
  }

  function makeHarad(ctx, B, kit, rig, o) {
    const chief = o.kind === 'chieftain', token = !!o.token && !chief, full = !token;
    const vi = ((o.v | 0) % VARIANTS.length + VARIANTS.length) % VARIANTS.length, v = VARIANTS[chief ? 0 : vi];
    const f = pivots(B, kit, rig, H_SPEC), { R, tl, hipY, shHalf, waistR, chestR, hemR, armR, ua, fa, hs } = f.d;
    // the "corslet of overlapping brazen plates" (TT IV 4) over the scarlet robe: brass, the chieftain's gilded
    const top = chief ? COL.gold : COL.brass, topShade = chief ? COL.goldShade : COL.brassShade;
    body(rig, f, { skin: v.skin, top, sleeve: COL.scarlet, cuff: 1.25, hand: v.skin, pants: COL.trousers, boot: COL.boot }, full);
    // the coat to the knee in halves, its gold hem; the gold belt
    const kneeY = -hipY * 0.62;
    const coat = [[waistR * 0.98, 0.04], [waistR * 1.08, -0.06], [hemR * 0.98, kneeY + 0.06], [hemR, kneeY]];
    splitRobe(rig, f, full ? coat : [[waistR * 1.0, 0.04], [hemR, kneeY]], chief ? COL.scarletDark : COL.scarlet, full ? 3 : 2, { knee: 0.5 });
    if (full) splitRobe(rig, f, [[hemR * 1.005 + 0.004, kneeY + 0.075], [hemR * 1.02 + 0.004, kneeY - 0.005]], COL.gold, 3, { knee: 0.5 });
    rig.lathe(f.torso, [[waistR * 1.07, 0.07], [waistR * 1.08, -0.03]], full ? 6 : 5, COL.gold);
    if (full) {
      // the plates: rows of darker lines round the corslet
      for (let i = 0; i < 3; i++) {
        const y = tl * (0.24 + i * 0.22);
        const rr = lerp(waistR, chestR, Math.min(1, (y / tl) / 0.55)) * 1.01 + 0.003;
        rig.lathe(f.torso, [[rr, y + 0.012], [rr, y - 0.012]], 6, topShade);
      }
    }
    // the "golden collar" (TT IV 4): a broad gold collar round the neck and over the shoulders
    rig.lathe(f.torso, full ? [[R * 0.42, tl + 0.07], [shHalf * 0.66, tl * 0.995], [shHalf * 0.8, tl * 0.93]] : [[R * 0.42, tl + 0.06], [shHalf * 0.8, tl * 0.93]], full ? 6 : 5, COL.gold);
    if (chief && full) {
      // ours: a scarlet mantle down the back
      const mantle = rig.node(f.torso, 0, tl, -0.03);
      rig.lathe(mantle, [[R * 0.6, 0.04], [shHalf * 1.06, -tl * 0.1], [chestR * 1.14, -tl * 0.55], [waistR * 1.3 + 0.03, -tl], [hemR * 1.12 + 0.05, -tl + kneeY - 0.05]],
        6, COL.scarlet, { phi0: PI * 0.4, phiLen: PI * 1.2 });
      f.mantle = mantle;
    }
    // the head: "black plaits of hair braided with gold" (TT IV 4): a full head of black hair, two plaits falling
    // behind the shoulders, each bound with gold; no headcloth (that's the films')
    const head = f.head;
    // (a close cap down to the brow, the ears and the face clear; a mass behind; the plaits)
    rig.ball(head, rig.sphere(6, full ? 4 : 3), COL.hair, R * 1.14, 0, R * 0.34, -R * 0.13, [1.05, 0.78, 1.08], [-0.18, PI / 6, 0]);
    rig.ball(head, rig.sphere(5, 3), COL.hair, R * 0.95, 0, -R * 0.1, -R * 0.5, [1.04, 0.98, 0.62], [0, PI / 6, 0]);
    for (const s of full ? [-1, 1] : [0]) {
      const x = s * R * 0.42;
      rig.lock(head, V(x, -R * 0.45, -R * 0.75), V(x * 1.15, -R * 2.0, -R * 0.95), R * 0.2, COL.hair, 0, 0.9, full ? 4 : 3);
      if (full) {
        rig.limb(head, V(x * 1.07, -R * 1.05, -R * 0.84), V(x * 1.08, -R * 1.2, -R * 0.86), R * 0.15, R * 0.15, COL.gold, 4, true);
        rig.limb(head, V(x * 1.12, -R * 1.62, -R * 0.91), V(x * 1.13, -R * 1.76, -R * 0.93), R * 0.12, R * 0.12, COL.gold, 4, true);
      }
    }
    if (v.beard !== 'none') rig.ball(head, rig.sphere(5, 3), COL.hair, R * (v.beard === 'full' ? 0.72 : 0.62), 0, -R * (v.beard === 'full' ? 0.72 : 0.66), R * 0.4, [1.02, 0.78, 0.8]);
    if (chief) {
      // ours (the book doesn't describe him): a gilded helm, a little pointed, with a scarlet crest of horsehair
      rig.lathe(head, [[0.0001, R * 1.75], [R * 0.7, R * 1.38], [R * 1.08, R * 0.9], [R * 1.22, R * 0.32]], 7, COL.gold, { r: [0.06, 0, 0] });
      rig.lathe(head, [[R * 1.26, R * 0.46], [R * 1.27, R * 0.28]], 7, COL.goldShade, { r: [0.06, 0, 0] });
      const sp = [V(0, R * 1.62, R * 0.02), V(0, R * 2.15, -R * 0.2), V(0, R * 2.3, -R * 0.75), V(0, R * 1.95, -R * 1.2)];
      rig.geo(head, window.Blocky.sweep(sp, [R * 0.14, R * 0.24, R * 0.2, R * 0.05], 4, PI / 4), COL.scarlet);
    }


    // the weapon (or the standard), and the round shield on the left forearm, its face outward
    const withStandard = chief && o.standard !== false;
    const spr = withStandard ? null : spear(rig, f, token), std = withStandard ? standard(rig, f, token) : null;
    const shN = rig.node(f.elbows[0], 0, 0, 0);
    roundShield(rig, shN, basis([0, 1, 0], [0, 0, 1], [1, 0, 0], [armR * 1.4 + 0.03, -fa * 0.5, -0.02]), token);
    f.range[1] = rig.pieces.length;

    // ---------- poses with props ----------
    const pose0 = f.pose, up = V(0, 0, 0), pe = V(0, 0, 0), ph = V(0, 0, 0), dz = V(0, 0, 0);
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qh = new THREE.Quaternion();
    const LEVEL = new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2 + 0.06, 0, 0));
    const W = new THREE.Matrix4(), G = new THREE.Matrix4(), rp = V(0, 0, 0), rq = new THREE.Quaternion(), rs = V(1, 1, 1), eu = new THREE.Euler();
    const rootM = new THREE.Matrix4();
    f.standardDown = 0;
    f.pose = (p) => {
      pose0(p);
      const seat = seatOf(p);
      for (let i = 0; i < 2; i++) f.knees[i].rotation.z = (i === 0 ? -1 : 1) * 0.38 * seat;
      if (f.mantle) {
        const back = Math.max(0, -p.lf0, -p.lf1);
        f.mantle.rotation.set(-0.35 * back - 0.8 * seat, 0, 0);
        f.mantle.scale.set(1, 1 - 0.3 * seat, 1);
      }
      if (p.pitch !== undefined) { f.root.rotation.x = p.pitch; f.root.position.y = p.lift || 0; }
      f.root.updateMatrixWorld(true);
      const prop = spr || std.node;
      // upright with the body while the arm is low or right up; levelled forward (the point a little down) while the upper
      // arm is raised about level (ready, thrust). The standard stays upright.
      f.arms[1].getWorldPosition(pe); f.elbows[1].getWorldPosition(ph);
      f.root.getWorldQuaternion(qa); up.set(0, 1, 0).applyQuaternion(qa);
      if (spr) {
        // levelled while the spear arm is turned in (at1 below -0.15: ready, draw back, thrust), upright otherwise
        const w = smooth((-p.at1 - 0.15) / 0.25);
        if (w > 0) qa.slerp(qb.copy(qa).multiply(LEVEL), w);
      } else {
        // the standard leans a little with a raised arm (the rally) and ripples
        const t = performance.now() / 1000;
        qa.multiply(qb.setFromEuler(eu.set(0.08 * Math.sin(t * 0.9 + f.seed), 0, -0.05 + 0.25 * smooth((p.af1 - 1.2) / 1.2) * Math.sin(t * 2.2))));
        std.strips.forEach((s, i) => { s.rotation.y = (0.1 + 0.05 * i) * Math.sin(t * 2.6 - i * 0.9 + f.seed); });
      }
      f.hands[1].getWorldQuaternion(qh);
      prop.quaternion.copy(qh.invert().multiply(qa));
      prop.position.set(0, spr ? -0.02 : -hs * 0.1, 0);
      // laid flat on the ground: the spear beside him as he topples, the standard cast down ahead to his left
      const tip = Math.min(1.1, Math.max(0, -f.root.rotation.x / (PI / 2))), kd = Math.max(smooth((tip - 0.45) / 0.5), smooth(f.standardDown || 0));
      if (kd > 0) {
        f.root.matrixWorld.decompose(rp, rq, rs);
        rootM.compose(rp, rq, _s.set(1, 1, 1));
        prop.updateMatrixWorld(true);
        W.copy(prop.matrixWorld);
        // flat on the ground: the shaft along the ground, its thin side up
        if (tip > 0.01 && !(f.standardDown > 0)) {
          // lying on his back: in the root's frame the ground is z = -lift... put it beside his right side
          G.copy(f.root.matrixWorld).multiply(new THREE.Matrix4().makeRotationFromEuler(eu.set(0, 0, -0.25)).setPosition(-0.45, 0.4, -0.3 + 0.03));
          G.decompose(rp, rq, rs); G.compose(rp, rq, _s.set(1, 1, 1));
        } else {
          G.compose(V(0.5, 0.03, 0.9).applyMatrix4(rootM), rq.clone().multiply(qb.setFromEuler(eu.set(PI / 2, 0, -0.6))), _s.set(1, 1, 1));
        }
        blendM(W, G, kd, W);
        setWorld(prop, W);
      }
      // (integration) the round shield, lying: it slides off his arm to lie face down on the ground at his left side,
      // so its boss never stands up from his chest
      if (tip > 0.01) {
        const ks = smooth((tip - 0.4) / 0.5);
        f.root.matrixWorld.decompose(rp, rq, rs);
        rootM.compose(rp, rq, _s.set(1, 1, 1));
        shN.updateMatrixWorld(true);
        W.copy(shN.matrixWorld);
        G.copy(rootM).multiply(SH_LIE);
        blendM(W, G, ks, W);
        setWorld(shN, W);
      }
    };
    const SH_LIE = new THREE.Matrix4().makeBasis(V(0, 0, -1), V(1, 0, 0), V(0, -1, 0)).setPosition(0.62, 0.85, -0.02);
    const Pf = window.FigureKit.P;
    f.base = Object.assign({}, withStandard ? HP.marchStd : HP.march);
    f.gait = (ph2, amt, base) => {
      if (base && base.run) return runPose(f, ph2, amt, base);
      const bb = Object.assign({}, f.base, base || {}), D = Pf();
      for (const k of ['lf0', 'lf1', 'k0', 'k1', 'lo0', 'lo1']) if (bb[k] !== undefined) bb[k] = lerp(bb[k], D[k], Math.min(1, amt * 1.5));
      const p = B.walkPose(f, ph2, amt, bb), b = Pf(bb);
      p.af0 = b.af0 + (p.af0 - b.af0) * 0.35; p.e0 = b.e0 + 0.05 * Math.sin(ph2);
      p.af1 = b.af1 + (p.af1 - b.af1) * 0.4; p.e1 = b.e1;
      return p;
    };
    f.kind = chief ? 'chieftain' : 'haradrim'; f.v = vi; f.token = token; f.spear = spr; f.standard = std; f.shield = shN;
    f.anim = {};
    for (const k in H_ANIM) f.anim[k] = (u, seed) => H_ANIM[k](u, seed === undefined ? f.seed : seed, f.base);
    return f;
  }
  // the run (and the flight: glancing back over the shoulder, the shield swung behind)
  function runPose(f, ph, amt, base) {
    const p = window.FigureKit.P(Object.assign({}, f.base, base || {})), b = Object.assign({}, p);
    const q = ph * 0.62, s = Math.sin(q), A = 0.62 * amt;
    const leg = (u) => [A * Math.sin(u), amt * (0.2 + 1.25 * Math.max(0, Math.cos(u)) + 0.15 * Math.max(0, -Math.cos(u)))];
    const [l0, k0] = leg(q), [l1, k1] = leg(q + PI);
    p.lf0 = l0; p.k0 = k0; p.lf1 = l1; p.k1 = k1;
    p.y = 0.045 * amt * (0.5 - 0.5 * Math.cos(2 * q));
    p.lean = b.lean + 0.22 * amt; p.twist = b.twist + 0.12 * s * amt; p.roll = b.roll + 0.03 * Math.cos(q) * amt;
    p.hx = b.hx - 0.18 * amt + 0.05 * Math.sin(2 * q + 0.6) * amt;
    p.af1 = b.af1 + 0.25 * s * amt; p.af0 = b.af0 - 0.25 * s * amt;
    if (base && base.flee) {
      // a look back over the left shoulder now and then, the shield arm swung back
      const look = smooth((Math.sin(ph * 0.21 + f.seed) - 0.2) / 0.5);
      p.hy = 1.0 * look; p.twist += 0.25 * look; p.af0 = -0.2 - 0.2 * s; p.e0 = 0.9; p.at0 = 0.1;
    }
    p.wk = amt;
    return p;
  }
  const STANCE = { lf0: 0.32, k0: 0.26, lf1: -0.24, k1: 0.12, lo0: 0.08, lo1: 0.08 };
  const HP = {
    march: { af0: 0.3, e0: 1.5, at0: 0.55, ao0: 0.12, af1: 0.4, e1: 1.0, ao1: 0.05, hx: 0.04 },
    marchStd: { af0: 0.3, e0: 1.5, at0: 0.55, ao0: 0.12, af1: 0.42, e1: 1.05, ao1: 0.12, hx: 0.0 },
    // the spear levelled at chest height beside the shield, the hand low (at1 turned in levels it)
    ready: O(STANCE, { lean: 0.15, twist: -0.3, af0: 0.5, e0: 1.55, at0: 1.1, ao0: 0.1, af1: 0.35, e1: 1.45, ao1: 0.3, at1: -0.45, hx: -0.06, hy: 0.25 }),
    drawBack: O(STANCE, { lean: 0.06, twist: -0.45, af0: 0.5, e0: 1.55, at0: 1.1, ao0: 0.1, af1: -0.05, e1: 1.6, ao1: 0.32, at1: -0.45, hx: -0.06, hy: 0.3 }),
    thrust: O(STANCE, { lf0: 0.55, k0: 0.55, lf1: -0.5, lean: 0.38, twist: -0.1, af0: 0.55, e0: 1.55, at0: 1.1, ao0: 0.1, af1: 0.95, e1: 0.45, ao1: 0.2, at1: -0.45, hx: -0.2, hy: 0.15 }),
    block: O(STANCE, { lf0: 0.45, k0: 0.5, lf1: -0.1, k1: 0.4, twist: -0.3, lean: 0.12, af0: 0.85, e0: 1.5, at0: 1.25, ao0: 0.3, af1: 0.4, e1: 1.0, ao1: 0.1, hx: 0.2, hy: 0.2 }),
    cheer: { af1: 2.7, e1: 0.2, ao1: 0.3, af0: 0.6, e0: 1.4, at0: 0.6, ao0: 0.25, hx: -0.3, lean: -0.05 },
    rally: { af1: 2.2, e1: 0.5, ao1: 0.2, af0: 0.45, e0: 1.5, at0: 0.6, ao0: 0.15, hx: -0.2, lean: -0.04 },
    ride: { lf0: RIDE_LF, lf1: RIDE_LF, k0: RIDE_K, k1: RIDE_K, lo0: RIDE_LO, lo1: RIDE_LO, lean: 0.02, af0: 0.62, e0: 0.75, ao0: 0.12, at0: 0.3, af1: 0.42, e1: 1.05, ao1: 0.12 },
    lie: { af0: 0.3, e0: 1.55, at0: 1.35, ao0: 0.1, af1: 0.1, e1: 0.1, ao1: 0.25, at1: 0, hx: 0.0, hy: 0, lean: 0, twist: 0, lf0: 0, lf1: 0, k0: 0, k1: 0, lo0: 0.08, lo1: 0.08 },
  };
  function guardIdle(t, seed, base, pose) {
    const p = window.Motion.life(t, seed || 1, pz(base, pose), true);
    p.af1 += 0.03 * Math.sin(t * 1.2 + seed); p.twist += 0.03 * Math.sin(t * 0.6 + seed * 2);
    p.y -= 0.01 * (0.5 + 0.5 * Math.sin(t * 1.2 + seed));
    return p;
  }
  const H_ANIM = {
    ready: (t, seed, base) => guardIdle(t, seed, base, HP.ready),
    strike: (u, seed, base) => {
      u = cl(u);
      const r = pz(base, HP.ready);
      let p = mixP(r, pz(base, HP.drawBack), smooth(u / 0.3));
      p = mixP(p, pz(base, HP.thrust), accel((u - 0.32) / 0.14));
      return mixP(p, r, smooth((u - 0.6) / 0.4));
    },
    block: (u, seed, base) => {
      u = cl(u);
      const p = mixP(pz(base, HP.ready), pz(base, HP.block), winP(u, 0, 1, 0.3));
      const j = u > 0.42 ? Math.sin(cl((u - 0.42) / 0.22) * PI) * (1 - cl((u - 0.42) / 0.22) * 0.4) : 0;
      p.af0 -= 0.2 * j; p.e0 += 0.1 * j; p.lean -= 0.06 * j; p.hx += 0.05 * j; p.lf1 -= 0.05 * j;
      return p;
    },
    cheer: (t, seed, base) => {
      const p = pz(base, HP.cheer), s = Math.sin(t * 4.6 + (seed || 0));
      p.af1 += 0.12 * s; p.e1 += 0.1 * s; p.hx -= 0.04 * s; p.y = 0.02 * Math.max(0, Math.sin(t * 4.6 + (seed || 0) + 0.3));
      return p;
    },
    rally: (t, seed, base) => {
      const p = pz(base, HP.rally), s = Math.sin(t * 2.2 + (seed || 0));
      p.af1 += 0.18 * s; p.ao1 += 0.1 * s; p.hy += 0.2 * Math.sin(t * 0.7 + (seed || 0));
      return p;
    },
  };
  const DUR = { raise: 2.4, strike: 1.3, wkStrike: 1.8, collapse: 4, block: 1.1 };

  function make(ctx, B, kit, rig, o) {
    o = o || {};
    return o.kind === 'witchKing' ? makeWitchKing(ctx, B, kit, rig) : makeHarad(ctx, B, kit, rig, o);
  }

  // ---------- the character sheet ----------
  function loadHorse() {
    if (window.CHARACTERS.horse) return true;
    try {
      const x = new XMLHttpRequest(); x.open('GET', 'characters/horse.js', false); x.send();
      if (x.status === 200) { (0, eval)(x.responseText); return !!window.CHARACTERS.horse; }
    } catch (e) { /* no horse.js: a stand-in */ }
    return false;
  }
  function sheet(ctx, B, kit, rig, f) {
    const yaw = parseFloat(Q.get('yaw')), name = Q.get('anim'), over = {}, wk = f.kind === 'witchKing';
    for (const kv of (Q.get('p') || '').split(',')) { const [k, v] = kv.split(':'); if (v !== undefined) over[k] = parseFloat(v); }
    const eyes = f.eyes, pose0 = f.pose, poseName = Q.get('pose');
    if (name === 'run' || name === 'flee') { const g = f.gait; f.gait = (ph, amt, base) => g(ph, amt, Object.assign({ run: 1, flee: name === 'flee' ? 1 : 0 }, base || {})); }
    if (Q.get('view') === 'walk') { f.pose = (p) => pose0(Object.assign(p, over)); return f; }
    const PS = wk ? WK : HP, AN = wk ? WK_ANIM : H_ANIM;
    if (wk && Q.get('flame') !== null) f.flame = +Q.get('flame');
    const baseOf = () => O(f.base, poseName && PS[poseName] ? PS[poseName] : {});
    f.pose = (p) => {
      const t = performance.now() / 1000, b = baseOf();
      let shut = false;
      if (name === 'fall') {
        const k = Math.min(1, (t % 3.4) / 1.4), q = fall(k);
        p = pz(b, HP.lie, { pitch: q.pitch, lift: q.lift });
        shut = k >= 1;
      } else if (name === 'collapse') {
        const u = Math.min(1, (t % 6) / DUR.collapse), c = WK_ANIM.collapse(u, f.seed, b);
        p = c.pose; f.collapse = c.k;
      } else if (name === 'down') {
        f.standardDown = smooth(Math.min(1, (t % 3.4) / 1.2));
        p = pz(b);
      } else if (name === 'strike' && wk) p = WK_ANIM.strike((t % (DUR.wkStrike + 0.6)) / DUR.wkStrike, f.seed, b);
      else if (name && AN[name] && DUR[name]) p = AN[name]((t % (DUR[name] + 0.5)) / DUR[name], f.seed, b);
      else if (name && AN[name]) p = AN[name](t, f.seed, b);
      pose0(Object.assign(p, over));
      if (!isNaN(yaw) && !Q.get('horse') && !Q.get('beast')) f.root.rotation.y = yaw;
      if (name === 'fall' && eyes) eyes.scale.y = shut ? 0.1 : window.Motion.blink(t, 1.3);
    };
    if (Q.get('horse') === '1' && loadHorse()) {
      // on horse.js's horse (the Witch-king's black horse, or an orc captain's for the chieftain): the rider on the seat
      const h = window.CHARACTERS.horse.make(kit, rig, { livery: wk ? 'witchKing' : 'orc' });
      f.base = O(f.base, wk ? WK.ride : HP.ride);
      const fp = f.pose, rootY = RIDE.horse.rootY;
      return {
        root: new THREE.Object3D(), H: 2.6, shadowR: h.shadowR || 0.6, base: {}, eyes: f.eyes || { scale: { y: 1 } },
        pose() {
          const t = performance.now() / 1000;
          h.root.position.copy(this.root.position); h.root.rotation.set(0, isNaN(yaw) ? this.root.rotation.y : yaw, 0);
          h.pose(window.CHARACTERS.horse.anim.stand(t, 1, h.base));
          if (f.root.parent !== h.seat) h.seat.add(f.root);
          f.root.position.set(0, rootY - 1.35, 0); f.root.rotation.set(0, 0, 0);
          fp(pz(f.base));
        },
      };
    }
    if (Q.get('beast') === '1' || Q.get('horse') === '1') {
      // a stand-in back to sit on (for checking the seats only; never in the scene)
      const beast = Q.get('beast') === '1', top = beast ? 1.6 : 1.35, hb = rig.node(null, 0, 0, 0);
      f.base = O(f.base, beast ? WK.beast : wk ? WK.ride : HP.ride);
      rig.ball(hb, rig.sphere(8, 6), beast ? 0x3a3438 : 0x2f2a29, 1, 0, top - (beast ? 0.42 : 0.3), -0.05, beast ? [0.42, 0.44, 1.1] : [0.27, 0.32, 0.8]);
      rig.box(hb, 0x3a2a20, beast ? 0.55 : 0.4, 0.05, 0.45, 0, top - 0.02, 0);
      const hip = beast ? RIDE.beast.hipAboveOrigin : RIDE.horse.hipAboveOrigin, fp = f.pose;
      return {
        root: new THREE.Object3D(), H: 2.6, shadowR: 0.7, base: {}, eyes: f.eyes || { scale: { y: 1 } },
        pose() {
          hb.position.copy(this.root.position); hb.rotation.y = isNaN(yaw) ? this.root.rotation.y : yaw;
          f.root.position.copy(this.root.position); f.root.position.y = top + SEAT - hip; f.root.rotation.set(0, hb.rotation.y, 0);
          fp(pz(f.base));
        },
      };
    }
    return f;
  }
  // the Witch-king and the Haradrim in a row (&lineup=1&view=pose)
  function lineup(ctx, B, kit, rig) {
    const specs = [{ kind: 'witchKing' }, { kind: 'chieftain' }, { kind: 'haradrim', v: 0 }, { kind: 'haradrim', v: 1 }, { kind: 'haradrim', v: 2 },
      { kind: 'haradrim', v: 3 }, { kind: 'haradrim', v: 1, token: true }];
    const figs = specs.map((s) => make(ctx, B, kit, rig, s));
    const root = new THREE.Object3D(), gap = 1.05, yaw = isNaN(parseFloat(Q.get('yaw'))) ? -0.3 : parseFloat(Q.get('yaw'));
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(60,45,25,0.5)'); gr.addColorStop(1, 'rgba(60,45,25,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    const blobs = figs.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.75), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; ctx.root.add(m); return m; });
    return {
      root, H: 3.0, shadowR: 0.01, base: {},
      eyes: { scale: { set y(k) { figs.forEach((f) => { if (f.eyes) f.eyes.scale.y = k; }); }, get y() { return 1; } } },
      pose() {
        const t = performance.now() / 1000;
        figs.forEach((f, i) => {
          const x = root.position.x + (i - (figs.length - 1) / 2) * gap;
          f.root.position.set(x, 0, 0); f.root.rotation.set(0, yaw, 0);
          f.pose(f.follow(window.Motion.life(t, i + 1, pz(f.base), true)));
          blobs[i].position.set(x, 0.006, 0);
        });
      },
    };
  }

  const entry = {
    name: 'The host of the Enemy',
    note: 'the Lord of the Nazgûl (black robes and mantle, a crown above an empty hood, a long sword) and the men of Harad (scarlet and gold, long spears, round shields; the chieftain with the black serpent)',
    build(ctx, B, kit, rig) {
      if (Q.get('lineup') === '1') return lineup(ctx, B, kit, rig);
      const kind = Q.get('kind') || 'witchKing';
      const f = make(ctx, B, kit, rig, { kind, v: Q.get('v') !== null ? +Q.get('v') : 0, token: Q.get('token') === '1' });
      const names = { witchKing: 'The Lord of the Nazgûl', haradrim: 'A man of Harad', chieftain: 'The chieftain of the Haradrim' };
      entry.name = names[kind] || entry.name;
      return sheet(ctx, B, kit, rig, f);
    },
    make, fall, ride: RIDE, poses: { witchKing: WK, haradrim: HP }, anim: { witchKing: WK_ANIM, haradrim: H_ANIM }, DUR, COL, VARIANTS,
  };
  window.CHARACTERS.enemy = entry;
})();
