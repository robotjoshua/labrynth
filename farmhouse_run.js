/* THE FARMHOUSE, RUNNING: the walker, the lessons and the drawing of app/farmhouse.js's house. FARMRUN(opt) starts it in
   opt.root (the elements are found by data-fh: view, dot, where, tip, and on the house's own page side, r0, r1, plan,
   theme, menu, veil). On its own page (app/farmhouse.html) it is called with nothing. In the game (opt.embed) it is made
   still and unseen, show() starts it, opt.onOut({p, yaw, pitch}) is called once as you pass out of the open front door
   (it then stands still), and stop() ends it for good. opt.theme() gives 'dark' or 'light' */
window.FARMRUN = function (opt) {
'use strict';
opt = opt || {};
var ROOT = opt.root || document, $ = function (id) { return ROOT.querySelector('[data-fh="' + id + '"]'); };
var cv = $('view'), gl = cv && cv.getContext('webgl2', { antialias: false, stencil: false, depth: false, preserveDrawingBuffer: true });
var live = true, shown = !opt.embed, warm = false, outDone = false;
if (!gl) { if (!opt.embed) document.body.innerHTML = '<p style="padding:40px">This page needs WebGL 2.</p>'; return null; }
var HOUSE = FARM.build(), MM = FARM.M;
var FLOAT = !!gl.getExtension('EXT_color_buffer_float');
window.FH = { house: HOUSE, errs: [] };

/* ------------------------------------------------ the greys: dark, and the light (the dark turned over, as the room's switch) */
var DARK = { floor: '#181818', wall: '#1e1e1e', ceil: '#121212', trim: '#2c2c2c', wood: '#2f2f2f', dark: '#232323', iron: '#262626', cloth: '#3a3a3a', cloth2: '#2b2b2b', china: '#4e4e4e', glass: '#8c8c8c', ink: '#6c6c6c', bulb: '#f4f4f4', ball: '#ececec', stone: '#343434', brass: '#4a4a4a', paper: '#414141', hole: '#f0f0f0' };
var hex = function (s) { return [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255]; };
var ORDER = Object.keys(MM).sort(function (a, b) { return MM[a] - MM[b]; });
var PAL = { dark: { m: ORDER.map(function (k) { return hex(DARK[k]); }), line: hex('#e4e4e4')/* bright, as the run's lines (owner picked "In between", 2026-12-02: the grey solids kept, the outlines bright and glowing; was #6e6e6e) */, bg: hex('#0d0d0d'), shade: [.6, 1.0] } };
PAL.light = { m: PAL.dark.m.map(function (c) { return c.map(function (x) { return 1 - x; }); }), line: hex('#0c0c0c')/* was #3c3c3c */, bg: hex('#f2f2f0'), shade: [.84, .2] };
var theme = function () { if (opt.theme) return opt.theme(); var t = document.documentElement.getAttribute('data-theme'); if (t) return t; return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; };
var palK = theme() === 'light' ? 1 : 0, palT = palK;

/* ------------------------------------------------ shaders */
function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function prog(vs, fs) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i; for (i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i), nm = a.name.replace(/\[0\]$/, ''); u[nm] = gl.getUniformLocation(p, a.name); } return { p: p, u: u }; }
var NL = HOUSE.lights.length;
var SCENE = prog('#version 300 es\n' +
  'layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aA;\n' +
  'uniform mat4 uVP, uM; uniform float uS;\n' +
  'out vec3 vW; out vec3 vN; flat out float vMat; flat out float vId; out float vD;\n' +
  'void main(){ vec4 w = uM * vec4(aP * uS, 1.0); vW = w.xyz; vN = mat3(uM) * aN; vMat = aA.x; vId = aA.y; gl_Position = uVP * w; vD = gl_Position.w; }',
  '#version 300 es\nprecision highp float;\n' +
  'in vec3 vW; in vec3 vN; flat in float vMat; flat in float vId; in float vD;\n' +
  'uniform vec3 uPal[18]; uniform vec3 uPal2[18]; uniform float uMix; uniform vec2 uShade; uniform vec2 uShade2;\n' +
  'uniform vec3 uLp[' + NL + ']; uniform vec3 uLb0[' + NL + ']; uniform vec3 uLb1[' + NL + '];\n' +
  'uniform vec4 uClip; uniform float uCut; uniform float uIdOff; uniform vec3 uEye; uniform float uLon[' + NL + ']; uniform vec4 uBallL; uniform float uHole;\n' +
  'layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;\n' +
  'void main(){\n' +
  '  if (dot(uClip.xyz, vW) - uClip.w < 0.0) discard;\n' +
  '  if (vW.z > uCut) discard;\n' +
  '  int m = int(vMat + 0.5); vec3 base = mix(uPal[m], uPal2[m], uMix); vec2 sh = mix(uShade, uShade2, uMix);\n' +
  '  vec3 n = normalize(vN); vec3 c;\n' +
  '  float L = 0.0, amb = 0.16;\n' +
  '  {\n' +
  '    for (int i = 0; i < ' + NL + '; i++) { vec3 lo = uLb0[i], hi = uLb1[i]; if (vW.x < lo.x || vW.y < lo.y || vW.z < lo.z || vW.x > hi.x || vW.y > hi.y || vW.z > hi.z) continue;\n' +
  '      amb = max(amb, uLon[i]); vec3 d = uLp[i] - vW; float r2 = dot(d, d); float lam = max(dot(n, d * inversesqrt(r2 + 1e-6)), 0.0); L += uLon[i] * (0.3 + 0.7 * lam) / (1.0 + r2 * 3.2); }\n' +
  '    vec3 bd = uBallL.xyz - vW; float b2 = dot(bd, bd); L += uBallL.w * (0.35 + 0.65 * max(dot(n, bd * inversesqrt(b2 + 1e-6)), 0.0)) / (1.0 + b2 * 14.0);\n' +
  '    L = clamp(L, 0.0, 1.4); c = base * (sh.x * amb + sh.y * L);\n' +
  '    if (m == 12) c = base * (0.18 + 0.82 * amb);\n' +
  '    if (m == 17) c = mix(uPal[5] * 0.7, base, uHole);\n' +
  '    if (m == 13) { vec3 v = normalize(uEye - vW); c = base * (0.82 + 0.18 * max(dot(n, v), 0.0)); }\n' +
  '  }\n' +
  '  o0 = vec4(c, 1.0); o1 = vec4(vId + uIdOff, vD, 0.0, 1.0); o2 = vec4(n * 0.5 + 0.5, 1.0);\n' +
  '}');
var FLAT = prog('#version 300 es\nlayout(location=0) in vec3 aP; uniform mat4 uVP; void main(){ gl_Position = uVP * vec4(aP, 1.0); }',
  '#version 300 es\nprecision highp float; uniform vec4 uC; layout(location=0) out vec4 o0; void main(){ o0 = uC; }');
var WIPE = prog('#version 300 es\nlayout(location=0) in vec2 aP; void main(){ gl_Position = vec4(aP, 1.0, 1.0); }',
  '#version 300 es\nprecision highp float; uniform vec3 uBg; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; void main(){ o0 = vec4(uBg, 1.0); o1 = vec4(0.0, 1e4, 0.0, 1.0); o2 = vec4(0.5, 0.5, 0.5, 1.0); }');
var POST = prog('#version 300 es\nlayout(location=0) in vec2 aP; out vec2 vU; void main(){ vU = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }',
  '#version 300 es\nprecision highp float; in vec2 vU; uniform sampler2D uC, uI, uN; uniform vec2 uPx; uniform vec3 uInk; uniform float uFade; uniform vec3 uFadeC; out vec4 o;\n' +
  'void main(){ vec3 c = texture(uC, vU).rgb; vec2 a = texture(uI, vU).xy; vec3 n = texture(uN, vU).xyz * 2.0 - 1.0;\n' +
  '  vec2 ar = texture(uI, vU + vec2(uPx.x, 0.0)).xy, au = texture(uI, vU + vec2(0.0, uPx.y)).xy, al = texture(uI, vU - vec2(uPx.x, 0.0)).xy, ad = texture(uI, vU - vec2(0.0, uPx.y)).xy;\n' +
  '  vec3 nr = texture(uN, vU + vec2(uPx.x, 0.0)).xyz * 2.0 - 1.0, nu = texture(uN, vU + vec2(0.0, uPx.y)).xyz * 2.0 - 1.0;\n' +
  '  float e = 0.0;\n' +
  '  if (abs(ar.x - a.x) > 0.5 || abs(au.x - a.x) > 0.5) e = 1.0;\n' +
  '  if (a.x > 0.5 && ar.x > 0.5 && abs(ar.x - a.x) < 0.5 && dot(n, nr) < 0.8) e = 1.0;\n' +
  '  if (a.x > 0.5 && au.x > 0.5 && abs(au.x - a.x) < 0.5 && dot(n, nu) < 0.8) e = 1.0;\n' +
  '  if (a.x > 0.5 && (abs(al.y + ar.y - 2.0 * a.y) > 0.022 * a.y + 0.003 || abs(ad.y + au.y - 2.0 * a.y) > 0.022 * a.y + 0.003) && max(ar.x, au.x) > 0.5 && max(al.x, ad.x) > 0.5) e = max(e, 0.0 + step(a.y, min(min(ar.y, au.y), min(al.y, ad.y)) + 1e3) * 1.0);\n' +
  /* THE GLOW (2026-12-02): a soft spread round each line where one part meets another, as the run's lines glow */
  '  float gw = 0.0; vec2 q2 = uPx * 2.0, q4 = uPx * 4.0;\n' +
  '  gw += step(0.5, abs(texture(uI, vU + vec2(q2.x, 0.0)).x - a.x)) + step(0.5, abs(texture(uI, vU - vec2(q2.x, 0.0)).x - a.x)) + step(0.5, abs(texture(uI, vU + vec2(0.0, q2.y)).x - a.x)) + step(0.5, abs(texture(uI, vU - vec2(0.0, q2.y)).x - a.x));\n' +
  '  gw += 0.45 * (step(0.5, abs(texture(uI, vU + vec2(q4.x, 0.0)).x - a.x)) + step(0.5, abs(texture(uI, vU - vec2(q4.x, 0.0)).x - a.x)) + step(0.5, abs(texture(uI, vU + vec2(0.0, q4.y)).x - a.x)) + step(0.5, abs(texture(uI, vU - vec2(0.0, q4.y)).x - a.x)));\n' +
  /* on the sphere its triangles are drawn grey, as the run's are, and do not glow */
  '  float ida = mod(a.x, 100000.0); bool onB = ida > 89999.5 && ida < 90400.0;\n' +
  '  c = onB ? mix(c, vec3(0.45), e) : mix(c, uInk, max(e, min(0.32, gw * 0.075)));\n' +
  '  o = vec4(mix(c, uFadeC, uFade), 1.0); }');

/* THE SPHERE'S HALO (2026-12-02): the run's sphere glows; a soft disc round it, behind what stands in front of it */
var HALO = prog('#version 300 es\nlayout(location=0) in vec3 aP; layout(location=1) in vec2 aU; uniform mat4 uVP; out vec2 vU; void main(){ vU = aU; gl_Position = uVP * vec4(aP, 1.0); }',
  '#version 300 es\nprecision highp float; in vec2 vU; uniform vec4 uC; uniform float uIn; layout(location=0) out vec4 o0; void main(){ float d = length(vU); float k = 1.0 - smoothstep(uIn, 1.0, d); o0 = vec4(uC.rgb, uC.a * k * k); }');
/* ------------------------------------------------ buffers */
function vao(mesh) { var v = gl.createVertexArray(); gl.bindVertexArray(v);
  [[mesh.pos, 3], [mesh.nrm, 3], [mesh.att, 2]].forEach(function (a, i) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a[0], gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[1], gl.FLOAT, false, 0, 0); });
  gl.bindVertexArray(null); return { v: v, n: mesh.n }; }
var VH = vao(HOUSE.mesh), VL = vao(HOUSE.leaf), VF = vao(HOUSE.frontLeaf), VB = vao(FARM.sphere ? FARM.sphere() : FARM.ball()), VS = vao(FARM.socket()), VG = vao(FARM.gate(HOUSE.stair.x1 - HOUSE.stair.x0 + .015));
var haloV = gl.createVertexArray(), haloB = gl.createBuffer(); gl.bindVertexArray(haloV); gl.bindBuffer(gl.ARRAY_BUFFER, haloB); gl.bufferData(gl.ARRAY_BUFFER, 6 * 5 * 4, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindVertexArray(null);
function halo(VP, V) { var S = BALL.r * 3.4, R = [V[0], V[4], V[8]], U = [V[1], V[5], V[9]], p = BALL.p, out = [], k = function (a, b) { out.push(p[0] + (R[0] * a + U[0] * b) * S, p[1] + (R[1] * a + U[1] * b) * S, p[2] + (R[2] * a + U[2] * b) * S, a, b); };
  k(-1, -1); k(1, -1); k(1, 1); k(-1, -1); k(1, 1); k(-1, 1); gl.bindBuffer(gl.ARRAY_BUFFER, haloB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(out));
  var bc = lerp3(PAL.dark.m[MM.ball], PAL.light.m[MM.ball], palK); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE, gl.NONE]); gl.useProgram(HALO.p); gl.uniformMatrix4fv(HALO.u.uVP, false, VP); gl.uniform4fv(HALO.u.uC, [bc[0], bc[1], bc[2], BALL.st === 'lies' ? .3 : .5]); gl.uniform1f(HALO.u.uIn, .26);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.bindVertexArray(haloV); gl.drawArrays(gl.TRIANGLES, 0, 6);
  gl.disable(gl.BLEND); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.enable(gl.CULL_FACE); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]); }
var quadV = gl.createVertexArray(); gl.bindVertexArray(quadV); var qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
var MIR = HOUSE.mirrors.map(function (q) { var v = cr(q.n, q.u), p = [], k = function (a, b) { p.push(q.c[0] + q.u[0] * q.hw * a + v[0] * q.hh * b, q.c[1] + q.u[1] * q.hw * a + v[1] * q.hh * b, q.c[2] + q.u[2] * q.hw * a + v[2] * q.hh * b); };
  k(-1, -1); k(1, -1); k(1, 1); k(-1, -1); k(1, 1); k(-1, 1); var o = gl.createVertexArray(); gl.bindVertexArray(o); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  return { q: q, v: o, d: dot(q.n, q.c), corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (s) { return [q.c[0] + q.u[0] * q.hw * s[0] + v[0] * q.hh * s[1], q.c[1] + q.u[1] * q.hw * s[0] + v[1] * q.hh * s[1], q.c[2] + q.u[2] * q.hw * s[0] + v[2] * q.hh * s[1]]; }) }; });

/* the frame the scene is drawn into: colour, id and depth, normal; depth with stencil */
var FB = null;
function fb(w, h) { if (FB && FB.w === w && FB.h === h) return FB; if (FB) { FB.t.forEach(function (t) { gl.deleteTexture(t); }); gl.deleteRenderbuffer(FB.d); gl.deleteFramebuffer(FB.f); }
  var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); var mk = function (ifmt, fmt, type, i) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); return t; };
  var t = [mk(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 0), FLOAT ? mk(gl.RGBA32F, gl.RGBA, gl.FLOAT, 1) : mk(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, 1), mk(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 2)];
  var d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, d);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); FB = { f: f, t: t, d: d, w: w, h: h }; return FB; }

/* ------------------------------------------------ the little maths */
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cr(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function nz(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function mmul(a, b) { var o = new Float32Array(16), i, j, k; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) { var s = 0; for (k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
function persp(fy, asp, n, f) { var t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
function look(e, c, up) { var z = nz(sub(e, c)), x = nz(cr(up, z)), y = cr(z, x), o = new Float32Array(16);
  o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[1] = y[0]; o[5] = y[1]; o[9] = y[2]; o[2] = z[0]; o[6] = z[1]; o[10] = z[2]; o[12] = -dot(x, e); o[13] = -dot(y, e); o[14] = -dot(z, e); o[15] = 1; return o; }
function reflM(n, d) { var o = new Float32Array(16); o[0] = 1 - 2 * n[0] * n[0]; o[1] = -2 * n[0] * n[1]; o[2] = -2 * n[0] * n[2]; o[4] = -2 * n[1] * n[0]; o[5] = 1 - 2 * n[1] * n[1]; o[6] = -2 * n[1] * n[2]; o[8] = -2 * n[2] * n[0]; o[9] = -2 * n[2] * n[1]; o[10] = 1 - 2 * n[2] * n[2]; o[12] = 2 * d * n[0]; o[13] = 2 * d * n[1]; o[14] = 2 * d * n[2]; o[15] = 1; return o; }
function modelM(p, yaw, s) { var c = Math.cos(yaw), si = Math.sin(yaw), o = new Float32Array(16); o[0] = c; o[1] = si; o[4] = -si; o[5] = c; o[10] = 1; o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1; return o; }
var ID = modelM([0, 0, 0], 0);
var ease = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/* ------------------------------------------------ the walker */
/* THE GAME'S BODY (2026-12-02, owner: "very different from the rest of our game ... very claustrophobic"; he picked "Match
   the game"). The house is in the first room's units: one of them is GM_SIZE (.7) of the run's cubes (gmRoomS, the
   handover), so the run's numbers come in multiplied by K = 1 / .7. The eye was already the run's (GM_EYE .4, .571
   here); the walk was .62, about a third of the run's 1.38 (1.97 here), with no run (2.75, 3.93 here: Shift, the left
   stick pressed); its ease to speed (6.5) and to a stop (9), its jump (2.75 under 7.5), its view (the game's Field of view, opt.fov:
   90 unless he changes it; the house had 72, narrower than the run),
   its look on the stick (2.8, 1.9) and the sphere: radius .056 (.08 here, was .045), in the hand at .67 of that, held
   .32 ahead at 65 degrees and nearer as the view widens (.21 at 90), .085 right and .05 down the view (GM_HOLD). The head stays the room's (eye + .06, GM_ROOM.head: the run's
   .55 would not pass the doors), and so do the radius .06 and STEP (the stair's risers) */
var K = 1 / .7, BODY = { eye: .4 * K, head: .4 * K + .06, rad: .06, walk: 1.38 * K, run: 2.75 * K, ease: 6.5, stop: 9, jump: 2.75 * K, grav: 7.5 * K, fov: function () { var f = opt.fov ? +opt.fov() : 90; return f > 20 && f < 170 ? f : 90; }, look: [2.8, 1.9], hold: [.32 * K, .085 * K, .05 * K], hmin: .13 * K, hrt0: .05 * K, r: .056 * K, held: .67 };
/* how far ahead the hand holds it at this view (GM_HOLD.fw's getter) */
function holdFw() { var f = BODY.fov(), w0 = BODY.hold[0]; return f <= 65 ? w0 : Math.max(.21 * K, w0 * Math.tan(65 * Math.PI / 360) / Math.tan(f * Math.PI / 360)); }
var EYE = BODY.eye, HEAD = BODY.head, RAD = BODY.rad, STEP = .09, H = HOUSE.H;
var me = { p: HOUSE.start.p.slice(), yaw: HOUSE.start.yaw, pitch: -.12, vz: 0, ground: true, hold: false, v: [0, 0], eo: 0 };/* v: the walk's eased speed; eo: the eye behind the feet on a step (owner, 2026-12-01: "movement seems a little glitchy": each riser lifted the eye 23 cm in a frame, and the walk started and stopped dead) */
var DOORS = HOUSE.doors.map(function (d) { return { d: d, st: 0, t: 0, ang: 0, dir: 1, knock: -9 }; });
var BR = BODY.r, BH = BODY.r * BODY.held/* in the hand the run draws it at .67 of its size (GM_SPH.hold) */, BALL = { p: [HOUSE.ball[0], HOUSE.ball[1], HOUSE.ball[2] + BR - .045]/* on its stand: the stand was made for .045 */, st: 'lies', t: 0, from: null, r: BR, v: [0, 0, 0], ang: 0 };
/* the mirrors stop the ball (and you) as a pane would */
var MSOL = HOUSE.mirrors.map(function (q) { var v = [q.n[1] * q.u[2] - q.n[2] * q.u[1], q.n[2] * q.u[0] - q.n[0] * q.u[2], q.n[0] * q.u[1] - q.n[1] * q.u[0]], a = [], i; for (i = 0; i < 3; i++) { var e = Math.abs(q.u[i]) * q.hw + Math.abs(v[i]) * q.hh + Math.abs(q.n[i]) * .012; a.push(q.c[i] - e, q.c[i] + e); } return { x0: a[0], x1: a[1], y0: a[2], y1: a[3], z0: a[4], z1: a[5] }; });
function solids() { var s = HOUSE.solids.concat(MSOL); DOORS.forEach(function (o) { if (o.ang < .5) { var b = o.d.box; s.push({ x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] }); } });
  if (GATE.ang < .5) s.push({ x0: HOUSE.stair.x0 - .02, y0: GATE.hinge[1] - .015, z0: H, x1: HOUSE.stair.x1 + .015, y1: GATE.hinge[1] + .015, z1: H + .32 }); return s; }
function floorAt(x, y, z, S) { var f = -9, i; for (i = 0; i < S.length; i++) { var b = S[i]; if (x > b.x0 - RAD * .5 && x < b.x1 + RAD * .5 && y > b.y0 - RAD * .5 && y < b.y1 + RAD * .5 && b.z1 <= z + STEP && b.z1 > f) f = b.z1; } return f; }
function blocked(x, y, z, S) { var i; for (i = 0; i < S.length; i++) { var b = S[i]; if (b.z1 <= z + STEP || b.z0 >= z + HEAD) continue; if (x > b.x0 - RAD && x < b.x1 + RAD && y > b.y0 - RAD && y < b.y1 + RAD) return true; } return false; }
function walk(dt, mx, my, jump, run) { var S = solids(), sp = run ? BODY.run : BODY.walk, c = Math.cos(me.yaw), s = Math.sin(me.yaw), tx = (c * my + s * mx) * sp, ty = (s * my - c * mx) * sp, p = me.p, z0 = p[2], g0 = me.ground, ea = 1 - Math.exp(-dt * (mx || my ? BODY.ease : BODY.stop));
  me.v[0] += (tx - me.v[0]) * ea; me.v[1] += (ty - me.v[1]) * ea; var vx = me.v[0], vy = me.v[1];
  var nx = p[0] + vx * dt; if (!blocked(nx, p[1], p[2], S)) p[0] = nx; else { if (!funnel(S, 0, vx, dt)) me.v[0] = 0; } var ny = p[1] + vy * dt; if (!blocked(p[0], ny, p[2], S)) p[1] = ny; else { if (!funnel(S, 1, vy, dt)) me.v[1] = 0; }
  var f = floorAt(p[0], p[1], p[2], S); if (jump && me.ground) { me.vz = BODY.jump; me.ground = false; }
  me.vz -= BODY.grav * dt; var nz2 = p[2] + me.vz * dt;
  if (me.vz > 0) { var i; for (i = 0; i < S.length; i++) { var b = S[i]; if (p[0] > b.x0 - RAD && p[0] < b.x1 + RAD && p[1] > b.y0 - RAD && p[1] < b.y1 + RAD && b.z0 >= p[2] + HEAD - .001 && b.z0 < nz2 + HEAD) { nz2 = b.z0 - HEAD; me.vz = 0; } } }
  if (nz2 <= f) { nz2 = f > p[2] - .2 && me.vz <= 0 ? Math.max(f, p[2] - .2) : nz2; if (nz2 <= f) { nz2 = f; me.vz = 0; me.ground = true; } } else me.ground = me.ground && nz2 - f < .002;
  p[2] = nz2; if (g0 && me.ground && Math.abs(nz2 - z0) < .12) me.eo -= nz2 - z0;/* a step up or down: the feet go at once, the eye follows */ me.eo *= Math.exp(-dt * 13); if (Math.abs(me.eo) > .15) me.eo = 0;
  if (p[2] < -2.5) { tele(HOUSE.start.p, HOUSE.start.yaw); } }
/* THROUGH A DOORWAY (2026-12-02, owner picked "Too narrow, I catch"): going through an open doorway and stopped by its frame,
   you are slid along toward its middle instead of stopping dead. i: the axis you are going along (0 x, 1 y); v: its speed */
function funnel(S, i, v, dt) { var p = me.p, j = 1 - i, k;
  for (k = 0; k < DOORS.length; k++) { var o = DOORS[k], d = o.d; if (o.ang < .5 && o.st !== 3) continue; if ((d.ax === 'x') !== (i === 0)) continue; if (Math.abs(p[2] - d.c[2]) > .3) continue;
    var half = d.w / 2 - RAD - .012, off = p[j] - d.c[j]; if (Math.abs(p[i] - d.c[i]) > RAD + .12 || Math.abs(off) > half + RAD + .1 || Math.abs(off) <= half) continue;
    var to = d.c[j] + Math.max(-half, Math.min(half, off)), q = p.slice(), mv = Math.min(Math.abs(to - p[j]), Math.abs(v) * dt * 1.2 + .002); q[j] += Math.sign(to - p[j]) * mv;
    if (!blocked(q[0], q[1], q[2], S)) { p[j] = q[j]; return true; } }
  return false; }
function storey() { return me.p[2] > .55 ? 1 : 0; }
function roomAt(x, y, s) { var R = HOUSE.rooms, i; for (i = 0; i < R.length; i++) if (R[i].s === s && x >= R[i].x0 - .02 && x <= R[i].x1 + .02 && y >= R[i].y0 - .02 && y <= R[i].y1 + .02) return i; return -1; }

/* ------------------------------------------------ THE LESSONS (owner's pick, 2026-11-26: "One move per room")
   0 your room: X takes the ball off its stand      1 your door: X sets it in the hole
   2 the big bedroom: its hole is high over the door; RT lets the ball go up into it, it drops out
   3 X calls it back to the hand                    4 the bathroom: a hole only the glass shows; set it there, the stair gate opens
   5 down the dark stair, the ball your light; the kitchen door keeps the ball while it stands open
   6 from inside, call it back (the door shuts), set it in the range: the house lights up
   7 the front door, last                           8 out onto the walk */
var S = 0, LESSON = ['X · take the ball', 'Hold it to the door · X', 'Its hole is over the door · RT lets the ball go', 'X · call the ball back', 'The bathroom', 'The stair is open · the ball is your light', 'X · call the ball back · then the fire', 'The house is lit · the front door', 'Out onto the walk'];
var GIVE = .5, SIT = .42, BACK = .4, SWING = 1.25, SHUT = .9, G = 4.2;
var KEEP = { kitchen: 1 };
/* when a door's hole is lit (it takes the ball) */
var LIT = { yours: 1, box: 1, main: 99, bath: 4, kitchen: 5, parlour: 7, study: 7, pantry: 7, front: 7 };
function doorLit(o) { return S >= LIT[o.d.k]; }
/* the sockets on their own: the high hole over the big bedroom's door, the one only the glass shows, the range's fire door */
var SOCK = [
  { k: 'high', p: [-.4 + .031, 2.2, 1.82], n: [1, 0, 0], lit: function () { return S >= 2; }, used: 0, mode: 'drop' },
  { k: 'hid', p: [.43 + .001, 1.95, 1.45], n: [1, 0, 0], lit: function () { return S >= 4; }, used: 0, mode: 'back', found: 0 },
  { k: 'range', p: [-1.656, 2.29, .18], n: [1, 0, 0], lit: function () { return S >= 5; }, used: 0, mode: 'back' }];
SOCK.forEach(function (s) { s.M = modelM(s.p, Math.atan2(s.n[1], s.n[0]) - Math.PI / 2); });
var GATE = { st: 0, t: 0, ang: 0, hinge: [HOUSE.stair.x1, HOUSE.stair.y1 + .03, H] };
/* the lamps: upstairs lit, downstairs dark until the range is lit */
var LON = HOUSE.lights.map(function (l) { return HOUSE.rooms[l.room].s ? 1 : 0; }), LONT = LON.slice(), LONU = new Float32Array(LON.length);
var hits = []; /* where the ball can be set: a lit, shut door's hole on either face, or a socket */
function targets() { var t = []; DOORS.forEach(function (o) { if (o.st !== 0 || o.d.k === 'main') return; var d = o.d, n = d.ax === 'x' ? [1, 0, 0] : [0, 1, 0];
    [-1, 1].forEach(function (g) { t.push({ door: o, p: [d.hole[0] + n[0] * g * .012, d.hole[1] + n[1] * g * .012, d.hole[2]], n: [n[0] * g, n[1] * g, 0], lit: doorLit(o), mode: KEEP[d.k] ? 'keep' : 'back' }); }); });
  SOCK.forEach(function (s) { if (!s.used) t.push({ sock: s, p: [s.p[0] + s.n[0] * .012, s.p[1] + s.n[1] * .012, s.p[2]], n: s.n, lit: s.lit(), mode: s.mode }); }); return t; }
function handPt(fwArg) { var c = Math.cos(me.yaw), s = Math.sin(me.yaw), cp = Math.cos(me.pitch), sp = Math.sin(me.pitch), e = eyePt(), f = [c * cp, s * cp, sp], r = [s, -c, 0];
  var b = Math.sin(clock * 2.1) * .004, Hd = BODY.hold, u = [-c * sp, -s * sp, cp]/* the view's up: the run's dn is along it (gmHoldAt) */, fw = fwArg != null ? fwArg : reach.fw != null ? reach.fw : holdFw(), k = Math.max(0, Math.min(1, (fw - BODY.hmin) / (holdFw() - BODY.hmin))), rt = BODY.hrt0 + (Hd[1] - BODY.hrt0) * k;
  return [e[0] + f[0] * fw + r[0] * rt - u[0] * Hd[2], e[1] + f[1] * fw + r[1] * rt - u[1] * Hd[2], e[2] + f[2] * fw - u[2] * Hd[2] + b]; }
/* UP AGAINST A WALL THE HAND COMES IN (the run's gmHoldReach, 2026-12-02): the farthest the hand can be without the sphere in a
   wall, between GM_HOLD.min and fw, eased in quickly and out slowly (inK 20, outK 9). Without it the run's hand (.46 ahead)
   put the sphere through the wall you stood at */
var reach = { fw: null };
function handFree(p, S) { var r = BH + .006, i; for (i = 0; i < S.length; i++) { var b = S[i]; if (p[0] > b.x0 - r && p[0] < b.x1 + r && p[1] > b.y0 - r && p[1] < b.y1 + r && p[2] > b.z0 - r && p[2] < b.z1 + r) return false; } return true; }
function reachStep(dt) { var S = solids(), e = eyePt(), to = BODY.hmin, fw, j;
  if (reach.fw == null) reach.fw = holdFw(); for (fw = holdFw(); fw > BODY.hmin; fw -= .02) { var ok = true; for (j = 1; j <= 4 && ok; j++) { var q = handPt(fw * j / 4); if (!handFree(q, S)) ok = false; } if (ok) { to = fw; break; } }
  reach.fw += (to - reach.fw) * (1 - Math.exp(-dt * (to < reach.fw ? 20 : 9))); if (reach.fw > to + .03) reach.fw = to + .03; }/* where the run holds it (GM_HOLD): ahead, right, below the eye; it was .34, .13, .15 */
function eyePt() { return [me.p[0], me.p[1], me.p[2] + EYE + me.eo]; }
/* the target in reach: in front of you (on its face's side), within reach of the hand */
function inReach() { var e = eyePt(), f = [Math.cos(me.yaw), Math.sin(me.yaw)], best = null, bd = .42;
  targets().forEach(function (t) { var dx = t.p[0] - e[0], dy = t.p[1] - e[1], dh = Math.hypot(dx, dy); if (dot([-dx, -dy, 0], t.n) <= 0) return; if (dh > .42 || (dx * f[0] + dy * f[1]) / (dh || 1) < .25) return;
    var dzz = t.p[2] - me.p[2]; if (dzz < -.05 || dzz > 1) return; var dd = dh + Math.max(0, dzz - .62) * .5; if (dd < bd) { bd = dd; best = t; } }); return best; }
function setInto(t, from) { BALL.st = 'sock'; BALL.t = 0; BALL.from = from; BALL.tg = t; BALL.to = t.p.slice(); BALL.done = false; if (t.door) t.door.st = 1; if (t.sock) t.sock.used = 1; }
function act() { if (outDone) return;
  if (BALL.st === 'lies') { var e = eyePt(), d = Math.hypot(e[0] - BALL.p[0], e[1] - BALL.p[1]); if (d < .38 && Math.abs(e[2] - BALL.p[2]) < .5) { BALL.st = 'take'; BALL.t = 0; BALL.from = BALL.p.slice(); return; } tip('The ball is on its stand, by the bed', 1); return; }
  if (BALL.st === 'held') { var t = inReach();
    if (!t) { var o = nearDoor(); if (o && o.d.k === 'main' && o.st === 0) tip(S >= 2 ? 'Its hole is over the door · RT lets the ball go' : 'Not yet', 1); return; }
    if (t.sock && t.sock.k === 'high') { tip('Too high to reach · RT lets the ball go', 1); return; }
    if (!t.lit) { if (t.door) t.door.knock = clock; tip('Not yet', 1); return; }
    if (t.p[2] - me.p[2] > .78) { tip('Too high to reach · RT lets the ball go', 1); return; }
    setInto(t, handPt()); return; }
  if (BALL.st === 'rest' || BALL.st === 'kept' || BALL.st === 'fly' || BALL.st === 'drop') call(); }
function nearDoor() { var best = null, bd = .5; DOORS.forEach(function (o) { var d = o.d; if (Math.abs(me.p[2] - d.c[2]) > .3) return; var dx = me.p[0] - d.c[0], dy = me.p[1] - d.c[1], dd = Math.hypot(dx, dy); if (dd < bd) { bd = dd; best = o; } }); return best; }
/* X with the ball away: it comes back to the hand. A door that kept it shuts */
function call() { if (BALL.st === 'kept' && BALL.tg && BALL.tg.door) { var o = BALL.tg.door; o.st = 4; o.t = 0; }
  BALL.st = 'call'; BALL.t = 0; BALL.from = BALL.p.slice(); BALL.r = Math.max(BALL.r, .03); if (S === 3) { S = 4; } }
/* RT with the ball in hand: let it go, a lob; toward a lit hole ahead it goes true */
function letGo() { if (outDone || BALL.st !== 'held') return; var h = handPt(), c = Math.cos(me.yaw), s = Math.sin(me.yaw), best = null, ba = .95;
  var e0 = eyePt(); targets().forEach(function (t) { if (!t.lit) return; var d = [t.p[0] - e0[0], t.p[1] - e0[1], t.p[2] - e0[2]], dh = Math.hypot(d[0], d[1]); if (dh > 1.8 || dh < .02) return; if (dot([-d[0], -d[1], 0], t.n) <= 0) return;
    var a = Math.acos(Math.max(-1, Math.min(1, (d[0] * c + d[1] * s) / dh))); if (a < ba) { ba = a; best = t; } });
  var v; if (best) { var ap = [best.p[0] + best.n[0] * (BR + .01), best.p[1] + best.n[1] * (BR + .01), best.p[2]]/* where the sphere's middle can come to (.05 off when it was .045) */, d2 = [ap[0] - h[0], ap[1] - h[1], ap[2] - h[2]], T = Math.max(.32, Math.min(.8, Math.hypot(d2[0], d2[1]) / 1.6)); v = [d2[0] / T, d2[1] / T, d2[2] / T + .5 * G * T]; }
  else { var cp = Math.cos(me.pitch), sp = Math.sin(me.pitch); v = [c * cp * 1.4, s * cp * 1.4, sp * 1.4 + .9]; }
  BALL.st = 'fly'; BALL.t = 0; BALL.p = h; BALL.v = v; BALL.r = BH; if (S === 2) tip('', 0); }
/* the ball loose: it falls, strikes and settles on the boxes the walker knows; a lit hole it meets takes it */
function loose(dt, catchIt) { BALL.r += (BR - BALL.r) * Math.min(1, dt * 12);/* out of the hand it grows to its own size */ var p = BALL.p, v = BALL.v, r = BALL.r, Sd = solids(), i, k, n = 3;
  for (k = 0; k < n; k++) { var h = dt / n, q0 = p.slice(); v[2] -= G * h; p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h; var onF = false;
    if (catchIt) { var ts = targets(); for (i = 0; i < ts.length; i++) { var t = ts[i]; if (!t.lit) continue; if (Math.hypot(p[0] - t.p[0], p[1] - t.p[1], p[2] - t.p[2]) < r + .04/* .085 flat until 2026-12-02: the run's sphere (.08) is stopped by the wall .08 off the hole */) { if (t.mode === 'back') t = Object.assign({}, t, { mode: 'drop' }); setInto(t, p.slice()); return; } } }
    for (i = 0; i < Sd.length; i++) { var b = Sd[i]; if (p[0] < b.x0 - r || p[0] > b.x1 + r || p[1] < b.y0 - r || p[1] > b.y1 + r || p[2] < b.z0 - r || p[2] > b.z1 + r) continue;
      var lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1], pen = [0, 1, 2].map(function (j) { var low = q0[j] < (lo[j] + hi[j]) / 2;/* out the side it came from: the run's sphere is wider than a wall is thick */ return low ? [p[j] - (lo[j] - r), j, -1] : [(hi[j] + r) - p[j], j, 1]; }).sort(function (a, c) { return a[0] - c[0]; })[0];
      p[pen[1]] += pen[0] * pen[2]; if (v[pen[1]] * pen[2] < 0) v[pen[1]] *= -.38; [0, 1, 2].forEach(function (j) { if (j !== pen[1]) v[j] *= pen[1] === 2 ? .86 : .97; }); if (pen[1] === 2 && pen[2] > 0) onF = true; }
    if (onF) { if (Math.abs(v[2]) < .3) v[2] = 0; v[0] *= Math.max(0, 1 - 2.5 * h); v[1] *= Math.max(0, 1 - 2.5 * h); if (Math.hypot(v[0], v[1], v[2]) < .05) { BALL.st = 'rest'; BALL.v = [0, 0, 0]; if (S === 3) tip(LESSON[3], 0); return; } } }
  if (p[2] < -2 || BALL.t > 8) { BALL.st = 'rest'; if (p[2] < -2) { BALL.st = 'call'; BALL.t = 0; BALL.from = p.slice(); } } }
/* HOW FAR A LEAF GOES (2026-12-02): to its full turn, or to just short of the furniture it would meet (the doors widened that day) */
function swingMax(o, dir) { var d = o.d, a, t, S = HOUSE.solids; for (a = .05; a <= 1.75; a += .05) { var yaw = d.yaw + (d.ax === 'x' ? -a * dir : a * dir), cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (t = .03; t <= d.w; t += .03) { var x = d.hinge[0] + cy * t, y = d.hinge[1] + sy * t, i; for (i = 0; i < S.length; i++) { var b = S[i]; if (b.tag && b.tag !== 'sill' && b.z1 > d.c[2] + .05 && b.z0 < d.c[2] + .6 && x > b.x0 - .015 && x < b.x1 + .015 && y > b.y0 - .015 && y < b.y1 + .015) return Math.max(.9, a - .05); } } }
  return 1.75; }
function onIn(t) { if (t.door) { var o = t.door, d = o.d; o.st = 2; o.t = 0; o.dir = -(d.ax === 'x' ? Math.sign(me.p[0] - d.c[0]) : Math.sign(me.p[1] - d.c[1])) || 1; o.max = swingMax(o, o.dir);
    if (d.k === 'yours' && S === 1) S = 2; if (d.k === 'kitchen' && S === 5) S = 6; if (d.k === 'front') { S = 8; } }
  if (t.sock) { var s = t.sock;
    if (s.k === 'high') { var m = DOORS.filter(function (o) { return o.d.k === 'main'; })[0]; m.st = 2; m.t = 0; m.dir = -1; m.max = swingMax(m, -1); if (S === 2) S = 3; }
    if (s.k === 'hid') { s.found = 1; GATE.st = 2; GATE.t = 0; if (S < 5) S = 5; }
    if (s.k === 'range') { S = 7; FIRE = clock; HOUSE.lights.forEach(function (l, i) { LONT[i] = 1; }); } } }
var FIRE = -9;
function stepBall(dt) { BALL.t += dt; var t = BALL.t;
  if (BALL.st === 'take') { var k = ease(t / .45), h = handPt(); BALL.p = BALL.from.map(function (v, i) { return v + (h[i] - v) * k; }); BALL.p[2] += Math.sin(k * Math.PI) * .05; BALL.r = BR + (BH - BR) * k; if (t >= .45) { BALL.st = 'held'; if (S === 0) S = 1; } }
  else if (BALL.st === 'held') { BALL.p = handPt(); BALL.r = BH; }
  else if (BALL.st === 'sock') { var T = BALL.tg;
    if (t < GIVE) { var k2 = ease(t / GIVE); BALL.p = BALL.from.map(function (v, i) { return v + (BALL.to[i] - v) * k2; }); BALL.r = BH - (BH - .029) * k2; }
    else if (t < GIVE + SIT) { BALL.p = BALL.to.slice(); BALL.r = .029; }
    else { if (!BALL.done) { BALL.done = true; onIn(T); }
      if (T.mode === 'keep') { BALL.st = 'kept'; var dd = T.door.d, c0 = Math.cos(dd.yaw), s0 = Math.sin(dd.yaw), ex = BALL.to[0] - dd.hinge[0], ey = BALL.to[1] - dd.hinge[1]; BALL.kl = [ex * c0 + ey * s0, -ex * s0 + ey * c0, BALL.to[2] - dd.hinge[2]]; }
      else if (T.mode === 'drop') { BALL.st = 'drop'; BALL.t = 0; BALL.r = BR; BALL.v = [T.n[0] * .35, T.n[1] * .35, .2]; BALL.p = [BALL.to[0] + T.n[0] * .03, BALL.to[1] + T.n[1] * .03, BALL.to[2]]; }
      else if (t < GIVE + SIT + BACK) { var k3 = ease((t - GIVE - SIT) / BACK), h2 = handPt(); BALL.p = BALL.to.map(function (v, i) { return v + (h2[i] - v) * k3; }); BALL.r = .029 + (BH - .029) * k3; }
      else { BALL.st = 'held'; BALL.r = BH; } } }
  else if (BALL.st === 'kept') { var Mx = leafM(BALL.tg.door), q = BALL.kl; BALL.p = [Mx[0] * q[0] + Mx[4] * q[1] + Mx[12], Mx[1] * q[0] + Mx[5] * q[1] + Mx[13], q[2] + Mx[14]]; }
  else if (BALL.st === 'fly') loose(dt, true);
  else if (BALL.st === 'drop') loose(dt, false);
  else if (BALL.st === 'call') { var k4 = ease(t / .5), h3 = handPt(); BALL.p = BALL.from.map(function (v, i) { return v + (h3[i] - v) * k4; }); BALL.p[2] += Math.sin(k4 * Math.PI) * .06; BALL.r = .029 + (BH - .029) * Math.min(1, t / .2) ; if (t >= .5) { BALL.st = 'held'; BALL.r = BH; } }
  BALL.ang += dt * (BALL.st === 'held' || BALL.st === 'call' || BALL.st === 'take' ? .9 : BALL.st === 'lies' ? .25 : 0);/* it turns slowly, as the run's does */
  DOORS.forEach(function (o) { o.t += dt; if (o.st === 2) { o.ang = ease(o.t / SWING) * (o.max || 1.75); if (o.t >= SWING) o.st = 3; } else if (o.st === 4) { o.ang = (1 - ease(o.t / SHUT)) * (o.max || 1.75); if (o.t >= SHUT) { o.st = 0; o.ang = 0; } } });
  if (GATE.st === 2) { GATE.t += dt; GATE.ang = ease(GATE.t / 1.4) * 1.6; if (GATE.t >= 1.4) GATE.st = 3; }
  /* the lamps come up one after another from the kitchen */
  LON.forEach(function (v, i) { var dl = FIRE > 0 ? Math.hypot(HOUSE.lights[i].p[0] + 1.14, HOUSE.lights[i].p[1] - 2.2, HOUSE.lights[i].p[2]) * .9 : 0; if (LONT[i] > v && clock - FIRE > dl) LON[i] = Math.min(1, v + dt * 1.6); LONU[i] = LON[i] * (.92 + .08 * Math.sin(clock * 23 + i * 7) * (LON[i] < 1 ? 1 : 0)); });
  /* the lesson in words, kept at the top */
  var w = LESSON[S]; if (S === 4 && hereR >= 0 && HOUSE.rooms[hereR].k === 'bath') w = 'Look in the glass · set the ball where it shows a hole';
  if (S === 1 && BALL.st === 'held') w = LESSON[1]; lesson(w); }
/* a leaf's turn: away from where you stood */
function leafM(o) { var d = o.d, a = o.ang * (o.dir || 1), yaw = d.yaw + (d.ax === 'x' ? -a : a), kn = clock - o.knock < .25 ? Math.sin((clock - o.knock) * 90) * .004 * (1 - (clock - o.knock) / .25) : 0;
  var p = d.hinge.slice(); if (d.ax === 'x') p[0] += kn; else p[1] += kn; return modelM(p, yaw); }

/* ------------------------------------------------ input */
var keys = {}, mouse = { dx: 0, dy: 0 }, padPrev = [], plan = { on: false, k: 0, s: 1, yaw: -Math.PI / 2 - .35, tilt: .95, dist: 3.7 };
addEventListener('keydown', function (e) { if (!live || !shown || outDone) return; keys[e.code] = true; if (e.code === 'Tab') { e.preventDefault(); togglePlan(); } if (e.code === 'KeyE' || e.code === 'KeyX') act(); if (e.code === 'KeyF') letGo(); if (e.code === 'BracketLeft') plan.s = 0; if (e.code === 'BracketRight') plan.s = 1; if (e.code === 'KeyQ' || e.code === 'KeyR') tip('Tools come later'); }, true);
addEventListener('keyup', function (e) { keys[e.code] = false; }, true);/* both heard first (capture): in the game the run's own key handling stops them on the way up */
cv.addEventListener('click', function () { if (!plan.on && cv.requestPointerLock) try { cv.requestPointerLock(); } catch (_) {} });
addEventListener('mousemove', function (e) { if (live && document.pointerLockElement === cv) { mouse.dx += e.movementX; mouse.dy += e.movementY; } });
var touch = { look: null, move: null };
cv.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'touch') return; var half = e.clientX < innerWidth / 2; touch[half ? 'move' : 'look'] = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', function (e) { ['move', 'look'].forEach(function (k) { var t = touch[k]; if (t && t.id === e.pointerId) { if (k === 'look') { mouse.dx += (e.clientX - t.x) * 2; mouse.dy += (e.clientY - t.y) * 2; } t.x = e.clientX; t.y = e.clientY; } }); });
cv.addEventListener('pointerup', function (e) { ['move', 'look'].forEach(function (k) { var t = touch[k]; if (t && t.id === e.pointerId) { if (k === 'move' && Math.hypot(t.x - t.x0, t.y - t.y0) < 8) act(); touch[k] = null; } }); });
function togglePlan() { if (opt.embed) return; plan.on = !plan.on; plan.s = storey(); if ($('plan')) $('plan').classList.toggle('on', plan.on); if (plan.on && document.exitPointerLock) document.exitPointerLock(); }
if ($('plan')) $('plan').onclick = togglePlan;
if ($('theme')) $('theme').onclick = function () { var t = theme() === 'light' ? 'dark' : 'light'; document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem('farm.theme', t); } catch (_) {} palT = t === 'light' ? 1 : 0; };
matchMedia('(prefers-color-scheme: light)').addEventListener('change', function () { palT = theme() === 'light' ? 1 : 0; });
if ($('menu')) $('menu').onclick = function () { $('side').classList.toggle('open'); };
/* the run's stick (padStick): one dead zone round the middle, then a gentle curve */
function stick(x, y) { var m = Math.hypot(x, y), d = .16; if (!(m > d)) return [0, 0]; var q = Math.pow(Math.min(1, (m - d) / (1 - d)), 1.4) / m; return [x * q, y * q]; }
function dz(v) { return Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84; }
function readPad() { var g = navigator.getGamepads ? navigator.getGamepads() : [], p = null, i; for (i = 0; i < g.length; i++) if (g[i] && g[i].connected) { p = g[i]; break; } if (!p) return null;
  var b = p.buttons.map(function (x) { return x && x.pressed; }), pv = padPrev, hit = function (i) { return b[i] && !pv[i]; }/* the last frame's buttons, held apart: padPrev is the new set by the time hit is asked (every press was lost) */, mv = stick(p.axes[0] || 0, p.axes[1] || 0), lk = stick(p.axes[2] || 0, p.axes[3] || 0), o = { lx: mv[0], ly: mv[1], rx: lk[0], ry: lk[1], a: b[0], run: !!b[10], hit: hit, lt: p.buttons[6] ? p.buttons[6].value : 0, rt: p.buttons[7] ? p.buttons[7].value : 0 }; padPrev = b; return o; }

/* ------------------------------------------------ the room list, the labels */
var hereR = -1, tipT = null;
HOUSE.rooms.forEach(function (R, i) { if (!$('r' + R.s)) return; var b = document.createElement('button'); b.innerHTML = R.name + '<span>' + (R.s ? 'Up' : 'Down') + '</span>'; b.onclick = function () { goRoom(i); $('side').classList.remove('open'); }; R.btn = b; $('r' + R.s).appendChild(b); });
var lessonW = '', tipOn = false;
function tip(s) { var e = $('tip'); clearTimeout(tipT); if (!s) { tipOn = false; e.textContent = lessonW; e.style.opacity = lessonW ? 1 : 0; return; } tipOn = true; e.textContent = s; e.style.opacity = 1; tipT = setTimeout(function () { tip(''); }, 2600); }
function lesson(w) { if (w === lessonW) return; lessonW = w; if (tipOn) return; var e = $('tip'); e.style.opacity = 0; setTimeout(function () { if (!tipOn) { e.textContent = lessonW; e.style.opacity = lessonW ? 1 : 0; } }, 450); }
var whereT = null;
function where(i) { if (i === hereR) return; hereR = i; HOUSE.rooms.forEach(function (R, j) { if (R.btn) R.btn.classList.toggle('here', j === i); }); var e = $('where'); if (i < 0) { e.style.opacity = 0; return; }
  e.style.opacity = 0; setTimeout(function () { e.textContent = HOUSE.rooms[i].name; e.style.opacity = 1; clearTimeout(whereT); whereT = setTimeout(function () { e.style.opacity = 0; }, 2400); }, 350); }
/* a move without a cut: the view goes down to the ground's colour and comes back */
var fade = { k: 0, to: 0, then: null };
function tele(p, yaw) { fade.to = 1; fade.then = function () { me.p = p.slice(); me.yaw = yaw; me.vz = 0; me.v = [0, 0]; me.eo = 0; plan.s = storey(); fade.to = 0; }; }
function goRoom(i) { var R = HOUSE.rooms[i]; if (plan.on) { plan.s = R.s; return; } var x = (R.x0 + R.x1) / 2, y = (R.y0 + R.y1) / 2;
  if (R.k === 'hall') { x = -.18; y = .45; } if (R.k === 'landing') { x = -.18; y = .6; } var S = solids(), k, best = null;
  for (k = 0; k < 40 && !best; k++) { var a = k * 2.4, r = k * .02, tx = x + Math.cos(a) * r, ty = y + Math.sin(a) * r; if (!blocked(tx, ty, R.s * H + .01, S)) best = [tx, ty, Math.max(R.s * H, floorAt(tx, ty, R.s * H + .02, S))]; }
  if (best) tele(best, Math.atan2(y - (R.y0 + R.y1) / 2 + .001, x - (R.x0 + R.x1) / 2 + .001)); }

/* ------------------------------------------------ the frame */
var clock = 0, last = performance.now(), cam = { e: null, c: null, cut: 9 }, MAXM = 4;
function lerp3(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function frame(now) { if (!live) return; var dt = Math.min(.05, (now - last) / 1000); last = now; if (shown || !warm) { if (!shown) dt = 0; clock += dt; try { tick(dt); draw(); warm = true; } catch (e) { FH.errs.push(String(e && e.stack || e)); throw e; } } requestAnimationFrame(frame); }
function tick(dt) { var pad = readPad(), mx = 0, my = 0, look = [0, 0], jump = false, run = !!(keys.ShiftLeft || keys.ShiftRight);
  if (keys.KeyW || keys.ArrowUp) my += 1; if (keys.KeyS || keys.ArrowDown) my -= 1; if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1; if (keys.Space) jump = true;
  if (touch.move) { mx += Math.max(-1, Math.min(1, (touch.move.x - touch.move.x0) / 50)); my -= Math.max(-1, Math.min(1, (touch.move.y - touch.move.y0) / 50)); }
  look[0] += mouse.dx * .0024; look[1] += mouse.dy * .0024; mouse.dx = mouse.dy = 0;
  if (pad) { mx += pad.lx; my -= pad.ly; look[0] += pad.rx * BODY.look[0] * dt; look[1] += pad.ry * BODY.look[1] * dt; if (pad.a) jump = true; if (pad.run) run = true; if (pad.hit(2)) act(); if (pad.hit(3)) togglePlan();
    if (pad.hit(4)) { if (plan.on) plan.s = 0; else tip('Tools come later'); } if (pad.hit(5)) { if (plan.on) plan.s = 1; else tip('Tools come later'); } if (pad.hit(1) && plan.on) togglePlan(); if (pad.hit(7) && !plan.on) letGo(); }
  if (outDone) { mx = 0; my = 0; look = [0, 0]; jump = false; }
  var ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  if (plan.on) { plan.yaw -= look[0] * 1.2 + mx * 1.4 * dt; plan.tilt = Math.max(.35, Math.min(1.45, plan.tilt + look[1] * .8)); plan.dist = Math.max(2.2, Math.min(5.5, plan.dist - my * 2 * dt)); walk(dt, 0, 0, false); }
  else { me.yaw -= look[0]; me.pitch = Math.max(-1.35, Math.min(1.35, me.pitch - look[1])); walk(dt, mx, my, jump, run); }
  plan.k += ((plan.on ? 1 : 0) - plan.k) * Math.min(1, dt * 3.2);
  reachStep(dt); stepBall(dt);
  fade.k += (fade.to - fade.k) * Math.min(1, dt * 7); if (fade.to === 1 && fade.k > .97 && fade.then) { var f = fade.then; fade.then = null; f(); }
  palK += (palT - palK) * Math.min(1, dt * 6);
  where(roomAt(me.p[0], me.p[1], storey()));
  /* OUT OF THE FRONT DOOR (the game): in the doorway, the door open, the house hands you over and stands still */
  if (opt.onOut && !outDone && S === 8 && me.p[2] < .5 && me.p[1] < (opt.outY == null ? .045 : opt.outY)) { outDone = true; opt.onOut({ p: me.p.slice(), yaw: me.yaw, pitch: me.pitch }); }
  /* the camera: your eye, or above the floor you look down on, eased between */
  var e = eyePt(), f2 = [Math.cos(me.yaw) * Math.cos(me.pitch), Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch)], wc = [e[0] + f2[0], e[1] + f2[1], e[2] + f2[2]];
  var pc = [0, 1.5, plan.s * H + .1], pe = [pc[0] + Math.cos(plan.yaw) * Math.cos(plan.tilt) * plan.dist, pc[1] + Math.sin(plan.yaw) * Math.cos(plan.tilt) * plan.dist, pc[2] + Math.sin(plan.tilt) * plan.dist];
  var k = ease(plan.k); cam.e = lerp3(e, pe, k); cam.c = lerp3(wc, pc, k); cam.cut = 9 + (plan.s * H + .86 - 9) * Math.min(1, k * 1.6); cam.plan = k > .02; }
function uScene(VP, clip, idOff) { var P = SCENE, u = P.u, pa = PAL.dark, pb = PAL.light; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, VP);
  gl.uniform3fv(u.uPal, new Float32Array([].concat.apply([], pa.m))); gl.uniform3fv(u.uPal2, new Float32Array([].concat.apply([], pb.m))); gl.uniform1f(u.uMix, palK); gl.uniform2fv(u.uShade, pa.shade); gl.uniform2fv(u.uShade2, pb.shade);
  gl.uniform3fv(u.uLp, LP); gl.uniform3fv(u.uLb0, LB0); gl.uniform3fv(u.uLb1, LB1); gl.uniform4fv(u.uClip, clip || [0, 0, 0, -1]); gl.uniform1f(u.uCut, cam.cut); gl.uniform1f(u.uIdOff, idOff || 0); gl.uniform3fv(u.uEye, cam.e); gl.uniform1fv(u.uLon, LONU); gl.uniform4fv(u.uBallL, [BALL.p[0], BALL.p[1], BALL.p[2], BALL.st === 'lies' ? .35 : 1]); gl.uniform1f(u.uHole, 1); }
var LP = new Float32Array([].concat.apply([], HOUSE.lights.map(function (l) { return l.p; }))), LB0 = new Float32Array([].concat.apply([], HOUSE.lights.map(function (l) { return l.box.slice(0, 3); }))), LB1 = new Float32Array([].concat.apply([], HOUSE.lights.map(function (l) { return l.box.slice(3); })));
function drawAll(withBall, refl) { var u = SCENE.u; gl.uniform1f(u.uS, 1); gl.uniform1f(u.uHole, 1); gl.uniformMatrix4fv(u.uM, false, ID); gl.bindVertexArray(VH.v); gl.drawArrays(gl.TRIANGLES, 0, VH.n);
  DOORS.forEach(function (o) { var V = o.d.front ? VF : VL; gl.uniform1f(u.uHole, o.d.k !== 'main' && (doorLit(o) || o.st > 0) ? 1 : 0); gl.uniformMatrix4fv(u.uM, false, leafM(o)); gl.bindVertexArray(V.v); gl.drawArrays(gl.TRIANGLES, 0, V.n); });
  SOCK.forEach(function (k) { if (k.k === 'hid' && !k.found && !refl) return; gl.uniform1f(u.uHole, k.lit() || k.used ? (k.k === 'range' && k.used ? .8 + .2 * Math.sin(clock * 9) : 1) : 0); gl.uniformMatrix4fv(u.uM, false, k.M); gl.bindVertexArray(VS.v); gl.drawArrays(gl.TRIANGLES, 0, VS.n); });
  gl.uniform1f(u.uHole, 1); gl.uniformMatrix4fv(u.uM, false, modelM(GATE.hinge, Math.PI - GATE.ang)); gl.bindVertexArray(VG.v); gl.drawArrays(gl.TRIANGLES, 0, VG.n);
  if (withBall) { gl.uniform1f(u.uS, BALL.r); gl.uniformMatrix4fv(u.uM, false, modelM(BALL.p, BALL.ang)); gl.bindVertexArray(VB.v); gl.drawArrays(gl.TRIANGLES, 0, VB.n); } }
function draw() { var dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  var F = fb(w, h), bg = lerp3(PAL.dark.bg, PAL.light.bg, palK); gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.viewport(0, 0, w, h);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
  gl.clearBufferfv(gl.COLOR, 0, [bg[0], bg[1], bg[2], 1]); gl.clearBufferfv(gl.COLOR, 1, [0, 1e4, 0, 1]); gl.clearBufferfv(gl.COLOR, 2, [.5, .5, .5, 1]); gl.clearBufferfi(gl.DEPTH_STENCIL, 0, 1, 0);
  var Pm = persp(cam.plan ? .9 : BODY.fov() * Math.PI / 180/* the game's own view (was 1.25 rad, 72) */, w / h, .012, 30), V = look(cam.e, cam.c, [0, 0, 1]), VP = mmul(Pm, V);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST);
  uScene(VP, null, 0); drawAll(true, false); if (!cam.plan) halo(VP, V);
  /* THE MIRRORS: the nearest few that face you and are on the screen, each its own reflection inside its stencil */
  var e = cam.e, list = [];
  if (!cam.plan) MIR.forEach(function (m, i) { var q = m.q, side = dot(q.n, e) - m.d; if (side <= .005) return; var dd = Math.hypot(e[0] - q.c[0], e[1] - q.c[1], e[2] - q.c[2]); if (dd > 3.4) return;
    var inF = false; m.corners.forEach(function (c) { var x = VP[0] * c[0] + VP[4] * c[1] + VP[8] * c[2] + VP[12], y = VP[1] * c[0] + VP[5] * c[1] + VP[9] * c[2] + VP[13], ww = VP[3] * c[0] + VP[7] * c[1] + VP[11] * c[2] + VP[15]; if (ww > 0 && Math.abs(x) < ww * 1.05 && Math.abs(y) < ww * 1.05) inF = true; });
    var ce = [q.c[0], q.c[1], q.c[2]], cw = VP[3] * ce[0] + VP[7] * ce[1] + VP[11] * ce[2] + VP[15]; if (!inF && cw < 0) return; list.push({ m: m, i: i, d: dd }); });
  list.sort(function (a, b) { return a.d - b.d; }); list = list.slice(0, MAXM); FH.mirrorsDrawn = list.length;
  if (list.length) { gl.enable(gl.STENCIL_TEST); gl.useProgram(FLAT.p); gl.uniformMatrix4fv(FLAT.u.uVP, false, VP); gl.drawBuffers([gl.NONE, gl.NONE, gl.NONE]); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    list.forEach(function (L, j) { gl.stencilFunc(gl.ALWAYS, j + 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.bindVertexArray(L.m.v); gl.drawArrays(gl.TRIANGLES, 0, 6); });
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    list.forEach(function (L, j) { var q = L.m.q, R = reflM(q.n, L.m.d), VPR = mmul(VP, R); gl.stencilFunc(gl.EQUAL, j + 1, 255);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]); gl.useProgram(WIPE.p); gl.uniform3fv(WIPE.u.uBg, bg); gl.depthFunc(gl.ALWAYS); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthFunc(gl.LESS); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); uScene(VPR, [q.n[0], q.n[1], q.n[2], L.m.d - .0005], 100000 * (j + 1)); drawAll(true, true); gl.frontFace(gl.CCW);
      /* the glass over it: a breath of silver */
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE, gl.NONE]); gl.useProgram(FLAT.p); gl.uniformMatrix4fv(FLAT.u.uVP, false, VP); var gc = lerp3(PAL.dark.m[MM.glass], PAL.light.m[MM.glass], palK); gl.uniform4fv(FLAT.u.uC, [gc[0], gc[1], gc[2], .1]);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(L.m.v); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); });
    gl.disable(gl.STENCIL_TEST); gl.depthMask(true); }
  /* to the screen, with the outlines */
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(POST.p);
  [0, 1, 2].forEach(function (i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, F.t[i]); }); gl.uniform1i(POST.u.uC, 0); gl.uniform1i(POST.u.uI, 1); gl.uniform1i(POST.u.uN, 2);
  gl.uniform2fv(POST.u.uPx, [1 / w, 1 / h]); gl.uniform3fv(POST.u.uInk, lerp3(PAL.dark.line, PAL.light.line, palK)); gl.uniform1f(POST.u.uFade, fade.k); gl.uniform3fv(POST.u.uFadeC, bg);
  gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLES, 0, 3); FH.frames = (FH.frames || 0) + 1; }
FH.lesson = function () { return S; }; FH.letGo = letGo; FH.call = call; FH.sock = SOCK; FH.gate = GATE; FH.lon = LON; FH.me = me; FH.ball = BALL; FH.doors = DOORS; FH.act = act; FH.plan = plan; FH.togglePlan = togglePlan; FH.goRoom = goRoom; FH.step = function (dt) { tick(dt); draw(); }; FH.tele = function (p, yaw, pitch) { me.p = p.slice(); me.yaw = yaw; if (pitch != null) me.pitch = pitch; };
/* waking: the room comes up slowly out of the dark */
requestAnimationFrame(function (t) { last = t; requestAnimationFrame(frame); if ($('veil')) setTimeout(function () { $('veil').style.opacity = 0; }, 120);  });
return { FH: window.FH, me: me, show: function () { shown = true; last = performance.now(); }, stop: function () { live = false; try { if (document.pointerLockElement === cv) document.exitPointerLock(); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (_) {} } };
};
