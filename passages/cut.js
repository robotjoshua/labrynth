/* LAB•RYNTH: THE WALL CUTTER (2026-11-23; concepts/LABRYNTH_wall_cutter.md, page concepts/wall_cutter/). The generator
   that turns a work of wisdom into its cut in a wall, and the laser's schedule for cutting it. Pure functions, no DOM:
   the game (index.html, gmCut*) and the concept page both load this file. It needs LAB_SCRIPT (app/passages/script.js).

   LAB_CUT.plan(text, opt) -> the cut:
     opt.kind   'point' (a short saying, cut once, simply) or 'passage' (a story wall, lasered the first time);
                left out: 'point' up to 64 letters, else 'passage'
     opt.W,opt.H the panel in cubes (default: point 1 by .4, passage 2.5 by .64, the sizes the game and the Reader use)
     opt.foot   the panel's foot over the floor (point: centred on eye height .5; passage .15, as GM_WORDS.pz)
     opt.depth  the cut's depth in modules (default .5)
     opt.voice  {dur, s:[sentence starts], e:[sentence ends]} (a LAB_VOICE.walls entry): the laser keeps its time
   The cut is: m (cube per module), d (depth in cubes), the panel, every glyph's cells (in the order the Corridors walker
   digs them), every cell's place on the face in cubes (u to the right, v up from the floor), its edges that face the
   wall's stone (for the drawn depth), and, for a passage, t: when the beam cuts it.

   LAB_CUT.depth(cut, eye, at) -> what to draw this frame, all on the face plane in cubes:
     {floor:[[u0,v0,u1,v1]...], strips:{up:[],down:[],left:[],right:[]} (quads [u,v x4], by which way the inner face
     looks)}. eye is {u,v,n} (n: the eye's distance out from the face); at(i) is cell i's depth now, 0 to 1 (left out: 1).
     This is THE DRAWN DEPTH: no hole in the wall's mesh. Through a cell's mouth you see its floor shifted by the
     parallax s = d (P - eye) / n; where the shifted point would leave the letter, you see the inner face of that edge
     instead. So each cell is its floor, and each edge of the letter whose inner face turns toward you is a strip as wide
     as the shift across it. Exact for a straight groove; at an inside corner it is out by less than a pixel. */
var LAB_CUT=(function(){'use strict';
/* THE SQUARE (owner, 2026-11-23: "THE PARAGRAPH TEXT NEEDS TO BE A SQUARE FORMAT. IT SHOULD LOOK LIKE A SQUARE"): a
   passage is a square block, .8 cube on a side with its middle at .47 (the middle of the wall that is drawn), every line
   the same width (justified: the extra room goes between the words, the word dot kept in the middle of its gap) and as
   many lines as make the block as tall as it is wide. `wide` is the layout the game has now (2.5 by .64, centred lines) */
var DEF={point:{W:1,H:.4,foot:.5-.2},passage:{W:.8,H:.8,foot:.07,square:1},wide:{W:2.5,H:.64,foot:.15}},SEC0=1.2,LPS=14/* GM_WORDS.sec0, .lps: the reading's own pace with no voice */;
var LH=5,LG=3,MARG=4/* LAB_SCRIPT's: a line is 5 modules, 3 between lines; 2 modules clear round the block */;
function letters(t){return t.replace(/[^A-Za-z0-9]/g,'').length;}
/* the text as words: each word its tokens (an end wall rides on its word), and whether a word dot follows it */
function words(text){var T=LAB_SCRIPT.tokens(text),G=LAB_SCRIPT.GAPM,W=[],cur=null;
 T.forEach(function(t){if(t.ch===' '){if(cur){cur.dot=t;cur=null;}return;}
  if(!cur){cur={t:[],w:0,dot:null};W.push(cur);}cur.w+=(cur.t.length?G:0)+LAB_SCRIPT.glyph(t.ch).w;cur.t.push(t);if(t.ch==='.')cur=null;});
 W.forEach(function(w,i){w.sep=i<W.length-1?(w.dot?G+1+G:G):0;});return W;}
/* the fewest-widest break into lines no wider than cap; returns the lines as [from, to) word ranges */
function breakAt(W,cap){var L=[],a=0,w=0,i;for(i=0;i<W.length;i++){var add=(i>a?W[i-1].sep:0)+W[i].w;if(i>a&&w+add>cap){L.push([a,i]);a=i;w=W[i].w;}else w+=add;}L.push([a,W.length]);return L;}
function lineW(W,r){var w=0,i;for(i=r[0];i<r[1];i++)w+=W[i].w+(i<r[1]-1?W[i].sep:0);return w;}
/* KERNED (the points, owner 2026-11-23 of a wisdom wall: "THE TEXT IS TOO SPACED OUT. AND THE TEXT IS TOO BIG. IT SHOULD
   FIT NICELY WITH THE TEXT TO SQUARE AMOUNT EQUAL. PERFECT KERNING"): a saying is cut on THE GRID below, KERN.gap
   modules between signs (the script's own is 2), its lines KERN.lead apart at most and at least (as near the gap as the
   square allows); one letter size for every saying (plan's opt.mod) */
var KERN={gap:1.5,lead:[1.25,3]};
/* THE GRID (stoichedon, as Greek inscriptions were cut): every sign one slot of 5 modules, KERN.gap between slots, the
   word dot and the end wall each a slot of their own and in its middle; lines break anywhere, even inside a word (the
   subtitle says the words), so every line is the same width and every gap the same. The columns N that make the block
   most nearly square with the last line most nearly full; the lines are spaced to make it exactly square; a short last
   line is set in the middle */
function grid(text,S){var T=LAB_SCRIPT.tokens(text),K=KERN.gap,best=null,N;if(!T.length)return {m:S/10,glyphs:[],Wm:1};
 function lay(N){var at=[],c=0,r=0;T.forEach(function(t){if(t.ch===' '&&c===0)return;at.push([t,c,r]);if(++c===N){c=0;r++;}});return {at:at,R:r+(c>0?1:0),last:c};}
 for(N=4;N<=40;N++){var q=lay(N);if(q.R<2)continue;var Wm=N*5+(N-1)*K,lead=(Wm-5*q.R)/(q.R-1);if(lead<KERN.lead[0]||lead>KERN.lead[1])continue;
  var bad=(q.last?(N-q.last)/N:0)*10+Math.abs(lead-K)*.5/* the lines as far apart as the letters */+(q.at.length&&q.at[q.at.length-1][0].ch===' '?2:0);
  if(!best||bad<best.bad)best={bad:bad,q:q,N:N,Wm:Wm,lead:lead,K:K};}
 if(!best){var n=Math.max(2,Math.ceil(Math.sqrt(T.length))),q2=lay(n);best={q:q2,N:n,Wm:n*5+(n-1)*K,lead:Math.max(1,(n*5+(n-1)*K-5*q2.R)/Math.max(1,q2.R-1)),K:K};}
 var out=[],k=0,R=best.q.R,sh=best.q.last?(best.N-best.q.last)*(5+best.K)/2:0/* the last line, short, in the middle */;
 best.q.at.forEach(function(a){var t=a[0],G=LAB_SCRIPT.glyph(t.ch);out.push({x:MARG/2+a[1]*(5+best.K)+(5-G.w)/2+(a[2]===R-1?sh:0),y:MARG/2+a[2]*(5+best.lead),G:G,ci:t.ci,ch:t.ch,k:k++});});
 return {m:S/(best.Wm+MARG),glyphs:out,g:best.lead,rows:best.q.R,Wm:best.Wm,cols:best.N};}
function square(text,S,tight){if(tight)return grid(text,S);var G=LAB_SCRIPT.GAPM,W=words(text),best=null,n;if(!W.length)return {m:S/10,glyphs:[]};
 var lo0=Math.max.apply(null,W.map(function(w){return w.w;}));
 for(n=2;n<=60;n++){/* the narrowest width that takes the text in n lines */
  var lo=lo0,hi=lineW(W,[0,W.length]),L;while(lo<hi){var mid=(lo+hi)>>1;if(breakAt(W,mid).length<=n)hi=mid;else lo=mid+1;}
  /* a little wider than the narrowest too, so no line is left with one word (it could not reach the square's edge) */
  for(var cap=lo;cap<=lo+24;cap++){L=breakAt(W,cap);var r=L.length;if(r<2||r>n)continue;var Wm=Math.max.apply(null,L.map(function(q){return lineW(W,q);})),g=(Wm-LH*r)/(r-1),gap=0,one=0;
   L.forEach(function(q){var c=q[1]-q[0],u=0,i;if(c<2)one++;for(i=q[0];i<q[1];i++)u+=(W[i].t.length-1)+(i<q[1]-1?3:0);gap=Math.max(gap,u?(Wm-lineW(W,q))/u:99);});
   /* the gap between lines that makes the block square, kept near the script's own 3; no lone words; no wide holes in a line */
   var bad=Math.abs(g-LG)*2+(g<2?10:0)+(g>4.5?10:0)+one*100+gap*1.5;if(!best||bad<best.bad)best={bad:bad,L:L,Wm:Wm,g:g};}}
 var m=S/(best.Wm+MARG),out=[],k=0;
 /* the extra room of a line goes to its gaps: a gap between words takes three shares, a gap between letters one, so a
    line of few words does not open holes */
 var WS=3;
 best.L.forEach(function(q,li){var y=MARG/2+li*(LH+best.g),c=q[1]-q[0],extra=best.Wm-lineW(W,q),x=MARG/2,i,units=0;
  for(i=q[0];i<q[1];i++)units+=(W[i].t.length-1)+(i<q[1]-1?WS:0);var per=units?extra/units:0,lp=per,wp=per*WS/* each gap between letters, between words, opens by */;
  if(!units)x+=extra/2;/* one letter alone: in the middle */
  for(i=q[0];i<q[1];i++){var wd=W[i];wd.t.forEach(function(t,ti){var Gl=LAB_SCRIPT.glyph(t.ch);out.push({x:x,y:y,G:Gl,ci:t.ci,ch:t.ch,k:k++});x+=Gl.w+(ti<wd.t.length-1?G+lp:0);});
   if(i<q[1]-1){var sp=wd.sep+wp;if(wd.dot){var dg=LAB_SCRIPT.glyph(' ');out.push({x:x+(sp-1)/2,y:y,G:dg,ci:wd.dot.ci,ch:' ',k:k++});}x+=sp;}}});
 return {m:m,glyphs:out,g:best.g,rows:best.L.length,Wm:best.Wm};}
function plan(text,opt){opt=opt||{};var kind=opt.kind||(letters(text)<=64?'point':'passage'),D=DEF[opt.shape==='wide'&&kind==='passage'?'wide':kind],SQ=opt.square!=null?!!opt.square:!!D.square,W=opt.W||D.W,H=SQ?W:opt.H||D.H,
  foot=opt.foot!=null?opt.foot:D.foot,dm=opt.depth!=null?opt.depth:.5,pan=SQ?square(text,W,!!opt.tight):LAB_SCRIPT.panel(text,W,H),m=pan.m,cells=[],glyphs=[],k,
  top=foot+H;
 /* opt.mod: one letter size for every saying (a module of opt.mod), so the square is as big as its text needs and no
    bigger than W; centred on opt.mid when given. A long saying that would pass W is made to fit W */
 if(SQ&&opt.mod){m=Math.min(opt.mod,pan.m);var s0=m*(pan.Wm+MARG),c0=foot+H/2;W=H=s0;foot=opt.mid!=null?opt.mid-s0/2:c0-s0/2;top=foot+H;}
 /* opt.square: a point laid out as the passages are, a justified square W on a side (owner, 2026-11-24, of a wisdom wall:
    "SHOUD BE SQUARE TOO"); opt.scan: a point given the laser's time too (THE READER scans it, cell by cell, as it is read) */
 pan.glyphs.forEach(function(gl){if(gl.ch===' ')return;var G=gl.G,i0=cells.length,set={};
  G.cells.forEach(function(c){set[c[0]+','+c[1]]=1;});
  G.cells.forEach(function(c,ci){var x=gl.x+c[0],y=gl.y+c[1],e=[];
   /* the four sides of the cell that the stone closes (the neighbour is not cut): o is the way out, into the stone */
   if(!set[c[0]+','+(c[1]-1)])e.push('up');if(!set[c[0]+','+(c[1]+1)])e.push('down');if(!set[(c[0]-1)+','+c[1]])e.push('left');if(!set[(c[0]+1)+','+c[1]])e.push('right');
   cells.push({g:glyphs.length,u0:x*m,u1:(x+1)*m,v1:top-y*m,v0:top-(y+1)*m,e:e,ci:gl.ci});});
  glyphs.push({ch:gl.ch,ci:gl.ci,k:gl.k,x:gl.x,y:gl.y,c0:i0,c1:cells.length});});
 var cut={kind:kind,shape:SQ?'square':kind==='passage'?'wide':'point',text:text,m:m,d:dm*m,dm:dm,W:W,H:H,foot:foot,cells:cells,glyphs:glyphs,lines:new Set(pan.glyphs.map(function(g){return g.y;})).size};
 if(kind==='passage'||opt.scan)schedule(cut,opt.voice);
 return cut;}
/* THE LASER'S TIME: each sentence is cut while it is read: over its voice's span, or at the reading's own pace. In a
   sentence each glyph takes a share by its cells, plus a short travel between glyphs (the beam is dimmed and does not
   cut while it moves). Every cell gets t, the moment the beam reaches it */
function schedule(cut,voice){var S=LAB_SCRIPT.sentences(cut.text),rng=[],c0=0,T=[],dur=0;
 S.forEach(function(s){var a=cut.text.indexOf(s,c0);rng.push([a,a+s.length]);c0=a+s.length;});
 if(voice&&voice.s&&voice.s.length===S.length){S.forEach(function(_,j){T.push([voice.s[j],voice.e?voice.e[j]:(voice.s[j+1]||voice.dur)]);});dur=voice.dur;}
 else S.forEach(function(s){var a=dur+SEC0*.5,b=dur+SEC0+letters(s)/LPS;T.push([a,b-SEC0*.3]);dur=b;});
 var TRAVEL=1.6/* a move between glyphs costs as much as this many cells */;
 S.forEach(function(_,j){var G=cut.glyphs.filter(function(g){return g.ci>=rng[j][0]&&g.ci<rng[j][1];});if(!G.length)return;
  var units=G.reduce(function(n,g){return n+(g.c1-g.c0)+TRAVEL;},0),per=(T[j][1]-T[j][0])/units,t=T[j][0];
  G.forEach(function(g){g.sent=j;t+=TRAVEL*per;g.t0=t;for(var i=g.c0;i<g.c1;i++){cut.cells[i].t=t;t+=per;}g.t1=t;});});
 cut.dur=dur;cut.sent=T;
 /* the beam's path: cell to cell; a jump (the walker going back down a corridor, or to the next glyph) is a travel */
 return cut;}
/* where the beam is at time t: {u,v, on (cutting) or travelling, i the cell} or null when it rests */
function beam(cut,t){var C=cut.cells,lo=0,hi=C.length-1,i;if(!C.length||C[0].t==null||t<C[0].t-.25||t>C[hi].t+.15)return null;
 while(lo<hi){var mid=(lo+hi+1)>>1;if(C[mid].t<=t)lo=mid;else hi=mid-1;}i=lo;
 var a=C[i],b=C[i+1],ca=[(a.u0+a.u1)/2,(a.v0+a.v1)/2];if(t<a.t)return {u:ca[0],v:ca[1],on:0,i:-1};
 if(!b)return {u:ca[0],v:ca[1],on:1,i:i};
 var cb=[(b.u0+b.u1)/2,(b.v0+b.v1)/2],f=Math.min(1,(t-a.t)/Math.max(1e-4,b.t-a.t)),adj=Math.abs(cb[0]-ca[0])+Math.abs(cb[1]-ca[1])<cut.m*1.01;
 if(adj)return {u:ca[0]+(cb[0]-ca[0])*f,v:ca[1]+(cb[1]-ca[1])*f,on:1,i:i};
 /* a travel: the beam burns its cell first (the first half), then swings to the next, dimmed */
 if(f<.5)return {u:ca[0],v:ca[1],on:1,i:i};var g=(f-.5)*2;g=g*g*(3-2*g);return {u:ca[0]+(cb[0]-ca[0])*g,v:ca[1]+(cb[1]-ca[1])*g,on:0,i:i};}
function depth(cut,eye,at){var out={floor:[],strips:{up:[],down:[],left:[],right:[]},hot:[]},C=cut.cells,i;
 for(i=0;i<C.length;i++){var c=C[i],k=at?at(i):1;if(k<=0)continue;out.floor.push(i);
  var d=cut.d*k,pu=(c.u0+c.u1)/2,pv=(c.v0+c.v1)/2,su=d*(pu-eye.u)/eye.n,sv=d*(pv-eye.v)/eye.n,m=cut.m,w;
  /* the shift s carries the ray on, into the stone: the inner face of a side is seen when s runs toward that side */
  c.e.forEach(function(side){
   if(side==='right'&&su>0){w=Math.min(m,su);out.strips.right.push([c.u1-w,c.v0,c.u1,c.v0,c.u1,c.v1,c.u1-w,c.v1]);}
   else if(side==='left'&&su<0){w=Math.min(m,-su);out.strips.left.push([c.u0,c.v0,c.u0+w,c.v0,c.u0+w,c.v1,c.u0,c.v1]);}
   else if(side==='up'&&sv>0){w=Math.min(m,sv);out.strips.up.push([c.u0,c.v1-w,c.u1,c.v1-w,c.u1,c.v1,c.u0,c.v1]);}
   else if(side==='down'&&sv<0){w=Math.min(m,-sv);out.strips.down.push([c.u0,c.v0,c.u1,c.v0,c.u1,c.v0+w,c.u0,c.v0+w]);}});}
 return out;}
/* what it costs: the drawn depth's triangles at worst (every cell, and the half of the edges that can face you) */
function cost(cut){var e=cut.cells.reduce(function(n,c){return n+c.e.length;},0);return {cells:cut.cells.length,edges:e,tris:2*cut.cells.length+e/*half the edges, two triangles each*/};}
return {plan:plan,beam:beam,depth:depth,cost:cost,letters:letters,DEF:DEF};})();
