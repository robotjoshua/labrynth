/* THE FARMHOUSE (2026-11-26). Owner: "The room is going to be turned into a house, like a typical farmhouse. The windows
   will be mirrors so you can't see outside, and that is where you learn how to use the ball ... It's kind of like the
   tutorial for the beginning of the game." Then, of the plans: two storeys, the centre hall (a stair hall up the middle,
   two rooms either side on both floors), mirror windows that reflect the room, the ball's-hole doors, and "Everything
   needs the same level of detail as the door. Kitchen. Furniture. A livable house".

   This file only makes the house: its drawing (one mesh, every part with its own id so the page can draw the 1 px
   outlines where parts meet, as the game does), the boxes the walker stands on and bumps into, the mirrors, the doors
   (their leaves are drawn apart so they can swing), the lamps and the rooms. It knows nothing of the game; the page
   app/farmhouse.html walks it. Units are the first room's own (GM_ROOM): a door is .7 high, a ceiling .9, the eye .57,
   so one unit is about three metres. x runs east, y runs back from the front door (the walk is at y < 0), z is up.

   THE KIT is the door's (gmRoomMk in index.html), made general: boxes, a turned part about any axis from a profile (its
   section a circle or a rounded rectangle, so the same call makes a baluster, a bowl, a cushion or a tub), a tube swept
   along a path, a raised plate with a bevel or a cushioned edge, and a two-sided sheet for cloth. A curved surface is one
   smooth group (no facet lines); flat caps meet it with a crease, so they get a line, as in the game. */
(function (root) {
  'use strict';
  var PI = Math.PI, TAU = PI * 2;
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function ma(p, u, s) { return [p[0] + u[0] * s, p[1] + u[1] * s, p[2] + u[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cr(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function nz(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function perp(a) { return nz(cr(a, Math.abs(a[2]) < .9 ? [0, 0, 1] : [1, 0, 0])); }
  function rng(s) { s = s || 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  /* the materials: the page gives each its grey in both themes */
  var M = { floor: 0, wall: 1, ceil: 2, trim: 3, wood: 4, dark: 5, iron: 6, cloth: 7, cloth2: 8, china: 9, glass: 10, ink: 11, bulb: 12, ball: 13, stone: 14, brass: 15, paper: 16, hole: 17 };

  function Kit() { this.P = []; this.N = []; this.A = []; this.S = []; this.id = 0; this.m = M.wall; this.lock = 0; this.sgN = 0; this.sg = 0; this.T = null; this.stack = []; this.solids = []; }
  var K = Kit.prototype;
  /* a new part (its own outline), unless a group holds one */
  K.part = function (m) { if (m != null) this.m = m; if (!this.lock) this.id++; return this; };
  K.group = function (m, fn) { this.part(m); this.lock++; fn(); this.lock--; return this; };
  /* place what follows at o, turned by yaw (radians) about z */
  K.at = function (x, y, z, yaw, fn) { var o = this.T; this.stack.push(o); var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
    this.T = o ? { o: o.p([x, y, z]), c: o.c * c - o.s * s, s: o.s * c + o.c * s } : { o: [x, y, z], c: c, s: s };
    var t = this.T; t.p = function (p) { return [t.o[0] + p[0] * t.c - p[1] * t.s, t.o[1] + p[0] * t.s + p[1] * t.c, t.o[2] + p[2]]; };
    t.d = function (d) { return [d[0] * t.c - d[1] * t.s, d[0] * t.s + d[1] * t.c, d[2]]; };
    fn(); this.T = this.stack.pop(); return this; };
  K.tp = function (p) { return this.T ? this.T.p(p) : p; };
  K.tri = function (a, b, c, h) { var n = cr(sub(b, a), sub(c, a)); if (dot(n, h) < 0) { var t = b; b = c; c = t; n = mul(n, -1); }
    a = this.tp(a); b = this.tp(b); c = this.tp(c); n = this.T ? this.T.d(n) : n;
    this.P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); this.N.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    this.A.push(this.m, this.id, this.m, this.id, this.m, this.id); this.S.push(this.sg); };
  K.quad = function (a, b, c, d, h) { this.tri(a, b, c, h); this.tri(a, c, d, h); };
  /* a solid the walker meets (an axis box in the house's terms; turns of a quarter only) */
  K.solid = function (x0, y0, z0, x1, y1, z1, tag) { var a = this.tp([x0, y0, z0]), b = this.tp([x1, y1, z1]);
    this.solids.push({ x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), z0: Math.min(a[2], b[2]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]), z1: Math.max(a[2], b[2]), tag: tag || '' }); };
  K.box = function (x0, y0, z0, x1, y1, z1, m, skip, solid) { this.part(m); skip = skip || '';
    if (skip.indexOf('t') < 0) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    if (skip.indexOf('b') < 0) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]);
    if (skip.indexOf('s') < 0) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
    if (skip.indexOf('n') < 0) this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]);
    if (skip.indexOf('w') < 0) this.quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0]);
    if (skip.indexOf('e') < 0) this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]);
    if (solid) this.solid(x0, y0, z0, x1, y1, z1, solid === 1 ? '' : solid); return this; };
  /* a box on unit axes A, B, C with half sizes round c */
  K.obox = function (c, A, B, C, ha, hb, hc, m) { this.part(m); var k = function (s, t, u) { return [c[0] + A[0] * ha * s + B[0] * hb * t + C[0] * hc * u, c[1] + A[1] * ha * s + B[1] * hb * t + C[1] * hc * u, c[2] + A[2] * ha * s + B[2] * hb * t + C[2] * hc * u]; };
    var s = this; [[A, 0], [B, 1], [C, 2]].forEach(function (e) { [-1, 1].forEach(function (g) { var f = function (i, j) { var q = [0, 0, 0]; q[e[1]] = g; q[(e[1] + 1) % 3] = i; q[(e[1] + 2) % 3] = j; return k(q[0], q[1], q[2]); };
      s.quad(f(-1, -1), f(1, -1), f(1, 1), f(-1, 1), mul(e[0], g)); }); }); return this; };
  /* a bar from a to b, square section w by h (h along up, or z) */
  K.bar = function (a, b, w, h, m, up) { var A = nz(sub(b, a)), C = up ? nz(up) : perp(A), B = nz(cr(C, A)); C = nz(cr(A, B));
    return this.obox(mul(add(a, b), .5), A, B, C, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2, w / 2, h / 2, m); };
  /* THE TURNED PART: a profile [rho, z] about the axis N at o; the section is a circle of radius rho, or a rounded
     rectangle (sh: {hw, hh, r}) grown by rho. The profile runs with the solid on the axis side (bottom to top round the
     outside), so its outward normal is (dz, -drho). c0, c1: close the first or last section with a flat cap facing -N or +N
     (1), the other way (-1), or not (0) */
  K.revolve = function (o, U, V, Nx, prof, n, m, c0, c1, sh) { this.part(m); var s = this, i, j, rings = [], dirs = [];
    var ring = function (rho) { var pts = [], k, q;
      if (!sh) { for (k = 0; k < n; k++) { var a = k / n * TAU; pts.push([Math.cos(a) * rho, Math.sin(a) * rho]); } return pts; }
      var hw = Math.max(1e-4, sh.hw + rho), hh = Math.max(1e-4, sh.hh + rho), r = Math.max(1e-4, Math.min(Math.min(hw, hh) - 1e-5, sh.r + rho)), nc = Math.max(2, n >> 2),
        cs = [[hw - r, hh - r], [-hw + r, hh - r], [-hw + r, -hh + r], [hw - r, -hh + r]];
      for (k = 0; k < 4; k++) for (q = 0; q < nc; q++) { var b = (k + q / (nc - 1)) * PI / 2; pts.push([cs[k][0] + Math.cos(b) * r, cs[k][1] + Math.sin(b) * r]); } return pts; };
    var P3 = function (p, z) { return [o[0] + U[0] * p[0] + V[0] * p[1] + Nx[0] * z, o[1] + U[1] * p[0] + V[1] * p[1] + Nx[1] * z, o[2] + U[2] * p[0] + V[2] * p[1] + Nx[2] * z]; };
    for (i = 0; i < prof.length; i++) { var r0 = ring(prof[i][0]), r1 = ring(prof[i][0] + 1e-3); rings.push(r0.map(function (p) { return P3(p, prof[i][1]); }));
      dirs.push(r0.map(function (p, k) { var d = [r1[k][0] - p[0], r1[k][1] - p[1]], l = Math.hypot(d[0], d[1]) || 1; return [d[0] / l, d[1] / l]; })); }
    var L = rings[0].length; this.sg = ++this.sgN;
    for (i = 0; i + 1 < rings.length; i++) { var dr = prof[i + 1][0] - prof[i][0], dz = prof[i + 1][1] - prof[i][1];
      if (Math.abs(dr) < 1e-9 && Math.abs(dz) < 1e-9) continue;
      for (j = 0; j < L; j++) { var k2 = (j + 1) % L, rd = dirs[i][j], rad = [U[0] * rd[0] + V[0] * rd[1], U[1] * rd[0] + V[1] * rd[1], U[2] * rd[0] + V[2] * rd[1]];
        s.quad(rings[i][j], rings[i][k2], rings[i + 1][k2], rings[i + 1][j], add(mul(rad, dz), mul(Nx, -dr))); } }
    this.sg = 0;
    var cap = function (ri, g) { var c = P3([0, 0], prof[ri][1]); for (j = 0; j < L; j++) s.tri(c, rings[ri][j], rings[ri][(j + 1) % L], mul(Nx, g)); };
    if (c0) cap(0, -c0); if (c1) cap(rings.length - 1, c1); return this; };
  K.frame = function (ax) { var N0 = nz(ax), U = perp(N0); return [U, nz(cr(N0, U)), N0]; };
  /* turned about an upright axis at (x, y) */
  K.lathe = function (x, y, prof, n, m, c0, c1) { return this.revolve([x, y, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], prof, n || 20, m, c0, c1); };
  K.cyl = function (a, ax, r, len, n, m, r2, c0, c1) { var F = this.frame(ax); return this.revolve(a, F[0], F[1], F[2], [[r, 0], [r2 == null ? r : r2, len]], n || 16, m, c0 == null ? 1 : c0, c1 == null ? 1 : c1); };
  K.rod = function (a, b, r, n, m) { var d = sub(b, a); return this.cyl(a, d, r, Math.hypot(d[0], d[1], d[2]), n || 10, m); };
  K.sphere = function (c, r, m, n) { n = n || 18; var p = [], k; for (k = 0; k <= n / 2; k++) { var t = k / (n / 2) * PI; p.push([Math.sin(t) * r, -Math.cos(t) * r]); }
    return this.revolve(c, [1, 0, 0], [0, 1, 0], [0, 0, 1], p, n, m, 0, 0); };
  /* a raised plate on a face: its back at c, standing along Nx by th, w along U, h along V, the edge bevelled (bev) or
     cushioned round (cu steps), corners round r. back: close its back too */
  K.plate = function (c, U, V, Nx, w, h, th, bev, r, m, cu, back) { var p = [[0, 0]];
    if (cu) { var bh = th * .7, f; for (f = 0; f <= cu; f++) { var a = f / cu * PI / 2; p.push([-bev * (1 - Math.cos(a)), th - bh + bh * Math.sin(a)]); } p[1][1] = th - bh; }
    else p.push([0, th - bev * .7], [-bev, th]);
    return this.revolve(c, U, V, Nx, p, 16, m, back ? 1 : 0, 1, { hw: w / 2, hh: h / 2, r: r }); };
  /* a pillow or a cushion: a rounded slab, round both sides */
  K.cushion = function (c, U, V, Nx, w, h, th, r, m) { var p = [], k, n = 6; for (k = 0; k <= n; k++) { var a = -PI / 2 + k / n * PI; p.push([-th * .45 * (1 - Math.cos(a)) - th * .05, th / 2 + Math.sin(a) * th / 2]); }
    return this.revolve(c, U, V, Nx, p, 20, m, 1, 1, { hw: w / 2, hh: h / 2, r: r }); };
  /* a tube along pts, radius r (a number or one per point), ends closed */
  K.sweep = function (pts, r, m, n, caps) { this.part(m); n = n || 10; var s = this, R = [], j, k, A = null, T0;
    for (j = 0; j < pts.length; j++) { var T = nz(sub(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(j - 1, 0)]));
      if (!A) A = perp(T); else { A = nz(sub(A, mul(T, dot(A, T)))); } var B = cr(T, A), rr = typeof r === 'number' ? r : r[j], q = [];
      for (k = 0; k < n; k++) { var a = k / n * TAU; q.push(ma(ma(pts[j], A, Math.cos(a) * rr), B, Math.sin(a) * rr)); } R.push(q); }
    this.sg = ++this.sgN;
    for (j = 0; j + 1 < R.length; j++) for (k = 0; k < n; k++) { var h = sub(add(R[j][k], R[j + 1][k]), add(pts[j], pts[j + 1])); s.quad(R[j][k], R[j][(k + 1) % n], R[j + 1][(k + 1) % n], R[j + 1][k], h); }
    this.sg = 0;
    if (caps !== 0) { [0, R.length - 1].forEach(function (e, w) { var h = nz(sub(pts[e], pts[w ? e - 1 : 1])); for (k = 0; k < n; k++) s.tri(pts[e], R[e][k], R[e][(k + 1) % n], h); }); }
    return this; };
  /* upholstery: a closed section [s, z] carried along a level path (s outward, to the path's left; z up). secs gives one
     section per path point, every one the same count, running anticlockwise; the ends are closed */
  K.loft = function (pts, secs, m) { this.part(m); var s = this, R = [], H = [], j, k, n = secs[0].length, Z = [0, 0, 1];
    for (j = 0; j < pts.length; j++) { var T = nz(sub(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(j - 1, 0)])), O = [-T[1], T[0], 0], q = [], h = [];
      for (k = 0; k < n; k++) { var a = secs[j][k], b = secs[j][(k + 1) % n]; q.push(ma(ma(pts[j], O, a[0]), Z, a[1])); h.push(add(mul(O, b[1] - a[1]), mul(Z, a[0] - b[0]))); }
      R.push(q); H.push(h); }
    this.sg = ++this.sgN;
    for (j = 0; j + 1 < R.length; j++) for (k = 0; k < n; k++) s.quad(R[j][k], R[j][(k + 1) % n], R[j + 1][(k + 1) % n], R[j + 1][k], H[j][k]);
    this.sg = 0;
    [0, R.length - 1].forEach(function (e, w) { var c = [0, 0, 0]; R[e].forEach(function (p) { c = add(c, mul(p, 1 / n)); }); var h = nz(sub(pts[e], pts[w ? e - 1 : 1]));
      for (k = 0; k < n; k++) s.tri(c, R[e][k], R[e][(k + 1) % n], h); });
    return this; };
  /* cloth: f(u, v) gives a point; both sides drawn, th apart */
  K.sheet = function (f, nu, nv, m, th) { this.part(m); var s = this, i, j, G = [], Nn = [];
    for (i = 0; i <= nu; i++) { G.push([]); for (j = 0; j <= nv; j++) G[i].push(f(i / nu, j / nv)); }
    for (i = 0; i <= nu; i++) { Nn.push([]); for (j = 0; j <= nv; j++) { var a = G[Math.min(i + 1, nu)][j], b = G[Math.max(i - 1, 0)][j], c = G[i][Math.min(j + 1, nv)], d = G[i][Math.max(j - 1, 0)]; Nn[i].push(nz(cr(sub(a, b), sub(c, d)))); } }
    [1, -1].forEach(function (g) { s.sg = ++s.sgN; for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) { var o = function (a, b) { return ma(G[a][b], Nn[a][b], g * th / 2); };
      s.quad(o(i, j), o(i + 1, j), o(i + 1, j + 1), o(i, j + 1), mul(Nn[i][j], g)); } s.sg = 0; });
    return this; };
  /* a flat shape (pts in the plane x = const, as [y, z]) stood th thick from x0 */
  K.prism = function (x0, th, pts, m) { this.part(m); var s = this, n = pts.length, k, cy = 0, cz = 0; pts.forEach(function (p) { cy += p[0] / n; cz += p[1] / n; });
    [[x0, -1], [x0 + th, 1]].forEach(function (e) { for (k = 1; k + 1 < n; k++) s.tri([e[0], pts[0][0], pts[0][1]], [e[0], pts[k][0], pts[k][1]], [e[0], pts[k + 1][0], pts[k + 1][1]], [e[1], 0, 0]); });
    for (k = 0; k < n; k++) { var a = pts[k], b = pts[(k + 1) % n], h = [0, (a[0] + b[0]) / 2 - cy, (a[1] + b[1]) / 2 - cz]; s.quad([x0, a[0], a[1]], [x0, b[0], b[1]], [x0 + th, b[0], b[1]], [x0 + th, a[0], a[1]], h); }
    return this; };
  /* the end: one normal per corner within a smooth group (area weighted), flat elsewhere */
  K.done = function () { var P = this.P, N = this.N, S = this.S, acc = {}, t, v, key;
    for (t = 0; t < S.length; t++) { if (!S[t]) continue; var i = t * 9, ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2],
        n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-14) continue; var f = dot(n, [N[i], N[i + 1], N[i + 2]]) < 0 ? -1 : 1;
      for (v = 0; v < 3; v++) { key = S[t] + '|' + Math.round(P[i + v * 3] * 2e4) + ',' + Math.round(P[i + v * 3 + 1] * 2e4) + ',' + Math.round(P[i + v * 3 + 2] * 2e4); var a = acc[key] || (acc[key] = [0, 0, 0]); a[0] += n[0] * f; a[1] += n[1] * f; a[2] += n[2] * f; } }
    for (t = 0; t < S.length; t++) { if (!S[t]) continue; for (v = 0; v < 3; v++) { var j = t * 9 + v * 3; key = S[t] + '|' + Math.round(P[j] * 2e4) + ',' + Math.round(P[j + 1] * 2e4) + ',' + Math.round(P[j + 2] * 2e4); var q = acc[key]; if (q) { var n2 = nz(q); N[j] = n2[0]; N[j + 1] = n2[1]; N[j + 2] = n2[2]; } } }
    for (t = 0; t < N.length; t += 3) { var m = Math.hypot(N[t], N[t + 1], N[t + 2]) || 1; N[t] /= m; N[t + 1] /= m; N[t + 2] /= m; }
    return { pos: new Float32Array(P), nrm: new Float32Array(N), att: new Float32Array(this.A), n: P.length / 3, ids: this.id }; };

  /* ---------------------------------------------------------------- THE PLAN */
  var H = 1, CEIL = .9, EXT = .1, INT = .06;
  var X0 = -1.95, X1 = 1.95, Y0 = 0, Y1 = 3;
  var HX = .4, CY = 1.5; /* the hall walls' middles, the cross walls' */
  var ST = { x0: .035, x1: .355, y0: 1.25, n: 13, g: .085 }; ST.r = H / ST.n; ST.y1 = ST.y0 + (ST.n - 1) * ST.g; /* the stair: 13 risers, 12 treads, rising toward the back */
  var HOLE = { x0: .02, x1: .37, y0: ST.y0, y1: ST.y1 }; /* the stairwell in the upper floor */
  var DOOR = { w: .42, h: .7, fw: .46 };/* w .3, fw .34 until 2026-12-02 (owner: "the doors aren't working right", picked "Too narrow, I catch"): with the game's body (radius .08) .3 left .14 to pass */
  var WIN = { w: .36, sill: .3, head: .78 };
  var ROOMS = [
    { k: 'parlour', name: 'Parlour', s: 0, x0: X0 + EXT, y0: Y0 + EXT, x1: -HX - INT / 2, y1: CY - INT / 2 },
    { k: 'kitchen', name: 'Kitchen', s: 0, x0: X0 + EXT, y0: CY + INT / 2, x1: -HX - INT / 2, y1: Y1 - EXT },
    { k: 'study', name: 'Study', s: 0, x0: HX + INT / 2, y0: Y0 + EXT, x1: X1 - EXT, y1: CY - INT / 2 },
    { k: 'pantry', name: 'Pantry', s: 0, x0: HX + INT / 2, y0: CY + INT / 2, x1: X1 - EXT, y1: Y1 - EXT },
    { k: 'hall', name: 'Hall', s: 0, x0: -HX + INT / 2, y0: Y0 + EXT, x1: HX - INT / 2, y1: Y1 - EXT },
    { k: 'yours', name: 'Your room', s: 1, x0: X0 + EXT, y0: Y0 + EXT, x1: -HX - INT / 2, y1: CY - INT / 2 },
    { k: 'main', name: 'The big bedroom', s: 1, x0: X0 + EXT, y0: CY + INT / 2, x1: -HX - INT / 2, y1: Y1 - EXT },
    { k: 'box', name: 'Box room', s: 1, x0: HX + INT / 2, y0: Y0 + EXT, x1: X1 - EXT, y1: CY - INT / 2 },
    { k: 'bath', name: 'Bathroom', s: 1, x0: HX + INT / 2, y0: CY + INT / 2, x1: X1 - EXT, y1: Y1 - EXT },
    { k: 'landing', name: 'Landing', s: 1, x0: -HX + INT / 2, y0: Y0 + EXT, x1: HX - INT / 2, y1: Y1 - EXT }
  ];
  /* doors: the wall ('x' for a wall along y at x = at, 'y' for a wall along x at y = at), where along it, the storey */
  var DOORS = [
    { k: 'front', ax: 'y', at: Y0 + EXT / 2, c: 0, s: 0, w: DOOR.fw, t: EXT, front: 1 },
    { k: 'parlour', ax: 'x', at: -HX, c: .82/* .75 until the doors were widened (2026-12-02): the frame clears the case */, s: 0, w: DOOR.w, t: INT },
    { k: 'kitchen', ax: 'x', at: -HX, c: 2.2, s: 0, w: DOOR.w, t: INT },
    { k: 'study', ax: 'x', at: HX, c: .69/* .7: clears the case */, s: 0, w: DOOR.w, t: INT },
    { k: 'pantry', ax: 'x', at: HX, c: 2.6, s: 0, w: DOOR.w, t: INT },
    { k: 'yours', ax: 'x', at: -HX, c: .82/* .75: clears the wardrobe */, s: 1, w: DOOR.w, t: INT },
    { k: 'main', ax: 'x', at: -HX, c: 2.2, s: 1, w: DOOR.w, t: INT },
    { k: 'box', ax: 'x', at: HX, c: .7, s: 1, w: DOOR.w, t: INT },
    { k: 'bath', ax: 'x', at: HX, c: 2.6, s: 1, w: DOOR.w, t: INT }
  ];
  /* windows (all mirrors): the outside wall, where along it, the storey; w and sill if not the usual */
  var WINS = [
    { ax: 'y', side: -1, c: -1.48, s: 0 }, { ax: 'y', side: -1, c: -.8, s: 0 },        /* the parlour's two at the front */
    { ax: 'y', side: 1, c: -1.14, s: 0 },                                              /* the kitchen's, over the sink */
    { ax: 'y', side: -1, c: 1.14, s: 0 }, { ax: 'x', side: 1, c: .78, s: 0 },         /* the study's */
    { ax: 'y', side: 1, c: 1.36, s: 0, w: .26, sill: .46 },                            /* the pantry's, small and high */
    { ax: 'y', side: 1, c: 0, s: 0 },                                               /* the hall's, at the back */
    { ax: 'y', side: -1, c: -1.14, s: 1 },        /* yours */
    { ax: 'y', side: 1, c: -1.14, s: 1 },        /* the big bedroom's */
    { ax: 'y', side: -1, c: 1.14, s: 1 },                                              /* the box room's */
    { ax: 'y', side: 1, c: 1.3, s: 1 }, { ax: 'x', side: 1, c: 2.3, s: 1, sill: .4 }, /* the bathroom's */
    { ax: 'y', side: -1, c: 0, s: 1 }, { ax: 'y', side: 1, c: 0, s: 1 }                /* the landing's, front and back */
  ];

  /* ---------------------------------------------------------------- THE SHELL */
  /* a wall: along y at x in [a0, a1] (ax 'x'), or along x at y in [a0, a1] (ax 'y'), over s0..s1 along it, z0..z1, with
     holes {c, w, z0, z1}; one part for the whole wall, so its pieces meet without lines */
  function wall(Kt, ax, a0, a1, s0, s1, z0, z1, holes, m) {
    holes = (holes || []).filter(function (h) { return h.c + h.w / 2 > s0 && h.c - h.w / 2 < s1; }).sort(function (a, b) { return a.c - b.c; });
    Kt.group(m == null ? M.wall : m, function () {
      var b = function (p0, p1, q0, q1) { if (p1 - p0 < 1e-5 || q1 - q0 < 1e-5) return; Kt.lock--; Kt.lock++;
        if (ax === 'x') Kt.box(a0, p0, q0, a1, p1, q1, null, '', 1); else Kt.box(p0, a0, q0, p1, a1, q1, null, '', 1); };
      var at = s0; holes.forEach(function (h) { var h0 = h.c - h.w / 2, h1 = h.c + h.w / 2; b(at, h0, z0, z1); b(h0, h1, z0, h.z0); b(h0, h1, h.z1, z1); at = h1; }); b(at, s1, z0, z1); });
  }
  function doorHoles(s, ax, at) { return DOORS.filter(function (d) { return d.s === s && d.ax === ax && Math.abs(d.at - at) < .06; }).map(function (d) { return { c: d.c, w: d.w + .03, z0: s * H, z1: s * H + DOOR.h + .015 }; }); }
  function winHoles(s, ax, side) { return WINS.filter(function (w) { return w.s === s && w.ax === ax && w.side === side; }).map(function (w) { var ww = w.w || WIN.w, sl = w.sill || WIN.sill; return { c: w.c, w: ww, z0: s * H + sl, z1: s * H + WIN.head }; }); }

  /* floorboards on a rect at z, running along y, in lengths that do not line up; holes left out */
  function boards(Kt, x0, y0, x1, y1, z, seed, holes) { var rn = rng(seed), x, bw = .1;
    for (x = x0; x < x1 - 1e-6; x += bw) { var xa = x, xb = Math.min(x1, x + bw), y = y0, first = true;
      while (y < y1 - 1e-6) { var yb = Math.min(y1, y + (first ? .2 + rn() * .9 : .7 + rn() * .8)); first = false; if (y1 - yb < .15) yb = y1;
        var segs = [[y, yb]]; (holes || []).forEach(function (h) { if (xb <= h.x0 + 1e-6 || xa >= h.x1 - 1e-6) return; var o = []; segs.forEach(function (sg) { if (sg[1] <= h.y0 || sg[0] >= h.y1) o.push(sg); else { if (sg[0] < h.y0) o.push([sg[0], h.y0]); if (sg[1] > h.y1) o.push([h.y1, sg[1]]); } }); segs = o; });
        segs.forEach(function (sg) { var xa2 = xa, xb2 = xb; (holes || []).forEach(function (h) { if (sg[0] < h.y1 && sg[1] > h.y0) { if (xa2 < h.x0 && xb2 > h.x0) xb2 = h.x0; if (xb2 > h.x1 && xa2 < h.x1) xa2 = h.x1; } });
          Kt.part(M.floor); Kt.quad([xa2, sg[0], z], [xb2, sg[0], z], [xb2, sg[1], z], [xa2, sg[1], z], [0, 0, 1]); });
        y = yb; } }
  }
  /* the skirting round a room, broken at its doorways: one part, so its corners have no seams */
  function skirting(Kt, R) { var z = R.s * H, h = .048, t = .008, dw = DOOR.w + .03 + .07;
    var gaps = function (ax, at) { return DOORS.filter(function (d) { return d.s === R.s && d.ax === ax && Math.abs(d.at - at) < .12; }).map(function (d) { return { c: d.c, w: d.w + .1 }; }); };
    Kt.group(M.trim, function () { var run = function (ax, at, s0, s1, dir, gs) { var cur = s0; gs.sort(function (a, b) { return a.c - b.c; }).concat([{ c: s1 + 1, w: 0 }]).forEach(function (g) { var e = Math.min(s1, g.c - g.w / 2); if (e > cur + 1e-4) {
          if (ax === 'y') { Kt.lock--; Kt.lock++; var y0 = dir > 0 ? at : at - t, y1 = dir > 0 ? at + t : at; Kt.box(cur, y0, z, e, y1, z + h - .006); Kt.box(cur, Math.min(y0, y1) + (dir > 0 ? 0 : .003), z + h - .006, e, Math.max(y0, y1) - (dir > 0 ? .003 : 0), z + h); }
          else { var x0 = dir > 0 ? at : at - t, x1 = dir > 0 ? at + t : at; Kt.box(x0, cur, z, x1, e, z + h - .006); Kt.box(Math.min(x0, x1) + (dir > 0 ? 0 : .003), cur, z + h - .006, Math.max(x0, x1) - (dir > 0 ? .003 : 0), e, z + h); } }
        cur = Math.max(cur, g.c + g.w / 2); }); };
      var fy = function (at) { return gaps('y', at); }, fx = function (at) { return gaps('x', at); };
      run('y', R.y0, R.x0, R.x1, 1, R.y0 < .2 ? fy(Y0 + EXT / 2) : []); run('y', R.y1, R.x0, R.x1, -1, []);
      run('x', R.x0, R.y0 + t, R.y1 - t, 1, Math.abs(R.x0 - (HX + INT / 2)) < .01 ? fx(HX) : Math.abs(R.x0 - (-HX + INT / 2)) < .01 ? fx(-HX) : []);
      run('x', R.x1, R.y0 + t, R.y1 - t, -1, Math.abs(R.x1 - (-HX - INT / 2)) < .01 ? fx(-HX) : Math.abs(R.x1 - (HX - INT / 2)) < .01 ? fx(HX) : []); });
  }
  /* the casing round an opening on one face of its wall: two legs and a head, mitred into one part; on ax 'x' the face is
     x = f (out: +1 or -1), along y about c; on 'y' the face is y = f along x */
  function casing(Kt, ax, f, out, c, w, z0, z1, cw, ct, sill) { cw = cw || .036; ct = ct || .009;
    Kt.group(M.trim, function () { var B = function (s0, s1, q0, q1) { Kt.lock--; Kt.lock++; var a0 = out > 0 ? f : f - ct, a1 = out > 0 ? f + ct : f; if (ax === 'x') Kt.box(a0, s0, q0, a1, s1, q1); else Kt.box(s0, a0, q0, s1, a1, q1); };
      var h0 = c - w / 2, h1 = c + w / 2; B(h0 - cw, h0, sill ? z0 - .012 : z0, z1 + cw); B(h1, h1 + cw, sill ? z0 - .012 : z0, z1 + cw); B(h0, h1, z1, z1 + cw);
      /* the head's cap: a thin moulding over it */
      var a0 = out > 0 ? f : f - ct - .006, a1 = out > 0 ? f + ct + .006 : f; if (ax === 'x') Kt.box(a0, h0 - cw - .008, z1 + cw, a1, h1 + cw + .008, z1 + cw + .01); else Kt.box(h0 - cw - .008, a0, z1 + cw, h1 + cw + .008, a1, z1 + cw + .01); });
  }

  /* ---------------------------------------------------------------- THE DOOR LEAF (the first room's, GM_ROOM) */
  /* in its own terms: the hinge edge at u = 0, the leaf along +u to W, its faces at v = -T/2 and +T/2, z up from 0.
     The ball's hole where the middle stile crosses the lock rail, its disc lit (the light beyond) while the leaf is shut */
  function leaf(W, Hh) { var Kt = new Kit(), T = .02, st = .05, mu = .021, br = .085, l0 = .31, l1 = .375, tr = .05, pd = .008, pb = .014, hr = .03, cx = W / 2, hz = (l0 + l1) / 2;
    Kt.group(M.trim, function () { var B = function (a, b, c, d) { Kt.lock--; Kt.lock++; Kt.box(a, -T / 2, c, b, T / 2, d); };
      B(0, st, 0, Hh); B(W - st, W, 0, Hh); B(st, W - st, 0, br); B(st, W - st, l0, l1); B(st, W - st, Hh - tr, Hh);
      /* the middle stile, in two, round the hole's collar */
      B(cx - mu / 2, cx + mu / 2, br, l0); B(cx - mu / 2, cx + mu / 2, l1, Hh - tr); });
    /* the four fields, raised on both faces */
    var fields = [[st, cx - mu / 2, br, l0], [cx + mu / 2, W - st, br, l0], [st, cx - mu / 2, l1, Hh - tr], [cx + mu / 2, W - st, l1, Hh - tr]];
    fields.forEach(function (f) { var c = [(f[0] + f[1]) / 2, 0, (f[2] + f[3]) / 2], w = f[1] - f[0] - .004, h = f[3] - f[2] - .004;
      Kt.part(M.trim); Kt.box(f[0], -T / 2 + .004, f[2], f[1], T / 2 - .004, f[3], null, '');
      [-1, 1].forEach(function (g) { Kt.plate([c[0], g * (T / 2 - .004), c[2]], [1, 0, 0], [0, 0, 1], [0, g, 0], w - .006, h - .006, pd, pb, .003, M.trim); }); });
    /* the collar and its lit disc */
    [-1, 1].forEach(function (g) { Kt.revolve([cx, g * T / 2, hz], [1, 0, 0], [0, 0, 1], [0, g, 0], [[hr + .015, 0], [hr + .015, .003], [hr + .01, .0065], [hr + .003, .0065], [hr, .0035], [hr, -.006]], 28, M.brass, 0, 0);
      Kt.part(M.hole); var n = 28, k; for (k = 0; k < n; k++) { var a0 = k / n * TAU, a1 = (k + 1) / n * TAU; var dv = g * (T / 2 + .0015); Kt.tri([cx, dv, hz], [cx + Math.cos(a0) * hr, dv, hz + Math.sin(a0) * hr], [cx + Math.cos(a1) * hr, dv, hz + Math.sin(a1) * hr], [0, g, 0]); } });
    /* the hinges: knuckles on the hinge edge */
    [.11, Hh - .11].forEach(function (z) { Kt.cyl([0, 0, z - .028], [0, 0, 1], .0065, .056, 12, M.brass); Kt.sphere([0, 0, z + .03], .005, M.brass, 10); });
    return Kt.done();
  }

  /* ---------------------------------------------------------------- FURNITURE (each in its own terms: z from its floor) */
  var F = {};
  /* a turned leg from z0 to z1, foot to collar */
  F.leg = function (Kt, x, y, z0, z1, r, m) { var h = z1 - z0; Kt.revolve([x, y, z0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[r * .7, 0], [r * .85, h * .03], [r * .8, h * .06], [r * .55, h * .1], [r * .6, h * .45], [r * .85, h * .55], [r * .9, h * .62], [r * .7, h * .68], [r, h * .72], [r, h]], 16, m || M.wood, 1, 1); };
  F.knob = function (Kt, p, n, r, m) { Kt.revolve(p, perp(n), cr(n, perp(n)), n, [[r * .45, 0], [r * .4, r * .5], [r, r * 1.1], [r * .85, r * 1.6], [r * .2, r * 1.75]], 14, m || M.brass, 0, 1); };
  F.ladderChair = function (Kt, m) { m = m || M.wood; var w = .14, d = .13, sz = .15, r = .0085;
    [[-w / 2, -d / 2], [w / 2, -d / 2]].forEach(function (p) { F.leg(Kt, p[0], p[1], 0, sz, r, m); });
    [[-w / 2 + .004, d / 2], [w / 2 - .004, d / 2]].forEach(function (p) { Kt.revolve([p[0], p[1], 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[r * .7, 0], [r, .02], [r * .8, .1], [r, sz], [r * .8, sz + .05], [r * .9, .3], [r * .7, .315], [r * .9, .325], [r * .3, .335]], 14, m, 1, 1); });
    Kt.plate([0, 0, sz - .012], [1, 0, 0], [0, 1, 0], [0, 0, 1], w + .012, d + .01, .014, .006, .006, M.cloth2, 3, 1);
    [.21, .25, .29].forEach(function (z) { Kt.sweep([[-w / 2 + .004, d / 2, z], [-w / 4, d / 2 + .006, z], [w / 4, d / 2 + .006, z], [w / 2 - .004, d / 2, z]], .0045, m, 8); });
    [[-w / 2, -d / 2, -w / 2 + .004, d / 2], [w / 2, -d / 2, w / 2 - .004, d / 2]].forEach(function (a) { Kt.rod([a[0], a[1], .05], [a[2], a[3], .05], .004, 8, m); });
    Kt.rod([-w / 2, -d / 2, .07], [w / 2, -d / 2, .07], .004, 8, m); Kt.solid(-w / 2 - .01, -d / 2 - .01, 0, w / 2 + .01, d / 2 + .01, sz, 'chair'); };
  /* a table: turned legs, an apron, a top with a rounded edge */
  F.table = function (Kt, w, d, h, m, top) { m = m || M.wood; var r = .012, ax = w / 2 - .025, ay = d / 2 - .025;
    [[-ax, -ay], [ax, -ay], [ax, ay], [-ax, ay]].forEach(function (p) { F.leg(Kt, p[0], p[1], 0, h - .022, r, m); });
    Kt.group(m, function () { Kt.lock--; Kt.lock++; Kt.box(-ax, -ay + .004, h - .07, ax, -ay + .012, h - .022); Kt.box(-ax, ay - .012, h - .07, ax, ay - .004, h - .022); Kt.box(-ax + .004, -ay, h - .07, -ax + .012, ay, h - .022); Kt.box(ax - .012, -ay, h - .07, ax - .004, ay, h - .022); });
    Kt.plate([0, 0, h - .022], [1, 0, 0], [0, 1, 0], [0, 0, 1], w, d, .022, .007, .01, top == null ? m : top, 3, 1); Kt.solid(-w / 2, -d / 2, 0, w / 2, d / 2, h, 'table'); };
  /* a carcass with a plinth and a top; drawers [z0, z1] rows of n, doors [z0, z1] rows of n (panelled) */
  F.chest = function (Kt, w, d, h, rows, m, o) { m = m || M.wood; o = o || {}; var t = .012, fz = d / 2;
    Kt.box(-w / 2 + .006, -d / 2 + .006, 0, w / 2 - .006, d / 2 - .02, .03, M.dark, 'b');
    Kt.box(-w / 2, -d / 2, .03, w / 2, d / 2 - .004, h - .016, m, 'b');
    if (!o.notop) Kt.plate([0, -.006, h - .016], [1, 0, 0], [0, 1, 0], [0, 0, 1], w + .024, d + .012, .016, .006, .006, o.top == null ? m : o.top, 2, 1);
    rows.forEach(function (r) { var n = r.n || 1, gw = (w - .03 - (n - 1) * .008) / n, k;
      for (k = 0; k < n; k++) { var x0 = -w / 2 + .015 + k * (gw + .008), c = [x0 + gw / 2, fz - .004, (r.z0 + r.z1) / 2], hh = r.z1 - r.z0;
        if (r.door) { Kt.plate(c, [1, 0, 0], [0, 0, 1], [0, 1, 0], gw, hh, .008, .004, .003, m, 0, 0); Kt.plate([c[0], fz + .004, c[2]], [1, 0, 0], [0, 0, 1], [0, 1, 0], gw - .04, hh - .045, .006, .01, .004, m);
          F.knob(Kt, [k % 2 ? x0 + .02 : x0 + gw - .02, fz + .012, c[2] + hh * .1], [0, 1, 0], .008); }
        else { Kt.plate(c, [1, 0, 0], [0, 0, 1], [0, 1, 0], gw, hh, .012, .005, .003, m, 2, 0);
          if (gw > .12) { F.knob(Kt, [c[0] - gw * .28, fz + .008, c[2]], [0, 1, 0], .0075); F.knob(Kt, [c[0] + gw * .28, fz + .008, c[2]], [0, 1, 0], .0075); } else F.knob(Kt, [c[0], fz + .008, c[2]], [0, 1, 0], .0075); } } });
    Kt.solid(-w / 2, -d / 2, 0, w / 2, d / 2, h, 'chest'); };
  /* a bed: four posts, a panelled head, a lower foot, the mattress, pillows, the quilt turned back */
  F.bed = function (Kt, w, L, seed) { var rn = rng(seed || 3), pr = .016, hh = .36, fh = .24, mz = .13, mt = .055;
    var post = function (x, y, h) { Kt.revolve([x, y, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[pr * .8, 0], [pr, .02], [pr, h * .35], [pr * 1.15, h * .38], [pr * .75, h * .42], [pr * .8, h * .8], [pr * 1.1, h * .86], [pr * .7, h * .9], [pr * .9, h * .95], [pr * .6, h], [pr * .25, h + .008]], 18, M.dark, 1, 1);
      Kt.sphere([x, y, h + .02], pr * .85, M.dark, 14); };
    post(-w / 2, 0, hh); post(w / 2, 0, hh); post(-w / 2, L, fh); post(w / 2, L, fh);
    /* the head: two rails and three raised panels between */
    Kt.group(M.dark, function () { Kt.lock--; Kt.lock++; Kt.box(-w / 2 + pr * .6, -.008, .11, w / 2 - pr * .6, .008, .13); Kt.box(-w / 2 + pr * .6, -.008, hh - .06, w / 2 - pr * .6, .008, hh - .035); Kt.box(-w / 2 + pr * .6, -.005, .13, w / 2 - pr * .6, .005, hh - .06); });
    var pn = 3, pw = (w - pr * 1.2 - .02) / pn, k; for (k = 0; k < pn; k++) Kt.plate([-w / 2 + pr * .6 + .01 + pw * (k + .5), .005, (.13 + hh - .06) / 2], [1, 0, 0], [0, 0, 1], [0, 1, 0], pw - .012, hh - .19 - .012, .006, .009, .004, M.dark);
    Kt.group(M.dark, function () { Kt.lock--; Kt.lock++; Kt.box(-w / 2 + pr * .6, L - .008, .11, w / 2 - pr * .6, L + .008, .13); Kt.box(-w / 2 + pr * .6, L - .008, fh - .05, w / 2 - pr * .6, L + .008, fh - .028); Kt.box(-w / 2 + pr * .6, L - .005, .13, w / 2 - pr * .6, L + .005, fh - .05); });
    /* the side rails */
    [-1, 1].forEach(function (g) { Kt.box(g * w / 2 - .007, pr, .09, g * w / 2 + .007, L - pr, .13, M.dark); });
    /* the mattress, the pillows, the quilt and its turned-back top */
    Kt.cushion([0, L / 2 + .005, mz], [1, 0, 0], [0, 1, 0], [0, 0, 1], w - .02, L - .03, mt, .02, M.cloth);
    var np = w > .4 ? 2 : 1; for (k = 0; k < np; k++) Kt.cushion([np === 1 ? 0 : (k - .5) * w * .48, .085, mz + mt - .008], [1, 0, 0], [0, 1, 0], [0, 0, 1], np === 1 ? w * .7 : w * .42, .1, .04, .03, M.china);
    var qz = mz + mt - .002, qy0 = .19, qr = .022, qd = .075, S0 = w / 2, S1 = S0 + qr * PI / 2, S2 = S1 + qd;
    Kt.sheet(function (u, v) { var s = (u * 2 - 1) * S2, a = Math.abs(s), g = s < 0 ? -1 : 1, y = qy0 + v * (L - qy0 - .035), x, z;
      if (a <= S0) { x = s; z = qz + .007 * Math.cos(s / S0 * PI / 2) + .0015 * Math.sin(v * 11 + s * 30); }
      else if (a <= S1) { var t = (a - S0) / qr; x = g * (S0 + Math.sin(t) * qr); z = qz - qr + Math.cos(t) * qr; }
      else { var e = a - S1; x = g * (S0 + qr + .003 * Math.sin(v * 14) * e / qd); z = qz - qr - e; }
      return [x, y, z]; }, 28, 14, M.cloth, .005);
    Kt.cushion([0, qy0 + .035, qz + .006], [1, 0, 0], [0, 1, 0], [0, 0, 1], w + .016, .07, .012, .01, M.china);
    Kt.solid(-w / 2 - pr, -pr, 0, w / 2 + pr, L + pr, qz + .01, 'bed'); };
  F.candle = function (Kt, x, y, z) { Kt.lathe(x, y, [[.018, z], [.018, z + .004], [.007, z + .008], [.005, z + .03], [.009, z + .036], [.009, z + .042], [.006, z + .044]], 16, M.brass, 1, 1); Kt.cyl([x, y, z + .044], [0, 0, 1], .0045, .035, 12, M.china); Kt.cyl([x, y, z + .079], [0, 0, 1], .0006, .006, 4, M.ink); };
  F.jug = function (Kt, x, y, z, s, m) { s = s || 1; Kt.lathe(x, y, [[.016 * s, z], [.022 * s, z + .012 * s], [.024 * s, z + .03 * s], [.017 * s, z + .048 * s], [.012 * s, z + .056 * s], [.015 * s, z + .064 * s], [.011 * s, z + .06 * s], [.008 * s, z + .01 * s]], 22, m || M.china, 1, 0);
    Kt.sweep([[x + .012 * s, y, z + .056 * s], [x + .03 * s, y, z + .05 * s], [x + .033 * s, y, z + .03 * s], [x + .02 * s, y, z + .018 * s]], .0025 * s, m || M.china, 8); };
  F.bowl = function (Kt, x, y, z, r, d, m) { Kt.lathe(x, y, [[r * .45, z], [r * .8, z + d * .25], [r, z + d], [r - .003, z + d + .001], [r * .78, z + d * .3], [r * .3, z + .003]], 24, m || M.china, 1, 1); };
  F.plate = function (Kt, c, n, r) { Kt.revolve(c, perp(n), cr(n, perp(n)), n, [[r * .55, 0], [r * .62, .002], [r * .9, .004], [r, .006], [r * .97, .0075], [r * .6, .003], [0, .003]], 24, M.china, 1, 0); };
  F.book = function (Kt, x0, y0, z0, w, d, h, m, lean) { if (!lean) { Kt.box(x0, y0, z0, x0 + w, y0 + d, z0 + h, m); Kt.box(x0 - .0005, y0 + d - .0015, z0 + h * .12, x0 + w + .0005, y0 + d + .0008, z0 + h * .16, M.brass); return; }
    var c = [x0 + w / 2 + Math.sin(lean) * h / 2, y0 + d / 2, z0 + Math.cos(lean) * h / 2]; Kt.obox(c, [Math.cos(lean), 0, -Math.sin(lean)], [0, 1, 0], [Math.sin(lean), 0, Math.cos(lean)], w / 2, d / 2, h / 2, m); };
  /* books along a shelf from x0 to x1 */
  F.books = function (Kt, x0, x1, y0, d, z, hmax, seed) { var rn = rng(seed), x = x0; while (x < x1 - .02) { var w = .008 + rn() * .012, h = hmax * (.65 + rn() * .35); if (x + w > x1) break;
      if (rn() < .06 && x + .05 < x1) { F.book(Kt, x, y0, z, w, d * .9, h, rn() < .5 ? M.cloth : M.dark, .3); x += Math.sin(.3) * h + w + .004; continue; }
      F.book(Kt, x, y0 + (d - d * (.85 + rn() * .15)), z, w, d * (.85 + rn() * .1), h, [M.cloth, M.dark, M.cloth2, M.paper][Math.floor(rn() * 4)]); x += w + .0008; } };
  F.bookcase = function (Kt, w, d, h, n, seed) { var t = .012;
    Kt.group(M.dark, function () { Kt.lock--; Kt.lock++; Kt.box(-w / 2, -d / 2, 0, -w / 2 + t, d / 2, h); Kt.box(w / 2 - t, -d / 2, 0, w / 2, d / 2, h); Kt.box(-w / 2 + t, -d / 2, h - t, w / 2 - t, d / 2, h); Kt.box(-w / 2 + t, -d / 2, 0, w / 2 - t, d / 2, .035); Kt.box(-w / 2 + t, -d / 2, .035, w / 2 - t, -d / 2 + .005, h - t); });
    Kt.box(-w / 2 - .006, -d / 2 - .004, h, w / 2 + .006, d / 2 + .006, h + .012, M.dark);
    var k, sp = (h - .035 - t) / n; for (k = 0; k < n; k++) { var z = .035 + k * sp; if (k) Kt.box(-w / 2 + t, -d / 2 + .005, z - .008, w / 2 - t, d / 2 - .002, z, M.dark); F.books(Kt, -w / 2 + t + .004, w / 2 - t - .004, -d / 2 + .006, d - .01, z, sp - .02, (seed || 1) * 7 + k); }
    Kt.solid(-w / 2, -d / 2, 0, w / 2, d / 2, h, 'case'); };
  /* a lamp hanging from the ceiling at cz: its flex, an enamel shade, the bulb */
  F.pendant = function (Kt, x, y, cz, drop) { var z = cz - drop;
    Kt.lathe(x, y, [[.014, cz - .008], [.014, cz - .001]], 16, M.trim, 1, 1);
    Kt.cyl([x, y, z + .03], [0, 0, 1], .0012, drop - .038, 6, M.ink);
    Kt.lathe(x, y, [[.004, z + .045], [.006, z + .03], [.011, z + .026], [.028, z + .008], [.04, z - .006], [.041, z - .01], [.038, z - .008], [.026, z + .004], [.01, z + .02]], 28, M.china, 1, 0);
    Kt.sphere([x, y, z + .002], .014, M.bulb, 16); };

  /* ------------------------------------------------ MORE OF THE HOUSE'S OWN PIECES (the second pass, 2026-11-26: "fix up the geometry") */
  /* skirting and cornice carried round a chimney breast standing out from a wall at x0 (it faces +x), from y0 to y1, dx deep;
     the skirting leaves out the front between sk0 and sk1 (a fireplace's surround) */
  F.wrap = function (Kt, x0, y0, y1, dx, z, sk0, sk1) { var h = .048, t = .008, c = .022, cz = z + CEIL;
    Kt.group(M.trim, function () { var B = function (a, b, cc, d, e, f) { Kt.lock--; Kt.lock++; Kt.box(a, b, cc, d, e, f); };
      var front = function (ya, yb) { if (yb - ya < .002) return; B(x0 + dx, ya, z, x0 + dx + t, yb, z + h - .006); B(x0 + dx, ya, z + h - .006, x0 + dx + t - .003, yb, z + h); };
      if (sk0 == null) front(y0 - t, y1 + t); else { front(y0 - t, sk0); front(sk1, y1 + t); }
      B(x0 + t, y0 - t, z, x0 + dx, y0, z + h - .006); B(x0 + t, y0 - t + .003, z + h - .006, x0 + dx, y0, z + h);
      B(x0 + t, y1, z, x0 + dx, y1 + t, z + h - .006); B(x0 + t, y1, z + h - .006, x0 + dx, y1 + t - .003, z + h); });
    Kt.group(M.trim, function () { var B = function (a, b, cc, d, e, f) { Kt.lock--; Kt.lock++; Kt.box(a, b, cc, d, e, f, null, 't'); };
      B(x0 + dx, y0 - c, cz - c, x0 + dx + c, y1 + c, cz); B(x0, y0 - c, cz - c, x0 + dx, y0, cz); B(x0, y1, cz - c, x0 + dx, y1 + c, cz); }); };
  /* a picture on a wall: c on the wall's face, U along it, N out of it; a moulded frame, a pale mount, a print of land and sky */
  F.picture = function (Kt, c, U, N, w, h, m) { var V = [0, 0, 1];
    Kt.revolve(ma(c, N, .001), U, V, N, [[0, 0], [0, .012], [-.007, .017], [-.014, .014], [-.017, .006], [-.019, .004]], 16, m || M.dark, 0, 0, { hw: w / 2, hh: h / 2, r: .003 });
    Kt.plate(ma(c, N, .002), U, V, N, w - .036, h - .036, .003, .001, .001, M.china, 0, 0);
    var iw = w - .08, ih = h - .08; Kt.plate(add(ma(c, N, .005), mul(V, -ih * .22)), U, V, N, iw, ih * .56, .001, .0005, .0005, M.cloth2, 0, 0);
    Kt.plate(add(ma(c, N, .005), mul(V, ih * .28)), U, V, N, iw, ih * .44, .001, .0005, .0005, M.paper, 0, 0);
    Kt.revolve(add(ma(c, N, .006), add(mul(V, ih * .05), mul(U, iw * .2))), U, V, N, [[ih * .14, 0], [ih * .14, .001], [0, .001]], 24, M.cloth, 0, 1); };
  /* a shelf on brackets: c at the wall's face at the shelf's top, U along, N out */
  F.shelf = function (Kt, c, U, N, len, d) { Kt.plate(ma(ma(c, [0, 0, 1], -.012), N, d / 2), U, N, [0, 0, 1], len, d, .012, .004, .003, M.wood, 2, 1);
    [-1, 1].forEach(function (g) { var b = ma(c, U, g * len * .35); Kt.obox(add(ma(b, N, d * .32), [0, 0, -.05]), U, N, [0, 0, 1], .006, d * .32, .038, M.wood); }); };
  /* a wall clock: a round case, a pale face, twelve marks, two hands */
  F.wallClock = function (Kt, c, U, N, r) { var V = [0, 0, 1], k;
    Kt.revolve(c, U, V, N, [[r, 0], [r, .012], [r * .9, .018], [r * .86, .016], [0, .016]], 32, M.dark, 0, 0);
    Kt.revolve(ma(c, N, .0165), U, V, N, [[r * .84, 0], [r * .84, .001], [0, .001]], 32, M.china, 0, 1);
    for (k = 0; k < 12; k++) { var a = k / 12 * TAU, p = add(ma(c, N, .018), add(mul(U, Math.sin(a) * r * .72), mul(V, Math.cos(a) * r * .72))); Kt.obox(p, U, N, V, .0018, .0006, k % 3 ? .004 : .007, M.ink); }
    Kt.bar(ma(c, N, .019), add(ma(c, N, .019), add(mul(U, Math.sin(2.1) * r * .45), mul(V, Math.cos(2.1) * r * .45))), .003, .001, M.ink, N);
    Kt.bar(ma(c, N, .02), add(ma(c, N, .02), add(mul(U, Math.sin(5.7) * r * .66), mul(V, Math.cos(5.7) * r * .66))), .002, .001, M.ink, N); };
  /* THE UPHOLSTERED BODY: one piece carried round the seat, front of the left arm, round the back, to the front of the
     right arm. The section is a panel W thick with a roll on top that overhangs outside; the height rises from the arm
     (ha) into the wing and the back (hb) over wl before the corner. It faces -y. Returns the inner half width and the back's
     inner face */
  var LEAN_S = Math.sin(.12), LEAN_C = Math.cos(.12);
  F.body = function (Kt, w, d, W, ha, hb, wl, hump, A) { var z0 = .045, rc = .05, xl = -(w / 2 - W / 2), y0 = -d / 2 - .004, yb = d / 2 - W / 2, P = [], k;
    for (k = 0; k <= 10; k++) P.push([xl, y0 + (yb - rc - y0) * k / 10, 0]);
    for (k = 1; k <= 6; k++) { var a = PI - k / 6 * PI / 2; P.push([xl + rc + Math.cos(a) * rc, yb - rc + Math.sin(a) * rc, 0]); }
    for (k = 1; k <= 15; k++) P.push([xl + rc + (-2 * xl - 2 * rc) * k / 16, yb, 0]);
    for (k = 0; k <= 6; k++) { var b = PI / 2 - k / 6 * PI / 2; P.push([-xl - rc + Math.cos(b) * rc, yb - rc + Math.sin(b) * rc, 0]); }
    for (k = 1; k <= 10; k++) P.push([-xl, yb - rc - (yb - rc - y0) * k / 10, 0]);
    var Ls = [0]; for (k = 1; k < P.length; k++) Ls.push(Ls[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
    var Lt = Ls[Ls.length - 1], La = yb - rc - y0;
    var sec = function (h) { var cs = .006, rr = W / 2 + .008, cz = h - rr, a0 = -Math.acos((W / 2 - cs) / rr), a1 = Math.acos((-W / 2 - cs) / rr), q = [[-W / 2, z0], [W / 2, z0]], j;
      for (j = 0; j <= 14; j++) { var a = a0 + (a1 - a0) * j / 14; q.push([cs + Math.cos(a) * rr, cz + Math.sin(a) * rr]); } return q; };
    var S = P.map(function (p, i) { var u = Math.min(Ls[i], Lt - Ls[i]), t = Math.max(0, Math.min(1, (u - (La - wl)) / (wl + rc))); t = t * t * (3 - 2 * t);
      var x = Math.abs(p[0]) < -xl - rc ? Math.cos(p[0] / (-xl - rc) * PI / 2) : 0; return sec(ha + (hb - ha) * t + hump * x * x); });
    Kt.loft(P, S, A);
    /* the arm's scroll: a round face on the front of each roll */
    [-1, 1].forEach(function (g) { var rr = W / 2 + .008; Kt.revolve([g * (-xl + .006), y0 - .0005, ha - rr], [1, 0, 0], [0, 0, 1], [0, -1, 0], [[rr - .004, 0], [rr - .004, .002], [rr - .008, .005], [0, .005]], 24, A, 0, 1); });
    return { iw: w / 2 - W, ib: d / 2 - W }; };
  F.feet = function (Kt, xs, ys) { xs.forEach(function (x) { ys.forEach(function (y) { Kt.lathe(x, y, [[.007, 0], [.011, .012], [.008, .03], [.012, .042], [.013, .045], [0, .045]], 12, M.dark, 1, 0); }); }); };
  /* the seat's deck under the cushions, the cushions on it, the back cushions leaning on the back and resting on the seat */
  F.seat = function (Kt, b, d, n, hc, Cu, A) { var cw = (2 * b.iw - .004 * (n + 1)) / n, k, y0 = -d / 2 + .006, y1 = b.ib + .004;
    Kt.cushion([0, (-d / 2 + .004 + b.ib + .02) / 2, .045], [1, 0, 0], [0, 1, 0], [0, 0, 1], 2 * b.iw + .02, b.ib + .02 + d / 2 - .004, .07, .015, A);
    for (k = 0; k < n; k++) { var x = -b.iw + .004 + cw / 2 + k * (cw + .004);
      Kt.cushion([x, (y0 + y1) / 2, .11], [1, 0, 0], [0, 1, 0], [0, 0, 1], cw, y1 - y0, .055, .024, Cu);
      Kt.cushion([x, b.ib + .006, .16 + hc / 2], [1, 0, 0], [0, LEAN_S, LEAN_C], [0, -LEAN_C, LEAN_S], cw, hc, .055, .03, Cu); } };
  /* an armchair: a wingback, the arms rolling up into the wings and round the back in one piece. It faces -y */
  F.armchair = function (Kt, m1, m2) { var w = .27, d = .25, A = m2 || M.cloth2, Cu = m1 || M.cloth;
    F.feet(Kt, [-w / 2 + .025, w / 2 - .025], [-d / 2 + .025, d / 2 - .025]);
    var b = F.body(Kt, w, d, .05, .225, .4, .12, 0, A); F.seat(Kt, b, d, 1, .2, Cu, A);
    Kt.solid(-w / 2, -d / 2, 0, w / 2, d / 2, .15, 'arm'); };
  /* the settee: the same body, low wings, a camel rise in the back, three cushions */
  F.settee = function (Kt) { var w = .62, d = .26, A = M.cloth2, Cu = M.cloth;
    F.feet(Kt, [-w / 2 + .025, 0, w / 2 - .025], [-d / 2 + .025, d / 2 - .025]);
    var b = F.body(Kt, w, d, .05, .21, .3, .05, .04, A); F.seat(Kt, b, d, 3, .14, Cu, A);
    Kt.solid(-w / 2, -d / 2, 0, w / 2, d / 2, .15, 'settee'); };
  /* a coat on a peg: p the peg's end, U along the wall, N out of it; shoulders, a body widening to the hem, a collar */
  F.coat = function (Kt, p, U, N, len, m) { var o = add(ma(p, N, -.004), [0, 0, -.02]);
    Kt.revolve(add(o, [0, 0, -len]), U, N, [0, 0, 1], [[-.004, 0], [.004, .006], [.004, .03], [-.004, len * .5], [-.006, len * .82], [-.012, len * .9], [-.03, len * .95], [-.052, len * .985], [-.058, len]], 20, m || M.cloth2, 1, 1, { hw: .064, hh: .022, r: .018 });
    Kt.sweep([ma(add(o, mul(U, -.03)), N, .012), ma(o, N, .028), ma(add(o, mul(U, .03)), N, .012)], .007, m || M.cloth2, 8);
    Kt.sweep([add(ma(o, N, .02), [0, 0, -len * .5]), add(ma(o, N, .024), [0, 0, -len * .2])], .002, M.ink, 4, 0); };
  /* a pot plant: a turned pot, the earth, leaves on their stems */
  F.plant = function (Kt, x, y, z, s, seed, face) { var rn = rng(seed || 5), k;
    Kt.lathe(x, y, [[.04 * s, z], [.05 * s, z + .09 * s], [.058 * s, z + .095 * s], [.058 * s, z + .11 * s], [.052 * s, z + .11 * s], [.048 * s, z + .09 * s], [.0, z + .09 * s]], 22, M.china, 1, 0);
    for (k = 0; k < 9; k++) { var a = face == null ? k / 9 * TAU + rn() * .5 : face + (k / 8 - .5) * PI * .62 + (rn() - .5) * .15, L = (.12 + rn() * .1) * s, up = .5 + rn() * .7, b = [x + Math.cos(a) * .01 * s, y + Math.sin(a) * .01 * s, z + .09 * s], tip = [b[0] + Math.cos(a) * L * Math.cos(up), b[1] + Math.sin(a) * L * Math.cos(up), b[2] + L * Math.sin(up)];
      var mid = [(b[0] + tip[0]) / 2, (b[1] + tip[1]) / 2, (b[2] + tip[2]) / 2 + .02 * s]; Kt.sweep([b, mid, tip], .0018 * s, M.dark, 5, 0);
      var dir = nz(sub(tip, mid)), side = nz(cr(dir, [0, 0, 1])), lw = .022 * s, ll = .07 * s;
      Kt.sheet(function (u, v) { var along = v * ll, half = Math.sin(v * PI) * lw * (u - .5) * 2, droop = -v * v * .025 * s; return add(add(ma(tip, dir, along - ll * .15), mul(side, half)), [0, 0, droop + Math.abs(u - .5) * .006 * s]); }, 4, 6, M.cloth2, .0015); } };
  /* a small bedroom fireplace in a breast on a wall at x0 (facing +x): an iron insert with an arched opening, a mantel */
  F.smallFire = function (Kt, x0, cy, z) { var dx = .1, hw = .24;
    Kt.box(x0, cy - hw, z, x0 + dx, cy + hw, z + CEIL, M.wall, '', 'breast'); F.wrap(Kt, x0, cy - hw, cy + hw, dx, z, cy - .18, cy + .18);
    Kt.box(x0 + dx - .002, cy - .14, z, x0 + dx + .006, cy + .14, z + .235, M.iron);
    var pts = [[-.075, .015], [.075, .015], [.075, .12]], k; for (k = 1; k < 12; k++) { var a = k / 12 * PI; pts.push([Math.cos(a) * .075, .12 + Math.sin(a) * .075]); } pts.push([-.075, .12]);
    Kt.prism(x0 + dx + .006, .001, pts.map(function (p) { return [cy + p[0], z + p[1]]; }), M.ink);
    [.03, .05, .07].forEach(function (h2) { Kt.rod([x0 + dx + .012, cy - .06, z + h2], [x0 + dx + .012, cy + .06, z + h2], .003, 6, M.iron); });
    Kt.group(M.trim, function () { var B = function (a, b, c, d, e, f) { Kt.lock--; Kt.lock++; Kt.box(a, b, c, d, e, f); }; B(x0 + dx, cy - .18, z, x0 + dx + .02, cy - .14, z + .25); B(x0 + dx, cy + .14, z, x0 + dx + .02, cy + .18, z + .25); B(x0 + dx, cy - .18, z + .235, x0 + dx + .02, cy + .18, z + .27); });
    Kt.plate([x0 + dx - .004, cy, z + .27], [0, 1, 0], [1, 0, 0], [0, 0, 1], .42, .075, .014, .005, .004, M.trim, 2, 1);
    Kt.plate([x0 + dx, cy, z], [0, 1, 0], [1, 0, 0], [0, 0, 1], .4, .16, .008, .003, .004, M.stone, 0, 0);
    Kt.solid(x0, cy - hw, z, x0 + dx + .08, cy + hw, z + .02, 'hearth'); };

  /* ---------------------------------------------------------------- THE HOUSE */
  function build() {
    var Kt = new Kit(), mirrors = [], doors = [], lights = [], s, i;
    /* floors and ceilings */
    ROOMS.forEach(function (R, i) { var z = R.s * H, holes = R.k === 'landing' ? [HOLE] : [];
      boards(Kt, R.x0, R.y0, R.x1, R.y1, z, 11 + i * 17, holes);
      var cz = z + CEIL, rects = R.k === 'hall' ? [[R.x0, R.y0, HOLE.x0, R.y1], [HOLE.x0, R.y0, R.x1, HOLE.y0], [HOLE.x0, HOLE.y1, R.x1, R.y1]] : [[R.x0, R.y0, R.x1, R.y1]];
      Kt.group(M.ceil, function () { rects.forEach(function (q) { Kt.quad([q[0], q[1], cz], [q[2], q[1], cz], [q[2], q[3], cz], [q[0], q[3], cz], [0, 0, -1]); }); });
      /* a plain cornice where the ceiling meets the walls: a cove, one part round the room */
      Kt.group(M.trim, function () { var c = .022, run = function (a, b, o) { Kt.lock--; Kt.lock++; Kt.box(Math.min(a[0], b[0]) - (o[0] < 0 ? c : 0), Math.min(a[1], b[1]) - (o[1] < 0 ? c : 0), cz - c, Math.max(a[0], b[0]) + (o[0] > 0 ? c : 0), Math.max(a[1], b[1]) + (o[1] > 0 ? c : 0), cz, null, 't'); };
        if (R.k === 'hall' || R.k === 'landing') { /* the stairwell's sides take no cornice */ run([R.x0, R.y0], [R.x1, R.y0], [0, 1, 0]); run([R.x0, R.y1], [R.x1, R.y1], [0, -1, 0]); run([R.x0, R.y0 + c], [R.x0, R.y1 - c], [1, 0, 0]); run([R.x1, R.y0 + c], [R.x1, R.y1 - c], [-1, 0, 0]); }
        else { run([R.x0, R.y0], [R.x1, R.y0], [0, 1, 0]); run([R.x0, R.y1], [R.x1, R.y1], [0, -1, 0]); run([R.x0, R.y0 + c], [R.x0, R.y1 - c], [1, 0, 0]); run([R.x1, R.y0 + c], [R.x1, R.y1 - c], [-1, 0, 0]); } });
      skirting(Kt, R);
      var lp = R.k === 'hall' ? [-.12, .62] : R.k === 'landing' ? [.19, 1.76] : [(R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2], drop = R.k === 'landing' ? .34 : .16;
      F.pendant(Kt, lp[0], lp[1], cz, drop); lights.push({ p: [lp[0], lp[1], cz - drop], box: [R.x0 - .03, R.y0 - .03, z - .02, R.x1 + .03, R.y1 + .03, cz + .02], k: R.k, room: i });
      R.light = lights.length - 1; });
    /* the hall's light reaches up the stairwell, the landing's down it */
    /* the slabs: the ground, the upper floor (round the stairwell), the roof over it all */
    Kt.solid(X0, Y0 - .6, -.2, X1, Y1, 0, 'ground');
    [[X0, Y0, HOLE.x0, Y1], [HOLE.x0, Y0, X1, HOLE.y0], [HOLE.x0, HOLE.y1, X1, Y1], [HOLE.x1, HOLE.y0, X1, HOLE.y1]].forEach(function (q) { Kt.solid(q[0], q[1], CEIL, q[2], q[3], H, 'floor'); });
    Kt.solid(X0, Y0, H + CEIL, X1, Y1, 2.2, 'roof');
    /* the stairwell's sides: the slab's thickness, faced */
    Kt.group(M.trim, function () { Kt.lock--; Kt.lock++; Kt.box(HOLE.x0 - .006, HOLE.y0, CEIL - .002, HOLE.x0, HOLE.y1, H, null, 'tb'); Kt.box(HOLE.x0, HOLE.y0 - .006, CEIL - .002, HOLE.x1, HOLE.y0, H, null, 'tb'); });
    /* the walls of both storeys */
    for (s = 0; s < 2; s++) { var z0 = s * H, z1 = s * H + CEIL;
      wall(Kt, 'y', Y0, Y0 + EXT, X0, X1, z0, z1, doorHoles(s, 'y', Y0 + EXT / 2).concat(winHoles(s, 'y', -1)));
      wall(Kt, 'y', Y1 - EXT, Y1, X0, X1, z0, z1, winHoles(s, 'y', 1));
      wall(Kt, 'x', X0, X0 + EXT, Y0 + EXT, Y1 - EXT, z0, z1, winHoles(s, 'x', -1));
      wall(Kt, 'x', X1 - EXT, X1, Y0 + EXT, Y1 - EXT, z0, z1, winHoles(s, 'x', 1));
      [-HX, HX].forEach(function (x) { wall(Kt, 'x', x - INT / 2, x + INT / 2, Y0 + EXT - .02, Y1 - EXT + .02, z0, z1, doorHoles(s, 'x', x)); });
      [[X0 + EXT - .02, -HX - INT / 2 + .001], [HX + INT / 2 - .001, X1 - EXT + .02]].forEach(function (q) { wall(Kt, 'y', CY - INT / 2, CY + INT / 2, q[0], q[1], z0, z1, []); }); }
    /* the doors: frames, casings both sides, and the leaves (drawn apart) */
    DOORS.forEach(function (d) { var z = d.s * H, w = d.w, hw = w / 2 + .015, ht = DOOR.h + .015, t = d.t, a0 = d.at - t / 2, a1 = d.at + t / 2;
      /* the lining of the opening (jambs and head), the stops */
      Kt.group(M.trim, function () { var B = function (s0, s1, q0, q1, b0, b1) { Kt.lock--; Kt.lock++; if (d.ax === 'x') Kt.box(b0, s0, q0, b1, s1, q1); else Kt.box(s0, b0, q0, s1, b1, q1); };
        B(d.c - hw, d.c - hw + .008, z, z + ht, a0, a1); B(d.c + hw - .008, d.c + hw, z, z + ht, a0, a1); B(d.c - hw, d.c + hw, z + ht - .008, z + ht, a0, a1);
        B(d.c - hw + .008, d.c - hw + .016, z, z + ht - .008, d.at - .004, d.at + .004); B(d.c + hw - .016, d.c + hw - .008, z, z + ht - .008, d.at - .004, d.at + .004); B(d.c - hw + .008, d.c + hw - .008, z + ht - .016, z + ht - .008, d.at - .004, d.at + .004); });
      casing(Kt, d.ax, a1, 1, d.c, w + .03, z, z + ht); if (!d.front) casing(Kt, d.ax, a0, -1, d.c, w + .03, z, z + ht);
      else { /* the front door's step: a stone sill out onto the walk */ Kt.box(d.c - hw - .03, Y0 - .06, z - .03, d.c + hw + .03, Y0 + EXT / 2, z + .004, M.stone, '', 'sill'); }
      /* the threshold: a low hardwood sill between the rooms */
      if (!d.front) { if (d.ax === 'x') Kt.box(a0, d.c - hw + .008, z, a1, d.c + hw - .008, z + .006, M.dark); else Kt.box(d.c - hw + .008, a0, z, d.c + hw - .008, a1, z + .006, M.dark); }
      var hinge = d.ax === 'x' ? [d.at, d.c - w / 2, z + .004] : [d.c - w / 2, d.at, z + .004];
      doors.push({ k: d.k, s: d.s, ax: d.ax, hinge: hinge, yaw: d.ax === 'x' ? PI / 2 : 0, w: w, h: DOOR.h - .006, c: d.ax === 'x' ? [d.at, d.c, z] : [d.c, d.at, z], front: !!d.front,
        hole: d.ax === 'x' ? [d.at, d.c, z + .004 + .3425] : [d.c, d.at, z + .004 + .3425], box: d.ax === 'x' ? [a0, d.c - hw, z, a1, d.c + hw, z + ht] : [d.c - hw, a0, z, d.c + hw, a1, z + ht] }); });
    /* the windows: casing, stool and apron, the sashes, the mirror behind them, the curtains */
    WINS.forEach(function (wn, wi) { var z = wn.s * H, w = wn.w || WIN.w, sl = z + (wn.sill || WIN.sill), hd = z + WIN.head, out = wn.side, ax = wn.ax === 'y' ? 'y' : 'x';
      var inner = ax === 'y' ? (out < 0 ? Y0 + EXT : Y1 - EXT) : (out < 0 ? X0 + EXT : X1 - EXT), into = -out, outer = inner + out * EXT;
      var P = function (along, depth, zz) { return ax === 'y' ? [along, depth, zz] : [depth, along, zz]; };
      var Bx = function (s0, s1, d0, d1, q0, q1, m) { var a = Math.min(d0, d1), b = Math.max(d0, d1); if (ax === 'y') Kt.box(s0, a, q0, s1, b, q1, m); else Kt.box(a, s0, q0, b, s1, q1, m); };
      casing(Kt, ax, inner, into, wn.c, w, sl, hd, .034, .009, 1);
      /* the stool (the inner sill), its nose rounded; the apron under it */
      Kt.plate(P(wn.c, inner + into * .002, sl - .012), ax === 'y' ? [1, 0, 0] : [0, 1, 0], [0, 0, 1], ax === 'y' ? [0, into, 0] : [into, 0, 0], w + .1, .012, .036, .006, .004, M.trim, 3, 1);
      Bx(wn.c - w / 2 - .02, wn.c + w / 2 + .02, inner, inner + into * .008, sl - .06, sl - .012, M.trim);
      /* the reveal's lining */
      Kt.group(M.trim, function () { Kt.lock--; Kt.lock++; Bx(wn.c - w / 2, wn.c - w / 2 + .006, inner, outer - out * .004, sl, hd); Kt.lock--; Kt.lock++; Bx(wn.c + w / 2 - .006, wn.c + w / 2, inner, outer - out * .004, sl, hd); Kt.lock--; Kt.lock++; Bx(wn.c - w / 2, wn.c + w / 2, inner, outer - out * .004, hd - .006, hd); Kt.lock--; Kt.lock++; Bx(wn.c - w / 2, wn.c + w / 2, inner, outer - out * .004, sl, sl + .004); });
      /* two sashes, six panes each: stiles, rails, a meeting rail, the bars */
      var mid = (sl + .004 + hd - .006) / 2, sx0 = wn.c - w / 2 + .006, sx1 = wn.c + w / 2 - .006, dA = inner + out * .03, dB = inner + out * .052, sw = .014;
      [[sl + .004, mid + .006, dA], [mid - .006, hd - .006, dB]].forEach(function (sa, si) { var d0 = sa[2], d1 = sa[2] + out * .016, q0 = sa[0], q1 = sa[1];
        Kt.group(M.trim, function () { var B2 = function (a, b, c, e) { Kt.lock--; Kt.lock++; Bx(a, b, d0, d1, c, e); };
          B2(sx0, sx0 + sw, q0, q1); B2(sx1 - sw, sx1, q0, q1); B2(sx0 + sw, sx1 - sw, q0, q0 + (si ? .012 : .02)); B2(sx0 + sw, sx1 - sw, q1 - (si ? .02 : .012), q1);
          var ix0 = sx0 + sw, ix1 = sx1 - sw, iz0 = q0 + (si ? .012 : .02), iz1 = q1 - (si ? .02 : .012), k;
          for (k = 1; k < 3; k++) { var xx = ix0 + (ix1 - ix0) * k / 3; Kt.lock--; Kt.lock++; Bx(xx - .0035, xx + .0035, d0 + out * .003, d1 - out * .003, iz0, iz1); }
          Kt.lock--; Kt.lock++; Bx(ix0, ix1, d0 + out * .003, d1 - out * .003, (iz0 + iz1) / 2 - .0035, (iz0 + iz1) / 2 + .0035); });
        if (!si) [-1, 1].forEach(function (g) { F.knob(Kt, P(wn.c + g * w * .28, d0 - out * .001, q1 - .018), ax === 'y' ? [0, into, 0] : [into, 0, 0], .005); }); });
      /* the mirror: behind the sashes, near the outer face */
      var mp = outer - out * .014, mc = P(wn.c, mp, (sl + hd) / 2);
      mirrors.push({ c: mc, n: ax === 'y' ? [0, into, 0] : [into, 0, 0], u: ax === 'y' ? [1, 0, 0] : [0, 1, 0], hw: w / 2, hh: (hd - sl) / 2, s: wn.s, win: wi });
      /* the curtains: a rod over the casing, two drawn-back panels */
      var rz = hd + .07, rd = inner + into * .052; Kt.rod(P(wn.c - w / 2 - .09, rd, rz), P(wn.c + w / 2 + .09, rd, rz), .0045, 10, M.brass);
      [-1, 1].forEach(function (g) { Kt.sphere(P(wn.c + g * (w / 2 + .1), rd, rz), .008, M.brass, 12); Kt.cyl(P(wn.c + g * (w / 2 + .07), inner, rz), ax === 'y' ? [0, into, 0] : [into, 0, 0], .003, .052, 8, M.brass); });
      [-1, 1].forEach(function (g) { var top = rz - .006, bot = sl - .05, edge0 = wn.c + g * (w / 2 + .085), edge1 = wn.c + g * (w / 2 - .04);
        Kt.sheet(function (u, v) { var a = edge0 + (edge1 - edge0) * u * (1 - .55 * v * v), zz = top - v * (top - bot), dd = rd + into * (.006 + .008 * Math.sin(u * 11 + g) * (1 - .4 * v) + .01 * v * u); return P(a, dd, zz); }, 12, 10, M.cloth, .003);
        /* the tie-back */ Kt.sweep([P(edge0, inner + into * .002, bot + .17), P(edge0 + (edge1 - edge0) * .45, rd + into * .025, bot + .175), P(edge0 + (edge1 - edge0) * .5, rd + into * .012, bot + .17)], .003, M.cloth2, 6); }); });

    /* ------------------------------------------------ THE HALL AND THE STAIR */
    (function () { var k, r = ST.r, g = ST.g;
      for (k = 1; k < ST.n; k++) { var ys = ST.y0 + (k - 1) * g, ye = ys + g, zt = k * r;
        Kt.box(ST.x0, ys, (k - 1) * r, ST.x1, ye, zt - .01, M.trim, 'b', 'stair');
        Kt.plate([(ST.x0 + ST.x1) / 2 - .002, (ys + ye) / 2 - .004, zt - .01], [1, 0, 0], [0, 1, 0], [0, 0, 1], ST.x1 - ST.x0 + .01, g + .008, .01, .004, .002, M.dark, 2, 1);
        Kt.solid(ST.x0, ys, 0, ST.x1, ye, zt, 'stair'); }
      /* the top riser, into the landing's edge */
      Kt.box(ST.x0, ST.y1 - .004, (ST.n - 1) * r, ST.x1, ST.y1, H, M.trim, 'tb');
      /* the strings: closed along the wall, open on the hall side */
      var A = nz([0, g, r]), up = nz(cr([1, 0, 0], A));
      [[ST.x1 + .008, .016], [ST.x0 - .008, .016]].forEach(function (q) { var p0 = [q[0], ST.y0 - .02, .05], p1 = [q[0], ST.y1 + .01, H - r + .05], c = mul(add(p0, p1), .5); Kt.obox(c, A, [1, 0, 0], up, Math.hypot(p1[1] - p0[1], p1[2] - p0[2]) / 2 + .01, q[1] / 2, .045, M.dark); });
      /* the newels, the balusters (two a tread), the handrail */
      var nw = function (x, y, z0, z1) { var h = z1 - z0, p = .02; Kt.revolve([x, y, z0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[p, 0], [p, h * .18], [p * .7, h * .22], [p * .8, h * .3], [p * .55, h * .5], [p * .8, h * .7], [p * .7, h * .78], [p, h * .82], [p, h * .97], [p * .75, h]], 4, M.dark, 1, 1); Kt.sphere([x, y, z1 + .02], .019, M.dark, 16); Kt.lathe(x, y, [[.012, z1 - .002], [.015, z1 + .004], [.006, z1 + .008]], 16, M.dark, 1, 0); };
      nw(ST.x0 - .006, ST.y0 - .04, 0, .37); nw(ST.x0 - .006, ST.y1 + .005, ST.y1 > 0 ? CEIL - .2 : 0, H + .33);
      var bal = function (x, y, z0, z1) { var h = z1 - z0, p = .0055; Kt.revolve([x, y, z0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[p, 0], [p, h * .12], [p * .6, h * .16], [p * 1.05, h * .3], [p * .55, h * .62], [p * .85, h * .72], [p * .55, h * .82], [p, h * .86], [p, h]], 10, M.trim, 0, 0); };
      var rail = function (y) { return (y - ST.y0) / g * r + .3; };
      for (k = 1; k < ST.n; k++) { var y0 = ST.y0 + (k - 1) * g; [y0 + g * .3, y0 + g * .78].forEach(function (y) { if (y > ST.y0 && y < ST.y1 - .01) bal(ST.x0 + .004, y, k * r, rail(y) + r * .5 - .012); }); }
      Kt.sweep([[ST.x0 - .006, ST.y0 - .04, .33], [ST.x0 - .006, ST.y0 + .02, rail(ST.y0 + .02) + r * .5], [ST.x0 - .006, ST.y1 - .02, rail(ST.y1 - .02) + r * .5], [ST.x0 - .006, ST.y1 + .005, H + .3]], .0095, M.dark, 12);
      /* the landing's balustrade, round the stairwell */
      nw(HOLE.x0 - .006, HOLE.y0 - .004, CEIL - .2, H + .33);
      var lb = function (a, b) { var n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .036)), j; Kt.box(Math.min(a[0], b[0]) - .008, Math.min(a[1], b[1]) - .008, H, Math.max(a[0], b[0]) + .008, Math.max(a[1], b[1]) + .008, H + .018, M.dark);
        for (j = 1; j < n; j++) { var t = j / n; bal(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, H + .018, H + .29); }
        Kt.sweep([[a[0], a[1], H + .3], [b[0], b[1], H + .3]], .0095, M.dark, 12);
        Kt.solid(Math.min(a[0], b[0]) - .01, Math.min(a[1], b[1]) - .01, H, Math.max(a[0], b[0]) + .01, Math.max(a[1], b[1]) + .01, H + .32, 'rail'); };
      lb([HOLE.x0 - .006, HOLE.y0 - .004], [HOLE.x0 - .006, HOLE.y1 + .005]); lb([HOLE.x0 + .012, HOLE.y0 - .004], [HOLE.x1 - .004, HOLE.y0 - .004]);
      /* under the stair: a panelled side with a little cupboard door, and its end */
      var uy0 = ST.y0 + 4 * g, sideTop = function (y) { return Math.min(CEIL, (y - ST.y0) / g * r - .02); };
      Kt.prism(ST.x0 - .019, .006, [[uy0, 0], [ST.y1, 0], [ST.y1, sideTop(ST.y1)], [uy0, sideTop(uy0)]], M.trim);
      for (k = 4; k < ST.n; k++) { var ya = ST.y0 + (k - 1) * g; Kt.solid(ST.x0 - .016, Math.max(uy0, ya), 0, ST.x0, Math.min(ST.y1, ya + g), k * r - .03, 'under'); }
      Kt.solid(ST.x0 - .016, ST.y1, 0, ST.x1 + .015, ST.y1 + .012, CEIL, 'under');
      Kt.box(ST.x0, ST.y1, 0, ST.x1 + .015, ST.y1 + .01, CEIL - .002, M.trim, 'tb');
      Kt.plate([(ST.x0 + ST.x1) / 2, ST.y1 + .01, .2], [1, 0, 0], [0, 0, 1], [0, 1, 0], .2, .36, .01, .004, .003, M.trim);
      Kt.plate([(ST.x0 + ST.x1) / 2, ST.y1 + .02, .29], [1, 0, 0], [0, 0, 1], [0, 1, 0], .15, .14, .006, .01, .004, M.trim);
      Kt.plate([(ST.x0 + ST.x1) / 2, ST.y1 + .02, .12], [1, 0, 0], [0, 0, 1], [0, 1, 0], .15, .14, .006, .01, .004, M.trim);
      F.knob(Kt, [ST.x0 + .03, ST.y1 + .02, .21], [0, 1, 0], .007);
      /* the hall: a runner, a bench, the coat pegs and coats, the long clock */
      Kt.plate([-.17, 1.4, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], .24, 2.4, .004, .002, .004, M.cloth2, 1, 0);
      Kt.at(-.335, .36, 0, PI / 2, function () { Kt.box(-.12, -.025, .14, .12, .025, .155, M.dark, '', 'bench'); [-.1, .1].forEach(function (x) { Kt.box(x - .008, -.022, 0, x + .008, .022, .14, M.dark); }); Kt.box(-.1, -.004, .04, .1, .004, .05, M.dark); });
      Kt.box(-.37, .19, .52, -.36, .53, .565, M.dark); [.24, .32, .4, .48].forEach(function (y, j) { Kt.revolve([-.36, y, .54], [0, 1, 0], [0, 0, 1], [1, 0, 0], [[.004, 0], [.004, .02], [.007, .026], [.002, .03]], 10, M.brass, 0, 1);
        if (j === 0 || j === 2) F.coat(Kt, [-.33, y, .54], [0, 1, 0], [1, 0, 0], .34, j ? M.cloth : M.cloth2); });
      /* the long clock on the landing side of the hall, by the back */
      Kt.at(-.3, 2.6, 0, -PI / 2, function () { Kt.box(-.07, -.035, 0, .07, .035, .06, M.dark); Kt.box(-.055, -.028, .06, .055, .028, .42, M.dark); Kt.plate([0, .028, .25], [1, 0, 0], [0, 0, 1], [0, 1, 0], .07, .26, .006, .008, .004, M.dark);
        Kt.box(-.07, -.035, .42, .07, .035, .6, M.dark); Kt.revolve([0, .035, .52], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[.052, 0], [.052, .004], [.046, .008], [.0, .008]], 32, M.brass, 0, 1);
        Kt.revolve([0, .035, .52], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[.044, .002], [.044, .006], [0, .006]], 32, M.china, 0, 1);
        var hr; for (hr = 0; hr < 12; hr++) { var a = hr / 12 * TAU; Kt.box(Math.sin(a) * .036 - .002, .041, .52 + Math.cos(a) * .036 - .002, Math.sin(a) * .036 + .002, .043, .52 + Math.cos(a) * .036 + .002, M.ink); }
        Kt.bar([0, .044, .52], [Math.sin(.6) * .022, .044, .52 + Math.cos(.6) * .022], .003, .001, M.ink, [0, 1, 0]); Kt.bar([0, .045, .52], [Math.sin(3.4) * .032, .045, .52 + Math.cos(3.4) * .032], .002, .001, M.ink, [0, 1, 0]);
        Kt.box(-.078, -.04, .6, .078, .04, .62, M.dark); Kt.sweep([[-.06, .03, .62], [-.03, .03, .66], [0, .03, .645], [.03, .03, .66], [.06, .03, .62]], .006, M.dark, 8);
        [-.05, .05].forEach(function (x) { Kt.lathe(x, 0, [[.006, .62], [.006, .64], [.009, .65], [.002, .668]], 10, M.brass, 1, 1); });
        Kt.solid(-.07, -.035, 0, .07, .035, .62, 'clock'); }); })();

    /* ------------------------------------------------ THE PARLOUR: the fire, the chairs, the settee */
    (function () { var R = ROOMS[0], cy = (R.y0 + R.y1) / 2, x = R.x0;
      /* the chimney breast and the fireplace in it */
      Kt.box(x, cy - .26, 0, x + .13, cy + .26, CEIL, M.wall, '', 'breast'); F.wrap(Kt, x, cy - .26, cy + .26, .13, 0, cy - .2, cy + .2);
      Kt.box(x + .1, cy - .12, 0, x + .131, cy + .12, .23, M.ink, 'tb');
      Kt.group(M.stone, function () { Kt.lock--; Kt.lock++; Kt.box(x + .13, cy - .2, 0, x + .15, cy - .12, .3); Kt.lock--; Kt.lock++; Kt.box(x + .13, cy + .12, 0, x + .15, cy + .2, .3); Kt.lock--; Kt.lock++; Kt.box(x + .13, cy - .12, .23, x + .15, cy + .12, .3); });
      Kt.plate([x + .13, cy, .3], [0, 1, 0], [1, 0, 0], [0, 0, 1], .46, .1, .018, .006, .004, M.stone, 2, 1);
      Kt.plate([x + .13, cy, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1], .5, .22, .012, .004, .004, M.stone, 0, 0);
      /* the grate and its fire-dogs, a log or two */
      [-.07, .07].forEach(function (y) { Kt.sweep([[x + .11, cy + y, 0], [x + .15, cy + y, .03], [x + .17, cy + y, .07], [x + .175, cy + y, .085]], .006, M.iron, 8); Kt.sphere([x + .176, cy + y, .09], .009, M.brass, 12); });
      Kt.box(x + .1, cy - .09, .04, x + .155, cy + .09, .046, M.iron); [-.06, -.02, .02, .06].forEach(function (y) { Kt.box(x + .1, cy + y - .003, .046, x + .155, cy + y + .003, .075, M.iron); });
      Kt.cyl([x + .115, cy - .075, .06], [0, 1, 0], .016, .15, 12, M.dark); Kt.cyl([x + .14, cy - .06, .085], [.2, 1, .25], .013, .12, 12, M.dark);
      /* the fender, the fire irons */
      Kt.sweep([[x + .13, cy - .23, .012], [x + .3, cy - .22, .012], [x + .32, cy, .012], [x + .3, cy + .22, .012], [x + .13, cy + .23, .012]], .006, M.brass, 8);
      Kt.lathe(x + .16, cy + .22, [[.014, .012], [.014, .018], [.003, .022], [.003, .2], [.008, .205], [.002, .215]], 12, M.brass, 1, 1);
      [[0, .012], [.012, -.008]].forEach(function (o) { Kt.rod([x + .16 + o[0], cy + .22 + o[1], .2], [x + .155 + o[0] * 2, cy + .2 + o[1], .03], .0025, 6, M.iron); });
      /* on the mantel: the clock, two candlesticks, a jug */
      Kt.at(x + .18, cy, .318, -PI / 2, function () { Kt.plate([0, -.02, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], .09, .04, .012, .004, .003, M.dark, 2, 1); Kt.revolve([0, -.02, .012], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[.035, 0], [.036, .01], [.03, .07], [.02, .09], [.0, .1]], 4, M.dark, 1, 1);
        Kt.revolve([0, .0, .055], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[.02, 0], [.02, .002], [.017, .004], [0, .004]], 24, M.brass, 0, 1); Kt.revolve([0, .004, .055], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[.016, 0], [.016, .002], [0, .002]], 24, M.china, 0, 1); });
      F.candle(Kt, x + .17, cy - .17, .318); F.candle(Kt, x + .17, cy + .17, .318); F.jug(Kt, x + .16, cy + .1, .318, .8, M.china);
      /* the armchairs either side of the fire, a settee facing it, a low table, the rug */
      var arm = function () { var w = .26, d = .24, sz = .14;
        [[-w / 2 + .02, -d / 2 + .02], [w / 2 - .02, -d / 2 + .02], [w / 2 - .02, d / 2 - .02], [-w / 2 + .02, d / 2 - .02]].forEach(function (p) { Kt.lathe(p[0], p[1], [[.008, 0], [.012, .015], [.009, .035], [.011, .05]], 12, M.dark, 1, 1); });
        Kt.cushion([0, 0, .05], [1, 0, 0], [0, 1, 0], [0, 0, 1], w, d, .06, .02, M.cloth2);
        Kt.cushion([0, -.01, .1], [1, 0, 0], [0, 1, 0], [0, 0, 1], w - .08, d - .05, .05, .02, M.cloth);
        Kt.cushion([0, d / 2 - .03, .1], [1, 0, 0], [0, 0, 1], [0, -1, 0], w, .26, .05, .025, M.cloth2);
        [-1, 1].forEach(function (g) { Kt.cushion([g * (w / 2 - .02), 0, .1], [0, 1, 0], [0, 0, 1], [g, 0, 0], d - .02, .11, .04, .02, M.cloth2);
          Kt.cyl([g * (w / 2 - .02) - .02, -d / 2 + .005, .205], [0, 1, 0], .022, d - .03, 16, M.cloth2); /* the wings */ Kt.cushion([g * (w / 2 - .03), d / 2 - .06, .3], [0, 1, 0], [0, 0, 1], [g, 0, 0], .08, .14, .025, .03, M.cloth2); });
        Kt.solid(-w / 2, -d / 2, 0, w / 2, d / 2, sz, 'arm'); };
      Kt.at(x + .42, cy - .47, 0, -PI * 5 / 6, function () { F.armchair(Kt); }); Kt.at(x + .42, cy + .47, 0, -PI / 6, function () { F.armchair(Kt); });
      Kt.at(x + .95, cy, 0, -PI / 2, function () { F.settee(Kt); });
      Kt.at(x + .62, cy, 0, 0, function () { F.table(Kt, .18, .3, .1, M.dark); F.bowl(Kt, 0, .05, .1, .03, .02, M.china); F.book(Kt, -.04, -.1, .1, .07, .1, .012, M.cloth); F.book(Kt, -.035, -.095, .112, .06, .09, .01, M.dark); });
      Kt.plate([x + .62, cy, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1], .78, .46, .005, .002, .02, M.cloth2, 1, 0);
      Kt.plate([x + .62, cy, .005], [0, 1, 0], [1, 0, 0], [0, 0, 1], .66, .34, .003, .002, .015, M.cloth, 1, 0);
      /* a lamp on a stand by the window, a bookcase against the hall wall */
      Kt.lathe(R.x0 + .1, R.y0 + .1, [[.04, 0], [.04, .01], [.012, .02], [.006, .03], [.006, .44], [.012, .45], [.004, .46]], 16, M.dark, 1, 1);
      Kt.lathe(R.x0 + .1, R.y0 + .1, [[.075, .4], [.045, .5], [.044, .5], [.072, .4]], 24, M.paper, 0, 0);
      Kt.at(R.x1 - .06, R.y0 + .27, 0, PI / 2, function () { F.bookcase(Kt, .36, .1, .62, 5, 3); }); })();

    /* ------------------------------------------------ THE KITCHEN: the range, the dresser, the sink and pump, the table */
    (function () { var R = ROOMS[1], x = R.x0, cy = 2.2;
      /* the range in the chimney's recess */
      Kt.group(M.wall, function () { Kt.lock--; Kt.lock++; Kt.box(x, cy - .26, 0, x + .13, cy - .18, CEIL, null, '', 'breast'); Kt.lock--; Kt.lock++; Kt.box(x, cy + .18, 0, x + .13, cy + .26, CEIL, null, '', 'breast'); Kt.lock--; Kt.lock++; Kt.box(x, cy - .18, .5, x + .13, cy + .18, CEIL, null, '', 'breast'); }); F.wrap(Kt, x, cy - .26, cy + .26, .13, 0, cy - .18, cy + .18);
      Kt.plate([x + .13, cy, .5], [0, 1, 0], [0, 0, -1], [1, 0, 0], .52, .04, .012, .004, .003, M.trim, 0, 0);
      Kt.at(x + .11, cy, 0, -PI / 2, function () { var w = .34, d = .2, h = .28;
        Kt.box(-w / 2, -d / 2, .02, w / 2, d / 2 - .03, h - .012, M.iron, '', 'range');
        [-w / 2 + .02, w / 2 - .02].forEach(function (xx) { Kt.box(xx - .015, -d / 2 + .01, 0, xx + .015, -d / 2 + .04, .02, M.iron); });
        Kt.plate([0, -.008, h - .012], [1, 0, 0], [0, 1, 0], [0, 0, 1], w, d - .01, .012, .003, .004, M.iron, 0, 1);
        [-.08, .08].forEach(function (xx) { var k; for (k = 0; k < 3; k++) Kt.revolve([xx, 0, h], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[.05 - k * .015, 0], [.05 - k * .015, .002 + k * .0012], [.045 - k * .015, .003 + k * .0012]], 24, M.iron, 0, 1); });
        /* the oven door, the fire door with its draught, the ash door */
        Kt.plate([.07, d / 2 - .03, .15], [1, 0, 0], [0, 0, 1], [0, 1, 0], .15, .16, .01, .004, .006, M.iron, 0, 0); Kt.sweep([[.01, d / 2 - .02, .2], [.01, d / 2 - .005, .2], [.13, d / 2 - .005, .2], [.13, d / 2 - .02, .2]], .004, M.brass, 8);
        Kt.plate([-.09, d / 2 - .03, .18], [1, 0, 0], [0, 0, 1], [0, 1, 0], .11, .1, .01, .004, .006, M.iron, 0, 0); Kt.revolve([-.09, d / 2 - .02, .18], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[.025, 0], [.025, .003], [0, .003]], 20, M.brass, 0, 1);
        Kt.plate([-.09, d / 2 - .03, .07], [1, 0, 0], [0, 0, 1], [0, 1, 0], .11, .06, .008, .003, .004, M.iron, 0, 0);
        Kt.rod([-w / 2 - .01, d / 2 + .005, .245], [w / 2 + .01, d / 2 + .005, .245], .005, 10, M.brass); [-w / 2 + .01, w / 2 - .01].forEach(function (xx) { Kt.rod([xx, d / 2 - .03, .245], [xx, d / 2 + .005, .245], .003, 6, M.brass); });
        Kt.sheet(function (u, v) { return [-.03 + u * .08, d / 2 + .007 + .004 * Math.sin(u * 7), .245 - v * .12]; }, 6, 8, M.china, .002);
        /* the flue up into the breast */
        Kt.cyl([0, -.04, h], [0, 0, 1], .028, .5 - h, 18, M.iron); Kt.lathe(0, -.04, [[.036, .44], [.036, .46], [.03, .47]], 18, M.iron, 1, 1);
        /* the kettle and a pan on the hob */
        Kt.lathe(-.08, 0, [[.03, h + .003], [.04, h + .02], [.038, h + .045], [.02, h + .062], [.012, h + .064], [.012, h + .07], [.005, h + .074]], 22, M.iron, 1, 1);
        Kt.sweep([[-.11, 0, h + .025], [-.135, 0, h + .045], [-.145, 0, h + .065]], [.008, .005, .003], M.iron, 8);
        Kt.sweep([[-.1, 0, h + .058], [-.095, 0, h + .1], [-.065, 0, h + .1], [-.06, 0, h + .058]], .0035, M.iron, 8);
        Kt.lathe(.08, 0, [[.04, h + .003], [.045, h + .045], [.043, h + .046], [.038, h + .006]], 24, M.iron, 1, 0); Kt.cyl([.12, 0, h + .04], [1, 0, 0], .006, .09, 8, M.iron); });
      /* the dresser against the cross wall: cupboards and drawers below, the plate rack above */
      Kt.at(-1.15, R.y0 + .1, 0, 0, function () { var w = .5, d = .18;
        F.chest(Kt, w, d, .29, [{ z0: .2, z1: .265, n: 3 }, { z0: .045, z1: .19, n: 2, door: 1 }], M.wood);
        Kt.group(M.wood, function () { Kt.lock--; Kt.lock++; Kt.box(-w / 2 + .01, -d / 2 + .02, .29, -w / 2 + .025, -d / 2 + .075, .74); Kt.lock--; Kt.lock++; Kt.box(w / 2 - .025, -d / 2 + .02, .29, w / 2 - .01, -d / 2 + .075, .74); Kt.lock--; Kt.lock++; Kt.box(-w / 2 + .01, -d / 2 + .02, .29, w / 2 - .01, -d / 2 + .03, .72); });
        Kt.box(-w / 2, -d / 2 + .01, .72, w / 2, -d / 2 + .09, .75, M.wood);
        [.42, .55, .66].forEach(function (z, j) { Kt.box(-w / 2 + .025, -d / 2 + .03, z - .008, w / 2 - .025, -d / 2 + .075, z, M.wood); Kt.box(-w / 2 + .025, -d / 2 + .07, z + .012, w / 2 - .025, -d / 2 + .074, z + .02, M.wood);
          var k; for (k = 0; k < 6; k++) { var px = -w / 2 + .06 + k * (w - .12) / 5; if (j === 2 && k % 2) { F.jug(Kt, px, -d / 2 + .05, z, .65, M.china); continue; } F.plate(Kt, [px, -d / 2 + .055, z + .033], nz([0, 1, .25]), .033); } });
        [-.15, -.05, .05, .15].forEach(function (px) { Kt.revolve([px, -d / 2 + .075, .4], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[.002, 0], [.002, -.012], [.004, -.014]], 6, M.brass, 1, 1);
          Kt.lathe(px, -d / 2 + .065, [[.012, .355], [.016, .37], [.017, .385], [.015, .388], [.01, .36]], 18, M.china, 1, 0); Kt.sweep([[px + .016, -d / 2 + .065, .38], [px + .026, -d / 2 + .065, .372], [px + .016, -d / 2 + .065, .362]], .002, M.china, 6); }); });
      /* the sink under the window: a stone basin on two piers, the pump on its block beside it, a draining board */
      Kt.at(-1.14, R.y1 - .1, 0, PI, function () {
        Kt.group(M.stone, function () { Kt.lock--; Kt.lock++; Kt.box(-.15, -.07, 0, -.1, .07, .17); Kt.lock--; Kt.lock++; Kt.box(.1, -.07, 0, .15, .07, .17); });
        Kt.revolve([0, 0, .17], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[-.008, 0], [0, .008], [0, .062], [-.004, .066], [-.012, .066], [-.015, .06], [-.015, .022], [-.022, .016], [-.07, .016]], 16, M.stone, 1, 1, { hw: .17, hh: .08, r: .012 });
        Kt.solid(-.17, -.08, 0, .17, .08, .236, 'sink'); Kt.box(-.27, -.05, 0, -.2, .02, .24, M.stone, '', 'pump');
        Kt.lathe(-.235, -.015, [[.022, .24], [.022, .26], [.016, .27], [.016, .38], [.02, .39], [.02, .4], [.008, .41]], 18, M.iron, 1, 1);
        Kt.sweep([[-.215, -.015, .35], [-.17, -.015, .345], [-.14, -.015, .32]], [.008, .007, .006], M.iron, 10);
        Kt.sweep([[-.24, -.0, .405], [-.25, .04, .44], [-.24, .09, .45], [-.22, .12, .445]], [.006, .005, .004, .004], M.iron, 8);
        Kt.box(.17, -.07, .222, .32, .08, .232, M.wood); var k; for (k = 0; k < 6; k++) Kt.box(.18 + k * .024, -.065, .232, .19 + k * .024, .075, .235, M.wood); Kt.box(.29, -.07, 0, .31, .06, .222, M.wood);
        F.bowl(Kt, .25, 0, .235, .04, .03, M.china); Kt.box(-.06, -.03, .186, .02, .04, .19, M.cloth); });
      /* the scrubbed table and four chairs */
      Kt.at(-1.14, 2.25, 0, 0, function () { F.table(Kt, .62, .3, .25, M.wood, M.trim);
        Kt.at(-.15, -.2, 0, PI, function () { F.ladderChair(Kt); }); Kt.at(.15, -.2, 0, PI, function () { F.ladderChair(Kt); }); Kt.at(-.15, .2, 0, 0, function () { F.ladderChair(Kt); }); Kt.at(.36, 0, 0, -PI / 2 + .25, function () { F.ladderChair(Kt); });
        F.bowl(Kt, 0, 0, .25, .06, .035, M.china); [[-.012, -.008], [.014, .004], [0, .016], [-.01, .014]].forEach(function (e) { Kt.revolve([e[0], e[1], .262], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[0, -.009], [.0075, -.006], [.0085, 0], [.007, .007], [0, .012]], 14, M.china, 0, 0); });
        Kt.cushion([.18, .03, .25], [1, 0, 0], [0, 1, 0], [0, 0, 1], .09, .055, .045, .025, M.paper); Kt.box(.12, -.06, .25, .25, .0, .256, M.dark);
        F.jug(Kt, -.2, .05, .25, 1, M.china); Kt.lathe(-.13, .08, [[.012, .25], [.014, .27], [.012, .29], [.015, .3], [.0, .3]], 16, M.china, 1, 0); });
      /* the pans on a rail over the range's side, the salt box, a broom in the corner */
      Kt.rod([x + .005, 2.5, .62], [x + .2, 2.5, .62], .004, 8, M.iron);
      [.04, .1, .16].forEach(function (o, j) { Kt.sweep([[x + o, 2.5, .62], [x + o, 2.5 + .005, .6]], .002, M.iron, 6); Kt.revolve([x + o, 2.5 + .012, .56 - j * .01], [1, 0, 0], [0, 0, 1], [0, -1, 0], [[.04 - j * .006, .004], [.04 - j * .006, .016], [.037 - j * .006, .017], [0, .016]], 22, M.iron, 0, 0); });
      Kt.box(R.x1 - .02, R.y1 - .06, .45, R.x1, R.y1 - .02, .5, M.wood); Kt.sweep([[R.x1 - .03, R.y1 - .03, 0], [R.x1 - .04, R.y1 - .035, .55]], .004, M.wood, 6); Kt.revolve([R.x1 - .03, R.y1 - .03, .0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[.006, 0], [.02, .005], [.024, .05], [.01, .09], [.005, .1]], 12, M.paper, 1, 1); })();

    /* ------------------------------------------------ THE STUDY: the desk, the books, the lamp */
    (function () { var R = ROOMS[2];
      Kt.at(1.14, R.y0 + .14, 0, 0, function () { var w = .44, d = .2, h = .25; Kt.at(-.155, 0, 0, 0, function () { F.chest(Kt, .13, d, h - .02, [{ z0: .17, z1: .22 }, { z0: .1, z1: .16 }, { z0: .03, z1: .09 }], M.wood, { notop: 1 }); });
        Kt.at(.155, 0, 0, 0, function () { F.chest(Kt, .13, d, h - .02, [{ z0: .17, z1: .22 }, { z0: .1, z1: .16 }, { z0: .03, z1: .09 }], M.wood, { notop: 1 }); });
        Kt.plate([0, 0, h - .02], [1, 0, 0], [0, 1, 0], [0, 0, 1], w + .04, d + .02, .02, .006, .006, M.wood, 2, 1);
        Kt.plate([0, 0, h], [1, 0, 0], [0, 1, 0], [0, 0, 1], w - .06, d - .04, .002, .001, .004, M.cloth2, 0, 0);
        Kt.box(-.2, -d / 2 + .01, h, .2, -d / 2 + .02, h + .12, M.wood); Kt.box(-.2, -d / 2 + .02, h + .1, .2, -d / 2 + .06, h + .11, M.wood); [-.12, -.04, .04, .12].forEach(function (xx) { Kt.box(xx - .004, -d / 2 + .02, h, xx + .004, -d / 2 + .06, h + .1, M.wood); });
        [-.16, -.08, 0, .08].forEach(function (xx, j) { Kt.box(xx, -d / 2 + .025, h + .002, xx + .05 - j * .005, -d / 2 + .055, h + .02 + j * .004, M.paper); });
        Kt.lathe(.14, .02, [[.03, h], [.03, h + .006], [.008, h + .012], [.006, h + .12], [.01, h + .125]], 18, M.brass, 1, 1); Kt.lathe(.14, .02, [[.012, h + .19], [.05, h + .13], [.052, h + .126], [.014, h + .186]], 24, M.china, 0, 0);
        Kt.box(-.08, .01, h + .002, .06, .07, h + .005, M.paper); Kt.box(-.07, .012, h + .005, .05, .065, h + .006, M.paper); Kt.lathe(-.12, .04, [[.012, h], [.012, h + .016], [.005, h + .02], [.004, h + .024]], 12, M.glass, 1, 1);
        Kt.sweep([[-.1, .05, h + .007], [-.06, .03, h + .007]], .0018, M.dark, 6);
        Kt.solid(-w / 2 - .02, -d / 2, 0, w / 2 + .02, d / 2, h, 'desk');
        Kt.at(0, .2, 0, 0, function () { F.ladderChair(Kt, M.dark); }); });
      Kt.at(R.x1 - .06, (R.y0 + R.y1) / 2 + .32, 0, PI / 2, function () { F.bookcase(Kt, .4, .1, .7, 6, 9); });
      Kt.at(R.x0 + .06, (R.y0 + R.y1) / 2 + .35, 0, -PI / 2, function () { F.bookcase(Kt, .36, .1, .7, 6, 21); });
      Kt.plate([(R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2 + .1, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], .7, .6, .004, .002, .01, M.cloth2, 1, 0);
      /* a globe of the stars on a stand (the stars, not the world: rings only) */
      Kt.at(R.x0 + .2, R.y1 - .2, 0, 0, function () { Kt.lathe(0, 0, [[.04, 0], [.04, .01], [.008, .02], [.006, .2], [.012, .21]], 16, M.dark, 1, 1);
        Kt.revolve([0, 0, .27], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[.062, -.003], [.062, .003], [.056, .003], [.056, -.003]], 40, M.brass, 0, 0); Kt.revolve([0, 0, .27], [0, 1, 0], [0, 0, 1], [1, 0, 0], [[.054, -.002], [.054, .002], [.05, .002], [.05, -.002]], 40, M.brass, 0, 0);
        Kt.revolve([0, 0, .27], nz([1, 0, .4]), [0, 1, 0], nz([-.4, 0, 1]), [[.058, -.003], [.058, .003], [.052, .003], [.052, -.003]], 40, M.brass, 0, 0); Kt.solid(-.06, -.06, 0, .06, .06, .3, 'globe'); }); })();

    /* ------------------------------------------------ THE PANTRY: shelves, jars, crocks, a barrel, sacks */
    (function () { var R = ROOMS[3], rn = rng(41);
      var shelf = function (x0, y0, x1, y1, z, d) { Kt.box(x0, y0, z - .012, x1, y1, z, M.wood); };
      [.18, .36, .54, .72].forEach(function (z, j) { shelf(R.x1 - .14, R.y0 + .02, R.x1, R.y1 - .02, z); shelf(R.x0 + .25, R.y0, R.x1 - .14, R.y0 + .12, z);
        var k; for (k = 0; k < 7; k++) { var y = R.y0 + .08 + k * .17 + rn() * .04, x = R.x1 - .07; if (rn() < .2) continue;
          if (rn() < .5) { Kt.lathe(x, y, [[.025, z], [.03, z + .012], [.03, z + .07], [.022, z + .082], [.02, z + .09]], 18, M.glass, 1, 0); Kt.lathe(x, y, [[.022, z + .086], [.024, z + .094], [.0, z + .097]], 18, M.cloth, 0, 0); Kt.sweep([[x - .024, y, z + .086], [x + .024, y, z + .086]], .0015, M.ink, 4); }
          else { Kt.lathe(x, y, [[.03, z], [.04, z + .03], [.04, z + .06], [.03, z + .085], [.033, z + .09]], 20, M.china, 1, 1); Kt.sweep([[x, y - .045, z + .07], [x, y - .05, z + .05]], .004, M.china, 6); } }
        for (k = 0; k < 5; k++) { var xx = R.x0 + .32 + k * .14 + rn() * .03, yy = R.y0 + .06; if (rn() < .25) continue; Kt.lathe(xx, yy, [[.02, z], [.024, z + .01], [.024, z + .055], [.012, z + .07], [.01, z + .085], [.012, z + .088]], 16, rn() < .5 ? M.glass : M.china, 1, 1); } });
      [R.x1 - .14, R.x1 - .01].forEach(function (xx) { Kt.box(xx - .001, R.y0 + .019, 0, xx + .013, R.y0 + .041, .741, M.wood); Kt.box(xx - .001, R.y1 - .041, 0, xx + .013, R.y1 - .019, .741, M.wood); });
      Kt.solid(R.x1 - .14, R.y0, 0, R.x1, R.y1, .74, 'shelves'); Kt.solid(R.x0 + .25, R.y0, .1, R.x1 - .14, R.y0 + .12, .74, 'shelves');
      /* the barrel: staves bulged, three hoops, a lid */
      Kt.at(R.x0 + .16, R.y0 + .17, 0, 0, function () { var p = [], k; for (k = 0; k <= 10; k++) { var t = k / 10; p.push([.07 + .014 * Math.sin(t * PI), t * .26]); } Kt.lathe(0, 0, p, 24, M.wood, 1, 0);
        Kt.lathe(0, 0, [[.068, .26], [.068, .262], [0, .262]], 24, M.wood, 0, 1); [.03, .13, .23].forEach(function (z) { var r = .07 + .014 * Math.sin(z / .26 * PI) + .002; Kt.lathe(0, 0, [[r, z - .008], [r + .002, z - .006], [r + .002, z + .006], [r, z + .008]], 24, M.iron, 0, 0); });
        var s2; for (s2 = 0; s2 < 16; s2++) { var a = s2 / 16 * TAU; Kt.bar([Math.cos(a) * .0705, Math.sin(a) * .0705, .01], [Math.cos(a) * .0835, Math.sin(a) * .0835, .13], .0012, .0012, M.dark); Kt.bar([Math.cos(a) * .0835, Math.sin(a) * .0835, .13], [Math.cos(a) * .0705, Math.sin(a) * .0705, .25], .0012, .0012, M.dark); }
        Kt.solid(-.085, -.085, 0, .085, .085, .26, 'barrel'); F.bowl(Kt, 0, 0, .262, .045, .02, M.china); });
      /* sacks of flour and meal against the cross wall */
      [[R.x0 + .5, R.y1 - .12], [R.x0 + .68, R.y1 - .1], [R.x0 + .58, R.y1 - .1]].forEach(function (p, j) { Kt.at(p[0], p[1], j === 2 ? .17 : 0, j * .4, function () { Kt.cushion([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], .16, .12, .18, .05, M.paper);
          Kt.sweep([[-.05, -.03, .17], [0, -.035, .19], [.05, -.03, .17]], .004, M.ink, 6); }); });
      Kt.solid(R.x0 + .4, R.y1 - .2, 0, R.x0 + .78, R.y1, .35, 'sacks');
      /* hams and a string of onions from a hook in the ceiling */
      [R.x0 + .4, R.x0 + .56].forEach(function (xx, j) { Kt.cyl([xx, 1.95, CEIL - .1], [0, 0, 1], .0015, .1, 6, M.ink); Kt.revolve([xx, 1.95, CEIL - .1], [1, 0, 0], [0, 1, 0], [0, 0, -1], [[0, 0], [.02, .02], [.04, .08], [.035, .14], [.0, .17]], 16, j ? M.cloth2 : M.dark, 0, 0); }); })();

    /* ------------------------------------------------ YOUR ROOM: a bed, the stand where the ball lies, a wardrobe */
    var ballAt; (function () { var R = ROOMS[5], z = H;
      Kt.at(R.x0 + .62, R.y1 - .02, z, PI, function () { F.bed(Kt, .32, .7, 5); });
      Kt.at(R.x0 + .36, R.y1 - .12, z, PI, function () { F.chest(Kt, .14, .12, .2, [{ z0: .13, z1: .175 }, { z0: .03, z1: .12, door: 1 }], M.wood); F.candle(Kt, -.035, 0, .2); });
      /* the ball's stand: a turned pedestal by the bed, its cup at the top */
      Kt.at(R.x0 + 1.0, R.y1 - .4, z, 0, function () { Kt.lathe(0, 0, [[.05, 0], [.05, .012], [.042, .018], [.016, .03], [.012, .2], [.02, .21], [.016, .23], [.03, .245], [.035, .26]], 24, M.dark, 1, 0);
        Kt.lathe(0, 0, [[.035, .26], [.03, .262], [.018, .252], [0, .25]], 24, M.dark, 0, 0); Kt.solid(-.05, -.05, 0, .05, .05, .26, 'stand'); });
      ballAt = [R.x0 + 1.0, R.y1 - .4, z + .25 + .05];
      Kt.at(R.x1 - .095, R.y0 + .27, z, PI / 2, function () { var w = .34, d = .17, h = .66;
        Kt.box(-w / 2, -d / 2, .03, w / 2, d / 2, h, M.wood, '', 'wardrobe'); Kt.box(-w / 2 + .006, -d / 2 + .006, 0, w / 2 - .006, d / 2 - .006, .03, M.dark);
        Kt.box(-w / 2 - .012, -d / 2 - .006, h, w / 2 + .012, d / 2 + .012, h + .014, M.wood); Kt.box(-w / 2 - .006, -d / 2, h + .014, w / 2 + .006, d / 2 + .006, h + .03, M.wood);
        [-1, 1].forEach(function (g) { var c = [g * (w / 4 - .002), d / 2, .36]; Kt.plate(c, [1, 0, 0], [0, 0, 1], [0, 1, 0], w / 2 - .016, .6, .006, .003, .003, M.wood); Kt.plate([c[0], d / 2 + .006, .52], [1, 0, 0], [0, 0, 1], [0, 1, 0], w / 2 - .07, .2, .006, .012, .004, M.wood); Kt.plate([c[0], d / 2 + .006, .22], [1, 0, 0], [0, 0, 1], [0, 1, 0], w / 2 - .07, .26, .006, .012, .004, M.wood);
          F.knob(Kt, [g * .016, d / 2 + .012, .37], [0, 1, 0], .008); }); });
      Kt.at(R.x0 + .25, R.y0 + .3, z, PI * .8, function () { F.ladderChair(Kt); Kt.sheet(function (u, v) { return [-.07 + u * .14, .07 + .01 * Math.sin(u * 8), .33 - v * .16 + .01 * Math.sin(u * 5)]; }, 8, 6, M.cloth, .003); });
      Kt.revolve([R.x0 + .66, R.y0 + .5, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[.2, 0], [.2, .003], [.195, .005], [0, .005]], 40, M.cloth2, 0, 0);
      [.06, .1, .14, .17].forEach(function (r) { Kt.revolve([R.x0 + .66, R.y0 + .5, z + .005], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[r + .006, 0], [r + .006, .001], [r, .001], [r, 0]], 40, M.cloth, 0, 0); }); })();

    /* ------------------------------------------------ THE BIG BEDROOM: the double bed, the chest of drawers, the washstand */
    (function () { var R = ROOMS[6], z = H;
      Kt.at((R.x0 + R.x1) / 2 + .05, R.y0 + .04, z, 0, function () { F.bed(Kt, .5, .7, 8); });
      Kt.at((R.x0 + R.x1) / 2 + .05, R.y0 + .86, z, 0, function () { Kt.box(-.2, -.07, 0, .2, .07, .02, M.dark); Kt.box(-.2, -.07, .02, .2, .07, .15, M.wood, '', 'chest'); Kt.revolve([0, 0, .15], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[0, 0], [0, .015], [-.01, .02]], 16, M.wood, 0, 1, { hw: .2, hh: .07, r: .004 }); [-.14, .14].forEach(function (xx) { Kt.box(xx - .02, .07, .03, xx + .02, .074, .14, M.iron); }); Kt.box(-.012, .07, .1, .012, .078, .15, M.brass); });
      Kt.at(R.x1 - .09, R.y0 + .21, z, PI / 2, function () { F.chest(Kt, .36, .16, .34, [{ z0: .26, z1: .31, n: 2 }, { z0: .19, z1: .25 }, { z0: .115, z1: .18 }, { z0: .04, z1: .105 }], M.wood);
        /* a swing glass on it: a real mirror, on its stand */
        Kt.box(-.12, -.04, .34, -.11, -.02, .5, M.wood); Kt.box(.11, -.04, .34, .12, -.02, .5, M.wood); Kt.box(-.13, -.05, .34, .13, -.0, .35, M.wood);
        Kt.revolve([0, -.03, .45], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[0, -.006], [0, .006], [-.012, .006], [-.012, -.006]], 16, M.wood, 0, 0, { hw: .09, hh: .085, r: .02 }); F.jug(Kt, .1, .03, .34, .7, M.china); F.candle(Kt, -.1, .03, .34); });
      mirrors.push({ c: [R.x1 - .09 + .03, R.y0 + .21, z + .45], n: [-1, 0, 0], u: [0, 1, 0], hw: .078, hh: .073, s: 1, swing: 1 });
      Kt.at(R.x0 + .08, R.y1 - .17, z, PI / 2, function () { F.table(Kt, .26, .13, .26, M.wood, M.stone); F.bowl(Kt, 0, 0, .26, .06, .03, M.china); F.jug(Kt, 0, .0, .265, 1.3, M.china); Kt.box(-.13, -.065, .07, .13, .065, .08, M.wood);
        Kt.sheet(function (u, v) { return [-.13 - .006 - .002 * Math.sin(v * 7), -.05 + u * .1, .25 - v * .13]; }, 6, 8, M.china, .002); });
      Kt.revolve([(R.x0 + R.x1) / 2 + .05, R.y0 + .5, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[.4, 0], [.4, .003], [.39, .005], [0, .005]], 4, M.cloth2, 0, 0); })();

    /* ------------------------------------------------ THE BOX ROOM: trunks, crates, a covered chair, a rocking chair */
    (function () { var R = ROOMS[7], z = H, rn = rng(77);
      var trunk = function (w, d, h) { Kt.box(-w / 2, -d / 2, 0, w / 2, d / 2, h, M.dark, '', 'trunk');
        var k, pts = []; for (k = 0; k <= 10; k++) { var a = k / 10 * PI; pts.push([-Math.cos(a) * d / 2, Math.sin(a) * d * .28]); }
        Kt.part(M.dark); Kt.sg = ++Kt.sgN; for (k = 0; k < 10; k++) Kt.quad([-w / 2, pts[k][0], h + pts[k][1]], [w / 2, pts[k][0], h + pts[k][1]], [w / 2, pts[k + 1][0], h + pts[k + 1][1]], [-w / 2, pts[k + 1][0], h + pts[k + 1][1]], [0, (pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2 + .001]); Kt.sg = 0;
        [-1, 1].forEach(function (g) { for (k = 1; k < 10; k++) Kt.tri([g * w / 2, 0, h], [g * w / 2, pts[k][0], h + pts[k][1]], [g * w / 2, pts[k + 1][0], h + pts[k + 1][1]], [g, 0, 0]); });
        [-w / 3, w / 3].forEach(function (xx) { Kt.box(xx - .012, -d / 2 - .002, .002, xx + .012, d / 2 + .002, h + .002, M.iron); Kt.sweep(pts.map(function (p) { return [xx, p[0] * 1.03, h + p[1] * 1.04]; }), .003, M.iron, 6, 0); });
        Kt.box(-.02, -d / 2 - .006, h - .035, .02, -d / 2, h + .005, M.brass); [-1, 1].forEach(function (g) { Kt.sweep([[g * w / 2, -.03, h * .7], [g * (w / 2 + .012), 0, h * .64], [g * w / 2, .03, h * .7]], .003, M.iron, 6); }); };
      Kt.at(R.x0 + .25, R.y1 - .14, z, 0, function () { trunk(.32, .16, .14); }); Kt.at(R.x0 + .25, R.y1 - .14, z + .19, .1, function () { trunk(.24, .13, .1); });
      var crate = function (s) { var k; Kt.box(-s / 2 + .012, -s / 2 + .012, .004, s / 2 - .012, s / 2 - .012, s - .012, M.ink, '', 'crate'); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (g) { Kt.box(g[0] * s / 2 - .009, g[1] * s / 2 - .009, 0, g[0] * s / 2 + .009, g[1] * s / 2 + .009, s - .008, M.wood); });
        for (k = 0; k < 3; k++) { var zz = .012 + k * (s - .03) / 3; [[0, -s / 2], [0, s / 2]].forEach(function (o) { Kt.box(-s / 2, o[1] - .004, zz, s / 2, o[1] + .004, zz + (s - .03) / 3 * .62, M.wood); }); [[-s / 2], [s / 2]].forEach(function (o) { Kt.box(o[0] - .004, -s / 2 + .004, zz + .005, o[0] + .004, s / 2 - .004, zz + .005 + (s - .02) / 3.6 * .66, M.wood); }); }
        Kt.box(-s / 2, -s / 2, s - .008, s / 2, s / 2, s, M.wood); };
      Kt.at(R.x1 - .15, R.y1 - .15, z, .05, function () { crate(.2); }); Kt.at(R.x1 - .16, R.y1 - .15, z + .2, -.15, function () { crate(.16); }); Kt.at(R.x1 - .38, R.y1 - .13, z, .3, function () { crate(.18); });
      /* a chair under a dust sheet */
      Kt.at(R.x1 - .2, R.y0 + .35, z, 0, function () { Kt.sheet(function (u, v) { var a = u * TAU, c = Math.cos(a), sn = Math.sin(a), sq = 1 / Math.pow(Math.pow(Math.abs(c), 6) + Math.pow(Math.abs(sn), 6), 1 / 6), bk = Math.max(0, Math.min(1, (sn - .15) / .55)), back = bk * bk * (3 - 2 * bk), top = .22 + .19 * back, R, z;
          if (v < .4) { var w2 = v / .4; R = .115 * Math.sin(w2 * PI / 2); z = top + .012 * Math.cos(w2 * PI / 2) - .01 * w2 * w2; } else { var w3 = (v - .4) / .6; R = .115 + .025 * w3 + .012 * Math.sin(a * 7 + 1) * w3 * w3; z = (top - .01) * (1 - w3) + .004; }
          return [c * sq * R, sn * sq * R, z]; }, 40, 16, M.china, .003);
        Kt.solid(-.12, -.12, 0, .12, .12, .34, 'sheet'); });
      /* the rocking chair */
      Kt.at(R.x0 + .4, R.y0 + .4, z, PI * .15, function () { var w = .15; [-1, 1].forEach(function (g) { var pts = [], k; for (k = 0; k <= 10; k++) { var t = (k / 10 - .5) * 1.1; pts.push([g * w / 2, Math.sin(t) * .26, .27 - Math.cos(t) * .26 + .01]); } Kt.sweep(pts, .006, M.wood, 8);
          Kt.rod([g * w / 2, -.08, .02], [g * w / 2, -.08, .15], .007, 10, M.wood); Kt.rod([g * w / 2, .07, .015], [g * w / 2, .1, .4], .007, 10, M.wood); Kt.sweep([[g * w / 2, -.09, .23], [g * w / 2, 0, .24], [g * w / 2, .085, .23]], .006, M.wood, 8); Kt.rod([g * w / 2, -.08, .15], [g * w / 2, -.09, .23], .005, 8, M.wood); });
        Kt.plate([0, -.005, .15], [1, 0, 0], [0, 1, 0], [0, 0, 1], w + .01, .16, .012, .005, .01, M.wood, 2, 1); var k; for (k = 0; k < 6; k++) Kt.rod([-w / 2 + .01 + k * (w - .02) / 5, .08, .17], [-w / 2 + .01 + k * (w - .02) / 5, .095, .38], .0035, 6, M.wood);
        Kt.sweep([[-w / 2, .1, .39], [0, .105, .405], [w / 2, .1, .39]], .008, M.wood, 8); Kt.solid(-w / 2 - .01, -.1, 0, w / 2 + .01, .12, .16, 'rocker'); });
      /* a pile of picture frames against the wall, faces in */
      [0, 1, 2].forEach(function (k) { Kt.at(R.x0 + .03 + k * .012, R.y0 + .8, z, -PI / 2, function () { Kt.obox([0, -.006, .12 + k * .01], [1, 0, 0], nz([0, 1, -.18]), nz([0, .18, 1]), .1 - k * .015, .006, .12 + k * .01, k % 2 ? M.dark : M.wood); }); }); })();

    /* ------------------------------------------------ THE BATHROOM: the tub on its feet, the washstand and glass, the rail */
    (function () { var R = ROOMS[8], z = H;
      Kt.at(R.x0 + .36, R.y1 - .16, z, 0, function () { var L = .56, w = .24, h = .2;
        Kt.revolve([0, 0, .035], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[-.025, 0], [-.008, .03], [0, .1], [.006, h - .045], [.008, h - .035], [.008, h - .03], [.0, h - .028], [-.012, h - .03], [-.02, h - .06], [-.03, .05], [-.05, .02], [-.2, .018]], 32, M.china, 1, 0, { hw: L / 2 - .01, hh: w / 2 - .01, r: .1 });
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (g) { var px = g[0] * (L / 2 - .06), py = g[1] * (w / 2 - .04); Kt.sweep([[px, py, .05], [px + g[0] * .012, py + g[1] * .01, .025], [px + g[0] * .02, py + g[1] * .016, .01]], [.012, .009, .007], M.iron, 10); Kt.sphere([px + g[0] * .022, py + g[1] * .018, .007], .008, M.iron, 10); });
        Kt.lathe(-L / 2 + .04, -.035, [[.008, h], [.008, h + .04], [.006, h + .05]], 10, M.brass, 1, 1); Kt.lathe(-L / 2 + .04, .035, [[.008, h], [.008, h + .04], [.006, h + .05]], 10, M.brass, 1, 1);
        Kt.sweep([[-L / 2 + .04, -.035, h + .05], [-L / 2 + .04, 0, h + .08], [-L / 2 + .04, .035, h + .05]], .005, M.brass, 8); Kt.sweep([[-L / 2 + .04, 0, h + .075], [-L / 2 + .08, 0, h + .07], [-L / 2 + .09, 0, h + .04]], .005, M.brass, 8);
        [-.035, .035].forEach(function (yy) { Kt.revolve([-L / 2 + .04, yy, h + .05], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[.002, 0], [.002, .006], [.012, .008], [.0, .012]], 4, M.china, 0, 1); });
        Kt.solid(-L / 2, -w / 2, 0, L / 2, w / 2, h, 'tub'); });
      /* the washstand with its basin, and a glass on the wall over it (a mirror too) */
      Kt.at(R.x1 - .1, (R.y0 + R.y1) / 2 - .2, z, PI / 2, function () { F.chest(Kt, .32, .16, .26, [{ z0: .2, z1: .24, n: 2 }, { z0: .04, z1: .19, n: 2, door: 1 }], M.wood, { top: M.stone });
        F.bowl(Kt, 0, .0, .26, .07, .035, M.china); F.jug(Kt, .0, .0, .27, 1.2, M.china); Kt.box(-.13, .07, .26, -.06, .08, .27, M.china);
        Kt.box(-.16, -.085, .26, .16, -.075, .34, M.stone);
        Kt.revolve([0, -.078, .5], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[0, 0], [0, .014], [-.014, .014], [-.014, 0]], 16, M.wood, 0, 0, { hw: .12, hh: .1, r: .01 });
        Kt.revolve([0, -.078, .5], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[-.014, .014], [-.02, .008]], 16, M.wood, 0, 0, { hw: .12, hh: .1, r: .01 }); });
      mirrors.push({ c: [R.x1 - .1 + .078 - .002, (R.y0 + R.y1) / 2 - .2, z + .5], n: [-1, 0, 0], u: [0, 1, 0], hw: .106, hh: .086, s: 1, wall: 1 });
      /* the towel rail and its towels, the chair, the slatted mat */
      Kt.at(R.x0 + .78, R.y1 - .07, z, 0, function () { [-.12, .12].forEach(function (xx) { Kt.lathe(xx, 0, [[.012, 0], [.012, .01], [.006, .02], [.005, .3], [.009, .31], [.004, .32]], 12, M.wood, 1, 1); }); Kt.rod([-.12, 0, .28], [.12, 0, .28], .005, 10, M.wood); Kt.rod([-.12, 0, .14], [.12, 0, .14], .005, 10, M.wood);
        Kt.sheet(function (u, v) { return [-.1 + u * .17, (v < .5 ? -1 : 1) * .008, .285 - (v < .5 ? v : 1 - v) * .36]; }, 8, 10, M.china, .003); Kt.solid(-.13, -.02, 0, .13, .02, .32, 'rail'); });
      Kt.at((R.x0 + R.x1) / 2 - .05, R.y1 - .36, z, 0, function () { var k; for (k = 0; k < 7; k++) Kt.box(-.12, -.08 + k * .025, .004, .12, -.068 + k * .025, .012, M.wood); Kt.box(-.1, -.085, 0, -.09, .09, .004, M.wood); Kt.box(.09, -.085, 0, .1, .09, .004, M.wood); });
      Kt.at(R.x0 + .78, R.y0 + .25, z, PI * 1.2, function () { F.ladderChair(Kt); }); })();

    /* ------------------------------------------------ THE SECOND PASS: what the walls and corners were missing */
    (function () { var R, X = [1, 0, 0], Y = [0, 1, 0], mX = [-1, 0, 0], mY = [0, -1, 0];
      /* the parlour: a glass over the mantel (a mirror), a picture, a plant by the door */
      R = ROOMS[0]; var pcy = (R.y0 + R.y1) / 2;
      Kt.revolve([R.x0 + .13 + .001, pcy, .62], [0, 1, 0], [0, 0, 1], [1, 0, 0], [[0, 0], [0, .014], [-.01, .018], [-.02, .014], [-.024, .006]], 16, M.trim, 0, 0, { hw: .19, hh: .15, r: .006 });
      mirrors.push({ c: [R.x0 + .13 + .003, pcy, .62], n: [1, 0, 0], u: [0, 1, 0], hw: .168, hh: .128, s: 0, over: 1 });
      F.picture(Kt, [-1.14, R.y1, .55], [1, 0, 0], mY, .22, .17); F.plant(Kt, R.x1 - .16, R.y1 - .16, 0, 1.1, 11, -2.36);
      /* the kitchen: a shelf of jars and a clock on the hall wall */
      R = ROOMS[1]; F.shelf(Kt, [R.x1, 1.75, .56], [0, 1, 0], mX, .3, .07);
      [1.64, 1.71, 1.79, 1.86].forEach(function (y, j) { Kt.lathe(R.x1 - .035, y, [[.018, .56], [.022, .57], [.022, .62], [.016, .632], [.016, .64], [0, .64]], 16, j % 2 ? M.glass : M.china, 1, 1); });
      F.wallClock(Kt, [R.x1, 2.64, .62], [0, -1, 0], mX, .055);
      /* the study: an armchair, a lamp on a stand, a picture */
      R = ROOMS[2]; Kt.at(1.6, .56, 0, PI * .75, function () { F.armchair(Kt); });
      Kt.lathe(R.x1 - .1, R.y0 + .12, [[.04, 0], [.04, .01], [.012, .02], [.006, .03], [.006, .44], [.012, .45], [.004, .46]], 16, M.dark, 1, 1); Kt.lathe(R.x1 - .1, R.y0 + .12, [[.075, .4], [.045, .5], [.044, .5], [.072, .4]], 24, M.paper, 0, 0);
      F.picture(Kt, [.62, R.y0, .52], [1, 0, 0], Y, .2, .24);
      /* the hall: a table by the front door with its lamp and bowl, an umbrella stand, a picture */
      R = ROOMS[4]; Kt.at(.31, .34, 0, PI / 2, function () { F.table(Kt, .26, .1, .24, M.dark); Kt.lathe(-.06, 0, [[.025, .24], [.025, .25], [.008, .26], [.006, .32], [.01, .33]], 16, M.brass, 1, 1); Kt.lathe(-.06, 0, [[.012, .4], [.045, .33], [.046, .328], [.014, .396]], 24, M.paper, 0, 0); F.bowl(Kt, .06, 0, .24, .035, .02, M.china); });
      Kt.lathe(-.31, .17, [[.03, 0], [.034, .02], [.032, .17], [.035, .18], [.029, .175], [.026, .02]], 20, M.iron, 1, 0);
      Kt.sweep([[-.315, .165, .03], [-.32, .16, .25], [-.33, .15, .27], [-.34, .155, .26]], .004, M.dark, 6); Kt.sweep([[-.3, .175, .03], [-.295, .18, .23]], .005, M.cloth2, 6);
      F.picture(Kt, [R.x0, 1.47, .5], [0, 1, 0], X, .24, .3);
      /* the landing: a linen chest, a picture over it, a plant at the front window */
      R = ROOMS[9]; Kt.at(R.x0 + .07, 1.47, H, -PI / 2, function () { F.chest(Kt, .32, .12, .24, [{ z0: .15, z1: .215, n: 2 }, { z0: .04, z1: .14, door: 1, n: 2 }], M.wood); F.bowl(Kt, .08, 0, .24, .035, .02, M.china); });
      F.picture(Kt, [R.x0, 1.47, H + .52], [0, 1, 0], X, .26, .2); F.plant(Kt, .22, .27, H, .95, 19, 2.36);
      /* your room: a fireplace, a picture over the bed, a shelf of books */
      R = ROOMS[5]; F.smallFire(Kt, R.x0, .785, H); F.picture(Kt, [-1.23, R.y1, H + .52], [1, 0, 0], mY, .2, .15);
      F.shelf(Kt, [R.x1, 1.2, H + .5], [0, 1, 0], mX, .3, .07); Kt.at(R.x1 - .036, 1.2, H + .5, PI / 2, function () { F.books(Kt, -.13, .13, -.028, .05, 0, .07, 33); });
      /* the big bedroom: its fireplace, a picture over the bed, an armchair by the fire */
      R = ROOMS[6]; F.smallFire(Kt, R.x0, 2.2, H); F.picture(Kt, [-1.09, R.y0, H + .55], [1, 0, 0], Y, .26, .18);
      Kt.at(R.x0 + .42, 2.62, H, -PI * .7, function () { F.armchair(Kt); });
      /* the bathroom: a dressing gown on a hook, a small cabinet */
      R = ROOMS[8]; Kt.revolve([1.0, R.y0, H + .62], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[.004, 0], [.004, .025], [.007, .03], [.002, .034]], 10, M.brass, 0, 1); F.coat(Kt, [1.0, R.y0 + .03, H + .62], [1, 0, 0], Y, .5, M.china);
      Kt.at(1.5, R.y0 + .05, H + .42, 0, function () { Kt.box(-.07, -.045, 0, .07, .05, .16, M.wood); Kt.box(-.075, -.05, .16, .075, .055, .172, M.wood); Kt.plate([0, .05, .08], [1, 0, 0], [0, 0, 1], [0, 1, 0], .12, .13, .006, .01, .004, M.wood); F.knob(Kt, [.045, .058, .08], [0, 1, 0], .006); });
      /* plaster roses round every lamp's flex */
      lights.map(function (l) { return [l.p[0], l.p[1], l.box[5] - .02]; }).forEach(function (l) { Kt.lathe(l[0], l[1], [[0, l[2] - .012], [.018, l[2] - .012], [.03, l[2] - .009], [.05, l[2] - .006], [.07, l[2] - .002], [.07, l[2]]], 32, M.ceil, 0, 0);
        Kt.lathe(l[0], l[1], [[.052, l[2] - .0055], [.056, l[2] - .008], [.06, l[2] - .0045]], 32, M.ceil, 0, 0); }); })();
    /* behind every mirror, its silver: what a mirror shows when it is not drawn as one (far off, or in another mirror) */
    mirrors.forEach(function (q) { var c = ma(q.c, q.n, -.002), u = q.u, v = nz(cr(q.n, u)); Kt.part(M.glass); Kt.quad(ma(ma(c, u, -q.hw), v, -q.hh), ma(ma(c, u, q.hw), v, -q.hh), ma(ma(c, u, q.hw), v, q.hh), ma(ma(c, u, -q.hw), v, q.hh), q.n); });
    var mesh = Kt.done();
    return { mesh: mesh, solids: Kt.solids, mirrors: mirrors, doors: doors, lights: lights, rooms: ROOMS, ball: ballAt, start: { p: [ROOMS[5].x0 + .9, ROOMS[5].y1 - .7, H], yaw: PI * .62 },
      leaf: leaf(DOOR.w - .006, DOOR.h - .006), frontLeaf: leaf(DOOR.fw - .006, DOOR.h - .006), M: M, H: H, CEIL: CEIL, bounds: [X0, Y0, X1, Y1], stair: ST, hole: HOLE };
  }
  function ballMesh() { var Kt = new Kit(); Kt.sphere([0, 0, 0], 1, M.ball, 40); return Kt.done(); }
  /* THE GAME'S SPHERE (2026-12-02, owner: "The ball's not the same as the same ball"): the game's look in this house's
     terms, radius 1. Its 80 faces (the icosahedron split once) each a part of its own, so the outline pass draws the
     triangles; the 12 holes at the icosahedron's corners sunk a little and dark, each its own part too */
  function sphereMesh() { var g = (1 + Math.sqrt(5)) / 2, V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(nz),
      F0 = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]],
      F1 = [], HA = .2, DIP = .06, N = 14, P = [], Nn = [], A = [];
    F0.forEach(function (f) { var a = V[f[0]], b = V[f[1]], c = V[f[2]], ab = nz(add(a, b)), bc = nz(add(b, c)), ca = nz(add(c, a)); F1.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); });
    var near = function (p) { var best = 9, k; for (k = 0; k < 12; k++) { var t = Math.acos(Math.max(-1, Math.min(1, dot(p, V[k])))); if (t < best) best = t; } return best; };
    var at = function (p) { var q = nz(p), t = near(q), s = t < HA ? 1 - DIP * Math.cos(t / HA * PI / 2) : 1; return mul(q, s); };
    var hole = function (p) { var q = nz(p), k; for (k = 0; k < 12; k++) if (dot(q, V[k]) > Math.cos(HA)) return k; return -1; };
    F1.forEach(function (f, fi) { var a = f[0], b = f[1], c = f[2], pt = function (i, j) { var u = i / N, v = j / N; return [a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v, a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v]; },
        put = function (p, q, r) { var cen = nz(add(add(p, q), r)), h = hole(cen), m = h >= 0 ? M.dark : M.ball, id = 90000 + (h >= 0 ? 200 + h : 1 + fi)/* clear of the house's own part ids */;
          [p, q, r].forEach(function (x) { var w = at(x), n = nz(x); P.push(w[0], w[1], w[2]); Nn.push(n[0], n[1], n[2]); A.push(m, id); }); }, i, j;
      for (i = 0; i < N; i++) for (j = 0; j < N - i; j++) { put(pt(i, j), pt(i + 1, j), pt(i, j + 1)); if (j < N - i - 1) put(pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)); } });
    return { pos: new Float32Array(P), nrm: new Float32Array(Nn), att: new Float32Array(A), n: P.length / 3, ids: 212 }; }
  /* A SOCKET ON ITS OWN (THE TUTORIAL, 2026-11-26): the door's hole and collar, for a wall, a range or the high hole over
     a door. Its face looks along +y from the origin; the page turns it into place and lights its disc or not */
  function socketMesh() { var Kt = new Kit(), hr = .03;
    Kt.revolve([0, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0], [[hr + .018, -.002], [hr + .018, .003], [hr + .012, .0075], [hr + .003, .0075], [hr, .0035], [hr, -.008]], 28, M.brass, 0, 0);
    Kt.part(M.hole); var n = 28, k; for (k = 0; k < n; k++) { var a0 = k / n * TAU, a1 = (k + 1) / n * TAU; Kt.tri([0, .0015, 0], [Math.cos(a0) * hr, .0015, Math.sin(a0) * hr], [Math.cos(a1) * hr, .0015, Math.sin(a1) * hr], [0, 1, 0]); }
    return Kt.done(); }
  /* THE STAIR GATE: a low gate across the head of the stair, its hinge at the origin, running along +x, spindles turned */
  function gateMesh(W) { var Kt = new Kit(), h = .3, k;
    Kt.group(M.dark, function () { var B = function (a, b, c, d) { Kt.lock--; Kt.lock++; Kt.box(a, -.009, c, b, .009, d); }; B(0, .02, 0, h); B(W - .02, W, 0, h); B(.02, W - .02, .015, .035); B(.02, W - .02, h - .03, h - .01); });
    Kt.sweep([[0, 0, h - .01], [W * .5, 0, h + .02], [W, 0, h - .01]], .008, M.dark, 10);
    for (k = 1; k < 8; k++) { var x = .02 + (W - .04) * k / 8, p = .0045, hh = h - .065; Kt.revolve([x, 0, .035], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[p, 0], [p, hh * .12], [p * .6, hh * .18], [p * 1.1, hh * .4], [p * .6, hh * .7], [p, hh * .85], [p, hh]], 10, M.trim, 0, 0); }
    [.06, h - .06].forEach(function (z) { Kt.cyl([0, 0, z - .02], [0, 0, 1], .006, .04, 10, M.brass); });
    Kt.box(W - .012, -.016, h * .55, W + .006, .016, h * .55 + .03, M.brass);
    return Kt.done(); }

  root.FARM = { build: build, ball: ballMesh, sphere: sphereMesh, socket: socketMesh, gate: gateMesh, M: M };
})(typeof window !== 'undefined' ? window : globalThis);
