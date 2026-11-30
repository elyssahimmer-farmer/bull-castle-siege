// carpenter.js: a Lion carpenter for the long siege (DESIGN §6, §7, §9 rows 250–275 and 385–455; research §17c).
// He comes over the hill beside the carts of timbers on day two and raises the great trebuchet (T3): pegs the frame
// together, then fills its box with earth by the basket. On the night he works on T1 by lantern. Research §17c: the
// counterweight hopper is "full of earth", filled on site; the joints are wooden pegs and wedges (Nykøbing).
// He is the family-approved engineer (CHARACTERS.engineer.make: blue tunic, russet hood up, gloves), changed into a
// carpenter: a brown leather apron to the knee, a big wooden beetle (a mallet with an iron-hooped head) carried on
// his right shoulder, a hatchet through his belt on the back of his right hip, and brown hair with a short beard.
// Clothing is ours: the sources are silent on what siege carpenters wore.
//
// Needs characters/engineer.js loaded first (index.html's character list, and a script tag in character.html).
//   CHARACTERS.carpenter.build(ctx, B, kit, rig)        → the sheet's carpenter (&prop=basket, &rope=1 on the sheet)
//   CHARACTERS.carpenter.make(ctx, B, kit, rig, spec)   → spec: { prop: 'mallet' | 'basket' | 'none', rope: bool,
//     hair (hex), beard 'short' | 'none', tunic, hood (hex) }
//   f.base: the mallet (or the basket) on his right shoulder. f.gait (also CHARACTERS.carpenter.walk(f, ph, amt)): the
//   loose walk with that arm steady on the prop, so S.walk(pts, speed, f) walks with it (with the basket: carrying it).
//   f.prop('earth', k): how full the basket is, 0..1 (persists; set it to 0 once he has tipped it, 1 when refilled).
//   f.strike: where the mallet's face lands at the bottom of the swing, in the figure's own frame (+z ahead): put
//   the peg's top there.
// The props follow the pose, so they blend with it:
//   - mallet: on the shoulder; in both hands (hammer grip) once the left arm comes up (af0 over about 0.6) or the
//     right arm goes up (af1 over about 1.4).
//   - basket: on the shoulder while the right arm is out (ao1 over about 0.6); held in front in both hands as ao1
//     comes in. Tipping is the arms lowering forward, which tips its mouth forward.
// Motions (pure functions of time, for a Script's hold(dur, (s) => ({ pose: ... }))):
//   CHARACTERS.carpenter.hammer(f, t)       the slow two-handed swing onto a peg, a 2.6 s cycle, seamless; t any time
//   CHARACTERS.carpenter.tipBasket(f, s)    4.2 s, s in 0..4.2: lifts the basket off his shoulder, tips it forward
//                                            (1.6–3.0 s is the pour), shakes it, and puts it back on the shoulder
//   CHARACTERS.carpenter.moment(f, s)       the tap moment, 4.5 s: waves the mallet over his head (with the basket,
//                                            a wave of the free hand)
// Poses (static, add to f.base): shoulder, hammerUp, hammerHit, basket, basketHold, basketTip, wave.
// On the sheet: &anim=hammer|tip|moment|walk, &view=pose&pose=hammerHit, &prop=basket, &rope=0, &yaw=, &p=af1:2.
(function () {
  'use strict';
  window.CHARACTERS = window.CHARACTERS || {};
  const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const win = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));
  const C = { hair: 0x6e4529, apron: 0x6a4428, wood: 0xb08452, woodDark: 0x8a6440, hoop: 0x55555c, axeHandle: 0x7a5a3a,
    blade: 0x8c8e96, rope: 0xb48c56, wicker: 0xc9a362, wickerDark: 0x9c7a44, earth: 0x6e5236 };

  function rest(f) {
    for (const n of [f.torso, f.head, f.skirt].concat(f.legs, f.knees, f.arms, f.elbows, f.hands)) n.rotation.set(0, 0, 0);
    f.hips.position.y = f.hipY;
    f.root.updateMatrixWorld(true);
  }
  function dims(f) {
    const S = f.spec, headH = f.H / S.heads, R = headH / 2, shHalf = S.shoulder * headH / 2, waistR = shHalf * S.waist;
    return { R, shHalf, waistR, hemR: waistR * S.hem, chestR: shHalf * 0.92, tl: f.chinY - f.hipY, armR: Math.max(0.035, shHalf * 0.24) };
  }
  // where a prop sits relative to a hand in a reference pose: place(hands) gives its world position and the world
  // directions of its own +y and +z; returns the hand-local position and rotation
  const T1 = new THREE.Vector3();
  function grip(f, P, pose, hi, place) {
    f.pose(P(Object.assign({}, f.base, pose)));
    f.root.updateMatrixWorld(true);
    const h = f.hands.map((n) => n.localToWorld(V(0, -0.02, 0.02)));
    const { pos, y, z } = place(h);
    const yy = y.clone().normalize(), xx = V(0, 0, 0).crossVectors(yy, z).normalize(), zz = V(0, 0, 0).crossVectors(xx, yy);
    const m = new THREE.Matrix4().makeBasis(xx, yy, zz).setPosition(pos);
    m.premultiply(new THREE.Matrix4().copy(f.hands[hi].matrixWorld).invert());
    const p = V(0, 0, 0), q = new THREE.Quaternion(), s = V(0, 0, 0);
    m.decompose(p, q, s);
    rest(f);
    return { p, q };
  }

  // the leather apron: a bib from under the hood's cape to the belt, and a skirt to the knee, a little past the
  // tunic's hem, swaying with it
  function apron(rig, f) {
    const { waistR, hemR, chestR, tl } = dims(f), sk = f.spec.skirt, hipY = f.hipY, a = 0.78;
    rig.lathe(f.torso, [[chestR * 1.07, tl * 0.76], [chestR * 1.07, tl * 0.55], [waistR * 1.12, 0.0]], 2, C.apron, { phi0: -a, phiLen: 2 * a });
    rig.lathe(f.skirt, [[waistR * 1.14, 0.02], [waistR * 1.18, -0.06], [hemR * 1.08 + 0.012, -hipY * sk - 0.06]], 2, C.apron, { phi0: -a, phiLen: 2 * a });
  }
  // a hatchet through the belt on the back of the right hip, head up, blade out, handle down over the tunic
  function hatchet(rig, f) {
    const { waistR } = dims(f), sk = f.skirt, a = -PI * 0.78, ux = Math.sin(a), uz = Math.cos(a);
    const r0 = waistR * 1.2, r1 = waistR * 1.36;
    rig.limb(sk, V(ux * r0, 0.15, uz * r0), V(ux * r1, -0.2, uz * r1), 0.02, 0.018, C.axeHandle, 4, true);
    // the iron head: a blade out from the handle, its edge deeper than its neck
    const g = new THREE.CylinderGeometry(0.075, 0.035, 0.13, 4, 1);
    g.scale(1, 1, 0.3); g.rotateZ(-PI / 2); g.rotateY(a - PI / 2); g.translate(ux * (r0 + 0.07), 0.13, uz * (r0 + 0.07));
    rig.geo(sk, g, C.blade);
  }
  // the beetle: a long handle (+y from the grip) and a big iron-hooped wooden head across its end (along z)
  const MAL = { L: 0.56, head: [0.15, 0.15, 0.3] };
  function beetle(rig, nd) {
    const [w, h, d] = MAL.head;
    rig.limb(nd, V(0, -0.1, 0), V(0, MAL.L - h * 0.4, 0), 0.025, 0.027, C.woodDark, 5);
    rig.box(nd, C.wood, w, h, d, 0, MAL.L, 0);
    for (const s of [-1, 1]) rig.box(nd, C.hoop, w * 1.1, h * 1.1, 0.03, 0, MAL.L, s * d * 0.36);
  }
  // a wicker basket of earth: the outside, a dark rim, the inside wall and floor (so it reads empty), the earth heap
  const BAS = { r: 0.17, h: 0.27 };
  function basket(rig, nd) {
    const r = BAS.r, top = BAS.h * 0.5, bot = -BAS.h * 0.5;
    rig.lathe(nd, [[r, top - 0.03], [r * 0.95, top - 0.08], [r * 0.74, bot], [0.0001, bot]], 6, C.wicker);
    rig.lathe(nd, [[r * 1.06, top], [r * 1.06, top - 0.035]], 6, C.wickerDark);
    rig.lathe(nd, [[0.0001, bot + 0.03], [r * 0.68, bot + 0.03], [r * 0.92, top]], 6, C.wickerDark);
    const earth = rig.node(nd, 0, top - 0.02, 0);
    rig.lathe(earth, [[0.0001, 0.07], [r * 0.6, 0.05], [r * 0.98, 0.0]], 6, C.earth);
    return earth;
  }
  // a coil of rope over the left shoulder and across to the right hip, outside the cape, the bib and the belt
  // (a closed tube, its points picked round the body)
  function ropeCoil(rig, f) {
    const { shHalf, tl } = dims(f);
    const pts = [[0.33, 0.75, 0], [0.27, 0.63, 0.35], [0.08, 0.41, 0.375], [-0.16, 0.19, 0.34], [-0.345, 0.0, 0],
      [-0.16, 0.19, -0.33], [0.08, 0.41, -0.35], [0.27, 0.63, -0.33]];
    const k = shHalf / 0.33, sp = pts.map(([x, y, z]) => V(x * k, y * tl / 0.674, z * k));
    const n = sp.length, sides = 3, rr = 0.03, pos = [];
    const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    // two turns of the coil side by side, a little apart across the body
    for (const off of [-0.026, 0.026]) {
      const ring = [];
      for (let i = 0; i < n; i++) {
        const t = V(0, 0, 0).subVectors(sp[(i + 1) % n], sp[(i - 1 + n) % n]).normalize();
        const out = sp[i].clone().setY(0).normalize();     // out from the body's axis
        const u = out.clone().addScaledVector(t, -out.dot(t)).normalize(), w = V(0, 0, 0).crossVectors(t, u);
        const c = sp[i].clone().addScaledVector(w, off).addScaledVector(u, 0.012), r = [];
        for (let s = 0; s < sides; s++) {
          const a = (s / sides) * TAU + (off > 0 ? 0.5 : 0.2);
          r.push(c.clone().addScaledVector(u, Math.cos(a) * rr).addScaledVector(w, Math.sin(a) * rr));
        }
        ring.push(r);
      }
      for (let i = 0; i < n; i++) for (let s = 0; s < sides; s++) {
        const a = ring[i][s], b = ring[i][(s + 1) % sides], c = ring[(i + 1) % n][(s + 1) % sides], d = ring[(i + 1) % n][s];
        tri(a, c, b); tri(a, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rig.piece(f.torso, g, C.rope, 0, 0, 0);
  }

  // on the sheet only: &yaw= turns a posed figure, &anim= plays a motion, &p= overrides angles
  function sheet(f, anims, force) {
    const q = new URLSearchParams(location.search), yaw = parseFloat(q.get('yaw')), anim = anims[force || q.get('anim')];
    const over = {};
    for (const kv of (q.get('p') || '').split(',')) { const [k, v] = kv.split(':'); if (v !== undefined) over[k] = parseFloat(v); }
    const pose0 = f.pose;
    f.pose = (p) => {
      pose0(Object.assign(anim ? anim(performance.now() / 1000) : p, over));
      if (!isNaN(yaw)) f.root.rotation.y = yaw;
    };
    return f;
  }

  function make(ctx, B, kit, rig, o) {
    o = o || {};
    const P = window.FigureKit.P, EN = window.CHARACTERS.engineer;
    const prop = o.prop || 'mallet';
    const start = rig.pieces.length;
    const f = EN.make(ctx, B, kit, rig, { hair: o.hair || C.hair, beard: o.beard || 'none', tunic: o.tunic, hood: o.hood });
    // the engineer's own belt mallet and his hidden carrying stone go: this man carries his beetle, and an axe
    const mh = new THREE.Color(0x7a5a3a).getHex(), mhd = new THREE.Color(0x9a7650).getHex();
    for (let i = rig.pieces.length - 1; i >= start; i--) {
      const pc = rig.pieces[i], hx = pc.color.getHex();
      if ((pc.nd === f.skirt && (hx === mh || hx === mhd)) || pc.nd.parent === f.hands[1]) rig.pieces.splice(i, 1);
    }
    for (const c of f.hands[1].children.slice()) f.hands[1].remove(c);
    rest(f);
    apron(rig, f);
    hatchet(rig, f);
    if (o.rope) ropeCoil(rig, f);
    const sm = window.Motion.smooth, dm = dims(f);
    f.base = Object.assign({ af0: 0.08, ao0: 0.14, e0: 0.3, af1: 0.08, ao1: 0.14, e1: 0.3, hx: 0.04 }, prop === 'basket' ? POSES.basket : prop === 'mallet' ? POSES.shoulder : {});

    const extra = { earth: 1 };
    f.prop = (name, k) => { extra[name] = clamp(k, 0, 1); };
    // a two-bone reach: arm i's hand to a point in the torso's frame (the rig's arm is Rx(-af) Ry Rz(ao) at the
    // shoulder and Rx(-e) at the elbow), blended over the pose's own angles by w. T is overwritten.
    const ua = dm.tl * 0.5, fa2 = dm.tl * 0.45 + dm.R * 0.55 * 0.15 + 0.02;
    const reach = (i, T, w, p) => {
      const sx = i === 0 ? 1 : -1, af0 = p['af' + i], ao0 = sx * p['ao' + i];
      T.sub(f.arms[i].position);
      const d = clamp(T.length(), Math.abs(ua - fa2) + 0.02, ua + fa2 - 0.002);
      T.setLength(d);
      const e = Math.acos(clamp((d * d - ua * ua - fa2 * fa2) / (2 * ua * fa2), -1, 1));
      const Y = -(ua + fa2 * Math.cos(e)), Z = fa2 * Math.sin(e);
      const ao = Math.asin(clamp(T.x / -Y, -1, 1));
      let af = Math.atan2(Z, Y * Math.cos(ao)) - Math.atan2(T.z, T.y);
      af = af0 + Math.atan2(Math.sin(af - af0), Math.cos(af - af0));
      f.arms[i].rotation.set(-(af0 + (af - af0) * w), -sx * p['at' + i] * (1 - w), ao0 + (ao - ao0) * w);
      f.elbows[i].rotation.x = -(p['e' + i] + (e - p['e' + i]) * w);
    };
    let mal = null, bas = null, earth = null, gA = null, gB = null, onShoulder = null;
    if (prop === 'mallet') {
      mal = rig.node(f.hands[1], 0, 0, 0);
      beetle(rig, mal);
      // on the shoulder: the handle from the fist back over the top of the right shoulder, the head behind it
      gA = grip(f, P, {}, 1, (h) => {
        const over = V(-dm.shHalf * 1.24, f.hipY + dm.tl + 0.1, -0.06);
        return { pos: h[1], y: over.sub(h[1]), z: V(-0.45, 1, 0) };
      });
      // both hands on it at the bottom of the swing: the handle ahead and a little down, the head's face down
      gB = grip(f, P, POSES.hammerHit, 1, (h) => {
        const y = V(0, -0.26, 1).normalize();
        return { pos: h[1].clone().addScaledVector(y, -0.05), y, z: V(0, -1, 0) };
      });
      // where the head's lower face lands, in the figure's frame
      f.pose(P(Object.assign({}, f.base, POSES.hammerHit)));
      f.root.updateMatrixWorld(true);
      mal.position.copy(gB.p); mal.quaternion.copy(gB.q); mal.updateMatrixWorld(true);
      f.strike = mal.localToWorld(V(0, MAL.L, MAL.head[2] / 2));
      mal.position.set(0, 0, 0); mal.quaternion.identity();
      rest(f);
    } else if (prop === 'basket') {
      bas = rig.node(f.hands[1], 0, 0, 0);
      earth = basket(rig, bas);
      // on the right shoulder (in the torso's frame), leaning out from the hood, the right hand on its outer side
      const yb = V(-0.42, 1, 0).normalize(), zb = V(0, 0, 1), xb = V(0, 0, 0).crossVectors(yb, zb);
      const cb = V(-dm.shHalf * 1.42, dm.tl + 0.19, -0.03);
      onShoulder = { m: new THREE.Matrix4().makeBasis(xb, yb, zb).setPosition(cb),
        hand: cb.clone().addScaledVector(xb, -BAS.r * 1.05).addScaledVector(yb, BAS.h * 0.5 - 0.07).add(V(0, 0, 0.03)) };
      gA = grip(f, P, {}, 1, () => {
        reach(1, T1.copy(onShoulder.hand), 1, P(f.base));
        f.root.updateMatrixWorld(true);
        const m = onShoulder.m.clone().premultiply(f.torso.matrixWorld), pos = V(0, 0, 0), qq = new THREE.Quaternion(), sc = V(0, 0, 0);
        m.decompose(pos, qq, sc);
        return { pos, y: V(0, 1, 0).applyQuaternion(qq), z: V(0, 0, 1).applyQuaternion(qq) };
      });
      // held upright in front of the chest between both hands
      gB = grip(f, P, POSES.basketHold, 1, (h) => ({ pos: h[0].clone().add(h[1]).multiplyScalar(0.5).add(V(0, 0.02, 0.0)), y: V(0, 1, 0), z: V(0, 0, 1) }));
    }
    rest(f);

    const q = new THREE.Quaternion(), qc = new THREE.Quaternion(), qt = new THREE.Quaternion(), qh = new THREE.Quaternion(), XA = V(1, 0, 0), T0 = V(0, 0, 0);
    const pose0 = f.pose;
    f.pose = (p) => {
      pose0(p);
      if (mal) {
        const k = Math.max(sm((p.af0 - 0.55) / 0.45), sm((p.af1 - 1.2) / 0.5));
        mal.position.lerpVectors(gA.p, gB.p, k);
        // the wrist cocks back as the arms go up, so the head swings back over his head at the top
        const cock = 0.6 * sm((p.af1 - 1.0) / 1.4) * k;
        mal.quaternion.copy(q.copy(gA.q).slerp(gB.q, k)).multiply(qc.setFromAxisAngle(XA, -cock));
        // the left fist on the handle a fist's width above the right, as the pose brings the left arm up
        const two = f.strike ? sm((p.af0 - 0.55) / 0.45) * k : 0;
        if (two > 0) {
          f.root.updateMatrixWorld(true);
          reach(0, f.torso.worldToLocal(mal.localToWorld(T0.set(0, 0.15, 0))), two, p);
        }
      }
      if (bas) {
        const k = 1 - sm((p.ao1 - 0.3) / 0.6);
        // on the shoulder the right hand holds the basket where it rests; in front both hands carry it
        if (k < 1 && gB) reach(1, T0.copy(onShoulder.hand), 1 - k, p);
        bas.position.lerpVectors(gA.p, gB.p, k);
        bas.quaternion.copy(q.copy(gA.q).slerp(gB.q, k));
        // on the way between, it swings out in front of his chest rather than across his chin
        const arc = Math.sin(k * PI);
        if (arc > 1e-3) {
          f.root.updateMatrixWorld(true);
          f.torso.getWorldQuaternion(qt); f.hands[1].getWorldQuaternion(qh);
          bas.position.add(T0.set(-0.06 * arc, -0.04 * arc, 0.26 * arc).applyQuaternion(qt).applyQuaternion(qh.invert()));
        }
        earth.scale.setScalar(Math.max(1e-3, extra.earth));
      }
    };
    // the walk: the loose walk, with the right arm steady on what's on his shoulder
    f.gait = (ph, amt, base) => {
      const b = Object.assign({}, f.base, base || {});
      const p = B.walkPose(f, ph, amt, base);
      if (prop !== 'none') {
        p.af1 = b.af1 + 0.05 * amt * Math.sin(ph - 0.35); p.e1 = b.e1 + 0.04 * amt * Math.sin(ph * 2);
        p.ao1 = b.ao1 + 0.02 * amt * Math.sin(ph); p.at1 = b.at1 || 0;
      }
      return p;
    };
    f.pose(P(f.base));
    rest(f);
    // the props' pivots back at rest too, for the bake's bind pose
    for (const n of [mal, bas]) if (n) { n.position.set(0, 0, 0); n.quaternion.identity(); }
    f.root.updateMatrixWorld(true);
    return f;
  }

  // ---------- poses (added to the base pose) ----------
  const POSES = {
    // the beetle on his right shoulder, the fist in front of the shoulder
    shoulder: { af1: 0.55, e1: 2.05, ao1: 0.12, at1: 0.0 },
    // the top of the swing: both fists up over the right shoulder, the head of the beetle back, eyes on the peg
    // (the left arm reaches for the handle by itself once af0 is over about 1; its angles here are only a guide)
    hammerUp: { lean: -0.05, twist: -0.45, hx: 0.06, hy: 0.38, lf0: 0.28, k0: 0.18, lf1: -0.18, k1: 0.12,
      af0: 1.55, e0: 1.2, ao0: -0.9, at0: 0.0, af1: 1.9, e1: 0.8, ao1: -0.5, at1: 0.0 },
    // the blow: bent over the peg, both arms down and ahead
    hammerHit: { lean: 0.32, twist: 0.04, hx: 0.3, hy: 0.0, lf0: 0.34, k0: 0.4, lf1: -0.16, k1: 0.3,
      af0: 0.95, e0: 0.2, ao0: -0.42, at0: 0.0, af1: 0.8, e1: 0.22, ao1: -0.4, at1: 0.0 },
    // the basket on his right shoulder, his right hand up on its rim, his head tipped away from it
    // (the right arm reaches the basket by itself; ao1 over about 0.6 is what says the basket is on the shoulder)
    basket: { af1: 0.6, e1: 1.6, ao1: 1.2, at1: 0.0, hz: -0.14, hy: 0.08 },
    // lifted off and held in front of the chest in both hands
    basketHold: { lean: -0.04, hx: 0.12, af0: 1.15, e0: 0.75, ao0: -0.18, af1: 1.15, e1: 0.75, ao1: -0.18 },
    // tipped: the arms pushed forward and down, the mouth of the basket forward, leaning in
    basketTip: { lean: 0.26, hx: 0.3, lf0: 0.3, k0: 0.3, lf1: -0.12, k1: 0.2, af0: 0.72, e0: 0.05, ao0: -0.18, af1: 0.72, e1: 0.05, ao1: -0.18 },
    // the beetle waved high over his head, the left arm easy at his side
    wave: { hx: -0.22, hz: -0.06, lean: -0.04, af1: 2.75, e1: 0.3, ao1: 0.45, at1: 0.0, af0: 0.12, e0: 0.4, ao0: 0.3, at0: 0.0 },
  };

  // ---------- motions ----------
  // the hammer: a slow lift (1.25 s), a breath at the top, the swing down easing in (0.5 s), the blow with a small
  // bounce, and a settle; a 2.6 s cycle that starts and ends on the blow, so it loops without a seam
  function hammer(f, t) {
    const P = window.FigureKit.P, FK = window.FigureKit, T = 2.6, u = (((t / T) % 1) + 1) % 1, s = u * T;
    const hit = P(Object.assign({}, f.base, POSES.hammerHit)), up = P(Object.assign({}, f.base, POSES.hammerUp));
    let k;
    if (s < 0.25) k = 0;
    else if (s < 1.5) k = smooth((s - 0.25) / 1.25);
    else if (s < 1.75) k = 1;
    else if (s < 2.25) { const x = (s - 1.75) / 0.5; k = 1 - x * x * (1.6 - 0.6 * x); }
    else k = 0;
    const p = FK.mix(hit, up, k);
    // the bounce off the peg and the settle
    const b = s >= 2.25 ? Math.sin(clamp((s - 2.25) / 0.35, 0, 1) * PI) * Math.exp(-(s - 2.25) * 3) : 0;
    p.af0 += 0.12 * b; p.af1 += 0.12 * b; p.lean -= 0.02 * b;
    p.hx += 0.03 * Math.sin(u * TAU); p.y = -0.01 * (1 - k);
    return p;
  }
  // tipping the basket of earth into the box, then back onto the shoulder
  function tipBasket(f, s) {
    const P = window.FigureKit.P, FK = window.FigureKit, b = P(f.base);
    const hold = P(Object.assign({}, f.base, POSES.basketHold)), tip = P(Object.assign({}, f.base, POSES.basketTip));
    const lift = smooth(s / 1.1) * (1 - smooth((s - 3.1) / 1.1));
    const tp = smooth((s - 1.1) / 0.7) * (1 - smooth((s - 2.6) / 0.6));
    let p = FK.mix(b, hold, lift);
    p = FK.mix(p, tip, tp);
    // a shake or two to get the last of it out
    const sh = win(s, 1.8, 2.7, 0.2) * Math.sin((s - 1.8) * 22);
    p.af0 += 0.05 * sh; p.af1 += 0.05 * sh;
    return p;
  }
  // the tap moment: the beetle up over his head, waved side to side, and back down to the shoulder
  function moment(f, s) {
    const P = window.FigureKit.P, FK = window.FigureKit, b = P(f.base), k = win(s, 0, 4.5, 0.8);
    const w = P(Object.assign({}, f.base, POSES.wave));
    w.ao1 += 0.22 * Math.sin((s - 0.8) * 5.5); w.hz += 0.05 * Math.sin((s - 0.8) * 5.5); w.twist = 0.06 * Math.sin((s - 0.8) * 5.5);
    return FK.mix(b, w, k);
  }

  window.CHARACTERS.carpenter = {
    name: 'Lion carpenter',
    note: 'The engineer with a brown leather apron, a big wooden beetle on his shoulder, a hatchet in his belt',
    build(ctx, B, kit, rig) {
      const q = new URLSearchParams(location.search);
      const prop = q.get('prop') || 'mallet', rope = q.get('rope') === '1';
      const f = make(ctx, B, kit, rig, { prop, rope });
      const walk = (t) => f.gait(t * TAU * 0.75, 1), hold = q.get('hold');
      if (hold) return sheet(f, { hold: () => window.FigureKit.P(Object.assign({}, f.base, POSES[hold])) }, 'hold');
      return sheet(f, { hammer: (t) => hammer(f, t), tip: (t) => { const s = t % 5.2; f.prop('earth', 1 - smooth((s - 1.7) / 1.0)); return tipBasket(f, s); },
        moment: (t) => moment(f, t % 5.5), walk });
    },
    make, hammer, tipBasket, moment, walk: (f, ph, amt, base) => f.gait(ph, amt, base),
    poses: POSES,
  };
})();
