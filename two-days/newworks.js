// newworks.js: the new works of the two-day siege (DESIGN.md 2, 5, 7, 9; research.md 6a, 17c, 17d; the times are
// SIEGE.times in index.html, the source of truth).
//   T3, the great trebuchet at SIEGE.t3, facing SIEGE.t3Face: T1's Warwick look (picture 7) at 1.2 times its size
//     (the axle 8.4 m up, the arm 11.5 + 2.9 m, about 20 m to the tip when it stands), two treadwheels, a hinged open
//     box of earth, a sling lying in a trough. All of day one and day two's dawn the patch is bare earth with marking
//     stakes and a cord. It goes up as a time-lapse in the stages of SIEGE.times.t3Build (each timber grows into place:
//     sleepers and sills from 405, the side frames and the treadwheels 421-428, the axle, the arm 431-436, the empty box
//     436-440), its box fills with earth in four basket-loads (441.5, 444, 446.5, 449), the sling is hung (446-449.5),
//     and it shoots its three stones of SIEGE.times.treb (engine 't3'): wound down by the treadwheels, loaded, let go
//     (the box drops and swings, the arm whips up, the sling whirls round and opens). siegeworks.js flies the stones from
//     ctx.t3 (below). Under the final mist (586.5-595) it comes down again in reverse, to the bare patch.
//   The engine carts (research 17c: timbers carried to the siege and put together there): four two-wheeled carts of
//     squared timbers and a covered baggage wagon, each drawn by two cart horses abreast (CHARACTERS.horse, livery
//     'cart': collar, hames, traces, swingletree) on a pole and doubletree. They come down the south-east road with the
//     column (SIEGE.times.column: 1.9 m/s, 16-34 m behind the head; the wagon 70 m), the carts turn off at the foot of
//     the hill (carts.turnOff) and jog along SIEGE.paths.cartTrack to T3, stopping one behind another (cart 0 at
//     SIEGE.cartUnload at atT3[0], each later one 7.2 m further back at its own atT3), and their timbers slide off onto
//     the ground beside them over the unload window (cart k's while its stage of T3 goes up). The wagon stops at the
//     column's end. All stay, left behind when the Lions go, and fold away under the final mist.
//   The new Lions' leafy huts (Caerlaverock: "many a large tree cut down to make huts"): five domes of green boughs at
//     SIEGE.huts.at, each rising over its window in SIEGE.times.huts.rise (a frame of bent poles, then the boughs).
//   The fascine causeway (Vegetius IV.16; Ypres 1383): 20 brushwood bundles and 10 basket-loads of earth tipped into the
//     strip of moat east of the bridge at the times in SIEGE.times.causeway, a rough path growing from the south bank to
//     the wall foot, then three plank sections laid (449.2-452.8). Four wheeled pavises (Vegetius IV.15, plutei) roll out
//     from where they've stood all along beside the Lion pavise line (402-412), creep north with the fill
//     (pavisesFront), pull back to the bank either side of the path (456-466) and roll home under the mist. The causeway
//     is walkable ground (ctx.addSurface) exactly while it's there.
//   The Lion guard's small fire at SIEGE.guardFire: a ring of stones and two logs (cold by day); lit at 247
//     (times.guard.fireLit), burning low as he dozes, embers by day two's dawn, out by 348; a warm flicker and a glow
//     (ctx.addLantern, kept out of sight until it's lit).
//
// Shared on ctx (pure functions of the cycle time `ct`, plus current values set each frame in update):
//   ctx.t3 = { x, y, z, yaw, face, M (engine to world), H, L, Sh, R, stoneR, D (the arm's whip, s),
//     axle (world), tip, pouch (current world points), pouchAt(ct, out) → out (world: the sling's pouch, where the stone
//     rides from `load` until `leave`), tipAt(ct, out), armAt(ct) → the arm's angle (0 upright, + wound back),
//     shots: [{ id, wind, load, release, leave (= release + D: the stone leaves the pouch), impact, at (Vector3),
//       P0 (Vector3: the stone's centre as it leaves), hit, damage }],
//     winds, loads, triggers, wheels [world centres], wheelAxis, wheelR, treadR, wheelFloor, wheelAngle (current),
//     wheelAngleAt(ct), wheelSpeedAt(ct), catchAt, trough, trigger (world points for the crew), build (= t3Build),
//     exists(ct), builtAt(ct) → 0..1 }   (also ctx.siege.t3)
//   ctx.causeway = { x0, x1, z0, z1, x, rows [z], topAt(x, z, ct) → height or null (what ctx.addSurface sees),
//     bundles: [{ row, t0 (leaves the carrier's shoulder), t (lands), x, z, y (its centre at rest), top, from (Vector3:
//       its centre on the shoulder at t0), stand: [x, z] (where its carrier stands to tip it) }],
//     earth: [{ row, t0 (the basket starts to tip), t (it's all in), x, z, top, from (Vector3: the basket at t0), stand }],
//     planks: [{ t0, t, z0, z1, top }], paviseFront(ct) → z, paviseAt(i, ct, out) → out { x, y, z, yaw },
//     pavises: [{ x, y, z, yaw }] (current), built(ct) → 0..1 }
//   ctx.carts = [{ kind 'cart'|'wagon', x, y, z, yaw, pitch, visible, seat (world: on the load, for a riding
//     carpenter), walker (world: beside the near horse), at(ct, out) → out { x, z, yaw, d, v } (the cart's centre) }]
//   ctx.huts = { at, rise, amtAt(k, ct) → 0..1 }
//
// Draws: one skinned mesh for every timber, cart, hut, bundle and pavise (rigid bones, vertex colours), one baked rig
// for the ten cart horses, the fire's flames (instanced); the static stakes, patch and fire ring merge into the world.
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
  const hyp = Math.hypot;
  const wrapA = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };

  // colours (as siegeworks.js, research 4e; the greens of the huts from the meadow's palette)
  const COL = {
    oak: 0x7a5a3a, oakDark: 0x5e4630, oakLight: 0x94724c, oakCut: 0xc29a68, iron: 0x3b3936, rope: 0xc9b282,
    canvas: 0xe9dfc8, blue: 0x2f4f9a, gold: 0xe3b52f, stone: 0x9d978b, stoneLight: 0xb8b09c, earth: 0x6e5a40,
    earthDark: 0x58472f, earthLight: 0x86704f, ash: 0x4a4440, door: 0x2c241a, twig: 0x7d6442, twigDark: 0x5c4a32, twigEnd: 0xa3875c,
    leaf: [0x5f8a3a, 0x6f9a42, 0x4f7a34, 0x7ea24a, 0x668f3c], leafDry: 0x9ba04c, bough: 0x6b5236, patch: 0x8a7556,
    patchDark: 0x75624a, stake: 0xb59a6c,
  };

  let ctx, S, TM;
  const UP = new THREE.Vector3(0, 1, 0), ZAX = new THREE.Vector3(0, 0, 1);
  const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _s = new THREE.Vector3();
  const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---------- geometry: pieces with baked vertex colours, merged into one geometry per builder ----------
  // Triangles are collected in the bone's own (bind) frame, which is the identity: a piece is placed by opt.m and B.M.
  // The shade darkens toward y = 0 of that frame (plus B.y0); B.flat shades a moving part evenly.
  function builder(skinned) { return { pos: [], col: [], bone: [], skinned, M: new THREE.Matrix4(), shadeH: 3, lo: 0.66, y0: 0, flat: 0, b: 0 }; }
  function X(x, y, z, rx, ry, rz, sx, sy, sz) {
    return new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
      new THREE.Vector3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
  }
  const linCache = new Map();
  const L = (hex) => { let c = linCache.get(hex); if (!c) { c = ctx.lin(hex); linCache.set(hex, c); } return c; };
  function put(B, geo, hex, opt) {
    opt = opt || {};
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (opt.m) g.applyMatrix4(opt.m);
    const lp = g.attributes.position.array.slice();
    g.applyMatrix4(B.M);
    const wp = g.attributes.position.array, n = wp.length / 3, tint = opt.t || 1;
    for (let i = 0; i < n; i += 3) {
      const cx = (lp[i * 3] + lp[i * 3 + 3] + lp[i * 3 + 6]) / 3, cy = (lp[i * 3 + 1] + lp[i * 3 + 4] + lp[i * 3 + 7]) / 3, cz = (lp[i * 3 + 2] + lp[i * 3 + 5] + lp[i * 3 + 8]) / 3;
      const c = L(opt.col ? opt.col(cx, cy, cz, i / 3) : hex);
      const j = 0.95 + 0.1 * ctx.hash(Math.round(cx * 50), Math.round(cy * 50), Math.round(cz * 50), 7);
      for (let k = 0; k < 3; k++) {
        const vi = i + k, y = lp[vi * 3 + 1] + B.y0;
        const sh = opt.sh === false ? 1 : B.flat ? B.flat : B.lo + (1 - B.lo) * clamp01(y / B.shadeH);
        const f = sh * j * tint;
        B.pos.push(wp[vi * 3], wp[vi * 3 + 1], wp[vi * 3 + 2]);
        B.col.push(c.r * f, c.g * f, c.b * f);
        if (B.skinned) B.bone.push(B.b);
      }
    }
    g.dispose();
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
    }
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  const box = (w, h, d, a, b, c) => new THREE.BoxGeometry(w, h, d, a || 1, b || 1, c || 1);
  const cylX = (r, len, seg, open) => new THREE.CylinderGeometry(r, r, len, seg || 8, 1, !!open).rotateZ(PI / 2);
  const rock = (r, seed, amt) => ctx.jitterGeo(new THREE.IcosahedronGeometry(r, 0), (amt === undefined ? 0.35 : amt) * r, seed);
  // a square timber from a to b, w thick
  function beam(B, a, b, w, hex, opt) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1));
    if (opt && opt.m) m.premultiply(opt.m);
    put(B, box(w, len, (opt && opt.d) || w), hex, Object.assign({}, opt, { m }));
  }
  // an alternating colour round an axis (planks on a drum, spokes on a wheel's face)
  const around = (n, a, b, axis) => (cx, cy, cz) => {
    const ang = axis === 'x' ? Math.atan2(cy, cz) : Math.atan2(cx, cz);
    return Math.floor((ang + TAU) / (TAU / n)) % 2 ? a : b;
  };

  // ---------- the bones: rigid parts of the one skinned mesh ----------
  const bones = [];
  function nb() { const b = new THREE.Bone(); b.matrixAutoUpdate = false; bones.push(b); return bones.length - 1; }
  function setBone(i, m) { const b = bones[i]; b.matrix.copy(m); b.matrixWorldNeedsUpdate = true; }
  // a growth about an anchor: mode 'x' | 'y' | 'z' | 'u' (all three), amount k (0..1), written into out
  function growM(out, mode, k, ax, ay, az) {
    k = Math.max(k, 1e-3);
    const sx = mode === 'x' || mode === 'u' ? k : 1, sy = mode === 'y' || mode === 'u' ? k : 1, sz = mode === 'z' || mode === 'u' ? k : 1;
    return out.set(sx, 0, 0, ax * (1 - sx), 0, sy, 0, ay * (1 - sy), 0, 0, sz, az * (1 - sz), 0, 0, 0, 1);
  }

  // ---------- paths: polylines rounded at the corners, walked by distance (extended straight past either end) ----------
  function roundPts(pts, r) {
    const out = [[pts[0][0], pts[0][1]]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1];
      const l1 = hyp(b[0] - a[0], b[1] - a[1]), l2 = hyp(c[0] - b[0], c[1] - b[1]);
      const rr = Math.min(r, l1 * 0.45, l2 * 0.45);
      const p = [b[0] - (b[0] - a[0]) / l1 * rr, b[1] - (b[1] - a[1]) / l1 * rr], q = [b[0] + (c[0] - b[0]) / l2 * rr, b[1] + (c[1] - b[1]) / l2 * rr];
      for (let k = 0; k <= 8; k++) {
        const u = k / 8, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
        out.push([w0 * p[0] + w1 * b[0] + w2 * q[0], w0 * p[1] + w1 * b[1] + w2 * q[1]]);
      }
    }
    out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
    return out;
  }
  function Path(pts) {
    this.p = pts; this.c = [0];
    for (let i = 1; i < pts.length; i++) this.c.push(this.c[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.L = this.c[this.c.length - 1];
  }
  Path.prototype.xz = function (d, out) {
    const p = this.p, c = this.c, n = p.length;
    let i = 1;
    if (d >= this.L) i = n - 1; else while (i < n - 1 && c[i] < d) i++;
    const k = (d - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]);
    out[0] = lerp(p[i - 1][0], p[i][0], k); out[1] = lerp(p[i - 1][1], p[i][1], k);
    return out;
  };
  const _pa = [0, 0], _pb = [0, 0];
  Path.prototype.yaw = function (d) {
    const a = this.xz(d - 0.45, _pa), b = this.xz(d + 0.45, _pb);
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  };
  Path.prototype.near = function (x, z) {
    let best = 1e9, bd = 0;
    for (let i = 1; i < this.p.length; i++) {
      const ax = this.p[i - 1][0], az = this.p[i - 1][1], ex = this.p[i][0] - ax, ez = this.p[i][1] - az, L2 = ex * ex + ez * ez;
      const u = clamp01(((x - ax) * ex + (z - az) * ez) / Math.max(1e-9, L2)), dd = hyp(x - ax - ex * u, z - az - ez * u);
      if (dd < best) { best = dd; bd = this.c[i - 1] + u * Math.sqrt(L2); }
    }
    return bd;
  };
  // a walk of length Ln over dur seconds, easing up to speed over ra and down over rb (jerk-free), as people.js
  function easeAB(Ln, dur, ra, rb) {
    ra = Math.min(ra, dur * 0.5); rb = Math.min(rb, dur - ra);
    const v = Ln / Math.max(1e-6, dur - 0.5 * ra - 0.5 * rb);
    return (s) => {
      if (s <= 0) return 0;
      if (s >= dur) return Ln;
      if (s > dur - rb && rb > 0) { const u = (dur - s) / rb; return Ln - v * rb * (u * u * u - 0.5 * u * u * u * u); }
      if (s < ra) { const u = s / ra; return v * ra * (u * u * u - 0.5 * u * u * u * u); }
      return v * (0.5 * ra + (s - ra));
    };
  }

  // =====================================================================================================
  // T3, THE GREAT TREBUCHET (research 6a: Vemming Hansen's and Warwick's machines; Villard's hopper "full of earth")
  // Engine frame: +z toward the target, x across, y up, origin on the ground under the axle. The arm's angle phi: 0
  // stands straight up (the box down); positive tips the long arm back (-z) and down.
  // =====================================================================================================
  const E = {
    H: 8.4, L: 11.5, Sh: 2.9, R: 6.6, hw: 1.8, len: 6.6, th: 0.48, out: 3.7,
    box: { hang: 0.66, w: 2.8, h: 2.5, d: 2.4 }, wheel: { r: 2.9, x: 3.25, y: 3.05, z: -4.1, post: 4.25, w: 1.2 },
    stoneR: 0.5, lift: 6.6, D: 0.9, tipY0: 1.4, floor: 0.55,
    // the filling staging (integration): deck top y, from z0 to z1 (engine frame), half-width xw; the ramp down to z
    // rampTo; the earth heaps on it [x, z]; where the carpenters stand to tip [x, z]
    stage: { y: 2.3, z0: 1.75, z1: 3.7, xw: 1.4, rampTo: 7.4, rampW: 1.1, heaps: [[1.0, 3.2], [-1.0, 3.2]], tips: [[0.6, 2.05], [-0.6, 2.05]] },
  };
  const A1 = 45 * PI / 180, A2 = 62 * PI / 180, B_REL = -300 * PI / 180, B_HANG = -PI / 2 - TAU;
  const WHEEL_TURN = 1.1 * PI;
  const BT = {};          // T3's bones by name
  let T3SHOTS = [];       // its entries in SIEGE.times.treb
  // the build (SIEGE.times.t3Build), and the taking down under the final mist (mistFull 586-596), per part:
  // [grows from, to, shrinks from, to, mode, anchor x, y, z] in the engine's frame
  let PARTS = null;
  function makeParts() {
    const B = TM.t3Build, th = E.th, len = E.len, F = B.frame, A = B.aFrames;
    const f = (k) => lerp(F[0], F[1], k), a = (k) => lerp(A[0], A[1], k);
    PARTS = {
      sleepers: [f(0), f(0.17), 593.6, 595.0, 'y', 0, -0.62, 0],
      sillL: [f(0.13), f(0.37), 593.2, 594.8, 'z', 0, 0, -len],
      sillR: [f(0.2), f(0.44), 593.3, 594.9, 'z', 0, 0, -len],
      crossB: [f(0.4), f(0.53), 593.0, 594.5, 'x', 0, 0, 0],
      crossF: [f(0.47), f(0.6), 593.0, 594.5, 'x', 0, 0, 0],
      crossM: [f(0.53), f(0.7), 592.8, 594.4, 'x', 0, 0, 0],
      trough: [f(0.7), f(0.97), 592.5, 594.2, 'y', 0, 0, 0],
      sideL: [a(0), a(0.36), 591.6, 593.4, 'y', 0, th, 0],
      sideR: [a(0.11), a(0.47), 591.7, 593.5, 'y', 0, th, 0],
      kingL: [a(0.29), a(0.57), 591.4, 593.0, 'y', 0, th, 0],
      kingR: [a(0.37), a(0.66), 591.4, 593.0, 'y', 0, th, 0],
      tieL: [a(0.57), a(0.86), 591.0, 592.4, 'z', 0, 0, 0],
      tieR: [a(0.64), a(0.93), 591.0, 592.4, 'z', 0, 0, 0],
      wframe: [a(0.43), a(0.79), 591.0, 592.8, 'y', 0, 0, 0],
      waxle: [a(0.71), a(0.93), 590.6, 591.6, 'x', 0, 0, 0],
      wheelL: [a(0.79), a(1), 590.2, 591.4, 'u', 0, 0, 0],
      wheelR: [a(0.82), a(1), 590.2, 591.4, 'u', 0, 0, 0],
      axle: [B.axle[0], B.axle[1] - 0.5, 590.0, 591.0, 'x', 0, 0, 0],
      arm: [B.arm[0], B.arm[1] - 0.5, 588.0, 590.4, 'y', 0, 0, 0],
      box: [B.box[0], B.box[1] - 0.5, 587.2, 588.8, 'y', 0, 0, 0],
      stage: [B.axle[0], B.arm[0] + 1, 592.4, 593.6, 'y', 0, 0, 0],   // up before the first basket (fill[0])
      sling: [B.sling[0], B.sling[1], 586.5, 587.5, 'z', 0, 0, 0],
    };
  }
  // (integration) Under the final mist T3 isn't taken down in view: its arm and A-frames stand well above the mist's
  // top (about 6 m), so it fades out whole inside the mist over T3_FADE (a soft screen-door dissolve of its own
  // triangles, uDis below), and only then, unseen, do its parts fold away to the bare patch.
  const T3_FADE = [586.8, 591.8];
  function partK(name, ct) {
    const p = PARTS[name];
    if (ct >= 586 && ct < T3_FADE[1] + 0.2) ct = 585.9;   // whole while it fades
    return Math.min(smooth((ct - p[0]) / (p[1] - p[0])), 1 - smooth((ct - p[2]) / (p[3] - p[2])));
  }
  const DIS = { uDis: { value: 0 } };
  function prepT3() {
    E.x = S.t3[0]; E.z = S.t3[1]; E.yaw = S.t3Face;
    E.y = ctx.groundY(E.x, E.z);
    E.M = new THREE.Matrix4().compose(new THREE.Vector3(E.x, E.y, E.z), new THREE.Quaternion().setFromAxisAngle(UP, E.yaw), new THREE.Vector3(1, 1, 1));
    E.phiC = Math.acos((E.tipY0 - E.H) / E.L);
    const phiL = Math.acos((E.lift - E.H) / E.L);
    E.uLift = Math.sqrt((E.phiC - phiL) / (E.phiC + A1));
    E.bLift = -Math.asin((E.lift - E.floor) / E.R);
    E.tip = new THREE.Vector3(); E.shortEnd = new THREE.Vector3(); E.armM = new THREE.Matrix4();
    T3SHOTS = TM.treb.filter((s) => s.engine === 't3');
    E.winds = T3SHOTS.map((s) => s.wind); E.loads = T3SHOTS.map((s) => s.load); E.triggers = T3SHOTS.map((s) => s.release);
  }
  function releasePhi(s) {
    if (s < E.D) { const u = s / E.D; return E.phiC - (E.phiC + A1) * u * u; }
    const s2 = s - E.D;
    if (s2 < 0.18) return -A1 - (A2 - A1) * easeOut(s2 / 0.18);
    const s3 = s2 - 0.18;
    return -A2 * Math.exp(-1.0 * s3) * Math.cos(2.2 * s3);
  }
  const boxSwing = (s) => (s < 0 ? 0 : 0.22 * Math.exp(-0.7 * s) * Math.sin(2.1 * s));
  // the arm, the box's swing and what the sling is doing at cycle time ct
  function t3State(ct, st) {
    st.phi = 0; st.psi = 0; st.mode = 'rest'; st.s = 0;
    for (let i = 0; i < T3SHOTS.length; i++) {
      const w = T3SHOTS[i].wind, r = T3SHOTS[i].release;
      if (ct < w[0]) break;
      st.psi = 0; st.s = 0;
      if (ct < w[1]) { st.phi = E.phiC * smooth((ct - w[0]) / (w[1] - w[0])); st.mode = 'rest'; }
      else if (ct < r) { st.phi = E.phiC; st.mode = 'rest'; }
      else { st.s = ct - r; st.phi = releasePhi(st.s); st.psi = boxSwing(st.s); st.mode = 'release'; }
    }
    return st;
  }
  const t3Wheel = (ct) => { let a = 0; for (const w of E.winds) a += WHEEL_TURN * smooth((ct - w[0]) / (w[1] - w[0])); return a; };
  const dsmooth = (ct, a, b) => { const u = (ct - a) / (b - a); return u <= 0 || u >= 1 ? 0 : 6 * u * (1 - u) / (b - a); };
  const t3WheelSpeed = (ct) => { let v = 0; for (const w of E.winds) v += WHEEL_TURN * dsmooth(ct, w[0], w[1]); return v; };
  const _mA = new THREE.Matrix4();
  function armInto(phi, M, tip, se) {
    M.makeTranslation(0, E.H, 0).multiply(_mA.makeRotationX(-phi));
    if (tip) tip.set(0, E.L, 0).applyMatrix4(M);
    if (se) se.set(0, -E.Sh, 0).applyMatrix4(M);
  }
  function armLocal(st) { armInto(st.phi, E.armM, E.tip, E.shortEnd); }
  // the pouch (engine frame) for the tip at (ty, tz): hanging below it, lying along the trough, or whirling out
  function pouchLocal(st, ty, tz, out) {
    const R = E.R;
    out.x = 0;
    if (st.mode === 'release') {
      const u = st.s / E.D;
      let beta = null;
      if (u < 1) { if (u > E.uLift) { const k = (u - E.uLift) / (1 - E.uLift); beta = E.bLift + (B_REL - E.bLift) * k * k; } }
      else {
        const s = st.s - E.D;
        if (s < 1.4) beta = B_REL + (B_HANG - B_REL) * easeOut(s / 1.4);
        else beta = -PI / 2 + 0.3 * Math.exp(-0.8 * (s - 1.4)) * Math.sin(2.6 * (s - 1.4));
      }
      if (beta !== null) { out.y = ty + R * Math.sin(beta); out.z = tz + R * Math.cos(beta); return out; }
    }
    if (ty - R > E.floor) { out.y = ty - R; out.z = tz; }
    else { const dy = ty - E.floor; out.y = E.floor; out.z = tz + Math.sqrt(Math.max(0, R * R - dy * dy)); }
    return out;
  }
  const STP = { phi: 0, psi: 0, mode: 'rest', s: 0 }, ST3 = { phi: 0, psi: 0, mode: 'rest', s: 0 };
  const PL = { x: 0, y: 0, z: 0 }, PLX = { x: 0, y: 0, z: 0 }, MX = new THREE.Matrix4(), TX = new THREE.Vector3();
  function pouchAt(ct, out) {
    t3State(ct, STP);
    armInto(STP.phi, MX, TX, null);
    pouchLocal(STP, TX.y, TX.z, PLX);
    return out.set(PLX.x, PLX.y, PLX.z).applyMatrix4(E.M);
  }
  function tipAt(ct, out) {
    t3State(ct, STP);
    armInto(STP.phi, MX, TX, null);
    return out.copy(TX).applyMatrix4(E.M);
  }

  function buildT3(K) {
    const { H, L: AL, Sh, hw, len, th, out } = E;
    K.M.identity(); K.shadeH = 6; K.lo = 0.62; K.y0 = 0; K.flat = 0;
    for (const n of ['sleepers', 'sillL', 'sillR', 'crossB', 'crossF', 'crossM', 'trough', 'sideL', 'sideR', 'kingL', 'kingR', 'tieL', 'tieR',
      'wframe', 'waxle', 'wheelL', 'wheelR', 'axle', 'arm', 'box', 'earth', 'sling', 'rope', 'stage']) BT[n] = nb();
    // the base: sleepers under the sill ends, two long sills, cross sills, the outrigger sill across the middle
    K.b = BT.sleepers;
    for (const sx of [-hw, hw]) for (const sz of [-len, 0, len]) put(K, box(th * 1.7, 0.8, th * 1.7), COL.oakDark, { m: X(sx, -0.22, sz) });
    K.b = BT.sillL; put(K, box(th, th, 2 * len + th), COL.oak, { m: X(-hw, th / 2, 0) });
    K.b = BT.sillR; put(K, box(th, th, 2 * len + th), COL.oak, { m: X(hw, th / 2, 0) });
    K.b = BT.crossB; put(K, box(2 * hw + th * 2, th * 0.9, th * 0.9), COL.oak, { m: X(0, th * 0.45, -len) });
    K.b = BT.crossF; put(K, box(2 * hw + th * 2, th * 0.9, th * 0.9), COL.oak, { m: X(0, th * 0.45, len) });
    K.b = BT.crossM; put(K, box(2 * (hw + out) + th, th * 0.9, th * 0.9), COL.oak, { m: X(0, th * 0.45, 0) });
    // the side frames: two raking legs, the king post, the outrigger strut, the tie, the bearing block and its strap
    for (const sx of [-1, 1]) {
      const x = sx * hw;
      K.b = sx < 0 ? BT.sideL : BT.sideR;
      beam(K, [x, th, -len * 0.92], [x, H, 0], th, COL.oak);
      beam(K, [x, th, len * 0.92], [x, H, 0], th, COL.oak);
      K.b = sx < 0 ? BT.kingL : BT.kingR;
      beam(K, [x, th, 0], [x, H - 0.2, 0], th * 0.9, COL.oakLight);
      beam(K, [sx * (hw + out), th * 0.8, 0], [x, H * 0.66, 0], th * 0.8, COL.oak);
      K.b = sx < 0 ? BT.tieL : BT.tieR;
      const yt = H * 0.42, zt = len * 0.92 * (1 - (yt - th) / (H - th));
      put(K, box(th * 0.7, th * 0.7, 2 * zt + th), COL.oakLight, { m: X(x, yt, 0) });
      put(K, box(th * 1.6, th * 1.0, th * 2.0), COL.oakDark, { m: X(x, H, 0) });
      put(K, box(th * 1.4, th * 0.12, th * 2.1), COL.iron, { m: X(x, H + th * 0.55, 0) });
    }
    K.b = BT.axle; put(K, cylX(0.2, 2 * hw + th * 2.2, 8), COL.iron, { m: X(0, H, 0) });
    // the trough the sling lies in (Middelaldercentret: a V-shaped trough), the catch, its hook, a coil of rope
    K.b = BT.trough;
    const tipZ = -E.L * Math.sin(E.phiC), tz0 = tipZ + 0.35, tz1 = 0.9, tl = tz1 - tz0;
    for (const sx of [-1, 1]) put(K, box(0.07, 0.56, tl), COL.oakLight, { m: X(sx * 0.26, 0.36, (tz0 + tz1) / 2, 0, 0, sx * 0.55) });
    for (let z = tz0 + 0.6; z < tz1; z += 2.6) put(K, box(1.05, 0.14, 0.24), COL.oakDark, { m: X(0, 0.07, z) });
    for (const sx of [-1, 1]) put(K, box(0.26, 1.45, 0.26), COL.oak, { m: X(sx * 0.66, 0.72, tipZ - 0.3) });
    put(K, box(1.6, 0.19, 0.24), COL.oakDark, { m: X(0, E.tipY0 - 0.36, tipZ - 0.3) });
    put(K, box(0.1, 0.36, 0.1), COL.iron, { m: X(0, E.tipY0 - 0.12, tipZ - 0.45) });
    put(K, new THREE.TorusGeometry(0.48, 0.14, 3, 7).rotateX(PI / 2), COL.rope, { m: X(hw + 1.1, 0.12, len - 1.0) });
    // the treadwheels' frame: posts and A-legs outside the side frames, a shared axle with the winding drum
    const Wh = E.wheel;
    K.b = BT.wframe;
    for (const sx of [-1, 1]) {
      const x = sx * Wh.post;
      beam(K, [x, 0, Wh.z - 1.3], [x, Wh.y + 0.18, Wh.z], th * 0.8, COL.oak);
      beam(K, [x, 0, Wh.z + 1.3], [x, Wh.y + 0.18, Wh.z], th * 0.8, COL.oak);
      put(K, box(th, th * 0.8, 3.3), COL.oakDark, { m: X(x, th * 0.4, Wh.z) });
      beam(K, [x, th * 0.6, Wh.z], [sx * hw, th * 0.6, Wh.z], th * 0.7, COL.oakDark);
    }
    K.b = BT.waxle;
    put(K, cylX(0.19, 2 * Wh.post + 0.5, 8), COL.oakDark, { m: X(0, Wh.y, Wh.z) });
    put(K, cylX(0.46, 1.2, 8), COL.rope, { m: X(0, Wh.y, Wh.z) });
    // ----- the moving parts, each in its own frame -----
    K.flat = 0.92;
    // the arm (frame at the axle, the long arm up +y): two spliced beams, iron bands, the hub, the short end's pin
    K.b = BT.arm;
    const tk = th / 0.4;
    put(K, box(0.6, Sh + 0.5, 0.6), COL.oak, { m: X(0, -(Sh + 0.5) / 2 + 0.3, 0), t: 0.95 });
    put(K, new THREE.CylinderGeometry(0.17 * tk, 0.33 * tk, AL, 4).rotateY(PI / 4), COL.oak, { m: X(0, AL / 2, 0) });
    for (const [y, w] of [[-Sh * 0.55, 0.58], [0.6, 0.56], [AL * 0.22, 0.5], [AL * 0.5, 0.42]]) put(K, box(w * tk, 0.12, w * tk), COL.iron, { m: X(0, y, 0) });
    put(K, cylX(0.3 * tk, 0.8, 8), COL.iron, { m: X(0, 0, 0) });
    put(K, cylX(0.13, 1.3 * tk, 6), COL.iron, { m: X(0, -Sh, 0) });
    put(K, box(0.09, 0.54, 0.09), COL.iron, { m: X(0, AL + 0.18, 0.1, 0.35, 0, 0) });
    // the box (frame at the hinge pin): open at the top so its earth shows, plank bands, iron corners
    K.b = BT.box;
    const Bx = E.box, top = -Bx.hang, wt = 0.15, yc = top - 0.1 - Bx.h / 2;
    const plank = (cx, cy) => (Math.floor((cy - top) / (Bx.h / 3) + 100) % 2 ? COL.oak : COL.oakLight);
    for (const sx of [-1, 1]) put(K, box(0.14, Bx.hang + 0.36, 0.2), COL.iron, { m: X(sx * 0.55 * tk, -Bx.hang / 2 + 0.06, 0) });
    put(K, box(Bx.w + 0.36, 0.3, 0.4), COL.oakDark, { m: X(0, top, 0) });
    for (const sz of [-1, 1]) put(K, box(Bx.w, Bx.h, wt, 1, 3, 1), COL.oak, { m: X(0, yc, sz * (Bx.d / 2 - wt / 2)), col: plank });
    for (const sx of [-1, 1]) put(K, box(wt, Bx.h, Bx.d - 2 * wt, 1, 3, 1), COL.oak, { m: X(sx * (Bx.w / 2 - wt / 2), yc, 0), col: plank });
    put(K, box(Bx.w, 0.14, Bx.d), COL.oakDark, { m: X(0, top - 0.1 - Bx.h + 0.07, 0) });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(K, box(0.1, Bx.h + 0.05, 0.1), COL.iron, { m: X(sx * Bx.w / 2, yc, sz * Bx.d / 2) });
    // the earth in it (frame as the box; it rises from the floor, a quarter for each basket-load)
    K.b = BT.earth;
    E.earthY0 = top - 0.1 - Bx.h + 0.14;
    const eh = Bx.h - 0.36;
    put(K, box(Bx.w - 2 * wt - 0.02, eh, Bx.d - 2 * wt - 0.02), COL.earth, { m: X(0, E.earthY0 + eh / 2, 0), col: (cx, cy) => (cy > E.earthY0 + eh - 0.05 ? COL.earthLight : COL.earthDark) });
    put(K, rock(1, 41, 0.3), COL.earth, { m: X(0, E.earthY0 + eh + 0.05, 0, 0, 0.4, 0, Bx.w * 0.36, 0.32, Bx.d * 0.34) });
    for (let i = 0; i < 2; i++) put(K, rock(0.26, 47 + i), COL.stone, { m: X((i - 0.5) * 0.9, E.earthY0 + eh + 0.2, (i ? 0.3 : -0.25)) });
    // (integration) the filling staging: a plank deck on trestles in front of the box, level with the box's floor
    // (E.stage.y), between the side frames and clear of the box's swing (at the shot it swings back, behind the axle),
    // two heaps of earth on it, and a cleated plank ramp down the front over the front sill. The two basket carpenters
    // (people.js) walk up it once, scoop and tip their four baskets over the box's lip from it, and come down.
    K.b = BT.stage;
    {
      const SG2 = E.stage, y = SG2.y, z0 = SG2.z0, z1 = SG2.z1, xw = SG2.xw;
      put(K, box(2 * xw, 0.12, z1 - z0), COL.oakLight, { m: X(0, y - 0.06, (z0 + z1) / 2), col: (cx) => (Math.floor((cx + xw) / 0.45) % 2 ? COL.oakLight : COL.oak) });
      for (const sx of [-1, 1]) for (const zz of [z0 + 0.2, z1 - 0.2]) put(K, box(0.16, y - 0.12, 0.16), COL.oakDark, { m: X(sx * (xw - 0.2), (y - 0.12) / 2, zz) });
      for (const zz of [z0 + 0.2, z1 - 0.2]) beam(K, [-(xw - 0.2), 0.3, zz], [xw - 0.2, y - 0.3, zz], 0.09, COL.oakDark);
      const rz0 = z1, rz1 = SG2.rampTo, rl = Math.hypot(rz1 - rz0, y), ang = Math.atan2(y, rz1 - rz0);
      put(K, box(SG2.rampW, 0.1, rl), COL.oak, { m: X(0, y / 2 - 0.02, (rz0 + rz1) / 2, ang, 0, 0) });
      for (let i = 1; i < 7; i++) { const u = i / 7; put(K, box(SG2.rampW, 0.06, 0.08), COL.oakDark, { m: X(0, y * (1 - u) + 0.05, rz0 + (rz1 - rz0) * u, ang, 0, 0) }); }
      for (const [hx, hz] of SG2.heaps) put(K, rock(0.62, 61 + hx * 3, 0.35), COL.earth, { m: X(hx, y + 0.12, hz, 0, 0, 0, 1, 0.5, 1) });
    }
    // the treadwheels (frame at each wheel's centre, axis x): a drum of treads, two rims, six spokes a side, the hub
    const r = Wh.r;
    for (const wb of [BT.wheelL, BT.wheelR]) {
      K.b = wb;
      put(K, new THREE.CylinderGeometry(r - 0.06, r - 0.06, Wh.w, 12, 1, true).rotateZ(PI / 2), COL.oak, { col: around(12, COL.oakLight, COL.oak, 'x') });
      for (const sx of [-1, 1]) {
        put(K, new THREE.CylinderGeometry(r + 0.06, r + 0.06, 0.18, 12, 1, true).rotateZ(PI / 2), COL.oakDark, { m: X(sx * Wh.w / 2, 0, 0) });
        for (let k = 0; k < 3; k++) put(K, box(0.12, 2 * r - 0.1, 0.14), COL.oakDark, { m: X(sx * (Wh.w / 2 - 0.05), 0, 0, k * PI / 3, 0, 0) });
      }
      put(K, cylX(0.28, Wh.w + 0.3, 6), COL.oakDark);
    }
    // the sling: two ropes from the tip and a net pouch (frame at the tip, +z toward the pouch, scaled by its length)
    K.b = BT.sling;
    for (const sx of [-1, 1]) put(K, box(0.07, 0.07, 0.88), COL.rope, { m: X(sx * 0.06, 0, 0.44) });
    put(K, box(0.5, 0.2, 0.12), COL.rope, { m: X(0, 0, 0.93) });
    // the winding rope (frame at the drum, +z toward the arm, scaled by its length)
    K.b = BT.rope;
    put(K, box(0.1, 0.1, 1), COL.rope, { m: X(0, 0, 0.5) });
    K.flat = 0;
  }

  function placeT3(ct) {
    t3State(ct, ST3);
    armLocal(ST3);
    // the fixed timbers, each grown into place (or taken down)
    for (const n of ['sleepers', 'sillL', 'sillR', 'crossB', 'crossF', 'crossM', 'trough', 'sideL', 'sideR', 'kingL', 'kingR', 'tieL', 'tieR', 'wframe', 'waxle', 'axle', 'stage']) {
      const k = partK(n, ct), P = PARTS[n];
      if (k <= 0.002) { setBone(BT[n], ZERO); continue; }
      setBone(BT[n], _m.multiplyMatrices(E.M, growM(_m2, P[4], k, P[5], P[6], P[7])));
    }
    // the treadwheels, turning as the crew walk them
    const wa = t3Wheel(ct);
    for (let side = -1; side <= 1; side += 2) {
      const n = side < 0 ? 'wheelL' : 'wheelR', k = partK(n, ct);
      if (k <= 0.002) { setBone(BT[n], ZERO); continue; }
      _m.makeTranslation(side * E.wheel.x, E.wheel.y, E.wheel.z).multiply(_m2.makeRotationX(wa)).multiply(growM(_m3, 'u', k, 0, 0, 0));
      setBone(BT[n], _m2.multiplyMatrices(E.M, _m));
    }
    ctx.t3.wheelAngle = wa;
    // the arm grows out of the hub both ways, standing up; then it's wound and let go
    const kA = partK('arm', ct);
    if (kA <= 0.002) setBone(BT.arm, ZERO);
    else setBone(BT.arm, _m.multiplyMatrices(E.M, _m2.multiplyMatrices(E.armM, growM(_m3, 'y', kA, 0, 0, 0))));
    // the box hangs from the short end, swinging on its hinge; its earth rises a quarter at each basket-load
    const kB = partK('box', ct);
    if (kB <= 0.002 || kA <= 0.002) { setBone(BT.box, ZERO); setBone(BT.earth, ZERO); }
    else {
      const se = E.shortEnd;
      _m.makeTranslation(se.x, se.y, se.z).multiply(_m2.makeRotationX(ST3.psi)).multiply(growM(_m3, 'y', kB, 0, 0, 0));
      _m.premultiply(E.M);
      setBone(BT.box, _m);
      let f = 0;
      for (const ft of TM.t3Build.fill) f += 0.25 * smooth((ct - (ft - 0.9)) / 0.9);
      if (f <= 0.002) setBone(BT.earth, ZERO);
      else setBone(BT.earth, _m2.multiplyMatrices(_m, growM(_m3, 'y', f, 0, E.earthY0, 0)));
    }
    // the sling, let down from the tip as it's hung
    const kS = partK('sling', ct);
    pouchLocal(ST3, E.tip.y, E.tip.z, PL);
    _v.set(PL.x, PL.y, PL.z);
    if (kS <= 0.002 || kA <= 0.002) { setBone(BT.sling, ZERO); ctx.t3.pouch.copy(_v).applyMatrix4(E.M); }
    else {
      _v2.copy(E.tip);
      _v.lerpVectors(_v2, _v, kS);
      ctx.t3.pouch.copy(_v).applyMatrix4(E.M);
      ropeBone(BT.sling, _v2.applyMatrix4(E.M), ctx.t3.pouch, 1);
    }
    ctx.t3.tip.copy(E.tip).applyMatrix4(E.M);
    // the winding rope from the drum to the arm, there only while it's being wound
    let k = 0;
    for (const [a, b] of E.winds) k = Math.max(k, smooth((ct - (a - 0.8)) / 0.6) * (1 - smooth((ct - (b + 0.4)) / 0.5)));
    if (k <= 0.001) setBone(BT.rope, ZERO);
    else {
      _v2.set(0, E.wheel.y + 0.46, E.wheel.z).applyMatrix4(E.M);
      _v3.set(0, E.L * 0.72, 0).applyMatrix4(E.armM).applyMatrix4(E.M);
      ropeBone(BT.rope, _v2, _v3, k);
    }
  }
  // a stretched part (a rope) from a to b (world), thickness k
  const _ra = new THREE.Vector3();
  function ropeBone(i, a, b, k) {
    const d = _ra.subVectors(b, a), len = d.length();
    if (len < 1e-4 || k <= 0.001) { setBone(i, ZERO); return; }
    _q.setFromUnitVectors(ZAX, d.multiplyScalar(1 / len));
    _m.compose(a, _q, _s.set(k, k, len));
    setBone(i, _m);
  }

  // =====================================================================================================
  // THE CARTS (research 17c: engines "dragged up", timber by cart; Froissart's carts "drawn by four good and strong
  // horses": ours have two, abreast on a pole)
  // =====================================================================================================
  const CART = { r: 0.62, LA: 2.45, side: 0.72, LW: 3.6 };     // wheel radius, axle to the pair's middle, the horses' spacing, the wagon
  const STRIDE = 1.2, VMAX = 1.6;                              // the walk, stretched a little so the jog stays a walk
  const TB0 = 334, TB1 = 437, TDT = 1 / 30;
  const teams = [];
  let horseRig = null, HCH = null;

  // the timeline of one team: the distance of the pair's middle along its path at every 1/30 s from TB0 to TB1
  function teamDist(team) {
    const C = TM.column, N = Math.round((TB1 - TB0) / TDT) + 1, D = new Float64Array(N);
    const sub = 4, h = TDT / sub;
    if (team.kind === 'cart') {
      const k = team.k, tc = TM.carts.turnOff[k], ta = TM.carts.atT3[k], d0 = (tc - C.start) * C.speed - team.o;
      const Ta = 2.0, Tb = 3.6, T = ta - tc, Dd = team.stopD - d0, vc = (Dd - 0.5 * C.speed * Ta) / (T - Ta / 2 - Tb / 2);
      const vel = (t) => {
        if (t < tc) return C.speed;
        if (t < tc + Ta) return C.speed + (vc - C.speed) * smooth((t - tc) / Ta);
        if (t < ta - Tb) return vc;
        if (t < ta) return vc * (1 - smooth((t - (ta - Tb)) / Tb));
        return 0;
      };
      // integrate after the turn-off, then scale so it stops exactly at its place at atT3
      let d = d0, t = tc;
      const tr = [];
      for (let i = 0; t < ta + TDT; i++) { tr.push(d); for (let s = 0; s < sub; s++) { d += 0.5 * (vel(t) + vel(t + h)) * h; t += h; } }
      const got = tr[Math.min(tr.length - 1, Math.round((ta - tc) / TDT))] - d0, sc = Dd / got;
      for (let i = 0; i < N; i++) {
        const tt = TB0 + i * TDT;
        if (tt <= tc) D[i] = (tt - C.start) * C.speed - team.o;
        else if (tt >= ta) D[i] = team.stopD;
        else { const u = (tt - tc) / TDT, j = Math.floor(u), f = u - j; D[i] = d0 + sc * (lerp(tr[j], tr[Math.min(j + 1, tr.length - 1)], f) - d0); }
      }
    } else {
      // the wagon: down the column's road to its end, easing to a stop just short of it
      const Tb = 3.6, tb = C.start + (team.stopD - C.speed * Tb / 2 + team.o) / C.speed;
      for (let i = 0; i < N; i++) {
        const tt = TB0 + i * TDT;
        if (tt <= tb) D[i] = (tt - C.start) * C.speed - team.o;
        else if (tt >= tb + Tb) D[i] = team.stopD;
        else { const s = tt - tb, u = s / Tb; D[i] = team.stopD - C.speed * Tb / 2 + C.speed * Tb * (u - (u * u * u - 0.5 * u * u * u * u)); }
      }
    }
    return D;
  }
  // everything about a team at every sample: the horses' places, headings, speeds and stride phases; the cart's
  function teamTables(team) {
    const D = teamDist(team), N = D.length, P = team.path, la = team.kind === 'cart' ? CART.LA : CART.LW;
    team.D = D; team.N = N;
    const pt = [0, 0], pb = [0, 0];
    team.cx = new Float32Array(N); team.cz = new Float32Array(N); team.cyaw = new Float32Array(N); team.cs = new Float32Array(N);
    team.h = [0, 1].map(() => ({ x: new Float32Array(N), z: new Float32Array(N), yaw: new Float32Array(N), v: new Float32Array(N), ph: new Float64Array(N) }));
    let prevC = null;
    for (let i = 0; i < N; i++) {
      const d = D[i];
      P.xz(d, pt);
      const yw = P.yaw(d), lx = Math.cos(yw), lz = -Math.sin(yw);
      for (let s = 0; s < 2; s++) {
        const H = team.h[s], o = (s ? -1 : 1) * CART.side;
        H.x[i] = pt[0] + lx * o; H.z[i] = pt[1] + lz * o;
        H.yaw[i] = i ? H.yaw[i - 1] + wrapA(yw - H.yaw[i - 1]) : yw;
      }
      P.xz(d - la, pb);
      const cy = Math.atan2(pt[0] - pb[0], pt[1] - pb[1]);
      team.cx[i] = pb[0]; team.cz[i] = pb[1];
      team.cyaw[i] = prevC === null ? cy : prevC + wrapA(cy - prevC); prevC = team.cyaw[i];
      team.cs[i] = d - la;
    }
    for (const H of team.h) {
      for (let i = 0; i < N; i++) {
        const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
        H.v[i] = hyp(H.x[b] - H.x[a], H.z[b] - H.z[a]) / ((b - a) * TDT);
      }
      H.ph[0] = team.phase0 || 0;
      for (let i = 1; i < N; i++) {
        const v = 0.5 * (H.v[i] + H.v[i - 1]), a = Math.sqrt(clamp01(v / VMAX));
        H.ph[i] = H.ph[i - 1] + v * TDT / (STRIDE * Math.max(0.35, a)) * TAU;
      }
    }
  }
  const tabAt = (arr, fi) => { const i = fi | 0, j = Math.min(i + 1, arr.length - 1); return arr[i] + (arr[j] - arr[i]) * (fi - i); };

  function buildCartBody(K, team) {
    K.M.identity(); K.shadeH = 1.6; K.lo = 0.6; K.y0 = 0; K.flat = 0;
    const r = CART.r, la = CART.LA;
    team.bBody = nb(); team.bWheels = nb(); team.bT = [];
    K.b = team.bBody;
    put(K, box(1.5, 0.1, 2.6), COL.oak, { m: X(0, 0.81, -0.25) });
    for (const sx of [-1, 1]) put(K, box(0.08, 0.24, 2.6), COL.oakLight, { m: X(sx * 0.74, 0.97, -0.25) });
    put(K, box(1.5, 0.34, 0.08), COL.oakLight, { m: X(0, 1.02, 1.05) });
    put(K, box(2.0, 0.12, 0.14), COL.oakDark, { m: X(0, r, 0) });
    beam(K, [0, 0.72, 0.6], [0, 1.02, la + 0.6], 0.13, COL.oakDark);
    put(K, box(1.55, 0.09, 0.09), COL.oakDark, { m: X(0, 0.86, la - 1.17) });
    // the two wheels on their axle (one bone: frame at the axle's middle, which is at y r)
    K.b = team.bWheels; K.y0 = r;
    for (const sx of [-1, 1]) put(K, new THREE.CylinderGeometry(r, r, 0.12, 8).rotateZ(PI / 2), COL.oak, { m: X(sx * 0.92, 0, 0),
      col: (cx, cy, cz) => (Math.abs(Math.abs(cx) - 0.92) > 0.05 ? (Math.floor((Math.atan2(cy, cz) + TAU) / (TAU / 8)) % 2 ? COL.oakDark : COL.oak) : COL.iron) });
    K.y0 = 0;
    // the load: five squared timbers, three below and two on top, each its own bone so it can slide off
    const SL = [[-0.42, 0.99], [0, 0.99], [0.42, 0.99], [-0.21, 1.25], [0.21, 1.25]];
    team.load = SL;
    for (let j = 0; j < 5; j++) {
      const b = nb(); team.bT.push(b); K.b = b;
      put(K, box(0.26, 0.26, 2.6), j % 2 ? COL.oakLight : COL.oak, { m: X(SL[j][0], SL[j][1], -0.45), col: (cx, cy, cz) => (Math.abs(cz + 0.45) > 1.25 ? COL.oakCut : j % 2 ? COL.oakLight : COL.oak) });
    }
  }
  function buildWagonBody(K, team) {
    K.M.identity(); K.shadeH = 2.2; K.lo = 0.6; K.y0 = 0; K.flat = 0;
    const r = 0.55, la = CART.LW;
    team.bBody = nb(); team.bWheels = nb(); team.bWheels2 = nb(); team.bT = [];
    K.b = team.bBody;
    put(K, box(1.6, 0.1, 3.0), COL.oak, { m: X(0, 0.92, 0) });
    for (const sx of [-1, 1]) put(K, box(0.08, 0.42, 3.0), COL.oakLight, { m: X(sx * 0.78, 1.17, 0) });
    for (const sz of [-1, 1]) put(K, box(1.6, 0.42, 0.08), COL.oakLight, { m: X(0, 1.17, sz * 1.5) });
    put(K, new THREE.CylinderGeometry(0.82, 0.82, 2.9, 6, 1, true, PI / 2, PI).rotateX(PI / 2), COL.canvas, { m: X(0, 1.36, 0) });
    put(K, new THREE.CircleGeometry(0.82, 6, 0, PI), COL.canvas, { m: X(0, 1.36, 1.45), t: 0.9 });
    put(K, new THREE.CircleGeometry(0.82, 6, 0, PI), COL.canvas, { m: X(0, 1.36, -1.45, 0, PI, 0), t: 0.9 });
    for (const sz of [-1, 1]) put(K, box(1.9, 0.12, 0.12), COL.oakDark, { m: X(0, r, sz * 1.0) });
    beam(K, [0, 0.66, 1.2], [0, 1.02, la + 0.6], 0.13, COL.oakDark);
    put(K, box(1.55, 0.09, 0.09), COL.oakDark, { m: X(0, 0.86, la - 1.17) });
    for (const [b, z] of [[team.bWheels, 1.0], [team.bWheels2, -1.0]]) {
      K.b = b; K.y0 = r;
      for (const sx of [-1, 1]) put(K, new THREE.CylinderGeometry(r, r, 0.1, 8).rotateZ(PI / 2), COL.oak, { m: X(sx * 0.95, 0, 0),
        col: (cx, cy, cz) => (Math.abs(Math.abs(cx) - 0.95) > 0.04 ? (Math.floor((Math.atan2(cy, cz) + TAU) / (TAU / 8)) % 2 ? COL.oakDark : COL.oak) : COL.iron) });
      K.y0 = 0;
      team['wz' + (z > 0 ? 'F' : 'B')] = z;
    }
    team.wheelR = r;
  }

  // where a cart (or the wagon) is at ct: fills team.cur and returns it
  function teamAt(team, ct) {
    const c = team.cur;
    if (ct < TB0) { c.fi = 0; c.vis = 0; return c; }
    const fi = Math.min((ct - TB0) / TDT, team.N - 1.0001);
    c.fi = fi;
    c.d = tabAt(team.D, fi);
    c.vis = c.d > 0.6 ? 1 : 0;
    c.x = tabAt(team.cx, fi); c.z = tabAt(team.cz, fi); c.yaw = tabAt(team.cyaw, fi); c.s = tabAt(team.cs, fi);
    return c;
  }
  // the timbers coming off cart k: [start, end] of timber j's slide
  function timberWin(team, j) {
    const U = team.unload, n = 5, rank = team.rank[j], dur = 1.3, step = (U[1] - U[0] - dur) / (n - 1);
    return [U[0] + rank * step, U[0] + rank * step + dur];
  }
  const HS = { x: 0, z: 0, y: 0, yaw: 0, pose: null, lift: 0, pitch: 0, hide: false }, HIDE = { hide: true };
  // (integration, for the triangle budget) The horses are only needed on the road: once its cart is empty a team is
  // unhitched and drops its heads to graze, and at HORSES_GONE (they've been led off) the ten are no longer drawn. That
  // moment is at the start of 446-451, when neither the automatic camera nor the tour (?tour=1) has the carts' corner or the
  // wagon in view (checked by projecting them each half second), so nobody watching sees them go; nothing is scaled.
  // The carts stay, left behind as DESIGN has them.
  const HORSES_GONE = 446.05;
  function placeTeams(ct, t) {
    const mistK = 1 - smooth((ct - 588.5) / 2.0);   // they fold away under the final mist
    const K = window.FigureKit, HA = HCH ? HCH.anim : null, HG = HCH ? HCH.gaits : null;
    const horseK = ct < HORSES_GONE ? 1 : 0;
    // the horses' one draw is skipped while no team is on the field (most of the loop)
    if (horseRig && horseRig.mesh) horseRig.mesh.visible = ct >= TB0 && ct < HORSES_GONE;
    for (const team of teams) {
      const c = teamAt(team, ct), cartObj = team.pub;
      const show = c.vis && ct < 591 ? mistK : 0;
      cartObj.visible = show > 0.02;
      if (!cartObj.visible) {
        setBone(team.bBody, ZERO); setBone(team.bWheels, ZERO); if (team.bWheels2) setBone(team.bWheels2, ZERO);
        for (const b of team.bT) setBone(b, ZERO);
        for (const h of team.horses) { h.f.set(HIDE); h.blob.hide(); }
        team.blob.hide();
        continue;
      }
      // the cart: on its axle, pitched to the slope between the axle and the horses
      const r = team.kind === 'cart' ? CART.r : team.wheelR, la = team.kind === 'cart' ? CART.LA : CART.LW;
      const ga = ctx.groundY(c.x, c.z), fx = c.x + Math.sin(c.yaw) * la, fz = c.z + Math.cos(c.yaw) * la, gf = ctx.groundY(fx, fz);
      const pitch = -Math.atan2(gf - ga, la);
      _m.makeTranslation(c.x, ga + r, c.z).multiply(_m2.makeRotationY(c.yaw)).multiply(_m3.makeRotationX(pitch));
      if (show < 1) _m.multiply(_m2.makeScale(show, show, show));
      _m.multiply(_m2.makeTranslation(0, -r, 0));
      team.M.copy(_m);
      setBone(team.bBody, _m);
      const wa = c.s / r;
      if (team.kind === 'cart') setBone(team.bWheels, _m2.multiplyMatrices(_m, _m3.makeRotationX(wa).setPosition(0, r, 0)));
      else {
        setBone(team.bWheels, _m2.multiplyMatrices(_m, _m3.makeRotationX(wa).setPosition(0, r, team.wzF)));
        setBone(team.bWheels2, _m2.multiplyMatrices(_m, _m3.makeRotationX(wa).setPosition(0, r, team.wzB)));
      }
      // the load sliding off onto the ground beside the cart, on T3's side
      for (let j = 0; j < team.bT.length; j++) {
        const [a, b] = timberWin(team, j), u = clamp01((ct - a) / (b - a)), sl = team.load[j], rank = team.rank[j];
        if (u <= 0) { setBone(team.bT[j], _m); continue; }
        // the first off goes furthest out, so none passes over another
        const side = team.sideS, xEnd = side * (1.75 + 0.33 * (4 - rank)) - sl[0], yEnd = 0.13 - sl[1];
        const dx = xEnd * smooth(u), dy = yEnd * easeIn(clamp01((u - 0.3) / 0.7)) + 0.16 * Math.sin(PI * clamp01(u / 0.55));
        const roll = -side * 0.4 * Math.sin(PI * u);
        _m3.makeRotationZ(roll).setPosition(sl[0] + dx, sl[1] + dy, -0.45);
        _m2.makeTranslation(-sl[0], -sl[1], 0.45);
        setBone(team.bT[j], _m2.premultiply(_m3).premultiply(_m));
      }
      team.blob.set(c.x + Math.sin(c.yaw) * (team.kind === 'cart' ? -0.2 : 0), ga, c.z + Math.cos(c.yaw) * (team.kind === 'cart' ? -0.2 : 0), show);
      // what people.js may want: where the cart is, a seat on the load, a place to walk beside the near horse
      cartObj.x = c.x; cartObj.y = ga; cartObj.z = c.z; cartObj.yaw = c.yaw; cartObj.pitch = pitch;
      cartObj.seat.set(0.3, team.kind === 'cart' ? 1.4 : 1.1, 0.55).applyMatrix4(_m);
      cartObj.walker.set(-1.45, 0, la + 0.2).applyMatrix4(_m); cartObj.walker.y = ctx.groundY(cartObj.walker.x, cartObj.walker.z);
      // the horses: their own walk at their own speed, so the hooves stay planted
      const fi = c.fi;
      for (let s = 0; s < team.horses.length; s++) {
        const h = team.horses[s], H = team.h[s];
        HS.x = tabAt(H.x, fi); HS.z = tabAt(H.z, fi); HS.yaw = tabAt(H.yaw, fi);
        HS.y = ctx.groundY(HS.x, HS.z);
        const v = tabAt(H.v, fi), ph = tabAt(H.ph, fi);
        if (HA) {
          const st = HG.walk.stride; HG.walk.stride = STRIDE;
          let p = h.f.gaits.walk.gait(ph, Math.sqrt(clamp01(v / VMAX)));
          HG.walk.stride = st;
          const kk = smooth(v / 0.3);
          if (kk < 1) {
            const st = HA.stand(t, h.f.seed), g = smooth((ct - team.free - 0.6 * s) / 2.2);
            if (g > 0) { st.at0 += 0.6 * g; st.hx += 0.35 * g; st.hy += 0.25 * g * Math.sin(t * 0.17 + h.f.seed); }
            p = K.mix(st, p, kk);
          }
          p.lo0 = Math.min(p.lo0, 0.12);
          HS.pose = p;
          h.f.set(HS);
          if (show < 1) h.f.root.scale.setScalar(Math.max(1e-4, show));
        }
        h.blob.set(HS.x, HS.y, HS.z, show * horseK);
      }
    }
  }

  // =====================================================================================================
  // THE LEAFY HUTS (Caerlaverock: "many a large tree cut down to make huts", "leaves, herbs, and flowers")
  // =====================================================================================================
  const huts = [];
  function buildHuts(K) {
    const rnd = ctx.mulberry32(731);
    S.huts.at.forEach(([x, z], k) => {
      const y = ctx.groundY(x, z);
      let lo = 0;
      for (let a = 0; a < 8; a++) lo = Math.min(lo, ctx.groundY(x + Math.sin(a * PI / 4) * 2.1, z + Math.cos(a * PI / 4) * 2.1) - y);
      const yaw = 0.25 * (rnd() - 0.5) + (k % 2 ? 0.3 : -0.2), sc = 0.92 + 0.16 * rnd();
      const hut = { x, y, z, yaw, sc, bFrame: nb(), bCover: nb(), rise: TM.huts.rise[k], k };
      K.M.identity(); K.shadeH = 2.4; K.lo = 0.6; K.y0 = 0; K.flat = 0;
      // the frame: bent poles crossing over the top, set in the ground
      K.b = hut.bFrame;
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.4; beam(K, [Math.sin(a) * 1.75, lo - 0.1, Math.cos(a) * 1.75], [0, 2.25, 0], 0.09, COL.bough); }
      // the boughs: a faceted dome of greens with a brown bough here and there, a skirt down to the lowest ground
      K.b = hut.bCover;
      const prof = [[2.05, lo - 0.25], [2.0, 0.3], [1.72, 1.25], [1.0, 2.05], [0.04, 2.42]].map(([r, yy]) => new THREE.Vector2(r, yy));
      const dome = ctx.jitterGeo(new THREE.LatheGeometry(prof, 7), 0.22, 100 + k);
      put(K, dome, COL.leaf[0], { col: (cx, cy, cz, f) => { const h = ctx.hash(f, k, 3, 11); return h < 0.1 ? COL.bough : h < 0.18 ? COL.leafDry : COL.leaf[Math.floor(h * 997) % COL.leaf.length]; } });
      put(K, rock(0.5, 120 + k, 0.4), COL.leaf[1], { m: X(0.15, 2.38, -0.1) });
      put(K, box(0.86, 1.25, 0.5), COL.door, { m: X(0, 0.6, 1.78), sh: false, t: 0.9 });
      huts.push(hut);
    });
  }
  // how far hut k has risen at ct (0..1), and how far it's gone under the final mist
  function hutAmt(hut, ct) {
    const [a, b] = hut.rise, d0 = 587 + 0.45 * hut.k;
    return { f: Math.min(smooth((ct - a) / ((b - a) * 0.4)), 1 - smooth((ct - (d0 + 2)) / 1.5)), c: Math.min(smooth((ct - (a + (b - a) * 0.25)) / ((b - a) * 0.75)), 1 - smooth((ct - d0) / 2.4)) };
  }
  function placeHuts(ct) {
    for (const h of huts) {
      const A = hutAmt(h, ct);
      _m.makeRotationY(h.yaw).setPosition(h.x, h.y, h.z).multiply(_m2.makeScale(h.sc, h.sc, h.sc));
      if (A.f <= 0.002) setBone(h.bFrame, ZERO);
      else setBone(h.bFrame, _m2.multiplyMatrices(_m, growM(_m3, 'y', A.f, 0, 0, 0)));
      if (A.c <= 0.002) setBone(h.bCover, ZERO);
      else { const xz = 0.72 + 0.28 * A.c; setBone(h.bCover, _m2.multiplyMatrices(_m, _m3.makeScale(xz, Math.max(A.c, 1e-3), xz))); }
      h.amt = A.c;
    }
  }

  // =====================================================================================================
  // THE FASCINE CAUSEWAY (Vegetius IV.16: the ditch filled "with carried stones, timber and earth"; IV.15 the
  // plutei; Ypres 1383: "faggots ... and earth"). Rows of two bundles lying along the path, a basket of earth over each
  // row, then three plank sections for the ram's wheels.
  // =====================================================================================================
  const CW = { bundles: [], earth: [], planks: [], rows: [], pav: [], bR: 0.44, bLen: 1.72 };
  const SINK = [587.5, 592.5];        // under the final mist it settles into the moat and is gone
  function bTopAt(x, z) { return Math.max(-0.12, ctx.groundY(x, z) + 0.3); }   // (integration: heaped higher, so the fill reads as a path)
  function eTopAt(z) { return Math.max(0.04, ctx.groundY(10.5, z) + 0.22); }
  const PLANK_Z = [[6.6, 1.7], [1.7, -3.2], [-3.2, -8.6]];
  function plankTop(j, z) { return j === 0 ? 0.04 + 0.08 * clamp01((6.6 - z) / 4.9) : 0.12; }
  function buildCauseway(K) {
    const C = TM.causeway, rnd = ctx.mulberry32(907);
    // the bundles: brushwood tied in three places, twig ends sticking out (frame at the bundle's middle, along z)
    C.bundles.forEach((b, i) => {
      const row = Math.floor(i / 2), top = bTopAt(b.x, b.z), y = top - CW.bR;
      const B = { row, i, t: b.t, t0: b.t - 0.75, x: b.x, z: b.z, y, top, yaw: 0.14 * (rnd() - 0.5), roll: rnd() * TAU, bone: nb() };
      K.M.identity(); K.flat = 0.9; K.b = B.bone;
      const g = ctx.jitterGeo(new THREE.CylinderGeometry(CW.bR, CW.bR * 0.9, CW.bLen, 5, 3).rotateX(PI / 2).rotateZ(i * 0.9), 0.08, 200 + i);
      put(K, g, COL.twig, { col: (cx, cy, cz, f) => (Math.abs(cz) > 0.82 ? COL.twigEnd : Math.abs(cz) < 0.2 ? COL.rope : f % 2 ? COL.twig : COL.twigDark) });
      CW.bundles.push(B);
    });
    C.earth.forEach((e, i) => {
      const top = eTopAt(e.z), E2 = { row: i, t: e.t, t0: e.t - 0.55, x: e.x, z: e.z, top, bone: nb() };
      K.M.identity(); K.flat = 0; K.shadeH = 0.5; K.lo = 0.75; K.y0 = 0.35; K.b = E2.bone;
      put(K, ctx.jitterGeo(new THREE.IcosahedronGeometry(1, 0), 0.3, 300 + i).scale(2.45, 0.42, 1.0), COL.earth, { col: (cx, cy) => (cy > 0.12 ? COL.earthLight : cy > -0.1 ? COL.earth : COL.earthDark) });
      K.y0 = 0;
      CW.earth.push(E2);
    });
    // the plank sections: three boards on two battens each
    C.planks.forEach((t, j) => {
      const [z0, z1] = PLANK_Z[j], P = { t, t0: t - 1.5, z0, z1, top: plankTop(j, (z0 + z1) / 2), bone: nb(), j };
      K.M.identity(); K.flat = 0.95; K.b = P.bone;
      const Ln = z0 - z1;
      for (let k = -1; k <= 1; k++) put(K, box(0.9, 0.1, Ln), k ? COL.oakLight : COL.oak, { m: X(k * 0.96, -0.05, 0, 0, 0.004 * k, 0) });
      for (const sz of [-1, 1]) put(K, box(3.1, 0.09, 0.2), COL.oakDark, { m: X(0, -0.14, sz * (Ln / 2 - 0.4)) });
      CW.planks.push(P);
    });
    // the four wheeled pavises (plutei): a painted board leaning back on two small wheels, a prop behind (frame on the
    // ground at its middle, facing +z)
    for (let i = 0; i < 4; i++) {
      const b = nb(); CW.pav.push({ bone: b, i });
      K.M.identity(); K.shadeH = 1.8; K.lo = 0.7; K.y0 = 0; K.flat = 0; K.b = b;
      const tilt = X(0, 0.28, 0.12, -0.16, 0, 0);
      put(K, box(1.22, 1.62, 0.09), COL.blue, { m: new THREE.Matrix4().multiplyMatrices(tilt, X(0, 0.81, 0)), col: (cx, cy, cz) => (cz > 0.03 ? COL.blue : COL.oak) });
      for (const sx of [-1, 1]) put(K, box(0.07, 1.56, 0.02), COL.gold, { m: new THREE.Matrix4().multiplyMatrices(tilt, X(sx * 0.55, 0.81, 0.05)) });
      put(K, new THREE.OctahedronGeometry(0.2, 0), COL.gold, { m: new THREE.Matrix4().multiplyMatrices(tilt, X(0, 0.95, 0.05, 0, 0, PI / 4, 1, 1.3, 0.25)) });
      for (const sx of [-1, 1]) put(K, cylX(0.2, 0.08, 5), COL.oakDark, { m: X(sx * 0.5, 0.2, 0.18) });
      put(K, box(1.1, 0.08, 0.08), COL.iron, { m: X(0, 0.2, 0.18) });
      beam(K, [0, 1.1, -0.05], [0, 0, -0.9], 0.08, COL.oakDark);
    }
    for (let r = 0; r < 10; r++) CW.rows.push(CW.bundles[2 * r].z);
    // the carriers stand on the row behind the one they tip into (or on the bank), facing north
    for (const B of CW.bundles) {
      const zs = B.z + 1.75, ys = topAt(B.x, zs, B.t0 + 0.01) ?? ctx.groundY(B.x, zs);
      B.stand = [B.x, zs];
      B.from = new THREE.Vector3(B.x, Math.max(ys, ctx.groundY(B.x, zs)) + 1.45, B.z + 1.35);
    }
    for (const E2 of CW.earth) {
      const zs = E2.z + 1.8, ys = topAt(E2.x, zs, E2.t0 + 0.01) ?? ctx.groundY(E2.x, zs);
      E2.stand = [E2.x, zs];
      E2.from = new THREE.Vector3(E2.x, Math.max(ys, ctx.groundY(E2.x, zs)) + 1.15, E2.z + 1.2);
    }
  }
  // the causeway's top at (x, z) at cycle time ct: what walkers stand on (null where there's none)
  function topAt(x, z, ct) {
    if (ct < 412 || ct > SINK[0] + 0.5 || x < 8.3 || x > 12.7 || z > 6.7 || z < -10.3) return null;
    let h = -1e9;
    for (const P of CW.planks) {
      if (ct < P.t - 0.3 || z > P.z0 || z < P.z1 || Math.abs(x - 10.5) > 1.45) continue;
      h = Math.max(h, plankTop(P.j, z) - 0.3 * (1 - smooth((ct - (P.t - 0.3)) / 0.3)));
    }
    const r0 = Math.round((3.2 - z) / 1.4);
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      if (r < 0 || r > 9 || Math.abs(z - CW.rows[r]) > 0.86) continue;
      const b0 = CW.bundles[2 * r], b1 = CW.bundles[2 * r + 1], e = CW.earth[r];
      if (ct >= b0.t && Math.abs(x - b0.x) <= 0.58) h = Math.max(h, b0.top);
      if (ct >= b1.t && Math.abs(x - b1.x) <= 0.58) h = Math.max(h, b1.top);
      if (ct >= b1.t && ct >= b0.t && Math.abs(x - 10.5) <= 0.62) h = Math.max(h, Math.min(b0.top, b1.top) - 0.04);
      if (ct >= e.t - 0.3 && Math.abs(x - 10.5) <= 2.4) {
        const k = smooth((ct - (e.t - 0.3)) / 0.5), q = (x - 10.5) / 2.4, base = Math.max(-0.4, Math.min(b0.top, b1.top) - 0.1);
        h = Math.max(h, lerp(base, e.top - 0.14 * q * q, k));
      }
    }
    return h > -1e8 ? h : null;
  }
  // the top across the strip at z (for the pavises, which span it)
  function rowTop(z, ct) {
    let h = ctx.groundY(10.5, z);
    for (const x of [9.0, 9.4, 10.5, 11.6, 12.0]) { const y = topAt(x, z, ct); if (y !== null && y > h) h = y; }
    return h;
  }
  function placeCauseway(ct) {
    const sink = smooth((ct - SINK[0]) / (SINK[1] - SINK[0]));
    for (const B of CW.bundles) {
      if (ct < B.t0 || sink >= 1) { setBone(B.bone, ZERO); continue; }
      let x = B.x, y = B.y, z = B.z, pitch = 0;
      if (ct < B.t) {
        // tipped off the shoulder: it rolls forward and drops into its place
        const u = (ct - B.t0) / (B.t - B.t0);
        _v.lerpVectors(B.from, _v2.set(B.x, B.y, B.z), easeIn(u));
        x = _v.x; y = _v.y + 0.3 * Math.sin(PI * u); z = _v.z; pitch = 0.55 * Math.sin(PI * u);
      } else {
        // it lands with a little bob, then settles
        const s = ct - B.t;
        if (s < 1.2) y -= 0.12 * Math.sin(PI * s / 1.2) * Math.exp(-1.5 * s);
      }
      y -= 1.4 * sink;
      _m.makeRotationFromEuler(_eu.set(pitch, B.yaw, 0)).setPosition(x, y, z);
      setBone(B.bone, _m);
    }
    for (const E2 of CW.earth) {
      if (ct < E2.t0 || sink >= 1) { setBone(E2.bone, ZERO); continue; }
      const u = smooth((ct - E2.t0) / (E2.t - E2.t0 + 0.25));
      const sy = 0.08 + 0.92 * u, sxz = 0.35 + 0.65 * easeOut(u), y = E2.top - 0.42 * sy - 1.4 * sink;
      _m.makeScale(sxz, sy, sxz).setPosition(E2.x, y, E2.z);
      setBone(E2.bone, _m);
    }
    for (const P of CW.planks) {
      if (ct < P.t0 || sink >= 1) { setBone(P.bone, ZERO); continue; }
      const u = clamp01((ct - P.t0) / (P.t - P.t0));
      const zc = (P.z0 + P.z1) / 2 + 2.8 * (1 - easeOut(u)), yc0 = (plankTop(P.j, P.z0) + plankTop(P.j, P.z1)) / 2;
      const yc = yc0 + 0.35 * (1 - smooth(u)) - 1.4 * sink, pitch = P.j === 0 ? Math.atan2(0.08, 4.9) : 0;
      _m.makeRotationX(pitch).setPosition(10.5, yc, zc);
      if (u < 0.15) _m.multiply(_m2.makeScale(1, 1, Math.max(0.05, u / 0.15)));
      setBone(P.bone, _m);
    }
    for (let i = 0; i < 4; i++) {
      paviseAt(i, ct, PV);
      const p = CW.pav[i];
      p.x = PV.x; p.y = PV.y; p.z = PV.z; p.yaw = PV.yaw;
      _m.makeRotationY(PV.yaw).setPosition(PV.x, PV.y, PV.z);
      setBone(p.bone, _m);
    }
  }
  const _eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const PV = { x: 0, y: 0, z: 0, yaw: 0 };
  // the four pavises: parked beside the Lion pavise line all along, rolled out to the bank, pushed north with the
  // fill, pulled back to the bank either side of the path, and rolled home under the mist
  const PAV = { park: (i) => [23.0 + 1.4 * i, 18.8], slot: (i) => 8.6 + 1.27 * i, side: [[5.8, 5.7], [7.1, 5.7], [13.4, 5.7], [14.7, 5.7]],
    out: [402, 412], front: null, back: [456, 466], home: [588.5, 595.5] };
  let PAV_EZ = null;
  function paviseFront(ct) {
    const K = TM.causeway.pavisesFront, a = K[0], b = K[K.length - 1];
    if (!PAV_EZ) PAV_EZ = easeAB(1, b[0] - a[0], 2.5, 2.5);
    return lerp(a[1], b[1], PAV_EZ(ct - a[0]));
  }
  function paviseAt(i, ct, out) {
    const [px, pz] = PAV.park(i), sx = PAV.slot(i), sd = PAV.side[i], fz0 = TM.causeway.pavisesFront[0][1];
    let x = px, z = pz, onCw = false;
    out.yaw = PI;
    if (ct >= PAV.out[0] && ct < PAV.out[1]) {
      // north 6 m past the line's east end, then across to the bank in a row
      const u = smooth((ct - PAV.out[0]) / (PAV.out[1] - PAV.out[0]));
      const ax = px - 0.6, az = 12.6;
      const L1 = hyp(ax - px, az - pz), L2 = hyp(sx - ax, fz0 - az), d = u * (L1 + L2);
      if (d < L1) { x = lerp(px, ax, d / L1); z = lerp(pz, az, d / L1); } else { x = lerp(ax, sx, (d - L1) / L2); z = lerp(az, fz0, (d - L1) / L2); }
    } else if (ct >= PAV.out[1] && ct < PAV.back[0]) { x = sx; z = paviseFront(ct); onCw = true; }
    else if (ct >= PAV.back[0] && ct < PAV.home[0]) {
      const u = smooth((ct - PAV.back[0]) / (PAV.back[1] - PAV.back[0])), zb = paviseFront(PAV.back[0]);
      const L1 = Math.abs(4.6 - zb), L2 = hyp(sd[0] - sx, sd[1] - 4.6), d = u * (L1 + L2);
      if (d < L1) { x = sx; z = zb + d; onCw = true; } else { x = lerp(sx, sd[0], (d - L1) / L2); z = lerp(4.6, sd[1], (d - L1) / L2); }
    } else if (ct >= PAV.home[0] && ct < PAV.home[1]) {
      const u = smooth((ct - PAV.home[0]) / (PAV.home[1] - PAV.home[0]));
      x = lerp(sd[0], px, u); z = lerp(sd[1], pz, u);
    }
    out.x = x; out.z = z;
    out.y = onCw ? Math.max(rowTop(z - 0.05, ct), rowTop(z + 0.5, ct)) : Math.max(ctx.groundY(x, z), ctx.surfaceY(x, z));
    return out;
  }

  // =====================================================================================================
  // THE LION GUARD'S SMALL FIRE (SIEGE.times.guard: lit at 247, he dozes 276-311, back to the camp at dawn)
  // =====================================================================================================
  const FIRE = { x: 0, y: 0, z: 0, lantern: -1, shown: null, pts: null };
  let flameMesh = null;
  function fireAmt(ct) {
    const lit = TM.guard.fireLit;
    if (ct < lit || ct > 349) return 0;
    if (ct < lit + 3) return 0.2 + 0.8 * smooth((ct - lit) / 3);
    if (ct < 288) return 1;
    if (ct < 312) return 1 - 0.4 * smooth((ct - 288) / 24);          // burning low while he dozes
    if (ct < 338) return 0.6 - 0.3 * smooth((ct - 322) / 16);
    return 0.3 * (1 - smooth((ct - 338) / 10));                      // embers at dawn, out as he goes
  }
  function buildFire(W) {
    const [x, z] = S.guardFire, y = ctx.groundY(x, z);
    FIRE.x = x; FIRE.y = y; FIRE.z = z;
    W.M.makeTranslation(x, y, z); W.shadeH = 1.2; W.lo = 0.7; W.y0 = 0; W.flat = 0;
    put(W, new THREE.CircleGeometry(0.46, 7).rotateX(-PI / 2), COL.ash, { m: X(0, 0.05, 0), sh: false });
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.3; put(W, rock(0.16, 60 + k), k % 2 ? COL.stone : COL.stoneLight, { m: X(Math.sin(a) * 0.55, 0.08, Math.cos(a) * 0.55) }); }
    put(W, box(0.13, 0.13, 0.8), COL.oakDark, { m: X(0, 0.13, 0, 0.12, 0.5, 0), t: 0.7 });
    put(W, box(0.12, 0.12, 0.76), COL.oakDark, { m: X(0, 0.17, 0, -0.1, -0.7, 0), t: 0.6 });
    put(W, box(0.15, 0.15, 0.95), COL.oak, { m: X(0.95, 0.08, -0.55, 0, 1.2, 0) });
    put(W, box(0.14, 0.14, 0.9), COL.oakLight, { m: X(0.9, 0.22, -0.5, 0, 1.0, 0) });
    FIRE.lantern = ctx.addLantern(ctx.v(x, y + 0.55, z));
    FIRE.pts = ctx.scene.children.find((o) => o.isPoints && o.geometry && o.geometry.attributes && o.geometry.attributes.aGlow) || null;
    const g = ctx.jitterGeo(new THREE.OctahedronGeometry(1, 0), 0.25, 3).scale(1, 1.8, 1).translate(0, 1.2, 0);
    flameMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 4);
    [0xff8a2a, 0xffd060, 0xff9a36, 0xff5a1e].forEach((h, k) => flameMesh.setColorAt(k, ctx.lin(h)));
    flameMesh.frustumCulled = false;
    ctx.root.add(flameMesh);
  }
  function placeFire(ct, t) {
    const a = fireAmt(ct);
    // the glow is shown only while it burns (the base lights every lamp from dusk to dawn)
    const on = ct >= TM.guard.fireLit + 0.2 && ct < 349;
    if (FIRE.pts && FIRE.lantern >= 0 && FIRE.shown !== on) {
      FIRE.shown = on;
      FIRE.pts.geometry.attributes.position.setXYZ(FIRE.lantern, FIRE.x, on ? FIRE.y + 0.55 : FIRE.y - 60, FIRE.z);
      FIRE.pts.geometry.attributes.position.needsUpdate = true;
    }
    if (a <= 0.001) { flameMesh.count = 0; return; }
    flameMesh.count = 4;
    const fl = (k, dx, dz, s, h, spin) => {
      const w = s * (0.85 + 0.15 * Math.sin(t * 9 + k * 2.1) + 0.08 * Math.sin(t * 23 + k));
      flameMesh.setMatrixAt(k, _m.compose(_v.set(FIRE.x + dx, FIRE.y + 0.14, FIRE.z + dz), _q.setFromAxisAngle(UP, t * spin + k), _s.set(0.17 * w, 0.2 * w * h, 0.17 * w)));
    };
    const flame = smooth((a - 0.25) / 0.5);
    fl(0, 0, 0, a, flame, 1.3);
    fl(1, 0.02, 0.01, a * (0.8 + 0.2 * Math.sin(t * 13)), flame * 0.8, -1.7);
    fl(2, 0.14, -0.1, a * 0.6, flame * 0.7, 2.1);
    flameMesh.setMatrixAt(3, _m.compose(_v.set(FIRE.x, FIRE.y + 0.06, FIRE.z), _q.setFromAxisAngle(UP, 0.3), _s.set(0.3 * Math.min(1, a * 2), 0.02, 0.3 * Math.min(1, a * 2))));
    flameMesh.instanceMatrix.needsUpdate = true;
  }

  // =====================================================================================================
  // INIT
  // =====================================================================================================
  let skinMesh = null;
  const T3TAG = new THREE.Vector3(), CWTAG = new THREE.Vector3();
  function init(c) {
    ctx = c; S = ctx.SIEGE; TM = S.times;
    nb();     // bone 0: unused, the identity
    prepT3(); makeParts();
    const K = builder(true), W = builder(false);

    // ----- the bare patch and its marking stakes (static: they stay all along) -----
    {
      const Mp = E.M, n = 8, hx = E.hw + E.out + 1.3, hz = E.len + 2.6;
      W.M.identity(); W.shadeH = 1; W.lo = 1; W.y0 = 0; W.flat = 0;
      const pos = [], cols = [], vtx = (i, j) => {
        const u = i / n * 2 - 1, w = j / n * 2 - 1, edge = Math.max(Math.abs(u), Math.abs(w)) > 0.99;
        const jit = edge ? 0.82 + 0.18 * ctx.hash(i, j, 5, 1) : 1;
        _v.set(u * hx * jit, 0, w * hz * jit).applyMatrix4(Mp);
        _v.y = ctx.groundY(_v.x, _v.z) + 0.05;
        return [_v.x, _v.y, _v.z];
      };
      const P = [];
      for (let i = 0; i <= n; i++) { P.push([]); for (let j = 0; j <= n; j++) P[i].push(vtx(i, j)); }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const a = P[i][j], b = P[i + 1][j], cc = P[i + 1][j + 1], d = P[i][j + 1];
        pos.push(...a, ...cc, ...b, ...a, ...d, ...cc);
        for (let k = 0; k < 2; k++) { const col = L(ctx.hash(i, j, k, 9) < 0.3 ? COL.patchDark : COL.patch); for (let q = 0; q < 3; q++) cols.push(col.r * 0.92, col.g * 0.92, col.b * 0.92); }
      }
      W.pos.push(...pos); W.col.push(...cols);
      // the stakes at the base's corners and the outrigger feet, a cord between the corners
      W.M.identity(); W.shadeH = 1; W.lo = 0.7; W.y0 = 0;
      const sx0 = E.hw + 0.7, sz0 = E.len + 0.8;
      const stakes = [[-sx0, -sz0], [sx0, -sz0], [sx0, sz0], [-sx0, sz0], [-(E.hw + E.out + 0.6), 0], [E.hw + E.out + 0.6, 0]].map(([x, z]) => {
        const p = new THREE.Vector3(x, 0, z).applyMatrix4(Mp); p.y = ctx.groundY(p.x, p.z); return p;
      });
      for (const p of stakes) { W.y0 = 0; put(W, box(0.09, 0.85, 0.09), COL.stake, { m: X(p.x, p.y + 0.38, p.z, 0.05, 0, 0.04) }); }
      for (let k = 0; k < 4; k++) {
        const a = stakes[k], b = stakes[(k + 1) % 4];
        beam(W, [a.x, a.y + 0.62, a.z], [b.x, b.y + 0.62, b.z], 0.025, COL.rope, { sh: false, t: 0.85 });
      }
    }
    // ----- T3 -----
    const TRI = {}, tri = (k) => { TRI[k] = K.pos.length / 9 - Object.values(TRI).reduce((x, y) => x + y, 0); };
    tri('none');
    buildT3(K); tri('t3');
    // ----- the carts and the wagon (two horses each) -----
    {
      const C = TM.column;
      const cartPath = new Path(roundPts(S.paths.column.slice(0, 4).concat(S.paths.cartTrack.slice(1)), 3.5));
      const wagonPath = new Path(roundPts(S.paths.column, 3.5));
      HCH = window.CHARACTERS && window.CHARACTERS.horse ? window.CHARACTERS.horse : null;
      if (HCH) horseRig = ctx.kit.makeRig();
      for (let k = 0; k < 5; k++) {
        const cart = k < 4;
        const team = {
          kind: cart ? 'cart' : 'wagon', k, o: cart ? C.order.carts[k] : C.order.wagon, path: cart ? cartPath : wagonPath,
          stopD: cart ? cartPath.L - 7.2 * k : wagonPath.L - 5.0, phase0: k * 1.7, M: new THREE.Matrix4(),
          cur: { fi: 0, d: 0, vis: 0, x: 0, z: 0, yaw: 0, s: 0 }, horses: [], blob: ctx.blob(cart ? 1.25 : 1.5),
        };
        if (cart) buildCartBody(K, team); else buildWagonBody(K, team);
        teamTables(team);
        if (HCH) for (let s = 0; s < 2; s++) {
          const f = HCH.make(ctx.kit, horseRig, { coat: (k + s) % 3 === 1 ? 'grey' : 'bay', livery: 'cart', cloth: 'lion' });
          team.horses.push({ f, blob: ctx.blob(f.shadowR * 0.95) });
        }
        team.free = cart ? 0 : TM.column.tailArrives + 4;   // when the team is unhitched (a cart: below)
        if (cart) {
          // the unload window (SIEGE.times.carts.unload, shared out: cart k's while its stage goes up); which side T3 is on
          const U = TM.carts.unload, w = (U[1] - U[0]) / 4;
          team.unload = [Math.max(TM.carts.atT3[k] + 0.4, U[0] + k * w - 0.4), U[0] + (k + 1) * w + 0.3];
          team.free = team.unload[1] + 0.8;
          const iEnd = team.N - 1, cx = team.cx[iEnd], cz = team.cz[iEnd], cy = team.cyaw[iEnd];
          const lx = (E.x - cx) * Math.cos(cy) - (E.z - cz) * Math.sin(cy);
          team.sideS = lx >= 0 ? 1 : -1;
          // the top timbers come off first, then the bottom ones, nearest that side first; rank[j] is timber j's turn
          const off = team.sideS > 0 ? [3, 4, 2, 1, 0] : [4, 3, 0, 1, 2];
          team.rank = [0, 0, 0, 0, 0];
          off.forEach((j, rank) => { team.rank[j] = rank; });
        }
        team.pub = {
          kind: team.kind, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, visible: false, seat: new THREE.Vector3(), walker: new THREE.Vector3(),
          at: (ct, out) => { const c = teamAt(team, ct); out = out || {}; out.x = c.x; out.z = c.z; out.yaw = c.yaw; out.d = c.d; out.v = ct < TB0 ? 0 : (tabAt(team.D, Math.min(c.fi + 1, team.N - 1)) - c.d) * 30; return out; },
        };
        teams.push(team);
      }
      if (HCH) {
        ctx.Blocky.finish(horseRig, ctx.root);
        for (const tm of teams) for (const h of tm.horses) { h.f.floor = (x, z) => ctx.groundY(x, z); h.f.set({ hide: true }); }
      }
    }
    // ----- the huts and the causeway -----
    tri('carts');
    buildHuts(K); tri('huts');
    buildCauseway(K); tri('causeway');
    window.__nwTris = Object.assign(TRI, { world: W.pos.length / 9, horses: horseRig ? horseRig.tris : 0 });
    // ----- the guard's fire -----
    buildFire(W);

    // the static world: one vertex-coloured mesh, merged by the base with the rest of the world
    ctx.world.add(new THREE.Mesh(finish(W), ctx.mat(0xffffff, { vertexColors: true })));
    // the moving parts: one skinned mesh, rigid bones
    const skinMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, skinning: true, side: THREE.DoubleSide });
    skinMat.userData.extraKey = 'newworks-skin';
    // T3's own triangles (the first ones built) can dissolve under the final mist (T3_FADE)
    skinMat.onBeforeCompile = (sh) => {
      sh.uniforms.uDis = DIS.uDis;
      sh.vertexShader = 'attribute float aT3;\nvarying float vT3;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT3 = aT3;');
      sh.fragmentShader = 'uniform float uDis;\nvarying float vT3;\n' + sh.fragmentShader.replace('void main() {',
        'void main() {\n  if (vT3 > 0.5 && uDis > 0.0) { vec2 q = floor(gl_FragCoord.xy); if (fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453) < uDis) discard; }');
    };
    const kGeo = finish(K), nT3 = (TRI.none + TRI.t3) * 3, aT3 = new Float32Array(kGeo.attributes.position.count);
    aT3.fill(1, TRI.none * 3, nT3);
    kGeo.setAttribute('aT3', new THREE.BufferAttribute(aT3, 1));
    skinMesh = new THREE.SkinnedMesh(kGeo, skinMat);
    for (const b of bones) skinMesh.add(b);
    skinMesh.updateMatrixWorld(true);
    skinMesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    skinMesh.frustumCulled = false;
    ctx.root.add(skinMesh);

    // ----- what the others need -----
    const atE = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(E.M);
    const shots = T3SHOTS.map((s) => {
      const st = { phi: releasePhi(E.D), psi: 0, mode: 'release', s: E.D };
      armLocal(st);
      const p = pouchLocal(st, E.tip.y, E.tip.z, { x: 0, y: 0, z: 0 });
      return { id: s.id, wind: s.wind, load: s.load, release: s.release, leave: s.release + E.D, impact: s.impact, at: new THREE.Vector3(s.at[0], s.at[1], s.at[2]),
        P0: new THREE.Vector3(p.x, p.y + E.stoneR * 0.5, p.z).applyMatrix4(E.M), hit: s.hit, damage: s.damage };
    });
    armLocal({ phi: 0 });
    const cocked = (() => { const st = { phi: E.phiC, psi: 0, mode: 'rest', s: 0 }; armLocal(st); const p = pouchLocal(st, E.tip.y, E.tip.z, { x: 0, y: 0, z: 0 }); armLocal({ phi: 0 }); return atE(p.x, 0, p.z); })();
    ctx.t3 = {
      x: E.x, y: E.y, z: E.z, yaw: E.yaw, face: E.yaw, M: E.M, H: E.H, L: E.L, Sh: E.Sh, R: E.R, stoneR: E.stoneR, D: E.D,
      axle: atE(0, E.H, 0), tip: new THREE.Vector3(), pouch: new THREE.Vector3(),
      pouchAt, tipAt, armAt: (ct) => t3State(ct, STP).phi,
      shots, winds: E.winds, loads: E.loads, triggers: E.triggers,
      wheels: [atE(-E.wheel.x, E.wheel.y, E.wheel.z), atE(E.wheel.x, E.wheel.y, E.wheel.z)],
      wheelAxis: new THREE.Vector3(1, 0, 0).applyAxisAngle(UP, E.yaw), wheelR: E.wheel.r, treadR: E.wheel.r - 0.06,
      wheelFloor: E.y + E.wheel.y - (E.wheel.r - 0.06), wheelAngle: 0, wheelAngleAt: t3Wheel, wheelSpeedAt: t3WheelSpeed,
      catchAt: atE(0, 0, -E.L * Math.sin(E.phiC) - 0.75), trough: cocked, trigger: atE(1.5, 0, -E.L * Math.sin(E.phiC) - 0.25),
      // the filling staging (world): deck height, where the carpenters tip and scoop, the ramp's top and foot
      stage: { y: E.y + E.stage.y, tips: E.stage.tips.map(([x, z]) => atE(x, 0, z)), heaps: E.stage.heaps.map(([x, z]) => atE(x * 0.55, 0, z + 0.25)),
        top: atE(0, 0, E.stage.z1 - 0.15), foot: atE(0, 0, E.stage.rampTo + 0.5), from: TM.t3Build.arm[0] + 1 },
      build: TM.t3Build, exists: (ct) => ct >= TM.t3Build.frame[0] && ct < 595,
      builtAt: (ct) => clamp01((ct - TM.t3Build.frame[0]) / (TM.t3Build.ready - TM.t3Build.frame[0])) * (ct < 586.5 ? 1 : 1 - smooth((ct - 586.5) / 8.5)),
    };
    ctx.siege = ctx.siege || {};
    ctx.siege.t3 = ctx.t3;
    ctx.causeway = {
      x0: S.causeway.x0, x1: S.causeway.x1, z0: S.causeway.z0, z1: S.causeway.z1, x: S.causeway.x, rows: CW.rows,
      topAt, bundles: CW.bundles.map((B) => ({ row: B.row, t0: B.t0, t: B.t, x: B.x, z: B.z, y: B.y, top: B.top, from: B.from, stand: B.stand })),
      earth: CW.earth.map((E2) => ({ row: E2.row, t0: E2.t0, t: E2.t, x: E2.x, z: E2.z, top: E2.top, from: E2.from, stand: E2.stand })),
      planks: CW.planks.map((P) => ({ t0: P.t0, t: P.t, z0: P.z0, z1: P.z1, top: P.top })),
      paviseFront, paviseAt: (i, ct, out) => paviseAt(i, ct, out || {}), pavises: CW.pav,
      built: (ct) => (ct < 412 || ct > SINK[1] ? 0 : clamp01((ct - 412) / (TM.causeway.done - 412))),
    };
    ctx.carts = teams.map((tm) => tm.pub);
    ctx.huts = { at: S.huts.at, rise: TM.huts.rise, amtAt: (k, ct) => hutAmt(huts[k], ct).c };

    // walking on the causeway, exactly while it's there
    ctx.addSurface((x, z) => topAt(x, z, ctx.cycle.t));
    // camera floors: T3 while it stands, the carts, the huts
    ctx.addCamFloor((x, z) => {
      const ct = ctx.cycle.t;
      let h = null;
      if (ct > TM.t3Build.frame[0] && ct < 594) {
        const dx = x - E.x, dz = z - E.z, cy = Math.cos(E.yaw), sy = Math.sin(E.yaw), lx = dx * cy - dz * sy, lz = dx * sy + dz * cy;
        if (Math.abs(lx) < E.hw + E.out + 0.5 && Math.abs(lz) < E.len + 1) h = E.y + E.H + 1.4;
      }
      for (const tm of teams) if (tm.pub.visible && hyp(x - tm.pub.x, z - tm.pub.z) < 2.4) h = Math.max(h === null ? -1e9 : h, tm.pub.y + 2.4);
      for (const hu of huts) if ((hu.amt || 0) > 0.3 && hyp(x - hu.x, z - hu.z) < 2.3) h = Math.max(h === null ? -1e9 : h, hu.y + 2.9);
      return h;
    });
    // labels (labels.js), each only while its thing is there
    ctx.tag('t3', () => (ctx.t3.exists(ctx.cycle.t) ? T3TAG.copy(ctx.t3.axle) : null), { r: 7 });
    ctx.tag('causeway', () => {
      const ct = ctx.cycle.t;
      if (ct < CW.bundles[0].t || ct > SINK[0]) return null;
      let zN = CW.rows[0];
      for (let r = 0; r < 10; r++) if (ct >= CW.bundles[2 * r].t) zN = CW.rows[r];
      return CWTAG.set(10.5, 0.3, (4 + zN) / 2);
    }, { r: 3.2 });
    for (const tm of teams) if (tm.kind === 'cart') { const p = new THREE.Vector3(); ctx.tag('carts', () => (tm.pub.visible ? p.set(tm.pub.x, tm.pub.y + 1.6, tm.pub.z) : null), { r: 2.2 }); }
    for (const hu of huts) { const p = new THREE.Vector3(hu.x, hu.y + 2.6, hu.z); ctx.tag('huts', () => ((hu.amt || 0) > 0.5 ? p : null), { r: 2.6 }); }

    update(ctx.clock.elapsed, 0);
  }

  // =====================================================================================================
  // UPDATE (a pure function of the cycle time; nothing allocated here, the horses' poses aside, as in people.js)
  // =====================================================================================================
  function update(t) {
    const ct = ctx.cycle.t;
    DIS.uDis.value = ct < T3_FADE[0] ? 0 : smooth((ct - T3_FADE[0]) / (T3_FADE[1] - T3_FADE[0]));
    placeT3(ct);
    placeTeams(ct, t);
    placeHuts(ct);
    placeCauseway(ct);
    placeFire(ct, t);
  }

  window.Scene.register({ name: 'newworks', init, update });
})();
