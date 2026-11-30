// armies.js: the massed tokens of the Siege of Minas Tirith and the Battle of the Pelennor Fields (DESIGN.md 6, 9,
// "Gentle handling", decisions 2, 3, 6, 8, 9; research.md 1, 4, 5). Every one is a token of an approved character
// (orcs.js, gondor.js, rohan.js on horse.js's Rohan horses, enemy.js, dwarves.js, heroes.js; the two knights of Dol
// Amroth are gondor.js's swanKnight, which has no token). Eleven rigs, one draw each, baked once with Blocky.finish; a
// rig is drawn only while someone on it is on stage and inside the camera's view. Everyone who will fall is on rig FO
// (so the companies' rigs go dark once the living have fled).
//   GW  Gondor on the walls (8): two Guards of the Citadel on the gate towers (ctx.city.towerSpots), soldiers and
//       archers on the first wall's walk (MT.wallWalk). The archers shoot every Gondor volley; everyone ducks or lifts
//       his shield as the orc volleys land and flinches at a stone on the wall near him; two drop back behind the
//       parapet at the orc volleys of 80 and 102 and are up again with the horns. Dismay at the gate, a look north at
//       the horns, cheers at wallsCheer, at the King's banner and at the victory.
//   OF  the host's front: six orc archers (MT.host.archers) shooting the orc volleys, six big shields walking beside
//       Grond up the causeway (ctx.grond) with their shields up, by the gate through the strokes, a cheer at the burst,
//       a step aside for the Witch-king; two orcs pushing the north siege tower (ctx.siege.towers). At the dawn they
//       shade their eyes and flee down the causeway, through the trench gap, away beyond the Rammas.
//   ON  the north company (8): cheering at the fires and the gate, a look north at the horns; they break and flee down
//       the causeway as the Riders come through the breach; one Uruk stands his ground and goes over as the right wing
//       sweeps past.
//   OS  the south company (8, and the two who push the south tower): through the Darkness inside the trenches; when the
//       trenches are out they form a line south of the dwarves' road (SF0-SF1) and fight the dwarves and Gondor's
//       soldiers (one falls); at the break they flee down the causeway.
//   HR  the Haradrim (7) on their field: they meet Théoden's main body (one falls as the serpent goes down), draw back
//       to the mûmakil, two go down to cheer the black ships and meet the Grey Company (one falls), they flee.
//   RR, RH  ten Riders of Rohan on Rohan's horses: three bodies (left 3, main 4, right 3) fade in beyond the Rammas at
//       the cock-crow (behind the camera), pour through the breach, sweep their paths singing (the main body on its own
//       line clear of the engines), press the Haradrim, wheel away from the fell beast, rally north of the herd, ride
//       round the mûmakil, falter at the ships, cheer the banner, and form up east of Éomer's hillock at sunset. Two
//       are unhorsed gently: the horse shies and rears a little, the Rider slides off and lies still, the horse stands by.
//       Three of the main body gather round the fallen king (heads bowed).
//   FO  everyone who falls (11 tokens).
//   DW  five dwarves and three soldiers of Gondor out of the broken gate along MT.paths.dwarves, after people.js's own
//       dwarves, to the south company's line; to the hillock at sunset.
//   GC  five Rangers of the Grey Company and two men of southern Gondor down the planks at the Harlond (ctx.ships), a
//       fight with the two Southrons there, up beside MT.paths.landing to the hillock.
//   SK  two knights of Dol Amroth, out of the gate after the foot (Imrahil's sortie), to stand on the flank of the south
//       line, watching; they ride back into the city in the afternoon (Imrahil bore Éowyn into the city, V 6).
// The fallen lie still on their backs, eyes closed, weapons beside them, nothing in them; nobody is struck once down;
// horses are never hurt; nobody is under hooves. Everything is put back under the final smoke (MT.times.smokeFull).
// Every figure has a FigureKit.Script that fills the 600 s exactly; the state at 600 is the state at 0.
// Published: ctx.armies = { looseAt(i) (where volley i's bows are at the loose: [[x, y, z], ...]), volleyFalls
// ({ volley index: [[x, z], ...] } where its fallen lie, for siege.js's arrows), fallen (every fall), check(step,
// from, to) }. Taps (only while standing still): an orc shakes his weapon, a Gondor man salutes, a Rider raises his
// spear (tap his horse), a Southron shakes his spear, a dwarf thumps his shield, a Ranger lifts his spear, a horse tosses.
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, CYC = 600;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const SM = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const win = (s, a, b, e) => SM((s - a) / e) * (1 - SM((s - (b - e)) / e));
  const wrapA = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
  const lerpA = (a, b, k) => a + wrapA(b - a) * k;
  const yawTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
  const hsh = (a, b) => { const h = Math.sin(a * 127.1 + (b || 0) * 311.7 + 0.37) * 43758.5453; return h - Math.floor(h); };
  const plen = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
  // round every inner corner of a polyline with a short curve
  function round(pts, cut) {
    if (pts.length < 3) return pts.map((q) => q.slice());
    const out = [pts[0].slice()];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1];
      const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const c1 = Math.min(cut, l1 * 0.45), c2 = Math.min(cut, l2 * 0.45);
      const p = [b[0] + (a[0] - b[0]) * c1 / l1, b[1] + (a[1] - b[1]) * c1 / l1], q = [b[0] + (c[0] - b[0]) * c2 / l2, b[1] + (c[1] - b[1]) * c2 / l2];
      for (let k = 0; k <= 4; k++) { const u = k / 4, v = 1 - u; out.push([v * v * p[0] + 2 * u * v * b[0] + u * u * q[0], v * v * p[1] + 2 * u * v * b[1] + u * u * q[1]]); }
    }
    out.push(pts[pts.length - 1].slice());
    return out;
  }
  // a parallel line `o` metres to the left of travel
  function offset(pts, o) {
    if (!o) return pts.map((q) => q.slice());
    return pts.map((q, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
      return [q[0] + dz / L * o, q[1] - dx / L * o];
    });
  }
  // the polyline from metre a to metre b
  function slice(pts, a, b) {
    const out = [];
    let s = 0;
    const at = (i, d) => { const p = pts[i - 1], q = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l]; };
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (!out.length && s + l >= a) out.push(at(i, a - s));
      if (out.length && s + l >= b) { out.push(at(i, b - s)); return out; }
      if (out.length && s + l > a) out.push(pts[i].slice());
      s += l;
    }
    if (!out.length) out.push(pts[pts.length - 1].slice());
    return out;
  }

  window.Scene.register({
    name: 'armies',
    init(ctx) {
      const K = ctx.figureKit, B = ctx.Blocky, kit = ctx.kit, CH = window.CHARACTERS || {};
      if (!CH.orc || !CH.gondor || !CH.rohan || !CH.horse || !CH.enemy || !CH.dwarf || !CH.hero) { console.warn('armies: characters missing'); return; }
      const MT = ctx.MT, T = MT.times, sY = ctx.surfaceY, M = window.Motion;
      const P = K.P, mix = K.mix;
      const recs = [];
      this.recs = recs;
      this.I = { t: 0, ct: 0, n: 0 };
      const warn = [];

      // ---------- the rigs ----------
      const RK = ['GW', 'OF', 'ON', 'OS', 'HR', 'FO', 'RR', 'RH', 'DW', 'GC', 'SK'];
      const RIG = {};
      for (const k of RK) RIG[k] = kit.makeRig();
      this.RIG = RIG;

      // ---------- poses by kind ----------
      const ORC = CH.orc, OGP = ORC.groupPoses, OAN = ORC.anim, ODUR = ORC.DUR;
      const GON = CH.gondor, ROH = CH.rohan, ENE = CH.enemy, DWF = CH.dwarf, HER = CH.hero, HOR = CH.horse;
      const RP = ROH.poses, KP = GON.POSES.knight;
      const pz = (g, extra) => P(Object.assign({}, g.f.base, extra || {}));
      const lifeP = (g, t, extra) => M.life(t, g.seed, pz(g, extra), true);
      const has = (g, k) => g.f.anim && typeof g.f.anim[k] === 'function';
      const standP = (g, t) => (g.kind === 'orc' && has(g, 'stand') ? g.f.anim.stand(t) : lifeP(g, t));
      function readyP(g, t) {
        if (g.kind === 'orc') return g.f.group === 'shield' || g.f.group === 'blade' ? g.f.anim.ready(t) : g.f.anim.stand(t);
        if (has(g, 'ready')) return g.f.anim.ready(t);
        return lifeP(g, t);
      }
      function cheerP(g, t) {
        if (g.kind === 'orc') return g.f.anim.jeer(t);
        if (has(g, 'cheer')) return g.f.anim.cheer(t);
        return lifeP(g, t);
      }
      // a strike: [pose fn(u), duration, the moment it lands (fraction)]
      function strikeOf(g) {
        if (g.kind === 'orc') {
          const G = g.f.group;
          if (G === 'pike') return [(u) => g.f.anim.thrust(u), ODUR.pike.thrust, 0.42];
          if (G === 'shield' || G === 'blade') return [(u) => g.f.anim.strike(u), ODUR[G].strike, 0.5];
          return null;
        }
        if (g.kind === 'gondor') { if (g.f.role === 'archer') return null; return [(u) => g.f.anim.strike(u), GON.DUR[g.f.role].strike, g.f.role === 'spear' ? 0.42 : 0.5]; }
        if (g.kind === 'harad') return [(u) => g.f.anim.strike(u), ENE.DUR.strike, 0.42];
        if (g.kind === 'dwarf') return [(u) => g.f.anim.strike(u), DWF.DUR.strike, 0.5];
        if (g.kind === 'ranger') return [(u) => g.f.anim.fight(u), HER.DUR.fight.ranger, 0.45];
        return null;
      }
      function blockOf(g) {
        if (g.kind === 'orc') { const G = g.f.group; if (OAN[G] && OAN[G].block) return [(u) => g.f.anim.block(u), ODUR[G].block]; return null; }
        if (g.kind === 'gondor') { if (g.f.role === 'archer') return null; return [(u) => g.f.anim.block(u), GON.DUR[g.f.role].block]; }
        if (g.kind === 'harad') return [(u) => g.f.anim.block(u), ENE.DUR.block];
        if (g.kind === 'dwarf') return [(u) => g.f.anim.block(u), DWF.DUR.block];
        return null;
      }
      // the toy-soldier topple, s seconds after it starts: { pose, pitch, lift }
      function fallSt(g, s) {
        const f = g.f;
        if (g.kind === 'gondor') return f.anim.fall(s);
        if (g.kind === 'ranger') return f.anim.fall(clamp(s / 1.5, 0, 1));
        let k, q, lie;
        if (g.kind === 'orc') { k = clamp(s / 1.25, 0, 1); q = ORC.fall(k, f); lie = OGP[f.group].lie; }
        else if (g.kind === 'harad') { k = clamp(s / 1.4, 0, 1); q = ENE.fall(k); lie = ENE.poses.haradrim.lie; }
        else { k = clamp(s / 1.4, 0, 1); q = DWF.fall(k); lie = DWF.poses.lie; }
        const L = Object.assign({}, lie || {}); delete L.pitch; delete L.lift;
        return { pose: mix(pz(g), pz(g, L), SM(k * 1.3)), pitch: q.pitch, lift: q.lift };
      }
      const staggerP = (g, k, st) => pz(g, { lean: -0.2 * k, af0: 0.5 + 0.4 * st, e0: 1.3, af1: 0.6 + 0.5 * st, e1: 0.5, ao1: 0.4 * st, lf0: -0.25 * st, k0: 0.4 * st, lf1: 0.1 * st, hx: -0.25 * k });
      // a crouch behind the parapet (or under a volley): knees bent, the head down
      const DUCK = { lf0: 0.85, k0: 1.45, lf1: 0.7, k1: 1.3, lean: 0.42, hx: 0.25 };
      // a head turned toward a point (body facing yaw), limited to what a neck can do
      const look = (p, x, z, yaw, tx, tz, w, lim) => { p.hy += K.lookYaw(x, z, yaw, tx, tz, lim || 1.1) * (w === undefined ? 1 : w); return p; };

      // ---------- the records ----------
      function rec(k, f, S, o) {
        f.root.rotation.order = 'YXZ';      // a fall tips over about the figure's own sideways axis, whatever its yaw
        const g = Object.assign({ k, f, S, hidden: false, lying: false, tapAt: -99, seed: f.seed, kind: 'orc', tag: null }, o || {});
        recs.push(g);
        return g;
      }
      const place = (S, x, z, yaw, y) => { S.x = x; S.z = z; S.yaw = yaw; S.y = y; };
      const hideTo = (S, t) => S.holdTo(t, () => ({ hide: true, pose: P() }));
      // moving: from where the Script stands through pts, arriving at t1; eased in over a0 s and out over a1 s (0: no
      // ease, to chain with the next leg); the stride phase carries on from the last leg. o.base: extra pose keys (an
      // object or fn(s, I)); o.fig: a gait object { gait, stride } (a horse's); o.fade(s, d, L) → 0..1.
      function go(S, g, pts, t1, o) {
        o = o || {};
        const dur = t1 - S.T;
        const R = new K.Route([[S.x, S.z, S.y]].concat(pts));
        if (dur < 0.05 || R.L < 0.02) { if (dur > 0) S.holdTo(t1); if (dur < -0.05) warn.push(S.name + ' late by ' + (-dur).toFixed(1) + ' at ' + S.T.toFixed(1)); return; }
        const a0 = o.a0 !== undefined ? Math.min(o.a0, dur * 0.45) : Math.min(0.8, dur * 0.3);
        const a1 = o.a1 !== undefined ? Math.min(o.a1, dur * 0.45) : Math.min(0.8, dur * 0.3);
        const v = R.L / Math.max(0.05, dur - a0 / 2 - a1 / 2);
        const dist = (s) => (s <= 0 ? 0 : s >= dur ? R.L : s < a0 ? 0.5 * v * s * s / a0 : s > dur - a1 ? R.L - 0.5 * v * (dur - s) * (dur - s) / a1 : v * (s - a0 / 2));
        const spd = (s) => (s < 0 || s > dur ? 0 : s < a0 ? v * s / a0 : s > dur - a1 ? v * (dur - s) / a1 : v);
        const fig = o.fig || g.f, stride = o.stride || fig.stride, gait = fig.gait;
        const n = Math.max(2, Math.ceil(dur * 15)), PH = new Float32Array(n + 1), AM = new Float32Array(n + 1);
        let acc = S._ph || 0, d0 = 0;
        for (let i = 0; i <= n; i++) {
          const s = i / n * dur, d = dist(s), a = Math.sqrt(clamp(spd(s) / Math.max(v, 1e-3), 0, 1));
          acc += (d - d0) / (stride * Math.max(0.35, a)) * TAU; d0 = d; PH[i] = acc; AM[i] = a;
        }
        const base = o.base, endYaw = o.endYaw;
        S._push(dur, (s, I) => {
          const d = dist(s), q = R.at(d), x = clamp(s / dur, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), kk = x - i;
          const ph = lerp(PH[i], PH[i + 1], kk), amt = lerp(AM[i], AM[i + 1], kk);
          let yaw = R.yawAt(d);
          if (endYaw !== undefined) yaw = lerpA(yaw, endYaw, SM(1 - (R.L - d) / 0.8));
          const b = typeof base === 'function' ? base(s, I) : base;
          return { x: q[0], z: q[1], y: q[2], yaw, pose: gait(ph, amt, b), lift: 0, pitch: 0, hide: false, tag: { ph, amt, v: spd(s), fade: o.fade ? o.fade(s, d, R.L) : undefined, mv: 1 } };
        });
        S._ph = PH[n] % (TAU * 64);
      }
      // a turn on the spot, with a step or two
      function turnTo(S, g, yaw1, dur, poseFn) {
        const y0 = S.yaw, y1 = y0 + wrapA(yaw1 - y0);
        S.hold(dur, (s, I) => {
          const k = SM(s / dur), st = Math.sin(PI * clamp(s / dur, 0, 1));
          const q = poseFn ? poseFn(s, I) : standP(g, I.t);
          return { yaw: lerp(y0, y1, k), pose: mix(q, g.f.gait(s * 5.5, 0.35 * st, null), 0.6 * st) };
        });
        S.yaw = y1;
      }
      // the fall: a short stagger back, a turn by yb, then over stiffly onto the back; returns where he lies
      const fallen = [];
      const volleyFalls = {};
      function fallStep(S, g, yb, stag, o) {
        const x = S.x, z = S.z, yaw = S.yaw, y = S.y;
        const b = -(stag === undefined ? 0.4 : stag), fy = yaw + yb, bx = Math.sin(fy) * b, bz = Math.cos(fy) * b;
        const t0 = S.T;
        S.hold(0.7, (s) => { const k = SM(s / 0.7), st = Math.sin(k * PI); return { x: x + bx * k, z: z + bz * k, y, yaw: yaw + yb * k, pose: staggerP(g, k, st) }; });
        const fx = x + bx, fz = z + bz;
        S.hold(1.6, (s) => { const q = fallSt(g, s); return { x: fx, z: fz, y, yaw: fy, pitch: q.pitch, lift: q.lift, pose: q.pose }; });
        const L = { fx, fz, fy, y, t: t0, g, H: g.f.H || 1.7 };
        L.mid = [fx - Math.sin(fy) * L.H * 0.5, fz - Math.cos(fy) * L.H * 0.5];
        fallen.push(L);
        if (o && o.volley !== undefined && o.volley >= 0) {
          const vf = volleyFalls[o.volley] = volleyFalls[o.volley] || [];
          for (const k of [0.2, 0.5, 0.85]) vf.push([+(fx - Math.sin(fy) * L.H * k).toFixed(2), +(fz - Math.cos(fy) * L.H * k).toFixed(2)]);
        }
        return L;
      }
      const lieTo = (S, g, L, t1) => S.holdTo(t1, () => { const q = fallSt(g, 9); return { x: L.fx, z: L.fz, y: L.y, yaw: L.fy, pitch: q.pitch, lift: q.lift, pose: q.pose }; });
      // up again, stiffly (the fall backwards)
      function riseStep(S, g, L, dur) {
        S.hold(dur, (s) => { const k = SM(s / dur), q = fallSt(g, 1.5 * (1 - k)); return { x: L.fx, z: L.fz, y: L.y, yaw: L.fy, pitch: q.pitch, lift: q.lift, pose: mix(q.pose, pz(g, { hx: 0.15 }), SM((k - 0.5) / 0.5)) }; });
        place(S, L.fx, L.fz, L.fy, L.y);
      }
      const volleyIndex = (v) => T.volleys.indexOf(v);
      const OV = T.volleys.filter((v) => v.side === 'orc'), GV = T.volleys.filter((v) => v.side === 'gondor');
      const land = (v) => v.t + v.flight;
      const HOME = T.smokeFull[0] + 1.5, RESET = T.reset;       // gone by 591.5; back in place by 594
      // a duel: alternating blows, each landing as the other's guard takes it; `first` strikes first
      function fightFn(g, o, t0, first) {
        const sa = strikeOf(g), bo = blockOf(g), so = strikeOf(o);
        const Pd = 3.6, off = first ? 0 : Pd / 2;
        return (s, I) => {
          const u = (((I.ct - t0 + off) % Pd) + Pd) % Pd;
          let p = readyP(g, I.t);
          if (sa && u < sa[1]) p = sa[0](u / sa[1]);
          else if (bo && so) { const bs = Pd / 2 + so[1] * so[2] - 0.42 * bo[1]; if (u >= bs && u < bs + bo[1]) p = bo[0]((u - bs) / bo[1]); }
          return { pose: p };
        };
      }

      // ---------- what the other plug-ins publish (each with a fallback from MT) ----------
      const GT = T.grond, gEase = M.ease(MT.lengths.grond, GT.arrive - GT.leave), GOUT = { x: 0, z: 0, d: 0, speed: 0 };
      function grondHead(ct) {
        const G = ctx.grond;
        if (G && typeof G.at === 'function') { const q = G.at(ct, GOUT); GOUT.v = q.phase === 'road' ? Math.abs(q.speed || 0) : 0; return GOUT; }
        let d, v = 0;
        if (ct < GT.leave) d = 0; else if (ct < GT.arrive) { const e = gEase(ct - GT.leave); d = e[0]; v = e[1]; } else d = MT.lengths.grond;
        ctx.routeAt(MT.grond.path, d, GOUT);
        GOUT.d = d; GOUT.v = v;
        return GOUT;
      }
      const TWO = {};
      const towerAt = (i, ct) => {
        const SG = ctx.siege;
        if (SG && SG.towers && SG.towers[i]) { const q = SG.towers[i].at(ct, TWO); return [q.x, q.z]; }
        const Tw = MT.siegeTowers[i], c = T.siegeTowers.creep, k = SM((ct - c[0]) / (c[1] - c[0]));
        return [lerp(Tw.from[0], Tw.to[0], k), lerp(Tw.from[1], Tw.to[1], k)];
      };
      const TOWER_HALF = 3.2;

      // ---------- makers ----------
      const mkOrc = (k, kind, v, o) => ORC.make(ctx, B, kit, RIG[k], Object.assign({ kind, v, token: true }, o || {}));
      const mkGon = (k, kind, role, v) => GON.make(ctx, B, kit, RIG[k], { kind, role, token: kind !== 'swanKnight', v });
      const ORC_TAG = { snaga: 'orcSnaga', soldier: 'orcSoldier', uruk: 'uruk', archer: 'orcArcher', pike: 'orcPike' };
      const NORTH_LOOK = [150, 40];
      // the Grey Company's lanes up from the quay beside Aragorn's way (MT.paths.landing), lat metres to its left
      const laneAt = (lat, d) => { const q = slice(offset(MT.paths.landing, lat), 0, d); return q[q.length - 1]; };

      // =================================================================================================================
      // GW: Gondor on the walls
      // =================================================================================================================
      const towerSpots = ctx.city && ctx.city.towerSpots;
      const WALL = [
        ['T', 'guard', 'spear', 1], [16, 'soldier', 'archer'], [21, 'soldier', 'spear'], [27, 'soldier', 'archer'],
        ['T', 'guard', 'spear', 4], [-16, 'soldier', 'archer'], [-21, 'soldier', 'sword'], [-27, 'soldier', 'archer'],
      ];
      const WALL_FALL = { 16: 80, '-21': 102 };      // the man who drops back behind the parapet at that orc volley
      const GW = [];
      const GATE = [0, 2];
      const shootWin = GV.map((v) => [v.t - 0.62 * 2.6, v]);
      const orcLand = OV.map(land);
      const stoneHits = T.engines.filter((e) => e.kind === 'stone' && e.at[1] > 3);
      const CHEERS = [[T.wallsCheer, T.wallsCheer + 8.5], [T.ships.cheers[0], T.ships.cheers[1] + 2.5]].concat(T.victoryCheers.map((c) => [c, c + 5]));
      WALL.forEach(([deg, kind, role, ts], i) => {
        const f = mkGon('GW', kind, role, (i * 3 + 1) % 4);
        let w;
        if (deg === 'T') {
          const s = towerSpots && towerSpots[ts] ? towerSpots[ts] : { x: ts > 3 ? 5.1 : -5.1, y: 14.6, z: 2.1 };
          w = { x: s.x, y: s.y, z: s.z, face: 0 };
          deg = ts > 3 ? 7 : -7;
        } else w = MT.wallWalk(deg, {});
        const x = w.x, z = w.z, face = w.face, y = w.y;
        const S = new K.Script(x, z, face, 'wall' + deg);
        S.y = y;
        const g = rec('GW', f, S, { kind: 'gondor', tag: role === 'archer' ? 'gondorArcher' : kind === 'guard' ? 'guard' : 'gondorSoldier', deg });
        const aimOf = (v) => (v.aim === 'grond' ? [0, 60] : v.aim === 'northWall' ? [34, 6] : deg > 0 ? [66, 30] : [-60, 30]);
        const wallPose = (ct, t) => {
          let p = lifeP(g, t);
          let yaw = face;
          const wg = win(ct, T.gateBreaks - 0.3, T.gateBreaks + 12, 1.2), wn = win(ct, T.horns[0], T.hornsSpan[1] + 4, 1.5);
          if (wg > 0) { look(p, x, z, face, GATE[0], GATE[1] + (Math.abs(x) < 9 ? 12 : 0), wg); p.hx += 0.12 * wg; }
          if (wn > 0) { look(p, x, z, face, NORTH_LOOK[0], NORTH_LOOK[1], wn); p.hx -= 0.08 * wn; }
          if (role === 'archer') {
            for (const [a, v] of shootWin) {
              if (ct < a - 1.2 || ct > a + 3.6) continue;
              const u = (ct - a) / 2.6, A = aimOf(v), w2 = win(ct, a - 1.0, a + 3.4, 0.9);
              yaw = lerpA(face, yawTo(x, z, A[0], A[1]), clamp(w2, 0, 1) * 0.9);
              if (u > 0 && u < 1) p = v.aim === 'grond' ? f.anim.shoot(u) : f.anim.shootHigh(u);
            }
          }
          for (const L of orcLand) {
            if (ct < L - 1.4 || ct > L + 1.8) continue;
            if (role === 'archer') p = mix(p, pz(g, DUCK), win(ct, L - 1.2, L + 1.6, 0.5));
            else p = f.anim.block(clamp((ct - (L - 0.46)) / 1.1, 0, 1));
          }
          for (const E of stoneHits) {
            if (ct < E.impact - 0.3 || ct > E.impact + 1.6) continue;
            const d = Math.hypot(E.at[0] - x, E.at[2] - z);
            if (d < 14) p = mix(p, pz(g, DUCK), 0.6 * win(ct, E.impact - 0.15, E.impact + 1.5, 0.4) * (1 - d / 14));
          }
          for (const [a, b] of CHEERS) { const wc = win(ct, a, b, 0.8); if (wc > 0) p = mix(p, cheerP(g, t), wc); }
          return { pose: p, yaw, y };
        };
        const fb = WALL_FALL[deg];
        if (fb !== undefined) {
          const v = OV.find((q) => Math.abs(q.t - fb) < 0.01), L0 = land(v);
          S.holdTo(L0 - 0.1, (s, I) => wallPose(I.ct, I.t));
          // he turns along the walk as he goes over (the walk is too narrow to lie across)
          const L = fallStep(S, g, deg > 0 ? PI / 2 : -PI / 2, 0);
          lieTo(S, g, L, 250.5 + (deg > 0 ? 0 : 1.4));
          riseStep(S, g, L, 2.4);
          turnTo(S, g, face, 1.2, (s, I) => lifeP(g, I.t));
          place(S, L.fx, L.fz, face, y);
          S.holdTo(CYC, (s, I) => Object.assign(wallPose(I.ct, I.t), { x: L.fx, z: L.fz }));
        } else S.holdTo(CYC, (s, I) => wallPose(I.ct, I.t));
        GW.push(g);
      });

      // =================================================================================================================
      // The flight down the causeway: lanes through the trench gap, then east along the road, past the Rammas, gone
      // =================================================================================================================
      const LANES = [-2.5, -1.25, 0, 1.25, 2.5, 3.75, 5, 6.25];
      const laneRoute = (L) => [[L, 50], [L + 0.15, 64], [L + 0.5, 82], [L + 1.8, 120], [L + 5.2, 180], [L + 5.6, 192]];
      function flee(S, g, via, t0, speed, lane, from) {
        const R = laneRoute(lane).slice(from || 0), pre = (via || []).concat([R[0]]);
        const sp = speed || 2.7;
        const t1 = t0 + plen([[S.x, S.z]].concat(pre)) / sp + 0.6, t2 = t1 + plen(R) / sp;
        go(S, g, pre, t1, { base: { run: 1, flee: 1 }, a1: 0 });
        go(S, g, R.slice(1), t2, { base: { run: 1, flee: 1 }, a0: 0, a1: 0.4, fade: (s, d, L) => 1 - SM((d - (L - 4)) / 4) });
        return t2;
      }

      // =================================================================================================================
      // OF: the host's front
      // =================================================================================================================
      const ARCH_X = [-26, -19, -12, 10, 15, 20], ARCH_Z = MT.host.archers.z;
      const ARCH_FALL = { '-26': 97 };
      const gondorField = GV.filter((v) => v.aim === 'field');
      const fireHits = T.engines.filter((e) => e.kind === 'fire').map((e) => e.impact);
      const jeerW = (g, ct) => {
        let w = win(ct, T.gateBreaks + 0.4, T.gateBreaks + 9 + 2 * hsh(g.seed, 3), 1.0);
        for (const tI of fireHits) if (hsh(g.seed, tI) < 0.45) w = Math.max(w, win(ct, tI + 0.3 + hsh(g.seed, tI + 1), tI + 3.4, 0.6));
        return w;
      };
      // shading the eyes from the light as the Darkness breaks (most orcs shun the sun, research 5)
      const SHUN = [T.pour[0] + 6, T.pour[0] + 14];
      const shunP = (g, p, ct) => { const w = win(ct, SHUN[0], SHUN[1] + 6, 1.5); if (w <= 0) return p; return mix(p, pz(g, { af0: 1.9, e0: 2.0, ao0: 0.25, at0: 0.4, hx: 0.3, lean: 0.1 }), 0.8 * w); };
      ARCH_X.forEach((x, i) => {
        const fb = ARCH_FALL[x];
        const f = mkOrc(fb !== undefined ? 'FO' : 'OF', 'archer', i % 4);
        const z = ARCH_Z, face = PI;
        const S = new K.Script(x, z, face, 'archer' + x);
        const g = rec(fb !== undefined ? 'FO' : 'OF', f, S, { kind: 'orc', tag: 'orcArcher', bow: true });
        const pose = (ct, t) => {
          let p = standP(g, t);
          for (const v of OV) { const a = v.t - 0.6 * 2.6, u = (ct - a) / 2.6; if (u > 0 && u < 1) p = f.anim.shoot(u); }
          for (const v of gondorField) { const L = land(v); if (ct > L - 1 && ct < L + 1.6) p = mix(p, pz(g, { lean: 0.35, hx: 0.3, k0: 0.5, k1: 0.5, lf0: 0.25, lf1: 0.25 }), 0.7 * win(ct, L - 0.8, L + 1.5, 0.4)); }
          const jw = jeerW(g, ct); if (jw > 0) p = mix(p, f.anim.jeer(t), jw);
          const gh = grondHead(ct); if (ct > GT.leave && ct < GT.arrive + 4) look(p, x, z, face, gh.x, gh.z + 12, win(ct, GT.leave + 20, GT.arrive + 4, 3) * 0.8);
          const wn = win(ct, T.horns[0] + 0.5, 262, 1.5); if (wn > 0) look(p, x, z, face, NORTH_LOOK[0], NORTH_LOOK[1], wn);
          return { pose: shunP(g, p, ct) };
        };
        if (fb !== undefined) {
          const v = gondorField.find((q) => Math.abs(q.t - fb) < 0.01);
          S.holdTo(land(v) - 0.1, (s, I) => pose(I.ct, I.t));
          const L = fallStep(S, g, (hsh(i, 2) - 0.5) * 0.8, 0.35, { volley: volleyIndex(v) });
          lieTo(S, g, L, HOME);
          hideTo(S, RESET);
        } else {
          const tf = 254.5 + [1.6, 0.8, 0, 0.4, 1.2, 2.0][i];
          S.holdTo(tf - 1.1, (s, I) => pose(I.ct, I.t));
          turnTo(S, g, yawTo(x, z, x > 0 ? 8 : -4, 60), 1.1);
          flee(S, g, x > 0 ? [] : [[x * 0.5 - 3, 48]], S.T, 3.3, x > 0 ? LANES[i + 1] : LANES[3]);
          hideTo(S, RESET);
        }
        place(S, x, z, face);
        S.holdTo(CYC, (s, I) => pose(I.ct, I.t));
      });

      // Grond's shields: six walking beside the ram up the causeway with their shields raised (ctx.grond: its head)
      const ESC = [[-6, 6, 'soldier'], [-6, 13, 'soldier'], [-6, 20, 'uruk'], [6, 6, 'uruk'], [6, 13, 'soldier'], [6, 20, 'soldier']];
      const ESC_FALL = { '-6,20': 138 };
      const ESC_POST = { '-6,6': [-9, 6.5], '-6,13': [-9.2, 10.5], '-6,20': [-9.4, 14.5], '6,6': [9, 6.5], '6,13': [9.2, 10.5], '6,20': [9.4, 14.5] };
      const SHP = OGP.shield;
      const gondorGrond = GV.filter((v) => v.aim === 'grond');
      const UP = { af0: SHP.block.af0, e0: SHP.block.e0, ao0: SHP.block.ao0, at0: SHP.block.at0, hx: -0.05 };
      ESC.forEach(([ex, off0, kind], i) => {
        const key = ex + ',' + off0, fb = ESC_FALL[key], rk = fb !== undefined ? 'FO' : 'OF';
        const off = { 6: 14, 13: 18.5, 20: 23 }[off0];   // (integration: behind people.js's four beasts, not between them)
        const f = mkOrc(rk, kind, (i + 2) % 4);
        const x0 = ex, z0 = MT.grond.path[0][1] + off;
        const S = new K.Script(x0, z0, PI, 'shield' + key);
        const g = rec(rk, f, S, { kind: 'orc', tag: ORC_TAG[kind] });
        const besideX = (ct) => ex + Math.sign(ex) * SM((ct - (GT.arrive - 2)) / 3);
        const beside = (s, I) => {
          const ct = I.ct, gh = grondHead(ct);
          const amt = Math.sqrt(clamp(gh.v / 3.2, 0, 1));
          let p = f.gait((MT.grond.path[0][1] - gh.z) / f.stride * TAU, amt, UP);
          if (amt < 0.05) p = pz(g, UP);
          for (const v of gondorGrond) { const L = land(v); if (ct > L - 0.2 && ct < L + 0.8) { const j = Math.sin(clamp((ct - L) / 0.25, 0, 1) * PI); p.af0 -= 0.2 * j; p.lean -= 0.06 * j; } }
          return { x: besideX(ct), z: gh.z + off, yaw: PI, pose: p, tag: { amt, mv: 1 } };
        };
        const camp = (s, I) => { const p = standP(g, I.t); const jw = jeerW(g, I.ct); return { pose: jw > 0 ? mix(p, f.anim.jeer(I.t), jw) : p }; };
        S.holdTo(GT.leave - 0.6, camp);
        S.hold(0.6, (s, I) => ({ pose: mix(standP(g, I.t), pz(g, UP), SM(s / 0.6)) }));
        if (fb !== undefined) {
          const v = gondorGrond.find((q) => Math.abs(q.t - fb) < 0.01), L0 = land(v);
          S.holdTo(L0 + 0.05, beside);
          const st = beside(0, { ct: L0 + 0.05, t: 0 });
          place(S, st.x, st.z, PI);
          const L = fallStep(S, g, -1.1, 0.3, { volley: volleyIndex(v) });
          lieTo(S, g, L, HOME);
          hideTo(S, RESET);
        } else {
          S.holdTo(GT.arrive + 3.5, beside);
          const st = beside(0, { ct: GT.arrive + 3.5, t: 0 });
          place(S, st.x, st.z, PI);
          S.holdTo(T.gateBreaks + 0.3, (s, I) => {
            const p = mix(f.anim.ready(I.t), pz(g, UP), 0.7);
            for (const b of GT.strokes) { const w = win(I.ct, b - 0.1, b + 0.9, 0.2); if (w > 0) { p.hx += 0.2 * w; p.lean += 0.05 * w; } }
            return { pose: p };
          });
          const post = ESC_POST[key];
          go(S, g, [post], T.gateBreaks + 3.2, { endYaw: PI });
          S.holdTo(T.horns[0] + 1, (s, I) => ({ pose: mix(standP(g, I.t), f.anim.jeer(I.t), win(I.ct, T.gateBreaks + 3, T.gateBreaks + 11, 1)) }));
          S.holdTo(T.horns[0] + 6, (s, I) => ({ pose: look(standP(g, I.t), post[0], post[1], PI, NORTH_LOOK[0], NORTH_LOOK[1], SM(s / 1.5)) }));
          turnTo(S, g, yawTo(post[0], post[1], 80, 40), 1.4);
          S.holdTo(254 + i * 0.7, (s, I) => ({ pose: shunP(g, readyP(g, I.t), I.ct) }));
          const via = ex > 0 ? [[7, 20], [6.5, 40]] : [[-7, 20], [-7, 47.5]];
          flee(S, g, via, S.T, 3.3, ex > 0 ? LANES[5 + (i % 3)] : LANES[i % 3]);
          hideTo(S, RESET);
        }
        place(S, x0, z0, PI);
        S.holdTo(CYC, camp);
      });

      // the siege towers' crews: pushing from behind (the side away from the wall), then at the tower's foot
      function towerCrew(rks, ti, crew, list) {
        const deg = MT.siegeTowers[ti].deg, rad = deg * PI / 180, out = [Math.sin(rad), Math.cos(rad)], side = [Math.cos(rad), -Math.sin(rad)];
        crew.forEach(([kind, lat], j) => {
          const f = mkOrc(rks[j], kind, (j + ti) % 4);
          const behind = TOWER_HALF + 0.9;
          const posAt = (ct) => { const c = towerAt(ti, ct); return [c[0] + out[0] * behind + side[0] * lat, c[1] + out[1] * behind + side[1] * lat]; };
          const p0 = posAt(0), face = yawTo(0, 0, -out[0], -out[1]);
          const S = new K.Script(p0[0], p0[1], face, 'crew' + ti + j);
          const g = rec(rks[j], f, S, { kind: 'orc', tag: ORC_TAG[kind] });
          const PUSH = { af0: 1.35, e0: 0.45, ao0: 0.2, at0: 0, af1: 1.35, e1: 0.45, ao1: 0.2, at1: 0, lean: 0.38, hx: -0.25 };
          const C0 = T.siegeTowers.creep;
          const push = (s, I) => {
            const ct = I.ct, q = posAt(ct), q2 = posAt(ct + 0.25), vv = Math.hypot(q2[0] - q[0], q2[1] - q[1]) / 0.25;
            const d = Math.hypot(q[0] - p0[0], q[1] - p0[1]), amt = Math.sqrt(clamp(vv / 0.9, 0, 1));
            return { x: q[0], z: q[1], yaw: face, pose: mix(f.gait(d / f.stride * TAU, amt, PUSH), pz(g, PUSH), 0.25), tag: { amt, mv: 1 } };
          };
          const stand = (s, I) => ({ pose: standP(g, I.t) });
          S.holdTo(C0[0] - 1, stand);
          S.hold(1, (s, I) => ({ pose: mix(standP(g, I.t), pz(g, PUSH), SM(s)) }));
          S.holdTo(C0[1] + 0.5, push);
          const pe = posAt(C0[1] + 1);
          place(S, pe[0], pe[1], face);
          list.push({ g, S, f, pe, face, p0 });
          g.p0 = p0; g.face0 = face; g.stand = stand;
        });
      }
      const CREW_N = [];
      towerCrew(['FO', 'FO'], 0, [['snaga', -1.3], ['soldier', 1.3]], CREW_N);
      const gondorNW = GV.filter((v) => v.aim === 'northWall');
      CREW_N.forEach((c, j) => {
        const { g, S, f, pe, face } = c;
        const pose = (s, I) => {
          let p = standP(g, I.t);
          const jw = jeerW(g, I.ct); if (jw > 0) p = mix(p, f.anim.jeer(I.t), jw);
          const wn = win(I.ct, T.horns[0] + 0.5, 270, 1.5); if (wn > 0) look(p, pe[0], pe[1], face, NORTH_LOOK[0], NORTH_LOOK[1], wn);
          for (const v of gondorNW) { const L = land(v); if (I.ct > L - 1 && I.ct < L + 1.5) p = mix(p, pz(g, { lean: 0.35, hx: 0.35, k0: 0.6, k1: 0.6, lf0: 0.3, lf1: 0.3, af1: 1.6, e1: 1.6 }), win(I.ct, L - 0.9, L + 1.4, 0.4)); }
          return { pose: shunP(g, p, I.ct) };
        };
        const v = gondorNW.find((q) => q.falls > 0);
        S.holdTo(land(v) + 0.1 + 0.35 * j, pose);
        const L = fallStep(S, g, j ? 0.7 : -0.7, 0.35, { volley: volleyIndex(v) });
        lieTo(S, g, L, HOME);
        hideTo(S, RESET);
        place(S, g.p0[0], g.p0[1], g.face0);
        S.holdTo(CYC, g.stand);
      });

      // =================================================================================================================
      // ON: the north company (inside the trenches, between the north-way and the causeway)
      // =================================================================================================================
      const LAGG = [];
      const ONC = [66, 30], ONY = yawTo(ONC[0], ONC[1], 0, -58);
      const ON_KIND = [['uruk', 2], ['soldier', 2], ['snaga', 1], ['soldier', 3], ['pike', 0], ['snaga', 3], ['pike', 3], ['soldier', 1]];
      const fwd = [Math.sin(ONY), Math.cos(ONY)], rgt = [Math.cos(ONY), -Math.sin(ONY)];
      ON_KIND.forEach(([kind, v], i) => {
        const row = Math.floor(i / 4), col = i % 4;
        const lat = (col - 1.5) * 2.4 + (row % 2) * 0.6, back = row * 2.6;
        const x = ONC[0] + rgt[0] * lat - fwd[0] * back, z = ONC[1] + rgt[1] * lat - fwd[1] * back;
        const falls = i === 1 || i === 0, rk = falls ? 'FO' : 'ON';
        const f = mkOrc(rk, kind, v);
        const S = new K.Script(x, z, ONY, 'north' + i);
        const g = rec(rk, f, S, { kind: 'orc', tag: ORC_TAG[kind] });
        const pose = (ct, t) => {
          let p = standP(g, t);
          const jw = jeerW(g, ct); if (jw > 0) p = mix(p, f.anim.jeer(t), jw);
          const gh = grondHead(ct); if (ct > GT.leave + 10 && ct < GT.arrive + 4) look(p, x, z, ONY, gh.x, gh.z, 0.6 * win(ct, GT.leave + 10, GT.arrive + 4, 3));
          const wn = win(ct, T.horns[0] + 0.3 + 0.3 * hsh(i, 1), 262, 1.2); if (wn > 0) look(p, x, z, ONY, NORTH_LOOK[0], NORTH_LOOK[1], wn);
          return { pose: shunP(g, p, ct) };
        };
        const vF = GV.find((q) => q.aim === 'field' && q.t > 116);
        if (i === 1) {
          // the front rank's soldier: the Gondor volley of 117
          S.holdTo(land(vF), (s, I) => pose(I.ct, I.t));
          const L = fallStep(S, g, 0.4, 0.35, { volley: volleyIndex(vF) });
          lieTo(S, g, L, HOME);
          hideTo(S, RESET);
        } else if (i === 0) {
          // the Uruk at the back stands his ground against the right wing (finished below, once the Riders are made)
          const stand = [80, 19.5];
          S.holdTo(T.horns[0] + 24, (s, I) => pose(I.ct, I.t));
          go(S, g, [stand], T.horns[0] + 34, { endYaw: yawTo(stand[0], stand[1], stand[0] + 10, 16) });
          LAGG.push({ g, S, f, stand, x, z, pose });
          return;
        } else {
          S.holdTo(T.horns[0] + 13 + 1.1 * ((i * 3) % 7), (s, I) => pose(I.ct, I.t));
          turnTo(S, g, yawTo(x, z, 36, 46), 1.0);
          const via = [[46 - row * 1.5 + col * 1.2, 40 + col * 1.4 + row], [24 + col * 1.1, 46 + row * 0.8]];
          flee(S, g, via, S.T, 3.3, LANES[(col * 2 + row) % 8]);
          hideTo(S, RESET);
        }
        place(S, x, z, ONY);
        S.holdTo(CYC, (s, I) => pose(I.ct, I.t));
      });

      // =================================================================================================================
      // OS: the south company and the south tower's crew
      // =================================================================================================================
      const OSC = [-60, 30], OSY = yawTo(OSC[0], OSC[1], 0, -58);
      const OS_KIND = [['uruk', 1], ['soldier', 0], ['soldier', 2], ['pike', 1], ['snaga', 0], ['soldier', 3], ['snaga', 2]];
      const fo = [Math.sin(OSY), Math.cos(OSY)], ro = [Math.cos(OSY), -Math.sin(OSY)];
      // the line south of the dwarves' road where the south company meets the dwarves and Gondor's soldiers (after the
      // trenches are out): SF0 → SF1, the orcs on its east side
      const SF0 = [-30, 35], SF1 = [-46, 43.5];
      const sfD = [SF1[0] - SF0[0], SF1[1] - SF0[1]], sfL = Math.hypot(sfD[0], sfD[1]);
      const sfN = [sfD[1] / sfL, -sfD[0] / sfL];     // the line's normal toward the east (the orcs' side)
      const sfAt = (k, side, gap) => [SF0[0] + sfD[0] * k + sfN[0] * side * gap, SF0[1] + sfD[1] * k + sfN[1] * side * gap];
      const SF_ORC_YAW = yawTo(0, 0, -sfN[0], -sfN[1]), SF_WEST_YAW = yawTo(0, 0, sfN[0], sfN[1]);
      const osList = [];
      const OS_FALLER = 1;
      OS_KIND.forEach(([kind, v], i) => {
        const row = Math.floor(i / 4), col = i % 4;
        const lat = (col - 1.5) * 2.4 + (row % 2) * 0.6, back = row * 2.5;
        const x = OSC[0] + ro[0] * lat - fo[0] * back, z = OSC[1] + ro[1] * lat - fo[1] * back;
        const rk = i === OS_FALLER ? 'FO' : 'OS';
        const f = mkOrc(rk, kind, v);
        const S = new K.Script(x, z, OSY, 'south' + i);
        const g = rec(rk, f, S, { kind: 'orc', tag: ORC_TAG[kind] });
        osList.push({ g, S, f, x, z, yaw: OSY, i });
      });
      const CREW_S = [];
      towerCrew(['OS', 'OS'], 1, [['soldier', -1.3], ['uruk', 1.3]], CREW_S);
      CREW_S.forEach((c) => { osList.push({ g: c.g, S: c.S, f: c.f, x: c.p0[0], z: c.p0[1], yaw: c.face, crew: c }); });
      // each one's place by the line (k along it; five in the front line, the rest a step behind)
      const SF_SLOTS = [0.1, 0.36, 0.62, 0.88, 0.23, 0.49, 0.75, 0.97, 0.03];
      osList.forEach((o, n) => {
        const { g, S, f } = o;
        const front = n < 4, k = SF_SLOTS[n], gap = front ? (f.group === 'pike' ? 1.6 : 0.68) : 2.6;
        const slot = sfAt(k, 1, gap);
        o.front = front;
        const X0 = o.crew ? o.crew.pe[0] : S.x, Z0 = o.crew ? o.crew.pe[1] : S.z, Y0 = S.yaw;
        const darkPose = (s, I) => {
          const ct = I.ct;
          let p = standP(g, I.t);
          const jw = jeerW(g, ct); if (jw > 0) p = mix(p, f.anim.jeer(I.t), jw);
          const wn = win(ct, T.horns[0] + 0.3 + 0.3 * hsh(n, 2), 270, 1.2); if (wn > 0) look(p, X0, Z0, Y0, NORTH_LOOK[0], NORTH_LOOK[1], wn);
          return { pose: shunP(g, p, ct) };
        };
        S.holdTo(332 + n * 1.6, darkPose);
        // the trenches are out: to the line
        go(S, g, [[slot[0] + sfN[0] * 3, slot[1] + sfN[1] * 3], slot], 352 + n * 2.0, { endYaw: SF_ORC_YAW });
      });

      // =================================================================================================================
      // HR: the Haradrim, on their field (people.js has their chieftain at MT.serpent)
      // =================================================================================================================
      const HRC = [-50, 116], HRY = yawTo(HRC[0], HRC[1], -30, 124), HRY0 = yawTo(HRC[0], HRC[1], 0, -58);
      const fh = [Math.sin(HRY), Math.cos(HRY)], rh = [Math.cos(HRY), -Math.sin(HRY)];
      const MUM = MT.mumakil;
      const HR_MUM = [[-56, 120], [MUM[2][0] + 7, MUM[2][1] - 5.5], [MUM[1][0] + 8, MUM[1][1] - 3], [-51, 131]];
      const HR_FALLER = 2, QUAY = [5, 6], QUAY_FALLER = 5;
      const hrList = [];
      for (let i = 0; i < 7; i++) {
        const row = i < 4 ? 0 : 1, col = row ? i - 4 : i;
        const lat = row ? (col - 1) * 2.6 + 1.3 : (col - 1.5) * 2.6, back = row * 2.6;
        const x = HRC[0] + rh[0] * lat - fh[0] * back, z = HRC[1] + rh[1] * lat - fh[1] * back;
        const rk = i === HR_FALLER || i === QUAY_FALLER ? 'FO' : 'HR';
        const f = ENE.make(ctx, B, kit, RIG[rk], { kind: 'haradrim', v: i % 4, token: true });
        const S = new K.Script(x, z, HRY0, 'harad' + i);
        const g = rec(rk, f, S, { kind: 'harad', tag: 'haradrim' });
        hrList.push({ g, S, f, x, z, i });
      }

      // =================================================================================================================
      // The Riders of Rohan
      // =================================================================================================================
      const riders = [];
      const CHG = T.charge;
      // the main body's own line: MT.paths.chargeMain runs through siege.js's engines 5, 4 and 3 (each 7 by 18 m along
      // its yaw); ours sweeps outside them, 162 m from the city's middle, and ends short of the serpent
      // (integration: the base's chargeMain is now this line, and people.js's king rides at its head; ours keep 11-17 m
      // behind him, stopping short of the serpent)
      const MAIN = MT.paths.chargeMain;
      const RIGHT = MT.paths.chargeRight.slice(0, -1);        // the right wing stops at (6, 72), off the main body's line
      const BODIES = {
        L: { pts: MT.paths.chargeLeft, win: CHG.left, m: [[0, 0], [6, 3.6], [6, -3.6]] },
        M: { pts: MAIN, win: CHG.main, m: [[13, -2.2], [13, 2.2], [19, -2.2], [19, 2.2]] },
        R: { pts: RIGHT, win: [CHG.right[0], CHG.right[1] - 4], m: [[0, 0], [5.5, 0.5], [11, -0.4]] },
      };
      const gaitFor = (h, v) => (v >= 3.6 ? h.gaits.gallop : v >= 1.9 ? h.gaits.trot : h.gaits.walk);
      // a body's path for one rider: back metres behind the lead (the start extended back, the end trimmed back) and
      // lat metres to the left of it
      function bodyPath(pts, back, lat) {
        const r = round(pts, 8), a = r[0], b = r[1], L0 = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const ext = [a[0] - (b[0] - a[0]) / L0 * back, a[1] - (b[1] - a[1]) / L0 * back];
        const full = back > 0 ? [ext].concat(r) : r;
        return offset(slice(full, 0, plen(full) - back), lat);
      }
      const COATS = ['bay', 'grey', 'dun', 'chestnut'];
      let rn = 0;
      for (const bk of ['L', 'M', 'R']) {
        BODIES[bk].m.forEach(([back, lat], j) => {
          const h = HOR.make(kit, RIG.RH, { livery: 'rohan', coat: COATS[(rn * 3 + 1) % 4], token: true });
          const f = ROH.make(ctx, B, kit, RIG.RR, { kind: 'rider', v: rn % 4, token: true });
          const path = bodyPath(BODIES[bk].pts, back, lat), yaw0 = yawTo(path[0][0], path[0][1], path[1][0], path[1][1]);
          const HS = new K.Script(path[0][0], path[0][1], yaw0, 'horse' + bk + j);
          const RS = new K.Script(path[0][0], path[0][1], yaw0, 'rider' + bk + j);
          const hg = rec('RH', h, HS, { kind: 'horse', tag: 'riders', horse: true });
          const rg = rec('RR', f, RS, { kind: 'rider', tag: 'riders', rider: true });
          hg.riderRec = rg; rg.horseRec = hg;
          riders.push({ bk, j, h, f, HS, RS, hg, rg, path, n: rn, modes: [] });
          rn++;
        });
      }
      this.riders = riders;
      const RID = (bk, j) => riders.find((r) => r.bk === bk && r.j === j);
      function ride(R, pts, t1, o) {
        o = o || {};
        const S = R.HS, L = plen([[S.x, S.z]].concat(pts)), dur = t1 - S.T;
        const a0 = o.a0 !== undefined ? o.a0 : Math.min(2.5, dur * 0.3), a1 = o.a1 !== undefined ? o.a1 : Math.min(2.5, dur * 0.3);
        const v = L / Math.max(0.1, dur - a0 / 2 - a1 / 2);
        go(S, R.hg, pts, t1, Object.assign({ fig: gaitFor(R.h, v), a0, a1 }, o));
      }
      const hStand = (R) => (s, I) => ({ pose: HOR.anim.stand(I.t, R.h.seed), tag: { amt: 0, v: 0, ph: 0 } });
      const hWait = (R, t1) => R.HS.holdTo(t1, hStand(R));
      const mode = (R, a, b, kind, o) => R.modes.push(Object.assign({ a, b, kind }, o || {}));
      // the gather: faded in beyond the Rammas (behind the camera) at the cock-crow; the charge
      riders.forEach((R) => {
        const S = R.HS, Bw = BODIES[R.bk].win;
        hideTo(S, T.cockCrow - 2.5 + 0.12 * R.n);
        S.hold(2.0, (s, I) => ({ pose: HOR.anim.stand(I.t, R.h.seed), tag: { fade: SM(s / 2), amt: 0 } }));
        hWait(R, Bw[0]);
        go(S, R.hg, R.path.slice(1), Bw[1], { fig: R.h.gaits.gallop, a0: 4, a1: 4.5 });
        mode(R, Bw[0] + 3, Bw[1] - 3, 'charge');
        mode(R, 236, 252, 'look', { tx: 60, tz: 40 });
        mode(R, CHG.song[0], CHG.song[1], 'song');
      });
      // ---- after the charge ----
      const TH = MT.theodenFall;
      // the mûmakil's herd (people.js's beasts): the Riders sweep round its north side, between the herd and the king's
      // place, at radii 27-38 m from its middle ("horses would not go near them")
      const HC = [(MUM[0][0] + MUM[1][0] + MUM[2][0]) / 3, (MUM[0][1] + MUM[1][1] + MUM[2][1]) / 3];
      const arcPt = (r, a) => [HC[0] + Math.sin(a * PI / 180) * r, HC[1] + Math.cos(a * PI / 180) * r];
      const arc = (r, a0, a1) => { const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 5)), o = []; for (let i = 0; i <= n; i++) o.push(arcPt(r, a0 + (a1 - a0) * i / n)); return o; };
      // where they rally after the fell beast, north of the Haradrim's field
      const W2 = [];
      // (integration: 3 m further north than first built, clear of people.js's Riders fighting by the king)
      for (const x of [-30, -26.2, -22.4]) for (const z of [116.5, 120.5, 124.5, 128.5]) W2.push([x, z]);
      // the sunset muster: an arc of Riders east of Éomer's hillock, facing east
      const HILL = MT.heroHill;
      const musterSlot = (k, n) => { const a = (-64 + 128 * (k + 0.5) / n) * PI / 180; return [HILL[0] + Math.sin(a) * 15, HILL[1] + Math.cos(a) * 15, a]; };
      const MUSTER = {};
      ['L2', 'L1', 'L0', 'R0', 'R1', 'M3', 'M1', 'M0'].forEach((k, n, arr) => { MUSTER[k] = musterSlot(n, arr.length); });
      // [radius, start angle] of the arc riders (the angles sweep 118 → 66 and back; R2, alone outermost, is unhorsed)
      const ARC = { L2: [27, -6], L1: [29.7, -6], L0: [32.4, -6], R0: [35.1, -6], R1: [37.8, -6], R2: [40.5, -6] };
      const ARC_T0 = { L2: 379, L1: 380.2, L0: 381.4, R2: 383.5, R1: 384.7, R0: 385.9 };
      const W2OF = { M0: 0, M1: 1, M3: 2, L0: 4, L1: 5, L2: 6, R0: 11, R1: 10, R2: 9 };
      // the right wing: waits at the causeway until the main body has gone by, then down to the rally place
      [0, 1, 2].forEach((j) => {
        const R = RID('R', j), w = W2[W2OF['R' + j]];
        hWait(R, 312 + j * 0.8);
        ride(R, [[-8 + j, 82 + j], [-18 + j * 0.6, 98], [w[0] + 4, w[1] - 3], w], 326 + j * 0.8, { a0: 2, a1: 3, endYaw: 0 });
      });
      // the left wing: through the camp (between its tents) and out west to the rally place
      [0, 1, 2].forEach((j) => {
        const R = RID('L', j), w = W2[W2OF['L' + j]];
        hWait(R, 326 + j * 2.2);
        ride(R, [[35, 141.7], [5, 141.7], [-18, 140], [-26, 129], w], 352 + j * 2.2, { a0: 2, a1: 3, endYaw: PI });
      });
      // the main body: into the Haradrim as the serpent goes down (one is unhorsed), then away from the fell beast to the
      // rally place; three ride from there to stand round the fallen king, heads bowed
      {
        const MW = [0, 1, 2, 3].map((j) => RID('M', j));
        // they come up in a line 4.2 m before the Southrons' front, 3.2 m apart, facing them
        const ME = [-30, 124], dd = [ME[0] - HRC[0], ME[1] - HRC[1]], dl = Math.hypot(dd[0], dd[1]);
        const dv = [dd[0] / dl, dd[1] / dl], lv = [dv[1], -dv[0]];
        const pl = (R) => { const e = R.path[R.path.length - 1]; return -((e[0] - HRC[0]) * dv[0] + (e[1] - HRC[1]) * dv[1]); };
        // (integration: ranked by how far north each stops at the end of the charge, so their ways in don't cross)
        const order = MW.slice().sort((a, b) => b.path[b.path.length - 1][1] - a.path[a.path.length - 1][1]); void pl;
        const presses = new Map();
        order.forEach((R, r) => presses.set(R, [HRC[0] + dv[0] * 4.4 + lv[0] * (r - 1.5) * 3.2, HRC[1] + dv[1] * 4.4 + lv[1] * (r - 1.5) * 3.2, r]));
        // the one at the end of the line on his left is unhorsed (he slides off his left side, away from the others)
        const un = order[0];
        const faceY = yawTo(0, 0, -dv[0], -dv[1]);
        const w2rank = order.filter((R) => R !== un).reverse();
        MW.forEach((R, j) => {
          const pr = presses.get(R);
          hWait(R, 310.5);
          // (integration: all four together, keeping their spacing (north, then west), then each to its place in the line)
          const sx = R.path[R.path.length - 1][0], sz = R.path[R.path.length - 1][1];
          ride(R, [[sx - 3, sz + 12], [sx - 14, sz + 18], [pr[0] + dv[0] * 3, pr[1] + dv[1] * 3], [pr[0], pr[1]]], 317.2 + pr[2] * 0.3, { a0: 1.2, a1: 1.6, endYaw: faceY });
          mode(R, 309, 322, 'charge');
          if (R === un) { hWait(R, 323.5); R.unhorse = 323.5; R.key = 'M2'; return; }
          R.key = ['M0', 'M1', 'M3'][w2rank.indexOf(R)];
          hWait(R, 333 + pr[2] * 0.4);
          const w = W2[W2OF[R.key]];
          // the fell beast dives: they wheel back the way they came, then away east to the rally place
          ride(R, [[pr[0] + dv[0] * 7, pr[1] + dv[1] * 7], [w[0] - 3, w[1] - 1], w], 343 + pr[2] * 0.5, { a0: 1.2, a1: 3, endYaw: PI * 0.8 });
        });
        // (integration: clear of people.js's Éomer and two Riders, who gather on the king's other sides)
        const GATHER = { M0: [-49.5, 92], M1: [-34.5, 108.2], M3: [-42, 106.5] };
        MW.forEach((R) => {
          if (R.unhorse) return;
          const P0 = GATHER[R.key], n = ['M0', 'M1', 'M3'].indexOf(R.key);
          // (integration: M1 goes last, from the east, once people.js's Riders have ridden in round the king's west)
          hWait(R, R.key === 'M1' ? T.eowyn.ridersGather[0] + 3 : T.eowyn.ridersGather[0] - 4 + n * 1.5);
          ride(R, R.key === 'M3' ? [[-36, 112], P0] : R.key === 'M1' ? [[-30, 112], P0] : [[-36, 112], [-52, 106], P0], T.eowyn.ridersGather[0] + (R.key === 'M1' ? 11 : 7 + n * 2), { a0: 2, a1: 3, endYaw: yawTo(P0[0], P0[1], TH[0], TH[1]) });
          mode(R, R.HS.T - 2, 540, 'bow', { tx: TH[0], tz: TH[1] });
        });
      }
      riders.forEach((R) => { if (!R.key) R.key = R.bk + R.j; });
      // round the herd: from the rally place onto each one's arc at its west end, east along it at a canter, halt
      for (const key in ARC) {
        const R = riders.find((q) => q.key === key), [r, ph] = ARC[key];
        const a0 = 118 + ph, a1 = 60 + ph;
        const t0 = ARC_T0[key];
        hWait(R, t0);
        ride(R, [arcPt(r, a0)], t0 + 6, { a0: 1.5, a1: 0 });
        if (key === 'R2') {
          // his horse shies at the beasts and stops short; it rears a little and he slides off and lies still
          ride(R, arc(r, a0, 84).slice(1), t0 + 20, { a0: 0, a1: 3.5 });
          R.unhorse = t0 + 21;
        } else ride(R, arc(r, a0, a1).slice(1), t0 + 34, { a0: 0, a1: 3.5 });
      }
      // the ships: everyone halts and looks south-west to the river; the banner: a cheer
      riders.forEach((R) => {
        mode(R, 424, 446, 'falter', { tx: -140, tz: 108 });
        mode(R, T.ships.cheers[0], T.ships.cheers[1] + 3.5, 'cheer');
        if (R.unhorse) return;
        hWait(R, 426 + 0.3 * R.n);
      });
      // the afternoon: the arc riders back along their arcs (pressing the Southrons round the beasts); before the
      // Southrons break, out by the corridor north of the herd to the muster; the three by the king come last
      riders.forEach((R) => {
        if (R.unhorse) return;
        const ms = MUSTER[R.key], A = ARC[R.key];
        if (A) {
          const [r, ph] = A;
          hWait(R, 456 + 0.4 * R.n);
          ride(R, arc(r, 60 + ph, 118 + ph).slice(1), 492 + 0.5 * R.n, { a0: 3, a1: 3.5 });
          const mi = ['L2', 'L1', 'L0', 'R0', 'R1'].indexOf(R.key);
          hWait(R, 504 + 2.4 * mi);
          ride(R, [[-47 - mi * 0.7, 109.5 - mi * 0.9], [-57 - mi * 0.6, 102 - mi * 0.5], [ms[0] + Math.sin(ms[2]) * 6, ms[1] + Math.cos(ms[2]) * 6], [ms[0], ms[1]]], R.HS.T + 18, { a0: 2, a1: 4, endYaw: ms[2] });
        } else {
          hWait(R, 541 + 0.6 * R.n);
          ride(R, [[ms[0] + Math.sin(ms[2]) * 5, ms[1] + Math.cos(ms[2]) * 5], [ms[0], ms[1]]], 554 + 0.5 * R.n, { a0: 2, a1: 3.5, endYaw: ms[2] });
        }
        mode(R, R.HS.T, 590, 'face');
        for (const c of T.victoryCheers) mode(R, c, c + 5, 'cheer');
        hWait(R, HOME);
        R.HS.hold(1.2, (s, I) => ({ pose: HOR.anim.stand(I.t, R.h.seed), tag: { fade: 1 - SM(s / 1.2), amt: 0 } }));
        hideTo(R.HS, CYC);
      });
      // the unhorsed: the horse rears a little and stops; the Rider slides off its left side and lies still beside it;
      // the horse stands by him, its reins down, until the final smoke
      riders.forEach((R) => {
        if (!R.unhorse) return;
        const S = R.HS;
        if (S.T < R.unhorse) hWait(R, R.unhorse);
        R.unhorse = S.T;
        R.uh = { x: S.x, z: S.z, yaw: S.yaw };
        S.hold(2.6, (s) => ({ pose: R.h.rear(s / 2.6, null, 0.3), tag: { amt: 0, rear: 1 } }));
        S.holdTo(HOME, (s, I) => ({ pose: HOR.anim.stand(I.t, R.h.seed, null), tag: { amt: 0, reinsDown: SM((s - 1) / 1.5) } }));
        S.hold(1.2, (s, I) => ({ pose: HOR.anim.stand(I.t, R.h.seed), tag: { fade: 1 - SM(s / 1.2), amt: 0, reinsDown: 1 } }));
        hideTo(S, CYC);
      });
      // the north company's Uruk who stood his ground: he goes over as the first of the right wing sweeps past him,
      // away from its lane
      LAGG.forEach((Lg) => {
        const { g, S, stand } = Lg;
        let tb = 1e9, bx = 0, bz = 0, best = 1e9;
        for (const R of riders) {
          if (R.bk !== 'R') continue;
          for (let ct = 258; ct < 292; ct += 0.1) {
            const st = R.HS.sample(ct, { t: ct, ct, n: 0 }), d = Math.hypot(st.x - stand[0], st.z - stand[1]);
            best = Math.min(best, d);
            if (d < 7.5 && ct < tb) { tb = ct; bx = st.x; bz = st.z; }
          }
        }
        if (tb > 1e8) { tb = 276; bx = stand[0] + 6; bz = stand[1] - 4; warn.push('the Uruk who stands: no rider passes him'); }
        const fy = yawTo(stand[0], stand[1], bx, bz);
        S.holdTo(tb - 2.2, (s, I) => ({ pose: shunP(g, readyP(g, I.t), I.ct) }));
        turnTo(S, g, fy, 0.8, (s, I) => readyP(g, I.t));
        S.holdTo(tb + 0.8, (s, I) => ({ pose: readyP(g, I.t) }));
        const L = fallStep(S, g, 0, 0.6);
        g.passBy = best;
        lieTo(S, g, L, HOME);
        hideTo(S, RESET);
        place(S, Lg.x, Lg.z, ONY);
        S.holdTo(CYC, (s, I) => Lg.pose(I.ct, I.t));
      });
      // the Riders' own Scripts: seated (their pose comes from the horse's gait and the modes), or off and lying
      riders.forEach((R) => {
        const S = R.RS, g = R.rg;
        const seated = (s, I) => ({ pose: riderPose(R, I), tag: { seated: 1 } });
        if (!R.unhorse) { S.holdTo(CYC, seated); return; }
        const tU = R.unhorse + 0.5;
        S.holdTo(tU, seated);
        const U = R.uh, cy = Math.cos(U.yaw), sy = Math.sin(U.yaw), gy = ctx.groundY(U.x, U.z);
        const toW = (q) => ({ x: U.x + cy * q.x + sy * q.z, z: U.z - sy * q.x + cy * q.z });
        S.hold(3.6, (s) => {
          const q = ROH.anim.saddleFall(s, { y: 1.35, z: 0.1 }), w = toW(q);
          return { x: w.x, z: w.z, y: gy + q.y, yaw: U.yaw + q.yaw, pitch: q.pitch, roll: q.roll, lift: q.lift, pose: q.pose, tag: { off: 1 } };
        });
        const qe = ROH.anim.saddleFall(9, { y: 1.35, z: 0.1 }), we = toW(qe);
        const L = { fx: we.x, fz: we.z, fy: U.yaw + qe.yaw, y: gy, t: tU, g, H: 1.75 };
        L.mid = [L.fx - Math.sin(L.fy) * 0.9, L.fz - Math.cos(L.fy) * 0.9];
        fallen.push(L);
        S.holdTo(HOME + 1.2, () => ({ x: we.x, z: we.z, y: gy, yaw: L.fy, pitch: qe.pitch, roll: 0, lift: qe.lift, pose: qe.pose, tag: { off: 1 } }));
        S.holdTo(CYC, seated);
        g.offFrom = tU; g.offTo = HOME + 1.2;
      });
      // the Rider's pose on his horse: the seat's follow-through at the horse's gait, the spear couched in the charge,
      // singing, looking, cheering, his head bowed by the fallen king
      function riderPose(R, I) {
        const ct = I.ct, h = R.hg.st, tg = (h && h.tag) || {}, v = tg.v || 0;
        const ph = tg.ph || 0;
        let p = v < 0.3 ? M.life(I.t, R.f.seed, P(RP.ride), false) : ROH.anim.ride(ph, v >= 3.6 ? 'gallop' : v >= 1.9 ? 'trot' : 'walk');
        for (const md of R.modes) {
          if (ct < md.a - 0.1 || ct > md.b + 0.1) continue;
          const w = win(ct, md.a, md.b, 1.2);
          if (w <= 0) continue;
          if (md.kind === 'charge') { if (v > 2.5) p = mix(p, ROH.anim.charge(ph), w * SM((v - 2.5) / 1.5)); }
          else if (md.kind === 'song') { p.hx -= 0.14 * w; p.hz += 0.06 * w * Math.sin(I.t * 1.3 + R.n); }
          else if (md.kind === 'cheer') p = mix(p, ROH.anim.cheer(I.t + R.n, P(RP.ride)), w);
          else {
            const rt = R.h.root;
            if (md.tx !== undefined) look(p, rt.position.x, rt.position.z, rt.rotation.y, md.tx, md.tz, w, 1.0);
            if (md.kind === 'bow') p.hx += 0.32 * w;
            if (md.kind === 'falter') p.hx += 0.06 * w;
          }
        }
        return p;
      }
      this.riderPose = riderPose;

      // =================================================================================================================
      // HR: the Haradrim's day
      // =================================================================================================================
      hrList.forEach((o) => {
        const { g, S, f, i } = o;
        const X0 = S.x, Z0 = S.z, Y0 = S.yaw;
        const dark = (s, I) => {
          let p = I.ct < 300 ? lifeP(g, I.t) : readyP(g, I.t);
          const wb = win(I.ct, T.gateBreaks + 0.5, T.gateBreaks + 9, 1); if (wb > 0) p = mix(p, f.anim.cheer(I.t), wb);
          const wn = win(I.ct, T.horns[0] + 1, 268, 1.5); if (wn > 0) look(p, X0, Z0, Y0, NORTH_LOOK[0], NORTH_LOOK[1], wn);
          return { pose: p };
        };
        S.holdTo(296 + i * 0.3, dark);
        turnTo(S, g, HRY, 1.3, (s, I) => readyP(g, I.t));
        S.holdTo(306 + i * 0.3, dark);
        // against the main body: guards up as the Riders press (the spears at a shield's height, never at a horse)
        S.holdTo(318.3 + i * 0.25, (s, I) => {
          let p = readyP(g, I.t);
          const u = ((I.ct + i * 0.7) % 3.4) / ENE.DUR.block;
          if (u < 1 && I.ct > 311) p = f.anim.block(u);
          return { pose: p };
        });
        if (i === HR_FALLER) {
          const L = fallStep(S, g, 0.4, 0.45);
          lieTo(S, g, L, HOME);
          hideTo(S, RESET);
          o.fell = L;
          return;
        }
        S.holdTo((QUAY.includes(i) ? 338 : 326) + i * 0.6, (s, I) => ({ pose: readyP(g, I.t) }));
        if (QUAY.includes(i)) {
          // down to the river to cheer the black ships (they take them for the Corsairs), off the landing's road
          const Q = laneAt(i === 5 ? -3.2 : -5.6, i === 5 ? 16 : 25);
          go(S, g, [[-58, 104 + (i - 5) * 3], [Q[0] + 7, Q[1] + 3]], 362 + i, { endYaw: yawTo(Q[0], Q[1], -110, 110) });
          S.holdTo(T.ships.enemyCheers[0] + 1, (s, I) => ({ pose: readyP(g, I.t) }));
          go(S, g, [Q], T.ships.enemyCheers[0] + 5, { endYaw: yawTo(Q[0], Q[1], -110, 110) });
          S.holdTo(T.ships.enemyCheers[1] + 1, (s, I) => ({ pose: mix(readyP(g, I.t), f.anim.cheer(I.t), win(I.ct, T.ships.enemyCheers[0] + 4, T.ships.enemyCheers[1] + 1, 1)) }));
          S.holdTo(T.ships.bannerUnfurled, (s, I) => ({ pose: lifeP(g, I.t) }));
          S.holdTo(T.ships.landing + 2, (s, I) => ({ pose: mix(lifeP(g, I.t), pz(g, { hx: 0.25, lean: -0.08 }), win(I.ct, T.ships.bannerUnfurled, T.ships.landing + 2, 2)) }));
          o.quay = Q; o.qyaw = S.yaw;
        } else {
          const n = [0, 1, 3, 4].indexOf(i), Pm = HR_MUM[n];
          go(S, g, (Pm[1] > 128 ? [[-56, 121], [-52, 130]] : []).concat([Pm]), 352 + n * 1.5, { endYaw: yawTo(Pm[0], Pm[1], -30, 112) });
          o.mum = Pm;
        }
      });

      // =================================================================================================================
      // DW: dwarves and Gondor's soldiers out of the broken gate (after people.js's own dwarves) to the south line
      // =================================================================================================================
      const DWL = [];
      const DPATH = MT.paths.dwarves;
      for (let i = 0; i < 6; i++) {
        const dwarf = i < 4;
        const f = dwarf ? DWF.make(ctx, B, kit, RIG.DW, { v: i, token: true }) : mkGon('DW', 'soldier', i === 5 ? 'sword' : 'spear', i % 4);
        const S = new K.Script(DPATH[0][0], DPATH[0][1], PI, (dwarf ? 'dwarf' : 'gondorOut') + i);
        const g = rec('DW', f, S, { kind: dwarf ? 'dwarf' : 'gondor', tag: dwarf ? 'dwarf' : 'gondorSoldier' });
        DWL.push({ g, S, f, i, dwarf });
      }
      const frontOrcs = osList.filter((o) => o.front);
      // (integration: close behind people.js's three dwarves and the Prince, 380 not 394, so the column comes out of
      // the gate as one while the camera is on it)
      const OUT0 = T.dwarvesOut[0] + 1;
      const PAIRS = [];
      DWL.forEach((d, n) => {
        const { g, S, dwarf } = d;
        hideTo(S, OUT0 + n * 1.6 + (dwarf ? 0 : 2.5) - 0.8);
        S.hold(0.8, (s, I) => ({ pose: standP(g, I.t), tag: { fade: SM(s / 0.8) } }));
        // the first out takes the far end of the line, so nobody passes in front of anyone already fighting
        const o = dwarf ? frontOrcs.slice().sort((a, b) => SF_SLOTS[osList.indexOf(b)] - SF_SLOTS[osList.indexOf(a)])[n] : null;
        const k = dwarf ? SF_SLOTS[osList.indexOf(o)] : [0.75, 0.35][n - 4];
        const slot = sfAt(k, -1, dwarf ? 0.62 : 2.8);
        // out of the gate between Grond's frame and its parked beasts, then south to the line
        const sfU = [sfD[0] / sfL, sfD[1] / sfL], around = [SF0[0] - sfN[0] * 3.5 - sfU[0] * 3, SF0[1] - sfN[1] * 3.5 - sfU[1] * 3];
        const route = DPATH.slice(1, 4).concat([[-5, 9], [-7.2, 18], [-7.5, 26], [-15, 30], around, [slot[0] - sfN[0] * 2.9, slot[1] - sfN[1] * 2.9], slot]);
        const sp = dwarf ? 2.0 : 1.9, L = plen([[S.x, S.z]].concat(route));
        go(S, g, route, S.T + L / sp + 1.2, { base: dwarf ? { run: 1 } : null, endYaw: SF_WEST_YAW });
        d.k = k;
        if (o) { PAIRS.push([o, d]); o.pair = d; }
      });
      // the duels until the break; one orc falls
            PAIRS.forEach(([o, d], n) => {
        const t0 = Math.max(o.S.T, d.S.T) + 0.5;
        o.S.holdTo(t0, (s, I) => ({ pose: readyP(o.g, I.t) }));
        d.S.holdTo(t0, (s, I) => ({ pose: readyP(d.g, I.t) }));
        const tf = osList.indexOf(o) === OS_FALLER ? 431 : 0;
        if (tf) {
          o.S.holdTo(tf, fightFn(o.g, d.g, t0, n % 2 === 0));
          d.S.holdTo(tf, fightFn(d.g, o.g, t0, n % 2 === 1));
          const L = fallStep(o.S, o.g, 0.6, 0.5);
          o.fell = L;
          lieTo(o.S, o.g, L, HOME); hideTo(o.S, RESET);
          d.S.holdTo(T.mordorBreaks, (s, I) => ({ pose: readyP(d.g, I.t) }));
        } else {
          o.S.holdTo(T.mordorBreaks - 1 + 0.25 * n, fightFn(o.g, d.g, t0, n % 2 === 0));
          d.S.holdTo(T.mordorBreaks - 1 + 0.25 * n, fightFn(d.g, o.g, t0, n % 2 === 1));
        }
      });
      // the back rank waits behind, cheering when the ships come (they take them for the Corsairs), dismayed at the
      // banner; at the break they all flee down the causeway
      osList.forEach((o, n) => {
        if (o.fell) { place(o.S, o.x, o.z, o.yaw); o.S.holdTo(CYC, (s, I) => ({ pose: standP(o.g, I.t) })); return; }
        const S = o.S, g = o.g;
        if (S.T < T.mordorBreaks) S.holdTo(T.mordorBreaks + 0.5 + 0.6 * n, (s, I) => {
          let p = readyP(g, I.t);
          const we = win(I.ct, T.ships.enemyCheers[0] + 0.5 * (n % 3), T.ships.enemyCheers[1], 1); if (we > 0) p = mix(p, g.f.anim.jeer(I.t), we);
          const wb = win(I.ct, T.ships.bannerUnfurled, T.ships.bannerUnfurled + 8, 1.5); if (wb > 0) { p.hx += 0.2 * wb; p.lean -= 0.05 * wb; }
          return { pose: p };
        });
        turnTo(S, g, yawTo(S.x, S.z, -10, 56), 0.9);
        flee(S, g, [[-25 + n * 1.1, 53 + (n % 3) * 1.6]], S.T, 3.3, LANES[(n * 3) % 8], 1);
        hideTo(S, RESET);
        place(S, o.x, o.z, o.yaw);
        S.holdTo(CYC, (s, I) => ({ pose: standP(g, I.t) }));
      });
      // the dwarves and Gondor's soldiers after the break: a cheer, then to the hillock to stand together at sunset
      const FOOT_MUSTER = (k, n) => { const a = (150 + 120 * (k + 0.5) / n) * PI / 180; return [HILL[0] + Math.sin(a) * 9.5, HILL[1] + Math.cos(a) * 9.5, a + PI]; };
      // (two rows on the hillock's north-west side, clear of the burnt engine; the first to leave the line, the one
      // nearest its south end, takes the farthest place)
      const dwSlot = (k) => { const a = (190 - 12 * Math.floor(k / 2)) * PI / 180, r = 9.5 + 2 * (k % 2); return [HILL[0] + Math.sin(a) * r, HILL[1] + Math.cos(a) * r, a + PI]; };
      DWL.slice().sort((a, b) => b.k - a.k).forEach((d, n) => {
        const { S, g } = d;
        const ms = dwSlot(n), oa = ms[2] - PI;
        const bk = [S.x - sfN[0] * 2, S.z - sfN[1] * 2], se = [SF1[0] + sfD[0] / sfL * 3.5 - sfN[0] * 1.5, SF1[1] + sfD[1] / sfL * 3.5 - sfN[1] * 1.5];
        const route = [bk, se, [-56, 62], [ms[0] + Math.sin(oa) * 4.5, ms[1] + Math.cos(oa) * 4.5], [ms[0], ms[1]]];
        const L1 = plen([[S.x, S.z], bk, se]), t0 = Math.max(T.mordorBreaks + 9.5, 536 + 2.8 * n - L1 / 1.25);
        S.holdTo(t0, (s, I) => ({ pose: mix(readyP(g, I.t), cheerP(g, I.t), win(I.ct, T.mordorBreaks + 1, T.mordorBreaks + 9, 1.2)) }));
        go(S, g, route, t0 + plen([[S.x, S.z]].concat(route)) / 1.25, { endYaw: ms[2] });
      });
      // =================================================================================================================
      // GC: the Grey Company and men of southern Gondor, ashore at the Harlond
      // =================================================================================================================
      const GCL = [];
      for (let i = 0; i < 5; i++) {
        const ranger = i < 4;
        const f = ranger ? HER.make(ctx, B, kit, RIG.GC, { kind: 'ranger', v: i % 4, token: true }) : mkGon('GC', 'soldier', 'spear', (i + 1) % 4);
        const S = new K.Script(0, 0, 0, (ranger ? 'ranger' : 'southMan') + i);
        const g = rec('GC', f, S, { kind: ranger ? 'ranger' : 'gondor', tag: ranger ? 'ranger' : 'gondorSoldier' });
        GCL.push({ g, S, f, i, ranger });
      }
      // the planks: siege.js's (ctx.ships.plankAt(i, t): top on the deck, bottom on the quay), or MT's berths
      const QY = MT.harlond.top;
      const plank = (i) => {
        const SH = ctx.ships;
        if (SH && typeof SH.plankAt === 'function') { const p = SH.plankAt(i, T.ships.landing + 10); if (p) return [[p.top.x, p.top.y, p.top.z], [p.bottom.x, p.bottom.y, p.bottom.z]]; }
        const b = MT.ships.berths[i], lx = Math.cos(b[2]), lz = -Math.sin(b[2]);
        return [[b[0] + lx * 1.4, QY + 0.5, b[1] + lz * 1.4], [b[0] + lx * 4.4, QY, b[1] + lz * 4.4]];
      };
      const PL = [plank(0), plank(1)];
      this.planks = PL;
      const arrive = (ctx.ships && ctx.ships.arriveAt) || [T.ships.landing, T.ships.landing + 1.6];
      const HL = MT.paths.landing;
      // the order they set off up from the quay (the first Ranger stays to fight), and their places on the hillock's
      // south side (the first up takes the farthest)
      // (integration: the soldier of Gondor on a lane of his own, and the order they cross to the hillock by lane, so
      // their ways don't cross while they wait for the King's company to pass)
      const GC_LANE = [-3.2, -5.6, -8.0, -10.4, -12.8], GC_GO = [0, 1, 2, 3, 4];
      const gcSlot = (k) => { const a = (-160 + 60 * k / 4) * PI / 180; return [HILL[0] + Math.sin(a) * 9.5, HILL[1] + Math.cos(a) * 9.5, a]; };
      GCL.forEach((d) => {
        const { S, g } = d, k = d.ranger ? d.i : d.i - 4, pl = PL[d.ranger ? 0 : 1];
        // (integration: 3 s later than first built, once the King and his company are off the quay's end)
        const tOn = arrive[d.ranger ? 0 : 1] + 6.2 + k * 2.6;
        // from the deck's edge (hidden in the ship until then: the bulwark covers the fade)
        place(S, pl[0][0], pl[0][2], yawTo(pl[0][0], pl[0][2], pl[1][0], pl[1][2]), pl[0][1]);
        hideTo(S, tOn);
        S.hold(0.6, (s, I) => ({ pose: standP(g, I.t), tag: { fade: SM(s / 0.6) } }));
        go(S, g, [[pl[1][0], pl[1][2], pl[1][1]]], S.T + 2.4, { a1: 0 });
        S.y = undefined;
        d.lat = GC_LANE[d.i];
        const via = (d.ranger ? [] : [[-105, 102.6]]).concat([[-97.6, 104.3], laneAt(d.lat, 8)]);
        go(S, g, via, S.T + plen([[S.x, S.z]].concat(via)) / 1.6 + 0.6, { a0: 0 });
      });
      // the Southron waiting on the first lane meets the first Ranger and falls; the other, dismayed at the banner, runs
      // back to the mûmakil before the Rangers reach him (he flees with the rest at the break)
      const quayHR = hrList.filter((o) => o.quay);
      quayHR.forEach((o) => {
        if (o.i === QUAY_FALLER) {
          const d = GCL[0], S = d.S, g = d.g, Q = o.quay, P0 = laneAt(d.lat, 14.3);
          go(S, g, [P0], Math.max(S.T + 2, 466), { endYaw: yawTo(P0[0], P0[1], Q[0], Q[1]), base: { run: 1 } });
          const hy = yawTo(Q[0], Q[1], P0[0], P0[1]), qy = o.qyaw;
          o.S.holdTo(S.T, (s, I) => ({ pose: readyP(o.g, I.t), yaw: lerpA(qy, hy, SM((I.ct - 461) / 1.2)) }));
          o.S.yaw = hy;
          const t0 = S.T + 0.3;
          S.holdTo(t0, (s, I) => ({ pose: readyP(g, I.t) }));
          o.S.holdTo(t0, (s, I) => ({ pose: readyP(o.g, I.t) }));
          S.holdTo(479, fightFn(g, o.g, t0, true));
          o.S.holdTo(479, fightFn(o.g, g, t0, false));
          const L = fallStep(o.S, o.g, 0, 0.45);
          lieTo(o.S, o.g, L, HOME); hideTo(o.S, RESET);
          // he waits, watching, until the others are up, then goes round him
          S.holdTo(484, (s, I) => ({ pose: readyP(g, I.t) }));
          d.past = laneAt(d.lat + 1.7, 17.5);
        } else {
          const S = o.S, g = o.g;
          turnTo(S, g, yawTo(S.x, S.z, -62, 108), 0.9);
          const Pm = [-66, 108];
          go(S, g, [[-70, 98], Pm], S.T + 12, { base: { run: 1, flee: 1 }, endYaw: yawTo(Pm[0], Pm[1], -30, 112) });
          o.mum = Pm;
        }
      });
      // the Haradrim round the mûmakil: ready as the Riders pass, cheering the ships, dismayed at the banner; at the break
      // they flee east (by the herd's east side, away from the Riders' corridor), beyond the Rammas
      hrList.forEach((o) => {
        if (!o.mum) return;
        const { S, g, i } = o;
        S.holdTo(T.mordorBreaks + 2 + 0.6 * i, (s, I) => {
          let p = readyP(g, I.t);
          const we = win(I.ct, T.ships.enemyCheers[0], T.ships.enemyCheers[1] + 1, 1); if (we > 0) p = mix(p, g.f.anim.cheer(I.t), we);
          const wb = win(I.ct, T.ships.bannerUnfurled, T.ships.bannerUnfurled + 8, 1.5); if (wb > 0) { p.hx += 0.2 * wb; p.lean -= 0.05 * wb; }
          return { pose: p };
        });
        const mm = MUM.reduce((a, b) => (Math.hypot(b[0] - o.mum[0], b[1] - o.mum[1]) < Math.hypot(a[0] - o.mum[0], a[1] - o.mum[1]) ? b : a));
        const aw = [o.mum[0] - mm[0], o.mum[1] - mm[1]], al = Math.hypot(aw[0], aw[1]) || 1;
        const p1 = [o.mum[0] + aw[0] / al * 3, o.mum[1] + aw[1] / al * 3];
        const route = i === 6 ? [p1, [-74.5, 123], [-68, 140], [-50, 160], [-24 + i, 182], [-10 + i, 206]] : [p1, [-38 + i, 134 + i], [-32 + i, 150], [-24 + i, 182], [-10 + i, 206]];
        const L = plen([[S.x, S.z]].concat(route));
        go(S, g, route, S.T + L / 3.0 + 0.8, { base: { run: 1, flee: 1 }, a1: 0.4, fade: (s, d, LL) => 1 - SM((d - (LL - 5)) / 5) });
      });

      // up from the river on their lanes beside Aragorn's way (MT.paths.landing), one after another at a walk, and round
      // the hillock's south side to their places; watching the meeting; a cheer at the break
      GCL.forEach((d) => {
        const { S, g } = d;
        const k = GC_GO[d.i] === 99 ? 3 : GC_GO[d.i], slot = gcSlot(k), oa = slot[2];
        const tL = d.i === 0 ? 490 : 466 + 2.1 * k;
        if (S.T < tL) S.holdTo(tL, (s, I) => ({ pose: readyP(g, I.t) }));
        const up = [];
        if (d.past) up.push(d.past);
        for (const dd of [16, 24, 30]) { const q = laneAt(d.lat, dd); if (!d.past || dd > 18) up.push(q); }
        // (integration: they wait at the top of their lanes until the King's company has gone up past them to the
        // hillock (505.5) and the Riders have gone by to their muster, then cross behind to their places on its south side)
        go(S, g, up, S.T + plen([[S.x, S.z]].concat(up)) / 1.3, { endYaw: yawTo(up[up.length - 1][0], up[up.length - 1][1], MT.meet[0], MT.meet[1]) });
        if (S.T < 512.5 + 1.3 * k) S.holdTo(512.5 + 1.3 * k, (s, I) => ({ pose: readyP(g, I.t) }));
        const hill = [[HILL[0] + Math.sin(oa) * 13.5, HILL[1] + Math.cos(oa) * 13.5], [slot[0], slot[1]]];
        go(S, g, hill, S.T + plen([[S.x, S.z]].concat(hill)) / 1.5, { endYaw: oa + PI });
        if (S.T < T.aragornEomerMeet + 5) S.holdTo(T.aragornEomerMeet + 5, (s, I) => ({ pose: look(readyP(g, I.t), slot[0], slot[1], oa + PI, MT.meet[0], MT.meet[1], 0.8) }));
        S.holdTo(T.mordorBreaks + 6 + 0.3 * k, (s, I) => ({ pose: mix(lifeP(g, I.t), cheerP(g, I.t), win(I.ct, T.mordorBreaks + 1, T.mordorBreaks + 9, 1.2)) }));
      });

      // =================================================================================================================
      // SK: two knights of Dol Amroth, out after the foot to the south line's flank, back into the city at 470
      // =================================================================================================================
      const KN = [];
      for (let i = 0; i < 2; i++) {
        const h = HOR.make(kit, RIG.SK, { livery: 'dolAmroth' });
        const f = GON.make(ctx, B, kit, RIG.SK, { kind: 'swanKnight', v: i + 1 });
        const HS = new K.Script(DPATH[0][0], DPATH[0][1], PI, 'knightHorse' + i), RS = new K.Script(0, 0, 0, 'knight' + i);
        const hg = rec('SK', h, HS, { kind: 'horse', tag: 'swanKnight', horse: true });
        const rg = rec('SK', f, RS, { kind: 'knight', tag: 'swanKnight', rider: true });
        hg.riderRec = rg; rg.horseRec = hg;
        KN.push({ h, f, HS, RS, hg, rg, i, modes: [] });
      }
      const KSTAND = [[-22, 29.5], [-18.5, 27.5]];
      KN.forEach((R) => {
        const S = R.HS, i = R.i, st = KSTAND[i];
        hideTo(S, 397 + i * 2.6);
        S.hold(1.0, (s, I) => ({ pose: HOR.anim.stand(I.t, R.h.seed), tag: { fade: SM(s), amt: 0 } }));
        const route = DPATH.slice(1, 4).concat([[-5, 9], [-7.2, 18], [-8.3, 26.5], st]);
        // at a walk behind the foot until their ways part outside the gate, then at a trot
        const r1 = route.slice(0, 5), r2 = route.slice(5);
        go(S, R.hg, r1, S.T + plen([[S.x, S.z]].concat(r1)) / 1.7, { fig: R.h.gaits.walk, a0: 2, a1: 0 });
        go(S, R.hg, r2, S.T + plen([[S.x, S.z]].concat(r2)) / 2.8, { fig: R.h.gaits.trot, a0: 0, a1: 3, endYaw: yawTo(st[0], st[1], -40, 40) });
        R.modes.push({ a: S.T, b: 470, kind: 'look', tx: -40, tz: 40 });
        S.holdTo(470 + (1 - i) * 4, (s, I) => ({ pose: HOR.anim.stand(I.t, R.h.seed), tag: { amt: 0 } }));
        // back to the city, the way they came, and in through the broken gate
        const back = route.slice(0, -1).reverse().concat([DPATH[0]]);
        go(S, R.hg, back, S.T + plen([[S.x, S.z]].concat(back)) / 2.9, { fig: R.h.gaits.trot, a0: 2, a1: 0.5, fade: (s, d, L) => 1 - SM((d - (L - 3)) / 3) });
        hideTo(S, CYC);
        R.RS.holdTo(CYC, (s, I) => ({ pose: knightPose(R, I), tag: { seated: 1 } }));
      });
      function knightPose(R, I) {
        const ct = I.ct, h = R.hg.st, tg = (h && h.tag) || {}, v = tg.v || 0;
        let p = P(KP.ride);
        p.y += (v > 1.9 ? 0.014 : 0.006) * Math.sin(2 * (tg.ph || 0) + 0.6);
        p.lean += v > 1.9 ? 0.06 : 0.02;
        p = M.life(I.t, R.f.seed, p, false);
        for (const md of R.modes) {
          const w = win(ct, md.a, md.b, 1.2);
          if (w <= 0) continue;
          if (md.kind === 'bow' || md.kind === 'look') { const rt = R.h.root; look(p, rt.position.x, rt.position.z, rt.rotation.y, md.tx, md.tz, w); if (md.kind === 'bow') p.hx += 0.3 * w; }
        }
        return p;
      }
      this.KN = KN;

      // ---------- everyone's last steps: back in place for the Darkness, under the final smoke ----------
      const backHome = (S, g) => {
        if (S.T < HOME) S.holdTo(HOME, (s, I) => ({ pose: standP(g, I.t) }));
        S.hold(1.0, (s, I) => ({ pose: standP(g, I.t), tag: { fade: 1 - SM(s) } }));
        hideTo(S, CYC);
      };
      DWL.forEach((d) => backHome(d.S, d.g));
      GCL.forEach((d) => backHome(d.S, d.g));
      hrList.forEach((o) => {
        const { S, g } = o;
        if (S.T < RESET) hideTo(S, RESET);
        place(S, o.x, o.z, HRY0);
        S.holdTo(CYC, (s, I) => ({ pose: lifeP(g, I.t) }));
      });

      // ---------- bake ----------
      let tris = 0;
      for (const k of RK) { B.finish(RIG[k], ctx.root); RIG[k].mesh.visible = false; tris += RIG[k].tris; }
      this.tris = tris;
      this.triBy = {}; for (const k of RK) this.triBy[k] = RIG[k].tris;
      for (const g of recs) {
        g.f.floor = (x, z) => sY(x, z);
        g.shadow = g.kind === 'knight' ? null : ctx.blob((g.rider ? 0.42 : g.f.shadowR || 0.4) * 0.95);
        g.home = g.f.root.parent;
        if (Math.abs(g.S.T - CYC) > 0.01) warn.push(g.S.name + ' ends at ' + g.S.T.toFixed(2));
      }
      // ---------- labels and tap moments ----------
      const tagPos = (g) => () => {
        if (g.hidden || g.lying) return null;
        if (g.horse && g.riderRec && !g.riderRec.hidden && !g.riderRec.off) return g.riderRec.f.headTop();
        return g.f.headTop();
      };
      for (const g of recs) {
        if (g.rider) continue;          // a Rider is tapped through his horse (the label sits on him)
        ctx.tag(g.tag, tagPos(g), { onTap: (now) => { if (g.lying) return; g.tapAt = now; if (g.riderRec) g.riderRec.tapAt = now; } });
      }
      // ---------- published ----------
      const looseAt = (i) => {
        const v = T.volleys[i];
        if (!v) return [];
        const out = [];
        const list = v.side === 'orc' ? recs.filter((g) => g.bow) : GW.filter((g) => g.f.role === 'archer');
        for (const g of list) {
          const st = g.S.sample(v.t, { t: v.t, ct: v.t, n: 0 });
          if (st.hide || st.pitch < -0.3) continue;
          const y = st.y !== undefined && st.y !== null ? st.y : sY(st.x, st.z);
          out.push([st.x + Math.sin(st.yaw) * 0.5, y + 1.45, st.z + Math.cos(st.yaw) * 0.5]);
        }
        return out;
      };
      ctx.armies = { looseAt, volleyFalls, fallen: fallen.map((L) => ({ t: L.t, x: L.fx, z: L.fz, yaw: L.fy, y: L.y, mid: L.mid, who: L.g.S.name })), check: (step, from, to) => this.check(ctx, step, from, to) };
      this.fallenL = fallen;
      for (const w of warn) console.warn('armies: ' + w);
      this.warn = warn;
      window.__armies = this;
    },

    // ---------------------------------------------------------------------------------------------------------------
    // The check over the whole cycle: anyone closer than 0.5 m to anyone (0.35 m to a lying body), horses as two
    // points along their length (1.1 m to another horse, 0.75 m to a man, 1.0 m to a body), anyone of ours in the way
    // of the others' set pieces (Grond, its beasts and trolls, the Witch-king's roads, the gate's debris, the fell beast,
    // the king's place, the mûmakil, the meeting, the engines and tents), in a lit fire trench, or in the river.
    // Returns a list of strings (ctx.armies.check()).
    check(ctx, step, from, to) {
      step = step || 0.25; from = from || 0; to = to || 600;
      const out = [], I = { t: 0, ct: 0, n: 0 }, recs = this.recs, MT = ctx.MT, T = MT.times, SG = ctx.siege || {};
      const seen = new Map();
      const note = (key, msg, ct) => { const last = seen.get(key); if (last === undefined || ct - last > 3) out.push(msg + ' at ' + ct.toFixed(1)); seen.set(key, ct); };
      const GL = MT.grond.length, gq = {};
      const boxes = [];
      if (SG.engines) for (const E of SG.engines) boxes.push({ x: E.x, z: E.z, hx: 3.6, hz: 8.8, yaw: E.yaw, name: 'engine' });
      if (SG.camp && SG.camp.tents) for (const t of SG.camp.tents) boxes.push({ x: t.x, z: t.z, hx: t.hx, hz: t.hz, yaw: t.yaw, name: 'tent' });
      const inBox = (b, x, z, m) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); const lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < b.hx + m && Math.abs(lz) < b.hz + m; };
      const ext = (ct) => {
        const L = [];
        const hz = ctx.grond ? ctx.grond.at(ct, gq).z : MT.grond.path[0][1];
        if (ct < T.reset) for (let d = 0; d <= GL; d += 3) L.push({ x: 0, z: hz + d, r: 3.0, name: 'Grond' });
        if (ct < T.grond.unhitch[0]) { for (let d = 3; d <= 9; d += 3) L.push({ x: 0, z: hz - d, r: 2.2, name: 'Grond beasts' }); }
        else if (ct < T.reset) for (const p of MT.grond.beastsPark) L.push({ x: p[0], z: p[1], r: 3.0, name: 'beasts park' });
        if (ct > T.grond.arrive && ct < T.reset) for (const p of MT.grond.trolls) L.push({ x: p[0], z: p[1] + (hz - MT.grond.rest), r: 1.6, name: 'troll' });
        const wkr = (pts, a, b) => { if (ct < a || ct > b) return; const u = (ct - a) / (b - a), o = {}; ctx.routeAt(pts, ctx.routeLen(pts) * u, o); L.push({ x: o.x, z: o.z, r: 1.6, name: 'Witch-king' }); };
        wkr(MT.paths.witchKing, T.witchKing.rideIn[0], T.witchKing.rideIn[1]);
        wkr(MT.paths.witchKingAway, T.witchKing.away[0], T.witchKing.away[1]);
        if (ct >= T.grond.leave && ct < T.witchKing.rideIn[0]) L.push({ x: MT.witchKing.behind[0], z: Math.max(MT.witchKing.behind[1], hz + GL + 3), r: 1.6, name: 'Witch-king' });
        if (ct > T.theodenFalls - 3 && ct < T.reset) { L.push({ x: MT.theodenFall[0], z: MT.theodenFall[1], r: 2.5, name: 'Théoden' }); L.push({ x: MT.snowmane[0], z: MT.snowmane[1], r: 2.5, name: 'Snowmane' }); }
        if (ct > T.fellBeastSwoop.land - 2 && ct < T.reset) L.push({ x: MT.fellBeast[0], z: MT.fellBeast[1], r: 7, name: 'fell beast' });
        if (ct > T.eowyn.stands - 3 && ct < T.reset) { L.push({ x: MT.eowyn[0], z: MT.eowyn[1], r: 1.5, name: 'Éowyn' }); L.push({ x: MT.merry[0], z: MT.merry[1], r: 1.5, name: 'Merry' }); }
        if (ct > 300 && ct < T.theodenFalls) L.push({ x: MT.serpent[0], z: MT.serpent[1], r: 2.5, name: 'the serpent' });
        if (ct > T.mumakil.stand[0] && ct < T.mumakil.stand[1]) for (const m of MT.mumakil) L.push({ x: m[0], z: m[1], r: 6, name: 'mûmak' });
        if (ct > T.eomerToHill[0] && ct < T.reset) L.push({ x: MT.meet[0], z: MT.meet[1], r: 2.5, name: 'Aragorn and Éomer' });
        return L;
      };
      const trenchLit = (ct) => ct < T.trenchesDie[1] - 10 || ct > T.trenchesRelit[0];
      const deb = (ctx.city && ctx.city.gateDebris) || [];
      for (let ct = from; ct < to; ct += step) {
        I.t = ct; I.ct = ct;
        const pts = [];
        for (const g of recs) {
          if (g.rider) continue;
          const st = g.S.sample(ct, I);
          if (st.hide || (st.tag && st.tag.fade !== undefined && st.tag.fade < 0.3)) continue;
          if (g.horse) {
            for (const k of [0.75, -0.65]) pts.push({ g, x: st.x + Math.sin(st.yaw) * k, z: st.z + Math.cos(st.yaw) * k, y: null, horse: true, lying: false });
            g.st = st;
            continue;
          }
          const lying = st.pitch < -0.6, y = st.y !== undefined && st.y !== null ? st.y : null;
          if (lying) for (const k of [0.3, 0.9, 1.5]) pts.push({ g, x: st.x - Math.sin(st.yaw) * k, z: st.z - Math.cos(st.yaw) * k, y, lying: true });
          else pts.push({ g, x: st.x, z: st.z, y, lying: false });
        }
        for (const g of recs) {
          if (!g.rider || g.offFrom === undefined || ct < g.offFrom || ct > g.offTo) continue;
          const st = g.S.sample(ct, I);
          for (const k of [0.3, 0.9, 1.5]) pts.push({ g, x: st.x - Math.sin(st.yaw) * k, z: st.z - Math.cos(st.yaw) * k, y: null, lying: true });
        }
        for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) {
          const p = pts[a], q = pts[b];
          if (p.g === q.g || p.g.riderRec === q.g || q.g.riderRec === p.g) continue;
          if ((p.y === null) !== (q.y === null)) continue;
          if (p.y !== null && Math.abs(p.y - q.y) > 1.2) continue;
          if (p.lying && q.lying) continue;
          const lim = p.horse && q.horse ? 1.1 : p.horse || q.horse ? (p.lying || q.lying ? 1.0 : 0.75) : p.lying || q.lying ? 0.35 : 0.5;
          const d = Math.hypot(p.x - q.x, p.z - q.z);
          if (d < lim) { const key = [p.g.S.name, q.g.S.name].sort().join('/'); note(key, key + ' ' + d.toFixed(2) + ' m' + (p.lying || q.lying ? ' (a body)' : '') + (p.horse || q.horse ? ' (a horse)' : ''), ct); }
        }
        const E = ext(ct);
        for (const p of pts) {
          if (p.y !== null) continue;
          for (const e of E) {
            const d = Math.hypot(p.x - e.x, p.z - e.z), lim = e.r + (p.horse ? 0.8 : 0.4);
            if (d < lim) note(e.name + p.g.S.name, e.name + ' / ' + p.g.S.name + ' ' + d.toFixed(2) + ' m', ct);
          }
          for (const bx of boxes) if (inBox(bx, p.x, p.z, p.horse ? 0.5 : 0.3)) note(bx.name + bx.x + p.g.S.name, bx.name + ' (' + bx.x.toFixed(0) + ', ' + bx.z.toFixed(0) + ') / ' + p.g.S.name, ct);
          if (ct >= T.gateBurst[0] && ct < T.reset) for (const D of deb) if (p.x > D.x0 - 0.3 && p.x < D.x1 + 0.3 && p.z > D.z0 - 0.3 && p.z < D.z1 + 0.3) note('debris' + p.g.S.name, 'gate debris / ' + p.g.S.name, ct);
          if (!p.lying && trenchLit(ct) && MT.trenchAt(p.x, p.z) > 0.2) note('trench ' + p.g.S.name, 'trench: ' + p.g.S.name + ' (' + p.x.toFixed(1) + ', ' + p.z.toFixed(1) + ')', ct);
          if (ctx.surfaceY(p.x, p.z) < ctx.WATER.level + 0.4) note('water ' + p.g.S.name, 'river: ' + p.g.S.name + ' (' + p.x.toFixed(1) + ', ' + p.z.toFixed(1) + ')', ct);
        }
      }
      return out;
    },

    update(t, dt, ctx) {
      if (!this.recs) return;
      const ct = ctx.cycle.t, I = this.I, K = ctx.figureKit, M = window.Motion, sY = ctx.surfaceY, CH = window.CHARACTERS;
      I.t = t; I.ct = ct; I.n = ctx.cycle.n;
      const vis = this._vis || (this._vis = {});
      for (const k in this.RIG) vis[k] = false;
      if (!this._rb) { this._rb = {}; for (const k in this.RIG) this._rb[k] = new ctx.THREE.Box3(); }
      const RB = this._rb;
      for (const k in RB) RB[k].makeEmpty();
      const recs = this.recs;
      // the horses first (the Riders and knights sit on them)
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < recs.length; i++) {
        const g = recs[i], f = g.f;
        if ((pass === 0) !== !!g.horse) continue;
        if (g.rider) {
          const h = g.horseRec, st = g.S.sample(ct, I), off = st.tag && st.tag.off;
          g.off = !!off;
          if (!off && h.hidden) { if (!g.hidden) { if (f.root.parent !== g.home) g.home.add(f.root); f.root.scale.setScalar(1e-4); if (g.shadow) g.shadow.hide(); g.hidden = true; } continue; }
          g.hidden = false; vis[g.k] = true;
          if (off) {
            if (f.root.parent !== g.home) g.home.add(f.root);
            f.set(st);
            g.lying = st.pitch < -0.6;
            f.eyes.scale.y = g.lying ? 0.1 : M.blink(t, g.seed);
            const p = f.root.position;
            if (g.shadow) { if (g.lying) g.shadow.set(p.x - Math.sin(st.yaw) * 0.8, sY(p.x, p.z), p.z - Math.cos(st.yaw) * 0.8, 1.5); else g.shadow.set(p.x, sY(p.x, p.z), p.z); }
            RB[g.k].expandByPoint(p);
            continue;
          }
          g.lying = false;
          RB[g.k].expandByPoint(h.f.root.position);
          const seat = h.f.seat;
          if (f.root.parent !== seat) seat.add(f.root);
          const ry = g.kind === 'knight' ? CH.gondor.ride.rootY : (this._rRY || (this._rRY = CH.rohan.ride('rider').rootY));
          f.root.position.set(0, ry - 1.35, 0); f.root.rotation.set(0, 0, 0); f.root.scale.setScalar(1);
          let pose = st.pose;
          const tk = t - g.tapAt;
          if (tk >= 0 && tk < 3 && (!h.st || !h.st.tag || (h.st.tag.v || 0) < 1.5)) {
            const w = M.win(tk, 0, 2.9, 0.5);
            pose = g.kind === 'knight' ? K.mix(pose, CH.gondor.ANIM.knight.salute(Math.min(1, tk / 3), g.seed, CH.gondor.POSES.knight.ride), w)
              : K.mix(pose, CH.rohan.anim.tap(Math.min(1, tk / 2.6), CH.rohan.poses.ride), w);
          }
          if (g.kind === 'rider') f.t = ct;
          seat.updateWorldMatrix(true, false);
          f.pose(f.follow(pose));
          f.eyes.scale.y = M.blink(t, g.seed);
          if (g.shadow) g.shadow.hide();
          continue;
        }
        const st = g.S.sample(ct, I);
        g.st = st;
        if (st.hide) {
          if (!g.hidden) { f.set(st); if (g.shadow) g.shadow.hide(); g.hidden = true; }
          continue;
        }
        g.hidden = false; vis[g.k] = true;
        g.lying = st.pitch < -0.6;
        const tg = st.tag;
        // a tap moment, laid over the timeline (only while he's standing still)
        const tk = t - g.tapAt;
        if (tk >= 0 && tk < 3.2 && !g.lying && (!tg || !tg.mv || (tg.amt || 0) < 0.15)) {
          let q = null, dur = 2.6;
          if (g.kind === 'orc') { q = f.anim.shake(Math.min(1, tk / 2.4)); dur = 2.4; }
          else if (g.kind === 'gondor') { q = f.anim.salute(Math.min(1, tk / 3)); dur = 3; }
          else if (g.kind === 'harad') q = f.anim.cheer(t);
          else if (g.kind === 'dwarf') { q = f.anim.thump(Math.min(1, tk / 2.4)); dur = 2.4; }
          else if (g.kind === 'ranger') { q = f.anim.tap(Math.min(1, tk / 3)); dur = 3; }
          else if (g.horse) { q = CH.horse.anim.tap(Math.min(1, tk / 3), g.seed, st.pose); dur = 3; }
          if (q) st.pose = K.mix(st.pose, q, M.win(tk, 0, dur, 0.5));
        }
        if (g.horse) f.reinsDown = tg && tg.reinsDown !== undefined ? tg.reinsDown : 0;
        f.set(st);
        const fade = tg && tg.fade !== undefined ? tg.fade : 1;
        if (fade < 1) f.root.scale.setScalar(Math.max(1e-4, fade));
        if (f.eyes) f.eyes.scale.y = g.lying ? 0.1 : M.blink(t, g.seed);
        const p = f.root.position;
        RB[g.k].expandByPoint(p);
        if (g.shadow) {
          const gy = st.y !== undefined && st.y !== null ? st.y : sY(p.x, p.z);
          if (fade < 0.05) g.shadow.hide();
          else if (g.lying) g.shadow.set(p.x - Math.sin(st.yaw) * 0.8, gy, p.z - Math.cos(st.yaw) * 0.8, 1.5);
          else g.shadow.set(p.x, gy, p.z, g.horse ? 1.25 * fade : fade);
        }
      }
      // rigs with nobody on stage aren't drawn, nor rigs whose people are all out of the camera's view
      {
        const cam = ctx.camera, fr = this._fr || (this._fr = new ctx.THREE.Frustum()), pm = this._pm || (this._pm = new ctx.THREE.Matrix4());
        const mi = this._mi || (this._mi = new ctx.THREE.Matrix4()), sph = this._sph || (this._sph = new ctx.THREE.Sphere());
        cam.updateMatrixWorld();
        pm.multiplyMatrices(cam.projectionMatrix, mi.copy(cam.matrixWorld).invert());
        fr.setFromProjectionMatrix(pm);
        for (const k in this.RIG) {
          if (!vis[k] || RB[k].isEmpty()) continue;
          RB[k].getBoundingSphere(sph);
          sph.radius += 3.5; sph.center.y += 1.2;
          if (!fr.intersectsSphere(sph)) vis[k] = false;
        }
      }
      for (const k in this.RIG) this.RIG[k].mesh.visible = !!vis[k];
    },
  });
})();
