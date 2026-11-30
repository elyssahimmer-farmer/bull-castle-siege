// siegeworks.js: the Lion siegeworks and everything that flies, over the two-day 600 s loop (DESIGN.md 2, 5, 7, 9,
// "Gentle handling", "The stones that hit"; decisions 9, 10, 12, 17-22; research.md 4c, 4e, 4f, 6a, 6c, 16, 17b, 17h).
// Every time comes from SIEGE.times (index.html); nothing here keeps its own clock.
//   T1, the great trebuchet with two treadwheels, and T2, the smaller one with a capstan: wound, loaded and shot for
//     every T1/T2 entry of SIEGE.times.treb (wind, load, release). Aimed at the middle of their targets. T1 is mended by
//     lantern in the night (t1Repair): an outrigger brace taken down and a fresh pale one raised in its place.
//   Every trebuchet stone (T1, T2 and T3's: T3 itself is newworks.js) from the sling to `impact`: a splash in the moat,
//     or dust and chips on the wall and the stone dropping to the wall's foot (resting there) or into the water. The
//     breaking battlements and their pieces are castle.js's.
//   Ten guns: five Lion guns on spots.LION_GUNS, five small Bull guns on the castle (spots.BULL_GUNS, swivelling to each
//     shot's `face`). Every SIEGE.times.gunShots entry: shutter up, flash, white smoke drifting east, the ball to `hit`,
//     dust and chips on the south wall (Lion) or earth thrown up at the Bull guns' fall/fall2 (Bull).
//   The arrow volleys (SIEGE.times.volleys): instanced arrows from the bows armies.js publishes, landing `flight` s later
//     by `aim` in merlons, the wall face, pavises, timber, the ground and the moat, never in a body. For volleys with
//     `falls`, ctx.siege.volleyLanding(i) says where, and arrows stick in the ground round the fallen.
//   The ram (Vegetius IV.14), its whole two days: out to the barbican gate (ramDay1), its blows, the stones on its roof,
//     the roof dented, dragged back tail first to SIEGE.ramPark; at night (raid) a hide torn off, the raiders' bundle on
//     the bared planks, small flames on the roof only that grow and are beaten out, the roof left scorched; at dawn
//     (ramMended) four fresh pale hides; day two (ramDay2) out across the causeway to SIEGE.ramStrike, 14 blows, stones
//     from the wall-walk, abandoned at the wall. Put back whole in the camp under the final mist.
//   The ten standing pavises; the Lion camp (research 4f): tents and a striped pavilion, banners, wagons, a horse line,
//     cooking fires that are built up for the night on both evenings, two night campfires (day one's evening to day
//     two's dawn), barrels and sacks, piles of stones and balls, lanterns.
// No smoke from fires here: land.js smokes the ram's fire, the cooking fires and the night campfires.
//
// Shared on ctx.siege (all pure functions of cycle time, or the current values):
//   t1 = { x, y, z, yaw, face, axle, wheels, wheelAxis, wheelR, treadR, wheelFloor, wheelAngle, wheelAngleAt(ct),
//          wheelSpeedAt(ct) (rad/s), shots (its SIEGE.times.treb entries), winds, loads, triggers, pouch (current),
//          pile, trough, trigger, catchAt, armAt(ct),
//          repair: { window, lower, raise, foot, top, oldLies, newFrom, lantern } (the night's mending) }
//   t2 = { ..., capstan, barR, capstanR, capstanAngle, capstanAngleAt(ct), capstanSpeedAt(ct), shots, winds, ... }
//   t3Stone = { launch (world Vector3, 18 m up at the sling's release), leaveAfter (s after `release`), apex, r }:
//          siegeworks draws T3's stone from release + leaveAfter; if newworks publishes ctx.siege.t3.pouch (a
//          Vector3 it keeps current), siegeworks also draws the stone there from `load` until then.
//   ram = { x, y, z, yaw, pitch, phase ('camp'|'out'|'gate'|'drag'|'park'|'out2'|'wall'|'left'), od (wheel odometer),
//          speed (m/s, + forward), swing (the log's angle), dent, fire (0..1), scorch (0..1), at(ct, out) (the same for
//          any time), dist(ct) (m along SIEGE.ramPath, day one out), distBack(ct) (m along paths.ramBack), dist2(ct)
//          (m along paths.ramDay2), blows1, blows2, bundle (world point where the raiders' bundle sits on the roof),
//          tornHide (where the torn hide lies), hideSpots [4 world points over the roof, for the morning's nailing] }
//   guns = { lion: [{ x, y, z, yaw, big, muzzle, shots, shutter, shutterAt(ct), hinge }], bull: [{ x, y, z, yaw, muzzle,
//          shots, where, faceAt(ct) }], brazier }
//   lionGuns = [{ loader, gunner, balls, ready, muzzle, shots }]   (the Lion crews' spots)
//   gunShots = SIEGE.times.gunShots (each with `muzzle`, the world point the flash comes from)
//   archers = { lion, bull }   where the arrows leave from
//   volleyLanding(i) = { i, t, land, side, aim, falls, at (Vector3), spots: [[x, z], ...] } for SIEGE.times.volleys[i];
//   volleyLandings = every volley's, in order. armies.js may say where its fallen actually lie with
//          ctx.armies.volleyFalls = { [i]: [[x, z], ...] } (read on the first frame): the ground arrows then go round them.
//   camp = { horseLine: { x0, x1, z }, fires (cooking fires, [x, z]), nightFires, tents }
//   nightFires = [[x, z], ...] the night campfires (lit over duskPause.campFiresLit, out by day two's dawn)
//
// Draws: the static world (one vertex-coloured material, merged), one skinned mesh for every moving part (rigid bones,
// flags fluttering and the ram's scorch in its shader), smoke and dust, stones and bits, arrows, muzzle flashes,
// flames, glows (points). 7 in all.
(function () {
  'use strict';
  const THREE = window.THREE;
  const PI = Math.PI, TAU = PI * 2;
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const smooth = (x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
  const easeIn = (x) => { const c = clamp01(x); return c * c; };
  const easeOut = (x) => { const c = clamp01(x); return 1 - (1 - c) * (1 - c); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const win = (t, a, b) => clamp01((t - a) / (b - a));
  // up over [a, b], held, down over [c, d]
  const env = (t, a, b, c, d) => (t < a || t >= d ? 0 : t < b ? smooth((t - a) / (b - a)) : t < c ? 1 : 1 - smooth((t - c) / (d - c)));
  const angLerp = (a, b, k) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + d * k; };

  // colours (DESIGN.md 1; research 4e, 16)
  const COL = {
    oak: 0x7a5a3a, oakDark: 0x5e4630, oakLight: 0x94724c, oakNew: 0xc4a274, iron: 0x3b3936, ironLight: 0x5c5852, rope: 0xc9b282,
    canvas: 0xe9dfc8, blue: 0x2f4f9a, gold: 0xe3b52f, claw: 0xb5322a, bronze: 0xb4884a, stone: 0x9d978b,
    stoneLight: 0xb8b09c, earth: 0x6e5a40, hide: 0xa9845a, hay: 0xd2bb68, sack: 0xcdb894, bore: 0x161412,
    door: 0x3a3026, ash: 0x4a4440, hideLight: 0xc9a67a, hideNew: 0xe6d3a8, hideNew2: 0xd9c194, water: 0x6f8f88, glass: 0xe8c070,
  };
  const RESET = 591;          // under the full mist (SIEGE.times.mistFull 586-596): the ram, T1's brace and the fires go back
  const CLEAR_AT = 589;       // and the stuck arrows, the lying balls and stones go
  const DAY1_CLEAR = [244, 250];   // day one's arrows are gathered in the dusk pause: they shrink away as the light goes

  let ctx, S, TM, spots;
  const UP = new THREE.Vector3(0, 1, 0), ZAX = new THREE.Vector3(0, 0, 1);
  const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _s = new THREE.Vector3();
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4();
  const _c = new THREE.Color();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---------- geometry: pieces with baked vertex colours, merged into one geometry per builder ----------
  // A builder collects triangles in world space (B.M places the current object), shaded darker toward the object's
  // base. A skinned builder also tags each vertex with its bone (B.b), flags with their flutter (aFlap) and the ram's
  // timbers with how much they scorch (aScorch, from B.scorch(x, y, z) in the bone's frame).
  function builder(skinned) {
    return { pos: [], col: [], bone: [], flap: [], sc: [], skinned, M: new THREE.Matrix4(), shadeH: 3, lo: 0.66, b: 0, shade: null, scorch: null };
  }
  function frame(B, x, y, z, yaw) { B.M.compose(_v.set(x, y, z), _q.setFromAxisAngle(UP, yaw || 0), _s.set(1, 1, 1)); return B.M; }
  function X(x, y, z, rx, ry, rz, sx, sy, sz) {
    return new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
      new THREE.Vector3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
  }
  const linCache = new Map();
  const L = (hex) => { let c = linCache.get(hex); if (!c) { c = ctx.lin(hex); linCache.set(hex, c); } return c; };
  // put(B, geometry, colour, { m: local matrix, t: tint, col(cx, cy, cz): colour per face, sh: false (no shade),
  //   flap: { n: [x,y,z] world normal, w(lx, ly, lz) → 0..1 } })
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
          B.sc.push(B.scorch ? B.scorch(lp[vi * 3], y, lp[vi * 3 + 2]) : 0);
        }
      }
    }
  }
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
      g.setAttribute('aScorch', new THREE.Float32BufferAttribute(B.sc, 1));
    }
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  const box = (w, h, d, a, b, c) => new THREE.BoxGeometry(w, h, d, a || 1, b || 1, c || 1);
  const cylX = (r, len, seg, open) => new THREE.CylinderGeometry(r, r, len, seg || 8, 1, !!open).rotateZ(PI / 2);
  const cylZ = (rF, rB, len, seg, open) => new THREE.CylinderGeometry(rF, rB, len, seg || 8, 1, !!open).rotateX(PI / 2);
  const rock = (r, seed, amt) => ctx.jitterGeo(new THREE.IcosahedronGeometry(r, 0), (amt === undefined ? 0.35 : amt) * r, seed);
  // a square timber from a to b (object frame), w thick
  function beam(B, a, b, w, hex, opt) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1));
    if (opt && opt.m) m.premultiply(opt.m);
    put(B, box(w, len, (opt && opt.d) || w), hex, Object.assign({}, opt, { m }));
  }

  // ---------- the lion rampant (decision 9: gold on blue, red claws), a flat shape facing +z, about 1 m tall ----------
  const LION = [[-0.15, 0.48], [-0.33, 0.41], [-0.31, 0.31], [-0.44, 0.31], [-0.47, 0.19], [-0.3, 0.18], [-0.45, 0.06], [-0.41, -0.03], [-0.22, 0.03],
    [-0.13, -0.12], [-0.31, -0.21], [-0.35, -0.34], [-0.2, -0.3], [-0.07, -0.23], [-0.09, -0.48], [0.08, -0.48], [0.1, -0.3], [0.2, -0.18], [0.33, -0.1],
    [0.39, 0.1], [0.47, 0.3], [0.37, 0.33], [0.31, 0.13], [0.23, 0.05], [0.1, 0.22], [0.03, 0.4]];
  const CLAWS = [[-0.47, 0.25], [-0.45, 0.0], [-0.36, -0.36]];
  let lionGeo = null, clawGeo = null;
  function lionShapes() {
    if (lionGeo) return;
    lionGeo = new THREE.ShapeGeometry(new THREE.Shape(LION.map(([x, y]) => new THREE.Vector2(x, y))));
    const tris = [];
    for (const [x, y] of CLAWS) tris.push(new THREE.Shape([new THREE.Vector2(x - 0.05, y - 0.03), new THREE.Vector2(x + 0.04, y - 0.04), new THREE.Vector2(x + 0.0, y + 0.05)]));
    clawGeo = new THREE.ShapeGeometry(tris);
  }
  function lion(B, m, s, opt) {
    lionShapes();
    put(B, lionGeo, COL.gold, Object.assign({ m: new THREE.Matrix4().multiplyMatrices(m, X(0, 0, 0, 0, 0, 0, s, s, 1)), sh: false }, opt));
    put(B, clawGeo, COL.claw, Object.assign({ m: new THREE.Matrix4().multiplyMatrices(m, X(0, 0, 0.004, 0, 0, 0, s, s, 1)), sh: false }, opt));
  }

  // =====================================================================================================
  // THE TREBUCHETS (research 6a: Vemming Hansen's and Warwick's machines; Villard's hopper of earth)
  // Engine frame: +z toward the target, x across, y up, origin on the ground under the axle.
  // The arm's angle phi: 0 hangs straight up (the box down); positive tips the long arm back (-z) and down.
  // Each engine's shots are its SIEGE.times.treb entries: wound down over `wind`, loaded at `load`, let go at `release`.
  // =====================================================================================================
  const T1 = {
    key: 't1', x: -22, z: 44, H: 7.0, L: 9.6, Sh: 2.4, R: 5.5, hw: 1.5, len: 5.5, th: 0.4, out: 3.1,
    box: { hang: 0.55, w: 2.3, h: 2.1, d: 2.0 }, wheel: { r: 2.4, x: 2.7, y: 2.55, z: -3.4, post: 3.5 },
    stoneR: 0.42, lift: 5.5, D: 0.75, apex: 9, turn: PI,
  };
  const T2 = {
    key: 't2', x: 24, z: 46, H: 5.0, L: 6.6, Sh: 1.7, R: 4.0, hw: 1.1, len: 4.0, th: 0.32, out: 2.2,
    box: { hang: 0.42, w: 1.6, h: 1.4, d: 1.4 }, capstan: { z: -8.6, bar: 1.7 },
    stoneR: 0.32, lift: 3.6, D: 0.65, apex: 6, turn: TAU,
  };
  // T3 (newworks.js builds it): its stone leaves the sling 18 m up (DESIGN 7: "about 18 m"), 5 m ahead of the axle
  const T3S = { r: 0.55, up: 18, ahead: 5, leaveAfter: 0.95, apex: 8 };
  const A1 = 45 * PI / 180, A2 = 62 * PI / 180, B_REL = -300 * PI / 180, B_HANG = -PI / 2 - TAU;
  // the treadwheels turn half a turn per winding and the capstan a whole turn: 7 and 5 windings come back to where they
  // started (the wheels have 8-fold, the capstan 4-fold symmetry), so the loop's seam doesn't show

  function prepTreb(E) {
    E.y = ctx.groundY(E.x, E.z);
    if (E.key === 't2') E.y = (ctx.groundY(E.x, E.z) + 0.5 * (ctx.groundY(E.x + Math.sin(E.yaw) * 4, E.z + Math.cos(E.yaw) * 4) + ctx.groundY(E.x - Math.sin(E.yaw) * 4, E.z - Math.cos(E.yaw) * 4))) / 2;
    E.M = new THREE.Matrix4().compose(new THREE.Vector3(E.x, E.y, E.z), new THREE.Quaternion().setFromAxisAngle(UP, E.yaw), new THREE.Vector3(1, 1, 1));
    E.tipY0 = E.key === 't1' ? 1.2 : 0.9;
    E.phiC = Math.acos((E.tipY0 - E.H) / E.L);
    const phiL = Math.acos((E.lift - E.H) / E.L);
    E.uLift = Math.sqrt((E.phiC - phiL) / (E.phiC + A1));
    E.bLift = -Math.asin((E.lift - 0.5) / E.R);
    E.pouch = new THREE.Vector3(); E.tip = new THREE.Vector3(); E.shortEnd = new THREE.Vector3();
    E.armM = new THREE.Matrix4();
  }
  // the arm released from phiC at s = 0: it whips over to -A1 in D seconds, swings on to -A2, and settles
  function releasePhi(E, s) {
    if (s < E.D) { const u = s / E.D; return E.phiC - (E.phiC + A1) * u * u; }
    const s2 = s - E.D;
    if (s2 < 0.15) return -A1 - (A2 - A1) * easeOut(s2 / 0.15);
    const s3 = s2 - 0.15;
    return -A2 * Math.exp(-1.1 * s3) * Math.cos(2.5 * s3);
  }
  function boxSwing(s) { return s < 0 ? 0 : 0.22 * Math.exp(-0.8 * s) * Math.sin(2.4 * s); }
  // an engine's state at cycle time ct: winding blends from wherever the last shot's swing has got to
  function trebState(E, ct, st) {
    st.lean = 0; st.psi = 0; st.mode = 'rest'; st.s = 0; st.phi = 0;
    const sh = E.shots;
    let j = -1;
    for (let i = 0; i < sh.length; i++) { if (ct >= sh[i].wind[0]) j = i; else break; }
    if (j < 0) return st;
    const s = sh[j];
    if (ct >= s.release) { st.s = ct - s.release; st.phi = releasePhi(E, st.s); st.psi = boxSwing(st.s); st.mode = 'release'; return st; }
    if (ct >= s.wind[1]) { st.phi = E.phiC; return st; }
    const k = smooth(win(ct, s.wind[0], s.wind[1]));
    let p0 = 0, ps0 = 0;
    if (j > 0) { const r = ct - sh[j - 1].release; p0 = releasePhi(E, r); ps0 = boxSwing(r); }
    st.phi = lerp(p0, E.phiC, k); st.psi = ps0 * (1 - k);
    return st;
  }
  const dsmooth = (ct, a, b) => { const u = (ct - a) / (b - a); return u <= 0 || u >= 1 ? 0 : 6 * u * (1 - u) / (b - a); };
  const windAngle = (E, ct) => { let a = 0; for (let i = 0; i < E.shots.length; i++) a += smooth(win(ct, E.shots[i].wind[0], E.shots[i].wind[1])); return a * E.turn; };
  const windSpeed = (E, ct) => { let a = 0; for (let i = 0; i < E.shots.length; i++) a += dsmooth(ct, E.shots[i].wind[0], E.shots[i].wind[1]); return a * E.turn; };
  function armLocal(E, st) {
    E.armM.makeTranslation(0, E.H, 0);
    if (st.lean) E.armM.multiply(_m.makeRotationZ(st.lean));
    E.armM.multiply(_m.makeRotationX(-st.phi));
    E.tip.set(0, E.L, 0).applyMatrix4(E.armM);
    E.shortEnd.set(0, -E.Sh, 0).applyMatrix4(E.armM);
  }
  function pouchRest(E, ty, tz, out) {
    const R = E.R, floor = 0.5;
    if (ty - R > floor) { out.y = ty - R; out.z = tz; }
    else { const dy = ty - floor; out.y = floor; out.z = tz + Math.sqrt(Math.max(0, R * R - dy * dy)); }
    return out;
  }
  const _p = { y: 0, z: 0 };
  function pouchLocal(E, st, out) {
    const ty = E.tip.y, tz = E.tip.z;
    out.x = E.tip.x;
    if (st.mode === 'release') {
      const u = st.s / E.D;
      let beta = null;
      if (u < 1) { if (u > E.uLift) { const k = (u - E.uLift) / (1 - E.uLift); beta = E.bLift + (B_REL - E.bLift) * k * k; } }
      else {
        const s = st.s - E.D;
        if (s < 1.3) beta = B_REL + (B_HANG - B_REL) * easeOut(s / 1.3);
        else beta = -PI / 2 + 0.3 * Math.exp(-0.9 * (s - 1.3)) * Math.sin(3 * (s - 1.3));
      }
      if (beta !== null) { out.y = ty + E.R * Math.sin(beta); out.z = tz + E.R * Math.cos(beta); return out; }
    }
    pouchRest(E, ty, tz, _p); out.y = _p.y; out.z = _p.z;
    return out;
  }

  // T1's night mending (SIEGE.times.t1Repair): the outrigger brace on its +x side is taken down and a fresh one, lying on
  // trestles beside the engine since the morning, is raised into its place. Engine-local.
  const BRACE = { foot: [4.6, 0.32, 0], top: [1.5, 4.62, 0], lowFoot: [4.6, 0.17, 0], newFoot: [4.6, 0.71, -1.4], lantern: [1.86, 4.05, 1.99] };
  const BRQ = { inst: new THREE.Quaternion(), flat: new THREE.Quaternion() };
  let BR_LOWER = [256, 260], BR_RAISE = [264, 270];

  function buildTreb(W, K, E, bones) {
    const { H, L: AL, Sh, hw, len, th, out } = E;
    W.M.copy(E.M); W.shadeH = 6; W.lo = 0.62; W.shade = null;
    for (const sx of [-hw, hw]) for (const sz of [-len, 0, len]) put(W, box(th * 1.7, 0.7, th * 1.7), COL.oakDark, { m: X(sx, -0.18, sz) });
    for (const sx of [-hw, hw]) put(W, box(th, th, 2 * len + th), COL.oak, { m: X(sx, th / 2, 0) });
    put(W, box(2 * hw + th * 2, th * 0.9, th * 0.9), COL.oak, { m: X(0, th * 0.45, -len) });
    put(W, box(2 * hw + th * 2, th * 0.9, th * 0.9), COL.oak, { m: X(0, th * 0.45, len) });
    put(W, box(2 * (hw + out) + th, th * 0.9, th * 0.9), COL.oak, { m: X(0, th * 0.45, 0) });
    for (const sx of [-1, 1]) {
      const x = sx * hw;
      beam(W, [x, th, -len * 0.92], [x, H, 0], th, COL.oak);
      beam(W, [x, th, len * 0.92], [x, H, 0], th, COL.oak);
      beam(W, [x, th, 0], [x, H - 0.2, 0], th * 0.9, COL.oakLight);
      if (!(E === T1 && sx > 0)) beam(W, [sx * (hw + out), th * 0.8, 0], [x, H * 0.66, 0], th * 0.8, COL.oak);   // (T1's +x brace is a bone)
      const yt = H * 0.42, zt = len * 0.92 * (1 - (yt - th) / (H - th));
      put(W, box(th * 0.7, th * 0.7, 2 * zt + th), COL.oakLight, { m: X(x, yt, 0) });
      put(W, box(th * 1.6, th * 1.0, th * 2.0), COL.oakDark, { m: X(x, H, 0) });
      put(W, box(th * 1.4, th * 0.12, th * 2.1), COL.iron, { m: X(x, H + th * 0.55, 0) });
    }
    put(W, cylX(0.17, 2 * hw + th * 2.2, 8), COL.iron, { m: X(0, H, 0) });
    const tipZ = -E.L * Math.sin(E.phiC), tz0 = tipZ + 0.3, tz1 = 0.8, tl = tz1 - tz0;
    for (const sx of [-1, 1]) put(W, box(0.06, 0.5, tl), COL.oakLight, { m: X(sx * 0.22, 0.32, (tz0 + tz1) / 2, 0, 0, sx * 0.55) });
    for (let z = tz0 + 0.5; z < tz1; z += 2.2) put(W, box(0.9, 0.12, 0.2), COL.oakDark, { m: X(0, 0.06, z) });
    for (const sx of [-1, 1]) put(W, box(0.22, 1.25, 0.22), COL.oak, { m: X(sx * 0.55, 0.62, tipZ - 0.25) });
    put(W, box(1.35, 0.16, 0.2), COL.oakDark, { m: X(0, E.tipY0 - 0.3, tipZ - 0.25) });
    put(W, box(0.08, 0.3, 0.08), COL.iron, { m: X(0, E.tipY0 - 0.1, tipZ - 0.38) });
    const wPos = [];
    if (E.wheel) {
      const Wh = E.wheel;
      for (const sx of [-1, 1]) {
        const x = sx * Wh.post;
        beam(W, [x, 0, Wh.z - 1.1], [x, Wh.y + 0.15, Wh.z], th * 0.8, COL.oak);
        beam(W, [x, 0, Wh.z + 1.1], [x, Wh.y + 0.15, Wh.z], th * 0.8, COL.oak);
        put(W, box(th, th * 0.8, 2.8), COL.oakDark, { m: X(x, th * 0.4, Wh.z) });
        beam(W, [x, th * 0.6, Wh.z], [sx * hw, th * 0.6, Wh.z], th * 0.7, COL.oakDark);
      }
      put(W, cylX(0.16, 2 * Wh.post + 0.4, 8), COL.oakDark, { m: X(0, Wh.y, Wh.z) });
      put(W, cylX(0.38, 1.0, 8), COL.rope, { m: X(0, Wh.y, Wh.z) });
      wPos.push([-Wh.x, Wh.y, Wh.z], [Wh.x, Wh.y, Wh.z]);
    }
    if (E.capstan) {
      const cz = E.capstan.z;
      put(W, box(2.6, 0.26, 0.3), COL.oakDark, { m: X(0, 0.13, cz) });
      put(W, box(0.3, 0.26, 2.6), COL.oakDark, { m: X(0, 0.13, cz) });
      beam(W, [0, 0.2, cz + 1.2], [0, 0.2, -len], th * 0.8, COL.oak);
      put(W, box(0.5, 0.6, 0.4), COL.oakDark, { m: X(0, 0.5, -len - 0.4) });
    }
    put(W, new THREE.TorusGeometry(0.4, 0.12, 4, 8).rotateX(PI / 2), COL.rope, { m: X(hw + 0.9, 0.1, len - 0.8) });
    if (E === T1) {
      // the mending: two trestles for the fresh brace, and a lantern hung on the A-frame (lit in the night)
      for (const x of [6.3, 8.9]) {
        const z = BRACE.newFoot[2];
        put(W, box(0.16, 0.12, 1.0), COL.oakDark, { m: X(x, 0.49, z) });
        for (const sz of [-0.38, 0.38]) for (const sx of [-1, 1]) put(W, box(0.08, 0.55, 0.08), COL.oak, { m: X(x + sx * 0.12, 0.25, z + sz, 0, 0, sx * 0.2) });
      }
      const [lx, ly, lz] = BRACE.lantern;
      put(W, box(0.42, 0.06, 0.06), COL.oakDark, { m: X(lx - 0.18, ly + 0.36, lz) });
      put(W, box(0.03, 0.2, 0.03), COL.iron, { m: X(lx, ly + 0.24, lz) });
      put(W, box(0.2, 0.26, 0.2), COL.glass, { m: X(lx, ly, lz), sh: false });
      put(W, new THREE.ConeGeometry(0.16, 0.12, 4).rotateY(PI / 4), COL.iron, { m: X(lx, ly + 0.18, lz) });
    }

    // ----- moving parts (skinned) -----
    K.shade = () => 1;
    K.b = bones.arm;
    K.M.identity();
    put(K, box(0.5, Sh + 0.4, 0.5), COL.oak, { m: X(0, -(Sh + 0.4) / 2 + 0.25, 0), t: 0.95 });
    put(K, new THREE.CylinderGeometry(0.17 * th / 0.4, 0.33 * th / 0.4, AL, 4).rotateY(PI / 4), COL.oak, { m: X(0, AL / 2, 0) });
    for (const [y, w] of [[-Sh * 0.55, 0.58], [0.5, 0.56], [AL * 0.18, 0.5], [AL * 0.36, 0.44], [AL * 0.6, 0.38]]) put(K, box(w * th / 0.4, 0.1, w * th / 0.4), COL.iron, { m: X(0, y, 0) });
    put(K, cylX(0.3 * th / 0.4, 0.66, 8), COL.iron, { m: X(0, 0, 0) });
    put(K, cylX(0.11, 1.3 * th / 0.4, 6), COL.iron, { m: X(0, -Sh, 0) });
    put(K, box(0.07, 0.45, 0.07), COL.iron, { m: X(0, AL + 0.15, 0.08, 0.35, 0, 0) });
    K.b = bones.box;
    const Bx = E.box, top = -Bx.hang;
    for (const sx of [-1, 1]) put(K, box(0.12, Bx.hang + 0.3, 0.16), COL.iron, { m: X(sx * 0.55 * th / 0.4, -Bx.hang / 2 + 0.05, 0) });
    put(K, box(Bx.w + 0.3, 0.26, 0.34), COL.oakDark, { m: X(0, top, 0) });
    put(K, box(Bx.w, Bx.h, Bx.d, 1, 5, 1), COL.oak, { m: X(0, top - 0.08 - Bx.h / 2, 0), col: (cx, cy) => (Math.floor((cy - top) / (Bx.h / 5) + 100) % 2 ? COL.oak : COL.oakLight) });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(K, box(0.09, Bx.h + 0.04, 0.09), COL.iron, { m: X(sx * Bx.w / 2, top - 0.08 - Bx.h / 2, sz * Bx.d / 2) });
    put(K, box(Bx.w - 0.14, 0.06, Bx.d - 0.14), COL.earth, { m: X(0, top - 0.24, 0) });
    for (let i = 0; i < 3; i++) put(K, rock(0.22 * th / 0.4, 11 + i), COL.stone, { m: X((i - 1) * 0.6 * th / 0.4, top - 0.18, (i % 2 ? 0.3 : -0.25) * th / 0.4) });
    if (E.wheel) {
      const r = E.wheel.r;
      for (const wb of [bones.wheelL, bones.wheelR]) {
        K.b = wb;
        for (const sx of [-0.52, 0.52]) {
          put(K, new THREE.TorusGeometry(r, 0.11, 4, 12).rotateY(PI / 2), COL.oak, { m: X(sx, 0, 0) });
          for (let k = 0; k < 4; k++) put(K, box(0.1, 2 * r, 0.12), COL.oakDark, { m: X(sx, 0, 0, k * PI / 4, 0, 0) });
        }
        for (let k = 0; k < 16; k++) { const a = k * TAU / 16; put(K, box(1.12, 0.07, 0.5), k % 2 ? COL.oakLight : COL.oak, { m: X(0, (r - 0.1) * Math.cos(a), (r - 0.1) * Math.sin(a), a, 0, 0) }); }
        put(K, cylX(0.24, 1.3, 8), COL.oakDark, { m: X(0, 0, 0) });
      }
    }
    if (E.capstan) {
      K.b = bones.capstan;
      put(K, new THREE.CylinderGeometry(0.3, 0.36, 1.1, 8), COL.oak, { m: X(0, 0.55, 0) });
      put(K, new THREE.CylinderGeometry(0.33, 0.33, 0.35, 8), COL.rope, { m: X(0, 0.45, 0) });
      put(K, new THREE.CylinderGeometry(0.42, 0.42, 0.16, 8), COL.oakDark, { m: X(0, 1.12, 0) });
      put(K, box(2 * E.capstan.bar, 0.12, 0.12), COL.oakLight, { m: X(0, 1.0, 0) });
      put(K, box(0.12, 0.12, 2 * E.capstan.bar), COL.oakLight, { m: X(0, 1.0, 0) });
    }
    if (E === T1) {
      // the two braces, each from its foot (origin) up its own +y
      const bl = Math.hypot(BRACE.top[0] - BRACE.foot[0], BRACE.top[1] - BRACE.foot[1]);
      K.b = bones.braceOld; put(K, box(th * 0.8, bl, th * 0.8), COL.oak, { m: X(0, bl / 2, 0) });
      K.b = bones.braceNew; put(K, box(th * 0.8, bl, th * 0.8), COL.oakNew, { m: X(0, bl / 2, 0) });
      for (const y of [0.4, bl - 0.4]) put(K, box(th * 0.86, 0.06, th * 0.86), COL.iron, { m: X(0, y, 0) });
    }
    K.b = bones.sling;
    for (const sx of [-1, 1]) put(K, box(0.06, 0.06, 0.86), COL.rope, { m: X(sx * 0.05, 0, 0.43) });
    put(K, box(0.42, 0.16, 0.13), COL.rope, { m: X(0, 0, 0.93) });
    K.b = bones.rope;
    put(K, box(0.08, 0.08, 1), COL.rope, { m: X(0, 0, 0.5) });
    K.shade = null;
    return wPos;
  }
  const ST1 = { phi: 0, psi: 0, lean: 0, mode: 'rest', s: 0 }, ST2 = Object.assign({}, ST1), SCR = Object.assign({}, ST1);
  const pl = { x: 0, y: 0, z: 0 };
  function placeTreb(E, st, bones) {
    armLocal(E, st);
    setBone(bones.arm, _m2.multiplyMatrices(E.M, E.armM));
    _m.makeTranslation(E.shortEnd.x, E.shortEnd.y, E.shortEnd.z);
    _m.multiply(_m2.makeRotationX(st.psi));
    setBone(bones.box, _m2.multiplyMatrices(E.M, _m));
    pouchLocal(E, st, pl);
    E.pouch.set(pl.x, pl.y, pl.z).applyMatrix4(E.M);
    ropeBone(bones.sling, _v2.copy(E.tip).applyMatrix4(E.M), E.pouch, 1);
  }
  // T1's braces at cycle time ct
  function placeBraces(ct) {
    const lowK = ct < RESET ? smooth(win(ct, BR_LOWER[0], BR_LOWER[1])) : 0;
    const upK = ct < RESET ? smooth(win(ct, BR_RAISE[0], BR_RAISE[1])) : 0;
    const F = BRACE.foot, LF = BRACE.lowFoot, NF = BRACE.newFoot;
    // the old one: lifted a little off its seat, then laid down outward on the grass
    _q.slerpQuaternions(BRQ.inst, BRQ.flat, lowK);
    _v.set(lerp(F[0], LF[0], lowK), lerp(F[1], LF[1], lowK) + 0.5 * Math.sin(PI * lowK), lerp(F[2], LF[2], lowK));
    setBone(BN.t1.braceOld, _m2.multiplyMatrices(T1.M, _m.compose(_v, _q, _s.set(1, 1, 1))));
    // the new one: off the trestles and up into the frame
    _q.slerpQuaternions(BRQ.flat, BRQ.inst, upK);
    _v.set(lerp(NF[0], F[0], upK), lerp(NF[1], F[1], upK) + 0.6 * Math.sin(PI * upK), lerp(NF[2], F[2], upK));
    setBone(BN.t1.braceNew, _m2.multiplyMatrices(T1.M, _m.compose(_v, _q, _s.set(1, 1, 1))));
  }
  function ropeBone(i, a, b, k) {
    const d = _v3.subVectors(b, a), len = d.length();
    if (len < 1e-4 || k <= 0.001) { setBone(i, ZERO); return; }
    _q.setFromUnitVectors(ZAX, d.multiplyScalar(1 / len));
    _m.compose(a, _q, _s.set(k, k, len));
    setBone(i, _m);
  }

  // =====================================================================================================
  // THE RAM (picture 10; Vegetius IV.14: "woven of timber and planks", covered with hides, the head "clad in iron")
  // Body frame: +z forward along its path, origin on the ground at the shed's centre. A roof half's frame (its bone)
  // has its origin on the ridge; a hide's frame has +x out of the roof, +y up the slope (to the ridge), +z along it.
  // =====================================================================================================
  const RAM_W = 0.5, RAM_PIV = 2.8, RAM_D = 1.7, RAM_RIDGE = 3.0;
  const ROOF_SL = Math.hypot(1.45, 2.15), ROOF_A = Math.atan2(1.45, 2.15);
  // a point on roof half `side` k of the way down from the ridge, n off the slope line, at z along the ridge
  const roofPt = (side, k, n, z) => [side * 1.45 * k + side * 2.15 / ROOF_SL * n, -2.15 * k + 1.45 / ROOF_SL * n, z];
  const OLD_HIDES = [[0.3, -1.5, 1.6], [0.62, 0.5, 1.9], [0.25, 1.7, 1.3], [0.8, -0.9, 1.2]];
  const TORN = { side: 1, i: 2 };          // the hide the raiders tear off: on the west side when parked, at its north end
  const SITE = { side: 1, k: 0.33, z: 1.65 };   // the bared planks where the bundle is set and the flames burn
  const NEW_HIDES = [{ side: 1, z: 1.22 }, { side: -1, z: 1.22 }, { side: 1, z: -1.22 }, { side: -1, z: -1.22 }];
  const NEW_H = 2.3, NEW_D = 2.35;
  // the flames on the roof (SITE frame: x out of the roof, y up the slope, z along the ridge), their size, and how much
  // of the fire must have grown before each one starts
  const FLAME_OFF = [[0.06, 0, 0], [0.05, 0.36, 0.3], [0.05, -0.3, -0.26], [0.05, 0.62, -0.3], [0.05, 0.12, 0.52], [0.05, -0.4, 0.36], [0.05, 0.84, 0.1]];
  const FLAME_S = [0.25, 0.21, 0.17, 0.2, 0.16, 0.14, 0.17];
  const RAMF = FLAME_OFF.length;
  const HOFF = { torn: null, site: null, news: [] };   // the hides' and the site's frames in their roof half's frame
  let SITE_BODY = [0, 0, 0];
  function scorchW(x, y, z) { const d = Math.hypot(x - SITE_BODY[0], y - SITE_BODY[1], z - SITE_BODY[2]); return clamp01(1.25 - d / 2.4); }

  function buildRam(K, bones) {
    K.M.identity(); K.shade = (x, y) => 0.68 + 0.32 * clamp01(y / 3);
    { const p = roofPt(SITE.side, SITE.k, 0.11, SITE.z); SITE_BODY = [p[0], p[1] + RAM_RIDGE, p[2]]; }
    K.b = bones.ramBody;
    K.scorch = (x, y, z) => 0.55 * scorchW(x, y, z);
    for (const sx of [-1, 1]) put(K, box(0.26, 0.26, 4.9), COL.oak, { m: X(sx * 1.3, 0.72, 0) });
    for (const sz of [-1.6, 1.6]) put(K, box(3.15, 0.18, 0.18), COL.oakDark, { m: X(0, 0.5, sz) });
    for (const sz of [-2.35, 2.35]) put(K, box(2.8, 0.2, 0.2), COL.oak, { m: X(0, 0.72, sz) });
    for (const sx of [-1, 1]) for (const sz of [-2.3, 2.3]) put(K, box(0.18, 0.5, 0.18), COL.oakDark, { m: X(sx * 1.3, 1.0, sz) });
    K.scorch = null;
    for (let i = 0; i < 4; i++) {
      K.b = bones.ramWheels[i];
      put(K, cylX(RAM_W, 0.22, 8), COL.oak, { m: X(0, 0, 0), col: (cx, cy) => (Math.abs(cy) < 0.17 ? COL.oakLight : COL.oak) });
      put(K, cylX(RAM_W + 0.02, 0.1, 8, true), COL.iron, { m: X(0, 0, 0) });
      put(K, cylX(0.12, 0.34, 6), COL.iron, { m: X(0, 0, 0) });
    }
    K.b = bones.ramRopes;
    for (const sz of [-1.1, 1.1]) put(K, box(0.07, RAM_D - 0.15, 0.07), COL.rope, { m: X(0, RAM_PIV - RAM_D / 2 + 0.1, sz) });
    K.b = bones.ramLog;
    const ly = RAM_PIV - RAM_D;
    put(K, cylZ(0.2, 0.2, 4.15, 6), COL.oakLight, { m: X(0, ly, -0.22) });
    put(K, cylZ(0.15, 0.25, 0.5, 6), COL.iron, { m: X(0, ly, 2.05) });
    for (const z of [-1.6, -0.2, 1.1]) put(K, cylZ(0.225, 0.225, 0.1, 6, true), COL.iron, { m: X(0, ly, z) });
    for (const z of [-1.1, 1.1]) put(K, cylZ(0.24, 0.24, 0.12, 6, true), COL.rope, { m: X(0, ly, z) });
    // the roof: two halves of planks under rawhides, with their rafters; the ridge beam on the left half
    for (const side of [-1, 1]) {
      K.b = side < 0 ? bones.ramRoofL : bones.ramRoofR;
      K.scorch = (x, y, z) => Math.max(0.32, scorchW(x, y + RAM_RIDGE, z));
      const ex = side * 1.45, ey = -2.15, a = side * ROOF_A;
      const nx = side * 2.15 / ROOF_SL, ny = 1.45 / ROOF_SL;
      const half = (x, y, z, w, h, d, hex, opt) => put(K, box(w, h, d, 1, opt && opt.bands ? 7 : 1, 1), hex, Object.assign({ m: X(x, y, z, 0, 0, a) }, opt));
      half(ex / 2 + nx * 0.06, ey / 2 + ny * 0.06, 0, 0.1, ROOF_SL + 0.3, 5.0, COL.oak, { bands: true, col: (cx, cy) => (Math.floor(-cy / 0.33 + 100) % 2 ? COL.oak : COL.oakLight) });
      OLD_HIDES.forEach(([k, z, len], i) => {
        const m = X(ex * k + nx * 0.13, ey * k + ny * 0.13, z, 0, 0, a);
        if (side === TORN.side && i === TORN.i) { HOFF.torn = m; HOFF.tornH = 0.75 + 0.2 * k; return; }
        put(K, box(0.04, 0.75 + 0.2 * k, len), k > 0.5 ? COL.hide : COL.hideLight, { m });
      });
      for (const z of [-2.2, 0, 2.2]) beam(K, [-nx * 0.05, -0.1, z], [ex - nx * 0.1, ey - 0.05, z], 0.16, COL.oakDark);
      if (side < 0) put(K, box(0.26, 0.26, 5.0), COL.oakDark, { m: X(0, -0.05, 0) });
    }
    // the hide the raiders tear off (its own bone; built in its own frame)
    K.scorch = null;
    K.b = bones.ramTorn;
    put(K, box(0.04, HOFF.tornH, OLD_HIDES[TORN.i][2]), COL.hideLight);
    // the raiders' bundle of sticks and tow (Barbour: "dry sticks that would burn easily"), in the SITE frame
    { const p = roofPt(SITE.side, SITE.k, 0.11, SITE.z); HOFF.site = X(p[0], p[1], p[2], 0, 0, SITE.side * ROOF_A); }
    K.b = bones.ramBundle;
    K.scorch = () => 1;
    for (const [y, x] of [[-0.07, 0.05], [0.07, 0.05], [0, 0.13], [-0.13, 0.11], [0.13, 0.11]]) put(K, box(0.07, 0.07, 0.78), COL.oakLight, { m: X(x, y, 0, 0, 0, y * 3) });
    for (const z of [-0.22, 0.22]) put(K, box(0.2, 0.34, 0.05), COL.rope, { m: X(0.09, 0, z) });
    put(K, box(0.12, 0.2, 0.26), COL.hay, { m: X(0.18, 0.02, 0.05, 0.3, 0.2, 0) });
    K.scorch = null;
    // the four fresh hides of day two's dawn, each in its own frame (unrolled down from its top edge)
    NEW_HIDES.forEach((h, i) => {
      const p = roofPt(h.side, 0.53, 0.19, h.z);
      HOFF.news.push(X(p[0], p[1], p[2], 0, 0, h.side * ROOF_A));
      K.b = bones.ramNew[i];
      put(K, box(0.05, NEW_H, NEW_D, 1, 3, 1), COL.hideNew, { col: (cx, cy) => (cy > NEW_H / 6 || cy < -NEW_H / 6 ? COL.hideNew : COL.hideNew2), t: 1 - 0.04 * i });
      for (const z of [-NEW_D / 2 + 0.12, NEW_D / 2 - 0.12]) for (const y of [-0.8, 0, 0.8]) put(K, box(0.03, 0.06, 0.06), COL.iron, { m: X(h.side * 0.03, y, z) });
    });
    K.shade = null;
  }
  // the ram along its routes (pure functions of the cycle time): metres along each route
  let L1 = 0, LB = 0, L2 = 0;
  function rampS(t, T, ta, td, Lr) {
    const vmax = Lr / (T - ta / 2 - td / 2);
    if (t <= 0) return 0;
    if (t <= ta) return vmax * (t / 2 - ta / (2 * PI) * Math.sin(PI * t / ta));
    const sA = vmax * ta / 2;
    if (t <= T - td) return sA + vmax * (t - ta);
    const tt = Math.min(t, T) - (T - td);
    return sA + vmax * (T - td - ta) + vmax * (tt / 2 + td / (2 * PI) * Math.sin(PI * tt / td));
  }
  function s1(ct) { const R = TM.ramDay1, T = R.arrive - R.leave; return ct >= R.leave && ct < RESET ? rampS(Math.min(ct - R.leave, T), T, 2.5, 3.0, L1) : 0; }
  function sB(ct) { const a = TM.ramDay1.dragBack[0], b = TM.ramDay1.dragBack[1]; return ct >= a && ct < RESET ? rampS(Math.min(ct - a, b - a), b - a, 3.0, 3.5, LB) : 0; }
  function s2(ct) { const R = TM.ramDay2, T = R.atWall - R.leave; return ct >= R.leave && ct < RESET ? rampS(Math.min(ct - R.leave, T), T, 2.5, 3.0, L2) : 0; }
  const odo = (ct) => s1(ct) - sB(ct) + s2(ct);
  // the ground under a wheel: the surface (with the causeway once newworks has built it; planks at 0.12 if it hasn't
  // said so)
  function ramGround(x, z, ct) {
    const C = S.causeway;
    if (ctx.causeway && ctx.causeway.topAt && x > C.x0 && x < C.x1 && z > C.z0 && z < C.z1 + 0.5) { const h = ctx.causeway.topAt(x, z, ct); if (h !== null && h !== undefined) return Math.max(h, ctx.groundY(x, z)); }
    const y = ctx.surfaceY(x, z);
    if (y < -0.3 && ct >= TM.causeway.done && x > C.x0 && x < C.x1 && z > C.z0 && z < C.z1 + 0.5) return 0.12;
    return y;
  }
  const RA = { x: 0, z: 0, yaw: 0 }, RB = { x: 0, z: 0, yaw: 0 }, RC = { x: 0, z: 0, yaw: 0 };
  function ramAt(ct, out) {
    const R1 = TM.ramDay1, R2 = TM.ramDay2;
    let path, s, Lr, back = false, bEnd = false, bStart = false;
    if (ct < R1.leave || ct >= RESET) { path = S.ramPath; s = 0; Lr = L1; out.phase = 'camp'; }
    else if (ct < R1.dragBack[0]) { path = S.ramPath; s = s1(ct); Lr = L1; out.phase = ct < R1.arrive ? 'out' : 'gate'; }
    else if (ct < R1.dragBack[1]) { path = S.paths.ramBack; s = sB(ct); Lr = LB; back = true; bEnd = true; out.phase = 'drag'; }
    else if (ct < R2.leave) { path = S.paths.ramBack; s = LB; Lr = LB; back = true; bEnd = true; out.phase = 'park'; }
    else { path = S.paths.ramDay2; s = s2(ct); Lr = L2; bStart = true; out.phase = ct < R2.atWall ? 'out2' : ct < R2.abandoned ? 'wall' : 'left'; }
    ctx.routeAt(path, s, RA); ctx.routeAt(path, Math.max(0, s - 2), RB); ctx.routeAt(path, Math.min(Lr, s + 2), RC);
    let yaw = Math.atan2(RC.x - RB.x, RC.z - RB.z) + (back ? PI : 0);
    if (bEnd) yaw = angLerp(yaw, S.ramParkYaw, smooth((s - (Lr - 6)) / 6));
    if (bStart) yaw = angLerp(S.ramParkYaw, yaw, smooth(s / 6));
    out.x = RA.x; out.z = RA.z; out.yaw = yaw;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const yF = ramGround(RA.x + fx * 1.6, RA.z + fz * 1.6, ct), yB = ramGround(RA.x - fx * 1.6, RA.z - fz * 1.6, ct);
    out.y = (yF + yB) / 2; out.pitch = Math.atan2(yF - yB, 3.2);
    out.od = odo(ct);
    out.speed = (odo(ct + 0.05) - out.od) / 0.05;
    out.swing = ramSwing(ct);
    let a = 0, b = 0;
    if (ct < RESET) {
      for (let i = 0; i < R1.roofStones.length; i++) a += easeOut(win(ct, R1.roofStones[i], R1.roofStones[i] + 0.25));
      for (let i = 0; i < R2.roofStones.length; i++) b += easeOut(win(ct, R2.roofStones[i], R2.roofStones[i] + 0.25));
    }
    out.sag1 = a; out.sag2 = b;
    out.dent = ct < RESET ? smooth(win(ct, R1.dented, R1.dented + 0.35)) : 0;
    out.fire = fireAmt(ct);
    const RD = TM.raid;
    out.scorch = ct >= RD.lit && ct < RESET ? smooth((ct - RD.lit - 0.8) / (RD.fireOut - RD.lit - 0.8)) : 0;
    return out;
  }
  // the fire on the roof: from a lick of flame at `lit`, growing over fireGrows; the buckets and the beating hides put it
  // out by fireOut, with a dip at each bucket
  function fireAmt(ct) {
    const RD = TM.raid;
    if (ct < RD.lit || ct >= RD.fireOut) return 0;
    const grow = smooth((ct - RD.lit) / (RD.fireGrows[1] - RD.lit));
    const out = 1 - smooth((ct - RD.buckets[0]) / (RD.fireOut - RD.buckets[0]));
    let dip = 0;
    for (const tb of BUCKETS) { const u = ct - tb; if (u > 0 && u < 1.2) dip = Math.max(dip, Math.sin(PI * u / 1.2) * 0.35); }
    return Math.max(0, (0.12 + 0.88 * grow) * out * (1 - dip));
  }
  let BUCKETS = [];
  // the log's swing: pulled back, swung into the gate (or the wall) at each blow, rebounding
  const TH_BACK = -0.72, TH_HIT = 0.36, TH_REB = -0.14, TH_HIT2 = 0.18;
  function swingFor(ct, B, hit) {
    for (let i = 0; i < B.length; i++) {
      const b = B[i], from = i === 0 ? b - 1.6 : B[i - 1] + 0.4, th0 = i === 0 ? 0 : TH_REB;
      if (ct < from) break;
      if (ct < b - 0.55) return lerp(th0, TH_BACK, smooth(win(ct, from, b - 0.55)));
      if (ct < b) return TH_BACK + (hit - TH_BACK) * easeIn(win(ct, b - 0.55, b));
      if (ct < b + 0.4) return lerp(hit, TH_REB, easeOut(win(ct, b, b + 0.4)));
      if (i === B.length - 1) return lerp(TH_REB, 0, smooth(win(ct, b + 0.4, b + 1.4)));
    }
    return 0;
  }
  function ramSwing(ct) {
    const B1 = TM.ramDay1.blows, B2 = TM.ramDay2.blows;
    if (ct >= B1[0] - 1.6 && ct < B1[B1.length - 1] + 1.4) return swingFor(ct, B1, TH_HIT);
    if (ct >= B2[0] - 1.6 && ct < B2[B2.length - 1] + 1.4) return swingFor(ct, B2, TH_HIT2);
    return 0;
  }
  // the shed's jolt at each blow: thrown back a few centimetres and rocked, settling in half a second
  function joltFor(ct, B) { let j = 0; for (let i = 0; i < B.length; i++) { const u = ct - B[i]; if (u >= 0 && u < 0.7) j += Math.sin(Math.min(1, u / 0.05) * PI / 2) * Math.exp(-7 * u) * Math.cos(20 * u); } return j; }
  const ramJolt = (ct) => (ct < 300 ? joltFor(ct, TM.ramDay1.blows) : joltFor(ct, TM.ramDay2.blows));

  const RAM = { x: 0, y: 0, z: 0, yaw: PI, pitch: 0, od: 0, speed: 0, swing: 0, sag1: 0, sag2: 0, dent: 0, fire: 0, scorch: 0, phase: 'camp', M: new THREE.Matrix4() };
  const ROOF_M = [new THREE.Matrix4(), new THREE.Matrix4()];   // [left (-1), right (+1)] roof halves, world
  const SITE_W = new THREE.Matrix4(), SITE_P = new THREE.Vector3();
  const TORN_G = new THREE.Matrix4(), TORN_A = new THREE.Matrix4();
  const TORN_D = { ready: false, m: new THREE.Matrix4(), hand: new THREE.Matrix4() };   // where the guard drops it; in his hands
  function tornToward(A, B, u) { A.decompose(_pa, _qa, _sa); B.decompose(_pb, _qb, _sa); _pa.lerp(_pb, u); _qa.slerp(_qb, u); setBone(BN.ramTorn, _m.compose(_pa, _qa, _s.set(1, 1, 1))); }
  const _pa = new THREE.Vector3(), _pb = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _sa = new THREE.Vector3();
  function placeRam(ct) {
    ramAt(ct, RAM);
    const jolt = ramJolt(ct), yaw = RAM.yaw;
    RAM.M.compose(_v.set(RAM.x - Math.sin(yaw) * 0.09 * jolt, RAM.y, RAM.z - Math.cos(yaw) * 0.09 * jolt), _q.setFromAxisAngle(UP, yaw), _s.set(1, 1, 1));
    RAM.M.multiply(_m.makeRotationX(-RAM.pitch + 0.025 * jolt));
    if (RAM.dent) RAM.M.multiply(_m.makeRotationZ(0.015 * RAM.dent));
    setBone(BN.ramBody, RAM.M);
    const wa = RAM.od / RAM_W;
    const wp = [-1.5, -1.6, 1.5, -1.6, -1.5, 1.6, 1.5, 1.6];
    for (let i = 0; i < 4; i++) {
      _m.makeTranslation(wp[i * 2], RAM_W, wp[i * 2 + 1]).multiply(_m2.makeRotationX(wa));
      setBone(BN.ramWheels[i], _m2.multiplyMatrices(RAM.M, _m));
    }
    const th = RAM.swing, c = Math.cos(th), sn = Math.sin(th);
    _m.set(1, 0, 0, 0, 0, c, 0, RAM_PIV * (1 - c), 0, -sn, 1, RAM_PIV * sn, 0, 0, 0, 1);
    setBone(BN.ramRopes, _m2.multiplyMatrices(RAM.M, _m));
    _m.makeTranslation(0, RAM_D * (1 - c), RAM_D * sn);
    setBone(BN.ramLog, _m2.multiplyMatrices(RAM.M, _m));
    // the roof halves: sagging with each stone, dented at the end of day one (the left half, under most stones, more)
    const drop = 0.07 * RAM.sag1 + 0.045 * RAM.sag2 + 0.3 * RAM.dent;
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const rot = 0.03 * RAM.sag1 + 0.02 * RAM.sag2 + (side < 0 ? 0.12 : 0.06) * RAM.dent, twist = (side < 0 ? 0.03 : -0.015) * RAM.dent;
      _m.makeTranslation(0, RAM_RIDGE - drop - (side < 0 ? 0.05 : 0) * RAM.dent, 0).multiply(_m2.makeRotationZ(side * rot));
      if (twist) _m.multiply(_m2.makeRotationX(twist));
      ROOF_M[k].multiplyMatrices(RAM.M, _m);
      setBone(side < 0 ? BN.ramRoofL : BN.ramRoofR, ROOF_M[k]);
    }
    const RR = ROOF_M[1], RD = TM.raid;
    SITE_W.multiplyMatrices(RR, HOFF.site);
    SITE_P.setFromMatrixPosition(SITE_W);
    // the torn hide: peeled up from its top edge, pulled off the roof and dropped on the grass, where it stays
    {
      const h0 = RD.hideTorn[0], h1 = RD.hideTorn[1], hm = h0 + 1.1, hh = HOFF.tornH / 2;
      // (integration) the Lion guard picks this very hide up to beat the flames (ctx.people.guardHide): lifted into his
      // hands over 0.35 s, out of sight while he holds it (people.js draws it in his hands), then dropped on the grass
      // in front of him, where it stays until the reset
      const GH = ctx.people && ctx.people.guardHide;
      if (ct < h0 || ct >= RESET) setBone(BN.ramTorn, _m.multiplyMatrices(RR, HOFF.torn));
      else if (GH && ct >= GH.up - 0.35) {
        const sy = Math.sin(GH.yaw), cy = Math.cos(GH.yaw);
        if (!TORN_D.ready) {
          TORN_D.ready = true;
          const dx = GH.x + sy * 0.8, dz = GH.z + cy * 0.8;
          TORN_D.m.compose(_v.set(dx, ctx.groundY(dx, dz) + 0.04, dz), _q.setFromEuler(new THREE.Euler(0, GH.yaw + 0.3, PI / 2, 'YXZ')), _s.set(1, 1, 1));
          const hx = GH.x + sy * 0.45, hz = GH.z + cy * 0.45;
          TORN_D.hand.compose(_v.set(hx, ctx.groundY(hx, hz) + 0.85, hz), _q.setFromEuler(new THREE.Euler(0, GH.yaw + PI / 2, 0)), _s.set(1, 1, 1));
        }
        if (ct < GH.up) tornToward(TORN_G, TORN_D.hand, smooth((ct - (GH.up - 0.35)) / 0.35));
        else if (ct < GH.down) setBone(BN.ramTorn, ZERO);
        else if (ct < GH.down + 0.4) tornToward(TORN_D.hand, TORN_D.m, smooth((ct - GH.down) / 0.4));
        else setBone(BN.ramTorn, TORN_D.m);
      }
      else if (ct >= h1) setBone(BN.ramTorn, TORN_G);
      else {
        const phi = 1.15 * smooth((ct - h0) / 1.1);
        TORN_A.multiplyMatrices(RR, HOFF.torn).multiply(_m.makeTranslation(0, hh, 0)).multiply(_m2.makeRotationZ(phi)).multiply(_m3.makeTranslation(0, -hh, 0));
        if (ct < hm) setBone(BN.ramTorn, TORN_A);
        else {
          const u = smooth((ct - hm) / (h1 - hm));
          TORN_A.decompose(_pa, _qa, _sa); TORN_G.decompose(_pb, _qb, _sa);
          _pa.lerp(_pb, u); _pa.y += 0.5 * Math.sin(PI * u);
          _qa.slerp(_qb, u);
          setBone(BN.ramTorn, _m.compose(_pa, _qa, _s.set(1, 1, 1)));
        }
      }
    }
    // the bundle: set on the bared planks at bundleSet, burnt down to a charred knot, cleared off at dawn
    {
      const bs = RD.bundleSet, gone = TM.ramMended.start;
      if (ct < bs || ct >= gone + 1.5) setBone(BN.ramBundle, ZERO);
      else {
        const k = (1 - 0.4 * smooth((ct - RD.lit) / (RD.fireOut - RD.lit))) * (1 - smooth((ct - gone) / 1.5));
        setBone(BN.ramBundle, _m.multiplyMatrices(SITE_W, _m2.makeScale(k, k, k)));
      }
    }
    // the fresh hides: each unrolled down from the ridge and pressed flat as its nails go in
    for (let i = 0; i < 4; i++) {
      const t0 = TM.ramMended.hides[i];
      if (ct < t0 - 1.6 || ct >= RESET) { setBone(BN.ramNew[i], ZERO); continue; }
      const sc = 0.05 + 0.95 * smooth((ct - (t0 - 1.6)) / 1.4), lift = 0.1 * (1 - smooth((ct - (t0 - 0.3)) / 0.4)), side = NEW_HIDES[i].side;
      _m.multiplyMatrices(ROOF_M[side < 0 ? 0 : 1], HOFF.news[i]);
      _m.multiply(_m2.makeTranslation(side * lift, NEW_H / 2, 0)).multiply(_m3.makeScale(1, sc, 1)).multiply(_m2.makeTranslation(0, -NEW_H / 2, 0));
      setBone(BN.ramNew[i], _m);
    }
  }

  // =====================================================================================================
  // THE GUNS (research 16; decisions 10, 12)
  // =====================================================================================================
  const TILT = 0.05;
  const lionGuns = [], bullGuns = [];
  function bedTilt() { return new THREE.Matrix4().makeTranslation(0, 0.16, -1.2).multiply(new THREE.Matrix4().makeRotationX(-TILT)).multiply(new THREE.Matrix4().makeTranslation(0, -0.16, 1.2)); }
  function buildLionGun(W, K, G, i, bones) {
    const g = { i, x: G.x, y: G.y, z: G.z, yaw: G.face, big: G.big, shots: [], fwd: [Math.sin(G.face), Math.cos(G.face)] };
    g.M = new THREE.Matrix4().compose(new THREE.Vector3(G.x, G.y, G.z), new THREE.Quaternion().setFromAxisAngle(UP, G.face), new THREE.Vector3(1, 1, 1));
    W.M.copy(g.M); W.shadeH = 1.6; W.lo = 0.6; W.shade = null;
    const tilt = bedTilt();
    const T = (x, y, z, rx, ry, rz) => new THREE.Matrix4().multiplyMatrices(tilt, X(x, y, z, rx, ry, rz));
    if (G.big) {
      for (const z of [-1.2, 0.9]) put(W, box(1.4, 0.16, 0.32), COL.oakDark, { m: X(0, 0.08, z) });
      put(W, box(1.05, 0.2, 3.3), COL.oak, { m: T(0, 0.26, -0.35) });
      for (const sx of [-1, 1]) put(W, box(0.2, 0.42, 3.3), COL.oak, { m: T(sx * 0.52, 0.47, -0.35), col: (cx, cy) => (cy > 0.55 ? COL.oakLight : COL.oak) });
      put(W, box(1.6, 0.6, 0.4), COL.oakDark, { m: X(0, 0.4, -2.2) });
      for (const sx of [-0.55, 0, 0.55]) put(W, box(0.15, 1.0, 0.15), COL.oak, { m: X(sx, 0.32, -2.55, -0.25, 0, 0) });
      for (const sx of [-1, 1]) for (const z of [-1.3, 0.6]) put(W, box(0.13, 0.75, 0.13), COL.oak, { m: X(sx * 0.78, 0.3, z, 0, 0, sx * 0.12) });
      put(W, box(0.9, 0.16, 0.6), COL.oakLight, { m: X(0, 0.22, 1.15, 0.22, 0, 0) });
      for (const sx of [-1, 1]) {
        put(W, box(0.16, 2.2, 0.16), COL.oak, { m: X(sx * 1.2, 1.1, 2.55) });
        beam(W, [sx * 1.2, 1.3, 2.5], [sx * 1.2, 0, 1.6], 0.12, COL.oakDark);
      }
      put(W, box(2.65, 0.18, 0.22), COL.oakDark, { m: X(0, 2.12, 2.55) });
      ballPile(W, -1.35, -1.7, 0.27, 5, 31 + i);
      bucket(W, 1.15, -1.3);
    } else {
      for (const z of [-0.6, 0.55]) put(W, box(0.8, 0.32, 0.26), COL.oakDark, { m: X(0, 0.16, z) });
      put(W, box(0.44, 0.22, 1.9), COL.oak, { m: X(0, 0.43, 0) });
      for (const sx of [-1, 1]) put(W, box(0.08, 0.12, 1.9), COL.oakLight, { m: X(sx * 0.18, 0.6, 0) });
      for (const sx of [-0.3, 0.3]) put(W, box(0.1, 0.7, 0.1), COL.oak, { m: X(sx, 0.25, -1.05, -0.2, 0, 0) });
      for (const sx of [-1, 1]) put(W, box(0.13, 1.7, 0.13), COL.oak, { m: X(sx * 0.85, 0.85, 1.55) });
      put(W, box(1.9, 0.15, 0.18), COL.oakDark, { m: X(0, 1.65, 1.55) });
      for (const sx of [-1, 1]) beam(W, [sx * 0.85, 1.0, 1.5], [sx * 0.85, 0, 0.9], 0.1, COL.oakDark);
      ballPile(W, -0.8, -1.3, 0.15, 4, 41 + i);
      bucket(W, 0.8, -1.2);
    }
    K.M.identity(); K.shade = (x, y) => 0.78 + 0.22 * clamp01((y + 0.3) / 0.6); K.b = bones.lionBarrel[i];
    if (G.big) {
      put(K, cylZ(0.25, 0.25, 0.95, 8), COL.iron, { m: X(0, 0, -0.5) });
      put(K, cylZ(0.27, 0.27, 0.12, 8), COL.ironLight, { m: X(0, 0, -0.99) });
      put(K, cylZ(0.34, 0.34, 1.8, 8), COL.iron, { m: X(0, 0, 0.9) });
      for (const z of [0.1, 0.7, 1.3, 1.62]) put(K, cylZ(0.375, 0.375, 0.1, 8, true), COL.ironLight, { m: X(0, 0, z) });
      for (const z of [-0.5]) put(K, cylZ(0.28, 0.28, 0.09, 8, true), COL.ironLight, { m: X(0, 0, z) });
      put(K, new THREE.CircleGeometry(0.24, 8), COL.bore, { m: X(0, 0, 1.805), sh: false });
      put(K, box(0.08, 0.06, 0.08), COL.ironLight, { m: X(0, 0.26, -0.62) });
      g.muzzleZ = 1.8; g.axisY = 0.70;
    } else {
      put(K, cylZ(0.13, 0.13, 0.45, 8), COL.bronze, { m: X(0, 0, -0.42) });
      put(K, cylZ(0.14, 0.155, 1.0, 8), COL.bronze, { m: X(0, 0, 0.25) });
      put(K, cylZ(0.18, 0.18, 0.12, 8), COL.bronze, { m: X(0, 0, 0.72), t: 1.08 });
      put(K, new THREE.CircleGeometry(0.09, 8), COL.bore, { m: X(0, 0, 0.785), sh: false });
      g.muzzleZ = 0.78; g.axisY = 0.72;
    }
    K.b = bones.lionShutter[i]; K.shade = () => 1;
    const sw = G.big ? 2.2 : 1.6, shh = G.big ? 1.85 : 1.35;
    put(K, box(sw, shh, 0.1, 6, 1, 1), COL.oak, { m: X(0, -shh / 2 - 0.02, 0), col: (cx) => (Math.floor(cx / (sw / 6) + 100) % 2 ? COL.oak : COL.oakLight) });
    for (const y of [-0.3, -shh + 0.3]) put(K, box(sw - 0.1, 0.12, 0.07), COL.oakDark, { m: X(0, y, -0.08) });
    K.shade = null;
    g.hinge = G.big ? [0, 2.0, 2.66] : [0, 1.55, 1.66];
    g.barrelBase = new THREE.Matrix4().multiplyMatrices(g.M, G.big ? tilt : new THREE.Matrix4()).multiply(new THREE.Matrix4().makeTranslation(0, g.axisY, 0));
    g.muzzle = new THREE.Vector3(0, 0, g.muzzleZ).applyMatrix4(g.barrelBase);
    lionGuns.push(g);
  }
  function buildBullGun(W, K, G, i, bones) {
    const g = { i, x: G.x, y: G.y, z: G.z, yaw: G.face, big: false, shots: [], list: [], where: G.where };
    g.M = new THREE.Matrix4().compose(new THREE.Vector3(G.x, G.y, G.z), new THREE.Quaternion().setFromAxisAngle(UP, G.face), new THREE.Vector3(1, 1, 1));
    W.M.copy(g.M); W.shadeH = 1.2; W.lo = 0.65; W.shade = null;
    for (const z of [-0.4, 0.35]) {
      put(W, box(0.62, 0.1, 0.18), COL.oakDark, { m: X(0, 0.66, z) });
      for (const sx of [-1, 1]) put(W, box(0.09, 0.66, 0.09), COL.oak, { m: X(sx * 0.24, 0.33, z, 0, 0, sx * 0.12) });
    }
    put(W, box(0.36, 0.16, 1.25), COL.oak, { m: X(0, 0.79, 0) });
    put(W, cylX(0.06, 0.4, 6), COL.iron, { m: X(0, 0.89, 0.1) });   // the swivel pin
    ballPile(W, -0.65, -0.6, 0.13, 3, 51 + i);
    K.M.identity(); K.shade = (x, y) => 0.8 + 0.2 * clamp01((y + 0.15) / 0.3); K.b = bones.bullBarrel[i];
    const hex = i % 2 ? COL.iron : COL.bronze;
    put(K, cylZ(0.1, 0.1, 0.38, 8), hex, { m: X(0, 0, -0.38) });
    put(K, cylZ(0.12, 0.13, 0.85, 8), hex, { m: X(0, 0, 0.22) });
    put(K, cylZ(0.145, 0.145, 0.1, 8), hex, { m: X(0, 0, 0.62), t: 1.08 });
    put(K, new THREE.CircleGeometry(0.075, 8), COL.bore, { m: X(0, 0, 0.672), sh: false });
    K.shade = null;
    g.muzzleZ = 0.67;
    g.base = new THREE.Vector3(G.x, G.y + 1.0, G.z);
    g.muzzle = new THREE.Vector3(G.x + Math.sin(G.face) * g.muzzleZ, G.y + 1.0, G.z + Math.cos(G.face) * g.muzzleZ);
    bullGuns.push(g);
  }
  // a Bull gun's yaw at ct: it swivels round to each shot's `face` in the seconds before it
  function bullFace(g, ct) {
    const Ls = g.list;
    if (!Ls.length) return g.yaw;
    let i = 0;
    while (i < Ls.length && Ls[i].t + 1.6 < ct) i++;
    if (i === 0) return angLerp(Ls[Ls.length - 1].face, Ls[0].face, smooth((ct - (Ls[0].t - 5)) / 3));
    if (i === Ls.length) return Ls[Ls.length - 1].face;
    const a = Ls[i - 1], b = Ls[i];
    return angLerp(a.face, b.face, smooth((ct - Math.max(a.t + 1.6, b.t - 5)) / 3));
  }
  function ballPile(W, x, z, r, n, seed) {
    const pts = [[0, 0], [2.05, 0], [1.02, 1.8], [1.02, 0.6], [3.05, 1.0]];
    for (let k = 0; k < n; k++) {
      const top = k === 3;
      put(W, ctx.jitterGeo(new THREE.OctahedronGeometry(r, 0), 0.1 * r, seed + k), COL.stone, { m: X(x + pts[k][0] * r, top ? r * 2.5 : r * 0.92, z + pts[k][1] * r * (top ? 0.4 : 1)), sh: false, t: 0.85 + 0.25 * ((k * 7) % 3) / 2 });
    }
  }
  function bucket(W, x, z) {
    put(W, new THREE.CylinderGeometry(0.22, 0.18, 0.36, 7, 1, true), COL.oakLight, { m: X(x, 0.18, z), sh: false });
    put(W, new THREE.CircleGeometry(0.2, 7).rotateX(-PI / 2), COL.water, { m: X(x, 0.31, z), sh: false });
    put(W, new THREE.CylinderGeometry(0.225, 0.225, 0.05, 7, 1, true), COL.iron, { m: X(x, 0.28, z), sh: false });
  }
  function shutterAt(g, ct) {
    let k = 0;
    for (const t of g.shots) k = Math.max(k, smooth((ct - (t - 3.6)) / 0.8) * (1 - smooth((ct - (t + 2.4)) / 0.9)));
    return k;
  }
  function recoilAt(g, ct, R) {
    for (const t of g.shots) {
      const age = ct - t;
      if (age >= 0 && age < 1.6) return R * Math.min(1, age / 0.05) * (1 - easeOut((age - 0.05) / 1.55));
    }
    return 0;
  }

  // =====================================================================================================
  // THE PAVISES (research 4c): tall round-topped standing shields, propped from behind, painted with the Lion
  // =====================================================================================================
  const PAV_TILT = -0.14;
  const pavises = [];
  let pavShape = null;
  function buildPavise(W, P) {
    if (!pavShape) {
      const s = new THREE.Shape();
      s.moveTo(-0.45, 0); s.lineTo(0.45, 0); s.lineTo(0.45, 1.35);
      for (let k = 1; k <= 5; k++) { const a = k / 6 * PI; s.lineTo(0.45 * Math.cos(a), 1.35 + 0.42 * Math.sin(a)); }
      s.lineTo(-0.45, 1.35); s.lineTo(-0.45, 0);
      pavShape = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -0.04);
    }
    const M = frame(W, P.x, P.y - 0.04, P.z, P.face).clone();
    W.shadeH = 1.8; W.lo = 0.7; W.shade = null;
    const tilt = X(0, 0.05, 0, PAV_TILT, 0, 0);
    put(W, pavShape, COL.blue, { m: tilt, col: (cx, cy, cz) => (Math.abs(cz) > 0.035 ? COL.blue : COL.oak) });
    put(W, box(0.06, 1.3, 0.02), COL.gold, { m: new THREE.Matrix4().multiplyMatrices(tilt, X(-0.42, 0.7, 0.045)) });
    put(W, box(0.06, 1.3, 0.02), COL.gold, { m: new THREE.Matrix4().multiplyMatrices(tilt, X(0.42, 0.7, 0.045)) });
    lion(W, new THREE.Matrix4().multiplyMatrices(tilt, X(0, 0.92, 0.043)), 0.78);
    beam(W, [0, 1.0 * Math.cos(PAV_TILT) + 0.05, 1.0 * Math.sin(PAV_TILT) - 0.06], [0, 0, -0.95], 0.07, COL.oakDark);
    put(W, box(0.36, 0.06, 0.06), COL.oakDark, { m: new THREE.Matrix4().multiplyMatrices(tilt, X(0, 1.1, -0.08)) });
    pavises.push({ x: P.x, y: P.y, z: P.z, face: P.face, M, tilt });
  }
  function paviseFront(p, u, v, out, nOut) {
    _m.multiplyMatrices(p.M, p.tilt);
    out.set(u, v, 0.045).applyMatrix4(_m);
    if (nOut) nOut.set(0, 0, 1).transformDirection(_m);
    return out;
  }

  // =====================================================================================================
  // THE CAMP (research 4f: "tents and pavilions"; banners and pennons; wagons; the rest ours)
  // =====================================================================================================
  const tents = [], footprints = [], flames = [], fires = [], nightFires = [];
  const segCol = (n, a, b, off) => (cx, cy, cz) => (Math.round((Math.atan2(cx, cz) + TAU) / (TAU / n) + (off || 0)) % 2 ? a : b);
  function bellTent(W, K, x, z, yaw, r) {
    const y = ctx.groundY(x, z) - 0.08;
    frame(W, x, y, z, yaw); W.shadeH = 3.2; W.lo = 0.7; W.shade = null;
    const rot = PI / 8;
    put(W, new THREE.CylinderGeometry(r, r, 1.25, 8, 1, true).rotateY(rot), COL.canvas, { m: X(0, 0.62, 0) });
    put(W, new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.32, 8, 1, true).rotateY(rot), COL.blue, { m: X(0, 1.12, 0), col: segCol(8, COL.blue, COL.gold) });
    put(W, new THREE.CylinderGeometry(0.07, r + 0.28, 2.1, 8, 1, true).rotateY(rot), COL.canvas, { m: X(0, 2.3, 0), t: 1.02 });
    const fz = r * Math.cos(PI / 8);
    put(W, box(0.8, 1.15, 0.04), COL.door, { m: X(0, 0.58, fz + 0.01), sh: false });
    put(W, box(0.42, 1.1, 0.04), COL.canvas, { m: X(0.62, 0.6, fz + 0.12, 0, 0.5, 0) });
    put(W, box(0.07, 1.0, 0.07), COL.oakDark, { m: X(0, 3.75, 0) });
    flag(K, x, y + 4.2, z, 0.1, 1.0, 0.36, 'pennon');
    tents.push({ x, z, r: r + 0.3, top: y + 3.5 });
    footprints.push({ x, z, r: r + 0.35, top: y + 3.6 });
  }
  function ridgeTent(W, K, x, z, yaw) {
    const y = ctx.groundY(x, z) - 0.06;
    frame(W, x, y, z, yaw); W.shadeH = 2.2; W.lo = 0.72; W.shade = null;
    const hw = 1.3, h = 2.0, len = 3.4, a = Math.atan2(hw, h), sl = Math.hypot(hw, h);
    for (const sx of [-1, 1]) put(W, box(0.05, sl, len), COL.canvas, { m: X(sx * hw / 2, h / 2, 0, 0, 0, sx * a) });
    const tri = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, h)]));
    put(W, tri, COL.canvas, { m: X(0, 0, len / 2) });
    put(W, tri, COL.canvas, { m: X(0, 0, -len / 2, 0, PI, 0) });
    const door = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.45, 0), new THREE.Vector2(0.45, 0), new THREE.Vector2(0, 1.3)]));
    put(W, door, COL.door, { m: X(0, 0.02, len / 2 + 0.01), sh: false });
    put(W, box(0.32, 0.08, len + 0.1), COL.blue, { m: X(0, h + 0.01, 0) });
    for (const sz of [-1, 1]) put(W, box(0.07, h + 0.5, 0.07), COL.oakDark, { m: X(0, (h + 0.5) / 2, sz * (len / 2 + 0.06)) });
    const fx = Math.sin(yaw) * (len / 2 + 0.06), fz = Math.cos(yaw) * (len / 2 + 0.06);
    flag(K, x + fx, y + h + 0.5, z + fz, 0.15, 0.8, 0.3, 'pennon');
    footprints.push({ x, z, hx: hw + 0.2, hz: len / 2 + 0.2, yaw, top: y + h + 0.6 });
  }
  function pavilion(W, K, x, z) {
    const y = ctx.groundY(x, z) - 0.1, r = 3.4, n = 10, rot = PI / n;
    frame(W, x, y, z, 0.15); W.shadeH = 4; W.lo = 0.72; W.shade = null;
    put(W, new THREE.CylinderGeometry(r, r, 2.3, n, 1, true).rotateY(rot), COL.canvas, { m: X(0, 1.15, 0), col: segCol(n, COL.blue, COL.canvas) });
    put(W, new THREE.CylinderGeometry(r + 0.06, r + 0.06, 0.4, n, 1, true).rotateY(rot), COL.gold, { m: X(0, 2.1, 0), col: segCol(n, COL.gold, COL.blue) });
    put(W, new THREE.CylinderGeometry(0.1, r + 0.35, 3.1, n, 1, true).rotateY(rot), COL.blue, { m: X(0, 3.85, 0), col: segCol(n, COL.blue, COL.gold, 1) });
    const fz = r * Math.cos(PI / n);
    put(W, box(1.2, 1.9, 0.04), COL.door, { m: X(0, 0.95, fz + 0.01), sh: false });
    for (const sx of [-1, 1]) put(W, box(0.55, 1.9, 0.04), COL.blue, { m: X(sx * 0.95, 0.98, fz + 0.18, 0, -sx * 0.55, 0) });
    put(W, box(0.09, 1.5, 0.09), COL.oakDark, { m: X(0, 6.1, 0) });
    put(W, new THREE.OctahedronGeometry(0.14), COL.gold, { m: X(0, 6.9, 0) });
    flag(K, x, y + 6.75, z, 0.05, 1.8, 0.55, 'pennon');
    footprints.push({ x, z, r: r + 0.4, top: y + 5.6 });
  }
  function flag(K, x, y, z, yaw, w, h, kind, big) {
    K.b = 0; K.shade = () => 1;
    frame(K, x, y, z, yaw);
    const n = new THREE.Vector3(0, 0, 1).applyAxisAngle(UP, yaw);
    const nk = big ? 2 : 1;
    const fl = { n: [n.x * nk, n.y * nk, n.z * nk], w: (lx) => clamp01(lx / w) };
    if (kind === 'pennon') {
      const top = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, -h * 0.5), new THREE.Vector2(w, -h * 0.55)]));
      const bot = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, -h * 0.5), new THREE.Vector2(0, -h), new THREE.Vector2(w, -h * 0.55)]));
      put(K, top, COL.gold, { flap: fl, sh: false });
      put(K, bot, COL.blue, { flap: fl, sh: false });
      put(K, top, COL.gold, { m: X(0, 0, 0, 0, PI, 0, -1, 1, 1), flap: fl, sh: false });
      put(K, bot, COL.blue, { m: X(0, 0, 0, 0, PI, 0, -1, 1, 1), flap: fl, sh: false });
    } else {
      const cloth = new THREE.PlaneGeometry(w, h, 5, 1).translate(w / 2, -h / 2, 0);
      put(K, cloth, COL.blue, { flap: fl, sh: false });
      put(K, cloth, COL.blue, { m: X(w, 0, 0, 0, PI, 0), flap: fl, sh: false });
      lion(K, X(w / 2, -h / 2, 0.03), h * 0.82, { flap: fl });
      lion(K, X(w / 2, -h / 2, -0.03, 0, PI, 0), h * 0.82, { flap: fl });
    }
    K.shade = null;
    K.M.identity();
  }
  function wagon(W, x, z, yaw, covered, seed) {
    const y = ctx.groundY(x, z);
    frame(W, x, y, z, yaw); W.shadeH = 2; W.lo = 0.62; W.shade = null;
    put(W, box(1.5, 0.12, 3.0), COL.oak, { m: X(0, 0.9, 0) });
    for (const sx of [-1, 1]) put(W, box(0.08, 0.45, 3.0), COL.oakLight, { m: X(sx * 0.75, 1.18, 0) });
    for (const sz of [-1, 1]) put(W, box(1.5, 0.45, 0.08), COL.oakLight, { m: X(0, 1.18, sz * 1.5) });
    for (const sz of [-1, 1]) {
      put(W, box(1.9, 0.12, 0.12), COL.oakDark, { m: X(0, 0.55, sz * 1.0) });
      for (const sx of [-1, 1]) {
        put(W, cylX(0.55, 0.1, 8, true), COL.oakDark, { m: X(sx * 0.9, 0.55, sz * 1.0) });
        for (const a of [0, PI / 2]) put(W, box(0.06, 1.04, 0.06), COL.oak, { m: X(sx * 0.9, 0.55, sz * 1.0, a + 0.3, 0, 0) });
        put(W, cylX(0.11, 0.2, 6), COL.oakDark, { m: X(sx * 0.9, 0.55, sz * 1.0) });
      }
    }
    for (const sx of [-1, 1]) beam(W, [sx * 0.42, 0.85, 1.5], [sx * 0.5, 0.06, 3.7], 0.09, COL.oak);
    if (covered) {
      put(W, new THREE.CylinderGeometry(0.8, 0.8, 2.8, 6, 1, true, PI / 2, PI).rotateX(PI / 2), COL.canvas, { m: X(0, 1.35, 0) });
      put(W, new THREE.CircleGeometry(0.8, 6, 0, PI), COL.canvas, { m: X(0, 1.35, 1.4), t: 0.92 });
      put(W, new THREE.CircleGeometry(0.8, 6, 0, PI), COL.canvas, { m: X(0, 1.35, -1.4, 0, PI, 0), t: 0.92 });
    } else {
      W.M.multiply(X(0, 0.96, 0));
      barrelAt(W, -0.35, -0.8, true, 0.3); barrelAt(W, 0.35, -0.8, true, 0.9);
      sackAt(W, -0.3, 0.6, seed); sackAt(W, 0.3, 0.75, seed + 1); sackAt(W, 0, 0.5, seed + 2, 0.45);
    }
    footprints.push({ x, z, hx: 1.1, hz: 2.4, yaw, top: y + 2.4 });
  }
  function barrelAt(W, x, z, upright, yaw, lift) {
    put(W, new THREE.CylinderGeometry(0.3, 0.3, 0.8, 6, 3), COL.oak, { m: upright ? X(x, 0.4 + (lift || 0), z, 0, yaw || 0, 0) : X(x, 0.3, z, 0, yaw || 0, PI / 2),
      col: (cx, cy, cz) => (Math.abs(upright ? cy : cx) > 0.2 ? COL.oakDark : COL.oakLight) });
  }
  function sackAt(W, x, z, seed, lift) {
    put(W, ctx.jitterGeo(new THREE.BoxGeometry(0.48, 0.55, 0.38), 0.1, seed), COL.sack, { m: X(x, 0.27 + (lift || 0), z, 0, seed * 0.7, 0) });
  }
  // a cooking fire: a ring of stones, crossed logs, a tripod and a pot. Burns all the time; built up for the night on
  // both evenings (cookNight)
  function fire(W, x, z, k) {
    const y = ctx.groundY(x, z);
    frame(W, x, y, z, 0); W.shadeH = 1.5; W.lo = 0.7; W.shade = null;
    put(W, new THREE.CircleGeometry(0.62, 7).rotateX(-PI / 2), COL.ash, { m: X(0, 0.04, 0), sh: false });
    for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; put(W, ctx.jitterGeo(new THREE.OctahedronGeometry(0.17), 0.08, 60 + j), COL.stone, { m: X(Math.sin(a) * 0.62, 0.08, Math.cos(a) * 0.62) }); }
    for (let j = 0; j < 3; j++) put(W, box(0.12, 0.12, 0.85), COL.oakDark, { m: X(0, 0.12, 0, 0.15, j * PI / 3, 0), t: 0.7 });
    for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + 0.4; beam(W, [Math.sin(a) * 0.8, 0, Math.cos(a) * 0.8], [0, 1.55, 0], 0.07, COL.oak); }
    beam(W, [0, 1.55, 0], [0, 0.98, 0], 0.03, COL.iron);
    put(W, new THREE.CylinderGeometry(0.28, 0.22, 0.38, 7), COL.iron, { m: X(0, 0.78, 0) });
    flames.push({ x, y: y + 0.18, z, s: 1, kind: 'cook', k });
    fires.push([x, z]);
    ctx.addLantern(ctx.v(x, y + 0.45, z));
  }
  // a night campfire: a bigger ring of stones and a pile of logs, lit at dusk on day one (duskPause.campFiresLit) and
  // burning through the night to day two's dawn; at other times cold ash (its glow is ours, so it shows only when lit)
  function campfire(W, x, z, k) {
    const y = ctx.groundY(x, z);
    frame(W, x, y, z, k); W.shadeH = 1.2; W.lo = 0.7; W.shade = null;
    put(W, new THREE.CircleGeometry(0.85, 7).rotateX(-PI / 2), COL.ash, { m: X(0, 0.04, 0), sh: false });
    for (let j = 0; j < 7; j++) { const a = j / 7 * TAU; put(W, ctx.jitterGeo(new THREE.OctahedronGeometry(0.2), 0.08, 70 + j), COL.stone, { m: X(Math.sin(a) * 0.85, 0.1, Math.cos(a) * 0.85) }); }
    for (let j = 0; j < 4; j++) put(W, box(0.15, 0.15, 1.05), j % 2 ? COL.oakDark : COL.oak, { m: X(0, 0.12 + (j >> 1) * 0.13, 0, 0.12, j * PI / 4, 0), t: 0.75 });
    for (const [lx, lz, a] of [[1.5, 0.4, 0.2], [1.5, 0.75, -0.1], [1.55, 0.58, 0.05]]) put(W, box(1.2, 0.16, 0.16), COL.oak, { m: X(lx, 0.08 + (a === 0.05 ? 0.15 : 0), lz, 0, a, 0) });
    flames.push({ x, y: y + 0.16, z, s: 1.35, kind: 'camp', k });
    nightFires.push([x, z]);
    GLOW_SPOTS.push({ x, y: y + 0.6, z, kind: 'camp', k });
  }
  function lanternPost(W, x, z) {
    const y = ctx.groundY(x, z);
    frame(W, x, y, z, 0.6); W.shadeH = 2.2; W.lo = 0.7; W.shade = null;
    put(W, box(0.1, 2.1, 0.1), COL.oakDark, { m: X(0, 1.05, 0) });
    put(W, box(0.55, 0.07, 0.07), COL.oakDark, { m: X(0.24, 2.0, 0) });
    put(W, box(0.2, 0.28, 0.2), COL.glass, { m: X(0.45, 1.75, 0), sh: false });
    put(W, new THREE.ConeGeometry(0.17, 0.14, 4).rotateY(PI / 4), COL.iron, { m: X(0.45, 1.96, 0) });
    _v.set(0.45, 1.75, 0).applyMatrix4(W.M);
    ctx.addLantern(_v.clone());
  }
  function stonePile(W, x, z, n, r, seed) {
    const y = ctx.groundY(x, z);
    frame(W, x, y, z, seed); W.shadeH = 1.2; W.lo = 0.65; W.shade = null;
    const rnd = ctx.mulberry32(seed);
    for (let k = 0; k < n; k++) {
      const ring = k < 6 ? 0 : k < 9 ? 1 : 2, a = k * 2.4 + rnd();
      const d = ring === 0 ? 1.0 * r * 2 : ring === 1 ? 0.55 * r * 2 : 0;
      put(W, rock(r * (0.85 + 0.3 * rnd()), seed + k), rnd() < 0.5 ? COL.stone : COL.stoneLight, { m: X(Math.sin(a) * d, r * (0.8 + ring * 1.4), Math.cos(a) * d, rnd(), rnd(), rnd()) });
    }
  }
  function buildCamp(W, K) {
    pavilion(W, K, -10, 72);
    bellTent(W, K, -20, 63.5, 0.3, 2.3);
    bellTent(W, K, -31, 70, -0.4, 2.2);
    bellTent(W, K, -22, 78.5, 0.2, 2.4);
    bellTent(W, K, 13.5, 79, -0.3, 2.2);
    ridgeTent(W, K, -33, 60.5, 0.35);
    ridgeTent(W, K, -12, 61, -0.15);
    ridgeTent(W, K, 25, 81, 0.25);
    ridgeTent(W, K, 34.5, 83, -0.2);
    {
      const [bx, bz] = S.lionBanner, by = ctx.groundY(bx, bz);
      frame(W, bx, by, bz, 0); W.shadeH = 7; W.lo = 0.75; W.shade = null;
      put(W, new THREE.CylinderGeometry(0.06, 0.08, 7.0, 6), COL.oakDark, { m: X(0, 3.5, 0) });
      put(W, new THREE.OctahedronGeometry(0.13), COL.gold, { m: X(0, 7.1, 0) });
      for (const a of [0, 2.1, 4.2]) beam(W, [0, 0.9, 0], [Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7], 0.06, COL.oak);
      flag(K, bx + 0.06, by + 6.9, bz, 0, 1.6, 1.6, 'banner', true);
      BANNER_TAG.set(bx + 0.8, by + 6.1, bz);
    }
    for (const [x, z, yaw] of [[-5, 69.5, 0.2], [-15.5, 75.5, -0.1]]) {
      const y = ctx.groundY(x, z);
      frame(W, x, y, z, 0); W.shadeH = 4; W.lo = 0.75;
      put(W, new THREE.CylinderGeometry(0.05, 0.06, 4.6, 6), COL.oakDark, { m: X(0, 2.3, 0) });
      flag(K, x + 0.05, y + 4.5, z, yaw, 0.9, 0.9, 'banner');
    }
    wagon(W, -15, 83, 0.45, false, 70);
    wagon(W, -40, 66, 1.45, true, 74);
    {
      // the horse line (people.js tethers the Lion horses at x 19-33, z 63, heads north: integration moved the stakes
      // there from x 35-46, where newworks.js builds the first leafy hut on day two)
      const z = 60.9;
      for (const x of [18.0, 21.2, 24.4, 27.6, 30.8, 34.0]) {
        const y = ctx.groundY(x, z); frame(W, x, y, z, 0); W.shadeH = 1.4;
        put(W, box(0.14, 1.4, 0.14), COL.oakDark, { m: X(0, 0.62, 0) });
        put(W, box(0.22, 0.1, 0.22), COL.rope, { m: X(0, 1.02, 0) });
      }
      for (const [hx, hz] of [[17.2, 64.6]]) { const y = ctx.groundY(hx, hz); frame(W, hx, y, hz, hx); put(W, ctx.jitterGeo(new THREE.ConeGeometry(0.9, 0.9, 7), 0.15, 80), COL.hay, { m: X(0, 0.42, 0) }); }
      { const y = ctx.groundY(29, 67.6); frame(W, 29, y, 67.6, 0); put(W, box(1.9, 0.42, 0.5), COL.oak, { m: X(0, 0.21, 0) }); put(W, box(1.7, 0.03, 0.36), COL.water, { m: X(0, 0.4, 0), sh: false }); }
      HORSE_LINE.x0 = 19; HORSE_LINE.x1 = 33; HORSE_LINE.z = 63;
    }
    fire(W, -16, 69, 0); fire(W, -27.5, 74.5, 1); fire(W, 13, 73, 2);
    // the two night campfires, in the open between the tents (clear of the ram's park, the paths and the horse line)
    campfire(W, -3.5, 66, 0); campfire(W, 26.5, 73, 1);
    for (const [x, z] of [[-14.5, 66.5], [-26, 66.5], [-6.5, 77], [-24.5, 74.5], [17.5, 76.5], [-34.5, 75.5]]) lanternPost(W, x, z);
    for (const [x, z, k] of [[-11.5, 79.5, 0], [-36, 64, 1], [9, 83.5, 2], [29, 77.5, 3], [-27, 82, 4]]) {
      const y = ctx.groundY(x, z);
      frame(W, x, y, z, k * 1.3); W.shadeH = 1; W.lo = 0.7;
      barrelAt(W, 0, 0, true, 0.2); barrelAt(W, 0.66, 0.12, true, 0.9); barrelAt(W, 0.25, 0.75, false, 0.4);
      sackAt(W, -0.62, 0.2, 90 + k); sackAt(W, -0.55, 0.72, 95 + k);
    }
    stonePile(W, -27.8, 49.5, 8, 0.4, 101);
    stonePile(W, 29.5, 51, 6, 0.3, 117);
  }
  const BANNER_TAG = new THREE.Vector3();
  const HORSE_LINE = { x0: 0, x1: 0, z: 0 };
  const GLOW_SPOTS = [];   // our own glows (points): the ram's fire (two), the night campfires, T1's lantern
  // how much the cooking fires are built up (0 day, 1 night): both evenings, down at day two's dawn and under the mist
  function cookNight(ct, k) {
    const D = TM.duskPause.campFiresLit, a = D[0] + k * 4;
    return Math.max(env(ct, a, a + 3, TM.nightEnd, TM.nightEnd + 10), env(ct, 556 + k * 2, 560 + k * 2, 588, 595));
  }
  // a night campfire: lit one after the other over campFiresLit, dying down at day two's dawn
  function campNight(ct, k) {
    const D = TM.duskPause.campFiresLit, a = D[0] + 2 + k * 9;
    return env(ct, a, a + 4, TM.nightEnd + 2 + k * 3, TM.nightEnd + 10 + k * 3);
  }

  // =====================================================================================================
  // ARROWS (research 4c; Froissart: "so thick, that it seemed snow"). Never in anyone (BRIEF.md rules).
  // =====================================================================================================
  const arrows = [];
  let ARROW_CAP = 0;
  const ARCHERS = { lion: [], bull: [] };
  const LANDINGS = [];
  function isWater(x, z) { return ctx.groundY(x, z) < S.moat.level + 0.05; }
  // the causeway's top at (x, z) at time t (newworks.js), or `d` where it isn't built
  const fillTop = (x, z, t, d) => { const h = ctx.causeway && ctx.causeway.topAt ? ctx.causeway.topAt(x, z, t) : null; return h === null || h === undefined ? d : h; };
  // where the causeway's moving pavises stand (newworks.js: SIEGE.times.causeway.pavisesFront, eased between keys)
  function causewayFront(t) {
    if (ctx.causeway && ctx.causeway.paviseFront) return ctx.causeway.paviseFront(t);
    const K = TM.causeway.pavisesFront;
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t < K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
    return K[K.length - 1][1];
  }
  // the front of day one's Lion shield wall as it marches to the bridge (bridgeFight.lionsMarch, from behind the
  // pavises to the bank: our estimate of armies.js's)
  // (integration: armies.js's own march, its front rank from z 17.6 to the lock at 6.6, eased with Motion.ease)
  let MARCH_EZ = null;
  function shieldFront(t) {
    const W = TM.bridgeFight.lionsMarch, dur = W[1] - W[0];
    if (!MARCH_EZ && window.Motion && window.Motion.ease) MARCH_EZ = window.Motion.ease(17.6 - 6.6, dur);
    const u = Math.max(0, Math.min(dur, t - W[0]));
    return MARCH_EZ ? 17.6 - MARCH_EZ(u)[0] : lerp(17.6, 6.6, smooth(u / dur));
  }
  // Built at init from our own guesses, and again on the first frame once armies.js has said where its archers stand
  // and draw (ctx.armies.lionLoose / bullLoose) and where its fallen lie (ctx.armies.volleyFalls).
  function makeArrows() {
    arrows.length = 0; ARCHERS.lion.length = 0; ARCHERS.bull.length = 0;
    const rnd = ctx.mulberry32(1415);
    const R = (a, b) => a + (b - a) * rnd();
    const sgn = () => (rnd() < 0.5 ? -1 : 1);
    const AM = ctx.armies && ctx.armies.lionLoose && ctx.armies.lionLoose.length && ctx.armies.bullLoose && ctx.armies.bullLoose.length ? ctx.armies : null;
    if (AM) {
      for (const p of AM.lionLoose) ARCHERS.lion.push(p.slice());
      for (const p of AM.bullLoose) ARCHERS.bull.push(p.slice());
    } else {
      for (const p of spots.PAVISES) for (const o of [-0.5, 0.5]) ARCHERS.lion.push([p.x + o, p.y + 1.45, p.z + 1.05]);
      for (const x of [-17, -10, 10, 17]) ARCHERS.lion.push([x, ctx.groundY(x, 19.5) + 1.5, 19.5]);
      for (const x of [-13, -11, -9, -7.5, 7.5, 9, 13]) ARCHERS.bull.push([x, S.curtain.h + 0.9, -10.85]);
      for (const x of [-5, 5]) ARCHERS.bull.push([x, S.gatehouse.h + 0.9, -6.75]);
      for (const [cx, a] of [[18, 0.25], [18, -0.35], [-18, 0.95], [-18, -1.0]]) ARCHERS.bull.push([cx + 4.75 * Math.sin(a), S.towerH + 0.9, -12 + 4.75 * Math.cos(a)]);
    }
    const falls = (AM && AM.volleyFalls) || null;
    // nobody shoots from where a stone has struck (from 5 s before it)
    const hits = TM.treb.filter((s) => s.hit !== 'splash');
    const bullAt = (t, list) => { const L0 = list || ARCHERS.bull, o = L0.filter((f) => !hits.some((h) => t > h.impact - 5 && Math.hypot(f[0] - h.at[0], f[2] - h.at[2]) < 3.5)); return o.length ? o : L0; };
    const v = (x, y, z) => new THREE.Vector3(x, y, z);
    LANDINGS.length = 0;
    TM.volleys.forEach((vl, vi) => {
      const lionSide = vl.side === 'lion', land = vl.t + vl.flight, late = vl.t > 465, d2 = vl.t > 300;
      // (integration) the arrows leave from the bows that actually loose this volley (armies.js's looseAt)
      const who = AM && AM.looseAt ? AM.looseAt(vi) : null, pool = who && who.length ? who : null;
      const from = lionSide ? (pool || ARCHERS.lion) : bullAt(vl.t, pool);
      const order = from.map((_, i) => i).sort(() => rnd() - 0.5);
      let kc = 0;
      const LD = { i: vi, t: vl.t, land, side: vl.side, aim: vl.aim, falls: vl.falls, at: new THREE.Vector3(), spots: [] };
      LANDINGS.push(LD);
      const shoot = (kind, opt) => {
        const f = from[order[kc++ % order.length]];
        const lag = R(0, 0.28);
        const a = { t0: vl.t + (AM ? lag * 0.15 : lag), P0: v(f[0] + R(-0.2, 0.2) * (AM ? 0.3 : 1), f[1] + R(-0.1, 0.15) * (AM ? 0.3 : 1), f[2]), P1: v(), type: 'stick', foot: null, day1: vl.t < 300 };
        a.t1 = a.t0 + vl.flight;
        a.h = lionSide ? R(7, 11) : R(3, 5);
        const fz = causewayFront(land);
        if (kind === 'wall') {
          const x = late ? -R(6.8, 13.2) : sgn() * R(6.8, 13.2);
          a.P1.set(x, R(6, 9.4), -11.1); a.type = 'drop'; a.foot = v(x + R(-0.4, 0.4), 0, R(-10.9, -10.2));
        } else if (kind === 'merlon') {
          // into the solid parapet (below the crenels' sills) beside the archer who drops back
          a.P1.set(opt.x, R(10.15, 10.5), -11.1); a.type = 'drop'; a.foot = v(opt.x + R(-0.3, 0.3), 0, R(-10.9, -10.4));
        } else if (kind === 'tower') {
          const cx = late ? -18 : sgn() * 18, ang = R(-0.6, 0.6) + (cx < 0 ? 0.25 : -0.25);
          a.P1.set(cx + 4.5 * Math.sin(ang), R(6, 11), -12 + 4.5 * Math.cos(ang)); a.type = 'drop'; a.foot = v(cx + 5.1 * Math.sin(ang), 0, -12 + 5.1 * Math.cos(ang));
        } else if (kind === 'gate') { a.P1.set(sgn() * R(2.3, 5.5), R(7, 13), -7.0); a.type = 'drop'; a.foot = v(a.P1.x, 0, -6.5); }
        else if (kind === 'moat' || kind === 'moatS' || kind === 'shoreMoat') {
          let x = 0, z = 0;
          for (let tries = 0; tries < 30; tries++) {
            if (kind === 'shoreMoat') { x = opt.west ? -R(6, 28) : R(15, 28); z = R(-0.5, 3); }
            else { x = sgn() * R(6, 26); z = kind === 'moat' ? R(-6, 1.5) : R(0, 3); }
            if (d2 && x > 6.5 && x < 15) continue;   // the causeway's strip
            if (isWater(x, z)) break;
          }
          a.P1.set(x, S.moat.level, z); a.type = 'sink';
        }
        else if (kind === 'grass') { const x = late ? -R(7, 13) : sgn() * R(7, 13); const z = R(-10.7, -9.6); a.P1.set(x, ctx.groundY(x, z), z); }
        else if (kind === 'ground') { const x = rnd() < 0.7 ? R(-19, -6) : R(6, 11), z = R(8, 13.5); a.P1.set(x, ctx.groundY(x, z), z); }
        else if (kind === 'pavise') { const p = opt && opt.p ? opt.p : pavises[Math.floor(rnd() * pavises.length)]; paviseFront(p, R(-0.3, 0.3), R(0.45, 1.4), a.P1); }
        else if (kind === 'flank') { const zf = shieldFront(land), x = sgn() * R(4.8, 8), z = zf + R(-1.5, 2.5); a.P1.set(x, ctx.groundY(x, z), z); }
        else if (kind === 'cpav') {
          // into a causeway pavise's face: it glances off into the water in front
          const x = R(8.6, 12.4), y = Math.max(fillTop(x, fz + 0.5, land, -0.4), -0.4) + R(0.6, 1.5);
          a.P1.set(x, y, fz - 0.15); a.type = 'drop'; a.foot = v(x + R(-0.3, 0.3), 0, fz - R(0.6, 1.3));
        } else if (kind === 'cwater') { a.P1.set(R(8.6, 12.4), S.moat.level, Math.max(-9.3, fz - R(1.5, 4.5))); a.type = 'sink'; }
        else if (kind === 'cside') {
          let x = 0, z = 0;
          for (let tries = 0; tries < 20; tries++) { x = rnd() < 0.5 ? R(5.2, 7.2) : R(13.8, 16); z = R(Math.max(-9, fz - 3), Math.min(3, fz + 2)); if (isWater(x, z)) break; }
          a.P1.set(x, S.moat.level, z); a.type = 'sink';
        } else if (kind === 'shore') { const x = opt.west ? -R(7, 29) : R(15.5, 27.5), z = R(5.8, 8.3); a.P1.set(x, ctx.groundY(x, z), z); }
        else if (kind === 'near') {
          // in the ground round a fallen soldier, never closer than 1.3 m (he lies within a metre of his spot)
          const ang = opt.ang + R(-0.4, 0.4), d = R(1.35, 1.9), x = opt.x + Math.sin(ang) * d, z = opt.z + Math.cos(ang) * d;
          const C = S.causeway, onFill = opt.fill && x > C.x0 + 0.2 && x < C.x1 - 0.2;
          if (onFill) a.P1.set(x, fillTop(x, z, land, -0.35) + 0.03, z);   // stuck in a bundle of the causeway
          else if (isWater(x, z)) { a.P1.set(x, S.moat.level, z); a.type = 'sink'; } else a.P1.set(x, Math.max(ctx.surfaceY(x, z), ctx.groundY(x, z)), z);
        }
        if (a.foot) { const g = ctx.groundY(a.foot.x, a.foot.z); if (g < S.moat.level + 0.05) { a.foot.y = S.moat.level; a.sinkAfter = true; } else a.foot.y = g + 0.04; }
        const dir = v(a.P1.x - a.P0.x, a.P1.y - a.P0.y - 4 * a.h, a.P1.z - a.P0.z).normalize();
        a.qHit = new THREE.Quaternion().setFromUnitVectors(ZAX, dir);
        a.rest = a.P1.clone().addScaledVector(dir, a.type === 'stick' ? 0.2 : 0);
        if (a.type === 'drop') {
          const yaw = R(0, TAU);
          a.qLie = new THREE.Quaternion().setFromUnitVectors(ZAX, v(Math.sin(yaw), -0.05, Math.cos(yaw)).normalize());
          a.tFall = Math.sqrt(2 * Math.max(0.2, a.P1.y - a.foot.y) / 9.8);
        }
        arrows.push(a);
      };
      const many = (kind, n, opt) => { for (let k = 0; k < n; k++) shoot(kind, opt); };
      const west = vi % 2 === 0;
      if (vl.aim === 'walls') { many('wall', 6); many('tower', 2); many('gate', 2); many('moat', 3); many('grass', 1); }
      else if (vl.aim === 'pavises') { many('pavise', 4); many('ground', 4); many('moatS', 2); }
      else if (vl.aim === 'shieldWall') { many('flank', 7); many('moatS', 3); }
      else if (vl.aim === 'causeway') { many('cpav', 4); many('cwater', 4); many('cside', 2); }
      else if (vl.aim === 'shore') { many('shore', 6, { west }); many('shoreMoat', 4, { west }); }
      // where the fallen are (armies.js chooses who; these are our suggestions, and its own spots win)
      if (vl.falls > 0) {
        const nF = vl.falls;
        if (vl.aim === 'walls') {
          const cand = bullAt(vl.t).filter((f) => Math.abs(f[2] + 10.85) < 1 && f[1] < S.curtain.h + 2.5);
          const ownW = falls && falls[vi] && falls[vi][0];      // the archer armies.js (or people.js) drops back
          const f = ownW ? [ownW[0], S.curtain.h + 0.9, -10.85] : cand.length ? cand[(vi * 7 + 3) % cand.length] : [-9, S.curtain.h + 0.9, -10.85];
          LD.at.set(f[0], S.curtain.h, f[2] - 0.6);
          LD.spots.push([f[0], f[2] - 0.6]);
          for (const sx of [-1, 1]) shoot('merlon', { x: f[0] + sx * R(0.7, 1.1) });
        } else if (vl.aim === 'pavises') {
          const p = pavises[(vi * 3 + 2) % pavises.length];
          LD.at.set(p.x, p.y, p.z + 1.0);
          LD.spots.push([p.x, p.z + 1.1]);
          many('pavise', 3, { p });
        } else {
          let cx = 0, cz = 0;
          if (vl.aim === 'shieldWall') { cx = 0; cz = shieldFront(land) + 0.6; }
          else if (vl.aim === 'causeway') { cx = 10.5; cz = causewayFront(land) + 1.6; }
          else { cx = west ? (vi % 4 === 0 ? -18 : -12) : 21; cz = S.assault.west.z; }
          LD.at.set(cx, vl.aim === 'causeway' ? fillTop(cx, cz, land, -0.35) : ctx.surfaceY(cx, cz), cz);
          for (let k = 0; k < nF; k++) LD.spots.push([cx + (k - (nF - 1) / 2) * 2.4, cz]);
        }
        const own = falls && falls[vi];
        const spotsF = own && own.length ? own : LD.spots;
        if (vl.aim === 'causeway') for (const sp of spotsF) { shoot('near', { x: sp[0], z: sp[1], ang: PI / 2, fill: true }); shoot('near', { x: sp[0], z: sp[1], ang: -PI / 2, fill: true }); }
        // (beside a fallen archer, along the pavise line, clear of his neighbours and the rank behind; in front of a fallen
        // man of the shield wall or the shore line, toward the castle, never among the men beside or behind him)
        else if (vl.aim === 'pavises') for (const sp of spotsF) { shoot('near', { x: sp[0], z: sp[1], ang: PI / 2 + R(-0.2, 0.2) }); shoot('near', { x: sp[0], z: sp[1], ang: -PI / 2 + R(-0.2, 0.2) }); }
        else if (vl.aim !== 'walls') for (const sp of spotsF) { shoot('near', { x: sp[0], z: sp[1], ang: PI + R(-0.4, 0.4) }); shoot('near', { x: sp[0], z: sp[1], ang: PI + (rnd() < 0.5 ? 1 : -1) * R(0.7, 1.0) }); }
      } else LD.at.set(0, 0, 0);
    });
    arrows.sort((a, b) => a.t0 - b.t0);
  }

  // =====================================================================================================
  // EFFECTS: smoke, dust and spray (puffs), and stones, balls and bits (debris)
  // =====================================================================================================
  const puffs = [], debris = [];
  let WIND_X = 1, WIND_Z = 0, PUFF_MAX_LIFE = 1;
  const N_SMOKE = 220, N_DEB = 200;
  // the outward face at a point on the castle (a tower's curve, the west or east curtain, or the south front)
  function wallNormal(p) {
    for (const k in S.towers) { const c = S.towers[k], dx = p[0] - c[0], dz = p[2] - c[1], d = Math.hypot(dx, dz); if (d < S.towerR + 1.2 && d > 0.1) return [dx / d, 0, dz / d]; }
    if (p[0] < -S.curtain.x + 0.6 && p[2] < S.curtain.zS) return [-1, 0, 0];
    if (p[0] > S.curtain.x - 0.6 && p[2] < S.curtain.zS) return [1, 0, 0];
    return [0, 0, 1];
  }
  function makeEffects() {
    const rnd = ctx.mulberry32(1399);
    const R = (a, b) => a + (b - a) * rnd();
    const smokeC = L(ctx.C.smoke), smoke2 = L(0xdcd4c6), dustC = L(0xd9c9a0), earthC = L(0x9a8463), sprayC = L(0xf2f6f4);
    const puff = (o) => puffs.push(Object.assign({ v: [0, 0, 0], drag: 0, g: 0, wind: 0, rise: 0, s0: 0.3, s1: 1, a0: 0.6, life: 2, col: smokeC, floor: -99 }, o));
    const bit = (o) => debris.push(Object.assign({ v: [0, 0, 0], g: 9.8, r: 0.08, col: L(COL.stone), mode: 'fade', stay: 2.5, spin: R(2, 8) }, o));
    const dust = (t, p, n, size, col, out) => {
      for (let i = 0; i < n; i++) puff({ t0: t + i * 0.03, life: R(2.2, 3.2), p: [p[0] + R(-0.3, 0.3), p[1] + R(-0.2, 0.3), p[2] + R(-0.2, 0.2)],
        v: [R(-1.5, 1.5) + out[0] * R(1.5, 3), R(0.5, 2), R(-0.6, 0.6) + out[2] * R(1.5, 3)], drag: 2, wind: 0.4, rise: 0.6, s0: 0.35 * size, s1: R(1.2, 1.7) * size, a0: 0.75, col });
    };
    const splash = (t, p, size, drops) => {
      for (let i = 0; i < 6; i++) puff({ t0: t + i * 0.02, life: R(1.4, 1.9), p: [p[0] + R(-0.4, 0.4) * size, p[1], p[2] + R(-0.4, 0.4) * size], v: [R(-0.6, 0.6), R(5.5, 8.5) * Math.sqrt(size), R(-0.6, 0.6)],
        g: 9.8, s0: 0.35 * size, s1: R(0.9, 1.4) * size, a0: 0.9, col: sprayC, floor: p[1] - 0.2 });
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; puff({ t0: t + 0.05, life: R(1.6, 2.2), p: [p[0], p[1] + 0.1, p[2]], v: [Math.sin(a) * 2.6 * size, 0.6, Math.cos(a) * 2.6 * size], drag: 1.5, s0: 0.4 * size, s1: 1.2 * size, a0: 0.6, col: sprayC }); }
      for (let i = 0; i < drops; i++) bit({ t0: t, p: [p[0], p[1] + 0.2, p[2]], v: [R(-2.5, 2.5) * size, R(4, 8) * Math.sqrt(size), R(-2.5, 2.5) * size], r: R(0.07, 0.13) * size, col: sprayC, land: p[1], mode: 'vanish' });
    };
    // a stone that has done its work drops from p with velocity v: onto land (it stays, until the mist) or into the
    // water (a splash and gone)
    const dropStone = (t, p, vel, r, col) => {
      let y0 = 0;
      for (let it = 0; it < 3; it++) {
        const tl = (vel[1] + Math.sqrt(vel[1] * vel[1] + 2 * 9.8 * Math.max(0, p[1] - y0))) / 9.8;
        const x = p[0] + vel[0] * tl, z = p[2] + vel[2] * tl;
        y0 = Math.max(ctx.groundY(x, z), S.moat.level);
      }
      const tl = (vel[1] + Math.sqrt(vel[1] * vel[1] + 2 * 9.8 * Math.max(0, p[1] - y0))) / 9.8, x = p[0] + vel[0] * tl, z = p[2] + vel[2] * tl;
      if (ctx.groundY(x, z) < S.moat.level + 0.05) { bit({ t0: t, p, v: vel, r, col, land: S.moat.level - 0.3, mode: 'vanish', spin: 3 }); splash(t + tl, [x, S.moat.level, z], 0.45 + r * 0.6, 4); }
      else bit({ t0: t, p, v: vel, r, col, land: y0 + r * 0.8, mode: 'rest', spin: 2, ball: true });
    };
    // the guns: smoke from every shot, then dust and chips on the wall (Lion) or earth thrown up in the field (Bull)
    for (const s of TM.gunShots) {
      const g = s.side === 'lion' ? lionGuns[s.gun] : bullGuns[s.gun];
      const fx = Math.sin(s.face), fz = Math.cos(s.face);
      const M = s.side === 'lion' ? g.muzzle : _v.set(g.base.x + fx * g.muzzleZ, g.base.y, g.base.z + fz * g.muzzleZ);
      s.muzzle = M.clone();
      const big = s.big ? 1.35 : s.side === 'lion' ? 0.85 : 0.72;
      for (let i = 0; i < 3; i++) puff({ t0: s.t, life: 3.4 + i * 0.5, p: [M.x + fx * 0.3, M.y, M.z + fz * 0.3], v: [fx * (6 + 2.5 * i) * big + R(-0.6, 0.6), R(0.6, 1.3), fz * (6 + 2.5 * i) * big + R(-0.6, 0.6)],
        drag: 2.3, wind: 0.6, rise: 0.8, s0: 0.35 * big, s1: (1.3 + 0.4 * i) * big, a0: 0.85, col: smokeC });
      for (let i = 0; i < 3; i++) puff({ t0: s.t + 0.12, life: R(9.5, 12), p: [M.x + fx * (1 + i * 0.9) * big, M.y + 0.2, M.z + fz * (1 + i * 0.9) * big], v: [fx * 1.2, 0.3, fz * 1.2],
        drag: 0.8, wind: 0.9, rise: 2.8, s0: 0.8 * big, s1: R(2.4, 3.3) * big, a0: 0.42, col: smoke2 });
      const H = s.hit;
      if (s.side === 'lion') {
        dust(s.hitAt, [H[0], H[1], H[2] + 0.25], 5, s.big ? 1.2 : 0.8, dustC, [0, 0, 1]);
        for (let i = 0; i < 5; i++) bit({ t0: s.hitAt, p: [H[0], H[1], H[2] + 0.15], v: [R(-1.6, 1.6), R(-0.5, 2), R(0.6, 2.2)], r: R(0.06, 0.13), col: L(i % 2 ? COL.stoneLight : 0xc8b688), land: 0.03, mode: 'fade', stay: 3 });
        const r = s.big ? 0.27 : 0.15;
        bit({ t0: s.hitAt, p: [H[0], H[1], H[2] + 0.3], v: [R(-0.3, 0.3), 0.5, 0.8], r, col: L(COL.stone), land: Math.max(0, ctx.groundY(H[0], H[2] + 1)) + r * 0.8, mode: 'rest', spin: 3, ball: true });
      } else {
        for (let i = 0; i < 3; i++) puff({ t0: s.hitAt + i * 0.03, life: R(1.8, 2.4), p: [H[0] + R(-0.3, 0.3), H[1] + 0.2, H[2] + R(-0.3, 0.3)], v: [R(-0.8, 0.8), R(2.5, 4.5), R(-0.8, 0.8)], drag: 2, wind: 0.4, s0: 0.3, s1: R(1.0, 1.5), a0: 0.75, col: earthC });
        for (let i = 0; i < 7; i++) bit({ t0: s.hitAt, p: [H[0], H[1] + 0.1, H[2]], v: [R(-2.2, 2.2), R(3.5, 6.5), R(-2.2, 2.2)], r: R(0.07, 0.14), col: L(i % 2 ? COL.earth : 0x5f7a38), land: H[1] + 0.03, mode: 'fade', stay: 1.5 });
      }
    }
    // the trebuchet stones: a splash in the moat, or dust and chips where one strikes the wall and the stone dropping to
    // the wall's foot or into the water (the breach's dust and falling pieces, and every breaking block, are castle.js's)
    for (const s of TM.treb) {
      const r = s.engine === 't1' ? T1.stoneR : s.engine === 't2' ? T2.stoneR : T3S.r;
      if (s.hit === 'splash') { splash(s.impact, s.at, 1.0 + 0.2 * s.size, 12); continue; }
      if (s.hit !== 'wall') continue;
      const n = wallNormal(s.at), sz = 0.8 + 0.35 * s.size;
      dust(s.impact, [s.at[0] + n[0] * 0.3, s.at[1], s.at[2] + n[2] * 0.3], 5 + Math.round(2 * s.size), sz, dustC, n);
      for (let i = 0; i < 6; i++) bit({ t0: s.impact, p: [s.at[0] + n[0] * 0.2, s.at[1], s.at[2] + n[2] * 0.2], v: [R(-2, 2) + n[0] * R(0.5, 2.5), R(0, 2.5), R(-2, 2) * Math.abs(n[0]) + n[2] * R(0.5, 2.5)], r: R(0.07, 0.15), col: L(i % 2 ? COL.stoneLight : 0xc8b688), land: Math.max(0, S.moat.level), mode: 'fade', stay: 3 });
      dropStone(s.impact, [s.at[0] + n[0] * (r + 0.1), s.at[1], s.at[2] + n[2] * (r + 0.1)], [n[0] * 0.9 + R(-0.3, 0.3), 0.8, n[2] * 0.9 + R(-0.3, 0.3)], r, L(COL.stoneLight));
    }
    // the stones dropped on the ram's roof (Vegetius IV.23). Day one: from the barbican's machicolations; each cracks the
    // roof and tumbles off into the moat. Day two: from the curtain's wall-walk, tumbling off onto the island's grass.
    const roofStones = (list, x0, zN, top, zTop, fallOff) => list.forEach((rs, i) => {
      const side = i % 2 ? 1 : -1, x = x0 + side * 0.35, roofY = ramGround(x0, zN, rs) + RAM_RIDGE + 0.15 - 0.06 * i;
      const tf = Math.sqrt(2 * (top - roofY) / 9.8);
      bit({ t0: rs - tf, p: [x, top, zTop], v: [0, 0, (zN - zTop) / tf], g: 9.8, r: 0.26, col: L(COL.stoneLight), land: roofY, mode: 'handoff', spin: 1.5, emerge: true });
      dropStone(rs, [x, roofY, zN], [side * 2.6, 2.2, fallOff], 0.26, L(COL.stoneLight));
      dust(rs, [x, roofY, zN], 3, 0.8, L(0xc9b79a), [0, 0.3, 0.6]);
      for (let k = 0; k < 4; k++) bit({ t0: rs, p: [x, roofY, zN], v: [R(-2, 2), R(1, 3.5), R(-1, 2)], r: R(0.06, 0.1), col: L(COL.oakLight), land: ramGround(x, zN, rs) + 0.1, mode: 'fade', stay: 1.5 });
    });
    const end1 = S.ramPath[S.ramPath.length - 1];
    roofStones(TM.ramDay1.roofStones, end1[0], end1[1] - 1.9, S.barbican.h + 0.5, end1[1] - 1.9, 0.5);
    const end2 = S.paths.ramDay2[S.paths.ramDay2.length - 1];
    roofStones(TM.ramDay2.roofStones, end2[0], end2[1] - 1.8, S.curtain.h + 1.4, S.curtain.zS + 0.95, 0.4);
    // the roof dented (day one): a puff of dust and splinters
    { const D = TM.ramDay1.dented, y = ramGround(end1[0], end1[1], D) + 2.5;
      dust(D, [end1[0], y, end1[1] - 0.5], 5, 1.1, L(0xc9b79a), [0, 0.3, 0.8]);
      for (let k = 0; k < 5; k++) bit({ t0: D, p: [end1[0] + R(-1, 1), y, end1[1] + R(-1.5, 1.5)], v: [R(-2.5, 2.5), R(1, 3), R(-1, 2)], r: R(0.06, 0.12), col: L(COL.oak), land: 0.3, mode: 'fade', stay: 2 }); }
    // the ram's blows on the wall (day two): a little grit off the wall at each (castle.js puffs the dust)
    for (const b of TM.ramDay2.blows) for (let k = 0; k < 2; k++) bit({ t0: b, p: [S.ramStrike[0] + R(-0.3, 0.3), 1.5, -11.0], v: [R(-1, 1), R(0.5, 1.8), R(0.4, 1.4)], r: R(0.05, 0.09), col: L(COL.stoneLight), land: 0.03, mode: 'fade', stay: 2 });
    for (const d of debris) {
      if (d.g === 0) { d.tLand = 0; continue; }
      const h = d.p[1] - d.land;
      d.tLand = (d.v[1] + Math.sqrt(Math.max(0, d.v[1] * d.v[1] + 2 * d.g * h))) / d.g;
    }
    puffs.sort((a, b) => a.t0 - b.t0);
    for (const p of puffs) PUFF_MAX_LIFE = Math.max(PUFF_MAX_LIFE, p.life);
  }

  // =====================================================================================================
  // INIT
  // =====================================================================================================
  let skinMesh, bones = [];
  const BN = {};
  function setBone(i, m) { const b = bones[i]; b.matrix.copy(m); b.matrixWorldNeedsUpdate = true; }
  let smokeMesh, smokeAlpha, debrisMesh, arrowMesh, flashMesh, flameMesh, glowPts, glowMat;
  const FU = { uFT: { value: 0 }, uFA: { value: 0.3 }, uFTap: { value: 0 }, uScorch: { value: 0 } };
  let tapAt = -1e9;
  const RAM_TAG = new THREE.Vector3();
  const stoneShots = [];
  let T3_LAUNCH = null;

  function init(c) {
    ctx = c; S = ctx.SIEGE; TM = S.times; spots = ctx.spots;
    WIND_X = ctx.wind.dir.x; WIND_Z = ctx.wind.dir.z;
    T1.x = S.t1[0]; T1.z = S.t1[1]; T2.x = S.t2[0]; T2.z = S.t2[1];
    // each engine's shots, and its aim: the middle of everything it shoots at
    for (const E of [T1, T2]) {
      E.shots = TM.treb.filter((s) => s.engine === E.key).sort((a, b) => a.release - b.release);
      let sx = 0, sz = 0;
      for (const s of E.shots) { const a = Math.atan2(s.at[0] - E.x, s.at[2] - E.z); sx += Math.sin(a); sz += Math.cos(a); }
      E.yaw = Math.atan2(sx, sz);
      E.winds = E.shots.map((s) => s.wind); E.loads = E.shots.map((s) => s.load); E.triggers = E.shots.map((s) => s.release);
    }
    prepTreb(T1); prepTreb(T2);
    L1 = S.lengths.ramPath; LB = S.lengths.ramBack; L2 = S.lengths.ramDay2;
    BR_LOWER = [TM.t1Repair[0] + 3, TM.t1Repair[0] + 7]; BR_RAISE = [TM.t1Repair[0] + 11, TM.t1Repair[0] + 17];
    { const d = new THREE.Vector3(BRACE.top[0] - BRACE.foot[0], BRACE.top[1] - BRACE.foot[1], 0).normalize(); BRQ.inst.setFromUnitVectors(UP, d); BRQ.flat.setFromUnitVectors(UP, new THREE.Vector3(1, 0, 0)); }
    { const RD = TM.raid, n = 4; BUCKETS = []; for (let i = 0; i < n; i++) BUCKETS.push(RD.buckets[0] + 0.4 + i * (RD.buckets[1] - RD.buckets[0] - 0.8) / (n - 1)); }

    let nb = 1;
    const nb1 = () => nb++;
    BN.t1 = { arm: nb1(), box: nb1(), wheelL: nb1(), wheelR: nb1(), sling: nb1(), rope: nb1(), braceOld: nb1(), braceNew: nb1() };
    BN.t2 = { arm: nb1(), box: nb1(), capstan: nb1(), sling: nb1(), rope: nb1() };
    BN.ramBody = nb1(); BN.ramWheels = [nb1(), nb1(), nb1(), nb1()]; BN.ramLog = nb1(); BN.ramRopes = nb1(); BN.ramRoofL = nb1(); BN.ramRoofR = nb1();
    BN.ramTorn = nb1(); BN.ramBundle = nb1(); BN.ramNew = [nb1(), nb1(), nb1(), nb1()];
    BN.lionBarrel = [0, 1, 2, 3, 4].map(nb1); BN.lionShutter = [0, 1, 2, 3, 4].map(nb1); BN.bullBarrel = [0, 1, 2, 3, 4].map(nb1);

    const W = builder(false), K = builder(true);
    const t1Wheels = buildTreb(W, K, T1, BN.t1);
    buildTreb(W, K, T2, BN.t2);
    buildRam(K, BN);
    spots.LION_GUNS.forEach((G, i) => buildLionGun(W, K, G, i, BN));
    spots.BULL_GUNS.forEach((G, i) => buildBullGun(W, K, G, i, BN));
    for (const s of TM.gunShots) {
      if (s.side === 'lion') lionGuns[s.gun].shots.push(s.t);
      else { bullGuns[s.gun].shots.push(s.t); bullGuns[s.gun].list.push({ t: s.t, face: s.face }); }
    }
    spots.PAVISES.forEach((P) => buildPavise(W, P));
    buildCamp(W, K);
    const brz = { x: -27.2, z: 34.2 };
    {
      const y = ctx.groundY(brz.x, brz.z); brz.y = y;
      frame(W, brz.x, y, brz.z, 0); W.shadeH = 1; W.lo = 0.7;
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; beam(W, [Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45], [Math.sin(a) * 0.2, 0.8, Math.cos(a) * 0.2], 0.05, COL.iron); }
      put(W, new THREE.CylinderGeometry(0.36, 0.2, 0.26, 7, 1, true), COL.iron, { m: X(0, 0.88, 0) });
      put(W, new THREE.CircleGeometry(0.3, 7).rotateX(-PI / 2), 0x6a3018, { m: X(0, 0.92, 0), sh: false });
      flames.push({ x: brz.x, y: y + 0.93, z: brz.z, s: 0.45, kind: 'coal', k: 0 });
      ctx.addLantern(ctx.v(brz.x, y + 1.05, brz.z));
    }
    // the torn hide's resting place on the grass by the parked ram (its west side, by the north end)
    {
      const yaw = S.ramParkYaw, lx = 2.5, lz = 2.3, x = S.ramPark[0] + lx * Math.cos(yaw) + lz * Math.sin(yaw), z = S.ramPark[1] - lx * Math.sin(yaw) + lz * Math.cos(yaw);
      TORN_G.compose(_v.set(x, ctx.groundY(x, z) + 0.04, z), _q.setFromEuler(new THREE.Euler(0, yaw + 0.5, PI / 2, 'YXZ')), _s.set(1, 1, 1));
    }

    const worldMat = ctx.mat(0xffffff, { vertexColors: true });
    ctx.world.add(new THREE.Mesh(finish(W), worldMat));

    // the moving parts: one skinned mesh, rigid bones; flags flutter and the ram's timbers scorch in its shaders
    const skinMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, skinning: true });
    skinMat.userData.extraKey = 'siegeworks-skin';
    skinMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, FU);
      sh.vertexShader = 'attribute vec4 aFlap;\nattribute float aScorch;\nuniform float uFT;\nuniform float uFA;\nuniform float uFTap;\nuniform float uScorch;\n' + sh.vertexShader
        .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\nvColor.rgb = mix(vColor.rgb, vec3(0.03, 0.022, 0.018), 0.86 * aScorch * uScorch);\n#endif')
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'if (aFlap.w > 0.0) {',
          '  vec3 fn = aFlap.xyz; float big = step(1.5, length(fn)); fn = normalize(fn);',
          '  float ph = uFT * 3.1 - aFlap.w * 3.4 + position.x * 0.23 + position.z * 0.19;',
          '  float amp = uFA * (1.0 + big * uFTap * 1.8);',
          '  transformed += fn * aFlap.w * amp * (0.55 * sin(ph) + 0.22 * sin(1.9 * ph + 1.1));',
          '  transformed.y += big * uFTap * aFlap.w * 0.18;',
          '}',
        ].join('\n'));
    };
    const geo = finish(K);
    for (let i = 0; i < nb; i++) { const b = new THREE.Bone(); b.matrixAutoUpdate = false; bones.push(b); }
    skinMesh = new THREE.SkinnedMesh(geo, skinMat);
    for (const b of bones) skinMesh.add(b);
    skinMesh.updateMatrixWorld(true);
    skinMesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    skinMesh.frustumCulled = false;
    ctx.root.add(skinMesh);

    // smoke, dust and spray: faceted blobs with their own alpha
    {
      const g = ctx.jitterGeo(new THREE.IcosahedronGeometry(1, 0), 0.28, 5);
      smokeAlpha = new THREE.InstancedBufferAttribute(new Float32Array(N_SMOKE), 1);
      smokeAlpha.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('aAlpha', smokeAlpha);
      const sm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: ctx.lin(ctx.C.smoke).multiplyScalar(0.28), flatShading: true, roughness: 1, metalness: 0, transparent: true, depthWrite: false });
      sm.userData.extraKey = 'siegeworks-smoke';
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
    }
    makeArrows();
    {
      const A = builder(false); A.shade = () => 1;
      // 8 triangles: the shaft as two crossed strips, the head as two crossed triangles, one fletching vane
      const quad = (w, z0, z1, rot) => { const g = new THREE.PlaneGeometry(w, z1 - z0).rotateX(-PI / 2).translate(0, 0, (z0 + z1) / 2); return g.rotateZ(rot); };
      const head = (w, rot) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, -0.17, w, 0, -0.17, 0, 0, 0], 3)); return g.rotateZ(rot); };
      for (const r of [0, PI / 2]) put(A, quad(0.05, -0.86, -0.15, r), 0xb08d62);
      for (const r of [0, PI / 2]) put(A, head(0.06, r), COL.ironLight);
      put(A, new THREE.PlaneGeometry(0.16, 0.22), 0xe8e4da, { m: X(0, 0, -0.75, 0, PI / 2, 0) });
      arrowMesh = new THREE.InstancedMesh(finish(A), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), arrows.length + 40);
      ARROW_CAP = arrows.length + 40;
      arrowMesh.count = 0; arrowMesh.frustumCulled = false;
      ctx.root.add(arrowMesh);
    }
    {
      const a = new THREE.OctahedronGeometry(1, 0), b = new THREE.OctahedronGeometry(0.8, 0).rotateZ(PI / 4);
      const fp = new Float32Array(a.attributes.position.array.length + b.attributes.position.array.length);
      fp.set(a.attributes.position.array, 0); fp.set(b.attributes.position.array, a.attributes.position.array.length);
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
      flashMesh = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: ctx.lin(0xffa040).multiplyScalar(1.2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 4);
      flashMesh.count = 0; flashMesh.frustumCulled = false;
      ctx.root.add(flashMesh);
    }
    // flames: the cooking fires, the night campfires, the brazier's coals, and the ram's roof fire (RAMF more)
    {
      const g = ctx.jitterGeo(new THREE.OctahedronGeometry(1, 0), 0.25, 3).scale(1, 1.8, 1).translate(0, 1.2, 0);
      flameMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), flames.length * 2 + RAMF);
      flames.forEach((f, k) => { const coal = f.kind === 'coal'; flameMesh.setColorAt(k * 2, ctx.lin(coal ? 0xff5a1e : 0xff8a2a)); flameMesh.setColorAt(k * 2 + 1, ctx.lin(coal ? 0xffb040 : 0xffd060)); });
      for (let k = 0; k < RAMF; k++) flameMesh.setColorAt(flames.length * 2 + k, ctx.lin(k % 3 === 0 ? 0xffc050 : k % 3 === 1 ? 0xff8a2a : 0xff6a22));
      for (let k = 0; k < flameMesh.count; k++) flameMesh.setMatrixAt(k, ZERO);
      flameMesh.frustumCulled = false;
      ctx.root.add(flameMesh);
    }
    // glows (additive points, as the base's lamps): the ram's fire (a core and a wide warm wash), the night campfires,
    // the lantern on T1 while it's mended
    {
      GLOW_SPOTS.unshift({ x: 0, y: 0, z: 0, kind: 'ram' }, { x: 0, y: 0, z: 0, kind: 'ramWide' });
      const t1L = new THREE.Vector3(...BRACE.lantern).applyMatrix4(T1.M);
      GLOW_SPOTS.push({ x: t1L.x, y: t1L.y, z: t1L.z, kind: 'lantern' });
      const n = GLOW_SPOTS.length, g = new THREE.BufferGeometry();
      const pos = new Float32Array(n * 3), size = new Float32Array(n), glowA = new Float32Array(n), colA = new Float32Array(n * 3);
      GLOW_SPOTS.forEach((G, i) => {
        pos.set([G.x, G.y, G.z], i * 3);
        size[i] = G.kind === 'ram' ? 4.5 : G.kind === 'ramWide' ? 13 : G.kind === 'camp' ? 3.4 : 1.6;
        const cc = new THREE.Color(G.kind === 'ramWide' ? 0xff7a30 : 0xffb860);
        colA.set([cc.r, cc.g, cc.b], i * 3);
      });
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
      g.setAttribute('aGlow', new THREE.BufferAttribute(glowA, 1));
      g.setAttribute('aCol', new THREE.BufferAttribute(colA, 3));
      g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.aGlow.setUsage(THREE.DynamicDrawUsage);
      glowMat = new THREE.ShaderMaterial({
        uniforms: { uScale: { value: 1 } },
        vertexShader: 'attribute float aGlow; attribute float aSize; attribute vec3 aCol; uniform float uScale; varying float vGlow; varying vec3 vCol; void main() { vGlow = aGlow; vCol = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aGlow > 0.001 ? aSize * uScale / -mv.z : 0.0; }',
        fragmentShader: 'varying float vGlow; varying vec3 vCol; void main() { float d = length(gl_PointCoord - 0.5); float a = 1.0 - smoothstep(0.0, 0.5, d); float core = 1.0 - smoothstep(0.0, 0.14, d); gl_FragColor = vec4(mix(vCol, vec3(1.0, 0.94, 0.8), core * 0.7) * a * a * vGlow, 1.0); }',
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      glowPts = new THREE.Points(g, glowMat);
      glowPts.frustumCulled = false;
      glowPts.renderOrder = 3;
      ctx.root.add(glowPts);
    }
    makeEffects();
    // the trebuchet stones: loaded, whirled, flown (T3's from its launch point)
    {
      const fx = Math.sin(S.t3Face), fz = Math.cos(S.t3Face);
      T3_LAUNCH = new THREE.Vector3(S.t3[0] + fx * T3S.ahead, ctx.groundY(S.t3[0], S.t3[1]) + T3S.up, S.t3[1] + fz * T3S.ahead);
    }
    for (const s of TM.treb) {
      if (s.engine === 't3') {
        stoneShots.push({ E: null, r: T3S.r, apex: T3S.apex, load: s.load, release: s.release, tRel: s.release + T3S.leaveAfter, impact: s.impact, P0: T3_LAUNCH, P1: new THREE.Vector3(s.at[0], s.at[1], s.at[2]), hit: s.hit });
        continue;
      }
      const E = s.engine === 't1' ? T1 : T2;
      const st = { phi: releasePhi(E, E.D), psi: 0, lean: 0, mode: 'release', s: E.D };
      armLocal(E, st);
      const p = pouchLocal(E, st, { x: 0, y: 0, z: 0 });
      const P0 = new THREE.Vector3(p.x, p.y + E.stoneR * 0.5, p.z).applyMatrix4(E.M);
      stoneShots.push({ E, r: E.stoneR, apex: E.apex, load: s.load, release: s.release, tRel: s.release + E.D, impact: s.impact, P0, P1: new THREE.Vector3(s.at[0], s.at[1], s.at[2]), hit: s.hit });
    }

    // ---------- what the others need, on ctx.siege ----------
    const t1W = t1Wheels.map(([x, y, z]) => new THREE.Vector3(x, y, z).applyMatrix4(T1.M));
    const T1axle = new THREE.Vector3(0, T1.H, 0).applyMatrix4(T1.M), T2axle = new THREE.Vector3(0, T2.H, 0).applyMatrix4(T2.M);
    const cap = new THREE.Vector3(0, 0, T2.capstan.z).applyMatrix4(T2.M);
    const sg = ctx.siege = ctx.siege || {};
    const atE = (E, x, z, y) => new THREE.Vector3(x, y || 0, z).applyMatrix4(E.M);
    sg.t1 = {
      x: T1.x, y: T1.y, z: T1.z, yaw: T1.yaw, face: T1.yaw, axle: T1axle, wheels: t1W, wheelAxis: new THREE.Vector3(1, 0, 0).applyAxisAngle(UP, T1.yaw),
      wheelR: T1.wheel.r, treadR: T1.wheel.r - 0.1 - 0.035, wheelFloor: T1.wheel.y - (T1.wheel.r - 0.1 - 0.035), wheelAngle: 0,
      wheelAngleAt: (ct) => windAngle(T1, ct), wheelSpeedAt: (ct) => windSpeed(T1, ct),
      shots: T1.shots, winds: T1.winds, loads: T1.loads, triggers: T1.triggers, pouch: T1.pouch,
      catchAt: new THREE.Vector3(0, 0, -T1.L * Math.sin(T1.phiC) - 0.6).applyMatrix4(T1.M),
      pile: new THREE.Vector3(-27.8, ctx.groundY(-27.8, 49.5), 49.5), armAt: (ct) => trebState(T1, ct, SCR).phi,
      repair: { window: TM.t1Repair, lower: BR_LOWER, raise: BR_RAISE, foot: atE(T1, BRACE.foot[0], BRACE.foot[2]), top: atE(T1, BRACE.top[0], BRACE.top[2], BRACE.top[1]),
        oldLies: atE(T1, BRACE.foot[0] + 2.65, BRACE.foot[2]), newFrom: atE(T1, BRACE.newFoot[0] + 2.65, BRACE.newFoot[2]), lantern: t1L() },
    };
    function t1L() { return new THREE.Vector3(...BRACE.lantern).applyMatrix4(T1.M); }
    sg.t2 = {
      x: T2.x, y: T2.y, z: T2.z, yaw: T2.yaw, face: T2.yaw, axle: T2axle, capstan: cap, barR: T2.capstan.bar, capstanR: T2.capstan.bar - 0.25, capstanAngle: 0,
      capstanAngleAt: (ct) => windAngle(T2, ct), capstanSpeedAt: (ct) => windSpeed(T2, ct),
      shots: T2.shots, winds: T2.winds, loads: T2.loads, triggers: T2.triggers, pouch: T2.pouch,
      pile: new THREE.Vector3(29.5, ctx.groundY(29.5, 51), 51), armAt: (ct) => trebState(T2, ct, SCR).phi,
    };
    const cockedPouch = (E) => { const st = { phi: E.phiC, psi: 0, lean: 0, mode: 'rest' }; armLocal(E, st); const p = pouchLocal(E, st, { x: 0, y: 0, z: 0 }); return new THREE.Vector3(p.x, 0, p.z).applyMatrix4(E.M); };
    Object.assign(sg.t1, { trough: cockedPouch(T1), trigger: atE(T1, 1.3, -T1.L * Math.sin(T1.phiC) - 0.2) });
    Object.assign(sg.t2, { trough: cockedPouch(T2), trigger: atE(T2, 1.1, -T2.L * Math.sin(T2.phiC) - 0.2) });
    armLocal(T1, ST1); armLocal(T2, ST2);
    sg.t3Stone = { launch: T3_LAUNCH, leaveAfter: T3S.leaveAfter, apex: T3S.apex, r: T3S.r };
    sg.lionGuns = lionGuns.map((g) => {
      const Wp = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(g.M);
      return g.big ? { loader: Wp(0.75, 2.1), gunner: Wp(1.1, -0.7), balls: Wp(-1.05, -1.55), ready: Wp(1.6, -2.2), muzzle: g.muzzle, shots: g.shots }
        : { loader: Wp(0.6, 1.15), gunner: Wp(0.75, -0.5), balls: Wp(-0.65, -1.15), ready: Wp(1.2, -1.7), muzzle: g.muzzle, shots: g.shots };
    });
    sg.gunShots = TM.gunShots;
    // the ram: place it once in the night, to learn where the bundle, the torn hide and the new hides sit
    placeRam(310);
    const bundle = SITE_P.clone();
    const hideSpots = [];
    for (let i = 0; i < 4; i++) hideSpots.push(new THREE.Vector3().setFromMatrixPosition(_m.multiplyMatrices(ROOF_M[NEW_HIDES[i].side < 0 ? 0 : 1], HOFF.news[i])));
    sg.ram = RAM;
    Object.assign(RAM, {
      at: (ct, out) => ramAt(ct, out || {}), dist: s1, distBack: sB, dist2: s2, blows1: TM.ramDay1.blows, blows2: TM.ramDay2.blows,
      bundle, tornHide: new THREE.Vector3().setFromMatrixPosition(TORN_G), hideSpots,
    });
    sg.guns = {
      lion: lionGuns.map((g) => ({ x: g.x, y: g.y, z: g.z, yaw: g.yaw, big: g.big, muzzle: g.muzzle, shots: g.shots, shutter: 0, shutterAt: (ct) => shutterAt(g, ct), hinge: new THREE.Vector3(...g.hinge).applyMatrix4(g.M) })),
      bull: bullGuns.map((g) => ({ x: g.x, y: g.y, z: g.z, yaw: g.yaw, muzzle: g.muzzle, shots: g.shots, where: g.where, faceAt: (ct) => bullFace(g, ct) })),
      brazier: new THREE.Vector3(brz.x, brz.y + 0.95, brz.z),
    };
    sg.archers = ARCHERS;
    sg.volleyLandings = LANDINGS;
    sg.volleyLanding = (i) => LANDINGS[i] || null;
    sg.nightFires = nightFires;
    sg.camp = { horseLine: HORSE_LINE, fires, nightFires, tents };

    // labels (labels.js): the ram is 'ram' until the fire, 'burntRam' after it until it's put back
    ctx.tag('t1', () => T1axle, { r: 6 });
    ctx.tag('t2', () => T2axle, { r: 4.5 });
    ctx.tag('ram', () => (RAM.scorch > 0.05 ? null : RAM_TAG), { r: 2.6 });
    ctx.tag('burntRam', () => (RAM.scorch > 0.05 ? RAM_TAG : null), { r: 2.6 });
    { const p = spots.PAVISES[7], vv = ctx.v(p.x, p.y + 1.3, p.z); ctx.tag('pavise', () => vv, { r: 1.3 }); }
    { const g = lionGuns[2], vv = ctx.v(g.x, g.y + 1.3, g.z); ctx.tag('guns', () => vv, { r: 4 }); }
    { const vv = ctx.v(0, S.gatehouse.h + 1.0, -8.2); ctx.tag('bullGuns', () => vv, { r: 3.5 }); }
    { const vv = ctx.v(-14, ctx.groundY(-14, 70) + 2, 70); ctx.tag('camp', () => vv, { r: 12 }); }
    ctx.tag('lionBanner', () => BANNER_TAG, { r: 1.4, onTap: () => { tapAt = ctx.clock.elapsed; } });

    // camera floors: the engines, tents, wagons, guns, pavises and the ram (never over the castle's passages)
    for (const E of [T1, T2]) footprints.push({ x: E.x, z: E.z, hx: E.hw + E.out + 0.4, hz: E.len + 1.0, yaw: E.yaw, top: E.y + E.H + 1.2 });
    for (const g of lionGuns) footprints.push({ x: g.x, z: g.z, hx: g.big ? 1.4 : 1.0, hz: g.big ? 3.0 : 1.8, yaw: g.yaw, top: g.y + 2.6 });
    for (const p of pavises) footprints.push({ x: p.x, z: p.z, hx: 0.6, hz: 0.6, yaw: p.face, top: p.y + 2.4 });
    ctx.addCamFloor((x, z) => {
      let h = null;
      for (const f of footprints) {
        const dx = x - f.x, dz = z - f.z;
        if (f.r) { if (dx * dx + dz * dz < f.r * f.r && (h === null || f.top > h)) h = f.top; continue; }
        const c = Math.cos(f.yaw), s = Math.sin(f.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
        if (Math.abs(lx) < f.hx && Math.abs(lz) < f.hz && (h === null || f.top > h)) h = f.top;
      }
      const dx = x - RAM.x, dz = z - RAM.z, c = Math.cos(RAM.yaw), s = Math.sin(RAM.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) < 1.9 && Math.abs(lz) < 2.7) { const top = RAM.y + 3.4; if (h === null || top > h) h = top; }
      return h;
    });
    update(ctx.clock.elapsed, 0);
  }

  // =====================================================================================================
  // UPDATE (a pure function of the cycle time; nothing allocated)
  // =====================================================================================================
  let aimed = false;
  // newworks.js builds T3 (it initialises after this file): fly its stones from its own sling (ctx.siege.t3)
  let T3E = null;
  function adoptT3() {
    const T = ctx.siege && ctx.siege.t3;
    if (!T || !T.shots) return;
    T3E = T;
    for (const s of stoneShots) {
      if (s.E) continue;
      const sh = T.shots.find((q) => Math.abs(q.release - s.release) < 0.01);
      if (!sh) continue;
      if (sh.P0) s.P0 = sh.P0;
      if (sh.leave !== undefined) s.tRel = sh.leave;
      if (T.stoneR) s.r = T.stoneR;
    }
  }
  function update(t) {
    const ct = ctx.cycle.t;
    if (!aimed) { aimed = true; adoptT3(); makeArrows(); }   // everyone has initialised by the first frame
    FU.uFT.value = t;
    FU.uFA.value = 0.16 + 0.12 * ctx.wind.strength;
    { const u = (ctx.clock.elapsed - tapAt) / 4; FU.uFTap.value = u >= 0 && u < 1 ? Math.sin(PI * u) : 0; }

    trebState(T1, ct, ST1);
    placeTreb(T1, ST1, BN.t1);
    const wa = windAngle(T1, ct);
    for (let side = -1; side <= 1; side += 2) {
      _m.makeTranslation(side * T1.wheel.x, T1.wheel.y, T1.wheel.z).multiply(_m2.makeRotationX(wa));
      setBone(side < 0 ? BN.t1.wheelL : BN.t1.wheelR, _m2.multiplyMatrices(T1.M, _m));
    }
    ctx.siege.t1.wheelAngle = wa;
    windRope(T1, BN.t1.rope, ct, _v.set(0, T1.wheel.y + 0.38, T1.wheel.z));
    placeBraces(ct);
    trebState(T2, ct, ST2);
    placeTreb(T2, ST2, BN.t2);
    const ca = windAngle(T2, ct);
    _m.makeTranslation(0, 0, T2.capstan.z).multiply(_m2.makeRotationY(ca));
    setBone(BN.t2.capstan, _m2.multiplyMatrices(T2.M, _m));
    ctx.siege.t2.capstanAngle = ca;
    windRope(T2, BN.t2.rope, ct, _v.set(0, 0.45, T2.capstan.z + 0.3));
    placeRam(ct);
    FU.uScorch.value = RAM.scorch;
    RAM_TAG.set(RAM.x, RAM.y + 2.6, RAM.z);
    for (const g of lionGuns) {
      const r = recoilAt(g, ct, g.big ? 0.16 : 0.28);
      _m.makeTranslation(0, 0, -r);
      setBone(BN.lionBarrel[g.i], _m2.multiplyMatrices(g.barrelBase, _m));
      const sh = shutterAt(g, ct);
      ctx.siege.guns.lion[g.i].shutter = sh;
      _m.makeTranslation(g.hinge[0], g.hinge[1], g.hinge[2]).multiply(_m2.makeRotationX(-1.32 * sh));
      setBone(BN.lionShutter[g.i], _m2.multiplyMatrices(g.M, _m));
    }
    for (const g of bullGuns) {
      _m.compose(g.base, _q.setFromAxisAngle(UP, bullFace(g, ct)), _s.set(1, 1, 1)).multiply(_m2.makeTranslation(0, 0, -recoilAt(g, ct, 0.22)));
      setBone(BN.bullBarrel[g.i], _m);
    }
    placeFlashes(ct);
    placeArrows(ct);
    placeSmoke(ct);
    placeDebris(ct);
    placeFlames(t, ct);
    placeGlows(t, ct);
  }

  // the winding rope from the drum (or capstan) to the arm: there while it's being wound, unhooked before the shot
  function windRope(E, bone, ct, drumLocal) {
    let k = 0;
    for (let i = 0; i < E.winds.length; i++) { const a = E.winds[i][0], b = E.winds[i][1]; k = Math.max(k, smooth((ct - (a - 0.8)) / 0.6) * (1 - smooth((ct - (b + 0.4)) / 0.5))); }
    if (k <= 0.001) { setBone(bone, ZERO); return; }
    const a = _v2.copy(drumLocal).applyMatrix4(E.M);
    const b = _v3.set(0, E.L * 0.72, 0).applyMatrix4(E.armM).applyMatrix4(E.M);
    ropeBone(bone, a, _v.copy(b), k);
  }

  function placeFlashes(ct) {
    let n = 0;
    for (const s of TM.gunShots) {
      const age = ct - s.t;
      if (age < 0 || age >= 0.2 || n >= 4) continue;
      const fx = Math.sin(s.face), fz = Math.cos(s.face), k = Math.sin(PI * age / 0.2), sz = (s.big ? 1.1 : 0.6) * k;
      _v.copy(s.muzzle); _v.x += fx * 0.5 * k; _v.z += fz * 0.5 * k;
      _q.setFromAxisAngle(UP, s.face).multiply(_q2.setFromAxisAngle(ZAX, ct * 9));
      flashMesh.setMatrixAt(n++, _m.compose(_v, _q, _s.set(0.8 * sz, 0.8 * sz, 1.6 * sz)));
    }
    flashMesh.count = n;
    flashMesh.instanceMatrix.needsUpdate = true;
  }

  const _a = new THREE.Vector3();
  function placeArrows(ct) {
    let n = 0;
    const day1Gone = 1 - smooth((ct - DAY1_CLEAR[0]) / (DAY1_CLEAR[1] - DAY1_CLEAR[0]));
    if (ct < CLEAR_AT) for (const a of arrows) {
      if (ct < a.t0) break;
      let sc = 1;
      if (a.day1) { if (ct >= DAY1_CLEAR[1]) continue; if (ct > a.t1) sc = day1Gone; }
      if (ct < a.t1) {
        const s = (ct - a.t0) / (a.t1 - a.t0);
        _a.lerpVectors(a.P0, a.P1, s); _a.y += 4 * a.h * s * (1 - s);
        _v.subVectors(a.P1, a.P0); _v.y += 4 * a.h * (1 - 2 * s);
        _q.setFromUnitVectors(ZAX, _v.normalize());
      } else if (a.type === 'stick') { _a.copy(a.rest); _q.copy(a.qHit); }
      else if (a.type === 'sink') {
        const u = (ct - a.t1) / 0.35; if (u >= 1) continue;
        _a.copy(a.P1); _a.y -= 0.3 * u; _q.copy(a.qHit); sc = 1 - u;
      } else {
        const tau = ct - a.t1;
        if (tau < a.tFall) {
          const u = tau / a.tFall;
          _a.lerpVectors(a.P1, a.foot, u); _a.y = a.P1.y - 0.5 * 9.8 * tau * tau; if (_a.y < a.foot.y) _a.y = a.foot.y;
          _q.slerpQuaternions(a.qHit, a.qLie, smooth(u));
        } else {
          if (a.sinkAfter) { const u = (tau - a.tFall) / 0.3; if (u >= 1) continue; sc = 1 - u; }
          _a.copy(a.foot); _a.y += 0.02; _q.copy(a.qLie);
          if (!a.sinkAfter) { _a.x += Math.sin(a.t0 * 7) * 0.05; }
        }
      }
      if (sc < 0.01) continue;
      if (n >= ARROW_CAP) break;
      arrowMesh.setMatrixAt(n++, _m.compose(_a, _q, _s.set(sc, sc, sc)));
    }
    arrowMesh.count = n;
    arrowMesh.instanceMatrix.needsUpdate = true;
  }

  function placeSmoke(ct) {
    let n = 0;
    // start at the first puff that could still be alive
    let lo = 0, hi = puffs.length;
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

  const STONE_COL = new THREE.Color(), BALL_COL = new THREE.Color();
  let nDeb = 0;
  const SPIN_AX = new THREE.Vector3(0.6, 0.7, 0.3).normalize();
  function emit(x, y, z, r, col, spin) {
    if (nDeb >= N_DEB) return;
    _q.setFromAxisAngle(SPIN_AX, spin);
    debrisMesh.setMatrixAt(nDeb, _m.compose(_v.set(x, y, z), _q, _s.set(r, r, r)));
    debrisMesh.setColorAt(nDeb, col);
    nDeb++;
  }
  function placeDebris(ct) {
    nDeb = 0;
    if (STONE_COL.r === 0) { STONE_COL.copy(L(COL.stoneLight)); BALL_COL.copy(L(COL.stone)); }
    // the trebuchet stones: loaded into the pouch, whirled with the sling, then flying; T3's from its launch point
    for (const s of stoneShots) {
      if (ct < s.load || ct >= (s.hit === 'splash' ? s.impact + 0.02 : s.impact)) continue;
      if (ct < s.tRel) {
        const k = easeOut(win(ct, s.load, s.load + 0.5));
        if (s.E) { _v2.copy(s.E.pouch); _v2.y += s.r * 0.5; }
        else if (T3E && T3E.pouchAt) { T3E.pouchAt(ct, _v2); _v2.y += s.r * 0.5; }
        else continue;
        emit(_v2.x, _v2.y, _v2.z, s.r * k, STONE_COL, 0.3);
      } else {
        const u = (ct - s.tRel) / (s.impact - s.tRel);
        _v2.lerpVectors(s.P0, s.P1, u); _v2.y += 4 * s.apex * u * (1 - u);
        emit(_v2.x, _v2.y, _v2.z, s.r, STONE_COL, u * 9);
      }
    }
    for (const s of TM.gunShots) {
      const end = s.side === 'lion' ? s.hitAt : s.hitAt + 0.3;
      if (ct < s.t || ct >= end) continue;
      const r = s.side === 'lion' ? (s.big ? 0.27 : 0.15) : 0.13;
      if (ct < s.hitAt) {
        const u = (ct - s.t) / (s.hitAt - s.t), arc = s.side === 'lion' ? 0.6 : 3;
        emit(lerp(s.muzzle.x, s.hit[0], u), lerp(s.muzzle.y, s.hit[1], u) + 4 * arc * u * (1 - u), lerp(s.muzzle.z, s.hit[2], u), r, BALL_COL, u * 6);
      } else emit(s.hit[0], s.hit[1] + r - 2 * r * smooth((ct - s.hitAt) / 0.3), s.hit[2], r, BALL_COL, 0);
    }
    for (const d of debris) {
      const age = ct - d.t0;
      if (age < 0) continue;
      let x, y, z, r = d.r, spin;
      if (age < d.tLand) {
        x = d.p[0] + d.v[0] * age; z = d.p[2] + d.v[2] * age; y = d.p[1] + d.v[1] * age - 0.5 * d.g * age * age; spin = d.spin * age;
        if (d.emerge) r *= smooth(age / 0.15);
      } else {
        if (d.mode === 'handoff') continue;
        const tl = d.tLand, after = age - tl;
        x = d.p[0] + d.v[0] * tl; z = d.p[2] + d.v[2] * tl; y = d.land; spin = d.spin * tl;
        if (d.mode === 'vanish') { const u = after / 0.25; if (u >= 1) continue; r *= 1 - u; y -= 0.2 * u; }
        else if (d.mode === 'fade') { const u = (after - d.stay) / 0.5; if (u >= 1) continue; if (u > 0) r *= 1 - u; }
        else if (ct >= CLEAR_AT) continue;
      }
      emit(x, y, z, r, d.col, spin);
    }
    debrisMesh.count = nDeb;
    debrisMesh.instanceMatrix.needsUpdate = true;
    if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
  }

  const _fp = new THREE.Vector3();
  function placeFlames(t, ct) {
    const nF = flames.length;
    for (let k = 0; k < nF; k++) {
      const f = flames[k];
      let big = 1;
      if (f.kind === 'cook') big = 1 + 0.55 * cookNight(ct, f.k);
      else if (f.kind === 'camp') big = campNight(ct, f.k);
      if (big < 0.02) { flameMesh.setMatrixAt(k * 2, ZERO); flameMesh.setMatrixAt(k * 2 + 1, ZERO); continue; }
      const s = f.s * big * (0.85 + 0.15 * Math.sin(t * 9 + k * 2.1) + 0.08 * Math.sin(t * 23 + k));
      const h = f.kind === 'coal' ? 0.25 : 1;
      flameMesh.setMatrixAt(k * 2, _m.compose(_v.set(f.x, f.y, f.z), _q.setFromAxisAngle(UP, t * 1.3 + k), _s.set(0.2 * s, 0.22 * s * h, 0.2 * s)));
      const s2 = s * (0.8 + 0.2 * Math.sin(t * 13 + k * 3.3));
      flameMesh.setMatrixAt(k * 2 + 1, _m.compose(_v.set(f.x, f.y + 0.02, f.z), _q.setFromAxisAngle(UP, -t * 1.7 + k), _s.set(0.11 * s2, 0.16 * s2 * h, 0.11 * s2)));
    }
    // the ram's fire: small flames on the bared planks, spreading up toward the ridge as it grows (on the roof only)
    const F = RAM.fire;
    for (let i = 0; i < RAMF; i++) {
      const idx = nF * 2 + i;
      const fi = i === 0 ? (F > 0 ? Math.max(0.35, clamp01(F * 1.6)) : 0) : clamp01((F * 1.25 - i * 0.12) / 0.3);
      if (fi < 0.02) { flameMesh.setMatrixAt(idx, ZERO); continue; }
      const o = FLAME_OFF[i];
      _fp.set(o[0], o[1], o[2]).applyMatrix4(SITE_W);
      const fl = 0.8 + 0.2 * Math.sin(t * 11 + i * 2.7) + 0.1 * Math.sin(t * 27 + i * 1.3);
      const s = FLAME_S[i] * fi * fl;
      flameMesh.setMatrixAt(idx, _m.compose(_fp, _q.setFromAxisAngle(UP, t * (1.5 + 0.3 * i) + i), _s.set(s, s * (1.1 + 0.25 * Math.sin(t * 7 + i)), s)));
    }
    flameMesh.instanceMatrix.needsUpdate = true;
  }

  function placeGlows(t, ct) {
    const g = glowPts.geometry, A = g.attributes.aGlow.array, P = g.attributes.position.array;
    const night = 1 - ctx.light.day;
    const F = RAM.fire;
    const fl = 0.85 + 0.1 * Math.sin(t * 9.3) + 0.05 * Math.sin(t * 23.1);
    for (let i = 0; i < GLOW_SPOTS.length; i++) {
      const G = GLOW_SPOTS[i];
      let a = 0;
      if (G.kind === 'ram' || G.kind === 'ramWide') {
        P[i * 3] = SITE_P.x; P[i * 3 + 1] = SITE_P.y + (G.kind === 'ram' ? 0.45 : 0.2); P[i * 3 + 2] = SITE_P.z;
        a = F * fl * (G.kind === 'ram' ? 1 : 0.45) * (0.4 + 0.6 * night);
      } else if (G.kind === 'camp') a = campNight(ct, G.k) * (0.25 + 0.75 * night) * (0.85 + 0.15 * Math.sin(t * 7 + i * 1.7));
      else if (G.kind === 'lantern') a = env(ct, TM.t1Repair[0] - 1, TM.t1Repair[0], TM.t1Repair[1] + 1, TM.t1Repair[1] + 2.5) * (0.85 + 0.1 * Math.sin(t * 6.1));
      A[i] = a;
    }
    g.attributes.aGlow.needsUpdate = true;
    g.attributes.position.needsUpdate = true;
    const el = ctx.renderer.domElement;
    glowMat.uniforms.uScale.value = el.height / (2 * Math.tan(ctx.camera.fov * PI / 360));
  }

  window.Scene.register({ name: 'siegeworks', init, update });
})();
