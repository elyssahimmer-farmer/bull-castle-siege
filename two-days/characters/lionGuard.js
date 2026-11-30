// lionGuard.js: the Lion night guard by the ram (DESIGN §6 lionGuard, §9 250–335, "Gentle handling: the fire"; research
// §17h: "Lion guards wake, run up with buckets and beat the flames with cloaks or hides" [ours], water from Vegetius IV.4,
// engine guards from Froissart's Hennebont and the Warwolf's "forty nights").
// He is the approved Lion spearman (lionSpear.js, the brown-haired face) off duty: helmet off and a short full head of
// brown hair, a blue-grey wool cloak round his shoulders, the kite shield with the gold lion propped against his spear,
// which stands stuck in the ground beside the log he sits on. Gentle and sleepy, a little comic, never frightened.
//
// NEEDS characters/lionSpear.js (or any of the four soldier files) loaded first: it reuses CHARACTERS.siegeSoldier.make.
//   CHARACTERS.lionGuard.build(ctx, B, kit, rig)            the sheet's guard
//   CHARACTERS.lionGuard.make(ctx, B, kit, rig, spec)        spec (all optional):
//     shield 'off' (propped by the log, default) | 'none';  spear 'off' (stuck in the ground, default) | 'none';
//     log true (default) | false (a seat log, if the scene has none of its own);  prop 'none' | 'bucket' | 'hide' (in hand
//     at the start);  v 0..3 (the soldier face, default 0: brown hair and beard).
//   f.camp(x, y, z, yaw)   pins the log, shield, spear and the bucket's resting place in the world (call once, at his sitting
//                          spot: his root there, since his root is at his feet). Until it's called they follow his root.
//   f.prop = 'none' | 'bucket' | 'hide'      what's in his hands, any time
//   f.bucketAt = null | { x, y, z, yaw }    where the bucket stands when it isn't in his hand (null: by the log). It
//                                           shows in his right hand at exactly the spot of the pick pose, so a swap
//                                           from the ground to the hand at the bottom of `pick` doesn't pop.
//   f.hideAt = null | { x, y, z, yaw }      a hide lying flat on the ground when not in his hands (null: not shown)
//   f.bucketMouth(out)                      the bucket's mouth in rig space (for the water's splash)
//   f.runner                                { stride, gait } for running: S.walk(pts, 3.0, f.runner)
// Poses (static, add to f.base): sit, doze, startle, shout, pick, carry, throwBack, throw, beatUp, beatDown, stretch.
// Motions, pure functions of time (use in a Script hold: (s) => ({ pose: guard.doze(f, s) })); a pose may carry `eye`
// (0.1 shut .. 1 open: set f.eyes.scale.y = p.eye, else use Motion.blink):
//   doze(f, t)              sitting on the log, breathing slow and deep, the head sinking, a little jerk up, sinking again
//   wake(f, s)              0..3.6 s: the start (eyes pop, jerk upright, arms flung up), up off the log, shouting arms up
//   throw(f, s)             0..2.0 s: the bucket swung back and up, tipping its water forward at about 0.85 s; ends
//                           in carry (a pose may set `tip` 0..1.5 to tip it by hand)
//   beat(f, t)              beating the flames with the hide, both hands overhead and down, every 1.2 s
//   moment(f, s, base)      the tap moment, 0..4.5 s: a big yawn and stretch (arms up and out, head tipped back) over
//                           whatever base pose he's in (sitting or standing)
//   run(f, ph, amt, base)   the running gait (f.runner uses it); the bucket arm keeps it out from the legs
// When he sits, his body sits behind his root (his feet): the hips move back over the log by themselves.
// On the sheet: &view=pose&pose=sit, &anim=doze|wake|run|throw|beat|yawn|yawnStand, &prop=bucket|hide, &camp=0|1,
//   &yaw=0.7, &p=af1:2.2,e1:1.7 to try angles.
(function () {
  'use strict';
  window.CHARACTERS = window.CHARACTERS || {};
  const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const win = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));
  const C = { cloak: 0x4b5c70, cloakIn: 0x3e4d5e, brooch: 0xd2a640, hair: 0x6a4a30, bark: 0x6e5238, wood: 0xb08a5c,
    bucket: 0xa47a4a, hoop: 0x4e4a46, water: 0x6e8fae, hide: 0xd2b386, hideDark: 0xb8946a };

  function rest(f) {
    for (const n of [f.torso, f.head, f.skirt].concat(f.legs, f.knees, f.arms, f.elbows, f.hands)) n.rotation.set(0, 0, 0);
    f.hips.position.set(0, f.hipY, 0);
    f.root.updateMatrixWorld(true);
  }
  function dims(f) {
    const S = f.spec, headH = f.H / S.heads, R = headH / 2, shHalf = S.shoulder * headH / 2, waistR = shHalf * S.waist;
    const tl = f.chinY - f.hipY;
    return { R, shHalf, waistR, chestR: shHalf * 0.92, tl, armR: Math.max(0.035, shHalf * 0.24), ua: tl * 0.5, fa: tl * 0.45, hs: R * 0.55 };
  }

  // ---------- the pieces ----------
  // a short full head of hair: a cap down low round the sides and back, short locks over the ears that meet the beard,
  // and a mass behind to the nape (the kit's full 'blocks' hair, cut shorter so it clears the cloak's collar)
  function hair(rig, f, col) {
    const { R } = dims(f), h = f.head, col2 = new THREE.Color(col).multiplyScalar(0.9).getHex();
    const sc = [R * 1.13, R * 1.12, R * 1.15], cy = R * 0.05, cz = -R * 0.07;
    // the crown, down to a hairline across the forehead, with a short fringe dipping over the middle of the brow
    const crown = new THREE.SphereGeometry(1, 8, 2, 0, TAU, 0, 1.18), cp = crown.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
      if (y < 0.5 && z > 0.85) { cp.setY(i, y - 0.11); cp.setZ(i, z * 0.96); }
    }
    crown.computeVertexNormals();
    rig.piece(h, crown, col, 0, cy, cz, { s: sc });
    // round the sides and back, down to the nape, open at the face (phi pi/2 faces front); its facets and top ring are
    // the crown's own, so the seam can neither gap nor poke through
    rig.piece(h, new THREE.SphereGeometry(1, 6, 2, PI * 0.75, PI * 1.5, 1.18, 0.9), col2, 0, cy, cz, { s: sc });
  }
  // the cloak: a rolled collar round the neck and over the tops of the shoulders (its ends lift with the arms), and the
  // cloak itself hanging behind the arms to mid-thigh, flaring a little, on a pivot at the shoulders that keeps it
  // hanging as he leans and lets it stream back as he runs. A round brass brooch at the right of the collar.
  function cloak(rig, f) {
    const { R, shHalf, tl } = dims(f);
    const node = rig.node(f.torso, 0, tl, 0);
    const skin = (x) => {
      const w = 0.65 * smooth((Math.abs(x) - shHalf * 0.6) / (shHalf * 0.5));
      return [[node, 1 - w], [f.arms[x > 0 ? 0 : 1], w]];
    };
    rig.lathe(node, [[shHalf * 0.7, 0.09], [shHalf * 1.13, 0.06], [shHalf * 1.31, -0.04]], 6, C.cloak,
      { phi0: PI * 0.26, phiLen: PI * 1.48, skin: (x) => skin(x) });
    const hem = -(tl + f.hipY * 0.42);
    const back = [[shHalf * 1.13, 0.0], [shHalf * 1.15, -0.3], [shHalf * 1.26, hem * 0.65], [shHalf * 1.38, hem]];
    rig.lathe(node, back, 5, C.cloak, { phi0: PI * 0.58, phiLen: PI * 0.84, folds: 7, amp: 0.02 });
    // its darker lining, a hair inside (a profile given bottom first faces inward), seen past the arms and as it streams
    rig.lathe(node, back.map(([r, y]) => [r - 0.008, y]).reverse(), 5, C.cloakIn, { phi0: PI * 0.58, phiLen: PI * 0.84, folds: 7, amp: 0.02 });
    rig.piece(node, new THREE.OctahedronGeometry(1, 0), C.brooch, -shHalf * 0.6, 0.085, shHalf * 0.52, { s: [R * 0.13, R * 0.13, R * 0.08] });
    return node;
  }
  // a wooden bucket of staves with an iron bail and water inside; its node's origin is the bail's top, where
  // the hand grips it
  const BK = { r: 0.12, h: 0.22, bail: 0.1 };
  function bucket(rig, f) {
    const { hs } = dims(f);
    const node = rig.node(f.hands[1], 0, -hs * 0.3, 0);
    const top = -BK.bail, bot = top - BK.h;
    rig.lathe(node, [[BK.r, top], [BK.r * 0.9, bot], [0.0001, bot]], 6, C.bucket, { phi0: PI / 6 });
    rig.piece(node, new THREE.CircleGeometry(BK.r * 0.97, 6, PI / 6), C.water, 0, top - 0.04, 0, { r: [-PI / 2, 0, 0] });
    // the bail, an iron hoop over the top
    rig.limb(node, V(-BK.r * 0.98, top, 0), V(0, 0, 0), 0.011, 0.011, C.hoop, 3, true);
    rig.limb(node, V(0, 0, 0), V(BK.r * 0.98, top, 0), 0.011, 0.011, C.hoop, 3, true);
    return node;
  }
  // a floppy rawhide held by its top edge in both hands: the top edge follows the hands, the rest hangs off them on a
  // flop pivot that trails a swing, so it bends as it's beaten down (built both sides, so it shows from behind)
  function rawhide(rig, f) {
    const { hs } = dims(f);
    const hL = rig.node(f.hands[0], 0, -hs * 0.2, 0.03), hR = rig.node(f.hands[1], 0, -hs * 0.2, 0.03);
    hL.updateWorldMatrix(true, false); hR.updateWorldMatrix(true, false);
    const a = V().setFromMatrixPosition(hL.matrixWorld), b = V().setFromMatrixPosition(hR.matrixWorld);
    const L = 0.62, mid = a.clone().add(b).multiplyScalar(0.5);
    const tip = rig.node(hR, (mid.x - b.x), 0, 0);
    // a 3 x 3 grid, ragged at the edges; u across from the left hand (a) to the right (b), v down
    const P = [], W = [];
    const rag = [[0, 0, 0], [0.5, 0, 0.02], [1, 0, 0], [-0.08, 0.5, 0.03], [0.5, 0.52, -0.04], [1.1, 0.48, 0.02], [0.04, 1, 0], [0.55, 0.92, 0.03], [0.96, 1.04, -0.02]];
    for (const [u, v, dz] of rag) {
      P.push(V(a.x + (b.x - a.x) * u, a.y - L * v, a.z + dz));
      const hw = v < 0.25 ? 1 : v < 0.75 ? 0.55 : 0.25;
      const cu = clamp(u, 0, 1);
      W.push([[hL, hw * (1 - cu)], [hR, hw * cu], [tip, 1 - hw]]);
    }
    const quads = [[0, 1, 4, 3], [1, 2, 5, 4], [3, 4, 7, 6], [4, 5, 8, 7]];
    for (const [side, col] of [[1, C.hide], [-1, C.hideDark]]) {
      const pos = [];
      for (const [p, q, r, s] of quads) {
        const t = side > 0 ? [p, s, r, p, r, q] : [p, q, r, p, r, s];
        for (const k of t) pos.push(P[k].x, P[k].y, P[k].z + side * 0.004);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      // the skin looks a vertex up by its bind position
      rig.geo(rig.root, g, col, (x, y, z) => {
        let best = 0, bd = 1e9;
        for (let i = 0; i < P.length; i++) { const d = Math.abs(P[i].x - x) + Math.abs(P[i].y - y) + Math.abs(P[i].z - z); if (d < bd) { bd = d; best = i; } }
        return W[best];
      });
    }
    return { hL, hR, tip, top: mid };
  }

  // take the helmet off, and move the spear and shield the soldier's maker built in his hands to the camp pivot
  function offDuty(rig, f, i0, camp, spec, d) {
    const head = [], spear = [], shield = [], keep = [];
    let onElbow = 0;
    for (let i = i0; i < rig.pieces.length; i++) {
      const pc = rig.pieces[i];
      if (pc.nd === f.head) head.push(pc);
      else if (pc.nd === f.spear) spear.push(pc);
      else if (pc.nd === f.elbows[0]) { if (onElbow++ >= 2) shield.push(pc); }
    }
    // on the head: the face ball, then the helmet's hair, its steel, its rim and its nose bar, then the beard
    const helm = head.slice(1, 5);
    const drop = new Set(helm);
    const move = (pcs, from, to) => {
      const m = new THREE.Matrix4().multiplyMatrices(to, from.clone().invert()), v = V();
      for (const pc of pcs) {
        const a = pc.arr;
        for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(m); a[i] = v.x; a[i + 1] = v.y; a[i + 2] = v.z; }
        pc.nd = camp;
      }
    };
    const SP = spec.spearAt, SH = spec.shieldAt;
    if (spec.spear === 'off') {
      // stuck butt-first in the ground, leaning back a little
      const to = new THREE.Matrix4().compose(V(SP[0], -0.08 + 0.85, SP[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.08, 0, -0.07)), V(1, 1, 1));
      // the lean is about the butt, not the hand: shift so the butt stays put
      const butt = V(0, -0.85, 0).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.08, 0, -0.07)));
      to.setPosition(SP[0] - butt.x, -0.08 - butt.y, SP[1] - butt.z);
      move(spear, f.spear.matrixWorld, to);
    } else spear.forEach((pc) => drop.add(pc));
    if (spec.shield === 'off') {
      // the shield's own frame on the forearm (lionSpear.js), and where it stands: on its point, leaning back on the spear
      const fromS = new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)).premultiply(new THREE.Matrix4().makeTranslation(d.armR * 1.45 + 0.03, -d.fa * 0.5, -0.11));
      const from = f.elbows[0].matrixWorld.clone().multiply(fromS);
      const lean = -0.3, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, SH[2], 0, 'YXZ'));
      const pt = V(0, -0.58, 0).applyQuaternion(q);
      const to = new THREE.Matrix4().compose(V(SH[0] - pt.x, 0.015 - pt.y, SH[1] - pt.z), q, V(1, 1, 1));
      move(shield, from, to);
    } else shield.forEach((pc) => drop.add(pc));
    for (let i = rig.pieces.length - 1; i >= i0; i--) if (drop.has(rig.pieces[i])) rig.pieces.splice(i, 1);
    if (helm.length !== 4 || !shield.length || spear.length !== 2) console.warn('lionGuard: the soldier pieces were not where expected', helm.length, shield.length, spear.length);
  }

  function make(ctx, B, kit, rig, o) {
    o = Object.assign({ shield: 'off', spear: 'off', log: true, prop: 'none', v: 0, spearAt: [0.66, -0.5], shieldAt: [0.66, -0.12, 0.55] }, o || {});
    const SS = window.CHARACTERS.siegeSoldier;
    if (!SS) throw new Error('lionGuard needs characters/lionSpear.js loaded first');
    const P = window.FigureKit.P, M = window.Motion;
    const i0 = rig.pieces.length;
    const f = SS.make(ctx, B, kit, rig, { side: 'lion', role: 'spear', v: o.v });
    rest(f);
    const d = dims(f), V0 = [{ hair: 0x6a4a30 }, { hair: 0xc89c5c }, { hair: 0x3e2c20 }, { hair: 0x8a4a2a }][o.v | 0] || { hair: C.hair };
    // the camp: the log, the propped shield and spear, the bucket's resting place; at his root until f.camp() pins it
    const camp = rig.node(null, 0, 0, 0);
    camp.updateWorldMatrix(true, false);
    offDuty(rig, f, i0, camp, o, d);
    hair(rig, f, V0.hair);
    const cl = cloak(rig, f);
    // the seat: a short log under where his hips come to rest when he sits (behind his feet), bark and pale cut ends
    const SIT_Z = -0.17, LOG_R = 0.085;
    if (o.log) {
      rig.limb(camp, V(-0.42, LOG_R, SIT_Z - 0.03), V(0.4, LOG_R * 0.95, SIT_Z + 0.01), LOG_R, LOG_R * 0.95, C.bark, 5, true);
      for (const [x, r] of [[-0.42, LOG_R], [0.4, LOG_R * 0.95]]) rig.piece(camp, new THREE.CircleGeometry(r, 5), C.wood, x, LOG_R, SIT_Z - 0.03 + (x + 0.42) * 0.04 / 0.82, { r: [0, x > 0 ? PI / 2 : -PI / 2, 0] });
    }
    const bk = bucket(rig, f);
    const hide = rawhide(rig, f);
    f.range[1] = rig.pieces.length;
    if (new URLSearchParams(location.search).has('tris')) {
      const by = new Map();
      for (let i = i0; i < rig.pieces.length; i++) { const pc = rig.pieces[i], k = pc.nd === camp ? 'camp' : pc.nd === bk ? 'bucket' : pc.nd === f.head || pc.nd === f.eyes ? 'head' : pc.nd === cl ? 'cloak' : pc.nd === rig.root ? 'hide' : 'body'; by.set(k, (by.get(k) || 0) + pc.arr.length / 9); }
      console.error('lionGuard tris ' + JSON.stringify([...by]));
    }
    f.base = { af0: 0.08, ao0: 0.14, e0: 0.3, af1: 0.08, ao1: 0.16, e1: 0.3, hx: 0.04 };

    // ---------- posing ----------
    const pose0 = f.pose, th = f.hipY * 0.5;
    function poseBody(p) {
      pose0(p);
      // sitting: the body sits back over the log behind the feet (both thighs up), and the tunic bunches on the seat
      const sit = smooth((Math.min(p.lf0, p.lf1) - 0.7) / 0.6);
      const fz = (i) => th * Math.sin(p['lf' + i]) + th * Math.sin(p['lf' + i] - p['k' + i]);
      f.hips.position.z = -sit * (fz(0) + fz(1)) / 2;
      const a = (p.lf0 + p.lf1) / 2;
      f.skirt.rotation.x = -(0.1 * a + 0.55 * Math.max(0, a - 0.25)) * (1 - 0.45 * sit);
      f.skirt.scale.set(1, 1 - 0.4 * sit, 1);
      // the cloak hangs from the shoulders whatever the lean, streams back with the run, and drapes back over the log
      const run = smooth((p.lean - 0.12) / 0.1) * (p.wk || 0);
      cl.rotation.x = -(0.45 + 0.4 * sit) * p.lean + 0.32 * run + 0.1 * sit + 0.05 * Math.max(0, -p.lean);
    }
    // where the bucket stands by the log: right under his right hand in the pick pose
    const pickSpot = V();
    {
      poseBody(P(Object.assign({}, f.base, POSES.pick)));
      f.root.updateMatrixWorld(true);
      const g = bk.getWorldPosition(V());
      pickSpot.set(g.x, 0, g.z);
      f.pickGap = g.y - BK.bail - BK.h;   // how far the bucket's bottom is off the ground in the pick pose (should be ~0)
      rest(f); f.skirt.scale.set(1, 1, 1); cl.rotation.set(0, 0, 0); f.root.updateMatrixWorld(true);
    }
    // the hide's pivots at the bind pose, for laying it flat
    hide.hL.updateWorldMatrix(true, false); hide.hR.updateWorldMatrix(true, false);
    const bindL = hide.hL.matrixWorld.clone(), bindR = hide.hR.matrixWorld.clone();
    const flatHide = new THREE.Matrix4().makeRotationX(PI / 2).multiply(new THREE.Matrix4().makeTranslation(-hide.top.x, -hide.top.y + 0.31, -hide.top.z));

    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), e3 = new THREE.Euler(), UP = V(0, 1, 0);
    const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), mC = new THREE.Matrix4(), mT = new THREE.Matrix4();
    const pv = V(), one = V(1, 1, 1), fwd = V();
    const bkGrip = bk.position.clone(), hLp = hide.hL.position.clone(), hRp = hide.hR.position.clone(), tipP = hide.tip.position.clone();
    let pinned = null;
    f.camp = (x, y, z, yaw) => { pinned = { x, y, z, yaw: yaw || 0 }; };
    f.prop = o.prop; f.bucketAt = null; f.hideAt = null;
    // a node's local transform that puts it at `world` (rig space)
    const placeAt = (node, world) => {
      node.parent.updateMatrixWorld(true);
      mT.copy(node.parent.matrixWorld).invert().multiply(world).decompose(node.position, node.quaternion, node.scale);
    };
    // a resting place: `at` in rig space, or a spot on the camp
    const groundM = (at, local, lift, out) => {
      if (at) return out.compose(pv.set(at.x, at.y + lift, at.z), qa.setFromAxisAngle(UP, at.yaw || 0), one);
      return out.copy(camp.matrixWorld).multiply(mT.makeTranslation(local.x, local.y + lift, local.z));
    };
    f.pose = (p) => {
      poseBody(p);
      if (pinned) { camp.position.set(pinned.x, pinned.y, pinned.z); camp.rotation.set(0, pinned.yaw, 0); }
      else { camp.position.copy(f.root.position); camp.rotation.set(0, f.root.rotation.y, 0); }
      f.root.updateMatrixWorld(true); camp.updateMatrixWorld(true);
      // the bucket: in the right hand, hanging upright (tipping forward as the arm swings up to throw), or on the ground
      if (f.prop === 'bucket') {
        bk.scale.setScalar(1);
        const k = p.tip !== undefined ? p.tip / 1.5 : smooth((p.af1 + 0.6 * p.lean - 0.9) / 0.7) * smooth((0.9 - p.e1) / 0.6);
        f.root.getWorldQuaternion(qa);
        // tipping, it rides out in front of the hands (the left hand under it), its mouth turning forward and down
        fwd.set(0, 0.07 * k, 0.4 * k).applyQuaternion(qa);
        qa.multiply(qb.setFromEuler(e3.set(1.5 * k, 0, 0)));
        f.hands[1].getWorldQuaternion(qb);
        qb.invert();
        bk.quaternion.copy(qb).multiply(qa);
        bk.position.copy(bkGrip).add(fwd.applyQuaternion(qb));
      } else if (o.bucketGround !== false) {
        groundM(f.bucketAt, pickSpot, BK.bail + BK.h, mA);
        placeAt(bk, mA);
      } else bk.scale.setScalar(1e-4);
      // the hide: held by its top edge, flopping; flat on the ground; or gone
      if (f.prop === 'hide') {
        hide.hL.position.copy(hLp); hide.hR.position.copy(hRp); hide.hL.quaternion.identity(); hide.hR.quaternion.identity();
        hide.hL.scale.setScalar(1); hide.hR.scale.setScalar(1);
        hide.tip.position.copy(tipP); hide.tip.rotation.set(p.flop || 0, 0, 0);
      } else if (f.hideAt) {
        groundM(f.hideAt, null, 0.02, mA).multiply(flatHide);
        placeAt(hide.hL, mB.copy(mA).multiply(bindL));
        placeAt(hide.hR, mC.copy(mA).multiply(bindR));
        hide.tip.position.copy(tipP); hide.tip.rotation.set(0, 0, 0);
      } else { hide.hL.scale.setScalar(1e-4); hide.hR.scale.setScalar(1e-4); }
    };

    f.gait = (ph, amt, base) => {
      if (base && base.run) return runPose(f, ph, amt, base);
      const p = B.walkPose(f, ph, amt, base);
      if (f.prop === 'bucket') { const b = P(Object.assign({}, f.base, POSES.carry, base || {})); p.af1 = b.af1 + (p.af1 - b.af1) * 0.3; p.ao1 = b.ao1; p.e1 = b.e1; p.roll += b.roll; }
      return p;
    };
    f.runner = { stride: f.stride * 1.75, gait: (ph, amt, base) => runPose(f, ph, amt, base) };
    f.bucketMouth = (out) => bk.localToWorld((out || V()).set(0, -BK.bail, 0));
    f.cloak = cl; f.bucket = bk; f.hide = hide; f.campNode = camp;
    rest(f);
    return f;
  }

  // ---------- poses (added to the base pose) ----------
  const SIT = { lf0: 1.75, lf1: 1.72, k0: 2.15, k1: 2.12, lo0: 0.12, lo1: 0.12 };
  const POSES = {
    // on the log, knees up, forearms on the knees, hands loose between them
    sit: Object.assign({}, SIT, { lean: 0.3, hx: 0.1, af0: -0.12, e0: 0.35, ao0: -0.08, at0: 0, af1: -0.12, e1: 0.35, ao1: -0.08, at1: 0 }),
    // nodded off: slumped a little more, the head down on his chest
    doze: Object.assign({}, SIT, { lean: 0.42, hx: 0.5, hz: 0.06, af0: -0.2, e0: 0.45, ao0: -0.1, at0: 0, af1: -0.2, e1: 0.45, ao1: -0.1, at1: 0 }),
    // woken with a start, still sitting: bolt upright, arms flung up, head back
    startle: Object.assign({}, SIT, { lean: -0.16, hx: -0.3, af0: 2.5, e0: 0.45, ao0: 0.55, af1: 2.5, e1: 0.45, ao1: 0.55 }),
    // up and shouting for help, arms up and waving
    shout: { lean: 0.06, hx: -0.22, af0: 2.75, e0: 0.3, ao0: 0.5, af1: 2.75, e1: 0.3, ao1: 0.5 },
    // bending to the right to take the bucket by its bail
    pick: { lean: 0.42, lf0: 0.34, k0: 0.6, lf1: 0.3, k1: 0.56, roll: 0.12, af1: 0.42, e1: 0.06, ao1: 0.16, af0: 0.4, e0: 0.5, ao0: 0.3, hx: 0.2 },
    // standing with the bucket, leaning a little away from its weight
    carry: { roll: 0.05, af1: 0.02, e1: 0.08, ao1: 0.24, af0: 0.08, e0: 0.35, ao0: 0.22 },
    // the throw: swung back between the knees, then up and forward, tipping the water out, the left hand helping
    throwBack: { lean: 0.28, lf0: 0.3, k0: 0.5, lf1: -0.1, k1: 0.35, af1: -0.55, e1: 0.05, ao1: 0.05, af0: -0.3, e0: 0.4, ao0: 0.2, hx: 0.1 },
    throw: { lean: 0.2, lf0: 0.42, k0: 0.3, lf1: -0.25, k1: 0.12, af1: 1.45, e1: 0.05, ao1: -0.06, af0: 1.25, e0: 0.35, ao0: -0.1, at0: 0.3, hx: 0.02 },
    // beating with the hide: both hands up over the head, then down at the flames
    beatUp: { lean: -0.06, lf0: 0.3, k0: 0.25, lf1: -0.2, k1: 0.12, af0: 2.85, e0: 0.35, ao0: -0.12, af1: 2.85, e1: 0.35, ao1: -0.12, hx: -0.25 },
    beatDown: { lean: 0.38, lf0: 0.42, k0: 0.6, lf1: -0.2, k1: 0.3, af0: 0.85, e0: 0.12, ao0: -0.14, af1: 0.85, e1: 0.12, ao1: -0.14, hx: 0.2 },
    // the yawn and stretch: arms up and out, the head tipped back, the body leaning back
    stretch: { lean: -0.14, hx: -0.38, af0: 2.55, e0: 0.35, ao0: 0.8, at0: 0.2, af1: 2.55, e1: 0.35, ao1: 0.8, at1: 0.2 },
  };

  // ---------- motions ----------
  const Pof = (f, o) => window.FigureKit.P(Object.assign({}, f.base, o));
  // asleep on the log: slow deep breaths; the head sinks over about 7 s, jerks up a little, and sinks again
  function doze(f, t) {
    const p = Pof(f, POSES.doze), cyc = 8.5, u = (((t % cyc) + cyc) % cyc) / cyc;
    const sink = u < 0.8 ? smooth(u / 0.8) : 1 - smooth((u - 0.8) / 0.08);
    const bump = win(u, 0.8, 0.96, 0.04);
    const br = Math.sin(t * TAU / 4.2);
    p.hx += -0.32 + 0.4 * sink - 0.08 * bump; p.lean += -0.06 + 0.08 * sink + 0.018 * br;
    p.ao0 += 0.02 * br; p.ao1 += 0.02 * br; p.hz += 0.06 * sink;
    p.eye = 0.1 + 0.35 * bump;
    return p;
  }
  // woken: the start (0 to 0.3 s), a look round with the arms up (to 1.2), up off the log (1.2 to 2.3), shouting and
  // waving (to 3.6)
  function wake(f, s) {
    const FK = window.FigureKit, d0 = doze(f, 0), st = Pof(f, POSES.startle), sh = Pof(f, POSES.shout);
    let p;
    if (s < 0.3) { const k = smooth(s / 0.3); p = FK.mix(d0, st, k); p.lean -= 0.1 * Math.sin(PI * k); }
    else if (s < 1.2) { p = FK.mix(st, st, 0); p.hy += 0.35 * Math.sin((s - 0.3) * 5) * win(s, 0.3, 1.2, 0.2); }
    else { p = FK.mix(st, sh, smooth((s - 1.2) / 1.1)); }
    const wave = smooth((s - 1.8) / 0.5);
    p.ao0 += 0.22 * wave * Math.sin(s * 7); p.ao1 += 0.22 * wave * Math.sin(s * 7 + PI);
    p.hx += 0.06 * wave * Math.sin(s * 14);
    p.eye = s < 0.08 ? 0.1 : 1;
    return p;
  }
  // the throw, 0..2 s: back (0 to 0.55), up and over (0.55 to 0.9, the water leaves at about 0.8), back to carry (1.2 to 2)
  function throwW(f, s) {
    const FK = window.FigureKit, c = Pof(f, POSES.carry), b = Pof(f, POSES.throwBack), t = Pof(f, POSES.throw);
    if (s < 0.55) return FK.mix(c, b, smooth(s / 0.55));
    if (s < 1.2) return FK.mix(b, t, smooth((s - 0.55) / 0.35));
    return FK.mix(t, c, smooth((s - 1.2) / 0.8));
  }
  // beating the flames: hold up top, a quick swing down, a slap, and up again, every 1.2 s; the hide trails the swing
  function beat(f, t) {
    const FK = window.FigureKit, T = 1.2, u = (((t % T) + T) % T) / T;
    const down = u < 0.62 ? smooth((u - 0.32) / 0.28) : 1 - smooth((u - 0.68) / 0.32);
    const p = FK.mix(Pof(f, POSES.beatUp), Pof(f, POSES.beatDown), down);
    const vel = u < 0.62 ? win(u, 0.32, 0.62, 0.1) : -0.45 * win(u, 0.68, 1.0, 0.1);
    p.flop = 0.9 * vel - 0.5 * win(u, 0.6, 0.74, 0.05);
    p.lf0 = POSES.beatUp.lf0; p.lf1 = POSES.beatUp.lf1;
    p.k0 += 0.2 * down; p.k1 += 0.15 * down;
    return p;
  }
  // the tap moment, 0..4.5 s, over any base pose (his legs and where he looks stay the base's)
  const UPPER = ['lean', 'hx', 'hz', 'af0', 'af1', 'ao0', 'ao1', 'at0', 'at1', 'e0', 'e1'];
  function moment(f, s, base) {
    const b = base || Pof(f, {}), st = Pof(f, POSES.stretch), p = Object.assign({}, b);
    const k = win(s, 0.2, 3.6, 1.0), yawn = win(s, 1.0, 2.9, 0.5);
    for (const key of UPPER) p[key] = b[key] + (st[key] - b[key]) * k;
    p.hx -= 0.12 * yawn; p.lean -= 0.04 * yawn;
    p.ao0 += 0.04 * yawn * Math.sin(s * 13); p.ao1 += 0.04 * yawn * Math.sin(s * 13 + 1);
    // a little shake of the head once the arms come down
    p.hy += 0.18 * win(s, 3.4, 4.5, 0.3) * Math.sin((s - 3.4) * 11);
    p.eye = 1 - 0.9 * yawn;
    return p;
  }
  // running: long strides, the body forward, the free arm pumping; the bucket arm held out from the legs, swinging less
  function runPose(f, ph, amt, base) {
    const M = window.Motion, P = window.FigureKit.P;
    const p = P(Object.assign({}, f.base, base || {})), g = M.gait(ph, amt, M.legSwing(f.stride * 1.75, f.hipY), 0.75);
    for (const k in g) p[k] += g[k];
    p.k0 += 0.35 * amt; p.k1 += 0.35 * amt;
    p.e0 += 1.0 * amt; p.lean += 0.2 * amt; p.hx -= 0.12 * amt;
    if (f.prop === 'bucket') { p.af1 = 0.2 + 0.2 * Math.sin(ph + PI) * amt; p.e1 = 0.4; p.ao1 += 0.2 * amt; p.roll += 0.04 * amt; }
    else p.e1 += 1.0 * amt;
    p.y += 0.035 * amt * Math.abs(Math.sin(ph));
    p.hx += 0.05 * amt * Math.sin(ph * 2 + 0.6); p.hz += 0.05 * amt * Math.sin(ph);
    p.wk = amt;
    return p;
  }

  // ---------- the sheet ----------
  function sheet(f) {
    const q = new URLSearchParams(location.search), yaw = parseFloat(q.get('yaw')), name = q.get('anim'), view = q.get('view');
    const anims = {
      doze: (t) => doze(f, t), wake: (t) => wake(f, t % 5), throw: (t) => throwW(f, t % 2.6), beat: (t) => beat(f, t),
      yawn: (t) => moment(f, t % 5.5, doze(f, 0)), yawnStand: (t) => moment(f, t % 5.5, Pof(f, {})), run: (t) => runPose(f, t * TAU * 1.5, 1),
    };
    const anim = anims[name];
    f.prop = q.get('prop') || (name === 'throw' || name === 'run' ? 'bucket' : name === 'beat' ? 'hide' : 'none');
    const camp = q.has('camp') ? q.get('camp') === '1' : (view === 'pose' && !anim) || name === 'doze' || name === 'wake' || name === 'yawn';
    const over = {};
    for (const kv of (q.get('p') || '').split(',')) { const [k, v] = kv.split(':'); if (v !== undefined) over[k] = parseFloat(v); }
    const eyes = f.eyes;
    if (anim) f.eyes = { scale: { y: 1 } };
    const pose1 = f.pose;
    f.pose = (p) => {
      const a = Object.assign(anim ? anim(performance.now() / 1000) : p, over);
      if (!isNaN(yaw)) f.root.rotation.y = yaw;
      pose1(a);
      if (!camp) { f.campNode.scale.setScalar(1e-4); if (f.prop !== 'bucket') f.bucket.scale.setScalar(1e-4); }
      if (anim) eyes.scale.y = a.eye !== undefined ? a.eye : window.Motion.blink(performance.now() / 1000, 1.3);
      else if (view === 'pose' && q.get('pose') === 'doze') eyes.scale.y = 0.1;
    };
    return f;
  }

  window.CHARACTERS.lionGuard = {
    name: 'Lion night guard',
    note: 'the Lion spearman off duty: helmet off, a blue-grey wool cloak, his shield and spear by his log',
    build(ctx, B, kit, rig) { return sheet(make(ctx, B, kit, rig, {})); },
    make, doze, wake, throw: throwW, beat, moment, run: runPose,
    poses: POSES,
  };
})();
