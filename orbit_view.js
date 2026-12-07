/* ORBIT'S VIEW (2026-11-20). What the vortex looks like: a frame of flat floors (four sides, then five, then six), the things on
   them, the marks, the ball rolling and the eye behind it, the bend ahead, and what is on the glass (the distance, the
   ball and its ring). The rules of the run are app/orbit.js; the page's glue (ORB in index.html) calls draw() from its
   two passes (the picture, and the picture of numbers the lines are found from) and cam() for the eye.

   Drawn in the game's line style: every face the one flat page colour, every edge an ink line (no fills, no tones, no
   light); a side that is not there shows the stars. A floor is a slab: its edge is drawn where the next lane is gone.
   A thin FRAME goes all the way round every 48 cubes, sides or no sides, so the building's shape is drawn in the void.
   Geometry is made here a stretch of 16 cubes at a time as you come to it, and thrown away behind you. Nothing here is
   the engine's: it only asks for the GL program's places (G.loc). */
(function(root){
'use strict';
var O = root.CMSOrbit, T = O.T, TAU = Math.PI * 2;
var X0 = 300;                 /* the course starts this far along the world's x: the run's own room stays behind you, unseen */
var HOOP = [2.5, 2.85], SLAB = 0.3, FRAME_EVERY = 3;   /* a frame every third stretch of 16 */

/* a place to the world (GL: x along, y up, z across). n: the frame's sides; x: lanes round (0..24); w: up from the side */
function pt(n, u, x, w) { var p = O.xy(n, x, w); return [u, p[0], p[1]]; }
function nIn(n, lane) { var th = O.sideOf(n, lane) * TAU / n; return [0, Math.cos(th), -Math.sin(th)]; }   /* a side's face, looking in toward the middle */
function tan(n, lane) { var th = O.sideOf(n, lane) * TAU / n; return [0, Math.sin(th), Math.cos(th)]; }    /* along the side, the way the lanes count */

function Bld() { this.pos = []; this.nrm = []; this.col = []; this.idc = []; }
Bld.prototype.quad = function (a, b, c, d, n, col, id) {
  var P = this.pos, Nn = this.nrm, Cc = this.col, I = this.idc, v = [a, b, c, a, c, d], i, r = (id & 255) / 255, g = ((id >> 8) & 255) / 255, bl = ((id >> 16) & 255) / 255;
  for (i = 0; i < 6; i++) { P.push(v[i][0], v[i][1], v[i][2]); Nn.push(n[0], n[1], n[2]); Cc.push(col[0], col[1], col[2]); I.push(r, g, bl); }
};
/* a block standing on lane k of a frame of n sides: u0..u1 along, f0..f1 across the lane, w0..w1 up. ids: {f,b,t,u,s0,s1} */
Bld.prototype.box = function (n, u0, u1, k, f0, f1, w0, w1, col, ids, s0, s1, top) {
  var p = function (u, f, w) { return pt(n, u, k + f, w); }, nn = nIn(n, k), t = tan(n, k), ng = [-nn[0], -nn[1], -nn[2]], tg = [-t[0], -t[1], -t[2]];
  this.quad(p(u0, f0, w0), p(u0, f1, w0), p(u0, f1, w1), p(u0, f0, w1), [-1, 0, 0], col, ids.f);
  this.quad(p(u1, f1, w0), p(u1, f0, w0), p(u1, f0, w1), p(u1, f1, w1), [1, 0, 0], col, ids.b);
  if (top !== false) this.quad(p(u0, f0, w1), p(u0, f1, w1), p(u1, f1, w1), p(u1, f0, w1), nn, col, ids.t);
  if (w0 > 0.001 || w0 < -0.001) this.quad(p(u0, f1, w0), p(u0, f0, w0), p(u1, f0, w0), p(u1, f1, w0), ng, col, ids.u == null ? ids.t : ids.u);
  if (s0) this.quad(p(u1, f0, w0), p(u0, f0, w0), p(u0, f0, w1), p(u1, f0, w1), tg, col, ids.s0 == null ? ids.t : ids.s0);
  if (s1) this.quad(p(u0, f1, w0), p(u1, f1, w0), p(u1, f1, w1), p(u0, f1, w1), t, col, ids.s1 == null ? ids.t : ids.s1);
};

/* a block told by a place P(u, a, w): from u0 to u1 along, a0 to a1 across, w0 to w1 up. Its six faces are numbered
   id + 0..5 (toward you, away, top, under, the a0 side, the a1 side); skip: the letters of those to leave out
   (f b t u i o), where another block stands against it; over: {letter: number} for a face that is one with a neighbour's */
Bld.prototype.block = function (P, u0, u1, a0, a1, w0, w1, col, id, skip, over) {
  var me = this, sk = skip || '', ov = over || {}, mid = P((u0 + u1) / 2, (a0 + a1) / 2, (w0 + w1) / 2),
    F = function (ch, i, a, b, c, d) { if (sk.indexOf(ch) >= 0) return;
      var e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], m = Math.hypot(n[0], n[1], n[2]) || 1;
      n = [n[0] / m, n[1] / m, n[2] / m]; var out = (a[0] - mid[0]) * n[0] + (a[1] - mid[1]) * n[1] + (a[2] - mid[2]) * n[2] >= 0, k = ov[ch] == null ? id + i : ov[ch];
      if (out) me.quad(a, b, c, d, n, col, k); else me.quad(a, d, c, b, [-n[0], -n[1], -n[2]], col, k); };
  F('f', 0, P(u0, a0, w0), P(u0, a1, w0), P(u0, a1, w1), P(u0, a0, w1)); F('b', 1, P(u1, a0, w0), P(u1, a1, w0), P(u1, a1, w1), P(u1, a0, w1));
  F('t', 2, P(u0, a0, w1), P(u0, a1, w1), P(u1, a1, w1), P(u1, a0, w1)); F('u', 3, P(u0, a0, w0), P(u0, a1, w0), P(u1, a1, w0), P(u1, a0, w0));
  F('i', 4, P(u0, a0, w0), P(u1, a0, w0), P(u1, a0, w1), P(u0, a0, w1)); F('o', 5, P(u0, a1, w0), P(u1, a1, w0), P(u1, a1, w1), P(u0, a1, w1));
};
/* THE EDGE OF A FLOOR, as a place: lane k's side toward the stars (hi: its far side), d cubes out past the corner in the
   floor's own plane, w up from it. (Past a corner pt() would turn onto the side that is not there.) */
function edgeP(n, k, hi) { var c = pt(n, 0, k + 0.5, 0), t = tan(n, k), nn = nIn(n, k), sg = hi ? 1 : -1, h = T.LW / 2;
  return function (u, d, w) { var q = sg * (h + d); return [u, c[1] + t[1] * q + nn[1] * w, c[2] + t[2] * q + nn[2] * w]; }; }

/* ---- THE DETAIL (owner, 2026-11-21: "more detaills on the level"). Architecture on the floors' own edges, all of it
   solid shapes off the lanes, none of it line-work on a face, none of it across the way:
     a MOULDING: every edge against the stars steps out and down once (TRIM.out wide, TRIM.down under the floor);
     POSTS: every TRIM.every cubes a bracket stands out from that edge with a square post on its end, an abacus on top.
            The post is TRIM.post[0] out: the ball, a hair over the edge, does not reach it (its radius and 0.12);
     PYLONS: taller ones where an edge begins and where it ends, so a floor's ends and a portal are seen from far off;
     A COLONNADE (the owner, of the first three: "Yes, keep going"): where the course rests, the posts of every edge
            are columns over the eye's height carrying one beam along the edge, a stoa to roll down. Along the way, not across it.
   Numbers are not floor tiles' (100..163), so the far ink draws them as outlines. */
var TRIM = { out: 0.14, down: 0.1, every: 8, at: 4, post: [0.64, 0.84, 0.1, 1.0], cap: [0.05, 0.09], brk: [0.94, 0.28], pyl: [0.62, 0.94, 0.16, 2.3], pcap: [0.06, 0.12], pbrk: [1.0, 0.34], end: 0.45, clear: 2.5,
  col: [0.64, 0.84, 0.1, 2.2], cols: 4, colAt: 2, beam: [0.58, 0.9, 0.24, 0.3] };   /* THE COLONNADE: columns every 4 cubes (at 4m + 2: never where a frame goes round), and the beam they carry: from, to (out), its depth, and how far it runs past the end columns */
function postGeo(B, E, mt, u, tall, col, id, idTop, idUnder) {   /* tall: 0 a post, 1 a pylon, 2 a column */
  var q = tall === 2 ? TRIM.col : tall ? TRIM.pyl : TRIM.post, c = tall === 1 ? TRIM.pcap : TRIM.cap, k = tall === 1 ? TRIM.pbrk : TRIM.brk,
    Eb = function (u, d, w) { return E(u, d + Math.max(0, -w) * mt * (k[0] - d) / (k[0] - TRIM.out), w); };   /* leaning as the moulding does where it leaves it, square at its end */
  B.block(Eb, u - k[1], u + k[1], TRIM.out, k[0], -SLAB, -TRIM.down, col, id, 'i', { t: idTop, u: idUnder });     /* the bracket: one with the moulding above and under */
  B.block(E, u - q[2], u + q[2], q[0], q[1], -TRIM.down, q[3], col, id + 6, 'tu');                                 /* the post */
  B.block(E, u - q[2] - c[0], u + q[2] + c[0], q[0] - c[0], q[1] + c[0], q[3], q[3] + c[1], col, id + 12);         /* its abacus */
}
/* one edge of lane k, over the spans of it that are floor in this stretch. ends: [begins here, ends here] (the edge's own) */
function trimGeo(B, n, k, hi, spans, A, Z, U0, ends, col, R0, seed, stoas) {
  /* a slab's side is a mitre: it leans out as it goes down, by mt for each cube. The moulding lies against it (Em) */
  var E0 = edgeP(n, k, hi), mt = Math.tan(Math.PI / n), E = function (u, d, w) { return E0(u - U0, d, w); }, Em = function (u, d, w) { return E0(u - U0, d + Math.max(0, -w) * mt, w); },
    iT = R0 + (hi ? 5 : 3), iO = iT + 1, iU = R0 + 7, D = -TRIM.down;
  spans.forEach(function (sp) { var a = sp[0], b = sp[1]; if (b - a < 0.05) return;
    var capA = a > A + 1e-6 || ends[0], capB = b < Z - 1e-6 || ends[1];
    B.block(Em, a, b, 0, TRIM.out, -SLAB, D, col, R0, 'i' + (capA ? '' : 'f') + (capB ? '' : 'b'), { f: R0 + 2, b: R0 + 2, t: iT, o: iO, u: iU });
    var pa = a <= A + 1e-6 && ends[0] ? a + TRIM.end : null, pb = b >= Z - 1e-6 && ends[1] ? b - TRIM.end : null, m, u,
      pid = function (u) { return 600000 + O.mod(Math.round(u * 2) * 37 + k * 11 + (hi ? 5 : 0) + seed * 101, 20000) * 24; };
    if (b - a > 1.4) { if (pa != null) postGeo(B, E, mt, pa, 1, col, pid(pa), iT, iU); if (pb != null && (pa == null || pb - pa > 1.2)) postGeo(B, E, mt, pb, 1, col, pid(pb), iT, iU); }
    /* the colonnades this span is under: {c0, c1 (the first and last column), id} */
    var here = (stoas || []).filter(function (q) { return q.c1 > a - 1 && q.c0 < b + 1; }), inStoa = function (u) { return here.some(function (q) { return u > q.c0 - 2.5 && u < q.c1 + 2.5; }); };
    for (m = Math.ceil((a - TRIM.at) / TRIM.every); (u = m * TRIM.every + TRIM.at) < b; m++) {
      if (u < a + 0.7 || u > b - 0.7 || (pa != null && u - pa < TRIM.clear) || (pb != null && pb - u < TRIM.clear) || inStoa(u)) continue; postGeo(B, E, mt, u, 0, col, pid(u), iT, iU); }
    here.forEach(function (q) { var G = 900000 + O.mod(q.id * 64 + k * 2 + (hi ? 1 : 0), 20000) * 8, top = TRIM.col[3] + TRIM.cap[1], bm = TRIM.beam, x0 = q.c0 - bm[3], x1 = q.c1 + bm[3], u0 = Math.max(a, x0), u1 = Math.min(b, x1);
      for (u = q.c0; u <= q.c1 + 1e-6; u += TRIM.cols) if (u >= a && u < b) postGeo(B, E, mt, u, 2, col, pid(u), iT, iU);
      if (u1 - u0 > 0.01) B.block(E, u0, u1, bm[0], bm[1], top, top + bm[2], col, G, (u0 > x0 + 1e-6 ? 'f' : '') + (u1 < x1 - 1e-6 ? 'b' : '')); }); });
}

/* ---- the things on the floors, each made with u from 0 */
function gateGeo(B, o, col) {
  var G = 40000 + (o.id % 4000) * 16, ids = { f: G, b: G + 1, t: G + 2, s0: G + 4, s1: G + 5 }, l, i, wall = [], pr = o.pr, L = pr.length, n = o.n;
  for (l = 0; l < L; l++) { wall[l] = pr[l]; if (pr[l]) for (i = 0; i < o.doors.length; i++) if (O.mod(l - o.doors[i].l0, L) < o.doors[i].n) wall[l] = false; }
  /* a low wall on every lane that is there but the gaps: its ends are drawn where the gap, or the floor's edge, is */
  for (l = 0; l < L; l++) if (wall[l]) B.box(n, 0, o.th, l, 0, 1, 0, o.H, col, ids, !wall[O.mod(l - 1, L)], !wall[(l + 1) % L]);
  /* THE DETAIL: a cap stands on each end of the wall, so a way through has one either side of it (the wall is what you meet: the caps are over it) */
  var cap = function (l, f0, f1) { B.block(function (u, f, w) { return pt(n, u, l + f, w); }, -0.05, o.th + 0.05, f0, f1, o.H, o.H + 0.3, col, G + 6, 'u'); };
  for (l = 0; l < L; l++) if (wall[l]) { if (!wall[O.mod(l - 1, L)]) cap(l, 0, 0.16); if (!wall[(l + 1) % L]) cap(l, 0.84, 1); }
}
function kerbGeo(B, o, col) { var G = 40000 + (o.id % 4000) * 16, ids = { f: G, b: G + 1, t: G + 2, s0: G + 3, s1: G + 4 }, pr = o.pr, L = pr.length; for (var l = 0; l < L; l++) if (pr[l]) B.box(o.n, 0, o.th, l, 0, 1, 0, o.H, col, ids, !pr[O.mod(l - 1, L)], !pr[(l + 1) % L]); }
function blocksGeo(B, o, col) { o.cells.forEach(function (c, i) { var G = 200000 + ((o.id * 64 + i) % 60000) * 6; B.box(o.n, c.du, c.du + o.cu, c.l, 0.1, 0.9, 0, o.H, col, { f: G, b: G + 1, t: G + 2, s0: G + 3, s1: G + 4 }, true, true, false);
    /* THE DETAIL: a pedestal. A base course and a cap stand out a little all round the die; the cap's top is the block's (no higher than what you meet) */
    var G4 = 1200000 + ((o.id * 64 + i) % 60000) * 12, Pb = function (u, f, w) { return pt(o.n, u, c.l + f, w); }, x = 0.06, fx = x / T.LW;
    B.block(Pb, c.du - x, c.du + o.cu + x, 0.1 - fx, 0.9 + fx, 0, 0.14, col, G4, 'u'); B.block(Pb, c.du - x, c.du + o.cu + x, 0.1 - fx, 0.9 + fx, o.H - 0.14, o.H, col, G4 + 6); }); }
function wheelGeo(B, o, col) {
  var G = 40000 + (o.id % 4000) * 16, j, S = O.shape(o.n), Lh = S.ra / S.ch;
  for (j = 0; j < o.nb; j++) { var ph = j * Math.PI / o.nb, d = [-Math.cos(ph), Math.sin(ph)], e = [Math.sin(ph), Math.cos(ph)], h = o.half,
      c = function (u, s, q) { return [u, d[0] * Lh * s + e[0] * h * q, d[1] * Lh * s + e[1] * h * q]; };
    B.quad(c(0, -1, -1), c(0, 1, -1), c(0, 1, 1), c(0, -1, 1), [-1, 0, 0], col, G);
    B.quad(c(o.th, 1, -1), c(o.th, -1, -1), c(o.th, -1, 1), c(o.th, 1, 1), [1, 0, 0], col, G + 1);
    B.quad(c(0, -1, 1), c(0, 1, 1), c(o.th, 1, 1), c(o.th, -1, 1), [0, e[0], e[1]], col, G + 2 + j * 2);
    B.quad(c(0, 1, -1), c(0, -1, -1), c(o.th, -1, -1), c(o.th, 1, -1), [0, -e[0], -e[1]], col, G + 3 + j * 2); }
}
/* turn what was made about the middle by ps, and move it along by du; into another builder, or as arrays */
function turned(B, ps, du, into) {
  var c = Math.cos(ps), s = Math.sin(ps), P = B.pos, Nn = B.nrm, n = P.length, op = into ? into.pos : new Float32Array(n), on = into ? into.nrm : new Float32Array(n), i, b = into ? into.pos.length : 0;
  for (i = 0; i < n; i += 3) { var y = P[i + 1], z = P[i + 2], ny = Nn[i + 1], nz = Nn[i + 2];
    op[b + i] = P[i] + du; op[b + i + 1] = y * c + z * s; op[b + i + 2] = z * c - y * s; on[b + i] = Nn[i]; on[b + i + 1] = ny * c + nz * s; on[b + i + 2] = nz * c - ny * s; }
  if (into) { for (i = 0; i < B.col.length; i++) { into.col.push(B.col[i]); into.idc.push(B.idc[i]); } }
  return { pos: op, nrm: on };
}
function obstacleGeo(o, col) { var B = new Bld(); if (o.k === 'gate') gateGeo(B, o, col); else if (o.k === 'kerb') kerbGeo(B, o, col); else if (o.k === 'blocks') blocksGeo(B, o, col); else if (o.k === 'wheel') wheelGeo(B, o, col); return B; }

/* ---- a stretch of the course: u from s*SEG, its own x from 0 */
function buildSeg(Cs, s, page) {
  var U0 = s * T.SEG, U1 = U0 + T.SEG, B = new Bld();
  O.extend(Cs, U1 + 80);
  Cs.frames.forEach(function (fr, fi) {
    var A = Math.max(fr.u0, U0), Z = Math.min(fr.u1, U1), n = fr.n, pr = fr.pr, N = pr.length, k, i, voids = [], gaps = [], prev = Cs.frames[fi - 1], next = Cs.frames[fi + 1]; if (Z <= A) return;
    for (k = 0; k < N; k++) voids.push([]);
    Cs.obs.forEach(function (o) { if (o.k !== 'gap' || o.n !== n || o.u1 <= A || o.u0 >= Z) return; gaps.push(o); o.lanes.forEach(function (l) { voids[l].push([Math.max(o.u0, A), Math.min(o.u1, Z)]); }); });
    var R0 = 5000 + (fi % 2000) * 8, stoas = [];
    (Cs.rests || []).forEach(function (r) { if (r.u1 < A - 4 || r.u0 > Z + 4) return; var lo = Math.max(r.u0, fr.u0) + 1.5, hi2 = Math.min(r.u1, fr.u1) - 1.5, g = TRIM.cols, c0 = Math.ceil((lo - TRIM.colAt) / g) * g + TRIM.colAt, c1 = Math.floor((hi2 - TRIM.colAt) / g) * g + TRIM.colAt;
      if (c1 - c0 >= 2 * g - 1e-6) stoas.push({ c0: c0, c1: c1, id: r.id }); });
    for (k = 0; k < N; k++) { if (!pr[k]) continue; var nn = nIn(n, k), t = tan(n, k), tg = [-t[0], -t[1], -t[2]], vs = voids[k].sort(function (a, b) { return a[0] - b[0]; }), at = A, D = -SLAB;
      /* the floor, in tiles two cubes long: each tile has its own number, so the ink draws its edge when near */
      var panel = function (a, b) { for (var t0 = a; t0 < b - 0.001;) { var ti = Math.floor(t0 / 2 + 1e-6), t1 = Math.min(b, (ti + 1) * 2);
        B.quad(pt(n, t0 - U0, k, 0), pt(n, t1 - U0, k, 0), pt(n, t1 - U0, k + 1, 0), pt(n, t0 - U0, k + 1, 0), nn, page, 100 + k + 32 * (ti % 2)); t0 = t1; } };
      var spans = []; for (i = 0; i < vs.length; i++) { panel(at, vs[i][0]); if (vs[i][0] > at) spans.push([at, vs[i][0]]); at = Math.max(at, vs[i][1]); } panel(at, Z); if (Z > at) spans.push([at, Z]);
      /* THE DETAIL: the moulding, the posts and the pylons of each edge against the stars */
      [0, 1].forEach(function (hi) { var nb = hi ? (k + 1) % N : O.mod(k - 1, N); if (pr[nb]) return;
        var was = prev && prev.n === n && prev.u1 === fr.u0 && prev.pr[k] && !prev.pr[nb], will = next && next.n === n && next.u0 === fr.u1 && next.pr[k] && !next.pr[nb];
        trimGeo(B, n, k, hi, spans, A, Z, U0, [fr.u0 >= U0 && !was, fr.u1 <= U1 && !will], page, R0, fi, stoas); });
      /* a floor is a slab: its side where the next lane is not there, its end where it begins */
      if (!pr[O.mod(k - 1, N)]) B.quad(pt(n, A - U0, k, D), pt(n, Z - U0, k, D), pt(n, Z - U0, k, 0), pt(n, A - U0, k, 0), tg, page, R0);
      if (!pr[(k + 1) % N]) B.quad(pt(n, Z - U0, k + 1, D), pt(n, A - U0, k + 1, D), pt(n, A - U0, k + 1, 0), pt(n, Z - U0, k + 1, 0), t, page, R0 + 1);
      if (fr.u0 >= U0 && fr.u0 < U1 && !(prev && prev.n === n && prev.u1 === fr.u0 && prev.pr[k])) B.quad(pt(n, A - U0, k, D), pt(n, A - U0, k + 1, D), pt(n, A - U0, k + 1, 0), pt(n, A - U0, k, 0), [-1, 0, 0], page, R0 + 2); }
    /* where a floor is cut (a leap, the rails), the cut shows its thickness: the far lip, and the sides */
    gaps.forEach(function (o) { var G = 30000 + (o.id % 4000) * 4, has = {}; o.lanes.forEach(function (l) { has[l] = 1; });
      o.lanes.forEach(function (l) { if (!pr[l]) return; var a = Math.max(o.u0, A) - U0, b = Math.min(o.u1, Z) - U0, t = tan(n, l), D = -SLAB;
        if (o.u1 <= Z && o.u1 > A) B.quad(pt(n, b, l, D), pt(n, b, l + 1, D), pt(n, b, l + 1, 0), pt(n, b, l, 0), [-1, 0, 0], page, G);
        if (!has[O.mod(l - 1, N)] && pr[O.mod(l - 1, N)]) B.quad(pt(n, a, l, D), pt(n, b, l, D), pt(n, b, l, 0), pt(n, a, l, 0), t, page, G + 1);
        if (!has[(l + 1) % N] && pr[(l + 1) % N]) B.quad(pt(n, b, l + 1, D), pt(n, a, l + 1, D), pt(n, a, l + 1, 0), pt(n, b, l + 1, 0), [-t[0], -t[1], -t[2]], page, G + 2); }); });
    /* THE FRAME: a thin beam all the way round, sides or no sides; on a floor it is a low rib. One every 48 cubes
       (owner, 2026-11-20, of one every 16: "less rings") */
    var ru = U0 + 8; if (O.mod(s, FRAME_EVERY) === 0 && ru >= A + 0.2 && ru <= Z - 0.2) { var G2 = 20000 + (O.mod(s, 4000)) * 4;
      for (k = 0; k < N; k++) { if (pr[k] && voids[k].some(function (v) { return ru > v[0] - 0.2 && ru < v[1] + 0.2; })) continue; B.box(n, ru - U0 - 0.1, ru - U0 + 0.1, k, 0, 1, pr[k] ? 0 : -0.2, 0.09, page, { f: G2, b: G2 + 1, t: G2 + 2, u: G2 + 3 }, false, false); } }
    /* what stands still on it */
    Cs.obs.forEach(function (o) { if (o.k === 'gap' || o.k === 'edge' || o.k === 'portal' || o.w || o.u0 < A || o.u0 >= Z || o.n !== n) return; turned(obstacleGeo(o, page), o.k === 'wheel' ? o.ph : 0, o.u0 - U0, B); });
    /* rings to fly through, where the course rests */
    Cs.hoops.forEach(function (h) { if (h.u < A || h.u >= Z || h.n !== n) return; var G3 = 10000 + (h.id % 2000) * 8; for (k = 0; k < N; k++) B.box(n, h.u - U0, h.u - U0 + 0.4, k, 0, 1, HOOP[0], HOOP[1], page, { f: G3, b: G3 + 1, t: G3 + 2, u: G3 + 3 }, false, false); });
  });
  return { pos: new Float32Array(B.pos), nrm: new Float32Array(B.nrm), col: new Float32Array(B.col), idc: new Float32Array(B.idc) };
}

/* ---- where a place is when the frame may be changing under it (a portal's gap: half one frame, half the next) */
function smooth(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
/* a (of a frame of na sides) at u: the frames it lies in, and how far between them */
function spot(Cs, u, a, na) { var fr = O.frameAt(Cs, u), A = fr || O.frameNear(Cs, u), Bf = fr ? null : O.frameAfter(Cs, A);
  if (!Bf) return { A: A, aA: O.remap(a, na, A.n), t: 0 }; return { A: A, aA: O.remap(a, na, A.n), B: Bf, aB: O.remap(a, na, Bf.n), t: smooth((u - A.u1) / Math.max(0.01, Bf.u0 - A.u1)) }; }
function place(Cs, u, a, na, w) { var q = spot(Cs, u, a, na), p = pt(q.A.n, X0 + u, q.aA / T.LW, w); if (!q.B) return p; var p2 = pt(q.B.n, X0 + u, q.aB / T.LW, w); return [p[0], p[1] + (p2[1] - p[1]) * q.t, p[2] + (p2[2] - p[2]) * q.t]; }
/* which way is up on a side: its own face; within a little of a corner where the next side is there too, turning to that one's */
function upOn(fr, a) { var n = fr.n, m = O.shape(n).m, x = O.mod(a, O.shape(n).C) / T.LW, l = Math.floor(x) % fr.pr.length, s = O.sideOf(n, l), f = (x - s * m) / m, up = nIn(n, l), dc = Math.min(f, 1 - f) * m * T.LW, R = 1.2;
  if (dc < R) { var s2 = O.mod(s + (f < 0.5 ? -1 : 1), n), l2 = s2 * m; if (fr.sides[s2]) { var u2 = nIn(n, l2), k = 0.5 * (1 - dc / R), y = up[1] * (1 - k) + u2[1] * k, z = up[2] * (1 - k) + u2[2] * k, L = Math.hypot(y, z); return [0, y / L, z / L]; } }
  return up; }
function upAt(Cs, u, a, na) { var q = spot(Cs, u, a, na), p = upOn(q.A, q.aA); if (!q.B) return p; var p2 = upOn(q.B, q.aB), y = p[1] + (p2[1] - p[1]) * q.t, z = p[2] + (p2[2] - p[2]) * q.t, L = Math.hypot(y, z) || 1; return [0, y / L, z / L]; }

/* the marks in sight: small rings standing across the way, to roll through */
function marksGeo(Cs, S, out) {
  var M = Cs.marks, i, j, n = 0, SG = 12;
  for (i = S.mi; i > 0 && M[i - 1].u > S.u - 1; i--) {}
  for (; i < M.length && M[i].u < S.u + 170; i++) { if (S.got[i]) continue; var m = M[i], c = pt(m.n, X0 + m.u, m.a / T.LW, m.w), e1 = nIn(m.n, Math.floor(m.a / T.LW)), e2 = tan(m.n, Math.floor(m.a / T.LW));
    for (j = 0; j < SG; j++) { var b0 = TAU * j / SG, b1 = TAU * (j + 1) / SG, q = function (b, r) { return [c[0], c[1] + r * (Math.cos(b) * e1[1] + Math.sin(b) * e2[1]), c[2] + r * (Math.cos(b) * e1[2] + Math.sin(b) * e2[2])]; },
        A = q(b0, 0.31), Bq = q(b1, 0.31), Cq = q(b1, 0.39), D = q(b0, 0.39), v = [A, Bq, Cq, A, Cq, D], k;
      for (k = 0; k < 6; k++) { out[n++] = v[k][0]; out[n++] = v[k][1]; out[n++] = v[k][2]; } }
    if (n > out.length - SG * 18) break; }
  return n;
}

/* ---- WHAT HAPPENED, DRAWN IN INK (2026-11-21). Two things, both solid ink and nothing else (no tone, no colour):
   THE BURST  a mark taken: eight short strokes fly out from the ball and thin to nothing in under a third of a second.
   THE THING HIT  whatever took the ring, or ended the run, is drawn INVERTED: its faces in the ink instead of the page
              colour, so it stands as one solid shape. For a moment on a hit; for the whole hold when the run ends
              (the page holds half a second before the iris shuts), so a death is understood. A fall has no thing:
              the piece of floor that was not there under the ball is drawn as a thick ink frame. */
var FX = { bursts: [], hit: null, BURST: 0.3, SHOW: 0.4 };
function fxReset() { FX.bursts.length = 0; FX.hit = null; }
function burst(S) { FX.bursts.push({ t: S.t }); if (FX.bursts.length > 6) FX.bursts.shift(); }
function hitShow(S) { if (S.hit) FX.hit = { h: S.hit, until: S.hit.end ? Infinity : S.t + FX.SHOW }; }
/* the strokes of the bursts now, round the ball, in the plane across the way: triangles into out, returns how many numbers */
function burstGeo(S, Cs, out) {
  var n = 0, c = ballAt(S, Cs), up = upAt(Cs, S.u, S.a, S.n), rt = [0, -up[2], up[1]], i, j, RAYS = 8;
  for (i = FX.bursts.length - 1; i >= 0; i--) { var k = (S.t - FX.bursts[i].t) / FX.BURST; if (k < 0 || k >= 1) { FX.bursts.splice(i, 1); continue; }
    var e = 1 - (1 - k) * (1 - k), r0 = T.rb * (1.2 + 1.5 * e), r1 = r0 + T.rb * 0.7 * (1 - k), hw = 0.04 * (1 - k);
    for (j = 0; j < RAYS; j++) { var an = TAU * (j + 0.5) / RAYS, d = [Math.cos(an) * up[1] + Math.sin(an) * rt[1], Math.cos(an) * up[2] + Math.sin(an) * rt[2]], s = [-d[1] * hw, d[0] * hw],
        q = function (r, sg) { return [c[0], c[1] + d[0] * r + s[0] * sg, c[2] + d[1] * r + s[1] * sg]; }, v = [q(r0, -1), q(r1, -1), q(r1, 1), q(r0, -1), q(r1, 1), q(r0, 1)], m;
      if (n > out.length - 18) return n; for (m = 0; m < 6; m++) { out[n++] = v[m][0]; out[n++] = v[m][1]; out[n++] = v[m][2]; } } }
  return n;
}
/* the thing that was hit, as triangles in the world: its own faces (to be drawn in ink), or the frame of the missing floor */
function hitGeo(h, t) {
  var o = h.o, B = new Bld(), col = [0, 0, 0], i;
  if (o && !h.fall && (o.k === 'gate' || o.k === 'kerb' || o.k === 'wheel' || o.k === 'blocks')) {
    if (o.k === 'blocks' && h.cell >= 0) { var cl = o.cells[h.cell]; B.box(o.n, cl.du, cl.du + o.cu, cl.l, 0.1, 0.9, 0, o.H, col, { f: 1, b: 1, t: 1 }, true, true); }
    else B = obstacleGeo(o, col);
    var r = turned(B, o.k === 'wheel' ? (o.w || 0) * t + (o.ph || 0) : 0, X0 + o.u0); return r.pos;
  }
  /* a fall: the two cubes of the lane under the ball, framed */
  var S = O.shape(h.n), x = O.mod(h.a, S.C) / T.LW, l = Math.floor(x), sd = O.sideOf(h.n, l), lo = Math.max(sd * S.m, l), hi = Math.min((sd + 1) * S.m, l + 1), u0 = X0 + h.u - 1, u1 = X0 + h.u + 1, th = 0.11, w = 0.03,
    f = function (ua, ub, xa, xb) { var a = pt(h.n, ua, xa, w), b = pt(h.n, ub, xa, w), c2 = pt(h.n, ub, xb, w), d = pt(h.n, ua, xb, w); [a, b, c2, a, c2, d].forEach(function (p) { B.pos.push(p[0], p[1], p[2]); }); }, tx = th / T.LW;
  f(u0, u1, lo, lo + tx); f(u0, u1, hi - tx, hi); f(u0, u0 + th, lo, hi); f(u1 - th, u1, lo, hi);
  return new Float32Array(B.pos);
}

/* ---- the ball, and the eye behind it (owner, 2026-11-20: "pull out show the ball rolling") */
var BALL = { M: [1, 0, 0, 0, 1, 0, 0, 0, 1], ca: null, n: null, geo: null, t: -1 };
var CHASE = { back: 3.3, up: 1.65, ahead: 6.5, over: -0.15, ease: 12, turn: 0.35, fov: [-3, 13], f0: 65, near: 1.5, least: 0.42, leastUp: 0.58 };   /* THE EYE COMES IN AS THE VIEW WIDENS (owner, 2026-11-21, at 90: "the ball is way out from us. can we move it in a bit"): past f0 the eye's place behind and over the ball shrinks by `near` of what would keep the ball its size on the screen (chaseIn); at f0 and under, as it was. "Closer still" the same day: near .75 to 1.1, so at 90 the ball is a little larger than it was at 65; "EVEN CLOSER" after that: near 1.5, and the two parted: behind never under `least`, over never under `leastUp`, which keeps the eye over a gate's wall (1.3), so from here in it looks down on the ball a little more */   /* THE RUNNER'S VIEW (owner, 2026-11-20: "appropriate perspective for runners like this"): the eye well over the ball and behind it, looking down the floor a little, so the ball sits in the lower third, the lanes ahead are seen as a plane and the horizon is in the upper third */   /* behind the ball, over it, where it looks; how fast the eye comes round; how much of the true spin is shown (all of it strobes) */
function ballAt(S, Cs) { return place(Cs, S.u, S.a, S.n, T.h0 + Math.max(0, S.w)); }
/* the ball's mesh: an icosahedron divided twice, as the game's sphere */
function ico(sub) { var t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]],
    F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]],
    nm = function (q) { var l = Math.hypot(q[0], q[1], q[2]); return [q[0] / l, q[1] / l, q[2] / l]; }, i;
  V = V.map(nm);
  for (i = 0; i < sub; i++) { var mid = {}, F2 = [], m = function (a, b) { var k = a < b ? a + '_' + b : b + '_' + a; if (mid[k] == null) { V.push(nm([V[a][0] + V[b][0], V[a][1] + V[b][1], V[a][2] + V[b][2]])); mid[k] = V.length - 1; } return mid[k]; };
    F.forEach(function (f) { var a = m(f[0], f[1]), b = m(f[1], f[2]), c = m(f[2], f[0]); F2.push([f[0], a, c], [f[1], b, a], [f[2], c, b], [a, b, c]); }); F = F2; }
  var E = {}; F.forEach(function (f) { [[f[0], f[1]], [f[1], f[2]], [f[2], f[0]]].forEach(function (e) { E[e[0] < e[1] ? e[0] + '_' + e[1] : e[1] + '_' + e[0]] = e; }); });
  return { V: V, F: F, E: Object.keys(E).map(function (k) { return E[k]; }) }; }
/* each step: the ball turns as far as it has rolled (along, and across), and the eye comes round after it */
function roll(S, Cs, dt) {
  if (S.t < BALL.t || BALL.ca == null) { BALL.M = [1, 0, 0, 0, 1, 0, 0, 0, 1]; BALL.ca = S.a; BALL.n = S.n; } BALL.t = S.t;
  if (BALL.n !== S.n) { BALL.ca = O.remap(BALL.ca, BALL.n, S.n); BALL.n = S.n; }   /* through a portal the eye's place is told again in the new frame */
  var fr = O.frameNear(Cs, S.u), CS = O.shape(S.n).C, d = fr.n === S.n ? O.delta(fr.pr, BALL.ca, S.a) : O.arc(BALL.ca, S.a, CS);
  BALL.ca = O.mod(BALL.ca + d * (1 - Math.exp(-CHASE.ease * dt)), CS);
  var rt = tan(S.n, Math.floor(O.mod(S.a, CS) / T.LW)), k = CHASE.turn / T.rb, w = [S.sv * dt * k, -rt[1] * S.v * dt * k, -rt[2] * S.v * dt * k], an = Math.hypot(w[0], w[1], w[2]); if (an < 1e-9) return;
  var x = w[0] / an, y = w[1] / an, z = w[2] / an, c = Math.cos(an), s2 = Math.sin(an), C1 = 1 - c, R = [c + x * x * C1, x * y * C1 - z * s2, x * z * C1 + y * s2, y * x * C1 + z * s2, c + y * y * C1, y * z * C1 - x * s2, z * x * C1 - y * s2, z * y * C1 + x * s2, c + z * z * C1], M = BALL.M, Nw = [], i, j;
  for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) Nw[i * 3 + j] = R[i * 3] * M[j] + R[i * 3 + 1] * M[3 + j] + R[i * 3 + 2] * M[6 + j];
  BALL.M = Nw;
}
/* the ball's triangles now: its body, the ribbons of its mesh, the ring under it on the floor */
function ballGeo(S, Cs) {
  var G = BALL.geo; if (!G) { var I = ico(2); G = BALL.geo = { I: I, body: new Float32Array(I.F.length * 9), rib: new Float32Array(I.E.length * 18), sh: new Float32Array(16 * 18), P: [] }; }
  var I2 = G.I, M = BALL.M, c = ballAt(S, Cs), r = T.rb, P = G.P, i, n = 0, q;
  for (i = 0; i < I2.V.length; i++) { q = I2.V[i]; P[i] = [M[0] * q[0] + M[1] * q[1] + M[2] * q[2], M[3] * q[0] + M[4] * q[1] + M[5] * q[2], M[6] * q[0] + M[7] * q[1] + M[8] * q[2]]; }
  for (i = 0; i < I2.F.length; i++) { var f = I2.F[i], j; for (j = 0; j < 3; j++) { q = P[f[j]]; G.body[n++] = c[0] + q[0] * r; G.body[n++] = c[1] + q[1] * r; G.body[n++] = c[2] + q[2] * r; } }
  n = 0; var r2 = r * 1.012, hw = 0.019 * r;
  for (i = 0; i < I2.E.length; i++) { var A = P[I2.E[i][0]], B = P[I2.E[i][1]], d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], mx = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2],
      sx = d[1] * mx[2] - d[2] * mx[1], sy = d[2] * mx[0] - d[0] * mx[2], sz = d[0] * mx[1] - d[1] * mx[0], sl = Math.hypot(sx, sy, sz) || 1; sx *= hw / sl; sy *= hw / sl; sz *= hw / sl;
    var v = [[A, -1], [B, -1], [B, 1], [A, -1], [B, 1], [A, 1]], k; for (k = 0; k < 6; k++) { q = v[k][0]; var sg = v[k][1]; G.rib[n++] = c[0] + q[0] * r2 + sx * sg; G.rib[n++] = c[1] + q[1] * r2 + sy * sg; G.rib[n++] = c[2] + q[2] * r2 + sz * sg; } }
  /* under it, a thin ring of ink on the floor (as the game's landing rings; a grey shadow was not the game's line
     style): smaller as it leaves the floor, none where there is no floor */
  n = 0; var fr = O.frameAt(Cs, S.u), rs = T.rb * Math.max(0.35, 1 - Math.max(0, S.w) * 0.9), x0 = S.a / T.LW;
  if (!fr || fr.n !== S.n || !O.onFloor(fr.pr, S.a)) rs = 0;
  else Cs.obs.forEach(function (o) { if (o.k === 'gap' && o.n === S.n && S.u > o.u0 - 0.2 && S.u < o.u1 + 0.2 && o.lanes.indexOf(Math.floor(x0) % fr.pr.length) >= 0) rs = 0; });
  var nS = S.n, sd = O.sideOf(nS, Math.floor(x0)), m = O.shape(nS).m, lo = sd * m + 0.001, hi = (sd + 1) * m - 0.001, ri = rs * 0.93,
    sp = function (an, rr) { return pt(nS, X0 + S.u + Math.cos(an) * rr, Math.max(lo, Math.min(hi, x0 + Math.sin(an) * rr / T.LW)), 0.015); };
  for (i = 0; i < 16; i++) { var a0 = TAU * i / 16, a1 = TAU * (i + 1) / 16, v4 = [sp(a0, ri), sp(a1, ri), sp(a1, rs), sp(a0, ri), sp(a1, rs), sp(a0, rs)], k4;
    for (k4 = 0; k4 < 6; k4++) { G.sh[n++] = v4[k4][0]; G.sh[n++] = v4[k4][1]; G.sh[n++] = v4[k4][2]; } }
  return G;
}
/* the eye: behind the ball and over it, coming round the frame after it, looking down the vortex past it */
function chaseIn(baseFov) { var t = function (d) { return Math.tan((d + CHASE.fov[0]) * Math.PI / 360); }; return Math.max(CHASE.least, 1 - CHASE.near * (1 - Math.min(1, t(CHASE.f0) / t(baseFov)))); }
function cam(S, Cs, baseFov, shake) {
  var cin = chaseIn(baseFov), ca = BALL.ca == null || BALL.n !== S.n ? S.a : BALL.ca, uc = S.u - CHASE.back * cin, up0 = upAt(Cs, uc, ca, S.n), ub = upAt(Cs, S.u, S.a, S.n), hop = Math.max(0, S.w),
    e = place(Cs, uc, ca, S.n, T.h0 + CHASE.up * Math.max(CHASE.leastUp, cin) + hop * 0.35), b = ballAt(S, Cs), k = Math.max(0, Math.min(1, (S.v - T.launch) / (T.cap - T.launch))),
    rt = [0, -up0[2], up0[1]], lean = (S.sv / T.side) * 0.06, cl = Math.cos(lean), sl = Math.sin(lean);
  if (shake) { e[1] += up0[1] * shake; e[2] += up0[2] * shake; }
  /* looks at a place on the floor ahead of the ball */
  var f = [b[0] + CHASE.ahead, b[1] + ub[1] * CHASE.over, b[2] + ub[2] * CHASE.over];
  return { e: e, f: f, u: [0, up0[1] * cl + rt[1] * sl, up0[2] * cl + rt[2] * sl], fov: baseFov + CHASE.fov[0] + (CHASE.fov[1] - CHASE.fov[0]) * Math.pow(k, 0.8), k: 0, orb: 1 };
}
/* the bend ahead: how far the tube swings aside (cubes for every cube ahead, squared), by where you are */
function bend(u) { var A = 0.0008; return [A * (Math.sin(u * 0.0031 + 1.3) + 0.6 * Math.sin(u * 0.0077)), A * (Math.cos(u * 0.0043) + 0.6 * Math.sin(u * 0.0091 + 2))]; }

/* ---- drawing, with the engine's own program */
function buf(gl, arr, dyn) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; }
function drawT(G, p, nb, cb, n, c3) { var gl = G.gl, L = G.loc; if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, p); gl.enableVertexAttribArray(L.p); gl.vertexAttribPointer(L.p, 3, gl.FLOAT, false, 0, 0);
  if (nb) { gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.enableVertexAttribArray(L.n); gl.vertexAttribPointer(L.n, 3, gl.FLOAT, false, 0, 0); gl.uniform1f(L.lit, 1); } else { gl.disableVertexAttribArray(L.n); gl.vertexAttrib3f(L.n, 0, 1, 0); gl.uniform1f(L.lit, 0); }
  if (cb) { gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.enableVertexAttribArray(L.c); gl.vertexAttribPointer(L.c, 3, gl.FLOAT, false, 0, 0); } else { gl.disableVertexAttribArray(L.c); gl.vertexAttrib3f(L.c, c3[0], c3[1], c3[2]); }
  gl.drawArrays(gl.TRIANGLES, 0, n); }
/* the ball's buffers, filled once a frame whichever pass comes first */
function ballUp(G, K, S) { var gl = G.gl; if (!K.bb) { K.bb = gl.createBuffer(); K.br = gl.createBuffer(); K.bs = gl.createBuffer(); } if (K.bt === S.t && K.bu === S.u) return; K.bt = S.t; K.bu = S.u; var Bg = ballGeo(S, K.Cs);
  gl.bindBuffer(gl.ARRAY_BUFFER, K.bb); gl.bufferData(gl.ARRAY_BUFFER, Bg.body, gl.DYNAMIC_DRAW); K.bn = Bg.body.length / 3;
  gl.bindBuffer(gl.ARRAY_BUFFER, K.br); gl.bufferData(gl.ARRAY_BUFFER, Bg.rib, gl.DYNAMIC_DRAW); K.rn = Bg.rib.length / 3;
  gl.bindBuffer(gl.ARRAY_BUFFER, K.bs); gl.bufferData(gl.ARRAY_BUFFER, Bg.sh, gl.DYNAMIC_DRAW); K.sn = Bg.sh.length / 3; }
function drop(G, K) { if (!K) return; var gl = G.gl, del = function (q) { ['p', 'cb', 'ib'].forEach(function (n) { if (q[n]) gl.deleteBuffer(q[n]); }); }; K.segs.forEach(del); K.dyn.forEach(del); ['mk', 'bb', 'br', 'bs', 'fx'].forEach(function (n) { if (K[n]) gl.deleteBuffer(K[n]); }); G.orbK = null; }
function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }

/* a: {G, P, S, Cs, id (the pass of numbers), faceOn, faceOff, sky, bg, line} */
function draw(a) {
  var G = a.G, gl = G.gl, L = G.loc, S = a.S, Cs = a.Cs, key = Cs.seed + '|' + a.bg.join(',') + '|' + a.line.join(','), K = G.orbK, s, i;
  if (!K || K.key !== key) { drop(G, K); K = G.orbK = { key: key, segs: new Map(), dyn: new Map(), mk: gl.createBuffer(), mka: new Float32Array(60 * 12 * 18), grey: a.bg, tile: a.bg/* THE LINE STYLE (owner, 2026-11-20, of grey obstacles, two-tone tiles and a grey shadow: "don't have shade objects", "needs to be in the line style of labrynth"): every face the page colour, every edge an ink line */ }; }
  K.Cs = Cs;
  var s0 = Math.floor((S.u - 20) / T.SEG), s1 = Math.floor((S.u + T.view) / T.SEG), made = 0;
  if (!a.id) {
    K.segs.forEach(function (q, k) { if (k < s0 - 1 || k > s1 + 2) { ['p', 'cb', 'ib'].forEach(function (n) { gl.deleteBuffer(q[n]); }); K.segs.delete(k); } });
    K.dyn.forEach(function (q, k) { if (q.o.u1 < S.u - 30 || q.o.u0 > S.u + T.view + 80) { ['p', 'cb', 'ib'].forEach(function (n) { gl.deleteBuffer(q[n]); }); K.dyn.delete(k); } });
    for (s = s0; s <= s1; s++) if (!K.segs.has(s) && (made++ < 3 || K.segs.size < 4)) { var D = buildSeg(Cs, s, a.bg); K.segs.set(s, { p: buf(gl, D.pos), cb: buf(gl, D.col), ib: buf(gl, D.idc), n: D.pos.length / 3 }); }
    /* what turns: made once, turned every frame */
    Cs.obs.forEach(function (o) { if (!o.w || o.u0 > S.u + T.view || o.u1 < S.u - 20 || K.dyn.has(o.id)) return; var B = obstacleGeo(o, a.bg);
      K.dyn.set(o.id, { o: o, B: B, p: gl.createBuffer(), cb: buf(gl, new Float32Array(B.col)), ib: buf(gl, new Float32Array(B.idc)), n: B.pos.length / 3 }); });
    K.dyn.forEach(function (q) { var r = turned(q.B, q.o.w * S.t + (q.o.ph || 0), 0); gl.bindBuffer(gl.ARRAY_BUFFER, q.p); gl.bufferData(gl.ARRAY_BUFFER, r.pos, gl.DYNAMIC_DRAW); });
  }
  if (a.id) {
    /* THE FAR INK: the distance each pixel carries (the engine's DZ, in the alpha) spans the whole view here, not the
       building's 64 cubes, so edge() below knows how far every line is. Put back as it was after */
    var bl = gl.isEnabled(gl.BLEND); if (bl) gl.disable(gl.BLEND); if (L.DZ && !INK.off) gl.uniform1f(L.DZ, 1 / INK.dz);
    K.segs.forEach(function (q, k) { gl.uniform3f(L.T, X0 + k * T.SEG, 0, 0); drawT(G, q.p, null, q.ib, q.n); });
    K.dyn.forEach(function (q) { gl.uniform3f(L.T, X0 + q.o.u0, 0, 0); drawT(G, q.p, null, q.ib, q.n); });
    gl.uniform3f(L.T, 0, 0, 0);
    ballUp(G, K, S); drawT(G, K.bb, null, null, K.bn, [90 / 255, 0, 0]);   /* the ball has a number of its own: the lines stop at it */
    if (L.DZ) gl.uniform1f(L.DZ, a.dz ? 1 / a.dz : 0); if (bl) gl.enable(gl.BLEND);
    return;
  }
  /* the picture. COMPLETELY FLAT (owner, 2026-11-20: "make the tube completely flat, no tones"): every face the page
     colour as it is, drawn without a light and without the engine's face tones (no normals are handed over), so only
     the ink lines draw the tube. It goes into the sky over its last 40 cubes only, where it would otherwise end in a cut */
  /* NO TONES, IN THE GREY THEME TOO (2026-11-21): the engine gives anything drawn in the page colour, without a light and
     within a hair of a whole cube's height the grey of the building's floor there (its lifts' plates and pads lie on floors).
     Orbit's sides cross whole heights all the way along, and each crossing drew a dark hairline down the wall. The floor
     map is switched off for what Orbit draws; the engine sets it again with the next frame's building */
  if (G.gyU && G.gyU.FMS) gl.uniform3f(G.gyU.FMS, 0, 0, 0);
  gl.uniform3f(L.F, a.sky[0], a.sky[1], a.sky[2]); gl.uniform2f(L.FR, T.view - 46, T.view - 6); gl.uniform1f(L.FM, 1);
  K.segs.forEach(function (q, k) { gl.uniform3f(L.T, X0 + k * T.SEG, 0, 0); drawT(G, q.p, null, q.cb, q.n); });
  K.dyn.forEach(function (q) { gl.uniform3f(L.T, X0 + q.o.u0, 0, 0); drawT(G, q.p, null, q.cb, q.n); });
  gl.uniform3f(L.T, 0, 0, 0);
  var n = marksGeo(Cs, S, K.mka); if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, K.mk); gl.bufferData(gl.ARRAY_BUFFER, K.mka.subarray(0, n), gl.DYNAMIC_DRAW); drawT(G, K.mk, null, null, n / 3, a.line); }
  /* WHAT HAPPENED: the thing hit, inverted (its faces in ink, a hair nearer than the faces they cover), and the bursts */
  if (FX.hit && S.t > FX.hit.until) FX.hit = null;
  if (FX.hit || FX.bursts.length) { if (!K.fx) { K.fx = gl.createBuffer(); K.fxa = new Float32Array(6 * 8 * 18); }
    gl.uniform2f(L.FR, 1000, 2000);
    if (FX.hit) { var hg = hitGeo(FX.hit.h, S.t); gl.bindBuffer(gl.ARRAY_BUFFER, K.fx); gl.bufferData(gl.ARRAY_BUFFER, hg, gl.DYNAMIC_DRAW); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); drawT(G, K.fx, null, null, hg.length / 3, a.line); gl.disable(gl.POLYGON_OFFSET_FILL); }
    var bn = burstGeo(S, Cs, K.fxa); if (bn) { gl.bindBuffer(gl.ARRAY_BUFFER, K.fx); gl.bufferData(gl.ARRAY_BUFFER, K.fxa.subarray(0, bn), gl.DYNAMIC_DRAW); drawT(G, K.fx, null, null, bn / 3, a.line); }
    gl.uniform2f(L.FR, T.view - 46, T.view - 6); }
  /* the ball: its shadow on the lining, its body in the ink, its mesh in the page colour (as the game's sphere) */
  ballUp(G, K, S); gl.uniform2f(L.FR, 1000, 2000);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); drawT(G, K.bs, null, null, K.sn, a.line); gl.disable(gl.POLYGON_OFFSET_FILL);
  drawT(G, K.bb, null, null, K.bn, a.line); drawT(G, K.br, null, null, K.rn, a.bg);
  gl.uniform3f(L.F, a.bg[0], a.bg[1], a.bg[2]); gl.uniform2f(L.FR, 6, 28); gl.uniform1f(L.FM, 0.85);
}

/* ---- THE FAR INK (2026-11-21). The engine finds the building's lines in a picture of numbers and fades every one of
   them by distance: full at 4 cubes, an eighth by 26 (GM_INK.fade), and its distances stop at 64 (GM_INK.dz). That is
   right for a room and wrong for a runner: at 14 cubes a second a gate was clear ink for under two seconds. Orbit finds
   its lines with a program of its own, by the same rules (a line where two numbers meet; an edge against something
   farther off drawn on both sides, a fold on one; pinholes drawn as nothing), and with three kinds of line told apart
   by the numbers either side:
     an OUTLINE  (anything against anything that is not floor against floor: a gate, a block, a kerb, the lip of a gap,
                  a floor's edge against the stars, a hoop, the frame, the ball) is full ink to out[0] cubes, thinned to
                  out[2] by out[1], so a thing 60 cubes off is drawn as it is at 6;
     a LANE line (two tiles of different lanes) thins sooner: the lanes still run to the vanishing point, quieter;
     a CROSS line (two tiles of one lane: the floor's two-cube joints) is gone by cross[1]. They are what would make a
                  moire: their spacing on the glass falls with the square of the distance (under a pixel by 60 cubes).
   Everything is gone by end[1], where the faces themselves have gone into the sky. Distances in cubes.
   The page calls edge() in the engine's own line pass, just before its one draw; outside Orbit nothing calls it. */
/* off: true draws a frame the engine's way (its own fade), to compare one frame both ways */
var INK = { off: false, dz: 256, sil: [1.2 / 255, 0.1], out: [70, 170, 0.5], lane: [22, 80, 0.28], cross: [9, 34, 0], end: [186, 226] };
var EDGE_V = 'attribute vec2 q;varying vec2 uv;void main(){uv=q*0.5+0.5;gl_Position=vec4(q,0.0,1.0);}';
var EDGE_F = 'precision mediump float;uniform sampler2D T;uniform vec2 PX;uniform vec3 K;uniform vec2 W;uniform vec3 FO;uniform vec3 FL;uniform vec3 FX;uniform vec2 FE;uniform vec4 Q;varying vec2 uv;' +
  'float ne(vec3 a,vec3 b){return step(0.002,distance(a,b));}' +
  'float dp(vec4 t){return dot(t.rgb,vec3(1.0))<0.002?1.0:t.a;}' +                     /* the background is far */
  'float sj(float a,float b){return step(W.x+W.y*min(a,b),abs(a-b));}' +               /* a jump in depth: a silhouette */
  'float tl(vec3 c){float r=floor(c.r*255.0+0.5);return(c.g+c.b<0.002&&r>99.5&&r<163.5)?r-100.0:-1.0;}' +   /* a floor tile: its lane, and 32 more on every other tile along */
  'float fa(vec3 f,float z){return 1.0-clamp((z-f.x)/(f.y-f.x),0.0,1.0)*(1.0-f.z);}' +
  'float kd(float a,float b,float s,float z){if(s>0.5||a<0.0||b<0.0)return fa(FO,z);return abs(mod(a,32.0)-mod(b,32.0))<0.5?fa(FX,z):fa(FL,z);}' +
  'float edgeA(vec2 u0){vec4 C=texture2D(T,u0);vec2 dx=vec2(PX.x,0.0),dy=vec2(0.0,PX.y);vec4 l=texture2D(T,u0-dx),r=texture2D(T,u0+dx),d=texture2D(T,u0-dy),u=texture2D(T,u0+dy);vec3 c=C.rgb;' +
  'float dc=dp(C),zl=dp(l),zr=dp(r),zd=dp(d),zu=dp(u);' +
  'float el=ne(c,l.rgb)*ne(c,texture2D(T,u0-2.0*dx).rgb),er=ne(c,r.rgb)*ne(c,texture2D(T,u0+2.0*dx).rgb),ed=ne(c,d.rgb)*ne(c,texture2D(T,u0-2.0*dy).rgb),eu=ne(c,u.rgb)*ne(c,texture2D(T,u0+2.0*dy).rgb);' +
  'float sl=sj(dc,zl),sr=sj(dc,zr),sd=sj(dc,zd),su=sj(dc,zu);float tc=tl(c);float z=min(dc,min(min(zl,zr),min(zd,zu)));' +
  'float a=max(max(el*kd(tc,tl(l.rgb),sl,z),er*sr*kd(tc,tl(r.rgb),sr,z)),max(ed*kd(tc,tl(d.rgb),sd,z),eu*su*kd(tc,tl(u.rgb),su,z)));' +
  'float hole=ne(c,l.rgb)*ne(c,r.rgb)*ne(c,d.rgb)*ne(c,u.rgb)*(1.0-ne(l.rgb,r.rgb))*(1.0-ne(d.rgb,u.rgb));' +
  'return min(a,1.0)*(1.0-hole)*(1.0-clamp((z-FE.x)/(FE.y-FE.x),0.0,1.0));}' +
  '\n#ifdef AA\nvoid main(){gl_FragColor=vec4(K,0.25*(edgeA(uv+Q.xy)+edgeA(uv+Q.zy)+edgeA(uv+Q.xw)+edgeA(uv+Q.zw)));}\n#else\nvoid main(){gl_FragColor=vec4(K,edgeA(uv));}\n#endif\n';
function edgeProg(G, aa) {
  var k = aa ? 'orbEA' : 'orbEP'; if (G[k] !== undefined) return G[k]; G[k] = null;
  var gl = G.gl, mk = function (t, s) { var q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q) || 'compile'); return q; };
  try { var pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, EDGE_V)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, (aa ? '#define AA 1\n' : '') + EDGE_F));
    gl.bindAttribLocation(pr, Math.max(0, G.el.q), 'q');   /* the engine's own slot: its draw serves this program */
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link');
    var u = {}; ['T', 'PX', 'K', 'W', 'FO', 'FL', 'FX', 'FE', 'Q'].forEach(function (n) { u[n] = gl.getUniformLocation(pr, n); }); G[k] = { pr: pr, u: u };
  } catch (e) { try { console.warn('Orbit ink: ' + e.message); } catch (_) {} }   /* the engine's lines stay, as they were */
  return G[k];
}
/* a: {G, w, h (the picture's size), ew (a line's width in pixels), aa (the numbers were drawn at twice the size), line} */
function edge(a) {
  var G = a.G, gl = G.gl, E = INK.off ? null : edgeProg(G, !!a.aa); if (!E) return false; var u = E.u, z = INK.dz, I = INK;
  gl.useProgram(E.pr); gl.uniform1i(u.T, 0); gl.uniform2f(u.PX, a.ew / a.w, a.ew / a.h); gl.uniform3f(u.K, a.line[0], a.line[1], a.line[2]);
  if (a.aa) gl.uniform4f(u.Q, -.25 / a.w, -.25 / a.h, .25 / a.w, .25 / a.h);
  gl.uniform2f(u.W, I.sil[0], I.sil[1]); gl.uniform3f(u.FO, I.out[0] / z, I.out[1] / z, I.out[2]); gl.uniform3f(u.FL, I.lane[0] / z, I.lane[1] / z, I.lane[2]); gl.uniform3f(u.FX, I.cross[0] / z, I.cross[1] / z, I.cross[2]); gl.uniform2f(u.FE, I.end[0] / z, I.end[1] / z);
  return true;
}

/* ---- on the glass: the distance, the ball and its ring, the name of the ring of the vortex you are in.
   THE CHAIN ON THE GLASS (2026-11-21): under the distance, the score, the multiplier and the chain's pips. The
   multiplier is an inverted label (a solid plate, its figures cut out of it) once it is over one, an outline while it
   is one; it swells for a moment when it rises. The pips are the marks toward its next step. Under them the bests:
   the longest run and the highest score, and the day's name on the daily course. White on the glass, differenced
   against the picture, as the rest of it: no colour. */
var H = null, ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
var CSS = '#orbHud,#orbRing,#orbZone,#orbFlash{position:absolute;pointer-events:none;opacity:0;transition:opacity .5s}' +
  '#orbHud,#orbZone{font-family:Bahnschrift,"DIN Alternate","DIN 2014","Barlow Semi Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif}' +   /* the game's own face (its menus' and its HUD's): the glass was in the system's until 2026-11-21 */
  '#pov.orbRun #orbHud,#pov.orbRun #orbRing{opacity:1}#pov.orbRun #gmHud,#pov.orbRun #povCross,#pov.orbRun #povHelp{display:none!important}' +
  '#orbHud{left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translateX(-50%);text-align:center;color:#fff;mix-blend-mode:difference;font-variant-numeric:tabular-nums;line-height:1}' +
  '#orbDist{font-size:44px;font-weight:700;letter-spacing:.02em}#orbBest{font-size:11px;letter-spacing:.22em;text-transform:uppercase;margin-top:6px;opacity:.75}' +
  '#orbRow{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:9px;white-space:nowrap}#orbScore{font-size:18px;font-weight:600;letter-spacing:.05em}#orbScore:before{content:"Score";font-size:10px;font-weight:500;letter-spacing:.22em;text-transform:uppercase;opacity:.75;margin-right:9px}' +
  '#orbMult{font-size:15px;font-weight:700;letter-spacing:.03em;line-height:1;background:#fff;color:#000;padding:4px 7px 3px;min-width:2.3em;box-sizing:border-box;transition:transform .2s cubic-bezier(.2,1.7,.4,1)}#orbMult.orbM1{background:none;color:#fff;box-shadow:inset 0 0 0 1.5px #fff;opacity:.6}#orbMult.orbUp{transform:scale(1.4)}' +
  '#orbPips{display:inline-flex;gap:3px}#orbPips i{display:block;width:7px;height:7px;box-shadow:inset 0 0 0 1.5px #fff}#orbPips i.orbOn{background:#fff}' +
  '@media (max-width:560px){#orbScore{font-size:15px}#orbMult{font-size:13px}}@media (prefers-reduced-motion:reduce){#orbMult{transition:none}#orbMult.orbUp{transform:none}}' +
  '#orbRing{left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));width:76px;height:76px;margin-left:-38px;mix-blend-mode:difference}' +
  '#orbRing svg{width:100%;height:100%;overflow:visible}#orbRing .orbR{transition:stroke-dashoffset .25s,opacity .3s}' +
  '#orbZone{left:50%;top:26%;transform:translateX(-50%);color:#fff;mix-blend-mode:difference;font-size:13px;letter-spacing:.5em;text-transform:uppercase;font-weight:600;white-space:nowrap;transition:opacity .7s}#orbZone.orbOn{opacity:.9}' +
  '#orbFlash{inset:0;background:#fff;mix-blend-mode:difference}#orbFlash.orbOn{animation:orbFl .32s ease-out}@keyframes orbFl{0%{opacity:.55}100%{opacity:0}}' +
  '@media (max-width:560px){#orbDist{font-size:32px}#orbRing{width:60px;height:60px;margin-left:-30px}}@media (prefers-reduced-motion:reduce){#orbFlash.orbOn{animation:none}}';
function hudOn(parent) {
  if (typeof document === 'undefined') return;
  if (!H) { var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); H = {};
    var mk = function (tag, id, html) { var e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; e.setAttribute('aria-hidden', 'true'); return e; };
    H.flash = mk('div', 'orbFlash'); H.hud = mk('div', 'orbHud', '<div id="orbDist">0</div><div id="orbRow"><span id="orbScore">0</span><b id="orbMult" class="orbM1">\u00d71</b><span id="orbPips"></span></div><div id="orbBest"></div>'); H.zone = mk('div', 'orbZone');
    H.ring = mk('div', 'orbRing', '<svg viewBox="-38 -38 76 76"><ellipse class="orbR" cx="0" cy="0" rx="30" ry="11" transform="rotate(-24)" fill="none" stroke="#fff" stroke-width="3" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0"/><circle cx="0" cy="0" r="10" fill="#fff"/></svg>'); }
  if (H.hud.parentNode !== parent) [H.flash, H.hud, H.zone, H.ring].forEach(function (e) { parent.appendChild(e); });
  H.dist = H.hud.firstChild; H.best = H.hud.lastChild; H.score = H.hud.querySelector('#orbScore'); H.mult = H.hud.querySelector('#orbMult'); H.pips = H.hud.querySelector('#orbPips'); H.lsc = ''; H.lm = 1; H.lp = -1; H.lb = null;
  if (H.pips && H.pips.childNodes.length !== T.chain.step) { H.pips.innerHTML = ''; for (var pi = 0; pi < T.chain.step; pi++) H.pips.appendChild(document.createElement('i')); }
  if (H.mult) { H.mult.textContent = '\u00d71'; H.mult.className = 'orbM1'; } H.arc = H.ring.querySelector('.orbR'); H.zoneN = -1; H.last = '';
}
function hudOff() { if (typeof document === 'undefined') return; var p = document.getElementById('pov'); if (p) p.classList.remove('orbRun'); }
/* a number for the glass: thousands apart by a thin space */
function num(n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009'); }
var MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dayName(day) { var p = String(day || '').split('-'); return p.length === 3 ? (+p[2]) + ' ' + (MONTH[+p[1] - 1] || '') : ''; }
/* what the line of bests says. rec: {dist, score} as kept; day: the daily course's day, or null */
function bestLine(S, rec, day) { var d = Math.max((rec && rec.dist) || 0, S ? S.u : 0), sc = Math.max((rec && rec.score) || 0, S ? S.score || 0 : 0), had = rec && (rec.dist > 0 || rec.score > 0);
  return (day ? 'Daily ' + dayName(day) + (had ? ' \u00b7 ' : '') : '') + (had ? 'Best ' + num(d) + ' \u00b7 ' + num(sc) : ''); }
/* rec: {dist, score} (or, as it was, the best distance alone); day: the daily course's day */
function hud(S, rec, day) { if (typeof rec === 'number') rec = { dist: rec, score: 0 };
  if (!H) return; var d = String(Math.floor(S.u)), z = Math.floor(S.u / T.zone);
  if (d !== H.last) { H.last = d; H.dist.textContent = d; }
  var bt = bestLine(S, rec, day); if (bt !== H.lb) { H.lb = bt; H.best.textContent = bt; }
  if (H.score) { var sc = num(S.score || 0); if (sc !== H.lsc) { H.lsc = sc; H.score.textContent = sc; }
    var m = S.mult || 1; if (m !== H.lm) { H.mult.textContent = '\u00d7' + m; H.mult.classList.toggle('orbM1', m === 1); if (m > H.lm) { H.mult.classList.add('orbUp'); clearTimeout(H.mt); H.mt = setTimeout(function () { H.mult.classList.remove('orbUp'); }, 160); } else H.mult.classList.remove('orbUp'); H.lm = m; }
    var p = O.chainPips(S.chain, S.hoopN); if (p !== H.lp) { H.lp = p; for (var i2 = 0; i2 < H.pips.childNodes.length; i2++) H.pips.childNodes[i2].className = i2 < p ? 'orbOn' : ''; } }
  var k = S.ring ? 1 : S.fill / T.refill, off = String(Math.round((1 - k) * 100)); if (H.arc.getAttribute('stroke-dashoffset') !== off) { H.arc.setAttribute('stroke-dashoffset', off); H.arc.style.opacity = S.ring ? 1 : 0.6; }
  if (z !== H.zoneN) { H.zoneN = z; if (z > 0) { H.zone.textContent = 'Ring ' + (ROMAN[z] || z + 1); H.zone.classList.add('orbOn'); clearTimeout(H.zt); H.zt = setTimeout(function () { H.zone.classList.remove('orbOn'); }, 2400); } }
}
function flash() { if (!H) return; H.flash.classList.remove('orbOn'); void H.flash.offsetWidth; H.flash.classList.add('orbOn'); }
root.CMSOrbitView = { TRIM: TRIM, edgeP: edgeP, X0: X0, pt: pt, buildSeg: buildSeg, obstacleGeo: obstacleGeo, turned: turned, marksGeo: marksGeo, place: place, upAt: upAt, cam: cam, chaseIn: chaseIn, roll: roll, ballGeo: ballGeo, ballAt: ballAt, CHASE: CHASE, bend: bend, draw: draw, drop: drop, hudOn: hudOn, hudOff: hudOff, hud: hud, num: num, dayName: dayName, bestLine: bestLine, flash: flash, edge: edge, INK: INK, FX: FX, fxReset: fxReset, burst: burst, hitShow: hitShow, burstGeo: burstGeo, hitGeo: hitGeo };
})(typeof window !== 'undefined' ? window : globalThis);
