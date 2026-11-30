// horse.js: the horses of the Pelennor (DESIGN.md §6, §10; research.md §4–5). Adapted from the castle siege's approved
// knight's horse (castle-siege-long/characters/horse.js): the same body, legs, gaits and rider's seat, with the liveries
// of this battle. Built from the rig primitives in the same language as the kit figures. Horses are never hurt (DESIGN.md
// "Gentle handling"): there is no fall or hurt pose here, and the rear is short and gentle.
//
//   const h = CHARACTERS.horse.make(kit, rig, { livery, coat });     // then Blocky.finish(rig, ctx.root) once per batch
//   livery (each with a default coat; pass coat to change it):
//     'rohan'      Rohan's horses (coat bay | grey | dun | chestnut; default bay). A riding saddle and bridle, a green saddle
//                  cloth (Rohan green #3e7a3a) edged white with a small white running horse each side ("white on green, a
//                  great horse running free", VI 4), a breast strap.                                      438 triangles
//     'snowmane'   Théoden's white horse: the cloth deeper and longer, edged gold, a gold running horse,
//                  with a broad gold breast strap, a gold noseband; a long flowing white mane and tail (his name). 494 triangles
//     'firefoot'   Éomer's horse: Rohan's trappings on a fiery red-gold chestnut with a white blaze (ours: the book's
//                  colour unchecked; research-15-heroes.md wasn't written yet).                       450 triangles
//     'shadowfax'  a great silver-grey horse, a little taller (back 1.33), a sheen along his back, a long flowing mane and
//                  tail, and NO saddle, bridle or reins (Gandalf rides him bare: the seat pivot is 2 cm over his back).
//                                                                                                        318 triangles
//     'dolAmroth'  a knight's horse in a blue caparison (silver upon blue, V 8 / VI 4) with a silver swan-ship on each
//                  quarter, and the knights' high-cantled saddle (coat default grey).                    448 triangles
//     'ranger'     the Grey Company's horses, "strong and proud, but rough-haired from weather" (V 2): a rough coat
//                  (feathered fetlocks, a ragged mane), plain dark tack, a dark grey cloth and a rolled blanket behind
//                  the saddle (coat roughBay | roughGrey | roughDun; default roughBay).                470 triangles
//     'orc'        an orc captain's dark horse (ours, DESIGN.md §10.2): black or dark bay (coat black | darkBay), a black
//                  saddle cloth with a red band and torn strips at its hem (straight-cut, never points) and the
//                  Red Eye each side; no armour, nothing sharp.                                         426 triangles
//     'witchKing'  the Lord of the Nazgûl's black horse (V 4): taller (back 1.32) with a longer neck and a long mane, plain
//                  black trappings, a long black cloth, a low saddle so the seat is still 1.35.          414 triangles
//     'cart'       the castle siege's cart harness (kept for any wagon; spec.cloth a hex or null), see castle-siege-long.
//
//   Every saddled livery has the seat top at 1.35 m (z 0.10), stirrup irons at y 0.955, reins ending at (±0.07, 1.47,
//   0.36). h.seat is a pivot there that moves with the body (bob, pitch, the rear): add rider.root to it after the bake at
//   (0, rootY - 1.35, 0); with the castle siege's ride numbers (rootY 0.95) that's (0, -0.40, 0).
//
//   h.reinsDown 0..1: 0 the reins run to a rider's hands; 1 (riderless: Snowmane by the fallen king, a led or grazing
//       horse) they lie along the top of the neck. Ease it over half a second; it's read in h.pose, so it blends.
//   h.pose(p), h.set(state), h.base, h.eyes, h.shadowR, h.headTop(), h.muzzleTip(), h.follow (the lag)
//   h.gait / h.stride: the walk (what FigureKit.Script.walk uses by default)
//   h.gaits.walk | trot | gallop = { gait, stride, speed }: S.walk(pts, h.gaits.gallop.speed, h.gaits.gallop), then
//       h.set(S.sample(ct, I)). Strides match the leg swing, so the hooves stay planted at any speed; suggested speeds
//       walk 1.3, trot 3.0, gallop 5.5 m/s (the tall horses' strides and speeds are a little longer).
//   h.rear(u, base, amp): the rear, u 0..1 over about 2.6 s (amp default 0.5 rad, Snowmane 0.62): the hind hooves stay
//       planted, the haunches sink, the forelegs fold and paw once, the neck arches, and it comes down softly.
//
// Pose keys reuse the kit's bag (so Script's blends and FigureKit.idle just work); each is a delta from P()'s defaults,
// so a plain P() is the rest pose (the one it's built and baked in):
//   lf0 lf1 hind legs forward (0 left = +x, 1 right)    k0 k1 hocks flexed
//   af0 af1 fore legs forward                           e0 e1 fore knees bent (the cannon folds back)
//   at0 neck down (+)  hx head nose down (+)  hy head turn  hz head tilt   ao0 ao1 ears back (+)
//   at1 tail swish (sideways)  lo0 tail lifted back  lo1 the caparison streaming back (gallop)  y lean twist roll body
//   (a big negative lean, the rear, pivots the body about the hind hips so the hind hooves stay where they stand)
//   The rear is short and gentle by design (DESIGN.md: horses are never hurt); there is no fall pose.
//
// CHARACTERS.horse.anim (all return a pose):
//   stand(t, seed, base)        resting: breathing, a slow look about, ear and tail flicks, a hind foot rested now and then
//   graze(t, seed, base)        head down to the grass, nibbling, an ear and the tail flicking, a slow step of the head
//   toss(u, seed, base)         u 0..1 over about 1.6 s: the head comes up, shakes, settles
//   stamp(u, seed, base)        u 0..1 over about 1.2 s: one stamp of the right fore
//   tap(u, seed, base)          u 0..1 over about 3 s: a toss, two stamps and a big tail swish (the tap moment)
//   rear(u, seed, base, h, amp) the rear (h: the horse, for its legs; or call h.rear)
// The sheet: character.html?char=horse&livery=<livery>&coat=<coat>&view=turn|face|walk
//   &anim=stand|graze|toss|stamp|tap|rear|walk|trot|gallop (in place; &ph=0..1 freezes it), &yaw0= turns it,
//   &reins=down. The lineup of every livery: .scratch/chars/horses-lineup.html (a check page, not part of the scene).
window.CHARACTERS = window.CHARACTERS || {};
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const frac = (x) => x - Math.floor(x);
  const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();

  // ---------- coats: body, mane and tail, lower legs, muzzle (hoof: a dark hoof under light legs) ----------
  const COATS = {
    // Rohan's: bay (black points), grey, dun (sandy gold, black points), chestnut (red-gold, no black points)
    bay: { body: 0x8a5230, mane: 0x2e1d14, lower: 0x35231a, muzzle: 0x5e3b26 },
    grey: { body: 0xc4c0b6, mane: 0xeeeae0, lower: 0x7d7a73, muzzle: 0x6e6b66 },
    dun: { body: 0xc29a5c, mane: 0x3a2a1e, lower: 0x3f2e22, muzzle: 0x7a5a3a },
    chestnut: { body: 0x9c4a22, mane: 0x6a2c14, lower: 0x7a381a, muzzle: 0x6e3a1e },
    // Snowmane: warm white (no pure white in surfaces), a grey-pink muzzle, dark hooves
    white: { body: 0xebe7de, mane: 0xf6f3ec, lower: 0xdcd7cc, muzzle: 0x9a8f86, hoof: 0x4d4239 },
    // Firefoot (ours): a bright red-gold chestnut with a flame-red mane and copper legs
    fiery: { body: 0xa8501e, mane: 0x5c1d10, lower: 0x6e2a14, muzzle: 0x6a2e16, blaze: 0xeee8dc },
    // Shadowfax: silver-grey, cool, the mane and tail paler still; a sheen along the back
    silver: { body: 0x858c97, mane: 0xdde1e6, lower: 0x727984, muzzle: 0x5c616a, hoof: 0x3f4046, sheen: 0xaab2bd },
    // the Grey Company's: muted, darker legs, the feathered fetlocks a shade lighter
    roughBay: { body: 0x74472c, mane: 0x2a1c14, lower: 0x33241b, muzzle: 0x553826, feather: 0x4a3324 },
    roughGrey: { body: 0x9c9890, mane: 0xcfcac0, lower: 0x5e5b56, muzzle: 0x5a5753, feather: 0x8a867e },
    roughDun: { body: 0xa58656, mane: 0x342619, lower: 0x3a2b20, muzzle: 0x6a5034, feather: 0x5a4430 },
    // the Enemy's: black (warm, never pure black) and dark bay
    black: { body: 0x2f2a29, mane: 0x1b1817, lower: 0x231f1e, muzzle: 0x3a3330 },
    darkBay: { body: 0x4a2c1e, mane: 0x1c1513, lower: 0x231a16, muzzle: 0x3a261c },
    nightBlack: { body: 0x2a272d, mane: 0x17151a, lower: 0x1f1d22, muzzle: 0x34303a },
  };
  // Rohan green (#3e7a3a in DESIGN.md) a shade deeper on cloth, which the key light lifts a lot
  const ROHAN_GREEN = 0x2a5a28, ROHAN_WHITE = 0xf2efe6, ROHAN_GOLD = 0xd9a92c;
  const TACK = { leather: 0x553522, seat: 0x3e2719, iron: 0x8d969e, eye: 0x2b1d16, roll: 0x6b5d4a };
  // each livery: what it carries, and its default coat
  const LIVERIES = {
    rohan: { kind: 'riding', coat: 'bay', cloth: ROHAN_GREEN, edge: ROHAN_WHITE, badge: 'horse', badgeCol: ROHAN_WHITE, breast: 0x553522 },
    snowmane: { kind: 'riding', coat: 'white', cloth: ROHAN_GREEN, edge: ROHAN_GOLD, badge: 'horse', badgeCol: ROHAN_GOLD, breast: ROHAN_GOLD,
      boss: true, nose: ROHAN_GOLD, longMane: true, longTail: true, clothW: 0.64, clothY: 0.90, rearAmp: 0.62 },
    firefoot: { kind: 'riding', coat: 'fiery', cloth: ROHAN_GREEN, edge: ROHAN_WHITE, badge: 'horse', badgeCol: ROHAN_WHITE, breast: 0x553522 },
    shadowfax: { kind: 'bare', coat: 'silver', dL: 0.08, neckL: 0.04, longMane: true, longTail: true, noTack: true },
    dolAmroth: { kind: 'caparison', coat: 'grey', field: 0x2f4f9a, lining: 0x22396f, charge: 0xd9dde2 },
    ranger: { kind: 'riding', coat: 'roughBay', cloth: 0x4a4c51, edge: null, badge: null, rough: true, roll: true,
      tack: { leather: 0x3a2a20, seat: 0x2c211b, iron: 0x6e747a } },
    orc: { kind: 'riding', coat: 'black', cloth: 0x231e1e, edge: null, ragged: 0xa8241c, badge: 'eye', clothY: 0.97, rough: false,
      tack: { leather: 0x2a2220, seat: 0x1f1a19, iron: 0x5d5a58 } },
    witchKing: { kind: 'riding', coat: 'nightBlack', cloth: 0x1e1b20, edge: null, badge: null, dL: 0.07, neckL: 0.08, longMane: true,
      longTail: true, clothW: 0.62, clothY: 0.86, tack: { leather: 0x1f1c21, seat: 0x17151a, iron: 0x4d4b50 } },
    cart: { kind: 'cart', coat: 'bay' },
  };
  // the cart harness (kept from the castle siege)
  const HARNESS = { collar: 0x3f2618, hames: 0x9a7246, strap: 0x4a2e1d, pad: 0x33211a, bar: 0x8e6a42 };

  // ---------- measurements (the castle siege's horse; dL lengthens the legs of the tall ones) ----------
  const BODYC0 = 0.96, L0 = 0.75;
  const LEGX = 0.17, FORE_Z = 0.52, HIND_Z = -0.42, HIP_Y = L0 - BODYC0;          // hip pivots in the body's frame
  const NECK_Y = 1.10, NECK_Z = 0.58, NECK_A = 0.52, NECK_L0 = 0.62, HEAD_A = 0.74;
  const SEAT_Y = 1.35, SEAT_Z = 0.10;
  // the caparison's rings: top edge on the back, the slit tops, the hem
  const ZM = 0.10;
  const R0 = { y: 1.25, X: 0.235, Xf: 0.235, F: 0.66, B: -0.60, c: 0.10, g: 0 };
  const R1 = { y: 0.80, X: 0.315, Xf: 0.315, F: 0.94, B: -0.76, c: 0.13, g: 0 };
  const R3 = { y: 0.47, X: 0.365, Xf: 0.382, F: 1.02, B: -0.83, c: 0.14, g: 0.03 };
  const DAG = 0.065;

  // ---------- gaits: footfall offsets [hind L, hind R, fore L, fore R] as fractions of a stride, the share of it each
  // hoof is on the ground, the stride (metres per cycle), hoof lift, the dip in stance and the rise in flight ----------
  const GAITS = {
    walk: { off: [0, 0.5, 0.25, 0.75], duty: 0.6, stride: 0.95, speed: 1.3, lift: [0.07, 0.09], dip: 0.01, rise: 0 },
    trot: { off: [0, 0.5, 0.5, 0], duty: 0.4, stride: 1.45, speed: 3.0, lift: [0.11, 0.14], dip: 0.025, rise: 0.035 },
    // the gallop on the right lead: left hind, right hind, left fore, right fore, then all four in the air
    gallop: { off: [0, 0.12, 0.38, 0.5], duty: 0.3, stride: 2.2, speed: 5.5, lift: [0.12, 0.15], dip: 0.03, rise: 0.06 },
  };

  // a 4-sided tapered prism, flat faces front, back and sides (open-ended when open)
  function prism(rTop, rBot, h, open, depth) {
    const g = new THREE.CylinderGeometry(rTop * Math.SQRT2, rBot * Math.SQRT2, h, 4, 1, !!open);
    g.rotateY(Math.PI / 4);
    if (depth) g.scale(1, 1, depth);
    return g;
  }
  function triGeo(pos) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }
  // push a triangle facing `out` (flipped if its winding faces the other way)
  function tri(arr, a, b, c, out) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) { const t = b; b = c; c = t; }
    arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  }
  const outward = (p, sgn) => { const zc = clamp(p[2], -0.35, 0.5); const o = [p[0], 0, p[2] - zc]; return sgn < 0 ? o.map((v) => -v) : o; };

  // the caparison's four panels' plan points on a ring: 0 fore left, 1 hind left, 2 hind right, 3 fore right
  function plan(R, j) {
    const g = R.g;
    if (j === 0) return [[g, R.F], [R.Xf - R.c, R.F], [R.Xf, R.F - R.c], [R.Xf, ZM + g]];
    if (j === 1) return [[R.X, ZM - g], [R.X, R.B + R.c], [R.X - R.c, R.B], [g, R.B]];
    if (j === 2) return [[-g, R.B], [-(R.X - R.c), R.B], [-R.X, R.B + R.c], [-R.X, ZM - g]];
    return [[-R.Xf, ZM + g], [-R.Xf, R.F - R.c], [-(R.Xf - R.c), R.F], [-g, R.F]];
  }
  const ring = (R, j) => plan(R, j).map(([x, z]) => [x, R.y, z]);
  const flankX = (y) => (y >= R1.y ? R0.X + (R0.y - y) / (R0.y - R1.y) * (R1.X - R0.X) : R1.X + (R1.y - y) / (R1.y - R3.y) * (R3.X - R1.X));

  // ---------- the badges, drawn flat in a unit box (u forward toward the horse's head, v up); each polygon convex ----------
  // Rohan's running horse: galloping toward the head, mane and tail flying
  const RUNNER = [
    [[0.22, 0.42], [0.66, 0.44], [0.70, 0.66], [0.24, 0.64]],                              // the body
    [[0.60, 0.58], [0.72, 0.50], [0.86, 0.80], [0.76, 0.88]],                              // the neck, raised
    [[0.74, 0.86], [0.84, 0.76], [1.02, 0.70], [1.04, 0.80], [0.86, 0.94]],                 // the head, reaching
    [[0.58, 0.48], [0.68, 0.44], [0.98, 0.30], [0.95, 0.21]],                              // a foreleg flung forward
    [[0.24, 0.48], [0.36, 0.44], [0.06, 0.18], [0.0, 0.25]],                               // a hind leg flung back
    [[0.22, 0.62], [0.26, 0.54], [-0.04, 0.60], [-0.02, 0.70]],                            // the tail, streaming
  ];
  // the Red Eye: a red almond with a dark slit (plain, not frightening)
  const EYE = [[[0, 0.5], [0.24, 0.8], [0.76, 0.8], [1, 0.5], [0.76, 0.2], [0.24, 0.2]]];
  const PUPIL = [[[0.44, 0.5], [0.5, 0.78], [0.56, 0.5], [0.5, 0.22]]];
  // Dol Amroth's swan-ship: a hull, the swan's neck and head rising at the prow, a raised wing for a sail
  const SWANSHIP = [
    [[0.04, 0.40], [0.92, 0.40], [0.78, 0.18], [0.18, 0.18]],                               // the hull
    [[0.84, 0.40], [0.94, 0.40], [0.98, 0.84], [0.88, 0.86]],                               // the neck at the prow
    [[0.88, 0.86], [0.98, 0.82], [1.10, 0.74], [1.10, 0.82], [0.96, 0.94]],                 // the head and beak
    [[0.20, 0.42], [0.72, 0.42], [0.62, 0.62], [0.30, 0.98], [0.22, 0.70]],                 // the wing
    [[0.0, 0.40], [0.06, 0.40], [-0.04, 0.56]],                                             // the tail of the swan
  ];

  // ---------- the bare horse: a loft of chamfered octagons, chest to rump: z, top, bottom, half width ----------
  const BODY = [
    { z: 0.68, t: 1.07, b: 0.82, w: 0.15 },
    { z: 0.45, t: 1.25, b: 0.71, w: 0.215 },
    { z: -0.28, t: 1.25, b: 0.72, w: 0.225 },
    { z: -0.62, t: 1.18, b: 0.86, w: 0.17 },
  ];
  const oct = (s, o) => {
    o = o || 0;
    const w = s.w + o, t = s.t + o, b = s.b - o, c = (s.t - s.b) * 0.24, xi = w * 0.55;
    return [[xi, t], [w, t - c], [w, b + c], [xi, b], [-xi, b], [-w, b + c], [-w, t - c], [-xi, t]];
  };
  function bodyAt(z) {
    const B = BODY;
    if (z >= B[0].z) return B[0];
    for (let i = 0; i < B.length - 1; i++) if (z >= B[i + 1].z) {
      const k = (z - B[i].z) / (B[i + 1].z - B[i].z), m = (a) => B[i][a] + (B[i + 1][a] - B[i][a]) * k;
      return { z, t: m('t'), b: m('b'), w: m('w') };
    }
    return B[B.length - 1];
  }
  // the loft; `top` picks the facets for the sheen (7 the top, 0 and 6 its bevels) or the rest (false), or all (undefined)
  function loftBody(y0, top) {
    const arr = [], R = BODY.map((s) => oct(s).map(([x, y]) => [x, y - y0, s.z]));
    const on = (k) => top === undefined || (top ? (k === 7 || k === 0 || k === 6) : !(k === 7 || k === 0 || k === 6));
    for (let i = 0; i < R.length - 1; i++) {
      const cy = ((BODY[i].t + BODY[i].b + BODY[i + 1].t + BODY[i + 1].b) / 4) - y0;
      for (let k = 0; k < 8; k++) {
        if (!on(k)) continue;
        const p = R[i][k], q = R[i][(k + 1) % 8], r = R[i + 1][(k + 1) % 8], t = R[i + 1][k];
        const o = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2 - cy, 0];
        tri(arr, p, q, r, o); tri(arr, p, r, t, o);
      }
    }
    if (top !== true) for (const [i, dz] of [[0, 1], [R.length - 1, -1]]) {
      const c = [0, (BODY[i].t + BODY[i].b) / 2 - y0, BODY[i].z];
      for (let k = 0; k < 8; k++) tri(arr, c, R[i][k], R[i][(k + 1) % 8], [0, 0, dz]);
    }
    return triGeo(arr);
  }
  // a strap lying on a surface: a run of points, w wide along `along` (a unit vector), facing out(mid)
  function band(pts, w, along, out) {
    const arr = [], h = along.map((v) => v * w / 2);
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      const A = [p[0] - h[0], p[1] - h[1], p[2] - h[2]], B2 = [q[0] - h[0], q[1] - h[1], q[2] - h[2]];
      const C2 = [q[0] + h[0], q[1] + h[1], q[2] + h[2]], D2 = [p[0] + h[0], p[1] + h[1], p[2] + h[2]];
      const o = out([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]);
      tri(arr, A, B2, C2, o); tri(arr, A, C2, D2, o);
    }
    return triGeo(arr);
  }
  // a strap in the air (a trace): a flat box section, `up` across its width, `t` thick, along a run of points
  function strap(pts, w, t, up) {
    const arr = [], secs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const tg = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = V(...up), s = V(0, 0, 0).crossVectors(tg, u).normalize();
      u.crossVectors(s, tg).normalize();
      const P0 = V(...pts[i]), c = (su, ss) => P0.clone().addScaledVector(u, su * w / 2).addScaledVector(s, ss * t / 2).toArray();
      secs.push({ c: P0, q: [c(1, 1), c(1, -1), c(-1, -1), c(-1, 1)] });
    }
    for (let i = 0; i < secs.length - 1; i++) for (let k = 0; k < 4; k++) {
      const A = secs[i], B2 = secs[i + 1], p = A.q[k], q = A.q[(k + 1) % 4], r = B2.q[(k + 1) % 4], tt = B2.q[k];
      const m = [(p[0] + r[0]) / 2 - (A.c.x + B2.c.x) / 2, (p[1] + r[1]) / 2 - (A.c.y + B2.c.y) / 2, (p[2] + r[2]) / 2 - (A.c.z + B2.c.z) / 2];
      tri(arr, p, q, r, m); tri(arr, p, r, tt, m);
    }
    return triGeo(arr);
  }

  function make(kit, rig, spec) {
    spec = spec || {};
    const P = window.FigureKit.P, M = window.Motion, D = P();
    const LV = LIVERIES[spec.livery] || LIVERIES.rohan, kind = spec.harness ? 'cart' : LV.kind;
    const cart = kind === 'cart', riding = kind === 'riding', capa = kind === 'caparison', bare = kind !== 'caparison';
    const coat = Object.assign({}, COATS[spec.coat] || COATS[LV.coat] || COATS.bay, spec.coatCol || {});
    const C = Object.assign({}, coat, TACK, LV.tack || {}, spec.col || {});
    // spec.token (integration, for the massed Riders seen from afar): the same horse without the small tack (bridle,
    // forelock, reins, girth, breast strap, badge, cantle and pommel, stirrups): about 170 triangles fewer
    const tok = !!spec.token;
    const start = rig.pieces.length;
    const box = (nd, col, w, h, d, x, y, z, rot) => rig.box(nd, col, w, h, d, x, y, z, rot);
    // the tall horses: longer legs lift the whole body by dL; a longer neck
    const dL = LV.dL || 0, L = L0 + dL, SEG = L / 2, BODYC = BODYC0 + dL, NECK_L = NECK_L0 + (LV.neckL || 0);
    const seatD = SEAT_Y - dL;   // the seat top in the body's design frame (so it's 1.35 m in the world)

    const root = rig.node(null, 0, 0, 0);
    root.rotation.order = 'YXZ';
    // spec.back / spec.drop move the whole horse on a static node (the character sheet's face view only)
    const OFF = { y: -(spec.drop || 0), z: -(spec.back || 0) };
    const frame = OFF.y || OFF.z || spec.yaw0 ? rig.node(root, 0, OFF.y, OFF.z) : root;
    if (spec.yaw0) { frame.rotation.y = spec.yaw0; frame.updateMatrixWorld(true); }
    const body = rig.node(frame, 0, BODYC, 0);
    // by(y): a height in the design frame (the castle siege's horse, back at 1.25) as a position on the body
    const by = (y) => y - BODYC0;
    const f = { legs: [], knees: [], arms: [], elbows: [], ears: [], hooves: [], flaps: [], spec, rig, livery: spec.livery || 'rohan' };

    // the barrel: under a caparison only its underside shows; bare, a loft from chest to rump (with a sheen on top)
    if (capa) box(body, coat.body, 0.40, 0.50, 1.07, 0, by(0.97), 0.015);
    else if (coat.sheen) { rig.geo(body, loftBody(BODYC0, false), coat.body); rig.geo(body, loftBody(BODYC0, true), coat.sheen); }
    else rig.geo(body, loftBody(BODYC0), coat.body);

    // the neck: a deep arched block leaning forward, the mane along its crest
    const neck = rig.node(body, 0, by(NECK_Y), NECK_Z);
    const d = V(0, Math.cos(NECK_A), Math.sin(NECK_A)), n = V(0, Math.sin(NECK_A), -Math.cos(NECK_A));
    const at = (along, back) => d.clone().multiplyScalar(along).addScaledVector(n, back || 0);
    let c = at(0.25 + (NECK_L - NECK_L0) / 2);
    box(neck, coat.body, 0.27, NECK_L + 0.2, 0.33, c.x, c.y, c.z, [NECK_A, 0, 0]);
    if (LV.rough) {
      // a ragged mane: three uneven blocks along the crest
      [[0.12, 0.2, 0.15, 0.0], [0.33, 0.22, 0.17, 0.012], [0.54, 0.2, 0.13, -0.01]].forEach(([al, ln, dp, x]) => {
        const q = at(al + (NECK_L - NECK_L0), 0.165 + dp / 2 - 0.03);
        box(neck, coat.mane, 0.11, ln, dp, x, q.y, q.z, [NECK_A + 0.08, 0, 0]);
      });
    } else {
      c = cart ? at(0.43, 0.19) : at(0.34 + (NECK_L - NECK_L0) / 2, 0.19);
      if (LV.longMane) c = at(0.34 + (NECK_L - NECK_L0) / 2, 0.21);
      box(neck, coat.mane, LV.longMane ? 0.12 : 0.1, cart ? 0.46 : NECK_L, LV.longMane ? 0.17 : 0.12, c.x, c.y, c.z, [NECK_A, 0, 0]);
    }
    // a long mane falls in three locks down the right side of the neck, each raked back a little, uneven at the ends
    if (LV.longMane) {
      const k = NECK_L / NECK_L0;
      // they hang straight down from the crest (the neck leans forward, so they step down it like layers)
      [[0.16, 0.30], [0.42, 0.26]].forEach(([al, ln], i) => {
        const q = at(al * k + 0.04, 0.15);
        box(neck, coat.mane, 0.05, ln, 0.17, -0.148 - 0.006 * i, q.y - ln / 2 + 0.04, q.z, [0, 0, 0.06]);
      });
    }

    // the head: a long block angled down, the muzzle, the eyes on the upper corners, two ears, a forelock
    const hp = at(NECK_L), head = rig.node(neck, hp.x, hp.y, hp.z);
    const dh = V(0, -Math.sin(HEAD_A), Math.cos(HEAD_A)), uh = V(0, Math.cos(HEAD_A), Math.sin(HEAD_A));
    const hat = (along, up, x) => dh.clone().multiplyScalar(along).addScaledVector(uh, up || 0).setX(x || 0);
    c = hat(0.2);
    box(head, coat.body, 0.26, 0.3, 0.5, c.x, c.y, c.z, [HEAD_A, 0, 0]);
    c = hat(0.5, -0.03);
    box(head, coat.muzzle, 0.21, 0.23, 0.27, c.x, c.y, c.z, [HEAD_A, 0, 0]);
    const ec = hat(0.08, 0.1), eyes = rig.node(head, 0, ec.y, ec.z);
    for (const s of [-1, 1]) rig.ball(eyes, kit.ball(4, 2), C.eye, 0.046, s * 0.126, 0, 0, null, [0, 0.6155, -Math.PI / 4]);
    for (const s of [-1, 1]) {
      c = hat(-0.03, 0.13, s * 0.075);
      const ear = rig.node(head, c.x, c.y, c.z);
      rig.piece(ear, new THREE.ConeGeometry(0.055, 0.18, 3), coat.body, 0, 0.08, 0, { r: [-0.2, Math.PI / 6, -s * 0.28] });
      f.ears.push(ear);
    }
    // a white blaze down the face (Firefoot)
    if (coat.blaze) { c = hat(0.3, 0.152); box(head, coat.blaze, 0.06, 0.012, 0.36, 0, c.y, c.z, [HEAD_A, 0, 0]); }
    // the forelock between the ears, lying on the forehead
    c = hat(0.06, 0.165);
    if (!tok) box(head, coat.mane, LV.rough ? 0.13 : 0.11, 0.035, 0.17, 0, c.y, c.z, [HEAD_A + (LV.rough ? 0.1 : 0), 0, 0]);
    // the bridle: a headstall behind the eyes and a noseband round the muzzle (none on Shadowfax)
    if (!LV.noTack && !tok) {
      c = hat(0.0);
      box(head, C.leather, 0.285, 0.325, 0.04, c.x, c.y, c.z, [HEAD_A, 0, 0]);
      // (the noseband sits on the muzzle, past the end of the head block, so it shows)
      c = hat(0.49, -0.03);
      box(head, LV.nose || C.leather, 0.235, 0.255, 0.05, c.x, c.y, c.z, [HEAD_A, 0, 0]);
    }

    // the tail: raked back from the croup (a long full tail on the great horses)
    const tail = rig.node(body, 0, by(bare ? 1.15 : 1.29), bare ? -0.62 : -0.6);
    rig.limb(tail, V(0, 0.05, 0.0), V(0, 0.07, -0.16), 0.06, 0.075, coat.mane, 4, true, 0.8);
    if (LV.longTail) rig.limb(tail, V(0, 0.07, -0.14), V(0, -0.86 - dL, -0.36), 0.09, 0.065, coat.mane, 4, false, 0.8);
    else rig.limb(tail, V(0, 0.07, -0.14), V(0, -0.76, -0.32), 0.075, 0.055, coat.mane, 4, false, 0.8);

    // four legs on hip pivots, a joint at the knee (fore) or hock (hind); the cannons dark on a bay
    for (const fore of [false, true]) for (const sx of [1, -1]) {
      const hip = rig.node(body, sx * LEGX, HIP_Y, fore ? FORE_Z : HIND_Z), knee = rig.node(hip, 0, -SEG, 0);
      // bare, the forearm and the gaskin are fuller and run up into the body
      if (capa) rig.piece(hip, prism(0.085, 0.065, SEG + 0.12, true, 1.15), coat.body, 0, -(SEG + 0.12) / 2 + 0.12, 0);
      else rig.piece(hip, prism(fore ? 0.088 : 0.092, 0.064, SEG + 0.2, true, fore ? 1.2 : 1.45), coat.body, 0, -(SEG + 0.2) / 2 + 0.2, fore ? 0 : -0.02);
      if (coat.hoof) {
        // light legs show a dark hoof
        box(knee, coat.lower, 0.115, SEG - 0.04, 0.13, 0, -SEG / 2 + 0.05, 0);
        rig.piece(knee, prism(0.062, 0.066, 0.07, true, 1.1), coat.hoof, 0, -SEG + 0.035, 0.005);
      } else box(knee, coat.lower, 0.115, SEG + 0.03, 0.13, 0, -SEG / 2 + 0.015, 0);
      // rough-haired: feathered fetlocks flaring over the hoof
      if (LV.rough) rig.piece(knee, prism(0.066, 0.088, 0.13, true, 1.1), coat.feather || coat.lower, 0, -SEG + 0.08, -0.01);
      f.hooves.push(rig.node(knee, 0, -SEG, 0));
      if (fore) { f.arms.push(hip); f.elbows.push(knee); } else { f.legs.push(hip); f.knees.push(knee); }
    }
    // hooves[] order: hind L, hind R, fore L, fore R

    // ---------- the caparison (Dol Amroth): blue cloth in four panels with a dagged hem, a swan-ship each side ----------
    for (let j = 0; j < 4; j++) if (capa) f.flaps.push(rig.node(body, 0, by(R3.y), 0));
    const flapLeg = [() => f.arms[0], () => f.legs[0], () => f.legs[1], () => f.arms[1]];
    const skinFor = (j) => (x, y) => {
      const w = clamp((R1.y - (y - OFF.y - dL)) / (R1.y - R3.y), 0, 1);
      return [[body, 1 - w], [f.flaps[j], w]];
    };
    const sh = (p) => [p[0], p[1] + dL, p[2]];   // cloth is built in the horse's own frame
    if (capa) {
      for (let j = 0; j < 4; j++) {
        const a0 = ring(R0, j), a1 = ring(R1, j), a3 = ring(R3, j), cloth = [], lining = [];
        for (let s = 0; s < 3; s++) {
          for (const [A, B, arr, sgn] of [[a0, a1, cloth, 1], [a1, a3, cloth, 1], [a1, a3, lining, -1]]) {
            const p = A[s], q = A[s + 1], r = B[s + 1], t = B[s];
            const mid = [(p[0] + r[0]) / 2, 0, (p[2] + r[2]) / 2], o = outward(mid, sgn);
            tri(arr, sh(p), sh(q), sh(r), o); tri(arr, sh(p), sh(r), sh(t), o);
          }
          const h0 = a3[s], h1 = a3[s + 1], u0 = a1[s], u1 = a1[s + 1];
          const len = Math.hypot(h1[0] - h0[0], h1[2] - h0[2]), nT = Math.max(1, Math.round(len / 0.17));
          for (let k = 0; k < nT; k++) {
            const L3 = (t) => [h0[0] + (h1[0] - h0[0]) * t, h0[1], h0[2] + (h1[2] - h0[2]) * t];
            const m = (k + 0.5) / nT, hm = L3(m), um = [u0[0] + (u1[0] - u0[0]) * m, u0[1], u0[2] + (u1[2] - u0[2]) * m];
            const dv = [hm[0] - um[0], hm[1] - um[1], hm[2] - um[2]], dl = Math.hypot(dv[0], dv[1], dv[2]);
            const tip = [hm[0] + dv[0] / dl * DAG, hm[1] + dv[1] / dl * DAG, hm[2] + dv[2] / dl * DAG];
            tri(cloth, sh(L3((k + 0.06) / nT)), sh(L3((k + 0.94) / nT)), sh(tip), outward(hm, 1));
          }
        }
        rig.geo(frame, triGeo(cloth), LV.field, skinFor(j));
        rig.geo(frame, triGeo(lining), LV.lining, skinFor(j));
      }
      const roof = [], top = [0, 1.31, 0.03];
      for (let j = 0; j < 4; j++) {
        const a0 = ring(R0, j);
        for (let s = 0; s < 3; s++) tri(roof, sh(top), sh(a0[s]), sh(a0[s + 1]), [0, 1, 0]);
      }
      rig.geo(frame, triGeo(roof), LV.field, () => [[body, 1]]);
      // the swan-ship on each quarter, sailing toward the head
      const S = 0.42, zc = -0.33, yc = 0.92;
      for (const sx of [1, -1]) {
        const arr = [];
        const pt = (u, v) => { const y = yc + (v - 0.55) * S; return sh([sx * (flankX(y) + 0.012), y, zc + (u - 0.5) * S]); };
        for (const poly of SWANSHIP) for (let k = 1; k < poly.length - 1; k++) tri(arr, pt(...poly[0]), pt(...poly[k]), pt(...poly[k + 1]), [sx, 0, 0]);
        rig.geo(frame, triGeo(arr), LV.charge, skinFor(sx > 0 ? 1 : 2));
      }
      // the knights' saddle: a seat with a high cantle, a front bow, stirrups
      box(body, C.seat, 0.40, 0.07, 0.41, 0, by(SEAT_Y - 0.035), SEAT_Z + 0.005);
      box(body, C.leather, 0.42, 0.27, 0.065, 0, by(1.47), -0.11, [-0.22, 0, 0]);
      box(body, C.leather, 0.24, 0.16, 0.07, 0, by(1.41), 0.31, [0.28, 0, 0]);
      for (const sx of [1, -1]) {
        rig.limb(body, V(sx * 0.215, by(1.31), 0.14), V(sx * 0.322, by(0.995), 0.14), 0.016, 0.016, C.leather, 3, true);
        const g = new THREE.CylinderGeometry(0.05, 0.05, 0.085, 3, 1, true);
        g.rotateX(Math.PI / 2);
        g.rotateZ(Math.PI);
        rig.piece(body, g, C.iron, sx * 0.33, by(0.955), 0.14);
      }
    }
    // the seat pivot for a rider: 1.35 m in the world on every horse (on Shadowfax 2 cm over his bare back)
    const seat = rig.node(body, 0, by(seatD), SEAT_Z);

    // the reins: from the bit to a rider's hands above the withers, in two runs that meet at a pivot (mid). Ridden, the
    // mid pivot stays halfway along the straight line; with h.reinsDown = 1 (riderless) both pivots move onto the neck
    // and the reins lie along its top from behind the ears to the withers (see f.pose)
    root.updateMatrixWorld(true);
    const reins = [];
    for (const sx of (cart || LV.noTack || tok ? [] : [1, -1])) {
      const bitH = hat(0.47, -0.09, sx * 0.118), a = head.localToWorld(bitH.clone()), b = frame.localToWorld(V(sx * 0.07, 1.47 + dL * 0.5, 0.36));
      const m = a.clone().add(b).multiplyScalar(0.5);
      const Mn = rig.node(body, ...body.worldToLocal(m.clone()).toArray()), Hn = rig.node(body, ...body.worldToLocal(b.clone()).toArray());
      for (const [p0, p1, n0, n1] of [[a, m, head, Mn], [m, b, Mn, Hn]]) {
        const ab = V(0, 0, 0).subVectors(p1, p0), L2 = ab.lengthSq();
        const g = kit.limbGeo(frame.worldToLocal(p0.clone()), frame.worldToLocal(p1.clone()), 0.014, 0.014, 3, true);
        rig.geo(frame, g, C.leather, (x, y, z) => {
          const t = clamp(((x - p0.x) * ab.x + (y - p0.y) * ab.y + (z - p0.z) * ab.z) / L2, 0, 1);
          return [[n0, 1 - t], [n1, t]];
        });
      }
      const ex = sx * (LV.longMane ? 0.105 : 0.095);
      reins.push({ bitH, Mn, Hn, hand: Hn.position.clone(),
        dropM: at(NECK_L - 0.12, 0.182).setX(ex), dropH: at(0.1, 0.182).setX(ex) });
    }
    f.reinsDown = 0;

    if (cart) buildHarness();
    if (riding) buildRiding();
    // the riding saddle (Rohan, the Grey Company, the orc captains, the Witch-king): a saddle cloth over the back and down
    // both sides (edged, ragged or plain, a badge toward its back corner), a girth, a breast strap, a saddle with a low
    // cantle and pommel (seat top at 1.35 m), stirrups
    function buildRiding() {
      const Y = (y) => by(y), ZS = SEAT_Z - 0.02, sS = bodyAt(ZS);
      const ringAt = (sec, o, z) => oct(sec, o).map(([x, y]) => [x, Y(y), z]);
      const outFrom = (yc) => (m) => [m[0], m[1] - Y(yc), 0];
      const CW = LV.clothW || 0.56, yl = LV.clothY || 0.99, xs = sS.w + 0.008;
      // the cloth: over the back and down both sides
      {
        const r = ringAt(sS, 0.008, ZS);
        const run = [[r[1][0], Y(yl), r[1][2]], r[1], r[0], r[7], r[6], [r[6][0], Y(yl), r[6][2]]];
        rig.geo(body, band(run, CW, [0, 0, 1], outFrom((sS.t + sS.b) / 2)), LV.cloth);
      }
      const yTop = sS.t - (sS.t - sS.b) * 0.24;   // where the cloth turns over the back's bevel
      for (const sx of [1, -1]) {
        const X = sx * (xs + 0.006), z0 = ZS - CW / 2, z1 = ZS + CW / 2, o = [sx, 0, 0];
        // the edge: a band along the hem and up both ends
        if (LV.edge) {
          const arr = [], EW = 0.05, q = (y, z) => [X, Y(y), z];
          tri(arr, q(yl, z0), q(yl, z1), q(yl + EW, z1), o); tri(arr, q(yl, z0), q(yl + EW, z1), q(yl + EW, z0), o);
          for (const [za, zb] of [[z0, z0 + 0.04], [z1 - 0.04, z1]]) {
            tri(arr, q(yl + EW, za), q(yl + EW, zb), q(yTop, zb), o); tri(arr, q(yl + EW, za), q(yTop, zb), q(yTop, za), o);
          }
          rig.geo(body, triGeo(arr), LV.edge);
        }
        // ragged: a red band along the hem and, below it, uneven black strips of torn cloth (straight-cut, never points)
        if (LV.ragged) {
          const band2 = [], tabs = [], nT = 5, q = (y, z) => [X, Y(y), z], BH = 0.045;
          tri(band2, q(yl, z0), q(yl, z1), q(yl + BH, z1), o); tri(band2, q(yl, z0), q(yl + BH, z1), q(yl + BH, z0), o);
          for (let k = 0; k < nT; k++) {
            const za = z0 + (z1 - z0) * (k + 0.06) / nT, zb = z0 + (z1 - z0) * (k + 0.9) / nT, ln = [0.09, 0.05, 0.11, 0.04, 0.08][(k + (sx > 0 ? 0 : 2)) % 5];
            tri(tabs, q(yl + 0.005, za), q(yl + 0.005, zb), q(yl - ln, zb), o); tri(tabs, q(yl + 0.005, za), q(yl - ln, zb), q(yl - ln + 0.015, za), o);
          }
          rig.geo(body, triGeo(band2), LV.ragged);
          rig.geo(body, triGeo(tabs), LV.cloth);
        }
        // the badge toward the cloth's back corner
        if (LV.badge && !tok) {
          const yc = (yl + yTop) / 2 + 0.005, zc = ZS - CW / 2 + 0.17, S = LV.badge === 'eye' ? 0.15 : 0.19;
          const P2 = (u, v, lift) => [sx * (xs + 0.006 + lift), Y(yc + (v - 0.5) * S * (LV.badge === 'eye' ? 0.8 : 1)), zc + (u - 0.5) * S];
          const draw = (polys, col, lift) => {
            const arr = [];
            for (const poly of polys) for (let k = 1; k < poly.length - 1; k++) tri(arr, P2(...poly[0], lift), P2(...poly[k], lift), P2(...poly[k + 1], lift), o);
            rig.geo(body, triGeo(arr), col);
          };
          if (LV.badge === 'horse') draw(RUNNER, LV.badgeCol, 0.006);
          else { draw(EYE, 0xc8321e, 0.006); draw(PUPIL, 0x2a1414, 0.011); }
        }
      }
      // the girth round the barrel just behind the elbows
      if (!tok) {
        const sG = bodyAt(0.24), r = ringAt(sG, 0.016, 0.24);
        rig.geo(body, band([r[1], r[2], r[3], r[4], r[5], r[6]], 0.07, [0, 0, 1], outFrom((sG.t + sG.b) / 2)), C.leather);
      }
      // the breast strap: from the girth's top on each side, round the front of the chest (a gold boss for the king)
      if (LV.breast && !tok) {
        // (below the neck's base, so it shows as one band from the side)
        const zs = 0.3, s0 = bodyAt(zs), s1 = bodyAt(0.6), yb = 0.91;
        const run = [[s0.w + 0.014, Y(1.06), zs], [s1.w + 0.014, Y(yb), 0.6], [0.11, Y(yb - 0.035), 0.695],
          [-0.11, Y(yb - 0.035), 0.695], [-(s1.w + 0.014), Y(yb), 0.6], [-(s0.w + 0.014), Y(1.06), zs]];
        rig.geo(body, band(run, LV.boss ? 0.07 : 0.055, [0, 1, 0], (m) => [m[0], 0, m[2] - 0.35]), LV.breast);
      }
      // the saddle: a seat sitting on the back up to 1.35, a low cantle behind and a pommel in front
      box(body, C.seat, 0.36, seatD - sS.t + 0.02, 0.42, 0, Y((seatD + sS.t) / 2 - 0.01), SEAT_Z);
      if (!tok) {
        box(body, C.leather, 0.34, 0.12, 0.07, 0, Y(seatD + 0.035), SEAT_Z - 0.21, [-0.3, 0, 0]);
        box(body, C.leather, 0.22, 0.1, 0.08, 0, Y(seatD + 0.025), SEAT_Z + 0.22, [0.3, 0, 0]);
      }
      // the Grey Company's rolled blanket, strapped behind the cantle
      if (LV.roll) {
        const g = new THREE.CylinderGeometry(0.065, 0.065, 0.44, 6, 1, false);
        g.rotateZ(Math.PI / 2);
        rig.piece(body, g, C.roll, 0, Y(sS.t + 0.06), SEAT_Z - 0.33);
      }
      // the stirrups: leathers from the seat's sides, irons hanging where a rider's feet are (0.955 m in the world)
      for (const sx of (tok ? [] : [1, -1])) {
        rig.limb(body, V(sx * 0.185, Y(1.31 - dL), 0.14), V(sx * 0.3, Y(0.995 - dL), 0.14), 0.016, 0.016, C.leather, 3, true);
        const g = new THREE.CylinderGeometry(0.05, 0.05, 0.085, 3, 1, true);
        g.rotateX(Math.PI / 2);
        g.rotateZ(Math.PI);
        rig.piece(body, g, C.iron, sx * 0.305, Y(0.955 - dL), 0.14);
      }
    }
    function buildHarness() {
      const H = Object.assign({}, HARNESS, spec.harnessCol || {});
      const NP = V(0, by(NECK_Y), NECK_Z), A0 = 0.1;
      const cp = (x, nn, al) => NP.clone().addScaledVector(d, al).addScaledVector(n, nn).setX(x);
      const half = [[neck, 0.5], [body, 0.5]], onCollar = () => half;
      const IN = [[0.16, 0.15], [0.12, 0.19], [-0.12, 0.19], [-0.16, 0.15], [-0.16, -0.15], [-0.12, -0.19], [0.12, -0.19], [0.16, -0.15]];
      const OUT = [[0.255, 0.12], [0.12, 0.28], [-0.12, 0.28], [-0.255, 0.12], [-0.275, -0.17], [-0.14, -0.33], [0.14, -0.33], [0.275, -0.17]];
      {
        const arr = [], sec = [];
        for (let k = 0; k < 8; k++) {
          const q = [cp(IN[k][0], IN[k][1], A0 + 0.05), cp(OUT[k][0], OUT[k][1], A0 + 0.065), cp(OUT[k][0], OUT[k][1], A0 - 0.06), cp(IN[k][0], IN[k][1], A0 - 0.06)];
          const c2 = q.reduce((a, b) => a.add(b), V(0, 0, 0)).multiplyScalar(0.25);
          sec.push({ q: q.map((v) => v.toArray()), c: c2 });
        }
        for (let k = 0; k < 8; k++) for (let e = 0; e < 4; e++) {
          const A = sec[k], B = sec[(k + 1) % 8], p = A.q[e], q = A.q[(e + 1) % 4], r = B.q[(e + 1) % 4], t = B.q[e];
          const o = [(p[0] + r[0]) / 2 - (A.c.x + B.c.x) / 2, (p[1] + r[1]) / 2 - (A.c.y + B.c.y) / 2, (p[2] + r[2]) / 2 - (A.c.z + B.c.z) / 2];
          tri(arr, p, q, r, o); tri(arr, p, r, t, o);
        }
        rig.geo(body, triGeo(arr), H.collar, onCollar);
      }
      for (const sx of [1, -1]) {
        const b0 = cp(sx * 0.25, -0.25, A0 + 0.07), b1 = cp(sx * 0.283, 0.02, A0 + 0.07), b2 = cp(sx * 0.12, 0.37, A0 + 0.06);
        rig.geo(body, kit.limbGeo(b0, b1, 0.026, 0.028, 4, false), H.hames, onCollar);
        rig.geo(body, kit.limbGeo(b1, b2, 0.028, 0.02, 4, false), H.hames, onCollar);
      }
      const ZB = 0.1, sB = bodyAt(ZB), Y = (y) => by(y);
      const ring2 = (sec, o, z) => oct(sec, o).map(([x, y]) => [x, Y(y), z]);
      const outFrom = (yc) => (m) => [m[0], m[1] - Y(yc), 0];
      const clothCol = spec.cloth === null ? null : typeof spec.cloth === 'number' ? spec.cloth : 0x231e1e;
      if (clothCol !== null) {
        const r = ring2(sB, 0.008, ZB - 0.01), yl = Y(1.0);
        const run = [[r[1][0], yl, r[1][2]], r[1], r[0], r[7], r[6], [r[6][0], yl, r[6][2]]];
        rig.geo(body, band(run, 0.34, [0, 0, 1], outFrom((sB.t + sB.b) / 2)), clothCol);
      }
      {
        const r = ring2(sB, 0.016, ZB);
        rig.geo(body, band([...r, r[0]], 0.075, [0, 0, 1], outFrom((sB.t + sB.b) / 2)), H.strap);
      }
      box(body, H.pad, 0.3, 0.1, 0.2, 0, Y(sB.t + 0.06), ZB);
      const tugX = sB.w + 0.035;
      for (const sx of [1, -1]) box(body, H.strap, 0.045, 0.11, 0.1, sx * tugX, Y(1.0), ZB);
      {
        const run = [0, -0.28, -0.56].map((z) => [0, Y(bodyAt(z).t + 0.014), z]);
        run.push([0, Y(1.24), -0.66]);
        rig.geo(body, band(run, 0.06, [1, 0, 0], () => [0, 1, -0.2]), H.strap);
      }
      rig.box(tail, H.strap, 0.15, 0.14, 0.07, 0, 0.06, -0.05);
      {
        const yb = Y(1.045), run = [];
        for (const z of [-0.16, -0.4, -0.62]) run.push([bodyAt(z).w + 0.014, yb, z]);
        run.push([0.15, yb, -0.634], [-0.15, yb, -0.634]);
        for (const z of [-0.62, -0.4, -0.16]) run.push([-(bodyAt(z).w + 0.014), yb, z]);
        rig.geo(body, band(run, 0.07, [0, 1, 0], (m) => [m[0], 0, m[2] + 0.2]), H.strap);
        const sH = bodyAt(-0.36), r = ring2(sH, 0.014, -0.36);
        const hip = [[r[1][0], yb, -0.36], r[1], r[0], r[7], r[6], [r[6][0], yb, -0.36]];
        rig.geo(body, band(hip, 0.05, [0, 0, 1], outFrom((sH.t + sH.b) / 2)), H.strap);
      }
      const hook = (sx) => cp(sx * 0.29, -0.06, A0 + 0.03);
      const END = { x: 0.33, y: 0.86, z: -1.03 };
      for (const sx of [1, -1]) {
        const h0 = hook(sx), pts = [h0.toArray(), [sx * tugX, Y(1.0), ZB], [sx * 0.3, Y(0.93), -0.42], [sx * END.x, Y(END.y), END.z]];
        const z0 = h0.z, z1 = ZB;
        rig.geo(body, strap(pts, 0.055, 0.02, [0, 1, 0]), H.strap, (x, y, z) => {
          const w = 0.5 * clamp(((z - OFF.z) - z1) / (z0 - z1), 0, 1);
          return [[neck, w], [body, 1 - w]];
        });
      }
      if (spec.swingle !== false) box(body, H.bar, 2 * END.x + 0.08, 0.06, 0.06, 0, Y(END.y), END.z - 0.01);
      const hk = (sx) => { const v = hook(sx); return { x: v.x, y: v.y + BODYC, z: v.z }; };
      f.hitch = {
        traceEnds: [{ x: END.x, y: END.y, z: END.z }, { x: -END.x, y: END.y, z: END.z }],
        bar: { x: 0, y: END.y, z: END.z - 0.01, width: 2 * END.x + 0.08 },
        tugs: [{ x: tugX, y: 1.0, z: ZB }, { x: -tugX, y: 1.0, z: ZB }],
        hooks: [hk(1), hk(-1)],
      };
      f.hitchNode = rig.node(body, 0, Y(END.y), END.z - 0.01);
      f.harness = true;
    }

    f.eyes = eyes;
    f.range = [start, rig.pieces.length];
    // H sets the sheet's layout and the baked shade (darker toward the ground); the real height is 1.9 to the ears
    f.H = 3.4; f.height = 1.9 + dL + (LV.neckL || 0) * 0.8; f.chinY = -5;
    f.shadowR = 1.0;
    f.root = root; f.body = body; f.neck = neck; f.head = head; f.tail = tail; f.seat = seat;
    f.saddle = { x: 0, y: SEAT_Y, z: SEAT_Z };
    f.dL = dL; f.legLength = L;
    f.headTop = () => head.localToWorld(V(0, 0.28, 0.05));
    f.muzzleTip = () => head.localToWorld(hat(0.63, -0.08));
    f.base = {};

    // the rear pivots the body about the hind hips: the body's z shift that keeps them over the hind hooves (0 in the
    // gaits, whose pitch stays small)
    const bodyZ = (th) => {
      const s = smooth((-th - 0.1) / 0.2);
      return s * (HIND_Z - (HIP_Y * Math.sin(th) + HIND_Z * Math.cos(th)));
    };
    // every key is a delta from P()'s defaults
    const dl = (p, k) => p[k] - D[k];
    const flapRest = f.flaps.map((fl) => fl.position.clone());
    f.pose = (p) => {
      const th = dl(p, 'lean');
      body.position.set(0, BODYC + dl(p, 'y'), bodyZ(th));
      body.rotation.set(th, dl(p, 'twist'), dl(p, 'roll'));
      neck.rotation.x = dl(p, 'at0');
      head.rotation.set(dl(p, 'hx'), dl(p, 'hy'), dl(p, 'hz'));
      for (let i = 0; i < 2; i++) {
        f.legs[i].rotation.x = -dl(p, 'lf' + i);
        f.knees[i].rotation.x = -dl(p, 'k' + i);
        f.arms[i].rotation.x = -dl(p, 'af' + i);
        f.elbows[i].rotation.x = dl(p, 'e' + i);
        f.ears[i].rotation.x = dl(p, 'ao' + i);
      }
      tail.rotation.set(Math.max(0, dl(p, 'lo0')), 0, dl(p, 'at1'));
      // the reins: halfway along the line from the bit to the hands, or (riderless) lying along the top of the neck
      const rd = clamp(f.reinsDown || 0, 0, 1);
      for (const r of reins) {
        _v1.copy(r.bitH).applyEuler(head.rotation).add(head.position).applyEuler(neck.rotation).add(neck.position);
        _v1.add(r.hand).multiplyScalar(0.5);
        _v2.copy(r.dropM).applyEuler(neck.rotation).add(neck.position);
        r.Mn.position.lerpVectors(_v1, _v2, rd);
        _v2.copy(r.dropH).applyEuler(neck.rotation).add(neck.position);
        r.Hn.position.lerpVectors(r.hand, _v2, rd);
      }
      // the caparison's panels slide with their legs, and stream back at speed
      const trail = dl(p, 'lo1');
      for (let j = 0; j < f.flaps.length; j++) {
        const leg = flapLeg[j](), sw = Math.sin(-leg.rotation.x);
        f.flaps[j].position.set(flapRest[j].x, flapRest[j].y + 0.04 * Math.max(0, trail), flapRest[j].z + 0.11 * sw - 0.06 * trail);
      }
    };

    // ---------- the legs solved to reach a hoof target (z forward, y up, in the root's frame) ----------
    const LZ = [HIND_Z, HIND_Z, FORE_Z, FORE_Z];
    function reach(p, i, th, BY, tz, ty) {
      const sn = Math.sin(th), cs = Math.cos(th), bz = bodyZ(th);
      const yH = BY + HIP_Y * cs - LZ[i] * sn, zH = bz + HIP_Y * sn + LZ[i] * cs;
      const dz = tz - zH, dy = ty - yH;
      const dd = Math.min(L * 0.9999, Math.hypot(dz, dy)), g = Math.atan2(dz, -dy), b = Math.acos(dd / L);
      const j = i & 1;
      if (i >= 2) { p['af' + j] = D['af' + j] + g + b + th; p['e' + j] = D['e' + j] + 2 * b; }
      else { p['lf' + j] = D['lf' + j] + g - b + th; p['k' + j] = D['k' + j] + 2 * b; }
    }

    // ---------- the gaits: each hoof planted through its stance while the body passes over it, then lifted and swung
    // forward; the body's height and pitch fit the legs ----------
    const xs = [0, 0, 0, 0], hs = [0, 0, 0, 0], vs = [0, 0, 0, 0], st = [0, 0, 0, 0];
    function makeGait(G0, name) {
      const G = Object.assign({}, G0, { stride: G0.stride * L / L0, speed: G0.speed * L / L0 });
      const fn = (ph, amt, base) => {
        const p = P(Object.assign({}, f.base, base || {}));
        const u = ph / TAU, X = G.duty * G.stride * amt / 2;
        const Lr = L * (1 - 0.015 * amt), H0 = Math.sqrt(Math.max(0.05, Lr * Lr - X * X));
        for (let i = 0; i < 4; i++) {
          const v = frac(u - G.off[i]);
          vs[i] = v;
          if (v < G.duty) { const k = v / G.duty; xs[i] = X * (1 - 2 * k); hs[i] = 0; st[i] = Math.sin(Math.PI * k); }
          else {
            const k = (v - G.duty) / (1 - G.duty);
            xs[i] = X * (-1 + 2 * smooth(k)); hs[i] = G.lift[i < 2 ? 0 : 1] * amt * Math.sin(Math.PI * Math.pow(k, 0.8)); st[i] = -1;
          }
        }
        const pairH = (a, b) => {
          if (st[a] >= 0 || st[b] >= 0) return H0 - G.dip * amt * Math.max(st[a], st[b], 0);
          const s0 = Math.min(vs[a] - G.duty, vs[b] - G.duty), s1 = Math.min(1 - vs[a], 1 - vs[b]);
          return H0 + G.rise * amt * Math.sin(Math.PI * s0 / Math.max(1e-6, s0 + s1));
        };
        const Hh = pairH(0, 1), Hf = pairH(2, 3);
        const sn = clamp((Hh - Hf) / (FORE_Z - HIND_Z), -0.3, 0.3), th = Math.asin(sn), cs = Math.cos(th);
        const BY = Hf - HIP_Y * cs + FORE_Z * sn;
        p.y = D.y + BY - BODYC;
        p.lean = D.lean + th;
        for (let i = 0; i < 4; i++) reach(p, i, th, BY, LZ[i] + xs[i], hs[i] + 0.004);
        const w = u * TAU;
        if (name === 'walk') {
          p.at0 += 0.06 * amt * Math.sin(2 * w + 1.2); p.hx += 0.07 * amt * Math.sin(2 * w + 1.8);
          p.hz += 0.03 * amt * Math.sin(w); p.roll += 0.02 * amt * Math.cos(w);
          p.at1 += 0.18 * amt * Math.sin(w + 1); p.lo0 += 0.05 * amt;
        } else if (name === 'trot') {
          p.at0 += 0.03 * amt * Math.sin(2 * w + 0.5); p.hx += 0.04 * amt * Math.sin(2 * w + 1.0);
          p.at1 += 0.1 * amt * Math.sin(w); p.lo0 += 0.25 * amt + 0.05 * amt * Math.sin(2 * w); p.lo1 += 0.3 * amt;
        } else {
          // the gallop: the neck reaches out and pumps once a stride, ears pricked, tail and caparison streaming
          p.at0 += amt * (0.22 + 0.13 * Math.sin(w - 0.4)); p.hx += amt * (-0.12 + 0.1 * Math.sin(w + 0.3));
          p.ao0 -= 0.1 * amt; p.ao1 -= 0.1 * amt;
          p.lo0 += amt * (0.75 + 0.1 * Math.sin(w + 1.5)); p.at1 += 0.06 * amt * Math.sin(2 * w);
          p.lo1 += amt * (1 + 0.25 * Math.sin(w + 2.0));
        }
        p.wk = amt;
        return p;
      };
      return { gait: fn, stride: G.stride, speed: G.speed, name };
    }
    f.gaits = { walk: makeGait(GAITS.walk, 'walk'), trot: makeGait(GAITS.trot, 'trot'), gallop: makeGait(GAITS.gallop, 'gallop') };
    f.gait = f.gaits.walk.gait; f.stride = f.gaits.walk.stride;

    // ---------- the rear: u 0..1 over about 2.6 s. Up (0–0.36), a held moment with one slow paw of the forelegs
    // (0.36–0.6), down softly (0.6–0.92), a small settle. The hind hooves never move. ----------
    f.rear = (u, base, amp) => {
      amp = amp || LV.rearAmp || 0.5;
      const p = P(Object.assign({}, f.base, base || {}));
      u = clamp(u, 0, 1);
      const e = u < 0.36 ? smooth(u / 0.36) : u < 0.6 ? 1 : 1 - smooth((u - 0.6) / 0.32);
      const settle = Math.sin(Math.PI * clamp((u - 0.86) / 0.14, 0, 1));
      const th = -amp * e, sn = Math.sin(th), cs = Math.cos(th);
      // the hind hips sink a little as the weight goes back onto the haunches
      const hipH = L * 0.995 - 0.1 * e - 0.015 * settle;
      const BY = hipH - HIP_Y * cs + HIND_Z * sn;
      p.y = D.y + BY - BODYC;
      p.lean = D.lean + th;
      reach(p, 0, th, BY, HIND_Z, 0.004); reach(p, 1, th, BY, HIND_Z, 0.004);
      // the forelegs: reaching for their spots on the ground near the bottom, folded up under the chest in the air
      const q = P();
      reach(q, 2, th, BY, FORE_Z, 0.004); reach(q, 3, th, BY, FORE_Z, 0.004);
      const tuck = smooth(e / 0.45), paw = Math.sin(Math.PI * clamp((u - 0.34) / 0.3, 0, 1));
      for (const j of [0, 1]) {
        const lead = j === 1 ? 1 : 0.55;
        const af = D['af' + j] + 1.25 + 0.15 * paw * lead * (j ? 1 : -1), ek = D['e' + j] + 1.5 - 0.45 * paw * lead;
        p['af' + j] = q['af' + j] + (af - q['af' + j]) * tuck;
        p['e' + j] = q['e' + j] + (ek - q['e' + j]) * tuck;
      }
      // the neck arches, the nose comes in, ears pricked, the tail lifts clear of the ground
      p.at0 += 0.34 * e; p.hx += 0.12 * e; p.ao0 -= 0.12 * e; p.ao1 -= 0.12 * e;
      p.lo0 += 0.95 * e; p.at1 += 0.12 * Math.sin(u * TAU * 1.5) * e;
      p.hz += 0.06 * paw;
      return p;
    };

    // follow-through on the head, neck, ears and tail, none on the legs and body (the hooves must stay planted)
    f.follow = M.lag({ hx: 0.16, hy: 0.3, hz: 0.18, at0: 0.2, at1: 0.3, ao0: 0.06, ao1: 0.06,
      af0: 1e-4, af1: 1e-4, e0: 1e-4, e1: 1e-4, lean: 1e-4, twist: 1e-4, roll: 1e-4 });
    f.seed = rig.figures.length * 2.3 + 0.7;
    f.floor = null;
    f.set = (s) => {
      if (s.hide) { root.scale.setScalar(1e-4); return; }
      root.scale.setScalar(1);
      const y = s.y !== undefined && s.y !== null ? s.y : f.floor ? f.floor(s.x, s.z) : 0;
      root.position.set(s.x, y + (s.lift || 0), s.z);
      root.rotation.set(s.pitch || 0, s.yaw, 0);
      f.pose(f.follow(s.pose || P(f.base)));
    };
    f.pose(P());
    rig.figures.push(f);
    return f;
  }

  // ---------- poses (static) and the moving versions ----------
  const rel = (o) => { const p = window.FigureKit.P(), r = {}; for (const k in o) r[k] = p[k] + o[k]; return r; };
  const POSES = {
    stand: {},
    toss: { at0: -0.32, hx: -0.4, ao0: 0.25, ao1: 0.25, lo0: 0.35 },
    stamp: { af1: 0.42, e1: 1.25, at0: -0.08, hx: -0.1 },
    // head down to the grass: the neck swung down, the head turned nose-down, ears eased back
    graze: { at0: 1.84, hx: -1.06, ao0: 0.22, ao1: 0.22 },
  };
  const hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
  const win = (s, a, b, e) => window.Motion.win(s, a, b, e);
  const addRel = (p, o, w) => { for (const k in o) p[k] += o[k] * w; return p; };
  // an ear flicks now and then, the tail swishes
  function flicks(p, t, seed) {
    const T = 3.1, u = t + seed * 5, nn = Math.floor(u / T), r = hash(nn, seed);
    const g = win(u - nn * T - r * 1.8, 0, 0.5, 0.2);
    if (r < 0.5) p.ao0 += 0.7 * g; else p.ao1 += 0.7 * g;
    p.at1 += 0.28 * Math.sin(t * 1.9 + seed) * (0.6 + 0.4 * Math.sin(t * 0.37 + seed * 2));
    return p;
  }
  const stampLift = (k) => (k < 0.62 ? smooth(k / 0.62) : 1 - smooth((k - 0.62) / 0.3));
  const anim = {
    // standing: breathing, a slow look about, ear and tail flicks, the weight off one hind foot now and then
    stand(t, seed, base) {
      const p = window.FigureKit.P(Object.assign({}, base || {}));
      p.y += 0.004 * Math.sin(t * 1.5 + seed);
      p.hy += 0.3 * Math.sin(t * 0.17 + seed) * Math.sin(t * 0.09 + seed * 2);
      p.hx += 0.06 * Math.sin(t * 0.29 + seed);
      p.at0 += 0.05 * Math.sin(t * 0.23 + seed * 3);
      const ws = Math.max(0, Math.sin(t * 0.15 + seed * 5)) ** 2;
      p.k0 += 0.22 * ws; p.lf0 += 0.06 * ws; p.roll -= 0.012 * ws;
      return flicks(p, t, seed);
    },
    // grazing: the head down at the grass, nibbling (small quick dips), moving slowly to a new bite now and then
    graze(t, seed, base) {
      const p = window.FigureKit.P(Object.assign({}, base || {}));
      addRel(p, POSES.graze, 1);
      p.y += 0.004 * Math.sin(t * 1.5 + seed);
      const nib = Math.max(0, Math.sin(t * 6.5 + seed)) * (0.5 + 0.5 * Math.sin(t * 0.7 + seed));
      p.hx += 0.06 * nib; p.at0 -= 0.02 * nib;
      p.hy += 0.22 * Math.sin(t * 0.21 + seed) + 0.05 * Math.sin(t * 0.9 + seed * 2);
      p.hz += 0.06 * Math.sin(t * 0.33 + seed);
      const ws = Math.max(0, Math.sin(t * 0.13 + seed * 5)) ** 2;
      p.k1 += 0.2 * ws; p.lf1 += 0.05 * ws;
      return flicks(p, t, seed);
    },
    // u 0..1 over about 1.6 s: the head comes up, shakes side to side, and settles
    toss(u, seed, base) {
      const p = window.FigureKit.P(Object.assign({}, base || {}));
      const w = win(u, 0, 1, 0.3);
      addRel(p, POSES.toss, w);
      p.hy += 0.35 * w * Math.sin(u * TAU * 2.5 + (seed || 0));
      p.hz += 0.2 * w * Math.sin(u * TAU * 2.5 + (seed || 0) + 1.2);
      return p;
    },
    // u 0..1 over about 1.2 s: the right forefoot lifts and comes down with a stamp, the head dips with it
    stamp(u, seed, base) {
      const p = window.FigureKit.P(Object.assign({}, base || {}));
      const k = clamp((u - 0.1) / 0.8, 0, 1), lift = stampLift(k);
      addRel(p, POSES.stamp, lift);
      p.y -= 0.012 * lift;
      p.at1 += 0.3 * Math.sin(u * TAU) * win(u, 0, 1, 0.25);
      return p;
    },
    // the tap moment, u 0..1 over about 3 s: a head toss, two stamps of the right forefoot, a big swish of the tail
    tap(u, seed, base) {
      const p = anim.toss(clamp(u / 0.5, 0, 1), seed, base);
      for (const [a, b] of [[0.44, 0.7], [0.68, 0.94]]) {
        const lift = stampLift(clamp((u - a) / (b - a), 0, 1));
        addRel(p, POSES.stamp, lift);
        p.y -= 0.012 * lift;
      }
      p.at1 += 0.55 * Math.sin(u * TAU * 1.5) * win(u, 0.1, 1, 0.2);
      p.lo0 += 0.25 * win(u, 0.1, 1, 0.2);
      return p;
    },
    // the rear needs the horse (its legs): anim.rear(u, seed, base, h, amp) is h.rear(u, base, amp)
    rear(u, seed, base, h, amp) { return h.rear(u, base, amp); },
  };

  window.CHARACTERS.horse = {
    name: 'The horses of the Pelennor',
    note: '&livery=rohan|snowmane|firefoot|shadowfax|dolAmroth|ranger|orc|witchKing (&coat=bay|grey|dun|chestnut|black|darkBay|roughGrey…)',
    make,
    anim,
    gaits: GAITS,
    liveries: Object.keys(LIVERIES),
    coats: Object.keys(COATS),
    build(ctx, B, kit, rig) {
      const q = new URLSearchParams(location.search), view = q.get('view'), face = view === 'face';
      const num = (k, v) => (q.get(k) !== null ? parseFloat(q.get(k)) : v);
      // the sheet's face camera sits 3.2 m out for a human head: set the horse back and down so its head is there
      const h = make(kit, rig, { coat: q.get('coat') || undefined, livery: q.get('livery') || 'rohan', back: num('back', face ? 1.12 : 0), drop: num('drop', face ? 0.12 : 0), yaw0: num('yaw0', 0) });
      if (face) h.H = 1.6;
      if (q.get('reins') === 'down') h.reinsDown = 1;
      (window.__horses = window.__horses || []).push(h);
      // &anim= shows a gait or a moment in place on any still view (&ph= freezes it at 0..1)
      const an = q.get('anim'), ph0 = parseFloat(q.get('ph'));
      if (an && view !== 'walk') {
        const lagged = h.follow;
        const LEN = { tap: 3, toss: 1.6, stamp: 1.2, rear: 2.6 };
        h.follow = () => {
          const t = performance.now() / 1000;
          let p;
          if (h.gaits[an]) { const G = h.gaits[an]; p = G.gait(isNaN(ph0) ? t * G.speed / G.stride * TAU : ph0 * TAU, 1); }
          else if (LEN[an]) { const T = LEN[an], u = isNaN(ph0) ? (t % (T + 0.8)) / T : ph0; p = an === 'rear' ? h.rear(u) : anim[an](u, 1); }
          else if (an === 'graze') p = anim.graze(isNaN(ph0) ? t : ph0 * 10, h.seed);
          else p = anim.stand(t, h.seed);
          return isNaN(ph0) ? lagged(p) : p;
        };
      }
      return h;
    },
    poses: { stand: rel(POSES.stand), toss: rel(POSES.toss), stamp: rel(POSES.stamp), graze: rel(POSES.graze) },
  };
})();
