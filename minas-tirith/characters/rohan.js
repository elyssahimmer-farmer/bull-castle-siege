// rohan.js: the Riders of Rohan and their heroes at the Pelennor (DESIGN.md §6 rider, theoden, eomer, eowyn, merry;
// research.md §4 "The Riders of Rohan" and §15 "The heroes' looks"). One file, one key: CHARACTERS.rohan, with a `kind`.
//
// FROM THE BOOK (research §4, §15; quotations as the citing pages print them):
//   Riders: tall spears of ash, painted shields, long swords, "burnished shirts of mail" to the knee (TT III 2); flaxen
//     hair (Drout); the banner "white horse upon a field of green" (V 5).
//   Théoden: 71 years old (EoA); "His golden shield was uncovered, and lo! it shone like an image of the Sun" (V 5);
//     Herugrim (TT III 6); rides Snowmane (another file).
//   Éomer: "the white horsetail on his helm floating in his speed" (V 5).
//   Éowyn: "her long hair was like a river of gold" (TT III 6); she takes off her helm before the Witch-king (V 6);
//     shield and sword (V 6).
//   Merry: "a small helm, and a round shield, and other gear" (V 3, wording to check); the Barrow-blade, leaf-shaped, in a
//     black sheath set with "fiery stones" (FotR I 8). The book gives him NO mail, so he has none here.
// OURS (the book is silent; DESIGN §12): the white horse painted on the Riders' shields (the banner's device); the green
//   cloaks (Théoden's edged in gold, Éomer's darker); the helms' shape (a rounded cap with a bronze or gold crest ridge,
//   cheek guards, a neck guard, a nasal on the plain Riders and Dernhelm only); breeches and boots; green sleeves under
//   mail to the elbow; Théoden's white hair and long beard, his gold belt and gold-trimmed helm (TT III 6 not read); the
//   Riders' braids; how Éowyn's hair looks when the helm comes off (V 6 not found); Merry's leather jerkin over a green
//   tunic, the colours of his helm and shield (white horse on green), and his height (1.2 m: the family's note, dwarves ~1.4 m, men ~1.8 m); the plain gold of
//   Théoden's shield (no device named).
//
// Kinds (the sheet: character.html?char=rohan&kind=<kind>; default rider):
//   rider    a Rider. v 0..3: 0 flaxen, loose hair and a short beard; 1 pale gold, one braid behind, clean-shaven;
//            2 honey, two braids in front, a beard; 3 light flaxen, a full beard. token: true, about 330 triangles,
//            for the massed Riders (same pivots, poses, spear, shield and cloak, fewer facets; no sword).
//   theoden  Théoden King: white hair and a long white beard, a gold-trimmed helm (rim, crest, cheek guards), a gold
//            belt, a green cloak with a gold border, his golden shield, Herugrim with a gold hilt.
//   eomer    Éomer: a long white horse-tail crest that streams as he rides, a darker green cloak, a bronze-trimmed helm.
//   eowyn    Éowyn as Dernhelm: a Rider's mail, helm (with nasal) and shield, slighter. helmOff: true shows her golden
//            hair falling to her waist (the helm gone). f.gear({ helm: u }) with u 0..1 animates the helm lifting off and
//            falling to the ground beside her while the hair is released (anim.helmOff gives the pose; anim.helmAt(u) u).
//   merry    Meriadoc: a hobbit about 1.2 m, curly brown hair under a small helm, bare hairy feet, a leather jerkin over
//            a green tunic, a small round shield with the white horse, the leaf-shaped Barrow-blade in a black sheath
//            with red stones. No spear, no cloak, no mail.
//
//   const f = CHARACTERS.rohan.make(ctx, B, kit, rig, { kind, v, token, helmOff })   (all at the origin, then one bake)
//   f.gear({ spear: true|false, sword: 'hip'|'hand', helm: 0..1|'gone', wind: 0..1 })   any time, before f.set
//   f.t = the scene's cycle time before f.set (the cloak and the crest flutter on it; default performance.now)
//   f.pose / f.set / f.gait as every Blocky figure. f.set also takes s.roll (Théoden's slide from the saddle).
//   Props follow the arm angles: the spear stands upright in the right hand while the forearm is low or the arm is right
//   up, and couches under the arm, pointing forward and a little left (over the horse's neck), as the forearm comes
//   level with the upper arm down (e1 - af1 > 1.3). Seated, it slides up through the hand so its butt clears the horse.
//   Seated (lf0 and lf1 > 0.6): the knees hug the horse, the mail's split skirt rides on the thighs, the scabbard swings
//   back, the cloak drapes back over the horse's rump. The pose's wk (walk amount; the ride anims set it by gait)
//   streams the cloak and Éomer's crest.
//
// Riding: CHARACTERS.rohan.ride(kind) → { saddleTop: 1.35, hipY, hipAboveOrigin, rootY }. With a ride pose the feet hang
//   hipAboveOrigin below the hip pivot: put the rider's root at y = rootY in the horse's frame (0.95 for a 1.8 m man),
//   at the saddle seat's centre (the knights' numbers: add rider.root to h.seat at (0, rootY - 1.35, 0)).
//
// Anims (CHARACTERS.rohan.anim, pure functions; f.anim.<name>(...) the same with this figure's base):
//   ride(ph, gait, base)   gait 'walk' | 'trot' | 'gallop', ph = the horse's stride phase (radians): the seat's
//                          follow-through, the lean, the head and the rein hand. Spear upright.
//   charge(ph)             galloping with the spear couched, leaning in.
//   strike(u, base)        u 0..1 over DUR.strike (1.4 s): one sword stroke landing on a shield in front at chest
//                          height (mounted: base = poses.ride). Needs f.gear({ sword: 'hand' }).
//   cheer(t, base)         singing / cheering: head up, the spear (or sword) raised high, swaying with the song.
//   tap(u, base)           the tap moment, u 0..1 over DUR.tap (2.6 s): the spear raised high and lowered again.
//   fall(s, base)          s seconds after he starts: the toy-soldier topple onto his back, a small settle, still.
//                          Returns { pose, pitch, lift, eyes } (pitch and lift on the Script state; eyes: f.eyes.scale.y).
//   saddleFall(s, seat)    Théoden: s seconds (still from DUR.saddleFall 3.4 s). Slides gently off Snowmane's left side,
//                          finds his feet, sinks back onto his back and lies still, eyes closed, helm on. Returns
//                          { pose, x, y, z, pitch, yaw, roll, eyes } in the HORSE's ground frame (horse at the origin
//                          facing +z; seat = { y: 1.35, z: 0.10 } its saddle seat). Reparent him from h.seat to the
//                          horse's root (or the same place in the world) at s = 0; he ends lying 0.8 m off its left side.
//   guard(t, base)         Éowyn standing before the fallen king: shield up before her, sword raised. (sword: 'hand')
//   helmOff(u, base)       Éowyn, u 0..1 over DUR.helmOff (2.6 s): she lifts her head as the helm falls; drive the
//                          helm with f.gear({ helm: anim.helmAt(u) }).
//   stab(u, base)          Merry, u 0..1 over DUR.stab (1.6 s): a low lunge from behind, the blade driving up into a
//                          cloak at knee height in front of him. (sword: 'hand')
//   Merry runs with Script.walk(points, ~2.4 m/s, f, { base: () => ({ run: 1 }) }).
// Poses (CHARACTERS.rohan.poses): stand, ride, rideTrot, rideGallop, charge, rideStrikeUp, rideStrikeDown, strikeUp,
//   strikeDown, cheer, rideCheer, tap, guard, lie, merryStand, merryStab, merryCheer, merryRide.
//
// On the sheet: &kind= &v= &token=1 &helmOff=1 &horse=1 (a stand-in horse back under ride poses, for checking only)
//   &anim=ride|trot|walkRide|charge|strike|rideStrike|cheer|tap|fall|guard|helmOff|stab|run|merryCheer  (looping)
//   &yaw=1.57 turns a posed figure, &p=af1:1.2,e1:0.4 tries angles.
window.CHARACTERS = window.CHARACTERS || {};
(function () {
  'use strict';
  if (window.CHARACTERS.rohan) return;
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const Q = new URLSearchParams(location.search);

  // ---------- colours (DESIGN §1: Rohan green #3e7a3a, white #f2efe6, gold #d9a92c) ----------
  const COL = {
    green: 0x3e7a3a, greenDk: 0x2f6431, white: 0xf2efe6, gold: 0xd9a92c, bronze: 0xb88a3e,
    mail: 0x9ba3aa, mailDk: 0x7c848b, steel: 0xc9d0d6, steelShade: 0x8d969e, hi: 0xf3f6f8,
    leather: 0x7a5638, sleeve: 0x3f7a3b, boot: 0x5a3e28, trews: 0x8a7552, belt: 0x5e4029, ash: 0xd2b789, grip: 0x5a3a24, scab: 0x4a3326,
    shieldBack: 0x9a7650, rim: 0x6b4a2e, eye: 0x2b1d16,
    // Merry
    tunic: 0x4a8a40, jerkin: 0x9a7448, breeches: 0x8a6a44, curls: 0x6e4428, sheath: 0x2c2624, gem: 0xd8432e,
  };
  // the Riders' faces
  const VARIANTS = [
    { hair: 0xe8c878, style: 'loose', beard: 'block', beardC: 0xd8b466, skin: 0xf2c9a8, cloak: COL.green },
    { hair: 0xf0d68e, style: 'braid', beard: 'none', beardC: 0xe0c27a, skin: 0xf5d2b2, cloak: COL.green },
    { hair: 0xd4a855, style: 'braids', beard: 'block', beardC: 0xc0954a, skin: 0xe9bf9a, cloak: 0x467f3c },
    { hair: 0xe2c98a, style: 'loose', beard: 'full', beardC: 0xd2b676, skin: 0xf0c4a0, cloak: 0x3a7336 },
  ];
  const KINDS = {
    rider: { spec: { height: 1.8, heads: 2.9, shoulder: 1.12, waist: 0.72, skirt: 0.56, hem: 1.28 },
      helm: 'rider', trim: COL.bronze, nasal: true, shieldRim: COL.rim, sword: 'long', spear: true,
      name: 'Rider of Rohan', note: 'burnished mail to the knee, a green cloak, a white horse on a green shield, an ash spear, flaxen hair' },
    theoden: { spec: { height: 1.8, heads: 2.9, shoulder: 1.14, waist: 0.76, skirt: 0.56, hem: 1.28 },
      face: { hair: 0xf1ece2, style: 'king', beard: 'long', beardC: 0xf4f0e8, skin: 0xefc6a6, cloak: COL.green },
      helm: 'king', trim: COL.gold, nasal: false, shieldRim: 0xb8892e, shieldField: 0xe6b83c, belt: COL.gold, cloakEdge: COL.gold, sword: 'herugrim', spear: true,
      name: 'Théoden King', note: 'an old king (71): white hair and beard, a gold-trimmed helm, mail, his golden shield, a green cloak edged in gold, Herugrim' },
    eomer: { spec: { height: 1.86, heads: 2.95, shoulder: 1.18, waist: 0.72, skirt: 0.56, hem: 1.28 },
      face: { hair: 0xe2c784, style: 'short', beard: 'block', beardC: 0xcfb06a, skin: 0xf0c6a2, cloak: COL.greenDk },
      helm: 'tail', trim: COL.bronze, nasal: false, shieldRim: COL.bronze, sword: 'long', spear: true,
      name: 'Éomer', note: 'a long white horse-tail crest on his helm, mail, a dark green cloak, spear and sword' },
    eowyn: { spec: { height: 1.72, heads: 2.95, shoulder: 1.0, waist: 0.7, skirt: 0.56, hem: 1.3 },
      face: { hair: 0xe2b03e, style: 'eowyn', beard: 'none', skin: 0xf6d4b8, cloak: COL.green },
      helm: 'rider', trim: COL.bronze, nasal: true, shieldRim: COL.rim, sword: 'long', spear: true,
      name: 'Éowyn (Dernhelm)', note: "a Rider's mail, helm and shield; her long golden hair when the helm comes off" },
    merry: { spec: { height: 1.2, heads: 2.55, shoulder: 1.1, waist: 0.8, skirt: 0.62, hem: 1.3 },
      face: { hair: COL.curls, style: 'curls', beard: 'none', skin: 0xf2c6a2, cloak: null },
      helm: 'small', trim: COL.bronze, nasal: false, shieldRim: COL.bronze, sword: 'leaf', spear: false,
      name: 'Meriadoc Brandybuck', note: 'a hobbit: a small helm and round shield, a leather jerkin over green, bare hairy feet, the Barrow-blade in its black sheath' },
  };

  // the figure's measurements (kept in step with Blocky.make)
  function dims(S) {
    const H = S.height, headH = H / S.heads, R = headH / 2, hipY = H * S.hip, shY = H - headH * 0.92, tl = shY - hipY;
    const shHalf = S.shoulder * headH / 2, waistR = shHalf * S.waist, hemR = waistR * S.hem, chestR = shHalf * 0.92, armR = Math.max(0.035, shHalf * 0.24);
    return { H, R, hipY, shY, tl, shHalf, waistR, hemR, chestR, armR, ua: tl * 0.5, fa: tl * 0.45, hs: R * 0.55, headY: shY + R * 0.92, sk: S.skirt, th: hipY * 0.5 };
  }
  const SPEC0 = { hip: 0.3 };
  // riding: long stirrups, the thighs well down and splayed round the horse, the shins hanging nearly straight
  const RIDE_LF = 0.78, RIDE_K = 0.6, RIDE_LO = 0.5, SEAT = 0.06;
  function rideOf(kind) {
    const d = dims(Object.assign({}, SPEC0, KINDS[kind] ? KINDS[kind].spec : KINDS.rider.spec));
    const hipAboveOrigin = d.th * Math.cos(RIDE_LF) + d.th * Math.cos(RIDE_LF - RIDE_K);
    return { saddleTop: 1.35, hipY: 1.35 + SEAT, hipAboveOrigin, rootY: 1.35 + SEAT - hipAboveOrigin };
  }

  // ---------- the white horse running free (the banner, VI 4), facing dexter (the viewer's left) ----------
  // (head down at the muzzle, an ear up, one foreleg reaching and one tucked, the hind legs flung back, the tail streaming)
  const HORSE = [[-0.96, 0.44], [-0.86, 0.4], [-0.66, 0.46], [-0.56, 0.38], [-0.52, 0.2], [-0.56, 0.06],
    [-0.7, -0.02], [-0.92, -0.1], [-1.0, -0.18], [-0.96, -0.25], [-0.84, -0.18], [-0.64, -0.12], [-0.52, -0.15],
    [-0.58, -0.32], [-0.52, -0.42], [-0.45, -0.38], [-0.4, -0.24], [-0.34, -0.14],
    [0.22, -0.12], [0.3, -0.2], [0.24, -0.36], [0.32, -0.42], [0.38, -0.3], [0.44, -0.18], [0.6, -0.3], [0.88, -0.4], [0.98, -0.4], [0.96, -0.31], [0.66, -0.19], [0.52, -0.03],
    [0.58, 0.1], [0.62, 0.22], [0.86, 0.33], [0.98, 0.29], [0.95, 0.42], [0.7, 0.37], [0.54, 0.3],
    [0.2, 0.26], [-0.18, 0.24], [-0.3, 0.32], [-0.42, 0.54], [-0.48, 0.72], [-0.47, 0.9], [-0.56, 0.8], [-0.72, 0.7], [-0.92, 0.52]];
  const HORSE_T = [[-0.96, 0.44], [-0.56, 0.38], [-0.56, 0.06], [-1.0, -0.2], [-0.52, -0.15], [-0.52, -0.42], [-0.34, -0.14],
    [0.34, -0.16], [0.98, -0.4], [0.52, -0.03], [0.62, 0.22], [0.97, 0.35], [0.54, 0.3], [-0.3, 0.32], [-0.48, 0.86], [-0.72, 0.7]];

  // ---------- 2D helpers (as the castle siege's shields) ----------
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
  const basis = (sx, sy, sz, pos) => new THREE.Matrix4().makeBasis(V(...sx), V(...sy), V(...sz)).setPosition(pos[0], pos[1], pos[2]);
  const geoOf = (pos) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; };

  // A round shield, painted green with the white horse, in shield space (x across, y up, +z out of the face), placed by
  // M in its node's frame. The face is a little smaller than the back, so the rim is a bevel that catches the light.
  function roundShield(rig, node, M, o) {
    const n = o.segs, r = o.r, B = o.token ? 0 : r * 0.1, T = o.token ? 0.012 : 0.018;
    const back = [], face = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + PI / 2;
      back.push([Math.cos(a) * r, Math.sin(a) * r]); face.push([Math.cos(a) * (r - B), Math.sin(a) * (r - B)]);
    }
    const groups = new Map(), put = (col, pts) => { if (!groups.has(col)) groups.set(col, []); groups.get(col).push(...pts.flat()); };
    const fan = (poly, z, col, flip) => {
      for (let i = 1; i + 1 < poly.length; i++) {
        const a = [...poly[0], z], b = [...poly[i], z], c = [...poly[i + 1], z];
        put(col, flip ? [a, c, b] : [a, b, c]);
      }
    };
    fan(face, T, o.field || COL.green, false);
    fan(back, -T, COL.shieldBack, true);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, f0 = face[i], f1 = face[j], b0 = back[i], b1 = back[j];
      if (o.token) { put(o.rim, [[...b0, T], [...b0, -T], [...b1, -T]]); put(o.rim, [[...b0, T], [...b1, -T], [...b1, T]]); continue; }
      put(o.rim, [[...f0, T], [...b0, -T], [...b1, -T]]); put(o.rim, [[...f0, T], [...b1, -T], [...f1, T]]);
    }
    // the horse, cut to the face and lying just off it (Théoden's golden shield is plain gold)
    if (o.plain) { for (const [col, arr] of groups) rig.geo(node, geoOf(arr).applyMatrix4(M), col); return; }
    const s = r * 0.8, src = o.token ? HORSE_T : HORSE;
    const P = ccw(src.map(([x, y]) => [x * s, (y - 0.24) * s]));
    const tris = THREE.ShapeUtils.triangulateShape(P.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const [a, b, c] of tris) {
      const pc = clip(ccw([P[a], P[b], P[c]]), face);
      if (pc.length >= 3) fan(pc, T + 0.004, COL.white, false);
    }
    for (const [col, arr] of groups) rig.geo(node, geoOf(arr).applyMatrix4(M), col);
  }

  // the cloak: a curved panel hanging from the shoulders round the back, two-sided, on two pivots so it can stream and
  // drape. Built in the torso's frame (torso-local y up from the hips, z forward).
  function cloak(rig, f, d, col, edge, token) {
    const { tl, hipY, shHalf, chestR } = d;
    const rows = [
      { y: tl + 0.075, hw: shHalf * 1.0, zc: -chestR * 0.84, ze: -chestR * 0.04 },
      { y: tl - 0.15 * d.H / 1.8, hw: shHalf * 0.95, zc: -chestR * 1.22, ze: -chestR * 0.62 },
      { y: 0.04, hw: shHalf * 1.04, zc: -chestR * 1.16, ze: -chestR * 0.6 },
      { y: -hipY * 0.72, hw: shHalf * 1.16, zc: -chestR * 1.3, ze: -chestR * 0.7 },
    ];
    if (edge) {
      // a band of gold at the hem: one more row just above it
      const a = rows[2], b = rows[3], k = 0.8;
      rows.splice(3, 0, { y: lerp(a.y, b.y, k), hw: lerp(a.hw, b.hw, k), zc: lerp(a.zc, b.zc, k), ze: lerp(a.ze, b.ze, k), band: true });
    }
    const cs = token ? [-1, 0, 1] : [-1, -0.36, 0.36, 1];
    const pt = (row, c) => [c * row.hw, row.y, row.zc + (row.ze - row.zc) * c * c];
    const cTop = rig.node(f.torso, 0, rows[1].y, rows[1].zc), cLow = rig.node(cTop, 0, rows[2].y - rows[1].y, rows[2].zc - rows[1].zc);
    const y1 = rows[1].y, y2 = rows[2].y, hipW = f.hips.position.y;
    const skin = (x, y) => { const yl = y - hipW; return [[yl > y1 - 0.01 ? f.torso : yl > y2 - 0.01 ? cTop : cLow, 1]]; };
    const inner = new THREE.Color(col).multiplyScalar(0.78).getHex();
    const outs = new Map(), push = (c, arr) => { if (!outs.has(c)) outs.set(c, []); outs.get(c).push(...arr); };
    for (let i = 0; i < rows.length - 1; i++) {
      const c0 = rows[i + 1].band ? col : rows[i].band ? edge : col;
      for (let j = 0; j < cs.length - 1; j++) {
        const a = pt(rows[i], cs[j]), b = pt(rows[i], cs[j + 1]), c = pt(rows[i + 1], cs[j + 1]), e = pt(rows[i + 1], cs[j]);
        // outside faces backward (-z): wind so the normal points out
        push(c0, [...a, ...b, ...c, ...a, ...c, ...e]);
        push(rows[i].band ? new THREE.Color(edge).multiplyScalar(0.8).getHex() : inner, [...a, ...c, ...b, ...a, ...e, ...c]);
      }
    }
    for (const [c, arr] of outs) rig.geo(f.torso, geoOf(arr), c, skin);
    return { cTop, cLow, rows };
  }

  // ---------- the helm (on its own pivot, so Éowyn's can come off) ----------
  function helm(rig, head, R, K, token, tag) {
    const node = rig.node(head, 0, 0, 0);
    const segs = token ? 5 : 7, tilt = [-0.12, 0, 0], trim = K.trim, style = K.helm;
    if (style === 'small') {
      rig.lathe(node, [[0.0001, R * 1.34], [R * 0.84, R * 1.16], [R * 1.1, R * 0.74], [R * 1.13, R * 0.42]], 6, COL.steel, { r: tilt }); tag();
      rig.lathe(node, [[R * 1.17, R * 0.54], [R * 1.18, R * 0.38]], 6, trim, { r: tilt });
      rig.ball(node, rig.sphere(4, 2), trim, R * 0.12, 0, R * 1.37, -R * 0.04);
      return { node };
    }
    if (token) {
      rig.lathe(node, [[0.0001, R * 1.62], [R * 0.95, R * 1.2], [R * 1.17, R * 0.38]], segs, COL.steel, { r: tilt }); tag();
      rig.lathe(node, [[R * 1.2, R * 0.48], [R * 1.21, R * 0.3]], segs, trim, { r: tilt });
      return { node };
    }
    rig.lathe(node, [[0.0001, R * 1.6], [R * 0.82, R * 1.36], [R * 1.1, R * 0.9], [R * 1.17, R * 0.38]], segs, COL.steel, { r: tilt }); tag();
    rig.lathe(node, [[R * 1.2, R * 0.5], [R * 1.21, R * 0.3]], segs, trim, { r: tilt });
    // the neck guard behind, flaring a little over the hair
    rig.lathe(node, [[R * 1.16, R * 0.4], [R * 1.27, -R * 0.36]], segs, COL.steel, { r: tilt, phi0: PI * 0.62, phiLen: PI * 0.76 }); tag();
    // cheek guards hanging from the rim (gold-faced for the king)
    for (const s of [-1, 1]) { rig.box(node, style === 'king' ? trim : COL.steel, R * 0.12, R * 0.68, R * 0.52, s * R * 0.93, -R * 0.06, R * 0.3, [0.1, -s * 0.28, -s * 0.1]); if (style !== 'king') tag(); }
    if (K.nasal) { rig.box(node, COL.steelShade, R * 0.15, R * 0.56, R * 0.1, 0, R * 0.12, R * 1.08, [0.2, 0, 0]); tag(); }
    // the crest: a ridge from brow to nape (gold for the king), or Éomer's holder and horse-tail
    // (riding just outside the dome's profile, so it stands up as a comb)
    const ridge = [V(0, R * 0.92, -R * 1.2), V(0, R * 1.47, -R * 0.88), V(0, R * 1.76, 0), V(0, R * 1.47, R * 0.88), V(0, R * 0.92, R * 1.2)];
    const rg = window.Blocky.sweep(ridge, [0.08, 0.17, 0.19, 0.17, 0.08].map((k) => k * R), 4, PI / 4);
    rg.scale(0.42, 1, 1); rg.rotateX(tilt[0]);
    rig.geo(node, rg, trim);
    let plume = null;
    if (style === 'tail') {
      plume = rig.node(node, 0, R * 1.55, -R * 0.25);
      const sp = [V(0, 0.05 * R, 0.1 * R), V(0, 0.15 * R, -0.42 * R), V(0, -0.45 * R, -0.95 * R), V(0, -1.55 * R, -1.24 * R), V(0, -2.65 * R, -1.34 * R)];
      const g = window.Blocky.sweep(sp, [0.13, 0.22, 0.24, 0.2, 0.06].map((k) => k * R), 5, 0);
      g.scale(0.8, 1, 1);
      rig.geo(plume, g, COL.white);
      // the socket it springs from
      rig.box(node, trim, R * 0.18, R * 0.22, R * 0.3, 0, R * 1.62, -R * 0.15, [-0.3, 0, 0]);
    }
    return { node, plume };
  }

  // ---------- hair and beards ----------
  // long hair from under the helm down the back, lying over the cloak: its top follows the head, its foot the cloak
  function backHair(rig, f, d, col, o) {
    const { R, hipY, headY } = d, head = f.head, torso = f.torso;
    const top = V(0, headY - hipY - R * 0.1, -R * 0.78), bot = V(0, o.y, o.z);
    const g = rig.limbGeo(top, bot, R * o.w, R * o.w * 0.45, 6, false, 0.48);
    const low = o.low || torso;
    const skin = (x, y) => { const w = smooth((y - (headY - R * 1.2)) / (R * 0.9)); return [[head, w], [low, 1 - w]]; };
    rig.geo(torso, g, col, skin);
    return { top, bot };
  }
  function braid(rig, f, d, col, a, b, low, bands) {
    const { R, headY } = d;
    const skin = (x, y) => { const w = smooth((y - (headY - R * 1.25)) / (R * 0.8)); return [[f.head, w], [low, 1 - w]]; };
    rig.geo(f.torso, rig.limbGeo(a, b, R * 0.13, R * 0.1, 4, true), col, skin);
    for (const k of [0.55, 0.92]) {
      const p = a.clone().lerp(b, k);
      rig.geo(f.torso, rig.limbGeo(p.clone().add(V(0, 0.016, 0)), p.clone().add(V(0, -0.016, 0)), R * 0.15, R * 0.15, 4, true), bands, skin);
    }
  }

  // ---------- the props ----------
  // the spear: tall ash, held a third of the way up, a leaf-shaped steel head (frame: +y along the shaft)
  function spear(rig, f, d, token, tag) {
    const node = rig.node(f.hands[1], 0, -d.hs * 0.1, 0);
    rig.limb(node, V(0, -0.88, 0), V(0, 1.66, 0), 0.024, 0.02, COL.ash, token ? 3 : 5, true);
    rig.lock(node, V(0, 1.6, 0), V(0, 1.98, 0), 0.046, COL.steel, 0, 0.45, token ? 3 : 4); tag();
    return node;
  }
  // a sword (grip at the origin, blade along +y, flats facing ±x): the long sword, Herugrim (gold hilt), Merry's leaf blade
  const SWORDS = { long: { L: 0.84, w: 0.04, guard: 0.22, hilt: 0x7d868e }, herugrim: { L: 0.88, w: 0.042, guard: 0.24, hilt: COL.gold },
    leaf: { L: 0.42, w: 0.03, guard: 0.12, hilt: 0x9a8a5a } };
  function swordGeo(rig, node, kind, tag) {
    const S = SWORDS[kind], g = 0.065;
    const flat = (a, b, ra, rb) => { rig.geo(node, rig.limbGeo(a, b, ra, rb, 4, true, 0.4).rotateY(PI / 2), 0xdfe5ea); tag(); };
    if (kind === 'leaf') {
      // leaf-shaped: narrow at the guard, swelling two-thirds up, then to the point
      flat(V(0, g, 0), V(0, g + S.L * 0.62, 0), S.w * 0.75, S.w * 1.3);
      flat(V(0, g + S.L * 0.62, 0), V(0, g + S.L, 0), S.w * 1.3, 0.001);
    } else {
      flat(V(0, g, 0), V(0, g + S.L - 0.11, 0), S.w, S.w * 0.8);
      flat(V(0, g + S.L - 0.11, 0), V(0, g + S.L, 0), S.w * 0.8, 0.001);
    }
    rig.box(node, S.hilt, 0.04, 0.032, S.guard, 0, g, 0); tag();
    rig.limb(node, V(0, -0.075, 0), V(0, g - 0.016, 0), 0.019, 0.019, COL.grip, 4, true);
    rig.ball(node, rig.sphere(4, 2), S.hilt, 0.034, 0, -0.09, 0); tag();
  }

  // ---------- poses ----------
  const O = (...a) => Object.assign({}, ...a);
  const STAND = { af0: 0.3, e0: 1.45, at0: 0.62, ao0: 0.16, af1: 0.45, e1: 0.95, ao1: 0.1, hx: 0.03, lo0: 0.06, lo1: 0.06 };
  const RIDE = { lf0: RIDE_LF, lf1: RIDE_LF, k0: RIDE_K, k1: RIDE_K, lo0: RIDE_LO, lo1: RIDE_LO, lean: 0.02, hx: 0.02, af0: 0.5, e0: 1.05, ao0: 0.24, at0: 0.3 };
  const SPEAR_UP = { af1: 0.45, e1: 0.95, ao1: 0.1, at1: 0 };
  const COUCH = { af1: 0.12, e1: 1.5, ao1: 0.32, at1: -0.15, twist: -0.12 };
  const CHEER = { af1: 2.55, e1: 0.25, ao1: 0.62, at1: 0, af0: 0.7, e0: 1.3, at0: 0.55, hx: -0.34, lean: -0.05 };
  const SWING_UP = { af1: 2.2, e1: 1.05, ao1: 0.8, at1: 0.2, twist: 0.3, hy: -0.14, hz: 0.06, lean: -0.03 };
  const SWING_DOWN = { af1: 0.95, e1: 0.15, ao1: 0.05, twist: -0.3, hy: -0.08, lean: 0.08 };
  const LIE = { af0: 0.3, e0: 1.55, at0: 1.35, ao0: 0.1, af1: 0.1, ao1: 0.3, e1: 0.15, at1: 0, lean: -0.04, hx: 0.1, hy: 0, twist: 0,
    lf0: -0.1, lf1: -0.1, k0: 0, k1: 0, lo0: 0.1, lo1: 0.1 };
  const LIE_PITCH = -(PI / 2 - 0.04);
  const STANCE = { lf0: 0.3, k0: 0.24, lf1: -0.22, k1: 0.12, lo0: 0.08, lo1: 0.08 };
  // Éowyn before the king: the shield square in front, the sword up over its right edge
  const GUARD = O(STANCE, { twist: -0.22, lean: 0.06, af0: 0.62, e0: 1.45, at0: 1.05, ao0: 0.2, af1: 0.7, e1: 1.25, ao1: 0.4, at1: -0.15, hx: -0.06, hy: 0.12 });
  const RAISE = O(STANCE, { twist: -0.42, lean: -0.02, af0: 0.62, e0: 1.45, at0: 1.05, ao0: 0.2, af1: 2.4, e1: 0.9, ao1: 0.3, at1: 0.2, hx: -0.12, hy: 0.22 });
  const CUT = O(STANCE, { lf0: 0.42, k0: 0.4, twist: 0.2, lean: 0.22, af0: 0.55, e0: 1.45, at0: 1.05, ao0: 0.2, af1: 1.3, e1: 0.15, ao1: 0.05, at1: 0.2, hx: 0.04, hy: -0.1 });
  // Merry
  const MSTAND = { af0: 0.3, e0: 1.45, at0: 0.62, ao0: 0.18, af1: 0.08, e1: 0.3, ao1: 0.16, hx: -0.02, lo0: 0.07, lo1: 0.07 };
  const MSTAB = { lf0: 0.75, k0: 1.0, lf1: -0.55, k1: 0.25, lo0: 0.1, lo1: 0.1, lean: 0.38, twist: -0.25, af0: 0.4, e0: 1.4, at0: 0.7, ao0: 0.35,
    af1: 1.25, e1: 0.05, ao1: 0.1, at1: 0, hx: -0.3, hy: 0.15 };
  const MDRAW = { lf0: 0.45, k0: 0.7, lf1: -0.3, k1: 0.35, lo0: 0.1, lo1: 0.1, lean: 0.25, twist: 0.25, af0: 0.4, e0: 1.4, at0: 0.7, ao0: 0.35,
    af1: 0.2, e1: 1.6, ao1: 0.25, at1: 0, hx: -0.15, hy: -0.1 };
  const MCHEER = { af1: 2.6, e1: 0.25, ao1: 0.6, af0: 0.8, e0: 1.2, at0: 0.6, ao0: 0.3, hx: -0.36, lean: -0.06 };
  const MRIDE = { lf0: 1.3, lf1: 1.3, k0: 0.9, k1: 0.9, lo0: 0.62, lo1: 0.62, lean: 0.05, hx: 0.0, af0: 0.55, e0: 1.2, at0: 0.4, ao0: 0.2, af1: 0.45, e1: 1.2, ao1: 0.2 };

  const poses = {
    stand: O(STAND),
    ride: O(RIDE, SPEAR_UP),
    rideTrot: O(RIDE, SPEAR_UP, { lean: 0.06, wk: 0.5 }),
    rideGallop: O(RIDE, SPEAR_UP, { lean: 0.14, hx: -0.06, af0: 0.62, wk: 1 }),
    charge: O(RIDE, COUCH, { lean: 0.16, hx: -0.08, af0: 0.62, wk: 1 }),
    rideStrikeUp: O(RIDE, SWING_UP), rideStrikeDown: O(RIDE, SWING_DOWN),
    strikeUp: O(STAND, RAISE), strikeDown: O(STAND, CUT),
    cheer: O(STAND, CHEER), rideCheer: O(RIDE, CHEER),
    tap: O(STAND, CHEER, { hx: -0.2 }),
    guard: O(GUARD),
    lie: O(LIE, { pitch: LIE_PITCH, lift: 0.25 }),
    merryStand: O(MSTAND), merryStab: O(MSTAB), merryCheer: O(MSTAND, MCHEER), merryRide: O(MRIDE),
  };

  // the run (Merry; anyone with base { run: 1 }): longer strides with a moment off the ground, the arms keeping hold
  function runPose(f, ph, amt, base) {
    const p = window.FigureKit.P(Object.assign({}, f.base, base || {})), b = Object.assign({}, p);
    const q = ph * 0.62, s = Math.sin(q), A = 0.62 * amt;
    const leg = (u) => [A * Math.sin(u), amt * (0.2 + 1.25 * Math.max(0, Math.cos(u)) + 0.15 * Math.max(0, -Math.cos(u)))];
    const [l0, k0] = leg(q), [l1, k1] = leg(q + PI);
    p.lf0 = l0; p.k0 = k0; p.lf1 = l1; p.k1 = k1;
    p.y = 0.04 * amt * (0.5 - 0.5 * Math.cos(2 * q)) * f.H / 1.8;
    p.lean = b.lean + 0.2 * amt; p.twist = b.twist + 0.12 * s * amt; p.roll = b.roll + 0.03 * Math.cos(q) * amt;
    p.hx = b.hx - 0.16 * amt + 0.05 * Math.sin(2 * q + 0.6) * amt;
    p.af1 = b.af1 + 0.45 * s * amt; p.e1 = lerp(b.e1, 1.2, amt); p.af0 = b.af0 - 0.2 * s * amt;
    p.wk = amt;
    return p;
  }

  // ---------- the figure ----------
  function make(ctx, B, kit, rig, o) {
    o = o || {};
    const kind = KINDS[o.kind] ? o.kind : 'rider', K = KINDS[kind], token = !!o.token && kind === 'rider';
    const face = K.face || VARIANTS[((o.v | 0) % VARIANTS.length + VARIANTS.length) % VARIANTS.length];
    const hobbit = kind === 'merry';
    const mailC = COL.mail;
    const spec = Object.assign({ preset: 'man', hair: 'none', beard: 'none', hat: 'none', mantle: false, staff: 'none', seg: token ? 0.42 : 0.5, bare: hobbit,
      col: { skin: face.skin, robe: hobbit ? COL.tunic : mailC, top: hobbit ? COL.jerkin : mailC, sleeve: hobbit ? COL.tunic : mailC, pants: hobbit ? COL.breeches : COL.trews,
        sandal: COL.boot, belt: K.belt || COL.belt, eye: COL.eye } }, K.spec);
    const metal = new Set();
    let f;
    if (token) {
      // the token borrows the kit figure's pivots, pose and walk, but none of its pieces
      f = B.make(kit, kit.makeRig(), spec);
      rig.root.add(f.root);
      f.seed = rig.figures.length * 2.3 + 0.7;
      rig.figures.push(f);
      f.rig = rig;
      f.range = [rig.pieces.length, 0];
    } else f = B.make(kit, rig, spec);
    const d = dims(Object.assign({}, SPEC0, spec));
    const { R, hipY, tl, shHalf, waistR, hemR, chestR, armR, ua, fa, hs, headY, sk } = d;
    const root = f.root, hips = f.hips, torso = f.torso, head = f.head, skirtN = f.skirt;
    // Blocky.make leaves its pivots in the still pose: put them back to rest, so what's added (and the bake) is at rest
    const kitNodes = [torso, head, skirtN].concat(f.arms, f.elbows, f.legs, f.knees, f.hands);
    const rest = () => { kitNodes.forEach((n) => n.rotation.set(0, 0, 0)); hips.position.y = hipY; root.updateMatrixWorld(true); };
    rest();
    const tag = () => { metal.add(rig.pieces[rig.pieces.length - 1]); };
    const hc = V(0, headY, 0.01);

    if (!token) {
      // ---- the kit's pieces: boots on the shins (bare legs for the hobbit), leather bracers below the mail sleeves,
      // big bare feet for the hobbit, the head's crown taken out under a helm that never comes off ----
      const seen = new Map();
      // a ball piece rebuilt with fewer facets (same centre and size); limb caps that sit inside a joint dropped
      const reball = (pc, w, h) => {
        const a = pc.arr, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        for (let j = 0; j < a.length; j++) { lo[j % 3] = Math.min(lo[j % 3], a[j]); hi[j % 3] = Math.max(hi[j % 3], a[j]); }
        const g = new THREE.SphereGeometry(1, w, h).toNonIndexed();
        g.scale((hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2); g.translate((hi[0] + lo[0]) / 2, (hi[1] + lo[1]) / 2, (hi[2] + lo[2]) / 2);
        pc.arr = new Float32Array(g.attributes.position.array);
      };
      const uncap = (pc) => {
        const a = pc.arr, out = [];
        for (let j = 0; j < a.length; j += 9) { if (Math.abs(a[j + 1] - a[j + 4]) < 1e-5 && Math.abs(a[j + 1] - a[j + 7]) < 1e-5) continue; for (let q = 0; q < 9; q++) out.push(a[j + q]); }
        pc.arr = new Float32Array(out);
      };
      for (let i = f.range[0]; i < f.range[1]; i++) {
        const pc = rig.pieces[i], k = seen.get(pc.nd) || 0;
        seen.set(pc.nd, k + 1);
        if (f.arms.indexOf(pc.nd) >= 0 && k === 0) reball(pc, 5, 3);
        if (f.arms.indexOf(pc.nd) >= 0 && k === 1) uncap(pc);
        if (f.legs.indexOf(pc.nd) >= 0 && k === 0) uncap(pc);
        if (f.knees.indexOf(pc.nd) >= 0 && k === 0 && !hobbit) uncap(pc);
        if (f.hands.indexOf(pc.nd) >= 0 && k === 0) reball(pc, 5, 3);
        // leather bracers: the kit's flared sleeve drawn in round the forearm
        if (f.elbows.indexOf(pc.nd) >= 0 && !hobbit) {
          const a = pc.arr, axx = (f.elbows.indexOf(pc.nd) === 0 ? 1 : -1) * shHalf * 0.86;
          for (let j = 0; j < a.length; j += 3) { const yy = a[j + 1], sq = 0.62 + 0.23 * clamp((yy - (hipY + tl - armR * 1.1 - ua - fa)) / fa, 0, 1); a[j] = axx + (a[j] - axx) * sq; a[j + 2] *= sq; }
        }
        const ki = f.knees.indexOf(pc.nd);
        if (ki >= 0 && k === 0) pc.color.setHex(hobbit ? face.skin : COL.boot);
        if (ki >= 0 && k === 1 && hobbit) {
          // the foot, a third bigger and longer, flat on the ground
          const a = pc.arr; let cx = 0, cy = 1e9, cz = 0; const n = a.length / 3;
          for (let j = 0; j < a.length; j += 3) { cx += a[j] / n; cz += a[j + 2] / n; cy = Math.min(cy, a[j + 1]); }
          for (let j = 0; j < a.length; j += 3) { a[j] = cx + (a[j] - cx) * 1.55; a[j + 1] = cy + (a[j + 1] - cy) * 1.25; a[j + 2] = cz + 0.035 + (a[j + 2] - cz) * 1.75; }
        }
        if (f.elbows.indexOf(pc.nd) >= 0 && !hobbit) pc.color.setHex(face.sleeve || COL.sleeve);
        if (f.legs.indexOf(pc.nd) >= 0 && k === 0 && !hobbit) { const a = pc.arr, lx = (f.legs.indexOf(pc.nd) === 0 ? 1 : -1) * waistR * 0.45; for (let j = 0; j < a.length; j += 3) { a[j] = lx + (a[j] - lx) * 1.12; a[j + 2] *= 1.12; } }
        if (!hobbit && ((pc.nd === torso && k === 0) || pc.nd === skirtN || f.arms.indexOf(pc.nd) >= 0)) { metal.add(pc); pc.soft = true; }
        // the crown of the head, hidden by a helm that stays on
        if (pc.nd === head && k === 0 && kind !== 'eowyn') {
          const a = pc.arr, out = [];
          for (let j = 0; j < a.length; j += 9) {
            const hid = (q) => a[q + 1] - hc.y > R * 0.5 || (a[q + 2] - hc.z < -R * 0.25 && a[q + 1] - hc.y > -R * 0.2);
            if (hid(j) && hid(j + 3) && hid(j + 6)) continue;
            for (let q = 0; q < 9; q++) out.push(a[j + q]);
          }
          pc.arr = new Float32Array(out);
        }
      }
      // the mail's skirt is split for riding: its sides follow the thighs, so seated it rides over them
      const sp = rig.pieces[f.range[0]];
      if (sp.nd === skirtN) sp.skin = (x, y) => {
        const dd = clamp((hipY - y) / (hipY * sk), 0, 1), w = 0.8 * smooth(dd * 1.4), a = clamp(0.5 + x / (waistR * 1.4), 0, 1);
        return [[skirtN, 1 - w], [f.legs[0], w * a], [f.legs[1], w * (1 - a)]];
      };
      // a darker lip at the mail's hem, on the same split skin
      if (!hobbit) {
        const yh = -hipY * sk, rh = hemR;
        rig.lathe(skirtN, [[rh * 1.015, yh + 0.035], [rh * 1.02, yh - 0.002]], 6, COL.mailDk);
        rig.pieces[rig.pieces.length - 1].skin = sp.skin; tag();
      }
    } else {
      // ---- the token's body: the kit's pivots in a handful of facets ----
      const tunic = COL.trews;
      rig.ball(head, rig.sphere(6, 4), face.skin, R, 0, 0, 0, [1, 1.04, 0.96]);
      f.eyes.position.set(0, 0, 0);
      for (const s of [-1, 1]) rig.ball(f.eyes, rig.sphere(4, 2), COL.eye, R * 0.09, s * 0.36 * R, -0.02 * R, R * 0.9);
      rig.lathe(torso, [[R * 0.4, tl + 0.02], [shHalf * 0.86, tl * 0.9], [waistR * 0.98, -0.03]], 5, mailC); tag();
      rig.lathe(skirtN, [[waistR * 1.04, 0.04], [hemR, -hipY * sk], [0.0001, -hipY * sk + 0.005]], 5, mailC); tag();
      const legR = waistR * 0.28;
      for (let i = 0; i < 2; i++) {
        rig.limb(f.legs[i], V(0, 0.02, 0), V(0, -hipY * 0.5, 0), legR, legR * 0.9, tunic, 4, true);
        rig.limb(f.knees[i], V(0, 0, 0), V(0, -hipY * 0.5 + R * 0.12, 0), legR * 0.9, legR * 0.8, COL.boot, 4, true);
        rig.ball(f.knees[i], rig.sphere(4, 2), COL.boot, R * 0.22, 0, -hipY * 0.5 + R * 0.08, R * 0.22, [1.05, 0.6, 1.5]);
        rig.limb(f.arms[i], V(0, armR * 0.6, 0), V(0, -ua, 0), armR * 1.1, armR * 1.2, mailC, 4, true); tag();
        rig.limb(f.elbows[i], V(0, 0.02, 0), V(0, -fa, 0), armR * 1.05, armR * 1.3, COL.leather, 4, true);
        rig.ball(f.hands[i], rig.sphere(4, 2), face.skin, hs, 0, -hs * 0.08, 0, [0.45, 0.6, 0.36]);
      }
      rig.lathe(torso, [[waistR * 1.06, 0.05], [waistR * 1.07, -0.02]], 5, COL.belt);
    }

    // ---- the hobbit's jerkin skirts over his tunic (no mail: the book gives him "a small helm, and a round shield,
    // and other gear"); his hairy feet ----
    if (hobbit) {
      rig.lathe(skirtN, [[waistR * 1.03, -0.025], [waistR * 1.16, -hipY * 0.17], [waistR * 1.08, -hipY * 0.19]], 6, COL.jerkin);
      for (const kn of f.knees) {
        rig.ball(kn, rig.sphere(5, 2), COL.curls, R * 0.2, 0, -hipY * 0.5 + R * 0.19, R * 0.3, [1.2, 0.42, 1.3]);
      }
      const sp = rig.pieces[f.range[0]];
      if (sp.nd === skirtN) sp.skin = (x, y) => {
        const dd = clamp((hipY - y) / (hipY * sk), 0, 1), w = 0.7 * smooth(dd * 1.4), a = clamp(0.5 + x / (waistR * 1.4), 0, 1);
        return [[skirtN, 1 - w], [f.legs[0], w * a], [f.legs[1], w * (1 - a)]];
      };
    }

    // ---- the cloak ----
    let CL = null;
    if (face.cloak) CL = cloak(rig, f, d, face.cloak, K.cloakEdge, token);
    const backZ = (yl) => {
      if (!CL) return -chestR * 1.02;
      const rw = CL.rows.filter((r) => !r.band);
      for (let i = 0; i < rw.length - 1; i++) if (yl <= rw[i].y && yl >= rw[i + 1].y) return lerp(rw[i].zc, rw[i + 1].zc, (rw[i].y - yl) / (rw[i].y - rw[i + 1].y));
      return rw[rw.length - 1].zc;
    };
    const low = CL ? CL.cTop : torso;

    // ---- hair and beard ----
    const hairN = { cap: null, back: null };
    if (token) {
      // a flaxen mass from under the helm down over the cloak
      const yb = tl - 0.2;
      rig.geo(torso, rig.limbGeo(V(0, headY - hipY - R * 0.15, -R * 0.6), V(0, yb, backZ(yb) - R * 0.2), R * 0.55, R * 0.45, 4, false, 0.5), face.hair,
        (x, y) => { const w = smooth((y - (headY - R * 1.2)) / (R * 0.9)); return [[head, w], [low, 1 - w]]; });
    } else if (face.style === 'loose' || face.style === 'braid' || face.style === 'braids' || face.style === 'king') {
      const yb = face.style === 'king' ? tl - 0.2 : face.style === 'braid' ? tl - 0.12 : tl - 0.28;
      backHair(rig, f, d, face.hair, { y: yb, z: backZ(yb) - R * 0.26, w: face.style === 'braid' ? 0.54 : 0.64, low });
      if (face.style === 'braid') {
        const y0 = yb + 0.06, y1 = tl - 0.42;
        braid(rig, f, d, face.hair, V(0, y0, backZ(y0) - R * 0.34), V(0, y1, backZ(y1) - R * 0.24), low, COL.bronze);
      }
      if (face.style === 'braids') for (const s of [-1, 1]) {
        braid(rig, f, d, face.hair, V(s * R * 0.78, headY - hipY - R * 0.35, R * 0.22), V(s * R * 0.84, headY - hipY - R * 2.0, R * 0.9), torso, COL.leather);
      }
      if (face.style === 'king') {
        // the king's hair is long and thick: side locks falling over the shoulders too
        for (const s of [-1, 1]) {
          const a = V(s * R * 0.88, headY - hipY - R * 0.3, -R * 0.15), b = V(s * R * 0.98, headY - hipY - R * 1.45, R * 0.05);
          rig.geo(torso, rig.limbGeo(a, b, R * 0.24, R * 0.18, 4, true, 0.7), face.hair, (x, y) => { const w = smooth((y - (headY - R * 1.3)) / (R * 0.8)); return [[head, w], [torso, 1 - w]]; });
        }
      }
    } else if (face.style === 'short') {
      // Éomer: to the shoulders behind, room for the crest
      const yb = tl + 0.02;
      backHair(rig, f, d, face.hair, { y: yb, z: backZ(yb) - R * 0.08, w: 0.6, low: torso });
    } else if (face.style === 'eowyn') {
      // her golden hair, hidden while the helm is on: a full cap, locks beside the face, and a long fall down her back to
      // below the shoulder blades, released as the helm comes off (the pivots grow from nothing)
      hairN.cap = rig.node(head, 0, 0, 0);
      const h2 = new THREE.Color(face.hair).multiplyScalar(0.92).getHex();
      rig.ball(hairN.cap, rig.sphere(6, 4), face.hair, R * 1.1, 0, R * 0.3, -R * 0.12, [1.04, 0.8, 1.08], [-0.28, PI / 6, 0]);
      for (const s of [-1, 1]) rig.ball(hairN.cap, rig.sphere(4, 3), h2, R * 0.4, s * R * 0.8, -R * 0.42, -R * 0.3, [0.66, 1.9, 1.0]);
      // (its foot rides the cloak's pivot, as the Riders' hair does, so the cloak never swings through it)
      const hp = CL ? CL.cTop : torso, ho = CL ? [CL.rows[1].y, CL.rows[1].zc] : [0, 0];
      hairN.back = rig.node(hp, 0, headY - hipY - R * 0.4 - ho[0], -R * 0.7 - ho[1]);
      const yb = 0.04;
      const top = V(0, headY - hipY - R * 0.1, -R * 0.66), bot = V(0, yb, backZ(yb) - R * 0.3);
      rig.geo(torso, rig.limbGeo(top, bot, R * 0.74, R * 0.46, 5, false, 0.5), h2,
        (x, y) => { const w = smooth((y - (headY - R * 1.1)) / (R * 0.8)); return [[hairN.cap, w], [hairN.back, 1 - w]]; });
    } else if (face.style === 'curls') {
      // a hobbit's brown curls, round the helm's rim at the sides and back, and over the ears
      // a mass of hair behind and round the ears under the helm, with curls standing out of it (the face stays clear)
      rig.ball(head, rig.sphere(6, 4), COL.curls, R, 0, -R * 0.04, -R * 0.42, [1.06, 0.86, 0.8], [0, PI / 6, 0]);
      const ang = [-1.3, -0.78, -0.26, 0.26, 0.78, 1.3];
      ang.forEach((a, i) => {
        const r = R * 1.02, x = Math.sin(a) * r, z = -Math.cos(a) * r * 0.92 - R * 0.05, y = R * 0.2 - R * 0.34 * (i % 2);
        rig.ball(head, rig.sphere(5, 3), i % 2 ? COL.curls : 0x7f5233, R * 0.25, x, y, z, [1, 0.9, 0.9], [0.4 * i, 0.9 * i, 0]);
      });
    }
    if (face.beard === 'block') rig.ball(head, rig.sphere(token ? 4 : 5, token ? 2 : 3), face.beardC, R * 0.62, 0, -R * 0.68, R * 0.42, [1.0, 0.75, 0.8]);
    else if (face.beard === 'full') rig.ball(head, rig.sphere(5, 3), face.beardC, R * 0.74, 0, -R * 0.76, R * 0.38, [1.04, 0.92, 0.82]);
    else if (face.beard === 'long') {
      // the king's long beard, a tapered block lying forward over the mail
      rig.ball(head, rig.sphere(5, 3), face.beardC, R * 0.68, 0, -R * 0.66, R * 0.42, [1.08, 0.8, 0.84]);
      rig.limb(head, V(0, -R * 0.7, R * 0.6), V(0, -R * 1.85, R * 1.22), R * 0.56, R * 0.14, face.beardC, 5, false, 0.6);
    }

    // ---- the helm ----
    const HM = helm(rig, head, R, K, token, tag);

    // ---- the shield on the left forearm: its face outward, the horse upright while the forearm is level ----
    const shR = hobbit ? 0.22 : token ? 0.3 : 0.32;
    roundShield(rig, f.elbows[0], basis([0, 1, 0], [0, 0, 1], [1, 0, 0], [armR * 1.4 + 0.024, -fa * 0.52, 0]), { r: shR, segs: token ? 6 : 8, rim: K.shieldRim, token, field: K.shieldField, plain: !!K.shieldField });

    // ---- the sword at the left hip (a scabbard that swings back when he's mounted), and in the right hand ----
    let scab = null, sword = null;
    if (!token) {
      scab = rig.node(hips, waistR * 1.24, hobbit ? 0.03 : -0.04 * d.H / 1.8, 0.05);
      scab.rotation.set(hobbit ? 0.85 : 0.45, 0, 0.12);
      root.updateMatrixWorld(true);
      const L = SWORDS[K.sword].L;
      rig.limb(scab, V(0, 0, 0), V(0, -(L + 0.05), 0), 0.042, 0.03, hobbit ? COL.sheath : COL.scab, 4, true, 0.6);
      // the Barrow-blade's black sheath "set with fiery stones"
      if (hobbit) for (const k of [0.3, 0.62]) rig.ball(scab, rig.sphere(4, 2), COL.gem, 0.022, 0, -(L + 0.05) * k, 0.022, [1, 1.2, 0.6]);
      sword = rig.node(scab, 0, 0.075, 0);
      sword.rotation.set(PI, 0, 0);
      root.updateMatrixWorld(true);
      swordGeo(rig, sword, K.sword, tag);
    }
    // ---- the spear ----
    const spr = K.spear ? spear(rig, f, d, token, tag) : null;

    // ---- a stand-in horse back under the ride poses, for checking on the sheet only (&horse=1) ----
    const rd = rideOf(kind);
    if (Q.get('horse') === '1') {
      const top = rd.hipAboveOrigin - SEAT, hb = rig.node(root, 0, 0, 0);
      rig.ball(hb, kit.ball(8, 6), 0x8a6040, 1, 0, top - 0.3, -0.05, [0.27, 0.32, 0.8]);
      rig.box(hb, 0x5a3a24, 0.4, 0.05, 0.45, 0, top - 0.02, 0);
      rig.box(hb, 0x5a3a24, 0.4, 0.2, 0.06, 0, top + 0.07, -0.24);
    }
    f.range = [f.range[0], rig.pieces.length];

    // ---- the shine: burnished mail and polished steel catch the sky on their upper facets ----
    f.afterBake = () => {
      const geo = rig.mesh.geometry, col = geo.attributes.color, nrm = geo.attributes.normal;
      const c = new THREE.Color(), hi = new THREE.Color(COL.hi), sh = new THREE.Color(0x848d97), dk = new THREE.Color(0x5e6872), gr = new THREE.Color(0x737a80);
      let off = 0;
      for (let i = 0; i < rig.pieces.length; i++) {
        const pc = rig.pieces[i], n = pc.arr.length / 3;
        if (i >= f.range[0] && i < f.range[1] && metal.has(pc)) {
          for (let v = off; v < off + n; v++) {
            const ny = nrm.getY(v), nz = nrm.getZ(v), nx = nrm.getX(v);
            c.copy(pc.color);
            if (pc.soft) { if (ny > 0.62) c.lerp(hi, 0.22); else if (ny < -0.22) c.lerp(gr, 0.4); col.setXYZ(v, c.r, c.g, c.b); continue; }
            if (ny > 0.62) c.lerp(hi, 0.4);
            else if (ny > 0.28) c.multiplyScalar(1.0);
            else if (ny > -0.22) { const k = 0.62 * nz - 0.42 * nx; if (k > 0.5) c.multiplyScalar(0.95); else if (k > -0.1) c.lerp(sh, 0.6); else c.lerp(dk, 0.6); }
            else c.lerp(gr, 0.7);
            col.setXYZ(v, c.r, c.g, c.b);
          }
        }
        off += n;
      }
      col.needsUpdate = true;
    };

    // ---- gear, and the pose on top of the kit's ----
    const G = { spear: !!spr, sword: hobbit ? 'hip' : 'hip', helm: o.helmOff ? 'gone' : 0, wind: 0.15 };
    f.gear = (g) => { Object.assign(G, g || {}); return G; };
    f.t = undefined;
    const swordHand = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0, -0.55, 0.84).normalize());
    const SWORD_HIP = { p: V(0, 0.075, 0), r: new THREE.Euler(PI, 0, 0) };
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qh = new THREE.Quaternion(), dir = V(0, 0, 0), ax = V(0, 0, 0);
    const UP = V(0, 1, 0), D_UP = V(0, 1, 0.06).normalize(), D_COUCH = V(0.17, -0.04, 1).normalize();
    const SPEAR_AT = spr ? spr.position.clone() : null;
    const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), pv = V(0, 0, 0), sv = V(1, 1, 1), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
    const HELM_DOWN = { p: V(0.6, R * 1.16, 0.42), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(1.35, 0.6, 0.25)) };
    const hug = hobbit ? 0.2 : 0.42;
    const pose0 = f.pose;
    f.pose = (p) => {
      pose0(p);
      const t = f.t !== undefined ? f.t : performance.now() / 1000;
      const seat = smooth((Math.min(p.lf0, p.lf1) - 0.45) / 0.25);
      for (let i = 0; i < 2; i++) f.knees[i].rotation.z = (i === 0 ? -1 : 1) * hug * seat;
      // the split mail: the kit's robe sway is halved (the thighs carry the rest through the skin)
      skirtN.rotation.x *= 0.5; skirtN.rotation.z *= 0.5;
      if (seat > 0) skirtN.rotation.x -= 0.12 * seat;
      if (p.pitch !== undefined) { root.rotation.x = p.pitch; root.position.y = p.lift || 0; }
      // lying on his back (the root pitched over): the scabbard and the cloak lie flat along him, nothing into the ground
      const lying = smooth((-root.rotation.x - 0.5) / 0.6);
      if (scab) scab.rotation.set(((hobbit ? 0.85 : 0.45) + 0.5 * seat) * (1 - lying) - 0.08 * lying, 0, (0.12 + 0.42 * seat) * (1 - lying) + 0.2 * lying);
      // the cloak streams with the pace and drapes back over the horse when seated; it flutters a little in the wind
      // (on foot the walk barely lifts it; mounted, wk is the pace)
      const w = clamp(G.wind + 0.6 * (p.wk || 0) * (0.3 + 0.7 * seat), 0, 1.2);
      if (CL) {
        const fl = (0.03 + 0.07 * w) * Math.sin(t * (3 + 4 * w) + f.seed * 2), fl2 = (0.04 + 0.1 * w) * Math.sin(t * (3.6 + 4.5 * w) + f.seed * 2 + 1.1);
        CL.cTop.rotation.x = (0.04 + 0.42 * seat + 0.2 * w + fl) * (1 - lying) - 0.06 * lying;
        CL.cLow.rotation.x = (0.02 + 0.2 * seat + 0.3 * w + fl2) * (1 - lying) - 0.04 * lying;
      }
      if (HM.plume) HM.plume.rotation.x = 0.06 + 0.5 * w + (0.04 + 0.1 * w) * Math.sin(t * (3.2 + 5 * w) + f.seed);
      // the sword: in its scabbard, or in the right hand (the spear is put by)
      const inHand = G.sword === 'hand' && !!sword;
      if (sword) {
        if (inHand && sword.parent !== f.hands[1]) { f.hands[1].add(sword); sword.position.set(0, -hs * 0.1, 0.015); sword.quaternion.copy(swordHand); }
        if (!inHand && sword.parent !== scab) { scab.add(sword); sword.position.copy(SWORD_HIP.p); sword.rotation.copy(SWORD_HIP.r); }
        if (inHand) {
          let rx = PI / 2 + Math.max(0.3, Math.min(1.4, 1.4 - 0.65 * p.e1));
          // Merry's thrust: the blade runs on along the forearm, driving forward and a little up
          if (hobbit) rx = lerp(rx, PI - 0.3, smooth((p.af1 - 0.8) / 0.35) * smooth((0.5 - p.e1) / 0.3));
          sword.rotation.set(rx, 0, 0);
        }
      }
      if (spr) {
        const show = G.spear && !inHand;
        spr.scale.setScalar(show ? 1 : 1e-4);
        if (show) {
          // upright, or couched as the forearm comes forward with the upper arm down; lying, along the body
          const c = smooth((p.e1 - p.af1 - 0.85) / 0.45);
          dir.copy(D_UP).lerp(D_COUCH, c * (1 - lying)).normalize();
          if (lying > 0) dir.lerp(UP, lying).normalize();
          root.getWorldQuaternion(qa); qb.setFromUnitVectors(UP, dir); qa.multiply(qb);
          f.hands[1].getWorldQuaternion(qh);
          spr.quaternion.copy(qh.invert().multiply(qa));
          // seated, the spear slides up through the hand so its butt rides clear of the horse
          ax.set(0, 1, 0).applyQuaternion(spr.quaternion);
          spr.position.copy(SPEAR_AT).addScaledVector(ax, 0.42 * seat * (1 - c));
        }
      }
      // Éowyn's helm: on, lifting off and falling to the ground beside her, or gone; her hair released as it goes
      if (kind === 'eowyn') {
        const hv = G.helm === 'gone' ? 1 : smooth((G.helm - 0.04) / 0.22);
        for (const n of [hairN.cap, hairN.back]) n.scale.setScalar(Math.max(1e-4, hv));
        if (G.helm === 'gone') HM.node.scale.setScalar(1e-4);
        else {
          HM.node.scale.setScalar(1);
          const u = G.helm;
          if (u <= 0) { HM.node.position.set(0, 0, 0); HM.node.quaternion.identity(); }
          else {
            root.updateMatrixWorld(true);
            // the head's place at rest on the helm's path, in the root's frame
            m1.copy(root.matrixWorld).invert().multiply(head.matrixWorld).decompose(pv, q0, sv);
            const a = smooth(u / 0.3), b = smooth((u - 0.3) / 0.7);
            const P0 = pv.clone().add(V(0, 0.16 * a, -0.04 * a)), Pd = HELM_DOWN.p;
            const pos = P0.clone().lerp(Pd, b * b * (3 - 2 * b)); pos.y += 0.12 * Math.sin(PI * b) * (1 - b);
            q1.copy(q0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3 * a, 0, 0.15 * a))).slerp(HELM_DOWN.q, b);
            m2.compose(pos, q1, sv.set(1, 1, 1));
            m1.copy(head.matrixWorld).invert().multiply(root.matrixWorld).multiply(m2).decompose(HM.node.position, HM.node.quaternion, sv);
          }
        }
      }
    };
    f.base = hobbit ? Object.assign({}, MSTAND) : Object.assign({}, STAND);
    // the walk: the spear hand keeps its grip, the shield arm its carry; a run when the base asks for one
    const Pf = window.FigureKit.P;
    f.gait = (ph, amt, base) => {
      if (base && base.run) return runPose(f, ph, amt, base);
      const p = B.walkPose(f, ph, amt, Object.assign({}, base || {}, { noStaff: true })), b = Pf(Object.assign({}, f.base, base || {}));
      p.af0 = b.af0 + (p.af0 - b.af0) * 0.35; p.e0 = b.e0 + 0.05 * Math.sin(ph);
      if (!hobbit) { p.af1 = b.af1 + (p.af1 - b.af1) * 0.5; p.e1 = b.e1 + 0.05 * Math.sin(ph + 1); }
      return p;
    };
    const s0 = f.set;
    f.set = (s) => { s0(s); if (!s.hide) root.rotation.z = s.roll || 0; };
    f.kind = kind; f.token = token; f.spear = spr; f.sword = sword; f.helmNode = HM.node; f.plume = HM.plume; f.cloak = CL;
    f.ride = rd;
    f.anim = {};
    for (const k in ANIM) f.anim[k] = (...a) => { const n = ANIM[k].length; const args = a.slice(); while (args.length < n - 1) args.push(undefined); return ANIM[k](...args, f.base); };
    rest();
    return f;
  }

  // ---------- anims: pure functions of time or u ----------
  const P = (o) => window.FigureKit.P(o);
  const mixP = (a, b, k) => window.FigureKit.mix(P(a), P(b), k);
  const accel = (x) => { x = clamp(x, 0, 1); return x * x * (2 - x); };
  const RG = { walk: { lean: 0.03, bob: 0.006, rock: 0.02, nod: 0.03, reins: 0.03, wk: 0.25 },
    trot: { lean: 0.06, bob: 0.014, rock: 0.025, nod: 0.04, reins: 0.05, wk: 0.5 },
    gallop: { lean: 0.14, bob: 0.012, rock: 0.05, nod: 0.06, reins: 0.1, wk: 1 } };
  function ridePose(ph, gait, extra) {
    const g = RG[gait] || RG.gallop, p = P(O(RIDE, SPEAR_UP, extra || {}));
    // the seat's follow-through: the body rocks against the horse's stride, the head lags, the rein hand gives
    p.y += g.bob * Math.sin(2 * ph + 0.6);
    p.lean += g.lean + g.rock * Math.sin(ph + 0.4);
    p.hx += -g.lean * 0.55 + g.nod * Math.sin(ph + 1.2);
    p.af0 += g.reins * Math.sin(ph + 0.2);
    p.e0 -= g.reins * 0.6 * Math.sin(ph + 0.2);
    p.wk = g.wk;
    return p;
  }
  const ANIM = {
    ride: (ph, gait, base) => ridePose(ph || 0, gait || 'gallop', null),
    charge: (ph, base) => { const p = ridePose(ph || 0, 'gallop', COUCH); p.lean += 0.04; p.hx -= 0.04; return p; },
    // one stroke, the raise slow, the cut quick (landing at 0.6), the recovery slow; on foot or (base RIDE) mounted
    strike(u, base) {
      u = clamp(u, 0, 1);
      const b = base || STAND, mounted = b.lf0 > 0.6;
      const up = mounted ? O(b, SWING_UP) : O(b, RAISE), down = mounted ? O(b, SWING_DOWN) : O(b, CUT), rdy = mounted ? O(b, { af1: 0.75, e1: 1.1, ao1: 0.25 }) : O(b, GUARD);
      if (u < 0.45) return mixP(rdy, up, smooth(u / 0.45));
      if (u < 0.6) return mixP(up, down, accel((u - 0.45) / 0.15));
      const p = mixP(down, rdy, smooth((u - 0.68) / 0.32));
      const rb = Math.sin(clamp((u - 0.6) / 0.12, 0, 1) * PI) * 0.15;
      p.af1 += rb; p.e1 += rb * 0.6;
      return p;
    },
    // singing as they ride: head up, the spear raised, swaying with the song
    cheer(t, base) {
      const b = base || STAND, p = P(O(b, CHEER));
      if (b.lf0 > 0.6) Object.assign(p, { lf0: b.lf0, lf1: b.lf1, k0: b.k0, k1: b.k1, lo0: b.lo0, lo1: b.lo1 });
      t = t || 0;
      p.af1 += 0.06 * Math.sin(t * 2.1); p.e1 += 0.05 * Math.sin(t * 2.1 + 0.5);
      p.hz += 0.05 * Math.sin(t * 1.05); p.roll += 0.02 * Math.sin(t * 1.05 + 0.3); p.hx += 0.04 * Math.sin(t * 2.1 + 1);
      return p;
    },
    // the tap moment: the spear raised high, held a breath, lowered
    tap(u, base) {
      const b = base || STAND, k = smooth(u / 0.32) * (1 - smooth((u - 0.7) / 0.3));
      const up = O(b, CHEER, { hx: -0.22 });
      if (b.lf0 > 0.6) Object.assign(up, { lf0: b.lf0, lf1: b.lf1, k0: b.k0, k1: b.k1, lo0: b.lo0, lo1: b.lo1 });
      const p = mixP(b, up, k);
      p.af1 += 0.05 * Math.sin(clamp((u - 0.3) / 0.4, 0, 1) * PI * 2) * k;
      return p;
    },
    // the toy-soldier topple: a stiff tip backwards about the heels, gathering speed, a small settle, still
    fall(s, base) {
      const T = 0.95, u = clamp(s / T, 0, 1), tip = u * u;
      const settle = s > T ? 0.06 * Math.exp(-(s - T) * 7) * Math.sin((s - T) * 18) : 0;
      return { pose: mixP(base || STAND, LIE, smooth(u * 1.3)), pitch: LIE_PITCH * tip + settle, lift: 0.25 * smooth((tip - 0.5) / 0.5), eyes: s > T + 0.4 ? 0.1 : 1 };
    },
    // Théoden: gently off Snowmane's left side, onto his feet, back onto the ground, still (in the horse's frame)
    saddleFall(s, seat) {
      seat = seat || { y: 1.35, z: 0.1 };
      const rd = rideOf('theoden'), y0 = rd.rootY + (seat.y - 1.35), z0 = seat.z;
      const a = smooth(s / 0.6), k = smooth((s - 0.35) / 1.15), stand = smooth((s - 1.1) / 0.5);
      const tip = clamp((s - 1.55) / 1.15, 0, 1), tp = tip * tip * (3 - 2 * tip);
      const settle = s > 2.7 ? 0.035 * Math.exp(-(s - 2.7) * 6) * Math.sin((s - 2.7) * 14) : 0;
      let pose = mixP(O(RIDE, { af1: 0.45, e1: 0.95 }), O(RIDE, { lean: -0.12, hx: -0.2, af0: 0.9, e0: 0.6, ao0: 0.5, af1: 0.7, e1: 0.5, ao1: 0.6 }), a);
      pose = mixP(pose, O(STAND, { lf0: 0.18, lf1: 0.1, k0: 0.3, k1: 0.25, lean: -0.08, hx: -0.12, af0: 0.4, e0: 0.9, ao0: 0.45, af1: 0.35, e1: 0.5, ao1: 0.5 }), k);
      pose = mixP(pose, LIE, smooth(tip * 1.25));
      const x = 0.78 * k, y = y0 * (1 - k) * (1 - 0.25 * Math.sin(PI * k)), z = z0 - 0.12 * k;
      const roll = 0.32 * Math.sin(PI * k) * (1 - stand * 0.4);
      return { pose, x, y: Math.max(0, y), z, pitch: LIE_PITCH * tp + settle, yaw: -0.45 * k, roll: roll * (1 - tp), lift: 0.25 * smooth((tp - 0.5) / 0.5), eyes: s > 3.0 ? 0.1 : 1 };
    },
    guard(t, base) {
      const p = window.Motion.life(t || 0, 1.7, P(GUARD), true);
      t = t || 0;
      p.af1 += 0.03 * Math.sin(t * 1.2); p.e1 += 0.04 * Math.sin(t * 1.2 + 0.8); p.y -= 0.01 * (0.5 + 0.5 * Math.sin(t * 1.2));
      return p;
    },
    helmOff(u, base) {
      // she straightens and lifts her head as the helm falls away, then stands in guard
      const p = mixP(GUARD, O(GUARD, { hx: -0.2, lean: -0.04, hy: 0.0, af1: 0.6, e1: 1.1 }), smooth(u / 0.3) * (1 - 0.6 * smooth((u - 0.6) / 0.4)));
      return p;
    },
    helmAt: (u) => smooth(clamp((u - 0.12) / 0.75, 0, 1)) * 0.999 + (u >= 1 ? 0.001 : 0),
    // Merry's stroke from behind: drawing back low, then driving the blade forward and up
    stab(u, base) {
      u = clamp(u, 0, 1);
      const b = base || MSTAND, ready = O(b, { lf0: 0.3, k0: 0.4, lf1: -0.15, k1: 0.2, lean: 0.15, af1: 0.5, e1: 1.1, ao1: 0.2, hx: -0.1 });
      if (u < 0.4) return mixP(ready, MDRAW, smooth(u / 0.4));
      if (u < 0.55) return mixP(MDRAW, MSTAB, accel((u - 0.4) / 0.15));
      return mixP(MSTAB, ready, smooth((u - 0.72) / 0.28));
    },
  };
  const DUR = { strike: 1.4, tap: 2.6, fall: 1.6, saddleFall: 3.4, helmOff: 2.6, stab: 1.6 };

  // ---------- the character sheet ----------
  function sheet(f) {
    const name = Q.get('anim'), yaw = parseFloat(Q.get('yaw')), over = {};
    for (const kv of (Q.get('p') || '').split(',')) { const [k, v] = kv.split(':'); if (v !== undefined) over[k] = parseFloat(v); }
    if (!name && isNaN(yaw) && !Object.keys(over).length) return f;
    const eyes = f.eyes;
    if (name === 'fall') f.eyes = { scale: { y: 1 } };
    const pose0 = f.pose, mounted = Q.get('horse') === '1';
    const loop = (t, dur) => (t % (dur + 0.6)) / dur;
    f.pose = (p) => {
      const t = performance.now() / 1000, ph = t * 1.7 * TAU;
      let st = null;
      if (name === 'ride' || name === 'trot' || name === 'walkRide') p = ANIM.ride(name === 'ride' ? ph : name === 'trot' ? t * 1.45 * TAU : t * 0.9 * TAU, name === 'ride' ? 'gallop' : name === 'trot' ? 'trot' : 'walk');
      else if (name === 'charge') p = ANIM.charge(ph);
      else if (name === 'strike' || name === 'rideStrike') { f.gear({ sword: 'hand' }); p = ANIM.strike(loop(t, DUR.strike), name === 'rideStrike' ? O(RIDE) : (f.kind === 'merry' ? MSTAND : STAND)); }
      else if (name === 'cheer') p = ANIM.cheer(t, mounted ? O(RIDE) : f.base);
      else if (name === 'tap') p = ANIM.tap(loop(t, DUR.tap), mounted ? O(RIDE, SPEAR_UP) : f.base);
      else if (name === 'fall') { st = ANIM.fall(t % 3.4, f.base); p = st.pose; }
      else if (name === 'guard') { f.gear({ sword: 'hand' }); p = ANIM.guard(t); }
      else if (name === 'helmOff') { f.gear({ sword: 'hand' }); const u = Math.min(1, (t % 4.2) / DUR.helmOff); f.gear({ helm: ANIM.helmAt(u) }); p = ANIM.helmOff(u); }
      else if (name === 'stab') { f.gear({ sword: 'hand' }); p = ANIM.stab(loop(t, DUR.stab), MSTAND); }
      else if (name === 'run') p = f.gait(t * 2.6 * TAU / 2, 1, { run: 1 });
      else if (name === 'merryCheer') { f.gear({ sword: 'hand' }); p = ANIM.cheer(t, O(MSTAND, MCHEER)); }
      pose0(Object.assign(P(p), over));
      if (st) { f.root.rotation.x = st.pitch; f.root.position.y = st.lift; eyes.scale.y = st.eyes < 1 ? 0.1 : window.Motion.blink(t, 1.3); }
      if (!isNaN(yaw)) f.root.rotation.y = yaw;
    };
    return f;
  }

  const make2 = (ctx, B, kit, rig, o) => make(ctx, B, kit, rig, o);
  const qk = Q.get('kind'), qkind = KINDS[qk] ? qk : 'rider';
  window.CHARACTERS.rohan = {
    name: KINDS[qkind].name + (Q.get('token') === '1' ? ' (token)' : ''),
    note: KINDS[qkind].note,
    build(ctx, B, kit, rig, opt) {
      const o = Object.assign({ kind: qkind, v: Q.get('v') !== null ? +Q.get('v') : 0, token: Q.get('token') === '1', helmOff: Q.get('helmOff') === '1' }, opt || {});
      const f = make(ctx, B, kit, rig, o);
      if (Q.get('sword') === 'hand') f.gear({ sword: 'hand' });
      return sheet(f);
    },
    make: make2, ride: rideOf, poses, anim: ANIM, DUR, COL, KINDS: Object.keys(KINDS),
  };
})();
