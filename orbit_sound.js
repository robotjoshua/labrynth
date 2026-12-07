/* ORBIT'S SOUND (2026-11-21). The runner's own small set, in place of the few sounds it borrowed from the building game
   (a footstep's thud, a key, the mark's bell) and the wind alone:

   THE ROLL   a low tone under everything, the ball on the floor. Its pitch and its brightness follow the speed (an
              octave and more from the launch to the cap), and it CUTS while the ball is in the air: a hop is heard
              as a gap, a landing as the tone coming back.
   THE PULSE  a soft tick in time, faster in each of the speed's bands (none in the launch, then two, three and four a
              second), and with the third and fourth bands a fifth and then an octave open over the roll: the speed is
              heard as tempo and as a fuller chord, not only as pitch.
   ONE-SHOTS  short and each its own shape, so they are told apart without looking:
              jump   a quick rising chirp            land   a low thump, falling
              mark   a clear ping, a step higher for every mark of the chain (five notes to the octave)
              hoop   two pings at once, a fourth apart
              ring   the ring made again: three notes rising
              portal a breath of noise sweeping up, and a tone falling under it
              hit    the ring lost: a burst of noise and a square tone falling
              end    the run over: a lower, longer fall, and the roll stops
              miss   the chain let go: a dull knock, only when there was a chain to lose

   Nothing here knows the page. The page's glue hands in {c: the audio context, out: where to send (the game's own
   master bus), V: the Sound volume 0..1} each step, or null when Sound is off, the page hidden or the volume nothing:
   with null no one-shot is made and the roll is shut. voice() and band() are pure (test/orbittest.cjs checks them, and
   checks with a counting stand-in for the audio context that null makes no sound at all).
   NOT HEARD BY ANYONE YET: every level and shape here was set by numbers and by an off-line render's peaks. */
(function (root) {
'use strict';
var O = root.CMSOrbit, T = O.T;
var P = {
  f0: 49, oct: 1.25,                 /* the roll's pitch at the launch (a low G), and the octaves it rises to the cap */
  cut: [240, 2100],                  /* its brightness: the low-pass, launch to cap */
  roll: 0.03, rumble: 0.5,           /* its level, and how much of it is the floor's rumble (noise). Measured off-line at Sound 60: about -42 dB at the launch to -38 at the cap, under every one-shot's peak (-17 to -28) and a little over the music's average (-46) */
  rate: [0, 2, 3, 4],                /* the pulse, ticks a second, by band */
  tick: 0.05,
  lay: [0.5, 0.35],                  /* the fifth (band 2 on) and the octave (band 3) over the roll */
  scale: [0, 2, 4, 7, 9],            /* the mark's notes, in semitones: five to the octave */
  mark: 587.33                       /* the first mark's note (D5) */
};
function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
/* which of the speed's bands (CMSOrbit.T.bands): 0 the launch, then 1, 2, 3 */
function band(v) { var B = T.bands, i; for (i = 0; i < B.length; i++) if (v < B[i][0]) return i; return B.length - 1; }
/* what the roll is for a state: pure */
function voice(S) {
  var k = clamp((S.v - T.launch) / (T.cap - T.launch)), air = S.w > 0 || !!S.over, b = band(S.v);
  return { on: !air, k: k, f: P.f0 * Math.pow(2, k * P.oct), cut: P.cut[0] * Math.pow(P.cut[1] / P.cut[0], k), g: air ? 0 : P.roll * (0.6 + 0.4 * k), band: b, rate: P.rate[b], lay: [b >= 2 ? P.lay[0] : 0, b >= 3 ? P.lay[1] : 0] };
}
/* a mark's note for a chain of n */
function markF(n) { n = Math.max(0, Math.min(14, n | 0)); return P.mark * Math.pow(2, (12 * Math.floor(n / P.scale.length) + P.scale[n % P.scale.length]) / 12); }

/* ---- the roll: made once for a context, steered every step, and dying away by itself when it is not steered */
var R = null, ST = { ph: 0, n: 0, shots: 0, last: null };
function noise(c) { if (R && R.nz && R.c === c) return R.nz; var b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0), i, x = 0; for (i = 0; i < d.length; i++) { x = x * 0.7 + (Math.random() * 2 - 1) * 0.3; d[i] = x * 2.2; } return b; }   /* a second of soft noise */
function build(c, out) {
  if (R && R.c === c) return R;
  try {
    var r = { c: c, nz: null }, lp = c.createBiquadFilter(), g = c.createGain(), mk = function (type, gn) { var o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.value = P.f0; a.gain.value = gn; o.connect(a); a.connect(lp); o.start(); return { o: o, a: a }; };
    lp.type = 'lowpass'; lp.Q.value = 0.8; lp.frequency.value = P.cut[0]; g.gain.value = 0; lp.connect(g); g.connect(out);
    r.lp = lp; r.g = g; r.a = mk('sawtooth', 0.42); r.b = mk('sawtooth', 0.42); r.sub = mk('sine', 0.8); r.fif = mk('triangle', 0); r.oc = mk('triangle', 0);
    r.nz = noise(c); var ns = c.createBufferSource(), nf = c.createBiquadFilter(), na = c.createGain(); ns.buffer = r.nz; ns.loop = true; nf.type = 'bandpass'; nf.Q.value = 0.7; nf.frequency.value = 180; na.gain.value = P.rumble; ns.connect(nf); nf.connect(na); na.connect(lp); ns.start(); r.nf = nf;
    R = r;
  } catch (e) { R = null; }
  return R;
}
function aim(p, v, now, tc) { try { p.setTargetAtTime(v, now, tc); } catch (e) {} }
/* each step. au: {c, out, V} or null (no sound). */
function roll(au, S, dt) {
  var vo = voice(S);
  ST.last = au ? vo : null;
  if (!au) { if (R) { var n0 = R.c.currentTime; try { R.g.gain.cancelScheduledValues(n0); } catch (e) {} aim(R.g.gain, 0, n0, 0.04); } ST.ph = 0; return vo; }
  var r = build(au.c, au.out); if (!r) return vo; var now = au.c.currentTime, G = r.g.gain;
  if (G.cancelAndHoldAtTime) G.cancelAndHoldAtTime(now); else G.cancelScheduledValues(now);
  aim(G, vo.g * au.V, now, vo.on ? 0.035 : 0.02);   /* off the floor it is gone in a fiftieth of a second */
  aim(G, 0, now + 0.3, 0.1);                        /* not steered for a third of a second (a pause, the run left): it dies away */
  aim(r.a.o.frequency, vo.f, now, 0.06); aim(r.b.o.frequency, vo.f * 1.008, now, 0.06); aim(r.sub.o.frequency, vo.f / 2, now, 0.06);
  aim(r.fif.o.frequency, vo.f * 1.5, now, 0.06); aim(r.oc.o.frequency, vo.f * 2, now, 0.06);
  aim(r.fif.a.gain, vo.lay[0], now, 0.6); aim(r.oc.a.gain, vo.lay[1], now, 0.6);   /* a layer comes in over a second, never at once */
  aim(r.lp.frequency, vo.on ? vo.cut : P.cut[0] * 0.6, now, 0.05); aim(r.nf.frequency, 120 + 500 * vo.k, now, 0.1);
  /* the pulse */
  if (vo.rate > 0 && !S.over) { ST.ph += vo.rate * dt; if (ST.ph >= 1) { ST.ph -= Math.floor(ST.ph); tick(au, vo, ST.n++); } } else ST.ph = 0;
  return vo;
}
function env(au, node, peak, t0, at, dur) { var a = au.c.createGain(); a.gain.setValueAtTime(0.0001, t0); a.gain.linearRampToValueAtTime(Math.max(0.0002, peak * au.V), t0 + at); a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); node.connect(a); a.connect(au.out); return a; }
function tone(au, f0, f1, dur, type, peak, dl, at) { var c = au.c, t0 = c.currentTime + (dl || 0), o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); env(au, o, peak, t0, at || 0.006, dur); o.start(t0); o.stop(t0 + dur + 0.03); ST.shots++; }
function hiss(au, f0, f1, q, dur, peak, dl, at) { var c = au.c, t0 = c.currentTime + (dl || 0), s = c.createBufferSource(), bp = c.createBiquadFilter(); s.buffer = (R && R.c === c && R.nz) || noise(c); s.loop = true; bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t0); if (f1 !== f0) bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur); s.connect(bp); env(au, bp, peak, t0, at || 0.006, dur); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.03); ST.shots++; }
function tick(au, vo, n) { tone(au, vo.f * 4, vo.f * 3.6, 0.07, 'sine', P.tick * (n % 4 === 0 ? 1 : 0.55), 0, 0.004); }

/* a one-shot. au: {c, out, V} or null (then nothing). x: {chain} for a mark */
var SHOTS = {
  jump: function (au) { tone(au, 260, 620, 0.11, 'triangle', 0.1, 0, 0.008); },
  land: function (au) { tone(au, 130, 52, 0.15, 'sine', 0.13, 0, 0.004); hiss(au, 420, 180, 0.8, 0.07, 0.05, 0, 0.003); },
  mark: function (au, x) { var f = markF(x && x.chain || 0); tone(au, f, f, 0.16, 'sine', 0.085, 0, 0.004); tone(au, f * 2, f * 2, 0.09, 'sine', 0.03, 0, 0.003); },
  hoop: function (au, x) { var f = markF(x && x.chain || 0); tone(au, f, f, 0.3, 'triangle', 0.09, 0, 0.005); tone(au, f * 4 / 3, f * 4 / 3, 0.3, 'triangle', 0.075, 0.03, 0.005); },
  ring: function (au) { tone(au, 392, 392, 0.2, 'triangle', 0.1, 0, 0.006); tone(au, 587.33, 587.33, 0.2, 'triangle', 0.1, 0.09, 0.006); tone(au, 784, 784, 0.34, 'triangle', 0.11, 0.18, 0.006); },
  portal: function (au) { hiss(au, 260, 2600, 1.6, 0.55, 0.16, 0, 0.12); tone(au, 330, 98, 0.6, 'sine', 0.12, 0, 0.05); },
  hit: function (au) { hiss(au, 900, 220, 0.6, 0.2, 0.2, 0, 0.003); tone(au, 190, 62, 0.26, 'square', 0.07, 0, 0.004); },
  end: function (au) { hiss(au, 700, 90, 0.5, 0.6, 0.16, 0, 0.004); tone(au, 147, 36.7, 0.7, 'sawtooth', 0.07, 0, 0.006); tone(au, 98, 49, 0.7, 'sine', 0.12, 0.02, 0.01); },
  miss: function (au) { tone(au, 150, 92, 0.1, 'triangle', 0.07, 0, 0.004); }
};
function shot(au, name, x) { var f = SHOTS[name]; if (!au || !f || !(au.V > 0)) return false; try { f(au, x); } catch (e) { return false; } return true; }
/* shut the roll now (the run left) */
function quiet() { if (R) { var n = R.c.currentTime; try { R.g.gain.cancelScheduledValues(n); } catch (e) {} aim(R.g.gain, 0, n, 0.05); } ST.ph = 0; }

root.CMSOrbitSound = { P: P, band: band, voice: voice, markF: markF, roll: roll, shot: shot, quiet: quiet, SHOTS: SHOTS, stat: ST };
})(typeof window !== 'undefined' ? window : globalThis);
