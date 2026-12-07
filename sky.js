/* THE SKY (owner, 2026-12-06: "lets make the sky better. the most beautiful background of stars you have ever seen").
   Black and white, as the game is: the sky keeps the theme's own tone and every light in it is the ink.

   What was there (index.html gmLookStars): 2400 stars of three sizes, all nearly as bright as each other, and a faint
   even smudge for a band. What is here, in its place (?sky=0 shows the sky as it was):

     THE RIVER       the band is a galaxy seen from inside: brightest and widest toward its centre, thinning to almost
                     nothing on the far side, in clouds, and split along its middle by dark lanes of dust that branch and
                     wander. Worked out once (mwAt) into a small picture (K.map) and drawn on a strip of the dome.
     ITS STARS       tens of thousands of faint stars dealt by the same picture, so they crowd where the clouds are bright
                     and thin out in the dust: the light and the grain agree.
     THE DEEP FIELD  thousands more over the whole sphere, most of them faint, more of them toward the river.
     THE NEAR STARS  the game's own 2400 (their places are not touched: the Spire's figures and the fall's streaks read
                     them) dealt true magnitudes: many small, fewer middling, a handful bright, and the brightest carry
                     a soft halo and a thin equal-armed plus of light.
     THINGS TO FIND  a tight cluster of seven, a ball of old stars, a twin knot in the river, two small clouds off the
                     river's far side and one small spindle of light.

   All of it turns with the sky (the page hands the turn in), twinkles star by star, is cut by a building's arrival as
   the stars always were, and fades with the same light (A) as the old field: the fall, the long exposure, the way in.

   This file is the sky's own numbers, pictures and programs, and nothing of the game's rules: the page (index.html
   gmSkyNew) says when, where the eye is and how bright. The picture is worked out in short slices from page load on, so
   no frame waits for it; if a run begins first, the river fades in when it is ready (K.fadeIn).
   No apostrophe in any shader string. Runs in node too (test/rigs/skyprev.cjs draws it without the game). */
var LAB_SKY = (function () {
  'use strict';
  var K = {
    on: !(typeof location !== 'undefined' && /[?&]sky=0/.test(location.search)),
    pole: [0.42, 0.55, 0.72],          /* the river's pole, where the look's band had it */
    coreAt: 28,                        /* its centre: degrees along the river from the river's highest point */
    map: { w: 1024, h: 256, lat: 0.72 },/* the picture: all the way round, and this far (radians) to each side */
    glow: 0.5,                         /* the river's light at its very brightest, as a share of the ink */
    fadeIn: 2.5,                       /* seconds the river takes to come up, if a run began before it was ready */
    deep: 12000, band: 44000,          /* how many: the deep field, the river's own */
    flare: 20, flareS: [3.6, 8], flareX: 6,/* the brightest near stars: how many, their size, how many sizes wide their light reaches */
    tw: [0.10, 0.36],                  /* twinkle: how deep (each star its own) */
    /* THE RING BLINKS (owner, the same day, of the new sky: "lets have some ring blinks from the stars"): now and then
       one of the brighter near stars in view flashes and lets go a thin ring of light that widens and fades.
       gap: seconds between them; dur: how long one lasts; size: how wide it gets (a star's units across); a: its light
       as it leaves; w: its line (pixels on a laptop screen); max: how many at once; from: how many of the brightest
       may blink; flash: the star's own flare as it goes, its size and light. Not under reduced motion, not in the fall */
    blink: { gap: [1.1, 3.0], dur: [1.1, 1.9], size: [20, 44], a: 0.8, w: 1.3, max: 5, from: 420, flash: [9, 0.55] }
  };

  /* ---- numbers that repeat: one generator, one noise ---- */
  function rng(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function hsi(x, y, z) { var n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return (n ^ (n >>> 16)) >>> 0; }
  function grd(h, x, y, z) { h = h >>> 28; var u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z); return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); }
  /* smooth noise, 0 to 1 (about .5 in the middle): slopes dealt to the grid's corners, so no grain of the grid shows */
  function vn(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi,
      u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10), w = zf * zf * zf * (zf * (zf * 6 - 15) + 10),
      a = grd(hsi(xi, yi, zi), xf, yf, zf), b = grd(hsi(xi + 1, yi, zi), xf - 1, yf, zf), c = grd(hsi(xi, yi + 1, zi), xf, yf - 1, zf), d = grd(hsi(xi + 1, yi + 1, zi), xf - 1, yf - 1, zf),
      e = grd(hsi(xi, yi, zi + 1), xf, yf, zf - 1), f = grd(hsi(xi + 1, yi, zi + 1), xf - 1, yf, zf - 1), g = grd(hsi(xi, yi + 1, zi + 1), xf, yf - 1, zf - 1), h = grd(hsi(xi + 1, yi + 1, zi + 1), xf - 1, yf - 1, zf - 1),
      x0 = a + (b - a) * u, x1 = c + (d - c) * u, x2 = e + (f - e) * u, x3 = g + (h - g) * u, y0 = x0 + (x1 - x0) * v, y1 = x2 + (x3 - x2) * v;
    return Math.min(1, Math.max(0, 0.5 + 0.62 * (y0 + (y1 - y0) * w)));
  }
  function fbm(x, y, z, o) { var s = 0, a = 0.5, t = 0, i; for (i = 0; i < o; i++) { s += a * vn(x, y, z); t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; z = z * 2.03 + 3.3; a *= 0.5; } return s / t; }
  function sm(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  /* ---- the river's own frame: N its pole, C toward its centre, W a quarter turn on along it ---- */
  var FR = null;
  function frame() {
    if (FR) return FR;
    var p = K.pole, l = Math.hypot(p[0], p[1], p[2]), N = [p[0] / l, p[1] / l, p[2] / l],
      t = [-N[1] * N[0], 1 - N[1] * N[1], -N[1] * N[2]], tl = Math.hypot(t[0], t[1], t[2]); t = [t[0] / tl, t[1] / tl, t[2] / tl];/* the river's highest point */
    var h = [N[1] * t[2] - N[2] * t[1], N[2] * t[0] - N[0] * t[2], N[0] * t[1] - N[1] * t[0]], a = K.coreAt * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a),
      C = [t[0] * ca + h[0] * sa, t[1] * ca + h[1] * sa, t[2] * ca + h[2] * sa], W = [N[1] * C[2] - N[2] * C[1], N[2] * C[0] - N[0] * C[2], N[0] * C[1] - N[1] * C[0]];
    return (FR = { N: N, C: C, W: W });
  }
  /* l along the river from its centre (radians, either way), b off it: the place in the sky, a unit vector */
  function dir(l, b) { var F = frame(), cb = Math.cos(b), x = cb * Math.cos(l), y = cb * Math.sin(l), z = Math.sin(b); return [F.C[0] * x + F.W[0] * y + F.N[0] * z, F.C[1] * x + F.W[1] * y + F.N[1] * z, F.C[2] * x + F.W[2] * y + F.N[2] * z]; }

  /* ---- THE RIVER: its light at l, b (0 to about 1), dust and all ---- */
  function mwAt(l, b) {
    var cb = Math.cos(b), x = cb * Math.cos(l), y = cb * Math.sin(l), z = Math.sin(b);
    /* its middle wanders a little, as a warped disc does */
    var bb = b - 0.03 * Math.sin(2 * l + 1.1) - 0.08 * (fbm(x * 1.4 + 7, y * 1.4 + 3, z * 1.4, 2) - 0.5);
    var core = Math.exp(-(l * l) / 1.3), near = Math.exp(-(l * l) / 0.55);
    var sig = 0.075 * (1 + 0.55 * near);/* wider toward the centre */
    /* everything below is read through one slow swirl, so clouds and dust curl instead of lying in rows */
    var wx = x + 0.16 * (fbm(x * 2.2 + 3, y * 2.2 + 21, z * 2.2 + 8, 2) - 0.5), wy = y + 0.16 * (fbm(x * 2.2 + 14, y * 2.2 + 6, z * 2.2 + 30, 2) - 0.5), wz = z + 0.07 * (fbm(x * 2.2 + 40, y * 2.2 + 11, z * 2.2 + 2, 2) - 0.5);
    /* the disc: a bright spine in a soft shoulder; brightest toward the centre; in clouds */
    var sw = sig * (0.62 + 0.8 * fbm(x * 1.9 + 23, y * 1.9 + 4, 0.5, 2));/* the shoulder swells and narrows along the river, so its outer edge is no straight line */
    var disc = 0.62 * Math.exp(-Math.abs(bb) / sig) + 0.38 * Math.exp(-Math.abs(bb) / (1.25 * sw));/* both fall away for ever, never to an edge: a river with a rim reads as a bank of cloud */
    var cl = fbm(wx * 2.4 + 11, wy * 2.4 + 5, wz * 6 + 2, 4), cl2 = fbm(wx * 6 + 2, wy * 6 + 8, wz * 13 + 6, 3);
    var out = sm(0.1, 0.3, Math.abs(bb)), cf = (0.3 + 1.5 * sm(0.3, 0.7, cl)) * (0.72 + 0.56 * cl2);/* the clouds are the river's own: out on its shoulders the light is even, or it reads as weather */
    var I = disc * (0.15 + 0.85 * core) * (cf + (0.85 - cf) * out);
    /* the bulge: the swelling round the centre */
    I += 1.05 * Math.exp(-(l * l) / 0.115 - (bb * bb) / 0.02) * (0.7 + 0.6 * cl2);
    /* the dust: soft billows, feathered at their edges. Thick along the middle, so there they join into one long
       ragged rift that pinches, swells and splits; loose clouds and offshoots farther out. No hard edge and no vein
       anywhere: a web of thin lines reads as cracks */
    var du = 0.72 * fbm(wx * 3.6 + 31, wy * 3.6 + 17, wz * 11 + 5, 5) + 0.28 * fbm(wx * 9.5 + 7, wy * 9.5 + 23, wz * 26 + 3, 4), mid = Math.exp(-Math.pow((bb - 0.006) / (0.03 + 0.03 * near), 2));
    var side = sm(3.0, 1.6, Math.abs(l));/* little of it on the far side */
    var dens = du + (0.17 + 0.05 * near) * mid * side - 0.62 * Math.abs(bb) - 0.1 * (1 - side);
    var bil = Math.pow(sm(0.42, 0.72, dens), 1.6);
    var fine = fbm(wx * 22 + 4, wy * 22 + 19, wz * 55 + 11, 3);
    var tau = 3.1 * bil * (0.6 + 0.8 * fine);
    I *= Math.exp(-tau);
    I *= 0.8 + 0.4 * fine;
    I = 1 - Math.exp(-1.35 * I);/* the brightest clouds bloom and hold, as a long exposure does */
    return I * sm(K.map.lat, K.map.lat * 0.62, Math.abs(b));/* nothing left at the strip's edge (the river has already gone out by itself: a straight edge of light across the sky would be seen at once) */
  }

  /* ---- the picture, a few rows at a time (bake: true once all of it, and the river's stars, are made) ---- */
  var MAP = null;
  function bake(ms) {
    var Q = K.map, t0 = Date.now(), M = MAP || (MAP = { g: new Float32Array(Q.w * Q.h), row: 0, max: 0, done: false, stars: null }), i, j;
    if (M.done) return true;
    while (M.row < Q.h) {
      j = M.row; var b = ((j + 0.5) / Q.h * 2 - 1) * Q.lat;
      for (i = 0; i < Q.w; i++) { var g = mwAt(((i + 0.5) / Q.w * 2 - 1) * Math.PI, b); M.g[j * Q.w + i] = g; if (g > M.max) M.max = g; }
      M.row++; if (ms != null && Date.now() - t0 >= ms) return false;
    }
    if (!M.px) {/* as bytes: the square root of the light, so the faint end keeps its steps */
      M.px = new Uint8Array(Q.w * Q.h); for (i = 0; i < Q.w * Q.h; i++) M.px[i] = Math.round(255 * Math.sqrt(Math.min(1, M.g[i] / M.max)));
      if (ms != null && Date.now() - t0 >= ms) return false;
    }
    if (!M.stars) M.stars = bandStars();
    M.done = true; return true;
  }
  /* the picture read at l, b, between its dots (0 to 1) */
  function mapAt(l, b) {
    var Q = K.map, M = MAP, u = (l / (2 * Math.PI) + 0.5) * Q.w - 0.5, v = (b / Q.lat * 0.5 + 0.5) * Q.h - 0.5;
    if (v < 0 || v > Q.h - 1) return 0;
    var i0 = Math.floor(u), j0 = Math.floor(v), fu = u - i0, fv = v - j0, i1 = ((i0 + 1) % Q.w + Q.w) % Q.w, j1 = Math.min(Q.h - 1, j0 + 1); i0 = (i0 % Q.w + Q.w) % Q.w;
    var a = M.g[j0 * Q.w + i0], c = M.g[j0 * Q.w + i1], d = M.g[j1 * Q.w + i0], e = M.g[j1 * Q.w + i1];
    return ((a + (c - a) * fu) * (1 - fv) + (d + (e - d) * fu) * fv) / M.max;
  }

  /* ---- the stars. Each is seven numbers: its place (a unit vector), then size, light, its own phase, twinkle.
          size below 0: a flared star; twinkle below 0: a soft patch of light and no star ---- */
  function put(o, d, s, b, ph, tw) { o.push(d[0], d[1], d[2], s, b, ph, tw); }
  /* a place near d: sx, sy radians along two axes across the look, the first turned by rot */
  function near(d, dx, dy) {
    var u = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], e1 = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]], l1 = Math.hypot(e1[0], e1[1], e1[2]);
    e1 = [e1[0] / l1, e1[1] / l1, e1[2] / l1]; var e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]],
      v = [d[0] + e1[0] * dx + e2[0] * dy, d[1] + e1[1] * dx + e2[1] * dy, d[2] + e1[2] * dx + e2[2] * dy], l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function bandStars() {
    var R = rng(4177), o = [], Q = K.map, n = 0, tries = 0, twr = K.tw;
    while (n < K.band && tries < K.band * 400) {
      tries++; var l = (R() * 2 - 1) * Math.PI, b = (R() * 2 - 1) * Q.lat, g = mapAt(l, b);
      if (R() > 0.012 + Math.pow(g, 0.85)) continue;
      var v = Math.pow(R(), 3), lift = 0.35 + 0.65 * Math.min(1, g * 2.2);
      put(o, dir(l, b), 0.85 + 0.75 * v, (0.13 + 0.5 * v) * lift + 0.05, R() * 6.2832, twr[0] + (twr[1] - twr[0]) * R()); n++;
    }
    return new Float32Array(o);
  }
  function gauss(R) { return Math.sqrt(-2 * Math.log(Math.max(1e-7, R()))) * Math.cos(6.2832 * R()); }
  var FAR = null;
  function farStars() {
    if (FAR) return FAR;
    var R = rng(90417), o = [], F = frame(), twr = K.tw, tw = function () { return twr[0] + (twr[1] - twr[0]) * R(); }, i, n = 0;
    /* THE DEEP FIELD: the whole sphere, more of them toward the river */
    while (n < K.deep) {
      var y = R() * 2 - 1, a = R() * 6.2832, r = Math.sqrt(Math.max(0, 1 - y * y)), d = [r * Math.cos(a), y, r * Math.sin(a)], sb = Math.abs(d[0] * F.N[0] + d[1] * F.N[1] + d[2] * F.N[2]);
      if (R() > 0.32 + 0.68 * Math.exp(-sb / 0.3)) continue;
      var v = Math.pow(R(), 2.6); put(o, d, 0.95 + 0.9 * v, 0.2 + 0.55 * v, R() * 6.2832, tw()); n++;
    }
    var glow = function (d, s, b) { put(o, d, s, b, 0, -1); };
    /* THE SEVEN: a tight cluster, seven bright and a scatter of faint, in a thin haze */
    var c = dir(2.25, 0.44), seven = [[0, 0, 3.0, 1.2], [0.011, 0.004, 2.5, 1.1], [-0.008, 0.009, 2.4, 1.1], [0.004, -0.012, 2.2, 1.05], [-0.014, -0.004, 2.0, 1], [0.017, -0.009, 1.9, 1], [-0.003, 0.019, 1.8, 0.95]];
    seven.forEach(function (q) { put(o, near(c, q[0], q[1]), q[2], q[3], R() * 6.2832, 0.12); });
    for (i = 0; i < 46; i++) put(o, near(c, gauss(R) * 0.016, gauss(R) * 0.016), 0.9 + 0.5 * R(), 0.2 + 0.4 * R(), R() * 6.2832, tw());
    glow(c, 26, 0.028); glow(near(c, 0.008, -0.004), 15, 0.03);
    /* THE BALL: old stars packed toward a bright middle */
    c = dir(-0.62, -0.47);
    for (i = 0; i < 380; i++) { var rr = 0.0035 * Math.tan(R() * 1.38), an = R() * 6.2832; put(o, near(c, rr * Math.cos(an), rr * Math.sin(an)), 0.8 + 0.5 * R() * R(), 0.16 + 0.45 * R() * R(), R() * 6.2832, tw()); }
    glow(c, 9, 0.22); glow(c, 20, 0.05);
    /* THE TWINS: two knots side by side in the river */
    [[1.52, 0.035], [1.56, 0.03]].forEach(function (q) { var k = dir(q[0], q[1]); for (i = 0; i < 70; i++) put(o, near(k, gauss(R) * 0.006, gauss(R) * 0.006), 0.9 + 0.9 * Math.pow(R(), 3), 0.22 + 0.6 * Math.pow(R(), 2), R() * 6.2832, tw()); glow(k, 10, 0.05); });
    /* THE TWO CLOUDS: small ragged galaxies off the river's far side; the greater has a bar across it */
    var cloud = function (l, b, rad, ns, ng, bar, lite) {
      var k = dir(l, b), j;
      for (j = 0; j < ng; j++) { var t = bar ? (R() * 2 - 1) : 0, gx = gauss(R) * rad * 0.42 + (bar ? t * rad * 0.7 : 0), gy = gauss(R) * rad * 0.42 + (bar ? t * rad * 0.22 : 0); glow(near(k, gx, gy), 14 + 26 * R(), lite * (0.6 + 0.8 * R())); }
      for (j = 0; j < ns; j++) { var t2 = bar && R() < 0.4 ? (R() * 2 - 1) : 0, sx = gauss(R) * rad * 0.5 + t2 * rad * 0.7, sy = gauss(R) * rad * 0.5 + t2 * rad * 0.22, vv = Math.pow(R(), 3); put(o, near(k, sx, sy), 0.85 + 0.6 * vv, 0.13 + 0.42 * vv, R() * 6.2832, tw()); }
    };
    cloud(-2.05, -0.60, 0.075, 1500, 46, true, 0.03); cloud(-2.55, -0.82, 0.04, 520, 18, false, 0.03);
    /* THE SPINDLE: a far galaxy seen nearly edge on, a bright middle in a long faint body */
    c = dir(2.72, -0.40);
    for (i = -9; i <= 9; i++) { var f = i / 9; glow(near(c, f * 0.036, f * 0.013), 15 * (1 - 0.62 * Math.abs(f)), 0.05 * (1 - 0.7 * Math.abs(f))); }
    glow(c, 7, 0.34);
    return (FAR = new Float32Array(o));
  }
  /* THE NEAR STARS' magnitudes: four numbers each, for the game's own n stars in their own order */
  function nearMag(n) {
    var R = rng(90210), m = new Float32Array(n * 4), vs = [], i, twr = K.tw;
    for (i = 0; i < n; i++) { var v = Math.pow(R(), 2.7); vs.push([v, i]); m[i * 4] = 1.3 + 2.3 * Math.pow(v, 1.3); m[i * 4 + 1] = 0.45 + 0.8 * Math.pow(v, 0.6); m[i * 4 + 2] = R() * 6.2832; m[i * 4 + 3] = twr[0] + (twr[1] - twr[0]) * R(); }
    vs.sort(function (a, b) { return b[0] - a[0]; });
    for (i = 0; i < K.flare && i < n; i++) { var k = vs[i][1], f = 1 - i / Math.max(1, K.flare - 1); m[k * 4] = -(K.flareS[0] + (K.flareS[1] - K.flareS[0]) * f * f); m[k * 4 + 1] = 1; m[k * 4 + 3] = 0.16; }
    return m;
  }

  /* ---- the programs ---- */
  var CUT = 'vec3 cd=(q-RC)*0.015625;float ck=q.x*RP.x+q.z*RP.y-RP.z;float ch=q.y-RP.w;bool cut=((dot(cd,cd)>RW&&(ck<=0.0||(ck<0.7&&ch>0.0)))!=(RI>0.5))||q.x>RX;';
  var UNI = 'uniform mat4 M;uniform vec3 T;uniform mat3 RT;uniform vec3 RC;uniform float RW;uniform float RI;uniform vec4 RP;uniform float RX;';
  var VS_STAR = 'attribute vec3 p;attribute vec4 m;' + UNI + 'uniform float PZ;uniform float t;uniform float SPX;uniform float R;uniform float RWD;varying float vb;varying float vk;varying float vg;varying float vw;' +
    'void main(){vec3 q=RT*(p*R)+T;gl_Position=M*vec4(q,1.0);float s=abs(m.x);vk=m.x<0.0?1.0:(m.w<-1.5?3.0:(m.w<0.0?2.0:0.0));float sp=2.5+4.5*fract(m.z*1.37);' +
    'float tw=m.w>0.0?1.0-m.w*(0.5+0.5*sin(t*sp+m.z))*(0.6+0.4*sin(t*sp*0.37+m.z*2.0)):1.0;vb=m.y*tw;' +
    'float px=PZ*s*(vk>0.5&&vk<1.5?SPX:1.0);if(px<2.2){vb*=px/2.2;px=2.2;}gl_PointSize=px;vg=m.z;vw=RWD/px;' + CUT + 'if(cut)gl_Position=vec4(2.0,2.0,2.0,1.0);}';
  var FS_STAR = 'precision mediump float;uniform vec3 C;uniform float A;uniform float SPF;varying float vb;varying float vk;varying float vg;varying float vw;' +
    'void main(){vec2 r=gl_PointCoord-0.5;float d=length(r)*2.0;float a;' +
    'if(vk>2.5){float x=(d-vg*0.9)/vw;a=exp(-x*x)*(1.0-smoothstep(0.93,1.0,d));}' +
    'else if(vk>1.5){a=exp(-d*d*3.2)*(1.0-smoothstep(0.8,1.0,d));}' +
    'else if(vk>0.5){float c=d*SPF;a=exp(-c*c*1.5)+0.26*exp(-c*1.1)+0.06*pow(max(0.0,1.0-d),3.0);vec2 q=abs(r)*2.0;' +
    'float arm=exp(-q.y*SPF*7.0)*pow(max(0.0,1.0-q.x),3.0)+exp(-q.x*SPF*7.0)*pow(max(0.0,1.0-q.y),3.0);a+=0.6*arm;a*=1.0-smoothstep(0.9,1.0,d);}' +
    'else{a=exp(-d*d*4.2)+0.24*exp(-d*2.6);a*=1.0-smoothstep(0.8,1.0,d);}' +
    'gl_FragColor=vec4(C,clamp(A*vb*a,0.0,1.0));}';
  var VS_MW = 'attribute vec3 p;attribute vec2 uv;' + UNI + 'uniform float R;varying vec2 vu;varying float vc;' +
    'void main(){vec3 q=RT*(p*R)+T;gl_Position=M*vec4(q,1.0);vu=uv;' + CUT + 'vc=cut?1.0:0.0;}';
  var FS_MW = 'precision mediump float;uniform sampler2D TX;uniform vec3 C;uniform float A;varying vec2 vu;varying float vc;' +
    'void main(){if(vc>0.5)discard;float g=texture2D(TX,vu).r;g*=g;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);' +
    'gl_FragColor=vec4(C,clamp(A*g+(n-0.5)*0.008*smoothstep(0.0,0.03,g),0.0,1.0));}';
  var UNAMES = ['M', 'T', 'RT', 'RC', 'RW', 'RI', 'RP', 'RX', 'R', 'PZ', 't', 'SPX', 'SPF', 'C', 'A', 'TX', 'RWD'];
  function prog(gl, vs, fs, a0, l0, a1, l1) {
    var sh = function (t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, pr = gl.createProgram(), u = { pr: pr };
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(pr, l0, a0); gl.bindAttribLocation(pr, l1, a1); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    UNAMES.forEach(function (n) { u[n] = gl.getUniformLocation(pr, n); }); return u;
  }
  function buf(gl, a) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); return b; }
  /* the strip of the dome the river is drawn on: its place and where in the picture, five numbers a corner */
  function strip() {
    var Q = K.map, nl = 144, nb = 12, o = [], i, j, c = function (i2, j2) { var u = i2 / nl, v = j2 / nb, d = dir((u * 2 - 1) * Math.PI, (v * 2 - 1) * Q.lat); o.push(d[0], d[1], d[2], u, v); };
    for (i = 0; i < nl; i++) for (j = 0; j < nb; j++) { c(i, j); c(i + 1, j); c(i + 1, j + 1); c(i, j); c(i + 1, j + 1); c(i, j + 1); }
    return new Float32Array(o);
  }
  var ERR = null;
  function init(G, gl, o) {
    var S = { ok: false, pL: o.pL, mL: o.pL === 0 ? 1 : 0 };
    try {
      S.ps = prog(gl, VS_STAR, FS_STAR, 'p', S.pL, 'm', S.mL); S.pm = prog(gl, VS_MW, FS_MW, 'p', S.pL, 'uv', S.mL);
      var f = farStars(); S.far = { b: buf(gl, f), n: f.length / 7 }; var st = strip(); S.strip = { b: buf(gl, st), n: st.length / 5 }; S.ok = true;
    } catch (err) { ERR = String(err && err.message || err); try { console.warn('THE SKY: its programs', err); } catch (_) { } }
    return S;
  }
  var ID3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  /* THE RING BLINKS: a new one now and then from a brighter near star that is in the view (never one behind you: it
     would be a blink nobody saw), each a ring and the star's own flash, fourteen numbers. The list is the sky's, kept by
     the clock, so the mirror under the abyss shows the same blinks; only the eye's own view starts one (o.spawn) */
  function blinks(S, gl, o, Us) {
    var Q = K.blink, B = S.bl || (S.bl = { list: [], next: o.now + 1.2, b: gl.createBuffer(), a: new Float32Array(Q.max * 14), up: -1 }), L = B.list, V = o.baseV, M = o.Mv, e = o.e, rr = function (r) { return r[0] + (r[1] - r[0]) * Math.random(); }, i, k;
    if (o.now < B.next - 60) B.next = o.now;/* the clock went back (a new page clock): begin again */
    for (i = L.length - 1; i >= 0; i--) if (o.now - L[i].t0 >= L[i].dur || o.now < L[i].t0) L.splice(i, 1);
    if (o.spawn && o.now >= B.next && L.length < Q.max && S.nm && S.nm.top) {
      for (k = 0; k < 16; k++) {
        var j = S.nm.top[Math.floor(Math.random() * S.nm.top.length)], x = V[j * 3] + e[0], y = V[j * 3 + 1] + e[1], z = V[j * 3 + 2] + e[2], w = M[3] * x + M[7] * y + M[11] * z + M[15];
        if (!(w > 0.001)) continue; var cx = (M[0] * x + M[4] * y + M[8] * z + M[12]) / w, cy = (M[1] * x + M[5] * y + M[9] * z + M[13]) / w;
        if (Math.abs(cx) > 0.92 || Math.abs(cy) > 0.9) continue; var dup = false; for (i = 0; i < L.length; i++) if (L[i].j === j) dup = true; if (dup) continue;
        L.push({ j: j, t0: o.now, dur: rr(Q.dur), s: rr(Q.size) }); break;
      }
      B.next = o.now + rr(Q.gap);
    }
    if (!L.length) return;
    if (B.up !== o.now) {
      for (i = 0; i < L.length; i++) { var q = L[i], u = Math.min(1, Math.max(0, (o.now - q.t0) / q.dur)), f = 1 - u, p = q.j * 3, a = i * 14, A = B.a;
        A[a] = V[p]; A[a + 1] = V[p + 1]; A[a + 2] = V[p + 2]; A[a + 3] = q.s; A[a + 4] = Q.a * Math.pow(f, 1.6) * Math.min(1, u * 12); A[a + 5] = 1 - f * f; A[a + 6] = -2;
        A[a + 7] = V[p]; A[a + 8] = V[p + 1]; A[a + 9] = V[p + 2]; A[a + 10] = Q.flash[0]; A[a + 11] = Q.flash[1] * f * f * f * Math.min(1, u * 14); A[a + 12] = 0; A[a + 13] = -1; }
      gl.bindBuffer(gl.ARRAY_BUFFER, B.b); gl.bufferData(gl.ARRAY_BUFFER, B.a, gl.DYNAMIC_DRAW); B.up = o.now; B.n = L.length * 2;
    } else gl.bindBuffer(gl.ARRAY_BUFFER, B.b);
    gl.uniform1f(Us.RWD, 2 * Q.w * Math.max(1, o.pz * 0.5)); gl.uniform1f(Us.A, o.A);
    gl.vertexAttribPointer(S.pL, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(S.mL, 4, gl.FLOAT, false, 28, 12); gl.drawArrays(gl.POINTS, 0, B.n);
  }
  /* one frame's sky. o: e the eye, col the ink, A the light, R the dome, pz a star's unit in pixels, t seconds, turn the
     sky's turn (nine numbers), rv the reveal's ten (or null), pL the page's place for a corner, base the game's own stars'
     buffer and n how many (null: all but them, under the fall's streaks), Mv the view. True if it drew */
  function draw(G, gl, o) {
    if (!K.on) return false;
    var S = G.labSky || (G.labSky = init(G, gl, o)); if (!S.ok) return false;
    var now = Date.now(), i;
    if (!S.tex && (WK ? MAP && MAP.done : bake(o.wait ? null : 3))) {/* the picture is ready: to the card, once, on a unit nothing else uses */
      var au = gl.getParameter(gl.ACTIVE_TEXTURE), fy = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), al = gl.getParameter(gl.UNPACK_ALIGNMENT), Q = K.map;
      S.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, Q.w, Q.h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, MAP.px);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, fy); gl.pixelStorei(gl.UNPACK_ALIGNMENT, al); gl.activeTexture(au);
      S.band = { b: buf(gl, MAP.stars), n: MAP.stars.length / 7 }; S.t0 = S.drawn ? now : -1e12;/* seen without it first: it comes up, not on */
    }
    S.drawn = 1;
    var fade = S.tex ? Math.min(1, (now - S.t0) / 1000 / K.fadeIn) : 0; fade = fade * fade * (3 - 2 * fade); S.fade = fade;
    var rv = o.rv, set = function (U) {
      gl.useProgram(U.pr); gl.uniformMatrix4fv(U.M, false, o.Mv); gl.uniform3f(U.T, o.e[0], o.e[1], o.e[2]); gl.uniform1f(U.R, o.R * 0.99); gl.uniform3f(U.C, o.col[0], o.col[1], o.col[2]);
      if (rv) { gl.uniform3f(U.RC, rv[0], rv[1], rv[2]); gl.uniform1f(U.RW, rv[3]); gl.uniform1f(U.RI, rv[4]); gl.uniform4f(U.RP, rv[5], rv[6], rv[7], rv[8]); gl.uniform1f(U.RX, rv[9]); }
      else { gl.uniform3f(U.RC, 0, 0, 0); gl.uniform1f(U.RW, 10000); gl.uniform1f(U.RI, 0); gl.uniform4f(U.RP, 0, 0, 0, 0); gl.uniform1f(U.RX, 9000); }
    };
    gl.enableVertexAttribArray(S.pL); gl.enableVertexAttribArray(S.mL);
    /* the river's light, under every star */
    if (S.tex && fade > 0) {
      var Um = S.pm; set(Um); gl.uniformMatrix3fv(Um.RT, false, o.turn); gl.uniform1i(Um.TX, 7); gl.uniform1f(Um.A, o.A * K.glow * fade);
      gl.bindBuffer(gl.ARRAY_BUFFER, S.strip.b); gl.vertexAttribPointer(S.pL, 3, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(S.mL, 2, gl.FLOAT, false, 20, 12); gl.drawArrays(gl.TRIANGLES, 0, S.strip.n);
    }
    var Us = S.ps; set(Us); gl.uniform1f(Us.PZ, o.pz); gl.uniform1f(Us.t, o.t); gl.uniform1f(Us.SPX, K.flareX); gl.uniform1f(Us.SPF, K.flareX);
    var pts = function (B, A) { gl.uniform1f(Us.A, A); gl.bindBuffer(gl.ARRAY_BUFFER, B.b); gl.vertexAttribPointer(S.pL, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(S.mL, 4, gl.FLOAT, false, 28, 12); gl.drawArrays(gl.POINTS, 0, B.n); };
    gl.uniformMatrix3fv(Us.RT, false, o.turn);
    if (S.band && fade > 0) pts(S.band, o.A * fade);
    pts(S.far, o.A);
    if (o.base) {/* the game's own, at the places it keeps for them (already turned, a whole dome: R 1) */
      if (!S.nm || S.nm.n !== o.n) { if (S.nm) gl.deleteBuffer(S.nm.b); var nmA = nearMag(o.n), ix = []; for (i = 0; i < o.n; i++) ix.push(i); ix.sort(function (a, b) { return Math.abs(nmA[b * 4]) - Math.abs(nmA[a * 4]); }); S.nm = { b: buf(gl, nmA), n: o.n, top: ix.slice(0, K.blink.from) }; }
      gl.uniformMatrix3fv(Us.RT, false, ID3); gl.uniform1f(Us.R, 1); gl.uniform1f(Us.A, o.A);
      gl.bindBuffer(gl.ARRAY_BUFFER, o.base); gl.vertexAttribPointer(S.pL, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, S.nm.b); gl.vertexAttribPointer(S.mL, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, o.n);
      if (o.baseV && !o.still && o.now != null) blinks(S, gl, o, Us);
    }
    gl.disableVertexAttribArray(S.mL);
    return true;
  }
  /* The picture is worked out once, from page load on, on a helper thread of its own (the same functions, handed over
     as text), so no frame ever waits for it. If the helper cannot be made or fails, the page does it itself in short
     slices between frames. Either way a run that begins first shows the sky without the river, which then comes up */
  var WK = 0, BY = '';
  function slices() { WK = 0; var tick = function () { if (!bake(4)) setTimeout(tick, 45); }; setTimeout(tick, 600); }
  if (K.on && typeof window !== 'undefined' && typeof setTimeout === 'function') {
    try {
      var src = 'var K=' + JSON.stringify(K) + ',MAP=null,FR=null;' + [rng, hsi, grd, vn, fbm, sm, frame, dir, mwAt, bake, mapAt, put, bandStars].map(String).join('\n') +
        '\nonmessage=function(){bake(null);postMessage({g:MAP.g,px:MAP.px,stars:MAP.stars,max:MAP.max},[MAP.g.buffer,MAP.px.buffer,MAP.stars.buffer]);};';
      var wk = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); WK = 1;
      wk.onmessage = function (e) { var d = e.data; if (d && d.g && d.px && d.stars && !(MAP && MAP.done)) { MAP = { g: d.g, px: d.px, stars: d.stars, max: d.max, row: K.map.h, done: true }; BY = 'helper'; } WK = 0; try { wk.terminate(); } catch (_) { } };
      wk.onerror = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); try { wk.terminate(); } catch (_) { } slices(); };
      wk.postMessage(1);
    } catch (err) { slices(); }
  }

  var API = { K: K, on: K.on, frame: frame, dir: dir, mwAt: mwAt, bake: bake, mapAt: mapAt, farStars: farStars, nearMag: nearMag, draw: draw,
    map: function () { return MAP; },
    blinkNow: function (G) { var S = G && G.labSky; if (S && S.bl) S.bl.next = -1e9; },/* for the rigs: the next one at once */
    state: function () { return { on: K.on, err: ERR, helper: WK, by: BY || (MAP && MAP.done ? 'page' : ''), rows: MAP ? MAP.row : 0, done: !!(MAP && MAP.done), band: MAP && MAP.stars ? MAP.stars.length / 7 : 0, far: FAR ? FAR.length / 7 : 0, max: MAP ? MAP.max : 0 }; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  return API;
})();
