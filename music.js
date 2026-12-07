/* Cube Maze Studio: background music loops.
 *
 * Everything is synthesised with the Web Audio API. No audio files, no network.
 *
 *   CMSMusic.list()                 -> ['menu', 'wander', 'deep', 'still', 'span', 'warren',
 *                                       'threshold', 'lantern', 'undertow', 'horizon', 'mirror',
 *                                       and TEN MORE (2026-11-25): 'cistern', 'stairwell',
 *                                       'clockwork', 'vellum', 'causeway', 'hollow', 'lodestar', 'ember',
 *                                       'retrace', 'keystone', and ANCIENT: 'paean', 'libation',
 *                                       'ugarit', 'silk']
 *   CMSMusic.play(name, {fade})     start a loop, cross-fading from whatever is playing
 *   CMSMusic.stop({fade})           fade out
 *   CMSMusic.setVolume(0..1)
 *   CMSMusic.playing()              -> current loop name, or null
 *   CMSMusic.use(audioContext)      share an existing AudioContext (call it before play)
 *   CMSMusic.now(dt)                the key, chord and beat dt seconds from now (conductor)
 *   CMSMusic.voice(name, dry, room, t, note, ...)  a loop's instrument, played into the game's nodes
 *   CMSMusic.room(ctx)              the music's reverb impulse, for the game's own hall
 *   CMSMusic.duck(db, hold, rel)    dip the music under a big moment
 *   CMSMusic.tube(k, tau)           the music heard from inside a tube (k 0 open .. 1), over tau seconds
 *   CMSMusic.pulse(0..1, tau)       how much of the pulse layer (the bells) is heard
 *   CMSMusic.mixes()                -> ['endless']: play() takes these too, tracks shuffled and mixed
 *   CMSMusic.track()                the loop sounding now (a mix's current track; null in a quiet stretch)
 *   CMSMusic.grow(0..3)             how far a growing mix has grown (Endless: pads, thump, bells, plucks)
 *   CMSMusic.region(n)              the n-th track of the mix wanted (each part of the world its own)
 *   CMSMusic.moment()               a mix's quiet stretch ends now
 *   CMSMusic.jingle(big)            a short figure on the music's chord and beat (a claim's, or a smaller one)
 *
 * Nothing sounds until play() is called. Notes are scheduled about a second and a half
 * ahead from a timer against context.currentTime; every note's nodes are stopped and
 * disconnected once it has rung out, so the node count stays flat however long a loop runs.
 * Drones and slow wobbles are tuned to whole cycles per loop, so each repeat is identical
 * to the last and there is no seam.
 */
(function () {
  'use strict';

  var LOOK = 1.5;      // seconds scheduled ahead of currentTime
  var TICK = 250;      // timer period, ms
  var LOOPS = {};
  var ORDER = [];

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // small seeded random source, so the reverb and noise are the same on every run
  function rng(seed) {
    var s = seed % 2147483647 || 1;
    return function () {
      s = (s * 16807) % 2147483647;
      return s / 2147483647 * 2 - 1;
    };
  }

  function define(name, def) {
    def.events.sort(function (a, b) { return a[0] - b[0]; });
    LOOPS[name] = def;
    ORDER.push(name);
  }

  /* ------------------------------------------------------------------ voices */

  // keep a note's nodes until it has rung out, then tick() disconnects them
  function keep(inst, end, nodes, srcs) {
    inst.notes.push({ end: end, nodes: nodes, srcs: srcs });
  }

  // soft bell: a sine with a quiet octave above it, slow attack, long decay
  function bell(inst, t, m, vel, tau, far) {
    var c = inst.ctx, f = hz(m);
    var o1 = c.createOscillator(), o2 = c.createOscillator();
    var g2 = c.createGain(), env = c.createGain();
    var a = 0.09, end;
    tau = tau * 1.35;
    end = t + a + tau * 7;
    o1.type = 'sine'; o1.frequency.value = f;
    o2.type = 'sine'; o2.frequency.value = f * 2.004;   // a hair sharp, so it shimmers
    g2.gain.value = 0.07;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setTargetAtTime(0, t + a, tau);
    o1.connect(env); o2.connect(g2); g2.connect(env);
    env.connect(far ? inst.far : inst.near);
    env.connect(inst.echo);
    o1.start(t); o2.start(t); o1.stop(end); o2.stop(end);
    keep(inst, end, [o1, o2, g2, env], [o1, o2]);
  }

  // pad: two slightly detuned triangles through a low-pass, swelling in and out
  function pad(inst, t, m, dur, vel, cut) {
    var c = inst.ctx, f = hz(m);
    var o1 = c.createOscillator(), o2 = c.createOscillator();
    var lp = c.createBiquadFilter(), env = c.createGain();
    var a = dur * 0.45, rel = 2.4, end = t + dur + rel * 6;
    o1.type = 'triangle'; o1.frequency.value = f;
    o2.type = 'triangle'; o2.frequency.value = f * 1.006;
    lp.type = 'lowpass'; lp.frequency.value = cut || 800; lp.Q.value = 0.3;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setValueAtTime(vel, t + dur);
    env.gain.setTargetAtTime(0, t + dur, rel);
    o1.connect(lp); o2.connect(lp); lp.connect(env); env.connect(inst.far);
    o1.start(t); o2.start(t); o1.stop(end); o2.stop(end);
    keep(inst, end, [o1, o2, lp, env], [o1, o2]);
  }

  // soft low pulse: one rounded triangle thump, no click
  function thump(inst, t, m, vel) {
    var c = inst.ctx;
    var o = c.createOscillator(), env = c.createGain();
    var a = 0.04, tau = 0.26, end = t + a + tau * 7;
    o.type = 'triangle'; o.frequency.value = hz(m);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setTargetAtTime(0, t + a, tau);
    o.connect(env); env.connect(inst.near);
    o.start(t); o.stop(end);
    keep(inst, end, [o, env], [o]);
  }

  // pluck: a short muted note, a triangle whose low-pass closes as it dies away
  function pluck(inst, t, m, vel, tau, far) {
    var c = inst.ctx, f = hz(m);
    var o = c.createOscillator(), lp = c.createBiquadFilter(), env = c.createGain();
    var a = 0.012, end = t + a + tau * 7;
    o.type = 'triangle'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.Q.value = 0.4;
    lp.frequency.setValueAtTime(Math.min(2400, f * 5), t);
    lp.frequency.setTargetAtTime(f * 1.5, t + a, tau * 0.6);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setTargetAtTime(0, t + a, tau);
    o.connect(lp); lp.connect(env);
    env.connect(far ? inst.far : inst.near);
    env.connect(inst.echo);
    o.start(t); o.stop(end);
    keep(inst, end, [o, lp, env], [o]);
  }

  /* The five voices below belong to the tracks (threshold, lantern, undertow, horizon,
     mirror). Each can be placed left or right. */

  // where a note goes: placed left or right (pan), into the near or the far input,
  // with no send to the echo (0), a small one (1) or a full one (2)
  function route(inst, node, pan, far, echo, nodes) {
    var c = inst.ctx, last = node, p;
    if (pan && c.createStereoPanner) {
      p = c.createStereoPanner(); p.pan.value = pan;
      node.connect(p); last = p; nodes.push(p);
    }
    last.connect(far ? inst.far : inst.near);
    if (echo === 2) last.connect(inst.echo);
    else if (echo === 1) last.connect(inst.echoLo);
  }

  // keys: a soft electric piano. A sine bent by a second sine at the same pitch, which
  // gives a round bark at the start that mellows as the note rings, and a short high
  // tine on top. Harder notes are a little brighter.
  function keys(inst, t, m, vel, tau, pan) {
    var c = inst.ctx, f = hz(m);
    var car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain();
    var tine = c.createOscillator(), tg = c.createGain(), env = c.createGain();
    var a = 0.016, hard = Math.min(1, vel / 0.07), soft = Math.sqrt(Math.min(1, 330 / f));
    var nodes = [car, mod, mg, tine, tg, env], end;
    tau = tau || 0.9;
    end = t + 0.4 + tau * 6;
    car.type = 'sine'; car.frequency.value = f;
    mod.type = 'sine'; mod.frequency.value = f;
    mg.gain.setValueAtTime(f * (0.22 + 0.38 * hard) * soft * SHELF.keys, t);   // (SHELF.keys: the album's piano, less bark)
    mg.gain.setTargetAtTime(f * 0.1 * soft, t, 0.2);
    mod.connect(mg); mg.connect(car.frequency);
    tine.type = 'sine'; tine.frequency.value = f * 2.002;
    tg.gain.setValueAtTime(0.03 * soft * SHELF.keys, t);
    tg.gain.setTargetAtTime(0, t, 0.09);
    tine.connect(tg); tg.connect(env);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setTargetAtTime(vel * 0.5, t + a, 0.1);     // the first, quick part of the decay
    env.gain.setTargetAtTime(0, t + a + 0.3, tau);       // and the long ring
    car.connect(env);
    route(inst, env, pan, false, 1, nodes);
    car.start(t); mod.start(t); tine.start(t);
    car.stop(end); mod.stop(end); tine.stop(end);
    keep(inst, end, nodes, [car, mod, tine]);
  }

  // strings: two saws a few cents apart through a low-pass that opens as the note
  // swells and closes as it goes
  function strings(inst, t, m, dur, vel, cut, pan) {
    var c = inst.ctx, f = hz(m);
    var o1 = c.createOscillator(), o2 = c.createOscillator();
    var lp = c.createBiquadFilter(), env = c.createGain();
    var a = Math.min(dur * 0.35, 2.4), rel = 1.2, end = t + dur + rel * 6;
    var nodes = [o1, o2, lp, env];
    cut = (cut || 800) * SHELF.str;
    o1.type = 'sawtooth'; o1.frequency.value = f * 0.9971;
    o2.type = 'sawtooth'; o2.frequency.value = f * 1.0035;
    lp.type = 'lowpass'; lp.Q.value = 0.4;
    lp.frequency.setValueAtTime(cut * 0.55, t);
    lp.frequency.linearRampToValueAtTime(cut, t + a);
    lp.frequency.setTargetAtTime(cut * 0.55, t + dur, rel);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setValueAtTime(vel, t + dur);
    env.gain.setTargetAtTime(0, t + dur, rel);
    o1.connect(lp); o2.connect(lp); lp.connect(env);
    route(inst, env, pan, true, 0, nodes);
    o1.start(t); o2.start(t); o1.stop(end); o2.stop(end);
    keep(inst, end, nodes, [o1, o2]);
  }

  // bass: a sine with a little triangle for the small speakers, held for its length.
  // It goes out dry, so the low end stays clear of the reverb.
  function bass(inst, t, m, vel, dur) {
    var c = inst.ctx, f = hz(m);
    vel *= SHELF.bass;
    var o1 = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), env = c.createGain();
    var a = 0.035, rel = 0.2, end = t + dur + rel * 7;
    o1.type = 'sine'; o1.frequency.value = f;
    o2.type = 'triangle'; o2.frequency.value = f;
    g2.gain.value = 0.3;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setTargetAtTime(vel * 0.7, t + a, 0.5);
    env.gain.setTargetAtTime(0, t + dur, rel);
    o1.connect(env); o2.connect(g2); g2.connect(env);
    env.connect(inst.dry);
    o1.start(t); o2.start(t); o1.stop(end); o2.stop(end);
    keep(inst, end, [o1, o2, g2, env], [o1, o2]);
  }

  // lead: the singing line. A sine with a little of the two harmonics above it, and
  // a slow vibrato that only comes in once a note has been held a while.
  // q (ANCIENT, 2026-11-25): a syllable, not a held note. The note comes in fast and is let go in q seconds, so
  // quick syllables and a note said twice stay apart (with the slow swell and the 0.3 s tail, notes of the same
  // strength came out 9 to 13 dB apart and ran into each other: owner, "fix chroma and saman").
  function lead(inst, t, m, vel, dur, pan, q) {
    var c = inst.ctx, f = hz(m);
    var o1 = c.createOscillator(), o2 = c.createOscillator(), o3 = c.createOscillator();
    var g2 = c.createGain(), g3 = c.createGain(), env = c.createGain();
    var l = c.createOscillator(), lg = c.createGain(), lg2 = c.createGain();
    var a = q ? 0.045 : 0.11, rel = q || 0.3, end, nodes = [o1, o2, o3, g2, g3, env, l, lg, lg2];
    dur = Math.max(dur, 0.2);
    end = t + dur + rel * 7;
    o1.type = 'sine'; o1.frequency.value = f;
    o2.type = 'sine'; o2.frequency.value = f * 2;
    o3.type = 'sine'; o3.frequency.value = f * 3;
    g2.gain.value = 0.16; g3.gain.value = 0.05;
    l.type = 'sine'; l.frequency.value = 4.7;
    lg.gain.setValueAtTime(0, t);
    lg.gain.setValueAtTime(0, t + 0.4);
    lg.gain.linearRampToValueAtTime(f * 0.0045, t + 1.1);
    lg2.gain.value = 2;
    l.connect(lg); lg.connect(o1.frequency); lg.connect(lg2); lg2.connect(o2.frequency);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setValueAtTime(vel, t + dur);
    env.gain.setTargetAtTime(0, t + dur, rel);
    o1.connect(env); o2.connect(g2); g2.connect(env); o3.connect(g3); g3.connect(env);
    route(inst, env, pan, true, 2, nodes);
    o1.start(t); o2.start(t); o3.start(t); l.start(t);
    o1.stop(end); o2.stop(end); o3.stop(end); l.stop(end);
    keep(inst, end, nodes, [o1, o2, o3, l]);
  }

  // glass: a soft music-box note. A sine struck, gently, by a sine an octave up that
  // dies away at once, leaving the plain note to ring.
  function glass(inst, t, m, vel, tau, pan) {
    var c = inst.ctx, f = hz(m);
    var car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain();
    var o2 = c.createOscillator(), g2 = c.createGain(), env = c.createGain();
    var a = 0.018, end, nodes = [car, mod, mg, o2, g2, env];
    tau = tau || 1;
    end = t + a + tau * 6;
    car.type = 'sine'; car.frequency.value = f;
    mod.type = 'sine'; mod.frequency.value = f * 2;
    mg.gain.setValueAtTime(f * 0.5, t);
    mg.gain.setTargetAtTime(f * 0.04, t, 0.08);
    mod.connect(mg); mg.connect(car.frequency);
    o2.type = 'sine'; o2.frequency.value = f * 2.003;
    g2.gain.value = 0.025;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setTargetAtTime(0, t + a, tau);
    car.connect(env); o2.connect(g2); g2.connect(env);
    route(inst, env, pan, true, 2, nodes);
    car.start(t); mod.start(t); o2.start(t);
    car.stop(end); mod.stop(end); o2.stop(end);
    keep(inst, end, nodes, [car, mod, o2]);
  }

  // hum: a held note that slides in from the one before it (from), so a run of them is
  // one low voice that moves (2026-11-22, for 'still'). A triangle and a sine a hair
  // apart through a dark low-pass, a slow swell in and out, and a very slow sway in
  // pitch once it has settled. Each note swells in while the last one dies away.
  function hum(inst, t, m, dur, vel, from, pan) {
    var c = inst.ctx, f = hz(m), f0 = hz(from == null ? m : from);
    var o1 = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain();
    var lp = c.createBiquadFilter(), env = c.createGain();
    var l = c.createOscillator(), lg = c.createGain();
    var a = Math.min(dur * 0.35, 2.2), rel = 1.4, end = t + dur + rel * 6;
    var nodes = [o1, o2, g2, lp, env, l, lg];
    o1.type = 'triangle'; o2.type = 'sine'; g2.gain.value = 0.7;
    o1.frequency.setValueAtTime(f0, t); o1.frequency.setTargetAtTime(f, t, 0.45);
    o2.frequency.setValueAtTime(f0 * 1.003, t); o2.frequency.setTargetAtTime(f * 1.003, t, 0.45);
    l.type = 'sine'; l.frequency.value = 0.31;
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.0025, t + a + 1);
    l.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
    lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 0.3;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setValueAtTime(vel, t + dur);
    env.gain.setTargetAtTime(0, t + dur, rel);
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(env);
    route(inst, env, pan, true, 1, nodes);
    o1.start(t); o2.start(t); l.start(t); o1.stop(end); o2.stop(end); l.stop(end);
    keep(inst, end, nodes, [o1, o2, l]);
  }

  // tick: the pulse (2026-11-23, owner: "one more layer to the music"). A small tuned
  // knock of wood, no noise: a sine that lands a hair sharp and settles onto its note at
  // once, and a quieter partial well above it (a woodblock's, not a whole octave) that
  // dies away faster. It goes into the loop's pulse (inst.pulse), the one layer the game
  // turns up and down as you move (CMSMusic.pulse); a guest has none and plays it near.
  function tick(inst, t, m, vel, tau, pan) {
    var c = inst.ctx, f = hz(m);
    var o1 = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), env = c.createGain();
    var a = 0.003, end, nodes = [o1, o2, g2, env], p, last = env;
    tau = tau || 0.045;
    end = t + a + tau * 8;
    o1.type = 'sine';
    o1.frequency.setValueAtTime(f * 1.03, t); o1.frequency.setTargetAtTime(f, t, 0.006);
    o2.type = 'sine'; o2.frequency.value = f * 2.76;
    g2.gain.setValueAtTime(0.28, t); g2.gain.setTargetAtTime(0, t, tau * 0.35);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setTargetAtTime(0, t + a, tau);
    o1.connect(env); o2.connect(g2); g2.connect(env);
    if (pan && c.createStereoPanner) {
      p = c.createStereoPanner(); p.pan.value = pan;
      env.connect(p); last = p; nodes.push(p);
    }
    last.connect(inst.pulse || inst.near);
    o1.start(t); o2.start(t); o1.stop(end); o2.stop(end);
    keep(inst, end, nodes, [o1, o2]);
  }

  // chime: the pulse for horizon (2026-11-23, owner: "change the ticks to not sound so
  // wooden"). Not a knock: the note lands on its pitch (no bend down onto it, which is what
  // makes tick sound like wood) and rings a while, a small bell struck softly. Two sines a
  // hair apart, so it shimmers as it dies; a quiet octave; and a high bell partial (5.4
  // times, a struck metal's, not wood's 2.76) that is gone in a few hundredths of a second,
  // the glint of the strike. Into the pulse, as tick.
  function chime(inst, t, m, vel, tau, pan) {
    var c = inst.ctx, f = hz(m);
    var o1 = c.createOscillator(), o2 = c.createOscillator(), o3 = c.createOscillator(), o4 = c.createOscillator();
    var g2 = c.createGain(), g3 = c.createGain(), g4 = c.createGain(), env = c.createGain();
    var a = 0.005, end, nodes = [o1, o2, o3, o4, g2, g3, g4, env], p, last = env;
    tau = tau || 0.22;
    end = t + a + tau * 7;
    o1.type = 'sine'; o1.frequency.value = f;
    o2.type = 'sine'; o2.frequency.value = f * 1.0025; g2.gain.value = 0.55;
    o3.type = 'sine'; o3.frequency.value = f * 2.001;
    g3.gain.setValueAtTime(0.12, t); g3.gain.setTargetAtTime(0, t, tau * 0.5);
    o4.type = 'sine'; o4.frequency.value = f * 5.4;
    g4.gain.setValueAtTime(0.06, t); g4.gain.setTargetAtTime(0, t, 0.012);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + a);
    env.gain.setTargetAtTime(0, t + a, tau);
    o1.connect(env); o2.connect(g2); g2.connect(env); o3.connect(g3); g3.connect(env);
    o4.connect(g4); g4.connect(env);
    if (pan && c.createStereoPanner) {
      p = c.createStereoPanner(); p.pan.value = pan;
      env.connect(p); last = p; nodes.push(p);
    }
    last.connect(inst.pulse || inst.near);
    o1.start(t); o2.start(t); o3.start(t); o4.start(t);
    o1.stop(end); o2.stop(end); o3.stop(end); o4.stop(end);
    keep(inst, end, nodes, [o1, o2, o3, o4]);
  }

  var VOICE = { bell: bell, pad: pad, thump: thump, pluck: pluck,
                keys: keys, strings: strings, bass: bass, lead: lead, glass: glass, hum: hum,
                tick: tick, chime: chime, reed: reed, harp: harp };
  // THE BELLS CUT (owner, 2026-11-25: "we need the bells on the music to be cut"). A voice named here is not
  // played by any track: its notes stay written, the scheduler passes them by. The bell is in eight tracks'
  // scores. Not cut: the small chimes that keep the pulse (his own of 2026-11-23), and the bell notes the game
  // itself rings in the music's key (the jingle, CMSMusic.voice). Empty this table to have the bells back.
  // The chimes stay (the same day: "remove wind. not chimes").
  var CUT = { bell: 1 };
  // what the album may set and the game never does (CMSMusic._shelf, read when an engine is made): gain, the engine's
  // treble cut, dB over 1.6 kHz; wet, how much of the hall; bed, the held notes under a track, times this; ratio, the
  // engine's compressor. As written they are the game's
  // THE THIRD MASTER (owner, 2026-11-25: "a better less deep drone in all songs. and i am not a trebble guy. the intro
  // chords are two bright. can we have another intruement. the bells are not doing it for me"): up, the held notes
  // (bed and drone) this many semitones higher; twin, a second held note a hair sharp beside each, at this share, so
  // the drone slowly moves; keys, the piano's bark and tine, times this; str, the strings' low-pass, times this;
  // bass, the bass's strength; swap, a voice played by another ({ chime: 'harp', glass: 'reed' })
  // send and fb (owner, 2026-11-25: "cut feedback", "cut rininge"): every track has an echo that feeds itself (each
  // repeat about 0.4 of the last, so a note is said five or six times) and the pulse has another that throws its notes
  // from side to side the same way. send is how much goes into both, fb how much of a repeat comes round again
  var SHELF = { gain: -8, wet: 0.58, bed: 1, ratio: 3, up: 0, twin: 0, keys: 1, str: 1, bass: 1, swap: {}, send: 1, fb: 1 };

  // reed (the album's, in place of the music box): a low woodwind. A sine with a little of its third and fifth
  // harmonics (a stopped pipe's, a clarinet's: no even ones), blown in softly, held about as long as the box's note
  // rang, a slow vibrato once it has settled, through a low-pass. No strike, no shimmer, nothing over 1.1 kHz.
  function reed(inst, t, m, vel, tau, pan) {
    var c = inst.ctx, f = hz(m);
    var o1 = c.createOscillator(), o3 = c.createOscillator(), o5 = c.createOscillator();
    var g3 = c.createGain(), g5 = c.createGain(), lp = c.createBiquadFilter(), env = c.createGain();
    var l = c.createOscillator(), lg = c.createGain();
    var a = 0.08, dur = Math.max(0.5, (tau || 1) * 0.9), rel = 0.28, end = t + dur + rel * 7, nodes = [o1, o3, o5, g3, g5, lp, env, l, lg];
    o1.type = 'sine'; o1.frequency.value = f;
    o3.type = 'sine'; o3.frequency.value = f * 3; g3.gain.value = 0.15;
    o5.type = 'sine'; o5.frequency.value = f * 5; g5.gain.value = 0.035;
    l.type = 'sine'; l.frequency.value = 4.4;
    lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.35); lg.gain.linearRampToValueAtTime(f * 0.0035, t + 0.9);
    l.connect(lg); lg.connect(o1.frequency);
    lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.3;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel * 0.8, t + a);
    env.gain.setTargetAtTime(vel * 0.55, t + a, dur * 0.5);
    env.gain.setTargetAtTime(0, t + dur, rel);
    o1.connect(lp); o3.connect(g3); g3.connect(lp); o5.connect(g5); g5.connect(lp); lp.connect(env);
    route(inst, env, pan, true, 1, nodes);
    o1.start(t); o3.start(t); o5.start(t); l.start(t);
    o1.stop(end); o3.stop(end); o5.stop(end); l.stop(end);
    keep(inst, end, nodes, [o1, o3, o5, l]);
  }

  // harp (the album's, in place of the small bells of the pulse): a soft plucked string an octave under where the
  // bell was written, a triangle whose low-pass closes as it dies. Into the pulse, as the bell went.
  function harp(inst, t, m, vel, tau, pan) {
    var c = inst.ctx, f = hz(m - 12);
    var o = c.createOscillator(), lp = c.createBiquadFilter(), env = c.createGain();
    var a = 0.012, tt = Math.max(0.35, (tau || 0.2) * 1.8), end = t + a + tt * 7, nodes = [o, lp, env], p, last = env;
    o.type = 'triangle'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.Q.value = 0.4;
    lp.frequency.setValueAtTime(Math.min(1200, f * 4), t);
    lp.frequency.setTargetAtTime(f * 1.2, t + a, tt * 0.5);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel * 2.4, t + a);
    env.gain.setTargetAtTime(0, t + a, tt);
    o.connect(lp); lp.connect(env);
    if (pan && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = pan; env.connect(p); last = p; nodes.push(p); }
    last.connect(inst.pulse || inst.near);
    o.start(t); o.stop(end);
    keep(inst, end, nodes, [o]);
  }

  /* ----------------------------------------------------------- writing notes */

  var STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  // 'F#4' -> 66 (C4 is 60)
  function note(s) {
    var p = /^([A-G])([#b]?)(\d)$/.exec(s);
    return STEP[p[1]] + (p[2] === '#' ? 1 : p[2] === 'b' ? -1 : 0) + (+p[3] + 1) * 12;
  }

  function notes(s) { return s.split(' ').map(note); }

  // a line of melody: 'A4@2:2 D5@4' is A4 on beat 2 for two beats, then D5 on beat 4 for one.
  // Gives [beat, note, beats] for each.
  function melody(s) {
    return s.split(/\s+/).map(function (w) {
      var p = /^(.+)@([\d.]+)(?::([\d.]+))?$/.exec(w);
      return [+p[2], note(p[1]), p[3] ? +p[3] : 1];
    });
  }

  // whole number of cycles per loop, so a drone or wobble lines up at every repeat
  function whole(f, len) { return Math.round(f * len) / len; }

  // drone: one oscillator held for as long as the loop plays, optionally low-passed,
  // with an optional slow swell (cycles = whole swells per loop)
  function drone(inst, type, f, vel, cut, cycles, depth) {
    // (def.swell: the album lays a song out as one long loop; its held notes still swell at the song's own pace)
    var c = inst.ctx, len = inst.def.swell || inst.def.len, t0 = inst.t0;
    var o = c.createOscillator(), g = c.createGain(), last = o, lp, l, lg;
    // THE WHINE (owner, 2026-11-25: "cut feedback"): the third master first raised every held note an octave, and
    // the upper ones (A3 to F4) became steady pure tones at 390 to 590 Hz, 9 to 13 dB under the whole track and not
    // swelling at all (a swell is so many to a loop, and the album's loop was ten minutes): a feedback whine. Only
    // the deep ones go up now, those under C3 (131 Hz), which is what "less deep" asked for; the rest stay put.
    // A drone with a low-pass (a sawtooth) keeps its low-pass where it was: opened with the note, its third harmonic
    // stood out as a tone of its own (Undertow's D drone gave a steady A at 440 Hz). And with the album's settings a
    // held note over 300 Hz is at half strength.
    if (SHELF.up && f < 131) f *= Math.pow(2, SHELF.up / 12);
    else if (SHELF.up && f >= 300) vel *= 0.5;
    o.type = type; o.frequency.value = whole(f, len);
    if (cut) {
      lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = 0.5;
      o.connect(lp); last = lp; inst.fixed.push(lp);
    }
    g.gain.value = vel;
    last.connect(g); g.connect(inst.far);
    inst.fixed.push(o, g); inst.srcs.push(o);
    if (cycles) {
      l = c.createOscillator(); lg = c.createGain();
      l.type = 'sine'; l.frequency.value = cycles / len;
      lg.gain.value = vel * depth;
      l.connect(lg); lg.connect(g.gain);
      l.start(t0);
      inst.fixed.push(l, lg); inst.srcs.push(l);
    }
    o.start(t0);
    return lp;
  }

  // the atmosphere under a track: one or two held notes that swell slowly.
  // notes is [[midi, level, swells per loop], ...]. (Until 2026-11-18 it also had two
  // bands of noise, low and high, "the sound of the room": owner, "remove any fuze on
  // any tracks".)
  function bed(inst, notes) {
    var i;
    for (i = 0; i < notes.length; i++) {
      drone(inst, 'sine', hz(notes[i][0]), notes[i][1] * SHELF.bed, 0, notes[i][2], 0.6);
      if (SHELF.twin) drone(inst, 'sine', hz(notes[i][0] + 0.06), notes[i][1] * SHELF.bed * SHELF.twin, 0, notes[i][2] + 1, 0.6);
    }
  }

  /* ------------------------------------------------------------------- loops */

  // menu: title screen. Four slow open chords in D, twelve seconds each, and a
  // handful of single bell notes with a faint echo. Very sparse, no pulse.
  (function () {
    var e = [], i;
    var chords = [[50, 57, 64], [47, 54, 62], [43, 50, 59], [45, 52, 62]];
    var bells = [[4, 78], [9.5, 69], [16.5, 74], [21, 66], [28, 71], [31.5, 74], [40, 76], [44.5, 69]];
    for (i = 0; i < chords.length; i++) {
      e.push([i * 12, 'pad', chords[i][0], 10, 0.034, 700]);
      e.push([i * 12 + 0.5, 'pad', chords[i][1], 10, 0.028, 800]);
      e.push([i * 12 + 1, 'pad', chords[i][2], 10, 0.022, 900]);
      e.push([i * 12 + 2.5, 'pad', chords[i][2] + 12, 8.5, 0.005, 1100]);   // faint halo an octave up
    }
    // the bells sit an octave below the written notes, for a deeper tone
    for (i = 0; i < bells.length; i++) e.push([bells[i][0], 'bell', bells[i][1] - 12, 0.058, 1.6]);
    define('menu', { len: 48, level: 0.56, echo: [0.9, 0.46, 0.6], events: e });
  })();

  // wander: the default while playing. 60 beats a minute, a soft low pulse on every
  // beat (leaning on the first of four), four chords of sixteen beats (Am, F, C, Em)
  // and a slow five-note-scale melody that leaves most beats empty.
  (function () {
    var e = [], i, b;
    var bass = [45, 41, 48, 40];
    var chords = [[57, 60, 64], [53, 57, 64], [55, 60, 64], [52, 59, 62]];
    var acc = [1, 0.4, 0.65, 0.4];
    var tune = [[2, 76], [3.5, 74], [5, 72], [10, 69], [13, 76],
                [18, 72], [19.5, 69], [22, 76], [27, 79], [29, 76],
                [34, 67], [35.5, 72], [37, 74], [42, 76], [45, 67],
                [50, 71], [51.5, 74], [54, 76], [58, 71], [61, 67]];
    for (i = 0; i < 4; i++) {
      for (b = 0; b < 16; b++) e.push([i * 16 + b, 'thump', bass[i], 0.058 * acc[b % 4]]);
      e.push([i * 16, 'pad', chords[i][0], 14, 0.026, 700]);
      e.push([i * 16 + 1, 'pad', chords[i][1], 13, 0.022, 800]);
      e.push([i * 16 + 2, 'pad', chords[i][2], 12, 0.02, 900]);
      e.push([i * 16 + 4, 'pad', chords[i][2] + 12, 10, 0.004, 1100]);   // faint halo an octave up
    }
    // the melody sits an octave below the written notes, for a deeper tone
    for (i = 0; i < tune.length; i++) e.push([tune[i][0], 'bell', tune[i][1] - 12, 0.052, 1.15]);
    define('wander', { len: 64, level: 0.69, echo: [1.5, 0.42, 0.55], events: e });
  })();

  // deep: for the larger, harder levels. A dark low D drone whose filter opens and
  // closes once a loop (its breath of noise taken out 2026-11-18), a soft pulse every four seconds,
  // two-note pads that lean on the semitone above the root, and a few low bells.
  (function () {
    var e = [], i;
    var pads = [[50, 57], [50, 58], [48, 55], [51, 58]];
    var bells = [[4, 62], [10, 63], [20, 57], [26, 65], [36, 62], [40, 58], [50, 63], [54, 62], [60, 57]];
    for (i = 0; i < 4; i++) {
      e.push([i * 16, 'pad', pads[i][0], 14, 0.03, 480]);
      e.push([i * 16 + 1.5, 'pad', pads[i][1], 12.5, 0.026, 520]);
    }
    for (i = 0; i < 16; i++) e.push([i * 4, 'thump', 38, i % 2 ? 0.036 : 0.058]);
    for (i = 0; i < bells.length; i++) e.push([bells[i][0], 'bell', bells[i][1], 0.04, 1.8, true]);
    define('deep', {
      len: 64, level: 0.745, echo: [2, 0.48, 0.55], events: e,
      build: function (inst) {
        var c = inst.ctx, len = 64, t0 = inst.t0;
        // the second, slightly sharp drone is much quieter, so the pair only gently beats
        var lp = drone(inst, 'sawtooth', hz(38), 0.036, 130, 0, 0);
        var lp2 = drone(inst, 'sawtooth', hz(38) + 4 / len, 0.013, 130, 0, 0);
        var l = c.createOscillator(), lg = c.createGain();
        // the drone's filter breathes once per loop
        l.type = 'sine'; l.frequency.value = 1 / len; lg.gain.value = 30;
        l.connect(lg); lg.connect(lp.frequency); lg.connect(lp2.frequency); l.start(t0);
        drone(inst, 'sine', hz(45), 0.018, 0, 2, 0.35);
        inst.fixed.push(l, lg);
        inst.srcs.push(l);
      }
    });
  })();

  // still: next to no music. A low E held under it all; over it two quiet voices that
  // move a step at a time through four chords of eighteen seconds (E minor, C over E,
  // A minor over E, B minor over E), a low hummed line that slides from note to note,
  // and four single notes in seventy-two seconds.
  // (Until 2026-11-22 everything over the E was held too, an open fifth that only swelled
  // and thinned: owner, "can we have the drone sound be somewhat melodic. start to bug a
  // little". It plays under Music: Quiet and in the story's rests, so it is heard a lot.)
  (function () {
    var e = [[9, 'bell', 71, 0.04, 2.6, true], [27, 'bell', 67, 0.036, 2.6, true],
             [45, 'bell', 64, 0.04, 2.6, true], [62, 'bell', 66, 0.034, 2.6, true]], i, p;
    // [low voice, upper voice] for each chord; the low steps B C C B, the upper G G A F#
    var vo = [[47, 55], [48, 55], [48, 57], [47, 54]];
    // the hummed line: [beat in seconds, note, seconds]; each slides in from the one before
    var line = [[2, 59, 5.5], [8, 55, 4.5], [12.5, 57, 4.5],
                [19, 59, 6], [25, 60, 3.5], [28.5, 59, 6],
                [37, 57, 6.5], [43.5, 60, 3.5], [47, 59, 6],
                [55, 54, 5], [60, 52, 8]];
    for (i = 0; i < vo.length; i++) {
      e.push([i * 18, 'pad', vo[i][0], 17.5, 0.026, 420]);
      e.push([i * 18 + 1, 'pad', vo[i][1], 16.5, 0.018, 520]);
    }
    for (i = 0; i < line.length; i++) {
      p = line[(i + line.length - 1) % line.length][1];
      e.push([line[i][0], 'hum', line[i][1], line[i][2], 0.055, p, i % 2 ? 0.15 : -0.15]);
    }
    define('still', {
      len: 72, level: 0.265, echo: [1.2, 0.45, 0.45], events: e,
      build: function (inst) {
        // the second, slightly sharp E is much quieter, so the pair only gently beats
        drone(inst, 'sine', hz(40), 0.042, 0, 0, 0);
        drone(inst, 'sine', hz(40) + 3 / 72, 0.014, 0, 0, 0);
      }
    });
  })();

  // span: a journey on the Accessible profile. 80 beats a minute, six chords of
  // sixteen beats that walk down from D and back (Dsus2, C, G/B, Am, F, G), a muted
  // plucked figure leaning three-three-two across each bar, and a few bell notes
  // from D E G A C, which sit over every one of the chords.
  (function () {
    var e = [], B = 0.75, i, bar, k, t, c, arp;
    var bass = [38, 48, 47, 45, 41, 43];
    var chords = [[50, 57, 64], [48, 55, 64], [47, 55, 62], [45, 52, 60], [53, 57, 64], [55, 59, 62]];
    var at = [0, 1.5, 3, 4, 5.5, 7], acc = [1, 0.6, 0.8, 0.5, 0.7, 0.45];
    var tune = [[4, 69], [7, 67], [10, 64], [20, 67], [26, 72], [36, 62], [39, 67], [44, 69],
                [52, 72], [55, 69], [58, 64], [68, 69], [74, 72], [84, 67], [87, 62], [92, 64]];
    for (i = 0; i < 6; i++) {
      c = chords[i];
      arp = [c[1], c[2], c[0] + 12, c[2], c[1], c[2]];
      for (bar = 0; bar < 2; bar++) {
        t = (i * 16 + bar * 8) * B;
        e.push([t, 'thump', bass[i], 0.05]);
        e.push([t + 4 * B, 'thump', bass[i], 0.026]);
        // the second bar of each chord stops short, to leave a breath
        for (k = 0; k < (bar ? 4 : 6); k++) e.push([t + at[k] * B, 'pluck', arp[k], 0.03 * acc[k], 0.34]);
      }
      e.push([i * 12, 'pad', c[0], 10, 0.026, 700]);
      e.push([i * 12 + 0.75, 'pad', c[1], 9.5, 0.022, 800]);
      e.push([i * 12 + 1.5, 'pad', c[2], 9, 0.018, 900]);
    }
    for (i = 0; i < tune.length; i++) e.push([tune[i][0] * B, 'bell', tune[i][1], 0.046, 1.1]);
    define('span', { len: 72, level: 0.83, echo: [1.125, 0.38, 0.5], events: e });
  })();

  // warren: a journey on the Labyrinth profile. A low plucked figure of seven notes
  // on E goes round against a pulse counted in fours, so they meet again only every
  // twenty-eight beats; each time they do the pad underneath changes (E, then the
  // semitone above it, then D). A quiet low drone holds E throughout.
  (function () {
    var e = [], B = 0.9, i, b, j;
    var ost = [52, 53, 57, 55, 52, 59, 57];
    var pads = [[52, 59], [53, 60], [50, 57]];
    var bells = [[8.1, 64], [18.9, 65], [30.6, 59], [41.4, 62], [52.2, 60], [57.6, 59], [68.4, 64]];
    for (b = 0; b < 84; b++) {
      j = b % 7;
      if (b % 4 === 0) e.push([b * B, 'thump', 40, b % 8 ? 0.03 : 0.054]);
      // every other time round, two of the seven are left out
      if (Math.floor(b / 7) % 2 && (j === 3 || j === 6)) continue;
      e.push([b * B, 'pluck', ost[j], 0.03 * (j ? 0.62 : 1), 0.28]);
    }
    for (i = 0; i < 3; i++) {
      e.push([i * 25.2, 'pad', pads[i][0], 21, 0.028, 520]);
      e.push([i * 25.2 + 1.8, 'pad', pads[i][1], 19.5, 0.024, 560]);
    }
    for (i = 0; i < bells.length; i++) e.push([bells[i][0], 'bell', bells[i][1], 0.038, 1.8, true]);
    define('warren', {
      len: 75.6, level: 0.635, echo: [1.35, 0.4, 0.5], events: e,
      build: function (inst) {
        drone(inst, 'sawtooth', hz(40), 0.026, 140, 0, 0);
        drone(inst, 'sine', hz(47), 0.014, 0, 2, 0.35);
      }
    });
  })();

  /* ------------------------------------------------------------------ tracks */

  /* The five below are written as pieces of music and not as textures: sixteen chords
     in two halves, a bass, an accompaniment figure, held strings and a melody that goes
     somewhere in the second half. Chords are given as [bass, ...notes] by name. The
     sung melodies are written an octave above where they sound. */

  // a played note is never exactly on the beat (the same every time round)
  function loose(t, r) { return Math.max(0, t + r() * 0.007); }

  // threshold: the menu, and the title screen's again since 2026-11-25 ('outline', the title's own track, was taken
  // out of the game and the album that day: owner, "get rid of outline", "everywhere"). D major at
  // forty-eight beats a minute (B, seconds a beat: it was sixty until 2026-11-16, owner:
  // "slower tempo on the menu screen"), a chord every eight beats. The piano climbs
  // each chord and falls back, and a single voice sings over it: a held note that falls
  // away in three steps, answered on the next chord by a short climb to a held note. The
  // second half takes the same fall to the top of its range and comes down to rest on
  // the second note of the scale, which is what leads back to the start. (The line was
  // rewritten 2026-11-18, owner: "our main song sounds like zelda": the old one was all
  // long-short-long rising cells, one of them starting B, D, as Zelda's Lullaby does.)
  (function () {
    var e = [], r = rng(23), B = 1.25, i, k, t, c, f, s, a;
    var prog = [
      ['D2', 'A3 E4 F#4', 'A3 D4 F#4 A4 E5'],       // D add 9
      ['B2', 'A3 D4 F#4', 'B3 D4 F#4 A4 D5'],       // B minor 7
      ['G2', 'B3 D4 F#4', 'G3 D4 F#4 B4 D5'],       // G major 7
      ['A2', 'A3 D4 E4', 'A3 E4 A4 B4 E5'],         // A, open (no third)
      ['F#2', 'A3 D4 E4', 'A3 D4 F#4 A4 D5'],       // D over F sharp
      ['G2', 'B3 D4 F#4', 'G3 D4 F#4 A4 B4'],       // G major 7
      ['E2', 'G3 D4 F#4', 'G3 B3 D4 F#4 B4'],       // E minor 9
      ['A2', 'G3 D4 E4', 'A3 D4 E4 G4 A4'],         // A 7, held back
      ['B2', 'A3 C#4 F#4', 'B3 D4 F#4 A4 C#5'],     // B minor 9
      ['G2', 'B3 D4 F#4', 'G3 B3 D4 F#4 B4'],       // G major 7
      ['A2', 'A3 D4 F#4', 'A3 D4 F#4 A4 D5'],       // D over A
      ['A2', 'A3 C#4 E4', 'A3 C#4 E4 A4 C#5'],      // A
      ['G2', 'G3 A3 D4', 'G3 B3 D4 A4 B4'],         // G add 9
      ['F#2', 'A3 D4 F#4', 'A3 D4 F#4 A4 D5'],      // D over F sharp
      ['E2', 'G3 B3 D4', 'G3 B3 D4 E4 B4'],         // E minor 7
      ['A2', 'G3 D4 E4', 'A3 D4 E4 G4 A4']          // A 7, held back
    ];
    // [beat, which note of the chord, how hard]
    var figs = [[[0, 0, 1], [1, 2, 0.8], [2, 3, 0.85], [3.5, 4, 0.9], [5, 3, 0.7], [6, 2, 0.7], [7, 1, 0.6]],
                [[0, 0, 1], [1.5, 1, 0.7], [2, 2, 0.8], [3, 4, 0.9], [4.5, 3, 0.75], [6, 2, 0.7]]];
    var air = melody(
      'F#5@1:3 E5@4 D5@5 A4@6:2 B4@9:2.5 C#5@11.5:0.5 D5@12:3 G5@17:3 F#5@20 E5@21 B4@22:2 ' +
      'A4@25:2.5 B4@27.5:0.5 E5@28:3 A5@33:3 F#5@36 E5@37 D5@38:2 D5@41:2.5 E5@43.5:0.5 F#5@44:3 ' +
      'G5@49:3 E5@52 D5@53 B4@54:2 E5@57:3 D5@60 B4@61 A4@62:1.5 ' +
      'F#5@65:3 E5@68 D5@69 C#5@70:2 D5@73:1.5 E5@74.5:1.5 G5@76:3 A5@81:3 G5@84 F#5@85 D5@86:2 ' +
      'C#5@89:1.5 E5@90.5:1.5 A5@92:3 G5@97:3 F#5@100 E5@101 D5@102:2 F#5@105:2.5 E5@107.5:0.5 D5@108 A4@109:2.5 ' +
      'G5@113:3 E5@116 D5@117 B4@118:2 D5@121:2.5 B4@123.5:0.5 E5@124:3.5');
    for (i = 0; i < prog.length; i++) {
      c = prog[i]; t = i * 8 * B; s = notes(c[1]); a = notes(c[2]); f = figs[i % 2];
      e.push([t, 'bass', note(c[0]), 0.036, 6.5 * B]);
      for (k = 0; k < s.length; k++) {
        e.push([t + k * 0.4, 'strings', s[k], 7 * B, 0.011 - k * 0.0015, 700 + k * 120, [-0.35, 0.1, 0.4][k]]);
      }
      for (k = 0; k < f.length; k++) {
        e.push([loose(t + f[k][0] * B, r), 'keys', a[f[k][1]], 0.056 * f[k][2] * (1 + r() * 0.08), 1.3, k % 2 ? 0.28 : -0.28]);
      }
    }
    for (i = 0; i < air.length; i++) e.push([air[i][0] * B, 'lead', air[i][1] - 12, 0.024, air[i][2] * B, 0.12]);
    define('threshold', { len: 128 * B, level: 0.98, echo: [0.75, 0.36, 0.5], events: e,
      build: function (inst) { bed(inst, [[50, 0.008, 2], [57, 0.005, 3]]); } });
  })();

  // lantern: a level. F major at seventy-five beats a minute. The piano plays broken
  // chords in quavers that lean three-three-two, the bass answers itself, and a music
  // box picks out a tune of two and three notes at a time. In the second half the
  // chords start from D minor and a voice takes over with one unbroken line, moving by
  // step and leaning three-three-two as the piano does. (The voice was rewritten
  // 2026-11-18 with threshold's: it came in A, D, F, the Song of Time's three notes.)
  (function () {
    var e = [], r = rng(41), B = 0.8, i, k, bar, t, c, a, f;
    var prog = [
      ['F2', 'A3 C4 E4 G4'], ['A2', 'G3 C4 E4 A4'], ['D3', 'A3 C4 E4 F4'], ['Bb2', 'A3 D4 F4 A4'],
      ['A2', 'C4 F4 G4 A4'], ['G2', 'Bb3 D4 F4 A4'], ['Bb2', 'D4 F4 A4 C5'], ['C3', 'Bb3 C4 F4 G4'],
      ['D3', 'F4 A4 C5 E5'], ['Bb2', 'D4 F4 A4 D5'], ['C3', 'C4 F4 A4 C5'], ['C3', 'C4 E4 G4 D5'],
      ['G2', 'Bb3 D4 F4 A4'], ['A2', 'C4 E4 G4 C5'], ['Bb2', 'D4 F4 A4 C5'], ['C3', 'C4 F4 G4 C5']
    ];
    var bars = [[[0, 0, 1], [0.5, 1, 0.6], [1, 2, 0.7], [2, 3, 0.9], [2.5, 2, 0.6], [3, 1, 0.75]],
                [[0, 0, 0.9], [0.5, 2, 0.6], [1, 3, 0.7], [2, 2, 0.8], [2.5, 1, 0.55]]];
    var low = [[0, 1.4, 1], [2.5, 0.4, 0.5], [4, 1.4, 0.85], [6.5, 0.4, 0.45], [7, 0.8, 0.5]];
    var box = melody(
      'C5@2 D5@3.5 A4@5 G4@10 E5@11.5 C5@13 A4@18 C5@19.5 D5@21 F5@22.5 D5@26 A4@29 ' +
      'C5@34 D5@35.5 F5@37 D5@42 Bb4@43.5 A4@45 C5@50 D5@51.5 F5@53 A5@54.5 G5@58 F5@61');
    var air = melody(
      'E5@65:1.5 F5@66.5:1.5 E5@68:2 C5@70:2 D5@72:3 F5@76:1.5 G5@77.5:1.5 A5@80:3 G5@83 F5@84:2 C5@86:2 ' +
      'E5@88:1.5 D5@89.5:1.5 E5@91 G5@92:3 F5@96:3 D5@99 Bb4@100:1.5 C5@101.5:1.5 E5@104:3 G5@108:1.5 E5@109.5:1.5 ' +
      'A5@112:3 G5@115 F5@116:2 D5@118:2 G5@120:1.5 F5@121.5:1.5 D5@123 C5@124:3.5');
    for (i = 0; i < prog.length; i++) {
      c = prog[i]; t = i * 8 * B; a = notes(c[1]);
      for (k = 0; k < low.length; k++) e.push([t + low[k][0] * B, 'bass', note(c[0]), 0.035 * low[k][2], low[k][1] * B]);
      e.push([t, 'strings', a[0], 7 * B, 0.01, 720, -0.4]);
      e.push([t + 0.4, 'strings', a[2], 7 * B - 0.4, 0.009, 820, 0.4]);
      for (bar = 0; bar < 2; bar++) {
        f = bars[bar];
        for (k = 0; k < f.length; k++) {
          e.push([loose(t + (bar * 4 + f[k][0]) * B, r), 'keys', a[f[k][1]],
                  0.052 * f[k][2] * (1 + r() * 0.08), 0.6, k % 2 ? 0.3 : -0.3]);
        }
      }
    }
    for (i = 0; i < box.length; i++) e.push([box[i][0] * B, 'glass', box[i][1] - 12, 0.044, 1.2, i % 2 ? 0.2 : -0.2]);
    for (i = 0; i < air.length; i++) e.push([air[i][0] * B, 'lead', air[i][1] - 12, 0.024, air[i][2] * B, 0.1]);
    // the pulse (2026-11-23): a clock of wood in quavers, leaning three-three-two with
    // the piano. The knock on the lean is the chord's own bass note, two octaves up; the
    // small ticks between are its top note, an octave up. Once the voice comes in (the
    // second half) two of the small ticks drop out, and the last bar of every four chords
    // keeps only the knocks, a breath before the next phrase. The game turns it up while
    // you move (CMSMusic.pulse).
    for (i = 0; i < prog.length; i++) {
      c = prog[i]; a = notes(c[1]);
      for (bar = 0; bar < 2; bar++) {
        t = (i * 8 + bar * 4) * B;
        for (k = 0; k < 8; k++) {
          var q = k / 2, on = q === 0 || q === 1.5 || q === 3;
          if (!on && i % 4 === 3 && bar) continue;
          if (!on && i >= 8 && (q === 1 || q === 2.5)) continue;
          if (on) e.push([t + q * B, 'chime', note(c[0]) + 24, q ? 0.0096 : 0.012, 0.16, 0]);
          else e.push([t + q * B, 'chime', a[3] + 12, 0.0042, 0.09, k % 4 === 1 ? -0.25 : 0.25]);
        }
      }
    }
    define('lantern', { len: 128 * B, level: 1.05, echo: [0.75 * B, 0.34, 0.45], events: e,
      build: function (inst) { bed(inst, [[48, 0.008, 2], [60, 0.004, 3]]); } });
  })();

  // undertow: a larger, harder level. D minor, slow. The bass beats like a pulse,
  // twice a bar; the piano marks three-three-two over it with three notes of each
  // chord; the strings sit low and close. Every fourth chord is A, which wants to go
  // back to D and is made to wait. The second half opens out into F and the voice
  // climbs, and then it is brought down to A again. A low D sounds underneath all of it.
  // (The voice was rewritten 2026-11-18, with the other tracks': it moves by step in
  // notes of a beat and a half, on the piano's three-three-two, where it used to fall
  // and climb through chords in a long, a short and a long.)
  (function () {
    var e = [], r = rng(59), B = 0.9, i, k, bar, t, c, s, cell, f;
    var prog = [
      ['D2', 'A3 E4 F4', 'F4 E4 A4'],
      ['Bb2', 'A3 D4 F4', 'F4 D4 A4'],
      ['G2', 'Bb3 D4 F4', 'D4 Bb4 A4'],
      ['A2', 'A3 D4 E4', 'E4 D4 A4', 'A3 C#4 E4', 'E4 C#4 A4'],   // the fourth held, then let go
      ['F2', 'A3 D4 F4', 'A4 F4 D5'],
      ['Bb2', 'D4 E4 A4', 'A4 E4 D5'],
      ['G2', 'Bb3 E4 G4', 'G4 E4 Bb4'],
      ['A2', 'A3 C#4 G4', 'G4 E4 C#5'],
      ['F2', 'A3 C4 F4', 'A4 C5 F5'],
      ['E2', 'G3 C4 E4', 'G4 C5 E5'],
      ['D2', 'F3 A3 D4', 'F4 A4 D5'],
      ['Bb2', 'F3 Bb3 D4', 'F4 Bb4 D5'],
      ['G2', 'G3 Bb3 D4', 'D4 G4 Bb4'],
      ['A2', 'A3 D4 F4', 'D4 F4 A4'],
      ['A2', 'A3 D4 G4', 'D4 E4 G4'],
      ['A2', 'A3 C#4 G4', 'C#4 E4 G4']
    ];
    var beat = [[0, 0.8, 1], [1.5, 0.4, 0.5], [2, 0.8, 0.8], [3.5, 0.4, 0.5]];
    var bars = [[[0, 0, 1], [1.5, 1, 0.7], [3, 2, 0.85]],
                [[0, 0, 0.9], [1.5, 1, 0.7], [3, 2, 0.8], [3.5, 1, 0.5]]];
    var air = melody(
      'D5@1:1.5 E5@2.5:1.5 F5@4:3 D5@9:3 C5@12:1.5 Bb4@13.5:2.5 Bb4@17:1.5 C5@18.5:1.5 D5@20:3 ' +
      'E5@25:3 D5@28:1.5 C#5@29.5:2.5 D5@33:3 E5@36:1.5 F5@37.5:2.5 G5@41:1.5 F5@42.5:1.5 E5@44:3 ' +
      'Bb4@49:1.5 D5@50.5:1.5 E5@52:3 C#5@57:3 E5@60:1.5 A4@61.5:2 ' +
      'F5@65:3 G5@68:1.5 A5@69.5:2.5 G5@73:3 F5@76:1.5 E5@77.5:2.5 D5@81:1.5 E5@82.5:1.5 F5@84:1.5 A5@85.5:2.5 ' +
      'A5@89:3 G5@92:1.5 F5@93.5:2.5 G5@97:1.5 F5@98.5:1.5 D5@100:3 F5@105:3 E5@108:1.5 D5@109.5:2.5 ' +
      'G5@113:3 E5@116:1.5 D5@117.5:2.5 C#5@121:3 A4@124:3.5');
    for (i = 0; i < prog.length; i++) {
      c = prog[i];
      for (bar = 0; bar < 2; bar++) {
        t = (i * 8 + bar * 4) * B;
        for (k = 0; k < beat.length; k++) e.push([t + beat[k][0] * B, 'bass', note(c[0]), 0.036 * beat[k][2], beat[k][1] * B]);
        if (c[3] || !bar) {
          s = notes(bar && c[3] ? c[3] : c[1]);
          for (k = 0; k < s.length; k++) {
            e.push([t + k * 0.3, 'strings', s[k], (c[3] ? 3.3 : 7) * B, 0.009 - k * 0.001, 520 + k * 60, [-0.4, 0, 0.4][k]]);
          }
        }
        cell = notes(bar && c[4] ? c[4] : c[2]); f = bars[bar];
        for (k = 0; k < f.length; k++) {
          e.push([loose(t + f[k][0] * B, r), 'keys', cell[f[k][1]], 0.054 * f[k][2] * (1 + r() * 0.08), 0.8, [-0.3, 0, 0.3][f[k][1]]]);
        }
      }
      // in the second half, one high note late in each chord
      if (i >= 8) e.push([(i * 8 + 6) * B, 'glass', notes(c[2])[2], 0.016, 1.6, i % 2 ? 0.35 : -0.35]);
    }
    for (i = 0; i < air.length; i++) e.push([air[i][0] * B, 'lead', air[i][1] - 12, 0.028, air[i][2] * B, -0.1]);
    // the pulse (2026-11-23, after lantern's, owner: "Sounds right", then "yes both"): slower
    // than lantern's and darker, on the heartbeat. A knock with the bass's two long beats
    // (the chord's bass two octaves up, longer and lower in the wood), and a small tick on
    // the two beats the bass leaves empty (the strings' top note, an octave up). On every
    // fourth chord, the A that is made to wait, the knocks stop and only the ticks go on,
    // holding the breath. When the second half opens into F a third tick comes in, late in
    // each bar, on the piano's last lean.
    for (i = 0; i < prog.length; i++) {
      c = prog[i];
      for (bar = 0; bar < 2; bar++) {
        t = (i * 8 + bar * 4) * B;
        s = notes(bar && c[3] ? c[3] : c[1]);
        if (i % 4 !== 3) {
          e.push([t, 'chime', note(c[0]) + 24, 0.0136, 0.22, 0]);
          e.push([t + 2 * B, 'chime', note(c[0]) + 24, 0.011, 0.22, 0]);
        }
        e.push([t + 1 * B, 'chime', s[s.length - 1] + 12, 0.0055, 0.13, -0.25]);
        e.push([t + 3 * B, 'chime', s[s.length - 1] + 12, 0.0055, 0.13, 0.25]);
        if (i >= 8) e.push([t + 3.5 * B, 'chime', s[s.length - 1] + 12, 0.0037, 0.1, 0.1]);
      }
    }
    define('undertow', {
      len: 128 * B, level: 0.955, echo: [0.75 * B, 0.42, 0.5], events: e,
      build: function (inst) {
        bed(inst, [[57, 0.005, 3]]);
        drone(inst, 'sawtooth', hz(38), 0.014, 110, 0, 0);
        drone(inst, 'sine', hz(45), 0.008, 0, 2, 0.4);
      }
    });
  })();

  // horizon: Infinity. E major at eighty beats a minute. The piano plays four notes of
  // each chord and lets them ring, with only a faint echo (until 2026-11-18 it rolled up
  // and down each chord in quavers and an echo three quavers long answered it, so the
  // notes never stopped: owner, "a little to dreamy", then "Yes, still the piano").
  // The second half starts on A with the raised fourth, the one note in it
  // that is not where you expect, and comes home the long way. The voice is a chant
  // (owner, 2026-11-18: "a little to dreamy. how about something more buddhist"): low,
  // on five notes (E F# G# B C#), reciting on B a syllable to the beat, lifting a step
  // at the middle of a line and falling at its end, a breath after every line. The
  // second half recites on E and comes down, line by line, to the low E. A temple bell
  // opens each half. (Before that the voice moved in wide steps and long notes.)
  // Cleaned up the same day ("clean up horizon a little"): one bass note held through
  // each chord, not two; the strings darker (their low-pass about 600 Hz, not 840);
  // the glint on every other chord gone; and the thirteenth chord without the D sharp
  // that rubbed a semitone under E in the strings and the piano.
  (function () {
    var e = [], r = rng(73), B = 0.75, i, k, t, c, a;
    var prog = [
      ['E3', 'B3 E4 F#4 G#4 B4'], ['D#3', 'B3 D#4 F#4 B4 D#5'], ['C#3', 'B3 E4 G#4 B4 C#5'], ['A2', 'A3 C#4 E4 G#4 B4'],
      ['B2', 'B3 E4 G#4 B4 E5'], ['A2', 'A3 E4 G#4 C#5 E5'], ['F#2', 'A3 C#4 E4 F#4 B4'], ['B2', 'B3 E4 F#4 B4 C#5'],
      ['A2', 'A3 E4 G#4 C#5 D#5'], ['G#2', 'B3 E4 G#4 B4 E5'], ['F#2', 'A3 C#4 E4 G#4 C#5'], ['B2', 'B3 D#4 F#4 B4 D#5'],
      ['C#3', 'B3 E4 G#4 B4 C#5'], ['A2', 'A3 C#4 E4 B4 C#5'], ['B2', 'B3 E4 G#4 B4 E5'], ['B2', 'A3 B3 E4 F#4 A4']
    ];
    var still = [[0, 0, 1], [1.5, 2, 0.6], [4, 1, 0.75], [5.5, 3, 0.5]];
    var air = melody(
      'B4@0:2 B4@2 B4@3 C#5@4:2 B4@6:2 B4@8:2 B4@10 B4@11 G#4@12:3 ' +
      'B4@16:2 B4@18 C#5@19 E5@20:2 C#5@22:2 B4@24:2 B4@26 G#4@27 F#4@28:3 ' +
      'B4@32:2 B4@34 B4@35 C#5@36:2 B4@38:2 C#5@40:2 E5@42 C#5@43 B4@44:3 ' +
      'C#5@48:2 B4@50 C#5@51 B4@52:2 F#4@54:2 F#4@56:2 F#4@58 B4@59 B4@60:3.5 ' +
      'E5@64:2 E5@66 E5@67 F#5@68:2 E5@70:2 E5@72:2 E5@74 C#5@75 B4@76:3 ' +
      'C#5@80:2 C#5@82 E5@83 C#5@84:2 B4@86:2 B4@88:2 B4@90 B4@91 F#4@92:3 ' +
      'B4@96:2 B4@98 B4@99 C#5@100:2 B4@102:2 B4@104:2 B4@106 C#5@107 B4@108:3 ' +
      'B4@112:2 G#4@114 G#4@115 F#4@116:2 G#4@118:2 F#4@120:2 F#4@122 E4@123 E4@124:3.5');
    // a temple bell opens each half
    e.push([0, 'bell', 52, 0.05, 2.6, true]);
    e.push([64 * B, 'bell', 52, 0.042, 2.6, true]);
    for (i = 0; i < prog.length; i++) {
      c = prog[i]; t = i * 8 * B; a = notes(c[1]);
      e.push([t, 'bass', note(c[0]), 0.034, 7.4 * B]);
      for (k = 0; k < 3; k++) e.push([t + k * 0.35, 'strings', a[k], 7 * B, 0.009, 560 + k * 60, [-0.4, 0, 0.4][k]]);
      // the piano, stilled: four notes a chord, left to ring ('still', [beat, note of the chord, how hard])
      for (k = 0; k < still.length; k++) {
        e.push([loose(t + still[k][0] * B, r), 'keys', a[still[k][1]],
                0.044 * still[k][2] * (1 + r() * 0.08), 1.2, [-0.3, 0.2, 0.3, -0.2][k]]);
      }
    }
    for (i = 0; i < air.length; i++) e.push([air[i][0] * B, 'lead', air[i][1] - 12, 0.03, air[i][2] * B, -0.12]);
    // the pulse (2026-11-23, owner: "lets do horizon next but change the ticks to not sound
    // so wooden"): small bells (chime), not wood, every other beat, as slow as walking. The
    // first of each chord on its bass note two octaves up, the third a little softer on the
    // same note; the two between them, softer again, on the chord's top note an octave up,
    // one to each side. The last of every line of the chant (two chords) is left out: the
    // bells take the breath with the voice.
    for (i = 0; i < prog.length; i++) {
      c = prog[i]; t = i * 8 * B; a = notes(c[1]);
      e.push([t, 'chime', note(c[0]) + 24, 0.02, 0.24, 0]);
      e.push([t + 2 * B, 'chime', a[4] + 12, 0.009, 0.18, -0.25]);
      e.push([t + 4 * B, 'chime', note(c[0]) + 24, 0.015, 0.24, 0]);
      if (i % 2 === 0) e.push([t + 6 * B, 'chime', a[4] + 12, 0.009, 0.18, 0.25]);
    }
    define('horizon', { len: 128 * B, level: 0.745, echo: [0.75 * B, 0.4, 0.5], echoLo: 0.2, events: e,
      build: function (inst) { bed(inst, [[47, 0.008, 2], [59, 0.004, 3]]); } });
  })();

  // mirror: the Mirror world. A slow waltz for a music box, in the one scale that is
  // its own reflection (the white notes from D to D: turn it upside down about D and
  // you get the same notes back). The first half is eight chords and a tune. The
  // second half is the first half upside down, every note of the tune, the piano and
  // the strings turned over about D, and it comes from the other side. D minor turns
  // into G, A minor into C, F into E minor, and the tune that fell now climbs. (The
  // tune was rewritten 2026-11-18: it opened D, F, A in short-short-long bars, close to
  // the Song of Storms. Now a held note on the bar and a walk by step to the next one,
  // or three held notes and a walk into the next chord.)
  (function () {
    var e = [], r = rng(89), B = 0.6, i, k, h, t, a, m;
    var chords = ['A3 D4 F4 A4 C5', 'A3 C4 E4 G4 A4', 'A3 C4 F4 A4 C5', 'G3 B3 D4 G4 B4',
                  'A3 D4 F4 A4 C5', 'G3 C4 E4 G4 C5', 'G3 B3 E4 G4 B4', 'A3 C4 E4 A4 C5'];
    var low = [notes('D3 A2 F2 G2 D3 C3 E2 A2'), notes('G2 C3 E2 D3 G2 A2 F2 C3')];
    // four bars of three: up, back, up again, and one held note
    var fig = [[0, 0, 1], [1, 1, 0.6], [2, 2, 0.7], [3, 3, 0.9], [4, 2, 0.6], [5, 1, 0.6],
               [6, 0, 0.9], [7, 2, 0.6], [8, 3, 0.7], [9, 4, 0.85]];
    var box = melody(
      'A5@0 G5@3 F5@4 E5@5 F5@6 E5@12 G5@15 E5@18 C5@21 D5@22 E5@23 F5@24 E5@27 D5@28 C5@29 A4@30 ' +
      'B4@36 D5@39 G5@42 F5@45 E5@46 D5@47 F5@48 A5@51 G5@52 F5@53 E5@54 G5@60 E5@63 C5@66 D5@69 E5@70 F5@71 ' +
      'G5@72 F5@75 E5@76 D5@77 B4@78 C5@84 E5@87 D5@88 C5@89 A4@90');
    for (h = 0; h < 2; h++) {
      for (i = 0; i < 8; i++) {
        t = (h * 96 + i * 12) * B;
        a = notes(chords[i]);
        if (h) a = a.map(function (x) { return 124 - x; });      // turned over about D4
        e.push([t, 'bass', low[h][i], 0.034, 2.6 * B]);
        e.push([t + 6 * B, 'bass', low[h][i], 0.022, 2.6 * B]);
        e.push([t, 'strings', a[0], 10 * B, 0.009, 700, h ? 0.4 : -0.4]);
        e.push([t + 0.5, 'strings', a[2], 10 * B - 0.5, 0.008, 780, h ? -0.4 : 0.4]);
        for (k = 0; k < fig.length; k++) {
          e.push([loose(t + fig[k][0] * B, r), 'keys', a[fig[k][1]], 0.05 * fig[k][2] * (1 + r() * 0.08),
                  k === 9 ? 1.6 : 0.9, (h ? -1 : 1) * (k % 2 ? 0.15 : 0.35)]);
        }
      }
      for (i = 0; i < box.length; i++) {
        m = (h ? 148 - box[i][1] : box[i][1]) - 12;               // turned over, and an octave down
        e.push([(h * 96 + box[i][0]) * B, 'glass', m, box[i][0] % 3 ? 0.032 : 0.038, 1.1, h ? 0.3 : -0.3]);
      }
      // the pulse (2026-11-23, after lantern's, owner: "yes both"): the music box's own
      // works, in three. A knock on the first of each bar (the chord's bass two octaves up)
      // and two small ticks after it (the chord's highest note, an octave up), one to each
      // side; in the fourth bar of each chord, where the piano holds its note, only the
      // knock. In the second half, turned over, the ticks come from the other side.
      for (i = 0; i < 8; i++) {
        t = (h * 96 + i * 12) * B;
        a = notes(chords[i]);
        if (h) a = a.map(function (x) { return 124 - x; });
        m = Math.max.apply(null, a) + 12;
        for (k = 0; k < 4; k++) {
          e.push([t + k * 3 * B, 'chime', low[h][i] + 24, k ? 0.011 : 0.0134, 0.18, 0]);
          if (k === 3) continue;
          e.push([t + (k * 3 + 1) * B, 'chime', m, 0.0058, 0.1, (h ? 0.25 : -0.25)]);
          e.push([t + (k * 3 + 2) * B, 'chime', m, 0.0048, 0.1, (h ? -0.25 : 0.25)]);
        }
      }
    }
    define('mirror', { len: 192 * B, level: 1.19, echo: [1.5 * B, 0.38, 0.45], events: e,
      build: function (inst) { bed(inst, [[50, 0.008, 2], [62, 0.004, 3]]); } });
  })();

  /* ---------------------------------------------------------------- ten more */

  /* TEN MORE (2026-11-25, owner: "write ten more songs inspired by the style we are doing currently"). The same
     instruments and the same rules as the tracks above: a bass, held strings, the piano's figure, a music box, one
     voice that moves by step, small bells for the pulse (chime, never the big bell, which is cut), nothing fuzzy,
     nearly all of it low. Each has one idea of its own, said in its comment. None is played by the game yet: they are
     in CMSMusic.list() and on app/music-demo.html, for the owner to hear and place.

     piece(name, o) writes one. o.prog is the chords, [bass, strings, the piano's notes] by name, o.per beats each
     (8), o.B seconds a beat. o.low: the bass's notes in a chord, [beat, beats, how hard, semitones up]. o.fig(i): the
     piano's figure on chord i, [beat, which note of the chord, how hard]. o.box and o.air: the music box's and the
     voice's lines (melody(), written an octave above where they sound). o.pulse(e, i, t, B, bass, strings, piano):
     the bells of chord i. o.more(e, B, r): anything else. */
  function piece(name, o) {
    var e = [], r = rng(o.seed), B = o.B, per = o.per || 8, i, k, t, c, s, a, f, lw, m;
    for (i = 0; i < o.prog.length; i++) {
      c = o.prog[i]; t = i * per * B; s = notes(c[1]); a = c[2] ? notes(c[2]) : s;
      lw = o.low || [[0, per - 1.5, 1]];
      for (k = 0; k < lw.length; k++) {
        e.push([t + lw[k][0] * B, 'bass', note(c[0]) + (lw[k][3] || 0), (o.bassVel || 0.035) * lw[k][2], lw[k][1] * B]);
      }
      for (k = 0; k < s.length; k++) {
        e.push([t + k * 0.4, 'strings', s[k], (per - 1) * B, (o.strVel || 0.01) - k * 0.001, (o.strCut || 640) + k * 80, [-0.4, 0, 0.4][k]]);
      }
      f = o.fig ? o.fig(i) : [];
      for (k = 0; k < f.length; k++) {
        e.push([loose(t + f[k][0] * B, r), 'keys', a[f[k][1]], (o.keysVel || 0.05) * f[k][2] * (1 + r() * 0.08),
                o.keysTau || 0.9, k % 2 ? 0.3 : -0.3]);
      }
      if (o.pulse) o.pulse(e, i, t, B, note(c[0]), s, a);
    }
    if (o.box) {
      m = melody(o.box);
      for (i = 0; i < m.length; i++) e.push([loose(m[i][0] * B, r), 'glass', m[i][1] - 12, o.boxVel || 0.036, 1.2, i % 2 ? 0.25 : -0.25]);
    }
    if (o.air) {
      m = melody(o.air);
      for (i = 0; i < m.length; i++) e.push([m[i][0] * B, 'lead', m[i][1] - 12, o.airVel || 0.026, m[i][2] * B, o.airPan || 0.1]);
    }
    if (o.more) o.more(e, B, r);
    // an old tuning (ANCIENT below): o.tune is how far each of the twelve notes over o.home sits from where the
    // piano has it, in cents. A note written between two (a quarter tone) is left where it was put.
    if (o.tune) {
      for (i = 0; i < e.length; i++) {
        m = e[i][2];
        if (m === Math.round(m)) e[i][2] = m + o.tune[((m - o.home) % 12 + 12) % 12] / 100;
        if (e[i][1] === 'hum' && e[i][5] === Math.round(e[i][5])) e[i][5] += o.tune[((e[i][5] - o.home) % 12 + 12) % 12] / 100;
      }
    }
    define(name, { len: o.prog.length * per * B, level: o.level, echo: o.echo, events: e,
      build: function (inst) { bed(inst, o.bed); if (o.build) o.build(inst); } });
  }

  // cistern: water falling into a deep place. G minor at fifty-five beats a minute. The piano only marks each chord
  // and lets it ring. The music box is the water: its notes fall in pairs, a drop and the ring under it, a fourth or
  // a fifth down. In the second half the voice comes in low and goes by step, and one drop is left to each chord.
  // The bells drip: one on the chord, a small one off the beat, one in the middle; every fourth chord only the first.
  piece('cistern', { seed: 107, B: 1.1, level: 1.03, echo: [0.825, 0.44, 0.55], bed: [[55, 0.008, 2], [62, 0.004, 3]],
    keysTau: 1.3,
    prog: [
      ['G2', 'Bb3 D4 A4', 'G3 D4 A4 Bb4 D5'],       // G minor add 9
      ['Eb2', 'Bb3 D4 G4', 'G3 Bb3 D4 G4 Bb4'],     // E flat major 7
      ['C3', 'Bb3 Eb4 G4', 'G3 C4 Eb4 G4 Bb4'],     // C minor 7
      ['D3', 'A3 D4 G4', 'A3 D4 G4 A4 D5'],         // D, held open (no third)
      ['Bb2', 'A3 D4 F4', 'F3 Bb3 D4 F4 A4'],       // B flat major 7
      ['Eb2', 'G3 Bb3 D4', 'G3 Bb3 Eb4 G4 D5'],     // E flat major 7
      ['C3', 'G3 Bb3 Eb4', 'G3 C4 Eb4 G4 C5'],      // C minor 7
      ['D2', 'A3 D4 G4', 'A3 D4 G4 A4 C5'],         // D 7, held open
      ['Bb2', 'Bb3 D4 F4', 'F3 Bb3 D4 F4 Bb4'],     // B flat
      ['A2', 'A3 C4 F4', 'A3 C4 F4 A4 C5'],         // F over A
      ['G2', 'G3 Bb3 D4', 'G3 Bb3 D4 G4 Bb4'],      // G minor
      ['Eb2', 'G3 Bb3 Eb4', 'G3 Bb3 Eb4 G4 Bb4'],   // E flat
      ['C3', 'G3 C4 Eb4', 'G3 C4 Eb4 G4 C5'],       // C minor
      ['Bb2', 'G3 Bb3 D4', 'G3 Bb3 D4 F4 Bb4'],     // G minor over B flat
      ['Eb2', 'G3 Bb3 D4', 'G3 Bb3 D4 G4 Bb4'],     // E flat major 7
      ['D2', 'A3 D4 G4', 'A3 D4 G4 A4 D5']          // D, held open, back to G
    ],
    fig: function (i) {
      return i % 2 ? [[0, 0, 0.9], [2.5, 2, 0.6], [5, 3, 0.75]] : [[0, 0, 1], [3, 2, 0.7], [4.5, 4, 0.8], [7, 1, 0.5]];
    },
    box: 'D5@2 A4@3 Bb4@10 G4@11 D5@14 C5@18 G4@19 A4@26 D5@27.5 G4@29 ' +
         'F5@34 D5@35 G5@42 D5@43 Bb4@46 Eb5@50 C5@51 D5@58 A4@59.5',
    air: 'D5@65:3 C5@68:1.5 Bb4@69.5:2.5 C5@73:3 A4@76:3 Bb4@81:1.5 C5@82.5:1.5 D5@84:3.5 ' +
         'Eb5@89:3 C5@92:1.5 Bb4@93.5:2.5 C5@97:1.5 D5@98.5:1.5 Eb5@100:3 F5@105:3 D5@108:1.5 Bb4@109.5:2 ' +
         'G4@113:1.5 Bb4@114.5:1.5 C5@116:3 A4@121:3 G4@124 A4@125:2.5',
    pulse: function (e, i, t, B, b, s, a) {
      e.push([t, 'chime', b + 24, 0.012, 0.3, 0]);
      if (i % 4 !== 3) {
        e.push([t + 2.5 * B, 'chime', a[4] + 12, 0.005, 0.2, -0.3]);
        e.push([t + 4 * B, 'chime', b + 24, 0.009, 0.3, 0.15]);
      }
      if (i >= 8) e.push([t + 6.5 * B, 'glass', a[4], 0.016, 1.6, i % 2 ? 0.35 : -0.35]);
    } });

  // stairwell: going up, and coming down. A dorian at seventy beats a minute. In the first half the bass climbs a
  // step with every chord, A to G, the piano climbs each chord with it, and the music box comes down the other way.
  // In the second half everything turns round: the bass goes down a step at a time, the piano falls, and the voice
  // climbs for five chords and comes back down in three. The bells are the treads, four to a chord, going up and
  // then going down.
  piece('stairwell', { seed: 113, B: 0.85, level: 1.1, echo: [0.6375, 0.36, 0.48], bed: [[45, 0.008, 2], [52, 0.004, 3]],
    low: [[0, 3.4, 1], [4, 3, 0.6]], keysTau: 0.7,
    prog: [
      ['A2', 'G3 C4 E4', 'A3 C4 E4 G4 B4'],         // A minor 9
      ['B2', 'G3 B3 D4', 'B3 D4 G4 B4 D5'],         // G over B
      ['C3', 'G3 B3 E4', 'G3 C4 E4 G4 B4'],         // C major 7
      ['D3', 'A3 D4 F#4', 'A3 D4 F#4 A4 D5'],       // D, the raised sixth of the scale
      ['E3', 'G3 B3 D4', 'G3 B3 E4 G4 B4'],         // E minor 7
      ['F#3', 'A3 D4 F#4', 'A3 D4 F#4 A4 D5'],      // D over F sharp
      ['G3', 'G3 B3 D4', 'B3 D4 G4 B4 D5'],         // G
      ['A2', 'A3 D4 E4', 'A3 D4 E4 A4 B4'],         // A, held open: the landing
      ['A2', 'G3 C4 E4', 'A3 E4 G4 B4 C5'],         // A minor 9
      ['G2', 'G3 B3 E4', 'G3 B3 D4 E4 B4'],         // G six
      ['F#2', 'A3 D4 F#4', 'A3 D4 F#4 A4 D5'],      // D over F sharp
      ['E2', 'G3 B3 D4', 'G3 B3 D4 E4 G4'],         // E minor 7
      ['D2', 'A3 E4 F#4', 'A3 D4 E4 F#4 A4'],       // D add 9
      ['C3', 'G3 B3 E4', 'G3 C4 E4 G4 B4'],         // C major 7
      ['B2', 'A3 D4 F#4', 'B3 D4 F#4 A4 D5'],       // B minor 7
      ['E2', 'A3 B3 E4', 'A3 B3 E4 A4 B4']          // E, held open, back to A
    ],
    fig: function (i) {
      if (i < 8) return i % 2 ? [[0, 0, 1], [1.5, 2, 0.7], [3, 3, 0.8], [4, 4, 0.85], [5.5, 3, 0.6], [7, 1, 0.5]]
                              : [[0, 0, 1], [1, 1, 0.6], [2, 2, 0.7], [3, 3, 0.8], [4, 4, 0.9], [6, 2, 0.6]];
      return i % 2 ? [[0, 4, 1], [1.5, 2, 0.7], [3, 1, 0.8], [4, 0, 0.85], [5.5, 1, 0.6], [7, 3, 0.5]]
                   : [[0, 4, 1], [1, 3, 0.6], [2, 2, 0.7], [3, 1, 0.8], [4, 0, 0.9], [6, 2, 0.6]];
    },
    box: 'B5@1 A5@3 G5@4.5 G5@9 F#5@11 D5@12.5 E5@17 D5@19 C5@20.5 D5@25 A4@27 F#5@29 ' +
         'G5@33 F#5@35 E5@36.5 F#5@41 E5@43 D5@44.5 D5@49 B4@51 G4@52.5 A4@57 E5@60',
    air: 'A4@65:3 B4@68:1.5 C5@69.5:2.5 D5@73:3 E5@76:1.5 D5@77.5:2.5 F#5@81:3 E5@84:1.5 F#5@85.5:2.5 ' +
         'G5@89:3 F#5@92:1.5 E5@93.5:2.5 A5@97:4 F#5@101:1.5 E5@102.5:1.5 G5@105:3 E5@108:1.5 D5@109.5:2.5 ' +
         'F#5@113:3 D5@116:1.5 B4@117.5:2.5 A4@121:3 B4@124:3.5',
    pulse: function (e, i, t, B, b, s, a) {
      var k, up = i < 8;
      e.push([t, 'chime', b + (b > 52 ? 12 : 24), 0.012, 0.2, 0]);
      for (k = 1; k < 4; k++) e.push([t + k * 2 * B, 'chime', a[up ? k : 4 - k] + 12, 0.0052, 0.13, [-0.3, 0, 0.3][up ? k - 1 : 3 - k]]);
    } });

  // clockwork: the machines. B minor at eighty-six beats a minute. The piano's figure is five quavers long and goes
  // round against bars of four beats, so the two only meet every five bars, and where they meet the chord changes
  // (warren's idea, written as a piece). Every other time round one of its five notes is left out, a tooth missing
  // from the wheel. The bass and the bells count the fours. The music box answers at the meetings; in the second half
  // the voice sings long notes straight across all of it. A low B is held under everything.
  piece('clockwork', { seed: 127, B: 0.7, per: 20, level: 1.14, echo: [0.525, 0.38, 0.48], bed: [[59, 0.005, 3]],
    low: [[0, 1.6, 1], [4, 1.6, 0.5], [8, 1.6, 0.8], [12, 1.6, 0.5], [16, 1.6, 0.6]], keysVel: 0.042, keysTau: 0.45,
    prog: [
      ['B2', 'F#3 B3 D4', 'B3 D4 F#4 A4'],          // B minor 7
      ['G2', 'G3 B3 D4', 'B3 D4 F#4 G4'],           // G major 7
      ['A2', 'A3 D4 F#4', 'A3 D4 F#4 A4'],          // D over A
      ['F#2', 'A3 C#4 E4', 'A3 C#4 E4 F#4'],        // F sharp minor 7
      ['E2', 'G3 B3 D4', 'B3 D4 E4 G4'],            // E minor 7
      ['G2', 'G3 B3 D4', 'B3 D4 G4 A4'],            // G add 9
      ['A2', 'A3 C#4 E4', 'A3 C#4 E4 A4'],          // A
      ['F#2', 'F#3 B3 C#4', 'F#3 B3 C#4 F#4']       // F sharp, held open, back to B
    ],
    fig: function (i) {
      var f = [], q, j, w = [0, 2, 1, 3, 2];
      for (q = 0; q < 8; q++) for (j = 0; j < 5; j++) {
        if (q % 2 && j === 3) continue;
        f.push([(q * 5 + j) * 0.5, w[j], j ? 0.62 : 1]);
      }
      return f;
    },
    box: 'F#5@2 D5@3 B4@12 G5@22 F#5@23 D5@32 A5@42 F#5@43 D5@52 E5@62 C#5@63 A4@72 C#5@76',
    air: 'E5@80:4 F#5@84:2 G5@86:6 F#5@92:2 E5@94:4 D5@100:4 E5@104:2 D5@106:2 B4@108:6 D5@116:3 ' +
         'C#5@120:4 D5@124:2 E5@126:6 A5@132:4 G5@136:2 F#5@138:2 F#5@140:6 E5@146:2 C#5@148:6 B4@154 C#5@155:4',
    airVel: 0.028,
    pulse: function (e, i, t, B, b, s, a) {
      var k;
      for (k = 0; k < 20; k++) {
        if (k % 4 === 0) e.push([t + k * B, 'chime', b + 24, k ? 0.0095 : 0.012, 0.18, 0]);
        else if (k < 16 && !(i >= 4 && k % 4 === 2)) e.push([t + k * B, 'chime', a[3] + 12, 0.0042, 0.09, k % 2 ? -0.25 : 0.25]);
      }
    },
    build: function (inst) {
      drone(inst, 'sawtooth', hz(35), 0.012, 110, 0, 0);
      drone(inst, 'sine', hz(47), 0.007, 0, 2, 0.4);
    } });

  // vellum: the Reader. G with the lowered seventh, at sixty beats a minute, and very little in it. The voice reads
  // a line on one chord: a held note, a step away and back, and a fall. The music box says it back on the next chord,
  // a step lower. In the second half the voice reads every chord and the box only sets one note after each line.
  // The piano gives four notes a chord. The bells are the beam going across the wall: one on the chord and then
  // three small ones, each further to the right.
  piece('vellum', { seed: 131, B: 1, level: 0.97, echo: [0.75, 0.4, 0.5], bed: [[55, 0.008, 2], [62, 0.004, 3]],
    keysTau: 1.2, keysVel: 0.046,
    prog: [
      ['G2', 'B3 D4 A4', 'G3 D4 A4 B4'],            // G add 9
      ['F2', 'A3 C4 E4', 'A3 C4 E4 A4'],            // F major 7, the lowered seventh
      ['E2', 'G3 C4 E4', 'G3 C4 E4 G4'],            // C over E
      ['D2', 'A3 C4 F4', 'A3 D4 F4 A4'],            // D minor 7
      ['G2', 'G3 B3 D4', 'G3 B3 D4 G4'],            // G
      ['E2', 'G3 B3 D4', 'G3 B3 E4 G4'],            // E minor 7
      ['F2', 'A3 C4 F4', 'A3 C4 F4 A4'],            // F
      ['D2', 'A3 C4 G4', 'A3 D4 G4 A4'],            // D 7, held open
      ['C3', 'G3 C4 E4', 'G3 C4 E4 G4'],            // C
      ['B2', 'G3 B3 D4', 'G3 B3 D4 G4'],            // G over B
      ['A2', 'G3 C4 E4', 'A3 C4 E4 G4'],            // A minor 7
      ['F2', 'A3 C4 F4', 'A3 C4 F4 A4'],            // F
      ['E2', 'G3 C4 E4', 'G3 C4 E4 G4'],            // C over E
      ['D2', 'A3 C4 F4', 'A3 D4 F4 A4'],            // D minor 7
      ['F2', 'A3 C4 G4', 'A3 C4 G4 A4'],            // F add 9
      ['G2', 'G3 C4 D4', 'G3 C4 D4 G4']             // G, held open
    ],
    fig: function () { return [[0, 0, 1], [2, 2, 0.7], [4, 1, 0.6], [6, 3, 0.6]]; },
    box: 'C5@9:2 D5@11 C5@12 A4@13 D5@25:2 F5@27 D5@28 C5@29 B4@41:2 D5@43 E5@44 D5@46 A4@57:2 G4@59 A4@60',
    air: 'D5@1:2 E5@3 D5@4 B4@5:2.5 E5@17:2 G5@19 E5@20 D5@21:2.5 D5@33:2 E5@35 G5@36:2 E5@38:1.5 ' +
         'C5@49:2 A4@51 C5@52 D5@53:2.5 ' +
         'G5@65:2 E5@67 D5@68 C5@69:2 D5@73:2 E5@75 D5@76 B4@77:2 C5@81:2 D5@83 E5@84:3 F5@89:2 E5@91 C5@92 A4@93:2 ' +
         'G5@97:3 E5@100 D5@101 E5@102:1.5 F5@105:2 D5@107 C5@108 A4@109:2 C5@113:2 A4@115 G4@116:3 ' +
         'A4@121:2 C5@123 D5@124:3.5',
    airVel: 0.028, airPan: -0.1,
    pulse: function (e, i, t, B, b, s, a) {
      var k;
      e.push([t, 'chime', b + 24, 0.012, 0.24, -0.5]);
      for (k = 1; k < 4; k++) e.push([t + k * 2 * B, 'chime', a[3] + 12, 0.0052, 0.16, -0.5 + k * 0.33]);
      if (i >= 8) e.push([t + 6.5 * B, 'glass', a[3], 0.016, 1.6, i % 2 ? 0.35 : -0.35]);
    } });

  // causeway: a long walk across. C major at seventy-seven beats a minute. The bass is the tread: the chord's note
  // and the same note an octave up, turn about, two to a bar. The piano plays only between the steps. The music box
  // goes up for four chords and comes down for four, one long arch; in the second half the voice walks the same
  // arch by step, higher. A bell with each tread, a small one between.
  piece('causeway', { seed: 137, B: 0.78, level: 1.12, echo: [0.585, 0.34, 0.45], bed: [[55, 0.008, 2], [62, 0.004, 3]],
    low: [[0, 1.6, 1], [2, 1.6, 0.55, 12], [4, 1.6, 0.85], [6, 1.6, 0.5, 12]], keysTau: 0.6,
    prog: [
      ['C3', 'G3 D4 E4', 'G3 C4 D4 E4 G4'],         // C add 9
      ['A2', 'G3 C4 E4', 'G3 A3 C4 E4 G4'],         // A minor 7
      ['F2', 'A3 C4 E4', 'A3 C4 E4 F4 A4'],         // F major 7
      ['G2', 'G3 C4 D4', 'G3 C4 D4 G4 A4'],         // G, held open
      ['E2', 'G3 B3 D4', 'G3 B3 D4 E4 G4'],         // E minor 7
      ['F2', 'A3 C4 E4', 'A3 C4 E4 A4 C5'],         // F major 7
      ['D3', 'A3 C4 F4', 'A3 C4 D4 F4 A4'],         // D minor 7
      ['G2', 'G3 B3 D4', 'G3 B3 D4 G4 B4'],         // G
      ['A2', 'A3 C4 E4', 'A3 C4 E4 A4 C5'],         // A minor
      ['F2', 'A3 C4 F4', 'A3 C4 F4 A4 C5'],         // F
      ['G2', 'G3 C4 E4', 'G3 C4 E4 G4 C5'],         // C over G
      ['G2', 'G3 B3 D4', 'G3 B3 D4 G4 B4'],         // G
      ['F2', 'A3 C4 E4', 'A3 C4 E4 F4 A4'],         // F major 7
      ['E2', 'G3 C4 E4', 'G3 C4 E4 G4 C5'],         // C over E
      ['D3', 'A3 C4 F4', 'A3 C4 D4 F4 A4'],         // D minor 7
      ['G2', 'G3 C4 D4', 'G3 C4 D4 G4 A4']          // G, held open, back to C
    ],
    fig: function (i) {
      return i % 2 ? [[1, 2, 0.7], [3, 3, 0.8], [3.5, 4, 0.7], [5, 2, 0.65], [7, 1, 0.6]]
                   : [[1, 1, 0.7], [1.5, 2, 0.6], [3, 3, 0.8], [5, 2, 0.7], [5.5, 3, 0.6], [7, 4, 0.75]];
    },
    box: 'E5@1 G5@3 A5@9 G5@11 E5@12.5 A5@17 C6@19 D6@25 C6@27 A5@28.5 G5@30 ' +
         'B5@33 G5@35 A5@41 G5@43 E5@44.5 F5@49 D5@51 D5@57 E5@59 G5@60.5 D5@62',
    air: 'E5@65:3 D5@68:1.5 C5@69.5:2.5 A4@73:1.5 C5@74.5:1.5 F5@76:3.5 E5@81:3 F5@84:1.5 G5@85.5:2.5 ' +
         'G5@89:1.5 A5@90.5:1.5 B5@92:3 C6@97:3 A5@100:1.5 G5@101.5:2.5 G5@105:3 E5@108:1.5 D5@109.5:2.5 ' +
         'F5@113:3 E5@116:1.5 D5@117.5:2.5 D5@121:1.5 C5@122.5:1.5 D5@124:3.5',
    pulse: function (e, i, t, B, b, s, a) {
      e.push([t, 'chime', b + 24, 0.011, 0.2, 0]);
      e.push([t + 4 * B, 'chime', b + 24, 0.009, 0.2, 0]);
      e.push([t + 2 * B, 'chime', a[4] + 12, 0.005, 0.12, -0.25]);
      e.push([t + 6 * B, 'chime', a[4] + 12, 0.005, 0.12, 0.25]);
      if (i >= 8) e.push([t + 7 * B, 'chime', a[4] + 12, 0.0036, 0.1, 0.1]);
    } });

  // hollow: the ghost. F sharp minor, fifty beats a minute, eight chords of twelve beats, and no figure at all. A
  // low hummed line (still's voice) slides from note to note, two notes to a chord. The piano sets two single notes
  // under it and lets them ring; the music box, far off, two more. A low F sharp is held under all of it, with a
  // second a hair sharp so the pair slowly beats. One small bell on each chord and one half way: something keeping
  // count while you float.
  piece('hollow', { seed: 139, B: 1.2, per: 12, level: 1, echo: [0.9, 0.46, 0.55], bed: [[61, 0.004, 3]],
    low: [[0, 10.5, 1]], keysTau: 2, keysVel: 0.04, strCut: 560,
    prog: [
      ['F#2', 'A3 C#4 G#4', 'C#5 A4'],              // F sharp minor 9
      ['D2', 'A3 C#4 F#4', 'A4 F#4'],               // D major 7
      ['B2', 'A3 D4 F#4', 'F#4 D5'],                // B minor 7
      ['C#3', 'G#3 C#4 F#4', 'G#4 C#5'],            // C sharp, held open
      ['A2', 'A3 C#4 E4', 'E5 C#5'],                // A (the music box adds its seventh)
      ['D2', 'A3 E4 F#4', 'F#4 E4'],                // D add 9
      ['E2', 'G#3 B3 E4', 'B4 G#4'],                // E
      ['C#3', 'G#3 B3 E4', 'E4 B4']                 // C sharp minor 7, back to F sharp
    ],
    fig: function () { return [[0, 0, 1], [6, 1, 0.7]]; },
    pulse: function (e, i, t, B, b) {
      e.push([t, 'chime', b + 24, 0.009, 0.3, 0]);
      e.push([t + 6 * B, 'chime', b + 24, 0.006, 0.3, i % 2 ? 0.2 : -0.2]);
    },
    more: function (e, B) {
      // the hummed line: [beat, note, beats]; each slides in from the one before
      var line = [[1, 61, 5], [6.5, 59, 4.5], [13, 57, 6], [19.5, 59, 3.5], [25, 62, 5], [30.5, 59, 4.5],
                  [37, 61, 4], [41.5, 56, 5.5], [49, 57, 4], [53.5, 61, 5.5], [61, 64, 5], [66.5, 62, 4.5],
                  [73, 59, 5], [78.5, 56, 4.5], [85, 59, 4], [89.5, 56, 5.5]];
      var far = melody('G#5@4 C#5@9 F#5@16 A4@21 D5@28 F#5@33 G#5@40 C#5@44 E5@52 G#5@57 F#5@64 A5@69 E5@76 B4@81 E5@88 G#4@92');
      var i;
      for (i = 0; i < line.length; i++) {
        e.push([line[i][0] * B, 'hum', line[i][1], line[i][2] * B, 0.022, line[(i + line.length - 1) % line.length][1], i % 2 ? 0.15 : -0.15]);
      }
      for (i = 0; i < far.length; i++) e.push([far[i][0] * B, 'glass', far[i][1], 0.02, 1.8, i % 2 ? 0.4 : -0.4]);
    },
    build: function (inst) {
      // the second, slightly sharp F sharp is much quieter, so the pair only gently beats
      drone(inst, 'sine', hz(42), 0.012, 0, 0, 0);
      drone(inst, 'sine', hz(42) + 3 / 115.2, 0.004, 0, 0, 0);
    } });

  // lodestar: the one fixed star. A major, in six (two slow beats to a bar, each of three quavers). One note, the E
  // above the piano, is struck by the music box in every chord and never moves, and all sixteen chords are chosen to
  // go under it: it is the fifth of the first, the seventh of the next, the ninth of the third. The piano rolls up
  // each chord and holds. In the second half the voice moves round the star by step and ends a step under where it
  // began. A held E underneath as well.
  piece('lodestar', { seed: 149, B: 0.42, per: 12, level: 1.085, echo: [0.63, 0.38, 0.5], bed: [[52, 0.007, 2], [64, 0.004, 3]],
    low: [[0, 5, 1], [6, 4, 0.6]], keysTau: 0.8,
    prog: [
      ['A2', 'A3 C#4 E4', 'A3 E4 A4 C#5 E5'],       // A
      ['F#2', 'A3 C#4 E4', 'A3 C#4 F#4 A4 E5'],     // F sharp minor 7
      ['D3', 'A3 D4 E4', 'A3 D4 F#4 A4 E5'],        // D add 9
      ['E2', 'G#3 B3 E4', 'B3 E4 G#4 B4 E5'],       // E
      ['C#3', 'G#3 B3 E4', 'G#3 C#4 E4 G#4 B4'],    // C sharp minor 7
      ['D3', 'A3 C#4 E4', 'A3 D4 F#4 A4 C#5'],      // D major 9
      ['B2', 'A3 D4 E4', 'A3 B3 D4 F#4 A4'],        // B minor 11
      ['E2', 'A3 B3 E4', 'A3 B3 E4 A4 B4'],         // E, held open
      ['F#2', 'A3 C#4 F#4', 'A3 C#4 F#4 A4 C#5'],   // F sharp minor
      ['D3', 'A3 D4 F#4', 'A3 D4 F#4 A4 D5'],       // D
      ['E2', 'A3 C#4 E4', 'A3 C#4 E4 A4 C#5'],      // A over E
      ['E2', 'G#3 B3 E4', 'G#3 B3 E4 G#4 B4'],      // E
      ['D3', 'A3 C#4 F#4', 'A3 D4 F#4 A4 C#5'],     // D major 7
      ['C#3', 'G#3 B3 E4', 'G#3 B3 E4 G#4 B4'],     // C sharp minor 7
      ['B2', 'A3 D4 F#4', 'B3 D4 F#4 A4 D5'],       // B minor 7
      ['E2', 'A3 B3 E4', 'A3 B3 E4 A4 B4']          // E, held open, back to A
    ],
    fig: function (i) {
      return i % 2 ? [[0, 0, 1], [2, 2, 0.65], [3, 3, 0.8], [6, 1, 0.6], [8, 3, 0.7], [9, 4, 0.75]]
                   : [[0, 0, 1], [1, 1, 0.6], [2, 2, 0.7], [3, 3, 0.85], [6, 2, 0.7], [7, 3, 0.6], [8, 4, 0.8]];
    },
    box: 'C#5@19 B4@21 A4@22 G#5@43 F#5@45 E5@46 F#5@67 E5@69 C#5@70 B4@91 C#5@93 E5@94',
    air: 'C#5@97:5 B4@102:2 A4@104:3 F#5@109:5 E5@114:2 D5@116:3 C#5@121:2 D5@123:2 E5@125:6 G#5@133:5 F#5@138:2 E5@140:3 ' +
         'A5@145:5 F#5@150:2 E5@152:3 G#5@157:5 E5@162:2 C#5@164:3 D5@169:2 E5@171:2 F#5@173:6 E5@181:5 B4@186:5',
    pulse: function (e, i, t, B, b, s, a) {
      // the star: the same E, in every chord
      e.push([t + 4 * B, 'glass', 76, 0.024, 1.5, i % 2 ? 0.3 : -0.3]);
      if (i % 2 === 0) e.push([t + 10 * B, 'glass', 76, 0.017, 1.5, i % 4 ? -0.3 : 0.3]);
      e.push([t, 'chime', b + 24, 0.012, 0.22, 0]);
      e.push([t + 6 * B, 'chime', b + 24, 0.009, 0.22, 0]);
      e.push([t + 3 * B, 'chime', a[3] + 12, 0.005, 0.14, -0.25]);
      e.push([t + 9 * B, 'chime', a[3] + 12, 0.005, 0.14, 0.25]);
    } });

  // ember: something still warm. E minor, in five: bars of three beats and two, two bars to a chord, twelve chords.
  // The piano and the bass lean on the three and on the two, and so do the bells. In the first half the music box
  // answers only on the two of each bar. In the second the voice takes the whole bar, long on the three and short on
  // the two, climbs to the top of its range on the ninth chord and comes down to the second note of the scale, which
  // leads back.
  piece('ember', { seed: 151, B: 0.82, per: 10, level: 1.085, echo: [0.615, 0.38, 0.48], bed: [[52, 0.008, 2], [59, 0.004, 3]],
    low: [[0, 2.6, 1], [3, 1.6, 0.6], [5, 2.6, 0.85], [8, 1.6, 0.55]], keysTau: 0.75,
    prog: [
      ['E2', 'G3 B3 F#4', 'G3 B3 E4 F#4 B4'],       // E minor add 9
      ['C3', 'G3 B3 E4', 'G3 C4 E4 G4 B4'],         // C major 7
      ['G2', 'G3 B3 D4', 'G3 B3 D4 G4 A4'],         // G add 9
      ['D3', 'A3 D4 G4', 'A3 D4 G4 A4 D5'],         // D, held open
      ['A2', 'G3 C4 E4', 'A3 C4 E4 G4 C5'],         // A minor 7
      ['G2', 'G3 B3 E4', 'G3 B3 E4 G4 B4'],         // E minor over G
      ['C3', 'G3 B3 E4', 'G3 C4 E4 G4 B4'],         // C major 7
      ['B2', 'A3 D4 F#4', 'A3 B3 D4 F#4 A4'],       // B minor 7
      ['E2', 'G3 B3 E4', 'G3 B3 E4 G4 B4'],         // E minor
      ['F#2', 'A3 D4 F#4', 'A3 D4 F#4 A4 D5'],      // D over F sharp
      ['G2', 'G3 B3 D4', 'G3 B3 D4 G4 B4'],         // G
      ['B2', 'A3 B3 E4', 'A3 B3 E4 F#4 A4']         // B 7, held open, back to E
    ],
    fig: function (i) {
      return [[0, 0, 1], [1, 1, 0.6], [2, 2, 0.7], [3, 3, 0.9], [4, 2, 0.6],
              [5, 0, 0.9], [6.5, 2, 0.6], [8, i % 2 ? 3 : 4, 0.85], [9, i % 2 ? 2 : 3, 0.6]];
    },
    box: 'B5@3 A5@4 G5@8 G5@13 F#5@14 E5@18 D5@23 E5@24 G5@28 A5@29 A5@33 G5@34 D5@38 ' +
         'C5@43 E5@44 G5@48 E5@49 B5@53 G5@54 E5@58',
    air: 'E5@60:3 D5@63:2 E5@65:3 G5@68:2 F#5@70:3 E5@73:2 D5@75:5 G5@80:3 A5@83:2 B5@85:3 A5@88:2 ' +
         'A5@90:3 F#5@93:2 D5@95:3 E5@98:2 G5@100:3 F#5@103:2 D5@105:3 B4@108:2 E5@110:3 F#5@113:2 E5@115:2 F#5@117:2.5',
    pulse: function (e, i, t, B, b, s, a) {
      var k;
      for (k = 0; k < 2; k++) {
        e.push([t + k * 5 * B, 'chime', b + 24, k ? 0.0095 : 0.012, 0.2, 0]);
        e.push([t + (k * 5 + 3) * B, 'chime', a[4] + 12, 0.0055, 0.13, k ? 0.25 : -0.25]);
        if (i >= 6 && !k) e.push([t + 4 * B, 'chime', a[4] + 12, 0.0038, 0.1, 0.1]);
      }
    } });

  // retrace: the way back. B flat major at sixty-three beats a minute. The second half is the first half played
  // backwards: the eight chords in the other order, the piano's figure falling where it rose, and the tune the music
  // box played, note for note from its last to its first, sung by the voice. So the chord at the far end is held
  // twice as long, where you turn round, and so is the one you set out from, where the loop comes home.
  (function () {
    var fwd = [
      ['Bb2', 'Bb3 D4 F4', 'Bb3 D4 F4 A4 C5'],      // B flat major 9
      ['G2', 'Bb3 D4 F4', 'G3 Bb3 D4 F4 Bb4'],      // G minor 7
      ['Eb2', 'G3 Bb3 Eb4', 'G3 Bb3 D4 G4 Bb4'],    // E flat major 7 (the seventh in the piano)
      ['F2', 'Bb3 C4 F4', 'F3 C4 F4 G4 C5'],        // F, held open
      ['D3', 'A3 C4 F4', 'A3 D4 F4 A4 C5'],         // D minor 7
      ['Eb2', 'G3 Bb3 F4', 'G3 Bb3 Eb4 F4 Bb4'],    // E flat add 9
      ['C3', 'G3 Bb3 Eb4', 'G3 C4 Eb4 G4 Bb4'],     // C minor 7
      ['F2', 'A3 C4 F4', 'A3 C4 F4 A4 C5']          // F: the far end
    ];
    var tune = 'F5@1:2 D5@3:1.5 Eb5@4.5:1.5 F5@6:2 G5@9:3 F5@12:1.5 D5@13.5:2.5 Eb5@17:2 D5@19:1.5 Bb4@20.5:1.5 C5@22:2 ' +
               'C5@25:3 Bb4@28:1.5 C5@29.5:2.5 D5@33:2 F5@35:1.5 A5@36.5:1.5 G5@38:2 G5@41:3 F5@44:1.5 Eb5@45.5:2.5 ' +
               'Eb5@49:2 D5@51:1.5 C5@52.5:1.5 Bb4@54:2 A4@57:3 C5@60:1.5 F5@61.5:2.5';
    piece('retrace', { seed: 157, B: 0.95, level: 1, echo: [0.7125, 0.38, 0.5], bed: [[53, 0.007, 2], [65, 0.004, 3]],
      prog: fwd.concat(fwd.slice().reverse()),
      fig: function (i) {
        return i < 8 ? [[0, 0, 1], [1, 1, 0.6], [2, 2, 0.7], [3.5, 3, 0.85], [5, 4, 0.8], [6.5, 2, 0.6]]
                     : [[0, 2, 1], [1.5, 4, 0.6], [3, 3, 0.8], [4.5, 2, 0.7], [6, 1, 0.6], [7, 0, 0.7]];
      },
      box: tune,
      pulse: function (e, i, t, B, b, s, a) {
        var k, back = i >= 8;
        e.push([t, 'chime', b + 24, 0.012, 0.22, 0]);
        for (k = 1; k < 4; k++) e.push([t + k * 2 * B, 'chime', a[4] + 12, k === 2 ? 0.0062 : 0.0048, 0.14, (back ? -1 : 1) * (k % 2 ? -0.3 : 0.3)]);
      },
      more: function (e, B) {
        // the tune backwards: a note that began at b and lasted l now begins at 128 - (b + l)
        var m = melody(tune), i;
        for (i = 0; i < m.length; i++) e.push([(128 - m[i][0] - m[i][2]) * B, 'lead', m[i][1] - 12, 0.027, m[i][2] * B, -0.1]);
      } });
  })();

  // keystone: the last stone set. C minor that opens into E flat, sixty beats a minute, and no figure: a hymn in
  // four parts, a chord every four beats, thirty-two of them in four lines of eight. The strings and the bass carry
  // the lower three parts. The piano plays the top line for two lines; at the third, where it opens into E flat and
  // reaches its highest note, the voice takes the line and the piano goes under it. A bell on every chord and a
  // small one between: a slow procession.
  (function () {
    var CH = { Cm: ['C3', 'G3 C4 Eb4'], Ab: ['Ab2', 'Ab3 C4 Eb4'], EbG: ['G2', 'G3 Bb3 Eb4'], Bb: ['Bb2', 'F3 Bb3 D4'],
               Fm: ['F2', 'Ab3 C4 Eb4'], Bs: ['Bb2', 'F3 Bb3 Eb4'], Gm: ['G2', 'F3 Bb3 D4'], Eb: ['Eb3', 'G3 Bb3 Eb4'],
               BbD: ['D3', 'F3 Bb3 D4'], Cm7: ['C3', 'G3 Bb3 Eb4'], EbB: ['Bb2', 'G3 Bb3 Eb4'] };
    var seq = ('Cm Ab EbG Bb Cm Fm Bs Bb ' + 'Ab EbG Fm Cm Ab Bb Cm Gm ' +
               'Eb BbD Cm7 Ab EbG Fm Bs Bb ' + 'Cm Ab EbB Bb Ab EbG Fm Bs').split(' ');
    var top = notes('G4 Ab4 Bb4 F4 G4 Ab4 F4 D4 ' + 'C5 Bb4 Ab4 G4 Ab4 Bb4 C5 D5 ' +
                    'Eb5 D5 C5 C5 Bb4 C5 Bb4 Bb4 ' + 'C5 Ab4 G4 F4 Eb4 G4 F4 F4');
    piece('keystone', { seed: 163, B: 1, per: 4, level: 1.16, echo: [0.75, 0.4, 0.5], bed: [[46, 0.007, 2], [58, 0.004, 3]],
      strVel: 0.012, strCut: 700,
      prog: seq.map(function (n) { return CH[n]; }),
      pulse: function (e, i, t, B, b, s) {
        e.push([t, 'chime', b + 24, i % 2 ? 0.0095 : 0.012, 0.26, 0]);
        e.push([t + 2 * B, 'chime', s[2] + 12, 0.005, 0.16, i % 2 ? 0.25 : -0.25]);
        // the inner part moves on the half chord; a note of the music box at the end of each line
        e.push([t + 2 * B, 'keys', s[1] + 12, 0.026, 1.1, i % 2 ? -0.25 : 0.25]);
        if (i % 8 === 7) e.push([t + 2 * B, 'glass', s[2] + 12, 0.022, 1.8, 0.3]);
      },
      more: function (e, B) {
        var i, n;
        for (i = 0; i < top.length; i++) {
          if (i < 16) { e.push([i * 4 * B, 'keys', top[i], 0.052, 1.5, i % 2 ? 0.15 : -0.15]); continue; }
          e.push([i * 4 * B, 'keys', top[i] - 12, 0.03, 1.3, i % 2 ? 0.15 : -0.15]);
          if (i > 16 && top[i] === top[i - 1]) continue;          // a note said twice is sung once, held
          for (n = 1; i + n < top.length && top[i + n] === top[i]; n++);
          e.push([i * 4 * B, 'lead', top[i], 0.026, (n * 4 - 0.5) * B, 0.1]);
        }
      } });
  })();

  /* ----------------------------------------------------------------- ancient */

  /* ANCIENT (2026-11-25, owner: "can you give me some that are baseds on ancient scales and rythms"). Four (there were six: chroma and saman were
     taken out the same day, owner: "remove them. chroma samen."), on the same instruments as the rest, but made the old way: no chord progressions, a held note or two underneath, one
     line over it, a lyre (pluck, keys) that keeps the metre, a frame drum (thump), small cymbals (chime). Each is
     tuned as its source describes, not as a piano is (piece()'s o.tune).

     What is from the sources and what is not, so nothing here is passed off as a reconstruction:
       from the sources   the scales and their tunings (Archytas's and the Pythagorean ratios, the Chinese cycle of
                          fifths); the Greek metres, which are verse metres
                          and are known exactly; that Mesopotamian lyre music was written as pairs of strings
       not known          any Mesopotamian or early Chinese rhythm (the ones here are chosen); which modern scale
                          each Babylonian tuning is (scholars read the strings in both directions)
       ours               every tune. None is a surviving melody (not the Seikilos song, not the Delphic hymns, not
                          the Hurrian hymn). */

  // a line written as 'A4:2 G4 -:3': a note and how many units it lasts (1 when not said), '-' a rest, a '+' after
  // the note the quarter tone above it (Archytas's: 63 cents). Played by voice from unit t; gives [unit, note, units].
  function say(e, B, t, s, voice, vel, pan, sh, q) {
    var w = s.split(/\s+/), out = [], i, p, m, d, prev = null;
    for (i = 0; i < w.length; i++) {
      p = /^(-|[A-G][#b]?\d)(\+?)(?::([\d.]+))?$/.exec(w[i]);
      d = p[3] ? +p[3] : 1;
      if (p[1] !== '-') {
        m = note(p[1]) + (sh || 0) + (p[2] ? 0.63 : 0);
        if (voice === 'lead') e.push(q ? [t * B, 'lead', m, vel, d * B - 0.13, pan || 0, q] : [t * B, 'lead', m, vel, d * B - 0.08, pan || 0]);
        else if (voice === 'hum') e.push([t * B, 'hum', m, d * B, vel, prev === null ? m : prev, pan || 0]);
        else if (voice === 'pluck') e.push([t * B, 'pluck', m, vel, 0.9, false]);
        else if (voice === 'keys') e.push([t * B, 'keys', m, vel, 1, pan || 0]);
        else if (voice === 'glass') e.push([t * B, 'glass', m, vel, 1.3, pan || 0]);
        out.push([t, m, d]);
        prev = m;
      }
      t += d;
    }
    return out;
  }

  // cents from the piano's twelve, counted from the home note
  var PYTH = [0, -9.8, 3.9, -5.9, 7.8, -2, 11.7, 2, -7.8, 5.9, -3.9, 9.8];       // fifths of 3:2 only (Pythagoras; the Chinese cycle; the Babylonian tuning by fifths and fourths)
  var ENH = [0, 11.8, 3.9, -5.9, 7.8, -2, 0, 2, 13.7, 5.9, -3.9, 9.8];           // Archytas, enharmonic: 5:4, 36:35, 28:27

  // paean: Greece. The Dorian harmonia (E D C B A G F E, the white notes down from E), in Pythagorean tuning, and
  // the metre of the paeans sung to Apollo: the cretic, long short long, five to the bar. The lyre plays the
  // cretic on the open fifth of each held note, the drum its two longs, and the voice sings three bars and rests
  // one. It ends on F, the note that leans down onto the home note: the old cadence, from above.
  piece('paean', { seed: 167, B: 0.45, per: 20, level: 0.91, echo: [0.675, 0.36, 0.45], bed: [[52, 0.008, 2], [59, 0.004, 3]],
    tune: PYTH, home: 4, strVel: 0.009,
    prog: [['E2', 'E3 B3', 'E4 B4 E5'], ['A2', 'A3 E4', 'A3 E4 A4'], ['E2', 'E3 B3', 'E4 B4 E5'], ['D3', 'A3 D4', 'D4 A4 D5'],
           ['E2', 'E3 B3', 'E4 B4 E5'], ['A2', 'A3 E4', 'A3 E4 A4'], ['C3', 'G3 C4', 'C4 G4 C5'], ['B2', 'B3 E4', 'B3 E4 B4']],
    pulse: function (e, i, t, B, b, s, a) {
      var k, u;
      for (k = 0; k < 4; k++) {
        u = t + k * 5 * B;
        e.push([u, 'thump', b, k ? 0.04 : 0.055]);
        e.push([u + 3 * B, 'thump', b, 0.026]);
        e.push([u, 'pluck', a[0], 0.03, 0.4]);
        e.push([u + 2 * B, 'pluck', a[1], 0.019, 0.3]);
        e.push([u + 3 * B, 'pluck', a[2], 0.025, 0.4]);
        e.push([u + 2 * B, 'chime', a[2] + 12, 0.0045, 0.1, k % 2 ? 0.25 : -0.25]);
      }
    },
    more: function (e, B) {
      var L = ['B4:2 A4 B4:2 C5:2 B4 A4:2 G4:2 A4 E4:2 -:5',
               'A4:2 G4 A4:2 C5:2 B4 A4:2 G4:2 F4 E4:2 -:5',
               'E4:2 G4 A4:2 B4:2 A4 G4:2 A4:2 B4 B4:2 -:5',
               'D5:2 C5 A4:2 C5:2 B4 A4:2 A4:2 G4 F4:2 -:5',
               'E5:2 D5 C5:2 B4:2 C5 B4:2 A4:2 G4 A4:2 B4:4 -',
               'C5:2 B4 A4:2 E5:2 D5 C5:2 B4:2 A4 G4:2 A4:4 -',
               'G4:2 A4 C5:2 E5:2 D5 C5:2 D5:2 C5 B4:2 -:5',
               'B4:2 A4 G4:2 A4:2 G4 F4:2 G4:2 F4 E4:2 F4:2 -:3'], i;
      for (i = 0; i < L.length; i++) say(e, B, i * 20, L[i], 'lead', 0.026, 0.1);
    } });

  // libation: Greece, the oldest of it. The enharmonic genus as Archytas measured it: a gap of a major third and
  // then three notes crowded into a semitone (the pyknon), so the line falls A, F, a quarter tone, E. The metre is
  // the spondee, two longs, the foot poured to at a libation (sponde), and the slowest there is. The voice is the
  // hummed one, because it slides, as the aulos did; the lyre gives the two longs, the drum the first of them.
  piece('libation', { seed: 173, B: 1.1, per: 16, level: 0.97, echo: [0.825, 0.46, 0.55], bed: [[52, 0.007, 2], [59, 0.004, 3]],
    tune: ENH, home: 4, strVel: 0.008, strCut: 520,
    prog: [['E2', 'E3 B3', 'E4 B4'], ['E2', 'E3 B3', 'E4 B4'], ['A2', 'A3 E4', 'A3 E4'],
           ['E2', 'E3 B3', 'E4 B4'], ['A2', 'A3 E4', 'A3 E4'], ['B2', 'B3 E4', 'B3 E4']],
    pulse: function (e, i, t, B, b, s, a) {
      var k, u;
      for (k = 0; k < 4; k++) {
        u = t + k * 4 * B;
        e.push([u, 'thump', b, k ? 0.036 : 0.052]);
        e.push([u, 'pluck', a[0], 0.026, 0.6]);
        e.push([u + 2 * B, 'pluck', a[1], 0.02, 0.6]);
        e.push([u + 2 * B, 'chime', 76, 0.004, 0.2, k % 2 ? 0.25 : -0.25]);
      }
      e.push([t + (i % 2 ? 12 : 8) * B, 'glass', i % 2 ? 71 : 76, 0.018, 1.8, i % 2 ? -0.3 : 0.3]);
    },
    more: function (e, B) {
      var L = ['A3:2 A3:2 F3:2 E3+:2 E3:4 -:4',
               'B3:2 C4:2 B3+:2 B3:2 A3:4 -:4',
               'E4:2 C4:2 B3+:2 B3:2 A3:2 F3:2 E3+:2 E3:2',
               'E3:2 F3:2 A3:4 B3:2 B3+:2 C4:4',
               'C4:2 B3+:2 B3:2 A3:2 A3:4 -:4',
               'B3:2 A3:2 F3:2 E3+:2 F3:2 E3+:2 E3:4'], i;
      for (i = 0; i < L.length; i++) say(e, B, i * 16, L[i], 'hum', 0.024, i % 2 ? 0.12 : -0.12);
    } });

  // ugarit: Mesopotamia. The tablets that give the lyre's seven tunings tune it by fifths and fourths, and the one
  // hymn that survives with its music (from Ugarit) is written as pairs of strings, each said so many times. So:
  // two strings struck together, twice a bar, fifths and fourths and the thirds and sixths between; a held note
  // under them; and for its last four spans a voice in long notes. The scale is read here as G major and the bar as
  // seven (four and three): both are choices, the sources give neither.
  piece('ugarit', { seed: 181, B: 0.6, per: 28, level: 0.945, echo: [0.9, 0.38, 0.5], bed: [[55, 0.008, 2], [62, 0.004, 3]],
    tune: PYTH, home: 7, strVel: 0.009,
    prog: [['G2', 'G3 D4'], ['C3', 'G3 C4'], ['G2', 'G3 D4'], ['E2', 'E3 B3'], ['G2', 'G3 D4'], ['D3', 'A3 D4']],
    pulse: function (e, i, t, B, b, s) {
      var k, u;
      for (k = 0; k < 4; k++) {
        u = t + k * 7 * B;
        e.push([u, 'thump', b, k ? 0.04 : 0.055]);
        e.push([u + 4 * B, 'thump', b, 0.028]);
        e.push([u + 2 * B, 'chime', s[1] + 12, 0.0045, 0.14, -0.25]);
        e.push([u + 5.5 * B, 'chime', s[1] + 12, 0.004, 0.14, 0.25]);
      }
    },
    more: function (e, B, r) {
      // the pairs: eight to a span, on the four and on the three of each bar
      var D = ['G3+D4 B3+G4 A3+E4 B3+G4 G3+D4 C4+E4 B3+D4 A3+D4',
               'C4+E4 G3+E4 A3+E4 C4+G4 B3+G4 A3+E4 G3+D4 G3+B3',
               'G3+D4 B3+G4 C4+A4 B3+G4 D4+B4 C4+A4 B3+G4 A3+E4',
               'E3+B3 G3+E4 A3+E4 G3+B3 A3+C4 G3+B3 E3+B3 D3+A3',
               'G3+D4 B3+G4 A3+E4 B3+G4 G3+D4 C4+E4 B3+D4 A3+D4',
               'D4+A4 C4+A4 B3+G4 A3+F#4 G3+E4 A3+F#4 A3+D4 D3+A3'];
      var V = [null, null,
               'D5:4 B4:3 C5:4 B4:3 D5:4 E5:3 D5:4 B4:3',
               'B4:4 G4:3 A4:4 B4:3 C5:4 B4:3 G4:4 A4:3',
               'G4:4 B4:3 A4:4 B4:3 D5:4 C5:3 B4:4 A4:3',
               'A4:4 C5:3 B4:4 A4:3 G4:4 A4:3 A4:7'], i, k, w, p, u;
      for (i = 0; i < D.length; i++) {
        w = D[i].split(' ');
        for (k = 0; k < w.length; k++) {
          p = w[k].split('+'); u = (i * 28 + Math.floor(k / 2) * 7 + (k % 2 ? 4 : 0)) * B;
          e.push([loose(u, r), 'keys', note(p[0]), 0.044 * (k % 2 ? 0.8 : 1), 1.2, -0.25]);
          e.push([loose(u + 0.02, r), 'keys', note(p[1]), 0.04 * (k % 2 ? 0.8 : 1), 1.2, 0.25]);
          if (i < 2 && k % 4 === 2) e.push([u + 2 * B, 'glass', note(p[1]) + 12, 0.022, 1.5, k % 8 ? 0.3 : -0.3]);
        }
        if (V[i]) say(e, B, i * 28, V[i], 'lead', 0.026, 0.1);
      }
    } });

  // silk: China. Five notes made as the old books make them, each a fifth above or a fourth below the last (take a
  // third away, add a third), set in the mode that rests on yu: A C D E G. It is written for one stringed thing
  // played alone, as the qin is: single plucked notes left to ring, a slide from one note to the next now and then
  // (the hummed voice), a harmonic far above (the music box). No metre is known for it and it has none here but the
  // breath: a soft low note where each phrase begins.
  piece('silk', { seed: 191, B: 1, level: 1, echo: [1, 0.44, 0.55], bed: [[57, 0.006, 2], [64, 0.003, 3]],
    tune: PYTH, home: 9, strVel: 0.007, strCut: 560,
    prog: [['A2', 'A3 E4'], ['A2', 'A3 E4'], ['D3', 'A3 D4'], ['A2', 'A3 E4'], ['C3', 'G3 C4'], ['G2', 'G3 D4'],
           ['A2', 'A3 E4'], ['E2', 'E3 A3'], ['D3', 'A3 D4'], ['C3', 'G3 C4'], ['G2', 'G3 D4'], ['E2', 'E3 A3']],
    pulse: function (e, i, t, B, b) {
      e.push([t, 'thump', b, 0.04]);
      e.push([t + 4 * B, 'chime', b + 24, 0.004, 0.25, i % 2 ? 0.2 : -0.2]);
    },
    more: function (e, B) {
      var L = ['A3:2 E4 D4 E4:4', 'G4 A4:2 E4 D4:2 C4:2', 'D4:2 A3 C4 D4:4', 'E4 G4 E4:2 D4 C4 A3:2',
               'C4:2 E4 G4 A4:4', 'G4:2 E4 D4 G3:4', 'A3 C4 D4:2 E4 G4 A4:2', 'E4:3 D4 E4:4',
               'D4:2 E4 G4 A4:2 G4:2', 'E4:2 D4 C4 E4:4', 'D4:2 G3 A3 D4:2 C4:2', 'A3:2 C4 D4 E4:4'];
      // a slide: [span, unit, from, to]; a harmonic: [span, note]
      var S = [[1, 4, 55, 57], [3, 5, 60, 57], [5, 4, 57, 55], [7, 4, 62, 64], [9, 4, 62, 60], [11, 4, 62, 64]];
      var H = [[0, 81], [2, 74], [4, 79], [6, 81], [8, 76], [10, 74]], i;
      for (i = 0; i < L.length; i++) say(e, B, i * 8, L[i], 'pluck', 0.036);
      for (i = 0; i < S.length; i++) e.push([(S[i][0] * 8 + S[i][1]) * B, 'hum', S[i][3], 3.5 * B, 0.018, S[i][2], i % 2 ? 0.2 : -0.2]);
      for (i = 0; i < H.length; i++) e.push([(H[i][0] * 8 + 6) * B, 'glass', H[i][1], 0.02, 1.8, i % 2 ? -0.35 : 0.35]);
    } });

  /* -------------------------------------------------------------------- mixes */

  // A mix (2026-11-23, owner, of Endless: "lets have the songs be random for endless. and
  // cycle through and mix together"): tracks played one after another, each for loops times
  // round, in a shuffled order that is drawn again when every one has played (never the
  // same track twice running). Each is mixed into the next: the next comes in while the
  // one playing goes out, over 12 seconds where the two keys share six or seven notes, and
  // over 5 where they share few (horizon's E major against the others' F and D), so two
  // keys that rub are not heard together for long. CMSMusic.play(name) plays a mix as it
  // does a loop; CMSMusic.playing() gives the mix's name, CMSMusic.track() the track.
  // ENDLESS HAS ITS OWN (owner, 2026-11-23: "CAN YOU CHANGE THE MUSIC IN ENDLESS"): it mixed lantern, undertow, horizon
  // and mirror, the tracks of a level, a harder level, Story and the Mirror world, so it sounded like everywhere else.
  // Now the four loops played nowhere else: span, warren, wander and deep (made 2026-11-13 for the journeys, out of the
  // game since). Measured, 30 s each off-line, K-weighted: -32.6 to -33.4 dB against the old four's -32.4 to -32.8,
  // so no level is changed. The old four: put them back here
  //
  // THE ENDLESS MUSIC, ALIVE (owner, 2026-11-23, of four ideas put to him: "CAN IT PLAY A GINGLE COMPLIMENTARY. ALSO DO
  // 1-4"). A mix may also have:
  //   grow: which voices come in at which stage (CMSMusic.grow, 0 to 3; a voice not named always plays, and so do the
  //     drones a loop builds). The game raises the stage as you go and drops it to 0 when you fall: pads alone, then the
  //     low thump, then the bells, then the plucked figures. A layer comes in or goes at its next note.
  //   gap: [shortest, longest] seconds of quiet after a track, which fades out over fadeOut and the next fades in over
  //     fadeIn (mostly quiet). CMSMusic.moment() ends a quiet stretch at once (a claim).
  //   and CMSMusic.region(n): the n-th track is the one wanted, the game's way of giving each part of the world its own
  //     track and so its own key; a track playing is mixed into it at once, a quiet stretch ends on it.
  var MIXES = {
    endless: { tracks: ['span', 'warren', 'wander', 'deep'], loops: 1, near: 12, far: 5,
               grow: { pad: 0, thump: 1, bell: 2, pluck: 3 }, gap: [30, 70], fadeOut: 10, fadeIn: 6 }
  };
  var growLv = 3;       // CMSMusic.grow: the stage (everything until the game says)
  var mixWant = null;   // CMSMusic.region: the track wanted, by index, kept for a mix started later

  function shuffle(a) {
    var i, j, x;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  }

  // the track after the one playing, without taking it
  function mixPeek(mx) {
    var w = mx.want != null ? mx.def.tracks[mx.want % mx.def.tracks.length] : null;
    if (w) return w;   // the part of the world you are in (CMSMusic.region)
    if (!mx.order.length) {
      mx.order = shuffle(mx.def.tracks.slice());
      if (mx.order.length > 1 && mx.order[0] === mx.last) mx.order.push(mx.order.shift());
    }
    return mx.order[0];
  }

  // and taking it
  function mixNext(mx) {
    var n = mixPeek(mx);
    if (n === mx.order[0]) mx.order.shift();
    mx.last = n;
    return n;
  }

  // the notes two loops' keys share, out of seven (KEYS, MODES below)
  function shared(a, b) {
    var ka = keyOf(a), kb = keyOf(b), sa = {}, n = 0, i;
    if (!ka || !kb) return 0;
    for (i = 0; i < 7; i++) sa[(ka.root + MODES[ka.mode][i]) % 12] = 1;
    for (i = 0; i < 7; i++) if (sa[(kb.root + MODES[kb.mode][i]) % 12]) n++;
    return n;
  }

  function mixOverlap(d, a, b) {
    return shared(a, b) >= 6 ? d.near : d.far;
  }

  // fade a loop out over f seconds from context time at (which may be ahead of now)
  function fadeAt(inst, at, f) {
    var ps = [inst.out.gain, inst.outW.gain], i;
    for (i = 0; i < ps.length; i++) {
      ps[i].cancelScheduledValues(at);
      ps[i].setValueAtTime(inst.def.level, at);
      ps[i].linearRampToValueAtTime(0, at + f);
    }
    inst.endAt = at + f + 0.05;
  }

  /* ------------------------------------------------------------------ engine */

  // one engine per AudioContext: master gain, one small reverb, the playing loops
  // out: where the engine plays into (the game's master bus, CMSMusic.use); the context's speakers when not given
  function Engine(ctx, vol, out) {
    var eng = { ctx: ctx, insts: [], cur: null, timer: null, pulse: pulseLv };
    var master = ctx.createGain(), conv = ctx.createConvolver(), wet = ctx.createGain();
    var shelf = ctx.createBiquadFilter();   // gentle treble cut over everything
    master.gain.value = vol * vol;
    conv.buffer = impulse(ctx);
    wet.gain.value = SHELF.wet;
    shelf.type = 'highshelf'; shelf.frequency.value = 1600; shelf.gain.value = SHELF.gain;
    // everything goes through one gentle compressor before the volume, so a loud
    // moment is held down and no track jumps out over another
    // (the browser's compressor makes up its own gain, about 6 dB here: trim takes it off)
    var bus = ctx.createGain(), comp = ctx.createDynamicsCompressor(), trim = ctx.createGain();
    trim.gain.value = 0.32;   // and a further 4 dB down ("still feel loud")
    comp.threshold.value = -26; comp.knee.value = 14; comp.ratio.value = SHELF.ratio;
    comp.attack.value = 0.03; comp.release.value = 0.5;
    // duck: the game dips the music under its big moments (CMSMusic.duck), apart from the volume
    var duck = ctx.createGain();
    // IN THE TUBE, the second take (2026-11-23; owner: "THE TUBE SOUND SUCKS. MAKE ME A GREAT SOUND FOR IT AND HAVE
    // IT THE TUBE SOUND MATCH OUTSIDE SOUND"). The first take shut the music behind a 520 Hz low-pass, rang one
    // 139 Hz comb over it and dropped it 7.5 dB: a boxy buzz, much quieter and duller than outside. Now the music
    // stays the music: two paths after the duck.
    //   the dry path: the music as it reaches you down the bore, a little duller (a low-pass from 20 kHz down to
    //     TUBE.cut, gentle) with the pipe's body in the low mids (TUBE.body dB at TUBE.peak) and drawn back to TUBE.dry;
    //   the pipe: the music through a convolver holding the echo of a long round bore (tubeImpulse below): the wall
    //     across, a few milliseconds off, answering again and again (the pipe's ring, its own two pitches in the two
    //     ears), the far mouths answering later, and a short dense tail that dulls as it dies; high-passed and
    //     low-passed (TUBE.whp, TUBE.wlp) so it is hollow, not boomy or hissing, brought up to TUBE.wet.
    // TUBE.trim then sets the whole so that inside is as loud as outside (measured: every track by _render at k 0 and
    // k 1, K-weighted: each of the twelve within 0.9 dB of itself outside). Open (k 0) the low-pass is at 20 kHz, the body flat, the pipe shut
    // and the dry path at 1: what was there before
    // THE BASS: the second and third takes kept everything under 400 Hz out of the pipe, and the owner heard nothing
    // ("DON'T HEAR ANYTING IN THE TUBE"): our music is nearly all under 400 Hz ('outline', the run's track, nearly all
    // under 150), so it went past the pipe untouched (its 1/3-octave shape moved by 1 dB). Now (the fourth take) the
    // dry path is drawn back over TUBE.split (20 Hz: all of it) and the pipe hears all over TUBE.whp: the deep bass
    // thins, the pipe's two rings colour the rest. The loudness that costs is put back by AS LOUD AS OUTSIDE below
    var tlp = ctx.createBiquadFilter(), tpk = ctx.createBiquadFilter(), tsh = ctx.createBiquadFilter(), tdry = ctx.createGain();
    var tcv = ctx.createConvolver(), thp = ctx.createBiquadFilter(), twl = ctx.createBiquadFilter(), twm = ctx.createBiquadFilter(), twet = ctx.createGain();
    tlp.type = 'lowpass'; tlp.frequency.value = 20000; tlp.Q.value = 0.5;
    tpk.type = 'peaking'; tpk.frequency.value = TUBE.peak; tpk.Q.value = 0.8; tpk.gain.value = 0;
    tsh.type = 'highshelf'; tsh.frequency.value = TUBE.split; tsh.gain.value = 0;
    tcv.normalize = false; tcv.buffer = tubeImpulse(ctx);
    thp.type = 'highpass'; thp.frequency.value = TUBE.whp; thp.Q.value = 0.7;
    twl.type = 'lowpass'; twl.frequency.value = TUBE.wlp; twl.Q.value = 0.6;
    twm.type = 'peaking'; twm.frequency.value = TUBE.mf; twm.Q.value = 0.7; twm.gain.value = TUBE.mg;
    twet.gain.value = 0;
    // AS LOUD AS OUTSIDE, whatever is playing (THE FOURTH TAKE): a pipe strong enough to hear takes a sub-bass track
    // 6 dB down and lifts one whose bass sits on its ring 10 dB, so no one trim holds. The music is metered going in
    // (after the duck) and coming out (tmix, before tagc), each K-weighted as the mix check is (a 4 dB shelf from 1.7
    // kHz, the lows rolled off under 38 Hz), every tick; tagc is the gain that makes the two the same, over about a
    // second and a half, held within TUBE.agc dB (eng.tubeAgc, called from eng.tick)
    var tmix = ctx.createGain(), tagc = ctx.createGain();
    function meter(src) {
      var a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), an = ctx.createAnalyser();
      a.type = 'highshelf'; a.frequency.value = 1681; a.gain.value = 4;
      b.type = 'highpass'; b.frequency.value = 38; b.Q.value = 0.5;
      an.fftSize = 16384; src.connect(a); a.connect(b); b.connect(an);
      return { an: an, buf: new Float32Array(an.fftSize), p: 0 };
    }
    conv.connect(wet); wet.connect(bus); bus.connect(comp); comp.connect(trim); trim.connect(duck);
    duck.connect(tlp); tlp.connect(tpk); tpk.connect(tsh); tsh.connect(tdry); tdry.connect(tmix);
    duck.connect(tcv); tcv.connect(thp); thp.connect(twl); twl.connect(twm); twm.connect(twet); twet.connect(tmix);
    tmix.connect(tagc); tagc.connect(master);
    master.connect(shelf); shelf.connect(out || ctx.destination);
    var mIn = meter(duck), mOut = meter(tmix), tk = 0;
    eng.tubeAgc = function () {
      var now = ctx.currentTime, g, lim = Math.pow(10, TUBE.agc[1] / 20), lo = Math.pow(10, TUBE.agc[0] / 20);
      function pw(m) {
        var s = 0, i, d = m.buf; m.an.getFloatTimeDomainData(d);
        for (i = 0; i < d.length; i++) s += d[i] * d[i];
        s /= d.length; m.p = m.p > 0 ? m.p + TUBE.agcA * (s - m.p) : s;   // agcA 0.5: under a second at 250 ms a tick
      }
      pw(mIn); pw(mOut);
      if (tk <= 0) g = 1;
      else if (mIn.p < 1e-9 || mOut.p < 1e-9) return;   // silence: leave it as it is
      else g = Math.sqrt(mIn.p / mOut.p) * Math.pow(10, TUBE.agcT / 20);   // agcT: the meters read the inside 0.7 dB under what is heard
      g = g > lim ? lim : g < lo ? lo : g;
      if (eng.manual) (eng.agcLog = eng.agcLog || []).push([+now.toFixed(2), mIn.p, mOut.p, +g.toFixed(3)]);   // for checking (_render)
      tagc.gain.cancelScheduledValues(now); tagc.gain.setValueAtTime(tagc.gain.value, now);
      tagc.gain.setTargetAtTime(g, now, 0.4);
    };
    eng.bus = bus; eng.comp = comp; eng.duck = duck;
    eng.master = master; eng.conv = conv; eng.wet = wet;
    // k 0 (open) to 1 (well inside), reached over about tau seconds. The two paths cross on equal power, so a k
    // between (the game's: how far from a mouth you are) is as loud as either end
    eng.setTube = function (k, tau) {
      var now = ctx.currentTime, tc = Math.max(0.01, (tau == null ? 0.25 : tau) / 3), tr;
      k = k > 1 ? 1 : k > 0 ? k : 0;
      tk = k;
      tr = Math.pow(10, TUBE.trim * k / 20);
      [tlp.frequency, tpk.gain, tsh.gain, twet.gain, tdry.gain].forEach(function (p) { p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); });
      tlp.frequency.setTargetAtTime(20000 * Math.pow(TUBE.cut / 20000, k), now, tc);
      tpk.gain.setTargetAtTime(TUBE.body * k, now, tc);
      tsh.gain.setTargetAtTime(10 * Math.log10(1 - (1 - TUBE.dry * TUBE.dry) * k), now, tc);
      tdry.gain.setTargetAtTime(tr, now, tc);
      twet.gain.setTargetAtTime(tr * TUBE.wet * Math.sqrt(k), now, tc);
    };
    if (tubeK > 0) eng.setTube(tubeK, 0);

    // the pulse layer's level, 0..1, reached over about tau seconds, in every loop playing
    // and kept for the next one
    eng.setPulse = function (v, tau) {
      var now = ctx.currentTime, i, g;
      eng.pulse = v;
      for (i = 0; i < eng.insts.length; i++) {
        g = eng.insts[i].pulse && eng.insts[i].pulse.gain;
        if (!g) continue;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.setTargetAtTime(v, now, Math.max(0.02, tau / 3));
      }
    };

    eng.setVolume = function (v) {
      master.gain.setTargetAtTime(v * v, ctx.currentTime, 0.05);
    };

    // fade out everything still sounding (or set to fade later than this would), from now
    function fadeAll(now, fade) {
      var i, inst;
      for (i = 0; i < eng.insts.length; i++) {
        inst = eng.insts[i];
        if (!inst.endAt || inst.endAt > now + fade + 0.1) fadeOut(inst, now, fade);
      }
    }

    eng.play = function (name, fade, only) {
      var def = only ? part(LOOPS[name], only) : LOOPS[name], now = ctx.currentTime;
      eng.mix = null;
      fadeAll(now, fade);
      eng.cur = makeInst(eng, name, def, now + 0.1, fade);
      eng.insts.push(eng.cur);
      eng.tick();
      eng.run();
    };

    // a mix: its tracks one after another in a shuffled order, each mixed into the next
    // (MIXES; the engine's tick starts the next one, see mixOn)
    eng.playMix = function (name, fade) {
      var now = ctx.currentTime, mx = MIXES[name], first;
      eng.mix = { name: name, def: mx, order: [], last: null };
      fadeAll(now, fade);
      eng.mix.want = mixWant;
      first = mixNext(eng.mix);
      eng.cur = makeInst(eng, first, LOOPS[first], now + 0.1, fade);
      eng.cur.mixEnd = eng.cur.t0 + mx.loops * LOOPS[first].len;
      eng.insts.push(eng.cur);
      eng.tick();
      eng.run();
    };

    // the next track of a mix, as its end comes near: it starts its overlap before the
    // one playing ends (longer between tracks that share their notes), the one playing
    // fading out over the same time, so for a while both sound
    function mixOn(now) {
      var mx = eng.mix, c = eng.cur, next, ov, at, inst, d;
      if (!mx) return;
      d = mx.def;
      // a quiet stretch (d.gap): the next track fades in when it is over, or at once after CMSMusic.moment()
      if (!c) {
        if (now + LOOK < mx.wait) return;
        next = mixNext(mx);
        at = Math.max(mx.wait, now + 0.05);
        inst = makeInst(eng, next, LOOPS[next], at, d.fadeIn || 4);
        inst.mixEnd = at + d.loops * LOOPS[next].len;
        eng.insts.push(inst);
        eng.cur = inst;
        if (eng.onMix) eng.onMix(at, next, 0);
        return;
      }
      if (c.endAt || !c.mixEnd) return;
      // its end, with a quiet stretch to follow: it fades out by its end and nothing comes in (mx.go: the part of the
      // world changed, so the track is mixed straight into the one wanted, as below)
      if (d.gap && !mx.go) {
        at = c.mixEnd - d.fadeOut;
        if (now + LOOK < at) return;
        at = Math.max(at, now + 0.05);
        fadeAt(c, at, d.fadeOut);
        mx.wait = at + d.fadeOut + d.gap[0] + Math.random() * (d.gap[1] - d.gap[0]);
        eng.cur = null;
        if (eng.onMix) eng.onMix(at, null, d.fadeOut);
        return;
      }
      mx.go = false;
      next = mixPeek(mx);
      ov = mixOverlap(mx.def, c.name, next);
      at = c.mixEnd - ov;
      if (now + LOOK < at) return;
      mixNext(mx);
      at = Math.max(at, now + 0.05);
      fadeAt(c, at, ov);
      inst = makeInst(eng, next, LOOPS[next], at, ov);
      inst.mixEnd = at + mx.def.loops * LOOPS[next].len;
      eng.insts.push(inst);
      eng.cur = inst;
      if (eng.onMix) eng.onMix(at, next, ov);
    }

    eng.stop = function (fade) {
      eng.mix = null;
      fadeAll(ctx.currentTime, fade);
      eng.cur = null;
    };

    // CMSMusic.region: the track wanted (an index into the mix's tracks). Playing another, it is mixed into it now;
    // in a quiet stretch, the stretch ends on it
    eng.mixTo = function (n) {
      var mx = eng.mix, c = eng.cur, name;
      if (!mx || n == null || mx.want === n) return;
      mx.want = n;
      name = mx.def.tracks[n % mx.def.tracks.length];
      if (c && !c.endAt && c.name !== name) {
        mx.go = true;
        c.mixEnd = ctx.currentTime + mixOverlap(mx.def, c.name, name) + 0.1;
        eng.tick();
      }
    };

    // CMSMusic.moment: a quiet stretch ends now
    eng.moment = function () {
      if (!eng.mix || eng.cur) return false;
      eng.mix.wait = ctx.currentTime;
      eng.tick();
      return true;
    };

    // THE JINGLE (CMSMusic.jingle): a few bell notes, doubled an octave down by a pluck, on the chord the music is on
    // (in a quiet stretch, the key of the track to come), rising through it from C5 and coming home on the key's own
    // note, starting on the music's next beat, a half beat apart. big: the claim's (three notes, an octave and home,
    // a little after the claim's own sound); else two notes and home (a new part of the world). Played into the music's
    // bus, so the Music slider, the duck and the tube have it too
    var jg = null;
    eng.jingle = function (big) {
      var c = eng.cur, mx = eng.mix, name = c ? c.name : mx ? mixPeek(mx) : null, k = name && keyOf(name);
      var now = ctx.currentTime, b, t0, pos, pcs, ns = [], m, fin, st, i, sc;
      if (!k) return false;
      b = k.beat || 0.6; t0 = now + (big ? 1.4 : 0.25);
      if (c && t0 >= c.t0) {
        pos = (t0 - c.t0) % c.def.len;
        if (k.beat) { t0 += (k.beat - pos % k.beat) % k.beat; pos = (t0 - c.t0) % c.def.len; }
        pcs = chordAt(c.def, pos, k).pcs;
      }
      sc = MODES[k.mode];
      if (!pcs || !pcs.length) pcs = [k.root];
      pcs = pcs.slice();
      // a chord of one or two notes (warren's open fifth): filled out to three by the key's own thirds over its lowest
      (function () {
        var d = ((pcs[0] - k.root) % 12 + 12) % 12, deg = sc.indexOf(d), q;
        if (deg < 0) return;
        [2, 4].forEach(function (s) { q = (k.root + sc[(deg + s) % 7]) % 12; if (pcs.length < 3 && pcs.indexOf(q) < 0) pcs.push(q); });
      })();
      for (m = 67; ns.length < 3 && m < 96; m++) if (pcs.indexOf(m % 12) >= 0) ns.push(m);
      if (big) ns.push(ns[0] + 12); else ns = ns.slice(0, 2);
      // home: the key's own note nearest the last; when the last is already home, it is held instead
      fin = null;
      if (ns[ns.length - 1] % 12 === k.root) fin = ns.pop();
      else for (m = ns[ns.length - 1] - 12; m <= ns[ns.length - 1] + 6; m++) if (m % 12 === k.root && (fin == null || Math.abs(m - ns[ns.length - 1]) < Math.abs(fin - ns[ns.length - 1]))) fin = m;
      if (!jg || jg.dry !== eng.bus) jg = guest(eng.bus, eng.conv);
      sweep(jg);
      st = b / 2;
      for (i = 0; i < ns.length; i++) {
        VOICE.bell(jg, t0 + i * st, ns[i], 0.045, 0.45);
        VOICE.pluck(jg, t0 + i * st, ns[i] - 12, 0.022, 0.3);
      }
      VOICE.bell(jg, t0 + ns.length * st, fin, 0.05, 1.2);
      VOICE.pluck(jg, t0 + ns.length * st, fin - 12, 0.024, 0.6);
      return ns.concat([fin]);
    };

    // schedule what falls inside the look-ahead window, and clear away what has finished
    eng.tick = function () {
      var now = ctx.currentTime, horizon = now + LOOK, i, j, inst, def, ev, te, nt;
      mixOn(now);
      eng.tubeAgc();
      for (i = eng.insts.length - 1; i >= 0; i--) {
        inst = eng.insts[i];
        if (inst.endAt && now >= inst.endAt) {
          teardown(inst);
          eng.insts.splice(i, 1);
          continue;
        }
        def = inst.def;
        for (;;) {
          ev = def.events[inst.i];
          te = inst.t0 + inst.cyc * def.len + ev[0];
          if (te >= horizon) break;
          if (te >= now && !CUT[ev[1]] && grown(ev[1])) VOICE[SHELF.swap[ev[1]] || ev[1]](inst, te, ev[2], ev[3], ev[4], ev[5], ev[6]);
          inst.i++;
          if (inst.i >= def.events.length) { inst.i = 0; inst.cyc++; }
        }
        for (j = inst.notes.length - 1; j >= 0; j--) {
          nt = inst.notes[j];
          if (nt.end + 0.1 < now) { cut(nt.nodes); inst.notes.splice(j, 1); }
        }
      }
      if (!eng.insts.length && !eng.mix && eng.timer) { clearInterval(eng.timer); eng.timer = null; }   // (a mix keeps it through a quiet stretch)
    };
    // a mix that grows (MIXES grow, CMSMusic.grow): is this voice in at the stage reached
    function grown(v) {
      var gw = eng.mix && eng.mix.def.grow;
      return !gw || gw[v] == null || gw[v] <= growLv;
    }

    eng.run = function () {
      if (!eng.timer && !eng.manual) eng.timer = setInterval(eng.tick, TICK);
    };

    // how many audio nodes this engine is holding on to right now
    eng.count = function () {
      var n = 4, i, j, inst;
      for (i = 0; i < eng.insts.length; i++) {
        inst = eng.insts[i];
        n += inst.fixed.length;
        for (j = 0; j < inst.notes.length; j++) n += inst.notes[j].nodes.length;
      }
      return n;
    };

    // silence and release everything at once
    eng.kill = function () {
      var i;
      for (i = 0; i < eng.insts.length; i++) teardown(eng.insts[i]);
      eng.insts = []; eng.cur = null;
      if (eng.timer) { clearInterval(eng.timer); eng.timer = null; }
      cut([conv, wet, bus, comp, trim, duck, tlp, tpk, tgn, tdl, tdf, tfb, twet, master, shelf]);
    };

    return eng;
  }

  // generated reverb: about six seconds of decaying noise that gets duller as it fades
  function impulse(ctx) {
    var sr = ctx.sampleRate, n = Math.round(sr * 6), buf = ctx.createBuffer(2, n, sr);
    var ch, i, d, r, y, t, k;
    for (ch = 0; ch < 2; ch++) {
      d = buf.getChannelData(ch); r = rng(101 + ch * 977); y = 0;
      for (i = 0; i < n; i++) {
        t = i / sr;
        k = 0.035 + 0.3 * Math.exp(-t * 2.5);
        y += k * (r() - y);
        d[i] = y * Math.exp(-t * 1.15) * Math.min(1, t / 0.02);
      }
    }
    return buf;
  }

  // THE PIPE (IN THE TUBE, the second take): the echo of a long round bore, TUBE.len seconds. Three parts, each ear
  // its own:
  //   the ring: the wall across the bore answering every TUBE.ring[ch] seconds (about 160 Hz in one ear, 145 in the
  //     other, so it is a hollow body and not one note), each answer a little early or late (TUBE.jit) so it does not
  //     buzz, dying over TUBE.rdec seconds;
  //   the mouths: the two far ends answering, later (TUBE.taps, [seconds, loudness]), each one smeared into a short
  //     ring of its own;
  //   the tail: noise dying over TUBE.tdec seconds, faded in over the first 12 ms.
  // The sum is run through a one-pole low-pass that closes as the echo goes on (the highs die first, as in any pipe)
  // and scaled so that its energy is 1: what goes in comes out as loud
  function tubeImpulse(ctx) {
    var sr = ctx.sampleRate, n = Math.round(sr * TUBE.len), buf = ctx.createBuffer(2, n, sr);
    var ch, i, j, d, r, t, y, e, P, a, at, tp;
    for (ch = 0; ch < 2; ch++) {
      d = buf.getChannelData(ch); r = rng(211 + ch * 613);
      // the ring
      // and the bore's length (THE FOURTH TAKE): the far ends answering every TUBE.ring2[ch] seconds, a slower ring
      // whose harmonics (68 Hz, 62 in the other ear) fall where the music's bass is
      [[TUBE.ring[ch], TUBE.ra, TUBE.rdec], [TUBE.ring2[ch], TUBE.ra2, TUBE.rdec2]].forEach(function (q) {
        P = q[0];
        for (at = P; at < TUBE.len; at += P * (1 + TUBE.jit * r())) {   // (rng gives -1..1)
          i = Math.round(at * sr); if (i >= n) break;
          d[i] += q[1] * Math.exp(-at / q[2]) * (0.8 + 0.2 * r());
        }
      });
      P = TUBE.ring[ch];
      // the mouths, each a short ring of its own
      for (j = 0; j < TUBE.taps.length; j++) {
        tp = TUBE.taps[j];
        for (a = 0; a < 6; a++) {
          i = Math.round((tp[0] * (ch ? 1.06 : 1) + a * P) * sr); if (i >= n) break;
          d[i] += tp[1] * Math.exp(-a / 2);
        }
      }
      // the tail, and the low-pass that closes
      y = 0;
      for (i = 0; i < n; i++) {
        t = i / sr;
        d[i] += TUBE.tail * r() * Math.exp(-t / TUBE.tdec) * Math.min(1, t / 0.012);
        y += (TUBE.lpa + TUBE.lpb * Math.exp(-t * 9)) * (d[i] - y);
        d[i] = y * Math.min(1, (TUBE.len - t) / 0.3);   // faded out at its end, so it never stops short
      }
      for (e = 0, i = 0; i < n; i++) e += d[i] * d[i];
      e = 1 / Math.sqrt(e || 1);
      for (i = 0; i < n; i++) d[i] *= e;
    }
    return buf;
  }

  // for checking only: a loop with just one of its voices ('drone' is whatever build() adds)
  function part(def, only) {
    var ev = def.events.filter(function (e) { return e[1] === only; });
    if (!ev.length) ev = [[0, 'thump', 40, 0]];
    return { len: def.len, level: def.level, echo: def.echo, echoLo: def.echoLo, events: ev,
             build: only === 'drone' ? def.build : null };
  }

  function cut(nodes) {
    var i;
    for (i = 0; i < nodes.length; i++) { try { nodes[i].disconnect(); } catch (_) {} }
  }

  function halt(srcs) {
    var i;
    for (i = 0; i < srcs.length; i++) { try { srcs[i].stop(); } catch (_) {} }
  }

  // one playing loop: its own fade gains, a near and a far (more reverb) input, an echo
  function makeInst(eng, name, def, t0, fade) {
    var c = eng.ctx;
    var inst = { eng: eng, ctx: c, name: name, def: def, t0: t0, i: 0, cyc: 0, endAt: 0,
                 notes: [], fixed: [], srcs: [] };
    var out = c.createGain(), outW = c.createGain();
    var near = c.createGain(), nearW = c.createGain(), far = c.createGain(), farD = c.createGain();
    var echo = c.createGain(), dl = c.createDelay(3), elp = c.createBiquadFilter(), fb = c.createGain();
    var f = Math.max(0.05, fade);
    out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(def.level, t0 + f);
    outW.gain.setValueAtTime(0, t0); outW.gain.linearRampToValueAtTime(def.level, t0 + f);
    nearW.gain.value = 0.5; farD.gain.value = 0.36;
    near.connect(out); near.connect(nearW); nearW.connect(outW);
    far.connect(farD); farD.connect(out); far.connect(outW);
    // (SHELF.send, SHELF.fb: the album's echo, how much goes in and how much of each repeat comes round again)
    echo.gain.value = def.echo[2] * SHELF.send; dl.delayTime.value = def.echo[0]; fb.gain.value = def.echo[1] * SHELF.fb;
    elp.type = 'lowpass'; elp.frequency.value = 1300;
    echo.connect(dl); dl.connect(elp); elp.connect(fb); fb.connect(dl); elp.connect(far);
    out.connect(eng.bus); outW.connect(eng.conv);
    // a dry input with no reverb (the bass), and a quieter way into the echo
    var dry = c.createGain(), echoLo = c.createGain();
    dry.connect(out);
    echoLo.gain.value = def.echoLo == null ? 0.3 : def.echoLo;
    echoLo.connect(echo);
    inst.out = out; inst.outW = outW; inst.near = near; inst.far = far; inst.echo = echo;
    inst.dry = dry; inst.echoLo = echoLo;
    // the pulse: the ticks come in here, and the game sets how much of them is heard
    var pulse = c.createGain();
    pulse.gain.value = eng.pulse == null ? 1 : eng.pulse;
    pulse.connect(near);
    inst.pulse = pulse;
    inst.fixed.push(out, outW, near, nearW, far, farD, echo, dl, elp, fb, dry, echoLo, pulse);
    // the pulse's own delay (2026-11-23, owner: "bells everywhere but make them have some
    // delay"): the bells, a little darker each time, thrown back and forth between the
    // sides on the loop's echo time (def.pecho: [seconds, each repeat, how much goes in];
    // else the echo's time, 0.4, 0.45). It comes after the pulse's level, so when you stand
    // still the bells stop and their echoes ring out.
    var pe = def.pecho || [def.echo[0], 0.4, 0.45];
    var pin = c.createGain(), plp = c.createBiquadFilter(), dA = c.createDelay(3), dB = c.createDelay(3);
    var fA = c.createGain(), fB = c.createGain(), pnA, pnB;
    pin.gain.value = pe[2] * SHELF.send;
    plp.type = 'lowpass'; plp.frequency.value = 2600; plp.Q.value = 0.3;
    dA.delayTime.value = pe[0]; dB.delayTime.value = pe[0];
    fA.gain.value = pe[1] * SHELF.fb; fB.gain.value = pe[1] * SHELF.fb;
    pulse.connect(pin); pin.connect(dA);
    dA.connect(fA); fA.connect(plp); plp.connect(dB); dB.connect(fB); fB.connect(dA);
    inst.fixed.push(pin, plp, dA, dB, fA, fB);
    if (c.createStereoPanner) {
      pnA = c.createStereoPanner(); pnA.pan.value = -0.55;
      pnB = c.createStereoPanner(); pnB.pan.value = 0.55;
      dA.connect(pnA); pnA.connect(near); dB.connect(pnB); pnB.connect(near);
      inst.fixed.push(pnA, pnB);
    } else {
      dA.connect(near); dB.connect(near);
    }
    if (def.build) def.build(inst);
    return inst;
  }

  function fadeOut(inst, now, fade) {
    var ps = [inst.out.gain, inst.outW.gain], f = Math.max(0.05, fade), i, v;
    for (i = 0; i < ps.length; i++) {
      v = now < inst.t0 ? 0 : ps[i].value;
      ps[i].cancelScheduledValues(now);
      ps[i].setValueAtTime(v, now);
      ps[i].linearRampToValueAtTime(0, now + f);
    }
    inst.endAt = now + f + 0.05;
  }

  function teardown(inst) {
    var j;
    halt(inst.srcs);
    for (j = 0; j < inst.notes.length; j++) { halt(inst.notes[j].srcs); cut(inst.notes[j].nodes); }
    cut(inst.fixed);
    inst.notes = []; inst.fixed = []; inst.srcs = [];
  }

  /* --------------------------------------------------------------- conductor */

  // What each loop is in, so the game's own sounds can play along with it (CMSMusic.now).
  // [home note, mode, seconds a beat (null: no pulse), the drones held under it all
  // (the build functions' notes, as pitch classes)]. The chord at any moment is read from
  // the loop's own held notes (harmony), so only the key is written here.
  var MODES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
                dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
                mixolydian: [0, 2, 4, 5, 7, 9, 10],
                // ANCIENT: Archytas's enharmonic genus (two like tetrachords), and the five notes on yu
                // (said twice over, so the tables stay seven long)
                enharmonic: [0, 0.63, 1, 5, 7, 7.63, 8], yu: [0, 3, 5, 7, 10, 0, 3] };
  var KEYS = {
    menu: ['D', 'major', null, []],          wander: ['A', 'minor', 1, []],
    deep: ['D', 'phrygian', 1, [2, 9]],      still: ['E', 'minor', null, [4]],
    span: ['D', 'mixolydian', 0.75, []],     warren: ['E', 'phrygian', 0.9, [4, 11]],
    threshold: ['D', 'major', 1.25, [2, 9]], lantern: ['F', 'major', 0.8, [0]],
    undertow: ['D', 'minor', 0.9, [9, 2]],   horizon: ['E', 'major', 0.75, [11]],
    mirror: ['D', 'dorian', 0.6, [2]],
    // TEN MORE (2026-11-25)
    cistern: ['G', 'minor', 1.1, [7, 2]],    stairwell: ['A', 'dorian', 0.85, [9, 4]],
    clockwork: ['B', 'minor', 0.7, [11]],    vellum: ['G', 'mixolydian', 1, [7, 2]],
    causeway: ['C', 'major', 0.78, [7, 2]],  hollow: ['F#', 'minor', 1.2, [6, 1]],
    lodestar: ['A', 'major', 1.26, [4]],     ember: ['E', 'minor', 0.82, [4, 11]],
    retrace: ['Bb', 'major', 0.95, [5]],     keystone: ['C', 'minor', 1, [10]],
    // ANCIENT (2026-11-25)
    paean: ['E', 'phrygian', 0.9, [4, 11]],  libation: ['E', 'enharmonic', 2.2, [4, 11]],
    ugarit: ['G', 'major', 0.6, [7, 2]],     silk: ['A', 'yu', 1, [9, 4]]
  };

  // a loop's held notes as [start, end, note, low]: pads and strings (length in their 4th
  // place), the bass (5th place), and the low pulse (a beat long); and where its chords
  // change. A chord changes where the bass (else the pulse) moves to another note, or
  // where strings come in with a bass note (a chord over the same bass); with neither,
  // where a pad comes in
  // three seconds or more after the last. Made once, kept.
  function harmony(def) {
    var h = [], ch = [], i, e, d, lowV = null, prev = null, lastPad = -99, j, with2;
    if (def.harm) return def.harm;
    for (i = 0; i < def.events.length; i++) {
      e = def.events[i];
      d = e[1] === 'pad' || e[1] === 'strings' ? e[3] : e[1] === 'bass' ? e[4] : e[1] === 'thump' ? 1 : 0;
      if (d > 0) h.push([e[0], e[0] + d, Math.round(e[2]), e[1] === 'bass' || e[1] === 'thump']);   // (rounded: a piece in an old tuning sits a few cents off)
      if (e[1] === 'bass') lowV = 'bass';
      else if (e[1] === 'thump' && lowV !== 'bass') lowV = 'thump';
    }
    for (i = 0; i < def.events.length; i++) {
      e = def.events[i];
      if (lowV) {
        if (e[1] !== lowV) continue;
        with2 = false;
        for (j = 0; j < def.events.length; j++) {
          if (def.events[j][1] === 'strings' && Math.abs(def.events[j][0] - e[0]) < 0.05) { with2 = true; break; }
        }
        if (e[2] !== prev || with2) ch.push(e[0]);
        prev = e[2];
      }
    }
    if (ch.length < 2) {   // a low voice that never moves (a pedal): the pads mark the chords
      ch = [];
      for (i = 0; i < def.events.length; i++) {
        e = def.events[i];
        if (e[1] !== 'pad') continue;
        if (e[0] - lastPad >= 3) ch.push(e[0]);
        lastPad = e[0];
      }
    }
    def.harm = { h: h, ch: ch };
    return def.harm;
  }

  // the chord at pos seconds into the loop: the pitch classes of every held note that comes
  // in during the span of the chord pos falls in, or still sounds at pos, and the drones;
  // and the lowest's (the bass where there is one)
  function chordAt(def, pos, k) {
    var H = harmony(def), h = H.h, ch = H.ch, L = def.len, pcs = {}, lo = null, loB = null,
        i, q, on, out = [], p, s = null, e = null, st;
    for (i = 0; i < ch.length; i++) if (ch[i] <= pos) s = ch[i];
    if (ch.length) {
      if (s === null) s = ch[ch.length - 1] - L;
      for (i = 0; i < ch.length; i++) if (ch[i] > s + 1e-6) { e = ch[i]; break; }
      if (e === null || e <= s) e = ch[0] + L;
      if (e - s > L) e = s + L;
    }
    for (i = 0; i < h.length; i++) {
      q = h[i];
      on = (pos >= q[0] && pos < q[1]) || (q[1] > L && pos + L < q[1]);
      if (!on && s !== null) {
        st = q[0];
        on = (st >= s && st < e) || (st + L >= s && st + L < e) || (st - L >= s && st - L < e);
      }
      if (!on) continue;
      pcs[q[2] % 12] = 1;
      if (lo === null || q[2] < lo) lo = q[2];
      if (q[3] && (loB === null || q[2] < loB)) loB = q[2];
    }
    for (i = 0; i < k.drones.length; i++) pcs[k.drones[i]] = 1;
    if (lo === null) { pcs[k.root] = 1; pcs[(k.root + 7) % 12] = 1; }
    for (p in pcs) out.push(+p);
    out.sort(function (a, b) { return a - b; });
    return { pcs: out, bass: loB !== null ? loB % 12 : lo !== null ? lo % 12 : k.root };
  }

  function keyOf(name) {
    var k = KEYS[name];
    if (!k) return null;
    if (!k.root && k.root !== 0) {
      // (a home note may be sharp or flat: 'F#', 'Bb')
      KEYS[name] = k = { root: (STEP[k[0].charAt(0)] + (k[0].charAt(1) === '#' ? 1 : k[0].charAt(1) === 'b' ? 11 : 0)) % 12,
                         mode: k[1], beat: k[2], drones: k[3] };
    }
    return k;
  }

  /* ------------------------------------------------------------------- guests */

  // the game's own notes on the loops' instruments (CMSMusic.voice). A guest is a stand-in
  // for a playing loop with the same near and far ways in, but they lead into nodes the game
  // gives (dry: its sound, room: its send into the shared hall), never through the music's
  // volume, so the Sound slider still sets them. No echo. Rung-out notes are let go at the
  // next note played, and a guest is kept for each pair of ways out.
  var guests = [];
  var hall = { buf: null, ctx: null };   // the impulse lent out while no engine plays (CMSMusic.room)

  function guest(dry, room) {
    var c = dry.context, g, i, near, far, farD, nearW, none;
    for (i = 0; i < guests.length; i++) if (guests[i].dry === dry && guests[i].room === room) return guests[i];
    near = c.createGain(); far = c.createGain(); farD = c.createGain(); nearW = c.createGain();
    none = c.createGain(); none.gain.value = 0;
    farD.gain.value = 0.6; nearW.gain.value = 0.5;
    near.connect(dry); far.connect(farD); farD.connect(dry);
    if (room) { near.connect(nearW); nearW.connect(room); far.connect(room); }
    g = { ctx: c, dry: dry, room: room, near: near, far: far, echo: none, echoLo: none, notes: [] };
    guests.push(g);
    return g;
  }

  function sweep(g) {
    var now = g.ctx.currentTime, j, nt;
    for (j = g.notes.length - 1; j >= 0; j--) {
      nt = g.notes[j];
      if (nt.end + 0.1 < now) { cut(nt.nodes); g.notes.splice(j, 1); }
    }
  }

  /* --------------------------------------------------------------------- api */

  var live = null;      // the engine on the real AudioContext
  var given = null;     // a context handed in with use()
  var givenOut = null;  // and the node to play into on it (the game's master bus), or null for its speakers
  var volume = 0.5;
  var wanted = null;
  var pulseLv = 1;      // the pulse layer's level (CMSMusic.pulse)
  var tubeK = 0;        // how far inside a tube the music is heard (CMSMusic.tube), kept for an engine made later
  // the tube's sound (IN THE TUBE, the second take). The dry path: cut, its low-pass well inside (Hz); peak and body,
  // the pipe's body in the low mids (Hz, dB); dry, how much of it is heard inside, over split (Hz; under it, all of
  // it). The pipe (tubeImpulse): len its
  // echo (s); ring, the wall across answering (s, one an ear); jit, how unevenly; rdec, how fast the ring dies (s);
  // taps, the far mouths ([s, loudness]); tail and tdec, the dense echo after (loudness, s); whp and wlp, the band it
  // is heard in (Hz); wet, how much of it. trim (dB at k 1): the whole, so that inside is as loud as outside
  // lpa, lpb: the pipe's own low-pass as it dies (the one-pole's step, late and early): kept open, so the pipe is
  // about as bright as the music and lifts no one band (closed far, at 0.06, it put 5 dB into the low mids and a
  // track's loudness inside swung 9 dB from one track to the next; with it open and the bass kept out of the pipe,
  // each of the twelve is within 0.9 dB of how loud it is outside, deep in and half way).
  // Tuned by numbers (each track rendered off-line at k 0 and k 1, K-weighted, seconds 2 to 10), not by ear
  // THE THIRD TAKE (2026-11-23; owner, after the second: "CAN YOU MAKE OUR MUSIC SOUND LIKE TISN IN A TUBE?"). The
  // second take matched outside so well it hardly sounded like a pipe: its ring was uneven by 4% a bounce, so the
  // pipe's harmonics smeared out over 800 Hz, and they stood 0.5 dB over the gaps between them. Now the ring is even
  // (jit 0.003), louder than the tail (ra 1.6, tail 0.08) and rings longer (rdec 0.12, about 0.8 s to silence), the
  // pipe's own low-pass kept open (lpa 0.7), a hollow hump at mf (mg dB), and over split the music is mostly the
  // pipe's (dry 0.2, wet 1): the pipe's harmonics stand 10 to 12 dB over the gaps (measured: a click through it, 400
  // Hz to 2.5 kHz). Inside is still as loud as outside: every track within about 1 dB, deep in
  // ra: the ring's loudness against the mouths and the tail; mf, mg: the hump on the pipe (Hz, dB)
  // THE FOURTH TAKE (2026-11-23; owner: "DON'T HEAR ANYTING IN THE TUBE"): the pipe takes the bass too (split 20, whp
  // 110, dry 0.12), and a second, slower ring, the bore's length (ring2, ra2, rdec2), puts its harmonics where the
  // bass is. agc: the most the level-match may take off and put on (dB, AS LOUD AS OUTSIDE in Engine); agcA how fast
  // it follows (a share a tick); agcT its aim (dB); trim: where it starts, so the first second in is near.
  // The pipe and the level-match pull against each other: the more it rings, the more the loudness swings with the
  // notes (ra2 1.4, rdec2 0.22 swung up to 7 dB a second, and the match, a second late, chased it). ra2 0.7, rdec2
  // 0.12 and a match within 4 dB: the shape of the music moved 2 to 3.7 dB (was 1 in the third take), each second
  // within 1.5 dB of outside on average
  var TUBE = { cut: 2000, peak: 260, body: 2, dry: 0.12,
               len: 2.6, ring: [0.0062, 0.0069], jit: 0.003, ra: 1.6, rdec: 0.12,
               ring2: [0.0146, 0.0162], ra2: 0.7, rdec2: 0.12,
               // MORE ECHO (owner, 2026-11-23: "MORE EHCO IN THE TUBE"): after the two near answers, the far mouth
               // answers every 120 ms, each a little quieter (the right ear 6% later, so they cross), and the tail
               // dies over 0.6 s, not 0.26; the echo is 2.6 s long, faded out over its last 0.3
               taps: [[0.034, 0.55], [0.067, 0.45], [0.12, 0.62], [0.24, 0.48], [0.36, 0.37], [0.48, 0.29], [0.6, 0.22],
                      [0.72, 0.17], [0.84, 0.13], [0.96, 0.1], [1.08, 0.08], [1.2, 0.06]],
               tail: 0.14, tdec: 0.6, lpa: 0.7, lpb: 0.4, whp: 110, wlp: 4000, mf: 900, mg: 3, wet: 1, split: 20,
               trim: -2, agc: [-4, 4], agcA: 0.5, agcT: -1.8 };   // agcT -0.7 till MORE ECHO, whose long tail read 1.1 dB louder still

  function num(o, k, d) { return o && typeof o[k] === 'number' && o[k] >= 0 ? o[k] : d; }

  function engine() {
    var AC, ctx;
    if (live) return live;
    ctx = given;
    if (!ctx) {
      AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (_) { return null; }
    }
    live = Engine(ctx, volume, ctx === given ? givenOut : null);
    return live;
  }

  window.CMSMusic = {
    list: function () { return ORDER.slice(); },

    play: function (name, opts) {
      var eng;
      if (!LOOPS[name] && !MIXES[name]) return false;
      eng = engine();
      if (!eng) return false;
      if (eng.ctx.state === 'suspended') { try { eng.ctx.resume(); } catch (_) {} }
      if (wanted === name && eng.cur) return true;
      wanted = name;
      if (MIXES[name]) eng.playMix(name, num(opts, 'fade', 2.5));
      else eng.play(name, num(opts, 'fade', 2.5));
      return true;
    },

    // the mixes' names (CMSMusic.play takes them as it takes a loop's)
    mixes: function () { return Object.keys(MIXES); },

    // the loop sounding now: the same as playing() for a loop, the mix's current track for a mix
    track: function () { return live && live.cur && wanted ? live.cur.name : null; },

    // a mix: go into the next track now, as it would at the track's end (for the audio list)
    next: function () {
      var c = live && live.cur, mx = live && live.mix;
      if (!c || !mx || c.endAt) return false;
      c.mixEnd = live.ctx.currentTime + mixOverlap(mx.def, c.name, mixPeek(mx)) + 0.1;
      live.tick();
      return true;
    },

    stop: function (opts) {
      wanted = null;
      if (live) live.stop(num(opts, 'fade', 2));
    },

    setVolume: function (v) {
      v = +v;
      if (!(v >= 0)) v = 0;
      if (v > 1) v = 1;
      volume = v;
      if (live) live.setVolume(v);
    },

    playing: function () { return wanted; },

    // how much of the pulse layer is heard (the ticks; only some loops have them), 0..1,
    // reached over about tau seconds. The game turns it up while you move. Kept across loops.
    pulse: function (v, tau) {
      v = +v;
      if (!(v >= 0)) v = 0;
      if (v > 1) v = 1;
      pulseLv = v;
      if (live) live.setPulse(v, tau == null ? 1 : +tau);
    },

    // THE ENDLESS MUSIC, ALIVE (MIXES): how far a growing mix has grown, 0 to 3 (kept for a mix started later)
    grow: function (n) {
      n = +n; growLv = n > 3 ? 3 : n > 0 ? Math.floor(n) : 0;
      return true;
    },

    // the track a mix wants, by its index (each part of the world its own); null: shuffled again
    region: function (n) {
      mixWant = n == null ? null : Math.abs(Math.floor(+n) || 0);
      if (live && live.mix) { if (mixWant == null) live.mix.want = null; else live.mixTo(mixWant); }
      return true;
    },

    // a moment: a quiet stretch in a mix ends now
    moment: function () { return !!(live && live.moment && live.moment()); },

    // a jingle on the music's chord and beat (big: a claim's; else a smaller one): its notes, or false when nothing
    // could be heard
    jingle: function (big) { return (live && live.jingle && live.mix && live.jingle(!!big)) || false; },

    // one of the loops' instruments, played by the game: name (glass, keys, bell, pluck, ...),
    // into dry and room (AudioNodes; room may be null), at context time t, note m (may be
    // fractional), then the instrument's own arguments (for glass: vel, tau, pan)
    voice: function (name, dry, room, t, m, a, b, c2) {
      var g;
      if (!VOICE[name] || !dry || !dry.context) return false;
      g = guest(dry, room || null);
      sweep(g);
      VOICE[name](g, t, m, a, b, c2);
      return true;
    },

    // the music's hall, for the game's sounds to ring in the same room: the reverb's
    // impulse on this context (the playing engine's own, else one made the same way, kept)
    room: function (ctx) {
      if (live && live.ctx === ctx) return live.conv.buffer;
      if (!hall.buf || hall.ctx !== ctx) { hall.buf = impulse(ctx); hall.ctx = ctx; }
      return hall.buf;
    },

    // dip the music by db decibels at once, hold it hold seconds, and bring it back over
    // about rel seconds (big moments: the bell, the win, the wake)
    duck: function (db, hold, rel) {
      var g, now, lo;
      if (!live || !live.duck) return false;
      g = live.duck.gain; now = live.ctx.currentTime; lo = Math.pow(10, -Math.abs(db || 0) / 20);
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.setTargetAtTime(lo, now, 0.04);
      g.setTargetAtTime(1, now + (hold || 0.4), (rel || 0.5) / 3);
      return true;
    },

    // hear the music as from inside a tube: k 0 (open) to 1, over about tau seconds (the game's tube rides)
    tube: function (k, tau) {
      tubeK = k > 1 ? 1 : k > 0 ? k : 0;
      if (!live || !live.setTube) return false;
      live.setTube(tubeK, tau);
      return true;
    },

    // nodes held: the music's and the guests' notes not yet let go (for checking)
    count: function () {
      var n = live ? live.count() : 0, i;
      for (i = 0; i < guests.length; i++) n += guests[i].notes.length;
      return n;
    },

    // what the music is doing dt seconds from now, for the game's sounds to play along:
    // { name, root (pitch class, C = 0), mode, scale (semitones over the root), minor,
    //   beat (seconds, or null), next (context time of the next beat, or null), t, pos,
    //   chord (pitch classes sounding), bass (its lowest's) }. null when nothing plays.
    now: function (dt) {
      var c = live && live.cur, k, t, pos, ch;
      if (!c || !(k = keyOf(c.name))) return null;
      t = live.ctx.currentTime + (dt || 0);
      pos = t < c.t0 ? 0 : (t - c.t0) % c.def.len;
      ch = chordAt(c.def, pos, k);
      return { name: c.name, root: k.root, mode: k.mode, scale: MODES[k.mode].slice(),
               minor: MODES[k.mode][2] === 3, beat: k.beat,
               next: k.beat ? t + (k.beat - pos % k.beat) % k.beat : null,
               t: t, pos: pos, chord: ch.pcs, bass: ch.bass,
               echo: c.def.echo };   // the loop's echo [seconds, feedback, send], for the game's own
    },

    // hand in an AudioContext to share, and optionally the node to play into on it (the game's
    // master bus, so the music and the game's sounds are limited together). Anything already
    // playing on another one is cut.
    use: function (ctx, out) {
      if (!ctx || (live && live.ctx === ctx)) return;
      if (live) { live.kill(); live = null; wanted = null; }
      given = ctx; givenOut = out || null;
    },

    // for checking only: the tube's settings (TUBE), read and changed by a test before an engine is made
    _tube: TUBE,
    // for checking only: the voices no track plays (CUT), so a test can render a track with and without them
    _cut: CUT,
    // for the album only (album/make_album.cjs): the treble cut over everything, read when an engine is made. The
    // game's is -8 dB, to leave the top to its own sounds; a record has no other sounds to leave it to
    _shelf: SHELF,
    // for checking only: the loops as written (their events, length and level) and what key each is in
    _loops: LOOPS,
    _key: function (name) { var k = keyOf(name); return k ? { root: k.root, scale: MODES[k.mode].slice(), beat: k.beat } : null; },

    // for checking only: render a loop off-line through the same scheduler, at full
    // volume. Resolves with { buffer, counts } where counts is [time, live nodes] pairs.
    _render: function (name, seconds, rate, only) {
      var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      var oc = new OC(2, Math.ceil(seconds * rate), rate);
      var eng = Engine(oc, 1), counts = [], t;
      function at(time) {
        oc.suspend(time).then(function () {
          eng.tick();
          counts.push([time, eng.count()]);
          oc.resume();
        });
      }
      eng.manual = true;
      for (t = 0.5; t < seconds; t += 0.5) at(t);
      if (MIXES[name]) eng.playMix(name, 0.05);
      else eng.play(name, 0.05, only);
      // (a mix also says which track came in when: { buffer, counts, plan: [[time, track], ...] })
      if (MIXES[name]) at.plan = [];
      eng.onMix = at.plan ? function (t2, n, ov) { at.plan.push([+t2.toFixed(2), n, ov]); } : null;
      if (at.plan) at.plan.push([0.1, eng.cur.name]);
      return oc.startRendering().then(function (buffer) {
        return { buffer: buffer, counts: counts, plan: at.plan || null, agc: eng.agcLog || null };
      });
    }
  };
})();
