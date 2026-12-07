/* ORBIT (2026-11-20). The endless runner, as the vortex: you are the ball, rolling down a frame of floors.
   Owner, of the flat street of sprint 1: "this looks flat and boring", then "like a fps vortex. you are the ball.", then of
   the round tube: "may have less tube walls. start out with floors. use the floors to draw the flow. 4 5 6 sides?
   architectural?", then "yes five and shrink the scale down and make the ball a little larger."
   Concept: concepts/LABRYNTH_orbit.html; the craft: .claude/skills/endless-runner/SKILL.md.

   This file is pure: the frame's numbers, the course made from a seed as you go (it never ends), the ball's physics, the
   hit rule, and a bot that plays it (the test's runner). Nothing here touches the page: app/orbit_view.js draws it and
   the page's glue (ORB in index.html) feeds it the stick. test/orbittest.cjs runs all of it.

   THE FRAME. Round the way you go stand flat SIDES: four (a square), five (a pentagon), six (a hexagon). A side is made
   of LANES 1.6 cubes wide: six to a square's side, five to a pentagon's, four to a hexagon's (24, 25 and 24 lanes round:
   each frame has its own count). A place is (u along, a round the frame in cubes, w up from the side toward the
   middle). Any side that is there is a floor: the ball rolls on it, and over a corner onto the next. A side that is not
   there is the stars.
   THE FLOORS DRAW THE FLOW. You start on one floor. As you go a side is added, then another taken away, so the floor
   winds round the frame and you follow it; a PORTAL is a gap to hop into the next frame, of another shape.
   THE COURSE is a stream of things to pass (and of those turns), each far enough after the last that from ANY lane you
   can be on there is time, at the fastest you can be going there, to see it, react and roll to a way through.
   THE RING. You start with the ball's ring. A hit takes the ring and a third of your speed; six marks make it again.
   A hit without it ends the run.
   THE CHAIN (2026-11-21). Marks taken in a row build a multiplier, a hoop adds to it, a mark let go by or a hit ends
   it; the score is the distance times what you chained. One course a day is the same for everyone (daily). */
(function(root){
'use strict';
var TAU = Math.PI * 2;
var T = {
  LW: 1.6, SEG: 16,
  rb: 0.44, h0: 0.44,          /* the ball's radius, and its centre's height when it rests on a floor */
  launch: 3, start: 7, cap: 14,
  bands: [[7, 5], [9, 0.5], [11, 0.2], [14, 0.06]],  /* up to this speed, this many cubes a second, a second */
  side: 5.5, sideEase: 6.5,    /* rolling across: cubes a second, and how fast it gets there (owner, 2026-11-21: "tone down the ball's sensitivity ... keep in mind the side keys": a key is all or nothing, so the roll across comes on softer; it was 9) */
  jump: 2.85, grav: 5.4, jumpBuf: 0.14,   /* a hop is 0.75 high and 1.06 s long (owner, 2026-11-21: "less gravity", 9 to 6; then "lighten the gravity just a smidge", 6 to 5.4, the hop 3 to 2.85 so it is as high as it was. At 3 it hung 1.11 s and came down on the next kerb: the course spaces things for a hop of about a second) */
  hitCut: 0.3, safe: 1.1, refill: 6,     /* six marks make the ring again (twelve, when there were twice the marks) */
  react: 0.3, settle: 4,       /* a reaction, and a breath of clear floor after every thing */
  first: 70,                   /* nothing before this: the launch and the warm-up */
  view: 240,                   /* how far ahead is drawn */
  zone: 500,
  shapes: [4, 5, 6],           /* the frames there are, in the order portals lead through them */
  per: { 4: 6, 5: 5, 6: 4 },   /* lanes to a side */
  markW: 0.6,
  chain: { step: 3, max: 8 }   /* THE CHAIN: every third mark in a row is one more on the multiplier, a hoop one more at once, to eight */
};

function mod(x, m) { return ((x % m) + m) % m; }
function arc(a, b, C) { return mod(b - a + C / 2, C) - C / 2; }   /* the short way round from a to b, signed; C: all the way round */

/* ---------------------------------------------------------------- the frame's shape */
var SH = {};
function shape(n) { if (SH[n]) return SH[n]; var m = T.per[n]; return SH[n] = { n: n, m: m, L: n * m, C: n * m * T.LW, ra: m * T.LW / (2 * Math.tan(Math.PI / n)), ch: Math.cos(Math.PI / n) }; }
/* a place in the cross-section: x lanes round, w up from the side. Returns [y, z] (y up, the middle at 0,0).
   Side 0 is the floor under the middle; lane 0 is its first lane */
function xy(n, x, w) {
  var S = shape(n), xx = mod(x, S.L), s = Math.min(n - 1, Math.floor(xx / S.m)), f = (xx - s * S.m) / S.m, rc = (S.ra - w) / S.ch,
    t0 = (s - 0.5) * TAU / n, t1 = (s + 0.5) * TAU / n, y0 = -rc * Math.cos(t0), z0 = rc * Math.sin(t0), y1 = -rc * Math.cos(t1), z1 = rc * Math.sin(t1);
  return [y0 + (y1 - y0) * f, z0 + (z1 - z0) * f];
}
function sideOf(n, lane) { var S = shape(n); return Math.floor(mod(lane, S.L) / S.m); }
function angleOf(n, x) { var p = xy(n, x, 0); return Math.atan2(p[1], -p[0]); }
function xAt(n, th) { var S = shape(n), st = TAU / n, s = mod(Math.floor((th + st / 2) / st), n), d = mod(th - s * st + Math.PI, TAU) - Math.PI, f = 0.5 + Math.tan(d) / (2 * Math.tan(Math.PI / n)); return (s + Math.max(0, Math.min(0.9999, f))) * S.m; }
/* the same place in another frame: the same way out from the middle */
function remap(a, nA, nB) { return nA === nB ? a : xAt(nB, angleOf(nA, a / T.LW)) * T.LW; }

/* which lanes there are, from which sides there are (as long as the frame has lanes) */
function lanesOf(n, sides) { var pr = [], S = shape(n); for (var l = 0; l < S.L; l++) pr.push(!!sides[Math.floor(l / S.m)]); return pr; }
function CC(pr) { return pr.length * T.LW; }                       /* all the way round a frame with these lanes */
function laneMid(pr, l0, k) { return mod((l0 + (k || 1) / 2) * T.LW, CC(pr)); }
function pathOk(pr, a, d) { var L = pr.length, x = mod(a, CC(pr)) / T.LW, l0 = Math.floor(x), k = Math.floor(x + d / T.LW) - l0, sg = k < 0 ? -1 : 1, i; for (i = 0; i <= Math.abs(k); i++) if (!pr[mod(l0 + sg * i, L)]) return false; return true; }
/* from a to b staying on lanes that are there: the short way if it is all floor, else the other way round, else the short way */
function delta(pr, a, b) { var C = CC(pr), d = arc(a, b, C); if (pathOk(pr, a, d)) return d; var d2 = d - (d < 0 ? -1 : 1) * C; return pathOk(pr, a, d2) ? d2 : d; }
/* how far it is from a to b over the floors, or Infinity if there is no way */
function reach(pr, a, b) { var d = delta(pr, a, b); return pathOk(pr, a, d) ? Math.abs(d) : Infinity; }
/* the runs of lanes that are there: [{l0, n, ring}] (ring: every lane, round and round) */
function runs(pr) { var L = pr.length, out = [], l, st = -1; if (pr.every(Boolean)) return [{ l0: 0, n: L, ring: true }]; for (l = 0; l < L; l++) if (!pr[l]) { st = l; break; }
  var cur = null; for (l = 1; l <= L; l++) { var q = (st + l) % L; if (pr[q]) { if (!cur) cur = { l0: q, n: 0 }; cur.n++; } else if (cur) { out.push(cur); cur = null; } } return out; }

function accel(v) { for (var i = 0; i < T.bands.length; i++) if (v < T.bands[i][0]) return T.bands[i][1]; return 0; }
function stepSpeed(v, dt) { return Math.min(T.cap, v + accel(v) * dt); }
function speedAt(t) { var v = T.launch, dt = 0.01; for (var s = 0; s < t; s += dt) v = stepSpeed(v, dt); return v; }
var VD = null;   /* the fastest you can be going at a distance (no hits): a table by the cube */
function vAt(u) { if (!VD) { VD = []; var v = T.launch, x = 0, dt = 0.005; while (v < T.cap - 1e-6 && VD.length < 4000) { x += v * dt; v = stepSpeed(v, dt); while (VD.length <= x) VD.push(v); } }
  var i = Math.floor(u); return i < 0 ? T.launch : i < VD.length ? VD[i] : T.cap; }

function rng(seed) {
  var s = String(seed), h = 1779033703 ^ s.length;
  for (var i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  var a = h >>> 0;
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ---------------------------------------------------------------- the course, made as you go */
function course(seed) {
  var n0 = T.shapes[0], sides = [], i; for (i = 0; i < n0; i++) sides.push(i === 0); var pr = lanesOf(n0, sides);
  return { seed: seed, R: rng('orbit-floors:' + seed), obs: [], marks: [], hoops: [], rests: [], frames: [{ u0: -200, u1: Infinity, n: n0, sides: sides, pr: pr }],
    uGen: T.first, g: laneMid(pr, 0, shape(n0).m), n: 0, run: 0, last: null, nid: 1, since: 0, turns: 0, sincePortal: 0 };
}
function budgetAt(n) { return Math.min(3, 1 + Math.floor(n / 8)); }
function frameAt(Cs, u) { var F = Cs.frames, i; for (i = F.length - 1; i >= 0; i--) if (u >= F[i].u0) return u < F[i].u1 ? F[i] : null; return null; }
function frameNear(Cs, u) { var F = Cs.frames, i; for (i = F.length - 1; i >= 0; i--) if (u >= F[i].u0) return F[i]; return F[0]; }   /* the frame at u, or the one just left */
function frameAfter(Cs, fr) { var i = Cs.frames.indexOf(fr); return Cs.frames[i + 1] || null; }

function marksLine(Cs, u0, u1, a0, a1, k, pr, n) { var d = delta(pr, a0, a1), C = CC(pr); for (var i = 0; i < k; i++) { var t = k === 1 ? 1 : i / (k - 1); Cs.marks.push({ u: u0 + (u1 - u0) * t, a: mod(a0 + d * t, C), w: T.markW, n: n }); } }
/* over a hop: one mark, at the top of it (three, before "less marks") */
function marksArc(Cs, u0, u1, a, top, n) { Cs.marks.push({ u: (u0 + u1) / 2, a: a, w: T.markW + top, n: n }); }
/* the furthest any lane that is there is from one of these places, staying on the floors */
function worst(pr, places) { var w = 0, l; for (l = 0; l < pr.length; l++) { if (!pr[l]) continue; var b = Infinity, i; for (i = 0; i < places.length; i++) b = Math.min(b, reach(pr, laneMid(pr, l), places[i])); if (b < Infinity) w = Math.max(w, b); else return Infinity; } return w; }

var KINDS = {
  /* THE GATE: a low wall across every floor there is, with gaps three lanes wide to roll through */
  gate: { cost: 1, make: function (Cs, R, b, v, fr) { var doors = [], pr = fr.pr, L = pr.length;
    runs(pr).forEach(function (r) { if (r.n <= 3) { doors.push({ l0: r.l0, n: r.n }); return; } var d = r.ring ? (b >= 2 && R() < 0.5 ? 2 : 3) : r.n <= 8 ? 1 : 2, j;
      for (j = 0; j < d; j++) { var span = r.n / d, o = Math.floor(span * j + R() * Math.max(1, span - 3)); doors.push({ l0: mod(r.l0 + Math.min(r.ring ? L : r.n - 3, o), L), n: 3 }); } });
    return { k: 'gate', th: 0.4, H: 1.3, doors: doors, need: Math.max(0, worst(pr, doors.map(function (d) { return laneMid(pr, d.l0, d.n); })) - T.LW) + 0.6, len: 0.4 }; } },
  /* THE KERB: a low step across every floor. Hop it */
  kerb: { cost: 1, make: function () { return { k: 'kerb', th: 0.35, H: 0.28, need: 0, hop: 1, len: 0.35 }; } },
  /* THE LEAP: every floor gone for a stretch. Hop it */
  leap: { cost: 1, make: function (Cs, R, b, v, fr) { var all = []; for (var i = 0; i < fr.pr.length; i++) all.push(i); return { k: 'gap', lanes: all, need: 0, hop: 1, len: Math.max(2.2, Math.min(4.2, 0.3 * v)), full: 1 }; } },
  /* THE BLOCKS: three rows of the game's cubes on the floors; weave between them */
  blocks: { cost: 2, make: function (Cs, R, b, v, fr) {
    var cells = [], prev = null, r, l, gap = Math.max(7, Math.round(v * 0.75)), pr = fr.pr, L = pr.length, RN = runs(pr), need0 = 0,
      near = function (row, l0) { var i; for (i = -1; i <= 1; i++) { var q = mod(l0 + i, L); if (pr[q] && !row[q] && reach(pr, laneMid(pr, l0), laneMid(pr, q)) < Infinity) return true; } return false; },
      good = function (row) { var i; for (i = 0; i < RN.length; i++) { var any = false, j, run = 0; for (j = 0; j < RN[i].n; j++) { var q = (RN[i].l0 + j) % L; if (!row[q]) { any = true; run = 0; } else if (++run > 2) return false; } if (!any) return false; }
        if (prev) for (l = 0; l < L; l++) if (pr[l] && !prev[l] && !near(row, l)) return false; return true; };
    for (r = 0; r < 3; r++) { var row = [], tries = 0, ok = false;
      do { row = []; for (l = 0; l < L; l++) row.push(pr[l] && R() < 0.5); tries++; ok = good(row); } while (!ok && tries < 80);
      if (!ok) { row = []; for (l = 0; l < L; l++) row.push(pr[l] && l % 3 === r % 3); }
      for (l = 0; l < L; l++) if (row[l]) cells.push({ du: r * gap, l: l });
      if (r === 0) { var opens = []; for (l = 0; l < L; l++) if (pr[l] && !row[l]) opens.push(laneMid(pr, l)); need0 = worst(pr, opens) + 0.5; }
      prev = row; }
    /* the reach is to the first row's nearest open lane from the far side of any lane there is */
    return { k: 'blocks', cells: cells, cu: 1.2, H: 1.0, need: need0, len: 2 * gap + 1.2, rows: 3, rowGap: gap }; } },
  /* THE WHEEL: two bars through the middle, an equal-armed plus. Still at first, turning when the budget is at its highest */
  wheel: { cost: 2, make: function (Cs, R, b) { var turn = b >= 3 && R() < 0.6, w = turn ? (R() < 0.5 ? -1 : 1) * 0.3 : 0; return { k: 'wheel', th: 0.4, nb: 2, half: 0.4, w: w, ph: R() * Math.PI, need: turn ? 3.6 : 1.5, len: 0.4 }; } },
  /* THE RAILS: for a long stretch every floor is only rails two lanes wide with the stars between them */
  rails: { cost: 3, make: function (Cs, R, b, v, fr) { var o = Math.floor(R() * 3), lanes = []; for (var i = 0; i < fr.pr.length; i++) if (fr.pr[i] && mod(i + o, 3) === 2) lanes.push(i); return { k: 'gap', lanes: lanes, need: 0.5 * T.LW + 0.8, len: 48, rails: 1 }; } }
};
var ORDER = ['gate', 'kerb', 'leap', 'blocks', 'wheel', 'rails'];

/* is this place clear of the wheel's bars at time t */
function wheelClear(o, n, a, w, t, margin) { var p = xy(n, a / T.LW, w + T.h0), i; for (i = 0; i < o.nb; i++) { var ph = o.w * t + o.ph + i * Math.PI / o.nb; if (Math.abs(p[0] * Math.sin(ph) + p[1] * Math.cos(ph)) < o.half + margin) return false; } return true; }
/* the lanes that are still floor right through a stretch of rails or past a turn */
function floorAfter(o) { var pr = o.pr.slice(); if (o.k === 'gap' && !o.full) o.lanes.forEach(function (l) { pr[l] = false; }); if (o.k === 'edge') pr = pr.map(function (x, i) { return x && o.prB[i]; }); return pr; }
/* where the way through a thing is, nearest to a staying on the floors (for the marks, and the bot); t: when you will be there */
function wayAt(o, a, t) {
  var pr = o.pr, L = pr.length, C = CC(pr), best = a, bd = Infinity, try1 = function (c) { var d = reach(pr, a, c); if (d < bd) { bd = d; best = c; } }, l, k;
  if (o.k === 'gate') { o.doors.forEach(function (d) { try1(laneMid(pr, d.l0, d.n)); }); return best; }
  if (o.k === 'wheel') { for (l = 0; l < L; l++) if (pr[l]) for (k = 0; k < 4; k++) { var c = mod((l + (k + 0.5) / 4) * T.LW, C); if (wheelClear(o, o.n, c, 0, t, T.rb + 0.4)) try1(c); } return best; }
  if (o.k === 'edge' || (o.k === 'gap' && !o.full)) { var fl = floorAfter(o); for (l = 0; l < L; l++) if (fl[l]) { var lf = fl[mod(l - 1, L)], rt = fl[(l + 1) % L]; if (rt) try1(mod((l + 1) * T.LW - 0.05, C)); else if (lf) try1(mod(l * T.LW + 0.05, C)); try1(laneMid(pr, l)); } return best; }
  return a;
}
/* a row of the blocks: the open lane nearest a, staying on the floors */
function rowWay(o, r, a) { var shut = {}, best = a, bd = Infinity, i; o.cells.forEach(function (c) { if (c.du === r * o.rowGap) shut[c.l] = 1; });
  for (i = 0; i < o.pr.length; i++) if (o.pr[i] && !shut[i]) { var c = laneMid(o.pr, i), d = reach(o.pr, a, c); if (d < bd) { bd = d; best = c; } } return best; }

/* THE TURN: one side more, or one side fewer. Never fewer than one; a side that goes has a side beside it that stays */
function turnOf(Cs, R, fr) { var n = fr.n, A = fr.sides, cnt = A.filter(Boolean).length, grow = cnt === 1 ? true : cnt === n ? false : R() < (Cs.turns < 2 ? 1 - Cs.turns : cnt >= n / 2 ? 0.25 : 0.5)/* fewer walls: once half the sides are there, one is more likely to go than another to come */, B = A.slice(), c = [], s;
  if (Cs.turns === 1 && cnt === 2) grow = false;
  for (s = 0; s < n; s++) { var nb = A[mod(s - 1, n)] || A[(s + 1) % n]; if (grow ? (!A[s] && nb) : (A[s] && nb)) c.push(s); }
  if (!c.length) return null; s = c[Math.floor(R() * c.length)];
  if (!grow && Cs.turns === 1 && c.indexOf(0) >= 0) s = 0;   /* the first floor is the first to go: the flow moves on */
  B[s] = grow; return { sides: B, grow: grow }; }
/* the sides of a frame of nB that lie the same way out from the middle as any side there is in this one */
function sidesAcross(fr, nB) { var B = [], s, t; for (s = 0; s < nB; s++) { B.push(false); for (t = 0; t < fr.n; t++) { if (!fr.sides[t]) continue; var d = Math.abs(mod(s * TAU / nB - t * TAU / fr.n + Math.PI, TAU) - Math.PI); if (d < Math.PI / nB + Math.PI / fr.n - 0.01) B[s] = true; } } return B; }

function extend(Cs, toU) {
  var R = Cs.R, guard = 0;
  while (Cs.uGen < toU && guard++ < 400) {
    var b = budgetAt(Cs.n), v = vAt(Cs.uGen), u0 = Cs.uGen, fr = Cs.frames[Cs.frames.length - 1], pr = fr.pr, L = pr.length, C = CC(pr), n = fr.n, o, gapU, tgt;
    if (Cs.run >= 5 || (Cs.run >= 3 && R() < 0.25)) {
      /* THE REST: clear floor, the marks wandering over it (a spiral where the frame is whole), and rings to fly through */
      var Lr = 40 + Math.floor(R() * 24), RN = runs(pr), me = RN.filter(function (r) { return r.ring || mod(Math.floor(Cs.g / T.LW) - r.l0, L) < r.n; })[0] || RN[0], k = Math.max(2, Math.floor(Lr / 5.5)), i;   /* LESS MARKS (owner, 2026-11-21: "less marks too"): about half of what there were, here and at every thing below */
      var dd = me.ring ? (5 + Math.floor(R() * 5)) * T.LW * (R() < 0.5 ? -1 : 1) : delta(pr, Cs.g, laneMid(pr, mod(me.l0 + Math.floor(R() * me.n), L)));
      for (i = 0; i < k; i++) Cs.marks.push({ u: u0 + 4 + (Lr - 8) * i / (k - 1), a: mod(Cs.g + dd * i / (k - 1), C), w: T.markW, n: n });
      Cs.hoops.push({ u: u0 + Lr * 0.3, id: Cs.nid++, n: n }); Cs.hoops.push({ u: u0 + Lr * 0.7, id: Cs.nid++, n: n });
      Cs.rests.push({ u0: u0, u1: u0 + Lr, id: Cs.rests.length });   /* where the course rests: the view stands a colonnade along it */
      Cs.g = mod(Cs.g + dd, C); Cs.uGen = u0 + Lr; Cs.run = 0; Cs.last = 'rest'; continue;
    }
    if (Cs.since >= 3 + (Cs.turns % 2)) {
      /* the floors change. A PORTAL: a gap to hop, and the next frame is another shape. Or a TURN: a side more or fewer */
      if (Cs.sincePortal >= 3 && R() < 0.6 && T.shapes.length > 1) {
        var nB = T.shapes[(T.shapes.indexOf(n) + 1) % T.shapes.length], sB = sidesAcross(fr, nB), Lp = Math.max(2.2, Math.min(4.2, 0.3 * v));
        gapU = v * (T.react + 0.3) + T.settle; o = { k: 'portal', hop: 1, need: 0, len: Lp, id: Cs.nid++, kind: 'portal', n: n, nB: nB, pr: pr, u0: u0 + gapU, gapU: gapU }; o.u1 = o.u0 + Lp;
        marksArc(Cs, o.u0 - 1.2, o.u1 + 1.2, Cs.g, 0.55, n);
        fr.u1 = o.u0; Cs.frames.push({ u0: o.u1, u1: Infinity, n: nB, sides: sB, pr: lanesOf(nB, sB) });
        Cs.obs.push(o); Cs.g = remap(Cs.g, n, nB); Cs.uGen = o.u1; Cs.since = 0; Cs.sincePortal = 0; Cs.last = 'portal'; Cs.marks.sort(function (p, q) { return p.u - q.u; }); continue;
      }
      var tn = turnOf(Cs, R, fr);
      if (tn) { var prB = lanesOf(n, tn.sides); o = { k: 'edge', kind: 'turn', id: Cs.nid++, n: n, pr: pr, prB: prB, len: 0, grow: tn.grow };
        o.need = tn.grow ? 0 : worst(pr, (function () { var c = [], l; for (l = 0; l < L; l++) if (pr[l] && prB[l]) c.push(laneMid(pr, l)); return c; })()) + 0.6;
        gapU = v * (T.react + (tn.grow ? 0.3 : o.need / T.side)) + T.settle + (tn.grow ? 0 : 6); o.u0 = o.u1 = u0 + gapU; o.gapU = gapU;
        tgt = wayAt(o, Cs.g, 0); marksLine(Cs, u0 + gapU * 0.3, o.u0 - 3, Cs.g, tgt, 2, pr, n);
        if (tn.grow) { /* the marks lead onto the new floor, where it can be rolled onto from where they are */ var nw = [], l2; for (l2 = 0; l2 < L; l2++) if (prB[l2] && !pr[l2]) nw.push(laneMid(prB, l2)); var t2 = nw.reduce(function (bst, c) { return reach(prB, tgt, c) < reach(prB, tgt, bst) ? c : bst; }, nw[0]);
          if (reach(prB, tgt, t2) < Infinity) { t2 = mod(t2 + (delta(prB, tgt, t2) > 0 ? 1 : -1) * T.LW, C); marksLine(Cs, o.u0 + 6, o.u0 + 22, tgt, t2, 3, prB, n); tgt = t2; Cs.uGenHold = o.u0 + 24; } }
        fr.u1 = o.u0; Cs.frames.push({ u0: o.u0, u1: Infinity, n: n, sides: tn.sides, pr: prB });
        Cs.obs.push(o); Cs.g = tgt; Cs.uGen = Math.max(o.u0, Cs.uGenHold || 0); Cs.uGenHold = 0; Cs.since = 0; Cs.sincePortal++; Cs.turns++; Cs.last = 'turn'; Cs.marks.sort(function (p, q) { return p.u - q.u; }); continue; }
    }
    var ok = ORDER.filter(function (kk) { return kk !== Cs.last && KINDS[kk].cost <= b && !(kk === 'rails' && Cs.lastRails && Cs.n - Cs.lastRails < 6); });
    var wts = ok.map(function (kk) { return KINDS[kk].cost === b ? 2 : 1; }), tot = wts.reduce(function (s, x) { return s + x; }, 0), r = R() * tot, kind = ok[0], j;
    for (j = 0; j < ok.length; j++) { r -= wts[j]; if (r <= 0) { kind = ok[j]; break; } }
    o = KINDS[kind].make(Cs, R, b, v, fr);
    /* far enough on that anyone, on any lane there is, has the time: a reaction, the roll to the way through, a breath */
    gapU = v * (T.react + (o.hop ? 0.3 : o.need / T.side)) + T.settle;
    o.id = Cs.nid++; o.kind = kind; o.n = n; o.pr = pr; o.u0 = u0 + gapU; o.u1 = o.u0 + o.len; o.gapU = gapU;
    if (o.cells) o.cells.forEach(function (c) { c.u0 = o.u0 + c.du; c.u1 = c.u0 + o.cu; });
    /* the marks: along one way through, from where the last way came out */
    tgt = o.k === 'blocks' ? rowWay(o, 0, Cs.g) : wayAt(o, Cs.g, 0);
    if (o.w) tgt = Cs.g;   /* a turning thing: the marks do not say where its way will be */
    if (o.hop) { marksArc(Cs, o.u0 - 1.2, o.u1 + 1.2, Cs.g, 0.55, n); }
    else if (o.k === 'blocks') { var ga = Cs.g, rr; marksLine(Cs, u0 + gapU * 0.4, o.u0 - 1, ga, tgt, 1, pr, n); for (rr = 0; rr < o.rows; rr++) { ga = rowWay(o, rr, ga); Cs.marks.push({ u: o.u0 + rr * o.rowGap + o.cu / 2, a: ga, w: T.markW, n: n }); } tgt = ga; }
    else if (o.rails) { marksLine(Cs, u0 + gapU * 0.4, o.u0 - 1, Cs.g, tgt, 1, pr, n); marksLine(Cs, o.u0 + 3, o.u1 - 3, tgt, tgt, 4, pr, n); }
    else marksLine(Cs, u0 + gapU * 0.35, o.u0 - 1.5, Cs.g, tgt, 2, pr, n);
    Cs.marks.sort(function (p, q) { return p.u - q.u; });
    Cs.obs.push(o); Cs.g = tgt; Cs.uGen = o.u1; Cs.run++; Cs.n++; Cs.since++; Cs.last = kind; if (kind === 'rails') Cs.lastRails = Cs.n;
  }
  return Cs;
}

/* ---------------------------------------------------------------- the ball */
function state(Cs) { var f0 = Cs.frames[0]; return { t: 0, u: 0, a: laneMid(f0.pr, 0, shape(f0.n).m), w: 0, vw: 0, v: T.launch, sv: 0, ring: 1, fill: 0, marks: 0, hits: 0, safeT: 0, over: false, fell: false, jb: 0, jHeld: false, oi: 0, mi: 0, got: {}, why: null, n: f0.n, chain: 0, hoopN: 0, mult: 1, score: 0, chainMax: 0, hoops: 0, missed: 0, hi: 0 }; }
function laneX(a, pr) { return mod(a, CC(pr)) / T.LW; }   /* where round the frame, in lanes */
function inDoors(doors, x, m, L) { for (var i = 0; i < doors.length; i++) { var d = doors[i], y = mod(x - d.l0, L); if (y >= m && y <= d.n - m) return true; } return false; }
/* is there floor under the ball here (a hair over an edge is still on it) */
function onFloor(pr, a) { var L = pr.length, x = laneX(a, pr), l = Math.floor(x) % L, f = x - Math.floor(x), e = 0.12 / T.LW; if (pr[l]) return true; return (f < e && pr[mod(l - 1, L)]) || (f > 1 - e && pr[(l + 1) % L]); }

/* does the ball meet this thing now: null, 'hit' or 'fall' */
function meets(o, S) {
  if (o.n !== S.n || !o.pr) return null;
  var pr = o.pr, L = pr.length, m = T.rb * 0.6 / T.LW, x, i;
  if (o.k === 'gate') { if (S.u < o.u0 - T.rb || S.u > o.u1 + T.rb || S.w >= o.H) return null; x = laneX(S.a, pr); return inDoors(o.doors, x, m, L) ? null : 'hit'; }
  if (o.k === 'kerb') { if (S.u < o.u0 - T.rb * 0.6 || S.u > o.u1 + T.rb * 0.6) return null; return S.w < o.H ? 'hit' : null; }
  if (o.k === 'blocks') { if (S.w >= o.H) return null; x = laneX(S.a, pr); for (i = 0; i < o.cells.length; i++) { var c = o.cells[i]; if (S.u < c.u0 - T.rb * 0.6 || S.u > c.u1 + T.rb * 0.6) continue; var y = mod(x - c.l, L); if (y > L / 2) y -= L; if (y > -m && y < 1 + m) return 'hit'; } return null; }
  if (o.k === 'wheel') { if (S.u < o.u0 - T.rb || S.u > o.u1 + T.rb) return null; return wheelClear(o, o.n, S.a, S.w, S.t, T.rb * 0.6) ? null : 'hit'; }
  if (o.k === 'gap') { if (S.w > 0 || S.u < o.u0 + 0.12 || S.u > o.u1 - 0.12) return null; if (o.full) return 'fall'; var p2 = pr.slice(); o.lanes.forEach(function (l) { p2[l] = false; }); return onFloor(p2, S.a) ? null : 'fall'; }
  return null;
}

/* ---------------------------------------------------------------- THE CHAIN, THE SCORE, THE DAILY COURSE (2026-11-21)
   Distance and a best were the only score: nothing to do better at but last longer. Now the marks are a line to hold:
   marks taken IN A ROW build a multiplier (one more for every T.chain.step of them), a HOOP passed with a chain alive
   adds one more at once, and a mark let go by, or a hit, takes it back to one. The score is the distance, each cube
   counted as many times as the multiplier held while it was rolled: a careful line is worth up to eight times a
   careless one over the same floor. All of it is in step(); these are its pure parts. */
function multOf(chain, hoops) { return Math.max(1, Math.min(T.chain.max, 1 + Math.floor((chain || 0) / T.chain.step) + (hoops || 0))); }
/* how far the chain is toward its next step, 0..T.chain.step (full when the multiplier can go no higher) */
function chainPips(chain, hoops) { return multOf(chain, hoops) >= T.chain.max ? T.chain.step : (chain || 0) % T.chain.step; }
/* THE DAILY COURSE: one seed a day, the same for everyone. The day is the date at Greenwich, so it turns over at the
   same moment everywhere. ms: a time (Date.now()) */
function dayOf(ms) { var d = new Date(ms), p = function (x) { return (x < 10 ? '0' : '') + x; }; return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()); }
function daily(ms) { var day = dayOf(ms); return { day: day, seed: 'daily:' + day }; }
/* the bests after a run: rec {dist, score} as kept, S the run. Each is kept on its own: the longest, and the highest */
function better(rec, S) { return { dist: Math.max(Math.floor((rec && rec.dist) || 0), Math.floor(S.u)), score: Math.max(Math.floor((rec && rec.score) || 0), Math.floor(S.score || 0)) }; }

/* which block of the blocks the ball is in now, or -1 (as meets finds it) */
function hitCell(o, S) { var pr = o.pr, L = pr.length, m = T.rb * 0.6 / T.LW, x = laneX(S.a, pr), i; for (i = 0; i < o.cells.length; i++) { var c = o.cells[i]; if (S.u < c.u0 - T.rb * 0.6 || S.u > c.u1 + T.rb * 0.6) continue; var y = mod(x - c.l, L); if (y > L / 2) y -= L; if (y > -m && y < 1 + m) return i; } return -1; }

/* one step. inp: {steer: -1..1, jump: held}. ev: a list the step adds what happened to */
function step(S, Cs, inp, dt, ev) {
  if (S.over) return S;
  ev = ev || []; S.t += dt; S.v = stepSpeed(S.v, dt);
  var st = Math.max(-1, Math.min(1, inp.steer || 0)), C = shape(S.n).C;
  S.sv += (st * T.side - S.sv) * (1 - Math.exp(-T.sideEase * dt)); S.a = mod(S.a + S.sv * dt, C);
  if (inp.jump && !S.jHeld) S.jb = T.jumpBuf; else S.jb -= dt; S.jHeld = !!inp.jump;
  if (S.jb > 0 && S.w <= 0 && S.vw <= 0) { S.vw = T.jump; S.w = 1e-4; S.jb = 0; ev.push('jump'); }
  if (S.w > 0 || S.vw > 0) { S.vw -= T.grav * dt; S.w += S.vw * dt; if (S.w <= 0) { S.w = 0; S.vw = 0; ev.push('land'); } }
  var u0 = S.u; S.u += S.v * dt; S.score += (S.u - u0) * S.mult;   /* THE SCORE: every cube counts for as many as the multiplier you hold while you roll it */
  extend(Cs, S.u + T.view + 60);
  /* through a portal: half way over the gap you are in the next frame, the same way out from the middle */
  var fr = frameAt(Cs, S.u), nr = frameNear(Cs, S.u);
  if (!fr) { var nx = frameAfter(Cs, nr); if (nx && S.n === nr.n && nx.n !== nr.n && S.u > (nr.u1 + nx.u0) / 2) { S.a = remap(S.a, nr.n, nx.n); S.n = nx.n; ev.push('portal'); } }
  else if (S.n !== fr.n) { S.a = remap(S.a, S.n, fr.n); S.n = fr.n; ev.push('portal'); }
  C = shape(S.n).C;
  var M = Cs.marks, O = Cs.obs, i;
  while (S.mi < M.length && M[S.mi].u <= S.u) { var q = M[S.mi], now = q.u >= u0 - 0.5, qa = q.n === S.n ? q.a : remap(q.a, q.n, S.n);   /* a mark of the frame just left (the one over a portal's gap, which you pass as the frame changes): the same way out from the middle. It could not be taken before */
    if (now && Math.abs(arc(S.a, qa, C)) < 0.85 && Math.abs(S.w + T.h0 - q.w) < 0.95) { S.got[S.mi] = 1; S.marks++; S.chain++; if (S.chain > S.chainMax) S.chainMax = S.chain; ev.push('mark');
      if (!S.ring) { S.fill++; if (S.fill >= T.refill) { S.ring = 1; S.fill = 0; ev.push('ring'); } } }
    else if (now && (S.chain || S.hoopN)) { S.chain = 0; S.hoopN = 0; S.missed++; ev.push('miss'); }   /* a mark let go by: the chain is gone */
    S.mi++; }
  /* a hoop: with a chain alive, one more on the multiplier as you pass through it */
  var Hs = Cs.hoops; while (S.hi < Hs.length && Hs[S.hi].u <= S.u) { var hp = Hs[S.hi++]; if (hp.u >= u0 - 0.5 && hp.n === S.n && S.chain > 0) { S.hoopN++; S.hoops++; ev.push('hoop'); } }
  while (S.oi < O.length && O[S.oi].u1 < S.u - 1) S.oi++;
  if (S.t >= S.safeT) { var r = null, why = null, ho = null;
    for (i = S.oi; i < O.length && O[i].u0 <= S.u + 1 && !r; i++) { r = meets(O[i], S); if (r) { why = O[i].kind; ho = O[i]; } }
    /* no floor under it: a side that is not there, the end of a floor, the gap of a portal */
    if (!r && S.w <= 0 && !(fr && fr.n === S.n && onFloor(fr.pr, S.a))) { r = 'fall'; why = fr ? 'edge' : 'portal'; }
    if (r) { S.hits++; S.why = why;
      /* WHAT IT WAS (2026-11-21), so the view can show it: the thing, which of its blocks, or that it was a fall, and where */
      S.hit = { o: ho, cell: ho && ho.k === 'blocks' ? hitCell(ho, S) : -1, fall: r === 'fall', u: S.u, a: S.a, n: S.n, t: S.t, end: !S.ring };
      S.chain = 0; S.hoopN = 0;   /* a hit lets the chain go too */
      if (S.ring) { S.ring = 0; S.fill = 0; S.v = Math.max(T.start * 0.7, S.v * (1 - T.hitCut)); S.safeT = S.t + T.safe; if (r === 'fall') { S.vw = T.jump * 1.15; S.w = 1e-4; } ev.push('hit'); }
      else { S.over = true; S.fell = r === 'fall'; ev.push('end'); } } }
  S.mult = multOf(S.chain, S.hoopN);
  return S;
}

/* ---------------------------------------------------------------- a runner that plays it (the test's, and a demo's) */
function bot(S, Cs, mem) {
  var O = Cs.obs, i, o = null, out = { steer: 0, jump: false };
  for (i = S.oi; i < O.length; i++) { if (O[i].u1 < S.u - 0.3) continue; o = O[i]; break; }
  if (!o || o.u0 - S.u > o.gapU + 2) return out;                /* it comes into mind once the last one is behind */
  if (mem.id !== o.id) { mem.id = o.id; mem.seen = S.t; mem.plan = null; }
  if (S.t - mem.seen < T.react) return out;                    /* not yet reacted to it */
  var d = o.u0 - S.u, ta = S.t + Math.max(0, d) / S.v, tg = null;
  if (S.n !== o.n) return out;
  if (o.hop) { if (o.k === 'kerb') out.jump = d < S.v * 0.3 && d > -0.2; else out.jump = d < S.v * 0.07 + 0.2 && d > -0.3; }
  else if (o.k === 'blocks') { if (!mem.plan) { mem.plan = []; var pa = S.a; for (i = 0; i < o.rows; i++) { pa = rowWay(o, i, pa); mem.plan.push(pa); } }
    var r = 0; while (r < o.rows - 1 && S.u > o.u0 + r * o.rowGap + o.cu - 0.1) r++; tg = mem.plan[r]; }
  else if (o.k === 'wheel') { if (mem.tg == null || mem.tgId !== o.id || !wheelClear(o, o.n, mem.tg, 0, ta, T.rb + 0.25)) { mem.tg = wayAt(o, S.a, ta); mem.tgId = o.id; } tg = mem.tg; }
  else tg = wayAt(o, S.a, ta);
  if (tg != null) { var e = delta(o.pr, S.a, tg); out.steer = Math.max(-1, Math.min(1, e / 0.5)); }
  return out;
}

/* what the engine needs to hold a run open: a room, far behind you, that is never seen */
function dummy() { return { version: 1, settings: { seed: 'orbit-room', orbit: 1, lv: { gate: 0, marks: 0, traps: 0, roofTraps: 0, hz: {} } },
  rooms: [{ id: 1, x: 0, y: 0, z: 0, w: 5, d: 1, h: 1, type: 'room' }], links: [], walls: {}, frames: [], holes: [], nextId: 2, start: { x: 0, y: 0, z: 0 }, goal: { x: 4, y: 0, z: 0 } }; }

root.CMSOrbit = { T: T, KINDS: KINDS, mod: mod, arc: arc, shape: shape, xy: xy, sideOf: sideOf, angleOf: angleOf, xAt: xAt, remap: remap, lanesOf: lanesOf, CC: CC, delta: delta, reach: reach, runs: runs,
  stepSpeed: stepSpeed, speedAt: speedAt, vAt: vAt, rng: rng, course: course, extend: extend, budgetAt: budgetAt, frameAt: frameAt, frameNear: frameNear, frameAfter: frameAfter,
  state: state, step: step, meets: meets, hitCell: hitCell, multOf: multOf, chainPips: chainPips, dayOf: dayOf, daily: daily, better: better, onFloor: onFloor, wayAt: wayAt, rowWay: rowWay, wheelClear: wheelClear, laneX: laneX, laneMid: laneMid, bot: bot, dummy: dummy };
})(typeof window !== 'undefined' ? window : globalThis);
