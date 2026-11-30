// dwarves.js: the dwarves who march out of the broken gate to fight (DESIGN §6 and §9 375-420 s; decision 3: invented by the
// family, since in the book Gimli is the only dwarf at the Pelennor, research §4 "Gimli and Legolas").
// About 1.4 m tall (the book's dwarves are 4-5 ft; taller than the hobbits at about 1.2 m: the family's note), very broad, a long braided beard lying forward over the chest and down to the belt,
// a mail shirt over a brightly coloured tunic to the knee, a round steel helm or a pointed hood with a shoulder cape,
// chunky boots, and an axe, a mattock or a hammer. Each carries a BIG CURVED SHIELD (decision 6, dwarf-sized: chin to
// knee) in his own colour with a gold dwarvish mark, a hammer on an anvil or three runes (both ours).
//
//   CHARACTERS.dwarf.build(ctx, B, kit, rig)                           the sheet's figure (&v=0..5, &token=1)
//   CHARACTERS.dwarf.make(ctx, B, kit, rig, { v: 0..5, token })        a dwarf for the scene
//     v: 0 copper beard, steel helm, blue, double axe       3 golden beard, violet hood, double axe
//        1 white beard, scarlet hood, mattock               4 brown beard, steel helm with a gold band, saffron, mattock
//        2 black beard, steel helm, teal, war hammer        5 ginger beard, green hood, war hammer
//     token: the light build for the massed ranks (about 300 triangles; same pivots, poses and anims).
//   f.pose(p) / f.set(state) / f.gait(ph, amt, base) as every Blocky figure. f.weapon (the weapon's node), f.shield.
//   CHARACTERS.dwarf.poses.{ march, ready, raise, chop, block, cheer, thumpBack, thumpHit, lie }   (add to f.base)
//   CHARACTERS.dwarf.anim.x(u or t, seed, f.base), bound as f.anim.x(u or t):
//     ready(t)   in guard, breathing, the shield up and the weapon raised over its edge
//     strike(u)  1.2 s: the weapon up over the right shoulder, down onto the other man's shield at chest height about
//                1.0 m ahead, a rebound, back to ready (place him so the other shield is 0.9-1.1 m in front)
//     block(u)   1.1 s: the shield up before the face, a blow lands on it with a jolt, back to ready
//     cheer(t)   axes up: the weapon raised high and shaken, the shield lifted, a little bounce on the toes
//     thump(u)   2.4 s, the tap moment: the shield swung round in front, the weapon hand beats on it three times
//   CHARACTERS.dwarf.DUR = { strike: 1.2, block: 1.1, thump: 2.4 }
//   Marching: Script.walk(points, ~0.9 m/s, f): the loose walk with the weapon upright in his fist and the shield carried.
//   Running: Script.walk(points, ~2 m/s, f, { base: () => ({ run: 1 }) }).
//   Falling: the toy-soldier topple. Blend to poses.lie and drive the Script state's pitch and lift with
//     CHARACTERS.dwarf.fall(k) (k 0..1 over about 1.4 s): he tips over backwards stiffly and lies on his back, the shield
//     over his chest and the weapon along his side. Close his eyes (f.eyes.scale.y = 0.1) once he lies. No injury shown.
//   Strikes land on shields, never at a face.
//
// On the sheet: &v=0..5, &token=1, &anim=ready|strike|block|cheer|thump|fall (looping), &anim=run on the walk view,
// &yaw=0.8 (turn a posed figure), &p=af1:1.2,e1:0.4 (try angles), &lineup=1 with &view=pose (all six and a token).
(function () {
  'use strict';
  window.CHARACTERS = window.CHARACTERS || {};
  if (window.CHARACTERS.dwarf) return;
  const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;

  const COL = { mail: 0x646a70, mailDark: 0x50555a, steel: 0xb2bac2, steelShade: 0x7f8891, gold: 0xe0b23a, leather: 0x6a4428,
    boot: 0x4e3424, pants: 0x6b5a48, haft: 0x8a5e36, wood: 0x9a7048, skin: 0xf0c4a0, eye: 0x2b1d16 };
  // the six dwarves: beard, hair, helm or hood, their colour, weapon, the mark on the shield, and how the beard is braided
  const VARIANTS = [
    { beard: 0xa8502a, hair: 0x98482a, head: 'helm', cloth: 0x2f5fa8, weapon: 'axe', mark: 'anvil', braid: 'fork', skin: 0xf0c4a0 },
    { beard: 0xe4e0d6, hair: 0xd8d4ca, head: 'hood', cloth: 0xb8342a, weapon: 'mattock', mark: 'runes', braid: 'one', skin: 0xf2c9a8 },
    { beard: 0x2e2622, hair: 0x2a221e, head: 'helm', cloth: 0x2a7a72, weapon: 'hammer', mark: 'runes', braid: 'fork', skin: 0xe2b692 },
    { beard: 0xd9b45a, hair: 0xc9a24c, head: 'hood', cloth: 0x6a3f8a, weapon: 'axe', mark: 'anvil', braid: 'one', skin: 0xf5d2b2 },
    { beard: 0x6e4a30, hair: 0x62422a, head: 'helm', cloth: 0xd08a2a, weapon: 'mattock', mark: 'anvil', braid: 'fork', skin: 0xeabf9a, band: true },
    { beard: 0xc4632a, hair: 0xb85a26, head: 'hood', cloth: 0x3f7a34, weapon: 'hammer', mark: 'runes', braid: 'one', skin: 0xf0c4a0 },
  ];
  // the figure: two-thirds of a man, a big head, very broad shoulders, a barrel of a body, short legs
  // (S: the dwarf's size against the first build at 1.2 m, for the props that are measured in metres)
  const S_ = 1.4 / 1.2;
  const SPEC = { preset: 'man', height: 1.4, heads: 2.7, hip: 0.275, shoulder: 1.5, waist: 0.86, hem: 1.16, skirt: 0.62,
    mantle: false, hat: 'none', hair: 'none', beard: 'none', staff: 'none', seg: 0.4 };

  // ---------- small geometry helpers ----------
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
  const ccw = (p) => (area(p) < 0 ? p.slice().reverse() : p);
  // the part of a convex polygon between x0 and x1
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
  // a flat slab from a 2D outline (u, v), `th` thick: map(u, v, w) puts a point in the node's frame
  function slab(rig, node, pts, th, color, map, sides) {
    // (sides false: just the two faces, for the tokens)
    const P = ccw(pts), tris = THREE.ShapeUtils.triangulateShape(P.map(([x, y]) => new THREE.Vector2(x, y)), []), arr = [];
    const put = (a) => arr.push(a.x, a.y, a.z);
    for (const t of tris) {
      // every triangle counter-clockwise, whatever order the triangulation gave it
      const [a, b, c] = area([P[t[0]], P[t[1]], P[t[2]]]) < 0 ? [t[0], t[2], t[1]] : t;
      put(map(P[a][0], P[a][1], th / 2)); put(map(P[b][0], P[b][1], th / 2)); put(map(P[c][0], P[c][1], th / 2));
      put(map(P[a][0], P[a][1], -th / 2)); put(map(P[c][0], P[c][1], -th / 2)); put(map(P[b][0], P[b][1], -th / 2));
    }
    if (sides !== false) for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length];
      const a = map(p[0], p[1], th / 2), b = map(q[0], q[1], th / 2), c = map(q[0], q[1], -th / 2), d = map(p[0], p[1], -th / 2);
      put(a); put(d); put(c); put(a); put(c); put(b);
    }
    rig.geo(node, geoOf(arr), color);
  }

  // ---------- the big curved shield ----------
  // Built in shield space (x across, y up, z out of the face), curved round its upright axis like a scutum, the corners
  // cut: a steel rim, the field in the dwarf's colour set a few millimetres proud of it, and the gold mark on the field.
  const SW = 0.48, SH = 0.64, SC = 0.075, RC = 0.4, ST = 0.022, RIM = 0.034;
  // an anvil: a broad flat top with the horn to the left, a narrow waist, a wide foot
  // (three convex pieces: the face with its horn, the waist, the foot)
  const ANVIL = [[[-0.15, 0.04], [0.11, 0.04], [0.11, -0.03], [-0.06, -0.03]], [[-0.045, -0.03], [0.045, -0.03], [0.045, -0.105], [-0.045, -0.105]],
    [[-0.045, -0.1], [0.045, -0.1], [0.1, -0.15], [-0.1, -0.15]]];
  // a hammer: the haft and the head (rotated and set above the anvil in curvedShield)
  const HAMMER = [[[-0.016, 0.0], [0.016, 0.0], [0.016, 0.13], [-0.016, 0.13]], [[-0.065, 0.12], [0.065, 0.12], [0.065, 0.19], [-0.065, 0.19]]];
  // three angular runes stacked down the middle (in the manner of the Cirth; ours): strokes x1 y1 x2 y2
  const RUNES = [
    [[-0.03, 0.2], [-0.03, 0.08]], [[-0.03, 0.2], [0.04, 0.15]], [[-0.03, 0.14], [0.04, 0.09]],
    [[0, 0.04], [0, -0.08]], [[0, 0.04], [-0.045, -0.01]], [[0, 0.04], [0.045, -0.01]], [[-0.045, -0.01], [0, -0.06]], [[0.045, -0.01], [0, -0.06]],
    [[-0.035, -0.13], [-0.035, -0.24]], [[0.035, -0.13], [0.035, -0.24]], [[-0.035, -0.13], [0.035, -0.24]],
  ];
  const RUNES_T = [[[0, 0.2], [0, -0.22]], [[0, 0.15], [0.05, 0.08]], [[0, 0.0], [-0.05, -0.07]]];
  function curvedShield(rig, node, M, field, mark, token) {
    const groups = new Map(), put = (col, ...ps) => { if (!groups.has(col)) groups.set(col, []); for (const p of ps) groups.get(col).push(p.x, p.y, p.z); };
    const S = (x, y, d) => V(Math.sin(x / RC) * (RC + d), y, Math.cos(x / RC) * (RC + d) - RC);
    const n = token ? 3 : 4;
    // a board outline w x h with cut corners c: top and bottom at each column
    const board = (w, h, c, d, col, back) => {
      const xs = [];
      for (let i = 0; i <= n; i++) xs.push(-w / 2 + w * i / n);
      if (!token) { xs.splice(1, 0, -w / 2 + c); xs.splice(xs.length - 1, 0, w / 2 - c); }
      const top = (x) => h / 2 - Math.max(0, c - (w / 2 - Math.abs(x))), bot = (x) => -top(x);
      for (let i = 0; i < xs.length - 1; i++) {
        const a = xs[i], b = xs[i + 1];
        const A = S(a, bot(a), d), B2 = S(b, bot(b), d), C = S(b, top(b), d), D = S(a, top(a), d);
        if (back) put(col, A, C, B2, A, D, C); else put(col, A, B2, C, A, C, D);
      }
      return { xs, top, bot };
    };
    const outer = board(SW, SH, SC, ST / 2, token ? field : COL.steel, false);
    board(SW, SH, SC, -ST / 2, COL.wood, true);
    // the edges, all round
    const { xs, top, bot } = outer, e = (x, y) => [S(x, y, ST / 2), S(x, y, -ST / 2)];
    if (!token) for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1];
      const [ta, tb] = e(a, top(a)), [tc, td] = e(b, top(b));
      put(COL.steelShade, ta, tc, td, ta, td, tb);
      const [ba, bb] = e(a, bot(a)), [bc, bd] = e(b, bot(b));
      put(COL.steelShade, ba, bd, bc, ba, bb, bd);
    }
    if (!token) for (const x of [-SW / 2, SW / 2]) {
      const [a, b] = e(x, top(x)), [c, d] = e(x, bot(x));
      if (x > 0) put(COL.steelShade, c, a, b, c, b, d); else put(COL.steelShade, a, c, d, a, d, b);
    }
    // the field, inset by the rim
    if (!token) board(SW - 2 * RIM, SH - 2 * RIM, SC - RIM * 0.6, ST / 2 + 0.004, field, false);
    // the mark
    const md = ST / 2 + (token ? 0.004 : 0.008);
    const fan = (poly, col) => {
      const P = ccw(poly), tris = THREE.ShapeUtils.triangulateShape(P.map(([x, y]) => new THREE.Vector2(x, y)), []);
      for (const t of tris) {
        // each triangle cut into upright strips a few centimetres wide, so it follows the curve instead of sinking into
        // the field as a flat chord
        const tri = ccw([P[t[0]], P[t[1]], P[t[2]]]), x0 = Math.min(...tri.map((q) => q[0])), x1 = Math.max(...tri.map((q) => q[0]));
        const nb = Math.max(1, Math.ceil((x1 - x0) / 0.06));
        for (let k = 0; k < nb; k++) {
          const q = clipX(tri, x0 + (x1 - x0) * k / nb, x0 + (x1 - x0) * (k + 1) / nb);
          for (let i = 1; i + 1 < q.length; i++) put(col, S(q[0][0], q[0][1], md), S(q[i][0], q[i][1], md), S(q[i + 1][0], q[i + 1][1], md));
        }
      }
    };
    const stroke = ([x1, y1], [x2, y2], w) => {
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
      const ex = dx / L * w * 0.35, ey = dy / L * w * 0.35;
      fan([[x1 + nx - ex, y1 + ny - ey], [x1 - nx - ex, y1 - ny - ey], [x2 - nx + ex, y2 - ny + ey], [x2 + nx + ex, y2 + ny + ey]], COL.gold);
    };
    if (token) {
      // the token's shield: the whole face in the dwarf's colour, one bold mark
      if (mark === 'anvil') for (const poly of ANVIL) fan(poly.map(([x, y]) => [x * 1.2, y * 1.2]), COL.gold);
      else for (const [a, b] of RUNES_T) stroke(a, b, 0.04);
    } else if (mark === 'anvil') {
      for (const poly of ANVIL) fan(poly, COL.gold);
      // the hammer above it, tipped toward the horn
      const r = 0.6, c = Math.cos(r), s = Math.sin(r);
      for (const poly of HAMMER) fan(poly.map(([x, y]) => [x * c - y * s + 0.04, x * s + y * c + 0.06]), COL.gold);
    } else for (const [a, b] of RUNES) stroke(a, b, 0.026);
    for (const [col, arr] of groups) rig.geo(node, geoOf(arr).applyMatrix4(M), col);
  }
  const basis = (sx, sy, sz, pos, rot) => {
    const m = new THREE.Matrix4().makeBasis(V(...sx), V(...sy), V(...sz));
    if (rot) m.premultiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])));
    return m.premultiply(new THREE.Matrix4().makeTranslation(pos[0], pos[1], pos[2]));
  };

  // ---------- the weapons (frame: +y along the haft from the fist, the striking side +z) ----------
  function weapon(rig, f, kind, token) {
    const node = rig.node(f.hands[1], 0, -0.03, 0);
    // (a constant scale on the weapon's pivot, set before any piece goes on it, so the bind pose holds it too)
    node.scale.setScalar(S_ * 0.96);
    const s3 = token ? 3 : 5;
    rig.limb(node, V(0, -0.16, 0), V(0, 0.6, 0), 0.025, 0.023, COL.haft, token ? 3 : 4, true);
    const zy = (u, v, w) => V(w, v, u);   // a slab in the haft's plane (u along +z, v up the haft, w its thickness)
    if (kind === 'axe') {
      // a double-bitted axe: two broad flaring blades, a steel collar
      const bit = [[0.025, 0.6], [0.11, 0.62], [0.19, 0.68], [0.2, 0.5], [0.19, 0.34], [0.11, 0.42], [0.025, 0.46]];
      slab(rig, node, bit, 0.024, COL.steel, zy, !token);
      slab(rig, node, bit.map(([u, v]) => [-u * 0.82, v]), 0.024, COL.steel, zy, !token);
      if (!token) rig.limb(node, V(0, 0.44, 0), V(0, 0.64, 0), 0.034, 0.032, COL.steelShade, 5, true);
    } else if (kind === 'mattock') {
      // an adze blade on the striking side, a pick behind
      rig.box(node, COL.steelShade, 0.06, 0.08, 0.09, 0, 0.6, 0);
      slab(rig, node, [[0.04, 0.63], [0.2, 0.6], [0.24, 0.55], [0.22, 0.52], [0.04, 0.565]], 0.07, COL.steel, zy, !token);
      rig.lock(node, V(0, 0.6, -0.03), V(0, 0.54, -0.25), 0.035, COL.steel, 0, 0.8, token ? 3 : 4);
    } else {
      // a war hammer: a great squared head with bands
      rig.box(node, COL.steel, 0.1, 0.12, 0.24, 0, 0.6, 0.01);
      if (!token) {
        rig.box(node, COL.gold, 0.108, 0.128, 0.03, 0, 0.6, 0.1);
        rig.box(node, COL.gold, 0.108, 0.128, 0.03, 0, 0.6, -0.08);
      }
    }
    return node;
  }

  // ---------- heads ----------
  function helm(rig, head, R, v, token) {
    // the hair: a mass behind and round the sides, under the helm's line
    rig.ball(head, rig.sphere(token ? 4 : 5, token ? 2 : 3), v.hair, R, 0, -R * 0.24, -R * 0.2, [1.08, 0.78, 0.9], [0, PI / 5, 0]);
    const segs = 6;
    if (token) rig.lathe(head, [[0.0001, R * 1.42], [R * 0.98, R * 1.08], [R * 1.15, R * 0.36]], 5, COL.steel, { r: [0.08, 0, 0] });
    else rig.lathe(head, [[0.0001, R * 1.42], [R * 0.66, R * 1.32], [R * 1.04, R * 0.92], [R * 1.15, R * 0.36]], segs, COL.steel, { r: [0.08, 0, 0] });
    rig.lathe(head, [[R * 1.2, R * 0.5], [R * 1.22, R * 0.26]], token ? 5 : segs, v.band ? COL.gold : COL.steelShade, { r: [0.08, 0, 0] });
    if (!token) {
      rig.piece(head, new THREE.ConeGeometry(R * 0.13, R * 0.4, 4, 1, true), v.band ? COL.gold : COL.steelShade, 0, R * 1.5, -R * 0.1, { r: [0.08, PI / 4, 0] });
    }
  }
  function hood(rig, f, head, R, v, d, token) {
    const C = v.cloth, C2 = new THREE.Color(C).multiplyScalar(0.86).getHex();
    // a full cap over the crown, then the sides and back open at the face
    rig.piece(head, new THREE.SphereGeometry(1, token ? 5 : 6, 2, 0, PI * 2, 0, 1.1), C, 0, R * 0.08, -R * 0.04, { s: [R * 1.2, R * 1.24, R * 1.2] });
    rig.piece(head, new THREE.SphereGeometry(1, token ? 5 : 6, token ? 2 : 3, PI * 0.74, PI * 1.52, 1.1, 1.25), C, 0, R * 0.08, -R * 0.04, { s: [R * 1.2, R * 1.24, R * 1.2] });
    // the long pointed tip drooping down the back
    if (!token) {
      // (a liripipe: the hood's long tail hanging down the back, a gold tassel at its end)
      const spine = [V(0, R * 0.8, -R * 0.66), V(0, R * 0.72, -R * 1.1), V(0, R * 0.36, -R * 1.34), V(0, -R * 0.28, -R * 1.42)];
      rig.geo(head, window.Blocky.sweep(spine, [R * 0.5, R * 0.34, R * 0.2, R * 0.06], 5, PI / 2), C);
      rig.ball(head, rig.sphere(4, 2), COL.gold, R * 0.13, 0, -R * 0.36, -R * 1.42);
    } else rig.lock(head, V(0, R * 0.9, -R * 0.6), V(0, -R * 0.1, -R * 1.3), R * 0.4, C, 0, 0.9, 3);
    // the shoulder cape, open at the front where the beard lies
    const { tl, shHalf } = d;
    rig.lathe(f.torso, token ? [[R * 0.62, tl + 0.07], [shHalf * 1.16, tl * 0.6]] : [[R * 0.62, tl + 0.07], [shHalf * 0.95, tl * 0.92], [shHalf * 1.16, tl * 0.6]], token ? 5 : 6, C2,
      { phi0: 0.62, phiLen: PI * 2 - 1.24 });
  }
  // the beard: a jaw block and a moustache on the head; the long beard on its own pivot at the head's, on the torso, so it
  // turns with the head but never swings back into the chest; braided at the end, with gold rings
  function beard(rig, f, R, v, d, token) {
    const head = f.head, bN = rig.node(f.torso, 0, f.head.position.y, f.head.position.z);
    rig.ball(head, rig.sphere(token ? 5 : 6, 3), v.beard, R * 0.8, 0, -R * 0.52, R * 0.36, [1.14, 0.8, 0.8]);
    // head-local to beard-node-local: the same origin
    const y0 = 0, k = (y) => y - y0, B = v.beard, B2 = new THREE.Color(B).multiplyScalar(0.9).getHex();
    const hy = f.head.position.y, tl = d.tl, chestZ = d.chestR + 0.03;
    // chin, the bulge over the chest, the belt (y in torso space, converted to the node's)
    const p0 = V(0, -R * 0.8, R * 0.66), p1 = V(0, k(tl * 0.62 - hy), chestZ + 0.07), p2 = V(0, k(0.06 - hy), d.waistR + 0.11);
    if (token) rig.limb(bN, p0, V(0, p2.y, p1.z), R * 0.66, R * 0.3, B, 4, false, 0.6);
    else {
      // full and round under the chin (deep enough to cover the chest), flatter as it falls to the belt
      rig.limb(bN, p0, p1, R * 0.7, R * 0.56, B, 5, false, 0.95);
      rig.limb(bN, p1, p2, R * 0.56, R * 0.3, B2, 5, false, 0.62);
    }
    if (token) { /* the token's beard ends at the belt */ } else if (v.braid === 'fork') {
      for (const s of [-1, 1]) {
        const a = V(s * R * 0.14, p2.y + 0.03, p2.z - 0.01), b = V(s * R * 0.24, p2.y - 0.17, p2.z + 0.0);
        rig.lock(bN, a, b, R * 0.16, B2, 0, 0.8, 3);
        if (!token) rig.limb(bN, V(a.x * 0.4 + b.x * 0.6, a.y * 0.4 + b.y * 0.6, a.z * 0.4 + b.z * 0.6), V(a.x * 0.25 + b.x * 0.75, a.y * 0.25 + b.y * 0.75, a.z * 0.25 + b.z * 0.75), R * 0.1, R * 0.09, COL.gold, 4, true);
      }
    } else {
      const a = V(0, p2.y + 0.03, p2.z - 0.01), b = V(0, p2.y - 0.22, p2.z + 0.0);
      rig.lock(bN, a, b, R * 0.22, B2, 0, 0.8, token ? 3 : 4);
      if (!token) rig.limb(bN, V(0, a.y * 0.45 + b.y * 0.55, a.z), V(0, a.y * 0.28 + b.y * 0.72, a.z), R * 0.13, R * 0.12, COL.gold, 4, true);
    }
    return bN;
  }

  // put every pivot back at rest so the bake's bind pose is the built pose (Blocky.make leaves it in its base pose)
  function rest(f) {
    for (const n of [f.torso, f.head, f.skirt].concat(f.legs, f.knees, f.arms, f.elbows)) n.rotation.set(0, 0, 0);
    f.hips.position.y = f.hipY;
    f.root.updateMatrixWorld(true);
  }

  // ---------- the run: longer strides with a moment off the ground, the shield and weapon kept ----------
  function runPose(f, ph, amt, base) {
    const p = window.FigureKit.P(Object.assign({}, f.base, base || {})), b = Object.assign({}, p);
    const q = ph * 0.62, s = Math.sin(q), A = 0.6 * amt;
    const leg = (u) => [A * Math.sin(u), amt * (0.2 + 1.25 * Math.max(0, Math.cos(u)) + 0.15 * Math.max(0, -Math.cos(u)))];
    const [l0, k0] = leg(q), [l1, k1] = leg(q + PI);
    p.lf0 = l0; p.k0 = k0; p.lf1 = l1; p.k1 = k1;
    p.y = 0.035 * amt * (0.5 - 0.5 * Math.cos(2 * q));
    p.lean = b.lean + 0.2 * amt; p.twist = b.twist + 0.14 * s * amt; p.roll = b.roll + 0.04 * Math.cos(q) * amt;
    p.hx = b.hx - 0.16 * amt + 0.05 * Math.sin(2 * q + 0.6) * amt;
    p.af1 = b.af1 + 0.22 * s * amt; p.af0 = b.af0 - 0.22 * s * amt;
    p.wk = amt;
    return p;
  }

  function make(ctx, B, kit, rig, o) {
    o = o || {};
    const token = !!o.token, vi = ((o.v | 0) % VARIANTS.length + VARIANTS.length) % VARIANTS.length, v = VARIANTS[vi];
    const spec = Object.assign({}, SPEC, { col: { skin: v.skin, robe: v.cloth, top: COL.mail, sleeve: v.cloth, pants: COL.pants, sandal: COL.boot, eye: COL.eye } });
    let f;
    if (token) {
      // the token borrows the kit figure's pivots, pose and walk, but none of its pieces (they go on a rig that's
      // thrown away); its own few facets go on this one
      f = B.make(kit, kit.makeRig(), spec);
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
    const S = f.spec, headH = f.H / S.heads, R = headH / 2, shHalf = S.shoulder * headH / 2, waistR = shHalf * S.waist, chestR = shHalf * 0.92;
    const tl = f.chinY - f.hipY, hipY = f.hipY, armR = Math.max(0.035, shHalf * 0.24), ua = tl * 0.5, fa = tl * 0.45, hs = R * 0.55;
    const hemR = waistR * S.hem, sk = S.skirt, mHem = -hipY * 0.36;
    const robeR = (y) => lerp(waistR * 1.08, hemR, clamp((-0.06 - y) / (hipY * sk - 0.06), 0, 1));
    const d = { R, tl, hipY, shHalf, waistR, chestR, armR, ua, fa, hs };

    if (token) {
      rig.ball(f.head, rig.sphere(5, 4), v.skin, R, 0, 0, 0, [1, 1.04, 0.96]);
      for (const s of [-1, 1]) rig.ball(f.eyes, rig.sphere(4, 2), COL.eye, R * 0.09, s * 0.36 * R, -0.02 * R, R * 0.9);
      rig.lathe(f.torso, [[R * 0.4, tl + 0.02], [shHalf * 0.92, tl * 0.82], [waistR * 0.98, -0.03]], 5, COL.mail);
      rig.lathe(f.skirt, [[waistR * 1.04, 0.05], [robeR(mHem) * 1.07 + 0.012, mHem]], 5, COL.mail);
      rig.lathe(f.skirt, [[robeR(mHem) * 0.98, mHem + 0.02], [hemR, -hipY * sk]], 5, v.cloth);
      const legR = waistR * 0.26;
      for (let i = 0; i < 2; i++) {
        rig.limb(f.knees[i], V(0, 0, 0), V(0, -hipY * 0.5 + R * 0.1, 0), legR * 1.15, legR * 1.15, COL.boot, 4, true);
        rig.ball(f.knees[i], rig.sphere(4, 2), COL.boot, R * 0.26, 0, -hipY * 0.5 + R * 0.08, R * 0.2, [1.0, 0.55, 1.45]);
        rig.limb(f.arms[i], V(0, armR, 0), V(0, -ua, 0), armR * 1.15, armR * 1.2, COL.mail, 4, true);
        rig.limb(f.elbows[i], V(0, 0.02, 0), V(0, -fa, 0), armR * 1.05, armR * 1.3, v.cloth, 4, true);
        rig.ball(f.hands[i], rig.sphere(4, 2), v.skin, hs, 0, -hs * 0.08, 0, [0.45, 0.6, 0.36]);
      }
      rig.lathe(f.torso, [[waistR * 1.06, 0.07], [waistR * 1.08, -0.04]], 5, COL.leather);
    } else {
      // the mail: a skirt to mid-thigh over the tunic with a darker lip, short sleeves, a broad belt with a gold buckle
      rig.lathe(f.skirt, [[waistR * 1.04, 0.05], [robeR(mHem) * 1.08 + 0.012, mHem], [robeR(mHem) * 1.0, mHem - 0.016]], 6, COL.mail);
      // leather bracers over the forearms (they cover the sleeve's flare)
      for (const el of f.elbows) {
        rig.ball(el, rig.sphere(5, 2), v.cloth, armR * 1.08, 0, 0, 0);
        rig.limb(el, V(0, -fa * 0.42, 0), V(0, -fa * 1.02, 0), armR * 1.25, armR * 1.5, COL.leather, 5, true);
      }
      rig.lathe(f.torso, [[waistR * 1.09, 0.075], [waistR * 1.09, -0.045]], 6, COL.leather);
      rig.box(f.torso, COL.gold, 0.1, 0.085, 0.03, 0, 0.015, waistR * 1.1 + 0.005);
      // chunky boots: a cuff over the trousers
      for (const kn of f.knees) rig.limb(kn, V(0, -hipY * 0.5 + 0.1, 0), V(0, -hipY * 0.5 + 0.02, 0), waistR * 0.33, waistR * 0.33, COL.boot, 5, true);
    }
    if (v.head === 'helm') helm(rig, f.head, R, v, token); else hood(rig, f, f.head, R, v, d, token);
    const bN = beard(rig, f, R, v, d, token);

    const wpn = weapon(rig, f, v.weapon, token);
    // the shield on the left forearm, its face outward, its top toward the thumb when the forearm is level
    const shN = rig.node(f.elbows[0], 0, 0, 0);
    curvedShield(rig, shN, basis([0, 1, 0], [0, 0, 1], [1, 0, 0], [armR * 1.4 + 0.035, -fa * 0.55, -0.05]).multiply(new THREE.Matrix4().makeScale(S_, S_, S_)), v.cloth, v.mark, token);
    f.range[1] = rig.pieces.length;

    // ---------- poses with the props ----------
    const pose0 = f.pose;
    f.pose = (p) => {
      pose0(p);
      const a = (p.lf0 + p.lf1) / 2;
      f.skirt.rotation.x = -(0.1 * a + 0.5 * Math.max(0, a - 0.25));
      // the beard turns with the head, lifts when he looks up, never swings back into his chest
      bN.rotation.set(Math.min(p.hx, 0.06) * 0.9, p.hy * 0.9, p.hz * 0.9);
      // the wrist: the weapon square to the forearm while the elbow is bent (on the shoulder, raised behind), in line
      // with it as the arm straightens (the blow, the hand at his side)
      wpn.rotation.set(PI / 2 + 1.3 * smooth((1.0 - p.e1) / 0.8), 0, 0);
      if (p.pitch !== undefined) { f.root.rotation.x = p.pitch; f.root.position.y = p.lift || 0; }
    };
    const Pf = window.FigureKit.P;
    f.base = Object.assign({}, POSES.march);
    f.stride = hipY * 1.6;
    f.gait = (ph, amt, base) => {
      if (base && base.run) return runPose(f, ph, amt, base);
      // the stance's feet give way to the walk's as he gets going; the weapon stays on the shoulder, the shield carried
      const bb = Object.assign({}, f.base, base || {}), D = Pf();
      for (const k of ['lf0', 'lf1', 'k0', 'k1', 'lo0', 'lo1']) if (bb[k] !== undefined) bb[k] = lerp(bb[k], D[k], Math.min(1, amt * 1.5));
      const p = B.walkPose(f, ph, amt, bb), b = Pf(bb);
      p.af0 = b.af0 + (p.af0 - b.af0) * 0.3; p.e0 = b.e0 + 0.05 * Math.sin(ph);
      p.af1 = b.af1 + (p.af1 - b.af1) * 0.2; p.e1 = b.e1 + 0.04 * Math.sin(ph);
      // a broad, rolling walk: more rock from foot to foot
      p.roll += 0.035 * amt * Math.cos(ph); p.lo0 += 0.04 * amt; p.lo1 += 0.04 * amt;
      return p;
    };
    f.v = vi; f.weapon = wpn; f.shield = shN; f.beardNode = bN; f.token = token;
    f.shadowR = 0.36;
    f.anim = {};
    for (const k in ANIM) f.anim[k] = (u, seed) => ANIM[k](u, seed === undefined ? f.seed : seed, f.base);
    return f;
  }

  // ---------- poses ----------
  const STANCE = { lf0: 0.3, k0: 0.24, lf1: -0.22, k1: 0.12, lo0: 0.1, lo1: 0.1 };
  const O = (...a) => Object.assign({}, ...a);
  const POSES = {
    // the weapon held upright at his right side, its head by his shoulder, the shield carried on the left arm
    march: { af0: 0.28, e0: 1.45, at0: 0.55, ao0: 0.16, af1: 0.3, e1: 1.25, ao1: 0.36, at1: -0.1, hx: 0.0, lo0: 0.07, lo1: 0.07 },
    // in guard: the shield square in front, the weapon raised over its right edge
    ready: O(STANCE, { twist: -0.22, lean: 0.1, af0: 0.5, e0: 1.5, at0: 1.0, ao0: 0.14, af1: 0.75, e1: 1.3, ao1: 0.32, at1: -0.1, hx: -0.04, hy: 0.15 }),
    // the weapon up over the right shoulder, the head of it behind
    raise: O(STANCE, { twist: -0.38, lean: -0.04, af0: 0.5, e0: 1.5, at0: 1.0, ao0: 0.14, af1: 2.6, e1: 0.55, ao1: 0.3, at1: 0.15, hx: -0.14, hy: 0.2 }),
    // the blow landed: the weapon level at chest height ahead, the weight on the front foot
    chop: O(STANCE, { lf0: 0.42, k0: 0.4, twist: 0.18, lean: 0.28, af0: 0.42, e0: 1.5, at0: 1.0, ao0: 0.14, af1: 1.35, e1: 0.12, ao1: 0.06, at1: 0.15, hx: 0.06, hy: -0.1 }),
    // the shield up before the face, the head tucked behind it, the weapon drawn back
    block: O(STANCE, { lf0: 0.45, k0: 0.5, lf1: -0.1, k1: 0.4, twist: -0.3, lean: 0.12, af0: 0.95, e0: 1.45, at0: 1.25, ao0: 0.32, af1: 0.4, e1: 1.5, ao1: 0.3, hx: 0.16, hy: 0.2 }),
    // axes up!
    cheer: { af1: 2.85, e1: 0.25, ao1: 0.35, at1: 0, af0: 0.45, e0: 1.25, at0: 0.45, ao0: 0.38, hx: -0.3, lean: -0.06 },
    // the tap moment: the shield swung round in front; the weapon hand drawn back, then beating on the shield
    thumpBack: { twist: 0.1, af0: 0.6, e0: 1.55, at0: 1.3, ao0: 0.12, af1: 0.85, e1: 1.85, ao1: 0.25, at1: 0.55, hx: 0.05, hy: 0.1 },
    thumpHit: { twist: 0.18, af0: 0.6, e0: 1.55, at0: 1.3, ao0: 0.12, af1: 1.05, e1: 1.25, ao1: 0.05, at1: 0.85, hx: 0.08, hy: 0.12 },
    // lying still on his back like a toy soldier, the shield over his chest, the weapon by his side
    lie: { af0: 0.3, e0: 1.55, at0: 1.35, ao0: 0.1, af1: 0.05, e1: 0.1, ao1: 0.2, at1: 0, hx: 0.0, hy: 0, lean: 0, twist: 0, lf0: 0, lf1: 0, k0: 0, k1: 0, lo0: 0.1, lo1: 0.1 },
  };
  const LIFT = 0.31;

  // ---------- the moving poses: pure functions of u (0..1) or t (seconds) ----------
  const pz = (base, ...o) => window.FigureKit.P(Object.assign({}, base || {}, ...o));
  const mixP = (a, b, w) => window.FigureKit.mix(a, b, w);
  const cl = (u) => clamp(u, 0, 1);
  const winP = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));
  const accel = (x) => { x = cl(x); return x * x * (2 - x); };
  function guardIdle(t, seed, base, pose) {
    const p = window.Motion.life(t, seed || 1, pz(base, pose), true);
    p.af1 += 0.04 * Math.sin(t * 1.3 + seed); p.e1 += 0.04 * Math.sin(t * 1.3 + seed + 0.8);
    p.twist += 0.03 * Math.sin(t * 0.6 + seed * 2); p.y -= 0.01 * (0.5 + 0.5 * Math.sin(t * 1.3 + seed));
    return p;
  }
  const ANIM = {
    ready: (t, seed, base) => guardIdle(t, seed, base, POSES.ready),
    strike: (u, seed, base) => {
      u = cl(u);
      const r = pz(base, POSES.ready), hit = 0.5;
      let p = mixP(r, pz(base, POSES.raise), smooth(u / (hit - 0.16)));
      p = mixP(p, pz(base, POSES.chop), accel((u - (hit - 0.12)) / 0.12));
      const rb = winP(u, hit, hit + 0.16, 0.06);
      p.af1 += 0.2 * rb; p.e1 += 0.12 * rb; p.lean -= 0.04 * rb; p.hx -= 0.04 * rb;
      return mixP(p, r, smooth((u - hit - 0.14) / (1 - hit - 0.14)));
    },
    block: (u, seed, base) => {
      u = cl(u);
      const p = mixP(pz(base, POSES.ready), pz(base, POSES.block), winP(u, 0, 1, 0.3));
      const j = u > 0.42 ? Math.sin(cl((u - 0.42) / 0.22) * PI) * (1 - cl((u - 0.42) / 0.22) * 0.4) : 0;
      p.af0 -= 0.2 * j; p.e0 += 0.1 * j; p.lean -= 0.06 * j; p.hx += 0.05 * j; p.lf1 -= 0.05 * j;
      return p;
    },
    cheer: (t, seed, base) => {
      const p = pz(base, POSES.cheer), s = Math.sin(t * 5.2 + (seed || 0));
      p.af1 += 0.12 * s; p.e1 += 0.1 * s; p.af0 += 0.06 * Math.sin(t * 5.2 + (seed || 0) + 1.2);
      p.y = 0.025 * Math.max(0, Math.sin(t * 5.2 + (seed || 0) + 0.3));
      p.hx -= 0.05 * s; p.hy += 0.15 * Math.sin(t * 0.9 + (seed || 0));
      return p;
    },
    // the tap moment: the shield comes round, three beats on it, back to the march pose
    thump: (u, seed, base) => {
      u = cl(u);
      const into = smooth(u / 0.22) * (1 - smooth((u - 0.8) / 0.2));
      let p = mixP(pz(base), pz(base, POSES.thumpBack), into);
      if (u > 0.22 && u < 0.8) {
        const k = (u - 0.22) / 0.58 * 3, ph = k - Math.floor(k), hit = ph < 0.45 ? accel(ph / 0.45) : 1 - smooth((ph - 0.45) / 0.55);
        p = mixP(p, pz(base, POSES.thumpHit), hit);
        const j = ph > 0.42 && ph < 0.62 ? Math.sin((ph - 0.42) / 0.2 * PI) : 0;
        p.af0 -= 0.06 * j; p.hx += 0.04 * j;
      }
      return p;
    },
  };
  const DUR = { strike: 1.2, block: 1.1, thump: 2.4 };
  // the topple, k 0..1: falling backwards about the heels, slow then faster, a small settle at the end
  const fall = (k) => {
    k = cl(k);
    const e = k < 0.85 ? Math.pow(k / 0.85, 2.2) : 1 + 0.04 * Math.sin((k - 0.85) / 0.15 * PI);
    return { pitch: -PI / 2 * e, lift: LIFT * smooth((e - 0.6) / 0.4) };
  };

  // ---------- the character sheet ----------
  const Q = new URLSearchParams(location.search);
  function sheet(f) {
    const yaw = parseFloat(Q.get('yaw')), name = Q.get('anim'), over = {};
    for (const kv of (Q.get('p') || '').split(',')) { const [k, v] = kv.split(':'); if (v !== undefined) over[k] = parseFloat(v); }
    const eyes = f.eyes, pose0 = f.pose;
    if (name === 'fall') f.eyes = { scale: { y: 1 } };
    if (name === 'run') { const g = f.gait; f.gait = (ph, amt, base) => g(ph, amt, Object.assign({ run: 1 }, base || {})); }
    if (Q.get('view') === 'walk') { f.pose = (p) => pose0(Object.assign(p, over)); return f; }
    f.pose = (p) => {
      const t = performance.now() / 1000;
      let shut = false;
      if (name === 'fall') {
        const k = Math.min(1, (t % 3.4) / 1.4), q = fall(k);
        p = pz(f.base, POSES.lie, { pitch: q.pitch, lift: q.lift });
        shut = k >= 1;
      } else if (DUR[name]) p = f.anim[name]((t % (DUR[name] + 0.5)) / DUR[name]);
      else if (name && f.anim[name]) p = f.anim[name](t);
      pose0(Object.assign(p, over));
      if (!isNaN(yaw)) f.root.rotation.y = yaw;
      if (name === 'fall') eyes.scale.y = shut ? 0.1 : window.Motion.blink(t, 1.3);
    };
    return f;
  }
  // all six and a token in a row, for comparing (&lineup=1&view=pose)
  function lineup(ctx, B, kit, rig) {
    let figs = [0, 1, 2, 3, 4, 5].map((v) => make(ctx, B, kit, rig, { v }));
    if (Q.get('scale') !== '1') figs.push(make(ctx, B, kit, rig, { v: 0, token: true }));
    if (Q.get('scale') === '1') {
      // for scale only (never in the scene): a 1.8 m man and a 1.2 m stand-in hobbit at either end
      const man = B.make(kit, rig, { preset: 'man', height: 1.8, col: { robe: 0xcfc4b0, mantle: 0x5d6066 } });
      const hob = B.make(kit, rig, { preset: 'child', height: 1.2, heads: 2.7, skirt: 0.55, bare: true, mantle: false, beard: 'none',
        col: { robe: 0x6a8a3a, top: 0xd9b25a, sleeve: 0xe8dcc0, pants: 0x8a6a48, hair: 0x7a5236 } });
      man.anim = {}; hob.anim = {};
      figs = [man].concat(figs, [hob]);
    }
    const root = new THREE.Object3D(), gap = Q.get('scale') === '1' ? 1.02 : 0.92, yaw = isNaN(parseFloat(Q.get('yaw'))) ? -0.3 : parseFloat(Q.get('yaw'));
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(60,45,25,0.5)'); gr.addColorStop(1, 'rgba(60,45,25,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    const blobs = figs.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; ctx.root.add(m); return m; });
    const name = Q.get('anim');
    return {
      root, H: Q.get('scale') === '1' ? 3.3 : 2.8, shadowR: 0.01, base: {},
      eyes: { scale: { set y(k) { figs.forEach((f) => { f.eyes.scale.y = k; }); }, get y() { return 1; } } },
      pose() {
        const t = performance.now() / 1000;
        figs.forEach((f, i) => {
          const x = root.position.x + (i - (figs.length - 1) / 2) * gap;
          let p = window.Motion.life(t, i + 1, pz(f.base), true);
          if (DUR[name] && f.anim[name]) p = f.anim[name](((t + i * 0.3) % (DUR[name] + 0.5)) / DUR[name]);
          else if (name && f.anim[name]) p = f.anim[name](t + i);
          f.root.position.set(x, 0, 0); f.root.rotation.set(0, yaw, 0);
          f.pose(f.follow(p));
          blobs[i].position.set(x, 0.006, 0);
        });
      },
    };
  }

  window.CHARACTERS.dwarf = {
    name: 'Dwarves of the company',
    note: 'invented by the family: short and very broad, long braided beards, mail over a bright tunic, helm or hood, axe, mattock or hammer, a big curved shield with a gold mark',
    build(ctx, B, kit, rig) {
      if (Q.get('lineup') === '1') return lineup(ctx, B, kit, rig);
      return sheet(make(ctx, B, kit, rig, { v: Q.get('v') !== null ? +Q.get('v') : 0, token: Q.get('token') === '1' }));
    },
    make, fall, poses: POSES, anim: ANIM, DUR, COL, VARIANTS, LIFT,
    // the big curved shield, for anyone else who carries one: curvedShield(rig, node, matrix, fieldHex, 'anvil' | 'runes',
    // token); shield space is x across, y up, z out of the face (0.48 x 0.64 m; scale the matrix for a man's)
    curvedShield,
  };
  // the sheet loads a character by its file name: char=dwarves
  window.CHARACTERS.dwarves = window.CHARACTERS.dwarf;
})();
