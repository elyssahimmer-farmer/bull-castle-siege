// land.js: the land and the water of the Siege of the Bull Castle, the long two-day version (DESIGN.md 1, 2, 4, 7, 9;
// DESIGN-3min.md 7; research.md 3). Every time comes from SIEGE.times (the 600 s cycle).
// The moat (still green-grey, soft ripples, a pale lapping edge, a little sparkle, gold at dusk, and the castle's
// torches glimmering on it at night), woods of chunky blocky trees in clumps along the woods' edges west, east and
// north (instanced, swaying) with one faceted canopy over the body of each wood, a gap through the western woods with a
// faint track (the Bull friends ride out of it on day two, SIEGE.woodsGap and SIEGE.paths.friends), a few hedges and
// ridge-and-furrow field strips, wildflowers (no red ones where anyone falls), bushes on the moat's banks, reeds at its
// corners; smoke from the camp's cooking fires, the guard's night fire and the ram's little fire (SIEGE.times.raid);
// fireflies at the woods' edges in the long night; crows (CHARACTERS.crow: a few circling over the north and west woods,
// a flock perched in the east wood that bursts up at the big hits and when tapped); and the mist, from ctx.mistAt and
// SIEGE.times: day one's dawn mist lifting by 14, a low night fog at the woods' edges through the long night, a light
// mist off the moat at day two's dawn (mist2), and the final mist (finalMist: rolls in 573-586, covers everything
// 586-596 while the siege is put back, thins to day one's dawn mist at 600).
// Everything moving is a pure function of the clock. Keeps clear of the castle, the bridges, the trodden ways, the
// pavises, the guns, the trebuchets (T3 too), the camp, the huts, the meadows, the fights and every route (SIEGE.paths).
// Labels: moat (two places on the water), crows (the east flock, whose tap moment is the burst; the north group).
// For checking: ?crowsAt=seconds starts the crows' tap moment at that clock time.
(function () {
  'use strict';

  // The crow is one of the approved characters. They load with people.js or armies.js; when land.js is loaded alone
  // (?only=land) it fetches the crow itself. A script added before the page's load event holds that event back, so
  // the crows are ready before the first frame either way.
  if (!(window.CHARACTERS && window.CHARACTERS.crow)) {
    const s = document.createElement('script');
    s.src = 'characters/crow.js';
    document.head.appendChild(s);
  }

  const TAU = Math.PI * 2;
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const sm = (x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
  const win = (s, a, b, e) => sm((s - a) / e) * (1 - sm((s - (b - e)) / e));
  const lerp = (a, b, k) => a + (b - a) * k;
  const CYC = 600;   // the cycle (SIEGE.times: two days and a night)
  const LAMPS = 12;  // the torches that glimmer on the moat
  const SMOKE_MAX = 72;
  const BURST = 11;   // how long the crows' burst lasts, take-off to settled (the longest delay + lift-off + loop + settle)

  // the camp's cooking fires: siegeworks.js builds them and shares them on ctx.siege.camp.fires (it loads after this
  // file, so the smoke picks its list up on the first frame); these are its positions as built, [x, z]
  let FIRES = [[-16, 69], [-27.5, 74.5], [13, 73]];
  const MAX_FIRES = 6;

  const S = {};   // everything update() needs
  let SIEGE_T = null;   // SIEGE.times

  window.Scene.register({
    name: 'land',

    init(ctx) {
      const { THREE, SIEGE, C } = ctx;
      SIEGE_T = SIEGE.times;
      const lin = ctx.lin, hash = ctx.hash, groundY = ctx.groundY;
      const H = (x, z, s) => hash(Math.round(x * 100) / 100, 0.5, Math.round(z * 100) / 100, s);
      const M = SIEGE.moat;
      const rrectSD = (x, z, R) => {
        const cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, hx = (R.x1 - R.x0) / 2 - R.r, hz = (R.z1 - R.z0) / 2 - R.r;
        const qx = Math.abs(x - cx) - hx, qz = Math.abs(z - cz) - hz;
        return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - R.r;
      };
      const inRect = (x, z, R, pad) => x > R.x0 - pad && x < R.x1 + pad && z > R.z0 - pad && z < R.z1 + pad;
      // every route anyone walks, rides or drags something along (both days)
      const P = SIEGE.paths;
      const ROUTES = [SIEGE.campPath, SIEGE.ramPath, SIEGE.sally, SIEGE.retreat, SIEGE.road,
        P.raid, P.ramBack, P.ramDay2, P.column, P.cartTrack, P.friends, P.lionsLeave];
      const BULL_FALLS = ctx.spots.BULL_GUNS.map((g) => [g.fall.x, g.fall.z]).concat(ctx.spots.BULL_GUNS.filter((g) => g.fall2).map((g) => [g.fall2.x, g.fall2.z]));
      const T3 = SIEGE.t3, CW = SIEGE.causeway;

      // Is a thing of radius r at (x, z) clear of everything the siege needs? (trees, bushes, hedges)
      function clear(x, z, r) {
        if (rrectSD(x, z, M) < M.bank + 1.5 + r) return false;                     // the moat and its banks
        for (const pts of ROUTES) if (ctx.routeDist(pts, x, z) < r + 4.5) return false;
        if (ctx.routeDist(P.friends, x, z) < r + 6.5) return false;               // the riders' way through the woods: wide
        if (inRect(x, z, SIEGE.woodsGap, r + 0.5) || inRect(x, z, SIEGE.westMeadow, r + 2)) return false;
        if (inRect(x, z, SIEGE.camp, r + 5)) return false;
        if (inRect(x, z, SIEGE.huts, r + 4)) return false;
        if (inRect(x, z, SIEGE.meadow, r + 4)) return false;
        if (Math.hypot(x - SIEGE.clash[0], z - SIEGE.clash[1]) < r + 22) return false;
        if (Math.hypot(x - SIEGE.clashWest[0], z - SIEGE.clashWest[1]) < r + 16) return false;
        if (Math.hypot(x - SIEGE.t1[0], z - SIEGE.t1[1]) < r + 16) return false;
        if (Math.hypot(x - SIEGE.t2[0], z - SIEGE.t2[1]) < r + 14) return false;
        // the great trebuchet: its frame, the carts unloading on its east side, and 16 m behind it (its arm swings back
        // to the south-west)
        if (Math.hypot(x - T3[0], z - T3[1]) < r + 20) return false;
        if (Math.hypot(x - (T3[0] - Math.sin(SIEGE.t3Face) * 12), z - (T3[1] - Math.cos(SIEGE.t3Face) * 12)) < r + 12) return false;
        if (Math.hypot(x - SIEGE.cartUnload[0], z - SIEGE.cartUnload[1]) < r + 8) return false;
        if (Math.hypot(x - SIEGE.ramPark[0], z - SIEGE.ramPark[1]) < r + 9) return false;
        if (Math.hypot(x - SIEGE.guardFire[0], z - SIEGE.guardFire[1]) < r + 6) return false;
        if (x > CW.x0 - 6 - r && x < CW.x1 + 6 + r && z > CW.z0 - r && z < CW.z1 + 14 + r) return false;   // the causeway and its approach
        { const SO = SIEGE.standOffLine; if (x > SO.x0 - 4 - r && x < SO.x1 + 4 + r && Math.abs(z - SO.z) < r + 5) return false; }
        for (const A of [SIEGE.assault.west, SIEGE.assault.east]) if (x > A.x0 - 3 - r && x < A.x1 + 3 + r && Math.abs(z - A.z) < r + 4) return false;
        if (Math.abs(z - SIEGE.pavise.z) < r + 7 && Math.abs(x) < 26 + r) return false;
        for (const g of ctx.spots.LION_GUNS) if (Math.hypot(x - g.x, z - g.z) < r + 9) return false;
        for (const [fx, fz] of BULL_FALLS) if (Math.hypot(x - fx, z - fz) < r + 6) return false;
        for (const [fx, fz] of FIRES) if (Math.hypot(x - fx, z - fz) < r + 6) return false;
        if (Math.hypot(x - SIEGE.hillSE[0], z - SIEGE.hillSE[1]) < r + 8) return false;   // the road's crest
        return true;
      }
      // how far into the woods (x < west, x > east, z < north), metres; negative outside
      const WD = SIEGE.woods;
      const woodsDepth = (x, z) => Math.max(WD.west - x, x - WD.east, WD.north - z);

      // ---------------------------------------------------------------- materials
      // Each material gets a key of its own (extraKey), so the base's haze compiles a program for each and none is
      // shared with another builder's material of the same colour.
      const keyed = (m, key) => { m.userData.extraKey = key; m.customProgramCacheKey = () => key; return m; };
      const crownMat = keyed(ctx.mat(0xffffff, { vertexColors: true, name: 'land-crowns' }), 'land-crowns');
      const trunkMat = keyed(ctx.mat(0xffffff, { vertexColors: true, name: 'land-trunks' }), 'land-trunks');
      const staticMat = keyed(ctx.mat(0xffffff, { vertexColors: true, name: 'land-static', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'land-static');
      const reedMat = keyed(ctx.mat(0xffffff, { vertexColors: true, name: 'land-reeds', side: THREE.DoubleSide }), 'land-reeds');
      const flowerMat = keyed(ctx.mat(0xffffff, { name: 'land-flowers' }), 'land-flowers');

      // the crowns sway (ctx.addWind), each tree on its own phase (the wind's phase taken from where the tree stands)
      ctx.addWind(crownMat, 0.022);
      {
        const windCompile = crownMat.onBeforeCompile;
        crownMat.onBeforeCompile = (sh, r) => {
          windCompile.call(crownMat, sh, r);
          sh.vertexShader = sh.vertexShader.split('transformed.x * 0.35').join('(transformed.x + instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23) * 0.35')
            .split('transformed.x * 0.3)').join('(transformed.x + instanceMatrix[3].z * 0.31) * 0.3)');
        };
      }
      ctx.addWind(reedMat, 0.16);

      // ---------------------------------------------------------------- geometry pieces
      // a faceted crown: an icosahedron, jittered, sitting on y 0 (0..2), shade baked per face (darker underneath)
      const crownGeo = (() => {
        let g = new THREE.IcosahedronGeometry(1, 0);
        g = ctx.jitterGeo(g, 0.22, 11);
        g.translate(0, 1, 0);
        const p = g.attributes.position, col = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i += 3) {
          const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
          const k = 0.66 + 0.4 * sm(cy / 1.7);
          for (let j = 0; j < 3; j++) col.set([k, k, k], (i + j) * 3);
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        return g;
      })();
      // a square trunk, tapering, open top and bottom, 0..1 high, darker at the foot
      const trunkGeo = (() => {
        const pos = [], col = [], b = 0.5, t = 0.36;
        const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (let i = 0; i < 4; i++) {
          const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
          const A0 = [ax * b, 0, az * b], B0 = [bx * b, 0, bz * b], A1 = [ax * t, 1, az * t], B1 = [bx * t, 1, bz * t];
          for (const q of [A0, B1, B0, A0, A1, B1]) { pos.push(...q); const k = 0.7 + 0.3 * q[1]; col.push(k, k, k); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.computeVertexNormals();
        return g;
      })();

      // ---------------------------------------------------------------- trees
      // Colours: the woods' greens, with a lighter beech and a darker oak now and then (DESIGN 1: early summer).
      const GREENS = [C.woods, C.woods, C.woodsDark, 0x5b8640, 0x45693a, 0x6a8f3c];
      const crowns = [], trunks = [], trees = [];
      const lighten = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return c.getHex(); };
      // kinds: 'oak' (a short trunk, a broad crown, maybe a side crown), 'tall' (an ash or beech: two crowns stacked),
      // 'mass' (a tree in the body of a wood: one big crown down near the ground, no trunk showing), 'bush'
      function addTree(x, z, s, kind, seed) {
        const y = groundY(x, z), g = GREENS[Math.floor(H(x, z, seed) * GREENS.length)];
        const yaw = H(x, z, seed + 1) * TAU, tree = { x, z, y, s, crowns: [] };
        const push = (cx, cy, cz, sx, sy, sz, hex, rot) => { const c = { x: cx, y: cy, z: cz, sx, sy, sz, hex, rot }; crowns.push(c); tree.crowns.push(c); };
        if (kind === 'bush') {
          push(x, y - 0.3, z, s, s * 0.72, s * 0.9, g, yaw);
          if (H(x, z, seed + 2) > 0.4) push(x + Math.sin(yaw) * s * 0.8, y - 0.3, z + Math.cos(yaw) * s * 0.8, s * 0.65, s * 0.5, s * 0.6, lighten(g, 0.03), yaw + 1);
        } else if (kind === 'mass') {
          push(x, y + 0.4, z, s, s * 1.0, s * 0.95, g, yaw);
        } else if (kind === 'tall') {
          const h = 0.5 * s + 1.4;
          trunks.push({ x, y: y - 0.3, z, h: h + 0.6 + 0.3 * s, w: 0.2 * s + 0.15, yaw });
          push(x, y + h - 0.1 * s, z, s * 0.85, s * 1.1, s * 0.85, g, yaw);
          push(x + Math.sin(yaw) * 0.25 * s, y + h + 1.5 * s, z + Math.cos(yaw) * 0.25 * s, s * 0.52, s * 0.58, s * 0.52, lighten(g, 0.025), yaw + 2);
        } else {   // an oak: a broad crown and a lower side crown
          const h = 0.35 * s + 1.0;
          trunks.push({ x, y: y - 0.3, z, h: h + 0.3 + 0.6 * s, w: 0.24 * s + 0.15, yaw });
          push(x, y + h, z, s, s * 0.8, s * 0.95, g, yaw);
          if (H(x, z, seed + 3) > 0.35) {
            const a = yaw + 0.8;
            push(x + Math.sin(a) * 0.85 * s, y + h - 0.1 * s, z + Math.cos(a) * 0.85 * s, s * 0.62, s * 0.55, s * 0.62, lighten(g, 0.02), a);
          }
        }
        trees.push(tree);
        return tree;
      }

      // The woods: clumps of trees in rows along the woods' edges facing the field (two rows deep, the front one with
      // trunks showing), big crowns overlapping so each clump reads as one mass, and gaps between the clumps. The
      // edge runs down the west side, along the north, and down the east side (SIEGE.woods); the woods thin out to the
      // south so the camp and the road stand in open country.
      const EDGE = [[-124, 24], [WD.west, 24], [WD.west, WD.north], [WD.east, WD.north], [WD.east, 36], [124, 36]];
      const southEnds = [-124 - WD.west, 124 - WD.east].map(Math.abs);
      const edgeLen = ctx.routeLen(EDGE);
      const clump = (x, z) => 0.5 + 0.4 * Math.sin(x * 0.083 + 1.3) * Math.sin(z * 0.097 + 0.4) + 0.2 * Math.sin(x * 0.21 - z * 0.17);
      const at = { x: 0, z: 0, yaw: 0 };
      let ci = 0;
      for (const [row, depth0, depth1, step] of [[0, 4, 10, 19], [1, 14, 24, 21]]) {
        for (let d = (row * 7) % step; d < edgeLen; d += step, ci++) {
          // the south ends of the woods get only the front row
          if (row === 1 && (d < southEnds[0] || d > edgeLen - southEnds[1])) continue;
          ctx.routeAt(EDGE, Math.min(edgeLen, d + (H(ci, row, 1) - 0.5) * 7), at);
          // the inward normal (into the woods): the edge runs west side north, then east, then south
          const nx = Math.cos(at.yaw), nz = -Math.sin(at.yaw);
          const dep = lerp(depth0, depth1, H(ci, row, 2));
          let cx = at.x + nx * dep, cz = at.z + nz * dep;
          // round the two inner corners, push the clump out into the corner of the woods
          const southFade = cx < 0 ? 1 - sm((cz - 22) / 12) : 1 - sm((cz - 34) / 12);
          if (H(ci, row, 3) > 0.2 + 0.8 * southFade) continue;
          const n = row === 1 ? 2 + Math.floor(H(ci, row, 4) * 2) : 3 + Math.floor(H(ci, row, 4) * 2.4);
          for (let k = 0; k < n; k++) {
            const a = H(ci, k, 5) * TAU, rr = k === 0 ? 0 : 3 + 4 * H(ci, k, 6);
            const x = cx + Math.sin(a) * rr, z = cz + Math.cos(a) * rr;
            const wd = woodsDepth(x, z);
            if (wd < 1.5) continue;
            const s = (row === 1 ? 4.0 : 3.3) + 1.7 * H(ci, k, 7);
            if (!clear(x, z, s * 0.8)) continue;
            const kind = wd > 12 ? 'mass' : H(ci, k, 8) < 0.28 ? 'tall' : 'oak';
            addTree(x, z, s, kind, 7 + k);
          }
          // a bush or two under the front of a front-row clump
          if (row === 0 && H(ci, 0, 9) > 0.55) {
            const x = cx - nx * (dep - 1.5) + (H(ci, 0, 10) - 0.5) * 6, z = cz - nz * (dep - 1.5) + (H(ci, 0, 11) - 0.5) * 6;
            if (woodsDepth(x, z) > 0 && clear(x, z, 1.5)) addTree(x, z, 1.5 + 0.8 * H(ci, 0, 12), 'bush', 15);
          }
        }
      }
      // the gap through the western woods (SIEGE.woodsGap): a row of trees lines each side of the riders' way, so it reads
      // as a ride cut through the woods, open from the west meadow back to x -118
      for (const [z0, seed] of [[-2.2, 61], [22.4, 67]]) {
        for (let i = 0, x = -64; x > -122; i++, x -= 6.2 + 2.4 * H(i, z0, seed)) {
          const z = z0 + (H(i, z0, seed + 1) - 0.5) * 2.2 + (z0 < 0 ? -1 : 1) * (H(i, z0, seed + 3) > 0.6 ? 2.5 : 0);
          const s = 3.2 + 1.3 * H(i, z0, seed + 2);
          if (!clear(x, z, s * 0.8)) continue;
          addTree(x, z, s, H(i, z0, seed + 4) < 0.3 ? 'tall' : 'oak', seed + i);
        }
      }
      // lone oaks by the hedges and the road, and bushes in a few clusters on the moat's outer banks
      const LONE = [[-50, 34, 3.8], [-62, 99, 4.4], [-28, 103, 3.6], [18, 104, 3.9], [56, 90, 3.6], [90, 101, 4.2], [64, 44, 3.6], [-14, -82, 3.4]];
      for (const [x, z, s] of LONE) if (clear(x, z, s * 0.9)) addTree(x, z, s, 'oak', 21);
      const BUSHES = [[-40, -52, 1.8], [-41.5, -48, 1.3], [-40.5, -24, 1.6], [-39.5, 0, 1.7], [-41.5, 3, 1.2], [-38, -68, 1.9], [-22, -71, 1.5], [-26, -71.5, 1.2]];
      for (const [x, z, s] of BUSHES) if (clear(x, z, -1.2)) addTree(x, z, s, 'bush', 13);

      // the instanced crowns and trunks
      {
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
        const crownMesh = new THREE.InstancedMesh(crownGeo, crownMat, crowns.length);
        crowns.forEach((c, i) => {
          crownMesh.setMatrixAt(i, m4.compose(p.set(c.x, c.y, c.z), q.setFromEuler(e.set(0, c.rot, 0)), sc.set(c.sx, c.sy, c.sz)));
          crownMesh.setColorAt(i, lin(c.hex));
        });
        crownMesh.frustumCulled = false;
        ctx.root.add(crownMesh);
        const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, trunks.length);
        const tc = lin(0x6e5338);
        trunks.forEach((t, i) => {
          trunkMesh.setMatrixAt(i, m4.compose(p.set(t.x, t.y, t.z), q.setFromEuler(e.set(0, t.yaw, 0)), sc.set(t.w, t.h, t.w)));
          trunkMesh.setColorAt(i, tc);
        });
        trunkMesh.frustumCulled = false;
        ctx.root.add(trunkMesh);
        S.crownMesh = crownMesh; S.trunkMesh = trunkMesh; S.crownGeo = crownGeo;
      }

      // ---------------------------------------------------------------- the static world: far crowns, hedges, strips
      // All vertex-coloured on one material (merged by the base on the first frame).
      {
        const pos = [], col = [], tmp = new THREE.Color();
        const tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(k.r, k.g, k.b); };
        // The body of each wood: one faceted canopy, a quilt of treetops (a low pyramid over each 12 m cell, its peak
        // jittered), rising from the ground behind the edge trees to 10-13 m and running back to the land's far edge.
        // From the field it reads as the dark mass of the woods; from above, as a roof of leaves.
        {
          const CS = 12, X0 = -168, Z0 = -176, NX = 28, NZ = 22;
          const inCanopy = (x, z) => {
            const wd = woodsDepth(x, z);
            if (wd < 17 || Math.max(Math.abs(x), Math.abs(z + 10)) > 152) return false;
            if (x < 0 ? z > 6 : z > 18) return false;
            if (x > -126 && x < -46 && z > -11) return false;   // the gap through the western woods stays open to the sky
            return clear(x, z, 4);
          };
          const corner = [];
          for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) corner.push([X0 + i * CS + (H(i, j, 50) - 0.5) * 4, Z0 + j * CS + (H(i, j, 51) - 0.5) * 4]);
          const cellIn = [];
          for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) cellIn.push(inCanopy(X0 + (i + 0.5) * CS, Z0 + (j + 0.5) * CS));
          const isIn = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && cellIn[j * NX + i];
          // a corner on the canopy's edge is pushed out, away from the cells it belongs to, and down to the ground,
          // so the edge of the wood slopes like a shoulder rather than standing like a wall
          for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
            const adj = [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].filter(([a, b]) => isIn(a, b));
            if (adj.length === 0 || adj.length === 4) continue;
            const k = corner[j * (NX + 1) + i];
            let ax = 0, az = 0;
            for (const [a, b] of adj) { ax += X0 + (a + 0.5) * CS; az += Z0 + (b + 0.5) * CS; }
            ax /= adj.length; az /= adj.length;
            const dx = k[0] - ax, dz = k[1] - az, L = Math.hypot(dx, dz) || 1;
            k[0] += dx / L * 6; k[1] += dz / L * 6;
          }
          const cornerY = (i, j) => {
            const [x, z] = corner[j * (NX + 1) + i], g0 = groundY(x, z);
            const all = isIn(i - 1, j - 1) && isIn(i, j - 1) && isIn(i - 1, j) && isIn(i, j);
            return all ? g0 + 6.6 + 2.0 * H(i, j, 52) : g0 - 0.8;
          };
          const CAN = [C.woods, C.woodsDark, 0x40633a, 0x4a7538, C.woodsDark, 0x36562c];
          const ab = new THREE.Vector3(), ac = new THREE.Vector3();
          S.canopy = { CS, X0, Z0, NX, NZ, isIn, top: [] };
          // (integration, for the triangle budget) the base's ground deep under the canopy (at least one 12 m cell in from
          // its edge, where the canopy stands 6.6 m and more above it) can't be seen from any camera: the fly camera
          // rides over the treetops and Soldier's eye can't walk in under them (both are the camera floor above). Drop it.
          if (ctx.groundMesh) {
            const deep = (x, z) => { const i = Math.floor((x - X0) / CS), j = Math.floor((z - Z0) / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!isIn(i + a, j + b)) return false; return true; };
            S.canopyDeep = deep;
            const gg = ctx.groundMesh.geometry, P0 = gg.attributes.position, C0 = gg.attributes.color, N0 = gg.attributes.normal;
            const keep = [];
            for (let t = 0; t < P0.count / 3; t++) {
              let hid = true;
              for (let k = 0; k < 3 && hid; k++) hid = deep(P0.getX(t * 3 + k), P0.getZ(t * 3 + k));
              if (!hid) keep.push(t);
            }
            const sub = (A) => { const out = new Float32Array(keep.length * 9); keep.forEach((t, n) => out.set(A.array.subarray(t * 9, t * 9 + 9), n * 9)); return new THREE.BufferAttribute(out, 3); };
            gg.setAttribute('position', sub(P0)); gg.setAttribute('color', sub(C0)); if (N0) gg.setAttribute('normal', sub(N0));
            gg.computeBoundingSphere();
            S.groundDropped = P0.count / 3 - keep.length;
          }
          for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
            if (!isIn(i, j)) { S.canopy.top.push(null); continue; }
            const k00 = corner[j * (NX + 1) + i], k10 = corner[j * (NX + 1) + i + 1], k01 = corner[(j + 1) * (NX + 1) + i], k11 = corner[(j + 1) * (NX + 1) + i + 1];
            const P00 = [k00[0], cornerY(i, j), k00[1]], P10 = [k10[0], cornerY(i + 1, j), k10[1]], P01 = [k01[0], cornerY(i, j + 1), k01[1]], P11 = [k11[0], cornerY(i + 1, j + 1), k11[1]];
            const cx = (k00[0] + k11[0]) / 2 + (H(i, j, 53) - 0.5) * 4, cz = (k00[1] + k11[1]) / 2 + (H(i, j, 54) - 0.5) * 4;
            const edgeCell = !(isIn(i - 1, j) && isIn(i + 1, j) && isIn(i, j - 1) && isIn(i, j + 1));
            const cy = groundY(cx, cz) + (edgeCell ? 7.4 + 1.4 * H(i, j, 55) : 9.4 + 2.2 * H(i, j, 55));
            const Cp = [cx, cy, cz];
            S.canopy.top.push(cy);
            const base = lin(CAN[Math.floor(H(i, j, 56) * CAN.length)]);
            for (const [A, B] of [[P00, P01], [P01, P11], [P11, P10], [P10, P00]]) {
              ab.set(A[0] - Cp[0], A[1] - Cp[1], A[2] - Cp[2]); ac.set(B[0] - Cp[0], B[1] - Cp[1], B[2] - Cp[2]);
              const ny = ab.clone().cross(ac).normalize().y;
              tmp.copy(base).multiplyScalar(0.6 + 0.4 * ny * ny);
              tri(Cp, A, B, tmp);
            }
          }
          // the fly camera rides over the treetops rather than through them
          ctx.addCamFloor((x, z) => {
            const i = Math.floor((x - X0) / CS), j = Math.floor((z - Z0) / CS);
            if (!isIn(i, j)) return null;
            return S.canopy.top[j * NX + i] + 1.5;
          });
        }
        // hedges: lumpy blocks along a line, about 1.3 m high, each a box with a jittered top
        const hedgeCol = lin(0x47703a), hedgeTop = lin(0x5a8442);
        function hedge(pts) {
          for (let i = 1; i < pts.length; i++) {
            const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 5));
            for (let k = 0; k < n; k++) {
              const x0 = lerp(ax, bx, k / n), z0 = lerp(az, bz, k / n), x1 = lerp(ax, bx, (k + 1) / n), z1 = lerp(az, bz, (k + 1) / n);
              const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
              if (!clear(mx, mz, 0.8)) continue;
              const wob = 0.75 + 0.3 * H(mx, mz, 18), dx = (x1 - x0) / L * n, dz = (z1 - z0) / L * n, nx = -dz * wob, nz = dx * wob;
              const h0 = 1.0 + 0.8 * H(x0, z0, 16), h1 = 1.0 + 0.8 * H(x1, z1, 16);
              const y0 = groundY(x0, z0) - 0.2, y1 = groundY(x1, z1) - 0.2;
              // ends slightly overlapping, so a hedge reads as one long lumpy mass
              const ex = (x1 - x0) * 0.12, ez = (z1 - z0) * 0.12;
              const A = [x0 - ex + nx, y0, z0 - ez + nz], B = [x1 + ex + nx, y1, z1 + ez + nz], Cc = [x1 + ex - nx, y1, z1 + ez - nz], D = [x0 - ex - nx, y0, z0 - ez - nz];
              const lift = (P, h, s) => [P[0] - nx * 0.25 * s, P[1] + h, P[2] - nz * 0.25 * s];
              const At = lift(A, h0, 1), Bt = lift(B, h1, 1), Ct = lift(Cc, h1, -1), Dt = lift(D, h0, -1);
              tmp.copy(hedgeCol);
              tri(A, Bt, B, tmp); tri(A, At, Bt, tmp); tri(Cc, Dt, D, tmp); tri(Cc, Ct, Dt, tmp);
              tri(D, At, A, tmp); tri(D, Dt, At, tmp); tri(B, Ct, Cc, tmp); tri(B, Bt, Ct, tmp);
              tmp.copy(hedgeTop);
              tri(At, Dt, Ct, tmp); tri(At, Ct, Bt, tmp);
            }
          }
        }
        hedge([[-47, 36], [-47, 94], [-96, 96]]);                 // round the strip fields west of the camp
        hedge([[-70, 100], [8, 100]]);                            // south of the camp
        hedge([[50, 83], [72, 88.5], [98, 96]]);                  // below the road as it goes over the hill
        hedge([[-8, -76.5], [-42, -76.5]]);                       // along the north wood's edge, west of the postern bridge
        // field strips: ridge and furrow (each strip domed along its middle), a few crops side by side
        const CROPS = [0xb9b45a, 0x9a8a5c, 0x86a64c, 0xc9c27a, 0x7c9a48, 0xa99862];
        function strips(x0, x1, z0, z1, n, along) {
          const W = (along === 'z' ? x1 - x0 : z1 - z0) / n, Lz = along === 'z' ? z1 - z0 : x1 - x0, segs = Math.max(2, Math.round(Lz / 6));
          for (let s = 0; s < n; s++) {
            const c = lin(CROPS[Math.floor(H(x0 + s, z0, 17) * CROPS.length)]);
            for (let k = 0; k < segs; k++) {
              const P = (u, w, lift) => {
                const a = lerp(0, Lz, u), b = (s + w) * W;
                const x = along === 'z' ? x0 + b : x0 + a, z = along === 'z' ? z0 + a : z0 + b;
                return [x, groundY(x, z) + 0.07 + lift, z];
              };
              const u0 = k / segs, u1 = (k + 1) / segs, m = 0.5, top = 0.16;
              const A0 = P(u0, 0.04, 0), A1 = P(u1, 0.04, 0), M0 = P(u0, m, top), M1 = P(u1, m, top), B0 = P(u0, 0.96, 0), B1 = P(u1, 0.96, 0);
              const sunny = tmp.copy(c).multiplyScalar(1.04), sh = c.clone().multiplyScalar(0.9);
              if (along === 'z') { tri(A0, M1, A1, sunny); tri(A0, M0, M1, sunny); tri(M0, B1, M1, sh); tri(M0, B0, B1, sh); }
              else { tri(A0, A1, M1, sunny); tri(A0, M1, M0, sunny); tri(M0, M1, B1, sh); tri(M0, B1, B0, sh); }
            }
          }
        }
        strips(-92, -52, 40, 92, 6, 'z');
        // the track through the gap in the western woods: a faint trodden band along the Bull friends' way, from deep in
        // the woods (x -118) out into the west meadow, where it thins away. Crisp edges, a little ragged.
        {
          const way = [[-121, 10.6], [-104, 10], ...P.friends.slice(1), [-48, 9.6]], L = ctx.routeLen(way), at2 = { x: 0, z: 0, yaw: 0 };
          const cA = lin(C.path).lerp(lin(C.grass), 0.42).lerp(lin(C.woodsDark), 0.12), cB = lin(C.path).lerp(lin(C.grass), 0.55), up = (A, B, Cc, k) => {
            const ny = (B[2] - A[2]) * (Cc[0] - A[0]) - (B[0] - A[0]) * (Cc[2] - A[2]);
            if (ny >= 0) tri(A, B, Cc, k); else tri(A, Cc, B, k);
          };
          let prev = null;
          for (let d = 0, i = 0; d <= L + 1e-6; d += 2, i++) {
            ctx.routeAt(way, Math.min(d, L), at2);
            const nx = Math.cos(at2.yaw), nz = -Math.sin(at2.yaw);
            const taper = sm(d / 6) * (1 - sm((d - (L - 12)) / 12));
            const hl = (0.85 + 0.3 * H(i, 1, 70)) * taper, hr = (0.85 + 0.3 * H(i, 2, 70)) * taper;
            const lx = at2.x + nx * hl, lz = at2.z + nz * hl, rx = at2.x - nx * hr, rz = at2.z - nz * hr;
            const cur = [[lx, groundY(lx, lz) + 0.07, lz], [rx, groundY(rx, rz) + 0.07, rz], at2.x];
            if (prev) {
              tmp.copy(cA).lerp(cB, sm((at2.x + 64) / 12)).multiplyScalar(0.94 + 0.1 * H(i, 3, 70));
              up(prev[0], prev[1], cur[1], tmp); up(prev[0], cur[1], cur[0], tmp);
            }
            prev = cur;
          }
        }
        strips(-60, 4, 104, 132, 4, 'x');
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.computeVertexNormals();
        ctx.add(ctx.world, g, staticMat, 0, 0, 0, { noShadow: true });
      }

      // ---------------------------------------------------------------- reeds at the moat's corners
      {
        const pos = [], col = [], c0 = lin(0x6f8a44), c1 = lin(0xa9b46a), cB = lin(0x7a5a3a);
        const corners = [[M.x0, M.z0], [M.x1, M.z0], [M.x0, M.z1], [M.x1, M.z1]];
        const cx = (M.x0 + M.x1) / 2, cz = (M.z0 + M.z1) / 2;
        corners.forEach(([kx, kz], ci) => {
          const ix = Math.sign(cx - kx), iz = Math.sign(cz - kz);
          for (let i = 0; i < 12; i++) {
            // along the corner's curve, just inside the water's edge
            const a = (i / 11) * Math.PI / 2, ox = M.r - M.r * Math.cos(a), oz = M.r - M.r * Math.sin(a);
            const x = kx + ix * (ox + 0.4 + 1.6 * H(ci, i, 18)), z = kz + iz * (oz + 0.4 + 1.6 * H(ci, i, 20));
            if (rrectSD(x, z, M) > -0.2) continue;
            const h = 1.4 + 0.9 * H(ci, i, 21), lean = (H(ci, i, 22) - 0.5) * 0.4, yaw = H(ci, i, 23) * TAU, w = 0.07;
            const b = M.level - 0.25, tx = x + Math.sin(yaw) * lean, tz = z + Math.cos(yaw) * lean;
            // a blade: a thin three-sided spike
            for (let s = 0; s < 3; s++) {
              const a0 = yaw + s * TAU / 3, a1 = yaw + (s + 1) * TAU / 3;
              pos.push(x + Math.sin(a0) * w, b, z + Math.cos(a0) * w, x + Math.sin(a1) * w, b, z + Math.cos(a1) * w, tx, b + h, tz);
              col.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b);
            }
            // now and then a bulrush head
            if (i % 4 === 1) {
              const hy = b + h * 0.82, hx = lerp(x, tx, 0.82), hz = lerp(z, tz, 0.82), r = 0.09;
              for (let s = 0; s < 3; s++) {
                const a0 = s * TAU / 3, a1 = (s + 1) * TAU / 3;
                const P0 = [hx + Math.sin(a0) * r, hy, hz + Math.cos(a0) * r], P1 = [hx + Math.sin(a1) * r, hy, hz + Math.cos(a1) * r];
                pos.push(...P0, ...P1, hx, hy + 0.32, hz, ...P1, ...P0, hx, hy - 0.06, hz);
                for (let j = 0; j < 6; j++) col.push(cB.r, cB.g, cB.b);
              }
            }
          }
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.computeVertexNormals();
        ctx.add(ctx.world, g, reedMat, 0, 0, 0, { noShadow: true });
      }

      // ---------------------------------------------------------------- wildflowers
      // Little faceted blossoms: buttercups, oxeye daisies, clover and a few poppies and cornflowers; thick in the
      // east meadow, a sprinkle elsewhere in the open grass. Off the trodden ways.
      {
        const FL = [[0xf2d14a, 5], [0xf4efe0, 4], [0xd77a9a, 2], [0xd2543c, 1], [0x7088d6, 1]];
        // wherever anyone falls and lies there are no red poppies or pink clover (they'd read as red flecks by the
        // fallen): buttercups, daisies and cornflowers only. That is the whole field south of the moat from the west
        // meadow to the east meadow: the bridge foot (day one's bridge fight, day two's shield walls), the south bank
        // (the assault lines under the Bull volleys), the pavises, the causeway, the east meadow (SIEGE.clash) and the
        // west meadow (SIEGE.clashWest, the Bull friends' line), out to the stand-off line in front of the camp.
        const FL_FIGHT = [[0xf2d14a, 5], [0xf4efe0, 4], [0x7088d6, 1.5]];
        const inFight = (x, z) => (x > -74 && x < 58 && z > -10 && z < 60) || inRect(x, z, SIEGE.westMeadow, 12);
        const pickFrom = (L, r) => { let tot = 0; for (const f of L) tot += f[1]; let a = r * tot; for (const f of L) { a -= f[1]; if (a <= 0) return f[0]; } return L[0][0]; };
        const list = [];
        const MD = SIEGE.meadow;
        const okAt = (x, z, pad) => {
          if (rrectSD(x, z, M) < M.bank + 1) return false;
          for (const pts of ROUTES) if (ctx.routeDist(pts, x, z) < pad) return false;
          if (inRect(x, z, SIEGE.camp, 2) || inRect(x, z, SIEGE.huts, 3) || woodsDepth(x, z) > -2) return false;
          if (Math.hypot(x - SIEGE.t3[0], z - SIEGE.t3[1]) < 14 || inRect(x, z, SIEGE.causeway, 3)) return false;
          return !(Math.abs(z - SIEGE.pavise.z) < 4 && Math.abs(x) < 24);
        };
        // patches of one flower with a stranger or two among them; most in the east meadow
        for (let pi = 0, made = 0; pi < 200 && made < 18; pi++) {
          const inMeadow = pi % 4 !== 3;
          const px = inMeadow ? lerp(MD.x0 - 4, MD.x1 + 2, H(pi, 1, 24)) : lerp(-42, 48, H(pi, 3, 24));
          const pz = inMeadow ? lerp(MD.z0 - 2, MD.z1 + 4, H(pi, 2, 24)) : lerp(-74, 54, H(pi, 4, 24));
          if (!okAt(px, pz, 3.5)) continue;
          made++;
          const L = inFight(px, pz) ? FL_FIGHT : FL, main = pickFrom(L, H(pi, 6, 24)), n = 5 + Math.floor(H(pi, 7, 24) * 3);
          for (let k = 0; k < n; k++) {
            const a = k * 2.39996 + H(pi, k, 25) * 0.8, r = 0.5 + 1.6 * Math.sqrt((k + 0.5) / n);
            const x = px + Math.sin(a) * r, z = pz + Math.cos(a) * r;
            if (!okAt(x, z, 2.2)) continue;
            list.push([x, z, H(pi, k, 26) < 0.18 ? pickFrom(inFight(x, z) ? FL_FIGHT : FL, H(pi, k, 27)) : main]);
          }
        }
        // a flower: a little five-sided cup of petals (in the flower's colour) on a short stem (darker, green-tinted by the
        // vertex colour), 12 triangles, so it reads as a flower and not a fleck. Unit size; placed with its foot on the ground.
        const g = (() => {
          const cup = new THREE.CylinderGeometry(0.8, 0.12, 0.85, 5, 1, true).toNonIndexed(); cup.translate(0, 1.75, 0);
          const stem = new THREE.PlaneGeometry(0.2, 1.4).toNonIndexed(); stem.translate(0, 0.7, 0);   // (integration: a flat stem, 2 triangles not 6, for the budget; the flowers are two-sided)
          const pos = [], col = [];
          for (const [G, c] of [[cup, [1, 1, 1]], [stem, [0.32, 0.55, 0.2]]]) { const a = G.attributes.position.array; for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); col.push(c[0], c[1], c[2]); } }
          const out = new THREE.BufferGeometry();
          out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
          out.computeVertexNormals();
          return out;
        })();
        flowerMat.vertexColors = true; flowerMat.side = THREE.DoubleSide;
        const mesh = new THREE.InstancedMesh(g, flowerMat, list.length);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
        list.forEach(([x, z, hex], i) => {
          const s = 0.15 + 0.06 * H(x, z, 25);
          mesh.setMatrixAt(i, m4.compose(p.set(x, groundY(x, z) - 0.02, z), q.setFromEuler(e.set(0.15 * (H(x, z, 27) - 0.5), H(x, z, 26) * TAU, 0)), sc.set(s, s * 1.15, s)));
          mesh.setColorAt(i, lin(hex));
        });
        mesh.frustumCulled = false;
        ctx.root.add(mesh);
        S.flowers = mesh;
      }

      // ---------------------------------------------------------------- the moat
      // Still green-grey water exactly at SIEGE.moat.level over the base's basin: a gently heaving faceted sheet, darker
      // where it's deep, soft ripple bands drifting across it, a pale lapping line at every edge (the banks, the
      // islands, the towers standing in the water), a little sparkle, and gold at dusk. Fed by springs (research 3).
      {
        const step = 4, pos = [], idx = [], map = new Map();
        const wet = (x, z) => groundY(x, z) < M.level + 0.25;
        const vid = (x, z) => { const k = x + ',' + z; if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(x, M.level, z); } return map.get(k); };
        for (let x = M.x0 - 2; x < M.x1 + 2 - 1e-6; x += step) for (let z = M.z0 - 2; z < M.z1 + 2 - 1e-6; z += step) {
          const x1 = Math.min(x + step, M.x1 + 2), z1 = Math.min(z + step, M.z1 + 2);
          if (!(wet(x, z) || wet(x1, z) || wet(x, z1) || wet(x1, z1) || wet((x + x1) / 2, (z + z1) / 2))) continue;
          const a = vid(x, z), b = vid(x1, z), c = vid(x, z1), d = vid(x1, z1);
          idx.push(a, c, b, b, c, d);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        const wm = keyed(new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.78, metalness: 0 }), 'land-water');
        const U = {
          uT: { value: 0 }, uShallow: { value: lin(C.moat) }, uDeep: { value: lin(C.moatDeep) }, uLight: { value: lin(0x86a59a) },
          uFoam: { value: lin(0xd9e4d6) }, uSpark: { value: new THREE.Color() }, uGold: { value: new THREE.Color() }, uSkyR: { value: new THREE.Color() }, uSkyH: { value: new THREE.Color() }, uDayW: { value: 1 },
          // the torches' reflections at night: up to LAMPS lamps near the water (filled on the first frame, when every
          // plug-in has placed its lamps), and how much of the night it is
          uLamp: { value: [] }, uNight: { value: 0 }, uTorch: { value: lin(0xffa24a) },
        };
        for (let i = 0; i < LAMPS; i++) U.uLamp.value.push(new THREE.Vector3(0, -100, 0));
        const n = (x) => x.toFixed(3);
        const rr = (R) => 'rrSD(p, vec2(' + n((R.x0 + R.x1) / 2) + ',' + n((R.z0 + R.z1) / 2) + '), vec2(' + n((R.x1 - R.x0) / 2) + ',' + n((R.z1 - R.z0) / 2) + '), ' + n(R.r) + ')';
        const towerR = SIEGE.towerR * Math.cos(Math.PI / 12) - 0.05;
        const edgeFn = [
          'float rrSD(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - (h - r); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }',
          'float waterEdge(vec2 p) {',
          '  float d = -' + rr(M) + ';',
          '  d = min(d, ' + rr(SIEGE.island) + ' - ' + n(SIEGE.island.bank) + ');',
          '  d = min(d, ' + rr(SIEGE.apron) + ' - ' + n(SIEGE.apron.bank) + ');',
          '  d = min(d, ' + rr(SIEGE.barbIsland) + ' - ' + n(SIEGE.barbIsland.bank) + ');',
          ...Object.values(SIEGE.towers).map(([x, z]) => '  d = min(d, length(p - vec2(' + n(x) + ',' + n(z) + ')) - ' + n(towerR) + ');'),
          ...Object.values(SIEGE.midTowers).map(([x, z]) => '  d = min(d, rrSD(p, vec2(' + n(x) + ',' + n(z) + '), vec2(' + n(SIEGE.midHx) + ',' + n(SIEGE.midHz) + '), 0.0));'),
          '  return d;',
          '}',
        ].join('\n');
        wm.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, U);
          sh.vertexShader = 'uniform float uT;\nvarying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            'vWP = transformed;',
            'transformed.y += 0.035 * sin(transformed.x * 0.55 + uT * 0.9) * sin(transformed.z * 0.47 - uT * 0.7) + 0.02 * sin(transformed.x * 0.21 - transformed.z * 0.33 + uT * 0.5);',
          ].join('\n'));
          sh.fragmentShader = 'uniform vec3 uLamp[' + LAMPS + '];\nuniform float uNight;\nuniform vec3 uTorch;\nuniform float uT;\nuniform vec3 uShallow;\nuniform vec3 uDeep;\nuniform vec3 uLight;\nuniform vec3 uFoam;\nuniform vec3 uSpark;\nuniform vec3 uGold;\nuniform vec3 uSkyR;\nuniform vec3 uSkyH;\nuniform float uDayW;\nvarying vec3 vWP;\n' + edgeFn + '\n' + sh.fragmentShader
            .replace('#include <color_fragment>', [
              '#include <color_fragment>',
              'vec2 p = vWP.xz;',
              'float wd = waterEdge(p);',
              'vec3 wc = mix(uShallow, uDeep, smoothstep(0.6, 5.5, wd));',
              // soft ripple bands drifting across, stepped so they read as low-poly
              // thin wandering ripple lines drifting across, two sets crossing, broken into dashes
              'float r1 = sin(p.y * 0.95 + p.x * 0.12 + 1.6 * sin(p.x * 0.19 + uT * 0.21) - uT * 0.55);',
              'float r2 = sin(p.x * 0.85 - p.y * 0.1 + 1.4 * sin(p.y * 0.17 - uT * 0.17) + uT * 0.45);',
              'float dash1 = smoothstep(0.55, 0.85, sin(p.x * 0.47 + p.y * 0.07 + uT * 0.3));',
              'float dash2 = smoothstep(0.55, 0.85, sin(p.y * 0.41 - p.x * 0.05 - uT * 0.25));',
              'float band = max(smoothstep(0.955, 0.99, r1) * dash1, smoothstep(0.96, 0.99, r2) * dash2);',
              'wc = mix(wc, uLight, 0.3 * band * uDayW);',
              // the pale edge, lapping in and out, and a faint second line a little way off the bank
              'float lap = 0.28 + 0.1 * sin(uT * 1.3 + p.x * 0.7 + p.y * 0.5);',
              'float edge = 1.0 - smoothstep(lap, lap + 0.1, wd);',
              'float ringD = 0.85 + 0.3 * sin(uT * 0.8 + p.x * 0.31 - p.y * 0.23);',
              'float ring = (1.0 - smoothstep(0.05, 0.11, abs(wd - ringD))) * 0.35;',
              // (the ring of ripples off the bank softens as the light goes, so the dusk water isn't dashed with white)
              'wc = mix(wc, uFoam, max(edge * (0.55 + 0.3 * uDayW), ring * (0.35 + 0.65 * uDayW)));',
              'diffuseColor.rgb = wc;',
            ].join('\n'))
            .replace('#include <emissivemap_fragment>', [
              '#include <emissivemap_fragment>',
              // a little sparkle: small glints that come and go, and the gold of the evening on the water
              'float sp = sin(p.x * 3.1 + uT * 2.3 + 2.0 * sin(p.y * 1.7)) * sin(p.y * 3.7 - uT * 1.9 + 2.0 * sin(p.x * 1.3));',
              'sp = smoothstep(0.986, 0.999, sp) * (1.0 - edge) * smoothstep(0.8, 2.0, wd);',
              // the far water mirrors the bright horizon (the gold of the sunset at dusk); looking down it stays dark
              'float fres = pow(1.0 - abs(normalize(vWP - cameraPosition).y), 5.0);',
              'totalEmissiveRadiance += uSpark * sp + uGold * (0.15 + 0.4 * band) + uSkyR + uSkyH * fres;',
              // each torch lies on the water as a broken, wavering streak of warm light drawn out toward the viewer
              'if (uNight > 0.01) {',
              '  vec3 vv = vWP - cameraPosition; vec2 rd = normalize(vv.xz); float er = -vv.y / max(length(vv.xz), 0.001);',
              '  float tl = 0.0;',
              '  for (int i = 0; i < ' + LAMPS + '; i++) {',
              '    vec3 L = uLamp[i]; vec2 d = L.xz - p; float al = dot(d, rd);',
              '    if (L.y < -50.0 || al < 0.3) continue;',
              '    float lat = abs(d.x * rd.y - d.y * rd.x) + 0.25 * sin(p.y * 2.3 + p.x * 1.7 + uT * 2.1);',
              '    float el = (L.y - vWP.y) / al;',
              '    float k = exp(-lat * lat / 0.22) * exp(-pow((er - el) / (0.3 * el + 0.04), 2.0));',
              '    tl += k * (0.45 + 0.55 * smoothstep(-0.2, 0.6, sin(p.y * 3.1 + p.x * 0.9 - uT * 1.6)));',
              '  }',
              '  totalEmissiveRadiance += uTorch * min(tl, 1.4) * 0.55 * uNight * (1.0 - edge);',
              '}',
              // a glitter path where the water mirrors the sun (strongest low in the evening)
              '#ifdef SKY_FOG',
              'vec3 wv = normalize(vWP - cameraPosition); vec3 wr = vec3(wv.x, -wv.y, wv.z);',
              'float gl = pow(max(dot(wr, uSunDir), 0.0), 90.0);',
              'totalEmissiveRadiance += uSpark * gl * (0.18 + 3.0 * sp + (0.25 + 0.75 * uDayW) * band);',
              '#endif',
            ].join('\n'));
        };
        const water = new THREE.Mesh(g, wm);
        water.frustumCulled = false;
        ctx.root.add(water);
        S.waterU = U;
        S.skyTint = new THREE.Color();
      }

      // ---------------------------------------------------------------- smoke
      // One instanced mesh of soft faceted puffs, each with its own colour and see-through-ness: the camp's cooking fires
      // (both days and through the night), the Lion guard's little fire by the ram's park (SIEGE.times.guard), the
      // ram's fire (SIEGE.times.raid: dark smoke from the roof as it catches, white steam as the buckets hit it, thin
      // grey after it's out) and any night fires newworks.js shares (ctx.siege.nightFires). The emitters are gathered
      // on the first frame, when every plug-in has shared what it built.
      {
        const g = ctx.jitterGeo(new THREE.IcosahedronGeometry(1, 0), 0.25, 31);
        const aA = new THREE.InstancedBufferAttribute(new Float32Array(SMOKE_MAX), 1);
        aA.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('aAlpha', aA);
        const m = keyed(new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, metalness: 0, transparent: true, depthWrite: false, emissive: lin(0x9a948a) }), 'land-smoke');
        m.onBeforeCompile = (sh) => {
          sh.vertexShader = 'attribute float aAlpha;\nvarying float vAlpha;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlpha = aAlpha;');
          sh.fragmentShader = 'varying float vAlpha;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vAlpha;');
        };
        const mesh = new THREE.InstancedMesh(g, m, SMOKE_MAX);
        for (let i = 0; i < SMOKE_MAX; i++) { mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); mesh.setColorAt(i, lin(C.smoke)); }
        mesh.count = 0;
        mesh.frustumCulled = false;
        mesh.renderOrder = 2;
        ctx.root.add(mesh);
        S.smoke = { mesh, aA, mat: m, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color(),
          cCook: lin(C.smoke), cDark: lin(0x5f5a55), cSteam: lin(0xf1efe9), cEmber: lin(0xff9a4a), emDay: lin(0x9a948a), emNight: lin(0x262a3c), list: null };
      }

      // ---------------------------------------------------------------- fireflies
      // The long night (SIEGE.times.night): a few dozen soft green-gold sparks drifting and blinking at the woods'
      // edges (by the north wood behind the postern, the east wood the raiders run past, the west wood), one draw of
      // points, everything worked out on the graphics card from the clock.
      {
        const pos = [], seed = [];
        const groups = [[-46, -40, -62, -6, 14], [44, 50, -62, 30, 18], [-38, 38, -76, -72, 12], [-60, -50, 26, 34, 5]];
        let k = 0;
        for (const [x0, x1, z0, z1, n] of groups) for (let i = 0; i < n; i++, k++) {
          const x = lerp(x0, x1, H(k, 1, 80)), z = lerp(z0, z1, H(k, 2, 80));
          pos.push(x, groundY(x, z) + 0.5 + 1.6 * H(k, 3, 80), z);
          seed.push(H(k, 4, 80));
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
        const U = { uT: { value: 0 }, uOn: { value: 0 }, uPx: { value: 800 } };
        const fm = new THREE.ShaderMaterial({
          uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          vertexShader: [
            'attribute float aSeed; uniform float uT; uniform float uOn; uniform float uPx; varying float vA;',
            'void main() {',
            '  vec3 p = position;',
            '  p.x += 1.4 * sin(uT * (0.21 + 0.2 * aSeed) + aSeed * 31.0);',
            '  p.z += 1.4 * cos(uT * (0.17 + 0.2 * aSeed) + aSeed * 17.0);',
            '  p.y += 0.45 * sin(uT * (0.5 + 0.3 * aSeed) + aSeed * 9.0);',
            '  float b = pow(max(0.0, sin(uT * (0.8 + 0.9 * aSeed) + aSeed * 40.0)), 4.0);',
            '  vA = uOn * (0.15 + 0.85 * b);',
            '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
            '  gl_Position = projectionMatrix * mv;',
            '  gl_PointSize = max(2.5, 0.8 * uPx / -mv.z) * step(0.004, vA);',
            '}',
          ].join('\n'),
          fragmentShader: [
            'varying float vA;',
            'void main() {',
            '  float d = length(gl_PointCoord - 0.5);',
            '  float a = 1.0 - smoothstep(0.0, 0.5, d), core = 1.0 - smoothstep(0.0, 0.14, d);',
            '  gl_FragColor = vec4(mix(vec3(0.62, 0.85, 0.22), vec3(0.95, 1.0, 0.7), core) * a * a * vA, 1.0);',
            '}',
          ].join('\n'),
        });
        const pts = new THREE.Points(g, fm);
        pts.frustumCulled = false;
        pts.visible = false;
        pts.renderOrder = 4;
        ctx.root.add(pts);
        S.flies = { pts, U };
      }

      // ---------------------------------------------------------------- the mist
      // One soft blanket over the whole field. Each corner of it rises out of the ground as the mist reaches it: on the
      // last evening it creeps out of the woods and up off the moat and spreads across the field (573-586), lies thick
      // over everything (586-596: everyone and the camp are put back under it), and at dawn it thins and breaks into
      // banks and is gone (0-14). Through the long night a low fog lies along the woods' edges only (so the raid and the
      // moat show), and at day two's dawn a light mist rises off the moat and the woods and is gone by 362 (mist2). Its
      // top heaves slowly. ctx.mistAt(t) and SIEGE.times drive it (see mistState below).
      {
        const step = 15, X0 = -135, X1 = 135, Z0 = -135, Z1 = 135;   // (integration: 15 m, not 13, for the budget)
        const nx = Math.round((X1 - X0) / step), nz = Math.round((Z1 - Z0) / step);
        const pos = [], aW = [], aMo = [], aN = [], aB = [], idx = [];
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
          const x = X0 + i * step + (i > 0 && i < nx ? (H(i, j, 40) - 0.5) * 5 : 0), z = Z0 + j * step + (j > 0 && j < nz ? (H(i, j, 41) - 0.5) * 5 : 0);
          pos.push(x, Math.max(groundY(x, z), M.level), z);
          // how far the mist must travel to get here: from the woods (and the far south), or up off the moat
          const fromWoods = Math.min(Math.max(0, x - WD.west), Math.max(0, WD.east - x), Math.max(0, z - WD.north), Math.max(0, 118 - z)) / 50;
          const fromMoat = Math.max(0, rrectSD(x, z, M)) / 30 + 0.12;
          aW.push(Math.min(1, fromWoods)); aMo.push(Math.min(1, fromMoat));
          aN.push(Math.sin(x * 0.071 + 0.4) * Math.sin(z * 0.083 + 1.1) * 0.7 + 0.3 * Math.sin(x * 0.19 - z * 0.13));
          // fade out toward the sheet's own edges
          const edge = Math.min(x - X0, X1 - x, z - Z0, Z1 - z);
          aB.push(sm(edge / 25));
        }
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
          const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
          // (integration) not where it would lie deep under the woods' canopy, unseen (the triangle budget)
          if (S.canopyDeep && [a, b, c, d].every((q) => S.canopyDeep(pos[q * 3], pos[q * 3 + 2]))) continue;
          idx.push(a, c, b, b, c, d);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('aW', new THREE.Float32BufferAttribute(aW, 1));
        g.setAttribute('aMo', new THREE.Float32BufferAttribute(aMo, 1));
        g.setAttribute('aN', new THREE.Float32BufferAttribute(aN, 1));
        g.setAttribute('aB', new THREE.Float32BufferAttribute(aB, 1));
        g.setIndex(idx);
        g.computeVertexNormals();
        // mist is soft: smooth shading (its normals point up), the banks shown by their outline and a gentle
        // brightening on the billows, not by facets
        const mm = keyed(new THREE.MeshStandardMaterial({ color: lin(0xe4ebf2), flatShading: false, roughness: 1, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'land-mist');
        // uMoatOff: 0 lets the mist rise off the moat too, 1 keeps it to the woods; uTopK scales its height
        const U = { uM: { value: 0 }, uL: { value: 0 }, uLift: { value: 0 }, uT: { value: 0 }, uAlpha: { value: 0.97 }, uMoatOff: { value: 0 }, uTopK: { value: 1 } };
        mm.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, U);
          sh.vertexShader = 'uniform float uM;\nuniform float uL;\nuniform float uLift;\nuniform float uT;\nuniform float uMoatOff;\nuniform float uTopK;\nattribute float aW;\nattribute float aMo;\nattribute float aN;\nattribute float aB;\nvarying float vMA;\nvarying float vMB;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            'float c;',
            'float aE = min(1.0, min(aW, aMo + uMoatOff));',
            // rolling in: it reaches each place in turn, from the woods and the moat toward the middle of the field
            'if (uLift < 0.5) c = smoothstep(0.0, 1.0, (uM * 2.35 - aE - 0.5 + 0.2 * aN) / 0.6);',   // (integration: a wide soft edge, so it rolls in without hard polygon edges; still whole at uM 1)
            // lifting at dawn: it thins and breaks into banks, the thinnest places clearing first
            'else c = smoothstep(0.0, 1.0, ((1.0 - uL) * 1.4 - 0.1 - 0.7 * (0.5 + 0.5 * aN)) / 0.25);',
            // (the heave turns a whole number of times per 600 s cycle, 10 and 7, so nothing jumps at the 600 to 0 seam)
            'float bill = sin(position.x * 0.085 + uT * 0.1047198 + aN * 2.0) * sin(position.z * 0.075 - uT * 0.0733038);',
            'float lump = 1.5 * bill + 0.8 * aN;',
            'float top = (5.6 + lump) * (1.0 - 0.45 * uL) * uTopK;',
            'transformed.y = position.y + mix(-0.35, top, c);',
            'vMA = c * aB;',
            'vMB = 0.5 + 0.5 * bill;',
          ].join('\n'));
          sh.fragmentShader = 'uniform float uAlpha;\nvarying float vMA;\nvarying float vMB;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.86 + 0.24 * vMB;\ndiffuseColor.a *= uAlpha * smoothstep(0.05, 0.85, vMA);');
        };
        const mesh = new THREE.Mesh(g, mm);
        mesh.frustumCulled = false;
        mesh.renderOrder = 3;
        mesh.visible = false;
        ctx.root.add(mesh);
        S.mist = { mesh, U, mat: mm, cDay: lin(0xdde3e9), cNight: lin(0x8c98ae), glow: lin(0x1a2236) };
      }

      // ---------------------------------------------------------------- crows
      S.crowsWanted = true;
      S.trees = trees;
      S.tapAt = -1e9;
      S.burstS = 1e9;
      // ?crowsAt=seconds starts the crows' tap moment at that clock time (for checking it in stepped shots)
      { const q = new URLSearchParams(location.search); if (q.has('crowsAt')) S.tapAt = Number(q.get('crowsAt')); }
      S.ctx = ctx;
      S.lin = lin;

      // the moat's label: on the water south-west of the bridge, and on the east side
      ctx.tag('moat', () => S.moatPosW || (S.moatPosW = new THREE.Vector3(-26, M.level, 0.5)), { r: 5 });
      ctx.tag('moat', () => S.moatPosE || (S.moatPosE = new THREE.Vector3(29, M.level, -34)), { r: 5 });
      if (window.CHARACTERS && window.CHARACTERS.crow) buildCrows(ctx);
    },

    update(t, dt, ctx) {
      if (!S.crows && S.crowsWanted && window.CHARACTERS && window.CHARACTERS.crow) buildCrows(ctx);
      const ct = ctx.cycle.t, day = ctx.light.day;
      // the gold of the evening (as the base warms the light) and how far into night
      const warm = sm(1 - Math.abs(day - 0.4) / 0.4) * (day < 1 ? 1 : 0) * (1 - 0.55 * ctx.light.dawn);

      // the moat
      {
        const U = S.waterU;
        U.uT.value = t;
        U.uSpark.value.setRGB(0.42, 0.42, 0.38).multiplyScalar(0.25 + 0.75 * day).lerp(S.gold || (S.gold = S.lin(0xffb860)), warm * 0.8);
        U.uGold.value.copy(S.gold).multiplyScalar(0.3 * warm);
        // the water mirrors a little of the sky overhead: more of it as the light goes, blue at dusk and night (the gold of
        // the sunset is on its ripples and in the far water, uGold and uSkyH)
        U.uSkyR.value.copy(ctx.scene.fog.color).lerp(S.skyBlue || (S.skyBlue = S.lin(0x3a5a8a)), 0.5 * (1 - day) + 0.4 * warm).multiplyScalar(0.03 + 0.1 * (1 - day))
          .lerp(S.duskTeal || (S.duskTeal = S.lin(0x2f7a80).multiplyScalar(0.16)), 0.85 * warm);   // a deep teal glow in the gold hour
        U.uDayW.value = sm((day - 0.5) / 0.4);
        // in the gold hour the water deepens to a dark bronze-green that carries the sunset's warmth, not a pale sheet
        if (!S.wDay) { S.wDay = [U.uShallow.value.clone(), U.uDeep.value.clone()]; S.wDusk = [S.lin(0x1c5a62), S.lin(0x0e3a52)]; S.wHor = S.lin(0xf2b86a); }
        U.uShallow.value.copy(S.wDay[0]).lerp(S.wDusk[0], 0.75 * warm);
        U.uDeep.value.copy(S.wDay[1]).lerp(S.wDusk[1], 0.75 * warm);
        U.uSkyH.value.copy(S.wHor).multiplyScalar(0.3 * warm);
      }

      // the first frame: every plug-in has placed its lamps and shared its fires
      if (!S.found) { S.found = true; gather(ctx); }
      // the torches on the moat: as the base's lamps, on from dusk until the morning
      S.waterU.uNight.value = sm((0.75 - day) / 0.4);

      // smoke: puffs rise from each fire, swell, drift downwind and thin away
      {
        const K = S.smoke, wd = ctx.wind.dir, night = 1 - sm(day / 0.6);
        K.mat.emissive.copy(K.emNight).lerp(K.emDay, sm(day / 0.8));
        let n = 0;
        for (const E of K.list) {
          const w = E.w(ct, day);
          if (w <= 0.001) continue;
          for (let k = 0; k < E.n; k++) {
            const u = ((ct / E.period + k / E.n + E.ph) % 1 + 1) % 1;
            const rise = u * E.rise * (0.6 + 0.4 * w), drift = (u * u * 6 + u * 1.2) * (0.7 + 0.3 * ctx.wind.strength) * E.drift;
            const sc = E.size * (0.4 + 1.05 * u) * sm(u / 0.12) * (1 - sm((u - 0.5) / 0.5)) * (0.55 + 0.45 * w);
            if (sc < 0.01) continue;
            K.p.set(E.x + wd.x * drift + 0.3 * Math.sin(u * 7 + E.ph * 9), E.y + rise, E.z + wd.z * drift + 0.3 * Math.cos(u * 5 + k));
            K.q.setFromEuler(K.e.set(u * 1.3 + k, u * 2.1 + E.ph * 5, 0));
            K.s.set(sc, sc * 0.85, sc);
            K.mesh.setMatrixAt(n, K.m4.compose(K.p, K.q, K.s));
            E.col(ct, u, K.c);
            // the firelight on the smoke just over a fire at night
            K.c.lerp(K.cEmber, 0.45 * night * Math.pow(1 - u, 4));
            K.mesh.setColorAt(n, K.c);
            K.aA.setX(n, E.alpha * w * (1 - 0.3 * u));
            if (++n >= SMOKE_MAX) break;
          }
          if (n >= SMOKE_MAX) break;
        }
        K.mesh.count = n;
        K.mesh.instanceMatrix.needsUpdate = true;
        if (K.mesh.instanceColor) K.mesh.instanceColor.needsUpdate = true;
        K.aA.needsUpdate = true;
      }

      // fireflies, through the long night only
      {
        const F = S.flies, N = SIEGE_T.night;
        const on = sm((ct - (N[0] + 6)) / 12) * (1 - sm((ct - (N[1] - 14)) / 10));
        F.pts.visible = on > 0.002;
        F.U.uOn.value = on;
        F.U.uT.value = ct;
        F.U.uPx.value = ctx.renderer.domElement.height / (2 * Math.tan(ctx.camera.fov * Math.PI / 360));
      }

      // the mist
      {
        const K = S.mist, st = mistState(ct, ctx.mistAt(t));
        K.mesh.visible = st.vis;
        K.U.uM.value = st.m;
        K.U.uL.value = st.L;
        K.U.uLift.value = st.lift;
        K.U.uTopK.value = st.top;
        K.U.uMoatOff.value = st.moatOff;
        K.U.uAlpha.value = st.alpha;
        K.U.uT.value = ct;
        K.mat.color.copy(K.cNight).lerp(K.cDay, sm(day / 0.7));
        K.mat.emissive.copy(K.glow).multiplyScalar(1 - sm(day / 0.5));
        // under the full mist nothing low can be seen: the flowers and the trunks needn't be drawn
        S.flowers.visible = !st.hidden;
        S.trunkMesh.visible = !st.hidden;
      }

      if (S.crows) updateCrows(t, ct, ctx);
    },
  });

  // ------------------------------------------------------------------ the mist's schedule
  // From SIEGE.times (finalMist, mist2, night) and the base's ctx.mistAt (m): which way the blanket moves (rolling in,
  // or lifting at dawn), how far, how high, how thick, and whether it rises off the moat too.
  const MS = { vis: false, m: 0, L: 0, lift: 0, top: 1, moatOff: 0, alpha: 0.97, hidden: false };
  function mistState(ct, m) {
    const T = SIEGE_T, FM = T.finalMist, M2 = T.mist2, N = T.night;
    MS.hidden = false; MS.top = 1; MS.moatOff = 0; MS.alpha = 0.97; MS.L = 0; MS.lift = 0;
    if (ct < FM.lifted + 4) {
      // day one's dawn: the mist (0.8 at first light) thins and breaks into banks, gone by 14
      MS.lift = 1; MS.L = sm(ct / (FM.lifted - 0.5)); MS.m = m; MS.alpha = 0.88; MS.vis = MS.L < 0.97;
    } else if (ct >= FM.thin[0]) {
      // the end of the final night: still whole, thinning toward day one's dawn (the same state as at 0)
      MS.lift = 1; MS.L = 0; MS.m = m; MS.alpha = 0.97 - 0.09 * sm((ct - FM.thin[0]) / (FM.thin[1] - FM.thin[0])); MS.vis = true;
    } else if (ct >= FM.rollIn[0] - 1) {
      // the final mist rolls in from the woods and off the moat and covers everything (mistFull)
      MS.m = m; MS.vis = m > 0.002; MS.hidden = m > 0.97;
    } else {
      // the long night's low fog at the woods' edges, and day two's light dawn mist off the moat
      const nf = 0.31 * sm((ct - (N[0] - 8)) / 16) * (1 - sm((ct - (M2.rise[0] - 4)) / 10));
      const m2 = 1.2 * m;
      const w = m2 / (m2 + nf + 1e-6);
      MS.m = Math.max(nf, m2);
      MS.top = lerp(0.3, 0.45, w);
      MS.moatOff = 1 - w;
      MS.alpha = lerp(0.55, 0.62, w);
      MS.vis = MS.m > 0.12;
    }
    return MS;
  }

  // On the first frame: the lamps near the water (for the torches' reflections), and the fires to smoke.
  function gather(ctx) {
    const { SIEGE } = ctx, M = SIEGE.moat, T = SIEGE_T;
    const rrSD = (x, z) => {
      const cx = (M.x0 + M.x1) / 2, cz = (M.z0 + M.z1) / 2, hx = (M.x1 - M.x0) / 2 - M.r, hz = (M.z1 - M.z0) / 2 - M.r;
      const qx = Math.abs(x - cx) - hx, qz = Math.abs(z - cz) - hz;
      return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - M.r;
    };
    // lamps over or by the water, not in the courtyard (the walls hide those), south ones first (the camera's side)
    const lamps = (ctx.lanterns || []).map((L) => L.pos).filter((p) => rrSD(p.x, p.z) < 4 && !(Math.abs(p.x) < 16.5 && p.z < -13 && p.z > -46.5))
      .sort((a, b) => b.z - a.z).slice(0, LAMPS);
    lamps.forEach((p, i) => S.waterU.uLamp.value[i].copy(p));

    const K = S.smoke, list = [];
    const sw = ctx.siege && ctx.siege.camp && ctx.siege.camp.fires;
    const fires = (sw && sw.length ? sw : FIRES).slice(0, 6);
    const cookCol = (ct, u, out) => out.copy(K.cCook);
    // the cooking fires: all day both days, lower through the night
    fires.forEach(([x, z], f) => list.push({ x, z, y: ctx.groundY(x, z) + 0.9, n: 5, period: 6, ph: f * 0.37, rise: 6.5, drift: 1, size: 1, alpha: 0.3,
      w: (ct, day) => 0.55 + 0.45 * sm((day - 0.2) / 0.5), col: cookCol }));
    // newworks.js may share the camp's night fires: [[x, z], ...] or [{ x, z }, ...], lit over duskPause.campFiresLit
    const nf = ctx.siege && (ctx.siege.nightFires || (ctx.siege.camp && ctx.siege.camp.nightFires));
    if (nf && nf.length) nf.slice(0, 6).forEach((F, f) => {
      const x = F.x !== undefined ? F.x : F[0], z = F.z !== undefined ? F.z : F[1];
      const lit = T.duskPause.campFiresLit[0] + 2 * f;
      list.push({ x, z, y: ctx.groundY(x, z) + 0.8, n: 3, period: 5.5, ph: 0.2 + f * 0.29, rise: 5, drift: 0.9, size: 0.8, alpha: 0.26,
        w: (ct) => sm((ct - lit) / 4) * (1 - sm((ct - (T.dawn2End - 6)) / 8)), col: cookCol });
    });
    // the Lion guard's little fire by the ram's park: lit at dusk, burning low by morning, left to go out as he
    // walks back to the camp
    {
      const [x, z] = SIEGE.guardFire, G = T.guard;
      list.push({ x, z, y: ctx.groundY(x, z) + 0.6, n: 3, period: 5, ph: 0.61, rise: 4.5, drift: 0.8, size: 0.6, alpha: 0.28,
        w: (ct) => sm((ct - G.fireLit) / 3) * (1 - sm((ct - G.backToCamp[0]) / 12)), col: cookCol });
    }
    // the ram's fire on its roof at the park: dark smoke as the bundle catches and the flames grow, white steam as the
    // buckets hit it, thinning grey once it's beaten out, gone by the end of raid.smoke
    {
      const R = T.raid, [x, z] = SIEGE.ramPark;
      const y = ctx.groundY(x, z) + 3.1;
      const steam = (ct) => sm((ct - R.buckets[0]) / 1.5) * (1 - sm((ct - (R.fireOut + 1)) / 4));
      list.push({ x, z, y, n: 10, period: 4.2, ph: 0.13, rise: 8, drift: 1.1, size: 1.25, alpha: 0.5,
        w: (ct) => sm((ct - (R.lit + 0.4)) / (R.fireGrows[1] - R.lit)) * (1 - 0.55 * sm((ct - R.fireOut) / 3)) * (1 - sm((ct - (R.smoke[1] - 8)) / 8)),
        col: (ct, u, out) => out.copy(K.cDark).lerp(K.cCook, 0.35 * u + 0.4 * sm((ct - R.fireOut) / 4)).lerp(K.cSteam, 0.8 * steam(ct)) });
    }
    K.list = list;
  }

  // ------------------------------------------------------------------ crows
  // CHARACTERS.crow (approved), all on one rig and one draw. Shown at twice life size so they read from across the
  // room. Two little groups circle over the north and west woods by day and drop into the trees at dusk; a flock
  // perches on the crowns in the east wood and, when tapped, bursts up, wheels round once and settles again.
  function buildCrows(ctx) {
    const { THREE, SIEGE } = ctx;
    const CR = window.CHARACTERS.crow;
    const rig = ctx.kit.makeRig();
    const list = [];
    for (let i = 0; i < 12; i++) list.push(CR.make(ctx.kit, rig, {}));
    window.Blocky.finish(rig, ctx.root);
    S.crowRig = rig;
    const trees = S.trees;
    const nearest = (x, z, skip) => {
      let best = null, bd = 1e9;
      for (const tr of trees) { if (tr.crowns.length < 2 || (skip && skip.includes(tr))) continue; const d = Math.hypot(tr.x - x, tr.z - z); if (d < bd) { bd = d; best = tr; } }
      return best;
    };
    // where a crown's surface is under (x, z): a ray dropped onto the crown itself
    const ray = new THREE.Raycaster(), probe = new THREE.Mesh(S.crownGeo, new THREE.MeshBasicMaterial());
    const surfaceOf = (c, x, z) => {
      probe.position.set(c.x, c.y, c.z); probe.rotation.set(0, c.rot, 0); probe.scale.set(c.sx, c.sy, c.sz);
      probe.updateMatrixWorld(true);
      ray.set(new THREE.Vector3(x, c.y + 3 * c.sy + 5, z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(probe, false)[0];
      return hit ? hit.point.y : c.y + 1.7 * c.sy;
    };
    // circling groups: 3 over the north woods, 3 over the west woods
    // (n: whole laps per 600 s cycle, so nothing jumps at the seam)
    const circles = [
      { cx: -16, cz: -100, R: 13, h: 24, n: 53, dir: 1, count: 3, first: 0 },
      { cx: -74, cz: -32, R: 11, h: 21, n: 60, dir: -1, count: 2, first: 3 },
    ];
    const flyers = [];
    circles.forEach((C0, gi) => {
      const tr = nearest(C0.cx, C0.cz);
      C0.cx = tr.x; C0.cz = tr.z;
      C0.roost = { x: tr.x, y: tr.crowns[0].y + tr.crowns[0].sy * 1.1, z: tr.z };
      C0.ground = ctx.groundY(tr.x, tr.z);
      for (let k = 0; k < C0.count; k++) flyers.push({ c: list[C0.first + k], C: C0, k, seed: C0.first + k + 0.5 });
    });
    // the east flock: seven on the tops of three trees near the edge of the east wood
    const flock = [], used = [];
    const centre = [61, -16];
    for (let k = 0; k < 3; k++) {
      const tr = nearest(centre[0] + k * 3, centre[1] + k * 5, used);
      used.push(tr);
    }
    for (let i = 0; i < 7; i++) {
      const tr = used[i % 3], c = tr.crowns[0];
      const a = i * 2.4 + 0.5, rr = c.sx * 0.3 * (i < 3 ? 0.25 : 1);
      const x = c.x + Math.sin(a) * rr, z = c.z + Math.cos(a) * rr;
      const y = surfaceOf(c, x, z) - 0.04;
      flock.push({ c: list[5 + i], x, y, z, yaw: a + Math.PI / 2 + (i % 2 ? 0.4 : -0.3), seed: i + 1.3, delay: (i * 0.137 + (i % 3) * 0.11) % 0.7, loop: { R: 7 + (i % 3) * 2.2, H: 9 + (i % 4) * 1.8, th: i * 0.8, dur: 6.2 + (i % 3) * 0.5 } });
    }
    // the big hits: the flock bursts up a moment after each stone that breaks something lands (and T3's first shot)
    const bursts = SIEGE.times.treb.filter((h) => h.damage || h.engine === 't3').map((h) => h.impact + 0.25).sort((a, b) => a - b);
    S.crows = { list, flyers, circles, flock, bursts, pos: new THREE.Vector3(), tagPos: new THREE.Vector3(), q: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, pose: null } };
    for (const c of list) c.scale = 2.0;
    const fl = flock[0];
    S.crows.tagPos.set(fl.x, fl.y + 0.4, fl.z);
    ctx.tag('crows', () => S.crows.tagPos, {
      r: 2.5,
      onTap(now) {
        if (now - S.tapAt < BURST || S.flockAsleep || S.burstS < BURST) return;   // already up, or roosting for the night
        S.tapAt = now;
        ctx.sound.play('wings', fl.x, fl.y, fl.z);
      },
    });
    S.crows.northPos = new THREE.Vector3();
    ctx.tag('crows', () => S.crows.northPos, { r: 3 });
  }

  // a flight loop for the tapped flock: out of the perch, up and round once, back to the same perch (offsets from it)
  function loopAt(L, tau, out) {
    const th = L.th + TAU * tau;
    const e = sm(tau);
    out.x = L.R * (Math.cos(th) - Math.cos(L.th)) * Math.sin(Math.PI * Math.min(1, tau * 1.15));
    out.z = L.R * (Math.sin(th) - Math.sin(L.th)) * Math.sin(Math.PI * Math.min(1, tau * 1.15));
    out.y = L.H * Math.pow(Math.sin(Math.PI * tau), 0.8) * (1 - 0.1 * e);
    return out;
  }
  const _a = { x: 0, y: 0, z: 0 }, _b = { x: 0, y: 0, z: 0 }, HIDE = { hide: true };

  function updateCrows(t, ct, ctx) {
    const K = S.crows, CR = window.CHARACTERS.crow, A = CR.anim, q = K.q;
    // Each day the circling crows are up once the dawn mist thins (day one 4 → 14 s, day two 342 → 352) until the
    // gold of the evening (they drop into their roost tree 226 → 234 and 574 → 582). The flock hops down into its
    // crowns at dusk (228 → 233, 576 → 581) and up again at dawn (4 → 8, 343 → 347). Through the night every crow is
    // roosting, and the crows' mesh isn't drawn.
    const p = ct;
    const day = (a, b) => sm((p - a) / 10) * (1 - sm((p - b) / 8));
    // (integration: on day two they go to roost a little before the gold, 554 → 562, as crows do before sunset; their
    // mesh is then off before the triumph, for the triangle budget)
    const up = p < 300 ? day(4, 226) : day(342, 554);
    const hop = (a, b) => 1 - sm((p - a) / 4) * (1 - sm((p - b) / 5));
    const asleep = p < 300 ? hop(4, 228) : hop(343, 556);
    S.flockAsleep = asleep > 0.02;
    // the flock's burst: the latest big hit (cycle time), unless a tap moment was already in the air when it came
    let sB = 1e9;
    for (const b of K.bursts) if (b <= p) sB = p - b;
    const tapS = t - S.tapAt, burstWall = t - sB;
    const useTap = tapS >= 0 && tapS < BURST && !(sB < BURST && S.tapAt > burstWall);
    const u0 = useTap ? tapS : sB < BURST && !(S.tapAt <= burstWall && burstWall - S.tapAt < BURST) ? sB : 1e9;
    S.burstS = useTap ? 1e9 : sB;
    S.crowRig.mesh.visible = up > 0.001 || asleep < 0.999 || u0 < BURST;
    for (const F of K.flyers) {
      const C = F.C, c = F.c;
      if (up <= 0.001) { c.set(HIDE); continue; }
      const w = C.dir * TAU * C.n / CYC;   // laps per cycle: no jump at the seam
      const ang = ct * w + F.k * 2.1 + F.seed * 0.3;
      const R = C.R * (0.85 + 0.15 * Math.sin(ct * 0.21 + F.k)) * sm(up / 0.6 + 0.0) ;
      const hy = C.ground + C.h + 2.5 * Math.sin(ct * TAU / 30 + F.k * 1.7);
      const y = lerp(C.roost.y, hy, sm(up));
      q.x = C.cx + Math.cos(ang) * R; q.z = C.cz + Math.sin(ang) * R; q.y = y;
      // heading: along the circle
      q.yaw = Math.atan2(-Math.sin(ang) * C.dir, Math.cos(ang) * C.dir);
      q.pitch = 0;
      // glide most of the time, a few flaps every few seconds; banked into the turn
      const flapW = 0.5 + 0.5 * Math.sin(ct * TAU / 6 + F.seed * 2.3);
      const pose = A.mix(A.glide(t, F.seed), A.flap(t, F.seed), sm((flapW - 0.55) / 0.2) * up + (1 - up) * 0.8);
      pose.roll += -0.35 * C.dir * sm(up);
      q.pose = pose;
      c.scale = 2.0 * sm(up / 0.12);
      c.set(q);
    }
    {
      const n = K.flyers[1].c.root.position;
      K.northPos.set(n.x, n.y + 0.5, n.z);
    }
    // the east flock: perched (looking about), or bursting up (a big hit, or the tap moment): lift off, wheel round,
    // glide back and settle
    for (const F of K.flock) {
      const c = F.c, s = u0 - F.delay, L = F.loop;
      q.x = F.x; q.y = F.y; q.z = F.z; q.yaw = F.yaw; q.pitch = 0;
      if (s < 0 || s > 1.4 + L.dur + 1.6) {
        q.pose = A.perch(t, F.seed);
        // roosting: a little hop down into the leaves (and back up at dawn)
        if (asleep > 0) {
          q.y -= 1.1 * sm(asleep) - 0.35 * Math.sin(Math.PI * Math.min(1, asleep * 1.6));
          if (asleep > 0.85) { c.scale = 2.0 * (1 - sm((asleep - 0.85) / 0.15)); if (c.scale < 0.01) { c.set(HIDE); continue; } }
          else c.scale = 2.0;
        } else c.scale = 2.0;
      } else if (s < 1.4) {
        q.pose = A.liftoff(s / 1.4, F.seed);
        // turn toward the loop's heading as it springs up
        loopAt(L, 0.01, _a);
        const hy = Math.atan2(_a.x, _a.z);
        q.yaw = F.yaw + Math.atan2(Math.sin(hy - F.yaw), Math.cos(hy - F.yaw)) * sm(s / 1.0);
      } else if (s < 1.4 + L.dur) {
        const tau = (s - 1.4) / L.dur;
        loopAt(L, tau, _a); loopAt(L, Math.min(1, tau + 0.01), _b);
        q.x += _a.x; q.y += _a.y; q.z += _a.z;
        const dx = _b.x - _a.x, dz = _b.z - _a.z, dy = _b.y - _a.y;
        if (dx * dx + dz * dz > 1e-8) q.yaw = Math.atan2(dx, dz);
        q.pitch = -Math.atan2(dy, Math.hypot(dx, dz)) * 0.6;
        const pose = A.mix(A.flap(t, F.seed), A.glide(t, F.seed), sm((tau - 0.35) / 0.2) * (1 - sm((tau - 0.8) / 0.15)));
        pose.y += CR.liftY(1);
        pose.roll += 0.4 * Math.sin(Math.PI * tau);
        q.pose = pose;
      } else {
        // settle: the lift-off played backwards brings it down onto its perch
        const v = (s - 1.4 - L.dur) / 1.6;
        q.yaw = F.yaw;
        q.pose = A.mix(A.liftoff(1 - v, F.seed), A.perch(t, F.seed), sm((v - 0.7) / 0.3));
      }
      c.set(q);
    }
  }
})();
