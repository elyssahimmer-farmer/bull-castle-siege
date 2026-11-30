// orcs.js: the host of Mordor under the Red Eye (DESIGN.md §6 orcSnaga, orcSoldier, uruk, orcArcher, orcPike, orcCaptain;
// decisions 2 and 6; research.md §5 the book, §9 the films' look, which the family chose for the armour and weapons).
// Book: "fanged, bow-legged and long-armed" (TT III 3), "of varying size" (RotK VI 1), curved swords (scimitars), the Red Eye
// "painted ... on their helmets, and on their shields". Films: scrappy one-off dark plates, sharp-edged "secateur" armour,
// rust, jagged blades, the Uruk crossbow. The family's gentle handling: tusks and scars the blocky way (two chunky tusks up
// from the lower jaw, a pale scar stripe on a cheek or brow), the studio's dot eyes and no mouth, green-grey to dark skin;
// no skulls, trophies, wounds or gore; tough and a bit comic, never frightening. The big curved shield (chin to knee, a
// Roman scutum) is the family's choice (decision 6).
//
// The kinds (o.kind):
//   snaga    a small orc (1.38 m): short, bow-legged, long-armed, ragged tunic, leather cap, a short scimitar, a small round
//            shield with the Red Eye.
//   soldier  an orc of Mordor (1.62 m): dark mail, mismatched sharp plates, an iron cap, a scimitar, the big curved shield.
//   uruk     an Uruk of Mordor (1.92 m): tall and broad, dark skin, heavy dark plate, greaves, a crested helm with the Red
//            Eye, a broad cleaver-sword (o.weapon 'pike': a pike instead, the big shield on his back), the big shield.
//   archer   an orc archer (1.58 m): leather jerkin, a leather cap, a short horn bow (the book's; o.crossbow: true for the
//            films' Uruk crossbow), a quiver at the right hip, the big shield slung on his back.
//   pike     an orc pikeman (1.64 m): mail and plates, an iron cap, a 4 m pike with a barbed head, the shield on his back.
//   captain  an orc captain (1.74 m, invented, DESIGN §6): heavier plate, a tall helm with the Red Eye and a ragged red plume,
//            a scimitar, no shield; rides a dark horse (another file) with the ride poses.
//
//   CHARACTERS.orc.make(ctx, B, kit, rig, { kind, v: 0..3, token, crossbow, weapon })   → a Blocky figure f
//     v: the variation: skin tone, tusk size, which side the scar is on (cheek or brow), and the helm's shape.
//     token: the light build for the massed ranks (same pivots, poses, props and anims; about 250-320 triangles).
//   f.kind, f.group ('shield' | 'blade' | 'archer' | 'xbow' | 'pike'), f.base (his stand), f.anim.<name>(u or t), f.lieLift,
//   f.ride (captain: { saddleTop 1.35, hipY, hipAboveOrigin, rootY }), f.weapon / f.shield / f.bow / f.xbow / f.pike nodes.
//   CHARACTERS.orc.poses[group].<name>, .anim[group].<name>(u|t, seed, base), .DUR[group].<name> seconds,
//   CHARACTERS.orc.fall(k, f) → { pitch, lift } (the toy-soldier topple, k 0..1), CHARACTERS.orc.KINDS, .COL.
//   Per-kind entries for the design's keys: CHARACTERS.orcSnaga / orcSoldier / uruk / orcArcher / orcPike / orcCaptain
//   (.make(ctx, B, kit, rig, o) with the kind filled in).
//
// The anims (pure functions: u 0..1 over DUR seconds, or t seconds for the loops; each starts and ends on his stand or
// ready pose, so a Script hold can chain them: S.hold(n * D, (s) => ({ pose: f.anim.strike((s % D) / D) }))):
//   every kind: stand(t) (breathing, shifting, glancing), jeer(t) (the cheer: weapon pumped overhead, a little hop, the
//     head jutting), shake(u) 2.4 s (the TAP MOMENT: the weapon shaken overhead), lie (a pose; see falling).
//   shield (snaga, soldier, uruk): ready(t), strike(u) 1.2 s (raised over the right shoulder and brought down onto the
//     other man's shield at chest height, about 1.0-1.2 m ahead; never at a face), block(u) 1.1 s (the shield up, a blow
//     lands with a jolt).
//   blade (captain on foot): ready(t), strike(u) 1.2 s, block(u) 1.0 s (the scimitar raised across to catch a blow).
//   archer: shoot(u) 2.6 s (an arrow from the quiver, a high draw, loose, back), shootLevel(u) 2.4 s (a flatter shot).
//     The string follows the right hand and the arrow shows while it's on the string (as the siege archers).
//   xbow (archer with crossbow: true): shoot(u) 2.8 s (aim, a jolt as it looses, lowered and spanned again).
//   pike (pike, uruk with weapon 'pike'): ready(t) (levelled in both hands), thrust(u) 1.4 s (reaches 3.2 m ahead: keep
//     the other man's shield beyond that), block(u) 1.1 s (the shaft held across), brace(t) (kneeling, the butt grounded).
//   captain ride poses: poses.blade.ride / rideStrikeUp / rideStrikeDown / ridePoint / rideCheer, and anim.blade.ride(t),
//     rideStrike(u) 1.4 s, rideShake(u) 2.4 s (his tap moment on horseback), ridePoint(u) 2.4 s (sending the line on).
//     Put his root at f.ride.rootY in the horse's frame (the hip pivot 6 cm above the 1.35 m seat), x 0, z at the seat.
// Walking: Script.walk(points, speed, f) marches with the loose walk, a bow-legged roll, the shield (or bow, or upright pike)
//   keeping its hold; about 1.0 m/s (snaga 0.9, uruk 1.15). Pass opt.base = () => ({ run: 1 }) to run (about 2.4 m/s), or
//   () => ({ flee: 1 }) to flee at the end (2.6 m/s): running flat out, arms flailing, the weapon waved over his head,
//   glancing back over his shoulder. (A pike flees with his pike upright.)
// Falling (the toy soldier): blend to poses[group].lie and drive the Script state's pitch and lift with
//   CHARACTERS.orc.fall(k, f); he tips over backwards stiffly, lies on his back, the shield over his chest (or under him if
//   it's slung), and as he passes halfway the weapon leaves his hand and lies flat beside him. Close his eyes
//   (f.eyes.scale.y = 0.1) once he lies. Nobody is struck once down.
// On the sheet: character.html?char=orcs&kind=<kind>&v=<0..3>[&token=1][&crossbow=1][&weapon=pike][&anim=<name>]
//   [&base=run|flee|ready|ride] (the walk view runs or flees with it; ride sits him) [&horse=1] (a stand-in horse back)
//   [&yaw=] [&p=af1:1.2,...] (try angles). &anim=fall loops the topple.
(function () {
  'use strict';
  window.CHARACTERS = window.CHARACTERS || {};
  if (window.CHARACTERS.orc) return;
  const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const cl = (u) => clamp(u, 0, 1);
  const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();
  const mixHex = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();

  // Mordor's palette (DESIGN §1): black #1e1a1a and red #b3261e; orc skin #6f7a52 / #8a8a6a, Uruk skin #5a5048
  const COL = {
    iron: 0x3e3b38, ironHi: 0x5c5750, ironDk: 0x2e2c2a, rust: 0x8a4a2a, rustDk: 0x6a3820, mail: 0x4c4b4e,
    leather: 0x5e4230, leatherDk: 0x45301f, rag: 0x6d5c44, ragDk: 0x56483a, tunic: 0x5a2c26, tunicDk: 0x47241f,
    wraps: 0x5a4c3c, boot: 0x3a2c22, tusk: 0xeee5c8, eye: 0x1c1410, hair: 0x2a2420,
    black: 0x221c1c, red: 0xb3261e, ember: 0xe9862e, rimWood: 0x5a3422,
    blade: 0x8e9396, bladeHi: 0xa9adae, grip: 0x3a2a20, shaft: 0x6a4e34, horn: 0x3e3128, hornTip: 0xd9cdb0,
    string: 0xd8cfb4, arrow: 0x8a7050, fletch: 0x3a3230, plume: 0xb3261e, plumeDk: 0x8e1e18, cloak: 0x6e211c,
  };
  const SKIN = { orc: [0x6f7a52, 0x8a8a6a, 0x5f6b48, 0x7c7658], uruk: [0x5a5048, 0x4d4743, 0x63574a, 0x55524b] };
  const HAIRS = [0x3a2e26, 0x30302a, 0x4a3a2c, 0x352a24];

  // body: Blocky spec numbers (height m, heads, hip, shoulder, waist), arm length scale, skirt length
  const KINDS = {
    snaga: { name: 'Snaga (a small orc)', height: 1.38, heads: 2.45, hip: 0.27, shoulder: 1.04, waist: 0.84, arm: 1.32, skirt: 0.62, skin: 'orc', bow: 0.2, hunch: 0.16 },
    soldier: { name: 'Orc of Mordor', height: 1.62, heads: 2.7, hip: 0.28, shoulder: 1.14, waist: 0.8, arm: 1.16, skirt: 0.56, skin: 'orc', bow: 0.14, hunch: 0.12 },
    uruk: { name: 'Uruk of Mordor', height: 1.92, heads: 3.0, hip: 0.31, shoulder: 1.34, waist: 0.76, arm: 1.1, skirt: 0.56, skin: 'uruk', bow: 0.06, hunch: 0.06 },
    archer: { name: 'Orc archer', height: 1.58, heads: 2.7, hip: 0.28, shoulder: 1.08, waist: 0.8, arm: 1.14, skirt: 0.56, skin: 'orc', bow: 0.14, hunch: 0.1 },
    pike: { name: 'Orc pikeman', height: 1.64, heads: 2.7, hip: 0.28, shoulder: 1.14, waist: 0.8, arm: 1.14, skirt: 0.56, skin: 'orc', bow: 0.12, hunch: 0.1 },
    captain: { name: 'Orc captain', height: 1.74, heads: 2.85, hip: 0.29, shoulder: 1.24, waist: 0.78, arm: 1.1, skirt: 0.6, skin: 'orc', bow: 0.1, hunch: 0.08 },
  };

  // ---------- geometry helpers ----------
  // triangles grouped by colour, each turned so its normal leans the way `want` says (flat shading makes winding the
  // only thing that matters)
  const _n = V(0, 0, 0), _a = V(0, 0, 0), _b = V(0, 0, 0);
  function Tris() {
    const groups = new Map();
    const T = {
      tri(col, a, b, c, want) {
        _a.subVectors(b, a); _b.subVectors(c, a); _n.crossVectors(_a, _b);
        if (want && _n.dot(want) < 0) { const t = b; b = c; c = t; }
        if (!groups.has(col)) groups.set(col, []);
        groups.get(col).push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      },
      quad(col, a, b, c, d, want) { T.tri(col, a, b, c, want); T.tri(col, a, c, d, want); },
      // a convex polygon fanned from its first point
      fan(col, pts, want) { for (let i = 1; i + 1 < pts.length; i++) T.tri(col, pts[0], pts[i], pts[i + 1], want); },
      put(rig, node, M) {
        for (const [col, arr] of groups) {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
          if (M) g.applyMatrix4(M);
          rig.geo(node, g, col);
        }
      },
    };
    return T;
  }
  // a pyramid from base centre a to tip b, n sides, base radius r (ry: the other radius, for a flat one); no base cap
  // (it's always sunk into what it grows from)
  function spike(rig, node, a, b, r, col, n, ry, roll) {
    const T = Tris(), dir = V(0, 0, 0).subVectors(b, a).normalize();
    const u = Math.abs(dir.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
    const e1 = V(0, 0, 0).crossVectors(dir, u).normalize(), e2 = V(0, 0, 0).crossVectors(dir, e1).normalize();
    if (roll) { const c = Math.cos(roll), s = Math.sin(roll), t1 = e1.clone(); e1.multiplyScalar(c).addScaledVector(e2, s); e2.multiplyScalar(c).addScaledVector(t1, -s); }
    const ring = [];
    for (let k = 0; k < n; k++) { const q = k / n * PI * 2; ring.push(a.clone().addScaledVector(e1, Math.cos(q) * r).addScaledVector(e2, Math.sin(q) * (ry || r))); }
    for (let k = 0; k < n; k++) {
      const p = ring[k], q = ring[(k + 1) % n], mid = V(0, 0, 0).addVectors(p, q).multiplyScalar(0.5).sub(a);
      T.tri(col, p, q, b, mid);
    }
    T.put(rig, node);
  }
  // a flat outline (x, y) extruded `d` thick, in a frame where +y runs along it, x is the edge direction and the flats
  // face ±x after the turn: shape x → node z, thickness → node x (the siege swords' frame)
  function slab(rig, node, pts, d, col, M) {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, steps: 1, curveSegments: 1 });
    g.translate(0, 0, -d / 2); g.rotateY(-PI / 2);
    if (M) g.applyMatrix4(M);
    rig.geo(node, g, col);
  }
  // cloth round a vertical axis between angles a0..a1 (0 the front, +x the left), through a profile of [r, y] rows top
  // first, with a dagged hem: a point hanging below every panel (the snaga's rags, the captain's cloak)
  function ragged(rig, node, prof, a0, a1, n, col, dag, seed) {
    const T = Tris(), P = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r);
    for (let k = 0; k < n; k++) {
      const b0 = a0 + (a1 - a0) * k / n, b1 = a0 + (a1 - a0) * (k + 1) / n, bm = (b0 + b1) / 2, out = P(bm, 1, 0);
      const jig = (j) => (((j + (seed || 0)) * 7) % 3) * 0.33;
      for (let i = 0; i + 1 < prof.length; i++) {
        const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], last = i + 2 === prof.length;
        const yb0 = last ? y1 + dag * 0.3 * jig(k) : y1, yb1 = last ? y1 + dag * 0.3 * jig(k + 1) : y1;
        T.quad(col, P(b0, r0, y0), P(b1, r0, y0), P(b1, r1, yb1), P(b0, r1, yb0), out);
        if (last) T.tri(col, P(b0, r1, yb0), P(b1, r1, yb1), P(bm, r1 * 0.99, y1 - dag * (0.8 + 0.4 * jig(k + 2))), out);
      }
    }
    T.put(rig, node);
  }
  const basis = (sx, sy, sz, pos, rot) => {
    const m = new THREE.Matrix4().makeBasis(V(...sx), V(...sy), V(...sz));
    if (rot) m.premultiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])));
    return m.premultiply(new THREE.Matrix4().makeTranslation(pos[0], pos[1], pos[2]));
  };
  const rAt = (prof, y) => { for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; if (y <= y0 && y >= y1) return r0 + (r1 - r0) * (y0 - y) / Math.max(1e-6, y0 - y1); } return prof[prof.length - 1][0]; };

  // ---------- the Red Eye: a red almond, an ember-orange iris, a black slit pupil (2D, unit size: 1 wide) ----------
  const ALMOND = [[0.5, 0], [0.28, 0.17], [0, 0.23], [-0.28, 0.17], [-0.5, 0], [-0.28, -0.17], [0, -0.23], [0.28, -0.17]];
  const ALMOND_T = [[0.5, 0], [0, 0.23], [-0.5, 0], [0, -0.23]];
  const SLIT = [[0, 0.17], [0.045, 0], [0, -0.17], [-0.045, 0]];
  // paints the eye of width w centred at (cx, cy), mapped onto a surface by place(x, y, lift) → Vector3; want(x, y) the
  // way out of the surface there
  function paintEye(T, w, cx, cy, place, want, token) {
    const lay = (pts, s, col, lift) => {
      const P = [V(0, 0, 0)].concat(pts).map((q) => (q.isVector3 ? place(cx, cy, lift) : place(cx + q[0] * w * s, cy + q[1] * w * s, lift)));
      const loop = P.slice(1).concat([P[1]]);
      for (let i = 0; i + 1 < loop.length; i++) T.tri(col, P[0], loop[i], loop[i + 1], want(cx, cy));
    };
    lay(token ? ALMOND_T : ALMOND, 1, COL.red, 0.004);
    if (!token) lay(ALMOND, 0.62, COL.ember, 0.007);
    lay(SLIT, token ? 1.1 : 1, COL.black, token ? 0.007 : 0.01);
  }

  // ---------- shields ----------
  // The big curved shield (a scutum, chin to knee): a black field curved round a vertical axis, on a rusty iron-rimmed
  // board a little larger, so the rim shows round the edge; the Red Eye in the middle. Shield space: x across, y up, the
  // face toward +z, the curve's axis behind at z = -Rc.
  function scutum(rig, node, M, H, token) {
    const W = H * 0.64, Rc = W * 0.95, n = token ? 2 : 4, A = W / Rc, e = 0.028, th = 0.04;
    const T = Tris(), P = (a, y, r) => V(r * Math.sin(a), y, r * Math.cos(a) - Rc), out = (a) => V(Math.sin(a), 0, Math.cos(a));
    const h = H / 2, A2 = A / 2 + e / Rc, h2 = h + e;
    for (let k = 0; k < n; k++) {
      const a0 = -A / 2 + k * A / n, a1 = a0 + A / n, am = (a0 + a1) / 2;
      T.quad(COL.black, P(a0, -h, Rc), P(a1, -h, Rc), P(a1, h, Rc), P(a0, h, Rc), out(am));
      const b0 = -A2 + k * 2 * A2 / n, b1 = b0 + 2 * A2 / n, bm = (b0 + b1) / 2, rf = Rc - 0.008, rb = Rc - th;
      T.quad(COL.rimWood, P(b0, -h2, rf), P(b1, -h2, rf), P(b1, h2, rf), P(b0, h2, rf), out(bm));
      if (!token) T.quad(COL.rustDk, P(b0, -h2, rb), P(b1, -h2, rb), P(b1, h2, rb), P(b0, h2, rb), out(bm).negate());
      T.quad(COL.rust, P(b0, h2, rf), P(b1, h2, rf), P(b1, h2, rb), P(b0, h2, rb), V(0, 1, 0));
      T.quad(COL.rust, P(b0, -h2, rf), P(b1, -h2, rf), P(b1, -h2, rb), P(b0, -h2, rb), V(0, -1, 0));
    }
    for (const s of [-1, 1]) T.quad(COL.rust, P(s * A2, -h2, rf()), P(s * A2, h2, rf()), P(s * A2, h2, Rc - th), P(s * A2, -h2, Rc - th), V(s * Math.cos(A2), 0, -Math.sin(A2) * s * s));
    function rf() { return Rc - 0.008; }
    paintEye(T, W * 0.8, 0, H * 0.04, (x, y, lift) => P(x / Rc, y, Rc + lift), (x) => out(x / Rc), token);
    T.put(rig, node, M);
    return { W, H };
  }
  // the small round shield (the snaga's): a flat octagon of hide over wood, bevelled at the rim, the Red Eye on it
  function buckler(rig, node, M, r, token) {
    const n = token ? 6 : 8, T = Tris(), F = V(0, 0, 1), B = 0.018, t = 0.016;
    const ring = (rr, z) => { const o = []; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * PI * 2; o.push(V(Math.cos(a) * rr, Math.sin(a) * rr, z)); } return o; };
    const face = ring(r - B, t), back = ring(r, -t);
    T.fan(COL.black, face, F);
    if (!token) T.fan(COL.leatherDk, back, F.clone().negate());
    for (let k = 0; k < n; k++) { const j = (k + 1) % n, m = V(0, 0, 0).addVectors(back[k], back[j]).setZ(0.3); T.quad(COL.rust, face[k], face[j], back[j], back[k], m); }
    paintEye(T, r * 1.5, 0, 0, (x, y, lift) => V(x, y, t + lift), () => F, token);
    T.put(rig, node, M);
  }

  // ---------- weapons (frame: +y along the blade from the fist, edges ±z, flats ±x; the origin in the fist) ----------
  // a scimitar (the book's curved sword, the films' jagged one): widening to a swept-back point, a notch on the spine
  function scimitar(rig, node, L, token) {
    const b = (t) => -0.075 * L * t * t, w = (t) => (0.024 + 0.024 * t) * (L / 0.7), g = 0.07;
    const pts = token
      ? [[w(0), 0], [b(0.6) + w(0.6), 0.6 * L], [b(1) - w(1) * 0.5, 1.04 * L], [b(0.6) - w(0.6) * 0.8, 0.6 * L], [-w(0), 0]]
      : [[w(0), 0], [b(0.4) + w(0.4), 0.4 * L], [b(0.75) + w(0.75), 0.75 * L], [b(0.95) + w(0.95) * 0.7, 0.95 * L], [b(1) - w(1) * 0.6, 1.05 * L],
        [b(0.8) - w(0.8) * 0.55, 0.8 * L], [b(0.66) - w(0.66) * 0.95, 0.66 * L], [b(0.58) - w(0.58) * 0.5, 0.6 * L], [b(0.3) - w(0.3) * 0.7, 0.3 * L], [-w(0), 0]];
    slab(rig, node, pts.map(([x, y]) => [x, y + g]), 0.016, COL.blade);
    if (!token) {
      rig.box(node, COL.ironDk, 0.05, 0.03, 0.13, 0, g - 0.005, 0);
      rig.limb(node, V(0, -0.08, 0), V(0, g - 0.02, 0), 0.02, 0.02, COL.grip, 4, true);
      spike(rig, node, V(0, -0.075, 0), V(0, -0.13, 0), 0.03, COL.ironDk, 4);
    }
  }
  // the Uruk's broad cleaver-sword: a heavy straight blade widening to a squared, clipped end
  function cleaver(rig, node, token) {
    const L = 0.78, g = 0.08;
    const pts = token ? [[0.032, 0], [0.075, 0.9 * L], [0.0, L], [-0.045, 0.85 * L], [-0.032, 0]]
      : [[0.032, 0], [0.06, 0.45 * L], [0.078, 0.9 * L], [0.035, L], [-0.05, 0.93 * L], [-0.04, 0.62 * L], [-0.026, 0.56 * L], [-0.036, 0.4 * L], [-0.032, 0]];
    slab(rig, node, pts.map(([x, y]) => [x, y + g]), 0.022, COL.blade);
    if (!token) rig.box(node, COL.ironDk, 0.056, 0.034, 0.16, 0, g - 0.006, 0);
    if (!token) rig.limb(node, V(0, -0.1, 0), V(0, g - 0.02, 0), 0.022, 0.022, COL.grip, 4, true);
  }
  // the pike: about 4 m of dark wood, the right fist a metre from the butt, a long barbed iron head
  function pikeShaft(rig, node, token) {
    rig.limb(node, V(0, -1.0, 0), V(0, 2.9, 0), 0.025, 0.021, COL.shaft, token ? 3 : 4, true);
    const head = [[0.022, 0], [0.05, 0.12], [0.028, 0.3], [0, 0.44], [-0.028, 0.3], [-0.03, 0.16], [-0.07, 0.1], [-0.022, 0.05]];
    slab(rig, node, (token ? [[0.022, 0], [0.04, 0.16], [0, 0.44], [-0.06, 0.1]] : head).map(([x, y]) => [x, y + 2.86]), 0.02, COL.blade);
    if (!token) rig.limb(node, V(0, 2.76, 0), V(0, 2.9, 0), 0.03, 0.028, COL.ironDk, 4, true);
  }

  // the horn bow: two short recurved limbs that bend, a string whose middle follows the right hand, and an arrow that shows
  // on the string (bow frame: y along the stave, +z the bow's back toward the target, the string on the -z side)
  const LIMB = 0.5, BRACE = 0.12;
  function hornBow(rig, f, hs, token) {
    const node = rig.node(f.hands[0], 0, -hs * 0.1, 0);
    const top = rig.node(node, 0, 0.05, 0), bot = rig.node(node, 0, -0.05, 0), nock = rig.node(node, 0, 0, -BRACE);
    const arrow = rig.node(nock, 0.024, 0, 0);
    // the limbs bow back toward the string, then the tips flick forward (the recurve)
    const prof = token ? [[0, 0], [0.55, -0.075], [1, -0.03]] : [[0, 0], [0.45, -0.06], [0.8, -0.09], [1, -0.035]];
    for (const [nd, s] of [[top, 1], [bot, -1]]) {
      const spine = prof.map(([t, z]) => V(0, s * t * LIMB, z)), radii = prof.map(([t]) => lerp(0.026, 0.013, t));
      rig.geo(nd, window.Blocky.sweep(spine, radii, 3, PI / 2), COL.horn);
      if (!token) rig.box(nd, COL.hornTip, 0.03, 0.06, 0.03, 0, s * LIMB * 0.98, -0.035);
    }
    if (!token) rig.limb(node, V(0, -0.08, 0), V(0, 0.08, 0), 0.03, 0.03, COL.leather, 4, true);
    node.updateWorldMatrix(true, false);
    const inv = node.matrixWorld.clone().invert(), tv = V(0, 0, 0);
    const skin = (x, y, z) => { tv.set(x, y, z).applyMatrix4(inv); return [[tv.y > 0.2 ? top : tv.y < -0.2 ? bot : nock, 1]]; };
    const tipT = V(0, LIMB, -0.035), tipB = V(0, -LIMB, -0.035), mid = V(0, 0, -BRACE);
    rig.geo(node, rig.limbGeo(tipT, mid, 0.008, 0.008, 3, true), COL.string, skin);
    rig.geo(node, rig.limbGeo(mid, tipB, 0.008, 0.008, 3, true), COL.string, skin);
    if (!token) {
      rig.limb(arrow, V(0, 0, 0), V(0, 0, 0.6), 0.011, 0.011, COL.arrow, 3, true);
      rig.limb(arrow, V(0, 0, 0.59), V(0, 0, 0.7), 0.024, 0.003, COL.blade, 3, true);
      rig.box(arrow, COL.fletch, 0.06, 0.014, 0.12, 0, 0, 0.08);
    }
    return { node, top, bot, nock, arrow };
  }
  // the films' Uruk crossbow (frame: +y along the stock from the right fist toward the left, -z the top)
  function crossbow(rig, f, hs, token) {
    const node = rig.node(f.hands[1], 0, -hs * 0.1, 0);
    rig.box(node, COL.leatherDk, 0.06, 0.78, 0.07, 0, 0.2, -0.02);
    // the prod across the front, swept back at the tips, and the string spanned back to the nut
    const pw = 0.36, py = 0.54, nut = 0.18;
    for (const s of [-1, 1]) {
      rig.limb(node, V(0, py, -0.04), V(s * pw, py - 0.08, -0.04), 0.02, 0.013, COL.ironDk, token ? 3 : 4, true);
      if (!token) rig.limb(node, V(s * pw, py - 0.08, -0.04), V(s * 0.02, nut, -0.06), 0.006, 0.006, COL.string, 3, true);
    }
    // the bolt in the groove
    if (!token) {
      rig.limb(node, V(0, nut, -0.07), V(0, py + 0.12, -0.07), 0.01, 0.01, COL.arrow, 3, true);
      spike(rig, node, V(0, py + 0.11, -0.07), V(0, py + 0.2, -0.07), 0.02, COL.blade, 3);
      // the stirrup at the front, for spanning it with a foot
      rig.box(node, COL.ironDk, 0.12, 0.025, 0.02, 0, py + 0.17, -0.03);
    }
    return node;
  }
  // the quiver at the right hip, a little behind the hand, the dark fletchings showing
  function quiver(rig, f, waistR, token) {
    const x = -waistR * 0.95, z = -waistR * 0.6;
    rig.limb(f.torso, V(x + 0.03, 0.12, z + 0.02), V(x - 0.04, -0.3, z - 0.04), 0.06, 0.055, COL.leather, token ? 3 : 5, !!token);
    if (!token) rig.box(f.torso, COL.fletch, 0.08, 0.12, 0.08, x + 0.034, 0.18, z + 0.025, [0.1, 0.5, 0.15]);
  }

  // ---------- the head: dot eyes under a heavy brow, a jutting jaw with two tusks, pointed ears, a scar ----------
  function head(rig, f, d, o) {
    const { R } = d, T = o.token, sk = o.skin, hd = f.head;
    const ball = (w, h) => rig.sphere(w, h);
    rig.ball(hd, ball(T ? 5 : 8, T ? 4 : 6), sk, R, 0, 0, 0, [1.06, 1.0, 0.98]);
    const zAt = (x, y, r) => R * 0.98 * Math.sqrt(Math.max(0, 1 - (x / 1.06) ** 2 - y * y)) * (r || 1);
    const ex = 0.31, ey = -0.06;
    for (const s of [-1, 1]) rig.ball(f.eyes, ball(T ? 3 : 4, T ? 2 : 3), COL.eye, R * (T ? 0.1 : 0.088), s * ex * R, ey * R, zAt(ex, ey, 0.97), [1, 1, 0.6]);
    // the brow: a thick ledge over the eyes, a little lower in the middle (a scowl that reads as grumpy, not fierce)
    const brow = shade(sk, 0.8);
    if (T) rig.box(hd, brow, R * 1.0, R * 0.17, R * 0.3, 0, R * 0.14, R * 0.86, [-0.2, 0, 0]);
    else for (const s of [-1, 1]) rig.box(hd, brow, R * 0.52, R * 0.17, R * 0.3, s * R * 0.25, R * 0.15, R * 0.85, [-0.2, s * 0.32, s * 0.16]);
    // the jaw, jutting forward under the face
    const jaw = shade(sk, 0.93);
    rig.ball(hd, ball(T ? 4 : 6, T ? 2 : 3), jaw, R, 0, -R * 0.56, R * 0.3, [0.8, 0.42, 0.7]);
    // the tusks, up from the lower jaw in front (size by v)
    const ts = [1, 0.82, 1.18, 0.95][o.v];
    for (const s of [-1, 1]) spike(rig, hd, V(s * R * 0.33, -R * 0.44, R * 0.86), V(s * R * 0.4, -R * (0.44 - 0.3 * ts), R * 0.94), R * 0.085, COL.tusk, T ? 3 : 4);
    // pointed ears, out to the sides and back
    for (const s of [-1, 1]) spike(rig, hd, V(s * R * 0.88, R * 0.0, R * 0.02), V(s * R * 1.52, R * 0.2, -R * 0.26), R * 0.17, sk, 3, R * 0.07, 0.4);
    // the scar: a pale stripe, across the cheek (v 0 right, 2 left) or down through the brow (v 1 left, 3 right)
    const scar = mixHex(sk, 0xe8dcc0, 0.6), side = [-1, 1, 1, -1][o.v], onBrow = o.v % 2 === 1;
    const c = onBrow ? V(side * 0.4, 0.1, 0) : V(side * 0.6, -0.2, 0);
    c.z = Math.sqrt(1 - c.x * c.x / 1.12 - c.y * c.y) * 0.98;
    const nrm = c.clone().normalize(), along = onBrow ? V(0.25 * side, 1, 0) : V(0.55 * side, 1, 0);
    along.addScaledVector(nrm, -along.dot(nrm)).normalize();
    const across = V(0, 0, 0).crossVectors(nrm, along);
    const len = onBrow ? 0.46 : 0.4, wid = 0.05;
    const m = new THREE.Matrix4().makeBasis(across, along, nrm).setPosition(c.x * R, c.y * R, c.z * R - 0.004);
    const Tr = Tris(), q = (a, b, z) => V(a * wid * R, b * len * R, z);
    if (T) Tr.quad(scar, q(-1, -0.5, 0.012), q(1, -0.5, 0.012), q(1, 0.5, 0.012), q(-1, 0.5, 0.012), V(0, 0, 1));
    else rig.geo(hd, new THREE.BoxGeometry(wid * R * 2, len * R, 0.045 * R).applyMatrix4(m), scar);
    Tr.put(rig, hd, m);
    return { ts };
  }
  // ---------- helms and caps ----------
  function headgear(rig, f, d, o) {
    const { R } = d, T = o.token, hd = f.head, v = o.v, segs = T ? 5 : 6, kind = o.kind;
    const hair = HAIRS[v];
    // lank dark hair behind, under the helm's line
    if (kind === 'uruk' && !T) rig.lock(hd, V(0, -R * 0.1, -R * 0.62), V(0, -R * 1.25, -R * 0.82), R * 0.62, hair, -0.05, 0.6, 5);
    else rig.ball(hd, rig.sphere(T ? 4 : 5, T ? 2 : 3), hair, R, 0, -R * 0.22, -R * 0.52, [0.9, 0.84, 0.62]);
    // the Red Eye painted on a flat facet at the front (the lathes' phi0 π/segs puts a flat face there)
    const eyeOn = (y, r, w) => {
      const Tr = Tris(), zf = r * Math.cos(PI / segs);
      paintEye(Tr, w, 0, y, (x, yy, lift) => V(x, yy, zf + lift + 0.002), () => V(0, 0, 1), T);
      Tr.put(rig, hd);
    };
    const ph = { phi0: PI / segs };
    // the token's helms in two bands: the crown's middle ring left out
    const hl = (prof) => (T && prof.length > 3 ? [prof[0]].concat(prof.slice(2)) : prof);
    if (kind === 'snaga') {
      // a close leather cap with a seam over the crown and a strap under the ears
      rig.lathe(hd, hl([[0.0001, R * 1.3], [R * 0.9, R * 1.1], [R * 1.12, R * 0.52], [R * 1.13, R * 0.3]]), segs, COL.leather, ph);
      if (!T) {
        rig.box(hd, COL.leatherDk, R * 0.16, R * 0.12, R * 1.5, 0, R * 1.16, -R * 0.3, [0.3, 0, 0]);
        if (v % 2) spike(rig, hd, V(0, R * 1.26, -R * 0.1), V(R * 0.1, R * 1.62, -R * 0.42), R * 0.12, COL.leatherDk, 3);
      }
      return { top: R * 1.3 };
    }
    if (kind === 'archer') {
      // a leather cap with a short peak, an iron band round it
      rig.lathe(hd, hl([[0.0001, R * 1.32], [R * 0.92, R * 1.12], [R * 1.13, R * 0.52], [R * 1.15, R * 0.28]]), segs, COL.leatherDk, ph);
      if (!T) {
        rig.lathe(hd, [[R * 1.17, R * 0.52], [R * 1.18, R * 0.36]], segs, COL.iron, ph);
        rig.box(hd, COL.leatherDk, R * 0.9, R * 0.06, R * 0.36, 0, R * 0.34, R * 1.08, [-0.25, 0, 0]);
      }
      return { top: R * 1.32 };
    }
    if (kind === 'uruk') {
      // a deep iron helm, a brow plate with the Red Eye, and a sharp crest that sweeps forward like a blade
      rig.lathe(hd, hl([[0.0001, R * 1.46], [R * 0.92, R * 1.26], [R * 1.17, R * 0.7], [R * 1.2, R * 0.16]]), segs, COL.iron, ph);
      if (!T) rig.lathe(hd, [[R * 1.22, R * 0.36], [R * 1.23, R * 0.14]], segs, COL.ironDk, ph);
      eyeOn(R * 0.6, R * 1.17, R * 0.62);
      const hgt = [0.62, 0.5, 0.75, 0.56][v];
      const crest = T ? [[-0.55, 1.2], [0.0, 1.42 + hgt], [0.7, 1.05]]
        : [[-0.62, 1.18], [-0.5, 1.4 + hgt * 0.6], [-0.1, 1.42 + hgt], [0.2, 1.36 + hgt * 1.05], [0.32, 1.42 + hgt * 0.7], [0.62, 1.12], [0.3, 1.32]];
      slab(rig, hd, crest.map(([z, y]) => [z * R, y * R]), 0.03, COL.ironHi);
      return { top: R * (1.42 + hgt) };
    }
    if (kind === 'captain') {
      // a tall iron helm drawn up to a point, a rim, the Red Eye on its brow, and a ragged red plume from the top
      rig.lathe(hd, T ? [[0.0001, R * 2.05], [R * 0.98, R * 1.22], [R * 1.2, R * 0.18]] : [[0.0001, R * 2.05], [R * 0.42, R * 1.8], [R * 0.98, R * 1.22], [R * 1.17, R * 0.62], [R * 1.2, R * 0.18]], segs, COL.iron, ph);
      if (!T) rig.lathe(hd, [[R * 1.24, R * 0.38], [R * 1.25, R * 0.16]], segs, COL.rust, ph);
      eyeOn(R * 0.72, R * 1.15, R * 0.64);
      const plume = rig.node(hd, 0, R * 1.98, -R * 0.04);
      // tufts of red horsehair from the point, streaming back and falling ragged down the back of the helm
      const tat = T ? [[0.0, 0.75, 1.1, 0.26], [0.0, -0.2, 1.25, 0.22]] : [[0.0, 0.85, 0.75, 0.24], [0.12, 0.45, 1.25, 0.22], [-0.12, 0.35, 1.3, 0.22], [0.08, -0.25, 1.4, 0.2], [-0.06, -0.8, 1.2, 0.17]];
      tat.forEach(([x, y, l, r], i) => spike(rig, plume, V(x * R * 0.3, -R * 0.06, -R * 0.06 * i), V(x * R * 2.4, R * y, -R * l), R * r, i % 2 ? COL.plumeDk : COL.plume, 3, R * 0.08, 0.5 * i));
      f.plume = plume;
      return { top: R * 2.05 };
    }
    // soldier and pike: an iron cap; the shape by v: a short spike, a forward-hooked crest, a flared brim, a ridge and
    // a beak at the brow
    rig.lathe(hd, hl([[0.0001, R * 1.4], [R * 0.88, R * 1.2], [R * 1.14, R * 0.64], [R * 1.16, R * 0.24]]), segs, COL.iron, ph);
    eyeOn(R * 0.48, R * 1.15, R * 0.5);
    if (T) { if (v % 2 === 0) spike(rig, hd, V(0, R * 1.32, 0), V(0, R * 1.78, -R * 0.08), R * 0.12, COL.ironDk, 3); return { top: R * 1.5 }; }
    if (v === 0) spike(rig, hd, V(0, R * 1.32, 0), V(0, R * 1.85, -R * 0.1), R * 0.14, COL.ironDk, 4);
    else if (v === 1) slab(rig, hd, [[-0.72, 1.12], [-0.4, 1.62], [0.2, 1.8], [0.78, 1.55], [0.5, 1.48], [0.2, 1.5], [0.55, 1.05]].map(([z, y]) => [z * R, y * R]), 0.03, COL.ironHi);
    else if (v === 2) rig.lathe(hd, [[R * 1.12, R * 0.5], [R * 1.5, R * 0.28], [R * 1.48, R * 0.2]], segs, COL.rust, ph);
    else {
      // a saw-toothed crest over the crown, front to back
      slab(rig, hd, [[0.8, 1.12], [0.4, 1.3], [0, 1.36], [-0.4, 1.3], [-0.8, 1.12], [-0.72, 1.4], [-0.52, 1.56], [-0.4, 1.48], [-0.2, 1.74], [0.0, 1.55], [0.2, 1.7], [0.36, 1.5], [0.56, 1.6], [0.66, 1.4]].map(([z, y]) => [z * R, y * R]), 0.03, COL.ironHi);
    }
    return { top: R * 1.5 };
  }

  // ---------- the body: the same pivots as the kit's figure, the pieces our own ----------
  function body(rig, f, d, o) {
    const { R, tl, hipY, shHalf, waistR, chestR, hemR, armR, ua, fa, hs, sk } = d, T = o.token, kind = o.kind, K = o.K;
    const segs = T ? 5 : 6, skin = o.skin;
    const armoured = kind !== 'snaga', heavy = kind === 'uruk' || kind === 'captain';
    const top = kind === 'snaga' ? COL.rag : kind === 'archer' ? COL.leather : heavy ? COL.iron : COL.mail;
    const tunic = kind === 'snaga' ? COL.ragDk : kind === 'archer' ? COL.tunicDk : COL.tunic;
    const legC = kind === 'snaga' ? COL.wraps : COL.leatherDk;
    // the torso: a deep chest narrowing to the belly
    const tprof = [[R * 0.4, tl + 0.02], [shHalf * 0.72, tl * 0.98], [shHalf * 1.0, tl * 0.86], [chestR * 1.04, tl * 0.52], [waistR * 1.02, 0], [waistR * 0.98, -0.04]];
    rig.lathe(f.torso, T ? [tprof[0], tprof[2], tprof[5]] : tprof, segs, top);
    const tR = (y) => rAt(tprof, y);
    // a front plate over the mail (soldier, pike, captain: a keel down the middle) or a full cuirass (uruk)
    if (armoured && kind !== 'archer' && !T) {
      const pl = [[tR(tl * 0.9) * 1.06, tl * 0.9], [tR(tl * 0.55) * 1.08, tl * 0.55], [tR(tl * 0.18) * 1.1, tl * 0.18]];
      rig.lathe(f.torso, pl, 4, heavy ? COL.ironHi : COL.iron, { phi0: -PI * 0.42, phiLen: PI * 0.84 });
      rig.lathe(f.torso, [[tR(tl * 0.2) * 1.11, tl * 0.2], [tR(tl * 0.1) * 1.12, tl * 0.1]], 4, COL.rust, { phi0: -PI * 0.42, phiLen: PI * 0.84 });
    }
    // the belt
    if (!T) rig.lathe(f.torso, [[waistR * 1.08, 0.05], [waistR * 1.1, -0.0], [waistR * 1.06, -0.035]], segs, COL.leatherDk);
    // the skirt: a tunic to the knee (rags for the snaga: a dagged hem), mail over it to mid-thigh
    const robeR = (y) => rAt([[waistR * 1.08, -0.06], [hemR, -hipY * sk]], y);
    if (kind === 'snaga' && !T) {
      ragged(rig, f.skirt, [[waistR * 1.04, 0.04], [hemR, -hipY * sk]], 0.3, 0.3 + PI * 2, 7, tunic, 0.08, 1);
    } else {
      rig.lathe(f.skirt, T ? [[waistR * 1.04, 0.04], [hemR, -hipY * sk]] : [[waistR * 1.02, 0.04], [waistR * 1.12, -0.05], [hemR, -hipY * sk]], segs, tunic);
      if (armoured && kind !== 'archer' && !T) {
        const mH = -hipY * 0.3;
        rig.lathe(f.skirt, [[waistR * 1.1, 0.05], [robeR(mH) * 1.08 + 0.012, mH]], segs, heavy ? COL.mail : COL.mail);
        // the heavy kinds: two plate tassets over the front of the thighs
        if (heavy) for (const s of [-1, 1]) rig.box(f.skirt, COL.iron, waistR * 0.62, hipY * 0.3, 0.03, s * waistR * 0.42, -hipY * 0.17, robeR(-hipY * 0.17) * 1.1 + 0.02, [-0.18, 0, 0]);
      }
    }
    // legs: wrapped or booted, short and a little bowed (the bow is in the pose); greaves on the heavy kinds
    const legR = waistR * 0.32, th = hipY * 0.5;
    for (let i = 0; i < 2; i++) {
      rig.limb(f.legs[i], V(0, 0.02, 0), V(0, -th, 0), legR, legR * 0.92, legC, T ? 4 : 5, true);
      rig.limb(f.knees[i], V(0, 0.02, 0), V(0, -th + R * 0.12, 0), legR * 0.92, legR * 0.82, heavy ? COL.iron : legC, T ? 4 : 5, true);
      if (heavy && !T) spike(rig, f.knees[i], V(0, 0, legR * 0.6), V(0, -0.02, legR * 1.55), legR * 0.6, COL.ironHi, 3);
      rig.ball(f.knees[i], rig.sphere(T ? 4 : 5, T ? 2 : 3), COL.boot, R * 0.25, 0, -th + R * 0.08, R * 0.2, [1.05, 0.58, 1.55]);
    }
    // arms: bare green forearms (the snaga's bare to the shoulder), mail or leather sleeves, big mitten hands
    const sleeve = kind === 'snaga' ? skin : kind === 'archer' ? COL.leather : COL.mail;
    for (let i = 0; i < 2; i++) {
      const sx = i === 0 ? 1 : -1;
      rig.limb(f.arms[i], V(0, armR * 0.6, 0), V(0, -ua, 0), armR * 1.08, armR * 1.0, sleeve, T ? 4 : 5, true);
      if (!T) rig.ball(f.elbows[i], rig.sphere(4, 2), skin, armR * 1.0, 0, 0, 0);
      rig.limb(f.elbows[i], V(0, 0, 0), V(0, -fa, 0), armR * 0.98, armR * 1.12, skin, T ? 4 : 5, true);
      if (armoured && !T) rig.limb(f.elbows[i], V(0, -fa * 0.35, 0), V(0, -fa * 0.92, 0), armR * 1.12, armR * 1.25, kind === 'archer' ? COL.leatherDk : COL.iron, 5, true);
      rig.ball(f.hands[i], rig.sphere(T ? 4 : 5, T ? 2 : 3), skin, hs, 0, -hs * 0.08, 0, [0.48, 0.6, 0.38]);
      if (!T) rig.ball(f.hands[i], rig.sphere(4, 2), skin, hs * 0.2, sx * -hs * 0.22, hs * 0.05, hs * 0.14);
      // the shoulders: angular plates, mismatched (the films' scavenged armour); a rag knot and a pad for the snaga
      const sh = f.arms[i];
      if (kind === 'snaga') {
        if (i === 0 && !T) rig.ball(sh, rig.sphere(4, 2), COL.leather, armR * 1.9, 0, armR * 0.5, 0, [1, 0.7, 1.1], [0, PI / 4, 0]);
        else rig.ball(sh, rig.sphere(T ? 4 : 5, 2), skin, armR * 1.15, 0, 0, 0);
        continue;
      }
      const big = heavy ? 1.25 : i === 0 ? 1.05 : 0.9, pc = kind === 'archer' ? COL.leatherDk : COL.iron;
      rig.ball(sh, rig.sphere(4, 2), pc, armR * 2.1 * big, sx * armR * 0.25, armR * 0.55, 0, [1, 0.62, 1.05], [0, PI / 4, sx * 0.35]);
      if (!T && kind !== 'archer') {
        rig.ball(sh, rig.sphere(4, 2), i === 1 ? COL.rust : COL.ironHi, armR * 1.75 * big, sx * armR * 0.55, -armR * 0.35, 0, [1, 0.5, 1.0], [0, PI / 4, sx * 0.55]);
        // a hooked point off the top plate (secateur-sharp); the heavy kinds have one on each shoulder
        if (heavy || i === 0) spike(rig, sh, V(sx * armR * 0.6, armR * 1.2, 0), V(sx * armR * 1.6, armR * 2.6 * big, -armR * 0.4), armR * 0.5, COL.ironHi, 3);
      }
    }
    // the captain's cloak: dark red, ragged, from the shoulders to the calf, clear of the plates and the back
    if (kind === 'captain') {
      // (on its own hinge at the shoulders, so it drapes back over the horse's rump in the saddle and streams in a run)
      const cn = rig.node(f.torso, 0, tl, 0), cy = -tl;
      const cp = [[shHalf * 0.78, tl * 1.0 + cy], [shHalf * 1.12, tl * 0.84 + cy], [chestR * 1.22, tl * 0.4 + cy], [waistR * 1.45, cy], [hemR * 1.3, -hipY * 0.72 + cy]];
      if (T) ragged(rig, cn, [cp[0], cp[2], cp[4]], PI * 0.62, PI * 1.38, 3, COL.cloak, 0.1, 2);
      else ragged(rig, cn, cp, PI * 0.58, PI * 1.42, 5, COL.cloak, 0.13, 2);
      f.cloak = cn;
    }
    // a rag over the snaga's shoulder
    if (kind === 'snaga' && !T) {
      const a = V(shHalf * 0.6, tl * 0.98, shHalf * 0.3), b = V(0, tl * 0.5, chestR * 1.06), c = V(-waistR * 0.9, tl * 0.05, waistR * 1.0);
      rig.limb(f.torso, a, b, shHalf * 0.16, shHalf * 0.18, COL.ragDk, 4, false, 0.45);
      rig.limb(f.torso, b, c, shHalf * 0.18, shHalf * 0.2, COL.ragDk, 4, false, 0.45);
    }
  }

  // the stand-in horse back for the sheet (&horse=1), never in the scene
  function horseBack(rig, root, top) {
    const hb = rig.node(root, 0, 0, 0);
    rig.ball(hb, rig.sphere(8, 6), 0x2e2622, 1, 0, top - 0.3, -0.05, [0.27, 0.32, 0.8]);
    rig.box(hb, 0x3a2a20, 0.4, 0.05, 0.45, 0, top - 0.02, 0);
  }

  // ---------- poses ----------
  const pz = (base, ...o) => window.FigureKit.P(Object.assign({}, base || {}, ...o));
  const mixP = (a, b, w) => window.FigureKit.mix(a, b, w);
  const winP = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));
  const accel = (x) => { x = cl(x); return x * x * (2 - x); };
  // the stance for a fight: the left foot forward, knees soft
  const STANCE = { lf0: 0.3, k0: 0.26, lf1: -0.22, k1: 0.14, lo0: 0.12, lo1: 0.12 };
  const LIE = { af1: 0.12, e1: 0.15, ao1: 0.3, at1: 0, hx: 0.0, hy: 0, hz: 0, lean: 0, twist: 0, roll: 0, lf0: 0, lf1: 0, k0: 0, k1: 0, lo0: 0.1, lo1: 0.1, pitch: -PI / 2, lift: 0.34 };
  // the shield carried on the left forearm, square in front
  const SH = { af0: 0.3, e0: 1.25, at0: 0.3, ao0: 0.14 };
  const SHIELD = {
    stand: Object.assign({}, SH, { af1: 0.22, e1: 0.55, ao1: 0.2, at1: 0 }),
    ready: Object.assign({}, STANCE, SH, { twist: -0.2, lean: 0.1, af1: 0.62, e1: 1.0, ao1: 0.55, at1: -0.45, hx: -0.06, hy: 0.12 }),
    raise: Object.assign({}, STANCE, SH, { twist: -0.45, lean: -0.02, af1: 2.45, e1: 0.95, ao1: 0.32, at1: 0.2, hx: -0.12, hy: 0.25 }),
    cut: Object.assign({}, STANCE, SH, { lf0: 0.42, k0: 0.42, twist: 0.22, lean: 0.26, af1: 1.3, e1: 0.15, ao1: 0.05, at1: 0.2, hx: 0.02, hy: -0.1 }),
    block: Object.assign({}, STANCE, { lf0: 0.45, k0: 0.5, lf1: -0.1, k1: 0.4, twist: -0.3, lean: 0.12, af0: 0.85, e0: 0.95, at0: 0.4, ao0: 0.2, af1: 0.1, e1: 0.55, ao1: 0.3, at1: 0, hx: 0.22, hy: 0.2 }),
    overhead: Object.assign({}, SH, { af1: 2.75, e1: 0.35, ao1: 0.3, at1: 0, hx: -0.28, lean: -0.04 }),
    jeer: Object.assign({}, SH, { af0: 0.55, e0: 1.1, af1: 2.4, e1: 0.75, ao1: 0.45, hx: -0.22, lean: 0.06, k0: 0.1, k1: 0.1 }),
    lie: Object.assign({ af0: 0.12, e0: 0.15, ao0: 0.3, at0: 0 }, LIE),
  };
  // the captain on foot: no shield, the left fist on his hip or free
  const FREE = { af0: 0.1, e0: 0.55, ao0: 0.24, at0: 0 };
  const RIDE_LF = 0.78, RIDE_K = 0.6, RIDE_LO = 0.5;
  const RIDE = { lf0: RIDE_LF, lf1: RIDE_LF, k0: RIDE_K, k1: RIDE_K, lo0: RIDE_LO, lo1: RIDE_LO, lean: 0.04, hx: -0.02, af0: 0.62, e0: 0.75, ao0: 0.12, at0: 0 };
  const BLADE = {
    stand: Object.assign({}, FREE, { af1: 0.22, e1: 0.55, ao1: 0.2, at1: 0 }),
    ready: Object.assign({}, STANCE, { af0: 0.45, e0: 1.1, ao0: 0.35, at0: 0.2, twist: -0.25, lean: 0.1, af1: 0.62, e1: 1.0, ao1: 0.55, at1: -0.45, hx: -0.06, hy: 0.12 }),
    raise: Object.assign({}, STANCE, { af0: 0.5, e0: 1.2, ao0: 0.35, at0: 0.2, twist: -0.45, lean: -0.02, af1: 2.45, e1: 0.95, ao1: 0.32, at1: 0.2, hx: -0.12, hy: 0.25 }),
    cut: Object.assign({}, STANCE, { af0: 0.3, e0: 1.0, ao0: 0.4, at0: 0.2, lf0: 0.42, k0: 0.42, twist: 0.22, lean: 0.26, af1: 1.3, e1: 0.15, ao1: 0.05, at1: 0.2, hx: 0.02, hy: -0.1 }),
    // the scimitar raised across in front of the right shoulder to catch a blow
    block: Object.assign({}, STANCE, { af0: 0.4, e0: 1.0, ao0: 0.4, at0: 0.2, twist: -0.15, lean: -0.03, af1: 1.35, e1: 1.3, ao1: 0.6, at1: -0.1, hx: 0.05, hy: 0.1 }),
    overhead: Object.assign({}, FREE, { af1: 2.75, e1: 0.35, ao1: 0.3, at1: 0, hx: -0.28, lean: -0.04 }),
    jeer: Object.assign({}, { af0: 1.2, e0: 1.6, ao0: 0.5, at0: 0, af1: 2.4, e1: 0.75, ao1: 0.45, hx: -0.22, lean: 0.06, k0: 0.1, k1: 0.1 }),
    lie: Object.assign({ af0: 0.12, e0: 0.15, ao0: 0.3, at0: 0 }, LIE),
    ride: Object.assign({}, RIDE, { af1: 0.5, e1: 1.0, ao1: 0.15, at1: 0 }),
    rideStrikeUp: Object.assign({}, RIDE, { af1: 2.3, e1: 1.0, ao1: 0.75, at1: 0.2, twist: 0.3, hy: -0.14, hz: 0.06, lean: -0.03 }),
    rideStrikeDown: Object.assign({}, RIDE, { af1: 1.0, e1: 0.15, ao1: 0.15, twist: -0.3, hy: -0.08, lean: 0.12 }),
    ridePoint: Object.assign({}, RIDE, { af1: 1.55, e1: 0.05, ao1: 0.1, at1: 0, twist: -0.1, hx: -0.1, lean: 0.06 }),
    rideOverhead: Object.assign({}, RIDE, { af1: 2.75, e1: 0.35, ao1: 0.3, at1: 0, hx: -0.28, lean: -0.04 }),
    rideCheer: Object.assign({}, RIDE, { af1: 2.5, e1: 0.6, ao1: 0.45, hx: -0.25, lean: -0.02 }),
  };
  // the archer: the bow carried in the left hand, upright
  const BOWC = { af0: 0.55, e0: 1.5, ao0: 0.26, at0: -0.2 };
  const ARCHER = {
    stand: Object.assign({}, BOWC, { af1: 0.08, ao1: 0.16, e1: 0.35, hx: -0.04 }),
    // an arrow from the quiver laid on the string, the bow held across the body
    nock: { twist: -0.7, lean: 0, hy: 0.28, hx: 0.25, af0: 1.37, at0: 0.04, ao0: -0.18, e0: 0, af1: -0.12, at1: 1.14, ao1: 1.43, e1: 1.73, lf0: 0.1, lf1: -0.06, lo0: 0.12, lo1: 0.12 },
    drawHigh: { twist: -1.25, lean: -0.15, hy: 1.06, af0: 2.11, at0: 0.11, ao0: 0.18, e0: 0, af1: 0.01, at1: 0.8, ao1: 1.9, e1: 1.94, hx: 0.05, lf0: 0.2, lf1: -0.16, k0: 0.08, lo0: 0.12, lo1: 0.12 },
    looseHigh: { twist: -1.25, lean: -0.15, hy: 1.06, af0: 2.11, at0: 0.11, ao0: 0.18, e0: 0, af1: -0.2, at1: 0.2, ao1: 2.05, e1: 1.0, hx: 0.05, lf0: 0.2, lf1: -0.16, k0: 0.08, lo0: 0.12, lo1: 0.12 },
    drawLevel: { twist: -1.05, lean: -0.06, hy: 0.89, af0: 1.62, at0: 0, ao0: 0.09, e0: 0, af1: 0.12, at1: 0.57, ao1: 1.79, e1: 2.1, hx: 0.05, lf0: 0.2, lf1: -0.16, k0: 0.08, lo0: 0.12, lo1: 0.12 },
    looseLevel: { twist: -1.05, lean: -0.06, hy: 0.89, af0: 1.62, at0: 0, ao0: 0.09, e0: 0, af1: -0.15, at1: 0.0, ao1: 2.0, e1: 1.1, hx: 0.05, lf0: 0.2, lf1: -0.16, k0: 0.08, lo0: 0.12, lo1: 0.12 },
    overhead: Object.assign({}, { af0: 2.75, e0: 0.3, ao0: 0.3, at0: 0, af1: 0.3, e1: 0.9, ao1: 0.3, hx: -0.28, lean: -0.04 }),
    jeer: { af0: 2.4, e0: 0.7, ao0: 0.45, at0: 0, af1: 1.0, e1: 1.6, ao1: 0.5, hx: -0.22, lean: 0.06, k0: 0.1, k1: 0.1 },
    lie: Object.assign({ af0: 0.12, e0: 0.15, ao0: 0.3, at0: 0 }, LIE),
  };
  // the crossbow: carried in the right hand, aimed from the shoulder with the left hand under it
  const XBOW = {
    stand: { af0: 0.08, e0: 0.35, ao0: 0.16, af1: 0.25, e1: 1.15, ao1: 0.12, at1: 0, hx: -0.04 },
    aim: { twist: -0.35, hy: 0.35, hx: 0.05, lean: 0.04, af0: 1.45, e0: 0.25, ao0: -0.25, at0: 0.4, af1: 1.05, e1: 1.25, ao1: 0.55, at1: 0.3, lf0: 0.25, lf1: -0.18, k0: 0.1, lo0: 0.12, lo1: 0.12 },
    recoil: { twist: -0.38, hy: 0.35, hx: -0.05, lean: -0.04, af0: 1.6, e0: 0.25, ao0: -0.25, at0: 0.4, af1: 1.2, e1: 1.3, ao1: 0.55, at1: 0.3, lf0: 0.25, lf1: -0.18, k0: 0.1, lo0: 0.12, lo1: 0.12 },
    // spanning it: the point down, the foot in the stirrup, the right hand drawing the string back
    span: { lean: 0.45, hx: 0.35, af0: 0.95, e0: 0.2, ao0: 0.1, at0: 0.1, af1: 0.4, e1: 0.9, ao1: 0.2, lf0: 0.55, k0: 0.9, lf1: -0.05, k1: 0.25, lo0: 0.12, lo1: 0.12 },
    overhead: { af0: 0.3, e0: 0.5, ao0: 0.3, af1: 2.7, e1: 0.35, ao1: 0.3, at1: 0, hx: -0.28, lean: -0.04 },
    jeer: { af0: 1.1, e0: 1.6, ao0: 0.5, af1: 2.4, e1: 0.8, ao1: 0.45, hx: -0.22, lean: 0.06, k0: 0.1, k1: 0.1 },
    lie: Object.assign({ af0: 0.12, e0: 0.15, ao0: 0.3, at0: 0 }, LIE),
  };
  // the pike: upright in the right hand to march and stand; levelled in both hands to fight
  const PIKE = {
    stand: { af0: 0.08, e0: 0.35, ao0: 0.16, af1: 0.28, e1: 0.75, ao1: 0.3, hx: -0.04 },
    ready: Object.assign({}, STANCE, { lf0: 0.35, k0: 0.28, lf1: -0.28, twist: -0.55, lean: 0.12, af0: 0.99, e0: 0.57, at0: 0.76, ao0: -0.06, af1: -0.24, e1: 1.68, at1: 0.52, ao1: 0.14, hx: -0.08, hy: 0.45 }),
    drawBack: Object.assign({}, STANCE, { lf0: 0.3, k0: 0.3, lf1: -0.2, k1: 0.2, twist: -0.65, lean: 0.02, af0: 0.65, e0: 0.85, at0: 0.77, ao0: 0, af1: -0.54, e1: 1.75, at1: 0.37, ao1: 0.16, hx: -0.08, hy: 0.5 }),
    thrust: Object.assign({}, STANCE, { lf0: 0.6, k0: 0.55, lf1: -0.5, k1: 0.1, twist: -0.6, lean: 0.34, af0: 1.55, e0: 0.11, at0: 0.62, ao0: -0.01, af1: 0.65, e1: 1.33, at1: 0.68, ao1: -0.17, hx: -0.18, hy: 0.35 }),
    // the shaft raised across in front, both hands on it, to catch a blow
    block: Object.assign({}, STANCE, { twist: -0.1, lean: 0.05, af0: 1.25, e0: 0.9, at0: 0.0, ao0: 0.55, af1: 1.25, e1: 0.9, at1: 0.0, ao1: 0.55, hx: 0.12 }),
    brace: { lf0: 1.4, k0: 1.45, lf1: 0.05, k1: 1.5, lo0: 0.1, lo1: 0.06, twist: -0.35, lean: 0.15, af0: 1.29, e0: 0.11, at0: 0.46, ao0: -0.37, af1: -0.45, e1: 0.94, at1: 0.47, ao1: 0.2, hx: -0.2, hy: 0.3 },
    overhead: { af0: 0.3, e0: 0.5, ao0: 0.3, af1: 2.7, e1: 0.35, ao1: 0.25, at1: 0, hx: -0.28, lean: -0.04 },
    jeer: { af0: 1.1, e0: 1.6, ao0: 0.5, af1: 2.5, e1: 0.6, ao1: 0.3, hx: -0.22, lean: 0.06, k0: 0.1, k1: 0.1 },
    lie: Object.assign({ af0: 0.12, e0: 0.15, ao0: 0.3, at0: 0 }, LIE),
  };
  const POSES = { shield: SHIELD, blade: BLADE, archer: ARCHER, xbow: XBOW, pike: PIKE };

  // ---------- the anims: pure functions of u (0..1) or t (seconds) ----------
  // standing about: breathing, the weight shifting, glancing, a slow roll of the shoulders
  function standIdle(t, seed, base, pose) {
    const p = window.Motion.life(t, seed || 1, pz(base, pose), true);
    p.twist += 0.03 * Math.sin(t * 0.5 + seed * 2);
    p.hz += 0.04 * Math.sin(t * 0.37 + seed);
    return p;
  }
  function guardIdle(t, seed, base, pose) {
    const p = window.Motion.life(t, seed || 1, pz(base, pose), true);
    p.af1 += 0.035 * Math.sin(t * 1.25 + seed); p.e1 += 0.04 * Math.sin(t * 1.25 + seed + 0.8);
    p.twist += 0.03 * Math.sin(t * 0.6 + seed * 2); p.y -= 0.012 * (0.5 + 0.5 * Math.sin(t * 1.25 + seed));
    return p;
  }
  // raise, a blow that lands at u = hit and rebounds off the other man's shield, back to ready
  function blow(u, base, R, up, down, hit) {
    u = cl(u);
    const r = pz(base, R);
    let p = mixP(r, pz(base, up), smooth(u / (hit - 0.16)));
    p = mixP(p, pz(base, down), accel((u - (hit - 0.12)) / 0.12));
    const rb = winP(u, hit, hit + 0.16, 0.06);
    p.af1 += 0.2 * rb; p.e1 += 0.15 * rb; p.lean -= 0.04 * rb; p.hx -= 0.04 * rb;
    return mixP(p, r, smooth((u - hit - 0.14) / (1 - hit - 0.14)));
  }
  // guard up, a blow lands on it at u = 0.42 and pushes it back, guard down again
  function guard(u, base, R, G, arm) {
    u = cl(u);
    const r = pz(base, R);
    const p = mixP(r, pz(base, G), winP(u, 0, 1, 0.3));
    const j = u > 0.42 ? Math.sin(cl((u - 0.42) / 0.22) * PI) * (1 - cl((u - 0.42) / 0.22) * 0.4) : 0;
    p['af' + arm] -= 0.22 * j; p['e' + arm] += 0.12 * j; p.lean -= 0.06 * j; p.hx += 0.05 * j; p.lf1 -= 0.05 * j;
    return p;
  }
  // the jeer: the weapon pumped overhead twice a second, a bounce on the knees, the head jutting forward with each pump
  function jeer(t, seed, base, J, arm) {
    const p = window.Motion.life(t, seed || 1, pz(base, J), true), q = t * 2 * PI * 1.6 + (seed || 0), s = Math.sin(q), b = Math.max(0, s);
    const a = arm === 0 ? 0 : 1;
    p['af' + a] += 0.28 * s; p['e' + a] += 0.3 * b;
    p['af' + (1 - a)] += 0.1 * Math.sin(q + 0.6);
    p.k0 += 0.16 * b; p.k1 += 0.16 * b; p.lf0 += 0.08 * b; p.lf1 += 0.08 * b; p.y -= 0.02 * b;
    p.hx += 0.16 * b - 0.05; p.lean += 0.05 * b;
    p.hy += 0.2 * Math.sin(t * 0.7 + seed);
    return p;
  }
  // the tap moment: the weapon up over the head and shaken side to side, the head up, then back down
  function shake(u, base, O, arm) {
    u = cl(u);
    const k = smooth(u / 0.22) * (1 - smooth((u - 0.78) / 0.22)), w = Math.sin(u * 2.4 * 2 * PI * 2.2) * winP(u, 0.15, 0.85, 0.12);
    const p = mixP(pz(base), pz(base, O), k), a = arm === 0 ? 0 : 1, sx = a === 0 ? 1 : -1;
    p['ao' + a] += 0.22 * w; p['e' + a] += 0.15 * Math.abs(w); p.twist += 0.08 * w * sx; p.roll -= 0.04 * w * sx; p.hz += 0.06 * w;
    p.k0 += 0.06 * k; p.k1 += 0.06 * k;
    return p;
  }
  const ANIM = {
    shield: {
      stand: (t, seed, base) => standIdle(t, seed, base, {}),
      ready: (t, seed, base) => guardIdle(t, seed, base, SHIELD.ready),
      strike: (u, seed, base) => blow(u, base, SHIELD.ready, SHIELD.raise, SHIELD.cut, 0.5),
      block: (u, seed, base) => guard(u, base, SHIELD.ready, SHIELD.block, 0),
      jeer: (t, seed, base) => jeer(t, seed, base, SHIELD.jeer, 1),
      shake: (u, seed, base) => shake(u, base, SHIELD.overhead, 1),
    },
    blade: {
      stand: (t, seed, base) => standIdle(t, seed, base, {}),
      ready: (t, seed, base) => guardIdle(t, seed, base, BLADE.ready),
      strike: (u, seed, base) => blow(u, base, BLADE.ready, BLADE.raise, BLADE.cut, 0.5),
      block: (u, seed, base) => guard(u, base, BLADE.ready, BLADE.block, 1),
      jeer: (t, seed, base) => jeer(t, seed, base, BLADE.jeer, 1),
      shake: (u, seed, base) => shake(u, base, BLADE.overhead, 1),
      ride: (t, seed, base) => { const p = pz(base, BLADE.ride), br = Math.sin(t * 1.7 + (seed || 0)); p.lean += 0.01 * br; p.hy += 0.3 * Math.sin(t * 0.23 + (seed || 0) * 3) * Math.sin(t * 0.11 + (seed || 0)); return p; },
      rideStrike: (u, seed, base) => blow(u, base, BLADE.ride, BLADE.rideStrikeUp, BLADE.rideStrikeDown, 0.5),
      rideShake: (u, seed, base) => shake(u, pz(base, BLADE.ride), BLADE.rideOverhead, 1),
      ridePoint: (u, seed, base) => { u = cl(u); const k = smooth(u / 0.25) * (1 - smooth((u - 0.75) / 0.25)), p = mixP(pz(base, BLADE.ride), pz(base, BLADE.ridePoint), k), j = winP(u, 0.25, 0.7, 0.1) * Math.sin(u * 30); p.af1 += 0.05 * j; p.hx -= 0.04 * j; return p; },
    },
    archer: {
      stand: (t, seed, base) => standIdle(t, seed, base, {}),
      shoot: (u, seed, base) => shoot(u, base, ARCHER.drawHigh, ARCHER.looseHigh),
      shootLevel: (u, seed, base) => shoot(u, base, ARCHER.drawLevel, ARCHER.looseLevel),
      jeer: (t, seed, base) => jeer(t, seed, base, ARCHER.jeer, 0),
      shake: (u, seed, base) => shake(u, base, ARCHER.overhead, 0),
    },
    xbow: {
      stand: (t, seed, base) => standIdle(t, seed, base, {}),
      // aim (0-0.3), hold, loose with a jolt (0.42), lower and span it again (0.6-0.9), back
      shoot: (u, seed, base) => {
        u = cl(u);
        const st = pz(base), aim = pz(base, XBOW.aim), rec = pz(base, XBOW.recoil), sp = pz(base, XBOW.span);
        let p = mixP(st, aim, smooth(u / 0.25));
        p = mixP(p, rec, winP(u, 0.4, 0.56, 0.05));
        p = mixP(p, sp, winP(u, 0.58, 0.92, 0.12));
        p.af1 += 0.25 * winP(u, 0.7, 0.86, 0.06);
        return mixP(p, st, smooth((u - 0.86) / 0.14) * (1 - winP(u, 0.58, 0.92, 0.12)));
      },
      jeer: (t, seed, base) => jeer(t, seed, base, XBOW.jeer, 1),
      shake: (u, seed, base) => shake(u, base, XBOW.overhead, 1),
    },
    pike: {
      stand: (t, seed, base) => standIdle(t, seed, base, {}),
      ready: (t, seed, base) => guardIdle(t, seed, base, PIKE.ready),
      thrust: (u, seed, base) => {
        u = cl(u);
        const r = pz(base, PIKE.ready);
        let p = mixP(r, pz(base, PIKE.drawBack), smooth(u / 0.3));
        p = mixP(p, pz(base, PIKE.thrust), accel((u - 0.32) / 0.14));
        return mixP(p, r, smooth((u - 0.6) / 0.4));
      },
      block: (u, seed, base) => guard(u, base, PIKE.ready, PIKE.block, 0),
      brace: (t, seed, base) => { const p = pz(base, PIKE.brace), br = Math.sin(t * 1.5 + (seed || 0)); p.lean += 0.01 * br; p.hx -= 0.01 * br; p.af0 += 0.015 * br; p.hy += 0.25 * Math.sin(t * 0.3 + (seed || 0) * 2) * Math.sin(t * 0.17 + (seed || 0)); return p; },
      jeer: (t, seed, base) => jeer(t, seed, base, PIKE.jeer, 1),
      shake: (u, seed, base) => shake(u, base, PIKE.overhead, 1),
    },
  };
  ANIM.shield.cheer = ANIM.shield.jeer; ANIM.blade.cheer = ANIM.blade.jeer; ANIM.archer.cheer = ANIM.archer.jeer; ANIM.xbow.cheer = ANIM.xbow.jeer; ANIM.pike.cheer = ANIM.pike.jeer;
  ANIM.pike.strike = ANIM.pike.thrust;
  // the bow: an arrow from the quiver (0-0.22), drawn (0.25-0.45), held, loosed (0.6), held a moment, back (0.75-1)
  function shoot(u, base, draw, loose) {
    u = cl(u);
    const st = pz(base), nk = pz(base, ARCHER.nock), dr = pz(base, draw), ls = pz(base, loose);
    let p = mixP(st, nk, smooth(u / 0.2));
    p = mixP(p, dr, smooth((u - 0.24) / 0.22));
    p = mixP(p, ls, accel((u - 0.6) / 0.05));
    return mixP(p, st, smooth((u - 0.74) / 0.26));
  }
  const DUR = {
    shield: { strike: 1.2, block: 1.1, shake: 2.4 },
    blade: { strike: 1.2, block: 1.0, shake: 2.4, rideStrike: 1.4, rideShake: 2.4, ridePoint: 2.4 },
    archer: { shoot: 2.6, shootLevel: 2.4, shake: 2.4 },
    xbow: { shoot: 2.8, shake: 2.4 },
    pike: { thrust: 1.4, strike: 1.4, block: 1.1, shake: 2.4 },
  };

  // the run (and the flight at the end): longer strides with a moment off the ground, leaning in
  function runPose(f, ph, amt, base) {
    const g = f.group, flee = !!(base && base.flee);
    const p = window.FigureKit.P(Object.assign({}, f.base, base || {})), b = Object.assign({}, p);
    const q = ph * 0.62, s = Math.sin(q), A = 0.62 * amt;
    const leg = (u) => [A * Math.sin(u), amt * (0.2 + 1.25 * Math.max(0, Math.cos(u)) + 0.15 * Math.max(0, -Math.cos(u)))];
    const [l0, k0] = leg(q), [l1, k1] = leg(q + PI);
    p.lf0 = l0; p.k0 = k0; p.lf1 = l1; p.k1 = k1;
    p.y = 0.045 * amt * (0.5 - 0.5 * Math.cos(2 * q));
    p.lean = b.lean + (flee ? 0.3 : 0.22) * amt; p.twist = b.twist + 0.12 * s * amt; p.roll = b.roll + 0.03 * Math.cos(q) * amt;
    p.hx = b.hx - 0.18 * amt + 0.05 * Math.sin(2 * q + 0.6) * amt;
    if (flee) {
      // flailing: the weapon waved over his head, the other arm pumping, a look back over his shoulder now and then
      const wa = g === 'archer' ? 0 : 1, fa = 1 - wa;
      const up = g === 'pike' ? 0.6 : 2.3;
      p['af' + wa] = lerp(b['af' + wa], up, amt) + 0.3 * Math.sin(q * 2) * amt; p['e' + wa] = lerp(b['e' + wa], g === 'pike' ? 1.0 : 0.6, amt);
      p['ao' + wa] = lerp(b['ao' + wa], 0.45, amt) + 0.15 * Math.sin(q * 2 + 1) * amt; p['at' + wa] = lerp(b['at' + wa], 0, amt);
      if (g === 'shield') { p.af0 = lerp(b.af0, 0.9, amt) + 0.3 * s * amt; p.e0 = lerp(b.e0, 1.3, amt); }
      else { p['af' + fa] = lerp(b['af' + fa], 0.3, amt) - 0.9 * s * amt; p['e' + fa] = lerp(b['e' + fa], 1.4, amt); p['ao' + fa] = lerp(b['ao' + fa], 0.35, amt); p['at' + fa] = lerp(b['at' + fa], 0, amt); }
      const glance = smooth((Math.sin(ph * 0.11 + f.seed) - 0.2) / 0.3);
      p.hy = b.hy + amt * 0.95 * glance * (f.seed % 2 > 1 ? 1 : -1);
      p.hx = b.hx - 0.1 * amt;
    } else if (g === 'archer') {
      p.af0 = b.af0 - 0.2 * s * amt;
      p.af1 = lerp(b.af1, 0.25, amt) + 0.8 * s * amt; p.e1 = lerp(b.e1, 1.4, amt); p.ao1 = lerp(b.ao1, 0.2, amt);
    } else if (g === 'blade') {
      p.af1 = b.af1 + 0.4 * s * amt; p.e1 = lerp(b.e1, 1.2, amt);
      p.af0 = lerp(b.af0, 0.3, amt) - 0.8 * s * amt; p.e0 = lerp(b.e0, 1.4, amt); p.at0 = lerp(b.at0, 0, amt); p.ao0 = lerp(b.ao0, 0.2, amt);
    } else {
      p.af1 = b.af1 + 0.25 * s * amt; p.af0 = b.af0 - 0.25 * s * amt;
    }
    p.wk = amt;
    return p;
  }

  // the toy-soldier topple, k 0..1: tipping back about the heels, slow then faster, a small settle; lift from f
  const fall = (k, f) => {
    k = cl(k);
    const e = k < 0.85 ? Math.pow(k / 0.85, 2.2) : 1 + 0.04 * Math.sin((k - 0.85) / 0.15 * PI);
    return { pitch: -PI / 2 * e, lift: ((f && f.lieLift) || 0.34) * smooth((e - 0.6) / 0.4) };
  };

  // ---------- make ----------
  function make(ctx, B, kit, rig, o) {
    o = Object.assign({}, o || {});
    const kind = KINDS[o.kind] ? o.kind : 'soldier', K = KINDS[kind], token = !!o.token;
    const v = ((o.v | 0) % 4 + 4) % 4;
    const group = kind === 'archer' ? (o.crossbow ? 'xbow' : 'archer') : kind === 'pike' || (kind === 'uruk' && o.weapon === 'pike') ? 'pike' : kind === 'captain' ? 'blade' : 'shield';
    const skin = SKIN[K.skin][v];
    const spec = { preset: 'man', height: K.height, heads: K.heads, hip: K.hip, shoulder: K.shoulder, waist: K.waist, skirt: K.skirt, hem: 1.3,
      mantle: false, hat: 'none', hair: 'none', beard: 'none', staff: 'none', seg: 0.42 };
    // the kit's figure gives the pivots, the pose and the walk; its pieces go on a rig that's thrown away, and the orc's
    // own go on this one (so the arms can be longer, the head bigger, and the token lighter)
    const f = B.make(kit, kit.makeRig(), spec);
    rig.root.add(f.root);
    f.seed = rig.figures.length * 2.3 + 0.7;
    rig.figures.push(f);
    f.rig = rig;
    for (const n of [f.torso, f.head, f.skirt].concat(f.legs, f.knees, f.arms, f.elbows)) n.rotation.set(0, 0, 0);
    f.hips.position.y = f.hipY;
    const S = f.spec, headH = f.H / S.heads, R = headH / 2, shHalf = S.shoulder * headH / 2, waistR = shHalf * S.waist, chestR = shHalf * 0.92;
    const tl = f.chinY - f.hipY, hipY = f.hipY, armR = Math.max(0.035, shHalf * 0.24) * (kind === 'uruk' ? 1.12 : 1.05);
    const ua = tl * 0.5 * K.arm, fa = tl * 0.45 * K.arm, hs = R * 0.55 * 1.12, hemR = waistR * S.hem, sk = S.skirt;
    // the long arms
    for (let i = 0; i < 2; i++) { f.elbows[i].position.y = -ua; f.hands[i].position.y = -fa - hs * 0.15; }
    f.root.updateMatrixWorld(true);
    f.range = [rig.pieces.length, 0];
    const d = { R, tl, hipY, shHalf, waistR, chestR, hemR, armR, ua, fa, hs, sk };
    const oo = { token, kind, K, v, skin };
    body(rig, f, d, oo);
    head(rig, f, d, oo);
    const hg = headgear(rig, f, d, oo);

    // ---------- the gear ----------
    let blade = null, shieldN = null, bowB = null, xb = null, pikeN = null, backShield = false;
    const shieldH = Math.min(f.chinY - hipY * 0.5, 1.15);
    const onBack = (H) => {
      backShield = true;
      // slung on the back by a strap, its face out, its bottom off the legs
      shieldN = f.torso;
      scutum(rig, f.torso, basis([-1, 0, 0], [0, 1, 0], [0, 0, -1], [0, tl * 0.42 - 0.02, -(chestR + 0.06)], [-0.12, 0, 0]), H * 0.9, token);
    };
    if (group === 'shield' || group === 'blade') {
      blade = rig.node(f.hands[1], 0, -hs * 0.1, 0);
      if (kind === 'uruk') cleaver(rig, blade, token);
      else scimitar(rig, blade, kind === 'snaga' ? 0.48 : kind === 'captain' ? 0.74 : 0.66, token);
    }
    let shieldDrop = null;
    if (group === 'shield') {
      // held by a grip in the left fist (a scutum's), its face square along the forearm, its top up while the forearm is
      // level; when he falls it leaves his hand and lies flat at his left side, face up
      shieldN = rig.node(f.hands[0], 0, -hs * 0.1, 0);
      const back = hs * 0.42, th = kind === 'snaga' ? 0.016 : 0.04;
      if (kind === 'snaga') buckler(rig, shieldN, basis([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, -(back + th), 0]), 0.22, token);
      else scutum(rig, shieldN, basis([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, -(back + th), -shieldH * 0.04]), shieldH, token);
      shieldDrop = { x: shHalf + (kind === 'snaga' ? 0.3 : 0.42), y: hipY * 1.5, z0: th * 2 + 0.03 - (back + th), up: true };
    }
    if (group === 'archer') { bowB = hornBow(rig, f, hs, token); quiver(rig, f, waistR, token); onBack(shieldH); }
    if (group === 'xbow') { xb = crossbow(rig, f, hs, token); quiver(rig, f, waistR, token); onBack(shieldH); }
    if (group === 'pike') { pikeN = rig.node(f.hands[1], 0, -hs * 0.1, 0); pikeShaft(rig, pikeN, token); onBack(shieldH); }
    // the slung shield's strap across the chest
    if (backShield && !token) {
      const tR = (y) => rAt([[R * 0.4, tl + 0.02], [shHalf * 0.72, tl * 0.98], [shHalf * 1.0, tl * 0.86], [chestR * 1.04, tl * 0.52], [waistR * 1.02, 0]], y);
      const path = [[-0.5, 0.97], [0.0, 0.56], [0.55, 0.16], [0.85, -0.02]], pts = path.map(([fx, fy]) => {
        const y = tl * fy, r = tR(y) * 1.12 + 0.035, a = Math.atan2(fx, Math.sqrt(Math.max(0, 1 - fx * fx)));
        return V(Math.sin(a) * r, y, Math.cos(a) * r);
      });
      pts[0].set(-tR(tl * 0.95) * 0.64, tl + 0.02, 0.0);
      for (let i = 0; i < pts.length - 1; i++) rig.limb(f.torso, pts[i], pts[i + 1], 0.024, 0.024, COL.leatherDk, 3, true);
    }
    const Q = new URLSearchParams(location.search);
    if (kind === 'captain' && Q.get('horse') === '1' && /character\.html/.test(location.pathname)) {
      const th = hipY * 0.5;
      horseBack(rig, f.root, th * Math.cos(RIDE_LF) + th * Math.cos(RIDE_LF - RIDE_K) - 0.06);
    }
    f.range[1] = rig.pieces.length;
    f.shadowR = Math.max(0.24, hemR * 1.5);

    // ---------- poses with props ----------
    const pose0 = f.pose, tv = V(0, 0, 0), Z = V(0, 0, 1), dir = V(0, 0, 0);
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qh = new THREE.Quaternion(), m4 = new THREE.Matrix4();
    const ex = V(0, 0, 0), ey = V(0, 0, 0), ez = V(0, 0, 0), up = V(0, 0, 0), pe = V(0, 0, 0), ph = V(0, 0, 0), pf = V(0, 0, 0), pr = V(0, 0, 0);
    const gR = V(0, 0, 0), gL = V(0, 0, 0), wx = V(0, 0, 0), wy = V(0, 0, 0), wz = V(0, 0, 0);
    const TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0));
    const XREST = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.9, 0, 0));
    const bowZ = K.bow;
    f.pose = (p) => {
      pose0(p);
      // bow legs: the thighs out, the shins back in; on a horse the shins hug its sides instead
      const seat = smooth((Math.min(p.lf0, p.lf1) - 0.45) / 0.25);
      for (let i = 0; i < 2; i++) {
        const sx = i === 0 ? 1 : -1;
        f.legs[i].rotation.z += sx * bowZ * (1 - seat);
        f.knees[i].rotation.z = -sx * (bowZ * 1.4 * (1 - seat) + 0.42 * seat);
      }
      // the tunic lifts at the front as the thighs come up; spreads in the saddle
      const a = (p.lf0 + p.lf1) / 2;
      f.skirt.rotation.x = -(0.1 * a + 0.55 * Math.max(0, a - 0.25)) - 0.2 * seat;
      f.skirt.scale.set(1 + 0.16 * seat, 1 - 0.12 * seat, 1 + 0.06 * seat);
      if (group !== 'archer' && group !== 'xbow') f.skirt.rotation.y = p.twist * 0.8;
      if (p.pitch !== undefined) { f.root.rotation.x = p.pitch; f.root.position.y = p.lift || 0; }
      if (f.cloak) f.cloak.rotation.x = 0.5 * seat + 0.3 * (p.wk || 0) * (1 - seat) + 0.6 * Math.max(0, p.lean - 0.15);
      if (f.plume) f.plume.rotation.set(-0.3 * (p.wk || 0) - 0.3 * p.lean, 0.15 * p.twist, 0);
      if (blade) {
        // the wrist cocked up as the elbow bends (raised, ready), straightening out along the cut as the arm extends
        blade.position.set(0, -hs * 0.1, 0);
        // (and points down along the leg while the arm hangs, so a march doesn't wave it about)
        blade.rotation.set(PI / 2 + clamp(1.35 - 0.65 * p.e1, 0.3, 1.35) + 0.45 * (1 - smooth(p.af1 / 0.75)) + 0.5 * (p.wk || 0) * (1 - smooth(p.af1 / 1.2)), 0, 0);
        dropped(blade, 1);
      }
      if (shieldDrop) { shieldN.position.set(0, -hs * 0.1, 0); shieldN.quaternion.identity(); dropped(shieldN, 0, shieldDrop); }
      if (pikeN || xb) {
        // upright with the body in the right hand (the crossbow pointing forward and down); from the right fist through
        // the left one while the left arm is raised to hold it
        const node = pikeN || xb;
        f.root.updateMatrixWorld(true);
        f.hands[1].localToWorld(gR.set(0, -hs * 0.1, 0)); f.hands[0].localToWorld(gL.set(0, -hs * 0.1, 0));
        f.torso.getWorldQuaternion(qa); up.set(0, 1, 0).applyQuaternion(qa);
        f.arms[0].getWorldPosition(pe); f.elbows[0].getWorldPosition(ph);
        const fu = ph.sub(pe).normalize().dot(up);
        const w = (pikeN ? smooth((fu + 0.93) / 0.1) : smooth((fu + 0.4) / 0.25)) * smooth((gL.distanceTo(gR) - 0.12) / 0.1);
        f.root.getWorldQuaternion(qa);
        if (xb) qa.multiply(XREST);
        if (w > 0) {
          wy.subVectors(gL, gR).normalize();
          wx.set(1, 0, 0).applyQuaternion(qa); wx.addScaledVector(wy, -wx.dot(wy)).normalize();
          wz.crossVectors(wx, wy);
          qa.slerp(qb.setFromRotationMatrix(m4.makeBasis(wx, wy, wz)), w);
        }
        f.hands[1].getWorldQuaternion(qh);
        node.position.set(0, -hs * 0.1, 0);
        node.quaternion.copy(qh.invert().multiply(qa));
        dropped(node, 1);
      }
      if (bowB) {
        // the bow faces along the left forearm with its stave as upright as it can be; drawing, it faces along the line
        // from the drawing fist to the bow hand; the string follows the right hand when it's behind the bow
        f.root.updateMatrixWorld(true);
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
        bowB.node.position.set(0, -hs * 0.1, 0);
        bowB.node.quaternion.copy(qh.invert().multiply(qa));
        bowB.node.updateMatrixWorld(true);
        f.hands[1].localToWorld(tv.set(0, -hs * 0.35, 0));
        bowB.node.worldToLocal(tv);
        const back = -tv.z, lat = Math.hypot(tv.x, tv.y);
        const k = smooth((back - 0.07) / 0.07) * smooth((0.09 + 0.15 * back - lat) / 0.05) * (1 - smooth((back - 0.7) / 0.1));
        bowB.nock.position.set(tv.x * k, tv.y * k, lerp(-BRACE, Math.max(-0.62, tv.z), k));
        const draw = Math.max(0, -bowB.nock.position.z - BRACE);
        bowB.top.rotation.x = -0.55 * draw; bowB.bot.rotation.x = 0.55 * draw;
        bowB.arrow.scale.setScalar(k > 0.8 ? 1 : 1e-4);
        dir.copy(bowB.nock.position).negate().normalize();
        bowB.arrow.quaternion.setFromUnitVectors(Z, dir);
        dropped(bowB.node, 0);
      }
    };
    // where the weapon lies once he's on his back (the root's frame: x across, y along the body from the heels, z up from
    // his back), blended in as he tips past halfway; the bow lies at his left side, everything else at his right
    const lieLift = Math.max(R * 1.12 + (hg.top > R * 1.6 ? 0.02 : 0), backShield ? chestR + 0.13 : 0, kind === 'captain' ? R * 1.15 : 0);
    f.lieLift = lieLift;
    const DROP = pikeN ? { x: -(shHalf + 0.22), y: hipY * 0.7, dx: -0.1, dy: 1, r: 0.026, flat: 'z' }
      : xb ? { x: -(shHalf + 0.28), y: hipY * 1.1, dx: -0.3, dy: 1, r: 0.04, flat: 'z' }
      : bowB ? { x: shHalf + 0.3, y: hipY * 0.5, dx: 0.15, dy: 1, r: 0.03, flat: 'x' }
      : { x: -(shHalf + 0.18), y: hipY * 0.9, dx: -0.32, dy: 1, r: 0.03, flat: 'x' };
    const dp = V(0, 0, 0), ds = V(0, 0, 0), dq = new THREE.Quaternion(), DM = new THREE.Matrix4(), m5 = new THREE.Matrix4();
    function dropped(node, hand, Dr) {
      const e = Math.min(1.1, Math.max(0, -f.root.rotation.x / (PI / 2))), k = smooth((e - 0.45) / 0.5);
      if (k <= 0) return;
      const lift = lieLift * smooth((e - 0.6) / 0.4);
      if (Dr && Dr.up) {
        // the shield: its face (node -y) up from the ground, its top (node z) toward his head
        DM.makeBasis(wx.set(1, 0, 0), wy.set(0, 0, -1), wz.set(0, 1, 0)).setPosition(Dr.x, Dr.y, -lift + Dr.z0);
      } else {
        wy.set(DROP.dx, DROP.dy, 0).normalize();
        if (DROP.flat === 'x') { wx.set(0, 0, 1); wz.crossVectors(wx, wy); } else { wz.set(0, 0, 1); wx.crossVectors(wy, wz); }
        DM.makeBasis(wx, wy, wz).setPosition(DROP.x, DROP.y, -lift + DROP.r);
      }
      f.root.updateMatrixWorld(true);
      m5.copy(f.hands[hand].matrixWorld).invert().multiply(f.root.matrixWorld).multiply(DM).decompose(dp, dq, ds);
      node.position.lerp(dp, k); node.quaternion.slerp(dq, k);
    }

    const PS = POSES[group];
    // standing: hunched a little, the head up to look ahead, the knees bowed
    const HUNCH = { lean: K.hunch, hx: -K.hunch * 0.9, lo0: 0.06, lo1: 0.06 };
    f.base = Object.assign({}, PS.stand, HUNCH);
    const Pf = window.FigureKit.P;
    f.stride = hipY * 1.5;
    // the march: the loose walk with a bow-legged roll from foot to foot, the carrying arm keeping its hold
    f.gait = (ph, amt, base) => {
      if (base && (base.run || base.flee)) return runPose(f, ph, amt, base);
      const bb = Object.assign({}, f.base, base || {}), D = Pf();
      for (const k of ['lf0', 'lf1', 'k0', 'k1', 'lo0', 'lo1']) if (bb[k] !== undefined) bb[k] = lerp(bb[k], D[k], Math.min(1, amt * 1.5));
      const p = B.walkPose(f, ph, amt, Object.assign({ noStaff: true }, bb)), b = Pf(bb);
      const keep = (k, m) => { p[k] = b[k] + (p[k] - b[k]) * m; };
      if (group === 'shield') { keep('af0', 0.3); p.e0 = b.e0 + 0.05 * Math.sin(ph); keep('at0', 0); keep('af1', 0.5); keep('e1', 0.4); }
      else if (group === 'blade') { keep('af1', 0.5); keep('e1', 0.4); }
      else if (group === 'archer') { keep('af0', 0.35); p.e0 = b.e0 + 0.05 * Math.sin(ph); }
      else if (group === 'xbow' || group === 'pike') {
        if (b.af0 > 0.55) { for (const k of ['af0', 'af1', 'e0', 'e1', 'ao0', 'ao1']) keep(k, 0.05); keep('twist', 0.3); }
        else { keep('af1', 0.5); p.e1 = b.e1; }
      }
      // the swagger: rolling over each bowed leg, the head bobbing
      p.roll += 0.05 * amt * Math.cos(ph);
      p.hz -= 0.04 * amt * Math.cos(ph);
      p.hx += 0.03 * amt * Math.sin(ph * 2 + 0.4);
      p.lean += 0.02 * amt;
      return p;
    };
    f.kind = kind; f.group = group; f.v = v; f.token = token;
    f.weapon = blade; f.shield = shieldN; f.bow = bowB; f.xbow = xb; f.pike = pikeN;
    if (kind === 'captain') {
      const th = hipY * 0.5, hipAboveOrigin = th * Math.cos(RIDE_LF) + th * Math.cos(RIDE_LF - RIDE_K);
      f.ride = { saddleTop: 1.35, hipY: 1.41, hipAboveOrigin, rootY: 1.41 - hipAboveOrigin };
    }
    f.anim = {};
    for (const k in ANIM[group]) f.anim[k] = (u, seed) => ANIM[group][k](u, seed === undefined ? f.seed : seed, f.base);
    // (left at rest: the bake binds the pose the pieces were built in; the sheet and the scene pose him after)
    return f;
  }

  // ---------- the character sheet ----------
  // character.html?char=orcs&kind=uruk&v=2&anim=strike ...  (see the header)
  const Q = new URLSearchParams(location.search);
  function sheet(f) {
    const yaw = parseFloat(Q.get('yaw')), name = Q.get('anim'), bn = Q.get('base'), over = {};
    for (const kv of (Q.get('p') || '').split(',')) { const [k, v] = kv.split(':'); if (v !== undefined) over[k] = parseFloat(v); }
    const PS = POSES[f.group], AN = ANIM[f.group], dur = (DUR[f.group] || {})[name], eyes = f.eyes;
    if (bn && PS[bn]) f.base = Object.assign({}, f.base, PS[bn]);
    if (bn === 'run' || bn === 'flee') { const g0 = f.gait, extra = { [bn]: 1 }; f.gait = (ph, amt, base) => g0(ph, amt, Object.assign({}, base || {}, extra)); }
    if (name === 'fall') f.eyes = { scale: { y: 1 } };
    const pose0 = f.pose;
    f.pose = (p) => {
      const t = performance.now() / 1000;
      let shut = false;
      if (name === 'fall') {
        const k = Math.min(1, (t % 3.4) / 1.5), q = fall(k, f);
        p = pz(f.base, PS.lie, { pitch: q.pitch, lift: q.lift });
        shut = k >= 1;
      } else if (name === 'lie') { p = pz(f.base, PS.lie, { lift: f.lieLift }); shut = true; }
      else if (dur) p = AN[name]((t % (dur + 0.5)) / dur, f.seed, f.base);
      else if (name && AN[name]) p = AN[name](t, f.seed, f.base);
      pose0(Object.assign(p, over));
      if (!isNaN(yaw)) f.root.rotation.y = yaw;
      if (name === 'fall' || name === 'lie') eyes.scale.y = shut ? 0.1 : window.Motion.blink(t, 1.3);
    };
    return f;
  }
  const entry = (kind, o0) => ({
    name: KINDS[kind].name,
    note: NOTES[kind],
    make: (ctx, B, kit, rig, o) => make(ctx, B, kit, rig, Object.assign({ kind }, o0 || {}, o || {})),
    build(ctx, B, kit, rig) {
      const o = Object.assign({ kind }, o0 || {}, { v: Q.get('v') !== null ? +Q.get('v') : 0, token: Q.get('token') === '1', crossbow: Q.get('crossbow') === '1' });
      if (Q.get('weapon')) o.weapon = Q.get('weapon');
      return sheet(make(ctx, B, kit, rig, o));
    },
  });
  const NOTES = {
    snaga: 'short, bow-legged, long-armed, rags and a leather cap, a short scimitar, a small round shield with the Red Eye',
    soldier: 'dark mail and scrappy sharp plates, an iron cap with the Red Eye, a scimitar, the big curved shield',
    uruk: 'tall and broad, dark skin, heavy dark plate, a crested helm with the Red Eye, a cleaver-sword, the big curved shield',
    archer: 'leather jerkin and cap, a short horn bow (or the films\' crossbow), a quiver, the big shield slung on his back',
    pike: 'mail and plates, an iron cap with the Red Eye, a 4 m barbed pike, the big shield slung on his back',
    captain: 'heavier plate, a tall helm with the Red Eye and a ragged red plume, a scimitar; rides a dark horse',
  };
  const kq = KINDS[Q.get('kind')] ? Q.get('kind') : 'soldier';
  const orc = Object.assign(entry(kq), { make: (ctx, B, kit, rig, o) => make(ctx, B, kit, rig, o), poses: POSES[kq === 'archer' ? (Q.get('crossbow') === '1' ? 'xbow' : 'archer') : kq === 'pike' || (kq === 'uruk' && Q.get('weapon') === 'pike') ? 'pike' : kq === 'captain' ? 'blade' : 'shield'],
    groupPoses: POSES, anim: ANIM, DUR, fall, KINDS, COL, ride: (() => { const th = KINDS.captain.height * KINDS.captain.hip * 0.5, h = th * Math.cos(RIDE_LF) + th * Math.cos(RIDE_LF - RIDE_K); return { saddleTop: 1.35, hipY: 1.41, hipAboveOrigin: h, rootY: 1.41 - h }; })() });
  orc.poses = Object.assign({}, orc.poses);
  // poses by group as well, for scripts: CHARACTERS.orc.groupPoses.shield.strike ...
  Object.assign(window.CHARACTERS, {
    orc, orcs: orc,
    orcSnaga: entry('snaga'), orcSoldier: entry('soldier'), uruk: entry('uruk'),
    orcArcher: entry('archer'), orcPike: entry('pike'), orcCaptain: entry('captain'),
  });
})();
