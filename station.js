/* THE SOUND STATION (2026-11-25; owner: "can we build and sound editing station so we can put the correct levels on
   every sound"). A mixing desk laid over the game's own page: index.html?station (or open sound-station.html).

   Why it is the game's page and not a page of its own: the sounds are made in index.html's script (snd and its tables),
   and he plays from file://, where one page cannot reach into another. So the page loads this file FIRST when asked
   (one line before music.js), and this file

     1. HOLDS THE GAME STILL before any of it is read: its frames never run (requestAnimationFrame), it hears no key,
        mouse or pad, and what it would write to the store goes to a shadow, so his saves are not touched from here.
     2. Lists every sound (ROWS): the 48 snd() one-shots with the things each can be asked for, the beds (wind, water,
        the laser, Orbit's roll), Orbit's own nine, the voice, the music.
     3. PLAYS each through the game's own code and master bus, so what is heard here is what the game plays.
     4. READS each one's loudness: rendered off-line, raw, at Sound 60 (the same reading as test/mixcheck.js: K-weighted,
        the loudest 400 ms), drawn on a lane against its STEP: what repeats, a thing done, an event, the bell, a bed.
     5. MOVES its trim (decibels) and keeps the lot in the store as cms1.gm.mix, which index.html lays over SND_MIX
        (sndMixLoad): heard here at once, and in a game open in another window as it is set.

   Nothing here is a judgement of how a sound should be: the lanes are the mix's own written steps (index.html THE MIX),
   and the ears decide. Levels he settles on are written into SND_MIX by hand afterwards ("Copy levels"). */
(function () {
  'use strict';
  var W = window, D = document;
  if (W.CMS_STATION) return;

  /* ---------- 1. the game held still ---------- */
  var SP = Storage.prototype, realSet = SP.setItem, realGet = SP.getItem, mem = {};
  SP.setItem = function (k, v) { mem[k] = String(v); };
  SP.removeItem = function (k) { mem[k] = null; };
  SP.getItem = function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : realGet.call(this, k); };
  function keep(k, v) { try { realSet.call(W.localStorage, k, v); return realGet.call(W.localStorage, k) === v; } catch (e) { return false; } }
  function kept(k) { try { return realGet.call(W.localStorage, k); } catch (e) { return null; } }
  try { navigator.getGamepads = function () { return []; }; } catch (e) {}
  var RAF = W.requestAnimationFrame.bind(W);
  W.requestAnimationFrame = function () { return 0; };
  var ADD = EventTarget.prototype.addEventListener, DEAF = {};
  ('keydown keyup keypress mousedown mouseup mousemove click dblclick contextmenu wheel pointerdown pointerup pointermove ' +
    'pointercancel touchstart touchmove touchend touchcancel gamepadconnected gamepaddisconnected visibilitychange blur focus ' +
    'pointerlockchange').split(' ').forEach(function (t) { DEAF[t] = 1; });
  EventTarget.prototype.addEventListener = function (t, f, o) { if (DEAF[t]) return; return ADD.call(this, t, f, o); };
  function on(el, t, f, o) { ADD.call(el, t, f, o); }
  W.CMS_STATION = { v: 1 };

  /* ---------- 2. what there is to mix ---------- */
  /* THE STEPS (index.html THE MIX, 2026-11-18): where a sound of each kind sits, read as this page reads it */
  var STEPS = [
    { id: 'rep', name: 'What repeats', note: 'a step, a tick, a drop', lo: -46, hi: -40 },
    { id: 'done', name: 'A thing done', note: 'a mark, a key, a jump, the hook', lo: -39, hi: -35 },
    { id: 'event', name: 'An event', note: 'a face landing, a wall broken, the wake', lo: -34, hi: -30 },
    { id: 'bell', name: 'The bell', note: 'alone on top', lo: -28, hi: -24 },
    { id: 'bed', name: 'A bed', note: 'what runs under it all', lo: -52, hi: -42 },
    { id: 'free', name: 'No step', note: 'by ear alone', lo: null, hi: null }
  ];
  var STEP = {}; STEPS.forEach(function (s) { STEP[s.id] = s; });
  var GROUPS = [['you', 'You'], ['tool', 'Tools'], ['mark', 'Marks and the monolith'], ['door', 'Doors and machines'],
    ['water', 'Water and weather'], ['raven', 'The raven'], ['ball', 'The ball'], ['menu', 'The menu'], ['orbit', 'Orbit'], ['voice', 'The voice'], ['music', 'The music']];
  /* id: its name in SND_MIX. kind: shot (snd), bed (held), oshot / obed (Orbit's), voice, music. vars: what it can be asked for */
  var ROWS = [
    { id: 'step', g: 'you', step: 'rep', name: 'Footstep', note: 'a low thud under a muffled scuff' },
    { id: 'jump', g: 'you', step: 'done', name: 'Jump', note: 'a short rise onto a note of the chord' },
    { id: 'land', g: 'you', step: 'done', name: 'Landing', note: 'a low knock' },
    { id: 'rung', g: 'you', step: 'rep', name: 'Rung', note: 'a hand closing on a ladder rung' },
    { id: 'clack', g: 'you', step: 'done', name: 'Ladder or floor at its stop', note: 'a short hollow knock' },
    { id: 'fall', g: 'you', step: 'event', name: 'The fall', note: 'at the bottom, as the iris shuts. Three to choose from', vars: [['glass, going down', { kind: 'glass' }], ['deep', { kind: 'deep' }], ['air alone', { kind: 'air' }]], pick: 'gm.fallsnd', pickDef: 'FALL' },
    { id: 'lose', g: 'you', step: 'event', name: 'Caught', note: 'a hazard has you. Three to choose from', vars: [['struck', { kind: 'struck' }], ['held', { kind: 'held' }], ['a hush', { kind: 'hush' }]], pick: 'gm.losesnd', pickDef: 'LOSE' },

    { id: 'hookOut', g: 'tool', step: 'done', name: 'Hook thrown', note: 'a zip of thread paid out', vars: [['a short throw', 0.15], ['a throw', 0.3], ['a long throw', 0.5]], v0: 1 },
    { id: 'hookOn', g: 'tool', step: 'done', name: 'Hook caught', note: 'ring on ring, a thump, the twang', vars: [['a short thread', 1.5], ['a long thread', 6]] },
    { id: 'hookLet', g: 'tool', step: 'done', name: 'Hook let go', note: 'the thread slackens' },
    { id: 'hookIn', g: 'tool', step: 'done', name: 'Hook back in the hand', note: '' },
    { id: 'hookTick', g: 'tool', step: 'rep', name: 'Reel ratchet', note: 'one tick of the reel' },
    { id: 'brkTap', g: 'tool', step: 'done', name: 'Wall hit, not broken', note: 'a dry knock, cracks running on' },
    { id: 'brk', g: 'tool', step: 'event', name: 'Wall broken', note: 'a crack, a thump, the rubble' },
    { id: 'brkKick', g: 'tool', step: 'done', name: 'Rubble kicked', note: 'a short scrape and a knock' },
    { id: 'chgBand', g: 'tool', step: 'rep', name: 'Charge door', note: 'its bands lighting as the beam fills it: all five are played. Three to choose from', vars: [['a hum, rising', { kind: 'hum', n: 3 }], ['glass, up the chord', { kind: 'glass', n: 3 }], ['a relay', { kind: 'tick', n: 3 }]], pick: 'gm.chgsnd', pickDef: 'CHG', run: 5, gap: 0.4 },
    { id: 'laser', g: 'tool', step: 'done', kind: 'bed', name: 'The laser', note: 'the beam burning, the kind picked on the laser page' },

    { id: 'mark', g: 'mark', step: 'done', name: 'Mark', note: 'a note of the marks\' tune on the music box', vars: [['a note', { f: 880 }], ['with the glint', { f: 1318, dia: 1 }], ['the last, held', { f: 880, last: 1 }]] },
    { id: 'tally', g: 'mark', step: 'rep', name: 'Tally', note: 'a ring counted, back at a sleeping monolith', vars: [['', { f: 880 }]] },
    { id: 'key', g: 'mark', step: 'done', name: 'Key', note: 'three notes up the chord. Also many machines\' "given"' },
    { id: 'wake', g: 'mark', step: 'event', name: 'The wake', note: 'a breath drawn in as the rings fly to the rim', vars: [['', { d: 1.2, root: 220 }]] },
    { id: 'goal', g: 'mark', step: 'bell', name: 'The bell', note: 'the monolith opened, in its hall', secs: 9 },
    { id: 'win', g: 'mark', step: 'event', name: 'The finish', note: 'the tune at the finish', secs: 6 },
    { id: 'full', g: 'mark', step: 'event', name: 'The seal', note: 'a building claimed in full' },
    { id: 'span', g: 'mark', step: 'done', name: 'Bridge drawn', note: 'one note for each bridge of a region', vars: [['the first', 0], ['the fifth', 4]], span: 1 },
    { id: 'mumWake', g: 'mark', step: 'event', name: 'The mother monolith wakes', note: 'a low note climbing an octave', secs: 6 },

    { id: 'pad', g: 'door', step: 'done', name: 'Pad', note: 'a pad, a port, most machines\' "taken". Three to choose from', vars: [['pressed, with a note', { kind: 'press' }], ['a soft rise', { kind: 'rise' }], ['a plate, no note', { kind: 'click' }]], pick: 'gm.padsnd', pickDef: 'PAD' },
    { id: 'gate', g: 'door', step: 'done', name: 'Gate', note: 'a gate, bars, a door, the monolith switched on, most machines waking. Three to choose from', vars: [['stone', { kind: 'stone' }], ['bars', { kind: 'bars' }], ['a low door', { kind: 'low' }]], pick: 'gm.gatesnd', pickDef: 'GATE' },
    { id: 'locked', g: 'door', step: 'done', name: 'The no', note: 'not able, cannot do this. Three to choose from', vars: [['two notes down', { kind: 'two' }], ['a shake', { kind: 'shake' }], ['a dull stop', { kind: 'dull' }]], pick: 'gm.nosnd', pickDef: 'NO' },
    { id: 'unlock', g: 'door', step: 'done', name: 'Lock lets go', note: 'the TV gone, the way open. Three to choose from', vars: [['two notes up', { kind: 'glass' }], ['the bolt drawn', { kind: 'bolt' }], ['a spring', { kind: 'spring' }]], pick: 'gm.unlsnd', pickDef: 'UNL' },
    { id: 'thud', g: 'door', step: 'event', name: 'A face lands', note: 'the unfold, a heavy thing set down', vars: [['hard', { v: 1 }], ['softer', { v: 0.5 }]] },
    { id: 'sockIn', g: 'door', step: 'event', name: 'Socket: the sphere seats', note: 'a clunk and three tumblers' },
    { id: 'sockOpen', g: 'door', step: 'event', name: 'Socket: the door parts', note: 'a low roll and a run of notes' },
    { id: 'tvOn', g: 'door', step: 'event', name: 'The TV comes on', note: 'clunk, whine, static' },
    { id: 'lightsOut', g: 'door', step: 'done', name: 'The lights go out', note: 'the TV puts out the light of the room. Three to choose from', vars: [['a breaker', { kind: 'switch' }], ['the light draining', { kind: 'sag' }], ['a note going out', { kind: 'glass' }]], pick: 'gm.loutsnd', pickDef: 'LOUT' },

    { id: 'rain', g: 'water', step: 'rep', name: 'Rain drop', note: 'a drop of water landing, no note (it sang a melody until 2026-11-25)', vars: [['a low note', { k: 0 }], ['a higher one', { k: 3 }]] },
    { id: 'splash', g: 'water', step: 'done', name: 'Splash', note: 'the surface broken', vars: [['', undefined], ['heavy', { hv: 1 }]] },
    { id: 'drip', g: 'water', step: 'rep', name: 'Drip', note: 'a drop in the building', vars: [['a drop', undefined], ['a small one', { w: 1 }], ['stood still', { n: 2 }]] },
    { id: 'wind', g: 'water', step: 'bed', kind: 'bed', name: 'Wind', note: 'the air of a long fall and of a flight on the hook, held at two thirds. Three to choose from', vars: [['soft air', { kind: 'soft' }], ['hollow', { kind: 'hollow' }], ['low', { kind: 'low' }]], pick: 'gm.windsnd', pickDef: 'WIND' },
    { id: 'water', g: 'water', step: 'bed', kind: 'bed', name: 'The rill', note: 'running water, at its nearest. Three to choose from', vars: [['a trickle', { kind: 'trickle' }], ['a brook', { kind: 'brook' }], ['a far hush', { kind: 'hush' }]], pick: 'gm.rillsnd', pickDef: 'RILL' },

    { id: 'wing', g: 'raven', step: 'rep', name: 'Wing beat', note: 'air pushed', vars: [['a stroke', 0], ['hovering', 1]] },
    { id: 'ravLand', g: 'raven', step: 'done', name: 'Raven lands', note: 'feet and wings' },
    { id: 'ravCaw', g: 'raven', step: 'done', name: 'Croak', note: 'a deep kraa', vars: [['one', { n: 1 }], ['two', { n: 2 }], ['three', { n: 3 }]] },
    { id: 'ravTok', g: 'raven', step: 'done', name: 'Tok', note: 'knocking notes' },
    { id: 'ravClack', g: 'raven', step: 'rep', name: 'Beak clack', note: '' },
    { id: 'ravRuffle', g: 'raven', step: 'done', name: 'Ruffle', note: 'feathers shaken' },

    { id: 'shrBoost', g: 'ball', step: 'done', name: 'Boost', note: 'a breath of air rising' },
    { id: 'shrWarp', g: 'ball', step: 'event', name: 'Warp home', note: 'three glass notes and air under the glide', vars: [['', { d: 3.2 }]], secs: 5 },
    { id: 'shrRing', g: 'ball', step: 'done', name: 'Ring on the rim', note: 'a glass note and a knock', vars: [['tipped over', undefined], ['stood up again', { up: 1 }]] },

    { id: 'move', g: 'menu', step: 'rep', name: 'Menu: move', note: 'the cursor going to another line' },
    { id: 'select', g: 'menu', step: 'rep', name: 'Menu: choose', note: 'a small rise' },
    { id: 'back', g: 'menu', step: 'rep', name: 'Menu: back', note: 'a small fall' },

    { id: 'o_jump', g: 'orbit', step: 'done', kind: 'oshot', o: 'jump', name: 'Orbit: hop', note: 'a quick rising chirp' },
    { id: 'o_land', g: 'orbit', step: 'done', kind: 'oshot', o: 'land', name: 'Orbit: landing', note: 'a low thump' },
    { id: 'o_mark', g: 'orbit', step: 'done', kind: 'oshot', o: 'mark', name: 'Orbit: mark', note: 'a clear ping, higher along a chain', vars: [['the first', { chain: 0 }], ['the sixth of a chain', { chain: 5 }]] },
    { id: 'o_hoop', g: 'orbit', step: 'done', kind: 'oshot', o: 'hoop', name: 'Orbit: hoop', note: 'two pings a fourth apart', vars: [['', { chain: 0 }]] },
    { id: 'o_ring', g: 'orbit', step: 'event', kind: 'oshot', o: 'ring', name: 'Orbit: the ring made again', note: 'three notes rising' },
    { id: 'o_portal', g: 'orbit', step: 'event', kind: 'oshot', o: 'portal', name: 'Orbit: portal', note: 'noise sweeping up, a tone falling' },
    { id: 'o_hit', g: 'orbit', step: 'event', kind: 'oshot', o: 'hit', name: 'Orbit: the ring lost', note: 'a burst and a square tone falling' },
    { id: 'o_end', g: 'orbit', step: 'event', kind: 'oshot', o: 'end', name: 'Orbit: the run over', note: 'a lower, longer fall' },
    { id: 'o_miss', g: 'orbit', step: 'done', kind: 'oshot', o: 'miss', name: 'Orbit: chain let go', note: 'a dull knock' },
    { id: 'o_roll', g: 'orbit', step: 'free', kind: 'obed', name: 'Orbit: the roll', note: 'the ball on the floor, with its pulse', vars: [['setting off', 0.25], ['at the cap', 1]], v0: 1 },

    { id: 'voice', g: 'voice', step: 'free', kind: 'voice', name: 'The old tongue', note: 'walls and points read aloud. It plays outside the master bus, and cannot go over full' },
    { id: 'music', g: 'music', step: 'free', kind: 'music', name: 'The music', note: 'every track, as one. The lanes\' dotted line is this' }
  ];
  var BY = {}; ROWS.forEach(function (r, i) { r.i = i; r.kind = r.kind || 'shot'; r.vars = r.vars || [['', undefined]]; r.vi = r.v0 || 0; r.step0 = r.step; BY[r.id] = r; });

  /* ---------- 3. the engine ---------- */
  var A, MX, SND, GM, MU, SD, S = { vol: 60, mvol: 50, track: '', group: 'place', repeat: false, sel: 0 };
  var SR = 44100, MUS_FULL = -30.3;/* a track at full Music volume (THE MIX: -30.0 to -30.6); read anew by "Read the music" */
  var held = {}, voiceEl = null;
  function db(x) { return x > 0 ? 10 * Math.log10(x) : -200; }
  function lin(d) { return Math.pow(10, d / 20); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function voxUp() { return MX.voxUp ? MX.voxUp() : 1; }/* the voice is outside the bus: the game lifts her by what the bus has been raised since her level was set (index.html sndVox) */
  function trimOf(id) { var d = MX.MIX[id]; return typeof d === 'number' ? d : 0; }
  function ownOf(id) { var d = MX.MIX0[id]; return typeof d === 'number' ? d : 0; }
  function vol01() { var O = GM.opt; return Math.max(0, Math.min(1, (O.vol == null ? 60 : O.vol) / 100)); }
  function pickOf(r) { var k = kept('cms1.' + r.pick), D = MX[r.pickDef]; return k && D && D.kinds[k] ? k : D ? D.kind : null; }
  function varX(r) { var x = r.vars[r.vi][1]; return x && typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x; }

  /* the live context, on the game's bus, with a tap for the meter */
  var tapN = null;
  function ctx() {
    var c = SND.ctx;
    if (!c) { try { c = SND.ctx = new (W.AudioContext || W.webkitAudioContext)(); } catch (e) { return null; } }
    if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
    if (!tapN || tapN.c !== c) {
      try { MX.out(c); var an = c.createAnalyser(), z = c.createGain(); an.fftSize = 32768; an.smoothingTimeConstant = 0; z.gain.value = 0;
        SND.out.clip.connect(an); an.connect(z); z.connect(c.destination); tapN = { c: c, an: an, buf: new Float32Array(an.fftSize) }; } catch (e) { tapN = null; }
    }
    return c;
  }
  /* one sound, into whatever context SND.ctx is (the live one, or an off-line one while it is read) */
  function fire(r, n) {
    var x = varX(r), c; if (n != null && x && typeof x === 'object') x.n = n;/* a run (the charge door's bands): which of them */
    if (r.kind === 'shot') { if (r.span) { SND.span = x | 0; x = undefined; } A.snd(r.id, x); }
    else if (r.kind === 'oshot') { c = SND.ctx; if (c && SD) SD.shot({ c: c, out: MX.out(c), V: vol01() * lin(trimOf(r.id)) }, r.o, x || { chain: 0 }); }
  }
  /* a bed, steered each step as the game steers it */
  var HOLD = {
    wind: function (st, c, dt, r) { MX.wind(0.67, (varX(r) || {}).kind); },
    water: function (st, c, dt, r) { A.sndWater(1, 0, (varX(r) || {}).kind); },
    laser: function (st, c) {
      var v = vol01() * MX.LZ.weld.vol * lin(trimOf('laser')), RM = MX.room(c);
      if (!st.h) st.h = W.CMSLaser.start(c, MX.out(c), MX.weldKind(), v, RM && MX.LZ.weld.room > 0 ? { node: RM.i, share: MX.LZ.weld.room } : null);
      else if (st.h.vol !== undefined && Math.abs(st.v - v) > 1e-6) { st.h.vol = v * (st.h.k && st.h.k.gain || 1); try { st.h.m.gain.setTargetAtTime(st.h.vol, c.currentTime, 0.05); } catch (e) {} }
      st.v = v; try { st.h.tick(); } catch (e) {}
    },
    o_roll: function (st, c, dt, r) {
      var T = W.CMSOrbit.T, k = +varX(r) || 1;
      SD.roll({ c: c, out: MX.out(c), V: vol01() * lin(trimOf('o_roll')) }, { v: T.launch + (T.cap - T.launch) * k, w: 0, over: false }, dt);
    }
  };
  var DROP = {
    wind: function () { try { MX.wind(0); } catch (e) {} },
    water: function () { try { A.sndWater(0, 0); } catch (e) {} },
    laser: function (st) { try { if (st.h) st.h.stop(); } catch (e) {} },
    o_roll: function () { try { SD.quiet(); } catch (e) {} }
  };

  /* READ OFF-LINE: the game's sound tables put on an off-line context for the length of one call, then put back */
  var CACHE = ['hall', 'room', 'soft', 'echo', 'nz', 'nzL', 'wind', 'water', 'mus', 'wT', 'wl', 'aT', 'al'];
  function swapIn(oc, box) {
    box.live = { ctx: SND.ctx, vol: GM.opt.vol, sound: GM.opt.sound, on: GM.on, now: MU && MU.now, duck: MU && MU.duck, rnd: Math.random, span: SND.span };
    CACHE.forEach(function (k) { box.live[k] = SND[k]; SND[k] = box.off[k] == null ? null : box.off[k]; });
    SND.ctx = oc; GM.opt.vol = 60; GM.opt.sound = true; GM.on = true;
    if (MU) { MU.now = function () { return null; }; MU.duck = function () {}; }/* no music: the bell's own G, as mixcheck reads */
    var s = box.seed || 20261125; Math.random = function () { s = (s * 16807) % 2147483647; box.seed = s; return s / 2147483647; };
  }
  function swapOut(box) {
    var L = box.live; CACHE.forEach(function (k) { box.off[k] = SND[k]; SND[k] = L[k]; });
    SND.ctx = L.ctx; GM.opt.vol = L.vol; GM.opt.sound = L.sound; GM.on = L.on; SND.span = L.span; Math.random = L.rnd;
    if (MU) { MU.now = L.now; MU.duck = L.duck; }
  }
  function offline(secs) {
    var OC = W.OfflineAudioContext || W.webkitOfflineAudioContext, oc = new OC(2, Math.ceil(secs * SR), SR);
    oc.resume = function () { return Promise.resolve(); };/* snd() asks a suspended context to resume: not this one, yet */
    return oc;
  }
  function render(r) {
    var bed = r.kind === 'bed' || r.kind === 'obed', secs = r.secs || (bed ? 3 : 4), oc = offline(secs), box = { off: {} }, st = {}, t;
    function go(dt) { swapIn(oc, box); try { if (bed) HOLD[r.id](st, oc, dt, r); else fire(r); } finally { swapOut(box); } }
    if (bed) for (t = 0.1; t < secs - 0.05; t += 0.1) (function (tt) { oc.suspend(tt).then(function () { go(0.1); OfflineAudioContext.prototype.resume.call(oc); }); })(t);
    go(0.1);
    return oc.startRendering();
  }

  /* LOUDNESS, as BS.1770 weights it: a shelf up from 1.7 kHz, the lows rolled off under 38 Hz, then the loudest 400 ms */
  function kcoef(sr) {
    var f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196, K = Math.tan(Math.PI * f0 / sr), Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K;
    var s = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
    f0 = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan(Math.PI * f0 / sr); a0 = 1 + K / Q + K * K;
    return [s, [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]];
  }
  var KC = {};
  function energies(chans, sr, hop) {/* the K-weighted mean square of every hop, the channels summed; and the plain peak */
    var kc = KC[sr] || (KC[sr] = kcoef(sr)), a = kc[0], b = kc[1], n = chans[0].length, nb = Math.floor(n / hop), he = new Float64Array(nb), pk = 0, c, i;
    for (c = 0; c < chans.length; c++) {
      var d = chans[c], x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, w1 = 0, w2 = 0, x, y, w, q, lim = nb * hop;
      for (i = 0; i < n; i++) {
        x = d[i]; q = x < 0 ? -x : x; if (q > pk) pk = q;
        y = a[0] * x + a[1] * x1 + a[2] * x2 - a[3] * y1 - a[4] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y;
        w = b[0] * y + b[1] * u1 + b[2] * u2 - b[3] * w1 - b[4] * w2; u2 = u1; u1 = y; w2 = w1; w1 = w;
        if (i < lim) he[(i / hop) | 0] += w * w;
      }
    }
    for (i = 0; i < nb; i++) he[i] /= hop;
    return { he: he, pk: pk };
  }
  function loud(buf) {
    var ch = [], c, i, sr = buf.sampleRate; for (c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c));
    var E = energies(ch, sr, Math.round(0.1 * sr)), he = E.he, mom = -200, ms = [], v;
    for (i = 0; i + 4 <= he.length; i++) { v = (he[i] + he[i + 1] + he[i + 2] + he[i + 3]) / 4; ms.push(v); v = -0.691 + db(v); if (v > mom) mom = v; }
    /* the whole of it, gated (a track's "integrated"): blocks over -70, then those within 10 of their mean */
    var g1 = ms.filter(function (q) { return -0.691 + db(q) > -70; }), mean = function (a) { return a.reduce(function (p, q) { return p + q; }, 0) / Math.max(1, a.length); };
    var thr = -0.691 + db(mean(g1)) - 10, I = -0.691 + db(mean(g1.filter(function (q) { return -0.691 + db(q) > thr; })));
    var hi = 0, tot = 0, al = Math.exp(-2 * Math.PI * 2000 / sr), lpv, d0, env = [];
    for (c = 0; c < ch.length; c++) { d0 = ch[c]; lpv = 0; for (i = 0; i < d0.length; i++) { lpv = lpv * al + (1 - al) * d0[i]; v = d0[i] - lpv; hi += v * v; tot += d0[i] * d0[i]; } }
    for (i = 0; i + 2 <= he.length; i += 2) env.push(Math.round(-0.691 + db((he[i] + he[i + 1]) / 2)));
    return { mom: mom, I: I, pk: 20 * Math.log10(E.pk || 1e-10), hi: db(hi / (tot || 1e-20)), env: env, ear: earOf(ch, sr) };
  }
  /* TO THE EAR (2026-11-25, the sound engineer's pass; test/rigs/mixrig.cjs). The reading above is the loudest 400 ms.
     A knock is over in 50: the 400 ms spread it across time it does not fill, so it read 6 dB under what it is beside
     a held note. Twenty-six sounds had been set level with the music by that reading and ran 6 dB apart to the ear,
     the footstep on top and the finish's tune at the bottom. ear: the loudest 100 ms (a 10 ms hop), nearer to how
     long the ear gathers a sound. Drawn on the lane as the short bar, said under the reading */
  function earOf(ch, sr) { var he = energies(ch, sr, Math.round(0.01 * sr)).he, s = 0, m = 0, i; for (i = 0; i < he.length; i++) { s += he[i]; if (i >= 10) s -= he[i - 10]; if (i >= 9 && s > m) m = s; } return -0.691 + db(m / 10); }

  /* what is read of each row: m.loud (the mix's scale), m.pk, at the trim it had (m.at) */
  var MEAS = {}, queue = [], busy = false;
  function measure(r) { if (r.kind === 'voice' || r.kind === 'music') return; if (queue.indexOf(r) < 0) queue.push(r); pump(); }
  function pump() {
    if (busy || !queue.length) return; busy = true; var r = queue.shift(), key = r.id + '/' + r.vi, at = trimOf(r.id);
    var done = function (m) { MEAS[key] = m; busy = false; paintRow(r); status(); setTimeout(pump, 0); };
    try { render(r).then(function (b) { var L = loud(b); done({ loud: L.mom, pk: L.pk, ear: L.ear, at: at }); }, function (e) { done({ err: String(e && e.message || e), at: at }); }); }
    catch (e) { done({ err: String(e && e.message || e), at: at }); }
  }
  function meas(r) { return MEAS[r.id + '/' + r.vi] || null; }
  /* where it reads now: the last reading moved by what the trim has moved since (a trim is a plain gain) */
  function loudNow(r) {
    if (r.kind === 'music') return musLine();
    if (r.kind === 'voice') { var v = MEAS.voice; return v && v.file != null ? v.file + 20 * Math.log10(Math.min(1, 0.6 * lin(trimOf('voice')) * voxUp())) - MX.BUS.gain - (MX.busUp ? MX.busUp() : 0)/* the bus lifts everything else by its gain and the limiter's own make-up (15.1 dB in all); it was 12 here, and the voice's bar stood 3.1 dB too high */ : null; }
    var m = meas(r); return m && m.loud != null && m.loud > -150 ? m.loud + (trimOf(r.id) - m.at) : null;
  }
  function earNow(r) { var m = meas(r); return m && m.ear != null && m.ear > -150 ? m.ear + (trimOf(r.id) - m.at) : null; }
  /* SPREAD THE LINE (the same pass). The sounds that read level with the music (within LINE dB of its line, by the 400 ms
     reading: where he had put them) are put on steps over it by the ear's reading: what repeats UP.rep over the music, a
     thing done UP.done, an event UP.event. Only those: a sound he set apart from the line (the water, the menu, the raven,
     Orbit's, the bell, a face landing) is not touched. It moves the trims as a hand would, so Back to the game's own
     undoes it and Save to the game keeps it. A try for his ears, not a judgement */
  var LINE = 1.5, UP = { rep: 3, done: 5, event: 7 };
  function onLine(r) { var l = loudNow(r); return (r.kind === 'shot' || r.kind === 'bed') && UP[r.step] != null && l != null && earNow(r) != null && Math.abs(l - musLine()) <= LINE; }
  function spread() { var n = 0, mu = musLine(); ROWS.filter(onLine).forEach(function (r) { var t = trimOf(r.id); setTrim(r, t + (mu + UP[r.step] - earNow(r)), true); if (trimOf(r.id) !== t) n++; }); return n; }
  /* ONE AGAINST THE OTHER (owner, 2026-11-25: "feel free to update the sound station to help us make choices and
     adjustments"). Compare: every level goes to the game's own while what was here is held, and comes back on the next
     press, so the same sound (or the game, open at this address) is heard both ways. A fader moved by hand while the
     game's own is heard ends the compare: what is here then is what he made of it */
  var AB = null;
  function ab() {
    if (AB) { var t = AB; AB = null; ROWS.forEach(function (x) { if (t[x.id] != null && trimOf(x.id) !== t[x.id]) setTrim(x, t[x.id], true); }); return 'mine'; }
    if (!Object.keys(changed()).length) return null;
    AB = whole(); ROWS.forEach(function (x) { if (trimOf(x.id) !== ownOf(x.id)) setTrim(x, ownOf(x.id), true); }); return 'own';
  }
  function musLine() { return (MEAS.music && MEAS.music.full != null ? MEAS.music.full : MUS_FULL) - 12.04 + trimOf('music'); }/* Music 50: a quarter, 12 dB under full */

  /* ---------- 4. the levels, kept ---------- */
  var PREF = 'cms1.station', THEME = 'cms1.sounddemo.theme', saveT = 0, savedOk = true;
  function changed() { var o = {}, k; for (k in MX.MIX) if (MX.MIX[k] !== ownOf(k)) o[k] = MX.MIX[k]; for (k in MX.MIX0) if (!(k in MX.MIX)) o[k] = 0; return o; }
  /* THE LEVELS FILE (owner, 2026-11-25: "lets contect all to in game so its a direct edit. have a save option"). Two places a level lives now. HERE, at this address, as it is moved (the browser's store: the whole table, so a game open at this address plays it at once), and IN THE GAME (app/mix.js, written by Save to the game: every address after a reload). file: the save of mix.js this table was set over, so a game that has loaded a newer save does not take an older table from here */
  var FILE = W.CMS_MIX && W.CMS_MIX.saved || null, FH = null;
  function whole() { var o = {}; Object.keys(MX.MIX).sort().forEach(function (k) { if (typeof MX.MIX[k] === 'number') o[k] = MX.MIX[k]; }); for (var k in MX.MIX0) if (!(k in o)) o[k] = 0; return o; }
  function storeText() { var o = { v: 1, mix: whole() }; if (FILE) o.file = FILE; return JSON.stringify(o); }
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { savedOk = keep(MX.key, storeText()); status(); }, 120); }
  function fileText(stamp) { var pk = {}; ROWS.forEach(function (r) { if (r.pick) { var p = pickOf(r); if (p) pk[r.pickDef] = p; } });
    return '/* LAB\u2022RYNTH: every sound\'s level (decibels of trim) and the kind picked where a sound has kinds.\n   Written by the sound station\'s "Save to the game" (app/sound-station.html). The game loads this file at every\n   address it is opened at, so what is saved here is what plays. Do not edit by hand while the station is open. */\n' + 'window.CMS_MIX = ' + JSON.stringify({ v: 1, saved: stamp, mix: whole(), pick: pk }, null, 1) + ';\n'; }
  function idb(put) { return new Promise(function (res) { try { var q = indexedDB.open('cms-station', 1); q.onupgradeneeded = function () { q.result.createObjectStore('h'); }; q.onerror = function () { res(null); };
    q.onsuccess = function () { try { var tx = q.result.transaction('h', put ? 'readwrite' : 'readonly'), st = tx.objectStore('h'), g = put ? st.put(put, 'mix') : st.get('mix'); g.onsuccess = function () { res(put || g.result || null); }; g.onerror = function () { res(null); }; } catch (e) { res(null); } }; } catch (e) { res(null); } }); }
  function saved(stamp, how) {/* what is saved is the game's own now: the brackets, Back to the game's own, the count of levels moved */ var k; FILE = stamp; for (k in MX.MIX0) delete MX.MIX0[k]; var w = whole(); for (k in w) MX.MIX0[k] = w[k];
    ROWS.forEach(function (r) { if (r.pick && MX[r.pickDef]) { var p = pickOf(r); if (p) MX[r.pickDef].kind = p; } }); clearTimeout(saveT); savedOk = keep(MX.key, storeText()); ROWS.forEach(paintRow); status(); say(how); }
  function download(txt, stamp, how) { try { var a = D.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' })); a.download = 'mix.js'; D.body.appendChild(a); a.click(); a.remove(); saved(stamp, how || 'This browser cannot write the file itself: mix.js was downloaded. Put it in the game\'s app folder, over the one there.'); } catch (e) { say('Could not save. Use Copy levels and give them to Claude.'); } }
  function saveFile() { var stamp = new Date().toISOString(), txt = fileText(stamp); if (!W.showSaveFilePicker) { download(txt, stamp); return; }
    var ask = function () { return W.showSaveFilePicker({ suggestedName: 'mix.js', types: [{ description: 'The game\'s levels (app/mix.js)', accept: { 'text/javascript': ['.js'] } }] }); };
    var write = function (h) { return h.createWritable().then(function (w) { return w.write(txt).then(function () { return w.close(); }); }).then(function () { FH = h; idb(h); saved(stamp, 'Saved into the game (' + h.name + '). Every address plays it after a reload.'); }); };
    /* A SAVE THAT ALWAYS ENDS IN A FILE (owner, 2026-11-25: "couldn't save"). The file remembered from an earlier day
       comes back without leave to write, and the browser only asks for that leave when it is asked to (allow); writing
       straight to it failed, and so did the picker opened after that failure, every time, since the remembered file was
       never forgotten. Now leave is asked for first; whatever still fails forgets the remembered file (the next press
       opens the picker fresh) and downloads mix.js, saying why, so a press on Save never ends with nothing */
    var allow = function (h) { if (!h.queryPermission || !h.requestPermission) return Promise.resolve(h); var md = { mode: 'readwrite' }, no = function () { var e = new Error('no leave to write'); e.name = 'NotAllowedError'; throw e; };
      return h.queryPermission(md).then(function (p) { return p === 'granted' ? h : h.requestPermission(md).then(function (p2) { if (p2 !== 'granted') no(); return h; }); }); };
    var fail = function (e) { FH = null; if (e && e.name === 'AbortError') { say('Not saved.'); return; } idb({ name: '' });
      download(txt, stamp, 'The browser would not write app/mix.js itself (' + (e && e.name || 'error') + '), so mix.js was downloaded: put it in the game\'s app folder, over the one there. Your levels are also kept here. Next time Save will ask for the file afresh.'); };
    (FH ? Promise.resolve(FH) : idb()).then(function (h) { if (h && h.name !== 'mix.js') h = null; if (!h) return ask().then(write); return allow(h).then(write).catch(function (e) { if (e && e.name === 'AbortError') throw e; return ask().then(write); }); }).catch(fail); }
  W.CMS_STATION.fileText = fileText; W.CMS_STATION.saveFile = saveFile;
  function savePref() { var st = {}; ROWS.forEach(function (r) { if (r.step !== r.step0) st[r.id] = r.step; }); keep(PREF, JSON.stringify({ vol: S.vol, mvol: S.mvol, track: S.track, group: S.group, step: st })); }
  function setTrim(r, d, quiet) {
    d = Math.max(-24, Math.min(12, Math.round(d * 2) / 2));
    MX.MIX[r.id] = d; if (d === 0 && !(r.id in MX.MIX0)) delete MX.MIX[r.id];
    if (r.id === 'music' && SND.mus) { try { SND.mus.g.gain.setTargetAtTime(lin(d), SND.mus.c.currentTime, 0.05); } catch (e) {} }
    if (r.id === 'voice' && voiceEl) voiceEl.volume = Math.min(1, vol01() * lin(d) * voxUp());
    if (!quiet) AB = null; save(); paintRow(r); if (r.id === 'music') ROWS.forEach(paintLane); if (!quiet) status();
  }

  /* ---------- 5. hearing ---------- */
  function play(r) {
    var c = ctx(); if (!c) { say('This browser gave no sound.'); return; }
    GM.on = true; GM.opt.sound = true; GM.opt.vol = S.vol;
    if (r.run) { for (var ri = 1; ri <= r.run; ri++) (function (k) { setTimeout(function () { GM.opt.vol = S.vol; fire(r, k); }, (k - 1) * r.gap * 1000); })(ri); flash(r); }
    else if (r.kind === 'shot' || r.kind === 'oshot') { fire(r); flash(r); }
    else if (r.kind === 'bed' || r.kind === 'obed') { if (held[r.id]) drop(r); else { held[r.id] = {}; paintRow(r); } }
    else if (r.kind === 'voice') voice();
    else if (r.kind === 'music') { if (!S.track) S.track = MU.list()[0]; else if (MU.playing()) S.track = ''; music(); paintSide(); }
  }
  function drop(r) { var st = held[r.id]; if (!st) return; delete held[r.id]; try { DROP[r.id](st); } catch (e) {} paintRow(r); }
  function hush() { ROWS.forEach(drop); if (voiceEl) { try { voiceEl.pause(); } catch (e) {} voiceEl = null; paintRow(BY.voice); } S.repeat = false; seq = null; paintSide(); }
  function music() {
    var c = ctx(); if (!c || !MU) return;
    try { if (!SND.musicCtx) { MU.use(c, MX.mus(c)); SND.musicCtx = true; }
      MU.setVolume(Math.max(0, Math.min(1, S.mvol / 100)));
      if (S.track) { if (MU.playing() !== S.track) MU.play(S.track, { fade: 0.6 }); } else if (MU.playing()) MU.stop({ fade: 0.4 }); } catch (e) { say('The music would not start: ' + e.message); }
    paintRow(BY.music);
  }
  function voiceSrc() { var L = W.LAB_VOICE, P = W.LAB_POINTS_VOICE, k; if (P && P.points) for (k in P.points) return P.points[k].src; if (L && L.walls) for (k in L.walls) return L.walls[k].src; return null; }
  function voice() {
    if (voiceEl) { try { voiceEl.pause(); } catch (e) {} voiceEl = null; paintRow(BY.voice); return; }
    var src = voiceSrc(); if (!src) { say('No recording of the voice was found.'); return; }
    var a = new Audio(src); a.volume = Math.min(1, vol01() * lin(trimOf('voice')) * voxUp()); voiceEl = a;
    on(a, 'ended', function () { if (voiceEl === a) { voiceEl = null; paintRow(BY.voice); } });
    on(a, 'error', function () { if (voiceEl === a) { voiceEl = null; paintRow(BY.voice); say('The recording would not play.'); } });
    try { var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} paintRow(BY.voice);
  }
  function readVoice() {/* its file's own loudness, where the page may read the file (not from file://) */
    var src = voiceSrc(); if (!src || !W.fetch) return;
    try { fetch(src).then(function (q) { return q.arrayBuffer(); }).then(function (ab) { return offline(0.1).decodeAudioData(ab); })
      .then(function (b) { MEAS.voice = { file: loud(b).mom }; paintRow(BY.voice); }).catch(function () {}); } catch (e) {}
  }
  function readMusic() {
    var name = S.track || (MU.list()[0]); if (!MU._render) return; say('Reading ' + name + ' (some seconds)…');
    setTimeout(function () { try { MU._render(name, 60, SR).then(function (q) { var L = loud(q.buffer); MEAS.music = { full: L.I, name: name }; ROWS.forEach(paintLane); paintRow(BY.music); say(name + ' reads ' + fmt(L.I) + ' at full Music volume, ' + fmt(L.I - 12.04) + ' at Music 50.'); }, function (e) { say('Could not read the track: ' + e.message); }); } catch (e) { say('Could not read the track: ' + e.message); } }, 30);
  }
  /* one after another, to hear a group against itself */
  var seq = null;
  function playAll(list) { hush(); list = list.filter(function (r) { return r.kind === 'shot' || r.kind === 'oshot'; }); if (!list.length) return; seq = { list: list, i: 0, t: 0 }; }

  /* ---------- 6. the desk ---------- */
  var host, root, $ = function (id) { return root.getElementById(id); }, els = {};
  var LO = -58, HI = -18, TOL = 0.5;/* a reading this near its step's edge is on it */
  function pct(d) { return Math.max(0, Math.min(100, (d - LO) / (HI - LO) * 100)); }
  function fmt(v) { return v == null || !isFinite(v) || v < -150 ? '–' : (v < 0 ? '−' : '') + Math.abs(r1(v)).toFixed(1); }
  function fmtT(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function say(t) { var e = $('say'); if (e) e.textContent = t || ''; }
  function status() {
    var n = Object.keys(changed()).length, left = queue.length + (busy ? 1 : 0), off = 0;
    ROWS.forEach(function (r) { var s = STEP[r.step], l = loudNow(r); if (s.lo != null && l != null && (l < s.lo - TOL || l > s.hi + TOL)) off++; });
    var e = $('stat'); if (!e) return;
    e.textContent = (left ? 'Reading ' + left + ' more… ' : '') + (n ? n + (n === 1 ? ' level' : ' levels') + ' moved from the game\'s own. ' : 'Every level is the game\'s own. ') +
      (savedOk ? (n ? 'Kept: the game plays them.' : '') : 'Could not be kept here: use Copy levels.') + (left ? '' : ' ' + off + ' off their step.');
    $('copy').disabled = false; $('own').disabled = !n;
    var abB = $('ab'); if (abB) { abB.disabled = !n && !AB; abB.textContent = AB ? 'Hearing the game\'s own: back to mine' : 'Compare with the game\'s own'; abB.setAttribute('aria-pressed', AB ? 'true' : 'false'); }
    var spB = $('spr'); if (spB) spB.disabled = !!AB;
    /* WHERE THE LEVELS ARE KEPT (owner, 2026-11-25: "Edited sounds in the station aren't changing in game"). A browser keeps them per address: the game opened at another port, in the app, or from disk when this is served (or the other way round) has a store of its own and never hears them. So the address is said, and one button opens the game at this very address */
    var wh = $('where'); if (wh) { var ad = location.protocol === 'file:' ? 'from disk (file://)' : location.host; wh.textContent = (FILE ? 'The game\'s own levels are its file, mix.js, saved ' + FILE.slice(0, 16).replace('T', ' ') + ' UTC. Save to the game writes what is here into it: the first time, pick the file app/mix.js. ' : '') + 'Until saved, what you move is kept for the game opened ' + (location.protocol === 'file:' ? ad : 'at ' + ad) + '. A game opened anywhere else (another port, the app, ' + (location.protocol === 'file:' ? 'a served address' : 'from disk') + ') does not hear them: use Play the game here.'; }
    var pl = $('play'); if (pl && !pl.onclick) pl.onclick = function () { clearTimeout(saveT); keep(MX.key, storeText()); location.href = location.href.split('?')[0].split('#')[0]; };
  }
  var CSS = [
    ':host{all:initial;position:fixed;inset:0;z-index:2147483000;display:block;--bg:#fff;--fg:#000;--mid:#6b6b6b;--line:#d4d4d4;--soft:#f1f1f1;color-scheme:light}',
    ':host([data-theme="dark"]){--bg:#000;--fg:#fff;--mid:#9a9a9a;--line:#333;--soft:#151515;color-scheme:dark}',
    '*{box-sizing:border-box;scrollbar-width:none;-ms-overflow-style:none}*::-webkit-scrollbar{width:0;height:0;display:none}',
    '.st{position:absolute;inset:0;overflow:auto;background:var(--bg);color:var(--fg);font:15px/1.4 Archivo,"IBM Plex Sans",system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}',
    '.side{padding:24px 16px 8px}.main{padding:0 16px 96px}',
    '.cap{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--mid);font-weight:600}',
    'h1{font-size:28px;line-height:1.05;font-weight:800;font-stretch:112%;margin:2px 0 10px;letter-spacing:-.01em}',
    'h2{font-size:11px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;margin:0;display:inline-block;background:var(--fg);color:var(--bg);padding:3px 8px}',
    'p{margin:0 0 12px}.note{color:var(--mid);font-size:13.5px}',
    '.sec{border-top:1px solid var(--fg);padding:12px 0 14px}.sec>.cap{display:block;margin-bottom:8px}',
    '.sl{display:grid;grid-template-columns:64px 1fr 44px;gap:10px;align-items:center;padding:4px 0}.sl output{text-align:right;font-weight:700}',
    'button,select{font:inherit;color:var(--fg);background:var(--bg);border:1px solid var(--fg);border-radius:0;cursor:pointer;margin:0}',
    'button{padding:8px 12px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;transition:background .15s,color .15s}',
    'button:hover:not(:disabled){background:var(--fg);color:var(--bg)}button:disabled{opacity:.35;cursor:default}',
    'button[aria-pressed="true"]{background:var(--fg);color:var(--bg)}',
    'button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--fg);outline-offset:2px}',
    'select{padding:7px 8px;font-size:13.5px;width:100%}',
    '.btns{display:flex;flex-wrap:wrap;gap:8px}',
    'input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:24px;background:transparent;margin:0;cursor:pointer}',
    'input[type=range]::-webkit-slider-runnable-track{height:2px;background:var(--fg)}',
    'input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:10px;height:22px;margin-top:-10px;background:var(--fg);border:0;border-radius:0}',
    'input[type=range]::-moz-range-track{height:2px;background:var(--fg)}input[type=range]::-moz-range-thumb{width:10px;height:22px;background:var(--fg);border:0;border-radius:0}',
    /* the output meter */
    '.meter{position:relative;height:18px;border:1px solid var(--fg);margin:2px 0 6px;overflow:hidden}',
    '.meter i{position:absolute;left:0;top:0;bottom:0;background:var(--fg);width:0}.meter b{position:absolute;top:0;bottom:0;width:2px;background:var(--mid)}',
    '.mrow{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--mid)}.mrow strong{display:block;color:var(--fg);font-weight:700;font-size:16px;letter-spacing:0}',
    /* the steps */
    '.key{display:grid;grid-template-columns:26px 1fr auto;gap:8px;align-items:center;font-size:13px;padding:3px 0}.key span:last-child{color:var(--mid)}',
    '.sw{height:12px;border:1px solid var(--fg)}',
    '.h-rep{background:repeating-linear-gradient(90deg,var(--fg) 0 1px,transparent 1px 4px)}',
    '.h-done{background:repeating-linear-gradient(45deg,var(--fg) 0 1px,transparent 1px 5px)}',
    '.h-event{background:repeating-linear-gradient(-45deg,var(--fg) 0 2px,transparent 2px 5px)}',
    '.h-bell{background:var(--mid)}',
    '.h-bed{background:repeating-linear-gradient(0deg,var(--fg) 0 1px,transparent 1px 4px)}',
    '.h-free{background:transparent}',
    /* the rows */
    '.bar{position:sticky;top:0;z-index:3;background:var(--bg);display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 0;border-bottom:1px solid var(--fg)}',
    '.bar .sp{flex:1}',
    '.gh{display:flex;align-items:center;gap:12px;margin:28px 0 0;padding-bottom:8px;border-bottom:1px solid var(--fg)}.gh .sp{flex:1}.gh button{padding:5px 9px}.gh .cap{font-weight:500}',
    '.row{display:grid;grid-template-columns:44px 1fr auto;grid-template-areas:"p n l" "lane lane lane" "f f t" "s s s";column-gap:10px;row-gap:6px;align-items:center;padding:12px 0 12px 8px;border-bottom:1px solid var(--line);border-left:4px solid transparent;transition:background .5s,border-color .15s}',
    '.row.sel{border-left-color:var(--fg);background:var(--soft)}.row.hit{background:var(--line);transition:none}',
    '.pl{grid-area:p;width:44px;height:44px;padding:0;display:flex;align-items:center;justify-content:center}.pl svg{width:14px;height:14px;fill:currentColor}',
    '.nm{grid-area:n;min-width:0}.nm b{font-weight:700;display:block}.nm span{color:var(--mid);font-size:13px;display:block}',
    '.vs{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}.vs button{padding:2px 6px;font-size:10px;letter-spacing:.08em;border-color:var(--line)}.vs button[aria-pressed="true"]{border-color:var(--fg)}.vs [data-use]{border-color:var(--fg);margin-left:6px}',
    '.ld{grid-area:l;text-align:right;white-space:nowrap}.ld b{font-size:17px;font-weight:700;padding:1px 5px;display:inline-block}.ld span{display:block;font-size:11.5px;color:var(--mid)}',
    '.ld.off b{background:var(--fg);color:var(--bg)}',
    '.lane{grid-area:lane;position:relative;height:22px;border-left:1px solid var(--line);border-right:1px solid var(--line);background:linear-gradient(var(--line),var(--line)) 0 50%/100% 1px no-repeat}',
    '.lane .bd{position:absolute;top:2px;bottom:2px;border:1px solid var(--fg)}',
    '.lane .mu{position:absolute;top:0;bottom:0;width:0;border-left:1px dashed var(--mid)}',
    '.lane .ow{position:absolute;top:4px;bottom:4px;width:7px;margin-left:-3.5px;border:1px solid var(--fg);background:var(--bg)}',
    '.lane .nw{position:absolute;top:0;bottom:0;width:7px;margin-left:-3.5px;background:var(--fg);transition:left .15s;outline:1px solid var(--bg)}',
    '.lane .er{position:absolute;top:0;height:8px;width:3px;margin-left:-1.5px;background:var(--fg);transition:left .15s;outline:1px solid var(--bg)}',
    '.fd{grid-area:f}.tr{grid-area:t;text-align:right;white-space:nowrap;font-weight:700;min-width:118px}.tr span{font-weight:400;color:var(--mid);font-size:12px;margin-left:4px}',
    '.tr.ch{text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:2px}',
    '.sx{grid-area:s;display:flex;gap:6px}.sx select{flex:1;min-width:0;font-size:12.5px;padding:5px 6px}.sx button{padding:5px 8px}',
    '.scale{display:none}',
    '#say{min-height:1.4em;font-size:13.5px}#stat{font-size:13.5px;color:var(--mid);min-height:2.8em}',
    'kbd{font:inherit;font-size:11px;border:1px solid var(--mid);padding:0 4px;margin-right:2px}',
    '@media (min-width:1000px){',
    '.st{overflow:hidden;display:grid;grid-template-columns:320px minmax(0,1fr)}',
    '.side{overflow:auto;padding:32px 24px 32px 28px;border-right:1px solid var(--fg)}',
    '.main{overflow:auto;padding:0 32px 120px 32px}',
    '}',
    '.main{container-type:inline-size}',
    '@container (min-width:960px){',
    '.row{grid-template-columns:44px minmax(170px,1fr) minmax(200px,1.5fr) 70px minmax(120px,1fr) 78px 220px;grid-template-areas:"p n lane l f t s";column-gap:14px;padding:9px 0 9px 8px}',
    '.tr{min-width:0}.tr span{display:block;margin:0}',
    '.scale{display:grid;grid-template-columns:44px minmax(170px,1fr) minmax(200px,1.5fr) 70px minmax(120px,1fr) 78px 220px;column-gap:14px;padding:6px 0 0 12px;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--mid)}',
    '.scale .tk{position:relative;height:14px}.scale .tk i{position:absolute;transform:translateX(-50%);font-style:normal;letter-spacing:0}',
    '.scale .r{text-align:right}',
    '}'
  ].join('\n');
  var PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 1l11 6-11 6z"/></svg>', STOP = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2h10v10H2z"/></svg>';

  function build() {
    host = D.createElement('div'); host.id = 'cmsStation'; root = host.attachShadow({ mode: 'open' });
    var th = kept(THEME) || (W.matchMedia && W.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); host.setAttribute('data-theme', th);
    var tk = ''; for (var d = -54; d <= -24; d += 6) tk += '<i style="left:' + pct(d) + '%">' + d + '</i>';
    var h = '<style>' + CSS + '</style><div class="st" tabindex="-1"><aside class="side">' +
      '<div class="cap">LAB•RYNTH</div><h1>Sound station</h1>' +
      '<p class="note">Every sound the game makes, played by the game\'s own code. Hear one, move its level, and the game has it.</p>' +
      '<div class="sec"><span class="cap">Listening at</span>' +
      '<label class="sl"><span>Sound</span><input id="vol" type="range" min="0" max="100" step="5"><output id="volO"></output></label>' +
      '<label class="sl"><span>Music</span><input id="mvol" type="range" min="0" max="100" step="5"><output id="mvolO"></output></label>' +
      '<label class="sl" style="grid-template-columns:64px 1fr"><span>Under it</span><select id="track"></select></label>' +
      '<p class="note" style="margin:8px 0 0">Yours from the game\'s Audio menu. Moving them here changes only what you hear here.</p></div>' +
      '<div class="sec"><span class="cap">The output</span><div class="meter" id="mt"><i></i><b></b></div>' +
      '<div class="mrow"><span>Loud now <strong id="mL">–</strong></span><span>Peak <strong id="mP">–</strong></span><span>Held back <strong id="mR">0.0</strong></span></div></div>' +
      '<div class="sec"><span class="cap">The steps</span><div id="keys"></div>' +
      '<p class="note" style="margin:8px 0 0">Each lane: the box is the sound\'s step, the solid bar where it is, the hollow bar the game\'s own level, the dotted line the music at Music 50, the short bar at the top how loud it is to the ear (its loudest tenth of a second: a knock stands up to 6 over its solid bar, a held note on it). All read at Sound 60, before the master bus.</p></div>' +
      '<div class="sec"><span class="cap">The levels</span><p id="stat"></p><div class="btns"><button id="fit" type="button">Put all on their steps</button><button id="spr" type="button">Spread the line by ear</button><button id="ab" type="button">Compare with the game\'s own</button><button id="own" type="button">Back to the game\'s own</button><button id="copy" type="button">Copy levels</button><button id="rdm" type="button">Read the music</button><button id="savef" type="button">Save to the game</button><button id="play" type="button">Play the game here</button></div><p id="where" class="sub"></p>' +
      '<p id="say" style="margin:10px 0 0"></p></div>' +
      '<div class="sec"><span class="cap">Keys</span><p class="note" style="margin:0"><kbd>↑</kbd><kbd>↓</kbd> pick · <kbd>Space</kbd> hear · <kbd>←</kbd><kbd>→</kbd> half a decibel · <kbd>F</kbd> onto its step · <kbd>0</kbd> the game\'s own · <kbd>Esc</kbd> hush</p>' +
      '<div class="btns" style="margin-top:12px"><button id="theme" type="button"></button></div></div>' +
      '</aside><main class="main"><div class="bar"><button id="gP" type="button">By place</button><button id="gS" type="button">By step</button><span class="sp"></span>' +
      '<button id="rep" type="button">Repeat the picked one</button><button id="hush" type="button">Hush</button></div>' +
      '<div class="scale"><span></span><span>Sound</span><span class="tk">' + tk + '</span><span class="r">Loud</span><span>Trim</span><span class="r">dB</span><span>Step</span></div>' +
      '<div id="rows"></div></main></div>';
    root.innerHTML = h;
    var k = ''; STEPS.forEach(function (s) { k += '<div class="key"><span class="sw h-' + s.id + '"></span><span>' + esc(s.name) + '</span><span>' + (s.lo == null ? esc(s.note) : s.lo + ' to ' + s.hi) + '</span></div>'; });
    $('keys').innerHTML = k;
    var o = '<option value="">No music</option>'; (MU ? MU.list() : []).forEach(function (n) { o += '<option value="' + esc(n) + '">' + esc(n) + '</option>'; }); $('track').innerHTML = o;
    D.body.appendChild(host);
    var ln = D.createElement('link'); ln.rel = 'stylesheet'; ln.href = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..800&display=swap'; D.head.appendChild(ln);
    D.title = 'LAB•RYNTH sound station';
    list(); wire(); paintSide(); status();
  }
  function ordered() {
    var out = [];
    if (S.group === 'step') STEPS.forEach(function (s) { var l = ROWS.filter(function (r) { return r.step === s.id; }); if (l.length) out.push({ name: s.name, note: s.lo == null ? s.note : s.lo + ' to ' + s.hi, rows: l }); });
    else GROUPS.forEach(function (g) { var l = ROWS.filter(function (r) { return r.g === g[0]; }); if (l.length) out.push({ name: g[1], note: '', rows: l }); });
    return out;
  }
  var flat = [];
  function list() {
    var box = $('rows'), G = ordered(); box.textContent = ''; flat = []; els = {};
    G.forEach(function (g, gi) {
      var hd = D.createElement('div'); hd.className = 'gh';
      hd.innerHTML = '<h2>' + esc(g.name) + '</h2><span class="cap">' + esc(g.note) + '</span><span class="sp"></span>' + (g.rows.some(function (r) { return r.kind === 'shot' || r.kind === 'oshot'; }) ? '<button type="button" data-all="' + gi + '">Hear these in turn</button>' : '');
      box.appendChild(hd);
      g.rows.forEach(function (r) {
        var e = D.createElement('div'); e.className = 'row'; e.setAttribute('data-id', r.id);
        var vs = ''; if (r.vars.length > 1) { vs = '<div class="vs">'; r.vars.forEach(function (v, i) { vs += '<button type="button" data-var="' + i + '">' + esc(v[0]) + '</button>'; }); if (r.pick) vs += '<button type="button" data-use></button>'; vs += '</div>'; }
        var so = ''; STEPS.forEach(function (s) { so += '<option value="' + s.id + '">' + esc(s.name) + '</option>'; });
        e.innerHTML = '<button class="pl" type="button" data-play aria-label="Hear ' + esc(r.name) + '"></button>' +
          '<div class="nm"><b>' + esc(r.name) + '</b><span>' + esc(r.note) + '</span>' + vs + '</div>' +
          '<div class="lane"><span class="bd"></span><span class="mu"></span><span class="ow"></span><span class="nw"></span><span class="er"></span></div>' +
          '<div class="ld"><b>–</b><span></span></div>' +
          '<div class="fd"><input type="range" min="-24" max="12" step="0.5" aria-label="Trim of ' + esc(r.name) + ' in decibels"></div>' +
          '<div class="tr"></div>' +
          '<div class="sx"><select aria-label="Step of ' + esc(r.name) + '">' + so + '</select><button type="button" data-fit title="Onto its step">Fit</button><button type="button" data-own title="The game\'s own level">Own</button></div>';
        box.appendChild(e); els[r.id] = e; flat.push(r); paintRow(r);
      });
    });
    S.groups = G; pick(Math.min(S.sel, flat.length - 1), true);
    $('gP').setAttribute('aria-pressed', S.group === 'place'); $('gS').setAttribute('aria-pressed', S.group === 'step');
  }
  function q(r, sel) { var e = els[r.id]; return e ? e.querySelector(sel) : null; }
  function paintLane(r) {
    var e = els[r.id]; if (!e) return; var s = STEP[r.step], l = loudNow(r), bd = q(r, '.bd'), nw = q(r, '.nw'), ow = q(r, '.ow'), mu = q(r, '.mu'), m = meas(r);
    bd.className = 'bd h-' + s.id; bd.style.display = s.lo == null ? 'none' : ''; if (s.lo != null) { bd.style.left = pct(s.lo) + '%'; bd.style.width = (pct(s.hi) - pct(s.lo)) + '%'; }
    mu.style.left = pct(musLine()) + '%'; mu.style.display = r.kind === 'music' ? 'none' : '';
    nw.style.display = l == null ? 'none' : ''; if (l != null) nw.style.left = pct(l) + '%';
    var er = q(r, '.er'), ea = earNow(r); if (er) { er.style.display = ea == null ? 'none' : ''; if (ea != null) er.style.left = pct(ea) + '%'; }
    var own = l == null ? null : l - trimOf(r.id) + ownOf(r.id); ow.style.display = own == null || trimOf(r.id) === ownOf(r.id) ? 'none' : ''; if (own != null) ow.style.left = pct(own) + '%';
    var ld = q(r, '.ld'), off = s.lo != null && l != null ? (l > s.hi + TOL ? l - s.hi : l < s.lo - TOL ? l - s.lo : 0) : 0;
    ld.className = 'ld' + (off ? ' off' : ''); ld.firstChild.textContent = fmt(l);
    ld.lastChild.textContent = m && m.err ? 'not read' : ea != null ? 'ear ' + fmt(ea) : off ? r1(Math.abs(off)).toFixed(1) + (off > 0 ? ' over' : ' under') : r.kind === 'voice' && l == null ? 'by ear' : r.kind === 'music' ? 'Music 50' : ea != null ? 'ear ' + fmt(ea) : m && m.pk != null ? 'peak ' + fmt(m.pk + trimOf(r.id) - m.at) : '';
  }
  function paintRow(r) {
    var e = els[r.id]; if (!e) return; var t = trimOf(r.id), o = ownOf(r.id), on_ = !!held[r.id] || (r.kind === 'voice' && !!voiceEl) || (r.kind === 'music' && MU && !!MU.playing() && !!S.track);
    var pl = q(r, '.pl'); pl.innerHTML = on_ ? STOP : PLAY; pl.setAttribute('aria-pressed', on_ ? 'true' : 'false');
    q(r, 'input').value = t; var tr = q(r, '.tr'); tr.className = 'tr' + (t !== o ? ' ch' : ''); tr.innerHTML = fmtT(t) + ' dB' + (t !== o ? '<span>was ' + fmtT(o) + '</span>' : '');
    q(r, 'select').value = r.step; q(r, '[data-own]').disabled = t === o; q(r, '[data-fit]').disabled = STEP[r.step].lo == null || loudNow(r) == null;
    var ub = q(r, '[data-use]'); if (ub) { var mine = pickOf(r) === (r.vars[r.vi][1] || {}).kind; ub.textContent = mine ? 'In the game' : 'Use in the game'; ub.setAttribute('aria-pressed', mine ? 'true' : 'false'); }
    var vb = e.querySelectorAll('[data-var]'); for (var i = 0; i < vb.length; i++) vb[i].setAttribute('aria-pressed', i === r.vi ? 'true' : 'false');
    paintLane(r);
  }
  function paintSide() {
    $('vol').value = S.vol; $('volO').textContent = S.vol; $('mvol').value = S.mvol; $('mvolO').textContent = S.mvol; $('track').value = S.track;
    $('rep').setAttribute('aria-pressed', S.repeat ? 'true' : 'false'); $('theme').textContent = host.getAttribute('data-theme') === 'dark' ? 'Light' : 'Dark';
  }
  function flash(r) { var e = els[r.id]; if (!e) return; e.classList.add('hit'); RAF(function () { RAF(function () { e.classList.remove('hit'); }); }); }
  function pick(i, still) {
    if (!flat.length) return; i = Math.max(0, Math.min(flat.length - 1, i)); var old = flat[S.sel] && els[flat[S.sel].id]; if (old) old.classList.remove('sel');
    S.sel = i; var e = els[flat[i].id]; e.classList.add('sel'); if (!still && e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); repT = 0;
  }
  function fit(r, quiet) { var s = STEP[r.step], l = loudNow(r); if (s.lo == null || l == null) return false; setTrim(r, trimOf(r.id) + ((s.lo + s.hi) / 2 - l), quiet); return true; }
  function rowOf(t) { while (t && t !== root) { if (t.getAttribute && t.getAttribute('data-id')) return BY[t.getAttribute('data-id')]; t = t.parentNode; } return null; }
  function copyText() {
    var c = changed(), ks = Object.keys(c).sort(), t = 'LAB•RYNTH sound levels (dB of trim; the game\'s own in brackets)\n';
    ks.forEach(function (k) { t += k + '  ' + fmtT(c[k]) + '  (' + fmtT(ownOf(k)) + ')' + (BY[k] && loudNow(BY[k]) != null ? '  reads ' + fmt(loudNow(BY[k])) : '') + '\n'; });
    return t + JSON.stringify({ mix: c });
  }
  function wire() {
    var st = root.querySelector('.st');
    on(root, 'click', function (ev) {
      var t = ev.target, b = t.closest ? t.closest('button') : null, r = rowOf(t);
      if (r) pick(flat.indexOf(r), true);
      if (!b) return;
      if (b.hasAttribute('data-play')) play(r);
      else if (b.hasAttribute('data-var')) { r.vi = +b.getAttribute('data-var'); paintRow(r); if (!meas(r)) measure(r); if (r.kind !== 'bed' && r.kind !== 'obed') play(r); }
      else if (b.hasAttribute('data-use')) { var kd = (r.vars[r.vi][1] || {}).kind; if (keep('cms1.' + r.pick, kd)) say(r.name + ': "' + r.vars[r.vi][0] + '" is the one in the game now.'); else say('Could not keep the pick here. Tell Claude: ' + r.vars[r.vi][0] + '.'); paintRow(r); }
      else if (b.hasAttribute('data-fit')) { fit(r); }
      else if (b.hasAttribute('data-own')) setTrim(r, ownOf(r.id));
      else if (b.hasAttribute('data-all')) playAll(S.groups[+b.getAttribute('data-all')].rows);
      else if (b.id === 'gP' || b.id === 'gS') { S.group = b.id === 'gS' ? 'step' : 'place'; S.sel = 0; list(); savePref(); }
      else if (b.id === 'rep') { S.repeat = !S.repeat; repT = 0; paintSide(); }
      else if (b.id === 'hush') hush();
      else if (b.id === 'theme') { var d = host.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; host.setAttribute('data-theme', d); keep(THEME, d); paintSide(); }
      else if (b.id === 'fit') { var n = 0; ROWS.forEach(function (x) { var s = STEP[x.step], l = loudNow(x); if (s.lo != null && l != null && (l < s.lo - TOL || l > s.hi + TOL) && fit(x, true)) n++; }); status(); say(n ? n + ' moved onto their steps. Hear them: the reading is not the ear.' : 'Nothing was off its step.'); }
      else if (b.id === 'spr') { var ns = spread(); status(); say(ns ? ns + ' sounds that read level with the music are spread by ear now: what repeats ' + UP.rep + ' over the music, a thing done ' + UP.done + ', an event ' + UP.event + '. Play the game here to hear it; Back to the game\'s own undoes it.' : 'No sound reads level with the music: nothing to spread.'); }
      else if (b.id === 'ab') { var w = ab(); status(); say(w === 'own' ? 'The game\'s own levels are playing. What you had is held: press again to hear it.' : w === 'mine' ? 'Your levels are back.' : 'Nothing is moved from the game\'s own: nothing to compare.'); }
      else if (b.id === 'savef') { AB = null; saveFile(); }
      else if (b.id === 'own') { ROWS.forEach(function (x) { if (trimOf(x.id) !== ownOf(x.id)) setTrim(x, ownOf(x.id), true); }); status(); say('Every level is the game\'s own again.'); }
      else if (b.id === 'copy') { var tx = copyText(), ok = function () { say('Copied. Paste it to Claude to have these written into the game.'); }, no = function () { W.prompt('Copy this:', tx); };
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tx).then(ok, no); else no(); } catch (e) { no(); } }
      else if (b.id === 'rdm') readMusic();
    });
    on(root, 'input', function (ev) {
      var t = ev.target, r = rowOf(t);
      if (r && t.type === 'range') { setTrim(r, +t.value); return; }
      if (t.id === 'vol') { S.vol = +t.value; GM.opt.vol = S.vol; if (voiceEl) voiceEl.volume = Math.min(1, vol01() * lin(trimOf('voice')) * voxUp()); paintSide(); savePref(); }
      else if (t.id === 'mvol') { S.mvol = +t.value; paintSide(); if (MU) MU.setVolume(S.mvol / 100); savePref(); }
    });
    on(root, 'change', function (ev) {
      var t = ev.target, r = rowOf(t);
      if (r && t.tagName === 'SELECT') { r.step = t.value; savePref(); if (S.group === 'step') list(); else paintRow(r); status(); }
      else if (r && t.type === 'range') { measure(r); }
      else if (t.id === 'track') { S.track = t.value; music(); savePref(); }
    });
    on(root, 'dblclick', function (ev) { var r = rowOf(ev.target); if (r && ev.target.type === 'range') setTrim(r, ownOf(r.id)); });
    on(W, 'keydown', function (ev) {
      var t = ev.composedPath ? ev.composedPath()[0] : ev.target, tag = t && t.tagName, r = flat[S.sel], k = ev.key;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (tag === 'SELECT') return;
      if (k === 'ArrowDown' || k === 'ArrowUp') { pick(S.sel + (k === 'ArrowDown' ? 1 : -1)); ev.preventDefault(); if (tag === 'INPUT' && t.blur) t.blur(); }
      else if (k === ' ' || k === 'Enter') { if (tag === 'BUTTON' && !t.hasAttribute('data-play')) return; play(r); ev.preventDefault(); }
      else if ((k === 'ArrowLeft' || k === 'ArrowRight') && !(tag === 'INPUT' && !rowOf(t))) { setTrim(r, trimOf(r.id) + (k === 'ArrowRight' ? 0.5 : -0.5)); measureSoon(r); ev.preventDefault(); }
      else if (k === 'f' || k === 'F') fit(r);
      else if (k === '0') setTrim(r, ownOf(r.id));
      else if (k === 'Escape') hush();
    });
    on(D, 'visibilitychange', function () { var c = SND.ctx; try { if (D.hidden) { if (c && c.state === 'running') c.suspend(); } else if (c && c.state === 'suspended') c.resume(); } catch (e) {} });
    st.focus();
  }
  var msT = {}; function measureSoon(r) { clearTimeout(msT[r.id]); msT[r.id] = setTimeout(function () { measure(r); }, 400); }

  /* the station's own frames: the beds steered, the repeat, the turn, the meter */
  var last = 0, repT = 0, pkHold = -200, pkT = 0;
  function frame(now) {
    RAF(frame); var dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016); last = now; var c = SND.ctx, id, r;
    if (c && c.state === 'running') {
      GM.opt.vol = S.vol;
      for (id in held) { try { HOLD[id](held[id], c, dt, BY[id]); } catch (e) { say(BY[id].name + ' failed: ' + e.message); delete held[id]; paintRow(BY[id]); } }
    }
    if (seq) { seq.t -= dt; if (seq.t <= 0) { if (seq.i >= seq.list.length) seq = null; else { r = seq.list[seq.i++]; pick(flat.indexOf(r)); play(r); seq.t = Math.min(2.2, (r.secs || 0) > 4 ? 2.2 : 1.1); } } }
    else if (S.repeat) { r = flat[S.sel]; if (r && (r.kind === 'shot' || r.kind === 'oshot')) { repT -= dt; if (repT <= 0) { play(r); repT = (r.secs || 0) > 4 ? 3.2 : 1.4; } } }
    if (tapN && c && c.state === 'running') {
      var an = tapN.an, b = tapN.buf, sr = c.sampleRate, n = Math.min(b.length, Math.round(0.4 * sr)); an.getFloatTimeDomainData(b);
      var E = energies([b.subarray(b.length - n)], sr, n), L = -0.691 + db(E.he[0] || 0), pk = 0, i, m = Math.round(0.05 * sr);
      for (i = b.length - m; i < b.length; i++) { var a = b[i] < 0 ? -b[i] : b[i]; if (a > pk) pk = a; }
      pk = 20 * Math.log10(pk || 1e-10); if (pk > pkHold || now - pkT > 1500) { pkHold = pk; pkT = now; }
      var mix = L - MX.BUS.gain - 20 * Math.log10(Math.max(0.01, S.vol / 60)), red = 0; try { red = SND.out.lim.reduction; if (typeof red !== 'number') red = red.value || 0; } catch (e) {}
      $('mL').textContent = L < -90 ? '–' : fmt(mix); $('mP').textContent = pkHold < -90 ? '–' : fmt(pkHold); $('mR').textContent = r1(Math.abs(red)).toFixed(1);/* the limiter's reduction, in decibels */
      var mt = $('mt'); mt.firstChild.style.width = (L < -90 ? 0 : pct(mix)) + '%'; mt.lastChild.style.left = pct(musLine()) + '%';
    }
  }

  function start() {
    A = W.CMSApp; MX = A && A.mix; MU = W.CMSMusic; SD = W.CMSOrbitSound;
    if (!A || !MX || !A.snd) { D.body.insertAdjacentHTML('beforeend', '<div style="position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;font:16px system-ui;padding:32px">The sound station could not reach the game\'s sounds on this page.</div>'); return; }
    SND = A.SND; GM = A.gm;
    var o = null, p = null; try { o = JSON.parse(kept('cms1.gm.opt') || 'null'); } catch (e) {} try { p = JSON.parse(kept(PREF) || 'null'); } catch (e) {}
    S.vol = p && p.vol != null ? p.vol : o && o.vol != null ? o.vol : 60; S.mvol = p && p.mvol != null ? p.mvol : o && o.mvol != null ? o.mvol : 50; if (!(S.vol > 0)) S.vol = 60;
    if (p && p.group === 'step') S.group = 'step'; if (p && p.step) ROWS.forEach(function (r) { if (STEP[p.step[r.id]]) r.step = p.step[r.id]; });
    GM.opt = GM.opt || {}; GM.opt.vol = S.vol; GM.opt.mvol = S.mvol; GM.opt.sound = true; GM.opt.music = 'off'; GM.on = true;
    if (!SD) ROWS = ROWS.filter(function (r) { return r.kind !== 'oshot' && r.kind !== 'obed'; });
    if (!W.CMSLaser) ROWS = ROWS.filter(function (r) { return r.id !== 'laser'; });
    W.CMS_STATION.rows = ROWS; W.CMS_STATION.meas = MEAS; W.CMS_STATION.loudNow = function (id) { return loudNow(BY[id]); }; W.CMS_STATION.setTrim = function (id, d) { setTrim(BY[id], d); measure(BY[id]); }; W.CMS_STATION.idle = function () { return !busy && !queue.length; }; W.CMS_STATION.earNow = function (id) { return earNow(BY[id]); }; W.CMS_STATION.onLine = function () { return ROWS.filter(onLine).map(function (r) { return r.id; }); }; W.CMS_STATION.spread = spread; W.CMS_STATION.ab = ab; W.CMS_STATION.musLine = musLine;
    W.CMS_STATION.buf = function (id, vi) { var r = BY[id], o = r.vi; if (vi != null) r.vi = vi; return render(r).then(function (b) { r.vi = o; return b; }); };/* the rendered sound itself, for test/rigs/mixrig.cjs */
    W.CMS_STATION.read = function (id, vi) { var r = BY[id], o = r.vi; if (vi != null) r.vi = vi; var p = render(r); return p.then(function (b) { r.vi = o;/* a bed is steered all through its render, so its kind is held till the end */ var L = loud(b); return { loud: r1(L.mom), pk: r1(L.pk), hi: r1(L.hi), env: L.env.join(' ') }; }); };
    ROWS.forEach(function (r) { if (!r.pick) return; var k = pickOf(r); r.vars.forEach(function (v, i) { if (v[1] && v[1].kind === k) r.vi = i; }); });
    build(); ROWS.forEach(measure); readVoice(); RAF(frame);
  }
  if (D.readyState === 'complete') setTimeout(start, 0); else on(W, 'load', function () { setTimeout(start, 0); });
})();
