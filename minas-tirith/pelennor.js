// pelennor.js: the land and the water round Minas Tirith (DESIGN.md 1, 2, 4, 7; research.md 3; BRIEF.md). Every
// place and time comes from the base's MT block (ctx.MT, MT.times), the source of truth.
//   - Anduin: the water exactly at ctx.WATER.level over the base's channel (flat-shaded, a pale edge, ripples that flow
//     downstream, a little sparkle, red-dark in the Darkness and gold at dusk), its banks dressed with a smooth muddy
//     edge (the base's 4 m grid left the waterline saw-toothed), reeds, willows. Far upstream in the north-east, where
//     the base's grid is coarse, the water rises gently over a shallow rapid (foam where it drops).
//   - The Harlond: the stone quay along MT.harlond.quay (deck 6 m deep at MT.harlond.top, a cobbled ramp behind it,
//     registered as a walking surface), bollards, stone steps down to the water at its north end, two wooden jetties
//     with a rowing boat each (clear of the ships' way and their berths).
//   - The Pelennor: two farmsteads that stand and three burned by the enemy (blackened timbers, no people), orchards in
//     blossom (mid-March), hedges, scattered trees, all kept clear of the battle (see clear()).
//   - The Rammas Echor: a long low wall round the fields along MT.rammas, partly ruined, broken at the breach in the
//     north (rubble either side, the way clear for the Riders), gaps where the roads and the flight east cross it,
//     towers at the causeway's gate.
//   - Mindolluin: cliffs of grey rock, dark pines on its lower slopes, snow on its top (faintly pale in the Darkness).
//   - Smoke: the Darkness's brown banks over the mountain and the far fields (0 until the dawn: torn away north-west by
//     the wind from the sea, the south-east ones first, MT.times.darknessBreaks), rolling back from the east at the end
//     (finalSmoke) with low banks over the field (thick under smokeFull, hiding the reset); columns from the fire
//     trenches (MT.trench; until trenchesDie, relit under the smoke), the first circle's burning roofs (roofsAlight ..
//     roofsOut, then thin; ctx.city.fires if city.js shares them), the engines the Riders fire (enginesBurn) and the
//     siege towers (siegeTowers.burn).
//   - Birds: crows perched on the burned farms and the Rammas in the Darkness, flying up at the horns, wheeling over the
//     field all day, back to their perches at sunset; gulls resting at the Harlond, lifting when the black sails are seen
//     (MT.times.shipsSeen), following the first ship up the river, settling again in the afternoon.
// Labels: pelennor, rammas, causeway, anduin, harlond, mindolluin, heroHill, crows (tap: the perched ones burst up and
// wheel round once), gulls (tap: a resting gull takes off, circles and comes back). Everything moving is a pure function
// of the cycle time (wobbles of the clock), allocation-free per frame; the state at 599.9 matches 0.
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const sm = (x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (p) => { const c = clamp01(p); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; };
  const CYC = 600;
  const SMOKE_MAX = 200;
  const BIRDS = 26;

  const S = {};   // everything update() needs

  window.Scene.register({
    name: 'pelennor',

    init(ctx) {
      const { THREE, MT, C } = ctx;
      const T = MT.times;
      const lin = ctx.lin, hash = ctx.hash, groundY = ctx.groundY, mountainY = ctx.mountainY;
      const H = (x, z, s) => hash(Math.round(x * 100) / 100, 0.5, Math.round(z * 100) / 100, s);
      const WL = ctx.WATER.level, HALF = MT.river.half;
      const RIVER = MT.paths.river;
      S.MT = MT; S.T = T;

      // ---------------------------------------------------------------- the terrain as drawn
      // The base draws its ground as a grid of flat triangles; between the grid's points that surface is below or above
      // groundY by a little. Everything laid on the ground (the banks, the scorched earth, the ramp) uses the drawn
      // surface's height, meshY, so it never sinks into the grid or floats off it.
      let meshY = groundY;
      if (ctx.groundMesh) {
        const P = ctx.groundMesh.geometry.attributes.position;
        const xm = new Map(), zm = new Map(), xs = [], zs = [];
        for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (!xm.has(x)) { xm.set(x, 1); xs.push(x); } if (!zm.has(z)) { zm.set(z, 1); zs.push(z); } }
        xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
        const NX = xs.length, ix = new Map(xs.map((x, i) => [x, i])), iz = new Map(zs.map((z, i) => [z, i]));
        const HH = new Float32Array(NX * zs.length);
        for (let i = 0; i < P.count; i++) HH[iz.get(P.getZ(i)) * NX + ix.get(P.getX(i))] = P.getY(i);
        const bs = (A, v) => { let lo = 0, hi = A.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (A[m] <= v) lo = m; else hi = m - 1; } return lo; };
        meshY = (x, z) => {
          if (x <= xs[0] || x >= xs[NX - 1] || z <= zs[0] || z >= zs[zs.length - 1]) return groundY(x, z);
          const i = bs(xs, x), j = bs(zs, z);
          const fx = (x - xs[i]) / (xs[i + 1] - xs[i]), fz = (z - zs[j]) / (zs[j + 1] - zs[j]);
          const a = HH[j * NX + i], b = HH[j * NX + i + 1], c = HH[(j + 1) * NX + i], d = HH[(j + 1) * NX + i + 1];
          return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
        };
      }
      const topY = (x, z) => Math.max(meshY(x, z), groundY(x, z));
      S.meshY = meshY;

      // ---------------------------------------------------------------- where things may stand
      // Everything this file puts on the field keeps clear of the battle: the city and the ground under its walls, the
      // fire trenches, the engines, the siege towers' lines, the camp, the host's places, the Haradrim's field and the
      // mûmakil, the Riders' gathering ground and every route anyone walks or rides (the charges wide), the places of
      // the great moments, the river's edge, the Harlond, the Rammas and its breach.
      const RECTS = [[MT.camp, 7], [MT.harad, 7], [MT.host.shields, 6], [MT.host.north, 6], [MT.host.south, 6], [MT.rohanGather, 6],
        [{ x0: MT.host.archers.x0, x1: MT.host.archers.x1, z0: MT.host.archers.z - 3, z1: MT.host.archers.z + 3 }, 6],
        [{ x0: -48, x1: 48, z0: -12, z1: 82 }, 0]];   // before the gate: Grond, its beasts, the trolls, the shields
      const ROUTES = [];
      for (const k in MT.paths) {
        if (k === 'river' || k === 'ships' || k === 'cityRoad') continue;
        const m = /^charge/.test(k) ? 15 : /^flee/.test(k) ? 11 : /^(causeway|northWay|southRoad)$/.test(k) ? 7 : 9;
        ROUTES.push([MT.paths[k], m]);
      }
      const PLACES = [MT.serpent, MT.fellBeast, MT.theodenFall, MT.snowmane, MT.eowyn, MT.merry, MT.meet];
      const inRect = (x, z, R, pad) => x > R.x0 - pad && x < R.x1 + pad && z > R.z0 - pad && z < R.z1 + pad;
      const QUAY = MT.harlond.quay;
      function clear(x, z, r) {
        const R = MT.cityR(x, z), th = MT.cityTh(x, z);
        if (R < 80 + r) return false;
        if (Math.abs(R - MT.trench.r) < 10 + r && Math.abs(th) < MT.trench.deg0 + 5) return false;
        for (const [ex, ez] of MT.engines) if (Math.hypot(x - ex, z - ez) < 17 + r) return false;
        for (const [R0, pad] of RECTS) if (inRect(x, z, R0, pad + r)) return false;
        for (const [mx, mz] of MT.mumakil) if (Math.hypot(x - mx, z - mz) < 20 + r) return false;
        for (const [px, pz] of PLACES) if (Math.hypot(x - px, z - pz) < 16 + r) return false;
        if (Math.hypot(x - MT.heroHill[0], z - MT.heroHill[1]) < 24 + r) return false;
        if (Math.hypot(x - MT.rammas.breach.at[0], z - MT.rammas.breach.at[1]) < 24 + r) return false;
        if (ctx.routeDist(RIVER, x, z) < HALF + 5 + r) return false;
        if (ctx.routeDist(QUAY, x, z) < 15 + r) return false;
        for (const [pts, m] of ROUTES) if (ctx.routeDist(pts, x, z) < m + r) return false;
        if (ctx.routeDist(MT.rammas.north, x, z) < 4 + r || ctx.routeDist(MT.rammas.south, x, z) < 4 + r) return false;
        if (mountainY(x, z) > groundY(x, z) - 0.01 && groundY(x, z) > 3) return false;   // on the mountain
        return true;
      }
      S.clear = clear;

      // ---------------------------------------------------------------- materials
      // Each gets a key of its own, so the base's haze compiles a program for each and none is shared with another
      // builder's material.
      const keyed = (m, key) => { m.userData.extraKey = key; m.customProgramCacheKey = () => key; return m; };
      const staticMat = keyed(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'pel-static');
      const snowMat = keyed(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0, emissive: new THREE.Color(0, 0, 0) }), 'pel-snow');
      const crownMat = keyed(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 }), 'pel-crowns');
      const orchardMat = keyed(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 }), 'pel-orchard');
      const pineMat = keyed(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 }), 'pel-pines');
      const trunkMat = keyed(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 }), 'pel-trunks');
      const reedMat = keyed(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), 'pel-reeds');
      // the crowns sway, each tree on its own phase (taken from where it stands)
      for (const [m, amp] of [[crownMat, 0.022], [orchardMat, 0.02], [pineMat, 0.012]]) {
        ctx.addWind(m, amp);
        const wc = m.onBeforeCompile;
        m.onBeforeCompile = (sh, r) => {
          wc.call(m, sh, r);
          sh.vertexShader = sh.vertexShader.split('transformed.x * 0.35').join('(transformed.x + instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23) * 0.35')
            .split('transformed.x * 0.3)').join('(transformed.x + instanceMatrix[3].z * 0.31) * 0.3)');
        };
      }
      ctx.addWind(reedMat, 0.12);

      // ---------------------------------------------------------------- the static builder
      // Everything that never moves goes into one vertex-coloured geometry (one draw once the base merges the world).
      const LC = new Map();
      const L = (hex) => { let c = LC.get(hex); if (!c) { c = lin(hex); LC.set(hex, c); } return c; };
      const SP = [], SCo = [];
      const vtx = (p, c, k) => { SP.push(p[0], p[1], p[2]); SCo.push(c.r * k, c.g * k, c.b * k); };
      const tri = (a, b, c, col, ka = 1, kb = 1, kc = 1) => { vtx(a, col, ka); vtx(b, col, kb); vtx(c, col, kc); };
      const quad = (a, b, c, d, col, ka = 1, kb = 1, kc = 1, kd = 1) => { tri(a, b, c, col, ka, kb, kc); tri(a, c, d, col, ka, kc, kd); };
      // a block over a footprint of four [x, z] corners (in order round it), from yb up to yt (numbers or 4 arrays);
      // the top in cTop, the sides in cSide darkening toward the foot; opt.noTop leaves the top open
      function block(F, yb, yt, cTop, cSide, opt) {
        const B = (i) => (typeof yb === 'number' ? yb : yb[i]), Tt = (i) => (typeof yt === 'number' ? yt : yt[i]);
        const P3 = (i, y) => [F[i][0], y, F[i][1]];
        if (!(opt && opt.noTop)) quad(P3(0, Tt(0)), P3(1, Tt(1)), P3(2, Tt(2)), P3(3, Tt(3)), cTop, opt && opt.kt ? opt.kt : 1, 1, 1, 1);
        const kb = opt && opt.kb !== undefined ? opt.kb : 0.68;
        const ct = opt && opt.sideTop;
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          if (ct) { vtx(P3(i, B(i)), cSide, kb); vtx(P3(j, B(j)), cSide, kb); vtx(P3(j, Tt(j)), ct, 1); vtx(P3(i, B(i)), cSide, kb); vtx(P3(j, Tt(j)), ct, 1); vtx(P3(i, Tt(i)), ct, 1); }
          else quad(P3(i, B(i)), P3(j, B(j)), P3(j, Tt(j)), P3(i, Tt(i)), cSide, kb, kb, 1, 1);
        }
      }
      // a rectangle's corners: centre, direction (unit dx, dz), half-length along it, half-width across
      const rect = (cx, cz, dx, dz, hl, hw) => [[cx - dx * hl + dz * hw, cz - dz * hl - dx * hw], [cx + dx * hl + dz * hw, cz + dz * hl - dx * hw], [cx + dx * hl - dz * hw, cz + dz * hl + dx * hw], [cx - dx * hl - dz * hw, cz - dz * hl + dx * hw]];
      // a gabled roof over a rectangle (ridge along its length), eaves at ye overhanging by o, ridge at yr
      function gable(cx, cz, dx, dz, hl, hw, ye, yr, col, o) {
        const E = rect(cx, cz, dx, dz, hl + o, hw + o), Rp = [[cx - dx * (hl + o), cz - dz * (hl + o)], [cx + dx * (hl + o), cz + dz * (hl + o)]];
        const e = (i) => [E[i][0], ye, E[i][1]], r = (i) => [Rp[i][0], yr, Rp[i][1]];
        quad(e(0), e(1), r(1), r(0), col, 0.85, 0.85, 1.05, 1.05);
        quad(e(3), r(0), r(1), e(2), col, 0.85, 1.05, 1.05, 0.85);
        tri(e(0), r(0), e(3), col, 0.7, 0.8, 0.7); tri(e(1), e(2), r(1), col, 0.7, 0.7, 0.8);
      }
      // a geometry (jittered blob or rock) appended through a matrix, each face coloured by colFn(ny) → [Color, k]
      const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();
      function addGeo(geo, m4, colFn, target) {
        const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, pts = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        const tp = target ? target.p : SP, tc = target ? target.c : SCo;
        for (let i = 0; i < p.count; i += 3) {
          for (let k = 0; k < 3; k++) { _v.fromBufferAttribute(p, i + k).applyMatrix4(m4); pts[k][0] = _v.x; pts[k][1] = _v.y; pts[k][2] = _v.z; }
          _e1.set(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]); _e2.set(pts[2][0] - pts[0][0], pts[2][1] - pts[0][1], pts[2][2] - pts[0][2]);
          _n.crossVectors(_e1, _e2).normalize();
          const [col, k] = colFn(Math.abs(_n.y) < 1 ? _n.y : 1, pts);
          for (let j = 0; j < 3; j++) { tp.push(pts[j][0], pts[j][1], pts[j][2]); tc.push(col.r * k, col.g * k, col.b * k); }
        }
      }
      const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V3 = new THREE.Vector3(), SC3 = new THREE.Vector3();
      const mtx = (x, y, z, rx, ry, rz, sx, sy, sz) => M4.compose(V3.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), SC3.set(sx, sy, sz));
      const ROCKG = [0, 1, 2].map((s) => ctx.jitterGeo(new THREE.DodecahedronGeometry(1, 0), 0.32, 40 + s));
      const BOXG = ctx.jitterGeo(new THREE.BoxGeometry(2, 2, 2).toNonIndexed(), 0.25, 47);
      const HAYG = ctx.jitterGeo(new THREE.OctahedronGeometry(1, 0), 0.15, 48);
      const CRAGG = (() => {
        const pos = [], n = 5, r0 = 1, r1 = 0.62, ph = 0.3;
        const P = (i, y, r) => [Math.sin(ph + i * TAU / n) * r, y, Math.cos(ph + i * TAU / n) * r];
        for (let i = 0; i < n; i++) { const a = P(i, -1, r0), b = P(i + 1, -1, r0), c = P(i + 1, 1, r1), d = P(i, 1, r1); pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
        for (let i = 1; i < n - 1; i++) pos.push(...P(0, 1, r1), ...P(i, 1, r1), ...P(i + 1, 1, r1));
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        return ctx.jitterGeo(g, 0.28, 49);
      })();

      // ================================================================ Anduin
      // The centreline sampled at most `step` metres apart, each sample with its normal (mitred at the line's corners,
      // so the offsets are the exact offset lines of each straight piece); the base's grid is 4 m near the field and
      // coarser out at the edges.
      const stepAt = (x, z) => (x > -150 && x < 128 && z < 170 ? 5 : x > -210 && z < 240 ? 8 : 12);
      const samples = [];
      {
        const N = RIVER.length;
        const nrm = [];
        for (let i = 0; i < N - 1; i++) { const dx = RIVER[i + 1][0] - RIVER[i][0], dz = RIVER[i + 1][1] - RIVER[i][1], l = Math.hypot(dx, dz); nrm.push([-dz / l, dx / l, dx / l, dz / l, l]); }
        let d = 0;
        const ext = 14;
        // a little beyond each end (the base's channel ends in a rounded basin)
        { const n = nrm[0]; samples.push({ x: RIVER[0][0] - n[2] * ext, z: RIVER[0][1] - n[3] * ext, nx: n[0], nz: n[1], sc: 1, d: -ext }); }
        for (let i = 0; i < N - 1; i++) {
          const n = nrm[i], [ax, az] = RIVER[i], cnt = Math.max(1, Math.ceil(n[4] / stepAt(ax + n[2] * n[4] / 2, az + n[3] * n[4] / 2)));
          for (let k = 0; k < cnt; k++) {
            const u = k / cnt;
            let nx = n[0], nz = n[1], sc = 1;
            if (k === 0 && i > 0) { const p = nrm[i - 1], mx = p[0] + n[0], mz = p[1] + n[1], ml = Math.hypot(mx, mz); nx = mx / ml; nz = mz / ml; sc = 1 / (nx * n[0] + nz * n[1]); }
            samples.push({ x: ax + n[2] * n[4] * u, z: az + n[3] * n[4] * u, nx, nz, sc, d: d + n[4] * u });
          }
          d += n[4];
        }
        { const n = nrm[N - 2], [ex, ez] = RIVER[N - 1]; samples.push({ x: ex, z: ez, nx: n[0], nz: n[1], sc: 1, d }); samples.push({ x: ex + n[2] * ext, z: ez + n[3] * ext, nx: n[0], nz: n[1], sc: 1, d: d + ext }); }
      }
      // The water's level along the river: exactly WATER.level wherever the base's grid carves the channel well (all the
      // field's reach, the Harlond and the ships' way); far upstream in the north-east and at the far southern end, where
      // the grid is coarse and its triangles rise over the water, the level climbs gently over them (a river slopes up
      // its course), and foam shows where it drops.
      {
        const raw = samples.map((s) => {
          let m = WL;
          for (let o = -(HALF - 3); o <= HALF - 3; o += 1.5) m = Math.max(m, meshY(s.x + s.nx * o * s.sc, s.z + s.nz * o * s.sc) + 0.14);
          return (s.x > -290 && s.z < 236) ? WL : m;
        });
        const lv = raw.map((_, i) => { let m = -1e9; for (let j = 0; j < samples.length; j++) if (Math.abs(samples[j].d - samples[i].d) <= 30) m = Math.max(m, raw[j]); return m; });
        samples.forEach((s, i) => { let a = 0, w = 0; for (let j = 0; j < samples.length; j++) { const dd = Math.abs(samples[j].d - s.d); if (dd <= 24) { const k = 1 - dd / 26; a += lv[j] * k; w += k; } } s.lv = (s.x > -290 && s.z < 236) ? WL : Math.max(WL, a / w); });
        samples.forEach((s, i) => { const a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)]; s.drop = Math.abs(b.lv - a.lv) / Math.max(1, b.d - a.d); });
      }
      S.riverSamples = samples;
      // the quay's footprint (for the banks: they stop where the quay's face stands)
      const quayA = (x, z) => {   // distance from the quay's face line, and whether (x, z) lies along it
        let best = 1e9, along = false;
        for (let i = 1; i < QUAY.length; i++) {
          const ax = QUAY[i - 1][0], az = QUAY[i - 1][1], ex = QUAY[i][0] - ax, ez = QUAY[i][1] - az, l2 = ex * ex + ez * ez;
          const u = ((x - ax) * ex + (z - az) * ez) / l2, uc = Math.max(0, Math.min(1, u));
          const dd = Math.hypot(x - ax - ex * uc, z - az - ez * uc);
          if (dd < best) { best = dd; along = (i > 1 || u > 0.02) && (i < QUAY.length - 1 || u < 0.98); }
        }
        return along ? best : 1e9;
      };

      // ---- the water
      {
        const LATS = [-(HALF + 1.2), -6, 6, HALF + 1.2], NL = LATS.length, EDGE = HALF - 0.37;
        const pos = [], aE = [], aA = [], aD = [], idx = [];
        samples.forEach((s) => {
          for (const lat of LATS) {
            pos.push(s.x + s.nx * lat * s.sc, s.lv, s.z + s.nz * lat * s.sc);
            aE.push(EDGE - Math.abs(lat)); aA.push(s.d); aD.push(Math.min(1, s.drop * 12));
          }
        });
        for (let i = 0; i < samples.length - 1; i++) for (let k = 0; k < NL - 1; k++) {
          const a = i * NL + k, b = a + 1, c = a + NL, d = c + 1;
          idx.push(a, b, c, b, d, c);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('aEdge', new THREE.Float32BufferAttribute(aE, 1));
        g.setAttribute('aAlong', new THREE.Float32BufferAttribute(aA, 1));
        g.setAttribute('aDrop', new THREE.Float32BufferAttribute(aD, 1));
        g.setIndex(idx);
        g.computeVertexNormals();
        const wm = keyed(new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide }), 'pel-water');
        const U = {
          uT: { value: 0 }, uShallow: { value: lin(0x5d8f8e) }, uDeep: { value: lin(0x3f6a70) }, uLight: { value: lin(0x86aea8) },
          uFoam: { value: lin(0xe2ebe4) }, uSpark: { value: new THREE.Color() }, uGold: { value: new THREE.Color() }, uSkyR: { value: new THREE.Color() }, uSkyH: { value: new THREE.Color() }, uDayW: { value: 1 },
        };
        wm.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, U);
          sh.vertexShader = 'uniform float uT;\nattribute float aEdge;\nattribute float aAlong;\nattribute float aDrop;\nvarying float vEdge;\nvarying float vAlong;\nvarying float vDrop;\nvarying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            'vEdge = aEdge; vAlong = aAlong; vDrop = aDrop; vWP = transformed;',
            // a gentle heave of the facets (the edges keep still, so the banks never show a gap)
            'float hv = smoothstep(0.5, 3.0, aEdge);',
            'transformed.y += hv * (0.05 * sin(transformed.x * 0.31 + uT * 0.8) * sin(transformed.z * 0.27 - uT * 0.65) + 0.03 * sin(aAlong * 0.21 + uT * 1.1));',
          ].join('\n'));
          sh.fragmentShader = 'uniform float uT;\nuniform vec3 uShallow;\nuniform vec3 uDeep;\nuniform vec3 uLight;\nuniform vec3 uFoam;\nuniform vec3 uSpark;\nuniform vec3 uGold;\nuniform vec3 uSkyR;\nuniform vec3 uSkyH;\nuniform float uDayW;\nvarying float vEdge;\nvarying float vAlong;\nvarying float vDrop;\nvarying vec3 vWP;\n' + sh.fragmentShader
            .replace('#include <color_fragment>', [
              '#include <color_fragment>',
              'float wd = vEdge;',
              'vec3 wc = mix(uShallow, uDeep, smoothstep(1.0, 9.0, wd));',
              // ripple lines that flow downstream (Anduin runs south: toward smaller vAlong), two sets, broken into dashes
              'float lat = vWP.x * 0.0 + wd;',
              'float r1 = sin(vAlong * 0.42 + 1.1 * sin(wd * 0.21 + vAlong * 0.03) + uT * 1.1);',
              'float r2 = sin(vAlong * 0.29 - wd * 0.12 + 0.9 * sin(vAlong * 0.07 - uT * 0.2) + uT * 0.8);',
              'float dash1 = smoothstep(0.35, 0.8, sin(wd * 0.35 + vAlong * 0.02 + uT * 0.3));',
              'float dash2 = smoothstep(0.35, 0.8, sin(wd * 0.27 - vAlong * 0.03 + uT * 0.45));',
              'float band = max(smoothstep(0.965, 0.993, r1) * dash1, smoothstep(0.97, 0.995, r2) * dash2);',
              'wc = mix(wc, uLight, 0.2 * band * (0.3 + 0.7 * uDayW));',
              // the pale edge, lapping in and out, and a faint line of ripples a little way off the bank
              'float lap = 0.35 + 0.15 * sin(uT * 1.2 + vAlong * 0.6);',
              'float edge = 1.0 - smoothstep(lap, lap + 0.18, wd);',
              'float ringD = 1.1 + 0.35 * sin(uT * 0.7 + vAlong * 0.31);',
              'float ring = (1.0 - smoothstep(0.06, 0.14, abs(wd - ringD))) * 0.3;',
              // foam where the water drops over the shallow rapid upstream
              'float drop = vDrop * smoothstep(0.7, 1.0, (sin(vAlong * 0.9 + 1.7 * sin(wd * 0.37 + vAlong * 0.11) + uT * 2.2) * 0.5 + 0.5) * (0.75 + 0.35 * sin(wd * 0.83 - vAlong * 0.29 - uT * 0.7)));',
              'wc = mix(wc, uFoam, clamp(max(max(edge * (0.55 + 0.3 * uDayW), ring * (0.3 + 0.7 * uDayW)), drop * 0.6), 0.0, 1.0));',
              'diffuseColor.rgb = wc;',
            ].join('\n'))
            .replace('#include <emissivemap_fragment>', [
              '#include <emissivemap_fragment>',
              'float sp = sin(vWP.x * 3.1 + uT * 2.3 + 2.0 * sin(vWP.z * 1.7)) * sin(vWP.z * 3.7 - uT * 1.9 + 2.0 * sin(vWP.x * 1.3));',
              'sp = smoothstep(0.985, 0.999, sp) * (1.0 - edge) * smoothstep(0.8, 2.0, wd);',
              'float fres = pow(1.0 - abs(normalize(vWP - cameraPosition).y), 5.0);',
              'totalEmissiveRadiance += uSpark * sp + uGold * (0.15 + 0.4 * band) + uSkyR + uSkyH * fres;',
              '#ifdef SKY_FOG',
              'vec3 wv = normalize(vWP - cameraPosition); vec3 wr = vec3(wv.x, -wv.y, wv.z);',
              'float gl = pow(max(dot(wr, uSunDir), 0.0), 90.0);',
              'totalEmissiveRadiance += uSpark * gl * (0.18 + 3.0 * sp + (0.25 + 0.75 * uDayW) * band);',
              '#endif',
            ].join('\n'));
        };
        const water = new THREE.Mesh(g, wm);
        water.frustumCulled = false;
        water.renderOrder = 0;
        ctx.root.add(water);
        S.waterU = U;
      }

      // ---- the banks: a smooth muddy edge along both sides (the waterline falls on it, not on the base's grid), a pale
      // wet line where it meets the water, grass on its top. They stop at the Harlond's quay.
      {
        // levels across the bank (metres from the base's water's edge, + toward the land): under the water, the wet line
        // just over it, the bank's top, and out where it meets the grass
        const U4 = [-1.6, -0.2, 1.1, 3.0];
        const COLS = [L(0x4e4a3c), L(0xb3a888), L(0x9a9a68), L(0x7b964a)];
        for (const side of [1, -1]) {
          let prev = null;
          for (const s of samples) {
            const ex = s.x + s.nx * side * HALF * s.sc, ez = s.z + s.nz * side * HALF * s.sc;
            if (quayA(ex, ez) < 3) { prev = null; continue; }
            const pts = U4.map((u, k) => {
              const lat = (HALF + u) * side * s.sc, x = s.x + s.nx * lat, z = s.z + s.nz * lat;
              const y = k === 0 ? s.lv - 0.45 : k === 1 ? Math.max(s.lv + 0.06, topY(x, z) + 0.05) : Math.max(s.lv + 0.12, topY(x, z) + (k === 2 ? 0.18 : 0.1));
              return [x, y, z];
            });
            if (prev) for (let k = 0; k < 3; k++) {
              vtx(prev[k], COLS[k], 1); vtx(pts[k], COLS[k], 1); vtx(pts[k + 1], COLS[k + 1], 1);
              vtx(prev[k], COLS[k], 1); vtx(pts[k + 1], COLS[k + 1], 1); vtx(prev[k + 1], COLS[k + 1], 1);
            }
            prev = pts;
          }
        }
      }

      // ================================================================ the Harlond
      // The quay's face along MT.harlond.quay at the water's edge, its deck 6 m deep at MT.harlond.top, a cobbled ramp 3 m
      // behind it down to the field (a walking surface: the Grey Company come ashore over it), mooring bollards at the
      // berths' bows and sterns, stone steps down into the water beyond its north end, and two wooden jetties with a
      // rowing boat each (north of the quay, and down the bank to the south, clear of the ships' way).
      const HQ = MT.harlond, QTOP = HQ.top, DECK = HQ.deck, RAMP = 3;
      const quayN = [];   // inland normal of each segment
      for (let i = 1; i < QUAY.length; i++) {
        const dx = QUAY[i][0] - QUAY[i - 1][0], dz = QUAY[i][1] - QUAY[i - 1][1], l = Math.hypot(dx, dz);
        let nx = -dz / l, nz = dx / l;
        const mx = (QUAY[i][0] + QUAY[i - 1][0]) / 2, mz = (QUAY[i][1] + QUAY[i - 1][1]) / 2;
        if (ctx.routeDist(RIVER, mx + nx * 3, mz + nz * 3) < ctx.routeDist(RIVER, mx, mz)) { nx = -nx; nz = -nz; }
        quayN.push([nx, nz, dx / l, dz / l, l]);
      }
      const offsetQ = (w) => QUAY.map((p, i) => {
        if (i === 0) return [p[0] + quayN[0][0] * w, p[1] + quayN[0][1] * w];
        if (i === QUAY.length - 1) { const n = quayN[i - 1]; return [p[0] + n[0] * w, p[1] + n[1] * w]; }
        const a = quayN[i - 1], b = quayN[i], mx = a[0] + b[0], mz = a[1] + b[1], ml = Math.hypot(mx, mz), k = 1 / ((mx / ml) * a[0] + (mz / ml) * a[1]);
        return [p[0] + mx / ml * w * k, p[1] + mz / ml * w * k];
      });
      const FQ = QUAY, CQ = offsetQ(0.9), BQ = offsetQ(DECK), RQ = offsetQ(DECK + RAMP);
      S.quay = { FQ, BQ, RQ };
      {
        const cFace = L(0xb2ab9c), cCope = L(0xd8d2c4), cDeck = L(0xcfc8b8), cRamp = L(0xa69d88), cDark = L(0x8c8678);
        const yB = WL - 1.3;
        const P3 = (p, y) => [p[0], y, p[1]];
        for (let i = 0; i < QUAY.length - 1; i++) {
          const j = i + 1;
          // the face in courses (vertex-colour bands), the coping along its top, the deck, the back, the ramp
          const ys = [yB, WL - 0.15, QTOP - 0.55, QTOP - 0.25, QTOP];
          const cs = [cDark, cFace, cFace, cCope];
          for (let k = 0; k < 4; k++) quad(P3(FQ[i], ys[k]), P3(FQ[j], ys[k]), P3(FQ[j], ys[k + 1]), P3(FQ[i], ys[k + 1]), cs[k], k === 0 ? 0.6 : k === 2 ? 0.93 : 1, k === 0 ? 0.6 : k === 2 ? 0.93 : 1, 1, 1);
          quad(P3(FQ[i], QTOP), P3(FQ[j], QTOP), P3(CQ[j], QTOP), P3(CQ[i], QTOP), cCope);
          quad(P3(CQ[i], QTOP), P3(CQ[j], QTOP), P3(BQ[j], QTOP), P3(BQ[i], QTOP), cDeck);
          const gi = topY(RQ[i][0], RQ[i][1]) + 0.1, gj = topY(RQ[j][0], RQ[j][1]) + 0.1;
          quad(P3(BQ[i], QTOP), P3(BQ[j], QTOP), P3(RQ[j], gj), P3(RQ[i], gi), cRamp, 1, 1, 0.85, 0.85);
          quad(P3(RQ[i], gi - 1.2), P3(RQ[j], gj - 1.2), P3(RQ[j], gj), P3(RQ[i], gi), cRamp, 0.6, 0.6, 0.85, 0.85);
        }
        // the ends
        for (const [i, s] of [[0, 1], [QUAY.length - 1, -1]]) {
          void s;
          const gR = topY(RQ[i][0], RQ[i][1]) + 0.1;
          quad(P3(FQ[i], yB), P3(BQ[i], yB), P3(BQ[i], QTOP), P3(FQ[i], QTOP), cFace, 0.6, 0.6, 1, 1);
          quad(P3(BQ[i], yB), P3(RQ[i], gR - 1.2), P3(RQ[i], gR), P3(BQ[i], QTOP), cRamp, 0.6, 0.6, 0.85, 1);
        }
        // the walking surface: the deck, and the ramp down to the field
        const inPoly = (x, z, A, B2) => {
          const poly = A.concat(B2.slice().reverse());
          let inside = false;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
            if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
          }
          return inside;
        };
        const bx0 = Math.min(...RQ.concat(FQ).map((p) => p[0])) - 1, bx1 = Math.max(...RQ.concat(FQ).map((p) => p[0])) + 1;
        const bz0 = Math.min(...RQ.concat(FQ).map((p) => p[1])) - 1, bz1 = Math.max(...RQ.concat(FQ).map((p) => p[1])) + 1;
        const surf = (x, z) => {
          if (x < bx0 || x > bx1 || z < bz0 || z > bz1) return null;
          if (inPoly(x, z, FQ, BQ)) return QTOP;
          if (inPoly(x, z, BQ, RQ)) {
            let b = 1e9;
            for (let i = 1; i < BQ.length; i++) b = Math.min(b, Math.hypot(x - BQ[i - 1][0], z - BQ[i - 1][1]) < 0 ? 0 : ctx.routeDist([BQ[i - 1], BQ[i]], x, z));
            return lerp(QTOP, topY(x, z) + 0.1, clamp01(b / RAMP));
          }
          return null;
        };
        ctx.addSurface(surf);
        S.quaySurf = surf;
        // bollards at the berths' bows and sterns, and at the quay's ends (the gulls rest on some)
        const cBol = L(0x8a8478), cCap = L(0x5e5a52);
        S.bollards = [];
        const bollard = (x, z) => {
          const y = QTOP;
          block(rect(x, z, 1, 0, 0.24, 0.24), y - 0.05, y + 0.55, cCap, cBol, { kb: 0.8 });
          S.bollards.push([x, y + 0.55, z]);
        };
        const along = (k, d, inset) => { const n = quayN[k], p = FQ[k]; return [p[0] + n[2] * d + n[0] * inset, p[1] + n[3] * d + n[1] * inset]; };
        for (const [x, z] of [along(0, 1.6, 1.4), along(0, 6, 1.1), along(0, 18.5, 1.1), along(1, 5.0, 1.1), along(1, 8.4, 1.4)]) bollard(x, z);
        // stone steps down into the water beyond the quay's north end, along the bank
        {
          const e = FQ[FQ.length - 1], n = quayN[quayN.length - 1];
          // the bank beyond the quay runs on along the river; the steps go down along it, on the water's side
          const sd = [0.53, 0.848], wn = [-0.848, 0.53];
          const cSt = L(0xbcb5a6);
          for (let k = 0; k < 5; k++) {
            const y = QTOP - 0.36 * (k + 1), d0 = 0.75 * k, d1 = d0 + 0.75;
            const a = [e[0] + sd[0] * d0, e[1] + sd[1] * d0], b = [e[0] + sd[0] * d1, e[1] + sd[1] * d1];
            const F4 = [a, b, [b[0] + wn[0] * 2.2, b[1] + wn[1] * 2.2], [a[0] + wn[0] * 2.2, a[1] + wn[1] * 2.2]];
            block(F4, WL - 1.2, y, cSt, L(0x9a9384), { kb: 0.7 });
          }
          void n;
          // a low wall along the steps' landward side
          block([[e[0], e[1]], [e[0] + sd[0] * 3.9, e[1] + sd[1] * 3.9], [e[0] + sd[0] * 3.9 - wn[0] * 0.7, e[1] + sd[1] * 3.9 - wn[1] * 0.7], [e[0] - wn[0] * 0.7, e[1] - wn[1] * 0.7]], WL - 1.2, QTOP + 0.1, cCope, cFace);
        }
        // wooden jetties on posts, each with a rowing boat
        const cPlank = L(0x8a6a48), cPost = L(0x5a4430), cHull = L(0x6e5236), cHullIn = L(0x9a7a52);
        S.jettyPosts = [];
        function jetty(rx, rz, wx, wz, len) {
          const y = WL + 0.85, tx = -wz, tz = wx;
          const F4 = [[rx + tx * 0.9, rz + tz * 0.9], [rx + wx * len + tx * 0.9, rz + wz * len + tz * 0.9], [rx + wx * len - tx * 0.9, rz + wz * len - tz * 0.9], [rx - tx * 0.9, rz - tz * 0.9]];
          block(F4, y - 0.22, y, cPlank, cPost, { kb: 0.85 });
          for (let d = 0.6; d <= len + 0.01; d += (len - 0.6) / 3) for (const s of [1, -1]) {
            const px = rx + wx * d + tx * 0.95 * s, pz = rz + wz * d + tz * 0.95 * s, top = y + (d > len - 0.5 ? 0.75 : 0.12);
            block(rect(px, pz, wx, wz, 0.13, 0.13), WL - 1.4, top, cPost, cPost, { kb: 0.6 });
            if (d > len - 0.5) S.jettyPosts.push([px, top, pz]);
          }
          // the boat, tied alongside the jetty's end
          const bx = rx + wx * (len - 2.2) + tx * 2.1, bz = rz + wz * (len - 2.2) + tz * 2.1, hl = 2.1, hw = 0.75;
          const P = (a, b, y2) => [bx + wx * a + tx * b, y2, bz + wz * a + tz * b];
          const yt = WL + 0.45, yb2 = WL - 0.25;
          const top = [P(-hl, 0, yt + 0.1), P(-hl * 0.55, -hw, yt), P(hl * 0.55, -hw, yt), P(hl, 0, yt + 0.15), P(hl * 0.55, hw, yt), P(-hl * 0.55, hw, yt)];
          const bot = [P(-hl * 0.8, 0, yb2), P(-hl * 0.45, -hw * 0.6, yb2), P(hl * 0.45, -hw * 0.6, yb2), P(hl * 0.8, 0, yb2), P(hl * 0.45, hw * 0.6, yb2), P(-hl * 0.45, hw * 0.6, yb2)];
          for (let k = 0; k < 6; k++) { const m = (k + 1) % 6; quad(bot[k], bot[m], top[m], top[k], cHull, 0.75, 0.75, 1, 1); }
          const fl = [P(-hl * 0.6, 0, yt - 0.3), P(-hl * 0.4, -hw * 0.75, yt - 0.3), P(hl * 0.4, -hw * 0.75, yt - 0.3), P(hl * 0.6, 0, yt - 0.3), P(hl * 0.4, hw * 0.75, yt - 0.3), P(-hl * 0.4, hw * 0.75, yt - 0.3)];
          for (let k = 1; k < 5; k++) tri(fl[0], fl[k], fl[k + 1], cHullIn, 0.9, 0.9, 0.9);
          block(rect(bx, bz, tx, tz, hw * 0.85, 0.14), yt - 0.3, yt - 0.05, cHullIn, cHull, { kb: 0.9 });
        }
        jetty(-85, 124, -0.848, 0.53, 7.5);
        // down the bank to the south: find the water's edge there
        {
          const c = { x: 0, z: 0, yaw: 0 };
          ctx.routeAt(RIVER, 158, c);
          const nx = Math.cos(c.yaw), nz = -Math.sin(c.yaw);
          // the bank on the quay's (land) side of the river
          const s = ctx.routeDist(QUAY, c.x + nx * HALF, c.z + nz * HALF) < ctx.routeDist(QUAY, c.x - nx * HALF, c.z - nz * HALF) ? 1 : -1;
          const ex = c.x + nx * HALF * s, ez = c.z + nz * HALF * s;
          S.southJetty = [ex, ez];
          jetty(ex + nx * s * 1.5, ez + nz * s * 1.5, -nx * s, -nz * s, 6.5);
        }
      }

      // ================================================================ the Rammas Echor
      // A low wall of grey stone about 3 m high and 1.8 thick, built in short sections that step with the ground, a
      // parapet of merlons on its outer side near the breach and the gate, older stretches lower and broken (it was
      // "partly ruined"), the breach in the north (MT.rammas.breach: wall ends broken, rubble either side, the way clear),
      // the causeway's gate (two low towers), and gaps broken where the flight east (MT.paths.flee*) crosses it.
      const RAM = [];   // sections: { x0, z0, x1, z1, top, nx, nz } (for the camera floor and the crows)
      {
        const cWall = L(0x9a9486), cTop = L(0xb5ae9f), cRuin = L(0x857f72), cRub = L(0x8e887b);
        const RM = MT.rammas;
        // where anything crosses a wall line: [x, z, half-width, kind]
        const gaps = [[RM.breach.at[0], RM.breach.at[1], RM.breach.half, 'breach'], [RM.gates[0][0], RM.gates[0][1], 5.5, 'gate'], [RM.gates[1][0], RM.gates[1][1], 4.5, 'gate']];
        const segX = (a, b, c, d) => {   // intersection of segments ab, cd (or null)
          const r1 = b[0] - a[0], s1 = b[1] - a[1], r2 = d[0] - c[0], s2 = d[1] - c[1], den = r1 * s2 - s1 * r2;
          if (Math.abs(den) < 1e-9) return null;
          const u = ((c[0] - a[0]) * s2 - (c[1] - a[1]) * r2) / den, v = ((c[0] - a[0]) * s1 - (c[1] - a[1]) * r1) / den;
          return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [a[0] + r1 * u, a[1] + s1 * u] : null;
        };
        for (const k of ['fleeNorth', 'fleeMiddle', 'fleeSouth', 'fleeHarad', 'causeway', 'northWay', 'chargeLeft', 'chargeRight', 'chargeMain']) {
          const R = MT.paths[k];
          for (const W of [RM.north, RM.south]) for (let i = 1; i < R.length; i++) for (let j = 1; j < W.length; j++) {
            const p = segX(R[i - 1], R[i], W[j - 1], W[j]);
            if (p && !gaps.some((g) => Math.hypot(g[0] - p[0], g[1] - p[1]) < g[2] + 2)) gaps.push([p[0], p[1], 7.5, 'broken']);
          }
        }
        S.rammasGaps = gaps;
        const gapAt = (x, z) => { for (const g of gaps) { const d = Math.hypot(x - g[0], z - g[1]); if (d < g[2]) return g; } return null; };
        const nearGap = (x, z, m) => { for (const g of gaps) if (Math.hypot(x - g[0], z - g[1]) < g[2] + m) return g; return null; };
        const rubble = (x, z, s, seed) => addGeo(BOXG, mtx(x, topY(x, z) - 0.25 * s, z, H(x, z, seed) * 3, H(x, z, seed + 1) * 6, H(x, z, seed + 2) * 3, s * 0.5 * (0.9 + 0.5 * H(x, z, 5)), s * 0.3, s * 0.5), (ny) => [cRub, 0.72 + 0.3 * Math.max(0, ny)]);
        for (const W of [RM.north, RM.south]) {
          // run each arm on into the mountain at its far end (the first point of the north arm, the last of the south)
          const pts = W.map((p) => p.slice());
          if (W === RM.north) { const a = pts[0], b = pts[1], l = Math.hypot(a[0] - b[0], a[1] - b[1]); pts.unshift([a[0] + (a[0] - b[0]) / l * 16, a[1] + (a[1] - b[1]) / l * 16]); }
          else { const n = pts.length, a = pts[n - 1], b = pts[n - 2], l = Math.hypot(a[0] - b[0], a[1] - b[1]); pts.push([a[0] + (a[0] - b[0]) / l * 16, a[1] + (a[1] - b[1]) / l * 16]); }
          const len = ctx.routeLen(pts), at = { x: 0, z: 0, yaw: 0 }, at2 = { x: 0, z: 0, yaw: 0 };
          const SEC = 6;
          for (let d = 0, k = 0; d < len - 0.5; d += SEC, k++) {
            const d1 = Math.min(len, d + SEC);
            ctx.routeAt(pts, d, at); ctx.routeAt(pts, d1, at2);
            const mx = (at.x + at2.x) / 2, mz = (at.z + at2.z) / 2;
            const dx = at2.x - at.x, dz = at2.z - at.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
            // the outer side: away from the city's centre
            let nx = -uz, nz = ux;
            if (MT.cityR(mx + nx, mz + nz) < MT.cityR(mx, mz)) { nx = -nx; nz = -nz; }
            // into the river at the north arm's end: stop at the water's edge
            if (ctx.routeDist(RIVER, mx, mz) < HALF + 1.5) continue;
            const g = gapAt(mx, mz);
            if (g) continue;
            const ng = nearGap(mx, mz, 9);
            const ruined = !ng && H(k, W.length, 61) < 0.22;
            const hgt = ng ? (g ? 0 : 1.2 + 0.9 * H(k, 3, 62)) : ruined ? 1.3 + 0.6 * H(k, 4, 63) : 2.7 + 0.5 * H(k, 5, 64);
            // the section's ends trimmed back from a gap
            let a0 = -0.45, a1 = l + 0.45;
            if (ng) {
              const gx = ng[0] - at.x, gz = ng[1] - at.z, ga = gx * ux + gz * uz, gh = ng[2];
              if (ga > l / 2) a1 = Math.min(a1, ga - gh); else a0 = Math.max(a0, ga + gh);
              if (a1 - a0 < 0.8) continue;
            }
            const cx = at.x + ux * (a0 + a1) / 2, cz = at.z + uz * (a0 + a1) / 2, hl = (a1 - a0) / 2, hw = 0.9;
            const F = rect(cx, cz, ux, uz, hl, hw);
            let gmin = 1e9, gmax = -1e9;
            for (const [x, z] of F) { const y = topY(x, z); gmin = Math.min(gmin, y); gmax = Math.max(gmax, y); }
            const top = gmax + hgt;
            // broken ends near a gap: the top steps down in two
            if (ng) {
              const F1 = rect(cx, cz, ux, uz, hl, hw);
              block(F1, gmin - 0.7, top, cRuin, cWall);
            } else block(F, gmin - 0.7, top, ruined ? cRuin : cTop, cWall);
            RAM.push({ x0: at.x, z0: at.z, x1: at2.x, z1: at2.z, top, nx, nz, ux, uz, cx, cz, hl });
            // merlons on the outer edge near the breach and the gate, where it's whole
            const crenel = !ruined && !ng && (gaps.slice(0, 2).some((G) => Math.hypot(mx - G[0], mz - G[1]) < 42) || H(k, 7, 65) < 0.06);
            if (crenel) for (let m = a0 + 1.2; m < a1 - 0.6; m += 2.9) {
              const px = at.x + ux * m + nx * 0.55, pz = at.z + uz * m + nz * 0.55;
              block(rect(px, pz, ux, uz, 0.5, 0.35), top - 0.05, top + 0.75, cTop, cWall, { kb: 0.9 });
            }
            // a few fallen stones at the foot of a ruined stretch, on the outer side
            if (ruined && H(k, 8, 66) < 0.6) rubble(mx + nx * 2.2, mz + nz * 2.2, 0.8 + 0.5 * H(k, 9, 67), k);
          }
        }
        // the breach: the wall's broken ends, and rubble either side (none in the way: 3 m in from each end at most)
        {
          const [bx, bz] = RM.breach.at, hb = RM.breach.half;
          // the wall's direction at the breach
          const a = { x: 0, z: 0, yaw: 0 };
          let best = 1e9, bd = 0;
          for (let d = 0; d < ctx.routeLen(RM.north); d += 1) { ctx.routeAt(RM.north, d, a); const dd = Math.hypot(a.x - bx, a.z - bz); if (dd < best) { best = dd; bd = d; } }
          const a1 = { x: 0, z: 0, yaw: 0 };
          ctx.routeAt(RM.north, bd - 1, a); ctx.routeAt(RM.north, bd + 1, a1);
          const ux = (a1.x - a.x) / 2, uz = (a1.z - a.z) / 2, ul = Math.hypot(ux, uz);
          const dx = ux / ul, dz = uz / ul;
          for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
            const along = s * (hb - 2.6 + 4.5 * H(i, s, 70)), across = (H(i, s, 71) - 0.5) * 9;
            rubble(bx + dx * along - dz * across, bz + dz * along + dx * across, 1.1 + 1.4 * H(i, s, 72), 3 + i);
          }
        }
        // the gate on the causeway: two low square towers either side of the road
        {
          const g = RM.gates[0];
          for (const s of [1, -1]) {
            const x = g[0] + s * 7.2, z = g[1], y = topY(x, z);
            block(rect(x, z, 1, 0, 1.8, 1.8), y - 0.7, y + 4.6, cTop, cWall);
            for (const [ox, oz] of [[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]) block(rect(x + ox, z + oz, 1, 0, 0.42, 0.42), y + 4.55, y + 5.3, cTop, cWall, { kb: 0.9 });
            RAM.push({ x0: x, z0: z, x1: x, z1: z, top: y + 5.3, tower: true });
          }
        }
        // the fly camera stays over the wall
        ctx.addCamFloor((x, z) => {
          for (const R of RAM) {
            if (R.tower) { if (Math.abs(x - R.x0) < 2.2 && Math.abs(z - R.z0) < 2.2) return R.top + 1; continue; }
            const px = x - R.cx, pz = z - R.cz, a = px * R.ux + pz * R.uz, b = px * R.nx + pz * R.nz;
            if (Math.abs(a) < R.hl + 0.3 && Math.abs(b) < 1.4) return R.top + 1.2;
          }
          return null;
        });
      }

      // ================================================================ trees, orchards, pines
      // geometry: a faceted crown (0..2 high), a tapering square trunk (0..1), an orchard crown in blossom, a pine
      const shadeByY = (g, lo, hi) => {
        const p = g.attributes.position, col = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i += 3) {
          const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, k = lo + (hi - lo) * sm(cy / 1.8);
          for (let j = 0; j < 3; j++) col.set([k, k, k], (i + j) * 3);
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        return g;
      };
      const crownGeo = (() => { let g = ctx.jitterGeo(new THREE.IcosahedronGeometry(1, 0), 0.22, 11); g.translate(0, 1, 0); g = g.index ? g.toNonIndexed() : g; return shadeByY(g, 0.66, 1.06); })();
      const trunkGeo = (() => {
        const pos = [], col = [], b = 0.5, t = 0.36, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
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
      // the orchard crown: a rounder, smaller crown speckled with blossom (white and the palest pink), with four little
      // blocks of blossom standing out of it. Mid-March: the fruit trees of the Pelennor are in flower.
      const orchardGeo = (() => {
        let g = ctx.jitterGeo(new THREE.IcosahedronGeometry(1, 0), 0.26, 19); g.translate(0, 1, 0); g = g.index ? g.toNonIndexed() : g;
        const p = g.attributes.position, pos = [], col = [];
        const cLeaf = lin(0x86a854), cBl = lin(0xf6f2ea), cPk = lin(0xf3dfe0);
        for (let i = 0; i < p.count; i += 3) {
          const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, k = 0.7 + 0.36 * sm(cy / 1.8);
          const f = i / 3, c = (f % 3 === 0) ? cLeaf : (f % 5 === 1 ? cPk : cBl);
          for (let j = 0; j < 3; j++) { pos.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); col.push(c.r * k, c.g * k, c.b * k); }
        }
        // blossom tufts: little tetrahedra
        const tet = new THREE.TetrahedronGeometry(0.32, 0).toNonIndexed(), tp = tet.attributes.position;
        for (const [x, y, z] of [[0.75, 1.5, 0.3], [-0.6, 1.7, -0.45], [-0.2, 1.3, 0.85]]) {
          const c = y > 1.6 ? cBl : cPk;
          for (let i = 0; i < tp.count; i++) { pos.push(tp.getX(i) + x, tp.getY(i) + y, tp.getZ(i) + z); col.push(c.r, c.g, c.b); }
        }
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        out.computeVertexNormals();
        return out;
      })();
      // the pine: a short trunk and two stacked six-sided cones, dark green (the trunk in the vertex colours)
      const pineGeo = (() => {
        const pos = [], col = [], cT = lin(0x5a4430), cN = lin(0x3c5a34), cN2 = lin(0x4a6a3a);
        const cone = (y0, y1, r, c, n = 6, ph = 0) => {
          for (let i = 0; i < n; i++) {
            const a0 = ph + i * TAU / n, a1 = ph + (i + 1) * TAU / n;
            const A = [Math.sin(a0) * r, y0, Math.cos(a0) * r], B = [Math.sin(a1) * r, y0, Math.cos(a1) * r];
            pos.push(...A, ...B, 0, y1, 0); col.push(c.r * 0.72, c.g * 0.72, c.b * 0.72, c.r * 0.72, c.g * 0.72, c.b * 0.72, c.r * 1.05, c.g * 1.05, c.b * 1.05);
          }
        };
        // trunk: 4 sides
        for (let i = 0; i < 3; i++) {
          const a0 = i * TAU / 3 + 0.5, a1 = (i + 1) * TAU / 3 + 0.5, r = 0.18;
          const A0 = [Math.sin(a0) * r, -0.3, Math.cos(a0) * r], B0 = [Math.sin(a1) * r, -0.3, Math.cos(a1) * r], A1 = [Math.sin(a0) * r, 0.9, Math.cos(a0) * r], B1 = [Math.sin(a1) * r, 0.9, Math.cos(a1) * r];
          for (const q of [A0, B0, B1, A0, B1, A1]) { pos.push(...q); col.push(cT.r * 0.8, cT.g * 0.8, cT.b * 0.8); }
        }
        cone(0.6, 2.6, 1.0, cN, 5);
        cone(1.9, 3.9, 0.7, cN2, 5, 0.6);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.computeVertexNormals();
        return g;
      })();

      const crowns = [], trunks = [], orchards = [], pines = [], treeTops = [];
      const GREENS = [0x6f9a44, 0x7da84c, 0x5f8a3c, 0x86ac52, 0x6a9040];
      // kinds: 'oak' (a broad crown, maybe a side crown), 'tall' (a poplar: two narrow crowns stacked), 'willow' (by the
      // river: a wide drooping crown, silvery green), 'orchard' (a small fruit tree in blossom)
      function addTree(x, z, s, kind, seed) {
        const y = topY(x, z), yaw = H(x, z, seed + 1) * TAU;
        const g = GREENS[Math.floor(H(x, z, seed) * GREENS.length)];
        if (kind === 'orchard') {
          trunks.push({ x, y: y - 0.2, z, h: 1.2 * s + 0.2, w: 0.16 * s + 0.08, yaw });
          const tints = [0xffffff, 0xfff3f2, 0xf2f6ea];
          orchards.push({ x, y: y + 0.85 * s, z, sx: s, sy: s * 0.8, sz: s * 0.95, hex: tints[Math.floor(H(x, z, seed + 3) * 3)], rot: yaw });
          treeTops.push([x, y + 0.85 * s + 1.65 * s * 0.8, z]);
          return;
        }
        if (kind === 'willow') {
          trunks.push({ x, y: y - 0.3, z, h: 1.8 + 0.4 * s, w: 0.22 * s + 0.12, yaw });
          crowns.push({ x, y: y + 0.6 + 0.3 * s, z, sx: s * 1.15, sy: s * 0.85, sz: s * 1.1, hex: 0x95ac62, rot: yaw });
          treeTops.push([x, y + 0.6 + 0.3 * s + 1.7 * s * 0.85, z]);
          return;
        }
        if (kind === 'tall') {
          const h = 0.5 * s + 1.4;
          trunks.push({ x, y: y - 0.3, z, h: h + 0.6 + 0.3 * s, w: 0.18 * s + 0.12, yaw });
          crowns.push({ x, y: y + h - 0.1 * s, z, sx: s * 0.62, sy: s * 1.25, sz: s * 0.62, hex: g, rot: yaw });
          crowns.push({ x, y: y + h + 1.7 * s, z, sx: s * 0.42, sy: s * 0.7, sz: s * 0.42, hex: g, rot: yaw + 2 });
          treeTops.push([x, y + h + 1.7 * s + 1.3 * s, z]);
          return;
        }
        const h = 0.35 * s + 1.0;
        trunks.push({ x, y: y - 0.3, z, h: h + 0.3 + 0.6 * s, w: 0.24 * s + 0.15, yaw });
        crowns.push({ x, y: y + h, z, sx: s, sy: s * 0.8, sz: s * 0.95, hex: g, rot: yaw });
        if (H(x, z, seed + 3) > 0.4) { const a = yaw + 0.8; crowns.push({ x: x + Math.sin(a) * 0.85 * s, y: y + h - 0.1 * s, z: z + Math.cos(a) * 0.85 * s, sx: s * 0.62, sy: s * 0.55, sz: s * 0.62, hex: g, rot: a }); }
        treeTops.push([x, y + h + 1.6 * s * 0.8, z]);
      }

      // ================================================================ farmsteads, orchards, hedges
      // The Pelennor's farms stand empty (the folk went into the city before the siege). Two in the far corners stand
      // whole; three nearer the fighting were burned when the host came: walls standing roofless, blackened at the top,
      // charred posts and fallen beams, scorched earth round them. Orchards in blossom beside them; hedges along their
      // fields. Each site was checked clear of the battle (clear()).
      const cWallW = L(0xd8d0bf), cWallS = L(0xb9b09c), cThatch = L(0xb08c52), cThatch2 = L(0x9a7a46), cTimber = L(0x7a5a3a);
      const cChar = L(0x2c2622), cChar2 = L(0x3a322b), cScorch = L(0x4a4036), cHay = L(0xd0b064), cHedge = L(0x3e6230), cHedgeTop = L(0x4e783a);
      S.crowPerches = [];
      S.houses = [];
      function scorch(cx, cz, r) {
        const n = 9, P = [];
        for (let i = 0; i < n; i++) { const a = i * TAU / n, rr = r * (0.75 + 0.4 * H(cx + i, cz, 81)); const x = cx + Math.sin(a) * rr, z = cz + Math.cos(a) * rr; P.push([x, topY(x, z) + 0.09, z]); }
        const Cc = [cx, topY(cx, cz) + 0.09, cz];
        for (let i = 0; i < n; i++) tri(Cc, P[i], P[(i + 1) % n], cScorch, 0.85, 1.05, 1.05);
      }
      function house(cx, cz, yaw, hl, hw, wh, burned, seed) {
        const dx = Math.sin(yaw), dz = Math.cos(yaw);
        const F = rect(cx, cz, dx, dz, hl, hw);
        let g0 = 1e9, g1 = -1e9;
        for (const [x, z] of F) { const y = topY(x, z); g0 = Math.min(g0, y); g1 = Math.max(g1, y); }
        if (!burned) {
          block(F, g0 - 0.4, g1 + wh, cWallW, cWallW, { kb: 0.72 });
          gable(cx, cz, dx, dz, hl, hw, g1 + wh, g1 + wh + hw * 0.95, cThatch, 0.45);
          // a dark door on the long side and a chimney
          const nx = -dz, nz = dx;
          const door = rect(cx + nx * (hw + 0.03), cz + nz * (hw + 0.03), dx, dz, 0.55, 0.05);
          block(door, g1 - 0.05, g1 + 1.9, cTimber, L(0x3e3026), { kb: 1 });
          block(rect(cx + dx * (hl - 0.7), cz + dz * (hl - 0.7), dx, dz, 0.4, 0.4), g1 + wh, g1 + wh + hw * 0.95 + 0.9, cWallS, cWallS);
          S.houses.push({ cx, cz, dx, dz, hl: hl + 0.6, hw: hw + 0.6, top: g1 + wh + hw * 0.95 + 1 });
          return;
        }
        // burned: four walls standing to ragged heights, blackened along their tops; no roof
        for (let i = 0; i < 4; i++) {
          const a = F[i], b = F[(i + 1) % 4], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez), ux = ex / l, uz = ez / l;
          // inward normal
          let nx = -uz, nz = ux; if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
          const pieces = l > 5 ? 3 : 2;
          for (let p = 0; p < pieces; p++) {
            const s0 = l * p / pieces, s1 = l * (p + 1) / pieces;
            const h = wh * (0.35 + 0.65 * H(i * 7 + p, seed, 82));
            if (H(i * 5 + p, seed, 83) < 0.18) continue;   // fallen
            const q = [[a[0] + ux * s0, a[1] + uz * s0], [a[0] + ux * s1, a[1] + uz * s1], [a[0] + ux * s1 + nx * 0.5, a[1] + uz * s1 + nz * 0.5], [a[0] + ux * s0 + nx * 0.5, a[1] + uz * s0 + nz * 0.5]];
            block(q, g0 - 0.4, g1 + h, cChar, cWallS, { kb: 0.7, sideTop: cChar2 });
            if (p === 1 && h > wh * 0.7) S.crowPerches.push([(q[0][0] + q[2][0]) / 2, g1 + h, (q[0][1] + q[2][1]) / 2]);
          }
        }
        // charred posts (the roof's frame) and fallen beams inside
        for (let i = 0; i < 3; i++) {
          const u = (i - 1) * hl * 0.6, x = cx + dx * u, z = cz + dz * u, h = wh * (0.9 + 0.6 * H(i, seed, 84));
          block(rect(x, z, dx, dz, 0.18, 0.18), g0 - 0.2, g1 + h, cChar, cChar, { kb: 0.8 });
          if (i !== 1) S.crowPerches.push([x, g1 + h, z]);
        }
        for (let i = 0; i < 2; i++) {
          const a = yaw + 0.5 + i * 1.9, l = hl * (0.8 + 0.4 * H(i, seed, 85)), x = cx + Math.sin(a + 1) * 1.2 * (i ? 1 : -1), z = cz + Math.cos(a + 1) * 1.2 * (i ? 1 : -1);
          const y = topY(x, z);
          block(rect(x, z, Math.sin(a), Math.cos(a), l, 0.17), [y - 0.1, y + 0.35, y + 0.35, y - 0.1], [y + 0.25, y + 0.7, y + 0.7, y + 0.25], cChar, cChar2, { kb: 0.85 });
        }
        scorch(cx, cz, Math.max(hl, hw) + 4);
      }
      function barn(cx, cz, yaw, hl, hw, burned, seed) {
        const dx = Math.sin(yaw), dz = Math.cos(yaw);
        const F = rect(cx, cz, dx, dz, hl, hw);
        let g0 = 1e9, g1 = -1e9;
        for (const [x, z] of F) { const y = topY(x, z); g0 = Math.min(g0, y); g1 = Math.max(g1, y); }
        if (!burned) {
          block(F, g0 - 0.4, g1 + 2.6, cTimber, cTimber, { kb: 0.7 });
          gable(cx, cz, dx, dz, hl, hw, g1 + 2.6, g1 + 2.6 + hw * 0.9, cThatch2, 0.4);
          S.houses.push({ cx, cz, dx, dz, hl: hl + 0.5, hw: hw + 0.5, top: g1 + 2.6 + hw * 0.9 + 0.6 });
          return;
        }
        // a burned barn: only its posts stand, charred, and a heap of black timber
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]]) {
          const x = cx + dx * u * hl + -dz * v * hw, z = cz + dz * u * hl + dx * v * hw, h = 1.4 + 1.6 * H(u + 3, v + seed, 86);
          block(rect(x, z, dx, dz, 0.17, 0.17), g0 - 0.2, g1 + h, cChar, cChar, { kb: 0.85 });
          if (h > 2.5) S.crowPerches.push([x, g1 + h, z]);
        }
        addGeo(BOXG, mtx(cx, g1 - 0.1, cz, 0, yaw, 0, hl * 0.35, 0.35, hw * 0.4), (ny) => [cChar, 0.8 + 0.4 * Math.max(0, ny)]);
        scorch(cx, cz, Math.max(hl, hw) + 3);
      }
      function yardWall(pts) {
        for (let i = 1; i < pts.length; i++) {
          const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
          for (let d = 0; d < l - 0.1; d += 4) {
            const e = Math.min(l, d + 4), cx = ax + ux * (d + e) / 2, cz = az + uz * (d + e) / 2, y = topY(cx, cz);
            block(rect(cx, cz, ux, uz, (e - d) / 2 + 0.15, 0.35), y - 0.4, y + 0.85, cWallS, L(0xa39b88), { kb: 0.75 });
          }
        }
      }
      function hedge(pts) {
        for (let i = 1; i < pts.length; i++) {
          const [ax, az] = pts[i - 1], [bx, bz] = pts[i], Lh = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(Lh / 5));
          for (let k = 0; k < n; k++) {
            const x0 = lerp(ax, bx, k / n), z0 = lerp(az, bz, k / n), x1 = lerp(ax, bx, (k + 1) / n), z1 = lerp(az, bz, (k + 1) / n);
            const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
            if (!clear(mx, mz, 0.5)) continue;
            const wob = 0.75 + 0.35 * H(mx, mz, 18), dx = (x1 - x0) / Lh * n, dz = (z1 - z0) / Lh * n, nx = -dz * wob, nz = dx * wob;
            const h0 = 1.1 + 0.4 * H(x0, z0, 16), h1 = 1.1 + 0.4 * H(x1, z1, 16), hm = 0.35 + 0.35 * H(mx, mz, 17);
            const y0 = topY(x0, z0) - 0.2, y1 = topY(x1, z1) - 0.2, ex = (x1 - x0) * 0.12, ez = (z1 - z0) * 0.12;
            const A = [x0 - ex + nx, y0, z0 - ez + nz], B = [x1 + ex + nx, y1, z1 + ez + nz], Cc = [x1 + ex - nx, y1, z1 + ez - nz], D = [x0 - ex - nx, y0, z0 - ez - nz];
            const lift = (P, h, s) => [P[0] - nx * 0.25 * s, P[1] + h, P[2] - nz * 0.25 * s];
            const At = lift(A, h0, 1), Bt = lift(B, h1, 1), Ct = lift(Cc, h1, -1), Dt = lift(D, h0, -1);
            // a rounded top: a ridge along the middle, higher in the middle of each bush
            const Mt = [(At[0] + Bt[0] + Ct[0] + Dt[0]) / 4, (At[1] + Bt[1] + Ct[1] + Dt[1]) / 4 + hm, (At[2] + Bt[2] + Ct[2] + Dt[2]) / 4];
            quad(A, B, Bt, At, cHedge, 0.72, 0.72, 1, 1); quad(Cc, D, Dt, Ct, cHedge, 0.72, 0.72, 1, 1);
            quad(D, A, At, Dt, cHedge, 0.85, 0.85, 1, 1); quad(B, Cc, Ct, Bt, cHedge, 0.85, 0.85, 1, 1);
            tri(At, Bt, Mt, cHedgeTop, 1, 1, 1.08); tri(Bt, Ct, Mt, cHedgeTop, 0.92, 0.92, 1.08); tri(Ct, Dt, Mt, cHedgeTop, 0.95, 0.95, 1.08); tri(Dt, At, Mt, cHedgeTop, 0.92, 0.92, 1.08);
          }
        }
      }
      function orchard(cx, cz, yaw, rows, cols, sp, seed) {
        const dx = Math.sin(yaw), dz = Math.cos(yaw);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const u = (c - (cols - 1) / 2) * sp + (H(r, c + seed, 90) - 0.5) * 1.2, v = (r - (rows - 1) / 2) * sp + (H(r + seed, c, 91) - 0.5) * 1.2;
          const x = cx + dx * u - dz * v, z = cz + dz * u + dx * v;
          if (!clear(x, z, 1.5)) continue;
          addTree(x, z, 1.5 + 0.5 * H(x, z, 92), 'orchard', 30 + r);
        }
      }
      // The sites (x, z, yaw): checked against clear() with room to spare.
      S.farmSites = [];
      const site = (x, z, r) => { const ok = clear(x, z, r); S.farmSites.push([x, z, ok]); return ok; };
      // north corner, under the mountain beyond the trenches: a farm that stands, with its orchard
      if (site(131, -12, 8)) {
        house(131, -12, 0.35, 3.6, 2.5, 2.8, false, 1); barn(124, -4, 0.35 + 1.5708, 4.2, 2.4, false, 2);
        yardWall([[136, -18], [138.5, -9], [135, -1]]);
        addGeo(HAYG, mtx(126.5, topY(126.5, -11.5) + 0.4, -11.5, 0, 0.3, 0, 1.4, 1.5, 1.4), (ny) => [cHay, 0.75 + 0.35 * Math.max(0, ny)]);
      }
      orchard(126, -24, 0.35, 2, 4, 5.5, 1);
      // the north pocket between the walls and the trenches: a farm burned when the host came, its orchard spared
      if (site(84, -26, 8)) { house(84, -26, -0.5, 3.4, 2.4, 2.7, true, 3); barn(93, -19, -0.5 + 1.5708, 3.8, 2.2, true, 4); }
      orchard(97, -36, -0.5, 3, 3, 5.2, 2);
      hedge([[72, -10], [88, -8], [104, -2]]);
      // the south pocket: a burned farm, and an orchard
      if (site(-84, -18, 8)) { house(-84, -18, 0.6, 3.5, 2.4, 2.7, true, 5); barn(-92, -9, 0.6 + 1.5708, 3.6, 2.2, true, 6); }
      orchard(-96, -32, 0.6, 3, 3, 5.4, 3);
      hedge([[-72, -2], [-90, 4], [-106, 10]]);
      // the south-west, between the city and the river: a farm that stands, its orchard, hedges round its fields
      if (site(-132, 14, 8)) {
        house(-132, 14, 1.2, 3.8, 2.6, 2.9, false, 7); barn(-124, 22, 1.2 + 1.5708, 4.4, 2.5, false, 8);
        yardWall([[-138, 22], [-130, 28], [-120, 30]]);
        addGeo(HAYG, mtx(-127, topY(-127, 9) + 0.4, 9, 0, 0.8, 0, 1.5, 1.6, 1.5), (ny) => [cHay, 0.75 + 0.35 * Math.max(0, ny)]);
      }
      orchard(-140, -6, 1.2, 3, 4, 5.6, 4);
      hedge([[-118, -20], [-120, 40], [-136, 70]]);
      hedge([[-150, 44], [-126, 50]]);
      // out beyond the Rammas in the east: a burned farm by the causeway's far side
      if (site(70, 204, 8)) { house(70, 204, 0.2, 3.4, 2.4, 2.7, true, 9); barn(62, 212, 0.2 + 1.5708, 3.8, 2.2, true, 10); }
      hedge([[84, 196], [90, 224]]);

      // scattered trees: lone oaks and pairs on the field's edges, poplars by the farms, willows along the river
      {
        const LONE = [[112, -22, 3.6, 'oak'], [140, -24, 3.2, 'tall'], [117, 6, 3.4, 'oak'], [76, -40, 3.2, 'oak'], [104, -30, 3.0, 'tall'],
          [-76, -34, 3.4, 'oak'], [-108, -22, 3.2, 'tall'], [-112, 0, 3.6, 'oak'], [-145, 30, 3.3, 'tall'], [-122, 62, 3.8, 'oak'], [-146, -26, 3.4, 'oak'],
          [-110, 78, 3.5, 'oak'], [-40, 176, 3.8, 'oak'], [-46, 166, 3.2, 'tall'], [62, 186, 3.4, 'oak'], [120, 150, 3.6, 'oak'], [128, 118, 3.3, 'oak'],
          [134, 96, 3.0, 'tall'], [160, 100, 3.8, 'oak'], [170, 74, 3.4, 'oak'], [162, -10, 3.6, 'oak'], [180, 0, 3.0, 'tall'], [-168, 20, 3.6, 'oak'],
          [-172, -10, 3.4, 'oak'], [-176, 62, 3.2, 'tall'], [30, 212, 3.6, 'oak'], [92, 236, 3.4, 'oak'], [140, 200, 3.8, 'oak'], [-20, 204, 3.4, 'oak'],
          [74, 196, 3.2, 'tall'], [56, 222, 3.0, 'oak'], [150, 150, 3.4, 'tall']];
        S.lone = [];
        for (const [x, z, s, kind] of LONE) { const ok = clear(x, z, s * 0.8); S.lone.push([x, z, ok]); if (ok) addTree(x, z, s, kind, 21); }
        // willows on both banks (a few metres back from the water, not by the Harlond or where the landing path runs)
        const c = { x: 0, z: 0, yaw: 0 };
        for (let d = 60, i = 0; d < MT.lengths.river - 40; d += 34 + 22 * H(i, 2, 95), i++) {
          ctx.routeAt(RIVER, d, c);
          const nx = Math.cos(c.yaw), nz = -Math.sin(c.yaw), side = H(i, 3, 96) < 0.5 ? 1 : -1, off = HALF + 6 + 4 * H(i, 4, 97);
          const x = c.x + nx * side * off, z = c.z + nz * side * off;
          if (ctx.routeDist(RIVER, x, z) < HALF + 5) continue;
          if (ctx.routeDist(QUAY, x, z) < 18 || ctx.routeDist(MT.paths.landing, x, z) < 10 || Math.hypot(x - S.southJetty[0], z - S.southJetty[1]) < 8) continue;
          let ok = true;
          for (const [R0, pad] of RECTS) if (inRect(x, z, R0, pad + 3)) ok = false;
          for (const [pts, m] of ROUTES) if (ctx.routeDist(pts, x, z) < m + 2) ok = false;
          if (ctx.routeDist(MT.rammas.north, x, z) < 6 || ctx.routeDist(MT.rammas.south, x, z) < 6) ok = false;
          if (!ok) continue;
          addTree(x, z, 2.8 + 0.8 * H(i, 5, 98), 'willow', 40 + i);
        }
      }

      // ================================================================ Mindolluin
      // Cliffs of grey rock where its slopes are steep, dark pines in clumps on its lower slopes and spurs, and snow lying
      // on its top (the base colours the ground snow-white above about 100 m; these are the drifts that give it shape).
      // All kept 76 m and more from the city's centre (the walls run into the rock: city.js).
      {
        const slope = (x, z) => { const e = 3; return Math.hypot(groundY(x + e, z) - groundY(x - e, z), groundY(x, z + e) - groundY(x, z - e)) / (2 * e); };
        const onMtn = (x, z) => mountainY(x, z) > groundY(x, z) - 0.01 && MT.cityR(x, z) > 78;
        const cRock = L(0x85827c), cRockD = L(0x6a6764), cRockL = L(0x9c978e);
        S.rocks = 0;
        let x2 = 0, z2 = 0;
        for (let i = 0, made = 0; i < 900 && made < 16; i++) {
          const x = -230 + 440 * H(i, 1, 100), z = -78 - 220 * H(i, 2, 100);
          if (!onMtn(x, z)) continue;
          const y = groundY(x, z), sl = slope(x, z);
          if (y < 12 || y > 175 || sl < 0.55) continue;
          // favour the face toward the field (east) and the spurs either side of the city
          if (H(i, 3, 100) > 0.35 + 0.5 * sm((z + 200) / 100)) continue;
          made++;
          for (let c = 0; c < 3; c++) {
          if (c > 0 && H(i, c, 109) < 0.3) continue;
          S.rocks++;
          const s = (5 + 7 * H(i, 4, 100)) * (c ? 0.55 + 0.2 * H(i, c, 108) : 1), e3 = 3;
          if (c) { const a = H(i, c, 107) * TAU, d = 4 + 3 * c; x2 = x + Math.sin(a) * d; z2 = z + Math.cos(a) * d; } else { x2 = x; z2 = z; }
          const y2 = groundY(x2, z2);
          const gx = (groundY(x2 + e3, z2) - groundY(x2 - e3, z2)) / (2 * e3), gz = (groundY(x2, z2 + e3) - groundY(x2, z2 - e3)) / (2 * e3);
          // up the slope (the slab's local +z), its normal tipped a little downhill so the downhill face stands as a cliff
          const nrm = new THREE.Vector3(-gx, 1, -gz).normalize(), up = new THREE.Vector3(0, 1, 0).lerp(nrm, 0.3).normalize();
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-gx, -gz) + (H(i, 5, 100) - 0.5) * 0.6));
          M4.compose(V3.set(x2, y2 + s * 0.12, z2), q, SC3.set(s * (0.45 + 0.2 * H(i, 7 + c, 100)), s * (0.5 + 0.35 * H(i, 8 + c, 100)), s * (0.4 + 0.15 * H(i, 9 + c, 100))));
          addGeo(CRAGG, M4, (ny) => [ny > 0.55 ? cRockL : ny < 0.1 ? cRockD : cRock, 0.92 + 0.1 * Math.max(0, ny)]);
          }
        }
        // pines: clumps on the lower slopes and the spurs, and a few out on the lower ground by the mountain's foot
        for (let ci = 0, made = 0; ci < 400 && made < 10; ci++) {
          const x = -220 + 420 * H(ci, 1, 110), z = -80 - 170 * H(ci, 2, 110);
          if (!onMtn(x, z)) continue;
          const y = groundY(x, z);
          if (y < 6 || y > 90 || slope(x, z) > 1.3) continue;
          made++;
          const n = 4 + Math.floor(H(ci, 3, 110) * 4);
          for (let k = 0; k < n; k++) {
            const a = k * 2.4 + H(ci, k, 111), rr = k === 0 ? 0 : 3 + 7 * H(ci, k, 112), px = x + Math.sin(a) * rr, pz = z + Math.cos(a) * rr;
            if (!onMtn(px, pz)) continue;
            const py = groundY(px, pz);
            if (py < 3 || py > 100) continue;
            const s = 1.6 + 1.2 * H(ci, k, 113);
            pines.push({ x: px, y: py, z: pz, s, rot: H(ci, k, 114) * TAU, hex: H(ci, k, 115) < 0.5 ? 0xffffff : 0xe2ecdc });
          }
        }
        // snow: drifts lying along the slope on the upper mountain, thickest on the peak
        const sp = [], sc = [];
        const cSnow = lin(0xf1f3f5), cSnowS = lin(0xc9d0dc);
        const DOME = ctx.jitterGeo(new THREE.IcosahedronGeometry(1, 0), 0.25, 120);
        for (let i = 0, made = 0; i < 600 && made < 16; i++) {
          const x = -150 + 260 * H(i, 1, 121), z = -200 - 190 * H(i, 2, 121), y = groundY(x, z);
          if (y < 128 || y > groundY(-20, -300) - 14) continue;
          // not on a sharp crest (a drift there would sit on it like a cap)
          if (Math.min(groundY(x + 9, z), groundY(x - 9, z), groundY(x, z + 9), groundY(x, z - 9)) < y - 9) continue;
          made++;
          const gx = (groundY(x + 3, z) - groundY(x - 3, z)) / 6, gz = (groundY(x, z + 3) - groundY(x, z - 3)) / 6;
          const nrm = new THREE.Vector3(-gx, 1, -gz).normalize();
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm);
          const s = 9 + 10 * sm((y - 128) / 70) + 4 * H(i, 3, 121);
          M4.compose(V3.set(x, y - 1.1, z), q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), H(i, 4, 121) * TAU)), SC3.set(s, 1.5 + 0.05 * s, s * 0.75));
          addGeo(DOME, M4, (ny) => [ny > 0.55 ? cSnow : cSnowS, 0.92 + 0.1 * Math.max(0, ny)], { p: sp, c: sc });
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
        g.computeVertexNormals();
        ctx.add(ctx.world, g, snowMat, 0, 0, 0, { noShadow: true });
        S.snowMat = snowMat;
      }

      // ---- the instanced trees
      {
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
        const inst = (geo, mat, list, fn) => {
          const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
          m.count = list.length;
          list.forEach((c, i) => { fn(c, m4); m.setMatrixAt(i, m4); m.setColorAt(i, lin(c.hex !== undefined ? c.hex : 0xffffff)); });
          m.frustumCulled = false;
          ctx.root.add(m);
          return m;
        };
        S.crownMesh = inst(crownGeo, crownMat, crowns, (c, o) => o.compose(p.set(c.x, c.y, c.z), q.setFromEuler(e.set(0, c.rot, 0)), sc.set(c.sx, c.sy, c.sz)));
        S.orchardMesh = inst(orchardGeo, orchardMat, orchards, (c, o) => o.compose(p.set(c.x, c.y, c.z), q.setFromEuler(e.set(0, c.rot, 0)), sc.set(c.sx, c.sy, c.sz)));
        S.pineMesh = inst(pineGeo, pineMat, pines, (c, o) => o.compose(p.set(c.x, c.y, c.z), q.setFromEuler(e.set(0, c.rot, 0)), sc.set(c.s, c.s * (1.05 + 0.2 * Math.sin(c.rot * 3)), c.s)));
        trunks.forEach((t) => { t.hex = 0x6e5338; });
        S.trunkMesh = inst(trunkGeo, trunkMat, trunks, (t, o) => o.compose(p.set(t.x, t.y, t.z), q.setFromEuler(e.set(0, t.yaw, 0)), sc.set(t.w, t.h, t.w)));
        S.treeCount = { crowns: crowns.length, orchards: orchards.length, pines: pines.length, trunks: trunks.length };
      }

      // ================================================================ reeds
      // Clumps in the shallows along the banks, thicker on the inside of the bends; none at the Harlond or where the
      // ships pass close.
      {
        const pos = [], col = [], c0 = lin(0x6f8a44), c1 = lin(0xb0b870), cB = lin(0x7a5a3a);
        const at = { x: 0, z: 0, yaw: 0 };
        let clumps = 0;
        for (let d = 30, i = 0; d < MT.lengths.river - 20 && clumps < 26; d += 18 + 16 * H(i, 1, 130), i++) {
          ctx.routeAt(RIVER, d, at);
          const nx = Math.cos(at.yaw), nz = -Math.sin(at.yaw), side = H(i, 2, 130) < 0.5 ? 1 : -1;
          const ex = at.x + nx * side * (HALF - 0.6), ez = at.z + nz * side * (HALF - 0.6);
          if (ctx.routeDist(QUAY, ex, ez) < 14 || Math.hypot(ex - S.southJetty[0], ez - S.southJetty[1]) < 7 || Math.hypot(ex + 85, ez - 124) < 10) continue;
          if (ctx.routeDist(MT.paths.ships, ex, ez) < 9) continue;
          clumps++;
          const n = 5;
          for (let k = 0; k < n; k++) {
            const a = k * 2.4 + H(i, k, 131) * 2, rr = 0.3 + 1.3 * H(i, k, 132);
            const x = ex + Math.sin(a) * rr + nx * side * (H(i, k, 133) - 0.5) * 1.6, z = ez + Math.cos(a) * rr + nz * side * (H(i, k, 133) - 0.5) * 1.6;
            const h = 1.5 + 1.0 * H(i, k, 134), lean = (H(i, k, 135) - 0.5) * 0.5, yaw = H(i, k, 136) * TAU, w = 0.08;
            const b = Math.min(WL - 0.2, topY(x, z) - 0.05), tx = x + Math.sin(yaw) * lean, tz = z + Math.cos(yaw) * lean;
            for (let s = 0; s < 3; s++) {
              const a0 = yaw + s * TAU / 3, a1 = yaw + (s + 1) * TAU / 3;
              pos.push(x + Math.sin(a0) * w, b, z + Math.cos(a0) * w, x + Math.sin(a1) * w, b, z + Math.cos(a1) * w, tx, WL + h, tz);
              col.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b);
            }
            if (k === 1) {
              const hy = WL + h * 0.8, hx = lerp(x, tx, 0.8), hz = lerp(z, tz, 0.8), r = 0.1;
              for (let s = 0; s < 3; s++) {
                const a0 = s * TAU / 3, a1 = (s + 1) * TAU / 3;
                const P0 = [hx + Math.sin(a0) * r, hy, hz + Math.cos(a0) * r], P1 = [hx + Math.sin(a1) * r, hy, hz + Math.cos(a1) * r];
                pos.push(...P0, ...P1, hx, hy + 0.36, hz);
                col.push(cB.r, cB.g, cB.b, cB.r, cB.g, cB.b, cB.r, cB.g, cB.b);
              }
            }
          }
        }
        // reed's local y for the wind is its world y: shift so the sway starts at the water (the wind takes y - 0.4)
        const g = new THREE.BufferGeometry();
        const arr = new Float32Array(pos); for (let i = 1; i < arr.length; i += 3) arr[i] -= WL;
        g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.computeVertexNormals();
        const mesh = new THREE.Mesh(g, reedMat);
        mesh.position.y = WL;
        mesh.frustumCulled = false;
        ctx.root.add(mesh);
        S.reedClumps = clumps;
      }

      // the static world, all in one
      {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(SCo, 3));
        g.computeVertexNormals();
        ctx.add(ctx.world, g, staticMat, 0, 0, 0, { noShadow: true });
        S.staticTris = SP.length / 9;
      }
      // the houses keep the fly camera over their roofs
      ctx.addCamFloor((x, z) => {
        for (const h of S.houses) { const px = x - h.cx, pz = z - h.cz, a = px * h.dx + pz * h.dz, b = -px * h.dz + pz * h.dx; if (Math.abs(a) < h.hl && Math.abs(b) < h.hw) return h.top; }
        return null;
      });

      // ================================================================ smoke
      // One instanced mesh of soft faceted puffs, each with its own colour and see-through-ness: the Darkness's banks, the
      // low smoke of the end and the start, and the columns from every fire (emitters gathered on the first frame, when
      // city.js has shared its fires).
      {
        let g = ctx.jitterGeo(new THREE.IcosahedronGeometry(1, 0), 0.25, 31);
        g = g.index ? g.toNonIndexed() : g;
        // lit from below by the fires: the faces turned down a little warmer and brighter, the tops darker
        { const p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; const k = 0.82 + 0.22 * cy; for (let j = 0; j < 3; j++) col.set([k * (1 + 0.12 * Math.max(0, -cy)), k, k * (1 - 0.05 * Math.max(0, -cy))], (i + j) * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
        const aA = new THREE.InstancedBufferAttribute(new Float32Array(SMOKE_MAX), 1);
        aA.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('aAlpha', aA);
        const m = keyed(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, flatShading: true, roughness: 1, metalness: 0, transparent: true, depthWrite: false, emissive: lin(0x000000) }), 'pel-smoke');
        m.onBeforeCompile = (sh) => {
          sh.vertexShader = 'attribute float aAlpha;\nvarying float vAlpha;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlpha = aAlpha;');
          // faces turned side-on to the eye fade out, so a puff's outline is soft rather than a hard polygon
          sh.fragmentShader = 'varying float vAlpha;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vAlpha;')
            .replace('#include <tonemapping_fragment>', 'gl_FragColor.a *= smoothstep(0.05, 0.75, abs(dot(normal, normalize(vViewPosition))));\n#include <tonemapping_fragment>');
        };
        const mesh = new THREE.InstancedMesh(g, m, SMOKE_MAX);
        const z0 = new THREE.Matrix4().makeScale(0, 0, 0), cs = lin(C.smoke);
        for (let i = 0; i < SMOKE_MAX; i++) { mesh.setMatrixAt(i, z0); mesh.setColorAt(i, cs); }
        mesh.count = 0;
        mesh.frustumCulled = false;
        mesh.renderOrder = 3;
        ctx.root.add(mesh);
        S.smoke = { mesh, aA, mat: m, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color(),
          cBank: lin(0x4a3028), cBankDay: lin(0x8a7a70), cLow: lin(0x5c4a42), cCol: lin(0x4c423c), cColDay: lin(0x6c625a), cEmber: lin(0xff8a3a), cGold: lin(0xffc070),
          emDark: lin(0x3a1a0e), emDay: lin(0x1a1816), list: null };
        // the Darkness's banks: over Mindolluin's flanks and shoulders (high), round the far fields north, south and east
        // (lower), and a few over the field itself (high enough to keep clear of the city's top as the camera sees it)
        const banks = [];
        const push = (x, y, z, sx, sy, sz) => {
          // which go first when the wind from the sea tears them away: the south-east ones (e 0) to the north-west (e 1)
          const r = Math.hypot(x, z - 40) || 1, se = ((-x) * 0.707 + (z - 40) * 0.707) / r;
          const e = clamp01(0.5 - 0.5 * se + 0.08 * (H(x, z, 140) - 0.5)), east = clamp01((z + 300) / 600), ph = H(x, z, 141) * TAU, spin = H(x, z, 142) * TAU;
          // a bank is two puffs: a long low one, and a rounder one riding on it to one side
          banks.push({ x, y, z, sx, sy: sy * 1.5, sz, e, east, ph, spin });
          const a = spin + 0.6, o = sx * 0.45;
          banks.push({ x: x + Math.cos(a) * o, y: y + sy * 0.55, z: z - Math.sin(a) * o, sx: sx * 0.55, sy: sy * 1.6, sz: sz * 0.7, e: clamp01(e + 0.03), east, ph: ph + 1.1, spin: spin + 1.3 });
        };
        // a bank floats clear of the ground under all of it
        const clearY = (x, z, sx, sy, sz) => { let m = -1e9; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) m = Math.max(m, groundY(x + a * sx, z + b * sz)); return m + sy * 0.55 + 3; };
        // over the mountain's face behind the city, wreathing it (in the home view's frame)
        for (let i = 0; i < 10; i++) {
          const x = -180 + 360 * (i + 0.5) / 10 + (H(i, 1, 143) - 0.5) * 24, z = -100 - 70 * H(i, 2, 143), sx = 34 + 14 * H(i, 4, 143), sy = 6 + 3 * H(i, 5, 143), sz = 20 + 8 * H(i, 6, 143);
          const y = Math.max(clearY(x, z, sx * 0.6, sy, sz * 0.6), 52 + 20 * H(i, 3, 143));
          if (y < 110) push(x, y, z, sx, sy, sz);
        }
        // low on the mountain's flanks either side of the city
        for (const sg of [1, -1]) push(sg * (105 + 20 * H(sg, 1, 147)), 46 + 6 * H(sg, 2, 147), -88, 34, 6, 22);
        // round the far fields north and south (at the edges of the home view) and east (behind it)
        for (let i = 0; i < 8; i++) { const sgn = i % 2 ? 1 : -1, x = sgn * (160 + 80 * H(i, 1, 144)), z = -50 + 220 * (Math.floor(i / 2) + H(i, 2, 144)) / 4, sx = 38 + 14 * H(i, 4, 144), sy = 7 + 3 * H(i, 5, 144), sz = 28 + 10 * H(i, 6, 144); push(x, Math.max(clearY(x, z, sx, sy, sz), 30 + 22 * H(i, 3, 144)), z, sx, sy, sz); }
        for (let i = 0; i < 4; i++) push(-140 + 280 * (i + H(i, 1, 145)) / 4, 52 + 20 * H(i, 2, 145), 250 + 70 * H(i, 3, 145), 44, 9, 30);
        // and high over the field (the side views see them)
        for (let i = 0; i < 3; i++) push(-90 + 190 * (i + H(i, 1, 146)) / 3, 96 + 14 * H(i, 2, 146), 10 + 120 * H(i, 3, 146), 34, 6, 26);
        S.banks = banks;
        // the low smoke over the field (the end's and the start's), each with how far it is from the east (it rolls in
        // from there)
        const lows = [];
        for (let i = 0; i < 20; i++) {
          const x = -150 + 300 * ((i % 5) + H(i, 1, 150)) / 5, z = -10 + 230 * (Math.floor(i / 5) + H(i, 2, 150)) / 4;
          lows.push({ x, y: Math.max(0, groundY(x, z)) + 5 + 3 * H(i, 3, 150), z, sx: 22 + 8 * H(i, 4, 150), sy: 9 + 3 * H(i, 5, 150), sz: 20 + 6 * H(i, 6, 150), e: clamp01(1 - (z + 10) / 240) * 0.85 + 0.15 * H(i, 7, 150), ph: H(i, 8, 150) * TAU });
        }
        // and three close round the gate (the gate is mended under them)
        for (const [x, z] of [[0, 14], [-20, 4], [20, 4]]) lows.push({ x, y: 5, z, sx: 22, sy: 7, sz: 18, e: 0.95, ph: x });
        S.lows = lows;
      }

      // ================================================================ birds: crows and gulls
      // One instanced mesh: a little faceted body, two wings that flap (in the shader, from each bird's flap angle), a
      // tail; crows dark, gulls white with grey wings and dark tips. Shown larger than life so they read across a room.
      {
        const pos = [], col = [], wing = [];
        const v = (x, y, z, c, w) => { pos.push(x, y, z); col.push(c, c, c); wing.push(w); };
        const T3 = (a, b, c, k, w) => { v(...a, k[0], w[0]); v(...b, k[1], w[1]); v(...c, k[2], w[2]); };
        const nose = [0, 0.02, 0.55], tail = [0, 0.02, -0.42], l = [-0.13, 0, 0.02], r = [0.13, 0, 0.02], tp = [0, 0.12, 0.08], bt = [0, -0.1, 0.05];
        const Z = [0, 0, 0], K = [1, 1, 1], Kd = [0.85, 0.85, 0.85];
        for (const [a, b] of [[l, tp], [tp, r], [r, bt], [bt, l]]) { T3(nose, a, b, K, Z); T3(tail, b, a, Kd, Z); }
        // wings: shoulder to tip (the tip vertices flagged), each two triangles; darker toward the tip
        for (const s of [-1, 1]) {
          const sf = [0.09 * s, 0.03, 0.14], sb = [0.09 * s, 0.03, -0.1], tf = [0.95 * s, 0.03, -0.02], tb = [0.88 * s, 0.03, -0.2], mf = [0.52 * s, 0.03, 0.12];
          T3(sf, mf, sb, [1, 0.95, 1], [0, 0.5, 0]); T3(sb, mf, tb, [1, 0.95, 0.6], [0, 0.5, 1]); T3(mf, tf, tb, [0.95, 0.55, 0.6], [0.5, 1, 1]);
        }
        T3([0, 0.02, -0.36], [-0.14, 0.02, -0.62], [0.14, 0.02, -0.62], [0.9, 0.8, 0.8], [0, 0, 0]);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.setAttribute('aWing', new THREE.Float32BufferAttribute(wing, 1));
        g.computeVertexNormals();
        const aF = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS), 1);
        aF.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('aFlap', aF);
        const bm = keyed(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), 'pel-birds');
        bm.onBeforeCompile = (sh) => {
          sh.vertexShader = 'attribute float aWing;\nattribute float aFlap;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            // a wing turns about the shoulder (x 0.09): the inner half a little, the tip fully
            'if (aWing > 0.0) { float sx = sign(transformed.x); float wx = abs(transformed.x) - 0.09; float an = aFlap * (0.55 + 0.45 * aWing);',
            '  transformed.y += wx * sin(an); transformed.x = sx * (0.09 + wx * cos(an)); }',
          ].join('\n'));
        };
        const mesh = new THREE.InstancedMesh(g, bm, BIRDS);
        for (let i = 0; i < BIRDS; i++) { mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); mesh.setColorAt(i, lin(0xffffff)); }
        mesh.frustumCulled = false;
        ctx.root.add(mesh);
        S.birds = { mesh, aF, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3() };
        // crows: perched on the burned farms' blackened posts and walls, and on the Rammas near the breach
        const RMb = RAM.filter((R) => !R.tower && Math.hypot(R.cx - MT.rammas.breach.at[0], R.cz - MT.rammas.breach.at[1]) < 40 && Math.hypot(R.cx - MT.rammas.breach.at[0], R.cz - MT.rammas.breach.at[1]) > 14);
        const perchList = S.crowPerches.slice();
        for (let i = 0; i < 2 && i < RMb.length; i++) perchList.push([RMb[i].cx - RMb[i].nx * 0.3, RMb[i].top, RMb[i].cz - RMb[i].nz * 0.3]);
        const crowCol = lin(0x2a282c);
        const crows = [];
        const groups = [
          { c: [96, 34, -4], R: 20, n: 0 },     // north pocket
          { c: [-94, 32, -2], R: 18, n: 0 },    // south pocket
          { c: [112, 38, 56], R: 24, n: 0 },    // over the north field and the breach
          { c: [62, 40, 192], R: 22, n: 0 },    // out east
        ];
        for (let i = 0; i < 14 && perchList.length; i++) {
          const P = perchList[(i * 5) % perchList.length];
          // group by nearest centre
          let gi = 0, bd = 1e9; groups.forEach((G, k) => { const d = Math.hypot(G.c[0] - P[0], G.c[2] - P[2]); if (d < bd) { bd = d; gi = k; } });
          const off = (i % 3) * 0.35;
          crows.push({ px: P[0] + off * 0.6, py: P[1] + 0.16, pz: P[2] + off * 0.3, yaw: H(i, 1, 160) * TAU, gi, k: groups[gi].n++, seed: i + 0.37,
            lift: T.horns[0] + 0.4 + 2.6 * H(i, 2, 160) + (gi === 3 ? 5 : 0), settle: 556 + 14 * H(i, 3, 160) });
        }
        S.crowGroups = groups; S.crows = crows; S.crowCol = crowCol;
        // gulls: resting on the Harlond's bollards and the jetty's posts, and floating north of the quay
        const gperch = [];
        for (const b of S.bollards) gperch.push([b[0], b[1] + 0.12, b[2], 0]);
        for (const p of S.jettyPosts) gperch.push([p[0], p[1] + 0.12, p[2], 0]);
        for (const [x, z] of [[-96, 131], [-92, 135], [-99.5, 127.5], [-88, 129]]) gperch.push([x, WL + 0.08, z, 1]);
        const gulls = [];
        const gullCol = lin(0xf2f0ea);
        for (let i = 0; i < 10 && i < gperch.length; i++) {
          const P = gperch[i];
          gulls.push({ px: P[0], py: P[1], pz: P[2], water: P[3], yaw: H(i, 1, 170) * TAU, seed: i + 0.61, lift: T.shipsSeen + 0.5 + 3.5 * H(i, 2, 170), settle: 526 + 16 * H(i, 3, 170), k: i });
        }
        S.gulls = gulls; S.gullCol = gullCol;
        mesh.count = crows.length + gulls.length;
        crows.forEach((c, i) => mesh.setColorAt(i, crowCol));
        gulls.forEach((c, i) => mesh.setColorAt(crows.length + i, gullCol));
        mesh.instanceColor.needsUpdate = true;
        S.crowTap = -1e9; S.gullTap = -1e9; S.gullTapI = 0;
        { const q = new URLSearchParams(location.search); if (q.has('crowsAt')) S.crowTap = Number(q.get('crowsAt')); if (q.has('gullAt')) S.gullTap = Number(q.get('gullAt')); }
      }

      // ================================================================ labels
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      const gp = (x, z, lift) => V(x, topY(x, z) + (lift || 0), z);
      ctx.tag('pelennor', () => S.tagPel1 || (S.tagPel1 = gp(108, -20, 0.2)), { r: 10 });
      ctx.tag('pelennor', () => S.tagPel2 || (S.tagPel2 = gp(-112, 30, 0.2)), { r: 10 });
      {
        const R = RAM.filter((r) => !r.tower).sort((a, b) => Math.hypot(a.cx - 138, a.cz - 54) - Math.hypot(b.cx - 138, b.cz - 54))[0];
        if (R) ctx.tag('rammas', () => S.tagRam1 || (S.tagRam1 = V(R.cx, R.top, R.cz)), { r: 5 });
        const R2 = RAM.filter((r) => !r.tower).sort((a, b) => Math.hypot(a.cx - 30, a.cz - 184) - Math.hypot(b.cx - 30, b.cz - 184))[0];
        if (R2) ctx.tag('rammas', () => S.tagRam2 || (S.tagRam2 = V(R2.cx, R2.top, R2.cz)), { r: 5 });
      }
      ctx.tag('causeway', () => S.tagCw1 || (S.tagCw1 = gp(1.5, 96, 0.1)), { r: 4 });
      ctx.tag('causeway', () => S.tagCw2 || (S.tagCw2 = gp(7, 206, 0.1)), { r: 4 });
      ctx.tag('anduin', () => S.tagAn1 || (S.tagAn1 = V(-150, WL, 104)), { r: 9 });
      ctx.tag('anduin', () => S.tagAn2 || (S.tagAn2 = V(-60, WL, 214)), { r: 9 });
      ctx.tag('harlond', () => S.tagHar || (S.tagHar = V(-108, QTOP, 100)), { r: 5 });
      ctx.tag('mindolluin', () => S.tagMin1 || (S.tagMin1 = ctx.spots.MINDOLLUIN.clone()), { r: 20 });
      ctx.tag('mindolluin', () => S.tagMin2 || (S.tagMin2 = gp(96, -150, 0)), { r: 14 });
      ctx.tag('heroHill', () => S.tagHill || (S.tagHill = gp(MT.heroHill[0], MT.heroHill[1], 0.1)), { r: 7 });
      S.crowTagPos = new THREE.Vector3(); S.crowTag2 = new THREE.Vector3(); S.gullTagPos = new THREE.Vector3();
      ctx.tag('crows', () => S.crowTagPos, {
        r: 3,
        onTap(now) {
          const p = ctx.cycle.t;
          if (now - S.crowTap < 12 || !S.crowsPerched) return;
          S.crowTap = now;
          ctx.sound.play('wings', S.crowTagPos.x, S.crowTagPos.y, S.crowTagPos.z);
          void p;
        },
      });
      ctx.tag('crows', () => S.crowTag2, { r: 3 });
      ctx.tag('gulls', () => S.gullTagPos, {
        r: 3,
        onTap(now) {
          if (now - S.gullTap < 10) return;
          // a resting gull (the next in turn) takes off, circles and comes back; while they're all up, just a cry
          ctx.sound.play('gull', S.gullTagPos.x, S.gullTagPos.y, S.gullTagPos.z);
          if (!S.gullsPerched) return;
          S.gullTap = now; S.gullTapI = (S.gullTapI + 1) % S.gulls.length;
        },
      });
      S.ctx = ctx;
      // for checking: window.__pel
      window.__pel = S;
    },

    update(t, dt, ctx) {
      const p = ctx.cycle.t, Lt = ctx.light;
      if (!S.found) { S.found = true; gather(ctx); }
      const day = Lt.day, dark = Lt.dark, warm = Lt.warm;

      // ---- the water
      {
        const U = S.waterU;
        U.uT.value = t;
        const goldK = warm * (1 - dark);
        if (!S.wc) S.wc = { sh: U.uShallow.value.clone(), dp: U.uDeep.value.clone(), shD: S.ctx.lin(0x4a5250), dpD: S.ctx.lin(0x333e40), shG: S.ctx.lin(0x2a6068), dpG: S.ctx.lin(0x163a4e), gold: S.ctx.lin(0xffb860), red: S.ctx.lin(0x5a2a1a), hor: S.ctx.lin(0xf2b86a) };
        const W = S.wc;
        U.uShallow.value.copy(W.sh).lerp(W.shG, 0.6 * goldK).lerp(W.shD, 0.6 * dark);
        U.uDeep.value.copy(W.dp).lerp(W.dpG, 0.6 * goldK).lerp(W.dpD, 0.6 * dark);
        U.uSpark.value.setRGB(0.42, 0.42, 0.38).multiplyScalar(0.25 + 0.75 * day).lerp(W.gold, goldK * 0.8).lerp(W.red, 0.6 * dark);
        U.uGold.value.copy(W.gold).multiplyScalar(0.3 * goldK);
        // in the Darkness the water holds a dull red sheen of the fires under the smoke
        U.uSkyR.value.copy(W.red).multiplyScalar(0.6 * dark);
        U.uSkyH.value.copy(W.hor).multiplyScalar(0.3 * goldK).lerp(W.red, 0.5 * dark);
        U.uDayW.value = sm((day - 0.5) / 0.4);
      }
      // ---- the snow: faintly pale under the Darkness (lit by the fires' glow on the smoke)
      S.snowMat.emissive.setRGB(0.09, 0.06, 0.06).multiplyScalar(dark);

      updateSmoke(t, p, ctx);
      updateBirds(t, p, ctx);
    },
  });

  // ------------------------------------------------------------------ first frame: what to smoke
  function gather(ctx) {
    const MT = S.MT, T = S.T, K = S.smoke, list = [];
    // the fire trenches: points along the ring's line where it burns (not in the road gaps)
    const tw = (p) => (p < T.trenchesDie[0] ? 1 : p < T.trenchesDie[1] ? 1 - sm((p - T.trenchesDie[0]) / (T.trenchesDie[1] - T.trenchesDie[0])) : p < T.trenchesRelit[0] ? 0 : sm((p - T.trenchesRelit[0]) / (T.trenchesRelit[1] - T.trenchesRelit[0])));
    let ti = 0;
    for (let deg = -64; deg <= 64.1; deg += 16) {
      const [x, z] = MT.polar(MT.trench.r, deg + (ti % 2 ? 2 : -2));
      if (MT.trenchAt(x, z) < 0.6) continue;
      ti++;
      list.push({ x, z, y: ctx.groundY(x, z) + 0.8, n: 6, period: 7.5, ph: ti * 0.29, rise: 18, drift: 1, size: 2.6, alpha: 0.34, kind: 0, w: tw });
    }
    // the first circle's roofs: from city.js's own fires if it shares them (ctx.city.fires: [{ x, y, z }] or [[x, y, z]]),
    // else MT.roofs; each burns from its fire-pot's impact to roofsOut, then smokes thinly until the smoke covers all
    const cf = ctx.city && (ctx.city.fires || ctx.city.fireSpots);
    const roofs = [];
    for (const k in MT.roofs) {
      const R = MT.roofs[k];
      let x = R.x, y = R.y + 0.6, z = R.z;
      if (cf && cf.length) {
        let best = null, bd = 6;
        for (const F of cf) { const fx = F.x !== undefined ? F.x : F[0], fy = F.y !== undefined ? F.y : F[1], fz = F.z !== undefined ? F.z : F[2]; const d = Math.hypot(fx - x, fz - z); if (d < bd) { bd = d; best = [fx, fy, fz]; } }
        if (best) { x = best[0]; y = best[1] + 0.4; z = best[2]; }
      }
      const at = T.roofsAlight[k];
      if (at === undefined) continue;
      roofs.push(k);
      list.push({ x, z, y, n: 4, period: 6, ph: roofs.length * 0.37, rise: 13, drift: 1, size: 2.2, alpha: 0.42, kind: 1,
        w: (p) => (p < at ? 0 : sm((p - at) / 2.5) * (1 - 0.55 * sm((p - T.roofsOut) / 12)) * (1 - sm((p - (T.smokeFull[0] - 3)) / 4))) });
    }
    // the engines the Riders fire
    ctx.spots.ENGINES.forEach((E, i) => {
      const at = T.enginesBurn.at[i];
      list.push({ x: E.x, z: E.z, y: E.y + 4, n: 5, period: 7.5, ph: i * 0.23, rise: 22, drift: 1.2, size: 3.2, alpha: 0.5, kind: 2,
        w: (p) => (p < at ? 0 : sm((p - at) / 3) * (1 - 0.45 * sm((p - at - 40) / 40)) * (1 - sm((p - (T.smokeFull[0] - 3)) / 4))) });
    });
    // the siege towers, at the wall, burning from siegeTowers.burn
    ctx.spots.SIEGE_TOWERS.forEach((S2, i) => {
      const b = T.siegeTowers.burn;
      list.push({ x: S2.to.x, z: S2.to.z, y: S2.to.y + 9, n: 4, period: 6, ph: 0.5 + i * 0.31, rise: 16, drift: 1.1, size: 2.6, alpha: 0.46, kind: 2,
        w: (p) => (p < b[0] ? 0 : sm((p - b[0]) / 3) * (1 - 0.5 * sm((p - b[1] - 20) / 30)) * (1 - sm((p - (T.smokeFull[0] - 3)) / 4))) });
    });
    K.list = list;
  }

  // ------------------------------------------------------------------ smoke
  const _wd = { x: 0, z: 0 };
  function windAt(p) {
    // before the dawn the air is still and the smoke leans a little north; from the dawn the wind from the sea (from the
    // south-east) blows it north-west; under the final smoke it stills again (the same as at 0)
    const k = sm((p - 238) / 14) * (1 - sm((p - 570) / 20));
    _wd.x = lerp(0.45, 0.78, k); _wd.z = lerp(-0.12, -0.62, k);
    return k;
  }
  function updateSmoke(t, p, ctx) {
    const K = S.smoke, T = S.T, Lt = ctx.light, dark = Lt.dark, day = Lt.day, warm = Lt.warm;
    const mesh = K.mesh, cam = ctx.camera.position;
    K.mat.emissive.copy(K.emDay).lerp(K.emDark, dark);
    const wk = windAt(p), strong = 0.6 + 0.8 * wk;
    let n = 0;
    const put = (x, y, z, sx, sy, sz, rx, ry, col, a) => {
      if (n >= mesh.instanceMatrix.count || a < 0.004) return;
      // never a big puff right on the camera
      const dc = Math.hypot(x - cam.x, y - cam.y, z - cam.z) - Math.max(sx, sy, sz);
      a *= sm((dc + 4) / 18);
      if (a < 0.004) return;
      K.p.set(x, y, z); K.q.setFromEuler(K.e.set(rx, ry, 0)); K.s.set(sx, sy, sz);
      mesh.setMatrixAt(n, K.m4.compose(K.p, K.q, K.s));
      mesh.setColorAt(n, col);
      K.aA.setX(n, a);
      n++;
    };
    // ---- the Darkness's banks
    {
      const B = S.banks, tear0 = T.darknessBreaks.split, roll = T.finalSmoke.rollIn;
      for (let i = 0; i < B.length; i++) {
        const b = B[i];
        let A = 0, ox = 0, oy = 0, oz = 0, st = 1;
        const ts = tear0 + 14 * b.e, td = 12;
        if (p < ts) A = 1;
        else if (p < ts + td) {
          const u = (p - ts) / td, uu = u * u;
          A = 1 - sm(u * 1.05);
          ox = 170 * uu * 0.78; oz = 170 * uu * -0.62; oy = 26 * u; st = 1 + 0.9 * u;
        } else if (p >= roll[0]) {
          const v = clamp01((p - roll[0] - 8 * (1 - b.east)) / 10);
          A = sm(v); oz = (1 - ease(v)) * 220; oy = (1 - v) * 14;
        }
        if (A <= 0.003) continue;
        // slow drift (whole turns per 600 s)
        const dx = 7 * Math.sin(p * TAU / 300 + b.ph), dz = 5 * Math.sin(p * TAU / 200 + b.ph * 1.3);
        K.c.copy(K.cBank).lerp(K.cBankDay, 0.6 * (1 - dark));
        // gold light catches the edges of the banks as they tear away
        if (p > tear0 && p < 290) K.c.lerp(K.cGold, 0.4 * warm * (1 - A * 0.5));
        put(b.x + ox + dx, b.y + oy, b.z + oz + dz, b.sx * st, b.sy, b.sz / Math.sqrt(st), 0, b.spin + 0.05 * Math.sin(p * TAU / 600 + b.ph), K.c, 0.42 * A);
      }
    }
    // ---- the low smoke (at the start, thinning; at the end, rolling in from the east)
    {
      const sk = ctx.smokeAt(t), lifting = p < 300 || p >= T.smokeFull[0];
      for (const b of S.lows) {
        const A = sm((sk * 1.6 - b.e - 0.25) / 0.5);
        if (A <= 0.003) continue;
        const oz = lifting ? 0 : (1 - A) * 60, oy = lifting ? (1 - A) * 9 : 0, k = lifting ? 0.65 + 0.35 * A : 1;
        const bob = 0.8 * Math.sin(p * TAU / 60 + b.ph);
        K.c.copy(K.cLow).lerp(K.cBankDay, 0.35 * (1 - dark));
        put(b.x + 3 * Math.sin(p * TAU / 150 + b.ph), b.y + oy + bob, b.z + oz, b.sx * k, b.sy * k, b.sz * k, 0, b.ph, K.c, 0.62 * A);
      }
    }
    // ---- the columns
    if (K.list) for (const E of K.list) {
      const w = E.w(p);
      if (w <= 0.002) continue;
      for (let k = 0; k < E.n; k++) {
        const u = ((p / E.period + k / E.n + E.ph) % 1 + 1) % 1;
        const rise = Math.pow(u, 0.8) * E.rise * (0.6 + 0.4 * w), drift = (u * u * 7 + u * 1.5) * strong * E.drift;
        const sc = E.size * (0.6 + 1.15 * u) * sm(u / 0.07) * (1 - sm((u - 0.6) / 0.4)) * (0.55 + 0.45 * w);
        if (sc < 0.02) continue;
        K.c.copy(K.cCol).lerp(K.cColDay, (1 - dark) * 0.7);
        // the fire's glow on the smoke just over it, in the Darkness and the dusk
        K.c.lerp(K.cEmber, (0.2 + 0.35 * dark) * Math.pow(1 - u, 6) * (E.kind === 1 && p > T.roofsOut ? 0.2 : 1));
        put(E.x + _wd.x * drift + 0.6 * Math.sin(u * 7 + E.ph * 9 + k), E.y + rise, E.z + _wd.z * drift + 0.6 * Math.cos(u * 5 + k * 2), sc, sc * 0.8, sc, u * 1.3 + k, u * 2.1 + E.ph * 5, K.c, E.alpha * w * (1 - 0.45 * u));
      }
    }
    void day;
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    K.aA.needsUpdate = true;
  }

  // ------------------------------------------------------------------ birds
  const _o = { x: 0, y: 0, z: 0 }, _o2 = { x: 0, y: 0, z: 0 }, _ship = { x: 0, z: 0, yaw: 0 };
  // a loop out of a perch, up and round once, back to it (offsets from the perch)
  function loopAt(R, Hh, th0, tau, out) {
    const th = th0 + TAU * tau, env = Math.sin(Math.PI * Math.min(1, tau * 1.1));
    out.x = R * (Math.cos(th) - Math.cos(th0)) * env;
    out.z = R * (Math.sin(th) - Math.sin(th0)) * env;
    out.y = Hh * Math.pow(Math.sin(Math.PI * tau), 0.8);
    return out;
  }
  function setBird(i, x, y, z, yaw, pitch, roll, s, flap) {
    const B = S.birds;
    B.p.set(x, y, z); B.q.setFromEuler(B.e.set(pitch, yaw, roll, 'YXZ')); B.s.set(s, s, s);
    B.mesh.setMatrixAt(i, B.m4.compose(B.p, B.q, B.s));
    B.aF.setX(i, flap);
  }
  // where a flyer in the air is: circling round a centre (cx, cy, cz) at radius R, its own phase
  function circle(cx, cy, cz, R, w, ph, tt, out) {
    const a = tt * w + ph;
    out.x = cx + Math.cos(a) * R; out.z = cz + Math.sin(a) * R; out.y = cy + 2.2 * Math.sin(tt * TAU / 20 + ph * 3);
    return a;
  }
  function updateBirds(t, p, ctx) {
    const T = S.T, crows = S.crows, gulls = S.gulls, MT = S.MT;
    let perchedAny = false;
    // ---- crows
    const tapS = t - S.crowTap;
    for (let i = 0; i < crows.length; i++) {
      const c = crows[i], G = S.crowGroups[c.gi];
      // up from their lift (the horns) until they settle (sunset); a little hop and bob while perched
      const upA = sm((p - c.lift) / 4.5), dnA = sm((p - c.settle) / 7);
      const air = upA * (1 - dnA);
      const w = (c.gi % 2 ? -1 : 1) * TAU / 26, ph = c.k * 1.9 + c.seed;
      const cx = G.c[0] + 10 * Math.sin(p * TAU / 150 + c.gi), cz = G.c[2] + 10 * Math.cos(p * TAU / 120 + c.gi);
      const a = circle(cx, G.c[1] + c.k * 1.5, cz, G.R * (0.8 + 0.2 * Math.sin(c.seed * 5)), w, ph, p, _o);
      if (air <= 0.001) {
        perchedAny = true;
        let x = c.px, y = c.py, z = c.pz, yaw = c.yaw + 0.5 * Math.sin(t * 0.37 + c.seed * 4) * sm(Math.sin(t * 0.21 + c.seed) * 2), flap = -1.25;
        // the tap moment: they burst up, wheel round once and settle again
        if (tapS >= 0 && tapS < 12) {
          const s = tapS - (c.seed % 1) * 0.8;
          if (s > 0 && s < 10) {
            const tau = s / 10;
            loopAt(6 + c.k * 1.5, 7 + c.k, c.yaw, tau, _o2);
            loopAt(6 + c.k * 1.5, 7 + c.k, c.yaw, Math.min(1, tau + 0.01), _o);
            x += _o2.x; y += _o2.y; z += _o2.z;
            yaw = Math.atan2(_o.x - _o2.x, _o.z - _o2.z);
            const flying = sm(s / 0.5) * (1 - sm((s - 9.3) / 0.6));
            flap = lerp(-1.25, 0.7 * Math.sin(t * 13 + c.seed * 3), flying);
          }
        }
        setBird(i, x, y, z, yaw, 0, 0, 1.0, flap);
        continue;
      }
      // in the air: blend from the perch (or to it), with an arc up out of it
      const hx = -Math.sin(a) * w, hz = Math.cos(a) * w;
      let x = _o.x, y = _o.y, z = _o.z, yaw = Math.atan2(hx * 1, hz * 1), pitch = 0;
      if (air < 1) {
        const k = ease(air), arc = Math.sin(Math.PI * k) * 5;
        x = lerp(c.px, _o.x, k); z = lerp(c.pz, _o.z, k); y = lerp(c.py, _o.y, k) + arc;
        const going = p < 400;
        const tx = going ? _o.x - c.px : c.px - _o.x, tz = going ? _o.z - c.pz : c.pz - _o.z;
        yaw = Math.atan2(tx, tz) * (1 - sm((k - 0.75) / 0.25) * (going ? 1 : 0)) + (going ? yaw * sm((k - 0.75) / 0.25) : 0);
        if (!going && k < 0.25) yaw = Math.atan2(hx, hz);
        pitch = going ? -0.35 * (1 - k) : 0.2 * k;
      }
      const gl = 0.5 + 0.5 * Math.sin(t * TAU / 5 + c.seed * 2.3);
      const flap = air < 1 ? 0.75 * Math.sin(t * 14 + c.seed * 3) : (gl > 0.55 ? 0.6 * Math.sin(t * 11 + c.seed * 3) : 0.12 + 0.05 * Math.sin(t * 2 + c.seed));
      setBird(i, x, y, z, yaw, pitch, -0.3 * Math.sign(w) * air, 1.0, flap);
    }
    S.crowsPerched = perchedAny;
    {
      const c0 = crows[0];
      if (c0) { const m = S.birds.mesh; m.getMatrixAt(0, S.birds.m4); S.crowTagPos.setFromMatrixPosition(S.birds.m4); }
      const c1 = crows[crows.length - 1];
      if (c1) { S.birds.mesh.getMatrixAt(crows.length - 1, S.birds.m4); S.crowTag2.setFromMatrixPosition(S.birds.m4); }
    }
    // ---- gulls: resting at the Harlond; when the black sails are seen they lift and fly down the river to them, wheel
    // over the first ship as it comes up, then over the Harlond, and settle again in the afternoon
    const sU = T.ships.up, shipK = ease((p - sU[0]) / (sU[1] - sU[0]));
    ctx.routeAt(MT.paths.ships, MT.lengths.ships * shipK, _ship);
    let gPerched = false;
    const gTapS = t - S.gullTap;
    for (let i = 0; i < gulls.length; i++) {
      const g = gulls[i], bi = crows.length + i;
      const upA = sm((p - g.lift) / 4), dnA = sm((p - g.settle) / 8), air = upA * (1 - dnA);
      // the centre they wheel round: over the ship as it comes (with the gulls ahead of it at first), then the Harlond
      const toHar = sm((p - (T.landing - 4)) / 14);
      const ccx = lerp(_ship.x, -104, toHar), ccz = lerp(_ship.z, 118, toHar), R = lerp(10, 18, toHar) + 3 * Math.sin(g.seed * 4);
      const w = (i % 2 ? 1 : -1) * TAU / 14;
      const a = circle(ccx, -2.2 + 11 + (i % 4) * 1.6, ccz, R, w, g.k * 0.63 * TAU / 2, p, _o);
      if (air <= 0.001) {
        gPerched = true;
        let x = g.px, y = g.py + (g.water ? 0.06 * Math.sin(t * 1.3 + g.seed * 5) : 0), z = g.pz, yaw = g.yaw + (g.water ? 0.3 * Math.sin(t * 0.11 + g.seed) : 0.4 * Math.sin(t * 0.3 + g.seed * 3)), flap = -1.2;
        if (i === S.gullTapI && gTapS >= 0 && gTapS < 10) {
          const s = gTapS;
          if (s < 9.4) {
            const tau = s / 9.4;
            loopAt(9, 9, g.yaw, tau, _o2); loopAt(9, 9, g.yaw, Math.min(1, tau + 0.01), _o);
            x += _o2.x; y += _o2.y; z += _o2.z;
            yaw = Math.atan2(_o.x - _o2.x, _o.z - _o2.z);
            const fl = sm(s / 0.5) * (1 - sm((s - 8.8) / 0.6));
            flap = lerp(-1.2, 0.6 * Math.sin(t * 9 + g.seed * 3), fl);
          }
        }
        setBird(bi, x, y, z, yaw, 0, 0, 1.15, flap);
        continue;
      }
      const hx = -Math.sin(a) * w, hz = Math.cos(a) * w;
      let x = _o.x, y = _o.y, z = _o.z, yaw = Math.atan2(hx, hz), pitch = 0;
      if (air < 1) {
        const k = ease(air), arc = Math.sin(Math.PI * k) * 4;
        x = lerp(g.px, _o.x, k); z = lerp(g.pz, _o.z, k); y = lerp(g.py, _o.y, k) + arc;
        const going = p < 500;
        const tx = going ? _o.x - g.px : g.px - _o.x, tz = going ? _o.z - g.pz : g.pz - _o.z;
        if (Math.hypot(tx, tz) > 0.5) yaw = Math.atan2(tx, tz);
        pitch = going ? -0.3 * (1 - k) : 0.2 * k;
      }
      const gl = 0.5 + 0.5 * Math.sin(t * TAU / 6 + g.seed * 2.3);
      const flap = air < 1 ? 0.65 * Math.sin(t * 9 + g.seed * 3) : (gl > 0.6 ? 0.55 * Math.sin(t * 8 + g.seed * 3) : 0.18 + 0.05 * Math.sin(t * 1.7 + g.seed));
      setBird(bi, x, y, z, yaw, pitch, -0.35 * Math.sign(w) * air, 1.15, flap);
    }
    S.gullsPerched = gPerched;
    {
      const m = S.birds.mesh;
      m.getMatrixAt(crows.length, S.birds.m4); S.gullTagPos.setFromMatrixPosition(S.birds.m4);
      m.instanceMatrix.needsUpdate = true;
      S.birds.aF.needsUpdate = true;
    }
  }
})();
