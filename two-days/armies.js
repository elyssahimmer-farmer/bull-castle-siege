// armies.js: the massed soldiers of the two-day siege (DESIGN.md 6, 9, "Gentle handling"; decisions 5, 8, 12, 14, 15,
// 17-22; research 4c, 4d, 6c, 6e, 17). Every one is a token of an approved character (CHARACTERS.siegeSoldier, token:
// true; the gunners, ram crew and carriers are the spear token without its shield, recoloured as gunner.js), on seven
// rigs, one draw each, baked once with Blocky.finish; a rig is drawn only while someone on it is on stage.
//   LA  Lion archers (8): behind the gun line at dawn, out to the pavises 14-28, a sheaf planted, a volley at every Lion
//       volley of day one (nock, draw high, loose at its t), crouched as the Bull arrows land; two fall (82.5, 108.5)
//       and are helped up at dusk. Home to the tents in the dark, out again on day two's dawn, back to the pavises by
//       413, the volleys of 418-450 and the waves of 457-503 (west half, east half, the column's archers on the
//       shore), the stand-off line, the march away, gone under the final mist, back at the muster by 600.
//   BW  Bull archers (6) on the towers, the curtain and the barbican roof, and the five Bull gunners: duck as Lion
//       arrows land, shoot at every Bull volley (waves on day two), step away from any crenel a stone is about to hit
//       (SIEGE.times.treb), four drop back behind the parapet when a volley has falls; at dusk two are helped up. At
//       night two watchmen walk the curtain and the barbican roof with torches, two hold torches by the tower patch;
//       the rest go down the stairs (hatches, tower doors) and come back at dawn. Cheers at the triumph.
//   LW  three Lion gunner tokens at the guns people.js doesn't man (ctx.people.lionGuns), each shot of gunShots; the
//       two spare carriers who fall to the causeway volleys of 430 and 446. (The ram men are people.js's.)
//   LS  Lion spearmen (10): day one's shield wall (march 160-171 under two Bull volleys that fell three, the shields
//       lock on the bridge at 172.5, three fall each side, pushed back 196-204, the call at 205, back behind the
//       pavises); at dusk they and the archers carry or help up their own; home in the dark. Day two they are the
//       column's first two squadrons (SIEGE.times.column, 40 and 50 m behind the head), work round the huts, march to
//       the south bank (SIEGE.assault), make the shield wall at the bridge foot (clash2), pull back to the stand-off line,
//       and march away.
//   LCA the column's archers (5): the second and third squadrons, straight on to the west line, shoot in waves.
//   BS  Bull spearmen (8): out of the barbican at 157 onto the bridge, the push, three fall, in at 206; out at dusk to
//       help up or carry their own (in by 246); out again at 510 for the clash at the bridge foot; two fall; the chase
//       to the camp's edge at 566, cheering, gone under the mist.
//   CC  causeway carriers (8): the Lion night watch round the camp's night fires (sitting and standing, up at the
//       shout), then the fascines, the earth baskets and the plank sections at exactly ctx.causeway's per-bundle times
//       and stands (scheduled below), home to the tents by 495.
// The fallen lie still on their backs, eyes shut, shields over the chest (archers: on the back), nothing in them;
// nobody is struck once down; day two's lie where they fell until the final mist. Everyone is in their day-one morning
// place at 0 and 600. Every figure has its own FigureKit.Script that fills the 600 s exactly.
// Published: ctx.armies = { lionLoose, bullLoose (bows at the loose, for siegeworks.js's arrows), looseAt(i) (who shoots
// volley i), volleyFalls ({ [volley index]: [[x, z], ...] } where its fallen lie), fallen (every fall: { t, lie, x, z,
// yaw, side, kind, y, until }), lionGunsManned, check() }.
// Tags: lionArchers, bullArchers, lionSpears, bullSpears, gunner, bullGunner, column (the column while it marches
// in), causeway (the carriers), camp (the night watch). Taps (only while idle): an archer plants a sheaf, a spearman
// lifts his shield in a cheer, a Bull archer raises his bow, a gunner or worker waves.
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, CYC = 600;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const SM = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const hsh = (a, b) => { const h = Math.sin(a * 127.1 + (b || 0) * 311.7 + 0.37) * 43758.5453; return h - Math.floor(h); };
  const win = (s, a, b, e) => SM((s - a) / e) * (1 - SM((s - (b - e)) / e));
  const wrapA = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
  const yawTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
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
      const K = ctx.figureKit, B = ctx.Blocky, kit = ctx.kit, CH = window.CHARACTERS || {}, SS = CH.siegeSoldier;
      if (!SS) { console.warn('armies: no siegeSoldier character'); return; }
      const THREE = ctx.THREE, S0 = ctx.SIEGE, T = S0.times, spots = ctx.spots, sY = ctx.surfaceY, gY = ctx.groundY;
      const P = K.P, mix = K.mix, AR = SS.poses.archer, SP = SS.poses.spear, M = window.Motion;
      const figs = [];
      this.figs = figs;
      this.I = { t: 0, ct: 0, n: 0 };
      const NOW = this.NOW = { ct: 0 };
      const warn = [];
      this.warn = warn;

      // ---------- what the other plug-ins publish (read lazily: they may load in any order or not at all) ----------
      const SG = () => ctx.siege || {};
      const BF = T.bridgeFight, DP = T.duskPause, RD1 = T.ramDay1, RD2 = T.ramDay2, CW = T.causeway;
      // the ram's shed (its centre and yaw; siegeworks.js's ram.at when it's there, else the same rules from SIEGE)
      const ezR1 = M.ease(S0.lengths.ramPath, RD1.arrive - RD1.leave), ezRB = M.ease(S0.lengths.ramBack, RD1.dragBack[1] - RD1.dragBack[0]);
      const ezR2 = M.ease(S0.lengths.ramDay2, RD2.atWall - RD2.leave);
      const RT = { x: 0, z: 0, yaw: 0 };
      function ramOwn(ct, out) {
        if (ct < RD1.leave || ct >= T.mistFull[0] + 2) { ctx.routeAt(S0.ramPath, 0, out); out.yaw = PI; }
        else if (ct < RD1.dragBack[0]) { ctx.routeAt(S0.ramPath, ezR1(ct - RD1.leave)[0], out); out.yaw = PI; }
        else if (ct < RD1.dragBack[1]) { ctx.routeAt(S0.paths.ramBack, ezRB(ct - RD1.dragBack[0])[0], out); out.yaw += PI; }
        else if (ct < RD2.leave) { out.x = S0.ramPark[0]; out.z = S0.ramPark[1]; out.yaw = S0.ramParkYaw; }
        else { ctx.routeAt(S0.paths.ramDay2, ezR2(ct - RD2.leave)[0], out); out.yaw = PI; }
        return out;
      }
      let ramOK = null;
      const ramAt = (ct, out) => {
        const R = SG().ram;
        if (ramOK === null && R && typeof R.at === 'function') { const q = R.at(125, {}); ramOK = isFinite(q.x) && Math.abs(wrapA(q.yaw - PI)) < 0.8; }
        return ramOK ? R.at(ct, out) : ramOwn(ct, out);
      };
      // the causeway (newworks.js: each bundle's t0, t, stand and from; the basket-loads; the plank sections)
      const cwData = () => (ctx.causeway && ctx.causeway.bundles && ctx.causeway.bundles.length === CW.bundles.length ? ctx.causeway : null);
      const nightFires = () => (SG().camp && SG().camp.nightFires) || [[-3.5, 66], [26.5, 73]];

      // ---------- rigs and figures ----------
      const RIG = {};
      for (const k of ['LA', 'BW', 'LW', 'LS', 'LCA', 'BS', 'CC', 'FLA', 'FB', 'RG', 'RH', 'RL']) RIG[k] = kit.makeRig();
      this.RIG = RIG;
      const mkSoldier = (k, side, role, v, melee) => {
        const f = SS.make(ctx, B, kit, RIG[k], { side, role, v, melee: !!melee, token: true });
        f.root.rotation.order = 'YXZ';      // so a fall tips over about the figure's own sideways axis, whatever its yaw
        return f;
      };
      // a worker token: the spear token without its shield; a gunner keeps the spear as his rammer-sponge, recoloured
      // to gunner.js's blue and buff (Lion) or red and white (Bull); the ram crew and carriers have empty hands
      const GUNC = {
        lion: { top: 0xc9b282, apron: 0x7a5232, sleeve: 0x2f4f9a, cap: 0x23396e, capRim: 0x1c2e58, hose: 0x5e5048, pole: 0x9a7a52, sponge: 0xe4dac2 },
        bull: { top: 0xefe9dc, apron: 0xefe9dc, sleeve: 0xb5322a, cap: 0x9a2a24, capRim: 0x7a201c, hose: 0x6e5a44, pole: 0x9a7a52, sponge: 0xe4dac2 },
        work: { top: 0xb89a74, apron: 0x8a6a48, sleeve: 0x2f4f9a, cap: 0x7a5a3a, capRim: 0x5e4630, hose: 0x6e5a44, pole: 0x9a7a52, sponge: 0xe4dac2 },
      };
      function mkWorker(k, side, kind, v) {
        const f = mkSoldier(k, side, 'spear', v);
        const pcs = RIG[k].pieces, a = f.range[0];
        let si = -1;
        for (let i = a; i < pcs.length; i++) if (pcs[i].color.getHex() === SS.COL.spear) { si = i; break; }
        if (si >= 0) { pcs.splice(si + 2, pcs.length - (si + 2)); if (kind !== 'gunner') pcs.splice(si, 2); f.range[1] = pcs.length; }
        const G = kind === 'gunner' ? GUNC[side] : kind === 'worker' ? GUNC.work : null;
        if (G) for (let i = a; i < pcs.length; i++) {
          const pc = pcs[i], h = pc.color.getHex();
          if (h === SS.COL.mail) pc.color.setHex(pc.nd === f.torso ? G.top : pc.nd === f.skirt ? G.apron : G.sleeve);
          else if (h === SS.COL.steel) pc.color.setHex(pc.nd === f.head ? G.cap : G.sponge);
          else if (h === SS.COL.steelShade) pc.color.setHex(G.capRim);
          else if (h === SS.COL.spear) pc.color.setHex(G.pole);
          else if (h === SS.COL.wraps) pc.color.setHex(G.hose);
        }
        f.worker = true;
        return f;
      }
      // ---------- props: pivots of their own on a rig, placed each frame (hidden only after the bake: a pivot
      // scaled before it would bake that scale into its bind pose) ----------
      const HIDE_AFTER = [];
      const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
      function sheafProp(k, seed) {
        const rig = RIG[k], nd = rig.node(null, 0, 0, 0);
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26 + seed, r = 0.035, tx = Math.cos(a) * 0.1, tz = Math.sin(a) * 0.1;
          rig.limb(nd, V3(Math.cos(a) * r, -0.04, Math.sin(a) * r), V3(tx, 0.62, tz), 0.012, 0.012, SS.COL.shaft, 3, true);
        }
        rig.piece(nd, new THREE.CylinderGeometry(0.13, 0.09, 0.13, 5, 1, true), SS.COL.fletch, 0, 0.56, 0);
        HIDE_AFTER.push(nd);
        return nd;
      }
      // a fascine (brushwood bundle) lying along local z, as newworks.js draws them (r 0.44, 1.72 long; a bit smaller
      // on a shoulder reads the same and keeps clear of the head)
      function bundleProp(k) {
        const rig = RIG[k], nd = rig.node(null, 0, 0, 0);
        rig.piece(nd, new THREE.CylinderGeometry(0.36, 0.33, 1.5, 6, 1).rotateX(PI / 2), 0x8d7148, 0, 0, 0);
        for (const z of [-0.4, 0.4]) rig.piece(nd, new THREE.CylinderGeometry(0.375, 0.375, 0.1, 6, 1, true).rotateX(PI / 2), 0xc9b282, 0, 0, z);
        HIDE_AFTER.push(nd);
        return nd;
      }
      // a wicker basket of earth (the earth a separate pivot, so an empty basket goes home)
      function basketProp(k) {
        const rig = RIG[k], nd = rig.node(null, 0, 0, 0), earth = rig.node(nd, 0, 0.13, 0);
        rig.piece(nd, new THREE.CylinderGeometry(0.27, 0.19, 0.32, 6, 1, true), 0xb08850, 0, 0, 0);
        rig.piece(nd, new THREE.CylinderGeometry(0.19, 0.19, 0.02, 6), 0x8a6a40, 0, -0.15, 0);
        rig.piece(earth, new THREE.CylinderGeometry(0.25, 0.25, 0.06, 6), 0x6e5a40, 0, 0, 0);
        HIDE_AFTER.push(nd);
        nd.userData.earth = earth;
        return nd;
      }
      // a plank section (three boards on two battens, newworks.js's size)
      function plankProp(k, Ln) {
        const rig = RIG[k], nd = rig.node(null, 0, 0, 0);
        for (let j = -1; j <= 1; j++) rig.box(nd, j ? 0x94724c : 0x7a5a3a, 0.9, 0.1, Ln, j * 0.96, -0.05, 0);
        for (const sz of [-1, 1]) rig.box(nd, 0x5e4630, 3.1, 0.09, 0.2, 0, -0.14, sz * (Ln / 2 - 0.4));
        HIDE_AFTER.push(nd);
        return nd;
      }
      // a torch in the right hand (the flame a bright block; the glow is a lantern moved with it)
      function torchProp(f, k) {
        const rig = RIG[k], nd = rig.node(f.hands[1], 0, -0.02, 0);
        rig.limb(nd, V3(0, -0.12, 0), V3(0, 0.42, 0), 0.025, 0.03, 0x6c5536, 4, true);
        rig.ball(nd, new THREE.OctahedronGeometry(1, 0), 0xffb24a, 0.07, 0, 0.5, 0, [1, 1.6, 1]);
        HIDE_AFTER.push(nd);
        return nd;
      }

      // three arrows stuck in a spearman's shield (shown only while he lies there after a volley; never in him)
      function shieldArrows(f, k) {
        const rig = RIG[k], sp = f.spec, headH = f.H / sp.heads, shHalf = sp.shoulder * headH / 2, armR = Math.max(0.035, shHalf * 0.24);
        const tl = f.chinY - f.hipY, fa = tl * 0.45, x0 = armR * 1.45 + 0.05;
        const nd = rig.node(f.elbows[0], 0, 0, 0);
        [[-fa * 0.5 + 0.12, -0.16, 0.5, 0.25], [-fa * 0.5 - 0.1, -0.05, 0.42, -0.3], [-fa * 0.5 + 0.02, -0.21, 0.56, 0.1]].forEach(([y, z, L, a]) => {
          const tip = V3(x0 + L * Math.cos(a * 0.4), y + L * 0.35, z + L * Math.sin(a) * 0.6);
          rig.limb(nd, V3(x0 - 0.02, y, z), tip, 0.012, 0.012, SS.COL.shaft, 3, true);
          rig.box(nd, SS.COL.fletch, 0.05, 0.1, 0.012, tip.x - 0.04, tip.y - 0.02, tip.z, [0, 0, 0.6]);
        });
        HIDE_AFTER.push(nd);
        return nd;
      }

      // ---------- poses ----------
      const PZ = (f, o, o2) => P(Object.assign({}, f.base, o || {}, o2 || {}));
      const idleP = (f, t, o) => K.idle(t, f.seed, o ? Object.assign({}, f.base, o) : f.base);
      const look = (p, x, z, yaw, tx, tz, k) => { p.hy += (k === undefined ? 0.8 : k) * K.lookYaw(x, z, yaw, tx, tz, 1.1); return p; };
      const LIE = (() => { const o = Object.assign({}, SP.lie); delete o.pitch; delete o.lift; return o; })();
      // day two's fight on foot (decision 25): swordsmen, long spearmen and archers with swords, in the same tokens
      const SWD = SS.poses.sword, LSP = SS.poses.longspear, AMP = SS.poses.archerMelee;
      const noPL = (o) => { const q = Object.assign({}, o); delete q.pitch; delete q.lift; return q; };
      const LIES = { spear: LIE, archer: LIE, sword: noPL(SWD.lie), longspear: noPL(LSP.lie), archerMelee: noPL(AMP.lie) };
      const lieOf = (f) => LIES[f.melee ? 'archerMelee' : f.role] || LIE;
      // the march (spear upright), the brace in the shield wall: a swordsman carries his sword low in his own base
      const MB = (f) => (f.role === 'spear' && !f.worker ? SP.march : null);
      const BB = (f) => (f.role === 'sword' ? SWD.ready : SP.brace);
      // a long spearman walking among others shoulders his spear, upright in the right hand (the character's own
      // carry: the left arm low), so its point can't sweep through anyone as he turns; he levels it to stand and fight
      const SHOULDER = { af0: 0.3, e0: 1.2, ao0: 0.15, at0: 0.2, af1: 0.45, e1: 1.0, ao1: 0.05, at1: 0, twist: 0, lean: 0, hy: 0, hx: 0.04, lf0: 0, lf1: 0, k0: 0, k1: 0, lo0: 0.04, lo1: 0.04 };
      const STOOP = { lean: 0.55, lf0: 0.55, k0: 0.95, lf1: 0.25, k1: 0.55, af0: 1.0, af1: 1.0, e0: 0.35, e1: 0.35, ao0: 0.15, ao1: 0.15, hx: 0.35 };
      const SIT = { lf0: 2.0, lf1: 1.9, k0: 1.75, k1: 1.62, lo0: 0.18, lo1: 0.14, lean: 0.22, af0: 0.85, af1: 0.8, e0: 0.7, e1: 0.75, ao0: 0.18, ao1: 0.18, hx: 0.12 };
      const SHIELD_UP = { af0: 1.95, e0: 1.05, at0: 0.7, ao0: 0.25, af1: 0.42, e1: 1.0, ao1: 0.05, lean: 0.24, lf0: 0.4, k0: 0.6, lf1: 0.15, k1: 0.45, hx: 0.3 };
      const CHEER_A = AR.cheer;
      const cheerPose = (f, t, i, kind) => {
        const pump = Math.sin(t * 5.2 + i * 1.7);
        if (kind === 'archer') return PZ(f, CHEER_A, { af0: CHEER_A.af0 + 0.18 * pump, af1: CHEER_A.af1 + 0.2 * pump, e1: CHEER_A.e1 + 0.15 * pump, y: 0.03 * Math.max(0, pump), lean: -0.06 });
        // a swordsman (or an archer with his sword) lifts the sword high, the shield out to the side
        if (f.role === 'sword' || f.melee) return PZ(f, { af1: 2.55 + 0.15 * pump, e1: 0.3, ao1: 0.3, at1: 0, af0: 0.9 + 0.1 * pump, e0: 1.2, ao0: 0.35, at0: 0.6, hx: -0.3, lean: -0.06, y: 0.03 * Math.max(0, pump) });
        // anyone with a spear or a pole lifts the other arm (or his shield) high and pumps; the spear stays upright
        return PZ(f, { af0: 2.4 + 0.15 * pump, e0: 0.45, at0: 0.25, ao0: 0.32, af1: 0.5 + 0.12 * pump, e1: 0.9 - 0.2 * pump, ao1: 0.15, hx: -0.3, lean: -0.06, y: 0.03 * Math.max(0, pump) });
      };
      const waveP = (f, s) => PZ(f, { af1: 2.5 + 0.1 * Math.sin(s * 9), e1: 0.6 + 0.35 * Math.sin(s * 9), ao1: 0.45 + 0.2 * Math.sin(s * 9), hx: -0.12 });
      const workP = (f, s, i) => { const u = Math.sin(s * 3.1 + i); return PZ(f, { af0: 1.3 + 0.35 * u, e0: 0.7, af1: 1.5 - 0.35 * u, e1: 0.6, lean: 0.3 + 0.08 * u, hx: 0.2, k0: 0.2, k1: 0.25 }); };
      const hammerP = (f, s, i) => { const u = Math.max(0, Math.sin(s * 5.2 + i)); return PZ(f, { af1: 1.7 + 0.8 * u, e1: 1.3 - 0.6 * u, ao1: 0.2, af0: 1.1, e0: 0.5, lean: 0.12, hx: 0.15 }); };
      const chopP = (f, s, i) => { const u = Math.sin(s * 2.6 + i); return PZ(f, { af0: 1.6 + 0.9 * u, af1: 1.6 + 0.9 * u, e0: 0.5, e1: 0.5, ao0: -0.05, ao1: -0.05, lean: 0.25 + 0.15 * u, twist: -0.3, hx: 0.2, lf0: 0.25, lf1: -0.15 }); };

      // ---------- the archers' change on day two (decision 25; the family's choice: the shield swung round onto the
      // arm). A Lion archer plucks his sheaf and bags it, lays his bow on the ground, then reaches over his shoulder for
      // his shield and draws his short sword. The bow archer and the archer with his sword are two tokens (one on LA,
      // one on FLA); they change places at the top of the reach, where the shield on the back and the shield on the arm
      // are a hand's breadth apart, so the LA rig can go dark during the fight. After it, the same in reverse. ----------
      const BAG = { af1: -0.45, e1: 0.35, ao1: 0.2, at1: 0 };
      const LAY = Object.assign({}, AR.plant, { sheaf: 0, af0: 1.05, e0: 0.2, ao0: 0.2, at0: 0, af1: 0.5, e1: 0.6, ao1: 0.2, at1: 0 });
      // (every arm key given, so the two tokens' different bases make no difference at the change)
      const EMPTY = { af0: 0.22, e0: 0.4, ao0: 0.14, at0: 0, af1: 0.15, e1: 0.35, ao1: 0.14, at1: 0, hx: 0.04, hy: 0, twist: 0, lean: 0 };
      // (the left forearm reaching back over the shoulder so the shield on it lies where the slung one hangs: found by a
      // search over the arm's angles, within a hand's breadth of it and facing the same way; the right hand at the
      // left hip, on the sword's grip)
      const SWAPP = { lean: -0.2, twist: 0.3, af0: 1.5, e0: 2.45, ao0: 1.6, at0: -2.7, af1: 0.6, e1: 1.55, ao1: -0.35, at1: 0.4, hx: 0.05, hy: -0.2, lf0: 0.15, lf1: -0.1 };
      const G_PLUCK = 1.4, G_LAY = 1.6, G_REACH = 0.5, G_DRAW = 0.7;
      // the pluck: bend to the sheaf, up with it, into the bag (hand sheaf from 0.6 to 1.3 s)
      const pluckP = (f, s) => {
        const bend = PZ(f, AR.plant, { sheaf: 0 }), up = PZ(f, { af1: 0.4, e1: 0.9, ao1: 0.2 }), bag = PZ(f, BAG);
        const p = s < 0.6 ? mix(PZ(f), bend, SM(s / 0.6)) : s < 1.05 ? mix(bend, up, SM((s - 0.6) / 0.45)) : mix(up, bag, SM((s - 1.05) / 0.3));
        p.sheaf = s > 0.6 && s < 1.3 ? 1 : 0;
        return p;
      };
      // laying the bow down: the stoop; the bow leaves the hand for the ground over 0.35-0.8 s
      const layP = (f, s) => (s < 0.8 ? mix(PZ(f, BAG), PZ(f, LAY), SM(s / 0.8)) : mix(PZ(f, LAY), P(EMPTY), SM((s - 0.8) / 0.8)));
      const layBow = (s) => (s < 0.8 ? { bow: SM((s - 0.35) / 0.45) } : { bowOff: 1 });
      // the reach and the draw (the change at G_REACH)
      const drawP = (f, s) => (s < G_REACH ? mix(P(EMPTY), P(SWAPP), SM(s / G_REACH)) : mix(P(SWAPP), PZ(f, AMP.ready), SM((s - G_REACH) / G_DRAW)));
      const sheatheP = (f, s) => (s < G_REACH ? mix(PZ(f, AMP.ready), P(SWAPP), SM(s / G_REACH)) : mix(P(SWAPP), P(EMPTY), SM((s - G_REACH) / 0.6)));
      // picking the bow up again (1.4 s): it leaves the ground at 0.7 s
      const pickP = (f, s) => (s < 0.7 ? mix(P(SWAPP), PZ(f, LAY), SM(s / 0.7)) : mix(PZ(f, LAY), PZ(f), SM((s - 0.7) / 0.7)));
      const pickBow = (s) => (s < 0.7 ? { bowOff: 1 } : { bow: 1 - SM((s - 0.7) / 0.45) });

      // ---------- records ----------
      // a record per figure: f, its Script, the rig it's on, a shadow, its idle windows (taps), its props
      function rec(k, f, S, o) {
        const g = Object.assign({ k, f, S, hidden: false, lying: false, idle: [], props: [], tapAt: -99, tapKind: null, tag: null, y: null }, o || {});
        g.shadow = (o && o.blob ? o.blob : ctx.blob)(f.shadowR * 0.95);
        figs.push(g);
        return g;
      }
      // hold standing (breathing, glancing, blinking), with an optional look-target function of ct, and a wall height
      const stand = (f, x, z, yaw, y, lookFn) => (s, I) => {
        const p = idleP(f, I.t);
        if (lookFn) { const L = lookFn(I.ct); if (L) look(p, x, z, yaw, L[0], L[1], L[2]); }
        return y === undefined || y === null ? { pose: p } : { pose: p, y };
      };
      const idleTo = (S, W, t, fn) => { const a = S.T; S.holdTo(t, fn); if (W && t - a > 2) W.push([a, t]); };
      const hideTo = (S, t) => S.holdTo(t, () => ({ hide: true, pose: P() }));
      const place = (S, x, z, yaw, y) => { S.x = x; S.z = z; S.yaw = yaw; S.y = y; };
      // the toy-soldier fall: a short stagger back, a quarter turn by ybias, then over stiffly onto the back
      function fall(S, f, x, z, yaw, ybias, y, stag) {
        const b = -(stag || 0.5), fyaw = yaw + ybias, bx = Math.sin(fyaw) * b, bz = Math.cos(fyaw) * b;
        S.hold(0.7, (s) => {
          const k = SM(s / 0.7), st = Math.sin(k * PI);
          return { x: x + bx * k, z: z + bz * k, y, yaw: yaw + ybias * k,
            pose: PZ(f, { lean: -0.2 * k, af0: 0.5 + 0.4 * st, e0: 1.3, at0: 1.0, af1: 0.6 + 0.5 * st, e1: 0.5, ao1: 0.4 * st, lf0: -0.25 * st, k0: 0.4 * st, lf1: 0.1 * st, hx: -0.25 * k }) };
        });
        const fx = x + bx, fz = z + bz;
        S.hold(1.25, (s) => { const q = SS.fall(s / 1.25); return { x: fx, z: fz, y, yaw: fyaw, pitch: q.pitch, lift: q.lift, pose: PZ(f, lieOf(f)) }; });
        return { fx, fz, fyaw, y };
      }
      const lie = (f, L) => () => { const q = SS.fall(1); return { x: L.fx, z: L.fz, y: L.y, yaw: L.fyaw, pitch: q.pitch, lift: q.lift, pose: PZ(f, lieOf(f)) }; };
      // helped up: stiffly back onto his feet (the fall run backwards)
      function rise(S, f, L, dur) {
        S.hold(dur, (s) => { const k = SM(s / dur), q = SS.fall(1 - k); return { x: L.fx, z: L.fz, y: L.y, yaw: L.fyaw, pitch: q.pitch, lift: q.lift, pose: mix(PZ(f, lieOf(f)), PZ(f, { hx: 0.15 }), SM((k - 0.4) / 0.6)) }; });
      }
      // the outward turn that makes a man facing `yaw` fall with his head to the west (out -1) or the east (+1)
      const outBias = (yaw, out) => wrapA(-out * PI / 2 - yaw);
      // where a lying man's body is (its middle) and the shield on his chest
      const bodyMid = (L) => [L.fx - Math.sin(L.fyaw) * 0.88, L.fz - Math.cos(L.fyaw) * 0.88];
      // stepping backwards a little while facing `yaw` (a push given way to)
      function backStep(S, f, x1, z1, dur, yaw, base, y) {
        const x0 = S.x, z0 = S.z, L = Math.hypot(x1 - x0, z1 - z0);
        S.hold(dur, (s) => { const k = SM(s / dur), sp = 6 * k * (1 - k) / dur * L; return { x: lerp(x0, x1, k), z: lerp(z0, z1, k), y, yaw, pose: f.gait(-k * L / f.stride * TAU, Math.min(1, sp / 1.1) * 0.7, base) }; });
      }

      const okPairs = [];
      this.okPairs = okPairs;
      const fallen = [];          // every fall, for siegeworks.js and the checks
      const volleyFalls = {};
      const volleyIndex = (side, aim, t) => T.volleys.findIndex((v) => v.side === side && v.aim === aim && Math.abs(v.t - t) < 0.01);
      const noteFall = (L, o) => { const m = bodyMid(L); const e = Object.assign({ x: L.fx, z: L.fz, yaw: L.fyaw, y: L.y, mid: m }, o); fallen.push(e); if (o.volley >= 0) (volleyFalls[o.volley] = volleyFalls[o.volley] || []).push([+m[0].toFixed(2), +m[1].toFixed(2)]); return e; };

      // the night watch at a fire: sitting (or standing) in the ring, up and looking toward the ram at the guard's shout,
      // settling again once the fire's out; from `tIn` until `tUp`
      function fireWatch(S, f, W, F, a, r, sits, tIn, tUp, k) {
        const x = F[0] + Math.sin(a) * r, z = F[1] + Math.cos(a) * r, yaw = yawTo(x, z, F[0], F[1]);
        S.hold(0.6, () => ({ yaw, pose: PZ(f) }));
        const sit = (s, I) => ({ yaw, pose: look(idleP(f, I.t, SIT), x, z, yaw, F[0], F[1], 0.3) });
        const st = (s, I) => ({ yaw, pose: look(idleP(f, I.t, { af0: 0.9, af1: 0.9, e0: 1.3, e1: 1.3, ao0: 0.35, ao1: 0.35 }), x, z, yaw, F[0], F[1], 0.3) });
        if (sits) S.hold(1.6, (s) => ({ yaw, pose: mix(PZ(f), PZ(f, SIT), SM(s / 1.5)) }));
        idleTo(S, W, T.raid.shout + 0.3 + 0.25 * k, sits ? sit : st);
        if (sits) S.hold(1.5, (s) => ({ yaw, pose: mix(PZ(f, SIT), PZ(f), SM(s / 1.4)) }));
        const ry = yawTo(x, z, S0.ramPark[0], S0.ramPark[1]);
        S.hold(1.0, (s) => ({ yaw: lerp(yaw, yaw + wrapA(ry - yaw), SM(s)), pose: PZ(f) }));
        S.holdTo(T.raid.fireOut + 4 + 0.4 * k, (s, I) => ({ yaw: ry, pose: idleP(f, I.t, { hx: -0.05 }) }));
        S.hold(1.0, (s) => ({ yaw: lerp(ry, ry + wrapA(yaw - ry), SM(s)), pose: PZ(f) }));
        if (sits) S.hold(1.6, (s) => ({ yaw, pose: mix(PZ(f), PZ(f, SIT), SM(s / 1.5)) }));
        idleTo(S, W, tUp - (sits ? 1.5 : 0), sits ? sit : st);
        if (sits) S.hold(1.5, (s) => ({ yaw, pose: mix(PZ(f, SIT), PZ(f), SM(s / 1.4)) }));
        return [x, z, yaw];
      }
      // the ring places at the two night fires: six at the first; at the second the last four watchmen and the ram crew
      const ringAt = (F, slot, n, r) => { const a = slot * TAU / n + 0.35; return [F[0] + Math.sin(a) * r, F[1] + Math.cos(a) * r, a]; };

      // ---------- shared times ----------
      const lionV = T.volleys.filter((v) => v.side === 'lion'), bullV = T.volleys.filter((v) => v.side === 'bull');
      const MIST = T.mistFull[0];
      const HOME = 591.5;                        // under the full mist, everyone is put back by here
      // tents: walk in at the door and out of sight; walk out the same way (the canvas hides them)
      const TENTS = [
        { x: -12, z: 61, door: [-12.25, 62.7], yaw: -0.15 }, { x: -33, z: 60.5, door: [-32.4, 62.1], yaw: 0.35 },
        { x: -20, z: 63.5, door: [-19.4, 65.5], yaw: 0.3 }, { x: -10, z: 72, door: [-9.5, 75.3], yaw: 0.15 },
        { x: -31, z: 70, door: [-31.85, 72.0], yaw: -0.4 }, { x: 13.5, z: 79, door: [12.85, 81.0], yaw: -0.3 },
      ];
      // walk into tent k (from where the Script stands) and be gone; returns the time he's in
      // one man through a door at a time: a free moment at least 1.6 s from anyone else's
      const doorUse = TENTS.map(() => []);
      const doorSlot = (k, t, back) => { let u = t; for (let n = 0; n < 60; n++) { if (!doorUse[k].some((q) => Math.abs(q - u) < 1.6)) break; u += back ? -0.4 : 0.4; } doorUse[k].push(u); return u; };
      const doorN = TENTS.map(() => 0), doorQ = TENTS.map(() => []);
      // the way round a tent from (x, z) to its door's side: a point beside it if he's behind it
      const roundTent = (Tn, x, z) => {
        const dx = Math.sin(Tn.yaw), dz = Math.cos(Tn.yaw), px = Math.cos(Tn.yaw), pz = -Math.sin(Tn.yaw);
        const a = (x - Tn.x) * dx + (z - Tn.z) * dz, b = (x - Tn.x) * px + (z - Tn.z) * pz, sd = b < 0 ? -1 : 1;
        if (a > 1.0) return [];
        return [[Tn.x + px * sd * 3.6 - dx * 0.5, Tn.z + pz * sd * 3.6 - dz * 0.5], [Tn.x + px * sd * 3.6 + dx * 2.6, Tn.z + pz * sd * 3.6 + dz * 2.6]];
      };
      function intoTent(S, f, k, speed) {
        const Tn = TENTS[k], ox = Math.sin(Tn.yaw) * 1.4, oz = Math.cos(Tn.yaw) * 1.4;
        const sp = speed || 1.3, tA0 = S.T + 6;
        let q = 0;
        while (doorQ[k].some((e) => e[1] === q && Math.abs(e[0] - tA0) < 9)) q++;
        doorQ[k].push([tA0, q]);
        const side = q % 2 ? -1 : 1, back = 2.6 + 1.0 * (q >> 1);
        const lx = Math.cos(Tn.yaw) * 1.1 * side, lz = -Math.sin(Tn.yaw) * 1.1 * side;
        const wx = Tn.door[0] + Math.sin(Tn.yaw) * back + lx, wz = Tn.door[1] + Math.cos(Tn.yaw) * back + lz;
        S.walk(roundTent(Tn, S.x, S.z).concat([[wx, wz]]), sp, f, {});
        const arrive = S.T + (back - 1.4 + 1.4) / sp, slot = doorSlot(k, arrive);
        if (slot > arrive) S.holdTo(S.T + slot - arrive, stand(f, S.x, S.z, S.yaw));
        S.walk([[Tn.door[0] + ox, Tn.door[1] + oz], Tn.door, [Tn.x + (Tn.door[0] - Tn.x) * 0.35, Tn.z + (Tn.door[1] - Tn.z) * 0.35]], sp, f, {});
        return S.T;
      }
      function outOfTent(S, f, k, t, to, speed) {
        const Tn = TENTS[k], ox = Math.sin(Tn.yaw) * 1.4, oz = Math.cos(Tn.yaw) * 1.4;
        t = doorSlot(k, t + 0.6) - 0.6;
        hideTo(S, t);
        place(S, Tn.x + (Tn.door[0] - Tn.x) * 0.35, Tn.z + (Tn.door[1] - Tn.z) * 0.35, Tn.yaw);
        const ex = Tn.door[0] + ox * 1.6, ez = Tn.door[1] + oz * 1.6;
        S.walk([Tn.door, [ex, ez]].concat(roundTent(Tn, to[0][0], to[0][1]).reverse(), to), speed || 1.3, f, {});
      }

      // ===================================================================================================================
      // LA: LION ARCHERS
      // ===================================================================================================================
      const pav = spots.PAVISES;
      const LA_PAV = [0, 1, 2, 3, 6, 7, 8, 9];
      const LA_MUSTER = [[-20.2, 35.6], [-18.2, 36.6], [-12.0, 34.2], [-9.2, 34.8], [8.4, 33.8], [11.8, 34.6], [15.2, 33.6], [18.4, 34.8]];
      const GAP_A = -18.75, GAP_B = -10.25;
      const lionLoose = [];
      const LA = [];                  // per archer: { f, S, x, z, face, ... } filled in passes
      const laFalls = { 2: 82.5, 6: 108.5 };   // archer index → the Bull 'pavises' volley that fells him
      const laWest = (i) => i < 4;
      // day two's waves: each Lion volley from 457, by who shoots it
      const wave2 = {};
      [[457, 'W'], [459.5, 'E'], [462, 'W'], [470, 'W'], [472.5, 'E'], [475, 'W'], [484, 'W'], [486.5, 'E'], [489, 'C'], [498, 'W'], [500.5, 'E'], [503, 'C']].forEach(([t, w]) => { wave2[t] = w; });
      const shootsLA = (i, Lt) => (Lt < 455 ? true : wave2[Lt] === (laWest(i) ? 'W' : 'E'));
      const shootHigh = (f) => (s) => {
        const u = s - 1.4, nock = PZ(f, AR.nock), draw = PZ(f, AR.drawHigh), loose = PZ(f, AR.looseHigh);
        if (u < -0.75) return { pose: nock };
        if (u < 0) return { pose: mix(nock, draw, SM((u + 0.75) / 0.55)) };
        if (u < 0.5) return { pose: mix(draw, loose, SM(u / 0.07)) };
        return { pose: mix(loose, PZ(f), SM((u - 0.5) / 0.85)) };
      };
      // the walk out to a pavise: single file through the gaps in the gun line for the four in the west
      const laOutPath = (i, x, z) => (i < 2 ? [[GAP_A, 32.8], [GAP_A, 28.6], [x, z + 2.4], [x, z]] : i < 4 ? [[GAP_B, 32.4], [GAP_B, 28.6], [x, z + 2.4], [x, z]] : [[x, z + 2.4], [x, z]]);
      const plantHold = (f) => (s) => {
        const reach = PZ(f, { af1: -0.35, e1: 0.7, ao1: 0.3, hx: 0.15, hy: -0.3 }), bend = PZ(f, AR.plant);
        const p2 = s < 0.6 ? mix(PZ(f), reach, SM(s / 0.5)) : s < 1.4 ? mix(reach, bend, SM((s - 0.6) / 0.6)) : mix(bend, PZ(f), SM((s - 1.5) / 0.7));
        if (s > 0.35 && s < 1.3) p2.sheaf = 1;
        return { pose: p2 };
      };
      LA_PAV.forEach((pi, i) => {
        const p = pav[pi], x = p.x, z = p.z + 1.15, face = p.face;
        const f = mkSoldier('LA', 'lion', 'archer', i % 4);
        const sheaf = sheafProp('LA', i * 0.7);
        const [mx, mz] = LA_MUSTER[i], myaw = PI + 0.3 * (hsh(i, 2) - 0.5);
        const S = new K.Script(mx, mz, myaw, 'lionArcher' + i);
        LA.push({ i, f, S, x, z, face, mx, mz, myaw, sheaf, W: [], plants: [] });
        lionLoose.push([x, p.y + 1.95, z - 0.45]);
      });
      // day one, to the dusk
      const laLook1 = (ct) => {
        if (ct > RD1.leave - 2 && ct < RD1.dragBack[1]) { ramAt(ct, RT); return [RT.x, RT.z, 0.7]; }
        if (ct > 158 && ct < 215) return [0, 5, 0.75];
        return null;
      };
      const laFallen = {};
      LA.forEach((A) => {
        const { i, f, S, x, z, face, W } = A;
        const go = i < 4 ? 11.0 + 0.9 * (i % 2) + (i < 2 ? 0 : 0.4) : 12.0 + 0.5 * hsh(i, 5);
        idleTo(S, W, go, stand(f, A.mx, A.mz, A.myaw));
        S.walk(laOutPath(i, x, z), i < 4 ? 1.6 : 1.45, f, { endYaw: face });
        S.hold(0.3, stand(f, x, z, face));
        A.plants.push([S.T, 1e9]);
        S.hold(2.2, plantHold(f));
        const sq = stand(f, x, z, face, null, laLook1);
        for (const L of lionV) {
          if (L.t > 200) break;
          // a Bull volley landing first: crouched behind the pavise as it lands (or caught standing, and falls)
          for (const Bv of bullV) {
            const land = Bv.t + Bv.flight;
            if (Bv.aim !== 'pavises' || land < S.T + 0.6 || land > L.t - 1.4) continue;
            if (laFalls[i] === Bv.t) {
              idleTo(S, W, land - 0.05, sq);
              const Lf = fall(S, f, x, z, face, 0.25 * (hsh(i, 9) - 0.5), undefined);
              laFallen[i] = Lf;
              noteFall(Lf, { t: land, side: 'lion', kind: 'archer', volley: volleyIndex('bull', 'pavises', Bv.t), until: 'dusk' });
              return;
            }
            idleTo(S, W, land - 1.0, sq);
            S.hold(2.0, (s, I) => ({ pose: PZ(f, AR.duck, { hy: 0.1 * Math.sin(I.t * 0.9 + i) }) }));
          }
          idleTo(S, W, L.t - 1.4, sq);
          S.hold(2.8, shootHigh(f));
        }
        // the last Bull volleys of the morning (after the last Lion one)
        for (const Bv of bullV) {
          const land = Bv.t + Bv.flight;
          if (Bv.aim !== 'pavises' || land < S.T + 0.6) continue;
          if (laFalls[i] === Bv.t) {
            idleTo(S, W, land - 0.05, sq);
            const Lf = fall(S, f, x, z, face, 0.25 * (hsh(i, 9) - 0.5), undefined);
            laFallen[i] = Lf;
            noteFall(Lf, { t: land, side: 'lion', kind: 'archer', volley: volleyIndex('bull', 'pavises', Bv.t), until: 'dusk' });
            return;
          }
          idleTo(S, W, land - 1.0, sq);
          S.hold(2.0, (s, I) => ({ pose: PZ(f, AR.duck, { hy: 0.1 * Math.sin(I.t * 0.9 + i) }) }));
        }
        // the shield wall's march past: a crouch as the Bull arrows fall on it, then watching the fight
        for (const Bv of bullV) {
          if (Bv.aim !== 'shieldWall') continue;
          const land = Bv.t + Bv.flight;
          if (Math.abs(x) > 10) continue;
          idleTo(S, W, land - 1.0, sq);
          S.hold(2.0, (s, I) => ({ pose: PZ(f, AR.duck, { hy: 0.1 * Math.sin(I.t * 0.9 + i) }) }));
        }
        idleTo(S, W, DP.lionHorn + 0.6 + 0.2 * i, sq);
        A.sq = sq;
      });

      // ===================================================================================================================
      // LS: LION SPEARMEN (day one: the shield wall at the bridge)
      // ===================================================================================================================
      // the marching formation: four ranks (3, 2, 3, 2); lanes across the bridge's 4 m
      const LSF = [[-1.3, 0], [0, 0], [1.3, 0], [-0.65, 1.2], [0.65, 1.2], [-1.3, 2.6], [0, 2.6], [1.3, 2.6], [-0.65, 3.8], [0.65, 3.8]];
      const LOCK_Z = 6.6, MARCH = BF.lionsMarch, R1_START = 17.6;
      const LS = [];
      // the push: the contact line's little shoves (in m, + south: the Lions give ground) between the lock and 196
      const PUSHK = [];
      { const seq = [0.14, 0.1, -0.12, 0.12, 0.1, -0.1, 0.13, 0.08, -0.12, 0.1, 0.09, -0.11, 0.12, 0.08, -0.1, 0.1, 0.1, -0.12, 0.1, 0.08, -0.1, 0.12, -0.08, 0.1, -0.12];
        let t = BF.lock + 0.6;
        for (const dz of seq) { if (t > 195.4) break; PUSHK.push([t, dz]); t += 0.92 + 0.25 * Math.sin(PUSHK.length * 2.1); } }
      const pushC = (ct) => { let c = 0; for (const [t0, dz] of PUSHK) c += dz * SM((ct - t0) / 0.42); return Math.max(-0.25, Math.min(0.3, c)); };
      const shuffle = (ct, i, push) => {
        for (let k = 0; k < push.length; k++) { const u = (ct - push[k][0] - 0.03 * (i % 4)) / 0.42; if (u > 0 && u < 1) return [Math.sin(u * PI), (k + i) % 2, Math.sign(push[k][1])]; }
        return null;
      };
      const heave = (ct, i, c0) => 0.5 + 0.5 * Math.sin((ct - c0) * 2.6 + i * 0.7);
      // braced and pushing: shield square, leaning in, the spear upright in the right hand (never pointed at anyone),
      // the legs shuffling as the line gives or gains ground
      function wallPose(f, ct, i, side, contact, push, levelled) {
        const h = heave(ct, i, contact), lean = side === 'lion' ? -1 : 1;
        const p = mix(PZ(f, BB(f)), PZ(f, SP.push), ct < contact ? 0 : 0.35 + 0.5 * h);
        if (!levelled) { p.af1 = 0.42; p.e1 = 0.95; p.ao1 = 0.1; p.at1 = 0; }
        const sh = shuffle(ct, i, push);
        if (sh) { const [k, leg, dir] = sh, gaining = dir * lean > 0, key = leg ? 1 : 0; p['k' + key] += 0.7 * k; p['lf' + key] += (gaining ? 0.25 : -0.2) * k; }
        return p;
      }
      const LS_MORNING = [[-8.6, 53.2], [-7.1, 54.4], [-5.6, 53.4], [-9.4, 55.5], [-6.2, 56.2], [-4.4, 55.0], [-8.0, 57.3], [-10.6, 54.0], [-3.6, 53.0], [-5.2, 57.8]];
      // where they wait behind the west pavises while the ram is hauled back past the gap
      const LS_WAIT = [[-7.2, 19.4], [-5.9, 20.5], [-8.6, 20.7], [-6.4, 21.9], [-7.9, 22.6], [-9.4, 19.2], [-5.4, 23.1], [-8.9, 23.4], [-6.9, 24.2], [-9.8, 22.0]];
      // falls: day one's march (Bull volleys 163 and 169.5) and the fight (bridgeFight.falls), by man
      const vSW1 = bullV.find((v) => v.aim === 'shieldWall' && v.t < 165), vSW2 = bullV.find((v) => v.aim === 'shieldWall' && v.t > 165);
      const LS_MARCHFALL = { 8: vSW1.t + vSW1.flight, 9: vSW1.t + vSW1.flight + 0.15, 6: vSW2.t + vSW2.flight };
      const fightFalls = (side) => BF.falls.filter((q) => q.side === side).map((q) => q.t);
      const LF = fightFalls('lion'), BFF = fightFalls('bull');
      const LS_FIGHTFALL = { 2: [LF[0], 1], 0: [LF[1], -1], 1: [LF[2], 0] };
      const lsFallen = {};
      const marchEz = M.ease(R1_START - LOCK_Z, MARCH[1] - MARCH[0]);
      const marchZ = (ct) => R1_START - marchEz(clamp(ct - MARCH[0], 0, MARCH[1] - MARCH[0]))[0];
      for (let i = 0; i < 10; i++) {
        const f = mkSoldier('LS', 'lion', i === 7 || i === 8 ? 'sword' : 'spear', (i + 2) % 4);
        const arrowsN = [0, 5, 6, 8, 9].includes(i) ? shieldArrows(f, 'LS') : null;
        const [mx, mz] = LS_MORNING[i], myaw = PI + (hsh(i, 6) - 0.5) * 1.4;
        const S = new K.Script(mx, mz, myaw, 'lionSpear' + i);
        const W = [];
        const [lx, ldz] = LSF[i];
        const ord = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort((a, b) => (LSF[a][1] - LSF[b][1]) || (LSF[a][0] - LSF[b][0])).indexOf(i);
        idleTo(S, W, 123.5 + 1.0 * ord, stand(f, mx, mz, myaw, null, (ct) => (ct > 110 && ct < 114 ? [0, 66, 0.6] : ct > 116 && ct < 133 ? [0, -10, 0.5] : null)));
        // down to the pavises, west of the trodden way (the ram is at the gate), and wait there in formation
        const wx = lx - 6.4, wz = R1_START + ldz + 1.8, lane = ord % 2 ? 0.45 : -0.45;
        S.walk([[-3.6 + lane, 44], [-3.4 + lane, 30], [wx + lane, wz + 3.2], [wx, wz]], 1.55, f, { endYaw: PI, base: () => MB(f) });
        idleTo(S, W, 156.4, stand(f, wx, wz, PI, null, (ct) => { ramAt(ct, RT); return ct < 158 ? [RT.x, RT.z, 0.7] : null; }));
        // into the formation behind the gap, and the march to the bridge
        const sx = lx, sz = R1_START + ldz;
        S.walk([[sx, sz]], plen([[wx, wz], [sx, sz]]) / (MARCH[0] - 0.4 - S.T), f, { endYaw: PI, base: () => MB(f) });
        S.holdTo(MARCH[0], () => ({ pose: PZ(f, MB(f)) }));
        const lz = LOCK_Z + ldz;
        const g = { i, f, S, W, mx, mz, myaw, lx, lz, arrows: arrowsN, arrowWin: [] };
        LS.push(g);
        if (LS_MARCHFALL[i]) {
          const tf = LS_MARCHFALL[i], zf = marchZ(tf) + ldz;
          S.walk([[sx, zf]], (sz - zf) / (tf - MARCH[0]), f, { base: () => MB(f) });
          const Lf = fall(S, f, sx, zf, PI, i === 8 ? -0.45 : i === 9 ? 0.45 : -0.2, undefined, i === 6 ? 1.3 : 0.5);
          lsFallen[i] = Lf;
          g.arrowWin.push([tf + 1.4, 290]);
          noteFall(Lf, { t: tf, side: 'lion', kind: 'spear', volley: volleyIndex('bull', 'shieldWall', tf < 166 ? vSW1.t : vSW2.t), until: 'dusk' });
          continue;
        }
        S.walk([[sx, lz]], (sz - lz) / (MARCH[1] - MARCH[0]), f, { endYaw: PI, base: () => MB(f) });
        // braced, then locked and pushing
        const wallHold = (zb) => (s, I) => ({ x: sx, z: zb + pushC(I.ct), yaw: PI, pose: wallPose(f, I.ct, i, 'lion', BF.lock, PUSHK, false) });
        if (LS_FIGHTFALL[i]) {
          const [tf, out] = LS_FIGHTFALL[i];
          S.holdTo(tf, wallHold(lz));
          const Lf = fall(S, f, sx, lz + pushC(tf), PI, out ? outBias(PI, out) : 0.05, undefined);
          lsFallen[i] = Lf;
          noteFall(Lf, { t: tf + 1.95, side: 'lion', kind: 'spear', volley: -1, until: 'dusk' });
          continue;
        }
        if (i === 3 || i === 4) {
          // the second rank steps up into the front when the last of it falls
          S.holdTo(LF[2] + 1.6, wallHold(lz));
          const z0 = lz + pushC(LF[2] + 1.6);
          S.walk([[sx, LOCK_Z + 0.1]], 0.8, f, { endYaw: PI, base: () => BB(f) });
          S.holdTo(BF.pushedBack[0], (s, I) => ({ x: sx, z: LOCK_Z + 0.1, yaw: PI, pose: wallPose(f, I.ct, i, 'lion', BF.lock, PUSHK, false) }));
          void z0;
        } else S.holdTo(BF.pushedBack[0], wallHold(lz));
        // pushed back to the bank
        const zb = (i === 3 || i === 4 ? 9.7 : 11.0);
        backStep(S, f, sx, zb, BF.pushedBack[1] - BF.pushedBack[0] - 0.6, PI, BB(f), undefined);
        S.holdTo(BF.call, (s, I) => ({ pose: mix(PZ(f, BB(f)), PZ(f, MB(f)), SM((I.ct - BF.pushedBack[1]) / 1.2)) }));
        g.zb = zb;
      }

      // ===================================================================================================================
      // BS: BULL SPEARMEN (day one: out of the barbican to hold the bridge)
      // ===================================================================================================================
      // (integration) the rear rank closes in (x ±0.75) so the outside lanes stay open: a front-rank Bull who is beaten
      // steps back down his outside lane, behind his own ranks, and falls at the barbican end of the deck, clear of both
      // ranks and the Lion spears. Two Bulls fall on the bridge (the third of bridgeFight.falls is left out: the walk
      // back in passes between the two; the volleys' Bull falls make up the count).
      const BSF = [[-1.3, 5.6], [0, 5.6], [1.3, 5.6], [-0.65, 4.5], [0.65, 4.5], [-0.75, 2.6], [0, 2.6], [0.75, 2.6]];
      const BS_FALL = { 0: BFF[0], 2: BFF[1] };
      const BS_LIE = { 0: -1.45, 2: 1.45 }, BS_LIE_Z = 1.2;
      const BS = [];
      const bsFallen = {};
      const GATE_IN = -13.5;          // deep in the gatehouse passage, where they come from and go back to
      const bsFile = (i) => (BSF[i][0] < 0 ? -0.5 : BSF[i][0] > 0 ? 0.5 : (i === 1 ? 0.5 : -0.5));
      for (let i = 0; i < 8; i++) {
        const f = mkSoldier('BS', 'bull', i === 5 || i === 6 ? 'sword' : 'spear', (i + 3) % 4);
        const [lx, lz] = BSF[i], fx = bsFile(i);
        const S = new K.Script(fx, GATE_IN, 0, 'bullSpear' + i);
        const W = [];
        const inFile = [0, 1, 2, 3, 4, 5, 6, 7].filter((q) => bsFile(q) === fx).indexOf(i);
        const go = 156.3 + 0.8 * inFile + (fx > 0 ? 0.35 : 0);
        hideTo(S, go);
        S.walk([[fx, -1.2], [lerp(fx, lx, 0.6), 0.6], [lx, lz]], 1.45, f, { endYaw: 0, base: () => MB(f) });
        S.holdTo(BF.lock, () => ({ pose: PZ(f, BB(f)) }));
        const wallHold = (zb) => (s, I) => ({ x: lx, z: zb + pushC(I.ct), yaw: 0, pose: wallPose(f, I.ct, i, 'bull', BF.lock, PUSHK, false) });
        const g = { i, f, S, W, lx, lz, fx };
        BS.push(g);
        if (BS_FALL[i]) {
          const tf = BS_FALL[i];
          S.holdTo(tf, wallHold(lz));
          // out of the press down the outside lane, then down behind the ranks
          const lx2 = BS_LIE[i];
          S.walk([[lx2, lz - 0.7], [lx2, BS_LIE_Z]], 1.4, f, { endYaw: 0, base: () => BB(f) });
          const tF = S.T;
          const Lf = fall(S, f, lx2, BS_LIE_Z, 0, 0.0, undefined);
          bsFallen[i] = Lf;
          noteFall(Lf, { t: tF + 1.95, side: 'bull', kind: 'spear', volley: -1, until: 'dusk' });
          continue;
        }
        if (i === 3 || i === 4) {
          S.holdTo(BFF[2] + 0.8, wallHold(lz));
          S.walk([[lx, 5.6]], 0.8, f, { endYaw: 0, base: () => BB(f) });
          S.holdTo(BF.pushedBack[0], (s, I) => ({ x: lx, z: 5.6 + pushC(I.ct), yaw: 0, pose: wallPose(f, I.ct, i, 'bull', BF.lock, PUSHK, false) }));
          // they press after the Lions as they give way, to the bridge's end
          S.walk([[lx, 6.3]], 0.25, f, { endYaw: 0, base: () => BB(f) });
          S.holdTo(BF.bullsIn[0] + 1.0 + (i - 3) * 0.5, () => ({ pose: PZ(f, BB(f)) }));
        } else S.holdTo(BF.bullsIn[0] + 0.5 * (i - 5), (s, I) => ({ x: lx, z: lz + (I.ct < 196 ? pushC(I.ct) : 0), yaw: 0, pose: I.ct < 197 ? wallPose(f, I.ct, i, 'bull', BF.lock, PUSHK, false) : PZ(f, MB(f)) }));
        // in again, past their fallen (who lie in the other lanes)
        const IN1 = { 1: [0.0, -6.0], 3: [-0.6, -3.0], 4: [0.6, -3.0], 5: [-1.0, -4.5], 6: [0.0, -4.6], 7: [1.0, -4.5] }[i];
        S.walk([[S.x, 1.0], [fx, -1.2], IN1], 1.6, f, { base: () => MB(f) });
        if (S.T > BF.bullsIn[1] + 0.5) warn.push(S.name + ' in late on day one ' + S.T.toFixed(1));
        S.holdTo(Math.max(S.T, T.barbicanGate[0][3] + 0.3), stand(f, IN1[0], IN1[1], PI));
        g.inAt = S.T;
      }

      // ===================================================================================================================
      // THE FIGHT AT THE BRIDGE ENDS: the Lions walk back behind the pavises; then the dusk pause (DESIGN "Gentle
      // handling"): horns, and from each side the helpers walk out and help up or carry their own
      // ===================================================================================================================
      // Lion survivors back behind the pavises (round the fallen in the gap)
      const LS_BACK = { 3: [-2.6, 20.6], 4: [2.6, 20.6], 5: [-3.6, 21.6], 7: [3.6, 21.6] };
      for (const i of [3, 4, 5, 7]) {
        const g = LS[i], { f, S, W } = g, [bx, bz] = LS_BACK[i], sx = Math.sign(g.lx) * 2.3;
        S.walk([[S.x + Math.sign(g.lx) * 0.3, g.zb + 1.4], [sx, 14.5], [bx, bz - 1], [bx, bz]], 1.25, f, { endYaw: PI, base: () => MB(f) });
        idleTo(S, W, DP.lionHorn + 0.8 + 0.3 * i, stand(f, bx, bz, PI, null, () => [0, 6, 0.6]));
        g.bx = bx; g.bz = bz;
      }
      // a carry: two helpers lift a fallen man, head first, along a route, slowly; set him on his feet at the end
      const carries = [];
      const CARRY_O = 1.32;            // the carriers stand this far from his middle (under his shoulders, at his knees)
      function carry(body, L, hA, hB, route, t0, speed, viaA, viaB) {
        const mid = bodyMid(L), h0 = [-Math.sin(L.fyaw), -Math.cos(L.fyaw)];     // the way his head points
        const pts = [[mid[0] - h0[0] * 1.8, mid[1] - h0[1] * 1.8], mid].concat(route);
        const R = new K.Route(pts.map((q) => [q[0], q[1]]));
        const D = R.L - 1.8 - 1.6, dur = D / speed, ez = M.ease(D, dur);
        // helpers walk to their places at the head (A) and the feet (B), stoop, lift, carry, set him down
        const spotAt = (d, o) => R.at(1.8 + d + o);
        const HS = [[hA, CARRY_O, true, viaA], [hB, -CARRY_O, false, viaB]];
        for (const [hg, o, front, via] of HS) {
          const p0 = spotAt(0, o), yaw0 = R.yawAt(1.8);
          hg.S.walk((via || [[p0[0] + h0[0] * (front ? 0.5 : -0.5), p0[1] + h0[1] * (front ? 0.5 : -0.5)]]).concat([[p0[0], p0[1]]]), 1.5, hg.f, { endYaw: front ? yaw0 + PI : yaw0 });
        }
        const t1 = Math.max(t0, hA.S.T - 0.4, hB.S.T - 0.4);
        if (t1 > t0 + 1.5) warn.push('carry of ' + body.S.name + ' starts ' + (t1 - t0).toFixed(1) + ' s late');
        t0 = t1;
        const tLift = t0 + 2.6, tWalk = tLift + 1.4, tEnd = tWalk + dur, tDown = tEnd + 1.3;
        for (const [hg, o, front] of HS) {
          const S = hg.S, f = hg.f, p0 = spotAt(0, o), yaw0 = R.yawAt(1.8);
          const yawA = front ? yaw0 + PI : yaw0;
          S.holdTo(t0 + 1.0, stand(f, p0[0], p0[1], yawA));
          S.holdTo(tLift, () => ({ yaw: yawA, pose: PZ(f, STOOP) }));
          S.holdTo(tWalk, (s) => ({ yaw: lerp(yawA, yaw0, SM(s / 1.4)), pose: mix(PZ(f, STOOP), PZ(f, { af0: front ? -0.25 : 0.65, af1: front ? -0.25 : 0.65, e0: 0.35, e1: 0.35, ao0: 0.2, ao1: 0.2, lean: 0.08 }), SM(s / 1.2)) }));
          const base = { af0: front ? -0.25 : 0.65, af1: front ? -0.25 : 0.65, e0: 0.35, e1: 0.35, ao0: 0.2, ao1: 0.2, lean: 0.08 };
          S.hold(dur, (s) => {
            const [d, v] = ez(s), q = R.at(1.8 + d + o);
            return { x: q[0], z: q[1], yaw: R.yawAt(1.8 + d + o), pose: f.gait((d + o) / f.stride * TAU + (front ? PI : 0), Math.sqrt(clamp(v / ez.v, 0, 1)), base) };
          });
          S.hold(tDown - tEnd, () => ({ pose: PZ(f, STOOP) }));
          S.hold(1.6, (s) => ({ pose: mix(PZ(f, STOOP), PZ(f), SM(s / 1.2)) }));
        }
        // the carried man
        const bS = body.S, bf = body.f;
        bS.holdTo(tLift, lie(bf, L));
        const carried = (d, k) => {
          const c = R.at(1.8 + d), ty = R.yawAt(1.8 + d), hx = Math.sin(ty), hz = Math.cos(ty);
          const q = SS.fall(1);
          return { x: c[0] - hx * 0.875, z: c[1] - hz * 0.875, yaw: ty + PI, pitch: q.pitch, lift: q.lift + 0.56 * k, pose: PZ(bf, lieOf(bf)) };
        };
        // (lifted while turning from the way he fell to the way he's carried: the same, by the route's start)
        bS.holdTo(tWalk, (s) => carried(0, SM(s / 1.3)));
        bS.hold(dur, (s) => carried(ez(s)[0], 1));
        bS.hold(tDown - tEnd, (s) => carried(D, 1 - SM(s / 1.1)));
        const c = R.at(1.8 + D), ty = R.yawAt(1.8 + D);
        const Le = { fx: c[0] - Math.sin(ty) * 0.875, fz: c[1] - Math.cos(ty) * 0.875, fyaw: ty + PI, y: undefined };
        rise(bS, bf, Le, 1.6);
        carries.push({ body, hA, hB, t0, tEnd: tDown + 1.6 });
        okPairs.push([body.S.name, hA.S.name, t0 - 3, tDown + 14], [body.S.name, hB.S.name, t0 - 3, tDown + 14], [hA.S.name, hB.S.name, t0 - 3, tDown + 14]);
        return tDown + 1.6;
      }
      // a help-up: the helper walks to the fallen man's side, stoops, and he rises stiffly; then they walk home together
      const helps = [];
      function helpUp(body, L, hg, side, t0, via, fromHead) {
        const mid = bodyMid(L), ny = L.fyaw + PI / 2 * side, px = mid[0] + Math.sin(ny) * 0.66, pz = mid[1] + Math.cos(ny) * 0.66;
        const S = hg.S, f = hg.f, yawH = yawTo(px, pz, mid[0], mid[1]), ab = fromHead ? -1.3 : 1.3;
        S.walk((via || []).concat([[px + Math.sin(L.fyaw) * ab, pz + Math.cos(L.fyaw) * ab], [px, pz]]), 1.5, f, { endYaw: yawH });
        const tA = Math.max(S.T, t0);
        if (S.T > t0 + 2) warn.push(S.name + ' late to help ' + body.S.name + ' by ' + (S.T - t0).toFixed(1));
        S.holdTo(tA, stand(f, px, pz, yawH));
        S.hold(1.1, (s) => ({ pose: mix(PZ(f), PZ(f, STOOP), SM(s / 0.9)) }));
        S.hold(1.7, (s) => ({ pose: mix(PZ(f, STOOP), PZ(f), SM((s - 0.4) / 1.3)) }));
        body.S.holdTo(tA + 1.1, lie(body.f, L));
        rise(body.S, body.f, L, 1.7);
        helps.push({ body, hg, t0: tA });
        okPairs.push([body.S.name, hg.S.name, tA - 3, tA + 6]);
        return tA + 2.8;
      }
      // walking home side by side (the helped man a little slower and leaning)
      function walkPair(a, b, pts, speed) {
        const off = (pp, o) => offset([[a.S.x, a.S.z]].concat(pp), o).slice(1);
        const p0 = [(a.S.x + b.S.x) / 2, (a.S.z + b.S.z) / 2];
        const way = [p0].concat(pts);
        const t = Math.max(a.S.T, b.S.T);
        a.S.holdTo(t, stand(a.f, a.S.x, a.S.z, a.S.yaw)); b.S.holdTo(t, stand(b.f, b.S.x, b.S.z, b.S.yaw));
        const L = plen(way), dur = L / speed;
        okPairs.push([a.S.name, b.S.name, t - 1, t + dur + 2]);
        a.S.walk(off(way.slice(1), 0.42), plen([[a.S.x, a.S.z]].concat(off(way.slice(1), 0.42))) / dur, a.f, {});
        b.S.walk(off(way.slice(1), -0.42), plen([[b.S.x, b.S.z]].concat(off(way.slice(1), -0.42))) / dur, b.f, { base: () => ({ lean: 0.12, hx: 0.12 }) });
        return t + dur;
      }

      // ---- the Lions' dusk: who fetches whom ----
      // LS 3 and 4 carry LS 1 (the bridge's end) back to the pavises; LS 5 helps LS 2 (east of the deck's end), LS 7
      // helps LS 0 (west); archers 3 and 4 carry LS 6 (fallen on the march, lane 0); archer 1 helps LS 8, archer 5
      // helps LS 9 (in the gap); archer 0 helps archer 2, archer 7 helps archer 6.
      const lionHomeAt = {};
      const toPav = [[0, 13.5], [0, 20.4]];
      for (const A of LA) {
        if (laFallen[A.i]) continue;
        const sheafPluck = A.S.T;
        void sheafPluck;
      }
      // archers who fetch someone: off from their pavise
      const LA_H = (i) => LA[i];
      const lsH = (i) => LS[i];
      // the carry of LS 6 (lane 0, fallen on the march, z about 10-11.5)
      // the two in the lane at the bridge's end first: the one fallen on the march (farther south) is carried off
      // first, then the one at the deck's end; the carriers come in from the sides
      {
        const L6 = lsFallen[6], m6 = bodyMid(L6);
        carry(lsH(6), L6, LA_H(3), LA_H(4), [[m6[0] * 0.5, m6[1] + 3.0], [0, 16.0], [0, 20.4], [-1.4, 22.8]], DP.helpersOut[0] + 2.6, 0.9,
          [[-6.8, 18.6], [-2.6, 14.6], [m6[0] - 0.9, m6[1] + 2.4]], [[6.6, 18.6], [2.6, 14.6], [1.6, m6[1] - 1.2], [m6[0] + 0.5, m6[1] - 1.5]]);
        const L1 = lsFallen[1], m1 = bodyMid(L1);
        carry(lsH(1), L1, lsH(3), lsH(4), [[m1[0] + 0.5, m1[1] + 2.6], [1.6, 13.0], [2.4, 16.5], [2.4, 20.2], [2.6, 22.4]], DP.helpersOut[0] + 9.6, 0.95,
          [[-2.6, 17.0], [-2.2, 12.2], [-1.4, m1[1] + 1.6]], [[2.6, 17.0], [2.4, 11.0], [1.4, m1[1] - 1.5], [0.4, m1[1] - 1.4]]);
      }
      helpUp(lsH(2), lsFallen[2], lsH(7), -1, DP.helpersOut[0] + 4.0, [[3.9, 17.4], [4.2, 10.0]]);
      helpUp(lsH(0), lsFallen[0], lsH(5), 1, DP.helpersOut[0] + 4.6, [[-3.9, 17.4], [-4.2, 10.0]]);
      helpUp(lsH(8), lsFallen[8], LA_H(1), -1, DP.helpersOut[0] + 5.5, [[-14.8, 21.4], [-2.6, 21.4]]);
      helpUp(lsH(9), lsFallen[9], LA_H(5), 1, DP.helpersOut[0] + 5.0, [[11.0, 21.4], [2.6, 21.4]]);
      helpUp(LA_H(2), laFallen[2], LA_H(0), 1, DP.helpersOut[0] + 3.0, [[-18.0, 19.2]]);
      helpUp(LA_H(6), laFallen[6], LA_H(7), -1, DP.helpersOut[0] + 3.0, [[18.4, 19.2]]);
      // home: the pairs walk back behind the pavises, then on up the trodden way to the tents in the falling dark
      // (each group up its own lane, east of the gun line's end, to the tents)
      const HOMEPATH = (x, ln) => [[x, 24], [-2.4 + 1.9 * ln, 31], [-3.4 + 1.9 * ln, 42], [-6.0 + 1.6 * ln, 52]];
      const pairs = [[lsH(7), lsH(2), 3.2, 2, 5], [lsH(5), lsH(0), -3.2, 2, 2], [LA_H(1), lsH(8), -1.6, 0, 1], [LA_H(5), lsH(9), 1.6, 1, 4], [LA_H(0), LA_H(2), -12.5, 0, 0], [LA_H(7), LA_H(6), 16.2, 1, 6]];
      for (const [a, b, x, tent, ln] of pairs) {
        const pts = [[x * 0.95, 14.8], [x, 20.5]].concat(HOMEPATH(x, ln));
        if (Math.abs(x) > 8) pts.splice(0, 2, [x, 19.6]);
        walkPair(a, b, pts, 1.3);
        for (const g of [a, b]) lionHomeAt[g.S.name] = intoTent(g.S, g.f, tent, 1.3);
      }
      // the carriers and the carried walk home after
      for (const g of [LA_H(3), LA_H(4), lsH(6)]) { const o = g === lsH(6) ? 0 : g === LA_H(3) ? -0.7 : 0.7; g.S.walk(HOMEPATH(-3.0 + o, 3).map((q, k) => (k ? [q[0] + o, q[1]] : q)), 1.25, g.f, {}); lionHomeAt[g.S.name] = intoTent(g.S, g.f, 0, 1.25); }
      for (const g of [lsH(3), lsH(4), lsH(1)]) { const o = g === lsH(1) ? 0 : g === lsH(3) ? -0.7 : 0.7; g.S.walk(HOMEPATH(2.6 + o, 7).map((q, k) => (k ? [q[0] + o, q[1]] : q)), 1.25, g.f, {}); lionHomeAt[g.S.name] = intoTent(g.S, g.f, 2, 1.25); }

      // ---- the Bulls' dusk ----
      // BS 5 helps BS 0, BS 7 helps BS 2 (both lie at the barbican end of the deck); the rest wait inside
      const bsOut = (g, t, to) => { hideTo(g.S, t); place(g.S, g.fx, -4.4, 0); g.S.walk([[g.fx, -1.0]].concat(to || []), 1.3, g.f, { base: () => MB(g.f) }); };
      for (const g of BS) if (!bsFallen[g.i]) g.S.holdTo(Math.max(g.S.T, g.inAt + 0.1), () => ({ hide: true, pose: P() }));
      bsOut(BS[5], DP.helpersOut[0] + 1.0, [[-0.9, 1.4]]);
      bsOut(BS[7], DP.helpersOut[0] + 1.6, [[0.9, 1.4]]);
      const bInEnd = [];
      bInEnd.push(helpUp(BS[0], bsFallen[0], BS[5], 1, DP.helpersOut[0] + 6.0, [[-0.65, 1.6]], true));
      bInEnd.push(helpUp(BS[2], bsFallen[2], BS[7], -1, DP.helpersOut[0] + 7.0, [[0.65, 1.6]], true));
      // everyone in by allHome, as the gate shuts
      const bullIn = (g, x, t) => { const S = g.S; S.walk([[x, -1.6], [x, GATE_IN]], 1.25, g.f, {}); return S.T; };
      walkPair(BS[5], BS[0], [[-0.95, 0.8], [-0.95, -3.2]], 1.0);
      walkPair(BS[7], BS[2], [[0.95, 0.8], [0.95, -3.2]], 1.0);
      // everyone in under the vault as the gate shuts, then gone (the shut gate hides them)
      const shutAt = T.barbicanGate[1][3];
      for (const g of [BS[5], BS[0], BS[7], BS[2]]) {
        g.S.walk([[g.S.x, Math.min(g.S.z - 0.3, -2.4)]], 1.1, g.f, {});
        g.inAt2 = g.S.T;
        if (g.inAt2 > shutAt - 1.0) warn.push(g.S.name + ' in late ' + g.inAt2.toFixed(1));
        g.S.holdTo(shutAt + 0.3, stand(g.f, g.S.x, g.S.z, g.S.yaw));
      }
      void bullIn; void bInEnd; void toPav;

      // ===================================================================================================================
      // THE LION ARCHERS AND SPEARMEN AT NIGHT AND ON DAY TWO
      // ===================================================================================================================
      // out of the tents in the dawn dark (335-344), about the camp's front until they go out
      const DAWN_OUT = (k) => 336.2 + 0.7 * k;
      const LA_CAMP2 = [[-17.2, 56.4], [-15.4, 55.2], [-13.6, 56.6], [-11.8, 55.3], [-9.6, 56.6], [-7.8, 55.2], [-6.0, 56.5], [-4.2, 55.3]];
      LA.forEach((A, k) => {
        const { i, f, S, W, x, z, face } = A;
        const tent = k < 4 ? 2 : 0;
        // (the four who carried or walked home last are already in)
        if (!(S.name in lionHomeAt)) lionHomeAt[S.name] = intoTent(S, f, tent, 1.2);
        // the sheaves are left at the pavises until night
        A.plants[0][1] = 252 + 0.3 * i;
        const tk = S.name in lionHomeAt ? (k < 4 ? 2 : 3) : tent;
        void tk;
        const [cx, cz] = LA_CAMP2[k];
        outOfTent(S, f, k < 4 ? 2 : 0, DAWN_OUT(k), [[cx, cz]], 1.2);
        // the walk out again (in front of the guns, through the gaps)
        const go = 381 + 0.5 * k;
        idleTo(S, W, go, stand(f, cx, cz, S.yaw));
        const [mx, mz] = A.mx !== undefined ? [A.mx, A.mz] : [cx, 35];
        S.walk([[mx, mz]].concat(laOutPath(i, x, z)), 1.7, f, { endYaw: face });
        S.hold(0.3, stand(f, x, z, face));
        A.plants.push([S.T, MIST + 1 + 0.2 * i]);
        S.hold(2.2, plantHold(f));
        const sq2 = stand(f, x, z, face, null, (ct) => (ct > 509 && ct < 545 ? [x < 0 ? -40 : 34, 20, 0.6] : ct > 470 && ct < 506 ? [10.5, -9, 0.5] : null));
        for (const L of lionV) {
          if (L.t < 400) continue;
          if (!shootsLA(i, L.t)) continue;
          if (L.t - 1.4 < S.T + 0.1) { warn.push(S.name + ' misses volley ' + L.t); continue; }
          idleTo(S, W, L.t - 1.4, sq2);
          S.hold(2.8, shootHigh(f));
          lionLoose.length;  // (the same bows as day one's)
        }
        // the change (after the last volley): pluck the sheaf, lay the bow down, reach for the shield; the archer
        // with his sword (FLA) takes over at the top of the reach
        const tp = S.T + 0.15;
        S.holdTo(tp, sq2);
        A.plants[A.plants.length - 1][1] = tp + 0.6;
        S.hold(G_PLUCK, (s) => ({ pose: pluckP(f, s) }));
        const tl = S.T;
        S.hold(G_LAY, (s) => ({ pose: layP(f, s), tag: layBow(s) }));
        const tg = S.T, ts = tg + G_REACH;
        S.hold(G_REACH, (s) => ({ pose: drawP(f, s), tag: { bowOff: 1 } }));
        A.sq2 = sq2; A.tl = tl; A.ts = ts; A.bowOn = tl + 0.8;
        // where the bow lies: ahead and a little to his left, across his front, as the held bow's frame lies there
        const fw = [Math.sin(face), Math.cos(face)], lv = [Math.cos(face), -Math.sin(face)];
        A.bowAt = [x + fw[0] * 0.62 + lv[0] * 0.22, z + fw[1] * 0.62 + lv[1] * 0.22];
        // the archer with his sword: hidden until the change (holding the gesture's pose, so the Script's blend has
        // nothing to blend), then the draw
        const fM = mkSoldier('FLA', 'lion', 'archer', i % 4, true);
        const SM2 = new K.Script(x, z, face, 'lionArcherSword' + i);
        SM2.holdTo(ts, (s, I) => ({ hide: true, x, z, yaw: face, pose: drawP(fM, I.ct - tg) }));
        SM2.hold(G_DRAW, (s, I) => ({ pose: drawP(fM, I.ct - tg) }));
        A.M = { i, f: fM, S: SM2, W: [], A };
      });
      // LS at night: from the tents to the woods (unseen) for day two's column
      const COLP = S0.paths.column, COLL = S0.lengths.column, C2 = T.column;
      const COLR = round(COLP, 3);
      // the column's foot: three squadrons, two abreast, 1.3 m between rows (squadron k's head at order.squadrons[k])
      const SQ = C2.order.squadrons;
      const COLUMN = [];      // { g, sq, row, lat }
      // squadron 0: LS 0-5; squadron 1: LS 6-9 and column archer 0; squadron 2: column archers 1-4
      for (let i = 0; i < 10; i++) COLUMN.push({ g: LS[i], sq: i < 6 ? 0 : 1, row: i < 6 ? i >> 1 : (i - 6) >> 1, lat: i % 2 ? -0.6 : 0.6 });
      const LCA = [];
      for (let j = 0; j < 5; j++) {
        const f = mkSoldier('LCA', 'lion', j < 2 ? 'longspear' : 'archer', (j + 1) % 4);
        const S = new K.Script(COLP[0][0], COLP[0][1], 0, 'columnArcher' + j);
        const g = { i: j, f, S, W: [], sheaf: null };
        LCA.push(g);
        // (decision 25: column archers 0 and 1 are long spearmen; they march last, 3.6 m behind the archers, as their
        // levelled points reach 3 m ahead)
        COLUMN.push({ g, sq: 2, row: j < 2 ? 3.8 : j === 4 ? 1 : 0, lat: j < 2 ? (j ? 0.6 : -0.6) : j === 4 ? 0 : (j === 2 ? 0.6 : -0.6) });
      }
      // the column marches in: each man's walk starts at the path's start (deep in the woods) at its time
      const colStart = (c) => C2.start + (SQ[c.sq] + 1.3 * c.row) / C2.speed;
      // after the column: S0 works round huts 2-4 then goes to the east line; S1 and S2 go straight on to the west line
      const HUTS = S0.huts.at, HRISE = T.huts.rise;
      const AS = S0.assault;
      const EAST_X = [15.6, 18.0, 20.4, 22.8, 25.2, 27.6];
      const WEST = [  // [line x, gap x] (west of the pavise line, or through its gaps)
        [-29.0, -29.0], [-27.0, -27.0], [-25.0, -25.0], [-23.0, -23.0], [-18.1, -18.1],   // the archers
        [-14.4, -14.4], [-10.6, -10.6], [-8.4, -6.9], [-6.0, -6.9],                       // the spearmen
      ];
      const westOf = (c) => (LCA.includes(c.g) ? WEST[c.g.i] : WEST[5 + (c.g.i - 6)]);
      // the west route: from the column's end past T2's north side and the camp's front, between the guns, to the
      // pavise line
      const ROUTE_W = [[36, 67], [31, 58], [22, 51.5], [8, 50.5], [-2.5, 44], [-8.8, 36], [-10.25, 31.2]];
      COLUMN.forEach((c) => {
        const { g } = c, S = g.S, f = g.f;
        const t0 = colStart(c);
        if (g.f.role === 'spear') {
          // (LS: from the tent, unseen, to the woods)
          S.holdTo(Math.max(S.T, 300), () => ({ hide: true, pose: P() }));
        }
        hideTo(S, t0);
        const path = offset(COLR, c.lat);
        place(S, path[0][0], path[0][1], yawTo(path[0][0], path[0][1], path[1][0], path[1][1]));
        const tail = c.sq === 0 ? null : 'west';
        let pts = path.slice(1);
        if (tail === 'west') {
          const [lx, gx] = westOf(c);
          const zs = 21.0 + 1.5 * (WEST.indexOf(westOf(c)) % 2);
          pts = pts.concat(offset(ROUTE_W, c.lat).slice(1), [[-10.25 + c.lat, 25.8], [gx + 0.4, 25.8 + 0.5 * c.lat], [gx, zs]]);
          S.walk(pts, C2.speed, f, { endYaw: PI, base: () => (f.role === 'spear' ? SP.march : f.role === 'longspear' ? SHOULDER : null) });
          g.assembly = [gx, zs]; g.line = [lx, AS.west.z];
        } else {
          // squadron 0 turns off at the foot of the hill (where the carts do) for the huts
          S.walk(slice([[S.x, S.z]].concat(pts), 0, 68.5 - 1.4 * c.row).slice(1), C2.speed, f, { base: () => MB(f) });
        }
        g.colEnd = S.T;
      });
      // squadron 0 at the huts (hut 2, 3 and 4 rise 398-414: two men at each, working the boughs in)
      const HUTW = [2, 2, 4, 4, 3, 3];
      COLUMN.filter((c) => c.sq === 0).forEach((c, k) => {
        const { g } = c, S = g.S, f = g.f, h = HUTW[k], [hx, hz] = HUTS[h];
        // two to a hut, on its side toward the road, the left-hand man on the north
        const wx = hx + (c.lat > 0 ? -0.9 : 0.9), wz = hz + (h === 4 ? 2.65 : -2.65), wy = yawTo(wx, wz, hx, hz);
        S.walk([[wx, wz]], 1.8, f, { endYaw: wy });
        const [r0, r1] = HRISE[h];
        S.holdTo(Math.max(S.T + 0.5, r0), stand(f, wx, wz, wy));
        S.holdTo(Math.max(S.T + 3, r1 + 1), (s, I) => ({ pose: workP(f, I.t, k) }));
        g.hut = [wx, wz, wy];
        idleTo(S, g.W, 433.5 + 1.2 * k, stand(f, wx, wz, wy, null, (ct) => (ct > 452 ? [10, 10, 0.6] : null)));
        // to the east line: round the parked causeway pavises' east end, to the line on the south bank
        const lx = EAST_X[k];
        const lo = 0.75 * (k - 5);
        const wayE = [[40 + lo, 58], [34.5 + lo, 44], [31.5 + lo * 0.8, 30], [30.2 + lo * 0.5, 21.6], [lx + 1.2, AS.east.z + 2.6], [lx, AS.east.z]];
        S.walk(wayE, plen([[wx, wz]].concat(wayE)) / (T.allAtOnce.assaultMarch[1] - 0.5 - S.T), f, { endYaw: PI, base: () => MB(f) });
        g.line = [lx, AS.east.z];
      });
      // the west line: wait at the assembly behind the pavises, then march to the bank together (assaultMarch)
      const AM = T.allAtOnce.assaultMarch;
      // falls on the shore (Bull 'shore' volleys with falls) and in the clash: by man
      const shoreV = bullV.filter((v) => v.aim === 'shore' && v.falls > 0);
      // 465: column archer 3, on the march (integration: one, not two, toward decision 20's balance); 479: east-line
      // spearmen 0 and 5; 493: column archer 2 and LS 9
      const SHORE_FALL = new Map([[LCA[3], shoreV[0]], [LS[0], shoreV[1]], [LS[5], shoreV[1]], [LCA[2], shoreV[2]], [LS[9], shoreV[2]]]);
      const shoreCrouch = (f) => (f.role === 'archer' ? AR.duck : f.role === 'longspear' ? LSP.brace : SHIELD_UP);
      const BULL_SHORE = bullV.filter((v) => v.aim === 'shore');
      for (const c of COLUMN) {
        const { g } = c, S = g.S, f = g.f, isWest = !!g.assembly;
        if (isWest) {
          const [gx, zs] = g.assembly, [lx, lz] = g.line;
          idleTo(S, g.W, AM[0] + 0.2 * (c.row + c.sq), stand(f, gx, zs, PI, null, () => [0, -10, 0.4]));
          const sv = SHORE_FALL.get(g);
          if (sv && sv.t + sv.flight < AM[1]) {
            // felled on the march to the bank
            const tf = sv.t + sv.flight, frac = (tf - S.T - 0.2) / (AM[1] - S.T);
            const px = lerp(gx, lx, SM(frac)), pz = lerp(zs, lz, frac);
            S.walk([[gx, Math.min(zs - 0.5, 13.6)], [px, pz]].filter((q, k2) => k2 === 1 || q[1] > pz), (plen([[gx, zs], [px, pz]])) / (tf - S.T), f, { base: () => (f.role === 'spear' ? SP.march : null) });
            const Lf = fall(S, f, S.x, S.z, PI, 0.3 * (hsh(g.i, 4) - 0.5), undefined);
            g.fellAt = tf; g.L = Lf;
            if (g.arrowWin) g.arrowWin.push([tf + 1.4, CYC]);
            noteFall(Lf, { t: tf, side: 'lion', kind: f.role, volley: volleyIndex('bull', 'shore', sv.t), until: 'mist' });
            continue;
          }
          S.walk([[gx, 13.4], [lx, lz + 1.4], [lx, lz]], plen([[gx, zs], [gx, 13.4], [lx, lz + 1.4], [lx, lz]]) / (AM[1] - S.T), f, { endYaw: PI, base: () => (f.role === 'spear' ? SP.march : null) });
        }
      }
      // on the bank: crouch at each Bull 'shore' volley as it lands; the archers shoot their waves; some fall
      const CW2 = (ct) => (ct > 509 && ct < 545 ? [34, 22, 0.7] : null);
      const clashL = new Set([LS[6], LS[7], LS[8], LS[1], LS[2], LS[3], LS[4]]);
      for (const c of COLUMN) {
        const { g } = c, S = g.S, f = g.f;
        if (g.L) continue;
        const [lx, lz] = g.line;
        const sq = stand(f, lx, lz, PI, null, CW2);
        const sv = SHORE_FALL.get(g);
        for (const L of lionV.concat(BULL_SHORE).sort((a, b) => a.t - b.t)) {
          if (L.t < 470) continue;
          if (clashL.has(g) && L.t > 507) break;
          if ((g === LCA[0] || g === LCA[1] || g === LCA[4]) && L.t > 504) break;
          if (L.side === 'lion') {
            if (f.role !== 'archer' || wave2[L.t] !== 'C') continue;
            if (L.t - 1.4 < S.T + 0.1) continue;
            idleTo(S, g.W, L.t - 1.4, sq);
            S.hold(2.8, shootHigh(f));
            continue;
          }
          const land = L.t + L.flight;
          if (land - 1.0 < S.T + 0.05) continue;
          if (sv === L) {
            idleTo(S, g.W, land - 0.05, sq);
            const Lf = fall(S, f, lx, lz, PI, 0.3 * (hsh(g.i, 7) - 0.5), undefined);
            g.fellAt = land; g.L = Lf;
            if (g.arrowWin) g.arrowWin.push([land + 1.4, CYC]);
            noteFall(Lf, { t: land, side: 'lion', kind: f.role, volley: volleyIndex('bull', 'shore', L.t), until: 'mist' });
            break;
          }
          idleTo(S, g.W, land - 1.0, sq);
          S.hold(2.1, (s, I) => ({ pose: mix(PZ(f, shoreCrouch(f)), PZ(f), SM((s - 1.5) / 0.6)) }));
        }
      }

      // ===================================================================================================================
      // DAY TWO'S FIGHT ON FOOT (clash2, decision 25): the shield walls at the bridge foot, and either side of them on
      // the south bank, pairs and small groups duelling (swordsmen, archers with their swords, the long-spear ranks).
      // Blows land on shields and swords, never on anyone; four fall on each side, toy-soldier fashion, and lie still.
      // ===================================================================================================================
      const C2W = T.clash2, SO = T.standOff, LL = T.lionsLeave;
      // the first Bull spearman unhides in the gate passage once every figure on the walls has gone down the stairs
      // (rig BW dark from then; armies.check() warns if not)
      const FB_OUT_W = 512.75;
      // the Lions' wall: front z 9.2 at four lanes, LS 4 behind; LS 7 and 8 (swordsmen) fight beside it
      const LW2 = new Map([[LS[6], [-1.95, 9.2]], [LS[1], [-0.65, 9.2]], [LS[2], [0.65, 9.2]], [LS[3], [1.95, 9.2]], [LS[4], [0, 10.4]]]);
      const footL = C2W.footFalls.filter((q) => q.side === 'lion').map((q) => q.t), footB = C2W.footFalls.filter((q) => q.side === 'bull').map((q) => q.t);
      const LOCK2 = 522.5;
      const PUSH2 = [];
      { let t = LOCK2 + 0.6; let k = 0; while (t < C2W.shieldWalls[1] - 0.8) { PUSH2.push([t, [0.12, -0.1, 0.1, -0.12, 0.11, -0.09][k % 6]]); t += 0.95 + 0.22 * Math.sin(k * 1.7); k++; } }
      const push2 = (ct) => { let c = 0; for (const [t0, dz] of PUSH2) c += dz * SM((ct - t0) / 0.42); return Math.max(-0.25, Math.min(0.25, c)); };
      const L2FALL = new Map([[LS[3], [footL[0], 1]], [LS[6], [footL[1], -1]]]);
      for (const [g, [wx, wz]] of LW2) {
        const S = g.S, f = g.f;
        if (g.L) { warn.push('clash man fell before ' + S.name); continue; }
        S.walk([[S.x + (wx - S.x) * 0.25, 9.0 + (S.x > 0 ? 0 : -0.1)], [wx + (wx > 0 ? 0.6 : -0.6), wz + 0.3], [wx, wz]], Math.max(1.4, plen([[S.x, S.z], [wx, 9.0], [wx, wz]]) / (517.6 + (g === LS[4] ? 1.6 : 0) - S.T)), f, { endYaw: PI, base: () => MB(f) });
        S.holdTo(LOCK2, () => ({ pose: PZ(f, BB(f)) }));
        const hold2 = (s, I) => ({ x: wx, z: wz + push2(I.ct), yaw: PI, pose: wallPose(f, I.ct, g.i, 'lion', LOCK2, PUSH2, false) });
        const lf = L2FALL.get(g);
        if (lf) {
          S.holdTo(lf[0], hold2);
          const Lf = fall(S, f, wx, wz + push2(lf[0]), PI, outBias(PI, lf[1]) - 0.65 * lf[1], undefined);
          g.fellAt = lf[0]; g.L = Lf;
          noteFall(Lf, { t: lf[0] + 1.95, side: 'lion', kind: 'spear', volley: -1, until: 'mist' });
          continue;
        }
        S.holdTo(SO.call + 0.4, hold2);
        g.cwz = wz;
      }
      // the Bulls' wall over the bridge's end (sally2.spearsOut; the gate's open from 512.5): front z 8.0 at four lanes,
      // two behind on the deck's end (x ±0.65), so the outside lanes of the deck stay open for the men going out to the
      // sides; BS 5 and 6 (swordsmen) run out to the duels
      const BWALL = { 0: [-1.95, 8.0], 1: [-0.65, 8.0], 2: [0.65, 8.0], 3: [1.95, 8.0], 4: [-0.65, 6.8], 7: [0.65, 6.8] };
      const B2FALL = { 0: [footB[0], -1], 3: [footB[1], 1] };
      // (they unhide in the dark of the gate passage only once every figure on the walls has gone down, rig BW being
      // dark from then: FB_OUT_W)
      // (west lane: the long spearmen of rig FB first, the wall's west men, then the runners to the nearer duels; east
      // lane likewise: farther first, so nobody passes anyone already in place)
      const GATE_T = { BLS1: 0, BLS0: 1.4, BS0: 2.15, BS1: 2.9, BS4: 3.65, BAM0: 4.4, BS6: 5.15, BSW1: 5.9,
        BS5: 0.4, BSW2: 1.15, BAM1: 1.9, BS3: 2.65, BS2: 3.4, BS7: 4.15 };
      const BS_OUT = { 0: GATE_T.BS0, 1: GATE_T.BS1, 2: GATE_T.BS2, 3: GATE_T.BS3, 4: GATE_T.BS4, 5: GATE_T.BS5, 6: GATE_T.BS6, 7: GATE_T.BS7 };
      BS.forEach((g, i) => {
        const S = g.S, f = g.f, fx = i === 5 ? 0.6 : i === 6 ? -0.6 : BWALL[i][0] < 0 ? -0.6 : 0.6;
        hideTo(S, FB_OUT_W + 0.05 + BS_OUT[i]);
        place(S, fx, GATE_IN + 2.5, 0);
        g.fx = fx;
        if (!BWALL[i]) return;                // (the swordsmen: below)
        const [bx, bz] = BWALL[i];
        // (down the middle of the deck, then out to the front rank's outside lanes on the bank)
        const mid = [bx < 0 ? -0.6 : 0.6, Math.min(bz - 0.7, 7.3)];
        const spd = plen([[fx, GATE_IN + 2.5], [fx, -1.2], mid, [bx, bz]]) / (LOCK2 - 0.5 - S.T);
        S.walk([[fx, -1.2], mid, [bx, bz]], spd, spd > 2.2 ? { stride: 1.1, gait: (ph, amt) => f.gait(ph, amt, Object.assign({ run: 1 }, MB(f))) } : f, { endYaw: 0, base: () => MB(f) });
        S.holdTo(LOCK2, () => ({ pose: PZ(f, BB(f)) }));
        const hold2 = (s, I) => ({ x: bx, z: bz + push2(I.ct), yaw: 0, pose: wallPose(f, I.ct, i, 'bull', LOCK2, PUSH2, false) });
        if (B2FALL[i]) {
          const [tf, out] = B2FALL[i];
          S.holdTo(tf, hold2);
          const Lf = fall(S, f, bx, bz + push2(tf), 0, outBias(0, out), undefined);
          g.L2 = Lf;
          noteFall(Lf, { t: tf + 1.95, side: 'bull', kind: 'spear', volley: -1, until: 'mist' });
          // (lies still until the final mist)
          S.holdTo(HOME - 4 + 0.3 * i, lie(f, Lf));
          hideTo(S, CYC);
          return;
        }
        S.holdTo(SO.call + 1.0, hold2);
        // they hold the bridge foot while the Lions go back, stand, then chase them to the camp's edge
        S.holdTo(T.chase[0] - 0.4 + 0.2 * i, (s, I) => ({ pose: I.ct < SO.call + 2 ? mix(wallPose(f, I.ct, i, 'bull', LOCK2, PUSH2, false), PZ(f, MB(f)), SM((I.ct - SO.call - 1) / 1)) : idleP(f, I.t, MB(f)) }));
        const k = { 1: 1, 2: 2, 4: 3, 7: 4 }[i];
        const ex = -4.0 + 2.6 * k, ez = 46.5 + 0.8 * (k % 2);
        S.walk([[bx * 0.7, 12.5], [lerp(bx, ex, 0.2) * 0.5, 16.2], [lerp(0, ex, 0.5), 30], [ex, ez]], 3.4, { stride: 1.1, gait: (ph, amt) => f.gait(ph, amt, Object.assign({ run: 1 }, MB(f))) }, { endYaw: 0 });
        S.hold(1.0, () => ({ pose: PZ(f, MB(f)) }));
        const cheerEnd = MIST + 0.6 + 0.3 * k;
        S.holdTo(cheerEnd, (s, I) => ({ pose: (Math.floor((I.ct - 570) / 3.3) + i) % 3 === 2 ? idleP(f, I.t) : cheerPose(f, I.t, i, 'spear') }));
        hideTo(S, CYC);
      });

      // ---------- the Bulls who come out after the spearmen (rig FB: on stage only once every figure on the walls
      // (rig BW) has gone down the stairs, so the two never draw together): the archers of the south-west tower with
      // their short swords, two swordsmen, two long spearmen ----------
      const FBX = [];
      const mkFB = (name, role, melee, v) => { const f = mkSoldier('FB', 'bull', role, v, melee); const g = { i: FBX.length, f, S: new K.Script(0, GATE_IN, 0, name), W: [], name }; FBX.push(g); return g; };
      const BAM0 = mkFB('bullArcherSword0', 'archer', true, 1), BAM1 = mkFB('bullArcherSword1', 'archer', true, 2);
      const BSW1 = mkFB('bullSword1', 'sword', false, 0), BSW2 = mkFB('bullSword2', 'sword', false, 2);
      const BLS0 = mkFB('bullLongspear0', 'longspear', false, 3), BLS1 = mkFB('bullLongspear1', 'longspear', false, 1);
      const FB_OUT = FB_OUT_W + 0.05;
      const SPRX = [-18.6, -22.0];          // the long-spear ranks' two files (x), the farthest out on the west
      // out of the gate at a run, down the deck's outside lane, off its end onto the bank and along it to their places
      // (z: the lane along the bank; the long spearmen keep 4 m behind the man ahead, their points 3 m in front)
      function sallyOut(g, tOut, side, to, lane, endYaw) {
        const S = g.S, f = g.f, sx = side < 0 ? -0.6 : 0.6;
        hideTo(S, tOut);
        place(S, sx, GATE_IN + 2.5, 0);
        const pts = [[sx, -1.6], [side * 1.55, -0.4], [side * 1.55, 6.1], [side * 3.0, 6.7]].concat(lane || [], [to]);
        S.walk(pts, 3.0, { stride: 1.15, gait: (ph, amt) => f.gait(ph, amt, { run: 1 }) }, { endYaw });
        return S.T;
      }
      const runB = (f) => ({ stride: 1.15, gait: (ph, amt) => f.gait(ph, amt, { run: 1 }) });

      // ---------- the duels: a group is a few Bulls (facing south) and a few Lions (facing north) across the line
      // between them; they trade blows in beats (one strikes, the other blocks or parries as the blow lands), and with
      // each blow that lands the whole group gives ground a step one way or the other ----------
      const FK = {
        sword: { sd: SS.DUR.sword.strike, hit: 0.5 * SS.DUR.sword.strike, gu: 'block', gd: SS.DUR.sword.block, jar: 0.42 * SS.DUR.sword.block },
        archerMelee: { sd: SS.DUR.archerMelee.strike, hit: 0.48 * SS.DUR.archerMelee.strike, gu: 'parry', gd: SS.DUR.archerMelee.parry, jar: 0.42 * SS.DUR.archerMelee.parry },
      };
      // (the rangers: their sword cut and their parry, CHARACTERS.ranger)
      if (CH.ranger) { const D = CH.ranger.DUR; FK.ranger = { sd: D.strike, hit: 0.48 * D.strike, gu: 'parry', gd: D.parry, jar: 0.42 * D.parry }; }
      const kindOf = (f) => (f.rangerFig ? 'ranger' : f.melee ? 'archerMelee' : f.role);
      const GROUPS = [];
      // o: { name, C: [x, z], d (Bull line to Lion line), bulls: [[g, across]], lions: [[g, across]], seed, falls: Map(g → t) }
      function group(o) {
        const G = Object.assign({ moves: [], members: [] }, o);
        for (const [g, ac] of o.bulls) G.members.push({ g, side: 'bull', ac, kind: kindOf(g.f), acts: [], fallAt: o.falls && o.falls.get(g) });
        for (const [g, ac] of o.lions) G.members.push({ g, side: 'lion', ac, kind: kindOf(g.f), acts: [], fallAt: o.falls && o.falls.get(g) });
        G.byG = new Map(G.members.map((m) => [m.g, m]));
        G.drift = (ct) => { let c = 0; for (const mv of G.moves) c += mv.dz * SM((ct - mv.t) / mv.dur); return c; };
        G.posAt = (m, ct, out) => { out[0] = G.C[0] + m.ac; out[1] = G.C[1] + (m.side === 'bull' ? -G.d / 2 : G.d / 2) + G.drift(ct); return out; };
        GROUPS.push(G);
        return G;
      }
      const alive = (m, t) => !m.fallAt || t < m.fallAt - 0.05;
      // the beats, from t0 to t1, with each fall's last blow timed so that his guard ends as he falls
      function schedule(G) {
        let t = G.t0 + 0.5, drift = 0, n = 0;
        const falls = G.members.filter((m) => m.fallAt).sort((a, b) => a.fallAt - b.fallAt);
        const pick = (side, tt) => G.members.filter((m) => m.side === side && alive(m, tt + 2.5));
        const beat = (att, def, ta) => {
          const a = FK[att.kind], dk = FK[def.kind], gs = ta + a.hit - dk.jar;
          att.acts.push({ t: ta, n: 'st' }); def.acts.push({ t: gs, n: 'gu' });
          const dz = att.side === 'bull' ? 0.28 : -0.28;
          if (Math.abs(drift + dz) < 0.8) { G.moves.push({ t: ta + a.hit + 0.04, dur: 0.55, dz }); drift += dz; }
          return Math.max(ta + a.sd, gs + dk.gd);
        };
        const nearest = (att, side, tt) => { const c = pick(side, tt); c.sort((p, q) => Math.abs(p.ac - att.ac) - Math.abs(q.ac - att.ac) || p.ac - q.ac); return c[0]; };
        let fi = 0, side = hsh(G.seed, 1) < 0.5 ? 'bull' : 'lion';
        const rot = { bull: 0, lion: 0 }, rotD = { bull: 0, lion: 0 };
        for (;;) {
          const nf = falls[fi];
          // the decisive blow for the next fall: his guard ends at fallAt
          let tDec = 1e9, decA = null;
          if (nf) {
            decA = nearest(nf, nf.side === 'bull' ? 'lion' : 'bull', nf.fallAt - 3);
            const a = FK[decA.kind], dk = FK[nf.kind];
            tDec = nf.fallAt - dk.gd - a.hit + dk.jar;
          }
          const tEnd = Math.min(tDec - 0.25, G.t1 - 0.3);
          // ordinary beats while one more fits
          for (;;) {
            if (drift > 0.5) side = 'lion'; else if (drift < -0.5) side = 'bull';
            const atts = pick(side, t), defs = pick(side === 'bull' ? 'lion' : 'bull', t);
            if (!atts.length || !defs.length) break;
            // (a lone man turns from one of the pair to the other)
            const att = atts[(rot[side]++) % atts.length], def = atts.length === 1 && defs.length > 1 ? defs[(rotD[side]++) % defs.length] : nearest(att, side === 'bull' ? 'lion' : 'bull', t);
            if (t + 1.5 > tEnd) break;
            const end = beat(att, def, t);
            n++;
            t = end - 0.1 + 0.25 + 0.85 * hsh(G.seed, n);
            side = hsh(G.seed + 3, n) < 0.72 ? (side === 'bull' ? 'lion' : 'bull') : side;
          }
          if (!nf) break;
          if (tDec < t - 0.05) warn.push(G.name + ': the blow before ' + nf.g.S.name + "'s fall comes " + (t - tDec).toFixed(2) + ' s early');
          beat(decA, nf, Math.max(tDec, t - 0.3));
          t = nf.fallAt + 1.8;
          fi++;
          if (!pick('bull', t).length || !pick('lion', t).length) break;
        }
      }
      // one fighter's pose at ct: in guard (breathing, the weapon bobbing, the eyes on the other man), a strike or a
      // guard laid over it with soft edges, and the feet stepping as the group gives ground
      const PP = [0, 0], PQ = [0, 0];
      function fighterPose(G, m, ct, t) {
        const f = m.g.f, K2 = FK[m.kind];
        const p = f.anim.ready(t);
        const st = P(Object.assign({}, f.base, m.kind === 'sword' ? SWD.ready : AMP.ready));
        p.hy = lerp(st.hy, p.hy, 0.3); p.hz = lerp(st.hz, p.hz, 0.3);
        let q = p;
        for (const a of m.acts) {
          const dur = a.n === 'st' ? K2.sd : K2.gd;
          if (ct >= a.t && ct < a.t + dur) {
            const u = (ct - a.t) / dur, act = a.n === 'st' ? f.anim.strike(u) : f.anim[K2.gu](u);
            q = mix(p, act, win(ct - a.t, 0, dur, 0.22));
            break;
          }
          if (a.t > ct) break;
        }
        // the steps: the feet follow the drift (forward for whoever advances, backward for whoever gives ground)
        const dsp = (m.side === 'bull' ? 1 : -1) * G.drift(ct), v = Math.abs(G.drift(ct + 0.05) - G.drift(ct - 0.05)) / 0.1;
        const amt = clamp(v / 0.7, 0, 1);
        if (amt > 0.01) {
          const g2 = f.gait(dsp / (0.6 * f.stride) * TAU, amt, null), w = Math.min(1, amt * 1.6);
          for (const k of ['lf0', 'lf1', 'k0', 'k1']) q[k] = lerp(q[k], g2[k], w);
        }
        return q;
      }
      // facing: the middle of the other side's men still standing (turning smoothly as one falls)
      function faceAt(G, m, ct) {
        G.posAt(m, ct, PP);
        let sx = 0, sz = 0, sw = 0;
        for (const o of G.members) {
          if (o.side === m.side) continue;
          const w = o.fallAt ? 1 - SM((ct - o.fallAt + 0.5) / 1.5) : 1;
          if (w <= 0) continue;
          G.posAt(o, o.fallAt ? Math.min(ct, o.fallAt) : ct, PQ);
          sx += PQ[0] * w; sz += PQ[1] * w; sw += w;
        }
        return sw > 0.001 ? yawTo(PP[0], PP[1], sx / sw, sz / sw) : (m.side === 'bull' ? 0 : PI);
      }
      // the hold that runs a fighter through his group's duel, from where he stands until `to`
      const duelHold = (G, m) => (s, I) => {
        const ct = I.ct;
        G.posAt(m, ct, PP);
        return { x: PP[0], z: PP[1], yaw: faceAt(G, m, ct), pose: fighterPose(G, m, ct, I.t) };
      };

      // the groups (x across the bank; Bulls at z C - d/2, Lions at C + d/2). Clear of the fallen of the morning (LS 9
      // at (-6, 10-11.8), LCA 2 at (-25, 10-11.8), carrier 9 at (13.6, 10.3-12.1), LS 0 at (15.6, 10-11.8), carrier 8
      // at (17.4-19.2, 6.4)) and of the knights' meadow (x over 26)
      const LAg = (k) => LA[k].M;
      const DUELS = [
        { name: 'westMid', C: [-14.6, 7.75], d: 1.6, bulls: [[BAM0, 0]], lions: [[LAg(0), -0.8], [LAg(1), 0.8]], seed: 2.1 },
        { name: 'westOne', C: [-11.0, 7.75], d: 1.6, bulls: [[BS[6], 0]], lions: [[LAg(2), 0]], seed: 1.3, falls: new Map([[BS[6], 535.5]]) },
        { name: 'westNear', C: [-7.8, 7.75], d: 1.6, bulls: [[BSW1, 0]], lions: [[LS[8], -0.8], [LAg(3), 0.8]], seed: 3.7, falls: new Map([[LS[8], 531.6]]) },
        { name: 'eastNear', C: [6.8, 7.75], d: 1.6, bulls: [[BAM1, 0]], lions: [[LS[7], 0]], seed: 4.4, falls: new Map([[LS[7], 539.5]]) },
        { name: 'eastMid', C: [11.2, 7.75], d: 1.6, bulls: [[BSW2, 0]], lions: [[LAg(4), -0.8], [LAg(5), 0.8]], seed: 5.9 },
        { name: 'eastFar', C: [20.5, 7.75], d: 1.6, bulls: [[BS[5], 0]], lions: [[LAg(6), -0.8], [LAg(7), 0.8]], seed: 6.2, falls: new Map([[BS[5], 542.5]]) },
      ].map(group);
      const GD = {};
      for (const G of DUELS) GD[G.name] = G;
      // ---- getting there ----
      const ARR = new Map();
      const spot = (G, g) => { const m = G.byG.get(g); return G.posAt(m, 0, [0, 0]).slice(); };
      // Bulls out of the gate: the swordsmen BS 5 (east) and 6 (west) first, behind the wall's men; then rig FB
      {
        const e5 = spot(GD.eastFar, BS[5]), w6 = spot(GD.westOne, BS[6]);
        // BS 5 passes south of carrier 8 (lying at 17.4-19.2, 6.4)
        for (const [g, to, lane] of [[BS[5], e5, [[14.0, 5.8], [17.2, 5.2], [19.7, 5.4]]], [BS[6], w6, null]]) {
          const S = g.S, f = g.f, side = to[0] < 0 ? -1 : 1;
          S.walk([[g.fx, -1.6], [side * 1.55, -0.4], [side * 1.55, 6.1], [side * 3.0, 6.7]].concat(lane || [], [to]), 3.0, runB(f), { endYaw: 0 });
          ARR.set(g, S.T);
        }
        // (the archers' twins come out once the walls are empty: see BW below, which checks FB_OUT)
        ARR.set(BAM0, sallyOut(BAM0, FB_OUT + GATE_T.BAM0, -1, spot(GD.westMid, BAM0), null, 0));
        ARR.set(BSW2, sallyOut(BSW2, FB_OUT + GATE_T.BSW2, 1, spot(GD.eastMid, BSW2), null, 0));
        ARR.set(BAM1, sallyOut(BAM1, FB_OUT + GATE_T.BAM1, 1, spot(GD.eastNear, BAM1), null, 0));
        // (the long spearmen along the low lane, stepping south into place, so their points turn over empty ground)
        ARR.set(BLS1, sallyOut(BLS1, FB_OUT + GATE_T.BLS1, -1, [SPRX[1], 6.6], [[-9.0, 5.3], [SPRX[1], 5.3]], 0));
        ARR.set(BLS0, sallyOut(BLS0, FB_OUT + GATE_T.BLS0, -1, [SPRX[0], 6.6], [[-7.5, 5.3], [SPRX[0], 5.3]], 0));
        ARR.set(BSW1, sallyOut(BSW1, FB_OUT + GATE_T.BSW1, -1, spot(GD.westNear, BSW1), null, 0));
      }
      // the Lions: LS 8 steps back out of LS 6's way, then forward; LS 7 behind the wall to the east; the archers with
      // their swords from their pavises once the ram's crew have run past (517)
      {
        const S8 = LS[8].S, f8 = LS[8].f, w8 = spot(GD.westNear, LS[8]);
        S8.walk([[-8.7, 11.4]], 1.0, f8, { endYaw: PI, base: () => SWD.ready });
        S8.holdTo(519.5, (s, I) => ({ pose: idleP(f8, I.t, SWD.ready) }));
        S8.walk([w8], 1.0, f8, { endYaw: PI, base: () => SWD.ready });
        ARR.set(LS[8], S8.T);
        const S7 = LS[7].S, f7 = LS[7].f, e7 = spot(GD.eastNear, LS[7]);
        S7.holdTo(Math.max(S7.T, 509.6), (s, I) => ({ pose: idleP(f7, I.t, SWD.ready) }));
        S7.walk([[-10.0, 12.6], [-4.0, 12.8], [1.0, 12.4], [5.5, 10.4], e7], 1.35, f7, { endYaw: PI, base: () => SWD.ready });
        ARR.set(LS[7], S7.T);
      }
      const ADV = { 0: 518.2, 1: 518.6, 2: 519.0, 3: 518.4, 4: 518.0, 5: 518.8, 6: 518.4, 7: 519.2 };
      for (const A of LA) {
        const M = A.M, S = M.S, f = M.f, G = DUELS.find((q) => q.byG.has(M)), to = spot(G, M);
        S.holdTo(ADV[A.i], (s, I) => ({ pose: f.anim.ready(I.t) }));
        S.walk([to], 1.15, f, { endYaw: PI, base: () => AMP.ready });
        ARR.set(M, S.T);
      }
      // ---- the duels ----
      for (const G of DUELS) {
        G.t0 = Math.max(...G.members.map((m) => ARR.get(m.g))) + 0.6;
        G.t1 = SO.call + 0.15 * GROUPS.indexOf(G);
        schedule(G);
        for (const m of G.members) {
          const S = m.g.S, f = m.g.f;
          // in guard where he stands until the group's first beat
          S.holdTo(G.t0, duelHold(G, m));
          if (m.fallAt) {
            S.holdTo(m.fallAt, duelHold(G, m));
            G.posAt(m, m.fallAt, PP);
            const yaw = faceAt(G, m, m.fallAt);
            // Bulls fall along the bank (head to the west on the west side), Lions straight back
            const yb = m.side === 'bull' ? (G.C[0] < 0 ? PI / 2 : -PI / 2) : 0.15 * (hsh(G.seed, 7) - 0.5);
            const Lf = fall(S, f, PP[0], PP[1], yaw, yb, undefined, 0.45);
            m.g.L = Lf; m.g.fellAt = m.fallAt;
            noteFall(Lf, { t: m.fallAt + 1.95, side: m.side, kind: m.kind, volley: -1, until: 'mist' });
            if (!LS.includes(m.g)) { S.holdTo(HOME - 4 + 0.15 * m.g.i, lie(f, Lf)); hideTo(S, CYC); }
            m.done = true;
            continue;
          }
          S.holdTo(G.t1, duelHold(G, m));
        }
      }
      // ---- the long-spear ranks (west of the wall): the Bulls kneel braced, the Lions thrust; then the Bulls rise and
      // thrust while the Lions give a little ground; then braced again. The points stop well short (4.8 m apart; a
      // thrust reaches 3.1 m) ----
      const SPR = { bulls: [BLS0, BLS1], lions: [LCA[0], LCA[1]], xs: SPRX, zb: 6.6, zl: 11.4 };
      {
        // the Lion long spearmen from the west line, each in his own lane behind the duels (LCA 2 lies at -25,
        // 10-11.8), turning into place from the south so their points sweep only empty ground; across before the
        // archers come forward from the pavises
        const W0 = [[-28.6, 13.9], [SPR.xs[0], 13.9], [SPR.xs[0], SPR.zl]];
        const W1 = [[-26.8, 12.9], [SPR.xs[1], 12.9], [SPR.xs[1], SPR.zl]];
        [W0, W1].forEach((W, k) => {
          const g = LCA[k], S = g.S, f = g.f;
          if (g.L) { warn.push('long spearman fell before the fight ' + S.name); return; }
          if (S.T > 506.0 + 0.4 * k) warn.push(S.name + ' leaves the west line late ' + S.T.toFixed(1));
          S.holdTo(Math.max(S.T, 506.0 + 0.4 * k), (s, I) => ({ pose: idleP(f, I.t) }));
          S.walk(W, 1.6, f, { endYaw: PI });
          ARR.set(g, S.T);
        });
        // LCA 4 (the column archer still with his bow) steps back out of the fight's way
        const g4 = LCA[4];
        if (!g4.L) {
          if (g4.S.T > 505.1) warn.push('LCA 4 late to step back ' + g4.S.T.toFixed(1));
          g4.S.holdTo(Math.max(g4.S.T, 505.0), (s, I) => ({ pose: idleP(g4.f, I.t) }));
          g4.S.walk([[-18.4, 15.0], [-24.0, 16.6]], 1.3, g4.f, { endYaw: PI });
          g4.line = [-24.0, 16.6];
        }
        const t0 = Math.max(...[...SPR.bulls, ...SPR.lions].map((g) => ARR.get(g) || 525)) + 0.5;
        const tRise = t0 + 7.2, tKneel = tRise + 8.6, t1 = SO.call;
        const thr = { lion: [], bull: [] };
        for (let t = t0 + 0.4, k = 0; t < tRise - 1.5; t += 1.55 + 0.35 * hsh(k, 11), k++) thr.lion.push([t, k % 2]);
        for (let t = tRise + 1.2, k = 0; t < tKneel - 1.5; t += 1.6 + 0.3 * hsh(k, 12), k++) thr.bull.push([t, (k + 1) % 2]);
        for (let t = tKneel + 1.3, k = 0; t < t1 - 1.5; t += 1.55 + 0.3 * hsh(k, 13), k++) thr.lion.push([t, k % 2]);
        // the Lions give 0.4 m while the Bulls thrust, and take it back
        const give = (ct) => 0.4 * SM((ct - tRise - 1.0) / 1.2) * (1 - SM((ct - tKneel) / 1.5));
        SPR.thr = thr; SPR.t0 = t0; SPR.tRise = tRise; SPR.tKneel = tKneel;
        const sp = (side, k) => (s, I) => {
          const ct = I.ct, g = SPR[side === 'bull' ? 'bulls' : 'lions'][k], f = g.f;
          let p = f.anim.ready(I.t);
          if (side === 'bull') {
            const braced = 1 - SM((ct - tRise) / 0.9) + SM((ct - tKneel) / 0.9);
            if (braced > 0.001) p = mix(p, f.anim.brace(I.t), clamp(braced, 0, 1));
          }
          for (const [t, who] of thr[side]) if (who === k && ct >= t && ct < t + 1.4) { p = mix(p, f.anim.thrust((ct - t) / 1.4), win(ct - t, 0, 1.4, 0.2)); break; }
          const z = side === 'bull' ? SPR.zb : SPR.zl + give(ct);
          return { x: SPR.xs[k], z, yaw: side === 'bull' ? 0 : PI, pose: p };
        };
        SPR.bulls.forEach((g, k) => { g.S.holdTo(t1, sp('bull', k)); });
        SPR.lions.forEach((g, k) => { if (!g.L) g.S.holdTo(t1, sp('lion', k)); });
      }

      // ---------- after the call (545): the Lions break off and go back; the Bulls who came out go in again ----------
      // the archers back to their pavises, the change back (the shield over the shoulder, the sword away; the bow
      // picked up), and on to the stand-off line with the rest
      const BACK_ORDER = [3, 2, 1, 0, 4, 5, 6, 7];
      for (const A of LA) {
        const M = A.M, S = M.S, f = M.f, k = BACK_ORDER.indexOf(A.i);
        const x0 = S.x, z0 = S.z;
        backStep(S, f, x0, z0 + 0.9, 0.9, PI, AMP.ready, undefined);
        const via = A.i === 6 ? [[18.6, 12.6]] : A.i === 3 ? [[-7.4, 12.0]] : [];
        S.walk(via.concat([[A.x, A.z - 0.5], [A.x, A.z]]), 3.4, { stride: 1.15, gait: (ph, amt) => f.gait(ph, amt, Object.assign({ run: 1 }, AMP.ready)) }, { endYaw: A.face });
        void k;
        const tb = S.T;
        S.hold(G_REACH, (s, I) => ({ pose: sheatheP(f, I.ct - tb) }));
        S.holdTo(CYC, (s, I) => ({ hide: true, pose: sheatheP(f, I.ct - tb) }));
        // the bow archer again
        const SA = A.S, fa = A.f;
        SA.holdTo(tb + G_REACH, (s, I) => ({ hide: true, x: A.x, z: A.z, yaw: A.face, pose: sheatheP(fa, I.ct - tb), tag: { bowOff: 1 } }));
        const tk = SA.T;
        SA.hold(1.4, (s) => ({ pose: pickP(fa, s), tag: pickBow(s) }));
        A.bowOffT = tk + 0.7;
        A.back = SA.T;
      }
      // the Lion long spearmen: once the archers near them have gone by, east behind the wall, through the middle gap in
      // the pavises and up the trodden way, behind the knights riding back (548-552), one after the other 4 m apart
      // (their points need the room)
      // (to walk off the field they shoulder the long spear, upright in the right hand, so its point can't sweep
      // through anyone as they turn among the others; in the stand-off line it's levelled at the Bulls again)
      LCA.slice(0, 2).forEach((g, k) => {
        if (g.L) return;
        const S = g.S, f = g.f;
        S.hold(1.0, (s, I) => ({ pose: mix(f.anim.ready(I.t), PZ(f, SHOULDER), SM(s / 0.9)) }));
        g.walkBase = SHOULDER;
        g.lineX0 = SPR.xs[k];
      });
      // the Bulls who came out: guard a moment, then back along the bank, up the deck's outside lanes, and in
      // (west, nearest first: the swordsman, then the long spearmen 2.4 s apart, then the archer; east: the archer,
      // then the swordsman; all at the same pace, so the gaps hold)
      const FB_IN = [[BSW1, 546.2], [BLS0, 548.6], [BLS1, 550.6], [BAM0, 552.2], [BAM1, 546.4], [BSW2, 547.2]];
      FB_IN.forEach(([g, t0]) => {
        const S = g.S, f = g.f, side = S.x < 0 ? -1 : 1;
        if (g.L) return;
        // (the long spearmen rise from the brace and shoulder their spears to walk in among the others)
        S.holdTo(t0, (s, I) => ({ pose: g.f.role === 'longspear' ? mix(mix(f.anim.brace(I.t), f.anim.ready(I.t), SM((I.ct - SO.call) / 0.9)), PZ(f, SHOULDER), SM((I.ct - t0 + 1.2) / 1.0)) : f.anim.ready(I.t) }));
        const lane = side < 0 ? [[S.x + 0.8, 5.2], [-3.0, 5.4], [-2.4, 6.4], [-1.55, 6.3]] : [[S.x - 0.8, 6.1], [3.0, 6.0], [1.55, 6.1]];
        S.walk(lane.concat([[side * 1.55, -0.4], [side * 0.6, -1.6], [side * 0.6, GATE_IN + 2.5]]), 1.7, f, { base: () => (g.f.role === 'longspear' ? SHOULDER : null) });
        g.inAt = S.T;
        hideTo(S, CYC);
      });
      this.DUELS = DUELS; this.SPR = SPR;
      // the Lions pull back to the stand-off line, stand, and march away; gone under the mist
      const SOL = S0.standOffLine;
      const LINE = [];
      for (const A of LA) LINE.push({ g: A, x0: A.x });
      for (const c of COLUMN) if (!c.g.L) LINE.push({ g: c.g, x0: c.g.cwz !== undefined ? LW2.get(c.g)[0] : c.g.lineX0 !== undefined ? c.g.lineX0 : c.g.line[0] });
      // (the gunners and the ram crew come from the camp: they stand at the east end; added below)
      const SPOT_X = (n) => { const out = [], A = 11.0, Bn = 11.0, tot = A + Bn; for (let k = 0; k < n; k++) { const u = n > 1 ? k / (n - 1) * tot : 0; out.push(u <= A ? -15.5 + u : 15.0 + (u - A)); } return out; };
      // paths to the line: behind the pavises, through the gun line's gaps (west of x -4), round T2 (east of x 17)
      let eastLane = 0, EASTN = 0;
      function toLinePath(x0, z0, sx) {
        const pts = [];
        const sz = SOL.z;
        if (x0 < -20.6 && z0 < 15) { const o = x0 < -28 ? -0.7 : 0.7; return [[x0 - 0.6, 14], [x0 - 0.6, 24], [-27.25 + o * 0.5, 28], [-27.25 + o * 0.5, 33], [-29.5 + o, 38], [-29.5 + o, 51.5 + o], [sx - 1.2, 53.5 + o * 0.5], [sx, sz]]; }
        if (z0 < 15) { const gx = x0 < -4.5 ? [-18.1, -14.4, -10.6, -6.9].reduce((a, b) => (Math.abs(b - x0) < Math.abs(a - x0) ? b : a)) : x0 > 4.5 ? [10.65, 14.4, 18.2, 22.6].reduce((a, b) => (Math.abs(b - x0) < Math.abs(a - x0) ? b : a)) : x0 * 0.6; pts.push([gx, 13.6], [gx, 19.4]); }
        else if (z0 > 26 && x0 < -17) { pts.push([x0 + 0.5, z0 + 2.2], [-31.5, 49.6], [sx, 50.6], [sx, SOL.z]); return pts; }
        else if (z0 < 20.5) pts.push([x0, 23.4]);
        else pts.push([x0, z0 + 1.6]);
        const last = pts[pts.length - 1];
        if (last[0] < -3.5) pts.push([-2.2, 27], [-2.2, 33]);
        if (sx > 13) { const m = eastLane++, L0 = 15.8 - 0.9 * (EASTN - 1 - m); pts.push([L0, 40], [L0 + 0.8, 50.6 - 0.3 * (EASTN - 1 - m)], [sx, sz + 0.9]); }
        else if (sx < -3.5) pts.push([lerp(-2.2, sx, 0.4), 41]);
        pts.push([sx, sz + 0.9], [sx, sz]);
        return pts;
      }
      this.LINE = LINE;

      // ===================================================================================================================
      // RG, RH, RL: THE RANGERS (decisions 28, 29; DESIGN 9, 500-565). Six green foresters (CHARACTERS.ranger tokens:
      // Wat, Hob, Kit, Jack, Tom, Will) gallop out of the western woods' gap on their riding horses (CHARACTERS.horse,
      // livery 'ranger') behind the Bull friends, pull up north of them in the west meadow and get down: they ride to the
      // fight and fight on foot, as English mounted archers did. The horses amble to the woods' edge and graze. The
      // rangers run to the moat's south-west corner and shoot two volleys at three Lion swordsmen hurrying up from the
      // camp to the west end (the arrows go into their shields and the ground, never into anyone), then put their bows
      // on their backs, draw sword and buckler and fight them, two rangers to a Lion, cuts landing on the Lions'
      // shields. One Lion falls, toy-soldier fashion, and lies still until the final mist; no ranger falls. At the Lions'
      // call the other two back away and go home to their tent; the rangers raise their swords in a cheer, put them
      // away, walk back to their horses, mount and ride into the woods before the final mist (gone by 588).
      // Rig RG: the rangers and their arrows; RH: the six horses; RL: the three Lions. Each is drawn only while someone
      // on it shows and the camera can see it (rangersUpdate below).
      // ===================================================================================================================
      const RCH = CH.ranger, HCH = CH.horse;
      const RNG = [], RLN = [], RAR = [];
      this.RNG = RNG; this.RLN = RLN; this.RAR = RAR;
      if (RCH && HCH) {
        const HA = HCH.anim, hyp = Math.hypot, lerpA = (a, b, k) => a + wrapA(b - a) * k;
        // ---- the horses' movers (people.js's): a path eased in and out, sampled once at 60 Hz, its speed driving the
        // stride phase of each gait so the hooves stay planted at any speed ----
        function easeAB(L, dur, ra, rb) {
          ra = Math.min(ra, dur * 0.5); rb = Math.min(rb, dur - ra);
          const v = L / Math.max(1e-6, dur - 0.5 * ra - 0.5 * rb);
          return (s) => {
            if (s <= 0) return 0;
            if (s >= dur) return L;
            if (s > dur - rb && rb > 0) { const u = (dur - s) / rb; return L - v * rb * (u * u * u - 0.5 * u * u * u * u); }
            if (s < ra) { const u = s / ra; return v * ra * (u * u * u - 0.5 * u * u * u * u); }
            return v * (0.5 * ra + (s - ra));
          };
        }
        function roundPts(pts, r) {
          if (pts.length < 3 || !r) return pts.map((p) => [p[0], p[1]]);
          const out = [[pts[0][0], pts[0][1]]];
          for (let i = 1; i < pts.length - 1; i++) {
            const a = pts[i - 1], b = pts[i], c = pts[i + 1];
            const l1 = hyp(b[0] - a[0], b[1] - a[1]), l2 = hyp(c[0] - b[0], c[1] - b[1]);
            if (l1 < 1e-3 || l2 < 1e-3) continue;
            const rr = Math.min(r, l1 * 0.45, l2 * 0.45);
            const p = [b[0] - (b[0] - a[0]) / l1 * rr, b[1] - (b[1] - a[1]) / l1 * rr], q = [b[0] + (c[0] - b[0]) / l2 * rr, b[1] + (c[1] - b[1]) / l2 * rr];
            for (let k = 0; k <= 6; k++) { const u = k / 6, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u; out.push([w0 * p[0] + w1 * b[0] + w2 * q[0], w0 * p[1] + w1 * b[1] + w2 * q[1]]); }
          }
          out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
          return out;
        }
        const mkPath = (pts) => {
          const c = [0];
          for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
          const L = c[c.length - 1], qa = [0, 0], qb = [0, 0];
          const xz = (d, out) => {
            d = clamp(d, 0, L);
            let i = 1;
            while (i < pts.length - 1 && c[i] < d) i++;
            const k = (d - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]);
            out[0] = lerp(pts[i - 1][0], pts[i][0], k); out[1] = lerp(pts[i - 1][1], pts[i][1], k);
            return out;
          };
          const yaw = (d) => { xz(Math.max(0, Math.min(d, L - 0.5) - 0.3), qa); xz(Math.min(L, Math.max(d, 0.5) + 0.3), qb); return Math.atan2(qb[0] - qa[0], qb[1] - qa[1]); };
          return { L, xz, yaw };
        };
        function pushMove(S, dur, pos, set, o) {
          o = o || {};
          const n = Math.max(2, Math.ceil(dur * 60)), dt = dur / n;
          const X = new Float32Array(n + 1), Z = new Float32Array(n + 1), Y = new Float64Array(n + 1), Vv = new Float32Array(n + 1), tmp = [0, 0, 0];
          for (let i = 0; i <= n; i++) { pos(i * dt, tmp); X[i] = tmp[0]; Z[i] = tmp[1]; Y[i] = i ? Y[i - 1] + wrapA(tmp[2] - Y[i - 1]) : tmp[2]; }
          const tr = o.turnR || 0;
          for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 1), b = Math.min(n, i + 1), h = (b - a) * dt; Vv[i] = hyp(X[b] - X[a], Z[b] - Z[a]) / h + tr * Math.abs(Y[b] - Y[a]) / h; }
          Vv[0] = 0.5 * Vv[1]; Vv[n] = 0.5 * Vv[n - 1];
          const G = set.gaits, PH = G.map(() => new Float64Array(n + 1));
          for (let g = 0; g < G.length; g++) for (let i = 1; i <= n; i++) {
            const v = 0.5 * (Vv[i] + Vv[i - 1]), a = Math.sqrt(clamp(v / G[g].vmax, 0, 1));
            PH[g][i] = PH[g][i - 1] + v * dt / (G[g].stride * Math.max(0.35, a)) * TAU;
          }
          const ph = new Float64Array(G.length);
          return S._push(dur, (s, I) => {
            const u = clamp(s / dt, 0, n), i = Math.min(n - 1, Math.floor(u)), k = u - i;
            for (let g = 0; g < G.length; g++) ph[g] = PH[g][i] + (PH[g][i + 1] - PH[g][i]) * k;
            const v = Vv[i] + (Vv[i + 1] - Vv[i]) * k;
            return { x: X[i] + (X[i + 1] - X[i]) * k, z: Z[i] + (Z[i + 1] - Z[i]) * k, y: undefined, yaw: Y[i] + (Y[i + 1] - Y[i]) * k, pose: set.pose(v, ph, s, I), lift: 0, pitch: 0, hide: false, tag: null, v };
          });
        }
        const pathOf = (S, pts, r) => mkPath(roundPts([[S.x, S.z]].concat(pts), r === undefined ? 1.2 : r));
        function pushPath(S, pts, dur, set, o) {
          o = o || {};
          const R = pathOf(S, pts, o.round), ey = o.endYaw;
          const ez = easeAB(R.L, dur, o.ra === undefined ? 0.7 : o.ra, o.rb === undefined ? 0.7 : o.rb);
          return pushMove(S, dur, (s, out) => { const d = ez(s); R.xz(d, out); let y = R.yaw(d); if (ey !== undefined) y = lerpA(y, ey, SM(1 - (R.L - d) / 0.6)); out[2] = y; }, set, { turnR: ey !== undefined ? 0.5 : 0 });
        }
        // a path at a speed of its own shape: v1 (m/s) until tA s in, then up to v2 over acc s, easing to a halt over the
        // last rb s; scaled so it covers the path in exactly dur
        function pushProfile(S, pts, dur, set, o) {
          const R = pathOf(S, pts, o.round), ey = o.endYaw, n = Math.ceil(dur * 60), dt = dur / n, D = new Float64Array(n + 1);
          const w = (s) => lerp(o.v1, o.v2, SM((s - o.tA) / o.acc)) * SM((dur - s) / o.rb);
          for (let i = 1; i <= n; i++) D[i] = D[i - 1] + 0.5 * (w((i - 1) * dt) + w(i * dt)) * dt;
          const sc = R.L / D[n];
          return pushMove(S, dur, (s, out) => {
            const u = clamp(s / dt, 0, n), i = Math.min(n - 1, Math.floor(u)), d = (D[i] + (D[i + 1] - D[i]) * (u - i)) * sc;
            R.xz(d, out); let y = R.yaw(d); if (ey !== undefined) y = lerpA(y, ey, SM(1 - (R.L - d) / 0.6)); out[2] = y;
          }, set, { turnR: ey !== undefined ? 0.5 : 0 });
        }
        function pushTurn(S, yaw1, dur, set) {
          const x = S.x, z = S.z, y0 = S.yaw;
          return pushMove(S, dur, (s, out) => { out[0] = x; out[1] = z; out[2] = lerpA(y0, yaw1, SM(s / dur)); }, set, { turnR: 0.7 });
        }
        // walk, trot and gallop blended by speed (the horse's own gaits), easing into standing life when slow
        const horseSet = (h) => {
          const G = h.gaits, gs = [{ stride: G.walk.stride, vmax: G.walk.speed }, { stride: G.trot.stride, vmax: G.trot.speed }, { stride: G.gallop.stride, vmax: G.gallop.speed }];
          return {
            gaits: gs,
            pose(v, ph, s, I) {
              const w0 = 1 - SM((v - 1.6) / 0.7), w2 = SM((v - 4.0) / 1.4), w1 = Math.max(0, 1 - w0 - w2);
              const a = (g) => Math.sqrt(clamp(v / gs[g].vmax, 0, 1));
              let p = null, ws = 0;
              if (w0 > 0.002) { p = G.walk.gait(ph[0], a(0)); ws = w0; }
              if (w1 > 0.002) { const q = G.trot.gait(ph[1], a(1)); p = p ? mix(p, q, w1 / (ws + w1)) : q; ws += w1; }
              if (w2 > 0.002) { const q = G.gallop.gait(ph[2], a(2)); p = p ? mix(p, q, w2 / (ws + w2)) : q; ws += w2; }
              const k = SM(v / 0.3);
              if (k < 1) p = mix(HA.stand(I.t, h.seed), p, k);
              return p;
            },
          };
        };

        // ---- the figures ----
        const RN = RCH.NAMES, NR = RN.length, RB = RCH.BOW_BASE, RREADY = RCH.poses.ready;
        const COAT = ['bay', 'chestnut', 'grey', 'bay', 'chestnut', 'bay'];
        // riding: the knights' long-stirruped seat (bullKnight.js), the reins and the bow in the left hand, the right
        // hand resting on the thigh
        const RIDE_R = { lf0: 0.78, lf1: 0.78, k0: 0.6, k1: 0.6, lo0: 0.5, lo1: 0.5, lean: 0.02, hx: 0.02, af0: 0.62, e0: 0.75, ao0: 0.12, at0: 0, af1: 0.3, e1: 0.55, ao1: 0.16, at1: 0 };
        const RP = (o) => P(Object.assign({}, RB, o));
        const MOUNT_R = [[0, RP({})], [0.28, RP({ lf0: 1.15, k0: 1.45, af0: 1.35, e0: 0.55, af1: 1.15, e1: 0.75, lean: 0.25, hx: 0.1 })],
          [0.6, RP(Object.assign({}, RIDE_R, { lf1: -0.35, lo1: 0.95, k1: 0.25, af0: 1.0, e0: 0.5, af1: 0.95, e1: 0.8, lean: 0.3 }))], [1, RP(RIDE_R)]];
        const mountPoseR = (u) => { for (let i = 1; i < MOUNT_R.length; i++) if (u <= MOUNT_R[i][0]) { const [u0, a] = MOUNT_R[i - 1], [u1, b] = MOUNT_R[i]; return mix(a, b, SM((u - u0) / (u1 - u0))); } return RP(RIDE_R); };
        // where he stands to get on or off (the horse's left, by its shoulder), in the world
        const besideH = (hs) => { const c = Math.cos(hs.yaw), s = Math.sin(hs.yaw); return [hs.x + 0.72 * c + 0.16 * s, hs.z - 0.72 * s + 0.16 * c, hs.yaw - PI / 2]; };
        for (let i = 0; i < NR; i++) {
          const f = RCH.make(ctx, B, kit, RIG.RG, { name: RN[i], token: true });
          f.rangerFig = true;
          const th = f.hipY * 0.5, RY = 1.35 + 0.06 - (th * Math.cos(RIDE_R.lf0) + th * Math.cos(RIDE_R.lf0 - RIDE_R.k0));
          const h = HCH.make(kit, RIG.RH, { coat: COAT[i], livery: 'ranger' });
          RNG.push({ i, f, h, RY, name: RN[i], W: [], HW: [] });
        }
        for (let k = 0; k < 3; k++) { const f = mkSoldier('RL', 'lion', 'sword', (k + 1) % 4); RLN.push({ i: k, f, W: [], arrows: shieldArrows(f, 'RL'), arrowWin: [] }); }
        // the arrows in flight (and stuck in the ground after): a shaft, a dark head and two crossed fletchings
        for (let k = 0; k < 12; k++) {
          const nd = RIG.RG.node(null, 0, 0, 0);
          RIG.RG.limb(nd, V3(0, -0.4, 0), V3(0, 0.38, 0), 0.013, 0.013, SS.COL.shaft, 3, true);
          RIG.RG.box(nd, 0x5a5650, 0.035, 0.07, 0.035, 0, 0.4, 0);
          RIG.RG.box(nd, SS.COL.fletch, 0.075, 0.13, 0.012, 0, -0.32, 0);
          RIG.RG.box(nd, SS.COL.fletch, 0.012, 0.13, 0.075, 0, -0.32, 0);
          HIDE_AFTER.push(nd);
          RAR.push({ nd, t0: 0, t1: 0, until: 0 });
        }

        // ---- the times and places ----
        // they canter down the gap behind the friends (the head pair fades in deep in it), then gallop out past the
        // friends' reserve on its north side and pull up by the moat's south-west corner, in two files of three
        const T_IN = 506.6, FADE = 1.2;
        const LANE = [4.2, 6.2];                             // the two files in the gap (north of the friends' way)
        // (pulled up facing south, the way of the fight, in a line from the moat's corner to the south-west; each gets
        // down on his horse's left, its east side, and runs south-east past the horses beyond him)
        const HALT = [[-38.0, 0.6], [-40.0, 1.8], [-42.0, 3.0], [-44.0, 4.2], [-46.0, 5.4], [-48.0, 6.6]];
        const HALT_T = [520.4, 520.4, 520.9, 520.9, 521.4, 521.4];
        // grazing toward the woods' edge in two rows, west of the friends' line (x -52), north of their reserve and clear
        // of their way home
        // (the three from the north end of the halt to the north row, the three from the south end to the south row, so
        // no two ways cross; the farthest first)
        const GRAZE = [[-54.6, -2.8, 0.15], [-57.4, -2.8, -0.1], [-60.2, -2.8, 0.2], [-56.0, 0.6, -0.15], [-58.8, 0.6, 0.1], [-61.6, 0.6, -0.2]];
        const OUT_ORDER = [5, 2, 4, 1, 3, 0];                // they ride off west ones first
        const GRAZE_GO = [528.4, 527.0, 525.6, 528.2, 526.8, 525.4];
        const VL = [530.0, 532.8], FLY = 0.95, LOOSE = RCH.LOOSE_AT * RCH.DUR.shoot, SHOOT = RCH.DUR.shoot, DRAW = RCH.DUR.draw;
        // two rangers to a Lion: [group centre, the rangers, the Lion, his fall]
        // (each pair's man from the north file takes the east place, so their runs from the horses don't cross; they
        // shoot from their places, and the Lions walk up to them)
        const RG_DEF = [{ C: [-30.4, 10.8], r: [0, 1], l: 2 }, { C: [-33.4, 10.0], r: [2, 3], l: 1, fall: 543.2 }, { C: [-36.4, 9.2], r: [4, 5], l: 0 }];
        const grpOf = (i) => RG_DEF.find((D) => D.r.includes(i));
        const acOf = (i) => (grpOf(i).r[0] === i ? 0.8 : -0.8);
        const bullSpot = (i) => { const D = grpOf(i); return [D.C[0] + acOf(i), D.C[1] - 0.8]; };
        const lionSpot = (k) => { const D = RG_DEF.find((q) => q.l === k); return [D.C[0], D.C[1] + 0.8]; };
        const shootSpot = bullSpot;
        const HOME_W = [[-39.4, 2.6], [-44.0, -0.2], [-49.6, -2.8]];
        const T1R = SO.call + 1.3;                            // the duels end; the Lions back away

        // ---- the three Lions: out of tent 1, past the guns' west end, up to the west end of the fight; shields up as
        // the arrows land ----
        const TN1 = TENTS[1];
        const LLANE = [[-33.6, 50.5], [-33.6, 44.0], [-34.2, 38.6], [-34.4, 34.0], [-35.4, 31.0], [-35.6, 26.0]];
        const landT = VL.map((v) => v + FLY);
        const SHB = (f) => { const b = P(f.base); return (s, I) => { let w = 0; for (const t of landT) w = Math.max(w, win(I.ct, t - 1.3, t + 1.5, 0.5)); if (w < 0.001) return null; const o = {}; for (const k of ['af0', 'e0', 'at0', 'ao0', 'hx']) o[k] = lerp(b[k], SHIELD_UP[k], w); return o; }; };
        const inner = [TN1.x + (TN1.door[0] - TN1.x) * 0.35, TN1.z + (TN1.door[1] - TN1.z) * 0.35];
        const exT = [TN1.door[0] + Math.sin(TN1.yaw) * 2.24, TN1.door[1] + Math.cos(TN1.yaw) * 2.24];
        const tentWay = [TN1.door, exT].concat(roundTent(TN1, LLANE[0][0], LLANE[0][1]).reverse());
        RLN.forEach((L) => {
          const f = L.f, k = L.i, spot = lionSpot(k), pts = tentWay.concat(LLANE, [spot]);
          const len = plen([inner].concat(pts)), arrive = 536.6 + 0.8 * k, speed = 1.75;
          L.S = new K.Script(inner[0], inner[1], TN1.yaw, 'rangerLion' + k);
          hideTo(L.S, arrive - len / speed);
          L.S.walk(pts, speed, f, { endYaw: PI, base: SHB(f) });
          L.arrive = L.S.T;
        });

        // ---- the rangers and their horses ----
        const HSET = [];
        RNG.forEach((R) => {
          const { i, f, h } = R, k = i >> 1, n = i & 1, lane = LANE[n], x0 = -118 - 5.4 * k;
          const set = horseSet(h), hseed = h.seed;
          HSET.push(set);
          R.HS = new K.Script(x0, lane, PI / 2, 'rangerHorse' + i);
          R.S = new K.Script(x0, lane, PI / 2, 'ranger' + R.name);
          const HS = R.HS, S = R.S;
          const standH = (s, I) => ({ pose: HA.stand(I.t, hseed) });
          const rideP = (s, I) => { const p = window.Motion.life(I.t, f.seed, RP(RIDE_R), false); p.hy *= 0.6; return { pose: p }; };
          hideTo(HS, T_IN);
          const [hx, hz] = HALT[i];
          pushProfile(HS, [[-72, lane], [-64, lane - 2.2], [-55, lerp(lane - 2.6, hz - 2.6, 0.5)], [hx - 2.6, hz - 2.6], [hx, hz]], HALT_T[i] - T_IN, set, { v1: 4.6, v2: 7.0, tA: 7.4, acc: 1.8, rb: 2.4, round: 2.5, endYaw: 0 });
          // he gets down on the horse's left, then runs to the bank
          const dis0 = HALT_T[i] + 0.35 + 0.2 * n;
          R.dis0 = dis0;
          HS.holdTo(dis0 + 2.0, standH);
          hideTo(S, T_IN);
          S.holdTo(dis0, rideP);
          const hs0 = HS.sample(dis0 + 1.4, { t: 0, ct: dis0 + 1.4, n: 0 }), off = besideH(hs0);
          place(S, off[0], off[1], off[2]);
          S.hold(1.4, (s) => ({ pose: mountPoseR(1 - s / 1.4) }));
          S.hold(0.45, (s, I) => ({ pose: f.anim.stand(I.t) }));
          const sp = shootSpot(i);
          S.walk((i === 0 ? [[-35.4, 5.2]] : []).concat([sp]), 3.0, { stride: 1.15, gait: (ph, amt) => f.gait(ph, amt, { run: 1 }) }, { endYaw: PI * 0.1 });
          R.lineAt = S.T;
          R.sp = sp;
          // the horse: a moment, then round and off at a walk to the woods' edge, where it grazes
          const [gx, gz, gyaw] = GRAZE[i];
          HS.holdTo(GRAZE_GO[i], standH);
          pushTurn(HS, -PI / 2 - 0.12, 2.4, set);
          const gpts = [[HS.x - 3.0, HS.z - 1.6], [gx + 2.0, gz - 0.6], [gx, gz]];
          pushPath(HS, gpts, pathOf(HS, gpts, 2).L / 1.05 + 1.2, set, { ra: 1.2, rb: 1.4, round: 2, endYaw: gyaw });
          R.grazeAt = HS.T;
          R.graze = [gx, gz, gyaw];
        });
        // the volleys: each ranger shoots at the Lion he will fight; the arrows land in his shield and the ground near him
        const tgtOf = (i) => RLN[grpOf(i).l];
        const atT = (S, t) => S.sample(t, { t, ct: t, n: 0 });
        // ground spots: west of the Lions' way and behind them (where they've already walked), clear of everyone's path
        const GOFF = [[-1.9, 0.9], [-2.4, -0.5], [-1.5, 2.3], [1.6, 2.6], [-2.6, 1.6], [-1.2, 3.1], [2.0, 3.4], [-3.0, 0.2]];
        const usedG = [];
        let ai = 0;
        const groundFor = (L, tl, salt) => {
          const s = atT(L.S, tl);
          for (let q = 0; q < GOFF.length; q++) {
            const o = GOFF[(q + salt) % GOFF.length], x = s.x + o[0], z = s.z + o[1];
            if (usedG.some((u) => hyp(u[0] - x, u[1] - z) < 0.9)) continue;
            let ok = true;
            for (const L2 of RLN) for (let t = tl; t < 600 && ok; t += 0.25) { const q2 = atT(L2.S, t); if (!q2.hide && hyp(q2.x - x, q2.z - z) < 0.85) ok = false; }
            if (!ok) continue;
            usedG.push([x, z]);
            return [x, z];
          }
          return [s.x - 3.2, s.z + 0.4 + 0.3 * salt];
        };
        const shieldHit = { 0: [2, 0], 1: [1] };            // volley → the Lions hit in the shield
        VL.forEach((vt, v) => {
          const tl = vt + FLY;
          RNG.forEach((R, i) => {
            const L = tgtOf(i), D = grpOf(i), first = D.r[0] === i;
            const a = RAR[ai++];
            a.t0 = vt + 0.06 * (i % 3) - 0.06; a.t1 = tl;
            a.shooter = R; a.v = v;
            if (first && shieldHit[v].includes(L.i)) {
              const s = atT(L.S, tl);
              a.kind = 'shield'; a.L = L;
              a.B = [s.x + Math.sin(s.yaw) * 0.42 + Math.cos(s.yaw) * 0.12, null, s.z + Math.cos(s.yaw) * 0.42 - Math.sin(s.yaw) * 0.12];
              a.By = 1.05; a.until = tl;
              L.arrowWin.push([tl, CYC]);
            } else {
              const g = groundFor(L, tl, i + 3 * v);
              a.kind = 'ground'; a.B = [g[0], null, g[1]]; a.By = 0; a.until = MIST + 1.5;
            }
          });
        });
        // ---- the rangers' shots, the draw, into guard at their places ----
        const ARRR = new Map();
        RNG.forEach((R) => {
          const { i, f } = R, S = R.S, L = tgtOf(i);
          const yawAt = (t) => { const s = atT(L.S, t + FLY); return yawTo(R.sp[0], R.sp[1], s.x, s.z); };
          const jt = 0.05 * ((i * 7) % 3) - 0.05;
          const s0 = VL[0] - LOOSE + jt;
          if (S.T > s0 - 0.1) warn.push(S.name + ' at the bank late ' + S.T.toFixed(2));
          const y0 = yawAt(VL[0]), y1 = yawAt(VL[1]);
          R.W.push([R.lineAt + 0.1, s0 - 0.1]);
          S.holdTo(s0, (s, I) => ({ yaw: lerpA(PI * 0.1, y0, SM(s / 0.9)), pose: f.anim.stand(I.t) }));
          S.hold(SHOOT, (s) => ({ yaw: y0, pose: f.anim.shoot(s / SHOOT) }));
          S.holdTo(VL[1] - LOOSE + jt, () => ({ yaw: y0, pose: f.anim.stand(0) }));
          S.hold(SHOOT, (s) => ({ yaw: lerpA(y0, y1, SM(s / 0.7)), pose: f.anim.shoot(s / SHOOT) }));
          R.draw0 = S.T + 0.15 + 0.08 * (i % 2);
          S.holdTo(R.draw0, () => ({ pose: f.anim.stand(0) }));
          S.hold(DRAW, (s) => ({ pose: f.anim.draw(s / DRAW) }));
          ARRR.set(R, S.T);
        });
        // ---- the duels (the scene's own duel machinery: beats of cut and guard, the group giving ground) ----
        const RGROUPS = RG_DEF.map((D, gi) => group({ name: 'rangers' + gi, C: D.C, d: 1.6, bulls: [[RNG[D.r[0]], acOf(D.r[0])], [RNG[D.r[1]], acOf(D.r[1])]], lions: [[RLN[D.l], 0]], seed: 7.3 + 1.9 * gi, falls: D.fall ? new Map([[RLN[D.l], D.fall]]) : null }));
        this.RGROUPS = RGROUPS;
        RGROUPS.forEach((G, gi) => {
          G.t0 = Math.max(ARRR.get(G.members[0].g), ARRR.get(G.members[1].g), G.members[2].g.arrive) + 0.6;
          G.t1 = T1R + 0.15 * gi;
          schedule(G);
          for (const m of G.members) {
            const S = m.g.S, f = m.g.f;
            S.holdTo(G.t0, duelHold(G, m));
            if (m.fallAt) {
              S.holdTo(m.fallAt, duelHold(G, m));
              G.posAt(m, m.fallAt, PP);
              const Lf = fall(S, f, PP[0], PP[1], faceAt(G, m, m.fallAt), 0.12, undefined, 0.45);
              m.g.L = Lf; m.g.fellAt = m.fallAt;
              noteFall(Lf, { t: m.fallAt + 1.95, side: 'lion', kind: 'sword', volley: -1, until: 'mist' });
              S.holdTo(HOME - 4 + 0.2 * m.g.i, lie(f, Lf));
              hideTo(S, CYC);
              continue;
            }
            S.holdTo(G.t1, duelHold(G, m));
          }
        });
        // ---- after the call: the Lions back away, wait for their knights to ride by, and go home to their tent ----
        RLN.forEach((L) => {
          if (L.L) return;
          const S = L.S, f = L.f;
          backStep(S, f, S.x, S.z + 1.2, 1.0, PI, SWD.ready, undefined);
          S.holdTo(550.4 + 1.6 * (L.i === 2 ? 1 : 0), (s, I) => ({ pose: idleP(f, I.t, Object.assign({}, SWD.ready, { af0: 1.2, e0: 1.1, at0: 0.5 })) }));
          const back = [[-35.6, 26.0], [-35.4, 31.0], [-34.4, 34.0], [-34.2, 38.6], [-33.6, 44.0], [-33.6, 50.5]].concat(tentWay.slice().reverse(), [inner]);
          S.walk(back, 1.9, f, {});
          if (S.T > MIST + 2) warn.push(S.name + ' home late ' + S.T.toFixed(1));
          hideTo(S, CYC);
        });
        // ---- after the call: the rangers cheer, put their swords away, walk back to their horses and ride home ----
        RNG.forEach((R) => {
          const { i, f } = R, S = R.S, HS = R.HS, set = HSET[i];
          S.hold(0.4 + 0.2 * (i % 3), (s, I) => ({ pose: f.anim.ready(I.t) }));
          S.hold(RCH.DUR.greet, (s) => ({ pose: f.anim.greet(s / RCH.DUR.greet) }));
          R.W.push([S.T - RCH.DUR.greet, S.T + 0.3]);
          R.sh0 = Math.max(S.T + 0.3, T1R + 3.9 + 0.12 * i);
          S.holdTo(R.sh0, (s, I) => ({ pose: f.anim.ready(I.t) }));
          S.hold(DRAW, (s) => ({ pose: f.anim.draw(1 - s / DRAW) }));
          // (Tom and Will first, to the farthest horses; Wat and Hob last, to the nearest)
          const [gx, gz, gyaw] = R.graze, side = besideH({ x: gx, z: gz, yaw: gyaw });
          const lat = [-0.9, -0.3, 0.3, 0.9, -0.6, 0.6][i];
          const way = HOME_W.map((q) => [q[0] + 0.5 * lat, q[1] + 0.8 * lat]);
          S.holdTo(S.T + [1.4, 1.1, 0.8, 0.5, 0.2, 0][i], (s, I) => ({ pose: f.anim.stand(I.t) }));
          R.W.push([S.T - 1, S.T]);
          // (down the lane between the two rows of horses, then in at his horse's shoulder)
          const north = gz < -1;
          S.walk(way.concat([[-52.8, -0.9 + 0.3 * lat], [side[0] + 1.2, -0.9], [side[0] + 0.25, north ? side[1] + 0.9 : side[1] - 1.0], [side[0], side[1]]]), 2.6, { stride: 1.15, gait: (ph, amt) => f.gait(ph, amt, { run: 1 }) }, { endYaw: side[2] });
          R.homeAt = S.T;
        });
        // (they mount and ride off one after another, west ones first, at least 0.9 s apart)
        let lastM = 0;
        for (const i of OUT_ORDER) { const R = RNG[i]; R.mnt0 = Math.max(R.homeAt + 0.6, 566.4, lastM + 0.75); lastM = R.mnt0; }
        RNG.forEach((R) => {
          const { i, f } = R, S = R.S, HS = R.HS, set = HSET[i], [gx, gz] = R.graze;
          R.W.push([S.T - 0.1, R.mnt0 - 0.1]);
          S.holdTo(R.mnt0, (s, I) => ({ pose: f.anim.stand(I.t) }));
          S.hold(1.4, (s) => ({ pose: mountPoseR(s / 1.4) }));
          const rideP = (s, I) => { const p = window.Motion.life(I.t, f.seed, RP(RIDE_R), false); p.hy *= 0.6; return { pose: p }; };
          // the horse: grazing until its rider comes, head up, then off at a canter into the woods
          const hseed = R.h.seed, standH2 = (s, I) => ({ pose: HA.stand(I.t, hseed) });
          const grazeH = (s, I) => { const p = HA.stand(I.t, hseed), g = SM(s / 2.2) * (1 - SM((I.ct - (R.mnt0 - 3.2)) / 1.6)); p.at0 += 0.6 * g; p.hx += 0.35 * g; p.hy += 0.25 * g * Math.sin(I.t * 0.17 + hseed); return { pose: p }; };
          HS.holdTo(R.mnt0 + 1.4 + 0.5, grazeH);
          pushTurn(HS, -PI / 2 + 0.2, 1.8, set);
          const tGo = HS.T, lane = gz < -1 ? 4.4 : 6.4;
          const outPts = [[gx - 3.2, lerp(gz, lane, 0.35)], [-67.5, lane], [-80, lane + 0.4], [-121, lane + 0.4]];
          const L = pathOf(HS, outPts, 2.5).L;
          pushPath(HS, outPts, L / 6.0 + 1.2, set, { ra: 2.4, rb: 0, round: 2.5 });
          // fade out deep in the gap
          let tOut = HS.T;
          for (let t = tGo; t < HS.T; t += 0.1) if (atT(HS, t).x < -106) { tOut = t; break; }
          R.tOut = tOut;
          if (tOut + FADE > MIST + 2.5) warn.push(S.name + ' rides out late ' + tOut.toFixed(1));
          if (tOut + FADE > HS.T) HS.holdTo(tOut + FADE, standH2);
          hideTo(HS, CYC);
          S.holdTo(tOut + FADE, rideP);
          hideTo(S, CYC);
          R.W.push([R.mnt0 + 1.5, tOut]);
          R.HW.push([R.grazeAt + 0.5, R.mnt0 - 3.5]);
          R.fadeAt = (ct) => SM((ct - T_IN) / FADE) * (1 - SM((ct - R.tOut) / FADE));
          const d0 = R.dis0, m0 = R.mnt0;
          R.mode = (ct) => (ct < d0 ? 'ride' : ct < d0 + 1.4 ? 'mount' : ct < m0 ? 'foot' : ct < m0 + 1.4 ? 'mount' : 'ride');
          R.mountU = (ct) => (ct < m0 ? 1 - (ct - d0) / 1.4 : (ct - m0) / 1.4);
          const w0 = R.draw0, w1 = R.sh0;
          R.wieldAt = (ct) => (ct < w0 ? 0 : ct < w0 + DRAW ? (ct - w0) / DRAW : ct < w1 ? 1 : ct < w1 + DRAW ? 1 - (ct - w1) / DRAW : 0);
        });
        this.RT = { T_IN, VL, FLY, HALT_T, T1R };
      }

      // ===================================================================================================================
      // BW: THE BULL WALLS (six archers, five gunners)
      // ===================================================================================================================
      const CAS = () => ctx.castle;
      const CWY = S0.curtain.h, TWY = S0.towerH, GHY = S0.gatehouse.h, BBY = S0.barbican.h;
      const twr = (c, a, r) => [c[0] + Math.sin(a) * (r || 3.4), c[1] + Math.cos(a) * (r || 3.4)];
      const SWc = S0.towers.SW, SEc = S0.towers.SE;
      // the posts (castle.js's crenel standing spots), stairs (a hatch on a roof, a tower door off the curtain) and
      // shooting aims
      const BA_DEF = [
        { p: [-14.81, -11.15], y: TWY, face: 1.309, hatch: [-17.0, -12.6], aim: [-8, 16] },
        { p: [-21.19, -11.15], y: TWY, face: -1.309, hatch: [-19.4, -13.2], aim: [-18, 16] },
        { p: [-9.4, -12.15], y: CWY, face: 0, door: [[-13.6, -12.25], [-14.4, -12.25]], aim: [-8, 16] },
        { p: [-2.1, -2.05], y: BBY, face: 0, hatch: [-1.2, -3.9], aim: [-3, 14] },
        { p: [2.1, -2.05], y: BBY, face: 0, hatch: [1.2, -3.9], aim: [3, 14] },
        { p: [21.19, -12.85], y: TWY, face: 1.833, hatch: [18.6, -12.9], aim: [12, 16] },
      ];
      // falls (Lion 'walls' volleys with falls): the archer drops back behind the parapet
      const wallsF = lionV.filter((v) => v.aim === 'walls' && v.falls > 0);
      const PEOPLE_AF = (ctx.people && ctx.people.archerFalls) || [104, 489];
      const mineF = (v) => !PEOPLE_AF.some((t) => Math.abs(t - v.t) < 0.01);
      const BA_FALL = { 4: [wallsF[0], wallsF[2]].filter(mineF), 1: [wallsF[1]].filter(mineF), 5: [wallsF[3]].filter(mineF) };
      // stones: where each wall hit is, and who must step away (a 4 m clearance; checked below)
      const HITS = T.treb.filter((s) => s.hit !== 'splash');
      // the activities of one wall figure, in time order: { a, b, kind, ... }
      const bullLoose = [];
      const BA = [];
      // shooting from the wall: up from the crouch, nock, draw level, loose at exactly B
      const shootB = (f, y, yaw) => (s) => {
        const u = s - 1.6, nock = PZ(f, AR.nock), draw = PZ(f, AR.drawLevel), loose = PZ(f, AR.looseLevel);
        let p2;
        if (u < -0.8) p2 = nock; else if (u < 0) p2 = mix(nock, draw, SM((u + 0.8) / 0.6)); else if (u < 0.5) p2 = mix(draw, loose, SM(u / 0.07)); else p2 = mix(loose, PZ(f), SM((u - 0.5) / 0.7));
        return { pose: p2, y, yaw };
      };
      const wallLook = (ct) => {
        if (ct > 120 && ct < 152) return [0, 2, 0.5];
        if (ct > 158 && ct < 215) return [0, 6, 0.6];
        if (ct > 470 && ct < 506) return [10.5, -8, 0.5];
        if (ct > 506 && ct < 545) return [30, 18, 0.6];
        if (ct > 545 && ct < 586) return [10, 50, 0.6];
        return null;
      };
      // the walk down a stair (a hatch: sinking through the roof; a door: into the tower's masonry) and back up
      function down(S, f, d, y, speed) {
        if (d.hatch) {
          S.walk([[d.hatch[0], d.hatch[1], y]], speed || 1.1, f, {});
          const x = S.x, z = S.z, yaw = S.yaw, sk = speed ? 1.4 : 1.8;
          S.hold(sk, (s) => ({ x: x + Math.sin(yaw) * 0.8 * SM(s / sk), z: z + Math.cos(yaw) * 0.8 * SM(s / sk), y: y - 2.2 * SM(s / sk), pose: f.gait(s * 4 * 1.8 / sk, 0.6) }));
        } else S.walk(d.door.map((q) => [q[0], q[1], y]), speed || 1.1, f, {});
      }
      function up(S, f, d, y, t, px, pz, face) {
        hideTo(S, t);
        if (d.hatch) {
          const yaw = yawTo(d.hatch[0], d.hatch[1], px, pz), x0 = d.hatch[0] - Math.sin(yaw) * 0.8, z0 = d.hatch[1] - Math.cos(yaw) * 0.8;
          place(S, x0, z0, yaw, y - 2.2);
          S.hold(1.8, (s) => ({ x: x0 + Math.sin(yaw) * 0.8 * SM(s / 1.8), z: z0 + Math.cos(yaw) * 0.8 * SM(s / 1.8), y: y - 2.2 + 2.2 * SM(s / 1.8), pose: f.gait(s * 4, 0.6) }));
          S.y = y;
          S.walk([[px, pz, y]], 1.1, f, { endYaw: face });
        } else {
          const D = d.door.slice().reverse();
          place(S, D[0][0], D[0][1], 0, y);
          S.walk(D.slice(1).map((q) => [q[0], q[1], y]).concat([[px, pz, y]]), 1.1, f, { endYaw: face });
        }
      }
      BA_DEF.forEach((d, i) => {
        const f = mkSoldier('BW', 'bull', 'archer', (i + 1) % 4);
        const S = new K.Script(d.p[0], d.p[1], d.face, 'bullArcher' + i);
        S.y = d.y;
        const g = { i, f, S, W: [], d, torch: null };
        if (i === 1 || i === 2 || i === 3) g.torch = torchProp(f, 'BW');
        BA.push(g);
        bullLoose.push([d.p[0] + Math.sin(d.face) * 0.5, d.y + 1.6, d.p[1] + Math.cos(d.face) * 0.5]);
      });
      // a figure on the wall works through a list of activities; the rest of the time it stands at its post
      function wallRun(g, acts, y0) {
        const { f, S, W } = g;
        let px = S.x, pz = S.z, face = S.yaw, y = y0;
        acts.sort((a, b) => a.a - b.a);
        let lastB = -1;
        for (const A of acts) {
          if (A.a < lastB - 0.01 && !A.must) continue;
          if (A.a < S.T + 0.05 && !A.must) continue;
          const sq = stand(f, px, pz, face, y, wallLook);
          if (A.a > S.T) idleTo(S, W, A.a, sq);
          if (A.kind === 'duck') S.hold(A.b - S.T, (s, I) => ({ y, pose: mix(PZ(f, A.archer ? AR.duck : { lf0: 1.0, lf1: 0.9, k0: 1.9, k1: 1.8, lean: 0.35, hx: -0.1, af1: 0.4, e1: 0.9, af0: 0.6, e0: 1.0 }), PZ(f), SM((s - (A.b - A.a) + 0.5) / 0.5)) }));
          else if (A.kind === 'shoot') { const yaw = A.yaw !== undefined ? A.yaw : face; S.hold(2.9, shootB(f, y, yaw)); S.hold(0.6, () => ({ yaw: face, y, pose: PZ(f) })); }
          else if (A.kind === 'move') {
            S.walk([[A.to[0], A.to[1], y]], A.speed || 1.25, f, { endYaw: A.face });
            px = A.to[0]; pz = A.to[1]; face = A.face;
          } else if (A.kind === 'fall') {
            const L = fall(S, f, px, pz, face, 0.05, y);
            g.L = L;
            noteFall(L, { t: A.a + 1.95, side: 'bull', kind: 'archer', volley: A.volley, until: A.until });
            if (A.rise) {
              S.holdTo(A.rise, lie(f, L));
              rise(S, f, L, 1.7);
              S.hold(0.8, () => ({ y, pose: PZ(f) }));
              S.walk([[px, pz, y]], 0.8, f, { endYaw: face });
            } else { S.holdTo(A.until === 'mist' ? HOME - 3.5 + 0.3 * g.i : A.b, lie(f, L)); hideTo(S, 595.5 + 0.2 * g.i); place(S, g.d.p[0], g.d.p[1], g.d.face, g.d.y); px = g.d.p[0]; pz = g.d.p[1]; face = g.d.face; y = g.d.y; S.y = y; }
          } else if (A.kind === 'cheer') S.hold(A.b - A.a, (s, I) => ({ y, pose: cheerPose(f, I.t, g.i + 7, f.worker ? 'spear' : 'archer') }));
          else if (A.kind === 'down') { down(S, f, A.d || g.d, y, A.speed); hideTo(S, A.b); }
          else if (A.kind === 'up') { up(S, f, A.d || g.d, y, A.a, A.p ? A.p[0] : px, A.p ? A.p[1] : pz, A.face !== undefined ? A.face : face); if (A.p) { px = A.p[0]; pz = A.p[1]; } if (A.face !== undefined) face = A.face; }
          else if (A.kind === 'fn') A.fn(S, f, { px, pz, face, y }, (nx, nz, nf) => { px = nx; pz = nz; face = nf; });
          lastB = Math.max(lastB, S.T);
        }
        idleTo(S, W, CYC, stand(f, px, pz, face, y, wallLook));
      }
      // the activity lists
      const nightDown = (i) => 226 + 1.1 * i, dawnUp = (i) => 339 + 0.9 * i;
      const archerActs = (g) => {
        const i = g.i, d = g.d, acts = [];
        for (const L of lionV) { const land = L.t + L.flight; acts.push({ a: land - 0.9, b: land + 0.8, kind: 'duck', archer: true }); }
        // merge overlapping ducks (the waves)
        acts.sort((a, b) => a.a - b.a);
        for (let k = acts.length - 1; k > 0; k--) if (acts[k].a < acts[k - 1].b + 1.2) { acts[k - 1].b = Math.max(acts[k - 1].b, acts[k].b); acts.splice(k, 1); }
        bullV.forEach((Bv, k) => {
          // the shore volleys come in waves: alternate archers take alternate ones
          if (Bv.aim === 'shore' && (k + i) % 2 && !(Bv.t > 505 && Bv.t < 509)) return;
          if (Bv.t > 505 && Bv.t < 509 && i !== 0 && i !== 1) return;
          const yaw = clamp(wrapA(yawTo(d.p[0], d.p[1], d.aim[0], d.aim[1]) - d.face), -0.6, 0.6) + d.face;
          acts.push({ a: Bv.t - 1.6, b: Bv.t + 1.9, kind: 'shoot', yaw });
        });
        return acts;
      };
      // day two's fight on foot: every figure on the walls goes down the stairs after the last volley (507), so the
      // rig BW is dark while its twins on FB are out of the gate (from FB_OUT_W); back up for the triumph
      const fightDown = (acts, tDown, tUp, o) => {
        for (let k = acts.length - 1; k >= 0; k--) if (acts[k].must && acts[k].a > tDown - 0.5 && acts[k].a < tUp + 2) acts.splice(k, 1);
        acts.push(Object.assign({ a: tDown, b: tUp, kind: 'down', must: true, end: tUp, speed: 1.8 }, o && o.down));
        acts.push(Object.assign({ a: tUp, kind: 'up', must: true, end: tUp + 4 }, o && o.up));
      };
      // remove the shots and ducks that overlap a 'must' activity (moves, falls, stairs)
      const settle = (acts) => {
        const must = acts.filter((A) => A.must);
        return acts.filter((A) => A.must || !must.some((m) => A.a < (m.end || m.b || m.a + 3) && A.b > m.a - 0.3));
      };
      // BA 0: the south-west tower, east side; steps round before the big hit (95) and stays; helps BA 1 at dusk;
      // works on the tower patch by torchlight; off the tower 519-534 (H11 knocks the patch off at 528)
      const ba0 = () => {
        const g = BA[0], d = g.d, acts = archerActs(g), alt = [-14.81, -11.15];
        acts.push({ a: 84.0, kind: 'move', to: [-18.85, -15.19], face: -2.88, must: true, end: 87 });
        acts.push({ a: 98.3, kind: 'move', to: d.p, face: d.face, must: true, end: 101 });
        if (BA_FALL[1].length) acts.push({ a: DP.helpersOut[0] + 2, kind: 'fn', must: true, end: DP.carry[1], fn: (S, f, st, setPos) => {
          const L = BA[1].L, m = bodyMid(L), px = m[0] + 0.7, pz = m[1] + 0.3, yw = yawTo(px, pz, m[0], m[1]);
          S.walk([[px, pz, TWY]], 1.1, f, { endYaw: yw });
          S.holdTo(BA_HELP1, () => ({ y: TWY, pose: PZ(f) }));
          S.hold(1.1, (s) => ({ y: TWY, pose: mix(PZ(f), PZ(f, STOOP), SM(s / 0.9)) }));
          S.hold(1.7, (s) => ({ y: TWY, pose: mix(PZ(f, STOOP), PZ(f), SM((s - 0.4) / 1.3)) }));
          S.walk([[st.px, st.pz, TWY]], 1.0, f, { endYaw: st.face });
        } });
        acts.push({ a: 251.5, kind: 'fn', must: true, end: 272, fn: (S, f, st) => {
          // the patch: hammering beams in over the smashed parapet (castle.js puts the timbers up)
          const yw = yawTo(st.px, st.pz, -18.3, -8.0);
          S.hold(1.0, (s) => ({ y: TWY, yaw: lerp(st.face, yw, SM(s)), pose: PZ(f) }));
          S.holdTo(T.towerPatch.done + 0.6, (s, I) => ({ y: TWY, yaw: yw, pose: hammerP(f, I.t, 1) }));
          S.hold(1.0, (s) => ({ y: TWY, yaw: lerp(yw, st.face, SM(s)), pose: PZ(f) }));
        } });
        acts.push({ a: 273, b: dawnUp(0), kind: 'down', must: true });
        acts.push({ a: dawnUp(0), kind: 'up', p: alt, face: 1.309, must: true });
        fightDown(acts, 509.0, 565.4, { up: { p: alt, face: 1.309 } });   // (integration: up for the triumph's cheers, not before: the budget)
        T.triumph2.cheers.forEach((c, k) => { if (k !== 1) acts.push({ a: c, b: c + 3.4, kind: 'cheer' }); });
        wallRun(g, settle(acts), d.y);
      };
      // BA 1: the south-west tower, west side; falls to the volley at 104 and is helped up at dusk; holds a torch at
      // the patch; falls again at day two's volley... (no: BA 4 and BA 5 take day two's)
      const BA_HELP1 = DP.helpersOut[0] + 4.6;
      {
        const g = BA[1], d = g.d, acts = archerActs(g);
        const fv = BA_FALL[1][0];
        acts.push({ a: 84.6, kind: 'move', to: [-20.33, -14.33], face: -2.356, must: true, end: 87 });
        acts.push({ a: 98.5, kind: 'move', to: d.p, face: d.face, must: true, end: 101 });
        if (fv) acts.push({ a: fv.t + fv.flight - 0.05, b: 0, kind: 'fall', must: true, end: BA_HELP1 + 4, rise: BA_HELP1 + 1.1, volley: T.volleys.indexOf(fv), until: 'dusk' });
        acts.push({ a: 251.0, kind: 'fn', must: true, end: 272, fn: (S, f, st) => {
          const yw = yawTo(st.px, st.pz, -18.3, -8.0);
          S.hold(1.0, (s) => ({ y: TWY, yaw: lerp(st.face, st.face + wrapA(yw - st.face), SM(s)), torch: 1, pose: PZ(f, { af1: 2.1, e1: 0.6, ao1: 0.25 }) }));
          S.holdTo(T.towerPatch.done + 1.0, (s, I) => ({ y: TWY, yaw: yw, torch: 1, pose: PZ(f, { af1: 2.1 + 0.05 * Math.sin(I.t), e1: 0.6, ao1: 0.25, hx: -0.1 }) }));
          S.hold(1.0, (s) => ({ y: TWY, yaw: lerp(yw, yw + wrapA(st.face - yw), SM(s)), pose: PZ(f) }));
        } });
        acts.push({ a: 274, b: dawnUp(1), kind: 'down', must: true });
        acts.push({ a: dawnUp(1), kind: 'up', must: true });
        fightDown(acts, 509.0, 565.8, { up: { p: d.p, face: d.face } });
        T.triumph2.cheers.forEach((c, k) => { if (k !== 2) acts.push({ a: c + 0.2, b: c + 3.5, kind: 'cheer' }); });
        wallRun(g, settle(acts), d.y);
      }
      // BA 2: the curtain west of the gate: steps west before H5 (180); the night watch with a torch along the
      // curtain; moves west for good before H10's scoop (505)
      {
        const g = BA[2], d = g.d, acts = archerActs(g);
        acts.push({ a: 49.6, kind: 'move', to: [-13.3, -12.15], face: 0, must: true, end: 52 });
        acts.push({ a: 63.2, kind: 'move', to: d.p, face: 0, must: true, end: 66 });
        acts.push({ a: 167.4, kind: 'move', to: [-13.3, -12.0], face: 0, must: true, end: 172 });
        acts.push({ a: 248, kind: 'fn', must: true, end: 336, fn: (S, f, st) => {
          // the watch: slowly along the curtain's west stretch and back, the torch up, a pause at each end
          const tq = (s, I) => ({ y: CWY, torch: 1, pose: idleP(f, I.t, { af1: 1.0, e1: 1.5, ao1: 0.2 }) });
          S.hold(1.2, tq);
          let k = 0;
          // (the broken stretch east of him is out of bounds: he turns to look along the wall and out over the field)
          while (S.T < 326) {
            const yw = [0, -0.7, 0.5, PI / 2][k % 4];
            S.hold(1.4, (s) => ({ y: CWY, torch: 1, yaw: lerp(S.yaw, S.yaw + wrapA(yw - S.yaw), SM(s / 1.4)), pose: idleP(f, s, { af1: 1.0, e1: 1.5, ao1: 0.2 }) }));
            S.hold(6 + 3 * hsh(k, 3), (s, I) => ({ y: CWY, torch: 1, pose: idleP(f, I.t, { af1: 1.0, e1: 1.5, ao1: 0.2 }) }));
            k++;
          }
          S.hold(1.4, (s) => ({ y: CWY, torch: 1, yaw: lerp(S.yaw, S.yaw + wrapA(0 - S.yaw), SM(s / 1.4)), pose: idleP(f, s, { af1: 1.0, e1: 1.5, ao1: 0.2 }) }));
          S.holdTo(T.raid.wallCheer || T.raid.cheer, (s, I) => ({ y: CWY, torch: 1, pose: idleP(f, I.t, { af1: 1.0, e1: 1.5, ao1: 0.2 }) }));
          S.hold(3.0, (s, I) => ({ y: CWY, torch: 1, pose: PZ(f, { af0: 1.6 + 0.1 * Math.sin(I.t * 4), e0: 0.4, af1: 1.0, e1: 1.5, ao1: 0.2, hx: -0.2 }) }));
          S.hold(1.0, (s, I) => ({ y: CWY, torch: s < 0.5 ? 1 : 0, pose: idleP(f, I.t) }));
        } });
        acts.push({ a: 496.0, b: 565.6, kind: 'down', must: true, end: 565.6 });   // (integration: up for the cheers, the budget)
        acts.push({ a: 565.6, kind: 'up', p: [-13.3, -12.0], face: 0, must: true, end: 569.2 });
        T.triumph2.cheers.forEach((c, k) => { if (k !== 3) acts.push({ a: c + 0.1, b: c + 3.3, kind: 'cheer' }); });
        acts.push({ a: 595.4, kind: 'move', to: d.p, face: d.face, must: true, speed: 1.2 });
        wallRun(g, settle(acts), d.y);
      }
      // BA 3 and 4: the barbican roof over the bridge; BA 4 falls at 69 (helped up by BA 3 at dusk) and at 462 (lies
      // until the mist); BA 3 walks the roof with a torch at night
      const BA_HELP4 = DP.helpersOut[0] + 3.6;
      const ba3 = () => {
        const g = BA[3], d = g.d, acts = archerActs(g);
        acts.push({ a: DP.helpersOut[0] + 1.5, kind: 'fn', must: true, end: DP.carry[1], fn: (S, f, st) => {
          const L = BA[4].L, m = bodyMid(L), px = m[0] - 0.75, pz = m[1], yw = yawTo(px, pz, m[0], m[1]);
          S.walk([[px, pz, BBY]], 1.0, f, { endYaw: yw });
          S.holdTo(BA_HELP4, () => ({ y: BBY, pose: PZ(f) }));
          S.hold(1.1, (s) => ({ y: BBY, pose: mix(PZ(f), PZ(f, STOOP), SM(s / 0.9)) }));
          S.hold(1.7, (s) => ({ y: BBY, pose: mix(PZ(f, STOOP), PZ(f), SM((s - 0.4) / 1.3)) }));
          S.walk([[st.px, st.pz, BBY]], 1.0, f, { endYaw: st.face });
        } });
        acts.push({ a: 249, kind: 'fn', must: true, end: 336, fn: (S, f, st) => {
          let k = 0;
          S.hold(1.0, (s, I) => ({ y: BBY, torch: 1, pose: idleP(f, I.t, { af1: 1.0, e1: 1.5, ao1: 0.2 }) }));
          while (S.T < 328) {
            const to = k % 2 ? [-2.1, -2.2] : [2.1, -2.2];
            S.walk([[to[0], to[1], BBY]], 0.5, f, { endYaw: 0, base: () => ({ af1: 1.0, e1: 1.5, ao1: 0.2 }) });
            S.hold(6 + 3 * hsh(k, 5), (s, I) => ({ y: BBY, torch: 1, pose: look(idleP(f, I.t, { af1: 1.0, e1: 1.5, ao1: 0.2 }), S.x, S.z, 0, 10 * (k % 2 ? -1 : 1), 40, 0.6) }));
            k++;
          }
          S.walk([[st.px, st.pz, BBY]], 0.5, f, { endYaw: 0, base: () => ({ af1: 1.0, e1: 1.5, ao1: 0.2 }) });
          S.holdTo((T.raid.wallCheer || T.raid.cheer) + 0.3, (s, I) => ({ y: BBY, torch: 1, pose: idleP(f, I.t, { af1: 1.0, e1: 1.5, ao1: 0.2 }) }));
          S.hold(3.0, (s, I) => ({ y: BBY, torch: 1, pose: PZ(f, { af0: 1.6 + 0.1 * Math.sin(I.t * 4), e0: 0.4, af1: 1.0, e1: 1.5, ao1: 0.2, hx: -0.2 }) }));
          S.hold(1.0, (s, I) => ({ y: BBY, torch: s < 0.5 ? 1 : 0, pose: idleP(f, I.t) }));
        } });
        acts.push({ a: 501.4, kind: 'fn', must: true, end: 507.0, fn: (S, f, st, setPos) => {
          const L = BA[4].L, m = bodyMid(L), px = m[0] - 0.75, pz = m[1], yw = yawTo(px, pz, m[0], m[1]);
          S.walk([[px, pz, BBY]], 1.3, f, { endYaw: yw });
          if (S.T > BA_HELP4b - 0.05) warn.push('BA 3 late to help BA 4 ' + S.T.toFixed(2));
          S.holdTo(BA_HELP4b, () => ({ y: BBY, pose: PZ(f) }));
          S.hold(1.1, (s) => ({ y: BBY, pose: mix(PZ(f), PZ(f, STOOP), SM(s / 0.9)) }));
          S.hold(1.0, (s) => ({ y: BBY, pose: mix(PZ(f, STOOP), PZ(f), SM((s - 0.2) / 0.8)) }));
          setPos(px, pz, yw);
        } });
        fightDown(acts, BA_HELP4b + 2.15, 566.2, { down: { d: { hatch: [1.2, -3.9] } }, up: { p: d.p, face: d.face } });
        T.triumph2.cheers.forEach((c, k) => { if (k !== 0) acts.push({ a: c + 0.3, b: c + 3.6, kind: 'cheer' }); });
        wallRun(g, settle(acts), d.y);
      };
      const BA_HELP4b = 505.0;
      {
        const g = BA[4], d = g.d, acts = archerActs(g);
        const f1 = BA_FALL[4].find((v) => v.t < 300), f2 = BA_FALL[4].find((v) => v.t > 300);
        if (f1) acts.push({ a: f1.t + f1.flight - 0.05, kind: 'fall', must: true, end: BA_HELP4 + 4, rise: BA_HELP4 + 1.1, volley: T.volleys.indexOf(f1), until: 'dusk' });
        acts.push({ a: 252, b: dawnUp(4), kind: 'down', must: true });
        acts.push({ a: dawnUp(4), kind: 'up', must: true });
        if (f2) acts.push({ a: f2.t + f2.flight - 0.05, b: CYC, kind: 'fall', must: true, end: BA_HELP4b + 4, rise: BA_HELP4b + 1.1, volley: T.volleys.indexOf(f2), until: 'helped' });
        fightDown(acts, BA_HELP4b + 4.5, 566.6, { up: { p: d.p, face: d.face } });
        T.triumph2.cheers.forEach((c, k) => { if (k !== 2) acts.push({ a: c + 0.4, b: c + 3.5, kind: 'cheer' }); });
        wallRun(g, settle(acts), d.y);
      }
      ba0(); ba3();
      // BA 5: the south-east tower's south-east crenel; steps round before H4 (132); down at night; falls at 489
      {
        const g = BA[5], d = g.d, acts = archerActs(g), alt = [21.19, -12.85];

        acts.push({ a: nightDown(5), b: dawnUp(5), kind: 'down', must: true });
        acts.push({ a: dawnUp(5), kind: 'up', must: true });
        const fv = BA_FALL[5][0];
        if (fv) acts.push({ a: fv.t + fv.flight - 0.05, b: CYC, kind: 'fall', must: true, end: CYC, volley: T.volleys.indexOf(fv), until: 'mist' });
        fightDown(acts, 505.4, 567.0, { up: { p: d.p, face: d.face } });
        T.triumph2.cheers.forEach((c, k) => { if (k !== 1) acts.push({ a: c + 0.15, b: c + 3.4, kind: 'cheer' }); });
        wallRun(g, settle(acts), d.y);
      }
      // ---- the Bull gunners: each shot of SIEGE.times.gunShots (ram, touch off, flinch, sponge), the steps away from
      // the stones, down at dusk, up at dawn, cheers ----
      const BGUN = spots.BULL_GUNS;
      const gunPose = {
        ram: (f, s) => PZ(f, { af1: 1.45 + 0.18 * Math.sin(s * 3.2), e1: 0.9 - 0.4 * Math.sin(s * 3.2), ao1: 0.15, af0: 1.1, e0: 0.9, at0: 0.4, ao0: -0.05, lean: 0.18 + 0.1 * Math.sin(s * 3.2) }),
        sponge: (f, s) => PZ(f, { af1: 1.45 + 0.14 * Math.sin(s * 4.1), e1: 0.85 - 0.3 * Math.sin(s * 4.1), ao1: 0.15 + 0.1 * Math.sin(s * 8.2), af0: 1.1, e0: 0.9, at0: 0.4, lean: 0.16, twist: 0.12 * Math.sin(s * 8.2) }),
        touch: (f, k) => PZ(f, { af0: 0.3 + 0.75 * k, e0: 0.5, ao0: 0.05 - 0.15 * k, lean: 0.28 * k, hx: 0.25 * k, af1: 0.25, e1: 0.5 }),
        flinch: (f, s) => PZ(f, { af0: 2.1, e0: 2.4, ao0: 0.5, af1: 0.3, e1: 0.9, ao1: 0.25, lean: -0.14 + 0.06 * Math.sin(s * 3), twist: 0.25, hy: 0.6, hx: 0.25, k0: 0.25, k1: 0.25 }),
      };
      // (each crew's standing place clear of the stretch castle.js marks broken after a hit: SIEGE.times.treb)
      const BG_DEF = [
        { hatch: [-1.6, -11.8], away: [[-3.8, -12.3], 0], ready: [-3.6, -9.7] },
        { door: [[-13.0, -12.7], [-14.2, -12.7]], away: [[-12.8, -12.7], 0], lastEast: true, ready: [-12.2, -12.6] },
        { hatch: [1.8, -11.8], away: [[3.8, -12.3], 0], ready: [3.6, -9.7] },
        { hatch: [18.6, -12.9], away: [[20.4, -14.7], 2.4], ready: [17.0, -12.6] },
        { door: [[13.0, -12.25], [14.2, -12.25]], away: null, ready: [12.1, -12.6] },
      ];
      const BG = [];
      BGUN.forEach((G, gi) => {
        const f = mkWorker('BW', 'bull', 'gunner', 1 + 2 * (gi % 2));
        const fw = [Math.sin(G.face), Math.cos(G.face)];
        const ready = BG_DEF[gi].ready || [G.x - fw[0] * 0.8, G.z - fw[1] * 0.8];
        void fw;
        const S = new K.Script(ready[0], ready[1], G.face, 'bullGunner' + gi);
        S.y = G.y;
        const g = { i: gi, f, S, W: [], d: Object.assign({ p: ready, y: G.y, face: G.face }, BG_DEF[gi]) };
        BG.push(g);
        const acts = [];
        for (const sh of T.gunShots.filter((s) => s.side === 'bull' && s.gun === gi)) {
          const Tt = sh.t, yaw = sh.face;
          acts.push({ a: Tt - 9.5, b: Tt + 7.3, kind: 'fn', fn: (S2, f2, st) => {
            S2.hold(0.6, (s, I) => ({ y: G.y, yaw, pose: idleP(f2, I.t) }));
            S2.holdTo(Tt - 4.0, (s) => ({ y: G.y, yaw, pose: gunPose.ram(f2, s) }));
            S2.holdTo(Tt - 1.0, (s, I) => ({ y: G.y, yaw, pose: idleP(f2, I.t) }));
            S2.hold(1.0, (s) => ({ y: G.y, yaw, pose: gunPose.touch(f2, SM(s / 0.8)) }));
            S2.hold(1.5, (s) => ({ y: G.y, yaw, pose: gunPose.flinch(f2, s) }));
            S2.hold(1.0, (s, I) => ({ y: G.y, yaw, pose: idleP(f2, I.t) }));
            S2.hold(3.6, (s) => ({ y: G.y, yaw, pose: gunPose.sponge(f2, s) }));
            S2.hold(1.1, (s, I) => ({ y: G.y, yaw: lerp(yaw, st.face, SM(s)), pose: idleP(f2, I.t) }));
          } });
        }
        // the stones: step away from any hit coming near where he stands (castle.js's away windows for that spot when
        // it's loaded, else a 4 m rule from SIEGE.times.treb), and back once it's safe
        const AW = CAS() && CAS().awayWindows ? CAS().awayWindows(ready[0], G.y, ready[1]) : HITS.filter((H) => Math.hypot(H.at[0] - G.x, H.at[1] - G.y - 1, H.at[2] - G.z) < 4.2).map((H) => [H.impact - 8, H.impact + 3]);
        for (const [w0, w1] of AW) {
          if (w0 > 590) continue;
          if (g.d.lastEast && w0 > 485) continue;
          const back = Math.min(w1 + 0.3, 590);
          if (!g.d.away) {
            acts.push({ a: w0 - 2.6, b: back, kind: 'down', must: true, end: back });
            acts.push({ a: back, kind: 'up', p: ready, face: G.face, must: true, end: back + 4 });
            continue;
          }
          const [to, fyaw] = g.d.away;
          acts.push({ a: w0 - 2.2, kind: 'move', to, face: fyaw, must: true, end: back });
          acts.push({ a: back, kind: 'move', to: ready, face: G.face, must: true, end: back + 3 });
        }
        acts.push({ a: nightDown(6 + gi), b: dawnUp(6 + gi), kind: 'down', must: true });
        acts.push({ a: dawnUp(6 + gi), kind: 'up', p: ready, face: G.face, must: true });
        if (g.d.lastEast) {
          // gun 1's crew goes east into the gatehouse after its last shot (480), before the scoop (505)
          acts.push({ a: 488, b: HOME + 0.5, kind: 'fn', must: true, end: HOME, fn: (S2, f2) => {
            S2.walk([[-12.8, -12.7, CWY], [-14.2, -12.7, CWY]], 1.1, f2, {});
            hideTo(S2, HOME);
            place(S2, ready[0], ready[1], G.face, G.y);
          } });
        }
        if (!g.d.lastEast) {
          const lastB = Math.max(0, ...acts.filter((A) => A.kind === 'fn' && A.a < 512).map((A) => A.b));
          fightDown(acts, Math.max(503.0, lastB + 0.2), 565.2 + 0.4 * gi, { up: { p: ready, face: G.face } });
        }
        T.triumph2.cheers.forEach((c, k) => { if ((gi + k) % 3 !== 2 && !g.d.lastEast) acts.push({ a: c + 0.2 * gi, b: c + 3.2, kind: 'cheer' }); });
        wallRun(g, settle(acts), G.y);
      });

      // ===================================================================================================================
      // LW: LION GUNNER TOKENS, THE RAM CREW, TWO CARRIERS
      // ===================================================================================================================
      const manned = (ctx.people && ctx.people.lionGuns) || [3, 4];
      const lionGunsMine = [0, 1, 2, 3, 4].filter((k) => !manned.includes(k));
      const LG = [];
      lionGunsMine.forEach((gi, i) => {
        const G = spots.LION_GUNS[gi], f = mkWorker('LW', 'lion', 'gunner', 1 + 2 * (i % 2));
        const Wg = (SG().lionGuns && SG().lionGuns[gi]) || null;
        const fw = [Math.sin(G.face), Math.cos(G.face)], rt = [-Math.cos(G.face), Math.sin(G.face)], len = G.big ? 3.6 : 2.2;
        const ready = Wg ? [Wg.gunner.x, Wg.gunner.z] : [G.x + rt[0] * 1.05 - fw[0] * len * 0.3, G.z + rt[1] * 1.05 - fw[1] * len * 0.3];
        const muzzle = Wg && Wg.muzzle ? [Wg.muzzle.x, Wg.muzzle.z] : [G.x + fw[0] * len / 2, G.z + fw[1] * len / 2];
        const load = Wg ? [Wg.loader.x, Wg.loader.z] : [muzzle[0] + fw[0] * 1.0 + rt[0] * 0.8, muzzle[1] + fw[1] * 1.0 + rt[1] * 0.8];
        const loadYaw = yawTo(load[0], load[1], muzzle[0], muzzle[1]);
        const S = new K.Script(ready[0], ready[1], G.face, 'lionGunner' + i);
        const W = [];
        const sq = stand(f, ready[0], ready[1], G.face);
        const shots = T.gunShots.filter((s) => s.side === 'lion' && s.gun === gi).map((s) => s.t);
        const g = { i, f, S, W, ready, gi };
        LG.push(g);
        const shoot = (Tt) => {
          idleTo(S, W, Tt - 10.5, sq);
          S.walk([load], 1.2, f, { endYaw: loadYaw });
          S.holdTo(Tt - 5.0, (s) => ({ yaw: loadYaw, pose: gunPose.ram(f, s) }));
          S.walk([ready], 1.2, f, { endYaw: G.face });
          S.holdTo(Tt - 1.0, (s, I) => ({ pose: look(idleP(f, I.t), ready[0], ready[1], G.face, G.x + fw[0] * 30, G.z + fw[1] * 30, 0.3) }));
          S.hold(1.0, (s) => ({ pose: gunPose.touch(f, SM(s / 0.8)) }));
          S.hold(1.5, (s) => ({ pose: gunPose.flinch(f, s) }));
          S.hold(0.8, (s, I) => ({ pose: idleP(f, I.t) }));
          S.walk([load], 1.2, f, { endYaw: loadYaw });
          S.hold(3.4, (s) => ({ yaw: loadYaw, pose: gunPose.sponge(f, s) }));
          S.walk([ready], 1.2, f, { endYaw: G.face });
        };
        for (const Tt of shots) if (Tt < 300) shoot(Tt);
        // home at dusk, out at dawn, back to the gun
        idleTo(S, W, 224 + 2.5 * i, sq);
        S.walk([[ready[0] + 1.0, ready[1] + 3.5], [-30.9 + 1.2 * i, 40], [-32.9 + 1.2 * i, 52]], 1.2, f, {});
        intoTent(S, f, i === 2 ? 2 : 1, 1.2);
        outOfTent(S, f, i === 2 ? 2 : 1, DAWN_OUT(8 + i), [[-32.9 + 1.2 * i, 52], [-30.9 + 1.2 * i, 40], [ready[0] + 1.0, ready[1] + 3.5], ready], 1.15);
        S.hold(0.5, sq);
        for (const Tt of shots) if (Tt > 300) shoot(Tt);
        idleTo(S, W, SO.call + 0.2 + 0.3 * i, stand(f, ready[0], ready[1], G.face, null, CW2));
        LINE.push({ g, x0: ready[0] });
      });

      // (the ram men of both days are people.js's full figures: no tokens for them)
      const RC = [];

      // ===================================================================================================================
      // CC: THE CAUSEWAY CARRIERS (and the night watch); two more on LW who fall
      // ===================================================================================================================
      const CC = [];
      for (let j = 0; j < 10; j++) {
        const k = j < 8 ? 'CC' : 'LW';
        const f = mkWorker(k, 'lion', 'worker', j % 4);
        const S = new K.Script(0, 70, 0, 'carrier' + j);
        const g = { i: j, f, S, W: [], loads: [] };
        CC.push(g);
      }
      // the night watch round the two night fires (and the cooking fires): sitting and standing; up at the shout
      {
        const NF = nightFires();
        CC.forEach((g, j) => {
          const { f, S, W } = g;
          const F = NF[j < 6 ? 0 : 1], r = j < 6 ? 1.7 : 1.85, [x, z, a] = j < 6 ? ringAt(F, j, 6, r) : ringAt(F, (j - 6) * 2, 8, r);
          const sits = j % 3 !== 2;
          const tent = j < 6 ? 3 : 5;
          outOfTent(S, f, tent, DP.campFiresLit[1] + 10 + 1.3 * j, [[x + Math.sin(a) * 1.4, z + Math.cos(a) * 1.4], [x, z]], 1.0);
          g.camp = fireWatch(S, f, W, F, a, r, sits, 0, 349 + 1.0 * j, j);
          idleTo(S, W, 351 + 1.0 * j, stand(f, x, z, g.camp[2]));
        });
      }
      // the piles on the bank south of the strip (there from the night before; shrinking as they're used): the
      // fascines west of the chain's tail, the earth heap east of it
      const PILE = { bundle: [8.6, 9.7], earth: [12.4, 9.7] };
      const pileProps = [];
      {
        const rig = RIG.CC;
        const nd = rig.node(null, PILE.bundle[0], gY(PILE.bundle[0], PILE.bundle[1]), PILE.bundle[1]);
        for (let k = 0; k < 5; k++) rig.piece(nd, new THREE.CylinderGeometry(0.34, 0.31, 1.5, 6, 1).rotateX(PI / 2), k % 2 ? 0x8d7148 : 0x7d6340, k < 3 ? (k - 1) * 0.66 : (k - 3.5) * 0.66, k < 3 ? 0.32 : 0.86, 0, { r: [0, 0.1 * k, 0] });
        HIDE_AFTER.push(nd);
        pileProps.push({ nd, key: 'bundle', n: CW.bundles.length });
        const eh = rig.node(null, PILE.earth[0], gY(PILE.earth[0], PILE.earth[1]), PILE.earth[1]);
        rig.piece(eh, new THREE.ConeGeometry(0.95, 0.7, 7), 0x6e5a40, 0, 0.34, 0);
        rig.piece(eh, new THREE.CylinderGeometry(0.27, 0.19, 0.32, 6, 1, true), 0xb08850, 0.95, 0.16, 0.3);
        HIDE_AFTER.push(eh);
        pileProps.push({ nd: eh, key: 'earth', n: CW.earth.length });
      }
      // the jobs, from newworks.js (each load's t0, stand, from), else from SIEGE alone
      const JOBS = [];
      {
        const cw = cwData();
        CW.bundles.forEach((b, k) => {
          const nb = cw && cw.bundles[k];
          JOBS.push({ kind: 'bundle', t0: nb ? nb.t0 : b.t - 0.75, t: b.t, stand: nb ? nb.stand : [b.x, b.z + 1.75], from: nb ? [nb.from.x, nb.from.y, nb.from.z] : [b.x, 1.17, b.z + 1.35], x: b.x, pile: 'bundle', head: b.x < 10.5 ? 0 : 1 });
        });
        CW.earth.forEach((e, k) => {
          const ne = cw && cw.earth[k];
          JOBS.push({ kind: 'earth', t0: ne ? ne.t0 : e.t - 0.55, t: e.t, stand: ne ? ne.stand : [e.x, e.z + 1.8], from: ne ? [ne.from.x, ne.from.y, ne.from.z] : [e.x, 0.9, e.z + 1.2], x: e.x, pile: 'earth', head: 2 });
        });
        JOBS.sort((a, b) => a.t0 - b.t0);
      }
      // THE CHAIN: three men at the front behind the pavises (one for each lane: the west fascines, the east ones, the
      // earth) tip every load at its t0 from its stand; behind them a line of men along the middle of the path, 2.6 m
      // apart, swings each load from hand to hand from the piles (HOP s a pass), and the empty baskets come back the
      // same way. The line takes a step forward with each row; a man waiting by the piles joins its tail when there's
      // room. Day one's night watch (CC 0-9); 8 falls on the bank at 430's volley, 9 at 446's.
      const HOP = 0.55, SPACE = 3.1, TAIL_Z = 9.0;
      const row0 = JOBS[0].t0 - 0.9;
      const rowT = (r) => row0 + 3.4 * r;
      // the line's front (the trunk's first man): a step of 1.4 m after each row's first throw
      const trunkZ = (t) => { let z = JOBS[0].stand[1] + 1.4; for (let r = 1; r < 10; r++) z -= 1.4 * SM((t - (rowT(r) - 2.2)) / 1.2); return z; };
      const nTrunk = (t) => Math.max(1, Math.min(5, Math.floor((TAIL_Z - trunkZ(t)) / SPACE) + 1));
      const TRUNK = [3, 4, 5, 6, 7];             // carriers by slot, front first
      const joinAt = TRUNK.map((_, s) => { for (let t = 400; t < 446; t += 0.05) if (nTrunk(t) > s) return t; return 1e9; });
      const CHAIN_END = JOBS[JOBS.length - 1].t0 + 1.2;
      const LAST_EARTH = JOBS.filter((q) => q.kind === 'earth').pop();
      // leaving the path (tail first, along its edges) before the plank sections slide in
      const LEAVE_T = { 7: 444.8, 6: 445.8, 5: 446.8, 4: 447.8, 3: 448.8, 1: 449.8, 2: 450.8, 0: 451.8 };
      const EDGE = { 0: 8.75, 2: 8.75 };
      // every load's trip: from its pile through the trunk (tail to front) to its head; the empties back
      const trips = [];
      for (const job of JOBS) {
        let n = nTrunk(job.t0 - 3);
        n = nTrunk(job.t0 - 1.0 - (n + 1) * HOP);
        const holders = ['pile:' + job.pile];
        for (let s = n - 1; s >= 0; s--) holders.push(TRUNK[s]);
        holders.push(job.head);
        trips.push({ job, kind: job.kind, holders, ts: job.t0 - 1.0 - (holders.length - 1) * HOP, te: job.t0 - 1.0, back: false });
        if (job.kind === 'earth' && job === LAST_EARTH) trips.push({ job, kind: 'kept', holders: [job.head], ts: job.t + 0.3, te: 1e9, back: true });
        else if (job.kind === 'earth') {
          const hb = holders.slice().reverse();
          trips.push({ job, kind: 'empty', holders: hb, ts: job.t + 0.3, te: job.t + 0.3 + (hb.length - 1) * HOP, back: true });
        }
      }
      // each man's passes (the times a load reaches his hands, and which way it goes on)
      const passes = CC.map(() => []);
      for (const tr of trips) tr.holders.forEach((h, k) => { if (typeof h === 'number' && k > 0) passes[h].push(tr.ts + k * HOP); });
      for (const p of passes) p.sort((a, b) => a - b);
      // the trunk men face west, take each load from their left (the bank side) and swing it on to their right
      const RECV = { twist: 0.75, lean: 0.12, af0: 1.05, af1: 0.95, e0: 0.55, e1: 0.7, ao0: 0.35, ao1: 0.05, hy: 0.55, k0: 0.25, k1: 0.2, lo0: 0.12, lo1: 0.12 };
      const SEND = { twist: -0.75, lean: 0.1, af0: 1.15, af1: 1.2, e0: 0.45, e1: 0.4, ao0: 0.05, ao1: 0.35, hy: -0.55, k0: 0.2, k1: 0.25, lo0: 0.12, lo1: 0.12 };
      const MID = { lean: 0.08, af0: 0.7, af1: 0.7, e0: 0.8, e1: 0.8, ao0: 0.15, ao1: 0.15, k0: 0.15, k1: 0.15, lo0: 0.12, lo1: 0.12 };
      const chainPose = (f, list, ct, t) => {
        // the nearest pass: reach left to take it (0.3 s before), swing it right (0.4 s after), back to the middle
        let best = 1e9;
        for (let i = 0; i < list.length; i++) { const d = ct - list[i]; if (Math.abs(d) < Math.abs(best)) best = d; if (d < -1) break; }
        const p0 = PZ(f, MID), pr = PZ(f, RECV), ps = PZ(f, SEND);
        let p;
        if (best < -0.45 || best > 0.95) p = p0;
        else if (best < 0) p = mix(p0, pr, SM((best + 0.45) / 0.4));
        else if (best < 0.4) p = mix(pr, ps, SM(best / 0.38));
        else p = mix(ps, p0, SM((best - 0.4) / 0.55));
        p.lean += 0.01 * Math.sin(t * 1.7);
        return p;
      };
      const CC_FALL = { 8: [430, [16.9, 6.4], -PI / 2], 9: [446, [13.6, 12.6], 0] };
      CC.forEach((g, j) => {
        const { f, S, W } = g;
        const [cx, cz] = g.camp;
        // from the fire down the trodden way to the bank (each in good time for his first task)
        const isHead = j < 3, slot = TRUNK.indexOf(j);
        const wm = Math.max(0, j - 3), waitAt = [13.4 + 1.1 * (wm % 3), 11.4 + 1.15 * Math.floor(wm / 3)];
        const firstAt = isHead ? (j === 2 ? [12.6, 7.4] : [[9.4, 11.6][j], JOBS.find((q) => q.head === j).stand[1] + 1.6]) : waitAt;
        const F = nightFires()[j < 6 ? 0 : 1], ox = cx - F[0], oz = cz - F[1];
        S.walk([[F[0] + ox * 1.9, F[1] + oz * 1.9]].concat(j < 6 ? [[F[0] + Math.sign(ox || 1) * (3.4 + 0.5 * j), F[1] - 3.4 - 0.45 * j]] : [[F[0] - 6.0, F[1] - 2.2 - 0.5 * (j - 6)], [15.0 - 0.6 * (j - 6), 62]], [[2.0 + 0.9 * j, 48], [2.4 + 0.9 * j, 30]]).concat(isHead ? [[7.6 + 0.6 * j, 14.4], [firstAt[0], firstAt[1] + 2.4]] : [[17.4, 19.6 - 0.2 * j], [waitAt[0] + 1.2, waitAt[1] + 1.4]], [firstAt]), 1.6, f, { endYaw: PI });
        if (S.T > 405) warn.push(S.name + ' at the bank late ' + S.T.toFixed(1));
        if (isHead) {
          // the front: to each stand, take the load from the man behind, heave it over the pavise at t0
          let at = firstAt;
          for (const job of JOBS.filter((q) => q.head === j)) {
            const st = job.stand;
            if (Math.hypot(st[0] - at[0], st[1] - at[1]) > 0.05) {
              const tw = Math.max(S.T + 0.05, job.t0 - 1.35 - Math.hypot(st[0] - at[0], st[1] - at[1]) / 1.7);
              idleTo(S, W, tw, stand(f, at[0], at[1], PI, null, () => [10.5, -11, 0.4]));
              S.walk([st], 1.7, f, { endYaw: PI });
              at = st;
            }
            if (S.T > job.t0 - 1.25) warn.push(S.name + ' late at its stand ' + job.t0.toFixed(1));
            idleTo(S, W, job.t0 - 1.25, stand(f, st[0], st[1], PI));
            // a look back, the load into his arms, up and over
            const recvH = PZ(f, { twist: 0.7, hy: 1.0, af0: 0.9, af1: 0.9, e0: 0.6, e1: 0.6, ao0: 0.3, ao1: 0.1, lean: 0.05 });
            const inArms = job.kind === 'bundle' ? { af0: 1.3, af1: 1.3, e0: 1.0, e1: 1.0, ao0: 0.25, ao1: 0.25, lean: -0.04 } : { af0: 1.2, af1: 1.2, e0: 1.1, e1: 1.1, ao0: 0.2, ao1: 0.2, lean: 0.02 };
            const heave2 = job.kind === 'bundle' ? { af0: 2.3, af1: 2.3, e0: 0.7, e1: 0.7, ao0: 0.2, ao1: 0.2, lean: -0.05, hx: -0.2 } : { af0: 1.9, af1: 1.9, e0: 0.6, e1: 0.6, ao0: 0.15, ao1: 0.15, lean: 0.1 };
            const thrw = { af0: 1.55, af1: 1.55, e0: 0.15, e1: 0.15, lean: 0.32, hx: 0.15, lf0: 0.35, k0: 0.3 };
            S.hold(0.25, (s) => ({ yaw: PI, pose: mix(PZ(f), recvH, SM(s / 0.25)) }));
            S.hold(0.25, (s) => ({ yaw: PI, pose: mix(recvH, PZ(f, inArms), SM(s / 0.25)) }));
            S.hold(0.75, (s) => ({ yaw: PI, pose: mix(PZ(f, inArms), PZ(f, heave2), SM(s / 0.75)) }));
            S.hold(0.6, (s) => ({ yaw: PI, pose: mix(PZ(f, heave2), PZ(f, thrw), SM(s / 0.35)) }));
            S.hold(0.3, (s) => ({ yaw: PI, pose: mix(PZ(f, thrw), PZ(f), SM(s / 0.3)) }));
            g.loads.push({ kind: job.kind, a: job.t0 - 1.0, b: job.t0, from: job.from });
          }
          // off the middle, to the edge of the path, until it's his turn to go
          const ex2 = EDGE[j] || 12.25, ez2 = at[1] + (j === 2 ? 1.8 : 0.6);
          S.walk([[ex2, ez2]], 1.0, f, { endYaw: PI });
          idleTo(S, W, LEAVE_T[j], stand(f, ex2, ez2, PI, null, () => [10.5, -11, 0.4]));
        } else if (slot >= 0 && joinAt[slot] < 1e8) {
          // the waiting place, then into the line at its tail when there's room, stepping forward with it, passing
          const zs = (t) => trunkZ(t) + SPACE * slot;
          const tj = joinAt[slot];
          idleTo(S, W, Math.max(S.T + 0.2, tj - 2.6), stand(f, waitAt[0], waitAt[1], PI, null, () => [10.5, 0, 0.4]));
          S.walk([[10.5 + 0.6, zs(tj) + 0.4], [10.5, zs(tj)]], Math.max(1.1, plen([[S.x, S.z], [10.5, zs(tj)]]) / 2.3), f, { endYaw: -PI / 2 });
          const list = passes[j];
          S.holdTo(Math.max(S.T + 0.5, (list.length ? list[list.length - 1] : 440) + 0.9, LEAVE_T[j]), (s, I) => {
            const ct = I.ct, z = zs(ct), dz = zs(ct - 0.06) - z;
            const p = chainPose(f, list, ct, I.t);
            if (dz > 0.002) { const q = f.gait((trunkZ(400) - trunkZ(ct)) / 0.9 * TAU, 0.5); p.lf0 = q.lf0; p.lf1 = q.lf1; p.k0 = q.k0; p.k1 = q.k1; }
            return { x: 10.5, z, yaw: -PI / 2, pose: p };
          });
        } else {
          // (8, the spare: stacks the piles and steps in front of the heap)
          // (8 and 9, the spares: heaping the earth and the fascines by the line's tail)
          const wp = j === 8 ? [PILE.earth[0] + 0.95, PILE.earth[1] + 0.85] : [PILE.bundle[0] - 1.0, PILE.bundle[1] + 0.9];
          idleTo(S, W, j === 8 ? 416 : 424, stand(f, waitAt[0], waitAt[1], PI, null, () => [10.5, 0, 0.4]));
          S.walk([wp], 1.0, f, { endYaw: yawTo(wp[0], wp[1], j === 8 ? PILE.earth[0] : PILE.bundle[0], j === 8 ? PILE.earth[1] : PILE.bundle[1]) });
          S.holdTo(j === 8 ? 426.5 : 441.5, (s, I) => ({ pose: workP(f, I.t, j) }));
        }
        if (CC_FALL[j]) {
          // a Bull volley at the causeway: he's caught on the bank and falls (lies there until the mist)
          const [vt, [fx, fz], fyaw] = CC_FALL[j], v = bullV.find((q) => q.aim === 'causeway' && Math.abs(q.t - vt) < 0.01), land = v.t + v.flight;
          S.walk([[S.x + 1.0, Math.max(S.z, 5.2)], [fx + Math.sin(fyaw) * 1.2, fz + Math.cos(fyaw) * 1.2], [fx, fz]], 1.6, f, { endYaw: fyaw });
          if (S.T > land - 0.4) warn.push(S.name + ' late to fall ' + S.T.toFixed(1));
          idleTo(S, W, land - 0.05, stand(f, fx, fz, fyaw, null, () => [10.5, 0, 0.6]));
          const Lf = fall(S, f, fx, fz, fyaw, 0, undefined);
          noteFall(Lf, { t: land, side: 'lion', kind: 'worker', volley: T.volleys.indexOf(v), until: 'mist' });
          S.holdTo(HOME - 4.5 + 0.4 * j, lie(f, Lf));
          hideTo(S, CYC);
          return;
        }
        // done: off the path along its edge (the plank sections come up the middle), home to the tents by 500
        const ex = EDGE[j] || 12.25;
        const lj = [0, 1, 2, 3, 4, 5, 6, 7].indexOf(j) * 0.55;
        S.walk([[ex < 10 ? Math.min(S.x, 9.0) : Math.min(12.0, Math.max(S.x, 11.2)), S.z + 0.4], [ex, S.z + 1.2], [ex, 6.4]].concat(ex < 10 ? [[10.6, 7.6]] : [], [[13.6, 8.0], [15.4, 9.4], [15.0, 14.6], [14.4, 16.4], [14.4, 18.4], [16.4 + lj * 0.2, 30], [16.6 + lj * 0.2, 44], [16.4, 54]]), 2.3, f, {});
        intoTent(S, f, 5, 2.0);
        if (S.T > 509) warn.push(S.name + ' home late ' + S.T.toFixed(1));
        hideTo(S, CYC);
      });
      // the props in flight along the chain: a pool of fascines and baskets, each load on one for its trip
      const loadPool = { bundle: [], basket: [] };
      // (three of each is all the chain ever has in the air at once)
      for (let k = 0; k < 3; k++) { loadPool.bundle.push(bundleProp('CC')); loadPool.basket.push(basketProp('CC')); }
      {
        const busy = { bundle: [], basket: [] };
        for (const tr of trips.slice().sort((a, b) => a.ts - b.ts)) {
          const key = tr.kind === 'bundle' ? 'bundle' : 'basket', end = tr.back ? tr.te : tr.kind === 'earth' ? tr.job.t + 0.3 : tr.job.t0;
          let k = busy[key].findIndex((e) => e < tr.ts - 0.05);
          if (k < 0) { k = busy[key].length; if (k >= 3) { warn.push('load pool full'); continue; } busy[key].push(0); }
          busy[key][k] = end; tr.prop = k;
        }
      }
      this.trips = trips; this.loadPool = loadPool;

      // ===================================================================================================================
      // THE STAND-OFF LINE AND THE MARCH AWAY (everyone Lion still on his feet)
      // ===================================================================================================================
      {
        LINE.sort((a, b) => a.x0 - b.x0);
        const XS = SPOT_X(LINE.length);
        EASTN = XS.filter((x) => x > 13).length;
        // the march away: from the line, past the camp's east side, toward the hill (SIEGE.paths.lionsLeave); under
        // the mist (from 586) each is gone; nobody climbs the hill above the mist
        // (round the west and south of people.js's horse line at x 19-33, z 63)
        const LEAVE = round([[17.0, 54.5], [17.2, 66.5], [28, 69.6], [44, 74], [70, 80], [100, 88], [112, 92]], 3);
        const F0 = [24, 64];
        LINE.forEach((Ln, k) => {
          const g = Ln.g, S = g.S, f = g.f, sx = XS[k], sz = SOL.z;
          if (S.T < SO.call + 0.6) idleTo(S, g.W || [], SO.call + 0.6 + 0.08 * k, stand(f, S.x, S.z, S.yaw, null, CW2));
          const way = g.lineWay ? g.lineWay(sx, sz) : toLinePath(S.x, S.z, sx);
          const jog = { stride: 1.1, gait: (ph, amt) => f.gait(ph, amt, Object.assign({ run: 1 }, f.role === 'spear' && !f.worker ? SP.march : g.walkBase || {})) };
          // (the archers, hurrying back from their bows, come in one after another)
          let tArr = g.M ? 558.9 + 0.75 * (g.x < 0 ? g.i % 4 : 3 - g.i % 4) : 559.5;      // (the farthest slot first)
          // (the wall's spearmen, who have time in hand, take the nearest east slots after the archers have gone by)
          if (g.cwz !== undefined && sx > 13) tArr = 561.5 + 0.4 * Math.max(0, Math.round((20.5 - sx) / 1.35));
          S.walk(way, clamp(plen([[S.x, S.z]].concat(way)) / (tArr - S.T), 2.6, g.M ? 5.0 : 3.8), jog, { endYaw: PI });
          if (S.T > SO.stand[1] - 2) warn.push(S.name + ' into the line late ' + S.T.toFixed(1));
          // the stand: still, breathing, the banners flying
          S.holdTo(LL.turn + 0.12 * (LINE.length - k), (s, I) => ({ pose: idleP(f, I.t, f.role === 'spear' && !f.worker ? SP.march : g.walkBase || null) }));
          // turn east and march away in file
          const order = LINE.length - 1 - k;          // the east end leads
          const lead = order * 1.45;                 // metres behind the head
          const joinD = 0.0;
          const head = slice(LEAVE, joinD, plen(LEAVE));
          const path = [[sx + 0.6, sz + 0.6]];
          if (sx < 15) path.push([Math.min(sx + 4, 15.5), sz + 1.2 + (order % 2) * 0.5]);
          const ofs = order % 2 ? 0.45 : -0.45;
          const tail = offset(head, ofs);
          const p2 = path.concat([[tail[0][0], tail[0][1]]], tail.slice(1));
          // everyone at the same pace (1.7 m/s); the head starts first, the others as the file reaches them
          const dist0 = plen([[S.x, S.z]].concat(path, [tail[0]]));
          const tStart = Math.max(S.T + 0.1, LL.march[0] + lead / 1.7 - dist0 / 1.7 * 0.0);
          S.holdTo(tStart, (s, I) => ({ pose: idleP(f, I.t, f.role === 'spear' && !f.worker ? SP.march : g.walkBase || null) }));
          const maxD = (MIST + 0.4 + 0.12 * k - tStart) * 1.7;
          const wayL = slice(p2.length > 1 ? [[S.x, S.z]].concat(p2) : p2, 0, Math.max(1, Math.min(maxD, 46)));
          S.walk(wayL.slice(1), 1.7, f, { base: () => (f.role === 'spear' && !f.worker ? SP.march : g.walkBase || null) });
          // (if the walk ended before the mist, walk on slowly until it covers him)
          if (S.T < MIST + 0.4) S.holdTo(MIST + 0.4 + 0.12 * k, (s, I) => ({ pose: idleP(f, I.t) }));
          hideTo(S, HOME - 2 + 0.05 * k);
          g.leaveEnd = S.T;
        });
      }

      // ===================================================================================================================
      // BACK TO DAY ONE'S MORNING under the mist (586-596), and the fallen of day two gone with it
      // ===================================================================================================================
      for (const A of LA) { place(A.S, A.mx, A.mz, A.myaw); A.S.holdTo(CYC, stand(A.f, A.mx, A.mz, A.myaw)); }
      for (const g of LS) {
        if (g.L) { g.S.holdTo(HOME - 3 + 0.25 * g.i, lie(g.f, g.L)); hideTo(g.S, HOME + 0.3 * g.i); }
        else hideTo(g.S, HOME + 0.3 * g.i);
        place(g.S, g.mx, g.mz, g.myaw); g.S.holdTo(CYC, stand(g.f, g.mx, g.mz, g.myaw));
      }
      for (const g of LCA) { if (g.L) g.S.holdTo(HOME - 3 + 0.25 * g.i, lie(g.f, g.L)); hideTo(g.S, CYC); }
      for (const g of LG) { hideTo(g.S, HOME + 0.4 * g.i); place(g.S, g.ready[0], g.ready[1], spots.LION_GUNS[g.gi].face); g.S.holdTo(CYC, stand(g.f, g.ready[0], g.ready[1], spots.LION_GUNS[g.gi].face)); }
      for (const g of BS) if (g.S.T < CYC - 0.01) hideTo(g.S, CYC);

      // the bows laid on the ground (rig FLA): the token's own bow in its own frame (two straight limbs bent back, the
      // string), so the bow in the hand and the bow on the ground are the same shape where they change places
      for (const A of LA) {
        const nd = RIG.FLA.node(null, 0, 0, 0), Y = 0x9a6a3a, STR = 0xeee6cc;
        RIG.FLA.limb(nd, V3(0, 0.05, 0), V3(0, 0.88, -0.117), 0.024, 0.012, 0xb5783e, 3, true);
        RIG.FLA.limb(nd, V3(0, -0.05, 0), V3(0, -0.88, -0.117), 0.024, 0.012, 0xb5783e, 3, true);
        RIG.FLA.limb(nd, V3(0, 0.93, -0.117), V3(0, 0, -0.13), 0.009, 0.009, STR, 3, true);
        RIG.FLA.limb(nd, V3(0, 0, -0.13), V3(0, -0.93, -0.117), 0.009, 0.009, STR, 3, true);
        void Y;
        HIDE_AFTER.push(nd);
        A.groundBow = nd;
        // the world frame it lies in: the held bow's x down, its stave across his front, its back toward the pavise
        const fw = [Math.sin(A.face), Math.cos(A.face)], lv = [Math.cos(A.face), -Math.sin(A.face)];
        const gy = gY(A.bowAt[0], A.bowAt[1]) + 0.026;
        A.bowM = new THREE.Matrix4().makeBasis(V3(0, -1, 0), V3(lv[0], 0, lv[1]), V3(fw[0], 0, fw[1])).setPosition(A.bowAt[0], gy, A.bowAt[1]);
      }

      // ---------- bake: one skinned mesh per rig ----------
      let tris = 0;
      for (const k in RIG) { B.finish(RIG[k], ctx.root); RIG[k].mesh.visible = true; tris += RIG[k].tris; }
      for (const nd of HIDE_AFTER) nd.scale.setScalar(1e-4);
      for (const A of LA) { A.bowM.decompose(A.groundBow.position, A.groundBow.quaternion, V3(1, 1, 1)); A.bowPos0 = A.f.bow.node.position.clone(); }
      this.tris = tris;
      const all = [];
      const add = (k, g, o) => { const r = rec(k, g.f, g.S, Object.assign({ idle: g.W || [] }, o)); g.rec = r; all.push(r); return r; };
      LA.forEach((A) => add('LA', A, { kind: 'lionArcher', tag: 'lionArchers', sheaf: A.sheaf, plants: A.plants, A, bowLA: A }));
      LA.forEach((A) => add('FLA', A.M, { kind: 'sword', tag: 'lionArchers' }));
      FBX.forEach((g) => add('FB', g, { kind: g.f.role === 'longspear' ? 'bullSpear' : 'sword', tag: g.f.melee ? 'bullArchers' : g.f.role === 'longspear' ? 'bullLongspears' : 'bullSwords' }));
      LS.forEach((g) => add('LS', g, { kind: 'lionSpear', tag: g.f.role === 'sword' ? 'lionSwords' : 'lionSpears', column: [C2.start, C2.tailArrives + 4], arrows: g.arrows, arrowWin: g.arrowWin }));
      LCA.forEach((g) => add('LCA', g, { kind: g.f.role === 'archer' ? 'lionArcher' : 'lionSpear', tag: g.f.role === 'archer' ? 'lionArchers' : 'lionLongspears', column: [C2.start, C2.tailArrives + 4] }));
      BS.forEach((g) => add('BS', g, { kind: 'bullSpear', tag: g.f.role === 'sword' ? 'bullSwords' : 'bullSpears' }));
      BA.forEach((g) => add('BW', g, { kind: 'bullArcher', tag: 'bullArchers', torch: g.torch }));
      BG.forEach((g) => add('BW', g, { kind: 'gunner', tag: 'bullGunner' }));
      LG.forEach((g) => add('LW', g, { kind: 'gunner', tag: 'gunner' }));
      
      CC.forEach((g) => add(g.i < 8 ? 'CC' : 'LW', g, { kind: 'worker', tag: 'causeway', night: [240, 372] }));
      // the rangers, their horses and the three Lions they fight; their own soft shadows (the scene's pool is full),
      // drawn by the scene's own shadow material in one more draw
      if (RNG.length) {
        // (integration: the base's pool now has room for them, BLOB_MAX 192, so the extra draw is only a fallback)
        const base = ctx.scene.children.find((o) => o.isInstancedMesh && o.renderOrder === 1 && o.material && o.material.map);
        let myBlob = ctx.blob;
        const poolFull = ctx.blob(0.01).r === undefined;   // (a full pool hands back a handle that draws nothing)
        if (base && poolFull) {
          const bm = new THREE.InstancedMesh(base.geometry, base.material, 16);
          bm.count = 0; bm.frustumCulled = false; bm.renderOrder = 1;
          ctx.scene.add(bm);
          const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S4 = new THREE.Vector3(), P4 = new THREE.Vector3();
          myBlob = (r) => {
            const i = bm.count++;
            const h = { r,
              set(x, y, z, k) { bm.setMatrixAt(i, M4.compose(P4.set(x, y + 0.03, z), Q4, S4.set(r * (k || 1), 1, r * 0.85 * (k || 1)))); bm.instanceMatrix.needsUpdate = true; },
              hide() { bm.setMatrixAt(i, M4.makeScale(0, 0, 0)); bm.instanceMatrix.needsUpdate = true; } };
            h.hide();
            return h;
          };
        }
        for (const R of RNG) { R.hrec = rec('RH', R.h, R.HS, { kind: 'rangerHorse', tag: 'rangerHorse', custom: true, horse: true, blob: myBlob, idle: R.HW, R }); all.push(R.hrec); }
        for (const R of RNG) { R.rec = rec('RG', R.f, R.S, { kind: 'ranger', tag: 'ranger' + R.name, custom: true, blob: myBlob, idle: R.W, R }); all.push(R.rec); R.home = R.f.root.parent; }
        RLN.forEach((L) => add('RL', L, { kind: 'lionSword', tag: 'lionSwords', arrows: L.arrows, arrowWin: L.arrowWin, blob: myBlob }));
        this.ML = { x: 0, y: 0, z: 0, yaw: 0 };
        this._fr = new THREE.Frustum(); this._pm = new THREE.Matrix4(); this._mi = new THREE.Matrix4(); this._bb = new THREE.Box3(); this._sph = new THREE.Sphere(); this._va = new THREE.Vector3(); this._vb = new THREE.Vector3(); this._q = new THREE.Quaternion(); this._up = new THREE.Vector3(0, 1, 0);
      }
      for (const g of figs) {
        g.f.floor = (x, z) => sY(x, z);
        g.seed = g.f.seed;
        if (Math.abs(g.S.T - CYC) > 0.01) console.error('armies: ' + g.S.name + ' ends at ' + g.S.T.toFixed(2));
      }
      this.pileProps = pileProps;
      this.LA = LA;
      this.JOBS = JOBS;
      // the torches' glows: lanterns moved with them (the base draws the glow; out of sight when no torch is held)
      this.torchL = [];
      for (const g of figs) if (g.torch) { const i = ctx.addLantern(new THREE.Vector3(0, -50, 0)); if (i >= 0) this.torchL.push({ g, i }); }
      this.lanternPoints = ctx.scene.children.find((o) => o.isPoints && o.geometry && o.geometry.attributes && o.geometry.attributes.aGlow) || null;
      this._v = new THREE.Vector3();

      // ---------- labels and tap moments ----------
      const tagPos = (g, from, to, inside) => () => {
        if (g.hidden || g.lying) return null;
        const ct = ctx.cycle.t;
        if (from !== undefined && (inside ? ct < from || ct > to : ct >= from && ct <= to)) return null;
        return g.f.headTop();
      };
      for (const g of figs) {
        const o = { onTap: (now) => {
          const ct = ctx.cycle.t, dur = g.kind === 'lionArcher' ? 5.6 : 3.4;
          const ok = g.idle.some(([a, b]) => ct >= a && ct + dur <= b);
          if (ok) g.tapAt = now;
        } };
        if (g.column) { ctx.tag(g.tag, tagPos(g, g.column[0], g.column[1], false), o); ctx.tag('column', tagPos(g, g.column[0], g.column[1], true), o); }
        else if (g.night) { ctx.tag('causeway', tagPos(g, g.night[0], g.night[1], false), Object.assign({ person: true }, o)); ctx.tag('camp', tagPos(g, g.night[0], g.night[1], true), Object.assign({ person: true }, o)); }
        else ctx.tag(g.tag, tagPos(g), o);
      }

      // ---------- published ----------
      const looseAt = (i) => {
        const v = T.volleys[i];
        if (!v) return [];
        if (v.side === 'bull') return v.t > 505 && v.t < 509 ? [bullLoose[0], bullLoose[1]] : bullLoose;
        if (v.t < 455) return lionLoose;
        const w = wave2[v.t];
        if (w === 'C') return LCA.filter((g) => g.f.role === 'archer' && g.line && !(g.fellAt < v.t)).map((g) => [g.line[0], gY(g.line[0], g.line[1]) + 1.95, g.line[1] - 0.45]);
        return lionLoose.filter((_, k) => (w === 'W' ? k < 4 : k >= 4));
      };
      ctx.armies = { lionLoose, bullLoose, looseAt, volleyFalls, fallen, lionGunsManned: manned, check: (step, from, to) => this.check(ctx, step, from, to) };
      for (const w of warn) console.warn('armies: ' + w);
      this.SS = SS;
      this.HITS = HITS;
      window.__armies = this;
    },

    // A check over the whole cycle: anyone standing closer than 0.5 m to anyone (or 0.35 m to a lying body), and
    // anyone within 4 m of a stone as it hits. Returns a list of strings (window.__armies.check()).
    check(ctx, step, from, to) {
      step = step || 0.2; from = from || 0; to = to || 600;
      const out = [], I = { t: 0, ct: 0, n: 0 }, figs = this.figs;
      const pairsOK = (a, b) => (a.S.name + b.S.name).match(/x/) === null;
      void pairsOK;
      const seen = new Map();
      // intended contact: helpers and the helped, carriers and the carried, pairs walking home side by side
      const ok = this.okPairs || [];
      const okAt = (a, b, ct) => ok.some((q) => ct >= q[2] && ct <= q[3] && ((q[0] === a && q[1] === b) || (q[0] === b && q[1] === a)));
      for (let ct = from; ct < to; ct += step) {
        I.t = ct; I.ct = ct;
        const pts = [], tips = [];
        for (const g of figs) {
          const st = g.S.sample(ct, I);
          if (st.hide) continue;
          if (g.R && !g.horse && g.R.mode(ct) !== 'foot') continue;
          if (g.horse) { if (g.R.fadeAt(ct) < 0.3) continue; for (const k of [0.6, -0.55]) pts.push({ g, x: st.x + Math.sin(st.yaw) * k, z: st.z + Math.cos(st.yaw) * k, y: null, lying: false }); continue; }
          const lying = st.pitch < -0.6, y = st.y !== undefined && st.y !== null ? st.y : null;
          if (lying) {
            for (const k of [0.3, 0.9, 1.5]) pts.push({ g, x: st.x - Math.sin(st.yaw) * k, z: st.z - Math.cos(st.yaw) * k, y, lying: true, carried: st.lift > 0.5 });
          } else {
            pts.push({ g, x: st.x, z: st.z, y, lying: false });
            // a long spear's point, about 2.7 m ahead of him at chest height
            if (g.f.role === 'longspear' && st.pose.af0 > 0.55) tips.push({ g, x: st.x + Math.sin(st.yaw) * 2.7, z: st.z + Math.cos(st.yaw) * 2.7 });
          }
          for (const H of this.HITS) {
            if (ct < H.impact - 1.2 || ct > H.impact + 1.2) continue;
            const yy = y === null ? ctx.surfaceY(st.x, st.z) : y;
            const d = Math.hypot(st.x - H.at[0], yy + 0.9 - H.at[1], st.z - H.at[2]);
            if (d < 4) { const key = g.S.name + H.id; if (!seen.has(key)) { seen.set(key, 1); out.push('stone ' + H.id + ' ' + d.toFixed(1) + ' m from ' + g.S.name + ' at ' + ct.toFixed(1)); } }
          }
        }
        for (const tp of tips) for (const q of pts) {
          if (q.g === tp.g || q.lying || q.y !== null) continue;
          const d = Math.hypot(tp.x - q.x, tp.z - q.z);
          if (d < 0.45) { const key = 'tip ' + tp.g.S.name + '/' + q.g.S.name, last = seen.get(key); if (last === undefined || ct - last > 3) out.push(key + ' ' + d.toFixed(2) + ' m at ' + ct.toFixed(1)); seen.set(key, ct); }
        }
        for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) {
          const p = pts[a], q = pts[b];
          if (p.g === q.g || p.carried || q.carried) continue;
          if (okAt(p.g.S.name, q.g.S.name, ct)) continue;
          if ((p.y === null) !== (q.y === null)) continue;
          if (p.y !== null && Math.abs(p.y - q.y) > 1.2) continue;
          if (p.lying && q.lying) continue;
          const lim = p.lying || q.lying ? 0.38 : 0.5;
          const d = Math.hypot(p.x - q.x, p.z - q.z);
          if (d < lim) {
            const key = [p.g.S.name, q.g.S.name].sort().join('/');
            const last = seen.get(key);
            if (last === undefined || ct - last > 3) out.push(key + ' ' + d.toFixed(2) + ' m at ' + ct.toFixed(1) + (p.lying || q.lying ? ' (a body)' : ''));
            seen.set(key, ct);
          }
        }
      }
      return out;
    },

    // The rangers each frame: the horses first (the riders sit on them), then the riders (on the saddle, getting on or
    // off at the horse's side, or on foot), the arrows; then rigs RG, RH and RL are drawn only if the camera can see
    // someone on them (a sphere round everyone showing, with room for a horse's length and an arrow's flight).
    rangersUpdate(t, ct, ctx, vis) {
      const I = this.I, M = window.Motion, CHS = window.CHARACTERS, HA = CHS.horse.anim, sY = ctx.surfaceY;
      const ARMK = this.ARMK || (this.ARMK = ['af0', 'af1', 'ao0', 'ao1', 'at0', 'at1', 'e0', 'e1', 'hx', 'hy', 'hz']);
      const bbG = this._bb, va = this._va;
      const box = this._rb;
      for (const R of this.RNG) {
        const g = R.hrec, h = R.h, st = g.S.sample(ct, I), fade = R.fadeAt(ct);
        if (st.hide || fade < 0.001) { if (!g.hidden) { h.set({ hide: true }); g.shadow.hide(); g.hidden = true; } R.hv = 0; continue; }
        g.hidden = false; vis.RH = true;
        const tk = t - g.tapAt;
        if (tk >= 0 && tk < 3.2) st.pose = (st.v || 0) < 0.3 ? HA.tap(clamp(tk / 3.0, 0, 1), h.seed, st.pose) : HA.toss(clamp(tk / 1.6, 0, 1), h.seed, st.pose);
        h.set(st);
        h.root.scale.setScalar(Math.max(1e-4, fade));
        R.hv = st.v || 0;
        const p = h.root.position;
        g.shadow.set(p.x, sY(p.x, p.z), p.z, 1.2 * fade);
        box.RH.expandByPoint(p);
      }
      const ML = this.ML;
      for (const R of this.RNG) {
        const g = R.rec, f = R.f, h = R.h;
        f.wield(R.wieldAt(ct));
        const st = g.S.sample(ct, I), mode = R.mode(ct);
        if (st.hide || (mode !== 'foot' && R.hrec.hidden)) {
          if (!g.hidden) { if (f.root.parent !== R.home) R.home.add(f.root); f.set({ hide: true }); g.shadow.hide(); g.hidden = true; }
          continue;
        }
        g.hidden = false; vis.RG = true;
        let pose = st.pose;
        const tk = t - g.tapAt;
        if (tk >= 0 && tk < 3.0) { const q = f.anim.greet(tk / 3.0), w = win(tk, 0, 3.0, 0.5); pose = Object.assign({}, pose); for (const k of ARMK) pose[k] = lerp(pose[k], q[k], w); }
        if (mode === 'ride') {
          if (f.root.parent !== h.seat) h.seat.add(f.root);
          f.root.position.set(0, R.RY - 1.35, 0); f.root.rotation.set(0, 0, 0); f.root.scale.setScalar(1);
          const gk = SM((R.hv - 3) / 6);
          if (gk > 0) { pose = Object.assign({}, pose); pose.lean += 0.14 * gk; pose.hx -= 0.1 * gk; }
          h.seat.updateWorldMatrix(true, false);
          f.pose(f.follow(pose));
          g.shadow.hide();
          box.RG.expandByPoint(h.root.position);
        } else if (mode === 'mount') {
          if (f.root.parent !== h.root) h.root.add(f.root);
          const u = clamp(R.mountU(ct), 0, 1), up = SM((u - 0.22) / 0.42), over = SM((u - 0.38) / 0.45), turn = SM((u - 0.32) / 0.5);
          ML.x = lerp(0.72, 0, over); ML.y = R.RY * up + 0.12 * Math.sin(PI * SM((u - 0.3) / 0.6)); ML.z = lerp(0.16, 0.1, over);
          ML.yaw = -PI / 2 + PI / 2 * turn;
          f.root.position.set(ML.x, ML.y, ML.z); f.root.rotation.set(0, ML.yaw, 0); f.root.scale.setScalar(1);
          h.root.updateWorldMatrix(true, false);
          f.pose(f.follow(pose));
          g.shadow.hide();
          box.RG.expandByPoint(h.root.position);
        } else {
          if (f.root.parent !== R.home) R.home.add(f.root);
          st.pose = pose;
          f.set(st);
          const p = f.root.position;
          g.shadow.set(p.x, sY(p.x, p.z), p.z);
          box.RG.expandByPoint(p);
        }
        f.eyes.scale.y = M.blink(t, f.seed);
      }
      // the arrows: a shallow arc from the bow to where it lands; in a shield it's gone into the shield's own arrows,
      // in the ground it stays, tip buried, until the mist
      const up = this._up, q = this._q, vb = this._vb;
      for (const a of this.RAR) {
        const nd = a.nd;
        if (!a.t0 || ct < a.t0 || ct >= a.until || a.shooter.rec.hidden) { nd.scale.setScalar(1e-4); continue; }
        if (!a.A) {
          // where he looses from: his bow hand at the loose, in front of his face
          const s = a.shooter.S.sample(a.t0, { t: a.t0, ct: a.t0, n: 0 });
          a.A = [s.x + Math.sin(s.yaw) * 0.55, sY(s.x, s.z) + 1.5, s.z + Math.cos(s.yaw) * 0.55];
          a.B[1] = sY(a.B[0], a.B[2]) + a.By;
          a.h = 0.6 + 0.08 * Math.hypot(a.B[0] - a.A[0], a.B[2] - a.A[2]);
        }
        const u = Math.min(1, (ct - a.t0) / (a.t1 - a.t0)), A = a.A, Bp = a.B;
        vb.set(Bp[0] - A[0], Bp[1] - A[1] + 4 * a.h * (1 - 2 * u), Bp[2] - A[2]).normalize();
        va.set(A[0] + (Bp[0] - A[0]) * u, A[1] + (Bp[1] - A[1]) * u + 4 * a.h * u * (1 - u), A[2] + (Bp[2] - A[2]) * u);
        const back = u < 1 ? 0.4 : 0.26;
        nd.position.set(va.x - vb.x * back, va.y - vb.y * back, va.z - vb.z * back);
        nd.quaternion.copy(q.setFromUnitVectors(up, vb));
        nd.scale.setScalar(1);
        box.RG.expandByPoint(nd.position);
        vis.RG = true;
      }
      void bbG;
    },

    update(t, dt, ctx) {
      if (!this.figs) return;
      const ct = ctx.cycle.t, I = this.I, K = ctx.figureKit, SS = this.SS;
      I.t = t; I.ct = ct; I.n = ctx.cycle.n; this.NOW.ct = ct;
      const vis = {};
      // a box round everyone showing on each rig (and its props lying apart from them), for the camera test below
      if (!this._rb) { this._rb = {}; for (const k in this.RIG) this._rb[k] = new ctx.THREE.Box3(); }
      const RB = this._rb;
      for (const k in RB) RB[k].makeEmpty();
      for (let gi = 0; gi < this.figs.length; gi++) {
        const g = this.figs[gi], f = g.f;
        if (g.custom) continue;
        const st = g.S.sample(ct, I);
        if (st.hide) {
          if (!g.hidden) { f.set(st); g.shadow.hide(); g.hidden = true; }
          if (g.sheaf) g.sheaf.scale.setScalar(1e-4);
          if (g.torch) g.torch.scale.setScalar(1e-4);
          if (g.bundle) { g.bundle.scale.setScalar(1e-4); g.basket.scale.setScalar(1e-4); }
          if (g.bough) g.bough.scale.setScalar(1e-4);
          if (g.arrows) g.arrows.scale.setScalar(1e-4);
          continue;
        }
        vis[g.k] = true;
        g.hidden = false;
        g.lying = st.pitch < -0.6;
        // a tapped moment, laid over the timeline and blended in and out
        const tk = t - g.tapAt;
        let handSheaf = st.pose.sheaf || 0, tapPlant = 0;
        if (tk >= 0 && tk < 6 && !g.lying) {
          if (g.kind === 'lionArcher') {
            const w = win(tk, 0, 5.6, 0.6), b = f.base, AR = SS.poses.archer;
            const reach = K.P(Object.assign({}, b, { af1: -0.35, e1: 0.7, ao1: 0.3, hx: 0.15, hy: -0.3 })), bend = K.P(Object.assign({}, b, AR.plant)), up = K.P(b);
            const p = tk < 0.9 ? reach : tk < 2.0 ? K.mix(reach, bend, SM((tk - 0.9) / 0.6)) : tk < 3.4 ? K.mix(bend, up, SM((tk - 2.0) / 0.6)) : tk < 4.6 ? K.mix(up, bend, SM((tk - 3.4) / 0.6)) : K.mix(bend, reach, SM((tk - 4.6) / 0.5));
            st.pose = K.mix(st.pose, p, w);
            handSheaf = (tk > 0.5 && tk < 1.75) || (tk > 4.1 && tk < 5.3) ? 1 : 0;
            tapPlant = tk >= 1.75 && tk <= 4.1 ? 1 : 0;
          } else if (g.kind === 'bullArcher') {
            const w = win(tk, 0, 3.4, 0.6), s = Math.sin(tk * 6);
            st.pose = K.mix(st.pose, K.P(Object.assign({}, f.base, SS.poses.archer.cheer, { af0: 2.8 + 0.12 * s, y: 0.02 * Math.max(0, s) })), w);
          } else if (g.kind === 'sword') {
            const w = win(tk, 0, 3.4, 0.6), s = Math.sin(tk * 6);
            st.pose = K.mix(st.pose, K.P(Object.assign({}, f.base, { af1: 2.55 + 0.15 * s, e1: 0.3, ao1: 0.3, at1: 0, af0: 0.9, e0: 1.2, ao0: 0.35, at0: 0.6, hx: -0.3, lean: -0.06, y: 0.02 * Math.max(0, s) })), w);
          } else if (g.kind === 'gunner' || g.kind === 'worker') {
            const w = win(tk, 0, 3.4, 0.6), s = Math.sin(tk * 9);
            st.pose = K.mix(st.pose, K.P(Object.assign({}, f.base, { af1: 2.5 + 0.1 * s, e1: 0.6 + 0.35 * s, ao1: 0.45 + 0.2 * s, hx: -0.12 })), w);
          } else {
            const w = win(tk, 0, 3.4, 0.6), s = Math.sin(tk * 6);
            st.pose = K.mix(st.pose, K.P(Object.assign({}, f.base, { af0: 2.35 + 0.15 * s, e0: 0.5, at0: 0.25, ao0: 0.3, af1: 0.5 + 0.12 * s, e1: 0.9 - 0.2 * s, ao1: 0.15, hx: -0.3, lean: -0.06, y: 0.03 * Math.max(0, s) })), w);
          }
        }
        if (f.sheaf) st.pose.sheaf = handSheaf;
        f.set(st);
        if (g.bowLA) {
          const tg = st.tag, nd = f.bow.node, A = g.bowLA;
          nd.position.copy(A.bowPos0);
          if (tg && tg.bowOff) nd.scale.setScalar(1e-4);
          else {
            nd.scale.setScalar(1);
            const k = tg && tg.bow ? tg.bow : 0;
            if (k > 0) {
              const M5 = this._m5 || (this._m5 = new ctx.THREE.Matrix4()), q5 = this._q5 || (this._q5 = new ctx.THREE.Quaternion()), p5 = this._p5 || (this._p5 = new ctx.THREE.Vector3()), s5 = this._s5 || (this._s5 = new ctx.THREE.Vector3());
              f.root.updateMatrixWorld(true);
              M5.copy(f.hands[0].matrixWorld).invert().multiply(A.bowM).decompose(p5, q5, s5);
              nd.position.lerp(p5, k); nd.quaternion.slerp(q5, k);
            }
          }
        }
        f.eyes.scale.y = g.lying ? 0.1 : window.Motion.blink(t, g.seed);
        const p = f.root.position;
        RB[g.k].expandByPoint(p);
        const gy = st.y !== undefined && st.y !== null ? st.y : ctx.surfaceY(p.x, p.z);
        if (g.lying) g.shadow.set(p.x - Math.sin(st.yaw) * 0.8, st.lift > 0.5 ? gy : gy, p.z - Math.cos(st.yaw) * 0.8, st.lift > 0.5 ? 1.1 : 1.5);
        else g.shadow.set(p.x, gy, p.z);
        // the planted sheaf
        if (g.sheaf) {
          let k = 0, sx = 0, sz = 0;
          for (const [a, b] of g.plants) if (ct > a + 1.25 && ct < b) { k = 1; sx = g.A.x + Math.sin(g.A.face) * 0.5 + Math.cos(g.A.face) * 0.12; sz = g.A.z + Math.cos(g.A.face) * 0.5 - Math.sin(g.A.face) * 0.12; }
          if (tapPlant && !k) { k = 1; const a = st.yaw; sx = p.x + Math.sin(a) * 0.5 + Math.cos(a) * 0.12; sz = p.z + Math.cos(a) * 0.5 - Math.sin(a) * 0.12; }
          if (k) { g.sheaf.position.set(sx, ctx.groundY(sx, sz), sz); g.sheaf.scale.setScalar(1); RB[g.k].expandByPoint(g.sheaf.position); } else g.sheaf.scale.setScalar(1e-4);
        }
        // arrows in his shield after a volley (while he's down and until he's out of sight)
        if (g.arrows && g.arrowWin) { let on = false; for (const [a, b] of g.arrowWin) if (ct > a && ct < b) { on = true; break; } g.arrows.scale.setScalar(on ? 1 : 1e-4); }
        // the torch
        if (g.torch) g.torch.scale.setScalar(st.torch || (st.pose && st.pose.torch) ? 1 : 1e-4);
        // the bough
        if (g.bough) {
          let on = false;
          for (const [a, b] of g.boughs) if (ct > a && ct < b) { on = true; break; }
          if (on) { const a = st.yaw; g.bough.position.set(p.x + Math.sin(a) * 0.45, p.y + 1.05, p.z + Math.cos(a) * 0.45); g.bough.rotation.set(0, a + PI / 2, 0); g.bough.scale.setScalar(1); } else g.bough.scale.setScalar(1e-4);
        }
      }
      // the chain's loads: from hand to hand along the line (a little arc each pass), then lifted by the man at the
      // front from his arms to `from` for the heave; at t0 it's newworks.js's
      if (this.trips) {
        for (const key in this.loadPool) for (const nd of this.loadPool[key]) nd.scale.setScalar(1e-4);
        const H = this._h || (this._h = [new ctx.THREE.Vector3(), new ctx.THREE.Vector3()]), byName = this._byName || (this._byName = {});
        if (!this._named) { for (const g of this.figs) byName[g.S.name] = g; this._named = true; }
        const hand = (h, out) => {
          if (typeof h === 'string') { const P0 = h === 'pile:bundle' ? [8.6, 9.7] : [12.4, 9.7]; return out.set(P0[0], ctx.groundY(P0[0], P0[1]) + 0.5, P0[1]); }
          const g = byName['carrier' + h], p = g.f.root.position, a = g.f.root.rotation.y;
          return out.set(p.x + Math.sin(a) * 0.38, p.y + 1.12, p.z + Math.cos(a) * 0.38);
        };
        for (const tr of this.trips) {
          if (tr.prop === undefined) continue;
          const end = tr.back ? tr.te : tr.kind === 'earth' ? tr.job.t + 0.3 : tr.job.t0;
          if (ct < tr.ts || ct >= end) continue;
          if (tr.kind === 'kept') {
            const g = byName['carrier' + tr.holders[0]];
            if (g.hidden) continue;
            const p = g.f.root.position, a = g.f.root.rotation.y, nd = this.loadPool.basket[tr.prop];
            nd.position.set(p.x + Math.cos(a) * 0.32 + Math.sin(a) * 0.12, p.y + 0.55, p.z - Math.sin(a) * 0.32 + Math.cos(a) * 0.12); nd.rotation.set(0, a, -0.2); nd.scale.setScalar(1);
            nd.userData.earth.scale.setScalar(1e-4);
            continue;
          }
          const nd = tr.kind === 'bundle' ? this.loadPool.bundle[tr.prop] : this.loadPool.basket[tr.prop];
          let x, y, z, pitch = 0;
          if (ct < tr.te) {
            const u = (ct - tr.ts) / 0.55, k = Math.min(tr.holders.length - 2, Math.floor(u)), w = SM(u - k);
            hand(tr.holders[k], H[0]); hand(tr.holders[k + 1], H[1]);
            x = lerp(H[0].x, H[1].x, w); y = lerp(H[0].y, H[1].y, w) + 0.35 * Math.sin(PI * w); z = lerp(H[0].z, H[1].z, w);
          } else {
            const g = byName['carrier' + tr.job.head], p = g.f.root.position, k = SM((ct - tr.te - 0.1) / 0.85), F = tr.job.from;
            x = lerp(p.x, F[0], k); y = lerp(p.y + 1.15, F[1], k); z = lerp(p.z - 0.32, F[2], k);
            if (tr.kind === 'earth') pitch = 0.9 * SM((ct - tr.job.t0 + 0.35) / 0.35);
          }
          nd.position.set(x, y, z); nd.rotation.set(-pitch, 0, 0); nd.scale.setScalar(1);
          RB.CC.expandByPoint(nd.position);
          if (nd.userData.earth) nd.userData.earth.scale.setScalar(tr.kind === 'empty' ? 1e-4 : 1);
        }
        const n = (key) => this.JOBS.filter((j) => j.pile === key && j.t0 - 3 > ct).length;
        for (const pp of this.pileProps) {
          const on = ct > 330 && ct < 456, left = on ? n(pp.key) / pp.n : 0;
          const sy = !on ? 1e-4 : pp.key === 'earth' ? 0.3 + 0.7 * left : left > 0 ? 0.35 + 0.65 * left : 1e-4;
          pp.nd.scale.set(sy > 1e-3 ? 1 : 1e-4, sy, sy > 1e-3 ? 1 : 1e-4);
          if (sy > 1e-3) RB.CC.expandByPoint(pp.nd.position);
        }
      }
      // the bows on the ground
      if (this.LA) for (const A of this.LA) {
        const on = ct > A.bowOn && ct < A.bowOffT;
        A.groundBow.scale.setScalar(on ? 1 : 1e-4);
        if (on) { vis.FLA = true; RB.FLA.expandByPoint(A.groundBow.position); }
      }
      // the rangers, their horses and arrows (and whether the camera can see rigs RG, RH, RL at all)
      if (this.RNG && this.RNG.length) this.rangersUpdate(t, ct, ctx, vis);
      // rigs with nobody on stage aren't drawn, and nor are rigs whose people are all out of the camera's view (a sphere
      // round them with room for a lying man, a levelled spear, a horse and an arrow's flight)
      {
        const cam = ctx.camera, fr = this._fr || (this._fr = new ctx.THREE.Frustum()), pm = this._pm || (this._pm = new ctx.THREE.Matrix4());
        const mi = this._mi || (this._mi = new ctx.THREE.Matrix4()), sph = this._sph || (this._sph = new ctx.THREE.Sphere());
        cam.updateMatrixWorld();
        pm.multiplyMatrices(cam.projectionMatrix, mi.copy(cam.matrixWorld).invert());
        fr.setFromProjectionMatrix(pm);
        for (const k in this.RIG) {
          if (!vis[k] || RB[k].isEmpty()) continue;
          RB[k].getBoundingSphere(sph);
          sph.radius += 3.5; sph.center.y += 1.0;
          if (!fr.intersectsSphere(sph)) vis[k] = false;
        }
      }
      for (const k in this.RIG) this.RIG[k].mesh.visible = !!vis[k];
      // torch glows
      if (this.lanternPoints && this.torchL.length) {
        const pa = this.lanternPoints.geometry.attributes.position, v = this._v;
        for (const L of this.torchL) {
          const nd = L.g.torch;
          if (nd.scale.x > 0.5 && !L.g.hidden) { nd.updateWorldMatrix(true, false); v.set(0, 0.5, 0).applyMatrix4(nd.matrixWorld); pa.setXYZ(L.i, v.x, v.y, v.z); }
          else pa.setXYZ(L.i, 0, -50, 0);
        }
        pa.needsUpdate = true;
      }
    },
  });
})();
