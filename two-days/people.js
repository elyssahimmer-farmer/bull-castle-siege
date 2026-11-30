// people.js: the full figures of the two-day Siege of the Bull Castle (600 s; DESIGN.md §5, §6, §8, §9, "Gentle
// handling", decisions 17-22; SIEGE.times in index.html is the source of truth for every time). Every figure is an
// approved character (characters/*.js) driven by its own FigureKit.Script, which fills the 600 s exactly and matches at
// the seam: everyone is back at their day-one morning place under the final mist (586-596).
//
// The rigs (one draw each) are grouped by WHEN their people are on stage, not by who they are, and a whole rig is hidden
// (mesh.visible false: no draw, no triangles) whenever none of its people is showing:
//   W  the castle's people and the Lion commander, always: the lady (gatehouse; down the hatch before 452 and up on the
//      west mid-tower, where she points west at 500 and raises her arms at 568; back under the mist), the damsel (her
//      paving stones, the wipe at 63, into the gatehouse while T1 and T3 strike near her), the trumpeter (the dusk
//      horn 218, the answer 505.5, the triumph 567.5/573.5/579.5), the commander at the Lion banner.
//   A  two Bull archers on the gatehouse: shoot at every Bull volley, duck as every Lion volley lands; one drops back
//      behind the parapet at 105.4 and at 490.4 (decision 20; ctx.people.archerFalls) and his mate helps him up and down
//      the hatch; off the gatehouse front from 452 (T3's first stone breaks it at 460).
//   E  T1's crew of five and T2's crew of three: treadwheels, the rope, stones, triggers, the capstan, for every T1/T2
//      shot of both days; into the tents at dusk, out again by 400; back to the camp after their last shots of day two.
//   X  two Lion gunners (guns 3 and 4: every one of their gunShots) and four ram men (Lion soldiers off duty, lionGuard
//      without his camp): day one's ram pushed, swung, run out of when the roof is dented and dragged back to the park;
//      three of them run up with two buckets and a torch at night; day two's ram over the causeway, abandoned at 506.
//   T3 two engineers who walk T3's treadwheels and pull its trigger for its three shots (460, 505, 528).
//   N  the night: the Lion guard (out at dusk, sits, dozes 276-283, asleep to 311, wakes, runs, throws water, beats the
//      flames with a hide to 322.5, stands watch, back to camp at dawn), the four raiders (postern 258, run, wait,
//      creep, tear the hide, set the bundle, light it, run home, a quiet cheer), two Bull carpenters on the south-west
//      tower carrying planks and hammering the timber patch (252-270).
//   K  four Lion carpenters: two mend T1 by lantern at night, nail the new hides on the ram at dawn and peg T3's frame;
//      two ride the first two carts in with the column and tip the four baskets of earth into T3's box.
//   L1 two Lion knights and their horses at the camp's horse line (day one's knights).
//   L2 the six column knights with lances and pennons (334-591).
//   B  six Bull knights: in the courtyard on day one; the sally out of the postern (509.5), the joust and melee in the
//      east meadow, the line, the chase to the camp's edge, home by the postern under the mist.
//   F  the six Bull friends (gold bordure, bullFriend horses): out of the western woods 502.5, the charge, the fight at
//      clashWest, their line, back into the woods by 594.
// Six knights are unhorsed (SIEGE.times.unhorsed; decisions 20, 25): three Lions, two Bulls and a Bull friend, in the east
// meadow and at clashWest, 529.5-541.4. After a last exchange of strokes each slides from the saddle on the side away
// from his foe, on the open side of the line, and lies still on his back, eyes closed, until the final mist; his foe
// draws back clear; his horse (horses are never hurt) tosses its head and trots off riderless the way it faces, round
// anyone lying down, and grazes until the mist. Every later route (the stand-off, the chase, home, the friends' line)
// keeps clear of the fallen and the grazing horses (detour). No wound, no blood, nobody struck once down.
// Glows: one Points draw for the raider's hooded lantern and the helper's torch (emissive only: no point lights).
// Tap moments are gestures (a salute, a horse's toss, a wave, a call, a brow wipe, the raider's "shh", the guard's yawn,
// a carpenter's mallet wave, a Bull friend raising his lance and pennon). window.__people.check() lists any two figures
// that come closer than they should over the cycle; __people.tris() the triangles showing now.
(function () {
  'use strict';
  const TAU = Math.PI * 2, PI = Math.PI;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const wrapA = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
  const lerpA = (a, b, k) => a + wrapA(b - a) * k;
  const win = (s, a, b, e) => smooth((s - a) / e) * (1 - smooth((s - (b - e)) / e));
  const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const hyp = Math.hypot;
  const CYCLE = 600;

  // ---------- moving steps on a FigureKit.Script ----------
  // A walk that eases up to speed over ra seconds and down over rb, with smooth (jerk-free) ramps.
  function easeAB(L, dur, ra, rb) {
    ra = Math.min(ra, dur * 0.5); rb = Math.min(rb, dur - ra);
    const v = L / Math.max(1e-6, dur - 0.5 * ra - 0.5 * rb);
    const f = (s) => {
      if (s <= 0) return 0;
      if (s >= dur) return L;
      if (s > dur - rb && rb > 0) { const u = (dur - s) / rb; return L - v * rb * (u * u * u - 0.5 * u * u * u * u); }
      if (s < ra) { const u = s / ra; return v * ra * (u * u * u - 0.5 * u * u * u * u); }
      return v * (0.5 * ra + (s - ra));
    };
    f.v = v;
    return f;
  }
  const invEase = (ez, dur, d) => { let a = 0, b = dur; for (let i = 0; i < 40; i++) { const m = 0.5 * (a + b); if (ez(m) < d) a = m; else b = m; } return 0.5 * (a + b); };
  function roundPts(pts, r) {
    if (pts.length < 3 || !r) return pts.map((p) => [p[0], p[1]]);
    const out = [[pts[0][0], pts[0][1]]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1];
      const l1 = hyp(b[0] - a[0], b[1] - a[1]), l2 = hyp(c[0] - b[0], c[1] - b[1]);
      if (l1 < 1e-3 || l2 < 1e-3) continue;
      const rr = Math.min(r, l1 * 0.45, l2 * 0.45);
      const p = [b[0] - (b[0] - a[0]) / l1 * rr, b[1] - (b[1] - a[1]) / l1 * rr], q = [b[0] + (c[0] - b[0]) / l2 * rr, b[1] + (c[1] - b[1]) / l2 * rr];
      for (let k = 0; k <= 6; k++) {
        const u = k / 6, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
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
    const p = this.p, c = this.c;
    d = clamp(d, 0, this.L);
    let i = 1;
    while (i < p.length - 1 && c[i] < d) i++;
    const k = (d - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]);
    out[0] = lerp(p[i - 1][0], p[i][0], k); out[1] = lerp(p[i - 1][1], p[i][1], k);
    return out;
  };
  const _pa = [0, 0], _pb = [0, 0];
  Path.prototype.yaw = function (d) {
    const a = this.xz(Math.max(0, Math.min(d, this.L - 0.5) - 0.3), _pa), b = this.xz(Math.min(this.L, Math.max(d, 0.5) + 0.3), _pb);
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  };
  Path.prototype.near = function (x, z) {
    let best = 1e9, bd = 0;
    for (let i = 1; i < this.p.length; i++) {
      const ax = this.p[i - 1][0], az = this.p[i - 1][1], ex = this.p[i][0] - ax, ez = this.p[i][1] - az, L2 = ex * ex + ez * ez;
      const u = clamp(((x - ax) * ex + (z - az) * ez) / Math.max(1e-9, L2), 0, 1), dd = hyp(x - ax - ex * u, z - az - ez * u);
      if (dd < best) { best = dd; bd = this.c[i - 1] + u * Math.sqrt(L2); }
    }
    return bd;
  };
  // the points of a path between d0 and d1 (inclusive), for a route along part of it
  Path.prototype.sub = function (d0, d1) {
    const out = [this.xz(d0, [0, 0])];
    for (let i = 1; i < this.p.length - 1; i++) if (this.c[i] > d0 + 0.05 && this.c[i] < d1 - 0.05) out.push([this.p[i][0], this.p[i][1]]);
    out.push(this.xz(d1, [0, 0]));
    return out;
  };
  // a parallel polyline `o` metres to the left of travel
  function offsetPts(pts, o) {
    return pts.map((q, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = hyp(dx, dz) || 1;
      return [q[0] + dz / L * o, q[1] - dx / L * o];
    });
  }

  // The general moving step: pos(s, out) gives x, z, yaw for s in 0..dur. Sampled at 60 Hz once; the speed (turning on
  // the spot counted as stepping, o.turnR metres per radian) drives the stride phase of every gait in the set, so the
  // feet (or hooves) stay planted whatever the speed does.
  function pushMove(S, dur, pos, set, o) {
    o = o || {};
    const n = Math.max(2, Math.ceil(dur * 60)), dt = dur / n;
    const X = new Float32Array(n + 1), Z = new Float32Array(n + 1), Y = new Float64Array(n + 1), V = new Float32Array(n + 1);
    const tmp = [0, 0, 0];
    for (let i = 0; i <= n; i++) {
      pos(i * dt, tmp);
      X[i] = tmp[0]; Z[i] = tmp[1]; Y[i] = i ? Y[i - 1] + wrapA(tmp[2] - Y[i - 1]) : tmp[2];
    }
    const tr = o.turnR || 0;
    for (let i = 0; i <= n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n, i + 1), h = (b - a) * dt;
      V[i] = hyp(X[b] - X[a], Z[b] - Z[a]) / h + tr * Math.abs(Y[b] - Y[a]) / h;
    }
    V[0] = 0.5 * V[1]; V[n] = 0.5 * V[n - 1];
    const G = set.gaits, PH = G.map(() => new Float64Array(n + 1));
    for (let g = 0; g < G.length; g++) {
      PH[g][0] = o.phase0 || 0;
      for (let i = 1; i <= n; i++) {
        const v = 0.5 * (V[i] + V[i - 1]), a = Math.sqrt(clamp(v / G[g].vmax, 0, 1));
        PH[g][i] = PH[g][i - 1] + v * dt / (G[g].stride * Math.max(0.35, a)) * TAU;
      }
    }
    const ph = new Float64Array(G.length), yf = o.y;
    return S._push(dur, (s, I) => {
      const u = clamp(s / dt, 0, n), i = Math.min(n - 1, Math.floor(u)), k = u - i;
      for (let g = 0; g < G.length; g++) ph[g] = PH[g][i] + (PH[g][i + 1] - PH[g][i]) * k;
      const v = V[i] + (V[i + 1] - V[i]) * k, x = X[i] + (X[i + 1] - X[i]) * k, z = Z[i] + (Z[i + 1] - Z[i]) * k;
      return { x, z, y: typeof yf === 'function' ? yf(x, z, s) : yf, yaw: Y[i] + (Y[i + 1] - Y[i]) * k, pose: set.pose(v, ph, s, I, x, z),
        lift: 0, pitch: 0, hide: false, tag: typeof o.tag === 'function' ? o.tag(s) : o.tag, v };
    });
  }
  function pushPath(S, pts, dur, set, o) {
    o = o || {};
    const R = new Path(roundPts([[S.x, S.z]].concat(pts), o.round === undefined ? 1.2 : o.round));
    const ez = easeAB(R.L, dur, o.ra === undefined ? 0.7 : o.ra, o.rb === undefined ? 0.7 : o.rb), ey = o.endYaw;
    const st = pushMove(S, dur, (s, out) => {
      const d = ez(s);
      R.xz(d, out);
      let y = R.yaw(d);
      if (ey !== undefined) y = lerpA(y, ey, smooth(1 - (R.L - d) / 0.6));
      out[2] = y;
    }, set, Object.assign({ turnR: ey !== undefined ? 0.5 : 0 }, o));
    st.path = R; st.ez = ez;
    return st;
  }
  function pathPlan(S, pts, v, o) {
    o = o || {};
    const R = new Path(roundPts([[S.x, S.z]].concat(pts), o.round === undefined ? 1.2 : o.round));
    const ra = o.ra === undefined ? 0.7 : o.ra, rb = o.rb === undefined ? 0.7 : o.rb;
    const dur = R.L / v + 0.5 * (ra + rb), ez = easeAB(R.L, dur, ra, rb);
    return { R, dur, ez, at: (px, pz) => invEase(ez, dur, R.near(px, pz)) };
  }
  function pushTurn(S, yaw1, dur, set, o) {
    const x = S.x, z = S.z, y0 = S.yaw;
    return pushMove(S, dur, (s, out) => { out[0] = x; out[1] = z; out[2] = lerpA(y0, yaw1, smooth(s / dur)); }, set, Object.assign({ turnR: 0.7 }, o || {}));
  }
  // round a centre m in a pair's own frame (u along, l its left): pos(th) = m + r sin(th) u - r cos(th) l, facing the
  // way it goes
  const arcPos = (m, u, l, r, th, out) => { out[0] = m[0] + r * Math.sin(th) * u[0] - r * Math.cos(th) * l[0]; out[1] = m[1] + r * Math.sin(th) * u[1] - r * Math.cos(th) * l[1]; return out; };
  const arcYaw = (m, u, l, r, th, sg) => { const a = arcPos(m, u, l, r, th, [0, 0]), b = arcPos(m, u, l, r, th + sg * 0.01, [0, 0]); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
  function pushArcG(S, m, u, l, r, th0, th1, dur, set, o) {
    o = o || {};
    const ez = easeAB(Math.abs(th1 - th0), dur, 0.8, 0.8), sg = Math.sign(th1 - th0) || 1;
    return pushMove(S, dur, (s, out) => {
      const th = th0 + sg * ez(s);
      arcPos(m, u, l, r, th, out);
      out[2] = arcYaw(m, u, l, r, th, sg);
    }, set, o);
  }
  // visibility windows [fade in from, fully in, fade out from, fully out] → 0..1
  const visAt = (W, t) => {
    if (!W) return 1;
    for (const w of W) {
      if (t < w[0] || t >= w[3]) continue;
      if (t < w[1]) return smooth((t - w[0]) / (w[1] - w[0]));
      if (t < w[2]) return 1;
      return 1 - smooth((t - w[2]) / (w[3] - w[2]));
    }
    return 0;
  };
  const ALWAYS = null;
  const SEAM_IN = (a) => [a, a + 1.5, 700, 701];          // fades in at a and stays to the end of the cycle
  const FROM0 = (b) => [-10, -9, b, b + 1.5];              // shows from the start and fades out at b

  window.Scene.register({
    name: 'people',
    init(ctx) {
      const THREE = ctx.THREE, K = ctx.figureKit, M = window.Motion, B = ctx.Blocky, P = K.P, CH = window.CHARACTERS || {};
      const SG = ctx.SIEGE, T = SG.times, spots = ctx.spots, CA = ctx.castle || window.CASTLE || null;
      const SW = ctx.siege || window.SIEGEWORKS || {}, N3 = ctx.t3 || (SW && SW.t3) || null, CARTS = ctx.carts || null;
      const need = ['lionKnight', 'bullKnight', 'bullFriend', 'horse', 'engineer', 'gunner', 'lady', 'damsel', 'trumpeter', 'carpenter', 'raider', 'lionGuard', 'siegeSoldier', 'bullArcher'];
      for (const k of need) if (!CH[k]) { console.warn('people: missing character ' + k); return; }
      const KA = CH.bullKnight.anim, KP = CH.bullKnight.poses, RIDE = CH.bullKnight.ride, HA = CH.horse.anim, HG = CH.horse.gaits;
      const EN = CH.engineer, GU = CH.gunner, LA = CH.lady, DA = CH.damsel, TR = CH.trumpeter, CP = CH.carpenter, LG = CH.lionGuard, RD = CH.raider, SS = CH.siegeSoldier;
      const AP = SS.poses.archer, SPEAR = SS.poses.spear;
      const ground = (x, z) => ctx.surfaceY(x, z);
      const kit = ctx.kit;
      const all = [];
      this.all = all;
      const LKEY = (k, alt) => (window.LABELS && window.LABELS[k] ? k : alt);
      const O = (...a) => Object.assign({}, ...a);
      const snap = (S) => ({ x: S.x, z: S.z, yaw: S.yaw, y: S.y });
      const asXZ = (p, d) => (p ? (Array.isArray(p) ? [p[0], p.length > 2 ? p[2] : p[1]] : [p.x, p.z]) : d);
      const addLook = (p, x, z, yaw, tx, tz, w, lim) => { p.hy += K.lookYaw(x, z, yaw, tx, tz, lim || 1.1) * (w === undefined ? 1 : w); return p; };
      const lk = (p, h, tx, tz, w) => addLook(p, h.x, h.z, h.yaw, tx, tz, w);
      const mixKeys = (p, q, w, keys) => { if (w <= 0) return p; for (const k of keys) p[k] += (q[k] - p[k]) * w; return p; };
      const ARMS_HEAD = ['hx', 'hy', 'hz', 'af0', 'af1', 'ao0', 'ao1', 'at0', 'at1', 'e0', 'e1'];
      const UPPER = ['lean', 'twist', 'roll'].concat(ARMS_HEAD);
      const CHEER = { af0: 2.5, af1: 2.5, e0: 0.45, e1: 0.45, ao0: 0.45, ao1: 0.45, at0: 0, at1: 0, hx: -0.18, lean: -0.05 };
      const cheer = (t, base, seed, amt) => { const p = P(O(base, CHEER)), s = Math.sin(t * 5 + seed); p.e0 += 0.35 * Math.max(0, s); p.e1 += 0.35 * Math.max(0, -s); p.y += 0.02 * Math.abs(s); return amt === undefined || amt >= 1 ? p : K.mix(P(base), p, amt); };
      const startle = (p, s, at) => { const k = win(s - at, 0, 1.3, 0.25); p.lean -= 0.12 * k; p.hx -= 0.12 * k; p.af1 += 0.5 * k; p.e1 += 0.6 * k; return p; };
      const MIST = T.mistFull;                               // [586, 596]

      // ================= the rigs =================
      const RIG = {};
      for (const n of ['W', 'A', 'E', 'X', 'XR', 'T3', 'N', 'K', 'L1', 'L2', 'B', 'F']) RIG[n] = kit.makeRig();   // (integration: XR, the ram men, apart from the gunners, so they cost nothing while they rest)
      const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

      // ---- W: the castle's people and the commander ----
      const lady = { f: LA.build(ctx, B, kit, RIG.W), kind: 'lady', key: 'lady', seed: 3.3, rig: 'W' };
      const damsel = { f: DA.build(ctx, B, kit, RIG.W), kind: 'damsel', key: 'damsel', seed: 6.7, rig: 'W' };
      const trump = { f: TR.build(ctx, B, kit, RIG.W), kind: 'trumpeter', key: 'trumpeter', seed: 5.1, rig: 'W' };
      const cmd = { f: CH.lionKnight.build(ctx, B, kit, RIG.W), kind: 'knight', key: 'lionKnight', seed: 9.3, rig: 'W', side: 'lion' };
      // the damsel's step (a worn block behind her crenel, so the sill is at her hip) and the paving stones she carries
      const DS = (CA && CA.damsel) || { x: 7.3, y: SG.curtain.h, z: -12.15, face: 0 };
      const SILL = (CA && CA.sill) || 0.6, STEP = clamp(SILL - damsel.f.hipY, 0, 0.3);
      {
        const stat = RIG.W.node(null, 0, 0, 0), yW = DS.y;
        RIG.W.box(stat, 0xb8a47c, 0.62, STEP, 0.5, DS.x, yW + STEP / 2, DS.z + 0.06);
        const st = [[1.85, -12.62, 0.1], [2.2, -12.6, -0.2], [2.02, -12.58, 0.3, 0.12], [-0.75, -11.82, 0.05], [-0.45, -11.84, -0.1]];
        for (const [dx, z, r, up] of st) RIG.W.box(stat, 0xa39d90, 0.3, 0.11, 0.2, DS.x + dx, yW + 0.055 + (up || 0), z, [0, r, 0]);
      }
      // ---- A: two Bull archers on the gatehouse ----
      const arch = [0, 1].map((i) => ({ f: CH.bullArcher.make(ctx, B, kit, RIG.A, { v: i ? 3 : 1 }), kind: 'archer', key: 'bullArchers', seed: 41 + i * 2.1, rig: 'A' }));
      // ---- E: T1's and T2's crews ----
      const ENG_LOOK = [
        { hair: 0xd2a865, beard: 'none' }, { hair: 0x6e4a30, beard: 'short' }, { hair: 0x9a6a3a, beard: 'short', hood: 0x8a6a48 },
        { hair: 0x3e2a1c, beard: 'none', tunic: 0x36589e }, { hair: 0xb88850, beard: 'short' },
        { hair: 0x5a3a24, beard: 'short' }, { hair: 0xc89a5a, beard: 'none', hood: 0xa87848 }, { hair: 0x4a3020, beard: 'none' },
      ];
      const eng = ENG_LOOK.map((o, i) => ({ f: EN.make(ctx, B, kit, RIG.E, o), kind: 'engineer', key: 'engineer', seed: 11 + i * 1.7, rig: 'E' }));
      // ---- X: two gunners and the four ram men ----
      const gun = [{ gi: 3, o: { tools: 'both', hair: 0x5a3a24, beard: 'block' } }, { gi: 4, o: { tools: 'both', hair: 0x8a5a34, beard: 'none', cap: 0x2a4478 } }]
        .map((g) => ({ f: GU.make(ctx, B, kit, RIG.X, g.o), gi: g.gi, kind: 'gunner', key: 'gunner', seed: 31 + g.gi, rig: 'X' }));
      ctx.people = Object.assign(ctx.people || {}, { lionGuns: gun.map((g) => g.gi) });
      const crew = [0, 1, 2, 3].map((i) => ({ f: LG.make(ctx, B, kit, RIG.XR, { shield: 'none', spear: 'none', log: false, prop: 'none', v: i, bucketGround: false }), kind: 'crew', key: 'ramCrew', seed: 51 + i * 1.3, rig: 'XR', i }));
      // the torch for the third ram man at night: a stick and a flame on his left hand, hidden by day
      {
        const f = crew[2].f, n = RIG.XR.node(f.hands[0], 0, 0, 0);
        RIG.XR.limb(n, V3(0, 0.02, 0.0), V3(0, -0.52, 0.04), 0.022, 0.026, 0x6e4a2e, 5);
        RIG.XR.ball(n, RIG.XR.sphere(5, 3), 0xffb050, 0.07, 0, -0.6, 0.05, [1, 1.5, 1]);
        RIG.XR.ball(n, RIG.XR.sphere(4, 2), 0xffe0a0, 0.04, 0, -0.64, 0.05, [1, 1.4, 1]);
        crew[2].torch = n; crew[2].flame = V3(0, -0.62, 0.05);
      }
      // ---- T3: two engineers for the great trebuchet ----
      const t3e = [{ hair: 0x7a5236, beard: 'short', hood: 0x7a5a3e }, { hair: 0xd8b070, beard: 'none', tunic: 0x2b4a8e }]
        .map((o, i) => ({ f: EN.make(ctx, B, kit, RIG.T3, o), kind: 'engineer', key: 'engineer', seed: 61 + i * 1.9, rig: 'T3' }));
      // ---- N: the night ----
      const guard = { f: LG.make(ctx, B, kit, RIG.N, { v: 0 }), kind: 'guard', key: LKEY('lionGuard', 'lionSpears'), seed: 71.3, rig: 'N' };
      const raid = [{ prop: 'lantern', v: 0 }, { prop: 'bundle', v: 1 }, { prop: 'none', v: 2 }, { prop: 'none', v: 3 }]
        .map((o, i) => ({ f: RD.make(ctx, B, kit, RIG.N, o), kind: 'raider', key: 'sallyParty', seed: 81 + i * 1.7, rig: 'N', i, prop: o.prop }));
      const bcarp = [{ prop: 'mallet', tunic: 0xb5322a, hood: 0x7a2420, hair: 0x5a3a24, beard: 'short' }, { prop: 'none', tunic: 0xb5322a, hood: 0x6a3a2a, hair: 0xb88850, beard: 'none' }]
        .map((o, i) => ({ f: CP.make(ctx, B, kit, RIG.N, o), kind: 'carpenter', key: LKEY('bullCarpenter', 'bullSpears'), seed: 91 + i * 1.3, rig: 'N', i }));
      {
        const f = bcarp[1].f, tl = f.chinY - f.hipY, n = RIG.N.node(f.torso, -0.31, tl * 0.93 + 0.17, 0.05);   // (integration: on top of his shoulder, outside the hood, not through his chest)
        RIG.N.box(n, 0xb08452, 0.22, 0.06, 2.0, 0, 0, 0.1);
        bcarp[1].plank = n;
      }
      // ---- K: the Lion carpenters ----
      const carp = [{ prop: 'mallet', hair: 0x6e4529, beard: 'short' }, { prop: 'mallet', hair: 0x3e2a1c, beard: 'short' },
        { prop: 'basket', hair: 0xc89a5a, beard: 'none' }, { prop: 'basket', hair: 0x8a5a34, beard: 'short' }]
        .map((o, i) => ({ f: CP.make(ctx, B, kit, RIG.K, o), kind: 'carpenter', key: LKEY('carpenter', 'engineer'), seed: 101 + i * 1.1, rig: 'K', i, basket: o.prop === 'basket' }));
      // ---- the knights and horses ----
      const KN = [];
      const mkKnight = (rig, side, coat, livery, ch) => {
        const h = CH.horse.make(kit, RIG[rig], { coat, livery });
        const f = CH[ch].build(ctx, B, kit, RIG[rig]);
        const kn = { f, h, side, rig };
        KN.push(kn);
        return kn;
      };
      const LION = [];
      for (let k = 0; k < 8; k++) LION.push(mkKnight(k < 2 ? 'L1' : 'L2', 'lion', k % 3 === 0 ? 'grey' : 'bay', 'lion', 'lionKnight'));
      const BULL = [];
      for (let c = 0; c < 6; c++) BULL.push(mkKnight('B', 'bull', c % 3 === 1 ? 'grey' : 'bay', 'bull', 'bullKnight'));
      const FRI = [];
      for (let c = 0; c < 6; c++) FRI.push(mkKnight('F', 'friend', c % 3 === 2 ? 'grey' : 'bay', 'bullFriend', 'bullFriend'));

      for (const n in RIG) B.finish(RIG[n], ctx.root);
      this.RIG = RIG;
      const figs = [lady, damsel, trump, cmd].concat(arch, eng, gun, crew, t3e, [guard], raid, bcarp, carp);
      for (const a of figs) a.f.floor = ground;
      for (const kn of KN) { kn.f.floor = ground; kn.h.floor = ground; }

      // ================= gaits =================
      const CHARGE = { duty: 0.16, stride: 5.0, speed: 18 };
      function chargeGait(h, ph, amt) {
        const G = HG.gallop, d = G.duty, st = G.stride;
        G.duty = CHARGE.duty; G.stride = CHARGE.stride;
        const p = h.gaits.gallop.gait(ph, amt);
        G.duty = d; G.stride = st;
        return p;
      }
      const horseSets = new Map();
      function horseSet(h, still) {
        if (!still && horseSets.has(h)) return horseSets.get(h);
        const gs = [{ stride: HG.walk.stride, vmax: HG.walk.speed }, { stride: HG.trot.stride, vmax: HG.trot.speed }, { stride: CHARGE.stride, vmax: CHARGE.speed }];
        const set = {
          gaits: gs,
          pose(v, ph, s, I) {
            const w0 = 1 - smooth((v - 1.6) / 0.7), w2 = smooth((v - 4.2) / 1.6), w1 = Math.max(0, 1 - w0 - w2);
            const a = (g) => Math.sqrt(clamp(v / gs[g].vmax, 0, 1));
            let p = null, ws = 0;
            if (w0 > 0.002) { p = h.gaits.walk.gait(ph[0], a(0)); ws = w0; }
            if (w1 > 0.002) { const q = h.gaits.trot.gait(ph[1], a(1)); p = p ? K.mix(p, q, w1 / (ws + w1)) : q; ws += w1; }
            if (w2 > 0.002) { const q = chargeGait(h, ph[2], a(2)); p = p ? K.mix(p, q, w2 / (ws + w2)) : q; ws += w2; }
            const k = smooth(v / 0.3);
            if (k < 1) p = K.mix(still ? still(I.t) : HA.stand(I.t, h.seed), p, k);
            return p;
          },
        };
        if (!still) horseSets.set(h, set);
        return set;
      }
      // on foot: a gait with its own stride (o.stride) easing into standing life
      function footSet(f, base, o) {
        o = o || {};
        const g = o.gait || f, stride = o.stride || g.stride, vmax = o.vmax || 1.2;
        return {
          gaits: [{ stride, vmax }],
          pose(v, ph, s, I) {
            const b = typeof base === 'function' ? base(s, I) : base;
            let p = g.gait(ph[0], Math.sqrt(clamp(v / vmax, 0, 1)), b);
            const k = smooth(v / 0.22);
            if (k < 1) p = K.mix(o.still ? o.still(I) : K.idle(I.t, f.seed, Object.assign({}, f.base, b || {})), p, k);
            return p;
          },
        };
      }
      const holdMin = (S, t, fn) => { if (t > S.T + 0.01) S.holdTo(t, fn); };
      const walkT = (S, pts, speed) => { let x = S.x, z = S.z, L = 0; for (const p of pts) { L += hyp(p[0] - x, p[1] - z); x = p[0]; z = p[1]; } return L / speed; };
      const idleF = (f, seed, base) => (s, I) => ({ pose: K.idle(I.t, seed, base ? O(f.base, base) : f.base) });
      const lookF = (S, f, seed, tx, tz, w, base) => { const h = snap(S); return (s, I) => ({ pose: lk(K.idle(I.t, seed, base ? O(f.base, base) : f.base), h, tx, tz, w === undefined ? 0.7 : w) }); };

      // ================= places =================
      const tents = ((SW.camp && SW.camp.tents) || [{ x: -20, z: 63.5, r: 2.9 }, { x: -31, z: 70, r: 2.8 }, { x: -22, z: 78.5, r: 3 }, { x: 13.5, z: 79, r: 2.8 }]).slice();
      for (const rt of [{ x: 25, z: 81, r: 2.3 }, { x: 34.5, z: 83, r: 2.3 }, { x: -10, z: 72, r: 3.7 }]) if (!tents.some((t) => hyp(t.x - rt.x, t.z - rt.z) < 3)) tents.push(rt);
      // a spot on the side of the tent nearest (x, z) facing it, k places along its side
      const tentSpot = (x, z, k) => {
        let tb = tents[0], bd = 1e9;
        for (const t of tents) { const d = hyp(t.x - x, t.z - z); if (d < bd) { bd = d; tb = t; } }
        const a = Math.atan2(x - tb.x, z - tb.z), r = (tb.r || 2.8) + 0.35, sp = (k || 0) * 0.7 / r;
        const px = tb.x + Math.sin(a + sp) * r, pz = tb.z + Math.cos(a + sp) * r;
        return { x: px, z: pz, yaw: yawTo(px, pz, tb.x, tb.z) };
      };
      const TENT_P = (k) => tentSpot(0, 72, k), TENT_W = (k) => tentSpot(-20, 56, k), TENT_G = (k) => tentSpot(-31, 62, k), TENT_E = (k) => tentSpot(13.5, 70, k), TENT_R = (k) => tentSpot(25, 74, k);
      // the walkways round the horse line (x 19-31, z 63): east of it for the ridge tent, west of it for the bell tent
      const VIA_R = [[35.6, 58], [35.8, 72.0]], VIA_E = [[12.6, 58.5], [12.4, 67]];
      const engFrame = (cx, cz, face) => {
        const d = [Math.sin(face), Math.cos(face)], l = [Math.cos(face), -Math.sin(face)];
        return { face, w: (a, b) => [cx + a * d[0] + b * l[0], cz + a * d[1] + b * l[1]] };
      };
      const pick = (o, names, d) => { if (o) for (const n of names) if (o[n] !== undefined) return o[n]; return d; };
      const T1f = pick(SW.t1, ['face', 'yaw'], Math.atan2(SG.towers.SW[0] - SG.t1[0], SG.towers.SW[1] - SG.t1[1]));
      const T2f = pick(SW.t2, ['face', 'yaw'], Math.atan2(6.5 - SG.t2[0], -11.1 - SG.t2[1]));
      const E1 = engFrame(SG.t1[0], SG.t1[1], T1f), E2 = engFrame(SG.t2[0], SG.t2[1], T2f);
      const t1w = SW.t1 && SW.t1.wheels;
      const ENG = {
        wheelL: asXZ(t1w && t1w[0], E1.w(-1.5, 3.4)), wheelR: asXZ(t1w && t1w[1], E1.w(-1.5, -3.4)), wheelFloor: pick(SW.t1, ['wheelFloor'], 0.16),
        t1Trough: asXZ(pick(SW.t1, ['trough'], null), E1.w(-7.6, 0)), t1Pile: asXZ(pick(SW.t1, ['pile'], null), E1.w(-5.4, -4.4)),
        t1Trigger: asXZ(pick(SW.t1, ['trigger'], null), E1.w(-3.2, 1.9)), t1Catch: asXZ(pick(SW.t1, ['catchAt'], null), E1.w(-9.3, 0)),
        cap: asXZ(pick(SW.t2, ['capstan'], null), E2.w(-4.5, 0)), capR: pick(SW.t2, ['capstanR'], 1.35),
        t2Trough: asXZ(pick(SW.t2, ['trough'], null), E2.w(-7.0, 0)), t2Pile: asXZ(pick(SW.t2, ['pile'], null), E2.w(-3.8, -3.2)),
        t2Trigger: asXZ(pick(SW.t2, ['trigger'], null), E2.w(-3.0, 1.8)),
      };
      this.ENG = ENG;
      const shotsOf = (e) => T.treb.filter((s) => s.engine === e).slice().sort((a, b) => a.release - b.release);
      const T1S = shotsOf('t1'), T2S = shotsOf('t2'), T3S = shotsOf('t3');
      const day1 = (L) => L.filter((s) => s.release < 250), day2 = (L) => L.filter((s) => s.release > 250);
      const watchShot = (p, ct, sh, h) => { const k = win(ct, sh.release, sh.release + 3.4, 0.5); p.hx -= 0.35 * k * (1 - smooth((ct - sh.release - 0.8) / 1.4)); return lk(p, h, sh.at[0], sh.at[2], k); };
      const lastShot = (ct, L) => { let b = null; for (const s of L) if (s.release <= ct + 0.01) b = s; return b; };

      // ================= the ram (siegeworks' when it's there, else the same timeline from SIEGE) =================
      const RT1 = T.ramDay1, RT2 = T.ramDay2;
      const pRam = new Path(SG.ramPath), pBack = new Path(SG.paths.ramBack), pDay2 = new Path(SG.paths.ramDay2);
      const ez1 = easeAB(pRam.L, RT1.arrive - RT1.leave, 2.4, 2.4), ezB = easeAB(pBack.L, RT1.dragBack[1] - RT1.dragBack[0], 2.0, 2.4), ez2 = easeAB(pDay2.L, RT2.atWall - RT2.leave, 2.4, 1.6);
      const _r = [0, 0];
      function ramOwn(ct, out) {
        let yaw;
        if (ct < RT1.leave || ct >= MIST[0] + 4) { pRam.xz(0, _r); yaw = pRam.yaw(0); }
        else if (ct < RT1.dragBack[0]) { const d = ez1(ct - RT1.leave); pRam.xz(d, _r); yaw = pRam.yaw(d); }
        else if (ct < RT1.parkAt) { const d = ezB(ct - RT1.dragBack[0]); pBack.xz(d, _r); yaw = pBack.yaw(d) + PI; }
        else if (ct < RT2.leave) { _r[0] = SG.ramPark[0]; _r[1] = SG.ramPark[1]; yaw = SG.ramParkYaw; }
        else { const d = ez2(ct - RT2.leave); pDay2.xz(d, _r); yaw = pDay2.yaw(d); }
        out.x = _r[0]; out.z = _r[1]; out.yaw = yaw;
        return out;
      }
      let ramAt = ramOwn;
      if (SW.ram && typeof SW.ram.at === 'function') {
        const a = SW.ram.at(140, {}), b = SW.ram.at(490, {});
        if (Math.abs(a.z - 1.6) < 2.5 && hyp(b.x - 10.5, b.z + 8.5) < 2.5) ramAt = (ct, out) => SW.ram.at(ct, out);
        else console.warn('people: ctx.siege.ram is on another timeline; using SIEGE.times');
      }
      const RAM_OD = new Float32Array(CYCLE * 10 + 2);
      {
        const a = {}, b = {};
        ramAt(0, a);
        for (let i = 1; i < RAM_OD.length; i++) { ramAt(Math.min(599.99, i / 10), b); RAM_OD[i] = RAM_OD[i - 1] + hyp(b.x - a.x, b.z - a.z); a.x = b.x; a.z = b.z; }
      }
      const ramOd = (ct) => { const u = clamp(ct * 10, 0, RAM_OD.length - 2), i = Math.floor(u); return RAM_OD[i] + (RAM_OD[i + 1] - RAM_OD[i]) * (u - i); };
      const _ra = {};
      // a point in the shed's frame (lx metres to its left, lz forward) at cycle time ct
      const inShed = (ct, lx, lz, out) => { const r = ramAt(ct, _ra), c = Math.cos(r.yaw), s = Math.sin(r.yaw); out[0] = r.x + s * lz + c * lx; out[1] = r.z + c * lz - s * lx; out[2] = r.yaw; return out; };

      // =====================================================================================================
      // THE CASTLE'S PEOPLE (W) AND THE ARCHERS (A)
      // =====================================================================================================
      const GT = (CA && CA.gatehouseTopY) || SG.gatehouse.h, MH = (CA && CA.midTowerTopY) || SG.midTowerH, WALK = (CA && CA.walkY) || SG.curtain.h;
      const LS = (CA && CA.ladySpots) || {};
      const L_GATE = LS.gate || { x: 0, y: GT, z: -7.35 }, L_WEST = LS.westTower || { x: -21.45, y: MH, z: -28.95 };
      const HG_ = LS.hatchGate || { x: -2.1, y: GT, z: -11.7 }, HW_ = LS.hatchWest || { x: -18.95, y: MH, z: -31.35 };
      const away = (x, y, z) => (CA && CA.awayWindows ? CA.awayWindows(x, y, z) : []);
      // down a roof hatch (the ladder: sinking 2 m over dur) or up one
      const SINK = { sh: 0 };
      const sinkDown = (S, base, dur) => { const h = snap(S); S.hold(dur, (s, I) => ({ pose: base(s, I), y: h.y - 2.1 * smooth(s / dur), tag: SINK })); };
      const riseUp = (S, x, z, yTop, yaw, base, dur) => {
        S.x = x; S.z = z; S.yaw = yaw; S.y = yTop - 2.1;
        S.hold(dur, (s, I) => ({ pose: base(s, I), y: yTop - 2.1 * (1 - smooth(s / dur)), tag: SINK }));
        S.y = yTop;
      };
      // ---------- the lady ----------
      {
        const f = lady.f, seed = lady.seed, x0 = L_GATE.x, z0 = L_GATE.z, y = GT;
        const S = new K.Script(x0, z0, 0, 'lady');
        S.y = y; lady.S = S;
        const st = (tx, tz, k, watch) => { const h = snap(S); return (s, I) => ({ pose: lk(watch ? LA.anim.watch(I.t, seed) : LA.anim.stand(I.t, seed), h, tx, tz, k === undefined ? 0.7 : k) }); };
        const HEART = { af1: 1.25, e1: 1.75, ao1: 0.05, at1: 0.9, hx: 0.05 };
        const heart = (tx, tz, at) => { const h = snap(S); return (s, I) => { const p = LA.anim.stand(I.t, seed); mixKeys(p, P(O(LA.poses.stand, HEART)), win(I.ct, at - 0.1, at + 4.5, 0.6), ARMS_HEAD); return { pose: lk(p, h, tx, tz, 0.9) }; }; };
        const jump = (tx, tz, at) => { const h = snap(S); return (s, I) => ({ pose: startle(lk(LA.anim.stand(I.t, seed), h, tx, tz, smooth((I.ct - at + 2.2) / 1.2)), I.ct, at) }); };
        S.holdTo(14, st(0, 60, 0.3, true));
        S.holdTo(27, st(SG.t1[0], SG.t1[1]));
        S.holdTo(33, jump(-15, -3, 30));
        S.holdTo(52, st(10, 40, 0.5, true));
        S.holdTo(62, jump(-8.5, -11.1, 60));
        S.holdTo(69, st(DS.x, DS.z, 0.8));
        S.holdTo(82, jump(9.6, -11.1, 78));
        S.holdTo(92, st(-10, 44, 0.5, true));
        S.holdTo(100, heart(SG.breach.point[0], SG.breach.point[2], 95));
        S.holdTo(116, st(SG.t2[0], SG.t2[1], 0.5));
        S.holdTo(133, (s, I) => ({ pose: addLook(LA.anim.watch(I.t, seed), x0, z0, 0, 0, lerp(60, 2, smooth((I.ct - 118) / 15)), 0.6) }));
        S.holdTo(150, (s, I) => { const p = LA.anim.stand(I.t, seed); const k = smooth((I.ct - 133) / 2); p.hx += 0.36 * k; p.lean += 0.08 * k; return { pose: p }; });
        S.holdTo(160, st(6, 30, 0.6));
        S.holdTo(206, (s, I) => { const p = LA.anim.stand(I.t, seed); p.hx += 0.26; p.lean += 0.05; startle(p, I.ct, 180); return { pose: p }; });
        S.holdTo(250, st(0, 16, 0.5));
        S.holdTo(300, st(8, 60, 0.4));
        S.holdTo(334, st(SG.ramPark[0], SG.ramPark[1], 0.9, true));
        S.holdTo(341, (s, I) => ({ pose: K.mix(LA.anim.stand(I.t, seed), LA.anim.triumph(I.t, seed), 0.55 * win(I.ct, 336.6, 340.4, 0.8)) }));
        S.holdTo(354, st(0, 40, 0.3));
        S.holdTo(380, (s, I) => ({ pose: addLook(LA.anim.watch(I.t, seed), x0, z0, 0, lerp(72, 40, smooth((I.ct - 356) / 22)), lerp(80, 70, smooth((I.ct - 356) / 22)), 0.8) }));
        S.holdTo(442.5, st(-46, 40, 0.7));
        // down the gatehouse's hatch before T3's first stone, and up on the west mid-tower
        S.walk([[-1.4, -9.0, y], [HG_.x, HG_.z, y]], 1.0, f, { endYaw: PI });
        sinkDown(S, (s, I) => LA.anim.stand(I.t, seed), 1.6);
        const tDown = S.T;
        S.holdTo(452, (s, I) => ({ pose: LA.anim.stand(I.t, seed) }));
        riseUp(S, HW_.x, HW_.z, MH, -PI / 2, (s, I) => LA.anim.stand(I.t, seed), 1.6);
        const tUp = S.T;
        const wx = L_WEST.x + 0.32, wz = L_WEST.z;
        S.walk([[lerp(HW_.x, wx, 0.5), lerp(HW_.z, wz, 0.5) + 0.3, MH], [wx, wz, MH]], 1.0, f, { endYaw: -PI / 2 });
        S.holdTo(457, st(-10, 40, 0.6));
        S.holdTo(464, heart(0.5, -6.6, 460));
        S.holdTo(497.5, st(-46, 40, 0.8, true));
        // she sees the Bull friends coming out of the western woods and points
        const POINT = { af1: 1.7, e1: 0.08, ao1: 0.25, at1: 0, hx: -0.12, lean: -0.03 };
        {
          const h = snap(S);
          S.holdTo(508, (s, I) => { const p = LA.anim.stand(I.t, seed); const k = win(I.ct, T.relief.seen - 1.2, T.relief.seen + 6.5, 0.9); mixKeys(p, P(O(LA.poses.stand, POINT)), k, ARMS_HEAD); return { pose: lk(p, h, -90, 10, 0.9) }; });
        }
        S.holdTo(522, st(-56, 10, 0.8, true));
        S.holdTo(545, st(-44, 20, 0.8));
        S.holdTo(566.6, st(-10, 50, 0.5));
        const TA = T.triumph2.ladyArms;
        S.holdTo(583, (s, I) => { const k = win(I.ct, TA - 0.6, TA + 4.8, 0.8) + win(I.ct, TA + 6.6, TA + 11.0, 0.8); return { pose: K.mix(LA.anim.stand(I.t, seed), LA.anim.triumph(I.t, seed), clamp(k, 0, 1)) }; });
        S.walk([[lerp(wx, HW_.x, 0.5), lerp(wz, HW_.z, 0.5) + 0.3, MH], [HW_.x, HW_.z, MH]], 1.0, f, { endYaw: 0 });
        sinkDown(S, (s, I) => LA.anim.stand(I.t, seed), 1.6);
        const tDown2 = S.T;
        S.holdTo(589, (s, I) => ({ pose: LA.anim.stand(I.t, seed) }));
        riseUp(S, HG_.x, HG_.z, GT, 0.6, (s, I) => LA.anim.stand(I.t, seed), 1.6);
        S.walk([[-0.6, -9.1, y]], 0.8, f, { endYaw: 0.2 });
        S.holdTo(595.4, (s, I) => ({ pose: LA.anim.stand(I.t, seed) }));
        S.walk([[x0, z0, y]], 0.8, f, { endYaw: 0 });
        S.holdTo(600, (s, I) => ({ pose: addLook(LA.anim.watch(I.t, seed), x0, z0, 0, 0, 60, 0.3) }));
        lady.vis = [FROM0(tDown - 0.7), [tUp - 1.2, tUp - 0.4, tDown2 - 0.7, tDown2 + 0.1], SEAM_IN(589.4)];
      }
      // ---------- the damsel ----------
      {
        const f = damsel.f, seed = damsel.seed, yW = DS.y, yS = yW + STEP, x0 = DS.x, z0 = DS.z + 0.06, zw = -12.45;
        const S = new K.Script(x0, z0, 0, 'damsel');
        S.y = yS; damsel.S = S;
        const at = (fn) => (s, I) => O(fn(s, I), { y: yS });
        const stand = (tx, tz, k) => at((s, I) => ({ pose: addLook(DA.anim.stand(I.t, seed), x0, z0, 0, tx, tz, k === undefined ? 0.6 : k) }));
        const carry = () => DA.poses.carry;
        const trip = (tStart) => {
          S.holdTo(tStart, stand(0, 40, 0.3));
          S.walk([[x0 + 0.15, zw + 0.05, yW], [x0 + 1.4, zw, yW]], 0.85, f, { endYaw: PI / 2 + 0.3 });
          S.hold(1.3, (s) => ({ pose: K.mix(P(O(DA.poses.stand, { lean: 0.55, hx: 0.25, af0: 0.6, af1: 0.6, e0: 0.4, e1: 0.4 })), P(DA.poses.carry), smooth((s - 0.7) / 0.6)), y: yW }));
          S.walk([[x0 + 0.5, zw + 0.1, yW], [x0 - 0.4, -12.15, yW]], 0.7, f, { endYaw: -0.25, base: carry });
          S.hold(1.2, (s) => ({ pose: K.mix(P(DA.poses.carry), P(O(DA.poses.stand, { lean: 0.5, hx: 0.3, af0: 0.7, af1: 0.7, e0: 0.5, e1: 0.5 })), smooth(s / 0.7)), y: yW }));
          S.walk([[x0 - 0.15, z0 - 0.1, yS], [x0, z0, yS]], 0.7, f, { endYaw: 0 });
        };
        // into the gatehouse by the wall-walk door while a stone comes near her crenel, and back out
        const door = { x: x0 > 0 ? 6.2 : -6.2, z: -12.35 }, vis = [];
        let visFrom = -10;
        const goIn = (tOut, tBack) => {
          S.walk([[lerp(x0, door.x, 0.5), -12.3, yW], [door.x, door.z, yW]], 0.9, f, { endYaw: x0 > 0 ? -PI / 2 : PI / 2 });
          const tIn = S.T;
          vis.push([visFrom, visFrom + 1, tIn - 0.2, tIn + 0.8]);
          S.holdTo(tBack, (s, I) => ({ pose: DA.anim.stand(I.t, seed), y: yW }));
          visFrom = tBack + 0.2;
          S.walk([[lerp(door.x, x0, 0.5), -12.3, yW], [x0, z0, yS]], 0.8, f, { endYaw: 0 });
          void tOut;
        };
        const AW = away(x0, yW, DS.z);
        trip(6.0);
        trip(15.5);
        S.holdTo(26.2, stand(0, 40, 0.3));
        S.holdTo(52, at((s, I) => ({ pose: addLook(DA.anim.stand(I.t, seed), x0, z0, 0, -15, -3, win(I.ct, 27, 34, 0.8)) })));
        // (integration) T2's stone (60) leaves its dust on the parapet face under the crenel at x -7.3, west of the gate:
        // she goes in at the gatehouse's east wall-walk door, out of its west door, leans out of that crenel and wipes
        // the very dust (castle.js clears it from damselWipe), then goes back through and out to her own crenel once the
        // stone at 78 (by her crenel) has struck
        const WC = { x: -7.3, door: -6.2 }, hitAt = T.treb.find((q) => q.damage === 'curtainW.scar');
        S.holdTo(hitAt.impact + 0.9, at((s, I) => ({ pose: startle(addLook(DA.anim.stand(I.t, seed), x0, z0, 0, hitAt.at[0], hitAt.at[2], win(I.ct, 57, 70, 0.6)), I.ct, hitAt.impact) })));
        S.walk([[lerp(x0, door.x, 0.5), -12.3, yW], [door.x, door.z, yW]], 1.0, f, { endYaw: -PI / 2 });
        {
          const tIn1 = S.T;
          vis.push([visFrom, visFrom + 1, tIn1 - 0.2, tIn1 + 0.8]);
          S.holdTo(tIn1 + 0.9, (s, I) => ({ pose: DA.anim.stand(I.t, seed), y: yW }));
          S.x = WC.door; S.z = door.z; S.y = yW; S.yaw = -PI / 2;        // through the gatehouse, unseen
          const tOut1 = T.damselWipe - 2.3;
          S.holdTo(tOut1, (s, I) => ({ pose: DA.anim.stand(I.t, seed), y: yW }));
          visFrom = Math.max(tOut1 - 1.0, tIn1 + 1.0);
          S.walk([[lerp(WC.door, WC.x, 0.5), -12.3, yW], [WC.x, z0, yS]], 0.8, f, { endYaw: 0 });
          S.holdTo(T.damselWipe, at((s, I) => ({ pose: addLook(DA.anim.stand(I.t, seed), WC.x, z0, 0, WC.x, -11.1, 0.8) })));
          S.hold(5.2, at((s) => ({ pose: DA.anim.wipe(s / 5.2, seed) })));
          S.walk([[lerp(WC.x, WC.door, 0.5), -12.3, yW], [WC.door, door.z, yW]], 0.9, f, { endYaw: PI / 2 });
          const tIn2 = S.T;
          vis.push([visFrom, visFrom + 1, tIn2 - 0.2, tIn2 + 0.8]);
          S.holdTo(tIn2 + 0.9, (s, I) => ({ pose: DA.anim.stand(I.t, seed), y: yW }));
          S.x = door.x; S.z = door.z; S.y = yW; S.yaw = PI / 2;
          // stay in while a stone comes near her own crenel (the next away window), then out to it
          const wN = AW.find((w) => w[1] > S.T && w[0] < S.T + 15);
          const tBack = Math.max(S.T + 2.5, wN ? wN[1] + 1 : 0);
          S.holdTo(tBack, (s, I) => ({ pose: DA.anim.stand(I.t, seed), y: yW }));
          visFrom = tBack - 1.0;
          S.walk([[lerp(door.x, x0, 0.5), -12.3, yW], [x0, z0, yS]], 0.8, f, { endYaw: 0 });
        }
        // the rest of day one, the night and day two's dawn at her crenel (it followed the first away window)
        {
          {
            S.holdTo(99.5, at((s, I) => ({ pose: startle(addLook(DA.anim.stand(I.t, seed), x0, z0, 0, SG.breach.point[0], SG.breach.point[2], win(I.ct, 93.5, 99, 0.8)), I.ct, 95) })));
            trip(100);
            S.holdTo(165, at((s, I) => { const p = DA.anim.stand(I.t, seed); p.hx += 0.25 * smooth((I.ct - 120) / 3); return { pose: addLook(p, x0, z0, 0, 0, 1, 0.8) }; }));
            S.holdTo(210, stand(0, 5, 0.7));
            S.holdTo(250, stand(0, 15, 0.5));
            S.holdTo(300, stand(10, 60, 0.4));
            S.holdTo(334, stand(SG.ramPark[0], SG.ramPark[1], 0.9));
            S.holdTo(341, at((s, I) => ({ pose: K.mix(DA.anim.stand(I.t, seed), P(DA.poses.flourish), 0.5 * win(I.ct, 336.8, 340.6, 0.8)) })));
            S.holdTo(380, stand(60, 76, 0.7));
            S.holdTo(440, stand(-46, 40, 0.6));
          }
        }
        for (const w of AW) {
          if (w[1] < S.T || w[0] > 590) continue;
          if (w[0] - 3.2 > S.T) S.holdTo(w[0] - 3.2, stand(0, 30, 0.4));
          goIn(w[0], Math.min(w[1] + 1, 588));
        }
        if (S.T < 490) S.holdTo(500, stand(0, 9, 0.6));
        S.holdTo(522, stand(-50, 10, 0.7));
        S.holdTo(545, stand(34, 24, 0.8));
        S.holdTo(566, stand(10, 50, 0.6));
        const flourish = (s, I) => { const p = P(DA.poses.flourish); p.ao1 += 0.35 * Math.sin(I.t * 7); p.e1 += 0.3 * Math.sin(I.t * 7 + 0.8); return p; };
        S.holdTo(586, at((s, I) => ({ pose: K.mix(DA.anim.stand(I.t, seed), flourish(s, I), clamp(win(I.ct, 567, 573, 0.7) + win(I.ct, 575, 580.5, 0.7), 0, 1)) })));
        S.holdTo(600, stand(0, 40, 0.2));
        vis.push([visFrom, visFrom + 1, 700, 701]);
        damsel.vis = vis;
      }
      // ---------- the trumpeter ----------
      {
        const f = trump.f, seed = trump.seed, y = GT;
        const IDLE = { x: -0.6, z: -10.4, yaw: 0.25 };
        const S = new K.Script(IDLE.x, IDLE.z, IDLE.yaw, 'trumpeter');
        S.y = y; trump.S = S;
        const stand = (tx, tz, k) => { const h = snap(S); return (s, I) => ({ pose: lk(TR.anim.stand(I.t, seed), h, tx, tz, k === undefined ? 0.5 : k) }); };
        const sound = (dur) => (s) => ({ pose: TR.anim.sound(s / dur, seed) });
        const call = (tc) => { S.holdTo(tc - 0.98, stand(0, 40, 0.2)); S.hold(4.0, sound(4.0)); };
        const goTo = (x, z, yaw) => S.walk([[lerp(S.x, x, 0.5) + 0.2, lerp(S.z, z, 0.5), y], [x, z, y]], 0.8, f, { endYaw: yaw });
        S.holdTo(110, stand(0, 40, 0.3));
        S.holdTo(160, stand(0, 2, 0.5));
        S.holdTo(212.5, stand(0, 6, 0.5));
        goTo(0.9, -8.4, 0);
        call(T.duskPause.bullHorn);
        S.holdTo(245.5, stand(0, 15, 0.5));
        goTo(IDLE.x, IDLE.z, IDLE.yaw);
        S.holdTo(336.4, stand(SG.ramPark[0], SG.ramPark[1], 0.7));
        S.holdTo(340, (s, I) => ({ pose: K.mix(TR.anim.stand(I.t, seed), TR.anim.cheer(I.t, seed), 0.5 * win(I.ct, 336.6, 340, 0.8)) }));
        S.holdTo(448.0, stand(-46, 40, 0.5));
        goTo(0.2, -12.95, PI - 0.3);   // (integration: the roof's back edge, clear of T3's stone at 460)
        S.holdTo(463.5, stand(0, -30, 0.4));
        goTo(IDLE.x, IDLE.z, IDLE.yaw);
        S.holdTo(480, stand(9, -2, 0.5));
        S.walk([[-1.0, -11.3, y], [-3.0, -11.0, y], [-4.25, -9.6, y]], 0.8, f, { endYaw: -PI / 2 });
        call(T.relief.answer);
        S.holdTo(511, stand(-60, 10, 0.6));
        goTo(IDLE.x, IDLE.z, IDLE.yaw);
        S.holdTo(564, stand(30, 30, 0.5));
        goTo(1.0, -10.0, 0.05);
        for (const tc of T.triumph2.trumpets) {
          S.holdTo(tc - 0.98 - 0.02, (s, I) => ({ pose: K.mix(TR.anim.cheer(I.t, seed), TR.anim.stand(I.t, seed), smooth((s - 0.6) / 0.6)) }));
          S.hold(4.0, sound(4.0));
        }
        S.holdTo(587, (s, I) => ({ pose: K.mix(TR.anim.cheer(I.t, seed), TR.anim.stand(I.t, seed), smooth((s - 1.0) / 0.8)) }));
        goTo(IDLE.x, IDLE.z, IDLE.yaw);
        S.holdTo(600, stand(0, 40, 0.3));
      }
      // ---------- the Lion commander, by the banner ----------
      const CMD0 = { x: SG.lionBanner[0] - 2.2, z: SG.lionBanner[1] - 1.0 };
      const TAG_CMD = { m: 'foot', lance: 'none', sword: 'hip' };
      {
        const f = cmd.f, seed = cmd.seed;
        const S = new K.Script(CMD0.x, CMD0.z, PI, 'commander');
        cmd.S = S;
        const SIGNAL = { af1: 2.5, e1: 0.25, ao1: 0.25, at1: 0, hx: -0.12 };
        const POINTC = { af1: 1.6, e1: 0.08, ao1: 0.15, hx: -0.06, lean: 0.04 };
        const sig = (list) => (s, I) => { const p = K.idle(I.t, seed, f.base); let w = 0, pw = 0; for (const [a, b, kind] of list) { const k = win(I.ct, a, b, 0.6); if (kind) pw = Math.max(pw, k); else w = Math.max(w, k); } mixKeys(p, P(O(f.base, SIGNAL)), w, ARMS_HEAD); mixKeys(p, P(O(f.base, POINTC)), pw, ARMS_HEAD); p.ao1 += 0.15 * w * Math.sin(I.t * 4); return { pose: addLook(p, CMD0.x, CMD0.z, PI, 0, -20, 0.4), tag: TAG_CMD }; };
        S.holdTo(250, sig([[110.4, 113.8], [204.4, 207.5], [215.4, 218.6]]));
        S.holdTo(569.5, sig([[358.8, 362.4], [364.8, 368.6], [454.6, 458.6, 1], [544.4, 547.6]]));
        const ts = TENT_E(-1);
        S.walk([[lerp(S.x, ts.x, 0.5), lerp(S.z, ts.z, 0.5) - 1], [ts.x, ts.z]], 1.1, f, { endYaw: ts.yaw, tag: TAG_CMD });
        const tOut = S.T + 0.4;
        S.holdTo(590.5, (s, I) => ({ pose: K.idle(I.t, seed, f.base), tag: TAG_CMD }));
        S.x = CMD0.x; S.z = CMD0.z; S.yaw = PI;
        S.holdTo(600, (s, I) => ({ pose: K.idle(I.t, seed, f.base), tag: TAG_CMD }));
        cmd.vis = [FROM0(tOut), SEAM_IN(591.5)];
      }
      // ---------- the two Bull archers on the gatehouse ----------
      const bullV = T.volleys.filter((v) => v.side === 'bull'), lionLand = T.volleys.filter((v) => v.side === 'lion' && v.aim === 'walls').map((v) => v.t + v.flight);
      const ARCH_FALLS = [lionLand.find((t) => t > 104 && t < 107) || 105.4, lionLand.find((t) => t > 489 && t < 492) || 490.4, lionLand.find((t) => t > 470 && t < 473) || 471.4];
      ctx.people.archerFalls = ARCH_FALLS.map((t) => T.volleys.find((v) => Math.abs(v.t + v.flight - t) < 0.01)).filter(Boolean).map((v) => v.t);
      {
        const shootPose = (f, seed, t, ct, h) => {
          let p = K.idle(t, seed, f.base);
          for (const v of bullV) {
            const s = ct - v.t;
            if (s <= -2.8 || s >= 1.7) continue;
            const nock = P(O(f.base, AP.nock)), draw = P(O(f.base, AP.drawLevel)), loose = P(O(f.base, AP.looseLevel));
            if (s < -1.6) p = K.mix(p, nock, smooth((s + 2.8) / 0.8));
            else if (s < 0) p = K.mix(nock, draw, smooth((s + 1.6) / 1.0));
            else if (s < 0.4) p = K.mix(draw, loose, smooth(s / 0.12));
            else p = K.mix(loose, p, smooth((s - 0.4) / 1.2));
          }
          for (const L of lionLand) { const w = win(ct, L - 0.9, L + 1.8, 0.45); if (w > 0) p = K.mix(p, P(O(f.base, AP.duck)), w); }
          return h ? lk(p, h, 0, 40, 0.25) : p;
        };
        const LIE = O(SPEAR.lie, { af0: 0.35, e0: 1.3, at0: 0.9 });
        const fallState = (f, s) => { const k = clamp(s / 0.9, 0, 1), fa = SS.fall(k); return { pose: K.mix(P(f.base), P(O(f.base, LIE)), smooth(k * 1.3)), pitch: fa.pitch, lift: fa.lift, tag: { down: s - 0.6 } }; };
        const riseState = (f, s, dur) => fallState(f, (1 - smooth(s / dur)) * 0.9);
        const KNEEL = { lf0: 1.35, k0: 1.5, lf1: 0.15, k1: 1.45, lean: 0.45, hx: 0.25, af0: 0.9, e0: 0.4, af1: 0.9, e1: 0.4 };
        const S0 = new K.Script(-1.9, -7.35, 0, 'archer0'), S1 = new K.Script(1.9, -7.35, 0, 'archer1');
        S0.y = GT; S1.y = GT;
        arch[0].S = S0; arch[1].S = S1;
        const f0 = arch[0].f, f1 = arch[1].f, s0 = arch[0].seed, s1 = arch[1].seed;
        const shoot = (S, f, seed) => { const h = snap(S); return (s, I) => ({ pose: shootPose(f, seed, I.t, I.ct, h) }); };
        // day one
        S1.holdTo(ARCH_FALLS[0], shoot(S1, f1, s1));
        S1.walk([[1.9, -8.25, GT]], 1.2, f1, { endYaw: 0.2 });
        S1.hold(0.4, (s) => ({ pose: P(O(f1.base, { lean: -0.15, hx: -0.3, af0: 0.9, af1: 0.6 })) }));
        const tDown1 = S1.T;
        // his mate comes over, kneels and helps him up; they go down the hatch together
        S0.holdTo(T.duskPause.helpersOut[0] + 1.5, shoot(S0, f0, s0));
        S0.walk([[-0.9, -9.6, GT], [0.6, -10.9, GT], [2.95, -10.6, GT], [2.85, -9.3, GT]], 1.0, f0, { endYaw: -PI / 2 });
        S1.holdTo(Math.max(T.duskPause.helpersOut[0] + 4, S0.T + 0.5), (s) => fallState(f1, s));
        S0.holdTo(S1.T + 0.4, (s) => ({ pose: P(O(f0.base, KNEEL)) }));
        S1.hold(2.4, (s) => riseState(f1, s, 2.4));
        S0.holdTo(S1.T, (s) => ({ pose: K.mix(P(O(f0.base, KNEEL)), P(O(f0.base, { af0: 0.6, af1: 0.7, e1: 0.6 })), smooth(s / 2.4)) }));
        S1.hold(0.8, (s, I) => ({ pose: K.idle(I.t, s1, f1.base) }));
        S1.walk([[0.6, -10.6, GT], [HG_.x + 0.1, HG_.z, GT]], 0.9, f1, { endYaw: PI });
        sinkDown(S1, (s, I) => K.idle(I.t, s1, f1.base), 1.6);
        const out1 = S1.T;
        S0.holdTo(out1 - 1.5, (s, I) => ({ pose: K.idle(I.t, s0, f0.base) }));
        S0.walk([[HG_.x + 0.15, HG_.z, GT]], 0.9, f0, { endYaw: PI });
        sinkDown(S0, (s, I) => K.idle(I.t, s0, f0.base), 1.6);
        const out0 = S0.T;
        // day two: up the hatch at dawn; off the front from 452 (T3's stone breaks it), shooting from the middle
        const B0 = { x: -1.6, z: -9.8 }, B1 = { x: 1.6, z: -9.8 };
        S0.holdTo(338, (s, I) => ({ pose: K.idle(I.t, s0, f0.base) }));
        riseUp(S0, HG_.x, HG_.z, GT, 0, (s, I) => K.idle(I.t, s0, f0.base), 1.6);
        const in0 = S0.T - 1.6;
        S0.walk([[-2.4, -9.6, GT], [-1.9, -7.35, GT]], 0.9, f0, { endYaw: 0 });
        S1.holdTo(340, (s, I) => ({ pose: K.idle(I.t, s1, f1.base) }));
        riseUp(S1, HG_.x, HG_.z, GT, 0, (s, I) => K.idle(I.t, s1, f1.base), 1.6);
        const in1 = S1.T - 1.6;
        S1.walk([[-2.6, -9.6, GT], [-0.6, -8.9, GT], [1.9, -7.35, GT]], 0.9, f1, { endYaw: 0 });
        // (integration) T3's stone smashes the gatehouse front at 460: nobody on it 452-463 (castle.js's awayWindows).
        // They take cover crouched at the roof's back parapet (spotOk throughout), then return to the middle to shoot.
        const R0 = { x: -2.4, z: -12.85 }, R1 = { x: 2.4, z: -12.85 };
        for (const [S, f, seed, Bk, Rk] of [[S0, f0, s0, B0, R0], [S1, f1, s1, B1, R1]]) {
          S.holdTo(447.7, shoot(S, f, seed));
          S.walk([[Rk.x, Rk.z, GT]], 1.4, f, { endYaw: 0 });
          S.holdTo(463.4, (s, I) => ({ pose: P(O(f.base, AP.duck)) }));
          S.walk([[Bk.x, Bk.z, GT]], 0.9, f, { endYaw: 0 });
        }
        // (integration, decision 20) the Lion volley of 470 lands among them: archer0 drops back behind the parapet and
        // his mate comes over, kneels and helps him up, as he does for his mate at 490
        S0.holdTo(ARCH_FALLS[2], shoot(S0, f0, s0));
        S0.walk([[B0.x, B0.z - 0.3, GT]], 1.0, f0, { endYaw: -0.15 });
        S0.hold(0.4, (s) => ({ pose: P(O(f0.base, { lean: -0.15, hx: -0.3, af0: 0.6, af1: 0.9 })) }));
        S1.holdTo(S0.T + 1.0, shoot(S1, f1, s1));
        S1.walk([[0.0, -10.6, GT], [-0.45, -11.05, GT]], 1.0, f1, { endYaw: -PI / 2 });
        S0.holdTo(Math.max(S0.T + 2.0, S1.T + 0.4), (s) => fallState(f0, s));
        S1.holdTo(S0.T + 0.3, (s) => ({ pose: P(O(f1.base, KNEEL)) }));
        S0.hold(2.2, (s) => riseState(f0, s, 2.2));
        S1.holdTo(S0.T, (s) => ({ pose: K.mix(P(O(f1.base, KNEEL)), P(O(f1.base, { af0: 0.6, af1: 0.7, e1: 0.6 })), smooth(s / 2.2)) }));
        S0.hold(0.6, (s, I) => ({ pose: K.idle(I.t, s0, f0.base) }));
        S0.walk([[B0.x, B0.z, GT]], 0.9, f0, { endYaw: 0 });
        S1.walk([[B1.x, B1.z, GT]], 0.9, f1, { endYaw: 0 });
        S1.holdTo(ARCH_FALLS[1], shoot(S1, f1, s1));
        S1.walk([[B1.x, B1.z - 0.3, GT]], 1.0, f1, { endYaw: 0.15 });
        S1.hold(0.4, (s) => ({ pose: P(O(f1.base, { lean: -0.15, hx: -0.3, af0: 0.9, af1: 0.6 })) }));
        const tDown2 = S1.T;
        S0.holdTo(491.6, shoot(S0, f0, s0));
        S0.walk([[0.0, -10.6, GT], [0.45, -11.05, GT]], 1.0, f0, { endYaw: PI / 2 });
        S1.holdTo(Math.max(493.6, S0.T + 0.4), (s) => fallState(f1, s));
        S0.holdTo(S1.T + 0.3, (s) => ({ pose: P(O(f0.base, KNEEL)) }));
        S1.hold(2.2, (s) => riseState(f1, s, 2.2));
        S0.holdTo(S1.T, (s) => ({ pose: K.mix(P(O(f0.base, KNEEL)), P(O(f0.base, { af0: 0.6, af1: 0.7, e1: 0.6 })), smooth(s / 2.2)) }));
        S1.hold(0.6, (s, I) => ({ pose: K.idle(I.t, s1, f1.base) }));
        S1.walk([[1.2, -11.85, GT], [-0.6, -12.0, GT], [HG_.x + 0.1, HG_.z, GT]], 1.15, f1, { endYaw: PI });
        sinkDown(S1, (s, I) => K.idle(I.t, s1, f1.base), 1.6);
        const out1b = S1.T;
        S0.holdTo(out1b - 1.1, (s, I) => ({ pose: K.idle(I.t, s0, f0.base) }));
        S0.walk([[HG_.x + 0.15, HG_.z, GT]], 1.15, f0, { endYaw: PI });
        sinkDown(S0, (s, I) => K.idle(I.t, s0, f0.base), 1.6);
        const out0b = S0.T;
        // up again under the mist, to the morning crenels once the gatehouse front is whole again
        S0.holdTo(594.0, (s, I) => ({ pose: K.idle(I.t, s0, f0.base) }));
        riseUp(S0, HG_.x, HG_.z, GT, 0, (s, I) => K.idle(I.t, s0, f0.base), 1.6);
        S0.walk([[-2.05, -9.4, GT], [-1.9, -7.35, GT]], 1.2, f0, { endYaw: 0 });
        S0.holdTo(600, shoot(S0, f0, s0));
        S1.holdTo(592.4, (s, I) => ({ pose: K.idle(I.t, s1, f1.base) }));
        riseUp(S1, HG_.x, HG_.z, GT, PI / 2, (s, I) => K.idle(I.t, s1, f1.base), 1.6);
        S1.walk([[0.4, -11.6, GT], [1.9, -9.2, GT]], 1.3, f1, { endYaw: 0 });
        holdMin(S1, 597.4, (s, I) => ({ pose: K.idle(I.t, s1, f1.base) }));
        S1.walk([[1.9, -7.35, GT]], 1.0, f1, { endYaw: 0 });
        S1.holdTo(600, shoot(S1, f1, s1));
        arch[0].vis = [FROM0(out0 - 0.7), [in0 + 0.3, in0 + 1.1, out0b - 0.7, out0b + 0.1], SEAM_IN(594.2)];
        arch[1].vis = [FROM0(out1 - 0.7), [in1 + 0.3, in1 + 1.1, out1b - 0.7, out1b + 0.1], SEAM_IN(592.6)];
        arch[1].downs = [[tDown1, T.duskPause.helpersOut[0] + 4], [tDown2, 495.2]];
      }

      // =====================================================================================================
      // THE ENGINE CREWS (E)
      // =====================================================================================================
      const yWheel = (p) => ground(p[0], p[1]) + ENG.wheelFloor;
      const wheelSpot = [ENG.wheelL, ENG.wheelR];
      const fw1 = E1.face, dd1 = [Math.sin(fw1), Math.cos(fw1)];
      const wheelOut = wheelSpot.map((ws) => { let vx = ws[0] - SG.t1[0], vz = ws[1] - SG.t1[1]; const a = vx * dd1[0] + vz * dd1[1]; vx -= a * dd1[0]; vz -= a * dd1[1]; const L = hyp(vx, vz) || 1; return [ws[0] + vx / L * 2.0, ws[1] + vz / L * 2.0]; });
      // dusk and dawn for a crewman: to his tent and in at tOut; out again at tIn and to his post; and after the last
      // shot of day two, back to the tent (in at the returned time); under the mist he's at his morning place
      const crewVis = (out1, in2, out2, seamIn) => [FROM0(out1), [in2, in2 + 1.4, out2, out2 + 1.4], SEAM_IN(seamIn)];
      const toTent = (S, f, seed, ts, speed, runner, via) => {
        const rn = runner ? (f.runner || { stride: f.stride * 1.75, gait: (ph, amt, base) => EN.run(f, ph, amt, base) }) : f;
        const pts = via ? via.concat([[ts.x, ts.z]]) : [[lerp(S.x, ts.x, 0.5), lerp(S.z, ts.z, 0.5)], [ts.x, ts.z]];
        S.walk(pts, speed || 1.15, rn, { endYaw: ts.yaw });
        return S.T;
      };
      // ---------- T1: E0 and E1 in the treadwheels ----------
      const T1D1 = day1(T1S), T1D2 = day2(T1S);
      for (let i = 0; i < 2; i++) {
        const e = eng[i], f = e.f, seed = e.seed, o = wheelOut[i], ws = wheelSpot[i], yw = yWheel(ws);
        const S = new K.Script(o[0], o[1], yawTo(o[0], o[1], ws[0], ws[1]), 'eng' + i);
        e.S = S; e.morning = { x: o[0], z: o[1], yaw: S.yaw };
        const inWheel = (fn) => (s, I) => O(fn(s, I), { y: yw });
        const rest = (s, I) => ({ pose: K.idle(I.t, seed, O(f.base, { af0: 0.95, e0: 0.7, af1: 0.9, e1: 0.75, lean: 0.06 })) });
        const tread = (s, I) => ({ pose: EN.tread(f, I.t + i * 0.9) });
        const into = () => S.walk([[lerp(o[0], ws[0], 0.6), lerp(o[1], ws[1], 0.6)], [ws[0], ws[1], yw]], 0.8, f, { endYaw: fw1 });
        const outOf = () => S.walk([[lerp(o[0], ws[0], 0.5), lerp(o[1], ws[1], 0.5)], o], 0.8, f, { endYaw: wrapA(fw1 + (i ? -0.6 : 0.6)) });
        const shots = (L) => { for (const sh of L) { S.holdTo(sh.wind[0], inWheel(rest)); S.holdTo(sh.wind[1], inWheel(tread)); if (sh.hit === 'breach') { S.holdTo(sh.impact + 0.2, inWheel(rest)); S.holdTo(sh.impact + 3.4, inWheel((s, I) => ({ pose: K.mix(cheer(I.t, f.base, seed), P(f.base), smooth((s - 2.4) / 0.8)) }))); } } };
        S.holdTo(3 + i * 0.6, idleF(f, seed));
        into();
        shots(T1D1);
        S.holdTo(T1D1[T1D1.length - 1].release + 3.5 + 0.4 * i, inWheel(rest));
        outOf();
        S.holdTo(222 + 0.8 * i, lookF(S, f, seed, 0, 6, 0.8));
        const ts = TENT_W(i - 2);
        const out1 = toTent(S, f, seed, ts) + 0.3;
        S.holdTo(383 + 1.6 * i, idleF(f, seed));
        const in2 = S.T - 0.2;
        S.walk([[lerp(ts.x, o[0], 0.5), lerp(ts.z, o[1], 0.5)], o], 1.15, f, { endYaw: S.yaw });
        into();
        shots(T1D2);
        S.holdTo(T1D2[T1D2.length - 1].release + 3.0 + 0.4 * i, inWheel(rest));
        outOf();
        const out2 = toTent(S, f, seed, ts) + 0.3;
        S.holdTo(out2 + 1.6, idleF(f, seed));
        S.x = o[0]; S.z = o[1]; S.yaw = e.morning.yaw;
        S.holdTo(600, idleF(f, seed));
        e.vis = crewVis(out1, in2, out2, 594.4 + 0.3 * i);
      }
      // ---------- T1: E2 carries the stones ----------
      {
        const e = eng[2], f = e.f, seed = e.seed, pile = ENG.t1Pile, tr = ENG.t1Trough;
        const home = [lerp(tr[0], pile[0], 0.5) + 0.2, lerp(tr[1], pile[1], 0.5) + 1.6];
        const S = new K.Script(home[0], home[1], yawTo(home[0], home[1], tr[0], tr[1]), 'eng2');
        e.S = S; e.morning = { x: home[0], z: home[1], yaw: S.yaw };
        const nearPile = [pile[0] + (home[0] - pile[0]) * 0.4, pile[1] + (home[1] - pile[1]) * 0.4];
        const dTr = hyp(home[0] - tr[0], home[1] - tr[1]) || 1;
        const nearTr = [tr[0] + (home[0] - tr[0]) / dTr * 0.95, tr[1] + (home[1] - tr[1]) / dTr * 0.95];
        const LAY = P(O(f.base, EN.poses.lay)), BEND = P(O(f.base, EN.poses.lay, { lean: 0.62, hx: -0.1 })), CARRY = P(O(f.base, EN.poses.carry));
        const fetchLay = (sh) => {
          S.walk([nearPile], 0.9, f, { endYaw: yawTo(nearPile[0], nearPile[1], pile[0], pile[1]) });
          S.hold(1.3, (s) => ({ pose: K.mix(LAY, BEND, smooth(s / 1.3)) }));
          S.hold(0.9, () => ({ pose: CARRY }));
          S.walk([nearTr], 0.85, f, { endYaw: yawTo(nearTr[0], nearTr[1], tr[0], tr[1]), base: () => EN.poses.carry });
          S.holdTo(sh.load - 0.8, (s, I) => { const p = P(O(f.base, EN.poses.carry)); p.lean += 0.015 * Math.sin(I.t * 1.6); return { pose: p }; });
          S.hold(1.5, () => ({ pose: LAY }));
          S.hold(0.8, () => ({ pose: P(O(f.base, { lean: 0.3, af0: 0.5, af1: 0.5, e0: 0.3, e1: 0.3 })) }));
        };
        const lead = 0.8 + 3.3 + 5.5 + 2.2;     // about how long the fetch takes before the load
        const day = (L) => {
          for (let k = 0; k < L.length; k++) {
            const sh = L[k], nx = L[k + 1];
            const start = sh.load - lead - 2.0;
            if (start > S.T + 0.05) S.holdTo(start, (s, I) => { const ls = lastShot(I.ct, L); return { pose: ls ? watchShot(K.idle(I.t, seed, f.base), I.ct, ls, snap(S)) : K.idle(I.t, seed, f.base) }; });
            fetchLay(sh);
            if (!nx || nx.load - S.T > 16) {
              S.walk([home], 1.1, f, { endYaw: yawTo(home[0], home[1], tr[0], tr[1]) + 0.4 });
              const h = snap(S), br = sh.hit === 'breach';
              holdMin(S, br ? sh.impact + 3.6 : sh.release + 4.5, (s, I) => { const p = watchShot(K.idle(I.t, seed, f.base), I.ct, sh, h); return { pose: br ? K.mix(p, cheer(I.t, f.base, seed), win(I.ct, sh.impact + 0.2, sh.impact + 3.6, 0.6)) : p }; });
            }
          }
        };
        day(T1D1);
        S.holdTo(223, lookF(S, f, seed, 0, 6, 0.8));
        const ts = TENT_W(0);
        const out1 = toTent(S, f, seed, ts) + 0.3;
        S.holdTo(386.4, idleF(f, seed));
        const in2 = S.T - 0.2;
        S.walk([[lerp(ts.x, home[0], 0.5), lerp(ts.z, home[1], 0.5)], home], 1.15, f, { endYaw: e.morning.yaw });
        day(T1D2);
        S.holdTo(T1D2[T1D2.length - 1].release + 4.6, idleF(f, seed));
        const out2 = toTent(S, f, seed, ts) + 0.3;
        S.holdTo(out2 + 1.6, idleF(f, seed));
        S.x = home[0]; S.z = home[1]; S.yaw = e.morning.yaw;
        S.holdTo(600, idleF(f, seed));
        e.vis = crewVis(out1, in2, out2, 594.8);
      }
      // ---------- T1: E3 hauls the arm down on a rope ----------
      {
        const e = eng[3], f = e.f, seed = e.seed, ca = ENG.t1Catch;
        const lat = [Math.cos(fw1), -Math.sin(fw1)], rope = [ca[0] - lat[0] * 1.2, ca[1] - lat[1] * 1.2], stand = [ca[0] - lat[0] * 2.8, ca[1] - lat[1] * 2.8];
        const S = new K.Script(stand[0], stand[1], fw1, 'eng3');
        e.S = S; e.morning = { x: stand[0], z: stand[1], yaw: fw1 };
        const day = (L) => {
          for (let k = 0; k < L.length; k++) {
            const sh = L[k], nx = L[k + 1];
            if (sh.wind[0] - 2.4 > S.T + 0.05) S.holdTo(sh.wind[0] - 2.4, idleF(f, seed));
            if (hyp(S.x - rope[0], S.z - rope[1]) > 0.1) S.walk([rope], 0.8, f, { endYaw: fw1 });
            S.holdTo(sh.wind[1], (s, I) => ({ pose: EN.haul(f, I.t) }));
            S.hold(1.2, () => ({ pose: P(O(f.base, { lean: 0.42, hx: 0.2, af0: 0.85, af1: 0.85, e0: 0.4, e1: 0.4, k0: 0.2, k1: 0.2 })) }));
            const h = snap(S);
            if (nx && nx.wind[0] - sh.release < 7) { S.holdTo(Math.min(sh.release + 3.4, nx.wind[0] - 0.05), (s, I) => ({ pose: watchShot(K.idle(I.t, seed, f.base), I.ct, sh, h) })); continue; }
            S.walk([stand], 0.9, f, { endYaw: fw1 });
            const h2 = snap(S);
            S.holdTo(sh.release + 4.5, (s, I) => ({ pose: watchShot(K.idle(I.t, seed, f.base), I.ct, sh, h2) }));
            if (sh.hit === 'breach') S.holdTo(sh.impact + 3.5, (s, I) => ({ pose: K.mix(cheer(I.t, f.base, seed), P(f.base), smooth((s - 2.4) / 0.8)) }));
          }
        };
        day(T1D1);
        S.holdTo(224, lookF(S, f, seed, 0, 6, 0.8));
        const ts = TENT_W(1);
        const out1 = toTent(S, f, seed, ts) + 0.3;
        S.holdTo(388.0, idleF(f, seed));
        const in2 = S.T - 0.2;
        S.walk([[lerp(ts.x, stand[0], 0.5), lerp(ts.z, stand[1], 0.5)], stand], 1.15, f, { endYaw: fw1 });
        day(T1D2);
        S.holdTo(T1D2[T1D2.length - 1].release + 5.0, idleF(f, seed));
        const out2 = toTent(S, f, seed, ts) + 0.3;
        S.holdTo(out2 + 1.6, idleF(f, seed));
        S.x = stand[0]; S.z = stand[1]; S.yaw = fw1;
        S.holdTo(600, idleF(f, seed));
        e.vis = crewVis(out1, in2, out2, 595.0);
      }
      // ---------- T1: E4 at the trigger ----------
      {
        const e = eng[4], f = e.f, seed = e.seed, tg = ENG.t1Trigger, axis = E1.w(-3.2, 0);
        const yawT = yawTo(tg[0], tg[1], axis[0], axis[1]);
        const S = new K.Script(tg[0], tg[1], yawT, 'eng4');
        e.S = S; e.morning = { x: tg[0], z: tg[1], yaw: yawT };
        const GRIP = O(f.base, EN.poses.haul, { lean: -0.05, hx: -0.1 });
        const h = { x: tg[0], z: tg[1], yaw: yawT };
        const day = (L) => {
          for (const sh of L) {
            S.holdTo(sh.release - 2.4, (s, I) => ({ pose: lk(K.idle(I.t, seed, f.base), h, SG.breach.point[0], SG.breach.point[2], 0.3) }));
            S.holdTo(sh.release - 0.15, (s, I) => { const p = P(GRIP); p.lean += 0.02 * Math.sin(I.t * 2); return { pose: p }; });
            S.hold(0.35, () => ({ pose: P(O(f.base, EN.poses.trigger)) }));
            S.holdTo(sh.release + 3.0, (s, I) => ({ pose: watchShot(P(O(f.base, EN.poses.trigger)), I.ct, sh, h) }));
            S.holdTo(sh.release + 4.6, idleF(f, seed));
            if (sh.hit === 'breach') S.holdTo(sh.impact + 3.45, (s, I) => ({ pose: K.mix(cheer(I.t, f.base, seed), P(f.base), smooth((s - 2.4) / 0.8)) }));
          }
        };
        day(T1D1);
        S.holdTo(224.6, lookF(S, f, seed, 0, 6, 0.8));
        const ts = TENT_W(2);
        const out1 = toTent(S, f, seed, ts) + 0.3;
        S.holdTo(389.6, idleF(f, seed));
        const in2 = S.T - 0.2;
        S.walk([[lerp(ts.x, tg[0], 0.5), lerp(ts.z, tg[1], 0.5)], tg], 1.15, f, { endYaw: yawT });
        day(T1D2);
        S.holdTo(T1D2[T1D2.length - 1].release + 5.4, idleF(f, seed));
        const out2 = toTent(S, f, seed, ts) + 0.3;
        S.holdTo(out2 + 1.6, idleF(f, seed));
        S.x = tg[0]; S.z = tg[1]; S.yaw = yawT;
        S.holdTo(600, idleF(f, seed));
        e.vis = crewVis(out1, in2, out2, 595.2);
      }
      // ---------- T2's crew: two walk the capstan bars round with it, one fetches the stones; one pulls the trigger ----------
      {
        const T2D1 = day1(T2S), T2D2 = day2(T2S), cap = ENG.cap, R = ENG.capR, fw2 = E2.face;
        const PUSH = { af0: 1.25, af1: 1.25, e0: 0.45, e1: 0.45, ao0: -0.05, ao1: -0.05, lean: 0.32, hx: -0.08 };
        const winds = T2S.map((s) => s.wind);
        const capAt = (SW.t2 && SW.t2.capstanAngleAt) || ((ct) => { let a = 0; for (const [w0, w1] of winds) a += 1.5 * PI * smooth((ct - w0) / (w1 - w0)); return a; });
        const sgn = Math.sign(capAt(winds[0][1]) - capAt(winds[0][0])) || 1;
        const barAt = (th) => [cap[0] + R * Math.sin(th), cap[1] + R * Math.cos(th)];
        const barYaw = (th) => (sgn > 0 ? Math.atan2(Math.cos(th), -Math.sin(th)) : Math.atan2(-Math.cos(th), Math.sin(th)));
        const A0 = capAt(0);
        const pushCap = (S, f, th0, w0, w1) => {
          const a0 = capAt(w0);
          return pushMove(S, w1 - w0, (s, out) => { const th = th0 + capAt(w0 + s) - a0; const p = barAt(th); out[0] = p[0]; out[1] = p[1]; out[2] = barYaw(th); }, footSet(f, PUSH, { vmax: 1.0 }));
        };
        const TH = [0, PI, PI / 2];
        for (let i = 0; i < 3; i++) {
          const e = eng[5 + i], f = e.f, seed = e.seed, th0 = TH[i];
          const thNow = (ct) => th0 + capAt(ct) - A0;
          const p0 = i < 2 ? barAt(th0) : [cap[0] + (R + 1.3) * Math.sin(th0), cap[1] + (R + 1.3) * Math.cos(th0)];
          const S = new K.Script(p0[0], p0[1], i < 2 ? barYaw(th0) : yawTo(p0[0], p0[1], cap[0], cap[1]), 'eng' + (5 + i));
          e.S = S; e.morning = { x: p0[0], z: p0[1], yaw: S.yaw };
          const atBar = i < 2 ? (s, I) => ({ pose: K.idle(I.t, seed, O(f.base, PUSH, { lean: 0.12 })) }) : idleF(f, seed);
          const look = (sh) => { const h = snap(S); return (s, I) => ({ pose: watchShot(K.idle(I.t, seed, f.base), I.ct, sh, h) }); };
          const day = (L) => {
            for (const sh of L) {
              if (i < 2) {
                S.holdTo(sh.wind[0], atBar);
                pushCap(S, f, thNow(sh.wind[0]), sh.wind[0], sh.wind[1]);
                const pBar = [S.x, S.z], yBar = S.yaw;
                if (i === 0) {
                  const tg = ENG.t2Trigger, axis = E2.w(-3.0, 0), yawT = yawTo(tg[0], tg[1], axis[0], axis[1]);
                  const sp = Math.max(1.0, walkT(S, [tg], 1) / Math.max(0.5, sh.release - 0.9 - S.T));
                  S.walk([tg], sp, sp > 1.8 ? f.runner : f, { endYaw: yawT });
                  holdMin(S, sh.release - 0.15, () => ({ pose: P(O(f.base, EN.poses.haul, { lean: -0.05 })) }));
                  S.hold(0.35, () => ({ pose: P(O(f.base, EN.poses.trigger)) }));
                  const lastOne = sh === T2S[T2S.length - 1];
                  S.holdTo(sh.release + (lastOne ? 2.2 : 4.0), look(sh));
                  if (!lastOne) S.walk([pBar], 0.9, f, { endYaw: yBar });
                } else S.holdTo(sh.release + 4.5, (s, I) => { const r = look(sh)(s, I); Object.assign(r.pose, { af0: 1.0, af1: 1.0, e0: 0.5, e1: 0.5 }); return r; });
              } else {
                const pile = ENG.t2Pile, tr = ENG.t2Trough, nearPile = [lerp(p0[0], pile[0], 0.72), lerp(p0[1], pile[1], 0.72)];
                const dd = hyp(pile[0] - tr[0], pile[1] - tr[1]) || 1;
                const nearTr = [tr[0] + (pile[0] - tr[0]) / dd * 0.95, tr[1] + (pile[1] - tr[1]) / dd * 0.95];
                const legT = walkT({ x: nearPile[0], z: nearPile[1] }, [[nearTr[0] + 0.9, lerp(nearPile[1], nearTr[1], 0.5)], nearTr], 1.0);
                holdMin(S, Math.min(sh.wind[0] - 2.6, sh.load - legT - 6.0 - walkT(S, [nearPile], 1.0)), atBar);
                S.walk([nearPile], 1.0, f, { endYaw: yawTo(nearPile[0], nearPile[1], pile[0], pile[1]) });
                { const h = snap(S); holdMin(S, sh.load - 2.4 - legT, (s, I) => ({ pose: lk(K.idle(I.t, seed, f.base), h, cap[0], cap[1], 0.7) })); }
                S.hold(1.0, () => ({ pose: P(O(f.base, EN.poses.lay, { lean: 0.6 })) }));
                S.hold(0.6, () => ({ pose: P(O(f.base, EN.poses.carry)) }));
                S.walk([[nearTr[0] + 0.9, lerp(nearPile[1], nearTr[1], 0.5)], nearTr], 1.0, f, { endYaw: yawTo(nearTr[0], nearTr[1], tr[0], tr[1]), base: () => EN.poses.carry });
                holdMin(S, sh.load - 0.7, (s, I) => { const p = P(O(f.base, EN.poses.carry)); p.lean += 0.015 * Math.sin(I.t * 1.6); return { pose: p }; });
                S.hold(1.0, () => ({ pose: P(O(f.base, EN.poses.lay)) }));
                S.hold(0.5, () => ({ pose: P(O(f.base, { lean: 0.3, af0: 0.5, af1: 0.5 })) }));
                S.walk([p0], 1.1, f, { endYaw: yawTo(p0[0], p0[1], cap[0], cap[1]) });
                holdMin(S, sh.release + 4.5, look(sh));
              }
            }
          };
          day(T2D1);
          S.holdTo(222 + 1.6 * i, lookF(S, f, seed, 0, 6, 0.8));
          const ts = TENT_R(i - 1);
          const out1 = toTent(S, f, seed, ts, 1.2, false, VIA_R) + 0.3;
          S.holdTo(389 + 1.2 * i, idleF(f, seed));
          const in2 = S.T - 0.2;
          const back = i < 2 ? barAt(thNow(400)) : p0;
          S.walk(VIA_R.slice().reverse().concat([back]), 1.2, f, { endYaw: i < 2 ? barYaw(thNow(400)) : yawTo(p0[0], p0[1], cap[0], cap[1]) });
          day(T2D2);
          S.holdTo(Math.max(S.T + 0.1, T2D2[T2D2.length - 1].release + 2.0 + 0.9 * i), idleF(f, seed));
          // day two: into the nearest of the new Lions' leafy huts
          const H0 = SG.huts.at[0], hd = hyp(SG.t2[0] - H0[0], SG.t2[1] - H0[1]), ha = (i - 1) * 0.32;
          const hdx = (SG.t2[0] - H0[0]) / hd, hdz = (SG.t2[1] - H0[1]) / hd;
          const hutSpot = { x: H0[0] + 3.1 * (hdx * Math.cos(ha) - hdz * Math.sin(ha)), z: H0[1] + 3.1 * (hdz * Math.cos(ha) + hdx * Math.sin(ha)) };
          hutSpot.yaw = yawTo(hutSpot.x, hutSpot.z, H0[0], H0[1]);
          const out2 = toTent(S, f, seed, hutSpot, 3.2, true, [[34.8, 55.5 + 0.8 * i]]) + 0.3;
          S.holdTo(out2 + 1.6, idleF(f, seed));
          const mp = i < 2 ? barAt(thNow(0)) : p0, my = i < 2 ? barYaw(thNow(0)) : yawTo(p0[0], p0[1], cap[0], cap[1]);
          S.x = mp[0]; S.z = mp[1]; S.yaw = my;
          S.holdTo(600, atBar);
          e.vis = crewVis(out1, in2, out2, 594.5 + 0.3 * i);
          e.morning = { x: mp[0], z: mp[1], yaw: my };
        }
        if (Math.abs(wrapA(capAt(600 - 0.01) - capAt(0))) > 0.05 && Math.abs(((capAt(599.99) - capAt(0)) % TAU)) > 0.05) console.warn('people: T2 capstan angle differs at the seam; the bar men may jump');
      }

      // =====================================================================================================
      // THE GUNNERS AND THE RAM MEN (X)
      // =====================================================================================================
      {
        const shots = T.gunShots.filter((g) => g.side === 'lion');
        for (const g of gun) {
          const G = spots.LION_GUNS[g.gi], f = g.f, seed = g.seed;
          const SWG = (SW.lionGuns && SW.lionGuns[g.gi]) || {};
          const L = G.big ? 1.25 : 0.85, F = engFrame(G.x, G.z, G.face), fw = G.face;
          const muzzle = asXZ(SWG.loader, F.w(L + 0.35, 0.95)), touch = asXZ(SWG.gunner, F.w(-L + 0.25, 1.05)), pile = asXZ(SWG.balls, F.w(L - 0.2, 1.95));
          const ready = asXZ(SWG.ready, F.w(-L - 0.7, 1.5)), hole = F.w(-L + 0.35, 0), side = F.w(0, 1.2);
          const nearPile = [lerp(muzzle[0], pile[0], 0.55), lerp(muzzle[1], pile[1], 0.55)];
          const yawM = yawTo(muzzle[0], muzzle[1], ...F.w(L - 0.2, 0)), yawT = yawTo(touch[0], touch[1], hole[0], hole[1]);
          const S = new K.Script(ready[0], ready[1], fw, 'gunner' + g.gi);
          g.S = S; g.morning = { x: ready[0], z: ready[1], yaw: fw };
          const ts = shots.filter((q) => q.gun === g.gi).map((q) => q.t);
          const readyPose = (s, I) => ({ pose: addLook(K.idle(I.t, seed, O(f.base, GU.poses.ready)), ready[0], ready[1], fw, -10, -11, 0.5) });
          const pumping = (base, dur) => (s) => { const p = P(O(f.base, base)); const k = Math.sin(s / dur * TAU * 2); p.lean += 0.1 * k; p.af0 += 0.08 * k; p.af1 += 0.08 * k; p.lf0 -= 0.06 * k; return { pose: p }; };
          const BEND = P(O(f.base, GU.poses.carry, { lean: 0.55, hx: 0.1, k0: 0.45, k1: 0.45 })), CARRY = P(O(f.base, GU.poses.carry));
          const IN = P(O(f.base, GU.poses.carry, { lean: 0.35, af0: 0.95, af1: 0.95, e0: 0.6, e1: 0.6 })), LETGO = P(O(f.base, { lean: 0.2, af0: 0.6, af1: 0.6, e0: 0.4, e1: 0.4 }));
          const TOUCH = P(O(f.base, GU.poses.touchOff));
          const load = (tRam) => {
            S.walk([nearPile], 1.0, f, { endYaw: yawTo(nearPile[0], nearPile[1], pile[0], pile[1]) });
            S.hold(0.9, (s) => ({ pose: K.mix(BEND, CARRY, smooth((s - 0.45) / 0.45)) }));
            S.walk([muzzle], 0.9, f, { endYaw: yawM, base: () => GU.poses.carry });
            S.hold(0.6, () => ({ pose: IN }));
            S.hold(0.35, () => ({ pose: LETGO }));
            S.hold(tRam, pumping(GU.poses.ram, tRam));
          };
          const fire = (t) => {
            S.walk([side, touch], 1.25, f, { endYaw: yawT });
            holdMin(S, t - 0.75, (s, I) => ({ pose: K.idle(I.t, seed, O(f.base, { af0: 0.35, e0: 0.5 })) }));
            S.holdTo(t + 0.9, () => ({ pose: TOUCH }));
            S.hold(0.7, (s, I) => ({ pose: K.mix(TOUCH, K.idle(I.t, seed, O(f.base, { hy: -0.6 })), smooth(s / 0.7)) }));
          };
          const swab = (dur) => { S.walk([side, muzzle], 1.25, f, { endYaw: yawM }); S.hold(dur, pumping(GU.poses.sponge, dur)); };
          const day = (L) => {
            holdMin(S, L[0] - 13.0, readyPose);
            load(1.6); fire(L[0]);
            for (let i = 1; i < L.length; i++) { swab(1.4); if (L[i] - S.T > 19) { S.walk([side, ready], 1.0, f, { endYaw: fw }); holdMin(S, L[i] - 13.0, readyPose); } load(1.0); fire(L[i]); }
            swab(2.0);
            S.walk([side, ready], 1.0, f, { endYaw: fw });
          };
          S.holdTo(18 + g.gi, readyPose);
          S.walk([F.w(-L - 1.7, -0.6)], 0.8, f, { endYaw: fw + 2.4 });
          S.hold(3.0, (s, I) => ({ pose: K.idle(I.t, seed, O(f.base, { hx: 0.3, lean: 0.1 })) }));
          S.walk([ready], 0.8, f, { endYaw: fw });
          day(ts.filter((t) => t < 250));
          S.holdTo(210 + (g.gi - 3) * 1.4, readyPose);
          const tsp = TENT_G(g.gi - 3.5);
          const out1 = toTent(S, f, seed, tsp, 1.2) + 0.3;
          S.holdTo(360 + 1.5 * (g.gi - 3), idleF(f, seed));
          const in2 = S.T - 0.2;
          S.walk([[lerp(tsp.x, ready[0], 0.5), lerp(tsp.z, ready[1], 0.5)], ready], 1.2, f, { endYaw: fw });
          day(ts.filter((t) => t > 250));
          S.hold(0.6, readyPose);
          const out2 = toTent(S, f, seed, tsp, 3.0, true) + 0.3;
          S.holdTo(out2 + 1.6, idleF(f, seed));
          S.x = ready[0]; S.z = ready[1]; S.yaw = fw;
          S.holdTo(600, readyPose);
          g.vis = crewVis(out1, in2, out2, 594.6 + 0.4 * (g.gi - 3));
        }
      }
      // ---------- the ram men ----------
      const CREW4 = [[0.72, -1.25], [-0.72, -1.25], [0.72, 0.85], [-0.72, 0.85]];      // [left, forward] in the shed
      const ROPE4 = [[0.55, -4.0], [-0.55, -4.0], [1.15, -5.4], [-1.15, -5.4]];          // behind its tail, hauling
      const RUNNER = (f, k) => ({ stride: f.runner.stride * (k || 1), gait: f.runner.gait });
      const NIGHT = { buckets: T.raid.buckets, help: T.raid.helpRuns, out: T.raid.fireOut };
      {
        const r0 = {}; ramAt(0, r0);
        const PUSHP = { af0: 1.2, af1: 1.2, e0: 0.5, e1: 0.5, ao0: 0.12, ao1: 0.12, lean: 0.3, lf0: 0.3, lf1: -0.25 };
        const swingPose = (f, ct, blows, stones) => {
          let u = 0.5;
          if (ct >= blows[0] - 1.2) { const per = blows.length > 1 ? blows[1] - blows[0] : 2; u = clamp(((ct - blows[0] + per) % per) / per, 0, 1); if (ct > blows[blows.length - 1] + 0.4) u = 0.8; }
          const back = u < 0.62 ? smooth(u / 0.45) : 1 - Math.pow((u - 0.62) / 0.38, 1.6);
          const p = P(O(f.base, { af0: 0.9 + 0.5 * (1 - back), af1: 0.9 + 0.5 * (1 - back), e0: 0.4 + 0.5 * back, e1: 0.4 + 0.5 * back, ao0: 0.1, ao1: 0.1,
            lean: 0.3 - 0.4 * back, lf0: 0.35 - 0.3 * back, lf1: -0.3 + 0.3 * back, k0: 0.2, k1: 0.15 + 0.2 * back, hx: 0.1 }));
          for (const rs of stones) { const w = win(ct - rs, 0, 0.9, 0.25); if (w > 0) { p.hx += 0.4 * w; p.k0 += 0.5 * w; p.k1 += 0.5 * w; p.lean += 0.15 * w; } }
          return p;
        };
        const tmp3 = [0, 0, 0];
        const BLOWN = { lean: 0.5, hx: 0.25, af0: 0.75, af1: 0.75, e0: 0.55, e1: 0.55, k0: 0.25, k1: 0.25 };
        CREW4.forEach(([lx, lz], i) => {
          const c = crew[i], f = c.f, seed = c.seed, side = lx > 0 ? 1 : -1;
          const cy = Math.cos(r0.yaw), sy = Math.sin(r0.yaw);
          const sx0 = r0.x + cy * (lx + side * 1.6) + sy * lz, sz0 = r0.z - sy * (lx + side * 1.6) + cy * lz;
          const dyaw = wrapA(r0.yaw + PI + side * 0.7);
          const S = new K.Script(sx0, sz0, dyaw, 'ramCrew' + i);
          c.S = S; c.morning = { x: sx0, z: sz0, yaw: dyaw };
          const pushing = (tEnd) => S.holdTo(tEnd, (s, I) => {
            const ct = I.ct, v = (ramOd(ct + 0.05) - ramOd(ct - 0.05)) / 0.1;
            inShed(ct, lx, lz, tmp3);
            const amt = Math.sqrt(clamp(v / 2.6, 0, 1));
            const p = f.gait(ramOd(ct) / 0.95 * TAU + i * 0.9, amt, O(PUSHP, { lf0: 0, lf1: 0 }));
            return { x: tmp3[0], z: tmp3[1], yaw: tmp3[2], pose: amt < 0.05 ? K.mix(P(O(f.base, PUSHP)), p, amt / 0.05) : p };
          });
          const swinging = (tEnd, blows, stones) => S.holdTo(tEnd, (s, I) => { inShed(I.ct, lx, lz, tmp3); return { x: tmp3[0], z: tmp3[1], yaw: tmp3[2], pose: swingPose(f, I.ct, blows, stones) }; });
          // day one: beside the shed at dawn, in under its eaves at the Lion trumpet
          S.holdTo(T.lionTrumpet + 0.5 * (i < 2 ? 1 : 0) + 0.15 * (i & 1), (s, I) => ({ pose: addLook(K.idle(I.t, seed, f.base), sx0, sz0, dyaw, 0, -20, 0.4) }));
          inShed(RT1.leave, lx, lz, tmp3);
          S.walk([[tmp3[0], tmp3[1]]], 1.1, f, { endYaw: tmp3[2], base: () => ({ lean: 0.25, hx: 0.2 }) });
          S.holdTo(RT1.leave, () => ({ pose: P(O(f.base, PUSHP)) }));
          pushing(RT1.arrive);
          swinging(RT1.dented, RT1.blows, RT1.roofStones);
          // the roof is dented: out of the back, unhurt, to the ropes behind the tail; then they haul it home
          const [rx, rz] = ROPE4[i];
          if (i >= 2) S.hold(0.45, (s, I) => ({ pose: swingPose(f, RT1.dented, RT1.blows, RT1.roofStones) }));
          inShed(RT1.dented, rx, rz, tmp3);
          S.walk([[tmp3[0], tmp3[1]]], 3.2, RUNNER(f), { endYaw: wrapA(tmp3[2] + PI) });
          const HAUL = { lean: 0.42, hx: -0.05, af0: -0.35, af1: -0.3, e0: 0.6, e1: 0.6, ao0: 0.12, ao1: 0.12 };
          holdMin(S, RT1.dragBack[0], () => ({ pose: P(O(f.base, HAUL)) }));
          S.holdTo(RT1.parkAt, (s, I) => {
            const ct = I.ct, v = (ramOd(ct + 0.05) - ramOd(ct - 0.05)) / 0.1;
            inShed(ct, rx, rz, tmp3);
            const amt = Math.sqrt(clamp(v / 1.6, 0, 1));
            return { x: tmp3[0], z: tmp3[1], yaw: wrapA(tmp3[2] + PI), pose: f.gait(ramOd(ct) / f.stride * TAU + i * 1.3, amt, HAUL) };
          });
          S.hold(4.5 + 3.0 * (i >> 1), (s, I) => ({ pose: K.mix(P(O(f.base, BLOWN)), K.idle(I.t, seed, f.base), smooth((s - 3.2) / 1.2)) }));
          const rest = [12.0 - 0.5 * (i % 2), 53.6 + 1.5 * i];
          S.walk(i % 2 ? [[S.x + 0.4, 62.6], [11.3, 61.4], rest] : [[13.2, S.z - 0.4], rest], 0.9, f, { endYaw: PI - 0.5 });
          S.holdTo(209 + 1.4 * (3 - i), lookF(S, f, seed, 0, 10, 0.6));
          const ts = TENT_E(-2.2 - i * 1.3);
          const out1 = toTent(S, f, seed, ts, 1.15, false, [[11.6, 63.5 + 0.3 * i], [12.2, 68]]) + 0.3;
          const vis = [FROM0(out1)];
          // the night: three of them run up from the tents with two buckets and a torch
          if (i < 3) {
            const tgt = [[13.25, 57.9], [18.1, 59.3], [16.0, 60.5]][i], yawT = [PI / 2, -PI / 2 - 0.7, PI][i];
            const tIn = NIGHT.help[0] - 0.5 + 0.25 * i;
            S.holdTo(tIn, idleF(f, seed));
            vis.push([tIn, tIn + 0.6]);
            const runBase = i === 2 ? () => ({ af0: 2.3, e0: 0.35, ao0: 0.2 }) : undefined;
            S.walk(i === 0 ? [[12.4, 68], [12.4, 61.2], tgt] : [[12.4, 68], [12.8, 62.4], [15.0, 61.8], tgt], 3.6, RUNNER(f, 1.1), { endYaw: yawT, base: runBase });
            if (i === 0) { S.holdTo(Math.max(S.T + 0.1, NIGHT.buckets[0] + 2.0), () => ({ pose: P(O(f.base, LG.poses.carry)) })); S.hold(2.0, (s) => ({ pose: LG.throw(f, s) })); }
            if (i === 1) { S.hold(0.2, () => ({ pose: P(O(f.base, LG.poses.beatUp)) })); S.holdTo(NIGHT.out, (s, I) => ({ pose: LG.beat(f, I.t + 0.4) })); }
            if (i === 2) { const h = snap(S); S.holdTo(NIGHT.out + 0.5, (s, I) => ({ pose: lk(K.idle(I.t, seed, O(f.base, { af0: 2.35, e0: 0.35, ao0: 0.2, at0: 0 })), h, SG.ramPark[0], SG.ramPark[1], 0.6) })); }
            S.holdTo(NIGHT.out + 1.2, (s, I) => ({ pose: K.mix(P(O(f.base, BLOWN, i === 2 ? { af0: 2.3, e0: 0.35 } : {})), K.idle(I.t, seed, f.base), 0.3) }));
            // they stay by the ram till dawn, the torch going out as the sky lightens
            const stand2 = [lx > 0 ? 14.3 + 0.9 * (i >> 1) : 17.1 + 0.9 * (i >> 1), 60.9 + 0.3 * (i >> 1)];
            S.holdTo(326 + 0.8 * i, (s, I) => ({ pose: K.idle(I.t, seed, i === 2 ? O(f.base, { af0: 2.3, e0: 0.35, ao0: 0.2 }) : f.base) }));
            S.walk([stand2], 1.0, f, { endYaw: PI, base: i === 2 ? () => ({ af0: 2.3, e0: 0.35, ao0: 0.2 }) : undefined });
            c.night = [tIn, 337 + 0.4 * i];
            c.stand2 = stand2;
          } else {
            // the fourth sleeps on in the tent (integration: until they all jog out to the ram, below)
            c.stand2 = [lx > 0 ? 14.3 + 0.9 * (i >> 1) : 17.1 + 0.9 * (i >> 1), 60.9 + 0.3 * (i >> 1)];
          }
          {
          // (integration) once the carpenters have nailed the new hides on, they go back to their tent to rest (their
          // own rig, XR, then costs nothing) and jog out to the ram just before it leaves
          if (i < 3) {
            S.holdTo(T.ramMended.done + 1.0 + 3.0 * [0, 2, 1][i], lookF(S, f, seed, SG.ramPark[0], SG.ramPark[1], 0.6));   // west to east, so nobody walks through another
            const tsR = TENT_E(-2.2 - i * 1.3);
            const inR = toTent(S, f, seed, tsR, 1.1, false, [[12.8, 62.6 + 0.3 * i], [12.4, 68]]) + 0.3;
            vis[vis.length - 1].push(inR, inR + 1.2);
          }
          const outR = 446.1 + 0.15 * i;   // (after the cart horses have gone: 446.05, newworks.js)
          S.holdTo(outR, idleF(f, seed));
          vis.push([outR, outR + 0.8]);
          inShed(RT2.leave, lx, lz, tmp3);
          S.walk([[12.8, 62.6 + 0.3 * i], [tmp3[0], tmp3[1]]], 3.2, RUNNER(f, 1.0), { endYaw: tmp3[2], base: () => ({ lean: 0.25, hx: 0.2 }) });
          if (S.T > RT2.leave - 0.3) console.warn('people: ' + S.name + ' reaches the ram late, ' + S.T.toFixed(1));
          S.holdTo(RT2.leave, () => ({ pose: P(O(f.base, PUSHP)) }));
          pushing(RT2.atWall);
          swinging(RT2.abandoned + 0.45 * i, RT2.blows, RT2.roofStones);
          // abandoned: back over the causeway and away to the camp
          }
          const tsx = TENT_E(-2.2 - i * 1.3);
          const back = [[10.5 + lx * 0.8, -4], [10.5 + lx * 0.8, 3.6], [9 + lx, 10], [8 + lx, 20], [10 + lx, 40], [11.6 + lx * 0.5, 52], [11.8 + lx * 0.5, 64], [tsx.x, tsx.z]];
          S.walk(back, 3.3, RUNNER(f, 1.1), { endYaw: tsx.yaw });
          const out2 = S.T + 0.1;
          vis[vis.length - 1].push(out2, out2 + 1.4);
          S.holdTo(out2 + 1.6, idleF(f, seed));
          S.x = sx0; S.z = sz0; S.yaw = dyaw;
          S.holdTo(600, (s, I) => ({ pose: addLook(K.idle(I.t, seed, f.base), sx0, sz0, dyaw, 0, -20, 0.4) }));
          vis.push(SEAM_IN(594.6 + 0.3 * i));
          c.vis = vis;
          c.out2 = out2;
        });
      }

      // =====================================================================================================
      // THE NIGHT (N): the guard, the raiders, the Bull carpenters on the tower
      // =====================================================================================================
      const RAID = T.raid, GD = T.guard;
      const RB = (SW.ram && SW.ram.bundle) ? [SW.ram.bundle.x, SW.ram.bundle.z] : [15.0, 54.2];
      const TORN = (SW.ram && SW.ram.tornHide) ? [SW.ram.tornHide.x, SW.ram.tornHide.z] : [13.4, 54.4];
      // ---------- the guard ----------
      const GSIT = { x: SG.guardFire[0] + 1.3, z: SG.guardFire[1] + 0.4 };
      GSIT.yaw = yawTo(GSIT.x, GSIT.z, SG.ramPark[0], SG.ramPark[1]);
      {
        const f = guard.f, seed = guard.seed;
        f.camp(GSIT.x, ground(GSIT.x, GSIT.z), GSIT.z, GSIT.yaw);
        const ts = TENT_E(1.5);
        const S = new K.Script(ts.x, ts.z, wrapA(ts.yaw + PI), 'guard');
        guard.S = S;
        const SITP = (t, k) => { const p = P(O(f.base, LG.poses.sit)); p.lean += 0.012 * Math.sin(t * 1.4 + seed); p.hy += 0.35 * Math.sin(t * 0.21 + seed) * Math.sin(t * 0.13); const w = win(t % 23, 4, 11, 1.5) * (k === undefined ? 1 : k); p.af0 += 0.55 * w; p.af1 += 0.55 * w; p.e0 += 0.4 * w; p.e1 += 0.4 * w; return M.life(t, seed, p, false); };
        const gPts = [[12.4, 67.5], [13.2, 61.4], [19.5, 59.8], [GSIT.x, GSIT.z]], gOut = GD.fireLit - 0.9 - walkT(S, gPts, 1.6);
        S.holdTo(gOut, idleF(f, seed));
        S.walk(gPts, 1.6, f, { endYaw: GSIT.yaw });
        holdMin(S, GD.fireLit - 0.6, idleF(f, seed));
        S.hold(1.4, (s) => ({ pose: P(O(f.base, LG.poses.pick, { roll: 0, af0: 0.9, af1: 0.9, e0: 0.5, e1: 0.5 })) }));
        guard.campAt = GD.fireLit + 0.4;
        S.holdTo(GD.dozes[0], (s, I) => ({ pose: SITP(I.t) }));
        S.holdTo(GD.asleep[0], (s, I) => ({ pose: K.mix(SITP(I.t, 0), LG.doze(f, I.t), smooth(s / (GD.asleep[0] - GD.dozes[0]))) }));
        S.holdTo(RAID.guardWakes, (s, I) => ({ pose: LG.doze(f, I.t) }));
        S.hold(2.4, (s) => ({ pose: LG.wake(f, s) }));
        // the bucket from by his log, round the ram's south end to its west side, the water; then a hide off the grass
        S.hold(0.75, (s) => ({ pose: K.mix(LG.wake(f, 2.4 + s), P(O(f.base, LG.poses.pick)), smooth(s / 0.5)) }));
        guard.bucketFrom = S.T - 0.35;
        const TS = [TORN[0] - 0.4, TORN[1] + 1.4], yawW = yawTo(TS[0], TS[1], SG.ramPark[0], SG.ramPark[1]);
        S.walk([[19.6, 59.9], [14.2, 59.6], TS], 3.4, f.runner, { endYaw: yawW });
        S.holdTo(Math.max(S.T + 0.2, RAID.buckets[0] + 1.0), () => ({ pose: P(O(f.base, LG.poses.carry)) }));
        S.hold(2.0, (s) => ({ pose: LG.throw(f, s) }));
        S.hold(0.7, (s) => ({ pose: K.mix(P(O(f.base, LG.poses.carry)), P(O(f.base, LG.poses.pick, { roll: -0.12 })), win(s, 0, 0.7, 0.3)) }));
        guard.swapAt = S.T - 0.35;
        guard.bucketDown = { x: TS[0] + Math.cos(yawW) * -0.35 + Math.sin(yawW) * 0.25, z: TS[1] - Math.sin(yawW) * -0.35 + Math.cos(yawW) * 0.25, yaw: yawW };
        guard.bucketDown.y = ground(guard.bucketDown.x, guard.bucketDown.z);
        S.hold(0.2, () => ({ pose: P(O(f.base, LG.poses.beatUp)) }));
        S.holdTo(RAID.beat[1], (s, I) => ({ pose: LG.beat(f, I.t) }));
        S.hold(4.0, (s, I) => ({ pose: K.mix(P(O(f.base, { lean: 0.5, hx: 0.25, af0: 0.75, af1: 0.75, e0: 0.55, e1: 0.55, k0: 0.25, k1: 0.25 })), K.idle(I.t, seed, f.base), smooth((s - 2.8) / 1.2)) }));
        guard.hideDrop = S.T;
        // (integration) the hide he beats the flames with is the one the raiders tore off: siegeworks.js lifts it off
        // the grass into his hands at `up`, hides its own copy while he holds it, and lays it down where he drops it
        ctx.people.guardHide = { up: guard.swapAt, down: guard.hideDrop, x: TS[0], z: TS[1], yaw: yawW };
        S.walk([[16.2, 60.4], [20.4, 59.6]], 0.9, f, { endYaw: GSIT.yaw });
        holdMin(S, GD.backToCamp[0], (s, I) => ({ pose: addLook(K.idle(I.t, seed, f.base), 20.4, 59.6, GSIT.yaw, SG.ramPark[0], SG.ramPark[1], 0.7) }));
        S.walk([[GSIT.x + 0.2, GSIT.z + 0.6]], 0.9, f, { endYaw: GSIT.yaw });
        S.hold(1.2, (s) => ({ pose: P(O(f.base, LG.poses.pick, { roll: 0 })) }));
        guard.campOff = S.T - 0.6;
        const tR = TENT_R(1.6);
        S.walk([[26.5, 60.4]].concat(VIA_R).concat([[tR.x, tR.z]]), 1.6, f, { endYaw: tR.yaw });
        const out = S.T + 0.2;
        S.holdTo(600, idleF(f, seed));
        guard.vis = [[gOut - 0.8, gOut + 0.2, out, out + 1.4]];
        guard.sleep = [GD.asleep[0] - 3, RAID.guardWakes];
      }
      // ---------- the raiders ----------
      {
        const raidPath = SG.paths.raid, CROUCH = raidPath[10];
        // where each kneels at the ram: round the bared planks where the bundle goes (west side, north end)
        const SPOT = [[RB[0] - 0.2, RB[1] - 1.55], [RB[0] - 1.3, RB[1] - 0.45], [RB[0] - 1.35, RB[1] + 0.9], [RB[0] - 1.2, RB[1] + 2.25]];
        // the crouching place, along and either side of the way they come in (from the north-east)
        const aD = (() => { const a = raidPath[9], L = hyp(CROUCH[0] - a[0], CROUCH[1] - a[1]); return [(CROUCH[0] - a[0]) / L, (CROUCH[1] - a[1]) / L]; })(), nD = [-aD[1], aD[0]];
        const cr = (u, w) => [CROUCH[0] + u * aD[0] + w * nD[0], CROUCH[1] + u * aD[1] + w * nD[1]];
        const CR = [cr(0.6, -1.25), cr(-0.6, -0.3), cr(1.8, 0.35), cr(0.4, 1.25)];
        const ORDER = [0, 2, 3, 1];                  // the lantern first, the bundle last
        const toCrouch = raidPath.slice(1, 10);      // the north bridge, round the east side, to (32, 26)
        for (let n = 0; n < 4; n++) {
          const i = ORDER[n], r = raid[i], f = r.f, seed = r.seed;
          const start = [0, -42.6 + 1.3 * n];
          const S = new K.Script(start[0], start[1], PI, 'raider' + i);
          r.S = S;
          const crouchI = (s, I) => ({ pose: f.anim.crouch(I.t) });
          const runSet = footSet(f, { run: 1 }, { stride: f.stride * 1.9, vmax: 6.6, still: (I) => f.anim.crouch(I.t) });
          const creepSet = footSet(f, { creep: 1 }, { vmax: 1.6, still: (I) => f.anim.crouch(I.t) });
          const t0 = RAID.out + 0.45 * n, t1 = RAID.runOut[1] + 0.6 * n;
          S.holdTo(t0, crouchI);
          pushPath(S, toCrouch.concat([CR[i]]), t1 - t0, runSet, { ra: 1.6, rb: 1.8, round: 2.5, endYaw: yawTo(CR[i][0], CR[i][1], SG.ramPark[0], SG.ramPark[1]) });
          S.holdTo(RAID.creep[0] + [0.3, 0.6, 0.3, 0][i], (s, I) => ({ pose: lk(f.anim.crouch(I.t), snap(S), GSIT.x, GSIT.z, 0.8) }));
          const sp = SPOT[i], yawR = yawTo(sp[0], sp[1], RB[0], RB[1]);
          pushPath(S, [[lerp(CR[i][0], sp[0], 0.5), lerp(CR[i][1], sp[1], 0.5)], sp], RAID.atRam - 0.3 + [0.3, 0.45, 0.15, 0][i] - S.T, creepSet, { ra: 1.2, rb: 1.4, endYaw: yawR });
          if (i === 2 || i === 3) {
            S.holdTo(RAID.hideTorn[0] + (i - 2) * 0.15, crouchI);
            S.hold(RAID.hideTorn[1] - RAID.hideTorn[0], (s) => ({ pose: f.anim.tear(s / (RAID.hideTorn[1] - RAID.hideTorn[0])) }));
          } else if (i === 1) {
            const dur = 3.0, t0b = RAID.bundleSet - RD.PLACE_AT * dur;
            S.holdTo(t0b, crouchI);
            S.hold(dur, (s) => ({ pose: f.anim.place(s / dur) }));
            r.bundleOff = RAID.bundleSet;
          } else {
            const dur = 2.6, t0l = RAID.lit - 0.5 * dur;
            S.holdTo(t0l, crouchI);
            S.hold(dur, (s) => ({ pose: f.anim.light(s / dur) }));
            r.litAt = RAID.lit;
          }
          // away: crouched back to the crouching place, then the long run home; in through the postern before it shuts
          const rk = [1, 0, 2, 3][i];                       // away in this order: the bundle, the lantern, the tearers
          const tGo = Math.max(S.T + 0.1, RAID.creepAway[0] + 0.55 * rk);
          S.holdTo(tGo, crouchI);
          const home = toCrouch.slice().reverse().concat([[0, -46], [0, -43.6 + 1.25 * (3 - rk)]]);
          pushPath(S, [CR[i]].concat(home), RAID.runHome[1] - 0.5 * (3 - rk) - tGo, runSet, { ra: 1.4, rb: 1.6, round: 2.5, endYaw: PI });
          // a quiet cheer in the courtyard, then into the ranges
          S.holdTo(RAID.cheer + 1.6, (s, I) => ({ pose: K.mix(f.anim.stand(I.t), P(O(f.base, { af0: 1.9, e0: 1.0, af1: 1.9, e1: 1.0, hx: -0.15 })), win(I.ct, RAID.cheer - 0.4, RAID.cheer + 1.6, 0.5)) }));
          const out = S.T + 0.3 + 0.2 * n;
          S.holdTo(600, (s, I) => ({ pose: f.anim.stand(I.t) }));
          r.vis = [[RAID.posternOpens + 0.4, RAID.posternOpens + 1.6, out, out + 1.2]];
        }
      }
      // ---------- the Bull carpenters on the south-west tower ----------
      {
        const TP = T.towerPatch, TW = SG.towers.SW, yT = (CA && CA.towerTopY) || SG.towerH;
        const posts = (CA && CA.patch && CA.patch.posts) || [];
        const stair = [TW[0] + 0.2, TW[1] - 1.9];
        const W0 = [TW[0] + 1.0, TW[1] + 0.7], W1 = [TW[0] - 0.85, TW[1] + 2.05];
        {
          const c = bcarp[0], f = c.f, seed = c.seed, S = new K.Script(stair[0], stair[1], 0, 'bullCarp0');
          S.y = yT; c.S = S;
          S.holdTo(TP.start - 1, idleF(f, seed));
          S.walk([[W0[0], W0[1], yT]], 0.8, f, { endYaw: 0.2 });
          S.holdTo(TP.boards[1], (s, I) => ({ pose: CP.hammer(f, I.t) }));
          S.hold(1.2, idleF(f, seed));
          S.walk([[stair[0] + 0.3, stair[1], yT]], 0.9, f, { endYaw: PI });
          const out = S.T;
          S.holdTo(600, idleF(f, seed));
          c.vis = [[TP.start - 1.6, TP.start - 0.8, out, out + 1.2]];
        }
        {
          const c = bcarp[1], f = c.f, seed = c.seed, S = new K.Script(stair[0] - 1.1, stair[1] + 0.2, 0, 'bullCarp1');
          S.y = yT; c.S = S;
          const SHOULDER = { af1: 0.55, e1: 2.05, ao1: 0.12 };
          const LAYP = { lean: 0.55, hx: 0.2, lf0: 0.4, k0: 0.7, lf1: 0.1, k1: 0.5, af0: 0.9, e0: 0.3, af1: 0.9, e1: 0.3 };
          const beams = TP.beams, lays = [], PILE = [TW[0] - 1.6, TW[1] - 0.8];
          S.holdTo(TP.start - 0.6, (s, I) => ({ pose: K.idle(I.t, seed, O(f.base, SHOULDER)) }));
          S.walk([[PILE[0], PILE[1], yT]], 1.4, f, { endYaw: 0, base: () => SHOULDER });
          for (let k = 0; k < beams.length; k++) {
            const b = beams[k], post = posts[k] ? [posts[k].x, posts[k].z] : [TW[0] + (k - 1.5) * 1.6, TW[1] + 3.6];
            const d = hyp(post[0] - TW[0], post[1] - TW[1]) || 1, sp = [TW[0] + (post[0] - TW[0]) / d * 2.55, TW[1] + (post[1] - TW[1]) / d * 2.55];
            if (k) S.hold(0.4, (s) => ({ pose: P(O(f.base, LAYP, { lean: 0.4 })) }));
            S.walk([[sp[0], sp[1], yT]], 1.6, f, { endYaw: yawTo(sp[0], sp[1], post[0], post[1]), base: () => SHOULDER });
            holdMin(S, b - 0.35, (s, I) => ({ pose: K.idle(I.t, seed, O(f.base, SHOULDER)) }));
            lays.push([S.T + 0.3, S.T]);
            S.hold(0.7, (s) => ({ pose: K.mix(P(O(f.base, SHOULDER)), P(O(f.base, LAYP)), win(s, 0, 0.7, 0.3)) }));
            if (k < beams.length - 1) S.walk([[PILE[0], PILE[1], yT]], 1.6, f, { endYaw: PI });
            if (k < beams.length - 1) lays[k].push(S.T + 0.2);
          }
          S.walk([[W1[0], W1[1], yT]], 1.0, f, { endYaw: -0.2 });
          holdMin(S, TP.boards[1] + 0.6, (s, I) => ({ pose: K.mix(P(O(f.base, { lean: 0.35, af0: 1.2, af1: 1.2, e0: 0.5, e1: 0.5, hx: 0.1 })), K.idle(I.t, seed, f.base), 0.2) }));
          S.walk([[stair[0] - 0.4, stair[1], yT]], 0.9, f, { endYaw: PI });
          const out = S.T + 0.4;
          S.holdTo(600, idleF(f, seed));
          c.vis = [[TP.start - 1.4, TP.start - 0.6, out, out + 1.2]];
          // the plank on his shoulder: shown on the way out from the stair, gone as each beam goes in
          c.plankAt = (ct) => { if (ct < TP.start - 2) return 0; for (let k = 0; k < lays.length; k++) { const L = lays[k]; if (ct < L[0]) return 1; if (L[2] === undefined || ct < L[2]) return ct < L[0] + 0.15 ? 1 - smooth((ct - L[0]) / 0.15) : 0; } return 0; };
        }
      }

      // =====================================================================================================
      // THE LION CARPENTERS (K) AND T3'S CREW (T3)
      // =====================================================================================================
      const T3c = SG.t3, E3 = engFrame(T3c[0], T3c[1], (N3 && N3.yaw) !== undefined ? N3.yaw : SG.t3Face);
      // T3's own frame: x across, z toward the target (newworks.js); E3.w(a, b) takes a forward, b to the left
      const T3P = (x, z) => E3.w(z, x);
      const B3 = T.t3Build;
      {
        const rep = SW.t1 && SW.t1.repair;
        const foot = rep ? [rep.foot.x, rep.foot.z] : E1.w(0, 4.6), newF = rep ? [rep.newFrom.x, rep.newFrom.z] : E1.w(-1.4, 7.2);
        const RW = T.t1Repair, LW = rep ? rep.lower : [RW[0] + 3, RW[0] + 7], RR = rep ? rep.raise : [RW[0] + 11, RW[0] + 17];
        const HOLDUP = { af0: 2.2, e0: 0.45, af1: 2.2, e1: 0.45, ao0: 0.1, ao1: 0.1, lean: -0.08, hx: -0.35 };
        const hideSpots = (SW.ram && SW.ram.hideSpots) || [];
        const RMN = T.ramMended;
        for (let i = 0; i < 2; i++) {
          const c = carp[i], f = c.f, seed = c.seed;
          const ts = TENT_W(2 + i);
          const S = new K.Script(ts.x, ts.z, wrapA(ts.yaw + PI), 'carpenter' + i);
          c.S = S;
          // the night: T1 by lantern
          const sideOff = i ? -1 : 1, fd = hyp(foot[0] - SG.t1[0], foot[1] - SG.t1[1]) || 1;
          const out = [(foot[0] - SG.t1[0]) / fd, (foot[1] - SG.t1[1]) / fd], tan = [-out[1], out[0]];
          const spot = [foot[0] + out[0] * 0.9 + tan[0] * 0.8 * sideOff, foot[1] + out[1] * 0.9 + tan[1] * 0.8 * sideOff];
          const yawF = yawTo(spot[0], spot[1], foot[0], foot[1]);
          const nPts = [[lerp(ts.x, spot[0], 0.5) + 2, lerp(ts.z, spot[1], 0.5)], spot];
          S.holdTo(LW[0] - 2.0 - walkT(S, nPts, 1.35) + 0.4 * i, idleF(f, seed));
          const in1 = S.T - 0.6;
          S.walk(nPts, 1.35, f, { endYaw: yawF });
          holdMin(S, LW[0], (s, I) => ({ pose: CP.hammer(f, I.t + i * 1.3) }));
          S.holdTo(LW[1], (s) => ({ pose: P(O(f.base, HOLDUP, { lean: 0.1 + 0.3 * smooth(s / 4) })) }));
          holdMin(S, RR[0], (s, I) => ({ pose: CP.hammer(f, I.t + i * 1.3) }));
          holdMin(S, RR[1], (s) => ({ pose: P(O(f.base, HOLDUP, { lean: 0.35 - 0.4 * smooth(s / 6) })) }));
          holdMin(S, RW[1] - 1, (s, I) => ({ pose: CP.hammer(f, I.t + i * 1.3) }));
          S.hold(1.0, idleF(f, seed));
          S.walk([[lerp(spot[0], ts.x, 0.5) + 2, lerp(spot[1], ts.z, 0.5)], [ts.x, ts.z]], 1.2, f, { endYaw: ts.yaw });
          const o1 = S.T + 0.2;
          // dawn: the new hides on the scorched ram (hide k at its time), then over to T3's patch to peg its frame
          const ts2 = TENT_W(2 + i);
          const hideAt = (k) => { const hs = hideSpots[k] ? [hideSpots[k].x, hideSpots[k].z] : [SG.ramPark[0] + (k % 2 ? 1 : -1) * 1.4, SG.ramPark[1] - 1.5 + k]; const sd = hs[0] - SG.ramPark[0] >= 0 ? 1 : -1; return { st: [SG.ramPark[0] + sd * 2.25, hs[1]], yaw: sd > 0 ? -PI / 2 : PI / 2 }; };
          const first = hideAt(i);
          holdMin(S, o1 + 2, idleF(f, seed));
          S.x = ts2.x; S.z = ts2.z; S.yaw = wrapA(ts2.yaw + PI);
          const dPts = [[-14, 59.0 - 1.2 * i], [0, 54.2 - 1.2 * i], [10, 52.6 - 1.2 * i], [first.st[0], 52.6 - 1.2 * i], first.st];
          S.holdTo(RMN.hides[i] - 1.4 - walkT(S, dPts, 1.4) - 2.5 * (1 - i), idleF(f, seed));
          const in2 = S.T - 0.6;
          S.walk(dPts, 1.4, f, { endYaw: first.yaw });
          for (let k = i; k < 4; k += 2) {
            const h = hideAt(k);
            if (hyp(S.x - h.st[0], S.z - h.st[1]) > 0.1) S.walk([h.st], 1.1, f, { endYaw: h.yaw });
            holdMin(S, RMN.hides[k] + 1.6, (s, I) => ({ pose: CP.hammer(f, I.t + i) }));
          }
          S.hold(0.8, idleF(f, seed));
          const fr = [T3P((i ? -1 : 1) * 2.7, 4.2), T3P((i ? -1 : 1) * 2.7, -0.8), T3P((i ? -1 : 1) * 3.0, 1.8), T3P((i ? -1 : 1) * 2.6, 4.8), T3P((i ? -1 : 1) * 2.6, 0.9)];
          const yawIn = (p) => yawTo(p[0], p[1], ...T3P(0, p === fr[0] ? 4.2 : 0));
          S.walk([[S.x, 52.4 - 0.8 * i], [10, 52.4 - 0.8 * i], [0, 53.8 - 0.8 * i], [-14, 58.6 + i * 0.8], [-30, 56.5 + i * 0.8], [-40, 50], fr[0]], 1.5, f, { endYaw: yawIn(fr[0]) });
          holdMin(S, B3.frame[0] + 0.5 * i, (s, I) => ({ pose: lk(K.idle(I.t, seed, f.base), snap(S), T3c[0], T3c[1], 0.6) }));
          const hammerAt = (p, tEnd) => { if (hyp(S.x - p[0], S.z - p[1]) > 0.2) S.walk([p], 1.1, f, { endYaw: yawTo(p[0], p[1], T3c[0], T3c[1]) }); holdMin(S, tEnd, (s, I) => ({ pose: CP.hammer(f, I.t + i * 1.1) })); };
          hammerAt(fr[0], B3.frame[0] + 8);
          hammerAt(fr[1], B3.frame[1]);
          hammerAt(fr[2], B3.axle[1]);
          hammerAt(fr[3], B3.arm[1]);
          hammerAt(fr[4], B3.box[1]);
          // the fills: stand back and watch; T3's first stone; then to the tents
          const wsp = T3P((i ? -1 : 1) * 4.4, 6.2);
          S.walk([wsp], 1.0, f, { endYaw: yawTo(wsp[0], wsp[1], T3c[0], T3c[1]) });
          S.holdTo(B3.fill[3] + 0.8 + 0.6 * i, (s, I) => ({ pose: lk(K.idle(I.t, seed, f.base), snap(S), T3c[0], T3c[1], 0.7) }));
          const ts3 = TENT_G(1.2 + i), wPt = [lerp(S.x, ts3.x, 0.22), lerp(S.z, ts3.z, 0.22)];
          S.walk([wPt], 1.3, f, { endYaw: yawTo(wPt[0], wPt[1], 0, -8) });
          holdMin(S, T3S[0].release - 0.5, (s, I) => ({ pose: lk(K.idle(I.t, seed, f.base), snap(S), T3c[0], T3c[1], 0.7) }));
          S.holdTo(T3S[0].impact + 0.3, (s, I) => ({ pose: lk(K.idle(I.t, seed, f.base), snap(S), 0, -8, 0.9) }));
          S.holdTo(T3S[0].impact + 3.6, (s, I) => ({ pose: K.mix(cheer(I.t, f.base, seed), P(f.base), smooth((s - 2.4) / 0.8)) }));
          toTent(S, f, seed, ts3, 1.3);
          const o2 = S.T + 0.2;
          S.holdTo(600, idleF(f, seed));
          c.vis = [[in1, in1 + 1.2, o1, o1 + 1.2], [in2, in2 + 1.2, o2, o2 + 1.2]];
        }
        // the two with baskets: on the first two carts' loads with the column, down at T3, and the four baskets of earth
        // (integration) they work from newworks.js's filling staging in front of the box (ctx.t3.stage): up its ramp once,
        // scoop from the heaps on the deck and tip over the box's lip, and down again; without it, from the ground
        const STG = N3 && N3.stage ? N3.stage : null;
        const BOX = T3P(0, 0), TIPS = STG ? STG.tips.map((p) => [p.x, p.z]) : [T3P(0.7, 2.05), T3P(-0.7, 2.05)], HEAP = STG ? STG.heaps.map((p) => [p.x, p.z]) : [T3P(1.3, 3.0), T3P(-1.3, 3.0)];
        const DY = STG ? STG.y : null, onD = (p) => (STG ? [p[0], p[1], DY] : p);
        this.earthHeaps = HEAP;
        const fills = B3.fill;
        const SEATP = { lf0: 1.45, lf1: 1.4, k0: 1.45, k1: 1.5, lean: 0.06, af0: 0.25, e0: 0.6, af1: 0.2, e1: 0.5, ao1: 0.4 };
        const HIGH = { lean: -0.12, hx: -0.45, af0: 2.45, e0: 0.35, ao0: -0.15, af1: 2.45, e1: 0.35, ao1: -0.15 };
        const TIPH = { lean: 0.05, hx: -0.4, af0: 1.95, e0: 0.05, ao0: -0.18, af1: 1.95, e1: 0.05, ao1: -0.18 };
        const SCOOP = { lean: 0.65, hx: 0.25, lf0: 0.55, k0: 0.9, lf1: 0.35, k1: 0.8, af0: 0.65, e0: 0.4, ao0: -0.18, af1: 0.65, e1: 0.4, ao1: -0.18 };
        const cartAt = (k, ct, out) => (CARTS && CARTS[k] ? CARTS[k].at(ct, out) : null);
        const _c = {};
        for (let j = 0; j < 2; j++) {
          const c = carp[2 + j], f = c.f, seed = c.seed;
          const gapT = T.column.order.carts[j] / T.column.speed;
          const tOn = T.column.start + gapT + 0.4, tStop = T.carts.atT3[j] + 0.6;
          const seatAt = (ct, out) => {
            const r = cartAt(j, ct, _c);
            const x = r ? r.x : 70, z = r ? r.z : 80, yaw = r ? r.yaw : -1.8;
            const cs = Math.cos(yaw), sn = Math.sin(yaw), lx = 0.3, lz = 0.55 + 0.26;
            out[0] = x + cs * lx + sn * lz; out[1] = z - sn * lx + cs * lz; out[2] = yaw;
            return out;
          };
          const seat3 = [0, 0, 0];
          seatAt(tOn, seat3);
          const S = new K.Script(seat3[0], seat3[1], seat3[2], 'carpenter' + (2 + j));
          c.S = S;
          const seatY = (x, z) => ground(x, z) + 1.4 - f.hipY * 0.55;
          S.holdTo(tOn, (s, I) => ({ pose: P(O(f.base, SEATP)), y: seatY(seat3[0], seat3[1]), tag: SINK }));
          S.holdTo(tStop, (s, I) => { seatAt(I.ct, seat3); const p = P(O(f.base, SEATP)); p.hy = 0.4 * Math.sin(I.t * 0.3 + seed); p.y = 0.02 * Math.abs(Math.sin(I.t * 4.4)); return { x: seat3[0], z: seat3[1], yaw: seat3[2], y: seatY(seat3[0], seat3[1]), pose: p, tag: SINK }; });
          // down off the load beside the cart
          seatAt(tStop, seat3);
          const cs = Math.cos(seat3[2]), sn = Math.sin(seat3[2]), dn = [seat3[0] + cs * 1.4, seat3[1] - sn * 1.4];
          const y0 = seatY(seat3[0], seat3[1]), x0 = seat3[0], z0 = seat3[1], yw = seat3[2];
          S.hold(1.0, (s) => { const k = smooth(s / 1.0); return { x: lerp(x0, dn[0], k), z: lerp(z0, dn[1], k), yaw: yw, y: lerp(y0, ground(dn[0], dn[1]), k * k) + 0.3 * Math.sin(PI * k), pose: K.mix(P(O(f.base, SEATP)), P(O(f.base, { lean: 0.3, k0: 0.5, k1: 0.5, lf0: 0.3, lf1: 0.3 })), k) }; });
          S.x = dn[0]; S.z = dn[1]; S.y = undefined;
          S.hold(0.6, (s) => ({ pose: K.mix(P(O(f.base, { lean: 0.3, k0: 0.5, k1: 0.5, lf0: 0.3, lf1: 0.3 })), P(f.base), smooth(s / 0.6)) }));
          // to the earth heap, scoop, carry it up to the box and tip it in over his head; twice each
          const heap = HEAP[j], tip = TIPS[j], yawB = yawTo(tip[0], tip[1], BOX[0], BOX[1]);
          if (STG) {
            const ft = [STG.foot.x + (j ? 0.6 : -0.6), STG.foot.z], top = [STG.top.x, STG.top.z];
            S.y = ground(S.x, S.z);
            S.walk([[lerp(S.x, ft[0], 0.5), lerp(S.z, ft[1], 0.5), ground(lerp(S.x, ft[0], 0.5), lerp(S.z, ft[1], 0.5))], [ft[0], ft[1], ground(ft[0], ft[1])]], 1.2, f, { endYaw: yawTo(ft[0], ft[1], top[0], top[1]) });
            S.holdTo(Math.max(S.T + 0.2, STG.from + 0.6 + 1.2 * j), (s, I) => ({ pose: lk(K.idle(I.t, seed, f.base), snap(S), BOX[0], BOX[1], 0.6) }));
            S.walk([[STG.foot.x, STG.foot.z, ground(STG.foot.x, STG.foot.z)], [top[0], top[1], DY], onD(heap)], 1.0, f, { endYaw: yawTo(heap[0], heap[1], tip[0], tip[1]) });
          } else S.walk([[lerp(S.x, heap[0], 0.5), lerp(S.z, heap[1], 0.5)], heap], 1.2, f, { endYaw: yawTo(heap[0], heap[1], tip[0], tip[1]) });
          const myFills = [fills[j], fills[j + 2]], TIPD = 2.6;
          c.earth = [];
          for (let q = 0; q < 2; q++) {
            const tTip = myFills[q] - 0.6 * TIPD;
            const scoopEnd = tTip - 0.75;
            if (hyp(S.x - heap[0], S.z - heap[1]) > 0.1) S.walk([onD(heap)], 1.8, f, { endYaw: yawTo(heap[0], heap[1], tip[0], tip[1]) });
            S.holdTo(scoopEnd - 0.8, (s, I) => ({ pose: K.idle(I.t, seed, f.base) }));
            S.hold(0.8, (s) => ({ pose: K.mix(P(f.base), P(O(f.base, SCOOP)), win(s, 0, 0.8, 0.3)) }));
            c.earth.push([scoopEnd - 0.5, scoopEnd - 0.15]);
            S.walk([onD(tip)], 1.8, f, { endYaw: yawB });
            S.holdTo(tTip, () => ({ pose: P(O(f.base, CP.poses.basketHold)) }));
            S.hold(TIPD, (s) => { const u = s / TIPD; let p = K.mix(P(O(f.base, CP.poses.basketHold)), P(O(f.base, HIGH)), smooth(u / 0.35)); p = K.mix(p, P(O(f.base, TIPH)), win(u, 0.42, 0.78, 0.12)); return { pose: K.mix(p, P(f.base), smooth((u - 0.82) / 0.18)) }; });
            c.earth.push([tTip + 0.5 * TIPD, tTip + 0.7 * TIPD, 'out']);
          }
          S.walk([onD([lerp(tip[0], heap[0], 0.6), lerp(tip[1], heap[1], 0.6)])], 1.0, f, { endYaw: yawB });
          S.hold(1.2, (s, I) => ({ pose: lk(K.idle(I.t, seed, f.base), snap(S), BOX[0], BOX[1], 0.6) }));
          if (STG) {
            // down the ramp, one after the other
            const top = [STG.top.x, STG.top.z], ft = [STG.foot.x + (j ? 0.6 : -0.6), STG.foot.z];
            if (j) S.hold(1.6, (s, I) => ({ pose: K.idle(I.t, seed, f.base) }));
            S.walk([[top[0], top[1], DY], [STG.foot.x, STG.foot.z, ground(STG.foot.x, STG.foot.z)], [ft[0], ft[1], ground(ft[0], ft[1])]], 1.0, f, { endYaw: yawTo(STG.foot.x, STG.foot.z, ft[0], ft[1]) });
            S.y = undefined;
          }
          const ts3 = TENT_G(3 + j), wPt = [lerp(S.x, ts3.x, 0.25) + 1.2 * (j ? 1 : -1), lerp(S.z, ts3.z, 0.25)];
          S.walk([wPt], 1.3, f, { endYaw: yawTo(wPt[0], wPt[1], 0, -8) });
          holdMin(S, T3S[0].release - 0.4, (s, I) => ({ pose: lk(K.idle(I.t, seed, f.base), snap(S), T3c[0], T3c[1], 0.6) }));
          S.holdTo(T3S[0].impact + 3.6 + 5.0 * j, (s, I) => ({ pose: K.mix(cheer(I.t, f.base, seed, smooth((I.ct - T3S[0].impact) / 0.6)), P(f.base), smooth((s - 4.2) / 0.8)) }));
          toTent(S, f, seed, ts3, 1.3);
          const o = S.T + 0.2;
          S.holdTo(600, idleF(f, seed));
          c.vis = [[tOn - 0.6, tOn + 0.4, o, o + 1.2]];
        }
        // the earth heaps by T3's box (on rig K: there only while the box is being filled)
        {
          const n = RIG.K.root;
          void n;
        }
      }
      // ---------- T3's two engineers: one walks a treadwheel, one hauls the arm down and pulls the trigger ----------
      {
        const wh = N3 && N3.wheels ? N3.wheels.map((w) => [w.x, w.z]) : [T3P(-3.25, -4.1), T3P(3.25, -4.1)];
        const wf = N3 && N3.wheelFloor !== undefined ? N3.wheelFloor : ground(T3c[0], T3c[1]) + 0.21;
        const trig = N3 && N3.trigger ? [N3.trigger.x, N3.trigger.z] : T3P(1.5, -8);
        const ca = N3 && N3.catchAt ? [N3.catchAt.x, N3.catchAt.z] : T3P(0, -8.5);
        const fw3 = E3.face, lat = [Math.cos(fw3), -Math.sin(fw3)];
        const rope = [ca[0] - lat[0] * 1.2, ca[1] - lat[1] * 1.2], tgS = [trig[0] + lat[0] * 0.6, trig[1] + lat[1] * 0.6];
        const ax = T3P(0, -6), yawT = yawTo(tgS[0], tgS[1], ax[0], ax[1]);
        const READY = B3.ready;
        {
          // the wheel man
          const e = t3e[1], f = e.f, seed = e.seed, ws = wh[0], outW = T3P(-5.2, -4.1);
          const ts = TENT_G(-1.5);
          const S = new K.Script(ts.x, ts.z, wrapA(ts.yaw + PI), 't3eng1');
          e.S = S;
          const pts = [[lerp(ts.x, outW[0], 0.5), lerp(ts.z, outW[1], 0.5)], outW];
          S.holdTo(READY - 1.8 - walkT(S, pts, 2.0), idleF(f, seed));   // (integration: a brisker walk, later, for the budget)
          const in1 = S.T - 0.6;
          S.walk(pts, 2.0, f, { endYaw: yawTo(outW[0], outW[1], ws[0], ws[1]) });
          S.walk([[ws[0], ws[1], wf]], 0.8, f, { endYaw: fw3 });
          const rest = (s, I) => ({ pose: K.idle(I.t, seed, O(f.base, { af0: 0.95, e0: 0.7, af1: 0.9, e1: 0.75, lean: 0.06 })), y: wf });
          for (const sh of T3S) {
            holdMin(S, sh.wind[0], rest);
            S.holdTo(sh.wind[1], (s, I) => ({ pose: EN.tread(f, I.t), y: wf }));
            const h = snap(S);
            S.holdTo(sh.release + 3.6, (s, I) => ({ pose: watchShot(K.idle(I.t, seed, O(f.base, { af0: 0.95, e0: 0.7, af1: 0.9, e1: 0.75 })), I.ct, sh, h), y: wf }));
          }
          S.walk([outW], 0.8, f, { endYaw: wrapA(fw3 + 0.8) });
          toTent(S, f, seed, ts, 3.0, true);
          const o = S.T + 0.2;
          S.holdTo(600, idleF(f, seed));
          e.vis = [[in1, in1 + 1.2, o, o + 1.2]];
        }
        {
          // the rope and the trigger
          const e = t3e[0], f = e.f, seed = e.seed;
          const ts = TENT_G(-2.5);
          const S = new K.Script(ts.x, ts.z, wrapA(ts.yaw + PI), 't3eng0');
          e.S = S;
          const pts = [[lerp(ts.x, tgS[0], 0.5), lerp(ts.z, tgS[1], 0.5)], tgS];
          S.holdTo(READY - 1.2 - walkT(S, pts, 2.0), idleF(f, seed));
          const in1 = S.T - 0.6;
          S.walk(pts, 2.0, f, { endYaw: yawT });
          const GRIP = O(f.base, EN.poses.haul, { lean: -0.05, hx: -0.1 });
          for (const sh of T3S) {
            holdMin(S, sh.wind[0] - 1.6, (s, I) => ({ pose: K.idle(I.t, seed, f.base) }));
            S.walk([rope], 0.9, f, { endYaw: fw3 });
            holdMin(S, sh.wind[1], (s, I) => ({ pose: EN.haul(f, I.t) }));
            S.hold(0.6, () => ({ pose: P(O(f.base, { lean: 0.42, hx: 0.2, af0: 0.85, af1: 0.85, e0: 0.4, e1: 0.4, k0: 0.2, k1: 0.2 })) }));
            S.walk([tgS], 1.2, f, { endYaw: yawT });
            holdMin(S, sh.release - 0.15, (s, I) => { const p = P(GRIP); p.lean += 0.02 * Math.sin(I.t * 2); return { pose: p }; });
            S.hold(0.35, () => ({ pose: P(O(f.base, EN.poses.trigger)) }));
            const h = snap(S);
            S.holdTo(sh.release + 3.4, (s, I) => ({ pose: watchShot(P(O(f.base, EN.poses.trigger)), I.ct, sh, h) }));
          }
          toTent(S, f, seed, ts, 3.0, true);
          const o = S.T + 0.2;
          S.holdTo(600, idleF(f, seed));
          e.vis = [[in1, in1 + 1.2, o, o + 1.2]];
        }
      }

      // =====================================================================================================
      // THE KNIGHTS
      // =====================================================================================================
      const TAG = {
        rideUp: { m: 'ride', lance: 'whole', sword: 'hip' }, rideCouch: { m: 'ride', lance: 'whole', sword: 'hip' },
        rideBroken: { m: 'ride', lance: 'broken', sword: 'hip' }, rideSword: { m: 'ride', lance: 'none', sword: 'hand' },
        rideNone: { m: 'ride', lance: 'none', sword: 'hip' },
        footUp: { m: 'foot', lance: 'whole', sword: 'hip' }, footNone: { m: 'foot', lance: 'none', sword: 'hip' },
      };
      const kRide = (t, seed, look) => { const p = M.life(t, seed, P(KP.ride), false); p.hy *= 0.6; if (look) p.hy += look; return p; };
      const kCouch = (t, seed) => { const p = P(KP.rideCouch); p.lean += 0.03 * Math.sin(t * 1.3 + seed); return p; };
      const RIDE_GUARD = K.mix(P(KP.rideSwingDown), P(KP.rideSwingUp), 0.45);
      const kGuard = (t, seed) => { const p = Object.assign({}, RIDE_GUARD); p.af1 += 0.08 * Math.sin(t * 1.7 + seed); p.hy += 0.1 * Math.sin(t * 0.6 + seed); return p; };
      const swingAt = (t, times, base, guardP) => {
        for (const t0 of times) if (t >= t0 - 0.4 && t < t0 + 2.0) { const u = clamp((t - t0) / 1.6, 0, 1), sw = KA.swing(u, base), k = win(t - t0, -0.4, 2.0, 0.4); return K.mix(guardP, sw, k); }
        return guardP;
      };
      const strokes = (t0, t1, every, off) => { const a = []; for (let t = t0 + off; t < t1 - 1.6; t += every) a.push(t); return a; };
      const MOUNT_K = [
        [0, P(KP.stand)],
        [0.28, P(O(KP.stand, { lf0: 1.15, k0: 1.45, af0: 1.35, e0: 0.55, af1: 1.15, e1: 0.75, lean: 0.25, hx: 0.1 }))],
        [0.6, P(O(KP.ride, { lf1: -0.35, lo1: 0.95, k1: 0.25, af0: 1.0, e0: 0.5, af1: 0.95, e1: 0.8, lean: 0.3 }))],
        [1, P(KP.ride)],
      ];
      const mountPose = (u) => { for (let i = 1; i < MOUNT_K.length; i++) if (u <= MOUNT_K[i][0]) { const [u0, a] = MOUNT_K[i - 1], [u1, b] = MOUNT_K[i]; return K.mix(a, b, smooth((u - u0) / (u1 - u0))); } return P(KP.ride); };
      const RIDE_ROOT = RIDE.rootY, SEAT_Z = 0.10;
      const mountLocal = (u, out) => {
        const up = smooth((u - 0.22) / 0.42), over = smooth((u - 0.38) / 0.45), turn = smooth((u - 0.32) / 0.5);
        out.x = lerp(0.72, 0, over); out.y = RIDE_ROOT * up + 0.12 * Math.sin(PI * smooth((u - 0.3) / 0.6)); out.z = lerp(0.16, SEAT_Z, over);
        out.yaw = lerpA(-PI / 2, 0, turn);
        return out;
      };
      const besideHorse = (hs) => { const c = Math.cos(hs.yaw), s = Math.sin(hs.yaw), lx = 0.72, lz = 0.16; return { x: hs.x + lx * c + lz * s, z: hs.z - lx * s + lz * c, yaw: hs.yaw - PI / 2 }; };
      const hsAt = (HS, t) => HS.sample(t, { t, ct: t, n: 0 });
      const mount = (kn, tag) => { const S = kn.S; S.hold(1.4, (s) => ({ pose: mountPose(s / 1.4), tag: { m: 'mount', u: s / 1.4, horse: kn.h, lance: tag.lance, sword: tag.sword } })); };
      const dismount = (kn, tag) => {
        const S = kn.S, hs = hsAt(kn.HS, S.T + 1.5), side = besideHorse(hs);
        S.hold(1.4, (s) => ({ pose: mountPose(1 - s / 1.4), tag: { m: 'mount', u: 1 - s / 1.4, horse: kn.h, lance: tag.lance, sword: tag.sword } }));
        S.x = side.x; S.z = side.z; S.yaw = side.yaw;
      };
      const standH = (kn) => (s, I) => ({ pose: HA.stand(I.t, kn.h.seed) });
      const grazeH = (kn, from) => (s, I) => { const p = HA.stand(I.t, kn.h.seed), g = smooth((s - (from || 0)) / 2.2); p.at0 += 0.6 * g; p.hx += 0.35 * g; p.hy += 0.25 * g * Math.sin(I.t * 0.17 + kn.h.seed); return { pose: p }; };
      // a route that passes (px, pz) at tPass: given a departure, find the speed (or given the speed, the departure)
      const planOpts = (o) => Object.assign({ ra: 1.8, rb: 1.4, round: 3 }, o || {});
      const solveSpeed = (HS, pts, tDep, tPass, px, pz, o, lo, hi) => {
        let plan = null; lo = lo || 3; hi = hi || 24;
        for (let i = 0; i < 40; i++) { const v = 0.5 * (lo + hi); plan = pathPlan(HS, pts, v, o); if (tDep + plan.at(px, pz) > tPass) lo = v; else hi = v; }
        return plan;
      };
      const solveSpeed2 = (HS, pts, fixT, fixX, fixZ, tPass, px, pz, o, lo, hi) => {
        let plan = null, tDep = 0; lo = lo || 3; hi = hi || 26;
        for (let i = 0; i < 40; i++) { const v = 0.5 * (lo + hi); plan = pathPlan(HS, pts, v, o); tDep = fixT - plan.at(fixX, fixZ); if (tDep + plan.at(px, pz) > tPass) lo = v; else hi = v; }
        return { plan, tDep };
      };

      // ---------- the Lion knights: the horse line, the column, the ride out ----------
      const HLZ = 63, HLX = (k) => 19 + 2.0 * k;
      LION.forEach((kn, k) => { kn.k = k; kn.seed = 4.1 + k * 0.53; kn.slot = { x: HLX(k), z: HLZ, yaw: PI }; });
      const MOUNT2 = T.lionKnights2.mount;
      for (let k = 0; k < 2; k++) {
        const kn = LION[k], sl = kn.slot, side = besideHorse(sl);
        kn.HS = new K.Script(sl.x, sl.z, sl.yaw, 'lionHorse' + k);
        kn.S = new K.Script(side.x, side.z, side.yaw, 'lionKnight' + k);
        const ts = TENT_P(1.0 * k - 0.5);
        const S = kn.S, seed = kn.seed;
        S.holdTo(238 + 1.8 * k, (s, I) => ({ pose: addLook(K.idle(I.t, seed, kn.f.base), side.x, side.z, side.yaw, lerp(0, 34, smooth((I.ct - 100) / 30)), -10, 0.5), tag: TAG.footUp }));
        S.walk([[side.x - 0.6, 65.4 - 0.6 * k], [13.5, 66.2 - 0.8 * k], [5.5, 69.2 - 0.8 * k], [ts.x, ts.z]], 1.1, kn.f, { endYaw: ts.yaw, tag: TAG.footUp });
        const out1 = S.T + 0.2;
        S.holdTo(356 + 1.6 * k, (s, I) => ({ pose: K.idle(I.t, seed, kn.f.base), tag: TAG.footUp }));
        const in2 = S.T - 0.2;
        S.walk([[5.5, 69.2 - 0.8 * k], [13.5, 66.2 - 0.8 * k], [side.x - 0.6, 65.4 - 0.6 * k], [side.x, side.z]], 1.1, kn.f, { endYaw: side.yaw, tag: TAG.footUp });
        S.holdTo(MOUNT2 + 0.2 * k, (s, I) => ({ pose: addLook(K.idle(I.t, seed, kn.f.base), side.x, side.z, side.yaw, lerp(60, 40, smooth((I.ct - 360) / 20)), 70, 0.5), tag: TAG.footUp }));
        mount(kn, TAG.footUp);
        kn.vis = null; kn.riderVis = [FROM0(out1), [in2, in2 + 1.2, 800, 801]];
      }
      // the column knights: in pairs at 3, 7 and 11 m behind the head, down the road, to the horse line
      {
        const col = SG.paths.column, gaps = T.column.order.knights, v = T.column.speed;
        for (let j = 0; j < 3; j++) for (let q = 0; q < 2; q++) {
          const k = 7 - j * 2 - q, kn = LION[k];
          const lat = q === 0 ? -1.15 : 1.15;
          const pts = offsetPts(col.slice(0, 4), lat);
          const t0 = T.column.start + (gaps[j] + 1.9 * q) / v;
          const sl = kn.slot;
          kn.HS = new K.Script(pts[0][0], pts[0][1], Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), 'lionHorse' + k);
          kn.S = new K.Script(pts[0][0], pts[0][1], 0, 'lionKnight' + k);
          const HS = kn.HS, S = kn.S, seed = kn.seed, hset = horseSet(kn.h);
          HS.holdTo(t0, standH(kn));
          const route = pts.slice(1).concat([[sl.x, 67.8], [sl.x, HLZ]]);
          const plan = pathPlan(HS, route, v, { ra: 1.5, rb: 2.4, round: 3 });
          pushPath(HS, route, plan.dur, hset, { ra: 1.5, rb: 2.4, round: 3, endYaw: PI });
          const tArr = HS.T;
          S.holdTo(tArr + 1.0, (s, I) => ({ pose: kRide(I.t, seed, 0.3 * Math.sin(I.t * 0.13 + seed)), tag: TAG.rideUp }));
          HS.holdTo(tArr + 1.0 + 1.6, standH(kn));
          dismount(kn, TAG.rideUp);
          const sd = snap(S);
          S.holdTo(MOUNT2 + 0.2 * k, (s, I) => ({ pose: addLook(K.idle(I.t, seed, kn.f.base), sd.x, sd.z, sd.yaw, 0, -20, 0.5), tag: TAG.footUp }));
          mount(kn, TAG.footUp);
          kn.vis = [[t0, t0 + 1.5, 800, 801]];
        }
      }
      // ---------- the Bull knights: in the courtyard on day one; the sally on day two ----------
      const SPOTX = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5], SPOTZ = -30;
      const COLZ = (c) => -40.4 + 3.1 * c;
      BULL.forEach((kn, c) => { kn.c = c; kn.seed = 1.3 + c * 0.77; kn.spot = { x: SPOTX[c], z: SPOTZ, yaw: 0 }; });
      const SALLY = SG.sally, sallyT = (c) => T.sally2.out + 0.6 * c;
      const B_IN = 506.4;
      for (const kn of BULL) {
        const c = kn.c, sp = kn.spot, side = besideHorse(sp);
        kn.HS = new K.Script(sp.x, sp.z, sp.yaw, 'bullHorse' + c);
        kn.S = new K.Script(side.x, side.z, side.yaw, 'bullKnight' + c);
        const HS = kn.HS, S = kn.S, seed = kn.seed;
        HS.holdTo(B_IN - 1, standH(kn));
        S.holdTo(B_IN - 1, (s, I) => ({ pose: addLook(K.idle(I.t, seed, kn.f.base), side.x, side.z, side.yaw, 0, -14, 0.4), tag: TAG.footUp }));
        // day two: mounted in a column behind the postern (out of everyone's sight behind the walls), lances up
        HS.x = 0; HS.z = COLZ(c); HS.yaw = PI;
        S.x = 0; S.z = COLZ(c); S.yaw = PI;
      }
      // ---------- the Bull friends ----------
      FRI.forEach((kn, c) => { kn.c = c; kn.seed = 2.9 + c * 0.61; });

      // ---------- the clash: lanes, the pass, the melee ----------
      const ZC = 25, XC = (p) => 30 + 4.5 * p, MR = 1.1;
      const uE = [0, 1], lE = [1, 0];                                       // the Bulls ride south; their left is east
      // the unhorsings (SIEGE.times.unhorsed): who falls in which pair, and how each is played here. turn1 makes the
      // pair's first wheel a half (2) or a whole (4) turn, so the one who falls is on the open side of the line (east:
      // the north side; west: the outer end), never where anyone rides later; graze: where his horse stops to graze.
      const UN = T.unhorsed || [];
      // route: the riderless horse's way to its grazing place (the last point), round anything lying down; clear: where
      // the foe draws back to. (East: the pairs' centres are x 30, 34.5, 39, 43.5, 48 at z 25; the one who falls lies
      // north of his horse (from z 21 to 23), or south (z 27 to 29) and his horse leaves north.)
      const FALLPLAN = {
        e2: { clear: [39, 29.6], route: [[40.9, 23.5], [41.3, 20.0], [39.5, 17], [26.5, 16.5]] },
        e1: { turn1: 2, clear: [35.9, 21.2], route: [[33.3, 25.4], [32.6, 21.6], [33.5, 8.5]] },
        e3: { turn1: 4, clear: [44.6, 20.4], route: [[42.5, 25.1], [42.6, 21.0], [41.5, 10.5]] },
        e4: { clear: [50.6, 28.6], route: [[50.4, 23.6], [52.6, 22.2], [55, 18]] },
        w0: { graze: [-55, 24.5] }, w1: { graze: [-50, 30] }, w2: { graze: [-46, 6.5] }, e0: { graze: [24, 20] },
      };
      const fallOf = (pr, isB) => UN.find((u) => (u.clash === 'west') === !pr.east && u.pair === pr.p && ((u.side === 'lion') !== isB)) || null;
      const tCE = (p) => T.clash2.knightsEast[0] + 0.25 * p;
      const pairs = [];
      // east: Bull c = p against the Lion at slot 3 + p
      for (let p = 0; p < 5; p++) {
        const b = BULL[p], l = LION[3 + p], xc = XC(p);
        pairs.push({ b, l, m: [xc, ZC], u: uE, lft: lE, tC: tCE(p), east: true, p });
        b.pair = pairs[pairs.length - 1]; l.pair = b.pair;
      }
      // west: friend q against the Lion at slot q
      const uW = (() => { const d = [SG.clashWest[0] - SG.paths.friends[3][0], SG.clashWest[1] - SG.paths.friends[3][1]], L = hyp(d[0], d[1]); return [d[0] / L, d[1] / L]; })();
      const lW = [uW[1], -uW[0]];
      for (let q = 0; q < 3; q++) {
        const fr = FRI[q], l = LION[q], m = [SG.clashWest[0] + (q - 1) * 4.5 * lW[0], SG.clashWest[1] + (q - 1) * 4.5 * lW[1]];
        pairs.push({ b: fr, l, m, u: uW, lft: lW, tC: T.clash2.knightsWest[0] + 0.25 * q, east: false, p: q });
        fr.pair = pairs[pairs.length - 1]; l.pair = fr.pair;
      }
      for (const pr of pairs) {
        pr.fallL = fallOf(pr, false); pr.fallB = fallOf(pr, true);
        pr.fp = (pr.fallL || pr.fallB) ? (FALLPLAN[(pr.east ? 'e' : 'w') + pr.p] || { graze: [pr.m[0] + 8 * pr.lft[0], pr.m[1] + 8 * pr.lft[1]] }) : null;
      }
      const laneB = (pr, a) => [pr.m[0] - 0.95 * pr.lft[0] + a * pr.u[0], pr.m[1] - 0.95 * pr.lft[1] + a * pr.u[1]];
      const laneL = (pr, a) => [pr.m[0] + 0.95 * pr.lft[0] + a * pr.u[0], pr.m[1] + 0.95 * pr.lft[1] + a * pr.u[1]];
      const OVER = 7;
      // ---- the Bulls' sally: through the postern, round the east side, down their lanes ----
      for (const kn of BULL) {
        const c = kn.c, HS = kn.HS, S = kn.S, seed = kn.seed, hset = horseSet(kn.h), pr = kn.pair;
        const head = [[0, COLZ(c) - 1.5], [0, -42.4], [0, -46]].concat(SALLY.slice(1, 9));
        let route, tPass, ptPass;
        if (pr) { route = head.concat([laneB(pr, -9), laneB(pr, 0), laneB(pr, OVER)]); ptPass = laneB(pr, 0); tPass = pr.tC; }
        else { route = head.concat([[49.5, 12.5]]); ptPass = null; }
        const o = planOpts({ ra: 2.0, rb: pr ? 1.6 : 2.4, round: 3 });
        let plan, tDep;
        if (pr) ({ plan, tDep } = solveSpeed2(HS, route, sallyT(c), 0, -46, tPass, ptPass[0], ptPass[1], o, 6, 24));
        else { plan = pathPlan(HS, route, 13, o); tDep = sallyT(c) - plan.at(0, -46); }
        HS.holdTo(tDep, standH(kn));
        pushPath(HS, route, plan.dur, hset, Object.assign({}, o, pr ? {} : { endYaw: -2.4 }));
        kn.tSallyEnd = HS.T;
        S.holdTo(tDep - 0.6, (s, I) => ({ pose: kRide(I.t, seed, 0.15 * Math.sin(I.t * 0.13 + seed)), tag: TAG.rideUp }));
        if (pr) {
          // lance up out of the postern (under its vault), couched from the turn into the lane
          const tCouch = tDep + plan.at(...laneB(pr, -9)) - 0.6;
          S.holdTo(tCouch, (s, I) => ({ pose: kRide(I.t, seed, 0), tag: TAG.rideUp }));
          S.holdTo(pr.tC - 0.05, (s, I) => ({ pose: kCouch(I.t, seed), tag: TAG.rideCouch }));
          S.holdTo(pr.tC + 1.2, (s, I) => ({ pose: K.mix(P(KP.rideCouch), P(O(KP.ride, { af1: 0.5, e1: 1.1 })), smooth(s / 1.2)), tag: TAG.rideBroken }));
          S.holdTo(pr.tC + 2.1, (s, I) => ({ pose: P(O(KP.ride, { af1: 0.15, e1: 0.25, ao1: 0.25, at1: 0.6, twist: -0.1 })), tag: s < 0.45 ? TAG.rideBroken : TAG.rideNone }));
        } else S.holdTo(kn.tSallyEnd + 0.5, (s, I) => ({ pose: kRide(I.t, seed, 0), tag: TAG.rideUp }));
        kn.vis = [FROM0(227.5 + 0.2 * c), [B_IN, B_IN + 0.8, 800, 801]];
      }
      // ---- the friends: out of the woods at a trot in three ranks of two, the front three charge ----
      {
        const track = new Path([[-118, 10]].concat(SG.paths.friends));
        const RIN = T.relief.rideIn;
        FRI.forEach((kn) => {
          const c = kn.c, rank = c < 3 ? 0 : 1, file = [-3.4, 0, 3.4][c % 3];
          const d0 = 14 - 6 * rank, d1 = track.L - 6 * rank;
          const pts = offsetPts(track.sub(d0, d1), file);
          kn.HS = new K.Script(pts[0][0], pts[0][1], PI / 2, 'friendHorse' + c);
          kn.S = new K.Script(pts[0][0], pts[0][1], PI / 2, 'friendKnight' + c);
          const HS = kn.HS, S = kn.S, seed = kn.seed, hset = horseSet(kn.h);
          HS.holdTo(RIN[0], standH(kn));
          pushPath(HS, pts.slice(1), RIN[1] - RIN[0], hset, { ra: 1.6, rb: kn.pair ? 0.4 : 1.8, round: 2 });
          S.holdTo(RIN[1] - 1.2, (s, I) => ({ pose: kRide(I.t, seed, 0.25 * Math.sin(I.t * 0.2 + seed)), tag: TAG.rideUp }));
          const pr = kn.pair;
          if (pr) {
            const route = [laneB(pr, -8), laneB(pr, 0), laneB(pr, 5)];
            const o = planOpts({ ra: 0.8, rb: 1.6, round: 2 });
            const plan = solveSpeed(HS, route, HS.T, pr.tC, ...laneB(pr, 0), o, 2, 20);
            pushPath(HS, route, plan.dur, hset, o);
            S.holdTo(pr.tC - 0.05, (s, I) => ({ pose: kCouch(I.t, seed), tag: TAG.rideCouch }));
            S.holdTo(pr.tC + 1.2, (s, I) => ({ pose: K.mix(P(KP.rideCouch), P(O(KP.ride, { af1: 0.5, e1: 1.1 })), smooth(s / 1.2)), tag: TAG.rideBroken }));
            S.holdTo(pr.tC + 2.1, (s, I) => ({ pose: P(O(KP.ride, { af1: 0.15, e1: 0.25, ao1: 0.25, at1: 0.6, twist: -0.1 })), tag: s < 0.45 ? TAG.rideBroken : TAG.rideNone }));
          } else {
            // the reserve: a few paces on and they halt, lances and pennons up, watching
            const res = [[-56.2, 15.6], [-57.6, 10.6], [-59.0, 5.6]][c - 3];
            pushPath(HS, [res], 3.2, hset, { ra: 1.0, rb: 1.4, endYaw: PI / 2 + 0.35 });
            kn.reserve = res;
          }
          kn.vis = [[RIN[0] - 0.2, RIN[0] + 1.4, 800, 801]];
        });
      }
      // ---- the Lions ride out: east down the meadow's west edge, west between the guns and the pavises ----
      for (const pr of pairs) {
        const kn = pr.l, HS = kn.HS, S = kn.S, seed = kn.seed, hset = horseSet(kn.h), sl = kn.slot;
        const route = (pr.east ? [[sl.x + 2.5, 59], [34 + 3.4 * pr.p, 52]] : [[sl.x - 3, 60], [6, 52], [2, 40], [-2, 26.5], [-28, 24.2]]).concat([laneL(pr, 9), laneL(pr, 0), laneL(pr, -OVER)]);
        const o = planOpts({ ra: 1.8, rb: 1.4, round: 3 });
        const tReady = Math.max(HS.T, MOUNT2 + 0.2 * kn.k + 1.6);
        let plan = pathPlan(HS, route, pr.east ? 9 : 10.5, o);
        let tDep = pr.tC - plan.at(...laneL(pr, 0));
        if (tDep < tReady) { plan = solveSpeed(HS, route, tReady, pr.tC, ...laneL(pr, 0), o, 4, 24); tDep = tReady; }
        HS.holdTo(tDep, standH(kn));
        pushPath(HS, route, plan.dur, hset, o);
        S.holdTo(pr.tC - 2.2, (s, I) => ({ pose: kRide(I.t, seed, 0), tag: TAG.rideUp }));
        S.holdTo(pr.tC - 0.05, (s, I) => ({ pose: kCouch(I.t, seed), tag: TAG.rideCouch }));
        S.holdTo(pr.tC + 1.2, (s, I) => ({ pose: K.mix(P(KP.rideCouch), P(O(KP.ride, { af1: 0.5, e1: 1.1 })), smooth(s / 1.2)), tag: TAG.rideBroken }));
        S.holdTo(pr.tC + 2.1, (s, I) => ({ pose: P(O(KP.ride, { af1: 0.15, e1: 0.25, ao1: 0.25, at1: 0.6, twist: -0.1 })), tag: s < 0.45 ? TAG.rideBroken : TAG.rideNone }));
      }
      // ---- each pair: wheel round at the end of the pass and come back side by side, then the melee ----
      const TH0 = PI / 2, DTHof = (pr) => (pr.east ? -PI / 2 : PI / 2);
      // the melee's wheels [from, seconds, quarter turns]; a pair with a fall may make its first one a half or whole turn
      const wheelsOf = (pr) => {
        const o = (pr.p % 3) * 0.4, t0 = pr.tC, w = [[t0 + 7.6 + o, 2.8, 1], [t0 + 13.4 + o, 2.8, 1], [t0 + 18.2 + o, 2.8, 1]];
        if (pr.fp && pr.fp.turn1) { w[0][2] = pr.fp.turn1; w[0][1] = pr.fp.turn1 === 2 ? 4.0 : 6.4; }
        return w;
      };
      for (const pr of pairs) {
        for (const [kn, isB] of [[pr.b, true], [pr.l, false]]) {
          const HS = kn.HS, set = horseSet(kn.h);
          HS.hold(0.2, standH(kn));
          pushTurn(HS, wrapA(HS.yaw + PI), 1.6, set);
          const th = isB ? TH0 : TH0 + PI, p = arcPos(pr.m, pr.u, pr.lft, MR, th, [0, 0]);
          pushPath(HS, [p], 2.6, set, { endYaw: arcYaw(pr.m, pr.u, pr.lft, MR, th, Math.sign(DTHof(pr))), ra: 0.9, rb: 0.9 });
        }
      }
      const T_END = T.clash2.knightsEast[1];
      const meleeHorse = (pr, kn, isB, tEnd) => {
        const HS = kn.HS, set = horseSet(kn.h);
        let th = isB ? TH0 : TH0 + PI;
        for (const [a, d, q] of wheelsOf(pr)) {
          if (a + d > tEnd) break;
          HS.holdTo(a, standH(kn));
          pushArcG(HS, pr.m, pr.u, pr.lft, MR, th, th + DTHof(pr) * q, d, set);
          th += DTHof(pr) * q;
        }
        HS.holdTo(tEnd, standH(kn));
      };
      // what lies on the ground (the fallen) and the grazing horses, from when: every later route keeps clear of them
      const OBST = [];
      const segD = (px, pz, o) => { const ex = o.bx - o.ax, ez = o.bz - o.az, L2 = ex * ex + ez * ez || 1e-9, u = clamp(((px - o.ax) * ex + (pz - o.az) * ez) / L2, 0, 1), cx = o.ax + ex * u, cz = o.az + ez * u; return [hyp(px - cx, pz - cz), cx, cz]; };
      // a route from (x0, z0) through pts at time t, with a waypoint put in beside anything it would pass within clr m
      // of (the first 2.5 m are free: whoever starts close to something is moving away from it)
      const detour = (x0, z0, pts, t, clr) => {
        clr = clr === undefined ? 2.3 : clr;
        const P0 = [[x0, z0]].concat(pts.map((p) => [p[0], p[1]]));
        for (let it = 0; it < 10; it++) {
          let worst = null, run = 0;
          for (let i = 1; i < P0.length; i++) {
            const a = P0[i - 1], b = P0[i], L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 0.25));
            for (let j = 0; j <= n; j++) {
              const dd = run + L * j / n;
              if (dd < 2.5) continue;
              const px = lerp(a[0], b[0], j / n), pz = lerp(a[1], b[1], j / n);
              for (const o of OBST) {
                if (o.t > t) continue;
                const [d, cx, cz] = segD(px, pz, o), lim = clr + o.r;
                if (d < lim && (!worst || d - lim < worst.over)) worst = { over: d - lim, i, px, pz, cx, cz, lim, dx: b[0] - a[0], dz: b[1] - a[1] };
              }
            }
            run += L;
          }
          if (!worst) break;
          let nx = worst.px - worst.cx, nz = worst.pz - worst.cz, nL = hyp(nx, nz);
          if (nL < 0.05) { const dl = hyp(worst.dx, worst.dz) || 1; nx = -worst.dz / dl; nz = worst.dx / dl; nL = 1; }
          const k = (worst.lim + 0.9) / nL;
          P0.splice(worst.i, 0, [worst.cx + nx * k, worst.cz + nz * k]);
        }
        return P0.slice(1);
      };
      // the melee, each pair's sword strokes, and the falls: the one who loses his seat and his foe both cut at once,
      // the blades meet, and he slides from the saddle on the side away from his foe and lies still on his back
      const fallen = [];
      for (const pr of pairs) {
        const uL = pr.fallL, uB = pr.fallB, fallL = uL ? uL.fall : null, fallB = uB ? uB.fall : null, tF = fallL || fallB;
        meleeHorse(pr, pr.b, true, fallL ? fallL + 0.5 : (fallB || T_END));
        meleeHorse(pr, pr.l, false, fallB ? fallB + 0.5 : (fallL || T_END));
        const sB = pr.b.seed, sL = pr.l.seed;
        let stB = strokes(pr.tC + 6.2 + 0.3 * pr.p, (tF || T_END) - 0.6, 3.1, 0);
        let stL = strokes(pr.tC + 7.7 + 0.3 * pr.p, (tF || T_END) - 0.6, 3.1, 0);
        if (tF) { const last = (a, t) => a.filter((x) => x < t - 2.1).concat([t]); stB = last(stB, tF - (fallB ? 1.25 : 1.4)); stL = last(stL, tF - (fallL ? 1.25 : 1.4)); }
        pr.b.S.holdTo(fallB || (fallL ? fallL + 0.2 : T_END - 0.3), (s, I) => ({ pose: swingAt(I.ct, stB, KP.ride, kGuard(I.t, sB)), tag: TAG.rideSword }));
        pr.l.S.holdTo(fallL || (fallB ? fallB + 0.2 : T_END - 0.3), (s, I) => ({ pose: swingAt(I.ct, stL, KP.ride, kGuard(I.t, sL)), tag: TAG.rideSword }));
        for (const [kn, foe, u] of [[pr.l, pr.b, uL], [pr.b, pr.l, uB]]) {
          if (!u) continue;
          const t0 = u.fall, hs = hsAt(kn.HS, t0), fh = hsAt(foe.HS, t0);
          let ax = hs.x - fh.x, az = hs.z - fh.z; const aL = hyp(ax, az) || 1; ax /= aL; az /= aL;
          const lx = Math.cos(hs.yaw), lz = -Math.sin(hs.yaw), sgn = ax * lx + az * lz >= 0 ? 1 : -1;
          kn.fall = { t0, x: hs.x + Math.sin(hs.yaw) * SEAT_Z, z: hs.z + Math.cos(hs.yaw) * SEAT_Z, yaw: hs.yaw, yawEnd: hs.yaw - sgn * PI / 2, v: 0, sx: lx * sgn, sz: lz * sgn };
          kn.S.holdTo(600, (s) => ({ pose: P(KP.ride), tag: { m: 'fallRide', fall: kn.fall, lance: 'none', sword: 'hip' } }));
          kn.fallen = true; kn.un = u; kn.foe = foe; kn.pr = pr;
          // where he lies: from his feet (beside the horse) back to his head
          const fx = kn.fall.x + kn.fall.sx, fz = kn.fall.z + kn.fall.sz;
          kn.body = [fx, fz, fx - Math.sin(kn.fall.yawEnd) * 1.75, fz - Math.cos(kn.fall.yawEnd) * 1.75];
          OBST.push({ t: t0 + 0.3, ax: kn.body[0], az: kn.body[1], bx: kn.body[2], bz: kn.body[3], r: 0.45 });
          if (kn.side === 'lion' && pr.east) foe.stayLine = true;      // the Bull stays near the fallen Lion, watching over him
          fallen.push(kn);
        }
      }
      // in the order they fall: the foe draws back clear of him, and his horse, startled and unhurt, trots off riderless
      // the way it faces (along the line of the fight, never back over him), round anything lying down, and grazes
      fallen.sort((a, b) => a.un.fall - b.un.fall);
      for (const kn of fallen) {
        const u = kn.un, t0 = u.fall, foe = kn.foe, pr = kn.pr, tr = u.horseTrots, HS = kn.HS, set = horseSet(kn.h);
        const h0 = hsAt(HS, t0), sx = kn.fall.sx, sz = kn.fall.sz;
        let fx = -sz, fz = sx; if (fx * Math.sin(h0.yaw) + fz * Math.cos(h0.yaw) < 0) { fx = -fx; fz = -fz; }
        const onU = Math.abs(sx * pr.u[0] + sz * pr.u[1]) > 0.7, a = onU ? 0.9 : 0.25;
        let cx = -sx * a - fx, cz = -sz * a - fz; const cL = hyp(cx, cz) || 1; cx /= cL; cz /= cL;
        const fp = pr.fp || {}, fHS = foe.HS, fs = hsAt(fHS, t0 + 0.5), clear = fp.clear || [fs.x + cx * 3.4, fs.z + cz * 3.4];
        pushPath(fHS, detour(fs.x, fs.z, [clear], t0 + 0.5), 4.0, horseSet(foe.h), { endYaw: yawTo(clear[0], clear[1], pr.m[0], pr.m[1]), ra: 1.0, rb: 1.2 });
        fHS.holdTo(Math.max(T_END, fHS.T), standH(foe));
        foe.S.holdTo(T_END - 0.3, (s, I) => ({ pose: K.mix(swingAt(I.ct, [t0 - 1.4, t0 - 1.25], KP.ride, kGuard(I.t, foe.seed)), K.mix(kGuard(I.t, foe.seed), P(KP.ride), 0.55), smooth((I.ct - t0 - 1.5) / 1.5)), tag: TAG.rideSword }));
        // the horse: a toss of the head as the saddle empties, then off at a trot
        HS.holdTo(tr[0], (s, I) => ({ pose: HA.toss(clamp((I.ct - t0) / 1.4, 0, 1), kn.h.seed, HA.stand(I.t, kn.h.seed)) }));
        const g = fp.route ? fp.route[fp.route.length - 1] : fp.graze || [HS.x + fx * 10, HS.z + fz * 10];
        const route = detour(HS.x, HS.z, fp.route || [[HS.x + fx * 2.6 - sx * 0.3, HS.z + fz * 2.6 - sz * 0.3], g], t0 + 1);
        pushPath(HS, route, tr[1] - tr[0], set, { ra: 1.3, rb: 1.8, round: 2 });
        HS.holdTo(600, grazeH(kn, 0));
        kn.grazeFrom = tr[1]; kn.graze = g;
        OBST.push({ t: tr[0], ax: g[0], az: g[1], bx: g[0], bz: g[1], r: 1.3 });
      }
      // the Bull without a partner: watches from his halt, then rides in to the edge of the press
      {
        const kn = BULL[5], HS = kn.HS;
        HS.holdTo(T.clash2.knightsEast[0] + 9, standH(kn));
        pushPath(HS, [[51.5, 16.5]], 4.0, horseSet(kn.h), { endYaw: -PI / 2 + 0.2, ra: 1.0, rb: 1.2 });
        HS.holdTo(T_END, standH(kn));
        kn.S.holdTo(T_END - 0.3, (s, I) => ({ pose: K.mix(kRide(I.t, kn.seed, 0), kGuard(I.t, kn.seed), smooth((I.ct - T.clash2.knightsEast[0] - 9) / 2)), tag: TAG.rideUp }));
      }
      // ---------- after the clash ----------
      // every route from here on keeps clear of the fallen and the grazing horses (detour)
      const SO = (k) => [-4 + 3.0 * k, SG.standOffLine.z];
      const standers = LION.filter((kn) => !kn.fallen);
      // west Lions take the stand-off line's west places, east Lions its east ones
      const westL = standers.filter((kn) => !kn.pair.east), eastL = standers.filter((kn) => kn.pair.east);
      westL.concat(eastL).forEach((kn, k) => { kn.so = SO(k); });
      // the west Lions leave one after another, the nearest first, so they don't bunch on the way
      westL.slice().sort((a, b) => hyp(a.HS.x + 30, a.HS.z - 24.4) - hyp(b.HS.x + 30, b.HS.z - 24.4)).forEach((kn, i) => { kn.goAt = T.standOff.pullBack[0] - 0.3 + 0.9 * i; });
      // and the east Lions in the order of their places on the line, each a little further south on the way
      eastL.slice().sort((a, b) => a.so[0] - b.so[0]).forEach((kn, i) => { kn.goAt = T.standOff.pullBack[0] - 0.5 + 0.9 * i; kn.viaZ = 33 + 1.4 * i; });
      for (const kn of standers) {
        const HS = kn.HS, S = kn.S, seed = kn.seed, set = horseSet(kn.h), so = kn.so;
        HS.holdTo(kn.goAt, standH(kn));
        const route = detour(HS.x, HS.z, kn.pair.east ? [[HS.x - 0.5, kn.viaZ], [so[0] + 4, 38], [so[0], 46], so] : [[-30, 24.4], [-8, 29], [so[0], 46], so], 600);
        const plan = pathPlan(HS, route, 11, { ra: 1.6, rb: 2.2, round: 3 });
        pushPath(HS, route, plan.dur, set, { ra: 1.6, rb: 2.2, round: 3 });
        HS.hold(0.3, standH(kn));
        pushTurn(HS, PI, 1.9, set);
        kn.inLine = HS.T;
        if (HS.T > T.standOff.stand[0] + 3) console.warn('people: ' + HS.name + ' is in the stand-off line late, ' + HS.T.toFixed(1));
        S.holdTo(T.standOff.pullBack[0] + 0.6, (s, I) => ({ pose: K.mix(kGuard(I.t, seed), P(KP.ride), smooth(s / 0.6)), tag: TAG.rideSword }));
        S.holdTo(T.lionsLeave.turn, (s, I) => ({ pose: kRide(I.t, seed, 0.12 * Math.sin(I.t * 0.1 + seed)), tag: TAG.rideNone }));
      }
      // the Lions go home: the knights lead along SIEGE.paths.lionsLeave, out of sight in the eastern woods
      {
        const LL = SG.paths.lionsLeave, order = standers.slice().sort((a, b) => a.so[0] - b.so[0]);
        order.forEach((kn, r) => {
          const HS = kn.HS, set = horseSet(kn.h), S = kn.S, seed = kn.seed;
          const tGo = T.lionsLeave.turn + 0.6 + 1.0 * r;
          HS.holdTo(tGo, standH(kn));
          pushTurn(HS, 0.0, 2.0, set);
          const route = [[kn.so[0], 56.5], [25.2, 64.8]].concat(LL.slice(2, 5)).concat([[104, 89.5]]);
          const plan = pathPlan(HS, route, 5.9, { ra: 1.6, rb: 0.3, round: 3 });
          pushPath(HS, route, plan.dur, set, { ra: 1.6, rb: 0.3, round: 3 });
          const tOut = Math.min(T.lionsLeave.gone - 1.4, HS.T - 1.2);
          if (kn.k >= 2) HS.holdTo(600, standH(kn));
          S.holdTo(tOut + 2, (s, I) => ({ pose: kRide(I.t, seed, 0), tag: TAG.rideNone }));
          kn.tOut = tOut;
        });
      }
      // the fallen, under the final mist: their scripts cut at lateHome and set down in their morning places (they fade
      // out under the mist first and in again later, or not until their day starts)
      const LATE_HOME = MIST[0] + 4;
      const sendHome = (kn, hs, rs, idle) => {
        for (const S of [kn.HS, kn.S]) { const k = S.find(LATE_HOME); S.steps.length = k + 1; S.steps[k].dur = LATE_HOME - S.steps[k].t0; S.T = LATE_HOME; }
        kn.HS.x = hs.x; kn.HS.z = hs.z; kn.HS.yaw = hs.yaw; kn.HS.holdTo(600, standH(kn));
        kn.S.x = rs.x; kn.S.z = rs.z; kn.S.yaw = rs.yaw; kn.S.holdTo(600, idle);
      };
      // the Bulls: a line in the meadow, the chase to the camp's edge, home round the east side under the mist
      {
        const bulls = BULL.filter((kn) => !kn.fallen);
        bulls.forEach((kn, r) => {
          const HS = kn.HS, S = kn.S, seed = kn.seed, set = horseSet(kn.h), x = kn.pair ? kn.pair.m[0] + 1.1 : XC(3) + 1.1;
          HS.holdTo(T.standOff.pullBack[0] + 5.5 + 0.4 * r, standH(kn));
          if (!kn.stayLine) pushPath(HS, detour(HS.x, HS.z, [[x + 1.4, 13.9], [x, 16.5]], 600), 5.2, set, { endYaw: 0, ra: 1.0, rb: 1.4 });
          else pushTurn(HS, 0, 2.0, set);
          HS.holdTo(T.chase[0] + 0.4 * r, standH(kn));
          // the chase lanes go round the fallen: west of them, or east of them all
          const x2 = [30, 33.5, 37, 46, 49.5][r], xc = [28, 31.5, 37, 51, 53][r];
          const lane = [[xc, 22], [xc, 30], [x2, 40], [x2, 48]].filter((p) => p[1] > HS.z + 1.5);
          pushPath(HS, detour(HS.x, HS.z, lane, 600), T.chase[1] - T.chase[0] - 0.4 * r, set, { ra: 2.0, rb: 2.4 });
          kn.chaseEnd = [x2, 48];
          S.holdTo(T.standOff.pullBack[0] + 1, (s, I) => ({ pose: K.mix(kGuard(I.t, seed), P(KP.ride), smooth(s / 1)), tag: TAG.rideSword }));
          S.holdTo(T.chase[1], (s, I) => ({ pose: kRide(I.t, seed, 0.1 * Math.sin(I.t * 0.12 + seed)), tag: TAG.rideSword }));
        });
        // home: through the postern one after another while it's open under the mist, to the morning places (east of
        // the fallen and the grazing horses, then the sally path back)
        const home = bulls.slice().sort((a, b) => b.chaseEnd[0] - a.chaseEnd[0]);
        const back = SALLY.slice().reverse();          // T2 ... the postern
        const iE = back.findIndex((p) => p[0] === 42 && p[1] === -6);
        const tail = back.slice(iE, back.length);      // [42, -6] ... [0, -46]
        home.forEach((kn, r) => {
          const HS = kn.HS, S = kn.S, seed = kn.seed, set = horseSet(kn.h), sp = kn.spot;
          const route = detour(kn.chaseEnd[0], kn.chaseEnd[1], [[kn.chaseEnd[0] + 0.5, 44.5], [52.5, 34], [52.5, 21], [46, 4]], 600).concat(tail).concat([[0, -42.4], [sp.x * 0.4, -37], [sp.x, -33.6], [sp.x, sp.z]]);
          const tPost = T.postern[2][1] + 0.3 + 1.5 * r;
          const o = { ra: 2.0, rb: 2.2, round: 3, endYaw: 0 };
          let lo = 6, hi = 24, plan = null, tDep = 0;
          for (let i = 0; i < 40; i++) { const v = 0.5 * (lo + hi); plan = pathPlan(HS, route, v, o); tDep = tPost - plan.at(0, -46); if (tDep < Math.max(HS.T, T.knightsHome[0] + 1.1 * r) + 0.3) lo = v; else hi = v; }
          HS.holdTo(tDep, standH(kn));
          pushPath(HS, route, plan.dur, set, o);
          const tArr = HS.T;
          HS.holdTo(600, standH(kn));
          S.holdTo(tDep + 0.5, (s, I) => ({ pose: K.mix(P(KP.ride), kRide(I.t, seed, 0), smooth(s / 0.5)), tag: TAG.rideNone }));
          S.holdTo(tArr + 0.3, (s, I) => ({ pose: kRide(I.t, seed, 0), tag: TAG.rideNone }));
          dismount(kn, TAG.rideUp);
          const side = snap(S);
          S.holdTo(600, (s, I) => ({ pose: addLook(K.idle(I.t, seed, kn.f.base), side.x, side.z, side.yaw, 0, -14, 0.4), tag: TAG.footUp }));
          if (HS.T > 600.01 || S.T > 600.01) console.warn('people: Bull knight ' + kn.c + ' is home late', HS.T.toFixed(2), S.T.toFixed(2));
        });
        // the fallen Bulls and their horses go under the mist and are back in the courtyard by the morning
        for (const fb of BULL.filter((kn) => kn.fallen)) fb.vis = [FROM0(227.5 + 0.2 * fb.c), [B_IN, B_IN + 0.8, MIST[0] + 1.5, MIST[0] + 3], SEAM_IN(595)];
      }
      // the friends: back to their line, wait, and back into the western woods (the fallen friend lies until the mist)
      {
        const FLv = SG.friendsLine, BL = T.relief.backToLine, LV = T.relief.leave;
        const order = FRI.filter((kn) => !kn.fallen).sort((a, b) => hsAt(a.HS, BL[0]).z - hsAt(b.HS, BL[0]).z);
        const slot = order.length < FLv.length ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 4, 5];
        order.forEach((kn, r) => {
          const HS = kn.HS, S = kn.S, seed = kn.seed, set = horseSet(kn.h), sp = FLv[slot[r]];
          HS.holdTo(BL[0] + 0.25 * r, standH(kn));
          const cur = hsAt(HS, BL[0]);
          pushPath(HS, detour(cur.x, cur.z, [[lerp(cur.x, sp[0], 0.5) + 1.5, lerp(cur.z, sp[1], 0.5)], [sp[0] + 1.6, sp[1]], sp], 600), BL[1] - BL[0] + 1.5 - 0.25 * r, set, { endYaw: PI / 2, ra: 1.2, rb: 2.0, round: 2 });
          if (kn.pair) S.holdTo(BL[0] + 0.6, (s, I) => ({ pose: K.mix(kGuard(I.t, seed), P(KP.ride), smooth(s / 0.6)), tag: TAG.rideSword }));
          else S.holdTo(BL[0] + 0.6, (s, I) => ({ pose: kRide(I.t, seed, 0), tag: TAG.rideUp }));
          S.holdTo(LV[0], (s, I) => ({ pose: kRide(I.t, seed, 0.15 * Math.sin(I.t * 0.1 + seed)), tag: kn.pair ? TAG.rideNone : TAG.rideUp }));
          // back along the track one behind another, from the middle of the line out
          const rkL = [4, 2, 0, 1, 3, 5][r];
          const tGo = LV[0] + 1.15 * rkL;
          HS.holdTo(tGo, standH(kn));
          pushTurn(HS, -PI / 2, 1.6, set);
          const track = detour(HS.x, HS.z, [[sp[0] - 4.5, sp[1]], [-62, lerp(sp[1], 10, 0.8)], [-70, 10.5], [-90, 10], [-108, 10]], 600);
          const plan = pathPlan(HS, track, 5.0, { ra: 1.6, rb: 0.3 });
          pushPath(HS, track, plan.dur, set, { ra: 1.6, rb: 0.3 });
          const tOut = Math.min(LV[1] - 1.4, HS.T - 1.4);
          HS.holdTo(600, standH(kn));
          S.holdTo(600, (s, I) => ({ pose: kRide(I.t, seed, 0), tag: kn.pair ? TAG.rideNone : TAG.rideUp }));
          kn.vis[0][2] = tOut; kn.vis[0][3] = tOut + 1.4;
        });
        for (const kn of FRI) if (kn.fallen) { kn.vis[0][2] = MIST[0] + 1.5; kn.vis[0][3] = MIST[0] + 3; }
      }
      // the Lions' vis: the column knights fade out in the woods; the two camp knights too, and are back at the horse
      // line under the mist; the fallen go under the mist (a fallen camp knight is back by his horse at the line)
      for (const kn of LION) {
        if (kn.fallen && kn.k >= 2) { kn.vis = kn.vis.map((w) => w.slice()); kn.vis[kn.vis.length - 1][2] = MIST[0] + 1.5; kn.vis[kn.vis.length - 1][3] = MIST[0] + 3; continue; }
        if (kn.k >= 2) { kn.vis[0][2] = kn.tOut; kn.vis[0][3] = kn.tOut + 1.4; continue; }
        const sl = kn.slot, side = besideHorse(sl), atLine = (s, I) => ({ pose: addLook(K.idle(I.t, kn.seed, kn.f.base), side.x, side.z, side.yaw, 0, -20, 0.5), tag: TAG.footUp });
        if (kn.fallen) {
          kn.vis = [[-10, -9, MIST[0] + 1.5, MIST[0] + 3], SEAM_IN(593 + 0.5 * kn.k)];
          kn.riderVis[1][2] = MIST[0] + 1.5; kn.riderVis[1][3] = MIST[0] + 3; kn.riderVis.push(SEAM_IN(593 + 0.5 * kn.k));
          sendHome(kn, sl, side, atLine);
          continue;
        }
        // a camp knight: off the road, then by his horse again at the line
        kn.vis = [[-10, -9, kn.tOut, kn.tOut + 1.4], SEAM_IN(593 + 0.5 * kn.k)];
        kn.riderVis[1][2] = kn.tOut; kn.riderVis[1][3] = kn.tOut + 1.4; kn.riderVis.push(SEAM_IN(593 + 0.5 * kn.k));
        kn.HS.holdTo(kn.tOut + 2, standH(kn));
        kn.HS.x = sl.x; kn.HS.z = sl.z; kn.HS.yaw = sl.yaw;
        kn.HS.holdTo(600, standH(kn));
        kn.S.holdTo(kn.tOut + 2.1, (s, I) => ({ pose: kRide(I.t, kn.seed, 0), tag: TAG.rideNone }));
        kn.S.x = side.x; kn.S.z = side.z; kn.S.yaw = side.yaw;
        kn.S.holdTo(600, atLine);
      }
      // the horses and riders whose scripts end early stand where they are
      for (const kn of KN) {
        if (kn.HS.T < 600) kn.HS.holdTo(600, standH(kn));
        if (kn.S.T < 600) { const tg = kn.S.steps.length ? kn.S.steps[kn.S.steps.length - 1].ev(0, { t: 0, ct: 0, n: 0 }).tag : TAG.rideNone; kn.S.holdTo(600, (s, I) => ({ pose: kRide(I.t, kn.seed, 0), tag: tg })); }
      }
      // the fallen Bulls: in the courtyard again under the mist, each by his horse
      for (const fb of BULL.filter((kn) => kn.fallen)) {
        const sp = fb.spot, side = besideHorse(sp);
        sendHome(fb, sp, side, (s, I) => ({ pose: addLook(K.idle(I.t, fb.seed, fb.f.base), side.x, side.z, side.yaw, 0, -14, 0.4), tag: TAG.footUp }));
      }

      // =====================================================================================================
      // REGISTER
      // =====================================================================================================
      const add = (a) => { all.push(a); return a; };
      for (const a of figs) add(a);
      for (const kn of KN) {
        const key = kn.side === 'lion' ? 'lionKnight' : kn.side === 'bull' ? 'bullKnight' : 'bullFriends';
        kn.rider = add({ f: kn.f, S: kn.S, kind: 'knight', key, seed: kn.seed, rig: kn.rig, knight: kn, vis: kn.riderVis || kn.vis, side: kn.side });
        kn.horseA = add({ f: kn.h, S: kn.HS, kind: 'horse', key: 'horse', seed: kn.h.seed, rig: kn.rig, horse: kn, vis: kn.vis });
        kn.h.__a = kn.horseA;
      }
      cmd.knight = { h: null, f: cmd.f, side: 'lion' };
      for (const a of all) {
        if (Math.abs(a.S.T - CYCLE) > 0.01) console.warn('people: ' + a.S.name + ' fills ' + a.S.T.toFixed(2) + ' s, not ' + CYCLE);
        for (const st of a.S.steps) if (st.dur < -0.001) console.warn('people: ' + a.S.name + ' has a step of ' + st.dur.toFixed(2) + ' s at ' + st.t0.toFixed(1));
        a.tapAt = -1e9;
        a.shadow = ctx.blob(a.kind === 'horse' ? a.f.shadowR * 0.95 : a.f.shadowR || 0.3);
        a.head = new THREE.Vector3();
        a.I = { t: 0, ct: 0, n: 0 };
        a.scale = 1;
        a.homeRoot = RIG[a.rig].root;
      }
      this.rigList = Object.keys(RIG).map((n) => ({ n, rig: RIG[n], members: all.filter((a) => a.rig === n), on: true }));

      // ---------- glows: the hooded lantern and the torch (one Points draw, emissive only) ----------
      {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 3), 3));
        g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(3), 1));
        const mat = new THREE.ShaderMaterial({
          uniforms: { uScale: { value: 500 } },
          vertexShader: 'attribute float aGlow; uniform float uScale; varying float vGlow; void main() { vGlow = aGlow; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uScale / -mv.z; }',
          fragmentShader: 'varying float vGlow; void main() { float d = length(gl_PointCoord - 0.5); float a = 1.0 - smoothstep(0.0, 0.5, d); float core = 1.0 - smoothstep(0.0, 0.1, d); gl_FragColor = vec4(mix(vec3(1.0, 0.66, 0.3), vec3(1.0, 0.93, 0.78), core) * a * a * vGlow, 1.0); }',
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        });
        const pts = new THREE.Points(g, mat);
        pts.frustumCulled = false; pts.renderOrder = 2;
        ctx.scene.add(pts);
        this.glow = { g, mat, pts, v: new THREE.Vector3() };
      }

      // ---------- labels and taps ----------
      const headOf = (a) => () => {
        if (a.scale < 0.3 || !RIG[a.rig].mesh.visible) return null;
        a.f.head.getWorldPosition(a.head);
        a.head.y += a.kind === 'horse' ? 0.2 : 0.18;
        return a.head;
      };
      for (const a of all) {
        ctx.tag(a.key, headOf(a), { onTap: (now) => {
          a.tapAt = now;
          if (a.kind === 'trumpeter') { const p = a.f.root.position; ctx.sound.play('trumpet', p.x, p.y + 1.6, p.z, { call: 'tap' }); }
        } });
      }
      this.lady = lady; this.damsel = damsel; this.trump = trump; this.eng = eng; this.gun = gun; this.crew = crew; this.raid = raid; this.guard = guard;
      this.carp = carp; this.bcarp = bcarp; this.arch = arch; this.t3e = t3e; this.LION = LION; this.BULL = BULL; this.FRI = FRI;
      this.tmpV = new THREE.Vector3();
      this.mloc = { x: 0, y: 0, z: 0, yaw: 0 };
      this.mountLocal = mountLocal;
      this.bucketGround = { x: 0, y: 0, z: 0, yaw: 0 };
      this.ready = true;

      // ================= checks (window.__people) =================
      const self = this;
      window.__people = {
        self,
        state(name, t) { const a = all.find((q) => q.S.name === name); return a && a.S.sample(t, { t, ct: t, n: 0 }); },
        tris() { return self.rigList.filter((r) => r.rig.mesh.visible).reduce((n, r) => n + r.rig.tris, 0); },
        rigs() { return self.rigList.map((r) => [r.n, Math.round(r.rig.tris), r.rig.mesh.visible]); },
        // the triangles showing at cycle time t (by the rules update uses)
        trisAt(t) { let n = 0; for (const r of self.rigList) if (r.members.some((a) => visAt(a.vis, t) > 0.001)) n += r.rig.tris; return n; },
        // every pair of figures that come closer than they should over the cycle (on the ground, or on the same roof)
        check(step, from, to) {
          step = step || 0.1; from = from || 0; to = to || CYCLE;
          const worst = {};
          for (let t = from; t < to; t += step) {
            const pts = [];
            for (const a of all) {
              if (visAt(a.vis, t) < 0.3) continue;
              const st = a.S.sample(t, { t, ct: t, n: 0 }), tg = st.tag || {};
              if (tg.m === 'ride' || tg.m === 'mount' || tg.sh === 0) continue;
              let x = st.x, z = st.z, y = st.y !== undefined && st.y !== null ? st.y : 0;
              if (tg.m === 'fallRide') {
                const fl = tg.fall, s2 = t - fl.t0, k = smooth(s2 / 0.8);
                x = fl.x + fl.sx * k - Math.sin(fl.yawEnd) * 0.9; z = fl.z + fl.sz * k - Math.cos(fl.yawEnd) * 0.9;
                pts.push({ a, x, z, y: 0, r: 0.75 });
                continue;
              }
              if ((st.pitch || 0) < -0.8) { pts.push({ a, x: x - Math.sin(st.yaw) * 0.85, z: z - Math.cos(st.yaw) * 0.85, y, r: 0.7 }); continue; }
              if (a.kind === 'horse') pts.push({ a, x: x + Math.sin(st.yaw) * 0.55, z: z + Math.cos(st.yaw) * 0.55, y: 0, r: 0.6 }, { a, x: x - Math.sin(st.yaw) * 0.45, z: z - Math.cos(st.yaw) * 0.45, y: 0, r: 0.6 });
              else pts.push({ a, x, z, y, r: 0.3 });
            }
            for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
              const p = pts[i], q = pts[j];
              if (p.a === q.a || Math.abs(p.y - q.y) > 1.5 || (p.a.knight && p.a.knight === q.a.horse) || (q.a.knight && q.a.knight === p.a.horse)) continue;
              const d = hyp(p.x - q.x, p.z - q.z), lim = p.r + q.r;
              if (d < lim) {
                const key = p.a.S.name + ' / ' + q.a.S.name, w = worst[key];
                if (!w || d - lim < w.over) worst[key] = { over: +(d - lim).toFixed(2), t: +t.toFixed(1), from: w ? w.from : +t.toFixed(1) };
              }
            }
          }
          return Object.keys(worst).map((k) => k + ': ' + JSON.stringify(worst[k]));
        },
      };
    },

    update(t, dt, ctx) {
      if (!this.ready) return;
      const ct = ctx.cycle.t, n = ctx.cycle.n, K = ctx.figureKit, M = window.Motion, P = K.P, CH = window.CHARACTERS;
      const KA = CH.bullKnight.anim, KP = CH.bullKnight.poses, HA = CH.horse.anim;
      const EN = CH.engineer, GU = CH.gunner, LA = CH.lady, DA = CH.damsel, TR = CH.trumpeter, CP = CH.carpenter, LG = CH.lionGuard;
      const RIDE_ROOT = CH.bullKnight.ride.rootY, T = ctx.SIEGE.times;
      const ml = this.mloc, v = this.tmpV;
      // which rigs show at all now (a rig with nobody showing costs nothing)
      for (const r of this.rigList) {
        let on = false;
        for (const a of r.members) { a.scale = visAt(a.vis, ct); if (a.scale > 0.001) on = true; }
        r.on = on;
        r.rig.mesh.visible = on;
        if (!on) for (const a of r.members) a.shadow.hide();
      }
      // the knights' horses first (the riders sit on them)
      for (let pass = 0; pass < 2; pass++) for (const r of this.rigList) {
        if (!r.on) continue;
        for (const a of r.members) {
          const isHorse = a.kind === 'horse';
          if ((pass === 0) !== isHorse) continue;
          const f = a.f, I = a.I; I.t = t; I.ct = ct; I.n = n;
          if (a.scale <= 0.001) { f.root.scale.setScalar(1e-4); a.shadow.hide(); continue; }
          const st = a.S.sample(ct, I), tg = st.tag || {};
          a.st = st;
          const ts = t - a.tapAt;
          let scale = a.scale, mode = tg.m;
          if (isHorse) {
            if (ts < 3.2) st.pose = (st.v || 0) < 0.3 ? HA.tap(clamp(ts / 3.0, 0, 1), a.seed, st.pose) : HA.toss(clamp(ts / 1.6, 0, 1), a.seed, st.pose);
            f.set(st);
            a.v = st.v || 0;
          } else if (a.kind === 'knight') {
            const kn = a.knight;
            mode = tg.m || 'foot';
            if (tg.lance) f.gear({ lance: tg.lance, sword: tg.sword });
            let pose = st.pose;
            if (ts < 3.2 && mode !== 'fallRide' && mode !== 'mount') {
              if (a.side === 'friend') { const k = win(ts, 0, 3.2, 0.7); pose = Object.assign({}, pose); pose.af1 += (2.3 - pose.af1) * k; pose.e1 += (0.35 - pose.e1) * k; pose.ao1 += (0.3 - pose.ao1) * k; pose.hx -= 0.15 * k; }
              else pose = KA.salute(clamp(ts / 3.0, 0, 1), pose);
            }
            if (mode === 'ride') {
              const h = kn.h;
              if (f.root.parent !== h.seat) h.seat.add(f.root);
              f.root.position.set(0, RIDE_ROOT - 1.35, 0);
              f.root.rotation.set(0, 0, 0);
              f.root.scale.setScalar(1);
              const hv = h.__a ? h.__a.v : 0, g = smooth((hv - 3) / 9);
              pose = Object.assign({}, pose);
              pose.lean += 0.14 * g; pose.hx -= 0.1 * g;
              f.pose(f.follow(pose));
              scale = 1;                     // the horse carries the fade
            } else if (mode === 'mount') {
              const h = tg.horse;
              if (f.root.parent !== h.root) h.root.add(f.root);
              this.mountLocal(tg.u, ml);
              f.root.position.set(ml.x, ml.y, ml.z);
              f.root.rotation.set(0, ml.yaw, 0);
              f.root.scale.setScalar(1);
              f.pose(f.follow(pose));
              scale = 1;
            } else if (mode === 'fallRide') {
              const fl = tg.fall, s = ct - fl.t0;
              if (f.root.parent !== a.homeRoot) a.homeRoot.add(f.root);
              const fa = KA.fall(Math.min(Math.max(s, 0), 9), KP.ride), sd = smooth(s / 0.8);
              const x = fl.x + fl.sx * sd, z = fl.z + fl.sz * sd;
              const gy = ctx.surfaceY(x, z), drop = s < 0.5 ? 1 - (s / 0.5) * (s / 0.5) : 0;
              f.root.position.set(x, gy + RIDE_ROOT * drop + fa.lift * (1 - drop), z);
              f.root.rotation.set(fa.pitch, fl.yaw + (fl.yawEnd - fl.yaw) * smooth(s / 0.6), 0);
              f.root.scale.setScalar(1);
              f.pose(f.follow(fa.pose));
            } else {
              if (f.root.parent !== a.homeRoot) a.homeRoot.add(f.root);
              st.pose = pose;
              f.set(st);
            }
            const down = mode === 'fallRide' ? smooth((ct - tg.fall.t0 - 0.6) / 0.6) : 0;
            f.eyes.scale.y = Math.max(0.08, M.blink(t, a.seed) * (1 - down) + 0.08 * down);
          } else {
            let eye = null;
            if (ts < 5) {
              let q = null, keys = ARMS;
              if (a.kind === 'engineer') q = EN.moment(f, ts);
              else if (a.kind === 'gunner') q = GU.moment(f, ts);
              else if (a.kind === 'lady') { q = LA.anim.wave(clamp(ts / 3.5, 0, 1), a.seed, st.pose); keys = BODY; }
              else if (a.kind === 'trumpeter') { q = TR.anim.sound(clamp(ts / 4, 0, 1), a.seed, st.pose); keys = BODY; }
              else if (a.kind === 'damsel') { q = DA.anim.wipe(clamp(ts / 5, 0, 1), a.seed); keys = BODY; }
              else if (a.kind === 'carpenter') q = CP.moment(f, ts);
              else if (a.kind === 'raider') { if (ts < 3.5) { q = f.anim.shh(ts / 3.5); keys = ALLK; } }
              else if (a.kind === 'guard' || a.kind === 'crew') { if (ts < 4.5) { q = LG.moment(f, ts, st.pose); keys = BODY; eye = q.eye; } }
              else if (a.kind === 'archer') { const k = win(ts, 0, 3.2, 0.7); q = K.mix(st.pose, P(Object.assign({}, f.base, CH.siegeSoldier.poses.archer.cheer)), k); }
              if (q) { const p = Object.assign({}, st.pose); for (const k of keys) if (q[k] !== undefined) p[k] = q[k]; st.pose = p; }
            }
            this.props(a, ct, st);
            f.set(st);
            if (a.kind === 'guard' && ct > this.guard.campOff) f.bucket.scale.setScalar(Math.max(1e-4, 1 - smooth((ct - this.guard.campOff) / 0.6)));
            if (eye === null && st.pose.eye !== undefined) eye = st.pose.eye;
            const down = a.kind === 'archer' && st.tag && st.tag.down !== undefined ? smooth((st.tag.down) / 0.6) : 0;
            f.eyes.scale.y = eye !== null ? Math.max(0.08, eye) : Math.max(0.08, M.blink(t, a.seed) * (1 - down) + 0.08 * down);
          }
          if (scale < 1) f.root.scale.setScalar(Math.max(1e-4, scale * f.root.scale.x));
          // the soft shadow: under each horse and each figure on its feet; longer under anyone lying down
          if (scale < 0.02 || mode === 'ride' || mode === 'mount' || tg.sh === 0) a.shadow.hide();
          else {
            f.root.getWorldPosition(v);
            if (mode === 'fallRide' || (st.pitch || 0) < -0.6) {
              const yaw = f.root.rotation.y, k = mode === 'fallRide' ? smooth((ct - tg.fall.t0) / 0.9) : smooth((-(st.pitch || 0) - 0.6) / 0.9);
              const x = v.x - Math.sin(yaw) * 0.85 * k, z = v.z - Math.cos(yaw) * 0.85 * k;
              a.shadow.set(x, st.y !== undefined && st.y !== null && mode !== 'fallRide' ? st.y : ctx.surfaceY(x, z), z, (1 + 0.9 * k) * scale);
            } else {
              const gy = st.y !== undefined && st.y !== null ? st.y : ctx.surfaceY(v.x, v.z);
              a.shadow.set(v.x, gy, v.z, scale);
            }
          }
        }
      }
      // the glows: the raider's hooded lantern all night (brighter as it's held to the bundle), the helper's torch
      {
        const G = this.glow, pos = G.g.attributes.position, gl = G.g.attributes.aGlow, night = smooth((0.8 - ctx.light.day) / 0.45);
        const r0 = this.raid[0], tch = this.crew[2];
        let k0 = 0, k1 = 0;
        if (this.RIG.N.mesh.visible && r0.scale > 0.01) { r0.f.glowWorld(v); pos.setXYZ(0, v.x, v.y, v.z); k0 = r0.scale * (0.55 + 0.45 * night) * (0.85 + 0.6 * win(ct, T.raid.lit - 1.0, T.raid.lit + 1.2, 0.4)) * (0.92 + 0.08 * Math.sin(t * 9)); }
        if (this.RIG.XR.mesh.visible && tch.night && ct > tch.night[0] && ct < tch.night[1]) { tch.torch.localToWorld(v.copy(tch.flame)); pos.setXYZ(1, v.x, v.y, v.z); k1 = tch.scale * (0.6 + 0.4 * night) * (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3)); }
        gl.setX(0, k0 * 0.75); gl.setX(1, k1 * 1.6); gl.setX(2, 0);
        pos.needsUpdate = true; gl.needsUpdate = true;
        G.pts.visible = k0 > 0.001 || k1 > 0.001;
        const H = ctx.renderer.domElement.height, fov = ctx.camera.fov * Math.PI / 180;
        G.mat.uniforms.uScale.value = H / (2 * Math.tan(fov / 2));
      }
      // (integration, for the triangle budget and the Pi) each rig is drawn only when some of its people are in view:
      // its bounding sphere is set every frame round where they are now, with room for lances and pennons, and the
      // renderer skips it when that sphere is outside the view. Nothing pops: a skipped rig is off the screen.
      for (const r of this.rigList) {
        const mesh = r.rig.mesh;
        if (!r.on) continue;
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, any = false;
        for (const a of r.members) {
          if (a.scale <= 0.001) continue;
          a.f.root.getWorldPosition(v); any = true;
          if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y; if (v.z < z0) z0 = v.z; if (v.z > z1) z1 = v.z;
        }
        if (!any) { mesh.frustumCulled = false; continue; }
        const bs = mesh.geometry.boundingSphere;
        bs.center.set((x0 + x1) / 2, (y0 + y1) / 2 + 1.5, (z0 + z1) / 2);
        bs.radius = 0.5 * Math.hypot(x1 - x0, y1 - y0, z1 - z0) + 5.0;
        mesh.frustumCulled = true;
      }
    },

    // props that follow the timeline: the guard's bucket, hide and camp; the ram men's buckets, hide and torch; the
    // raiders' bundle; the carpenters' baskets of earth and the Bull carpenter's plank
    props(a, ct, st) {
      const f = a.f;
      if (a.kind === 'guard') {
        const g = this.guard;
        f.campNode.scale.setScalar(Math.max(1e-4, smooth((ct - g.campAt) / 0.6) * (1 - smooth((ct - g.campOff) / 0.6))));
        if (ct >= g.bucketFrom && ct < g.swapAt) { f.prop = 'bucket'; f.bucketAt = null; }
        else if (ct >= g.swapAt && ct < g.hideDrop) { f.prop = 'hide'; f.bucketAt = g.bucketDown; }
        else { f.prop = 'none'; f.bucketAt = ct >= g.swapAt ? g.bucketDown : null; }
        f.hideAt = null;
      } else if (a.kind === 'crew') {
        const nightOn = a.night && ct > a.night[0] - 1 && ct < a.night[1];
        f.prop = nightOn ? (a.i === 0 ? 'bucket' : a.i === 1 ? 'hide' : 'none') : 'none';
        if (a.torch) a.torch.scale.setScalar(nightOn ? 1 : 1e-4);
      } else if (a.kind === 'raider') {
        if (a.prop === 'bundle') f.prop('bundle', ct < a.bundleOff || ct > 590 ? 1 : 0);
      } else if (a.kind === 'carpenter') {
        if (a.plankAt) a.plank.scale.setScalar(Math.max(1e-4, a.plankAt(ct)));
        if (a.basket && a.earth) {
          let k = 0;
          for (const e of a.earth) { if (ct < e[0]) break; const u = smooth((ct - e[0]) / (e[1] - e[0])); k = e[2] === 'out' ? 1 - u : u; }
          f.prop('earth', k);
        }
      }
      void st;
    },
  });
  const ARMS = ['hx', 'hy', 'hz', 'af0', 'af1', 'ao0', 'ao1', 'at0', 'at1', 'e0', 'e1'];
  const BODY = ['lean', 'twist', 'roll'].concat(ARMS);
  const ALLK = ['y', 'lean', 'twist', 'roll', 'hx', 'hy', 'hz', 'lf0', 'lf1', 'lo0', 'lo1', 'k0', 'k1'].concat(ARMS.slice(3));
})();
