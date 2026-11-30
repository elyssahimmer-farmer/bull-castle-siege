// heroes.js: the named heroes of the Pelennor (DESIGN.md §6, §9, §10; research.md §4 and §15 "The heroes' looks").
// The book over the films throughout; what the book leaves silent is marked (ours) below and in the notes.
//
//   gandalf   Gandalf the White: hair and beard "white as snow in the sunshine", "gleaming white was his robe" (TT III 5),
//             bright eyes under deep white brows, a plain white staff (ours: the book gives no colour or shape), Glamdring
//             at his side, sheathed (V 6 never has him draw it in the pages read), a long white cloak (ours). Distinctive:
//             the white, and the tall staff. Rides Shadowfax bareback, no reins (TT; "without saddle or bridle").
//   aragorn   Aragorn at the Pelennor: the Star of Elendil on his brow (a white gem on a silver fillet, V 6 and EoA), mail
//             to the knee, a grey cloak with the hood down (the "grey cloak of Lorien", V 8; ours for the battle), a green
//             stone at its clasp (the Elessar, V 8; ours to show it here), dark hair, a short dark beard (ours), Andúril
//             a long bright blade. Carries the King's banner on the ship: black, the White Tree, seven stars and a crown
//             of mithril and gold (V 6; layout per research §4, Tolkien's drawing). Distinctive: the grey cloak with the
//             white star on his brow; the long bright sword.
//   ranger    a Ranger of the Grey Company: a dark grey hooded cloak, the hood over a helm (its dull steel rim shows at the
//             brow), a silver rayed-star brooch on the left shoulder (V 2), a spear, a bow slung on his back and a sword at
//             his hip; NO shield (the book is silent; three weapons already). "nothing that would catch the light".
//             v 0..3 (faces), token for the massed ranks.
//   gimli     Gimli: two-thirds of a man and broad, "a short shirt of steel rings", "a broad-bladed axe" (FotR II 3), a
//             long chestnut beard (colour ours), a plain iron-and-leather cap (ours; &head=hood for a Lórien hood instead).
//   legolas   Legolas: "clad in green and brown" (FotR II 2), the long bow of the Galadhrim, pale (ours), a "long white
//             knife" at his belt, a quiver on his back. Hair colour is NOT in the book: &hair=darkGold (default, ours),
//             gold (the films'), dark (most Sindar).
//   elladan / elrohir  Elrond's sons, alike: dark-haired, grey-eyed, bright mail under silver-grey cloaks (V 2), "stars on
//             their brow" (V 6): a silver fillet with a white star. Swords (ours: weapons unstated). Mounted and on foot.
//
//   CHARACTERS.hero.make(ctx, B, kit, rig, { kind, v, token, hair, head }) → f   (then Blocky.finish(rig, root) once)
//   CHARACTERS.hero.build(ctx, B, kit, rig)   the character sheet's figure (reads &kind= and the options below)
//   f.pose(p) / f.set(state) / f.gait(ph, amt, base) / f.follow / f.eyes / f.base as every Blocky figure.
//   f.tick(t)        call once a frame with the cycle time: the banner's flutter, the staff's glow pulse
//   f.gear({ sword: 'hand'|'hip', banner: 0..1 })   Aragorn and the twins: sword drawn or sheathed; Aragorn's banner
//                    (0 hidden, 0.01..1 unfurling; with it his sword goes to his hip). f.glow = 0..1 Gandalf's staff light.
//   f.ride = { offset, rootY }: riding, put f.root on the horse's seat pivot at (0, offset, 0) (horse.js: h.seat, 1.35 m)
//                    and pose with poses.ride (or anim.ride / rideRaise / gate / rideStrike).
//   f.anim.<name>(u or t) → a pose (bound to the figure; CHARACTERS.hero.anim.<name>(f, u or t) unbound). DUR in seconds.
//     stand(t)      at ease, breathing, glancing about
//     ready(t)      in guard (sword, axe, spear) / bow held ready
//     fight(u)      DUR.fight[kind]: aragorn, twins: a cut from over the right shoulder down onto the other man's shield at
//                   chest height about 1.0 m ahead; gimli: the same chop with the axe (0.8 m ahead); ranger: a spear thrust
//                   onto a shield about 1.6 m ahead; legolas: shoot (nock from the quiver, draw, loose at u 0.66); gandalf:
//                   the staff raised and swept forward, the light flaring (it strikes no one)
//     cheer(t)      weapon (staff, bow) raised high and shaken
//     tap(u)        3.0 s, the tap moment: gimli lifts his axe high; legolas draws and holds, then eases off (no loose);
//                   gandalf raises his staff (glow); aragorn raises Andúril; twins raise their swords; ranger lifts his spear
//     ride(t)       seated, at ease (gandalf: staff upright, left hand free on his thigh; twins: sword up)
//     rideRaise(u)  3.0 s: on horseback, the staff (sword) raised high and held
//     gate(t)       gandalf: the stand at the gate, on Shadowfax: the staff held up, still and firm (set f.glow ~0.7)
//     rideStrike(u) 1.6 s: twins, a stroke down from the saddle
//     banner(t)     aragorn: the King's banner held aloft in both hands (gear banner 1); call f.tick(t) for the flutter
//     fall(k)       ranger only, k 0..1 over 1.5 s → { pose, pitch, lift }: the toy-soldier topple onto his back; put pitch
//                   and lift on the Script state (Blocky f.set reads them). Close his eyes once he lies (f.eyes.scale.y 0.1).
//   Moving: Script.walk(points, ~1.2 m/s, f) the loose walk with the weapon kept; { base: () => ({ run: 1 }) } at 2.5-3 m/s
//     the run (Gimli ~2 m/s). The cloak's lower half swings with the legs, streams back at a run, and lies back over the
//     horse's croup when seated.
//
// On the sheet: &kind=gandalf|aragorn|ranger|gimli|legolas|elladan|elrohir, &v=0..3, &token=1, &hair=darkGold|gold|dark,
//   &head=cap|hood, &gear=banner|hip, &anim=<name> (looping in place), &anim=run (walk view), &horse=1 (on Shadowfax, or
//   a grey for the twins; needs view=pose), &yaw=, &p=af1:1.2 (try angles), &lineup=1&view=pose (all of them and a
//   Gondor man for scale), &glow=1.
(function () {
  'use strict';
  window.CHARACTERS = window.CHARACTERS || {};
  if (window.CHARACTERS.hero) return;
  const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const Q = new URLSearchParams(location.search);

  const COL = {
    eye: 0x2b1d16, steel: 0xc4ccd4, steelShade: 0x8a939c, dullSteel: 0x7a8088, leather: 0x5e3f28, boot: 0x4a3324,
    silver: 0xdfe3e8, gem: 0xf6faff, gold: 0xd9a92c, grip: 0x3a2a20, ash: 0xa88458, string: 0xeee6cc, fletch: 0xf2eee4,
    sable: 0x1c1c22, white: 0xeef0f2,
  };
  const HAIR = { darkGold: 0xb8893a, gold: 0xdcb65c, dark: 0x3a2a22 };

  // ---------- small geometry helpers ----------
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
  const ccw = (p) => (area(p) < 0 ? p.slice().reverse() : p);
  const geoOf = (arr) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return g; };
  // a flat slab from a 2D outline, th thick; map(u, v, w) → a point in the node's frame. sides false: faces only;
  // th 0 with one side: a single face (front: w > 0)
  function slab(rig, node, pts, th, color, map, o) {
    o = o || {};
    const P = ccw(pts), tris = THREE.ShapeUtils.triangulateShape(P.map(([x, y]) => new THREE.Vector2(x, y)), []), arr = [];
    const put = (a) => arr.push(a.x, a.y, a.z);
    for (let [a, b, c] of tris) {
      // earcut's winding isn't reliable from shape to shape: make every triangle counter-clockwise in (u, v)
      if ((P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]) < 0) { const t = b; b = c; c = t; }
      if (o.face !== -1) { put(map(P[a][0], P[a][1], th / 2)); put(map(P[b][0], P[b][1], th / 2)); put(map(P[c][0], P[c][1], th / 2)); }
      if (o.face !== 1) { put(map(P[a][0], P[a][1], -th / 2)); put(map(P[c][0], P[c][1], -th / 2)); put(map(P[b][0], P[b][1], -th / 2)); }
    }
    if (o.sides !== false && !o.face) for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length];
      const a = map(p[0], p[1], th / 2), b = map(q[0], q[1], th / 2), c = map(q[0], q[1], -th / 2), d = map(p[0], p[1], -th / 2);
      put(a); put(d); put(c); put(a); put(c); put(b);
    }
    rig.geo(node, geoOf(arr), color, o.skin);
  }
  // a star of n points, outer radius r1, inner r0, centred at (cx, cy), one point up
  const star = (n, r0, r1, cx, cy) => {
    const o = [];
    for (let i = 0; i < n * 2; i++) { const a = PI / 2 + i * PI / n, r = i % 2 ? r0 : r1; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return o;
  };

  // ---------- the kinds ----------
  // b: the Blocky spec. wpn: what's in the right hand. cloak: { col, hood 'up'|'down'|null, open, hem (metres off the
  // ground) }. seatLong: a long robe (the seated legs need covering to the ankle).
  const KINDS = {
    gandalf: {
      name: 'Gandalf the White', wpn: 'staff',
      note: 'white hair and beard, gleaming white robe and cloak, deep white brows, a plain white staff (ours), Glamdring at his side',
      b: { height: 1.8, heads: 2.9, shoulder: 1.1, waist: 0.72, hem: 1.5, skirt: 1, hair: 'blocks', beard: 'none',
        col: { robe: 0xf5f6f6, top: 0xf5f6f6, sleeve: 0xf0f1f1, hair: 0xf1eee6, skin: 0xefc6a6, belt: 0xa9b0b8, sandal: 0x8c7e70 } },
      cloak: { col: 0xd3d8de, hood: null, open: 0.95, hem: 0.06 }, seatLong: true,
    },
    aragorn: {
      name: 'Aragorn', wpn: 'sword',
      note: 'the Star of Elendil on his brow, a grey cloak over mail, Andúril, dark hair; the King\'s banner on the ship',
      b: { height: 1.9, heads: 3.0, shoulder: 1.12, waist: 0.7, hem: 1.28, skirt: 0.58, hair: 'blocks', beard: 'none',
        col: { robe: 0x838a92, top: 0x838a92, sleeve: 0x838a92, hair: 0x3b2b22, beard: 0x35271f, skin: 0xe6b996, pants: 0x4a4440, sandal: COL.boot, belt: COL.leather } },
      cloak: { col: 0x6c7178, hood: 'down', open: 1.05, hem: 0.34 },
    },
    ranger: {
      name: 'Ranger of the Grey Company', wpn: 'spear',
      note: 'a dark grey hooded cloak over a helm, a silver rayed-star brooch on the left shoulder, spear, bow and sword; no shield',
      b: { height: 1.82, heads: 2.95, shoulder: 1.1, waist: 0.72, hem: 1.3, skirt: 0.58, hair: 'none', beard: 'none',
        col: { robe: 0x4d5054, top: 0x48433d, sleeve: 0x4d5054, pants: 0x3a3836, sandal: 0x3c2c20, belt: 0x2e241c } },
      cloak: { col: 0x5d6066, hood: 'up', open: 0.9, hem: 0.28 },
    },
    gimli: {
      name: 'Gimli', wpn: 'axe',
      note: 'a short shirt of steel rings, a broad-bladed axe, a long chestnut beard (colour ours), an iron-and-leather cap (ours)',
      b: { height: 1.4, heads: 2.65, hip: 0.27, shoulder: 1.55, waist: 0.88, hem: 1.16, skirt: 0.62, seg: 0.42, hair: 'none', beard: 'none',
        col: { robe: 0x8a3e2a, top: 0x737a80, sleeve: 0x8a3e2a, skin: 0xeebf9c, pants: 0x5a4a3c, sandal: COL.boot } },
    },
    legolas: {
      name: 'Legolas', wpn: 'bow',
      note: 'clad in green and brown, the long bow of the Galadhrim, a long white knife; hair colour not in the book (&hair=)',
      b: { height: 1.86, heads: 3.0, shoulder: 1.0, waist: 0.66, hem: 1.22, skirt: 0.56, hair: 'blocks', beard: 'none',
        col: { robe: 0x4f7d3a, top: 0x6e4a2c, sleeve: 0x4f7d3a, skin: 0xf3d3b8, pants: 0x5c4530, sandal: 0x45301f, belt: 0x3e2a1c } },
    },
    elladan: {
      name: 'Elladan', wpn: 'sword',
      note: 'Elrond\'s son: dark hair, bright mail under a silver-grey cloak, a star on his brow (V 2, V 6); sword ours',
      b: { height: 1.88, heads: 3.0, shoulder: 1.06, waist: 0.68, hem: 1.25, skirt: 0.58, hair: 'blocks', beard: 'none',
        col: { robe: 0xd0d8df, top: 0xd0d8df, sleeve: 0xd0d8df, hair: 0x2e2420, skin: 0xf0cdb2, pants: 0x5b6270, sandal: 0x463c44, belt: 0x3a3a46 } },
      cloak: { col: 0x939eaa, hood: 'down', open: 1.05, hem: 0.34 },
    },
  };
  KINDS.elrohir = Object.assign({}, KINDS.elladan, { name: 'Elrohir', note: KINDS.elladan.note.replace('his brow', 'his brow') });
  // the Rangers' faces: hair, beard (block size or 0), skin
  const RANGERS = [
    { hair: 0x4a3426, beard: 0x45301f, bs: 1, skin: 0xe2b490 },
    { hair: 0x241c18, beard: 0x241c18, bs: 0, skin: 0xd9a882 },
    { hair: 0x77706a, beard: 0x8a847e, bs: 1.1, skin: 0xe8bc9a },
    { hair: 0x6a3a22, beard: 0x6a3a22, bs: 0.9, skin: 0xeec4a4 },
  ];

  // the figure's measurements (as Blocky.make works them out)
  function dims(f) {
    const S = f.spec, headH = f.H / S.heads, R = headH / 2, shHalf = S.shoulder * headH / 2, waistR = shHalf * S.waist, chestR = shHalf * 0.92;
    const hipY = f.hipY, tl = f.chinY - hipY, armR = Math.max(0.035, shHalf * 0.24), ua = tl * 0.5, fa = tl * 0.45, hs = R * 0.55;
    const hemR = waistR * S.hem, sk = S.skirt;
    const rAt = (prof, y) => { for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; if (y <= y0 && y >= y1) return r0 + (r1 - r0) * (y0 - y) / Math.max(1e-6, y0 - y1); } return prof[prof.length - 1][0]; };
    const robeProf = sk < 1 ? [[waistR * 0.98, 0.03], [waistR * 1.08, -0.06], [hemR, -hipY * sk]]
      : [[waistR * 0.98, 0.03], [waistR * 1.08, -0.06], [(waistR + hemR) * 0.55, -hipY * 0.5], [hemR, -hipY + 0.03]];
    const tprof = [[R * 0.32, tl + 0.02], [shHalf * 0.62, tl * 0.99], [shHalf * 0.92, tl * 0.9], [chestR, tl * 0.55], [waistR, 0.0], [waistR * 0.95, -0.04]];
    return { R, headH, shHalf, waistR, chestR, hipY, tl, armR, ua, fa, hs, hemR, sk, robeR: (y) => rAt(robeProf, y), torsoR: (y) => rAt(tprof, y) };
  }
  // every pivot back at rest, so the pieces added after Blocky.make bind in the built pose
  function rest(f) {
    for (const n of [f.torso, f.head, f.skirt].concat(f.legs, f.knees, f.arms, f.elbows)) n.rotation.set(0, 0, 0);
    f.hips.position.y = f.hipY;
    f.root.updateMatrixWorld(true);
  }

  // ---------- clothes ----------
  // the cloak: a short yoke over the shoulders (open at the throat) and the cape behind, from shoulder blade to shoulder
  // blade, flaring to the hem. The cape's top half rides on the torso, its lower half on its own pivot (low) at the
  // waist, which swings with the legs, streams back at a run and lies back over a horse's croup.
  function cloak(rig, f, d, o, token) {
    const { R, tl, hipY, shHalf, waistR } = d;
    const low = rig.node(f.torso, 0, 0.02, 0), segs = token ? 5 : 7;
    const hemY = -hipY + o.hem, open = o.open;
    // the yoke round the shoulders, closed at the throat (the clasp)
    const yoke = [[shHalf * 0.72, tl * 1.06], [shHalf * 1.16, tl * 0.98], [shHalf * 1.3, tl * 0.89]];
    rig.lathe(f.torso, yoke, segs, o.col, { phi0: 0.22, phiLen: TAU - 0.44 });
    // the cloak from the shoulders to the hem, wide enough that the arms hang inside it, open at the front; its top
    // half on the torso, the lower half on `low`
    const bell = Math.max(shHalf * 1.36, d.hemR * 1.15 + 0.1, 0.4 * f.H / 1.85);
    d.bellR = bell;
    const prof = [[shHalf * 1.24, tl * 0.95], [shHalf * 1.38, tl * 0.78], [shHalf * 1.42, tl * 0.4], [bell * 0.98, 0.0], [bell, -hipY * 0.45], [bell * 1.04, hemY]];
    const base = f.hipY + 0.02;
    const skin = (x, y) => { const w = smooth((base + 0.12 - y) / 0.3); return [[f.torso, 1 - w], [low, w]]; };
    rig.lathe(f.torso, prof, token ? 5 : 7, o.col, { phi0: open, phiLen: TAU - 2 * open, skin });
    // the inside, a shade darker (seen past the front edges)
    if (!token) rig.lathe(f.torso, prof.slice(1).map(([r, y]) => [r * 0.985, y]), 5, new THREE.Color(o.col).multiplyScalar(0.72).getHex(),
      { phi0: TAU - open, phiLen: -(TAU - 2 * open), skin });
    return low;
  }
  // a hood lying down on the shoulders behind the neck
  function hoodDown(rig, f, d, col) {
    const { R, tl, shHalf } = d;
    rig.lathe(f.torso, [[R * 0.78, tl + 0.12], [R * 1.02, tl + 0.04], [shHalf * 0.98, tl * 0.92]], 6, new THREE.Color(col).multiplyScalar(0.94).getHex(),
      { phi0: PI - 1.25, phiLen: 2.5 });
  }
  // a hood up over the head (a full cap, then open at the face), over a helm whose dull rim shows at the brow
  function hoodUp(rig, f, d, col, token) {
    const { R } = d;
    if (!token) rig.lathe(f.head, [[R * 1.06, R * 0.52], [R * 1.08, R * 0.34]], 4, COL.dullSteel, { phi0: -0.46, phiLen: 0.92 });
    const n = token ? 5 : 7;
    rig.piece(f.head, new THREE.SphereGeometry(1, n, 2, 0, TAU, 0, 1.05), col, 0, R * 0.12, -R * 0.06, { s: [R * 1.22, R * 1.28, R * 1.24] });
    rig.piece(f.head, new THREE.SphereGeometry(1, n, token ? 2 : 3, PI * 0.72, PI * 1.56, 1.05, 1.3), col, 0, R * 0.12, -R * 0.06, { s: [R * 1.22, R * 1.28, R * 1.24] });
    // the hood's point lying down the back of the head
    if (!token) rig.lock(f.head, V(0, R * 0.8, -R * 0.75), V(0, R * 0.05, -R * 1.42), R * 0.42, col, 0, 0.7, 4);
  }
  // a fillet round the brow with a jewel at the front (the Star of Elendil; the twins' stars)
  function fillet(rig, f, d, gem) {
    const { R } = d;
    rig.lathe(f.head, [[R * 0.97, R * 0.42], [R * 0.98, R * 0.3]], 5, COL.silver, { phi0: -0.68, phiLen: 1.36, s: [1, 1, 0.97] });
    const z = R * 0.92, y = R * 0.37;
    if (gem === 'star') slab(rig, f.head, star(4, 0.026, 0.085, 0, 0), 0.03, COL.gem, (u, v, w) => V(u, y + v, z + 0.016 + w), { sides: true });
    else rig.piece(f.head, new THREE.OctahedronGeometry(1, 0), COL.gem, 0, y, z + 0.02, { s: [0.055, 0.07, 0.04] });
  }
  // long hair falling behind (on a pivot at the head's that follows its turn, but never swings back into the shoulders)
  function longHair(rig, f, d, col, len) {
    const { R } = d, hp = f.head.position, n = rig.node(f.torso, hp.x, hp.y, hp.z);
    const c2 = new THREE.Color(col).multiplyScalar(0.92).getHex();
    rig.ball(n, len > 0.8 ? rig.sphere(6, 4) : rig.sphere(5, 3), c2, R, 0, -R * (0.35 + len * 0.3), -R * 0.52, [1.0, 0.55 + len * 0.45, 0.58], [0.12, PI / 6, 0]);
    return n;
  }
  // the seated skirt: when riding, the robe (or mail coat) is hidden and these show instead: the cloth over each thigh, a
  // flap behind over the horse's back, and (a long robe) a panel hanging from each knee
  function seated(rig, f, d, col, long) {
    const { hipY, waistR, R } = d, legR = waistR * 0.26;
    const nodes = [];
    for (let i = 0; i < 2; i++) {
      const n = rig.node(f.legs[i], 0, 0, 0);
      rig.limb(n, V(0, 0.06, -0.01), V(0, -hipY * 0.5 - 0.02, 0.01), legR * 2.2, legR * 1.9, col, 5, false, 0.95);
      nodes.push(n);
      if (long) {
        const k = rig.node(f.knees[i], 0, 0, 0);
        rig.limb(k, V(0, 0.04, 0), V(0, -hipY * 0.5 + R * 0.16, 0.01), legR * 1.9, legR * 2.5, col, 5, true, 0.75);
        nodes.push(k);
      }
    }
    return nodes;
  }
  function boots(rig, f, d, col) {
    const { hipY, waistR } = d;
    for (const kn of f.knees) rig.limb(kn, V(0, -hipY * 0.5 + 0.12, 0), V(0, -hipY * 0.5 + 0.03, 0), waistR * 0.3, waistR * 0.3, col, 5, true);
  }
  // a sword: a straight blade of flattened diamond section to a point, a cross guard, grip and pommel
  // (frame: +y along the blade from the fist; edges along ±z, flats ±x)
  function sword(rig, node, o) {
    const g = 0.065, tipL = o.w * 3;
    const flat = (a, b, ra, rb) => rig.geo(node, rig.limbGeo(a, b, ra, rb, 4, true, 0.4).rotateY(PI / 2), o.blade);
    flat(V(0, g, 0), V(0, g + o.L - tipL, 0), o.w, o.w * 0.85);
    flat(V(0, g + o.L - tipL, 0), V(0, g + o.L, 0), o.w * 0.85, 0.001);
    rig.box(node, o.guardC || COL.silver, 0.04, 0.035, o.guard, 0, g, 0);
    rig.limb(node, V(0, -0.08, 0), V(0, g - 0.016, 0), 0.02, 0.02, o.grip || COL.grip, 4, true);
    rig.ball(node, rig.sphere(5, 3), o.guardC || COL.silver, 0.032, 0, -0.1, 0);
  }
  // a sheathed sword: the hilt above, the scabbard below (frame: +y up the hilt)
  function sheathed(rig, node, o) {
    rig.box(node, o.guardC || COL.silver, 0.034, 0.03, o.guard * 0.9, 0, 0, 0);
    rig.limb(node, V(0, 0.015, 0), V(0, 0.12, 0), 0.019, 0.019, o.grip || COL.grip, 4, true);
    rig.ball(node, rig.sphere(4, 2), o.guardC || COL.silver, 0.032, 0, 0.135, 0);
    rig.limb(node, V(0, -0.015, 0), V(0, -o.S, 0), o.w * 1.15, o.w * 0.9, o.sheath, 4, false, 0.55);
  }
  // the King's banner (V 6; research §4's blocky version): on a black pole with a silver point, a black flag flying out
  // to the figure's right, on it the White Tree in blossom with a crown above and seven stars about. The flag is five
  // columns, each a pivot, so it bends and ripples (f.tick); col[0] scales for the unfurling.
  const FW = 1.36, FH = 1.08, NC = 5;
  function banner(rig, f, d) {
    const node = rig.node(f.hands[1], 0, -d.hs * 0.1, 0), k = f.H / 1.9;
    rig.limb(node, V(0, -1.5 * k, 0), V(0, 1.75, 0), 0.026, 0.024, 0x2a2a30, 5, true);
    rig.ball(node, rig.sphere(5, 3), COL.silver, 0.04, 0, 1.76, 0);
    rig.lock(node, V(0, 1.78, 0), V(0, 2.0, 0), 0.04, COL.silver, 0, 0.5, 4);
    const y0 = 1.7 - FH / 2, cw = FW / NC, cols = [];
    let parent = node;
    for (let i = 0; i < NC; i++) { const c = rig.node(parent, i === 0 ? -0.03 : -cw, i === 0 ? y0 : 0, 0); cols.push(c); parent = c; }
    node.updateWorldMatrix(true, false);
    const inv = node.matrixWorld.clone().invert(), tv = V(0, 0, 0);
    const skin = (x, y, z) => {
      tv.set(x, y, z).applyMatrix4(inv);
      // rigid hinged panels: each point rides on one column (a blend would bend the device off the cloth)
      return [[cols[Math.floor(clamp((-0.03 - tv.x) / cw, 0, NC - 0.001))], 1]];
    };
    const panel = (i) => () => [[cols[i], 1]];
    // the flag in (u along the fly from the pole, v up), z out of the face
    const at = (u, v, w) => V(-0.03 - u, y0 + v, w);
    const quads = [];
    for (let i = 0; i < NC; i++) quads.push([[i * cw, -FH / 2], [(i + 1) * cw, -FH / 2], [(i + 1) * cw, FH / 2], [i * cw, FH / 2]]);
    quads.forEach((q, i) => slab(rig, node, q, 0.012, COL.sable, at, { skin: panel(i), sides: false }));
    // the device, on both faces
    const uc = FW * 0.52, sh = [];
    const add = (pts, col) => sh.push([pts.map(([a, b]) => [uc + a, b]), col]);
    add([[-0.042, -0.43], [0.042, -0.43], [0.026, 0.16], [-0.026, 0.16]], COL.white);
    for (const s of [-1, 1]) {
      add([[0, -0.43], [s * 0.15, -0.47], [s * 0.035, -0.34]], COL.white);
      for (const [v, L, a] of [[-0.2, 0.27, 0.85], [-0.04, 0.22, 0.75], [0.09, 0.15, 0.6]]) {
        const dx = Math.sin(a) * L * s, dy = Math.cos(a) * L, w = 0.022;
        add([[0, v - w], [dx + s * w * 0.6, v + dy - w], [dx - s * w * 0.4, v + dy + w * 0.6], [0, v + w * 1.6]], COL.white);
        add(star(3, 0.026, 0.044, dx, v + dy + 0.02), COL.white);
      }
    }
    add(star(3, 0.026, 0.046, 0, 0.19), COL.white);
    add([[-0.12, 0.25], [0.12, 0.25], [0.125, 0.3], [0.14, 0.38], [0.07, 0.32], [0, 0.4], [-0.07, 0.32], [-0.14, 0.38], [-0.125, 0.3]], COL.silver);
    add([[-0.12, 0.25], [0.12, 0.25], [0.122, 0.275], [-0.122, 0.275]], COL.gold);
    for (let i = 0; i < 7; i++) {
      const a = (165 - i * 25) * PI / 180;
      add(star(5, 0.021, 0.05, Math.cos(a) * 0.43, 0.02 + Math.sin(a) * 0.43), COL.gem);
    }
    for (const [pts, col] of sh) {
      // (u runs along -x, which mirrors the outline: the front face is slab's -1 side)
      slab(rig, node, pts, 0, col, (u, v) => at(u, v, 0.016), { skin, face: -1 });
      slab(rig, node, pts, 0, col, (u, v) => at(u, v, -0.016), { skin, face: 1 });
    }
    return { node, cols };
  }
  // a bow: two limbs that bend, a string whose middle follows the drawing hand, an arrow shown on the string while drawn
  // (frame: y along the stave, +z the back of the bow toward the target, the string on the -z side); from the castle siege
  function bow(rig, f, d, o) {
    const node = rig.node(f.hands[0], 0, -d.hs * 0.1, 0);
    const top = rig.node(node, 0, 0.05, 0), bot = rig.node(node, 0, -0.05, 0), nock = rig.node(node, 0, 0, -o.brace);
    const arrow = rig.node(nock, 0.026, 0, 0);
    for (const [nd, s] of [[top, 1], [bot, -1]]) {
      const spine = [], radii = [];
      for (let i = 0; i < 3; i++) { const t = i / 2; spine.push(V(0, s * t * o.limb, -o.brace * 0.9 * t * t)); radii.push(lerp(0.027, 0.013, t)); }
      rig.geo(nd, window.Blocky.sweep(spine, radii, 3, PI / 2), o.col);
    }
    rig.limb(node, V(0, -0.09, 0), V(0, 0.09, 0), 0.031, 0.031, o.grip, 4, true);
    node.updateWorldMatrix(true, false);
    const inv = node.matrixWorld.clone().invert(), tv = V(0, 0, 0);
    const skin = (x, y, z) => { tv.set(x, y, z).applyMatrix4(inv); return [[tv.y > 0.3 ? top : tv.y < -0.3 ? bot : nock, 1]]; };
    const tipT = V(0, o.limb + 0.05, -o.brace * 0.9), tipB = V(0, -o.limb - 0.05, -o.brace * 0.9), mid = V(0, 0, -o.brace);
    rig.geo(node, rig.limbGeo(tipT, mid, 0.009, 0.009, 3, true), COL.string, skin);
    rig.geo(node, rig.limbGeo(mid, tipB, 0.009, 0.009, 3, true), COL.string, skin);
    rig.limb(arrow, V(0, 0, 0), V(0, 0, 0.76), 0.012, 0.012, COL.ash, 3, true);
    rig.limb(arrow, V(0, 0, 0.75), V(0, 0, 0.87), 0.026, 0.003, COL.steel, 3, true);
    rig.box(arrow, o.fletch || COL.fletch, 0.07, 0.014, 0.14, 0, 0, 0.1);
    return { node, top, bot, nock, arrow, brace: o.brace };
  }
  // a quiver on the back, its mouth over the right shoulder, the fletchings showing
  function quiver(rig, f, d, col, fletch) {
    const { tl, chestR } = d, z = -chestR - 0.07;
    const a = V(-0.1, tl * 1.02, z - 0.02), b = V(0.12, tl * 0.25, z);
    rig.limb(f.torso, b, a, 0.055, 0.065, col, 5, false);
    rig.box(f.torso, fletch, 0.08, 0.09, 0.08, a.x - 0.02, a.y + 0.04, a.z - 0.01, [0, 0.4, 0.35]);
  }
  // a bow slung across the back, string outward (static)
  function slungBow(rig, f, d, col) {
    const { tl } = d, z = -d.bellR - 0.035, spine = [], radii = [];
    for (let i = 0; i <= 4; i++) { const t = i / 2 - 1; spine.push(V(t * 0.5, tl * 0.48 + t * 0.6, z - 0.06 * (1 - t * t))); radii.push(lerp(0.024, 0.013, Math.abs(t))); }
    rig.geo(f.torso, window.Blocky.sweep(spine, radii, 3, PI / 2), col);
    rig.limb(f.torso, spine[0], spine[4], 0.008, 0.008, COL.string, 3, true);
  }

  // ---------- poses ----------
  const O = (...a) => Object.assign({}, ...a);
  const STANCE = { lf0: 0.3, k0: 0.24, lf1: -0.22, k1: 0.12, lo0: 0.09, lo1: 0.09 };
  const RIDE_LF = 0.78, RIDE_K = 0.6, RIDE_LO = 0.5, SEAT = 0.06;
  const RIDE = { lf0: RIDE_LF, lf1: RIDE_LF, k0: RIDE_K, k1: RIDE_K, lo0: RIDE_LO, lo1: RIDE_LO, lean: 0.02, hx: 0.02 };
  const LIE = { af0: 0.12, e0: 0.15, ao0: 0.3, at0: 0, af1: 0.1, e1: 0.1, ao1: 0.25, at1: 0, hx: 0, hy: 0, hz: 0, lean: 0, twist: 0, roll: 0,
    lf0: 0, lf1: 0, k0: 0, k1: 0, lo0: 0.08, lo1: 0.08 };
  // per weapon: stand (the base), ready, raise, hit, cheer, tap, ride (seated arms), rideTap
  const W = {
    staff: {
      stand: { af0: 0.08, ao0: 0.16, e0: 0.32, af1: 0.42, ao1: 0.06, e1: 0.95, hx: 0.05 },
      // the staff lifted high, the left hand open and low before him, the head up
      tap: { af1: 2.55, e1: 0.55, ao1: 0.22, at1: 0.1, af0: 0.55, e0: 0.25, ao0: 0.32, at0: -0.3, hx: -0.18, lean: -0.04 },
      ready: { af1: 1.2, e1: 1.2, ao1: 0.2, af0: 0.4, e0: 0.3, ao0: 0.3, hx: -0.02 },
      raise: { af1: 2.6, e1: 0.4, ao1: 0.25, af0: 0.55, e0: 0.25, ao0: 0.32, at0: -0.3, hx: -0.16, lean: -0.05 },
      hit: { af1: 1.45, e1: 0.15, ao1: 0.08, af0: 0.4, e0: 0.3, ao0: 0.32, lean: 0.12, hx: 0.0, lf0: 0.28, k0: 0.2, lf1: -0.18 },
      cheer: { af1: 2.75, e1: 0.3, ao1: 0.25, af0: 2.3, e0: 0.4, ao0: 0.35, hx: -0.28, lean: -0.05 },
      ride: { af1: 0.5, e1: 0.9, ao1: 0.1, af0: 0.45, e0: 0.55, ao0: 0.2, at0: 0.25 },
      rideTap: { af1: 2.5, e1: 0.5, ao1: 0.24, af0: 0.65, e0: 0.25, ao0: 0.35, at0: -0.3, hx: -0.14, lean: -0.03 },
      // the gate: the staff held up before him, firm; the left hand on his thigh
      gate: { af1: 2.05, e1: 0.75, ao1: 0.2, at1: 0.05, af0: 0.42, e0: 0.6, ao0: 0.2, at0: 0.3, hx: -0.04, lean: 0.02 },
    },
    sword: {
      // Andúril held low and forward in the right hand, the left hand easy
      stand: { af1: 0.2, e1: 0.45, ao1: 0.2, at1: 0.0, af0: 0.08, e0: 0.3, ao0: 0.14, hx: 0.04 },
      ready: O(STANCE, { twist: -0.2, lean: 0.08, af1: 0.75, e1: 1.25, ao1: 0.3, at1: -0.1, af0: 0.45, e0: 0.7, ao0: 0.3, hx: -0.04, hy: 0.15 }),
      raise: O(STANCE, { twist: -0.3, lean: -0.04, af1: 2.3, e1: 0.95, ao1: 0.75, at1: 0.35, af0: 0.5, e0: 0.7, ao0: 0.32, hx: -0.12, hy: 0.15 }),
      hit: O(STANCE, { lf0: 0.42, k0: 0.4, twist: 0.2, lean: 0.26, af1: 1.3, e1: 0.15, ao1: 0.06, at1: 0.12, af0: 0.3, e0: 0.6, ao0: 0.3, hx: 0.06, hy: -0.1 }),
      cheer: { af1: 2.85, e1: 0.2, ao1: 0.3, af0: 1.2, e0: 1.0, ao0: 0.45, at0: 0.6, hx: -0.28, lean: -0.05 },
      tap: { af1: 2.95, e1: 0.06, ao1: 0.14, at1: 0, af0: 0.15, e0: 0.3, ao0: 0.3, hx: -0.3, lean: -0.05 },
      ride: { af1: 0.5, e1: 1.1, ao1: 0.12, af0: 0.62, e0: 0.75, ao0: 0.12 },
      rideTap: { af1: 2.9, e1: 0.1, ao1: 0.16, af0: 0.62, e0: 0.75, ao0: 0.12, hx: -0.26 },
      rideUp: { af1: 2.2, e1: 1.05, ao1: 0.8, at1: 0.2, twist: 0.3, hy: -0.14, hz: 0.06, lean: -0.03, af0: 0.62, e0: 0.75, ao0: 0.12 },
      rideDown: { af1: 0.95, e1: 0.15, ao1: 0.05, twist: -0.3, hy: -0.08, lean: 0.08, af0: 0.62, e0: 0.75, ao0: 0.12 },
      // the King's banner held aloft: the right fist above the head, the left at the chest, both on the pole
      banner: { af1: 2.5, e1: 0.45, ao1: 0.3, at1: 0, af0: 0.1, e0: 0.35, ao0: 0.18, at0: 0, twist: -0.1, hx: -0.16, hy: -0.15 },
    },
    spear: {
      stand: { af1: 0.42, e1: 1.0, ao1: 0.08, af0: 0.08, e0: 0.3, ao0: 0.14, hx: 0.04 },
      // the spear levelled over the left hand, the right fist at the shoulder
      ready: O(STANCE, { lean: 0.16, twist: -0.35, af1: 1.6, e1: 1.25, ao1: 0.5, af0: 1.05, e0: 0.7, ao0: 0.1, at0: 0.3, hx: -0.12, hy: 0.3 }),
      raise: O(STANCE, { lean: 0.08, twist: -0.5, af1: 1.6, e1: 1.6, ao1: 0.6, af0: 1.0, e0: 0.8, ao0: 0.1, at0: 0.3, hx: -0.1, hy: 0.35 }),
      hit: O(STANCE, { lf0: 0.45, k0: 0.45, lean: 0.34, twist: -0.1, af1: 1.55, e1: 0.3, ao1: 0.3, af0: 1.15, e0: 0.4, ao0: 0.05, at0: 0.3, hx: -0.22, hy: 0.1 }),
      cheer: { af1: 2.8, e1: 0.2, ao1: 0.3, af0: 1.4, e0: 0.8, ao0: 0.4, hx: -0.28, lean: -0.05 },
      tap: { af1: 2.7, e1: 0.25, ao1: 0.2, af0: 0.12, e0: 0.3, ao0: 0.2, hx: -0.2, lean: -0.03 },
      ride: { af1: 0.5, e1: 1.0, ao1: 0.1, af0: 0.62, e0: 0.75, ao0: 0.12 },
      rideTap: { af1: 2.7, e1: 0.25, ao1: 0.2, af0: 0.62, e0: 0.75, ao0: 0.12, hx: -0.2 },
      lie: O(LIE, { af1: 0.08, e1: 0.15, ao1: 0.2 }),
    },
    axe: {
      // the axe held upright at his side, its head by his shoulder
      stand: { af0: 0.1, e0: 0.35, ao0: 0.2, af1: 0.42, e1: 1.15, ao1: 0.2, at1: 0.0, hx: 0.0, lo0: 0.07, lo1: 0.07 },
      ready: O(STANCE, { twist: -0.22, lean: 0.1, af0: 0.5, e0: 0.9, ao0: 0.3, af1: 0.75, e1: 1.3, ao1: 0.32, at1: -0.1, hx: -0.04, hy: 0.15 }),
      raise: O(STANCE, { twist: -0.3, lean: -0.04, af0: 0.5, e0: 0.9, ao0: 0.3, af1: 2.35, e1: 0.85, ao1: 0.8, at1: 0.35, hx: -0.14, hy: 0.15 }),
      hit: O(STANCE, { lf0: 0.42, k0: 0.4, twist: 0.18, lean: 0.28, af0: 0.42, e0: 0.8, ao0: 0.3, af1: 1.35, e1: 0.12, ao1: 0.06, at1: 0.15, hx: 0.06, hy: -0.1 }),
      cheer: { af1: 2.85, e1: 0.25, ao1: 0.35, at1: 0, af0: 1.6, e0: 0.8, ao0: 0.5, hx: -0.3, lean: -0.06 },
      // the tap moment: the axe lifted high in both hands
      tap: { af1: 2.75, e1: 0.35, ao1: 0.25, af0: 2.7, e0: 0.5, ao0: -0.05, at0: 0.2, hx: -0.3, lean: -0.08 },
      ride: { af1: 0.5, e1: 1.15, ao1: 0.2, af0: 0.62, e0: 0.75, ao0: 0.12 },
      rideTap: { af1: 2.75, e1: 0.35, ao1: 0.25, af0: 0.62, e0: 0.75, ao0: 0.12 },
    },
    bow: {
      stand: { af0: 0.5, e0: 1.45, ao0: 0.24, at0: -0.2, af1: 0.08, ao1: 0.14, e1: 0.3, hx: 0.04 },
      ready: { af0: 0.9, e0: 0.9, ao0: 0.2, at0: -0.1, af1: 0.4, e1: 1.1, ao1: 0.2, hx: -0.02, hy: 0.2, twist: -0.25 },
      // an arrow from the quiver over the right shoulder
      reach: { af1: 2.5, e1: 2.25, ao1: 0.45, at1: 0.2, hy: -0.2, twist: -0.1 },
      nock: { twist: -0.7, lean: 0, hy: 0.28, hx: 0.3, af0: 1.37, at0: 0.04, ao0: -0.18, e0: 0, af1: -0.12, at1: 1.14, ao1: 1.43, e1: 1.73, lf0: 0.1, lf1: -0.06 },
      draw: { twist: -1.05, lean: -0.06, hy: 0.89, af0: 1.62, at0: 0, ao0: 0.09, e0: 0, af1: 0.12, at1: 0.57, ao1: 1.79, e1: 2.1, hx: 0.1, lf0: 0.2, lf1: -0.16, k0: 0.08, lo0: 0.1, lo1: 0.1 },
      loose: { twist: -1.05, lean: -0.06, hy: 0.89, af0: 1.62, at0: 0, ao0: 0.09, e0: 0, af1: -0.15, at1: 0.0, ao1: 2.0, e1: 1.1, hx: 0.1, lf0: 0.2, lf1: -0.16, k0: 0.08, lo0: 0.1, lo1: 0.1 },
      cheer: { af0: 2.8, e0: 0.2, ao0: 0.3, af1: 2.3, e1: 0.5, ao1: 0.4, hx: -0.3, lean: -0.06 },
      ride: { af0: 0.62, e0: 0.9, ao0: 0.2, af1: 0.5, e1: 0.9, ao1: 0.12 },
      rideTap: { af0: 2.7, e0: 0.2, ao0: 0.3, af1: 0.5, e1: 0.9, ao1: 0.12, hx: -0.2 },
    },
  };
  const DUR = { fight: { gandalf: 1.8, aragorn: 1.2, elladan: 1.2, elrohir: 1.2, gimli: 1.2, ranger: 1.3, legolas: 2.8 },
    tap: 3.0, rideRaise: 3.0, rideStrike: 1.6, fall: 1.5 };
  const FALL_LIFT = 0.3;

  // ---------- the run: longer strides with a moment off the ground, the weapon kept ----------
  function runPose(f, ph, amt, base) {
    const p = window.FigureKit.P(O(f.base, base || {})), b = O(p);
    const q = ph * 0.62, s = Math.sin(q), A = 0.6 * amt;
    const leg = (u) => [A * Math.sin(u), amt * (0.2 + 1.25 * Math.max(0, Math.cos(u)) + 0.15 * Math.max(0, -Math.cos(u)))];
    const [l0, k0] = leg(q), [l1, k1] = leg(q + PI);
    p.lf0 = l0; p.k0 = k0; p.lf1 = l1; p.k1 = k1;
    p.y = 0.04 * amt * (0.5 - 0.5 * Math.cos(2 * q));
    p.lean = b.lean + 0.2 * amt; p.twist = b.twist + 0.12 * s * amt; p.roll = b.roll + 0.03 * Math.cos(q) * amt;
    p.hx = b.hx - 0.16 * amt + 0.05 * Math.sin(2 * q + 0.6) * amt;
    if (f.wpn === 'bow') { p.af0 = b.af0 - 0.2 * s * amt; p.af1 = lerp(b.af1, 0.25, amt) + 0.8 * s * amt; p.e1 = lerp(b.e1, 1.4, amt); }
    else if (f.wpn === 'staff' || f.wpn === 'spear' || f.wpn === 'axe') { p.af1 = b.af1 + 0.2 * s * amt; p.af0 = lerp(b.af0, 0.2, amt) - 0.7 * s * amt; p.e0 = lerp(b.e0, 1.3, amt); }
    else { p.af1 = b.af1 + 0.3 * s * amt; p.af0 = lerp(b.af0, 0.2, amt) - 0.7 * s * amt; p.e0 = lerp(b.e0, 1.3, amt); }
    p.wk = amt;
    return p;
  }

  // ---------- the figure ----------
  function make(ctx, B, kit, rig, o) {
    o = o || {};
    const kind = KINDS[o.kind] ? o.kind : 'gandalf', K = KINDS[kind], wpn = K.wpn;
    const token = !!o.token && kind === 'ranger';
    const vi = ((o.v | 0) % 4 + 4) % 4, rv = RANGERS[vi];
    const spec = O({ preset: 'man', mantle: false, hat: 'none', staff: 'none', seg: 0.45 }, K.b, { col: O(K.b.col) });
    if (kind === 'ranger') spec.col.skin = rv.skin;
    if (kind === 'legolas') spec.col.hair = HAIR[o.hair] || (typeof o.hair === 'number' ? o.hair : HAIR.darkGold);
    let f;
    if (token) {
      // the token borrows the kit figure's pivots, pose and walk, but none of its pieces (dwarves.js's way)
      f = B.make(kit, kit.makeRig(), O(spec, { hair: 'none' }));
      rig.root.add(f.root);
      f.seed = rig.figures.length * 2.3 + 0.7;
      rig.figures.push(f);
      f.rig = rig;
      rest(f);
      f.range = [rig.pieces.length, 0];
    } else {
      f = B.make(kit, rig, spec);
      rest(f);
    }
    f.kind = kind; f.wpn = wpn; f.token = token;
    const d = dims(f), { R, tl, hipY, shHalf, waistR, chestR, armR, ua, fa, hs } = d;
    const C = O(window.Blocky.COL, spec.col);
    const parts = {};

    if (token) tokenBody(rig, f, d, C);
    // ---- the body's dress ----
    if (kind === 'gandalf') {
      // brows: two white blocks over the eyes ("the eyes under his deep brows were bright")
      for (const s of [-1, 1]) rig.box(f.head, C.hair, R * 0.4, R * 0.13, R * 0.2, s * R * 0.37, R * 0.2, R * 0.86, [-0.2, s * 0.35, s * -0.18]);
      parts.nape = longHair(rig, f, d, C.hair, 1.0);
      // the long white beard: the jaw and moustache on the head, the long beard on a pivot that turns with the head
      const BC = 0xeee8da;
      rig.ball(f.head, rig.sphere(6, 3), BC, R * 0.72, 0, -R * 0.55, R * 0.42, [1.2, 0.8, 0.82]);
      const hp = f.head.position, bN = rig.node(f.torso, hp.x, hp.y, hp.z);
      const p0 = V(0, -R * 0.82, R * 0.6), p1 = V(0, tl * 0.5 - hp.y, chestR + 0.075), p2 = V(0, tl * 0.12 - hp.y, waistR + 0.085);
      rig.limb(bN, p0, p1, R * 0.64, R * 0.46, BC, 6, false, 0.55);
      rig.lock(bN, p1, p2, R * 0.46, new THREE.Color(BC).multiplyScalar(0.95).getHex(), 0.02, 0.6, 5);
      parts.beard = bN;
      parts.low = cloak(rig, f, d, K.cloak);
      parts.seat = seated(rig, f, d, C.robe, true);
      // Glamdring at his left side, sheathed: a pale hilt "cold and white", a grey-blue scabbard
      parts.scab = rig.node(f.hips, waistR * 0.95, 0.03, waistR * 0.62);
      sheathed(rig, parts.scab, { guard: 0.2, w: 0.04, S: 0.42, sheath: 0x6a7480, guardC: 0xe8eef4, grip: 0xc9d3dc });
      parts.scab.rotation.set(0.05, 0, 0.16);
      // the white staff (ours): a plain staff with a rounded head, taller than he is
      const st = rig.node(f.hands[1], 0, -0.02, 0.03), k = f.H / 1.78;
      rig.limb(st, V(0, -0.98 * k, 0), V(0, 0.88 * k, 0), 0.024, 0.027, 0xe2d6bc, 5);
      rig.ball(st, rig.sphere(6, 4), 0xece4d0, 0.05, 0, 0.92 * k, 0, [1, 1.25, 1]);
      parts.staff = st; f.staff = st;
      // the light at the head of the staff (a sprite; off unless f.glow > 0)
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 1, 32, 32, 31);
      gr.addColorStop(0, 'rgba(255,255,250,1)'); gr.addColorStop(0.25, 'rgba(250,250,240,0.55)'); gr.addColorStop(1, 'rgba(240,244,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      spr.position.set(0, 0.94 * k, 0); spr.scale.setScalar(0.6); spr.visible = false;
      st.add(spr); parts.glowS = spr;
    } else if (kind === 'aragorn' || kind === 'elladan' || kind === 'elrohir') {
      const twin = kind !== 'aragorn';
      parts.nape = longHair(rig, f, d, C.hair, 0.45);
      if (!twin) rig.ball(f.head, rig.sphere(5, 3), C.beard, R * 0.56, 0, -R * 0.66, R * 0.44, [1.04, 0.62, 0.7]);
      fillet(rig, f, d, twin ? 'star' : 'gem');
      // the mail's darker lip at the hem, boots, bracers
      rig.lathe(f.skirt, [[d.robeR(-hipY * d.sk + 0.03) * 1.02, -hipY * d.sk + 0.035], [d.robeR(-hipY * d.sk) * 1.03, -hipY * d.sk - 0.005]], 6, new THREE.Color(C.robe).multiplyScalar(0.7).getHex());
      boots(rig, f, d, C.sandal);
      parts.low = cloak(rig, f, d, K.cloak);
      hoodDown(rig, f, d, K.cloak.col);
      // the clasp at the throat: the green Elessar for Aragorn (V 8, ours here), silver for the twins
      rig.piece(f.torso, new THREE.OctahedronGeometry(1, 0), twin ? COL.silver : 0x3fa86a, 0, tl * 0.93, d.torsoR(tl * 0.93) + 0.03, { s: [0.04, 0.05, 0.03] });
      parts.seat = seated(rig, f, d, C.robe, false);
      const sw = twin ? { L: 0.74, w: 0.036, guard: 0.2, blade: 0xe6ecf2, guardC: COL.silver, grip: 0x3a3a46 }
        : { L: 0.86, w: 0.042, guard: 0.24, blade: 0xf4f8fd, guardC: 0xd9dde2, grip: 0x2e2a2a };
      parts.blade = rig.node(f.hands[1], 0, -hs * 0.1, 0);
      sword(rig, parts.blade, sw);
      parts.bladeL = sw.L + 0.065;
      parts.scab = rig.node(f.hips, waistR * 0.95, 0.04, waistR * 0.55);
      parts.hilt = rig.node(parts.scab, 0, 0, 0);
      sheathed(rig, parts.hilt, { guard: sw.guard, w: 0.038, S: 0, sheath: 0x2e2a28, guardC: sw.guardC, grip: sw.grip });
      rig.limb(parts.scab, V(0, -0.015, 0), V(0, -0.44, 0), 0.044, 0.034, twin ? 0x5a5f6a : 0x2e2a28, 4, false, 0.55);
      parts.scab.rotation.set(-0.55, 0, 0.12);
      if (!twin) parts.banner = banner(rig, f, d);
    } else if (kind === 'ranger') {
      if (!token) {
        // hair at the sides under the hood, the beard
        for (const s of [-1, 1]) rig.ball(f.head, rig.sphere(4, 3), rv.hair, R * 0.36, s * R * 0.84, -R * 0.12, -R * 0.05, [0.7, 1.3, 1.0]);
        if (rv.bs) rig.ball(f.head, rig.sphere(5, 3), rv.beard, R * 0.6 * rv.bs, 0, -R * 0.64, R * 0.42, [1.04, 0.72, 0.74]);
        boots(rig, f, d, C.sandal);
      }
      hoodUp(rig, f, d, K.cloak.col, token);
      parts.low = cloak(rig, f, d, K.cloak, token);
      // the silver rayed star pinning the cloak on the left shoulder (V 2): eight rays, long and short, on the yoke
      const pts = [];
      for (let i = 0; i < 16; i++) { const a = PI / 2 + i * PI / 8, r = i % 2 ? 0.02 : i % 4 === 0 ? 0.085 : 0.055; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      const bph = 0.5, by = tl * 0.93, brr = shHalf * (1.16 + 0.18 * (0.05 / 0.14)) + 0.012;
      const bm = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.5, bph, 0, 'YXZ')).setPosition(Math.sin(bph) * brr, by, Math.cos(bph) * brr);
      slab(rig, f.torso, token ? star(4, 0.025, 0.08, 0, 0) : pts, 0.0, COL.silver, (u, v, w) => V(u, v, w + 0.006).applyMatrix4(bm), { face: 1 });
      if (!token) {
        slungBow(rig, f, d, 0x6e5238);
        // the sword at the left hip
        parts.scab = rig.node(f.hips, waistR * 0.95, 0.04, waistR * 0.55);
        sheathed(rig, parts.scab, { guard: 0.18, w: 0.034, S: 0.4, sheath: 0x2e2622, guardC: COL.dullSteel, grip: COL.grip });
        parts.scab.rotation.set(-0.5, 0, 0.12);
      }
      // the spear: ash, a dull leaf-shaped head
      const sp = rig.node(f.hands[1], 0, -hs * 0.1, 0);
      rig.limb(sp, V(0, -0.95, 0), V(0, 1.55, 0), 0.022, 0.02, COL.ash, token ? 3 : 4, true);
      rig.lock(sp, V(0, 1.5, 0), V(0, 1.82, 0), 0.042, COL.dullSteel, 0, 0.45, token ? 3 : 4);
      parts.spear = sp;
      if (!token) parts.seat = seated(rig, f, d, C.robe, false);
    } else if (kind === 'gimli') {
      const beardC = 0x8a4a26, b2 = new THREE.Color(beardC).multiplyScalar(0.9).getHex();
      // the short mail shirt over the tunic, to mid-thigh, with short sleeves; a broad belt; leather bracers; boots
      const mHem = -hipY * 0.36, robeR = (y) => lerp(waistR * 1.08, d.hemR, clamp((-0.06 - y) / (hipY * d.sk - 0.06), 0, 1));
      rig.lathe(f.skirt, [[waistR * 1.04, 0.05], [robeR(mHem) * 1.08 + 0.012, mHem], [robeR(mHem) * 1.0, mHem - 0.016]], 6, C.top);
      for (const arm of f.arms) rig.limb(arm, V(0, armR * 1.2, 0), V(0, -ua * 0.7, 0), armR * 1.22, armR * 1.3, C.top, 5, true);
      for (const el of f.elbows) {
        rig.ball(el, rig.sphere(5, 2), C.sleeve, armR * 1.08, 0, 0, 0);
        rig.limb(el, V(0, -fa * 0.42, 0), V(0, -fa * 1.02, 0), armR * 1.25, armR * 1.5, COL.leather, 5, true);
      }
      rig.lathe(f.torso, [[waistR * 1.09, 0.075], [waistR * 1.09, -0.045]], 6, COL.leather);
      rig.box(f.torso, 0xb8bec4, 0.1, 0.085, 0.03, 0, 0.015, waistR * 1.1 + 0.005);
      for (const kn of f.knees) rig.limb(kn, V(0, -hipY * 0.5 + 0.1, 0), V(0, -hipY * 0.5 + 0.02, 0), waistR * 0.33, waistR * 0.33, COL.boot, 5, true);
      // hair behind and at the sides, under the cap or hood
      rig.ball(f.head, rig.sphere(5, 3), 0x7e4424, R, 0, -R * 0.24, -R * 0.2, [1.08, 0.78, 0.9], [0, PI / 5, 0]);
      if (o.head === 'hood') {
        // a Lórien hood with a shoulder cape (the Company's cloaks, FotR II 8; colour ours)
        const HC = 0x6f7a66;
        rig.piece(f.head, new THREE.SphereGeometry(1, 7, 2, 0, TAU, 0, 1.1), HC, 0, R * 0.08, -R * 0.04, { s: [R * 1.2, R * 1.24, R * 1.2] });
        rig.piece(f.head, new THREE.SphereGeometry(1, 7, 3, PI * 0.74, PI * 1.52, 1.1, 1.25), HC, 0, R * 0.08, -R * 0.04, { s: [R * 1.2, R * 1.24, R * 1.2] });
        rig.lathe(f.torso, [[R * 0.62, tl + 0.07], [shHalf * 0.95, tl * 0.92], [shHalf * 1.16, tl * 0.6]], 7, new THREE.Color(HC).multiplyScalar(0.88).getHex(), { phi0: 0.62, phiLen: TAU - 1.24 });
      } else {
        // a plain round iron cap on a leather band (ours: "a cap of iron and leather" is only a reference snippet)
        rig.lathe(f.head, [[0.0001, R * 1.36], [R * 0.7, R * 1.26], [R * 1.06, R * 0.86], [R * 1.13, R * 0.42]], 7, 0x6c7279, { r: [0.08, 0, 0] });
        rig.lathe(f.head, [[R * 1.17, R * 0.56], [R * 1.19, R * 0.3]], 7, COL.leather, { r: [0.08, 0, 0] });
      }
      // the long beard: a broad block on the jaw, a moustache, and the long beard over the chest to below the belt
      rig.ball(f.head, rig.sphere(6, 3), beardC, R * 0.82, 0, -R * 0.5, R * 0.36, [1.16, 0.82, 0.8]);
      rig.box(f.head, b2, R * 0.9, R * 0.2, R * 0.3, 0, -R * 0.2, R * 0.86, [0.3, 0, 0]);
      const hp = f.head.position, bN = rig.node(f.torso, hp.x, hp.y, hp.z);
      const p0 = V(0, -R * 0.8, R * 0.62), p1 = V(0, tl * 0.45 - hp.y, chestR + 0.065), p2 = V(0, -0.06 - hp.y, waistR + 0.105);
      rig.limb(bN, p0, p1, R * 0.7, R * 0.55, beardC, 6, false, 0.55);
      rig.limb(bN, p1, p2, R * 0.55, R * 0.34, b2, 5, false, 0.55);
      rig.lock(bN, V(0, p2.y + 0.03, p2.z - 0.01), V(0, p2.y - 0.17, p2.z + 0.01), R * 0.26, b2, 0, 0.8, 4);
      rig.limb(bN, V(0, p2.y - 0.05, p2.z), V(0, p2.y - 0.09, p2.z + 0.002), R * 0.17, R * 0.16, COL.leather, 4, true);
      parts.beard = bN;
      // the broad-bladed axe: one great bearded bit, a back spike, an ash haft (frame: +y along the haft, the edge +z)
      const ax = rig.node(f.hands[1], 0, -0.03, 0), zy = (u, v, w) => V(w, v, u);
      rig.limb(ax, V(0, -0.2, 0), V(0, 0.66, 0), 0.026, 0.024, COL.ash, 4, true);
      slab(rig, ax, [[0.02, 0.66], [0.12, 0.64], [0.24, 0.72], [0.27, 0.56], [0.25, 0.36], [0.16, 0.43], [0.06, 0.5], [0.02, 0.5]], 0.028, COL.steel, zy);
      slab(rig, ax, [[0.22, 0.7], [0.27, 0.565], [0.25, 0.38], [0.275, 0.56]], 0.034, 0xe6ebf0, zy, {});
      rig.lock(ax, V(0, 0.585, -0.02), V(0, 0.56, -0.13), 0.03, COL.steelShade, 0, 0.8, 4);
      rig.limb(ax, V(0, 0.47, 0), V(0, 0.68, 0), 0.036, 0.034, COL.steelShade, 5, true);
      parts.axe = ax;
    } else if (kind === 'legolas') {
      parts.nape = longHair(rig, f, d, C.hair, 1.25);
      // the leather jerkin's skirt over the green tunic, a bracer on the bow arm, boots
      rig.lathe(f.skirt, [[waistR * 1.06, 0.06], [d.robeR(-hipY * 0.22) * 1.1 + 0.01, -hipY * 0.22]], 6, C.top);
      rig.limb(f.elbows[0], V(0, -fa * 0.4, 0), V(0, -fa * 0.92, 0), armR * 1.3, armR * 1.5, 0x5a3c26, 5, true);
      boots(rig, f, d, C.sandal);
      quiver(rig, f, d, 0x6a4a2e, 0xdfe6d0);
      // the long white knife at his right hip (FotR II 3): an ivory hilt and a pale sheath
      parts.scab = rig.node(f.hips, -waistR * 1.06, 0.04, waistR * 0.25);
      sheathed(rig, parts.scab, { guard: 0.11, w: 0.03, S: 0.34, sheath: 0xe2dccd, guardC: 0xf0ede4, grip: 0xece6d6 });
      parts.scab.rotation.set(-0.45, 0, -0.12);
      parts.bow = bow(rig, f, d, { limb: 0.88, brace: 0.15, col: 0xd6c494, grip: 0x5a3c26, fletch: 0xdfe6d0 });
      parts.seat = seated(rig, f, d, C.robe, false);
    }
    f.range[1] = rig.pieces.length;
    f.parts = parts;

    // ---------- the pose, with the clothes and props following ----------
    const pose0 = f.pose;
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qh = new THREE.Quaternion(), m4 = new THREE.Matrix4();
    const tv = V(0, 0, 0), Z = V(0, 0, 1), dir = V(0, 0, 0), ex = V(0, 0, 0), ey = V(0, 0, 0), ez = V(0, 0, 0), up = V(0, 0, 0);
    const pe = V(0, 0, 0), ph = V(0, 0, 0), pf = V(0, 0, 0), pr = V(0, 0, 0);
    const TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0));
    const LEVEL = new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2 + 0.06, 0, 0));
    const G = { sword: 'hand', banner: 0 };
    f.glow = 0;
    f.gear = (g) => { Object.assign(G, g || {}); return G; };
    // the prop's quaternion in the hand's frame that makes it stand upright in the body's frame (times q)
    const upright = (node, hand, q) => {
      f.root.getWorldQuaternion(qa); if (q) qa.multiply(q);
      hand.getWorldQuaternion(qh);
      node.quaternion.copy(qh.invert().multiply(qa));
    };
    const scab0 = parts.scab ? parts.scab.rotation.clone() : null;
    f.pose = (p) => {
      pose0(p);
      if (p.pitch !== undefined) { f.root.rotation.x = p.pitch; f.root.position.y = p.lift || 0; }
      const seat = smooth((Math.min(p.lf0, p.lf1) - 0.45) / 0.25), on = seat > 0.5;
      // seated: the shins hug the horse; the robe gives way to the seated pieces
      for (let i = 0; i < 2; i++) f.knees[i].rotation.z = (i === 0 ? -1 : 1) * 0.3 * seat;
      if (parts.seat) {
        f.skirt.scale.setScalar(on ? 1e-4 : 1);
        for (const n of parts.seat) n.scale.setScalar(on ? 1 : 1e-4);
      }
      // the cloak's lower half: swings with the robe, streams back at a run (the lean), lies back over the croup seated
      if (parts.low) {
        const sway = f.skirt.rotation.x, run = clamp(p.lean - 0.1, 0, 0.3) * 1.6;
        parts.low.rotation.set(lerp(Math.min(sway, 0) * 0.8 - run - 0.25 * Math.max(0, p.lean - 0.05), -1.15, seat), 0, lerp(f.skirt.rotation.z * 0.7, 0, seat));
        parts.low.scale.set(1 + 0.12 * seat, 1 - 0.25 * seat, 1);
      }
      // long hair and the long beards follow the head's turn, the hair never back into the shoulders
      if (parts.nape) parts.nape.rotation.set(Math.max(p.hx, -0.06) * 0.8, p.hy * 0.85, p.hz * 0.8);
      if (parts.beard) parts.beard.rotation.set(Math.min(p.hx, 0.06) * 0.9, clamp(p.hy, -0.3, 0.3) * 0.5, p.hz * 0.5);
      if (parts.scab) parts.scab.rotation.set(scab0.x + 0.6 * seat, scab0.y, scab0.z + 0.3 * seat);
      f.root.updateMatrixWorld(true);
      if (parts.staff) upright(parts.staff, f.hands[1]);
      if (parts.axe) parts.axe.rotation.set(PI / 2 + 1.3 * smooth((0.78 - p.e1) / 0.6), 0, 0);
      if (parts.blade) {
        const inHand = G.sword !== 'hip' && !(G.banner > 0);
        parts.blade.scale.setScalar(inHand ? 1 : 1e-4);
        parts.hilt.scale.setScalar(inHand ? 1e-4 : 1);
        let a = PI / 2 + clamp(1.4 - 0.65 * p.e1, 0.3, 1.4);
        // keep the point off the ground: the blade's downward reach no more than the fist's height (less a little)
        f.hands[1].getWorldQuaternion(qh); f.hands[1].getWorldPosition(ph); f.root.getWorldPosition(pr);
        ey.set(0, 1, 0).applyQuaternion(qh); ez.set(0, 0, 1).applyQuaternion(qh);
        const A = -ey.y, Bq = -ez.y, Rr = Math.hypot(A, Bq), c = (ph.y - pr.y - 0.07) / (parts.bladeL + 0.07);
        if (Rr > 1e-4 && c < Rr && f.root.rotation.x > -0.3) {
          const ph0 = Math.atan2(Bq, A), h = Math.acos(clamp(c / Rr, -1, 1));
          if (Math.cos(a - ph0) > c / Rr) {
            const a1 = ph0 + h, a2 = ph0 - h, dd = (x) => Math.abs(Math.atan2(Math.sin(x - a), Math.cos(x - a)));
            a = dd(a1) < dd(a2) ? a1 : a2;
          }
        }
        parts.blade.rotation.set(a, 0, 0);
      }
      if (parts.banner) {
        const b = parts.banner;
        b.node.scale.setScalar(G.banner > 0 ? 1 : 1e-4);
        const k = clamp(G.banner, 0, 1);
        b.cols[0].scale.set(lerp(0.05, 1, smooth(k)), lerp(0.3, 1, smooth(k * 1.4)), 1);
        upright(b.node, f.hands[1]);
      }
      if (parts.spear) {
        // upright with the body while the arm is low or right up; levelled forward while the upper arm is raised about level
        f.arms[1].getWorldPosition(pe); f.elbows[1].getWorldPosition(ph);
        f.root.getWorldQuaternion(qa); up.set(0, 1, 0).applyQuaternion(qa);
        const fy = ez.subVectors(ph, pe).normalize().dot(up), w = smooth((fy + 0.45) / 0.3) * (1 - smooth((fy - 0.72) / 0.15));
        if (w > 0) qa.slerp(qb.copy(qa).multiply(LEVEL), w);
        f.hands[1].getWorldQuaternion(qh);
        parts.spear.quaternion.copy(qh.invert().multiply(qa));
        // toppling: the spear slides up through the fist rather than dig its butt into the ground
        parts.spear.position.set(0, -hs * 0.1, 0);
        const e = clamp(-f.root.rotation.x / (PI / 2), 0, 1.1);
        if (e > 0.02) {
          parts.spear.updateMatrixWorld(true);
          f.root.getWorldPosition(pr);
          const ground = pr.y - FALL_LIFT * smooth((e - 0.6) / 0.4);
          parts.spear.localToWorld(pe.set(0, -0.95, 0)); parts.spear.localToWorld(ph.set(0, 0, 0));
          const dy = ph.y - pe.y, need = ground + 0.03 - pe.y;
          if (need > 0 && dy > 0.05) parts.spear.position.y += Math.min(1.2, need / dy * 0.95);
        }
      }
      if (parts.bow) {
        const B0 = parts.bow;
        // the bow's back faces along the left forearm, its stave as upright as it can be; drawn, it faces along the line
        // from the drawing fist to the bow hand (the castle siege's archer)
        f.elbows[0].getWorldPosition(pe); f.hands[0].getWorldPosition(ph);
        ez.subVectors(ph, pe).normalize();
        f.hands[1].localToWorld(pf.set(0, -hs * 0.35, 0));
        const along = ph.distanceTo(pf), ca = ex.subVectors(ph, pf).normalize().dot(ez);
        const t = smooth((ca - 0.35) / 0.25) * smooth((along - 0.2) / 0.1);
        if (t > 0) ez.lerp(ex, t).normalize();
        f.root.getWorldQuaternion(qa); up.set(0, 1, 0).applyQuaternion(qa);
        f.arms[0].getWorldPosition(pr);
        const fu = pr.subVectors(pe, pr).normalize().dot(up), w = smooth((fu + 0.45) / 0.3) * (1 - smooth((fu - 0.8) / 0.15));
        const fy = ez.dot(up);
        qa.multiply(TILT);
        if (w > 0) {
          ey.copy(up).addScaledVector(ez, -fy).normalize(); ex.crossVectors(ey, ez);
          qa.slerp(qb.setFromRotationMatrix(m4.makeBasis(ex, ey, ez)), w);
        }
        f.hands[0].getWorldQuaternion(qh);
        B0.node.quaternion.copy(qh.invert().multiply(qa));
        B0.node.updateMatrixWorld(true);
        f.hands[1].localToWorld(tv.set(0, -hs * 0.35, 0));
        B0.node.worldToLocal(tv);
        const back = -tv.z, lat = Math.hypot(tv.x, tv.y);
        const kk = smooth((back - 0.07) / 0.07) * smooth((0.09 + 0.15 * back - lat) / 0.05) * (1 - smooth((back - 0.9) / 0.1));
        B0.nock.position.set(tv.x * kk, tv.y * kk, lerp(-B0.brace, Math.max(-0.8, tv.z), kk));
        const draw = Math.max(0, -B0.nock.position.z - B0.brace);
        B0.top.rotation.x = -0.5 * draw; B0.bot.rotation.x = 0.5 * draw;
        B0.arrow.scale.setScalar(kk > 0.8 ? 1 : 1e-4);
        dir.copy(B0.nock.position).negate().normalize();
        B0.arrow.quaternion.setFromUnitVectors(Z, dir);
      }
      if (parts.glowS) {
        parts.glowS.visible = f.glow > 0.01;
        parts.glowS.material.opacity = clamp(f.glow, 0, 1);
        parts.glowS.scale.setScalar(0.35 + 0.5 * f.glow);
      }
    };
    // the flutter and the glow's pulse: a pure function of the cycle time
    f.tick = (t) => {
      if (parts.banner) {
        const cols = parts.banner.cols;
        for (let i = 1; i < cols.length; i++) {
          cols[i].rotation.y = (0.1 + 0.07 * i) * Math.sin(t * 4.2 - i * 0.95) + 0.04 * Math.sin(t * 2.3 - i * 0.6);
          cols[i].rotation.x = 0.025 * i * Math.sin(t * 3.1 - i * 0.7);
        }
        cols[0].rotation.y = 0.12 * Math.sin(t * 4.2 + 0.4);
      }
      if (parts.glowS && f.glow > 0) parts.glowS.material.opacity = clamp(f.glow * (0.88 + 0.12 * Math.sin(t * 2.1)), 0, 1);
    };

    // ---------- the walk, the run, the bases ----------
    const Pf = window.FigureKit.P, WP = W[wpn];
    f.base = O(WP.stand);
    f.poses = WP;
    f.stride = hipY * (kind === 'gimli' ? 1.6 : 1.55);
    f.gait = (ph, amt, base) => {
      if (base && base.run) return runPose(f, ph, amt, base);
      const bb = O(f.base, base || {}), D = Pf();
      for (const k of ['lf0', 'lf1', 'k0', 'k1', 'lo0', 'lo1']) if (bb[k] !== undefined) bb[k] = lerp(bb[k], D[k], Math.min(1, amt * 1.5));
      const p = B.walkPose(f, ph, amt, bb), b = Pf(bb);
      // the weapon arm keeps its hold; the free arm swings
      if (wpn === 'bow') { p.af0 = b.af0 + (p.af0 - b.af0) * 0.35; p.e0 = b.e0 + 0.05 * Math.sin(ph); }
      else if (wpn === 'staff') { /* the kit's walk keeps the staff hand's grip */ }
      else { p.af1 = b.af1 + (p.af1 - b.af1) * (wpn === 'sword' ? 0.45 : 0.25); p.e1 = b.e1 + 0.05 * Math.sin(ph); }
      if (kind === 'gimli') { p.roll += 0.035 * amt * Math.cos(ph); p.lo0 += 0.04 * amt; p.lo1 += 0.04 * amt; }
      // the arms hang a little out from the cloak
      if (parts.low) { p.ao0 += 0.06 * amt; p.ao1 += 0.04 * amt; }
      return p;
    };
    // riding: the hip pivot sits SEAT over the seat; the root goes `offset` below the horse's seat pivot
    const th = hipY * 0.5, hipAbove = th * Math.cos(RIDE_LF) + th * Math.cos(RIDE_LF - RIDE_K);
    f.ride = { offset: SEAT - hipAbove, rootY: 1.35 + SEAT - hipAbove };
    f.shadowR = kind === 'gimli' ? 0.38 : 0.36;
    f.anim = {};
    for (const k in ANIM) f.anim[k] = (u) => ANIM[k](f, u);
    // rest again, so the bake binds at rest (the sheet and the scene pose him after)
    rest(f);
    return f;
  }

  // the token Ranger's own few facets (on the kit figure's pivots; ~300 triangles)
  function tokenBody(rig, f, d, C) {
    const { R, tl, hipY, shHalf, waistR, chestR, armR, ua, fa, hs, hemR } = d, sk = d.sk;
    rig.ball(f.head, rig.sphere(5, 4), C.skin, R, 0, 0, 0, [1, 1.04, 0.96]);
    for (const s of [-1, 1]) rig.ball(f.eyes, rig.sphere(4, 2), COL.eye, R * 0.09, s * 0.36 * R, -0.02 * R, R * 0.9);
    rig.lathe(f.torso, [[R * 0.4, tl + 0.02], [shHalf * 0.9, tl * 0.88], [chestR, tl * 0.5], [waistR * 0.98, -0.03]], 5, C.top);
    rig.lathe(f.skirt, [[waistR * 1.02, 0.03], [hemR, -hipY * sk], [0.0001, -hipY * sk + 0.005]], 5, C.robe);
    const legR = waistR * 0.26;
    for (let i = 0; i < 2; i++) {
      rig.limb(f.legs[i], V(0, 0.02, 0), V(0, -hipY * 0.5, 0), legR, legR * 0.95, C.pants, 4, true);
      rig.limb(f.knees[i], V(0, 0, 0), V(0, -hipY * 0.5 + R * 0.1, 0), legR * 1.1, legR * 1.1, C.sandal, 4, true);
      rig.ball(f.knees[i], rig.sphere(4, 2), C.sandal, R * 0.22, 0, -hipY * 0.5 + R * 0.08, R * 0.2, [1.0, 0.55, 1.45]);
      rig.limb(f.arms[i], V(0, armR, 0), V(0, -ua, 0), armR * 1.1, armR * 1.1, C.sleeve, 4, false);
      rig.limb(f.elbows[i], V(0, 0.02, 0), V(0, -fa, 0), armR * 1.05, armR * 1.3, C.sleeve, 4, true);
      rig.ball(f.hands[i], rig.sphere(4, 2), C.skin, hs, 0, -hs * 0.08, 0, [0.45, 0.6, 0.36]);
    }
  }

  // ---------- the moving poses: pure functions of u (0..1) or t (seconds) ----------
  const P = (...o) => window.FigureKit.P(Object.assign({}, ...o.map((x) => x || {})));
  const mix = (a, b, w) => window.FigureKit.mix(a, b, w);
  const accel = (x) => { x = clamp(x, 0, 1); return x * x * (2 - x); };
  const winP = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));
  const ridePose = (f, extra) => P(RIDE, f.poses.ride, extra);
  function guardIdle(t, seed, pose) {
    const p = window.Motion.life(t, seed || 1, P(pose), true);
    p.af1 += 0.04 * Math.sin(t * 1.3 + seed); p.e1 += 0.04 * Math.sin(t * 1.3 + seed + 0.8);
    p.twist += 0.03 * Math.sin(t * 0.6 + seed * 2); p.y -= 0.01 * (0.5 + 0.5 * Math.sin(t * 1.3 + seed));
    return p;
  }
  // into a pose, held with a little life, and back out (u 0..1)
  const hold = (f, from, to, u, inn, out) => {
    const p = mix(P(from), P(to), smooth(u / (inn || 0.2)) * (1 - smooth((u - (1 - (out || 0.25))) / (out || 0.25))));
    return p;
  };
  const ANIM = {
    stand: (f, t) => window.Motion.life(t, f.seed, P(f.base), true),
    ready: (f, t) => guardIdle(t, f.seed, f.poses.ready),
    fight: (f, u) => {
      u = clamp(u, 0, 1);
      const W0 = f.poses;
      if (f.wpn === 'bow') {
        const s = u * DUR.fight.legolas, b = f.base;
        const r = P(b), reach = P(b, W0.reach), nock = P(b, W0.nock), draw = P(b, W0.draw), loose = P(b, W0.loose);
        let p = mix(r, reach, smooth(s / 0.4));
        p = mix(p, nock, smooth((s - 0.42) / 0.5));
        p = mix(p, draw, smooth((s - 1.05) / 0.55));
        p = mix(p, loose, smooth((s - 1.85) / 0.07));
        return mix(p, r, smooth((s - 2.1) / 0.7));
      }
      if (f.wpn === 'staff') {
        // the staff raised, then swept forward and down toward the foe, the light flaring (set f.glow from anim.glowAt)
        const r = P(f.base);
        let p = mix(r, P(W0.raise), smooth(u / 0.35));
        p = mix(p, P(W0.hit), accel((u - 0.42) / 0.14));
        return mix(p, r, smooth((u - 0.7) / 0.3));
      }
      const r = P(W0.ready), hit = 0.5;
      let p = mix(r, P(W0.raise), smooth(u / (hit - 0.16)));
      p = mix(p, P(W0.hit), accel((u - (hit - 0.12)) / 0.12));
      const rb = winP(u, hit, hit + 0.16, 0.06);
      p.af1 += 0.2 * rb; p.e1 += 0.12 * rb; p.lean -= 0.04 * rb; p.hx -= 0.04 * rb;
      return mix(p, r, smooth((u - hit - 0.14) / (1 - hit - 0.14)));
    },
    cheer: (f, t) => {
      const p = P(f.poses.cheer), s = Math.sin(t * 5.2 + f.seed);
      p.af1 += 0.12 * s; p.e1 += 0.1 * s; p.af0 += 0.06 * Math.sin(t * 5.2 + f.seed + 1.2);
      p.y = 0.02 * Math.max(0, Math.sin(t * 5.2 + f.seed + 0.3));
      p.hx -= 0.05 * s; p.hy += 0.15 * Math.sin(t * 0.9 + f.seed);
      return p;
    },
    tap: (f, u) => {
      u = clamp(u, 0, 1);
      if (f.wpn === 'bow') {
        // Legolas draws: an arrow from the quiver, nocked, drawn to the cheek and held, then eased back (no loose)
        const s = u * 3.0, b = f.base, W0 = f.poses;
        let p = mix(P(b), P(b, W0.reach), smooth(s / 0.4));
        p = mix(p, P(b, W0.nock), smooth((s - 0.42) / 0.45));
        p = mix(p, P(b, W0.draw), smooth((s - 0.95) / 0.5));
        p = mix(p, P(b, W0.nock), smooth((s - 2.05) / 0.4));
        return mix(p, P(b), smooth((s - 2.4) / 0.6));
      }
      const p = hold(f, f.base, O(f.base, f.poses.tap), u, 0.18, 0.25);
      const k = winP(u, 0.15, 0.8, 0.1);
      p.af1 += 0.05 * k * Math.sin(u * 3.0 * 5); p.hy += 0.12 * k * Math.sin(u * 3.0 * 1.4);
      return p;
    },
    ride: (f, t) => {
      const p = window.Motion.life(t, f.seed, ridePose(f), false);
      p.k0 = RIDE_K; p.k1 = RIDE_K;
      return p;
    },
    rideRaise: (f, u) => hold(f, ridePose(f), ridePose(f, f.poses.rideTap), clamp(u, 0, 1), 0.2, 0.25),
    gate: (f, t) => {
      // still and firm: only the breath, the staff steady
      const p = ridePose(f, W.staff.gate);
      p.lean += 0.006 * Math.sin(t * 1.4 + f.seed); p.hx -= 0.005 * Math.sin(t * 1.4 + f.seed);
      return p;
    },
    rideStrike: (f, u) => {
      u = clamp(u, 0, 1);
      const W0 = W.sword, b = ridePose(f), up = ridePose(f, W0.rideUp), down = ridePose(f, W0.rideDown);
      let p = mix(b, up, smooth(u / 0.35));
      p = mix(p, down, accel((u - 0.4) / 0.12));
      return mix(p, b, smooth((u - 0.62) / 0.38));
    },
    banner: (f, t) => {
      const p = window.Motion.life(t, f.seed, P(f.base, W.sword.banner), true);
      p.af1 += 0.03 * Math.sin(t * 1.1 + f.seed); p.af0 += 0.03 * Math.sin(t * 1.1 + f.seed);
      return p;
    },
  };
  // the light on Gandalf's staff through anim.fight (u): flaring as the staff comes forward
  const glowAt = (u) => 0.25 + 0.75 * winP(u, 0.38, 0.85, 0.12);
  // the toy-soldier topple, k 0..1: tipping back about the heels, slow then faster, a small settle at the end
  function fall(f, k) {
    k = clamp(k, 0, 1);
    const e = k < 0.85 ? Math.pow(k / 0.85, 2.2) : 1 + 0.04 * Math.sin((k - 0.85) / 0.15 * PI);
    const pose = mix(P(f.base), P(f.poses.lie || LIE), smooth(k * 1.3));
    return { pose, pitch: -PI / 2 * e, lift: FALL_LIFT * smooth((e - 0.6) / 0.4) };
  }

  // ---------- the character sheet ----------
  function sheet(ctx, B, kit, rig, f) {
    const yaw = parseFloat(Q.get('yaw')), name = Q.get('anim'), over = {};
    for (const kv of (Q.get('p') || '').split(',')) { const [k, v] = kv.split(':'); if (v !== undefined) over[k] = parseFloat(v); }
    if (Q.get('gear') === 'banner') f.gear({ banner: 1 });
    if (Q.get('gear') === 'hip') f.gear({ sword: 'hip' });
    if (Q.get('glow') === '1') f.glow = 0.8;
    const eyes = f.eyes, pose0 = f.pose;
    if (name === 'fall') f.eyes = { scale: { y: 1 } };
    if (name === 'run') { const g = f.gait; f.gait = (ph, amt, base) => g(ph, amt, O({ run: 1 }, base || {})); }
    if (Q.get('view') === 'walk') { f.pose = (p) => pose0(Object.assign(p, over)); return f; }
    const LEN = { fight: DUR.fight[f.kind], tap: DUR.tap, rideRaise: DUR.rideRaise, rideStrike: DUR.rideStrike };
    f.pose = (p) => {
      const t = performance.now() / 1000;
      let shut = false;
      if (name === 'fall') {
        const k = Math.min(1, (t % 3.4) / 1.4), q = fall(f, k);
        p = q.pose; p.pitch = q.pitch; p.lift = q.lift;
        shut = k >= 1;
      } else if (LEN[name]) {
        const u = (t % (LEN[name] + 0.6)) / LEN[name];
        p = f.anim[name](u);
        if (f.kind === 'gandalf' && name === 'fight') f.glow = glowAt(u);
        if (f.kind === 'gandalf' && (name === 'tap' || name === 'rideRaise')) f.glow = 0.7 * winP(u, 0.15, 0.85, 0.15);
      } else if (name === 'gate') { p = f.anim.gate(t); f.glow = 0.7; }
      else if (name && f.anim[name]) p = f.anim[name](t);
      else if (f.poses[name]) p = P(f.base, f.poses[name]);
      pose0(Object.assign(p, over));
      f.tick(t);
      if (!isNaN(yaw)) f.root.rotation.y = yaw;
      if (name === 'fall') eyes.scale.y = shut ? 0.1 : window.Motion.blink(t, 1.3);
    };
    // the banner reaches 2.6 m: frame it taller (the sheet frames by H)
    if (Q.get('gear') === 'banner') return { root: f.root, H: 3.3, shadowR: f.shadowR, base: f.base, eyes: f.eyes, pose: (p) => f.pose(p) };
    return f;
  }
  // the horse from horse.js (loaded on demand for the sheet only)
  function horseKit() {
    if (!(window.CHARACTERS && window.CHARACTERS.horse)) {
      const x = new XMLHttpRequest();
      x.open('GET', 'characters/horse.js', false); x.send();
      const s = document.createElement('script'); s.text = x.responseText; document.head.appendChild(s);
    }
    return window.CHARACTERS.horse;
  }
  // a rider on a horse, for checking the seat on the sheet (&horse=1&view=pose)
  function mounted(ctx, B, kit, rig, f) {
    const HK = horseKit(), h = HK.make(kit, rig, { livery: f.kind === 'gandalf' ? 'shadowfax' : 'ranger', coat: f.kind === 'gandalf' ? undefined : 'roughGrey' });
    const name = Q.get('anim') || 'ride', yaw = parseFloat(Q.get('yaw'));
    let placed = false;
    return {
      root: h.root, H: 3.0, shadowR: 1.0, base: {}, eyes: f.eyes,
      pose() {
        const t = performance.now() / 1000;
        if (!placed) { h.seat.add(f.root); f.root.position.set(0, f.ride.offset, 0); placed = true; }
        h.pose(h.follow(HK.anim.stand(t, h.seed)));
        let p;
        if (name === 'rideRaise' || name === 'rideStrike') { const L = DUR[name], u = (t % (L + 0.6)) / L; p = f.anim[name](u); if (f.kind === 'gandalf') f.glow = 0.7 * winP(u, 0.15, 0.85, 0.15); }
        else if (name === 'gate') { p = f.anim.gate(t); f.glow = 0.7; }
        else p = f.anim.ride(t);
        f.pose(f.follow(p));
        f.tick(t);
        if (!isNaN(yaw)) h.root.rotation.y = yaw;
      },
    };
  }
  // everyone in a row with a Gondor soldier for scale (&lineup=1&view=pose)
  function lineup(ctx, B, kit, rig) {
    const man = B.make(kit, rig, { preset: 'man', skirt: 0.56, hem: 1.3, mantle: false, hat: 'none', seg: 0.5,
      col: { robe: 0x4a4e55, top: 0x868d94, sleeve: 0x4a4e55, pants: 0x3a3a3e, sandal: COL.boot, belt: COL.leather } });
    rest(man);
    const mR = man.H / man.spec.heads / 2;
    rig.lathe(man.head, [[0.0001, mR * 1.36], [mR * 0.75, mR * 1.24], [mR * 1.08, mR * 0.8], [mR * 1.14, mR * 0.3]], 7, 0xb2bac2);
    man.range[1] = rig.pieces.length;
    // a hobbit-sized stand-in (1.2 m) for the family's scale: hobbits 1.2, dwarves 1.4, men 1.8
    const hob = B.make(kit, rig, { preset: 'man', height: 1.2, heads: 2.55, skirt: 0.5, hem: 1.3, mantle: false, hat: 'none', beard: 'none', seg: 0.45, bare: true,
      col: { robe: 0x6b8a3a, top: 0xc9a86a, sleeve: 0xe8dcc0, pants: 0x7a5a3a, hair: 0x6a4428, belt: COL.leather } });
    rest(hob); hob.range[1] = rig.pieces.length;
    const kinds = ['gandalf', 'aragorn', 'ranger', 'gimli', 'legolas', 'elladan'];
    const figs = kinds.map((k) => make(ctx, B, kit, rig, { kind: k, hair: Q.get('hair') }));
    figs.splice(3, 0, man);
    figs.splice(5, 0, hob);
    figs.push(make(ctx, B, kit, rig, { kind: 'ranger', token: true, v: 2 }));
    const root = new THREE.Object3D(), gap = 0.88, yaw = isNaN(parseFloat(Q.get('yaw'))) ? -0.35 : parseFloat(Q.get('yaw'));
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(60,45,25,0.5)'); gr.addColorStop(1, 'rgba(60,45,25,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    const blobs = figs.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.62), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; ctx.root.add(m); return m; });
    return {
      root, H: 3.2, shadowR: 0.01, base: {},
      eyes: { scale: { set y(k) { figs.forEach((f) => { f.eyes.scale.y = k; }); }, get y() { return 1; } } },
      pose() {
        const t = performance.now() / 1000;
        figs.forEach((f, i) => {
          const x = root.position.x + (i - (figs.length - 1) / 2) * gap;
          const p = f.anim ? f.anim.stand(t + i) : window.Motion.life(t, i + 1, P(f.base), true);
          f.root.position.set(x, 0, 0); f.root.rotation.set(0, yaw, 0);
          f.pose(f.follow(p));
          blobs[i].position.set(x, 0.006, 0);
        });
      },
    };
  }

  window.CHARACTERS.hero = {
    name: 'The heroes of the Pelennor',
    note: '&kind=gandalf|aragorn|ranger|gimli|legolas|elladan|elrohir',
    build(ctx, B, kit, rig) {
      if (Q.get('lineup') === '1') return lineup(ctx, B, kit, rig);
      const kind = Q.get('kind') || 'gandalf';
      const f = make(ctx, B, kit, rig, { kind, v: Q.get('v') !== null ? +Q.get('v') : 0, token: Q.get('token') === '1', hair: Q.get('hair'), head: Q.get('head') });
      const K = KINDS[f.kind];
      window.CHARACTERS.hero.name = K.name;
      window.CHARACTERS.hero.note = K.note;
      if (Q.get('horse') === '1') { if (Q.get('glow') === '1') f.glow = 0.8; return mounted(ctx, B, kit, rig, f); }
      return sheet(ctx, B, kit, rig, f);
    },
    make, fall, glowAt, KINDS, RANGERS, HAIR, COL, DUR, W, RIDE,
    anim: ANIM,
    poses: W,
  };
  // the sheet loads a character by its file name: char=heroes
  window.CHARACTERS.heroes = window.CHARACTERS.hero;
})();
