/* THE LASER'S SOUND, IN ONE PLACE (2026-11-24). The Reader's beam and the gift wall's (index.html gmWeld) and the page it
   can be listened to on (laser-sounds.html) both make their sound here, so what is heard on the page is what the game
   plays.

   Owner, of the beam's first sound (a hum on the music's chord): "TONE DOWN THE LASER SOUND, AND MAKE IT NOT MUSICAL".
   Of the noise-only one that followed, and of the arc after it: "the lazer sounds are fucked up", "lazer nois iss
   absolutely broken" (asked: the sound itself is ugly, it cuts in and out, it is silent or out of step). Recorded off
   the game's bus, the game's music sits almost wholly under 400 Hz; a bright crackling noise over it reads as a broken
   speaker whatever it is meant to be. So the sounds here are smooth and low, and none of them reads the music: the ones
   with a pitch keep one of their own, off the scale.

     CMSLaser.kinds                         [{id, name, note, pitched}]
     CMSLaser.start(ctx, out, id, vol, room) -> h    out: the node it plays into; vol: 0 to 1 (the Sound setting times
                                                    GM_LZ.weld.vol); room: {node, share} a share into a reverb, or null
     h.tick()      every frame while it burns (some sounds lay events down ahead on the audio clock)
     h.hush(on)    mute and unmute without stopping (frames stalled)
     h.stop()      fade and stop

   Every kind is matched to the same loudness (gain, see test/soundrig/lasercal.cjs): about -37 dB at the game's bus
   with Sound at 60. */
(function () {
  'use strict';
  var NZ = null;
  function noise(c) { /* three seconds of white noise, made once */
    if (!NZ || NZ.sampleRate !== c.sampleRate) { var n = Math.floor(c.sampleRate * 3), d, i; NZ = c.createBuffer(1, n, c.sampleRate); d = NZ.getChannelData(0); for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    return NZ;
  }
  function nz(c, t, rate, L) { var s = c.createBufferSource(); s.buffer = noise(c); s.loop = true; s.playbackRate.value = rate == null ? 1 : rate; s.start(t, Math.random() * 2.9); L.push(s); return s; }
  function os(c, t, type, f, L) { var o = c.createOscillator(); o.type = type; o.frequency.value = f; o.start(t); L.push(o); return o; }
  function gn(c, v) { var g = c.createGain(); g.gain.value = v; return g; }
  function fl(c, type, f, q) { var b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }
  function chain() { for (var i = 1; i < arguments.length; i++) arguments[i - 1].connect(arguments[i]); return arguments[arguments.length - 1]; }
  /* a slow random wander added to a parameter: noise played so slowly that it gives `per` new values a second, joined by lines */
  function drift(c, t, L, param, per, depth) { var s = nz(c, t, per / c.sampleRate, L), g = gn(c, depth); s.connect(g); g.connect(param); }
  /* a parameter that starts at a and settles on b */
  function glide(p, t, a, b, tau) { p.setValueAtTime(a, t); p.setTargetAtTime(b, t, tau); }
  /* one short grain at s0 on the audio clock, into the sound's own gain: a band of noise, or a sine */
  function grain(h, s0, o) {
    var c = h.c, a = c.createGain(), s, f;
    a.gain.setValueAtTime(0, s0); a.gain.linearRampToValueAtTime(o.g, s0 + (o.at || .0015)); a.gain.setTargetAtTime(0, s0 + (o.at || .0015), o.du / 4);
    if (o.sine) { s = c.createOscillator(); s.type = 'sine'; s.frequency.setValueAtTime(o.f, s0); if (o.f1) s.frequency.exponentialRampToValueAtTime(o.f1, s0 + o.du); s.connect(a); s.start(s0); }
    else { s = c.createBufferSource(); s.buffer = noise(c); f = fl(c, 'bandpass', o.f, o.q || 2.2); s.connect(f); f.connect(a); s.start(s0, Math.random() * 2.8); }
    a.connect(h.m); s.stop(s0 + o.du + .04);
  }

  var KINDS = [
    { id: 'torch', name: 'Torch', pitched: false, note: 'A soft steady rush of air, like a gas torch. No crackle, no buzz, no pitch.',
      gain: 0.072, inT: .03, outT: .07,
      build: function (c, t, m, h) {
        var L = h.src, a = fl(c, 'lowpass', 620, .5), b = fl(c, 'lowpass', 620, .5), g = gn(c, 1), o = c.createOscillator(), og = c.createGain();
        chain(nz(c, t, 1, L), a, b, fl(c, 'highpass', 110, .5), g, m); drift(c, t, L, g.gain, 5, .16);/* it breathes */
        chain(nz(c, t, 1.3, L), fl(c, 'bandpass', 1500, .8), gn(c, .03), m);/* the air at its tip, barely */
        glide(a.frequency, t, 1100, 620, .09);/* lit: brighter for a moment, and a soft low puff */
        o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(60, t + .2); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.35, t + .02); og.gain.setTargetAtTime(0, t + .02, .06); chain(o, og, m); o.start(t); o.stop(t + .5);
        h.f = [a, b];
      },
      off: function (h, t) { h.f.forEach(function (f) { f.frequency.cancelScheduledValues(t); f.frequency.setTargetAtTime(240, t, .09); }); } },

    { id: 'hum', name: 'Low hum', pitched: true, note: 'Smooth and dark: a transformer\'s hum with a slow beat in it. A pitch of its own, very low.',
      gain: 0.027, inT: .04, outT: .08,
      build: function (c, t, m, h) {
        var L = h.src, lp = fl(c, 'lowpass', 520, .5), g = gn(c, 1), F = [[80, 'sine', .5], [80.6, 'sine', .5], [160.9, 'triangle', .6], [241.7, 'sine', .3], [322.6, 'sine', .12]];
        h.o = F.map(function (q) { var o = os(c, t, q[1], q[0], L); glide(o.frequency, t, q[0] * .8, q[0], .05);/* it spools up */ chain(o, gn(c, q[2]), lp); return [o, q[0]]; });
        chain(lp, g, m); drift(c, t, L, g.gain, 3, .1);
        chain(nz(c, t, 1, L), fl(c, 'lowpass', 300, .5), gn(c, .12), m);/* a little air under it */
      },
      off: function (h, t) { h.o.forEach(function (q) { q[0].frequency.cancelScheduledValues(t); q[0].frequency.setTargetAtTime(q[1] * .7, t, .1); }); } },

    { id: 'buzz', name: 'Warm buzz', pitched: true, note: 'An energy beam: two low saws a hair apart behind a soft filter. Richer than the hum, still dark.',
      gain: 0.022, inT: .03, outT: .07,
      build: function (c, t, m, h) {
        var L = h.src, a = fl(c, 'lowpass', 380, 1.2), b = fl(c, 'lowpass', 700, .5);
        h.o = [88, 88.9].map(function (f) { var o = os(c, t, 'sawtooth', f, L); glide(o.frequency, t, f * .85, f, .05); o.connect(a); return [o, f]; });
        chain(a, b, m); glide(a.frequency, t, 900, 380, .08); drift(c, t, L, a.frequency, 4, 50);/* the filter wanders a little */
        h.f = [a];
      },
      off: function (h, t) { h.f[0].frequency.cancelScheduledValues(t); h.f[0].frequency.setTargetAtTime(150, t, .08); h.o.forEach(function (q) { q[0].frequency.cancelScheduledValues(t); q[0].frequency.setTargetAtTime(q[1] * .75, t, .1); }); } },

    { id: 'beam', name: 'Beam tone', pitched: true, note: 'A clean steady tone with a slow shimmer, rising as it comes on. The clearest pitch of them.',
      gain: 0.0085, inT: .04, outT: .07,
      build: function (c, t, m, h) {
        var L = h.src, lp = fl(c, 'lowpass', 2000, .5), F = [[430, .8], [433.2, .8], [863, .1]];
        h.o = F.map(function (q) { var o = os(c, t, 'sine', q[0], L); glide(o.frequency, t, q[0] * .85, q[0], .06); chain(o, gn(c, q[1]), lp); return [o, q[0]]; });
        lp.connect(m);
        chain(nz(c, t, 1, L), fl(c, 'bandpass', 1800, 1), gn(c, .02), m);
      },
      off: function (h, t) { h.o.forEach(function (q) { q[0].frequency.cancelScheduledValues(t); q[0].frequency.setTargetAtTime(q[1] * .8, t, .09); }); } },

    { id: 'throb', name: 'Deep throb', pitched: false, note: 'A dark rush that pulses about six times a second, like something heavy turning.',
      gain: 0.157, inT: .04, outT: .09,
      build: function (c, t, m, h) {
        var L = h.src, am = gn(c, .66), lf = os(c, t, 'sine', 6.4, L), a = fl(c, 'lowpass', 460, .5), b = fl(c, 'lowpass', 460, .5);
        chain(lf, gn(c, .34), am.gain); drift(c, t, L, lf.frequency, 2, .5);
        chain(nz(c, t, 1, L), a, b, fl(c, 'highpass', 90, .5), am); chain(os(c, t, 'sine', 58, L), gn(c, .1), am); chain(os(c, t, 'sine', 116.5, L), gn(c, .07), am);
        am.connect(m); h.lf = lf;
      },
      off: function (h, t) { h.lf.frequency.cancelScheduledValues(t); h.lf.frequency.setTargetAtTime(2.5, t, .1); } },

    { id: 'scan', name: 'Scanner', pitched: false, note: 'A quiet rush with a soft even tick under it, thirteen a second: a machine reading.',
      gain: 0.141, inT: .03, outT: .06,
      build: function (c, t, m, h) {
        var L = h.src; chain(nz(c, t, 1, L), fl(c, 'lowpass', 520, .5), fl(c, 'lowpass', 520, .5), fl(c, 'highpass', 110, .5), gn(c, .55), m); h.nx = t + .01;
      },
      tick: function (h) { var t = h.c.currentTime, n = 0; if (h.nx < t) h.nx = t; while (h.nx < t + .2 && n++ < 8) { grain(h, h.nx, { sine: 1, f: 760 * (.985 + .03 * Math.random()), du: .016, at: .002, g: .16 }); grain(h, h.nx, { sine: 1, f: 190, f1: 150, du: .03, at: .003, g: .3 }); h.nx += 1 / 13; } } },

    { id: 'arc', name: 'Arc', pitched: false, note: 'What it was before this page: a welding arc. A chopped buzz, frying and spatter.',
      gain: 0.092, inT: .012, outT: .05,
      build: function (c, t, m, h) {
        var L = h.src, lf = os(c, t, 'sawtooth', 104, L), bp = fl(c, 'bandpass', 620, 1.1), am = gn(c, .5), la = gn(c, .5), sa = gn(c, .625), sg = gn(c, .3), ns = nz(c, t, 1, L);
        drift(c, t, L, lf.frequency, 26, 14.5);/* the chopper's rate wanders: no settled pitch */ chain(lf, gn(c, .5), am.gain); chain(lf, gn(c, .5), la.gain);
        chain(ns, bp, fl(c, 'lowpass', 1700, .7), am, m); glide(bp.frequency, t, 620 * 1.7, 620, .07);
        chain(ns, fl(c, 'lowpass', 170, .5), la, gn(c, .5), m);
        chain(nz(c, t, 1.37, L), fl(c, 'bandpass', 3600, 2.4), fl(c, 'bandpass', 3600, 2.4), sa, sg, m); drift(c, t, L, sa.gain, 176, .64); glide(sg.gain, t, .3 * 1.7, .3, .07);
        h.f = [bp]; h.nx = t + .004; grain(h, t + .002, { f: 2400, du: .03, g: .6 });
      },
      tick: function (h) { var t = h.c.currentTime, n = 0, r; if (h.nx < t) h.nx = t; while (h.nx < t + .16 && n++ < 12) { r = Math.random(); grain(h, h.nx, { f: 2400 * (.6 + 1.4 * Math.random()), du: .012 + Math.random() * .038, g: .6 * (.12 + .88 * r * r * r) }); h.nx += Math.max(.012, -Math.log(1 - Math.random()) / 7); } },
      off: function (h, t) { h.f[0].frequency.cancelScheduledValues(t); h.f[0].frequency.setTargetAtTime(310, t, .08); } }
  ];
  var BY = {}; KINDS.forEach(function (k) { BY[k.id] = k; });
  var DEF = 'buzz';/* THE ONE THE GAME PLAYS (owner, 2026-11-24, having heard all seven on the page: "warm buzz all the way") */

  function start(c, out, id, vol, room) {
    var K = BY[id] || BY[DEF], t = c.currentTime, m = c.createGain(), h = { c: c, m: m, src: [], k: K, id: K.id, vol: Math.max(0, vol) * K.gain, quiet: false, done: false };
    m.gain.setValueAtTime(0, t); m.gain.setTargetAtTime(h.vol, t, K.inT); m.connect(out);
    if (room && room.node && room.share > 0) { var rs = gn(c, room.share); m.connect(rs); rs.connect(room.node); }
    K.build(c, t, m, h);
    h.tick = function () { if (!h.done && K.tick) K.tick(h); };
    h.hush = function (on) { on = !!on; if (h.done || on === h.quiet) return; h.quiet = on; var t1 = c.currentTime; m.gain.cancelScheduledValues(t1); m.gain.setTargetAtTime(on ? 0 : h.vol, t1, .05); };
    h.stop = function () {
      if (h.done) return; h.done = true; var t1 = c.currentTime;
      m.gain.cancelScheduledValues(t1); m.gain.setTargetAtTime(0, t1, K.outT); if (K.off) { try { K.off(h, t1); } catch (_) { } }
      h.src.forEach(function (s) { try { s.stop(t1 + K.outT * 8 + .05); } catch (_) { } });
      setTimeout(function () { try { m.disconnect(); } catch (_) { } }, (K.outT * 8 + .3) * 1000);
    };
    if (K.tick) K.tick(h);
    return h;
  }
  window.CMSLaser = { kinds: KINDS.map(function (k) { return { id: k.id, name: k.name, note: k.note, pitched: k.pitched }; }), start: start, _k: BY, def: DEF };
})();
