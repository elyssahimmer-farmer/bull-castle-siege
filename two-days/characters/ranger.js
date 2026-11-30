// ranger.js: a green ranger, one of six foresters who run out of the western woods with the Bull friends on day two and
// fight on foot for the Bulls, first with longbows, then with sword and buckler (DESIGN §10 decision 28: "Rangers are
// ours (no source), dressed as foresters of c.1400").
// The look follows Chaucer's forester, the Yeoman of the General Prologue (c.1390; Skeat's text, lines 101-117): "clad in
// cote and hood of grene", "a sheef of pecok-arwes ... Under his belt", "in his hand he bar a mighty bowe", "Upon his arm
// he bar a gay bracer, And by his syde a swerd and a bokeler". So: a forest-green hood with a shoulder cape (up, with a
// short tail, or down on the shoulders), a green tunic to the knee under a brown leather jerkin and belt, a small red
// badge with the white Bull on the chest (whose side he's on), brown hose and boots, the approved Bull archer's yew
// longbow, a sheaf of arrows tucked under the belt at the right hip, a leather bracer on the bow arm, and a short sword
// in its scabbard on the left hip with a steel buckler hung at the back of the belt. No helmet, no mail, no kite shield.
// Distinctive colour: the forest-green hood and cape. Distinctive shape: the hood's point (or the cap's feather) and the
// longbow, then the round buckler.
//
// NEEDS characters/lionSpear.js (or any of the four soldier files) loaded first: he is built on CHARACTERS.siegeSoldier
// (the Bull archer: body, faces, bow and its draw, the run, the melee anims and the topple).
//   CHARACTERS.ranger.build(ctx, B, kit, rig)                the sheet's ranger (?name= ?hood= ?v= ?wield= ?anim= ...)
//   CHARACTERS.ranger.make(ctx, B, kit, rig, spec) → f       spec (all optional; a name fills in the rest from RANGERS):
//     name   'Wat' | 'Hob' | 'Kit' | 'Jack' | 'Tom' | 'Will' (f.name; the label is labels.js's)
//     v      0..3 the soldiers' faces (0 brown hair and beard, 1 fair and clean-shaven, 2 dark with a beard, 3 red with a
//            full beard)
//     hood   'up' | 'down';  cap true (hood down: a green felt cap);  feather true (in the cap or tucked in the hood)
//     hair, beardC (hex) and beard 'none' | 'block' | 'full' override the face's
//     token  true: the light build for crowds (same pivots, poses, props and anims, fewer facets)
//   CHARACTERS.ranger.RANGERS: the six defaults; .NAMES the six names in order.
//
// The weapons (one figure does both; nothing is swapped):
//   f.wield(u) u 0..1, how far through the change from bow to sword (anim.draw's own u; 0 before it, 1 after it):
//     u 0      the bow in his left hand, the sword in its scabbard, the buckler at the back of his belt;
//     u .1-.26 the bow goes onto his back (slung across it, the upper limb over the left shoulder);
//     u .42-.5 the buckler comes off the belt into his left fist;
//     u .44-.58 the sword comes out of the scabbard into his right hand;
//     u 1      sword and buckler in hand, the bow on his back.
//   A Script state's tag can carry it instead: { tag: { wield: u } } (f.set reads it). f.base is the bow stance while
//   u < 0.5 and the sword stance after, so the walk and the run carry the right things.
// Props follow the pose by themselves, as on the soldiers: the bow's string follows the drawing hand and an arrow shows
// on it while the hand holds it (the arrow in flight is the scene's); the sword's wrist cocks with the elbow; when he
// topples (Script state pitch/lift from anim.fall) the bow and the drawn sword fall flat beside him and the scabbard
// swings along his leg. Close his eyes once he lies (f.eyes.scale.y = 0.1).
// Moving: Script.walk(points, ~1.2 m/s, f) the loose walk (bow carried, or sword and buckler in guard);
//   { base: () => ({ run: 1 }) } at about 2.4-3 m/s: the light run out of the woods (bow arm keeping its carry);
//   { base: () => CHARACTERS.ranger.poses.ready } advancing in guard with the sword.
// Poses (absolute; f.base and the anims add them to the right stance): stand, nock, drawLevel, looseLevel, drawHigh,
//   looseHigh, plant, cheer (the approved archer's), ready, cutBack, cut, parry (the approved archer-with-sword's), greet,
//   lie, lieSword.
// f.anim (bound to the figure) and CHARACTERS.ranger.anim (unbound: (u, seed, stance)); DUR has the lengths in seconds:
//   stand(t)        standing with the bow, breathing, glancing about (t in seconds)
//   shoot(u)        2.8 s: an arrow from under the belt, nock, draw to the cheek level, hold, loose at u = LOOSE_AT, back
//   shootHigh(u)    2.8 s: the same, a volley high into the air
//   draw(u)         2.8 s: bow onto his back, buckler off the belt, sword out, into guard (set f.wield(u) with it)
//   ready(t)        in guard, sword and buckler up, breathing (the approved archer-with-sword's)
//   strike(u)       1.1 s: a cut from over the right shoulder down onto the other man's shield (place him 1.0-1.2 m off)
//   parry(u)        1.0 s: the sword raised upright to catch a blow
//   greet(u)        3.0 s, the tap moment: the bow raised overhead in greeting and waved (with the sword drawn: the
//                   sword raised overhead, the buckler out)
//   fall(k)         k 0..1 over about 1.5 s → { pose, pitch, lift }: the toy-soldier topple onto his back (the bow
//                   stance's lie or the sword's, by the wield)
// On the sheet: &name=Hob, &hood=up|down, &v=2, &cap=1, &feather=1, &token=1, &wield=1 (sword drawn), &wu=0.5,
//   &anim=shoot|shootHigh|draw|strike|parry|ready|greet|fall|run|walk (looping, in place), &yaw=1.57, &p=af0:1.2 (try angles),
//   &gait=run (the walk view at a run).
(function () {
  'use strict';
  window.CHARACTERS = window.CHARACTERS || {};
  const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const win = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));

  const C = { hood: 0x1f5530, hoodIn: 0x123620, tunic: 0x47702f, jerkin: 0x8a5d36, belt: 0x3f2a1a, hose: 0x5e4a36, boot: 0x45311f,
    patch: 0xb5322a, bull: 0xefe9dc, horns: 0xd9a92c, bracer: 0x6e4528, scabbard: 0x3f2a1a, locket: 0xb8a070,
    blade: 0xdfe5ea, hilt: 0x7d868e, grip: 0x5a3e28, buckler: 0xaab3ba, boss: 0xdfe4e8, rim: 0x6f777e,
    shaft: 0xd8c49a, fletch: 0xf2eee4, cap: 0x1f5530, capBand: 0x173f24, feather: 0xf3eedf };
  // the soldiers' faces (lionSpear.js)
  const VARIANTS = [
    { hair: 0x6a4a30, beard: 'block', beardC: 0x5e402a, skin: 0xf2c9a8 },
    { hair: 0xc89c5c, beard: 'none', beardC: 0xb08848, skin: 0xf5d2b2 },
    { hair: 0x3e2c20, beard: 'block', beardC: 0x34251a, skin: 0xe2b692 },
    { hair: 0x8a4a2a, beard: 'full', beardC: 0x7a3e22, skin: 0xf0c4a0 },
  ];
  // the six, told apart by face, hair, hood up or down, a cap, a feather (names of the time: our defaults)
  const RANGERS = {
    Wat: { v: 0, hood: 'up' },
    Hob: { v: 3, hood: 'down' },
    Kit: { v: 1, hood: 'down', cap: true, feather: true },
    Jack: { v: 2, hood: 'up', feather: true },
    Tom: { v: 0, hood: 'down', hair: 0x9a9286, beardC: 0x8c857a, beard: 'full' },
    Will: { v: 1, hood: 'up', hair: 0x9a6232, beard: 'block', beardC: 0x8a5528 },
  };
  const NAMES = ['Wat', 'Hob', 'Kit', 'Jack', 'Tom', 'Will'];

  // ---------- the Bull badge (raider.js's), facing dexter ----------
  const BULL = [[-0.48, 0.42], [-0.66, 0.42], [-0.9, 0.16], [-0.92, -0.02], [-0.7, -0.06], [-0.52, 0.0], [-0.48, -0.14],
    [-0.46, -0.22], [-0.66, -0.34], [-0.64, -0.46], [-0.52, -0.46], [-0.5, -0.36], [-0.36, -0.28],
    [-0.36, -0.66], [-0.2, -0.66], [-0.2, -0.28], [0.3, -0.28], [0.28, -0.66], [0.44, -0.66], [0.46, -0.38], [0.54, -0.66], [0.7, -0.66], [0.7, -0.12],
    [0.72, 0.14], [0.78, -0.3], [0.74, -0.44], [0.92, -0.46], [0.86, -0.3], [0.84, 0.24], [0.72, 0.34], [0.1, 0.36], [-0.2, 0.5], [-0.38, 0.52]];
  const HORNS = [[[-0.64, 0.38], [-0.52, 0.42], [-0.64, 0.58], [-0.8, 0.66], [-0.94, 0.76], [-0.84, 0.6], [-0.72, 0.48]],
    [[-0.5, 0.44], [-0.38, 0.46], [-0.3, 0.6], [-0.3, 0.78], [-0.4, 0.64], [-0.46, 0.54]]];
  const BULL_T = [[-0.48, 0.42], [-0.66, 0.42], [-0.92, 0.08], [-0.5, -0.06], [-0.66, -0.4], [-0.36, -0.28], [-0.36, -0.66], [-0.2, -0.66], [-0.2, -0.28],
    [0.3, -0.28], [0.3, -0.66], [0.7, -0.66], [0.7, 0.14], [0.86, -0.42], [0.84, 0.24], [0.72, 0.34], [-0.2, 0.5]];
  const PATCH = [[-1.12, 0.98], [1.12, 0.98], [1.12, 0.0], [0.95, -0.62], [0, -1.15], [-0.95, -0.62], [-1.12, 0.0]];
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
  const ccw = (p) => (area(p) < 0 ? p.slice().reverse() : p);
  function clip(poly, w) {
    let out = poly;
    for (let i = 0; i < w.length && out.length; i++) {
      const a = w[i], b = w[(i + 1) % w.length], inp = out;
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

  function dims(f, token) {
    const S = f.spec, headH = f.H / S.heads, R = headH / 2, shHalf = S.shoulder * headH / 2, waistR = shHalf * S.waist;
    const tl = f.chinY - f.hipY, chestR = shHalf * 0.92, armR = Math.max(0.035, shHalf * 0.24), hipY = f.hipY, sk = S.skirt;
    const rAt = (prof, y) => { for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; if (y <= y0 && y >= y1) return r0 + (r1 - r0) * (y0 - y) / Math.max(1e-6, y0 - y1); } return prof[prof.length - 1][0]; };
    // the torso as built (the kit's six facets, or the token's five)
    const tprof = token ? [[R * 0.4, tl + 0.02], [shHalf * 0.86, tl * 0.9], [waistR * 0.98, -0.03]]
      : [[R * 0.32, tl + 0.02], [shHalf * 0.62, tl * 0.99], [shHalf * 0.92, tl * 0.9], [chestR, tl * 0.55], [waistR, 0.0], [waistR * 0.95, -0.04]];
    const hemR = waistR * S.hem, robeR = (y) => rAt([[waistR * 1.08, -0.06], [hemR, -hipY * sk]], y);
    return { R, shHalf, waistR, hemR, chestR, tl, armR, hipY, ua: tl * 0.5, fa: tl * 0.45, hs: R * 0.55, segs: token ? 5 : 6,
      torsoR: (y) => rAt(tprof, y), robeR, mHem: -hipY * 0.27 };
  }

  // ---------- from the Bull archer to the ranger: the helmet, mail sleeves, strap, bag and kite shield come off; the mail
  // becomes a leather jerkin (to mid-thigh), the red tunic green, the leg wraps brown hose ----------
  function restyle(rig, f, i0, SS) {
    const K = SS.COL, red = SS.SIDES.bull.tunic, armMail = new Map(), out = [];
    let headN = 0;
    for (let i = i0; i < rig.pieces.length; i++) {
      const pc = rig.pieces[i], h = pc.color.getHex(), nd = pc.nd;
      let keep = true;
      if (nd === f.head) keep = headN++ === 0;
      else if (nd === f.torso) { if (h === K.mail) pc.color.set(C.jerkin); else keep = false; }
      else if (nd === f.skirt) { if (h === K.mail) pc.color.set(C.jerkin); else if (h === red) pc.color.set(C.tunic); }
      else if (f.arms.indexOf(nd) >= 0) {
        if (h === K.mail) { const n = armMail.get(nd) || 0; armMail.set(nd, n + 1); if (n === 0) pc.color.set(C.tunic); else keep = false; }
        else if (h === red) pc.color.set(C.tunic);
      } else if (f.elbows.indexOf(nd) >= 0) { if (h === red) pc.color.set(C.tunic); }
      else if (f.legs.indexOf(nd) >= 0 || f.knees.indexOf(nd) >= 0) { if (h === K.wraps) pc.color.set(C.hose); else if (h === K.boot) pc.color.set(C.boot); }
      if (keep) out.push(pc);
    }
    rig.pieces.length = i0;
    for (const pc of out) rig.pieces.push(pc);
    // the ends of the hose and the upper sleeves are hidden (in the tunic, at the knee, in the boot, in the shoulder and
    // elbow balls), and so is the arrow bundle the archer plants (the ranger keeps his under his belt): drop them
    const n = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), legs = f.legs.concat(f.knees);
    for (const pc of rig.pieces.slice(i0)) {
      const h = pc.color.getHex(), tri = pc.arr.length / 9;
      const capped = (legs.indexOf(pc.nd) >= 0 && h === C.hose) || (f.arms.indexOf(pc.nd) >= 0 && h === C.tunic && tri === 20);
      if (!capped) continue;
      const A = pc.arr, keep = [];
      for (let i = 0; i < A.length; i += 9) {
        a.set(A[i + 3] - A[i], A[i + 4] - A[i + 1], A[i + 5] - A[i + 2]); b.set(A[i + 6] - A[i], A[i + 7] - A[i + 1], A[i + 8] - A[i + 2]);
        if (Math.abs(n.crossVectors(a, b).normalize().y) < 0.9) for (let k = 0; k < 9; k++) keep.push(A[i + k]);
      }
      pc.arr = new Float32Array(keep);
    }
    // the belt, a plain band (the kit's has a lip)
    const dd = dims(f, f.ranger_token);
    rig.lathe(f.torso, [[dd.waistR * 1.075, 0.05], [dd.waistR * 1.075, -0.02]], dd.segs, C.belt);
    if (f.sheaf) for (let i = rig.pieces.length - 1; i >= i0; i--) if (rig.pieces[i].nd === f.sheaf) rig.pieces.splice(i, 1);
  }

  // ---------- the head: hood up, or hood down over a short full head of hair ----------
  // the hood: a close cap, a band round the sides and back open at the face (lined dark inside), a fringe of hair under
  // its brow, a short pointed tail behind (raider.js's hood, in green)
  function hoodUp(rig, f, o, d, token) {
    const { R } = d, h = f.head, c = [0, R * 0.06, -R * 0.05], s = [R * 1.2, R * 1.2, R * 1.2];
    const top = 1.12, ph0 = PI * 0.75, phLen = PI * 1.5;
    rig.piece(h, new THREE.SphereGeometry(1, token ? 6 : 8, 2, ph0, TAU, 0, top), C.hood, c[0], c[1], c[2], { s });
    rig.piece(h, new THREE.SphereGeometry(1, token ? 4 : 6, 2, ph0, phLen, top, 2.48 - top), C.hood, c[0], c[1], c[2], { s });
    if (!token) rig.piece(h, new THREE.SphereGeometry(1, 6, 1, ph0, phLen, top, 2.3 - top), C.hoodIn, c[0], c[1], c[2], { s: [-R * 1.15, R * 1.15, R * 1.15] });
    rig.piece(h, new THREE.SphereGeometry(1, 4, 1, PI * 0.2, PI * 0.6, 0.98, 0.42), o.hair, c[0], c[1], c[2], { s: [R * 1.08, R * 1.08, R * 1.08] });
    // the point of the hood, drooping behind
    const tail = [V(0, R * 1.0, -R * 0.4), V(0, R * 0.95, -R * 1.05), V(0, R * 0.45, -R * 1.42), V(0, -R * 0.1, -R * 1.5)];
    rig.geo(h, window.Blocky.sweep([tail[0], tail[1], tail[3]], [R * 0.2, R * 0.22, R * 0.04], token ? 3 : 4, PI / 4), C.hood);
    if (o.feather) feather(rig, h, R, V(R * 1.12, R * 0.5, -R * 0.35), V(R * 1.28, R * 1.55, -R * 1.0), token);
  }
  // a short full head of hair (lionGuard.js's): the crown down to a hairline with a fringe, the sides and back to the nape
  function hair(rig, f, o, d, token) {
    const { R } = d, h = f.head, col = o.hair, col2 = new THREE.Color(col).multiplyScalar(0.9).getHex();
    const sc = [R * 1.13, R * 1.12, R * 1.15], cy = R * 0.05, cz = -R * 0.07;
    const crown = new THREE.SphereGeometry(1, token ? 6 : 8, 2, 0, TAU, 0, 1.18), cp = crown.attributes.position;
    for (let i = 0; i < cp.count; i++) { const y = cp.getY(i), z = cp.getZ(i); if (y < 0.5 && z > 0.85) { cp.setY(i, y - 0.11); cp.setZ(i, z * 0.96); } }
    rig.piece(h, crown, col, 0, cy, cz, { s: sc });
    rig.piece(h, new THREE.SphereGeometry(1, token ? 4 : 6, 2, PI * 0.75, PI * 1.5, 1.18, 0.9), col2, 0, cy, cz, { s: sc });
  }
  // the hood thrown back: its folds lying on the cape behind the neck, the opening dark, the point hanging down the back
  function hoodDown(rig, f, o, d, token) {
    const { R, tl } = d, t = f.torso;
    rig.ball(t, rig.sphere(token ? 5 : 6, token ? 2 : 3), C.hood, R * 0.66, 0, tl + 0.0, -R * 1.12, [1.05, 0.5, 0.72], [-0.35, 0, 0]);
    if (!token) rig.ball(t, rig.sphere(5, 2), C.hoodIn, R * 0.5, 0, tl + R * 0.13, -R * 1.1, [0.95, 0.18, 0.55], [-0.35, 0, 0]);
    const tail = [V(0, tl - R * 0.05, -R * 1.5), V(0, tl - R * 0.55, -R * 1.5), V(0, tl - R * 1.15, -R * 1.42)];
    rig.geo(t, window.Blocky.sweep(tail, [R * 0.2, R * 0.13, R * 0.04], token ? 3 : 4, PI / 4), C.hood);
  }
  // the shoulder cape: its collar hugging the jaw (or open round the neck with the hood down), following the arms a little
  function cape(rig, f, d, up, token) {
    const { R, shHalf, tl } = d, w = (x) => 0.4 * smooth((Math.abs(x) - shHalf * 0.55) / (shHalf * 0.5));
    const prof = [[up ? R * 0.84 : R * 0.72, up ? tl + 0.07 : tl + 0.045], [shHalf * 1.12, tl * 0.98], [shHalf * 1.3, tl * 0.86], [shHalf * 1.34, tl * 0.77]];
    if (token) prof.splice(2, 1);
    rig.lathe(f.torso, prof, token ? 6 : 8, C.hood,
      { skin: (x, y, z) => { const k = w(x) * smooth((z + 0.04) / 0.14); return [[f.torso, 1 - k], [f.arms[x > 0 ? 0 : 1], k]]; } });
  }
  function feather(rig, nd, R, a, b, token) {
    rig.lock(nd, a, b, R * 0.17, C.feather, -R * 0.15, 0.3, token ? 3 : 4);
  }
  // a low green felt cap with a turned-up band, over the hair
  function cap(rig, f, o, d, token) {
    const { R } = d, h = f.head, segs = 6;
    rig.lathe(h, [[0.0001, R * 1.36], [R * 0.72, R * 1.3], [R * 1.08, R * 1.02], [R * 1.17, R * 0.66]], segs, C.cap, { y: 0, z: -R * 0.06, r: [-0.12, 0, 0] });
    rig.lathe(h, [[R * 1.18, R * 0.8], [R * 1.25, R * 0.66], [R * 1.2, R * 0.5]], segs, C.capBand, { z: -R * 0.06, r: [-0.12, 0, 0] });
    if (o.feather) feather(rig, h, R, V(R * 1.1, R * 0.82, -R * 0.3), V(R * 1.3, R * 1.9, -R * 1.0), token);
  }
  function beard(rig, f, o, d, token) {
    const { R } = d, b = token ? rig.sphere(4, 2) : rig.sphere(5, 3);
    if (o.beard === 'full') rig.ball(f.head, b, o.beardC, R * 0.74, 0, -R * 0.76, R * 0.36, [1.04, 0.92, 0.8]);
    else if (o.beard === 'block') rig.ball(f.head, b, o.beardC, R * 0.62, 0, -R * 0.68, R * 0.4, [1.0, 0.75, 0.8]);
  }

  // ---------- the body's extras ----------
  // the white bull on a red patch on the chest, folded over the torso's two front facets, a few mm out
  function badge(rig, f, d, token) {
    const { torsoR, tl, segs } = d, s = token ? 0.1 : 0.084, cy = tl * 0.55, T = Math.tan(PI / segs);
    const groups = new Map(), put = (col, tri) => { if (!groups.has(col)) groups.set(col, []); groups.get(col).push(...tri); };
    const halves = [[[-1, -1], [0, -1], [0, 1], [-1, 1]], [[0, -1], [1, -1], [1, 1], [0, 1]]];
    const lift = (x, y, dz) => [x, y, torsoR(y) * 0.995 - Math.abs(x) * T + dz];
    const paint = (pts, col, dz) => {
      const P = ccw(pts.map(([x, y]) => [x * s, cy + y * s]));
      const tris = THREE.ShapeUtils.triangulateShape(P.map(([x, y]) => new THREE.Vector2(x, y)), []);
      for (const [a, b, c] of tris) for (const hw of halves) {
        const poly = clip(ccw([P[a], P[b], P[c]]), hw);
        for (let i = 1; i + 1 < poly.length; i++) put(col, [...lift(...poly[0], dz), ...lift(...poly[i], dz), ...lift(...poly[i + 1], dz)]);
      }
    };
    paint(PATCH, C.patch, 0.005);
    if (!token) paint(BULL_T, C.bull, 0.009);
    if (!token) for (const hn of HORNS) paint(hn, C.horns, 0.011);
    for (const [col, arr] of groups) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      rig.geo(f.torso, g, col);
    }
  }
  // a sheaf of arrows tucked under the belt behind the right hip, heads down inside the jerkin's skirt, fletchings up
  function arrows(rig, f, d, token) {
    const a = V(-0.2, -0.13, -0.17), b = V(-0.25, 0.25, -0.31);
    rig.limb(f.torso, a, b, 0.036, 0.05, C.shaft, token ? 3 : 5, true);
    if (!token) rig.box(f.torso, C.fletch, 0.085, 0.11, 0.085, b.x - 0.004, b.y + 0.02, b.z - 0.012, [-0.35, 0.5, 0.1]);
  }
  // the leather bracer on the bow arm, round the sleeve's wrist
  function bracer(rig, f, d) {
    const { armR, fa } = d;
    rig.limb(f.elbows[0], V(0, -fa * 0.42, 0), V(0, -fa * 0.88, 0), armR * 1.33, armR * 1.52, C.bracer, 5, true);
  }
  // the short sword (lionSpear.js's: 0.6 m blade, cross guard, leather grip, round pommel) on a pivot in the right
  // fist (sword frame: +y along the blade, edges along ±z, flats facing ±x, origin in the fist)
  const BL = 0.6, BW = 0.034, GUARD = 0.17, GY = 0.07;
  function sword(rig, f, d, token) {
    const node = rig.node(f.hands[1], 0, -d.hs * 0.1, 0), tipL = 0.11;
    const flat = (a, b, ra, rb, open) => rig.geo(node, rig.limbGeo(a, b, ra, rb, 4, open, 0.42).rotateY(PI / 2), C.blade);
    if (token) {
      flat(V(0, GY, 0), V(0, GY + BL, 0), BW, 0.002, false);
      rig.box(node, C.hilt, 0.04, 0.034, GUARD, 0, GY, 0);
      return node;
    }
    flat(V(0, GY, 0), V(0, GY + BL - tipL, 0), BW, BW * 0.78, true);
    flat(V(0, GY + BL - tipL, 0), V(0, GY + BL, 0), BW * 0.78, 0.001, true);
    rig.box(node, C.hilt, 0.042, 0.034, GUARD, 0, GY, 0);
    rig.limb(node, V(0, -0.075, 0), V(0, GY - 0.016, 0), 0.019, 0.019, C.grip, 4, true);
    rig.ball(node, rig.sphere(4, 2), C.hilt, 0.036, 0, -0.095, 0);
    return node;
  }
  // the scabbard on the left hip, on a pivot at its mouth (so it can swing along his leg when he lies down); the sword
  // rests in it with its guard at the mouth
  const SCAB = { at: [0.31, -0.03, 0.05], back: 0.92, out: 0.13 };
  function scabbard(rig, f, d, token) {
    const node = rig.node(f.torso, SCAB.at[0], SCAB.at[1], SCAB.at[2]);
    const dir = V(Math.sin(SCAB.out), -Math.cos(SCAB.back) * Math.cos(SCAB.out), -Math.sin(SCAB.back) * Math.cos(SCAB.out)).normalize();
    const L = BL + 0.035;
    rig.limb(node, V(0, 0, 0), dir.clone().multiplyScalar(L), 0.046, 0.026, C.scabbard, token ? 3 : 5, false);
    // the sword's frame in the scabbard: +y down the scabbard, the flats facing out (x), the guard at the mouth
    const sy = dir, sx = V(1, 0, 0).addScaledVector(dir, -dir.x).normalize(), sz = V(0, 0, 0).crossVectors(sx, sy);
    const M = new THREE.Matrix4().makeBasis(sx, sy, sz).setPosition(dir.clone().multiplyScalar(-GY));
    return { node, M, dir };
  }
  // the buckler: a small round steel shield with a boss, gripped in the fist (buckler frame: +y the face's normal,
  // the back flat at y 0)
  const BR = 0.165;
  function buckler(rig, f, d, token) {
    const node = rig.node(f.hands[0], 0, -d.hs * 0.62, 0);
    const segs = token ? 6 : 7, g = (prof, col) => rig.geo(node, rig.latheGeo(prof, segs).rotateX(PI), col);
    if (token) { g([[0.0001, 0.05], [BR, 0.006], [0.0001, 0.0]], C.buckler); return node; }
    g([[0.0001, 0.064], [0.058, 0.024]], C.boss);
    g([[0.06, 0.026], [BR, 0.006], [BR, -0.008], [0.0001, -0.008]], C.buckler);
    return node;
  }

  // ---------- poses ----------
  const SSP = () => window.CHARACTERS.siegeSoldier.poses;
  // the stances: carrying the bow (the approved archer's), and in guard with sword and buckler (his archer-with-sword's)
  const BOW_BASE = { af0: 0.55, e0: 1.5, ao0: 0.26, at0: -0.2, af1: 0.08, ao1: 0.14, e1: 0.3, hx: 0.04 };
  const SWORD_BASE = { af0: 0.3, e0: 1.5, at0: 0.55, ao0: 0.12, af1: 0.3, e1: 1.1, ao1: 0.12, at1: 0.05, hx: 0.04 };
  const LIE0 = { af1: 0.1, e1: 0.1, ao1: 0.25, at1: 0, hx: 0.0, hy: 0, lean: 0, twist: 0, lf0: 0, lf1: 0, k0: 0, k1: 0, lo0: 0.08, lo1: 0.08 };
  const OWN = {
    // the tap moment: the bow raised high overhead in the left hand, the right hand open at the shoulder, head up
    greet: { af0: 2.85, e0: 0.15, ao0: 0.22, at0: 0, af1: 1.0, e1: 1.9, ao1: 0.55, at1: 0.3, hx: -0.3, lean: -0.06 },
    greetSword: { af1: 2.8, e1: 0.25, ao1: 0.3, at1: 0, af0: 0.8, e0: 1.25, ao0: 0.45, at0: 0.6, hx: -0.3, lean: -0.06 },
    // the change: the bow lifted over the head and onto the back
    sling: { af0: 2.75, e0: 2.0, ao0: 0.5, at0: 0.35, af1: 0.2, e1: 0.5, ao1: 0.2, hx: 0.2, lean: 0.05, lf0: 0.08 },
    // reaching: the right hand across to the hilt at the left hip, the left hand behind to the buckler on the belt
    grab: { twist: 0.42, lean: 0.12, roll: 0.03, hx: 0.32, hy: 0.4, af1: 0.62, e1: 0.75, ao1: -0.18, at1: 0.55, af0: -0.62, e0: 0.32, ao0: 0.06, at0: 0.4, lf0: 0.1, lf1: -0.06 },
    // the sword drawn up and out, the buckler coming forward
    drawn: { twist: -0.2, lean: 0.04, af1: 1.85, e1: 0.55, ao1: 0.55, at1: 0, af0: 0.45, e0: 1.35, ao0: 0.2, at0: 0.7, hx: -0.04, hy: 0.1, lf0: 0.2, k0: 0.1, lf1: -0.12 },
    // lying still on his back: with the bow, both arms along his sides; with the sword, the buckler over his chest
    lie: Object.assign({ af0: 0.12, e0: 0.15, ao0: 0.3, at0: 0 }, LIE0),
    lieSword: Object.assign({ af0: 0.3, e0: 1.55, at0: 1.35, ao0: 0.1 }, LIE0),
    // the arrow drawn from under the belt behind the right hip
    reachArrow: { af1: -0.45, e1: 0.55, ao1: 0.3, at1: -0.2, hy: -0.25, hx: 0.12, twist: -0.1 },
  };
  // every pose, absolute: the bow ones on the bow stance, the sword ones on the sword stance
  function posesOf() {
    const A = SSP().archer, M = SSP().archerMelee, o = { stand: {} };
    for (const k of ['nock', 'drawLevel', 'looseLevel', 'drawHigh', 'looseHigh', 'plant', 'cheer']) o[k] = Object.assign({}, BOW_BASE, A[k]);
    for (const k of ['ready', 'cutBack', 'cut', 'parry']) o[k] = Object.assign({}, SWORD_BASE, M[k]);
    o.greet = Object.assign({}, BOW_BASE, OWN.greet);
    o.greetSword = Object.assign({}, SWORD_BASE, OWN.greetSword);
    o.lie = Object.assign({}, BOW_BASE, OWN.lie);
    o.lieSword = Object.assign({}, SWORD_BASE, OWN.lieSword);
    return o;
  }

  // ---------- the moving versions: pure functions of u (0..1) or t (seconds) ----------
  const P = (...o) => window.FigureKit.P(Object.assign({}, ...o.map((x) => x || {})));
  const mix = (a, b, w) => window.FigureKit.mix(a, b, w);
  const accel = (x) => { x = clamp(x, 0, 1); return x * x * (2 - x); };
  const DUR = { shoot: 2.8, shootHigh: 2.8, draw: 2.8, strike: 1.1, parry: 1.0, greet: 3.0, fall: 1.5 };
  const LOOSE_AT = 1.85 / 2.8;
  // the wield's steps (f.wield(u)): bow onto the back, buckler into the fist, sword out
  const W = { bow: [0.1, 0.26], buckler: [0.42, 0.5], sword: [0.44, 0.58] };
  function shootAnim(high) {
    return (u, seed, base) => {
      const s = clamp(u, 0, 1) * DUR.shoot, A = SSP().archer, b = base || BOW_BASE;
      const r = P(b), reach = P(b, OWN.reachArrow), nock = P(b, A.nock), draw = P(b, high ? A.drawHigh : A.drawLevel), loose = P(b, high ? A.looseHigh : A.looseLevel);
      let p = mix(r, reach, smooth(s / 0.35));
      p = mix(p, nock, smooth((s - 0.35) / 0.5));
      p = mix(p, draw, smooth((s - 1.05) / 0.55));
      p = mix(p, loose, smooth((s - 1.85) / 0.07));
      return mix(p, r, smooth((s - 2.1) / 0.7));
    };
  }
  const anim = {
    stand: (t, seed) => window.Motion.life(t, seed || 1, P(BOW_BASE), true),
    shoot: shootAnim(false),
    shootHigh: shootAnim(true),
    // bow over the head and onto the back, both hands to the belt (sword hilt, buckler), the sword out and up, into guard
    draw: (u, seed) => {
      u = clamp(u, 0, 1);
      const M = SSP().archerMelee;
      let p = mix(P(BOW_BASE), P(BOW_BASE, OWN.sling), smooth(u / 0.2));
      p = mix(p, P(BOW_BASE, OWN.grab), smooth((u - 0.24) / 0.2));
      p = mix(p, P(SWORD_BASE, OWN.drawn), smooth((u - 0.5) / 0.18));
      return mix(p, P(SWORD_BASE, M.ready), smooth((u - 0.7) / 0.3));
    },
    ready: (t, seed) => window.CHARACTERS.siegeSoldier.anim.archerMelee.ready(t, seed || 1, SWORD_BASE),
    strike: (u, seed) => window.CHARACTERS.siegeSoldier.anim.archerMelee.strike(u, seed || 1, SWORD_BASE),
    parry: (u, seed) => window.CHARACTERS.siegeSoldier.anim.archerMelee.parry(u, seed || 1, SWORD_BASE),
    // the tap moment: up, a wave or two overhead, down (sword: the sword raised instead)
    greet: (u, seed, base, sw) => {
      u = clamp(u, 0, 1);
      const b = sw ? SWORD_BASE : BOW_BASE, r = P(b), g = P(b, sw ? OWN.greetSword : OWN.greet);
      const p = mix(r, g, win(u, 0, 1, 0.24));
      const wv = Math.sin((u - 0.2) / 0.6 * TAU * 2) * win(u, 0.2, 0.8, 0.12);
      if (sw) { p.ao1 += 0.16 * wv; p.af1 -= 0.06 * Math.abs(wv); } else { p.ao0 += 0.16 * wv; p.af0 -= 0.06 * Math.abs(wv); }
      p.hz += 0.05 * wv; p.y += 0.012 * win(u, 0.15, 0.85, 0.15);
      return p;
    },
    fall: (k, seed, base, sw) => {
      const q = window.CHARACTERS.siegeSoldier.fall(k);
      return { pose: P(sw ? SWORD_BASE : BOW_BASE, sw ? OWN.lieSword : OWN.lie), pitch: q.pitch, lift: q.lift };
    },
  };

  // ---------- the figure ----------
  function make(ctx, B, kit, rig, o) {
    const SS = window.CHARACTERS.siegeSoldier;
    if (!SS) throw new Error('ranger needs characters/lionSpear.js loaded first');
    o = o || {};
    const name = RANGERS[o.name] ? o.name : 'Wat';
    o = Object.assign({}, RANGERS[name], o);
    const vi = ((o.v | 0) % 4 + 4) % 4, v = VARIANTS[vi];
    const look = { hair: o.hair !== undefined ? o.hair : v.hair, beard: o.beard || v.beard, beardC: o.beardC !== undefined ? o.beardC : v.beardC, feather: !!o.feather };
    const token = !!o.token, up = o.hood !== 'down';
    const i0 = rig.pieces.length;
    const f = SS.make(ctx, B, kit, rig, { side: 'bull', role: 'archer', v: vi, token });
    f.ranger_token = token;
    restyle(rig, f, i0, SS);
    const d = dims(f, token);
    if (up) hoodUp(rig, f, look, d, token);
    else { hair(rig, f, look, d, token); hoodDown(rig, f, look, d, token); if (o.cap) cap(rig, f, look, d, token); }
    cape(rig, f, d, up, token);
    beard(rig, f, look, d, token);
    badge(rig, f, d, token);
    arrows(rig, f, d, token);
    if (!token) bracer(rig, f, d);
    const SC = scabbard(rig, f, d, token);
    const blade = sword(rig, f, d, token);
    const buck = buckler(rig, f, d, token);
    f.range[1] = rig.pieces.length;
    f.name = name; f.ranger = Object.assign({ name, v: vi, hood: up ? 'up' : 'down' }, { cap: !!o.cap, feather: !!o.feather, token });

    // ---------- the props, placed after the soldier's own pose each frame ----------
    const BOW = f.bow, bowPos0 = BOW.node.position.clone(), swPos0 = blade.position.clone(), bkPos0 = buck.position.clone();
    const BRACE = -BOW.nock.position.z;
    // where the bow rides on his back (torso frame): the upper limb toward the left shoulder, the string against the
    // cape, the stave out behind
    const by = V(0.4, 0.92, 0.0).normalize(), bz = V(0, 0, 1), bx = V(0, 0, 0).crossVectors(by, bz);
    const BACK = new THREE.Matrix4().makeBasis(bx, by, bz).setPosition(0.0, d.tl * 0.52, -(d.shHalf * 1.3 + BRACE + 0.01));
    // the buckler at the back of the belt, a little to the left, its face out, its foot tipped out over the skirt
    const HANG = new THREE.Matrix4().makeRotationX(-PI / 2 - 0.26).setPosition(0.07, -0.06, -0.3);
    // on the ground beside him when he lies (root frame lying on his back: x across, y along him from the heels, z up)
    const lieM = (x, y, dx, dy, flatX, r) => {
      const wy = V(dx, dy, 0).normalize(), wx = V(), wz = V();
      if (flatX) { wx.set(0, 0, 1); wz.crossVectors(wx, wy); } else { wz.set(0, 0, 1); wx.crossVectors(wy, wz); }
      return { M: new THREE.Matrix4().makeBasis(wx, wy, wz), x, y, r };
    };
    const DROP_SWORD = lieM(-0.44, 0.5, -0.32, 1, true, 0.034), DROP_BOW = lieM(0.56, 0.8, 0.1, 1, true, 0.03);
    const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), pA = V(), pB = V(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), sc = V();
    const eu = new THREE.Euler();
    // the local transform (in node's parent frame) that puts node at world matrix Wm
    const localOf = (node, Wm, p, q) => { mA.copy(node.parent.matrixWorld).invert().multiply(Wm).decompose(p, q, sc); };
    const dropW = (D, lift, out) => out.copy(D.M).setPosition(D.x, D.y, -lift + D.r).premultiply(f.root.matrixWorld);
    let wu = 0;
    f.wield = (u) => { wu = clamp(u || 0, 0, 1); f.base = wu < 0.5 ? BOW_BASE : SWORD_BASE; };
    f.wielding = () => (wu < 0.5 ? 'bow' : 'sword');

    const pose0 = f.pose;
    f.pose = (p) => {
      pose0(p);
      // the jerkin's skirt turns with the body, so the belt stays lined up when he twists to shoot or cut
      f.skirt.rotation.y = p.twist;
      f.root.updateMatrixWorld(true);
      const e = clamp(-f.root.rotation.x / (PI / 2), 0, 1.1), dk = smooth((e - 0.45) / 0.5), lift = 0.34 * smooth((e - 0.6) / 0.4);
      // the scabbard swings down along his leg as he lies back, so it never digs into the ground
      SC.node.rotation.x = 0.92 * dk;
      SC.node.updateMatrixWorld(true);
      // the bow: in the left hand (the soldier's pose has aimed it), onto the back with the wield, beside him lying
      const kb = smooth((wu - W.bow[0]) / (W.bow[1] - W.bow[0]));
      BOW.node.position.copy(bowPos0);
      if (kb > 0 || dk > 0) {
        if (kb > 0) {
          localOf(BOW.node, mB.multiplyMatrices(f.torso.matrixWorld, BACK), pB, qB);
          BOW.node.position.lerp(pB, kb); BOW.node.quaternion.slerp(qB, kb);
        }
        if (dk > 0) {
          localOf(BOW.node, dropW(DROP_BOW, lift, mB), pB, qB);
          BOW.node.position.lerp(pB, dk); BOW.node.quaternion.slerp(qB, dk);
        }
        // off the hand, the string rests and the arrow is gone
        const rest = Math.max(kb, dk);
        BOW.nock.position.x *= 1 - rest; BOW.nock.position.y *= 1 - rest; BOW.nock.position.z = lerp(BOW.nock.position.z, -BRACE, rest);
        BOW.top.rotation.x *= 1 - rest; BOW.bot.rotation.x *= 1 - rest;
        if (rest > 0.2) BOW.arrow.scale.setScalar(1e-4);
      }
      // the sword: in the scabbard, drawn into the right hand with the wield, its wrist cocking with the elbow; beside
      // him when he lies with it drawn
      const ks = smooth((wu - W.sword[0]) / (W.sword[1] - W.sword[0]));
      blade.position.copy(swPos0);
      blade.quaternion.setFromEuler(eu.set(PI / 2 + clamp(1.4 - 0.65 * p.e1, 0.3, 1.4), 0, 0));
      if (ks < 1) {
        localOf(blade, mB.multiplyMatrices(SC.node.matrixWorld, SC.M), pB, qB);
        blade.position.lerp(pB, 1 - ks); blade.quaternion.slerp(qB, 1 - ks);
      }
      if (dk > 0 && ks > 0.5) {
        localOf(blade, dropW(DROP_SWORD, lift, mB), pB, qB);
        blade.position.lerp(pB, dk); blade.quaternion.slerp(qB, dk);
      }
      // the buckler: at the back of the belt, into the left fist with the wield
      const kk = smooth((wu - W.buckler[0]) / (W.buckler[1] - W.buckler[0]));
      buck.position.copy(bkPos0); buck.quaternion.identity();
      if (kk < 1) {
        localOf(buck, mB.multiplyMatrices(f.torso.matrixWorld, HANG), pB, qB);
        buck.position.lerp(pB, 1 - kk); buck.quaternion.slerp(qB, 1 - kk);
      }
    };
    // a Script state may carry the wield in its tag
    const set0 = f.set;
    f.set = (s) => { if (s && s.tag && s.tag.wield !== undefined) f.wield(s.tag.wield); set0(s); };

    // the walk and the run: with the bow, the soldier's (the bow arm keeps its carry; { run: 1 } runs); with the sword,
    // the soldier's fight on foot (sword and buckler kept in guard, the stance's feet giving way to the walk's)
    const gait0 = f.gait;
    f.gait = (ph, amt, base) => {
      if (wu < 0.5 || (base && base.run)) return gait0(ph, amt, base);
      const bb = Object.assign({}, f.base, base || {}), D = window.FigureKit.P();
      for (const k of ['lf0', 'lf1', 'k0', 'k1', 'lo0', 'lo1']) if (bb[k] !== undefined) bb[k] = lerp(bb[k], D[k], Math.min(1, amt * 1.5));
      const q = B.walkPose(f, ph, amt, bb), b = window.FigureKit.P(bb);
      const guard = b.af1 > 0.45 || b.af0 > 0.55, keep = (k, m) => { q[k] = b[k] + (q[k] - b[k]) * m; };
      keep('af1', guard ? 0.2 : 0.5); keep('e1', guard ? 0.3 : 0.6); keep('af0', guard ? 0.2 : 0.35); q.e0 = b.e0 + 0.05 * Math.sin(ph);
      return q;
    };
    f.wield(0);
    f.anim = {};
    for (const k in anim) f.anim[k] = (u, seed) => anim[k](u, seed === undefined ? f.seed : seed, f.base, wu >= 0.5);
    f.props = { bow: BOW, sword: blade, buckler: buck, scabbard: SC.node };
    // back at rest for the bake
    for (const n of [f.torso, f.head, f.skirt, SC.node].concat(f.legs, f.knees, f.arms, f.elbows, f.hands)) n.rotation.set(0, 0, 0);
    f.hips.position.y = f.hipY;
    f.root.updateMatrixWorld(true);
    return f;
  }

  // ---------- on the sheet only ----------
  function sheet(f) {
    const q = new URLSearchParams(location.search), yaw = parseFloat(q.get('yaw')), name = q.get('anim'), gait = q.get('gait');
    const over = {};
    for (const kv of (q.get('p') || '').split(',')) { const [k, v] = kv.split(':'); if (v !== undefined) over[k] = parseFloat(v); }
    if (q.get('wield') === '1') f.wield(1);
    if (q.get('wu') !== null) f.wield(+q.get('wu'));
    if (gait === 'run') { const g = f.gait; f.gait = (ph, amt, base) => g(ph, amt, Object.assign({ run: 1 }, base || {})); }
    const dur = DUR[name], eyes = f.eyes, sw = f.wielding() === 'sword';
    if (name === 'fall') f.eyes = { scale: { y: 1 } };
    const pose0 = f.pose;
    let lastT = 0;
    f.pose = (p) => {
      const t = performance.now() / 1000;
      if (name === 'fall') {
        const k = Math.min(1, (t % 3.4) / 1.5), r = f.anim.fall(k);
        p = Object.assign(r.pose, { pitch: r.pitch, lift: r.lift });
        eyes.scale.y = k >= 1 ? 0.1 : window.Motion.blink(t, 1.3);
      } else if (name === 'draw') {
        const u = Math.min(1, (t % (DUR.draw + 1.2)) / DUR.draw);
        f.wield(u); p = f.anim.draw(u);
      } else if (name === 'run' || name === 'walk') p = f.gait(t * (name === 'run' ? 2.6 : 1.2) / f.stride * TAU * (name === 'run' ? 0.5 : 1), 1, name === 'run' ? { run: 1 } : null);
      else if (dur) p = f.anim[name]((t % (dur + 0.6)) / dur);
      else if (name && f.anim[name]) p = f.anim[name](t);
      else if (name === undefined || name === null) { /* the sheet's own idle */ }
      lastT = t;
      pose0(Object.assign(p, over));
      if (!isNaN(yaw)) f.root.rotation.y = yaw;
    };
    void sw; void lastT;
    (window.__rangers = window.__rangers || []).push(f);
    return f;
  }

  window.CHARACTERS.ranger = {
    name: 'Green ranger',
    note: 'a forester for the Bulls: forest-green hood and cape, green tunic, leather jerkin, the white bull badge, longbow, sword and buckler',
    build(ctx, B, kit, rig) {
      const q = new URLSearchParams(location.search), o = { name: q.get('name') || 'Wat' };
      if (q.get('hood')) o.hood = q.get('hood');
      if (q.get('v') !== null) o.v = +q.get('v');
      if (q.get('cap') !== null) o.cap = q.get('cap') === '1';
      if (q.get('feather') !== null) o.feather = q.get('feather') === '1';
      if (q.get('token') === '1') o.token = true;
      const f = sheet(make(ctx, B, kit, rig, o));
      return f;
    },
    make, anim, DUR, LOOSE_AT, W, RANGERS, NAMES, COL: C, BOW_BASE, SWORD_BASE,
    get poses() { return posesOf(); },
  };
})();
