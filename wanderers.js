/* THE WANDERERS (2026-11-25, owner: "lets make theses spires map out these planets instead of constialtionts", then
   "this will be a collectable so lets find some signs", then, of concepts/LABRYNTH_wanderers.html: "i fucking love it
   so much. delegate and get this done", and "7": the Sun and the Moon with the five).

   A spire's figure is a wanderer's sign: its corners are the stars you trace. Shut, the figure fills as the sign with a
   round hole open (the wanderer's seat). A Watcher beside the pillar looks into the hole; through his eye one light among
   the stars is steady and walks; held in the ring it comes clear, and her telling of its birth is given. The sign is
   kept (What we have learned) and stays in the sky, the wanderer lit in its seat.

   One wanderer a region, in the old order, quickest to slowest: I Moon, II Mercury, III Venus, IV Sun, V Mars,
   VI Jupiter, VII Saturn. ?wanderer=mars (any id) makes every spire that one, for trying them.

   The signs: set B "drawn again" of concepts/LABRYNTH_planet_signs.html, in a 100 box, y down. ops: filled paths (with w:
   a stroke of that width); hole: [x, y, r]; fig: the stars at its corners in the order they are traced (the trace shuts
   back to the first). walk: where the wanderer is in the eye at t seconds, in eye units round the hole (the eye shows
   about 7 units each way); a its strength (it fades where its path starts over). T seconds it must be held; R its disc's
   size once clear; slit: the Watcher's lids close to a slit for it (the Sun); hatch: drawn hatched (Mars).
   The tellings are retold short from the texts named in `from`; no translation is quoted. Checked line by line against
   those texts on 2026-11-25 (a helper's web reading of the editions online; no book opened): every line is in its text. */
(function(){
var n2=function(v){return Math.round(v*100)/100;};
function pol(x,y,r,a){a=a*Math.PI/180;return[n2(x+r*Math.sin(a)),n2(y-r*Math.cos(a))];}
function ringOf(x,y,n,r){var o=[],i;for(i=0;i<n;i++)o.push(pol(x,y,r,i*360/n));return o;}
function pd(p){return 'M'+p.map(function(q){return q[0]+' '+q[1];}).join('L')+'Z';}
function wrap(u,s){return((u%s)+s)%s;}
function ends(x,L){return Math.max(0,Math.min(1,(L-Math.abs(x))/.9));}
function straight(v,ph,y0,sl){return function(t){var x=-5+wrap(v*t+ph,10);return{x:x,y:y0+x*sl,a:ends(x,5)};};}
function loop(v,A,w,B,ph){return function(t){var b=-5+wrap(v*t+ph,10);return{x:b+A*Math.sin(w*t),y:B*Math.sin(w*t+1.1)-b*.12,a:ends(b,5)};};}
var BOW=[15,52.5,90,127.5,165].map(function(a){return pol(26,50,40,a);});
var L=[
 {id:'moon',name:'Moon',reg:0,old:'Sin in Babylon, Selene in Greece, Chandra in India',
  ops:[{d:'M56.21 19.31A33 33 0 1 0 56.21 80.69A33.66 33.66 0 0 1 56.21 19.31Z'}],hole:[23.69,50,5.2],
  fig:[[56.21,19.31],pol(44,50,33,-55),pol(44,50,33,-90),pol(44,50,33,-125),[56.21,80.69],[36.37,50]],
  T:1.2,R:2.9,walk:straight(1.5,2.2,-1.2,.22),how:'Fast and straight. The first one, and the easiest.',
  lines:['He set a lamp in the dark and gave it the night.','He told it: grow horns for six days.','On the seventh, wear half a crown.','At the middle of the month, stand facing the sun.','Then go back the way you came.'],
  from:'After Enuma Elish, tablet V 12–22. Babylon.'},
 {id:'mercury',name:'Mercury',reg:1,old:'Nabu in Babylon, Hermes in Greece, Budha in India',
  ops:[{d:pd([[50,8],[84,88],[50,68],[16,88]])}],hole:[50,46,6],fig:[[50,8],[84,88],[50,68],[16,88]],
  T:1.1,R:1.2,walk:function(t){return{x:3.3*Math.sin(t*1.25),y:1.0*Math.sin(t*2.5+.7),a:1};},how:'Darts out and back and never goes far. Catch it where it turns.',
  lines:['He was born in a cave at first light.','By noon he had made a lyre from a tortoise.','By dusk he had stolen his brother’s cattle','and walked them backwards, so the tracks lied.','By dawn he was back in his cradle.'],
  from:'After the Homeric Hymn to Hermes, lines 1–153. Greece.'},
 {id:'venus',name:'Venus',reg:2,old:'Ishtar in Babylon, Aphrodite in Greece, Shukra in India',
  ops:[{d:pd(ringOf(50,53,5,40))}],hole:[50,53,7.5],fig:ringOf(50,53,5,40),
  T:1.6,R:1.9,walk:function(t){return{x:4*Math.sin(t*.42+1),y:1.5*Math.cos(t*.42+1),a:1};},how:'A slow wide swing, out one side and then the other.',
  lines:['The sky was cut, and what fell, fell in the sea.','Foam closed round it and drifted a long time.','In the foam a girl grew.','She stepped out on an island,','and grass came up under her feet.'],
  from:'After Hesiod, Theogony 176–195. Greece.'},
 {id:'sun',name:'Sun',reg:3,old:'Shamash in Babylon, Helios in Greece, Surya in India, Atum in Egypt',
  ops:[{d:'M14 50a36 36 0 1 0 72 0a36 36 0 1 0 -72 0Z'}],hole:[50,50,9],fig:ringOf(50,50,8,36),slit:1,
  T:1.8,R:2.9,walk:straight(.62,3,.9,-.1),how:'Straight and steady, never back. His lids close to a slit for it.',
  lines:['At first he came to be, by himself.','He rose up high, as a hill.','On the hill, a stone with a point.','On the point, the first light.','He spat out air and coughed out rain.'],
  from:'After the Pyramid Texts, utterance 600 (§1652–53). Egypt, Heliopolis.'},
 {id:'mars',name:'Mars',reg:4,old:'Nergal in Babylon, Ares in Greece, Mangala in India',
  ops:[{d:pd([[50,10],[92,82],[8,82]])}],hole:[50,58,7],fig:[[50,10],[92,82],[8,82]],hatch:1,
  T:2.2,R:1.5,walk:loop(.42,1.3,.85,.7,3.4),how:'Goes on, stops, walks back, and goes on again.',
  lines:['A god sat grieving and did not move.','One drop of sweat fell from his brow to the ground.','Where it fell, a red child cried.','The earth came as a woman and nursed him.','He carries her name, not his father’s.'],
  from:'After the Shiva Purana, Rudra Samhita, Parvati Khanda 10.7–26. India.'},
 {id:'jupiter',name:'Jupiter',reg:5,old:'Marduk in Babylon, Zeus in Greece, Brihaspati in India',
  ops:[{d:'M30 8h40v84h-40Z'}],hole:[50,26,7],fig:[[30,8],[70,8],[70,50],[70,92],[30,92],[30,50]],
  T:2.8,R:2.3,walk:loop(.25,.8,.6,.5,3.2),how:'The same loop, slower and smaller.',
  lines:['He was born in the deep water under the world.','Four eyes, four ears. When his lips moved, fire.','His grandfather made four winds and gave them to him to whirl.','Later he hung the stars in their places','and stood among them, so none would stray.'],
  from:'After Enuma Elish, tablets I 79–106 and V 1–8. Babylon.'},
 {id:'saturn',name:'Saturn',reg:6,old:'Ninurta in Babylon, Kronos in Greece, Shani in India',
  ops:[{d:'M'+BOW[0][0]+' '+BOW[0][1]+'A40 40 0 0 1 '+BOW[4][0]+' '+BOW[4][1],w:11},{d:'M'+n2(BOW[0][0]-3.5)+' '+n2(BOW[0][1]-3)+'h7v'+n2(BOW[4][1]-BOW[0][1]+6)+'h-7Z'},{d:'M54 50a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z'}],hole:[66,50,5],fig:BOW,
  T:3.4,R:2,walk:loop(.12,.5,.4,.35,3),how:'The slowest. You find it by waiting.',
  lines:['The Sun’s wife could not bear his light.','She left her shadow in the house and went away.','The Sun did not see the change.','The shadow bore him a son.','His father set him among the wanderers.'],
  from:'After the Markandeya Purana, cantos 77–78. India.'}
];
var BY={};L.forEach(function(w){BY[w.id]=w;});
var q=/[?&]wanderer=([a-z]+)/.exec((typeof location!=='undefined'&&location.search)||''),force=q&&BY[q[1]]?q[1]:null;
/* the sign as runs of a raster (cached): [[x0,x1,y],...] in the 100 box, each run a strip one cell high, inside the
   sign and outside its hole; n cells a side. Drawn by the page as quads, so any shape (a stroke, an arc) is one way */
var RUNS={};
function runs(id,n){n=n||128;var k=id+':'+n;if(RUNS[k])return RUNS[k];var w=BY[id],o=[];if(!w||typeof document==='undefined')return o;
 var cv=document.createElement('canvas');cv.width=cv.height=n;var c=cv.getContext('2d');c.scale(n/100,n/100);c.fillStyle='#000';c.strokeStyle='#000';
 w.ops.forEach(function(p){var P=new Path2D(p.d);if(p.w){c.lineWidth=p.w;c.stroke(P);}else c.fill(P);});
 c.globalCompositeOperation='destination-out';c.beginPath();c.arc(w.hole[0],w.hole[1],w.hole[2],0,2*Math.PI);c.fill();
 var d=c.getImageData(0,0,n,n).data,s=100/n,x,y;
 for(y=0;y<n;y++){var x0=-1;for(x=0;x<=n;x++){var on=x<n&&d[(y*n+x)*4+3]>127;if(on&&x0<0)x0=x;else if(!on&&x0>=0){o.push([x0*s,x*s,y*s,(y+1)*s]);x0=-1;}}}
 return RUNS[k]=o;}
/* an svg of the sign (for menus): lit puts the wanderer in its seat */
var MK=0;
function svg(id,lit){var w=BY[id];if(!w)return '';var h=w.hole,m='lwm'+(MK++);
 return '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><defs><mask id="'+m+'"><rect width="100" height="100" fill="#fff"/><circle cx="'+h[0]+'" cy="'+h[1]+'" r="'+h[2]+'" fill="#000"/></mask></defs><g mask="url(#'+m+')">'+
  w.ops.map(function(o){return o.w?'<path d="'+o.d+'" fill="none" stroke="currentColor" stroke-width="'+o.w+'"/>':'<path d="'+o.d+'"/>';}).join('')+'</g>'+(lit?'<circle cx="'+h[0]+'" cy="'+h[1]+'" r="'+n2(h[2]*.5)+'"/>':'')+'</svg>';}
/* the wanderer a spire shows: by its region (0 for I .. 6 for VII), or the one asked for */
function forRegion(r){if(force)return BY[force];return L[Math.max(0,Math.min(L.length-1,r|0))];}
window.LAB_WANDERERS={list:L,by:BY,force:force,forRegion:forRegion,runs:runs,svg:svg};
})();
