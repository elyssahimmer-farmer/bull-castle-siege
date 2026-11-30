// beasts.js: the great beasts of the siege of Minas Tirith, built from the rig primitives in the same language as the
// blocky figures (chunky faceted shapes, flat shading, dot eyes, no mouths, no teeth). For children of 8 to 10: big,
// impressive, a bit comic, never frightening (DESIGN.md "Gentle handling"; research.md §11).
//
//   const b = CHARACTERS.beast.make(kit, rig, { kind: 'troll' | 'grondBeast' | 'mumak' | 'fellBeast', ... });
//   build several on one rig at the origin, then ONE bake (Blocky.finish). Each beast bakes its own shade (darker
//   toward the ground) into its colours in afterBake, so it must be on the rig's figure list (make() puts it there).
//
// Every beast has: root (move and turn it; set() scales it to ~0 to hide), pose(p), set(state) (a FigureKit.Script
//   state: x z y yaw pitch lift hide pose; y defaults to b.floor(x, z)), base, follow (the lag), eyes (scale.y to blink),
//   gait / stride (what Script.walk uses), H (height, m), shadowR, seed, headTop(). Poses are FigureKit.P() bags, so
//   Script's blends just work. CHARACTERS.beast.anim[kind] has the moving poses (pure functions of time t, or of u 0..1
//   for a one-off moment), CHARACTERS.beast.dur[kind] the moments' lengths in seconds.
//
// troll: a mountain-troll who works Grond (research.md §5: "its crew of Mountain-trolls", V 4). [INVENTED look]: 4.4 m
//   (2.5 men), hunched, a pot belly, a head set low with big dot eyes, a potato nose and a cushion of moss, grey-green
//   stony hide with two boulders on the shoulders, huge mitten hands, a leather kilt, belt and braces, leather
//   bracers. 978 triangles.
//   Pose keys are the blocky figures' own (lf/k legs, af/ao/at/e arms, hx/hy/hz head, lean/twist/roll torso, y).
//   anim.troll: stand(t, seed), walk = b.gait (heavy, rolling; Script.walk at about 1.1 m/s), haul(t, seed) (hand over
//   hand on a chain running forward at chest height, leaning back, 2.6 s a pull), swing(u, seed) (one stroke of the
//   ram, 4 s: draw back 0-0.4, heave 0.4-0.58, THE BLOW AT u = 0.58, recover; hands on the ram at chest height,
//   about (±0.5, 2.3, 1.6) from the root at the ready), scratch(u, seed) (the tap moment, 3.5 s: scratches his head,
//   puzzled). Walking away at the end is Script.walk. b.hands[0|1] are the hand pivots (a chain or the ram's handles).
// grondBeast: one of the "great beasts" that draw Grond (research.md §5: their kind is not stated; [INVENTED]: huge
//   shaggy dark ox-like beasts, a musk-ox's hair skirt and hump, pale stockings, short blunt horns, a red Mordor
//   brow-band, a wooden horn yoke). 3.2 m at the hump, 4.9 m long. 535 triangles.
//   b.yoke: a pivot at the top middle of the horn yoke (moves with the head): where the chains or the pole take hold.
//   b.gaits.walk / b.gaits.pull = { gait, stride, speed } (pass one as the figure to Script.walk at its speed; the
//   hooves stay planted). anim.grondBeast: stand(t, seed), strain(t, seed) (in place, leaning into the yoke).
// mumak: a Mûmak (research.md §5: "like towers of defence", "great elephantine beasts of the Harad"). About 9 m at the
//   top of the war-tower, 6.9 m at the back, 10 m long with tusks. Two long upturned tusks with gold bands (spec.tusks:
//   4 adds the films' lower pair; the book's number is not in research.md), a scarlet caparison with a gold hem and a
//   red-and-gold brow cloth, a wooden war-tower with merlons, two scarlet banners, and three small Haradrim token
//   figures in scarlet with gold helms (one with a spear). The tower, banners and trappings are [unconfirmed: a fan
//   wiki, probably TT IV 3/4]; the Haradrim's scarlet and gold is research.md's ("black serpent upon scarlet", V 6).
//   1572 triangles. anim.mumak: stand(t, seed), sway(t, seed) (rocking on the spot, ears and trunk swinging),
//   trunk(u, seed) (the tap moment, 4.5 s: head up, ears out, trunk raised and curled high, and down again);
//   walking and turning away are b.gait (Script.walk at about 1.0 m/s; turn on a wide curve, it never turns on the
//   spot and never falls). The banners flutter from the pose (anim functions set it); b.tower is the tower's pivot.
// fellBeast: the Witch-king's winged steed. [book, to be checked against research-15]: huge, featherless, wings of
//   hide between horned fingers, a beak. Ours: dark slate-violet, long neck, a blunt horn-coloured beak, a small
//   swept-back crest [INVENTED], dot eyes, pale horn finger struts on plum membranes, blunt three-toed feet. Stands
//   5.3 m to the head, 14 m wingspan, 11 m long. 900 triangles. b.seat: a pivot on the back at the base of the
//   neck for the rider (the rider's root goes there after the bake). To make it bigger, set b.scale (set() applies it;
//   a rider on b.seat then needs 1 / b.scale on its own root).
//   Pose keys (changes from P()): af0 wings raised, af1 wings folded 0..1, e0 wrists bent down, ao0 wings swept back,
//   at0 neck lowered, lo1 neck curled, e1 neck laid on the ground 0..1, hx hy hz head, lf/k legs, y lean twist roll
//   body, at1 tail swing, lo0 tail raised, ao1 eyes closed 0..1, gnd 1 standing (the legs carry it) or 0 flying.
//   anim.fellBeast: stand(t, seed) (wings folded), fly(t, seed) (slow beats, 2.4 s each, legs tucked), glide(t, seed),
//   land(u, seed, from) (4.5 s: glide down from `from` metres (default 6) above the ground, flare, touch down at
//   u = 0.72, fold; the height is in the pose, so keep the root on the ground and move it forward), fold(u) (2 s,
//   open to folded, standing), rear(u) (3 s: rears back, wings half open, settles), fall(u) (4.5 s: the gentle fall:
//   sways, sinks onto its belly, wings folded, neck laid down, eyes closed; no wound), down(t) (lying still).
//   Flight poses carry gnd 0 (the body hangs at its own height + y); standing poses gnd 1 (the legs carry it).
//
// The sheet: character.html?char=beasts&kind=troll|grondBeast|mumak|fellBeast|lineup&view=turn|face|walk|pose
//   &anim=<anim or gait name> (&u=0..1 freezes a moment, &ph=0..1 freezes a gait's phase) &yaw= (turns the pose view)
//   &tusks=4. The walk view shows the beast scaled down to fit the sheet's walking loop (the note says how much).
window.CHARACTERS = window.CHARACTERS || {};
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const frac = (x) => x - Math.floor(x);
  const hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
  const win = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));
  const P = (o) => window.FigureKit.P(o);
  let D0 = null;
  const D = () => D0 || (D0 = window.FigureKit.P());
  // a pose given as changes from P()'s defaults
  const rel = (o) => { const p = P(); for (const k in o) p[k] += o[k]; return p; };
  const add = (p, o, w) => { for (const k in o) p[k] += o[k] * w; return p; };

  // a flat polygon seen from both sides: a fan from pts[0] ([x, y, z] each), both windings
  function sheet(pts) {
    const pos = [];
    for (let k = 1; k < pts.length - 1; k++) {
      const a = pts[0], b = pts[k], c = pts[k + 1];
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      pos.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }
  // a ring of hair hanging from yTop to a zig-zag hem at yBot (every other point jag higher), facing out
  function fringe(rTop, rBot, yTop, yBot, n, jag, phase) {
    const pos = [], P3 = (r, a, y) => [r * Math.sin(a), y, r * Math.cos(a)];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU + (phase || 0), a1 = ((i + 1) / n) * TAU + (phase || 0);
      const t0 = P3(rTop, a0, yTop), t1 = P3(rTop, a1, yTop), b0 = P3(rBot, a0, yBot + (i % 2 ? jag : 0)), b1 = P3(rBot, a1, yBot + ((i + 1) % 2 ? jag : 0));
      pos.push(...t0, ...b0, ...b1, ...t0, ...b1, ...t1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }
  function cyl(rTop, rBot, h, segs, open, phase) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, segs, 1, !!open);
    if (phase) g.rotateY(phase);
    return g;
  }

  // the shade, darker toward the ground (as Blocky.finish does for people), baked once after the bake; the colours
  // are still sRGB here (finish turns them linear next), so the factor goes in as k^(1/2.2)
  function shadeRange(rig, i0, i1, H, ao) {
    const geo = rig.mesh.geometry, pos = geo.attributes.position, col = geo.attributes.color;
    let off = 0;
    for (let i = 0; i < i0; i++) off += rig.pieces[i].arr.length / 3;
    let end = off;
    for (let i = i0; i < i1; i++) end += rig.pieces[i].arr.length / 3;
    for (let v = off; v < end; v++) {
      const k = Math.pow((1 - ao) + ao * clamp(pos.getY(v) / (H * 0.3), 0, 1), 1 / 2.2);
      col.setXYZ(v, col.getX(v) * k, col.getY(v) * k, col.getZ(v) * k);
    }
  }
  // what every beast shares: the shade, the Script state, the figure list
  function finishBeast(f, rig, start, ao) {
    f.range0 = start; f.range1 = rig.pieces.length;
    f.seed = rig.figures.length * 2.3 + 0.7;
    f.floor = null; f.scale = 1;
    f.afterBake = () => { shadeRange(rig, f.range0, f.range1, f.shadeH, ao || 0.3); f.pose(P(f.base)); };
    f.set = (s) => {
      if (s.hide) { f.root.scale.setScalar(1e-4); return; }
      f.root.scale.setScalar(f.scale);
      const y = s.y !== undefined && s.y !== null ? s.y : f.floor ? f.floor(s.x, s.z) : 0;
      f.root.position.set(s.x, y + (s.lift || 0), s.z);
      f.root.rotation.set(s.pitch || 0, s.yaw, 0);
      f.pose(f.follow(s.pose || P(f.base)));
    };
    f.tris = () => rig.pieces.slice(f.range0, f.range1).reduce((n, pc) => n + pc.arr.length / 9, 0);
    rig.figures.push(f);
    return f;
  }

  // ======================================================================================================
  // the mountain-troll
  // ======================================================================================================
  const TROLL = { hide: 0x737e66, hide2: 0x626b57, belly: 0x8f987c, rock: 0x74766c, nose: 0x97a07f, ear: 0x8a9478,
    moss: 0x6f8c36, leather: 0x7d5434, strap: 0x5a3b25, iron: 0x5a5a60, eye: 0x241a14, toe: 0xb7b79c };
  const TROLL_BASE = { lean: 0.12, hx: -0.1, af0: 0.1, af1: 0.1, ao0: 0.26, ao1: 0.26, e0: 0.45, e1: 0.45, k0: 0.04, k1: 0.04 };

  function makeTroll(kit, rig, spec) {
    const C = Object.assign({}, TROLL, spec.col || {}), ball = kit.ball, start = rig.pieces.length;
    const hipY = 1.55, th = 0.775, sh = 0.775, ZS = 0.8, C30 = Math.cos(Math.PI / 6);
    const root = rig.node(null, 0, 0, 0);
    root.rotation.order = 'YXZ';
    const place = rig.node(root, 0, 0, 0);
    const hips = rig.node(place, 0, hipY, 0), torso = rig.node(hips, 0, 0, 0), skirt = rig.node(hips, 0, 0, 0);
    const f = { kind: 'troll', legs: [], knees: [], arms: [], elbows: [], hands: [], rig, root, place, hips, torso };

    // the body: a barrel, broad at the shoulders, a little flattened front to back, a flat face to the front
    const prof = [[0.42, 2.12], [0.96, 1.98], [1.06, 1.5], [1.06, 1.0], [1.05, 0.62], [0.9, 0.18], [0.78, 0.0], [0.72, -0.14]];
    rig.lathe(torso, prof, 6, C.hide, { phi0: Math.PI / 6, s: [1, 1, ZS] });
    const rAt = (y) => { for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; if (y <= y0 && y >= y1) return r0 + (r1 - r0) * (y0 - y) / (y0 - y1); } return prof[prof.length - 1][0]; };
    const faceZ = (y) => rAt(y) * C30 * ZS;
    const ell = (E, x, y) => { const a = 1 - ((x - E.c[0]) / E.r[0]) ** 2 - ((y - E.c[1]) / E.r[1]) ** 2; return a > 0 ? E.r[2] * Math.sqrt(a) : -9; };
    // a hunched back (the pot belly is in the profile, so the braces lie flat on the front face)
    const HUMP = { c: [0, 1.8, -0.45], r: [0.9, 0.7, 0.65] };
    rig.ball(torso, ball(6, 4), C.hide2, 1, HUMP.c[0], HUMP.c[1], HUMP.c[2], HUMP.r);
    const frontZ = (x, y) => faceZ(y), backZ = (x, y) => -faceZ(y);
    // two boulders on the shoulders: the troll's outline
    for (const sx of [1, -1]) rig.ball(torso, kit.G.ico, C.rock, 0.42, sx * 0.78, 2.04, -0.14, [1.15, 0.8, 1.05], [0.3, sx * 0.5, 0.2]);
    // the harness: braces up the front and back from the belt to the shoulders, a band across the chest
    for (const sx of [1, -1]) for (const side of [1, -1]) {
      const ys = side > 0 ? [0.12, 0.62, 1.3, 1.98] : [0.12, 0.62, 1.22], n = ys.length - 1;
      const pts = ys.map((y, i) => {
        const x = sx * (side > 0 ? lerp(0.32, 0.44, i / n) : 0.36);
        return V(x, y, side > 0 ? frontZ(x, y) + 0.05 : backZ(x, y) - 0.05);
      });
      for (let i = 0; i < n; i++) rig.limb(torso, pts[i], pts[i + 1], 0.11, 0.11, C.strap, 4, true, 0.35);
    }
    rig.box(torso, C.strap, 0.92, 0.17, 0.07, 0, 1.45, faceZ(1.45) + 0.05);
    rig.box(torso, C.strap, 0.84, 0.17, 0.07, 0, 1.18, -faceZ(1.18) - 0.05);
    // belt and kilt (the kilt on its own pivot, swaying with the legs), a darker flap in front
    rig.lathe(torso, [[0.9, 0.12], [0.88, -0.05]], 6, C.strap, { phi0: Math.PI / 6, s: [1, 1, ZS] });
    rig.box(torso, C.iron, 0.24, 0.2, 0.06, 0, 0.04, 0.89 * C30 * ZS + 0.04);
    rig.lathe(skirt, [[0.84, 0.06], [0.9, -0.1], [1.05, -0.64], [0.0001, -0.62]], 7, C.leather, { folds: 7, amp: 0.04, s: [1, 1, 0.9] });
    rig.box(skirt, C.strap, 0.5, 0.62, 0.05, 0, -0.36, 0.88, [-0.13, 0, 0]);

    // the head: set forward and low; big dot eyes over a potato nose; a cushion of moss on top
    const R = 0.56, head = rig.node(torso, 0, 2.3, 0.55);
    rig.ball(head, ball(7, 5), C.hide, R, 0, 0, 0, [1.06, 0.94, 1.0]);
    const eyes = rig.node(head, 0, 0, 0);
    for (const s of [-1, 1]) rig.ball(eyes, ball(4, 3), C.eye, 0.068, s * 0.19, 0.11, 0.505);
    rig.ball(head, ball(5, 3), C.nose, 0.2, 0, -0.1, 0.56, [1.15, 0.95, 1.0]);
    for (const s of [-1, 1]) rig.ball(head, ball(4, 3), C.ear, 0.17, s * 0.58, 0.0, -0.03, [0.45, 1.0, 0.75]);
    rig.ball(head, ball(5, 3), C.moss, 0.26, 0.04, 0.46, -0.08, [1.0, 0.5, 0.9], [0.15, 0.4, 0.1]);

    // legs: short and thick, big flat feet with three pale toes
    for (const sx of [1, -1]) {
      const leg = rig.node(hips, sx * 0.45, 0, 0), knee = rig.node(leg, 0, -th, 0);
      rig.limb(leg, V(0, 0.12, 0), V(0, -th, 0), 0.38, 0.32, C.hide, 6, true);
      rig.ball(knee, ball(6, 3), C.hide, 0.27, 0, 0, 0);
      rig.limb(knee, V(0, 0, 0), V(0, -sh + 0.15, 0), 0.31, 0.27, C.hide, 6, true);
      rig.ball(knee, ball(6, 3), C.hide2, 1, 0, -sh + 0.15, 0.13, [0.34, 0.15, 0.5]);
      for (const tx of [-0.17, 0, 0.17]) rig.ball(knee, ball(4, 2), C.toe, 0.085, tx, -sh + 0.06, 0.6, [1, 0.7, 1]);
      f.legs.push(leg); f.knees.push(knee);
    }
    // arms: long, with heavy forearms in leather bracers and huge mitten hands
    for (const sx of [1, -1]) {
      const arm = rig.node(torso, sx * 1.08, 1.8, -0.02), elbow = rig.node(arm, 0, -0.95, 0), hand = rig.node(elbow, 0, -1.02, 0);
      rig.ball(arm, ball(5, 4), C.hide, 0.38, 0, 0, 0);
      rig.limb(arm, V(0, 0, 0), V(0, -0.95, 0), 0.3, 0.27, C.hide, 6, true);
      rig.ball(elbow, ball(6, 3), C.hide, 0.235, 0, 0, 0);
      rig.limb(elbow, V(0, 0.02, 0), V(0, -0.85, 0), 0.27, 0.36, C.hide, 6, true);
      rig.limb(elbow, V(0, -0.36, 0), V(0, -0.8, 0), 0.335, 0.385, C.strap, 6, true);
      rig.ball(hand, ball(6, 4), C.hide, 0.43, 0, -0.12, 0.02, [0.78, 1.0, 0.64]);
      rig.ball(hand, ball(4, 3), C.hide, 0.16, -sx * 0.22, 0.0, 0.18);
      f.arms.push(arm); f.elbows.push(elbow); f.hands.push(hand);
    }

    f.eyes = eyes; f.head = head; f.skirt = skirt;
    f.H = 4.4; f.shadeH = 4.4; f.hipY = hipY; f.shadowR = 1.35;
    f.headTop = () => head.localToWorld(V(0, 0.65, 0));
    f.pose = (p) => {
      const legH = (a, k) => th * Math.cos(a) + sh * Math.cos(a - k);
      hips.position.y = Math.max(legH(p.lf0, p.k0), legH(p.lf1, p.k1)) + p.y;
      torso.rotation.set(p.lean, p.twist, p.roll);
      head.rotation.set(p.hx, p.hy, p.hz);
      for (let i = 0; i < 2; i++) {
        const sx = i === 0 ? 1 : -1;
        f.legs[i].rotation.set(-p['lf' + i], 0, sx * (p['lo' + i] - 0.04));
        f.knees[i].rotation.x = p['k' + i];
        f.arms[i].rotation.set(-p['af' + i], -sx * p['at' + i], sx * p['ao' + i]);
        f.elbows[i].rotation.x = -p['e' + i];
      }
      skirt.rotation.set(-0.12 * (p.lf0 + p.lf1), 0, 0.03 * (p.lf0 - p.lf1));
    };
    f.base = TROLL_BASE;
    // the heavy walk: short slow steps, the body rolling from foot to foot, the head bobbing, the arms swinging
    f.stride = 2.0;
    f.gait = (ph, amt, base) => {
      const M = window.Motion, p = P(Object.assign({}, TROLL_BASE, base || {}));
      const g = M.gait(ph, amt, M.legSwing(f.stride, hipY), 0.4);
      for (const k in g) p[k] += g[k];
      p.roll += 0.05 * amt * Math.cos(ph);
      p.hz -= 0.05 * amt * Math.cos(ph);
      p.twist += 0.04 * amt * Math.sin(ph);
      p.hx += 0.06 * amt * Math.sin(ph * 2 + 0.6);
      p.e0 += 0.3 * amt * Math.max(0, Math.sin(ph - 0.35));
      p.e1 += 0.3 * amt * Math.max(0, Math.sin(ph + Math.PI - 0.35));
      p.ao0 += 0.04 * amt; p.ao1 += 0.04 * amt;
      p.lean += 0.04 * amt;
      p.wk = amt;
      return p;
    };
    f.follow = window.Motion.lag({ hx: 0.3, hy: 0.45, hz: 0.35, lean: 0.12, af0: 0.12, af1: 0.12, e0: 0.14, e1: 0.14 });
    finishBeast(f, rig, start, 0.26);
    return f;
  }

  // ---------- the troll's moving poses ----------
  const TROLL_READY = { af0: 1.12, af1: 1.12, e0: 0.5, e1: 0.5, at0: 0.18, at1: 0.18, ao0: 0.1, ao1: 0.1, lean: 0.16, hx: -0.12, lf0: 0.26, k0: 0.12, lf1: -0.2, k1: 0.08 };
  const TROLL_BACK = { af0: 0.72, af1: 0.72, e0: 1.35, e1: 1.35, at0: 0.25, at1: 0.25, ao0: 0.18, ao1: 0.18, lean: -0.08, hx: 0.02, lf0: 0.26, k0: 0.04, lf1: -0.2, k1: 0.3 };
  const TROLL_THRUST = { af0: 1.45, af1: 1.45, e0: 0.1, e1: 0.1, at0: 0.12, at1: 0.12, ao0: 0.06, ao1: 0.06, lean: 0.38, hx: -0.3, lf0: 0.26, k0: 0.34, lf1: -0.2, k1: 0.02 };
  const blendTo = (a, b, w) => { const o = Object.assign({}, a); for (const k in b) o[k] = lerp(a[k] !== undefined ? a[k] : P()[k], b[k], w); return o; };
  const animTroll = {
    stand(t, seed) {
      seed = seed || 0;
      const p = P(TROLL_BASE);
      const br = Math.sin(t * 1.1 + seed);
      p.lean += 0.015 * br; p.ao0 += 0.02 * br; p.ao1 += 0.02 * br; p.hx -= 0.01 * br;
      p.hy += 0.3 * Math.sin(t * 0.21 + seed) * Math.sin(t * 0.13 + seed * 2);
      p.e0 += 0.06 * Math.sin(t * 0.4 + seed); p.e1 += 0.06 * Math.sin(t * 0.37 + seed + 1);
      return window.Motion.life(t, seed, p, true);
    },
    // hand over hand on a chain running forward at chest height, leaning back into each pull
    haul(t, seed) {
      seed = seed || 0;
      const p = P(Object.assign({}, TROLL_BASE, { lf0: 0.34, k0: 0.22, lf1: -0.24, k1: 0.1, ao0: 0.1, ao1: 0.1, at0: 0.22, at1: 0.22 }));
      const u = t / 2.6 + seed * 0.13, heave = 0.5 - 0.5 * Math.cos(u * TAU);
      p.lean = -0.06 - 0.14 * heave; p.hx = 0.06 + 0.1 * heave; p.y = -0.03 * heave;
      for (let i = 0; i < 2; i++) {
        const r = 0.5 + 0.5 * Math.sin((u + i * 0.5) * TAU);
        p['af' + i] = 0.8 + 0.55 * r; p['e' + i] = 1.15 - 0.85 * r;
      }
      p.roll = 0.03 * Math.sin(u * TAU);
      return p;
    },
    // one stroke of the ram, u 0..1 over 4 s: draw back, heave, the blow at 0.58, recover
    swing(u, seed) {
      u = clamp(u, 0, 1);
      let p;
      if (u < 0.4) p = blendTo(TROLL_READY, TROLL_BACK, smooth(u / 0.4));
      else if (u < 0.58) { const k = (u - 0.4) / 0.18; p = blendTo(TROLL_BACK, TROLL_THRUST, k * k * (2 - k)); }
      else if (u < 0.7) p = Object.assign({}, TROLL_THRUST);
      else p = blendTo(TROLL_THRUST, TROLL_READY, smooth((u - 0.7) / 0.3));
      p = P(Object.assign({}, TROLL_BASE, p));
      // the jolt of the blow through the body
      const j = win(u, 0.57, 0.68, 0.04);
      p.hx += 0.08 * j; p.lean -= 0.04 * j;
      return p;
    },
    // the tap moment, u 0..1 over 3.5 s: a slow scratch of the head, puzzled
    scratch(u, seed) {
      const p = animTroll.stand(u * 3.5, seed || 0), w = win(u, 0, 1, 0.24), s = win(u, 0.24, 0.82, 0.06);
      // the right hand up onto the crown (angles solved so the mitten rests on top of the head), a slow scratch
      p.af1 = lerp(p.af1, 1.9, w); p.ao1 = lerp(p.ao1, 0.6, w); p.at1 = lerp(p.at1, 1.2, w);
      p.e1 = lerp(p.e1, 1.4, w) + 0.12 * s * Math.sin(u * TAU * 9); p.at1 += 0.1 * s * Math.sin(u * TAU * 9 + 1);
      p.hz += 0.2 * w; p.hx += 0.06 * w + 0.03 * s * Math.sin(u * TAU * 4.5); p.hy -= 0.15 * w;
      p.lean -= 0.04 * w; p.roll -= 0.03 * w;
      return p;
    },
  };

  // ======================================================================================================
  // four-footed beasts (Grond's beasts and the mûmak): legs that plant their feet, solved to reach them
  // ======================================================================================================
  // Pose keys (changes from P()'s defaults, so P() is the rest pose it was built in): lf0 lf1 hind thighs forward,
  // k0 k1 hind knees (the shin's turn), af0 af1 fore thighs forward, e0 e1 fore knees, y lean twist roll the body,
  // at0 neck/head down, hx head nod, hy head turn, hz head tilt, ao0 ao1 ears, at1 tail swish, lo0 tail lift (ox) or
  // trunk swing sideways (mûmak), lo1 trunk raised (mûmak), gnd the banners' flutter (mûmak).
  // Q: { L leg length hip to sole, LZ [hind, hind, fore, fore] hip z, S [knee sign each leg: 1 knee forward (the foot
  // trails when lifted), -1 a hock (the joint behind)] }
  function quadGait(f, Q, G, extra) {
    const xs = [0, 0, 0, 0], hs = [0, 0, 0, 0], st = [0, 0, 0, 0];
    const fn = (ph, amt, base) => {
      const d = D(), p = P(Object.assign({}, f.base, G.base || {}, base || {}));
      const u = ph / TAU, X = G.duty * G.stride * amt / 2, L = Q.L;
      for (let i = 0; i < 4; i++) {
        const v = frac(u - G.off[i]);
        if (v < G.duty) { const k = v / G.duty; xs[i] = X * (1 - 2 * k); hs[i] = 0; st[i] = Math.sin(Math.PI * k); }
        else { const k = (v - G.duty) / (1 - G.duty); xs[i] = X * (-1 + 2 * smooth(k)); hs[i] = G.lift * amt * Math.sin(Math.PI * Math.pow(k, 0.8)); st[i] = 0; }
      }
      // a vaulting walk: each pair's hips as high as its feet can reach (legs nearly straight in the stance, the body
      // rising and falling over them), less a small dip as the weight comes on; at the very ends of a step the hoof
      // rolls (heel strike, toe-off) a few centimetres rather than the leg folding
      const reach = (i) => hs[i] + Math.sqrt(Math.max(0.01, L * L * 0.997 - (0.6 * xs[i]) ** 2)), low = (G.low || 0) * amt;
      const Hh = Math.min(reach(0), reach(1)) - G.dip * amt * Math.max(st[0], st[1]) - low;
      const Hf = Math.min(reach(2), reach(3)) - G.dip * amt * Math.max(st[2], st[3]) - low;
      const LZh = Q.LZ[0], LZf = Q.LZ[2];
      const sn = clamp((Hh - Hf) / (LZf - LZh), -0.2, 0.2), th = Math.asin(sn), cs = Math.cos(th);
      const BYw = Hh + LZh * sn;
      p.y = d.y + (BYw - L); p.lean = d.lean + th;
      for (let i = 0; i < 4; i++) {
        const yH = BYw - Q.LZ[i] * sn, zH = Q.LZ[i] * cs;
        const dz = Q.LZ[i] + xs[i] - zH, dy = hs[i] - yH;
        const dd = Math.min(L * 0.9999, Math.hypot(dz, dy)), g = Math.atan2(dz, -dy), b = Math.acos(dd / L), s = Q.S[i];
        const a = g + s * b + th, kk = s * 2 * b;
        if (i < 2) { p['lf' + i] = d['lf' + i] + a; p['k' + i] = d['k' + i] + kk; }
        else { p['af' + (i - 2)] = d['af' + (i - 2)] + a; p['e' + (i - 2)] = d['e' + (i - 2)] + kk; }
      }
      if (extra) extra(p, u * TAU, amt);
      p.wk = amt;
      return p;
    };
    return { gait: fn, stride: G.stride, speed: G.speed };
  }
  function quadPose(f, Q) {
    return (p) => {
      const d = D(), dl = (k) => p[k] - d[k];
      f.body.position.y = Q.L + dl('y');
      f.body.rotation.set(dl('lean'), dl('twist'), dl('roll'));
      for (let i = 0; i < 4; i++) {
        const fwd = i < 2 ? dl('lf' + i) : dl('af' + (i - 2)), kn = i < 2 ? dl('k' + i) : dl('e' + (i - 2));
        f.legs[i].rotation.x = -fwd;
        f.knees[i].rotation.x = kn;
      }
    };
  }
  function quadLegs(rig, f, Q, x, build) {
    f.legs = []; f.knees = [];
    const zs = Q.LZ;
    for (let i = 0; i < 4; i++) {
      const sx = i % 2 === 0 ? 1 : -1, leg = rig.node(f.body, sx * x, 0, zs[i]), knee = rig.node(leg, 0, -Q.L / 2, 0);
      build(leg, knee, i < 2, sx);
      f.legs.push(leg); f.knees.push(knee);
    }
  }

  // ---------- the beasts that draw Grond ----------
  const OX = { hair: 0x50402f, mane: 0x5e4330, skirt: 0x3b2e25, face: 0x6c5442, muzzle: 0xa48e76, leg: 0x8f7e6a, hoof: 0x3a302a,
    horn: 0xdccdb0, band: 0x8e2b22, wood: 0x7a5636, iron: 0x4e4e54, eye: 0x1e1511, ear: 0x5e4838 };
  const OXQ = { L: 1.3, LZ: [-1.05, -1.05, 0.95, 0.95], S: [-1, -1, 1, 1] };
  function makeGrondBeast(kit, rig, spec) {
    const C = Object.assign({}, OX, spec.col || {}), ball = kit.ball, start = rig.pieces.length, Q = OXQ;
    const root = rig.node(null, 0, 0, 0);
    root.rotation.order = 'YXZ';
    const place = rig.node(root, 0, 0, 0), body = rig.node(place, 0, Q.L, 0);
    const f = { kind: 'grondBeast', rig, root, place, body };
    // the barrel, a high shaggy hump over the shoulders (a lighter mane), a hair skirt with a ragged hem to the knees
    rig.ball(body, ball(8, 5), C.hair, 1, 0, 0.78, -0.05, [0.95, 0.82, 1.72]);
    rig.ball(body, ball(6, 4), C.mane, 1, 0, 1.32, 0.7, [0.86, 0.68, 1.0]);
    rig.piece(body, fringe(0.93, 1.06, 0.62, -0.34, 12, 0.24, Math.PI / 12), C.skirt, 0, 0, -0.05, { s: [1, 1, 1.9] });
    // the neck, a chin beard, the head carried low, short blunt horns curling out and up, a pale muzzle
    const neck = rig.node(body, 0, 1.0, 1.45), head = rig.node(neck, 0, -0.22, 0.58);
    rig.ball(neck, ball(5, 4), C.mane, 1, 0, 0.02, 0.18, [0.66, 0.64, 0.74]);
    rig.lock(neck, V(0, -0.25, 0.45), V(0, -1.02, 0.36), 0.3, C.skirt, 0, 0.6, 5);
    rig.ball(head, ball(6, 4), C.face, 1.12, 0, 0, 0.15, [0.5, 0.48, 0.62], [0, Math.PI / 6, 0]);
    rig.ball(head, ball(5, 3), C.muzzle, 1.12, 0, -0.18, 0.72, [0.36, 0.3, 0.32]);
    rig.box(head, C.band, 0.56, 0.14, 0.08, 0, 0.3, 0.66, [-0.55, 0, 0]);
    for (const sx of [1, -1]) {
      const a = V(sx * 0.14, 0.4, 0.12), b = V(sx * 0.62, 0.4, 0.12), c = V(sx * 0.78, 0.6, 0.36);
      rig.limb(head, a, b, 0.16, 0.13, C.horn, 5, true);
      rig.limb(head, b.clone().lerp(a, 0.08), c, 0.135, 0.08, C.horn, 5, true);
      rig.ball(head, ball(4, 2), C.horn, 0.085, c.x, c.y, c.z);
      rig.ball(head, ball(4, 2), C.ear, 0.17, sx * 0.56, 0.14, -0.08, [1.0, 0.45, 0.7], [0, 0, sx * 0.4]);
    }
    const eyes = rig.node(head, 0, 0, 0);
    for (const sx of [1, -1]) rig.ball(eyes, ball(4, 3), C.eye, 0.07, sx * 0.35, 0.15, 0.6);
    // a horn yoke: a beam lashed behind the horns (an old way of yoking oxen), a ring in the middle for the chain
    rig.box(head, C.wood, 1.6, 0.19, 0.22, 0, 0.44, -0.1);
    for (const sx of [1, -1]) rig.box(head, C.skirt, 0.1, 0.24, 0.3, sx * 0.3, 0.42, -0.04);
    rig.ball(head, ball(4, 2), C.iron, 0.09, 0, 0.58, -0.1, [1, 0.8, 1]);
    f.yoke = rig.node(head, 0, 0.56, -0.1);
    // legs: dark hair above, pale stockings, dark hooves
    quadLegs(rig, f, Q, 0.55, (leg, knee) => {
      rig.limb(leg, V(0, 0.3, 0), V(0, -Q.L / 2, 0), 0.27, 0.18, C.hair, 4, true);
      rig.limb(knee, V(0, 0.04, 0), V(0, -Q.L / 2 + 0.12, 0), 0.17, 0.14, C.leg, 4, true);
      rig.box(knee, C.hoof, 0.28, 0.13, 0.33, 0, -Q.L / 2 + 0.065, 0.03);
    });
    // a tail with a tuft
    const tail = rig.node(body, 0, 1.05, -1.62);
    rig.lock(tail, V(0, 0.05, 0.05), V(0, -0.85, -0.12), 0.1, C.hair, 0, 0.9, 4);
    rig.ball(tail, ball(4, 2), C.skirt, 0.17, 0, -0.95, -0.13, [1, 1.6, 1]);

    f.eyes = eyes; f.head = head; f.neck = neck; f.tail = tail;
    f.H = 3.25; f.shadeH = 3.25; f.shadowR = 2.0;
    f.headTop = () => head.localToWorld(V(0, 0.55, 0.2));
    const legsPose = quadPose(f, Q);
    f.pose = (p) => {
      const d = D(), dl = (k) => p[k] - d[k];
      legsPose(p);
      neck.rotation.set(dl('at0'), dl('hy') * 0.4, 0);
      head.rotation.set(dl('hx'), dl('hy') * 0.6, dl('hz'));
      tail.rotation.set(-dl('lo0'), 0, dl('at1'));
    };
    f.base = P();
    const extraWalk = (p, w, amt) => {
      p.at0 += 0.05 * amt * Math.sin(2 * w + 1.2); p.hx += 0.06 * amt * Math.sin(2 * w + 1.8);
      p.hy += 0.06 * amt * Math.sin(w); p.roll += 0.02 * amt * Math.cos(w);
      p.at1 += 0.15 * amt * Math.sin(w + 1);
    };
    f.gaits = {
      walk: quadGait(f, Q, { off: [0, 0.5, 0.25, 0.75], duty: 0.64, stride: 1.2, speed: 0.9, lift: 0.13, dip: 0.015 }, extraWalk),
      // leaning into the yoke: shorter steps, the head down, the body a little lower
      pull: quadGait(f, Q, { off: [0, 0.5, 0.25, 0.75], duty: 0.68, stride: 1.0, speed: 0.55, lift: 0.11, dip: 0.015,
        base: { at0: 0.3, hx: -0.12 } }, (p, w, amt) => { extraWalk(p, w, amt); p.at0 += 0.05 * amt * Math.sin(2 * w); }),
    };
    f.gait = f.gaits.walk.gait; f.stride = f.gaits.walk.stride;
    f.follow = window.Motion.lag({ hx: 0.25, hy: 0.4, hz: 0.25, at0: 0.3, at1: 0.35, lo0: 0.3,
      af0: 1e-4, af1: 1e-4, e0: 1e-4, e1: 1e-4, lean: 1e-4, twist: 1e-4, roll: 1e-4 });
    finishBeast(f, rig, start, 0.24);
    return f;
  }
  const animGrondBeast = {
    stand(t, seed) {
      seed = seed || 0;
      const p = P();
      p.y += 0.008 * Math.sin(t * 1.2 + seed);
      p.hy += 0.35 * Math.sin(t * 0.15 + seed) * Math.sin(t * 0.08 + seed * 2);
      p.at0 += 0.08 + 0.08 * Math.sin(t * 0.23 + seed * 3);
      p.hx += 0.06 * Math.sin(t * 0.31 + seed);
      p.at1 += 0.25 * Math.sin(t * 1.7 + seed) * (0.5 + 0.5 * Math.sin(t * 0.3 + seed));
      // a head shake now and then
      const T = 7, n = Math.floor((t + seed * 3) / T), w = win((t + seed * 3) - n * T - hash(n, seed) * 3, 0, 1.4, 0.4);
      p.hz += 0.18 * w * Math.sin((t + seed) * 9);
      return p;
    },
    // in place, leaning hard into the yoke, the head down, a slow heave
    strain(t, seed) {
      seed = seed || 0;
      const p = P(), h = 0.5 - 0.5 * Math.cos((t / 2.2 + seed * 0.1) * TAU);
      // braced: fore feet forward, hind feet back, the hips lowered to keep all four on the ground
      const L = OXQ.L, a = 0.12 + 0.03 * h, drop = L * (1 - Math.cos(a));
      p.y -= drop + 0.03 * h;
      p.af0 += a; p.af1 += a; p.lf0 -= a; p.lf1 -= a;
      p.at0 += 0.32 + 0.05 * h; p.hx -= 0.15; p.at1 += 0.1 * Math.sin(t * 1.3 + seed);
      return p;
    },
  };

  // ---------- the mûmak ----------
  const MU = { hide: 0x7f7a74, hide2: 0x736e69, ear: 0x7e7572, eye: 0x241c18, tusk: 0xefe6cf, nail: 0xd9d0bb, gold: 0xd9a92c,
    red: 0xb0281e, red2: 0x8f2019, wood: 0x8a6440, wood2: 0x6c4c30, wood3: 0xa47c50, banner: 0xb3261e, iron: 0x5c5c62,
    tokenRed: 0xb0281e, tokenSkin: 0x7a5236, tail: 0x5e5954 };
  const MUQ = { L: 3.2, LZ: [-2.2, -2.2, 2.0, 2.0], S: [1, 1, 1, 1] };
  const TRUNK_REST = [0.02, 0.04, -0.1, -0.22, -0.34];
  function makeMumak(kit, rig, spec) {
    const C = Object.assign({}, MU, spec.col || {}), ball = kit.ball, start = rig.pieces.length, Q = MUQ;
    const root = rig.node(null, 0, 0, 0);
    root.rotation.order = 'YXZ';
    const place = rig.node(root, 0, 0, 0), body = rig.node(place, 0, Q.L, 0);
    const f = { kind: 'mumak', rig, root, place, body };
    // the body, the shoulders a little higher than the rump
    const BC = [0, 1.75, -0.1], BR = [1.85, 1.8, 3.4];
    rig.ball(body, ball(9, 6), C.hide, 1, BC[0], BC[1], BC[2], BR);
    rig.ball(body, ball(7, 5), C.hide, 1, 0, 2.3, 1.6, [1.6, 1.4, 1.5]);
    // the scarlet caparison over the back: a cloth following the body, side panels, gold hems and trims
    const A = 1.85, rz = (z) => BR[0] * Math.sqrt(Math.max(0, 1 - ((z - BC[2]) / BR[2]) ** 2)) + 0.12;
    const zs = [0.9, 0.0, -1.0, -2.2], prof = zs.map((z) => [rz(z), z]);
    rig.lathe(body, prof, 8, C.red, { phi0: Math.PI - A, phiLen: 2 * A, r: [Math.PI / 2, 0, 0], y: BC[1] });
    for (const z of [0.9, -2.2]) rig.lathe(body, [[rz(z) + 0.04, z + 0.1], [rz(z) + 0.04, z - 0.1]], 8, C.gold, { phi0: Math.PI - A, phiLen: 2 * A, r: [Math.PI / 2, 0, 0], y: BC[1] });
    const edgeY = BC[1] + Math.cos(A) * 1.96, edgeX = Math.sin(A) * 1.96;
    for (const sx of [1, -1]) {
      rig.box(body, C.red, 0.07, 0.9, 2.7, sx * (edgeX + 0.02), edgeY - 0.38, -0.6);
      rig.box(body, C.gold, 0.1, 0.17, 2.74, sx * (edgeX + 0.03), edgeY - 0.82, -0.6);
    }
    // the war-tower: a pad and platform on the back, a wooden turret with a rail and merlons, banner poles
    const tower = rig.node(body, 0, 3.9, -0.5);
    rig.box(tower, C.red2, 2.3, 0.55, 2.5, 0, -0.32, 0);
    rig.box(tower, C.wood2, 2.75, 0.2, 2.85, 0, 0.03, 0);
    rig.box(tower, C.wood, 2.5, 1.0, 2.6, 0, 0.63, 0);
    for (const sx of [1, -1]) for (const z of [-0.65, 0.65]) rig.box(tower, C.wood2, 0.06, 0.92, 0.18, sx * 1.27, 0.6, z);
    rig.box(tower, C.wood3, 2.66, 0.14, 2.76, 0, 1.2, 0);
    for (const [mx, mz] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
      rig.box(tower, C.wood3, mx ? 0.22 : 0.6, 0.42, mz ? 0.22 : 0.6, mx * 1.22, 1.48, mz * 1.27);
    }
    // the Haradrim: three small token figures in scarlet with gold helms, one with a spear
    const TOK = [[-0.62, 0.55], [0.58, 0.1], [-0.15, -0.75]];
    TOK.forEach(([x, z], i) => {
      rig.piece(tower, cyl(0.26, 0.32, 1.5, 5), C.tokenRed, x, 0.88, z);
      rig.ball(tower, ball(5, 3), C.tokenSkin, 0.22, x, 1.8, z + 0.02);
      rig.piece(tower, new THREE.SphereGeometry(1, 6, 2, 0, TAU, 0, Math.PI * 0.55), C.gold, x, 1.86, z + 0.02, { s: 0.25 });
      if (i === 1) {
        rig.limb(tower, V(x + 0.34, 0.4, z + 0.1), V(x + 0.34, 3.0, z + 0.1), 0.035, 0.035, C.wood2, 4, true);
        rig.piece(tower, new THREE.ConeGeometry(0.08, 0.32, 4), C.iron, x + 0.34, 3.15, z + 0.1);
      }
    });
    const banners = [];
    for (const sx of [1, -1]) {
      const px = sx * 1.22, pz = -1.27;
      rig.limb(tower, V(px, 1.2, pz), V(px, 3.75, pz), 0.06, 0.05, C.wood2, 5, true);
      rig.ball(tower, ball(5, 3), C.gold, 0.12, px, 3.82, pz);
      const bn = rig.node(tower, px, 3.62, pz);
      rig.piece(bn, sheet([[0, 0, 0], [0, 0, -1.5], [0, -0.42, -1.15], [0, -0.85, -1.5], [0, -0.85, 0]]), C.banner, 0, 0, 0);
      banners.push(bn);
    }
    f.tower = tower; f.banners = banners;

    // the head: a big dome, a red-and-gold brow cloth, dot eyes, great ears, two long upturned tusks banded in gold
    const head = rig.node(body, 0, 2.35, 3.25);
    rig.ball(head, ball(7, 6), C.hide, 1, 0, 0.25, 0.35, [1.2, 1.35, 1.15]);
    rig.ball(head, ball(6, 3), C.red, 1, 0, 0.72, 1.3, [0.62, 0.62, 0.18], [-0.42, 0, 0]);
    rig.piece(head, cyl(0.17, 0.17, 0.07, 6), C.gold, 0, 0.73, 1.47, { r: [Math.PI / 2 - 0.42, 0, 0] });
    rig.box(head, C.gold, 1.2, 0.1, 0.1, 0, 0.18, 1.32, [-0.2, 0, 0]);
    const eyes = rig.node(head, 0, 0, 0);
    for (const sx of [1, -1]) rig.ball(eyes, ball(5, 3), C.eye, 0.13, sx * 0.86, 0.32, 1.1);
    const ears = [];
    for (const sx of [1, -1]) {
      const ear = rig.node(head, sx * 1.12, 0.45, 0.05);
      rig.piece(ear, sheet([[0, -0.3, 0.12], [0, 0.6, 0.1], [0, 0.95, -0.5], [0, 0.6, -1.4], [0, -0.3, -1.75], [0, -1.3, -1.4], [0, -1.7, -0.7], [0, -1.25, 0.02]]), C.ear, 0, 0, 0);
      ears.push(ear);
    }
    const tusk = (sx, lower) => {
      const sp = lower
        ? [V(sx * 0.6, -0.95, 0.95), V(sx * 0.68, -1.75, 1.35), V(sx * 0.74, -2.25, 1.95), V(sx * 0.7, -2.3, 2.45)]
        : [V(sx * 0.78, -0.72, 0.95), V(sx * 0.86, -1.35, 1.55), V(sx * 0.9, -1.7, 2.25), V(sx * 0.86, -1.6, 2.95), V(sx * 0.76, -1.2, 3.4)];
      const rr = lower ? [0.15, 0.13, 0.1, 0.07] : [0.22, 0.2, 0.17, 0.13, 0.085];
      rig.geo(head, window.Blocky.sweep(sp, rr, 5, 0), C.tusk);
      const e = sp[sp.length - 1];
      rig.ball(head, ball(4, 2), C.tusk, rr[rr.length - 1], e.x, e.y, e.z);
      if (!lower) {
        const a = sp[1].clone().lerp(sp[2], 0.05), b = sp[1].clone().lerp(sp[2], 0.2);
        rig.limb(head, a, b, 0.225, 0.215, C.gold, 6, true);
      }
    };
    for (const sx of [1, -1]) { tusk(sx, false); if (spec.tusks === 4) tusk(sx, true); }
    // the trunk: five segments that hang, swing and curl, with balls at the joints
    const TL = [0.9, 0.85, 0.78, 0.7, 0.62], TR = [0.5, 0.43, 0.36, 0.3, 0.24, 0.18], trunk = [];
    let tp = head, ty = -0.55, tz = 1.2;
    for (let i = 0; i < 5; i++) {
      const n = rig.node(tp, 0, i === 0 ? ty : -TL[i - 1], i === 0 ? tz : 0);
      rig.limb(n, V(0, i === 0 ? 0.25 : 0.06, 0), V(0, -TL[i], 0), TR[i], TR[i + 1], C.hide, 6, true);
      if (i > 0) rig.ball(n, ball(5, 3), C.hide, TR[i] * 0.92, 0, 0, 0);
      trunk.push(n); tp = n;
    }
    rig.ball(trunk[4], ball(5, 3), C.hide2, TR[5] * 1.1, 0, -TL[4], 0);
    // legs: pillars with round feet and three pale toenails in front
    quadLegs(rig, f, Q, 1.15, (leg, knee, hind) => {
      rig.limb(leg, V(0, 0.6, 0), V(0, -Q.L / 2, 0), 0.68, 0.6, C.hide, 6, true);
      rig.ball(knee, ball(6, 3), C.hide, 0.55, 0, 0, 0);
      rig.limb(knee, V(0, 0.15, 0), V(0, -Q.L / 2 + 0.3, 0), 0.6, 0.56, C.hide, 6, true);
      rig.piece(knee, cyl(0.6, 0.66, 0.32, 6, false, Math.PI / 6), C.hide2, 0, -Q.L / 2 + 0.16, 0);
      if (!hind) for (const a of [-0.55, 0, 0.55]) rig.ball(knee, ball(4, 2), C.nail, 0.13, Math.sin(a) * 0.6, -Q.L / 2 + 0.11, Math.cos(a) * 0.6, [1, 0.8, 0.6], [0, a, 0]);
    });
    const tail = rig.node(body, 0, 2.3, -3.45);
    rig.limb(tail, V(0, 0, 0.1), V(0, -1.6, -0.3), 0.13, 0.07, C.hide, 5, true);
    rig.lock(tail, V(0, -1.5, -0.28), V(0, -2.0, -0.36), 0.14, C.tail, 0, 0.8, 4);

    f.eyes = eyes; f.head = head; f.ears = ears; f.trunk = trunk; f.tail = tail;
    f.H = 9.3; f.shadeH = 7.0; f.shadowR = 4.6;
    f.headTop = () => tower.localToWorld(V(0, 1.7, 0));
    const legsPose = quadPose(f, Q);
    f.pose = (p) => {
      const d = D(), dl = (k) => p[k] - d[k];
      legsPose(p);
      head.rotation.set(dl('at0') + dl('hx'), dl('hy'), dl('hz'));
      for (let i = 0; i < 2; i++) ears[i].rotation.set(0, -(i ? -1 : 1) * (0.32 + dl('ao' + i)), 0);
      const up = clamp(dl('lo1'), -0.2, 1.2), sw = dl('lo0');
      // raised, the trunk swings forward from the root and curls up at the tip
      const RAISE = [-1.55, -0.55, -0.4, -0.35, -0.3];
      for (let i = 0; i < 5; i++) trunk[i].rotation.set(TRUNK_REST[i] + RAISE[i] * up, 0, i === 0 ? sw : sw * 0.25);
      tail.rotation.set(-dl('lo0') * 0 + 0.15 + (p.wk || 0) * 0.05, 0, dl('at1'));
      const fl = dl('gnd');
      banners[0].rotation.set(0, 0.25 * Math.sin(fl * 3.1), 0);
      banners[1].rotation.set(0, 0.25 * Math.sin(fl * 3.1 + 1.3), 0);
    };
    f.base = P();
    f.gaits = {
      walk: quadGait(f, Q, { off: [0, 0.5, 0.25, 0.75], duty: 0.7, stride: 2.8, speed: 1.0, lift: 0.3, dip: 0.03 }, (p, w, amt) => {
        p.roll += 0.03 * amt * Math.cos(w); p.at0 += 0.04 * amt * Math.sin(2 * w + 1); p.hy += 0.05 * amt * Math.sin(w);
        p.lo0 += 0.18 * amt * Math.sin(w + 0.6); p.lo1 += 0.06 * amt * Math.sin(2 * w);
        p.ao0 += 0.12 * amt * Math.sin(w * 0.5); p.ao1 += 0.12 * amt * Math.sin(w * 0.5 + 1.3);
        p.at1 += 0.2 * amt * Math.sin(w + 1); p.gnd += w * 0.35;
      }),
    };
    f.gait = f.gaits.walk.gait; f.stride = f.gaits.walk.stride;
    f.follow = window.Motion.lag({ hx: 0.35, hy: 0.5, hz: 0.35, at0: 0.4, at1: 0.4, lo0: 0.35, lo1: 0.3, ao0: 0.25, ao1: 0.25,
      af0: 1e-4, af1: 1e-4, e0: 1e-4, e1: 1e-4, lean: 1e-4, twist: 1e-4, roll: 1e-4 });
    finishBeast(f, rig, start, 0.22);
    return f;
  }
  // banners flutter with time; ears fan; the trunk sways
  const muLife = (p, t, seed) => {
    p.gnd += t * 1.1 + seed;
    p.ao0 += 0.1 + 0.12 * Math.sin(t * 0.9 + seed); p.ao1 += 0.1 + 0.12 * Math.sin(t * 0.9 + seed + 0.7);
    p.lo0 += 0.12 * Math.sin(t * 0.5 + seed); p.lo1 += 0.05 + 0.05 * Math.sin(t * 0.37 + seed);
    p.at1 += 0.25 * Math.sin(t * 1.3 + seed);
    return p;
  };
  const animMumak = {
    stand(t, seed) {
      seed = seed || 0;
      const p = muLife(P(), t, seed);
      p.y += 0.01 * Math.sin(t * 0.9 + seed);
      p.hy += 0.12 * Math.sin(t * 0.13 + seed) ;
      p.at0 += 0.04 * Math.sin(t * 0.21 + seed * 2);
      return p;
    },
    // rocking from side to side on the spot, as elephants do, the trunk and ears swinging with it
    sway(t, seed) {
      seed = seed || 0;
      const p = animMumak.stand(t, seed), s = Math.sin(t * 1.1 + seed);
      p.roll += 0.03 * s; p.hy += 0.1 * s; p.lo0 += 0.25 * Math.sin(t * 1.1 + seed - 0.6); p.hz -= 0.03 * s;
      return p;
    },
    // the tap moment, u 0..1 over 4.5 s: head up, ears out, the trunk raised high and curled, and down again
    trunk(u, seed) {
      u = clamp(u, 0, 1);
      const p = animMumak.stand(u * 4.5, seed || 0), w = win(u, 0.02, 1, 0.3), hold = win(u, 0.25, 0.8, 0.1);
      p.lo1 += 1.0 * w; p.lo0 *= 1 - w;
      p.at0 -= 0.22 * w; p.hx -= 0.08 * w;
      p.ao0 += 0.45 * w; p.ao1 += 0.45 * w;
      p.lo1 += 0.08 * hold * Math.sin(u * TAU * 3);
      p.lean -= 0.03 * w;
      return p;
    },
  };

  // ======================================================================================================
  // the fell beast
  // ======================================================================================================
  const FB = { body: 0x454050, chest: 0x554f5e, head: 0x625b6c, beak: 0xa69a88, horn: 0xbcae96, wing: 0x5c3d50, crest: 0x6a4458,
    eye: 0x17121a, toe: 0x3e3a44, claw: 0xb4a690 };
  const FB_TH = 1.0, FB_SH = 0.95, FB_FT = 0.1, FB_HIP = FB_TH + FB_SH + FB_FT;
  const FB_STAND = { af1: 1, lf0: 0.35, lf1: 0.35, k0: 0.7, k1: 0.7, lean: -0.08, at0: 0.3, lo1: 0.35, hx: -0.05, lo0: -0.15 };
  function makeFellBeast(kit, rig, spec) {
    const C = Object.assign({}, FB, spec.col || {}), ball = kit.ball, start = rig.pieces.length;
    const root = rig.node(null, 0, 0, 0);
    root.rotation.order = 'YXZ';
    const place = rig.node(root, 0, 0, 0), hips = rig.node(place, 0, FB_HIP, 0), body = rig.node(hips, 0, 0, 0);
    const f = { kind: 'fellBeast', rig, root, place, hips, body, legs: [], knees: [], feet: [], wings: [], wrists: [] };
    // the body: a long egg, a deeper chest
    rig.ball(body, ball(8, 6), C.body, 1, 0, 0.45, 0.4, [0.85, 0.9, 1.55]);
    rig.ball(body, ball(6, 5), C.chest, 1, 0, 0.55, 1.35, [0.74, 0.84, 0.76]);
    f.seat = rig.node(body, 0, 1.32, 0.85);
    // the neck: three segments rising forward, with balls at the joints
    const NS = V(0, 0.6, 0.78), neck = [];
    let np = body, npos = V(0, 1.05, 1.8);
    const NR = [0.42, 0.36, 0.31, 0.27];
    for (let i = 0; i < 3; i++) {
      const n = rig.node(np, i === 0 ? npos.x : NS.x, i === 0 ? npos.y : NS.y, i === 0 ? npos.z : NS.z);
      rig.limb(n, NS.clone().multiplyScalar(-0.12), NS, NR[i], NR[i + 1], C.body, 6, true);
      if (i > 0) rig.ball(n, ball(6, 4), C.body, NR[i], 0, 0, 0);
      neck.push(n); np = n;
    }
    neck[0].rotation.order = 'YXZ';   // (integration: the curl as it lies down turns the whole neck about the upright)
    // the head: a blunt wedge with a horn-coloured beak, a small crest swept back, dot eyes
    const head = rig.node(neck[2], NS.x, NS.y, NS.z);
    rig.ball(head, ball(7, 5), C.head, 1, 0, 0.05, 0.12, [0.46, 0.44, 0.62]);
    rig.limb(head, V(0, -0.06, 0.55), V(0, -0.2, 1.18), 0.27, 0.14, C.beak, 6, false, 0.85);
    rig.ball(head, ball(5, 3), C.beak, 0.14, 0, -0.2, 1.18, [1, 0.85, 0.8]);
    rig.lock(head, V(0, 0.33, -0.05), V(0, 0.6, -0.85), 0.14, C.crest, 0, 0.5, 4);
    const eyes = rig.node(head, 0, 0, 0), lid = rig.node(eyes, 0, 0.13, 0.4);
    for (const sx of [1, -1]) rig.ball(lid, ball(5, 3), C.eye, 0.085, sx * 0.33, 0.02, 0.08);
    // the tail: two tapering segments
    const tail = rig.node(body, 0, 0.42, -1.05), tail2 = rig.node(tail, 0, -0.25, -1.6);
    rig.limb(tail, V(0, 0, 0.15), V(0, -0.25, -1.6), 0.34, 0.18, C.body, 6, true);
    rig.limb(tail2, V(0, 0, 0.05), V(0, -0.1, -1.6), 0.18, 0.06, C.body, 5, false);
    // the legs: strong thighs, three blunt toes with pale claws and one behind
    for (const sx of [1, -1]) {
      const leg = rig.node(hips, sx * 0.5, 0, -0.05), knee = rig.node(leg, 0, -FB_TH, 0), foot = rig.node(knee, 0, -FB_SH, 0);
      rig.limb(leg, V(0, 0.25, 0), V(0, -FB_TH, 0), 0.33, 0.21, C.body, 6, true);
      rig.ball(knee, ball(5, 4), C.body, 0.2, 0, 0, 0);
      rig.limb(knee, V(0, 0, 0), V(0, -FB_SH, 0), 0.19, 0.14, C.toe, 5, true);
      for (const [tx, tz] of [[0.26, 0.48], [0, 0.56], [-0.26, 0.48], [0, -0.32]]) {
        rig.limb(foot, V(0, -0.02, 0), V(tx, -FB_FT + 0.04, tz), 0.11, 0.065, C.toe, 4, true);
        rig.ball(foot, ball(4, 2), C.claw, 0.07, tx * 1.08, -FB_FT + 0.04, tz * 1.08);
      }
      f.legs.push(leg); f.knees.push(knee); f.feet.push(foot);
    }
    // the wings: an arm to the wrist, three long horned fingers, membranes between them and back to the flank
    const SH = [0.62, 1.12, 1.2], ARM = 2.1, FING = [[3.9, -0.55], [2.7, -2.0], [1.1, -2.6]];
    for (const sx of [1, -1]) {
      const shoulder = rig.node(body, sx * SH[0], SH[1], SH[2]), wrist = rig.node(shoulder, sx * ARM, 0, -0.1);
      rig.ball(shoulder, ball(6, 4), C.body, 0.3, 0, 0, 0);
      rig.limb(shoulder, V(0, 0, 0), V(sx * ARM, 0, -0.1), 0.2, 0.13, C.body, 5, true);
      rig.ball(wrist, ball(5, 3), C.horn, 0.17, 0, 0, 0);
      rig.limb(wrist, V(0, 0, 0), V(sx * 0.08, 0.05, 0.42), 0.08, 0.025, C.horn, 4, false);
      for (const [fx, fz] of FING) rig.limb(wrist, V(0, 0, 0), V(sx * fx, 0, fz), 0.09, 0.04, C.horn, 4, true);
      const S12 = [sx * 3.0, 0, -1.35], S23 = [sx * 1.75, 0, -2.2];
      rig.piece(wrist, sheet([[0, 0, 0.06], [sx * FING[0][0], 0, FING[0][1]], S12, [sx * FING[1][0], 0, FING[1][1]], S23, [sx * FING[2][0], 0, FING[2][1]]]), C.wing, 0, 0, 0);
      // the inner membrane, from the shoulder along the arm to the last finger and back to the flank
      const W = [sx * ARM, 0, -0.1], F3 = [W[0] + sx * FING[2][0], 0, W[2] + FING[2][1]];
      const Dm = [sx * 1.55, -0.05, -2.35], E = [sx * -0.04, -0.75, -2.05];
      const skin = (x, y, z) => {
        const lx = Math.abs(x) - SH[0];
        if (lx > 1.9) return [[wrist, 1]];
        if (lx > 1.2) return [[shoulder, 0.5], [wrist, 0.5]];
        if (z < -0.6) return [[body, 1]];
        return [[shoulder, 1]];
      };
      rig.piece(shoulder, sheet([[0, 0, 0.12], [W[0], 0, W[2] + 0.06], F3, Dm, E]), C.wing, 0, 0, 0, { skin });
      f.wings.push(shoulder); f.wrists.push(wrist);
    }

    f.eyes = eyes; f.lid = lid; f.head = head; f.neck = neck; f.tail = tail; f.tail2 = tail2;
    f.H = 5.3; f.shadeH = 5.3; f.shadowR = 3.0;
    f.headTop = () => head.localToWorld(V(0, 0.5, 0.2));

    // the folded wing: the arm up and back beside the body with the wrist high, the hand folded down and back along
    // the flank, the fingers closed together
    const qFoldS = [], qFoldW = [], qFlat = [], qT = new THREE.Quaternion(), eT = new THREE.Euler();
    const F = spec.fold || {};
    for (const sx of [1, -1]) {
      const X = V(sx * (F.ax !== undefined ? F.ax : 0.3), F.ay !== undefined ? F.ay : 0.62, F.az !== undefined ? F.az : -0.72).normalize();
      const n = V(-sx, 0, 0), Y = n.clone().addScaledVector(X, -n.dot(X)).normalize();
      // local +x is the arm for the left wing; for the right the arm is local -x
      const Xl = sx > 0 ? X : X.clone().negate(), Yl = Y, Zl = V(0, 0, 0).crossVectors(Xl, Yl);
      qFoldS.push(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xl, Yl, Zl)));
      qFoldW.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(F.wx || 0, sx * (F.wb !== undefined ? F.wb : 1.6), sx * (F.wz || 0))));
      // lying: the arm swept back and a little down, the membrane flat, so the folded wing lies along the ground
      // beside the body (the hand then folds back about the upright, along the arm)
      qFlat.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sx * 1.05, -sx * 0.12)));
    }
    const pose = (p) => {
      const d = D(), dl = (k) => p[k] - d[k];
      const legH = (a, k) => FB_TH * Math.cos(a) + FB_SH * Math.cos(a - k) + FB_FT;
      const gnd = clamp(p.gnd, 0, 1), gH = Math.max(legH(p.lf0 - d.lf0, p.k0 - d.k0), legH(p.lf1 - d.lf1, p.k1 - d.k1));
      hips.position.y = lerp(FB_HIP, gH, gnd) + dl('y');
      body.rotation.set(dl('lean'), dl('twist'), dl('roll'));
      for (let i = 0; i < 2; i++) {
        const lf = dl('lf' + i), k = dl('k' + i);
        f.legs[i].rotation.x = -lf; f.knees[i].rotation.x = k;
        f.feet[i].rotation.x = lf - k + (1 - gnd) * 0.9;
      }
      // at0 lowers the whole neck, lo1 curls it (up at the base, down at the head), e1 lays it along the ground
      const at0 = dl('at0'), cur = dl('lo1'), lay = clamp(dl('e1'), 0, 1);
      // (integration) laid down, the neck swings round to lie back along its left flank (CURL), not straight ahead
      neck[0].rotation.set(-0.3 + 0.35 * at0 - 0.15 * cur + 2.25 * lay, 0.3 * dl('hy') + CURL * lay, 0);
      neck[1].rotation.set(0.05 + 0.35 * at0 + 0.1 * cur - 1.04 * lay, 0.3 * dl('hy'), 0);
      neck[2].rotation.set(0.25 + 0.3 * at0 + 0.25 * cur - 0.13 * lay, 0.2 * dl('hy'), 0);
      head.rotation.set(dl('hx'), 0.2 * dl('hy'), dl('hz'));
      tail.rotation.set(-dl('lo0'), dl('at1'), 0); tail2.rotation.set(-0.6 * dl('lo0'), 0.8 * dl('at1'), 0);
      const fold = clamp(dl('af1'), 0, 1), flap = dl('af0'), bend = dl('e0'), sweep = dl('ao0');
      // (integration) lying: the eyes' lid (ao1) also lays the folded wings down flat along the flanks
      const flat = clamp(dl('ao1'), 0, 1);
      for (let i = 0; i < 2; i++) {
        const sx = i === 0 ? 1 : -1;
        f.wings[i].quaternion.setFromEuler(eT.set(0, sx * sweep, sx * flap)).slerp(qFoldS[i], fold);
        if (flat > 0) f.wings[i].quaternion.slerp(qFlat[i], flat);
        qT.setFromEuler(eT.set(F.wx || 0, sx * ((F.wb !== undefined ? F.wb : 1.6) - 0.5 * lay), sx * (F.wz || 0)));
        f.wrists[i].quaternion.setFromEuler(eT.set(0, 0, -sx * bend)).slerp(qT, fold);
        f.wrists[i].scale.set(1, 1, 1 - 0.62 * fold);
      }
      lid.scale.y = 1 - 0.9 * clamp(dl('ao1'), 0, 1);
    };
    f.pose = pose;
    f.base = rel(FB_STAND);
    // a stalking two-legged walk, wings folded (for short steps on the ground; it flies to go anywhere)
    f.stride = 1.5;
    f.gait = (ph, amt, base) => {
      const M = window.Motion, p = P(Object.assign({}, f.base, base || {}));
      const g = M.gait(ph, amt, 0.32, 0);
      p.lf0 += g.lf0; p.lf1 += g.lf1; p.k0 += g.k0 * 0.8; p.k1 += g.k1 * 0.8;
      p.roll += 0.04 * amt * Math.cos(ph); p.hx += 0.06 * amt * Math.sin(2 * ph); p.at0 += 0.05 * amt * Math.sin(2 * ph + 0.5);
      p.at1 += 0.12 * amt * Math.sin(ph);
      p.wk = amt;
      return p;
    };
    f.follow = window.Motion.lag({ hx: 0.3, hy: 0.45, hz: 0.3, at0: 0.35, lo1: 0.3, at1: 0.4, lo0: 0.35, af0: 0.06, e0: 0.08, af1: 0.12,
      ao0: 0.1, lean: 0.15, roll: 0.2, twist: 0.15, k0: 1e-4, k1: 1e-4 });
    finishBeast(f, rig, start, 0.26);
    return f;
  }
  let CURL = 1.9;
  window.__fellCurl = (v) => { CURL = v; };
  const FB_FLY = { af1: 0, gnd: -1, lf0: -1.1, lf1: -1.1, k0: 0.5, k1: 0.5, at0: 0.9, hx: -0.75, lo1: -0.3, lo0: 0.15, lean: 0.05 };
  const animFell = {
    stand(t, seed) {
      seed = seed || 0;
      const p = P(rel(FB_STAND)), br = Math.sin(t * 0.9 + seed);
      p.lean += 0.012 * br; p.y += 0.012 * br;
      p.hy += 0.4 * Math.sin(t * 0.17 + seed) * Math.sin(t * 0.11 + seed * 2);
      p.at0 += 0.06 * Math.sin(t * 0.23 + seed * 3); p.hx += 0.05 * Math.sin(t * 0.31 + seed);
      p.at1 += 0.12 * Math.sin(t * 0.5 + seed);
      // a shuffle of the wings now and then
      const T = 8, n = Math.floor((t + seed * 5) / T), w = win((t + seed * 5) - n * T - hash(n, seed) * 4, 0, 1.6, 0.5);
      p.af1 -= 0.12 * w; p.af0 += 0.1 * w;
      return p;
    },
    fly(t, seed) {
      const p = P(rel(FB_FLY)), w = (t / 2.4 + (seed || 0) * 0.37) * TAU;
      p.af0 += 0.12 + 0.62 * Math.sin(w);
      p.e0 += 0.1 + 0.32 * Math.sin(w - 1.0);
      p.ao0 += 0.08 - 0.1 * Math.sin(w + 0.4);
      p.y += -0.18 * Math.sin(w);
      p.lean += 0.03 * Math.sin(w + 1);
      p.hx -= 0.04 * Math.sin(w + 0.6); p.at0 += 0.04 * Math.sin(w - 0.5);
      p.lo0 += 0.06 * Math.sin(w - 0.8); p.at1 += 0.08 * Math.sin(t * 0.7 + (seed || 0));
      return p;
    },
    glide(t, seed) {
      seed = seed || 0;
      const p = P(rel(FB_FLY));
      p.af0 += 0.1 + 0.03 * Math.sin(t * 1.1 + seed); p.e0 -= 0.05; p.ao0 += 0.05;
      p.roll += 0.1 * Math.sin(t * 0.5 + seed); p.hy += 0.15 * Math.sin(t * 0.4 + seed * 2);
      p.at1 += 0.1 * Math.sin(t * 0.6 + seed);
      return p;
    },
    // u 0..1 over 4.5 s: down from `from` metres, a flare, touchdown at 0.72, wings folding
    land(u, seed, from) {
      u = clamp(u, 0, 1);
      const h = from === undefined ? 6 : from;
      const G = animFell.glide(u * 4.5, seed || 0), S = animFell.stand(u * 4.5, seed || 0);
      const flare = win(u, 0.42, 0.86, 0.12), down = smooth((u - 0.62) / 0.12), fold = smooth((u - 0.74) / 0.24);
      const p = window.FigureKit.mix(G, S, down);
      // the descent: steep at first, levelling into the flare
      p.y += h * (1 - smooth(u / 0.72)) * (1 - down);
      p.af0 += 0.9 * flare; p.ao0 -= 0.35 * flare; p.e0 -= 0.25 * flare;
      p.lean -= 0.45 * flare; p.at0 -= 0.45 * flare; p.hx += 0.2 * flare;
      p.lf0 += 1.35 * smooth((u - 0.4) / 0.25) * (1 - down) ; p.lf1 += 1.35 * smooth((u - 0.4) / 0.25) * (1 - down);
      p.af1 = D().af1 + fold;
      p.af0 += 0.45 * Math.sin(Math.PI * fold);
      p.k0 += 0.25 * win(u, 0.66, 0.9, 0.08); p.k1 += 0.25 * win(u, 0.66, 0.9, 0.08);
      return p;
    },
    fold(u, seed) {
      const S = animFell.stand(u * 2, seed || 0), k = smooth(u);
      S.af1 = D().af1 + k; S.af0 += 0.45 * (1 - k) * Math.sin(Math.PI * Math.min(1, u * 1.3));
      return S;
    },
    // u 0..1 over 3 s: rears back, wings half open and raised, and settles
    rear(u, seed) {
      const p = animFell.stand(u * 3, seed || 0), w = win(u, 0, 1, 0.3);
      p.lean -= 0.38 * w; p.at0 -= 0.3 * w; p.hx += 0.2 * w; p.lo1 -= 0.2 * w;
      p.af1 -= 0.7 * w; p.af0 += 1.0 * w; p.ao0 -= 0.25 * w; p.e0 -= 0.2 * w;
      p.lf0 -= 0.15 * w; p.lf1 -= 0.15 * w; p.k0 -= 0.1 * w; p.k1 -= 0.1 * w;
      p.lo0 -= 0.2 * w;
      return p;
    },
    // u 0..1 over 4.5 s: the gentle fall. A sway, then it sinks onto its belly, the neck laid along the ground, the
    // wings folded, the eyes closed; no wound, and it lies still
    fall(u, seed) {
      u = clamp(u, 0, 1);
      const p = window.FigureKit.mix(animFell.stand(u * 4.5, seed || 0), P(rel(FB_STAND)), smooth(u / 0.4)), sway = win(u, 0, 0.32, 0.12), sink = smooth((u - 0.18) / 0.55);
      p.hx -= 0.25 * sway; p.at0 -= 0.25 * sway; p.roll += 0.06 * sway * Math.sin(u * 30);
      p.lf0 = lerp(p.lf0, D().lf0 + 1.3, sink); p.lf1 = lerp(p.lf1, D().lf1 + 1.3, sink);
      p.k0 = lerp(p.k0, D().k0 + 2.55, sink); p.k1 = lerp(p.k1, D().k1 + 2.55, sink);
      p.lean = lerp(p.lean, D().lean + 0.06, sink);
      p.roll = lerp(p.roll, D().roll + 0.1, smooth((u - 0.4) / 0.4));
      p.y -= 0.1 * sink;
      const neckDown = smooth((u - 0.35) / 0.5);
      p.at0 = lerp(p.at0, D().at0, neckDown); p.lo1 = lerp(p.lo1, D().lo1, neckDown); p.e1 = D().e1 + neckDown;
      // (integration) the neck curls round to the beast's side as it lies down, the head resting by its shoulder,
      // instead of lying stretched out straight ahead
      p.hx = lerp(p.hx, D().hx - 0.85, neckDown); p.hz = lerp(p.hz, D().hz + 0.45, neckDown); p.hy = lerp(p.hy, D().hy, neckDown);
      p.af1 = D().af1 + 1; p.af0 = lerp(p.af0, D().af0 - 0.1, sink);
      p.lo0 = lerp(p.lo0, D().lo0 - 0.35, sink); p.at1 = lerp(p.at1, D().at1 + 0.3, sink);
      p.ao1 = D().ao1 + smooth((u - 0.6) / 0.3);
      return p;
    },
    down() { return animFell.fall(1, 0); },
  };

  // ======================================================================================================
  const MAKERS = { troll: makeTroll, grondBeast: makeGrondBeast, mumak: makeMumak, fellBeast: makeFellBeast };
  function make(kit, rig, spec) {
    spec = spec || {};
    const m = MAKERS[spec.kind || 'troll'];
    if (!m) throw new Error('beasts: no kind ' + spec.kind);
    return m(kit, rig, spec);
  }
  const anim = { troll: animTroll, grondBeast: animGrondBeast, mumak: animMumak, fellBeast: animFell };
  const dur = { troll: { swing: 4, scratch: 3.5 }, grondBeast: {}, mumak: { trunk: 4.5 }, fellBeast: { land: 4.5, fold: 2, rear: 3, fall: 4.5 } };

  // ---------- the character sheet ----------
  const PERIOD = { troll: { haul: 2.6 }, fellBeast: { fly: 2.4, glide: 6 }, mumak: { sway: TAU / 1.1 }, grondBeast: { strain: 2.2 } };
  const NAMES = { troll: 'A mountain-troll', grondBeast: 'A beast of Grond', mumak: 'A mûmak', fellBeast: 'The fell beast', lineup: 'The great beasts, with a man for scale' };
  const NOTES = {
    troll: 'works Grond · walk, haul, swing, scratch (&anim=)',
    grondBeast: 'draws Grond (our guess: the book doesn\'t say what kind) · walk, pull, strain',
    mumak: 'war-tower and trappings from a fan source, to check · stand, sway, walk, trunk',
    fellBeast: 'no teeth, no wound · fly, glide, land, fold, rear, fall, down',
    lineup: 'a man, a troll, a beast of Grond, a mûmak, the fell beast',
  };
  // framing for the sheet: H sets the camera (it isn't the beast's height), zoom scales the beast, drop lowers it
  const SHEET = {
    troll: { turn: { H: 5.2 }, face: { H: 1.7, zoom: 0.42, drop: 0.25 }, walk: { zoom: 0.42 }, pose: { H: 4.6 } },
    grondBeast: { turn: { H: 6.4 }, face: { H: 1.7, zoom: 0.42, drop: -0.5, back: 0.35 }, walk: { zoom: 0.5 }, pose: { H: 4.4 } },
    mumak: { turn: { H: 15 }, face: { H: 1.7, zoom: 0.2, drop: -0.2, back: 0.65 }, walk: { zoom: 0.2 }, pose: { H: 11 } },
    fellBeast: { turn: { H: 13 }, face: { H: 1.7, zoom: 0.25, drop: -0.15, back: 1.0 }, walk: { zoom: 0.3 }, pose: { H: 9 } },
  };

  function lineup(ctx, B, kit, rig) {
    const man = B.make(kit, rig, { preset: 'man', col: { mantle: 0x3e7a3a, robe: 0xd8c9a8 } });
    const ms = [
      { f: make(kit, rig, { kind: 'fellBeast' }), x: -9.6, z: -1.5, yaw: 0.6, a: 'stand' },
      { f: make(kit, rig, { kind: 'mumak' }), x: -1.6, z: -2.5, yaw: 0.75, a: 'stand' },
      { f: man, x: 3.4, z: 1.2, yaw: 0.2 },
      { f: make(kit, rig, { kind: 'troll' }), x: 5.6, z: 0.6, yaw: -0.3, a: 'stand' },
      { f: make(kit, rig, { kind: 'grondBeast' }), x: 10.0, z: -0.4, yaw: -0.9, a: 'stand' },
    ];
    const root = rig.node(null, 0, 0, 0);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x3c2d19, transparent: true, opacity: 0.18, depthWrite: false });
    const w = { root, H: 11, shadowR: 0.01, eyes: { scale: { y: 1 } }, members: ms, follow: (p) => p };
    w.afterBake = () => {
      for (const m of ms) {
        root.add(m.f.root);
        m.f.root.position.set(m.x, 0, m.z); m.f.root.rotation.y = m.yaw;
        const sh = new THREE.Mesh(new THREE.CircleGeometry(m.f.shadowR || 0.4, 20), shadowMat);
        sh.rotation.x = -Math.PI / 2; sh.position.set(m.x, 0.01, m.z); ctx.root.add(sh);
      }
    };
    w.pose = () => {
      const t = performance.now() / 1000;
      for (const m of ms) {
        if (m.a) m.f.pose(anim[m.f.kind][m.a](t, m.f.seed));
        else m.f.pose(window.Motion.life(t, 3, P(m.f.base), true));
        if (m.f.eyes) m.f.eyes.scale.y = window.Motion.blink(t, m.f.seed || 1);
      }
    };
    rig.figures.push(w);
    return w;
  }

  const self = window.CHARACTERS.beast = window.CHARACTERS.beasts = {
    name: 'The great beasts',
    note: '',
    make, anim, dur,
    build(ctx, B, kit, rig) {
      const q = new URLSearchParams(location.search), view = q.get('view') || 'turn', kind = q.get('kind') || 'troll';
      self.name = NAMES[kind] || kind; self.note = NOTES[kind] || '';
      if (kind === 'lineup') return lineup(ctx, B, kit, rig);
      const num = (k, v) => (q.get(k) !== null ? parseFloat(q.get(k)) : v);
      const fold = {};
      for (const k of ['ax', 'ay', 'az', 'wb', 'wx', 'wz']) if (q.get(k) !== null) fold[k] = parseFloat(q.get(k));
      const f = make(kit, rig, { kind, tusks: num('tusks', 2), fold });
      const S = Object.assign({ H: f.H, zoom: 1, drop: 0, back: 0 }, (SHEET[kind] || {})[view] || {});
      const zoom = num('zoom', S.zoom), yaw = num('yaw', 0);
      if (view !== 'walk') f.H = num('H', S.H);
      if (zoom !== 1 && view !== 'walk') self.note += ' · shown at ' + zoom + '×';
      if (view === 'walk') self.note += ' · shown at ' + zoom + '× to fit the walk';
      f.scale = zoom; f.stride *= zoom; f.shadowR *= zoom;
      const ab = f.afterBake;
      f.afterBake = () => {
        ab();
        f.root.scale.setScalar(zoom);
        f.place.position.set(0, -num('drop', S.drop) / zoom, -num('back', S.back) / zoom);
        f.place.rotation.y = yaw;
      };
      (window.__beasts = window.__beasts || []).push(f);
      const an = q.get('anim'), u0 = parseFloat(q.get('u')), ph0 = parseFloat(q.get('ph'));
      if (view !== 'walk') {
        const A = anim[kind], lag = f.follow, M = dur[kind];
        f.follow = () => {
          const t = performance.now() / 1000;
          let p;
          if (an && f.gaits && f.gaits[an]) { const G = f.gaits[an]; p = G.gait(isNaN(ph0) ? t * G.speed / G.stride * TAU : ph0 * TAU, 1); }
          else if (an === 'walk') p = f.gait(isNaN(ph0) ? t / 1.6 * TAU : ph0 * TAU, 1);
          else if (an && M[an]) p = A[an](isNaN(u0) ? clamp((t % (M[an] + 1.5)) / M[an], 0, 1) : u0, f.seed);
          else if (an && A[an]) p = A[an](isNaN(ph0) ? t : ph0 * ((PERIOD[kind] || {})[an] || 1), f.seed);
          else p = A.stand(t, f.seed);
          return isNaN(u0) && isNaN(ph0) ? lag(p) : p;
        };
      }
      return f;
    },
    poses: {},
  };
})();
