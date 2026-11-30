// city.js: Minas Tirith (DESIGN.md 1, 2, 7, 9, 12; research.md 2 and 15). Seven circles of wall on the base's cone
// against Mindolluin, every measurement from ctx.MT (the base wins over DESIGN.md):
//   the first wall BLACK (of Orthanc's stone), the tallest and strongest, crenellated, with square bastions and the two
//   gate towers; the Great Gate facing east, its iron-bound doors (MT.gate, MT.gateDoors) that shudder at Grond's
//   first two blows (MT.times.grondStrokes) and burst inward in pieces at the third (gateBreaks, gateBurst), in dust,
//   and stay broken until the reset under the final smoke (MT.times.reset);
//   walls 2-7 WHITE retaining walls, each with a parapet and merlons and its own gatehouse at MT's angle (the gates
//   zig-zag: east, south-east, north-east, south-east, north-east, south-east, then west through the rock to the
//   seventh); the circles' floors (terraces) and houses of white and grey stone, slate and some red-brown roofs, packed
//   on every tier; the road (MT.roadY) as raised streets climbing along the walls, with vaults under them, and the
//   tunnels through the keel rock in circles 2-5;
//   the keel rock "sharp as a ship-keel facing east" (MT.keel), level with the citadel, with a battlement;
//   the citadel: the White Tower (MT.tower: "fifty fathoms", here 40 m, glistening, slender, a pinnacle) rising from its
//   hall, the plain white banner of the Stewards on its pinnacle, the Court of the Fountain (MT.court) with its lawn,
//   the pool and fountain, and the White Tree (MT.whiteTree): dead and bare, then over MT.times.whiteTreeLeafs it puts
//   out small green leaves and white blossom (the films', the family's choice), in leaf until the reset;
//   fires in the first circle: the seven roofs the fire-pots hit (MT.roofs, MT.times.roofsAlight) catch, burn and
//   smoke (no people in them), dying down through the morning (out by roofsOut), smoking thinly until the smoke covers
//   all (smokeFull), when they're mended;
//   torches on the walls and gates (lit in the Darkness and the dusk), Gondor's pennants on the towers (black with a
//   silver stripe, no device: ours; the tree flies only on the King's banner), the cock on an arch over the first circle's north street (MT.cock), which crows at MT.times.cockCrow.
// Soldier's eye: ctx.city.nav gives the base its own map of the city: MT's floors, the stair up to the first wall's
// walk (south of the gate), and the houses, towers and halls as solid. Everything moving is a pure function of the
// cycle second and matches at the seam (whole doors, no fires, a bare tree at 0 and from the reset).
(function () {
  'use strict';
  const D2R = Math.PI / 180;
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const sm = (x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
  const easeOutBack = (x) => { const c = clamp01(x), k = 1.6; return 1 + (k + 1) * Math.pow(c - 1, 3) + k * Math.pow(c - 1, 2); };

  // state shared by init and update
  let MT, T, CZ;
  let boxes = null, BOX_N = 0, flames = null, puffs = null, puffFade = null, puffGlow = null, flagU = null;
  const DOOR = [];            // door pieces: { s, lx, ly, w, h, hang, rest: { p, q }, delay, dur }
  let cockParts = [], cockBlob = null, cockTap = -1e9, treeTap = -1e9, flagTap = -1e9;
  let charSlots = [];         // per roof { x, y, z, yaw, pitch, w, d, alight }
  const LEAVES = [];          // { x, y, z, s, t0, col, rx, ry, rz }
  const TORCH = [];           // [x, y, z]
  const ROOF_FIRE = [];       // { name, alight, pts: [[x, y, z, size]], top: [x, y, z] }
  let SLOT_DOOR = 0, SLOT_COCK = 0, SLOT_CHAR = 0, SLOT_LEAF = 0;
  let M4, Q1, Q2, V1, V2, V3, E1, COL, AXY, MQ;
  const PUFF_MAX = 72;

  window.Scene.register({
    name: 'city',
    init(ctx) {
      const THREE = ctx.THREE;
      MT = ctx.MT; T = MT.times; CZ = MT.centre[1];
      const CIRC = MT.circles, lin = ctx.lin, hash = ctx.hash, C = ctx.C;
      const rnd = ctx.mulberry32(30190315);   // the 15th of March, 3019
      const rr = (a, b) => a + (b - a) * rnd();
      M4 = new THREE.Matrix4(); Q1 = new THREE.Quaternion(); Q2 = new THREE.Quaternion(); MQ = new THREE.Quaternion();
      V1 = new THREE.Vector3(); V2 = new THREE.Vector3(); V3 = new THREE.Vector3(); E1 = new THREE.Euler(); COL = new THREE.Color();
      AXY = new THREE.Vector3(0, 1, 0);

      // ---------- colours (sRGB picked, linear through ctx.lin) ----------
      const A = (c) => { const k = lin(c); return [k.r, k.g, k.b]; };
      const WHITE = A(C.cityWhite), WSH = A(C.whiteShade), BLK = A(C.wallBlack).map((v) => v * 1.4), BLK_TOP = A(0x46464c), PAVE = A(0xd3ccbb);
      const ROADC = A(0xcfc2a2), KEELC = A(0xb2aca1), KEEL_D = A(0xa8a296), DARK = A(0x1f1c19), DOORC = A(0x3a2c22), WINC = A(0x2a2826);
      const TOWERW = A(0xf3f0e9), LAWN = A(0x6f9348), WATERC = A(0x5f8a92), BARK = A(0xe2ded6), IRON = A(0x404044), TIMBER = A(0x4e3a2a);
      const SLATES = [A(0x5d6570), A(0x6b717a), A(0x525a64)], REDS = [A(0x8e5a44), A(0x9e6a4f), A(0x845040)], FLATR = A(0xd6d0c2);
      const HOUSEW = [A(0xe8e4da), A(0xdcd6c8), A(0xe6dccb), A(0xd2cdc0), A(0xeeeae0), A(0xc9c4b8)];
      const mul = (c, m) => [c[0] * m, c[1] * m, c[2] * m];

      // ---------- geometry: triangles straight into arrays, coloured per vertex ----------
      const WORLD = { P: [], C: [] }, TOWER = { P: [], C: [] };
      let BUF = WORLD;
      const pv = (p, c) => { BUF.P.push(p[0], p[1], p[2]); BUF.C.push(c[0], c[1], c[2]); };
      // a triangle turned to face n (any winding in)
      function tri(a, b, c, ca, cb, cc, n) {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        if (nx * n[0] + ny * n[1] + nz * n[2] < 0) { pv(a, ca); pv(c, cc); pv(b, cb); } else { pv(a, ca); pv(b, cb); pv(c, cc); }
      }
      const quad = (a, b, c, d, ca, cb, cc, cd, n) => { tri(a, b, c, ca, cb, cc, n); tri(a, c, d, ca, cc, cd, n); };
      const P2 = (r, deg) => [r * Math.sin(deg * D2R), CZ + r * Math.cos(deg * D2R)];
      const N2 = (deg, k) => [Math.sin(deg * D2R) * (k || 1), 0, Math.cos(deg * D2R) * (k || 1)];
      // shade toward the foot of a face: g(y) from lo at yb to 1 at yb + H
      const grad = (o, y) => (o.lo === undefined ? 1 : o.lo + (1 - o.lo) * sm((y - o.yb) / o.H));
      // stone courses: alternating bands (absolute heights, so walls line up)
      const course = (y, ch, seed, amp) => { const k = Math.floor(y / ch); return 1 + ((k & 1) ? -amp : amp * 0.8) + amp * 1.2 * (hash(k, seed, 3, 7) - 0.5); };
      // a vertical face from A to B ([x, z]) between y0 and y1, facing n. o: { c, m, ch (course height), amp, seed, lo, yb, H, cuts }
      function vface(Ap, Bp, y0, y1, n, o) {
        if (y1 - y0 < 0.01) return;
        const ys = [y0];
        if (o.ch) for (let k = Math.floor(y0 / o.ch) + 1; k * o.ch < y1 - 0.05; k++) if (k * o.ch > y0 + 0.05) ys.push(k * o.ch);
        ys.push(y1);
        const m = o.m === undefined ? 1 : o.m;
        for (let i = 0; i < ys.length - 1; i++) {
          const ya = ys[i], yb = ys[i + 1], bm = o.ch ? course((ya + yb) / 2, o.ch, o.seed || 1, o.amp || 0.03) : 1;
          const ca = mul(o.c, m * bm * grad(o, ya)), cd = mul(o.c, m * bm * grad(o, yb));
          quad([Ap[0], ya, Ap[1]], [Bp[0], ya, Bp[1]], [Bp[0], yb, Bp[1]], [Ap[0], yb, Ap[1]], ca, ca, cd, cd, n);
        }
      }
      // a vertical face with a sloping top: from y0 to ya (at A) and yb (at B)
      function vslope(Ap, Bp, y0, ya, yb, n, o) {
        if (ya - y0 < 0.01 && yb - y0 < 0.01) return;
        const m = o.m === undefined ? 1 : o.m;
        const c0 = mul(o.c, m * grad(o, y0)), ca = mul(o.c, m * grad(o, ya)), cb = mul(o.c, m * grad(o, yb));
        quad([Ap[0], y0, Ap[1]], [Bp[0], y0, Bp[1]], [Bp[0], yb, Bp[1]], [Ap[0], ya, Ap[1]], c0, c0, cb, ca, n);
      }
      // a horizontal convex polygon (fan) at y facing up (or down)
      function hpoly(pts, y, c, down) {
        const n = [0, down ? -1 : 1, 0];
        for (let i = 1; i < pts.length - 1; i++) tri([pts[0][0], y, pts[0][1]], [pts[i][0], y, pts[i][1]], [pts[i + 1][0], y, pts[i + 1][1]], c, c, c, n);
      }
      // a prism over a convex polygon [[x, z], ...] from y0 to y1. o: side options (vface), top colour, noTop, under, skip(nx, nz)
      function prism(pts, y0, y1, o) {
        let cx = 0, cz = 0;
        for (const p of pts) { cx += p[0]; cz += p[1]; }
        cx /= pts.length; cz /= pts.length;
        for (let i = 0; i < pts.length; i++) {
          const Ap = pts[i], Bp = pts[(i + 1) % pts.length];
          let nx = -(Bp[1] - Ap[1]), nz = Bp[0] - Ap[0];
          const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
          if (nx * ((Ap[0] + Bp[0]) / 2 - cx) + nz * ((Ap[1] + Bp[1]) / 2 - cz) < 0) { nx = -nx; nz = -nz; }
          if (o.skip && o.skip(nx, nz)) continue;
          const sm2 = o.sideM ? o.sideM(nx, nz) : 1;
          vface(Ap, Bp, y0, y1, [nx, 0, nz], Object.assign({}, o, { m: (o.m === undefined ? 1 : o.m) * sm2 }));
        }
        if (!o.noTop) hpoly(pts, y1, o.top || mul(o.c, 1.05));
        if (o.under) hpoly(pts, y0, mul(o.c, o.under), true);
      }
      // an oriented box: centre (cx, cz), yaw (its local +z along (sin yaw, cos yaw)), half-sizes hw (local x), hd (local z)
      function oboxPts(cx, cz, yaw, hw, hd) {
        const rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
        return [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd]].map(([a, b]) => [cx + rx * a + fx * b, cz + rz * a + fz * b]);
      }
      const box = (x0, x1, y0, y1, z0, z1, o) => prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, o);
      // a ring sector's corners (r0 < r1, d0 < d1)
      const sector = (r0, r1, d0, d1) => [P2(r1, d0), P2(r1, d1), P2(r0, d1), P2(r0, d0)];
      // a dark (or coloured) patch laid on a vertical face: centre (x, y, z), facing (nx, nz), w wide, from y to y + h
      function decal(x, y, z, nx, nz, w, h, c, off) {
        const o = off || 0.03, tx = nz, tz = -nx, px = x + nx * o, pz = z + nz * o;
        quad([px - tx * w / 2, y, pz - tz * w / 2], [px + tx * w / 2, y, pz + tz * w / 2], [px + tx * w / 2, y + h, pz + tz * w / 2], [px - tx * w / 2, y + h, pz - tz * w / 2], c, c, c, c, [nx, 0, nz]);
      }
      // an arch-topped dark opening on a vertical face (springing at y + h - rise)
      function archDecal(x, y, z, nx, nz, w, h, rise, c, off) {
        const o = off || 0.03, tx = nz, tz = -nx, px = x + nx * o, pz = z + nz * o, n = [nx, 0, nz], ys = y + h - rise;
        const at = (u, yy) => [px + tx * u, yy, pz + tz * u];
        quad(at(-w / 2, y), at(w / 2, y), at(w / 2, ys), at(-w / 2, ys), c, c, c, c, n);
        const K = 3;
        for (let i = 0; i < K; i++) {
          const a0 = Math.PI * i / K, a1 = Math.PI * (i + 1) / K;
          tri(at(0, ys), at(w / 2 * Math.cos(a0), ys + rise * Math.sin(a0)), at(w / 2 * Math.cos(a1), ys + rise * Math.sin(a1)), c, c, c, n);
        }
      }
      // merlons: a ring of blocks on a parapet from deg d0 to d1 (r0..r1, y0..y1), `pitch` m apart, `w` wide; skip(deg)
      function merlons(r0, r1, d0, d1, y0, y1, pitch, w, c, skip) {
        const rm = (r0 + r1) / 2, step = pitch / rm / D2R, hw = w / 2 / rm / D2R;
        const n = Math.max(1, Math.floor((d1 - d0) / step));
        const off = (d1 - d0 - n * step) / 2 + step / 2;
        for (let k = 0; k < n; k++) {
          const d = d0 + off + k * step;
          if (skip && skip(d)) continue;
          prism(sector(r0, r1, d - hw, d + hw), y0, y1, { c, lo: 0.9, yb: y0, H: 1 });
        }
      }

      // ---------- solids for Soldier's eye and the camera (houses, towers, halls), on a grid ----------
      const SEC = []; const mark = (k) => SEC.push([k, WORLD.P.length / 9]);
      const SOLIDS = [];   // { cx, cz, rx, rz, fx, fz, hw, hd, top, y0, cam }
      const addSolid = (cx, cz, yaw, hw, hd, y0, top, o) => SOLIDS.push(Object.assign({ cx, cz, rx: Math.cos(yaw), rz: -Math.sin(yaw), fx: Math.sin(yaw), fz: Math.cos(yaw), hw, hd, y0, top, nav: true, cam: true }, o || {}));
      // a ring-sector solid as an oriented box round its middle
      const addSectorSolid = (r0, r1, d0, d1, y0, top, o) => {
        const dm = (d0 + d1) / 2, rm = (r0 + r1) / 2, c = P2(rm, dm);
        addSolid(c[0], c[1], dm * D2R, rm * Math.sin((d1 - d0) / 2 * D2R) + 0.05, (r1 - r0) / 2, y0, top, o);
      };

      mark('wall1');
      // =================================================================================================================
      // THE FIRST WALL (black, of the same stone as Orthanc: research 2), the Great Gate and its towers
      // =================================================================================================================
      const C1 = CIRC[0], R1 = C1.R, RI1 = C1.inner, WALK = C1.walk, PAR_I = R1 - C1.parapet, PAR_T = 11.8, MER_T = 12.6;
      const G = MT.gate, GH = G.half, SPR = 6.8, CROWN = G.arch;   // the arch springs at 6.8, its crown at 8.5
      const BOPT = { c: BLK, ch: 2.0, amp: 0.08, seed: 11, lo: 0.7, yb: 0, H: 9 };
      const BASTIONS = [-75, -50, 50, 75];
      const BAS = { r0: PAR_I, r1: R1 + 3.6, hw: 3.4, top: 13.8, par: 14.6, mer: 15.3 };
      const inBastion = (deg) => BASTIONS.some((b) => Math.abs(deg - b) < (BAS.hw + 0.4) / R1 / D2R);
      const towerX0 = G.towerX - G.towerHalf, towerX1 = G.towerX + G.towerHalf, towerZ0 = G.towerZ - G.towerHalf, towerZ1 = G.towerZ + G.towerHalf;
      const inGateTower = (x, z, m) => Math.abs(x) > towerX0 - (m || 0) && Math.abs(x) < towerX1 + (m || 0) && z > towerZ0 - (m || 0) && z < towerZ1 + (m || 0);
      {
        const span = C1.span + 4;
        for (const s of [-1, 1]) {
          // the boundaries: the gate's jamb (x = s * GH exactly, at each radius), then every ~4 degrees to the rock
          const dO0 = Math.asin(GH / R1) / D2R, dI0 = Math.asin(GH / RI1) / D2R, dP0 = Math.asin(GH / PAR_I) / D2R;
          const nSeg = Math.ceil((span - dO0) / 5);
          for (let k = 0; k < nSeg; k++) {
            const da = k === 0 ? null : dO0 + (span - dO0) * k / nSeg, db = dO0 + (span - dO0) * (k + 1) / nSeg;
            const aO = s * (k === 0 ? dO0 : da), aI = s * (k === 0 ? dI0 : da), aP = s * (k === 0 ? dP0 : da), bb = s * db;
            const mid = (aO + bb) / 2;
            // the outer face (to the parapet's top), the inner face (to the walk), the walk, the parapet
            vface(P2(R1, aO), P2(R1, bb), -0.6, PAR_T, N2(mid), BOPT);
            vface(P2(RI1, aI), P2(RI1, bb), -0.4, WALK, N2(mid, -1), Object.assign({}, BOPT, { m: 1.35, ch: 0 }));
            const walkPts = [P2(RI1, aI), P2(RI1, bb), P2(PAR_I, bb), P2(PAR_I, aP)];
            hpoly(walkPts, WALK, mul(BLK_TOP, 0.95 + 0.1 * hash(k, s, 1, 3)));
            vface(P2(PAR_I, aP), P2(PAR_I, bb), WALK, PAR_T, N2(mid, -1), { c: BLK, m: 0.95, lo: 0.85, yb: WALK, H: 1 });
            hpoly([P2(PAR_I, aP), P2(PAR_I, bb), P2(R1, bb), P2(R1, aO)], PAR_T, mul(BLK_TOP, 1.1));
          }
          // the jamb of the gate passage (x = s * GH), up to the arch's springing
          const jo = P2(R1, s * dO0), ji = P2(RI1, s * dI0);
          vface(jo, ji, 0, SPR, [-s, 0, 0], { c: BLK, m: 0.62, lo: 0.6, yb: 0, H: 7 });
          // merlons along the parapet (not where the gate towers and bastions stand)
          merlons(PAR_I, R1, s > 0 ? dO0 + 0.4 : -span, s > 0 ? span : -dO0 - 0.4, PAR_T, MER_T, 2.4, 1.3, BLK, (d) => {
            const p = P2(R1 - 0.4, d);
            return inGateTower(p[0], p[1], 0.3) || inBastion(d) || Math.abs(p[0]) < GH + 0.2;
          });
        }
        // the gateway's lintel and arch over the passage (x -GH..GH, z 0 front to -4 back): the arch springs at SPR and
        // rises to CROWN; over it the wall walk and the parapet run on across the gate
        const ZF = 0.02, ZB = G.passage.z0, ARCH_K = 6;
        const arch = [];
        for (let i = 0; i <= ARCH_K; i++) { const a = Math.PI * i / ARCH_K; arch.push([GH * Math.cos(a), SPR + (CROWN - SPR) * Math.sin(a)]); }
        for (let i = 0; i < ARCH_K; i++) {
          const [x0, y0] = arch[i], [x1, y1] = arch[i + 1];
          // front (east) face above the arch, back (west) face, and the soffit
          const cf = mul(BLK, 0.98), cb = mul(BLK, 0.9);
          quad([x0, y0, ZF], [x1, y1, ZF], [x1, PAR_T, ZF], [x0, PAR_T, ZF], cf, cf, mul(BLK, 1.02), mul(BLK, 1.02), [0, 0, 1]);
          quad([x0, y0, ZB], [x1, y1, ZB], [x1, WALK, ZB], [x0, WALK, ZB], cb, cb, cb, cb, [0, 0, -1]);
          const nx = -(x0 + x1) / 2, ny = -((y0 + y1) / 2 - SPR), l = Math.hypot(nx, ny) || 1, cs = mul(BLK, 0.5);
          quad([x0, y0, ZF], [x1, y1, ZF], [x1, y1, ZB], [x0, y0, ZB], cs, cs, cs, cs, [nx / l, ny / l, 0]);
        }
        // a pale keystone and voussoir band round the arch (the gate's outline reads in the dark)
        for (let i = 0; i < ARCH_K; i++) {
          const [x0, y0] = arch[i], [x1, y1] = arch[i + 1], c = mul(BLK_TOP, i === 2 || i === 3 ? 1.5 : 1.25);
          const e0 = [x0 * 1.16, SPR + (y0 - SPR) * 1.35], e1 = [x1 * 1.16, SPR + (y1 - SPR) * 1.35];
          quad([x0, y0, ZF + 0.03], [x1, y1, ZF + 0.03], [e1[0], e1[1], ZF + 0.03], [e0[0], e0[1], ZF + 0.03], c, c, c, c, [0, 0, 1]);
        }
        hpoly([[-GH, ZB], [GH, ZB], [GH, ZB + 3.2], [-GH, ZB + 3.2]], WALK, BLK_TOP);
        quad([-GH, WALK, ZB + 3.2], [GH, WALK, ZB + 3.2], [GH, PAR_T, ZB + 3.2], [-GH, PAR_T, ZB + 3.2], BLK, BLK, BLK, BLK, [0, 0, -1]);
        hpoly([[-GH, ZB + 3.2], [GH, ZB + 3.2], [GH, ZF], [-GH, ZF]], PAR_T, mul(BLK_TOP, 1.1));
        for (const x of [-1.25, 1.25]) box(x - 0.65, x + 0.65, PAR_T, MER_T, ZB + 3.2, ZF, { c: BLK, lo: 0.9, yb: PAR_T, H: 1 });

        // the gate towers: square, projecting from the wall either side of the gate, a fighting platform at 14.6
        // behind a parapet with merlons to the base's top (16); a door from the wall walk; arrow slits
        const TP = 14.6, TPAR = 15.4, TT = G.towerTop;
        for (const s of [-1, 1]) {
          const x0 = s > 0 ? towerX0 : -towerX1, x1 = s > 0 ? towerX1 : -towerX0;
          box(x0, x1, -0.6, TPAR, towerZ0, towerZ1, Object.assign({}, BOPT, { noTop: true, H: 12, sideM: (nx, nz) => 1 + 0.08 * nz }));
          const ix0 = x0 + 0.6, ix1 = x1 - 0.6, iz0 = towerZ0 + 0.6, iz1 = towerZ1 - 0.6;
          hpoly([[ix0, iz0], [ix1, iz0], [ix1, iz1], [ix0, iz1]], TP, BLK_TOP);
          // the parapet's inner faces and top
          const inner = [[ix0, iz0], [ix1, iz0], [ix1, iz1], [ix0, iz1]];
          for (let i = 0; i < 4; i++) {
            const a = inner[i], b = inner[(i + 1) % 4], mx = (a[0] + b[0]) / 2 - (x0 + x1) / 2, mz = (a[1] + b[1]) / 2 - (towerZ0 + towerZ1) / 2, l = Math.hypot(mx, mz);
            vface(a, b, TP, TPAR, [-mx / l, 0, -mz / l], { c: BLK, m: 0.9 });
          }
          const outer = [[x0, towerZ0], [x1, towerZ0], [x1, towerZ1], [x0, towerZ1]];
          for (let i = 0; i < 4; i++) quad([outer[i][0], TPAR, outer[i][1]], [outer[(i + 1) % 4][0], TPAR, outer[(i + 1) % 4][1]], [inner[(i + 1) % 4][0], TPAR, inner[(i + 1) % 4][1]], [inner[i][0], TPAR, inner[i][1]], BLK_TOP, BLK_TOP, BLK_TOP, BLK_TOP, [0, 1, 0]);
          // merlons: three a side
          for (let i = 0; i < 3; i++) {
            const u = x0 + 0.35 + i * ((x1 - x0 - 0.7 - 1.1) / 2), v = towerZ0 + 0.35 + i * ((towerZ1 - towerZ0 - 0.7 - 1.1) / 2);
            box(u, u + 1.1, TPAR, TT, towerZ1 - 0.6, towerZ1, { c: BLK, lo: 0.9, yb: TPAR, H: 1 });
            box(u, u + 1.1, TPAR, TT, towerZ0, towerZ0 + 0.6, { c: BLK, lo: 0.9, yb: TPAR, H: 1 });
            box(x0, x0 + 0.6, TPAR, TT, v, v + 1.1, { c: BLK, lo: 0.9, yb: TPAR, H: 1 });
            box(x1 - 0.6, x1, TPAR, TT, v, v + 1.1, { c: BLK, lo: 0.9, yb: TPAR, H: 1 });
          }
          // arrow slits on the east face and the side facing the gate, a door from the walk on the west face
          const xm = (x0 + x1) / 2, xg = s > 0 ? x0 : x1;
          for (const y of [4.5, 9.5]) { decal(xm, y, towerZ1, 0, 1, 0.32, 1.7, DARK); decal(xg, y + 1.2, (towerZ0 + towerZ1) / 2 + 1.2, -s, 0, 0.32, 1.5, DARK); }
          archDecal(xm, WALK, towerZ0, 0, -1, 1.3, 2.3, 0.5, DARK);
          addSolid(xm, (towerZ0 + towerZ1) / 2, 0, G.towerHalf, G.towerHalf, -1, TT, { nav: true });
          // a torch on the tower's side by the gate
          // (integration: on the tower's east face, a metre and a half from the gate's edge, clear of Grond's housing at the gate)
          TORCH.push([xg + s * 1.4, 7.6, towerZ1 + 0.32]);
          box(xg + s * 1.4 - 0.07, xg + s * 1.4 + 0.07, 6.9, 7.5, towerZ1, towerZ1 + 0.2, { c: TIMBER, noTop: false });
        }
        // the bastions: square towers standing out from the wall's face, behind the wall walk
        for (const b of BASTIONS) {
          const dm = b * D2R, ux = Math.sin(dm), uz = Math.cos(dm), tx = uz, tz = -ux;
          const at = (r, w) => [r * ux + w * tx, CZ + r * uz + w * tz];
          const pts = [at(BAS.r0, -BAS.hw), at(BAS.r1, -BAS.hw), at(BAS.r1, BAS.hw), at(BAS.r0, BAS.hw)];
          prism(pts, -0.6, BAS.par, Object.assign({}, BOPT, { noTop: true, H: 12 }));
          const inn = [at(BAS.r0 + 0.6, -BAS.hw + 0.6), at(BAS.r1 - 0.6, -BAS.hw + 0.6), at(BAS.r1 - 0.6, BAS.hw - 0.6), at(BAS.r0 + 0.6, BAS.hw - 0.6)];
          hpoly(inn, BAS.top, BLK_TOP);
          for (let i = 0; i < 4; i++) {
            const a = pts[i], bq = pts[(i + 1) % 4], ia = inn[i], ib = inn[(i + 1) % 4];
            quad([a[0], BAS.par, a[1]], [bq[0], BAS.par, bq[1]], [ib[0], BAS.par, ib[1]], [ia[0], BAS.par, ia[1]], BLK_TOP, BLK_TOP, BLK_TOP, BLK_TOP, [0, 1, 0]);
            const mx = (ia[0] + ib[0]) / 2 - (pts[0][0] + pts[2][0]) / 2, mz = (ia[1] + ib[1]) / 2 - (pts[0][1] + pts[2][1]) / 2, l = Math.hypot(mx, mz);
            vface(ia, ib, BAS.top, BAS.par, [-mx / l, 0, -mz / l], { c: BLK, m: 0.9 });
          }
          for (const w of [-2.5, 0, 2.5]) {
            prism([at(BAS.r1 - 0.6, w - 0.55), at(BAS.r1, w - 0.55), at(BAS.r1, w + 0.55), at(BAS.r1 - 0.6, w + 0.55)], BAS.par, BAS.mer, { c: BLK, lo: 0.9, yb: BAS.par, H: 1 });
          }
          for (const r of [BAS.r0 + 1.4, BAS.r1 - 1.4]) for (const sgn of [-1, 1]) prism([at(r - 0.55, sgn * BAS.hw - (sgn > 0 ? 0.6 : 0)), at(r + 0.55, sgn * BAS.hw - (sgn > 0 ? 0.6 : 0)), at(r + 0.55, sgn * BAS.hw + (sgn > 0 ? 0 : 0.6)), at(r - 0.55, sgn * BAS.hw + (sgn > 0 ? 0 : 0.6))], BAS.par, BAS.mer, { c: BLK, lo: 0.9, yb: BAS.par, H: 1 });
          // slits on the face, a door from the walk
          const f = at(BAS.r1, 0);
          for (const y of [3.5, 8]) decal(f[0], y, f[1], ux, uz, 0.32, 1.7, DARK);
          const d = at(BAS.r0, 0);
          archDecal(d[0], WALK, d[1], -ux, -uz, 1.2, 2.2, 0.45, DARK);
          addSolid((pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2, dm, BAS.hw, (BAS.r1 - BAS.r0) / 2, -1, BAS.mer, { nav: true });
          ctx.addSurface((x, z) => { const dx = x - (pts[0][0] + pts[2][0]) / 2, dz = z - (pts[0][1] + pts[2][1]) / 2, lw = dx * tx + dz * tz, lr = dx * ux + dz * uz; return Math.abs(lw) < BAS.hw && Math.abs(lr) < (BAS.r1 - BAS.r0) / 2 && Math.hypot(x, z - CZ) > R1 ? BAS.top : null; });
        }
        // the gate towers' platforms are standing places (archers), and solid from outside
        ctx.addSurface((x, z) => (Math.abs(x) > towerX0 && Math.abs(x) < towerX1 && z > towerZ0 && z < towerZ1 ? TP : null));
        // torches along the wall walk, on the parapet's inner face
        for (const deg of [-84, -70, -57, -43, -31, -19, -7, 7, 19, 31, 43, 57, 70, 84]) {
          const p = P2(PAR_I - 0.18, deg), n = N2(deg);
          TORCH.push([p[0], PAR_T + 0.55, p[1]]);
          const q = P2(PAR_I - 0.1, deg);
          box(q[0] - 0.07, q[0] + 0.07, PAR_T - 0.3, PAR_T + 0.3, q[1] - 0.07, q[1] + 0.07, { c: TIMBER });
          void n;
        }
        // two torches inside the gate, on the wall's inner face either side of the passage
        for (const s of [-1, 1]) {
          const x = s * 3.6, z = -58 + Math.sqrt(RI1 * RI1 - x * x) + CZ + 58;
          TORCH.push([x, 4.2, z - 0.3]);
          box(x - 0.07, x + 0.07, 3.5, 4.1, z - 0.35, z - 0.05, { c: TIMBER });
        }
      }

      mark('walls27');
      // =================================================================================================================
      // WALLS 2-7 (white retaining walls with a parapet and merlons at their outer edge; their gatehouses)
      // =================================================================================================================
      const KEEL = MT.keel;
      const keelHW = (z) => (z < KEEL.z0 - 1.8 || z > KEEL.prow ? 0 : KEEL.half * sm((KEEL.prow - z) / KEEL.sharp));
      const inKeel = (x, z, m) => z > KEEL.z0 - 1.8 - (m || 0) && z < KEEL.prow + (m || 0) && Math.abs(x) < keelHW(Math.min(z, KEEL.prow)) + (m || 0);
      // a circle's wall end, in degrees
      const spanOf = (n) => (n === 7 ? 180 : CIRC[n - 1].span + 4);
      const GHW = 1.7, PYL = 1.5;          // inner gates' opening half-width (MT: 1.7) and their pylons' width
      const gateLat = (n) => (n === 1 ? GH : GHW + PYL);
      const GATES = [];                    // the inner gatehouses: { n, deg, R, F, Fb }
      for (let n = 2; n <= 7; n++) {
        const c = CIRC[n - 1], R = c.R, RI = c.inner, F = c.floor, Fb = CIRC[n - 2].floor, span = spanOf(n), pi = R - c.parapet;
        const ptop = F + 0.9, mtop = F + 1.5;
        const g = c.gate.deg, gd = Math.asin(gateLat(n) / R) / D2R;
        // the keel swallows walls 3-6 where it runs through them
        const kd = n >= 3 && n <= 6 ? Math.asin(Math.min(0.99, (keelHW(CZ + R) + 0.05) / R)) / D2R : 0;
        const OPT = { c: WHITE, ch: 2.4, amp: 0.03, seed: 20 + n, lo: 0.74, yb: Fb, H: 6.5 };
        const bounds = [];
        const step = n === 7 ? 9 : 6;
        const N = Math.ceil(2 * span / step);
        for (let k = 0; k <= N; k++) bounds.push(-span + 2 * span * k / N);
        for (const b of [g - gd, g + gd, -kd, kd]) if (b > -span && b < span) bounds.push(b);
        bounds.sort((a, b) => a - b);
        for (let k = 0; k < bounds.length - 1; k++) {
          const a = bounds[k], b = bounds[k + 1];
          if (b - a < 0.05) continue;
          const mid = (a + b) / 2;
          if (kd && Math.abs(mid) < kd) continue;
          const inGate = Math.abs(mid - g) < gd;
          vface(P2(R, a), P2(R, b), Fb - 0.4, inGate ? F : ptop, N2(mid), OPT);
          if (inGate) { hpoly(sector(pi, R, a, b), F, PAVE); continue; }
          vface(P2(pi, a), P2(pi, b), F, ptop, N2(mid, -1), { c: WHITE, m: 0.93, lo: 0.85, yb: F, H: 0.9 });
          hpoly(sector(pi, R, a, b), ptop, mul(WHITE, 1.04));
        }
        // the merlons (round the front of the city; the citadel all round)
        const mspan = n === 7 ? 180 : Math.min(span, 74);
        merlons(pi, R, -mspan, mspan, ptop, mtop, 2.8, 1.0, WHITE, (d) => Math.abs(d - g) < gd + 0.4 / R / D2R || (kd && Math.abs(d) < kd + 1.5));
        GATES.push({ n, deg: g, R, F, Fb, RI });
      }
      // the inner gatehouses: two pylons and an arched lintel over the opening, merlons on top; the seventh gate has a
      // keystone with a crowned head (research 2: EoA); a torch on each pylon's face
      for (const Gt of GATES) {
        const { n, deg, R, F, Fb, RI } = Gt, u = [Math.sin(deg * D2R), Math.cos(deg * D2R)], tv = [u[1], -u[0]];
        const at = (r, w) => [r * u[0] + w * tv[0], CZ + r * u[1] + w * tv[1]];
        const r0 = RI, r1 = R + 0.3, top = F + 5.4, mtop = F + 6.0, ys = F + 3.4, yc = F + CIRC[n - 1].gate.arch;
        const OPT = { c: WHITE, ch: 2.4, amp: 0.03, seed: 40 + n, lo: 0.74, yb: Fb, H: 7 };
        for (const s of [-1, 1]) {
          const w0 = s * GHW, w1 = s * (GHW + PYL);
          prism([at(r0, w0), at(r1, w0), at(r1, w1), at(r0, w1)], Fb - 0.3, top, Object.assign({}, OPT, { top: mul(WHITE, 1.05) }));
          addSolid(...at((r0 + r1) / 2, (w0 + w1) / 2), deg * D2R, PYL / 2, (r1 - r0) / 2, Fb, mtop);
          const f = at(r1, (w0 + w1) / 2);
          TORCH.push([f[0] + u[0] * 0.25, F + 2.6, f[1] + u[1] * 0.25]);
          const q = at(r1 + 0.08, (w0 + w1) / 2);
          box(q[0] - 0.07, q[0] + 0.07, F + 1.9, F + 2.5, q[1] - 0.07, q[1] + 0.07, { c: TIMBER });
          // merlons on the pylons
          prism([at(r1 - 0.6, w1 - s * 0.05), at(r1, w1 - s * 0.05), at(r1, w1 - s * 0.95), at(r1 - 0.6, w1 - s * 0.95)], top, mtop, { c: WHITE, lo: 0.9, yb: top, H: 1 });
        }
        // the lintel: front (out) and back faces with the arch cut from below, the soffit, the top
        const K = 5, ar = [];
        for (let i = 0; i <= K; i++) { const a = Math.PI * i / K; ar.push([GHW * Math.cos(a), ys + (yc - ys) * Math.sin(a)]); }
        for (let i = 0; i < K; i++) {
          const [w0, y0] = ar[i], [w1, y1] = ar[i + 1];
          const fa = at(r1, w0), fb = at(r1, w1), ba = at(r0, w0), bb = at(r0, w1);
          const cf = mul(WHITE, 0.98), cs = mul(WHITE, 0.55);
          quad([fa[0], y0, fa[1]], [fb[0], y1, fb[1]], [fb[0], top, fb[1]], [fa[0], top, fa[1]], cf, cf, mul(WHITE, 1.02), mul(WHITE, 1.02), [u[0], 0, u[1]]);
          quad([ba[0], y0, ba[1]], [bb[0], y1, bb[1]], [bb[0], top, bb[1]], [ba[0], top, ba[1]], mul(WHITE, 0.9), mul(WHITE, 0.9), WHITE, WHITE, [-u[0], 0, -u[1]]);
          const wm = (w0 + w1) / 2, ym = (y0 + y1) / 2 - ys, l = Math.hypot(wm, ym) || 1;
          const nn = [(-wm * tv[0]) / l, -ym / l, (-wm * tv[1]) / l];
          quad([fa[0], y0, fa[1]], [fb[0], y1, fb[1]], [bb[0], y1, bb[1]], [ba[0], y0, ba[1]], cs, cs, cs, cs, nn);
        }
        hpoly([at(r0, -GHW), at(r1, -GHW), at(r1, GHW), at(r0, GHW)], top, mul(WHITE, 1.05));
        for (const w of [-0.9, 0.9]) prism([at(r1 - 0.6, w - 0.45), at(r1, w - 0.45), at(r1, w + 0.45), at(r1 - 0.6, w + 0.45)], top, mtop, { c: WHITE, lo: 0.9, yb: top, H: 1 });
        // the jambs' faces inside the opening (they're the pylons' sides: drawn by the prisms), a dark threshold shade
        if (n === 7) {
          // the seventh gate's keystone, with a crowned head (a pale block and a little crown)
          const k = at(r1 + 0.08, 0);
          box(k[0] - 0.32, k[0] + 0.32, yc - 0.15, yc + 0.6, k[1] - 0.12, k[1] + 0.12, { c: mul(TOWERW, 1.0) });
          for (const w of [-0.2, 0, 0.2]) box(k[0] + w - 0.05, k[0] + w + 0.05, yc + 0.6, yc + 0.82, k[1] - 0.05, k[1] + 0.05, { c: mul(TOWERW, 1.0) });
        }
      }

      mark('gates27');
      // =================================================================================================================
      // THE CIRCLES' FLOORS (terraces 2-6; the citadel's below), and THE ROAD (raised streets along the walls)
      // =================================================================================================================
      for (let n = 2; n <= 6; n++) {
        const c = CIRC[n - 1], r0 = CIRC[n].R, r1 = c.R - c.parapet, span = spanOf(n), N = Math.ceil(2 * span / 6);
        for (let k = 0; k < N; k++) {
          const a = -span + 2 * span * k / N, b = -span + 2 * span * (k + 1) / N;
          hpoly(sector(r0, r1, a, b), c.floor, mul(PAVE, 0.97 + 0.06 * hash(k, n, 2, 9)));
        }
      }
      // the road: in each circle a street hugging the next wall from gate to gate, rising from floor to floor, with a
      // low parapet on its open side and vaults under it (dark arches); it runs on through the keel in tunnels
      const RD = MT.road;
      const ROADS = [];
      for (let n = 1; n <= 6; n++) {
        const c = CIRC[n - 1], nx = CIRC[n], a = c.gate.deg, b = nx.gate.deg, rr = nx.R + RD.off;
        ROADS.push({ n, a, b, rr, y0: c.floor, y1: nx.floor, rIn: nx.R, rOut: rr + RD.half });
      }
      const rampY = (A2, u) => A2.y0 + (A2.y1 - A2.y0) * sm((u - RD.flat0) / (RD.flat1 - RD.flat0));
      for (const A2 of ROADS) {
        const dir = Math.sign(A2.b - A2.a), ext = (RD.half + 0.25) / A2.rr / D2R;
        const d0 = A2.a, d1 = A2.b + dir * ext, len = Math.abs(d1 - d0) * D2R * A2.rr, N = Math.max(4, Math.ceil(len / 2.2));
        const rP = A2.rOut + 0.35, yb = A2.y0;
        const ROPT = { c: WHITE, lo: 0.72, yb, H: 6 };
        let lastArch = -99;
        for (let k = 0; k < N; k++) {
          const da = d0 + (d1 - d0) * k / N, db = d0 + (d1 - d0) * (k + 1) / N, mid = (da + db) / 2;
          const ua = clamp01((da - A2.a) / (A2.b - A2.a)), ub = clamp01((db - A2.a) / (A2.b - A2.a));
          const ya = rampY(A2, ua), yb2 = rampY(A2, ub);
          const pa = 0.7 * sm((ya - yb - 0.4) / 0.8), pb = 0.7 * sm((yb2 - yb - 0.4) / 0.8);
          const nO = N2(mid);
          // the street's top
          if (ya - yb > 0.01 || yb2 - yb > 0.01) {
            const cT = mul(ROADC, 0.96 + 0.06 * hash(k, A2.n, 5, 1));
            quad([...P2(A2.rIn, da).slice(0, 1), ya, P2(A2.rIn, da)[1]], [P2(A2.rIn, db)[0], yb2, P2(A2.rIn, db)[1]], [P2(A2.rOut, db)[0], yb2, P2(A2.rOut, db)[1]], [P2(A2.rOut, da)[0], ya, P2(A2.rOut, da)[1]], cT, cT, cT, cT, [0, 1, 0]);
            // the outer face (to the parapet's top) and the parapet
            vslope(P2(rP, da), P2(rP, db), yb - 0.05, ya + pa, yb2 + pb, nO, ROPT);
            if (pa + pb > 0.02) {
              vslope(P2(A2.rOut, da), P2(A2.rOut, db), Math.min(ya, yb2), ya + pa, yb2 + pb, N2(mid, -1), { c: WHITE, m: 0.92 });
              const cp = mul(WHITE, 1.03);
              quad([P2(A2.rOut, da)[0], ya + pa, P2(A2.rOut, da)[1]], [P2(A2.rOut, db)[0], yb2 + pb, P2(A2.rOut, db)[1]], [P2(rP, db)[0], yb2 + pb, P2(rP, db)[1]], [P2(rP, da)[0], ya + pa, P2(rP, da)[1]], cp, cp, cp, cp, [0, 1, 0]);
            } else hpoly([P2(A2.rOut, da), P2(A2.rOut, db), P2(rP, db), P2(rP, da)], Math.max(ya, yb2), mul(WHITE, 1.02));
            // vaults under the street: a dark arch every ~6 m where it's high enough
            const hy = Math.min(ya, yb2) - yb, arcPos = (da + db) / 2 * D2R * A2.rr;
            const pm = P2(rP, mid);
            if (hy > 3.0 && Math.abs(arcPos - lastArch) > 6 && !inKeel(pm[0], pm[1], 1.2)) {
              lastArch = arcPos;
              archDecal(pm[0], yb, pm[1], nO[0], nO[2], 1.5, Math.min(hy - 0.9, 3.2), 0.6, DARK);
            }
          }
        }
        // the end face where the street meets the next gate
        const yE = rampY(A2, 1);
        vface(P2(A2.rIn, d1), P2(rP, d1), yb - 0.05, yE, N2(d1 + dir * 90), ROPT);
      }

      mark('floors+roads');
      // =================================================================================================================
      // THE KEEL ROCK (research 2: "sharp as a ship-keel facing east"): a blade of rock from wall 6 east to its prow,
      // level with the citadel, with a battlement; the road passes through it in tunnels in circles 2-5
      // =================================================================================================================
      const TUNNELS = [];
      {
        const KZ0 = KEEL.z0 - 1.8, top = KEEL.top, bot = 5;
        // the tunnels: where each circle's street crosses x = 0, its z range and the ceiling over it
        for (let i = 1; i <= 4; i++) {
          const A2 = ROADS[i], rIn = A2.rr - RD.half - 0.1, rOut = A2.rOut + 0.45;
          const zA = CZ + Math.sqrt(Math.max(0, rIn * rIn - 20.25)), zB = CZ + rOut;
          let ymax = -1;
          for (let x = -5; x <= 5; x += 0.5) { const z = CZ + Math.sqrt(A2.rr * A2.rr - x * x), y = MT.roadY(x, z); if (y !== null) ymax = Math.max(ymax, y); }
          TUNNELS.push({ n: A2.n, z0: zA, z1: zB, y: ymax, ceil: ymax + 4.0 });
        }
        TUNNELS.sort((a, b) => a.z0 - b.z0);
        // slices along z: solid rock, or rock over a tunnel
        const cuts = [KZ0];
        for (const Tn of TUNNELS) cuts.push(Tn.z0, Math.min(Tn.z1, KEEL.prow));
        cuts.push(KEEL.prow);
        const zs = [...new Set(cuts.map((z) => Math.round(z * 100) / 100))].sort((a, b) => a - b);
        const KOPT = (y0, m) => ({ c: KEELC, m: m || 1, ch: 2.4, amp: 0.08, seed: 77, lo: 0.75, yb: y0, H: 14 });
        for (let i = 0; i < zs.length - 1; i++) {
          const za = zs[i], zb = zs[i + 1], tun = TUNNELS.find((Tn) => za >= Tn.z0 - 0.01 && zb <= Tn.z1 + 0.01);
          const y0 = tun ? tun.ceil : bot;
          // subdivide the sharp part so the prow's sides curve to their point
          const sub = zb > KEEL.prow - KEEL.sharp ? Math.max(1, Math.ceil((zb - za) / 1.2)) : 1;
          for (let j = 0; j < sub; j++) {
            const z0 = za + (zb - za) * j / sub, z1 = za + (zb - za) * (j + 1) / sub, h0 = keelHW(z0), h1 = keelHW(z1);
            // sides
            vface([h0, z0], [h1, z1], y0, top, [1, 0, 0], KOPT(y0, 1.06));
            vface([-h0, z0], [-h1, z1], y0, top, [-1, 0, 0], KOPT(y0, 0.84));
            // the top
            if (h0 + h1 > 0.01) hpoly(h1 > 0.01 ? [[-h0, z0], [h0, z0], [h1, z1], [-h1, z1]] : [[-h0, z0], [h0, z0], [0, z1]], top, mul(WHITE, 0.98));
            // a tunnel's ceiling
            if (tun && h0 + h1 > 0.01) hpoly(h1 > 0.01 ? [[-h0, z0], [h0, z0], [h1, z1], [-h1, z1]] : [[-h0, z0], [h0, z0], [0, z1]], y0, mul(DARK, 1.4), true);
          }
          // the faces into the tunnels (and the west end)
          const nextT = TUNNELS.find((Tn) => Math.abs(Tn.z0 - zb) < 0.02), prevT = TUNNELS.find((Tn) => Math.abs(Tn.z1 - za) < 0.02);
          const hb = keelHW(zb), ha = keelHW(za);
          if (!tun && nextT) vface([-hb, zb], [hb, zb], y0, nextT.ceil, [0, 0, 1], { c: KEEL_D, m: 0.55, lo: 0.6, yb: y0, H: 8 });
          if (!tun && prevT) vface([-ha, za], [ha, za], y0, prevT.ceil, [0, 0, -1], { c: KEEL_D, m: 0.55, lo: 0.6, yb: y0, H: 8 });
          if (i === 0) vface([-ha, za], [ha, za], y0, top, [0, 0, -1], KOPT(y0));
        }
        // the tunnel mouths' frames: pale arches on the keel's sides
        for (const Tn of TUNNELS) {
          const zm = (Tn.z0 + Math.min(Tn.z1, KEEL.prow)) / 2, hw = keelHW(zm);
          if (hw < 1) continue;
          for (const s of [-1, 1]) {
            const x = s * (keelHW(Tn.z0) + 0.04);
            quad([x, Tn.ceil, Tn.z0 - 0.4], [x, Tn.ceil, Math.min(Tn.z1, KEEL.prow) + 0.4], [x, Tn.ceil + 0.6, Math.min(Tn.z1, KEEL.prow) + 0.4], [x, Tn.ceil + 0.6, Tn.z0 - 0.4], mul(WHITE, 0.95), mul(WHITE, 0.95), WHITE, WHITE, [s, 0, 0]);
          }
        }
        // the battlement round the keel's top: a parapet along both sides and round the prow, merlons on it
        const PZ = [];
        for (let z = KZ0 + 0.6; z < KEEL.prow - 0.6; z += 1.5) PZ.push(z);
        PZ.push(KEEL.prow - 0.6);
        for (let i = 0; i < PZ.length - 1; i++) {
          const z0 = PZ[i], z1 = PZ[i + 1], h0 = keelHW(z0), h1 = keelHW(z1);
          for (const s of [-1, 1]) {
            const o0 = s * h0, o1 = s * h1, i0 = s * Math.max(0, h0 - 0.5), i1 = s * Math.max(0, h1 - 0.5);
            prism(s > 0 ? [[i0, z0], [o0, z0], [o1, z1], [i1, z1]] : [[o0, z0], [i0, z0], [i1, z1], [o1, z1]], top, top + 0.9, { c: WHITE, lo: 0.9, yb: top, H: 1, top: mul(WHITE, 1.05) });
            if (i % 2 === 0 && h0 > 0.8) prism(s > 0 ? [[i0, z0], [o0, z0], [o1, z0 + 0.9], [i1, z0 + 0.9]] : [[o0, z0], [i0, z0], [i1, z0 + 0.9], [o1, z0 + 0.9]], top + 0.9, top + 1.4, { c: WHITE, lo: 0.9, yb: top, H: 1 });
          }
        }
        // the west end: rock over wall 6, joining the citadel's road
      }

      mark('keel');
      // =================================================================================================================
      // THE STAIR up to the first wall's walk (south of the gate, against the wall's inner face; ours) and the arch over
      // the north street where the cock stands (MT.cock)
      // =================================================================================================================
      const STAIR = { r0: 52.2, r1: RI1, d0: -8, d1: -24, top: WALK };
      const stairY = (deg) => STAIR.top * clamp01((deg - STAIR.d0) / (STAIR.d1 - STAIR.d0));
      {
        const NS = 24, cS = WSH, cT = mul(PAVE, 0.98);
        for (let i = 0; i < NS; i++) {
          const da = STAIR.d0 + (STAIR.d1 - STAIR.d0) * i / NS, db = STAIR.d0 + (STAIR.d1 - STAIR.d0) * (i + 1) / NS;
          const y = STAIR.top * (i + 1) / NS, yPrev = STAIR.top * i / NS;
          hpoly(sector(STAIR.r0, STAIR.r1, Math.min(da, db), Math.max(da, db)), y, cT);
          // the riser (facing the foot of the stair, north-east) and the open side (facing the city's centre)
          const pa = P2(STAIR.r0, da), pb = P2(STAIR.r1, da);
          vface(pa, pb, yPrev, y, N2(da + 90), { c: cS, m: 0.86 });
          vface(P2(STAIR.r0, da), P2(STAIR.r0, db), -0.05, y, N2((da + db) / 2, -1), { c: cS, lo: 0.75, yb: 0, H: 10 });
        }
        // the landing at the top, level with the walk
        hpoly(sector(STAIR.r0, STAIR.r1, STAIR.d1 - 1.6, STAIR.d1), STAIR.top, cT);
        vface(P2(STAIR.r0, STAIR.d1 - 1.6), P2(STAIR.r0, STAIR.d1), -0.05, STAIR.top, N2(STAIR.d1 - 0.8, -1), { c: cS, lo: 0.75, yb: 0, H: 10 });
        vface(P2(STAIR.r0, STAIR.d1 - 1.6), P2(STAIR.r1, STAIR.d1 - 1.6), -0.05, STAIR.top, N2(STAIR.d1 - 1.6 - 90), { c: cS, lo: 0.75, yb: 0, H: 10 });
        ctx.addSurface((x, z) => {
          const r = Math.hypot(x, z - CZ);
          if (r < STAIR.r0 || r > STAIR.r1) return null;
          const d = Math.atan2(x, z - CZ) / D2R;
          if (d > STAIR.d0 || d < STAIR.d1 - 1.6) return null;
          return stairY(d);
        });
      }
      const COCK = MT.cock;
      const ARCH = { deg: Math.atan2(COCK[0], COCK[2] - CZ) / D2R, r0: CIRC[1].R, r1: 51.7, half: 0.65, top: COCK[1] };
      {
        const d = ARCH.deg, hd = ARCH.half / 50 / D2R, ys = 2.7, yc = 3.3;
        // two piers and the arched span between them
        const pierIn = [ARCH.r0, ARCH.r0 + 0.7], pierOut = [51.0, ARCH.r1];
        for (const [a, b] of [pierIn, pierOut]) {
          prism(sector(a, b, d - hd, d + hd), -0.1, ARCH.top, { c: WHITE, lo: 0.72, yb: 0, H: 4, top: mul(WHITE, 1.04) });
          addSectorSolid(a, b, d - hd, d + hd, -0.1, ARCH.top);
        }
        const K = 4, w0 = pierIn[1], w1 = pierOut[0], wm = (w0 + w1) / 2, wh = (w1 - w0) / 2;
        const pts = [];
        for (let i = 0; i <= K; i++) { const a = Math.PI * i / K; pts.push([wm + wh * Math.cos(a), ys + (yc - ys) * Math.sin(a)]); }
        for (const s of [-1, 1]) {
          const dd = d + s * hd, n = N2(dd + s * 90);
          for (let i = 0; i < K; i++) {
            const [r0, y0] = pts[i], [r1, y1] = pts[i + 1];
            const a0 = P2(r0, dd), a1 = P2(r1, dd);
            quad([a0[0], y0, a0[1]], [a1[0], y1, a1[1]], [a1[0], ARCH.top, a1[1]], [a0[0], ARCH.top, a0[1]], WHITE, WHITE, WHITE, WHITE, n);
          }
        }
        for (let i = 0; i < K; i++) {
          const [r0, y0] = pts[i], [r1, y1] = pts[i + 1], cs = mul(WHITE, 0.6);
          quad([P2(r0, d - hd)[0], y0, P2(r0, d - hd)[1]], [P2(r1, d - hd)[0], y1, P2(r1, d - hd)[1]], [P2(r1, d + hd)[0], y1, P2(r1, d + hd)[1]], [P2(r0, d + hd)[0], y0, P2(r0, d + hd)[1]], cs, cs, cs, cs, [0, -1, 0]);
        }
        hpoly(sector(pierIn[1], pierOut[0], d - hd, d + hd), ARCH.top, mul(WHITE, 1.04));
        SOLIDS.push({ cx: P2(wm, d)[0], cz: P2(wm, d)[1], rx: Math.cos(d * D2R), rz: -Math.sin(d * D2R), fx: Math.sin(d * D2R), fz: Math.cos(d * D2R), hw: 0.7, hd: wh, y0: 2.7, top: ARCH.top, nav: false, cam: true });
      }

      mark('stair+arch');
      // =================================================================================================================
      // HOUSES: white and grey stone, slate and some red-brown roofs, packed on every tier (first circle: one row against
      // the black wall; above: the whole tier between the next wall and the walk behind the parapet). The seven roofs
      // the fire-pots hit are built where MT.roofs says (a gable to the street, its top at y 4).
      // =================================================================================================================
      const HOUSES = [];
      // a house from its back (rb: against a wall) to its front (rf: on the street; it faces out if rf > rb, in if not)
      function house(n, rb, rf, d0, d1, F, eave, kind, roofC, wallC, opts) {
        opts = opts || {};
        const sg = rf > rb ? 1 : -1, dm = (d0 + d1) / 2, rm = (rb + rf) / 2, nF = N2(dm, sg), widthM = rm * (d1 - d0) * D2R;
        const HO = { c: wallC, lo: 0.72, yb: F, H: Math.min(eave - F, 5) };
        // walls: front, the two sides, and the back only when it isn't against a wall
        vface(P2(rf, d0), P2(rf, d1), F - 0.2, eave, nF, HO);
        vface(P2(rb, d0), P2(rf, d0), F - 0.2, eave, N2(d0 - 90), Object.assign({}, HO, { m: 0.9 }));
        vface(P2(rb, d1), P2(rf, d1), F - 0.2, eave, N2(d1 + 90), Object.assign({}, HO, { m: 0.9 }));
        if (opts.back) vface(P2(rb, d0), P2(rb, d1), F - 0.2, eave, N2(dm, -sg), Object.assign({}, HO, { m: 0.85 }));
        const rlo = Math.min(rb, rf), rhi = Math.max(rb, rf);
        let top = eave;
        if (kind === 'flat') {
          hpoly(sector(rlo, rhi, d0, d1), eave, roofC);
          // a lip along the front
          const rl = rf + sg * 0.06;
          vface(P2(rl, d0), P2(rl, d1), eave - 0.25, eave + 0.18, nF, { c: wallC, m: 1.05 });
          hpoly(sector(Math.min(rl, rf - sg * 0.2), Math.max(rl, rf - sg * 0.2), d0, d1), eave + 0.18, mul(wallC, 1.08));
          top = eave + 0.18;
        } else if (kind === 'gable') {
          // the ridge along the street (the long slope faces the street)
          const rh = Math.min(1.6, (rhi - rlo) * 0.42), ro = rf + sg * 0.25, rmid = rm;
          const cr = roofC, crd = mul(roofC, 0.82);
          quad([P2(ro, d0)[0], eave - 0.15, P2(ro, d0)[1]], [P2(ro, d1)[0], eave - 0.15, P2(ro, d1)[1]], [P2(rmid, d1)[0], eave + rh, P2(rmid, d1)[1]], [P2(rmid, d0)[0], eave + rh, P2(rmid, d0)[1]], cr, cr, mul(cr, 1.08), mul(cr, 1.08), [nF[0] * 0.7, 0.7, nF[2] * 0.7]);
          quad([P2(rb, d0)[0], eave, P2(rb, d0)[1]], [P2(rb, d1)[0], eave, P2(rb, d1)[1]], [P2(rmid, d1)[0], eave + rh, P2(rmid, d1)[1]], [P2(rmid, d0)[0], eave + rh, P2(rmid, d0)[1]], crd, crd, crd, crd, [-nF[0] * 0.7, 0.7, -nF[2] * 0.7]);
          for (const [dd, sgn] of [[d0, -1], [d1, 1]]) {
            tri([P2(rb, dd)[0], eave, P2(rb, dd)[1]], [P2(rf, dd)[0], eave, P2(rf, dd)[1]], [P2(rmid, dd)[0], eave + rh, P2(rmid, dd)[1]], mul(wallC, 0.9), mul(wallC, 0.9), mul(wallC, 0.95), N2(dd + sgn * 90));
          }
          top = eave + rh;
        } else {
          // a gable to the street: the ridge runs back from the front (the fire-pots' roofs)
          const rh = opts.rh || Math.min(1.5, widthM * 0.3), o = 0.2, dl = d0 - o / rm / D2R, dr = d1 + o / rm / D2R, rfo = rf + sg * 0.2;
          const cr = roofC;
          for (const [dd, sgn] of [[dl, -1], [dr, 1]]) {
            const nn = N2(dd + sgn * 90), cc = mul(cr, sgn > 0 ? 0.9 : 1);
            quad([P2(rb, dd)[0], eave - 0.12, P2(rb, dd)[1]], [P2(rfo, dd)[0], eave - 0.12, P2(rfo, dd)[1]], [P2(rfo, dm)[0], eave + rh, P2(rfo, dm)[1]], [P2(rb, dm)[0], eave + rh, P2(rb, dm)[1]], cc, cc, mul(cr, 1.08), mul(cr, 1.08), [nn[0] * 0.7, 0.7, nn[2] * 0.7]);
          }
          tri([P2(rf, d0)[0], eave, P2(rf, d0)[1]], [P2(rf, d1)[0], eave, P2(rf, d1)[1]], [P2(rf, dm)[0], eave + rh, P2(rf, dm)[1]], wallC, wallC, mul(wallC, 1.04), nF);
          top = eave + rh;
        }
        // a door and windows on the front
        if (!opts.plain) {
          const f = P2(rf, dm + (opts.doorOff || 0) / rm / D2R);
          decal(f[0], F, f[1], nF[0], nF[2], 0.95, Math.min(2.1, eave - F - 0.6), DOORC);
          if (eave - F > 3.6) {
            const nw = widthM > 4.2 ? 2 : 1;
            for (let i = 0; i < nw; i++) {
              const off = nw === 1 ? (opts.doorOff > 0 ? -1.1 : 1.1) : (i ? 1.2 : -1.2);
              const w = P2(rf, dm + off / rm / D2R);
              decal(w[0], eave - 1.5, w[1], nF[0], nF[2], 0.6, 0.85, WINC);
            }
          }
        }
        addSectorSolid(rlo - 0.05, rhi + 0.1, d0, d1, F - 0.2, top);
        HOUSES.push({ n, r0: rlo, r1: rhi, d0, d1, F, eave, top });
        return top;
      }
      const pickRoof = (k) => (k < 0.66 ? SLATES[Math.floor(rnd() * SLATES.length)] : REDS[Math.floor(rnd() * REDS.length)]);
      const pickWall = () => HOUSEW[Math.floor(rnd() * HOUSEW.length)];
      // the fire-pots' roofs: their gable's top at MT.roofs (y 4) on the street's side of each house
      const FIRE_HOUSES = [];
      for (const name of Object.keys(MT.roofs)) {
        const Rf = MT.roofs[name], rIn = Math.hypot(Rf.x, Rf.z - CZ), w = 4.2, hd = w / 2 / 52.5 / D2R;
        const d0 = Rf.deg - hd, d1 = Rf.deg + hd;
        // a gable to the street whose ridge's front end is the fire-pot's mark
        const eave = 3.0, rh = Rf.y - eave;
        house(1, RI1, rIn, d0, d1, 0, eave, 'front', REDS[FIRE_HOUSES.length % REDS.length], pickWall(), { rh, doorOff: 0.9 });
        FIRE_HOUSES.push({ name, d0, d1, r0: rIn, r1: RI1, eave, rh, deg: Rf.deg, x: Rf.x, z: Rf.z });
      }
      // first circle: a row against the black wall, north and south of the gate square
      const taken1 = FIRE_HOUSES.map((h) => [h.d0 - 0.25, h.d1 + 0.25]);
      taken1.push([ARCH.deg - 1.0, ARCH.deg + 1.0], [STAIR.d1 - 3, STAIR.d0 + 2], [-44.6, -39.4], [-11, 9.6]);
      const free1 = (a, b) => !taken1.some(([p, q]) => a < q && b > p);
      for (const [from, to] of [[9.6, C1.span - 3], [-(C1.span - 3), -11]]) {
        let d = from;
        while (d < to) {
          const w = rr(3.4, 5.2), dw = w / 52.5 / D2R;
          if (d + dw > to) break;
          if (free1(d, d + dw)) {
            const front = d > -45 && d < -20 ? 52.15 : d > 15 && d < 31 ? 51.4 : rr(51.0, 51.3), eave = rr(3.0, 4.6), k = rnd();
            house(1, RI1, front, d, d + dw - 0.12, 0, eave, k < 0.35 ? 'flat' : k < 0.8 ? 'gable' : 'front', k < 0.35 ? FLATR : pickRoof(rnd()), pickWall(), { doorOff: rr(-0.8, 0.8) });
            taken1.push([d, d + dw]);
            d += dw + rr(0.0, 0.25);
          } else d += 0.5;
        }
      }
      // circles 2-6: houses fill the tier outside the street's run, between the next wall and the walk
      for (let n = 2; n <= 6; n++) {
        const c = CIRC[n - 1], A2 = ROADS[n - 1], rIn = CIRC[n].R, rOut = c.inner - 0.15, span = c.span - 1.5, rm = (rIn + rOut) / 2;
        const m = (RD.half + 1.4) / A2.rr / D2R;
        const lo = Math.min(A2.a, A2.b) - m, hi = Math.max(A2.a, A2.b) + m;
        const gm = (GHW + PYL + 0.6) / c.R / D2R;
        const blocked = (a, b) => (a < hi && b > lo) || (a < c.gate.deg + gm && b > c.gate.deg - gm);
        for (const [from, to] of [[hi, span], [-span, lo]]) {
          let d = from;
          while (d < to) {
            const w = rr(3.2, 5.4), dw = w / rm / D2R;
            if (d + dw > to) break;
            const p0 = P2(rOut, d), p1 = P2(rOut, d + dw), p2 = P2(rIn, d), p3 = P2(rIn, d + dw);
            if (blocked(d, d + dw) || [p0, p1, p2, p3].some((p) => inKeel(p[0], p[1], 0.6))) { d += 0.6; continue; }
            const k = rnd(), tall = rnd() < 0.12;
            const front = rOut - rr(0, 0.5), eave = c.floor + (tall ? rr(6.8, 8.4) : rr(3.0, 5.8));
            house(n, rIn, front, d, d + dw - 0.1, c.floor, eave, tall || k < 0.32 ? 'flat' : k < 0.82 ? 'gable' : 'front', tall || k < 0.32 ? FLATR : pickRoof(rnd()), pickWall(), { doorOff: rr(-0.9, 0.9) });
            d += dw + rr(0.0, 0.35);
          }
        }
      }

      mark('houses');
      // =================================================================================================================
      // THE CITADEL: its floor, the Court of the Fountain (lawn, pool, fountain, the White Tree), the halls, the White
      // Tower rising from its hall, and the Steward's banner
      // =================================================================================================================
      const C7 = CIRC[6], F7 = C7.floor, CRT = MT.court;
      {
        // the floor: a disc to the parapet with the court cut out (triangulated), then the court's own pieces
        const ring = [];
        for (let i = 0; i < 32; i++) { const p = P2(C7.R - C7.parapet, i * 360 / 32); ring.push(new THREE.Vector2(p[0], p[1])); }
        const hole = [new THREE.Vector2(CRT.x0, CRT.z0), new THREE.Vector2(CRT.x0, CRT.z1), new THREE.Vector2(CRT.x1, CRT.z1), new THREE.Vector2(CRT.x1, CRT.z0)];
        const contour = THREE.ShapeUtils.isClockWise(ring) ? ring : ring.slice().reverse();
        const holes = [THREE.ShapeUtils.isClockWise(hole) ? hole.slice().reverse() : hole];
        const tris = THREE.ShapeUtils.triangulateShape(contour, holes), all = contour.concat(holes[0]);
        for (const [a, b, c] of tris) tri([all[a].x, F7, all[a].y], [all[b].x, F7, all[b].y], [all[c].x, F7, all[c].y], PAVE, PAVE, PAVE, [0, 1, 0]);
        // the court: a paved walk down its middle (the road's end to the tower's door) with the pool on it, a lawn
        // round the White Tree, lawns either side
        const W = 2.0, TZ0 = -51.3, TZ1 = -47.7;
        const rect = (x0, x1, z0, z1, c) => hpoly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], F7, c);
        rect(CRT.x0, -W, CRT.z0, CRT.z1, LAWN); rect(W, CRT.x1, CRT.z0, CRT.z1, LAWN);
        rect(-W, W, CRT.z0, TZ0, mul(PAVE, 1.02)); rect(-W, W, TZ1, CRT.z1, mul(PAVE, 1.02));
        rect(-1.7, 1.7, TZ0, TZ1, mul(LAWN, 1.08)); rect(-W, -1.7, TZ0, TZ1, mul(PAVE, 1.02)); rect(1.7, W, TZ0, TZ1, mul(PAVE, 1.02));
        // a white kerb round the lawns (thin blocks a hand high)
        for (const s of [-1, 1]) box(s > 0 ? W : -W - 0.15, s > 0 ? W + 0.15 : -W, F7, F7 + 0.14, CRT.z0 + 0.2, CRT.z1 - 0.2, { c: WHITE });
        // the pool and fountain (MT.fountain): an eight-sided rim, the water, a column and a basin, the jet
        const Fo = MT.fountain, oct = (r, y0, y1, c, o) => { const pts = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; pts.push([Fo.x + r * Math.sin(a), Fo.z + r * Math.cos(a)]); } prism(pts, y0, y1, Object.assign({ c }, o || {})); return pts; };
        const outer = [], inner = [];
        for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; outer.push([Fo.x + Fo.r * Math.sin(a), Fo.z + Fo.r * Math.cos(a)]); inner.push([Fo.x + (Fo.r - 0.28) * Math.sin(a), Fo.z + (Fo.r - 0.28) * Math.cos(a)]); }
        for (let i = 0; i < 8; i++) {
          const a = outer[i], b = outer[(i + 1) % 8], c = inner[i], d = inner[(i + 1) % 8], nn = [Math.sin((i + 1) * Math.PI / 4), 0, Math.cos((i + 1) * Math.PI / 4)];
          vface(a, b, F7 - 0.05, F7 + 0.45, nn, { c: WHITE, lo: 0.85, yb: F7, H: 0.5 });
          vface(c, d, F7 + 0.2, F7 + 0.45, [-nn[0], 0, -nn[2]], { c: WHITE, m: 0.85 });
          quad([a[0], F7 + 0.45, a[1]], [b[0], F7 + 0.45, b[1]], [d[0], F7 + 0.45, d[1]], [c[0], F7 + 0.45, c[1]], mul(WHITE, 1.05), mul(WHITE, 1.05), mul(WHITE, 1.05), mul(WHITE, 1.05), [0, 1, 0]);
        }
        hpoly(inner, F7 + 0.3, WATERC);
        box(Fo.x - 0.16, Fo.x + 0.16, F7 + 0.3, F7 + 1.1, Fo.z - 0.16, Fo.z + 0.16, { c: WHITE });
        oct(0.5, F7 + 1.1, F7 + 1.25, WHITE, { top: WATERC });
        box(Fo.x - 0.06, Fo.x + 0.06, F7 + 1.25, F7 + 1.75, Fo.z - 0.06, Fo.z + 0.06, { c: A(0xdfeef0), top: A(0xf2f8f8) });

        // the White Tree (MT.whiteTree): dead and bare, white; a trunk and spreading boughs (the leaves come later)
        const Tr = MT.whiteTree, tx = Tr.x, tz = Tr.z;
        const limb = (a, b, ra, rb, sides, c) => {
          // a tapered prism from a to b
          const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
          const ax = [dx / L, dy / L, dz / L];
          let ux = [0, 1, 0];
          if (Math.abs(ax[1]) > 0.9) ux = [1, 0, 0];
          let p = [ax[1] * ux[2] - ax[2] * ux[1], ax[2] * ux[0] - ax[0] * ux[2], ax[0] * ux[1] - ax[1] * ux[0]];
          const pl = Math.hypot(...p); p = p.map((q) => q / pl);
          const q = [ax[1] * p[2] - ax[2] * p[1], ax[2] * p[0] - ax[0] * p[2], ax[0] * p[1] - ax[1] * p[0]];
          const ring2 = (o, r, k) => { const an = k * 2 * Math.PI / sides + 0.4; return [o[0] + (p[0] * Math.cos(an) + q[0] * Math.sin(an)) * r, o[1] + (p[1] * Math.cos(an) + q[1] * Math.sin(an)) * r, o[2] + (p[2] * Math.cos(an) + q[2] * Math.sin(an)) * r]; };
          for (let k = 0; k < sides; k++) {
            const a0 = ring2(a, ra, k), a1 = ring2(a, ra, k + 1), b0 = ring2(b, rb, k), b1 = ring2(b, rb, k + 1);
            const an = (k + 0.5) * 2 * Math.PI / sides + 0.4, nn = [p[0] * Math.cos(an) + q[0] * Math.sin(an), p[1] * Math.cos(an) + q[1] * Math.sin(an), p[2] * Math.cos(an) + q[2] * Math.sin(an)];
            const sh = 0.86 + 0.14 * Math.max(0, nn[1] + 0.3);
            quad(a0, a1, b1, b0, mul(c, sh * 0.9), mul(c, sh * 0.9), mul(c, sh), mul(c, sh), nn);
          }
          // the cap
          for (let k = 1; k < sides - 1; k++) tri(ring2(b, rb, 0), ring2(b, rb, k), ring2(b, rb, k + 1), c, c, c, ax);
        };
        const y0 = F7, TOPY = y0 + 2.3;
        limb([tx, y0 - 0.1, tz], [tx + 0.05, TOPY, tz - 0.03], 0.55, 0.36, 6, mul(BARK, 0.92));
        // root flares
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; limb([tx + Math.sin(a) * 0.35, y0 + 0.4, tz + Math.cos(a) * 0.35], [tx + Math.sin(a) * 0.85, y0 - 0.05, tz + Math.cos(a) * 0.85], 0.2, 0.08, 4, mul(BARK, 0.85)); }
        const tipPts = [];
        for (let i = 0; i < 5; i++) {
          const yaw = i * 2 * Math.PI / 5 + 0.3, el = 0.62 + 0.12 * Math.sin(i * 2.3), L = 1.9 + 0.3 * Math.cos(i * 1.7);
          const a = [tx, TOPY - 0.1, tz], b = [tx + Math.sin(yaw) * Math.cos(el) * L, TOPY + Math.sin(el) * L, tz + Math.cos(yaw) * Math.cos(el) * L];
          limb(a, b, 0.22, 0.12, 4, BARK);
          tipPts.push(b);
          for (const sgn of [-1, 1]) {
            const y2 = yaw + sgn * 0.5, e2 = el + 0.15 + 0.1 * sgn, L2 = 1.15 + 0.2 * Math.sin(i + sgn);
            const c2 = [b[0] + Math.sin(y2) * Math.cos(e2) * L2, b[1] + Math.sin(e2) * L2, b[2] + Math.cos(y2) * Math.cos(e2) * L2];
            limb(b, c2, 0.11, 0.05, 4, BARK);
            // the leaves and blossom along this twig, sorted later by when they open
            for (let j = 0; j < 6; j++) {
              const u = 0.3 + 0.7 * j / 5, jt = hash(i, sgn, j, 5);
              const lp = [b[0] + (c2[0] - b[0]) * u + (hash(i, j, sgn, 1) - 0.5) * 0.5, b[1] + (c2[1] - b[1]) * u + (hash(j, i, sgn, 2) - 0.3) * 0.35, b[2] + (c2[2] - b[2]) * u + (hash(sgn, j, i, 3) - 0.5) * 0.5];
              const bloss = j % 3 === 2;
              LEAVES.push({ x: lp[0], y: lp[1], z: lp[2], s: bloss ? 0.2 : 0.24, t0: T.whiteTreeLeafs[0] + (T.whiteTreeLeafs[1] - T.whiteTreeLeafs[0] - 1.6) * (bloss ? 0.45 + 0.55 * jt : 0.75 * (u * 0.6 + 0.4 * jt)), col: bloss ? (jt > 0.5 ? 0xf6f4ee : 0xf3ece8) : (jt > 0.5 ? 0x7ea85a : 0x6a9a48), rx: jt * 3, ry: hash(j, sgn, i, 8) * 3, rz: hash(sgn, i, j, 4) * 3 });
            }
          }
        }
        LEAVES.sort((a, b) => a.t0 - b.t0);

        // the halls of the citadel: either side of the court and behind the tower (ours: the source names only the
        // tower, the court and the hall)
        const hall = (x0, x1, z0, z1, eave, roofC, ridgeZ) => {
          box(x0, x1, F7 - 0.2, eave, z0, z1, { c: WHITE, lo: 0.75, yb: F7, H: 5, noTop: true });
          const rh = 1.6, cr = roofC;
          if (ridgeZ) {
            const xm = (x0 + x1) / 2;
            quad([x0 - 0.25, eave - 0.1, z0], [x0 - 0.25, eave - 0.1, z1], [xm, eave + rh, z1], [xm, eave + rh, z0], cr, cr, mul(cr, 1.08), mul(cr, 1.08), [-0.7, 0.7, 0]);
            quad([x1 + 0.25, eave - 0.1, z0], [x1 + 0.25, eave - 0.1, z1], [xm, eave + rh, z1], [xm, eave + rh, z0], mul(cr, 0.85), mul(cr, 0.85), mul(cr, 0.92), mul(cr, 0.92), [0.7, 0.7, 0]);
            for (const z of [z0, z1]) tri([x0, eave, z], [x1, eave, z], [xm, eave + rh, z], WHITE, WHITE, WHITE, [0, 0, z === z0 ? -1 : 1]);
          }
          // tall windows on the long sides
          for (let z = z0 + 1.2; z < z1 - 0.8; z += 2.2) for (const [x, nx] of [[x0, -1], [x1, 1]]) archDecal(x, F7 + 1.4, z, nx, 0, 0.6, 2.2, 0.3, WINC);
          addSolid((x0 + x1) / 2, (z0 + z1) / 2, 0, (x1 - x0) / 2 + 0.1, (z1 - z0) / 2 + 0.1, F7 - 0.2, eave + rh);
        };
        hall(7.6, 11.5, -57.5, -50.2, F7 + 5.0, SLATES[0], true);
        hall(-11.5, -7.6, -57.5, -50.2, F7 + 5.0, SLATES[0], true);
        hall(6.9, 10.8, -67.2, -60.2, F7 + 6.0, REDS[0], true);
        hall(-10.8, -6.9, -67.2, -60.2, F7 + 6.0, REDS[0], true);
        // the tower's hall: a block at its foot facing the court, with pilasters and a great door (the doors of the
        // hall before the court: research 2)
        const TW = MT.tower, HZ0 = TW.z - 3.2, HZ1 = CRT.z0 - 0.25, HX = 6.2, HT = F7 + 8;
        box(-HX, HX, F7 - 0.2, HT, HZ0, HZ1, { c: WHITE, lo: 0.78, yb: F7, H: 7, ch: 1.4, amp: 0.02, seed: 70 });
        box(-HX - 0.25, HX + 0.25, HT, HT + 0.6, HZ0 - 0.25, HZ1 + 0.25, { c: mul(WHITE, 1.05) });
        for (const x of [-4.4, -2.0, 2.0, 4.4]) box(x - 0.28, x + 0.28, F7, HT, HZ1, HZ1 + 0.35, { c: mul(WHITE, 1.04), lo: 0.85, yb: F7, H: 6 });
        archDecal(0, F7, HZ1 + 0.02, 0, 1, 2.6, 4.6, 0.8, mul(DARK, 1.2));
        // steps up to the door (a hand high each)
        box(-1.8, 1.8, F7, F7 + 0.15, HZ1, HZ1 + 0.7, { c: WHITE });
        for (const x of [-3.2, 3.2]) archDecal(x, F7 + 3.6, HZ1 + 0.02, 0, 1, 0.8, 2.6, 0.4, WINC);
        addSolid(0, (HZ0 + HZ1) / 2, 0, HX + 0.1, (HZ1 - HZ0) / 2 + 0.1, F7 - 0.2, HT + 0.6);
        // a torch either side of the door
        for (const x of [-1.3, 1.3]) { TORCH.push([x * 1.55, F7 + 3.0, HZ1 + 0.45]); box(x * 1.55 - 0.07, x * 1.55 + 0.07, F7 + 2.3, F7 + 2.9, HZ1 + 0.05, HZ1 + 0.4, { c: TIMBER }); }

        // the White Tower: eight-sided, slender, white and glistening (its own slightly bright material), tapering, with
        // slit windows, a corbelled crown with merlons, and the pinnacle (MT.tower: top 76, spire 80)
        BUF = TOWER;
        const oc = (r, a) => [TW.x + r * Math.sin(a), TW.z + r * Math.cos(a)];
        const SH0 = F7 - 0.3, SH1 = 72.2, CR0 = 73.0, CRT2 = 74.8, MT2 = TW.top, SP = TW.spire;
        const rAt = (y) => TW.r - 0.7 * clamp01((y - F7) / (SH1 - F7));
        const sides = 8, ang = (i) => (i + 0.5) * 2 * Math.PI / sides;
        const levels = [];
        for (let y = SH0; y < SH1 - 0.1; y += 3) levels.push(y);
        levels.push(SH1);
        for (let i = 0; i < sides; i++) {
          const a0 = ang(i), a1 = ang(i + 1), am = (a0 + a1) / 2, nn = [Math.sin(am), 0, Math.cos(am)];
          const lit = 0.93 + 0.07 * Math.max(0, Math.cos(am - 2.4));
          for (let l = 0; l < levels.length - 1; l++) {
            const ya = levels[l], yb = levels[l + 1], cm = (l & 1 ? 0.975 : 1.0) * lit;
            const p0 = oc(rAt(ya), a0), p1 = oc(rAt(ya), a1), p2 = oc(rAt(yb), a1), p3 = oc(rAt(yb), a0);
            const ga = 0.82 + 0.18 * sm((ya - F7) / 10), gb = 0.82 + 0.18 * sm((yb - F7) / 10);
            quad([p0[0], ya, p0[1]], [p1[0], ya, p1[1]], [p2[0], yb, p2[1]], [p3[0], yb, p3[1]], mul(TOWERW, cm * ga), mul(TOWERW, cm * ga), mul(TOWERW, cm * gb), mul(TOWERW, cm * gb), nn);
          }
          // slit windows up the faces that look over the city
          for (const y of [48, 56, 64]) { const r = rAt(y) * Math.cos(Math.PI / sides) + 0.04, p = [TW.x + r * Math.sin(am), TW.z + r * Math.cos(am)]; decal(p[0], y, p[1], nn[0], nn[2], 0.4, 2.4, WINC, 0.02); }
          // the corbels out to the crown, the crown's outer face, its inner face and top, the merlons
          const c0 = oc(rAt(SH1), a0), c1 = oc(rAt(SH1), a1), o0 = oc(TW.r, a0), o1 = oc(TW.r, a1), i0 = oc(TW.r - 0.6, a0), i1 = oc(TW.r - 0.6, a1);
          quad([c0[0], SH1, c0[1]], [c1[0], SH1, c1[1]], [o1[0], CR0, o1[1]], [o0[0], CR0, o0[1]], mul(TOWERW, 0.78), mul(TOWERW, 0.78), mul(TOWERW, 0.9), mul(TOWERW, 0.9), [nn[0] * 0.6, -0.8, nn[2] * 0.6]);
          quad([o0[0], CR0, o0[1]], [o1[0], CR0, o1[1]], [o1[0], CRT2, o1[1]], [o0[0], CRT2, o0[1]], mul(TOWERW, lit), mul(TOWERW, lit), mul(TOWERW, lit * 1.02), mul(TOWERW, lit * 1.02), nn);
          quad([o0[0], CRT2, o0[1]], [o1[0], CRT2, o1[1]], [i1[0], CRT2, i1[1]], [i0[0], CRT2, i0[1]], TOWERW, TOWERW, TOWERW, TOWERW, [0, 1, 0]);
          quad([i0[0], CRT2, i0[1]], [i1[0], CRT2, i1[1]], [i1[0], CR0 + 0.4, i1[1]], [i0[0], CR0 + 0.4, i0[1]], mul(TOWERW, 0.85), mul(TOWERW, 0.85), mul(TOWERW, 0.85), mul(TOWERW, 0.85), [-nn[0], 0, -nn[2]]);
          const m0 = oc(TW.r, am - 0.14), m1 = oc(TW.r, am + 0.14), m2 = oc(TW.r - 0.6, am + 0.14), m3 = oc(TW.r - 0.6, am - 0.14);
          prism([m0, m1, m2, m3], CRT2, MT2, { c: TOWERW, lo: 0.92, yb: CRT2, H: 1 });
        }
        // the crown's floor, and the pinnacle rising from it to the spire
        const fl = []; for (let i = 0; i < sides; i++) fl.push(oc(TW.r - 0.6, ang(i)));
        hpoly(fl, CR0 + 0.4, mul(TOWERW, 0.95));
        const PB = 3.0;
        for (let i = 0; i < sides; i++) {
          const a0 = ang(i), a1 = ang(i + 1), am = (a0 + a1) / 2, p0 = oc(PB, a0), p1 = oc(PB, a1);
          const lit = 0.9 + 0.1 * Math.max(0, Math.cos(am - 2.4));
          quad([p0[0], CR0 + 0.4, p0[1]], [p1[0], CR0 + 0.4, p1[1]], [p1[0], MT2 + 0.4, p1[1]], [p0[0], MT2 + 0.4, p0[1]], mul(TOWERW, lit * 0.95), mul(TOWERW, lit * 0.95), mul(TOWERW, lit), mul(TOWERW, lit), [Math.sin(am), 0, Math.cos(am)]);
          tri([p0[0], MT2 + 0.4, p0[1]], [p1[0], MT2 + 0.4, p1[1]], [TW.x, SP, TW.z], mul(TOWERW, lit), mul(TOWERW, lit), mul(TOWERW, 1.06), [Math.sin(am) * 0.9, 0.45, Math.cos(am) * 0.9]);
        }
        BUF = WORLD;
        // the banner pole on the pinnacle
        box(TW.x - 0.07, TW.x + 0.07, SP - 0.3, MT.tower.bannerY + 1.7, TW.z - 0.07, TW.z + 0.07, { c: A(0xcfcac0) });
        box(TW.x - 0.14, TW.x + 0.14, MT.tower.bannerY + 1.7, MT.tower.bannerY + 1.95, TW.z - 0.14, TW.z + 0.14, { c: A(0xd9d5cc) });
      }

      mark('citadel');
      // ---------- torches' brackets are in; the flag poles on the towers ----------
      const FLAGS = [];   // { x, yTop, z, kind 'steward' | 'gondor' }
      FLAGS.push({ x: MT.tower.x, yTop: MT.tower.bannerY + 1.6, z: MT.tower.z, kind: 'steward' });
      const pole = (x, z, y0, y1) => { box(x - 0.07, x + 0.07, y0, y1, z - 0.07, z + 0.07, { c: A(0x6a6a70) }); box(x - 0.13, x + 0.13, y1, y1 + 0.2, z - 0.13, z + 0.13, { c: A(0xc9c3b4) }); };
      for (const s of [-1, 1]) { const x = s * G.towerX, z = G.towerZ - 1.6; pole(x, z, 14.6, 19.6); FLAGS.push({ x, yTop: 19.4, z, kind: 'gondor' }); }
      for (const b of BASTIONS) { const p = P2(BAS.r1 - 1.6, b); pole(p[0], p[1], BAS.top, BAS.top + 4.2); FLAGS.push({ x: p[0], yTop: BAS.top + 4.0, z: p[1], kind: 'gondor' }); }
      for (const d of [-24, 24]) { const p = P2(C7.R - 0.4, d); pole(p[0], p[1], F7 + 0.9, F7 + 5.4); FLAGS.push({ x: p[0], yTop: F7 + 5.2, z: p[1], kind: 'gondor' }); }
      { const z = KEEL.prow - 1.6; pole(0, z, KEEL.top + 0.9, KEEL.top + 5.4); FLAGS.push({ x: 0, yTop: KEEL.top + 5.2, z, kind: 'gondor' }); }

      mark('flags+poles');
      // ---------- the static world: one mesh of vertex-coloured stone, and the tower's (a touch of glisten) ----------
      const mkMesh = (Bf, material) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(Bf.P, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(Bf.C, 3));
        g.computeVertexNormals();
        g.computeBoundingSphere();
        return new THREE.Mesh(g, material);
      };
      const stoneMat = ctx.mat(0xffffff, { vertexColors: true });
      const towerMat = ctx.mat(0xffffff, { vertexColors: true, emissive: 0x262420, roughness: 0.6 });
      const worldMesh = mkMesh(WORLD, stoneMat), towerMesh = mkMesh(TOWER, towerMat);
      ctx.world.add(worldMesh); ctx.world.add(towerMesh);

      // =================================================================================================================
      // MOVING PARTS (one instanced mesh of lit blocks: the Great Gate's doors, the cock, the charred patches on the
      // burnt roofs, the White Tree's leaves and blossom; one of flames; one of smoke and dust puffs; one of flags)
      // =================================================================================================================
      // ---- the doors: two leaves of three planks by three tiers, an iron band on each piece's face ----
      {
        const H0 = [0, 3.0, 6.0, 8.5], PW = GH / 3, TH = 0.5, ZC = G.doorZ - TH / 2;
        // rest poses for the broken pieces (by side): lying in the passage along its walls and just inside, clear of the
        // road's middle (|x| < 1.6), of Gandalf (0, -7.5) and of his waiting place (-5.2, -6.2)
        const rest = {
          // [c, r]: [x (times s), y, z, rotX, rotY (times s), rotZ (times s)]
          '2,0': [2.1, 0.25, -3.3, -Math.PI / 2, 0.04, 0.05],
          '1,0': [2.2, 0.72, -3.55, -Math.PI / 2, 0.26, 0.12],
          '2,1': [3.05, 0.25, -5.0, -Math.PI / 2, Math.PI / 2 - 0.12, 0.03],
          '1,1': [3.5, 1.42, -4.62, 0.29, 0.06, 0.03],
          '2,2': [2.85, 1.05, -4.72, 0.42, 0.45, -0.08],
          '1,2': [2.9, 0.72, -5.12, -Math.PI / 2, Math.PI / 2 + 0.3, 0.1],
        };
        for (const s of [-1, 1]) {
          for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) {
            const w = PW - 0.04, h = H0[r + 1] - H0[r] - 0.03, lx = (c + 0.5) * PW, ly = (H0[r] + H0[r + 1]) / 2;
            const piece = { s, c, r, w, h, lx, ly, hang: c === 0, delay: 0.05 * (c + r) + 0.04 * (s > 0 ? 1 : 0), dur: 0.95 + 0.12 * r + 0.08 * c, rest: null, col: lin(r === 1 && c === 1 ? 0x463628 : 0x4a382a), band: lin(0x56585c) };
            if (!piece.hang) {
              const R = rest[c + ',' + r];
              const eR = new THREE.Euler(R[3], R[4] * s, R[5] * s, 'YXZ');
              piece.rest = { p: new THREE.Vector3(R[0] * s, R[1], R[2]), q: new THREE.Quaternion().setFromEuler(eR) };
            }
            DOOR.push(piece);
          }
        }
        DOOR.zc = ZC; DOOR.th = TH;
      }
      // ---- the cock: body, tail, head, comb, beak, wattle, legs and wings (ours, in the blocky style) ----
      cockParts = [
        // [name, local x, y, z, sx, sy, sz, colour]
        ['body', 0, 0.26, 0, 0.24, 0.22, 0.34, 0x9a4a24],
        ['breast', 0, 0.22, 0.12, 0.2, 0.16, 0.12, 0x3b2a22],
        ['tail', 0, 0.42, -0.2, 0.1, 0.3, 0.16, 0x203a30],
        ['wingL', 0.13, 0.27, -0.02, 0.04, 0.16, 0.24, 0x7a3a1e],
        ['wingR', -0.13, 0.27, -0.02, 0.04, 0.16, 0.24, 0x7a3a1e],
        ['head', 0, 0.5, 0.17, 0.12, 0.13, 0.13, 0xc9872c],
        ['comb', 0, 0.6, 0.18, 0.04, 0.08, 0.12, 0xc4302a],
        ['beak', 0, 0.5, 0.26, 0.05, 0.04, 0.07, 0xd9a92c],
        ['wattle', 0, 0.43, 0.22, 0.04, 0.06, 0.04, 0xc4302a],
        ['legL', 0.06, 0.08, 0, 0.035, 0.16, 0.035, 0xd9a92c],
        ['legR', -0.06, 0.08, 0, 0.035, 0.16, 0.035, 0xd9a92c],
      ].map((a) => ({ name: a[0], x: a[1], y: a[2], z: a[3], sx: a[4], sy: a[5], sz: a[6], col: lin(a[7]) }));
      cockBlob = ctx.blob(0.22);
      // ---- the charred patches: a dark block on the burnt roof's slope ----
      for (const H of FIRE_HOUSES) {
        const dm = H.deg, rm = (H.r0 + H.r1) / 2;
        for (const sgn of [-1, 1]) {
          const ang = dm + sgn * 0.9 / rm / D2R, p = P2(rm - 0.2, ang);
          charSlots.push({ name: H.name, x: p[0], y: H.eave + H.rh * (1 - 0.9 / 2.3) + 0.05, z: p[1], yaw: dm * D2R, tilt: -sgn * Math.atan2(H.rh, 2.3), w: 1.6 + 0.4 * hash(sgn, dm, 1, 2), d: 2.0, alight: T.roofsAlight[H.name], k: sgn > 0 ? 1 : 0.7 });
        }
      }
      // ---- the roof fires: flames along each burnt roof, smoke from it ----
      for (const H of FIRE_HOUSES) {
        const pts = [], rm = (H.r0 + H.r1) / 2;
        for (let i = 0; i < 4; i++) {
          const r = H.r0 + 0.35 + i * 0.85, sgn = i % 2 ? 1 : -1, ang = H.deg + sgn * 0.6 / rm / D2R;
          const p = P2(r, ang);
          pts.push([p[0], H.eave + H.rh - 0.55 * 0.6, p[1], 0.75 + 0.35 * hash(i, H.deg, 4, 4)]);
        }
        const tp = P2(rm, H.deg);
        ROOF_FIRE.push({ name: H.name, alight: T.roofsAlight[H.name], pts, top: [tp[0], H.eave + H.rh + 2.4, tp[1]] });
      }
      BOX_N = DOOR.length * 2 + cockParts.length + charSlots.length + LEAVES.length;
      SLOT_DOOR = 0; SLOT_COCK = DOOR.length * 2; SLOT_CHAR = SLOT_COCK + cockParts.length; SLOT_LEAF = SLOT_CHAR + charSlots.length;
      {
        const g = new THREE.BoxGeometry(1, 1, 1);
        boxes = new THREE.InstancedMesh(g, ctx.mat(0xffffff, { roughness: 0.85 }), BOX_N);
        boxes.frustumCulled = false;
        boxes.userData.dynamic = true;
        for (let i = 0; i < DOOR.length; i++) { boxes.setColorAt(SLOT_DOOR + 2 * i, DOOR[i].col); boxes.setColorAt(SLOT_DOOR + 2 * i + 1, DOOR[i].band); }
        for (let i = 0; i < cockParts.length; i++) boxes.setColorAt(SLOT_COCK + i, cockParts[i].col);
        for (let i = 0; i < charSlots.length; i++) boxes.setColorAt(SLOT_CHAR + i, COL.copy(lin(0x2a221d)));
        for (let i = 0; i < LEAVES.length; i++) boxes.setColorAt(SLOT_LEAF + i, COL.copy(lin(LEAVES[i].col)));
        boxes.instanceColor.needsUpdate = true;
        ctx.root.add(boxes);
      }
      // ---- flames: the torches and the roof fires (unlit, bright) ----
      {
        const n = TORCH.length + ROOF_FIRE.length * 4;
        flames = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
        flames.frustumCulled = false;
        for (let i = 0; i < TORCH.length; i++) flames.setColorAt(i, COL.copy(lin(0xffb84a)));
        for (let i = 0; i < ROOF_FIRE.length * 4; i++) flames.setColorAt(TORCH.length + i, COL.copy(lin(i % 2 ? 0xffc04a : C.fire)));
        flames.instanceColor.needsUpdate = true;
        ctx.root.add(flames);
        for (const f of TORCH) ctx.addLantern(new THREE.Vector3(f[0], f[1] + 0.15, f[2]));
      }
      // ---- puffs: smoke from the burning roofs, dust from the gate (each with its own fade) ----
      {
        const g = new THREE.IcosahedronGeometry(1, 0);
        puffFade = new THREE.InstancedBufferAttribute(new Float32Array(PUFF_MAX), 1);
        g.setAttribute('aFade', puffFade);
        puffGlow = new THREE.InstancedBufferAttribute(new Float32Array(PUFF_MAX), 1);
        g.setAttribute('aGlow', puffGlow);
        const m = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, depthWrite: false, flatShading: true, roughness: 1 });
        m.onBeforeCompile = (sh) => {
          sh.vertexShader = 'attribute float aFade;\nattribute float aGlow;\nvarying float vFade;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;\nvGlow = aGlow;');
          sh.fragmentShader = 'varying float vFade;\nvarying float vGlow;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.38, 0.09) * vGlow;');
        };
        m.userData.extraKey = 'cityPuff';
        m.customProgramCacheKey = () => 'cityPuff';
        puffs = new THREE.InstancedMesh(g, m, PUFF_MAX);
        puffs.frustumCulled = false;
        puffs.renderOrder = 2;
        for (let i = 0; i < PUFF_MAX; i++) puffs.setColorAt(i, COL.setRGB(0.3, 0.27, 0.25));
        ctx.root.add(puffs);
      }
      // ---- the flags: the Steward's plain white banner; Gondor's pennants black with a silver stripe (ours) ----
      {
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
        const g2 = cv.getContext('2d');
        g2.fillStyle = '#efece4'; g2.fillRect(0, 0, 128, 128);
        g2.fillStyle = '#1e1e24'; g2.fillRect(128, 0, 128, 128);
        // Gondor's pennants: plain black with a silver stripe, no device (the white tree flies only on the King's banner,
        // when it comes up the river; the city flies the Steward's plain white)
        g2.fillStyle = '#d4d8de'; g2.fillRect(128, 52, 128, 24);
        const tex = new THREE.CanvasTexture(cv);
        tex.encoding = THREE.sRGBEncoding;
        const fm = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, flatShading: true, roughness: 0.9 });
        flagU = { uT: { value: 0 }, uAmp: { value: 1 }, uBoost: { value: 0 } };
        fm.onBeforeCompile = (sh) => {
          sh.uniforms.uFT = flagU.uT; sh.uniforms.uFA = flagU.uAmp; sh.uniforms.uFB = flagU.uBoost;
          sh.vertexShader = 'uniform float uFT;\nuniform float uFA;\nuniform float uFB;\nattribute vec2 aFlag;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            'float fu = aFlag.x, fph = aFlag.y;',
            'float fw = sin(uFT * 3.1 - fu * 5.0 + fph) * 0.3 + sin(uFT * 5.3 - fu * 8.5 + fph * 1.7) * 0.08;',
            'transformed.z += fw * fu * uFA * (1.0 + 0.8 * uFB);',
            'transformed.y += (-0.18 * (1.0 - uFB) + 0.2 * uFB * sin(uFT * 2.0 + fph)) * fu * fu;',
            'transformed.x -= abs(fw) * 0.12 * fu;',
          ].join('\n'));
        };
        fm.userData.extraKey = 'cityFlag';
        fm.customProgramCacheKey = () => 'cityFlag';
        const pos = [], uv = [], fl = [];
        const addFlag = (x, yTop, z, w, h, h2, nu, nv, u0, u1, tail, ph) => {
          const at = (i, j) => {
            const fu = i / nu, hh = h + (h2 - h) * fu, fv = j / nv;
            let px = x + 0.1 + fu * w;
            if (tail && fu > 0.7) px -= (1 - Math.abs(fv - 0.5) * 2) * (fu - 0.7) / 0.3 * w * 0.18;
            const py = yTop - h / 2 + (fv - 0.5) * hh;
            return [px, py, z, u0 + (u1 - u0) * fu, 0.5 + (py - (yTop - h / 2)) / h, fu];
          };
          for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
            const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
            for (const p of [a, b, c, a, c, d]) { pos.push(p[0], p[1], p[2]); uv.push(p[3], p[4]); fl.push(p[5], ph); }
          }
        };
        for (const f of FLAGS) {
          if (f.kind === 'steward') addFlag(f.x, f.yTop, f.z, 4.6, 1.9, 1.5, 7, 2, 0.02, 0.48, false, 0.0);
          else addFlag(f.x, f.yTop, f.z, 2.6, 1.7, 1.2, 5, 2, 0.52, 0.98, true, f.x * 0.37 + f.z * 0.21);
        }
        const fg = new THREE.BufferGeometry();
        fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        fg.setAttribute('aFlag', new THREE.Float32BufferAttribute(fl, 2));
        fg.computeVertexNormals();
        const fmesh = new THREE.Mesh(fg, fm);
        fmesh.frustumCulled = false;
        ctx.root.add(fmesh);
      }

      // =================================================================================================================
      // SOLDIER'S EYE, THE CAMERA, AND WHAT THE CHOREOGRAPHERS NEED (ctx.city)
      // =================================================================================================================
      // the solids on a 4 m grid
      const GRID = new Map(), GS = 4, gk = (i, j) => i * 4096 + j;
      for (let si = 0; si < SOLIDS.length; si++) {
        const S = SOLIDS[si], ext = Math.hypot(S.hw, S.hd) + 0.3;
        for (let i = Math.floor((S.cx - ext) / GS); i <= Math.floor((S.cx + ext) / GS); i++) for (let j = Math.floor((S.cz - ext) / GS); j <= Math.floor((S.cz + ext) / GS); j++) {
          const k = gk(i, j);
          if (!GRID.has(k)) GRID.set(k, []);
          GRID.get(k).push(si);
        }
      }
      // the solid at (x, z) (its index), or -1; m: a margin round each
      const solidAt = (x, z, m, which) => {
        const L = GRID.get(gk(Math.floor(x / GS), Math.floor(z / GS)));
        if (!L) return -1;
        let best = -1, bt = -1e9;
        for (let i = 0; i < L.length; i++) {
          const S = SOLIDS[L[i]];
          if (which === 'nav' ? !S.nav : !S.cam) continue;
          const dx = x - S.cx, dz = z - S.cz, lx = dx * S.rx + dz * S.rz, lz = dx * S.fx + dz * S.fz;
          if (Math.abs(lx) < S.hw + m && Math.abs(lz) < S.hd + m && S.top > bt) { bt = S.top; best = L[i]; }
        }
        return best;
      };
      // the camera stays over houses, towers and halls
      ctx.addCamFloor((x, z) => { const i = solidAt(x, z, 0.4, 'cam'); return i < 0 ? null : SOLIDS[i].top + 0.8; });
      // the walking map for the base's Soldier's eye: MT's floors (the circles, the road and its tunnels, the walks, the
      // gate passages, the citadel, the keel's top), with the stair up to the wall walk, and NaN in every house, tower,
      // hall, pier and parapet of the keel
      const navApi = {
        ceil: Infinity,
        rails: null,
        near: (x, z) => { const r = Math.hypot(x, z - CZ); return r < R1 + 0.02 && Math.abs(Math.atan2(x, z - CZ)) < (C1.span + 3) * D2R; },
        floorAt(x, z, y) {
          navApi.ceil = Infinity;
          if (solidAt(x, z, 0.12, 'nav') >= 0) return NaN;
          const r = Math.hypot(x, z - CZ);
          // the stair (and its landing): only from the stair (a step away), else it's solid
          if (r > STAIR.r0 - 0.02 && r < STAIR.r1) {
            const d = Math.atan2(x, z - CZ) / D2R;
            if (d <= STAIR.d0 && d >= STAIR.d1 - 1.6) { const h = stairY(d); return Math.abs(h - y) < 1.0 ? h : NaN; }
          }
          // the keel's battlement
          if (y > 30 && inKeel(x, z, 0) && Math.abs(x) > keelHW(z) - 0.55) return NaN;
          const f = MT.floorAt(x, z, y);
          if (f === null || f !== f) return NaN;
          // in a tunnel the ceiling is low
          if (f < 30 && z > KEEL.z0 - 1.8 && z < KEEL.prow + 1 && Math.abs(x) < 5) for (const Tn of TUNNELS) if (z > Tn.z0 && z < Tn.z1 && f < Tn.ceil) navApi.ceil = Tn.ceil;
          return f;
        },
      };
      // where people stand: the first wall's walk (every 3 degrees from 9 to 84 each side, facing out: MT.wallWalk),
      // the gate towers' platforms, the bastions; Pippin's places
      const wallWalk = [];
      for (let d = 9; d <= 84; d += 3) for (const s of [-1, 1]) wallWalk.push(MT.wallWalk(s * d, {}));
      const towerSpots = [];
      for (const s of [-1, 1]) for (const [ox, oz] of [[-1.3, 1.5], [1.3, 1.5], [-1.3, -0.8], [1.3, -0.8]]) towerSpots.push({ x: s * G.towerX + ox, y: 14.6, z: G.towerZ + oz, face: 0 });
      const bastionSpots = BASTIONS.map((b) => { const p = P2(BAS.r1 - 1.4, b); return { x: p[0], y: BAS.top, z: p[1], face: b * D2R }; });
      const pip = (deg, r, y) => { const p = P2(r, deg); return { x: p[0], y, z: p[1], face: deg * D2R }; };
      const fireSpots = FIRE_HOUSES.map((H) => ({ name: H.name, x: H.x, y: H.eave + H.rh, z: H.z, deg: H.deg, alight: T.roofsAlight[H.name], out: T.roofsOut }));
      const city = {
        nav: navApi,
        // the Great Gate: 0 shut .. 1 burst open (MT.gateDoors); its state as a word
        gateOpen: (t) => MT.gateDoors(t),
        gateState: (t) => { const p = ((t % 600) + 600) % 600; return p >= T.reset || p < T.gateBurst[0] ? 'shut' : p < T.gateBurst[1] ? 'bursting' : 'broken'; },
        // where the broken pieces lie after the burst (keep figures out of these boxes from gateBurst[0] until reset):
        // the passage's sides and the corners just inside, |x| 1.6..4.8, z -1.4..-5.7
        gateDebris: [{ x0: -4.8, x1: -1.6, z0: -5.7, z1: -1.4 }, { x0: 1.6, x1: 4.8, z0: -5.7, z1: -1.4 }],
        wallWalk, towerSpots, bastionSpots,
        // the stair from the first circle to the wall walk (south of the gate)
        stair: { foot: (() => { const p = P2(53.1, STAIR.d0 + 0.5); return { x: p[0], y: 0, z: p[1] }; })(), top: (() => { const p = P2(53.1, STAIR.d1 - 0.8); return { x: p[0], y: WALK, z: p[1] }; })() },
        // the fires: each burnt roof (its top), when it catches, and how strongly it burns or smokes at t (0..1)
        fires: fireSpots,
        fireAt: (name, t) => fireLevel(T.roofsAlight[name], t),
        smokeAt: (name, t) => smokeLevel(T.roofsAlight[name], t),
        // Pippin's places: the citadel's east battlement (looking down at the gate), by the White Tree, on the keel's
        // battlement, and the first wall's walk north of the gate
        pippin: { citadel: pip(8, C7.R - 1.3, F7), tree: { x: 2.2, y: F7, z: -47.2, face: -2.2 }, keel: { x: 0.8, y: KEEL.top, z: -19, face: 0 }, wall: MT.wallWalk(12, {}) },
        court: { x0: CRT.x0, x1: CRT.x1, z0: CRT.z0, z1: CRT.z1, y: F7 },
        towerDoor: { x: 0, y: F7, z: CRT.z0 - 0.2 },
        whiteTreeLeaf: (t) => leafLevel(t),
        // is (x, z) inside a house, hall, tower or pier (with margin m)?
        solid: (x, z, m) => solidAt(x, z, m || 0, 'nav') >= 0,
        houses: HOUSES.length,
      };
      ctx.city = city;
      window.CITY = city;

      // ---------- taps ----------
      const tagCity = new THREE.Vector3(0, 30, -48), tagWall = new THREE.Vector3(...[P2(R1, 30)[0], 8, P2(R1, 30)[1]]), tagGate = new THREE.Vector3(0, 6, 0.6);
      ctx.tag('city', () => tagCity, { r: 30 });
      ctx.tag('firstWall', () => tagWall, { r: 6 });
      ctx.tag('gate', () => tagGate, { r: 5 });
      const tagKeel = new THREE.Vector3(0, 30, -21);
      ctx.tag('keel', () => tagKeel, { r: 5 });
      const tagTower = new THREE.Vector3(0, 58, MT.tower.z), tagBanner = new THREE.Vector3(2.4, MT.tower.bannerY + 0.8, MT.tower.z);
      ctx.tag('whiteTower', () => tagTower, { r: 6 });
      ctx.tag('stewardBanner', () => tagBanner, { r: 3, onTap: () => { flagTap = ctx.clock.elapsed; } });
      const tagCourt = new THREE.Vector3(-4.5, F7 + 0.5, -52), tagTree = new THREE.Vector3(MT.whiteTree.x, F7 + 3.4, MT.whiteTree.z);
      ctx.tag('court', () => tagCourt, { r: 5 });
      ctx.tag('whiteTree', () => tagTree, { r: 2.5, onTap: () => { treeTap = ctx.clock.elapsed; } });
      const tagCock = new THREE.Vector3(COCK[0], COCK[1] + 0.55, COCK[2]);
      ctx.tag('cock', () => tagCock, { scale: 0.35, onTap: () => { cockTap = ctx.clock.elapsed; } });
      // the circles, one each (research 2; their lines are in labels.js, circle1 .. circle7)
      const CL = [polar2(52, 40, 4), polar2(44, -62, 10), polar2(37, 62, 16), polar2(30, -64, 22), polar2(24, 66, 28), polar2(18.5, 60, 34), polar2(11, -40, 38)];
      function polar2(r, deg, y) { const p = P2(r, deg); return new THREE.Vector3(p[0], y, p[1]); }
      CL.forEach((p, i) => ctx.tag('circle' + (i + 1), () => p, { r: 4 }));

      // ---------- debug ----------
      if ((new URLSearchParams(location.search).get('debug') || '').includes('city')) {
        console.log('city: static tris', worldMesh.geometry.attributes.position.count / 3, 'tower', towerMesh.geometry.attributes.position.count / 3, 'houses', HOUSES.length, 'solids', SOLIDS.length, 'torches', TORCH.length, 'leaves', LEAVES.length, 'boxes', BOX_N, 'tunnels', JSON.stringify(TUNNELS));
      }
      window.__cityCounts = { sec: SEC.map((e, i) => [i ? SEC[i - 1][0] : 'start', e[1] - (i ? SEC[i - 1][1] : 0)]), tris: worldMesh.geometry.attributes.position.count / 3, tower: towerMesh.geometry.attributes.position.count / 3, houses: HOUSES.length, boxes: BOX_N, tunnels: TUNNELS };
    },

    update(t, dt, ctx) {
      const ct = ctx.cycle.t;
      const night = sm((0.75 - ctx.light.day) / 0.4);
      // ---- the doors ----
      poseDoors(ct);
      // ---- the cock ----
      poseCock(ct, t, ctx);
      // ---- the charred patches ----
      for (let i = 0; i < charSlots.length; i++) {
        const S = charSlots[i], a = S.alight;
        const k = ct >= a && ct < T.reset ? sm((ct - a - 1) / 14) * S.k : 0;
        if (k <= 0.001) { M4.makeScale(0, 0, 0); boxes.setMatrixAt(SLOT_CHAR + i, M4); continue; }
        E1.set(0, 0, 0); Q1.setFromAxisAngle(AXY, S.yaw);
        Q2.setFromAxisAngle(V3.set(0, 0, 1), S.tilt); Q1.multiply(Q2);
        V1.set(S.x, S.y, S.z); V2.set(S.w * k, 0.06, S.d * (0.5 + 0.5 * k));
        boxes.setMatrixAt(SLOT_CHAR + i, M4.compose(V1, Q1, V2));
      }
      // ---- the White Tree's leaves and blossom (a prefix of the slots: they open in order and go together) ----
      let nLeaf = 0;
      if (ct >= T.whiteTreeLeafs[0] && ct < T.reset) {
        const tap = ctx.clock.elapsed - treeTap, sway = (tap >= 0 && tap < 4 ? Math.sin(Math.PI * tap / 4) : 0);
        for (let i = 0; i < LEAVES.length; i++) {
          const L = LEAVES[i], u = (ct - L.t0) / 1.6;
          if (u <= 0) break;
          // they open in order; under the closing smoke they wither away together before the reset
          const s = L.s * easeOutBack(u) * (1 - sm((ct - (T.reset - 4)) / 4));
          const w = 0.03 * Math.sin(t * 1.7 + i * 0.9) + 0.05 * sway * Math.sin(t * 6 + i);
          E1.set(L.rx + w * 4, L.ry, L.rz);
          Q1.setFromEuler(E1);
          V1.set(L.x + w, L.y + w * 0.5, L.z + w * 0.6); V2.set(s, s * (L.s < 0.22 ? 0.9 : 0.55), s);
          boxes.setMatrixAt(SLOT_LEAF + i, M4.compose(V1, Q1, V2));
          nLeaf = i + 1;
        }
      }
      boxes.count = SLOT_LEAF + nLeaf;
      boxes.instanceMatrix.needsUpdate = true;

      // ---- flames: torches with the lamps, the roof fires with their burning ----
      {
        let any = false;
        const n0 = TORCH.length;
        for (let i = 0; i < n0; i++) {
          const f = TORCH[i], fl = 0.85 + 0.15 * Math.sin(t * 9.0 + i * 2.1) * Math.sin(t * 5.3 + i);
          const k = night;
          if (k > 0.01) any = true;
          V1.set(f[0] + 0.03 * Math.sin(t * 6 + i), f[1], f[2]); Q1.identity(); V2.set(0.15 * k, 0.34 * k * fl, 0.15 * k);
          flames.setMatrixAt(i, M4.compose(V1, Q1, V2));
        }
        for (let r = 0; r < ROOF_FIRE.length; r++) {
          const F = ROOF_FIRE[r], lev = fireLevel(F.alight, ct);
          for (let j = 0; j < 4; j++) {
            const p = F.pts[j], fl = 0.75 + 0.25 * Math.sin(t * (7 + j) + r * 3.1 + j * 1.3) * Math.sin(t * (4.1 + j * 0.7) + j);
            const k = lev * p[3];
            if (k > 0.01) any = true;
            Q1.setFromAxisAngle(AXY, t * 0.7 + j);
            V1.set(p[0] + 0.08 * Math.sin(t * 5 + j), p[1] + 0.95 * k * fl, p[2]); V2.set(0.6 * k, 1.6 * k * fl, 0.6 * k);
            flames.setMatrixAt(n0 + r * 4 + j, M4.compose(V1, Q1, V2));
          }
        }
        flames.visible = any;
        if (any) flames.instanceMatrix.needsUpdate = true;
      }
      // ---- puffs: the roofs' smoke, the gate's dust ----
      {
        let n = 0;
        const fa = puffFade.array, ga = puffGlow.array, wx = 0.9, wz = -0.25;
        for (let r = 0; r < ROOF_FIRE.length && n < PUFF_MAX; r++) {
          const F = ROOF_FIRE[r], s = smokeLevel(F.alight, ct);
          if (s <= 0.005) continue;
          const lev = fireLevel(F.alight, ct), NP = 5, life = 9;
          for (let j = 0; j < NP && n < PUFF_MAX; j++) {
            const ph = ((ct / life + j / NP + r * 0.137) % 1 + 1) % 1, tau = ph * life;
            V1.set(F.top[0] + wx * tau * 0.9 + 0.3 * Math.sin(j * 2.1 + r), F.top[1] + 1.5 * tau - 0.03 * tau * tau, F.top[2] + wz * tau * 0.9);
            const rad = (0.45 + 1.9 * sm(tau / 7)) * (0.6 + 0.4 * s);
            Q1.setFromAxisAngle(AXY, j * 1.3 + tau * 0.2);
            V2.set(rad, rad * 0.85, rad);
            puffs.setMatrixAt(n, M4.compose(V1, Q1, V2));
            COL.setRGB(0.09 + 0.12 * (1 - lev), 0.08 + 0.11 * (1 - lev), 0.075 + 0.1 * (1 - lev));
            puffs.setColorAt(n, COL);
            fa[n] = s * (0.75 - 0.35 * (1 - lev)) * sm(ph / 0.12) * (1 - sm((ph - 0.45) / 0.55));
            ga[n] = lev * 0.8 * (1 - sm((tau - 1) / 5.5)) * (0.85 + 0.15 * Math.sin(t * 9 + j + r));
            n++;
          }
        }
        // the dust: a little from the arch at each of the first two blows, a great burst at the third
        const ev = T.grondStrokes;
        for (let e = 0; e < 3 && n < PUFF_MAX; e++) {
          const te = ev[e], tau0 = ct - te, big = e === 2, life = big ? 6 : 3.2;
          if (tau0 < 0 || tau0 > life) continue;
          const NP = big ? 26 : 6;
          for (let j = 0; j < NP && n < PUFF_MAX; j++) {
            const h1 = hashN(j, e, 1), h2 = hashN(j, e, 2), h3 = hashN(j, e, 3), tau = tau0 - (big ? 0.25 * h3 : 0.1 * h3);
            if (tau < 0) continue;
            let px, py, pz, vx, vy, vz, r0, r1;
            if (big) {
              // out of the gateway both ways, mostly inward, and down from the arch
              const inward = j < 18;
              px = (h1 - 0.5) * 4.6; py = 0.8 + h2 * 7; pz = inward ? -1.6 : 0.4;
              vx = (h1 - 0.5) * 5; vy = 0.6 + h2 * 0.8; vz = inward ? -(2.5 + 4 * h3) : 1.2 + 2.2 * h3;
              r0 = 0.35; r1 = 0.9 + 0.8 * h2;
            } else {
              px = (h1 - 0.5) * 4.6; py = 7.6 + h2 * 0.8; pz = 0.25;
              vx = (h1 - 0.5) * 1.2; vy = -1.2 - h2; vz = 0.5 + h3;
              r0 = 0.2; r1 = 0.45 + 0.3 * h2;
            }
            const k = 1 - Math.exp(-tau * 1.3);
            V1.set(px + vx * k * 1.5 + 0.5 * tau, Math.max(0.4, py + vy * k * 1.5 + 0.2 * tau), pz + vz * k * 1.5 - 0.15 * tau);
            const rad = r0 + (r1 - r0) * sm(tau / 2.2);
            Q1.setFromAxisAngle(AXY, j + tau * 0.3);
            V2.set(rad, rad * 0.85, rad);
            puffs.setMatrixAt(n, M4.compose(V1, Q1, V2));
            puffs.setColorAt(n, COL.setRGB(0.5, 0.45, 0.38));
            ga[n] = 0;
            fa[n] = (big ? 0.42 : 0.38) * sm(tau / 0.1) * (1 - sm((tau - 0.4) / (life - 0.4)));
            n++;
          }
        }
        puffs.count = n;
        puffs.visible = n > 0;
        if (n) { puffs.instanceMatrix.needsUpdate = true; puffs.instanceColor.needsUpdate = true; puffFade.needsUpdate = true; puffGlow.needsUpdate = true; }
      }
      // ---- the flags: the wind, and a gust on a tap ----
      {
        const since = ctx.clock.elapsed - flagTap;
        const boost = since >= 0 && since < 5 ? Math.sin(Math.PI * Math.min(1, since / 5)) * (since < 0.6 ? sm(since / 0.6) : 1) : 0;
        flagU.uT.value = t;
        flagU.uAmp.value = 0.75 + 0.35 * (ctx.wind ? ctx.wind.strength - 0.6 : 0) / 0.6;
        flagU.uBoost.value = Math.max(boost, ctx.wind ? ctx.wind.gust * 0.6 : 0);
      }
    },
  });

  // a hash of three integers to 0..1 (no allocation)
  function hashN(a, b, c) { const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); }
  // a roof's fire: from its fire-pot's impact, eased up over a few seconds; dying down through the morning, out by
  // roofsOut; nothing from the reset (and before the impact)
  function fireLevel(alight, ct) {
    if (alight === undefined || ct < alight || ct >= T.reset) return 0;
    return sm((ct - alight) / 2.5) * (1 - sm((ct - 250) / (T.roofsOut - 250)));
  }
  // its smoke: thick while it burns, thin after, gone under the smoke that covers all
  function smokeLevel(alight, ct) {
    if (alight === undefined || ct < alight || ct >= T.reset) return 0;
    const f = fireLevel(alight, ct);
    return sm((ct - alight) / 3) * (0.3 + 0.7 * f) * (1 - sm((ct - (T.smokeFull[0] - 6)) / 8));
  }
  // the White Tree in leaf: 0 bare .. 1 in full leaf
  function leafLevel(t) {
    const p = ((t % 600) + 600) % 600;
    if (p >= T.reset) return 0;
    return sm((p - T.whiteTreeLeafs[0]) / (T.whiteTreeLeafs[1] - T.whiteTreeLeafs[0]));
  }

  // ---- the doors' pieces at cycle time ct ----
  // shut (and bowing in at each of Grond's first two blows), then at the third the leaves burst inward: the hinge-side
  // planks swing back on their hinges and hang askew; the rest break off, tumble and come to rest along the passage's
  // sides; broken until the reset
  function poseDoors(ct) {
    const G = MT.gate, GH = G.half, ZC = DOOR.zc, TH = DOOR.th;
    const b0 = T.gateBurst[0], reset = T.reset, strokes = T.grondStrokes;
    const broken = ct >= b0 && ct < reset;
    // the leaves' bow at each blow (inward, a fast shudder that dies away)
    let bow = 0;
    if (!broken) for (let k = 0; k < 2; k++) { const u = ct - strokes[k]; if (u >= 0 && u < 1.5) bow += 0.06 * Math.exp(-u * 4) * Math.abs(Math.sin(u * 24)) + 0.02 * Math.exp(-u * 2); }
    for (let i = 0; i < DOOR.length; i++) {
      const D = DOOR[i], s = D.s;
      // the leaf's swing about its hinge (x = s * GH, z = ZC)
      let th = bow * (1 + 0.15 * s);
      let sag = 0;
      const u = broken ? (ct - b0 - D.delay) / D.dur : 0;
      if (broken && D.hang) { th = (75 * D2R) * easeOutBack(u * 1.4) + 0.02; sag = 0.09 * sm(u * 2); }
      else if (broken) th = 0.25 * sm(Math.min(u, 0.12) / 0.12);
      // the closed (or swinging) pose
      Q1.setFromAxisAngle(AXY, -s * th);
      V1.set(-s * D.lx, D.ly, 0).applyQuaternion(Q1);
      V1.x += s * GH; V1.z += ZC;
      if (sag) { Q2.setFromAxisAngle(V3.set(0, 0, 1), s * sag); Q1.multiply(Q2); V1.y -= sag * D.lx * 0.5; }
      if (broken && !D.hang && u >= 0.12) {
        // flying from where it broke off to where it rests
        const k = clamp01((u - 0.12) / 0.88), e = k * k * (3 - 2 * k), drop = k * k;
        V2.copy(V1);
        const R = D.rest;
        const x = V2.x + (R.p.x - V2.x) * e, z = V2.z + (R.p.z - V2.z) * Math.min(1, e * 1.15);
        const y = V2.y + (R.p.y - V2.y) * drop + 1.2 * Math.sin(Math.PI * k) * (1 - k);
        V1.set(x, y, z);
        Q2.copy(Q1);
        Q1.copy(Q2).slerp(R.q, sm(k * 1.1));
      }
      V2.set(D.w, D.h, TH);
      boxes.setMatrixAt(SLOT_DOOR + 2 * i, M4.compose(V1, Q1, V2));
      // the iron band across the piece's outer face
      V3.set(0, D.h * 0.18 - 0.05, TH / 2 + 0.05).applyQuaternion(Q1);
      V3.add(V1);
      V2.set(D.w * 0.98, 0.26, 0.1);
      boxes.setMatrixAt(SLOT_DOOR + 2 * i + 1, M4.compose(V3, Q1, V2));
    }
  }

  // ---- the cock on its arch: idle pecks and glances; it crows at MT.times.cockCrow (and on a tap) ----
  function poseCock(ct, t, ctx) {
    const P = MT.cock, yaw = 0.35;
    const cw = (a) => { const u = a; return u >= 0 && u < 3.2 ? sm(u / 0.5) * (1 - sm((u - 2.4) / 0.8)) : 0; };
    const crow = Math.max(cw(ct - T.cockCrow + 0.3), cw(ctx.clock.elapsed - cockTap));
    const peckPh = (t * 0.23) % 1, peck = crow > 0.01 ? 0 : (peckPh > 0.82 ? Math.sin((peckPh - 0.82) / 0.18 * Math.PI) : 0);
    const glance = 0.5 * Math.sin(t * 0.37) * Math.sin(t * 0.21 + 1);
    const breathe = 0.01 * Math.sin(t * 3.0);
    const bodyPitch = -0.35 * crow + 0.25 * peck, flap = crow * Math.abs(Math.sin(t * 14)) * 0.8;
    Q2.setFromAxisAngle(AXY, yaw);
    for (let i = 0; i < cockParts.length; i++) {
      const Cp = cockParts[i];
      let x = Cp.x, y = Cp.y, z = Cp.z;
      Q1.identity();
      const isHead = Cp.name === 'head' || Cp.name === 'comb' || Cp.name === 'beak' || Cp.name === 'wattle';
      if (isHead) {
        // the neck stretches up and back as it crows; the head bobs down to peck; it glances about
        y += 0.09 * crow - 0.14 * peck; z += -0.04 * crow + 0.06 * peck;
        E1.set(-0.7 * crow + 0.6 * peck, glance * (1 - crow), 0);
        Q1.setFromEuler(E1);
        V3.set(x, y - 0.5, z - 0.17).applyQuaternion(Q1); x = V3.x; y = V3.y + 0.5; z = V3.z + 0.17;
      } else if (Cp.name === 'wingL' || Cp.name === 'wingR') {
        const sg = Cp.name === 'wingL' ? 1 : -1;
        Q1.setFromAxisAngle(V3.set(0, 0, 1), sg * flap);
        x += sg * 0.05 * flap;
      } else if (Cp.name !== 'legL' && Cp.name !== 'legR') {
        E1.set(bodyPitch * 0.6, 0, 0); Q1.setFromEuler(E1);
        y += breathe;
      }
      Q1.premultiply(Q2);
      V1.set(x, y, z).applyQuaternion(Q2);
      V1.x += P[0]; V1.y += P[1]; V1.z += P[2];
      V2.set(Cp.sx, Cp.sy, Cp.sz);
      boxes.setMatrixAt(SLOT_COCK + i, M4.compose(V1, Q1, V2));
    }
    if (cockBlob) cockBlob.set(P[0], P[1], P[2]);
  }
})();
