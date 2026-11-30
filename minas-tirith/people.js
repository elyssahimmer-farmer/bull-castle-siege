// people.js: the full figures and great beasts near the story of the Siege of Minas Tirith and the Battle of the
// Pelennor Fields (600 s; DESIGN.md §5, §6, §9, §10, "Gentle handling"; MT.times in index.html is the source of truth for
// every time and MT for every place). Every figure is an approved character (characters/*.js) driven by its own
// FigureKit.Script, which fills the 600 s exactly and matches at the seam: everyone is back in their 0-s place (or out
// of sight) under the final smoke (590-598).
//
// The rigs (one draw each) are grouped by place and by when their people are on stage; a whole rig is hidden
// (mesh.visible false: no draw, no triangles) while none of its people shows, and skipped by the renderer while they're
// all out of view (its bounding sphere follows them):
//   grond  the two great beasts that draw Grond (yoked beside its head; led aside to MT.grond.beastsPark when it
//          arrives), the six mountain-trolls at MT.grond.trolls (walk beside it, take the chains, swing it at the three
//          strokes, haul it back, stand; walk away east when the host flees), and the orc captain who rides with Grond.
//   wk     the Lord of the Nazgûl on his black horse (behind Grond at the camp, following it, raising his sword at each
//          stroke, riding into the gateway, still before Gandalf, turning away at the horns and riding off east into the
//          dark), and on the fell beast (circling high 320, diving, landing near the king 337.5, the strike at Éowyn's
//          shield 355, the gentle fall 357.5); he steps down, strikes her shield, Merry strikes from behind, her last
//          stroke, and the empty mantle and crown sink flat (366-370) and lie there until the smoke.
//   gate   Gandalf on Shadowfax (bareback; down from the first circle's south street 178-188 to MT.gandalf, the staff
//          raised and glowing softly; he does not move; aside at 244; out along the South Road 462-484 to the hillock)
//          and Pippin on a step behind the first wall's parapet by the gate, watching, startled at the blows, cheering.
//   rohan  Théoden on Snowmane, Éomer on Firefoot, Éowyn as Dernhelm on Windfola with Merry before her, and two Riders:
//          through the breach and across the field in the charge (singing), the black serpent cast down (318), the
//          king thrown gently (340) and Snowmane standing by him, Éowyn's stand, the Riders gathering round the king,
//          Éomer leading on round the mûmakil, the ships, the meeting with Aragorn (512), sunset.
//   harad  the three mûmakil (standing back in the Haradrim's field, coming forward 376-394, standing like towers,
//          lumbering away 548), the Haradrim's chieftain with the black serpent standard (cast down at 318; he topples
//          and lies still), and an orc captain at the host's south companies.
//   ships  Aragorn with the King's banner at the bow of the first black ship (unfurled 446), Gimli, Legolas, Elladan
//          and Elrohir: they leap ashore at the Harlond (455-462) and fight up from the river (strokes onto the shields
//          of two orcs who give ground and run at 498) to the hillock, where Aragorn and Éomer meet.
//   sortie three dwarves at the head of the column out of the broken gate (376-410), Prince Imrahil and a knight of
//          Dol Amroth riding out (384-404).
// Gentle handling: the fallen (Théoden, the chieftain, the fell beast, the empty mantle) lie still and nobody touches
// them; no blood, nothing in anyone; horses are never hurt (Snowmane rears briefly and stands by his king; Windfola
// shies and trots off to graze). Tap moments are gestures that blend back (a raised staff, axe, bow, spear, lance, a
// troll's scratch, a mûmak's trunk, Pippin's wave, a dwarf's shield thump, a horse's toss); never on the fallen.
// window.__people: state(name, t), rigs(), trisAt(t), check() (pairs that come too close).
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
  const easeIO = (x) => { x = clamp(x, 0, 1); return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x); };
  const CYCLE = 600;
  const fwd = (y) => [Math.sin(y), Math.cos(y)];
  const left = (y) => [Math.cos(y), -Math.sin(y)];
  const add2 = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k];

  // ---------- moving steps on a FigureKit.Script (as the castle siege's people.js) ----------
  // a walk of L metres in dur seconds, easing up over ra and down over rb (jerk-free ramps)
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
    out = out || [0, 0];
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
  // a parallel polyline o metres to the left of travel
  function offsetPts(pts, o) {
    return pts.map((q, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = hyp(dx, dz) || 1;
      return [q[0] + dz / L * o, q[1] - dx / L * o];
    });
  }

  // The general moving step: pos(s, out) gives x, z, yaw for s in 0..dur. Sampled at 60 Hz once; the speed (turning on
  // the spot counted as stepping, o.turnR metres per radian) drives the stride phase of every gait in the set, so the
  // feet (or hooves) stay planted whatever the speed does. A gait's amount runs past 1 (up to amax) when it's driven
  // faster than its own speed: its steps lengthen with it (the beasts drawing Grond, the trolls beside it). o.back walks
  // backwards (the phase runs backwards).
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
    const G = set.gaits, PH = G.map(() => new Float64Array(n + 1)), sg = o.back ? -1 : 1;
    const amtOf = (g, v) => Math.min(G[g].amax || 1, Math.sqrt(Math.max(0, v / G[g].vmax)));
    for (let g = 0; g < G.length; g++) {
      PH[g][0] = o.phase0 || 0;
      for (let i = 1; i <= n; i++) {
        const v = 0.5 * (V[i] + V[i - 1]);
        PH[g][i] = PH[g][i - 1] + sg * v * dt / (G[g].stride * Math.max(0.35, amtOf(g, v))) * TAU;
      }
    }
    const ph = new Float64Array(G.length), am = new Float64Array(G.length), yf = o.y;
    return S._push(dur, (s, I) => {
      const u = clamp(s / dt, 0, n), i = Math.min(n - 1, Math.floor(u)), k = u - i;
      const v = V[i] + (V[i + 1] - V[i]) * k, x = X[i] + (X[i + 1] - X[i]) * k, z = Z[i] + (Z[i + 1] - Z[i]) * k;
      for (let g = 0; g < G.length; g++) { ph[g] = PH[g][i] + (PH[g][i + 1] - PH[g][i]) * k; am[g] = amtOf(g, v); }
      return { x, z, y: typeof yf === 'function' ? yf(x, z, s) : yf, yaw: Y[i] + (Y[i + 1] - Y[i]) * k, pose: set.pose(v, ph, am, s, I, x, z),
        lift: o.lift ? o.lift(s) : 0, pitch: 0, hide: false, tag: typeof o.tag === 'function' ? o.tag(s) : o.tag, v, ph: ph[G.length - 1], ph0: ph[0] };
    });
  }
  function pushPath(S, pts, dur, set, o) {
    o = o || {};
    const R = new Path(roundPts([[S.x, S.z]].concat(pts), o.round === undefined ? 1.2 : o.round));
    const ez = o.ez ? o.ez(R.L, dur) : easeAB(R.L, dur, o.ra === undefined ? 0.8 : o.ra, o.rb === undefined ? 0.8 : o.rb), ey = o.endYaw;
    const st = pushMove(S, dur, (s, out) => {
      const d = ez(s);
      R.xz(d, out);
      let y = R.yaw(d);
      if (o.faceYaw !== undefined) y = o.faceYaw;
      if (ey !== undefined) y = lerpA(y, ey, smooth(1 - (R.L - d) / 0.8));
      out[2] = y;
    }, set, Object.assign({ turnR: ey !== undefined ? 0.5 : 0 }, o));
    st.path = R;
    return st;
  }
  function pushTurn(S, yaw1, dur, set, o) {
    const x = S.x, z = S.z, y0 = S.yaw;
    return pushMove(S, dur, (s, out) => { out[0] = x; out[1] = z; out[2] = lerpA(y0, yaw1, smooth(s / dur)); }, set, Object.assign({ turnR: 0.7 }, o || {}));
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
  // the reset: everyone fades out under the thick smoke and back in, in their 0-s places, before it thins
  const OUT = 590.5, OUT1 = 593, IN0 = 594.5, IN1 = 597;
  const ARMK = ['af0', 'af1', 'e0', 'e1', 'ao0', 'ao1', 'at0', 'at1'];
  const SEAM = (a, b) => [[-10, -9, a, b], [IN0, IN1, 700, 701]];   // on from the start until a..b, again after the reset

  window.Scene.register({
    name: 'people',
    init(ctx) {
      const THREE = ctx.THREE, K = ctx.figureKit, M = window.Motion, B = ctx.Blocky, P = K.P, CH = window.CHARACTERS || {};
      for (const k of ['horse', 'rohan', 'hero', 'enemy', 'gondor', 'orc', 'dwarf', 'beast']) if (!CH[k]) { console.warn('people: missing character ' + k); return; }
      const MT = ctx.MT, T = MT.times, kit = ctx.kit;
      const ground = (x, z) => ctx.surfaceY(x, z);
      const O = (...a) => Object.assign({}, ...a);
      const HA = CH.horse.anim, HG = CH.horse.gaits;
      const RA = CH.rohan.anim, RP = CH.rohan.poses, RD = CH.rohan.DUR;
      const HEA = CH.hero.anim, HED = CH.hero.DUR;
      const EA = CH.enemy.anim, EP = CH.enemy.poses, ED = CH.enemy.DUR;
      const BA = CH.beast.anim, BD = CH.beast.dur;
      const GA = CH.gondor.ANIM, GP = CH.gondor.POSES, GD = CH.gondor.DUR;
      const OA = CH.orc.anim, OP = CH.orc.poses, OD = CH.orc.DUR;
      const DA = CH.dwarf.anim, DP = CH.dwarf.poses, DD = CH.dwarf.DUR;
      const all = [], self = this;
      this.all = all;

      // ================= the rigs and the cast =================
      const RIG = {};
      for (const n of ['grond', 'fleers', 'king', 'eomer', 'riders', 'gate', 'mumak', 'ships', 'foes', 'sortie']) RIG[n] = kit.makeRig();
      const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
      const mk = (name, rig, f, o) => Object.assign({ name, f, rig, seed: 1 + all.length * 1.37, S: null, vis: null, kind: 'foot', key: null }, o || {});
      const horse = (rig, o) => CH.horse.make(kit, RIG[rig], o);
      // grond
      const trolls = MT.grond.trolls.map((p, i) => mk('troll' + i, 'fleers', CH.beast.make(kit, RIG.fleers, { kind: 'troll' }), { kind: 'troll', key: 'troll', home: p }));
      const oxen = [0, 1, 2, 3].map((i) => mk('grondBeast' + i, 'grond', CH.beast.make(kit, RIG.grond, { kind: 'grondBeast' }), { kind: 'quad', key: 'grondBeast' }));
      const capG = mk('captainGrond', 'fleers', CH.orc.make(ctx, B, kit, RIG.fleers, { kind: 'captain', v: 1 }), { kind: 'rider', key: 'orcCaptain', mount: 'captain' });
      const capGH = mk('captainGrondHorse', 'fleers', horse('fleers', { livery: 'orc', coat: 'black' }), { kind: 'horse' });
      // the Witch-king
      const wk = mk('witchKing', 'king', CH.enemy.make(ctx, B, kit, RIG.king, { kind: 'witchKing' }), { kind: 'rider', key: 'witchKing', mount: 'wk' });
      const wkH = mk('wkHorse', 'king', horse('king', { livery: 'witchKing' }), { kind: 'horse', key: 'witchKing' });
      const fell = mk('fellBeast', 'king', CH.beast.make(kit, RIG.king, { kind: 'fellBeast' }), { kind: 'fell', key: 'fellBeast' });
      // the gate
      const gand = mk('gandalf', 'gate', CH.hero.make(ctx, B, kit, RIG.gate, { kind: 'gandalf' }), { kind: 'rider', key: 'gandalf', mount: 'hero' });
      const sfax = mk('shadowfax', 'gate', horse('gate', { livery: 'shadowfax' }), { kind: 'horse', key: 'shadowfax' });
      const pip = mk('pippin', 'grond', CH.gondor.make(ctx, B, kit, RIG.grond, { kind: 'pippin' }), { key: 'pippin' });
      // Pippin's step behind the parapet (a worn block, so a hobbit sees over it)
      const PIP = (ctx.city && ctx.city.pippin && ctx.city.pippin.wall) || MT.wallWalk(12);
      const PIP_STEP = 0.45;
      {
        const n = RIG.grond.node(null, 0, 0, 0), fy = PIP.face;
        RIG.grond.box(n, 0x5a5650, 0.7, PIP_STEP, 0.55, PIP.x + Math.sin(fy) * 0.15, PIP.y + PIP_STEP / 2, PIP.z + Math.cos(fy) * 0.15, [0, fy, 0]);
      }
      // Rohan
      const theo = mk('theoden', 'king', CH.rohan.make(ctx, B, kit, RIG.king, { kind: 'theoden' }), { kind: 'rider', key: 'theoden', mount: 'rohan', rk: 'theoden' });
      const snow = mk('snowmane', 'king', horse('king', { livery: 'snowmane' }), { kind: 'horse', key: 'snowmane' });
      const eom = mk('eomer', 'eomer', CH.rohan.make(ctx, B, kit, RIG.eomer, { kind: 'eomer' }), { kind: 'rider', key: 'eomer', mount: 'rohan', rk: 'eomer' });
      const fire = mk('firefoot', 'eomer', horse('eomer', { livery: 'firefoot' }), { kind: 'horse' });
      const eow = mk('eowyn', 'king', CH.rohan.make(ctx, B, kit, RIG.king, { kind: 'eowyn' }), { kind: 'rider', key: 'eowyn', mount: 'rohan', rk: 'eowyn' });
      const mer = mk('merry', 'king', CH.rohan.make(ctx, B, kit, RIG.king, { kind: 'merry' }), { kind: 'rider', key: 'merry', mount: 'rohan', rk: 'merry' });
      const wind = mk('windfola', 'king', horse('king', { livery: 'rohan', coat: 'grey' }), { kind: 'horse' });
      const riders = [0, 1].map((i) => mk('rider' + i, 'riders', CH.rohan.make(ctx, B, kit, RIG.riders, { kind: 'rider', v: i ? 2 : 0 }), { kind: 'rider', key: 'riders', mount: 'rohan', rk: 'rider' }));
      const rH = [0, 1].map((i) => mk('riderHorse' + i, 'riders', horse('riders', { livery: 'rohan', coat: i ? 'dun' : 'bay' }), { kind: 'horse' }));
      // Harad
      const mum = MT.mumakil.map((p, i) => mk('mumak' + i, 'mumak', CH.beast.make(kit, RIG.mumak, { kind: 'mumak' }), { kind: 'mumak', key: 'mumak', home: p }));
      const chief = mk('chieftain', 'king', CH.enemy.make(ctx, B, kit, RIG.king, { kind: 'chieftain', v: 1 }), { key: 'haradChief' });
      const capS = mk('captainSouth', 'mumak', CH.orc.make(ctx, B, kit, RIG.mumak, { kind: 'captain', v: 3 }), { kind: 'rider', key: 'orcCaptain', mount: 'captain' });
      const capSH = mk('captainSouthHorse', 'mumak', horse('mumak', { livery: 'orc', coat: 'darkBay' }), { kind: 'horse' });
      // the ships
      const ara = mk('aragorn', 'ships', CH.hero.make(ctx, B, kit, RIG.ships, { kind: 'aragorn' }), { key: 'aragorn' });
      const gim = mk('gimli', 'ships', CH.hero.make(ctx, B, kit, RIG.ships, { kind: 'gimli' }), { key: 'gimli' });
      const leg = mk('legolas', 'ships', CH.hero.make(ctx, B, kit, RIG.ships, { kind: 'legolas' }), { key: 'legolas' });
      const ell = mk('elladan', 'ships', CH.hero.make(ctx, B, kit, RIG.ships, { kind: 'elladan' }), { key: 'elladan' });
      const elr = mk('elrohir', 'ships', CH.hero.make(ctx, B, kit, RIG.ships, { kind: 'elrohir' }), { key: 'elrohir' });
      const foes = [mk('uruk', 'foes', CH.orc.make(ctx, B, kit, RIG.foes, { kind: 'uruk', v: 2 }), { key: 'uruk' }),
        mk('orcSoldier', 'foes', CH.orc.make(ctx, B, kit, RIG.foes, { kind: 'soldier', v: 1 }), { key: 'orcSoldier' })];
      // the sortie
      const dw = [0, 4, 2].map((v, i) => mk('dwarf' + i, 'sortie', CH.dwarf.make(ctx, B, kit, RIG.sortie, { v }), { key: 'dwarf' }));
      const imr = mk('imrahil', 'sortie', CH.gondor.make(ctx, B, kit, RIG.sortie, { kind: 'imrahil' }), { kind: 'rider', key: 'imrahil', mount: 'knight' });
      const imrH = mk('imrahilHorse', 'sortie', horse('sortie', { livery: 'dolAmroth' }), { kind: 'horse' });

      for (const n in RIG) B.finish(RIG[n], ctx.root);
      this.RIG = RIG;
      const cast = [].concat(trolls, oxen, [capG, capGH, wk, wkH, fell, gand, sfax, pip, theo, snow, eom, fire, eow, mer, wind], riders, rH, mum,
        [chief, capS, capSH, ara, gim, leg, ell, elr], foes, dw, [imr, imrH]);
      for (const a of cast) { a.f.floor = ground; all.push(a); }
      // riders and their horses
      const pair = (r, h) => { r.horse = h; h.rider = h.rider || r; };
      pair(capG, capGH); pair(wk, wkH); pair(gand, sfax); pair(theo, snow); pair(eom, fire); pair(eow, wind); pair(mer, wind);
      pair(riders[0], rH[0]); pair(riders[1], rH[1]); pair(capS, capSH); pair(imr, imrH);
      // where each rider's root sits on its horse's seat pivot (horse.js: the seat top at 1.35)
      const seatOff = (a) => {
        if (a.mount === 'rohan') return [0, CH.rohan.ride(a.rk).rootY - 1.35, 0];
        if (a.mount === 'hero') return [0, a.f.ride.offset, 0];
        if (a.mount === 'wk') return [0, CH.enemy.ride.horse.rootY - 1.35, 0];
        if (a.mount === 'captain') return [0, a.f.ride.rootY - 1.35, 0];
        if (a.mount === 'knight') return [0, CH.gondor.ride.rootY - 1.35, 0];
        return [0, -0.4, 0];
      };
      for (const a of all) if (a.kind === 'rider') a.seatOff = seatOff(a);
      // Dernhelm sits a little back, Merry before her on the withers (the book: he rode before Dernhelm)
      eow.seatOff[2] -= 0.12; eow.seatOff[1] += 0.01;
      mer.seatOff[2] += 0.34; mer.seatOff[1] -= 0.04;

      // ================= gait sets =================
      const CHARGE = { duty: 0.24, stride: 3.6, speed: 8 };
      function chargeGait(h, ph, amt) {
        const G = HG.gallop, d = G.duty, st = G.stride;
        G.duty = CHARGE.duty; G.stride = CHARGE.stride;
        const p = h.gaits.gallop.gait(ph, amt);
        G.duty = d; G.stride = st;
        return p;
      }
      const horseSets = new Map();
      // a horse at any speed: walk, trot, gallop, blended by speed, easing into its stand when slow
      const gallopSets = new Map();
      function horseSet(h, still, g0) {
        if (g0) { if (!gallopSets.has(h)) { const q = Object.create(horseSet(h, still)); q.g0 = g0; gallopSets.set(h, q); } return gallopSets.get(h); }
        if (!still && horseSets.has(h)) return horseSets.get(h);
        const gs = [{ stride: HG.walk.stride, vmax: HG.walk.speed }, { stride: HG.trot.stride, vmax: HG.trot.speed }, { stride: CHARGE.stride, vmax: CHARGE.speed }];
        const set = {
          gaits: gs,
          pose(v, ph, am, s, I) {
            const w0 = 1 - smooth((v - 1.6) / 0.7), w2 = smooth((v - (this.g0 || 4.2)) / 1.6), w1 = Math.max(0, 1 - w0 - w2);
            let p = null, ws = 0;
            if (w0 > 0.002) { p = h.gaits.walk.gait(ph[0], am[0]); ws = w0; }
            if (w1 > 0.002) { const q = h.gaits.trot.gait(ph[1], am[1]); p = p ? K.mix(p, q, w1 / (ws + w1)) : q; ws += w1; }
            if (w2 > 0.002) { const q = chargeGait(h, ph[2], am[2]); p = p ? K.mix(p, q, w2 / (ws + w2)) : q; ws += w2; }
            const k = smooth(v / 0.3);
            if (k < 1) p = K.mix(still ? still(I) : HA.stand(I.t, h.seed), p, k);
            return p;
          },
        };
        if (!still) horseSets.set(h, set);
        return set;
      }
      // on foot: the figure's own gait (or o.gait) with its stride, easing into standing life
      function footSet(f, base, o) {
        o = o || {};
        const g = o.gait || f.gait, stride = o.stride || f.stride, vmax = o.vmax || 1.2;
        return {
          gaits: [{ stride, vmax, amax: o.amax || 1 }],
          pose(v, ph, am, s, I) {
            const b = typeof base === 'function' ? base(s, I) : base;
            let p = g(ph[0], am[0], b);
            const k = smooth(v / 0.22);
            if (k < 1) p = K.mix(o.still ? o.still(I, s) : K.idle(I.t, f.seed, O(f.base, b || {})), p, k);
            return p;
          },
        };
      }
      // the four-footed beasts: one of their gaits ({ gait, stride, speed }), longer steps when driven faster
      function quadSet(b, G, o) {
        o = o || {};
        return {
          gaits: [{ stride: G.stride, vmax: G.speed, amax: o.amax || 1 }],
          pose(v, ph, am, s, I) {
            let p = G.gait(ph[0], am[0], o.base);
            const k = smooth(v / 0.15);
            if (k < 1) p = K.mix(o.still ? o.still(I) : BA[b.kindName].stand(I.t, b.seed), p, k);
            return p;
          },
        };
      }
      oxen.forEach((a) => { a.f.kindName = 'grondBeast'; });
      mum.forEach((a) => { a.f.kindName = 'mumak'; });
      const trollSet = (a, base, o) => footSet(a.f, base, O({ vmax: 1.1, amax: 1.45, still: (I) => BA.troll.stand(I.t, a.f.seed) }, o || {}));
      const holdMin = (S, t, fn) => { if (t > S.T + 0.01) S.holdTo(t, fn); };
      const horseStand = (a, extra) => (s, I) => { const p = HA.stand(I.t, a.f.seed, extra && extra(s, I)); return { pose: p }; };

      // ================= what onlookers watch: the story's focus by the cycle second =================
      const ATT = [[0, [0, -10]], [120, [0, 40]], [168, [0, 2]], [194, [0, -3]], [228, [14, -10]], [232, [150, 40]], [256, [80, 70]],
        [300, [-36, 100]], [336, [-34, 94]], [376, [-60, 126]], [420, [-160, 104]], [446, [-110, 110]], [462, [-88, 98]], [506, [-64, 86]],
        [526, [40, 150]], [548, [0, -20]], [590, [0, -10]]];
      const attAt = (ct) => { let p = ATT[0][1]; for (const e of ATT) if (ct >= e[0]) p = e[1]; return p; };
      this.attAt = attAt;

      // ================= GROND =================
      const GR = T.grond, GZ0 = MT.grond.path[0][1], GZR = MT.grond.rest, GZB = MT.grond.back;
      const GL = GZ0 - GZR;
      const gEase = easeAB(GL, GR.arrive - GR.leave, 3, 3);
      const myHeadZ = (ct) => {
        if (ct < GR.leave || ct >= T.reset) return GZ0;
        if (ct < GR.arrive) return GZ0 - gEase(ct - GR.leave);
        if (ct < GR.haulBack[0]) return GZR;
        if (ct < GR.haulBack[1]) return GZR + (GZB - GZR) * smooth((ct - GR.haulBack[0]) / (GR.haulBack[1] - GR.haulBack[0]));
        return GZB;
      };
      // siege.js's Grond, if it says where its head is (any of these names), else the same timeline worked out here
      const SG = ctx.grond || null;
      const headZ = (ct) => {
        if (SG) {
          for (const k of ['headZ', 'headAt', 'head', 'at']) if (typeof SG[k] === 'function') { const r = SG[k](ct); if (typeof r === 'number') return r; if (r && r.z !== undefined) return r.z; if (Array.isArray(r)) return r[r.length - 1]; }
        }
        return myHeadZ(ct);
      };
      this.headZ = headZ;
      // the beasts' places beside the head (siege.js's yoke points if it gives them: [[x, z from the head], ...])
      // the four yokes (siege.js's yokeAt(i, ct): beside the frame, two pairs, 6.4 m out, 2 and 8.5 m behind the head),
      // else the same places worked out from the head
      const YK = [[6.4, 2.0], [-6.4, 2.0], [6.4, 8.5], [-6.4, 8.5]], _yk = new THREE.Vector3();
      const yokeAt = (i, ct, out) => {
        if (SG && typeof SG.yokeAt === 'function') { const v = SG.yokeAt(i, ct, _yk); out[0] = v.x; out[1] = v.z; return out; }
        out[0] = YK[i][0]; out[1] = headZ(ct) + YK[i][1]; return out;
      };
      const strokeStart = (b) => b - 0.58 * BD.troll.swing;
      // (integration: they go at 505, not with the host's flight at 526: the trolls and the captain with them are one
      // rig (7k triangles), and gone by 521, while the camera is on the landing and the meeting, the wide view of the
      // host's flight at sunset stays under the Pi's budget)
      const TROLL_GO = 481.4, TROLL_GONE = 495.5;   // the trolls lumber off east as the battle turns, gone by here
      // ---- the trolls ----
      trolls.forEach((a, i) => {
        // his place: 1.6 m behind his crossbar's end (siege.js's handleAt, at rest; his hands reach it at the ready)
        let x = a.home[0], off = a.home[1] - GZR;
        if (SG && typeof SG.handleAt === 'function') { const hb = SG.handleAt(i, 0); x = hb.x; off = hb.z - headZ(0) + 1.6; }
        const f = a.f, sx = Math.sign(x), seed = f.seed;
        const S = a.S = new K.Script(x, GZ0 + off, PI, a.name);
        const yawRam = PI;
        const stand = (extra) => (s, I) => ({ pose: BA.troll.stand(I.t, seed) });
        S.holdTo(GR.leave, stand());
        // beside Grond up the causeway (its head's pace)
        pushMove(S, GR.arrive - GR.leave, (s, out) => { out[0] = x; out[1] = headZ(GR.leave + s) + off; out[2] = PI; }, trollSet(a), {});
        S.yaw = PI;
        // take the chains: turn in a little to the ram, come to the ready
        const ready = BA.troll.swing(0, seed);
        pushTurn(S, yawRam, 1.5, trollSet(a));
        S.holdTo(GR.trollsTake[1], (s, I) => ({ pose: K.mix(BA.troll.stand(I.t, seed), ready, smooth(s / 3)) }));
        // the three strokes: each a 4 s swing, the blow at u 0.58 (MT.times.grond.strokes)
        GR.strokes.forEach((b, k) => {
          const st = strokeStart(b);
          S.holdTo(st, (s, I) => { const p = P(ready); p.lean += 0.01 * Math.sin(I.t * 1.1 + seed); p.hx += 0.02 * Math.sin(I.t * 0.7 + seed); return { pose: p }; });
          S.holdTo(st + BD.troll.swing, (s) => ({ pose: BA.troll.swing(s / BD.troll.swing, seed) }));
        });
        S.holdTo(GR.haulBack[0], (s, I) => ({ pose: K.mix(ready, BA.troll.stand(I.t, seed), smooth(s / 1.2)) }));
        // haul it back: walking backwards with it, hands on the chains
        const HB = { af0: 0.8, af1: 0.8, e0: 0.9, e1: 0.9, at0: 0.18, at1: 0.18, lean: -0.08, hx: 0.04 };
        pushMove(S, GR.haulBack[1] - GR.haulBack[0], (s, out) => { out[0] = x; out[1] = headZ(GR.haulBack[0] + s) + off; out[2] = yawRam; }, trollSet(a, HB, { still: () => P(O(BA.troll.stand(0, seed), HB)) }), { back: true });
        // stand by the ram, watching
        S.holdTo(TROLL_GO + 0.15 * i, (s, I) => ({ pose: BA.troll.stand(I.t, seed), tag: { look: 0.7 } }));
        // walk away east as the battle turns (fading out on the field)
        pushPath(S, [[x * 1.6 + sx * 3, GZB + off + 12], [x * 2 + sx * 4.5, 48 + off]], TROLL_GONE - S.T, trollSet(a), { ra: 2.5, rb: 0.5, round: 6 });
        S.holdTo(T.reset, stand());
        S.x = x; S.z = GZ0 + off; S.yaw = PI;
        S.holdTo(CYCLE, stand());
        a.vis = SEAM(TROLL_GONE - 7, TROLL_GONE);
        a.look = true;
        a.tap = { dur: BD.troll.scratch, fn: (u, p) => BA.troll.scratch(u, seed) };
      });
      // ---- Grond's beasts: four, yoked beside the frame; unhitched as it arrives and led aside to stand ----
      const PARKS = [[15, 12], [-22, 8], [20.5, 18.5], [-26, 15]];
      oxen.forEach((a, j) => {
        const f = a.f, seed = f.seed, park = PARKS[j], sx = Math.sign(YK[j][0]);
        // the yoke pivot's offset from the beast's root at rest (it rides on the head), so the yoke sits on the chain's end
        f.root.updateMatrixWorld(true);
        const yo = f.yoke ? f.yoke.getWorldPosition(new THREE.Vector3()).sub(f.root.getWorldPosition(new THREE.Vector3())) : new THREE.Vector3(0, 0, 2.2);
        const rootAt = (ct, out) => { yokeAt(j, ct, out); out[0] -= Math.sin(PI) * yo.z; out[1] -= Math.cos(PI) * yo.z; out[2] = PI; return out; };
        const r0 = rootAt(0, [0, 0, 0]);
        const S = a.S = new K.Script(r0[0], r0[1], PI, a.name);
        const stand = () => (s, I) => ({ pose: BA.grondBeast.stand(I.t, seed) });
        S.holdTo(GR.leave - 1.5, stand());
        S.holdTo(GR.leave, (s, I) => ({ pose: BA.grondBeast.strain(I.t, seed) }));
        // drawing it up the road: leaning into the yoke, longer strides at Grond's pace
        pushMove(S, GR.arrive - GR.leave, (s, out) => rootAt(GR.leave + s, out), quadSet(f, f.gaits.walk, { amax: 2.4, base: { at0: 0.22, hx: -0.08 } }));
        const un = SG && SG.unhitchAt ? SG.unhitchAt[j] : GR.unhitch[0] + 0.4 + j * 1.27;
        S.holdTo(Math.max(un + 1.0, j < 2 ? GR.unhitch[1] + 2.5 : 0), stand());
        // unhitched and led aside, round outside the frame, to stand by the road
        pushPath(S, [[S.x + sx * (j < 2 ? 6.5 : 4), S.z + (j < 2 ? 1 : 3)], park], 13 + j, quadSet(f, f.gaits.walk), { endYaw: PI + sx * 0.6, round: 2.5 });
        S.holdTo(T.reset, stand());
        S.x = r0[0]; S.z = r0[1]; S.yaw = PI;
        S.holdTo(CYCLE, stand());
        a.vis = SEAM(OUT, OUT1);
        a.look = true;
        a.yokeOff = yo;
        a.tap = { dur: 2.2, fn: (u, p) => { const q = P(p), w = win(u, 0, 1, 0.3); q.at0 -= 0.35 * w; q.hx -= 0.25 * w; q.hy += 0.3 * w * Math.sin(u * TAU * 2); return q; } };
      });
      // ---- the orc captain with Grond ----
      {
        const a = capGH, r = capG, x = -8.3, dz = 30;
        const S = a.S = new K.Script(x, GZ0 + dz, PI, a.name), RS = r.S = new K.Script(x, GZ0 + dz, PI, r.name);
        S.holdTo(GR.leave, horseStand(a));
        pushMove(S, GR.arrive - GR.leave, (s, out) => { out[0] = x; out[1] = headZ(GR.leave + s) + dz; out[2] = PI; }, horseSet(a.f));
        S.holdTo(TROLL_GO + 0.5, horseStand(a));
        // flees east with the host: down the field, out past the camp
        pushPath(S, [[x - 2, GZB + dz + 18], [-6, 92], [2, 120], [6, 140], [8, 168], [20, 190]], 30, horseSet(a.f), { ra: 2.5, rb: 0.5, round: 8 });
        S.holdTo(T.reset, horseStand(a));
        S.x = x; S.z = GZ0 + dz; S.yaw = PI;
        S.holdTo(CYCLE, horseStand(a));
        a.vis = SEAM(TROLL_GONE - 7, TROLL_GONE);
        // the captain: directing (a point now and then), cheering as the gate breaks, a shake at the strokes
        const ride = (s, I) => ({ pose: r.f.anim.ride(I.t), tag: { m: 'ride', look: 0.6 } });
        const points = [30, 75, 105, 140, 160];
        let tt = 0;
        for (const pt of points) { RS.holdTo(pt, ride); RS.holdTo(pt + OD.blade.ridePoint, (s) => ({ pose: r.f.anim.ridePoint(s / OD.blade.ridePoint), tag: { m: 'ride' } })); tt = pt; }
        for (const b of GR.strokes) { RS.holdTo(b - 0.6, ride); RS.holdTo(b - 0.6 + OD.blade.rideShake, (s) => ({ pose: r.f.anim.rideShake(s / OD.blade.rideShake), tag: { m: 'ride' } })); }
        RS.holdTo(260, ride);
        RS.holdTo(T.flee[0], ride);
        RS.holdTo(CYCLE, (s, I) => ({ pose: r.f.anim.ride(I.t), tag: { m: 'ride' } }));
        r.vis = a.vis;
        r.tap = { dur: OD.blade.rideShake, fn: (u) => r.f.anim.rideShake(u) };
        void tt;
      }

      // ================= THE WITCH-KING =================
      const WK = T.witchKing, WKB = MT.witchKing.behind, wkDz = WKB[1] - GZR;
      const FB = MT.fellBeast, KF = MT.theodenFall, EW = MT.eowyn, FS = T.fellBeastSwoop, EO = T.eowyn;
      // the fell beast lands facing north-east, the king and Éowyn on its right side (its neck lies away from them)
      const FBY = 0.54;
      const fbR = [-Math.cos(FBY), Math.sin(FBY)], fbF = fwd(FBY);
      const WSPOT = add2(FB, fbR, 3.6);                         // where he stands before Éowyn, on foot
      const MSPOT = add2(add2(FB, fbR, 2.65), fbF, 0.15);       // Merry, behind him
      {
        const h = wkH, r = wk, S = h.S = new K.Script(WKB[0], GZ0 + wkDz, PI, h.name), RS = r.S = new K.Script(0, 0, 0, r.name);
        S.holdTo(GR.leave, horseStand(h));
        pushMove(S, GR.arrive - GR.leave, (s, out) => { out[0] = WKB[0]; out[1] = headZ(GR.leave + s) + wkDz; out[2] = PI; }, horseSet(h.f));
        S.holdTo(WK.rideIn[0], horseStand(h));
        // slowly into the gateway
        pushPath(S, MT.witchKing.ride.slice(1), WK.rideIn[1] - WK.rideIn[0], horseSet(h.f), { endYaw: PI, ra: 2.5, rb: 3, round: 2.5 });
        S.holdTo(WK.away[0], (s, I) => { const p = HA.stand(I.t * 0.6, h.f.seed); p.hy *= 0.4; return { pose: p }; });
        // at the horns he turns and rides away, out of the gate and east into the dark
        pushTurn(S, 0, 2.4, horseSet(h.f));
        pushPath(S, MT.paths.witchKingAway.slice(1).concat([[78, 82], [98, 118], [106, 150]]), 268 - S.T, horseSet(h.f), { ra: 2.2, rb: 0.6, round: 5 });
        S.holdTo(T.reset, horseStand(h));
        S.x = WKB[0]; S.z = GZ0 + wkDz; S.yaw = PI;
        S.holdTo(CYCLE, horseStand(h));
        h.vis = SEAM(263, 268);
        h.noTap = true;
        // the rider: still, a raised sword at each stroke, the slow flame in the gateway
        const RIDE = EP.witchKing.ride;
        const sit = (s, I) => { const p = P(RIDE); p.lean += 0.006 * Math.sin(I.t * 1.2); p.hy += 0.12 * Math.sin(I.t * 0.17) * Math.sin(I.t * 0.07); return { pose: p, tag: { m: 'ride' } }; };
        const raise = (a, b, flame) => { RS.holdTo(a, sit); RS.holdTo(b, (s) => ({ pose: EA.witchKing.raise(s / (b - a), 0, RIDE), tag: { m: 'ride', flame: flame * win(s, 0, b - a, 0.5) } })); };
        for (const w of WK.raise) raise(w[0], w[1], 0.35);
        raise(214, 217.4, 0.7);
        RS.holdTo(268, sit);
        // the fell beast: he sits it as it circles, dives and lands
        const BEAST = EP.witchKing.beast;
        const onBeast = (s, I) => { const p = P(BEAST); p.lean += 0.01 * Math.sin(I.t * 1.1); return { pose: p, tag: { m: 'beast' } }; };
        RS.holdTo(FS.circle[0], onBeast);
        RS.holdTo(EO.stands, onBeast);
        RS.holdTo(EO.stands + 2.8, (s) => ({ pose: EA.witchKing.raise(s / 2.8, 0, BEAST), tag: { m: 'beast' } }));
        // (integration: he comes down once the beast has sunk low, a short step down to the ground over 1.6 s)
        const DM0 = EO.beastDown + 1.4, DM1 = DM0 + 1.6;
        RS.holdTo(DM0, onBeast);
        // he steps down off the beast as it sinks, to face her (the seat's live place, blended to the ground)
        RS.holdTo(DM1, (s) => ({ pose: K.mix(P(BEAST), P(EP.witchKing.stand), smooth((s - 0.2) / 1.2)), tag: { m: 'fn', fn: 'wkDown', s } }));
        const stYaw = yawTo(WSPOT[0], WSPOT[1], EW[0], EW[1]);
        const wkStand = (s, I) => { const p = P(EP.witchKing.stand); p.lean += 0.006 * Math.sin(I.t * 1.2); return { pose: p, x: WSPOT[0], z: WSPOT[1], yaw: stYaw }; };
        RS.x = WSPOT[0]; RS.z = WSPOT[1]; RS.yaw = stYaw;
        const wkStrike0 = EO.merryStrike - 2.4;
        RS.holdTo(wkStrike0, wkStand);
        RS.holdTo(wkStrike0 + ED.wkStrike, (s) => ({ pose: EA.witchKing.strike(s / ED.wkStrike, 0, EP.witchKing.stand) }));
        // Merry's blade from behind: he stops, the arms fall; Éowyn's last stroke; the mantle and crown sink flat
        RS.holdTo(EO.mantleFalls[0], (s, I) => ({ pose: K.mix(P(EP.witchKing.stand), P(O(EP.witchKing.stand, EP.witchKing.still)), smooth((s - 0.4) / 0.8)) }));
        const CL = EO.mantleFalls[1] - EO.mantleFalls[0];
        RS.holdTo(EO.mantleFalls[1], (s) => { const c = EA.witchKing.collapse(s / CL, 0, EP.witchKing.stand); return { pose: c.pose, tag: { collapse: c.k } }; });
        RS.holdTo(T.reset, () => ({ pose: P(O(EP.witchKing.stand, EP.witchKing.still)), tag: { collapse: 1, sh: 0 } }));
        RS.holdTo(CYCLE, sit);
        r.vis = [[-10, -9, 263, 268], [FS.circle[0], FS.circle[0] + 2.5, OUT, OUT1], [IN0, IN1, 700, 701]];
        r.noTap = true;
      }
      // ---- the fell beast ----
      {
        const a = fell, f = a.f, seed = f.seed, S = a.S = new K.Script(FB[0], FB[1], FBY, a.name);
        const C0 = FS.circle[0], D0 = FS.dive[0], LAND = FS.land, LT = BD.fellBeast.land, L0 = LAND - 0.72 * LT;
        const R0 = 30, W0 = 0.5, H0 = 30, H1 = 22, LFROM = 6;
        const circ = (t, out) => { const an = (t - C0) * W0; out[0] = FB[0] + R0 * Math.cos(an); out[1] = FB[1] + R0 * Math.sin(an); out[2] = Math.atan2(-Math.sin(an), Math.cos(an)); return out; };
        S.holdTo(C0, () => ({ pose: BA.fellBeast.fly(0, seed), hide: true }));
        // circling high over the field (the wings' sound: MT.times.fellBeastSwoop.circle)
        S.holdTo(D0, (s, I) => {
          const o = circ(C0 + s, [0, 0, 0]), p = BA.fellBeast.fly(I.t, seed);
          p.roll += 0.22;
          return { x: o[0], z: o[1], yaw: o[2], pose: p, lift: lerp(H0, H1, smooth(s / (D0 - C0))), y: 0, tag: { fly: 1 } };
        });
        // the dive: a curve from the circle down to the landing line, then the landing (touchdown at FS.land)
        const P0 = circ(D0, [0, 0, 0]), v0 = fwd(P0[2]), Tq = LAND - D0;
        const P3 = FB, P2 = add2(FB, fbF, -7), P1 = add2([P0[0], P0[1]], v0, 15 * Tq / 3);
        const bez = (u, i) => { const w = 1 - u; return w * w * w * P0[i] + 3 * w * w * u * P1[i] + 3 * w * u * u * P2[i] + u * u * u * P3[i]; };
        const bezT = (u) => { const a1 = Math.max(0, Math.min(1, u)), w = 1 - a1, dx = 3 * w * w * (P1[0] - P0[0]) + 6 * w * a1 * (P2[0] - P1[0]) + 3 * a1 * a1 * (P3[0] - P2[0]), dz = 3 * w * w * (P1[1] - P0[1]) + 6 * w * a1 * (P2[1] - P1[1]) + 3 * a1 * a1 * (P3[1] - P2[1]); return Math.atan2(dx, dz); };
        const uOf = (t) => { const k = clamp((t - D0) / Tq, 0, 1); return 1 - (1 - k) * (1 - k) * (1 - 0.4 * k); };
        S.holdTo(LAND + (1 - 0.72) * LT, (s, I) => {
          const t = D0 + s, u = uOf(t), x = bez(u, 0), z = bez(u, 1), y0 = lerpA(bezT(u), FBY, smooth((t - L0 + 0.5) / 2.5));
          let p, lift = 0;
          if (t < L0) { p = BA.fellBeast.glide(I.t, seed); lift = lerp(H1, LFROM, smooth((t - D0) / (L0 - D0))); p.lean += 0.15 * smooth((t - D0) / 1.0); }
          else p = BA.fellBeast.land((t - L0) / LT, seed, LFROM);
          return { x, z, yaw: y0, pose: p, lift, y: undefined, tag: { fly: t < LAND - 0.3 ? 1 : 0 } };
        });
        S.x = FB[0]; S.z = FB[1]; S.yaw = FBY;
        const look = (p, w) => { p.hy += w * K.lookYaw(FB[0], FB[1], FBY, EW[0], EW[1], 1.2) * 0.7; return p; };
        S.holdTo(EO.beastStrike - 1.6, (s, I) => ({ pose: look(BA.fellBeast.stand(I.t, seed), smooth(s / 2)) }));
        // it strikes at Éowyn: a rear back, then the head darts at her shield (MT.times.eowyn.beastStrike)
        S.holdTo(EO.beastStrike + 1.4, (s, I) => {
          const p = look(BA.fellBeast.stand(I.t, seed), 1), back = win(s, 0, 1.6, 0.6), dart = win(s, 1.3, 2.9, 0.3);
          p.lean -= 0.25 * back; p.at0 -= 0.35 * back; p.af0 += 0.6 * back; p.af1 -= 0.4 * back;
          p.at0 += 0.55 * dart; p.lean += 0.12 * dart; p.hx += 0.2 * dart; p.hy += 0.2 * dart;
          return { pose: p };
        });
        S.holdTo(EO.beastDown, (s, I) => ({ pose: look(BA.fellBeast.stand(I.t, seed), 1) }));
        // the gentle fall: it sways, sinks onto its belly, the neck laid down, eyes closed, and lies still
        S.holdTo(EO.beastDown + BD.fellBeast.fall, (s) => ({ pose: BA.fellBeast.fall(s / BD.fellBeast.fall, seed) }));
        S.holdTo(T.reset, () => ({ pose: BA.fellBeast.down(0, seed), tag: { down: 1 } }));
        S.holdTo(CYCLE, () => ({ pose: BA.fellBeast.fly(0, seed), hide: true }));
        a.vis = [[FS.circle[0], FS.circle[0] + 2.5, OUT, OUT1]];
        a.tap = { dur: BD.fellBeast.rear, fn: (u) => BA.fellBeast.rear(u, seed), when: (ct) => ct > FS.land + 2 && ct < EO.beastStrike - 4 };
      }

      // ================= THE GATE: Gandalf on Shadowfax, Pippin on the wall =================
      const GD0 = MT.polar(51.5, -21), GW = MT.gandalfWait, GS = MT.gandalf;
      {
        const h = sfax, r = gand, f = r.f;
        const S = h.S = new K.Script(GD0[0], GD0[1], PI * 0.62, h.name), RS = r.S = new K.Script(0, 0, 0, r.name);
        S.holdTo(T.gandalf.down[0], horseStand(h));
        // down through the first circle's south street to the open space inside the gate, turning to face it
        pushPath(S, [MT.polar(52.5, -12), [-3.2, -9.6], GS], T.gandalf.down[1] - T.gandalf.down[0], horseSet(h.f), { endYaw: 0, ra: 2, rb: 2.5, round: 3 });
        // "Gandalf did not move": Shadowfax steadfast as a graven image
        S.holdTo(T.gandalf.aside[0], (s, I) => { const p = HA.stand(I.t * 0.35, h.f.seed); p.hy *= 0.25; p.at1 *= 0.4; return { pose: p }; });
        pushPath(S, [[-3.4, -7.6], GW], T.gandalf.aside[1] - T.gandalf.aside[0], horseSet(h.f), { endYaw: 0, round: 1.2 });
        S.holdTo(T.gandalfRidesOut[0], horseStand(h));
        // out through the gate and down the South Road toward the river, to the hillock where the heroes meet
        const SR = MT.paths.southRoad;
        // (integration: round the west end of the dwarves' and Gondor's line on the South Road, and to the hillock's
        // north-west flank, clear of armies.js's Rangers on its south side)
        pushPath(S, [[-0.8, -7.2], [0, -3.2], [0, 2.5], SR[1], [-49, 30], [-57, 48], [-64, 62], [-68, 71], [-62, 74.5]], T.gandalfRidesOut[1] - T.gandalfRidesOut[0], horseSet(h.f), { ra: 3, rb: 3, round: 5, endYaw: yawTo(-62, 74.5, MT.meet[0], MT.meet[1]) });
        S.holdTo(T.reset, horseStand(h));
        S.x = GD0[0]; S.z = GD0[1]; S.yaw = PI * 0.62;
        S.holdTo(CYCLE, horseStand(h));
        h.vis = [[T.gandalf.down[0] - 2, T.gandalf.down[0] - 0.5, OUT, OUT1]];
        h.look = true;
        // the rider
        const ride = (s, I) => ({ pose: HEA.ride(f, I.t), tag: { m: 'ride', look: 0.6 } });
        RS.holdTo(T.gandalfStand - 3, ride);
        RS.holdTo(T.gandalf.aside[0], (s, I) => ({ pose: HEA.gate(f, I.t), tag: { m: 'ride', glow: 0.7 * smooth((s - 0.5) / 2.5) } }));
        RS.holdTo(T.victoryHorns[0], ride);
        RS.holdTo(T.victoryHorns[0] + HED.rideRaise, (s) => ({ pose: HEA.rideRaise(f, s / HED.rideRaise), tag: { m: 'ride', glow: 0.6 * win(s, 0, HED.rideRaise, 0.6) } }));
        RS.holdTo(CYCLE, ride);
        r.vis = h.vis;
        r.tap = { dur: HED.rideRaise, fn: (u) => HEA.rideRaise(f, u), glow: true };
        h.tap = { dur: 3, fn: (u, p) => HA.tap(u, h.f.seed, p), when: (ct) => ct < T.gandalf.down[0] || ct > T.gandalf.aside[1] };
      }
      {
        const a = pip, f = a.f, y = PIP.y + PIP_STEP, face = PIP.face;
        const S = a.S = new K.Script(PIP.x, PIP.z, face, a.name);
        const watch = (s, I) => ({ pose: K.idle(I.t, f.seed, f.base), y, tag: { look: 0.8 } });
        const cheer = (s, I) => ({ pose: f.anim.cheer(I.t), y });
        const flinch = (s, I) => { const p = K.idle(I.t, f.seed, f.base), k = win(s, 0, 1.4, 0.25); p.lean -= 0.1 * k; p.hx -= 0.15 * k; p.af0 += 0.4 * k; p.e0 += 0.5 * k; p.af1 += 0.3 * k; return { pose: p, y, tag: { look: 0.8 } }; };
        for (const b of GR.strokes) { S.holdTo(b, watch); S.holdTo(b + 1.6, flinch); }
        S.holdTo(T.horns[1], watch); S.holdTo(T.hornsSpan[1], cheer);
        S.holdTo(T.wallsCheer, watch); S.holdTo(T.wallsCheer + 5, cheer);
        S.holdTo(T.ships.cheers[0] - 1, watch); S.holdTo(T.ships.cheers[0] + 6, cheer);
        S.holdTo(T.mordorBreaks + 1, watch); S.holdTo(T.mordorBreaks + 6, cheer);
        for (const c of T.victoryCheers) { S.holdTo(c - 0.5, watch); S.holdTo(c + 4, cheer); }
        S.holdTo(CYCLE, watch);
        a.look = true;
        // the tap moment: Pippin waves
        a.tap = { dur: 3, fn: (u, p) => { const q = P(p), w = win(u, 0, 1, 0.22); q.af1 = lerp(q.af1, 2.75, w); q.e1 = lerp(q.e1, 0.35, w); q.ao1 = lerp(q.ao1, 0.35 + 0.25 * Math.sin(u * TAU * 3.5), w); q.hx -= 0.12 * w; q.hz += 0.08 * w; return q; } };
      }

      // ---- the ships' and the meeting's places (used by Rohan's scripts too) ----
      const SH = T.ships, BERTH = MT.ships.berths[0], SPATH = new Path(MT.paths.ships);
      const SHP = ctx.ships && typeof ctx.ships.toWorld === 'function' ? ctx.ships : null;
      const DECK = SHP && typeof SHP.deckY === 'number' ? SHP.deckY : 1.05;
      // a place on the lead ship's deck (lx to its left, lz toward the bow) in the world, as it comes up the river
      // (siege.js's ship; else MT.paths.ships eased over ships.up to the first berth)
      const _sw = new THREE.Vector3(), _so = { x: 0, z: 0, yaw: 0 };
      const shipWorld = (ct, lx, lz, out) => {
        out = out || [0, 0, 0, 0];
        if (SHP) { SHP.toWorld(0, lx, DECK, lz, ct, _sw); const st = SHP.at(0, ct, _so); out[0] = _sw.x; out[1] = _sw.y; out[2] = _sw.z; out[3] = st.yaw; return out; }
        const k = easeIO((ct - SH.up[0]) / (SH.landing - SH.up[0])), d = SPATH.L * (ct >= T.reset ? 0 : k), q = SPATH.xz(d, [0, 0]);
        const y = lerpA(SPATH.yaw(d), BERTH[2], smooth(1 - (SPATH.L - d) / 14)), l = left(y), fw = fwd(y);
        out[0] = q[0] + l[0] * lx + fw[0] * lz; out[2] = q[1] + l[1] * lx + fw[1] * lz; out[1] = ctx.WATER.level + DECK; out[3] = y;
        return out;
      };
      this.shipWorld = shipWorld;
      const BY = BERTH[2], BL = left(BY), BF = fwd(BY);
      // the gangplank's foot on the quay (siege.js), else 3.4 m out from the rail amidships; the leaps land either side of it
      const PLANK = (() => { if (SHP && typeof SHP.plankAt === 'function') { const pk = SHP.plankAt(0, SH.landing + 5); if (pk && pk.bottom) return [pk.bottom.x, pk.bottom.z, -0.5]; } const w = shipWorld(SH.landing + 5, 5.3, -0.5); return [w[0], w[2], -0.5]; })();
      const quayAt = (lz) => [PLANK[0] + BF[0] * (lz - PLANK[2]) + BL[0] * 0.7, PLANK[1] + BF[1] * (lz - PLANK[2]) + BL[1] * 0.7];
      const LP = MT.paths.landing, lPath = new Path(LP);
      // the company on the deck: [lx (left), lz (toward the bow), yaw in the ship's frame]; where each leaps from the rail
      // (rail lz), when, and its place in the advance [lateral, back]
      const COMP = [
        { a: ara, deck: [0, 4.4, 0], rail: 2.7, leap: SH.landing + 1.0, form: [0, 0] },
        // (integration: the company keeps to the landing way and its left, clear of armies.js's Rangers on its right)
        { a: gim, deck: [0.7, 3.0, 0.4], rail: 1.5, leap: SH.landing + 2.0, form: [1.6, 1.4] },
        { a: leg, deck: [-0.7, 2.3, 0], rail: 0.6, leap: SH.landing + 2.8, form: [3.0, 1.7] },
        { a: ell, deck: [0.8, -0.8, 0.3], rail: -1.7, leap: SH.landing + 3.6, form: [4.5, 1.3] },
        { a: elr, deck: [-0.8, -1.8, -0.2], rail: -2.7, leap: SH.landing + 4.4, form: [6.0, 0.6] },
      ];
      // the advance up from the river: bursts of movement and stands of fighting (Aragorn's distance along MT.paths.landing)
      const ADV = [[SH.toField[0] + 1.5, SH.toField[0] + 6, 8], [470, 474.5, 16], [481, 486, 25], [493, 498, 33.5], [500, 505.5, lPath.L - 2.4]];
      const advD = (ct) => { let d = 0; for (const [a, b, dd] of ADV) { if (ct >= b) d = dd; else if (ct > a) { d = lerp(d, dd, smooth((ct - a) / (b - a))); break; } else break; } return d; };
      const formAt = (ct, form, out) => {
        const d = Math.max(0, advD(ct) - form[1]); lPath.xz(d, out); const y = lPath.yaw(d), l = left(y);
        out[0] += l[0] * form[0]; out[1] += l[1] * form[0]; out[2] = y; return out;
      };
      const MEET_A = formAt(600, [0, 0], [0, 0, 0]);
      const MEET_E = (() => { const e = MT.paths.eomer, n = e.length, y = yawTo(e[n - 2][0], e[n - 2][1], e[n - 1][0], e[n - 1][1]), l = left(y); return [e[n - 1][0] + l[0] * 0.95, e[n - 1][1] + l[1] * 0.95, yawTo(e[n - 1][0] + l[0], e[n - 1][1] + l[1], MEET_A[0], MEET_A[1])]; })();
      MEET_A[2] = yawTo(MEET_A[0], MEET_A[1], MEET_E[0], MEET_E[1]);
      // the clasp of hands: the right arm forward and up, the head lifted, a small shake
      function clasp(f, s, I) {
        const p = K.idle(I.t, f.seed, f.base), w = win(s, 0, 3.4, 0.6);
        p.af1 = lerp(p.af1, 1.25, w); p.e1 = lerp(p.e1, 0.35, w); p.ao1 = lerp(p.ao1, 0.05, w); p.at1 = lerp(p.at1, 0.3, w);
        p.af1 += 0.06 * w * Math.sin(s * 9); p.hx -= 0.1 * w; p.lean += 0.04 * w;
        return p;
      }
      // ================= ROHAN =================
      const CHG = T.charge, CM = MT.paths.chargeMain;
      // (integration: rounded and paced as armies.js rides its main body behind the king, MT.chargeK, so they keep formation)
      const cmPath = new Path(roundPts(CM, 8));
      const thePos = (ct, back, lat, out) => {
        const d = cmPath.L * MT.chargeK(ct, CHG.main) - back;
        if (d >= 0) { cmPath.xz(d, out); const y = cmPath.yaw(d), l = left(y); out[0] += l[0] * lat; out[1] += l[1] * lat; out[2] = y; }
        else { const y = cmPath.yaw(0), fw = fwd(y), l = left(y); out[0] = CM[0][0] + fw[0] * d + l[0] * lat; out[1] = CM[0][1] + fw[1] * d + l[1] * lat; out[2] = y; }
        return out;
      };
      this.thePos = thePos;
      // the king's places (DESIGN §9 310-382; MT.serpent, theodenFall, snowmane, eowyn)
      const SERP = MT.serpent, TEND = CM[CM.length - 1];
      const T1 = add2(SERP, [(TEND[0] - SERP[0]) / hyp(TEND[0] - SERP[0], TEND[1] - SERP[1]), (TEND[1] - SERP[1]) / hyp(TEND[0] - SERP[0], TEND[1] - SERP[1])], 2.9);
      const yawH = yawTo(KF[0], KF[1], FB[0], FB[1]);
      const H0 = add2(KF, left(yawH), -0.78);                        // Snowmane, so the king lands at MT.theodenFall
      const WF0 = add2(add2(H0, fwd(yawH), -5.5), left(yawH), -2.5);   // Windfola, behind the king's right
      const SNOW = MT.snowmane;
      // the charge: [back, lateral] behind Théoden at the head of the main body
      const FORM = { theo: [0, 0], eom: [4.5, 3.2], wind: [7.5, -2.6], r0: [3.2, -3.0], r1: [9.5, 1.6] };
      const charge = (h, key) => {
        const [bk, lat] = FORM[key], S = h.S;
        const P0 = thePos(CHG.main[0] - 12, bk, lat, [0, 0, 0]);
        S.x = P0[0]; S.z = P0[1]; S.yaw = P0[2];
        S.holdTo(CHG.main[0] - 12, horseStand(h));
        pushMove(S, CHG.main[1] - CHG.main[0] + 12, (s, out) => thePos(CHG.main[0] - 12 + s, bk, lat, out), horseSet(h.f, null, 1.9));
      };
      // a horse's and rider's script start: at the gather, out of sight beyond the Rammas
      [snow, fire, wind, rH[0], rH[1]].forEach((h) => { h.S = new K.Script(0, 0, 0, h.name); });
      [theo, eom, eow, mer, riders[0], riders[1]].forEach((r) => { r.S = new K.Script(0, 0, 0, r.name); });
      charge(snow, 'theo'); charge(fire, 'eom'); charge(wind, 'wind'); charge(rH[0], 'r0'); charge(rH[1], 'r1');
      const ROH_VIS = [[CHG.main[0] - 14, CHG.main[0] - 11, OUT, OUT1]];
      // mounted rider poses (the seat's follow-through is added from the horse's own stride in update)
      const rideP = (r, extra) => (s, I) => ({ pose: P(O(RP.ride, extra || {})), tag: { m: 'ride', look: 0.4 } });
      const singP = (r) => (s, I) => ({ pose: RA.cheer(I.t + r.seed, RP.ride), tag: { m: 'ride' } });
      const rStrike = (r, t0) => { r.S.holdTo(t0, rideP(r)); r.S.holdTo(t0 + RD.strike, (s) => ({ pose: RA.strike(s / RD.strike, RP.ride), tag: { m: 'ride', sword: 'hand' } })); };
      // ---- Snowmane and Théoden ----
      {
        const h = snow, S = h.S, r = theo, RS = r.S;
        S.holdTo(CHG.main[1], horseStand(h));
        // to the chieftain under the black serpent; the strokes; the standard cast down
        pushPath(S, [T1], T.theoden.meetsChief[0] + 2 - S.T, horseSet(h.f), { endYaw: yawTo(T1[0], T1[1], SERP[0], SERP[1]) });
        S.holdTo(T.serpentDown + 5, horseStand(h));
        // to the place by the field where the beast comes down; turning to face it
        pushPath(S, [H0], 8, horseSet(h.f), { endYaw: yawH, round: 2 });
        pushTurn(S, yawH, 1.5, horseSet(h.f));
        S.holdTo(T.snowmaneRears, horseStand(h));
        // Snowmane rears (gently, briefly), and comes down while the king slides off
        const RT = 1.7;
        S.holdTo(T.snowmaneRears + RT, (s) => ({ pose: h.f.rear(s / RT, null, 0.42) }));
        S.holdTo(T.theodenFalls + 1.2, (s, I) => ({ pose: HA.toss(clamp(s / 1.6, 0, 1), h.f.seed), tag: { reins: smooth((s - 0.5) / 1) } }));
        // round the fallen king's feet to stand by him (MT.snowmane), head low
        const SY = yawTo(SNOW[0], SNOW[1], KF[0] - 0.8, KF[1]);
        pushPath(S, [[KF[0] + 0.6, KF[1] + 3.4], SNOW], T.snowmaneStands + 2.0 - S.T, horseSet(h.f, (I) => HA.stand(I.t, h.f.seed)), { endYaw: SY, round: 1.5, tag: { reins: 1 } });
        S.holdTo(T.reset, (s, I) => { const p = HA.stand(I.t, h.f.seed, { at0: 0.55, hx: 0.25 }); return { pose: p, tag: { reins: 1 } }; });
        S.holdTo(CYCLE, (s, I) => ({ pose: HA.stand(I.t, h.f.seed), tag: { reins: 0 } }));
        h.vis = ROH_VIS;
        h.tap = { dur: 3, fn: (u, p) => HA.tap(u, h.f.seed, p), when: (ct) => ct < T.snowmaneRears - 2 || ct > T.snowmaneStands + 4 };
        // Théoden: singing in the charge, the strokes at the serpent, the cheer, then thrown gently
        RS.holdTo(CHG.song[0], rideP(r));
        RS.holdTo(CHG.song[1], singP(r));
        RS.holdTo(T.theoden.meetsChief[0] + 1.6, rideP(r, { af1: 0.75, e1: 1.1 }));
        const blows = [T.theoden.meetsChief[0] + 2.6, T.theoden.meetsChief[0] + 5.6, T.theoden.meetsChief[0] + 8.0, T.serpentDown];
        for (const b of blows) rStrike(r, b - 0.6 * RD.strike);
        RS.holdTo(T.serpentDown + 1, (s) => ({ pose: P(O(RP.ride, { af1: 0.75, e1: 1.1 })), tag: { m: 'ride', sword: 'hand' } }));
        RS.holdTo(T.serpentDown + 5, (s, I) => ({ pose: RA.cheer(I.t, RP.ride), tag: { m: 'ride', sword: 'hand' } }));
        RS.holdTo(T.snowmaneRears, (s, I) => { const p = P(O(RP.ride, { af1: 0.75, e1: 1.1 })); p.hx -= 0.25 * smooth((I.ct - FS.circle[0]) / 3); return { pose: p, tag: { m: 'ride', sword: 'hand' } }; });
        RS.holdTo(T.theodenFalls, (s) => ({ pose: P(O(RP.ride, { lean: -0.12, af0: 0.9, e0: 0.6, af1: 0.9, e1: 0.6, hx: -0.2 })), tag: { m: 'ride', sword: 'hand' } }));
        const SF = RD.saddleFall;
        RS.holdTo(T.reset, (s) => ({ pose: RA.saddleFall(Math.min(s, SF + 2)).pose, tag: { m: 'fn', fn: 'saddleFall', s, frame: [H0[0], H0[1], yawH], sword: 'hand', down: s > 3 ? 1 : 0 } }));
        RS.holdTo(CYCLE, rideP(r));
        r.vis = ROH_VIS;
        r.tap = { dur: RD.tap, fn: (u) => RA.tap(u, RP.ride), when: (ct) => ct < T.snowmaneRears - 3 };
        r.look = true;
      }
      // ---- Windfola, Éowyn (Dernhelm) and Merry ----
      const DIS = T.theodenFalls - 0.4;                  // they get down as the king falls
      const EOW_D = add2(WF0, left(yawH), 0.9), MER_D = add2(add2(WF0, left(yawH), 1.0), fwd(yawH), 0.9);
      // round the fallen king's head (south of him) to her place between him and the beast
      const EOW_WAY = [[KF[0] - 4.6, KF[1] + 1.0], [KF[0] - 2.0, KF[1] - 3.2], [KF[0] + 1.4, KF[1] - 3.0], EW];
      const MCROUCH = [KF[0] - 0.6, KF[1] - 2.4];
      {
        const h = wind, S = h.S, ty = yawTo(T1[0], T1[1], SERP[0], SERP[1]);
        S.holdTo(CHG.main[1], horseStand(h));
        // (integration: a little south of where it was first put, clear of the Rider who waits behind the king)
        pushPath(S, [[-31.5, 94.6], [-35.3, 96.2]], T.theoden.meetsChief[0] + 3 - S.T, horseSet(h.f), { endYaw: ty });
        S.holdTo(T.serpentDown + 6, horseStand(h));
        pushPath(S, [[-37, 94], [-44.5, 96.5], WF0], 9, horseSet(h.f), { endYaw: yawH, round: 2 });
        pushTurn(S, yawH, 1.5, horseSet(h.f));
        S.holdTo(FS.land + 0.3, horseStand(h));
        S.holdTo(DIS + 1.5, (s) => ({ pose: HA.toss(clamp(s / 1.6, 0, 1), h.f.seed) }));
        // riderless, it shies off to the right and back, and grazes, unhurt
        S.holdTo(DIS + 2.6, (s, I) => ({ pose: HA.stand(I.t, h.f.seed), tag: { reins: smooth(s) } }));
        const away = [add2(add2(WF0, left(yawH), -3), fwd(yawH), -2), [-52, 104], [-56, 90]];
        pushPath(S, away, 13, horseSet(h.f), { endYaw: -2.6, round: 3, tag: { reins: 1 } });
        S.holdTo(T.reset, (s, I) => ({ pose: HA.graze(I.t, h.f.seed), tag: { reins: 1 } }));
        S.holdTo(CYCLE, (s, I) => ({ pose: HA.stand(I.t, h.f.seed), tag: { reins: 0 } }));
        h.vis = ROH_VIS;
        h.tap = { dur: 3, fn: (u, p) => HA.tap(u, h.f.seed, p) };
      }
      {
        const r = eow, RS = r.S, f = r.f;
        RS.holdTo(CHG.song[0], rideP(r)); RS.holdTo(CHG.song[1], singP(r));
        RS.holdTo(DIS, rideP(r));
        RS.holdTo(DIS + 1.3, (s) => ({ pose: K.mix(P(RP.ride), P(RP.stand), smooth((s - 0.4) / 0.8)), tag: { m: 'fn', fn: 'dismount', s, dur: 1.3, to: [EOW_D[0], EOW_D[1], yawH + 0.3] } }));
        RS.x = EOW_D[0]; RS.z = EOW_D[1]; RS.yaw = yawH + 0.3;
        const EY = yawTo(EW[0], EW[1], FB[0], FB[1]);
        // she runs round the king's head and stands between him and the beast, sword drawn
        pushPath(RS, EOW_WAY, EO.stands - 0.2 - RS.T, footSet(f, (s) => ({ run: 1 }), { vmax: 1.6, amax: 1.2 }), { endYaw: EY, round: 1.4, tag: { sword: 'hand' } });
        const guard = (s, I) => ({ pose: RA.guard(I.t), tag: { sword: 'hand' } });
        RS.holdTo(EO.helmOff, guard);
        RS.holdTo(EO.helmOff + RD.helmOff, (s) => ({ pose: RA.helmOff(s / RD.helmOff), tag: { sword: 'hand', helm: RA.helmAt(s / RD.helmOff) } }));
        const G2 = (s, I) => ({ pose: RA.guard(I.t), tag: { sword: 'hand', helm: 1 } });
        // the beast's strike lands on her shield; her stroke; the Witch-king's on her shield; her last stroke
        const jolt = (s, I, k) => { const p = RA.guard(I.t), j = win(s, 0.4, 1.3, 0.2); p.af0 += 0.25 * k * j; p.lean -= 0.08 * k * j; p.hx += 0.1 * k * j; p.lf1 -= 0.05 * k * j; return { pose: p, tag: { sword: 'hand', helm: 1 } }; };
        RS.holdTo(EO.beastStrike - 0.5, G2);
        RS.holdTo(EO.beastStrike + 0.9, (s, I) => jolt(s, I, 1));
        const strikeAt = (b) => { RS.holdTo(b - 0.6 * RD.strike, G2); RS.holdTo(b - 0.6 * RD.strike + RD.strike, (s) => ({ pose: RA.strike(s / RD.strike, RP.guard || RP.stand), tag: { sword: 'hand', helm: 1 } })); };
        // (integration: as the book has it, she steps in to the beast after its lunge and strikes, and it sinks; then she
        // gives ground to her place as the Witch-king comes down off it)
        const EIN = add2(EW, fwd(EY), 1.6), ETAG = { sword: 'hand', helm: 1 };
        pushPath(RS, [EIN], EO.beastDown - 0.1 - 0.6 * RD.strike - RS.T, footSet(f, (s) => ({ run: 1 }), { vmax: 2.6, amax: 1.2 }), { faceYaw: EY, ra: 0.25, rb: 0.3, round: 0, tag: ETAG });
        strikeAt(EO.beastDown - 0.1);
        RS.holdTo(EO.beastDown + 0.7, G2);
        pushPath(RS, [EW], 1.2, footSet(f, null, { vmax: 1.6 }), { faceYaw: EY, back: true, ra: 0.35, rb: 0.45, round: 0, tag: ETAG });
        const wkHit = EO.merryStrike - 2.4 + 0.55 * ED.wkStrike;
        RS.holdTo(wkHit - 0.5, G2);
        RS.holdTo(wkHit + 0.9, (s, I) => jolt(s, I, 1.2));
        strikeAt(EO.lastStroke);
        RS.holdTo(EO.mantleFalls[1] + 2, G2);
        // then the sword lowered, and she kneels where she stands, facing the empty mantle (her helm beside her)
        const KNEEL = { lf0: 1.5, k0: 1.5, lf1: -0.15, k1: 2.3, y: -0.38, lean: 0.25, hx: 0.35, af0: 0.4, e0: 0.4, af1: 0.3, e1: 0.4 };
        RS.holdTo(EO.ridersGather[1] - 4, (s, I) => ({ pose: K.mix(RA.guard(I.t), K.idle(I.t, f.seed, O(f.base, { hx: 0.25 })), smooth(s / 2)), tag: { sword: 'hand', helm: 1 } }));
        RS.holdTo(T.reset, (s, I) => ({ pose: K.mix(K.idle(I.t, f.seed, O(f.base, { hx: 0.25 })), K.idle(I.t, f.seed, O(f.base, KNEEL)), smooth(s / 2)), tag: { sword: 'hand', helm: 1 } }));
        RS.holdTo(CYCLE, (s, I) => ({ pose: P(RP.ride), tag: { m: 'ride', helm: 0, sword: 'hip' } }));
        r.vis = ROH_VIS;
        r.tap = { dur: RD.tap, fn: (u) => RA.tap(u, RP.ride), when: (ct) => ct < DIS - 3 };
      }
      {
        const r = mer, RS = r.S, f = r.f, MR = RP.merryRide || RP.ride;
        RS.holdTo(DIS + 0.2, (s, I) => ({ pose: P(MR), tag: { m: 'ride', look: 0.5 } }));
        RS.holdTo(DIS + 1.5, (s) => ({ pose: K.mix(P(MR), P(RP.merryStand || f.base), smooth((s - 0.4) / 0.8)), tag: { m: 'fn', fn: 'dismount', s, dur: 1.3, to: [MER_D[0], MER_D[1], yawH] } }));
        RS.x = MER_D[0]; RS.z = MER_D[1]; RS.yaw = yawH;
        const MB = RP.merryStand || f.base, CROUCH = { lf0: 0.5, k0: 0.9, lf1: 0.1, k1: 0.8, y: -0.1, lean: 0.25, hx: -0.15 };
        RS.holdTo(EO.stands, (s, I) => ({ pose: K.idle(I.t, f.seed, MB), tag: { look: 0.8 } }));
        // after her, round the king's head, to crouch by him
        pushPath(RS, [EOW_WAY[0], EOW_WAY[1], MCROUCH], 5, footSet(f, MB, { vmax: 1.0 }), { endYaw: yawTo(MCROUCH[0], MCROUCH[1], FB[0], FB[1]), round: 1.2 });
        RS.holdTo(EO.beastDown + 0.6, (s, I) => ({ pose: K.mix(K.idle(I.t, f.seed, MB), P(O(MB, CROUCH)), smooth(s / 1.2)), tag: { look: 0.7 } }));
        // creeping round behind the Witch-king, the Barrow-blade drawn
        const MY = yawTo(MSPOT[0], MSPOT[1], WSPOT[0], WSPOT[1]);
        const creep = [add2(add2(FB, fbR, 4.6), fbF, -2.6), add2(add2(FB, fbR, 3.4), fbF, -1.1), MSPOT];
        pushPath(RS, creep, EO.merryStrike - 0.5 * RD.stab - 0.3 - RS.T, footSet(f, O(MB, { lean: 0.22, k0: 0.35, k1: 0.35, hx: -0.1 }), { vmax: 1.0, amax: 1.3 }), { endYaw: MY, round: 1.2, tag: { sword: 'hand' } });
        RS.holdTo(EO.merryStrike - 0.5 * RD.stab, (s, I) => ({ pose: K.idle(I.t, f.seed, O(MB, { lean: 0.2, k0: 0.4, k1: 0.4 })), tag: { sword: 'hand' } }));
        RS.holdTo(EO.merryStrike - 0.5 * RD.stab + RD.stab, (s) => ({ pose: RA.stab(s / RD.stab, MB), tag: { sword: 'hand' } }));
        RS.holdTo(EO.ridersGather[0] + 3, (s, I) => ({ pose: K.idle(I.t, f.seed, MB), tag: { sword: 'hand', look: 0.6 } }));
        // to Éowyn's side (round the empty mantle), and stays by her
        const MN = add2(add2(EW, fwd(yawTo(EW[0], EW[1], FB[0], FB[1])), -0.4), left(yawTo(EW[0], EW[1], FB[0], FB[1])), -1.1);
        pushPath(RS, [add2(MSPOT, fbF, -1.6), add2(add2(FB, fbR, 4.6), fbF, -2.0), MN], 6, footSet(f, MB, { vmax: 1.0 }), { endYaw: yawTo(MN[0], MN[1], EW[0], EW[1]), round: 1.2, tag: { sword: 'hip' } });
        RS.holdTo(T.reset, (s, I) => ({ pose: K.idle(I.t, f.seed, O(MB, { hx: 0.25, lean: 0.06 })), tag: { sword: 'hip' } }));
        RS.holdTo(CYCLE, (s, I) => ({ pose: P(MR), tag: { m: 'ride' } }));
        r.vis = ROH_VIS;
        r.noTap = true;
      }
      // ---- Éomer and the two Riders ----
      const GATH = { eom: [KF[0] - 4.6, KF[1] - 2.6], r0: [KF[0] - 5.5, KF[1] + 4.6], r1: [KF[0] - 2.0, KF[1] - 6.0] };
      // their ways in to the king, round the north of the fallen chieftain and the beast
      const GWAY = { eom: [[-36, 109], [-44.5, 106], [-47, 99]], r0: [[-28, 104.5], [-36, 106.5], [-42, 108.5]], r1: [[-36, 114.5], [-46.5, 109], [-49.5, 98], [-46.5, 90.5]] };
      // round the mûmakil: a loop about the two eastern beasts (the river is too close to go round the third)
      const LC = [-52.5, 134], LRX = 21, LRZ = 19.5;
      const loopAt = (th, o) => [LC[0] + (LRX + o) * Math.cos(th), LC[1] + (LRZ + o) * Math.sin(th)];
      const RR = T.mumakil.ridersRound;
      const fightSpots = { eom: [-31.5, 112], r0: [-22, 106], r1: [-27.5, 108.5] };
      // (integration: round the herd on arcs outside armies.js's six (27-40.5 m from the herd's middle, the same pace),
      // so the nine ride round in one broad sweep; the old loop crossed theirs and a fallen Southron)
      const HCm = [(MT.mumakil[0][0] + MT.mumakil[1][0] + MT.mumakil[2][0]) / 3, (MT.mumakil[0][1] + MT.mumakil[1][1] + MT.mumakil[2][1]) / 3];
      const arcP = (r, a) => [HCm[0] + Math.sin(a * PI / 180) * r, HCm[1] + Math.cos(a * PI / 180) * r];
      const arcPts = (r, a0, a1) => { const o = []; for (let a = a0; a > a1 - 0.01; a -= 4) o.push(arcP(r, a)); return o; };
      const EOMER0 = MT.paths.eomer[0];
      const lateSpots = { eom: EOMER0, r0: [-30.5, 104.5], r1: [-37, 107.5] };
      [['eom', fire, eom], ['r0', rH[0], riders[0]], ['r1', rH[1], riders[1]]].forEach(([key, h, r], idx) => {
        const S = h.S, RS = r.S, FSP = fightSpots[key];
        // (integration: they wait until armies.js's main body has ridden past them into the Southrons, 317)
        S.holdTo(318 + [0, 2.2, 0.4][idx], horseStand(h));
        pushPath(S, [FSP], 8, horseSet(h.f), { endYaw: 2.3 });
        // (integration: a slow wheel and back while they hold the field by the king, not standing frozen 330-368)
        {
          const W2P = { eom: [-33.5, 114.6], r0: [-19.4, 108.2], r1: [-25.2, 110.8] }[key];
          S.holdTo(343 + idx * 1.5, horseStand(h));
          pushPath(S, [W2P], 5, horseSet(h.f), { endYaw: 2.3 + 0.4 * (idx - 1), round: 1 });
          S.holdTo(354 + idx * 1.2, horseStand(h));
          pushPath(S, [FSP], 5, horseSet(h.f), { endYaw: 2.3, round: 1 });
        }
        S.holdTo(EO.ridersGather[0] + idx * 1.2, horseStand(h));
        const gp = GATH[key];
        pushPath(S, GWAY[key].concat([gp]), 7.5 - idx * 0.4, horseSet(h.f), { endYaw: yawTo(gp[0], gp[1], KF[0] - 0.8, KF[1]), round: 3 });
        S.holdTo(T.eomerLeads + idx * 1.5, horseStand(h, () => ({ at0: 0.35, hx: 0.15 })));
        // round the mûmakil
        const AR = [42.6, 43.9, 45.2][idx], a0 = 120 - idx * 2;
        // (r1, by the king's south side, goes round the west of the gathering, clear of the fallen beast)
        const into = idx === 2 ? [[-51, 97], [-51.5, 109], [-32, 114.5]] : [];
        pushPath(S, into.concat([arcP(AR + 3, a0 + 8), arcP(AR, a0)]), RR[0] + 2 + idx * 2.0 - S.T, horseSet(h.f), { round: 4, rb: 0 });
        pushPath(S, arcPts(AR, a0, 58), RR[1] - S.T, horseSet(h.f), { round: 2, ra: 0, rb: 3.5 });
        // Éomer back to the field, fighting until he rides to the hillock; the two Riders on into the battle beyond the
        // mûmakil, out of sight (the massed Riders are armies.js's)
        const LS = lateSpots[key];
        if (key === 'eom') pushPath(S, [[-17, 136], [-19, 114], LS], 14, horseSet(h.f), { endYaw: -1.8, round: 5 });
        else pushPath(S, [[-4 + idx * 5, 170], [6 + idx * 5, 198]], 14, horseSet(h.f), { round: 8, rb: 0.3 });
        if (key === 'eom') {
          S.holdTo(T.eomerToHill[0], horseStand(h));
          pushPath(S, MT.paths.eomer.slice(1), T.eomerToHill[1] - T.eomerToHill[0], horseSet(h.f), { round: 3, rb: 2 });
          S.holdTo(T.reset, horseStand(h));
        } else S.holdTo(T.reset, horseStand(h));
        const P0 = thePos(CHG.main[0] - 12, FORM[key][0], FORM[key][1], [0, 0, 0]);
        S.x = P0[0]; S.z = P0[1]; S.yaw = P0[2];
        S.holdTo(CYCLE, horseStand(h));
        h.vis = key === 'eom' ? ROH_VIS : [[CHG.main[0] - 14, CHG.main[0] - 11, RR[1] + 11, RR[1] + 15]];
        h.tap = { dur: 3, fn: (u, p) => HA.tap(u, h.f.seed, p) };
        // the rider
        RS.holdTo(CHG.song[0], rideP(r)); RS.holdTo(CHG.song[1], singP(r));
        for (let tt = CHG.main[1] + 9 + idx * 1.3; tt < EO.ridersGather[0] - 3; tt += 4.2 + idx * 0.7) rStrike(r, tt);
        RS.holdTo(EO.ridersGather[0] + 8, rideP(r));
        RS.holdTo(T.eomerLeads, (s) => ({ pose: P(O(RP.ride, { hx: 0.35, lean: 0.05 })), tag: { m: 'ride' } }));
        if (key !== 'eom') { RS.holdTo(CYCLE, rideP(r)); r.vis = h.vis; r.tap = { dur: RD.tap, fn: (u) => RA.tap(u, RP.ride) }; r.look = true; return; }
        for (let tt = RR[1] + 12 + idx * 1.1; tt < T.ships.ridersFalter[0]; tt += 4.6) rStrike(r, tt);
        RS.holdTo(T.ships.ridersFalter[1], (s, I) => ({ pose: P(O(RP.ride, { hx: -0.05 })), tag: { m: 'ride', look: 1 } }));
        RS.holdTo(T.ships.cheers[0], rideP(r));
        RS.holdTo(T.ships.cheers[1] + 4, (s, I) => ({ pose: RA.cheer(I.t + r.seed, RP.ride), tag: { m: 'ride' } }));
        if (key === 'eom') {
          for (let tt = T.ships.cheers[1] + 9; tt < T.eomerToHill[0] - 2; tt += 5.1) rStrike(r, tt);
          RS.holdTo(T.eomerToHill[1] + 0.4, rideP(r));
          RS.holdTo(T.eomerToHill[1] + 1.8, (s) => ({ pose: K.mix(P(RP.ride), P(RP.stand), smooth((s - 0.4) / 0.9)), tag: { m: 'fn', fn: 'dismount', s, dur: 1.4, to: MEET_E } }));
          RS.x = MEET_E[0]; RS.z = MEET_E[1]; RS.yaw = MEET_E[2];
          RS.holdTo(T.aragornEomerMeet, (s, I) => ({ pose: K.idle(I.t, r.f.seed, r.f.base) }));
          RS.holdTo(T.aragornEomerMeet + 3.4, (s, I) => ({ pose: clasp(r.f, s, I) }));
          for (const c of T.victoryCheers) { RS.holdTo(c, (s, I) => ({ pose: K.idle(I.t, r.f.seed, r.f.base), tag: { look: 0.5 } })); RS.holdTo(c + 4, (s, I) => ({ pose: RA.cheer(I.t, r.f.base) })); }
          RS.holdTo(T.reset, (s, I) => ({ pose: K.idle(I.t, r.f.seed, r.f.base), tag: { look: 0.5 } }));
        }
        RS.holdTo(CYCLE, rideP(r));
        r.vis = ROH_VIS;
        r.tap = { dur: RD.tap, fn: (u, p, a) => RA.tap(u, a.mode === 'ride' ? RP.ride : r.f.base) };
        r.look = true;
      });

      // ================= HARAD: the mûmakil, the chieftain, a captain =================
      const MA = T.mumakil;
      mum.forEach((a, i) => {
        const f = a.f, seed = f.seed, home = a.home, face = ctx.spots.MUMAKIL[i].face;
        const back = add2(home, fwd(face), -(i === 1 ? 9 : 14));
        const S = a.S = new K.Script(back[0], back[1], face, a.name);
        const sway = (s, I) => ({ pose: BA.mumak.sway(I.t, seed) });
        const trumpet = (t0) => { S.holdTo(t0 - 1.6, sway); S.holdTo(t0 - 1.6 + BD.mumak.trunk, (s) => ({ pose: BA.mumak.trunk(s / BD.mumak.trunk, seed) })); };
        S.holdTo(MA.advance[0] + i * 1.5, sway);
        pushPath(S, [home], MA.advance[1] - MA.advance[0] - 3, quadSet(f, f.gaits.walk), { endYaw: face, ra: 2.5, rb: 3 });
        MA.trumpets.forEach((t0, k) => { if (k % 3 === i && t0 - 1.6 > S.T + 0.5 && t0 < MA.lumberAway[0]) trumpet(t0); });
        S.holdTo(MA.lumberAway[0] + i * 2.5, sway);
        // lumbering away east on a wide curve (never turning on the spot), into the smoke
        const FH = MT.paths.fleeHarad, dx = home[0] - FH[0][0], dz = home[1] - FH[0][1];
        const away = [add2(home, fwd(face), 7), [home[0] + 16, home[1] + 2], [FH[1][0] + dx * 1.4, FH[1][1] + dz * 1.4], [FH[2][0] + dx * 1.4, FH[2][1] + dz * 1.4]];
        pushPath(S, away, OUT1 - S.T, quadSet(f, f.gaits.walk, { amax: 1.35 }), { round: 9, ra: 4, rb: 0.5 });
        S.x = back[0]; S.z = back[1]; S.yaw = face;
        S.holdTo(CYCLE, sway);
        a.vis = SEAM(OUT, OUT1);
        a.tap = { dur: BD.mumak.trunk, fn: (u) => BA.mumak.trunk(u, seed), sound: 'mumak' };
      });
      {
        const a = chief, f = a.f, S = a.S = new K.Script(SERP[0], SERP[1], 1.0, a.name), RAL = EA.haradrim.rally;
        const CY = yawTo(SERP[0], SERP[1], T1[0], T1[1]);
        S.holdTo(CHG.main[1] - 8, (s, I) => ({ pose: RAL(I.t, f.seed, f.base), tag: { look: 0.4 } }));
        pushTurn(S, CY, 2.5, footSet(f, f.base));
        S.holdTo(T.serpentDown, (s, I) => { const p = RAL(I.t, f.seed, f.base); const j = Math.max(win(s, 3.0, 3.8, 0.2), win(s, 6.0, 6.8, 0.2), win(s, 8.4, 9.2, 0.2)); p.lean -= 0.12 * j; p.hx += 0.1 * j; return { pose: p, tag: { std: 0 } }; });
        const FD = 1.4;
        S.holdTo(T.reset, (s) => { const k = clamp((s - 0.1) / FD, 0, 1), q = CH.enemy.fall(k); return { pose: K.mix(P(f.base), P(O(f.base, EP.haradrim.lie)), smooth(k * 1.3)), pitch: q.pitch, lift: q.lift, tag: { std: 0, down: k >= 1 ? 1 : 0 } }; });
        S.x = SERP[0]; S.z = SERP[1]; S.yaw = 1.0;
        S.holdTo(CYCLE, (s, I) => ({ pose: RAL(I.t, f.seed, f.base), tag: { std: 0 } }));
        a.vis = SEAM(OUT, OUT1);
        a.look = true;
        a.tap = { dur: 2.6, fn: (u, p) => K.mix(p, EA.haradrim.cheer(u * 2.6, f.seed, f.base), win(u, 0, 1, 0.25)), when: (ct) => ct < T.serpentDown };
      }
      {
        const h = capSH, r = capS, home = [-62, 52], y0 = 0.6;
        const S = h.S = new K.Script(home[0], home[1], y0, h.name), RS = r.S = new K.Script(0, 0, 0, r.name);
        S.holdTo(T.flee[0] + 3, horseStand(h));
        // (integration: between the engines and north of the king's place, then out by the camp's west lane)
        pushPath(S, [[-40, 63], [-16, 72], [-7.5, 96], [-7.5, 130], [-8, 168]], 30, horseSet(h.f), { ra: 2.5, rb: 0.5, round: 8 });
        S.holdTo(T.reset, horseStand(h));
        S.x = home[0]; S.z = home[1]; S.yaw = y0;
        S.holdTo(CYCLE, horseStand(h));
        h.vis = SEAM(T.flee[0] + 27, T.flee[0] + 31);
        const ride = (s, I) => ({ pose: r.f.anim.ride(I.t), tag: { m: 'ride', look: 0.6 } });
        for (const pt of [22, 64, 101, 152, 205, 290, 333, 392, 428, 470, 505]) { RS.holdTo(pt, ride); RS.holdTo(pt + OD.blade.ridePoint, (s) => ({ pose: r.f.anim.ridePoint(s / OD.blade.ridePoint), tag: { m: 'ride' } })); }
        RS.holdTo(CYCLE, ride);
        r.vis = h.vis;
        r.tap = { dur: OD.blade.rideShake, fn: (u) => r.f.anim.rideShake(u) };
        r.look = true;
      }

      // ================= THE SHIPS: the King and his company =================
      COMP.forEach((c, ci) => {
        const a = c.a, f = a.f, S = a.S = new K.Script(0, 0, 0, a.name), kind = f.kind;
        const stand = (s, I) => ({ pose: HEA.stand(f, I.t), tag: { ship: c.deck, look: 0.6 } });
        S.holdTo(SH.up[0], stand);
        // (integration: one King's banner at a time. It breaks on the ship's mast (siege.js, 446); as Aragorn goes to the
        // rail the mast's banner comes down and he takes its staff, leaps ashore with it and unfurls it on the quay, and
        // carries it aloft up to the hillock and the meeting (this.araCarry, laid over his timeline in update))
        {
          S.holdTo(SH.cheers[0], stand);
          S.holdTo(SH.cheers[1] + 1, (s, I) => ({ pose: HEA.cheer(f, I.t), tag: { ship: c.deck } }));
          S.holdTo(c.leap - 1.3, (s, I) => ({ pose: HEA.ready(f, I.t), tag: { ship: c.deck, look: 0.4 } }));
        }
        // to the rail (on the deck), then the leap ashore over the gap onto the quay
        const RAIL = [1.45, c.rail], dd = hyp(RAIL[0] - c.deck[0], RAIL[1] - c.deck[1]), RT = 1.3, LT = 1.25, ly = PI / 2;
        S.holdTo(c.leap, (s, I) => {
          const k = smooth(s / RT), ph = k * dd / f.stride * TAU, amt = Math.sin(PI * k) * 0.8;
          const yl = lerpA(c.deck[2], Math.atan2(RAIL[0] - c.deck[0], RAIL[1] - c.deck[1]), smooth(s / 0.4));
          return { pose: f.gait(ph, amt), tag: { ship: [lerp(c.deck[0], RAIL[0], k), lerp(c.deck[1], RAIL[1], k), lerpA(yl, ly, smooth((s - RT + 0.4) / 0.4))], sword: 'hand', banner: a === ara ? 0 : undefined } };
        });
        const from = shipWorld(c.leap, RAIL[0], RAIL[1]), to = add2(quayAt(c.rail * 1.25 + 0.4 * (ci - 2)), BL, ci % 2 ? 1.1 : 0), LY = yawTo(from[0], from[2], to[0], to[1]);
        S.holdTo(c.leap + LT, (s, I) => ({ pose: leapPose(f, s / LT, I), tag: { m: 'fn', fn: 'leap', s, dur: LT, from, to, yaw: LY, sword: 'hand', banner: a === ara ? (s < 0.5 ? 0.02 : 0) : undefined } }));
        S.x = to[0]; S.z = to[1]; S.yaw = LY;
        // to the head of the quay, then the advance and the fight (their weapons onto the foes' shields)
        const f0 = formAt(SH.toField[0], c.form, [0, 0, 0]);
        // (integration: a step in from the quay's edge, clear of where the next lands; the first burst of the advance
        // then carries each from there into the formation, so nobody walks across another's landing)
        pushPath(S, [add2(to, BL, 1.6)], SH.toField[0] - S.T, footSet(f, null, { vmax: 1.6 }), { endYaw: f0[2], tag: { sword: 'hand' } });
        const runBase = { run: 1 };
        let tPrev = SH.toField[0];
        ADV.forEach(([a0, b0], k) => {
          // stand and fight until this burst
          const fightUntil = a0;
          if (fightUntil > S.T + 0.2) fightHold(S, a, c, fightUntil, k);
          const pE = formAt(b0, c.form, [0, 0, 0]);
          const t0 = S.T, sx0 = S.x, sz0 = S.z;
          pushMove(S, b0 - t0, (s, out) => { formAt(t0 + s, c.form, out); if (k === 0) { const w = 1 - smooth(s / (b0 - t0)); out[0] = lerp(out[0], sx0, w); out[1] = lerp(out[1], sz0, w); } return out; }, footSet(f, kind === 'legolas' ? null : runBase, { vmax: 1.3, amax: 1.2 }), { tag: { sword: 'hand' } });
          tPrev = b0; void pE;
        });
        void tPrev;
        if (a === ara) {
          S.x = MEET_A[0]; S.z = MEET_A[1];
          pushTurn(S, MEET_A[2], 1.2, footSet(f, null));
          S.holdTo(T.aragornEomerMeet, (s, I) => ({ pose: HEA.stand(f, I.t), tag: { sword: 'hip' } }));
          S.holdTo(T.aragornEomerMeet + 3.4, (s, I) => ({ pose: clasp(f, s, I), tag: { sword: 'hip' } }));
        }
        S.holdTo(T.mordorBreaks + 1, (s, I) => ({ pose: HEA.ready(f, I.t), tag: { look: 0.7, sword: 'hand' } }));
        S.holdTo(T.mordorBreaks + 6, (s, I) => ({ pose: HEA.cheer(f, I.t), tag: { sword: 'hand' } }));
        for (const ch of T.victoryCheers) { S.holdTo(ch + ci * 0.3, (s, I) => ({ pose: HEA.stand(f, I.t), tag: { look: 0.6, sword: 'hand' } })); S.holdTo(ch + 4 + ci * 0.3, (s, I) => ({ pose: HEA.cheer(f, I.t), tag: { sword: 'hand' } })); }
        S.holdTo(T.reset, (s, I) => ({ pose: HEA.stand(f, I.t), tag: { look: 0.6, sword: 'hand' } }));
        S.holdTo(CYCLE, (s, I) => ({ pose: HEA.stand(f, I.t), tag: { ship: c.deck, banner: 0, sword: 'hip' } }));
        if (a === ara) {
          const take = c.leap - 1.3, land = c.leap + LT;
          self.araCarry = (ct) => {
            if (ct < take || ct >= T.reset) return null;
            return { w: smooth((ct - take) / 0.5) * (1 - smooth((ct - (T.reset - 4)) / 2)), b: ct < land + 0.2 ? 0.02 : 0.02 + 0.98 * smooth((ct - land - 0.2) / 2) };
          };
          self.araCarry.pose = (t) => HEA.banner(f, t);
        }
        a.vis = [[SH.up[0], SH.up[0] + 2.5, OUT, OUT1]];
        a.look = true;
        a.tap = { dur: HED.tap, fn: (u) => HEA.tap(f, u), when: (ct) => ct > SH.up[0] + 3 };
        c.S = S;
      });
      // Script.T at the start of the next step (pushMove's pos callbacks run while building, so keep the start time)
      function fightHold(S, a, c, until, k) {
        const f = a.f, kind = f.kind, D = HED.fight[kind] || 1.2;
        const t0 = S.T;
        if (kind === 'legolas') {
          // shooting toward the host, arrows loosed far off (never at anyone close)
          S.holdTo(until, (s, I) => { const u = ((s + 0.4) % (D + 0.9)) / D; return { pose: u <= 1 ? HEA.fight(f, u) : HEA.ready(f, I.t), tag: { sword: 'hand' } }; });
        } else if ((kind === 'aragorn' || kind === 'gimli') && k > 0) {
          // strokes onto the foe's shield in front, every 2.2 s
          S.holdTo(until, (s, I) => { const ph = (s + 0.3 + k * 0.5) % 2.2, u = ph / D; return { pose: u <= 1 ? HEA.fight(f, u) : HEA.ready(f, I.t), tag: { sword: 'hand', fight: 1 } }; });
        } else S.holdTo(until, (s, I) => ({ pose: HEA.ready(f, I.t), tag: { sword: 'hand', look: 0.5 } }));
        void t0; void c;
      }
      // the leap's pose: a crouch, the spring, legs tucked in the air, the landing's give
      function leapPose(f, u, I) {
        const p = P(f.base), crouch = win(u, 0, 0.3, 0.1), air = win(u, 0.22, 0.78, 0.12), land = win(u, 0.72, 1.0, 0.1);
        p.k0 += 0.9 * crouch + 0.6 * air + 0.8 * land; p.k1 += 0.9 * crouch + 0.9 * air + 0.8 * land;
        p.lf0 += 0.5 * crouch + 0.55 * air + 0.4 * land; p.lf1 += 0.4 * crouch + 0.1 * air + 0.4 * land;
        p.y -= 0.12 * crouch + 0.12 * land; p.lean += 0.25 * crouch + 0.1 * air + 0.2 * land;
        p.af0 += 0.6 * air; p.af1 += 0.5 * air; p.ao0 += 0.3 * air; p.ao1 += 0.3 * air;
        return p;
      }
      // the two orcs who face the landing: they wait up the path, take the first strokes on their shields, give ground
      // with each burst of the advance (walking backwards, shields up), and break and run south at the end
      foes.forEach((a, i) => {
        const f = a.f, S = a.S = new K.Script(0, 0, 0, a.name), frm = COMP[i === 0 ? 0 : 1].form, gap = i === 0 ? 2.2 : 1.9;   // (integration: a little further off, clear of the banner)
        const front = (ct, out) => { const d = Math.max(advD(ct), ADV[0][2]) - frm[1] + gap; lPath.xz(d, out); const y = lPath.yaw(d), l = left(y); out[0] += l[0] * frm[0]; out[1] += l[1] * frm[0]; out[2] = y + PI; return out; };
        const p0 = front(0, [0, 0, 0]);
        S.x = p0[0]; S.z = p0[1]; S.yaw = p0[2];
        S.holdTo(ADV[0][1], (s, I) => ({ pose: f.anim.ready(I.t), tag: { look: 0.7 } }));
        ADV.forEach(([a0, b0], k) => {
          if (k === 0) return;
          if (a0 > S.T + 0.2) {
            const D = OD.shield.block, ADur = HED.fight[i === 0 ? 'aragorn' : 'gimli'];
            S.holdTo(a0, (s, I) => { const ph = (s + 0.3 + k * 0.5) % 2.2, hitAt = 0.5 * ADur, u = (ph - hitAt + 0.46) / D; return { pose: u >= 0 && u <= 1 ? f.anim.block(u) : f.anim.ready(I.t) }; });
          }
          if (k === ADV.length - 1) return;
          const t0 = S.T;
          pushMove(S, b0 - t0, (s, out) => front(t0 + s, out), footSet(f, OP.shield && OP.shield.ready ? OP.shield.ready : null, { vmax: 1.0 }), { back: true });
        });
        // they break and run south, toward the host's south companies, out of sight
        const run = [[S.x + 3, S.z - 6], [-71 + i * 3, 66], [-69 + i * 3, 48]];
        pushPath(S, run, 18, footSet(f, { flee: 1 }, { vmax: 2.4 }), { ra: 1, rb: 0.3, round: 3 });
        S.holdTo(CYCLE, (s, I) => ({ pose: f.anim.ready(I.t) }));
        a.vis = [[SH.landing - 8, SH.landing - 6, 513, 517]];
        a.tap = { dur: OD.shield.shake, fn: (u) => f.anim.shake(u) };
      });

      // ================= THE SORTIE: dwarves out of the broken gate, Imrahil and a knight =================
      const DWP = new Path(MT.paths.dwarves), DO = T.dwarvesOut, D_START = 18, D_GATE = 29.7;
      const dwForm = [[-0.95, 0], [0.95, 0.2], [0, 1.7]];
      const dwAt = (d, form, out) => { DWP.xz(Math.max(0, d - form[1]), out); const y = DWP.yaw(Math.max(0, d - form[1])), l = left(y); out[0] += l[0] * form[0]; out[1] += l[1] * form[0]; out[2] = y; return out; };
      const dwEase = easeAB(DWP.L - D_START, DO[1] - DO[0] + 3, 1.5, 2);
      const dwEnd = [-29.5, 71.5];
      dw.forEach((a, i) => {
        const f = a.f, S = a.S = new K.Script(0, 0, 0, a.name), fm = dwForm[i];
        const p0 = dwAt(D_START, fm, [0, 0, 0]);
        S.x = p0[0]; S.z = p0[1]; S.yaw = p0[2];
        S.holdTo(DO[0] - 3, (s, I) => ({ pose: DA.ready(I.t, f.seed, f.base) }));
        pushMove(S, DO[1] - DO[0] + 3, (s, out) => dwAt(D_START + dwEase(s), fm, out), footSet(f, { run: 1 }, { vmax: 1.1, amax: 1.5 }), {});
        S.holdTo(SH.cheers[0] - 0.5, (s, I) => { const u = ((s + i * 0.7) % 2.6) / DD.strike; return { pose: u <= 1 ? f.anim.strike(u) : f.anim.ready(I.t) }; });
        S.holdTo(SH.cheers[1] + 3, (s, I) => ({ pose: f.anim.cheer(I.t) }));
        S.holdTo(T.mordorBreaks + 1, (s, I) => { const u = ((s + i * 0.7) % 3.0) / DD.strike; return { pose: u <= 1 ? f.anim.strike(u) : f.anim.ready(I.t) }; });
        S.holdTo(T.mordorBreaks + 4 + DD.thump, (s, I) => { const u = (s - 1) / DD.thump; return { pose: u >= 0 && u <= 1 ? f.anim.thump(u) : f.anim.ready(I.t) }; });
        for (const ch of T.victoryCheers) { S.holdTo(ch, (s, I) => ({ pose: f.anim.ready(I.t), tag: { look: 0.6 } })); S.holdTo(ch + 4, (s, I) => ({ pose: f.anim.cheer(I.t) })); }
        S.holdTo(T.reset, (s, I) => ({ pose: K.idle(I.t, f.seed, O(f.base, DP.march || {})), tag: { look: 0.6 } }));
        S.x = p0[0]; S.z = p0[1]; S.yaw = p0[2];
        S.holdTo(CYCLE, (s, I) => ({ pose: DA.ready(I.t, f.seed, f.base) }));
        a.vis = [[DO[0] - 4.5, DO[0] - 3.5, OUT, OUT1]];
        a.look = true;
        a.tap = { dur: DD.thump, fn: (u) => f.anim.thump(u), sound: 'shieldThud' };
      });
      void dwEnd;
      // Imrahil and his knight: out of the gate behind the dwarves, then past them on their right
      const IO = T.imrahilOut;
      [[imrH, imr, 0]].forEach(([h, r, i]) => {
        const lat = (d) => (i ? 6.5 : 4.0) * smooth((d - 40) / 18), bk = i ? 4.5 : 0;
        const at = (d, out) => { DWP.xz(d, out); const y = DWP.yaw(d), l = left(y), o = -lat(d); out[0] += l[0] * o; out[1] += l[1] * o; out[2] = y; return out; };
        const d0 = 8 - bk, d1 = 31.8 - bk, d2 = 95.3 - bk;
        const p0 = at(d0, [0, 0, 0]), S = h.S = new K.Script(p0[0], p0[1], p0[2], h.name), RS = r.S = new K.Script(0, 0, 0, r.name);
        S.holdTo(IO[0] - 6, horseStand(h));
        const e1 = easeAB(d1 - d0, 6, 1.5, 0), e2 = easeAB(d2 - d1, IO[1] - IO[0], 0, 3);
        pushMove(S, 6, (s, out) => at(d0 + e1(s), out), horseSet(h.f));
        pushMove(S, IO[1] - IO[0], (s, out) => at(d1 + e2(s), out), horseSet(h.f));
        S.holdTo(T.reset, horseStand(h));
        S.x = p0[0]; S.z = p0[1]; S.yaw = p0[2];
        S.holdTo(CYCLE, horseStand(h));
        h.vis = [[IO[0] - 8.5, IO[0] - 7, OUT, OUT1]];
        h.tap = { dur: 3, fn: (u, p) => HA.tap(u, h.f.seed, p) };
        const RIDEK = GP.knight.ride;
        const ride = (s, I) => { const p = P(O(r.f.base, RIDEK)); p.hy += 0.25 * Math.sin(I.t * 0.2 + r.seed) * Math.sin(I.t * 0.09); return { pose: p, tag: { m: 'ride', look: 0.4 } }; };
        RS.holdTo(IO[1] + 2, ride);
        for (let tt = IO[1] + 6 + i * 1.4; tt < SH.cheers[0] - 2; tt += 5.2) { RS.holdTo(tt, ride); RS.holdTo(tt + GD.knight.strike, (s) => ({ pose: GA.knight.strike(s / GD.knight.strike, r.f.seed, O(r.f.base, RIDEK), r.f), tag: { m: 'ride' } })); }
        RS.holdTo(SH.cheers[0], ride);
        RS.holdTo(SH.cheers[1] + 3, (s, I) => ({ pose: GA.knight.cheer(I.t, r.f.seed, O(r.f.base, RIDEK), r.f), tag: { m: 'ride' } }));
        for (const ch of T.victoryCheers) { RS.holdTo(ch, ride); RS.holdTo(ch + 4, (s, I) => ({ pose: GA.knight.cheer(I.t, r.f.seed, O(r.f.base, RIDEK), r.f), tag: { m: 'ride' } })); }
        RS.holdTo(CYCLE, ride);
        r.vis = h.vis;
        r.tap = { dur: 3, fn: (u, p) => K.mix(p, GA.knight.cheer(u * 3, r.f.seed, O(r.f.base, RIDEK), r.f), win(u, 0, 1, 0.25)) };
        r.look = true;
      });

      // ================= register =================
      for (const a of all) {
        if (!a.S) { console.warn('people: no script for ' + a.name); a.S = new K.Script(0, 0, 0, a.name); a.S.holdTo(CYCLE, () => ({ hide: true })); }
        if (Math.abs(a.S.T - CYCLE) > 0.01) console.warn('people: ' + a.name + ' fills ' + a.S.T.toFixed(2) + ' s, not ' + CYCLE);
        for (const st of a.S.steps) if (st.dur < -0.001) console.warn('people: ' + a.name + ' has a step of ' + st.dur.toFixed(2) + ' s at ' + st.t0.toFixed(1));
        if (a.kind === 'rider' && !a.vis) a.vis = a.horse.vis;
        a.tapAt = -1e9;
        a.shadow = a.kind === 'rider' ? null : ctx.blob(a.kind === 'mumak' ? 3.4 : a.kind === 'fell' ? 3.0 : a.kind === 'quad' ? 2.0 : a.kind === 'troll' ? 1.3 : a.kind === 'horse' ? 0.62 : Math.max(0.3, a.f.shadowR || 0.3));
        a.head = new THREE.Vector3();
        a.I = { t: 0, ct: 0, n: 0 };
        a.scale = 1;
        a.homeRoot = a.f.root.parent;
      }
      this.rigList = Object.keys(RIG).map((n) => ({ n, rig: RIG[n], members: all.filter((a) => a.rig === n), on: true }));
      // horses (and beasts) before riders, so the seats are posed first
      this.order = all.filter((a) => a.kind !== 'rider').concat(all.filter((a) => a.kind === 'rider'));

      // ---------- labels and taps ----------
      const headOf = (a) => () => {
        if (a.scale < 0.3 || !RIG[a.rig].mesh.visible || a.hidden) return null;
        if (a === wk && a.collapse > 0.5) { a.f.crown.getWorldPosition(a.head); return a.head; }
        (a.f.head || a.f.root).getWorldPosition(a.head);
        a.head.y += a.kind === 'horse' ? 0.2 : a.kind === 'mumak' ? 1.2 : a.kind === 'troll' ? 0.5 : 0.18;
        return a.head;
      };
      const SCALE = { troll: 2.4, mumak: 4.5, fell: 2.8, quad: 1.8, horse: 1.2 };
      for (const a of all) {
        if (!a.key || !(window.LABELS && window.LABELS[a.key])) continue;
        ctx.tag(a.key, headOf(a), { scale: SCALE[a.kind] || (a.f.H ? Math.max(0.65, a.f.H / 1.8) : 1), onTap: (now) => {
          if (!a.tap || a.noTap) return;
          const ct = ctx.cycle.t;
          if (a.down || (a.tap.when && !a.tap.when(ct))) return;
          a.tapAt = now;
          if (a.tap.sound) { const p = a.f.root.position; ctx.sound.play(a.tap.sound, p.x, p.y + 2, p.z); }
        } });
      }
      // the standards: the King's banner while Aragorn holds it, the black serpent while the chieftain bears it (and where it lies)
      const bv = new THREE.Vector3();
      if (window.LABELS && window.LABELS.serpentStandard) ctx.tag('serpentStandard', () => { if (!RIG.king.mesh.visible || chief.scale < 0.3) return null; if (chief.st && (chief.st.pitch || 0) < -0.8) { chief.f.root.getWorldPosition(bv); bv.y += 0.4; bv.x += 1.2; return bv; } chief.f.hands[1].getWorldPosition(bv); bv.y += 1.9; return bv; }, { r: 1.5 });

      this.oxen = oxen;
      if (ctx.grond) { this.yokeLive = [0, 1, 2, 3].map(() => new THREE.Vector3()); ctx.grond.yokeLive = this.yokeLive; }
      this.tmpV = new THREE.Vector3(); this.tmpV2 = new THREE.Vector3(); this.tmpQ = new THREE.Quaternion(); this.tmpM = new THREE.Matrix4();
      this.wk = wk; this.fell = fell; this.theo = theo; this.snow = snow; this.ara = ara; this.chief = chief;
      this.ready = true;

      // what other plug-ins may want: where the heroes are (for keeping clear of them), and who lies still where
      const sampleXZ = (a, t) => { const st = a.S.sample(t, { t, ct: t, n: 0 }); return { x: st.x, z: st.z, yaw: st.yaw, on: visAt(a.vis, t) > 0.01 && !st.hide }; };
      ctx.people = Object.assign(ctx.people || {}, {
        names: all.map((a) => a.name),
        at(name, t) { const a = all.find((q) => q.name === name); if (!a) return null; if (a.kind === 'rider' && a.horse) return sampleXZ(a.horse, t); return sampleXZ(a, t); },
        // places someone lies still (from when, x, z, radius): keep the massed ranks off them
        fallen: [{ who: 'theoden', from: T.theodenFalls, x: KF[0] - 0.8, z: KF[1], r: 2.4 }, { who: 'chieftain', from: T.serpentDown, x: SERP[0] - 0.7, z: SERP[1] + 0.5, r: 2.2 },
          { who: 'fellBeast', from: EO.beastDown, x: FB[0] + fbF[0] * 2, z: FB[1] + fbF[1] * 2, r: 7 }, { who: 'mantle', from: EO.mantleFalls[0], x: WSPOT[0], z: WSPOT[1], r: 1.5 }],
        // the stage the near figures use at each beat (armies.js: keep tokens out of these circles)
        stages: [{ from: 300, to: 600, x: -38, z: 98, r: 11 }, { from: 455, to: 600, x: -82, z: 96, r: 22 }, { from: 168, to: 600, x: 0, z: 18, r: 16 }],
      });

      // ================= checks (window.__people) =================
      window.__people = {
        self, all, visAt: (a, t) => visAt(a.vis, t),
        state(name, t) { const a = all.find((q) => q.name === name); return a && a.S.sample(t, { t, ct: t, n: 0 }); },
        tris() { return self.rigList.filter((r) => r.rig.mesh.visible).reduce((n, r) => n + r.rig.tris, 0); },
        rigs() { return self.rigList.map((r) => [r.n, Math.round(r.rig.tris), r.rig.mesh.visible, r.rig.mesh.frustumCulled]); },
        drawn() {
          const cam = ctx.camera, fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
          const on = self.rigList.filter((r) => r.rig.mesh.visible && (!r.rig.mesh.frustumCulled || fr.intersectsSphere(r.rig.mesh.geometry.boundingSphere)));
          return { tris: on.reduce((n, r) => n + Math.round(r.rig.tris), 0), rigs: on.map((r) => r.n).join(' ') };
        },
        trisAt(t) { let n = 0; for (const r of self.rigList) if (r.members.some((a) => visAt(a.vis, t) > 0.001)) n += r.rig.tris; return n; },
        check(step, from, to) {
          step = step || 0.2; from = from || 0; to = to || CYCLE;
          const worst = {}, R = { horse: 0.62, troll: 1.0, quad: 1.5, mumak: 3.6, fell: 2.2 };
          for (let t = from; t < to; t += step) {
            const pts = [];
            for (const a of all) {
              if (a.kind === 'rider' || visAt(a.vis, t) < 0.3) continue;
              const st = a.S.sample(t, { t, ct: t, n: 0 }), tg = st.tag || {};
              if (st.hide || tg.ship || tg.fly || tg.m === 'fn' || (st.lift || 0) > 1) continue;
              const r = R[a.kind] || 0.3;
              if (a.kind === 'horse' || a.kind === 'quad' || a.kind === 'mumak' || a.kind === 'fell') {
                const L = a.kind === 'mumak' ? 3.2 : a.kind === 'quad' ? 1.4 : a.kind === 'fell' ? 1.6 : 0.55;
                pts.push({ a, x: st.x + Math.sin(st.yaw) * L, z: st.z + Math.cos(st.yaw) * L, r }, { a, x: st.x - Math.sin(st.yaw) * L, z: st.z - Math.cos(st.yaw) * L, r });
              } else if ((st.pitch || 0) < -0.8) pts.push({ a, x: st.x - Math.sin(st.yaw) * 0.85, z: st.z - Math.cos(st.yaw) * 0.85, r: 0.7 });
              else pts.push({ a, x: st.x, z: st.z, r });
            }
            for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
              const p = pts[i], q = pts[j];
              if (p.a === q.a) continue;
              const d = hyp(p.x - q.x, p.z - q.z), lim = p.r + q.r;
              if (d < lim) {
                const key = p.a.name + ' / ' + q.a.name, w = worst[key];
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
      const v = this.tmpV, v2 = this.tmpV2;
      // which rigs show at all now (a rig with nobody showing costs nothing)
      for (const r of this.rigList) {
        let on = false;
        for (const a of r.members) { a.scale = visAt(a.vis, ct); if (a.scale > 0.001) on = true; }
        r.on = on;
        r.rig.mesh.visible = on;
        if (!on) for (const a of r.members) if (a.shadow) a.shadow.hide();
      }
      for (const a of this.order) {
        if (!this.RIG[a.rig].mesh.visible) continue;
        const f = a.f, I = a.I; I.t = t; I.ct = ct; I.n = n;
        if (a.scale <= 0.001) { if (f.root.parent !== a.homeRoot) a.homeRoot.add(f.root); f.root.scale.setScalar(1e-4); a.hidden = true; if (a.shadow) a.shadow.hide(); continue; }
        const st = a.S.sample(ct, I), tg = st.tag || {};
        a.st = st; a.hidden = !!st.hide;
        a.mode = tg.m || 'world';
        a.down = !!tg.down;
        if (st.hide) { f.root.scale.setScalar(1e-4); if (a.shadow) a.shadow.hide(); continue; }
        let pose = st.pose;
        // a tap moment, blended over the timeline's pose
        const ts = t - a.tapAt;
        if (a.tap && ts >= 0 && ts < a.tap.dur) {
          const u = ts / a.tap.dur, q = a.tap.fn(u, pose, a), w = win(u, 0, 1, Math.min(0.25, 0.8 / a.tap.dur));
          pose = K.mix(pose, q, w);
          if (a.tap.glow) a.tapGlow = 0.7 * w; else a.tapGlow = 0;
        } else a.tapGlow = 0;
        // (integration) Aragorn carrying the King's banner ashore: its arms laid over whatever he's doing
        if (a === this.ara && this.araCarry) {
          const cw = this.araCarry(ct);
          if (cw && cw.w > 0) { const q = this.araCarry.pose(t); for (const k of ARMK) pose[k] += (q[k] - pose[k]) * cw.w; }
        }
        // looking at the story's focus
        if (a.look && tg.look !== 0 && a.mode !== 'fn') {
          const tgt = this.attAt(ct), w = tg.look !== undefined ? tg.look : 0.6;
          if (a.mode === 'ride' && a.horse) { const hs = a.horse.st; if (hs) pose.hy += w * 0.8 * K.lookYaw(hs.x, hs.z, hs.yaw, tgt[0], tgt[1], 1.1); }
          else if (st.x !== undefined) pose.hy += w * K.lookYaw(st.x, st.z, st.yaw, tgt[0], tgt[1], a.kind === 'horse' ? 0.6 : 1.1);
        }
        this.gear(a, tg, ct, t);
        if (a.kind === 'horse') {
          if (tg.reins !== undefined) f.reinsDown = tg.reins; else f.reinsDown = 0;
          st.pose = pose;
          f.set(st);
          a.v = st.v || 0; a.ph = st.ph || 0;
          f.root.updateMatrixWorld(true);
        } else if (a.mode === 'ride' || a.mode === 'beast') {
          const seat = a.mode === 'beast' ? this.fell.f.seat : a.horse.f.seat;
          if (f.root.parent !== seat) seat.add(f.root);
          if (a.mode === 'beast') {
            const fs = this.fell.f.scale || 1, hip = CH.enemy.ride.beast.hipAboveOrigin;
            f.root.position.set(0, (0.06 - hip) / fs, 0); f.root.scale.setScalar(1 / fs);
          } else { f.root.position.set(a.seatOff[0], a.seatOff[1], a.seatOff[2]); f.root.scale.setScalar(1); }
          f.root.rotation.set(0, 0, 0);
          if (a.mode === 'ride') pose = this.seatFollow(a, pose);
          f.pose(f.follow(pose));
        } else if (a.mode === 'fn') {
          if (f.root.parent !== a.homeRoot) a.homeRoot.add(f.root);
          this.place(a, tg, ct, t, pose);
        } else {
          if (f.root.parent !== a.homeRoot) a.homeRoot.add(f.root);
          st.pose = pose;
          f.set(st);
          if (tg.ship) this.onShip(a, tg.ship, ct);
        }
        if (a.f.tick) a.f.tick(ct);
        // the eyes: blinking; shut on anyone lying still
        if (f.eyes) {
          const shut = tg.down ? 1 : 0;
          f.eyes.scale.y = Math.max(0.08, M.blink(t, a.seed) * (1 - shut) + 0.08 * shut);
        }
        // the fade (under the smoke, or far off): the root's scale (a rider rides on its horse's)
        const ridden = a.mode === 'ride' || a.mode === 'beast';
        if (a.scale < 1 && !ridden) f.root.scale.multiplyScalar(Math.max(1e-4, a.scale));
        // the soft shadow
        if (!a.shadow) continue;
        if (ridden || a.scale < 0.02) { a.shadow.hide(); continue; }
        f.root.getWorldPosition(v);
        const gy = ctx.surfaceY(v.x, v.z);
        if (a.kind === 'fell') {
          const hgt = v.y - gy + (st.lift ? 0 : 0), k = 1 - smooth((hgt - 2) / 22);
          if (tg.fly && k < 0.05) { a.shadow.hide(); continue; }
          a.shadow.set(v.x, gy, v.z, a.scale * (tg.fly ? 0.5 + 0.5 * k : 1));
        } else if ((st.pitch || 0) < -0.6 || a.lying) {
          const yaw = a.lying ? a.lieYaw : f.root.rotation.y, k = a.lying ? 1 : smooth((-(st.pitch || 0) - 0.6) / 0.9);
          const x = v.x - Math.sin(yaw) * 0.85 * k, z = v.z - Math.cos(yaw) * 0.85 * k;
          a.shadow.set(x, ctx.surfaceY(x, z), z, (1 + 0.9 * k) * a.scale);
        } else if (a.collapse > 0) a.shadow.set(v.x, gy, v.z, a.scale * (1 - 0.4 * a.collapse));
        else a.shadow.set(v.x, st.y !== undefined && st.y !== null && a.kind !== 'mumak' ? st.y : gy, v.z, a.scale);
      }
      // the chains run to the beasts' yoke pivots (siege.js reads them)
      if (this.yokeLive) for (let j = 0; j < 4; j++) { const o = this.oxen[j]; if (o.f.yoke && o.scale > 0.001) o.f.yoke.getWorldPosition(this.yokeLive[j]); }
      // each rig is drawn only when some of its people are in view: its bounding sphere follows them
      for (const r of this.rigList) {
        const mesh = r.rig.mesh;
        if (!r.on) continue;
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, any = false, pad = 3;
        for (const a of r.members) {
          if (a.scale <= 0.001 || a.hidden) continue;
          a.f.root.getWorldPosition(v); any = true;
          if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y; if (v.z < z0) z0 = v.z; if (v.z > z1) z1 = v.z;
          if (a.kind === 'mumak') pad = Math.max(pad, 9); else if (a.kind === 'fell') pad = Math.max(pad, 9); else if (a.kind === 'troll') pad = Math.max(pad, 5); else if (a === this.ara) pad = Math.max(pad, 4);
        }
        if (!any) { mesh.frustumCulled = false; continue; }
        const bs = mesh.geometry.boundingSphere;
        bs.center.set((x0 + x1) / 2, (y0 + y1) / 2 + 1.5, (z0 + z1) / 2);
        bs.radius = 0.5 * Math.hypot(x1 - x0, y1 - y0, z1 - z0) + pad;
        mesh.frustumCulled = true;
      }
      void v2;
    },

    // the rider's seat follows the horse's stride: the body rocks, the head nods, the rein hand gives, the cloak streams
    seatFollow(a, pose) {
      const h = a.horse, hv = h.v || 0, ph = h.ph || 0;
      const g = hv < 1.8 ? 0 : hv < 4.4 ? 1 : 2, G = [[0.03, 0.006, 0.02, 0.03, 0.25], [0.06, 0.014, 0.025, 0.04, 0.5], [0.14, 0.012, 0.05, 0.06, 1]][g];
      const k = smooth(hv / 1.2), p = Object.assign({}, pose);
      p.y += G[1] * k * Math.sin(2 * ph + 0.6);
      p.lean += (G[0] + G[2] * Math.sin(ph + 0.4)) * k;
      p.hx += (-G[0] * 0.55 + G[3] * Math.sin(ph + 1.2)) * k;
      p.wk = Math.max(p.wk || 0, G[4] * k);
      return p;
    },

    // props and gear that follow the timeline: swords, helms, the banner, the staff's light, the flame, the standard,
    // the collapse
    gear(a, tg, ct, t) {
      const f = a.f;
      if (f.gear) {
        const g = {};
        if (tg.sword) g.sword = tg.sword; else if (a.kind === 'rider' || f.kind === 'aragorn' || f.kind === 'elladan' || f.kind === 'elrohir') g.sword = f.kind === 'aragorn' || f.kind === 'elladan' || f.kind === 'elrohir' ? 'hand' : 'hip';
        if (a.name === 'eowyn') g.helm = tg.helm !== undefined ? tg.helm : 0;
        if (a.name === 'aragorn') { const cw = this.araCarry && this.araCarry(ct); const b = Math.max(tg.banner !== undefined ? tg.banner : 0, cw ? cw.b : 0); g.banner = b; a.banner = b; if (b > 0.001) g.sword = 'hip'; }
        f.gear(g);
      }
      if (f.t !== undefined || a.kind === 'rider') f.t = ct;
      if (a.name === 'gandalf') f.glow = Math.max(tg.glow || 0, a.tapGlow || 0);
      if (a.name === 'witchKing') { f.flame = tg.flame || 0; const c = tg.collapse || 0; f.collapse = c; a.collapse = c; }
      if (a.name === 'chieftain') { const s = tg.std || 0; f.standardDown = s; a.std = s; }
    },

    // standing on the lead ship's deck (its place in the ship's frame), moving with it up the river
    onShip(a, d, ct) {
      const w = this.shipWorld(ct, d[0], d[1], this._sh || (this._sh = [0, 0, 0, 0]));
      a.f.root.position.set(w[0], w[1], w[2]);
      a.f.root.rotation.y = w[3] + (d[2] || 0);
    },

    // the placed moments: Théoden's fall from the saddle, getting down from a horse, the leap ashore, the Witch-king
    // stepping down off the fell beast
    place(a, tg, ct, t, pose) {
      const f = a.f, v = this.tmpV, ctx = window.Shire.ctx, CH = window.CHARACTERS;
      let x, y, z, yaw, pitch = 0, roll = 0;
      if (tg.fn === 'saddleFall') {
        // in Snowmane's frame where the fall began (he slides off its left side and lies still; it moves off after)
        const r = CH.rohan.anim.saddleFall(Math.min(tg.s, 9)), F = tg.frame, c = Math.cos(F[2]), sn = Math.sin(F[2]);
        x = F[0] + r.x * c + r.z * sn; z = F[1] - r.x * sn + r.z * c;
        y = ctx.surfaceY(x, z) + r.y + (r.lift || 0);
        yaw = F[2] + r.yaw; pitch = r.pitch; roll = r.roll;
        a.lying = tg.s > 2.4; a.lieYaw = yaw;
        f.root.position.set(x, y, z);
        f.root.rotation.set(pitch, yaw, 0);
        f.root.scale.setScalar(1);
        f.pose(f.follow(r.pose));
        f.root.rotation.z = roll;
        return;
      }
      a.lying = false;
      if (tg.fn === 'dismount') {
        const h = a.horse.f, k = smooth(tg.s / tg.dur), hop = Math.sin(PI * clamp(tg.s / tg.dur, 0, 1));
        h.seat.updateMatrixWorld(true);
        v.set(a.seatOff[0], a.seatOff[1], a.seatOff[2]); h.seat.localToWorld(v);
        const to = tg.to, gy = ctx.surfaceY(to[0], to[1]);
        x = lerp(v.x, to[0], k); z = lerp(v.z, to[1], k); y = lerp(v.y, gy, k) + 0.15 * hop;
        yaw = lerpA(h.root.rotation.y, to[2], k);
      } else if (tg.fn === 'leap') {
        const u = clamp(tg.s / tg.dur, 0, 1), k = smooth((u - 0.2) / 0.6), fy = tg.from[1], ty = Math.max(ctx.surfaceY(tg.to[0], tg.to[1]), window.MT.harlond.top + 0.05);
        x = lerp(tg.from[0], tg.to[0], k); z = lerp(tg.from[2], tg.to[1], k);
        y = lerp(fy, ty, k) + 1.3 * Math.sin(PI * clamp((u - 0.2) / 0.6, 0, 1));
        yaw = tg.yaw;
      } else if (tg.fn === 'wkDown') {
        const b = this.fell.f, k = smooth(tg.s / 1.5), kv = smooth((tg.s - 0.2) / 1.35), fs = b.scale || 1, hip = CH.enemy.ride.beast.hipAboveOrigin;
        b.root.updateMatrixWorld(true);
        v.set(0, (0.06 - hip) / fs, 0); b.seat.localToWorld(v);
        const MTc = window.MT, FB = MTc.fellBeast, FBY = 0.54, R = [-Math.cos(FBY), Math.sin(FBY)];
        const W = [FB[0] + R[0] * 3.6, FB[1] + R[1] * 3.6], gy = ctx.surfaceY(W[0], W[1]);
        x = lerp(v.x, W[0], k); z = lerp(v.z, W[1], k); y = lerp(v.y, gy, kv) + 0.12 * Math.sin(PI * clamp(tg.s / 0.7, 0, 1));
        yaw = lerpA(FBY, yawTo(W[0], W[1], MTc.eowyn[0], MTc.eowyn[1]), smooth((tg.s - 0.1) / 1.0));
      } else return;
      f.root.position.set(x, y, z);
      f.root.rotation.set(pitch, yaw, 0);
      f.root.scale.setScalar(1);
      f.pose(f.follow(pose));
      if (f.root.rotation.z !== roll) f.root.rotation.z = roll;
    },
  });
})();
