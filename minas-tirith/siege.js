// siege.js: Mordor's siege works, the fire trenches, the camp, the arrows, and the black ships with the King's banner
// (DESIGN.md 2, 7, 9, "Gentle handling"; research.md 1, 4 (the device), 5 (Grond, the engines), 11). Every time comes from
// MT.times (index.html); nothing here keeps its own clock. Everything is a pure function of the cycle second.
//
//   Grond: a ram 30 m long (a quarter of the book's hundred feet... and a little more) on a wheeled frame under a dark
//     plated housing ("upon its housing no fire would catch", V 4), the log hung on three pairs of great chains, its head
//     a blocky wolf's head of black steel (blunt, ears up, no teeth). Drawn up MT.paths.grond (its HEAD's path) over
//     grond.leave-arrive by four beasts on chains (people.js draws the beasts and the trolls), stopping with the head at
//     z 3.2; the chains dropped as the beasts are unhitched; three strokes (a long draw-back, a mighty swing, the blow at
//     each MT.times.grondStrokes, the third bursting the gate: city.js breaks the doors); hauled back to z 15 over
//     haulBack and left there until the reset.
//   The six engines "for the casting of missiles": counterweight throwing engines behind log screens at spots.ENGINES,
//     wound, loaded and loosed for every MT.times.engines shot; stones (thump on the black wall and drop to its foot, or a
//     puff of dust in a street) and fire-pots (glowing balls trailing smoke, bursting on a roof; city.js lights the roof).
//     Set on fire by the Riders at enginesBurn.at[i] (flames on the frames, smoke, then charred), with nobody in them.
//   Two siege towers, rolled from MT.siegeTowers[i].from to .to over siegeTowers.creep, stopped short of the wall, burnt
//     over siegeTowers.burn.
//   The fire trenches: a ring of two low earth banks at MT.trench with a bed of embers and low flames between, glowing
//     in the Darkness, dying down over trenchesDie, lit again under the smoke (trenchesRelit). pelennor.js smokes them.
//   Mordor's camp: black tents, wagons, braziers, banners black with the Red Eye and black-and-red, and the great Red
//     Eye banner at MT.redEye. Abandoned when the host flees (nothing here moves but the banners).
//   The black ships: four, black sails, coming up Anduin along MT.paths.ships over ships.up; the first unfurls the
//     banner of the King at ships.bannerUnfurled (black, the White Tree in blossom, seven white stars about it and a
//     crown of mithril and gold above, research 4); sails taken in; gangplanks down to the Harlond's quay at `landing`.
//   Arrows: every MT.times.volleys volley, instanced, landing `flight` s later in the black wall's face and battlements,
//     the ground, and Grond's housing (where they ride along with it). Never in anyone.
//
// Shared (all pure functions of cycle time, plus the current values):
//   ctx.grond = { length, half, x, y, z, yaw, pitch, d, phase ('camp'|'road'|'gate'|'haul'|'back'), speed (m/s, + toward
//     the gate), wheelAngle, theta (the chains' angle), swing (m the log is forward of rest), lift (m it's raised),
//     stroke (0-2 while a stroke is under way, else -1), strokeU (0..1 of that stroke, the troll anim's u),
//     head (Vector3: the wolf's snout tip), handles [6 Vector3: the bar ends for MT.grond.trolls[i]'s hands, swinging],
//     yokes [4 Vector3: where each beast's yoke ring belongs], hitches [4 Vector3: the chains' ends on Grond],
//     hitched [4: 1 hitched, 0 dropped], beastYaw, unhitchAt [4 s], strokes,
//     at(ct, out) → { x, y, z, yaw, pitch, d, haul, phase, speed }, swingAt(ct, out) → { theta, swing, lift, stroke, u },
//     toWorld(ct, lx, ly, lz, out) (Grond's frame: x across, y up, +z toward the gate, origin the head's rest point on
//     the ground; the log's parts add swing/lift), handleAt(i, ct, out), yokeAt(i, ct, out) (+ .hitched),
//     yokeLive: null (people.js may set [4 Vector3] it keeps current: its beasts' yoke pivots; the chains then run to them) }
//   ctx.siege = { engines: [{ x, y, z, yaw, deg, shots, burnAt, armAt(ct) (the arm's angle from upright, + back),
//     windlass, trough, pile, crew: [3 Vector3], fire, scorch (current), fireAt(ct), scorchAt(ct) }],
//     impacts: [{ id, t, at: Vector3, kind, roof, size, engine }] (every stone and fire-pot, in order),
//     stones: [{ t, at: Vector3 }] (where the stones come to rest, until the smoke),
//     towers: [{ at(ct, out) → { x, y, z, yaw }, top (Vector3, the fighting platform's middle, current), fire, scorch }],
//     trench: { burnAt(ct) (0..1) }, camp: { tents: [{ x, z, yaw, hx, hz }], redEye: Vector3 },
//     volleyLandings: [{ i, t, land, side, aim, falls, at: Vector3, spots: [[x, y, z], ...] }], volleyLanding(i) }
//     armies.js may say where its fallen lie: ctx.armies.volleyFalls = { [i]: [[x, z], ...] } (read on the first frame):
//     the arrows then land at least 1.2 m from them.
//   ctx.ships = { length, beam, deckY (local), list: [{ x, y, z, yaw, vis (0..1), moored (0..1), deck: [10 Vector3],
//     plank: { top, bottom, down } | null }] (current), deckLocal: [[lx, ly, lz], ...], at(i, ct, out) → { x, y, z, yaw,
//     roll, pitch, vis, moored }, toWorld(i, lx, ly, lz, ct, out), plankAt(i, ct, out) → { top, bottom, down } | null
//     (ships 0 and 1 lie alongside the quay; 2 and 3 at anchor have no plank), arriveAt [4 s], banner: { at (Vector3),
//     unfurled (0..1) } }
//
// Draws: the static world (one vertex-coloured material, merged by the base), one skinned mesh for every moving part
// (rigid bones; flags flutter and the engines and towers char in its shader), the embers, smoke and dust, stones and
// bits, arrows, flames, glows (points). 8 in all.
(function () {
  'use strict';
  const THREE = window.THREE;
  const PI = Math.PI, TAU = PI * 2, D2R = PI / 180;
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const smooth = (x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
  const easeOut = (x) => { const c = clamp01(x); return 1 - (1 - c) * (1 - c); };
  const easeInOut = (p) => { p = clamp01(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  const lerp = (a, b, k) => a + (b - a) * k;
  const angLerp = (a, b, k) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + d * k; };
  const V3 = THREE.Vector3;
  const UP = new V3(0, 1, 0), ZAX = new V3(0, 0, 1);
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // colours (DESIGN.md 1; ours where the book is silent)
  const COL = {
    timber: 0x6e5238, timberDark: 0x4f3b28, timberLight: 0x8a6a48, iron: 0x34322f, ironLight: 0x5a564f, rope: 0xa08a64,
    steel: 0x2c2d33, steelLight: 0x4c4f58, steelEye: 0x9aa0aa, plate: 0x34302d, plate2: 0x3e3935, hide: 0x5a4232, hide2: 0x4a3628,
    stone: 0x8e887c, stoneLight: 0xaaa394, pot: 0x7a4a2e, potDark: 0x55321f, earth: 0x5f4c38, earthDark: 0x3f342a, ember: 0xff7a26,
    tent: 0x2c2828, tent2: 0x242122, tentRed: 0x8e2620, black: 0x1e1a1a, red: 0xb3261e, eye: 0xe0581e, eyeIn: 0xffb347,
    hull: 0x2c2724, hullDark: 0x201c1a, wale: 0x45392f, deck: 0x6b5842, sail: 0x2a292e, mast: 0x4a3c2e,
    sable: 0x1c1b20, white: 0xf2f0ea, silver: 0xdfe3e8, gold: 0xe0b440, leather: 0x4a3426, brazier: 0x3a3532,
  };
  const RESET = 594;               // MT.times.reset: under the full smoke everything goes back
  const CLEAR = [590, 593];        // the stuck arrows and the lying stones shrink away under the smoke

  let ctx, MT, TM, spots, WATER_Y;
  const _v = new V3(), _v2 = new V3(), _v3 = new V3(), _v4 = new V3(), _a = new V3();
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new V3(1, 1, 1);
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4();
  const _e = new THREE.Euler();
  const _c = new THREE.Color();

  // ---------- geometry: pieces with baked vertex colours ----------
  // A builder collects triangles (B.M places the current object), shaded darker toward the object's base. A skinned
  // builder also tags each vertex with its bone (B.b), its flutter (aFlap) and the part that chars (aPart: 1-6 the
  // engines, 7-8 the towers).
  function builder(skinned) { return { pos: [], col: [], bone: [], flap: [], part: [], skinned, M: new THREE.Matrix4(), shadeH: 3, lo: 0.62, b: 0, pt: 0, shade: null }; }
  function X(x, y, z, rx, ry, rz, sx, sy, sz) {
    return new THREE.Matrix4().compose(new V3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
      new V3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
  }
  function frame(B, x, y, z, yaw) { B.M.compose(_v.set(x, y, z), _q.setFromAxisAngle(UP, yaw || 0), _s.set(1, 1, 1)); return B.M; }
  const linCache = new Map();
  const L = (hex) => { let c = linCache.get(hex); if (!c) { c = ctx.lin(hex); linCache.set(hex, c); } return c; };
  // put(B, geometry, colour, { m: local matrix, t: tint, col(cx, cy, cz): colour per face, sh: false (no shade),
  //   flap: { n: [x, y, z] normal in the object frame (length 2 marks the King's banner), w(lx, ly, lz) → 0..1 } })
  function put(B, geo, hex, opt) {
    opt = opt || {};
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (opt.m) g.applyMatrix4(opt.m);
    const lp = g.attributes.position.array.slice();
    g.applyMatrix4(B.M);
    const wp = g.attributes.position.array, n = wp.length / 3, tint = opt.t || 1;
    for (let i = 0; i < n; i += 3) {
      const cx = (lp[i * 3] + lp[i * 3 + 3] + lp[i * 3 + 6]) / 3, cy = (lp[i * 3 + 1] + lp[i * 3 + 4] + lp[i * 3 + 7]) / 3, cz = (lp[i * 3 + 2] + lp[i * 3 + 5] + lp[i * 3 + 8]) / 3;
      const c = L(opt.col ? opt.col(cx, cy, cz) : hex);
      const j = 0.95 + 0.1 * ctx.hash(Math.round(cx * 50), Math.round(cy * 50), Math.round(cz * 50), 7);
      for (let k = 0; k < 3; k++) {
        const vi = i + k, y = lp[vi * 3 + 1];
        const sh = opt.sh === false ? 1 : B.shade ? B.shade(lp[vi * 3], y, lp[vi * 3 + 2]) : B.lo + (1 - B.lo) * clamp01(y / B.shadeH);
        const f = sh * j * tint;
        B.pos.push(wp[vi * 3], wp[vi * 3 + 1], wp[vi * 3 + 2]);
        B.col.push(c.r * f, c.g * f, c.b * f);
        if (B.skinned) {
          B.bone.push(B.b);
          if (opt.flap) { const w = opt.flap.w(lp[vi * 3], y, lp[vi * 3 + 2]); B.flap.push(opt.flap.n[0], opt.flap.n[1], opt.flap.n[2], w); }
          else B.flap.push(0, 0, 0, 0);
          B.part.push(B.pt);
        }
      }
    }
  }
  // a geometry from raw triangles; tri() flips a triangle to face `out` (so windings never come out inside out)
  function triGeo(arr) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return g; }
  function tri(arr, a, b, c, out) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) arr.push(...a, ...c, ...b); else arr.push(...a, ...b, ...c);
  }
  const quad = (arr, a, b, c, d, out) => { tri(arr, a, b, c, out); tri(arr, a, c, d, out); };
  function finish(B) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
    if (B.skinned) {
      const n = B.bone.length, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { si[i * 4] = B.bone[i]; sw[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      g.setAttribute('aFlap', new THREE.Float32BufferAttribute(B.flap, 4));
      g.setAttribute('aPart', new THREE.Float32BufferAttribute(B.part, 1));
    }
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  const box = (w, h, d, a, b, c) => new THREE.BoxGeometry(w, h, d, a || 1, b || 1, c || 1);
  const cylX = (r, len, seg) => new THREE.CylinderGeometry(r, r, len, seg || 8).rotateZ(PI / 2);
  const cylZ = (r, len, seg) => new THREE.CylinderGeometry(r, r, len, seg || 8).rotateX(PI / 2);
  const rock = (r, seed, amt) => ctx.jitterGeo(new THREE.OctahedronGeometry(r, 0), (amt === undefined ? 0.3 : amt) * r, seed);
  // a square timber from a to b (object frame), w thick
  function beam(B, a, b, w, hex, opt) {
    const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const m = new THREE.Matrix4().compose(new V3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new V3(1, 1, 1));
    if (opt && opt.m) m.premultiply(opt.m);
    put(B, box(w, len, (opt && opt.d) || w), hex, Object.assign({}, opt, { m }));
  }

  // ---------- bones ----------
  let skinMesh = null;
  const bones = [];
  let nBones = 1;                 // bone 0: the world (fixed): the camp's banners
  const newBone = () => nBones++;
  function setBone(i, m) { const b = bones[i]; b.matrix.copy(m); b.matrixWorldNeedsUpdate = true; }
  // a segment bone: unit geometry along +y from 0 to 1, stretched from a to b
  function segBone(i, a, b) {
    _v.subVectors(b, a); const len = _v.length();
    if (len < 1e-4) { setBone(i, ZERO); return; }
    _q.setFromUnitVectors(UP, _v.multiplyScalar(1 / len));
    setBone(i, _m.compose(a, _q, _s.set(1, len, 1)));
  }

  // shader uniforms for the skinned mesh: flags flutter (uFT time, uFA amount, uFTap the King's banner's own stir),
  // and the engines and towers char (uScorch[part - 1])
  const FU = { uFT: { value: 0 }, uFA: { value: 0.2 }, uFTap: { value: 0 }, uScorch: { value: [0, 0, 0, 0, 0, 0, 0, 0] } };

  // =====================================================================================================
  // GROND (research 5: "a hundred feet in length", its head of black steel "forged into the shape of a wolf's head",
  // hung on great chains under a housing; drawn by great beasts; its crew of mountain-trolls)
  // Grond's frame: x across, y up, +z toward the gate (it faces west: yaw PI), origin on the ground under the head's
  // rest point; s = -z is the distance back from the head. The log swings as a parallel pendulum: the three pairs of
  // chains turn about their tops by theta and the log moves Lc sin(theta) forward and Lc (1 - cos(theta)) up.
  // =====================================================================================================
  const GR = {
    LOGY: 2.4, LOGR: 0.85, PIV: 10.5, ATT: 3.25, CHAINS: [3.4, 10, 18.2], BARS: [2.9, 7.2, 12.2], BARY: 2.3, BARX: 4.1,
    WR: 1.0, WY: 1.0, WX: 2.75, AXLES: [1.5, 9.5, 18, 26.5], POSTS: [-2.5, 16.5, 22, 27, 30], LEN: 30, EAVE: 10.9, RIDGE: 12.7, HW: 3.0, SKIRT: 8.1,
    // the beasts: their yoke rings (s, x out), and the chains' hitches on the frame
    YOKE: [[2.0, 6.4], [8.5, 6.4]], HITCH: [[4.2, 2.65], [10.7, 2.65]], YOKEY: 2.2,
  };
  const LC = GR.PIV - GR.ATT;
  const TH_F = Math.asin(3.95 / LC), TH_F3 = Math.asin(4.3 / LC), TH_B = -Math.asin(3.0 / LC);
  let Lg = 0, GPATH = null;
  const GB = {};
  const grondState = { x: 0, y: 0, z: 0, yaw: PI, pitch: 0, d: 0, haul: 0, phase: 'camp', speed: 0 };
  const swingState = { theta: 0, swing: 0, lift: 0, stroke: -1, u: 0 };
  const grondM = new THREE.Matrix4();
  // metres along a route with a trapezoid speed: accelerate over ta, cruise, slow over td; L in T seconds
  function rampS(t, T, ta, td, Ltot) {
    const vmax = Ltot / (T - ta / 2 - td / 2);
    if (t <= 0) return 0;
    if (t < ta) return 0.5 * vmax * t * t / ta;
    if (t < T - td) return 0.5 * vmax * ta + vmax * (t - ta);
    if (t < T) { const r = T - t; return Ltot - 0.5 * vmax * r * r / td; }
    return Ltot;
  }
  function rampV(t, T, ta, td, Ltot) {
    const vmax = Ltot / (T - ta / 2 - td / 2);
    if (t <= 0 || t >= T) return 0;
    if (t < ta) return vmax * t / ta;
    if (t < T - td) return vmax;
    return vmax * (T - t) / td;
  }
  function grondAt(ct, out) {
    out = out || {};
    const G = TM.grond;
    let d = 0, haul = 0, phase = 'camp', speed = 0;
    if (ct >= G.leave && ct < RESET) {
      const T = G.arrive - G.leave;
      d = rampS(Math.min(ct - G.leave, T), T, 5, 6, Lg);
      speed = rampV(ct - G.leave, T, 5, 6, Lg);
      phase = ct < G.arrive ? 'road' : 'gate';
      if (ct >= G.haulBack[0]) {
        const HB = G.haulBack, k = (ct - HB[0]) / (HB[1] - HB[0]);
        haul = (MT.grond.back - MT.grond.rest) * smooth(k);
        if (k < 1) { phase = 'haul'; speed = -(MT.grond.back - MT.grond.rest) * 6 * clamp01(k) * (1 - clamp01(k)) / (HB[1] - HB[0]); }
        else phase = 'back';
      }
    }
    ctx.routeAt(GPATH, d, _rt);
    // the heading: the path's, eased round its corners
    const yaw = _rt.yaw;
    out.x = _rt.x - Math.sin(yaw) * haul; out.z = _rt.z - Math.cos(yaw) * haul;
    // on the ground: the front and back axles
    const fx = out.x - Math.sin(yaw) * GR.AXLES[0], fz = out.z - Math.cos(yaw) * GR.AXLES[0];
    const bx = out.x - Math.sin(yaw) * GR.AXLES[3], bz = out.z - Math.cos(yaw) * GR.AXLES[3];
    const yF = ctx.groundY(fx, fz), yB = ctx.groundY(bx, bz);
    out.pitch = Math.atan2(yF - yB, GR.AXLES[3] - GR.AXLES[0]);
    out.y = yF + (yF - yB) / (GR.AXLES[3] - GR.AXLES[0]) * GR.AXLES[0];
    out.y -= resetSink(ct);
    out.yaw = yaw; out.d = d; out.haul = haul; out.phase = phase; out.speed = speed;
    return out;
  }
  // (integration) the reset under the final smoke: Grond and the siege towers sink out of sight into the smoke before
  // they're put back (their roofs showed through it), and rise again in the camp under it
  const resetSink = (ct) => (ct >= 589.5 && ct < 594 ? 17 * smooth((ct - 589.5) / 3.5) : ct >= 594 && ct < 598.5 ? 17 * (1 - smooth((ct - 595) / 3.2)) : 0);
  const _rt = { x: 0, z: 0, yaw: 0 };
  // the chains' angle: three strokes (troll swing(u) over 4 s: draw back 0-0.4, heave 0.4-0.58, the blow at 0.58)
  function swingAt(ct, out) {
    out = out || {};
    const S = TM.grond.strokes;
    out.theta = 0; out.stroke = -1; out.u = 0;
    for (let i = 0; i < 3; i++) {
      const u = (ct - (S[i] - 2.32)) / 4;
      if (u < 0 || u >= 1) continue;
      const fwd = i === 2 ? TH_F3 : TH_F;
      let th;
      if (u < 0.4) th = TH_B * smooth(u / 0.4);
      else if (u < 0.58) { const k = (u - 0.4) / 0.18; th = TH_B + (fwd - TH_B) * k * k * (2 - k); }
      else { const w = (u - 0.58) * 4; th = fwd * Math.exp(-1.7 * w) * Math.cos(2.4 * w) * (1 - smooth((w - 1.1) / 0.58)); }
      out.theta = th; out.stroke = i; out.u = u;
      break;
    }
    // swaying a little on the road, and settling after it stops and after the haul
    const G = TM.grond;
    if (ct >= G.leave && ct < G.arrive + 3) { const k = smooth((ct - G.leave) / 4) * (1 - smooth((ct - G.arrive + 1) / 4)); out.theta += 0.035 * k * Math.sin((ct - G.leave) * 1.9); }
    if (ct >= G.arrive - 1 && ct < G.arrive + 4) { const w = ct - G.arrive + 1; out.theta += 0.06 * Math.sin(w * 2.2) * Math.exp(-0.9 * w) * smooth(w / 0.6); }
    if (ct >= G.haulBack[1] - 1 && ct < G.haulBack[1] + 4) { const w = ct - G.haulBack[1] + 1; out.theta -= 0.05 * Math.sin(w * 2.2) * Math.exp(-0.9 * w) * smooth(w / 0.6); }
    out.swing = LC * Math.sin(out.theta); out.lift = LC * (1 - Math.cos(out.theta));
    return out;
  }
  // the frame's jolt at each blow: thrown back a few centimetres, settling
  function grondJolt(ct) {
    let j = 0;
    for (const b of TM.grond.strokes) { const u = ct - b; if (u >= 0 && u < 0.8) j += Math.sin(Math.min(1, u / 0.05) * PI / 2) * Math.exp(-6 * u) * Math.cos(18 * u); }
    return j;
  }
  function grondMatrix(ct, out) {
    grondAt(ct, grondState);
    const jolt = grondJolt(ct);
    _e.set(-grondState.pitch, grondState.yaw, 0, 'YXZ');
    _q2.setFromEuler(_e);
    out.compose(_v4.set(grondState.x, grondState.y, grondState.z), _q2, _s.set(1, 1, 1));
    if (jolt) out.multiply(_m3.makeTranslation(0, 0, -0.09 * jolt));
    return out;
  }
  function buildGrond(K) {
    K.M.identity(); K.pt = 0;
    // ---- the frame (bone: body) ----
    GB.body = newBone(); K.b = GB.body; K.shadeH = 11; K.lo = 0.5;
    const zS = (s) => -s;
    const sills = [GR.POSTS[0] - 0.5, GR.LEN + 0.4];
    for (const sx of [-1, 1]) {
      put(K, box(0.5, 0.5, sills[1] - sills[0]), COL.timberDark, { m: X(sx * 2.3, 1.2, zS((sills[0] + sills[1]) / 2)) });
      // posts and the eaves beams
      for (const s of GR.POSTS) put(K, box(0.55, GR.EAVE - 1.45, 0.55), COL.timber, { m: X(sx * 2.3, 1.45 + (GR.EAVE - 1.45) / 2 - 0.25, zS(s)) });
      put(K, box(0.5, 0.6, sills[1] - sills[0] + 0.6), COL.timberDark, { m: X(sx * 2.45, GR.EAVE - 0.3, zS((sills[0] + sills[1]) / 2)) });
      // braces in the rear bays
      for (let k = 1; k < GR.POSTS.length - 1; k++) beam(K, [sx * 2.32, 1.6, zS(GR.POSTS[k])], [sx * 2.32, GR.EAVE - 0.8, zS(GR.POSTS[k + 1])], 0.3, COL.timberDark);
      // a deep knee at the front posts, carrying the long span
      beam(K, [sx * 2.32, GR.EAVE - 3.2, zS(GR.POSTS[0])], [sx * 2.32, GR.EAVE - 0.4, zS(GR.POSTS[0] + 3.2)], 0.36, COL.timberDark);
      beam(K, [sx * 2.32, GR.EAVE - 3.2, zS(GR.POSTS[1])], [sx * 2.32, GR.EAVE - 0.4, zS(GR.POSTS[1] - 3.2)], 0.36, COL.timberDark);
      // iron rings for the hauling chains at the back corners
      put(K, box(0.3, 0.3, 0.3), COL.iron, { m: X(sx * 2.6, 1.2, zS(GR.LEN + 0.5)) });
      // the beasts' hitch rings
      for (const H of GR.HITCH) put(K, box(0.34, 0.34, 0.34), COL.ironLight, { m: X(sx * H[1], 1.25, zS(H[0])) });
    }
    for (const s of [GR.POSTS[0], GR.POSTS[1], GR.LEN]) {
      put(K, box(4.9, 0.45, 0.5), COL.timberDark, { m: X(0, 1.0, zS(s)) });
      put(K, box(5.0, 0.5, 0.5), COL.timberDark, { m: X(0, GR.EAVE - 0.3, zS(s)) });
    }
    // the axles
    for (const s of GR.AXLES) put(K, box(GR.WX * 2 + 0.2, 0.28, 0.28), COL.iron, { m: X(0, GR.WY, zS(s)) });
    // the housing: a pitched roof of dark plates (seams as bands), gable ends, skirts hanging down the sides
    {
      const arr = [], z0 = zS(GR.POSTS[0] - 0.9), z1 = zS(GR.LEN + 0.6), N = 8;
      const E = GR.EAVE, R = GR.RIDGE, H = GR.HW;
      for (let i = 0; i < N; i++) {
        const za = lerp(z0, z1, i / N), zb = lerp(z0, z1, (i + 1) / N);
        quad(arr, [-H, E, za], [0, R, za], [0, R, zb], [-H, E, zb], [-1, 2, 0]);
        quad(arr, [H, E, za], [0, R, za], [0, R, zb], [H, E, zb], [1, 2, 0]);
        quad(arr, [-H, E, za], [H, E, za], [H, E, zb], [-H, E, zb], [0, -1, 0]);
      }
      tri(arr, [-H, E, z0], [H, E, z0], [0, R, z0], [0, 0, 1]);
      tri(arr, [-H, E, z1], [H, E, z1], [0, R, z1], [0, 0, -1]);
      K.shade = (x, y) => (y < E + 0.01 ? 0.55 : 0.85 + 0.15 * clamp01((y - E) / (R - E)));
      put(K, triGeo(arr), COL.plate, { col: (cx, cy, cz) => (Math.floor((cz - z0) / ((z1 - z0) / N) + 0.001) % 2 ? COL.plate2 : COL.plate) });
      K.shade = null;
      // the ridge cap and the plates' iron strips down the slopes
      put(K, box(0.5, 0.3, Math.abs(z1 - z0) + 0.2), COL.iron, { m: X(0, R + 0.05, (z0 + z1) / 2) });
      // skirts: dark hides plated with iron, hanging from the eaves (leaving the crew room below)
      for (const sx of [-1, 1]) {
        put(K, box(0.18, E - GR.SKIRT, Math.abs(z1 - z0)), COL.plate, { m: X(sx * (H - 0.05), (E + GR.SKIRT) / 2, (z0 + z1) / 2) });
        put(K, box(0.22, 0.18, Math.abs(z1 - z0)), COL.iron, { m: X(sx * (H - 0.03), GR.SKIRT + 0.06, (z0 + z1) / 2) });
      }
    }
    // ---- the wheels, an axle (two wheels) to a bone ----
    GB.wheels = [];
    for (const s of GR.AXLES) {
      const b = newBone(); GB.wheels.push(b); K.b = b; K.shadeH = 2; K.lo = 0.7;
      for (const sx of [-1, 1]) {
        put(K, cylX(GR.WR, 0.42, 7), COL.timberDark, { m: X(sx * GR.WX, 0, 0) });
        put(K, box(0.46, GR.WR * 2.02, 0.22), COL.iron, { m: X(sx * GR.WX, 0, 0) });
      }
    }
    // ---- the log and the wolf's head (bone: log; built at rest) ----
    GB.log = newBone(); K.b = GB.log; K.shadeH = 3.6; K.lo = 0.55;
    {
      const Y = GR.LOGY, logBack = 24.5, logFront = 2.7;
      put(K, cylZ(GR.LOGR, logBack - logFront, 8), COL.timberDark, { m: X(0, Y, zS((logBack + logFront) / 2), 0, 0, PI / 8) });
      for (const s of [6.4, 13.6, 20.6]) put(K, cylZ(GR.LOGR + 0.1, 0.45, 8), COL.iron, { m: X(0, Y, zS(s), 0, 0, PI / 8) });
      // the head: black steel, blocky, blunt; ears up, two pale eyes, no teeth
      const st = (cx, cy) => (cy > Y + 0.8 ? COL.steelLight : COL.steel);
      put(K, box(2.1, 1.8, 1.45), COL.steel, { m: X(0, Y + 0.15, -2.0), col: st });
      put(K, cylZ(1.08, 0.5, 8), COL.steelLight, { m: X(0, Y, zS(2.95), 0, 0, PI / 8) });
      // a long muzzle, tapering forward, a little low; the jaw's line a darker band
      {
        const g = box(1.2, 1.0, 1.45);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) { p.setX(i, p.getX(i) * 0.66); p.setY(i, p.getY(i) * 0.72 - 0.08); }
        put(K, g, COL.steel, { m: X(0, Y - 0.2, -0.73), col: (cx, cy) => (cy < Y - 0.45 ? COL.iron : cy > Y + 0.1 ? COL.steelLight : COL.steel) });
      }
      put(K, box(0.46, 0.3, 0.2), COL.iron, { m: X(0, Y - 0.02, -0.02) });   // the nose
      put(K, box(2.2, 0.3, 0.4), COL.steelLight, { m: X(0, Y + 0.95, -1.42) });   // the brow
      for (const sx of [-1, 1]) {
        put(K, new THREE.ConeGeometry(0.42, 1.3, 4), COL.steel, { m: X(sx * 0.62, Y + 1.62, -2.3, -0.3, PI / 4, sx * -0.12), col: () => COL.steelLight });
        put(K, box(0.3, 0.17, 0.06), COL.steelEye, { m: X(sx * 0.52, Y + 0.62, -1.26), sh: false });
        // cheek plates flaring back
        put(K, box(0.2, 1.1, 1.1), COL.steel, { m: X(sx * 1.1, Y - 0.05, -2.15, 0, sx * 0.14, 0) });
      }
      // the crossbars the trolls take hold of (MT.grond.trolls, about 1.6 m in front of each), out through the frame
      for (const s of GR.BARS) {
        put(K, box(GR.BARX * 2, 0.24, 0.24), COL.timberLight, { m: X(0, GR.BARY, zS(s)) });
        for (const sx of [-1, 1]) put(K, box(0.9, 0.3, 0.3), COL.leather, { m: X(sx * (GR.BARX - 0.6), GR.BARY, zS(s)) });
      }
      // the rings the chains hang from
      for (const s of GR.CHAINS) put(K, box(1.0, 0.24, 0.36), COL.iron, { m: X(0, GR.ATT - 0.05, zS(s)) });
    }
    // ---- the chains, a pair to a bone turning about their tops ----
    GB.chains = [];
    for (let k = 0; k < GR.CHAINS.length; k++) {
      const b = newBone(); GB.chains.push(b); K.b = b; K.shadeH = 1; K.lo = 1;
      for (const sx of [-1, 1]) beam(K, [sx * 2.2, 0, 0], [sx * 0.38, -LC, 0], 0.17, COL.iron);
    }
    // ---- the beasts' chains (segment bones) ----
    GB.traces = [];
    K.shadeH = 1; K.lo = 1;
    for (let i = 0; i < 4; i++) { const b = newBone(); GB.traces.push(b); K.b = b; put(K, box(0.14, 1, 0.14), COL.iron, { m: X(0, 0.5, 0) }); }
  }
  // the beasts' yoke rings and hitches (Grond's frame), in MT.grond.trolls' order of sides: i 0, 2 west side... we use
  // i = row * 2 + side (side 0: local -x, side 1: local +x)
  function yokeLocal(i, out) { const r = i >> 1, sx = i & 1 ? 1 : -1; return out.set(sx * GR.YOKE[r][1], GR.YOKEY, -GR.YOKE[r][0]); }
  function hitchLocal(i, out) { const r = i >> 1, sx = i & 1 ? 1 : -1; return out.set(sx * GR.HITCH[r][1], 1.25, -GR.HITCH[r][0]); }
  const UNHITCH = [];
  // 1 hitched .. 0 the chain lying on the ground
  function hitchedAt(i, ct) {
    if (ct >= RESET || ct < TM.grond.arrive) return 1;
    return 1 - smooth((ct - UNHITCH[i]) / 0.7);
  }
  const TROLL_BAR = [];   // for MT.grond.trolls[i]: [bar index, local x]
  function placeGrond(ct) {
    grondMatrix(ct, grondM);
    swingAt(ct, swingState);
    setBone(GB.body, grondM);
    const wa = (grondState.d - grondState.haul) / GR.WR;
    for (let k = 0; k < GB.wheels.length; k++) setBone(GB.wheels[k], _m.multiplyMatrices(grondM, _m2.makeTranslation(0, GR.WY, -GR.AXLES[k]).multiply(_m3.makeRotationX(wa))));
    setBone(GB.log, _m.multiplyMatrices(grondM, _m2.makeTranslation(0, swingState.lift, swingState.swing)));
    for (let k = 0; k < GB.chains.length; k++) setBone(GB.chains[k], _m.multiplyMatrices(grondM, _m2.makeTranslation(0, GR.PIV, -GR.CHAINS[k]).multiply(_m3.makeRotationX(-swingState.theta))));
    // the beasts' chains: from the hitch to the yoke (people.js's own, if it says), or dropped on the ground
    const g = ctx.grond;
    for (let i = 0; i < 4; i++) {
      hitchLocal(i, _v).applyMatrix4(grondM);
      g.hitches[i].copy(_v);
      const h = hitchedAt(i, ct);
      g.hitched[i] = h;
      yokeLocal(i, g.yokes[i]).applyMatrix4(grondM);
      if (h > 0.999 && g.yokeLive && g.yokeLive[i]) _v2.copy(g.yokeLive[i]);
      else {
        _v2.copy(g.yokeLive && g.yokeLive[i] && h > 0 ? g.yokeLive[i] : g.yokes[i]);
        // dropped: the free end falls beside the frame and lies there
        _v3.set((i & 1 ? 1 : -1) * (GR.HITCH[i >> 1][1] + 1.6), 0.08, -(GR.HITCH[i >> 1][0] - 1.4)).applyMatrix4(grondM);
        _v3.y = ctx.groundY(_v3.x, _v3.z) + 0.08;
        _v2.lerp(_v3, 1 - h);
      }
      segBone(GB.traces[i], _v, _v2);
    }
    // what people.js needs, current
    g.x = grondState.x; g.y = grondState.y; g.z = grondState.z; g.yaw = grondState.yaw; g.pitch = grondState.pitch; g.d = grondState.d;
    g.phase = grondState.phase; g.speed = grondState.speed; g.wheelAngle = wa;
    g.theta = swingState.theta; g.swing = swingState.swing; g.lift = swingState.lift; g.stroke = swingState.stroke; g.strokeU = swingState.u;
    g.head.set(0, GR.LOGY - 0.2, swingState.swing).applyMatrix4(grondM); g.head.y += swingState.lift;
    for (let i = 0; i < 6; i++) handleLocal(i, g.handles[i]).applyMatrix4(grondM);
    GROND_TAG.set(0, GR.RIDGE + 0.5, -14).applyMatrix4(grondM);
  }
  function handleLocal(i, out) { const B = TROLL_BAR[i]; return out.set(B[1], GR.BARY + swingState.lift, -GR.BARS[B[0]] + swingState.swing); }
  const GROND_TAG = new V3();

  // =====================================================================================================
  // THE ENGINES (research 5: "great engines for the casting of missiles", set up from wagons behind cover)
  // Engine frame: +z toward its targets, x across, y up, origin on the ground under the axle. The arm's angle alpha: 0
  // upright (the long arm up, the counterweight down under the axle); + tips the long arm back (-z) and down.
  // Each engine's shots are its MT.times.engines entries: wound down over `wind`, loaded at `load`, let go at `release`.
  // =====================================================================================================
  const EN = { AX: 6.4, LONG: 9.5, SHORT: 2.4, SLING: 4.2, D: 0.75, AE: -45 * D2R, DRUM_Z: -4.0, DRUM_Y: 1.5, TURNS: 1.5 };
  EN.AC = Math.acos((0.7 - EN.AX) / EN.LONG);   // wound down: the tip 0.7 m off the ground behind
  const engines = [];
  function afterAlpha(u) { return EN.AE * Math.exp(-0.9 * u) * Math.cos(2.1 * u); }
  // an engine's state at cycle time ct (pure): alpha (the arm), beta (the sling's direction, as alpha), sway (the
  // counterweight), drum (the windlass's turn), rope (0..1 shown), mode
  function engineState(E, ct, st) {
    let s = null, si = -1;
    for (let i = 0; i < E.shots.length; i++) if (ct >= E.shots[i].wind[0]) { s = E.shots[i]; si = i; }
    st.sway = 0; st.rope = 0; st.mode = 'rest';
    st.drum = Math.max(0, si) * EN.TURNS * TAU;
    if (!s || ct >= RESET) { st.alpha = 0; st.drum = 0; if (ct >= RESET) st.drum = 0; }
    else if (ct < s.wind[1]) {
      const prev = si > 0 ? E.shots[si - 1] : null;
      const a0 = prev ? afterAlpha(s.wind[0] - prev.release - EN.D) : 0;
      const k = smooth((ct - s.wind[0]) / (s.wind[1] - s.wind[0]));
      st.alpha = a0 + (EN.AC - a0) * k; st.mode = 'wind';
      st.drum += EN.TURNS * TAU * k;
    } else if (ct < s.release) { st.alpha = EN.AC; st.mode = 'cocked'; st.drum += EN.TURNS * TAU; }
    else {
      st.drum += EN.TURNS * TAU;
      const r = ct - s.release;
      if (r < EN.D) { const k = r / EN.D; st.alpha = EN.AC - (EN.AC - EN.AE) * k * k; st.mode = 'release'; }
      else { st.alpha = afterAlpha(r - EN.D); st.mode = 'after'; }
      st.sway = 0.3 * Math.exp(-0.8 * r) * Math.sin(2.4 * r);
    }
    // the tip's height: the sling hangs, or lies forward in the trough as the tip comes down
    const tipY = EN.AX + EN.LONG * Math.cos(st.alpha);
    let beta = PI + (PI / 2) * clamp01((EN.SLING + 0.4 - tipY) / (EN.SLING + 0.4 - 0.7));
    if (s && ct >= s.release && ct < RESET) {
      const r = ct - s.release;
      if (r < EN.D) beta = 1.5 * PI - (1.5 * PI + PI / 6) * Math.pow(r / EN.D, 2.6);
      else { const u = r - EN.D; beta = -PI / 6 - (5 * PI / 6) * smooth(u / 0.9) + 0.3 * Math.exp(-2.2 * u) * Math.sin(5 * u); }
    }
    st.beta = beta;
    // the winding rope: there while it's wound, unhooked before the shot
    if (s && ct < RESET) st.rope = smooth((ct - (s.wind[0] - 0.8)) / 0.6) * (1 - smooth((ct - (s.wind[1] + 0.4)) / 0.5));
    st.shot = s;
    return st;
  }
  const EST = { alpha: 0, beta: PI, sway: 0, drum: 0, rope: 0, mode: 'rest', shot: null };
  // the engines burn (Rohan's right wing): flames grow, hold, die to embers and go out; the frame chars
  function engineFire(E, ct) {
    const a = E.burnAt;
    if (ct < a || ct >= RESET) return 0;
    const u = ct - a;
    return u < 5 ? smooth(u / 5) : u < 16 ? 1 : u < 34 ? 1 - 0.85 * smooth((u - 16) / 18) : 0.15 * (1 - smooth((u - 34) / 18));
  }
  const engineScorch = (E, ct) => (ct < E.burnAt || ct >= RESET ? 0 : smooth((ct - E.burnAt - 2) / 20));
  function buildEngine(W, K, E, i) {
    E.bBase = newBone(); E.bArm = newBone(); E.bBox = newBone(); E.bSling = newBone(); E.bDrum = newBone(); E.bRope = newBone();
    K.pt = i + 1;
    // ---- the frame (fixed) ----
    K.M.identity(); K.b = E.bBase; K.shadeH = 6; K.lo = 0.55;
    for (const sx of [-1, 1]) {
      put(K, box(0.46, 0.46, 13.2), COL.timberDark, { m: X(sx * 1.55, 0.23, -2.1) });
      beam(K, [sx * 1.45, 0.4, -3.3], [sx * 1.45, EN.AX - 0.15, 0], 0.38, COL.timber);
      beam(K, [sx * 1.45, 0.4, 3.3], [sx * 1.45, EN.AX - 0.15, 0], 0.38, COL.timber);
      beam(K, [sx * 1.45, 0.4, 0], [sx * 1.45, EN.AX - 0.3, 0], 0.3, COL.timberDark);
      put(K, box(0.36, 0.3, 4.4), COL.timberDark, { m: X(sx * 1.45, 3.0, 0) });
      put(K, box(0.56, 0.56, 0.8), COL.iron, { m: X(sx * 1.45, EN.AX, 0) });
      put(K, box(0.3, 2.0, 0.3), COL.timber, { m: X(sx * 1.35, 1.0, EN.DRUM_Z) });
      // side props
      beam(K, [sx * 3.4, 0.1, 0], [sx * 1.6, 3.0, 0], 0.3, COL.timberDark);
    }
    for (const z of [-8.3, EN.DRUM_Z - 0.9, 0, 3.8]) put(K, box(3.9, 0.36, 0.44), COL.timberDark, { m: X(0, 0.2, z) });
    put(K, box(0.95, 0.22, 4.8), COL.timberLight, { m: X(0, 0.5, -5.6) });   // the trough the sling lies in
    put(K, cylX(0.18, 3.4, 6), COL.iron, { m: X(0, EN.AX, 0) });
    // ---- the arm (axle at the origin, the long arm along +y) ----
    K.b = E.bArm; K.shadeH = 1; K.lo = 1;
    beam(K, [0, -0.1, 0], [0, EN.LONG * 0.55, 0], 0.52, COL.timber);
    beam(K, [0, EN.LONG * 0.55, 0], [0, EN.LONG, 0], 0.34, COL.timber);
    beam(K, [0, 0, 0], [0, -EN.SHORT - 0.25, 0], 0.62, COL.timberDark);
    put(K, box(0.9, 0.9, 0.9), COL.iron, {});
    for (const y of [EN.LONG * 0.3, EN.LONG * 0.6]) put(K, box(0.58, 0.18, 0.58), COL.iron, { m: X(0, y, 0) });
    put(K, box(0.24, 0.34, 0.3), COL.iron, { m: X(0, EN.LONG - 0.05, 0.16) });
    // ---- the counterweight box (hanging from the short arm's end) ----
    K.b = E.bBox; K.shadeH = 2.4; K.lo = 0.6;
    K.M.identity();
    for (const sx of [-1, 1]) beam(K, [sx * 0.45, 0.1, 0], [sx * 0.95, -0.95, 0], 0.16, COL.iron);
    put(K, box(2.25, 1.75, 1.85), COL.timberDark, { m: X(0, -1.85, 0) });
    put(K, box(2.31, 0.18, 1.91), COL.iron, { m: X(0, -1.2, 0) });
    put(K, box(2.31, 0.18, 1.91), COL.iron, { m: X(0, -2.5, 0) });
    put(K, box(2.0, 0.24, 1.6), COL.stone, { m: X(0, -0.92, 0), sh: false });
    // ---- the sling (a rope and the pouch, along +y) ----
    K.b = E.bSling; K.shadeH = 1; K.lo = 1;
    beam(K, [0, 0, 0], [0, EN.SLING - 0.25, 0], 0.08, COL.rope);
    put(K, box(0.55, 0.36, 0.5), COL.leather, { m: X(0, EN.SLING - 0.08, 0) });
    // ---- the windlass: a drum and two four-armed wheels (4-fold, so whole quarter turns match at the seam) ----
    K.b = E.bDrum; K.shadeH = 1; K.lo = 0.9;
    put(K, cylX(0.4, 2.3, 8), COL.timber, {});
    for (const sx of [-1, 1]) for (const r of [0, PI / 2]) put(K, box(0.16, 2.2, 0.16), COL.timberDark, { m: X(sx * 1.2, 0, 0, r, 0, 0) });
    // ---- the winding rope (a segment bone) ----
    K.b = E.bRope; K.shadeH = 1; K.lo = 1;
    put(K, box(0.09, 1, 0.09), COL.rope, { m: X(0, 0.5, 0) });
    K.pt = 0;

    // ---- the cover in front, a pile of stones and fire-pots, a wagon (the static world) ----
    W.M.copy(E.M); W.shadeH = 2.6; W.lo = 0.55;
    {
      const g = box(9.0, 2.8, 0.6, 9, 1, 1), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) if (p.getY(k) > 0 && Math.round(p.getX(k) + 4.5) % 2) p.setY(k, p.getY(k) + 0.45);
      put(W, g, COL.timber, { m: X(0, 1.4, 7.0), col: (cx) => (Math.floor((cx + 10) * 2) % 2 ? COL.timber : COL.timberDark) });
      for (const sx of [-1, 1]) beam(W, [sx * 3.2, 2.4, 6.75], [sx * 3.2, 0.05, 4.9], 0.3, COL.timberDark);
    }
    W.shadeH = 1.2; W.lo = 0.6;
    for (let k = 0; k < 5; k++) put(W, rock(0.42 + 0.12 * (k % 3), 31 + i * 7 + k), k % 2 ? COL.stone : COL.stoneLight, { m: X(-4.3 + (k % 3) * 0.85, 0.38 + (k > 2 ? 0.55 : 0), -2.5 + (k % 2) * 0.8 + (k > 2 ? 0.4 : 0)) });
    for (let k = 0; k < 3; k++) put(W, rock(0.34, 77 + i * 5 + k, 0.12), COL.pot, { m: X(-4.1 + k * 0.75, 0.32, 0.9), col: (cx, cy) => (cy > 0.45 ? COL.potDark : COL.pot) });
    if (i === 1 || i === 4) wagon(W, E, 4.6, -6.5, PI / 2 + 0.15, i);
    W.M.identity();
  }
  function wagon(W, E, lx, lz, yaw, seed) {
    const M0 = W.M.clone();
    W.M.multiply(X(lx, 0, lz, 0, yaw, 0)); W.shadeH = 1.6; W.lo = 0.55;
    put(W, box(1.9, 0.5, 3.8), COL.timber, { m: X(0, 1.05, 0) });
    put(W, box(2.0, 0.5, 0.12), COL.timberDark, { m: X(0, 1.5, 1.85) });
    put(W, box(2.0, 0.5, 0.12), COL.timberDark, { m: X(0, 1.5, -1.85) });
    for (const sx of [-1, 1]) {
      put(W, box(0.12, 0.5, 3.8), COL.timberDark, { m: X(sx * 0.95, 1.5, 0) });
      for (const z of [-1.3, 1.3]) put(W, cylX(0.6, 0.18, 6), COL.timberDark, { m: X(sx * 1.08, 0.6, z) });
    }
    beam(W, [0, 0.8, 1.9], [0, 0.3, 4.2], 0.16, COL.timberDark);
    for (let k = 0; k < 3; k++) put(W, rock(0.36, 91 + seed * 3 + k), COL.stone, { m: X(-0.4 + k * 0.4, 1.55, -0.8 + k * 0.7) });
    W.M.copy(M0);
  }
  function placeEngine(E, ct) {
    const st = engineState(E, ct, EST);
    _m2.makeTranslation(0, EN.AX, 0).multiply(_m3.makeRotationX(-st.alpha));
    setBone(E.bArm, _m.multiplyMatrices(E.M, _m2));
    // the short arm's end and the long arm's tip (engine frame)
    const ca = Math.cos(st.alpha), sa = Math.sin(st.alpha);
    _m2.makeTranslation(0, EN.AX - EN.SHORT * ca, EN.SHORT * sa).multiply(_m3.makeRotationX(st.sway));
    setBone(E.bBox, _m.multiplyMatrices(E.M, _m2));
    const tipY = EN.AX + EN.LONG * ca, tipZ = -EN.LONG * sa;
    _m2.makeTranslation(0, tipY, tipZ).multiply(_m3.makeRotationX(-st.beta));
    setBone(E.bSling, _m.multiplyMatrices(E.M, _m2));
    // the pouch, in the world
    E.pouch.set(0, EN.SLING - 0.08, 0).applyMatrix4(_m);
    _m2.makeTranslation(0, EN.DRUM_Y, EN.DRUM_Z).multiply(_m3.makeRotationX(-st.drum));
    setBone(E.bDrum, _m.multiplyMatrices(E.M, _m2));
    if (st.rope > 0.001) {
      _v.set(0, EN.DRUM_Y + 0.4, EN.DRUM_Z).applyMatrix4(E.M);
      _v2.set(0, EN.AX + EN.LONG * 0.72 * ca, -EN.LONG * 0.72 * sa).applyMatrix4(E.M);
      _v2.lerp(_v, 1 - st.rope);
      segBone(E.bRope, _v, _v2);
    } else setBone(E.bRope, ZERO);
    E.alpha = st.alpha;
    E.fire = engineFire(E, ct); E.scorch = engineScorch(E, ct);
    const g = ctx.siege.engines[E.i]; g.fire = E.fire; g.scorch = E.scorch;
  }

  // =====================================================================================================
  // THE SIEGE TOWERS (named in the siege; not described in the book: kept simple). Tower frame: +z toward the wall.
  // =====================================================================================================
  const TW = { W: 5.6, D: 6.4, WT: 4.4, DT: 5.0, H: 13.8, BASE: 0.7, WR: 0.9, WX: 3.1, AXZ: [-2.0, 2.0] };
  const towers = [];
  function towerAt(T, ct, out) {
    const S = TM.siegeTowers;
    let k = 0;
    if (ct >= S.creep[0] && ct < RESET) k = smooth((ct - S.creep[0]) / (S.creep[1] - S.creep[0]));
    out.x = lerp(T.from[0], T.to[0], k); out.z = lerp(T.from[1], T.to[1], k);
    out.y = ctx.groundY(out.x, out.z) - resetSink(ct); out.yaw = T.yaw; out.k = k; out.dist = k * T.len;
    return out;
  }
  const towerFire = (ct) => { const B = TM.siegeTowers.burn; if (ct < B[0] || ct >= RESET) return 0; const u = ct - B[0]; return u < 5 ? smooth(u / 5) : u < 18 ? 1 : u < 36 ? 1 - 0.85 * smooth((u - 18) / 18) : 0.15 * (1 - smooth((u - 36) / 16)); };
  const towerScorch = (ct) => { const B = TM.siegeTowers.burn; return ct < B[0] || ct >= RESET ? 0 : smooth((ct - B[0] - 2) / 20); };
  function buildTower(K, T, i) {
    T.bBody = newBone(); T.bAx = [newBone(), newBone()];
    K.pt = 7 + i; K.M.identity(); K.b = T.bBody; K.shadeH = TW.H; K.lo = 0.5;
    // the body: a tapering box of planks (bands), the front hung with hides
    {
      const g = box(TW.W, TW.H, TW.D, 1, 9, 1), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const u = (p.getY(k) + TW.H / 2) / TW.H;
        p.setX(k, p.getX(k) * lerp(1, TW.WT / TW.W, u)); p.setZ(k, p.getZ(k) * lerp(1, TW.DT / TW.D, u));
      }
      put(K, g, COL.timber, { m: X(0, TW.BASE + TW.H / 2, 0), col: (cx, cy, cz) => (cz > TW.DT / 2 - 0.05 ? (Math.floor((cy - TW.BASE) / (TW.H / 9)) % 2 ? COL.hide : COL.hide2) : Math.floor((cy - TW.BASE) / (TW.H / 9)) % 2 ? COL.timber : COL.timberDark) });
    }
    // corner posts, a little proud
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) beam(K, [sx * TW.W / 2, TW.BASE - 0.2, sz * TW.D / 2], [sx * TW.WT / 2, TW.BASE + TW.H + 0.9, sz * TW.DT / 2], 0.34, COL.timberDark);
    // the fighting platform's parapet: a rim and the corner posts
    const top = TW.BASE + TW.H;
    for (const sz of [-1, 1]) put(K, box(TW.WT + 0.3, 0.9, 0.25), COL.timberDark, { m: X(0, top + 0.45, sz * TW.DT / 2) });
    for (const sx of [-1, 1]) put(K, box(0.25, 0.9, TW.DT + 0.3), COL.timberDark, { m: X(sx * TW.WT / 2, top + 0.45, 0) });
    put(K, box(TW.WT, 0.2, TW.DT), COL.timberLight, { m: X(0, top - 0.05, 0) });
    // the drawbridge, shut, on the front at the wall-walk's height (never let down: the tower stopped short)
    put(K, box(TW.WT * 0.72, 3.4, 0.3), COL.timberLight, { m: X(0, top - 1.9, TW.DT / 2 + 0.45 + 0.15), col: (cx, cy) => (Math.floor(cy * 2.5) % 2 ? COL.timberLight : COL.timber) });
    for (const sx of [-1, 1]) beam(K, [sx * 1.3, top + 0.8, TW.DT / 2 + 0.1], [sx * 1.3, top - 0.3, TW.DT / 2 + 0.6], 0.08, COL.iron);
    // axles' housings
    for (const z of TW.AXZ) put(K, box(TW.WX * 2 + 0.1, 0.3, 0.3), COL.iron, { m: X(0, TW.WR, z) });
    // the wheels
    K.shadeH = 1.8; K.lo = 0.7;
    for (let a = 0; a < 2; a++) {
      K.b = T.bAx[a];
      for (const sx of [-1, 1]) { put(K, cylX(TW.WR, 0.4, 7), COL.timberDark, { m: X(sx * TW.WX, 0, 0) }); put(K, box(0.44, TW.WR * 2, 0.2), COL.iron, { m: X(sx * TW.WX, 0, 0) }); }
    }
    K.pt = 0;
  }
  const _tw = { x: 0, y: 0, z: 0, yaw: 0, k: 0, dist: 0 };
  function placeTower(T, ct) {
    towerAt(T, ct, _tw);
    _q.setFromAxisAngle(UP, T.yaw);
    T.M.compose(_v.set(_tw.x, _tw.y, _tw.z), _q, _s.set(1, 1, 1));
    setBone(T.bBody, T.M);
    const wa = _tw.dist / TW.WR;
    for (let a = 0; a < 2; a++) setBone(T.bAx[a], _m.multiplyMatrices(T.M, _m2.makeTranslation(0, TW.WR, TW.AXZ[a]).multiply(_m3.makeRotationX(wa))));
    T.top.set(0, TW.BASE + TW.H + 0.1, 0).applyMatrix4(T.M);
    const g = ctx.siege.towers[T.i]; g.fire = towerFire(ct); g.scorch = towerScorch(ct); g.top.copy(T.top);
  }

  // =====================================================================================================
  // THE BLACK SHIPS (research 1: "a fleet of black ships"; the leading ship "unfurls the banner of the Kings"; research 4
  // for the device). Ship frame: +z toward the bow, x across (+x starboard, toward the quay at the berths), y up from
  // the waterline. Each ship is one bone; its sail, plank and (the first's) banner have their own.
  // =====================================================================================================
  const SH = { L: 12, BEAM: 3.7, DECK: 1.05, MASTZ: 0.8, MAST: 13.7, YARD: 10.15, SAILW: 6.8, SAILH: 7.0, FLAGW: 4.8, FLAGH: 3.4 };
  const ships = [];
  let SPATH = null, Ls = 0;
  const DECK_LOCAL = [[-0.85, SH.DECK, -2.4], [0.85, SH.DECK, -2.4], [-0.85, SH.DECK, -0.6], [0.85, SH.DECK, -0.6], [-0.85, SH.DECK, 2.4], [0.85, SH.DECK, 2.4],
    [-0.7, SH.DECK, 3.9], [0.7, SH.DECK, 3.9], [0, SH.DECK, -1.5], [0, SH.DECK, 3.2]];
  // a point along the lead ship's path (extended back down the river before its start)
  function shipPath(d, out) {
    if (d < 0) { const a = SPATH[0], b = SPATH[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); out.x = a[0] + (b[0] - a[0]) / l * d; out.z = a[1] + (b[1] - a[1]) / l * d; out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); return out; }
    return ctx.routeAt(SPATH, Math.min(d, Ls), out);
  }
  const _sp = { x: 0, z: 0, yaw: 0 }, _sp2 = { x: 0, z: 0, yaw: 0 };
  function shipAt(i, ct, out) {
    out = out || {};
    const S = TM.ships, P = ships[i];
    out.vis = ct < S.seen - 3 || ct >= RESET ? 0 : smooth((ct - (S.seen - 3)) / 3) * (1 - smooth((ct - (RESET - 3)) / 3));
    const u = clamp01((ct - S.up[0]) / (P.arrive - S.up[0]));
    const d = P.dStart + (P.dEnd - P.dStart) * easeInOut(u);
    shipPath(d, _sp);
    // heading: along the river (looking a few metres ahead and behind, so the bends are smooth)
    shipPath(d + 6, _sp2); const ax = _sp2.x, az = _sp2.z; shipPath(d - 6, _sp2);
    let yaw = Math.atan2(ax - _sp2.x, az - _sp2.z);
    // the last 30 m: ease across to its own berth and turn to lie along the quay
    const w = smooth((d - (P.dEnd - 30)) / 30);
    out.x = _sp.x + w * P.off[0]; out.z = _sp.z + w * P.off[1];
    yaw = angLerp(yaw, P.berth[2], w);
    out.yaw = yaw;
    out.moored = smooth((ct - P.arrive + 1.5) / 1.5) * (ct < RESET ? 1 : 0);
    const t = ctx.clock.elapsed;
    out.y = WATER_Y + 0.04 * Math.sin(t * 1.3 + i * 1.7);
    out.roll = 0.014 * Math.sin(t * 0.9 + i * 2.1); out.pitch = 0.008 * Math.sin(t * 1.1 + i * 1.3);
    out.d = d;
    return out;
  }
  function shipMatrix(i, ct, out, st) {
    shipAt(i, ct, st);
    _e.set(st.pitch, st.yaw, st.roll, 'YXZ');
    _q.setFromEuler(_e);
    const sc = Math.max(st.vis, 0.0001);
    return out.compose(_v.set(st.x, st.y, st.z), _q, _s.set(sc, sc, sc));
  }
  function hullSections() {
    return [{ z: -5.8, hw: 1.1, gy: 2.6 }, { z: -4.6, hw: 1.65, gy: 2.05 }, { z: -1.9, hw: 1.85, gy: 1.8 }, { z: 1.7, hw: 1.8, gy: 1.8 }, { z: 4.2, hw: 1.2, gy: 2.05 }, { z: 5.7, hw: 0.14, gy: 2.7 }];
  }
  function buildShip(K, P, i) {
    P.bHull = newBone(); P.bSail = newBone(); P.bPlank = i < 2 ? newBone() : -1;
    K.pt = 0; K.M.identity(); K.b = P.bHull; K.shadeH = 3; K.lo = 0.55;
    const SEC = hullSections();
    const pts = SEC.map((s) => [[-s.hw, s.gy, s.z], [-s.hw * 0.82, -0.35, s.z], [0, -0.95, s.z], [s.hw * 0.82, -0.35, s.z], [s.hw, s.gy, s.z]]);
    {
      const arr = [];
      for (let j = 0; j < SEC.length - 1; j++) for (let k = 0; k < 4; k++) {
        const a = pts[j][k], b = pts[j + 1][k], c = pts[j + 1][k + 1], d = pts[j][k + 1];
        const mx = (a[0] + b[0] + c[0] + d[0]) / 4, my = (a[1] + b[1] + c[1] + d[1]) / 4;
        quad(arr, a, b, c, d, [mx, my + 0.2, 0]);
      }
      // the stern and the bow
      const S0 = pts[0], S1 = pts[SEC.length - 1];
      for (let k = 1; k < 4; k++) { tri(arr, S0[0], S0[k], S0[k + 1], [0, 0, -1]); tri(arr, S1[0], S1[k], S1[k + 1], [0, 0, 1]); }
      put(K, triGeo(arr), COL.hull, { col: (cx, cy) => (cy > 1.25 ? COL.wale : cy > 0.95 ? COL.hullDark : COL.hull) });
      // the deck, the bulwarks' inner faces, the gunwale's cap
      const dk = [], dw = (s) => s.hw * 0.93;
      for (let j = 0; j < SEC.length - 1; j++) {
        const a = SEC[j], b = SEC[j + 1];
        quad(dk, [-dw(a), SH.DECK, a.z], [dw(a), SH.DECK, a.z], [dw(b), SH.DECK, b.z], [-dw(b), SH.DECK, b.z], [0, 1, 0]);
        for (const sx of [-1, 1]) {
          quad(dk, [sx * (a.hw - 0.1), a.gy, a.z], [sx * (b.hw - 0.1), b.gy, b.z], [sx * dw(b), SH.DECK, b.z], [sx * dw(a), SH.DECK, a.z], [-sx, 0, 0]);
          quad(dk, [sx * a.hw, a.gy, a.z], [sx * b.hw, b.gy, b.z], [sx * (b.hw - 0.1), b.gy, b.z], [sx * (a.hw - 0.1), a.gy, a.z], [0, 1, 0]);
        }
      }
      put(K, triGeo(dk), COL.deck, { sh: false, col: (cx, cy) => (cy > SH.DECK + 0.05 ? COL.hullDark : COL.deck) });
    }
    // the stern castle, the prow's post, the steering oar
    put(K, box(3.0, 1.25, 2.3), COL.hull, { m: X(0, SH.DECK + 0.62, -4.6), col: (cx, cy) => (cy > 0.5 ? COL.wale : COL.hull) });
    beam(K, [0, 1.9, 5.4], [0, 3.6, 6.1], 0.3, COL.hullDark);
    beam(K, [1.25, 2.5, -5.1], [1.7, -0.9, -6.3], 0.2, COL.mast);
    // the mast, the yard, stays and shrouds
    const mastTop = i === 0 ? SH.MAST + 0.6 : SH.MAST;
    put(K, box(0.32, mastTop - SH.DECK, 0.32), COL.mast, { m: X(0, (mastTop + SH.DECK) / 2, SH.MASTZ) });
    put(K, box(SH.SAILW + 0.6, 0.24, 0.24), COL.mast, { m: X(0, SH.YARD, SH.MASTZ + 0.3) });
    beam(K, [0, SH.MAST - 0.4, SH.MASTZ], [0, 3.4, 5.9], 0.07, COL.rope);
    beam(K, [0, SH.MAST - 0.8, SH.MASTZ], [0, 2.7, -5.5], 0.07, COL.rope);
    for (const sx of [-1, 1]) beam(K, [0, SH.YARD + 0.6, SH.MASTZ], [sx * 1.75, 1.85, SH.MASTZ - 0.7], 0.06, COL.rope);
    // ---- the sail: black, bellied forward, both faces; furled toward the yard by scaling its bone ----
    K.b = P.bSail; K.shadeH = 1; K.lo = 1;
    {
      const arr = [], arr2 = [], NX = 3, NY = 3, W2 = SH.SAILW / 2;
      const pt = (a, b) => { const x = lerp(-W2, W2, a), y = -SH.SAILH * b; return [x, y, 0.75 * Math.sin(PI * a) * Math.sin(PI * Math.min(1, b * 1.1)) + 0.15 * b]; };
      for (let a = 0; a < NX; a++) for (let b = 0; b < NY; b++) {
        const p0 = pt(a / NX, b / NY), p1 = pt((a + 1) / NX, b / NY), p2 = pt((a + 1) / NX, (b + 1) / NY), p3 = pt(a / NX, (b + 1) / NY);
        quad(arr, p0, p1, p2, p3, [0, 0, 1]);
        quad(arr2, p0, p1, p2, p3, [0, 0, -1]);
      }
      const fl = { n: [0, 0, 1], w: (x, y) => 0.3 * clamp01(-y / SH.SAILH) };
      put(K, triGeo(arr), COL.sail, { flap: fl, col: (cx, cy) => (cy < -SH.SAILH + 0.4 ? COL.hullDark : COL.sail) });
      put(K, triGeo(arr2), COL.sail, { flap: fl, t: 0.85 });
    }
    // ---- the gangplank (ships alongside the quay): a plank along +y, stretched by its bone ----
    if (P.bPlank >= 0) { K.b = P.bPlank; K.shadeH = 1; K.lo = 1; put(K, box(1.0, 1, 0.12), COL.timberLight, { m: X(0, 0.5, 0), col: (cx, cy, cz) => (cz > 0.02 ? COL.timberLight : COL.timber) }); }
  }
  // the King's banner (research 4: "There flowered a White Tree, and that was for Gondor; but Seven Stars were about it,
  // and a high crown above it"; sable field; the stars "wrought of gems", the crown "of mithril and gold"; the layout
  // research.md recommends: the tree with up-angled branches and blossoms, the high crown just above it, seven
  // five-pointed stars in a half-ring about the upper branches and the crown). Flag frame: the hoist along the mast at
  // z 0, y from 0 (top) down to -FLAGH, flying out along +z; both faces.
  function buildBanner(K, P) {
    P.bFlag = newBone(); P.bRoll = newBone();
    K.b = P.bFlag; K.shadeH = 1; K.lo = 1; K.M.identity();
    const H = SH.FLAGH, Wd = SH.FLAGW;
    const flapW = (x, y, z) => Math.pow(clamp01(z / Wd), 1.15);
    for (const side of [1, -1]) {
      const fl = { n: [2 * side, 0, 0], w: flapW };
      const off = side * 0.03;
      // the field
      const arr = [];
      const NZ = 4, NY = 3;
      for (let a = 0; a < NZ; a++) for (let b = 0; b < NY; b++) {
        const z0 = Wd * a / NZ, z1 = Wd * (a + 1) / NZ, y0 = -H * b / NY, y1 = -H * (b + 1) / NY;
        quad(arr, [0, y0, z0], [0, y0, z1], [0, y1, z1], [0, y1, z0], [side, 0, 0]);
      }
      put(K, triGeo(arr), COL.sable, { flap: fl, sh: false });
      // the device, laid just off the field
      const dv = (list, hex) => { const g = []; for (const t of list) tri(g, [off, t[1], t[0]], [off, t[3], t[2]], [off, t[5], t[4]], [side, 0, 0]); put(K, triGeo(g), hex, { flap: fl, sh: false }); };
      const cz = Wd * 0.5, cyT = -H * 0.5;   // the device's middle (z, y)
      const quadZ = (list, a, b, c, d) => { list.push([a[0], a[1], b[0], b[1], c[0], c[1]], [a[0], a[1], c[0], c[1], d[0], d[1]]); };
      const white = [];
      // trunk, tapering, and its roots
      const yBase = cyT - 1.25, yTop = cyT + 0.45;
      quadZ(white, [cz - 0.15, yBase], [cz + 0.15, yBase], [cz + 0.1, yTop], [cz - 0.1, yTop]);
      quadZ(white, [cz - 0.15, yBase], [cz - 0.45, yBase - 0.12], [cz - 0.4, yBase - 0.2], [cz - 0.1, yBase + 0.15]);
      quadZ(white, [cz + 0.15, yBase], [cz + 0.45, yBase - 0.12], [cz + 0.4, yBase - 0.2], [cz + 0.1, yBase + 0.15]);
      // three pairs of up-angled branches, a blossom at each tip and the top
      const tips = [[cz, yTop + 0.12]];
      [[cyT - 0.62, 0.92, 0.62], [cyT - 0.18, 0.74, 0.75], [cyT + 0.22, 0.54, 0.9]].forEach(([y, len, ang]) => {
        for (const s of [-1, 1]) {
          const ex = cz + s * len * Math.cos(ang), ey = y + len * Math.sin(ang), w = 0.07;
          const nx = -Math.sin(ang) * w * s, ny = Math.cos(ang) * w;
          quadZ(white, [cz + nx, y + ny - 0.03], [ex + nx, ey + ny], [ex - nx, ey - ny], [cz - nx, y - ny - 0.03]);
          tips.push([ex, ey]);
        }
      });
      for (const [tz, ty] of tips) { const r = 0.13; quadZ(white, [tz, ty - r], [tz + r, ty], [tz, ty + r], [tz - r, ty]); }
      dv(white, COL.white);
      // the high crown just above the tree: a gold band, three silver (mithril) points
      const gold = [], silver = [];
      const cb = yTop + 0.36;
      quadZ(gold, [cz - 0.42, cb], [cz + 0.42, cb], [cz + 0.42, cb + 0.17], [cz - 0.42, cb + 0.17]);
      for (const k of [-1, 0, 1]) { const px = cz + k * 0.32; silver.push([px - 0.12, cb + 0.17, px + 0.12, cb + 0.17, px, cb + 0.5 + (k === 0 ? 0.1 : 0)]); }
      dv(gold, COL.gold); dv(silver, COL.silver);
      // seven five-pointed stars in a half-ring about the branches and the crown
      const stars = [];
      for (let k = 0; k < 7; k++) {
        const a = (160 - k * (140 / 6)) * D2R, sz = cz + 1.42 * Math.cos(a), sy = cyT + 0.05 + 1.3 * Math.sin(a), R = 0.17, r = 0.07;
        for (let p = 0; p < 5; p++) {
          const a0 = PI / 2 + p * TAU / 5, a1 = a0 + TAU / 10, a2 = a0 - TAU / 10;
          stars.push([sz, sy, sz + R * Math.cos(a0), sy + R * Math.sin(a0), sz + r * Math.cos(a1), sy + r * Math.sin(a1)]);
          stars.push([sz, sy, sz + r * Math.cos(a2), sy + r * Math.sin(a2), sz + R * Math.cos(a0), sy + R * Math.sin(a0)]);
        }
      }
      dv(stars, COL.white);
    }
    // the furled banner: a black roll tied to the mast until it breaks
    K.b = P.bRoll;
    put(K, new THREE.CylinderGeometry(0.2, 0.2, H * 0.92, 6), COL.sable, { m: X(0, -H * 0.48, 0.2) });
    for (const y of [-0.6, -1.7, -2.8]) put(K, new THREE.CylinderGeometry(0.22, 0.22, 0.1, 6), COL.rope, { m: X(0, y, 0.2) });
  }
  // the banner: 0 furled before ships.bannerUnfurled, breaking open over 1.4 s
  // (integration) and taken down from the mast as Aragorn goes to the rail (landing - 0.6 .. + 0.2): he carries it
  // ashore (people.js), so there is only ever one King's banner
  const unfurlAt = (ct) => { const t0 = TM.ships.bannerUnfurled; if (ct < t0 || ct >= RESET) return 0; const k = clamp01((ct - t0) / 1.4); const down = 1 - smooth((ct - (TM.ships.landing - 0.6)) / 0.8); return (1 - Math.pow(1 - k, 3) + 0.07 * Math.sin(PI * k) * (1 - k)) * down; };
  const SST = { x: 0, y: 0, z: 0, yaw: 0, roll: 0, pitch: 0, vis: 0, moored: 0, d: 0 };
  const shipM = new THREE.Matrix4();
  function plankAt(i, ct, out) {
    const P = ships[i];
    if (!P || P.bPlank < 0) return null;
    out = out || { top: new V3(), bottom: new V3(), down: 0 };
    shipMatrix(i, ct, _m3, SST);
    out.top.set(P.hinge[0], P.hinge[1], P.hinge[2]).applyMatrix4(_m3);
    out.bottom.copy(P.plankEnd);
    const k = ct >= RESET ? 0 : smooth((ct - (P.arrive - 2.5)) / 2.5);
    out.down = k;
    return out;
  }
  const PLK = { top: new V3(), bottom: new V3(), down: 0 };
  function placeShips(ct) {
    const S = ctx.ships;
    for (let i = 0; i < ships.length; i++) {
      const P = ships[i];
      shipMatrix(i, ct, shipM, SST);
      const hidden = SST.vis < 0.002;
      setBone(P.bHull, hidden ? ZERO : shipM);
      // the sail: taken in toward the yard as it comes alongside
      const furl = 1 - 0.8 * smooth((ct - (P.arrive - 4)) / 5);
      setBone(P.bSail, hidden ? ZERO : _m.multiplyMatrices(shipM, _m2.makeTranslation(0, SH.YARD - 0.1, SH.MASTZ + 0.45).multiply(_m3.makeScale(1, furl, 1))));
      const L0 = S.list[i];
      L0.x = SST.x; L0.y = SST.y; L0.z = SST.z; L0.yaw = SST.yaw; L0.vis = SST.vis; L0.moored = SST.moored;
      for (let k = 0; k < DECK_LOCAL.length; k++) L0.deck[k].set(DECK_LOCAL[k][0], DECK_LOCAL[k][1], DECK_LOCAL[k][2]).applyMatrix4(shipM);
      if (P.bPlank >= 0) {
        plankAt(i, ct, PLK);
        // stowed upright against the rail, lowered onto the quay
        _v.set(P.hinge[0] - 0.5, P.hinge[1] + 3.2, P.hinge[2]).applyMatrix4(shipM);
        _v.sub(PLK.top).normalize();
        _v2.subVectors(PLK.bottom, PLK.top); const len = _v2.length(); _v2.multiplyScalar(1 / len);
        _v.lerp(_v2, easeOut(PLK.down)).normalize();
        const ln = lerp(3.2, len, PLK.down);
        // a basis with the plank's width along the ship
        _v3.crossVectors(UP, _v); if (_v3.lengthSq() < 1e-6) _v3.set(1, 0, 0); _v3.normalize();
        _v4.crossVectors(_v3, _v);
        _m.makeBasis(_v3, _v2.copy(_v).multiplyScalar(ln), _v4).setPosition(PLK.top);
        setBone(P.bPlank, hidden ? ZERO : _m);
        L0.plank.top.copy(PLK.top); L0.plank.bottom.copy(PLK.bottom); L0.plank.down = PLK.down;
      }
      if (i === 0) {
        const u = unfurlAt(ct);
        // the banner's staff-top on the mast; it flies downwind
        _v.set(0, SH.MAST + 0.55, SH.MASTZ).applyMatrix4(shipM);
        _q.setFromAxisAngle(UP, WIND_YAW);
        const sc = Math.max(SST.vis, 0.0001);
        _m.compose(_v, _q, _s.set(sc, sc, sc * Math.max(0.0001, u)));
        setBone(P.bFlag, hidden || u <= 0 ? ZERO : _m);
        const rollK = 1 - smooth((ct - TM.ships.bannerUnfurled) / 0.35);
        _m.compose(_v, _q2.setFromAxisAngle(UP, SST.yaw), _s.set(sc * rollK, sc, sc * rollK));
        setBone(P.bRoll, hidden || rollK <= 0.001 ? ZERO : _m);
        BANNER_TAG.set(0, -SH.FLAGH * 0.5, SH.FLAGW * 0.5 * u).applyMatrix4(_m2.compose(_v, _q, _s.set(1, 1, 1)));
        S.banner.at.copy(BANNER_TAG); S.banner.unfurled = u;
      }
    }
  }
  const BANNER_TAG = new V3();
  let WIND_YAW = 0;

  // =====================================================================================================
  // THE FIRE TRENCHES (research 1: "a ring of deep trenches just beyond bowshot", filled with fire by "devilry"):
  // two low banks of earth either side of a bed of embers, low flames along it
  // =====================================================================================================
  const TRENCH_FLAMES = [], TRENCH_GLOWS = [];
  // how much a trench fire burns (0..1): `ph` 0..1 staggers it along the ring
  function trenchBurn(ct, ph) {
    const D = TM.trenchesDie, R = TM.trenchesRelit;
    if (ct < D[0]) return 1;
    if (ct < D[1]) return 1 - smooth((ct - D[0] - ph * 20) / (D[1] - D[0] - 20));
    if (ct < R[0]) return 0;
    if (ct < R[1]) return smooth((ct - R[0] - ph * 3) / (R[1] - R[0] - 3));
    return 1;
  }
  let emberMesh = null;
  function buildTrench(W) {
    const T = MT.trench, n = Math.round(T.deg0 * 2 / 2.4), arr = [], ember = [], ecol = [];
    const ptAt = (deg, dr, lift) => { const p = MT.polar(T.r + dr, deg); return [p[0], ctx.groundY(p[0], p[1]) + lift, p[1]]; };
    const PROF = [[-3.4, 0.0], [-2.5, 0.42], [-1.7, 0.08], [1.7, 0.08], [2.5, 0.42], [3.4, 0.0]];
    const bankCol = [];
    let prevOn = false, prev = null;
    for (let k = 0; k <= n; k++) {
      const deg = -T.deg0 + 2 * T.deg0 * k / n;
      const c = MT.polar(T.r, deg), on = MT.trenchAt(c[0], c[1]) > 0.45;
      const row = PROF.map(([dr, h]) => ptAt(deg, dr, h + 0.07));
      if (on && prevOn) {
        for (const j of [0, 1, 3, 4]) {
          const a = prev[j], b = row[j], cc = row[j + 1], d = prev[j + 1];
          const before = arr.length;
          quad(arr, a, b, cc, d, [0, 1, 0]);
          const inner = j === 1 || j === 3;
          for (let q = before; q < arr.length; q += 9) bankCol.push(inner ? COL.earthDark : COL.earth);
        }
        const before = ember.length;
        quad(ember, prev[2], row[2], row[3], prev[3], [0, 1, 0]);
        for (let q = before; q < ember.length; q += 3) { const hsh = ctx.hash(Math.round(ember[q] * 3), 0, Math.round(ember[q + 2] * 3), 5); const g = hsh < 0.4 ? 1 : hsh < 0.75 ? 0.66 : 0.38; ecol.push(g, g, g); }
      }
      if (on) {
        // flames every second sample, glows every third
        if (k % 2 === 0) for (const dr of [-0.7, 0.7]) { const p = ptAt(deg + (k % 4 ? 0.4 : -0.4), dr * (k % 4 ? 1 : -1), 0.08); TRENCH_FLAMES.push({ x: p[0], y: p[1], z: p[2], ph: clamp01((deg + T.deg0) / (2 * T.deg0)), s: 0.85 + 0.35 * ctx.hash(k, 1, 2, 3), seed: k * 1.7 + dr }); }
        if (k % 3 === 1) TRENCH_GLOWS.push({ x: c[0], y: ctx.groundY(c[0], c[1]) + 1.2, z: c[1], ph: clamp01((deg + T.deg0) / (2 * T.deg0)) });
      }
      prevOn = on; prev = row;
    }
    let qi = 0;
    W.M.identity(); W.shadeH = 0.5; W.lo = 0.7;
    put(W, triGeo(arr), COL.earth, { col: () => bankCol[qi++] });
    // the embers: their own mesh, glowing in the Darkness and going dark as the fires die (colour set each frame)
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ember, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(ecol, 3));
    g.computeVertexNormals(); g.computeBoundingSphere();
    emberMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff }));
    emberMesh.matrixAutoUpdate = false;
    ctx.root.add(emberMesh);
  }

  // =====================================================================================================
  // THE CAMP (research 5: the Red Eye "painted in banners upon black"; the enemy's banners "black and red"; tents and
  // wagons ours): black tents, wagons, braziers, banners; the great Red Eye banner at MT.redEye
  // =====================================================================================================
  const tents = [];
  function eyeTris(list, cz, cy, Wd, Hh) {
    // an almond: a red-orange lens, a gold iris, a black slit; triangles in (z, y)
    const lens = (w, h, out) => { const P = []; for (let k = 0; k <= 4; k++) { const u = -1 + 2 * k / 4; P.push([cz + u * w, cy + h * (1 - u * u)]); } for (let k = 3; k >= 1; k--) { const u = -1 + 2 * k / 4; P.push([cz + u * w, cy - h * (1 - u * u)]); } for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; out.push([cz, cy, a[0], a[1], b[0], b[1]]); } };
    const outer = [], inner = [], pupil = [];
    lens(Wd, Hh, outer); lens(Wd * 0.55, Hh * 0.72, inner);
    pupil.push([cz - Wd * 0.08, cy, cz, cy - Hh * 0.62, cz + Wd * 0.08, cy], [cz - Wd * 0.08, cy, cz + Wd * 0.08, cy, cz, cy + Hh * 0.62]);
    list.push([outer, COL.eye, 0.01], [inner, COL.eyeIn, 0.02], [pupil, COL.black, 0.03]);
  }
  // a flag in its frame: the hoist at z 0 from y 0 down to -h, flying along +z; both faces; kind 'eye' | 'split'
  function flagGeo(K, h, w, kind, big) {
    const fl = (side) => ({ n: [side, 0, 0], w: (x, y, z) => Math.pow(clamp01(z / w), 1.1) * (big ? 0.6 : 1) });
    for (const side of [1, -1]) {
      const arr = [], red = [];
      for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) {
        const z0 = w * a / 3, z1 = w * (a + 1) / 3, y0 = -h * b / 2, y1 = -h * (b + 1) / 2;
        quad(kind === 'split' && b === 1 ? red : arr, [0, y0, z0], [0, y0, z1], [0, y1, z1], [0, y1, z0], [side, 0, 0]);
      }
      put(K, triGeo(arr), COL.black, { flap: fl(side), sh: false });
      if (red.length) put(K, triGeo(red), COL.red, { flap: fl(side), sh: false });
      if (kind === 'eye') {
        const list = []; eyeTris(list, w * 0.5, -h * 0.5, w * 0.36, h * 0.27);
        for (const [tris, hex, off] of list) { const g = []; for (const t of tris) tri(g, [side * off, t[1], t[0]], [side * off, t[3], t[2]], [side * off, t[5], t[4]], [side, 0, 0]); put(K, triGeo(g), hex, { flap: fl(side), sh: false }); }
      }
    }
  }
  function buildCamp(W, K) {
    const C = MT.camp, rnd = ctx.mulberry32(4471);
    // keep clear: Grond's road, the flight east (fleeNorth, fleeMiddle, fleeSouth), the Riders' left wing, the Red Eye
    const clearOf = (x, z) => {
      if (Math.abs(x) < 11 && z > 96) return false;
      for (const k of ['fleeNorth', 'fleeMiddle', 'fleeSouth']) if (ctx.routeDist(MT.paths[k], x, z) < 7) return false;
      if (ctx.routeDist(MT.paths.chargeLeft, x, z) < 8) return false;
      if (Math.hypot(x - MT.redEye[0], z - MT.redEye[1]) < 7) return false;
      for (const E of engines) if (Math.hypot(x - E.x, z - E.z) < 13) return false;
      return true;
    };
    const places = [];
    for (let z = C.z0 + 4; z < C.z1 - 2; z += 9.5) for (let x = C.x0 + 3; x < C.x1 - 2; x += 9) {
      const px = x + (rnd() - 0.5) * 3, pz = z + (rnd() - 0.5) * 3;
      if (clearOf(px, pz)) places.push([px, pz]);
    }
    W.shadeH = 2.4; W.lo = 0.5;
    places.forEach(([x, z], k) => {
      const y = ctx.groundY(x, z), yaw = (rnd() - 0.5) * 0.5 + (k % 3 === 0 ? PI / 2 : 0);
      frame(W, x, y, z, yaw);
      if (k % 4 === 3) {
        // a round tent with a red band and a spike
        put(W, new THREE.ConeGeometry(2.3, 3.2, 6), COL.tent, { m: X(0, 1.6, 0), col: (cx, cy) => (cy > 0.35 && cy < 0.75 ? COL.tentRed : COL.tent) });
        put(W, box(0.12, 0.9, 0.12), COL.iron, { m: X(0, 3.5, 0) });
        tents.push({ x, z, yaw, hx: 2.3, hz: 2.3, top: y + 3.3 });
      } else {
        // a ridge tent: black cloth, a dark door, a pole at each end
        const arr = [], Lt = 4.2, Wt = 3.2, Ht = 2.4;
        quad(arr, [-Wt / 2, 0, -Lt / 2], [-Wt / 2, 0, Lt / 2], [0, Ht, Lt / 2], [0, Ht, -Lt / 2], [-1, 1, 0]);
        quad(arr, [Wt / 2, 0, -Lt / 2], [Wt / 2, 0, Lt / 2], [0, Ht, Lt / 2], [0, Ht, -Lt / 2], [1, 1, 0]);
        tri(arr, [-Wt / 2, 0, Lt / 2], [Wt / 2, 0, Lt / 2], [0, Ht, Lt / 2], [0, 0, 1]);
        tri(arr, [-Wt / 2, 0, -Lt / 2], [Wt / 2, 0, -Lt / 2], [0, Ht, -Lt / 2], [0, 0, -1]);
        put(W, triGeo(arr), COL.tent, { col: (cx, cy, cz) => (Math.abs(cz) > Lt / 2 - 0.01 ? COL.tent2 : COL.tent) });
        const door = []; tri(door, [-0.55, 0, Lt / 2 + 0.03], [0.55, 0, Lt / 2 + 0.03], [0, 1.5, Lt / 2 + 0.03], [0, 0, 1]);
        put(W, triGeo(door), 0x0f0d0d, { sh: false });
        for (const sz of [-1, 1]) put(W, box(0.1, 0.5, 0.1), COL.timberDark, { m: X(0, Ht + 0.2, sz * Lt / 2) });
        tents.push({ x, z, yaw, hx: Wt / 2 + 0.2, hz: Lt / 2 + 0.2, top: y + Ht + 0.4 });
      }
    });
    // wagons in the camp and braziers (lit in the Darkness)
    for (const [x, z, yaw] of [[18, 112, 0.4], [60, 150, -0.3]]) {
      if (!clearOf(x, z)) continue;
      frame(W, x, ctx.groundY(x, z), z, 0);
      wagon(W, null, 0, 0, yaw, Math.round(x));
      tents.push({ x, z, yaw, hx: 1.3, hz: 2.6, top: ctx.groundY(x, z) + 2.2 });
    }
    W.shadeH = 1.2; W.lo = 0.6;
    for (const [x, z] of [[30, 126], [44, 128], [22, 146], [58, 136], [72, 140], [-4, 112]]) {
      const y = ctx.groundY(x, z);
      frame(W, x, y, z, 0);
      put(W, box(0.16, 0.95, 0.16), COL.iron, { m: X(0, 0.48, 0) });
      put(W, box(0.7, 0.08, 0.7), COL.iron, { m: X(0, 0.04, 0) });
      put(W, new THREE.CylinderGeometry(0.42, 0.22, 0.32, 7, 1, true), COL.brazier, { m: X(0, 1.05, 0) });
      BRAZIERS.push(new V3(x, y + 1.12, z));
      ctx.addLantern(new V3(x, y + 1.3, z));
    }
    // the banners: black with the Red Eye, and black over red (they fly downwind; bone 0)
    K.b = 0; K.pt = 0;
    const flags = [[14, 132, 'eye'], [56, 124, 'split'], [26, 156, 'eye'], [66, 146, 'eye'], [-10, 116, 'split'], [80, 128, 'split']];
    for (const [x, z, kind] of flags) {
      const y = ctx.groundY(x, z);
      W.M.identity(); W.shadeH = 6; W.lo = 0.6;
      put(W, box(0.16, 6.4, 0.16), COL.timberDark, { m: X(x, y + 3.2, z) });
      put(W, box(0.26, 0.26, 0.26), COL.iron, { m: X(x, y + 6.45, z) });
      K.M.compose(_v.set(x, y + 6.2, z), _q.setFromAxisAngle(UP, WIND_YAW), _s.set(1, 1, 1)); K.shadeH = 1; K.lo = 1;
      flagGeo(K, 1.3, 1.9, kind, false);
    }
    // the great banner of the Red Eye: a tall pole, a crossbar, a long black banner hanging from it facing east and
    // west, the Eye on both faces
    {
      const [x, z] = MT.redEye, y = ctx.groundY(x, z), top = 15;
      W.M.identity(); W.shadeH = top; W.lo = 0.55;
      put(W, box(0.4, top, 0.4), COL.timberDark, { m: X(x, y + top / 2, z) });
      put(W, box(4.8, 0.3, 0.3), COL.timberDark, { m: X(x, y + top - 0.4, z) });
      for (const sx of [-1, 1]) beam(W, [x + sx * 3.2, y, z + 2], [x, y + 6, z], 0.18, COL.timberDark);
      K.M.compose(_v.set(x, y + top - 0.55, z), _q.setFromAxisAngle(UP, PI / 2), _s.set(1, 1, 1)); K.shadeH = 1; K.lo = 1;
      // the banner in its frame: hoist (top) along z from -2.1 to 2.1 at y 0, hanging to y -6, faces +-x (east, west)
      const Wd = 4.2, Hh = 6.0;
      for (const side of [1, -1]) {
        const fl = { n: [side, 0, 0], w: (lx, ly) => 0.45 * Math.pow(clamp01(-ly / Hh), 1.3) };
        const arr = [];
        for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) {
          const z0 = -Wd / 2 + Wd * a / 3, z1 = -Wd / 2 + Wd * (a + 1) / 3, y0 = -Hh * b / 4, y1 = -Hh * (b + 1) / 4;
          quad(arr, [0, y0, z0], [0, y0, z1], [0, y1, z1], [0, y1, z0], [side, 0, 0]);
        }
        // a swallow-tailed foot: two points
        tri(arr, [0, -Hh, -Wd / 2], [0, -Hh, 0], [0, -Hh - 0.9, -Wd / 4], [side, 0, 0]);
        tri(arr, [0, -Hh, 0], [0, -Hh, Wd / 2], [0, -Hh - 0.9, Wd / 4], [side, 0, 0]);
        put(K, triGeo(arr), COL.black, { flap: fl, sh: false, col: (cx, cy) => (cy > -0.35 ? COL.red : COL.black) });
        const list = []; eyeTris(list, 0, -Hh * 0.45, 1.55, 0.9);
        for (const [tris, hex, off] of list) { const g = []; for (const t of tris) tri(g, [side * off, t[1], t[0]], [side * off, t[3], t[2]], [side * off, t[5], t[4]], [side, 0, 0]); put(K, triGeo(g), hex, { flap: fl, sh: false }); }
      }
      tents.push({ x, z, yaw: 0, hx: 2.6, hz: 2.6, top: y + top + 0.5, r: 1 });
    }
    K.M.identity(); W.M.identity();
  }
  const BRAZIERS = [];

  // =====================================================================================================
  // ARROWS (never in anyone: in the wall's face and battlements, the ground, Grond's housing)
  // =====================================================================================================
  const arrows = [];
  const LANDINGS = [];
  let arrowMesh = null, ARROW_CAP = 0;
  function makeArrows() {
    arrows.length = 0; LANDINGS.length = 0;
    const falls = (ctx.armies && ctx.armies.volleyFalls) || {};
    const rnd = ctx.mulberry32(9137);
    const R = (a, b) => a + (b - a) * rnd();
    const WALL = MT.circles[0];
    const walk = spots.WALL_WALK;
    TM.volleys.forEach((V, vi) => {
      const N = 10, land = V.t + V.flight, list = [];
      const fallen = falls[vi] || [];
      const clear = (x, z) => { for (const f of fallen) if (Math.hypot(x - f[0], z - f[1]) < 1.2) return false; return true; };
      for (let k = 0; k < N; k++) {
        const r0 = rnd();
        const t0 = V.t + r0 * 0.25, t1 = land + r0 * 0.25;
        let P0, P1, type = 'ground', local = null;
        if (V.side === 'orc') {
          const x = R(-36, 36);
          P0 = new V3(x, ctx.groundY(x, MT.host.archers.z) + 1.45, MT.host.archers.z);
        } else {
          const lo = V.aim === 'northWall' ? 22 : V.aim === 'grond' ? -10 : -30, hi = V.aim === 'northWall' ? 42 : V.aim === 'grond' ? 10 : 30;
          const cands = walk.filter((w) => { const d = MT.cityTh(w.x, w.z); return d > lo && d < hi; });
          const w = cands[Math.floor(rnd() * cands.length)] || walk[0];
          P0 = new V3(w.x, w.y + 1.5, w.z);
        }
        if (V.aim === 'walls') {
          let deg = R(11, 28) * (rnd() < 0.5 ? -1 : 1); const u = rnd();
          if (u < 0.78) {
            // the wall's outer face, or the parapet's face above the walk
            const y = u < 0.55 ? R(5, 10.4) : R(10.95, 11.75), p = MT.polar(WALL.R, deg);
            P1 = new V3(p[0], y, p[1]); type = 'wall';
          } else { let x, z, tries = 0; do { const p = MT.polar(R(59.5, 64), deg); x = p[0]; z = p[1]; } while (!clear(x, z) && ++tries < 8); P1 = new V3(x, ctx.groundY(x, z), z); }
        } else if (V.aim === 'field') {
          let x, z, tries = 0; do { x = R(12, 36) * (rnd() < 0.5 ? -1 : 1); z = R(25, 32.5); } while (!clear(x, z) && ++tries < 8);
          P1 = new V3(x, ctx.groundY(x, z), z);
        } else if (V.aim === 'northWall') {
          let x, z, tries = 0; do { const p = MT.polar(R(59.5, 63), R(24, 42)); x = p[0]; z = p[1]; } while (!clear(x, z) && ++tries < 8);
          P1 = new V3(x, ctx.groundY(x, z), z);
        } else {
          // onto Grond: most into the housing's roof (they ride along with it), a few on the road ahead of it
          grondMatrix(t1, _m3);
          if (true) {
            const sx = k % 2 ? 1 : -1, lx = sx * R(0.5, GR.HW - 0.2), ly = GR.EAVE + (GR.RIDGE - GR.EAVE) * (1 - Math.abs(lx) / GR.HW), lz = -R(-1, GR.LEN - 1);
            local = new V3(lx, ly, lz);
            P1 = local.clone().applyMatrix4(_m3); type = 'grond';
          } else {
            const p = new V3(R(-2, 2), 0, R(6, 11)).applyMatrix4(_m3);
            P1 = new V3(p.x, ctx.groundY(p.x, p.z), p.z);
          }
        }
        const dist = P0.distanceTo(P1), h = 0.1 * dist + 2.5;
        // its heading as it lands
        const dir = new V3().subVectors(P1, P0); dir.y -= 4 * h; dir.normalize();
        const qHit = new THREE.Quaternion().setFromUnitVectors(ZAX, dir);
        const pen = type === 'wall' ? 0.2 : type === 'grond' ? 0.22 : 0.3;
        const rest = P1.clone().addScaledVector(dir, pen);
        const a = { t0, t1, P0, P1, h, type, rest, qHit };
        if (type === 'grond') {
          grondMatrix(t1, _m3);
          _m2.copy(_m3).invert();
          a.lp = rest.clone().applyMatrix4(_m2);
          _m3.decompose(_v, _q, _v2);
          a.lq = _q.clone().invert().multiply(qHit);
        }
        arrows.push(a);
        list.push([+P1.x.toFixed(2), +P1.y.toFixed(2), +P1.z.toFixed(2)]);
      }
      const at = new V3(); for (const p of list) at.add(new V3(p[0], p[1], p[2])); at.multiplyScalar(1 / list.length);
      LANDINGS.push({ i: vi, t: V.t, land, side: V.side, aim: V.aim, falls: V.falls, at, spots: list });
    });
    arrows.sort((a, b) => a.t0 - b.t0);
  }
  function placeArrows(ct) {
    let n = 0;
    const gone = smooth((ct - CLEAR[0]) / (CLEAR[1] - CLEAR[0]));
    if (ct < CLEAR[1]) for (const a of arrows) {
      if (ct < a.t0) break;
      let sc = 1;
      if (ct < a.t1) {
        const s = (ct - a.t0) / (a.t1 - a.t0);
        _a.lerpVectors(a.P0, a.P1, s); _a.y += 4 * a.h * s * (1 - s);
        _v.subVectors(a.P1, a.P0); _v.y += 4 * a.h * (1 - 2 * s);
        _q.setFromUnitVectors(ZAX, _v.normalize());
        if (n >= ARROW_CAP) break;
        arrowMesh.setMatrixAt(n++, _m.compose(_a, _q, _s.set(1, 1, 1)));
        continue;
      }
      sc = 1 - gone;
      if (sc < 0.01) continue;
      if (a.type === 'grond') {
        _m2.compose(a.lp, a.lq, _s.set(sc, sc, sc));
        _m.multiplyMatrices(grondM, _m2);
      } else _m.compose(a.rest, a.qHit, _s.set(sc, sc, sc));
      if (n >= ARROW_CAP) break;
      arrowMesh.setMatrixAt(n++, _m);
    }
    arrowMesh.count = n;
    arrowMesh.instanceMatrix.needsUpdate = true;
  }

  // =====================================================================================================
  // EFFECTS: smoke and dust (puffs), stones and bits (debris), flames, glows
  // =====================================================================================================
  const puffs = [], debris = [], stoneShots = [], bursts = [];
  let PUFF_MAX_LIFE = 0;
  const N_SMOKE = 96, N_DEB = 60, N_FLAME = 270;
  let smokeMesh, smokeAlpha, debrisMesh, flameMesh, glowPts, glowMat;
  let WIND_X = 1, WIND_Z = 0;
  function makeEffects() {
    const rnd = ctx.mulberry32(2207);
    const R = (a, b) => a + (b - a) * rnd();
    const smokeC = L(ctx.C.smoke), darkSmoke = L(0x3e3431), dustC = L(0xcbb894), earthC = L(0x8a7656), sprayC = L(0xe8eef0), potSmoke = L(0x4a3e38);
    const puff = (o) => puffs.push(Object.assign({ v: [0, 0, 0], drag: 0, g: 0, wind: 0, rise: 0, s0: 0.3, s1: 1, a0: 0.6, life: 2, col: smokeC, floor: -99 }, o));
    const bit = (o) => debris.push(Object.assign({ v: [0, 0, 0], g: 9.8, r: 0.1, col: L(COL.stone), mode: 'fade', stay: 2.5, spin: R(2, 8) }, o));
    // the engines: dust at the frame's foot as the counterweight drops; each stone or fire-pot from the sling to `impact`
    for (const s of TM.engines) {
      const E = engines[s.engine];
      for (let k = 0; k < 3; k++) { const a = R(0, TAU); puff({ t0: s.release + 0.3 + k * 0.05, life: R(1.6, 2.2), p: [E.x + Math.sin(a) * 1.5, E.y + 0.3, E.z + Math.cos(a) * 1.5], v: [Math.sin(a) * 2, 0.6, Math.cos(a) * 2], drag: 2, wind: 0.5, s0: 0.5, s1: 1.6, a0: 0.45, col: dustC }); }
      const fire = s.kind === 'fire', r = fire ? 0.42 : 0.58 * s.size;
      const st = { E, s, r, fire, load: s.load, release: s.release, tLeave: s.release + EN.D, impact: s.impact, P1: new V3(s.at[0], s.at[1], s.at[2]), P0: new V3(), apex: 9 };
      // where it leaves the sling
      engineState(E, st.tLeave, EST);
      {
        const ca = Math.cos(EST.alpha), sa = Math.sin(EST.alpha);
        _m2.makeTranslation(0, EN.AX + EN.LONG * ca, -EN.LONG * sa).multiply(_m3.makeRotationX(-EST.beta));
        st.P0.set(0, EN.SLING - 0.08 + r * 0.5, 0).applyMatrix4(_m.multiplyMatrices(E.M, _m2));
      }
      stoneShots.push(st);
      const at = st.P1;
      if (fire) {
        // a trail of dark smoke behind the fire-pot, then the burst on the roof (city.js lights it)
        for (let tt = st.tLeave + 0.05; tt < st.impact; tt += 0.09) {
          const u = (tt - st.tLeave) / (st.impact - st.tLeave);
          const x = lerp(st.P0.x, at.x, u), y = lerp(st.P0.y, at.y, u) + 4 * st.apex * u * (1 - u), z = lerp(st.P0.z, at.z, u);
          puff({ t0: tt, life: R(1.4, 2.0), p: [x, y, z], v: [0, 0.3, 0], wind: 0.6, rise: 0.6, s0: 0.3, s1: R(0.9, 1.3), a0: 0.55, col: potSmoke });
        }
        bursts.push({ t: st.impact, x: at.x, y: at.y + 0.2, z: at.z });
        for (let k = 0; k < 4; k++) puff({ t0: st.impact + 0.15 + k * 0.12, life: R(3, 4.2), p: [at.x + R(-0.6, 0.6), at.y + 0.6, at.z + R(-0.6, 0.6)], v: [0, 1.2, 0], drag: 0.6, wind: 0.8, rise: 2.5, s0: 0.6, s1: R(2, 2.8), a0: 0.6, col: darkSmoke });
        for (let k = 0; k < 6; k++) bit({ t0: st.impact, p: [at.x, at.y + 0.3, at.z], v: [R(-2.5, 2.5), R(2, 4.5), R(-2.5, 2.5)], r: R(0.08, 0.14), col: L(k % 2 ? COL.pot : COL.potDark), land: at.y + 0.05, mode: 'fade', stay: 1.2 });
        continue;
      }
      if (at.y > 1) {
        // on the black wall: dust and chips thrown back off its face; the stone drops to the wall's foot and lies there
        const nx = at.x / Math.hypot(at.x, at.z + 58), nz = (at.z + 58) / Math.hypot(at.x, at.z + 58);
        for (let k = 0; k < 6; k++) puff({ t0: st.impact + k * 0.03, life: R(2.2, 3.2), p: [at.x + nx * 0.4, at.y + R(-0.3, 0.3), at.z + nz * 0.4], v: [R(-1.5, 1.5) + nx * R(1.5, 3), R(0.4, 2), R(-1.5, 1.5) + nz * R(1.5, 3)], drag: 2, wind: 0.4, rise: 0.6, s0: 0.45, s1: R(1.4, 2.0), a0: 0.75, col: dustC });
        for (let k = 0; k < 6; k++) bit({ t0: st.impact, p: [at.x + nx * 0.2, at.y, at.z + nz * 0.2], v: [R(-2, 2) + nx * R(0.5, 2.5), R(0, 2.5), R(-2, 2) + nz * R(0.5, 2.5)], r: R(0.08, 0.16), col: L(k % 2 ? COL.stoneLight : 0x4a4a50), land: 0.05, mode: 'fade', stay: 3 });
        const fx = at.x + nx * 1.3, fz = at.z + nz * 1.3;
        bit({ t0: st.impact, p: [at.x + nx * (r + 0.1), at.y, at.z + nz * (r + 0.1)], v: [nx * 0.9, 0.6, nz * 0.9], r, col: L(COL.stoneLight), land: ctx.groundY(fx, fz) + r * 0.8, mode: 'rest', spin: 2 });
        st.restAt = new V3(fx, ctx.groundY(fx, fz) + r * 0.8, fz);
      } else {
        // in a street of the first circle: a puff of dust, the stone rolls a little and lies there
        for (let k = 0; k < 5; k++) puff({ t0: st.impact + k * 0.03, life: R(2.0, 2.8), p: [at.x + R(-0.4, 0.4), at.y + 0.3, at.z + R(-0.4, 0.4)], v: [R(-1.6, 1.6), R(1.5, 3.5), R(-1.6, 1.6)], drag: 2, wind: 0.4, rise: 0.5, s0: 0.45, s1: R(1.3, 1.9), a0: 0.75, col: dustC });
        for (let k = 0; k < 5; k++) bit({ t0: st.impact, p: [at.x, at.y + 0.15, at.z], v: [R(-2, 2), R(2, 4), R(-2, 2)], r: R(0.07, 0.12), col: L(k % 2 ? COL.stoneLight : 0xcfc8b8), land: at.y + 0.03, mode: 'fade', stay: 2 });
        const dx = st.P1.x - st.P0.x, dz = st.P1.z - st.P0.z, dl = Math.hypot(dx, dz);
        bit({ t0: st.impact, p: [at.x, at.y + r, at.z], v: [dx / dl * 1.6, 1.8, dz / dl * 1.6], r, col: L(COL.stoneLight), land: at.y + r * 0.8, mode: 'rest', spin: 2 });
        st.restAt = new V3(at.x + dx / dl * 0.6, at.y + r * 0.8, at.z + dz / dl * 0.6);
      }
    }
    // Grond: dust from its wheels on the road; dust and grit at each blow on the gate
    {
      const G = TM.grond;
      for (let tt = G.leave + 1; tt < G.arrive; tt += 0.7) {
        grondMatrix(tt, _m3);
        const side = Math.round(tt * 10) % 2 ? 1 : -1;
        _v.set(side * GR.WX, 0.3, -GR.AXLES[3] - 0.8).applyMatrix4(_m3);
        puff({ t0: tt, life: R(2.2, 3), p: [_v.x, _v.y, _v.z], v: [R(-0.4, 0.4), 0.4, R(-0.4, 0.4)], drag: 1, wind: 0.7, rise: 0.8, s0: 0.5, s1: R(1.6, 2.2), a0: 0.32, col: dustC });
      }
      for (const b of G.strokes) {
        for (let k = 0; k < 5; k++) puff({ t0: b + k * 0.03, life: R(2, 3), p: [R(-2, 2), R(2, 6), 0.4], v: [R(-1.5, 1.5), R(0.3, 1.5), R(1, 2.5)], drag: 2, wind: 0.4, rise: 0.5, s0: 0.5, s1: R(1.6, 2.3), a0: 0.6, col: dustC });
        for (let k = 0; k < 4; k++) bit({ t0: b, p: [R(-1.5, 1.5), R(2, 5), 0.2], v: [R(-1.5, 1.5), R(0.5, 2), R(0.6, 2)], r: R(0.06, 0.12), col: L(0x4a4a50), land: 0.04, mode: 'fade', stay: 2 });
      }
    }
    // the engines burning: smoke, thick while they burn, thin until the smoke rolls over; the siege towers the same
    const smokeCol = (x, y, z, t0, t1, thick) => {
      for (let tt = t0; tt < t1; tt += thick(tt) > 0.4 ? 1.05 : 2.6) {
        const k = thick(tt);
        puff({ t0: tt, life: R(6.5, 8.5), p: [x + R(-1, 1), y + R(0, 1), z + R(-1, 1)], v: [0, 1.2, 0], drag: 0.4, wind: 1.4, rise: 9 + 4 * k, s0: 0.9, s1: R(3.2, 4.6) * (0.6 + 0.5 * k), a0: 0.3 + 0.35 * k, col: k > 0.4 ? darkSmoke : smokeC });
      }
    };
    for (const E of engines) smokeCol(E.x, E.y + 5, E.z, E.burnAt + 1, 588, (tt) => engineFire(E, tt));
    for (const T of towers) { const p = T.to; smokeCol(p[0], ctx.groundY(p[0], p[1]) + 9, p[1], TM.siegeTowers.burn[0] + 1, 588, towerFire); }
    // the ships: a splash where the first drops anchor
    { const B0 = MT.ships.berths[0]; for (let k = 0; k < 5; k++) puff({ t0: TM.ships.landing + k * 0.03, life: R(1.2, 1.7), p: [B0[0] - 3 + R(-0.3, 0.3), WATER_Y, B0[1] + 2 + R(-0.3, 0.3)], v: [R(-0.8, 0.8), R(3.5, 5), R(-0.8, 0.8)], g: 9.8, s0: 0.25, s1: 0.8, a0: 0.8, col: sprayC, floor: WATER_Y - 0.3 }); }
    for (const d of debris) { const h = d.p[1] - d.land; d.tLand = (d.v[1] + Math.sqrt(Math.max(0, d.v[1] * d.v[1] + 2 * d.g * h))) / d.g; }
    puffs.sort((a, b) => a.t0 - b.t0);
    for (const p of puffs) PUFF_MAX_LIFE = Math.max(PUFF_MAX_LIFE, p.life);
    void earthC;
  }
  function placeSmoke(ct) {
    let n = 0, lo = 0, hi = puffs.length;
    const from = ct - PUFF_MAX_LIFE;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (puffs[mid].t0 < from) lo = mid + 1; else hi = mid; }
    for (let i = lo; i < puffs.length; i++) {
      const p = puffs[i];
      if (p.t0 > ct) break;
      const age = ct - p.t0;
      if (age >= p.life || n >= N_SMOKE) continue;
      const u = age / p.life;
      const d = p.drag > 0 ? (1 - Math.exp(-p.drag * age)) / p.drag : age;
      const x = p.p[0] + p.v[0] * d + WIND_X * p.wind * age;
      const y = p.p[1] + p.v[1] * d - 0.5 * p.g * age * age + p.rise * Math.sqrt(u);
      const z = p.p[2] + p.v[2] * d + WIND_Z * p.wind * age;
      if (y < p.floor) continue;
      const size = p.s0 + (p.s1 - p.s0) * (1 - (1 - u) * (1 - u));
      const a = p.a0 * Math.min(1, age / 0.08) * Math.pow(1 - u, 1.3);
      if (a < 0.004) continue;
      smokeAlpha.setX(n, a);
      smokeMesh.setColorAt(n, p.col);
      _q.setFromAxisAngle(UP, p.t0 * 3.1 + age * 0.2);
      smokeMesh.setMatrixAt(n, _m.compose(_v.set(x, y, z), _q, _s.set(size, size * 0.85, size)));
      n++;
    }
    smokeMesh.count = n;
    smokeMesh.instanceMatrix.needsUpdate = true;
    smokeAlpha.needsUpdate = true;
    if (smokeMesh.instanceColor) smokeMesh.instanceColor.needsUpdate = true;
  }
  let nDeb = 0;
  const SPIN_AX = new V3(0.6, 0.7, 0.3).normalize();
  const STONE_C = new THREE.Color(), POT_C = new THREE.Color();
  function emit(x, y, z, r, col, spin) {
    if (nDeb >= N_DEB) return;
    _q.setFromAxisAngle(SPIN_AX, spin);
    debrisMesh.setMatrixAt(nDeb, _m.compose(_v.set(x, y, z), _q, _s.set(r, r, r)));
    debrisMesh.setColorAt(nDeb, col);
    nDeb++;
  }
  function placeDebris(ct) {
    nDeb = 0;
    const gone = 1 - smooth((ct - CLEAR[0]) / (CLEAR[1] - CLEAR[0]));
    for (const s of stoneShots) {
      if (ct < s.load || ct >= s.impact || ct >= RESET) continue;
      const col = s.fire ? POT_C : STONE_C;
      if (ct < s.tLeave) {
        const k = easeOut((ct - s.load) / 0.5);
        emit(s.E.pouch.x, s.E.pouch.y + s.r * 0.5, s.E.pouch.z, s.r * k, col, 0.3);
      } else {
        const u = (ct - s.tLeave) / (s.impact - s.tLeave);
        emit(lerp(s.P0.x, s.P1.x, u), lerp(s.P0.y, s.P1.y, u) + 4 * s.apex * u * (1 - u), lerp(s.P0.z, s.P1.z, u), s.r, col, u * 9);
      }
    }
    if (ct < CLEAR[1]) for (const d of debris) {
      const age = ct - d.t0;
      if (age < 0) continue;
      let x, y, z, r = d.r, spin;
      if (age < d.tLand) { x = d.p[0] + d.v[0] * age; z = d.p[2] + d.v[2] * age; y = d.p[1] + d.v[1] * age - 0.5 * d.g * age * age; spin = d.spin * age; }
      else {
        const tl = d.tLand, after = age - tl;
        x = d.p[0] + d.v[0] * tl; z = d.p[2] + d.v[2] * tl; y = d.land; spin = d.spin * tl;
        if (d.mode === 'fade') { const u = (after - d.stay) / 0.5; if (u >= 1) continue; if (u > 0) r *= 1 - u; }
        else r *= gone;
      }
      if (r < 0.005) continue;
      emit(x, y, z, r, d.col, spin);
    }
    debrisMesh.count = nDeb;
    debrisMesh.instanceMatrix.needsUpdate = true;
    if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
  }
  // flames: the trenches, the engines and towers burning, the fire-pots (lit in the sling, in flight, bursting)
  let nFl = 0;
  const FL_C = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
  function flame(x, y, z, sw, sh, ci, rot) {
    if (nFl >= N_FLAME) return;
    _q.setFromAxisAngle(UP, rot);
    flameMesh.setMatrixAt(nFl, _m.compose(_v.set(x, y, z), _q, _s.set(sw, sh, sw)));
    flameMesh.setColorAt(nFl, FL_C[ci]);
    nFl++;
  }
  const ENGINE_FLAME_PTS = [[-1.45, 5.2, 0], [1.45, 5.0, 0], [0, 9.5, 0], [0, 13.4, 0], [-1.55, 0.6, -3.5], [1.55, 0.6, 2.2], [0, 3.6, 0], [0, 0.7, -6.5]];
  const TOWER_FLAME_PTS = [[-2.4, 3.5, 2.6], [2.3, 6.5, 2.4], [-2.1, 9.5, -2.2], [2.2, 12.0, -1.9], [0, 14.8, 0], [-2.6, 1.5, -2.8], [2.5, 2.2, 0.5]];
  function placeFlames(t, ct) {
    nFl = 0;
    // the trenches
    for (let k = 0; k < TRENCH_FLAMES.length; k++) {
      const f = TRENCH_FLAMES[k], b = trenchBurn(ct, f.ph);
      if (b < 0.02) continue;
      const fl = 0.8 + 0.2 * Math.sin(t * 9 + f.seed * 2.1) + 0.1 * Math.sin(t * 23 + f.seed);
      const s = f.s * b * fl;
      flame(f.x, f.y, f.z, 0.36 * s, 0.38 * s * (1 + 0.25 * Math.sin(t * 6 + f.seed)), 0, t * 1.3 + f.seed);
      flame(f.x, f.y + 0.03, f.z, 0.2 * s, 0.24 * s, 1, -t * 1.7 + f.seed);
    }
    // the engines burning
    for (const E of engines) {
      const F = E.fire;
      if (F < 0.02) continue;
      for (let k = 0; k < E.flamePts.length; k++) {
        const p = E.flamePts[k], kk = clamp01(F * 1.6 - k * 0.08);
        if (kk < 0.02) continue;
        const fl = 0.8 + 0.2 * Math.sin(t * 11 + k * 2.7 + E.i) + 0.1 * Math.sin(t * 27 + k);
        const s = kk * fl * (k === 3 ? 0.75 : 1.0);
        flame(p.x, p.y, p.z, 0.8 * s, 0.95 * s * (1.1 + 0.2 * Math.sin(t * 7 + k)), 0, t * (1.5 + 0.2 * k) + k);
        if (k % 2 === 0) flame(p.x, p.y + 0.05, p.z, 0.45 * s, 0.6 * s, 1, -t * 1.9 + k);
      }
    }
    // the towers burning
    for (const T of towers) {
      const F = towerFire(ct);
      if (F < 0.02) break;
      for (let k = 0; k < TOWER_FLAME_PTS.length; k++) {
        const kk = clamp01(F * 1.6 - k * 0.09);
        if (kk < 0.02) continue;
        const p = TOWER_FLAME_PTS[k];
        _v2.set(p[0], p[1], p[2]).applyMatrix4(T.M);
        const fl = 0.8 + 0.2 * Math.sin(t * 10 + k * 2.3 + T.i) + 0.1 * Math.sin(t * 25 + k);
        const s = kk * fl;
        flame(_v2.x, _v2.y, _v2.z, 0.8 * s, 1.0 * s, 0, t * (1.4 + 0.2 * k) + k);
        if (k % 2 === 0) flame(_v2.x, _v2.y + 0.05, _v2.z, 0.45 * s, 0.6 * s, 1, -t * 1.8 + k);
      }
    }
    // the fire-pots: lit in the sling, a comet in flight, a burst of flame on the roof
    for (const s of stoneShots) {
      if (!s.fire || ct < s.load || ct >= s.impact || ct >= RESET) continue;
      if (ct < s.tLeave) {
        const k = easeOut((ct - s.load) / 0.5);
        flame(s.E.pouch.x, s.E.pouch.y + s.r * 0.6, s.E.pouch.z, 0.22 * k, 0.26 * k, 2, t * 3);
      } else {
        const u = (ct - s.tLeave) / (s.impact - s.tLeave);
        const x = lerp(s.P0.x, s.P1.x, u), y = lerp(s.P0.y, s.P1.y, u) + 4 * s.apex * u * (1 - u), z = lerp(s.P0.z, s.P1.z, u);
        // trailing back along its path
        _v.set(s.P1.x - s.P0.x, s.P1.y - s.P0.y + 4 * s.apex * (1 - 2 * u), s.P1.z - s.P0.z).normalize().negate();
        _q.setFromUnitVectors(UP, _v);
        if (nFl < N_FLAME) { flameMesh.setMatrixAt(nFl, _m.compose(_v2.set(x, y, z), _q, _s.set(0.5, 0.9, 0.5))); flameMesh.setColorAt(nFl, FL_C[2]); nFl++; }
        if (nFl < N_FLAME) { flameMesh.setMatrixAt(nFl, _m.compose(_v2.set(x, y, z), _q, _s.set(0.3, 0.48, 0.3))); flameMesh.setColorAt(nFl, FL_C[3]); nFl++; }
      }
    }
    for (const B of bursts) {
      const u = (ct - B.t) / 1.6;
      if (u < 0 || u >= 1) continue;
      const k = Math.sin(PI * Math.min(1, u * 1.8)) * (1 - u * 0.5);
      for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + B.t; flame(B.x + Math.sin(a) * 0.7 * u, B.y, B.z + Math.cos(a) * 0.7 * u, 0.42 * k, 0.5 * k * (1 + u), j % 2, t * 2 + j); }
    }
    flameMesh.count = nFl;
    flameMesh.instanceMatrix.needsUpdate = true;
    if (flameMesh.instanceColor) flameMesh.instanceColor.needsUpdate = true;
  }
  const GLOWS = [];   // { x, y, z, size, col, kind, ref }
  function placeGlows(t, ct) {
    const g = glowPts.geometry, A = g.attributes.aGlow.array, P = g.attributes.position.array;
    const dark = ctx.light.dark, night = 1 - ctx.light.day;
    const amb = 0.35 + 0.65 * Math.max(dark, night);
    for (let i = 0; i < GLOWS.length; i++) {
      const G = GLOWS[i];
      let a = 0;
      if (G.kind === 'trench') a = trenchBurn(ct, G.ph) * amb * (0.8 + 0.2 * Math.sin(t * 5.3 + i * 1.9));
      else if (G.kind === 'engine') a = G.ref.fire * amb * (0.85 + 0.15 * Math.sin(t * 8.1 + i));
      else if (G.kind === 'tower') a = towerFire(ct) * amb * (0.85 + 0.15 * Math.sin(t * 7.7 + i));
      else if (G.kind === 'pot') {
        // the fire-pot in flight (one at a time: the shots are 5.5 s apart)
        let s = null;
        for (const q of stoneShots) if (q.fire && ct >= q.load && ct < q.impact + 1.2 && ct < RESET) { s = q; break; }
        if (s) {
          if (ct < s.tLeave) { P[i * 3] = s.E.pouch.x; P[i * 3 + 1] = s.E.pouch.y + 0.4; P[i * 3 + 2] = s.E.pouch.z; a = 0.5 * easeOut((ct - s.load) / 0.5); }
          else if (ct < s.impact) { const u = (ct - s.tLeave) / (s.impact - s.tLeave); P[i * 3] = lerp(s.P0.x, s.P1.x, u); P[i * 3 + 1] = lerp(s.P0.y, s.P1.y, u) + 4 * s.apex * u * (1 - u); P[i * 3 + 2] = lerp(s.P0.z, s.P1.z, u); a = 0.9; }
          else { P[i * 3] = s.P1.x; P[i * 3 + 1] = s.P1.y + 0.6; P[i * 3 + 2] = s.P1.z; a = 1.4 * (1 - (ct - s.impact) / 1.2); }
          a *= amb;
        }
      }
      A[i] = a;
    }
    g.attributes.aGlow.needsUpdate = true;
    g.attributes.position.needsUpdate = true;
    const el = ctx.renderer.domElement;
    glowMat.uniforms.uScale.value = el.height / (2 * Math.tan(ctx.camera.fov * PI / 360));
  }

  // =====================================================================================================
  // INIT
  // =====================================================================================================
  const footprints = [];
  function init(c) {
    ctx = c; MT = ctx.MT; TM = MT.times; spots = ctx.spots; WATER_Y = ctx.WATER.level;
    WIND_X = ctx.wind.dir.x; WIND_Z = ctx.wind.dir.z;
    WIND_YAW = Math.atan2(ctx.wind.dir.x, ctx.wind.dir.z);
    GPATH = MT.paths.grond; Lg = MT.lengths.grond;
    SPATH = MT.paths.ships; Ls = MT.lengths.ships;
    // Grond's unhitching: one beast's chain after another
    for (let i = 0; i < 4; i++) UNHITCH[i] = TM.grond.unhitch[0] + 0.4 + i * (TM.grond.unhitch[1] - TM.grond.unhitch[0] - 1.2) / 3;
    // the trolls' bars: MT.grond.trolls[i] (world, with the head at rest) → the bar ~1.6 m in front, its end on their side
    MT.grond.trolls.forEach(([x, z]) => {
      const s = z - MT.grond.rest - 1.6;
      let best = 0; for (let k = 1; k < GR.BARS.length; k++) if (Math.abs(GR.BARS[k] - s) < Math.abs(GR.BARS[best] - s)) best = k;
      // Grond faces west (yaw PI): its local x is the world's -x
      TROLL_BAR.push([best, -x]);
    });

    // the engines: each aims at the middle of everything it throws at
    spots.ENGINES.forEach((S, i) => {
      const E = { i, x: S.x, z: S.z, y: S.y, deg: S.deg, shots: TM.engines.filter((s) => s.engine === i).sort((a, b) => a.release - b.release), burnAt: TM.enginesBurn.at[i], pouch: new V3(), fire: 0, scorch: 0, alpha: 0 };
      let sx = 0, sz = 0;
      for (const s of E.shots) { const a = Math.atan2(s.at[0] - E.x, s.at[2] - E.z); sx += Math.sin(a); sz += Math.cos(a); }
      E.yaw = E.shots.length ? Math.atan2(sx, sz) : S.face;
      E.M = new THREE.Matrix4().compose(new V3(E.x, E.y, E.z), new THREE.Quaternion().setFromAxisAngle(UP, E.yaw), new V3(1, 1, 1));
      E.flamePts = ENGINE_FLAME_PTS.map((p) => new V3(p[0], p[1], p[2]).applyMatrix4(E.M));
      engines.push(E);
    });
    MT.siegeTowers.forEach((S, i) => {
      const T = { i, from: S.from, to: S.to, yaw: spots.SIEGE_TOWERS[i].face, len: Math.hypot(S.to[0] - S.from[0], S.to[1] - S.from[1]), M: new THREE.Matrix4(), top: new V3() };
      towers.push(T);
    });
    // the ships: where each starts down the river and ends at its berth
    {
      const S = TM.ships, B = MT.ships.berths;
      const proj = (x, z) => { let best = 0, bd = 1e9; for (let d = 0; d <= Ls; d += 0.25) { ctx.routeAt(SPATH, d, _sp); const dd = Math.hypot(_sp.x - x, _sp.z - z); if (dd < bd) { bd = dd; best = d; } } return best; };
      for (let i = 0; i < B.length; i++) {
        const dEnd = i === 0 ? Ls : proj(B[i][0], B[i][1]);
        ctx.routeAt(SPATH, dEnd, _sp);
        ships.push({ i, berth: B[i], dStart: -i * S.gap, dEnd, off: [B[i][0] - _sp.x, B[i][1] - _sp.z], arrive: S.landing + 1.6 * i });
      }
      // the gangplanks (the two alongside the quay): hinged in the rail amidships on the quay's side, reaching 1.2 m
      // onto the quay's deck
      const Q = MT.harlond.quay;
      for (let i = 0; i < 2; i++) {
        const P = ships[i], b = P.berth;
        P.hinge = [SH.BEAM / 2 - 0.05, 1.78, -0.5];
        const yaw = b[2], hx = b[0] + Math.cos(yaw) * P.hinge[0] + Math.sin(yaw) * P.hinge[2], hz = b[1] - Math.sin(yaw) * P.hinge[0] + Math.cos(yaw) * P.hinge[2];
        const dist = ctx.routeDist(Q, hx, hz);
        const reach = dist + 1.2, ox = Math.cos(yaw), oz = -Math.sin(yaw);
        P.plankEnd = new V3(hx + ox * reach, MT.harlond.top + 0.07, hz + oz * reach);
      }
    }

    // ---- the build ----
    const W = ctx.world ? builder(false) : null, K = builder(true);
    buildGrond(K);
    engines.forEach((E, i) => buildEngine(W, K, E, i));
    towers.forEach((T, i) => buildTower(K, T, i));
    ships.forEach((P, i) => buildShip(K, P, i));
    buildBanner(K, ships[0]);
    buildTrench(W);
    buildCamp(W, K);
    ctx.world.add(new THREE.Mesh(finish(W), ctx.mat(0xffffff, { vertexColors: true })));

    // the moving parts: one skinned mesh, rigid bones; flags flutter and the engines and towers char in its shaders
    const skinMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, skinning: true });
    skinMat.userData.extraKey = 'siege-skin';
    skinMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, FU);
      sh.vertexShader = 'attribute vec4 aFlap;\nattribute float aPart;\nuniform float uFT;\nuniform float uFA;\nuniform float uFTap;\nuniform float uScorch[8];\n' + sh.vertexShader
        .replace('#include <color_vertex>', [
          '#include <color_vertex>',
          '#ifdef USE_COLOR',
          'if (aPart > 0.5) { float sc = 0.0; for (int k = 0; k < 8; k++) { if (abs(float(k + 1) - aPart) < 0.5) sc = uScorch[k]; } vColor.rgb = mix(vColor.rgb, vec3(0.032, 0.026, 0.022), 0.86 * sc); }',
          '#endif',
        ].join('\n'))
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'if (aFlap.w > 0.0) {',
          '  vec3 fn = aFlap.xyz; float big = step(1.5, length(fn)); fn = normalize(fn);',
          '  float ph = uFT * (3.1 + 0.6 * big) - aFlap.w * 3.4 + position.x * 0.23 + position.z * 0.19 + position.y * 0.11;',
          '  float amp = uFA * (1.0 + big * (0.4 + uFTap * 2.0));',
          '  transformed += fn * aFlap.w * amp * (0.55 * sin(ph) + 0.22 * sin(1.9 * ph + 1.1));',
          '  transformed.y += big * uFTap * aFlap.w * 0.2;',
          '}',
        ].join('\n'));
    };
    const geo = finish(K);
    for (let i = 0; i < nBones; i++) { const b = new THREE.Bone(); b.matrixAutoUpdate = false; bones.push(b); }
    skinMesh = new THREE.SkinnedMesh(geo, skinMat);
    for (const b of bones) skinMesh.add(b);
    skinMesh.updateMatrixWorld(true);
    skinMesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    skinMesh.frustumCulled = false;
    ctx.root.add(skinMesh);
    // the engines' frames and the camp never move
    for (const E of engines) setBone(E.bBase, E.M);

    // smoke and dust: faceted blobs with their own alpha
    {
      const g = ctx.jitterGeo(new THREE.IcosahedronGeometry(1, 0), 0.28, 5);
      smokeAlpha = new THREE.InstancedBufferAttribute(new Float32Array(N_SMOKE), 1);
      smokeAlpha.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('aAlpha', smokeAlpha);
      const sm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: ctx.lin(ctx.C.smoke).multiplyScalar(0.3), flatShading: true, roughness: 1, metalness: 0, transparent: true, depthWrite: false });
      sm.userData.extraKey = 'siege-smoke';
      sm.onBeforeCompile = (sh) => {
        sh.vertexShader = 'attribute float aAlpha;\nvarying float vAlpha;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlpha = aAlpha;');
        sh.fragmentShader = 'varying float vAlpha;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vAlpha;');
      };
      smokeMesh = new THREE.InstancedMesh(g, sm, N_SMOKE);
      for (let k = 0; k < N_SMOKE; k++) { smokeMesh.setMatrixAt(k, ZERO); smokeMesh.setColorAt(k, _c.set(1, 1, 1)); }
      smokeMesh.count = 0; smokeMesh.frustumCulled = false; smokeMesh.renderOrder = 2;
      ctx.root.add(smokeMesh);
    }
    {
      const g = ctx.jitterGeo(new THREE.OctahedronGeometry(1, 0), 0.16, 9);
      debrisMesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.95, metalness: 0 }), N_DEB);
      for (let k = 0; k < N_DEB; k++) { debrisMesh.setMatrixAt(k, ZERO); debrisMesh.setColorAt(k, _c.set(1, 1, 1)); }
      debrisMesh.count = 0; debrisMesh.frustumCulled = false;
      ctx.root.add(debrisMesh);
      STONE_C.copy(L(COL.stoneLight)); POT_C.copy(L(COL.pot));
    }
    makeArrows();
    {
      const A = builder(false); A.shade = () => 1;
      // 8 triangles: the shaft as two crossed strips, the head as two crossed triangles, one vane
      const strip = (w, z0, z1, rot) => new THREE.PlaneGeometry(w, z1 - z0).rotateX(-PI / 2).translate(0, 0, (z0 + z1) / 2).rotateZ(rot);
      const head = (w, rot) => triGeo([-w, 0, -0.17, w, 0, -0.17, 0, 0, 0]).rotateZ(rot);
      for (const r of [0, PI / 2]) put(A, strip(0.06, -0.9, -0.15, r), 0x9a7a52);
      put(A, head(0.08, 0), COL.ironLight);
      put(A, new THREE.PlaneGeometry(0.18, 0.24), 0x2a2626, { m: X(0, 0, -0.78, 0, PI / 2, 0) });
      ARROW_CAP = arrows.length + 10;
      arrowMesh = new THREE.InstancedMesh(finish(A), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), ARROW_CAP);
      arrowMesh.count = 0; arrowMesh.frustumCulled = false;
      ctx.root.add(arrowMesh);
    }
    {
      const g = ctx.jitterGeo(new THREE.OctahedronGeometry(1, 0), 0.25, 3).scale(1, 1.9, 1).translate(0, 1.3, 0);
      flameMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), N_FLAME);
      FL_C[0].copy(ctx.lin(0xff7a26)); FL_C[1].copy(ctx.lin(0xffc451)); FL_C[2].copy(ctx.lin(0xffa035)); FL_C[3].copy(ctx.lin(0xfff0b0));
      for (let k = 0; k < N_FLAME; k++) { flameMesh.setMatrixAt(k, ZERO); flameMesh.setColorAt(k, FL_C[0]); }
      flameMesh.count = 0; flameMesh.frustumCulled = false;
      ctx.root.add(flameMesh);
    }
    // glows (additive points): the trenches, the engines and towers burning, the fire-pot in flight
    {
      for (const G of TRENCH_GLOWS) GLOWS.push({ x: G.x, y: G.y, z: G.z, size: 17, col: 0xff6a24, kind: 'trench', ph: G.ph });
      for (const E of engines) GLOWS.push({ x: E.x, y: E.y + 5, z: E.z, size: 22, col: 0xff7a30, kind: 'engine', ref: E });
      for (const T of towers) { const y = ctx.groundY(T.to[0], T.to[1]); GLOWS.push({ x: T.to[0], y: y + 8, z: T.to[1], size: 24, col: 0xff7a30, kind: 'tower' }); }
      GLOWS.push({ x: 0, y: -50, z: 0, size: 16, col: 0xffa040, kind: 'pot' });
      const n = GLOWS.length, g = new THREE.BufferGeometry();
      const pos = new Float32Array(n * 3), size = new Float32Array(n), glowA = new Float32Array(n), colA = new Float32Array(n * 3);
      GLOWS.forEach((G, i) => { pos.set([G.x, G.y, G.z], i * 3); size[i] = G.size; const cc = new THREE.Color(G.col); colA.set([cc.r, cc.g, cc.b], i * 3); });
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
      g.setAttribute('aGlow', new THREE.BufferAttribute(glowA, 1));
      g.setAttribute('aCol', new THREE.BufferAttribute(colA, 3));
      g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.aGlow.setUsage(THREE.DynamicDrawUsage);
      glowMat = new THREE.ShaderMaterial({
        uniforms: { uScale: { value: 1 } },
        vertexShader: 'attribute float aGlow; attribute float aSize; attribute vec3 aCol; uniform float uScale; varying float vGlow; varying vec3 vCol; void main() { vGlow = aGlow; vCol = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aGlow > 0.001 ? aSize * uScale / -mv.z : 0.0; }',
        fragmentShader: 'varying float vGlow; varying vec3 vCol; void main() { float d = length(gl_PointCoord - 0.5); float a = 1.0 - smoothstep(0.0, 0.5, d); float core = 1.0 - smoothstep(0.0, 0.12, d); gl_FragColor = vec4(mix(vCol, vec3(1.0, 0.92, 0.75), core * 0.5) * a * a * vGlow * 0.55, 1.0); }',
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      glowPts = new THREE.Points(g, glowMat);
      glowPts.frustumCulled = false; glowPts.renderOrder = 3;
      ctx.root.add(glowPts);
    }

    // ---------- what the others need ----------
    const g = ctx.grond = {
      length: MT.grond.length, half: MT.grond.half, x: 0, y: 0, z: 0, yaw: PI, pitch: 0, d: 0, phase: 'camp', speed: 0, wheelAngle: 0,
      theta: 0, swing: 0, lift: 0, stroke: -1, strokeU: 0, head: new V3(), handles: [0, 1, 2, 3, 4, 5].map(() => new V3()),
      yokes: [0, 1, 2, 3].map(() => new V3()), hitches: [0, 1, 2, 3].map(() => new V3()), hitched: [1, 1, 1, 1], beastYaw: PI,
      unhitchAt: UNHITCH.slice(), strokes: TM.grond.strokes, yokeLive: null,
      at: (ct, out) => grondAt(ct, out || {}),
      swingAt: (ct, out) => swingAt(ct, out || {}),
      toWorld: (ct, lx, ly, lz, out) => { grondMatrix(ct, _m3); return (out || new V3()).set(lx, ly, lz).applyMatrix4(_m3); },
      handleAt: (i, ct, out) => { grondMatrix(ct, _m3); const sw = swingAt(ct, PUB_SW); const B = TROLL_BAR[i]; return (out || new V3()).set(B[1], GR.BARY + sw.lift, -GR.BARS[B[0]] + sw.swing).applyMatrix4(_m3); },
      yokeAt: (i, ct, out) => { grondMatrix(ct, _m3); const o = yokeLocal(i, out || new V3()).applyMatrix4(_m3); o.hitched = hitchedAt(i, ct); return o; },
    };
    const sg = ctx.siege = ctx.siege || {};
    sg.engines = engines.map((E) => {
      const Wp = (x, z) => new V3(x, 0, z).applyMatrix4(E.M).setY(E.y);
      return { x: E.x, y: E.y, z: E.z, yaw: E.yaw, deg: E.deg, shots: E.shots, burnAt: E.burnAt, armAt: (ct) => engineState(E, ct, PUB_EST).alpha,
        windlass: Wp(0, EN.DRUM_Z), trough: Wp(0, -5.5), pile: Wp(-3.5, -1.9), crew: [Wp(-1.9, EN.DRUM_Z), Wp(1.9, EN.DRUM_Z), Wp(2.3, -2.6)],
        fire: 0, scorch: 0, fireAt: (ct) => engineFire(E, ct), scorchAt: (ct) => engineScorch(E, ct) };
    });
    sg.impacts = TM.engines.map((s) => ({ id: s.id, t: s.impact, at: new V3(s.at[0], s.at[1], s.at[2]), kind: s.kind, roof: s.roof, size: s.size, engine: s.engine }));
    sg.stones = stoneShots.filter((s) => s.restAt).map((s) => ({ t: s.impact, at: s.restAt }));
    sg.towers = towers.map((T) => ({ at: (ct, out) => towerAt(T, ct, out || {}), top: new V3(), fire: 0, scorch: 0 }));
    sg.trench = { burnAt: (ct) => trenchBurn(ct, 0.5) };
    sg.camp = { tents: tents.map((t) => ({ x: t.x, z: t.z, yaw: t.yaw, hx: t.hx, hz: t.hz })), redEye: new V3(MT.redEye[0], ctx.groundY(MT.redEye[0], MT.redEye[1]), MT.redEye[1]) };
    sg.volleyLandings = LANDINGS;
    sg.volleyLanding = (i) => LANDINGS[i] || null;
    ctx.ships = {
      length: SH.L, beam: SH.BEAM, deckY: SH.DECK, deckLocal: DECK_LOCAL, arriveAt: ships.map((P) => P.arrive),
      list: ships.map((P) => ({ x: 0, y: 0, z: 0, yaw: 0, vis: 0, moored: 0, deck: DECK_LOCAL.map(() => new V3()), plank: P.bPlank >= 0 ? { top: new V3(), bottom: new V3(), down: 0 } : null })),
      at: (i, ct, out) => shipAt(i, ct, out || {}),
      toWorld: (i, lx, ly, lz, ct, out) => { shipMatrix(i, ct, _m3, PUB_SST); return (out || new V3()).set(lx, ly, lz).applyMatrix4(_m3); },
      plankAt: (i, ct, out) => plankAt(i, ct, out),
      banner: { at: new V3(), unfurled: 0 },
    };

    makeEffects();

    // ---------- labels (labels.js) ----------
    ctx.tag('grond', () => GROND_TAG, { r: 7 });
    engines.forEach((E) => { const p = new V3(0, EN.AX, 0).applyMatrix4(E.M); ctx.tag('engines', () => p, { r: 6 }); });
    towers.forEach((T) => ctx.tag('siegeTowers', () => T.top, { r: 4.5 }));
    for (const deg of [-40, 14, 46]) { const p = MT.polar(MT.trench.r, deg), vv = new V3(p[0], ctx.groundY(p[0], p[1]) + 0.6, p[1]); ctx.tag('fireTrenches', () => vv, { r: 5 }); }
    { const vv = new V3(36, ctx.groundY(36, 138) + 3, 138); ctx.tag('camp', () => vv, { r: 16 }); }
    const SHIP_TAG = new V3();
    ctx.tag('blackShips', () => { const L0 = ctx.ships.list[0]; if (L0.vis < 0.5) return null; return SHIP_TAG.set(L0.x, L0.y + 4, L0.z); }, { r: 8, ringY: WATER_Y + 0.05 });
    ctx.tag('kingsBanner', () => (ctx.ships.banner.unfurled > 0.6 && ctx.ships.list[0].vis > 0.5 ? BANNER_TAG : null), { r: 3, ringY: WATER_Y + 0.05, onTap: (now) => { tapAt = now; } });

    // ---------- camera floors: engines, tents, wagons, Grond, the towers, the ships ----------
    for (const E of engines) footprints.push({ x: E.x, z: E.z, hx: 3.6, hz: 8.8, yaw: E.yaw, top: E.y + EN.AX + 2 });
    for (const t of tents) footprints.push({ x: t.x, z: t.z, hx: t.hx, hz: t.hz, yaw: t.yaw, top: t.top });
    const inRect = (x, z, cx, cz, hx, hz, yaw) => { const dx = x - cx, dz = z - cz, c = Math.cos(yaw), s = Math.sin(yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < hx && Math.abs(lz) < hz; };
    ctx.addCamFloor((x, z) => {
      let h = null;
      for (const f of footprints) if (inRect(x, z, f.x, f.z, f.hx, f.hz, f.yaw) && (h === null || f.top > h)) h = f.top;
      // Grond: its frame's middle, 33 m long
      { const gg = ctx.grond, s = 13.5, cx = gg.x - Math.sin(gg.yaw) * s, cz = gg.z - Math.cos(gg.yaw) * s; if (inRect(x, z, cx, cz, GR.HW + 0.6, 17.5, gg.yaw)) { const top = gg.y + GR.RIDGE + 1; if (h === null || top > h) h = top; } }
      for (const T of towers) { _v.setFromMatrixPosition(T.M); if (inRect(x, z, _v.x, _v.z, 3.6, 3.9, T.yaw)) { const top = _v.y + TW.BASE + TW.H + 1.5; if (h === null || top > h) h = top; } }
      for (const L0 of ctx.ships.list) if (L0.vis > 0.5 && inRect(x, z, L0.x, L0.z, 2.2, 6.6, L0.yaw)) { const top = L0.y + 3.2; if (h === null || top > h) h = top; }
      return h;
    });
    update(ctx.clock.elapsed, 0);
  }
  let tapAt = -1e9, aimed = false;
  const PUB_SW = {}, PUB_EST = {}, PUB_SST = {};

  // =====================================================================================================
  // UPDATE (a pure function of the cycle time; nothing allocated)
  // =====================================================================================================
  function update(t) {
    const ct = ctx.cycle.t;
    // armies.js may have said where its fallen lie (it starts after this file): aim the arrows round them
    if (!aimed) { aimed = true; if (ctx.armies && ctx.armies.volleyFalls) makeArrows(); }
    FU.uFT.value = t;
    FU.uFA.value = 0.14 + 0.12 * ctx.wind.strength;
    // the King's banner: stirring hard as it breaks, and on a tap
    { const u = (ctx.clock.elapsed - tapAt) / 4, b = (ct - TM.ships.bannerUnfurled) / 3.5; FU.uFTap.value = Math.max(u >= 0 && u < 1 ? Math.sin(PI * u) : 0, b >= 0 && b < 1 ? Math.sin(PI * Math.min(1, b * 1.6)) * (1 - b) : 0); }
    placeGrond(ct);
    for (const E of engines) { placeEngine(E, ct); FU.uScorch.value[E.i] = E.scorch; }
    for (const T of towers) { placeTower(T, ct); FU.uScorch.value[6 + T.i] = towerScorch(ct); }
    placeShips(ct);
    // the embers: glowing while the trenches burn, ash-dark after
    {
      const b = trenchBurn(ct, 0.5), fl = 0.88 + 0.08 * Math.sin(t * 3.7) + 0.04 * Math.sin(t * 11.3);
      emberMesh.material.color.setRGB(lerp(0.075, 1.0 * fl, b), lerp(0.068, 0.36 * fl, b), lerp(0.062, 0.09 * fl, b));
    }
    placeArrows(ct);
    placeSmoke(ct);
    placeDebris(ct);
    placeFlames(t, ct);
    placeGlows(t, ct);
  }

  window.Scene.register({ name: 'siege', init, update });
})();
