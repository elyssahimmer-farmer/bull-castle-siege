// gondor.js: the people of Gondor at the siege (DESIGN.md §6 and §10; research.md §4). One file, five kinds:
//   guard       a Guard of the Citadel: a black surcoat with the white tree, the high silver crown and seven stars in
//               silver (V 1: "beneath a silver crown and many-pointed stars"), mail sleeves, a tall silver helm with close
//               cheek-guards and the white wings of sea-birds, a spear (or a sword), and the big curved shield (black with
//               the tree; the shield is the family's choice, decision 6).
//   soldier     a soldier of Gondor: mail over a plain dark-grey tunic (the book is silent on colour; ours), a round steel
//               helm with a narrow brim, a spear or a sword and the big curved shield; role 'archer': a long bow, a
//               quiver at the hip, the shield slung on his back.
//   pippin      Peregrin Took in the Guards' livery (V 1, V 4): about 1.2 m (the family's choice: dwarves ~1.4 m, men ~1.8 m), curly brown hair, bare hairy
//               feet, a small hauberk, a black surcoat with the tree in silver, a high helm with small raven-wings, his
//               short sword from the Barrow-downs.
//   imrahil     Prince Imrahil of Dol Amroth: bright armour, a blue surcoat with the silver swan-ship (VI 4: "silver upon
//               blue"), a blue cloak, a helm with a gold band and a white and blue plume, a lance with a blue and silver
//               pennon, a sword at his hip. Mounted.
//   swanKnight  a knight of Dol Amroth: the same, with a silver crest-ridge on his helm instead of the plume, no cloak.
//
//   CHARACTERS.gondor.make(ctx, B, kit, rig, { kind, role, weapon, token, v })
//     kind   'guard' | 'soldier' | 'pippin' | 'imrahil' | 'swanKnight'
//     role   soldier: 'spear' (default) | 'sword' | 'archer'.  weapon (guard): 'spear' (default) | 'sword'
//     token  guard and soldier only: the massed ranks' build (same pivots, poses, props and anims; ~250-320 triangles)
//     v      0..3 the face under the helm (0 dark, clean-shaven; 1 black hair and beard; 2 brown, beard; 3 grey, beard)
//   → a Blocky figure (f.pose, f.set, f.gait, f.base, f.eyes, f.H ...) plus f.kind, f.role, f.anim, f.lieLift.
//   CHARACTERS.gondor.build(ctx, B, kit, rig) is the sheet's figure (reads ?kind= &role= &weapon= &token= &v=).
//   CHARACTERS.gondor.POSES[role]   static poses to add to f.base (role = f.role: 'spear' 'sword' 'archer' 'pippin' 'knight')
//   CHARACTERS.gondor.ANIM[role].x(u or t, seed, base) and f.anim.x(u or t): the moving ones, pure functions.
//   CHARACTERS.gondor.DUR[role].x   each one's length in seconds (u = s / DUR).
//   CHARACTERS.gondor.fall(k) → { pitch, lift } the toy-soldier topple, k 0..1 (lift for a full figure is f.lieLift).
//   CHARACTERS.gondor.ride  { saddleTop: 1.35, hipY, hipAboveOrigin, rootY }: the knights' seat (the castle siege's).
//
// Anims (u 0..1 over DUR unless marked t):
//   spear     ready(t), strike (draw back over the shield and thrust, the point at chest height ~2.1 m ahead), block (the
//             shield up to the chin, a blow lands with a jolt), cheer(t), salute, fall(s)
//   sword     ready(t), strike (raise over the right shoulder, cut down onto the other man's shield ~1.1 m ahead), block,
//             cheer(t), salute, fall(s)
//   archer    shoot (nock, draw, aim level, loose, lower), shootHigh (a volley over the walls), cheer(t), salute, fall(s)
//   pippin    ready(t), strike (a cut with his short sword onto a shield ~0.8 m ahead), block (a parry), cheer(t), salute, fall(s)
//   knight    strike (a sword stroke from the saddle; base RIDE, or STAND on foot), block (the sword up to parry), couch (the
//             lance lowered for the charge, held), cheer(t) (the lance raised high), salute, fall(s) (on foot)
// The tap moment is salute: the right fist (with whatever it holds) to the heart and a small bow of the head (ours).
// Falling: anim.fall(s) → { pose, pitch, lift } s seconds after he starts: he tips over backwards stiffly like a toy soldier,
//   settles, and lies still on his back. Put pitch and lift on the Script state (the root pivot is at the feet) and close
//   his eyes (f.eyes.scale.y = 0.1) once he lies there. The shield comes to rest on his chest (the tree showing) and the
//   spear or sword lies on the ground at his right side; the archer lies on his shield with his bow beside him. Nothing
//   else: no injury, nothing stuck in anyone.
// Props follow the arm angles on their own, so a Script only sets poses:
//   the spear stands upright in the right hand while the upper arm is low or right up, and levels forward with the arm
//   about level (strike); the sword's wrist cocks up as the elbow bends; the shield is held by its centre grip in the
//   left fist, its face along the forearm (keep af0 + e0 near 1.5 and it stays upright); the bow and its string follow
//   the arms (the castle siege's archers); the knights' lance is upright with the right hand at the waist and couched
//   when the forearm comes forward with the upper arm down (e1 - af1 > 1.3), and it is put away while the sword is out.
// Riding (imrahil, swanKnight): pose RIDE (POSES.knight.ride, rideCouch, rideStrike ...). Put the knight's root at
//   y = ride.rootY (0.95 m) in the horse's frame over the saddle seat (seat top 1.35 m). On the sheet &horse=1 shows a
//   stand-in horse (never in the scene).
// Sheet: character.html?char=gondor&kind=guard|soldier|pippin|imrahil|swanKnight [&role=archer|sword] [&weapon=sword]
//   [&token=1] [&v=2] [&anim=strike|block|shoot|shootHigh|cheer|salute|fall|ready|couch] [&pose=<POSES name>] [&horse=1]
//   [&yaw=1.2] [&p=af1:1.2,e1:0.4].
window.CHARACTERS = window.CHARACTERS || {};
(function () {
  'use strict';
  if (window.CHARACTERS.gondor) return;
  const PI = Math.PI, TAU = PI * 2;
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const Q = new URLSearchParams(location.search);

  const COL = {
    black: 0x1c1c22, white: 0xefece4, silver: 0xd9dde2, mail: 0x666b70, mailDk: 0x55595d,
    steel: 0xc9d0d6, steelShade: 0x8d969e, hi: 0xf3f6f8,
    tunic: 0x41444b, hose: 0x34363c, boot: 0x3a2c24, belt: 0x2e2622, beltSilver: 0xb9bec4,
    shieldBack: 0x5a4430, rim: 0xa9b0b7, spear: 0x8a6a44, blade: 0xdfe5ea, hilt: 0x7d868e, grip: 0x4a3326,
    yew: 0xa8743e, string: 0xeee6cc, shaft: 0xd8c49a, fletch: 0xf2eee4, head: 0x8d969e, quiver: 0x5a3e28, strap: 0x3e2e22,
    wing: 0xf3f1ea, raven: 0x2a2a30,
    blue: 0x2d5aa0, blueDk: 0x1f3f78, swan: 0xeef0f2, gold: 0xd9a92c, wood: 0xa9835a,
  };
  const FACES = [
    { hair: 0x3e2c20, beard: 'none', beardC: 0x34251a, skin: 0xeec4a0 },
    { hair: 0x2a221e, beard: 'block', beardC: 0x2a221c, skin: 0xe6bb96 },
    { hair: 0x5a4030, beard: 'block', beardC: 0x4e3826, skin: 0xf2c9a8 },
    { hair: 0x77726c, beard: 'block', beardC: 0x807a74, skin: 0xf0c6a4 },
  ];
  const KINDS = {
    guard: { H: 1.84, name: 'Guard of the Citadel', note: 'black surcoat with the white tree, crown and seven stars; a tall silver helm with white sea-bird wings; spear and the big black shield' },
    soldier: { H: 1.78, name: 'Soldier of Gondor', note: 'mail over a dark-grey tunic, a round steel helm, a spear and the big black shield with the white tree' },
    pippin: { H: 1.2, name: 'Peregrin Took, of the Guard', note: "a hobbit in the Guards' black and silver: a small hauberk, the tree in silver, a high helm with small raven-wings, bare hairy feet" },
    imrahil: { H: 1.8, name: 'Prince Imrahil of Dol Amroth', note: 'bright armour, a blue surcoat with the silver swan-ship, a blue cloak, a plumed helm with a gold band, lance and sword' },
    swanKnight: { H: 1.8, name: 'Knight of Dol Amroth', note: 'bright armour, a blue surcoat with the silver swan-ship, a crested helm, a lance with a blue and silver pennon' },
  };

  // ---------- 2D helpers ----------
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
  const ccw = (p) => (area(p) < 0 ? p.slice().reverse() : p);
  const bar = (a, b, w) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2;
    return ccw([[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]]);
  };
  const ngon = (cx, cy, r, n, rot) => { const o = []; for (let i = 0; i < n; i++) { const a = (rot || 0) + i / n * TAU; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const star = (cx, cy, ro, ri) => { const o = []; for (let i = 0; i < 10; i++) { const a = PI / 2 + i / 10 * TAU, r = i % 2 ? ri : ro; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };

  // The white tree of Gondor, drawn in a box u -0.62..0.62, v 0..1.24: a mound of roots, a trunk, pairs of up-angled
  // branches each ending in a blossom, a blossom at the top, a high crown above, and seven five-pointed stars in a
  // half-ring round the upper branches and the crown (research §4: the recommended blocky version). `level`: 2 the
  // full device, 1 without the stars (a back), 0 the token's (trunk, two pairs of branches and the crown).
  // level: 3 the shield's (five-pointed stars, six-petalled blossoms), 2 the chest's (the same at a size where a star
  // is a 1.5 cm diamond), 1 a surcoat's back (tree, blossoms and crown), 0 the token's (trunk, two pairs, the crown).
  function treeDevice(level, treeC, crownC) {
    const parts = [], W = treeC, S = crownC;
    parts.push({ col: W, pts: [[-0.17, 0], [0.17, 0], [0.05, 0.11], [-0.05, 0.11]] });
    if (level > 0) {
      parts.push({ col: W, pts: [[-0.05, 0.06], [0.05, 0.06], [0.04, 0.45], [-0.04, 0.45]] });
      parts.push({ col: W, pts: [[-0.04, 0.45], [0.04, 0.45], [0.03, 0.84], [-0.03, 0.84]] });
    } else parts.push({ col: W, pts: [[-0.05, 0.06], [0.05, 0.06], [0.03, 0.84], [-0.03, 0.84]] });
    const BR = level > 0 ? [[0.24, 0.42, 0.5], [0.42, 0.34, 0.67], [0.58, 0.22, 0.79]] : [[0.3, 0.38, 0.56], [0.52, 0.24, 0.76]];
    const bl = (x, y, r) => ngon(x, y, r * 1.15, 4, 0);
    for (const [h, tx, ty] of BR) for (const s of [-1, 1]) {
      parts.push({ col: W, pts: bar([0, h], [s * tx, ty], level > 0 ? 0.05 : 0.07) });
      if (level > 1) parts.push({ col: W, pts: bl(s * tx, ty, 0.068) });
    }
    if (level > 1) parts.push({ col: W, pts: bl(0, 0.86, 0.072) });
    parts.push({ col: S, pts: [[-0.15, 0.94], [0.15, 0.94], [0.19, 1.1], [0.09, 1.02], [0, 1.14], [-0.09, 1.02], [-0.19, 1.1]] });
    if (level > 1) for (let i = 0; i < 7; i++) {
      const a = i / 6 * PI, x = 0.57 * Math.cos(a), y = 0.6 + 0.6 * Math.sin(a);
      parts.push({ col: W, pts: level > 2 ? star(x, y, 0.058, 0.025) : ngon(x, y, 0.05, 4, 0) });
    }
    return parts;
  }
  // The swan-ship of Dol Amroth, facing dexter (the viewer's left on the front): a low hull rising to a swan's tail at
  // the stern, a swan's neck and head for the prow, and a raised wing for its sail. Box u -0.68..0.64, v 0.18..0.94.
  function swanDevice(col) {
    return [
      { col, pts: [[0.64, 0.62], [0.5, 0.36], [0.3, 0.22], [-0.22, 0.2], [-0.44, 0.28], [-0.52, 0.42], [-0.36, 0.44], [0.3, 0.44], [0.46, 0.52]] },
      { col, pts: [[-0.52, 0.38], [-0.4, 0.4], [-0.44, 0.6], [-0.35, 0.78], [-0.38, 0.9], [-0.47, 0.94], [-0.57, 0.89], [-0.68, 0.84], [-0.55, 0.83], [-0.48, 0.8], [-0.55, 0.62]] },
      { col, pts: [[-0.24, 0.46], [0.42, 0.46], [0.34, 0.58], [0.44, 0.66], [0.32, 0.73], [0.4, 0.86], [0.24, 0.92], [0.02, 0.78], [-0.14, 0.62]] },
    ];
  }

  // Lay a device's polygons onto a surface. map(u, v) → [x, y, z] in the node's frame; out(x, y, z) → the outward normal
  // there, so every triangle is wound to face out whatever the mapping does.
  function paint(rig, node, parts, map, out, M) {
    const groups = new Map();
    const n = V(), a = V(), b = V(), c = V(), o = V();
    for (const part of parts) {
      const P = ccw(part.pts), tris = THREE.ShapeUtils.triangulateShape(P.map(([x, y]) => new THREE.Vector2(x, y)), []);
      if (!groups.has(part.col)) groups.set(part.col, []);
      const arr = groups.get(part.col);
      for (const [i, j, k] of tris) {
        a.fromArray(map(...P[i])); b.fromArray(map(...P[j])); c.fromArray(map(...P[k]));
        n.subVectors(b, a).cross(o.subVectors(c, a));
        const d = out(a.x, a.y, a.z);
        if (n.x * d[0] + n.y * d[1] + n.z * d[2] < 0) arr.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
        else arr.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      }
    }
    for (const [col, arr] of groups) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      if (M) g.applyMatrix4(M);
      rig.geo(node, g, col);
    }
  }
  // quads wound to face along a hint direction
  function quads(list, color, rig, node, M) {
    const pos = [];
    for (const [A, B, C, D, n] of list) {
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const k = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
      const q = k >= 0 ? [A, B, C, D] : [A, D, C, B];
      pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (M) g.applyMatrix4(M);
    rig.geo(node, g, color);
  }
  // a flat shape with a thickness: poly in (a, b), extruded ±t/2 along c; M places (a, b, c) in the node's frame
  function prism(rig, node, poly, t, M, color) {
    const P = ccw(poly), tris = THREE.ShapeUtils.triangulateShape(P.map(([x, y]) => new THREE.Vector2(x, y)), []), pos = [];
    for (const [i, j, k] of tris) {
      pos.push(P[i][0], P[i][1], t / 2, P[j][0], P[j][1], t / 2, P[k][0], P[k][1], t / 2);
      pos.push(P[i][0], P[i][1], -t / 2, P[k][0], P[k][1], -t / 2, P[j][0], P[j][1], -t / 2);
    }
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length];
      pos.push(p[0], p[1], -t / 2, q[0], q[1], -t / 2, q[0], q[1], t / 2, p[0], p[1], -t / 2, q[0], q[1], t / 2, p[0], p[1], t / 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rig.geo(node, g.applyMatrix4(M), color);
  }
  // a matrix from basis vectors (x, y, z of the shape in the node's frame), a position, and a turn about the node's axes
  const basis = (sx, sy, sz, pos, rot) => {
    const m = new THREE.Matrix4().makeBasis(V(...sx), V(...sy), V(...sz));
    if (rot) m.premultiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])));
    return m.premultiply(new THREE.Matrix4().makeTranslation(pos[0], pos[1], pos[2]));
  };

  // ---------- the big curved shield ----------
  // Roman-scutum size (the family's choice): chin to knee, about 0.62 m across the curve, curved round an upright axis
  // so it wraps toward the bearer, the corners cut. Shield space: x across, y up, the painted face toward +z, the grip
  // at the origin. Black with the white tree; a steel rim bevelled round the face; a wooden back.
  const SHIELD = { W: 0.62, H: 0.96, Rc: 0.5, T: 0.014, B: 0.024, CH: 0.075 };
  function scutum(rig, node, M, token, scale) {
    const k = scale || 1, W = SHIELD.W * k, Hs = SHIELD.H * k, Rc = SHIELD.Rc * k, T = SHIELD.T, B = SHIELD.B, CH = SHIELD.CH * k;
    const N = token ? 4 : 5;
    const P3 = (x, y, z) => { const a = x / Rc; return [(Rc + z) * Math.sin(a), y, (Rc + z) * Math.cos(a) - Rc]; };
    const rad = (x, s) => { const a = x / Rc; return [s * Math.sin(a), 0, s * Math.cos(a)]; };
    const ch = (x, w) => CH * clamp((Math.abs(x) - (w / 2 - W / N)) / (W / N), 0, 1);
    const xs = [], xf = [];
    for (let i = 0; i <= N; i++) { const x = -W / 2 + i * W / N; xs.push(x); xf.push(x * (W / 2 - B) / (W / 2)); }
    const topB = (i) => Hs / 2 - ch(xs[i], W), botB = (i) => -Hs / 2 + ch(xs[i], W);
    const topF = (i) => topB(i) - B, botF = (i) => botB(i) + B;
    const face = [], back = [], rim = [];
    for (let i = 0; i < N; i++) {
      face.push([P3(xf[i], botF(i), T), P3(xf[i + 1], botF(i + 1), T), P3(xf[i + 1], topF(i + 1), T), P3(xf[i], topF(i), T), rad((xf[i] + xf[i + 1]) / 2, 1)]);
      back.push([P3(xs[i], botB(i), -T), P3(xs[i + 1], botB(i + 1), -T), P3(xs[i + 1], topB(i + 1), -T), P3(xs[i], topB(i), -T), rad((xs[i] + xs[i + 1]) / 2, -1)]);
      if (!token) {
        rim.push([P3(xf[i], topF(i), T), P3(xf[i + 1], topF(i + 1), T), P3(xs[i + 1], topB(i + 1), -T), P3(xs[i], topB(i), -T), [0, 1, 0.6]]);
        rim.push([P3(xf[i], botF(i), T), P3(xf[i + 1], botF(i + 1), T), P3(xs[i + 1], botB(i + 1), -T), P3(xs[i], botB(i), -T), [0, -1, 0.6]]);
      }
    }
    if (!token) for (const [i, s] of [[0, -1], [N, 1]]) rim.push([P3(xf[i], botF(i), T), P3(xf[i], topF(i), T), P3(xs[i], topB(i), -T), P3(xs[i], botB(i), -T), [s, 0, 0.3]]);
    quads(face, COL.black, rig, node, M);
    quads(back, COL.shieldBack, rig, node, M);
    if (rim.length) quads(rim, COL.rim, rig, node, M);
    // the tree, crown and stars on the face, following its curve
    const s = (token ? 0.36 : 0.4) * k, cy = -0.32 * k;
    paint(rig, node, treeDevice(token ? 0 : 3, COL.white, COL.silver), (u, v) => P3(u * s, cy + v * s, T + 0.005), (x, y, z) => [x, 0, z + Rc], M);
  }

  // ---------- helms and hair ----------
  // hair under a helm: a mass behind and round the sides, below the rim
  function hairUnder(rig, head, R, c, token) {
    if (token) rig.ball(head, rig.sphere(5, 3), c, R, 0, -R * 0.22, -R * 0.46, [1.08, 0.86, 0.8], [0, PI / 5, 0]);
    else rig.ball(head, rig.sphere(6, 3), c, R, 0, -R * 0.2, -R * 0.2, [1.2, 0.9, 1.04]);
  }
  function beard(rig, head, R, v, token) {
    if (v.beard === 'none') return;
    rig.ball(head, token ? rig.sphere(4, 2) : rig.sphere(5, 3), v.beardC, R * 0.62, 0, -R * 0.68, R * 0.42, [1.0, 0.75, 0.8]);
  }
  // a sea-bird's wing (or a raven's), rising up and back from the temple, its feathers notched along the back edge
  // (a = back, b = up, in units of the head's radius)
  const WING = [[-0.16, -0.08], [0.34, -0.08], [0.56, 0.42], [0.38, 0.46], [0.38, 1.24], [0.02, 0.84], [-0.2, 0.36]];
  // the raven's: dark, so its three long feathers have to show in the outline
  const WING_R = [[-0.15, -0.08], [0.3, -0.08], [0.5, 0.28], [0.66, 0.52], [0.46, 0.54], [0.62, 0.88], [0.38, 0.82], [0.42, 1.22], [0.12, 0.9], [-0.2, 0.4]];
  function wings(rig, head, R, size, color, x, y, token, raven) {
    for (const sx of [1, -1]) {
      // the wing's plane: its up tilted out from the head so it shows from the front too
      const tilt = 0.6, up = [sx * Math.sin(tilt), Math.cos(tilt), 0], bk = [0, 0, -1];
      const nrm = [up[1] * bk[2] - up[2] * bk[1], up[2] * bk[0] - up[0] * bk[2], up[0] * bk[1] - up[1] * bk[0]];
      const M = basis(bk.map((q) => q * R * size), up.map((q) => q * R * size), nrm, [sx * x, y, -R * 0.08], [0, sx * (raven ? 0.6 : 0.42), 0]);
      if (token) {
        // the token's: one flat shape, both faces
        const P = [[-0.18, -0.1], [0.4, -0.1], [0.5, 0.6], [0.34, 1.22], [-0.2, 0.36]], pos = [];
        for (const fl of [0, 1]) for (let k = 1; k < P.length - 1; k++) { const a = P[0], b = P[fl ? k + 1 : k], c = P[fl ? k : k + 1]; pos.push(a[0], a[1], 0, b[0], b[1], 0, c[0], c[1], 0); }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        rig.geo(head, g.applyMatrix4(M), color);
      } else prism(rig, head, raven ? WING_R : WING, (raven ? 0.011 : 0.016) / (R * size), M, color);
    }
  }
  // the Guards' helm: tall and silver, close cheek-guards, a neck guard, a rim band; wings at the temples
  function highHelm(rig, head, R, o) {
    const seg = o.token ? 5 : 6;
    if (o.token) rig.lathe(head, [[0.0001, R * 2.25], [R * 0.84, R * 1.46], [R * 1.17, R * 0.26]], seg, COL.steel, { phi0: PI / 7 });
    else {
      rig.lathe(head, [[0.0001, R * 2.25], [R * 0.4, R * 2.02], [R * 0.84, R * 1.46], [R * 1.1, R * 0.76], [R * 1.15, R * 0.26]], seg, COL.steel, { phi0: PI / 7 });
      rig.lathe(head, [[R * 1.18, R * 0.44], [R * 1.19, R * 0.24]], seg, COL.steelShade, { phi0: PI / 7 });
    }
    if (o.cheeks && !o.token) for (const sx of [1, -1]) rig.box(head, COL.steel, R * 0.14, R * 0.95, R * 0.62, sx * R * 1.02, -R * 0.14, R * 0.1, [0.12, 0, -sx * 0.1]);
    if (!o.token && o.cheeks) rig.lathe(head, [[R * 1.12, R * 0.3], [R * 1.3, -R * 0.5]], 4, COL.steel, { phi0: PI * 0.62, phiLen: PI * 0.76 });
    wings(rig, head, R, o.wing, o.wingC, R * 1.08, R * 0.5, o.token, o.wingC === COL.raven);
  }
  // the soldiers' helm: a round steel cap with a narrow brim
  function roundHelm(rig, head, R, token) {
    if (token) {
      rig.lathe(head, [[0.0001, R * 1.5], [R * 0.96, R * 1.2], [R * 1.16, R * 0.36]], 5, COL.steel, { phi0: PI / 5 });
      rig.lathe(head, [[R * 1.15, R * 0.42], [R * 1.38, R * 0.27]], 5, COL.steelShade, { phi0: PI / 5 });
      return;
    }
    rig.lathe(head, [[0.0001, R * 1.5], [R * 0.74, R * 1.36], [R * 1.07, R * 0.92], [R * 1.15, R * 0.36]], 7, COL.steel, { phi0: PI / 7 });
    rig.lathe(head, [[R * 1.15, R * 0.42], [R * 1.36, R * 0.3], [R * 1.35, R * 0.23], [R * 1.14, R * 0.3]], 7, COL.steelShade, { phi0: PI / 7 });
  }

  // ---------- weapons ----------
  // the spear: an ash shaft held a third of the way up, a leaf-shaped steel head (frame: +y along the shaft, the fist at 0)
  function spear(rig, f, token) {
    const node = rig.node(f.hands[1], 0, -0.02, 0);
    rig.limb(node, V(0, -0.85, 0), V(0, 1.68, 0), 0.022, 0.02, COL.spear, token ? 3 : 4, true);
    rig.lock(node, V(0, 1.62, 0), V(0, 1.96, 0), 0.044, COL.steel, 0, 0.45, token ? 3 : 4);
    return node;
  }
  // a straight double-edged sword (frame: +y along the blade, the edges along ±z, the fist at 0)
  const SWORDS = { arming: { L: 0.8, w: 0.038, guard: 0.22 }, short: { L: 0.46, w: 0.034, guard: 0.15 } };
  function sword(rig, f, hs, kind, token) {
    const S = SWORDS[kind], node = rig.node(f.hands[1], 0, -hs * 0.1, 0), g = 0.07, tipL = 0.1;
    const flat = (a, b, ra, rb, open) => rig.geo(node, rig.limbGeo(a, b, ra, rb, 4, open, 0.42).rotateY(PI / 2), COL.blade);
    if (token) {
      flat(V(0, g, 0), V(0, g + S.L, 0), S.w, 0.002, false);
      rig.box(node, COL.hilt, 0.04, 0.034, S.guard, 0, g, 0);
      return node;
    }
    flat(V(0, g, 0), V(0, g + S.L - tipL, 0), S.w, S.w * 0.78, true);
    flat(V(0, g + S.L - tipL, 0), V(0, g + S.L, 0), S.w * 0.78, 0.001, true);
    rig.box(node, COL.hilt, 0.042, 0.034, S.guard, 0, g, 0);
    rig.limb(node, V(0, -0.075, 0), V(0, g - 0.016, 0), 0.019, 0.019, COL.grip, 4, true);
    rig.ball(node, rig.sphere(5, 3), COL.hilt, 0.032, 0, -0.092, 0);
    return node;
  }
  // the bow (the castle siege's archers): two limbs that bend, a string whose middle follows the right hand, an arrow
  // that shows on the string (bow frame: y along the stave, +z the bow's back toward the target, the string on -z)
  const LIMB = 0.8, BRACE = 0.13;
  function bow(rig, f, hs, token) {
    const node = rig.node(f.hands[0], 0, -hs * 0.1, 0);
    const top = rig.node(node, 0, 0.05, 0), bot = rig.node(node, 0, -0.05, 0), nock = rig.node(node, 0, 0, -BRACE);
    const arrow = rig.node(nock, 0.026, 0, 0);
    const n = token ? 2 : 3;
    for (const [nd, s] of [[top, 1], [bot, -1]]) {
      const spine = [], radii = [];
      for (let i = 0; i < n; i++) { const t = i / (n - 1); spine.push(V(0, s * t * LIMB, -BRACE * 0.9 * t * t)); radii.push(lerp(0.024, 0.012, t)); }
      rig.geo(nd, window.Blocky.sweep(spine, radii, 3, PI / 2), COL.yew);
    }
    if (!token) rig.limb(node, V(0, -0.09, 0), V(0, 0.09, 0), 0.029, 0.029, COL.grip, 4, true);
    node.updateWorldMatrix(true, false);
    const inv = node.matrixWorld.clone().invert(), tv = V();
    const skin = (x, y, z) => { tv.set(x, y, z).applyMatrix4(inv); return [[tv.y > 0.3 ? top : tv.y < -0.3 ? bot : nock, 1]]; };
    const tipT = V(0, LIMB + 0.05, -BRACE * 0.9), tipB = V(0, -LIMB - 0.05, -BRACE * 0.9), mid = V(0, 0, -BRACE);
    rig.geo(node, rig.limbGeo(tipT, mid, 0.009, 0.009, 3, true), COL.string, skin);
    rig.geo(node, rig.limbGeo(mid, tipB, 0.009, 0.009, 3, true), COL.string, skin);
    rig.limb(arrow, V(0, 0, 0), V(0, 0, 0.74), 0.012, 0.012, COL.shaft, 3, true);
    rig.limb(arrow, V(0, 0, 0.73), V(0, 0, 0.85), 0.026, 0.003, COL.head, 3, true);
    if (!token) rig.box(arrow, COL.fletch, 0.07, 0.014, 0.14, 0, 0, 0.1);
    return { node, top, bot, nock, arrow };
  }

  // put every pivot back at rest so the bake binds at the built pose (Blocky.make leaves it in its base pose)
  function rest(f) {
    for (const n of [f.torso, f.head, f.skirt].concat(f.legs, f.knees, f.arms, f.elbows, f.hands)) n.rotation.set(0, 0, 0);
    f.hips.position.y = f.hipY;
    f.root.updateMatrixWorld(true);
  }
  // turn the kit's six-sided torso and skirt a twelfth of a turn, so a flat panel faces front and back (for the arms)
  function turnPanels(rig, f) {
    const c = Math.cos(PI / 6), s = Math.sin(PI / 6);
    for (let i = f.range[0]; i < f.range[1]; i++) {
      const pc = rig.pieces[i];
      if (pc.nd !== f.torso && pc.nd !== f.skirt) continue;
      const a = pc.arr;
      for (let j = 0; j < a.length; j += 3) { const x = a[j], z = a[j + 2]; a[j] = x * c + z * s; a[j + 2] = -x * s + z * c; }
    }
  }
  // the k-th piece the kit put on a node (in the order Blocky.make adds them)
  function kitPiece(rig, f, nd, k) {
    let n = 0;
    for (let i = f.range[0]; i < f.range[1]; i++) if (rig.pieces[i].nd === nd) { if (n === k) return rig.pieces[i]; n++; }
    return null;
  }

  // ---------- the token's body: the same pivots as the kit's figure, in a handful of facets ----------
  function tokenBody(rig, f, v, c, d) {
    const { R, tl, hipY, shHalf, waistR, hemR, armR, ua, fa, hs } = d, sk = f.spec.skirt;
    rig.ball(f.head, rig.sphere(5, 4), v.skin, R, 0, 0, 0, [1, 1.04, 0.96], [0, PI / 5, 0]);
    for (const s of [-1, 1]) rig.ball(f.eyes, rig.sphere(4, 2), 0x2b1d16, R * 0.09, s * 0.36 * R, -0.02 * R, R * 0.9);
    rig.lathe(f.torso, [[R * 0.4, tl + 0.02], [shHalf * 0.86, tl * 0.9], [waistR * 0.98, -0.03]], 6, c.top, { phi0: PI / 6 });
    if (c.mail) rig.lathe(f.skirt, [[waistR * 1.04, 0.04], [(waistR * 1.08 + (hemR - waistR * 1.08) * 0.5) * 1.05, -hipY * sk * 0.5]], 6, c.mail, { phi0: PI / 6 });
    rig.lathe(f.skirt, [[waistR * 1.02, 0.03], [hemR, -hipY * sk], [0.0001, -hipY * sk + 0.005]], 6, c.robe, { phi0: PI / 6 });
    const legR = waistR * 0.26;
    for (let i = 0; i < 2; i++) {
      rig.limb(f.knees[i], V(0, 0.02, 0), V(0, -hipY * 0.5 + R * 0.12, 0), legR * 0.95, legR * 0.8, c.hose, 4, true);
      rig.ball(f.knees[i], rig.sphere(4, 2), c.boot, R * 0.22, 0, -hipY * 0.5 + R * 0.08, R * 0.22, [1.05, 0.6, 1.5]);
      rig.limb(f.arms[i], V(0, 0.02, 0), V(0, -ua, 0), armR * 1.1, armR * 1.2, c.sleeve, 4, true);
      rig.limb(f.elbows[i], V(0, 0.02, 0), V(0, -fa, 0), armR * 1.05, armR * 1.3, c.sleeve, 4, true);
      rig.ball(f.hands[i], rig.sphere(4, 2), v.skin, hs, 0, -hs * 0.08, 0, [0.45, 0.6, 0.36]);
    }
  }

  // ---------- the knights' measurements and seat (as the castle siege's knights, so the same horses carry them) ----------
  const KH = 1.8, KHEADS = 2.9, KHIP = 0.3;
  const K_hipY = KH * KHIP, K_th = K_hipY * 0.5;
  const RIDE_LF = 0.78, RIDE_K = 0.6, RIDE_LO = 0.5, SEAT = 0.06;
  const hipAboveOrigin = K_th * Math.cos(RIDE_LF) + K_th * Math.cos(RIDE_LF - RIDE_K);
  const ride = { saddleTop: 1.35, hipY: 1.35 + SEAT, hipAboveOrigin, rootY: 1.35 + SEAT - hipAboveOrigin };

  function make(ctx, B, kit, rig, o) {
    o = o || {};
    const kind = KINDS[o.kind] ? o.kind : 'guard';
    const knight = kind === 'imrahil' || kind === 'swanKnight';
    const token = !!o.token && (kind === 'guard' || kind === 'soldier');
    const role = knight ? 'knight' : kind === 'pippin' ? 'pippin' : kind === 'soldier' ? (['sword', 'archer'].indexOf(o.role) >= 0 ? o.role : 'spear')
      : (o.weapon === 'sword' || o.role === 'sword' ? 'sword' : 'spear');
    const v = kind === 'pippin' ? { hair: 0x7a4e2c, beard: 'none', skin: 0xf4cba8 } : kind === 'imrahil' ? { hair: 0x2a221e, beard: 'none', skin: 0xf0c8a6 }
      : FACES[((o.v | 0) % FACES.length + FACES.length) % FACES.length];
    const H = KINDS[kind].H;
    let spec;
    if (kind === 'guard') spec = { skirt: 0.6, hem: 1.28, col: { robe: COL.black, top: COL.black, sleeve: COL.mail, pants: COL.hose, sandal: COL.boot, belt: COL.beltSilver } };
    else if (kind === 'soldier') spec = { skirt: 0.56, hem: 1.3, col: { robe: COL.tunic, top: COL.mail, sleeve: COL.tunic, pants: COL.hose, sandal: COL.boot, belt: COL.belt } };
    else if (kind === 'pippin') spec = { heads: 2.55, hip: 0.31, shoulder: 1.12, waist: 0.82, skirt: 0.6, hem: 1.22, bare: true, col: { robe: COL.black, top: COL.black, sleeve: COL.mail, pants: v.skin, sandal: v.skin, belt: COL.beltSilver } };
    else spec = { heads: KHEADS, hip: KHIP, shoulder: 1.14, waist: 0.72, skirt: 0.42, hem: 1.16, col: { robe: COL.blue, top: COL.blue, sleeve: COL.steel, pants: COL.steel, sandal: COL.steel, belt: null } };
    spec = Object.assign({ preset: 'man', height: H, mantle: false, hat: 'none', hair: 'none', beard: 'none', staff: 'none', seg: 0.45 }, spec);
    spec.col = Object.assign({ skin: v.skin, hair: v.hair, eye: 0x2b1d16 }, spec.col);

    let f;
    if (token) {
      // the token borrows the kit figure's pivots, pose and walk, but none of its pieces: those go on a rig that's thrown
      // away, and the token's own few facets go on this one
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
    const hemR = waistR * S.hem, sk = S.skirt, legR = waistR * 0.26;
    const rAt = (prof, y) => { for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; if (y <= y0 && y >= y1) return r0 + (r1 - r0) * (y0 - y) / Math.max(1e-6, y0 - y1); } return prof[prof.length - 1][0]; };
    const tprof = [[R * 0.32, tl + 0.02], [shHalf * 0.62, tl * 0.99], [shHalf * 0.92, tl * 0.9], [chestR, tl * 0.55], [waistR, 0.0], [waistR * 0.95, -0.04]];
    const torsoR = (y) => rAt(tprof, y);
    const robeR = (y) => rAt([[waistR * 1.08, -0.06], [hemR, -hipY * sk]], y);
    const c30 = Math.cos(PI / 6);
    const metal = new Set();
    const tagMetal = (n0) => { for (let i = n0; i < rig.pieces.length; i++) metal.add(rig.pieces[i]); };

    // the device on the flat panel of the (turned) torso, front (and back): u across, v up, scaled s, its foot y0 above the hips
    const chestDevice = (parts, s, y0, back, lift) => {
      const map = (u, vv) => { const y = y0 + vv * s; return [u * s, y, (back ? -1 : 1) * (torsoR(y) * c30 + lift)]; };
      paint(rig, f.torso, parts, map, () => [0, 0, back ? -1 : 1]);
    };

    if (token) {
      const c = kind === 'guard' ? { top: COL.black, robe: COL.black, sleeve: COL.mail, hose: COL.hose, boot: COL.boot }
        : { top: COL.mail, robe: COL.tunic, mail: COL.mail, sleeve: COL.tunic, hose: COL.hose, boot: COL.boot };
      tokenBody(rig, f, v, c, { R, tl, hipY, shHalf, waistR, hemR, armR, ua, fa, hs });
      if (kind === 'guard') {
        const tmap = (u, vv) => { const y = 0.16 + vv * 0.2; return [u * 0.2, y, rAt([[R * 0.4, tl + 0.02], [shHalf * 0.86, tl * 0.9], [waistR * 0.98, -0.03]], y) * c30 + 0.012]; };
        paint(rig, f.torso, treeDevice(0, COL.white, COL.silver), tmap, () => [0, 0, 1]);
      }
    } else if (kind === 'guard' || kind === 'pippin') {
      turnPanels(rig, f);
      // the mail: sleeves from the shoulder, a collar at the neck; the surcoat's device front and back
      for (const arm of f.arms) rig.limb(arm, V(0, armR * 0.3, 0), V(0, -ua * 0.98, 0), armR * 1.18, armR * 1.28, COL.mail, 5, true);
      for (const el of f.elbows) rig.ball(el, rig.sphere(4, 2), COL.mail, armR * 1.1, 0, 0, 0);
      rig.lathe(f.torso, [[R * 0.5, tl + 0.07], [shHalf * 0.7, tl * 0.97], [shHalf * 0.82, tl * 0.9]], 6, COL.mail, { phi0: PI / 6 });
      const s = kind === 'pippin' ? tl * 0.36 : tl * 0.34;
      chestDevice(treeDevice(2, COL.white, COL.silver), s, tl * (kind === 'pippin' ? 0.22 : 0.27), false, 0.011);
      chestDevice(treeDevice(kind === 'pippin' ? 0 : 1, COL.white, COL.silver), s, tl * (kind === 'pippin' ? 0.22 : 0.27), true, 0.011);
    } else if (kind === 'soldier') {
      turnPanels(rig, f);
      // the mail shirt to mid-thigh over the tunic with a darker lip at the hem, short mail sleeves
      const mHem = -hipY * 0.27;
      rig.lathe(f.skirt, [[waistR * 1.04, 0.05], [robeR(mHem) * 1.07 + 0.012, mHem], [robeR(mHem) * 0.99, mHem - 0.014]], 6, COL.mail, { phi0: PI / 6 });
      for (const arm of f.arms) rig.limb(arm, V(0, armR * 1.2, 0), V(0, -ua * 0.98, 0), armR * 1.2, armR * 1.32, COL.mail, 5, true);
      for (const el of f.elbows) rig.ball(el, rig.sphere(4, 2), COL.tunic, armR * 1.12, 0, 0, 0);
    }

    // ---------- heads ----------
    if (kind === 'guard') {
      hairUnder(rig, f.head, R, v.hair, token); beard(rig, f.head, R, v, token);
      highHelm(rig, f.head, R, { token, cheeks: true, wing: 1.2, wingC: COL.wing });
    } else if (kind === 'soldier') {
      hairUnder(rig, f.head, R, v.hair, token); beard(rig, f.head, R, v, token);
      roundHelm(rig, f.head, R, token);
    } else if (kind === 'pippin') {
      // curly brown hair: a mass behind and a ring of curls below the helm's rim, the ears and face clear
      const hair2 = new THREE.Color(v.hair).multiplyScalar(0.86).getHex();
      rig.ball(f.head, rig.sphere(6, 3), v.hair, R, 0, -R * 0.1, -R * 0.3, [1.1, 0.9, 0.96]);
      // a ring of round curls just under the helm's rim, from the temples round the back, two more lower behind
      for (const [a, y, r, c] of [[1.05, 0.1, 0.28, v.hair], [1.6, 0.0, 0.3, hair2], [2.25, -0.08, 0.31, v.hair], [PI, -0.12, 0.32, hair2], [2.0, -0.5, 0.27, hair2]]) {
        for (const sx of a === PI ? [1] : [1, -1]) rig.ball(f.head, rig.sphere(4, 3), c, R * r, sx * Math.sin(a) * R * 1.02, y * R, Math.cos(a) * R * 1.02, [1, 0.9, 1], [0.3, a, 0]);
      }
      highHelm(rig, f.head, R, { token: false, cheeks: false, wing: 1.0, wingC: COL.raven });
      // the big hobbit feet, bare, with brown hair on top (in place of the kit's small ones)
      for (let i = 0; i < 2; i++) {
        const foot = kitPiece(rig, f, f.knees[i], 1);
        if (foot) foot.arr = new Float32Array(0);
        rig.ball(f.knees[i], rig.sphere(6, 3), v.skin, R * 0.34, 0, -hipY * 0.5 + R * 0.1, R * 0.26, [0.95, 0.5, 1.6]);
        rig.ball(f.knees[i], rig.sphere(4, 2), v.hair, R * 0.26, 0, -hipY * 0.5 + R * 0.24, R * 0.3, [0.95, 0.42, 1.25], [0, PI / 4, 0]);
      }
      // black breeches over the thighs
    }

    // what the mail and the surcoat hide: the kit's upper arm under the mail sleeve, the thigh under a long skirt; a
    // cheaper shoulder
    if (!token && !knight) for (let i = 0; i < 2; i++) {
      const sh = kitPiece(rig, f, f.arms[i], 0), ua0 = kitPiece(rig, f, f.arms[i], 1);
      sh.arr = new Float32Array(0); ua0.arr = new Float32Array(0);
      rig.ball(f.arms[i], rig.sphere(5, 3), COL.mail, armR * (kind === 'soldier' ? 1.15 : 1.24), 0, 0, 0);
      if (sk >= 0.6) kitPiece(rig, f, f.legs[i], 0).arr = new Float32Array(0);
    }
    // the head under a helm: its crown is hidden, so drop those facets
    if (!token) {
      const pc = kitPiece(rig, f, f.head, 0), hy = f.chinY + R * 0.92 + R * 0.4, a = pc.arr, keep = [];
      for (let i = 0; i < a.length; i += 9) if (!(a[i + 1] > hy && a[i + 4] > hy && a[i + 7] > hy)) for (let k = 0; k < 9; k++) keep.push(a[i + k]);
      pc.arr = new Float32Array(keep);
    }

    // ---------- the knights: bright plate, the jupon with the swan-ship, helm, sword, lance ----------
    let visorless = null, lance = null, front = null, pennon = null, kSword = null, scab = null, cloak = null;
    if (knight) {
      turnPanels(rig, f);
      for (const nd of [].concat(f.arms, f.elbows, f.hands, f.legs, f.knees)) {
        for (let i = f.range[0]; i < f.range[1]; i++) { const pc = rig.pieces[i]; if (pc.nd === nd) { pc.color.setHex(COL.steel); metal.add(pc); } }
      }
      // fatten the thighs and shins into plate, drop the shoulder balls (pauldrons cover them) and the mitten hands
      for (let i = 0; i < 2; i++) {
        const lx = i === 0 ? waistR * 0.45 : -waistR * 0.45, ax = i === 0 ? shHalf * 0.86 : -shHalf * 0.86;
        for (const pc of [kitPiece(rig, f, f.legs[i], 0), kitPiece(rig, f, f.knees[i], 0)]) { const a = pc.arr; for (let j = 0; j < a.length; j += 3) { a[j] = lx + (a[j] - lx) * 1.38; a[j + 2] *= 1.38; } }
        kitPiece(rig, f, f.arms[i], 0).arr = new Float32Array(0);
        for (const pc of [kitPiece(rig, f, f.arms[i], 1), kitPiece(rig, f, f.elbows[i], 0)]) { const a = pc.arr; for (let j = 0; j < a.length; j += 3) { a[j] = ax + (a[j] - ax) * 1.1; a[j + 2] *= 1.1; } }
        kitPiece(rig, f, f.hands[i], 0).arr = new Float32Array(0);
        kitPiece(rig, f, f.hands[i], 1).arr = new Float32Array(0);
      }
      let n0 = rig.pieces.length;
      for (let i = 0; i < 2; i++) {
        const sx = i === 0 ? 1 : -1;
        rig.ball(f.arms[i], kit.ball(5, 3), COL.steel, armR * 1.8, sx * armR * 0.2, armR * 0.2, 0, [1.05, 0.78, 1.1]);
        rig.box(f.hands[i], COL.steel, R * 0.42, R * 0.52, R * 0.3, 0, -R * 0.06, 0, [0, 0, sx * 0.08]);
        rig.ball(f.elbows[i], kit.ball(4, 2), COL.steel, armR * 1.4, sx * armR * 0.2, 0, -armR * 0.2, [1, 1.1, 1]);
        rig.ball(f.knees[i], kit.ball(4, 2), COL.steel, legR * 1.75, 0, 0.0, legR * 0.45, [1, 1.1, 0.85]);
      }
      // the helm: rounded and tall, a band, close cheek-guards, a neck guard
      const band = kind === 'imrahil' ? COL.gold : COL.steelShade;
      rig.lathe(f.head, [[0.0001, R * 1.86], [R * 0.64, R * 1.66], [R * 1.0, R * 1.22], [R * 1.14, R * 0.62], [R * 1.15, R * 0.24]], 7, COL.steel, { phi0: PI / 7 });
      rig.lathe(f.head, [[R * 1.13, R * 0.3], [R * 1.3, -R * 0.5]], 4, COL.steel, { phi0: PI * 0.62, phiLen: PI * 0.76 });
      for (const sx of [1, -1]) rig.box(f.head, COL.steel, R * 0.14, R * 0.95, R * 0.62, sx * R * 1.02, -R * 0.14, R * 0.1, [0.12, 0, -sx * 0.1]);
      tagMetal(n0);
      rig.lathe(f.head, [[R * 1.18, R * 0.46], [R * 1.19, R * 0.24]], 7, band, { phi0: PI / 7 });
      if (kind === 'swanKnight') {
        // a crest-ridge over the crown, front to back
        n0 = rig.pieces.length;
        prism(rig, f.head, [[-0.74, 1.3], [-0.46, 1.92], [-0.05, 2.22], [0.5, 2.18], [0.92, 1.82], [1.04, 1.2], [0.6, 1.5], [0, 1.7], [-0.45, 1.5]].map(([a, b]) => [a * R, b * R]), 0.03,
          basis([0, 0, -1], [0, 1, 0], [1, 0, 0], [0, 0, 0]), COL.steel);
        tagMetal(n0);
      } else {
        // the plume: white and blue feathers set in a socket on the crown, sweeping up and back
        rig.limb(f.head, V(0, R * 1.78, -R * 0.08), V(0, R * 2.06, -R * 0.18), R * 0.12, R * 0.1, COL.gold, 4);
        rig.lock(f.head, V(0, R * 1.98, -R * 0.12), V(0, R * 3.05, -R * 1.0), R * 0.4, COL.white, -R * 0.55, 0.5, 5);
        rig.lock(f.head, V(R * 0.14, R * 1.95, -R * 0.2), V(R * 0.5, R * 2.55, -R * 1.45), R * 0.3, COL.blue, -R * 0.4, 0.5, 4);
        rig.lock(f.head, V(-R * 0.14, R * 1.95, -R * 0.2), V(-R * 0.5, R * 2.55, -R * 1.45), R * 0.3, COL.blue, -R * 0.4, 0.5, 4);
      }
      hairUnder(rig, f.head, R, v.hair, false);
      // the mail at the neck, under the helm's edge and out over the shoulders
      rig.lathe(f.head, [[R * 0.98, -R * 0.42], [R * 1.06, -R * 0.76], [R * 1.16, -R * 0.96]], 6, COL.mail, { phi0: PI / 6 });
      // the swan-ship, front and back; the belt
      chestDevice(swanDevice(COL.swan), tl * 0.36, tl * 0.2, false, 0.009);
      chestDevice(swanDevice(COL.swan), tl * 0.36, tl * 0.2, true, 0.009);
      rig.lathe(f.hips, [[waistR * 1.15, -0.035], [waistR * 1.15, -0.095]], 6, kind === 'imrahil' ? COL.gold : COL.beltSilver, { phi0: PI / 6 });
      // a prince's cloak, blue, from the shoulders down the back
      if (kind === 'imrahil') {
        cloak = rig.node(f.torso, 0, tl, 0);
        f.root.updateMatrixWorld(true);
        const out = (r, y) => Math.max(r, torsoR(y + tl) + 0.03);
        rig.lathe(cloak, [[shHalf * 0.7, 0.03], [out(shHalf * 1.05, -tl * 0.12), -tl * 0.12], [out(chestR * 1.12, -tl * 0.5), -tl * 0.5], [waistR * 1.5, -tl - hipY * 0.25], [waistR * 1.62, -tl - hipY * 0.42]],
          6, COL.blueDk, { phi0: PI * 0.42, phiLen: PI * 1.16 });
      }
      // the sword at the left hip in its scabbard (it swings back when he's mounted); in the right hand for a stroke
      scab = rig.node(f.hips, waistR * 1.22, -0.06, 0.04);
      scab.rotation.set(0.45, 0, 0.12);
      f.root.updateMatrixWorld(true);
      rig.limb(scab, V(0, 0, 0), V(0, -0.47, 0), 0.042, 0.03, 0x3a2a20, 4, false, 0.6);
      kSword = rig.node(scab, 0, 0.075, 0);
      kSword.rotation.set(PI, 0, 0);
      f.root.updateMatrixWorld(true);
      n0 = rig.pieces.length;
      rig.geo(kSword, rig.limbGeo(V(0, 0.08, 0), V(0, 0.68, 0), 0.05, 0.01, 4, false, 0.42), COL.steel);
      rig.box(kSword, COL.steelShade, 0.2, 0.032, 0.04, 0, 0.065, 0);
      tagMetal(n0);
      rig.limb(kSword, V(0, -0.06, 0), V(0, 0.055, 0), 0.021, 0.023, COL.grip, 4, true);
      rig.ball(kSword, kit.ball(4, 2), kind === 'imrahil' ? COL.gold : COL.hilt, 0.036, 0, -0.085, 0);
      // the lance: ash, a steel head and vamplate, a swallow-tailed pennon, blue over silver
      lance = rig.node(f.hands[1], 0.015, -0.01, 0.025);
      front = rig.node(lance, 0, 0.42, 0);
      pennon = rig.node(front, 0, 1.43, 0);
      f.root.updateMatrixWorld(true);
      rig.limb(lance, V(0, -0.75, 0), V(0, 0.42, 0), 0.034, 0.032, COL.wood, 4);
      n0 = rig.pieces.length;
      rig.limb(lance, V(0, 0.07, 0), V(0, 0.22, 0), 0.085, 0.034, COL.steel, 4);
      tagMetal(n0);
      rig.limb(front, V(0, -0.01, 0), V(0, 1.68, 0), 0.032, 0.022, COL.wood, 4, true);
      n0 = rig.pieces.length;
      rig.limb(front, V(0, 1.66, 0), V(0, 1.9, 0), 0.036, 0.004, COL.steel, 4, true);
      tagMetal(n0);
      const T = [[0, 0.13], [0, 0.005], [0.36, -0.005], [0.58, 0.07]], Bt = [[0, 0.005], [0, -0.12], [0.58, -0.09], [0.36, -0.005]];
      const flag = (pts) => {
        const p3 = pts.map(([z, y]) => [0, y, z + 0.03]), pos = [];
        for (const pp of [p3, p3.slice().reverse()]) for (let k = 1; k < pp.length - 1; k++) pos.push(...pp[0], ...pp[k], ...pp[k + 1]);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        return g;
      };
      rig.geo(pennon, flag(T), COL.blue);
      rig.geo(pennon, flag(Bt), COL.swan);
      // a stand-in horse for checking the ride poses on the sheet (&horse=1), never in the scene
      if (Q.get('horse') === '1') {
        const top = hipAboveOrigin - SEAT, hb = rig.node(f.root, 0, 0, 0), y0 = top - 1.35;
        rig.ball(hb, kit.ball(8, 6), 0xc9c4bc, 1, 0, y0 + 1.05, 0.0, [0.3, 0.34, 0.85]);
        rig.limb(hb, V(0, y0 + 1.2, 0.6), V(0, y0 + 1.75, 0.95), 0.16, 0.12, 0xc9c4bc, 6);
        rig.ball(hb, kit.ball(6, 4), 0xc9c4bc, 1, 0, y0 + 1.78, 1.12, [0.13, 0.15, 0.3], [0.5, 0, 0]);
        for (const [x, z] of [[0.15, 0.55], [-0.15, 0.55], [0.15, -0.55], [-0.15, -0.55]]) rig.limb(hb, V(x, y0 + 0.95, z), V(x, y0, z), 0.07, 0.05, 0xb9b4ac, 5);
        rig.box(hb, COL.blue, 0.66, 0.05, 0.62, 0, top - 0.04, 0);
        rig.box(hb, 0x5a3a24, 0.4, 0.05, 0.45, 0, top - 0.01, 0);
        rig.box(hb, 0x5a3a24, 0.4, 0.2, 0.06, 0, top + 0.08, -0.24);
      }
    }

    // ---------- the shield, the weapons ----------
    let shN = null, shM = null, spr = null, blade = null, B0 = null;
    const scale = 1;
    if (role === 'spear' || role === 'sword') {
      // held by the centre grip in the left fist, the face along the forearm, a hand's breadth in front of the knuckles
      shN = rig.node(f.hands[0], 0, 0, 0);
      shM = basis([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, -(hs * 0.45 + SHIELD.T + 0.05), -0.04]);
      scutum(rig, shN, shM, token, scale);
      if (role === 'spear') spr = spear(rig, f, token);
      else blade = sword(rig, f, hs, 'arming', token);
    } else if (role === 'archer') {
      B0 = bow(rig, f, hs, token);
      // the quiver at the right hip; the shield slung on the back, its strap over the right shoulder
      const x = -waistR * 0.95, z = -waistR * 0.5;
      rig.limb(f.torso, V(x, 0.1, z), V(x - 0.03, -0.3, z - 0.03), 0.058, 0.05, COL.quiver, token ? 4 : 5, !!token);
      if (!token) rig.box(f.torso, COL.fletch, 0.075, 0.1, 0.07, x + 0.003, 0.16, z + 0.002, [0, 0.5, 0.08]);
      shN = rig.node(f.torso, 0, 0, 0);
      shM = basis([-1, 0, 0], [0, 1, 0], [0, 0, -1], [0, tl - 0.42, -(chestR * c30 + 0.07)], [-0.08, 0, 0.1]);
      scutum(rig, shN, shM, token, scale);
      if (!token) {
        const path = [[-0.5, 0.97], [0.0, 0.56], [0.55, 0.16], [0.85, -0.02]], pts = path.map(([fx, fy]) => {
          const y = tl * fy, r = torsoR(y) + 0.03, a = Math.atan2(fx, Math.sqrt(Math.max(0, 1 - fx * fx)));
          return V(Math.sin(a) * r, y, Math.cos(a) * r);
        });
        pts[0].set(-torsoR(tl * 0.95) * 0.64, tl + 0.012, 0.0);
        for (let i = 0; i < pts.length - 1; i++) rig.limb(f.torso, pts[i], pts[i + 1], 0.022, 0.022, COL.strap, 3, true);
      }
    } else if (role === 'pippin') {
      blade = sword(rig, f, hs, 'short', false);
    }
    f.range[1] = rig.pieces.length;

    // ---------- the shine on the knights' steel: the sky on the top facets, the ground's shade underneath ----------
    if (knight) f.afterBake = () => {
      const geo = rig.mesh.geometry, col = geo.attributes.color, nrm = geo.attributes.normal;
      const c = new THREE.Color(), hi = new THREE.Color(COL.hi).convertSRGBToLinear(), sh = new THREE.Color(0x9aa4ae).convertSRGBToLinear();
      const dk = new THREE.Color(0x7d8894).convertSRGBToLinear(), gr = new THREE.Color(0x7a838c).convertSRGBToLinear();
      let off = 0;
      for (let i = 0; i < rig.pieces.length; i++) {
        const pc = rig.pieces[i], n = pc.arr.length / 3;
        if (metal.has(pc)) for (let q = off; q < off + n; q++) {
          const ny = nrm.getY(q), nz = nrm.getZ(q), nx = nrm.getX(q);
          c.setRGB(col.getX(q), col.getY(q), col.getZ(q));
          if (ny > 0.62) c.lerp(hi, 0.45);
          else if (ny > 0.28) c.multiplyScalar(0.97);
          else if (ny > -0.22) { const k = 0.62 * nz - 0.42 * nx; if (k > 0.55) c.multiplyScalar(0.9); else if (k > -0.1) c.lerp(sh, 0.85); else c.lerp(dk, 0.85); }
          else c.lerp(gr, 0.9);
          col.setXYZ(q, c.r, c.g, c.b);
        }
        off += n;
      }
      col.needsUpdate = true;
    };

    // ---------- the pose, with the props following the arms ----------
    const pose0 = f.pose, Pf = window.FigureKit.P;
    const tv = V(), Z = V(0, 0, 1), dir = V(), up = V(), pe = V(), ph = V(), pf = V(), pr = V(), gR = V();
    const ex = V(), ey = V(), ez = V(), wv = V();
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qh = new THREE.Quaternion(), m4 = new THREE.Matrix4();
    const TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0)), LEVEL = new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2 + 0.08, 0, 0));
    const UP = V(0, 1, 0), D_UP = V(0, 1, 0.08).normalize(), D_COUCH = V(0.17, -0.04, 1).normalize();
    const swordHand = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0, -0.55, 0.84).normalize());
    const SWORD_HIP = { p: V(0, 0.075, 0), r: new THREE.Euler(PI, 0, 0) };
    // where things come to rest when he lies on his back (in the root's frame: x across, y along him from the heels, z up
    // from his chest): the weapon on the ground at his right side, the shield on his chest
    const lieLift = role === 'archer' ? chestR * c30 + 0.07 + 0.06 : knight ? 0.3 : kind === 'pippin' ? 0.25 : 0.34;
    const DM = new THREE.Matrix4(), m5 = new THREE.Matrix4(), dp = V(), dq = new THREE.Quaternion(), ds = V();
    const shieldRest = shM && role !== 'archer' ? new THREE.Matrix4().makeTranslation(0, hipY + tl * 0.3, chestR * c30 + 0.05 + SHIELD.T).multiply(shM.clone().invert()) : null;
    const DROP = spr ? { x: -0.48, y: 0.75, dx: -0.06, dy: 1, r: 0.026, flat: 'z' } : lance ? { x: -0.5, y: 0.6, dx: -0.08, dy: 1, r: 0.03, flat: 'z' }
      : { x: -0.44 * H / 1.8, y: 0.5 * H / 1.8, dx: -0.32, dy: 1, r: 0.034, flat: 'x' };
    const tipped = () => smooth((Math.min(1.1, Math.max(0, -f.root.rotation.x / (PI / 2))) - 0.45) / 0.5);
    function dropTo(node, M, k) {
      f.root.updateMatrixWorld(true);
      m5.copy(node.parent.matrixWorld).invert().multiply(f.root.matrixWorld).multiply(M).decompose(dp, dq, ds);
      node.position.lerp(dp, k); node.quaternion.slerp(dq, k);
    }
    function dropWeapon(node) {
      const k = tipped();
      if (k <= 0) return;
      const e = Math.min(1.1, Math.max(0, -f.root.rotation.x / (PI / 2))), lift = lieLift * smooth((e - 0.6) / 0.4);
      wv.set(DROP.dx, DROP.dy, 0).normalize();
      if (DROP.flat === 'x') { ex.set(0, 0, 1); ez.crossVectors(ex, wv); } else { ez.set(0, 0, 1); ex.crossVectors(wv, ez); }
      DM.makeBasis(ex, wv, ez).setPosition(DROP.x, DROP.y, -lift + DROP.r);
      dropTo(node, DM, k);
    }
    const G = { lance: 'whole', sword: 'hip' };
    f.gear = (g) => { Object.assign(G, g || {}); return G; };
    f.wind = 0.4;

    f.pose = (p) => {
      pose0(p);
      if (p.pitch !== undefined) { f.root.rotation.x = p.pitch; f.root.position.y = p.lift || 0; }
      // a short tunic or surcoat lifts at the front as the thighs come up (a stance, a lunge)
      const a = (p.lf0 + p.lf1) / 2;
      if (!knight) f.skirt.rotation.x = -(0.1 * a + 0.55 * Math.max(0, a - 0.25));
      if (blade || spr) f.skirt.rotation.y = p.twist * 0.6;
      if (shN && role !== 'archer') {
        shN.position.set(0, 0, 0); shN.quaternion.set(0, 0, 0, 1);
        const k = tipped();
        if (k > 0) dropTo(shN, shieldRest, k);
      }
      if (spr) {
        // upright with the body while the arm is low or right up; levelled forward, the point a touch down, while the
        // upper arm is raised about level (the thrust)
        f.root.updateMatrixWorld(true);
        f.arms[1].getWorldPosition(pe); f.elbows[1].getWorldPosition(ph);
        f.root.getWorldQuaternion(qa); up.set(0, 1, 0).applyQuaternion(qa);
        const fy = ez.subVectors(ph, pe).normalize().dot(up), w = smooth((fy + 0.62) / 0.3) * (1 - smooth((fy - 0.72) / 0.15));
        if (w > 0) qa.slerp(qb.copy(qa).multiply(LEVEL), w);
        f.hands[1].getWorldQuaternion(qh);
        spr.position.set(0, -0.02, 0);
        spr.quaternion.copy(qh.invert().multiply(qa));
        dropWeapon(spr);
      }
      if (blade) {
        // the wrist cocked up as the elbow bends (raised, ready), straightening along the cut as the arm extends
        blade.position.set(0, -hs * 0.1, 0);
        blade.rotation.set(PI / 2 + Math.max(0.3, Math.min(1.4, 1.4 - 0.65 * p.e1)), 0, 0);
        dropWeapon(blade);
      }
      if (B0) {
        // the castle siege's bow: square to the forearm when the arm is raised to shoot, upright while it hangs; the
        // string follows the right hand behind the bow, the limbs bend with the draw, the arrow shows while it's held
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
        B0.node.position.set(0, -hs * 0.1, 0);
        B0.node.quaternion.copy(qh.invert().multiply(qa));
        B0.node.updateMatrixWorld(true);
        f.hands[1].localToWorld(tv.set(0, -hs * 0.35, 0));
        B0.node.worldToLocal(tv);
        const back = -tv.z, lat = Math.hypot(tv.x, tv.y);
        const k = smooth((back - 0.07) / 0.07) * smooth((0.09 + 0.15 * back - lat) / 0.05) * (1 - smooth((back - 0.85) / 0.1));
        B0.nock.position.set(tv.x * k, tv.y * k, lerp(-BRACE, Math.max(-0.76, tv.z), k));
        const draw = Math.max(0, -B0.nock.position.z - BRACE);
        B0.top.rotation.x = -0.5 * draw; B0.bot.rotation.x = 0.5 * draw;
        B0.arrow.scale.setScalar(k > 0.8 && tipped() <= 0 ? 1 : 1e-4);
        dir.copy(B0.nock.position).negate().normalize();
        B0.arrow.quaternion.setFromUnitVectors(Z, dir);
        dropWeapon(B0.node);
      }
      if (knight) {
        const lanceMode = p.lance || G.lance, swordMode = p.sword || G.sword;
        // seated: the shins hug the horse, the surcoat spreads, the scabbard swings back along the flank
        const seat = smooth((Math.min(p.lf0, p.lf1) - 0.45) / 0.25);
        for (let i = 0; i < 2; i++) f.knees[i].rotation.z = (i === 0 ? -1 : 1) * 0.42 * seat;
        f.skirt.rotation.x -= 0.22 * seat;
        f.skirt.scale.set(1 + 0.18 * seat, 1 - 0.14 * seat, 1 + 0.08 * seat);
        scab.rotation.set(0.45 + 0.5 * seat, 0, 0.12 + 0.42 * seat);
        // the cloak falls back over the horse's rump when he's mounted, and hangs straight as he leans
        if (cloak) { cloak.rotation.x = 0.34 * seat + 0.8 * Math.max(0, p.lean) + 0.03 * Math.sin(performance.now() / 700 + f.seed); cloak.scale.set(1 + 0.1 * seat, 1 - 0.12 * seat, 1 + 0.2 * seat); }
        const inHand = swordMode === 'hand';
        if (inHand && kSword.parent !== f.hands[1]) { f.hands[1].add(kSword); kSword.position.set(0, -0.025, 0.015); kSword.quaternion.copy(swordHand); }
        if (!inHand && kSword.parent !== scab) { scab.add(kSword); kSword.position.copy(SWORD_HIP.p); kSword.rotation.copy(SWORD_HIP.r); }
        if (inHand) { kSword.position.set(0, -0.025, 0.015); kSword.quaternion.copy(swordHand); dropWeapon(kSword); }
        const show = lanceMode !== 'none' && !inHand;
        lance.scale.setScalar(show ? 1 : 1e-4);
        front.scale.setScalar(lanceMode === 'whole' ? 1 : 1e-4);
        if (show) {
          const c = smooth((p.e1 - p.af1 - 0.85) / 0.45);
          dir.copy(D_UP).lerp(D_COUCH, c).normalize();
          f.root.getWorldQuaternion(qa);
          qb.setFromUnitVectors(UP, dir);
          qa.multiply(qb);
          f.hands[1].getWorldQuaternion(qh);
          lance.position.set(0.015, -0.01, 0.025);
          lance.quaternion.copy(qh.invert().multiply(qa));
          dropWeapon(lance);
          // the pennon streams downwind of the shaft, fluttering
          const t = performance.now() / 1000;
          f.root.getWorldQuaternion(qa);
          wv.set(0.18 * Math.sin(t * 1.3 + f.seed), -0.3 - 0.4 * (1 - f.wind), -1).applyQuaternion(qa);
          lance.getWorldQuaternion(qh);
          wv.applyQuaternion(qh.invert());
          pennon.rotation.set(0, Math.atan2(wv.x, wv.z) + (0.12 + 0.2 * f.wind) * Math.sin(t * 6.5 + f.seed * 3), 0);
        }
      }
    };

    // ---------- the still pose, the walk ----------
    const POS = POSES[role];
    f.base = Object.assign({}, POS.stand);
    if (knight) f.stride = hipY * 1.42;
    f.gait = (ph, amt, base) => {
      const bb = Object.assign({}, f.base, base || {}), D = Pf();
      // a fighting stance's feet give way to the walk's as he gets going, so the feet stay planted
      for (const k of ['lf0', 'lf1', 'k0', 'k1', 'lo0', 'lo1']) if (bb[k] !== undefined) bb[k] = lerp(bb[k], D[k], Math.min(1, amt * 1.5));
      if (knight) { if (G.lance === 'none' || G.sword === 'hand') bb.noStaff = true; else { f.staff = lance; } }
      const p = B.walkPose(f, ph, amt, bb), b = Pf(bb);
      const keep = (k, m) => { p[k] = b[k] + (p[k] - b[k]) * m; };
      if (role === 'spear' || role === 'sword') {
        // the shield arm keeps its carry (the shield swaying a little), the weapon arm its hold
        keep('af0', 0.25); keep('e0', 0.3); keep('ao0', 0.5);
        if (role === 'spear') { keep('af1', 0.55); p.e1 = b.e1; } else { keep('af1', b.af1 > 0.45 ? 0.2 : 0.5); keep('e1', 0.5); }
        // the march: upright, the chin up, a firmer step
        p.lean -= 0.02 * amt; p.hx -= 0.03 * amt;
      } else if (role === 'archer') { keep('af0', 0.35); p.e0 = b.e0 + 0.05 * Math.sin(ph); }
      else if (role === 'pippin') { keep('af1', 0.5); keep('e1', 0.6); }
      else if (knight) {
        p.af0 = b.af0 * (1 - amt) + 0.05 * amt + (p.af0 - b.af0) * 0.85;
        p.e0 = p.e0 - (b.e0 - 0.3) * amt; p.ao0 = p.ao0 - (b.ao0 - 0.16) * amt; p.at0 = b.at0 * (1 - amt);
        p.roll += 0.03 * amt * Math.cos(ph); p.lo0 += 0.02 * amt; p.lo1 += 0.02 * amt; p.lean += 0.015 * amt;
      }
      return p;
    };
    if (knight) f.staff = lance;
    f.kind = kind; f.role = role; f.token = token; f.lieLift = lieLift;
    f.spear = spr; f.sword = blade || kSword; f.shield = shN; f.bow = B0; f.lance = lance;
    f.anim = {};
    const AN = ANIM[role];
    for (const k in AN) f.anim[k] = (u, seed) => AN[k](u, seed === undefined ? f.seed : seed, f.base, f);
    // rest, so the bake binds at rest; the sheet and the scene pose it after
    rest(f);
    if (knight) for (let i = 0; i < 2; i++) f.knees[i].rotation.z = 0;
    return f;
  }

  // ---------- poses ----------
  const O = (...a) => Object.assign({}, ...a);
  // the shield carried on the left arm, its face along the forearm (af0 + e0 near 1.5 keeps it upright)
  const CARRY = { af0: 0.14, e0: 1.36, at0: 0.12, ao0: 0.2 };
  const STANCE = { lf0: 0.3, k0: 0.24, lf1: -0.22, k1: 0.12, lo0: 0.08, lo1: 0.08 };
  const LIE = { af0: 0.06, e0: 0.15, ao0: 0.32, at0: 0, af1: 0.06, e1: 0.15, ao1: 0.32, at1: 0, hx: 0.1, hy: 0, lean: 0, twist: 0, roll: 0,
    lf0: -0.04, lf1: -0.04, k0: 0, k1: 0, lo0: 0.08, lo1: 0.08 };
  // the salute (the tap moment, ours), with a small bow of the head: the archer's right fist to his heart; the spearman
  // presents his spear upright before his right shoulder; a sword raised hilt to the chin, the blade upright before the
  // face; a knight's left fist to his heart, the lance kept upright in his right hand
  const SALUTE = { af1: 0.5, e1: 2.25, at1: 0.85, ao1: 0.08, hx: 0.3, lean: 0.04 };
  const SALUTE_SPEAR = { af1: 0.78, e1: 1.3, at1: 0.05, ao1: 0.16, hx: 0.28, lean: 0.03 };
  const SALUTE_SWORD = { af1: 0.62, e1: 1.38, at1: 0.1, ao1: 0.24, hx: 0.12, lean: 0.02 };
  const SALUTE_L = { af0: 0.5, e0: 2.25, at0: 0.85, ao0: 0.08, hx: 0.3, lean: 0.04 };
  const SPEAR = {
    stand: O(CARRY, { af1: 0.4, e1: 1.0, ao1: 0.05, hx: 0.04 }),
    march: O(CARRY, { af1: 0.4, e1: 1.0, ao1: 0.05 }),
    // in guard: side-on behind the shield, the spear levelled over it at shoulder height
    ready: O(STANCE, { twist: -0.3, lean: 0.08, af0: 0.42, e0: 1.12, at0: 0.42, ao0: 0.16, af1: 1.15, e1: 1.3, ao1: 0.58, at1: 0, hx: -0.06, hy: 0.24 }),
    drawBack: O(STANCE, { twist: -0.42, lean: 0.02, af0: 0.42, e0: 1.12, at0: 0.42, ao0: 0.16, af1: 1.05, e1: 1.7, ao1: 0.78, at1: 0, hx: -0.04, hy: 0.36 }),
    thrust: O(STANCE, { lf0: 0.48, k0: 0.45, lf1: -0.36, twist: 0.05, lean: 0.24, af0: 0.42, e0: 1.12, at0: 0.42, ao0: 0.16, af1: 1.45, e1: 0.2, ao1: 0.18, at1: 0, hx: -0.12, hy: 0.06 }),
    // the shield up to the chin, the head tucked behind it, the spear drawn back
    block: O(STANCE, { lf0: 0.42, k0: 0.48, lf1: -0.1, k1: 0.38, twist: -0.3, lean: 0.12, af0: 0.85, e0: 0.72, at0: 0.62, ao0: 0.22, af1: 0.4, e1: 1.0, ao1: 0.1, hx: 0.22, hy: 0.18 }),
    cheer: O(CARRY, { af1: 2.75, e1: 0.2, ao1: 0.3, af0: 0.62, e0: 1.0, hx: -0.3, lean: -0.05 }),
    salute: O(CARRY, SALUTE_SPEAR),
    lie: O(LIE, { pitch: -PI / 2, lift: 0.34 }),
  };
  const SWORD = {
    stand: O(CARRY, { af1: 0.3, e1: 1.1, ao1: 0.12, at1: 0.05, hx: 0.04 }),
    march: O(CARRY, { af1: 0.3, e1: 1.1, ao1: 0.12, at1: 0.05 }),
    ready: O(STANCE, { twist: -0.25, lean: 0.08, af0: 0.4, e0: 1.14, at0: 0.5, ao0: 0.14, af1: 0.55, e1: 1.15, ao1: 0.35, at1: -0.15, hx: -0.04, hy: 0.15 }),
    raise: O(STANCE, { twist: -0.45, lean: -0.02, af0: 0.4, e0: 1.14, at0: 0.5, ao0: 0.14, af1: 2.4, e1: 0.9, ao1: 0.3, at1: 0.2, hx: -0.1, hy: 0.25 }),
    cut: O(STANCE, { lf0: 0.42, k0: 0.4, twist: 0.2, lean: 0.25, af0: 0.4, e0: 1.14, at0: 0.5, ao0: 0.14, af1: 1.3, e1: 0.15, ao1: 0.05, at1: 0.2, hx: 0.05, hy: -0.1 }),
    block: O(STANCE, { lf0: 0.42, k0: 0.48, lf1: -0.1, k1: 0.38, twist: -0.3, lean: 0.12, af0: 0.85, e0: 0.72, at0: 0.62, ao0: 0.22, af1: 0.1, e1: 0.6, ao1: 0.3, hx: 0.22, hy: 0.18 }),
    cheer: O(CARRY, { af1: 2.7, e1: 0.25, ao1: 0.35, af0: 0.62, e0: 1.0, hx: -0.3, lean: -0.05 }),
    salute: O(CARRY, SALUTE_SWORD),
    lie: O(LIE, { pitch: -PI / 2, lift: 0.34 }),
  };
  const ARCHER = {
    stand: { af0: 0.55, e0: 1.5, ao0: 0.26, at0: -0.2, af1: 0.08, ao1: 0.14, e1: 0.3, hx: 0.04 },
    march: { af0: 0.55, e0: 1.5, ao0: 0.26, at0: -0.2, af1: 0.08, ao1: 0.14, e1: 0.3 },
    nock: { twist: -0.7, lean: 0, hy: 0.28, hx: 0.3, af0: 1.37, at0: 0.04, ao0: -0.18, e0: 0, af1: -0.12, at1: 1.14, ao1: 1.43, e1: 1.73, lf0: 0.1, lf1: -0.06 },
    drawHigh: { twist: -1.25, lean: -0.15, hy: 1.06, af0: 2.11, at0: 0.11, ao0: 0.18, e0: 0, af1: 0.01, at1: 0.8, ao1: 1.9, e1: 1.94, hx: 0.1, lf0: 0.2, lf1: -0.16, k0: 0.08, lo0: 0.1, lo1: 0.1 },
    looseHigh: { twist: -1.25, lean: -0.15, hy: 1.06, af0: 2.11, at0: 0.11, ao0: 0.18, e0: 0, af1: -0.2, at1: 0.2, ao1: 2.05, e1: 1.0, hx: 0.1, lf0: 0.2, lf1: -0.16, k0: 0.08, lo0: 0.1, lo1: 0.1 },
    drawLevel: { twist: -1.05, lean: -0.06, hy: 0.89, af0: 1.62, at0: 0, ao0: 0.09, e0: 0, af1: 0.12, at1: 0.57, ao1: 1.79, e1: 2.1, hx: 0.1, lf0: 0.2, lf1: -0.16, k0: 0.08, lo0: 0.1, lo1: 0.1 },
    looseLevel: { twist: -1.05, lean: -0.06, hy: 0.89, af0: 1.62, at0: 0, ao0: 0.09, e0: 0, af1: -0.15, at1: 0.0, ao1: 2.0, e1: 1.1, hx: 0.1, lf0: 0.2, lf1: -0.16, k0: 0.08, lo0: 0.1, lo1: 0.1 },
    cheer: { af0: 2.8, e0: 0.2, ao0: 0.3, af1: 2.5, e1: 0.5, ao1: 0.4, hx: -0.3, lean: -0.06 },
    salute: O({ af0: 0.55, e0: 1.5, ao0: 0.26, at0: -0.2 }, SALUTE),
    lie: O(LIE, { af0: 0.3, e0: 0.4, ao0: 0.5, pitch: -PI / 2, lift: 0.4 }),
  };
  const PIPPIN = {
    stand: { af0: 0.06, e0: 0.32, ao0: 0.16, af1: 0.22, e1: 0.55, ao1: 0.16, at1: 0.05, hx: -0.02 },
    march: { af0: 0.06, e0: 0.32, ao0: 0.16, af1: 0.22, e1: 0.55, ao1: 0.16, at1: 0.05 },
    ready: O(STANCE, { twist: -0.2, lean: 0.1, af0: 0.5, e0: 0.9, ao0: 0.35, at0: 0.2, af1: 0.6, e1: 1.1, ao1: 0.35, at1: -0.15, hx: -0.06, hy: 0.1 }),
    cutBack: O(STANCE, { twist: -0.6, lean: 0.0, af0: 0.5, e0: 0.9, ao0: 0.35, at0: 0.2, af1: 2.25, e1: 1.0, ao1: 0.55, at1: 0, hx: -0.1, hy: 0.35 }),
    cut: O(STANCE, { lf0: 0.42, k0: 0.4, twist: 0.35, lean: 0.25, af0: 0.4, e0: 0.7, ao0: 0.45, at0: 0.2, af1: 1.2, e1: 0.25, ao1: 0.0, at1: 0.3, hx: 0.05, hy: -0.2 }),
    block: O(STANCE, { twist: -0.15, lean: -0.03, af0: 0.5, e0: 0.9, ao0: 0.35, at0: 0.2, af1: 1.3, e1: 1.2, ao1: 0.55, at1: -0.1, hx: -0.1, hy: 0.1 }),
    cheer: { af1: 2.7, e1: 0.25, ao1: 0.35, af0: 2.4, e0: 0.4, ao0: 0.4, hx: -0.32, lean: -0.06 },
    salute: O({ af0: 0.06, e0: 0.32, ao0: 0.16 }, SALUTE_SWORD),
    lie: O(LIE, { pitch: -PI / 2, lift: 0.25 }),
  };
  // the knights (the castle siege's numbers): standing, riding, the lance up or couched, a sword stroke
  const K_STAND = { af0: 0.22, e0: 0.62, ao0: 0.26, at0: 0.25, af1: 0.45, e1: 0.95, ao1: 0.1, hx: 0.03, lo0: 0.07, lo1: 0.07 };
  const RIDE = { lf0: RIDE_LF, lf1: RIDE_LF, k0: RIDE_K, k1: RIDE_K, lo0: RIDE_LO, lo1: RIDE_LO, lean: 0.02, hx: 0.02, af0: 0.62, e0: 0.75, ao0: 0.12, at0: 0 };
  const LANCE_UP = { af1: 0.45, e1: 0.95, ao1: 0.1, at1: 0 };
  const LANCE_COUCH = { af1: 0.12, e1: 1.5, ao1: 0.32, at1: -0.15, twist: -0.12 };
  const SWING_UP = { af1: 2.15, e1: 1.0, ao1: 1.05, at1: 0.35, twist: 0.3, hy: -0.14, hz: 0.06, lean: -0.03 };
  const SWING_DOWN = { af1: 0.95, e1: 0.15, ao1: 0.05, twist: -0.3, hy: -0.08, lean: 0.08 };
  const PARRY = { af1: 2.3, e1: 1.45, ao1: 0.55, at1: 0.6, twist: -0.1, hx: 0.06, lean: 0.02 };
  const K_CHEER = { af1: 2.55, e1: 0.35, ao1: 0.3, hx: -0.28, lean: -0.04 };
  const KNIGHT = {
    stand: O(K_STAND), march: O(K_STAND),
    ride: O(RIDE, LANCE_UP), rideCouch: O(RIDE, LANCE_COUCH, { lean: 0.1, hx: -0.04 }),
    rideStrike: O(RIDE, SWING_DOWN, { sword: 'hand' }), rideRaise: O(RIDE, SWING_UP, { sword: 'hand' }), rideBlock: O(RIDE, PARRY, { sword: 'hand' }),
    rideCheer: O(RIDE, K_CHEER), rideSalute: O(RIDE, LANCE_UP, SALUTE_L),
    strike: O(K_STAND, SWING_DOWN, { af0: 0.2, e0: 0.4, ao0: 0.24, at0: 0, lf0: 0.32, lf1: -0.2, k0: 0.18, k1: 0.05, sword: 'hand' }),
    raise: O(K_STAND, SWING_UP, { af0: 0.4, e0: 0.5, ao0: 0.2, at0: 0, lf0: 0.28, lf1: -0.18, k0: 0.12, sword: 'hand' }),
    block: O(K_STAND, PARRY, STANCE, { sword: 'hand' }),
    cheer: O(K_STAND, K_CHEER), salute: O(K_STAND, SALUTE_L),
    lie: O(LIE, { pitch: -(PI / 2 - 0.04), lift: 0.3 }),
  };
  const POSES = { spear: SPEAR, sword: SWORD, archer: ARCHER, pippin: PIPPIN, knight: KNIGHT };

  // ---------- the moving ones: pure functions of u (0..1) or t (seconds) ----------
  const pz = (base, ...o) => window.FigureKit.P(Object.assign({}, base || {}, ...o));
  const mixP = (a, b, w) => window.FigureKit.mix(a, b, w);
  const cl = (u) => clamp(u, 0, 1);
  const winP = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));
  const accel = (x) => { x = cl(x); return x * x * (2 - x); };
  // carry an extra key (sword: 'hand') through a mix
  const keepKeys = (p, ...src) => { for (const s of src) for (const k of ['sword', 'lance']) if (s && s[k] !== undefined) p[k] = s[k]; return p; };
  function guardIdle(t, seed, base, pose) {
    const p = window.Motion.life(t, seed || 1, pz(base, pose), true);
    p.af1 += 0.035 * Math.sin(t * 1.25 + seed); p.e1 += 0.04 * Math.sin(t * 1.25 + seed + 0.8);
    p.twist += 0.03 * Math.sin(t * 0.6 + seed * 2); p.y -= 0.012 * (0.5 + 0.5 * Math.sin(t * 1.25 + seed));
    return p;
  }
  // from ready: wind up, a blow that lands at u = hit and rebounds off the shield, back to ready
  function blow(u, base, R, up, down, hit) {
    u = cl(u);
    const r = pz(base, R);
    let p = mixP(r, pz(base, up), smooth(u / (hit - 0.16)));
    p = mixP(p, pz(base, down), accel((u - (hit - 0.12)) / 0.12));
    const rb = winP(u, hit, hit + 0.16, 0.06);
    p.af1 += 0.2 * rb; p.e1 += 0.15 * rb; p.lean -= 0.04 * rb; p.hx -= 0.04 * rb;
    return keepKeys(mixP(p, r, smooth((u - hit - 0.14) / (1 - hit - 0.14))), R, up);
  }
  // guard up, a blow lands on it at u = 0.42 and pushes it back, guard down again
  function guard(u, base, R, G, arm) {
    u = cl(u);
    const r = pz(base, R), p = mixP(r, pz(base, G), winP(u, 0, 1, 0.3));
    const j = u > 0.42 ? Math.sin(cl((u - 0.42) / 0.22) * PI) * (1 - cl((u - 0.42) / 0.22) * 0.4) : 0;
    p['af' + arm] -= 0.22 * j; p['e' + arm] += 0.12 * j; p.lean -= 0.06 * j; p.hx += 0.05 * j; p.lf1 -= 0.05 * j;
    return keepKeys(p, R, G);
  }
  // the salute: up over 0.3, held, down over the last 0.28 (about 3 s)
  const salute = (u, base, S) => mixP(pz(base), pz(base, S), smooth(u / 0.3) * (1 - smooth((u - 0.72) / 0.28)));
  // the cheer: the arm pumping, the head up (t seconds, loops)
  function cheer(t, seed, base, C, arm) {
    const p = pz(base, C), k = 0.5 + 0.5 * Math.sin(t * 4.2 + seed);
    p['af' + arm] -= 0.3 * k; p['e' + arm] += 0.35 * k; p.y += 0.02 * k; p.hx -= 0.05 * k;
    p.hy += 0.15 * Math.sin(t * 0.8 + seed);
    return keepKeys(p, C);
  }
  // s seconds into the fall: a stiff tip backwards, gathering speed like a toy, a small settle, then still
  function fallAnim(s, base, L) {
    const T = 0.85, u = cl(s / T), tip = u * u;
    const settle = s > T ? 0.06 * Math.exp(-(s - T) * 7) * Math.sin((s - T) * 18) : 0;
    const pitch = L.pitch * tip + settle, lift = L.lift * smooth((tip - 0.5) / 0.5);
    const pose = mixP(pz(base), pz(base, L), smooth(u * 1.3));
    delete pose.pitch; delete pose.lift;
    return { pose, pitch, lift };
  }
  const ANIM = {
    spear: {
      ready: (t, seed, base) => guardIdle(t, seed, base, SPEAR.ready),
      strike: (u, seed, base) => {
        u = cl(u);
        const r = pz(base, SPEAR.ready);
        let p = mixP(r, pz(base, SPEAR.drawBack), smooth(u / 0.32));
        p = mixP(p, pz(base, SPEAR.thrust), accel((u - 0.34) / 0.14));
        return mixP(p, r, smooth((u - 0.6) / 0.4));
      },
      block: (u, seed, base) => guard(u, base, SPEAR.ready, SPEAR.block, 0),
      cheer: (t, seed, base) => cheer(t, seed, base, SPEAR.cheer, 1),
      salute: (u, seed, base) => salute(u, base, SPEAR.salute),
      fall: (s, seed, base, f) => fallAnim(s, base, O(SPEAR.lie, { lift: f ? f.lieLift : 0.34 })),
    },
    sword: {
      ready: (t, seed, base) => guardIdle(t, seed, base, SWORD.ready),
      strike: (u, seed, base) => blow(u, base, SWORD.ready, SWORD.raise, SWORD.cut, 0.5),
      block: (u, seed, base) => guard(u, base, SWORD.ready, SWORD.block, 0),
      cheer: (t, seed, base) => cheer(t, seed, base, SWORD.cheer, 1),
      salute: (u, seed, base) => salute(u, base, SWORD.salute),
      fall: (s, seed, base, f) => fallAnim(s, base, O(SWORD.lie, { lift: f ? f.lieLift : 0.34 })),
    },
    archer: {
      // nock, draw, aim, loose, lower (the arrows in flight are the scene's)
      shoot: (u, seed, base) => {
        u = cl(u);
        const b = pz(base);
        let p = mixP(b, pz(base, ARCHER.nock), smooth(u / 0.22));
        p = mixP(p, pz(base, ARCHER.drawLevel), smooth((u - 0.24) / 0.22));
        p = mixP(p, pz(base, ARCHER.looseLevel), smooth((u - 0.62) / 0.05));
        return mixP(p, b, smooth((u - 0.74) / 0.26));
      },
      shootHigh: (u, seed, base) => {
        u = cl(u);
        const b = pz(base);
        let p = mixP(b, pz(base, ARCHER.nock), smooth(u / 0.22));
        p = mixP(p, pz(base, ARCHER.drawHigh), smooth((u - 0.24) / 0.22));
        p = mixP(p, pz(base, ARCHER.looseHigh), smooth((u - 0.62) / 0.05));
        return mixP(p, b, smooth((u - 0.74) / 0.26));
      },
      cheer: (t, seed, base) => cheer(t, seed, base, ARCHER.cheer, 0),
      salute: (u, seed, base) => salute(u, base, ARCHER.salute),
      fall: (s, seed, base, f) => fallAnim(s, base, O(ARCHER.lie, { lift: f ? f.lieLift : 0.4 })),
    },
    pippin: {
      ready: (t, seed, base) => guardIdle(t, seed, base, PIPPIN.ready),
      strike: (u, seed, base) => blow(u, base, PIPPIN.ready, PIPPIN.cutBack, PIPPIN.cut, 0.48),
      block: (u, seed, base) => guard(u, base, PIPPIN.ready, PIPPIN.block, 1),
      cheer: (t, seed, base) => cheer(t, seed, base, PIPPIN.cheer, 1),
      salute: (u, seed, base) => salute(u, base, PIPPIN.salute),
      fall: (s, seed, base, f) => fallAnim(s, base, O(PIPPIN.lie, { lift: f ? f.lieLift : 0.25 })),
    },
    knight: {
      // one sword stroke (base RIDE in the saddle, or the standing pose): the raise slow, the cut quick, back up
      strike: (u, seed, base) => {
        u = cl(u);
        const b = O(base || K_STAND, { sword: 'hand' }), upP = pz(b, SWING_UP), down = pz(b, SWING_DOWN);
        let p = mixP(pz(b), upP, smooth(u / 0.42));
        p = mixP(p, down, accel((u - 0.44) / 0.12));
        p = mixP(p, pz(b), smooth((u - 0.7) / 0.3));
        p.sword = 'hand';
        return p;
      },
      block: (u, seed, base) => { const p = guard(u, O(base || K_STAND, { sword: 'hand' }), {}, PARRY, 1); p.sword = 'hand'; return p; },
      couch: (u, seed, base) => mixP(pz(base), pz(base, LANCE_COUCH, { lean: 0.1, hx: -0.04 }), smooth(u / 0.4)),
      cheer: (t, seed, base) => cheer(t, seed, base, K_CHEER, 1),
      salute: (u, seed, base) => salute(u, base, SALUTE_L),
      fall: (s, seed, base, f) => fallAnim(s, base, KNIGHT.lie),
    },
  };
  const DUR = { spear: { strike: 1.4, block: 1.1, salute: 3 }, sword: { strike: 1.3, block: 1.1, salute: 3 }, archer: { shoot: 2.6, shootHigh: 2.6, salute: 3 },
    pippin: { strike: 1.1, block: 1.0, salute: 3 }, knight: { strike: 1.6, block: 1.2, couch: 1.5, salute: 3 } };
  // the topple, k 0..1: falling backwards about the heels, slow then faster, a small settle at the end
  const fall = (k, lift) => {
    k = clamp(k, 0, 1);
    const e = k < 0.85 ? Math.pow(k / 0.85, 2.2) : 1 + 0.04 * Math.sin((k - 0.85) / 0.15 * PI);
    return { pitch: -PI / 2 * e, lift: (lift || 0.34) * smooth((e - 0.6) / 0.4) };
  };

  // ---------- the character sheet ----------
  const SK = Q.get('kind') || 'guard';
  function sheet(f) {
    const yaw = parseFloat(Q.get('yaw')), name = Q.get('anim'), over = {};
    for (const kv of (Q.get('p') || '').split(',')) { const [k, v] = kv.split(':'); if (v !== undefined) over[k] = parseFloat(v); }
    const dur = (DUR[f.role] || {})[name], eyes = f.eyes, pose0 = f.pose;
    if (name === 'fall') f.eyes = { scale: { y: 1 } };
    (window.__figs = window.__figs || []).push(f);
    f.pose = (p) => {
      const t = performance.now() / 1000;
      let shut = false;
      if (name === 'fall') {
        const s = (t % 3.6) - 0.5, q = f.anim.fall(Math.max(0, s));
        p = Object.assign(q.pose, { pitch: q.pitch, lift: q.lift });
        shut = s > 1.0;
      } else if (dur) p = f.anim[name](((t % (dur + 0.6)) / dur));
      else if (name && f.anim[name]) p = f.anim[name](t);
      pose0(Object.assign(p, over));
      if (!isNaN(yaw)) f.root.rotation.y = yaw;
      // on the stand-in horse (&horse=1), the rider sits at the knights' ride height over the ground
      if (Q.get('horse') === '1' && f.role === 'knight') f.root.position.y = ride.rootY;
      if (name === 'fall') eyes.scale.y = shut ? 0.1 : window.Motion.blink(t, 1.3);
    };
    return f;
  }
  const info = KINDS[SK] || KINDS.guard, role0 = SK === 'soldier' ? Q.get('role') : null;
  const sheetRole = SK === 'imrahil' || SK === 'swanKnight' ? 'knight' : SK === 'pippin' ? 'pippin' : role0 === 'archer' ? 'archer' : role0 === 'sword' || Q.get('weapon') === 'sword' ? 'sword' : 'spear';
  window.CHARACTERS.gondor = {
    name: info.name + (role0 === 'archer' ? ' (archer)' : '') + (Q.get('token') === '1' ? ' (token)' : ''),
    note: role0 === 'archer' ? 'mail over a dark-grey tunic, a round steel helm, a long bow and quiver, the black shield with the white tree on his back' : info.note,
    build(ctx, B, kit, rig) {
      return sheet(make(ctx, B, kit, rig, { kind: SK, role: Q.get('role'), weapon: Q.get('weapon'), token: Q.get('token') === '1', v: Q.get('v') !== null ? +Q.get('v') : SK === 'soldier' ? 2 : 1 }));
    },
    make, poses: POSES[sheetRole], POSES, ANIM, DUR, fall, ride, COL, KINDS,
  };
})();
