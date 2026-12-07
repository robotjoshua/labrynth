/* ================= CUBE MAZE STUDIO — CORE ENGINE (DOM-free) ================= */
var CMS = (globalThis.CMS_SRC=function(){/* named (2026-11-21) so the page can hand its text to its workers (preSpawn in index.html): from a file: page Chrome will not let a worker importScripts this file */
'use strict';
function xmur3(str){var h=1779033703^str.length;for(var i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19;}return function(){h=Math.imul(h^(h>>>16),2246822507);h=Math.imul(h^(h>>>13),3266489909);return (h^=h>>>16)>>>0;};}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function makeRng(seed){var f=mulberry32(xmur3(String(seed))());return{f:f,i:function(a,b){if(b<a)return a;return a+Math.floor(f()*(b-a+1));},p:function(x){return f()<x;},pick:function(arr){return arr[Math.floor(f()*arr.length)];}};}

var DEFAULTS={mode:'cluster',seed:'atelier-01',grid:10,levels:4,density:0.55,complexity:0.5,variation:0.45,conn:0.25,vconn:0.4,ladders:0.25,pads:0.15,corridor:4,openWalls:0.2,slab:0.1,footprint:'square',symmetry:'none'};
var FOOTPRINTS={square:'Square',circle:'Circle',L:'L-shape',U:'U-shape',cross:'Cross',court:'Courtyard',T:'T-shape'};
var SYMS={none:'None',mirror:'Mirror',mirror2:'Mirror both ways',rot4:'Rotational'};
var SHAPE_EXEMPT={rings:1,spiral:1};
function maskFn(name,N){if(!name||name==='square'||!FOOTPRINTS[name])return null;var c=N/2;return function(x,y){var u=(x+.5-c)/c,v=(y+.5-c)/c;switch(name){case 'circle':return u*u+v*v<=1.02;case 'L':return u<-.1||v<-.1;case 'U':return !(Math.abs(u)<.36&&v>-.25);case 'cross':return Math.abs(u)<.38||Math.abs(v)<.38;case 'court':return Math.max(Math.abs(u),Math.abs(v))>.42;case 'T':return v>.3||Math.abs(u)<.36;}return true;};}
var MODES={grid:'Cube Grid',vertical:'Vertical Labyrinth',cluster:'Architectural Cluster',sparse:'Sparse Structure',impossible:'Impossible Building',section:'Sectional Maze',kit:'Hallway Network',spiral:'Spiral Tower',ziggurat:'Ziggurat',towers:'Towers & Bridges',bars:'Crossed Bars',rings:'Concentric Rings',branch:'Branching',babel:'Babel Tower'};
var DIR4=[[1,0],[0,1],[-1,0],[0,-1]];
var SHAPE_MASK={hall:5,corner:3,tee:7,cross:15,dead:1};
var SHAPE_NAME={hall:'Straight hall',corner:'Corner',tee:'T-junction',cross:'Crossing',dead:'Dead end'};
function rotMask(m,r){r=((r%4)+4)%4;return((m<<r)|(m>>(4-r)))&15;}
function shapeOfMask(m){var n=0;for(var i=0;i<4;i++)if(m&(1<<i))n++;if(!n)return null;if(n===1)return 'dead';if(n===2)return(m===5||m===10)?'hall':'corner';if(n===3)return 'tee';return 'cross';}
var WALL_STATES=['full','door','window','half','none'];
var BOUND=40, ZBOUND=16;

function ck(x,y,z){return x+','+y+','+z;}
function clampI(v,a,b){v=Math.round(+v);if(!isFinite(v))v=a;return Math.max(a,Math.min(b,v));}
function clampF(v,a,b){v=+v;if(!isFinite(v))v=a;return Math.max(a,Math.min(b,v));}
function vol(r){return r.w*r.d*r.h;}
function buildOcc(rooms){var m=new Map();for(var n=0;n<rooms.length;n++){var r=rooms[n];for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)m.set(ck(x,y,z),r);}return m;}
function parseKey(k){var p=k.slice(2).split(',').map(Number);return k[0]==='X'?{ax:'X',P:p[0],a:p[1],z:p[2]}:{ax:'Y',P:p[1],a:p[0],z:p[2]};}
function mkKey(ax,P,a,z){return ax==='X'?'X:'+P+','+a+','+z:'Y:'+a+','+P+','+z;}
function keyCells(ax,P,a,z){return ax==='X'?[[P-1,a,z],[P,a,z]]:[[a,P-1,z],[a,P,z]];}
function bkey(c1,c2){if(c1[0]!==c2[0])return 'X:'+Math.max(c1[0],c2[0])+','+c1[1]+','+c1[2];return 'Y:'+c1[0]+','+Math.max(c1[1],c2[1])+','+c1[2];}
function UF(){var p=new Map();function f(x){var r=x;while(p.has(r)&&p.get(r)!==r)r=p.get(r);var c=x;while(c!==r){var n=p.get(c);p.set(c,r);c=n;}return r;}return{find:f,union:function(a,b){var ra=f(a),rb=f(b);if(ra!==rb)p.set(ra,rb);}};}
function cellBoundaryKeys(x,y,z){return['X:'+x+','+y+','+z,'X:'+(x+1)+','+y+','+z,'Y:'+x+','+y+','+z,'Y:'+x+','+(y+1)+','+z];}

/* ---------------- GENERATION ---------------- */
function fits(G,x,y,z,w,d,h,b){b=b||[0,0,G.N,G.N];if(x<b[0]||y<b[1]||x+w>b[2]||y+d>b[3]||z<0||z+h>G.L)return false;if(G.mask){for(var mj=y;mj<y+d;mj++)for(var mi=x;mi<x+w;mi++)if(!G.mask(mi,mj,z+h-1))return false;}for(var k=z;k<z+h;k++)for(var j=y;j<y+d;j++)for(var i=x;i<x+w;i++)if(G.occ.has(ck(i,j,k)))return false;return true;}
function addRoom(G,x,y,z,w,d,h,type,b){if(!fits(G,x,y,z,w,d,h,b))return null;var r={id:G.nextId++,x:x,y:y,z:z,w:w,d:d,h:h,type:type||'room'};G.rooms.push(r);for(var k=z;k<z+h;k++)for(var j=y;j<y+d;j++)for(var i=x;i<x+w;i++)G.occ.set(ck(i,j,k),r);return r;}
function supportCount(G,x,y,z,w,d){if(z===0)return w*d;var c=0;for(var j=y;j<y+d;j++)for(var i=x;i<x+w;i++)if(G.occ.has(ck(i,j,z-1)))c++;return c;}

function addRun(G,horiz,fixed,u0,u1,z,type){
 var out=[],u=u0;function ok(u){var x=horiz?u:fixed,y=horiz?fixed:u;return x>=0&&y>=0&&x<G.N&&y<G.N&&(!G.mask||G.mask(x,y,z))&&!G.occ.has(ck(x,y,z));}
 while(u<u1){while(u<u1&&!ok(u))u++;var s0=u;while(u<u1&&ok(u))u++;if(u>s0){var r=horiz?addRoom(G,s0,fixed,z,u-s0,1,1,type):addRoom(G,fixed,s0,z,1,u-s0,1,type);if(r)out.push(r);}}
 return out;
}
function grow(G,o){
 var R=G.rng,mine=[],filled=0;
 function tryPlace(x,y,z,w,d,h,type){
  if(o.support&&z>0){var c=supportCount(G,x,y,z,w,d);if(c===0)return null;if(c<Math.ceil(w*d/2)&&!R.p(o.cant))return null;}
  return addRoom(G,x,y,z,w,d,h,type,o.bounds);
 }
 var r0=null;
 for(var t=0;t<16&&!r0;t++){var w0=t>8?1:R.i(1,o.maxS),d0=t>8?1:R.i(1,o.maxS);r0=addRoom(G,o.start[0]-(t?R.i(0,2):0),o.start[1]-(t?R.i(0,2):0),o.start[2],w0,d0,1,'room',o.bounds);}
 if(!r0&&G.mask){var bx=o.bounds;for(var t2=0;t2<80&&!r0;t2++)r0=addRoom(G,R.i(bx[0],bx[2]-1),R.i(bx[1],bx[3]-1),o.start[2],1,1,1,'room',bx);}
 if(!r0)return mine;
 mine.push(r0);filled+=vol(r0);
 var tries=0,maxT=o.target*30+60;
 while(filled<o.target&&tries<maxT){
  tries++;
  var base=mine[Math.floor(R.f()*mine.length)];
  var w,d,h=1,type='room';
  if(R.p(o.corridorP)){var len=R.i(2,Math.max(2,G.s.corridor));if(R.p(.5)){w=len;d=1;}else{w=1;d=len;}type='corridor';}
  else{var hiS=o.maxS+1,loS=Math.min(2,hiS);w=R.i(loS,hiS);d=R.i(loS,hiS);/* rooms of two cubes and up: space for a proper staircase */if(G.L>1&&R.p(o.tallP))h=R.i(2,Math.max(2,Math.min(o.maxH||2,G.L)));}
  var side=(G.L>1&&R.p(o.vbias))?(R.p(.8)?4:5):R.i(0,3);
  var x,y,z;
  if(side<4){
   z=base.z+R.i(0,base.h-1);
   if(side===0){x=base.x+base.w;y=base.y+R.i(1-d,base.d-1);}
   else if(side===1){x=base.x-w;y=base.y+R.i(1-d,base.d-1);}
   else if(side===2){y=base.y+base.d;x=base.x+R.i(1-w,base.w-1);}
   else{y=base.y-d;x=base.x+R.i(1-w,base.w-1);}
  }else{x=base.x+R.i(1-w,base.w-1);y=base.y+R.i(1-d,base.d-1);z=side===4?base.z+base.h:base.z-h;}
  var r=tryPlace(x,y,z,w,d,h,type);
  if(r){mine.push(r);filled+=vol(r);}
 }
 return mine;
}

/* fill what is free of a plot with the largest rooms that fit, instead of single cubes */
function fillRect(G,x,y,w,d,z){
 for(var j=y;j<y+d;j++)for(var i=x;i<x+w;i++){
  if(!fits(G,i,j,z,1,1,1))continue;
  var ww=1,dd=1;while(i+ww<x+w&&fits(G,i+ww,j,z,1,1,1))ww++;
  while(j+dd<y+d&&fits(G,i,j+dd,z,ww,1,1))dd++;
  addRoom(G,i,j,z,ww,dd,1,((ww>=3&&dd===1)||(dd>=3&&ww===1))?'corridor':'room');}
}
function bsp(R,x,y,w,d,maxS,out,cx){
 /* never cuts a strip narrower than two cubes, so its rooms are two wide wherever the plot allows */
 var m=Math.max(2,maxS),canX=w>=4,canY=d>=4;
 if((!canX&&!canY)||(w<=m+1&&d<=m+1&&R.p(.35+.35*(1-cx)))){out.push([x,y,w,d]);return;}
 var alongX=canX&&canY?(w>d?true:w<d?false:R.p(.5)):canX;
 if(alongX){var c=R.i(2,w-2);bsp(R,x,y,c,d,maxS,out,cx);bsp(R,x+c,y,w-c,d,maxS,out,cx);}
 else{var c2=R.i(2,d-2);bsp(R,x,y,w,c2,maxS,out,cx);bsp(R,x,y+c2,w,d-c2,maxS,out,cx);}
}

var GEN={
 grid:function(G){
  var N=G.N,L=G.L,s=G.s,R=G.rng;
  var pEmpty=0.06+(1-s.density)*0.55,want=new Set();
  var mid=Math.floor(N/2);
  for(var y=0;y<N;y++)for(var x=0;x<N;x++){
   var h=0;
   if(!R.p(pEmpty)||(x===mid&&y===mid)){h=1+Math.floor(Math.pow(R.f(),0.55+(1-s.complexity)*1.3)*L);h=Math.min(L,h);}
   for(var z=0;z<h;z++)want.add(ck(x,y,z));
  }
  function free(i,j,k){return want.has(ck(i,j,k))&&!G.occ.has(ck(i,j,k));}
  function allFree(x,y,w,d,z){if(x+w>N||y+d>N)return false;for(var j=y;j<y+d;j++)for(var i=x;i<x+w;i++)if(!free(i,j,z))return false;return true;}
  for(var z2=0;z2<L;z2++)for(var y2=0;y2<N;y2++)for(var x2=0;x2<N;x2++){
   if(!free(x2,y2,z2))continue;
   var w=1,d=1,hh=1,bl=z2>0?G.occ.get(ck(x2,y2,z2-1)):null;
   /* a room stacked on a wider one takes the same footprint, so a staircase between them has room; otherwise cubes
      merge into two-cube and four-cube rooms more often than they used to */
   if(bl&&bl.x===x2&&bl.y===y2&&(bl.w>1||bl.d>1)&&R.p(.75)&&allFree(x2,y2,bl.w,bl.d,z2)){w=bl.w;d=bl.d;}
   else if(R.p(.2+s.variation*.5)&&allFree(x2,y2,2,2,z2)){w=2;d=2;}
   else if(R.p(.35+s.variation*.6)&&allFree(x2,y2,2,1,z2))w=2;
   else if(R.p(.35+s.variation*.6)&&allFree(x2,y2,1,2,z2))d=2;
   if(z2+1<L&&R.p(s.complexity*.22)){var ok=true;for(var j=y2;j<y2+d;j++)for(var i=x2;i<x2+w;i++)if(!free(i,j,z2+1))ok=false;if(ok)hh=2;}
   addRoom(G,x2,y2,z2,w,d,hh,'room');
  }
  /* pair up most of the single cubes that are left side by side */
  var gone=new Set();
  G.rooms.forEach(function(r){if(gone.has(r.id)||r.w*r.d*r.h!==1||!R.p(.75))return;
   var o=[[1,0],[0,1]].map(function(q){return G.occ.get(ck(r.x+q[0],r.y+q[1],r.z));}).filter(function(q){return q&&q!==r&&!gone.has(q.id)&&q.w*q.d*q.h===1;})[0];if(!o)return;
   gone.add(o.id);if(o.x>r.x)r.w=2;else r.d=2;G.occ.set(ck(o.x,o.y,o.z),r);});
  if(gone.size)G.rooms=G.rooms.filter(function(r){return !gone.has(r.id);});
 },
 cluster:function(G){
  var N=G.N,L=G.L,s=G.s,st=Math.max(0,Math.floor(N/2)-1);
  grow(G,{start:[st,st,0],bounds:[0,0,N,N],target:Math.max(4,Math.round(s.density*N*N*L*.5)),vbias:L>1?.16+.22*s.complexity:0,support:true,cant:.1+s.complexity*.35,maxS:1+Math.round(s.variation*3),maxH:2,tallP:L>1?s.complexity*.25:0,corridorP:.06+s.complexity*.16});
 },
 vertical:function(G){
  var N=G.N,L=G.L,s=G.s;var Rg=Math.max(3,Math.min(N,Math.ceil(N*.55)));var o0=Math.floor((N-Rg)/2);
  var st=o0+Math.floor(Rg/2)-1;
  grow(G,{start:[st,st,0],bounds:[o0,o0,o0+Rg,o0+Rg],target:Math.max(4,Math.round(s.density*Rg*Rg*L*.7)),vbias:L>1?.5:0,support:true,cant:.2,maxS:1+Math.round(s.variation*2),maxH:3,tallP:L>1?.12+.25*s.complexity:0,corridorP:.05});
 },
 sparse:function(G){
  var N=G.N,L=G.L,s=G.s,R=G.rng;
  var M=Math.max(2,Math.min(7,2+Math.floor(N/4)+(s.complexity>.6?1:0)));
  var rad=Math.max(1,Math.floor(N/7)),centers=[],minD=N/2.6;
  for(var t=0;t<400&&centers.length<M;t++){
   var cx=R.i(rad,N-1-rad),cy=R.i(rad,N-1-rad);
   if(centers.every(function(c){return Math.abs(c[0]-cx)+Math.abs(c[1]-cy)>=minD;})&&(!G.mask||G.mask(cx,cy)))centers.push([cx,cy]);
   if(t%100===99)minD*=.8;
  }
  centers.forEach(function(c){
   var b=[Math.max(0,c[0]-rad),Math.max(0,c[1]-rad),Math.min(N,c[0]+rad+1),Math.min(N,c[1]+rad+1)];
   var area=(b[2]-b[0])*(b[3]-b[1]);
   grow(G,{start:[c[0],c[1],0],bounds:b,target:Math.max(2,Math.round(area*L*(.25+.5*s.density))),vbias:L>1?.4:0,support:true,cant:.25,maxS:1+Math.round(s.variation*2),maxH:2,tallP:L>1?s.complexity*.2:0,corridorP:0});
  });
  G.preferHigh=true;
 },
 impossible:function(G){
  var N=G.N,L=G.L,s=G.s,R=G.rng;
  var count=Math.round(5+s.density*N*Math.max(2,L)*.3+s.complexity*L),placed=0;
  for(var t=0;t<count*8&&placed<count;t++){
   var q=R.f(),w,d,h;
   if(q<.28){w=1;d=1;h=R.i(Math.min(2,L),Math.min(L,4));}
   else if(q<.55){var len=R.i(2,Math.max(2,Math.round(2+s.variation*4)));if(R.p(.5)){w=len;d=1;}else{w=1;d=len;}h=1;}
   else if(q<.8){w=2;d=2;h=L>1&&R.p(.5)?2:1;}
   else{w=1;d=1;h=1;}
   w=Math.min(w,N);d=Math.min(d,N);h=Math.min(h,L);
   var x=R.i(0,N-w),y=R.i(0,N-d),z=R.i(0,L-h);
   if(G.rooms.length&&L>1&&R.p(.55)){var bs=R.pick(G.rooms);x=Math.max(0,Math.min(N-w,bs.x+R.i(1-w,bs.w-1)));y=Math.max(0,Math.min(N-d,bs.y+R.i(1-d,bs.d-1)));z=R.p(.7)?bs.z+bs.h:bs.z-h;if(z<0||z+h>L)z=R.i(0,L-h);}
   var type=(((w>1&&d===1)||(d>1&&w===1))&&h===1&&R.p(.5))?'corridor':'room';
   if(addRoom(G,x,y,z,w,d,h,type))placed++;
  }
  var fc=2+Math.floor(s.complexity*4);
  for(var i=0;i<fc;i++){var fw=R.i(2,Math.max(2,Math.min(4,N))),fd=R.i(2,Math.max(2,Math.min(4,N))),fh=R.i(1,Math.max(1,Math.min(3,L))),fr={x:R.i(0,Math.max(0,N-fw)),y:R.i(0,Math.max(0,N-fd)),z:R.i(0,Math.max(0,L-fh)),w:fw,d:fd,h:fh};
   /* ONE PIECE TO A PLACE (owner, 2026-11-19): a frame is not stood in cubes another frame has (two frames crossing drew
      their shared beams twice). Drawn as before, so the seed's stream and everything after it are unchanged */
   if(!G.frames.some(function(q){return fr.x<q.x+q.w&&q.x<fr.x+fr.w&&fr.y<q.y+q.d&&q.y<fr.y+fr.d&&fr.z<q.z+q.h&&q.z<fr.z+fr.h;}))G.frames.push(fr);}
  G.preferHigh=true;
 },
 kit:function(G){
  genKit(G);
 },
 spiral:function(G){
  var N=G.N,L=G.L,s=G.s,R=G.rng,c=Math.floor(N/2),rad=Math.max(1,Math.min(c,N-1-c));
  var cs=rad>=3?2:1,co=c-(cs>1?1:0);
  addRoom(G,co,co,0,cs,cs,Math.max(1,Math.min(L,1+Math.round((L-1)*s.complexity))),'room');
  function ring(rd,off){
   var x0=c-rd,y0=c-rd,x1=c+rd,y1=c+rd,C=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
   for(var i=0;i<L;i++){
    var a=C[(i+off)%4],b=C[(i+off+1)%4],rx=Math.min(a[0],b[0]),ry=Math.min(a[1],b[1]),w=Math.abs(a[0]-b[0])+1,d=Math.abs(a[1]-b[1])+1;
    if(!addRoom(G,rx,ry,i,w,d,1,'corridor'))continue;
    var len=Math.max(w,d);
    for(var k=1;k<len-1;k++){
     if(!R.p(s.density*.75))continue;
     var px=w>1?rx+k:rx,py=d>1?ry+k:ry,sw=R.i(2,2+Math.round(s.variation*2)),sd=R.i(2,2+Math.round(s.variation*2)),outward=R.p(.3+s.complexity*.35),qx,qy;
     if(w>1){var inY=ry===y0?1:-1;if(outward)inY=-inY;qx=px-Math.floor((sw-1)/2);qy=inY>0?py+1:py-sd;}
     else{var inX=rx===x0?1:-1;if(outward)inX=-inX;qy=py-Math.floor((sd-1)/2);qx=inX>0?px+1:px-sw;}
     if(addRoom(G,qx,qy,i,sw,sd,1,'room'))k+=Math.max(sw,sd)-1;
    }
   }
  }
  ring(rad,0);if(rad>=4&&s.complexity>.45)ring(rad-2,2);
  G.preferHigh=true;
 },
 babel:function(G){
  /* THE TOWER (owner, 2026-11-23: "a round tower of Babel that had a large dome on top"; concepts/LABRYNTH_babel_tower.md):
     three round drums, each a third of the storeys and a cube narrower all round than the one below (13, 11 and 9 across
     on a 13 grid), every storey filled with rooms inside its drum, so each drum stands as one round mass. Its own mask,
     by storey, holds for everything after it (connect, the stairs' growing): the steps in are terraces open to the sky */
  var N=G.N,L=G.L,s=G.s,R=G.rng,c=N/2,T=Math.max(1,Math.ceil(L/3)),maxS=1+Math.round(s.variation*3);
  G.mask=function(x,y,z){var r=c-Math.min(2,Math.floor((z==null?0:z)/T)),u=x+.5-c,v=y+.5-c;return u*u+v*v<=r*r*1.02;};
  /* THE DOME ROOM and THE RAMP (2026-11-23): the top storey is left empty (storyTower makes it one round room), and the
     middle drum's top storey has a hall along its south face, where the bridge comes in and the ramp's first flight leaves */
  var hz=2*T-1,hy=-1,hx0=N,hx1=-1,hx;for(var yy=0;yy<N;yy++)for(hx=0;hx<N;hx++)if(G.mask(hx,yy,hz)&&yy>=hy){if(yy>hy){hy=yy;hx0=N;hx1=-1;}hx0=Math.min(hx0,hx);hx1=Math.max(hx1,hx);}
  if(hz<L-1&&hy>=0)addRoom(G,hx0,hy,hz,hx1-hx0+1,1,1,'room');
  for(var z=0;z<L-1;z++){var rects=[];bsp(R,0,0,N,N,maxS,rects,s.complexity);
   for(var n=0;n<rects.length;n++){var q=rects[n];if(fits(G,q[0],q[1],z,q[2],q[3],1))addRoom(G,q[0],q[1],z,q[2],q[3],1,((q[2]>=3&&q[3]===1)||(q[3]>=3&&q[2]===1))?'corridor':'room');else fillRect(G,q[0],q[1],q[2],q[3],z);}}
 },
 ziggurat:function(G){
  var N=G.N,L=G.L,s=G.s,R=G.rng,maxS=1+Math.round(s.variation*3);
  var step=Math.max(1,Math.round((N/2-1)/Math.max(1,L-1)*(.6+.6*s.complexity)));
  for(var z=0;z<L;z++){
   var ins=Math.min(Math.floor((N-1)/2),z*step),x0=ins,x1=N-ins;if(x1-x0<1)break;
   var span=x1-x0,mid=x0+Math.floor((span-1)/2);
   if(span>=3)addRun(G,z%2===0,mid,x0,x1,z,'corridor');
   var rects=[];bsp(R,x0,x0,span,span,maxS,rects,s.complexity);
   rects.forEach(function(q){
    if(R.p((1-s.density)*(z?.35:.2)))return;
    if(fits(G,q[0],q[1],z,q[2],q[3],1)){var h=(z+1<L&&R.p(.12*s.complexity)&&fits(G,q[0],q[1],z,q[2],q[3],2))?2:1;addRoom(G,q[0],q[1],z,q[2],q[3],h,'room');}
    else fillRect(G,q[0],q[1],q[2],q[3],z);
   });
  }
 },
 towers:function(G){
  var N=G.N,L=G.L,s=G.s,R=G.rng,T=[];
  var count=Math.max(2,Math.min(14,2+Math.round(s.density*N*N/14)+Math.round(s.complexity*2)));
  for(var t=0;t<count*15&&T.length<count;t++){
   var sz=(N>=6&&R.p(.55+.45*s.variation))?2:1,x=R.i(0,N-sz),y=R.i(0,N-sz);
   if(!fits(G,x,y,0,sz,sz,1))continue;
   if(T.some(function(o){return !(x+sz+1<=o.x||o.x+o.s+1<=x||y+sz+1<=o.y||o.y+o.s+1<=y);}))continue;
   var ht=Math.max(1,Math.min(L,R.i(Math.ceil(L*.4),L))),z=0;
   while(z<ht){var h=(R.p(s.complexity*.25)&&z+2<=ht)?2:1;addRoom(G,x,y,z,sz,sz,h,'room');z+=h;}
   T.push({x:x,y:y,s:sz,h:ht});
  }
  var pairs=[];for(var i=0;i<T.length;i++)for(var j=i+1;j<T.length;j++)pairs.push([Math.abs(T[i].x-T[j].x)+Math.abs(T[i].y-T[j].y)+R.f()*2,i,j]);
  pairs.sort(function(a,b){return a[0]-b[0];});
  var want=Math.round(T.length*(.8+s.conn*1.5)),placed=0;
  for(var n=0;n<pairs.length&&placed<want;n++){
   var A=T[pairs[n][1]],B=T[pairs[n][2]],zm=Math.min(A.h,B.h)-1;if(zm<0)continue;
   var bz=zm-Math.floor(R.f()*R.f()*(zm+1));
   function near(P,Q){var tx=Math.max(P.x,Math.min(P.x+P.s-1,Q.x)),ty=Math.max(P.y,Math.min(P.y+P.s-1,Q.y));return[tx,ty,bz,G.occ.get(ck(tx,ty,bz))];}
   var a=near(A,B),b=near(B,A);if(!a[3]||!b[3])continue;
   if(carve(G,a,b))placed++;
  }
  G.preferHigh=true;
 },
 bars:function(G){
  var N=G.N,L=G.L,s=G.s,R=G.rng,dp=N>=9?2:1;
  for(var z=0;z<L;z++){
   var horiz=z%2===0,spacing=2*dp+1+R.i(1,1+Math.round((1-s.density)*2));
   for(var r0=dp+R.i(0,1);r0<N;r0+=spacing){
    var st=0,en=N;
    if(R.p(.25+.4*(1-s.density)))st=R.i(0,Math.floor(N/3));
    if(R.p(.25+.4*(1-s.density)))en=N-R.i(0,Math.floor(N/3));
    if(en-st<3){st=0;en=N;}
    addRun(G,horiz,r0,st,en,z,'corridor');
    [-1,1].forEach(function(side){
     var a=side<0?r0-dp:r0+1;if(a<0||a+dp>N)return;var u=st;
     while(u<en){var w=Math.min(en-u,R.i(2,2+Math.round(s.variation*2)));if(dp===1)w=Math.min(w,2);
      if(!R.p((1-s.density)*.45)){if(horiz)addRoom(G,u,a,z,w,dp,1,'room');else addRoom(G,a,u,z,dp,w,1,'room');}u+=w;}
    });
   }
  }
 },
 rings:function(G){
  var N=G.N,L=G.L,s=G.s,R=G.rng;G.ownLinks=true;
  var cs=N%2===0?2:1,c0=Math.floor((N-cs)/2);if(N>=7)c0+=R.i(-1,1);var c1=c0+cs-1,K=Math.max(1,Math.min(c0,N-1-c1)),centers=[],kAt=[];
  for(var z=0;z<L;z++){
   var cen=addRoom(G,c0,c0,z,cs,cs,1,'room');centers.push(cen);
   var kMax=Math.max(1,K-Math.floor(z*K/Math.max(1,L)*s.complexity)-(z&&R.p(.3)?1:0));kAt.push(kMax);
   for(var k=1;k<=kMax;k++){
    var x0=c0-k,x1=c1+k,y0=c0-k,y1=c1+k;if(x0<0||x1>=N)break;
    var S=addRoom(G,x0,y0,z,x1-x0+1,1,1,'corridor'),Nn=addRoom(G,x0,y1,z,x1-x0+1,1,1,'corridor'),W=addRoom(G,x0,y0+1,z,1,y1-y0-1,1,'corridor'),E=addRoom(G,x1,y0+1,z,1,y1-y0-1,1,'corridor');
    if(!S||!Nn||!W||!E)continue;
    var J=[[S,W,[x0,y0],[x0,y0+1]],[S,E,[x1,y0],[x1,y0+1]],[Nn,W,[x0,y1],[x0,y1-1]],[Nn,E,[x1,y1],[x1,y1-1]]],bar=R.p(1-s.conn*.8)?R.i(0,3):-1;
    J.forEach(function(j,ji){if(ji!==bar)G.links.push({kind:'door',a:j[0].id,b:j[1].id,key:bkey([j[2][0],j[2][1],z],[j[3][0],j[3][1],z])});});
    var gaps=1+(R.p(s.conn)?1:0)+(R.p(s.conn*.5)?1:0),made=0;
    for(var g=0;g<gaps*6&&made<gaps;g++){
     var sd=R.i(0,3),oc,ic;
     if(sd===0){var gx=R.i(x0+1,x1-1);oc=[gx,y0];ic=[gx,y0+1];}else if(sd===1){gx=R.i(x0+1,x1-1);oc=[gx,y1];ic=[gx,y1-1];}
     else if(sd===2){var gy=R.i(y0+1,y1-1);oc=[x0,gy];ic=[x0+1,gy];}else{gy=R.i(y0+1,y1-1);oc=[x1,gy];ic=[x1-1,gy];}
     var ro=G.occ.get(ck(oc[0],oc[1],z)),ri=G.occ.get(ck(ic[0],ic[1],z));if(!ro||!ri||ro===ri)continue;
     var key=bkey([oc[0],oc[1],z],[ic[0],ic[1],z]);if(G.links.some(function(l){return l.key===key;}))continue;
     G.links.push({kind:'door',a:ro.id,b:ri.id,key:key});made++;
    }
   }
  }
  for(var zc=0;zc<L;zc++){
   var kk=kAt[zc],ox0=c0-kk,ox1=c1+kk,nCh=Math.round(s.variation*4+s.density*2),tries=0;
   while(nCh>0&&tries++<40){
    var sd2=R.i(0,3),sz2=R.i(1,1+Math.round(s.variation)),pos=R.i(ox0+1,ox1-1),cx,cy,ix,iy;
    if(sd2===0){cx=pos;cy=ox0-sz2;ix=pos;iy=ox0;}else if(sd2===1){cx=pos;cy=ox1+1;ix=pos;iy=ox1;}else if(sd2===2){cx=ox0-sz2;cy=pos;ix=ox0;iy=pos;}else{cx=ox1+1;cy=pos;ix=ox1;iy=pos;}
    var ring=G.occ.get(ck(ix,iy,zc));if(!ring)continue;
    var ch=addRoom(G,cx,cy,zc,sz2,sz2,1,'room');if(!ch)continue;
    var nx=sd2===0?ix:sd2===1?ix:sd2===2?ix-1:ix+1,ny=sd2===0?iy-1:sd2===1?iy+1:iy;
    G.links.push({kind:'door',a:ring.id,b:ch.id,key:bkey([ix,iy,zc],[nx,ny,zc])});nCh--;
   }
  }
  for(var z2=0;z2<L-1;z2++){
   var lo,up,x,y;
   if(z2%2===0||cs===2){x=cs===2&&z2%2?c1:c0;y=x;lo=centers[z2];up=centers[z2+1];}
   else{x=c0-1;y=c0-1;lo=G.occ.get(ck(x,y,z2));up=G.occ.get(ck(x,y,z2+1));}
   if(lo&&up&&lo!==up)G.links.push({kind:'stair',a:lo.id,b:up.id,x:x,y:y,z:z2,dir:R.i(0,3),side:R.i(0,1)});
  }
 },
 branch:function(G){
  var N=G.N,L=G.L,s=G.s,R=G.rng,c=Math.floor(N/2),hx=c,hy=c;
  if(!addRoom(G,c,c,0,1,1,1,'room')){var best=null,bd=1e9;for(var yy=0;yy<N;yy++)for(var xx=0;xx<N;xx++){if(G.mask&&!G.mask(xx,yy))continue;var dd=Math.abs(xx-c)+Math.abs(yy-c);if(dd<bd){bd=dd;best=[xx,yy];}}if(!best||!addRoom(G,best[0],best[1],0,1,1,1,'room'))return;hx=best[0];hy=best[1];}
  var limit=Math.max(6,Math.round(N*N*Math.min(L,6)*.12*(.3+s.density))),maxDepth=2+Math.round(s.complexity*4),queue=[],guard=0;
  for(var i=0;i<4;i++)queue.push({x:hx,y:hy,z:0,dir:i,depth:0});
  while(queue.length&&G.rooms.length<limit&&guard++<3000){
   var nd=queue.splice(R.i(0,Math.min(queue.length-1,2)),1)[0],d=DIR4[nd.dir],z=nd.z,run=null,len=R.i(2,Math.max(2,s.corridor));
   for(var l=len;l>=1&&!run;l--){var sx=d[0]>0?nd.x+1:d[0]<0?nd.x-l:nd.x,sy=d[1]>0?nd.y+1:d[1]<0?nd.y-l:nd.y;run=addRoom(G,sx,sy,z,d[0]?l:1,d[1]?l:1,1,'corridor');if(run)len=l;}
   if(!run)continue;
   var ex=nd.x+d[0]*len,ey=nd.y+d[1]*len,sz=R.i(2,2+Math.round(s.variation*2));
   var rx=d[0]>0?ex+1:d[0]<0?ex-sz:ex-Math.floor((sz-1)/2),ry=d[1]>0?ey+1:d[1]<0?ey-sz:ey-Math.floor((sz-1)/2);
   var room=addRoom(G,rx,ry,z,sz,sz,1,'room');
   if(nd.depth>=maxDepth)continue;
   [(nd.dir+1)%4,(nd.dir+3)%4,nd.dir].forEach(function(k){
    var p=k===nd.dir?.35+.3*s.complexity:.45+.35*s.complexity;if(!R.p(p))return;
    var o;if(!room)o=[ex,ey];else{var m=Math.floor(sz/2);o=k===0?[rx+sz-1,ry+m]:k===1?[rx+m,ry+sz-1]:k===2?[rx,ry+m]:[rx+m,ry];}
    var cz=z;
    if(z+1<L&&R.p(.25+.6*s.vconn)){var land=addRoom(G,o[0],o[1],z+1,1,1,1,'room')||G.occ.get(ck(o[0],o[1],z+1));if(land&&land.z===z+1)cz=z+1;}
    queue.push({x:o[0],y:o[1],z:cz,dir:k,depth:nd.depth+1});
   });
  }
  G.preferHigh=true;
 },
 section:function(G){
  var N=G.N,L=G.L,s=G.s,R=G.rng;
  var D=Math.max(2,Math.min(N,Math.round(N*.4)+1)),y0=Math.floor((N-D)/2),maxS=1+Math.round(s.variation*4);
  for(var z=0;z<L;z++){
   var rects=[];bsp(R,0,y0,N,D,maxS,rects,s.complexity);
   for(var n=0;n<rects.length;n++){
    var q=rects[n],x=q[0],y=q[1],w=q[2],d=q[3];
    if(z>0&&R.p((1-s.density)*.3))continue;
    if(fits(G,x,y,z,w,d,1)){
     var h=1;if(z+1<L&&R.p(.1+s.complexity*.22)&&fits(G,x,y,z,w,d,2))h=2;
     addRoom(G,x,y,z,w,d,h,((w>=3&&d===1)||(d>=3&&w===1))?'corridor':'room');
    }else fillRect(G,x,y,w,d,z);
   }
  }
 }
};

function genKit(G){
 var N=G.N,L=G.L,s=G.s,R=G.rng;G.ownLinks=true;
 var straightP=Math.min(.9,Math.max(0,(s.corridor-2)/8*.85)),lev=[],prev=null,prevStart=null;
 function k2(x,y){return x+','+y;}
 for(var z=0;z<L;z++){
  var inset=Math.min(Math.floor((N-2)/2),Math.floor(z*N*.05*s.complexity)),lo=inset,hi=N-inset,start;
  if(prev&&prev.length){
   var cand=prev.filter(function(p){return p[0]>=lo&&p[0]<hi&&p[1]>=lo&&p[1]<hi&&!(prevStart&&p[0]===prevStart[0]&&p[1]===prevStart[1]);});
   if(!cand.length){lo=0;hi=N;cand=prev.filter(function(p){return !(prevStart&&p[0]===prevStart[0]&&p[1]===prevStart[1]);});if(!cand.length)cand=prev;}
   start=R.pick(cand);
  }else{start=[R.i(lo,hi-1),R.i(lo,hi-1)];for(var t9=0;t9<300&&G.mask&&!G.mask(start[0],start[1]);t9++)start=[R.i(lo,hi-1),R.i(lo,hi-1)];}
  var vis=new Set([k2(start[0],start[1])]),stack=[[start[0],start[1],-1]],adj=new Map();adj.set(k2(start[0],start[1]),new Set());
  while(stack.length){
   var cur=stack[stack.length-1],opts=[];
   for(var i=0;i<4;i++){var nx=cur[0]+DIR4[i][0],ny=cur[1]+DIR4[i][1];if(nx<lo||ny<lo||nx>=hi||ny>=hi||vis.has(k2(nx,ny))||(G.mask&&!G.mask(nx,ny)))continue;opts.push(i);}
   if(!opts.length){stack.pop();continue;}
   var di=(cur[2]>=0&&opts.indexOf(cur[2])>=0&&R.p(straightP))?cur[2]:R.pick(opts);
   var ax=cur[0]+DIR4[di][0],ay=cur[1]+DIR4[di][1],ka=k2(cur[0],cur[1]),kb=k2(ax,ay);
   vis.add(kb);adj.set(kb,new Set([ka]));adj.get(ka).add(kb);stack.push([ax,ay,di]);
  }
  adj.forEach(function(nb,k){var p=k.split(',').map(Number);[[1,0],[0,1]].forEach(function(d){var nk=k2(p[0]+d[0],p[1]+d[1]);if(adj.has(nk)&&!nb.has(nk)&&R.p(s.conn*.22)){nb.add(nk);adj.get(nk).add(k);}});});
  var target=Math.max(2,Math.round(adj.size*(.18+.8*s.density)*(1-.05*z))),sk=k2(start[0],start[1]),guard=0;
  while(adj.size>target&&guard++<5000){
   var leaves=[];adj.forEach(function(nb,k){if(nb.size<=1&&k!==sk)leaves.push(k);});if(!leaves.length)break;
   var nrem=Math.max(1,Math.min(leaves.length,Math.ceil((adj.size-target)/4)));
   for(var q=0;q<nrem&&adj.size>target&&leaves.length;q++){var lk=leaves.splice(Math.floor(R.f()*leaves.length),1)[0],nbs=adj.get(lk);if(!nbs||nbs.size>1)continue;nbs.forEach(function(o){adj.get(o).delete(lk);});adj.delete(lk);}
  }
  lev.push({z:z,adj:adj,start:start});prev=[];adj.forEach(function(nb,k){prev.push(k.split(',').map(Number));});prevStart=start;
 }
 var group=new Map();
 /* stair halls: where the next level starts, two hallway cubes in line become one small room on both floors, so the
    main staircase between the levels can be a long flight instead of a steep one in a single cube */
 for(var zs=0;zs<lev.length-1;zs++){var sp=lev[zs+1].start,A0=lev[zs].adj,A1=lev[zs+1].adj,ks=k2(sp[0],sp[1]);
  if(!A0.has(ks)||!A1.has(ks)||group.has(ck(sp[0],sp[1],zs))||group.has(ck(sp[0],sp[1],zs+1)))continue;
  for(var di2=0;di2<4;di2++){var qx=sp[0]+DIR4[di2][0],qy=sp[1]+DIR4[di2][1],kq=k2(qx,qy);
   if(!A0.has(kq)||!A1.has(kq)||!A0.get(ks).has(kq)||!A1.get(ks).has(kq)||group.has(ck(qx,qy,zs))||group.has(ck(qx,qy,zs+1)))continue;
   for(var zz=zs;zz<=zs+1;zz++){var g2={x:Math.min(sp[0],qx),y:Math.min(sp[1],qy),w:Math.abs(qx-sp[0])+1,d:Math.abs(qy-sp[1])+1};group.set(ck(sp[0],sp[1],zz),g2);group.set(ck(qx,qy,zz),g2);}
   break;}}
 lev.forEach(function(Lv){var keys=Array.from(Lv.adj.keys()),tries=Math.round(keys.length*(.03+.09*s.variation));
  for(var t=0;t<tries;t++){var p=R.pick(keys).split(',').map(Number),w=R.i(2,2+Math.round(s.variation*2)),d=R.i(2,2+Math.round(s.variation*2)),x0=p[0]-R.i(0,w-1),y0=p[1]-R.i(0,d-1),ok=true,xx,yy;
   for(yy=y0;yy<y0+d&&ok;yy++)for(xx=x0;xx<x0+w&&ok;xx++)if(!Lv.adj.has(xx+','+yy)||group.has(ck(xx,yy,Lv.z)))ok=false;
   if(ok){var gs=new Set();for(yy=y0;yy<y0+d;yy++)for(xx=x0;xx<x0+w;xx++)gs.add(xx+','+yy);var st0=[x0+','+y0],sn=new Set(st0);while(st0.length){var cu=st0.pop();Lv.adj.get(cu).forEach(function(o){if(gs.has(o)&&!sn.has(o)){sn.add(o);st0.push(o);}});}if(sn.size!==gs.size)ok=false;}
   if(!ok)continue;var rect={x:x0,y:y0,w:w,d:d};for(yy=y0;yy<y0+d;yy++)for(xx=x0;xx<x0+w;xx++)group.set(ck(xx,yy,Lv.z),rect);}
 });
 var cellRoom=new Map();
 lev.forEach(function(Lv){Lv.adj.forEach(function(nb,k){var p=k.split(',').map(Number),ckey=ck(p[0],p[1],Lv.z);if(cellRoom.has(ckey))return;var g=group.get(ckey),r;
  if(g){r=addRoom(G,g.x,g.y,Lv.z,g.w,g.d,1,'room');if(r){for(var yy=g.y;yy<g.y+g.d;yy++)for(var xx=g.x;xx<g.x+g.w;xx++)cellRoom.set(ck(xx,yy,Lv.z),r);return;}}
  r=addRoom(G,p[0],p[1],Lv.z,1,1,1,'room');if(r)cellRoom.set(ckey,r);});});
 var seen=new Set();
 lev.forEach(function(Lv){Lv.adj.forEach(function(nb,k){var p=k.split(',').map(Number);nb.forEach(function(o){var q=o.split(',').map(Number),a=cellRoom.get(ck(p[0],p[1],Lv.z)),b=cellRoom.get(ck(q[0],q[1],Lv.z));if(!a||!b||a===b)return;var pk=Math.min(a.id,b.id)+'|'+Math.max(a.id,b.id);if(seen.has(pk))return;seen.add(pk);G.links.push({kind:'door',a:a.id,b:b.id,key:bkey([p[0],p[1],Lv.z],[q[0],q[1],Lv.z])});});});});
 var used=new Set();
 function stair(x,y,z){var lk=ck(x,y,z),uk=ck(x,y,z+1);if(used.has(lk)||used.has(uk))return false;var a=cellRoom.get(lk),b=cellRoom.get(uk);if(!a||!b||a===b)return false;used.add(lk);used.add(uk);G.links.push({kind:'stair',a:a.id,b:b.id,x:x,y:y,z:z,dir:R.i(0,3),side:R.i(0,1)});return true;}
 for(var z2=0;z2<lev.length-1;z2++)stair(lev[z2+1].start[0],lev[z2+1].start[1],z2);
 for(var z3=0;z3<lev.length-1;z3++){var up=lev[z3+1].adj,cs=[];lev[z3].adj.forEach(function(nb,k){if(up.has(k))cs.push(k.split(',').map(Number));});
  var want=Math.round(cs.length*s.vconn*.07*Math.min(1,s.conn*2.5)),placed=0;while(placed<want&&cs.length){var c=cs.splice(Math.floor(R.f()*cs.length),1)[0];if(stair(c[0],c[1],z3))placed++;}}
}
function comps(rooms,links,walls){
 var uf=UF();
 for(var i=0;i<links.length;i++)uf.union(links[i].a,links[i].b);
 if(walls){var occ=buildOcc(rooms);for(var k in walls){var s=walls[k];if(s!=='none'&&s!=='door')continue;var q=parseKey(k),c=keyCells(q.ax,q.P,q.a,q.z);var r1=occ.get(ck(c[0][0],c[0][1],c[0][2])),r2=occ.get(ck(c[1][0],c[1][1],c[1][2]));if(r1&&r2&&r1!==r2)uf.union(r1.id,r2.id);}}
 var g=new Map();
 rooms.forEach(function(r){var key=uf.find(r.id);if(!g.has(key))g.set(key,[]);g.get(key).push(r);});
 var arr=Array.from(g.values());
 arr.forEach(function(a){a.cells=a.reduce(function(s,r){return s+vol(r);},0);});
 arr.sort(function(a,b){return b.cells-a.cells;});
 return arr;
}

function connect(G){
 var R=G.rng,s=G.s,occ=G.occ;G.links=[];
 var pairs=new Map();
 function P(a,b){var lo=a.id<b.id?a:b,hi=a.id<b.id?b:a,k=lo.id+'|'+hi.id,p=pairs.get(k);if(!p){p={a:lo,b:hi,h:[],v:[]};pairs.set(k,p);}return p;}
 occ.forEach(function(r,k){
  var c=k.split(',').map(Number),x=c[0],y=c[1],z=c[2];
  var ex=occ.get(ck(x+1,y,z));if(ex&&ex!==r)P(r,ex).h.push('X:'+(x+1)+','+y+','+z);
  var ey=occ.get(ck(x,y+1,z));if(ey&&ey!==r)P(r,ey).h.push('Y:'+x+','+(y+1)+','+z);
  if(z===r.z+r.h-1&&r.type!=='bridge'){var up=occ.get(ck(x,y,z+1));if(up&&up!==r&&up.z===z+1)P(r,up).v.push([x,y,z,r.id,up.id]);}
 });
 var uf=UF();
 var vb=(s.mode==='vertical'?1.6:s.mode==='impossible'?1.3:1)*s.vconn;
 var list=Array.from(pairs.values());
 /* doors first. A staircase goes in only where two floors would not otherwise be joined, and then between the pair
    of rooms with space for a long flight; the Vertical connections slider adds extras afterwards */
 function roomy(p){var v=p.v;if(!v.length||(p.a.id===v[0][3]?p.a:p.b).h!==1)return false;for(var i=0;i<v.length;i++)for(var j=i+1;j<v.length;j++)if(Math.abs(v[i][0]-v[j][0])+Math.abs(v[i][1]-v[j][1])===1)return true;return false;}
 list.forEach(function(p){p.w=p.h.length?R.f():1.2+R.f()-(roomy(p)?.6:0);});
 list.sort(function(a,b){return a.w-b.w;});
 var usedStair=new Set();
 function makeLink(p,preferV){
  var useV=p.v.length&&(!p.h.length||preferV===true);
  if(useV){
   var opts=p.v.filter(function(c){return !usedStair.has(ck(c[0],c[1],c[2]));});
   if(opts.length){var c=R.pick(opts);usedStair.add(ck(c[0],c[1],c[2]));G.links.push({kind:'stair',a:c[3],b:c[4],x:c[0],y:c[1],z:c[2],dir:R.i(0,3),side:R.i(0,1)});return true;}
   if(!p.h.length)return false;
  }
  if(!p.h.length)return false;
  G.links.push({kind:'door',a:p.a.id,b:p.b.id,key:R.pick(p.h)});return true;
 }
 list.forEach(function(p){if(uf.find(p.a.id)!==uf.find(p.b.id)){if(makeLink(p)){uf.union(p.a.id,p.b.id);p.used=true;}}});
 list.forEach(function(p){
  if(p.used)return;
  if(p.h.length&&R.p(s.conn*.7)){if(makeLink(p,false))p.used=true;}
 });
 /* enough stairs for the size of each floor: about one for every 20 cubes of the smaller of the two floors at the
    default Vertical connections setting (the slider scales it), each new one as far from the others as it can be
    and, given the choice, between rooms with space for a long flight */
 var area=[],vAt=[];occ.forEach(function(r,k){var z=+k.split(',')[2];area[z]=(area[z]||0)+1;});
 G.links.forEach(function(l){if(l.kind==='stair')(vAt[l.z]=vAt[l.z]||[]).push([l.x,l.y]);});
 for(var z=0;z<G.L-1;z++){if(!area[z]||!area[z+1])continue;
  var need=Math.max(1,Math.round(Math.min(area[z],area[z+1])/20*(vb/.4))),have=vAt[z]=vAt[z]||[];
  var cand=list.filter(function(p){return !p.used&&p.v.length&&p.v[0][2]===z;});
  while(have.length<need&&cand.length){var bi=0,bsc=-1e9;
   cand.forEach(function(p,i){var c=p.v[0],dmin=have.reduce(function(m,h){return Math.min(m,Math.abs(h[0]-c[0])+Math.abs(h[1]-c[1]));},8),sc=dmin+(roomy(p)?4:0)+R.f();if(sc>bsc){bsc=sc;bi=i;}});
   var pk=cand.splice(bi,1)[0],n0=G.links.length;
   if(makeLink(pk,true)){pk.used=true;var nl=G.links[n0];if(nl&&nl.kind==='stair')have.push([nl.x,nl.y]);}}}
}

function cellsOf(rooms){var out=[];rooms.forEach(function(r){for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)out.push([x,y,z,r]);});return out;}
function sample(R,arr,n){if(arr.length<=n)return arr;var out=[];for(var i=0;i<n;i++)out.push(arr[Math.floor(R.f()*arr.length)]);return out;}
function carve(G,a,b){
 var R=G.rng,orders=R.p(.5)?['x','y']:['y','x'],z=a[2];
 for(var oi=0;oi<2;oi++){
  var ord=orders[oi],path=[[a[0],a[1]]],x=a[0],y=a[1];
  var stepX=function(){while(x!==b[0]){x+=Math.sign(b[0]-x);path.push([x,y]);}};
  var stepY=function(){while(y!==b[1]){y+=Math.sign(b[1]-y);path.push([x,y]);}};
  if(ord==='x'){stepX();stepY();}else{stepY();stepX();}
  var mid=path.slice(1,-1);
  if(mid.some(function(p){return G.occ.has(ck(p[0],p[1],z))||p[0]<0||p[1]<0||p[0]>=G.N||p[1]>=G.N||(G.mask&&!G.mask(p[0],p[1],z));}))continue;
  var ra=a[3],rb=b[3];
  if(!mid.length){G.links.push({kind:'door',a:ra.id,b:rb.id,key:bkey([a[0],a[1],z],[b[0],b[1],z])});return true;}
  var runs=[],cur=[mid[0]];
  for(var i=1;i<mid.length;i++){var p=mid[i],q=mid[i-1],axis=p[0]!==q[0]?'x':'y',curAxis=cur.length>1?(cur[1][0]!==cur[0][0]?'x':'y'):axis;if(axis===curAxis)cur.push(p);else{runs.push(cur);cur=[p];}}
  runs.push(cur);
  var runRooms=runs.map(function(run){var xs=run.map(function(p){return p[0];}),ys=run.map(function(p){return p[1];});var x0=Math.min.apply(null,xs),y0=Math.min.apply(null,ys);return addRoom(G,x0,y0,z,Math.max.apply(null,xs)-x0+1,Math.max.apply(null,ys)-y0+1,1,'bridge');});
  if(runRooms.some(function(r){return !r;}))return false;
  var prevRoom=ra,prevCell=[a[0],a[1],z];
  for(var k=0;k<runs.length;k++){var first=runs[k][0];G.links.push({kind:'door',a:prevRoom.id,b:runRooms[k].id,key:bkey(prevCell,[first[0],first[1],z])});var last=runs[k][runs[k].length-1];prevRoom=runRooms[k];prevCell=[last[0],last[1],z];}
  G.links.push({kind:'door',a:prevRoom.id,b:rb.id,key:bkey(prevCell,[b[0],b[1],z])});
  return true;
 }
 return false;
}
function tryBridge(G,A,B){
 var R=G.rng,ca=sample(R,cellsOf(A),90),cb=sample(R,cellsOf(B),90),cand=[];
 for(var i=0;i<ca.length;i++)for(var j=0;j<cb.length;j++){var a=ca[i],b=cb[j];if(a[2]!==b[2])continue;var dist=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);if(!dist)continue;cand.push([dist-(G.preferHigh?a[2]*.7:0)+R.f()*.6,a,b]);}
 cand.sort(function(p,q){return p[0]-q[0];});
 for(var n=0;n<Math.min(16,cand.length);n++)if(carve(G,cand[n][1],cand[n][2]))return true;
 return false;
}
function bridgeComponents(G){
 for(var it=0;it<40;it++){
  var cs=comps(G.rooms,G.links);if(cs.length<=1)return;
  var joined=false;
  for(var ci=1;ci<cs.length&&!joined;ci++)if(tryBridge(G,cs[0],cs[ci]))joined=true;
  if(!joined)return;
 }
}
function pruneUnreachable(G){
 var cs=comps(G.rooms,G.links);if(cs.length<=1)return;
 var keep=new Set(cs[0].map(function(r){return r.id;}));
 G.rooms=G.rooms.filter(function(r){return keep.has(r.id);});
 G.links=G.links.filter(function(l){return keep.has(l.a)&&keep.has(l.b);});
 G.occ=buildOcc(G.rooms);
}
var MX=[-1,0,0,1],MY=[1,0,0,-1],R90=[0,-1,1,0],R180=[-1,0,0,-1],R270=[0,1,-1,0],STAIR_DV=[[1,0],[-1,0],[0,1],[0,-1]];
function dirIndex(v){return v[0]>.5?0:v[0]<-.5?1:v[1]>.5?2:3;}
function symSource(G){
 var sym=G.s.symmetry,h=Math.floor(G.N/2);if(!sym||sym==='none'||SHAPE_EXEMPT[G.s.mode]||G.N<4)return false;
 G.sym={sym:sym,h:h};
 function inSrc(r){return sym==='mirror'?r.x+r.w<=h:(r.x+r.w<=h&&r.y+r.d<=h);}
 var keep=G.rooms.filter(inSrc),ids=new Set(keep.map(function(r){return r.id;}));
 G.rooms=keep;G.occ=buildOcc(keep);G.links=(G.links||[]).filter(function(l){return ids.has(l.a)&&ids.has(l.b);});G.frames=(G.frames||[]).filter(inSrc);
 return true;
}
function adjKey(G,A,B,z){for(var y=A.y;y<A.y+A.d;y++)for(var x=A.x;x<A.x+A.w;x++)for(var i=0;i<4;i++){var nx=x+DIR4[i][0],ny=y+DIR4[i][1];if(G.occ.get(ck(nx,ny,z))===B)return bkey([x,y,z],[nx,ny,z]);}return null;}
function symMirror(G){
 var sym=G.sym.sym,h=G.sym.h,N=G.N,c=N/2,R=G.rng,odd=N%2===1;
 var T=sym==='mirror'?[MX]:sym==='mirror2'?[MX,MY,R180]:[R90,R180,R270];
 var src=G.rooms.slice(),links=G.links.slice(),frames=(G.frames||[]).slice();
 function tp(M,x,y){var u=x-c,v=y-c;return[M[0]*u+M[1]*v+c,M[2]*u+M[3]*v+c];}
 function tCell(M,x,y){var p=tp(M,x+.5,y+.5);return[Math.floor(p[0]),Math.floor(p[1])];}
 function tRect(M,r){var p=tp(M,r.x,r.y),q=tp(M,r.x+r.w,r.y+r.d);return[Math.round(Math.min(p[0],q[0])),Math.round(Math.min(p[1],q[1])),Math.round(Math.abs(q[0]-p[0])),Math.round(Math.abs(q[1]-p[1]))];}
 T.forEach(function(M){
  var idMap=new Map();
  src.forEach(function(r){var q=tRect(M,r),nr=addRoom(G,q[0],q[1],r.z,q[2],q[3],r.h,r.type);if(nr)idMap.set(r.id,nr.id);});
  frames.forEach(function(f){var q=tRect(M,f);G.frames.push({x:q[0],y:q[1],z:f.z,w:q[2],d:q[3],h:f.h});});
  links.forEach(function(l){var a=idMap.get(l.a),b=idMap.get(l.b);if(!a||!b)return;
   if(l.kind==='door'){var pk=parseKey(l.key),cc=keyCells(pk.ax,pk.P,pk.a,pk.z),c1=tCell(M,cc[0][0],cc[0][1]),c2=tCell(M,cc[1][0],cc[1][1]);G.links.push({kind:'door',a:a,b:b,key:bkey([c1[0],c1[1],pk.z],[c2[0],c2[1],pk.z])});}
   else{var cl=tCell(M,l.x,l.y),dv=STAIR_DV[l.dir|0],nd=[M[0]*dv[0]+M[1]*dv[1],M[2]*dv[0]+M[3]*dv[1]],acr=(l.dir|0)<2?[0,1]:[1,0],na=[M[0]*acr[0]+M[1]*acr[1],M[2]*acr[0]+M[3]*acr[1]];
    G.links.push({kind:'stair',a:a,b:b,x:cl[0],y:cl[1],z:l.z,dir:dirIndex(nd),side:(na[0]+na[1])<0?1-(l.side|0):(l.side|0)});}
  });
 });
 if(odd){
  var lines=sym==='mirror'?[['col',h]]:[['col',h],['row',h]];
  for(var z=0;z<G.L;z++){
   var spine=[];
   lines.forEach(function(ln){
    var horiz=ln[0]==='row',f=ln[1],lo=-1,hi=-1;
    function nb(u,sg){return horiz?G.occ.get(ck(u,f+sg,z)):G.occ.get(ck(f+sg,u,z));}
    for(var u=0;u<N;u++)if(nb(u,-1)||nb(u,1)){if(lo<0)lo=u;hi=u;}
    if(lo<0)return;
    addRun(G,horiz,f,lo,hi+1,z,'corridor').forEach(function(run){
     spine.push(run);var len=horiz?run.w:run.d,base=horiz?run.x:run.y,cand=[];
     for(var u2=base;u2<base+len;u2++)if(nb(u2,-1)||nb(u2,1))cand.push(u2);
     var nPick=Math.min(cand.length,1+(R.p(G.s.conn)?1:0)+(cand.length>6&&R.p(.5)?1:0));
     for(var pI=0;pI<nPick;pI++){var u3=cand.splice(Math.floor(R.f()*cand.length),1)[0];
      [-1,1].forEach(function(sg){var o=nb(u3,sg);if(!o)return;var sc=horiz?[u3,f,z]:[f,u3,z],oc=horiz?[u3,f+sg,z]:[f+sg,u3,z];G.links.push({kind:'door',a:run.id,b:o.id,key:bkey(sc,oc)});});}
    });
   });
   for(var i=0;i<spine.length;i++)for(var j=i+1;j<spine.length;j++){var k=adjKey(G,spine[i],spine[j],z);if(k)G.links.push({kind:'door',a:spine[i].id,b:spine[j].id,key:k});}
  }
 }else{
  var axes=sym==='mirror'?['x']:['x','y'],seen=new Set();
  for(var z2=0;z2<G.L;z2++)axes.forEach(function(ax){
   var pairs=new Map();
   for(var u=0;u<N;u++){var c1=ax==='x'?[h-1,u,z2]:[u,h-1,z2],c2=ax==='x'?[h,u,z2]:[u,h,z2],A=G.occ.get(ck(c1[0],c1[1],z2)),B=G.occ.get(ck(c2[0],c2[1],z2));if(!A||!B||A===B)continue;var pk=A.id+'|'+B.id;if(!pairs.has(pk))pairs.set(pk,{a:A.id,b:B.id,keys:[]});pairs.get(pk).keys.push(bkey(c1,c2));}
   var first=true;pairs.forEach(function(pp){if(first||R.p(.45+G.s.conn*.3)){G.links.push({kind:'door',a:pp.a,b:pp.b,key:pp.keys[Math.floor(R.f()*pp.keys.length)]});first=false;}});
  });
 }
}
function canonCell(G,x,y){
 var N=G.N,h=G.sym.h,sym=G.sym.sym;
 if(sym==='mirror')return[x>=N-h?N-1-x:x,y];
 if(sym==='mirror2')return[x>=N-h?N-1-x:x,y>=N-h?N-1-y:y];
 var p=[x,y];for(var i=0;i<4;i++){if(p[0]<h&&p[1]<h)return p;p=[N-1-p[1],p[0]];}return[x,y];
}
function assignExterior(G){
 var R=G.rng,s=G.s,occ=G.occ;G.walls={};
 G.rooms.forEach(function(r){
  for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){
   var nb=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
   for(var n=0;n<4;n++){
    var c=nb[n];if(occ.has(ck(c[0],c[1],z)))continue;
    var key=bkey([x,y,z],[c[0],c[1],z]);if(G.walls[key]!==undefined)continue;
    var st,Rk=R;
    if(G.sym){var a1=canonCell(G,x,y),a2=canonCell(G,c[0],c[1]);if(a1[0]!==a2[0]||a1[1]!==a2[1])Rk=makeRng(s.seed+'|ext|'+bkey([a1[0],a1[1],z],[a2[0],a2[1],z]));}
    if(r.type==='bridge')st='half';
    else if(Rk.f()<s.openWalls)st='none';
    else{var q=Rk.f(),cor=r.type==='corridor';if(q<(cor?.4:.2))st='window';else if(q<(cor?.5:.27)+s.complexity*.1)st='half';else st='full';}
    if(st!=='full')G.walls[key]=st;
   }
  }
 });
}

/* ---------------- STAIR ORIENTATION (walkability) ----------------
 Each stair takes a 0.44-wide band of its cell for the full cell length. Pick the direction and side so the band
 never hugs a doorway, never sits under a door at its high end, and never leaves an upper-floor door opening into
 the stairwell. Deterministic: ties keep the generated orientation. */
function isVert(l){return !!l&&(l.kind==='stair'||l.kind==='ladder');}
/* ---------------- JUMP PADS ----------------
 A jump pad is a third way up: a plate in the middle of its cube's floor, under an opening in the floor above (the opening
 is an ordinary floor opening in model.holes, so you can also drop back down through it). Stepping on the plate throws you
 up through the opening and forward in the pad's direction, onto the floor beside it. link: {kind:'pad',a,b,x,y,z,dir}. */
var PAD={r:.2,half:.23,vz:4.33,vh:.8};
function isPad(l){return !!l&&l.kind==='pad';}
/* ---------------- SCALING ----------------
 In a run you can scale: jump, and while Jump is held in the air you catch the nearest edge ahead that your hands reach
 and pull yourself up onto it (a mantle). Edges are the tops of walls, roofs, the rim of a floor opening, a lift platform.
 All the numbers are here. The walker finds the edge (makeWalker: ledge), the walkthrough plays the climb (povTick: P.mantle).
   reach   how far above the feet the hands catch an edge. With the run's jump (about half a cube) a wall one storey
           high can be caught from the floor; two storeys cannot.
   grab    how far ahead an edge may be
   wait    seconds into a jump before a held Jump starts catching
   rise    seconds to pull up one cube (shorter edges take less), over: seconds to step onto the top
   tops    how much wider than the wall the top of a wall counts as floor, each side, so it can be walked along
   roofs   share of the rooms with nothing above them that get a roof in a run; the rest stay open to the sky
   marks   marks put on roofs, traps: traps put on roofs (roofLayer) */
/* ---------------- MOVES ----------------
 The run's other moves (2.0.0). The walker gives the two things they need: low(on) makes the body a slide's height, and
 wallNear(s) says which way a full wall beside you faces. The walkthrough plays them (povSlide, the kick in povJump).
   walk, run   cubes a second on foot (2.9.0: a tenth slower than the 1.7 and 3.2 they were; flow, sprint, the slide and the vault came down with them; 2026-11-15: a further twentieth, from 1.55 and 2.9)
   ease, stop  how quickly the speed follows the stick while it is pushed and after it is let go (a rate, per second: lower is smoother)
   flow     top running speed at full flow (MOVE.run without). A chain of moves fills the flow, flowT seconds of plain running empties it
   slideT   seconds a slide lasts, slideMin the speed needed to start one, slideH the body's height in it, slideSp its starting speed
   kickUp   the speed up a wall kick gives, kickOut the speed away from the wall, kickN kicks in one flight
   barLen   how far below a bar the feet hang, barPump how hard pushing forward or back drives the swing
   grav     gravity on the body in the air, cubes a second squared (index.html povStep and test/walktest.cjs both step with it)
   jump     the speed up a jump gives in a run (GM_JUMP in index.html): about half a cube high, enough to hop a low wall;
            jumpLow the same in the studio's walkthrough
   airEase  how quickly the speed in the air follows the stick (a rate, per second, as ease) */
/* VAULT: a window is gone through, not climbed. In the air with Jump held and the stick pushed at a window, the body
   tucks to vaultH, goes over the sill and comes out in the air on the far side at vaultSp or the speed it had, whichever
   is more. The walker finds the opening (makeWalker: vault), the walkthrough plays it (povGrab, P.vault in povStep).
   Looking up past vaultUp (radians) asks for the top of the wall instead, as before. */
var MOVE={walk:1.38,/* walk was 1.47 until 2026-11-17 (owner: "tone down the walk speed just a spidge") */run:2.75,ease:6.5,stop:9,vaultH:.3,vaultSp:2.3,vaultUp:.35,sprint:.95,sprintAfter:2.5,sprintIn:.9,barLen:.66,barPump:1.4,flow:3.6,flowT:2,slideT:1.1,slideMin:1.9,slideH:.3,slideSp:3.05,kickUp:2.5,kickOut:2.3,kickN:8,grav:7.5,jump:2.75,jumpLow:1.75,airEase:2.2};
/* HOW A RUN IS SET UP, read by the game (index.html) and by the tests, so neither keeps its own copy:
   build    how a run's building is built, whatever the studio's Build tab says (GM_BUILD in index.html)
   djump    the double jump: one more jump in the air, once a flight (povJump)
   mirGap   cubes between the two roofs of the mirror world (GM_MIR.gap in index.html) */
var GAME_CFG={build:{columns:true,hallMode:'auto',hallWidth:.58,doorWidth:.661},djump:true,mirGap:3};
var CLIMB={reach:.7,grab:.34,wait:.1,rise:.5,over:.18,tops:.06,roofs:.5,marks:2,traps:2,bars:3,per:6,most:10};/* per, most: MORE DIAMONDS WHERE THERE IS MORE ROOF (roofLayer) */
/* THE WEIGHT's cube (2026-11-18, level 27; THE WEIGHT in index.html). s: its half side, h: its height. Set down it fills its
   cube of the grid short of the walls (.05 off each) and stands one storey less a slab, so in a room one storey high it
   fits under the ceiling, and on it a floor two storeys up comes into a jump's reach (a double jump catches 1.71 over the
   feet). weightParts: what a walker is given for one on the cube [x,y,z], grown k of the way: a floor on its top
   (setPlats) and its four faces as a body (setTubes, as THE TUBE's), so it is bumped into, stood on and climbed onto */
var WEIGHT={s:.45,h:.9};
/* THE SPONGE'S HOLES ARE REAL (owner, 2026-11-20: "make holes real"; the Weight is drawn as the Menger sponge). Its middle
   shaft, a third of its side across (.3 grown), runs from top to floor and a body (.16 across) goes down it: the top is
   the four pieces of floor round it (plats) and the shaft's four walls are body, so you drop in, stand on the floor
   under it and jump out. The side tunnels are as wide but a third of its height (.3), under a head, so they stay shut
   to the body, and the smaller holes (a ninth) are narrower than a body: both are left solid */
function weightParts(x,y,z,k){k=k==null?1:k;var s=WEIGHT.s*k,h=WEIGHT.h*k,cx=x+.5,cy=y+.5,x0=cx-s,x1=cx+s,y0=cy-s,y1=cy+s,z1=z+h,q=s/3,a0=cx-q,a1=cx+q,b0=cy-q,b1=cy+q,
  wall=function(ax,ay,bx,by){return{x0:ax,y0:ay,x1:bx,y1:by,z0:z,z1:z1,r:0};};
 return{plat:{x0:x0,y0:y0,x1:x1,y1:y1,z:z1},plats:[{x0:x0,y0:y0,x1:x1,y1:b0,z:z1},{x0:x0,y0:b1,x1:x1,y1:y1,z:z1},{x0:x0,y0:b0,x1:a0,y1:b1,z:z1},{x0:a1,y0:b0,x1:x1,y1:b1,z:z1}],
  body:[wall(x0,y0,x1,y0),wall(x1,y0,x1,y1),wall(x1,y1,x0,y1),wall(x0,y1,x0,y0),wall(a0,b0,a1,b0),wall(a1,b0,a1,b1),wall(a1,b1,a0,b1),wall(a0,b1,a0,b0)]};}
/* which rooms get a roof in a run: about half of those with nothing above them, by the seed. The start and the goal room
   stay open, so there is always a way up at the start and a way down onto the goal. Returns a Set of room ids. */
function gameRoofs(m,solved,seed){var R=makeRng(String(seed)+'::roofs'),out=new Set(),occ=buildOcc(m.rooms.filter(function(r){return r.kind!=='void';}));
 /* a grid window (m.infinity): the room of every monolith stays open and the room you came in by is treated like any other, so a building's roofs do not depend on where you stand */
 var IG=null;if(m.infinity){IG=new Set();m.infinity.goals.forEach(function(g){var gr=g&&occ.get(ck(g.x,g.y,g.z));if(gr)IG.add(gr.id);});}
 /* a journey's window (m.parts): each building draws from its own stream, in its own room order; the bridge gets none */
 var PR=(m.parts||[]).map(function(p){return{p:p,R:makeRng(String(p.seed)+'::roofs')};});
 m.rooms.slice().sort(function(a,b){return a.id-b.id;}).forEach(function(r){if(r.kind==='void')return;var RR=R;if(m.parts){RR=null;PR.forEach(function(q){if(r.id>=q.p.lo&&r.id<=q.p.hi)RR=q.R;});if(!RR)return;}var k=RR.f(),free=false;
  for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)if(!occ.has(ck(x,y,r.z+r.h)))free=true;
  if(r.noroof)return;/* IN SIGHT OF IT (level 39, recipe open): no room roofed, so the House stands over the whole building (the seed's draw taken all the same) */
  if((r.roof||r.lid)&&free){out.add(r.id);return;}/* lid: roofed and nothing else (level 27, recipe roofed) *//* a room made to be roofed (THE LONG CORRIDOR): the seed's draw is taken all the same, so no other room changes */
  if(!free||(IG?IG.has(r.id):(solved&&solved.ok&&(r.id===solved.startRoom||r.id===solved.goalRoom))))return;
  if(k<CLIMB.roofs)out.add(r.id);});
 return out;}
/* what a run puts on roofs: marks, a trap or two, and on a roof-key level the key. Each sits in the middle of a roofed
   cube the walker can stand on, spread by the seed. W is the run's walker. Only on a roof that can be climbed onto
   straight from the floor of a room beside it, so nothing is out of reach (the top of a tower two storeys clear of
   everything gets none). Returns {marks:[[x,y,z]],key:[x,y,z]|null,traps:[{x0,y0,x1,y1,z}]}.
   - marks: CLIMB.marks of them, on different roofs. They are the hidden kind: drawn once you have been on top.
   - key (wantKey): on a roof with no mark where there is one. The level is then a roof-key level: the gate cannot be
     opened without climbing.
   - traps: a square to walk round, on a roof of two cubes or more, never on the cube of a mark or the key. */
function roofLayer(m,roofs,W,seed,wantKey){var R=makeRng(String(seed)+'::roofmarks'),c=[],out=[],res={marks:out,key:null,traps:[],bars:[]};if(!roofs||!roofs.size)return res;
 function upFrom(x,y,k){for(var d=0;d<4;d++)for(var t=.62;t<.8;t+=.08){var px=x+.5+DIR4[d][0]*t,py=y+.5+DIR4[d][1]*t,f=W.floorAt(px,py,k-.5,0);
   if(f==null||k-f>1.05||Math.abs(f-Math.round(f))>.01||W.blocked(px,py,f)||!roomAtPos(m,px,py,f))continue;
   var l=W.ledge({x:px,y:py,z:f+.45},-DIR4[d][0],-DIR4[d][1]);if(l&&Math.abs(l.z-k)<.01)return true;}return false;}
 m.rooms.slice().sort(function(a,b){return a.id-b.id;}).forEach(function(r){if(!roofs.has(r.id)||r.nofurn/* THE FOUR SEATS: nothing on their roofs */||(W.roofNo&&W.roofNo.has(r.id))/* a domed roof (ROOFS AND THE TOP FLOOR) */||(m.settings&&m.settings.lv&&m.settings.lv.upTo&&r.id>=m.settings.lv.upTo))return;var k=r.z+r.h,can=false,xx,yy;
  for(yy=r.y;yy<r.y+r.d&&!can;yy++)for(xx=r.x;xx<r.x+r.w&&!can;xx++)can=upFrom(xx,yy,k);if(!can)return;
  for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var f=W.floorAt(x+.5,y+.5,k+.05,0);if(f!=null&&Math.abs(f-k)<.01&&!roomAtPos(m,x+.5,y+.5,k)&&!W.blocked(x+.5,y+.5,k)&&W.headroom(x+.5,y+.5,k)&&!W.isPit(x+.5,y+.5,k))c.push({q:[x+.5,y+.5,k],r:r.id,k:R.f()});}});
 c.sort(function(a,b){return a.k-b.k;});var used=new Set(),taken=new Set(),i,per=new Map();
 c.forEach(function(q){per.set(q.r,(per.get(q.r)||0)+1);});
 for(i=0;i<c.length&&out.length<CLIMB.marks;i++){if(used.has(c[i].r))continue;used.add(c[i].r);taken.add(c[i]);out.push(c[i].q);}
 if(wantKey){var kq=null;for(i=0;i<c.length&&!kq;i++)if(!used.has(c[i].r))kq=c[i];for(i=0;i<c.length&&!kq;i++)if(!taken.has(c[i]))kq=c[i];if(kq){taken.add(kq);used.add(kq.r);res.key=kq.q;}}
 /* bars: over a gap one cube wide between two roofs at the same height, a bar to catch and swing from, a cube above
    the roofs and square to the way across. {x,y,z} is its middle, (dx,dy) the way across. */
 var RB=makeRng(String(seed)+'::bars'),on=new Set(),bc=[];c.forEach(function(q){on.add(Math.floor(q.q[0])+','+Math.floor(q.q[1])+','+q.q[2]);});
 c.forEach(function(q){var x=Math.floor(q.q[0]),y=Math.floor(q.q[1]),k=q.q[2];for(var d=0;d<2;d++){var dx=DIR4[d][0],dy=DIR4[d][1],mx=x+dx+.5,my=y+dy+.5;
   if(!on.has((x+2*dx)+','+(y+2*dy)+','+k)||on.has((x+dx)+','+(y+dy)+','+k))continue;var mf=W.floorAt(mx,my,k+1.7,0);if(mf==null||mf>k-.5||W.isPit(mx,my,mf))continue;/* the gap has to be one that can be crossed and fallen into */
   var clear=true;for(var u=-.62;u<=.63&&clear;u+=.08)if(W.blocked(mx+dx*u,my+dy*u,k+.05,true)||W.blocked(mx+dx*u,my+dy*u,k+.5,true)||!W.headroom(mx+dx*u,my+dy*u,k+.3)||W.floorAt(mx+dx*u,my+dy*u,k+.3,.1)==null)clear=false;if(!clear)continue;/* nothing in the way from one edge to the other */bc.push({b:{x:mx,y:my,z:k+1,dx:dx,dy:dy},k:RB.f()});}});
 bc.sort(function(a,b){return a.k-b.k;});for(i=0;i<bc.length&&res.bars.length<CLIMB.bars;i++)res.bars.push(bc[i].b);
 var RT=makeRng(String(seed)+'::rooftraps'),tc=c.filter(function(q){return !taken.has(q)&&per.get(q.r)>=2;}).map(function(q){return{q:q,k:RT.f()};}).sort(function(a,b){return a.k-b.k;}),tr=new Set();
 for(i=0;i<tc.length&&res.traps.length<(m.settings&&m.settings.lv&&m.settings.lv.roofTraps!=null?m.settings.lv.roofTraps:CLIMB.traps);i++){var t=tc[i].q;if(tr.has(t.r))continue;tr.add(t.r);res.traps.push({x0:t.q[0]-.23,x1:t.q[0]+.23,y0:t.q[1]-.23,y1:t.q[1]+.23,z:t.q[2]});}
 /* MORE DIAMONDS WHERE THERE IS MORE ROOF (2026-11-25; owner: "when you get the two diamonds on the roof the bird
    comes. lets increase that by the amount of roof space"). A building had CLIMB.marks (2) however much roof it had, and
    one where it had a single roof. Now there is one for every CLIMB.per roofed cubes that can be stood on and climbed
    to (c), CLIMB.most at most, never fewer than there were. The first ones are the ones there were, in the same order
    (res.base of them), and the key, the traps and the bars are picked before the rest, by no new draw of the seed: so
    nothing that was there has moved and a kept game's marks keep their numbers. The rest go on in the seed's own order
    through the roofed cubes, which spreads them by each roof's size (a second on one roof is allowed now), never on
    the key's cube or a trap's, never within a cube of another diamond or the key on the same roof level, and never on
    the cube THE SPIRE's pillar takes (spireSpot, asked here as the run will ask it) */
 res.base=out.length;var want=Math.min(CLIMB.most,Math.floor(c.length/CLIMB.per)),cb=function(q){return Math.floor(q[0])+','+Math.floor(q[1])+','+Math.round(q[2]);},tk=new Set();
 res.traps.forEach(function(t2){tk.add(cb([(t2.x0+t2.x1)/2,(t2.y0+t2.y1)/2,t2.z]));});
 if(want>out.length&&m.rooms.some(function(r){return r.spire;}))(m.parts||[{seed:(m.settings||{}).seed}]).forEach(function(p){var sp=spireSpot(m,W,{marks:out.slice(),base:out.length,key:res.key,traps:res.traps,spots:c},p.seed,null);if(sp){tk.add(cb(sp.pillar));var sw=spireWatcher(m,W,{marks:out.slice(),base:out.length,key:res.key,traps:res.traps,spots:c},sp);if(sw)tk.add(cb([sw.q[0]+.5,sw.q[1]+.5,sw.q[2]]));/* THE WANDERERS: his cube too */}});
 for(i=0;i<c.length&&out.length<want;i++){var e2=c[i],a2=out.concat(res.key?[res.key]:[]),nr=false,j2;if(taken.has(e2)||tk.has(cb(e2.q)))continue;
  for(j2=0;j2<a2.length&&!nr;j2++)nr=a2[j2][2]===e2.q[2]&&Math.abs(a2[j2][0]-e2.q[0])<1.5&&Math.abs(a2[j2][1]-e2.q[1])<1.5;if(nr)continue;taken.add(e2);out.push(e2.q);}
 res.spots=c;/* every roofed cube a mark could take, for THE SPIRE (spireSpot) */
 return res;}
/* THE SPIRE (2026-11-16, agreed with the owner; see GAME_DESIGN.md "The spire"): where a story building whose recipe says
   spire puts its pillar and its pyramid key. m the model (a run's window or the building alone), W its walker, RL what
   roofLayer gave for it, seed the building's own seed (the recipe's), goal the monolith's cube.
   - the pillar: on a roofed cube a mark could take (so it can be climbed to), none of the marks', the key's or the
     traps' cubes, not on a roof with a cut, a top or a crown (W.roofBusy), with nothing built over it; of those, the ones with the most roofed cubes round them (a cube in from
     the roof's edge where there is one), then by the seed;
   - the key: on the floor of a room of the building (not a hallway or a bridge, not the monolith's room), a room with one
     way in where there is one, by the seed.
   The building's rooms are found by r.spire (storyBuilding) and, in a window, by the part with this seed; cubes are put
   in order from the building's own corner, so the same building gives the same spots from every way in. Null if none */
function spireSpot(m,W,RL,seed,goal){var ids=new Set(),P=null,x0=1e9,y0=1e9,i;
 if(m.parts)m.parts.forEach(function(p){if(String(p.seed)===String(seed))P=p;});
 m.rooms.forEach(function(r){if(r.kind==='void'||!r.spire)return;if(P&&(r.id<P.lo||r.id>P.hi))return;if(m.parts&&!P)return;ids.add(r.id);x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);});
 if(!ids.size||!RL||!RL.spots)return null;
 var cube=function(q){return Math.floor(q[0])+','+Math.floor(q[1])+','+Math.round(q[2]);},busy=new Set(),on=new Set();
 (RL.base!=null?(RL.marks||[]).slice(0,RL.base):RL.marks||[])/* the diamonds there always were: the ones more roof adds keep off the pillar's cube, the pillar does not move for them (roofLayer) */.concat(RL.key?[RL.key]:[]).forEach(function(q){busy.add(cube(q));});(RL.traps||[]).forEach(function(t){busy.add(cube([(t.x0+t.x1)/2,(t.y0+t.y1)/2,t.z]));});
 RL.spots.forEach(function(s){if(ids.has(s.r)&&!(W.roofBusy&&W.roofBusy.has(s.r)))on.add(cube(s.q));});
 var pc=[];RL.spots.forEach(function(s){var q=s.q,x=Math.floor(q[0]),y=Math.floor(q[1]),k=Math.round(q[2]);if(!ids.has(s.r)||busy.has(cube(q))||(W.roofBusy&&W.roofBusy.has(s.r)))return;/* not on a roof with a cut, a top or a crown */
  if(roomAtPos(m,x+.5,y+.5,k+.5)||roomAtPos(m,x+.5,y+.5,k+1.5))return;/* the spire's height clear */
  var n=0;DIR4.forEach(function(d){if(on.has((x+d[0])+','+(y+d[1])+','+k))n++;});pc.push({q:[x+.5,y+.5,k],n:n,o:[x-x0,y-y0,k],r:s.r});});
 if(!pc.length)return null;
 var ord=function(a,b){return a.o[2]-b.o[2]||a.o[1]-b.o[1]||a.o[0]-b.o[0];},top=pc.reduce(function(a,c){return Math.max(a,c.n);},0);
 pc=pc.filter(function(c){return c.n===top;}).sort(ord);var pl=pc[Math.floor(makeRng(String(seed)+'::spire').f()*pc.length)];
 var gr=goal?roomAtPos(m,goal.x+.5,goal.y+.5,goal.z):null,kc=[];
 m.rooms.forEach(function(r){if(!ids.has(r.id)||r.type!=='room'||(gr&&r.id===gr.id))return;var ways=m.links.filter(function(l){return l.a===r.id||l.b===r.id;}).length;
  for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var px=x+.5,py=y+.5,f=W.floorAt(px,py,r.z+.3,.3);
   if(f==null||Math.abs(f-r.z)>.02||W.isPit(px,py,f)||W.blocked(px,py,f)||!W.headroom(px,py,f))continue;kc.push({q:[px,py,r.z],o:[x-x0,y-y0,r.z],one:ways===1,r:r.id});}});
 if(!kc.length)return null;if(kc.some(function(c){return c.one;}))kc=kc.filter(function(c){return c.one;});kc.sort(ord);
 var ky=kc[Math.floor(makeRng(String(seed)+'::pyramid').f()*kc.length)];
 return{pillar:pl.q,pr:pl.r,key:ky.q,kr:ky.r};}
/* THE WANDERERS' WATCHER (2026-11-25; concepts/LABRYNTH_wanderers.html): a Watcher stands on the roof beside the spire's
   pillar and looks into the sign once its figure is traced. His cube: a roofed cube of the same building next to the
   pillar's (a side first, then a corner), on the pillar's level, free as the pillar's must be (no first mark, the key, a
   trap, a cut, top or crown, nothing built over it), and with a roofed cube beyond it so his port, facing away from the
   pillar, can be walked up to. Then the one with the most roofed cubes round it, then the building's own order.
   Returns {q:[x,y,k] the cube's corner, f:[dx,dy] the way he faces} or null (then the page stands him in the pillar's
   cube's corner). The same cubes as roofLayer's marks keep off (they are told of it there) */
function spireWatcher(m,W,RL,sp){if(!sp||!RL||!RL.spots)return null;var cube=function(q){return Math.floor(q[0])+','+Math.floor(q[1])+','+Math.round(q[2]);},busy=new Set(),on=new Set(),ids=new Set();
 (RL.base!=null?(RL.marks||[]).slice(0,RL.base):RL.marks||[]).concat(RL.key?[RL.key]:[]).forEach(function(q){busy.add(cube(q));});(RL.traps||[]).forEach(function(t){busy.add(cube([(t.x0+t.x1)/2,(t.y0+t.y1)/2,t.z]));});
 var pr=sp.pr!=null?roomAtPos(m,sp.pillar[0],sp.pillar[1],sp.pillar[2]-.5):null;m.rooms.forEach(function(r){if(r.spire&&r.kind!=='void')ids.add(r.id);});
 RL.spots.forEach(function(s){if((!ids.size||ids.has(s.r))&&!(W.roofBusy&&W.roofBusy.has(s.r)))on.add(cube(s.q));});
 var px=Math.floor(sp.pillar[0]),py=Math.floor(sp.pillar[1]),k=Math.round(sp.pillar[2]),pc=[];
 [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function(d,di){var x=px+d[0],y=py+d[1],c=x+','+y+','+k;if(!on.has(c)||busy.has(c))return;
  if(roomAtPos(m,x+.5,y+.5,k+.5)||roomAtPos(m,x+.5,y+.5,k+1.5))return;var fx=d[0],fy=d[1],fl=Math.hypot(fx,fy);
  var beyond=on.has((x+d[0])+','+(y+d[1])+','+k)||(d[0]&&d[1]&&(on.has((x+d[0])+','+y+','+k)||on.has(x+','+(y+d[1])+','+k)));if(!beyond)return;
  var n=0;DIR4.forEach(function(e){if(on.has((x+e[0])+','+(y+e[1])+','+k))n++;});pc.push({q:[x,y,k],f:[fx/fl,fy/fl],side:di<4?1:0,n:n,o:di});});
 if(!pc.length)return null;pc.sort(function(a,b){return b.side-a.side||b.n-a.n||a.o-b.o;});return{q:pc[0].q,f:pc[0].f};}
/* ---------------- ROOF CROWNS ----------------
 A landmark on one roof of a building (arch.dome): a DOME (a drum with a ring of round cuts under a half sphere open at the
 top, an oculus) or a STEP (square terraces, a step each, under a square lantern cut with a grid of square cuts, the
 walls' own arrays). From the room under it the ceiling opens into it: you look up into the vault, with sky through the cuts.
 At most one a building. Which roof (roofCrowns): a roofed room three or more each way whose roof is a summit, with no cube
 of its building at or over the roof's height within CROWN.clear cubes of it, so nothing stands beside a crown that it
 could be climbed from or jumped to and its roof has room round it; the largest such room, then the tallest, then by a
 hash of its place in its own building (the same building gives the same crown from afar and close by, as screenKey).
 Dome or step by the same hash. Both are solid: the step is real faces (its treads are a step each, the lantern a
 climb); the dome's curved faces are decoration and the walker gets a ring round its drum (els.blocks) and a stack of
 terraces over its top (els.floors, a step each), so a body cannot pass into it or fall in, and can climb it.
 Never in the mirror world: no mirror level's recipe has the flag. A roof with a crown gets no slab cuts (roofCrowns).
 Returns [{id, kind:'dome'|'step', cx, cy, k (roof height), a (radius or half side), S, x0,y0,x1,y1 (its cubes on the
 roof, x0 <= x < x1), cells (ck keys of those cubes at k)}] */
var CROWN={min:3,cap:3,clear:1};
/* THE TOWER'S DOME (owner, 2026-11-23: "a round tower of Babel that had a large dome on top"; the babel mode): one dome
   over the whole top drum, centred on it, as wide as the largest circle that sits inside the drum's cubes (radius 4.31
   in a drum of 4.5: a = 4.25), with the drum's own round outline of cubes as the roof round it (per), so nothing hangs
   past the drum. towerTop: the height of its top, where the beacon's mast stands (index.html storyBeaconLines) */
var TOWER={a:4.25,mast:40/* index.html STORY_BEACON.h: the lantern stands this far over the dome's top */};
function towerTop(c){return (c&&c.levels||12)+.15+.15*4+TOWER.a;}
function towerDome(m,mine){var a=TOWER.a,occ={},rows={},id=null,x,y,q,bx=[1e9,1e9,-1e9,-1e9],k=-1e9,live=(mine||m.rooms).filter(function(r){return r.kind!=='void'&&r.type!=='bridge'&&!r.lantern/* the room in the lantern is not the top drum */;});
 live.forEach(function(r){k=Math.max(k,r.z+(r.h||1));if(r.z!==0)return;bx[0]=Math.min(bx[0],r.x);bx[1]=Math.min(bx[1],r.y);bx[2]=Math.max(bx[2],r.x+r.w);bx[3]=Math.max(bx[3],r.y+r.d);});if(bx[2]<bx[0])return null;
 var cx=(bx[0]+bx[2])/2,cy=(bx[1]+bx[3])/2;/* the drums' middle: the ground drum's (a window's model is shifted to its place) */
 live.forEach(function(r){if(r.z+(r.h||1)!==k||r.ramp)return;for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++){occ[x+','+y]=1;if(!rows[y])rows[y]=[x,x+1];else{rows[y][0]=Math.min(rows[y][0],x);rows[y][1]=Math.max(rows[y][1],x+1);}if(x===Math.floor(cx)&&y===Math.floor(cy))id=r.id;}});
 var ys=Object.keys(rows).map(Number).sort(function(p,r){return p-r;});if(id==null||!ys.length)return null;
 for(q=0;q<ys.length;q++){y=ys[q];if(q&&ys[q-1]!==y-1)return null;for(x=rows[y][0];x<rows[y][1];x++)if(!occ[x+','+y])return null;}/* one piece, a row whole */
 for(q=0;q<720;q++){var t=q/720*2*Math.PI,px=Math.floor(cx+Math.cos(t)*a),py=Math.floor(cy+Math.sin(t)*a);if(!occ[px+','+py])return null;}/* the circle inside the cubes */
 var y0=ys[0],y1=ys[ys.length-1]+1,per=[],cells=[],cor=[];
 /* the outline, every cube corner on it: along the top, down the east side row by row, along the bottom, up the west */
 cor.push([rows[y0][0],y0]);for(q=0;q<ys.length;q++){y=ys[q];cor.push([rows[y][1],y]);cor.push([rows[y][1],y+1]);}
 for(q=ys.length-1;q>=0;q--){y=ys[q];cor.push([rows[y][0],y+1]);cor.push([rows[y][0],y]);}
 for(q=0;q<cor.length;q++){var A=cor[q],B=cor[(q+1)%cor.length],dx=Math.sign(B[0]-A[0]),dy=Math.sign(B[1]-A[1]),px2=A[0],py2=A[1];if(!dx&&!dy)continue;
  while(px2!==B[0]||py2!==B[1]){var last=per[per.length-1];if(!last||last[0]!==px2||last[1]!==py2)per.push([px2,py2]);px2+=dx;py2+=dy;}}
 if(per.length>1&&per[0][0]===per[per.length-1][0]&&per[0][1]===per[per.length-1][1])per.pop();
 Object.keys(occ).forEach(function(k2){var p=k2.split(',');cells.push(ck(+p[0],+p[1],k));});
 return{id:id,kind:'dome',cx:cx,cy:cy,k:k,a:a,S:Math.round(2*a),x0:Math.floor(cx-a),y0:Math.floor(cy-a),x1:Math.ceil(cx+a),y1:Math.ceil(cy+a),cells:cells,per:per,tower:1};}/* min: the smallest room each way (its roof keeps a cube of walk round the crown), cap: the largest crown in cubes (S), clear: cubes kept clear round its room at and over the roof */
function crownHash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function pieceReg(){return (typeof LAB_PIECES!=='undefined'&&LAB_PIECES&&LAB_PIECES.ready)?LAB_PIECES:null;}/* THE PIECES (app/pieces/base.js): null when none is loaded */
function pieceCrownKind(h,A){var P=pieceReg();return P?P.crownKind(h,A):null;}
function pieceIsCrown(k){var P=pieceReg();return !!(P&&k&&P.isCrown(k));}
function roofCrowns(m,roofs){var s=(m&&m.settings)||{},A=s.arch,out=[];if(!roofs||!m||!m.rooms)return out;var DOME=!!(A&&A.dome);
 var some=roofs!==true&&typeof roofs.has==='function',live=m.rooms.filter(function(r){return r.kind!=='void';});
 var groups=m.parts&&m.parts.length?m.parts.map(function(p){return{seed:String(p.seed),lo:p.lo,hi:p.hi};}):[{seed:String(s.seed||''),lo:-1e9,hi:1e9}];
 groups.forEach(function(g){var mine=live.filter(function(r){return r.id>=g.lo&&r.id<=g.hi&&r.type!=='bridge';});
  /* THE SANDBOX'S CROWNS (2026-11-19, owner: "the dome should be relative to cube side, so theoretically a dome could be
     a whole level"): a room given one (r.crown: f, the share of its shorter side the crown spans, .25 to 1; kind dome or
     step, a step only up to 3 cubes) has it, centred, however big the room, in place of the building's seeded one */
  var forced=mine.filter(function(r){return r.crown&&(!some||roofs.has(r.id));});
  forced.forEach(function(r){var mn=Math.min(r.w,r.d),S=Math.max(1,Math.min(mn,Math.round(mn*Math.max(.25,Math.min(1,+r.crown.f||1))))),a=S/2-.05,cx=r.x+r.w/2,cy=r.y+r.d/2,k=r.z+r.h,
    x0=Math.floor(cx-a),x1=Math.ceil(cx+a),y0=Math.floor(cy-a),y1=Math.ceil(cy+a),cells=[],x,y;for(y=y0;y<y1;y++)for(x=x0;x<x1;x++)cells.push(ck(x,y,k));
    out.push({id:r.id,kind:pieceIsCrown(r.crown.kind)?r.crown.kind:r.crown.kind==='step'&&S<=3?'step':'dome',cx:cx,cy:cy,k:k,a:a,S:S,x0:x0,y0:y0,x1:x1,y1:y1,cells:cells});});
  if(s.mode==='babel'){var tw=towerDome(m,mine);if(tw){out.push(tw);return;}}/* THE TOWER'S DOME, in place of the seeded one */
  if(forced.length||!DOME)return;
  var cand=mine.filter(function(r){return r.w>=CROWN.min&&r.d>=CROWN.min&&(!some||roofs.has(r.id));});if(!cand.length)return;
  var ox=1e9,oy=1e9;cand.forEach(function(r){ox=Math.min(ox,r.x);oy=Math.min(oy,r.y);});/* its own cubes: the corner of its candidates, the same far and near */
  var best=null,bs=-1;cand.forEach(function(r){var k=r.z+r.h,C=CROWN.clear;
   if(mine.some(function(q){return q!==r&&q.z+q.h>k&&q.x<r.x+r.w+C&&q.x+q.w>r.x-C&&q.y<r.y+r.d+C&&q.y+q.d>r.y-C;}))return;/* a summit */
   var S=Math.min(Math.min(r.w,r.d)-2,CROWN.cap),h=crownHash(g.seed+'|crown|'+(r.x-ox)+','+(r.y-oy)+','+r.z+','+r.w+','+r.d+','+r.h),sc=S*10+Math.min(r.h,3)*3+h/4294967296;
   if(sc>bs){bs=sc;best={r:r,S:S,h:h};}});
  if(!best)return;var r=best.r,a=best.S/2-.05,cx=r.x+r.w/2,cy=r.y+r.d/2,k=r.z+r.h,x0=Math.floor(cx-a),x1=Math.ceil(cx+a),y0=Math.floor(cy-a),y1=Math.ceil(cy+a),cells=[],x,y;
  for(y=y0;y<y1;y++)for(x=x0;x<x1;x++)cells.push(ck(x,y,k));
  out.push({id:r.id,kind:pieceCrownKind(best.h,A)||((best.h>>>12)&1?'step':'dome'),cx:cx,cy:cy,k:k,a:a,S:best.S,x0:x0,y0:y0,x1:x1,y1:y1,cells:cells});});
 return out;}
/* ---------------- WHAT A RUN ADDS ----------------
 Worked out from the maze and its seed, not stored in the model: marks to collect, one locked gate with its key, and traps.
 - gate: a doorway on the route that the goal cannot be reached without. key: a spot on the near side, in a room every
   other near-side room can get to, so the key can always be fetched.
 - traps: a patch of floor that ends the run if you stand on it. Across a corridor it is a strip to jump; in a wider
   room a square to walk round. Never beside stairs, a ladder, a pad or a doorway, and never two in a row. */
function gameLayer(m,solved,seed){
 var out={marks:[],gate:null,key:null,traps:[]};if(!solved||!solved.ok||!solved.graph)return out;
 /* a level's recipe (settings.lv, from GM_LEVELS): gate 0 for no gate, traps and marks for how many, trail to lay the marks along the route */
 var lv=(m.settings&&m.settings.lv)||{};
 /* a grid window (m.infinity): what a run puts in the building is worked out along the route from one fixed port (canon),
    not from the port you came in by, so the building holds the same things whichever side you enter. Every port is kept clear */
 var ST=!!(m.infinity&&m.infinity.story),rs0=solved.startRoom;/* STORY: rs0 is the room you came in by, before the route is taken from the canon port */
 if(m.infinity&&m.infinity.canon){var cs0=solveMaze(m,{start:m.infinity.canon,goal:m.goal});if(cs0&&cs0.ok&&cs0.graph)solved=cs0;}
 var R=makeRng(String(seed)+'::game'),g=solved.graph,occ=g.occ,busy=new Set(),nearV=new Set(),doors=new Set(),walls=m.walls||{},i;
 (m.links||[]).forEach(function(l){if(l.kind==='door'){doors.add(l.key);return;}if(!isVert(l)&&!isPad(l))return;var cs=[[l.x,l.y]];if(l.long&&l.kind==='stair')cs.push(stairExt(l));
  cs.forEach(function(c){for(var z=l.z;z<=l.z+1;z++){busy.add(ck(c[0],c[1],z));nearV.add(ck(c[0],c[1],z));for(var d=0;d<4;d++)nearV.add(ck(c[0]+DIR4[d][0],c[1]+DIR4[d][1],z));}});});
 var dropH={};m.rooms.forEach(function(r){if(r.cbar&&r.kind!=='void')dropH[(r.x+r.cbar[4])+','+(r.y+r.cbar[5])+','+r.cbar[3]]=1;});/* THE WAY DOWN's hole: the layer is laid out as if it were not there, so the building's machines and marks stay where they were searched */
 (m.holes||[]).forEach(function(h){if(dropH[h])return;busy.add(h);var c=h.split(',').map(Number);for(var d=0;d<4;d++)nearV.add(ck(c[0]+DIR4[d][0],c[1]+DIR4[d][1],c[2]));});
 busy.add(ck(solved.start.x,solved.start.y,solved.start.z));busy.add(ck(solved.goal.x,solved.goal.y,solved.goal.z));
 if(m.infinity)m.infinity.bridges.forEach(function(b){busy.add(ck(b.a[0],b.a[1],b.a[2]));busy.add(ck(b.b[0],b.b[1],b.b[2]));});
 /* THE TUBE (the cube world; it took the shaft's place, and its keep-off): nothing on a tube's doorway or beside it,
    nor on the cube-key's cube */
 if(m.infinity&&m.infinity.tubes)[m.infinity.tubes.up,m.infinity.tubes.down].forEach(function(t){if(!t)return;var q=t.door;busy.add(ck(q.x,q.y,q.z));nearV.add(ck(q.x,q.y,q.z));for(var d=0;d<4;d++)nearV.add(ck(q.x+DIR4[d][0],q.y+DIR4[d][1],q.z));});
 if(m.infinity&&m.infinity.cubeKey){var ckq=m.infinity.cubeKey;busy.add(ck(ckq.x,ckq.y,ckq.z));}
 /* NOTHING SHUTS IN A FLIGHT'S WAY (owner, 2026-11-24, with a frame from Endless, Small world stack-6021, building 0,-1
    on layer -3: "need a rule for this". A white slab stood up through a flight with an arcaded side:
    the building's one timed door (lv.gates), on the line between the flight's two cubes. The wall there had been taken
    down so the long flight had its run-up (fixStairs, OPENED UP), which leaves a door link on that line, and the timed
    doors took it as they take any doorway). It follows NEVER IN A FLIGHT'S WAY (spaceLadders), for what is put in a
    doorway: the gate, the Iris, a locked room's bars, the bars that are held, a timed door. None of them stands on a
    line of a flight's way (fway, the walls' own keys):
    - the line between the flight's two cubes when it is long, on both its floors (above, it is the middle of the well)
    - the line at its foot, between its lowest cube and the cube before, on its own floor (a ramp starts .047 from it)
    - the line at its head, between its top cube and the cube past it, on the floor above (you step off the landing
      into it)
    - the four lines round the cube a turn is walked onto from (stairFoot), on its own floor
    Where that leaves no doorway, the building has one thing fewer. A doorway that is passed over draws no number from
    any stream, so a building that had nothing in a flight's way is laid out as it was */
 var fway=new Set();(m.links||[]).forEach(function(l){if(l.kind!=='stair'||l.gone||l.x==null)return;
  var dv=STAIR_DV[l.dir|0],own=[l.x,l.y],lo=l.long?stairExt(l):own,ln=function(a,b,z){fway.add(bkey([a[0],a[1],z],[b[0],b[1],z]));};
  if(l.long){ln(own,lo,l.z);ln(own,lo,l.z+1);}
  ln(lo,[lo[0]-dv[0],lo[1]-dv[1]],l.z);ln(own,[own[0]+dv[0],own[1]+dv[1]],l.z+1);
  if(stairTurn(l)){var tf=stairFoot(l);DIR4.forEach(function(d){ln(tf,[tf[0]+d[0],tf[1]+d[1]],l.z);});}});
 /* p: the middle of a doorway, as the solver gives it (a door edge's pts[1]) */
 function inWay(p){var z=Math.round(p[2]-.08),X=Math.abs(p[0]-Math.round(p[0]))<1e-6&&Math.abs(p[1]-Math.round(p[1]))>.1,x=X?Math.round(p[0]):Math.floor(p[0]),y=X?Math.floor(p[1]):Math.round(p[1]);
  return fway.has(X?bkey([x-1,y,z],[x,y,z]):bkey([x,y-1,z],[x,y,z]));}
 function cellsOf(r){var c=[];for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)c.push([x,y,r.z]);return c;}
 function freeCell(r){var c=cellsOf(r).filter(function(q){return !busy.has(ck(q[0],q[1],q[2]));});if(!c.length)return null;var q=c[Math.floor(R.f()*c.length)%c.length];busy.add(ck(q[0],q[1],q[2]));return q;}
 var rooms=Array.from(g.byId.values()).sort(function(a,b){return a.id-b.id;});
 /* FLOATING BRIDGES: which rooms become one. A room you only pass through: one storey, exactly two doorways and no
    other opening in its walls, no stairs, ladder, pad or opening in its floor, not the start or the goal. A journey's
    bridge between two buildings (type 'bridge') always qualifies. The run leaves that room out of the building
    (model.floats, read by buildScene) and hangs slabs along a path from one doorway to the other, round a corner if
    the doorways are not in line (pts; gmBridges, in the game). Chosen first, and its cubes marked busy, so nothing
    else is put in it.
    lv.bridges: {n: how many rooms at most, kinds: ['solid','gap','move'], fall: share of a gap bridge's slabs that
    fall, journey:false to leave a journey's bridge built}. Nothing said: none in a level, two in a journey's building */
 out.br=[];var brJ=rooms.some(function(r){return r.type==='bridge';}),BC=lv.bridges!=null?lv.bridges:{n:brJ?2:0};if(typeof BC==='number')BC={n:BC};out.brCfg=BC;var brCells=new Set();
 (function(){var RB=makeRng(String(seed)+'::bridges'),bc=[],bn=0,dl=new Map(),OW={none:1,door:1,half:1,slot:1};
  (m.links||[]).forEach(function(l){if(l.kind!=='door')return;[l.a,l.b].forEach(function(id){if(!dl.has(id))dl.set(id,[]);dl.get(id).push(l);});});
  rooms.forEach(function(r){var isB=r.type==='bridge';if(r.kind==='void'||r.h!==1||r.id===solved.startRoom||r.id===solved.goalRoom)return;
   var cs=[],x,y;for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++)cs.push([x,y,r.z]);if(cs.some(function(q){return busy.has(ck(q[0],q[1],q[2]));}))return;
   var inR=function(px,py){return px>=r.x&&px<r.x+r.w&&py>=r.y&&py<r.y+r.d;},ends;
   /* a doorway: e the middle of it on the wall line, p the middle of the cube just inside */
   var endOf=function(key){var c=key.slice(2).split(',').map(Number),X=key.charAt(0)==='X',a=X?[c[0]-1,c[1]]:[c[0],c[1]-1],b=[c[0],c[1]];if(c[2]!==r.z)return null;var ia=inR(a[0],a[1]),ib=inR(b[0],b[1]);if(ia===ib)return null;
     var inn=ia?a:b,o=ia?b:a,ro=occ.get(ck(o[0],o[1],r.z));if(!ro||ro.z!==r.z||ro.kind==='void')return null;return{e:X?[c[0],c[1]+.5]:[c[0]+.5,c[1]],p:[inn[0]+.5,inn[1]+.5]};};
   /* a bridge of several rooms (infinityWindow): the room with the path stands for all of them, the others (of) are only left unbuilt with it */
   if(isB&&r.of!=null)return;
   if(isB&&r.path){var mo=[];m.rooms.forEach(function(o){if(o.of!==r.id)return;mo.push(o.id);for(var oy=o.y;oy<o.y+o.d;oy++)for(var ox=o.x;ox<o.x+o.w;ox++)cs.push([ox,oy,o.z]);});
    bc.push({id:r.id,z:r.z,pts:r.path.map(function(q){return[q[0],q[1]];}),isB:true,k:RB.f(),cs:cs,more:mo,bk:r.bk,er:r.er});return;}
   if(isB){var ax=r.d===1?0:r.w===1?1:-1;if(ax<0)return;ends=ax?[{e:[r.x+.5,r.y],p:[r.x+.5,r.y+.5]},{e:[r.x+.5,r.y+r.d],p:[r.x+.5,r.y+r.d-.5]}]:[{e:[r.x,r.y+.5],p:[r.x+.5,r.y+.5]},{e:[r.x+r.w,r.y+.5],p:[r.x+r.w-.5,r.y+.5]}];}
   else{var ls=dl.get(r.id)||[];if(ls.length!==2)return;ends=[endOf(ls[0].key),endOf(ls[1].key)];if(!ends[0]||!ends[1])return;
    var leak=false;cs.forEach(function(q){for(var d=0;d<4;d++){var nb=[q[0]+DIR4[d][0],q[1]+DIR4[d][1],q[2]];if(inR(nb[0],nb[1]))continue;var K=bkey(q,nb);if(OW[walls[K]]&&!doors.has(K))leak=true;}});if(leak)return;}
   /* the path: in from the first doorway, along, round one corner if need be, out of the second */
   var e1=ends[0].e,p1=ends[0].p,p2=ends[1].p,e2=ends[1].e,cn=Math.abs(p1[1]-e1[1])<1e-6?[p2[0],p1[1]]:[p1[0],p2[1]],raw=[e1,p1,cn,p2,e2],pts=[];
   raw.forEach(function(q){var n=pts.length;if(n&&Math.abs(pts[n-1][0]-q[0])+Math.abs(pts[n-1][1]-q[1])<1e-6)return;
    if(n>=2){var a=pts[n-2],b=pts[n-1],d1=[Math.sign(b[0]-a[0]),Math.sign(b[1]-a[1])],d2=[Math.sign(q[0]-b[0]),Math.sign(q[1]-b[1])];if(d1[0]===d2[0]&&d1[1]===d2[1]){pts[n-1]=q;return;}}pts.push(q);});
   if(pts.length<2)return;bc.push({id:r.id,z:r.z,pts:pts,isB:isB,k:RB.f(),cs:cs,bk:r.bk,er:r.er,gone:r.gone,unf:r.unf,swm:r.swm,wire:r.wire,anch:r.anch});});
  bc.sort(function(a,b){return(b.isB?1:0)-(a.isB?1:0)||a.k-b.k;});
  bc.forEach(function(bq){/* STORY: a bridge inside a story building is built as part of the building, not hung as slabs. Slabs exist only in the building you are in, so from the bridge before it the spans were missing: gaps where floor should be, and a sphere thrown onto them fell through (owner, 2026-11-15, with screenshots). The bridge the recipe leaves out, and the bridges between buildings, are as before */if(m.infinity&&m.infinity.story&&!bq.bk&&!bq.gone)return;if(bq.isB?BC.journey===false:!(bn<(BC.n||0)))return;if(!bq.isB)bn++;bq.roll=RB.f();bq.seed=String(seed)+'::br'+bq.id;
   /* a bridge between two buildings of the grid world (bk: its name, the same in both buildings' windows; er: the ring of
      the nearer building): its kind and everything drawn for its slabs come from the name, so the bridge is the same
      from both sides and does not change under you as the world moves. fix: the game takes its ends as given and does
      not ask the walker (the far building is not built). Solid next to the middle of the world, gaps without falling
      slabs in ring 1, everything from ring 2 */
   if(bq.bk){bq.roll=makeRng(bq.bk+'::kind').f();bq.seed=bq.bk;bq.fix=1;bq.kinds=bq.er<1?['solid']:bq.er<2?['solid','gap']:['solid','gap','move'];if(bq.er<2)bq.fall=0;}
    /* STORY: a bridge inside a story building is whole, or, where the recipe leaves it out, not there at all */
    else if(m.infinity&&m.infinity.story)bq.kinds=bq.gone?['none']:['solid'];delete bq.gone;delete bq.bk;delete bq.er;
   bq.cs.forEach(function(q){var K=ck(q[0],q[1],q[2]);busy.add(K);nearV.add(K);brCells.add(K);});delete bq.cs;delete bq.k;out.br.push(bq);});})();
 if(lv.upTo)rooms=rooms.filter(function(r){return r.id<lv.upTo;});/* a journey's window: only the near building is dressed */
 /* the gate */
 var E=solved.edges,n=E.length,order=[];for(i=0;i<n;i++)order.push(i);order.sort(function(a,b){return Math.abs(a-n*.55)-Math.abs(b-n*.55)||a-b;});
 function sameDoor(e,mid){return e.kind==='door'&&e.pts.length===3&&Math.abs(e.pts[1][0]-mid[0])<1e-6&&Math.abs(e.pts[1][1]-mid[1])<1e-6&&Math.abs(e.pts[1][2]-mid[2])<1e-6;}
 for(var oi=0;oi<order.length&&!out.gate&&lv.gate!==0;oi++){var e=E[order[oi]];if(e.kind!=='door'||e.pts.length!==3||inWay(e.pts[1]))continue;/* NOTHING SHUTS IN A FLIGHT'S WAY */var mid=e.pts[1];
  var depth=new Map([[solved.startRoom,0]]),qu=[solved.startRoom];
  while(qu.length){var u=qu.shift();(g.adj.get(u)||[]).forEach(function(x){if(sameDoor(x,mid)||depth.has(x.to))return;depth.set(x.to,depth.get(u)+1);qu.push(x.to);});}
  if(depth.has(solved.goalRoom))continue;/* there is another way round: locking this door would mean nothing */
  var cands=Array.from(depth.keys()).filter(function(id){return id!==solved.startRoom;}).sort(function(a,b){return depth.get(b)-depth.get(a)||a-b;});if(!cands.length)cands=[solved.startRoom];
  for(var ci=0;ci<cands.length&&!out.gate;ci++){var kr=cands[ci],can=new Set([kr]),ch=true;
   while(ch){ch=false;depth.forEach(function(_,id){if(can.has(id))return;if((g.adj.get(id)||[]).some(function(x){return !sameDoor(x,mid)&&can.has(x.to);})){can.add(id);ch=true;}});}
   if(can.size!==depth.size)continue;var cell=freeCell(g.byId.get(kr));if(!cell)continue;
   var X=Math.abs(mid[0]-Math.round(mid[0]))<1e-6&&Math.abs(mid[1]-Math.round(mid[1]))>.1,gz=Math.round(mid[2]-.08);
   out.gate={z:gz,x0:X?mid[0]:mid[0]-.5,y0:X?mid[1]-.5:mid[1],x1:X?mid[0]:mid[0]+.5,y1:X?mid[1]+.5:mid[1],open:false};
   out.key=[cell[0]+.5,cell[1]+.5,cell[2]];
   if(ST&&!depth.has(rs0)){out.gate.open=true;out.gate.far=1;}/* STORY: you came in beyond the gate (back from the next building): it stands open */}}
 /* STORY, THE IRIS (lv.iris): a door with no key, on the last doorway of the way that the monolith's room cannot be reached
    without. The sphere opens it (the game: carried up to it, or thrown at it). Open already when you come in beyond it */
 if(ST&&lv.iris&&!out.gate)for(var ii=E.length-1;ii>=0&&!out.gate;ii--){var ie=E[ii];if(ie.kind!=='door'||ie.pts.length!==3||inWay(ie.pts[1]))continue;var im=ie.pts[1],idp=new Set([solved.startRoom]),iq=[solved.startRoom];
  while(iq.length){var iu=iq.shift();(g.adj.get(iu)||[]).forEach(function(x){if(sameDoor(x,im)||idp.has(x.to))return;idp.add(x.to);iq.push(x.to);});}
  if(idp.has(solved.goalRoom))continue;var iX=Math.abs(im[0]-Math.round(im[0]))<1e-6&&Math.abs(im[1]-Math.round(im[1]))>.1,ifar=!idp.has(rs0);
  out.gate={z:Math.round(im[2]-.08),x0:iX?im[0]:im[0]-.5,y0:iX?im[1]-.5:im[1],x1:iX?im[0]:im[0]+.5,y1:iX?im[1]+.5:im[1],open:ifar,iris:1};if(ifar)out.gate.far=1;if(lv.shuf)out.gate.shuf=1;if(lv.saw)out.gate.saw=1;if(lv.ward)out.gate.ward=1;/* THE WARDEN (level 25): bars that rise for it alone (index.html) *//* THE SAWYER (level 32): bars it cuts once woken (index.html) *//* THE SHUFFLE (level 28) stands where the Iris would: a door with no key, made of sliding cubes (index.html) */}
 /* THE LOCKED ROOM (owner, 2026-11-14: "hiding keys behind locked rooms, almost a double key door"). Wherever there is
    a gate (lv.lock 0 leaves it out): a second doorway on the start side is barred until you step on a switch, and the
    key is moved behind it. So the order is switch, key, gate. Own random stream, and it repeats for a seed. It takes two more cubes
    (key and switch), so marks and studs chosen after it can land elsewhere than in the same maze without it.
    The doorway is chosen so that with it and the gate both shut some rooms are cut off from the start (behind); the
    fewest rooms first, so it is a locked room and not half the building. The key's room must reach, and be reached
    from, every room this side of the gate, so no order of moves leaves you stuck. The switch goes in a room you can
    walk to with both shut, not the start room when another will do.
    out.lock: {door: a gate as the core reads it (open false), sw: the middle of the switch's cube, on: false} */
 if(out.gate&&lv.lock!==0)(function(){var RK=makeRng(String(seed)+'::lock'),G=out.gate,
   md=function(x){return x.kind==='door'&&x.pts.length===3?x.pts[1]:null;},
   at=function(p,q){return Math.abs(p[0]-q[0])<1e-6&&Math.abs(p[1]-q[1])<1e-6&&Math.abs(p[2]-q[2])<1e-6;},
   isGate=function(p){return Math.abs(p[0]-(G.x0+G.x1)/2)<1e-6&&Math.abs(p[1]-(G.y0+G.y1)/2)<1e-6&&Math.round(p[2]-.08)===G.z;},
   reach=function(from,shut){var seen=new Set([from]),qu=[from];while(qu.length){var u=qu.shift();(g.adj.get(u)||[]).forEach(function(x){var p=md(x);if(seen.has(x.to)||(p&&(isGate(p)||(shut&&at(p,shut)))))return;seen.add(x.to);qu.push(x.to);});}return seen;},
   pick=function(r,plain){var c=cellsOf(r).filter(function(q){var K=ck(q[0],q[1],q[2]);return !busy.has(K)&&!nearV.has(K)&&!(plain&&doorAt(q));});return c.length?c[Math.floor(RK.f()*c.length)%c.length]:null;},
   side=reach(solved.startRoom,null),seen=new Set(),cd=[];
  side.forEach(function(id){(g.adj.get(id)||[]).forEach(function(x){var p=md(x);if(!p||isGate(p)||!side.has(x.to)||seen.has(p.join(',')))return;seen.add(p.join(','));
   var S=reach(solved.startRoom,p),bh=[];side.forEach(function(q){if(!S.has(q))bh.push(q);});if(bh.length)cd.push({p:p,S:S,bh:bh,k:RK.f()});});});
  cd.sort(function(a,b){return a.bh.length-b.bh.length||a.k-b.k;});
  for(var a=0;a<cd.length&&!out.lock;a++){var c=cd[a],kr=null,kc=null;if(inWay(c.p))continue;/* NOTHING SHUTS IN A FLIGHT'S WAY */
   for(var b=0;b<c.bh.length&&!kc;b++){var id=c.bh[b],r=g.byId.get(id);if(!r||r.kind==='void'||r.type==='bridge'||reach(id,null).size!==side.size)continue;
    var all=true;side.forEach(function(q){if(all&&!reach(q,null).has(id))all=false;});if(!all)continue;kc=pick(r,false);if(kc)kr=id;}
   if(!kc)continue;
   var sr=Array.from(c.S).map(function(q){return{id:q,k:RK.f()};}).sort(function(x,y){return(x.id===solved.startRoom?1:0)-(y.id===solved.startRoom?1:0)||x.k-y.k;}),sc=null;
   if(ST&&lv.hold){/* STORY, THE SCALE: the plate in a room at the barred doorway, where the bars can be seen to go down */var nearD=function(id){return(g.adj.get(id)||[]).some(function(x){var pp=md(x);return !!pp&&at(pp,c.p);});};sr.sort(function(x,y){return(nearD(y.id)?1:0)-(nearD(x.id)?1:0);});}
   for(var d=0;d<sr.length&&!sc;d++){var rr=g.byId.get(sr[d].id);if(rr&&rr.kind!=='void'&&rr.type!=='bridge')sc=pick(rr,true);}
   if(!sc)continue;
   var p=c.p,X=Math.abs(p[0]-Math.round(p[0]))<1e-6&&Math.abs(p[1]-Math.round(p[1]))>.1;
   busy.add(ck(kc[0],kc[1],kc[2]));busy.add(ck(sc[0],sc[1],sc[2]));out.key=[kc[0]+.5,kc[1]+.5,kc[2]];
   out.lock={door:{z:Math.round(p[2]-.08),x0:X?p[0]:p[0]-.5,y0:X?p[1]-.5:p[1],x1:X?p[0]:p[0]+.5,y1:X?p[1]+.5:p[1],open:false},sw:[sc[0]+.5,sc[1]+.5,sc[2]],on:false,rooms:c.bh.length};
   /* STORY, THE SCALE (lv.hold): the switch is a plate that has to be held down. behind: the rooms the barred doorway shuts off */
   if(ST&&lv.hold){out.lock.hold=1;out.lock.behind=c.bh.slice();}}})();
 /* STORY, HOLD THE DOOR (lv.bar, 2026-11-18, level 26): no key and no gate. The last doorway of the way that the monolith's
    room cannot be reached without is barred (picked as the Iris picks its doorway), and the bars are the Scale's (hold): down
    only while something holds their plate. The plate lies on this side, in a room at that doorway where one has a free
    cube, so the bars are seen to go down. bar: the bars shut the monolith's room, not a key's. The place search makes
    sure the monolith is out of sight of the plate (a throw from it cannot claim) and that no mark lies behind the bars */
 if(ST&&lv.bar&&!out.gate&&!out.lock)(function(){var RK=makeRng(String(seed)+'::bar');
  for(var bi=E.length-1;bi>=0&&!out.lock;bi--){var be=E[bi];if(be.kind!=='door'||be.pts.length!==3||inWay(be.pts[1]))continue;var bm=be.pts[1],sd=new Set([solved.startRoom]),bq=[solved.startRoom];
   while(bq.length){var bu=bq.shift();(g.adj.get(bu)||[]).forEach(function(x){if(sameDoor(x,bm)||sd.has(x.to))return;sd.add(x.to);bq.push(x.to);});}
   if(sd.has(solved.goalRoom))continue;var bh=[];g.byId.forEach(function(r,id){if(!sd.has(id)&&r.kind!=='void')bh.push(id);});
   var at=function(id){return(g.adj.get(id)||[]).some(function(x){return sameDoor(x,bm);});},
    rs=Array.from(sd).map(function(id){return{id:id,k:RK.f()};}).sort(function(x,y){return(at(y.id)?1:0)-(at(x.id)?1:0)||(x.id===solved.startRoom?1:0)-(y.id===solved.startRoom?1:0)||x.k-y.k;}),sc=null;
   for(var d=0;d<rs.length&&!sc;d++){var rr=g.byId.get(rs[d].id);if(!rr||rr.kind==='void'||rr.type==='bridge')continue;var cs=cellsOf(rr).filter(function(q){var K=ck(q[0],q[1],q[2]);return !busy.has(K)&&!nearV.has(K)&&!doorAt(q);});if(cs.length)sc=cs[Math.floor(RK.f()*cs.length)%cs.length];}
   if(!sc)continue;var X=Math.abs(bm[0]-Math.round(bm[0]))<1e-6&&Math.abs(bm[1]-Math.round(bm[1]))>.1;busy.add(ck(sc[0],sc[1],sc[2]));
   out.lock={door:{z:Math.round(bm[2]-.08),x0:X?bm[0]:bm[0]-.5,y0:X?bm[1]-.5:bm[1],x1:X?bm[0]:bm[0]+.5,y1:X?bm[1]+.5:bm[1],open:false},sw:[sc[0]+.5,sc[1]+.5,sc[2]],on:false,rooms:bh.length,hold:1,behind:bh,bar:1};
   if(!sd.has(rs0))out.lock.far=1;/* you came in beyond the bars (back from the next building) */}})();
 /* THE STATIONS (level 40, recipe stn, kept on its shaft: storyBuilding): a gate station is the run's gate, on its floor's
    doorway, not the monolith's (stn), and its key; the placement is the search's (patStations), so nothing here is
    random. It never stands open on coming in: nothing comes onto a floor behind it but the shaft */
 if(ST&&!out.gate&&!out.lock)(m.rooms||[]).forEach(function(r){if(!r.shaft||!r.stn||r.kind==='void')return;r.stn.forEach(function(o){if(o.k!=='gate'||out.gate)return;var x=r.x+o.x,y=r.y+o.y;
  out.gate=o.ax==='X'?{z:o.z,x0:x,y0:y,x1:x,y1:y+1,open:false,stn:1}:{z:o.z,x0:x,y0:y,x1:x+1,y1:y,open:false,stn:1};
  if(o.key){out.key=[r.x+o.key[0]+.5,r.y+o.key[1]+.5,o.key[2]];busy.add(ck(r.x+o.key[0],r.y+o.key[1],o.key[2]));}});});
 /* marks */
 var want=lv.marks!=null?lv.marks:Math.max(3,Math.min(12,Math.round(rooms.length/3))),pool=rooms.map(function(r){return{r:r,k:R.f()};}).sort(function(a,b){return a.k-b.k||a.r.id-b.r.id;});pool=pool.filter(function(p){return !p.r.nomark;});/* THE STRIDER: none in a room only it reaches */
 if(lv.trail){/* the rooms of the route first, evenly spread along it, so the marks lead the way */var rr=solved.rooms.slice(1,-1),pk=[];for(i=0;i<want&&rr.length;i++){var tid=rr[Math.floor((i+.5)*rr.length/Math.min(want,rr.length))];if(tid!=null&&pk.indexOf(tid)<0&&!(lv.upTo&&tid>=lv.upTo)&&!(g.byId.get(tid)||{}).nomark)pk.push(tid);}
  pool=pk.map(function(id){return{r:g.byId.get(id)};}).concat(pool.filter(function(p){return pk.indexOf(p.r.id)<0;}));}
 /* MARKS ON YOUR SIDE OF THE GAP (2026-11-18, the edge-case audit: level 15's three marks all lay beyond the bridge the
    Wire is strung over, and level 22's beyond the Hook's, off its middle; a monolith that waits on them could never
    wake). In a Story building with a bridge left out for good (the throw's, the Wire's, the Hook's: not the Unfold's or
    a machine's, which is laid before the claim), a mark is only put in a room walked to from the door you came in by
    without that bridge. Buildings with no such bridge are untouched (the pool, and so every mark, is as it was) */
 if(ST&&rooms.some(function(r){return r.gone&&!r.unf&&!r.swm;})){var mkF=m.infinity.fwd,mkR=mkF&&occ.get(ck(mkF.x,mkF.y,mkF.z)),mk0=mkR?mkR.id:solved.startRoom/* the canon way in, where the recipe names no level before */,mkFt=new Set([mk0]),mkQ=[mk0];
  while(mkQ.length){var mkI=mkQ.pop();(g.adj.get(mkI)||[]).forEach(function(e){var n=g.byId.get(e.to);if(!n||(n.gone&&!n.unf&&!n.swm)||mkFt.has(n.id))return;mkFt.add(n.id);mkQ.push(n.id);});}
  pool=pool.filter(function(p){return p.r&&mkFt.has(p.r.id);});}
 for(i=0;i<pool.length&&out.marks.length<want;i++){var c2=freeCell(pool[i].r);if(c2)out.marks.push([c2[0]+.5,c2[1]+.5,c2[2]]);}
 /* THE SANDBOX'S MARKS (2026-11-19, the monolith's links, step 2): model.sbxLocks.marks, the cubes the owner placed
    (moved with the building, infinityWindow), in place of the ones picked above; [] is none, so the monolith is awake.
    The picks above still run and stay busy, so nothing else the stream lays moves. A cube with no room is left out */
 var SBL=m.sbxLocks||null;
 if(SBL&&Array.isArray(SBL.marks)){out.marks=[];SBL.marks.forEach(function(q){var K=ck(q[0],q[1],q[2]);if(!occ.get(K))return;busy.add(K);out.marks.push([q[0]+.5,q[1]+.5,q[2]]);});}
 /* ITS KEY: where the owner put it, when the layer has a key at all; and a machine set free does not shut the monolith
    (index.html gmMachOf reads machFree) */
 if(SBL&&Array.isArray(SBL.key)&&out.key&&occ.get(ck(SBL.key[0],SBL.key[1],SBL.key[2]))){busy.add(ck(SBL.key[0],SBL.key[1],SBL.key[2]));out.key=[SBL.key[0]+.5,SBL.key[1]+.5,SBL.key[2]];}
 if(SBL&&SBL.free)out.machFree=1;
 /* traps */
 function doorAt(c){for(var d=0;d<4;d++){var k=bkey(c,[c[0]+DIR4[d][0],c[1]+DIR4[d][1],c[2]]),w=walls[k];if(doors.has(k)||w==='door')return true;}return false;}
 function inRoom(r,x,y){return x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.d;}
 var hw2=((m.settings&&m.settings.hallWidth)||.44)/2;/* a strip of studs runs the width of a hallway (the run tells the width: GM_BUILD), less a little each side (hs2) so no stud stands in a wall: the gap is far too narrow to pass */
 var hs2=hw2-.04;
 var tw=lv.traps!=null?lv.traps:Math.max(1,Math.min(8,Math.round(rooms.length/4))),tp=rooms.map(function(r){return{r:r,k:R.f()};}).sort(function(a,b){return a.k-b.k||a.r.id-b.r.id;});
 /* a journey (lv.route): what harms is put where you go, or nobody meets it. rt: the cubes the solver's route crosses, each
    with the way the route runs there (1 along y, 0 along x). Rooms on the route come first for stud fields, and the first
    field goes on a cube of the route itself. A level (no lv.route) is unchanged */
 var rt=new Map(),onRt=function(q){return rt.has(ck(q[0],q[1],q[2]));};
 if(lv.route||lv.hz){for(i=1;i<solved.pts.length;i++){var rtA=solved.pts[i-1],rtB=solved.pts[i],rtN=Math.max(1,Math.ceil(Math.hypot(rtB[0]-rtA[0],rtB[1]-rtA[1])/.1));
   for(var rtI=0;rtI<=rtN;rtI++){var rtZ=rtA[2]+(rtB[2]-rtA[2])*rtI/rtN-.08;if(Math.abs(rtZ-Math.round(rtZ))>.05)continue;rt.set(ck(Math.floor(rtA[0]+(rtB[0]-rtA[0])*rtI/rtN),Math.floor(rtA[1]+(rtB[1]-rtA[1])*rtI/rtN),Math.round(rtZ)),Math.abs(rtB[1]-rtA[1])>Math.abs(rtB[0]-rtA[0])?1:0);}}}
 if(lv.route){var rtRoom=function(p){return cellsOf(p.r).some(onRt);};tp=tp.filter(rtRoom).concat(tp.filter(function(p){return !rtRoom(p);}));}
 for(i=0;i<tp.length&&out.traps.length<tw;i++){var r=tp[i].r,cs=cellsOf(r).map(function(q){return{q:q,k:R.f()};}).sort(function(a,b){return a.k-b.k;});
  if(lv.route&&!out.traps.length)cs=cs.filter(function(c){return onRt(c.q);}).concat(cs.filter(function(c){return !onRt(c.q);}));
  for(var j=0;j<cs.length;j++){var q=cs[j].q,kq=ck(q[0],q[1],q[2]);if(busy.has(kq)||nearV.has(kq)||doorAt(q))continue;var x=q[0],y=q[1],z=q[2],t=null;
   if(r.w===1&&r.d>=3){/* a corridor running in y: a strip across it, with free floor before and after */
    if(inRoom(r,x,y-1)&&inRoom(r,x,y+1)&&!busy.has(ck(x,y-1,z))&&!busy.has(ck(x,y+1,z))){t={x0:x+.5-hs2,x1:x+.5+hs2,y0:y+.33,y1:y+.67,z:z,ax:1,amp:.8};busy.add(ck(x,y-1,z));busy.add(ck(x,y+1,z));}}
   else if(r.d===1&&r.w>=3){if(inRoom(r,x-1,y)&&inRoom(r,x+1,y)&&!busy.has(ck(x-1,y,z))&&!busy.has(ck(x+1,y,z))){t={x0:x+.33,x1:x+.67,y0:y+.5-hs2,y1:y+.5+hs2,z:z,ax:0,amp:.8};busy.add(ck(x-1,y,z));busy.add(ck(x+1,y,z));}}
   else if(r.w>=2&&r.d>=2){t={x0:x+.27,x1:x+.73,y0:y+.27,y1:y+.73,z:z};
    /* where it could slide a cube each way: free floor of the same room on both sides (ax 0 along x, 1 along y) */
    var fr=function(dx,dy){var kk=ck(x+dx,y+dy,z);return inRoom(r,x+dx,y+dy)&&!busy.has(kk)&&!nearV.has(kk)&&!doorAt([x+dx,y+dy,z]);};
    if(fr(-1,0)&&fr(1,0)){t.ax=0;t.amp=1;busy.add(ck(x-1,y,z));busy.add(ck(x+1,y,z));}else if(fr(0,-1)&&fr(0,1)){t.ax=1;t.amp=1;busy.add(ck(x,y-1,z));busy.add(ck(x,y+1,z));}
    /* free on one side only: half a cube each way about a spot half a cube toward that side (sh) */
    else{var one=[[1,0],[-1,0],[0,1],[0,-1]].filter(function(dd){return fr(dd[0],dd[1]);})[0];if(one){t.ax=one[0]?0:1;t.amp=.5;t.sh=(one[0]||one[1])*.5;busy.add(ck(x+one[0],y+one[1],z));}}}
   if(t){busy.add(kq);out.traps.push(t);break;}}}
 /* DYNAMICS: only where a recipe asks (a journey: lv.patrol, lv.gates, lv.blades, lv.pace). Own random stream, so a
    level without them is unchanged. The game moves them by the run's time (gmDyn); here is only what and where.
    - patrol: a share of the stud fields slide to and fro (mv: axis, reach in cubes, speed, phase; b: where it rests)
    - doors: doorways on the route that open and shut (per seconds a cycle, duty the share of it open, ph)
    - blades: a slot across a hallway or a cube of a room; a blade stands out of it for part of each cycle */
 out.doors=[];out.blades=[];
 if(lv.patrol||lv.gates||lv.blades){var RD=makeRng(String(seed)+'::dyn'),pace=lv.pace||1,inSet=new Set(rooms.map(function(r){return r.id;}));
  var moved=0;if(lv.patrol)out.traps.forEach(function(t){var k=RD.f(),w=(1.1+RD.f()*.5)*pace,ph=RD.f()*6.2832;if(!t.amp||(k>=lv.patrol&&!(lv.route&&!moved)))return;moved=1;var sh=t.sh||0;t.b=[t.x0+(t.ax?0:sh),t.y0+(t.ax?sh:0),t.x1+(t.ax?0:sh),t.y1+(t.ax?sh:0)];t.mv={ax:t.ax,a:t.amp,w:w,ph:ph};});
  if(lv.gates){var dc=[],prevId=solved.startRoom;E.forEach(function(e,ei){var from=prevId;prevId=e.to;if(ei===0||e.kind!=='door'||e.pts.length!==3||!inSet.has(from)||!inSet.has(e.to))return;dc.push({e:e,k:RD.f()});});
   dc.sort(function(a,b){return a.k-b.k;});
   /* not enough doorways on the route: the other doorways of the building, after them */
   var dseen=new Set(dc.map(function(q){return q.e.pts[1].join(',');})),dmore=[];rooms.forEach(function(r){(g.adj.get(r.id)||[]).forEach(function(e){var mk=e.kind==='door'&&e.pts.length===3?e.pts[1].join(','):null,kx=RD.f();if(!mk||dseen.has(mk)||!inSet.has(e.to)||r.id===solved.startRoom||e.to===solved.startRoom)return;dseen.add(mk);dmore.push({e:e,k:kx});});});
   dmore.sort(function(a,b){return a.k-b.k;});dc=dc.concat(dmore);
   for(i=0;i<dc.length&&out.doors.length<lv.gates;i++){var dm=dc[i].e.pts[1];if(inWay(dm))continue;/* NOTHING SHUTS IN A FLIGHT'S WAY */if(out.lock&&Math.abs(dm[0]-(out.lock.door.x0+out.lock.door.x1)/2)<1e-6&&Math.abs(dm[1]-(out.lock.door.y0+out.lock.door.y1)/2)<1e-6&&Math.round(dm[2]-.08)===out.lock.door.z)continue;/* the barred doorway of the locked room does not also open and shut */var dX=Math.abs(dm[0]-Math.round(dm[0]))<1e-6&&Math.abs(dm[1]-Math.round(dm[1]))>.1,per=(2.6+RD.f()*1.2)/pace;
    out.doors.push({z:Math.round(dm[2]-.08),x0:dX?dm[0]:dm[0]-.5,y0:dX?dm[1]-.5:dm[1],x1:dX?dm[0]:dm[0]+.5,y1:dX?dm[1]+.5:dm[1],open:true,per:per,duty:.55,ph:RD.f()*per});}}
  if(lv.blades){var bu=new Set(),bhw=hw2-.08;/* half a saw's plate across a hallway (ported from claude/brave-leakey, 2026-11-14): the walls' inner faces are at hw2-.035 (see hAt), the frame round the plate is .035 more, and .01 to spare. It was hw2, so the plate and the disc went into both walls. In a room the plate stops .08 short of the cube's edges (it was .04) for the same reason */
   /* a journey: on the route first, one to a room, hallways before rooms (in a hallway there is no way round), and across
      the way the route runs. What is left over goes anywhere, as in a level */
   if(lv.route){var bc=[];rooms.forEach(function(r){cellsOf(r).forEach(function(q){var d=rt.get(ck(q[0],q[1],q[2]));if(d==null)return;bc.push({r:r,q:q,d:d,c:(r.w===1&&r.d>=3)||(r.d===1&&r.w>=3)?0:1,k:RD.f()});});});
    bc.sort(function(a,b){return a.c-b.c||a.k-b.k;});
    for(i=0;i<bc.length&&out.blades.length<lv.blades;i++){var cr=bc[i].r,cq=bc[i].q,cK=ck(cq[0],cq[1],cq[2]),cper=(2+RD.f()*1)/pace,cph=RD.f()*cper,cx=cq[0],cy=cq[1],cl=null;if(bu.has(cr.id)||busy.has(cK)||nearV.has(cK)||doorAt(cq))continue;
     if(cr.w===1&&cr.d>=3)cl={x0:cx+.5-bhw,x1:cx+.5+bhw,y0:cy+.46,y1:cy+.54};else if(cr.d===1&&cr.w>=3)cl={x0:cx+.46,x1:cx+.54,y0:cy+.5-bhw,y1:cy+.5+bhw};
     else if(cr.w>=2&&cr.d>=2)cl=bc[i].d?{x0:cx+.08,x1:cx+.92,y0:cy+.46,y1:cy+.54}:{x0:cx+.46,x1:cx+.54,y0:cy+.08,y1:cy+.92};
     if(cl){cl.z=cq[2];cl.per=cper;cl.duty=.45;cl.ph=cph;cl.h=0;busy.add(cK);bu.add(cr.id);out.blades.push(cl);}}}
   var bp=rooms.map(function(r){return{r:r,k:RD.f()};}).sort(function(a,b){return a.k-b.k||a.r.id-b.r.id;});
   for(i=0;i<bp.length&&out.blades.length<lv.blades;i++){if(bu.has(bp[i].r.id))continue;var br=bp[i].r,bcs=cellsOf(br).map(function(q){return{q:q,k:RD.f()};}).sort(function(a,b){return a.k-b.k;});
    for(var bj=0;bj<bcs.length;bj++){var bq=bcs[bj].q,bk=ck(bq[0],bq[1],bq[2]),bper=(2+RD.f()*1)/pace,bph=RD.f()*bper,along=RD.f()<.5;if(busy.has(bk)||nearV.has(bk)||doorAt(bq))continue;var bx=bq[0],byy=bq[1],bl=null;
     if(br.w===1&&br.d>=3)bl={x0:bx+.5-bhw,x1:bx+.5+bhw,y0:byy+.46,y1:byy+.54};else if(br.d===1&&br.w>=3)bl={x0:bx+.46,x1:bx+.54,y0:byy+.5-bhw,y1:byy+.5+bhw};
     else if(br.w>=2&&br.d>=2)bl=along?{x0:bx+.08,x1:bx+.92,y0:byy+.46,y1:byy+.54}:{x0:bx+.46,x1:bx+.54,y0:byy+.08,y1:byy+.92};
     if(bl){bl.z=bq[2];bl.per=bper;bl.duty=.45;bl.ph=bph;bl.h=0;busy.add(bk);out.blades.push(bl);break;}}}}}
 /* MORE HAZARDS (lv.hz: how many of each; a level's recipe or a journey's schedule). Own random stream. What each one
    is and does is in the game (gmHzPose, gmDyn); here only what and where. A hallway site is a cube of a narrow room
    with a cube of the same room before and after it (ux, uy: the way the hallway runs); a room site is a cube of a
    room two or more wide. Sites the route crosses come first, or nobody meets them.
    beam: a bar across a hallway at head height, sweeping along it (slide under). piston: a block that shoots out of
    one wall of a hallway. pend: a blade on an arm swinging across a hallway. gap: a pit in a hallway with a plate
    that slides over it and away. drop: a floor tile that falls away after you step on it. crush: a slab that comes
    down over a cube. spin: a post with a low arm and a high arm, turning. conv: a strip of studs that travels the
    length of a hallway, again and again (it is a stud field: out.traps). close: a room whose two walls move in once
    you are inside. (An eraser, a line moving east with nothing left behind it, was built and removed the same day.) */
 out.hz=[];
 if(lv.hz){var RH=makeRng(String(seed)+'::hz'),HQ=lv.hz,hp=lv.pace||1,hSites=[],rSites=[],hN=function(k){return Math.max(0,Math.round(+HQ[k]||0));},hPer=function(a,b){return(a+RH.f()*b)/hp;};
  /* ROOM TO STEP OFF: no hazard goes in a cube that touches the cube of another, corners included, whatever kind either
     is (studs and saws too). A falling tile had a rotating bar in the next cube: you stepped off one into the other */
  var hTaken=new Set(),hTake=function(x,y,z){hTaken.add(ck(x,y,z));};out.traps.forEach(function(t){for(var tx=Math.floor(t.x0+.01);tx<=Math.floor(t.x1-.01);tx++)for(var ty=Math.floor(t.y0+.01);ty<=Math.floor(t.y1-.01);ty++)hTake(tx,ty,t.z);});
  out.blades.forEach(function(b){hTake(Math.floor((b.x0+b.x1)/2),Math.floor((b.y0+b.y1)/2),b.z);});
  /* two hazards along one hallway may stand a cube apart (hHall: the ones on hallway sites): there you meet them one after the other, in a line */
  var hHall=new Set();hTaken.forEach(function(k){var r0=occ.get(k);if(r0&&(r0.w===1||r0.d===1))hHall.add(k);});/* studs, saws and a conveyor that stand in a hallway count as hallway hazards too */
  var hFree=function(q,inHall){var K=ck(q[0],q[1],q[2]);if(busy.has(K)||nearV.has(K)||doorAt(q))return false;for(var ay=-1;ay<=1;ay++)for(var ax=-1;ax<=1;ax++){var nk=ck(q[0]+ax,q[1]+ay,q[2]);if(hTaken.has(nk)&&occ.get(nk)===occ.get(K)&&!(inHall&&hHall.has(nk)))return false;}return true;};/* only within one room: through a wall there is no stepping from one into the other */
  /* conv: a whole hallway four cubes or longer with nothing else in it */
  var hDone=new Set();
  for(i=0;i<rooms.length&&hN('conv')>0;i++){var vr=rooms[i],vy=vr.w===1&&vr.d>=4,vx=vr.d===1&&vr.w>=4;if(!vy&&!vx)continue;if(out.hz.cv>=hN('conv'))break;
   if(cellsOf(vr).some(function(q){var K=ck(q[0],q[1],q[2]);return busy.has(K)||nearV.has(K);}))continue;
   var vl=vy?vr.d:vr.w,vm=(vy?vr.y:vr.x)+vl/2,vc=(vy?vr.x:vr.y)+.5,va=vl/2-.9,vt=vy?{x0:vc-hs2,x1:vc+hs2,y0:vm-.17,y1:vm+.17,z:vr.z,ax:1,amp:va}:{x0:vm-.17,x1:vm+.17,y0:vc-hs2,y1:vc+hs2,z:vr.z,ax:0,amp:va};
   vt.b=[vt.x0,vt.y0,vt.x1,vt.y1];vt.mv={ax:vt.ax,a:va,w:.55*hp,ph:RH.f()*10,conv:1};out.traps.push(vt);out.hz.cv=(out.hz.cv||0)+1;hDone.add(vr.id);cellsOf(vr).forEach(function(q){busy.add(ck(q[0],q[1],q[2]));hTake(q[0],q[1],q[2]);});}
  /* close: a small room on the route, not the first and not the last */
  var onRoute=new Set(solved.rooms||[]),cl=rooms.filter(function(r){return r.w>=2&&r.d>=2&&r.w*r.d<=12&&r.h===1&&r.id!==solved.startRoom&&r.id!==solved.goalRoom&&!cellsOf(r).some(function(q){var K=ck(q[0],q[1],q[2]);return busy.has(K)||nearV.has(K);});}).map(function(r){return{r:r,on:onRoute.has(r.id)?0:1,k:RH.f()};}).sort(function(a,b){return a.on-b.on||a.k-b.k;});
  /* THE BRACE's room (recipe: close, a room id; storyBuilding marks it closeR): the closing room is that room and no other,
     even with a mark in it. Chosen after the draw, so nothing else in the layer moves */
  var clP=rooms.filter(function(r){return r.closeR&&r.h===1;});if(clP.length)cl=clP.map(function(r){return{r:r,on:0,k:0};});
  for(i=0;i<cl.length&&i<hN('close');i++){var cr2=cl[i].r;out.hz.push({k:'close',x0:cr2.x,y0:cr2.y,x1:cr2.x+cr2.w,y1:cr2.y+cr2.d,z:cr2.z,ax:cr2.w<=cr2.d?0:1,T:(1.5+.45*(cr2.w+cr2.d))/Math.sqrt(hp)});hDone.add(cr2.id);cellsOf(cr2).forEach(function(q){busy.add(ck(q[0],q[1],q[2]));hTake(q[0],q[1],q[2]);});
   /* a mark in THE BRACE's room is set on the room's middle line, across the way the walls move: in the lane, wherever they are held */
   if(cr2.closeR)out.marks.forEach(function(q){if(Math.round(q[2])===cr2.z&&q[0]>cr2.x&&q[0]<cr2.x+cr2.w&&q[1]>cr2.y&&q[1]<cr2.y+cr2.d){if(cr2.w<=cr2.d)q[0]=cr2.x+cr2.w/2;else q[1]=cr2.y+cr2.d/2;}});}
  rooms.forEach(function(r){if(hDone.has(r.id)||r.h!==1)return;var nar=(r.w===1&&r.d>=3)?1:(r.d===1&&r.w>=3)?0:-1;cellsOf(r).forEach(function(q){var on=rt.has(ck(q[0],q[1],q[2]))?0:1;
    if(nar>=0){var a=nar?[0,1]:[1,0];if(!inRoom(r,q[0]-a[0],q[1]-a[1])||!inRoom(r,q[0]+a[0],q[1]+a[1]))return;
     /* walled on both sides in its own cube: a piston needs a wall to come out of and a pendulum walls to swing between. It was the cube each way as well, which left journeys with a third of the hallway hazards (loosened at the owner's word, 2026-11-13); a beam may now sweep past an opening */
     for(var hk=0;hk<=0;hk++)for(var hs=-1;hs<=1;hs+=2){var hc0=[q[0]+a[0]*hk,q[1]+a[1]*hk,q[2]],hc1=[hc0[0]-a[1]*hs,hc0[1]+a[0]*hs,q[2]],hK=bkey(hc0,hc1),hw0=walls[hK];if(doors.has(hK)||hw0==='door'||hw0==='none'||hw0==='half'||hw0==='slot')return;}
     hSites.push({q:q,ux:a[0],uy:a[1],on:on,k:RH.f()});}
    else if(r.w>=2&&r.d>=2)rSites.push({q:q,on:on,k:RH.f()});});});
  var hSort=function(a,b){return a.on-b.on||a.k-b.k;};hSites.sort(hSort);rSites.sort(hSort);
  var takeH=function(){for(var j=0;j<hSites.length;j++){var c=hSites[j];if(c.used||!hFree(c.q,true))continue;c.used=1;hTake(c.q[0],c.q[1],c.q[2]);hHall.add(ck(c.q[0],c.q[1],c.q[2]));busy.add(ck(c.q[0],c.q[1],c.q[2]));busy.add(ck(c.q[0]-c.ux,c.q[1]-c.uy,c.q[2]));busy.add(ck(c.q[0]+c.ux,c.q[1]+c.uy,c.q[2]));return c;}return null;};
  var takeR=function(){for(var j=0;j<rSites.length;j++){var c=rSites[j];if(c.used||!hFree(c.q))continue;c.used=1;hTake(c.q[0],c.q[1],c.q[2]);busy.add(ck(c.q[0],c.q[1],c.q[2]));return c;}return null;};
  var hAt=function(c,o){o.cx=c.q[0]+.5;o.cy=c.q[1]+.5;o.z=c.q[2];if(c.ux!=null){o.ux=c.ux;o.uy=c.uy;o.hw=hw2-.035;/* to the inner face of the hallway's walls: they stand half their thickness inside the hallway's width (measured with the walker: .255 for a width of .58). It was the width itself, so blocks touched or stood in the walls */}return o;},hc;
  /* one of each kind in turn, so a short supply of sites is shared out and not spent on the first kind */
  var hLeft={beam:hN('beam'),piston:hN('piston'),pend:hN('pend'),gap:hN('gap'),drop:hN('drop'),crush:hN('crush'),spin:hN('spin')},hAny=true;
  while(hAny){hAny=false;
   if(hLeft.beam>0&&(hc=takeH())){hLeft.beam--;hAny=true;out.hz.push(hAt(hc,{k:'beam',reach:.9,per:hPer(3.2,1.2),ph:RH.f()*4}));}
   if(hLeft.pend>0&&(hc=takeH())){hLeft.pend--;hAny=true;out.hz.push(hAt(hc,{k:'pend',amp:.42,per:hPer(2.4,.8),ph:RH.f()*4}));}
   if(hLeft.piston>0&&(hc=takeH())){hLeft.piston--;hAny=true;out.hz.push(hAt(hc,{k:'piston',sd:RH.f()<.5?1:-1,per:hPer(2.6,1),ph:RH.f()*4}));}
   if(hLeft.gap>0&&(hc=takeH())){hLeft.gap--;hAny=true;out.hz.push(hAt(hc,{k:'gap',per:hPer(3.4,1),ph:RH.f()*4}));}
   if(hLeft.spin>0&&(hc=takeR())){hLeft.spin--;hAny=true;out.hz.push(hAt(hc,{k:'spin',w:(1.3+RH.f()*.5)*hp*(RH.f()<.5?1:-1),ph:RH.f()*6}));}
   if(hLeft.crush>0&&(hc=takeR()||takeH())){hLeft.crush--;hAny=true;out.hz.push(hAt(hc,{k:'crush',per:hPer(3,1.2),ph:RH.f()*4}));}
   if(hLeft.drop>0&&(hc=(hLeft.drop%2?takeR():takeH())||takeR()||takeH())){hLeft.drop--;hAny=true;out.hz.push(hAt(hc,{k:'drop',x:hc.q[0],y:hc.q[1]}));}}}
 /* THE SANDBOX'S HAZARDS (2026-11-19, owner: "pits and falling floor", placed on a cube): model.hzAt, {k,x,y,z} in the
    model's cubes (infinityWindow moves them with the building), after the seeded ones. A hallway kind (beam, pend,
    piston, gap) only in a room one cube wide, running its length; the rest anywhere. Times are fixed, not drawn */
 (m.hzAt||[]).forEach(function(q,i){var K=ck(q.x,q.y,q.z),r=occ.get(K);if(!r||busy.has(K))return;var o={k:q.k,cx:q.x+.5,cy:q.y+.5,z:q.z},pc=(lv.pace||1),ph=(i*1.7)%4;
  if(/^(beam|pend|piston|gap)$/.test(q.k)){if(r.w!==1&&r.d!==1)return;o.ux=r.w===1?0:1;o.uy=r.w===1?1:0;o.hw=hw2-.035;}
  if(q.k==='beam'){o.reach=.9;o.per=3.8/pc;o.ph=ph;}else if(q.k==='pend'){o.amp=.42;o.per=2.8/pc;o.ph=ph;}else if(q.k==='piston'){o.sd=i%2?-1:1;o.per=3.1/pc;o.ph=ph;}
  else if(q.k==='gap'){o.per=3.9/pc;o.ph=ph;}else if(q.k==='spin'){o.w=1.5*pc*(i%2?-1:1);o.ph=(i*1.3)%6;}else if(q.k==='crush'){o.per=3.6/pc;o.ph=ph;}else if(q.k==='drop'){o.x=q.x;o.y=q.y;}else return;
  busy.add(K);out.hz.push(o);});
 if(brCells.size)out.marks=out.marks.filter(function(q){return !brCells.has(ck(Math.floor(q[0]),Math.floor(q[1]),Math.round(q[2])));});/* a mark laid along the route in a room that is now a bridge may hang where no slab is */
 /* THE RILL (FLOORX.rill; owner, 2026-11-23, card 11 of concepts/LABRYNTH_floors.html): a channel of water in the floor
    from a small basin to the monolith's room, through the doorways. It follows the route's last stretch on the monolith's
    storey, through at most FLOORX.rill doorways, and never from the room you start in, so it is found near the end, not
    followed from the start. In each room it runs from cube middle to cube middle with one turn at most; it keeps off
    stairs, ladders, pads, holes, bridges, traps, blades and the hazards (a room that cannot be crossed so starts it again
    after that room). Worked out last, from the route alone and with no draw of the seed, so nothing else in the layer
    moves. {p: [[x,y]...] from the basin to the end, z: the floor}; the page draws it and checks it against the floor
    (gmRill). A level's recipe turns it off with rill 0 */
 if(FLOORX&&FLOORX.rill&&lv.rill!==0)(function(){var E=solved.edges||[],G=solved.goal,MX=FLOORX.rill|0;if(!G||!E.length||MX<1)return;
  var gz=G.z,bad=new Set(),j;function blk(x,y,z){bad.add(ck(x,y,z));}
  function rct(x0,y0,x1,y1,z){for(var x=Math.floor(x0+.01);x<=Math.floor(x1-.01);x++)for(var y=Math.floor(y0+.01);y<=Math.floor(y1-.01);y++)blk(x,y,z);}
  (m.links||[]).forEach(function(l){if(!isVert(l)&&!isPad(l))return;var cs=[[l.x,l.y]];if(l.long&&l.kind==='stair')cs.push(stairExt(l));cs.forEach(function(c){blk(c[0],c[1],l.z);blk(c[0],c[1],l.z+1);});});
  (m.holes||[]).forEach(function(h){bad.add(h);});brCells.forEach(function(K){bad.add(K);});
  out.traps.forEach(function(t){var z=Math.round(t.z),r;if(t.mv){r=occ.get(ck(Math.floor((t.x0+t.x1)/2),Math.floor((t.y0+t.y1)/2),z));if(r)cellsOf(r).forEach(function(q){blk(q[0],q[1],q[2]);});}else rct(t.x0,t.y0,t.x1,t.y1,z);});
  (out.blades||[]).forEach(function(b){if(b.x0!=null)rct(b.x0,b.y0,b.x1,b.y1,Math.round(b.z));});
  (out.hz||[]).forEach(function(h){if(h.k==='close')rct(h.x0,h.y0,h.x1,h.y1,h.z);else if(h.cx!=null)blk(Math.floor(h.cx),Math.floor(h.cy),h.z);});
  /* its way: through the doorways of the monolith's storey, rooms to the monolith's room (a breadth-first search back
     from it, at most MX doorways). The room furthest back is its head, a room on the route before one off it, never
     the room you start in. So it is often the route's last stretch, and sometimes comes in from a room to the side:
     followed, it always leads to the monolith, though not always by the short way */
  var zz=function(p){return Math.round(p[2]-.08);},cl=function(p){return[Math.floor(p[0]),Math.floor(p[1])];},adj=solved.graph.adj,gr=occ.get(ck(G.x,G.y,gz));if(!gr||!adj)return;
  var onR=new Set(solved.rooms||[]),dep=new Map([[gr.id,0]]),nxt=new Map(),fr=[gr.id],hd=null;
  while(fr.length){var u=fr.shift(),du=dep.get(u);if(du>=MX)continue;(adj.get(u)||[]).forEach(function(e){if(e.kind!=='door'||dep.has(e.to)||e.to===solved.startRoom||zz(e.pts[0])!==gz||zz(e.pts[e.pts.length-1])!==gz)return;dep.set(e.to,du+1);fr.push(e.to);});}
  dep.forEach(function(d,id){if(!d)return;var s=d*2+(onR.has(id)?1:0);if(!hd||s>hd.s||(s===hd.s&&String(id)<String(hd.id)))hd={id:id,s:s};});
  if(!hd)return;
  /* the doorways from the head to the monolith's room, each the first of the room's that steps one nearer */
  var tl=[],cu=hd.id;while(cu!==gr.id){var dc=dep.get(cu),st=(adj.get(cu)||[]).filter(function(e){return e.kind==='door'&&dep.get(e.to)===dc-1&&zz(e.pts[0])===gz&&zz(e.pts[e.pts.length-1])===gz;})[0];if(!st)return;tl.push(st);cu=st.to;}
  var ins=[null],outs=[];for(j=0;j<tl.length;j++){outs.push(cl(tl[j].pts[0]));ins.push(cl(tl[j].pts[tl[j].pts.length-1]));}outs.push([G.x,G.y]);
  function ok(x,y,r){var K=ck(x,y,gz);return occ.get(K)===r&&!bad.has(K);}
  function leg(a,b,r){var dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]),x=a[0],y=a[1];for(;;){if(!ok(x,y,r))return false;if(x===b[0]&&y===b[1])return true;x+=dx;y+=dy;}}
  function way(A,B,r){if(A[0]===B[0]||A[1]===B[1])return leg(A,B,r)?[A,B]:null;var o=[[B[0],A[1]],[A[0],B[1]]];for(var q=0;q<2;q++)if(leg(A,o[q],r)&&leg(o[q],B,r))return[A,o[q],B];return null;}
  /* a head (the first room, or one after a room that could not be crossed): the basin at the cube of the room furthest
     from where the water leaves it, that a way with one turn joins */
  function head(B,r){var b=null;cellsOf(r).forEach(function(q){var A=[q[0],q[1]],d=Math.abs(A[0]-B[0])+Math.abs(A[1]-B[1]);if(b&&d<=b.d)return;var w=way(A,B,r);if(w)b={d:d,w:w};});return b?b.w:null;}
  var P=[],cut=false;function put(c){var q=[c[0]+.5,c[1]+.5],l=P[P.length-1];if(!l||Math.abs(l[0]-q[0])+Math.abs(l[1]-q[1])>1e-9)P.push(q);}
  for(j=0;j<outs.length;j++){var A=ins[j],B=outs[j],r=occ.get(ck(B[0],B[1],gz)),w=null,last=j===outs.length-1;
   if(r){if(!P.length)w=last&&A?way(A,B,r):head(B,r);/* the monolith's own room, after a cut: from its doorway */
    else if(occ.get(ck(A[0],A[1],gz))===r){if(A[0]===B[0]||A[1]===B[1])w=way(A,B,r);
     else{var o=[[B[0],A[1]],[A[0],B[1]]],l2=P[P.length-1],l1=P[P.length-2];
      if(l1&&Math.abs(l2[1]-l1[1])>Math.abs(l2[0]-l1[0]))o=[o[1],o[0]];/* come in along y: carry on along y before the turn */
      for(var q=0;q<2&&!w;q++)if(leg(A,o[q],r)&&leg(o[q],B,r))w=[A,o[q],B];}}}
   if(!w){if(last)break;P=[];cut=true;continue;}/* this room cannot be crossed: start again after it (the monolith's: end at its doorway) */
   if(last){/* the end stops short of the monolith, a basin at its foot */w.forEach(put);if(P.length>1){var e1=P[P.length-1],e0=P[P.length-2],dl=Math.hypot(e1[0]-e0[0],e1[1]-e0[1]);if(dl>.5)P[P.length-1]=[e1[0]+(e0[0]-e1[0])*.45/dl,e1[1]+(e0[1]-e1[1])*.45/dl];else P.pop();}break;}
   w.forEach(put);if(!last){var dp=tl[j].pts[1];P.push([dp[0],dp[1]]);}}
  /* one point to each turn */
  var S=[];P.forEach(function(q){var n=S.length;if(n>=2){var a=S[n-2],b=S[n-1];if(Math.abs((b[0]-a[0])*(q[1]-b[1])-(b[1]-a[1])*(q[0]-b[0]))<1e-9){S[n-1]=q;return;}}S.push(q);});
  var len=0;for(j=1;j<S.length;j++)len+=Math.hypot(S[j][0]-S[j-1][0],S[j][1]-S[j-1][1]);
  if(len>=1.5)out.rill={p:S,z:gz,cut:cut};})();
 if(out.rill)(function(){var p=out.rill.p,z=out.rill.z,i,j;for(i=1;i<p.length;i++){var a=p[i-1],b=p[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.25));for(j=0;j<=n;j++)busy.add(ck(Math.floor(a[0]+(b[0]-a[0])*j/n),Math.floor(a[1]+(b[1]-a[1])*j/n),z));}})();/* THE RILL's cubes: the floors that change the way (FLOORW) keep off them */
 /* FLOORS THAT CHANGE THE WAY (FLOORW): what buildScene's floorWays must keep off, left on the model as a run's cuts
    and floats are. busy: every cube something is in; soft: those of them that hold only a mark or the key (a small thing over the cube's middle); near: the cubes beside a stair, a ladder, a pad or a hole;
    comp: rooms with the same number are walked between both ways with the gate, the bars and every timed doorway
    shut (a fall through the stepping stones never passes one). Nothing here draws from a random stream */
 delete m.floorw;
 if(FLOORW&&lv.floorw!==0&&(!ST||FLOORW.story||lv.floorw)&&!m.sbxLocks&&!(m.hzAt&&m.hzAt.length)&&!(m.gone&&m.gone.length))(function(){
  var shut=[],par=new Map(),fnd=function(a){while(par.get(a)!==a){par.set(a,par.get(par.get(a)));a=par.get(a);}return a;},dir=new Set(),comp={};
  if(out.gate)shut.push(out.gate);if(out.lock&&out.lock.door)shut.push(out.lock.door);(out.doors||[]).forEach(function(d){shut.push(d);});
  var isShut=function(e){if(e.kind!=='door'||!e.pts||e.pts.length!==3)return false;var p=e.pts[1];return shut.some(function(d){return Math.abs(p[0]-(d.x0+d.x1)/2)<1e-6&&Math.abs(p[1]-(d.y0+d.y1)/2)<1e-6&&Math.round(p[2]-.08)===d.z;});};
  g.byId.forEach(function(_,id){par.set(id,id);});
  g.adj.forEach(function(es,id){es.forEach(function(e){if(!isShut(e)&&par.has(e.to))dir.add(id+'>'+e.to);});});
  dir.forEach(function(k){var q=k.split('>'),a=+q[0],b=+q[1];if(dir.has(b+'>'+a))par.set(fnd(a),fnd(b));});
  g.byId.forEach(function(_,id){comp[id]=fnd(id);});
  var soft=out.marks.map(function(q){return ck(Math.floor(q[0]),Math.floor(q[1]),Math.round(q[2]));});if(out.key)soft.push(ck(Math.floor(out.key[0]),Math.floor(out.key[1]),Math.round(out.key[2])));
  m.floorw={busy:Array.from(busy),soft:soft,near:Array.from(nearV),start:solved.startRoom,goal:solved.goalRoom,comp:comp};if(lv.upTo)m.floorw.upTo=lv.upTo;})();
 return out;
}
/* ---------------- JOURNEY ----------------
 An endless chain of buildings joined by bridges across the void. Building i of a journey is one generate() call whose
 settings are worked out from the journey's seed, i and a difficulty profile, so the same seed always gives the same
 chain. A run holds a window of two: building i and building i+1 as one model, with a bridge from i's east port to
 i+1's west port. You start at i's west port and the goal stands at i+1's west port; reaching it moves the window on.
 - JOURNEY: the three profiles, the one place difficulty lives. modes (the families of building), grid and levels
   (ranges), set (generator settings), hold (buildings in a row of one family), rooms (fewest and most rooms a building
   may have: a cost cap, so harder never means a heavier frame), trail (spheres along the route), traps (stud fields:
   none at first, one more every two buildings up to the second number), slots (0: none are cut).
   What moves, and grows the further you go: patrol [from building, share] the share of stud fields that slide to and
   fro from that building on (the first field that can slide always does); gates and blades [at the start, one more
   every so many buildings, at most, from which building (0 if left out)] doorways that open and shut and blades that
   rise out of the floor. Blades and the first stud field are put on the route (gameLayer, lv.route). Everything that moves runs faster with depth (pace: 1 at
   the first building, 1.8 from the twentieth). Every building has two floors or more.
 - the journey's seed also gives the world its character: the order of the families and a lean toward smaller or larger
   buildings, the same for the whole journey.
 - a port depends on its own building only (the ground-floor cube furthest east or west in its row), so a building
   is the same whether it is the far one of a window or the near one of the next. */
var JOURNEY={
 accessible:{name:'Accessible',modes:['cluster','section','ziggurat','sparse'],grid:[10,12],levels:[2,3],set:{variation:.9,conn:.35},hold:3,rooms:[4,60],trail:1,traps:[0,2],slots:0,patrol:[3,.34],gates:[1,3,1,2],blades:[1,4,2,1],hz:{beam:[1,4,2,3],drop:[1,4,2,4],pend:[1,5,1,5],gap:[1,6,1,6],crush:[1,6,1,7]}},
 disorienting:{name:'Disorienting',modes:['bars','towers','branch','rings'],grid:[10,13],levels:[2,3],set:{variation:.6,conn:.25},hold:2,rooms:[8,60],trail:0,traps:[1,4],slots:1,patrol:[2,.5],gates:[1,4,3],blades:[1,3,4],hz:{beam:[1,3,2,1],piston:[1,4,2,2],drop:[1,3,3,1],pend:[1,4,2,2],spin:[1,4,2,3],crush:[1,4,2,3],gap:[1,5,2,4],conv:[1,6,1,4],close:[1,8,1,6]}},
 labyrinth:{name:'Labyrinth',modes:['grid','rings','spiral','branch'],grid:[11,13],levels:[3,4],set:{variation:.4,conn:.3,complexity:.8},hold:1,rooms:[12,100],trail:0,traps:[2,6],slots:1,patrol:[0,1],gates:[2,3,5],blades:[2,2,6],hz:{beam:[1,2,3],piston:[1,3,2,1],drop:[2,2,4],pend:[1,3,2,1],spin:[1,3,2,1],crush:[1,3,2,2],gap:[1,4,2,2],conv:[1,4,2,2],close:[1,5,2,3]}}};
var JOURNEY_ARCH={arch:1,cols:1,vault:1,round:0,sky:1,ramp:1,eaves:1,tall:3,spiral:1,screen:9,rcut:20,rtop:30,dome:1};/* dome: roof crowns (roofCrowns); rcut: roof cuts (buildScene, roofCuts); rtop: roof tops (roofTops) *//* round is built but off: the walk test found spots between a rounded corner and its wall that the body could not leave *//* the architecture every building of a journey gets (see AR in buildScene, archize) */
var JOURNEY_GAP=3;/* cubes of open air between two buildings */
function journeySettings(seed,i,profile){var P=JOURNEY[profile]||JOURNEY.accessible,WR=makeRng(String(seed)+'::world'),order=P.modes.slice(),k,q;
 for(k=order.length-1;k>0;k--){var j=Math.floor(WR.f()*(k+1)),t=order[k];order[k]=order[j];order[j]=t;}
 /* the world's character, the same for every building of the journey: one family never appears (when there are four),
    and the world leans toward small or large, flat or tall, plain or varied rooms, few or many loops */
 var lean=WR.f(),tall=WR.f(),vary=WR.f(),loopy=WR.f();if(order.length>3)order.pop();
 var R=makeRng(String(seed)+'::b'+i),st={};for(q in DEFAULTS)st[q]=DEFAULTS[q];for(q in P.set)st[q]=P.set[q];
 st.mode=order[Math.floor(i/P.hold)%order.length];
 st.grid=P.grid[0]+Math.round((P.grid[1]-P.grid[0])*(lean*.7+R.f()*.3));st.levels=P.levels[0]+Math.round((P.levels[1]-P.levels[0])*(tall*.7+R.f()*.3));
 st.variation=clampF(st.variation+(vary-.5)*.5,0,1);st.conn=clampF(st.conn+(loopy-.5)*.3,0,1);
 st.pads=.3;st.roomy=.8;st.corridor=6;st.seed=String(seed)+'/'+i;st.lv={slots:P.slots};st.arch=JOURNEY_ARCH;var PRJ=pieceReg();if(PRJ){st.arch={};for(var pq in JOURNEY_ARCH)st.arch[pq]=JOURNEY_ARCH[pq];PRJ.stage(st.arch,null);}/* THE PIECES' amounts for Endless */return st;}
/* ONE ERA A BUILDING (owner, 2026-11-20: "lets update our endless with our new architecture"; asked how, "One era per
   building", and the Story's maze walls and muqarnas doorways too). Every Endless building takes one of the Story's
   three stages from its own cell and the world's seed alone (so it is the same far and near, every visit, and a
   neighbour is as likely to differ as not): Early (levels 1-10), Greek (11-25) or Late (26 on). It is then dressed as a
   Story building of that stage: the pieces' amounts for the stage (LAB_PIECES.stage with the stage's level), the maze
   walls as storyBuilding gives them (8, 10, 12 in a hundred; tier 0, 1, 2) and, Late only, muqarnas portals (30). The
   pieces' own `endless` amounts stay for the journey windows (journeySettings), which no run plays. Only drawn faces
   and the walker's blocks change: no piece touches the model, so the plan, the route, the ports and the marks are as
   before. INF_ERA_ON false: the flat mix of before (every piece at its endless amount, no maze walls, no muqarnas) */
var INF_ERA_ON=true,INF_ERA=[{id:'early',n:5,maze:8,mazeT:0},{id:'middle',n:18,maze:10,mazeT:1},{id:'late',n:30,maze:12,mazeT:2,muq:30}];
function infinityEra(seed,i,j,k){return Math.floor(makeRng(String(seed)+'::era'+infKey(i,j,k|0)).f()*INF_ERA.length)%INF_ERA.length;}
function infinityEraArch(st,seed,i,j,k){if(!INF_ERA_ON)return st;var E=INF_ERA[infinityEra(seed,i,j,k)],A={},q,PR=pieceReg();for(q in JOURNEY_ARCH)A[q]=JOURNEY_ARCH[q];
 A.maze=E.maze;A.mazeT=E.mazeT;if(E.muq)A.muq=E.muq;if(PR)PR.stage(A,E.n);st.arch=A;st.era=E.id;return st;}
/* building i: generated, and generated again under the next seed (#1, #2 ...) while it has too few or too many rooms or no ground floor */
function journeyBuilding(seed,i,profile,st0,gmax,cap){/* gmax: the largest grid a retry may reach (16 when left out); the grid world's cell. cap: {rooms, gmin} in place of the profile's room cap and the smallest grid of 6 (LARGER BUILDINGS) */var P=JOURNEY[profile]||JOURNEY.accessible,RC=cap&&cap.rooms||P.rooms,gmin=cap&&cap.gmin||6,st=st0||journeySettings(seed,i,profile),base=st.seed,best=null,bd=1e9;
 for(var k=0;k<8;k++){st.seed=base+(k?'#'+k:'');var m=generate(st),n=0,ground=false;m.rooms.forEach(function(r){if(r.kind==='void')return;n++;if(r.z===0)ground=true;});
  var d=!ground?1e6:n<RC[0]?RC[0]-n:n>RC[1]?n-RC[1]:0;if(d<bd){bd=d;best=m;}if(!d)break;
  /* too many rooms: the next try is a cube smaller each way; too few: a cube larger */
  if(n>RC[1])st.grid=Math.max(gmin,st.grid-1);else if(n<RC[0])st.grid=Math.min(gmax||16,st.grid+1);}
 return best;}
/* a building's port: side 1 the east one (the way out), -1 the west one (the way in). {x,y,z,id}. It is on a floor
   picked by the building's own seed, so bridges leave and arrive at different heights, and it is the cube furthest
   that way in its row on that floor, with nothing of the building beyond it */
function journeyBusy(m){var busy=new Set();(m.links||[]).forEach(function(l){if(l.kind==='door')return;var cs=[[l.x,l.y]];if(l.long&&l.kind==='stair')cs.push(stairExt(l));cs.forEach(function(c){busy.add(ck(c[0],c[1],l.z));busy.add(ck(c[0],c[1],l.z+1));});});(m.holes||[]).forEach(function(h){busy.add(h);});return busy;}
function journeyPort(m,side){var busy=journeyBusy(m),lv=[],R=makeRng(String(m.settings.seed)+'::port'+side),k,best=null,any=null;
 m.rooms.forEach(function(r){if(r.kind!=='void'&&lv.indexOf(r.z)<0)lv.push(r.z);});lv.sort(function(p,q){return p-q;});
 for(k=lv.length-1;k>0;k--){var j=Math.floor(R.f()*(k+1)),t=lv[k];lv[k]=lv[j];lv[j]=t;}
 for(k=0;k<lv.length&&!best;k++){var L=lv[k],row=new Map();
  /* the furthest cube of each row over this floor and the one below: a bridge is not built where it would run over a lower room */
  m.rooms.forEach(function(r){if(r.kind==='void'||r.z>L||r.z+r.h<=L-1)return;for(var y=r.y;y<r.y+r.d;y++){var x=side>0?r.x+r.w-1:r.x,c=row.get(y);if(!c||side*x>side*c.x||(x===c.x&&r.z===L))row.set(y,{x:x,y:y,z:L,id:r.id,floor:r.z===L});}});
  /* never a cube with a stair, a ladder, a pad or an opening in it: the floor there is cut away. A floor with no other
     cube to offer is passed over; only a building with none at all falls back on one (the world test reports it) */
  /* PORT SIDE: among the cubes that are equally far out, one picked by the seed. It used to be the one with the lowest y, so the way in was nearly always in the same corner and the goal, which stands far from the way in, nearly always on the same side */
  var tie=[];row.forEach(function(c){if(!c.floor)return;if(busy.has(ck(c.x,c.y,c.z))){if(!any)any=c;return;}if(!tie.length||side*c.x>side*tie[0].x)tie=[c];else if(c.x===tie[0].x)tie.push(c);});
  if(tie.length){tie.sort(function(p,q){return p.y-q.y;});best={c:tie[Math.floor(R.f()*tie.length)%tie.length]};}}
 if(!best&&any)best={c:any};
 return best?{x:best.c.x,y:best.c.y,z:best.c.z,id:best.c.id}:null;}
/* where the goal stands in a building, and so where the next window starts: a cube of its own, far from the way in and
   by preference on another floor, picked by the building's seed. Never a port, a stair, a ladder, a pad or an opening */
function journeyGoal(m){var en=journeyPort(m,-1),ex=journeyPort(m,1),busy=journeyBusy(m),R=makeRng(String(m.settings.seed)+'::goal'),best=null,bs=-1;
 m.rooms.slice().sort(function(p,q){return p.id-q.id;}).forEach(function(r){if(r.kind==='void'||r.type==='bridge')return;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var jit=R.f()*3;
   if(busy.has(ck(x,y,r.z))||(x===en.x&&y===en.y&&r.z===en.z)||(x===ex.x&&y===ex.y&&r.z===ex.z))continue;
   var sc=Math.abs(x-en.x)+Math.abs(y-en.y)+4*Math.min(1,Math.abs(r.z-en.z))+jit;if(sc>bs){bs=sc;best={x:x,y:y,z:r.z,id:r.id};}}});
 return best||{x:en.x,y:en.y,z:en.z,id:en.id};}
/* how building B hangs off building A: its east port to B's west port in one straight level line, JOURNEY_GAP apart */
function journeyJoin(A,B){var ex=journeyPort(A,1),en=journeyPort(B,-1),aMax=-1e9,bMin=1e9;
 A.rooms.forEach(function(r){aMax=Math.max(aMax,r.x+r.w-1);});B.rooms.forEach(function(r){bMin=Math.min(bMin,r.x);});
 return{ex:ex,en:en,dx:aMax+1+JOURNEY_GAP-bMin,dy:ex.y-en.y,dz:ex.z-en.z};}
function journeyWindow(seed,i,profile){var P=JOURNEY[profile]||JOURNEY.accessible,A=journeyBuilding(seed,i,profile),B=journeyBuilding(seed,i+1,profile),Z=i>0?journeyBuilding(seed,i-1,profile):null;
 var J=journeyJoin(A,B),JZ=Z?journeyJoin(Z,A):null,ay=Math.max(0,-J.dy,JZ?JZ.dy:0),az=Math.max(0,-J.dz,JZ?JZ.dz:0),off=A.nextId,W=0;
 function tk(key,ox,oy,oz){var c=key.slice(2).split(',').map(Number);return key.slice(0,2)+(c[0]+ox)+','+(c[1]+oy)+','+(c[2]+oz);}
 function part(m,ox,oy,oz,io,out){
  m.rooms.forEach(function(r){var q={};for(var k in r)q[k]=r[k];q.id=r.id+io;q.x=r.x+ox;q.y=r.y+oy;q.z=r.z+oz;out.rooms.push(q);W=Math.max(W,q.x+q.w,q.y+q.d);});
  (m.links||[]).forEach(function(l){var q={};for(var k in l)q[k]=l[k];if(q.a!=null)q.a+=io;if(q.b!=null)q.b+=io;if(l.kind==='door')q.key=tk(l.key,ox,oy,oz);else{q.x=l.x+ox;q.y=l.y+oy;q.z=l.z+oz;}out.links.push(q);});
  Object.keys(m.walls||{}).forEach(function(k){out.walls[tk(k,ox,oy,oz)]=m.walls[k];});
  (m.holes||[]).forEach(function(h){var c=h.split(',').map(Number);out.holes.push(ck(c[0]+ox,c[1]+oy,c[2]+oz));});}
 var out={version:1,settings:{},rooms:[],links:[],walls:{},frames:[],holes:[],nextId:0},bx=J.dx,by=J.dy+ay,bz=J.dz+az;part(A,0,ay,az,0,out);part(B,bx,by,bz,off,out);
 var y=J.ex.y+ay,z=J.ex.z+az,x0=J.ex.x,x1=J.en.x+bx,bid=off+B.nextId,k1=bkey([x0,y,z],[x0+1,y,z]),k2=bkey([x1-1,y,z],[x1,y,z]);
 out.rooms.push({id:bid,x:x0+1,y:y,z:z,w:x1-x0-1,d:1,h:1,type:'bridge'});delete out.walls[k1];delete out.walls[k2];
 out.links.push({kind:'door',a:J.ex.id,b:bid,key:k1},{kind:'door',a:bid,b:J.en.id+off,key:k2});out.nextId=bid+1;
 for(var q in A.settings)out.settings[q]=A.settings[q];out.settings.grid=W;
 var nt=Math.min(P.traps[1],P.traps[0]+Math.floor(i/2)),grow=function(q){var f=q?q[3]||0:0;return q&&i>=f?Math.min(q[2],q[0]+Math.floor((i-f)/q[1])):0;};
 out.settings.lv={gate:0,portals:0,trail:P.trail,traps:nt,roofTraps:Math.min(2,nt),upTo:off,route:1,patrol:P.patrol&&i>=P.patrol[0]?P.patrol[1]:0,gates:grow(P.gates),blades:grow(P.blades),pace:1+Math.min(1,i/20)*.8};
 if(P.hz){var hzq={},hzn=0;Object.keys(P.hz).forEach(function(k){hzq[k]=grow(P.hz[k]);hzn+=hzq[k];});if(hzn)out.settings.lv.hz=hzq;}/* the newer hazards, each on its own schedule like gates and blades */
 /* parts: which rooms belong to which building, and its seed, so roofs come out the same in both windows a building is in */
 out.parts=[{seed:A.settings.seed,lo:1,hi:off-1},{seed:B.settings.seed,lo:off,hi:bid-1}];
 out.journey={seed:String(seed),i:i,profile:JOURNEY[profile]?profile:'accessible',bridge:bid,shift:[bx,by-ay,bz-az]};
 var ga=journeyGoal(A),gb=journeyGoal(B);out.start={x:ga.x,y:ga.y+ay,z:ga.z+az};out.goal={x:gb.x+bx,y:gb.y+by,z:gb.z+bz};
 /* the ghost: the building you came from and its bridge, where they stood, as a model of their own. It is only drawn
    (faint lines, see povInit): it has no floor to stand on and is in no test */
 if(Z){var gh={version:1,settings:{},rooms:[],links:[],walls:{},frames:[],holes:[],nextId:0},W0=W,gx=-JZ.dx,gy=ay-JZ.dy,gz=az-JZ.dz;part(Z,gx,gy,gz,0,gh);W=W0;
  var hx0=JZ.ex.x+gx,hy=JZ.ex.y+gy,hz=JZ.ex.z+gz,hx1=JZ.en.x,hid=Z.nextId;for(q in Z.settings)gh.settings[q]=Z.settings[q];out.ghost=gh;
  /* the bridge you crossed, on its own: it is drawn falling away when the window opens */
  out.ghostBridge={version:1,settings:gh.settings,rooms:[{id:1,x:hx0+1,y:hy,z:hz,w:hx1-hx0-1,d:1,h:1,type:'bridge'}],links:[],walls:{},frames:[],holes:[],nextId:2};}
 return out;}
/* ---------------- INFINITY (trial, 2026-11-14: in no menu, used by test/infinitytest.cjs only) ----------------
 A journey's buildings laid out on a grid without end instead of in a line. Building (i,j) is one generate() call whose
 settings come from the world's seed and its address, so it is the same building whichever way you come to it.
 - a cell is INF_CELL cubes each way and cells are INF_PITCH apart, which leaves JOURNEY_GAP columns of open air that
   no building ever enters. No building is larger than a cell (infinityBuilding holds the grid to it). A building stands in the middle of its cell, ground floor at z 0 (infinityPlace).
 - the monolith stands on any floor, anywhere over the plan but its outermost row (infinityGoal), by the building's
   own seed, so it does not depend on which side you came in.
 - an edge (infinityEdge) is the bridge between two buildings side by side: on a floor both have a port on, picked by
   the edge's own stream. A port is found the way journeyPort finds one, on any of the four sides (infinityPorts), and
   is never the monolith's cube. Where the two ports are not in one line the bridge has two corners: out to the middle
   column of the gap, along it, and in. It is then three rooms of type 'bridge'.
 - a window (infinityWindow) is the building you are in and its four neighbours as one model, with the bridges between
   it and them. Bridges between two neighbours are not in it. It starts on the port you came in by and its goal is the
   monolith of the building you are in. In the window the middle building's cell begins at INF_PITCH each way. */
var INF_CELL=13,INF_PITCH=INF_CELL+JOURNEY_GAP,INF_DEPTH=2,INF_VIEW=3,INF_FIT=INF_CELL+2;/* INF_FIT (owner, 2026-11-19: "let enlarge our rule just bit"): the most a building may span and still stand, the cell and a cube of the gap each side, which leaves the gap's middle column (where a bridge turns, infinitySpan's mid) clear. Nothing generated is over INF_CELL (grid is capped at it), so only a sandbox layer's floors use the rest; app/sandbox_apply.js checks its bridges in a dry run. *//* INF_CELL was 16 (2026-11-14, owner: "closer together"): no profile asks for a grid over 13, and a retry may no longer grow past the cell. INF_VIEW: how many cells away a building is still drawn (faint) */
var INF_VARY={grid:7,small:3,taller:1,plans:['square','square','square','square','square','square','circle','L','U','cross','court','T']};/* how far a building of the grid world may stray from its profile (infinityBuilding) */
/* RULES: 2 is the world as it is made now; 1 is the world as it was made before 2026-11-15 (every building after its
   world's lean, the monolith on the highest cube nearest the middle), kept so that a world saved then is the same
   world when it is continued. The game sets it when a run starts (infinityRules); everything else leaves it at 2 */
/* LARGER BUILDINGS (owner, 2026-11-23: "can we make it so the buildings generated are from our today's biggest to 16x6?").
   RULES 3, every Endless world begun from that day: each building draws a grid of INF_BIG.grid (13 to 16 cubes) and
   INF_BIG.levels floors (5 or 6), in a cell of INF_BIG.cell with the same JOURNEY_GAP of air between, and the layers
   stand INF_BIG.layer apart (six floors, a roof and the gap). The room cap grows with them (INF_BIG.rooms), and a retry
   never makes a building smaller than INF_BIG.grid[0]. INF_CELL, INF_PITCH, INF_FIT and INF_LAYER follow the rules
   (infSize; the page reads them live, see the getters at the end), so a world saved under rules 1 or 2, every Story and
   the Showcase keep the 13-cube cell and the 9-cube layer they were made with.
   THREE SIZES (owner, the same day: "lets have it seperated into sizes small medium and large options"): a new world is
   begun at one of them from the Endless screen, and its rules say which (INF_SIZE): 3 Large (as above), 4 Medium (10 to 13
   cubes, 3 to 5 floors, in the 13-cube cell and 9-cube layer of before), 5 Small (the buildings of rules 2, 7 to 12 cubes
   and 2 to 4 floors: grid null keeps the profile's own draws). All three have THE ROOMS BETWEEN, IN ENDLESS (infLiminal);
   rules 2 is the world of before, without them. INF_BIG is the size of the world being made, null under rules 1 and 2 */
var INF_SIZE={3:{id:'l',name:'Large',cell:16,layer:10,grid:[13,16],levels:[5,6],rooms:[20,170]},
 4:{id:'m',name:'Medium',cell:13,layer:9,grid:[10,13],levels:[3,5],rooms:[10,110]},
 5:{id:'s',name:'Small',cell:13,layer:9,grid:null,levels:null,rooms:null}},INF_BIG=null;
function infSize(){var B=INF_SIZE[INF_RULES]||null;INF_BIG=B;INF_CELL=B?B.cell:13;INF_PITCH=INF_CELL+JOURNEY_GAP;INF_FIT=INF_CELL+2;INF_LAYER=B?B.layer:9;}
var INF_RULES=2;function infinityRules(v){if(v===undefined)return INF_RULES;/* asked, not set (the menu's size previews put it back) */v=v===1||v===3||v===4||v===5?v:2;if(v!==INF_RULES){INF_RULES=v;infSize();INF_KEPT.clear();INF_SHAFT.clear();INF_TUBE.clear();INF_CKEY.clear();}return INF_RULES;}
var INF_KEPT=new Map();var STORY_EDIT=null;function storyEdit(f){/* THE SANDBOX, PLAYED: f(m,seed,i,j) is called on each story building as it is made (app/sandbox_apply.js); null takes it off */STORY_EDIT=typeof f==='function'?f:null;infinityForget();}/* buildings made, by world, profile and address: a window asks for dozens and most were made for the window before */
function infinityForget(){INF_KEPT.clear();INF_SHAFT.clear();INF_TUBE.clear();INF_CKEY.clear();if(typeof INF_SHIFT!=='undefined'&&INF_SHIFT)INF_SHIFT.clear();}
/* THE CUBE WORLD (owner, 2026-11-16: "lets truly build an infinite world. lets cube it. so buildings are in all
   directions. each building will have to have a separate unlock function to be able to move up or down"; Endless only,
   the way up and down a teleporter, its lock one of its own). A building's address is i, j and k, its layer: every layer
   is a whole Endless grid with its bridges, and the layers stand over each other INF_LAYER cubes apart. k 0 is the world
   as it was: its buildings, bridges and names are those of the flat world, so a world saved before is the same world
   with layers over and under it. Every other layer draws its buildings and bridges from streams named with k (infKey).
   No story world has layers: a story's cells are layer 0 only. INF_LAYER: the tallest building (five floors and its
   roof) and JOURNEY_GAP of air over it */
var INF_LAYER=9,INF_SHAFT=new Map();
function infKey(i,j,k){return i+','+j+(k?','+k:'');}
/* THE FAR WORLD (owner, 2026-11-16: "how much of the map can we fill up? can we have it go on forever?"). Past INF_VIEW
   the faint world's lines cost too much (one building's are 80 to 210 KB and take 12 to 31 ms to make), so what is
   further off is drawn cheaper the further it is:
   - out to INF_MASS cells, on your own layer, the building itself (infinityBuilding) as its massing only: a line where
     the outside of the cubes it fills turns a corner (infinityMass), and its bridges, out to INF_MASS_BRIDGE cells, as
     the outline of their floors (infinityMassEdge). The building you will find there, so nothing changes as it comes
     near; 2 to 5% of its faint lines. Past INF_MASS_BRIDGE the building is made and not kept (INF_KEPT holds 600).
   - out to INF_HORIZON cells, every building as its plan raised to its floors (infinityShapeLines): its grid, floors and
     plan (square, circle, L, U, cross, court, T: maskFn) drawn from its cell's own stream as infinityBuilding draws
     them, without making it (infinityShape). A retry in the making may change the grid by a cube, and the rooms need not
     fill the plan, so it is the building's size and outline give or take. No bridges: they need the buildings made.
     (Owner, 2026-11-16, of square boxes: "the outer shapes look to blocky".)
   Not in a story (a story's cells are its own). Lines are x, height, minus y, in the cubes of the cell, as the faint
   world's are; a floor's lines stand at z-.1 (the underside of its slab, where the faint world's lowest line is) */
var INF_MASS=12,INF_MASS_BRIDGE=7,INF_HORIZON=24,INF_SHAPE=new Map(),INF_PLAN=new Map();
function infinityShape(seed,i,j,profile,k){k=k|0;if(storyWorld(seed))return null;var K=INF_RULES+'|'+seed+'|'+profile+'|'+infKey(i,j,k),s=INF_SHAPE.get(K);if(s!==undefined)return s;
 var CR=makeRng(String(seed)+'::cell'+infKey(i,j,k)),n=CR.i(0,9999),st=journeySettings(seed,n,profile),P=JOURNEY[profile]||JOURNEY.accessible,g=st.grid,l=st.levels,pn=st.footprint||'square';
 if(INF_RULES>1){var g0=Math.max(INF_VARY.grid,P.grid[0]-INF_VARY.small),g1=Math.min(P.grid[1],INF_CELL),l1=P.levels[1]+INF_VARY.taller,u=[CR.f(),CR.f(),CR.f(),CR.f()];/* the draws infinityBuilding makes, in its order */
  g=g0+Math.floor(u[1]*(g1-g0+1))%(g1-g0+1);l=2+Math.floor(u[2]*(l1-1))%(l1-1);pn=INF_VARY.plans[Math.floor(u[3]*INF_VARY.plans.length)%INF_VARY.plans.length];
  if(INF_BIG&&INF_BIG.grid){var GB=INF_BIG,gn=GB.grid[1]-GB.grid[0]+1,ln=GB.levels[1]-GB.levels[0]+1;g=GB.grid[0]+Math.floor(u[1]*gn)%gn;l=GB.levels[0]+Math.floor(u[2]*ln)%ln;}/* LARGER BUILDINGS: as infinityBuilding draws them */}
 g=Math.min(g,INF_CELL);s={g:g,h:l,plan:pn,o:Math.floor((INF_CELL-g)/2)};if(INF_SHAPE.size>30000)INF_SHAPE.clear();INF_SHAPE.set(K,s);return s;}
/* a shape's lines, added to out (an array) moved by dx, dh, dy: its plan's outline at the foot and the top, and an
   upright at every corner of it (where the four squares round a point do not make one straight side). Kept by grid,
   plan and floors (INF_PLAN): there are only so many */
function infinityShapeLines(s,out,dx,dh,dy){var K=s.g+'|'+s.plan+'|'+s.h+'|'+s.o,L=INF_PLAN.get(K),q;
 if(!L){var g=s.g,o=s.o,mf=maskFn(s.plan,g),M=function(x,y){return x>=0&&y>=0&&x<g&&y<g&&(!mf||mf(x,y))?1:0;},lo=-.1,hi=s.h-.1,x,y,run;L=[];
  var side=function(a0,b0,a1,b1){[lo,hi].forEach(function(h){L.push(a0+o,h,-(b0+o),a1+o,h,-(b1+o));});};
  for(y=0;y<=g;y++){run=null;for(x=0;x<=g;x++){var on=x<g&&M(x,y-1)!==M(x,y);if(on&&run===null)run=x;else if(!on&&run!==null){side(run,y,x,y);run=null;}}}
  for(x=0;x<=g;x++){run=null;for(y=0;y<=g;y++){var on2=y<g&&M(x-1,y)!==M(x,y);if(on2&&run===null)run=y;else if(!on2&&run!==null){side(x,run,x,y);run=null;}}}
  for(y=0;y<=g;y++)for(x=0;x<=g;x++){var p=M(x-1,y-1),r=M(x,y-1),t=M(x-1,y),u=M(x,y),nn=p+r+t+u;if(nn===1||nn===3||(nn===2&&p===u))L.push(x+o,lo,-(y+o),x+o,hi,-(y+o));}
  INF_PLAN.set(K,L);}
 for(q=0;q<L.length;q+=3)out.push(L[q]+dx,L[q+1]+dh,L[q+2]-dy);return out;}
/* a building's massing: of the four cubes round every edge of the lattice, an edge is drawn where they do not make one
   flat face (one or three filled, or two across a diagonal), and edges in a line are joined into one. nokeep: made
   and not kept (infinityBuilding), for a building no bridge of the massing ring reaches */
function infinityMass(seed,ci,cj,profile,k,nokeep){k=k|0;if(storyWorld(seed))return null;var m=infinityBuilding(seed,ci,cj,profile,k,nokeep),pl=infinityPlace(m);if(!pl)return null;
 var occ=new Set(),x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9,out=[],x,y,z,run;
 m.rooms.forEach(function(r){if(r.kind==='void'||r.gone)return;var rx=r.x+pl[0],ry=r.y+pl[1];for(var c=r.z;c<r.z+r.h;c++)for(var b=ry;b<ry+r.d;b++)for(var a=rx;a<rx+r.w;a++)occ.add(ck(a,b,c));
  x0=Math.min(x0,rx);y0=Math.min(y0,ry);z0=Math.min(z0,r.z);x1=Math.max(x1,rx+r.w);y1=Math.max(y1,ry+r.d);z1=Math.max(z1,r.z+r.h);});
 if(x1<x0)return null;var O=function(a,b,c){return occ.has(ck(a,b,c))?1:0;},cut=function(p,q,r,s){var n=p+q+r+s;return n===1||n===3||(n===2&&p===s);},
  seg=function(a,b){out.push(a[0],a[2]-.1,-a[1],b[0],b[2]-.1,-b[1]);};/* from cube corners x, y, z */
 for(z=z0;z<=z1;z++)for(y=y0;y<=y1;y++){run=null;for(x=x0;x<=x1;x++){var on=x<x1&&cut(O(x,y-1,z-1),O(x,y,z-1),O(x,y-1,z),O(x,y,z));if(on&&run===null)run=x;else if(!on&&run!==null){seg([run,y,z],[x,y,z]);run=null;}}}
 for(z=z0;z<=z1;z++)for(x=x0;x<=x1;x++){run=null;for(y=y0;y<=y1;y++){var on2=y<y1&&cut(O(x-1,y,z-1),O(x,y,z-1),O(x-1,y,z),O(x,y,z));if(on2&&run===null)run=y;else if(!on2&&run!==null){seg([x,run,z],[x,y,z]);run=null;}}}
 for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){run=null;for(z=z0;z<=z1;z++){var on3=z<z1&&cut(O(x-1,y-1,z),O(x,y-1,z),O(x-1,y,z),O(x,y,z));if(on3&&run===null)run=z;else if(!on3&&run!==null){seg([x,y,run],[x,y,z]);run=null;}}}
 return new Float32Array(out);}
/* a bridge of the massing ring: the outline of its floor, in the cubes of the cell it leaves (as infinityFaintEdge) */
function infinityMassEdge(seed,ci,cj,vert,profile,k){if(storyWorld(seed))return null;var f=infinityFaintEdge(seed,ci,cj,vert,profile,k);if(!f)return null;var out=[];
 f.model.rooms.forEach(function(r){var a=r.x,b=r.x+r.w,c=-r.y,d=-(r.y+r.d),h=r.z-.1;out.push(a,h,c,b,h,c,b,h,c,b,h,d,b,h,d,a,h,d,a,h,d,a,h,c);});return new Float32Array(out);}
/* ---------------- STORY (trial, 2026-11-15) ----------------
 A story world is an Infinity world whose seed is named in STORY_DATA (app/story.js, written by test/placesearch.cjs).
 - a cell listed there gets the building of its recipe (storyBuilding) in place of a journey's, with the monolith
   (infinityGoal) and the ports of its bridges (infinityEdge) on the cubes the recipe names;
 - a bridge exists only between two listed cells that each name a port on the facing side: two buildings can stand side
   by side with no way across, and that is the labyrinth;
 - nothing in it harms, but in a building whose recipe says so (harm, see storyLv), and its bridges are whole (infinityWindow);
 - every other cell is the building Infinity would have put there, with no bridge to it.
 Without STORY_DATA, or under any other seed, none of this is reached and Infinity is as it was. */
function storyWorld(seed){return typeof STORY_DATA!=='undefined'&&STORY_DATA&&STORY_DATA.worlds&&STORY_DATA.worlds[seed]||null;}
/* THE ELASTIC GRID (2026-11-19; owner, shown three ways to give a level room: "B: elastic grid"). In a story world a
   column of cells is as wide as the widest building in it and a row as deep as the deepest, never under INF_CELL; the
   gap between cells stays JOURNEY_GAP, so every column and row past a wide one slides out by what it gained. A
   building's size comes from its recipe (span: [w, d]) or is told by storySpan (app/sandbox_apply.js, from the layer's
   copy of the level). With nothing wider than a cell the lattice is null and every cell is where it always was
   (i * INF_PITCH). Endless and journeys keep the even grid: their grid has no end to measure.
   infO: a cell's corner; infSz: its size; infD: from one cell's corner to another's; infCellIn: which cell a point of a
   run's window lies in (the window puts the middle cell's corner at INF_PITCH each way). */
var STORY_SPAN={},STORY_SPAN_MAX=64,INF_LAT=new Map();
function storySpan(seed,key,wd){var S=STORY_SPAN[seed]=STORY_SPAN[seed]||{};if(wd)S[key]=[Math.min(STORY_SPAN_MAX,Math.ceil(wd[0])),Math.min(STORY_SPAN_MAX,Math.ceil(wd[1]))];else delete S[key];INF_LAT.clear();infinityForget();return S[key]||null;}
function infLat(seed){if(INF_LAT.has(seed))return INF_LAT.get(seed);var SW=storyWorld(seed),L=null;if(SW){var cw={},rh={},any=0,S=STORY_SPAN[seed]||{},put=function(k,wd){if(!wd)return;var p=k.split(',').map(Number);if(wd[0]>INF_CELL){cw[p[0]]=Math.max(cw[p[0]]||INF_CELL,Math.min(STORY_SPAN_MAX,wd[0]));any=1;}if(wd[1]>INF_CELL){rh[p[1]]=Math.max(rh[p[1]]||INF_CELL,Math.min(STORY_SPAN_MAX,wd[1]));any=1;}};
  Object.keys(SW.cells).forEach(function(k){put(k,SW.cells[k].span);});Object.keys(S).forEach(function(k){put(k,S[k]);});if(any)L={cw:cw,rh:rh};}
 INF_LAT.set(seed,L);return L;}
/* THE SHORTEST BRIDGES (2026-11-19, the elastic grid's cost; owner: "work this out"). A building narrower than its
   widened column (or shallower than its widened row) does not stand in the middle of it: along that way it slides, a
   cube at a time and inside its cell, to where its bridges to the neighbours are shortest altogether (out from the
   port to the gap's middle column, along it, and in, all counted). The story's buildings are taken in turn, a few
   passes; a tie keeps it nearest the middle. Only a widened way moves, so every cell whose column and row are 13 stands
   as it did. Worked out once a lattice from the buildings as kept (INF_SHIFT, cleared by infinityForget); null with no
   lattice. Gives {'i,j': [dx, dy]} as infinityPlace gives it */
var INF_SHIFT=new Map();
function storyShift(seed){if(INF_SHIFT.has(seed))return INF_SHIFT.get(seed);var L=infLat(seed),SW=storyWorld(seed);INF_SHIFT.set(seed,null);if(!L||!SW)return null;
 var B={},ks=Object.keys(SW.cells),pc=storyProCell(seed);if(pc&&ks.indexOf(pc[0]+','+pc[1])<0)ks.push(pc[0]+','+pc[1]);
 ks.forEach(function(k){var p=k.split(',').map(Number),m=infinityBuilding(seed,p[0],p[1],'accessible'),x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  m.rooms.forEach(function(r){x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.d);});
  var cz=infSz(seed,p[0],p[1]),b={k:k,m:m,i:p[0],j:p[1],o:infO(seed,p[0],p[1]),ax:[]};
  if(m.place)b.off=m.place.slice();else{b.off=[Math.floor((cz[0]-(x1-x0))/2)-x0,Math.floor((cz[1]-(y1-y0))/2)-y0];b.mid=b.off.slice();b.lo=[-x0,-y0];b.hi=[cz[0]-x1,cz[1]-y1];
   [0,1].forEach(function(a){if(cz[a]>INF_CELL&&b.hi[a]>b.lo[a])b.ax.push(a);});}
  B[k]=b;});
 var by={};ks.forEach(function(k){var a=B[k];[[1,0],[0,1]].forEach(function(d){var q=B[(a.i+d[0])+','+(a.j+d[1])];if(!q)return;var ay=!!d[1],e=infinityEdge(seed,a.m,q.m,ay,infKey(a.i,a.j,0)+(ay?'y':'x'));if(!e)return;
  var g={a:a,b:q,u:ay?1:0,e:[[e.a.x,e.a.y],[e.b.x,e.b.y]]};(by[a.k]=by[a.k]||[]).push(g);(by[q.k]=by[q.k]||[]).push(g);});});
 var len=function(g){var u=g.u,v=1-u,A=g.a,Q=g.b;return(Q.o[u]+Q.off[u]+g.e[1][u])-(A.o[u]+A.off[u]+g.e[0][u])-1+Math.abs((Q.o[v]+Q.off[v]+g.e[1][v])-(A.o[v]+A.off[v]+g.e[0][v]));},
  mv=ks.filter(function(k){return B[k].ax.length&&by[k];}).sort();
 for(var pass=0,ch=1;pass<8&&ch;pass++){ch=0;mv.forEach(function(k){var b=B[k];b.ax.forEach(function(a){var was=b.off[a],best=was,bs=1e9,bd=1e9;
   for(var v=b.lo[a];v<=b.hi[a];v++){b.off[a]=v;var sm=0;by[k].forEach(function(g){sm+=len(g);});var dm=Math.abs(v-b.mid[a]);if(sm<bs||(sm===bs&&dm<bd)){bs=sm;bd=dm;best=v;}}
   b.off[a]=best;if(best!==was)ch=1;});});}
 var out={};ks.forEach(function(k){if(B[k].ax.length)out[k]=B[k].off.slice();});INF_SHIFT.set(seed,out);return out;}
function infAxO(ex,i){var o=i*INF_PITCH,c;for(c in ex){c=+c;if(c<i&&c>=0)o+=ex[c]-INF_CELL;else if(c>=i&&c<0)o-=ex[c]-INF_CELL;}return o;}
function infO(seed,i,j){var L=infLat(seed);return L?[infAxO(L.cw,i),infAxO(L.rh,j)]:[i*INF_PITCH,j*INF_PITCH];}
function infSz(seed,i,j){var L=infLat(seed);return L?[L.cw[i]||INF_CELL,L.rh[j]||INF_CELL]:[INF_CELL,INF_CELL];}
function infD(seed,i,j,di,dj){if(!di&&!dj)return[0,0];var L=infLat(seed);if(!L)return[di*INF_PITCH,dj*INF_PITCH];var a=infO(seed,i,j),b=infO(seed,i+di,j+dj);return[b[0]-a[0],b[1]-a[1]];}
function infCellIn(seed,i,j,x,y){var L=infLat(seed);if(!L)return[Math.floor(x/INF_PITCH)-1,Math.floor(y/INF_PITCH)-1];var o=infO(seed,i,j),out=[0,0];
 [[x,o[0],L.cw,i],[y,o[1],L.rh,j]].forEach(function(q,ax){var X=q[0]-INF_PITCH+q[1],c=q[3],n=0;while(n++<64){var c0=infAxO(q[2],c),w=(q[2][c]||INF_CELL)+JOURNEY_GAP;if(X<c0)c--;else if(X>=c0+w)c++;else break;}out[ax]=c-q[3];});return out;}
var STORY_RCUT=20,STORY_RTOP=30;/* ROOF CUTS and ROOF TOPS in a story building whose recipe does not say (story.js has neither): as a journey's (JOURNEY_ARCH) */
var STORY_NO_CROWN=[5,12,13,14,15];/* story levels with no roof crown: level 5 and 12 to 15 are played over their roofs, so they keep the roofs their routes were found on (ROOF CROWNS) */
function storyBuilding(c){if(c&&c.pro)return storyProBuilding(c);/* THE PROLOGUE is made by hand (below) */var st={},q;for(q in DEFAULTS)st[q]=DEFAULTS[q];st.mode=c.mode;st.seed=c.seed;st.grid=c.grid||INF_CELL;st.levels=c.levels;st.variation=.9;st.pads=0;st.ladders=c.ladders||0;st.roomy=.8;st.corridor=6;st.lv={slots:c.slots||0};st.noOpen=c.flights?0:1;/* flights (level 40, 2026-11-18): a recipe searched with it has the engine's NO STEEP FLIGHTS, as a recipe that asks *//* NO STEEP FLIGHTS is not applied to a story building: it was searched as it is (its gate, its machines on the way, level 27 shut without the Weight) and its recipe says how many ladders it has. Opening walls broke storytest at 2,3 and 8,1; ladders opened a climb at 7,7. Its short flights wait for a new search */if(c.arch){st.arch=c.arch;if(c.arch.rcut==null||c.arch.rtop==null){st.arch={};for(q in c.arch)st.arch[q]=c.arch[q];if(c.arch.rcut==null)st.arch.rcut=STORY_RCUT;if(c.arch.rtop==null)st.arch.rtop=STORY_RTOP;}}if(c.arch&&c.n!=null&&!c.mir&&STORY_NO_CROWN.indexOf(c.n)<0){var a0=st.arch;st.arch={};for(q in a0)st.arch[q]=a0[q];st.arch.dome=1;}/* ROOF CROWNS in a story's buildings, but not a mirror cell's (nor the building overhead, which has no n) nor the levels built round their roofs */
 /* MAZE ORNAMENTS (buildScene), richer as the story goes on: levels 1 to 10 a few small square mazes, 11 to 25 more and larger with round labyrinths among them, 26 on the richest. A side building (no n) has the first kind */
 if(st.arch){var az=st.arch,mzn=c.n==null?0:c.n;st.arch={};for(q in az)st.arch[q]=az[q];if(st.arch.maze==null){st.arch.maze=mzn>25?12:mzn>10?10:8;st.arch.mazeT=mzn>25?2:mzn>10?1:0;}if(st.arch.muq==null&&mzn>25)st.arch.muq=30;var PRG=pieceReg();if(PRG)PRG.stage(st.arch,mzn);/* THE PIECES' amounts by the story's stage *//* MUQARNAS PORTALS (buildScene): from level 26, three room doorways in ten */}
 var m=generate(st);m.story=c;if(c.mode==='babel')storyTower(m);/* THE TOWER: the dome room and the ramp, made by hand */if(c.vault)storyVault(m);/* THE VAULT: its rooms are made by hand */if(c.liminal)storyLiminal(m);/* THE ROOMS BETWEEN: the same */if(c.floors)storyFloors(m);/* THE FLOORS: the same */if(c.farm)storyFarm(m);/* THE COURT, THE NEW FARMHOUSE: the same */if(c.talos)storyTalos(m);/* TALOS: his island, the same */if(c.pk)storyPk(m);/* THE JUMP: the same */if(c.seats)storySeats(m);/* THE FOUR SEATS: the same */if(c.scribe)storyScribe(m);/* THE SCRIBE: the same */if(c.words)storyWords(m,c.words==='points'?STORY_WISDOM:null);/* THE WRITTEN WALLS: the same */storyPoint(m);/* THE READER: a point of wisdom's wall, kept plain */
 /* A DOORWAY MADE LOW (low: the keys of doorways, written by the search: every doorway into the monolith's room). The
    doorway stays a link in the model and its wall becomes a slot, so the only way through is to slide under. The solver
    walks a low doorway like any other (mazeGraph, m.lowDoors); everywhere else a slot is still an extra way and a wall */
 if(c.low&&c.low.length){if(!m.walls)m.walls={};m.lowDoors=1;c.low.forEach(function(k){m.walls[k]='slot';});}
 /* A BRIDGE LEFT OUT (gone: the id of a bridge inside the building; island: the room beyond it, where the monolith stands).
    The bridge stays in the model, so the solver still has its way and everything laid out from it is as before; the run
    leaves it unbuilt and hangs no slabs in its place (gameLayer: kinds ['none']). What is left is a gap only a throw crosses */
 if(c.gone!=null)m.rooms.forEach(function(r){if(r.id===c.gone){r.gone=1;if(c.wire)r.wire=1;/* THE WIRE is strung over it (index.html) */if(c.anchor)r.anch=1;/* THE HOOK: an anchor hangs over it (index.html) */}if(r.id===c.island)r.island=1;});
 /* A BRIDGE FOLDED UP (unfold: the id of a bridge inside the building; ufar: the room beyond it, where the monolith stands).
    Left out as a gone bridge is (unf tells the run what stands in its place: THE UNFOLD in index.html); the room beyond is
    not an island, because once the cube lies down as the bridge you walk there */
 if(c.unfold!=null)m.rooms.forEach(function(r){if(r.id===c.unfold){r.gone=1;r.unf=1;}if(r.id===c.ufar){r.ufar=1;r.lid=1;}});
 /* THE UNFOLD RETHOUGHT (owner, 2026-11-18: "can jump down and cube won't open"): the room beyond is roofed (lid, as level
    27's) and none of its sides opens on the air (an outer wall left open, half high or with a window in it is made whole:
    a window is vaulted through, and thrown through), so nothing drops in over a wall or from a roof and no throw finds
    the monolith from outside: the one way in is its doorway, and the cube stands in it */
 if(c.unfold!=null&&m.walls){var uR=null,uOcc=new Set();m.rooms.forEach(function(r){if(r.kind==='void')return;if(r.id===c.ufar)uR=r;for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)uOcc.add(x+','+y+','+z);});
  if(uR)Object.keys(m.walls).forEach(function(k){var w=m.walls[k];if(w!=='none'&&w!=='half'&&w!=='window')return;var q=/^([XY]):(-?\d+),(-?\d+),(-?\d+)$/.exec(k);if(!q)return;var P=q[1]==='X'?+q[2]:+q[3],a=q[1]==='X'?+q[3]:+q[2],z=+q[4],c0=q[1]==='X'?[P-1,a]:[a,P-1],c1=q[1]==='X'?[P,a]:[a,P];
   var inU=function(p){return z>=uR.z&&z<uR.z+uR.h&&p[0]>=uR.x&&p[0]<uR.x+uR.w&&p[1]>=uR.y&&p[1]<uR.y+uR.d;},i0=inU(c0),i1=inU(c1);
   if((i0&&!uOcc.has(c1[0]+','+c1[1]+','+z))||(i1&&!uOcc.has(c0[0]+','+c0[1]+','+z)))m.walls[k]='full';});}
 /* THE SWARM (swarm: the id of a bridge, level 34): left out as the Unfold's is, its floor fallen; nine blade cubes woken there lock flat as its floor (index.html) */
 if(c.swarm!=null)m.rooms.forEach(function(r){if(r.id===c.swarm){r.gone=1;r.swm=1;}if(r.id===c.ufar)r.ufar=1;});
 /* THE CLOSING ROOM PINNED (close: the id of a room, written by the search for level 29, THE BRACE): gameLayer puts the closing room there, whatever else the window holds */
 if(c.close!=null)m.rooms.forEach(function(r){if(r.id===c.close)r.closeR=1;});
 /* ONE STEP UP (level 27, 2026-11-18; THE WEIGHT in index.html). upgone: the cube of a stair or ladder ([x,y,z] of the link)
    that the run leaves unbuilt: no flight and no opening in the floor over it (buildScene and makeWalker pass over a gone
    link). It stays a link in the model, so the solver still has its way and everything laid out from it is as before.
    What is left is a floor two storeys over the way that only the Weight, set down as a step, brings in reach.
    wstep: a cube the search proved the Weight works from, kept on its room (r.wst, from the room's corner) so that a
    window's tests find it once the building has been moved into its cell */
 /* roofed (level 27): every room is roofed in a run, the monolith's too (r.lid: gameRoofs roofs it as THE LONG CORRIDOR's r.roof, without the rest of what r.roof does), so no
    open room lets you climb out over the walls or drop in over them: the one way up past the flight left out is the raised hall */
 if(c.roofed)m.rooms.forEach(function(r){if(r.kind!=='void')r.lid=1;});
 /* hallroof (the building that gives Still, 6,0; owner, 2026-11-18: "the level shoud have a roof"): its hallways are roofed
    too (r.hlid: buildMesh lays A HALLWAY'S LID). Without it a run leaves a hallway's strip open to the sky, as 27 and 35 have it */
 if(c.roofed&&c.hallroof)m.rooms.forEach(function(r){if(r.kind!=='void')r.hlid=1;});
 /* and no side of it opens on the air: an outer wall left open or half high becomes a window, so nothing climbs out on
    the roofs and in over a wall of the far side */
 if(c.roofed&&m.walls){var rOcc=new Set();m.rooms.forEach(function(r){if(r.kind==='void')return;for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)rOcc.add(x+','+y+','+z);});
  Object.keys(m.walls).forEach(function(k){var w=m.walls[k];if(w!=='none'&&w!=='half'&&!(c.roofed===2&&w==='window'))return;/* roofed 2 (THE STRIDER, level 35): windows too, as a window is vaulted through */var q=/^([XY]):(-?\d+),(-?\d+),(-?\d+)$/.exec(k);if(!q)return;var P=q[1]==='X'?+q[2]:+q[3],a=q[1]==='X'?+q[3]:+q[2],z=+q[4],c0=q[1]==='X'?[P-1,a]:[a,P-1],c1=q[1]==='X'?[P,a]:[a,P];
   if(!rOcc.has(c0[0]+','+c0[1]+','+z)||!rOcc.has(c1[0]+','+c1[1]+','+z))m.walls[k]=c.roofed===2?'full':'window';});}
 if(c.upgone)m.links.forEach(function(l){if(l.kind!=='door'&&l.x===c.upgone[0]&&l.y===c.upgone[1]&&l.z===c.upgone[2])l.gone=1;});
 /* THE STRIDER (level 35, strd: the hall cube it stands on, under where the hall meets the monolith's room four storeys up):
   kept on its room as r.sst (as wstep's r.wst), and the monolith's room takes no mark, as no way reaches it but the Strider's */
if(c.open)m.rooms.forEach(function(r){if(r.kind!=='void')r.noroof=1;});/* IN SIGHT OF IT (level 39): an open building, nothing roofed */
/* THE COURT (THE NEST, 2026-11-25; owner, of the gardens: "feel free to open the levels for more space for these. they should feel import"): the recipe's court, a cube of a room. That room is the garden's: open to the sky, and bare, with no piece of its own and no relief, so nothing stands in it but the box */
/* A LARGER HALL (owner, 2026-11-25: "make hall larger"): the recipe's courtJoin, a cube of the room next to the court. The two become one room, when together they make one rectangle: the wall between them goes (its doorway, its windows, on every storey of the taller), the court takes the other's doorways to the rest of the building and the height of the taller */
if(c.court&&c.courtJoin)(function(){var at=function(p){return m.rooms.filter(function(r){return r.kind!=='void'&&r.z===(p[2]||0)&&p[0]>=r.x&&p[0]<r.x+r.w&&p[1]>=r.y&&p[1]<r.y+r.d;})[0];},A=at(c.court),B=at(c.courtJoin);if(!A||!B||A===B)return;
 var x0=Math.min(A.x,B.x),y0=Math.min(A.y,B.y),x1=Math.max(A.x+A.w,B.x+B.w),y1=Math.max(A.y+A.d,B.y+B.d),hz=Math.max(A.h,B.h),k,p;if((x1-x0)*(y1-y0)!==A.w*A.d+B.w*B.d)return;
 m.links=m.links.filter(function(l){return !((l.a===A.id&&l.b===B.id)||(l.a===B.id&&l.b===A.id));});m.links.forEach(function(l){if(l.a===B.id)l.a=A.id;if(l.b===B.id)l.b=A.id;});
 [m.walls,m.finish||{}].forEach(function(W){for(k in W){p=/^([XY]):(-?\d+),(-?\d+),(-?\d+)$/.exec(k);if(!p)continue;var X=+p[2],Y=+p[3],Z=+p[4];if(Z<A.z||Z>=A.z+hz)continue;if(p[1]==='X'?(X>x0&&X<x1&&Y>=y0&&Y<y1):(Y>y0&&Y<y1&&X>=x0&&X<x1))delete W[k];}});
 A.x=x0;A.y=y0;A.w=x1-x0;A.d=y1-y0;A.h=hz;m.rooms=m.rooms.filter(function(r){return r!==B;});})();
if(c.court)m.rooms.forEach(function(r){var q=c.court;if(r.kind!=='void'&&r.z===(q[2]||0)&&q[0]>=r.x&&q[0]<r.x+r.w&&q[1]>=r.y&&q[1]<r.y+r.d){r.noroof=1;r.pt='none';r.norl=1;r.court=1;r.beams=0;/* and no beams across its sky */}});
if(c.rest)m.rooms.forEach(function(r){if(r.kind!=='void')r.nomark=1;});/* A REST (the story's five views, 2026-11-20; recipe rest): no room takes a mark, so its monolith has none to wait for (gmMarkNeed is 0) and takes the sphere at once. Its roofs keep theirs: they never counted */
if(c.ledge){if(!m.walls)m.walls={};[].concat(c.ledge).forEach(function(k){m.walls[k]='none';});}/* THE LEDGE (level 35 redesigned, 2026-11-18, owner: "i think we need to redsigng the level"): the wall between the hall's top storey and the monolith's cube is left out, so the monolith stands on an open ledge high on the hall's side, in sight from its floor */
if(c.sealed)m.rooms.forEach(function(r){if(c.sealed.indexOf(r.id)>=0)r.nomark=1;});
/* THE WAY DOWN (recipe drop: {hole, bars}; 2026-11-20, owner: "build the claim shortcut"). Claiming a building changes it: a
   short way on opens. hole: a cube whose floor is left out, over the cube of the bridge onward (m.holes: you land a storey
   down). bars: the cube boundary between it and the way you came, where the run stands bars until the building is claimed
   (index.html, THE WAY DOWN). Kept on the room as r.cbar, from its corner (the wall's axis, the cube on the near side of
   it, the floor, the hole's cube), so that a window finds them once the building is moved into its cell. Level 19: the
   monolith is 4 cubes from the bridge onward and a storey over it, and the way back on foot was 53 cubes through its four
   machines again (test/storytest.cjs 21) */
if(c.drop&&c.drop.hole&&c.drop.bars){var dH=c.drop.hole,dK=dH[0]+','+dH[1]+','+dH[2],dP=parseKey(c.drop.bars),dC=keyCells(dP.ax,dP.P,dP.a,dP.z),dN=dC[0][0]===dH[0]&&dC[0][1]===dH[1]?dC[1]:dC[0];if(!Array.isArray(m.holes))m.holes=[];if(m.holes.indexOf(dK)<0)m.holes.push(dK);
 m.rooms.forEach(function(r){if(r.kind==='void'||r.type==='bridge')return;if(dP.z>=r.z&&dP.z<r.z+r.h&&dN[0]>=r.x&&dN[0]<r.x+r.w&&dN[1]>=r.y&&dN[1]<r.y+r.d)r.cbar=[dP.ax,(dP.ax==='X'?dP.P:dP.a)-r.x,(dP.ax==='X'?dP.a:dP.P)-r.y,dP.z,dH[0]-r.x,dH[1]-r.y];
  if(dH[2]-1>=r.z&&dH[2]-1<r.z+r.h&&dH[0]>=r.x&&dH[0]<r.x+r.w&&dH[1]>=r.y&&dH[1]<r.y+r.d)r.cland=[dH[0]-r.x,dH[1]-r.y,dH[2]-1];/* where you land */});
 /* and no side of those two cubes opens on the air: as cubes of a narrow hallway their walls stood inside the cube, whatever
    its edge was; drawn full width, an edge left open or half high is the building's edge, and a step off it is a fall. Such
    a side is made whole (the side the bridge leaves by has no entry and stays as it is) */
 if(!m.walls)m.walls={};var dwOcc=buildOcc(m.rooms.filter(function(r){return r.kind!=='void';}));[[dH[0],dH[1],dH[2]],[dH[0],dH[1],dH[2]-1]].forEach(function(q){[['X',q[0],q[1],q[0]-1,q[1]],['X',q[0]+1,q[1],q[0]+1,q[1]],['Y',q[0],q[1],q[0],q[1]-1],['Y',q[0],q[1]+1,q[0],q[1]+1]].forEach(function(e){
   var k=e[0]+':'+e[1]+','+e[2]+','+q[2],wv=m.walls[k];if((wv==='none'||wv==='half'||wv==='window')&&!dwOcc.get(ck(e[3],e[4],q[2])))m.walls[k]='full';});});}/* THE STRIDER: the rooms beyond the flight left out, which no way reaches */
/* THE SECRET (recipe secret: {door, see, piece}; 2026-11-20, owner: "build the skill secret"). A dead-end room off the way is
   shut: its one doorway is not built (a gone door, as a station's shut: the solver keeps it) and carries weak, so the run
   stands THE WEAK WALL there (index.html, gmBrkSec) and a full throw opens it. Nothing else lets you in: the room is roofed
   (lid, with no skylight), every other side of it is made whole (as THE UNFOLD's room: in this game an open room is climbed into over its
   walls), and it takes no mark. see: one wall of it, cut with a piece (finish; the wheel, a round window) that the eye
   passes and the body does not: what you find is the House in that window (test/storytest.cjs 20). Every other side of
   it is plain, so the cracks are the only sign of it from inside the building and the window the only one from outside */
if(c.secret&&c.secret.door){var SQ=c.secret,sOcc=buildOcc(m.rooms.filter(function(r){return r.kind!=='void';})),sP=parseKey(SQ.door),sC=keyCells(sP.ax,sP.P,sP.a,sP.z),sL=null,sA=sOcc.get(ck(sC[0][0],sC[0][1],sP.z)),sB=sOcc.get(ck(sC[1][0],sC[1][1],sP.z));
 m.links.forEach(function(l){if(l.kind==='door'&&l.key===SQ.door)sL=l;});
 var sN=function(r){return r?m.links.filter(function(l){return !l.gone&&(l.a===r.id||l.b===r.id);}).length:0;},SR=sL&&sA&&sB&&sA!==sB?(sN(sA)===1?sA:sN(sB)===1?sB:null):null;
 if(SR){sL.gone=1;sL.weak=1;SR.nomark=1;SR.lid=1;SR.nosky=1;/* no skylight: it is a way in from the roof */SR.sec=1;if(!m.walls)m.walls={};
  for(var sz=SR.z;sz<SR.z+SR.h;sz++)for(var sy=SR.y;sy<SR.y+SR.d;sy++)for(var sx=SR.x;sx<SR.x+SR.w;sx++)[['X',sx,sy,sx-1,sy],['X',sx+1,sy,sx+1,sy],['Y',sx,sy,sx,sy-1],['Y',sx,sy+1,sx,sy+1]].forEach(function(q){
   var k=q[0]+':'+q[1]+','+q[2]+','+sz;if(k===SQ.door||(q[3]>=SR.x&&q[3]<SR.x+SR.w&&q[4]>=SR.y&&q[4]<SR.y+SR.d))return;m.walls[k]='full';if(!m.finish)m.finish={};m.finish[k]=k===SQ.see?SQ.piece||'wheel':'plain';/* plain: no seeded screen or piece shows the room from outside it, or the way out of it */});}}
if(c.strd)m.rooms.forEach(function(r){var w=c.strd,g=c.goal;if(r.kind==='void'||r.type==='bridge')return;if(w[2]>=r.z&&w[2]<r.z+r.h&&w[0]>=r.x&&w[0]<r.x+r.w&&w[1]>=r.y&&w[1]<r.y+r.d)r.sst=[w[0]-r.x,w[1]-r.y,w[2]-r.z];if(g&&g[2]>=r.z&&g[2]<r.z+r.h&&g[0]>=r.x&&g[0]<r.x+r.w&&g[1]>=r.y&&g[1]<r.y+r.d)r.nomark=1;});
if(c.nolift)m.rooms.forEach(function(r){var w=c.nolift;if(r.kind!=='void'&&r.type!=='bridge'&&w[2]>=r.z&&w[2]<r.z+r.h&&w[0]>=r.x&&w[0]<r.x+r.w&&w[1]>=r.y&&w[1]<r.y+r.d)r.nolift=1;});/* ONE STEP UP: the Weight's hall is no lift */
if(c.wstep)m.rooms.forEach(function(r){var w=c.wstep;if(r.kind!=='void'&&r.type!=='bridge'&&w[2]>=r.z&&w[2]<r.z+r.h&&w[0]>=r.x&&w[0]<r.x+r.w&&w[1]>=r.y&&w[1]<r.y+r.d)r.wst=[w[0]-r.x,w[1]-r.y,w[2]-r.z];});
 /* THE SPIRE (spire: 1, 2026-11-16): every room of the building carries it, so the run can tell the building it stands in (spireSpot, THE SPIRE in index.html) */
 /* THE STATIONS (level 40, stn, 2026-11-18; patStations in test/placesearch.cjs): on a floor, one mechanic of its region on
    a cube boundary of the walk to its landing (k weak: THE WEAK WALL, floor 0; k gate: a locked gate and its key, floor 1).
    Kept on the shaft (r.stn: the wall's axis and cube, and a key's cube, from the shaft's corner) so that a window finds
    them once the building is moved into its cell. seal: an opening of the landing's side on the air, walled */
 if(c.stn){var SR=null;m.rooms.forEach(function(r){if(r.shaft&&r.kind!=='void')SR=r;});
  if(SR)SR.stn=c.stn.map(function(o){var q=/^([XY]):(-?\d+),(-?\d+),(-?\d+)$/.exec(o.w),s={f:o.f,k:o.k,ax:q[1],x:+q[2]-SR.x,y:+q[3]-SR.y,z:+q[4]};if(o.key)s.key=[o.key[0]-SR.x,o.key[1]-SR.y,o.key[2]];['d','n','c','h'].forEach(function(f){if(o[f]!=null)s[f]=o[f];});/* unf, shf (floors 2, 3): the way toward you, the pit's length, the Shuffle's cube; hook, saw (floors 4, 5): the key's height, the way through the bars, the way to the Sawyer's dead end and how far */return s;});
  c.stn.forEach(function(o){(o.seal||[]).forEach(function(k){if(!m.walls)m.walls={};m.walls[k]='full';});});
  /* floors 2 and 3 (2026-11-18): unf, THE UNFOLD in a hallway (Region III): its cube on the far side of w, and n cubes on
     the near side (the way d, DIR4, toward you) whose floor is left out (holes), a pit it lies across. shf, THE SHUFFLE on
     the doorway w (Region VI), standing on the side d; c its cube's side. add: walls that become doorways; shut: doorways
     that become walls (a gone door: no doorway is built, as a gone flight; the solver keeps it, as upgone's) */
  var SO=null;c.stn.forEach(function(o){var q=/^([XY]):(-?\d+),(-?\d+),(-?\d+)$/.exec(o.w||'');if(!q)return;
   (o.add||[]).forEach(function(k){var p=parseKey(k),cs=keyCells(p.ax,p.P,p.a,p.z);SO=SO||buildOcc(m.rooms.filter(function(r){return r.kind!=='void';}));var r1=SO.get(ck(cs[0][0],cs[0][1],p.z)),r2=SO.get(ck(cs[1][0],cs[1][1],p.z));if(!r1||!r2||r1===r2||m.links.some(function(l){return l.kind==='door'&&l.key===k;}))return;m.links.push({kind:'door',a:r1.id,b:r2.id,key:k});if(m.walls)delete m.walls[k];});
   (o.shut||[]).forEach(function(k){m.links.forEach(function(l){if(l.kind==='door'&&l.key===k)l.gone=1;});});
   if(o.k==='unf'&&o.n&&o.d!=null){var X=q[1]==='X',bx=+q[2],by=+q[3],z=+q[4],d=DIR4[o.d],c0=X?(d[0]>0?[bx,by]:[bx-1,by]):(d[1]>0?[bx,by]:[bx,by-1]);if(!Array.isArray(m.holes))m.holes=[];
    for(var i=0;i<o.n;i++){var hk=(c0[0]+d[0]*i)+','+(c0[1]+d[1]*i)+','+z;if(m.holes.indexOf(hk)<0)m.holes.push(hk);}}});}
 /* PATERNOSTER ONLY (level 40, owner 2026-11-18: "Paternoster only", asked with the stations of floors 2 and 3): no way
    from one floor to another but the shaft. Every stair and ladder is gone (as upgone's: no flight, no opening; the solver
    keeps them), and so is every doorway at a tall room's upper storey that joins it to the floor above its own. The outer
    openings are walled and every room roofed by roofed 2, which the recipe has with it */
 if(c.patonly){m.rooms.forEach(function(r){if(r.kind!=='void'&&r.type!=='bridge')r.full=1;});
  /* a tall room's doorways above the lowest storey it has one on (one whose doorways are all on one storey, as room 34 of
     level 40, joins no two floors: it keeps them, or nothing reaches it) */
  var lowD={};m.links.forEach(function(l){if(l.kind!=='door')return;var z=parseKey(l.key).z;[l.a,l.b].forEach(function(id){if(lowD[id]==null||z<lowD[id])lowD[id]=z;});});
  m.links.forEach(function(l){if(l.kind!=='door'){l.gone=1;return;}var p=parseKey(l.key);m.rooms.forEach(function(r){if((r.id===l.a||r.id===l.b)&&r.h>1&&p.z>r.z&&p.z>lowD[r.id]&&!r.shaft)l.gone=1;});});}
 if(c.spire)m.rooms.forEach(function(r){r.spire=1;});return m;}
/* what a story building's kit (recipe: kit) asks of the run's layer (settings.lv, read by gameLayer):
   gate: one locked gate on the way with its key; scale: with a gate, the key lies behind a barred doorway that stands
   open only while its plate is held down (lv.hold); iris: no key, a door at the monolith's room that the sphere opens */
function storyLv(k,h){var o={};/* h (recipe: harm): the one building that harms. hz: how many of each hazard, as in a level's recipe (lv.hz) */if(h&&h.hz)o.hz=h.hz;if(!k)return o;if(k.gate){o.gate=1;o.lock=k.scale?1:0;if(k.scale)o.hold=1;}if(k.iris){o.gate=0;o.lock=0;o.iris=1;}if(k.bar){o.gate=0;o.lock=0;o.bar=1;}if(k.shuffle){o.gate=0;o.lock=0;o.iris=1;o.shuf=1;}if(k.sawyer){o.gate=0;o.lock=0;o.iris=1;o.saw=1;}if(k.warden){o.gate=0;o.lock=0;o.iris=1;o.ward=1;}/* THE WARDEN (level 25): placed as the Iris is, bars that rise only for the Warden *//* THE SAWYER: placed as the Iris is, bars a woken machine cuts *//* THE SHUFFLE: placed as the Iris is, opened by standing still *//* HOLD THE DOOR: bars at the monolith's room, held by a plate, no key */return o;}
/* THE BUILDING OVERHEAD of a story cell (recipe: mir.up: mode, seed, and arch if it has any): one floor, nothing of a run's in it
   (the same layer switches as a mirror level's upper building), moved by ox, oy. With no ox it is in its own cubes, as the search reads it */
function storyOver(c,ox,oy){var u=c&&c.mir&&c.mir.up;if(!u)return null;var m=storyBuilding({mode:u.mode,seed:u.seed,levels:1,grid:u.grid,arch:u.arch||null});delete m.story;
 m.settings.lv={gate:0,traps:0,roofTraps:0,portals:0,slots:0,trail:1,marks:4};if(!ox&&!oy)return m;
 var tk=function(k){var p=k.slice(2).split(',').map(Number);return k.slice(0,2)+(p[0]+ox)+','+(p[1]+oy)+','+p[2];},w={};
 m.rooms.forEach(function(r){r.x+=ox;r.y+=oy;});(m.links||[]).forEach(function(l){if(l.kind==='door')l.key=tk(l.key);else{l.x+=ox;l.y+=oy;}});
 Object.keys(m.walls||{}).forEach(function(k){w[tk(k)]=m.walls[k];});m.walls=w;m.holes=(m.holes||[]).map(function(h){var p=h.split(',').map(Number);return ck(p[0]+ox,p[1]+oy,p[2]);});
 m.settings.grid=3*INF_PITCH;return m;}
function storyCube(m,p){var r=null;if(!p)return null;m.rooms.forEach(function(q){if(q.kind!=='void'&&q.z===p[2]&&p[0]>=q.x&&p[0]<q.x+q.w&&p[1]>=q.y&&p[1]<q.y+q.d)r=q;});return r?{x:p[0],y:p[1],z:p[2],id:r.id}:null;}
/* THE PROLOGUE (2026-11-16). Owner: "you are in a room with a door. you open the door and there is a long walk way with the
   first building in the distance. in the building is one of our pedestal with our sphere in it"; and later "this room have a
   regular door. X to open. when we exit and look behind the door is part of an infinite wall".
 - a story world named in STORY_PRO has one cell more than STORY_DATA lists (cell), directly south of the world's first
   building (to). It is made here by hand, not by the search, and story.js does not know it;
 - it is three rooms in a line, north to south: a small pavilion (the goal on its middle cube), the walk (a bridge walk
   cubes long) and the room you start in. The door is in that room's north wall (recipe: door, the cube on its south side).
   The run draws the door and the infinite wall it stands in from the window's infinity.pro (infinityWindow);
 - it stands where it says (m.place), the pavilion's N port in line with the S port of the building to the north, so the
   bridge between them is straight. It is about two walks deep, larger than a cell: the cells south of it are empty in the
   story, and infinityPlace takes m.place as it is */
var STORY_PRO={'story-1':{cell:[4,9],to:[4,8],walk:22,court:1/* THE FIRST ROOM is the Court (storyFarmPart): 0 for the old room */}},STORY_PRO_KEPT={};
function storyProCell(seed){var p=STORY_PRO[seed];return p&&storyWorld(seed)?p.cell.slice():null;}
function storyPro(seed,i,j){var p=STORY_PRO[seed],c,L;if(!p||!storyWorld(seed)||p.cell[0]!==i||p.cell[1]!==j)return null;c=STORY_PRO_KEPT[seed];if(c)return c;L=p.walk;
 c={pro:1,what:'',n:0,poi:null,goal:[0,1,0],ports:{N:[0,0,0]},start:[0,L+4,0],door:[0,L+3,0],walk:L};if(p.court){c.start=[-4,L+10,0];/* the cube in front of the stand */c.door=null;c.court=1;}/* THE FIRST ROOM: you start in the Court's room (the page sets you in front of the stand); no door of the old room, so no infinite wall */STORY_PRO_KEPT[seed]=c;return c;}
function storyProBuilding(c,seed){var q,st={},L=c.walk,p,T,tp,tr,px=0;if(seed==null)for(q in STORY_PRO_KEPT)if(STORY_PRO_KEPT[q]===c)seed=q;p=STORY_PRO[seed];
 for(q in DEFAULTS)st[q]=DEFAULTS[q];st.mode='prologue';st.seed='pro-'+seed;st.grid=INF_CELL;st.levels=1;st.lv={slots:0};st.arch={arch:0,cols:0,vault:0,round:0,sky:0,ramp:0,eaves:0,tall:0,spiral:0,screen:0};
 if(p){T=infinityBuilding(seed,p.to[0],p.to[1],'accessible');tp=infinityPlace(T);tr=T.story&&T.story.ports&&T.story.ports.S;if(tp&&tr)px=tr[0]+tp[0];}
 var wl={};for(q=3;q<L+3;q++){wl['X:0,'+q+',0']='none';wl['X:1,'+q+',0']='none';}/* the walk has no walls: a path over the void */
 if(c.court){var cf=storyFarmPart({x:-4,y:L+3,id0:2,front:1}),cfin={};for(q in cf.finish)cfin[q]=cf.finish[q];for(q in cf.walls)wl[q]=cf.walls[q];
  return{version:1,settings:st,rooms:[{id:1,x:-1,y:0,z:0,w:3,d:3,h:1,type:'room'},{id:2,x:0,y:3,z:0,w:1,d:L,h:1,type:'bridge',kind:'room'}].concat(cf.rooms),
   links:[{kind:'door',a:1,b:2,key:bkey([0,2,0],[0,3,0])},{kind:'door',a:2,b:cf.I.gate,key:bkey([0,L+2,0],[0,L+3,0])}].concat(cf.links),walls:wl,finish:cfin,frames:[],holes:cf.holes.slice(),gone:cf.holes.slice()/* TALL ROOMS */,nextId:cf.id+1,story:c,place:[px,0],farm:1,farmO:[-4,L+3]};}
 return{version:1,settings:st,rooms:[{id:1,x:-1,y:0,z:0,w:3,d:3,h:1,type:'room'},{id:2,x:0,y:3,z:0,w:1,d:L,h:1,type:'bridge',kind:'room'/* a whole cube wide: not drawn as a narrow hall (hallEligible) */},{id:3,x:-1,y:L+3,z:0,w:3,d:3,h:1,type:'room',norl:1/* norl: no relief and no roof edge on it (buildScene). The room you start in is never seen from outside: THE ROOM's lining hides it within and the hide box cuts it away once it is gone, but relief and a cornice stand out past that box and were left hanging over the walk, a hollow front (owner, 2026-11-22: "why is the room like this") */}],
  links:[{kind:'door',a:1,b:2,key:bkey([0,2,0],[0,3,0])},{kind:'door',a:2,b:3,key:bkey([0,L+2,0],[0,L+3,0])}],walls:wl,frames:[],holes:[],nextId:4,story:c,place:[px,0]};}
/* THE LONG CORRIDOR (2026-11-17, concepts/LABRYNTH_seen_and_unseen.html: "the one place that teaches you to stop"). One
   side building is made by hand in place of the search's rooms: its recipe (mode, seed, look, the port, the monolith's cube)
   stays as story.js has it. You come in by the port into a room, turn into a second, and from its far end a corridor a
   cube wide runs straight for CL cubes to a room at the building's edge, where the monolith stands in the doorway. The
   corridor is drawn a whole cube wide (kind room) and always roofed whole: roof, gameRoofs, no roof cuts. What it does while you run is the run's (gmLong in index.html) */
var STORY_LONG={'story-1':'1,7','show-8':'0,0'/* its Showcase row (GM_SHOW in index.html) */},STORY_LONG_CL=8;
function storyLong(m){var c=m.story,g=c&&c.goal,pt=c&&c.ports&&c.ports.E,L=STORY_LONG_CL;if(!g||!pt||pt[0]!==12||pt[1]>1||g[1]!==L+2)return;var x=g[0];
 m.rooms=[{id:1,x:9,y:0,z:0,w:4,d:3,h:1,type:'room'},{id:2,x:x-1,y:0,z:0,w:10-x,d:2,h:1,type:'room'},{id:3,x:x,y:2,z:0,w:1,d:L,h:1,type:'room',kind:'room'/* a whole cube wide, not a narrow hallway: a run puts no roof over a hallway */,roof:1,lc:1},{id:4,x:x-1,y:L+2,z:0,w:3,d:3,h:1,type:'room'}];
 m.links=[{kind:'door',a:1,b:2,key:bkey([8,1,0],[9,1,0])},{kind:'door',a:2,b:3,key:bkey([x,1,0],[x,2,0])},{kind:'door',a:3,b:4,key:bkey([x,L+1,0],[x,L+2,0])}];
 m.walls={};m.frames=[];m.holes=[];m.nextId=5;m.lc={x:x,y0:2,y1:L+2,z:0};}
/* THE VAULT (2026-11-21, owner: "can we make our sphere bounce off walls. makes some wall puzzles to solve ... you have to
   aim so the ball bounces at two or three points. and opens the vault"). A building made by hand for a recipe that asks
   (vault: 1; the Showcase row show-19): four plain rooms in a ring, each shut from the next by a vault door (index.html,
   THE VAULT: a socket door that takes only a sphere banked off enough walls). STORY_VAULT: a door's cube on the side it
   is thrown at from, the cube behind it, and how many walls the sphere must strike on its way. The rooms: the start (3 by
   3), a room 3 by 2, a corridor one cube wide and three long with its door at the far end (three walls is a zigzag down
   it: in a room 2 by 2, tried first, the arc found a three-wall throw in only one to three of 1320 aims), and the vault
   with the monolith (3 by 3). The recipe's roofed and rest roof them and keep marks out */
/* MORE ROOMS, AND PANELS (the same day, owner: "make more vault puzzle rooms ... some large room areas where the ball
   needs to bounce off of angled platforms to complete. use math to make it fun and interesting"). Seven rooms on the
   whole 13 by 13: the three bounce rooms, then three large rooms with angled panels (STORY_VPAN: a panel's middle and
   the way it runs, in the building's cubes; it stands floor to .9, .9 long), then the vault. A door's fourth number is
   how many different panels the sphere must strike. The panels stand at 45 degrees on the lines a throw from the
   doorway runs: a panel turns the sphere a quarter turn (v' = v - 2(v.n)n), so room 4 is one turn (an L), room 5 two
   parallel panels (a periscope, a Z), room 6 three (a U right round the room) */
/* SIMPLIFIED (the same day, owner, of the two and three plate rooms: "lets get more simplifiend"; then: "one plate per room with everything in view"). The plate rooms are 3 by 3, one plate each, one diamond on each door, and from the doorway the plate and the door are both in sight without turning (no more than 40 degrees to either side). Room 4: the plate straight ahead, the door on the right. Room 5: the door straight ahead, the plate on the left (a bank, as off a cushion: the plate stands where the line to the door mirrored in it crosses it). Room 6: the plate ahead on the left, the door on the right */
var STORY_VAULT=[[[2,1,0],[3,1,0],1],[[5,1,0],[6,1,0],2],[[8,1,0],[9,1,0],3],[[11,2,0],[11,3,0],0,1],[[11,5,0],[11,6,0],0,1],[[10,8,0],[9,8,0],0,1]];
/* TILTED RAMPS (the same day: asked which he meant, upright panels or tilted floor ramps, the owner: "Tilted ramps").
   STORY_VRAMP: a ramp's middle, the way it rises (x, y), its tilt in degrees, its half length up the slope and its half
   width, in the building's cubes. The upright panels are kept in the code and stand nowhere (STORY_VPAN is empty) */
/* one ramp a room, each a different throw, placed by trying them in the game (the arc from the doorway, 168 aims each):
   room 4, across the corner, turns a level throw toward the door (23 open it); room 5, before the door and rising
   across the way, kicks a throw that comes in at a slant (10; 120 to 128 degrees); room 6, by the far wall and rising
   toward it, takes a throw banked off that wall and sends it back to the door on the near wall (9; 152 to 160).
   Two and three ramps in a row were tried by search (2100 layouts): the best opened to 3 aims in 51, none side by side */
var STORY_VRAMP_OLD=[[11.5,1.5,1,-1,35,.5,.45],[9.5,8.5,-1,0,20,.5,.45],[6.5,12.2,0,1,35,.6,.6]];var STORY_VRAMP=[];
/* BOUNCE PLATES (the same day. The owner stopped the larger ramps: "just need surface to bounce off that are not
   architecture work that out"; asked whether only they should bounce: "Everything bounces"). A plate is a thing of its
   own, not a wall, a floor or a wedge: a flat slab standing or leaning in a room, drawn in ink so it is told from the
   building at a glance. STORY_VPLATE: its middle (x, y), the height of its middle over the floor, the way its face
   looks (degrees round from east), how far the face leans up (0 upright, 90 lying flat), its half width and its half
   height. Both faces bounce. A door's diamonds are the different plates to strike; walls and floor stay lively and do
   not count. Large, and upright or nearly, on the lines a throw from the doorway runs, at 45 degrees to them: a
   quarter turn each (v' = v - 2(v.n)n). Room 4 one plate (an L; it leans back 12 degrees, so it lifts the throw as it
   turns it); room 5 two, parallel (a periscope); room 6 three (a U round the room) */
var STORY_VPLATE_OLD=[[11.5,1.5,.45,135,12,.65,.45],[11.5,7.5,.45,45,0,.7,.45],[9.5,7.5,.45,45,0,.7,.45],[10.5,10.5,.45,135,0,.7,.45],[10.5,12.5,.45,45,0,.7,.45],[6.5,12.5,.45,135,0,.7,.45]];
var STORY_VPLATE=[[11.5,1.5,.45,135,0,.6,.45],[12.6,4.7,.45,180,0,.6,.45],[12.3,8.2,.45,208,0,.6,.45]];
var STORY_VPAN_OLD=[[11.5,1.5,1,1],[11.5,7.5,1,-1],[9.5,7.5,1,-1],[10.5,10.5,1,1,.62],[10.5,12.5,1,-1,.62],[6.5,12.5,1,1,.62]];/* a fifth number: its half length (.45 without). Room 6, longer: */
var STORY_VPAN=[];/* room 6: 9.5 cubes round; with the first two a cube further east (11.5 round) the arc made all three panels and stopped a cube short of the door */
/* THE TOWER: THE DOME ROOM AND THE RAMP (owner, 2026-11-23, "build them next"; concepts/LABRYNTH_babel_tower.md).
   - THE DOME ROOM: the top storey, one round room under the dome, made of a row a cube deep for each row of the top drum
     with no wall between them ('none', which the solver walks as it walks a doorway); the monolith in its middle. Every
     other cube of its outer wall a window: the world comes in all round at your eye.
   - THE RAMP: no flight inside the tower reaches the dome room. From the hall the bridge comes into (the middle drum's
     top storey, its south face), a flight goes up onto the middle drum's roof, and the way goes once round the top drum
     on the outside, a storey higher on each side (south, east, north, west), every flight a long one up a straight run
     of four cubes, against the drum. The ring of cubes round the drum touches only corner to corner at the four
     diagonals, so a corner is two balconies of two cubes, out over the drum below. The ramp's rooms are open to the sky,
     a low wall on every outer side, and they are walled from the drum's own rooms. On the west side it reaches storey 11
     and a doorway into the dome room.
   For the Tower's 13 grid and 12 storeys only (the cubes are written out); any other babel building is left as made */
var TOWER_RAMP={rooms:[['A8',7,11,8,3,1],['R1',9,10,8,2,1],['R2',10,9,8,2,1],['E8',11,6,8,1,3],['E9',11,4,9,1,4],['N1',10,3,9,2,1],['N2',9,2,9,2,1],['N9',6,1,9,4,1],['N10',3,1,10,5,1],['W2',2,2,10,2,1],['W3',2,3,10,1,1],['W10',1,3,10,1,4],['W11',1,5,11,1,4]],
 join:[[[9,11],[9,10],8],[[10,10],[10,9],8],[[11,9],[11,8],8],[[11,4],[11,3],9],[[10,3],[10,2],9],[[9,2],[9,1],9],[[3,1],[3,2],10],[[2,2],[2,3],10],[[2,3],[1,3],10],[[1,8],[2,8],11]],
 flights:[['hall','A8',8,11,7,0,0],['E8','E9',11,6,8,3,0],['N9','N10',6,1,9,1,1],['W10','W11',1,6,10,2,1]]};
function storyTower(m){var s=m.settings||{},N=s.grid,L=s.levels,c=N/2,rd=c-2,Q=TOWER_RAMP,id=m.nextId||1,by={},occ={},walls=m.walls=m.walls||{},x,y,z,q;
 if(N!==13||L!==12)return;var K=function(x,y,z){return x+','+y+','+z;};
 /* the top storey is the dome room's alone: rooms the look raised into it are a storey again, and what the generator put on that storey goes */
 var dz0=L-1,kz=function(k){return +String(k).split(',')[2];};m.rooms.forEach(function(r){if(r.kind!=='void'&&r.z<dz0&&r.z+(r.h||1)>dz0)r.h=dz0-r.z;});
 m.links=m.links.filter(function(l){return l.kind==='door'?kz(l.key)<dz0:(l.z==null||l.z+1<dz0);});Object.keys(walls).forEach(function(k){if(kz(k)>=dz0)delete walls[k];});
 m.rooms.forEach(function(r){if(r.kind==='void')return;for(z=r.z;z<r.z+(r.h||1);z++)for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++)occ[K(x,y,z)]=r;});
 var hall=occ[K(Q.flights[0][2],Q.flights[0][3],Q.flights[0][4])];if(!hall||hall.z!==Q.flights[0][4]||hall.d!==1)return;by.hall=hall;
 var add=function(o){var r={id:id++,x:o[0],y:o[1],z:o[2],w:o[3],d:o[4],h:1,type:'room',kind:'room',pt:'none',noroof:1,beams:0};for(var k in o[5]||{})r[k]=o[5][k];
  var i,j;for(j=r.y;j<r.y+r.d;j++)for(i=r.x;i<r.x+r.w;i++){if(occ[K(i,j,r.z)])return null;}for(j=r.y;j<r.y+r.d;j++)for(i=r.x;i<r.x+r.w;i++)occ[K(i,j,r.z)]=r;m.rooms.push(r);return r;};
 /* the dome room */
 var dz=L-1,rows=[];for(y=0;y<N;y++){var x0=-1,x1=-1;for(x=0;x<N;x++){var u=x+.5-c,v=y+.5-c;if(u*u+v*v<=rd*rd*1.02){if(x0<0)x0=x;x1=x;}}if(x0>=0)rows.push(add([x0,y,dz,x1-x0+1,1,{dome:1}]));}
 if(rows.some(function(r){return !r;}))return;
 for(q=1;q<rows.length;q++){var a=rows[q-1],b=rows[q];for(x=Math.max(a.x,b.x);x<Math.min(a.x+a.w,b.x+b.w);x++)walls[bkey([x,a.y,dz],[x,b.y,dz])]='none';}
 /* the ramp */
 var made=Q.rooms.map(function(o){var r=add([o[1],o[2],o[3],o[4],o[5],{ramp:1}]);if(r)by[o[0]]=r;return r;});if(made.some(function(r){return !r;}))return;
 var joined={};Q.join.forEach(function(j){var k=bkey([j[0][0],j[0][1],j[2]],[j[1][0],j[1][1],j[2]]);walls[k]='none';joined[k]=1;});
 Q.flights.forEach(function(f){m.links.push({kind:'stair',a:by[f[0]].id,b:by[f[1]].id,x:f[2],y:f[3],z:f[4],dir:f[5],side:f[6],long:1,fixed:true});});
 /* a low wall on every side of the ramp with nothing beside it on its storey, a whole wall where it meets anything else */
 made.forEach(function(r){for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++)DIR4.forEach(function(d){var nx=x+d[0],ny=y+d[1],k=bkey([x,y,r.z],[nx,ny,r.z]),o=occ[K(nx,ny,r.z)];if(o===r||joined[k])return;if(!o)walls[k]='half';else delete walls[k];/* against the drum or another part of the ramp: a whole wall (the generator may have left the drum's side open, or a window, to the sky it faced) */});});
 /* the dome room's outer wall: every other cube a window */
 rows.forEach(function(r){for(x=r.x;x<r.x+r.w;x++)[[0,-1],[0,1]].concat(x===r.x?[[-1,0]]:[]).concat(x===r.x+r.w-1?[[1,0]]:[]).forEach(function(d){var nx=x+d[0],ny=r.y+d[1],k=bkey([x,r.y,dz],[nx,ny,dz]);if(occ[K(nx,ny,dz)]||walls[k]!=null)return;if(d[1]===-1&&x===TOWER_SAY[0]&&r.y===TOWER_SAY[1])return;/* THE TOWER'S SAYING: the bay due north of the monolith is a whole wall (it was a window), with the whole bay each side of it: three quiet bays on the room's axis */if((x+r.y)%2===0)walls[k]='window';});});
 /* THE PULSING CUBE IS THE FIRST ROOM (owner, 2026-11-23: "just straight up. the pulsing cube is the 'first room'.
    symbolically the ball and the light switch"; "the first room has the scale model of the game. on a table"): a room of
    three by three cubes on the lantern's storey (the dome's top and the mast), inside the lantern's lines, reached only by
    the tube (index.html THE TOWER: THE TAKE-BACK). The run draws THE ROOM there with the world on its table, as it drew
    the end room (m.fin): the same shape as the first room's (a doorway in the middle of its north wall, three across and
    three deep from the wall), its wall set back so the tube comes up between the table and the back wall, where a
    story begins with your back to it. lan: it is the lantern's, and its door goes to the first walk */
 var lz=Math.round(towerTop(m.story||{levels:L})+TOWER.mast),lr=add([5,4,lz,3,3,{lantern:1}]);
 if(lr)m.fin={door:[6,4,lz],wallY:4.71/* the window adds .04 */,room:[5,4.71,8,7.75],id:lr.id,lan:1};
 m.nextId=id;m.tower={dome:rows.map(function(r){return r.id;}),ramp:made.map(function(r){return r.id;}),lantern:lr?lr.id:null,say:[TOWER_SAY[0],TOWER_SAY[1],dz]};}
/* THE TOWER'S SAYINGS (2026-11-25, owner: "put the tower and room lines in the tower"). Until now storyPoint chose the
   Tower's wall as it does any building's, and the best room by its rules (one way in, upstairs, a whole north wall) was
   the room in the lantern, 46 storeys up the mast: THE ROOM draws that room itself, set in from its cubes, so the page
   found no whole floor for the pad there and the Tower had no saying at all (readrig: "Story 4,4: no saying here").
   Now the Tower's two are placed by hand:
   - UNDER THE DOME, the Tower's own point (STORY_POINTS_AT, a found one): the north wall of the dome room on the room's
     axis, due north of the monolith (TOWER_SAY, the cube south of the wall), that bay and the one each side kept plain;
     its pad between the wall and the monolith, as every level's;
   - IN THE ROOM at the top of the mast, the room's own (STORY_POINTS_ROOM; tow, room): given as the room's door cube,
     and the page lays it on the door wall beside the door, at the room's size (index.html gmReadStory, THE ROOM'S WALL).
   Both carry tow: the page shows them only while their lines are there to read (app/passages/carrying.js) */
var TOWER_SAY=[6,2],STORY_POINTS_ROOM={'story-1':{'4,4':48}};
function storyTowerPoints(m,id){var S=m.tower.say,F=m.fin,rid=storyPointAt(m.story,STORY_POINTS_ROOM),dx;m.points=[];m.finish=m.finish||{};
 if(S&&id!=null){for(dx=-1;dx<=1;dx++)m.finish[bkey([S[0]+dx,S[1]-1,S[2]],[S[0]+dx,S[1],S[2]])]='plain';m.points.push({id:id,x:S[0],y:S[1],z:S[2],got:1,tow:1});}
 if(F&&F.lan&&rid!=null)m.points.push({id:rid,x:F.door[0],y:F.door[1],z:F.door[2],tow:1,room:1});
 if(m.points.length)m.point=m.points[0];else delete m.points;}
function storyVault(m){var R=function(id,x,y,w,d){return{id:id,x:x,y:y,z:0,w:w,d:d,h:1,type:'room',kind:'room'/* the corridor too: a whole cube wide, not a narrow hallway (as THE LONG CORRIDOR's) */};};
 m.rooms=[R(1,0,0,3,3),R(2,3,0,3,2),R(3,6,1,3,1),R(4,9,0,3,3),R(5,10,3,3,3),R(6,10,6,3,3),R(7,7,7,3,3)];
 m.links=STORY_VAULT.map(function(v,n){return{kind:'door',a:n+1,b:n+2,key:bkey(v[0],v[1])};});
 m.walls={};m.frames=[];m.holes=[];m.nextId=8;m.vaults=STORY_VAULT.map(function(v){return{from:v[0].slice(),to:v[1].slice(),need:v[2],pan:v[3]||0};});m.vpanels=STORY_VPAN.map(function(p){return p.slice();});m.vramps=STORY_VRAMP.map(function(p){return p.slice();});m.vplates=STORY_VPLATE.map(function(p){return p.slice();});}
/* THE ROOMS BETWEEN (2026-11-22, owner: "more liminals spaces and so forth", then of the eight on
   concepts/LABRYNTH_liminal.html: "build all of these link toghter in a showcase"). One building made by hand, recipe
   liminal, on a 14 by 15 plot and five floors; its rooms in the order you walk them:
   1  THE ENFILADE       seven rooms 2 by 3 along the north side, their doorways in one line (y 1)
   2  THE SAME ROOM TWICE three rooms 3 by 3 going back west; the page stands a plinth in each (STORY_LIM.plinth)
   3  THE DRAINED POOL   a basin 3 by 4 a storey deep, come into at its floor through a passage; over it a roofed deck
                         5 by 6 with no floor over the basin (holes); steps at the south end and a ladder on the west
   4  THE HALL OF COLUMNS 5 by 5, roofed, the hypostyle piece pinned to it (pt); come down into from the deck
   5  THE CORRIDOR OF DOORS one cube wide and nine long, roofed; a closet behind one door
   6  THE STAIRWELL      a shaft 3 by 3 and five floors: each floor one room with a floor only where a landing is
                         (holes), a straight flight on each side in turn, so the stair winds round an open well
   7  THE CONNECTOR      the recipe's tube (index.html GM_SHOW), from the top landing down to the atrium's top gallery
   8  THE ATRIUM         5 by 5 on three floors, no floor over the 3 by 3 court on the upper two: galleries round a
                         court, the monolith on its floor
   A floor mark in each of the first six (sbxLocks.marks); what each room does when you stand still is the page's
   (index.html GM_LIM). Everything here is the engine's own: rooms, doorways, stairs, a ladder, holes, lids, the
   hypostyle hall. STORY_LIM is read by the page too (C.STORY_LIM), in the building's own cubes */
var STORY_LIM={enf:{n:7,x0:0,y:1,w:2,mark:[5,0,0],shut:[6,8,10,12]/* the x of the doorways that shut */},
 plinth:[[11,5],[10,5],[5,5]]/* a plinth's cube in each of the three rooms; the middle one's on the wrong side */,plinthTo:[8,5],twice:[11,8,5]/* the rooms' x */,
 basin:[1,4,3,4],deck:[0,3,5,6],hall:[5,6,5,5],odd:[7,8]/* the cube whose middle the column that does not belong stands in */,
 cor:{x:10,y0:6,y1:14,closet:[11,9]},well:[11,12],atrium:[0,10],
 marks:[[5,0,0],[10,5,0],[2,5,0],[7,8,0],[11,9,0],[13,12,2]],tube:{a:[11,14,4,'W'],b:[4,12,2,'E']}};
function storyLiminal(m){var Q=STORY_LIM,rs=[],ls=[],wl={},fin={},holes=[],id=0,i,x,y,z;
 function R(x,y,z,w,d,o){var r={id:++id,x:x,y:y,z:z,w:w,d:d,h:1,type:'room',kind:'room',norl:1,pt:'none'},k;for(k in o||{})r[k]=o[k];if(!r.lid&&!r.roof)r.noroof=1;/* open to the sky unless it is said to be roofed: no seeded roofs here */rs.push(r);return r.id;}
 function door(a,b,c1,c2,f){var k=bkey(c1,c2);ls.push({kind:'door',a:a,b:b,key:k});if(f)fin[k]=f;return k;}
 function stair(a,b,x,y,z,dir,side){ls.push({kind:'stair',a:a,b:b,x:x,y:y,z:z,dir:dir,side:side,fixed:true});}
 /* 1 the enfilade */
 var E=[];for(i=0;i<Q.enf.n;i++){E.push(R(Q.enf.x0+2*i,0,0,2,3,{beams:1}));if(i)door(E[i-1],E[i],[2*i-1,1,0],[2*i,1,0],'pointed');}
 /* 2 the same room twice */
 var T=Q.twice.map(function(tx){return R(tx,3,0,3,3,{beams:1});});
 door(E[6],T[0],[12,2,0],[12,3,0],'pointed');door(T[0],T[1],[10,4,0],[11,4,0],'pointed');door(T[1],T[2],[7,4,0],[8,4,0],'pointed');
 /* 3 the drained pool: the passage, the basin, the deck over it, the landing down to the hall */
 /* REAL LIGHT (the same day, owner: "Yes, real light"): dark, a roofed room whose roof throws its shadow (index.html castFill; a run lights each storey as if the one over it were lifted off). The deck's reaches down into the basin under it (darkTo), and one skylight over the basin lays a square of sun on the basin's floor, by the mark */
 /* NO LIGHT EFFECT (owner, 2026-11-22: "take away the light effect in the level and add this glow effect to art"): the rooms are no longer dark (no roof shadow, no sun patches); the skylights stay as openings, and the line art glows instead (index.html gmGlow) */
 var PA=R(4,4,0,1,1,{lid:1,nosky:1}),BA=R(1,4,0,3,4),DK=R(0,3,1,5,6,{lid:1,nosky:1,skyAt:[[3,1]]}),LD=R(5,7,1,1,1,{lid:1,nosky:1});
 door(T[2],PA,[4,4,0],[5,4,0],'pointed');wl[bkey([3,4,0],[4,4,0])]='none';/* the passage's mouth, open into the basin */
 for(y=4;y<8;y++)for(x=1;x<4;x++)if(!(x===2&&y===7)&&!(x===1&&y===5))holes.push(ck(x,y,1));/* the cubes over the steps and the ladder are opened by the engine */
 stair(BA,DK,2,7,0,2,0);ls.push({kind:'ladder',a:BA,b:DK,x:1,y:5,z:0,dir:1,side:0,fixed:true});
 door(DK,LD,[4,7,1],[5,7,1],'plaindoor');
 /* a clerestory high in each cube of the deck's east wall, the side the sun is on (not the cube of the door to the landing) */
 for(y=3;y<9;y++)if(y!==7)fin[bkey([4,y,1],[5,y,1])]='clere';
 /* 4 the hall of columns */
 var HL=R(Q.hall[0],Q.hall[1],0,Q.hall[2],Q.hall[3],{roof:1,nosky:1,pt:'hypo',skyAt:[[1,1],[3,1],[1,3],[3,3]]/* four square holes in its roof, between the columns */});stair(HL,LD,5,7,0,1,0);
 /* 5 the corridor of doors, and the closet behind one */
 var CR=R(Q.cor.x,Q.cor.y0,0,1,Q.cor.y1-Q.cor.y0+1,{roof:1,nosky:1}),CL=R(Q.cor.closet[0],Q.cor.closet[1],0,1,1,{lid:1,nosky:1});
 door(HL,CR,[9,6,0],[10,6,0],'plaindoor');door(CR,CL,[10,9,0],[11,9,0],'plaindoor');
 /* 6 the stairwell: floor z has a floor where its landing and its flight are, and where the flight from below comes up */
 var wx=Q.well[0],wy=Q.well[1],S=[],FL=[null,[[1,2],[2,2],[2,1]],[[2,1],[2,0],[1,0]],[[1,0],[0,0],[0,1]],[[0,1],[0,2]]];
 for(z=0;z<5;z++){S.push(R(wx,wy,z,3,3,{beams:0}));if(z)for(y=0;y<3;y++)for(x=0;x<3;x++)if(!FL[z].some(function(q){return q[0]===x&&q[1]===y;}))holes.push(ck(wx+x,wy+y,z));}
 door(CR,S[0],[10,14,0],[11,14,0],'plaindoor');
 stair(S[0],S[1],wx+1,wy+2,0,0,1);stair(S[1],S[2],wx+2,wy+1,1,3,1);stair(S[2],S[3],wx+1,wy,2,1,0);stair(S[3],S[4],wx,wy+1,3,2,0);
 /* 8 the atrium: three floors, the court's nine cubes with no floor on the upper two */
 var ax=Q.atrium[0],ay=Q.atrium[1],A=[];for(z=0;z<3;z++){A.push(R(ax,ay,z,5,5,{beams:0}));if(z)for(y=1;y<4;y++)for(x=1;x<4;x++)holes.push(ck(ax+x,ay+y,z));}
 stair(A[1],A[2],ax+2,ay,1,0,0);stair(A[0],A[1],ax+2,ay+4,0,1,1);
 /* a window in the middle of each outer side of the well and of the atrium, on every floor */
 for(z=0;z<5;z++){if(z)wl[bkey([wx+1,wy-1,z],[wx+1,wy,z])]='window';wl[bkey([wx+3,wy+1,z],[wx+2,wy+1,z])]='window';}
 for(z=0;z<3;z++){[1,3].forEach(function(q){wl[bkey([ax-1,ay+q,z],[ax,ay+q,z])]='window';wl[bkey([ax+q,ay+5,z],[ax+q,ay+4,z])]='window';});wl[bkey([ax+3,ay-1,z],[ax+3,ay,z])]='window';}
 /* every other wall plain: the rooms are the same because nothing seeded dresses one and not the next */
 rs.forEach(function(r){for(var zz=r.z;zz<r.z+r.h;zz++){for(var xx=r.x;xx<r.x+r.w;xx++)[[xx,r.y-1,xx,r.y],[xx,r.y+r.d,xx,r.y+r.d-1]].forEach(function(q){var k=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[k]==null)fin[k]='plain';});
   for(var yy=r.y;yy<r.y+r.d;yy++)[[r.x-1,yy,r.x,yy],[r.x+r.w,yy,r.x+r.w-1,yy]].forEach(function(q){var k=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[k]==null)fin[k]='plain';});}});
 m.rooms=rs;m.links=ls;m.walls=wl;m.finish=fin;m.frames=[];m.holes=holes;m.gone=holes.slice();/* each open cube with no slab at all, so the basin, the well and the court are one opening */m.nextId=id+1;
 m.sbxLocks={marks:Q.marks.map(function(q){return q.slice();})};
 m.liminal={enf:E,twice:T,basin:BA,deck:DK,hall:HL,cor:CR,closet:CL,well:S,atrium:A};/* the rooms' ids, for the page */}
/* THE JUMP (2026-11-26, owner, of concepts/LABRYNTH_the_jump.html: "can you give me a session that shows this"): a
   course of blocks to try the page's hang, shimmy, drop to hang, back leap and landing roll on (index.html GM_PK),
   recipe pk, one floor with blocks one and two storeys tall. Plot 13 by 11, in the order you go:
   S   the start, 8 by 3, open: its south wall is the face of T, eight cubes long: catch its top and hang, shimmy along
   T   a block 8 by 2, a storey tall (a closed room with a lid: its roof is the top). Walk off its south edge crouched
       and you hang from it over Y
   Y   the first yard, 3 by 5, under T's south face
   L   a low block 2 by 5, a storey tall, beside Y: climb it, then drop to hang off its far side into the gap G
   G   the gap, one cube wide, between L and H: hanging on L's face, look back at H and leap
   H   a tall block 2 by 5, two storeys (two closed rooms, the upper one lidded): its top is the leap's catch
   E   the east yard, 5 by 11, the monolith in it: run off H's east edge, two storeys, and roll as you land
   Z   a lane along the south side, one cube wide, with doors into Y, G and E, and a door from S into E: every part can be
       walked into without a single move, so the building works on foot as every building must */
var STORY_PK={start:[1,1,0],goal:[11,8,0]};
function storyPk(m){var rs=[],ls=[],fin={},id=0;
 function R(x,y,z,w,d,o){var r={id:++id,x:x,y:y,z:z,w:w,d:d,h:1,type:'room',kind:'room',norl:1,pt:'none',beams:0},k;for(k in o||{})r[k]=o[k];if(!r.lid&&!r.roof)r.noroof=1;rs.push(r);return r.id;}
 function door(a,b,c1,c2){var k=bkey(c1,c2);ls.push({kind:'door',a:a,b:b,key:k});fin[k]='plaindoor';}
 /* a block is closed rooms, one a storey, with an open room on top (its terrace), so its top is a floor of the building
    and not a roof: a roof no walk leads onto is a pit to the walker, and landing in a pit ends a run. open: the sides of
    the terrace with no wall, where its edge is caught and dropped from */
 var wl={};function edge(cells,z){cells.forEach(function(q){var k=bkey([q[0],q[1],z],[q[2],q[3],z]);wl[k]='none';});}
 var S=R(0,0,0,8,3),T0=R(0,3,0,8,2),T=R(0,3,1,8,2),Y=R(0,5,0,3,5),L0=R(3,5,0,2,5),L=R(3,5,1,2,5),G=R(5,5,0,1,5),H0=R(6,5,0,2,5,{h:2}),H=R(6,5,2,2,5),E=R(8,0,0,5,11),Z=R(0,10,0,8,1);
 /* T: open over S, and on the south over Y, L's top (one floor with it) and the gap; over H's lower room its wall stays,
    a storey's face from T's top up to H's */
 var e=[],x,y;for(x=0;x<8;x++)e.push([x,2,x,3]);for(x=0;x<6;x++)e.push([x,4,x,5]);edge(e,1);
 e=[];for(y=5;y<10;y++){e.push([2,y,3,y]);e.push([4,y,5,y]);}edge(e,1);/* L: open to Y and to the gap */
 e=[];for(y=5;y<10;y++){e.push([5,y,6,y]);e.push([7,y,8,y]);}edge(e,2);/* H: open to the gap and to E */
 door(S,E,[7,1,0],[8,1,0]);door(Y,Z,[1,9,0],[1,10,0]);/* the rooms in the blocks have doorways too: a room nothing walks into is a pit, and a pit makes the floor round its walls one */door(T0,Y,[0,4,0],[0,5,0]);door(L0,Z,[3,9,0],[3,10,0]);door(H0,Z,[6,9,0],[6,10,0]);door(G,Z,[5,9,0],[5,10,0]);door(Z,E,[7,10,0],[8,10,0]);
 /* every wall plain: no window or seeded dressing on a face that is climbed */
 rs.forEach(function(r){for(var zz=r.z;zz<r.z+r.h;zz++){for(var xx=r.x;xx<r.x+r.w;xx++)[[xx,r.y-1,xx,r.y],[xx,r.y+r.d,xx,r.y+r.d-1]].forEach(function(q){var k=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[k]==null)fin[k]='plain';});
   for(var yy=r.y;yy<r.y+r.d;yy++)[[r.x-1,yy,r.x,yy],[r.x+r.w,yy,r.x+r.w-1,yy]].forEach(function(q){var k=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[k]==null)fin[k]='plain';});}});
 m.rooms=rs;m.links=ls;m.walls=wl;m.finish=fin;m.frames=[];m.holes=[];m.nextId=id+1;
 m.sbxLocks={marks:[]};/* no marks: the monolith is awake, the course is the level */
 m.pk={S:S,T:[T0,T],Y:Y,L:[L0,L],G:G,H:[H0,H],E:E,Z:Z};}
/* THE FOUR SEATS (2026-12-05, owner, of concepts/LABRYNTH_the_plan.html: all four seats picked, "Showcase first", then
   "Yes, build them"): one building made by hand, recipe seats, a home for each round body, each at the end of a straight
   line from its doorway. Every body's hole runs along y, so every seat is come at from the south, along y. Plot 15 by 15:
   F   the forecourt, 3 by 3, open to the sky: you start in it, the Dais ahead
   D   THE DAIS, 5 by 5, open: three square steps in its middle and the Rising Stone on them (the page draws both:
       GM_SEATS in index.html). Open on the south to F and on the north to G
   G   the gallery, 15 by 2, open: it runs east and west to the other three
   C   THE STILL COURT, 5 by 5, open: a round basin of still water in its middle cube (the Court's poolR), the collars
       standing in it
   A   THE APSE, a hall 3 by 4, two storeys, lidded, dark, ending in a niche one cube across, open to the sky: the halves
       in the light at its end
   W   THE WELL OF LIGHT, 5 by 5, two storeys, lidded but for one skylight over its middle cube: the column under it. It is
       the building's monolith (the goal); the other three are drawn as it is (index.html gmRMonoRow) */
var STORY_SEATS={start:[7,14,0],goal:[12,2,0],dais:[7,9],court:[2,2],apse:[7,0]};
function storySeats(m){var rs=[],ls=[],wl={},fin={},id=0,x;
 function R(x,y,z,w,d,o){var r={id:++id,x:x,y:y,z:z,w:w,d:d,h:1,type:'room',kind:'room',norl:1,pt:'none',beams:0},k;for(k in o||{})r[k]=o[k];if(!r.lid&&!r.roof)r.noroof=1;rs.push(r);return r.id;}
 function door(a,b,c1,c2,f){var k=bkey(c1,c2);ls.push({kind:'door',a:a,b:b,key:k});fin[k]=f||'plaindoor';return k;}
 /* a side open its whole length: one link for the way, no wall anywhere along it */
 function open(a,b,cs){cs.forEach(function(q,i){var k=bkey([q[0],q[1],0],[q[2],q[3],0]);wl[k]='none';if(i===(cs.length>>1))ls.push({kind:'door',a:a,b:b,key:k});});}
 var F=R(6,12,0,3,3),D=R(5,7,0,5,5),G=R(0,5,0,15,2),C=R(0,0,0,5,5,{pool:1,poolR:.46}),A=R(6,1,0,3,4,{h:2,lid:1,nosky:1,nolift:1,nofurn:1}),N=R(7,0,0,1,1,{h:2,nolift:1,nofurn:1}),W=R(10,0,0,5,5,{h:2,lid:1,nosky:1,nolift:1,nofurn:1,skyAt:[[2,2]]});
 var e=[];for(x=6;x<9;x++)e.push([x,11,x,12]);open(F,D,e);
 e=[];for(x=5;x<10;x++)e.push([x,6,x,7]);open(D,G,e);
 door(G,C,[2,5,0],[2,4,0]);door(G,A,[7,5,0],[7,4,0]);door(G,W,[12,5,0],[12,4,0]);
 [0,1].forEach(function(z){var k=bkey([7,0,z],[7,1,z]);wl[k]='none';if(!z)ls.push({kind:'door',a:A,b:N,key:k});});/* the niche: the hall's end, open */
 /* every other wall plain */
 rs.forEach(function(r){for(var zz=r.z;zz<r.z+r.h;zz++){for(var xx=r.x;xx<r.x+r.w;xx++)[[xx,r.y-1,xx,r.y],[xx,r.y+r.d,xx,r.y+r.d-1]].forEach(function(q){var k=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[k]==null&&wl[k]!=='none')fin[k]='plain';});
   for(var yy=r.y;yy<r.y+r.d;yy++)[[r.x-1,yy,r.x,yy],[r.x+r.w,yy,r.x+r.w-1,yy]].forEach(function(q){var k=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[k]==null&&wl[k]!=='none')fin[k]='plain';});}});
 m.rooms=rs;m.links=ls;m.walls=wl;m.finish=fin;m.frames=[];m.holes=[];m.nextId=id+1;
 m.sbxLocks={marks:[]};/* no marks: the bodies put themselves together as you come */
 m.seats={F:F,D:D,G:G,C:C,A:[A,N],W:W};}
/* THE FLOORS (2026-11-23, owner: "can you start buidling a showase of our floors"): one building made by hand, recipe
   floors, a walk past each floor of concepts/LABRYNTH_floors.html that the game has, in a room that shows it best.
   Plot 15 by 15, three floors; in the order you walk them:
   1  THE LONG ROOM     3 by 6, open: THE FLOOR REMEMBERS (card 5, the page's GM_TRAIL; Grey theme), you start at its
                        far end, so the way you came is behind you, darker
   2  THE STILL COURT   4 by 5, open to the sky, r.pool 1: the floor is water a step down with a border to walk on (card
                        10, FLOORX.pool: built only where that is on)
   3  THE TOWER         3 by 3 and three floors, a flight on each side in turn round an open well (THE ROOMS BETWEEN's
                        stairwell, cut to three): STOREY MARKS at each flight's head and foot (card 13, FLOORX.dots),
                        one dot, two, three; the well's open floors show their edges
   4  THE GALLERY       5 by 5 on three floors, no floor over the 3 by 3 court on the upper two: you come in at the top
                        and walk round and down, FLOOR EDGES (card 3, FLOORX.edge) on every side of the court
   5  THE RILL          two rooms 3 by 3 and the monolith's room 4 by 3: the last stretch, so THE RILL (card 11,
                        FLOORX.rill) runs in its floor from a basin to the monolith
   The rest of the plot (west of the rill, south of the court) is left for the floors that change the way (FLOORW, on
   its own branch). Every room but the court has pool 0, so only the court is water. No marks: the monolith is awake.
   STORY_FLOORS is in the building's own cubes */
var STORY_FLOORS={long:[0,0,3,6],court:[3,0,4,5],tower:[7,0],gallery:[10,0],rill:[[12,5,3,3],[12,8,3,3]],end:[8,8,4,3]};
function storyFloors(m){var Q=STORY_FLOORS,rs=[],ls=[],wl={},fin={},holes=[],id=0,x,y,z;
 function R(x,y,z,w,d,o){var r={id:++id,x:x,y:y,z:z,w:w,d:d,h:1,type:'room',kind:'room',norl:1,pt:'none',pool:0},k;for(k in o||{})r[k]=o[k];if(!r.lid&&!r.roof)r.noroof=1;rs.push(r);return r.id;}
 function door(a,b,c1,c2,f){var k=bkey(c1,c2);ls.push({kind:'door',a:a,b:b,key:k});if(f)fin[k]=f;return k;}
 function stair(a,b,x,y,z,dir,side){ls.push({kind:'stair',a:a,b:b,x:x,y:y,z:z,dir:dir,side:side,fixed:true});}
 /* 1 the long room, 2 the still court */
 var L=Q.long,C=Q.court,LR=R(L[0],L[1],0,L[2],L[3]),CT=R(C[0],C[1],0,C[2],C[3],{pool:1});
 door(LR,CT,[2,2,0],[3,2,0],'pointed');
 /* 3 the tower: floor z has a floor where the flight from below comes up, its landing, and the next flight */
 var wx=Q.tower[0],wy=Q.tower[1],S=[],FL=[null,[[1,2],[2,2],[2,1]],[[2,1],[2,0],[1,0]]];
 for(z=0;z<3;z++){S.push(R(wx,wy,z,3,3));if(z)for(y=0;y<3;y++)for(x=0;x<3;x++)if(!FL[z].some(function(q){return q[0]===x&&q[1]===y;}))holes.push(ck(wx+x,wy+y,z));}
 door(CT,S[0],[6,1,0],[7,1,0],'pointed');
 stair(S[0],S[1],wx+1,wy+2,0,0,1);stair(S[1],S[2],wx+2,wy+1,1,3,1);
 /* 4 the gallery: three floors, the court's nine cubes with no floor on the upper two; in at the top from the tower */
 var ax=Q.gallery[0],ay=Q.gallery[1],A=[];for(z=0;z<3;z++){A.push(R(ax,ay,z,5,5));if(z)for(y=1;y<4;y++)for(x=1;x<4;x++)holes.push(ck(ax+x,ay+y,z));}
 stair(A[1],A[2],ax+2,ay,1,0,0);stair(A[0],A[1],ax+2,ay+4,0,1,1);
 door(S[2],A[2],[wx+2,wy,2],[ax,ay,2],'plaindoor');
 /* 5 the rill's rooms and the monolith's */
 var E1=R.apply(null,[Q.rill[0][0],Q.rill[0][1],0,Q.rill[0][2],Q.rill[0][3]]),E2=R.apply(null,[Q.rill[1][0],Q.rill[1][1],0,Q.rill[1][2],Q.rill[1][3]]),F=R(Q.end[0],Q.end[1],0,Q.end[2],Q.end[3]);
 door(A[0],E1,[14,4,0],[14,5,0],'pointed');door(E1,E2,[13,7,0],[13,8,0],'pointed');door(E2,F,[12,9,0],[11,9,0],'pointed');
 /* every other wall plain, as in THE ROOMS BETWEEN */
 rs.forEach(function(r){for(var zz=r.z;zz<r.z+r.h;zz++){for(var xx=r.x;xx<r.x+r.w;xx++)[[xx,r.y-1,xx,r.y],[xx,r.y+r.d,xx,r.y+r.d-1]].forEach(function(q){var k=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[k]==null)fin[k]='plain';});
   for(var yy=r.y;yy<r.y+r.d;yy++)[[r.x-1,yy,r.x,yy],[r.x+r.w,yy,r.x+r.w-1,yy]].forEach(function(q){var k=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[k]==null)fin[k]='plain';});}});
 m.rooms=rs;m.links=ls;m.walls=wl;m.finish=fin;m.frames=[];m.holes=holes;m.gone=holes.slice();m.nextId=id+1;
 m.floorsShow={long:LR,court:CT,tower:S,gallery:A,rill:[E1,E2],end:F};/* the rooms' ids, for the page */}
/* THE COURT, THE NEW FARMHOUSE (2026-12-02; owner: "lets fix our farm house. that is why we are have a disconnect ...
   make a better one", then of concepts/LABRYNTH_farmhouse_plans.html: "One game", a new design, "The Court"). The house
   the game itself draws and walks, step one: its shell, recipe farm. Nine cubes a side, one storey: eight rooms three by
   three round an open court three by three with no roof. The rooms are roofed and sealed (lid, nosky); the court is
   open to the sky. Your room (north-west) to the long room, out to the court, west to the wash room, east to the dairy,
   south to the kitchen, west to the gate hall; the store (north-east) and the parlour (south-west) have no door yet.
   STORY_FARM is in the building's own cubes; the furniture is the step after this.
   STEP TWO, THE NINE MOVES (2026-12-02, owner: "Yes, start them"): the front door in the gate hall's south wall onto
   the walk (a yard three by two, open to the sky, the monolith in it); the wash room's outer wall three windows the page
   makes a mirror of (index.html THE COURT, gmCt*); glass onto the court where the plan has it (the long room either side
   of its door, the dairy's north bay, the wash room's south bay, the whole of the gate hall's north wall). The doors'
   sockets, the stand, the hidden hole, the range and the dark are the page's: m.farm tells it where the house stands */
/* THE FIRST ROOM (owner, 2026-12-02: "lets add this as a first room with tutorials for how to use the ball completely ...
   make sure everyting is seemless and smooth", then "One world, no cut"): the house stands in the Story's prologue in place
   of the old first room (storyProBuilding), its front door onto the walk. The walk runs north from it, so the house was
   turned over north to south that day: the front door in the gate hall's NORTH wall, your room in the south-west.
   STORY_FARM is in the house's own cubes (its origin the north-west corner of the parlour); storyFarmPart lays it out
   anywhere: x, y the origin in the building's cubes, walk its own yard north of the front door (the Showcase row's),
   front the front door's doorway left for the building's own link (the prologue's walk), id0 the ids before it */
var STORY_FARM_NICHE=[[-1,7,0,7],[1,8,1,9],[4,8,4,9],[0,2,0,3]/* was 1,2 to 1,3: that wall is the parlour's door now (2026-12-03) */,[8,4,9,4],[6,-1,6,0]/* was 7: the kitchen's stair is against that wall (2026-12-03) */,[3,-1,3,0],[5,-1,5,0],[8,7,9,7],[-1,1,0,1]];/* the walls with a niche, as door() takes them */
var STORY_FARM={you:[0,6],long:[3,6],store:[6,6],wash:[0,3],court:[3,3],dairy:[6,3],parlour:[0,0],gate:[3,0],kitchen:[6,0],walk:[3,-2]};
function storyFarmPart(o){var Q=STORY_FARM,rs=[],ls=[],wl={},fin={},id=o.id0||0,k,X=o.x||0,Y=o.y||0,c=function(p){return[p[0]+X,p[1]+Y,p[2]];};
 function R(p,op){var r={id:++id,x:p[0]+X,y:p[1]+Y,z:0,w:3,d:3,h:1,type:'room',kind:'room',norl:1,pt:'none',pool:0,plainRoof:1/* plain ceilings and roofs: in the Story's prologue the roofs' extras (ROOFX: bay domes, roof things) came on, and a charged throw struck a dome's ring under the ceiling */,noroof:1,beams:0/* TALL ROOMS, OPEN TOPS (owner, 2026-12-03: "another floor with the sky open in each room", picked "Tall rooms, open tops"): no lid, no roof, the sky over every room (lid and nosky before) */},q;for(q in op||{})r[q]=op[q];if(r.court){delete r.lid;delete r.nosky;r.noroof=1;r.beams=0;/* no beams across its sky */}rs.push(r);return r.id;}
 function door(a,b,c1,c2){var q=bkey(c(c1),c(c2));ls.push({kind:'door',a:a,b:b,key:q});fin[q]='plaindoor';}
 var I={};for(k in Q){if(k==='walk'&&!o.walk)continue;I[k]=R(Q[k],k==='court'?{court:1,pool:1/* THE COURT AT PLAY: its floor still water */,poolR:.46/* A ROUND BASIN (owner, 2026-12-03: "the court seems to be conjessted", picked "Smaller water"): in the middle cube only, not wall to wall */}:k==='walk'?{court:1,d:2}:k==='store'?{nomark:1,shut:1}:k==='parlour'?{nomark:1}:null);}
 door(I.you,I.long,[2,7,0],[3,7,0]);door(I.long,I.court,[4,6,0],[4,5,0]);door(I.court,I.wash,[3,4,0],[2,4,0]);
 door(I.court,I.dairy,[5,4,0],[6,4,0]);door(I.long,I.store,[5,7,0],[6,7,0]);/* THE COURT AT PLAY: the store, opened by the court's four plates */door(I.dairy,I.kitchen,[7,3,0],[7,2,0]);door(I.wash,I.parlour,[1,3,0],[1,2,0]);/* THE TREE ROOM (owner, 2026-12-03, picked "Tree to the parlour"): the parlour open from the wash room, the tree of rings in it */door(I.kitchen,I.gate,[6,1,0],[5,1,0]);if(I.walk)door(I.gate,I.walk,[4,0,0],[4,-1,0]);/* the front door */
 /* TALL ROOMS, OPEN TOPS (owner, 2026-12-03, picked "Tall rooms, open tops"): every room but the court has a second storey
    over it, open to the sky. Up there a gallery a cube wide runs along the house's outside walls (FARM_GAL) and the rest is
    open down to the floor below, so each room is two storeys tall. The gallery goes round from the kitchen, where a stair
    comes up (late in the lessons, so it cannot be used to drop into a room before its door is learned), west and round
    to the long room. The dairy and the store have none (the stair's well cut the east arm off), and no way in from above */
 var U={},holes=[],gal=function(x,y){return(x===0||y===0||y===8)&&x<7;},STR=[7,0];/* the stair's cube: against the kitchen's north wall, in from its north-east corner, up west onto the gallery (the cube before the range is the range lesson's) */
 /* THE GALLERY'S RAIL (owner, 2026-12-03: "add railings along the gallery edge"): each storey up is cut into rooms, its
    gallery's and its open part's (FARM_UP: x, y, w, d in the house's cubes), and where a gallery cube meets an open one
    the wall between is a half wall: the building's own low wall, one piece with its walls, solid to the walker (a jump
    still clears it). Between two parts of one room that are both floor, or both open, no wall */
 var FARM_UP={parlour:[[0,0,1,3],[1,0,2,1],[1,1,2,2]],gate:[[3,0,3,1],[3,1,3,2]],kitchen:[[6,0,2,1],[8,0,1,1],[6,1,3,2]],wash:[[0,3,1,3],[1,3,2,3]],you:[[0,6,1,3],[1,8,2,1],[1,6,2,2]],long:[[3,8,3,1],[3,6,3,2]],dairy:[[6,3,3,3]],store:[[6,6,3,3]]},
  upAt={},upK={},fl=function(x,y,k){return k!=='store'&&(gal(x,y)||(x===STR[0]&&y===STR[1]));};
 for(k in FARM_UP)FARM_UP[k].forEach(function(p,pi){var id2=R([p[0],p[1]],{z:1,nomark:1,w:p[2],d:p[3]});if(!pi)U[k]=id2;for(var hy=p[1];hy<p[1]+p[3];hy++)for(var hx=p[0];hx<p[0]+p[2];hx++){upAt[hx+','+hy]=id2;upK[hx+','+hy]=k;if(!fl(hx,hy,k))holes.push(ck(hx+X,hy+Y,1));}});
 for(var uk in upAt){var uq=uk.split(',').map(Number);[[1,0],[0,1]].forEach(function(d){var nk=(uq[0]+d[0])+','+(uq[1]+d[1]);if(upAt[nk]==null||upAt[nk]===upAt[uk]||upK[nk]!==upK[uk])return;
  wl[bkey(c([uq[0],uq[1],1]),c([uq[0]+d[0],uq[1]+d[1],1]))]=fl(uq[0],uq[1],upK[uk])!==fl(uq[0]+d[0],uq[1]+d[1],upK[nk])?'half':'none';});}
 var UP=function(x,y){return upAt[x+','+y];};
 door(UP(2,0),UP(3,0),[2,0,1],[3,0,1]);door(UP(5,0),UP(6,0),[5,0,1],[6,0,1]);door(UP(0,2),UP(0,3),[0,2,1],[0,3,1]);door(UP(0,5),UP(0,6),[0,5,1],[0,6,1]);door(UP(2,8),UP(3,8),[2,8,1],[3,8,1]);
 ls.push({kind:'stair',a:I.kitchen,b:UP(STR[0],STR[1]),x:STR[0]+X,y:STR[1]+Y,z:0,dir:1,side:0,fixed:true});
 if(o.front)fin[bkey(c([4,-1,0]),c([4,0,0]))]='plaindoor';/* the front door, the building's own link */
 [3,4,5].forEach(function(y){wl[bkey(c([-1,y,0]),c([0,y,0]))]='window';});/* the wash room's mirror */
 [[3,6,3,5],[5,6,5,5],[5,5,6,5],[2,3,3,3],[3,3,3,2],[4,3,4,2],[5,3,5,2]].forEach(function(q){wl[bkey(c([q[0],q[1],0]),c([q[2],q[3],0]))]='window';});/* the glass onto the court */
 /* THE HOUSE'S WALLS (2026-12-03): niches (each holds a thing the page sets in it, index.html GM_CTN) and three screens
    between rooms: your room into the wash room (square cuts), the long room into the store, where the Spider sleeps
    (round cuts), the gate hall into the parlour, the room with no door (one large round opening) */
 STORY_FARM_NICHE.forEach(function(q){fin[bkey(c([q[0],q[1],0]),c([q[2],q[3],0]))]='niche';});
 [[1,5,1,6,0],[5,8,6,8,1],[2,1,3,1,2]].forEach(function(q){fin[bkey(c([q[0],q[1],0]),c([q[2],q[3],0]))]='screen'+q[4];});
 /* every other wall plain, as in THE FLOORS */
 rs.forEach(function(r){var z=r.z;for(var xx=r.x;xx<r.x+r.w;xx++)[[xx,r.y-1,xx,r.y],[xx,r.y+r.d,xx,r.y+r.d-1]].forEach(function(q){var b=bkey([q[0],q[1],z],[q[2],q[3],z]);if(fin[b]==null)fin[b]='plain';});
  for(var yy=r.y;yy<r.y+r.d;yy++)[[r.x-1,yy,r.x,yy],[r.x+r.w,yy,r.x+r.w-1,yy]].forEach(function(q){var b=bkey([q[0],q[1],z],[q[2],q[3],z]);if(fin[b]==null)fin[b]='plain';});});
 return{rooms:rs,links:ls,walls:wl,finish:fin,I:I,U:U,holes:holes,id:id};}
function storyFarm(m){var f=storyFarmPart({x:0,y:2,walk:1});m.rooms=f.rooms;m.links=f.links;m.walls=f.walls;m.finish=f.finish;m.frames=[];m.holes=f.holes.slice();m.gone=f.holes.slice();/* TALL ROOMS: no floor up there but the gallery's */m.nextId=f.id+1;
 m.farmShow=f.I;/* the rooms' ids */m.farm=1;m.farmO=[0,2];/* the page's (out.infinity.farm): the house's origin in the building */}
/* TALOS (2026-11-26, owner, of concepts/LABRYNTH_first_automata.html section 01: "BUILD THIS IN A SESSION WITH DETAILED
   TALOS"). His island, made by hand, recipe talos: one open floor n cubes a side with no wall at its rim, and in its
   middle a few plain cube houses, shut, one or two storeys high (houses: x, y, storeys). The floor is four open rooms
   round the houses with no wall between them. Everything that lives here is the page's (index.html TALOS, app/talos.js):
   the bronze walker on the rim, the bowl on each roof and the fire his look lights in it. path: the round he walks, a
   square with round corners (its middle, half its side, the corners' radius); home: how far round it he stands asleep
   (0 to 1). STORY_TALOS is in the building's own cubes and goes to the page on the window (infinity.talos) */
var STORY_TALOS={n:10,houses:[[4,4,1],[5,4,2],[5,5,1],[4,5,2]],path:{c:[5,5],h:3.75,r:1.6},home:.04};
function storyTalos(m){var Q=STORY_TALOS,N=Q.n,rs=[],ls=[],wl={},fin={},id=0,x,y,z;
 function R(x,y,z,w,d,o){var r={id:++id,x:x,y:y,z:z,w:w,d:d,h:1,type:'room',kind:'room',norl:1,pt:'none',beams:0,pool:0},k;for(k in o||{})r[k]=o[k];if(!r.lid&&!r.roof)r.noroof=1;rs.push(r);return r.id;}
 function door(a,b,c1,c2){var k=bkey(c1,c2);ls.push({kind:'door',a:a,b:b,key:k});return k;}
 /* the floor: a strip north and south of the houses, a piece west and east of them */
 var NS=R(0,0,0,N,4),SS=R(0,6,0,N,4),WS=R(0,4,0,4,2),ES=R(6,4,0,4,2);
 door(NS,WS,[1,3,0],[1,4,0]);door(NS,ES,[8,3,0],[8,4,0]);door(SS,WS,[1,6,0],[1,5,0]);door(SS,ES,[8,6,0],[8,5,0]);
 for(x=0;x<N;x++)if(x<4||x>5){wl[bkey([x,3,0],[x,4,0])]='none';wl[bkey([x,5,0],[x,6,0])]='none';}
 /* the rim: no wall on any side */
 for(x=0;x<N;x++){wl[bkey([x,-1,0],[x,0,0])]='none';wl[bkey([x,N-1,0],[x,N,0])]='none';wl[bkey([-1,x,0],[0,x,0])]='none';wl[bkey([N-1,x,0],[N,x,0])]='none';}
 /* the houses: a shut cube a storey, plain on every side */
 Q.houses.forEach(function(h){for(z=0;z<h[2];z++){R(h[0],h[1],z,1,1,{lid:1,nosky:1});
   [[h[0],h[1]-1],[h[0],h[1]+1],[h[0]-1,h[1]],[h[0]+1,h[1]]].forEach(function(q){var k=bkey([h[0],h[1],z],[q[0],q[1],z]);fin[k]='plain';});}});
 m.rooms=rs;m.links=ls;m.walls=wl;m.finish=fin;m.frames=[];m.holes=[];m.nextId=id+1;
 m.sbxLocks={marks:[]};/* no marks: the monolith is awake, and a mark of the engine's own choosing lands inside a shut house */
 m.talos={n:N,houses:Q.houses.map(function(h){return h.slice();}),path:{c:Q.path.c.slice(),h:Q.path.h,r:Q.path.r},home:Q.home};}
/* THE SCRIBE: THE READER WRITES (2026-11-24, owner: "i want to work on a new tool system. we need to be able to write
   draw out a letter or puzzle for our alpha bet ... we all need to figure out some new dynamic other ways of useing
   it. make a showcae level with all of your concepts"; built first with a stick of chalk, and the same day: "lets
   have the pyramid do the writing since it has the laser"). One building made by hand, recipe scribe, on a 15 by 15
   plot and two floors: a room for each way the Reader's beam writes, in the order you walk them (the page's rules:
   index.html THE SCRIBE, GM_SCRIBE; the strokes' own rules: app/passages/scribe.js):
     1  THE SLATE          the door is a slate with a letter ghosted on it: trace it, stud to stud, and the door sinks
     2  THE COPY           the letter is on the wall behind you, the door's slate is bare: read there, write here
     3  THE COUNT          five posts stand as a five's pips stand; the door wants the number, a tap a pip
     4  THE HIDDEN LETTER  a blank tablet: sweep the beam over it and what is under it shows; write that on the door
     5  THE CROSSING       a floor of nine pads over a basin (floor 2): a line written pad to pad is a bridge, and
                           the far wall's letter is the way across. A fall is only a fall into the basin: the stair
                           is beside it
     6  THE FOLLOWER       a floor of studs, a small machine on one, a plate on another: it walks the line you write
     7  THE WORD           four slates and a door: the four you wrote on the way, from memory
     8  THE BARE WALL      the monolith's room: a slate that says back what is written on it, and walls to write on
   The Corridors letters are 5 modules square and here a module is, in turn, a hand's width, a door's, and a cube and a
   half: the crossing is the letter at the size of the building (pads on the nine nodes, bridges the corridors).
   STORY_SCRIBE is in the building's own cubes. doors: a (the side you come from) and b, and what its slate wants (ghost:
   shown faint, to be traced), or plate (the Follower's plate opens it) or word (the four tablets do). A tablet or a
   panel: the cube it is in and n, the way its wall faces. cross: the nine pads' first cube, floor and spacing. fol: the
   studs' first cube (5 by 5, a cube apart), the machine's stud, the plate's, and the studs where blocks stand */
var STORY_SCRIBE={start:[0,1,0],goal:[13,12,0],
 doors:[{a:[3,1,0],b:[4,1,0],ch:'O',ghost:1},{a:[7,1,0],b:[8,1,0],ch:'P'},{a:[9,2,0],b:[9,3,0],ch:'5'},{a:[8,5,0],b:[8,6,0],ch:'E'},
  {a:[5,12,0],b:[6,12,0],plate:1},{a:[10,12,0],b:[11,12,0],word:1}],
 model:{c:[4,2,0],n:[1,0],ch:'P'},posts:[[10.2,.8],[11.8,.8],[11,1.5],[10.2,2.2],[11.8,2.2]],
 rub:{c:[12,4,0],n:[-1,0],text:'E',cols:21,at:11},
 cross:{x:1,y:3,z:1,s:3/* pad to pad, in cubes: a gap of two, which no jump clears (a running jump is 1.2) */,ch:'N',show:{c:[1,6,1],n:[1,0]}},
 fol:{x:1,y:10,home:[0,4],plate:[4,4],no:[[1,3],[1,4],[3,2],[3,3]]},
 word:{n:[-1,0],tabs:[{c:[10,14,0],ch:'O'},{c:[10,13,0],ch:'P'},{c:[10,11,0],ch:'E'},{c:[10,10,0],ch:'N'}]},
 free:{c:[12,10,0],n:[0,1]}};
function storyScribe(m){var Q=STORY_SCRIBE,rs=[],ls=[],wl={},fin={},holes=[],id=0,x,y;
 function R(x,y,z,w,d,o){var r={id:++id,x:x,y:y,z:z,w:w,d:d,h:1,type:'room',kind:'room',norl:1,pt:'none',beams:0,pool:0/* no still court: what the page draws on a floor would not be in its water */},k;for(k in o||{})r[k]=o[k];if(!r.lid&&!r.roof)r.noroof=1;rs.push(r);return r.id;}
 function door(a,b,c1,c2,f){var k=bkey(c1,c2);ls.push({kind:'door',a:a,b:b,key:k});fin[k]=f||'plaindoor';return k;}
 function stair(a,b,x,y,z,dir,side){ls.push({kind:'stair',a:a,b:b,x:x,y:y,z:z,dir:dir,side:side,fixed:true});}
 /* the ground floor: 1 to 4 along the north side and down, the basin and its stair hall, 6 to 8 along the south side */
 var CX=Q.cross,R1=R(0,0,0,4,3),R2=R(4,0,0,4,3),R3=R(8,0,0,5,3),R4=R(8,3,0,5,3),SH=R(8,6,0,2,4),BA=R(1,3,0,7,7),SF=R(0,9,0,1,1),R6=R(0,10,0,6,5),R7=R(6,10,0,5,5),MR=R(11,10,0,4,5),
 /* floor 2: the landing over the stair hall, the crossing over the basin, the gallery down its far side to the stair's head */
  L1=R(8,6,1,2,4),CR=R(1,3,1,7,7),L2=R(0,3,1,1,7),D=Q.doors,by=[[R1,R2],[R2,R3],[R3,R4],[R4,SH],[R6,R7],[R7,MR]];
 D.forEach(function(q,i){door(by[i][0],by[i][1],q.a,q.b);});
 door(BA,SH,[7,8,0],[8,8,0]);door(SF,R6,[0,9,0],[0,10,0]);door(L1,CR,[8,9,1],[7,9,1]);door(CR,L2,[1,3,1],[0,3,1]);
 stair(SH,L1,9,8,0,3,0);stair(SF,L2,0,9,0,3,0);
 /* the crossing: a floor on the nine nodes only (the corridors between are the page's bridges) */
 for(y=0;y<=2*CX.s;y++)for(x=0;x<=2*CX.s;x++)if(x%CX.s||y%CX.s)holes.push(ck(CX.x+x,CX.y+y,CX.z));
 /* the landing looks into the crossing through three windows */
 wl[bkey([7,6,1],[8,6,1])]='window';wl[bkey([7,7,1],[8,7,1])]='window';wl[bkey([7,8,1],[8,8,1])]='window';
 /* every other wall plain, as in THE ROOMS BETWEEN */
 rs.forEach(function(r){for(var zz=r.z;zz<r.z+r.h;zz++){for(var xx=r.x;xx<r.x+r.w;xx++)[[xx,r.y-1,xx,r.y],[xx,r.y+r.d,xx,r.y+r.d-1]].forEach(function(q){var k=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[k]==null)fin[k]='plain';});
   for(var yy=r.y;yy<r.y+r.d;yy++)[[r.x-1,yy,r.x,yy],[r.x+r.w,yy,r.x+r.w-1,yy]].forEach(function(q){var k=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[k]==null)fin[k]='plain';});}});
 m.rooms=rs;m.links=ls;m.walls=wl;m.finish=fin;m.frames=[];m.holes=holes;m.gone=holes.slice();m.nextId=id+1;
 m.sbxLocks={marks:[]};/* no marks: the monolith is awake, the doors are the level */
 m.scribe={slate:R1,copy:R2,count:R3,rub:R4,hall:SH,basin:BA,foot:SF,fol:R6,word:R7,end:MR,landing:L1,cross:CR,gallery:L2};/* the rooms' ids, for the page */}
/* THE WRITTEN WALLS (2026-11-23, owner: "lets visualize this. i think it should be in the showcase ... a still mechanism
   that translates into subtiles below ... have a pad before each so the still can be turned on like our tiny mazes").
   One building made by hand, recipe words: the forty passages of app/passages/passages.js, one for each level of the
   Story, cut through the walls in the Corridors script, and the House's last. Plot 15 by 15, two floors of five
   galleries 3 cubes wide, walked back and forth (a serpentine): the ground floor levels 1 to 20, the floor over it 21
   to 40, back toward where you started, and the House's wall by the monolith at the end. Each wall is a bay of 3
   cubes on a gallery's north side (the side you face), its pad on the floor 2.5 cubes before it. The first bay of all
   is the tutorial, and you start on its pad. The page cuts the letters and reads them (index.html THE WRITTEN WALLS).
   STORY_WORDS is in the building's own cubes */
var STORY_WORDS={n:5,w:15,d:3,stair:[13,13,0,0],goal:[0,2,1],
 /* the bays of each gallery in the order they are read: [floor, gallery, the bays' first x] */
 bays:[[0,0,[0,3,6,9,12]],[0,1,[11,8,5,2]],[0,2,[1,4,7,10]],[0,3,[11,8,5,2]],[0,4,[1,4,7,10]],
  [1,4,[11,8,5,2]],[1,3,[1,4,7,10]],[1,2,[11,8,5,2]],[1,1,[1,4,7,10]],[1,0,[12,9,6,3,0]]],
 /* the doorway between gallery k and k+1 on each floor, by its x */
 doors:[[14,0,14,0],[0,14,0,14]]};
/* THE POINTS OF WISDOM (2026-11-23, owner: "LEST CUT THESE UP AND TIE THE TO THERE WALLS INT SHOWCASE", then "Own Showcase
   row"): the same galleries, a wall for each of the 47 points of app/passages/points.js, each read by the Reader in the
   owner's own take (app/passages/voice/points_voice.js). One region a gallery, in the Story's order: the crossing (0) alone
   in the first gallery where you start, regions I to IV (1 to 24) on the ground floor, V to VIII (25 to 45) up the stair,
   and the House (46) alone in the last gallery, by the monolith. at: [floor, gallery, the sayings' middles along x in the
   order they are read]; a saying is .8 square (index.html GM_WORDS.wis.sq), so a wall is the 2 cubes round its middle.
   The upper floor's doorways are the ground floor's (not the written walls'), so the walk is one serpentine with no way back */
var STORY_WISDOM={n:5,w:15,d:3,stair:STORY_WORDS.stair,goal:[0,2,1],
 at:[[0,0,[7.5]],[0,1,[13,11,9,7,5,3]],[0,2,[2,4,6,8,10,12]],[0,3,[13,11,9,7,5,3]],[0,4,[2,4,6,8,10,12]],
  [1,4,[11.5,9.6,7.7,5.8,3.9,2]],[1,3,[2,4.5,7,9.5,12]],[1,2,[13,10.5,8,5.5,3]],[1,1,[2,4.5,7,9.5,12]],[1,0,[7.5]]],
 doors:[[14,0,14,0],[14,0,14,0]]};
function storyWords(m,QQ){var Q=QQ||STORY_WORDS,rs=[],ls=[],wl={},fin={},holes=[],id=0,z,k,G=[[],[]];
 function R(x,y,z,w,d,o){var r={id:++id,x:x,y:y,z:z,w:w,d:d,h:1,type:'room',kind:'room',norl:1,pt:'none',pool:0},q;for(q in o||{})r[q]=o[q];if(!r.lid&&!r.roof)r.noroof=1;rs.push(r);return r.id;}
 function door(a,b,c1,c2,f){var key=bkey(c1,c2);ls.push({kind:'door',a:a,b:b,key:key});if(f)fin[key]=f;return key;}
 for(z=0;z<2;z++)for(k=0;k<Q.n;k++)G[z].push(R(0,k*Q.d,z,Q.w,Q.d,{beams:0}));
 for(z=0;z<2;z++)for(k=0;k<Q.n-1;k++){var dx=Q.doors[z][k];door(G[z][k],G[z][k+1],[dx,k*Q.d+Q.d-1,z],[dx,(k+1)*Q.d,z],'pointed');}
 var S=Q.stair;ls.push({kind:'stair',a:G[0][Q.n-1],b:G[1][Q.n-1],x:S[0],y:S[1],z:S[2],dir:S[3],side:0,fixed:true});
 /* THE WORD CUBE BY THE STAIR (2026-11-23): a bay's cube (.9 wide, against its wall, index.html GM_CUBE) keeps .35 clear of
    the stair's cube on either floor it joins (the upper floor's well and its rail); it and its pad move along the bay,
    never nearer its ends than .55. Level 21's bay, upper floor, was .05 from the well's corner */
 function padX(x0,y0,z){var x=x0+1.5,G=.35,h=.45;if((z===S[2]||z===S[2]+1)&&S[1]<y0+1.5&&S[1]+1>y0-.5){
  if(S[0]>=x&&S[0]-(x+h)<G)x=Math.max(x0+.55,S[0]-G-h);else if(S[0]+1<=x&&x-h-(S[0]+1)<G)x=Math.min(x0+2.45,S[0]+1+G+h);}return x;}
 /* every wall plain: the letters are the only thing on them */
 rs.forEach(function(r){for(var zz=r.z;zz<r.z+r.h;zz++){for(var xx=r.x;xx<r.x+r.w;xx++)[[xx,r.y-1,xx,r.y],[xx,r.y+r.d,xx,r.y+r.d-1]].forEach(function(q){var key=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[key]==null)fin[key]='plain';});
   for(var yy=r.y;yy<r.y+r.d;yy++)[[r.x-1,yy,r.x,yy],[r.x+r.w,yy,r.x+r.w-1,yy]].forEach(function(q){var key=bkey([q[0],q[1],zz],[q[2],q[3],zz]);if(fin[key]==null)fin[key]='plain';});}});
 /* the walls, in reading order: the tutorial (id 0), the forty levels (ids 1 to 40), the House (41) last */
 var walls=[],n=0;if(Q.at)Q.at.forEach(function(b){var y0=b[1]*Q.d;b[2].forEach(function(cx){walls.push({pid:n/* the point's id */,z:b[0],x0:cx-1,x1:cx+1,y:y0,pad:[cx,y0+2,b[0]]});n++;});});/* THE POINTS OF WISDOM */
 else Q.bays.forEach(function(b){var y0=b[1]*Q.d;b[2].forEach(function(x0){
  walls.push({pid:n/* 0 the tutorial, 1 to 40 the levels, 41 the House */,z:b[0],x0:x0,x1:x0+3,y:y0,pad:[padX(x0,y0,b[0]),y0+2,b[0]]/* THE WORD CUBE (index.html GM_CUBE): 2 cubes before its wall (was 2.5), so the cube against the wall, its letters on its front, is a little more than a cube from your eye. The cube stands where its pad is along the bay (padX) */});n++;});});
 m.rooms=rs;m.links=ls;m.walls=wl;m.finish=fin;m.frames=[];m.holes=holes;m.gone=holes.slice();m.nextId=id+1;
 m.words={walls:walls,galleries:G,points:Q.at?1:0};/* for the page */}
/* THE READER'S POINTS (2026-11-24; index.html GM_READ, concepts/LABRYNTH_pyramid_translator.md). STORY_POINTS: by story
   level, the point of app/passages/points.js cut in that building (level 2: point 2, where the Reader is given). The wall
   is one the recipe's building already has, found here so it can be kept PLAIN (finish 'plain': no screen, maze or piece
   is cut in it, so the saying never lies over an ornament): the north wall of a room (the page reads it facing -y, as the
   Showcase's), a whole wall (not open, no window or door) with whole walls on each side of it in the room, the room at
   least 3 deep before it with no flight or ladder there, in the room's own storey. Best: a room with one way in, not the
   monolith's, upstairs, the wall's middle. m.point = {id, x, y, z}: the wall's cube x, the wall's line y, the storey */
/* EVERY LEVEL (2026-11-24, owner: "Yes, place them"): each level takes the point points.js's draft gave it (its `level`),
   so the saying still sits where its words fit the place. Level 6: its draft point, 7, is 5,8's found point, so it takes
   point 47 (owner, the same day: "give level 6 one"), Matthew 7:7, in Story only */
var STORY_POINTS={1:1,2:2,3:3,4:4,5:5,6:47,7:8,8:9,9:10,10:11,11:13,12:14,13:15,14:16,15:17,16:19,17:20,18:21,19:22,20:23,
 21:25,22:26,23:27,24:28,25:29,26:31,27:32,28:33,29:34,30:35,31:36,32:37,33:38,34:39,35:40,36:41,37:42,38:43,39:44,40:45};
/* STORY_POINTS_AT: by world and cell, for a building with no level number (a side building, n 0). 5,8 "Something to find"
   (2026-11-23, owner: "WE WILL SEE OUR FIRST STORY WALL REVEAL HERE. ITS A COLLECTION OUR PLAYER WILL GET"): point 7,
   Merikare's "Their words endure in writing. Open, read, and copy their wisdom.", the first of the collection (index.html
   gmGot): its door is opened with the Reader's laser, the wall read, the saying kept. The cell's recipe is not touched */
/* and (2026-11-24) the draft's other side buildings: the five views (rests) and the Tower (the House), found points too */
var STORY_POINTS_AT={'story-1':{'5,8':7,'2,7':6,'0,5':12,'1,1':18,'5,0':24,'7,2':30,'4,4':46}};
function storyPointAt(c,T){var D=typeof STORY_DATA!=='undefined'&&STORY_DATA&&STORY_DATA.worlds,s,k;if(!D)return null;for(s in D){var A=(T||STORY_POINTS_AT)[s],W=D[s].cells;if(!A||!W)continue;for(k in A)if(W[k]===c)return A[k];}return null;}
/* STORY_POINTS_MORE: by story level, points cut there besides its own, each in a room of its own (m.points). Level 1:
   point 0, the crossing's (2026-11-24, owner, asked where once the prologue's rooms would not do: "Level 1, another room") */
var STORY_POINTS_MORE={1:[0]};
function storyPoint(m){var c=m.story,id=c&&c.n?STORY_POINTS[c.n]:null,got=0;if(id==null&&c){id=storyPointAt(c);got=id!=null?1:0;/* a found point: one of the collection (index.html gmGot) */}if(id==null||!m.rooms)return;
 if(m.tower&&m.tower.say){storyTowerPoints(m,id);return;}/* THE TOWER'S SAYINGS: placed by hand */
 var ids=[id].concat(c&&c.n&&STORY_POINTS_MORE[c.n]||[]),used={};m.points=[];
 ids.forEach(function(pid){storyPointOne(m,pid,got,used);});
 if(m.points.length)m.point=m.points[0];else delete m.points;}
function storyPointOne(m,id,got,used){var G=infinityGoal(m),ls=m.links||[],WL=m.walls||{},best=null;
 var dk={};ls.forEach(function(l){if(l.key)dk[l.key]=1;});
 var solid=function(x,y,z){var k=bkey([x,y-1,z],[x,y,z]);return !dk[k]&&WL[k]==null&&!(m.finish&&m.finish[k]&&m.finish[k]!=='plain');};
 m.rooms.forEach(function(r){if(used[r.id]||r.type!=='room'||r.kind==='void'||r.well||r.d<2||r.w<1)return;var z=r.z,nl=ls.filter(function(l){return l.a===r.id||l.b===r.id;}).length,
   D4=[[1,0],[0,1],[-1,0],[0,-1]],fc=[];/* the cubes of every flight or ladder leaving this storey or arriving on it: its foot cube on along its way, a cube back to four on */
  ls.forEach(function(l){if((l.kind!=='stair'&&l.kind!=='ladder')||l.x==null||(l.z!==z&&l.z+1!==z))return;var d=D4[(l.dir|0)&3];for(var t=-1;t<=4;t++)fc.push([l.x+d[0]*t,l.y+d[1]*t]);});
  for(var x=r.x;x<r.x+r.w;x++){if(!solid(x,r.y,z))continue;var sl=x>r.x&&!solid(x-1,r.y,z),sr=x<r.x+r.w-1&&!solid(x+1,r.y,z);if(sl&&sr)continue;
   if(fc.some(function(q){return q[0]===x&&q[1]>=r.y&&q[1]<r.y+3;}))continue;/* never a flight under the pad */
   var near=fc.some(function(q){return Math.abs(q[0]-x)<=1&&q[1]>=r.y&&q[1]<r.y+4;}),
    relax=(r.d<3?1:0)+(sl?1:0)+(sr?1:0)+(near?1:0)/* THE SECOND CHOICE (2026-11-24, every level given its point): a room 2 deep (the pad nearer, PT_PAD_NEAR), a doorway or opening in the bay beside it, a flight in the next column. Only where a building has no wall that keeps all the rules: they score past any end bay */;
   var sc=(nl<=1?0:6+2*nl)+(G&&G.id===r.id?500:0)/* NOT THE MONOLITH'S ROOM (2026-11-24, every level given its point): its walls are where the monolith is first seen through (sighttest: levels 8 and 20 saw it at 88% and 81% of the way, not 54% and 41%), so only when no other room has a wall. It was 8 */+(z>=1?0:3)+Math.abs(x+.5-(r.x+r.w/2))*.5
    +(x===r.x||x===r.x+r.w-1?40:0)/* NOT IN A CORNER (owner, 2026-11-24, level 2's pad half a cube from the side wall: "MAKE SURE OUR PADS AREN'T PLACED WEIRD"): a room's end cube puts the pad against its side wall, so only when no room has a middle one */
    +(relax?200+10*relax:0);
   if(!best||sc<best.sc)best={sc:sc,x:x,y:r.y,z:z,r:r};}});
 if(!best)return;m.finish=m.finish||{};for(var dx=-1;dx<=1;dx++){var bx=best.x+dx;if(bx>=best.r.x&&bx<best.r.x+best.r.w)m.finish[bkey([bx,best.y-1,best.z],[bx,best.y,best.z])]='plain';}/* the wall and its neighbours in the room: quiet */
 /* and the side walls beside it (owner, 2026-11-24: "REMOVE THE MAZE CUT OUT ON WALL"): no ornament near a point's writing.
    ONLY WHERE A WALL IS (owner, the same day, of level 1's room crossed by tall slabs: "just remove this"): a line between
    two cubes of the one room is no wall, and a finish there stood up as a wall the walker does not know */
 var occ=buildOcc(m.rooms),side=function(xa,sy){var ra=occ.get(ck(xa,sy,best.z)),rb=occ.get(ck(xa+1,sy,best.z)),k=bkey([xa,sy,best.z],[xa+1,sy,best.z]);if(ra!==rb&&!dk[k]&&WL[k]==null)m.finish[k]='plain';};
 for(var sy=best.y;sy<best.y+2;sy++)for(var sx=-1;sx<=1;sx++)side(best.x+sx,sy);
 var pt={id:id,x:best.x,y:best.y,z:best.z};if(got)pt.got=1;used[best.r.id]=1;m.points.push(pt);
 if(best.r.pool==null)best.r.pool=0;/* NOR A STILL COURT (2026-11-25, owner: "fix level 9's missing saying"): level 9's saying room (2,4, upstairs) was picked as the building's still court, its floor water .03 down, and the page, which wants a whole floor under the pad, dropped the point: the level had no saying. On a ground floor the same water passed that check by rounding and the pad stood in it. What the page draws on a floor would not be in the water (as THE WRITTEN WALLS' rooms say) */
 if(best.r.pt==null)best.r.pt='none';/* A SAYING'S ROOM TAKES NO ROOM TYPE (owner, 2026-11-24, of level 1's hedge maze court round point 1's pad: "just
    remove this ... move shit around if you have to"): no hedges, pool or columns where its pad stands (app/pieces/rooms.js) */
 /* px: the pad's middle along the wall (index.html gmReadStory). Under its saying, but kept PT_PAD_CLEAR off the room's side
    walls (level 2's saying is on the room's end bay, a stair up the other side: its pad stood half a cube from the wall),
    sliding toward the room's middle at most PT_PAD_SLIDE off the saying's middle */
 var p0=best.x+.5,R0=best.r,px=p0;if(R0.w>=2*PT_PAD_CLEAR)px=Math.max(R0.x+PT_PAD_CLEAR,Math.min(R0.x+R0.w-PT_PAD_CLEAR,p0));px=Math.max(p0-PT_PAD_SLIDE,Math.min(p0+PT_PAD_SLIDE,px));
 if(Math.abs(px-p0)>1e-6)pt.px=+px.toFixed(3);
 if(R0.d<3)pt.pd=PT_PAD_NEAR;/* pd: the pad's way out from the wall, where it is not index.html's GM_READ.pad */}
var PT_PAD_CLEAR=.85,PT_PAD_SLIDE=.4,PT_PAD_NEAR=1.2;
/* THE END ROOM (2026-11-18, owner: "a room like the first room has a regular door. it has a model on it of our complete
   labyrinth modeled out in miniature"; then: a rest, not an end; walk round it on foot; the door itself takes you in;
   "another door should be there. you walk down a hall to another door. you are back in the first room"). One room is
   added by hand to the building the recipe makes (story.js is not touched): on floor z, the cubes room [x, y, w, d], hung
   off the building's south face, with a doorway from the cube from into the cube door (the room's cube on the doorway's
   south side). The run draws it as THE ROOM draws the first room (window: infinity.fin; index.html, THE END ROOM).
   It stands only where the building has nothing in those cubes and the cube from is one of its rooms: otherwise nothing
   is added (storytest 17 says so) */
/* Retired 2026-11-23 with THE TOWER (owner: "the first room has the scale model of the game. on a table"): the House is
   three round drums now and the end room's cubes are inside the top one; its table and model go to the first room at
   the top of the mast (concepts/LABRYNTH_babel_tower.md, not built yet). Was {'story-1':{cell:[4,4],z:11,from:[2,8],
   door:[2,9],room:[0,9,6,4]}} */
var STORY_FIN={};
function storyFin(m,seed){var F=STORY_FIN[seed],z=F&&F.z,R=F&&F.room,a,id=0,q;if(!F||m.fin)return;
 for(q=0;q<m.rooms.length;q++){a=m.rooms[q];if(a.z<=z&&z<a.z+(a.h||1)&&a.x<R[0]+R[2]&&R[0]<a.x+a.w&&a.y<R[1]+R[3]&&R[1]<a.y+a.d)return;/* the cubes are taken */
  if(a.z===z&&F.from[0]>=a.x&&F.from[0]<a.x+a.w&&F.from[1]>=a.y&&F.from[1]<a.y+a.d&&a.kind!=='void')id=a.id;}
 if(!id)return;var nid=m.nextId||m.rooms.reduce(function(s,r){return Math.max(s,r.id+1);},1);
 m.rooms.push({id:nid,x:R[0],y:R[1],z:z,w:R[2],d:R[3],h:1,type:'room',fin:1});m.nextId=nid+1;
 m.links.push({kind:'door',a:id,b:nid,key:bkey([F.from[0],F.from[1],z],[F.door[0],F.door[1],z])});
 if(m.walls)for(q=R[0];q<R[0]+R[2];q++)delete m.walls['Y:'+q+','+R[1]+','+z];/* the face it hangs on: no window or open side there now, a plain wall but for the doorway */
 m.fin={door:[F.door[0],F.door[1],z],wallY:F.door[1],room:[R[0],R[1],R[0]+R[2],R[1]+R[3]],id:nid};}
function infinityBuilding(seed,i,j,profile,k,nokeep){k=k|0;var K=seed+'|'+profile+'|'+infKey(i,j,k),m=INF_KEPT.get(K);if(m)return m;
 var SW=!k&&storyWorld(seed),SC=SW&&(SW.cells[i+','+j]||storyPro(seed,i,j));if(SC){m=SC.pro?storyProBuilding(SC,seed):storyBuilding(SC);if(STORY_LONG[seed]===i+','+j)storyLong(m);if(STORY_FIN[seed]&&STORY_FIN[seed].cell[0]===i&&STORY_FIN[seed].cell[1]===j)storyFin(m,seed);/* THE END ROOM */if(infLat(seed)){m.cellSz=infSz(seed,i,j);m.cellAt=[seed,i,j,K];}/* THE ELASTIC GRID: the size of its column and row (infinityPlace), before the sandbox tries its layer on it */if(STORY_EDIT)STORY_EDIT(m,seed,i,j);/* THE SANDBOX, PLAYED (app/sandbox_apply.js) *//* THE LONG CORRIDOR: this side building is made by hand */INF_KEPT.set(K,m);return m;}
 var CR=makeRng(String(seed)+'::cell'+infKey(i,j,k)),n=CR.i(0,9999),st=journeySettings(seed,n,profile);st.seed=String(seed)+'/'+infKey(i,j,k);infinityEraArch(st,seed,i,j,k);
 /* EVERY BUILDING ITS OWN (owner, 2026-11-15: "needs a bit more variation in the levels ... more random"). A journey's
    world leans one way (size, height, three of four families) and every building of it follows. On the grid each
    building draws its own from its cell's stream: any family of the profile, a grid from INF_VARY.small under the
    profile's smallest up to the cell, two floors up to one more than the profile's most, a plan shape (INF_VARY.plans:
    half are square), and its own variation, loops and density. The profile's room cap still holds (journeyBuilding) */
 var P=JOURNEY[profile]||JOURNEY.accessible,g0=Math.max(INF_VARY.grid,P.grid[0]-INF_VARY.small),g1=Math.min(P.grid[1],INF_CELL),l1=P.levels[1]+INF_VARY.taller,u=[CR.f(),CR.f(),CR.f(),CR.f(),CR.f(),CR.f(),CR.f()];
 if(INF_RULES>1){st.mode=P.modes[Math.floor(u[0]*P.modes.length)%P.modes.length];st.grid=g0+Math.floor(u[1]*(g1-g0+1))%(g1-g0+1);st.levels=2+Math.floor(u[2]*(l1-1))%(l1-1);
 st.footprint=INF_VARY.plans[Math.floor(u[3]*INF_VARY.plans.length)%INF_VARY.plans.length];
 st.variation=clampF((P.set.variation==null?DEFAULTS.variation:P.set.variation)+(u[4]-.5)*.7,0,1);st.conn=clampF((P.set.conn==null?DEFAULTS.conn:P.set.conn)+(u[5]-.5)*.4,0,1);st.density=clampF(DEFAULTS.density+(u[6]-.5)*.4,.3,.8);}
 var BC=null;if(INF_BIG&&INF_BIG.grid){var GB=INF_BIG,gn=GB.grid[1]-GB.grid[0]+1,ln=GB.levels[1]-GB.levels[0]+1;st.grid=GB.grid[0]+Math.floor(u[1]*gn)%gn;st.levels=GB.levels[0]+Math.floor(u[2]*ln)%ln;BC={rooms:GB.rooms,gmin:GB.grid[0]};}if(INF_RULES>2&&INF_LIM.on&&st.arch)st.arch.hypo=Math.max(+st.arch.hypo||0,INF_LIM.hypo);/* LARGER BUILDINGS: the same draws, 13 to 16 cubes and 5 or 6 floors; THE ROOMS BETWEEN, IN ENDLESS: more halls of columns */
 st.grid=Math.min(st.grid,INF_CELL);m=journeyBuilding(seed,n,profile,st,INF_CELL,BC);if(INF_RULES>2)infLiminal(m,String(seed)+'/'+infKey(i,j,k),st.era);
 if(nokeep)return m;/* THE FAR WORLD: a building only looked at from afar (infinityMass) is not kept */if(INF_KEPT.size>600)INF_KEPT.clear();INF_KEPT.set(K,m);return m;}
/* THE ROOMS BETWEEN, IN ENDLESS (owner, 2026-11-23: "lets have more of the liminals spaces ... we have new arch elements
   so lets be visual in tune and creative while building these"). Rules 3 only (LARGER BUILDINGS). A pass over the
   building the generator made that only ever adds (a doorway, a closet, an opening in a floor) and never takes a way
   away, so the plan's routes stand (the solver and the walker test check it all the same). Three of the rooms of
   Showcase row 20, as a generated building can hold them:
   - THE ENFILADE: the longest row of rooms on one floor (INF_LIM.enf.rooms or more along one line) gets a doorway in
     every wall the line crosses, all of one door piece of the building's era (INF_LIM.doors), so you see down the whole
     row; its rooms are made alike: the same beams, no room piece, no relief, plain walls (nothing seeded dresses one and
     not the next).
   - THE CORRIDOR OF DOORS: the longest corridor one cube wide gets a closet (1 by 1, roofed, plain) behind a plain door at
     every other cube of each side where there is nothing, inside the building's bounds and over a floor.
   - THE WELL: a room 3 by 3 or more with a room over it (and another over that) loses the floor over its middle, the
     part inside the upper room's walls by a cube, so the rooms above are galleries round an open court as the atrium's
     are (model.holes and model.gone). Never over a stair, ladder, pad or opening, and what is left of each gallery joins up.
   And the hypostyle hall is asked for more (INF_LIM.hypo in a hundred of the rooms it fits; infinityBuilding).
   m.limGen: the rooms of each, by id. INF_LIM.on false: the buildings as the generator made them */
var INF_LIM={on:true,enf:{rooms:3,p:.85,most:2},cor:{len:4,p:.8,least:3},well:{least:4,most:2,up:3},hypo:45,
 doors:{early:['plaindoor','rounddoor'],middle:['arch','rounddoor'],late:['pointed','horse','cusp','ogee']}};
function infLiminal(m,key,era){if(!INF_LIM.on||!m||!m.rooms)return m;var T=INF_LIM,R=makeRng(String(key)+'::lim'),occ=new Map(),busy=journeyBusy(m),dk=new Set(),used=new Set(),
  rooms=m.rooms.filter(function(r){return r.kind!=='void'&&r.type!=='bridge'&&!r.gone;}),fin=m.finish||(m.finish={}),walls=m.walls||(m.walls={}),nid=m.nextId||1,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,zt=0,out={enf:[],cor:[],well:[]};
 rooms.forEach(function(r){for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)occ.set(ck(x,y,z),r);x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w-1);y1=Math.max(y1,r.y+r.d-1);zt=Math.max(zt,r.z+r.h);});
 m.links.forEach(function(l){if(l.kind==='door')dk.add(l.key);});
 var at=function(x,y,z){return occ.get(ck(x,y,z))||null;},
  plainAll=function(r){var z,pl=function(q){var k=bkey([q[0],q[1],z],[q[2],q[3],z]);if(fin[k]==null&&!dk.has(k))fin[k]='plain';};
   for(z=r.z;z<r.z+r.h;z++){for(var x=r.x;x<r.x+r.w;x++){pl([x,r.y-1,x,r.y]);pl([x,r.y+r.d,x,r.y+r.d-1]);}for(var y=r.y;y<r.y+r.d;y++){pl([r.x-1,y,r.x,y]);pl([r.x+r.w,y,r.x+r.w-1,y]);}}},
  door=function(a,b,c1,c2,f){var k=bkey(c1,c2);if(!dk.has(k)){m.links.push({kind:'door',a:a.id,b:b.id,key:k});dk.add(k);}if(walls[k]!=='none')delete walls[k];if(f)fin[k]=f;return k;},
  DP=T.doors[era]||T.doors.late,dp=DP[Math.floor(R.f()*DP.length)%DP.length];
 /* THE ENFILADE: every run of rooms along a line, on their own floor, through no stair, ladder, pad or opening */
 if(R.f()<T.enf.p){var ch=[];
  [0,1].forEach(function(ax){for(var z=0;z<zt;z++)for(var c=ax?x0:y0;c<=(ax?x1:y1);c++){var run=[],last=null,brk=function(){if(run.length>=T.enf.rooms)ch.push({ax:ax,z:z,c:c,rs:run,k:R.f()});run=[];last=null;};
    for(var t=ax?y0:x0;t<=(ax?y1:x1)+1;t++){var x=ax?c:t,y=ax?t:c,r=at(x,y,z);
     if(!r||r.z!==z||busy.has(ck(x,y,z))){brk();continue;}if(r!==last){run.push({r:r,t:t});last=r;}}brk();}});
  ch.sort(function(p,q){return q.rs.length-p.rs.length||p.k-q.k;});
  for(var e=0;e<ch.length&&out.enf.length<T.enf.most;e++){var H=ch[e];if(H.rs.some(function(q){return used.has(q.r);}))continue;
   H.rs.forEach(function(q,qi){if(qi){var a=H.ax?[H.c,q.t-1,H.z]:[q.t-1,H.c,H.z],b=H.ax?[H.c,q.t,H.z]:[q.t,H.c,H.z];door(H.rs[qi-1].r,q.r,a,b,dp);}});
   H.rs.forEach(function(q){var r=q.r;r.beams=1;r.pt='none';r.norl=1;plainAll(r);used.add(r);});out.enf.push(H.rs.map(function(q){return q.r.id;}));}}
 /* THE CORRIDOR OF DOORS */
 if(R.f()<T.cor.p){var cs=rooms.filter(function(r){return r.h===1&&Math.min(r.w,r.d)===1&&Math.max(r.w,r.d)>=T.cor.len&&!used.has(r);}).sort(function(a,b){return Math.max(b.w,b.d)-Math.max(a.w,a.d)||a.id-b.id;});
  for(var ci=0;ci<cs.length;ci++){var C0=cs[ci],ay=C0.w===1,L=Math.max(C0.w,C0.d),adds=[];
   for(var t=R.f()<.5?0:1;t<L;t+=2){var x=ay?C0.x:C0.x+t,y=ay?C0.y+t:C0.y,z=C0.z;if(busy.has(ck(x,y,z)))continue;
    [-1,1].forEach(function(s){var qx=ay?x+s:x,qy=ay?y:y+s,k=bkey([x,y,z],[qx,qy,z]);
     if(qx<x0||qx>x1||qy<y0||qy>y1||at(qx,qy,z)||dk.has(k)||busy.has(ck(qx,qy,z)))return;if(z>0&&!at(qx,qy,z-1))return;/* over a floor */adds.push([x,y,qx,qy]);});}
   if(adds.length<T.cor.least)continue;
   adds.forEach(function(a){var cl={id:nid++,x:a[2],y:a[3],z:C0.z,w:1,d:1,h:1,type:'room',lid:1,nosky:1,norl:1,pt:'none',closet:1};m.rooms.push(cl);occ.set(ck(a[2],a[3],C0.z),cl);door(C0,cl,[a[0],a[1],C0.z],[a[2],a[3],C0.z],'plaindoor');});
   adds.forEach(function(a){plainAll(at(a[2],a[3],C0.z));});C0.pt='none';C0.norl=1;plainAll(C0);used.add(C0);out.cor.push(C0.id);break;}}
 /* THE WELL */
 rooms.slice().sort(function(a,b){return b.w*b.d-a.w*a.d||a.id-b.id;}).forEach(function(A){if(out.well.length>=T.well.most||A.w<3||A.d<3)return;
  var z=A.z+A.h,B=at(A.x+1,A.y+1,z),O=null,lv=[],cut=[];if(!B||B.z!==z||B.h!==1)return;
  O=[Math.max(A.x,B.x+1),Math.max(A.y,B.y+1),Math.min(A.x+A.w-1,B.x+B.w-2),Math.min(A.y+A.d-1,B.y+B.d-2)];
  if(O[2]<O[0]||O[3]<O[1]||(O[2]-O[0]+1)*(O[3]-O[1]+1)<T.well.least)return;
  for(var n=0;n<T.well.up;n++,z++){B=at(O[0],O[1],z);if(!B||B.z!==z||B.h!==1||used.has(B)||!(B.x<O[0]&&B.y<O[1]&&B.x+B.w-1>O[2]&&B.y+B.d-1>O[3]))break;
   var inO=function(x,y){return x>=O[0]&&x<=O[2]&&y>=O[1]&&y<=O[3];},ok=true,left=[],x,y;
   for(y=O[1];y<=O[3]&&ok;y++)for(x=O[0];x<=O[2];x++)if(busy.has(ck(x,y,z))){ok=false;break;}/* a stair from below comes up through it (journeyBusy has a stair's cube over it), or a ladder, a pad, an opening */
   if(!ok)break;
   for(y=B.y;y<B.y+B.d;y++)for(x=B.x;x<B.x+B.w;x++)if(!inO(x,y)&&!busy.has(ck(x,y,z)))left.push(ck(x,y,z));
   /* the gallery left joins up: one piece, by its four sides */
   var seen=new Set([left[0]]),st=[left[0]],LS=new Set(left);while(st.length){var p=st.pop().split(',').map(Number);[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var q=ck(p[0]+d[0],p[1]+d[1],p[2]);if(LS.has(q)&&!seen.has(q)){seen.add(q);st.push(q);}});}
   if(!left.length||seen.size!==left.length)break;
   lv.push(B);for(y=O[1];y<=O[3];y++)for(x=O[0];x<=O[2];x++)cut.push(ck(x,y,z));}
  if(!lv.length)return;m.holes=m.holes||[];m.gone=m.gone||[];cut.forEach(function(h){if(m.holes.indexOf(h)<0)m.holes.push(h);m.gone.push(h);busy.add(h);});
  used.add(A);lv.forEach(function(b){used.add(b);b.beams=0;});out.well.push([A.id].concat(lv.map(function(b){return b.id;})));});
 m.nextId=nid;m.limGen=out;return m;}
/* where a building stands in its cell: [dx,dy] to add to its cubes, or null when it is larger than a cell */
function infinityPlace(m){if(m.place)return m.place;/* THE PROLOGUE stands where it says, larger than a cell */var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;m.rooms.forEach(function(r){x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.d);});
 var cz=m.cellSz||[INF_CELL,INF_CELL];/* THE ELASTIC GRID: a story building stands in the middle of its own column and row */
 if(x1-x0>cz[0]+INF_FIT-INF_CELL||y1-y0>cz[1]+INF_FIT-INF_CELL||x1<x0)return null;
 var ca=m.cellAt,sh=ca?(INF_KEPT.get(ca[3])===m?storyShift(ca[0]):INF_SHIFT.get(ca[0])):null,so=sh&&sh[ca[1]+','+ca[2]];if(so)return so.slice();/* THE SHORTEST BRIDGES: where it slid to (a copy, as the sandbox tries a layer on, takes what is worked out and works out nothing) */return[Math.floor((cz[0]-(x1-x0))/2)-x0,Math.floor((cz[1]-(y1-y0))/2)-y0];}
/* NOT IN A HALLWAY (owner, 2026-11-24, a collars monolith in a narrow hall: "monotlyhg can't be in hallways in all mode"):
   a room the scene may draw as a narrow hallway (buildScene's hallEligible: narrow, one storey, not a room by kind, three
   cubes or more, a corridor or a hall; and a single cube, which is one when it opens on two sides) is no place for the
   monolith: it stood in a .58 hall with its body through the walls. The pickers leave those rooms while there is another */
function goalHallish(r){return !!r&&r.kind!=='room'&&!r.full&&r.h===1&&(r.w===1||r.d===1)&&(r.kind==='hall'||r.type==='corridor'||r.w*r.d!==2);}
/* and the same read closer, from the graph's ways out (g: mazeGraph or solveMaze's graph): what the pickers and Quick play's rolls use */
function goalHallRoom(r,g){if(r.type==='bridge'&&r.h===1&&(r.w===1||r.d===1))return true;if(!goalHallish(r))return false;if(r.w*r.d!==1||r.kind==='hall'||r.type==='corridor')return true;/* a single cube is drawn as a hallway when it opens on two opposite sides, or on two with a narrow room beyond (hallEligible): read from its ways out */var D={},nar=false;(g.adj.get(r.id)||[]).forEach(function(e){var p0=e.pts&&e.pts[0],p1=e.pts&&e.pts[1];if(!p0||!p1||Math.abs(p1[2]-p0[2])>.3)return;var dx=p1[0]-p0[0],dy=p1[1]-p0[1];if(Math.abs(dx)<.05&&Math.abs(dy)<.05)return;D[Math.abs(dx)>Math.abs(dy)?(dx>0?0:1):(dy>0?2:3)]=1;var q=g.byId.get(e.to);if(q&&q.kind!=='room'&&q.h===1&&(q.w===1||q.d===1))nar=true;});var k=Object.keys(D);return k.length>=2&&((D[0]&&D[1]&&k.length===2)||(D[2]&&D[3]&&k.length===2)||nar);}
function infinityGoal(m){if(m.story&&m.story.goal){var sgq=storyCube(m,m.story.goal);if(sgq)return sgq;}/* STORY: the monolith stands where the recipe says */var busy=journeyBusy(m),R=makeRng(String(m.settings.seed)+'::mono'),x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,best=null,bs=-1e9;
 m.rooms.forEach(function(r){if(r.kind==='void')return;x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.d);});var cx=(x0+x1)/2,cy=(y0+y1)/2;
 /* ANYWHERE (owner, 2026-11-15: "the goal is always on top of the building. needs to be more random"). It was the
    highest cube nearest the middle. Now the seed picks a floor, any of them alike, and a spot somewhere over the plan,
    and the monolith takes the free cube of that floor nearest the spot. Not a cube on the plan's outermost row or
    column while there is another: those are where bridges land, and a monolith in a doorway is no goal */
 var hOk=m.rooms.some(function(r){if(r.kind==='void'||r.type==='bridge'||goalHallish(r))return false;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)if(!busy.has(ck(x,y,r.z)))return true;return false;});/* NOT IN A HALLWAY: while a free cube of another room is left */
 if(INF_RULES<2){m.rooms.slice().sort(function(p,q){return p.id-q.id;}).forEach(function(r){if(r.kind==='void'||r.type==='bridge'||(hOk&&goalHallish(r)))return;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var jit=R.f()*2;if(busy.has(ck(x,y,r.z)))continue;
   var sc=2*r.z-.5*(Math.abs(x+.5-cx)+Math.abs(y+.5-cy))+jit;if(sc>bs){bs=sc;best={x:x,y:y,z:r.z,id:r.id};}}});return best;}
 var kz=R.f(),ax=x0+R.f()*(x1-x0),ay=y0+R.f()*(y1-y0),all=[],inner=[],zs=[];
 m.rooms.slice().sort(function(p,q){return p.id-q.id;}).forEach(function(r){if(r.kind==='void'||r.type==='bridge'||(hOk&&goalHallish(r)))return;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){if(busy.has(ck(x,y,r.z)))continue;
   var c={x:x,y:y,z:r.z,id:r.id};all.push(c);if(x>x0&&x<x1-1&&y>y0&&y<y1-1)inner.push(c);}});
 var pool=inner.length?inner:all;pool.forEach(function(c){if(zs.indexOf(c.z)<0)zs.push(c.z);});zs.sort(function(p,q){return p-q;});if(!zs.length)return null;
 var L=zs[Math.floor(kz*zs.length)%zs.length];pool.forEach(function(c){if(c.z!==L)return;var sc=-(Math.abs(c.x+.5-ax)+Math.abs(c.y+.5-ay));if(sc>bs){bs=sc;best=c;}});
 return best;}
/* the cubes of floor L a bridge may leave from on one side (dir 0 +x, 1 -x, 2 +y, 3 -y): the furthest cube that way in
   its row over this floor and the one below, on this floor, with no stair, ladder, pad or opening in it; of those, the
   ones furthest out. skip: a cube that may not be one (the monolith's).
   ON THE OUTLINE: and only where that is as far out as the building goes on any floor. A bridge then leaves the
   building's outline at once, and two bridges of one building cannot cross: in 100 worlds without this rule 22 ran
   over another a floor below and 1 through another (a floor set back from the outline, round a corner of the plan) */
function infinityPorts(m,dir,L,busy,skip){var ay=dir>1,sg=dir%2?-1:1,row=new Map(),out=[],G=-1e9;
 m.rooms.forEach(function(r){if(r.kind!=='void')G=Math.max(G,sg*(ay?(sg>0?r.y+r.d-1:r.y):(sg>0?r.x+r.w-1:r.x)));});
 m.rooms.forEach(function(r){if(r.kind==='void'||r.z>L||r.z+r.h<=L-1)return;var a0=ay?r.x:r.y,an=ay?r.w:r.d,far=ay?(sg>0?r.y+r.d-1:r.y):(sg>0?r.x+r.w-1:r.x);
  for(var a=a0;a<a0+an;a++){var c=row.get(a);if(!c||sg*far>sg*c.f||(far===c.f&&r.z===L))row.set(a,{f:far,a:a,id:r.id,floor:r.z===L});}});
 row.forEach(function(c){if(!c.floor)return;var x=ay?c.a:c.f,y=ay?c.f:c.a;if(busy.has(ck(x,y,L))||(skip&&skip.x===x&&skip.y===y&&skip.z===L))return;
  if(!out.length||sg*c.f>sg*out[0].f)out=[{f:c.f,x:x,y:y,z:L,id:c.id}];else if(c.f===out[0].f)out.push({f:c.f,x:x,y:y,z:L,id:c.id});});
 if(out.length&&sg*out[0].f!==G)return[];
 return out.sort(function(p,q){return ay?p.x-q.x:p.y-q.y;});}
/* the bridge between building A and the one after it along x (ay false) or y (ay true): {z, a, b}, the two ports in
   their own building's cubes, or null when the two share no floor with a port on the facing sides. key names the edge */
function infinityEdge(seed,A,B,ay,key){if(storyWorld(seed)){/* STORY: only between two story buildings that each name a port on the facing side */var sa=A.story&&A.story.ports&&storyCube(A,A.story.ports[ay?'S':'E']),sb=B.story&&B.story.ports&&storyCube(B,B.story.ports[ay?'N':'W']);return sa&&sb&&sa.z===sb.z?{z:sa.z,a:sa,b:sb}:null;}var R=makeRng(String(seed)+'::edge'+key),ba=journeyBusy(A),bb=journeyBusy(B),ga=infinityGoal(A),gb=infinityGoal(B),zs=[],lv=[];
 A.rooms.forEach(function(r){if(r.kind!=='void'&&zs.indexOf(r.z)<0)zs.push(r.z);});zs.sort(function(p,q){return p-q;});
 zs.forEach(function(L){var pa=infinityPorts(A,ay?2:0,L,ba,ga),pb=infinityPorts(B,ay?3:1,L,bb,gb);if(pa.length&&pb.length)lv.push({L:L,pa:pa,pb:pb});});
 var k1=R.f(),k2=R.f(),k3=R.f();if(!lv.length)return null;var q=lv[Math.floor(k1*lv.length)%lv.length],a=q.pa[Math.floor(k2*q.pa.length)%q.pa.length],b=q.pb[Math.floor(k3*q.pb.length)%q.pb.length];
 return{z:q.L,a:{x:a.x,y:a.y,z:q.L,id:a.id},b:{x:b.x,y:b.y,z:q.L,id:b.id}};}
/* INTO THE DISTANCE (owner, 2026-11-14: "want to be able to see them into the distance"). What a run draws round the
   building you are in, as faint lines, comes in pieces it can keep from one move to the next: a building on its own, and
   a bridge on its own. Both are models in the cubes of their own cell (the cell's corner is 0,0; a bridge belongs to the
   cell it leaves eastward or northward and runs on into the next). openings: the wall lines where a bridge meets a
   building, drawn as doorways in both pieces so the two drawings agree. INF_VIEW is how many cells away a run asks for */
function infinitySpan(E,ax,ay,bx,by,vert,aw){var u0=vert?E.a.y+ay:E.a.x+ax,v0=vert?E.a.x+ax:E.a.y+ay,u1=vert?E.b.y+by:E.b.x+bx,v1=vert?E.b.x+bx:E.b.y+by,z=E.z,mid=(aw||INF_CELL)+Math.floor(JOURNEY_GAP/2)/* aw: A's cell along the bridge (THE ELASTIC GRID) */,
  cube=function(u,v){return vert?[v,u,z]:[u,v,z];},segs=v0===v1?[[u0+1,u1-1,v0,v0]]:[[u0+1,mid-1,v0,v0],[mid,mid,Math.min(v0,v1),Math.max(v0,v1)],[mid+1,u1-1,v1,v1]];
 return{z:z,mid:mid,cube:cube,k1:bkey(cube(u0,v0),cube(u0+1,v0)),k2:bkey(cube(u1-1,v1),cube(u1,v1)),j1:bkey(cube(mid-1,v0),cube(mid,v0)),j2:bkey(cube(mid,v1),cube(mid+1,v1)),
  rooms:segs.map(function(sg,si){var p=cube(sg[0],sg[2]);return{id:si+1,x:p[0],y:p[1],z:z,w:vert?sg[3]-sg[2]+1:sg[1]-sg[0]+1,d:vert?sg[1]-sg[0]+1:sg[3]-sg[2]+1,h:1,type:'bridge'};})};}
function infinityFaintEdge(seed,ci,cj,vert,profile,k){k=k|0;var A=infinityBuilding(seed,ci,cj,profile,k),B=infinityBuilding(seed,ci+(vert?0:1),cj+(vert?1:0),profile,k),pa=infinityPlace(A),pb=infinityPlace(B);if(!pa||!pb)return null;
 var E=infinityEdge(seed,A,B,vert,infKey(ci,cj,k)+(vert?'y':'x'));if(!E)return null;var dB=infD(seed,ci,cj,vert?0:1,vert?1:0),S=infinitySpan(E,pa[0],pa[1],pb[0]+dB[0],pb[1]+dB[1],vert,infSz(seed,ci,cj)[vert?1:0]),links=[];
 if(S.rooms.length>1)links.push({kind:'door',a:1,b:2,key:S.j1},{kind:'door',a:2,b:3,key:S.j2});
 return{model:{version:1,settings:{seed:String(seed),grid:2*INF_PITCH+Math.max(dB[0],dB[1])-INF_PITCH},rooms:S.rooms,links:links,walls:{},frames:[],holes:[],nextId:S.rooms.length+1},openings:[S.k1,S.k2]};}
function infinityFaintBuilding(seed,ci,cj,profile,k){k=k|0;var SWq=!k&&storyWorld(seed);if(SWq&&!SWq.cells[ci+','+cj]&&!storyPro(seed,ci,cj))return null;/* STORY: a cell that is not in the story is empty. Nothing of Infinity's stands round a story building (owner, 2026-11-15: "the story mode seems like infinity mode") */var m=infinityBuilding(seed,ci,cj,profile,k),pl=infinityPlace(m);if(!pl)return null;var ox=pl[0],oy=pl[1],q,op=[];
 var out={version:1,settings:{},rooms:[],links:[],walls:{},frames:[],holes:[],nextId:m.nextId};for(q in m.settings)out.settings[q]=m.settings[q];out.settings.archO=[ox,oy];/* as in infinityWindow: the screen walls in the building's own cubes */if(m.lowDoors)out.lowDoors=1;/* STORY: its low doorways are low from afar too, as the run builds them */
 function tk(key){var c=key.slice(2).split(',').map(Number);return key.slice(0,2)+(c[0]+ox)+','+(c[1]+oy)+','+c[2];}
 m.rooms.forEach(function(r){if(r.gone)return;/* STORY: the bridge left out is not drawn from afar either */var o={};for(var k in r)o[k]=r[k];o.x=r.x+ox;o.y=r.y+oy;out.rooms.push(o);});
 (m.links||[]).forEach(function(l){var o={};for(var k in l)o[k]=l[k];if(l.kind==='door')o.key=tk(l.key);else{o.x=l.x+ox;o.y=l.y+oy;}out.links.push(o);});
 Object.keys(m.walls||{}).forEach(function(k){out.walls[tk(k)]=m.walls[k];});(m.holes||[]).forEach(function(h){var p=h.split(',').map(Number);out.holes.push(ck(p[0]+ox,p[1]+oy,p[2]));});if(m.gone){out.gone=out.gone||[];m.gone.forEach(function(h){var p=h.split(',').map(Number);out.gone.push(ck(p[0]+ox,p[1]+oy,p[2]));});}/* NO SLAB AT ALL (buildScene GONE) */
 if(m.finish){out.finish={};for(var fk in m.finish)out.finish[tk(fk)]=m.finish[fk];}if(m.pillars)out.pillars=m.pillars.map(function(q){return [q[0]+ox,q[1]+oy,q[2]];});/* a sandbox layer's, moved with the building as in infinityWindow */
 /* ITS ROOFS, as its run will have them (gameRoofs on a grid window: each building draws from its own stream, the monolith's room stays open, nothing depends on where you stand), so a claimed building seen from afar is the building you walk into (owner, 2026-11-16: entering a claimed building it looked "redrawn") */
 var rfG=infinityGoal(m),roofs=null;try{roofs=gameRoofs({rooms:out.rooms,parts:[{seed:m.settings.seed,lo:1,hi:m.nextId-1}],infinity:{goals:[rfG?{x:rfG.x+ox,y:rfG.y+oy,z:rfG.z}:null]}},null,'');}catch(_){roofs=null;}
 /* its four doorways: the port of each of its bridges, on the wall the bridge leaves by */
 [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var vert=d[1]!==0,fwd=d[0]+d[1]>0,o=infinityBuilding(seed,ci+d[0],cj+d[1],profile,k);if(!infinityPlace(o))return;
  var E=infinityEdge(seed,fwd?m:o,fwd?o:m,vert,infKey(fwd?ci:ci+d[0],fwd?cj:cj+d[1],k)+(vert?'y':'x'));if(!E)return;var p=fwd?E.a:E.b,c=[p.x+ox,p.y+oy,p.z];op.push(bkey(c,[c[0]+d[0],c[1]+d[1],c[2]]));delete out.walls[op[op.length-1]];});
 /* and the doorways of its tubes (THE TUBE): the lower door of the one up, the upper door of the one down */
 if(!SWq)[[infinityTube(seed,ci,cj,profile,k),'a'],[infinityTube(seed,ci,cj,profile,k-1),'b']].forEach(function(q){var T=q[0];if(!T)return;var p=T[q[1]],u=T.dir>1?[0,1]:[1,0],c=[p.x+ox,p.y+oy,p.z];op.push(bkey(c,[c[0]+u[0],c[1]+u[1],c[2]]));delete out.walls[op[op.length-1]];});
 return{model:out,openings:op,roofs:roofs};}
/* THE SHAFT (the cube world): the way between a building and the ones over and under it. A column one cube wide that
   stands open through two or more floors one over the other (from the ground floor when it can): at its foot the pad, a teleporter to the pad of the building
   straight over or under; down it the sphere is dropped to unlock it (the Plumb, in the run). {x,y,top,floors} in the
   building's own cubes: the column x, y; floors, every floor it passes through, from 0 (the pad) to top (the mouth,
   where the sphere goes in). On the floors over the pad its cube is open (a hole with a low rim round it, built by the
   run), so it takes nothing a floor needs. It stands on no doorway, monolith or bridge port, and on no stair, ladder,
   pad or opening nor beside one (where you step on and off them), and the rest of each room it passes through stays
   joined without its cube (whole). It leaves the building as
   it is: a building with no column like that has no shaft, and nothing over or under it is reached from there. It
   needs the building's four bridges (its ports), so it is made after them and changes none of them */
function infinityPortsAt(seed,i,j,profile,k,m){var out=[];[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var vert=d[1]!==0,fwd=d[0]+d[1]>0,o=infinityBuilding(seed,i+d[0],j+d[1],profile,k);if(!infinityPlace(o)||!infinityGoal(o))return;
  var E=infinityEdge(seed,fwd?m:o,fwd?o:m,vert,infKey(fwd?i:i+d[0],fwd?j:j+d[1],k)+(vert?'y':'x'));if(E)out.push(fwd?E.a:E.b);});return out;}
function infinityShaft(seed,i,j,profile,k){k=k|0;if(storyWorld(seed))return null;var K=seed+'|'+profile+'|'+infKey(i,j,k);if(INF_SHAFT.has(K))return INF_SHAFT.get(K);
 var m=infinityBuilding(seed,i,j,profile,k),g=infinityPlace(m)&&infinityGoal(m),best=null;
 if(g){var live=m.rooms.filter(function(r){return r.kind!=='void'&&r.type!=='bridge';}),occ=buildOcc(live),busy=journeyBusy(m),near=new Set(),x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,bs=-1e9,
   ring=function(x,y,z){near.add(ck(x,y,z));for(var d=0;d<4;d++)near.add(ck(x+DIR4[d][0],y+DIR4[d][1],z));};
  live.forEach(function(r){x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.d);});
  (m.links||[]).forEach(function(l){if(l.kind==='door'){var q=parseKey(l.key);keyCells(q.ax,q.P,q.a,q.z).forEach(function(c){near.add(ck(c[0],c[1],c[2]));});return;}
   /* a stair is stepped on and off along its run only; a ladder or a pad from any side */
   var cs=[[l.x,l.y]],dv=l.kind==='stair'?STAIR_DV[l.dir|0]:null;if(l.long&&l.kind==='stair')cs.push(stairExt(l));
   cs.forEach(function(c){[l.z,l.z+1].forEach(function(z){if(!dv){ring(c[0],c[1],z);return;}near.add(ck(c[0],c[1],z));near.add(ck(c[0]+dv[0],c[1]+dv[1],z));near.add(ck(c[0]-dv[0],c[1]-dv[1],z));});});});
  (m.holes||[]).forEach(function(h){var c=h.split(',').map(Number);ring(c[0],c[1],c[2]);ring(c[0],c[1],c[2]-1);});
  near.add(ck(g.x,g.y,g.z));infinityPortsAt(seed,i,j,profile,k,m).forEach(function(p){near.add(ck(p.x,p.y,p.z));});
  /* whole: the floor of room q, without the cube x, y, is still one piece */
  /* hallish: a room a run may draw as a narrow hallway (hallEligible in buildScene); the hole and its rim need a room's full floor */
  var hallish=function(q){return q.kind!=='room'&&q.h===1&&(q.w===1||q.d===1)&&(q.kind==='hall'||q.type==='corridor'||q.w*q.d>=3);};/* (a room one cube big cannot hold a shaft anyway: whole) */
  var whole=function(q,x,y){if(q.w>1&&q.d>1)return true;var n=q.w*q.d-1,a=q.w>1?x-q.x:y-q.y;return n>0&&(a===0||a===n);};
  var R=makeRng(String(seed)+'::shaft'+infKey(i,j,k));
  /* every column of the plan, every run of floors in it that are free one over the other with nothing but the building
     between them (the pad on the lowest, the mouth on the highest); the ground floor first, then the most floors, then
     off the outermost rows (where bridges land), then the seed */
  var cols=new Set(),zt=0;live.forEach(function(r){zt=Math.max(zt,r.z+r.h);for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)cols.add(x+','+y);});
  Array.from(cols).sort().forEach(function(cxy){var p=cxy.split(','),x=+p[0],y=+p[1],F=[],z,q,c;
   for(z=0;z<=zt;z++){q=occ.get(c=ck(x,y,z));if(!q){F=[];continue;}if(q.z!==z){if(busy.has(c))F=[];continue;}/* the air of a tall room: nothing climbs there */
    /* over the pad the cube is fenced off (whole, near); the pad itself is stood on, so it only keeps off the monolith and what you climb by */
    if(busy.has(c)||near.has(c)||!whole(q,x,y)||hallish(q)){F=busy.has(c)||(g.x===x&&g.y===y&&g.z===z)?[]:[z];continue;}F.push(z);
    if(F.length>1){var sc=(F[0]?0:20)+F.length*10+Math.min(3,x-x0,x1-1-x,y-y0,y1-1-y)+R.f()*4;if(sc>bs){bs=sc;best={x:x,y:y,top:z,floors:F.slice()};}}}});}
 if(INF_SHAFT.size>600)INF_SHAFT.clear();INF_SHAFT.set(K,best);return best;}
/* which ways a building's shaft goes: up when the building over it has a shaft as well, down when the one under it has */
function infinityVert(seed,i,j,profile,k){k=k|0;var me=infinityShaft(seed,i,j,profile,k);return{up:!!me&&!!infinityShaft(seed,i,j,profile,k+1),down:!!me&&!!infinityShaft(seed,i,j,profile,k-1)};}
/* THE TUBE (the cube world, 2026-11-16; owner: "a real time elevator type of unlock up. i want to be able to go to
   the buildings in real time. some kind of portal that gets opened with a key/cube shape mix", "make it a tube", the
   key "found in the building", the portal with "a similar look to the doors that we throw the sphere into").
   A building and the one straight over it share a cell, so the gap round them is the same gap: a tube stands upright
   in its inner column, the one against the cell (a bridge only crosses it, on its own row; in the middle column, where
   a bridge jogs, 29% of pairs were cut off by one: 64% had a tube), from a doorway in the outer wall of the lower building to a
   doorway in the outer wall of the upper one: out of the lower door to the column, up it, into the upper door. Where
   the two doors face the same row it is straight; where no pair does, it bends once like a bridge's jog: out of the
   lower door, along the column on that floor to the upper door's row, then up (rowA, the lower door's row).
   - The side: east when the lower building's layer is even, north when it is odd. Two tubes one over the other (k to
     k+1 and k+1 to k+2) are then never in the same gap, and a gap only ever holds the tubes of the building to its
     west or south, so no two tubes can meet.
   - The doorways are ports (infinityPorts: on the building's outline, the furthest out on that side, no stair, ladder,
     pad or opening, not the monolith) that are not a bridge's port, nor in a corridor a run may float.
   - Clear of the bridges: a bridge of the lower layer that crosses the column on the tube's row at or over the lower
     door, or one of the upper layer at or under the upper door, would cut it; such a pair is not taken. Nor one with a
     bridge lying one floor over a run (2026-11-16): the lower door's run or its bend, or the upper door's run.
   Named by the lower building. Own random stream: {dir (0 east, 2 north), row (across the gap, in the cell's cubes,
   where the tube stands upright and the upper door faces), rowA (the lower door's row),
   a (the lower door), b (the upper door), each in its own building's cubes}, or null */
var INF_TUBE=new Map(),INF_CKEY=new Map();
function infinityTubeDir(k){return (k&1)?2:0;}
/* the row on which a bridge of layer k crosses the inner column of the gap on side dir (2 north, else east), and its floor */
function infinityTubeRows(seed,i,j,profile,k,dir){var ay=dir>1,M=infinityBuilding(seed,i,j,profile,k),N=infinityBuilding(seed,i+(ay?0:1),j+(ay?1:0),profile,k),pm=infinityPlace(M),pn=infinityPlace(N);
 if(!pm||!pn||!infinityGoal(M)||!infinityGoal(N))return null;var E=infinityEdge(seed,M,N,ay,infKey(i,j,k)+(ay?'y':'x'));if(!E)return null;
 var v0=ay?E.a.x+pm[0]:E.a.y+pm[1];return{z:E.z,lo:v0,hi:v0};}
function infinityTube(seed,i,j,profile,k){k=k|0;if(storyWorld(seed))return null;var K=seed+'|'+profile+'|'+infKey(i,j,k);if(INF_TUBE.has(K))return INF_TUBE.get(K);
 var A=infinityBuilding(seed,i,j,profile,k),B=infinityBuilding(seed,i,j,profile,k+1),pa=infinityPlace(A),pb=infinityPlace(B),ga=pa&&infinityGoal(A),gb=pb&&infinityGoal(B),best=null;
 if(ga&&gb){var dir=infinityTubeDir(k),ay=dir>1,ba=journeyBusy(A),bb=journeyBusy(B),
   xa=new Set(infinityPortsAt(seed,i,j,profile,k,A).map(function(p){return ck(p.x,p.y,p.z);})),xb=new Set(infinityPortsAt(seed,i,j,profile,k+1,B).map(function(p){return ck(p.x,p.y,p.z);})),
   ra=infinityTubeRows(seed,i,j,profile,k,dir),rb=infinityTubeRows(seed,i,j,profile,k+1,dir),
   floors=function(m){var zs=[];m.rooms.forEach(function(r){if(r.kind!=='void'&&r.type!=='bridge'&&zs.indexOf(r.z)<0)zs.push(r.z);});return zs.sort(function(p,q){return p-q;});},
   along=function(p,pl){return ay?p.x+pl[0]:p.y+pl[1];},lower=[],cand=[],bend=[],R=makeRng(String(seed)+'::tube'+infKey(i,j,k)),
   fl=function(m){var f=new Set();m.rooms.forEach(function(r){if(r.type==='bridge')f.add(r.id);});return f;},fa=fl(A),fb=fl(B);/* a corridor a run may float (a slab bridge) takes no door */
  floors(A).forEach(function(L){infinityPorts(A,dir,L,ba,ga).forEach(function(p){if(!xa.has(ck(p.x,p.y,L))&&!fa.has(p.id))lower.push(p);});});
  floors(B).forEach(function(L){infinityPorts(B,dir,L,bb,gb).forEach(function(q){if(xb.has(ck(q.x,q.y,L))||fb.has(q.id))return;var v=along(q,pb);
   lower.forEach(function(p){var va=along(p,pa),lo=Math.min(va,v),hi=Math.max(va,v);
    if(ra&&v>=ra.lo&&v<=ra.hi&&ra.z>=p.z)return;if(rb&&v>=rb.lo&&v<=rb.hi&&rb.z<=L)return;/* the upright, clear of both layers' bridges */
    if(va!==v&&ra&&ra.z===p.z&&ra.lo<=hi&&ra.hi>=lo)return;/* the bend: along the column on the lower door's floor */
    /* NO DECK OVER IT (owner, 2026-11-16: "make sure brigds don't touch a tube like this"): a bridge one floor over a
       run of the tube lies on it (a deck starts .9 up; the tube stands .84). Over the run out of the lower door and
       its bend, or over the run into the upper door: such a pair is not taken */
    if(ra&&ra.z===p.z+1&&ra.lo<=hi&&ra.hi>=lo)return;if(rb&&rb.z===L+1&&v>=rb.lo&&v<=rb.hi)return;
    (va===v?cand:bend).push({a:p,b:q,v:v,va:va});});});});
  var pool=cand.length?cand:bend;/* straight first */
  if(pool.length){var c=pool[Math.floor(R.f()*pool.length)%pool.length];best={dir:dir,row:c.v,rowA:c.va,a:{x:c.a.x,y:c.a.y,z:c.a.z,id:c.a.id},b:{x:c.b.x,y:c.b.y,z:c.b.z,id:c.b.id}};}}
 if(INF_TUBE.size>600)INF_TUBE.clear();INF_TUBE.set(K,best);return best;}
/* THE CUBE-KEY: one in every building with a tube (up, down or both), found in its rooms; it opens the building's tube
   doors. A floor cube of a room that is free (journeyBusy), not the monolith, a port or a tube's door, and not in a
   doorway; as far from the tube doors as the building allows (counted to 14, a floor apart as 3), then the seed.
   Own random stream: {x, y, z, id} in the building's own cubes, or null */
function infinityCubeKey(seed,i,j,profile,k){k=k|0;if(storyWorld(seed))return null;var K=seed+'|'+profile+'|'+infKey(i,j,k);if(INF_CKEY.has(K))return INF_CKEY.get(K);
 var up=infinityTube(seed,i,j,profile,k),dn=infinityTube(seed,i,j,profile,k-1),best=null;
 if(up||dn){var m=infinityBuilding(seed,i,j,profile,k),g=infinityGoal(m),busy=journeyBusy(m),doors=[],no=new Set(),bs=-1e9,R=makeRng(String(seed)+'::ckey'+infKey(i,j,k));
  if(up)doors.push(up.a);if(dn)doors.push(dn.b);no.add(ck(g.x,g.y,g.z));doors.forEach(function(d){no.add(ck(d.x,d.y,d.z));});
  infinityPortsAt(seed,i,j,profile,k,m).forEach(function(p){no.add(ck(p.x,p.y,p.z));});
  (m.links||[]).forEach(function(l){if(l.kind!=='door')return;var q=parseKey(l.key);keyCells(q.ax,q.P,q.a,q.z).forEach(function(c){no.add(ck(c[0],c[1],c[2]));});});
  m.rooms.slice().sort(function(p,q){return p.id-q.id;}).forEach(function(r){if(r.kind==='void'||r.type==='bridge')return;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var c=ck(x,y,r.z);if(busy.has(c)||no.has(c))continue;
   var d=1e9;doors.forEach(function(q){d=Math.min(d,Math.abs(q.x-x)+Math.abs(q.y-y)+3*Math.abs(q.z-r.z));});var sc=Math.min(d,14)+R.f()*4;if(sc>bs){bs=sc;best={x:x,y:y,z:r.z,id:r.id};}}});}
 if(INF_CKEY.size>600)INF_CKEY.clear();INF_CKEY.set(K,best);return best;}
/* THE TUBE'S WAY, for drawing (step 2): the line along its floor, in the cubes of the lower building's cell and layer
   (the cell's corner 0,0; the upper building's floors INF_LAYER higher): from the lower door's wall out to the column
   (its middle), along the column to the upper door's row (a bent tube), up the column, out to the upper door's wall */
function infinityTubePath(seed,i,j,profile,k){k=k|0;var T=infinityTube(seed,i,j,profile,k);if(!T)return null;
 var pa=infinityPlace(infinityBuilding(seed,i,j,profile,k)),pb=infinityPlace(infinityBuilding(seed,i,j,profile,k+1)),ay=T.dir>1,
  P=function(u,v,z){return ay?[v,u,z]:[u,v,z];},cu=INF_CELL+.5,ua=(ay?T.a.y+pa[1]:T.a.x+pa[0])+1,ub=(ay?T.b.y+pb[1]:T.b.x+pb[0])+1,za=T.a.z,zb=T.b.z+INF_LAYER,va=T.rowA+.5,vb=T.row+.5,
  pts=[P(ua,va,za),P(cu,va,za)];
 if(T.rowA!==T.row)pts.push(P(cu,vb,za));pts.push(P(cu,vb,zb),P(ub,vb,zb));return{dir:T.dir,pts:pts};}
/* THE TUBE, ROUNDED (2026-11-16, owner: "we need to fix the tubes. make them more attractive"). The way's corners were
   square, so its hoops crossed in a knot at every bend and the ride turned in one frame. Now each corner is an elbow,
   an arc of radius INF_TUBE_BEND (less where a run is short: an inner run gives each of its ends half, a run at a door
   keeps .15 straight out of the wall). tubeRound gives the rounded way of a floor line (pts) as dense points p, the
   distance along it s, the tangent t and a frame u carried along it without twist (so lines along it run on smoothly
   through a bend), and j: the indices where each straight and each elbow ends (a pipe's joints) */
var INF_TUBE_BEND=.7;
function tubeRound(pts,R0){R0=R0==null?INF_TUBE_BEND:R0;var n=pts.length,L=[],U=[],i,k,p=[],j=[],sub=function(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];},nrm=function(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];},dot=function(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];};
 for(i=0;i+1<n;i++){var d=sub(pts[i+1],pts[i]);L.push(Math.hypot(d[0],d[1],d[2]));U.push(nrm(d));}
 p.push(pts[0].slice());j.push(0);
 for(i=1;i+1<n;i++){var a=U[i-1],b=U[i],cs=Math.max(-1,Math.min(1,dot(a,b))),th=Math.acos(cs),tn=Math.tan(th/2),
   la=i===1?L[0]-.15:L[i-1]/2,lb=i+2===n?L[i]-.15:L[i]/2,R=tn>1e-6?Math.max(0,Math.min(R0,la/tn,lb/tn)):0,tl=R*tn,c=pts[i];
  if(R<.02){p.push(c.slice());j.push(p.length-1);continue;}
  var P0=[c[0]-a[0]*tl,c[1]-a[1]*tl,c[2]-a[2]*tl],m=nrm([b[0]-a[0]*cs,b[1]-a[1]*cs,b[2]-a[2]*cs]),O=[P0[0]+m[0]*R,P0[1]+m[1]*R,P0[2]+m[2]*R],ns=Math.max(2,Math.ceil(th/(Math.PI/24)));
  p.push(P0);j.push(p.length-1);
  for(k=1;k<=ns;k++){var f=th*k/ns,cf=Math.cos(f)*R,sf=Math.sin(f)*R;p.push([O[0]-m[0]*cf+a[0]*sf,O[1]-m[1]*cf+a[1]*sf,O[2]-m[2]*cf+a[2]*sf]);}
  j.push(p.length-1);}
 p.push(pts[n-1].slice());j.push(p.length-1);
 var s=[0],t=[],u=[];for(i=1;i<p.length;i++)s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1],p[i][2]-p[i-1][2]));
 for(i=0;i<p.length;i++){var ta=i?nrm(sub(p[i],p[i-1])):null,tb=i+1<p.length?nrm(sub(p[i+1],p[i])):null;t.push(ta&&tb?nrm([ta[0]+tb[0],ta[1]+tb[1],ta[2]+tb[2]]):ta||tb);}
 /* the frame: across the first run, level; then each one the last, made square to the new tangent */
 var u0=nrm([-t[0][1],t[0][0],0]);u.push(u0);for(i=1;i<p.length;i++){var q=u[i-1],e=dot(q,t[i]);u.push(nrm([q[0]-t[i][0]*e,q[1]-t[i][1]*e,q[2]-t[i][2]*e]));}
 return{p:p,s:s,t:t,u:u,j:j,len:s[s.length-1]};}
/* the rounded way at distance d along it: the point c (on the floor line), the tangent t and the frame u, w */
function tubeAt(W,d){var S=W.s,i=0,n=S.length;while(i+2<n&&S[i+1]<d)i++;var l=S[i+1]-S[i],f=l>1e-9?Math.max(0,Math.min(1,(d-S[i])/l)):0,A=W.p[i],B=W.p[i+1],
  mix=function(a,b){return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];},nrm=function(a){var q=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/q,a[1]/q,a[2]/q];},
  t=nrm(mix(W.t[i],W.t[i+1])),u=mix(W.u[i],W.u[i+1]),e=u[0]*t[0]+u[1]*t[1]+u[2]*t[2];u=nrm([u[0]-t[0]*e,u[1]-t[1]*e,u[2]-t[2]*e]);
 return{c:mix(A,B),t:t,u:u,w:[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]]};}
/* where a tube's collars stand: at every joint, and evenly between at most step apart; none closer than .3 to the last */
function tubeStops(W,step){var S=W.s,J=W.j,out=[],k,q;for(k=0;k+1<J.length;k++){var a=S[J[k]],b=S[J[k+1]],m=Math.max(1,Math.ceil((b-a)/step-1e-6));for(q=0;q<m;q++){var d=a+(b-a)*q/m;if(!out.length||d-out[out.length-1]>=.3)out.push(d);}}
 var E=W.len;if(out.length&&E-out[out.length-1]<.3)out.pop();out.push(E);return out;}
/* a tube as lines along a way (pts, its floor line), rounded (tubeRound): a hoop of n sides at each of its stops
   (tubeStops, at most step apart) and rails lines running along it; r its radius, its middle r over the floor. As
   buildPOV's edges: x, height, minus y. The far world's tubes (infinityFaintTube) */
function tubeLines(pts,r,step,n,rails){var W=tubeRound(pts),out=[],e,i,
  pt=function(F,th){var cs=Math.cos(th)*r,sn=Math.sin(th)*r;return[F.c[0]+F.u[0]*cs+F.w[0]*sn,F.c[1]+F.u[1]*cs+F.w[1]*sn,F.c[2]+r+F.u[2]*cs+F.w[2]*sn];};
 tubeStops(W,step).forEach(function(d){var F=tubeAt(W,d);for(e=0;e<n;e++){var p0=pt(F,e*2*Math.PI/n),p1=pt(F,(e+1)*2*Math.PI/n);out.push(p0[0],p0[2],-p0[1],p1[0],p1[2],-p1[1]);}});
 var Fs=W.p.map(function(c,k){var t=W.t[k],u=W.u[k];return{c:c,u:u,w:[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]]};});
 for(e=0;e<rails;e++){var th=(e+.5)*2*Math.PI/rails;for(i=0;i+1<Fs.length;i++){var r0=pt(Fs[i],th),r1=pt(Fs[i+1],th);out.push(r0[0],r0[2],-r0[1],r1[0],r1[2],-r1[1]);}}
 return out;}
/* the tube from the lower building of cell i, j on layer k, as faint lines (a piece of what a run draws round you) */
var TUBE_BORE={d:.12,ro:.43/* .45 until AN ARCH (2026-11-20): its straight sides now stand a wall's setback (.035) off the cube's side walls */,r:.386,n:72};/* THE ROUND BORE (buildScene): the collar's depth into the door's cube (kept short of a doorway in the cube's side, which starts .17 in), its outer radius, and the bore's radius. ONE AXIS (owner, 2026-11-20, of the bore seen from its cube: "the contection here can be much cleaner"): the bore is round the tube's own axis (INF_TUBE_R up) and as wide as the inside of the tube (INF_TUBE_R less a solid pipe's skin, GM_TUBE_LOOK.th .014; the game's mouth collar takes the same round), so bore and tube are one round; it was r .37 at .42 up, crossing the tube's inside at ten and two o'clock */
var INF_TUBE_R=.4;/* .44 until 2026-11-16: with its collars it stood .92 tall and touched the deck of a bridge one floor over its runs (a floor's slab is .1, so a deck starts .9 up; owner: "make sure brigds don't touch a tube like this"). At .4 it stands .84 */
function infinityFaintTube(seed,i,j,profile,k){var W=infinityTubePath(seed,i,j,profile,k);return W?tubeLines(W.pts,INF_TUBE_R,1,12,4):null;}
function infinityWindow(seed,i,j,profile,from,faint,k){k=k|0;var P=JOURNEY[profile]||JOURNEY.accessible,cells=[[0,0],[1,0],[-1,0],[0,1],[0,-1]],info=[],io=0,q;
 var out={version:1,settings:{},rooms:[],links:[],walls:{},frames:[],holes:[],nextId:0,parts:[]};
 /* faint: the four neighbours are left out of the model (gh takes them and is dropped); the bridges stay whole. A run
    uses this: building and making walkable one building in place of five is what keeps the move short. What stands
    round you is drawn from pieces a run keeps: infinityFaintBuilding, infinityFaintEdge */
 var gh=faint?{version:1,settings:{},rooms:[],links:[],walls:{},frames:[],holes:[],nextId:0}:null;
 function tk(key,ox,oy){var c=key.slice(2).split(',').map(Number);return key.slice(0,2)+(c[0]+ox)+','+(c[1]+oy)+','+c[2];}
 cells.forEach(function(c,cn){var dst=gh&&cn?gh:out,m=infinityBuilding(seed,i+c[0],j+c[1],profile,k),pl=infinityPlace(m),g=pl&&infinityGoal(m);if(!g){info.push(null);return;}
  var cD=infD(seed,i,j,c[0],c[1]),cx0=INF_PITCH+cD[0],cy0=INF_PITCH+cD[1],ox=cx0+pl[0],oy=cy0+pl[1];/* THE ELASTIC GRID: the cell's corner in the window (INF_PITCH + c * INF_PITCH on the even grid) */
  m.rooms.forEach(function(r){var n={};for(var k in r)n[k]=r[k];n.id=r.id+io;n.x=r.x+ox;n.y=r.y+oy;dst.rooms.push(n);});
  (m.links||[]).forEach(function(l){var n={};for(var k in l)n[k]=l[k];if(n.a!=null)n.a+=io;if(n.b!=null)n.b+=io;if(l.kind==='door')n.key=tk(l.key,ox,oy);else{n.x=l.x+ox;n.y=l.y+oy;}dst.links.push(n);});
  Object.keys(m.walls||{}).forEach(function(k){dst.walls[tk(k,ox,oy)]=m.walls[k];});
  (m.holes||[]).forEach(function(h){var p=h.split(',').map(Number);dst.holes.push(ck(p[0]+ox,p[1]+oy,p[2]));});if(m.gone){dst.gone=dst.gone||[];m.gone.forEach(function(h){var p=h.split(',').map(Number);dst.gone.push(ck(p[0]+ox,p[1]+oy,p[2]));});}
  /* a sandbox layer's painted walls and columns (THE SANDBOX'S FINISH, THE SANDBOX'S COLUMNS), moved with the building */
  if(m.finish){dst.finish=dst.finish||{};for(var fk in m.finish)dst.finish[tk(fk,ox,oy)]=m.finish[fk];}(m.pillars||[]).forEach(function(q){(dst.pillars=dst.pillars||[]).push([q[0]+ox,q[1]+oy,q[2]]);});
  (m.hzAt||[]).forEach(function(q){(dst.hzAt=dst.hzAt||[]).push({k:q.k,x:q.x+ox,y:q.y+oy,z:q.z});});/* THE SANDBOX'S HAZARDS */
  if(m.sbxLocks&&!cn){var sl=m.sbxLocks,mv=function(q){return [q[0]+ox,q[1]+oy,q[2]];};dst.sbxLocks={marks:Array.isArray(sl.marks)?sl.marks.map(mv):undefined,key:Array.isArray(sl.key)?mv(sl.key):undefined,free:sl.free?1:undefined};}/* THE SANDBOX'S MARKS AND KEY: the middle building's only */
  info.push({m:m,ox:ox,oy:oy,cx0:cx0,cy0:cy0,sz:infSz(seed,i+c[0],j+c[1]),io:io,cell:[i+c[0],j+c[1]],goal:{x:g.x+ox,y:g.y+oy,z:g.z}});if(dst===out)out.parts.push({seed:m.settings.seed,lo:io||1,hi:io+m.nextId-1,cell:[i+c[0],j+c[1]]});io+=m.nextId;});
 if(!info[0])return null;var bid=io,bridges=[];
 cells.forEach(function(c,n){if(!n||!info[n])return;var ay=c[1]!==0,fwd=c[0]+c[1]>0,A=fwd?info[0]:info[n],B=fwd?info[n]:info[0],key=infKey(A.cell[0],A.cell[1],k)+(ay?'y':'x'),E=infinityEdge(seed,A.m,B.m,ay,key);if(!E)return;
  /* u runs along the bridge's axis, v across it; mid is the middle column of the gap after A's cell */
  var u0=ay?E.a.y+A.oy:E.a.x+A.ox,v0=ay?E.a.x+A.ox:E.a.y+A.oy,u1=ay?E.b.y+B.oy:E.b.x+B.ox,v1=ay?E.b.x+B.ox:E.b.y+B.oy,z=E.z,segs=[],ids=[];
  var mid=(ay?A.cy0:A.cx0)+A.sz[ay?1:0]+Math.floor(JOURNEY_GAP/2),cube=function(u,v){return ay?[v,u,z]:[u,v,z];};/* (fwd?INF_PITCH:0)+INF_CELL+1 on the even grid */
  if(v0===v1)segs.push([u0+1,u1-1,v0,v0]);else segs.push([u0+1,mid-1,v0,v0],[mid,mid,Math.min(v0,v1),Math.max(v0,v1)],[mid+1,u1-1,v1,v1]);
  segs.forEach(function(s,si){var p=cube(s[0],s[2]),br={id:bid,x:p[0],y:p[1],z:z,w:ay?s[3]-s[2]+1:s[1]-s[0]+1,d:ay?s[1]-s[0]+1:s[3]-s[2]+1,h:1,type:'bridge'};
   /* three rooms, one bridge: the first carries the path the slabs hang along (gameLayer), from doorway to doorway through the middle of both corner cubes */
   if(!si){br.bk=String(seed)+'::edge'+key;br.er=Math.min(Math.max(Math.abs(A.cell[0]),Math.abs(A.cell[1]),Math.abs(k)),Math.max(Math.abs(B.cell[0]),Math.abs(B.cell[1]),Math.abs(k)));if(storyWorld(seed))br.er=0;/* STORY: a whole bridge, wherever it stands */}
   if(segs.length>1){if(si)br.of=bid-si;else br.path=[[u0+1,v0+.5],[mid+.5,v0+.5],[mid+.5,v1+.5],[u1,v1+.5]].map(function(q){return ay?[q[1],q[0]]:q;});}
   out.rooms.push(br);ids.push(bid++);});
  var k1=bkey(cube(u0,v0),cube(u0+1,v0)),k2=bkey(cube(u1-1,v1),cube(u1,v1));delete out.walls[k1];delete out.walls[k2];
  if(!gh||fwd)out.links.push({kind:'door',a:E.a.id+A.io,b:ids[0],key:k1});if(!gh||!fwd)out.links.push({kind:'door',a:ids[ids.length-1],b:E.b.id+B.io,key:k2});/* faint: the far end's building is not in the model */
  if(ids.length>1)out.links.push({kind:'door',a:ids[0],b:ids[1],key:bkey(cube(mid-1,v0),cube(mid,v0))},{kind:'door',a:ids[1],b:ids[2],key:bkey(cube(mid,v1),cube(mid+1,v1))});
  bridges.push({to:n,key:key,z:z,rooms:ids,a:cube(u0,v0),b:cube(u1,v1)});});
 out.nextId=bid;for(q in info[0].m.settings)out.settings[q]=info[0].m.settings[q];out.settings.grid=3*INF_PITCH;out.settings.archO=[info[0].ox,info[0].oy];/* the screen walls are picked in the building's own cubes (screenKey) */
 /* HARDER WITH DISTANCE: the profile's schedule, as in a journey, read at INF_DEPTH times the ring the building is in
    (the largest of |i|, |j| and |k|: a layer away is as far as a cell away): the middle of the world is a journey's first building, ring 3 its seventh.
    Bridges between buildings take their kind from their own name (gameLayer, bk); from ring 1 two corridors inside a
    building may float as well, as in a journey */
 var ring=Math.max(Math.abs(i),Math.abs(j),Math.abs(k)),dep=INF_DEPTH*ring,nt=Math.min(P.traps[1],P.traps[0]+Math.floor(dep/2)),grow=function(q){var f=q?q[3]||0:0;return q&&dep>=f?Math.min(q[2],q[0]+Math.floor((dep-f)/q[1])):0;};
 out.settings.lv={gate:0,portals:0,trail:P.trail,traps:nt,roofTraps:Math.min(2,nt),upTo:info[0].m.nextId,route:1,patrol:P.patrol&&dep>=P.patrol[0]?P.patrol[1]:0,gates:grow(P.gates),blades:grow(P.blades),pace:1+Math.min(1,dep/20)*.8,bridges:{n:ring?2:0}};
 if(P.hz){var hzq={},hzn=0;Object.keys(P.hz).forEach(function(k){hzq[k]=grow(P.hz[k]);hzn+=hzq[k];});if(hzn)out.settings.lv.hz=hzq;}
 out.infinity={seed:String(seed),i:i,j:j,profile:JOURNEY[profile]?profile:'accessible',bridges:bridges,goals:info.map(function(f){return f?f.goal:null;})};
 /* you stand on the port you came in by (from: 1 east, 2 west, 3 north, 4 south; nothing said, the first bridge there is) and the goal is this building's monolith */
 var bf=null;bridges.forEach(function(b){if(b.to===from||!bf&&from==null)bf=b;});if(!bf)bf=bridges[0];var pc=bf?(bf.to===1||bf.to===3?bf.a:bf.b):null;
 out.goal=info[0].goal;out.start=pc?{x:pc[0],y:pc[1],z:pc[2]}:info[0].goal;
 /* canon: the port the run's layer is laid out from (gameLayer); sides: which of the four sides has a bridge (1 east, 2 west, 4 north, 8 south) */
 if(bridges.length){var c0=bridges[0],cp=c0.to===1||c0.to===3?c0.a:c0.b;out.infinity.canon={x:cp[0],y:cp[1],z:cp[2]};}
 out.infinity.ring=ring;out.infinity.sides=bridges.reduce(function(a,b){return a|(1<<(b.to-1));},0);
 /* THE CUBE WORLD: the layer. (THE SHAFT was given here until the tube took its place, 2026-11-16: infinityShaft is no
    longer part of a window.) Not in a story */
 if(!storyWorld(seed))out.infinity.k=k;
 /* THE TUBE: up (to the building over this one) and down, each {dir, door (this building's doorway), col (the column
    of the gap it stands upright in), bend (going up from a door on another row: that row, along the column to col on
    the door's floor first), far (the floor of the other door, counted from this layer's floor 0)}; and the cube-key */
 if(!storyWorld(seed)){var tbu=infinityTube(seed,i,j,profile,k),tbd=infinityTube(seed,i,j,profile,k-1),tbk=infinityCubeKey(seed,i,j,profile,k),tb0=info[0],tbm=INF_PITCH+INF_CELL,
   tbw=function(T,up){var d=up?T.a:T.b,f=up?T.b:T.a,W=infinityTubePath(seed,i,j,profile,up?k:k-1),dz=up?0:-INF_LAYER;return{dir:T.dir,door:{x:d.x+tb0.ox,y:d.y+tb0.oy,z:d.z},col:T.dir>1?{x:INF_PITCH+T.row,y:tbm}:{x:tbm,y:INF_PITCH+T.row},bend:up&&T.rowA!==T.row?INF_PITCH+T.rowA:null/* the lower door's row: along the column to col first */,far:up?f.z+INF_LAYER:f.z-INF_LAYER,
    path:W.pts.map(function(q){return[q[0]+INF_PITCH,q[1]+INF_PITCH,q[2]+dz];})/* its way (infinityTubePath) in the window's cubes */};};
  out.infinity.tubes={up:tbu?tbw(tbu,true):null,down:tbd?tbw(tbd,false):null};out.infinity.cubeKey=tbk?{x:tbk.x+tb0.ox,y:tbk.y+tb0.oy,z:tbk.z}:null;
  /* the walls its doors open (a run's mesh takes them as openings: drawn as doorways, open to the walker but for the door's gate) */
  out.infinity.tubeOpen=[out.infinity.tubes.up,out.infinity.tubes.down].filter(Boolean).map(function(t){var d=t.door,u=t.dir>1?[0,1]:[1,0];return bkey([d.x,d.y,d.z],[d.x+u[0],d.y+u[1],d.z]);});
  /* come in by a tube (from: 5 up it from the building under, 6 down it from the one over) and you stand on its door;
     a building with no bridge is laid out from a tube's door */
  var tbin=from===5?out.infinity.tubes.down:from===6?out.infinity.tubes.up:null;if(tbin)out.start={x:tbin.door.x,y:tbin.door.y,z:tbin.door.z};
  var tbc=out.infinity.tubes.up||out.infinity.tubes.down;if(!bridges.length&&tbc)out.infinity.canon={x:tbc.door.x,y:tbc.door.y,z:tbc.door.z};}
 /* STORY: nothing that harms, no floating corridors, the ring counted as the middle of the world; and a run that comes
    in by no bridge (the world's first building) starts on the cube the recipe names */
 if(storyWorld(seed)){out.settings.lv={gate:0,portals:0,trail:P.trail,traps:0,roofTraps:0,upTo:info[0].m.nextId,route:1,patrol:0,gates:0,blades:0,pace:1,bridges:{n:0}};out.infinity.ring=0;out.infinity.story=1;
  /* a building's KIT (recipe: kit, entry): its gate and key, its Scale or its Iris are switched on for this window, and
     laid out from the port the main way arrives by, whichever side you come in from. Low doorways come with the walls */
  if(info.some(function(f){return f&&f.m.lowDoors;}))out.lowDoors=1;
  if(info[0].m.story&&info[0].m.story.rill===0)out.settings.lv.rill=0;/* a story building's recipe can leave THE RILL out too (recipe: rill 0; THE SCRIBE) */
  var skq=info[0].m.story;if(skq&&(skq.kit||skq.harm)){var skl=storyLv(skq.kit,skq.harm),skk;for(skk in skl)out.settings.lv[skk]=skl[skk];
   var sep=skq.entry&&skq.ports&&storyCube(info[0].m,skq.ports[skq.entry]);if(sep)out.infinity.canon={x:sep.x+info[0].ox,y:sep.y+info[0].oy,z:sep.z};}
  /* MARKS ON YOUR SIDE OF THE GAP (gameLayer): the door a building with a bridge left out is first come in by, the one
     facing the level before it. Its marks are laid from there whichever door you use, so a building keeps one set */
  if(skq&&skq.gone!=null&&skq.n>0&&skq.ports){var sfw=storyWorld(seed),sfp=null;if(sfw&&sfw.map)sfw.map.cells.forEach(function(o){if(o[2]!=='L'||o[3]!==skq.n-1)return;var fdx=o[0]-i,fdy=o[1]-j,fsd=fdx===1&&!fdy?'E':fdx===-1&&!fdy?'W':fdy===1&&!fdx?'S':fdy===-1&&!fdx?'N':null;if(fsd&&skq.ports[fsd])sfp=storyCube(info[0].m,skq.ports[fsd]);});
   if(sfp)out.infinity.fwd={x:sfp.x+info[0].ox,y:sfp.y+info[0].oy,z:sfp.z};}
  var ssq=from==null&&info[0].m.story&&storyCube(info[0].m,info[0].m.story.start);if(ssq)out.start={x:ssq.x+info[0].ox,y:ssq.y+info[0].oy,z:ssq.z};
  /* TUBES OF ITS OWN (recipe tubes, owner 2026-11-20: "we need to introduce them into our level desings"): a designed
     building's tubes, each from a doorway of it to another doorway of it, open from the start (no cube-key) and ridden
     door to door with no change of layer (index.html gmTubeOwn). In the recipe, in the building's cubes: a and b
     [x, y, z, side] (the door's cube and the side, E W S N, its doorway is cut in) and via, the floor line of its way
     round the outside, the first point straight out of a's doorway and the last straight out of b's. Here: the same in
     the window's cubes, the way from wall to wall (path), and the walls the doors open (ownOpen, cut as THE ROUND BORE) */
  if(skq&&Array.isArray(skq.tubes)&&skq.tubes.length){var otx=info[0].ox,oty=info[0].oy,OSD={E:[1,0],W:[-1,0],S:[0,1],N:[0,-1]};
   out.infinity.own=skq.tubes.map(function(t){var e=function(d){var u=OSD[d[3]]||[1,0];return{door:{x:d[0]+otx,y:d[1]+oty,z:d[2]},u:u,wall:[d[0]+otx+.5+u[0]*.5,d[1]+oty+.5+u[1]*.5,d[2]]};},A=e(t.a),B=e(t.b);
    return{a:A,b:B,slide:t.slide?1:undefined/* THE SLIDE (index.html gmSlideGeo): ridden from a down to b only */,path:[A.wall].concat((t.via||[]).map(function(p){return[p[0]+otx,p[1]+oty,p[2]];}),[B.wall])};});
   out.infinity.ownOpen=[];out.infinity.own.forEach(function(t){[t.a,t.b].forEach(function(e){var d=e.door,k=bkey([d.x,d.y,d.z],[d.x+e.u[0],d.y+e.u[1],d.z]);out.infinity.ownOpen.push(k);delete out.walls[k];});});}
  /* BUILT AHEAD WITH A WAY IN (level 29, 2026-11-17): no bridge reaches it yet, so there is no port to stand on and the start was the
     monolith. A cell built ahead that names its entry (kit or harm) starts on that port, as Travel means it to (the House names none) */
  if(!ssq&&skq&&skq.ahead&&skq.entry&&(!pc||(from!=null&&!bridges.some(function(b){return b.to===from;})))){/* also when the side asked for (Travel's) has no bridge yet */var sap=storyCube(info[0].m,(skq.ports||{})[skq.entry]);if(sap)out.start={x:sap.x+info[0].ox,y:sap.y+info[0].oy,z:sap.z};}
  /* THE PROLOGUE in the window, the middle or a neighbour, in the window's cubes: door, the cube of the room on the door's
     south side; wallY, the y of the room's north face, where the door and the infinite wall stand; room, the room's bounds
     as faces (x0, y0, x1, y1: x1 and y1 one past its last cube); walk, the walk's length */
  info.forEach(function(f){var pc=f&&f.m.story&&f.m.story.pro?f.m.story:null,dq=pc&&storyCube(f.m,pc.door),rr=dq&&f.m.rooms.filter(function(r){return r.id===dq.id;})[0];if(!rr)return;
   out.infinity.pro={door:[dq.x+f.ox,dq.y+f.oy,dq.z],wallY:pc.door[1]+f.oy,room:[rr.x+f.ox,rr.y+f.oy,rr.x+rr.w+f.ox,rr.y+rr.d+f.oy],walk:pc.walk};});
  /* THE END ROOM (STORY_FIN): only for the building you are in, in the window's cubes, as the prologue's */
  /* THE VAULT's doors (storyVault), for the building you are in, in the window's cubes: wall, the middle of the doorway on the wall's line; u, into the room the door is thrown at from */
  if(info[0]&&info[0].m.liminal)out.infinity.lim={ox:info[0].ox,oy:info[0].oy};if(info[0]&&info[0].m.scribe)out.infinity.scribe={ox:info[0].ox,oy:info[0].oy};if(info[0]&&info[0].m.farm){var fo=info[0].m.farmO||[0,0];out.infinity.farm={ox:info[0].ox+fo[0],oy:info[0].oy+fo[1],pro:info[0].m.story&&info[0].m.story.pro?1:0};}/* THE COURT: where the house stands */if(info[0]&&info[0].m.talos)out.infinity.talos={ox:info[0].ox,oy:info[0].oy,q:info[0].m.talos};/* TALOS: the same, and his island's own numbers (STORY_TALOS) *//* THE SCRIBE: the same (STORY_SCRIBE) *//* THE ROOMS BETWEEN: where the building stands, for the page (STORY_LIM is in its own cubes) */
  if(info[0]&&info[0].m.words)out.infinity.words={ox:info[0].ox,oy:info[0].oy,walls:info[0].m.words.walls,points:info[0].m.words.points};/* THE WRITTEN WALLS: where it stands, and its walls and pads (in its own cubes) */
  if(info[0]&&info[0].m.point){out.infinity.points=(info[0].m.points||[info[0].m.point]).map(function(ptq){var o={id:ptq.id,x:ptq.x+info[0].ox,y:ptq.y+info[0].oy,z:ptq.z};if(ptq.got)o.got=1;if(ptq.px!=null)o.px=ptq.px+info[0].ox;/* the pad slid off a side wall */if(ptq.pd!=null)o.pd=ptq.pd;/* nearer the wall in a shallow room */if(ptq.tow)o.tow=1;if(ptq.room)o.room=1;/* THE TOWER'S SAYINGS */return o;});out.infinity.point=out.infinity.points[0];/* the building's own; points: with any more (STORY_POINTS_MORE) */}/* THE READER: the point's wall cube, in the window's cubes (storyPoint) */
  var vq=info[0]&&info[0].m.vaults;if(vq)out.infinity.vaults=vq.map(function(v){var ux=v.from[0]-v.to[0],uy=v.from[1]-v.to[1];return{wall:[v.from[0]+info[0].ox+.5-ux*.5,v.from[1]+info[0].oy+.5-uy*.5,v.from[2]],u:[ux,uy],need:v.need,pan:v.pan||0};});var vtq=info[0]&&info[0].m.vplates;if(vtq)out.infinity.vplates=vtq.map(function(p){var q=p.slice();q[0]+=info[0].ox;q[1]+=info[0].oy;return q;});var vrq=info[0]&&info[0].m.vramps;if(vrq)out.infinity.vramps=vrq.map(function(p){var q=p.slice();q[0]+=info[0].ox;q[1]+=info[0].oy;return q;});var vpq=info[0]&&info[0].m.vpanels;if(vpq)out.infinity.vpanels=vpq.map(function(p){return[p[0]+info[0].ox,p[1]+info[0].oy,p[2],p[3],p[4]];});
  var fq=info[0]&&info[0].m.fin;if(fq)out.infinity.fin={door:[fq.door[0]+info[0].ox,fq.door[1]+info[0].oy,fq.door[2]],wallY:fq.wallY+info[0].oy+.04/* the room's face just behind the building's wall (.035 each side of the line), so its door wall shows round the door from inside */,room:[fq.room[0]+info[0].ox,fq.room[1]+info[0].oy,fq.room[2]+info[0].ox,fq.room[3]+info[0].oy],fin:1,lan:fq.lan?1:undefined/* THE TOWER: the lantern's room */};
  /* THE MIRROR WORLD in a story (recipe: mir, written by test/mirrorplace.cjs): a building hangs upside down over this one and
     one doorway on the way is barred. The window passes the recipe on in its own cubes (the run reads model.infinity.mir, see
     THE MIRROR WORLD in index.html): a cube x, y of the window lies under the cube x, Y0-1-y of the building overhead, which
     storyOver makes moved by ox, oy so that it stands over its cell */
  var smq=info[0].m.story&&info[0].m.story.mir;if(smq&&smq.up&&smq.at){var smx=info[0].ox,smy=info[0].oy;out.infinity.mir={up:smq.up,ox:smx,oy:smy,Y0:smq.Y0+2*smy,shut:(smq.shut||[]).map(function(k){var c=k.slice(2).split(',').map(Number);return k.slice(0,2)+(c[0]+smx)+','+(c[1]+smy)+','+c[2];}),at:smq.at.map(function(p){return[p[0]+smx,p[1]+smy,p[2]];}),tess:(smq.tess||[]).map(function(k){var c=k.slice(2).split(',').map(Number);return k.slice(0,2)+(c[0]+smx)+','+(c[1]+smy)+','+c[2];})/* THE TESSERACT (level 36): the doorway overhead, in the building overhead's own cubes, moved as it is (storyOver) */};}}
 return out;}
/* ARCHITECTURE in the model (settings.arch; the rest of it is drawn by buildScene). Own random stream.
   - tall: that many rooms three or more each way, with nothing over them, become two storeys high. A room on the floor
     above that stands against one gets a half wall there: a balcony over the hall.
   - spiral: a ladder between two rooms two or more each way becomes a spiral stair (still a ladder to the solver), where
     the cube above has floor of its own room beside it to step out onto and no doorway opens onto either cube. */
/* THE SHAFT, CUT ON REQUEST (2026-11-18, level 40, THE PATERNOSTER in index.html): arch shaft. A well the full height of
   the building came only by chance (about 3 seeds in 600 at six floors, 21 in 15,000 at eight), so here it is cut: a
   column two cubes by two, with no flight, ladder or pad in it, every storey of it inside a room, is taken out of every
   room it crosses (each split into the rectangles left round it, joined again by open walls), and stands as one room the
   building's full height (well, shaft, nolift: no lift until the Paternoster is woken). Its two halves along ax are the
   chain's two sides; up is the half the cabins rise in. Each storey gets doorways from the up half only: floor 0 its
   landing, the top floor its arrival (where the cabin lets you out), every floor between both, into two different
   rooms of the building as it was; everywhere else a room meets it, a half wall, as the well's rails. pat.fl[z]: land
   and arr, each [x, y, side] from the shaft's corner (DIR4 side). None that keeps the building in one piece: no shaft */
function shaftCut(m,s){var L=s.levels,R=makeRng(s.seed+'::shaft');if(L<2)return;var live=m.rooms.filter(function(r){return r.kind!=='void';}),occ=buildOcc(live),col=new Set(),cand=[],x,y,z;
 m.links.forEach(function(l){if(l.kind==='door'||l.x==null)return;col.add(l.x+','+l.y);if(l.kind==='stair'&&l.long){var q=stairExt(l);col.add(q[0]+','+q[1]);}});
 var bx=[1e9,1e9,-1e9,-1e9];live.forEach(function(r){bx[0]=Math.min(bx[0],r.x);bx[1]=Math.min(bx[1],r.y);bx[2]=Math.max(bx[2],r.x+r.w);bx[3]=Math.max(bx[3],r.y+r.d);});
 /* the column: no flight in it, a room's floor in all four cubes on the ground floor, a room beside it on every storey */
 var fits=function(fx,fy){for(var j=0;j<2;j++)for(var i=0;i<2;i++){if(col.has((fx+i)+','+(fy+j)))return false;var r0=occ.get(ck(fx+i,fy+j,0));if(!r0||r0.z!==0||r0.type==='bridge')return false;}
  for(z=1;z<L;z++){var nb=false;for(var k=0;k<8&&!nb;k++){var c=[[-1,0],[-1,1],[2,0],[2,1],[0,-1],[1,-1],[0,2],[1,2]][k],q=occ.get(ck(fx+c[0],fy+c[1],z));if(q&&q.z===z)nb=true;}if(!nb)return false;}return true;};
 for(y=bx[1];y<bx[3]-1;y++)for(x=bx[0];x<bx[2]-1;x++)if(fits(x,y)){var cut=new Set();for(z=0;z<L;z++)for(var j2=0;j2<2;j2++)for(var i2=0;i2<2;i2++){var q2=occ.get(ck(x+i2,y+j2,z));if(q2)cut.add(q2.id);}cand.push({x:x,y:y,k:cut.size+R.f()*3});}
 cand.sort(function(a,b){return a.k-b.k;});
 for(var ci=0;ci<cand.length&&ci<40;ci++)for(var ax=0;ax<2;ax++)for(var up=0;up<2;up++){var o=shaftTry(m,s,cand[ci].x,cand[ci].y,ax,up,R);if(o){m.rooms=o.rooms;m.links=o.links;m.walls=o.walls;m.holes=o.holes;m.nextId=o.nextId;return;}}}
function shaftTry(m,s,fx,fy,ax,up,R){var L=s.levels,J=JSON.parse(JSON.stringify({rooms:m.rooms,links:m.links,walls:m.walls||{},holes:m.holes||[],nextId:m.nextId})),inF=function(x,y){return x>=fx&&x<fx+2&&y>=fy&&y<fy+2;},orig={},rooms=[],z;
 J.rooms.forEach(function(r){if(r.kind==='void'||r.x>=fx+2||r.x+r.w<=fx||r.y>=fy+2||r.y+r.d<=fy){rooms.push(r);orig[r.id]=r.id;return;}
  var hx0=Math.max(r.x,fx),hx1=Math.min(r.x+r.w,fx+2),hy0=Math.max(r.y,fy),hy1=Math.min(r.y+r.d,fy+2),ps=[[r.x,r.y,r.w,hy0-r.y],[r.x,hy1,r.w,r.y+r.d-hy1],[r.x,hy0,hx0-r.x,hy1-hy0],[hx1,hy0,r.x+r.w-hx1,hy1-hy0]].filter(function(p){return p[2]>0&&p[3]>0;}),mine=[];
  ps.forEach(function(p,i){var q=JSON.parse(JSON.stringify(r));q.x=p[0];q.y=p[1];q.w=p[2];q.d=p[3];if(i)q.id=J.nextId++;orig[q.id]=r.id;rooms.push(q);mine.push(q);});
  /* the pieces of one room joined again: open walls on every edge they share, at every storey */
  mine.forEach(function(a){mine.forEach(function(b){if(a.id>=b.id)return;for(var zz=r.z;zz<r.z+r.h;zz++)for(var yy=a.y;yy<a.y+a.d;yy++)for(var xx=a.x;xx<a.x+a.w;xx++)DIR4.forEach(function(d){var nx=xx+d[0],ny=yy+d[1];if(nx>=b.x&&nx<b.x+b.w&&ny>=b.y&&ny<b.y+b.d)J.walls[bkey([xx,yy,zz],[nx,ny,zz])]='none';});});});});
 var S={id:J.nextId++,x:fx,y:fy,z:0,w:2,d:2,h:L,type:'room',well:1,shaft:1,nolift:1};rooms.push(S);orig[S.id]=S.id;var occ=buildOcc(rooms.filter(function(r){return r.kind!=='void';}));
 Object.keys(J.walls).forEach(function(k){var q=parseKey(k),c=keyCells(q.ax,q.P,q.a,q.z);if(inF(c[0][0],c[0][1])||inF(c[1][0],c[1][1]))delete J.walls[k];});
 J.holes=J.holes.filter(function(h){var c=h.split(',').map(Number);return !inF(c[0],c[1]);});
 var at=function(x,y,zz){return occ.get(ck(x,y,zz))||null;},links=[];
 J.links.forEach(function(l){if(l.kind==='door'){var q=parseKey(l.key),c=keyCells(q.ax,q.P,q.a,q.z);if(inF(c[0][0],c[0][1])||inF(c[1][0],c[1][1]))return;var r1=at(c[0][0],c[0][1],q.z),r2=at(c[1][0],c[1][1],q.z);if(!r1||!r2||r1===r2)return;
   if(orig[r1.id]===l.a&&orig[r2.id]===l.b){l.a=r1.id;l.b=r2.id;}else if(orig[r1.id]===l.b&&orig[r2.id]===l.a){l.a=r2.id;l.b=r1.id;}else return;links.push(l);return;}
  if(l.x!=null){var lo=at(l.x,l.y,l.z),hi=at(l.x,l.y,l.z+1);if(lo&&orig[lo.id]===l.a)l.a=lo.id;if(hi&&orig[hi.id]===l.b)l.b=hi.id;}links.push(l);});
 /* how many rooms apart two rooms are on foot, the shaft aside: its two doorways on a floor are put as far apart as they can be */
 var adj0=new Map(),join0=function(a,b){if(!adj0.has(a))adj0.set(a,[]);if(!adj0.has(b))adj0.set(b,[]);adj0.get(a).push(b);adj0.get(b).push(a);};links.forEach(function(l){join0(l.a,l.b);});
 Object.keys(J.walls).forEach(function(k){if(J.walls[k]!=='none')return;var q=parseKey(k),c=keyCells(q.ax,q.P,q.a,q.z),r1=at(c[0][0],c[0][1],q.z),r2=at(c[1][0],c[1][1],q.z);if(r1&&r2&&r1!==r2)join0(r1.id,r2.id);});
 var hop=function(a,b){if(a===b)return 0;var d=new Map([[a,0]]),qu=[a];while(qu.length){var u=qu.shift();var nb=adj0.get(u)||[];for(var ni=0;ni<nb.length;ni++){var v=nb[ni];if(d.has(v))continue;d.set(v,d.get(u)+1);if(v===b)return d.get(v);qu.push(v);}}return -1;};
 /* the up half's faces on each storey, onto the floor of a room of the building */
 var U=[],pat={ax:ax,up:up,fl:[]};for(var j=0;j<2;j++)U.push(ax===0?[fx+up,fy+j]:[fx+j,fy+up]);
 /* and a doorway opens onto whole floor: not a flight's foot or its well above, a ladder, a pad or any opening in the floor
    (floor 6's landing of the first pick opened onto the top of a flight, 2026-11-18, found in the browser) */
 var vc=new Set(J.holes);links.forEach(function(l){if(l.kind==='door'||l.x==null)return;var cs=[[l.x,l.y]];if(l.kind==='stair'&&l.long)cs.push(stairExt(l));cs.forEach(function(c){vc.add(ck(c[0],c[1],l.z));vc.add(ck(c[0],c[1],l.z+1));});});
 for(z=0;z<L;z++){var fc=[];U.forEach(function(c){DIR4.forEach(function(d,di){var n=[c[0]+d[0],c[1]+d[1]];if(inF(n[0],n[1])||vc.has(ck(n[0],n[1],z)))return;var q=at(n[0],n[1],z);if(q&&q.z===z&&q.type!=='bridge')fc.push({c:c,n:n,d:di,r:q,o:orig[q.id]});});});
  var land=null,arr=null;if(z===0||z===L-1){if(!fc.length)return null;var f1=fc[Math.floor(R.f()*fc.length)%fc.length];if(z===0)land=f1;else arr=f1;}
  else{var pr=[];fc.forEach(function(a){fc.forEach(function(b){if(a===b||(a.n[0]===b.n[0]&&a.n[1]===b.n[1]))return;pr.push([a,b,hop(a.r.id,b.r.id)]);});});if(!pr.length)return null;
   var hm=Math.max.apply(null,pr.map(function(q){return q[2];}));pr=pr.filter(function(q){return q[2]===hm;});/* the two rooms furthest apart (none reached: as near as any) */var pp=pr[Math.floor(R.f()*pr.length)%pr.length];arr=pp[0];land=pp[1];}
  var face=function(f){return f?[f.c[0]-fx,f.c[1]-fy,f.d]:null;};pat.fl.push({land:face(land),arr:face(arr)});
  [land,arr].forEach(function(f){if(f)links.push({kind:'door',a:S.id,b:f.r.id,key:bkey([f.c[0],f.c[1],z],[f.n[0],f.n[1],z])});});}
 S.pat=pat;var dk=new Set(links.filter(function(l){return l.kind==='door';}).map(function(l){return l.key;}));
 /* the rails: a half wall wherever a room meets the shaft, but its doorways */
 for(z=0;z<L;z++)for(var yy=fy;yy<fy+2;yy++)for(var xx=fx;xx<fx+2;xx++)DIR4.forEach(function(d){var n=[xx+d[0],yy+d[1]];if(inF(n[0],n[1])||!at(n[0],n[1],z))return;var k=bkey([xx,yy,z],[n[0],n[1],z]);if(!dk.has(k))J.walls[k]='half';});
 /* still one building: every room reached from every other by its doorways, open walls, flights and ladders */
 var adj=new Map();rooms.forEach(function(r){if(r.kind!=='void')adj.set(r.id,[]);});var join=function(a,b){if(adj.has(a)&&adj.has(b)){adj.get(a).push(b);adj.get(b).push(a);}};
 links.forEach(function(l){join(l.a,l.b);});Object.keys(J.walls).forEach(function(k){if(J.walls[k]!=='none')return;var q=parseKey(k),c=keyCells(q.ax,q.P,q.a,q.z),r1=at(c[0][0],c[0][1],q.z),r2=at(c[1][0],c[1][1],q.z);if(r1&&r2&&r1!==r2)join(r1.id,r2.id);});
 var flood=function(){var sn=new Set([S.id]),st=[S.id];while(st.length){var u=st.pop();adj.get(u).forEach(function(v){if(!sn.has(v)){sn.add(v);st.push(v);}});}return sn;},seen=flood();
 /* what the cut has left apart is joined again by a doorway where two rooms meet on a floor (a ring cut through, a door
    that was in the column), the first in order, until the building is one piece; none: no shaft here */
 for(var rep=0;rep<12&&seen.size!==adj.size;rep++){var add=null;rooms.some(function(r){if(r.kind==='void'||r.type==='bridge'||seen.has(r.id))return false;for(var yy=r.y;yy<r.y+r.d&&!add;yy++)for(var xx=r.x;xx<r.x+r.w&&!add;xx++)for(var di=0;di<4&&!add;di++){var n=[xx+DIR4[di][0],yy+DIR4[di][1]];if(inF(n[0],n[1])||vc.has(ck(xx,yy,r.z))||vc.has(ck(n[0],n[1],r.z)))continue;var q=at(n[0],n[1],r.z);if(q&&q.z===r.z&&q.type!=='bridge'&&seen.has(q.id))add={a:q.id,b:r.id,key:bkey([n[0],n[1],r.z],[xx,yy,r.z])};}return !!add;});
  if(!add)break;delete J.walls[add.key];links.push({kind:'door',a:add.a,b:add.b,key:add.key});join(add.a,add.b);seen=flood();}
 if(seen.size!==adj.size)return null;
 return{rooms:rooms,links:links,walls:J.walls,holes:J.holes,nextId:J.nextId};}
function archize(m,s){var A=s.arch;if(!A||(s.symmetry&&s.symmetry!=='none'))return;if(A.shaft)shaftCut(m,s);var R=makeRng(s.seed+'::arch'),live=m.rooms.filter(function(r){return r.kind!=='void';}),occ=buildOcc(live),doors=new Set(),vert=new Set(),i;
 m.links.forEach(function(l){if(l.kind==='door'){doors.add(l.key);return;}vert.add(ck(l.x,l.y,l.z));vert.add(ck(l.x,l.y,l.z+1));if(l.long&&l.kind==='stair'){var q=stairExt(l);vert.add(ck(q[0],q[1],l.z));vert.add(ck(q[0],q[1],l.z+1));}});
 if(A.spiral)m.links.forEach(function(L){if(L.kind!=='ladder'||L.fixed)return;var x=L.x,y=L.y,z=L.z,lo=occ.get(ck(x,y,z)),up=occ.get(ck(x,y,z+1)),ds=[];
  if(!lo||!up||lo.h!==1||up.z!==z+1||lo.w<2||lo.d<2||up.w<2||up.d<2)return;
  for(var d=0;d<4;d++){var dv=STAIR_DV[d];if(doors.has(bkey([x,y,z+1],[x+dv[0],y+dv[1],z+1]))||doors.has(bkey([x,y,z],[x+dv[0],y+dv[1],z])))return;if(occ.get(ck(x+dv[0],y+dv[1],z+1))===up&&!vert.has(ck(x+dv[0],y+dv[1],z+1))&&!vert.has(ck(x+dv[0],y+dv[1],z)))ds.push(d);}
  if(!ds.length)return;L.spiral=1;L.sdir=ds[Math.floor(R.f()*ds.length)%ds.length];});
 /* THE WELL (2026-11-17, level 30 and THE DRONE in index.html): well, a number of storeys. One room on the ground floor, two or
    more cubes each way, with nothing over it for that many storeys and a room standing beside it on the top one, goes up
    the whole way: a shaft through the building, a half wall wherever a room meets it on a storey (a balcony over the well,
    as a raised hall's). The larger such room the likelier; none, and nothing is raised. Only a recipe that asks has one */
 if(A.well>1){var wtop=A.well-1,wfree=function(r){var x,y,zl;for(zl=1;zl<A.well;zl++)for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++)if(occ.has(ck(x,y,zl))||vert.has(ck(x,y,zl)))return false;return true;},
   wc=live.filter(function(r){if(r.type==='bridge'||r.z!==0||r.h!==1||r.w<2||r.d<2||!wfree(r))return false;var x,y,nb=0;for(y=r.y-1;y<=r.y+r.d;y++)for(x=r.x-1;x<=r.x+r.w;x++){var e=(x<r.x||x>=r.x+r.w)!==(y<r.y||y>=r.y+r.d),q=e?occ.get(ck(x,y,wtop)):null;if(q&&q.z===wtop&&q.type==='room')nb++;}return nb>0;})
    .map(function(r){return{r:r,k:R.f()-r.w*r.d*.05};}).sort(function(a,b){return a.k-b.k||a.r.id-b.r.id;});
  if(wc.length){var wr=wc[0].r;for(var wz=1;wz<A.well;wz++)for(var wy=wr.y;wy<wr.y+wr.d;wy++)for(var wx=wr.x;wx<wr.x+wr.w;wx++){occ.set(ck(wx,wy,wz),wr);for(var wd=0;wd<4;wd++){var wn=occ.get(ck(wx+DIR4[wd][0],wy+DIR4[wd][1],wz));if(!wn||wn===wr)continue;var wk=bkey([wx,wy,wz],[wx+DIR4[wd][0],wy+DIR4[wd][1],wz]);if(m.walls[wk]===undefined&&!doors.has(wk))m.walls[wk]='half';}}wr.h=A.well;wr.well=1;wr.nolift=1;/* no lift (2026-11-18): level 30's well was one, RB rising up it; the Drone flies it, by r.well */}}
 if(A.tall){var c=live.filter(function(r){if(r.type==='bridge'||r.h!==1||r.w<3||r.d<3)return false;var nb=0,x,y;for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++){if(occ.has(ck(x,y,r.z+1))||vert.has(ck(x,y,r.z+1)))return false;}
    for(y=r.y-1;y<=r.y+r.d;y++)for(x=r.x-1;x<=r.x+r.w;x++){var edge=(x<r.x||x>=r.x+r.w)!==(y<r.y||y>=r.y+r.d);if(edge&&occ.has(ck(x,y,r.z+1)))nb++;}return nb>0;}).map(function(r){return{r:r,k:R.f()-r.w*r.d*.05};}).sort(function(a,b){return a.k-b.k||a.r.id-b.r.id;});/* the larger a room, the likelier it is raised */
  for(i=0;i<c.length&&i<A.tall;i++){var r=c[i].r,ok=true,x,y;for(y=r.y;y<r.y+r.d&&ok;y++)for(x=r.x;x<r.x+r.w;x++)if(occ.has(ck(x,y,r.z+1))){ok=false;break;}if(!ok)continue;
   /* SCALE: the first hall raised goes up a third storey where there is nothing over it either; the others two */
   var raise=function(zl){var xx,yy;for(yy=r.y;yy<r.y+r.d;yy++)for(xx=r.x;xx<r.x+r.w;xx++)if(occ.has(ck(xx,yy,zl))||vert.has(ck(xx,yy,zl)))return false;
    for(yy=r.y;yy<r.y+r.d;yy++)for(xx=r.x;xx<r.x+r.w;xx++){occ.set(ck(xx,yy,zl),r);for(var d2=0;d2<4;d2++){var nx=xx+DIR4[d2][0],ny=yy+DIR4[d2][1],q2=occ.get(ck(nx,ny,zl));if(!q2||q2===r)continue;var key=bkey([xx,yy,zl],[nx,ny,zl]);if(m.walls[key]===undefined&&!doors.has(key))m.walls[key]='half';}}return true;};
   if(raise(r.z+1)){r.h=2;if(i===0&&A.tall>1&&raise(r.z+2)){r.h=3;if(A.hall4&&raise(r.z+3))r.h=4;/* THE STRIDER (level 35, arch hall4): the first hall a fourth storey, past the Weight's reach */}}}}
}
/* a share of the generated stairs and ladders become jump pads, where there is floor to land on. Own random stream. */
function padize(m,s){
 var share=clampF(s.pads==null?0:+s.pads,0,1),vs=m.links.filter(isVert);if(!(share>0)||!vs.length||(s.symmetry&&s.symmetry!=='none'))return 0;
 var R=makeRng(s.seed+'::pads'),occ=buildOcc(m.rooms),doors=new Set(),vert=new Set(),n=0,want=Math.round(vs.length*share);if(!Array.isArray(m.holes))m.holes=[];
 m.links.forEach(function(l){if(l.kind==='door')doors.add(l.key);else if(isVert(l)){vert.add(ck(l.x,l.y,l.z));if(l.long&&l.kind==='stair'){var q=stairExt(l);vert.add(ck(q[0],q[1],l.z));}}});
 function busy(x,y,z){return vert.has(ck(x,y,z))||vert.has(ck(x,y,z-1));}/* something starts in this cube, or arrives in it */
 vs.map(function(l){return{l:l,k:R.f()};}).sort(function(a,b){return a.k-b.k;}).forEach(function(q){var L=q.l;if(n>=want||L.fixed||L.long)return;
  var x=L.x,y=L.y,z=L.z,lo=occ.get(ck(x,y,z)),up=occ.get(ck(x,y,z+1));
  if(!lo||!up||lo.z!==z||lo.h!==1||up.z!==z+1||up.w<2||up.d<2)return;
  vert.delete(ck(x,y,z));
  var ok=!busy(x,y,z)&&!busy(x,y,z+1),dirs=[];
  /* no doorway may open onto the opening */
  for(var i=0;i<4&&ok;i++){var d=STAIR_DV[i];if(doors.has(bkey([x,y,z+1],[x+d[0],y+d[1],z+1])))ok=false;else if(occ.get(ck(x+d[0],y+d[1],z+1))===up&&!busy(x+d[0],y+d[1],z+1))dirs.push(i);}
  if(!ok||!dirs.length){vert.add(ck(x,y,z));return;}
  L.kind='pad';L.dir=dirs[Math.floor(R.f()*dirs.length)%dirs.length];L.side=0;delete L.long;var hk=x+','+y+','+(z+1);if(m.holes.indexOf(hk)<0)m.holes.push(hk);n++;});
 return n;
}
/* ---------------- LADDERS ----------------
 A ladder is a vertical link that stands against one wall of its cell, close to a corner, and climbs through a small
 hatch in the floor above. dir = the wall it stands against (+x, -x, +y, -y), side = which corner along that wall.
 Positions are (n, a): n = distance in from the cell edge on the wall side, a = distance along the wall. */
var LAD={c0:.17,hw:.075,off:.07,n0:.04,n1:.33,ha:.13,top:.36};
function ladderInfo(L){var d=L.dir|0,c=L.side?1-LAD.c0:LAD.c0,x=L.x,y=L.y;
 function P(n,a,z){return d===0?[x+1-n,y+a,z]:d===1?[x+n,y+a,z]:d===2?[x+a,y+1-n,z]:[x+a,y+n,z];}
 function rect(n0,n1,a0,a1){var p=P(n0,a0,0),q=P(n1,a1,0);return[Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1])];}
 return{d:d,c:c,P:P,rect:rect,hatch:rect(LAD.n0,LAD.n1,c-LAD.ha,c+LAD.ha),stand:P((LAD.n0+LAD.n1)/2+.01,c,0),into:STAIR_DV[d]};}
function ladderWallKey(L,z){var d=L.dir|0;return d<2?'X:'+(L.x+(d===0?1:0))+','+L.y+','+z:'Y:'+L.x+','+(L.y+(d===2?1:0))+','+z;}
function ladderEnds(L){var p=ladderInfo(L).stand;return[[p[0],p[1],L.z+.08],[p[0],p[1],L.z+1.08]];}
function stairBand(L){var w0=L.side?.54:.06,w1=w0+.4;return(L.dir|0)<2?[L.x,L.y+w0,L.x+1,L.y+w1]:[L.x+w0,L.y,L.x+w1,L.y+1];}
function stairWallKeys(L){var ax=(L.dir|0)<2?'x':'y',sg=(L.dir|0)%2===0?1:-1,x=L.x,y=L.y,z=L.z;
 var hug=ax==='x'?'Y:'+x+','+(y+(L.side?1:0))+','+z:'X:'+(x+(L.side?1:0))+','+y+','+z,hi=ax==='x'?'X:'+(x+(sg>0?1:0))+','+y+','+z:'Y:'+x+','+(y+(sg>0?1:0))+','+z;return[hug,hi];}
function fixStairs(m,opts){
 var REL=!!(opts&&opts.relocate),FINAL=!opts,KEEPS=!!(m.settings&&m.settings.noOpen),OPEN=FINAL&&!KEEPS;/* KEEPS: a story building, left as it was searched (NO STEEP FLIGHTS) *//* FINAL: the last pass (generate: fixStairs(out) after ladderize), where a flight still short is opened up or made a ladder (NO STEEP FLIGHTS) */
 var rooms=(m.rooms||[]).filter(function(r){return r.kind!=='void';}),occ=buildOcc(rooms),doors=new Map(),walls=m.walls||{};
 var TW=(m.links||[]).filter(function(l){return l.turn;}).map(function(l){return[l,l.x,l.y,l.dir|0,l.side|0];});/* A TURN AT A LANDING, checked at the end */
 (m.links||[]).forEach(function(l){if(l.kind==='door')doors.set(l.key,l);});
 var stairCells=new Set();(m.links||[]).forEach(function(l){if(l.kind==='stair')stairCells.add(ck(l.x,l.y,l.z));});
 function pass(x,y,z,dx,dy){var a=occ.get(ck(x,y,z)),b=occ.get(ck(x+dx,y+dy,z));if(!a)return 0;var key=bkey([x,y,z],[x+dx,y+dy,z]);
  if(b===a)return 1;if(!b)return walls[key]==='none'?1:0;var L=doors.get(key);if(L&&((L.a===a.id&&L.b===b.id)||(L.a===b.id&&L.b===a.id)))return 2;return 0;}
 var changed=0;
 /* a long, gentle flight starts in the cube before its own. That cube has to belong to the same room on both floors,
    with no other stair, ladder, hatch or floor opening in the way, and no doorway against the side of the flight */
 var holesSet=new Set(m.holes||[]),vertAt=new Set(),claimed=new Set(),JOIN=new Set();(m.links||[]).forEach(function(l){if(isVert(l))vertAt.add(ck(l.x,l.y,l.z));});
 function canLong(L,dir){var dv=STAIR_DV[dir],nx=L.x-dv[0],ny=L.y-dv[1],z=L.z,a=occ.get(ck(L.x,L.y,z)),b=occ.get(ck(L.x,L.y,z+1));
  if(!a||!b||a.h!==1||(occ.get(ck(nx,ny,z))!==a&&!JOIN.has(bkey([L.x,L.y,z],[nx,ny,z])))||(occ.get(ck(nx,ny,z+1))!==b&&!JOIN.has(bkey([L.x,L.y,z+1],[nx,ny,z+1]))))return false;/* JOIN: a wall opened for it (NO STEEP FLIGHTS) */
  if(vertAt.has(ck(nx,ny,z))||vertAt.has(ck(nx,ny,z-1))||vertAt.has(ck(nx,ny,z+1))||claimed.has(ck(nx,ny,z))||claimed.has(ck(nx,ny,z+1)))return false;
  return !(holesSet.has(nx+','+ny+','+z)||holesSet.has(nx+','+ny+','+(z+1)));}
 function longTry(L,dir,side){var sg=dir%2===0?1:-1,hi=dir<2?[sg,0]:[0,sg],pp=dir<2?[0,side?1:-1]:[side?1:-1,0],x=L.x,y=L.y,z=L.z;
  if(pass(x,y,z,pp[0],pp[1])===2||pass(x,y,z+1,pp[0],pp[1])===2||!canLong(L,dir))return null;
  var nx=x-hi[0],ny=y-hi[1],v1=pass(nx,ny,z,pp[0],pp[1]),v2=pass(nx,ny,z+1,pp[0],pp[1]);if(v1===2||v2===2)return null;
  if(!pass(nx,ny,z,-hi[0],-hi[1]))return null;/* its first riser would be a step from a wall, with no room to get onto it */
  return(v1===1?1:0)+(v2===1?1:0)-20;}
 function setLong(L,on){if(on){if(!L.long){L.long=1;changed++;}var dv=STAIR_DV[L.dir|0];claimed.add(ck(L.x-dv[0],L.y-dv[1],L.z));claimed.add(ck(L.x-dv[0],L.y-dv[1],L.z+1));}else if(L.long){delete L.long;changed++;}}
 var SL=(m.links||[]).filter(function(l){return l.kind==='stair';}).sort(function(a,b){return a.z-b.z||a.y-b.y||a.x-b.x;}),byCell=new Map();
 var ladCube=new Set();(m.links||[]).forEach(function(l){if(l.kind==='ladder'&&!l.gone){ladCube.add(ck(l.x,l.y,l.z));ladCube.add(ck(l.x,l.y,l.z+1));}});/* the cubes a ladder stands in, its foot's and its hatch's (NEVER IN A FLIGHT'S WAY) */
 /* NEVER IN A FLIGHT'S WAY (spaceLadders): would this flight, run this way, be walked onto at its foot or off at its head
    in a ladder's cube? */
 function onLad(L,dir,lg){var dv=STAIR_DV[dir],f=lg?2:1;return ladCube.has(ck(L.x-f*dv[0],L.y-f*dv[1],L.z))||ladCube.has(ck(L.x+dv[0],L.y+dv[1],L.z+1));}
 SL.forEach(function(L){
  if(L.fixed){setLong(L,longTry(L,L.dir|0,L.side|0)!=null);byCell.set(ck(L.x,L.y,L.z),L);return;}/* the user set this orientation in the plan editor */
  var orig=[L.dir|0,L.side|0],ox=L.x,oy=L.y;
  function evalHere(){var best=null,bs=1e9,below=byCell.get(ck(L.x,L.y,L.z-1));
  for(var dir=0;dir<4;dir++)for(var side=0;side<2;side++){
   var ax=dir<2?'x':'y',sg=dir%2===0?1:-1,hi=ax==='x'?[sg,0]:[0,sg],lo=[-hi[0],-hi[1]],pp=ax==='x'?[0,side?1:-1]:[side?1:-1,0];
   var x=L.x,y=L.y,z=L.z,p=0,v;
   v=pass(x,y,z,pp[0],pp[1]);p+=v===2?10:v===1?1.5:0;         /* lower cell: hugged side (a wall there is nice, not needed) */
   v=pass(x,y,z,hi[0],hi[1]);p+=v===2?2:0;                       /* lower cell: door beside the top of the flight (narrow) */
   v=pass(x,y,z+1,pp[0],pp[1]);p+=v===2?10:v===1?1.5:0;         /* upper cell: hugged side over the well */
   v=pass(x,y,z+1,lo[0],lo[1]);p+=v===2?2:0;                     /* upper cell: door beside the well (narrow) */
   p+=pass(x,y,z+1,hi[0],hi[1])?-1.5:3;                         /* flight arrives facing open floor, not a wall */
   p+=pass(x,y,z,lo[0],lo[1])?-.8:6;                             /* first riser hard against a wall: you would have to sidle on */
   /* stacked flights must form a switchback: same axis, opposite run, opposite side */
   var wk=stairWallKeys({x:x,y:y,z:z,dir:dir,side:side}),wk2=stairWallKeys({x:x,y:y,z:z+1,dir:dir,side:side});if(walls[wk[0]]==='window')p+=4;if(walls[wk[1]]==='window')p+=4;if(walls[wk2[0]]==='window')p+=1;
   if(below){var bd=below.dir|0;if(!((bd<2)===(dir<2)&&(bd%2)!==(dir%2)&&(below.side|0)!==side))p+=25;}
   var lg=longTry(L,dir,side);if(lg!=null)p+=lg;
   if(onLad(L,dir,lg!=null))p+=20;/* NEVER IN A FLIGHT'S WAY */
   if(dir===orig[0]&&side===orig[1])p-=.5;else if(dir===orig[0]||side===orig[1])p-=.2;
   if(p<bs){bs=p;best=[dir,side,lg!=null];}}
  best.push(bs);return best;}
  var best=evalHere();
  if(REL){/* the generator asks for this: try every free cube the two rooms share, keep the one that scores best */
   var ra=occ.get(ck(ox,oy,L.z)),rb=occ.get(ck(ox,oy,L.z+1)),bx=ox,by=oy,zq=L.z;
   if(ra&&rb){vertAt.delete(ck(ox,oy,zq));
    for(var cy=ra.y;cy<ra.y+ra.d;cy++)for(var cx=ra.x;cx<ra.x+ra.w;cx++){if(cx===ox&&cy===oy)continue;
     if(occ.get(ck(cx,cy,zq))!==ra||occ.get(ck(cx,cy,zq+1))!==rb||vertAt.has(ck(cx,cy,zq))||vertAt.has(ck(cx,cy,zq-1))||vertAt.has(ck(cx,cy,zq+1))||claimed.has(ck(cx,cy,zq))||claimed.has(ck(cx,cy,zq+1))||holesSet.has(cx+','+cy+','+(zq+1)))continue;
     L.x=cx;L.y=cy;var cand=evalHere();if(cand[3]<best[3]-.3){best=cand;bx=cx;by=cy;}}
    L.x=bx;L.y=by;vertAt.add(ck(bx,by,zq));if(bx!==ox||by!==oy)changed++;}}
  if(best[0]!==orig[0]||best[1]!==orig[1]){L.dir=best[0];L.side=best[1];changed++;}
  setLong(L,best[2]);
  byCell.set(ck(L.x,L.y,L.z),L);
 });
 /* NO STEEP FLIGHTS (owner, 2026-11-18, of a short flight: "these stairs are too step. open up rooms if you need a fix"):
    a short flight rises at 56 degrees. Every flight the pass above left short is tried again as a long one: in any
    orientation it can take here (the stacked-flight switchback is kept, as it has to be: the flight over would stand on
    the well), then in any other free cube its two rooms share, then with the wall behind its foot opened (OPENED UP below); what
    is left becomes a ladder */
 function swOk(L,dir,side){var bl=byCell.get(ck(L.x,L.y,L.z-1)),ab=byCell.get(ck(L.x,L.y,L.z+1));
  var ok=function(o){if(!o||o===L)return true;var od=o.dir|0;return(od<2)===(dir<2)&&(od%2)!==(dir%2)&&(o.side|0)!==side;};return ok(bl)&&ok(ab);}
 function longHere(L){for(var pass2=0;pass2<2;pass2++)for(var dir=0;dir<4;dir++)for(var side=0;side<2;side++){if(!swOk(L,dir,side)||(!pass2&&onLad(L,dir,true)))continue;var lg=longTry(L,dir,side);if(lg!=null)return[dir,side];}return null;}/* a way that keeps its foot and head off a ladder first (NEVER IN A FLIGHT'S WAY) */
 SL.forEach(function(L){if(L.fixed||L.long||L.kind!=='stair'||KEEPS)return;
  var got=longHere(L),ox=L.x,oy=L.y;
  if(!got){var ra=occ.get(ck(ox,oy,L.z)),rb=occ.get(ck(ox,oy,L.z+1)),zq=L.z;
   if(ra&&rb&&!byCell.get(ck(ox,oy,zq-1))&&!byCell.get(ck(ox,oy,zq+1))){byCell.delete(ck(ox,oy,zq));vertAt.delete(ck(ox,oy,zq));/* a stacked flight stays where it is */
    for(var cy=ra.y;cy<ra.y+ra.d&&!got;cy++)for(var cx=ra.x;cx<ra.x+ra.w&&!got;cx++){if(cx===ox&&cy===oy)continue;
     if(occ.get(ck(cx,cy,zq))!==ra||occ.get(ck(cx,cy,zq+1))!==rb||vertAt.has(ck(cx,cy,zq))||vertAt.has(ck(cx,cy,zq-1))||vertAt.has(ck(cx,cy,zq+1))||claimed.has(ck(cx,cy,zq))||claimed.has(ck(cx,cy,zq+1))||holesSet.has(cx+','+cy+','+(zq+1))||holesSet.has(cx+','+cy+','+zq))continue;
     L.x=cx;L.y=cy;got=longHere(L);}
    if(!got){L.x=ox;L.y=oy;}if(L.x!==ox||L.y!==oy)changed++;vertAt.add(ck(L.x,L.y,zq));byCell.set(ck(L.x,L.y,zq),L);}}
  /* OPENED UP: where it is a wall behind the cube the flight would start in that stops it (footwall in longTry) and a
     room is on the other side, that wall becomes a doorway, so the flight has its run-up. Rooms gain a way through */
  if(!got&&OPEN&&L.x===ox&&L.y===oy)for(var od=0;od<4&&!got;od++)for(var os=0;os<2&&!got;os++){if(!swOk(L,od,os))continue;
   var osg=od%2===0?1:-1,ohi=od<2?[osg,0]:[0,osg],fx=L.x-ohi[0],fy=L.y-ohi[1],gx=fx-ohi[0],gy=fy-ohi[1],zq2=L.z;
   var fa=occ.get(ck(fx,fy,zq2)),gc=occ.get(ck(gx,gy,zq2));if(!fa||!gc||gc===fa||gc.kind==='void'||pass(fx,fy,zq2,-ohi[0],-ohi[1]))continue;
   if(vertAt.has(ck(gx,gy,zq2))||vertAt.has(ck(gx,gy,zq2-1))||holesSet.has(gx+','+gy+','+zq2))continue;/* nothing climbing or open on the far side of the new doorway */
   var okey=bkey([fx,fy,zq2],[gx,gy,zq2]),ow=walls[okey],olink={kind:'door',a:fa.id,b:gc.id,key:okey};
   walls[okey]='door';doors.set(okey,olink);
   if(longTry(L,od,os)!=null){got=[od,os];m.walls=walls;m.links.push(olink);changed++;}
   else{if(ow===undefined)delete walls[okey];else walls[okey]=ow;doors.delete(okey);}}
  /* OPENED UP, the other way: the cube behind is another room's (on either floor). The wall between it and the flight's
     cube is taken down on that floor (none, a way through), so the flight starts in the next room */
  if(!got&&OPEN&&L.x===ox&&L.y===oy)for(var jd=0;jd<4&&!got;jd++)for(var js=0;js<2&&!got;js++){if(!swOk(L,jd,js))continue;
   var jsg=jd%2===0?1:-1,jhi=jd<2?[jsg,0]:[0,jsg],ex=L.x-jhi[0],ey=L.y-jhi[1],jz=L.z,ja=occ.get(ck(L.x,L.y,jz)),jb=occ.get(ck(L.x,L.y,jz+1)),ea=occ.get(ck(ex,ey,jz)),eb=occ.get(ck(ex,ey,jz+1));
   if(!ja||!jb||!ea||!eb||ea.kind==='void'||eb.kind==='void'||ea.h!==1||eb.h!==1||(ea===ja&&eb===jb)||ea===eb)continue;
   var made=[];[[jz,ja,ea],[jz+1,jb,eb]].forEach(function(q){if(q[1]===q[2])return;var k=bkey([L.x,L.y,q[0]],[ex,ey,q[0]]);made.push({k:k,w:walls[k],d:doors.get(k)});walls[k]='none';if(!doors.get(k))doors.set(k,{kind:'door',a:q[1].id,b:q[2].id,key:k});JOIN.add(k);});
   if(longTry(L,jd,js)!=null){got=[jd,js];m.walls=walls;made.forEach(function(q){if(!q.d)m.links.push(doors.get(q.k));});changed++;}
   else made.forEach(function(q){if(q.w===undefined)delete walls[q.k];else walls[q.k]=q.w;if(!q.d)doors.delete(q.k);JOIN.delete(q.k);});}
  if(got){if((L.dir|0)!==got[0]||(L.side|0)!==got[1]){L.dir=got[0];L.side=got[1];changed++;}setLong(L,true);}
  /* still no room for a long flight (a hall two storeys tall, a doorway beside it, another flight or ladder in the way):
     a ladder, as the tightest flights already are (ladderize), never a 56 degree flight */
  else if(FINAL){L.kind='ladder';delete L.long;byCell.delete(ck(L.x,L.y,L.z));changed++;}});
 /* ladders: against a real wall on both floors where there is one, never in a doorway, clear of any staircase that
    shares the column, and in line with a ladder directly below */
 var LL=(m.links||[]).filter(function(l){return l.kind==='ladder';}).sort(function(a,b){return a.z-b.z||a.y-b.y||a.x-b.x;}),ladAt=new Map();
 function hit(a,b){return a[0]<b[2]-.01&&b[0]<a[2]-.01&&a[1]<b[3]-.01&&b[1]<a[3]-.01;}
 /* NEVER IN A FLIGHT'S WAY, where a ladder cannot be moved out of a flight's landing (spaceLadders): the strip a flight is
    walked onto at its foot and off at its head, its band carried on across the cube before it and the cube past it */
 var LS=[];(m.links||[]).forEach(function(F){if(F.kind!=='stair'||F.gone||stairTurn(F))return;var dv=STAIR_DV[F.dir|0],b=stairBand(F),o=F.long?2:1;
  LS.push({x:F.x-o*dv[0],y:F.y-o*dv[1],z:F.z,r:[b[0]-o*dv[0],b[1]-o*dv[1],b[2]-o*dv[0],b[3]-o*dv[1]]});LS.push({x:F.x+dv[0],y:F.y+dv[1],z:F.z+1,r:[b[0]+dv[0],b[1]+dv[1],b[2]+dv[0],b[3]+dv[1]]});});
 LL.forEach(function(L){
  var k0=ck(L.x,L.y,L.z);if(L.fixed){ladAt.set(k0,L);return;}
  var best=null,bs=1e9,orig=[L.dir|0,L.side|0],lb=ladAt.get(ck(L.x,L.y,L.z-1)),sb=byCell.get(ck(L.x,L.y,L.z-1)),sa=byCell.get(ck(L.x,L.y,L.z+1));
  for(var dir=0;dir<4;dir++)for(var side=0;side<2;side++){
   var c={x:L.x,y:L.y,z:L.z,dir:dir,side:side},I=ladderInfo(c),dv=STAIR_DV[dir],p=0,v,w;
   v=pass(L.x,L.y,L.z,dv[0],dv[1]);p+=v===2?12:v===1?7:0;          /* foot: a doorway, or no wall to stand against */
   v=pass(L.x,L.y,L.z+1,dv[0],dv[1]);p+=v===2?8:v===1?2:0;         /* head: the hatch in front of a doorway */
   w=walls[ladderWallKey(c,L.z)];if(w==='window')p+=4;else if(w==='half')p+=5;
   w=walls[ladderWallKey(c,L.z+1)];if(w==='window')p+=2;
   if(sb&&hit(I.hatch,stairBand(sb)))p+=40;                         /* foot in the well of the stairs from below */
   if(sa&&hit(I.hatch,stairBand(sa)))p+=40;                         /* hatch under the flight that starts above */
   if(LS.some(function(q){return q.x===L.x&&q.y===L.y&&(q.z===L.z||q.z===L.z+1)&&hit(I.hatch,q.r);}))p+=30;/* NEVER IN A FLIGHT'S WAY: not on the strip walked onto or off a flight */
   if(lb&&(lb.dir|0)===dir&&(lb.side|0)===side)p-=3;                /* one continuous ladder up the shaft */
   if(dir===orig[0]&&side===orig[1])p-=.5;else if(dir===orig[0]||side===orig[1])p-=.2;
   if(p<bs){bs=p;best=[dir,side];}}
  if(best[0]!==orig[0]||best[1]!==orig[1]){L.dir=best[0];L.side=best[1];changed++;}
  ladAt.set(k0,L);
 });
 /* A TURN AT A LANDING is kept only by a flight left where and as it was, and still long (doglegize chose it there) */
 TW.forEach(function(q){var L=q[0];if(L.kind!=='stair'||!L.long||L.x!==q[1]||L.y!==q[2]||(L.dir|0)!==q[3]||(L.side|0)!==q[4]){delete L.turn;changed++;}});
 return changed;
}
/* A TURN AT A LANDING (STAIR_DOG): settings.dogleg, how many in a hundred of the long flights that can take a turn take
   one (picked by the flight's place and the seed). One can where the cube beside the one before its own (stairFoot, A),
   on the room's side, is the same room's floor on the lower floor, with no stair, ladder, pad or opening in it and no
   wall between; where the back of that cube is not a doorway (the landing stands against it); and never on a chute or
   a ramp, or under a slab over .13 (the landing's headroom). Off (0) unless a building asks: no level changes.
   Nor where the start or the goal cube is one of its cubes (a level's ends, settings.lv.ends): a run puts the ball in
   the middle of the start cube, which the first run or the second run's side would take (seen 2026-11-22, level 2) */
function doglegize(m,s){var pc=+((s&&s.dogleg)||0);if(!(pc>0)||clampF(s.slab==null?.1:s.slab,.03,.35)>.13)return 0;
 var AR=s.arch||null,rooms=(m.rooms||[]).filter(function(r){return r.kind!=='void';}),occ=buildOcc(rooms),walls=m.walls||{},busy=new Set(),doors=new Set(),n=0,END=new Set();
 ((s.lv&&s.lv.ends)||[]).forEach(function(c){if(c)END.add(ck(c[0],c[1],c[2]));});[m.start,m.goal].forEach(function(c){if(c)END.add(ck(c.x,c.y,c.z));});
 (m.links||[]).forEach(function(l){if(l.kind==='door'){doors.add(l.key);return;}if(l.x==null)return;var cs=[[l.x,l.y]];if(l.kind==='stair'&&l.long)cs.push(stairExt(l));if(stairTurn(l))cs.push(stairFoot(l));
  cs.forEach(function(c){busy.add(ck(c[0],c[1],l.z));busy.add(ck(c[0],c[1],l.z+1));});});
 (m.holes||[]).forEach(function(h){busy.add(String(h));});
 var nearLad=new Set();(m.links||[]).forEach(function(l){if(l.kind!=='ladder'||l.gone)return;for(var dz=0;dz<2;dz++)for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++)nearLad.add(ck(l.x+dx,l.y+dy,l.z+dz));});/* NO LADDER BESIDE A STAIR (spaceLadders): no landing beside one */
 var open=function(k){var w=walls[k];return w===undefined||w==='none';},shut=function(k){var w=walls[k];return !doors.has(k)&&w!=='door'&&w!=='none'&&w!=='slot';};
 (m.links||[]).filter(function(l){return l.kind==='stair'&&l.long&&!l.chute&&!l.turn&&!stairRamp(l,AR);}).sort(function(a,b){return a.z-b.z||a.y-b.y||a.x-b.x;}).forEach(function(L){
  var h=2166136261,k='D:'+L.x+','+L.y+','+L.z+','+(L.dir|0)+'#'+(s.seed||'');for(var i=0;i<k.length;i++){h^=k.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h>>>=0;if(h%100>=pc)return;
  var e=stairExt(L),A=stairFoot(L),z=L.z,dv=STAIR_DV[L.dir|0],ra=occ.get(ck(e[0],e[1],z));
  if(!ra||occ.get(ck(A[0],A[1],z))!==ra||busy.has(ck(A[0],A[1],z))||nearLad.has(ck(A[0],A[1],z))||nearLad.has(ck(A[0],A[1],z+1))||!open(bkey([e[0],e[1],z],[A[0],A[1],z])))return;
  if([e,[L.x,L.y]].some(function(c){return END.has(ck(c[0],c[1],z))||END.has(ck(c[0],c[1],z+1));}))return;
  var bq=[e[0]-dv[0],e[1]-dv[1]],rb=occ.get(ck(bq[0],bq[1],z));if(rb&&rb!==ra&&!shut(bkey([e[0],e[1],z],[bq[0],bq[1],z])))return;
  L.turn=1;busy.add(ck(A[0],A[1],z));n++;});
 return n;}
/* a share of the generated staircases become ladders, the tightest spots first. It draws from its own random
   stream, so the building itself is the same with or without them */
/* After everything else: a flight that still has a doorway against its side, on either floor, blocks that doorway (this
   happens where a stacked flight has to follow the one below). It becomes a ladder, which stands in a corner. */
function unblockStairs(m){
 var rooms=(m.rooms||[]).filter(function(r){return r.kind!=='void';}),occ=buildOcc(rooms),doors=new Map(),n=0;
 (m.links||[]).forEach(function(l){if(l.kind==='door')doors.set(l.key,l);});
 function door(x,y,z,dx,dy){var a=occ.get(ck(x,y,z)),b=occ.get(ck(x+dx,y+dy,z));if(!a||!b||a===b)return false;var L=doors.get(bkey([x,y,z],[x+dx,y+dy,z]));return !!L&&((L.a===a.id&&L.b===b.id)||(L.a===b.id&&L.b===a.id));}
 (m.links||[]).forEach(function(L){if(L.kind!=='stair'||L.fixed)return;var d=L.dir|0,pp=d<2?[0,L.side?1:-1]:[L.side?1:-1,0];
  if(door(L.x,L.y,L.z,pp[0],pp[1])||door(L.x,L.y,L.z+1,pp[0],pp[1])){L.kind='ladder';delete L.long;n++;}});
 return n;
}
function ladderize(m,s){
 var share=clampF(s.ladders==null?0:+s.ladders,0,1),st=m.links.filter(function(l){return l.kind==='stair';});if(!st.length)return 0;
 var R=makeRng(s.seed+'::ladders'),by=new Map(),total=st.length,n=0;m.rooms.forEach(function(r){by.set(r.id,r);});
 /* a flight that starts in the cube where another one arrives, in a room one cube wide: the well and the flight fill the
    width between them and cut the rest of the room off. That one is a ladder whatever the slider says */
 var stAt=new Set();st.forEach(function(l){stAt.add(ck(l.x,l.y,l.z));});
 st.forEach(function(l){var r=by.get(l.a);if(r&&Math.min(r.w,r.d)===1&&stAt.has(ck(l.x,l.y,l.z-1))){l.kind='ladder';delete l.long;n++;}});
 if(!(share>0))return n;
 function cube(r){return !!r&&r.w===1&&r.d===1;}
 function tight(l){var a=by.get(l.a),b=by.get(l.b),k=0;if(a&&Math.min(a.w,a.d)===1)k++;if(b&&Math.min(b.w,b.d)===1)k++;return k;}
 /* a flight that is still steep and sits in a single-cube room is the worst kind to walk: those all become ladders */
 st.forEach(function(l){if(l.kind==='stair'&&!l.long&&(cube(by.get(l.a))||cube(by.get(l.b)))){l.kind='ladder';n++;}});
 /* then the slider's share of all the vertical links, steep and tight ones first, long gentle flights last */
 var want=Math.round(total*share)-n;
 if(want>0)st.filter(function(l){return l.kind==='stair';}).map(function(l){return{l:l,k:R.f()-tight(l)*.6+(l.long?1.5:0)};}).sort(function(a,b){return a.k-b.k;}).slice(0,want).forEach(function(q){q.l.kind='ladder';delete q.l.long;n++;});
 return n;
}
/* NO LADDER BESIDE A STAIR (owner, 2026-11-23, of a ladder standing in the cube next to a spiral stair: "new rule"). A
   ladder has no flight and no other ladder in any of the eight cubes round it, on its own floor or the one above (a
   flight's cubes: its own, the one before it when it is long, the landing when it turns). It runs before archize, where
   some ladders become spiral stairs, so a spiral never stands beside a ladder either. A ladder that breaks the rule is
   moved to the nearest cube the same two rooms share that keeps it, clear of holes, pads and a level's ends; failing
   that it is dropped where its two rooms are joined another way; failing that it is left. A building made by hand
   (fixed) is left as it is. Story buildings had none beside a stair when this came in, so they are unchanged.
   NEVER IN A FLIGHT'S WAY (owner, 2026-11-23, of a ramp in Endless whose foot ran through a doorway into the cube a
   ladder came up in: "need a rule so this doesn't happen"). A ladder that is left (no clear cube, no other way between
   its rooms) still stands in no cube of a flight and in no cube a flight is walked onto or off by, on either of its
   floors (way): it moves to the nearest cube its two rooms share that keeps that, and no other ladder beside it */
function spaceLadders(m,s){
 var rooms=(m.rooms||[]).filter(function(r){return r.kind!=='void';}),occ=buildOcc(rooms),walls=m.walls||{},n=0,END=new Set(),holes=new Set(m.holes||[]);
 ((s&&s.lv&&s.lv.ends)||[]).forEach(function(c){if(c)END.add(ck(c[0],c[1],c[2]));});[m.start,m.goal].forEach(function(c){if(c)END.add(ck(c.x,c.y,c.z));});
 function cells(l){var cs=[[l.x,l.y]];if(l.kind==='stair'&&l.long)cs.push(stairExt(l));if(stairTurn(l))cs.push(stairFoot(l));return cs;}
 function taken(skip){var V=new Set(),P=new Set();(m.links||[]).forEach(function(l){if(l===skip||l.gone||l.x==null)return;
  if(isVert(l))cells(l).forEach(function(c){V.add(ck(c[0],c[1],l.z));V.add(ck(c[0],c[1],l.z+1));});else P.add(ck(l.x,l.y,l.z));});return{V:V,P:P};}
 function clear(T,x,y,z){for(var dz=0;dz<2;dz++)for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++)if(T.V.has(ck(x+dx,y+dy,z+dz)))return false;return true;}
 /* a FLIGHT'S WAY (W): its cubes on both its floors, the cube walked onto it at the foot (before its lowest cube, on its
    own floor), the cube walked off it at the head (past its top cube, on the floor above), and all four round a turn's
    foot. L: the cubes of the other ladders, which keep their eight cubes round as before */
 function way(skip){var W=new Set(),Lc=new Set();(m.links||[]).forEach(function(l){if(l===skip||l.gone||l.x==null)return;
  if(l.kind==='ladder'){Lc.add(ck(l.x,l.y,l.z));Lc.add(ck(l.x,l.y,l.z+1));return;}if(l.kind!=='stair')return;
  var dv=STAIR_DV[l.dir|0],f=l.long?stairExt(l):[l.x,l.y];cells(l).forEach(function(c){W.add(ck(c[0],c[1],l.z));W.add(ck(c[0],c[1],l.z+1));});
  W.add(ck(f[0]-dv[0],f[1]-dv[1],l.z));W.add(ck(l.x+dv[0],l.y+dv[1],l.z+1));
  if(stairTurn(l)){var t=stairFoot(l);DIR4.forEach(function(d){W.add(ck(t[0]+d[0],t[1]+d[1],l.z));});}});return{W:W,L:Lc};}
 function joined(L){var adj=new Map(),add=function(a,b){if(a==null||b==null||a===b)return;if(!adj.has(a))adj.set(a,[]);if(!adj.has(b))adj.set(b,[]);adj.get(a).push(b);adj.get(b).push(a);};
  (m.links||[]).forEach(function(l){if(l!==L&&!l.gone)add(l.a,l.b);});
  Object.keys(walls).forEach(function(k){if(walls[k]!=='none')return;var q=parseKey(k),c=keyCells(q.ax,q.P,q.a,q.z),r1=occ.get(ck(c[0][0],c[0][1],q.z)),r2=occ.get(ck(c[1][0],c[1][1],q.z));if(r1&&r2)add(r1.id,r2.id);});
  var seen=new Set([L.a]),st=[L.a];while(st.length){var u=st.pop();(adj.get(u)||[]).forEach(function(v){if(!seen.has(v)){seen.add(v);st.push(v);}});}return seen.has(L.b);}
 (m.links||[]).filter(function(l){return l.kind==='ladder'&&!l.fixed&&!l.spiral&&!l.gone;}).sort(function(a,b){return a.z-b.z||a.y-b.y||a.x-b.x;}).forEach(function(L){
  var T=taken(L);if(clear(T,L.x,L.y,L.z))return;
  var z=L.z,lo=occ.get(ck(L.x,L.y,z)),up=occ.get(ck(L.x,L.y,z+1)),best=null,bd=1e9;
  if(lo&&up)for(var y=lo.y;y<lo.y+lo.d;y++)for(var x=lo.x;x<lo.x+lo.w;x++){
   if(occ.get(ck(x,y,z))!==lo||occ.get(ck(x,y,z+1))!==up)continue;
   var ks=[ck(x,y,z),ck(x,y,z+1)];if(ks.some(function(k){return holes.has(k)||END.has(k)||T.P.has(k);}))continue;
   if(!clear(T,x,y,z))continue;var d=Math.abs(x-L.x)+Math.abs(y-L.y);if(d<bd){bd=d;best=[x,y];}}
  if(best){L.x=best[0];L.y=best[1];n++;return;}
  if(joined(L)){m.links.splice(m.links.indexOf(L),1);n++;return;}
  /* NEVER IN A FLIGHT'S WAY: left beside a flight, it still moves out of the flight's cubes and landings (way) */
  var Wy=way(L),off=function(x,y){if(Wy.W.has(ck(x,y,z))||Wy.W.has(ck(x,y,z+1)))return false;for(var dz=0;dz<2;dz++)for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++)if(Wy.L.has(ck(x+dx,y+dy,z+dz)))return false;return true;};
  if(off(L.x,L.y))return;best=null;bd=1e9;
  if(lo&&up)for(y=lo.y;y<lo.y+lo.d;y++)for(x=lo.x;x<lo.x+lo.w;x++){
   if(occ.get(ck(x,y,z))!==lo||occ.get(ck(x,y,z+1))!==up)continue;
   ks=[ck(x,y,z),ck(x,y,z+1)];if(ks.some(function(k){return holes.has(k)||END.has(k)||T.P.has(k);}))continue;
   if(!off(x,y))continue;d=Math.abs(x-L.x)+Math.abs(y-L.y);if(d<bd){bd=d;best=[x,y];}}
  if(best){L.x=best[0];L.y=best[1];n++;}});
 return n;}
/* make room for gentle stairs: where two rooms share a single cube, a small plain room on either floor is widened by
   one cube, so the flight between them can start a cube earlier. Corridors, big rooms and symmetric buildings are left
   alone, and a room is widened once at most */
function growForStairs(G,bx,by){
 var occ=G.occ,N=G.N,grown=new Set(),vert=new Set(),n=0;bx=bx==null?N:bx;by=by==null?N:by;/* bx, by: the source part of a symmetric building */
 G.links.forEach(function(l){if(l.kind==='stair')vert.add(ck(l.x,l.y,l.z));});
 function busy(x,y,z){return vert.has(ck(x,y,z))||vert.has(ck(x,y,z-1))||vert.has(ck(x,y,z+1));}
 function strip(r,d){var c=[],x,y,z;if(d[0]){x=d[0]>0?r.x+r.w:r.x-1;for(y=r.y;y<r.y+r.d;y++)for(z=r.z;z<r.z+r.h;z++)c.push([x,y,z]);}else{y=d[1]>0?r.y+r.d:r.y-1;for(x=r.x;x<r.x+r.w;x++)for(z=r.z;z<r.z+r.h;z++)c.push([x,y,z]);}return c;}
 function freeC(c){return c[0]>=0&&c[1]>=0&&c[0]<bx&&c[1]<by&&!occ.has(ck(c[0],c[1],c[2]))&&(!G.mask||G.mask(c[0],c[1],c[2]));}
 function grow(r,d,need){if(!r||r.kind||(r.type||'room')!=='room'||grown.has(r.id))return false;var c=strip(r,d);
  if(c.length>3||!c.every(freeC)||!c.some(function(q){return q[0]===need[0]&&q[1]===need[1]&&q[2]===need[2];}))return false;
  if(d[0]){r.w++;if(d[0]<0)r.x--;}else{r.d++;if(d[1]<0)r.y--;}
  c.forEach(function(q){occ.set(ck(q[0],q[1],q[2]),r);});grown.add(r.id);n++;return true;}
 G.links.forEach(function(l){if(l.kind!=='stair')return;var a=occ.get(ck(l.x,l.y,l.z)),b=occ.get(ck(l.x,l.y,l.z+1));if(!a||!b||a===b||a.h!==1)return;
  var i,d,nx,ny;
  for(i=0;i<4;i++){d=DIR4[i];nx=l.x+d[0];ny=l.y+d[1];if(occ.get(ck(nx,ny,l.z))===a&&occ.get(ck(nx,ny,l.z+1))===b&&!busy(nx,ny,l.z))return;}/* already has room */
  for(i=0;i<4;i++){d=DIR4[i];nx=l.x+d[0];ny=l.y+d[1];if(busy(nx,ny,l.z))continue;
   if(occ.get(ck(nx,ny,l.z))===a&&grow(b,d,[nx,ny,l.z+1]))return;
   if(occ.get(ck(nx,ny,l.z+1))===b&&grow(a,d,[nx,ny,l.z]))return;}
 });
 return n;
}
/* ---------------- ROOMY ----------------
 settings.roomy (0 to 1, 0 in the studio): larger spaces for the game's moves. Rooms one cube wide grow sideways into
 free cubes, and rooms and corridors with nothing above them become two storeys high (a gallery: a wall to run along, or
 in a corridor a shaft to kick up). Own random stream, so a maze without it is unchanged. */
function roomyGrow(G){var amt=clampF(G.s.roomy==null?0:+G.s.roomy,0,1);if(!(amt>0))return 0;
 var R=makeRng(G.s.seed+'::roomy'),occ=G.occ,N=G.N,n=0,vert=new Set();
 G.links.forEach(function(l){if(l.kind&&l.kind!=='door')vert.add(ck(l.x,l.y,l.z));});
 function freeC(x,y,z){return x>=0&&y>=0&&x<N&&y<N&&z<G.L&&!occ.has(ck(x,y,z))&&(!G.mask||G.mask(x,y,z));}
 G.rooms.slice().sort(function(a,b){return a.id-b.id;}).forEach(function(r){if(r.kind||r.type==='bridge')return;var k1=R.f(),k2=R.f(),k3=R.f(),x,y,z;
  /* wider: a plain room one cube across takes the strip beside it */
  if((r.type||'room')==='room'&&Math.min(r.w,r.d)===1&&k1<amt){var ds=r.w===1?[[1,0],[-1,0]]:[[0,1],[0,-1]];if(k3<.5)ds.reverse();
   for(var di=0;di<2;di++){var d=ds[di],c=[];if(d[0]){x=d[0]>0?r.x+r.w:r.x-1;for(y=r.y;y<r.y+r.d;y++)for(z=r.z;z<r.z+r.h;z++)c.push([x,y,z]);}else{y=d[1]>0?r.y+r.d:r.y-1;for(x=r.x;x<r.x+r.w;x++)for(z=r.z;z<r.z+r.h;z++)c.push([x,y,z]);}
    if(c.length>6||!c.every(function(q){return freeC(q[0],q[1],q[2]);}))continue;
    if(d[0]){r.w++;if(d[0]<0)r.x--;}else{r.d++;if(d[1]<0)r.y--;}c.forEach(function(q){occ.set(ck(q[0],q[1],q[2]),r);});n++;break;}}
  /* taller: nothing over any of its cubes, and nothing of its own going up */
  if(r.h===1&&k2<amt*.7){var ok=true;for(y=r.y;y<r.y+r.d&&ok;y++)for(x=r.x;x<r.x+r.w&&ok;x++)if(!freeC(x,y,r.z+1)||vert.has(ck(x,y,r.z)))ok=false;
   if(ok){r.h=2;for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++)occ.set(ck(x,y,r.z+1),r);n++;}}});
 return n;}
/* slots: low openings (wall kind 'slot') between two rooms on the same floor where there is no doorway, for sliding
   through. Always an extra way, never the only one: the solver sees a slot as a wall. */
function slotize(m,s){var amt=clampF(s.roomy==null?0:+s.roomy,0,1);if(!(amt>0)||(s.lv&&s.lv.slots===0))return 0;/* a level's recipe can leave slots out */
 var R=makeRng(s.seed+'::slots'),occ=buildOcc(m.rooms.filter(function(r){return r.kind!=='void';})),doors=new Set(),busy=new Set(),n=0,seen=new Set();if(!m.walls)m.walls={};
 (m.links||[]).forEach(function(l){if(l.kind==='door')doors.add(l.key);else{busy.add(ck(l.x,l.y,l.z));busy.add(ck(l.x,l.y,l.z+1));if(l.long&&l.kind==='stair'){var e=stairExt(l);busy.add(ck(e[0],e[1],l.z));busy.add(ck(e[0],e[1],l.z+1));}}});
 (m.holes||[]).forEach(function(h){busy.add(h);});
 m.rooms.slice().sort(function(a,b){return a.id-b.id;}).forEach(function(r){if(r.kind==='void'||r.type==='bridge')return;var z=r.z;
  for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)for(var d=0;d<2;d++){var c=[x+DIR4[d][0],y+DIR4[d][1],z],o=occ.get(ck(c[0],c[1],z));
   if(!o||o===r||o.z!==z||o.type==='bridge')continue;var key=bkey([x,y,z],c);if(seen.has(key))continue;seen.add(key);var k=R.f();
   if(doors.has(key)||m.walls[key]!==undefined||busy.has(ck(x,y,z))||busy.has(ck(c[0],c[1],z)))continue;
   if(k<amt*.22){m.walls[key]='slot';n++;}}});
 return n;}
function generate(settings){
 var s={};for(var k in DEFAULTS)s[k]=DEFAULTS[k];if(settings)for(var k2 in settings)if(settings[k2]!==undefined)s[k2]=settings[k2];
 if(!MODES[s.mode])s.mode='cluster';
 if(!FOOTPRINTS[s.footprint])s.footprint='square';if(!SYMS[s.symmetry])s.symmetry='none';
 s.grid=clampI(s.grid,3,20);s.levels=clampI(s.levels,1,12);s.corridor=clampI(s.corridor,2,10);
 ['density','complexity','variation','conn','vconn','ladders','pads','openWalls'].forEach(function(n){s[n]=clampF(s[n],0,1);});
 s.slab=clampF(s.slab,.03,.35);s.seed=String(s.seed==null?'':s.seed);
 var relax=0;
 for(var attempt=0;attempt<6;attempt++){
  var G={s:s,N:s.grid,L:s.levels,rng:makeRng(s.seed+'::'+s.mode+(attempt?'#'+attempt:'')),occ:new Map(),rooms:[],nextId:1,frames:[],links:[]};
  G.mask=(relax>=2||SHAPE_EXEMPT[s.mode])?null:maskFn(s.footprint,s.grid);
  GEN[s.mode](G);
  var symOn=relax>=1?false:symSource(G);
  if(G.rooms.length<2&&(G.mask||symOn||G.sym)&&relax<2){relax++;continue;}
  if(!G.rooms.length)continue;
  if(!G.ownLinks)connect(G);
  if(symOn){/* widen and place stairs in the source part, so every mirrored copy gets the same */
   growForStairs(G,G.sym.h,G.sym.sym==='mirror'?G.N:G.sym.h);fixStairs({rooms:G.rooms,links:G.links,walls:{},holes:[]},{relocate:true});symMirror(G);}
  bridgeComponents(G);pruneUnreachable(G);if(!symOn&&!G.sym){growForStairs(G);roomyGrow(G);}assignExterior(G);
  if(G.rooms.length<3&&(G.mask||symOn)&&relax<2){relax++;continue;}
  if(G.rooms.length){var out={version:1,settings:s,rooms:G.rooms,links:G.links,walls:G.walls,frames:G.frames,nextId:G.nextId};fixStairs(out,{relocate:!symOn});ladderize(out,s);fixStairs(out);if(unblockStairs(out))fixStairs(out);if(padize(out,s))fixStairs(out);if(spaceLadders(out,s))fixStairs(out);/* NO LADDER BESIDE A STAIR */slotize(out,s);archize(out,s);doglegize(out,s);/* A TURN AT A LANDING: only with settings.dogleg *//* a game level's recipe (settings.lv) may name its own start and goal cubes */if(s.lv&&s.lv.ends){out.start={x:s.lv.ends[0][0],y:s.lv.ends[0][1],z:s.lv.ends[0][2]};out.goal={x:s.lv.ends[1][0],y:s.lv.ends[1][1],z:s.lv.ends[1][2]};}return out;}
 }
 return{version:1,settings:s,rooms:[{id:1,x:Math.floor(s.grid/2),y:Math.floor(s.grid/2),z:0,w:1,d:1,h:1,type:'room'}],links:[],walls:{},frames:[],nextId:2};
}

/* ---------------- MODEL EDITING ---------------- */
function getRoom(m,id){for(var i=0;i<m.rooms.length;i++)if(m.rooms[i].id===id)return m.rooms[i];return null;}
function fitsModel(m,x,y,z,w,d,h,ignore){if(x<0||y<0||z<0||x+w>BOUND||y+d>BOUND||z+h>ZBOUND)return false;var occ=buildOcc(m.rooms);for(var k=z;k<z+h;k++)for(var j=y;j<y+d;j++)for(var i=x;i<x+w;i++){var r=occ.get(ck(i,j,k));if(r&&r.id!==ignore)return false;}return true;}
function addRoomAt(m,x,y,z,w,d,h,type){if(!fitsModel(m,x,y,z,w,d,h))return null;var r={id:m.nextId++,x:x,y:y,z:z,w:w,d:d,h:h,type:type||'room'};m.rooms.push(r);return r;}
function removeRoom(m,id){m.rooms=m.rooms.filter(function(r){return r.id!==id;});m.links=m.links.filter(function(l){return l.a!==id&&l.b!==id;});}
function validateLinks(m){
 var occ=buildOcc(m.rooms),seen=new Set();
 validateHoles(m,occ);
 m.links=m.links.filter(function(L){
  if(L.kind==='door'){var q=parseKey(L.key),c=keyCells(q.ax,q.P,q.a,q.z),r1=occ.get(ck(c[0][0],c[0][1],c[0][2])),r2=occ.get(ck(c[1][0],c[1][1],c[1][2]));if(!r1||!r2||r1===r2)return false;if(seen.has(L.key))return false;seen.add(L.key);return(r1.id===L.a&&r2.id===L.b)||(r1.id===L.b&&r2.id===L.a);}
  if(isVert(L)){var lo=occ.get(ck(L.x,L.y,L.z)),up=occ.get(ck(L.x,L.y,L.z+1));var sk='S'+ck(L.x,L.y,L.z);if(seen.has(sk))return false;seen.add(sk);return !!(lo&&up&&lo!==up&&lo.id===L.a&&up.id===L.b&&lo.z+lo.h-1===L.z&&up.z===L.z+1);}
  if(isPad(L)){var plo=occ.get(ck(L.x,L.y,L.z)),pup=occ.get(ck(L.x,L.y,L.z+1)),pk='S'+ck(L.x,L.y,L.z);if(seen.has(pk))return false;seen.add(pk);
   if(!(plo&&pup&&plo!==pup&&plo.id===L.a&&pup.id===L.b&&plo.z===L.z&&plo.h===1&&pup.z===L.z+1))return false;
   var phk=L.x+','+L.y+','+(L.z+1);if(m.holes.indexOf(phk)<0)m.holes.push(phk);return true;}/* a pad always has its opening above */
  return false;
 });
}
/* floor openings: 'x,y,z' = the floor of level z is open at that cell (z>=1, a room's base floor, not over a stair) */
function validateHoles(m,occ){
 if(!Array.isArray(m.holes)){m.holes=[];return;}occ=occ||buildOcc(m.rooms);
 var st=new Set((m.links||[]).filter(isVert).map(function(l){return ck(l.x,l.y,l.z);})),seen=new Set();
 m.holes=m.holes.filter(function(h){if(seen.has(h))return false;seen.add(h);var c=h.split(',').map(Number);if(c[2]<1)return false;var r=occ.get(ck(c[0],c[1],c[2]));if(!r||r.kind==='void'||r.z!==c[2])return false;return !st.has(ck(c[0],c[1],c[2]-1));});
}
function toggleHole(m,x,y,z){
 if(!Array.isArray(m.holes))m.holes=[];var k=x+','+y+','+z,i=m.holes.indexOf(k);
 if(i>=0){m.holes.splice(i,1);return{ok:true,msg:'Floor closed'};}
 if(z<1)return{ok:false,msg:'The ground floor has nothing below it'};
 var occ=buildOcc(m.rooms),r=occ.get(ck(x,y,z));if(!r||r.z!==z)return{ok:false,msg:'Holes go in a room’s floor'};
 if((m.links||[]).some(function(l){return isVert(l)&&l.x===x&&l.y===y&&l.z===z-1;}))return{ok:false,msg:'There is already a stairwell or ladder hatch here'};
 m.holes.push(k);var below=null;for(var zz=z-1;zz>=0&&!below;zz--)below=occ.get(ck(x,y,zz));
 return{ok:true,msg:below?'Floor opening · drops to room '+below.id:'Floor opening · drops to the ground'};
}
function linkCandidates(m,A,B){
 var occ=buildOcc(m.rooms),h=[],v=[];
 for(var z=A.z;z<A.z+A.h;z++)for(var y=A.y;y<A.y+A.d;y++)for(var x=A.x;x<A.x+A.w;x++){
  [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].forEach(function(c){if(occ.get(ck(c[0],c[1],z))===B)h.push(bkey([x,y,z],[c[0],c[1],z]));});
  if(z===A.z+A.h-1&&occ.get(ck(x,y,z+1))===B&&B.z===z+1)v.push({lo:A,up:B,x:x,y:y,z:z});
  if(z===A.z&&occ.get(ck(x,y,z-1))===B&&B.z+B.h-1===z-1)v.push({lo:B,up:A,x:x,y:y,z:z-1});
 }
 return{h:h,v:v};
}
function toggleLink(m,aId,bId){
 if(aId===bId)return{ok:false,msg:'Pick a different room'};
 var ex=m.links.filter(function(l){return(l.a===aId&&l.b===bId)||(l.a===bId&&l.b===aId);});
 if(ex.length){m.links=m.links.filter(function(l){return ex.indexOf(l)<0;});ex.forEach(function(l){if(l.kind==='door')delete m.walls[l.key];});return{ok:true,msg:'Rooms disconnected'};}
 var A=getRoom(m,aId),B=getRoom(m,bId);if(!A||!B)return{ok:false,msg:'Room not found'};
 var c=linkCandidates(m,A,B);
 if(c.h.length){var key=c.h[Math.floor(c.h.length/2)];delete m.walls[key];m.links.push({kind:'door',a:aId,b:bId,key:key});return{ok:true,msg:'Doorway created'};}
 var stairCells=new Set(m.links.filter(isVert).map(function(l){return ck(l.x,l.y,l.z);}));
 for(var i=0;i<c.v.length;i++){var q=c.v[i];if(stairCells.has(ck(q.x,q.y,q.z)))continue;m.links.push({kind:'stair',a:q.lo.id,b:q.up.id,x:q.x,y:q.y,z:q.z,dir:0,side:0});return{ok:true,msg:'Staircase added'};}
 return{ok:false,msg:'Rooms are not adjacent — move them together or add a corridor'};
}
function cycleWall(m,key,cur){
 var order={full:'door',door:'window',window:'half',half:'none',none:'full'};
 var next=order[cur]||'door';
 var q=parseKey(key),c=keyCells(q.ax,q.P,q.a,q.z),occ=buildOcc(m.rooms);
 var r1=occ.get(ck(c[0][0],c[0][1],c[0][2])),r2=occ.get(ck(c[1][0],c[1][1],c[1][2]));
 m.walls[key]=next;
 if(r1&&r2&&r1!==r2){
  var has=m.links.some(function(l){return l.kind==='door'&&l.key===key;});
  if((next==='door'||next==='none')&&!has)m.links.push({kind:'door',a:r1.id,b:r2.id,key:key});
  if(!(next==='door'||next==='none')&&has)m.links=m.links.filter(function(l){return !(l.kind==='door'&&l.key===key);});
 }
 return next;
}
function setKind(m,id,kind){
 var r=getRoom(m,id);if(!r)return{ok:false,msg:'Room not found'};
 if(kind==='stair'||kind==='ladder')return addStairUp(m,id,kind);
 if(kind==='auto'){delete r.kind;delete r.shape;delete r.arms;return{ok:true,msg:'Room #'+id+' → auto'};}
 if(kind==='room'||kind==='void'){r.kind=kind;delete r.shape;delete r.arms;return{ok:true,msg:'Room #'+id+' → '+(kind==='room'?'room':'void frame')};}
 if(!SHAPE_MASK[kind])return{ok:false,msg:'Unknown cube kind'};
 if(r.h!==1||(r.w!==1&&r.d!==1))return{ok:false,msg:'Hallway pieces need a room 1 cube wide and 1 tall'};
 if(r.w!==1||r.d!==1){if(kind!=='hall')return{ok:false,msg:'Corner, T, cross and dead-end pieces fit single cubes'};r.kind='hall';delete r.shape;delete r.arms;return{ok:true,msg:'Room #'+id+' → hallway run'};}
 if(m.links.some(function(L){return isVert(L)&&L.x===r.x&&L.y===r.y&&(L.z===r.z||L.z+1===r.z);}))return{ok:false,msg:'This cube holds a staircase or ladder, so it stays a room'};
 var occ=buildOcc(m.rooms),c=[r.x,r.y,r.z],base=SHAPE_MASK[kind],mask=base;
 var nb=DIR4.map(function(d){var nc=[c[0]+d[0],c[1]+d[1],c[2]],q=occ.get(ck(nc[0],nc[1],nc[2]))||null;if(q&&q.kind==='void')q=null;var key=bkey(c,nc),w=m.walls[key],lk=!!q&&m.links.some(function(L){return L.kind==='door'&&L.key===key;});return{q:q,key:key,open:!!q&&(w==='door'||w==='none'||(w===undefined&&lk))};});
 if(r.kind==='hall'&&r.shape===kind&&r.arms!=null){mask=r.arms;for(var k=1;k<4;k++){var cd=rotMask(r.arms,k);if(cd!==r.arms){mask=cd;break;}}}
 else{var best=-1e9;for(var k2=0;k2<4;k2++){var mm=rotMask(base,k2),sc=0;for(var i=0;i<4;i++){if(mm&(1<<i))sc+=(nb[i].q?2:0)+(nb[i].open?1:0);else if(nb[i].open)sc-=.5;}if(sc>best+1e-9){best=sc;mask=mm;}}}
 r.kind='hall';r.shape=kind;r.arms=mask;
 for(var j=0;j<4;j++){var it=nb[j],on=mask&(1<<j),opp=(j+2)%4;if(!it.q)continue;var q=it.q;
  if(on){if(!m.links.some(function(L){return L.kind==='door'&&L.key===it.key;}))m.links.push({kind:'door',a:r.id,b:q.id,key:it.key});delete m.walls[it.key];
   if(q.kind==='hall'&&q.arms!=null&&!(q.arms&(1<<opp))){q.arms|=1<<opp;q.shape=shapeOfMask(q.arms);}}
  else{m.links=m.links.filter(function(L){return !(L.kind==='door'&&L.key===it.key);});var w=m.walls[it.key];if(w==='door'||w==='none')delete m.walls[it.key];
   if(q.kind==='hall'&&q.arms!=null&&(q.arms&(1<<opp))){q.arms&=~(1<<opp);var sh=shapeOfMask(q.arms);if(sh)q.shape=sh;else{delete q.kind;delete q.shape;delete q.arms;}}}
 }
 return{ok:true,msg:'Room #'+id+' → '+SHAPE_NAME[kind]};
}
function tKey(k,dx,dy,dz){var n=k.slice(2).split(',').map(Number);return k[0]+':'+(n[0]+dx)+','+(n[1]+dy)+','+(n[2]+dz);}
function cellsOfRooms(rs){var set=new Set();rs.forEach(function(r){for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)set.add(ck(x,y,z));});return set;}
function keyTouches(k,cells){var q=parseKey(k),c=keyCells(q.ax,q.P,q.a,q.z);return[cells.has(ck(c[0][0],c[0][1],c[0][2])),cells.has(ck(c[1][0],c[1][1],c[1][2]))];}
function moveGroup(m,ids,dx,dy,dz){
 var set=new Set(ids),grp=m.rooms.filter(function(r){return set.has(r.id);});if(!grp.length)return false;if(!dx&&!dy&&!dz)return true;
 var occ=buildOcc(m.rooms.filter(function(r){return !set.has(r.id);}));
 for(var i=0;i<grp.length;i++){var r=grp[i],x=r.x+dx,y=r.y+dy,z=r.z+dz;if(x<0||y<0||z<0||x+r.w>BOUND||y+r.d>BOUND||z+r.h>ZBOUND)return false;
  for(var k=z;k<z+r.h;k++)for(var j=y;j<y+r.d;j++)for(var q=x;q<x+r.w;q++)if(occ.has(ck(q,j,k)))return false;}
 var cells=cellsOfRooms(grp);
 grp.forEach(function(r){r.x+=dx;r.y+=dy;r.z+=dz;});
 m.links.forEach(function(L){if(!set.has(L.a)||!set.has(L.b))return;if(L.kind==='door')L.key=tKey(L.key,dx,dy,dz);else{L.x+=dx;L.y+=dy;L.z+=dz;}});
 var nw={},moved={};for(var key in m.walls){var t=keyTouches(key,cells);if(t[0]||t[1])moved[tKey(key,dx,dy,dz)]=m.walls[key];else nw[key]=m.walls[key];}
 for(var k2 in moved)nw[k2]=moved[k2];m.walls=nw;
 ['start','goal'].forEach(function(n){var c=m[n];if(c&&cells.has(ck(c.x,c.y,c.z))){c.x+=dx;c.y+=dy;c.z+=dz;}});
 validateLinks(m);return true;
}
function setRect(m,id,x,y,z,w,d,h){var r=getRoom(m,id);if(!r)return false;if(w<1||d<1||h<1||w>12||d>12||h>6)return false;if(!fitsModel(m,x,y,z,w,d,h,id))return false;r.x=x;r.y=y;r.z=z;r.w=w;r.d=d;r.h=h;if(r.arms!=null&&(w>1||d>1||h>1)){delete r.shape;delete r.arms;}validateLinks(m);return true;}
function makeClip(m,ids){
 var set=new Set(ids),rooms=m.rooms.filter(function(r){return set.has(r.id);});if(!rooms.length)return null;
 var cells=cellsOfRooms(rooms),walls={};for(var k in m.walls){var t=keyTouches(k,cells);if(t[0]||t[1])walls[k]=m.walls[k];}
 var bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];rooms.forEach(function(r){bb[0]=Math.min(bb[0],r.x);bb[1]=Math.min(bb[1],r.y);bb[2]=Math.min(bb[2],r.z);bb[3]=Math.max(bb[3],r.x+r.w);bb[4]=Math.max(bb[4],r.y+r.d);bb[5]=Math.max(bb[5],r.z+r.h);});
 return JSON.parse(JSON.stringify({rooms:rooms,links:m.links.filter(function(L){return set.has(L.a)&&set.has(L.b);}),walls:walls,bb:bb}));
}
function placeClip(m,clip,offsets){
 if(!clip||!clip.rooms||!clip.rooms.length)return null;var bb=clip.bb,bw=bb[3]-bb[0],bd=bb[4]-bb[1],bh=bb[5]-bb[2],cand=offsets||[];
 if(!offsets)for(var k=1;k<=4;k++){cand.push([bw*k,0,0],[-bw*k,0,0],[0,bd*k,0],[0,-bd*k,0],[(bw+1)*k,0,0],[-(bw+1)*k,0,0],[0,(bd+1)*k,0],[0,-(bd+1)*k,0]);if(k===1)cand.push([0,0,bh]);}
 var occ=buildOcc(m.rooms);
 for(var c=0;c<cand.length;c++){var o=cand[c],ok=true;
  for(var i=0;i<clip.rooms.length&&ok;i++){var r=clip.rooms[i],x=r.x+o[0],y=r.y+o[1],z=r.z+o[2];if(x<0||y<0||z<0||x+r.w>BOUND||y+r.d>BOUND||z+r.h>ZBOUND){ok=false;break;}
   for(var kz=z;kz<z+r.h&&ok;kz++)for(var j=y;j<y+r.d&&ok;j++)for(var q=x;q<x+r.w;q++)if(occ.has(ck(q,j,kz))){ok=false;break;}}
  if(!ok)continue;
  var idMap=new Map(),ids=[];
  clip.rooms.forEach(function(r){var n=JSON.parse(JSON.stringify(r));n.id=m.nextId++;n.x+=o[0];n.y+=o[1];n.z+=o[2];m.rooms.push(n);idMap.set(r.id,n.id);ids.push(n.id);});
  clip.links.forEach(function(L){var n=JSON.parse(JSON.stringify(L));n.a=idMap.get(L.a);n.b=idMap.get(L.b);if(n.kind==='door')n.key=tKey(n.key,o[0],o[1],o[2]);else{n.x+=o[0];n.y+=o[1];n.z+=o[2];}m.links.push(n);});
  for(var wk in clip.walls)m.walls[tKey(wk,o[0],o[1],o[2])]=clip.walls[wk];
  validateLinks(m);return{ids:ids,offset:o};
 }
 return null;
}
function linkToRest(m,ids){
 var set=new Set(ids);if(m.links.some(function(L){return set.has(L.a)!==set.has(L.b);}))return true;
 var occ=buildOcc(m.rooms),grp=m.rooms.filter(function(r){return set.has(r.id);});
 for(var i=0;i<grp.length;i++){var r=grp[i];for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)for(var d=0;d<4;d++){var o=occ.get(ck(x+DIR4[d][0],y+DIR4[d][1],z));if(o&&!set.has(o.id)&&toggleLink(m,r.id,o.id).ok)return true;}}
 return false;
}
function moveRoom(m,id,dx,dy,dz){return moveGroup(m,[id],dx,dy,dz);}
function resizeRoom(m,id,dw,dd,dh){var r=getRoom(m,id);if(!r)return false;var w=r.w+dw,d=r.d+dd,h=r.h+dh;if(w<1||d<1||h<1||w>12||d>12||h>6)return false;if(!fitsModel(m,r.x,r.y,r.z,w,d,h,id))return false;r.w=w;r.d=d;r.h=h;if(r.arms!=null&&(w>1||d>1||h>1)){delete r.shape;delete r.arms;}validateLinks(m);return true;}
function duplicateRoom(m,id){
 var r=getRoom(m,id);if(!r)return null;
 for(var k=1;k<=4;k++){var opts=[[r.x+r.w*k,r.y,r.z],[r.x-r.w*k,r.y,r.z],[r.x,r.y+r.d*k,r.z],[r.x,r.y-r.d*k,r.z],[r.x,r.y,r.z+r.h*k]];
  for(var i=0;i<opts.length;i++){var o=opts[i];var nr=addRoomAt(m,o[0],o[1],o[2],r.w,r.d,r.h,r.type);if(nr){if(r.kind==='room'||r.kind==='void')nr.kind=r.kind;if(k===1)toggleLink(m,r.id,nr.id);return nr;}}}
 return null;
}
function addStairUp(m,id,kind){
 kind=kind==='ladder'?'ladder':'stair';var nm=kind==='ladder'?'Ladder':'Staircase';
 var r=getRoom(m,id);if(!r)return{ok:false,msg:'No room'};
 var occ=buildOcc(m.rooms),top=r.z+r.h-1;
 var stairCells=new Set(m.links.filter(isVert).map(function(l){return ck(l.x,l.y,l.z);}));
 for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var up=occ.get(ck(x,y,top+1));if(up&&up!==r&&up.z===top+1&&!stairCells.has(ck(x,y,top))){if(m.links.some(function(l){return isVert(l)&&l.a===r.id&&l.b===up.id;}))continue;m.links.push({kind:kind,a:r.id,b:up.id,x:x,y:y,z:top,dir:0,side:0});return{ok:true,msg:nm+' to room #'+up.id};}}
 for(var y2=r.y;y2<r.y+r.d;y2++)for(var x2=r.x;x2<r.x+r.w;x2++){if(stairCells.has(ck(x2,y2,top)))continue;var nr=addRoomAt(m,x2,y2,top+1,1,1,1,'room');if(nr){m.links.push({kind:kind,a:r.id,b:nr.id,x:x2,y:y2,z:top,dir:0,side:0});return{ok:true,msg:'New room above with '+nm.toLowerCase(),room:nr};}}
 return{ok:false,msg:'No space above this room'};
}
function addCorridor(m,id,dx,dy,len){
 var r=getRoom(m,id);if(!r)return{ok:false,msg:'No room'};
 var occ=buildOcc(m.rooms),z=r.z,sx,sy;
 if(dx>0){sx=r.x+r.w;sy=r.y+Math.floor((r.d-1)/2);}else if(dx<0){sx=r.x-1;sy=r.y+Math.floor((r.d-1)/2);}
 else if(dy>0){sy=r.y+r.d;sx=r.x+Math.floor((r.w-1)/2);}else{sy=r.y-1;sx=r.x+Math.floor((r.w-1)/2);}
 var cells=[],blocker=null;
 for(var k=0;k<len;k++){var x=sx+dx*k,y=sy+dy*k;if(x<0||y<0||x>=BOUND||y>=BOUND)break;var o=occ.get(ck(x,y,z));if(o){blocker=o;break;}cells.push([x,y]);}
 if(!cells.length){if(blocker)return toggleLink(m,r.id,blocker.id);return{ok:false,msg:'No space for a corridor there'};}
 var xs=cells.map(function(c){return c[0];}),ys=cells.map(function(c){return c[1];}),x0=Math.min.apply(null,xs),y0=Math.min.apply(null,ys);
 var cr=addRoomAt(m,x0,y0,z,Math.max.apply(null,xs)-x0+1,Math.max.apply(null,ys)-y0+1,1,'corridor');if(!cr)return{ok:false,msg:'No space'};
 m.links.push({kind:'door',a:r.id,b:cr.id,key:bkey([sx-dx,sy-dy,z],[sx,sy,z])});
 if(blocker){var last=cells[cells.length-1];m.links.push({kind:'door',a:cr.id,b:blocker.id,key:bkey([last[0],last[1],z],[last[0]+dx,last[1]+dy,z])});}
 return{ok:true,msg:'Corridor added',room:cr};
}
function restoreWalls(m,id){var r=getRoom(m,id);if(!r)return;for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)cellBoundaryKeys(x,y,z).forEach(function(k){delete m.walls[k];});}
function disconnectAll(m,id){var n=m.links.length;m.links.forEach(function(l){if((l.a===id||l.b===id)&&l.kind==='door')delete m.walls[l.key];});m.links=m.links.filter(function(l){return l.a!==id&&l.b!==id;});return n-m.links.length;}
function reach(m){var cs=comps(m.rooms,m.links,m.walls);return{total:m.rooms.length,main:cs[0]?cs[0].length:0,comps:cs.length};}
function normalize(o){
 var m=o&&o.model?o.model:o;
 if(!m||!Array.isArray(m.rooms))throw new Error('This file is not a Cube Maze Studio project (no rooms array).');
 var s={};for(var k in DEFAULTS)s[k]=DEFAULTS[k];if(m.settings)for(var k2 in m.settings)if(k2 in DEFAULTS)s[k2]=m.settings[k2];
 s.grid=clampI(s.grid,3,20);s.levels=clampI(s.levels,1,12);s.slab=clampF(s.slab,.03,.35);if(!MODES[s.mode])s.mode='cluster';if(!FOOTPRINTS[s.footprint])s.footprint='square';if(!SYMS[s.symmetry])s.symmetry='none';
 var ids=new Set(),rooms=[];
 m.rooms.forEach(function(r){var id=clampI(r.id,1,1e9);if(ids.has(id))return;ids.add(id);rooms.push({id:id,x:clampI(r.x,0,BOUND-1),y:clampI(r.y,0,BOUND-1),z:clampI(r.z,0,ZBOUND-1),w:clampI(r.w,1,12),d:clampI(r.d,1,12),h:clampI(r.h,1,6),type:['room','corridor','bridge'].indexOf(r.type)>=0?r.type:'room'});var o=rooms[rooms.length-1];if(['room','hall','void'].indexOf(r.kind)>=0)o.kind=r.kind;if(o.kind==='hall'&&SHAPE_MASK[r.shape])o.shape=r.shape;if(o.kind==='hall'&&r.arms!=null&&isFinite(r.arms))o.arms=clampI(r.arms,0,15);});
 var walls={};if(m.walls&&typeof m.walls==='object')for(var wk in m.walls)if(/^[XY]:-?\d+,-?\d+,-?\d+$/.test(wk)&&WALL_STATES.indexOf(m.walls[wk])>=0)walls[wk]=m.walls[wk];
 var links=(Array.isArray(m.links)?m.links:[]).filter(function(l){return l&&(l.kind==='door'&&typeof l.key==='string'&&/^[XY]:/.test(l.key)||l.kind==='stair'||l.kind==='ladder'||l.kind==='pad');}).map(function(l){return l.kind==='door'?{kind:'door',a:+l.a,b:+l.b,key:l.key}:(function(o){if(l.fixed)o.fixed=true;return o;})((function(o){if(l.long&&l.kind==='stair'){o.long=1;if(l.turn)o.turn=1;/* A TURN AT A LANDING */}return o;})({kind:l.kind,a:+l.a,b:+l.b,x:+l.x,y:+l.y,z:+l.z,dir:clampI(l.dir,0,3),side:clampI(l.side,0,1)}));});
 var frames=(Array.isArray(m.frames)?m.frames:[]).map(function(f){return{x:clampI(f.x,0,BOUND),y:clampI(f.y,0,BOUND),z:clampI(f.z,0,ZBOUND),w:clampI(f.w,1,12),d:clampI(f.d,1,12),h:clampI(f.h,1,8)};});
 var maxId=rooms.reduce(function(a,r){return Math.max(a,r.id);},0);
 var out={version:1,settings:s,rooms:rooms,links:links,walls:walls,frames:frames,nextId:Math.max(maxId+1,clampI(m.nextId,1,1e9))};
 ['start','goal'].forEach(function(k){var c=m[k];if(c&&isFinite(c.x)&&isFinite(c.y)&&isFinite(c.z))out[k]={x:clampI(c.x,0,BOUND-1),y:clampI(c.y,0,BOUND-1),z:clampI(c.z,0,ZBOUND-1)};});
 if(m.info&&typeof m.info==='object'){var inf={};['title','subtitle','author','client','project','date','notes'].forEach(function(k){if(typeof m.info[k]==='string'&&m.info[k].trim())inf[k]=m.info[k].slice(0,k==='notes'?400:80);});out.info=inf;}
 out.holes=(Array.isArray(m.holes)?m.holes:[]).filter(function(h){return typeof h==='string'&&/^-?\d+,-?\d+,-?\d+$/.test(h);});
 validateLinks(out);return out;
}

/* ---------------- MAZE SOLVER ---------------- */
function vsub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function vcross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function vnorm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}
function vneg(a){return[-a[0],-a[1],-a[2]];}
function pipC(p,x,y){var ins=false,n=p.length/2;for(var i=0,j=n-1;i<n;j=i++){var xi=p[2*i],yi=p[2*i+1],xj=p[2*j],yj=p[2*j+1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))ins=!ins;}return ins;}
var STAIR_N=12;/* risers in a flight */
var STAIR_RUN=.74;/* fraction of the cell the flight occupies; the rest is a top landing */
var STAIR_LONG=1.43;/* run of a long flight, in cubes: about 35 degrees instead of 56 */
/* where a flight starts and ends along its run, measured from the low edge of its own cube, and its number of risers */
/* RAMPS (owner, 2026-11-18: "the ramps are too slanted. the keys keep get lost in them"): a flight drawn as a plain
   incline is always a long one, and it takes the whole of its two cubes, from the low edge of the first (as a short
   flight starts, .047 in) to a short landing at the top: a run of 1.85 cubes, about 28 degrees, where a long stepped
   flight is 35 and a short one 56 (short ramps were 56 too). AR: the building's settings.arch (buildScene's AR); without
   it a flight is measured as stepped, as before */
function stairRamp(L,AR){return !!(AR&&AR.ramp)&&!!L.long&&((L.x*7+L.y*13+L.z*5)%4===2);}
var RAMP_RA=-.953,RAMP_RB=.9,RAMP_WELL=.45;/* RAMP_WELL: the floor above opens this far up from the foot (wa), where the incline is low enough under it to walk (.24 up at .45, .66 to the slab's underside): the floor stays whole over the foot as it did over a long stepped flight's, so a doorway up there never opens into the well */
/* THE CHUTE (2026-11-20, concepts/LABRYNTH_slides.html; owner: "build the chute in the sandbox"): a long flight with
   chute set is always built as the ramp (the incline and its parapets as below), and the game rides it down and never
   up it (index.html gmChuteAt). Only a long flight: the ramp starts in the cube before its own */
/* A TURN AT A LANDING (owner, 2026-11-22, card 4 of concepts/LABRYNTH_stairs.html; "love everything but the tower"): a
   long flight with turn set (a dog-leg) keeps the long flight's two cubes, the cube before its own (stairExt, E) and its
   own (T), on both floors, and arrives at the top where a long flight does. Inside them it is an L, measured from the
   low edge of T along the run (u; E is -1 to 0) and from the hugged side of the cubes across it (h):
     run 1   k1 risers across E, at its back (u0 to u1), from its foot at hf toward the hugged side
     landing a square in E's back corner against the hugged side (u0 to u1, h0 to h1), k1/16 of the storey up
     run 2   the other 16-k1 risers along the hugged side, from u1 to the top (stairSpan's rb), as a long flight's
   Both runs come out at about 28 degrees (a long flight is 35): the landing is at 5/16 and not half way so the two
   keep one going. You get on from the cube beside E on the room's side (stairFoot), on the lower floor. The floor above
   opens over the landing (wa), .1 before run 2's first riser: on that tread a head is over the slab's underside, and
   the body is .08 round. The rest of the landing stays under the floor (.31 + .55 of head under a slab of .1). Only
   generate makes these, where the building's settings ask (dogleg; doglegize); everything else is as it was */
var STAIR_DOG={k1:5,u0:-.94,u1:-.54,h0:.06,h1:.46,hf:.94,wa:-.64};
function stairTurn(L){return !!L&&L.kind==='stair'&&!!L.long&&!!L.turn&&!L.chute;}
function stairFoot(L){var e=stairExt(L),o=(L.dir|0)<2?[0,L.side?-1:1]:[L.side?-1:1,0];return[e[0]+o[0],e[1]+o[1]];}
/* a dog-leg's (u,h,z) in the world; the walker's inclines under its treads (buildMesh ramps); and its two runs as the
   walker's flights (makeWalker FLT), each with the landing, each knowing the other (alt: off one is not off the flight
   while on the other) */
function stairDogV(L){var ax=(L.dir|0)<2,sg=(L.dir|0)%2===0?1:-1;return function(u,h,z){var a=sg>0?u:1-u,w=L.side?1-h:h;return ax?[L.x+a,L.y+w,z]:[L.x+w,L.y+a,z];};}
function stairDogRamps(L){var D=STAIR_DOG,V=stairDogV(L),z0=L.z,zL=z0+D.k1/16,RB=stairSpan(L).rb;
 return[[V(D.u0,D.hf,z0),V(D.u1,D.hf,z0),V(D.u1,D.h1,z0+(D.k1-1)/16),V(D.u0,D.h1,z0+(D.k1-1)/16)],[V(D.u0,D.h0,zL),V(D.u1,D.h0,zL),V(D.u1,D.h1,zL),V(D.u0,D.h1,zL)],[V(D.u1,D.h0,zL),V(RB,D.h0,z0+1),V(RB,D.h1,z0+1),V(D.u1,D.h1,zL)]];}
function stairDogBands(L){var D=STAIR_DOG,V=stairDogV(L),ax=(L.dir|0)<2,RB=stairSpan(L).rb;
 function R(u0,u1,h0,h1,alongX){var a=V(u0,h0,0),b=V(u1,h1,0);return{ax:alongX?1:0,x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),y0:Math.min(a[1],b[1]),y1:Math.max(a[1],b[1]),z:L.z};}
 var q2=R(D.u0,RB,D.h0,D.h1,ax),q1=R(D.u0,D.u1,D.h0,D.hf,!ax);q2.alt=q1;q1.alt=q2;
 /* THE STAIR PACE: each run's rise per run and its way up (run 2 along the flight, run 1 across it from hf to h1) */
 q2.g=(1-D.k1/16)/(RB-D.u1);q2.sg=(L.dir|0)%2===0?1:-1;q1.g=((D.k1-1)/16)/(D.hf-D.h1);q1.sg=L.side?1:-1;return[q2,q1];}
function stairSpan(L,AR){var rb=.047+.906*STAIR_RUN;if(stairTurn(L))return{ra:rb-STAIR_LONG,rb:rb,n:16,wa:STAIR_DOG.wa,turn:1};if(L.chute&&L.long||AR&&stairRamp(L,AR))return{ra:RAMP_RA,rb:RAMP_RB,n:16,ramp:1,wa:RAMP_RA+RAMP_WELL};return L.long?{ra:rb-STAIR_LONG,rb:rb,n:16}:{ra:.047,rb:rb,n:STAIR_N};}
function stairExt(L){var dv=STAIR_DV[L.dir|0];return[L.x-dv[0],L.y-dv[1]];}
function stairEnds(L,AR){var ax=(L.dir|0)<2?'x':'y',sg=(L.dir|0)%2===0?1:-1,w0=L.side?.54:.06,wm=w0+.2,S=stairSpan(L,AR),rl=S.rb-S.ra;function W(u,z){var a=sg>0?u:1-u;return ax==='x'?[L.x+a,L.y+wm,z]:[L.x+wm,L.y+a,z];}
 /* a dog-leg: from the cube beside E onto run 1's foot, across the landing, up run 2 */
 if(S.turn){var D=STAIR_DOG,um=(D.u0+D.u1)/2,hm=(D.h0+D.h1)/2,V=function(u,h,z){var a=sg>0?u:1-u,w=L.side?1-h:h;return ax==='x'?[L.x+a,L.y+w,z]:[L.x+w,L.y+a,z];};
  return[V(um,D.hf+.14,L.z+.08),V(um,D.hf-.007,L.z+.08+1/16),V(um,hm,L.z+.08+D.k1/16),V(D.u1+.007,hm,L.z+.08+(D.k1+1)/16),V(S.rb-(S.rb-D.u1)/(16-D.k1),hm,L.z+1.08),V(Math.min(S.rb+.1,.96),hm,L.z+1.08)];}
 var pts=[W(S.ra-.007,L.z+.08+1/S.n),W(S.rb-rl/S.n,L.z+1.08),W(Math.min(S.rb+.1,.96),L.z+1.08)];if(L.long)pts.unshift(W(Math.max(S.ra-.14,-.99),L.z+.08));return pts;}
function mazeGraph(m){
 var rooms=(m.rooms||[]).filter(function(r){return r.kind!=='void';}),occ=buildOcc(rooms),byId=new Map(),adj=new Map(),walls=m.walls||{},seen=new Set();
 rooms.forEach(function(r){byId.set(r.id,r);adj.set(r.id,[]);});
 function cc(x,y,z){return[x+.5,y+.5,z+.08];}
 function add(a,b,mid,ca,cb,kind){adj.get(a).push({to:b,kind:kind,pts:[ca].concat(mid,[cb])});adj.get(b).push({to:a,kind:kind,pts:[cb].concat(mid.slice().reverse(),[ca])});}
 function door(key){if(seen.has(key))return;var q=parseKey(key),c=keyCells(q.ax,q.P,q.a,q.z),ra=occ.get(ck(c[0][0],c[0][1],c[0][2])),rb=occ.get(ck(c[1][0],c[1][1],c[1][2]));if(!ra||!rb||ra===rb)return;seen.add(key);
  var bp=q.ax==='X'?[q.P,q.a+.5,q.z+.08]:[q.a+.5,q.P,q.z+.08];add(ra.id,rb.id,[bp],cc(c[0][0],c[0][1],q.z),cc(c[1][0],c[1][1],q.z),'door');}
 (m.links||[]).forEach(function(L){
  if(L.kind==='door'){var w=walls[L.key];if(w!==undefined&&w!=='door'&&w!=='none'&&!(w==='slot'&&m.lowDoors/* STORY: a doorway made low */))return;door(L.key);}
  /* THE CHUTE goes one way: from the floor above (b) down to its foot (a), never up (index.html gmChuteAt). Its kind
     is chute, so par (index.html gmPar) gives it no stair's seconds: it is quicker than a run */
  else if(L.kind==='stair'&&L.chute&&L.long&&byId.has(L.a)&&byId.has(L.b)){var cx0=stairExt(L);adj.get(L.b).push({to:L.a,kind:'chute',pts:[cc(L.x,L.y,L.z+1)].concat(stairEnds(L,m.settings&&m.settings.arch).slice().reverse(),[cc(cx0[0],cx0[1],L.z)])});}
  else if(L.kind==='stair'&&byId.has(L.a)&&byId.has(L.b)){var sx0=stairTurn(L)?stairFoot(L)/* A TURN AT A LANDING: got onto from the cube beside */:L.long?stairExt(L):[L.x,L.y];add(L.a,L.b,stairEnds(L,m.settings&&m.settings.arch),cc(sx0[0],sx0[1],L.z),cc(L.x,L.y,L.z+1),'stair');}
  else if(L.kind==='ladder'&&byId.has(L.a)&&byId.has(L.b))add(L.a,L.b,ladderEnds(L),cc(L.x,L.y,L.z),cc(L.x,L.y,L.z+1),'ladder');
  /* a jump pad only goes up; the way back down is the drop through its opening, added with the other openings below */
  else if(L.kind==='pad'&&byId.has(L.a)&&byId.has(L.b)){var pdv=STAIR_DV[L.dir|0];adj.get(L.a).push({to:L.b,kind:'pad',pts:[cc(L.x,L.y,L.z),[L.x+.5,L.y+.5,L.z+.08],[L.x+.5+pdv[0]*.3,L.y+.5+pdv[1]*.3,L.z+1.3],[L.x+.5+pdv[0]*.7,L.y+.5+pdv[1]*.7,L.z+1.08],cc(L.x+pdv[0],L.y+pdv[1],L.z+1)]});}
 });
 for(var k in walls)if(walls[k]==='door'||walls[k]==='none')door(k);
 /* TUBES OF ITS OWN (a designed building's, infinityWindow own; owner 2026-11-20: "add tubes to the 3d view and the
    check"): a way both ways between the rooms of its two doors, along its way round the outside */
 var own=m.infinity&&m.infinity.own;if(own)own.forEach(function(t){var da=t.a.door,db=t.b.door,ra=occ.get(ck(da.x,da.y,da.z)),rb=occ.get(ck(db.x,db.y,db.z));
  if(!(ra&&rb&&ra!==rb&&byId.has(ra.id)&&byId.has(rb.id)))return;var wp=t.path.map(function(p){return[p[0],p[1],p[2]+.08];});
  if(t.slide)adj.get(ra.id).push({to:rb.id,kind:'slide',pts:[cc(da.x,da.y,da.z)].concat(wp,[cc(db.x,db.y,db.z)])});/* THE SLIDE: one way, from its upper door (a) down to its lower (b) */
  else add(ra.id,rb.id,wp,cc(da.x,da.y,da.z),cc(db.x,db.y,db.z),'tube');});
 /* one-way drops through floor openings */
 (m.holes||[]).forEach(function(h){var c=h.split(',').map(Number),up=occ.get(ck(c[0],c[1],c[2]));if(!up||up.z!==c[2])return;
  for(var zz=c[2]-1;zz>=0;zz--){var lo=occ.get(ck(c[0],c[1],zz));if(lo){if(lo!==up)adj.get(up.id).push({to:lo.id,kind:'drop',pts:[cc(c[0],c[1],c[2]),[c[0]+.5,c[1]+.5,c[2]+.08],[c[0]+.5,c[1]+.5,zz+.08],cc(c[0],c[1],zz)]});return;}}});
 var deg=new Map();adj.forEach(function(es,id){var s0=new Set();es.forEach(function(e){s0.add(e.to);});deg.set(id,s0.size);});
 return{adj:adj,byId:byId,occ:occ,deg:deg};
}
function d3(a,b){var dx=a[0]-b[0],dy=a[1]-b[1],dz=(a[2]-b[2])*1.5;return Math.sqrt(dx*dx+dy*dy+dz*dz);}
function plen(p){var s0=0;for(var i=1;i<p.length;i++)s0+=d3(p[i-1],p[i]);return s0;}
function dijkstra(g,sid,spt){
 var dist=new Map(),prev=new Map(),arr=new Map(),heap=[[0,sid]];dist.set(sid,0);arr.set(sid,spt);
 function push(it){heap.push(it);var i=heap.length-1;while(i>0){var p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;var t=heap[p];heap[p]=heap[i];heap[i]=t;i=p;}}
 function pop(){var top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;var i=0;for(;;){var l=2*i+1,r=l+1,m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;var t=heap[m];heap[m]=heap[i];heap[i]=t;i=m;}}return top;}
 while(heap.length){var it=pop(),u=it[1];if(it[0]>dist.get(u)+1e-9)continue;var a=arr.get(u);
  g.adj.get(u).forEach(function(e){var nd=it[0]+d3(a,e.pts[0])+plen(e.pts);if(!dist.has(e.to)||nd<dist.get(e.to)-1e-9){dist.set(e.to,nd);prev.set(e.to,{from:u,e:e});arr.set(e.to,e.pts[e.pts.length-1]);push([nd,e.to]);}});}
 return{dist:dist,prev:prev};
}
function edgeCell(r,bb){var best=null,bd=1e9;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var d=Math.min(x-bb[0],bb[2]-x,y-bb[1],bb[3]-y);if(d<bd){bd=d;best={x:x,y:y,z:r.z};}}return best;}
function centerCell(r){return{x:r.x+Math.floor((r.w-1)/2),y:r.y+Math.floor((r.d-1)/2),z:r.z};}
function cellPt(c){return[c.x+.5,c.y+.5,c.z+.08];}
function roomsBB(g){var bb=[1e9,1e9,-1e9,-1e9];g.byId.forEach(function(r){bb[0]=Math.min(bb[0],r.x);bb[1]=Math.min(bb[1],r.y);bb[2]=Math.max(bb[2],r.x+r.w-1);bb[3]=Math.max(bb[3],r.y+r.d-1);});return bb;}
function entranceFor(g,c,bb){
 var cx=(bb[0]+bb[2]+1)/2,cy=(bb[1]+bb[3]+1)/2,best=-1,bv=-1e9;
 for(var i=0;i<4;i++){var nx=c.x+DIR4[i][0],ny=c.y+DIR4[i][1];if(g.occ.has(ck(nx,ny,c.z)))continue;var v=DIR4[i][0]*(c.x+.5-cx)+DIR4[i][1]*(c.y+.5-cy);if(v>bv){bv=v;best=i;}}
 if(best<0)return null;var d=DIR4[best];
 return{key:bkey([c.x,c.y,c.z],[c.x+d[0],c.y+d[1],c.z]),dir:best,out:[c.x+.5+d[0]*1.15,c.y+.5+d[1]*1.15,c.z+.08]};
}
function extCell(g,r,bb){var best=null,bd=1e9;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var ext=false;for(var i=0;i<4;i++)if(!g.occ.has(ck(x+DIR4[i][0],y+DIR4[i][1],r.z)))ext=true;if(!ext)continue;var d=Math.min(x-bb[0],bb[2]-x,y-bb[1],bb[3]-y);if(d<bd){bd=d;best={x:x,y:y,z:r.z};}}return best;}
function autoEnds(m,g){
 var rooms=Array.from(g.byId.values());if(!rooms.length)return null;
 var minZ=rooms.reduce(function(a,r){return Math.min(a,r.z);},1e9),bb=[1e9,1e9,-1e9,-1e9];
 rooms.forEach(function(r){bb[0]=Math.min(bb[0],r.x);bb[1]=Math.min(bb[1],r.y);bb[2]=Math.max(bb[2],r.x+r.w-1);bb[3]=Math.max(bb[3],r.y+r.d-1);});
 var ground=rooms.filter(function(r){return r.z===minZ;}),edge=ground.filter(function(r){return r.x===bb[0]||r.y===bb[1]||r.x+r.w-1===bb[2]||r.y+r.d-1===bb[3];});if(!edge.length)edge=ground;
 var cx=(bb[0]+bb[2]+1)/2,cy=(bb[1]+bb[3]+1)/2;
 function far(list,fn){var best=null,bv=-1;list.forEach(function(r){var v=fn(r);if(v>bv+1e-9||(Math.abs(v-bv)<=1e-9&&best&&r.id<best.id)){bv=v;best=r;}});return best;}
 var s0=far(edge,function(r){return Math.abs(r.x+r.w/2-cx)+Math.abs(r.y+r.d/2-cy);}),sc=edgeCell(s0,bb);
 var d1=dijkstra(g,s0.id,cellPt(sc)),reach=rooms.filter(function(r){return d1.dist.has(r.id);}),bnd=reach.filter(function(r){return r.id!==s0.id&&extCell(g,r,bb);}),hl=function(r){return goalHallRoom(r,g);},bnR=bnd.filter(function(r){return !hl(r);}),rcR=reach.filter(function(r){return !hl(r);})/* NOT IN A HALLWAY (goalHallish, hl): Quick play, the Lab, the Studio */,goal=far(bnR.length?bnR:rcR.length?rcR:bnd.length?bnd:reach,function(r){return d1.dist.get(r.id);});
 var gc=extCell(g,goal,bb)||centerCell(goal),d2=dijkstra(g,goal.id,cellPt(gc)),st=far(edge.filter(function(r){return d2.dist.has(r.id);}),function(r){return d2.dist.get(r.id);})||s0;
 return{start:extCell(g,st,bb)||edgeCell(st,bb),goal:gc};
}
function solveMaze(m,ends){
 var g=mazeGraph(m);if(!g.byId.size)return{ok:false,msg:'No rooms'};
 var e=ends||{},sr=e.start&&g.occ.get(ck(e.start.x,e.start.y,e.start.z)),gr=e.goal&&g.occ.get(ck(e.goal.x,e.goal.y,e.goal.z));
 var auto=null;if(!sr||!gr){auto=autoEnds(m,g);if(!auto)return{ok:false,msg:'No rooms'};}
 var sc=sr?e.start:auto.start,gc=gr?e.goal:auto.goal;sr=g.occ.get(ck(sc.x,sc.y,sc.z));gr=g.occ.get(ck(gc.x,gc.y,gc.z));
 var bbx=roomsBB(g),entry=entranceFor(g,sc,bbx),exit=sr===gr?null:entranceFor(g,gc,bbx);
 var res={ok:false,start:sc,goal:gc,startRoom:sr.id,goalRoom:gr.id,auto:!!auto,graph:g,entry:entry,exit:exit,sPt:entry?entry.out:cellPt(sc),gPt:exit?exit.out:cellPt(gc),openings:[entry&&entry.key,exit&&exit.key].filter(Boolean)};
 if(sr===gr){res.ok=true;res.pts=[cellPt(sc),cellPt(gc)];res.rooms=[sr.id];res.edges=[];}
 else{var D=dijkstra(g,sr.id,cellPt(sc));if(!D.dist.has(gr.id)){res.msg='The goal cannot be reached from the start';return res;}
  var chain=[],cur=gr.id;while(cur!==sr.id){var pv=D.prev.get(cur);chain.unshift(pv);cur=pv.from;}
  var pts=[cellPt(sc)];chain.forEach(function(c){pts=pts.concat(c.e.pts);});pts.push(cellPt(gc));
  res.ok=true;res.pts=pts;res.rooms=[sr.id].concat(chain.map(function(c){return c.e.to;}));res.edges=chain.map(function(c){return c.e;});}
 if(entry)res.pts.unshift(entry.out);if(exit)res.pts.push(exit.out);
 var drops=res.edges.filter(function(x){return x.kind==='drop';}).length,stairs=res.edges.filter(function(x){return x.kind==='stair';}).length,ladders=res.edges.filter(function(x){return x.kind==='ladder';}).length,dec=0,dead=0,len=plen(res.pts);
 res.rooms.slice(1,-1).forEach(function(id){if(g.deg.get(id)>=3)dec++;});
 g.deg.forEach(function(d,id){if(d<=1&&id!==sr.id&&id!==gr.id)dead++;});
 var pads=res.edges.filter(function(x){return x.kind==='pad';}).length;
 var score=dec*1.0+(stairs+ladders+pads)*.6+drops*.4+len*.035+dead*.08,diff=Math.max(1,Math.min(10,Math.round(10*(1-Math.exp(-score/16)))));
 var Esum=0;g.deg.forEach(function(d){Esum+=d;});var seen2=new Set(),comps2=0;g.byId.forEach(function(r,id){if(seen2.has(id))return;comps2++;var st2=[id];seen2.add(id);while(st2.length){var u=st2.pop();g.adj.get(u).forEach(function(e){if(!seen2.has(e.to)){seen2.add(e.to);st2.push(e.to);}});}});
 res.stats={length:len,rooms:res.rooms.length,stairs:stairs,ladders:ladders,pads:pads,drops:drops,decisions:dec,deadEnds:dead,difficulty:diff,total:g.byId.size,loops:Math.max(0,Esum/2-g.byId.size+comps2)};
 return res;
}

/* ---------------- STYLES ---------------- */
var STYLES={
 ink:{name:'Architectural Ink',bg:'#f6f3ec',line:'#161616',tones:['#ffffff','#f2f0ea','#e4e1da','#d5d1c9','#c6c2ba'],poche:'#161616',grid:'rgba(0,0,0,0.10)',shadow:'rgba(0,0,0,0.15)',label:'#161616',sel:'rgba(105,200,158,0.45)',selLine:'#2d8664',route:'#e4572e',trail:'#2d8664',hatch:true,glass:'#efeee9',tint:'#d6e4ea'},
 blueprint:{name:'Blueprint',bg:'#14294d',line:'#e7efff',tones:['#1d3866','#1a335e','#173057','#152c51','#13284a'],poche:'#e7efff',grid:'rgba(231,239,255,0.13)',shadow:'rgba(0,4,24,0.30)',label:'#e7efff',sel:'rgba(127,224,188,0.38)',selLine:'#93f2cf',route:'#ffd166',trail:'#93f2cf',glass:'#1f3d6c',tint:'#2c5c99'},
 grey:{name:'Technical Grey',bg:'#e9e7e3',line:'#3a3a3a',tones:['#f5f4f2','#dad8d4','#c8c6c1','#b6b4af','#a4a29d'],poche:'#3a3a3a',grid:'rgba(0,0,0,0.08)',shadow:'rgba(0,0,0,0.17)',label:'#2a2a2a',sel:'rgba(105,200,158,0.45)',selLine:'#2d8664',route:'#d9480f',trail:'#2d8664',hatch:true,glass:'#dfdedb',tint:'#d3e0e6'},
 wire:{name:'Wireframe',bg:'#f6f3ec',line:'#1b1b1b',tones:null,poche:'#1b1b1b',grid:'rgba(0,0,0,0.07)',shadow:null,label:'#1b1b1b',sel:'rgba(105,200,158,0.4)',selLine:'#2d8664',wire:true,route:'#e4572e',trail:'#2d8664'},
 section:{name:'Section Cut',bg:'#f6f3ec',line:'#141414',tones:['#ffffff','#f4f2ed','#e7e4dd','#d9d5cd','#ccc8c0'],poche:'#101010',grid:'rgba(0,0,0,0.09)',shadow:'rgba(0,0,0,0.12)',label:'#141414',sel:'rgba(105,200,158,0.45)',selLine:'#2d8664',route:'#e4572e',trail:'#2d8664',glass:'#f1f0eb',tint:'#d6e4ea'},
 solid:{name:'Monochrome Solid',bg:'#dedbd4',line:'#2a2a2a',tones:['#f6f5f2','#bfbcb6','#a4a19b','#8b8882','#77746e'],poche:'#2a2a2a',grid:'rgba(0,0,0,0.07)',shadow:'rgba(30,25,20,0.30)',label:'#222222',sel:'rgba(105,200,158,0.5)',selLine:'#226e52',route:'#d9480f',trail:'#226e52',glass:'#c6c4bf',tint:'#c9d8de'}
};
function toneFor(n){if(n[2]>.5)return 0;if(n[2]<-.5)return 4;var s=n[0]*-.35+n[1]*-.94;return s>.5?1:s>0?2:s>-.5?3:4;}

/* ---------------- SCENE BUILD (geometry + projection + depth sort) ---------------- */
var GCACHE=[];
/* RELIEF (2026-11-18, an experiment: index.html?depth=relief; owner: "how can we make our buildings not so flat?").
   Null, or the sizes of what stands out of a wall's two faces, in cubes: pl [height, how far out] a plinth at the
   foot, co [height, how far out] a band under the top, pi [half width, how far out, every how many cubes] piers.
   Set by the page (relief()); the tests never set it, so every measured building is as it was. See rlf in buildScene */
var RELIEF=null;function relief(v){if(v!==undefined)RELIEF=v;return RELIEF;}
/* ROOFS AND THE TOP FLOOR (owner, 2026-11-22, of a sketch of seven, concepts/LABRYNTH_roofs.html: "EVERYTHING BUT
   SEVEN"). In a run only (v.roofs a Set), so the far view of a building and its run agree. On by default here (not set
   by the page as RELIEF is), so the workers, the walk tests and the page build the same roofs.
     cornice  a two-step cornice under every open roof edge (decoration)
     parapet  how high a low wall stands along an open roof edge (.1, about the walls' plinth): decoration, as the plinth
              is, so climbing onto a roof and running off it are as before (solid, the walker's grab at the edge failed
              and roofs lost their marks and the spire its place: storytest 4,1). 0: none
     merlon   stepped merlons along a parapet where the look is late (the Middle Eastern pieces are on): decoration
     beams    how many rooms in a hundred open to the sky get beams across under the cut (decoration)
     frieze   eight-point stars cut through the top of a plain wall of a room open to the sky (shut to the body by a block)
     domes    how many roofed rooms in a hundred get a low dome over each cube, an oculus in each and a round cut in the
              roof under it: a ring and terraces to the walker, as the crown's dome; nothing is put on such a roof
     furn     how many roofed rooms (two cubes or more) in a hundred carry one thing: a stair head, a cistern on legs,
              or two vent stacks. Real faces, climbed and collided with
   roofx(null) leaves all of it out; roofx({...}) sets it */
var ROOFX={cornice:1,parapet:.1,merlon:1,beams:50,frieze:1,domes:20,furn:30};function roofx(v){if(v!==undefined)ROOFX=v;return ROOFX;}
/* STAIRS AND LADDERS (owner, 2026-11-22, of concepts/LABRYNTH_stairs.html: "love everything but the tower"). Everywhere
   a flight or a ladder is built, so every view of a building agrees.
     nosing  how far each tread stands out over the riser under it (a lip .025 deep, decoration): in the sun every step
             throws a line of shadow. 0: none
     arcade  how many stepped flights in a hundred have pointed arches cut through the wall up their open side; that wall
             stands .34 over the treads (.2 on the others) so the arches fit, and a block shuts each to the body and the
             sphere (an arch is .08 wide, the sphere .11)
     cage    hoops and three straps round a ladder from .55 up to the hatch (decoration)
     drop    in a run, how much of a ladder's foot is not built with the building: the page draws it, sliding down when
             you come near and back up by the hatch when you go (THE LADDER COMES DOWN, index.html). 0: built whole
   (the ladder that comes down, and climbing rung by rung, are the page's: index.html). stairx(null) leaves them out */
var STAIRX={nosing:.035,arcade:50,cage:1,drop:.58};function stairx(v){if(v!==undefined)STAIRX=v;return STAIRX;}
/* FLOORS (owner, 2026-11-22, of concepts/LABRYNTH_floors.html: picks 1, 3, 5, 8-11, 13, 16-18; these are cards 3 and 13).
   Everywhere a building is built, so every view agrees (and the build workers have it by default).
     edge  a floor's open edge inside a building, where it stops over a drop (a cube of a room left without floor: the
           court, basin or well of THE ROOMS BETWEEN; a floor open onto a taller room), gets the roof's cornice turned
           inward: a nosing .04 out at the floor's top over two steps under the slab, one solid along the edge, mitred
           where two edges meet round a corner. Decoration. 0: none
     dots  STOREY MARKS: at the head and the foot of every flight, round dots cut .012 into the floor, one for each
           storey counted from the building's lowest (two dots: the second floor). 0: none
     rill  THE RILL (card 11, in a run's layer: gameLayer): a channel of water from a basin to the monolith's room,
           through at most this many doorways of the route's last stretch on its storey. 0: none
     pool  THE STILL COURT (card 10, in a run only): how many in a hundred of the rooms that can take one get still
           water a step down in the middle of the floor, mirroring the room and the sky (the page draws the mirror). 0: none
     pave  PAVING (card 1): each room's floor laid as paving in place of the even grid, a border course, a field of
           slabs in running bond and a threshold stone in each doorway (povPave here; the page draws it). 0: the grid
   floorx(null) leaves them out */
var FLOORX={edge:1,dots:1,rill:3,pool:50,pave:1};function floorx(v){if(v!==undefined)FLOORX=v;return FLOORX;}
/* FLOORS THAT CHANGE THE WAY (owner, 2026-11-22, of concepts/LABRYNTH_floors.html: cards 16, 9, 8, 18 and 17 of the
   eleven picked; the look-only cards are FLOORX's). In a run only, and only after gameLayer has laid the building out:
   it leaves model.floorw (what the pieces keep off), buildScene's floorWays picks the rooms by their place and the seed
   and builds them, and what was built is listed in buildMesh's and buildPOV's fw. Each number is how many in a hundred
   of the rooms that could take the piece do; a room takes one piece at most. 0: none of that piece
     rise    STEPS OUT OF THE FLOOR: a dais along a plain wall of a room, half a storey up under the sky (four steps
             before it), a quarter up under a roof (two). To the walker a stair always (ghost faces); the page draws
             the steps, rising when you come near
     basin   THE SUNKEN COURT: a room three cubes or more each way gets a court in its middle inside a kerb two risers
             of a sixteenth high, a column at each corner of the kerb and beams over them. The court is the room's own
             floor (the stepwell's way: no floor goes below its storey)
     stones  STEPPING STONES: two cubes by two of an upper floor (or two in a line) as stones .5 square about .12
             apart, one or two left out; a gap is a fall to the room below, always one you can walk back up from
     turn    THE TURNTABLE: a round plate in a room (1.25 its radius on three cubes by three, .9 on two by two),
             turning, carrying a screen wall. The page turns it, carries the body and keeps it out of the screen; the
             screen stops .4 short of the plate's edge, so no way is ever shut
     grate   GRATE FLOORS: a cube of an upper floor as an 8 by 8 lattice of square holes over the room below; the body
             stands on a lid that is not drawn. Never over a monolith's room
     story   1: in Story buildings too (their cells are searched without these, and the page puts machines in them
             that the layer does not know: 0 until they are searched with them)
   The first three fit few rooms (about one building in six has one of each kind at 100), so they are at 100; the
   turntable and the grate fit many. floorw(null) leaves all of it out; floorw({...}) sets it. A level's recipe can say
   lv.floorw 0 (none) or 1 (also in Story) */
var FLOORW={rise:100,basin:100,stones:100,turn:25,grate:20,story:0};function floorw(v){if(v!==undefined)FLOORW=v;return FLOORW;}
function buildScene(model,v){
 v=v||{};
 var s=model.settings||DEFAULTS;
 var T=clampF(s.slab,.03,.35),t=.07,hT=t/2;
 var allRooms=model.rooms||[];if(v.only!=null){var OL=v.only;allRooms=allRooms.filter(function(r){return r.z<=OL&&r.z+r.h>OL;});}
 var FLT=new Set(model.floats||[]),/* FLT: rooms a run has turned into floating bridges (FLOATING BRIDGES): the room stays in the plan, so the doorways into it are still doorways, but no floor, wall, roof or column of its own is built */rooms=allRooms.filter(function(r){return r.kind!=='void';}),occ=buildOcc(rooms),walls=model.walls||{},links=(model.links||[]).filter(function(L){return !L.gone;})/* ONE STEP UP: a gone stair or ladder is not built (storyBuilding, upgone) */;
 var Ngrid=s.grid||10,N=Ngrid,maxTop=1,HO=new Set(model.holes||[]),CUT=new Map();/* CUT: openings a run cuts for its falling tiles and pits (model.cuts, set in povInit; search for REAL OPENINGS) */(model.cuts||[]).forEach(function(c){CUT.set(c.x+','+c.y+','+c.z,c);});
 /* ARCHITECTURE (settings.arch, set by a level's recipe or a journey; a studio maze has none): arch arched doorways,
    cols columns in large rooms, vault ribs over hallways, round rounded room corners, sky skylights in roofs, ramp
    ramps in place of some stairs, eaves roofs that reach out past the walls. tall (double-height halls) and spiral
    (spiral stairs) are made in the model by archize. All of it is built from faces like the rest, so the walker
    collides with it and the walk test covers it */
 var AR=s.arch||null,SGN=0,PCS=(typeof LAB_PIECES!=='undefined'&&LAB_PIECES&&LAB_PIECES.ready)?LAB_PIECES:null;/* PCS: THE PIECES (app/pieces/base.js, 2026-11-20): architecture in files of its own, asked at a wall, a window, a doorway's head, the rooms and a roof crown; none loaded, nothing changes *//* archO (settings): where this building's own cubes start in the model. The screen walls are picked by a wall's place in its own building, not in the model, so a building drawn from afar (infinityFaintBuilding) and the same building walked into (infinityWindow, one cell further over) cut the same walls in the same pattern (owner, 2026-11-16: a claimed building looked "redrawn" as you came in: its front wall changed as you crossed) */function screenKey(k,o){if(!o||(!o[0]&&!o[1]))return String(k);var c=String(k).slice(2).split(',').map(Number);return String(k).slice(0,2)+(c[0]-o[0])+','+(c[1]-o[1])+','+c[2];}/* SGN: the last smooth group given out. Faces that share one (meta.sg) are one curved surface: the walkthrough draws no line between them (povIdBuf) */
 allRooms.forEach(function(r){N=Math.max(N,r.x+r.w,r.y+r.d);maxTop=Math.max(maxTop,r.z+r.h);});
 var yaw=(v.yaw==null?45:+v.yaw)*Math.PI/180,pit=clampF(v.pitch==null?35.264:v.pitch,0,90)*Math.PI/180;
 var cyw=Math.cos(yaw),syw=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit);
 var D=[syw*cp,cyw*cp,-sp];
 var sec=(v.section==null||v.section>=99)?99:Math.max(0,Math.floor(v.section));
 var cull=v.cull!==false,EX=clampF(v.explode||0,0,4),DET=v.details!==false,TILES=!!v.tiles,OPEN=v.openings&&v.openings.length?new Set(v.openings):null,ROUNDO=!!v.roundOpen,FULLO=ROUNDO||!!v.fullOpen;/* FULLO: THE ROUND BORE's door cubes are drawn full width (a mesh for the walker asks it with fullOpen, without the round cut) *//* ROUNDO: the openings are THE TUBE's doorways, cut round (see ROUND DOORWAY) */
 var cx0=Ngrid/2,cy0=Ngrid/2,cz0=(s.levels||4)*.35;if(v.pivot&&isFinite(v.pivot[0])){cx0=v.pivot[0];cy0=v.pivot[1];cz0=v.pivot[2];}
 var doorKeys=new Map(),stairsAt=new Map(),laddersAt=new Map(),extAt=new Map();/* extAt: the cube a long flight starts in */
 links.forEach(function(L){if(L.kind==='stair'){stairsAt.set(ck(L.x,L.y,L.z),L);if(L.long){var xq=stairExt(L);extAt.set(ck(xq[0],xq[1],L.z),L);}}else if(L.kind==='ladder')laddersAt.set(ck(L.x,L.y,L.z),L);else if(L.kind==='door')doorKeys.set(L.key,L);});
 function roomAt(c){return occ.get(ck(c[0],c[1],c[2]))||null;}
 var els=[];els.blocks=[];/* BLOCKS: openings drawn but not to be walked through, as segments for the walker (see the large round screen) */
 function cd(x,y,z){return(x+.5)*D[0]+(y+.5)*D[1]+(z+.5)*D[2];}
 function E(x,y,z,l){var e={cx:x,cy:y,cz:z*(1+EX),l:l,f:[],lv:z};els.push(e);return e;}
 function shZ(p,lv){return[p[0],p[1],p[2]+lv*EX];}
 function F(e,pts,n,tone,meta,edges,holes){
  if(EX&&e.lv){pts=pts.map(function(p){return shZ(p,e.lv);});if(holes)holes=holes.map(function(h){return h.map(function(p){return shZ(p,e.lv);});});}
  var f={w:pts,n:n,t:tone==null?toneFor(n):tone};if(tone==null)f.auto=1;
  if(edges)f.e=edges;if(holes)f.h=holes;
  if(meta){if(meta.det)f.det=meta.det;if(meta.lite)f.lite=1;if(meta.guard)f.guard=1;if(meta.low)f.low=1;if(meta.bias)f.bias=meta.bias;if(meta.fine)f.fine=meta.fine;f.r=meta.r==null?null:meta.r;if(meta.r2!=null)f.r2=meta.r2;if(meta.k)f.k=meta.k;if(meta.ws)f.ws=meta.ws;if(meta.o)f.o=meta.o;if(meta.sg)f.sg=meta.sg;if(meta.sl)f.sl=1;/* THE SLAB'S OWN (knd bit 5): decoration to the body, but the slab itself to the eye */}
  e.f.push(f);
 }
 function box(e,x0,y0,z0,x1,y1,z1,meta,opt){
  opt=opt||{};var em=(opt.seamTop||opt.seamBot)?[opt.seamBot?0:1,1,opt.seamTop?0:1,1]:null;
  if(!opt.noTop)F(e,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],null,meta);
  F(e,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],null,meta,em);
  F(e,[[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]],[0,1,0],null,meta,em);
  F(e,[[x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]],[-1,0,0],null,meta,em);
  F(e,[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],[1,0,0],null,meta,em);
  if(!opt.seamBot)F(e,[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],[0,0,-1],null,meta,[0,0,0,0]);/* the underside, seen from below where it stands at the edge of an opening */
 }
 /* a round post: n flat faces, every 'every'th upright edge drawn so it reads as round and not as a bundle of lines */
 function prism(e,cx,cy,rad,n,za,zb,meta,every){var m0=meta;meta={};for(var mk in m0)meta[mk]=m0[mk];meta.sg=++SGN;for(var i=0;i<n;i++){var t0=6.2832*i/n,t1=6.2832*(i+1)/n,tm=(t0+t1)/2,A=[cx+Math.cos(t0)*rad,cy+Math.sin(t0)*rad],Bq=[cx+Math.cos(t1)*rad,cy+Math.sin(t1)*rad];
   F(e,[[A[0],A[1],za],[Bq[0],Bq[1],za],[Bq[0],Bq[1],zb],[A[0],A[1],zb]],[Math.cos(tm),Math.sin(tm),0],null,meta,[1,(i+1)%every===0?1:0,1,0]);}}
 /* SPIRAL STAIR: a ladder link with spiral set (archize). Twelve wedge treads once round a post, inside the opening
    in the floor above; the top tread comes out level with the way L.sdir points. The treads are floor to the walker
    (a step each), so it is walked up; the link stays a ladder to the solver */
 function spiralStair(L){if(L.z>sec||(v.only!=null&&L.z!==v.only))return;var cx=L.x+.5,cy=L.y+.5,z0=L.z,n=12,ro=.42,ri=.05,e=E(L.x,L.y,L.z,2),meta={r:L.a,r2:L.b},dv=STAIR_DV[(L.sdir==null?L.dir:L.sdir)|0],a0=Math.atan2(dv[1],dv[0])+Math.PI/12,st=Math.PI/6,P=function(a,rr,z){return[cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,z];};
  for(var k=0;k<n;k++){var aa=a0+k*st,ab=aa+st,am=aa+st/2,zt=z0+(k+1)/(n+1),zb=z0+k/(n+1);
   var tp=[P(aa,ri,zt)],tq;for(tq=0;tq<=6;tq++)tp.push(P(aa+st*tq/6,ro,zt));tp.push(P(ab,ri,zt));F(e,tp,[0,0,1],2,meta);
   F(e,[P(aa,ri,zb),P(aa,ro,zb),P(aa,ro,zt),P(aa,ri,zt)],[Math.sin(aa),-Math.cos(aa),0],3,meta);
   F(e,[P(aa,ri,zt-.025),P(aa,ro,zt-.025),P(am,ro,zt-.025),P(ab,ro,zt-.025),P(ab,ri,zt-.025)],[0,0,-1],null,{r:L.a,r2:L.b,det:1},[0,0,0,0,0]);}
  prism(e,cx,cy,ri,20,z0,z0+1.4,meta,99);}
 var QD=(D[0]>0?1:0)+(D[1]>0?2:0),GKEY=v.geomKey!=null?[v.geomKey,QD,v.cutaway?1:0,v.roofs?1:0,v.columns===false?0:1,sec,EX,DET?1:0,TILES?1:0,v.hallMode||'auto',v.hallWidth||.44,(v.openings||[]).join(';')+(v.roundOpen?'@round':'')+(v.fullOpen?'@full':''),v.only==null?'':v.only,v.figures?1:0,v.doorWidth==null?.661:v.doorWidth].join('|'):null,GHIT=null;
 if(GKEY)for(var gci=0;gci<GCACHE.length;gci++)if(GCACHE[gci].key===GKEY){GHIT=GCACHE[gci];break;}
 var hallRooms={};
 if(GHIT){els=GHIT.els;hallRooms=GHIT.hallRooms;}
 else{
 /* --- cube kit: which cells render as hallway pieces --- */
 var HW=clampF(v.hallWidth==null?.44:v.hallWidth,.2,.8)/2,XS=[0,.5-HW,.5+HW,1],DWH=clampF(2*HW-t,.2,.8),DWR=clampF(v.doorWidth==null?.661:+v.doorWidth,.3,.9),MIXD=Math.abs(DWR-.661)<1e-4,hallMode=v.hallMode||'auto';
 var stairCell=new Set();links.forEach(function(L){if(isVert(L)||isPad(L)){stairCell.add(ck(L.x,L.y,L.z));stairCell.add(ck(L.x,L.y,L.z+1));if(L.long&&L.kind==='stair'){var xq=stairExt(L);stairCell.add(ck(xq[0],xq[1],L.z));stairCell.add(ck(xq[0],xq[1],L.z+1));}
  /* a flight keeps to one side of its cube and a hallway runs down the middle, so a hallway that met a stair cube would open
     onto the side of the flight or the guard of its well. The cubes of the same room around a staircase are drawn full width
     too, on both floors: there is floor to walk round to the first riser and to the landing */
  if(L.kind==='stair'){var cq=[[L.x,L.y]];if(L.long)cq.push(stairExt(L));cq.forEach(function(c0){for(var zq=L.z;zq<=L.z+1;zq++){var rq=occ.get(ck(c0[0],c0[1],zq));if(!rq)continue;
   for(var dq=0;dq<4;dq++){var kq=ck(c0[0]+DIR4[dq][0],c0[1]+DIR4[dq][1],zq);if(occ.get(kq)===rq)stairCell.add(kq);}}});}}});
 /* a STORY building's low doorway (model.lowDoors, storyBuilding) is a doorway you slide through, so a hallway cube beside it
    has an arm there: without it the slot opened onto the hallway's own side wall, solid all the way up (level 7's slot
    into its corridor, 2026-11-16, found by walktest --story). A slot anywhere else stays a wall to the hallway, as before */
 function openBetween(r,c,nc){var q=occ.get(ck(nc[0],nc[1],nc[2]));if(!q||q===r)return null;var key=bkey(c,nc),w=walls[key];if(w!==undefined)return(w==='door'||w==='none'||(w==='slot'&&model.lowDoors))?q:null;var L=doorKeys.get(key);return(L&&((L.a===r.id&&L.b===q.id)||(L.a===q.id&&L.b===r.id)))?q:null;}
 function narrow(q){return q.kind!=='room'&&q.h===1&&(q.w===1||q.d===1);}
 /* THE ROUND BORE (owner, 2026-11-20, of the tube's round doorway seen down a hallway: "feel like it should have a round
    entry way", then, of the sketches, "Doorway: C, update generator"). A hallway is .58 wide and the round doorway .74
    across, so the hallway's walls cut its sides off and the room's open top showed sky in its corners. The cube a tube's
    door opens from is now drawn full width (as the cubes round a stair are), whatever room it is, so the round has wall
    all round it; and the doorway is a round bore with a collar into the cube (screenWall 3) */
 function tubeCellAt(x,y,z){for(var q=0;q<4;q++){var nc=[x+DIR4[q][0],y+DIR4[q][1],z];if(OPEN.has(bkey([x,y,z],nc))&&!occ.has(ck(nc[0],nc[1],nc[2])))return true;}return false;}
 function hallEligible(r){
  if(r.kind==='room'||r.full||r.h!==1||(r.w!==1&&r.d!==1))return false;/* r.full (PATERNOSTER ONLY, storyBuilding): drawn full width, so no slot beside a hallway opens on the floor below or the sky */
  if(r.kind==='hall')return true;if(hallMode==='off')return false;
  if(r.type==='corridor'||r.type==='bridge')return true;if(hallMode!=='auto')return false;
  if(r.w*r.d>=3)return true;if(r.w*r.d===2)return false;
  var c=[r.x,r.y,r.z],open=[],nar=false;
  for(var i=0;i<4;i++){var q=openBetween(r,c,[c[0]+DIR4[i][0],c[1]+DIR4[i][1],c[2]]);if(q){open.push(i);if(narrow(q))nar=true;}}
  if(open.length<2)return false;if(open.length===2&&open[1]-open[0]===2)return true;return nar;
 }
 var hall=new Map();
 rooms.forEach(function(r){
  if(r.z>sec||!hallEligible(r))return;
  var explicit=r.kind==='hall'&&r.arms!=null&&r.w===1&&r.d===1;
  for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){
   if(stairCell.has(ck(x,y,r.z)))continue;if((r.cbar&&r.z===r.cbar[3]&&x===r.x+r.cbar[4]&&y===r.y+r.cbar[5])||(r.cland&&r.z===r.cland[2]&&x===r.x+r.cland[0]&&y===r.y+r.cland[1]))continue;/* THE WAY DOWN: the cube with the hole and the cube you land on are full width, as a stair's are: a hallway's own floor takes no hole (slabWell cuts a slab), and under a hole a narrow hallway would leave a strip of air each side of it and a vault's rib across it */if(FULLO&&OPEN&&tubeCellAt(x,y,r.z))continue;/* THE ROUND BORE: a tube's door cube is full width */var c=[x,y,r.z],m=0;
   if(explicit){m=r.arms&15;if(OPEN)for(var oi=0;oi<4;oi++){var onc=[x+DIR4[oi][0],y+DIR4[oi][1],r.z];if(OPEN.has(bkey(c,onc))&&!occ.has(ck(onc[0],onc[1],onc[2])))m|=1<<oi;}}else for(var i=0;i<4;i++){var nc=[x+DIR4[i][0],y+DIR4[i][1],r.z];if(occ.get(ck(nc[0],nc[1],nc[2]))===r||openBetween(r,c,nc)||(OPEN&&OPEN.has(bkey(c,nc))&&!occ.has(ck(nc[0],nc[1],nc[2]))))m|=1<<i;}
   if(m){hall.set(ck(x,y,r.z),{r:r,m:m,x:x,y:y,z:r.z});hallRooms[r.id]=m;}
  }
 });
 function isHallC(c){return hall.has(ck(c[0],c[1],c[2]));}
 /* A BRIDGE INTO THE SIDE OF A CORRIDOR (owner, 2026-11-16: "make 2 and 4 one flush too"): the building's hallway cube h
    has an arm d to a bridge and runs across it (both arms at right angles to d). Its long wall already has the opening
    there; the short walls of the arm, out to the cube's edge, are left off, so the doorway is flush with the wall (see
    the hallway walls below), and no wall is built on the cube's edge (B) */
 function brSide(h,d){if(!h||h.r.type==='bridge'||!(h.m>>d&1)||!(h.m>>((d+1)%4)&1)||!(h.m>>((d+3)%4)&1))return false;var nb=hall.get(ck(h.x+DIR4[d][0],h.y+DIR4[d][1],h.z));return !!nb&&nb.r.type==='bridge';}
 function wallRun(e,ax,Pc,u0,u1,z0,z1,eA,eB,meta,tTop){
  var W=ax==='X'?function(u,vv,z){return[Pc+vv,u,z];}:function(u,vv,z){return[u,Pc+vv,z];};
  var nP=ax==='X'?[1,0,0]:[0,1,0],nM=ax==='X'?[-1,0,0]:[0,-1,0],uP=ax==='X'?[0,1,0]:[1,0,0],uM=ax==='X'?[0,-1,0]:[-1,0,0];
  F(e,[W(u0,hT,z0),W(u1,hT,z0),W(u1,hT,z1),W(u0,hT,z1)],nP,null,meta,[1,eB?0:1,1,eA?0:1]);
  F(e,[W(u1,-hT,z0),W(u0,-hT,z0),W(u0,-hT,z1),W(u1,-hT,z1)],nM,null,meta,[1,eA?0:1,1,eB?0:1]);
  F(e,[W(u0,-hT,z1),W(u1,-hT,z1),W(u1,hT,z1),W(u0,hT,z1)],[0,0,1],tTop,meta,[1,eB?0:1,1,eA?0:1]);
  if(!eA)F(e,[W(u0,-hT,z0),W(u0,hT,z0),W(u0,hT,z1),W(u0,-hT,z1)],uM,null,meta);
  if(!eB)F(e,[W(u1,hT,z0),W(u1,-hT,z0),W(u1,-hT,z1),W(u1,hT,z1)],uP,null,meta);
  /* the underside: a wall is a box, and over a stairwell or any other opening it is seen from below */
  F(e,[W(u0,hT,z0),W(u1,hT,z0),W(u1,-hT,z0),W(u0,-hT,z0)],[0,0,-1],null,meta,[0,0,0,0]);
 }
 /* --- wall state --- */
 function wideOpen(key){var h=2166136261;key=String(key)+'|'+(s.seed||'');for(var q=0;q<key.length;q++){h^=key.charCodeAt(q);h=Math.imul(h,16777619);}return((h>>>0)%100)<45;}
 function stateOf(key,ra,rb){
  if(ra===rb)return null;if(!ra&&!rb)return null;
  if(OPEN&&OPEN.has(key)&&(!ra||!rb))return 'door';
  if(walls[key]!==undefined)return walls[key];
  var L=doorKeys.get(key);
  if(L&&ra&&rb&&((L.a===ra.id&&L.b===rb.id)||(L.a===rb.id&&L.b===ra.id)))return(ra.type==='bridge'&&rb.type==='bridge')?'none':'door';
  if(!ra||!rb){var r=ra||rb;return r.type==='bridge'?'half':'full';}
  return 'full';
 }
 var B=new Map();
 rooms.forEach(function(r){
  if(r.z>sec)return;
  for(var z=r.z;z<r.z+r.h&&z<=sec;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){
   var ks=cellBoundaryKeys(x,y,z);
   for(var n=0;n<4;n++){
    var k=ks[n];if(B.has(k))continue;
    var q=parseKey(k),c=keyCells(q.ax,q.P,q.a,z),ra=roomAt(c[0]),rb=roomAt(c[1]);
    if(ra&&ra.z>sec)ra=null;if(rb&&rb.z>sec)rb=null;
    var fA=!!ra&&FLT.has(ra.id),fB=!!rb&&FLT.has(rb.id);if((fA&&(!rb||fB))||(fB&&(!ra||fA))){B.set(k,null);continue;}/* a floating room has no walls of its own: only those it shares with a built room stand */
    var hA=!!ra&&isHallC(c[0]),hB=!!rb&&isHallC(c[1]);
    /* A BRIDGE INTO A BUILDING'S HALLWAY (owner, 2026-11-16, of a bridge running into a corridor: "just make it part of the
       building. walls are solid no open faces"). Two hallways meeting have no wall between them, so where a bridge ran into
       a corridor the corridor's walls stood alone in the sky with their ends bare and the bridge's floor ran in under them.
       There the building's own wall is built across, with a doorway the hallway's width, as where a bridge meets a room.
       Not where the bridge comes into the side of a corridor (brSide): there the corridor's own wall is the wall */
    var brMeet=hA&&hB&&(ra.type==='bridge')!==(rb.type==='bridge');
    if(brMeet){var bIn=ra.type==='bridge'?0:1,bc=c[1-bIn],bn=c[bIn],bd=-1;for(var di=0;di<4;di++)if(bc[0]+DIR4[di][0]===bn[0]&&bc[1]+DIR4[di][1]===bn[1])bd=di;if(brSide(hall.get(ck(bc[0],bc[1],bc[2])),bd))brMeet=false;}
    if(!brMeet&&((hA&&(!rb||hB))||(hB&&(!ra||hA)))){B.set(k,null);continue;}
    var st=stateOf(k,ra,rb);
    if(!st||st==='none'){B.set(k,null);continue;}
    var dAx=q.ax==='X'?D[0]:D[1];
    var front=dAx>0?c[0]:c[1];
    var frontRoom=roomAt(front);
    var cut=0;if(z===sec)cut=2;else if(v.cutaway&&!frontRoom)cut=1;
    B.set(k,{k:k,ax:q.ax,P:q.P,a:q.a,z:z,s:st,ra:ra,rb:rb,c1:c[0],c2:c[1],front:front,cut:cut});
   }
  }
 });
 function infoAt(ax,P,a,z){return B.get(mkKey(ax,P,a,z))||null;}
 function topOf(i){
  if(i.top!=null)return i.top;/* a hallway's return wall (hallRet) stands as tall as the hallway's own wall */
  if(i.cut===2)return i.z+.5;if(i.cut===1)return i.z+.3;if(i.s==='half')return i.z+.36;
  var up=infoAt(i.ax,i.P,i.a,i.z+1);if(up&&!up.cut&&up.s!=='half')return i.z+1;return i.z+1-T;
 }
 /* --- slabs: which cubes have one (built under --- slabs --- below) --- */
 var slab=new Map();
 /* NO SLAB AT ALL (2026-11-22, THE ROOMS BETWEEN): a hole (model.holes) is an opening .84 across in its cube's slab, so a
    run of them is a grid of openings with ribs between. A cube in model.gone has no slab: side by side they are one
    opening (the pool's basin, the stairwell's well, the atrium's court). Such a cube is listed in model.holes too, so
    everything that keeps clear of a hole keeps clear of it */
 var GONE=new Set(model.gone||[]);
 rooms.forEach(function(r){if(FLT.has(r.id))return;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var k0=ck(x,y,r.z);if(!hall.has(k0)&&!GONE.has(k0))slab.set(k0,r.id);}});
 /* roofs: true for every room, or a Set of room ids (a run roofs some rooms; a hallway strip is left open) */
 if(v.roofs)rooms.forEach(function(r){if(FLT.has(r.id))return;var some=v.roofs!==true&&typeof v.roofs.has==='function';if(some&&!v.roofs.has(r.id))return;var k=r.z+r.h;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var kk=ck(x,y,k);if(some&&hall.has(ck(x,y,k-1)))continue;if(!slab.has(kk)&&!hall.has(kk))slab.set(kk,r.id);}});
 function hasS(x,y,k){return slab.has(ck(x,y,k));}
 /* ROOFS AND THE TOP FLOOR (ROOFX): in a run only. openTop: a cube of a room the run leaves open to the sky, with no
    floor and no room over it */
 var RXR=(ROOFX&&v.roofs&&v.roofs!==true&&typeof v.roofs.has==='function')?ROOFX:null;
 /* the rooms a monolith stands in (a window's goals): no stars in their walls, so it comes in sight where it did (sighttest) */
 var GOALR=new Set();if(RXR&&model.infinity&&model.infinity.goals)model.infinity.goals.forEach(function(g){var gr=g&&roomAt([g.x,g.y,g.z]);if(gr)GOALR.add(gr.id);});
 /* a level that is not a window: its one monolith, where a run puts it (solveMaze with the model's ends: model.goal, else autoEnds) */
 else if(RXR){var gq=model.goal,gr0=gq&&roomAt([gq.x,gq.y,gq.z]);if(!gr0){try{var ae=autoEnds(model,mazeGraph(model));gq=ae&&ae.goal;gr0=gq&&roomAt([gq.x,gq.y,gq.z]);}catch(_){gr0=null;}}if(gr0)GOALR.add(gr0.id);}
 function noGoal(c){var r=roomAt(c);return !r||!GOALR.has(r.id);}
 function openTop(c){var r=roomAt(c);return !!RXR&&!!r&&!FLT.has(r.id)&&r.type!=='bridge'&&!v.roofs.has(r.id)&&!hasS(c[0],c[1],c[2]+1)&&!occ.has(ck(c[0],c[1],c[2]+1));}
 /* ROOF CROWNS (roofCrowns): the cubes of roof under one are built with it (crownBuild), opened into it from below */
 var CRW=v.roofs?roofCrowns(model,v.roofs):[],CRB=new Set();CRW.forEach(function(c){c.cells.forEach(function(q){CRB.add(q);});});
 /* SKYLIGHT: an opening in the roof over the middle of a room three or more each way: a way in from the top */
 /* r.sky / r.nosky (THE SANDBOX'S ROOFS, 2026-11-19): a skylight in this room whatever the look says, or none; a room the owner asked for gets one however small */
 var SKY=new Set();if(v.roofs)rooms.forEach(function(r){/* SKYLIGHTS BY HAND (2026-11-22, THE ROOMS BETWEEN): r.skyAt, cubes of the room counted from its own corner, each opened in its roof as the seeded middle skylight is; they stand whatever nosky says */if(r.skyAt&&!FLT.has(r.id))r.skyAt.forEach(function(q){var K=ck(r.x+q[0],r.y+q[1],r.z+r.h);if(!occ.has(K))SKY.add(K);});if(r.nosky||!(r.sky||(AR&&AR.sky))||(!r.sky&&(r.w<3||r.d<3))||FLT.has(r.id))return;var qx=r.x+(r.w>>1),qy=r.y+(r.d>>1),qk=r.z+r.h;if(!occ.has(ck(qx,qy,qk)))SKY.add(ck(qx,qy,qk));});
 var PRC=PCS?{rooms:rooms,occ:occ,E:E,F:F,box:box,prism:prism,T:T,t:t,hT:hT,sec:sec,FLT:FLT,HO:HO,stair:stairCell,ladders:laddersAt,ext:extAt,hall:hall,crownNear:crownNear,blocks:els.blocks,floors:(els.floors=els.floors||[]),sg:function(){return ++SGN;},AR:AR,s:s,model:model,DET:DET,roomAt:roomAt,ck:ck,v:v,walls:walls,links:links,doorKeys:doorKeys,triPoly:triPoly,CRB:CRB,archO:s.archO||[0,0],seed:String(s.seed||''),rkey:function(r){var o=s.archO||[0,0];return (r.x-o[0])+','+(r.y-o[1])+','+r.z+','+r.w+','+r.d+','+r.h;}}:null;/* THE PIECES' view of the building (rooms, looks, room types); made before the columns so a room a piece claims (PCS.claims) gets no columns or vault ribs of core.js's own */
 /* FLOORS THAT CHANGE THE WAY (FLOORW, above buildScene): floorWays, the pick. Only where a run's layer has left
    model.floorw. A room takes one piece at most, by its place in its own building and the seed (a stream of its own for
    each piece), and only a plain room: one storey, built, not the start's or a monolith's, taken by no room type.
    FWL: what is built (els.fw). FWTOP: by slab cube, the rectangles its top and its underside leave out (the piece
    builds what is there: the grate, the stones). FWNR: cubes whose walls take no relief (a dais stands against them). FWNC: rooms that get
    none of the look's columns (the sunken court has its own four; the turntable needs the floor) */
 var FWL=[],FWTOP=new Map(),FWNR=new Set(),FWNC=new Set(),FWRUN=!!(v.roofs&&v.roofs!==true&&typeof v.roofs.has==='function');
 (function(){var IN=FLOORW&&model.floorw;if(!IN)return;
  var o=s.archO||[0,0],BUSY=new Set(IN.busy||[]),NEAR=new Set(IN.near||[]),SOFT=new Set(IN.soft||[]),PIL=new Set((model.pillars||[]).map(function(q){return ck(q[0],q[1],q[2]);})),used=new Set(),COMP=IN.comp||{};
  function hh(tag){var h=2166136261,i;for(i=0;i<tag.length;i++){h^=tag.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0;}
  function rk(tag,r){return hh(tag+':'+(r.x-o[0])+','+(r.y-o[1])+','+r.z+'#'+(s.seed||''));}
  function claimed(r){return r.pt!=null||!!(PCS&&PRC&&PCS.claims(PRC,r));}
  function cols(r){return !!(AR&&AR.cols)&&r.w>=4&&r.d>=4&&!FWNC.has(r.id)&&!r.court/* THE COURT: bare */;}
  /* a cube that touches one of the look's columns (COLUMNS, below: two rows a cube in from the long walls) */
  function colAt(x,y,r){if(!cols(r))return false;var i,hit=function(px,py){return(px===x||px===x+1)&&(py===y||py===y+1);};
   if(r.w>=r.d){for(i=1;i<r.w;i+=2)if(hit(r.x+i,r.y+1)||hit(r.x+i,r.y+r.d-1))return true;}else for(i=1;i<r.d;i+=2)if(hit(r.x+1,r.y+i)||hit(r.x+r.w-1,r.y+i))return true;return false;}
  function plain(r){return !FLT.has(r.id)&&r.h===1&&r.type!=='bridge'&&r.kind!=='hall'&&!r.spire&&!r.shaft&&!r.norl&&!r.cbar&&!r.stn&&r.z<=sec&&(IN.upTo==null||r.id<IN.upTo)&&r.id!==IN.start&&r.id!==IN.goal&&!GOALR.has(r.id)&&!claimed(r);}
  function own(x,y,k,r){var K=ck(x,y,k);return occ.get(K)===r&&slab.get(K)===r.id&&!hall.has(K)&&!CRB.has(K);}
  function free(x,y,k,r){var K=ck(x,y,k);return own(x,y,k,r)&&!BUSY.has(K)&&!stairCell.has(K)&&!HO.has(K)&&!CUT.has(K)&&!PIL.has(K)&&!used.has(K);}
  function open(x,y,k){return !hasS(x,y,k+1)&&!occ.has(ck(x,y,k+1));}
  function wallP(ax,P,a,z){var i=infoAt(ax,P,a,z);return !!i&&i.s==='full'&&!i.cut;}
  function each(r,f){for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)if(f(x,y)===false)return false;return true;}
  function cutAt(K,top,bot){var q=FWTOP.get(K);if(!q)FWTOP.set(K,q={top:[],bot:[]});if(top)q.top.push(top);if(bot)q.bot.push(bot);}
  /* the room under a cube of floor k, when that floor is its ceiling and it is a built room's own floor below; null otherwise */
  function under(x,y,k){var b=occ.get(ck(x,y,k-1));if(!b||b.z+b.h!==k||FLT.has(b.id)||b.type==='bridge'||hall.has(ck(x,y,k-1))||stairCell.has(ck(x,y,k-1)))return null;return b;}
  /* 9 THE SUNKEN COURT: a room three cubes or more each way, its floor whole, nothing in it but marks and the key
     (small things over the middles of cubes) and nothing at all in its four corner cubes (a column stands in each).
     Built the stepwell's way (pieces/rooms.js): a floor never goes below its own storey here (a room is read from a
     height all through the page, and under the ground floor is under the ground), so the court is the room's own
     floor and its edge is a kerb round it, two risers of a sixteenth up from an aisle along the walls and two down
     again into the court: the aisle to .3 from the walls' lines, a step to .425, the rim to .68, a step to .805, then
     the court. A column stands at each corner of the rim and beams lie over them */
  function basin(r){var k=r.z;if(r.w<3||r.d<3)return false;
   if(!each(r,function(x,y){var K=ck(x,y,k),cn=(x===r.x||x===r.x+r.w-1)&&(y===r.y||y===r.y+r.d-1);return own(x,y,k,r)&&!stairCell.has(K)&&!HO.has(K)&&!CUT.has(K)&&!PIL.has(K)&&!used.has(K)&&(!BUSY.has(K)||(!cn&&SOFT.has(K)));}))return false;
   var ins=function(u){return[r.x+u,r.y+u,r.x+r.w-u,r.y+r.d-u];};each(r,function(x,y){used.add(ck(x,y,k));});FWNC.add(r.id);
   FWL.push({k:'basin',r:r.id,z:k,A:ins(.3),B:ins(.425),C:ins(.68),D:ins(.805),d:.0625});return true;}
  /* 17 THE TURNTABLE: three cubes by three of free floor in a room, nothing beside a stair in it: a plate of radius 1.25
     with a screen 1.7 long. Where a room has no such block, two cubes by two (in a room of six cubes or more): a plate
     of radius .9, a screen 1.0 long. The plate's middle is the block's. The screen stops .4 short of the plate's edge at
     both ends, so there is always a way round it. Which way it turns and where it starts are the seed's */
  function turn(r){var k=r.z,n,c=[],x,y,i,j;
   for(n=3;n>=2&&!c.length;n--){if(r.w<n||r.d<n||(n===2&&r.w*r.d<6))continue;for(y=r.y;y<=r.y+r.d-n;y++)for(x=r.x;x<=r.x+r.w-n;x++){var ok=true;for(j=0;j<n&&ok;j++)for(i=0;i<n&&ok;i++)if(!free(x+i,y+j,k,r)||NEAR.has(ck(x+i,y+j,k)))ok=false;if(ok)c.push([x,y,n]);}}
   if(!c.length)return false;var h=rk('FWT',r),q=c[(h>>>8)%c.length];n=q[2];for(j=0;j<n;j++)for(i=0;i<n;i++)used.add(ck(q[0]+i,q[1]+j,k));FWNC.add(r.id);var R=n===3?1.25:.9;
   FWL.push({k:'turn',r:r.id,z:k,cx:q[0]+n/2,cy:q[1]+n/2,R:R,hl:R-.4,ht:.035,h:.72,lift:.02,w:((h>>>16)%2?.28:-.28),ph:((h>>>18)%628)/100});return true;}
  /* 16 STEPS OUT OF THE FLOOR: along a side of a room three cubes or more deep from it, a run of two to five cubes
     whose wall is plain behind every one (and the wall at the room's corner, where the run reaches it). The dais is
     that run, .92 deep: half a storey up where it and its steps are open to the sky, a quarter up under a roof (at a
     half a head would be in the ceiling; a quarter is a step the body takes anywhere along it, so there the steps
     are for the eye). It stands to the wall's face at a corner and stops .08 short of the cube's line where it ends
     along the wall. Steps .8 wide and .2 deep before its middle cube, a riser of an eighth each, the first level with
     the dais: four to the half, two to the quarter. The run, the steps' cube and the cube before them are free, and
     none of them is beside a stair, a ladder, a pad or a hole (the way onto one is never built over) */
  function rise(r){var k=r.z,h=rk('FWR',r),si;
   for(si=0;si<4;si++){var sd=((h>>>8)+si)%4,hz=sd%2===0,n=hz?r.w:r.d,dp=hz?r.d:r.w;if(n<2||dp<3)continue;
    var fx=sd===3?1:sd===1?-1:0,fy=sd===0?1:sd===2?-1:0,row=[],good=[],i,j;
    for(i=0;i<n;i++)row.push(sd===0?[r.x+i,r.y]:sd===2?[r.x+i,r.y+r.d-1]:sd===1?[r.x+r.w-1,r.y+i]:[r.x,r.y+i]);
    row.forEach(function(c,ci){var g=free(c[0],c[1],k,r)&&!NEAR.has(ck(c[0],c[1],k))&&!colAt(c[0],c[1],r)&&(sd===0?wallP('Y',r.y,c[0],k):sd===2?wallP('Y',r.y+r.d,c[0],k):sd===3?wallP('X',r.x,c[1],k):wallP('X',r.x+r.w,c[1],k));
     if(g&&ci===0)g=hz?wallP('X',r.x,c[1],k):wallP('Y',r.y,c[0],k);if(g&&ci===n-1)g=hz?wallP('X',r.x+r.w,c[1],k):wallP('Y',r.y+r.d,c[0],k);good.push(g);});
    for(i=0;i<n;i++){if(!good[i])continue;for(j=i;j+1<n&&good[j+1]&&j-i<4;j++);if(j===i)continue;
     var i0=i,i1=j,m=row[i0+((i1-i0+1)>>1)],sc=[m[0]+fx,m[1]+fy],lc=[m[0]+2*fx,m[1]+2*fy],sky=true;i=j;
     if(!free(sc[0],sc[1],k,r)||NEAR.has(ck(sc[0],sc[1],k))||colAt(sc[0],sc[1],r)||!own(lc[0],lc[1],k,r)||BUSY.has(ck(lc[0],lc[1],k))||stairCell.has(ck(lc[0],lc[1],k)))continue;
     for(j=i0;j<=i1;j++)if(!open(row[j][0],row[j][1],k))sky=false;if(!open(sc[0],sc[1],k))sky=false;
     var DD=.92,hi=sky?.5:.25,ns=Math.round(hi/.125),s0=hz?r.x:r.y,a0=i0===0?s0+hT:s0+i0+.08,a1=i1===n-1?s0+n-hT:s0+i1+1-.08,
      q=sd===0?[a0,r.y+hT,a1,r.y+DD]:sd===2?[a0,r.y+r.d-DD,a1,r.y+r.d-hT]:sd===3?[r.x+hT,a0,r.x+DD,a1]:[r.x+r.w-DD,a0,r.x+r.w-hT,a1],st=[];
     for(j=0;j<ns;j++){var u0=DD+j*.2,u1=u0+.2,hs=hi-.125*j;
      st.push(sd===0?[m[0]+.1,r.y+u0,m[0]+.9,r.y+u1,hs]:sd===2?[m[0]+.1,r.y+r.d-u1,m[0]+.9,r.y+r.d-u0,hs]:sd===3?[r.x+u0,m[1]+.1,r.x+u1,m[1]+.9,hs]:[r.x+r.w-u1,m[1]+.1,r.x+r.w-u0,m[1]+.9,hs]);}
     row.slice(i0,i1+1).concat([sc]).forEach(function(c){var K=ck(c[0],c[1],k);used.add(K);FWNR.add(K);});used.add(ck(lc[0],lc[1],k));
     FWL.push({k:'rise',r:r.id,z:k,q:q,h:hi,sd:sd,ends:[i0>0?1:0,i1<n-1?1:0],st:st,c:[m[0]+.5+fx*(.42+ns*.1),m[1]+.5+fy*(.42+ns*.1)]});return true;}}
   return false;}
  /* 18 STEPPING STONES: two cubes by two of an upper room's floor, or where it has none two cubes in a line; free, with
     no doorway on any of them, over free cubes of one room a storey down that is walked back up from with every gate
     shut (comp). The rest of the room's floor is in one piece, so every doorway is reached without the stones. Where
     the opening meets a wall the floor keeps a lip .06 wide along it (the wall stands on it). Stones .5 square: three
     along two cubes, evenly apart (.125 with no wall beside them, .095 between two), one across one cube. Of nine,
     one or two are left out by the seed; of three in a line, the middle one in one line of three */
  function stones(r){var k=r.z;if(k<1||r.w*r.d<4)return false;var c=[],x,y,i,j,bw,bh,sz=[[2,2],[2,1],[1,2]],si,inB=function(px,py,bx,by){return px>=bx&&px<bx+bw&&py>=by&&py<by+bh;};
   var side=function(cx,cy,dx,dy,bx,by){/* 0: the stones go on, 1: the room's floor, 2: a plain wall, -1: no good */var nx=cx+dx,ny=cy+dy;if(inB(nx,ny,bx,by))return 0;
    if(occ.get(ck(nx,ny,k))===r)return own(nx,ny,k,r)?1:-1;return(dx?wallP('X',dx>0?cx+1:cx,cy,k):wallP('Y',dy>0?cy+1:cy,cx,k))?2:-1;};
   for(si=0;si<3&&!(si===1&&c.length);si++){bw=sz[si][0];bh=sz[si][1];if(r.w<bw||r.d<bh||r.w*r.d<bw*bh+2)continue;
    for(y=r.y;y<=r.y+r.d-bh;y++)for(x=r.x;x<=r.x+r.w-bw;x++){var ok=true,rb=null,lip=[0,0,0,0];
     for(j=0;j<bh&&ok;j++)for(i=0;i<bw&&ok;i++){var px=x+i,py=y+j,b=free(px,py,k,r)&&!NEAR.has(ck(px,py,k))&&!colAt(px,py,r)?under(px,py,k):null;
      if(!b||b.h!==1||(rb&&b!==rb)||BUSY.has(ck(px,py,k-1))||HO.has(ck(px,py,k-1))||CUT.has(ck(px,py,k-1))||PIL.has(ck(px,py,k-1))){ok=false;break;}rb=b;
      [[0,-1,0],[1,0,1],[0,1,2],[-1,0,3]].forEach(function(d){var t=side(px,py,d[0],d[1],x,y);if(t<0)ok=false;else if(t===2)lip[d[2]]=1;});}
     if(!ok||!rb||rb.id===IN.goal||GOALR.has(rb.id)||claimed(rb)||COMP[rb.id]==null||COMP[rb.id]!==COMP[r.id])continue;
     /* what is left of the room's floor is in one piece */
     var rest=[],seen=new Set();each(r,function(cx,cy){if(!inB(cx,cy,x,y))rest.push([cx,cy]);});if(!rest.length||rest.some(function(q){return !own(q[0],q[1],k,r);}))continue;
     var st=[rest[0]];seen.add(rest[0][0]+','+rest[0][1]);while(st.length){var q0=st.pop();[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=q0[0]+d[0],ny=q0[1]+d[1],K=nx+','+ny;if(seen.has(K)||inB(nx,ny,x,y)||occ.get(ck(nx,ny,k))!==r)return;seen.add(K);st.push([nx,ny]);});}
     if(seen.size!==rest.length)continue;c.push([x,y,rb.id,lip,bw,bh]);}}
   if(!c.length)return false;var h=rk('FWS',r),q=c[(h>>>8)%c.length],gone=[];bw=q[4];bh=q[5];
   if(bw===2&&bh===2){var g1=(h>>>16)%9,g2=(h>>>20)%9;gone=[g1];if(g2!==g1&&(h>>>24)%2)gone.push(g2);}else if((h>>>16)%3===0)gone=[1];
   var L=q[3],Q=[q[0]+(L[3]?.06:0),q[1]+(L[0]?.06:0),q[0]+bw-(L[1]?.06:0),q[1]+bh-(L[2]?.06:0)];
   for(j=0;j<bh;j++)for(i=0;i<bw;i++){var K=ck(q[0]+i,q[1]+j,k);used.add(K);cutAt(K,Q,Q);}
   FWL.push({k:'stones',r:r.id,b:q[2],z:k,x:q[0],y:q[1],q:Q,n:[bw===2?3:1,bh===2?3:1],gone:gone});return true;}
  /* 8 GRATE FLOORS: one cube of an upper room's floor (two side by side in a room of six cubes or more), free, over a
     built room whose ceiling it is, never a monolith's. The lattice: 8 by 8 square holes .086 across between bars .024
     wide, .06 in from the cube's lines (so a wall on a line stands on stone), in a plate .03 thick */
  function grate(r){var k=r.z;if(k<1)return false;var c=[],okc=function(x,y){var b=free(x,y,k,r)&&!NEAR.has(ck(x,y,k))&&!colAt(x,y,r)?under(x,y,k):null;return !!b&&b.id!==IN.goal&&!GOALR.has(b.id)&&!claimed(b)&&!PIL.has(ck(x,y,b.z));};
   each(r,function(x,y){if(okc(x,y))c.push([x,y]);});if(!c.length)return false;
   var h=rk('FWG',r),q=c[(h>>>8)%c.length],put=function(x,y){var K=ck(x,y,k),W=[x+.06,y+.06,x+.94,y+.94];used.add(K);cutAt(K,W,W);FWL.push({k:'grate',r:r.id,z:k,x:x,y:y});};
   put(q[0],q[1]);if(r.w*r.d>=6){var nb=[[1,0],[0,1],[-1,0],[0,-1]],d0=(h>>>16)%4;for(var n=0;n<4;n++){var d=nb[(d0+n)%4];if(c.some(function(p){return p[0]===q[0]+d[0]&&p[1]===q[1]+d[1];})){put(q[0]+d[0],q[1]+d[1]);break;}}}
   return true;}
  var KIND=[['basin',basin,'FWb'],['rise',rise,'FWr'],['stones',stones,'FWs'],['turn',turn,'FWt'],['grate',grate,'FWg']];/* the ones few rooms fit first */
  rooms.slice().sort(function(a,b){return a.id-b.id;}).forEach(function(r){if(!plain(r))return;
   for(var i=0;i<KIND.length;i++){var pc=+FLOORW[KIND[i][0]]||0;if(pc>0&&rk(KIND[i][2],r)%100<pc&&KIND[i][1](r))return;}});
 })();
 /* ONE PIECE TO A PLACE (owner, 2026-11-19: "make sure there are no duplicates stacked on one another"). A wall that runs
    up through a floor (topOf: a wall stands on it) fills the slab's strip, k-T to k, together with the slab. Each keeps
    what is its own: the floor's top is the slab's, so the wall (and its corner post) leaves its top where a slab's top
    is drawn over it (slabOver); the outer face is the wall's, so the slab leaves its edge where the wall's face is
    (sEdge, in the slabs below). slabEx: how far each open edge of a slab reaches out (half a wall, or the eaves), as the
    slabs below build it. slabDrawn: its top is drawn whole near its edges (not a crown's, not over a stair's or a
    ladder's well, whose cut may reach the edge) */
 function slabEx(x,y,k){var tef=[!hasS(x,y-1,k),!hasS(x+1,y,k),!hasS(x,y+1,k),!hasS(x-1,y,k)];
  /* open edges reach half a wall thickness further, so slab edges line up with the outer face of the walls */
  /* EAVES: a roof (a slab with no room on it) reaches .4 of a cube out where there is nothing beside it at its own level or the one below */
  var roofS=!!(AR&&AR.eaves)&&k>0&&!occ.has(ck(x,y,k)),evo=function(nx,ny){return roofS&&!occ.has(ck(nx,ny,k-1))&&!occ.has(ck(nx,ny,k))&&!hall.has(ck(nx,ny,k-1))?.4:hT;};
  return{tef:tef,ex:[tef[0]&&!hall.has(ck(x,y-1,k))?evo(x,y-1):0,tef[1]&&!hall.has(ck(x+1,y,k))?evo(x+1,y):0,tef[2]&&!hall.has(ck(x,y+1,k))?evo(x,y+1):0,tef[3]&&!hall.has(ck(x-1,y,k))?evo(x-1,y):0]};}
 /* slabWell: the opening in a slab's top (hr, in plan): a hole, a skylight or a run's cut; the well of the flight or the
    hatch of the ladder under it. A long flight's well runs across two cubes: each floor square gets a notch up to the
    line between them (nt: the side the notch is open to) */
 function slabWell(x,y,k){var kk=ck(x,y,k),st=stairsAt.get(ck(x,y,k-1)),sx=st?null:extAt.get(ck(x,y,k-1)),ld=(st||sx)?null:laddersAt.get(ck(x,y,k-1)),hr=null,nt=null;
  if(!st&&!sx&&!ld&&(HO.has(x+','+y+','+k)||SKY.has(kk)||CUT.has(x+','+y+','+k)))hr=[x+.08,y+.08,x+.92,y+.92];
  if(st||sx){var sL=st||sx,I=stairInfo(sL),SPn=stairSpan(sL,AR),h1=SPn.rb,ha,wa0=SPn.wa!=null?SPn.wa:SPn.ra;
   if(sx)ha=I.sg>0?[1+wa0-.007,1]:[0,.007-wa0];else if(st.long)ha=I.sg>0?[0,h1]:[1-h1,1];else ha=I.sg>0?[.04,h1]:[1-h1,.96];
   if(I.ax==='x')hr=[x+ha[0],y+I.w0,x+ha[1],y+I.w1];else hr=[x+I.w0,y+ha[0],x+I.w1,y+ha[1]];
   if(sL.long)nt=I.ax==='x'?((I.sg>0)===!!sx?'E':'W'):((I.sg>0)===!!sx?'N':'S');}
  if(ld)hr=ld.spiral?[x+.08,y+.08,x+.92,y+.92]:ladderInfo(ld).hatch;
  return{hr:hr,nt:nt};}
 /* slabCuts: the places, in plan, where this slab's reach past its cube (slabEx) would lie on another slab's. Two slabs
    reaching into one empty cube from two sides (an inside corner of eaves, or of the half-wall reach) met in its corner:
    the reach along x keeps that corner and the reach along y gives it up; and a corner of the reach that lies over a cube
    with a slab of its own is that slab's. rectSub: a rectangle less such places, as rectangles (bands across y) */
 function slabCuts(x,y,k,ex){var out=[],dr=function(cx,cy){return slab.has(ck(cx,cy,k))&&!CRB.has(ck(cx,cy,k));};
  [[0,y-1,y-ex[0],y],[2,y+1,y+1,y+1+ex[2]]].forEach(function(s){if(!(ex[s[0]]>1e-9))return;var qy=s[1],v0=s[2],v1=s[3],q;
   if(dr(x-1,qy)&&(q=slabEx(x-1,qy,k).ex[1])>1e-9)out.push([x,v0,x+q,v1]);
   if(dr(x+1,qy)&&(q=slabEx(x+1,qy,k).ex[3])>1e-9)out.push([x+1-q,v0,x+1,v1]);
   if(ex[3]>1e-9&&hasS(x-1,qy,k))out.push([x-ex[3],v0,x,v1]);
   if(ex[1]>1e-9&&hasS(x+1,qy,k))out.push([x+1,v0,x+1+ex[1],v1]);});
  return out;}
 function rectSub(r,cuts){var E9=1e-9,cs=cuts.filter(function(c){return c[0]<r[2]-E9&&c[2]>r[0]+E9&&c[1]<r[3]-E9&&c[3]>r[1]+E9;});if(!cs.length)return[r];
  var ys=[r[1],r[3]],out=[];cs.forEach(function(c){[c[1],c[3]].forEach(function(v){if(v>r[1]+E9&&v<r[3]-E9)ys.push(v);});});ys.sort(function(a,b){return a-b;});
  for(var i=0;i+1<ys.length;i++){var ya=ys[i],yb=ys[i+1],xs=[[r[0],r[2]]];if(yb-ya<E9)continue;
   cs.forEach(function(c){if(c[1]>ya+E9||c[3]<yb-E9)return;var nx=[];xs.forEach(function(s){if(c[2]<=s[0]+E9||c[0]>=s[1]-E9){nx.push(s);return;}if(c[0]>s[0]+E9)nx.push([s[0],c[0]]);if(c[2]<s[1]-E9)nx.push([c[2],s[1]]);});xs=nx;});
   xs.forEach(function(s){out.push([s[0],ya,s[1],yb]);});}
  return out;}
 /* the edges of a piece p of the rectangle r that are drawn: those on r's own edges that were (fl: south, east, north, west) */
 function rectFl(p,r,fl){var E9=1e-9;return[Math.abs(p[1]-r[1])<E9&&fl[0]?1:0,Math.abs(p[2]-r[2])<E9&&fl[1]?1:0,Math.abs(p[3]-r[3])<E9&&fl[2]?1:0,Math.abs(p[0]-r[0])<E9&&fl[3]?1:0];}
 function slabDrawn(x,y,k){var kk=ck(x,y,k);return k<=sec&&slab.has(kk)&&!CRB.has(kk);}
 function slabOver(px,py,k){var fx=Math.floor(px),fy=Math.floor(py);for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){var sx=fx+dx,sy=fy+dy;if(!slabDrawn(sx,sy,k))continue;var q=slabEx(sx,sy,k).ex;if(!(px>sx-q[3]&&px<sx+1+q[1]&&py>sy-q[0]&&py<sy+1+q[2]))continue;
   var wl=slabWell(sx,sy,k),h=wl.hr;if(h&&px>h[0]-(wl.nt==='W'?1:0)-1e-6&&px<h[2]+(wl.nt==='E'?1:0)+1e-6&&py>h[1]-(wl.nt==='S'?1:0)-1e-6&&py<h[3]+(wl.nt==='N'?1:0)+1e-6)continue;/* in its well (a notch reaches out to its edge) */
   return true;}return false;}
 /* a hallway's floor: of the 3 by 3 squares (XS) of its cube, the middle and the arms m says (bits 1 E, 2 N, 4 W, 8 S) */
 function hallP(m,i,j){if(i===1&&j===1)return true;if(j===1)return i===2?!!(m&1):i===0?!!(m&4):false;if(i===1)return j===2?!!(m&2):j===0?!!(m&8):false;return false;}
 function hallOver(px,py,k){var x=Math.floor(px),y=Math.floor(py),h=hall.get(ck(x,y,k));if(!h||FLT.has(h.r.id))return false;var fx=px-x,fy=py-y;return hallP(h.m,fx<XS[1]?0:fx<XS[2]?1:2,fy<XS[1]?0:fy<XS[2]?1:2);}
 /* ONE PIECE TO A PLACE: a floor's top (a slab's or a hallway's) is drawn over this point at height k */
 function floorOver(px,py,k){return slabOver(px,py,k)||hallOver(px,py,k);}
 /* --- wall junctions: a post fills each corner / T / cross so walls read as one connected piece --- */
 var JN=new Map();
 B.forEach(function(i){if(!i)return;var X=i.ax==='X',v0=X?[i.P,i.a]:[i.a,i.P],v1=X?[i.P,i.a+1]:[i.a+1,i.P],d0=X?'N':'E',d1=X?'S':'W';
  [[v0,d0],[v1,d1]].forEach(function(q){var kk=q[0][0]+','+q[0][1]+','+i.z,j=JN.get(kk);if(!j)JN.set(kk,j={x:q[0][0],y:q[0][1],z:i.z,w:{}});j.w[q[1]]=i;});});
 /* A HALLWAY'S RETURN WALLS (owner, 2026-11-18, of two bare wall ends where a corridor opens on wider floor: "why do we keep
    have this issue?"). A hallway's walls stand inside its cube (XS) and a full-width cube's stand on its edge, and the end of
    a hallway wall was only shut for the neighbours shut() knows. Where a hallway's arm d opens on a cube drawn full width
    with no wall between them (the cubes of its own corridor round a staircase, stairCell; a room joined by an open side),
    each of its two walls turns the corner there and runs out along the cube's edge to the cube's corner: the end of the
    wall and the strip beside it are closed, whatever the neighbour is. The return is a wall on that edge to the corner
    posts (JN), so a wall of the full-width cube arriving at the corner joins it with a post and no end face.
    Not where the arm opens on the air or on a floating room: nothing stands there to join */
 function hallRet(h,d){if(!h||FLT.has(h.r.id)||!(h.m>>d&1))return false;var nc=[h.x+DIR4[d][0],h.y+DIR4[d][1],h.z],q=occ.get(ck(nc[0],nc[1],nc[2]));
  if(!q||q.z>sec||FLT.has(q.id)||hall.has(ck(nc[0],nc[1],nc[2])))return false;return !B.get(bkey([h.x,h.y,h.z],nc));}
 function hallTop(z,ax,b){if(z===sec)return[z+.5,5,2];var fr=ax==='X'?(b===1?D[0]>0:D[0]<0):(b===1?D[1]>0:D[1]<0);if(v.cutaway&&fr)return[z+.3,5,1];return[z+1-T,0,0];}/* top, tone, cut: as hgt in the hallway walls below */
 hall.forEach(function(h){for(var d=0;d<4;d++){if(!hallRet(h,d))continue;
  for(var b=1;b<=2;b++){var ya=d===1||d===3,wE=ya?(d===3?h.y:h.y+1):(d===2?h.x:h.x+1),ue=(ya?h.x:h.y)+(b===1?0:1),vx=ya?ue:wE,vy=ya?wE:ue,dn=ya?(b===1?'E':'W'):(b===1?'N':'S'),
    ht=hallTop(h.z,ya?'X':'Y',b),kk=vx+','+vy+','+h.z,j=JN.get(kk);if(!j)JN.set(kk,j={x:vx,y:vy,z:h.z,w:{}});
   if(!j.w[dn])j.w[dn]={ax:ya?'Y':'X',P:wE,a:ya?h.x:h.y,z:h.z,s:'full',cut:ht[2],ra:h.r,rb:null,top:ht[0],ret:1};}}});
 function postAt(vx,vy,z){var j=JN.get(vx+','+vy+','+z);return j&&j.post?j:null;}
 JN.forEach(function(j){var w=j.w,ns=!!(w.N||w.S),ew=!!(w.E||w.W);if(!ns||!ew)return;
  var top=0,tall=null;['N','S','E','W'].forEach(function(d){if(w[d]){var t=topOf(w[d]);if(t>top){top=t;tall=w[d];}}});j.post=true;j.top=top;j.tall=tall;});
 JN.forEach(function(j){if(!j.post)return;
  var w=j.w,x0=j.x-hT,x1=j.x+hT,y0=j.y-hT,y1=j.y+hT,z0=j.z,top=j.top,i=j.tall,r=(i.ra||i.rb),meta={r:r?r.id:null},e=E(j.x-.5,j.y-.5,j.z,1);
  function h(d){return w[d]?topOf(w[d]):z0;}
  /* each side: from the top of a wall arriving on that side (or the floor) up to the post top; vertical edges hidden where a wall face continues */
  function side(d,P,n,cw,ccw){var hb=h(d);if(hb>=top-1e-6)return;var a=P[0],b=P[1];F(e,[[a[0],a[1],hb],[b[0],b[1],hb],[b[0],b[1],top],[a[0],a[1],top]],n,null,meta,[1,w[cw]?0:1,1,w[ccw]?0:1]);}
  side('S',[[x0,y0],[x1,y0]],[0,-1,0],'E','W');side('E',[[x1,y0],[x1,y1]],[1,0,0],'N','S');side('N',[[x1,y1],[x0,y1]],[0,1,0],'W','E');side('W',[[x0,y1],[x0,y0]],[-1,0,0],'S','N');
  function same(d){return w[d]&&Math.abs(topOf(w[d])-top)<1e-6;}
  var q4=hT/2,up=top>=z0+1-1e-6,qc=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(q){return up&&floorOver(j.x+q[0]*q4,j.y+q[1]*q4,z0+1);}),pe=[same('S')?0:1,same('E')?0:1,same('N')?0:1,same('W')?0:1];
  /* ONE PIECE TO A PLACE: up through a floor, its top is the slab's; where slabs cover only some quarters of it (a tall room, a
     well, a roof's edge beside it), the post keeps the others, each quarter's outer edges as the whole top's */
  if(!qc[0]&&!qc[1]&&!qc[2]&&!qc[3])F(e,[[x0,y0,top],[x1,y0,top],[x1,y1,top],[x0,y1,top]],[0,0,1],i.cut?5:0,meta,pe);
  else qc.forEach(function(c,qi){if(c)return;var sx=qi===1||qi===2,sy=qi>1,a=sx?j.x:x0,b=sx?x1:j.x,cc=sy?j.y:y0,d=sy?y1:j.y;
   F(e,[[a,cc,top],[b,cc,top],[b,d,top],[a,d,top]],[0,0,1],i.cut?5:0,meta,[sy?0:pe[0],sx?pe[1]:0,sy?pe[2]:0,sx?0:pe[3]]);});
  F(e,[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],[0,0,-1],null,meta,[0,0,0,0]);
 });
 B.forEach(function(i){
  if(!i)return;
  var e=E(i.front[0],i.front[1],i.front[2],1);
  var P=i.P,X=i.ax==='X';
  var W0=X?function(u,vv,z){return[P+vv,u,z];}:function(u,vv,z){return[u,P+vv,z];},W=W0;
  var nP=X?[1,0,0]:[0,1,0],nM=X?[-1,0,0]:[0,-1,0],uP=X?[0,1,0]:[1,0,0],uM=X?[0,-1,0]:[-1,0,0];
  var z0=i.z,z1=topOf(i),a0=i.a,a1=i.a+1;
  var nA=infoAt(i.ax,P,i.a-1,i.z),nB=infoAt(i.ax,P,i.a+1,i.z);
  var endA=!!(nA&&Math.abs(topOf(nA)-z1)<1e-6),endB=!!(nB&&Math.abs(topOf(nB)-z1)<1e-6);
  if(X?postAt(P,a0,i.z):postAt(a0,P,i.z))endA=true;if(X?postAt(P,a1,i.z):postAt(a1,P,i.z))endB=true;
  /* ONE PIECE TO A PLACE (owner, 2026-11-19: "make sure there are no duplicates stacked on one another"). A corner post
     (JN) is the junction's whole square; a wall arriving at one stops at the post's face, so the post's sides, top and
     underside and the wall's are never in one place twice (the wall ran on to the post's middle: half the post's side
     was the wall's face drawn again, and the post's top and underside the wall's). W keeps every point of this wall's
     own faces between the posts; the layout (doorway, cuts, relief) is still measured from the cube's edge */
  var cA=(X?postAt(P,a0,i.z):postAt(a0,P,i.z))?a0+hT:a0,cB=(X?postAt(P,a1,i.z):postAt(a1,P,i.z))?a1-hT:a1;
  if(cA>a0||cB<a1)W=function(u,vv,z){return W0(u<cA?cA:u>cB?cB:u,vv,z);};
  /* and a wall that runs up through a floor leaves its top to the slab whose top is drawn over it (slabOver) */
  /* each half of the top (either side of the wall's middle line), in stretches (at each end half a wall and the eaves' .4,
     the reaches of a floor from the cube beside (slabEx), and a hallway's arm (XS), between them), is the floor's where a slab's or a hallway's top is
     over it: beside a tall room, a well or a roof's edge a slab reaches only to the middle line, and the wall keeps the rest */
  var TBK=[a0,a0+hT,a0+XS[1],a0+.4,a1-.4,a0+XS[2],a1-hT,a1].sort(function(p,q){return p-q;}),TBD=TBK.slice(1).map(function(b,bi){return[TBK[bi],b];}).filter(function(q){return q[1]-q[0]>1e-9;}).map(function(q){var um=(q[0]+q[1])/2,up=z1>=z0+1-1e-6,pm=W0(um,-hT/2,0),pp=W0(um,hT/2,0);return{u0:q[0],u1:q[1],m:up&&floorOver(pm[0],pm[1],z0+1),p:up&&floorOver(pp[0],pp[1],z0+1)};}),
   TOPS=TBD.every(function(q){return q.m&&q.p;}),TNONE=TBD.every(function(q){return !q.m&&!q.p;});
  function wTop(u0,u1,ed){if(TOPS)return;
   if(TNONE){F(e,[W(u0,-hT,z1),W(u1,-hT,z1),W(u1,hT,z1),W(u0,hT,z1)],[0,0,1],tTop,base,ed);return;}
   var run=null,out=[];TBD.forEach(function(q){var s0=Math.max(q.u0,u0,cA),s1=Math.min(q.u1,u1,cB);if(s1-s0<1e-9)return;
    if(run&&run.m===q.m&&run.p===q.p&&Math.abs(run.s1-s0)<1e-9)run.s1=s1;else out.push(run={s0:s0,s1:s1,m:q.m,p:q.p});});
   out.forEach(function(r){if(r.m&&r.p)return;var v0=r.m?0:-hT,v1=r.p?0:hT;
    F(e,[W(r.s0,v0,z1),W(r.s1,v0,z1),W(r.s1,v1,z1),W(r.s0,v1,z1)],[0,0,1],tTop,base,[r.m?0:ed[0],r.s1>=Math.min(u1,cB)-1e-9?ed[1]:0,r.p?0:ed[2],r.s0<=Math.max(u0,cA)+1e-9?ed[3]:0]);});}
  var fr=roomAt(i.front);if(fr&&fr.z>sec)fr=null;
  var other=fr===i.ra?i.rb:i.ra;
  var base={r:fr?fr.id:(other?other.id:null),r2:fr&&other?other.id:null,k:i.k,ws:i.s};
  var mP={r:base.r,r2:base.r2,k:base.k,ws:base.ws,o:i.c2},mM={r:base.r,r2:base.r2,k:base.k,ws:base.ws,o:i.c1};
  var tTop=i.cut?5:0;
  function piece(u0,u1,eA,eB){
   var em=[1,eB?0:1,1,eA?0:1];
   F(e,[W(u0,hT,z0),W(u1,hT,z0),W(u1,hT,z1),W(u0,hT,z1)],nP,null,mP,em);
   F(e,[W(u1,-hT,z0),W(u0,-hT,z0),W(u0,-hT,z1),W(u1,-hT,z1)],nM,null,mM,[1,eA?0:1,1,eB?0:1]);
   wTop(u0,u1,em);
   if(!eA)F(e,[W(u0,-hT,z0),W(u0,hT,z0),W(u0,hT,z1),W(u0,-hT,z1)],uM,null,base);
   if(!eB)F(e,[W(u1,hT,z0),W(u1,-hT,z0),W(u1,-hT,z1),W(u1,hT,z1)],uP,null,base);
   under(u0,u1);
  }
  /* the underside of a stretch of wall (see wallRun) */
  function under(u0,u1){F(e,[W(u0,hT,z0),W(u1,hT,z0),W(u1,-hT,z0),W(u0,-hT,z0)],[0,0,-1],null,base,[0,0,0,0]);}
  /* A PIERCED FRIEZE (ROOFS AND THE TOP FLOOR, FRZ below): piece() with three eight-point stars cut through, a quarter,
     a half and three quarters along the cube, their middles .62 over the floor, so they clear the relief's piers (at
     the cube's ends), the pilasters' capitals (from .735) and its band (from .81). Smaller and lower than at first
     (owner, 2026-11-23: they ran into the trim at .69, radius .085). Not lower than .62: at .6 a ray from the start of
     level 28 reached the monolith through them (sighttest). The faces keep the stars as holes; their insides
     are decoration. A block on the wall's middle line over their height shuts them to the body and the sphere */
  function friezePiece(u0,u1,eA,eB){var em=[1,eB?0:1,1,eA?0:1],vc=z0+.62,ro=.06,ri=ro*.72,SP=[.22,.5,.78].map(function(f){var cu=a0+f,p=[],q;for(q=0;q<16;q++){var t2=q*Math.PI/8+Math.PI/16,rr=q%2?ri:ro;p.push([cu+rr*Math.cos(t2),vc+rr*Math.sin(t2)]);}return{c:[cu,vc],p:p};}),
    hl=function(vv){return SP.map(function(h){return h.p.map(function(q){return W(q[0],vv,q[1]);});});},rm={r:base.r,r2:base.r2,k:base.k,ws:base.ws,det:1};
   F(e,[W(u0,hT,z0),W(u1,hT,z0),W(u1,hT,z1),W(u0,hT,z1)],nP,null,mP,em,hl(hT));
   F(e,[W(u1,-hT,z0),W(u0,-hT,z0),W(u0,-hT,z1),W(u1,-hT,z1)],nM,null,mM,[1,eA?0:1,1,eB?0:1],hl(-hT));
   SP.forEach(function(h){for(var q=0;q<h.p.length;q++){var A=h.p[q],B2=h.p[(q+1)%h.p.length],mu=h.c[0]-(A[0]+B2[0])/2,mz=h.c[1]-(A[1]+B2[1])/2,ml=Math.hypot(mu,mz)||1;
    F(e,[W(A[0],-hT,A[1]),W(B2[0],-hT,B2[1]),W(B2[0],hT,B2[1]),W(A[0],hT,A[1])],X?[0,mu/ml,mz/ml]:[mu/ml,0,mz/ml],null,rm,[0,0,0,0]);}});
   wTop(u0,u1,em);
   if(!eA)F(e,[W(u0,-hT,z0),W(u0,hT,z0),W(u0,hT,z1),W(u0,-hT,z1)],uM,null,base);
   if(!eB)F(e,[W(u1,hT,z0),W(u1,-hT,z0),W(u1,-hT,z1),W(u1,hT,z1)],uP,null,base);
   under(u0,u1);
   var p0=W0(u0,0,z0),p1=W0(u1,0,z0);els.blocks.push({x0:p0[0],y0:p0[1],x1:p1[0],y1:p1[1],z0:vc-ro-.06,z1:vc+ro+.06});}
  /* RELIEF: what stands out of this stretch of wall, on both its faces. spans: the stretches the plinth runs along
     (a doorway breaks it); cz: the band under the top is left out where it would start under this height (a doorway's
     or a window's frame); pm: the most a pier may reach in from each end. Solids, each closed but for the face on the
     wall (the plinth also its foot, which is on the floor), decoration (det 1: the walker does not meet them), no edge
     of their own in the drawing (the walkthrough finds its lines from the planes). A pier stands where the wall's
     place along its run is a multiple of pi[2], and where the run ends, half of it from each of the two stretches */
  /* PILASTERS AND NICHES (owner, 2026-11-21, of a sketch of seven ways to give the walls depth: "1-4"). RL.pil: a pier
     is a pilaster, Greek: a base over the plinth, the shaft, a capital of two steps, and the band is an entablature of
     two (a fascia under a cornice). RL.ni [in a hundred, how far out]: on a whole plain wall, a face may have a niche,
     Middle Eastern: a thick stretch from the floor to the top (u .2 to .8 of the cube) with a deep blind niche cut in it,
     its head corbelled in three steps as the muqarnas doorways, a sill standing proud under it. The plinth and the band
     stop at its sides. It stands further out than the body's radius (.08), so the walker meets it (els.blocks); the rest
     of the relief stays decoration. Picked by the wall's own place, the face and the seed, as the maze walls. One shell:
     the front with the niche as its hole, its top and ends, the niche's sides; the niche's back is the wall's own face */
  function rlf(spans,cz,pm,whole,nio){var W=W0/* relief stands out of the faces, end to end as before */,RL=RELIEF,pmod=Math.max(1,RL.pi[2]|0),zp=z0+RL.pl[0],zc1=Math.min(z1-.012,z0+.93),zc0=zc1-RL.co[0],hasC=zc0>=cz&&zc0>zp+.2,PIL=!!RL.pil,zf=PIL?zc0-.05:zc0,zt=hasC?zf:zc1,pw=Math.min(RL.pi[0],pm),
    pA=!endA||((Math.round(a0)%pmod)+pmod)%pmod===0,pB=!endB||((Math.round(a1)%pmod)+pmod)%pmod===0;
   [[1,nP,mP],[-1,nM,mM]].forEach(function(q){var sd=q[0],mt={r:q[2].r,r2:q[2].r2,k:q[2].k,ws:q[2].ws,o:q[2].o,det:3/* RELIEF: Grey draws it in the wall's grey */},Z4=[0,0,0,0],
     blk=function(ua,ub,za,zb,d,bot){if(ub-ua<.02||zb-za<.02)return;var va=sd*hT,vb=sd*(hT+d);F(e,[W(ua,vb,za),W(ub,vb,za),W(ub,vb,zb),W(ua,vb,zb)],q[1],null,mt,Z4);if(bot)F(e,[W(ua,va,za),W(ub,va,za),W(ub,vb,za),W(ua,vb,za)],[0,0,-1],null,mt,Z4);F(e,[W(ua,va,zb),W(ub,va,zb),W(ub,vb,zb),W(ua,vb,zb)],[0,0,1],null,mt,Z4);
      F(e,[W(ua,va,za),W(ua,vb,za),W(ua,vb,zb),W(ua,va,zb)],uM,null,mt,Z4);F(e,[W(ub,va,za),W(ub,vb,za),W(ub,vb,zb),W(ub,va,zb)],uP,null,mt,Z4);};
    var NI=null;if(nio){if(nio.indexOf(sd)>=0&&a1-a0>.99)NI=[a0+.2,a1-.2];}else if(whole&&!FRZ&&RL.ni&&RL.ni[0]>0&&a1-a0>.99){var qh=2166136261,qk=screenKey(i.k,s.archO)+'#nic#'+sd+'#'+(s.seed||'');for(var qq=0;qq<qk.length;qq++){qh^=qk.charCodeAt(qq);qh=Math.imul(qh,16777619);}qh^=qh>>>16;qh=Math.imul(qh,0x85ebca6b);qh^=qh>>>13;qh=Math.imul(qh,0xc2b2ae35);qh^=qh>>>16;qh>>>=0;if(qh%100<RL.ni[0])NI=[a0+.2,a1-.2];}
    var cut=function(sp){return NI?[[sp[0],Math.min(sp[1],NI[0])],[Math.max(sp[0],NI[1]),sp[1]]]:[sp];};/* the plinth and the band stop at a niche's sides */
    if(!nio)spans.forEach(function(sp){cut(sp).forEach(function(c){blk(c[0],c[1],z0,zp,RL.pl[1],false);});});
    if(hasC&&!nio)cut([a0,a1]).forEach(function(c){if(PIL){blk(c[0],c[1],zf,zc0,RL.co[1]-.005,true);blk(c[0],c[1],zc0,zc1,RL.co[1]+.03,true);}else blk(c[0],c[1],zc0,zc1,RL.co[1],true);});
    if(pw>=.04&&!nio){var pier=function(A){/* A: the end of the run it stands at, the pier reaching in from it by w */var at=function(w){w=Math.min(w,pm);return A===a0?[a0,a0+w]:[a1-w,a1];},u;
      if(!PIL){u=at(pw);blk(u[0],u[1],zp,zt,RL.pi[1],false);return;}
      var zs=z0+.12,zk=zt-.075;u=at(pw+.035);blk(u[0],u[1],z0,zs,RL.pl[1]+.02,false);/* the base, over the plinth */
      u=at(pw);blk(u[0],u[1],zs,zk,RL.pi[1],false);/* the shaft */
      u=at(pw+.015);blk(u[0],u[1],zk,zk+.035,RL.pi[1]+.02,true);u=at(pw+.035);blk(u[0],u[1],zk+.035,zt,RL.pi[1]+.035,true);/* the capital, two steps */};
     if(pA)pier(a0);if(pB)pier(a1);}
    if(NI){var d=RL.ni[1],va=sd*hT,vb=sd*(hT+d),ma=NI[0],mb=NI[1],mu=(ma+mb)/2,nw=.15,ns=z0+.16,nj=z0+.56,st=.04,sr=.055,
      H2=[[mu-nw,ns],[mu+nw,ns],[mu+nw,nj],[mu+nw-st,nj],[mu+nw-st,nj+sr],[mu+nw-2*st,nj+sr],[mu+nw-2*st,nj+2*sr],[mu+nw-3*st,nj+2*sr],[mu+nw-3*st,nj+3*sr],
          [mu-nw+3*st,nj+3*sr],[mu-nw+3*st,nj+2*sr],[mu-nw+2*st,nj+2*sr],[mu-nw+2*st,nj+sr],[mu-nw+st,nj+sr],[mu-nw+st,nj],[mu-nw,nj]];/* round the niche, the way u then z turn (its inside on the left of each side) */
     F(e,[W(ma,vb,z0),W(mb,vb,z0),W(mb,vb,zc1),W(ma,vb,zc1)],q[1],null,mt,Z4,[H2.map(function(p){return W(p[0],vb,p[1]);})]);
     F(e,[W(ma,va,zc1),W(mb,va,zc1),W(mb,vb,zc1),W(ma,vb,zc1)],[0,0,1],null,mt,Z4);
     F(e,[W(ma,va,z0),W(ma,vb,z0),W(ma,vb,zc1),W(ma,va,zc1)],uM,null,mt,Z4);F(e,[W(mb,va,z0),W(mb,vb,z0),W(mb,vb,zc1),W(mb,va,zc1)],uP,null,mt,Z4);
     H2.forEach(function(p,hi){var r=H2[(hi+1)%H2.length],du=r[0]-p[0],dz=r[1]-p[1],l=Math.hypot(du,dz)||1;/* the niche's side along this edge, looking into the niche */
      F(e,[W(p[0],va,p[1]),W(r[0],va,r[1]),W(r[0],vb,r[1]),W(p[0],vb,p[1])],[-uP[0]*dz/l,-uP[1]*dz/l,du/l],null,mt,Z4);});
     var sv=sd*(hT+d+.025),sa=mu-nw-.04,sb=mu+nw+.04,sz=ns-.035;/* the sill: its top one plane with the niche's floor */
     F(e,[W(sa,sv,sz),W(sb,sv,sz),W(sb,sv,ns),W(sa,sv,ns)],q[1],null,mt,Z4);F(e,[W(sa,vb,ns),W(sb,vb,ns),W(sb,sv,ns),W(sa,sv,ns)],[0,0,1],null,mt,Z4);F(e,[W(sa,vb,sz),W(sb,vb,sz),W(sb,sv,sz),W(sa,sv,sz)],[0,0,-1],null,mt,Z4);
     F(e,[W(sa,vb,sz),W(sa,sv,sz),W(sa,sv,ns),W(sa,vb,ns)],uM,null,mt,Z4);F(e,[W(sb,vb,sz),W(sb,sv,sz),W(sb,sv,ns),W(sb,vb,ns)],uP,null,mt,Z4);
     [[ma,vb,mb,vb],[ma,va,ma,vb],[mb,va,mb,vb]].forEach(function(b){var p=W(b[0],b[1],z0),r=W(b[2],b[3],z0);els.blocks.push({x0:p[0],y0:p[1],x1:r[0],y1:r[1],z0:z0,z1:zc1});});}});}
  var kind=i.s,SLOT=kind==='slot',H=z1-z0,inHall=isHallC(i.c1)||isHallC(i.c2),DW=inHall?DWH:Math.max(DWH,DWR);if(SLOT){kind='door';DW=Math.max(DW,.7);}/* a slot: a low wide opening to slide through */
  if(MIXD&&kind==='door'&&!inHall&&i.ra&&i.rb&&wideOpen(i.k))DW=.86;
  var DO0=.5-DW/2,DO1=.5+DW/2;
  if(i.cut&&kind==='door'){piece(a0,a0+DO0,endA,false);piece(a0+DO1,a1,false,endB);return;}
  /* ROUND DOORWAY (THE TUBE, 2026-11-16, owner: "lets makt the doors round too"): a tube's doorway (an opening, with
     roundOpen) is a round hole the size of the tube, cut as the screen wall's large circle is (its inside through the
     wall's thickness drawn too), its middle at the tube's middle (INF_TUBE_R over the floor). Open to the walker as any
     doorway (no block): the walker reads the wall's state, not this */
  function boreSide(){var o1=occ.has(ck(i.c1[0],i.c1[1],i.c1[2])),o2=occ.has(ck(i.c2[0],i.c2[1],i.c2[2]));return o2&&!o1?1:o1&&!o2?-1:0;}/* THE ROUND BORE: which side of the wall the door's cube is (+ the c2 side) */
  if(FULLO&&kind==='door'&&OPEN&&OPEN.has(i.k)&&!i.cut&&H>.87){var bs=boreSide();if(bs){/* THE ROUND BORE's collar to the walker (it is decoration, det): its sides, and its face either side of the doorway */
   var bro=TUBE_BORE.ro,bv0=bs*hT,bv1=bs*(hT+TUBE_BORE.d),bd=Math.min(bro,DW/2),bk=function(u0,v0,u1,v1){var p=W0(u0,v0,z0),q=W0(u1,v1,z0);els.blocks.push({x0:p[0],y0:p[1],x1:q[0],y1:q[1],z0:z0,z1:z0+.9});};
   bk(a0+.5-bro,bv0,a0+.5-bro,bv1);bk(a0+.5+bro,bv0,a0+.5+bro,bv1);bk(a0+.5-bro,bv1,a0+.5-bd,bv1);bk(a0+.5+bd,bv1,a0+.5+bro,bv1);}}
  if(ROUNDO&&kind==='door'&&OPEN&&OPEN.has(i.k)&&!i.cut&&H>.87){screenWall(3);return;}/* walls are .9 to 1 tall */
  /* SCREEN WALLS (arch.screen: how many plain walls in a hundred): a plain wall is cut through in a pattern, picked by the
     wall's own place and the seed: 0 an array of square cuts (four by three), 1 the same of round cuts, 2 one large round
     opening. You see through into the next room or out to the sky; nothing a body can pass (the cuts are small; the
     large round opening's sill is lower than a step, so it is shut to the walker by a block, els.blocks). The wall is
     still a wall to the walker; the insides of the cuts are decoration (det) */
  /* THE SANDBOX'S FINISH (2026-11-19, owner: level 1's "columns and screens missing"): a wall a sandbox layer painted
     (model.finish, by the wall's key in its own building, app/sandbox_apply.js) is cut as the sandbox shows it, over the
     seeded pick below: 'screen', 'maze' or 'ring' (a maze cut through it, square or round), or 'plain' (no ornament) */
  var FIN=model.finish&&kind==='full'&&!i.cut&&H>.85?model.finish[i.k]:null;
  /* THE HOUSE'S WALLS (owner, 2026-12-03: "LETS ADD DECORATIONS TO THE PLAIN WALLS", picked "Arched niches" and "Lattice
     screens"): a finish of 'niche' gives the wall rlf's niche alone (no plinth, band or pier), on each face with a room
     behind it, even in a room that takes no relief (r.norl); 'screen0' to 'screen2' a screen wall of that cut (square
     cuts, round cuts, one large round opening). Either is plain to everything else */
  var NIO=null;if(FIN==='niche'){NIO=[];if(RELIEF)[1,-1].forEach(function(sd){var p=W0((a0+a1)/2,sd*.5,z0+.5);if(occ.get(ck(Math.floor(p[0]),Math.floor(p[1]),Math.floor(z0+.02))))NIO.push(sd);});FIN='plain';}
  if(FIN==='screen0'||FIN==='screen1'||FIN==='screen2'){screenWall(+FIN.charAt(6));return;}/* keys in the model's cubes: infinityWindow and infinityFaintBuilding move them with the building */
  /* THE PIECES' view of this wall (app/pieces/base.js): what a piece needs to build it as this loop would */
  function pcx(){return {i:i,e:e,X:X,W:W,W0:W0,F:F,box:box,prism:prism,nP:nP,nM:nM,uP:uP,uM:uM,a0:a0,a1:a1,z0:z0,z1:z1,hT:hT,T:T,endA:endA,endB:endB,base:base,mP:mP,mM:mM,wTop:wTop,under:under,piece:piece,blocks:els.blocks,sg:function(){return ++SGN;},key:screenKey(i.k,s.archO),seed:String(s.seed||''),fin:model.finish?model.finish[i.k]||null:null,AR:AR,s:s,model:model,DET:DET,kind:kind,inHall:inHall,busy:mazeBusy,H:H,DW:DW,stair:stairCell,roomAt:roomAt,ck:ck};}
  if(PCS&&kind==='full'&&!i.cut&&H>.85&&PCS.wall(pcx()))return;
  if(FIN==='screen'||FIN==='maze'||FIN==='ring'){var fk=screenKey(i.k,s.archO)+'#fin#'+(s.seed||''),fh=2166136261;for(var fq=0;fq<fk.length;fq++){fh^=fk.charCodeAt(fq);fh=Math.imul(fh,16777619);}fh>>>=0;
   if(FIN==='screen'){screenWall((fh>>>8)%3);return;}
   var ft=(AR&&AR.mazeT)|0;if(FIN==='ring'){ft=Math.max(1,ft);fh|=128;}else fh&=~128;mazeOrn(fh,ft);return;}
  if(FIN!=='plain'&&AR&&AR.screen&&kind==='full'&&!i.cut&&H>.85){var sh=2166136261,sk=screenKey(i.k,s.archO)+'#'+(s.seed||'');for(var sq=0;sq<sk.length;sq++){sh^=sk.charCodeAt(sq);sh=Math.imul(sh,16777619);}sh>>>=0;
   if(sh%100<AR.screen){screenWall((sh>>>8)%3);return;}}
  /* MAZE ORNAMENTS (arch.maze: how many plain walls in a hundred; arch.mazeT: how rich, 0 to 2. Owner, 2026-11-18:
     "decorative wall elements that look like mazes", "more details and beautiful as the game progress"). A plain wall
     carries a small maze cut through it (THE MAZE IS CUT THROUGH, below; the first kind, in relief, was rejected). Picked by the wall's own place and the seed, as the screen walls are, from a stream of its own;
     the maze itself is drawn from the same number, so a wall has the same maze every time. mazeT 0: a square maze four
     cells a side; 1: five cells, or a round labyrinth of three rings; 2: six cells in a frame, or four rings.
     Never on a hallway's wall, nor beside a stair, a ladder, a pad or a hole */
  if(FIN!=='plain'&&AR&&AR.maze&&kind==='full'&&!i.cut&&H>.85&&!inHall&&!mazeBusy(i.c1)&&!mazeBusy(i.c2)){var mh=2166136261,mk=screenKey(i.k,s.archO)+'#maze#'+(s.seed||'');for(var mq=0;mq<mk.length;mq++){mh^=mk.charCodeAt(mq);mh=Math.imul(mh,16777619);}mh^=mh>>>16;mh=Math.imul(mh,0x85ebca6b);mh^=mh>>>13;mh=Math.imul(mh,0xc2b2ae35);mh^=mh>>>16;/* stirred: without it walls side by side, whose keys differ by one figure, were picked together */mh>>>=0;
   if(mh%100<AR.maze){mazeOrn(mh);return;}}
  function noRl(c){var r=c&&occ.get(ck(c[0],c[1],c[2]));return !!(r&&r.norl);}/* a room that takes no relief (r.norl: THE PROLOGUE's room) */
function mazeBusy(c){if(!c)return false;var kk=ck(c[0],c[1],c[2]);return stairCell.has(kk)||laddersAt.has(kk)||extAt.has(kk)||HO.has(kk)||FWNR.has(kk)/* FLOORW: a dais against the wall */||(FULLO&&OPEN&&tubeCellAt(c[0],c[1],c[2]))/* THE ROUND BORE's collar stands .015 off its side walls: no relief there */;}
  /* THE MAZE IS CUT THROUGH (owner, 2026-11-18, of the first kind, strips in relief drawn as thin outlines: "the labrinth
     patters on the walls are looking not good"; asked, he chose the maze cut through the wall). As a screen wall: the wall
     is built round a panel, and in the panel only the maze's own walls stand, as bars the wall's thickness deep; its paths
     are open, with the next room or the sky through them. Q: the bars, each a polygon in (along the wall, up). The paths
     are narrower than the screen walls' cuts and a block (els.blocks) shuts the panel to the walker all the same */
  function mazeOrn(h,ft){var tier=Math.max(0,Math.min(2,(ft!=null?ft:AR.mazeT)|0))/* ft: the tier a sandbox finish asks for (THE SANDBOX'S FINISH) */,rs=(h>>>8)^0x9e3779b9,rnd=function(){rs=(Math.imul(rs,1664525)+1013904223)>>>0;return rs/4294967296;},sw=.016,cu=a0+.5,cz=z0+.47,Q=[],k,x,y,eA=endA?0:1,eB=endB?0:1,pu0,pu1,pz0,pz1,hole=null,TAU=6.283185307;
   function rect(ua,za,ub,zb,sd){var p=[[ua,za],[ub,za],[ub,zb],[ua,zb]];if(sd)p.sd=sd;Q.push(p);}/* sd: which of its four edges (foot, high end, head, low end) are sides to be built through the wall; all of them when not given */
   if(tier>0&&(h>>>7&1)){/* the round labyrinth: a round opening; in it rings with one gap each, a bar beside the gap out to the next ring (the last to the wall), a boss in the middle on a bar of its own */
    /* EVERY PIECE OWNS ITS OWN PLACE (owner, 2026-11-19: "look for other new architecture that is coliding with our walls"; measured: the
       last bar ran .012 into the wall round the opening, every bar started at the middle of its ring and ended at the middle of the next,
       the boss's bar started under the boss, and the pieces of a ring had sides against each other inside it). A bar now ends ON what it
       stands between, corner for corner (meet, bar), and a side is only built where it is open to the air (sd) */
    var nr=tier+1,Ro=.07+.06*nr-sw,pt=function(r,a){return[cu+r*Math.cos(a),cz+r*Math.sin(a)];},RG=[];
    /* where the line from o along d meets a run of points pl (cl: a closed ring of them), nearest tn along it; null when it meets none within .03 of tn */
    var meet=function(o,d,pl,cl,tn){var bt=null,nq=cl?pl.length:pl.length-1;for(var q=0;q<nq;q++){var A=pl[q],Bq=pl[(q+1)%pl.length],eu=Bq[0]-A[0],ez=Bq[1]-A[1],dn=d[0]*ez-d[1]*eu;if(Math.abs(dn)<1e-12)continue;
      var tt=((A[0]-o[0])*ez-(A[1]-o[1])*eu)/dn,ss=((A[0]-o[0])*d[1]-(A[1]-o[1])*d[0])/dn;if(ss<-1e-9||ss>1+1e-9||Math.abs(tt-tn)>.03)continue;if(bt==null||Math.abs(tt-tn)<Math.abs(bt-tn))bt=tt;}return bt;};
    /* a bar 2*sw wide along the angle b, its middle line through c: from the run pi (at about ti along it) out to the run po (at about to).
       Its end takes the corners of the run that lie across it, so the two share that edge whole. Where it meets nothing (the gap of the
       next ring) it stops at to with an end of its own */
    var bar=function(c,b,pi,ci,ti,po,co,to){var d=[Math.cos(b),Math.sin(b)],Rr=[d[1],-d[0]],oA=[c[0]+Rr[0]*sw,c[1]+Rr[1]*sw],oB=[c[0]-Rr[0]*sw,c[1]-Rr[1]*sw],at=function(o,t){return[o[0]+d[0]*t,o[1]+d[1]*t];},
      tAi=meet(oA,d,pi,ci,ti),tBi=meet(oB,d,pi,ci,ti),tAo=meet(oA,d,po,co,to),tBo=meet(oB,d,po,co,to),inJ=tAi!=null&&tBi!=null,outJ=tAo!=null&&tBo!=null,
      mid=function(pl,tn){return pl.map(function(p){var ru=p[0]-c[0],rz=p[1]-c[1];return[p,ru*Rr[0]+rz*Rr[1],ru*d[0]+rz*d[1]];}).filter(function(q){return q[1]>-sw+1e-7&&q[1]<sw-1e-7&&Math.abs(q[2]-tn)<.03;}).sort(function(x,y){return x[1]-y[1];}).map(function(q){return q[0];});},P=[],sd=[];
     P.push(at(oA,tAi==null?ti:tAi));sd.push(true);P.push(at(oA,tAo==null?to:tAo));
     if(outJ){mid(po,to).reverse().forEach(function(p){sd.push(false);P.push(p);});sd.push(false);}else sd.push(true);
     P.push(at(oB,tBo==null?to:tBo));sd.push(true);P.push(at(oB,tBi==null?ti:tBi));
     if(inJ){mid(pi,ti).forEach(function(p){sd.push(false);P.push(p);});sd.push(false);}else sd.push(true);
     P.sd=sd;Q.push(P);};
    for(k=0;k<nr;k++){var r=.07+.06*k,gw=.1/r,ga=rnd()*TAU,span=TAU-gw,m=Math.max(6,Math.ceil(span/(TAU/40))),j,rgi=[],rgo=[];
     for(j=0;j<=m;j++){var tj=ga+gw/2+span*j/m;rgi.push(pt(r-sw,tj));rgo.push(pt(r+sw,tj));}
     for(j=0;j<m;j++){var sg4=[rgi[j],rgo[j],rgo[j+1],rgi[j+1]];sg4.sd=[j===0,true,j===m-1,true];sg4.eg=[0,2*k+1,0,2*k+2];Q.push(sg4);}/* a ring's pieces: its two faces all round, an end only at the gap. eg: its outer face is one curve and its inner another (a smooth group each: no line from piece to piece) */
     RG.push({r:r,ga:ga,t0:ga+gw/2,i:rgi,o:rgo});}
    var boss=[];for(k=0;k<14;k++)boss.push(pt(.026,TAU*k/14));boss.sm=1;Q.push(boss);
    hole=[];for(k=0;k<56;k++)hole.push(pt(Ro,TAU*k/56));
    /* a bar beside each ring's gap, its side in line with the ring's end, out to the next ring (the last to the wall); and one from the boss to the first ring, across from its gap */
    RG.forEach(function(g,gi){var nx=RG[gi+1];bar([cu-Math.sin(g.t0)*sw,cz+Math.cos(g.t0)*sw],g.t0,g.o,false,g.r+sw,nx?nx.i:hole,!nx,nx?nx.r-sw:Ro);if(!gi)bar([cu,cz],g.ga+3.1416,boss,true,.026,g.i,false,g.r-sw);});
    pu0=cu-Ro-.03;pu1=cu+Ro+.03;pz0=cz-Ro-.03;pz1=cz+Ro+.03;}
   else{/* the square maze: a perfect maze of n cells a side, a way in at the foot and a way out at the head */
    var n=4+tier,cs=[.11,.1,.095][tier],u0=cu-n*cs/2,zb0=cz-n*cs/2,Hh=[],Vv=[],seen=[],stk=[0];
    for(k=0;k<n*(n+1);k++){Hh[k]=1;Vv[k]=1;}seen[0]=1;
    while(stk.length){var cur=stk[stk.length-1],op=[];x=cur%n;y=(cur-x)/n;
     if(x>0&&!seen[cur-1])op.push(0);if(x<n-1&&!seen[cur+1])op.push(1);if(y>0&&!seen[cur-n])op.push(2);if(y<n-1&&!seen[cur+n])op.push(3);
     if(!op.length){stk.pop();continue;}var d=op[Math.floor(rnd()*op.length)];
     if(d===0){Vv[y*(n+1)+x]=0;cur-=1;}else if(d===1){Vv[y*(n+1)+x+1]=0;cur+=1;}else if(d===2){Hh[y*n+x]=0;cur-=n;}else{Hh[(y+1)*n+x]=0;cur+=n;}
     seen[cur]=1;stk.push(cur);}
    Hh[Math.floor(rnd()*n)]=0;Hh[n*n+Math.floor(rnd()*n)]=0;
    /* its walls; the outer ones lie in the wall round the panel. A stretch between two crossings is one piece and a crossing is one piece
       (it was a bar a straight run, each .016 longer than its run at both ends: bars lay over each other at every crossing, and the ones
       that reach the panel's edge ran .032 into the wall round it; owner, 2026-11-19). A stretch has its two long sides; a crossing has a
       side only where no stretch leaves it */
    var hb=function(xx,yy){return yy>=1&&yy<n&&xx>=0&&xx<n&&!!Hh[yy*n+xx];},vb=function(xx,yy){return xx>=1&&xx<n&&yy>=0&&yy<n&&!!Vv[yy*(n+1)+xx];};
    for(y=1;y<n;y++)for(x=0;x<n;x++)if(hb(x,y))rect(u0+x*cs+sw,zb0+y*cs-sw,u0+(x+1)*cs-sw,zb0+y*cs+sw,[true,false,true,false]);
    for(x=1;x<n;x++)for(y=0;y<n;y++)if(vb(x,y))rect(u0+x*cs-sw,zb0+y*cs+sw,u0+x*cs+sw,zb0+(y+1)*cs-sw,[false,true,false,true]);
    for(y=1;y<n;y++)for(x=1;x<n;x++){var bE=hb(x,y),bW=hb(x-1,y),bN=vb(x,y),bS=vb(x,y-1);if(bE||bW||bN||bS)rect(u0+x*cs-sw,zb0+y*cs-sw,u0+x*cs+sw,zb0+y*cs+sw,[!bS,!bE,!bN,!bW]);}
    pu0=u0+sw;pu1=u0+n*cs-sw;pz0=zb0+sw;pz1=zb0+n*cs-sw;
    /* the panel's rim, left out where a stretch ends on it (that part of it would lie hidden between the stretch and the wall) */
    var rimS=[],rimRun=function(lo,hi,cuts,mk){var p=lo;cuts.forEach(function(cc){if(cc-sw>p+1e-9)rimS.push(mk(p,cc-sw));p=cc+sw;});if(hi>p+1e-9)rimS.push(mk(p,hi));},cutsOf=function(fn,o){var a=[];for(var q=1;q<n;q++)if(fn(q))a.push(o+q*cs);return a;};
    rimRun(pu0,pu1,cutsOf(function(q){return vb(q,0);},u0),function(a,b){return[[a,pz0],[b,pz0]];});rimRun(pz0,pz1,cutsOf(function(q){return hb(n-1,q);},zb0),function(a,b){return[[pu1,a],[pu1,b]];});
    rimRun(pu0,pu1,cutsOf(function(q){return vb(q,n-1);},u0),function(a,b){return[[b,pz1],[a,pz1]];});rimRun(pz0,pz1,cutsOf(function(q){return hb(0,q);},zb0),function(a,b){return[[pu0,b],[pu0,a]];});}
   [[hT,nP,mP],[-hT,nM,mM]].forEach(function(q){var vv=q[0],nn=q[1],mm=q[2],R4=function(ua,ub,za,zb,fl){F(e,[W(ua,vv,za),W(ub,vv,za),W(ub,vv,zb),W(ua,vv,zb)],nn,null,mm,fl);};
    R4(a0,a1,z0,pz0,[1,eB,0,eA]);R4(a0,a1,pz1,z1,[0,eB,1,eA]);R4(a0,pu0,pz0,pz1,[0,0,0,eA]);R4(pu1,a1,pz0,pz1,[0,eB,0,0]);
    if(hole)F(e,[W(pu0,vv,pz0),W(pu1,vv,pz0),W(pu1,vv,pz1),W(pu0,vv,pz1)],nn,null,mm,[0,0,0,0],[hole.map(function(p){return W(p[0],vv,p[1]);})]);
    Q.forEach(function(p){F(e,p.map(function(c){return W(c[0],vv,c[1]);}),nn,null,mm,p.map(function(){return 0;}));});});
   /* through the wall's thickness: the rim of the panel, and the sides of every bar */
   var rm={r:base.r,r2:base.r2,k:base.k,ws:base.ws,det:1},rs2={r:base.r,r2:base.r2,k:base.k,ws:base.ws,det:1,sg:++SGN},thru=function(A,Bq,inw,mt){var du=Bq[0]-A[0],dz=Bq[1]-A[1],dl=Math.hypot(du,dz)||1,nu=inw*-dz/dl,nz=inw*du/dl;F(e,[W(A[0],-hT,A[1]),W(Bq[0],-hT,Bq[1]),W(Bq[0],hT,Bq[1]),W(A[0],hT,A[1])],X?[0,nu,nz]:[nu,0,nz],null,mt,[0,0,0,0]);};
   if(rimS)rimS.forEach(function(q){thru(q[0],q[1],1,rm);});else for(k=0;k<hole.length;k++)thru(hole[k],hole[(k+1)%hole.length],1,rs2);
   var EG={};Q.forEach(function(p){var mt=p.sm?{r:base.r,r2:base.r2,k:base.k,ws:base.ws,det:1,sg:++SGN}:rm;for(var pi=0;pi<p.length;pi++){if(p.sd&&!p.sd[pi])continue;var gm2=p.eg&&p.eg[pi]?(EG[p.eg[pi]]||(EG[p.eg[pi]]={r:base.r,r2:base.r2,k:base.k,ws:base.ws,det:1,sg:++SGN})):mt;thru(p[pi],p[(pi+1)%p.length],-1,gm2);}});
   var bq0=W(pu0,0,pz0),bq1=W(pu1,0,pz0);els.blocks.push({x0:bq0[0],y0:bq0[1],x1:bq1[0],y1:bq1[1],z0:pz0,z1:pz1});
   wTop(a0,a1,[1,eB,1,eA]);
   if(!endA)F(e,[W(a0,-hT,z0),W(a0,hT,z0),W(a0,hT,z1),W(a0,-hT,z1)],uM,null,base);
   if(!endB)F(e,[W(a1,hT,z0),W(a1,-hT,z0),W(a1,-hT,z1),W(a1,hT,z1)],uP,null,base);
   under(a0,a1);}
  function screenWall(type){var cols=4,rows=3,ts=.2,pu0=a0+.1,pz0=z0+.18,pu1=pu0+cols*ts,pz1=pz0+rows*ts,hs=[],c,r,k,eA=endA?0:1,eB=endB?0:1;
   if(type===3){pu0=a0+.03;pu1=a1-.03;pz0=z0+.006;pz1=Math.min(z0+.92,z1-.015);hs.push({c:[a0+.5,z0+INF_TUBE_R],r:TUBE_BORE.r,n:TUBE_BORE.n/* its sides: the game's mouth collar takes the same, corner on corner */,u0:pu0,u1:pu1,z0:pz0,z1:pz1});}/* ONE AXIS (TUBE_BORE): its foot .014 up, so the panel starts .006 up *//* about the tube's middle (INF_TUBE_R .4), a little inside it *//* a little smaller than the tube (r .44): a rim of wall all round it, which the face's cutting needs */
   else if(type===2){hs.push({c:[a0+.5,pz0+.38],r:.18,n:96,u0:pu0,u1:pu1,z0:pz0,z1:pz1});/* smaller and higher (owner, 2026-11-16: "make the circles smaller"; it was r .27 at pz0+.3, its sill .21 off the floor): the sill is now .38 up, over the walker's step, so the wall itself stops a body */
    /* its sill (pz0) is under the walker's step, so a body stepped over it and walked through the circle (owner, 2026-11-16: "when big circles are on the ground you just walk right through"). The opening stays open to the eye; to the walker it is shut */
    var bq0=W(pu0,0,pz0),bq1=W(pu1,0,pz0);els.blocks.push({x0:bq0[0],y0:bq0[1],x1:bq1[0],y1:bq1[1],z0:pz0,z1:pz1});}
   else for(r=0;r<rows;r++)for(c=0;c<cols;c++){var tu=pu0+c*ts,tz=pz0+r*ts;hs.push(type===0?{c:[tu+ts/2,tz+ts/2],q:.058,u0:tu,u1:tu+ts,z0:tz,z1:tz+ts}:{c:[tu+ts/2,tz+ts/2],r:.064,n:48,u0:tu,u1:tu+ts,z0:tz,z1:tz+ts});}
   hs.forEach(function(h){h.p=[];if(h.q)h.p=[[h.c[0]-h.q,h.c[1]-h.q],[h.c[0]+h.q,h.c[1]-h.q],[h.c[0]+h.q,h.c[1]+h.q],[h.c[0]-h.q,h.c[1]+h.q]];else for(k=0;k<h.n;k++){var ha=6.2832*k/h.n;h.p.push([h.c[0]+Math.cos(ha)*h.r,h.c[1]+Math.sin(ha)*h.r]);}});
   [[hT,nP,mP],[-hT,nM,mM]].forEach(function(q){var vv=q[0],n=q[1],m=q[2],R4=function(u0,u1,za,zb,fl){F(e,[W(u0,vv,za),W(u1,vv,za),W(u1,vv,zb),W(u0,vv,zb)],n,null,m,fl);};
    R4(a0,a1,z0,pz0,[1,eB,0,eA]);R4(a0,a1,pz1,z1,[0,eB,1,eA]);R4(a0,pu0,pz0,pz1,[0,0,0,eA]);R4(pu1,a1,pz0,pz1,[0,eB,0,0]);
    hs.forEach(function(h){F(e,[W(h.u0,vv,h.z0),W(h.u1,vv,h.z0),W(h.u1,vv,h.z1),W(h.u0,vv,h.z1)],n,null,m,[0,0,0,0],[h.p.map(function(p){return W(p[0],vv,p[1]);})]);});});
   /* the inside of each cut, through the thickness of the wall */
   var BR=type===3?boreSide():0,vLo=BR<0?-hT-TUBE_BORE.d:-hT,vHi=BR>0?hT+TUBE_BORE.d:hT;/* THE ROUND BORE: the round's inside runs on through the collar, one piece */
   hs.forEach(function(h){var rm={r:base.r,r2:base.r2,k:base.k,ws:base.ws,det:1};if(!h.q)rm.sg=++SGN;for(k=0;k<h.p.length;k++){var A=h.p[k],Bq=h.p[(k+1)%h.p.length],mu=h.c[0]-(A[0]+Bq[0])/2,mz=h.c[1]-(A[1]+Bq[1])/2,ml=Math.hypot(mu,mz)||1;
     F(e,[W(A[0],vLo,A[1]),W(Bq[0],vLo,Bq[1]),W(Bq[0],vHi,Bq[1]),W(A[0],vHi,A[1])],X?[0,mu/ml,mz/ml]:[mu/ml,0,mz/ml],null,rm,[0,0,0,0]);}});
   /* THE ROUND BORE's collar: TUBE_BORE.d deep standing out of the wall into the door's cube, from the bore's round out to
      TUBE_BORE.ro. AN ARCH (owner, 2026-11-20, ringing where the collar met the floor: "fix this too"): round over the
      tube's axis and straight down to the floor from there, so it stands on the floor square, as a wall does; it was a
      full ring cut off by the floor in a chord, with slanted corners on the tiles. Its face flat, its outside one smooth
      piece (the round and its two straight sides share their tangent) */
   if(BR){var h3=hs[0],RO=TUBE_BORE.ro,cu=h3.c[0],cz=h3.c[1],vW=BR*hT,vF=BR*(hT+TUBE_BORE.d),NA=48,arc=[],rs={r:base.r,r2:base.r2,k:base.k,ws:base.ws,det:1,sg:++SGN};
    arc.push([cu+RO,z0,0]);for(k=0;k<=NA;k++){var ak=Math.PI*k/NA;arc.push([cu+Math.cos(ak)*RO,cz+Math.sin(ak)*RO,ak]);}arc.push([cu-RO,z0,Math.PI]);var NAp=arc.length-1;
    var fpts=arc.map(function(p){return W(p[0],vF,p[1]);}),hp=h3.p.map(function(p){return W(p[0],vF,p[1]);});if(BR<0){fpts.reverse();}
    F(e,fpts,BR>0?nP:nM,null,{r:base.r,r2:base.r2,k:base.k,ws:base.ws,det:1},null,[hp]);
    for(k=0;k<NAp;k++){var p0=arc[k],p1=arc[k+1],am=(p0[2]+p1[2])/2,cn=Math.cos(am),sn=Math.sin(am);
     F(e,BR>0?[W(p0[0],vW,p0[1]),W(p1[0],vW,p1[1]),W(p1[0],vF,p1[1]),W(p0[0],vF,p0[1])]:[W(p1[0],vW,p1[1]),W(p0[0],vW,p0[1]),W(p0[0],vF,p0[1]),W(p1[0],vF,p1[1])],X?[0,cn,sn]:[cn,0,sn],null,rs,[0,0,0,0]);}}
   wTop(a0,a1,[1,eB,1,eA]);
   if(!endA)F(e,[W(a0,-hT,z0),W(a0,hT,z0),W(a0,hT,z1),W(a0,-hT,z1)],uM,null,base);
   if(!endB)F(e,[W(a1,hT,z0),W(a1,-hT,z0),W(a1,-hT,z1),W(a1,hT,z1)],uP,null,base);
   under(a0,a1);}
  var RLOK=!!RELIEF&&!i.cut&&!SLOT&&H>.85&&!inHall&&!mazeBusy(i.c1)&&!mazeBusy(i.c2)&&!noRl(i.c1)&&!noRl(i.c2);/* RELIEF: never in a hallway, nor beside a stair, a ladder, a pad or a hole, as the maze walls */
  /* A PIERCED FRIEZE (ROOFS AND THE TOP FLOOR): a plain wall of a room open to the sky whose top is cut (nothing over
     it); not a wall the sandbox made plain, nor in a hallway, nor beside a stair, a ladder, a pad or a hole. It has no niche (rlf) */
  var FRZ=!!RXR&&!!RXR.frieze&&kind==='full'&&!i.cut&&!SLOT&&H>.85&&H<1-1e-6&&!inHall&&FIN!=='plain'&&!mazeBusy(i.c1)&&!mazeBusy(i.c2)&&noGoal(i.c1)&&noGoal(i.c2)&&((openTop(i.c1)&&!roomAt(i.c2))||(openTop(i.c2)&&!roomAt(i.c1)))/* an outer wall only: the sky behind the stars, and no new way to see from room to room (sighttest: the monolith was in sight from the start through an inner wall's stars on levels 8 and 38) */;
  if(RLOK&&kind==='full')rlf([[a0,a1]],0,1,true);else if(NIO&&NIO.length&&kind==='full')rlf([[a0,a1]],0,1,true,NIO);/* THE HOUSE'S NICHES */
  if(FRZ){friezePiece(a0,a1,endA,endB);return;}
  if(i.cut||kind==='half'||kind==='full'||(kind==='window'&&H<.5)||(kind==='door'&&H<.45)){piece(a0,a1,endA,endB);return;}
  var o0,o1,oz0,oz1;
  if(PCS&&kind==='window'&&!i.cut&&PCS.window(pcx()))return;/* THE PIECES: a window wall built by a piece (its opening holds the window's own, o0..o1 by oz0..oz1 below, so a vault is as before) */
  if(kind==='door'){o0=a0+DO0;o1=a0+DO1;oz1=SLOT?z0+.34:z0+Math.min(DW>.8?.8:.76,H*.86);
   /* ARCH: the head of the doorway is an arc and not a lintel. It springs above head height (the walker's body is .55),
      so walking through is as before; only a jump meets it */
   var FDR=model.finish&&model.finish[i.k];/* THE SANDBOX'S FINISH on a doorway: 'arch' arched, 'plaindoor' plain, over the arch look (read here, before the arch and the muqarnas below) */
   var ARCH=(FDR==='arch'?true:FDR==='plaindoor'?false:!!(AR&&AR.arch))&&!SLOT&&oz1-z0>.7,arcP=null,ojz=oz1;
   /* MUQARNAS PORTAL (arch.muq: how many room doorways in a hundred; owner, 2026-11-18: "lets be inspirted by greek
      architeicure. and middle eastern", then picked the muqarnas portal, in bold steps and not fine cube outlines). The
      head of the doorway is corbelled: three steps a side climb in toward the middle under a flat top, in place of the
      arc or the lintel, and each step stands further out of both faces of the wall than the one under it, under a band
      across the top (muqHood). The stepped head is the wall itself (the arc's own faces, made of straight pieces) and
      starts above head height as the arc does; what stands out of the faces is decoration (det 1). By the doorway's own
      place and the seed, stirred, as the maze walls */
   var MUQ=false,mst=0,msh=.06;if(FDR!=='plaindoor'&&AR&&AR.muq&&!SLOT&&!inHall&&!i.cut&&oz1-z0>.7&&(o1-o0)>.5){var qh=2166136261,qk=screenKey(i.k,s.archO)+'#muq#'+(s.seed||'');for(var qq=0;qq<qk.length;qq++){qh^=qk.charCodeAt(qq);qh=Math.imul(qh,16777619);}qh^=qh>>>16;qh=Math.imul(qh,0x85ebca6b);qh^=qh>>>13;qh=Math.imul(qh,0xc2b2ae35);qh^=qh>>>16;qh>>>=0;MUQ=qh%100<AR.muq;}
   if(MUQ){ARCH=true;mst=Math.min(.07,((o1-o0)/2-.09)/3);ojz=oz1-3*msh;arcP=[[o0,ojz]];for(var mi=1;mi<=3;mi++)arcP.push([o0+mi*mst,ojz+(mi-1)*msh],[o0+mi*mst,ojz+mi*msh]);for(mi=3;mi>=1;mi--)arcP.push([o1-mi*mst,ojz+mi*msh],[o1-mi*mst,ojz+(mi-1)*msh]);arcP.push([o1,ojz]);var an=arcP.length-1,ai;}
   else if(ARCH){var aw=(o1-o0)/2,rise=Math.min(aw,.17),an=28;ojz=oz1-rise;arcP=[];for(var ai=0;ai<=an;ai++){var ath=Math.PI*ai/an;arcP.push([(o0+o1)/2-aw*Math.cos(ath),ojz+rise*Math.sin(ath)]);}}
   var PDX=null;if(PCS&&!SLOT&&oz1-z0>.7&&(!MUQ||(FDR&&PCS.byId[FDR]))){PDX=PCS.door(pcx(),{o0:o0,o1:o1,oz1:oz1,z0:z0,z1:z1,muq:MUQ,arch:ARCH});if(PDX&&PDX.arc&&PDX.arc.length>1){ARCH=true;MUQ=false;arcP=PDX.arc;ojz=PDX.ojz;an=arcP.length-1;}else PDX=null;}/* THE PIECES: a doorway's head from a piece (its arc from o0 to o1, springing at ojz, over head height) */
   var U=function(vv){return ARCH?[W(a0,vv,z0),W(o0,vv,z0)].concat(arcP.map(function(p){return W(p[0],vv,p[1]);}),[W(o1,vv,z0),W(a1,vv,z0),W(a1,vv,z1),W(a0,vv,z1)]):[W(a0,vv,z0),W(o0,vv,z0),W(o0,vv,oz1),W(o1,vv,oz1),W(o1,vv,z0),W(a1,vv,z0),W(a1,vv,z1),W(a0,vv,z1)];};
   var UE=ARCH?[1,1].concat(arcP.slice(1).map(function(){return 1;}),[1,1,endB?0:1,1,endA?0:1]):[1,1,1,1,1,endB?0:1,1,endA?0:1];
   F(e,U(hT),nP,null,mP,UE);
   F(e,U(-hT),nM,null,mM,UE);
   F(e,[W(o0,-hT,z0),W(o0,hT,z0),W(o0,hT,ojz),W(o0,-hT,ojz)],uP,null,base);
   F(e,[W(o1,hT,z0),W(o1,-hT,z0),W(o1,-hT,ojz),W(o1,hT,ojz)],uM,null,base);
   if(MUQ){/* what stands out of the wall's two faces: a block a step, each further out than the one under it, and a band over the top */
    var mzt=Math.min(oz1+.055,z1-.012,z0+.93);[[1,nP,mP],[-1,nM,mM]].forEach(function(q){var sd=q[0],mt={r:q[2].r,r2:q[2].r2,k:q[2].k,ws:q[2].ws,o:q[2].o,det:1},Z4=[0,0,0,0],
      blk=function(ua,ub,za,zb,d){var va=sd*hT,vb=sd*(hT+d);F(e,[W(ua,vb,za),W(ub,vb,za),W(ub,vb,zb),W(ua,vb,zb)],q[1],null,mt,Z4);F(e,[W(ua,va,za),W(ub,va,za),W(ub,vb,za),W(ua,vb,za)],[0,0,-1],null,mt,Z4);F(e,[W(ua,va,zb),W(ub,va,zb),W(ub,vb,zb),W(ua,vb,zb)],[0,0,1],null,mt,Z4);
       F(e,[W(ua,va,za),W(ua,vb,za),W(ua,vb,zb),W(ua,va,zb)],uM,null,mt,Z4);F(e,[W(ub,va,za),W(ub,vb,za),W(ub,vb,zb),W(ub,va,zb)],uP,null,mt,Z4);};
     for(var t=0;t<3;t++){var za=ojz+t*msh,zb=za+msh,d=.028*(t+1);blk(Math.max(a0+.005,o0-.035),o0+(t+1)*mst,za,zb,d);blk(o1-(t+1)*mst,Math.min(a1-.005,o1+.035),za,zb,d);}
     if(mzt>oz1+.02)blk(Math.max(a0+.005,o0-.035),Math.min(a1-.005,o1+.035),oz1,mzt,.112);});}
   if(ARCH){var sbase=MUQ||(PDX&&PDX.sharp)?base:{r:base.r,r2:base.r2,k:base.k,ws:base.ws,sg:++SGN};for(ai=0;ai<an;ai++){var pA=arcP[ai],pB=arcP[ai+1],du=pB[0]-pA[0],dz=pB[1]-pA[1],dl=Math.hypot(du,dz)||1;
    F(e,[W(pA[0],-hT,pA[1]),W(pB[0],-hT,pB[1]),W(pB[0],hT,pB[1]),W(pA[0],hT,pA[1])],X?[0,dz/dl,-du/dl]:[dz/dl,0,-du/dl],null,sbase,[0,0,0,0]);}}
   else F(e,[W(o0,-hT,oz1),W(o1,-hT,oz1),W(o1,hT,oz1),W(o0,hT,oz1)],[0,0,-1],null,base);
   if(PDX&&PDX.after)PDX.after();
   if(DET&&!ARCH){var FW=.045,fz=Math.min(z1-.012,oz1+FW);[[hT+.007,nP,mP],[-hT-.007,nM,mM]].forEach(function(q){var vv=q[0],mq=q[2];F(e,[W(o0-FW,vv,z0),W(o0-FW,vv,fz),W(o1+FW,vv,fz),W(o1+FW,vv,z0),W(o1,vv,z0),W(o1,vv,oz1),W(o0,vv,oz1),W(o0,vv,z0)],q[1],null,{r:mq.r,r2:mq.r2,k:mq.k,ws:mq.ws,o:mq.o,bias:-50,det:1},[1,1,1,0,1,1,1,0]);});}
  }else{o0=a0+.17;o1=a0+.83;oz0=z0+H*.3;oz1=z0+H*.82;
   var R4=function(vv){return[W(a0,vv,z0),W(a1,vv,z0),W(a1,vv,z1),W(a0,vv,z1)];};
   var Hl=function(vv){return[W(o0,vv,oz0),W(o1,vv,oz0),W(o1,vv,oz1),W(o0,vv,oz1)];};
   F(e,R4(hT),nP,null,mP,[1,endB?0:1,1,endA?0:1],[Hl(hT)]);
   F(e,R4(-hT),nM,null,mM,[1,endB?0:1,1,endA?0:1],[Hl(-hT)]);
   F(e,[W(o0,-hT,oz0),W(o0,hT,oz0),W(o0,hT,oz1),W(o0,-hT,oz1)],uP,null,base);
   F(e,[W(o1,hT,oz0),W(o1,-hT,oz0),W(o1,-hT,oz1),W(o1,hT,oz1)],uM,null,base);
   F(e,[W(o0,-hT,oz1),W(o1,-hT,oz1),W(o1,hT,oz1),W(o0,hT,oz1)],[0,0,-1],null,base);
   F(e,[W(o0,-hT,oz0),W(o1,-hT,oz0),W(o1,hT,oz0),W(o0,hT,oz0)],[0,0,1],null,base);
   if(DET){var mu=(o0+o1)/2,mz=(oz0+oz1)/2,gl={r:base.r,r2:base.r2,k:base.k,ws:base.ws,bias:-40},WF=.032,fz0=Math.max(z0+.02,oz0-WF),fz1=Math.min(z1-.012,oz1+WF);
    [[hT+.007,nP,mP],[-hT-.007,nM,mM]].forEach(function(q){var vv=q[0],mq=q[2];
     F(e,[W(o0-WF,vv,fz0),W(o1+WF,vv,fz0),W(o1+WF,vv,fz1),W(o0-WF,vv,fz1)],q[1],null,{r:mq.r,r2:mq.r2,k:mq.k,ws:mq.ws,o:mq.o,bias:-50,det:1},null,[[W(o0,vv,oz0),W(o1,vv,oz0),W(o1,vv,oz1),W(o0,vv,oz1)]]);});
    var sv=(nP[0]*D[0]+nP[1]*D[1]+nP[2]*D[2])>0?-1:1,sCell=sv>0?i.c2:i.c1,sSt=stairsAt.get(ck(sCell[0],sCell[1],sCell[2])),sBlk=!!sSt&&stairWallKeys(sSt).indexOf(i.k)>=0,sn=sv>0?nP:nM,sA=sv*(hT+.007),sB=sv*(hT+.06),su0=o0-WF-.025,su1=o1+WF+.025,sz1=fz0,sz0=Math.max(z0+.005,fz0-.03),smeta={r:base.r,r2:base.r2,k:base.k,ws:base.ws,bias:-60,det:1};
    if(!sBlk){
    F(e,[W(su0,sA,sz1),W(su1,sA,sz1),W(su1,sB,sz1),W(su0,sB,sz1)],[0,0,1],null,smeta);
    F(e,[W(su0,sB,sz0),W(su1,sB,sz0),W(su1,sB,sz1),W(su0,sB,sz1)],sn,null,smeta);
    F(e,[W(su0,sA,sz0),W(su0,sB,sz0),W(su0,sB,sz1),W(su0,sA,sz1)],uM,null,smeta);
    F(e,[W(su1,sB,sz0),W(su1,sA,sz0),W(su1,sA,sz1),W(su1,sB,sz1)],uP,null,smeta);}
    [[hT-.003,nP],[-hT+.003,nM]].forEach(function(q){var vv=q[0];[[o0,mu],[mu,o1]].forEach(function(uu){[[oz0,mz],[mz,oz1]].forEach(function(zz){
     F(e,[W(uu[0],vv,zz[0]),W(uu[1],vv,zz[0]),W(uu[1],vv,zz[1]),W(uu[0],vv,zz[1])],q[1],6,gl,[1,1,1,1]);});});});}
  }
  wTop(a0,a1,[1,endB?0:1,1,endA?0:1]);
  if(RLOK){if(kind==='door')rlf([[a0,o0-.06],[o1+.06,a1]],MUQ?99:oz1+.06,o0-.06-a0);else rlf([[a0,a1]],oz1+.045,1);}/* RELIEF: beside a doorway's frame and under a window's, the band only where it clears the frame (a muqarnas head has its own) */
  if(kind==='door'){under(a0,o0);under(o1,a1);}else under(a0,a1);
  if(!endA)F(e,[W(a0,-hT,z0),W(a0,hT,z0),W(a0,hT,z1),W(a0,-hT,z1)],uM,null,base);
  if(!endB)F(e,[W(a1,hT,z0),W(a1,-hT,z0),W(a1,-hT,z1),W(a1,hT,z1)],uP,null,base);
 });
 /* --- slabs --- (their map, hasS, and the roof crowns are made before the walls: ONE PIECE TO A PLACE) */
 function stairInfo(L){var ax=(L.dir|0)<2?'x':'y',sg=(L.dir|0)%2===0?1:-1,w0=L.side?.54:.06;return{ax:ax,sg:sg,w0:w0,w1:w0+.4};}
 /* SKYLIGHT (SKY): made before the walls, with the slabs' map */
 /* ROOF CROWNS (CRW, CRB: made before the walls): is a place near one */
 function crownNear(x,y,k){for(var i=0;i<CRW.length;i++){var c=CRW[i];if(c.k!==k)continue;var dx=Math.abs(x-c.cx),dy=Math.abs(y-c.cy);if((c.kind==='dome'?Math.hypot(dx,dy):Math.max(dx,dy))<c.a+.14)return true;}return false;}
 /* ROOF CUTS (arch.rcut: how many roofs in a hundred). The roof over a room is cut through in the walls' own pattern
    (SCREEN WALLS): in every cube of it twelve cuts at the screen's pitch (.2), square or round, in a square ring round
    the middle (four by four less the middle four). The middle of the cube stays whole, where a mark, the key or a trap
    sits (roofLayer), and the ring keeps .14 clear of the cube's edges and the walls under them. Picked as the screen
    walls are: by the room's place in its own building (archO) and the seed, so the far view and the run agree. Never a
    roof with a room on it, over a double-height hall or a lift (h>1), and never a cube already cut (a skylight, a hole,
    a run's cut, a stair, ladder or spiral below). From above you see into the room, from inside the sky. To the body the
    roof is whole: the cut faces are decoration (det) and a lid with no picture (ghost) is the floor on top and the
    ceiling under it, so standing, climbing, the mirror world's ceiling walk and everything put on roofs are as before */
 var CROWNED=new Set(CRW.map(function(c){return c.id;})),RCUT=roofCuts(),DOMED=new Set(),DOMEC=roofDomes();/* BAY DOMES (ROOFS AND THE TOP FLOOR): the cubes, and their rooms in DOMED */
 /* the rooms that carry a crown (a dome or a terraced lantern: roofCrowns, at most one a building, CRW above) get neither cuts nor a top */
 function roofCuts(){var out=new Map();if(!(AR&&AR.rcut&&v.roofs))return out;var some=v.roofs!==true&&typeof v.roofs.has==='function',o=s.archO||[0,0];
  rooms.forEach(function(r){if(FLT.has(r.id)||r.h!==1||r.type==='bridge'||r.roof/* a room made to be roofed is roofed whole (THE LONG CORRIDOR) */||CROWNED.has(r.id)||(some&&!v.roofs.has(r.id)))return;
   var k=r.z+1,sh=2166136261,sk='R:'+(r.x-o[0])+','+(r.y-o[1])+','+r.z+'#'+(s.seed||''),i,x,y;for(i=0;i<sk.length;i++){sh^=sk.charCodeAt(i);sh=Math.imul(sh,16777619);}sh>>>=0;
   if(sh%100>=AR.rcut)return;var type=(sh>>>8)%2;
   for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++){var kk=ck(x,y,k),kb=ck(x,y,r.z),p=x+','+y+','+k;
    if(slab.get(kk)!==r.id||occ.has(kk)||hall.has(kb)||SKY.has(kk)||HO.has(p)||CUT.has(p)||stairsAt.has(kb)||extAt.has(kb)||laddersAt.has(kb))continue;out.set(kk,type);}});
  return out;}
 /* the twelve cuts of one roof cube, in plan: {c,p (the ring),q (square)} */
 function roofRings(x,y,type){var out=[],i,j,k,n=24;/* 24 sides: off a true circle by less than a thousandth of a cube (the walls' screens have 48; a roof has twelve cuts a cube) */for(j=0;j<4;j++)for(i=0;i<4;i++){if((i===1||i===2)&&(j===1||j===2))continue;var cx=x+.2+.2*i,cy=y+.2+.2*j,p=[];
   if(type===0)p=[[cx-.058,cy-.058],[cx+.058,cy-.058],[cx+.058,cy+.058],[cx-.058,cy+.058]];else for(k=0;k<n;k++){var a=6.2832*k/n;p.push([cx+Math.cos(a)*.064,cy+Math.sin(a)*.064]);}
   out.push({c:[cx,cy],p:p,q:type===0});}return out;}
 /* a cut roof cube's faces. Top and underside are each six by six pieces on one set of lines (x+.1 .. x+.9 by .2, and the
    slab's own edges), so they meet without a gap; twelve of the pieces have a cut. Only the slab's outer edges are drawn
    (tef), as on a whole roof. One cut a piece keeps triangulating cheap (twelve in one face cost a far building a tenth
    of a second). They are decoration (det); then the insides of the cuts (round ones one smooth surface each, no facet
    lines), and the lid the body stands on and walks under (ghost) */
 function roofCutBody(e,X0,Y0,X1,Y1,z0,z1,meta,tef,rs,cuts){var xs=[X0],ys=[Y0],x=Math.floor(meta.o[0]),y=Math.floor(meta.o[1]),i,j,dm={r:meta.r,o:meta.o,det:1,sl:1};for(i=0;i<5;i++){xs.push(x+.1+.2*i);ys.push(y+.1+.2*i);}xs.push(X1);ys.push(Y1);
  for(j=0;j<6;j++)for(i=0;i<6;i++){var h=null;if(i>0&&i<5&&j>0&&j<5&&!((i===2||i===3)&&(j===2||j===3))){var ci=i-1,cj=j-1;for(var q=0;q<rs.length;q++)if(Math.abs(rs[q].c[0]-(x+.2+.2*ci))<1e-6&&Math.abs(rs[q].c[1]-(y+.2+.2*cj))<1e-6){h=rs[q];break;}}
   var ed=[j===0&&tef[0],i===5&&tef[1],j===5&&tef[2],i===0&&tef[3]],pr=[xs[i],ys[j],xs[i+1],ys[j+1]],ps=cuts&&cuts.length?rectSub(pr,cuts):[pr];/* ONE PIECE TO A PLACE: less where another slab's reach is (slabCuts; never a piece with a cut in it) */
   ps.forEach(function(p){var whole=p===pr,pe=whole?ed:rectFl(p,pr,ed);
    F(e,[[p[0],p[1],z1],[p[2],p[1],z1],[p[2],p[3],z1],[p[0],p[3],z1]],[0,0,1],null,dm,pe,whole&&h?[h.p.map(function(q){return[q[0],q[1],z1];})]:null);
    F(e,[[p[0],p[1],z0],[p[2],p[1],z0],[p[2],p[3],z0],[p[0],p[3],z0]],[0,0,-1],null,dm,pe,whole&&h?[h.p.map(function(q){return[q[0],q[1],z0];})]:null);});}
  rs.forEach(function(h){var rm={r:meta.r,det:1,sl:1};if(!h.q)rm.sg=++SGN;for(var k=0;k<h.p.length;k++){var A=h.p[k],B=h.p[(k+1)%h.p.length],mx=h.c[0]-(A[0]+B[0])/2,my=h.c[1]-(A[1]+B[1])/2,ml=Math.hypot(mx,my)||1;
    F(e,[[A[0],A[1],z0],[B[0],B[1],z0],[B[0],B[1],z1],[A[0],A[1],z1]],[mx/ml,my/ml,0],null,rm,[0,0,0,0]);}});
  F(e,[[X0,Y0,z1],[X1,Y0,z1],[X1,Y1,z1],[X0,Y1,z1]],[0,0,1],null,meta,tef);e.f[e.f.length-1].ghost=1;
  F(e,[[X0,Y0,z0],[X1,Y0,z0],[X1,Y1,z0],[X0,Y1,z0]],[0,0,-1],null,meta,tef);e.f[e.f.length-1].ghost=1;}
 /* BAY DOMES (ROOFS AND THE TOP FLOOR; ROOFX.domes: how many roofed rooms in a hundred). Over each cube of a room's
    roof a low drum and a dome with an oculus (built with the roof's other things, ROOF EDGES below), and the slab under
    each cut round under the oculus, so sun falls into the room in a round pool. Picked as the roof cuts are (the room's
    place in its own building and the seed), from a stream of its own. Never a roof that is cut, crowned or made to be
    roofed whole, nor a room more than a storey high or a bridge; a cube with a skylight, a hole, a run's cut, a stair, a
    ladder or a spiral under it, or a room on it, is left flat. To the body the slab is whole (a lid that is not drawn,
    as a roof cut's), the drum is a ring and the dome terraces (as the crown's dome), and nothing is put on such a roof
    (roofLayer: W.roofNo) */
 var RXD={r:.3,dr:.08,sy:.85,oc:.1};
 function roofDomes(){var out=new Set();if(!(RXR&&RXR.domes))return out;var o=s.archO||[0,0];
  rooms.forEach(function(r){if(FLT.has(r.id)||r.h!==1||r.type==='bridge'||r.roof||r.spire/* THE SPIRE's building: its pillar needs the flat roofs */||r.plainRoof/* THE COURT: plain ceilings, plain roofs */||r.nofurn/* THE FOUR SEATS: plain roofs, the floors as they are */||CROWNED.has(r.id)||!v.roofs.has(r.id))return;
   var k=r.z+1,sh=2166136261,sk='D:'+(r.x-o[0])+','+(r.y-o[1])+','+r.z+'#'+(s.seed||''),i,x,y,cells=[];for(i=0;i<sk.length;i++){sh^=sk.charCodeAt(i);sh=Math.imul(sh,16777619);}
   sh^=sh>>>16;sh=Math.imul(sh,0x85ebca6b);sh^=sh>>>13;sh=Math.imul(sh,0xc2b2ae35);sh^=sh>>>16;sh>>>=0;if(sh%100>=RXR.domes)return;
   for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++){var kk=ck(x,y,k),kb=ck(x,y,r.z),p=x+','+y+','+k;if(RCUT.has(kk))return;
    if(slab.get(kk)!==r.id||occ.has(kk)||hall.has(kb)||SKY.has(kk)||HO.has(p)||CUT.has(p)||stairsAt.has(kb)||extAt.has(kb)||laddersAt.has(kb))continue;cells.push(kk);}
   if(!cells.length)return;DOMED.add(r.id);cells.forEach(function(kk){out.add(kk);});});
  return out;}
 /* a domed roof cube's top and underside: the slab's pieces (less another's reach, slabCuts) with the oculus's round in
    the one that holds it, decoration; the round's inside one smooth surface; and the lid the body stands on (ghost) */
 function domeSlab(e,X0,Y0,X1,Y1,z0,z1,meta,tef,cuts,cx,cy){var RB=[X0,Y0,X1,Y1],ro=RXD.oc,n=24,h=[],dm={r:meta.r,o:meta.o,det:1,sl:1},q;
  for(q=0;q<n;q++){var a=6.2832*q/n;h.push([cx+Math.cos(a)*ro,cy+Math.sin(a)*ro]);}
  rectSub(RB,cuts||[]).forEach(function(p){var hold=p[0]<=cx-ro&&p[2]>=cx+ro&&p[1]<=cy-ro&&p[3]>=cy+ro,pe=cuts&&cuts.length?rectFl(p,RB,tef):tef;
   F(e,[[p[0],p[1],z1],[p[2],p[1],z1],[p[2],p[3],z1],[p[0],p[3],z1]],[0,0,1],null,dm,pe,hold?[h.map(function(c){return[c[0],c[1],z1];})]:null);
   F(e,[[p[0],p[1],z0],[p[2],p[1],z0],[p[2],p[3],z0],[p[0],p[3],z0]],[0,0,-1],null,dm,pe,hold?[h.map(function(c){return[c[0],c[1],z0];})]:null);});
  var rm={r:meta.r,det:1,sg:++SGN};for(q=0;q<n;q++){var A=h[q],B2=h[(q+1)%n],mx=cx-(A[0]+B2[0])/2,my=cy-(A[1]+B2[1])/2,ml=Math.hypot(mx,my)||1;
   F(e,[[A[0],A[1],z0],[B2[0],B2[1],z0],[B2[0],B2[1],z1],[A[0],A[1],z1]],[mx/ml,my/ml,0],null,rm,[0,0,0,0]);}
  F(e,[[X0,Y0,z1],[X1,Y0,z1],[X1,Y1,z1],[X0,Y1,z1]],[0,0,1],null,meta,tef);e.f[e.f.length-1].ghost=1;
  F(e,[[X0,Y0,z0],[X1,Y0,z0],[X1,Y1,z0],[X0,Y1,z0]],[0,0,-1],null,meta,tef);e.f[e.f.length-1].ghost=1;}
 /* STOREY MARKS (FLOORX.dots; owner, 2026-11-22, card 13 of concepts/LABRYNTH_floors.html): at the head of a flight (on
    its landing, past the last riser) and at its foot (on the floor before the first riser), a dot for each storey of
    that floor, counted from the building's lowest: [x, y, radius] by slab. A row across the flight's width, .1 apart,
    .03 across, five to a row, a second row further from the flight. Not at a long flight's head (its well notches the
    slab), nor at a dog-leg, nor where the floor is a hallway's (it has no slab) */
 var DOTS=new Map();
 /* FLOOR EDGES (FLOORX.edge, built below): is side d (DIR: south, east, north, west) of the slab at x,y,k an open edge of
    a floor? Asked here too, so the slab's own top and underside draw no line along it: the nosing's top goes on in the
    floor's plane and its foot in the underside's, one surface each */
 function floorOpen(x,y,k,d){if(!(FLOORX&&FLOORX.edge))return false;var SD=[[0,-1],[1,0],[0,1],[-1,0]][d],kk=ck(x,y,k),o=[x+SD[0],y+SD[1],k],ko=ck(o[0],o[1],k),kb=ck(o[0],o[1],k-1);
  if(k<=0||k>sec||(v.only!=null&&k!==v.only)||!slab.has(kk)||CRB.has(kk)||!occ.has(kk)||hall.has(kk)||slab.has(ko)||hall.has(ko))return false;
  var r=occ.get(kk),q=occ.get(ko);if(!q)return false;if(q!==r&&!openBetween(r,[x,y,k],o))return false;
  return !(stairsAt.has(kb)||extAt.has(kb)||laddersAt.has(kb)||stairCell.has(kb)||stairCell.has(ko));}
 if(FLOORX&&FLOORX.dots)(function(){var ZMIN=rooms.reduce(function(m,r){return Math.min(m,r.z);},1e9);
  function put(cx,cy,k,I,u,du){var kk=ck(cx,cy,k);if(!slab.has(kk)||CRB.has(kk)||k>sec||hall.has(kk))return;var n=Math.min(10,k-ZMIN+1),wc=(I.w0+I.w1)/2,L2=DOTS.get(kk)||[];if(n<1)return;
   for(var i=0;i<n;i++){var row=i<5?0:1,inRow=row?n-5:Math.min(5,n),j=row?i-5:i,w=wc+(j-(inRow-1)/2)*.1,uu=u+du*row*.08,a=I.sg>0?uu:1-uu;
    L2.push(I.ax==='x'?[cx+a,cy+w,.03]:[cx+w,cy+a,.03]);}
   DOTS.set(kk,L2);}
  links.forEach(function(L){if(L.kind!=='stair'||stairTurn(L))return;var I=stairInfo(L),SP=stairSpan(L,AR),dv=STAIR_DV[L.dir|0],ex=stairExt(L),ft=L.long?[ex[0]-dv[0],ex[1]-dv[1]]:ex;
   if(!L.long)put(L.x,L.y,L.z+1,I,SP.rb+.07,1);
   put(ft[0],ft[1],L.z,I,.86,-1);});})();
 /* THE STILL COURT (FLOORX.pool; owner, 2026-11-23, card 10 of concepts/LABRYNTH_floors.html): in a room open to the sky
    the middle of the floor is still water a step down (POOLD), a border .45 wide left all round to walk on. The page
    draws the room and the sky in it upside down (THE STILL COURT, index.html). In a run only (the roofs are the run's),
    and only in a room of one storey, two cubes or more each way and six or more in all, every cube of it its own plain floor open to the
    sky (no hallway, well, dots, crown, cut or dome), with no stair, ladder or pad landing in it, no start, monolith or
    port in it; never in THE ROOMS BETWEEN (made by hand), nor in a room a floor that changes the way (FLOORW) has. FLOORX.pool of those rooms in a hundred, picked by the room's place and the seed; r.pool 1 always, 0
    never. The water is a real floor .03 down (the walker steps it); its rim a decoration. els.pools: {x0,y0,x1,y1,z,r} */
 var POOLS=[],POOLAT=new Map(),POOLD=.03;
 if(FLOORX&&FLOORX.pool&&RXR&&!TILES&&!model.liminal/* THE ROOMS BETWEEN are as they were made */)(function(){var inf=model.infinity,ends=[model.start,model.goal].concat(inf?(inf.goals||[]):[]).filter(Boolean).map(function(q){return[q.x,q.y,q.z];});
  if(inf)(inf.bridges||[]).forEach(function(b){ends.push(b.a,b.b);});
  var VL=(model.links||[]).filter(function(l){return l.kind!=='door';}),pO=s.archO||[0,0];
  function pH(tag){var h=2166136261,i;for(i=0;i<tag.length;i++){h^=tag.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0;}
  rooms.forEach(function(r){if(FLT.has(r.id)||r.type!=='room'||r.kind==='void'||r.h!==1||r.w<2||r.d<2||r.w*r.d<6||r.nomark||r.pool===0||v.roofs.has(r.id)||GOALR.has(r.id)||FWL.some(function(q){return q.r===r.id;})/* a floor that changes the way (FLOORW) has the room */)return;
   var k=r.z,x,y,inR=function(cx,cy){return cx>=r.x&&cx<r.x+r.w&&cy>=r.y&&cy<r.y+r.d;};if(k>sec||(v.only!=null&&k!==v.only))return;
   for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++){var K=ck(x,y,k);if(slab.get(K)!==r.id||hall.has(K)||CRB.has(K)||RCUT.has(K)||DOMEC.has(K)||DOTS.has(K)||!openTop([x,y,k])||slabWell(x,y,k).hr)return;}
   if(ends.some(function(q){return q&&q[2]===k&&inR(q[0],q[1]);}))return;
   if(VL.some(function(l){var cs=[[l.x,l.y]];if(l.long&&l.kind==='stair')cs.push(stairExt(l));return (l.z===k||l.z===k-1)&&cs.some(function(c){return inR(c[0],c[1]);});}))return;
   if(r.pool!==1&&pH('P:'+(r.x-pO[0])+','+(r.y-pO[1])+','+r.z+'#'+(s.seed||''))%100>=FLOORX.pool)return;/* as the roofs pick (hh, rkey): by the room's place in its own building and the seed */
   if(r.poolR){var pcx=r.x+r.w/2,pcy=r.y+r.d/2,pR=Math.min(r.poolR,.46);var PC={x0:pcx-pR,y0:pcy-pR,x1:pcx+pR,y1:pcy+pR,z:k,r:r.id,circ:[pcx,pcy,pR]};POOLS.push(PC);POOLAT.set(ck(Math.floor(pcx),Math.floor(pcy),k),PC);return;}/* A ROUND BASIN (r.poolR): in the room's middle cube only, so it lies wholly in one cube's top (a hole in it, as a storey mark's) */
   var P={x0:r.x+.45,y0:r.y+.45,x1:r.x+r.w-.45,y1:r.y+r.d-.45,z:k,r:r.id};POOLS.push(P);for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++)POOLAT.set(ck(x,y,k),P);});})();
 els.pools=POOLS;
 slab.forEach(function(owner,kk){
  if(CRB.has(kk))return;
  var c=kk.split(',').map(Number),x=c[0],y=c[1],k=c[2];
  if(k>sec)return;
  var e=E(x,y,k,0),z0=k-T,z1=k,meta={r:owner,o:[x,y,k]};
  var SW=slabWell(x,y,k),hr=SW.hr,nt=SW.nt,holes=hr&&!nt?[[[hr[0],hr[1],z1],[hr[2],hr[1],z1],[hr[2],hr[3],z1],[hr[0],hr[3],z1]]]:null;
  var rcR=!hr&&RCUT.has(kk)?roofRings(x,y,RCUT.get(kk)):null,dmR=!hr&&!rcR&&DOMEC.has(kk);/* BAY DOMES: the cube's top and underside are domeSlab's */
  /* ROOF CUTS: the cube's top and underside are roofCutBody's */
  var SE=slabEx(x,y,k)/* open edges reach out half a wall (or the eaves): see slabEx */,tef=SE.tef,exS=SE.ex[0],exE=SE.ex[1],exN=SE.ex[2],exW=SE.ex[3];
  var X0=x-exW,X1=x+1+exE,Y0=y-exS,Y1=y+1+exN,tefF=tef.map(function(t,d){return t&&floorOpen(x,y,k,d)?0:t;});/* FLOOR EDGES: no line where the nosing goes on in the plane */
  /* ONE PIECE TO A PLACE: the slab less where its reach would lie on another slab's (slabCuts); its top and underside in
     bands (sFaces), each band whole, so the cube's own square and its hole are always in one piece */
  var RB=[X0,Y0,X1,Y1],CUTS=nt?[]:slabCuts(x,y,k,SE.ex),FC=FWTOP.get(kk)||null;/* FC: FLOORW, what a floor piece builds in this cube's top and underside */
  /* each band takes the holes that lie wholly in it (the well's, and the STOREY MARKS' dots on the top) */
  function sFaces(zz,n,hl){var cs=FC?CUTS.concat(zz===z1?FC.top:FC.bot):CUTS;/* FLOORW: what a floor piece builds here is left out */rectSub(RB,cs).forEach(function(p){var hp=hl?hl.filter(function(h){return h.every(function(q){return q[0]>=p[0]-1e-9&&q[0]<=p[2]+1e-9&&q[1]>=p[1]-1e-9&&q[1]<=p[3]+1e-9;});}):[];
   F(e,[[p[0],p[1],zz],[p[2],p[1],zz],[p[2],p[3],zz],[p[0],p[3],zz]],n,null,meta,cs.length?rectFl(p,RB,tefF):tefF,hp.length?hp:null);});}
  /* STOREY MARKS (DOTS): each dot a round cut in the top, its side and its floor .012 down (det 3: the wall's grey and a
     wall top's in Grey). Not where the top is a crown's, a ring's or a dome's, nor notched by a long flight's well */
  var DT=!nt&&!rcR&&!dmR?DOTS.get(kk):null,dotH=null;
  if(DT){var DSEG=16,DDEP=.012,dmeta={r:owner,det:3};dotH=DT.map(function(d){var p=[];for(var q=0;q<DSEG;q++){var a=2*Math.PI*q/DSEG;p.push([d[0]+d[2]*Math.cos(a),d[1]+d[2]*Math.sin(a),z1]);}return p;});
   dotH.forEach(function(p){var zb=z1-DDEP,ccx=0,ccy=0;p.forEach(function(q){ccx+=q[0]/DSEG;ccy+=q[1]/DSEG;});
    for(var q=0;q<DSEG;q++){var A=p[q],B2=p[(q+1)%DSEG],mx=ccx-(A[0]+B2[0])/2,my=ccy-(A[1]+B2[1])/2,ml=Math.hypot(mx,my)||1;
     F(e,[[A[0],A[1],zb],[B2[0],B2[1],zb],[B2[0],B2[1],z1],[A[0],A[1],z1]],[mx/ml,my/ml,0],null,dmeta,[0,0,0,0]);}
    F(e,p.map(function(q){return[q[0],q[1],zb];}),[0,0,1],null,dmeta,p.map(function(){return 0;}));});}
  if(nt){var np,nf;
   if(nt==='W'){np=[[X0,Y0],[X1,Y0],[X1,Y1],[X0,Y1],[X0,hr[3]],[hr[2],hr[3]],[hr[2],hr[1]],[X0,hr[1]]];nf=[tef[0],tef[1],tef[2],tef[3],1,1,1,tef[3]];}
   else if(nt==='E'){np=[[X0,Y0],[X1,Y0],[X1,hr[1]],[hr[0],hr[1]],[hr[0],hr[3]],[X1,hr[3]],[X1,Y1],[X0,Y1]];nf=[tef[0],tef[1],1,1,1,tef[1],tef[2],tef[3]];}
   else if(nt==='N'){np=[[X0,Y0],[X1,Y0],[X1,Y1],[hr[2],Y1],[hr[2],hr[1]],[hr[0],hr[1]],[hr[0],Y1],[X0,Y1]];nf=[tef[0],tef[1],tef[2],1,1,1,tef[2],tef[3]];}
   else{np=[[X0,Y0],[hr[0],Y0],[hr[0],hr[3]],[hr[2],hr[3]],[hr[2],hr[1]],[X1,Y0],[X1,Y1],[X0,Y1]];nf=[tef[0],1,1,1,tef[0],tef[1],tef[2],tef[3]];}
   F(e,np.map(function(q){return[q[0],q[1],z1];}),[0,0,1],null,meta,nf);}
  else if(TILES&&!holes&&!dotH&&!dmR&&!FC){for(var tj=0;tj<2;tj++)for(var ti=0;ti<2;ti++){var tx0=ti?x+.5:X0,tx1=ti?X1:x+.5,ty0=tj?y+.5:Y0,ty1=tj?Y1:y+.5,tR=[tx0,ty0,tx1,ty1],tF=[tj===0&&tef[0],ti===1&&tef[1],tj===1&&tef[2],ti===0&&tef[3]];rectSub(tR,CUTS).forEach(function(p){F(e,[[p[0],p[1],z1],[p[2],p[1],z1],[p[2],p[3],z1],[p[0],p[3],z1]],[0,0,1],null,{r:meta.r,o:meta.o,fine:[tj===1,0,0,ti===1]},rectFl(p,tR,tF));});}}
  else if(!rcR&&!dmR&&!FC&&POOLAT.has(kk)&&POOLAT.get(kk).circ){/* A ROUND BASIN: the top with a round hole, its side, and the water POOLD down */var PCq=POOLAT.get(kk).circ,BN=40,zb2=z1-POOLD,bp=[];for(var bi=0;bi<BN;bi++){var ba=2*Math.PI*bi/BN;bp.push([PCq[0]+PCq[2]*Math.cos(ba),PCq[1]+PCq[2]*Math.sin(ba),z1]);}
   sFaces(z1,[0,0,1],(holes||[]).concat([bp]));for(var bj=0;bj<BN;bj++){var A2=bp[bj],B3=bp[(bj+1)%BN],mx2=PCq[0]-(A2[0]+B3[0])/2,my2=PCq[1]-(A2[1]+B3[1])/2,ml2=Math.hypot(mx2,my2)||1;F(e,[[A2[0],A2[1],zb2],[B3[0],B3[1],zb2],[B3[0],B3[1],z1],[A2[0],A2[1],z1]],[mx2/ml2,my2/ml2,0],null,meta,[0,0,0,0]);}
   F(e,bp.map(function(q){return[q[0],q[1],zb2];}),[0,0,1],null,{r:owner,o:meta.o,pool:1},bp.map(function(){return 0;}));}
  else if(!rcR&&!dmR&&!FC&&POOLAT.has(kk)){/* THE STILL COURT: the top less the water, and the water's own piece of it POOLD down */var PLq=POOLAT.get(kk),PR=[PLq.x0,PLq.y0,PLq.x1,PLq.y1];
   rectSub(RB,CUTS.concat([PR])).forEach(function(p){F(e,[[p[0],p[1],z1],[p[2],p[1],z1],[p[2],p[3],z1],[p[0],p[3],z1]],[0,0,1],null,meta,rectFl(p,RB,tefF));});
   var PQI=[Math.max(RB[0],PR[0]),Math.max(RB[1],PR[1]),Math.min(RB[2],PR[2]),Math.min(RB[3],PR[3])],zw=z1-POOLD;
   if(PQI[2]>PQI[0]+1e-9&&PQI[3]>PQI[1]+1e-9)rectSub(PQI,CUTS).forEach(function(p){F(e,[[p[0],p[1],zw],[p[2],p[1],zw],[p[2],p[3],zw],[p[0],p[3],zw]],[0,0,1],null,{r:owner,o:meta.o,pool:1},[0,0,0,0]);});}
  else if(!rcR&&!dmR)sFaces(z1,[0,0,1],dotH?(holes||[]).concat(dotH):holes);
  /* the underside: the ceiling of whatever is below. It faces down, so the drawing never shows it; the walkthrough
     and the 3D exports do */
  if(k>0){if(nt)F(e,np.map(function(q){return[q[0],q[1],z0];}),[0,0,-1],null,meta,nf);
   else if(!rcR&&!dmR)sFaces(z0,[0,0,-1],holes?holes.map(function(h){return h.map(function(q){return[q[0],q[1],z0];});}):null);}
  if(rcR)roofCutBody(e,X0,Y0,X1,Y1,z0,z1,meta,tef,rcR,CUTS);
  if(dmR)domeSlab(e,X0,Y0,X1,Y1,z0,z1,meta,tef,CUTS,x+.5,y+.5);
  function cont(nx,ny,ox,oy){return hasS(nx,ny,k)&&!hasS(nx+ox,ny+oy,k);}
  /* an open edge of the slab, along the line P (ax: the walls' own name for it) in the plane pc, from lo to hi; the cube
     spans a..a+1 of it, and it reaches eLo, eHi past the cube at its ends. ONE PIECE TO A PLACE: where it lies in the
     outer face of a wall under it that runs up through this floor (ex is half a wall), that stretch of face is the
     wall's, and the reach past the cube the post's or the next wall's when they too run up through it: only what is
     left is drawn (fLo, fHi: the end edges drawn, as before; an end against the wall's face has none) */
  function sEdge(ax,pc,P,ex,lo,hi,a,eLo,eHi,asc,n,sm,fLo,fHi){
   var wT=function(aa){var w=infoAt(ax,P,aa,k-1);return !!w&&topOf(w)>=k-1e-6;},pT=function(aa){var j=ax==='Y'?postAt(aa,P,k-1):postAt(P,aa,k-1);return !!j&&j.top>=k-1e-6;},sp=[[lo,hi]];
   function cut(c0,c1){var nx=[];sp.forEach(function(s){if(c1<=s[0]+1e-9||c0>=s[1]-1e-9){nx.push(s);return;}if(c0>s[0]+1e-9)nx.push([s[0],c0]);if(c1<s[1]-1e-9)nx.push([c1,s[1]]);});sp=nx;}
   /* the walls in this line that run up through the floor (this cube's and the next ones', whose faces the reach meets), and
      the posts that do (a post's side is its face here, or it is buried in a wall arriving at it) */
   if(k>0&&Math.abs(ex-hT)<1e-9){if(wT(a))cut(a,a+1);if(wT(a-1))cut(a-1,a);if(wT(a+1))cut(a+1,a+2);if(pT(a))cut(a-hT,a+hT);if(pT(a+1))cut(a+1-hT,a+1+hT);}
   /* and not along a stretch the slab gave up to another's reach (CUTS) */
   CUTS.forEach(function(c){var on=ax==='Y'?Math.abs((n[1]<0?c[1]:c[3])-pc)<1e-9:Math.abs((n[0]<0?c[0]:c[2])-pc)<1e-9;if(on)cut(ax==='Y'?c[0]:c[1],ax==='Y'?c[2]:c[3]);});
   sp.forEach(function(s){var u0=s[0],u1=s[1],f0=u0===lo?fLo:0,f1=u1===hi?fHi:0,M=function(u,zz){return ax==='Y'?[u,pc,zz]:[pc,u,zz];};
    if(asc)F(e,[M(u0,z0),M(u1,z0),M(u1,z1),M(u0,z1)],n,null,sm,[1,f1,1,f0]);else F(e,[M(u1,z0),M(u0,z0),M(u0,z1),M(u1,z1)],n,null,sm,[1,f0,1,f1]);});}
  if(!hasS(x,y-1,k)&&!floorOpen(x,y,k,0))sEdge('Y',Y0,y,exS,X0,X1,x,exW,exE,true,[0,-1,0],{r:owner,o:[x,y-1,k]},cont(x-1,y,0,-1)?0:1,cont(x+1,y,0,-1)?0:1);
  if(!hasS(x,y+1,k)&&!floorOpen(x,y,k,2))sEdge('Y',Y1,y+1,exN,X0,X1,x,exW,exE,false,[0,1,0],{r:owner,o:[x,y+1,k]},cont(x-1,y,0,1)?0:1,cont(x+1,y,0,1)?0:1);
  if(!hasS(x-1,y,k)&&!floorOpen(x,y,k,3))sEdge('X',X0,x,exW,Y0,Y1,y,exS,exN,false,[-1,0,0],{r:owner,o:[x-1,y,k]},cont(x,y-1,-1,0)?0:1,cont(x,y+1,-1,0)?0:1);
  if(!hasS(x+1,y,k)&&!floorOpen(x,y,k,1))sEdge('X',X1,x+1,exE,Y0,Y1,y,exS,exN,true,[1,0,0],{r:owner,o:[x+1,y,k]},cont(x,y-1,1,0)?0:1,cont(x,y+1,1,0)?0:1);
  /* THE END OF A REACH (owner, 2026-11-24, of an eave seen from under it: "the missing panel showing the inside of the
     ceiling"). Beside a cube with a slab of its own there is no edge to draw, but that slab may reach less far out than
     this one does (an eave, .4, beside a roof that stops at the wall's face because an unroofed room stands by it): the
     longer reach ended open there and you saw into the slab. It gets its end: from the neighbour's reach out to its own,
     the slab's height, all four lines drawn (it makes two corners). Not where the cube out past the neighbour has a slab
     (the reach lies against it), nor beside a crown's cube (its slab is not drawn; the crown stands there). ONE PIECE TO
     A PLACE: where the wall under this edge, or the post at its corner, runs up through the floor, the first half wall
     of the end is the wall's own end or the post's side, as along the edge (sEdge) */
  [[0,-1],[1,0],[0,1],[-1,0]].forEach(function(od,d){var rch=SE.ex[d];if(!(rch>1e-9))return;
   (d%2?[[0,-1],[0,1]]:[[-1,0],[1,0]]).forEach(function(sd){var nx=x+sd[0],ny=y+sd[1];if(!hasS(nx,ny,k)||hasS(nx+od[0],ny+od[1],k)||CRB.has(ck(nx,ny,k)))return;
    var q=slabEx(nx,ny,k).ex[d],pc=d%2?(sd[1]<0?y:y+1):(sd[0]<0?x:x+1),e0=d===0?y:d===2?y+1:d===1?x+1:x;
    if(k>0&&q<hT){var wl=infoAt(d%2?'X':'Y',e0,d%2?y:x,k-1),pj=d%2?postAt(e0,pc,k-1):postAt(pc,e0,k-1);if((wl&&topOf(wl)>=k-1e-6)||(pj&&pj.top>=k-1e-6))q=hT;}
    if(q>=rch-1e-9)return;
    var out=od[0]+od[1]>0,u0=out?e0+q:e0-rch,u1=out?e0+rch:e0-q,
        M=function(u,zz){return d%2?[u,pc,zz]:[pc,u,zz];},asc=d%2?sd[1]<0:sd[0]>0;
    F(e,asc?[M(u0,z0),M(u1,z0),M(u1,z1),M(u0,z1)]:[M(u1,z0),M(u0,z0),M(u0,z1),M(u1,z1)],[sd[0],sd[1],0],null,{r:owner,o:[nx+od[0],ny+od[1],k]},[1,1,1,1]);});});
  if(hr){var rm={r:owner};
   if(nt!=='W')F(e,[[hr[0],hr[3],z0],[hr[0],hr[1],z0],[hr[0],hr[1],z1],[hr[0],hr[3],z1]],[1,0,0],null,rm);
   if(nt!=='E')F(e,[[hr[2],hr[1],z0],[hr[2],hr[3],z0],[hr[2],hr[3],z1],[hr[2],hr[1],z1]],[-1,0,0],null,rm);
   if(nt!=='S')F(e,[[hr[0],hr[1],z0],[hr[2],hr[1],z0],[hr[2],hr[1],z1],[hr[0],hr[1],z1]],[0,1,0],null,rm);
   if(nt!=='N')F(e,[[hr[2],hr[3],z0],[hr[0],hr[3],z0],[hr[0],hr[3],z1],[hr[2],hr[3],z1]],[0,-1,0],null,rm);}
 });
 /* THE STILL COURT's rim: the step down into the water, four faces turned in (decoration: the walker steps it) */
 POOLS.forEach(function(P){var e=E(Math.floor(P.x0),Math.floor(P.y0),P.z,0),z1=P.z,z0=z1-POOLD,m={r:P.r,det:1},a=P.x0,b=P.y0,c=P.x1,d=P.y1;
  F(e,[[c,b,z0],[a,b,z0],[a,b,z1],[c,b,z1]],[0,1,0],null,m,[0,0,0,0]);F(e,[[a,d,z0],[c,d,z0],[c,d,z1],[a,d,z1]],[0,-1,0],null,m,[0,0,0,0]);
  F(e,[[a,b,z0],[a,d,z0],[a,d,z1],[a,b,z1]],[1,0,0],null,m,[0,0,0,0]);F(e,[[c,d,z0],[c,b,z0],[c,b,z1],[c,d,z1]],[-1,0,0],null,m,[0,0,0,0]);});
 /* ROOF TOPS (arch.rtop: how many roofs in a hundred; owner, 2026-11-16: "actual roof tops that are angles and tapered
    too", and of where: "mix of both", walkable and not). A shape stands on the roof slab of a whole room, a flat lip
    .2 wide left all round so the edge is still caught and climbed onto (ledge) as before. Picked like the roof cuts
    (the room's place in its own building and the seed; never a room whose roof is cut, has a room on any of it, or has
    a skylight, a hole, a run's cut, a stair, ladder or spiral through it).
    A roof that can be got onto (beside it, not counting bridges: a room or a roof at its own height or one storey down)
    gets a gentle top you walk up: 0 hipped (a pyramid over a square) at 27 degrees, 1 shed, one slope at 18 degrees, low
    side picked by the seed, 2 a stepped taper of low tiers (.14, under a step). A roof nothing reaches (the top of a
    tower) gets a steep one: 3 a stepped taper of tall tiers (.36, climbed, not walked). No top is pitched between
    about 45 and 73 degrees: the walker counts such a face as neither floor nor wall. (A 75 degree spire was built and
    taken out the same day; owner: "THE SPIRE NEED TO BE AND EVENT OBJECT", to be worked out apart.) Nothing stands more than 1.3 over its roof (the mirror world
    hangs the other building three cubes over the roofs). These are real faces: walked on and collided with like the
    rest, and the walk tests cover them. What a run puts on roofs (roofLayer) goes where the roof is still flat at a
    cube's middle, so a topped roof gets none */
 var RTOP=roofTops();RTOP.forEach(roofTop);
 /* FLOORS THAT CHANGE THE WAY (FLOORW): what floorWays picked, built. Each piece is its own shell: the slabs leave out
    what it replaces (FWTOP), and nothing of it lies in another piece's plane. ghost: a face the body alone has (a lid,
    a step the page draws); det 1: a face the eye alone has */
 els.fw=FWL;
 FWL.forEach(function(q){var k=q.z;if(k>sec||(v.only!=null&&k!==v.only))return;var m={r:q.r},i,j;
  function gh(e){e.f[e.f.length-1].ghost=1;}
  function quad(e,R,z,up,mm,ed,tone){F(e,[[R[0],R[1],z],[R[2],R[1],z],[R[2],R[3],z],[R[0],R[3],z]],[0,0,up?1:-1],tone==null?null:tone,mm,ed);}
  /* the four upright faces round the rectangle R between two heights, facing into it (inn) or out of it */
  function sides(e,R,za,zb,inn,mm,ed,tone){var sg=inn?1:-1,t=tone==null?null:tone;
   F(e,[[R[0],R[1],za],[R[2],R[1],za],[R[2],R[1],zb],[R[0],R[1],zb]],[0,sg,0],t,mm,ed);F(e,[[R[2],R[3],za],[R[0],R[3],za],[R[0],R[3],zb],[R[2],R[3],zb]],[0,-sg,0],t,mm,ed);
   F(e,[[R[0],R[3],za],[R[0],R[1],za],[R[0],R[1],zb],[R[0],R[3],zb]],[sg,0,0],t,mm,ed);F(e,[[R[2],R[1],za],[R[2],R[3],za],[R[2],R[3],zb],[R[2],R[1],zb]],[-sg,0,0],t,mm,ed);}
  if(q.k==='rise'){/* the dais: its top and its front (its back and ends are the walls'); the steps: in a run the body's alone, tops and sides (the page draws them, index.html THE STEPS RISE), built whole otherwise */
   var a=q.q,z1=k+q.h,sd=q.sd,e=E(Math.floor(a[0]),Math.floor(a[1]),k,2);quad(e,a,z1,true,m);
   if(sd===0)F(e,[[a[2],a[3],k],[a[0],a[3],k],[a[0],a[3],z1],[a[2],a[3],z1]],[0,1,0],null,m);else if(sd===2)F(e,[[a[0],a[1],k],[a[2],a[1],k],[a[2],a[1],z1],[a[0],a[1],z1]],[0,-1,0],null,m);
   else if(sd===3)F(e,[[a[2],a[1],k],[a[2],a[3],k],[a[2],a[3],z1],[a[2],a[1],z1]],[1,0,0],null,m);else F(e,[[a[0],a[3],k],[a[0],a[1],k],[a[0],a[1],z1],[a[0],a[3],z1]],[-1,0,0],null,m);
   /* its ends, where it stops short of a corner */
   if(q.ends&&sd%2===0){if(q.ends[0])F(e,[[a[0],a[3],k],[a[0],a[1],k],[a[0],a[1],z1],[a[0],a[3],z1]],[-1,0,0],null,m);if(q.ends[1])F(e,[[a[2],a[1],k],[a[2],a[3],k],[a[2],a[3],z1],[a[2],a[1],z1]],[1,0,0],null,m);}
   else if(q.ends){if(q.ends[0])F(e,[[a[0],a[1],k],[a[2],a[1],k],[a[2],a[1],z1],[a[0],a[1],z1]],[0,-1,0],null,m);if(q.ends[1])F(e,[[a[2],a[3],k],[a[0],a[3],k],[a[0],a[3],z1],[a[2],a[3],z1]],[0,1,0],null,m);}
   q.st.forEach(function(S){var R=[S[0],S[1],S[2],S[3]],n0=e.f.length;quad(e,R,k+S[4],true,m);sides(e,R,k,k+S[4],false,m);if(FWRUN)for(var n=n0;n<e.f.length;n++)e.f[n].ghost=1;});}
  else if(q.k==='turn'){/* the plate is the page's (it turns); the body's floor is its top, a lid .02 over the slab */
   var n2=24,pz=k+q.lift,P=[];for(i=0;i<n2;i++){var an=6.283185307*i/n2;P.push([q.cx+Math.cos(an)*q.R,q.cy+Math.sin(an)*q.R,pz]);}
   els.floors=els.floors||[];for(i=1;i<n2-1;i++)els.floors.push([P[0],P[i],P[i+1]]);}
  else if(q.k==='basin'){var A=q.A,B=q.B,C2=q.C,D2=q.D,d=q.d,eb=E(Math.floor(A[0]),Math.floor(A[1]),k,2),N0=[0,0,0,0];
   /* a level ring between two rectangles, in four pieces (each wide enough to stand on) */
   var ring=function(o,n,z){quad(eb,[o[0],o[1],o[2],n[1]],z,true,m,N0);quad(eb,[o[0],n[3],o[2],o[3]],z,true,m,N0);quad(eb,[o[0],n[1],n[0],n[3]],z,true,m,N0);quad(eb,[n[2],n[1],o[2],n[3]],z,true,m,N0);};
   /* the kerb: up two risers from the aisle, the rim, down two into the court (the risers not the walker's, as a stair's are not) */
   sides(eb,A,k,k+d,false,m,null,3);ring(A,B,k+d);sides(eb,B,k+d,k+2*d,false,m,null,3);ring(B,C2,k+2*d);
   sides(eb,C2,k+d,k+2*d,true,m,null,3);ring(C2,D2,k+d);sides(eb,D2,k,k+d,true,m,null,3);
   /* a column at each corner of the rim and beams over them (the beams decoration: overhead) */
   var cw=.055,c0=[(B[0]+C2[0])/2,(B[1]+C2[1])/2],c1=[(B[2]+C2[2])/2,(B[3]+C2[3])/2],zr=k+2*d,zc=k+.8,md={r:q.r,det:1};
   [[c0[0],c0[1]],[c1[0],c0[1]],[c1[0],c1[1]],[c0[0],c1[1]]].forEach(function(c){sides(eb,[c[0]-cw,c[1]-cw,c[0]+cw,c[1]+cw],zr,zc,false,m);});
   [c0[1],c1[1]].forEach(function(y){var R=[c0[0]-cw,y-cw,c1[0]+cw,y+cw];quad(eb,R,zc+.07,true,md);quad(eb,R,zc,false,md);sides(eb,R,zc,zc+.07,false,md);});
   [c0[0],c1[0]].forEach(function(x){var R=[x-cw,c0[1]+cw,x+cw,c1[1]-cw];quad(eb,R,zc+.07,true,md,[0,1,0,1]);quad(eb,R,zc,false,md,[0,1,0,1]);
    F(eb,[[R[0],R[3],zc],[R[0],R[1],zc],[R[0],R[1],zc+.07],[R[0],R[3],zc+.07]],[-1,0,0],null,md);F(eb,[[R[2],R[1],zc],[R[2],R[3],zc],[R[2],R[3],zc+.07],[R[2],R[1],zc+.07]],[1,0,0],null,md);});}
  else if(q.k==='grate'){var x=q.x,y=q.y,eg=E(x,y,k,0),mg={r:q.r,o:[x,y,k],det:1},mo=.06,p=(1-2*mo)/8,b=.024,zt=k-.03,W=[x+mo,y+mo,x+1-mo,y+1-mo],NO=[0,0,0,0];
   /* the plate's top and underside as bars (nine the cube's length, the pieces between them), each hole's four sides
      with a line round its top, the slab's own depth round the plate, and the lid the body stands on and walks under */
   for(i=0;i<=8;i++){var xa=i===0?W[0]:W[0]+i*p-b/2,xb=i===8?W[2]:W[0]+i*p+b/2;quad(eg,[xa,W[1],xb,W[3]],k,true,mg,NO);quad(eg,[xa,W[1],xb,W[3]],zt,false,mg,NO);}
   for(i=0;i<8;i++){var hx0=W[0]+i*p+b/2,hx1=W[0]+(i+1)*p-b/2;
    for(j=0;j<=8;j++){var ya=j===0?W[1]:W[1]+j*p-b/2,yb=j===8?W[3]:W[1]+j*p+b/2;quad(eg,[hx0,ya,hx1,yb],k,true,mg,NO);quad(eg,[hx0,ya,hx1,yb],zt,false,mg,NO);}
    for(j=0;j<8;j++)sides(eg,[hx0,W[1]+j*p+b/2,hx1,W[1]+(j+1)*p-b/2],zt,k,true,mg,[0,0,1,0]);}
   if(T>.03+1e-9)sides(eg,W,k-T,zt,true,mg,[1,0,0,0]);
   quad(eg,W,k,true,m);gh(eg);quad(eg,W,zt,false,m);gh(eg);}
  else if(q.k==='stones'){var Q=q.q,nx=q.n[0],ny=q.n[1],es=E(q.x,q.y,k,0),ms={r:q.r,o:[q.x,q.y,k]},zs=k-Math.min(T,.07),msd={r:q.r,det:1},gx=(Q[2]-Q[0]-nx*.5)/(nx+1),gy=(Q[3]-Q[1]-ny*.5)/(ny+1);
   /* the floor's cut edge round the opening; each stone its top and underside (the body's too) and its sides (the eye's) */
   sides(es,Q,k-T,k,true,ms);
   for(j=0;j<ny;j++)for(i=0;i<nx;i++){if(q.gone.indexOf(j*nx+i)>=0)continue;var R=[Q[0]+gx+i*(.5+gx),Q[1]+gy+j*(.5+gy),Q[0]+gx+i*(.5+gx)+.5,Q[1]+gy+j*(.5+gy)+.5];quad(es,R,k,true,ms);quad(es,R,zs,false,ms);sides(es,R,zs,k,false,msd);}}
 });
 /* THE SPIRE: the rooms whose roof carries a cut, a top or a crown, so nothing is stood on them (spireSpot, by the walker's roofBusy) */
 els.roofBusy=CRW.map(function(c){return c.id;}).concat(RTOP.map(function(q){return q.r.id;}));RCUT.forEach(function(_,kk){var rid=slab.get(kk);if(rid!=null)els.roofBusy.push(rid);});
 /* ROOFS AND THE TOP FLOOR (ROOFX; owner, 2026-11-22: "EVERYTHING BUT SEVEN"): the roofs' open edges, beams over the
    rooms open to the sky, the bay domes' drums and domes, and the things that stand on roofs. In a run only. A domed
    roof is busy (the spire) and nothing is put on it (els.roofNo: roofLayer) */
 els.roofNo=[];els.floors=els.floors||[];DOMED.forEach(function(id){els.roofBusy.push(id);els.roofNo.push(id);});
 if(RXR)(function(){var o=s.archO||[0,0],LATE=!!AR&&(+AR.pdome||0)>=20,SIDE=[[0,-1],[1,0],[0,1],[-1,0]],RTOPS=new Set(RTOP.map(function(q){return q.r.id;}));
  function hh(tag){var h=2166136261,i;for(i=0;i<tag.length;i++){h^=tag.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0;}
  function rkey(tag,r){return tag+':'+(r.x-o[0])+','+(r.y-o[1])+','+r.z+'#'+(s.seed||'');}
  /* a shape in (u,v) (counter-clockwise, v up) made solid through w0..w1: P(u,w,v) the point, U the way u runs, N the
     way w runs */
  function ext(e,poly,P,w0,w1,U,N,meta){var n=poly.length,i;
   F(e,poly.map(function(q){return P(q[0],w1,q[1]);}),N,null,meta);
   F(e,poly.slice().reverse().map(function(q){return P(q[0],w0,q[1]);}),[-N[0],-N[1],-N[2]],null,meta);
   for(i=0;i<n;i++){var A=poly[i],B2=poly[(i+1)%n],du=B2[0]-A[0],dv=B2[1]-A[1],l=Math.hypot(du,dv)||1,nu=dv/l,nv=-du/l;
    F(e,[P(A[0],w0,A[1]),P(B2[0],w0,B2[1]),P(B2[0],w1,B2[1]),P(A[0],w1,A[1])],[U[0]*nu,U[1]*nu,nv],null,meta);}}
  /* ROOF EDGES. An open edge: a roof cube's side with no slab, no room and no hallway beside it at its own level (a drop,
     or the sky). Edges in one line are joined into runs, so a run is one solid. The runs along x take the corners:
     their ends reach round a corner, the runs along y stop at their faces. CORNICE (outside, under the roof's top): a
     step .06 out and .05 deep over one .035 out and .04 deep, decoration, as the walls' band. PARAPET (inside, on the
     roof): .06 thick, ROOFX.parapet high, decoration (as the plinth). MERLONS on it where the look is late: stepped, .12 wide every .3,
     decoration */
  var RUN={},NRL=new Set(rooms.filter(function(r){return r.norl;}).map(function(r){return r.id;}));/* r.norl: no roof edge either */
  slab.forEach(function(owner,kk){var c=kk.split(',').map(Number),x=c[0],y=c[1],k=c[2];
   if(k<=0||k>sec||occ.has(kk)||CRB.has(kk)||NRL.has(owner)||(v.only!=null&&k-1!==v.only))return;
   var op=SIDE.map(function(d){var nk=ck(x+d[0],y+d[1],k);return !slab.has(nk)&&!occ.has(nk)&&!hall.has(nk);});
   if(!op[0]&&!op[1]&&!op[2]&&!op[3])return;
   var SE=slabEx(x,y,k),X0=x-SE.ex[3],X1=x+1+SE.ex[1],Y0=y-SE.ex[0],Y1=y+1+SE.ex[2];
   function add(key,ax,pc,sg,lo,hi,cLo,cHi){var R=RUN[key]||(RUN[key]={ax:ax,pc:pc,sg:sg,k:k,r:owner,at:[x,y],segs:[]});R.segs.push([lo,hi,cLo,cHi]);}
   if(op[0])add('Y'+Y0.toFixed(4)+','+k+'s','Y',Y0,1,X0,X1,op[3],op[1]);
   if(op[2])add('Y'+Y1.toFixed(4)+','+k+'n','Y',Y1,-1,X0,X1,op[3],op[1]);
   if(op[3])add('X'+X0.toFixed(4)+','+k+'w','X',X0,1,Y0,Y1,op[0],op[2]);
   if(op[1])add('X'+X1.toFixed(4)+','+k+'e','X',X1,-1,Y0,Y1,op[0],op[2]);});
  var PH=+RXR.parapet||0,PT=.06,CO=[[.06,0,.05],[.035,.05,.09]];
  Object.keys(RUN).sort().forEach(function(key){var R=RUN[key],sg=R.sg,k=R.k,Y=R.ax==='Y',segs=R.segs.sort(function(a,b){return a[0]-b[0];}),m=[];
   segs.forEach(function(q){var l=m[m.length-1];if(l&&q[0]<=l[1]+1e-6){if(q[1]>l[1]){l[1]=q[1];l[3]=q[3];}}else m.push(q.slice());});
   var P=Y?function(u,w,z){return[u,R.pc+sg*w,z];}:function(u,w,z){return[R.pc+sg*w,u,z];},U=Y?[1,0,0]:[0,1,0],N=Y?[0,sg,0]:[sg,0,0],e=E(R.at[0],R.at[1],k,1),
    bx=function(u0,u1,w0,w1,z0b,z1b,meta){var a=P(u0,w0,z0b),b=P(u1,w1,z1b);box(e,Math.min(a[0],b[0]),Math.min(a[1],b[1]),z0b,Math.max(a[0],b[0]),Math.max(a[1],b[1]),z1b,meta);};
   m.forEach(function(q){var lo=q[0],hi=q[1];
    if(RXR.cornice)CO.forEach(function(st){var oo=st[0];bx(Y&&q[2]?lo-oo:lo,Y&&q[3]?hi+oo:hi,-oo,0,k-st[2],k-st[1],{r:R.r,det:1});});
    if(PH>0){var pl=!Y&&q[2]?lo+PT:lo,ph=!Y&&q[3]?hi-PT:hi;if(ph-pl<1e-6)return;bx(pl,ph,0,PT,k,k+PH,{r:R.r,det:1});
     if(LATE&&RXR.merlon){var zt=k+PH,n=Math.floor((ph-pl-.1)/.3),u;for(var j=0;j<n;j++){u=pl+.05+(ph-pl-.1)*(j+.5)/n;
      ext(e,[[u-.06,zt],[u+.06,zt],[u+.06,zt+.06],[u+.04,zt+.06],[u+.04,zt+.11],[u+.02,zt+.11],[u+.02,zt+.15],[u-.02,zt+.15],[u-.02,zt+.11],[u-.04,zt+.11],[u-.04,zt+.06],[u-.06,zt+.06]],
       P,.012,PT-.012,U,N,{r:R.r,det:1});}}}});});
  /* BEAMS (ROOFX.beams: how many in a hundred of the rooms open to the sky, picked by the room's place and the seed).
     Across the room the short way, every .3, .07 wide and .06 deep, just under the cut (the walls stop at .93); their
     ends go into the walls' band where the walls have relief. Decoration: the sun lays their shadows down in stripes.
     Not over a monolith (GOALR): it is .9 high and the beams hang from .86, so they ran through it (owner, 2026-11-22:
     "this can't happen") */
  if(RXR.beams)rooms.forEach(function(r){if(FLT.has(r.id)||r.type==='bridge'||r.nomark/* A REST: a view of the House over the room (sighttest) */||v.roofs.has(r.id)||GOALR.has(r.id)||r.beams===0)return;var zt=r.z+r.h-1,x,y,ok=true;
   if(zt>sec||(v.only!=null&&zt!==v.only))return;
   for(y=r.y;y<r.y+r.d&&ok;y++)for(x=r.x;x<r.x+r.w&&ok;x++)if(hall.has(ck(x,y,zt))||!openTop([x,y,zt]))ok=false;if(!ok)return;
   if(r.beams!==1&&hh(rkey('B',r))%100>=RXR.beams)return;/* r.beams (THE ROOMS BETWEEN): 1 always, 0 never, so rooms meant to be the same are */
   var e=E(r.x,r.y,zt,1),mt={r:r.id,det:1},zc=zt+1-T,x0=r.x+hT,x1=r.x+r.w-hT,y0=r.y+hT,y1=r.y+r.d-hT,p;
   if(r.w>=r.d){for(p=x0+.2;p<x1-.1;p+=.3)box(e,p-.035,y0,zc-.07,p+.035,y1,zc-.01,mt);}
   else{for(p=y0+.2;p<y1-.1;p+=.3)box(e,x0,p-.035,zc-.07,x1,p+.035,zc-.01,mt);}});
  /* BAY DOMES (DOMEC, picked with the slabs above): the drum (.08) and the dome (the sphere's top, .85 as high, from its
     oculus to the drum), outside and in, one smooth surface each, decoration. To the walker, as the crown's dome: a ring
     round the drum (els.blocks, .4 high) and terraces over it (els.floors), so it is climbed onto and walked over */
  DOMEC.forEach(function(kk){var c=kk.split(',').map(Number),cx=c[0]+.5,cy=c[1]+.5,k=c[2];if(k>sec||(v.only!=null&&k-1!==v.only))return;
   var e=E(c[0],c[1],k,2),r=RXD.r,ri=r*.96,zb=k+RXD.dr,sy=RXD.sy,th0=Math.asin(RXD.oc/r),NS=20,NR=4,id=slab.get(kk),i,j,sgO=++SGN,sgI=++SGN,sgD=++SGN,sgE=++SGN;
   function S(phi,th,rr){return[cx+rr*Math.sin(th)*Math.cos(phi),cy+rr*Math.sin(th)*Math.sin(phi),zb+sy*rr*Math.cos(th)];}
   function D(phi,rr,z){return[cx+rr*Math.cos(phi),cy+rr*Math.sin(phi),z];}
   for(i=0;i<NS;i++){var p0=6.2832*i/NS,p1=6.2832*(i+1)/NS,pm=(p0+p1)/2,cm=Math.cos(pm),sm=Math.sin(pm);
    F(e,[D(p0,r,k),D(p1,r,k),D(p1,r,zb),D(p0,r,zb)],[cm,sm,0],null,{r:id,det:1,sg:sgD},[1,0,1,0]);
    F(e,[D(p1,ri,k),D(p0,ri,k),D(p0,ri,zb),D(p1,ri,zb)],[-cm,-sm,0],null,{r:id,det:1,sg:sgE},[0,0,0,0]);
    for(j=0;j<NR;j++){var tA=th0+(Math.PI/2-th0)*(j+1)/NR,tB=th0+(Math.PI/2-th0)*j/NR,tm=(tA+tB)/2,nn=[Math.sin(tm)*cm,Math.sin(tm)*sm,Math.cos(tm)/sy],nl=Math.hypot(nn[0],nn[1],nn[2]);nn=[nn[0]/nl,nn[1]/nl,nn[2]/nl];
     F(e,[S(p0,tA,r),S(p1,tA,r),S(p1,tB,r),S(p0,tB,r)],nn,null,{r:id,det:1,sg:sgO},[0,0,j===0?1:0,0]);
     F(e,[S(p1,tA,ri),S(p0,tA,ri),S(p0,tB,ri),S(p1,tB,ri)],[-nn[0],-nn[1],-nn[2]],null,{r:id,det:1,sg:sgI},[0,0,0,0]);}
    F(e,[S(p0,th0,ri),S(p1,th0,ri),S(p1,th0,r),S(p0,th0,r)],[0,0,1],null,{r:id,det:1},[0,0,0,0]);}
   var NB=24,RAD=[r,r*.8,r*.55,r*.3];
   for(i=0;i<NB;i++){var a0=6.2832*i/NB,a1=6.2832*(i+1)/NB;els.blocks.push({x0:cx+Math.cos(a0)*r,y0:cy+Math.sin(a0)*r,x1:cx+Math.cos(a1)*r,y1:cy+Math.sin(a1)*r,z0:k,z1:k+.4});
    for(j=0;j<RAD.length;j++){var ro=RAD[j],rn=j+1<RAD.length?RAD[j+1]:0,zt=zb+sy*Math.sqrt(Math.max(0,r*r-ro*ro)),O0=D(a0,ro,zt),O1=D(a1,ro,zt);
     if(rn>0){var I0=D(a0,rn,zt),I1=D(a1,rn,zt);els.floors.push([O0,O1,I1],[O0,I1,I0]);}else els.floors.push([O0,O1,[cx,cy,zt]]);}}});
  /* THINGS ON THE ROOF (ROOFX.furn: how many roofed rooms of two cubes or more in a hundred carry one). In the middle of
     one of the room's roof cubes (by the seed), never on a cube that is cut, has an opening, a stair, ladder or spiral
     under it, is near a crown, or on a roof with a top, a dome or the spire: a stair head (.56 by .44, .5 high, under a
     cap), a cistern (a tank .5 square on four legs, .56 high; a block round the legs so nothing goes under it), or two
     vent stacks under caps. Real faces: climbed, stood on and collided with. What a run puts on roofs (roofLayer) goes
     where the cube's middle is clear, so it is never on one of these */
  if(RXR.furn)rooms.forEach(function(r){if(FLT.has(r.id)||r.type==='bridge'||!v.roofs.has(r.id)||DOMED.has(r.id)||CROWNED.has(r.id)||RTOPS.has(r.id)||r.spire||r.plainRoof||r.nofurn||r.w*r.d<2)return;
   var k=r.z+r.h,h=hh(rkey('F',r)),cells=[],x,y;if(k>sec||(v.only!=null&&k-1!==v.only)||h%100>=RXR.furn)return;
   for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++){var kk=ck(x,y,k),kb=ck(x,y,k-1),p=x+','+y+','+k;
    if(slab.get(kk)!==r.id||occ.has(kk)||RCUT.has(kk)||hall.has(kb)||SKY.has(kk)||HO.has(p)||CUT.has(p)||stairsAt.has(kb)||extAt.has(kb)||laddersAt.has(kb)||crownNear(x+.5,y+.5,k))continue;cells.push([x,y]);}
   if(!cells.length)return;var q=cells[(h>>>8)%cells.length],t=(h>>>16)%3,cx=q[0]+.5,cy=q[1]+.5,e=E(q[0],q[1],k,2),mt={r:r.id};
   /* CLEAR OF A WALL BESIDE IT (2026-11-22): where a room stands in the next cube on the roof's level, its wall face is
      .035 inside this cube, and the stair head's cap (.31 from the middle) left .155 there: a slot narrower than the ball
      (.16), which a drop from above put it in with no way out (walktest --game, sparse wt-1). So the thing moves away
      from such a wall until the gap is .2; between two walls there is no room, and it is left off */
   var HW=[.31,.25,.225][t],GAP=.2,need=Math.max(0,hT+GAP-(.5-HW)),wx=0,wy=0;
   if(need>0){var wl=function(dx,dy){return occ.has(ck(q[0]+dx,q[1]+dy,k));};
    if((wl(1,0)&&wl(-1,0))||(wl(0,1)&&wl(0,-1)))return;
    wx=wl(1,0)?-1:wl(-1,0)?1:0;wy=wl(0,1)?-1:wl(0,-1)?1:0;cx+=wx*need;cy+=wy*need;}
   if(t===0){box(e,cx-.28,cy-.22,k,cx+.28,cy+.22,k+.46,mt,{noTop:true});box(e,cx-.31,cy-.25,k+.46,cx+.31,cy+.25,k+.5,mt);}
   else if(t===1){[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(s2){var lx=cx+s2[0]*.2,ly=cy+s2[1]*.2;box(e,lx-.025,ly-.025,k,lx+.025,ly+.025,k+.26,mt,{noTop:true});});
    box(e,cx-.25,cy-.25,k+.26,cx+.25,cy+.25,k+.56,mt);
    [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(function(b){els.blocks.push({x0:cx+b[0]*.225,y0:cy+b[1]*.225,x1:cx+b[2]*.225,y1:cy+b[3]*.225,z0:k,z1:k+.26});});}
   else{[-.14,.14].forEach(function(dx){box(e,cx+dx-.06,cy-.06,k,cx+dx+.06,cy+.06,k+.42,mt,{noTop:true});box(e,cx+dx-.085,cy-.085,k+.42,cx+dx+.085,cy+.085,k+.46,mt);});}});
 })();
 /* FLOOR EDGES (FLOORX.edge; owner, 2026-11-22, card 3 of concepts/LABRYNTH_floors.html). An open edge of a floor: a slab
    with a room on it whose side looks into a cube at its own level with no slab, no hallway and no wall between (a cube
    of the same room left without floor, or a room open to it that has no floor there): the floor stops over a drop.
    Not into a cube a flight or a ladder comes up through (its top meets the edge), and not on the building's outside
    (that is the walls'). Edges in one line are joined into runs. Each run is one solid with one profile: a nosing .04 out
    whose top is the floor's plane, over two steps under the slab (.025 and .012 out), its back in the slab's edge face.
    Where two runs meet round a corner both end on the mitre (no end face there, so the two are one shell); where a run
    stops anywhere else it is cut square. Decoration (det 3: the wall's grey in Grey, its top the floor's) */
 if(FLOORX&&FLOORX.edge)(function(){
  /* the profile (w out from the edge face, z from the floor's top) stays within the slab's own thickness, so nothing
     hangs into the room under it (whose walls meet the slab there): a nosing over two steps, or a lip on a thin slab */
  var zB=-Math.max(.05,T*.55),SIDE=[[0,-1],[1,0],[0,1],[-1,0]],RUN={},n0=0,PRF=T>=.075?[[0,-T],[.012,-T],[.012,zB],[.025,zB],[.025,-.028],[.04,-.028],[.04,0],[0,0]]:[[0,-T],[.04,-T],[.04,0],[0,0]],open=floorOpen;
  /* side d of the slab at x,y,k: its face's plane and, at each end, how the run ends there: 2 it goes on (the next
     cube's same side is open too), 1 an inside corner, -1 an outside corner (both mitred), 0 cut square */
  slab.forEach(function(owner,kk){var c=kk.split(',').map(Number),x=c[0],y=c[1],k=c[2];
   for(var d=0;d<4;d++){if(!open(x,y,k,d))continue;n0++;
    var Y=d===0||d===2,N=SIDE[d],ex=slabEx(x,y,k).ex,pc=Y?(d===0?y-ex[0]:y+1+ex[2]):(d===3?x-ex[3]:x+1+ex[1]),sg=Y?N[1]:N[0],
     UD=Y?[1,0]:[0,1],a=Y?x:y,lo=a,hi=a+1,sLo=0,sHi=0;
    [-1,1].forEach(function(dir){var cx=x+UD[0]*dir,cy=y+UD[1]*dir,ox=cx+N[0],oy=cy+N[1],pd=Y?(dir<0?3:1):(dir<0?0:2),s=0,at=dir<0?a:a+1;
     if(open(cx,cy,k,d))s=2;
     else if(!slab.has(ck(cx,cy,k))){at=dir<0?a-ex[pd]:a+1+ex[pd];s=open(x,y,k,pd)?-1:0;}/* the slab's own corner */
     else if(slab.has(ck(ox,oy,k))){var od=(pd+2)%4;at=dir<0?a+slabEx(ox,oy,k).ex[od]:a+1-slabEx(ox,oy,k).ex[od];s=open(ox,oy,k,od)?1:0;}/* the opening's corner */
     if(dir<0){lo=at;sLo=s;}else{hi=at;sHi=s;}});
    var key=(Y?'Y':'X')+pc.toFixed(4)+','+k+(sg>0?'+':'-'),R=RUN[key]||(RUN[key]={Y:Y,pc:pc,sg:sg,k:k,r:owner,at:[x,y],segs:[]});R.segs.push([lo,hi,sLo,sHi]);}});
  var JOBS=[],GAPS=0,LONE=0;
  Object.keys(RUN).sort().forEach(function(key){var R=RUN[key],m=[];
   R.segs.sort(function(p,q){return p[0]-q[0];}).forEach(function(q){var l=m[m.length-1];if(l&&l[3]===2&&q[2]===2&&q[0]<=l[1]+1e-6){l[1]=q[1];l[3]=q[3];}else m.push(q.slice());});
   var e=E(R.at[0],R.at[1],R.k,1),meta={r:R.r,det:3},k=R.k;
   var P=R.Y?function(u,w,z){return[u,R.pc+R.sg*w,k+z];}:function(u,w,z){return[R.pc+R.sg*w,u,k+z];},WN=R.Y?[0,R.sg,0]:[R.sg,0,0],UN=R.Y?[1,0,0]:[0,1,0];
   /* a face, turned to look the way n does */
   function face(pts,n,ed){var nx=0,ny=0,nz=0,L=pts.length;for(var i=0;i<L;i++){var A=pts[i],B2=pts[(i+1)%L];nx+=(A[1]-B2[1])*(A[2]+B2[2]);ny+=(A[2]-B2[2])*(A[0]+B2[0]);nz+=(A[0]-B2[0])*(A[1]+B2[1]);}
    /* turned round, edge j runs from the old corner L-1-j to L-2-j: the old edge L-2-j */
    if(nx*n[0]+ny*n[1]+nz*n[2]<0){pts=pts.slice().reverse();if(ed){var o2=ed;ed=o2.map(function(_,j){return o2[(2*L-2-j)%L];});}}F(e,pts,n,null,meta,ed);}
   /* WHERE A WALL CROSSES IT (a wall that runs up through the floor at the run's end or along its line): the run stops
      square at the wall's face and goes on past its other face. Found from the faces already built: those square to the
      run, standing in the profile's box */
   var UA=R.Y?0:1,WA=R.Y?1:0,w0=Math.min(R.pc,R.pc+R.sg*.04),w1=Math.max(R.pc,R.pc+R.sg*.04),LO=m.length?m[0][0]-.05:0,HI=m.length?m[m.length-1][1]+.05:0,X=[];
   els.forEach(function(o){if(o===e)return;o.f.forEach(function(f){if(f.det||f.ghost||Math.abs(f.n[UA])<.99)return;var pu=f.w[0][UA];if(pu<LO||pu>HI)return;
    var a0=1e9,a1=-1e9,z0f=1e9,z1f=-1e9;f.w.forEach(function(p){a0=Math.min(a0,p[WA]);a1=Math.max(a1,p[WA]);z0f=Math.min(z0f,p[2]);z1f=Math.max(z1f,p[2]);});
    if(a1>w0+1e-4&&a0<w1-1e-4&&z1f>k-T+1e-4&&z0f<k-1e-4)X.push([pu,f.n[UA]>0?1:-1,a0,a1,z0f,z1f]);});});
   X.sort(function(p,q){return p[0]-q[0];});
   /* each stretch the run is cut for, and whether the thing that cuts it covers the slab's edge there: it reaches the
      edge's plane and stands the slab's whole depth. A post or a wall end that only stands in the nosing's way (out past
      the edge, or not the slab's depth) does not, and the slab's edge behind it is left bare (GAPS, below) */
   var BL=[],st=null,sx=null,cov=function(p,q){var A0=Math.min(p?p[2]:1e9,q?q[2]:1e9),A1=Math.max(p?p[3]:-1e9,q?q[3]:-1e9),Z0=Math.min(p?p[4]:1e9,q?q[4]:1e9),Z1=Math.max(p?p[5]:-1e9,q?q[5]:-1e9);return A0<=R.pc+1e-4&&A1>=R.pc-1e-4&&Z0<=k-T+1e-4&&Z1>=k-1e-4;};
   X.forEach(function(x){if(x[1]<0){if(st==null){st=x[0];sx=x;}}else{BL.push([st==null?-1e9:st,x[0],cov(sx,x)]);st=null;sx=null;}});if(st!=null)BL.push([st,1e9,cov(sx,null)]);
   var PC=[];m.forEach(function(q){var parts=[q.slice()];BL.forEach(function(b){var nx=[];parts.forEach(function(p){if(b[1]<=p[0]+1e-6||b[0]>=p[1]-1e-6){nx.push(p);return;}
     if(b[0]>p[0]+.02)nx.push([p[0],b[0],p[2],0]);if(b[1]<p[1]-.02)nx.push([b[1],p[1],0,p[3]]);});parts=nx;});PC=PC.concat(parts);
    /* THE SLAB'S EDGE WHERE THE NOSING IS CUT AWAY (owner, 2026-11-23, of a floor edge in Endless: "no surface. emtpy").
       The slab draws no edge face along an open edge (floorOpen): the nosing's back stands in for it. Where the nosing
       is cut, the slab's edge is shut by what cut it only if that covers it; anywhere else it is shut here by a plain
       face in the edge's plane, the slab's depth, so the floor is never seen hollow from below */
    var bare=[[q[0],q[1]]];parts.concat(BL.filter(function(b){return b[2];})).forEach(function(c){var nx=[];bare.forEach(function(g){if(c[1]<=g[0]+1e-6||c[0]>=g[1]-1e-6){nx.push(g);return;}if(c[0]>g[0]+1e-6)nx.push([g[0],c[0]]);if(c[1]<g[1]-1e-6)nx.push([c[1],g[1]]);});bare=nx;});
    bare.forEach(function(g){GAPS++;face([P(g[0],0,-T),P(g[1],0,-T),P(g[1],0,0),P(g[0],0,0)],WN);});});
   JOBS.push({PC:PC,P:P,UN:UN,WN:WN,face:face});});
  /* A MITRE WITH NO PARTNER (owner, 2026-11-23, the same report): a run's end is mitred when the run round the corner
     goes on from it, but that run may have been cut back from the corner (a wall's foot, above). Then the end is open
     where the other run's face should close it: it is cut square instead. Ends are matched by the nosing's outer
     corner, which two runs meeting on a mitre share */
  var CK=function(p){return p.map(function(c){return Math.round(c*1e4);}).join(',');},CN=new Map();
  JOBS.forEach(function(J){J.PC.forEach(function(q){var sL=q[2]===2?0:q[2],sH=q[3]===2?0:q[3];
   if(sL){var a=CK(J.P(q[0]+sL*.04,.04,0));CN.set(a,(CN.get(a)||0)+1);}if(sH){var b=CK(J.P(q[1]-sH*.04,.04,0));CN.set(b,(CN.get(b)||0)+1);}});});
  JOBS.forEach(function(J){var P=J.P,UN=J.UN,WN=J.WN,face=J.face;
   J.PC.forEach(function(q){var lo=q[0],hi=q[1],sL=q[2]===2?0:q[2],sH=q[3]===2?0:q[3];
    if(sL&&(CN.get(CK(P(lo+sL*.04,.04,0)))||0)<2){sL=0;LONE++;}if(sH&&(CN.get(CK(P(hi-sH*.04,.04,0)))||0)<2){sH=0;LONE++;}
    var uL=function(w){return lo+sL*w;},uH=function(w){return hi-sH*w;},np=PRF.length,i;
    for(i=0;i<np;i++){var A=PRF[i],B2=PRF[(i+1)%np],dw=B2[0]-A[0],dz=B2[1]-A[1],l=Math.hypot(dw,dz)||1,nw=dz/l,nz=-dw/l;
     if(Math.abs(A[0])<1e-9&&Math.abs(B2[0])<1e-9)continue;/* the back, in the slab's edge face: the slab's */
     /* edges: along u at A, the high end, along u at B, the low end. A flat face (the top, the steps' undersides) draws no
        line where it goes on in the slab's plane (w 0) nor across a mitre (the next run's face goes on in its plane) */
     var flat=Math.abs(dz)<1e-9,ed=flat?[Math.abs(A[0])<1e-9?0:1,sH?0:1,Math.abs(B2[0])<1e-9?0:1,sL?0:1]:null;
     face([P(uL(A[0]),A[0],A[1]),P(uH(A[0]),A[0],A[1]),P(uH(B2[0]),B2[0],B2[1]),P(uL(B2[0]),B2[0],B2[1])],[WN[0]*nw,WN[1]*nw,nz],ed);}
    if(!sL)face(PRF.map(function(p){return P(uL(p[0]),p[0],p[1]);}),[-UN[0],-UN[1],-UN[2]]);
    if(!sH)face(PRF.map(function(p){return P(uH(p[0]),p[0],p[1]);}),UN);});});
  els.floorEdges=n0;els.floorEdgeGaps=GAPS;els.floorEdgeLone=LONE;})();
 function roofTops(){var out=[];if(!(AR&&AR.rtop&&v.roofs))return out;var some=v.roofs!==true&&typeof v.roofs.has==='function',o=s.archO||[0,0];
  rooms.forEach(function(r){if(FLT.has(r.id)||r.type==='bridge'||CROWNED.has(r.id)||DOMED.has(r.id)||(some&&!v.roofs.has(r.id)))return;var k=r.z+r.h,x,y,i,ok=true,need=false;
   for(y=r.y;y<r.y+r.d&&ok;y++)for(x=r.x;x<r.x+r.w&&ok;x++){var kk=ck(x,y,k),kb=ck(x,y,k-1),p=x+','+y+','+k;
    if(slab.get(kk)!==r.id||occ.has(kk)||hall.has(kb)||SKY.has(kk)||HO.has(p)||CUT.has(p)||RCUT.has(kk)||stairsAt.has(kb)||extAt.has(kb)||laddersAt.has(kb))ok=false;}
   if(!ok)return;
   var sh=2166136261,sk='T:'+(r.x-o[0])+','+(r.y-o[1])+','+r.z+'#'+(s.seed||'');for(i=0;i<sk.length;i++){sh^=sk.charCodeAt(i);sh=Math.imul(sh,16777619);}sh>>>=0;
   if(sh%100>=AR.rtop)return;
   var nb=function(nx,ny){if(nx>=r.x&&nx<r.x+r.w&&ny>=r.y&&ny<r.y+r.d)return;for(var z=k-1;z<=k;z++){var q=occ.get(ck(nx,ny,z));if(q&&q.type!=='bridge'&&q.kind!=='void')need=true;var so=slab.get(ck(nx,ny,z));if(so!=null&&so!==r.id){var sr=null;for(var j=0;j<rooms.length;j++)if(rooms[j].id===so){sr=rooms[j];break;}if(!sr||sr.type!=='bridge')need=true;}}};
   for(x=r.x-1;x<=r.x+r.w;x++){nb(x,r.y-1);nb(x,r.y+r.d);}for(y=r.y;y<r.y+r.d;y++){nb(r.x-1,y);nb(r.x+r.w,y);}
   out.push({r:r,k:k,t:need?(sh>>>8)%3:3,lo:(sh>>>12)%2});});
  return out;}
 function roofTop(q){var r=q.r,k=q.k;if(k>sec||(v.only!=null&&v.only!==k&&v.only!==k-1))return;var e=E(r.x,r.y,k,1),m={r:r.id},Lp=.2,x0=r.x+Lp,x1=r.x+r.w-Lp,y0=r.y+Lp,y1=r.y+r.d-Lp,zb=k,c=[(x0+x1)/2,(y0+y1)/2,k-.5];/* c: under the middle of the shape, so every face turns away from it: slopes up and out, walls out */
  /* a planar face, its normal turned away from the middle of the shape */
  function face(pts){var a=pts[0],b=pts[1],d=pts[2],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(n[0],n[1],n[2])||1,g=[0,0,0],j;
   for(j=0;j<pts.length;j++){g[0]+=pts[j][0]/pts.length;g[1]+=pts[j][1]/pts.length;g[2]+=pts[j][2]/pts.length;}n=[n[0]/l,n[1]/l,n[2]/l];if(n[0]*(g[0]-c[0])+n[1]*(g[1]-c[1])+n[2]*(g[2]-c[2])<0)n=[-n[0],-n[1],-n[2]];F(e,pts,n,null,m);}
  /* hipped over a rectangle, the ridge along its long side; a pyramid over a square */
  function hip(X0,Y0,X1,Y1,tn,cap){var alongX=X1-X0>=Y1-Y0,hd=(alongX?Y1-Y0:X1-X0)/2,h=Math.min(hd*tn,cap),zt=zb+h;
   if(alongX){var ym=(Y0+Y1)/2,ra=X0+hd,rb=X1-hd;if(rb-ra<1e-6){var ap=[(X0+X1)/2,ym,zt];face([[X0,Y0,zb],[X1,Y0,zb],ap]);face([[X1,Y1,zb],[X0,Y1,zb],ap]);face([[X0,Y1,zb],[X0,Y0,zb],ap]);face([[X1,Y0,zb],[X1,Y1,zb],ap]);return;}
    face([[X0,Y0,zb],[X1,Y0,zb],[rb,ym,zt],[ra,ym,zt]]);face([[X1,Y1,zb],[X0,Y1,zb],[ra,ym,zt],[rb,ym,zt]]);face([[X0,Y1,zb],[X0,Y0,zb],[ra,ym,zt]]);face([[X1,Y0,zb],[X1,Y1,zb],[rb,ym,zt]]);}
   else{var xm=(X0+X1)/2,rc=Y0+hd,rd=Y1-hd;face([[X1,Y0,zb],[X1,Y1,zb],[xm,rd,zt],[xm,rc,zt]]);face([[X0,Y1,zb],[X0,Y0,zb],[xm,rc,zt],[xm,rd,zt]]);face([[X0,Y0,zb],[X1,Y0,zb],[xm,rc,zt]]);face([[X1,Y1,zb],[X0,Y1,zb],[xm,rd,zt]]);}}
  function tiers(th,inset,most){for(var i=0;i<most;i++){var a0=x0+i*inset,a1=x1-i*inset,b0=y0+i*inset,b1=y1-i*inset;if(a1-a0<.3||b1-b0<.3)break;box(e,a0,b0,zb+i*th,a1,b1,zb+(i+1)*th,m);}}
  if(q.t===0)hip(x0,y0,x1,y1,Math.tan(27*Math.PI/180),1.0);
  else if(q.t===1){var alongX=x1-x0>=y1-y0,tn=Math.tan(18*Math.PI/180),h=Math.min((alongX?y1-y0:x1-x0)*tn,.9),zt=zb+h;
   /* the slope runs across the short way; lo: which side is low */
   if(alongX){var yl=q.lo?y1:y0,yh=q.lo?y0:y1;face([[x0,yl,zb],[x1,yl,zb],[x1,yh,zt],[x0,yh,zt]]);face([[x0,yh,zb],[x1,yh,zb],[x1,yh,zt],[x0,yh,zt]]);face([[x0,yl,zb],[x0,yh,zb],[x0,yh,zt]]);face([[x1,yl,zb],[x1,yh,zb],[x1,yh,zt]]);}
   else{var xl=q.lo?x1:x0,xh=q.lo?x0:x1;face([[xl,y0,zb],[xl,y1,zb],[xh,y1,zt],[xh,y0,zt]]);face([[xh,y0,zb],[xh,y1,zb],[xh,y1,zt],[xh,y0,zt]]);face([[xl,y0,zb],[xh,y0,zb],[xh,y0,zt]]);face([[xl,y1,zb],[xh,y1,zb],[xh,y1,zt]]);}}
  else if(q.t===2)tiers(.14,.16,3);
  else tiers(.36,.14,3);}
 hall.forEach(function(h){
  if(FLT.has(h.r.id))return;
  var x=h.x,y=h.y,z=h.z,m=h.m,r=h.r;
  function P(i,j){return hallP(m,i,j);}
  function nbFloor(i){var d=DIR4[i],nh=hall.get(ck(x+d[0],y+d[1],z));if(nh)return !!(nh.m&(1<<((i+2)%4)));return slab.has(ck(x+d[0],y+d[1],z));}
  var nf=[nbFloor(0),nbFloor(1),nbFloor(2),nbFloor(3)];
  function ex(i,j){if(i>=0&&i<=2&&j>=0&&j<=2)return P(i,j);if(j===1&&i===3)return P(2,1)&&nf[0];if(j===1&&i===-1)return P(0,1)&&nf[2];if(i===1&&j===3)return P(1,2)&&nf[1];if(i===1&&j===-1)return P(1,0)&&nf[3];return false;}
  var ef=E(x,y,z,0),T0=z-T,meta={r:r.id,o:[x,y,z]};
  /* a cut in a straight piece of hallway: its floor is one strip with the opening in it (to the inner faces of the walls), and the four cut faces of the slab */
  var hcq=CUT.get(x+','+y+','+z),hcut=false;
  if(hcq&&hcq.ux!=null){var hcx=!!hcq.ux;if(hcx?(P(0,1)&&P(2,1)&&!P(1,0)&&!P(1,2)):(P(1,0)&&P(1,2)&&!P(0,1)&&!P(2,1))){hcut=true;
    var hca=hcq.ha||.42,hcb=Math.min(hcq.hw||HW,HW),q0=hcx?[x,y+XS[1],x+1,y+XS[2]]:[x+XS[1],y,x+XS[2],y+1],hr=hcx?[x+.5-hca,y+.5-hcb,x+.5+hca,y+.5+hcb]:[x+.5-hcb,y+.5-hca,x+.5+hcb,y+.5+hca],hed=hcx?[1,0,1,0]:[0,1,0,1],hrm={r:r.id},
     hrg=function(zz){return[[[hr[0],hr[1],zz],[hr[2],hr[1],zz],[hr[2],hr[3],zz],[hr[0],hr[3],zz]]];};
    F(ef,[[q0[0],q0[1],z],[q0[2],q0[1],z],[q0[2],q0[3],z],[q0[0],q0[3],z]],[0,0,1],null,meta,hed,hrg(z));
    if(z>0)F(ef,[[q0[0],q0[1],T0],[q0[2],q0[1],T0],[q0[2],q0[3],T0],[q0[0],q0[3],T0]],[0,0,-1],null,meta,hed,hrg(T0));
    F(ef,[[hr[0],hr[3],T0],[hr[0],hr[1],T0],[hr[0],hr[1],z],[hr[0],hr[3],z]],[1,0,0],null,hrm);F(ef,[[hr[2],hr[1],T0],[hr[2],hr[3],T0],[hr[2],hr[3],z],[hr[2],hr[1],z]],[-1,0,0],null,hrm);
    F(ef,[[hr[0],hr[1],T0],[hr[2],hr[1],T0],[hr[2],hr[1],z],[hr[0],hr[1],z]],[0,1,0],null,hrm);F(ef,[[hr[2],hr[3],T0],[hr[0],hr[3],T0],[hr[0],hr[3],z],[hr[2],hr[3],z]],[0,-1,0],null,hrm);}}
  for(var j=0;j<3;j++)for(var i=0;i<3;i++){
   if(!P(i,j))continue;
   var X0=x+XS[i],X1=x+XS[i+1],Y0=y+XS[j],Y1=y+XS[j+1],sS=!ex(i,j-1),sE=!ex(i+1,j),sN=!ex(i,j+1),sW=!ex(i-1,j);
   if(!hcut){F(ef,[[X0,Y0,z],[X1,Y0,z],[X1,Y1,z],[X0,Y1,z]],[0,0,1],null,meta,[sS,sE,sN,sW]);
   if(z>0)F(ef,[[X0,Y0,T0],[X1,Y0,T0],[X1,Y1,T0],[X0,Y1,T0]],[0,0,-1],null,meta,[sS,sE,sN,sW]);}
   if(sS)F(ef,[[X0,Y0,T0],[X1,Y0,T0],[X1,Y0,z],[X0,Y0,z]],[0,-1,0],null,meta,[1,(ex(i+1,j)&&!ex(i+1,j-1))?0:1,1,(ex(i-1,j)&&!ex(i-1,j-1))?0:1]);
   if(sN)F(ef,[[X1,Y1,T0],[X0,Y1,T0],[X0,Y1,z],[X1,Y1,z]],[0,1,0],null,meta,[1,(ex(i-1,j)&&!ex(i-1,j+1))?0:1,1,(ex(i+1,j)&&!ex(i+1,j+1))?0:1]);
   if(sW)F(ef,[[X0,Y1,T0],[X0,Y0,T0],[X0,Y0,z],[X0,Y1,z]],[-1,0,0],null,meta,[1,(ex(i,j-1)&&!ex(i-1,j-1))?0:1,1,(ex(i,j+1)&&!ex(i-1,j+1))?0:1]);
   if(sE)F(ef,[[X1,Y0,T0],[X1,Y1,T0],[X1,Y1,z],[X1,Y0,z]],[1,0,0],null,meta,[1,(ex(i,j+1)&&!ex(i+1,j+1))?0:1,1,(ex(i,j-1)&&!ex(i+1,j-1))?0:1]);
  }
  /* A HALLWAY'S LID (r.hlid, recipe hallroof). A run leaves a hallway's strip open to the sky (roofs, above); here the strip
     is laid again a storey up, on the hallway's own walls: its top, its underside and the sides that meet nothing. A side
     that meets nothing reaches half a wall's thickness further, to the walls' outer faces, as a room's roof does; where a
     room's roof comes to meet it, it stops that much short */
  if(r.hlid&&v.roofs&&v.roofs!==true&&typeof v.roofs.has==='function'&&v.roofs.has(r.id)&&z+1===r.z+r.h&&z+1<=sec&&!occ.has(ck(x,y,z+1))){
   var lz=z+1,lb=lz-T,le=E(x,y,lz,0),lm={r:r.id},
    lhl=function(i){var d=DIR4[i],nh=hall.get(ck(x+d[0],y+d[1],z));return !!nh&&!!(nh.m&(1<<((i+2)%4)))&&!!nh.r.hlid&&v.roofs.has(nh.r.id)&&!FLT.has(nh.r.id)&&nh.r.z+nh.r.h===lz&&!occ.has(ck(x+d[0],y+d[1],lz));},
    lsl=function(i){var d=DIR4[i];return !hall.has(ck(x+d[0],y+d[1],z))&&slab.has(ck(x+d[0],y+d[1],lz));},
    lh=[lhl(0),lhl(1),lhl(2),lhl(3)],ls=[lsl(0),lsl(1),lsl(2),lsl(3)],ln=[lh[0]||ls[0],lh[1]||ls[1],lh[2]||ls[2],lh[3]||ls[3]],
    lx=function(i,j){if(i>=0&&i<=2&&j>=0&&j<=2)return P(i,j);if(j===1&&i===3)return P(2,1)&&ln[0];if(j===1&&i===-1)return P(0,1)&&ln[2];if(i===1&&j===3)return P(1,2)&&ln[1];if(i===1&&j===-1)return P(1,0)&&ln[3];return false;};
   for(var lj=0;lj<3;lj++)for(var li=0;li<3;li++){if(!P(li,lj))continue;
    var a0=x+XS[li],a1=x+XS[li+1],b0=y+XS[lj],b1=y+XS[lj+1],eS=!lx(li,lj-1),eE=!lx(li+1,lj),eN=!lx(li,lj+1),eW=!lx(li-1,lj);
    if(eS)b0-=hT;else if(lj===0&&ls[3])b0+=hT;if(eN)b1+=hT;else if(lj===2&&ls[1])b1-=hT;if(eW)a0-=hT;else if(li===0&&ls[2])a0+=hT;if(eE)a1+=hT;else if(li===2&&ls[0])a1-=hT;
    F(le,[[a0,b0,lz],[a1,b0,lz],[a1,b1,lz],[a0,b1,lz]],[0,0,1],null,lm,[eS,eE,eN,eW]);
    F(le,[[a0,b0,lb],[a1,b0,lb],[a1,b1,lb],[a0,b1,lb]],[0,0,-1],null,lm,[eS,eE,eN,eW]);
    if(eS)F(le,[[a0,b0,lb],[a1,b0,lb],[a1,b0,lz],[a0,b0,lz]],[0,-1,0],null,lm,[1,(lx(li+1,lj)&&!lx(li+1,lj-1))?0:1,1,(lx(li-1,lj)&&!lx(li-1,lj-1))?0:1]);
    if(eN)F(le,[[a1,b1,lb],[a0,b1,lb],[a0,b1,lz],[a1,b1,lz]],[0,1,0],null,lm,[1,(lx(li-1,lj)&&!lx(li-1,lj+1))?0:1,1,(lx(li+1,lj)&&!lx(li+1,lj+1))?0:1]);
    if(eW)F(le,[[a0,b1,lb],[a0,b0,lb],[a0,b0,lz],[a0,b1,lz]],[-1,0,0],null,lm,[1,(lx(li,lj-1)&&!lx(li-1,lj-1))?0:1,1,(lx(li,lj+1)&&!lx(li-1,lj+1))?0:1]);
    if(eE)F(le,[[a1,b0,lb],[a1,b1,lb],[a1,b1,lz],[a1,b0,lz]],[1,0,0],null,lm,[1,(lx(li,lj+1)&&!lx(li+1,lj+1))?0:1,1,(lx(li,lj-1)&&!lx(li+1,lj-1))?0:1]);}}
  var ew=E(x,y,z,1),zFull=z+1-T,flu=[brSide(h,0),brSide(h,1),brSide(h,2),brSide(h,3)];
  function hgt(front){if(z===sec)return[z+.5,5];if(v.cutaway&&front)return[z+.3,5];return[zFull,0];}
  function nOcc(i){var d=DIR4[i],q=occ.get(ck(x+d[0],y+d[1],z));return !!q&&q.z<=sec;}
  /* Is the end of a hallway wall that stops at the edge of the cube shut by what is on the other side? Only by a wall
     standing on that edge (solid, or with a door, which is as wide as the hallway), or by the wall of the next hallway
     cube carrying straight on. A cube that is merely there (an open side, a low wall, a window, a hallway that turns
     away) leaves the end bare, and a wall is a hollow box: without its end face you look into it and through it. */
  function PM(mm,i,j){if(i===1&&j===1)return true;if(j===1)return i===2?!!(mm&1):i===0?!!(mm&4):false;if(i===1)return j===2?!!(mm&2):j===0?!!(mm&8):false;return false;}
  function shut(di,b,top){if(!nOcc(di))return false;var d=DIR4[di],nc=[x+d[0],y+d[1],z],bi=B.get(bkey([x,y,z],nc));
   if(bi)return(bi.s==='full'||bi.s==='door')&&topOf(bi)>=top-1e-6;
   var nh=hall.get(ck(nc[0],nc[1],nc[2]));if(!nh)return false;
   if(di===1||di===3){var jn=di===3?2:0;return PM(nh.m,b-1,jn)!==PM(nh.m,b,jn);}
   var inn=di===2?2:0;return PM(nh.m,inn,b-1)!==PM(nh.m,inn,b);}
  /* ONE PIECE TO A PLACE: a hallway wall shut by a wall standing on the cube's edge stops at that wall's face (it ran on
     into the wall's thickness, its sides in the doorway's jambs and its top and underside in the wall's) */
  function onB(di){var d=DIR4[di];return !!B.get(bkey([x,y,z],[x+d[0],y+d[1],z]));}
  /* A RETURN WALL (hallRet): the hallway wall on the plane ax (b: 1 the low side, 2 the high) turns the corner at the cube's
     edge on side d and runs out to the cube's corner, centred on the edge as any wall there is. u runs along the return,
     w across it. The hallway's own wall stops half a thickness short (its end not drawn), so the corner is this piece's:
     no line where the two meet in one plane. At a corner post (a wall of the next cube arrives there) it stops at the post */
  function retWall(ax,b,d,ht){
   var ya=ax==='X',top=ht[0],bu=ya?x:y,wE=ya?(d===3?y:y+1):(d===2?x:x+1),so=b===1?-1:1,si=(d===3||d===2)?1:-1,ue=bu+(b===1?0:1),uc=bu+XS[b],
    post=!!(ya?postAt(ue,wE,z):postAt(wE,ue,z)),ua=post?ue-so*hT:ue,uin=uc-so*hT,uout=uc+so*hT,wo=wE-si*hT,wi=wE+si*hT,pe=post?0:1;
   function M(u,w){return ya?[u,w]:[w,u];}function N(nu,nw){return ya?[nu,nw,0]:[nw,nu,0];}
   /* an upright face from a to b (u,w), facing n; fa, fb: is the upright edge at a, at b drawn */
   function up(a,b2,n,fa,fb){var A=M(a[0],a[1]),Bq=M(b2[0],b2[1]);if((Bq[1]-A[1])*n[0]-(Bq[0]-A[0])*n[1]<0){var tq=A;A=Bq;Bq=tq;tq=fa;fa=fb;fb=tq;}
    F(ew,[[A[0],A[1],z],[Bq[0],Bq[1],z],[Bq[0],Bq[1],top],[A[0],A[1],top]],n,null,meta,[1,fb,1,fa]);}
   /* a level face over u0..u1, w0..w1; the flags: is the edge at u0, u1, w0, w1 drawn */
   function lv(u0,u1,w0,w1,zz,n,tone,f){var a=Math.min(u0,u1),c=Math.max(u0,u1),lo=Math.min(w0,w1),hi=Math.max(w0,w1),fu0=u0<u1?f[0]:f[1],fu1=u0<u1?f[1]:f[0],fw0=w0<w1?f[2]:f[3],fw1=w0<w1?f[3]:f[2],
     p=[M(a,lo),M(c,lo),M(c,hi),M(a,hi)],ed=[fw0,fu1,fw1,fu0];if(!ya){p=[p[0],p[3],p[2],p[1]];ed=[fu0,fw1,fu1,fw0];}
    F(ew,p.map(function(q){return[q[0],q[1],zz];}),n,tone,meta,ed);}
   up([ua,wo],[uin,wo],N(0,-si),pe,1);up([ua,wi],[uout,wi],N(0,si),pe,1);up([uin,wo],[uin,wi],N(-so,0),1,0);
   if(!post)up([ua,wo],[ua,wi],N(so,0),1,1);
   lv(ua,uout,wo,wi,top,[0,0,1],ht[1],[pe,0,1,1]);lv(uout,uin,wo,wi,top,[0,0,1],ht[1],[0,1,1,0]);lv(ua,uin,wo,wi,z,[0,0,-1],null,[0,0,0,0]);
  }
  for(var b=1;b<=2;b++){
   var hv=hgt(b===1?D[0]>0:D[0]<0),jj=0;
   while(jj<3){if(P(b-1,jj)===P(b,jj)){jj++;continue;}var j0=jj;while(jj<3&&P(b-1,jj)!==P(b,jj))jj++;var j1=jj-1,u0=y+XS[j0],u1=y+XS[j1+1],eA,eB;
    if(j0===j1&&((j0===0&&flu[3])||(j0===2&&flu[1])))continue;/* the arm's short walls to a bridge at the side (brSide) */
    if(j0===0){if(hallRet(h,3)){retWall('X',b,3,hv);u0+=hT;eA=true;}else{eA=shut(3,b,hv[0]);if(eA&&onB(3))u0+=hT;}}else{u0-=hT;eA=false;}if(j1===2){if(hallRet(h,1)){retWall('X',b,1,hv);u1-=hT;eB=true;}else{eB=shut(1,b,hv[0]);if(eB&&onB(1))u1-=hT;}}else{u1+=hT;eB=false;}
    wallRun(ew,'X',x+XS[b],u0,u1,z,hv[0],eA,eB,meta,hv[1]);}
   var hh=hgt(b===1?D[1]>0:D[1]<0),ii=0;
   /* ONE PIECE TO A PLACE: where this run turns a corner inside the cube, the wall along y (above) reaches over the
      corner's square and this one stops at its face, joined (it reached over the square as well: two tops, two
      undersides, and each one's end face lying in the other's side). xOwn: a wall along y on line bb, as tall, runs
      through the corner at this line */
   var xSeg=function(bb,jj){if(P(bb-1,jj)===P(bb,jj))return false;if(jj!==1&&P(bb-1,1)===P(bb,1)&&((jj===0&&flu[3])||(jj===2&&flu[1])))return false;return true;},
    xOwn=function(bb){return Math.abs(hgt(bb===1?D[0]>0:D[0]<0)[0]-hh[0])<1e-6&&(xSeg(bb,b-1)||xSeg(bb,b));};
   while(ii<3){if(P(ii,b-1)===P(ii,b)){ii++;continue;}var i0=ii;while(ii<3&&P(ii,b-1)!==P(ii,b))ii++;var i1=ii-1,v0=x+XS[i0],v1=x+XS[i1+1],fA,fB;
    if(i0===i1&&((i0===0&&flu[2])||(i0===2&&flu[0])))continue;
    if(i0===0){if(hallRet(h,2)){retWall('Y',b,2,hh);v0+=hT;fA=true;}else{fA=shut(2,b,hh[0]);if(fA&&onB(2))v0+=hT;}}else if(xOwn(i0)){v0+=hT;fA=true;}else{v0-=hT;fA=false;}if(i1===2){if(hallRet(h,0)){retWall('Y',b,0,hh);v1-=hT;fB=true;}else{fB=shut(0,b,hh[0]);if(fB&&onB(0))v1-=hT;}}else if(xOwn(i1+1)){v1-=hT;fB=true;}else{v1+=hT;fB=false;}
    wallRun(ew,'Y',y+XS[b],v0,v1,z,hh[0],fA,fB,meta,hh[1]);}
  }
 });
 /* --- stairs --- */
 /* A TURN AT A LANDING (stairTurn, STAIR_DOG; owner, 2026-11-22). Run 1 across the cube before the flight's own (E),
    the landing in E's back corner against the hugged side, run 2 up the hugged side into the flight's own cube (T).
    SOLID SIDES: the flight is solid down to the floor (no soffit, nothing to walk under), and each side of it with no
    wall of the room along it is one wall with it, PT thick and PH over the line of the treads, from the floor up:
      - on the room's side, run 1's wall and run 2's meet in an L round the inside corner of the turn, under a level cap
        PT square over the landing's corner (a newel), from which run 1's wall falls to the foot and run 2's rises
      - on the back and the hugged side (where no wall of the room stands there) they meet the same way round the
        landing's outer corner, level over the landing
      - run 2's walls stop at the underside of the floor above and a tread short of the top (three with a wall facing
        the top), as a long flight's do; the floor's own edge carries the inner plane up, and at the floor above the
        wall round the well stands on it, its arms along run 2's sides and a wall across the low end, over the landing
      - where a wall of the room does stand along a side, the flight shows its own side there, from the floor
    Each face is drawn with the cube it is in (cut at the line between E and T, the cut's edges not drawn); where a
    face of the flight lies in one plane with a face of a wall beside it (the first riser and the walls' ends, run 2's
    first riser and run 1's wall), the edge between them is not drawn, so no line runs across a flat face */
 function doglegBuild(L){
  var D=STAIR_DOG,V=stairDogV(L),n=16,k1=D.k1,z0=L.z,RB=stairSpan(L,AR).rb,U0=D.u0,U1=D.u1,H0=D.h0,H1=D.h1,HF=D.hf,
   g1=(HF-H1)/(k1-1),g2=(RB-U1)/(n-k1),zL=z0+k1/n,PT=.044,PH=.2,zN=zL+PH,UN=U1+PT,HN=H1+PT,UB=U0-PT,HG=H0-PT,
   meta={r:L.a,r2:L.b},pm={r:L.a,r2:L.b,low:1},dm={r:L.a,r2:L.b,det:1},ax=(L.dir|0)<2,sg=(L.dir|0)%2===0?1:-1,
   nU=ax?[sg,0,0]:[0,sg,0],nH=ax?[0,L.side?-1:1,0]:[L.side?-1:1,0,0],mU=[-nU[0],-nU[1],0],mH=[-nH[0],-nH[1],0],
   dU=[nU[0],nU[1]],dH=[nH[0],nH[1]],xq=stairExt(L),CU=[{x:xq[0],y:xq[1],a:-1,b:0},{x:L.x,y:L.y,a:0,b:1}],upOn=L.z+1<=sec&&(v.only==null||v.only===L.z+1);
  function wl(c,d,z){var bi=B.get(bkey([c.x,c.y,z],[c.x+d[0],c.y+d[1],z]));return !!bi&&(bi.s==='full'||bi.s==='window'||bi.s==='half');}
  CU.forEach(function(c){c.e=E(c.x,c.y,z0,2);c.zs=slab.has(ck(c.x,c.y,z0+1))?z0+1-T:null;c.hug=wl(c,[-dH[0],-dH[1]],z0);});
  var cE=CU[0],cT=CU[1],PB=!wl(cE,[-dU[0],-dU[1]],z0)/* a wall of its own on E's back */,topW=wl(cT,dU,z0+1),UE=U1+(n-k1-(topW?3:1))*g2;
  function cu(u){return u<0?cE:cT;}
  function zr(u){if(u<U1)return zL;var j=Math.min(n-1,k1+Math.floor((u-U1)/g2));return z0+(j+1)/n;}/* the top of the flight along run 2 (the landing before it) */
  function t1(h){return zN-Math.max(0,h-HN)/(n*g1);}function t2(u){return zN+Math.max(0,u-UN)/(n*g2);}/* the walls' tops */
  function uTop(cap){if(cap==null)return 1e9;for(var j=k1;j<n;j++)if(z0+(j+1)/n>cap-1e-9)return U1+(j-k1)*g2;return 1e9;}/* where the treads pass the floor above's underside */
  function upN(A,Bq,Dq){var nt=vnorm(vcross(vsub(Bq,A),vsub(Dq,A)));return nt[2]<0?vneg(nt):nt;}
  /* a face, its corners given in two coordinates: on the plane u=c ([h,z]), h=c ([u,z]) or z=c ([u,h]). A corner
     that repeats the next is dropped with the edge between them */
  function face(e,pl,c,p,f,nrm,tone,m){var q=[],g=[],N=p.length;for(var i=0;i<N;i++){var a=p[i],b=p[(i+1)%N];if(Math.abs(a[0]-b[0])<1e-9&&Math.abs(a[1]-b[1])<1e-9)continue;q.push(a);g.push(f?f[i]:1);}
   if(q.length<3)return;F(e,q.map(function(r){return pl==='u'?V(c,r[0],r[1]):pl==='h'?V(r[0],c,r[1]):V(r[0],r[1],c);}),nrm,tone,m,g);}
  function ones(p){return p.map(function(){return 1;});}
  /* the flight's top seen from the side: along run 2 (the landing before it) from ub back to ua, no higher than cap;
     along run 1 (the landing after it) from the foot back to ha */
  function prof2(ua,ub,cap){var p=[],cz=function(z){return cap!=null?Math.min(z,cap):z;};p.push([ub,cz(zr(ub-1e-7))]);
   for(var j=n-1;j>=k1;j--){var uj=U1+(j-k1)*g2;if(uj>ua+1e-7&&uj<ub-1e-7){p.push([uj,cz(z0+(j+1)/n)]);p.push([uj,cz(z0+j/n)]);}}
   p.push([ua,cz(zr(ua+1e-7))]);return p;}
  function prof1(ha){var p=[[HF,z0+1/n]];for(var i=1;i<k1;i++){var hi=HF-i*g1;p.push([hi,z0+i/n]);p.push([hi,z0+(i+1)/n]);}if(ha<H1-1e-9)p.push([ha,zL]);return p;}
  /* a wall's top along run 2, from ua to ub: level over the landing, then rising, no higher than cap */
  function tops(ua,ub,cap){var uk=cap!=null?UN+(cap-zN)*n*g2:1e9,us=[ua];[UN,uk].forEach(function(b){if(b>ua+1e-7&&b<ub-1e-7)us.push(b);});us.push(ub);us.sort(function(a,b){return a-b;});
   return us.map(function(u){var z=t2(u);return[u,cap!=null?Math.min(z,cap):z];});}
  /* treads, risers and the landing; NOSINGS (STAIRX.nosing) as a long flight's */
  var NOS=STAIRX&&+STAIRX.nosing>0?+STAIRX.nosing:0;
  function lipU(e,u0,zt){var a=H0+.002,b=H1-.002,ua=u0-NOS,zb=zt-.025;
   F(e,[V(ua,a,zt),V(u0,a,zt),V(u0,b,zt),V(ua,b,zt)],[0,0,1],2,dm);F(e,[V(ua,a,zb),V(ua,b,zb),V(ua,b,zt),V(ua,a,zt)],mU,3,dm);
   F(e,[V(ua,a,zb),V(u0,a,zb),V(u0,b,zb),V(ua,b,zb)],[0,0,-1],null,dm,[0,0,0,0]);F(e,[V(ua,a,zb),V(ua,a,zt),V(u0,a,zt),V(u0,a,zb)],mH,null,dm);F(e,[V(u0,b,zb),V(u0,b,zt),V(ua,b,zt),V(ua,b,zb)],nH,null,dm);}
  function lipH(e,h0,zt){var a=U0+.002,b=U1-.002,hb=h0+NOS,zb=zt-.025;
   F(e,[V(a,h0,zt),V(b,h0,zt),V(b,hb,zt),V(a,hb,zt)],[0,0,1],2,dm);F(e,[V(a,hb,zb),V(b,hb,zb),V(b,hb,zt),V(a,hb,zt)],nH,3,dm);
   F(e,[V(a,h0,zb),V(b,h0,zb),V(b,hb,zb),V(a,hb,zb)],[0,0,-1],null,dm,[0,0,0,0]);F(e,[V(a,h0,zb),V(a,hb,zb),V(a,hb,zt),V(a,h0,zt)],mU,null,dm);F(e,[V(b,hb,zb),V(b,h0,zb),V(b,h0,zt),V(b,hb,zt)],nU,null,dm);}
  for(var i=0;i<k1;i++){var hi=HF-i*g1,zb=z0+i/n,zt=z0+(i+1)/n;
   F(cE.e,[V(U0,hi,zb),V(U1,hi,zb),V(U1,hi,zt),V(U0,hi,zt)],nH,3,meta,[1,i===0?0:1,1,i===0&&PB?0:1]);
   if(i<k1-1)F(cE.e,[V(U0,hi-g1,zt),V(U1,hi-g1,zt),V(U1,hi,zt),V(U0,hi,zt)],[0,0,1],2,meta);
   if(NOS)lipH(cE.e,hi,zt);}
  F(cE.e,[V(U0,H0,zL),V(U1,H0,zL),V(U1,H1,zL),V(U0,H1,zL)],[0,0,1],2,meta);/* the landing */
  for(var j=k1;j<n;j++){var uj=U1+(j-k1)*g2,zb2=z0+j/n,zt2=z0+(j+1)/n,ej=cu(uj+g2/2).e;
   F(ej,[V(uj,H0,zb2),V(uj,H1,zb2),V(uj,H1,zt2),V(uj,H0,zt2)],mU,3,meta,[1,j===k1?0:1,1,1]);
   F(ej,[V(uj,H0,zt2),V(uj+g2,H0,zt2),V(uj+g2,H1,zt2),V(uj,H1,zt2)],[0,0,1],2,meta);
   if(NOS)lipU(ej,uj,zt2);}
  face(cT.e,'u',RB,[[H0,z0],[H1,z0],[H1,cT.zs!=null?cT.zs:z0+1],[H0,cT.zs!=null?cT.zs:z0+1]],null,nU,null,meta);/* its top end, under the floor above */
  /* the flight's own sides: at the back and the hugged side where a wall of the room stands there, and beside run 2's
     last treads, past its walls */
  if(!PB){var pb=[[H0,z0],[HF,z0]].concat(prof1(H0)),fb=ones(pb);if(!cE.hug)fb[pb.length-1]=0;face(cE.e,'u',U0,pb,fb,mU,4,meta);}
  CU.forEach(function(c){[[H0,mH,c.hug?U0:UE],[H1,nH,UE]].forEach(function(S){var ua=Math.max(S[2],c.a),ub=Math.min(RB,c.b);if(ub<=ua+1e-7)return;
   var p=[[ua,z0],[ub,z0]].concat(prof2(ua,ub,c.zs)),f=ones(p);if(ub===c.b)f[1]=0;if(ua===c.a||(ua===U0&&PB))f[p.length-1]=0;face(c.e,'h',S[0],p,f,S[1],4,meta);});});
  /* RUN 1'S WALL on the room's side, with the newel */
  var tF=t1(HF),pi=[[H1,z0+(k1-1)/n],[H1,zL],[H1,zL+1/n],[H1,zN],[HN,zN],[HF,tF]].concat(prof1(H1).slice(0,-2)),fi=ones(pi);fi[1]=0;
  face(cE.e,'u',U1,pi,fi,mU,null,pm);
  face(cE.e,'u',UN,[[HN,z0],[HF,z0],[HF,tF],[HN,zN]],null,nU,null,pm);
  (function(){var A=V(U1,HN,zN),Bq=V(UN,HN,zN),Dq=V(U1,HF,tF);F(cE.e,[A,Bq,V(UN,HF,tF),Dq],upN(A,Bq,Dq),null,pm);})();
  face(cE.e,'h',HF,[[U1,z0],[UN,z0],[UN,tF],[U1,tF],[U1,z0+1/n]],[1,1,1,1,0],nH,null,pm);
  face(cE.e,'z',zN,[[U1,H1],[UN,H1],[UN,HN],[U1,HN]],null,[0,0,1],null,pm);
  /* RUN 2'S WALLS, on the room's side (inner plane H1) and on the hugged side where no wall of the room stands (H0) */
  [{w:H1,o:HN,nI:mH,nO:nH,a0:U1,o0:UN},{w:H0,o:HG,nI:nH,nO:mH,a0:U0,o0:PB?UB:U0,hug:1}].forEach(function(S){CU.forEach(function(c){
   if(S.hug&&c.hug)return;var zc=c.zs,ua=Math.max(S.a0,c.a),ub=Math.min(UE,c.b),uo=Math.max(S.o0,c.a);if(ub<=ua+1e-7)return;var cutA=ua===c.a,cutB=ub===c.b,st=ua===S.a0;
   /* inside: from the treads (the landing) up, as far as the treads stay under the floor above */
   var ubi=Math.min(ub,uTop(zc));if(ubi>ua+1e-7){var tp=tops(ua,ubi,zc),pr=prof2(ua,ubi,zc),p=[[ua,pr[pr.length-1][1]]].concat(tp,pr.slice(0,-1)),f=ones(p);if(cutA)f[0]=0;if(cutB&&ubi===ub)f[tp.length]=0;face(c.e,'h',S.w,p,f,S.nI,null,pm);}
   /* outside: from the floor */
   if(ub>uo+1e-7){var po=[[uo,z0],[ub,z0]].concat(tops(uo,ub,zc).reverse()),fo=ones(po);if(cutB)fo[1]=0;if(uo===c.a)fo[po.length-1]=0;face(c.e,'h',S.o,po,fo,S.nO,null,pm);}
   /* the top: level (the hugged side's, over the landing), then sloping to where it meets the floor above; with that floor not drawn, the flat under it too */
   var uk=zc!=null?UN+(zc-zN)*n*g2:1e9,lo=Math.min(S.w,S.o),hi2=Math.max(S.w,S.o),uf=Math.min(ub,UN),us=Math.max(ua,UN),ut=Math.min(ub,uk);
   if(S.hug&&uf>ua+1e-7)face(c.e,'z',zN,[[ua,lo],[uf,lo],[uf,hi2],[ua,hi2]],[1,uf===ub&&cutB?0:1,1,(st&&PB)||cutA?0:1],[0,0,1],null,pm);
   if(ut>us+1e-7){var A=V(us,lo,t2(us)),Bq=V(ut,lo,t2(ut)),Dq=V(us,hi2,t2(us));F(c.e,[A,Bq,V(ut,hi2,t2(ut)),Dq],upN(A,Bq,Dq),null,pm,[1,ut===ub&&cutB?0:1,1,us===c.a?0:1]);}
   if(!upOn&&zc!=null&&ub>Math.max(ua,uk)+1e-7)face(c.e,'z',zc,[[Math.max(ua,uk),lo],[ub,lo],[ub,hi2],[Math.max(ua,uk),hi2]],[1,cutB?0:1,1,0],[0,0,1],null,pm);
   /* its ends: a tread short of the top; the hugged side's at the back, where E's back has a wall of the room */
   if(ub===UE){var zu=zc!=null?Math.min(t2(UE),zc):t2(UE);face(c.e,'u',UE,[[lo,z0],[hi2,z0],[hi2,zu],[lo,zu]],null,nU,null,pm);}
   if(S.hug&&st&&!PB)face(c.e,'u',U0,[[HG,z0],[H0,z0],[H0,zL],[H0,zN],[HG,zN]],[1,0,1,1,1],mU,null,pm);});});
  /* THE WALL ON THE BACK, where E's back has no wall of the room: level over the landing, falling with run 1 to its foot */
  if(PB){var hb0=cE.hug?H0:HG,pbi=prof1(H0).reverse().concat([[HF,tF],[HN,zN],[H0,zN]]);
   face(cE.e,'u',U0,pbi,null,nU,null,pm);
   face(cE.e,'u',UB,[[hb0,z0],[HF,z0],[HF,tF],[HN,zN],[hb0,zN]],null,mU,null,pm);
   (function(){var A=V(UB,HN,zN),Bq=V(U0,HN,zN),Dq=V(UB,HF,tF);F(cE.e,[A,Bq,V(U0,HF,tF),Dq],upN(A,Bq,Dq),null,pm);})();
   face(cE.e,'z',zN,[[UB,hb0],[U0,hb0],[U0,H0],[U0,HN],[UB,HN]],[1,cE.hug?1:0,1,1,1],[0,0,1],null,pm);
   face(cE.e,'h',HF,[[UB,z0],[U0,z0],[U0,z0+1/n],[U0,tF],[UB,tF]],[1,0,1,1,1],nH,null,pm);
   if(cE.hug)face(cE.e,'h',H0,[[UB,z0],[U0,z0],[U0,zL],[U0,zN],[UB,zN]],[1,0,1,1,1],mH,null,pm);}
  /* THE WALL ROUND THE WELL, at the floor above (as a long flight's): its arms along run 2's sides from the well's low
     edge (wa, over the landing) to a tread short of the top, a corner block at each arm and a span between them */
  if(upOn){var zf=z0+1,zg=zf+PH,uW=D.wa-.007,hu=[-dH[0],-dH[1]];
   CU.forEach(function(c){c.eu=E(c.x,c.y,z0+1,2);c.hugU=wl(c,hu,z0+1);});
   var wp=function(e,u0,u1,h0,h1,sd){
    F(e,[V(u0,h0,zg),V(u1,h0,zg),V(u1,h1,zg),V(u0,h1,zg)],[0,0,1],null,pm,[sd[2]?1:0,sd[1]?1:0,sd[3]?1:0,sd[0]?1:0]);
    if(sd[0])F(e,[V(u0,h0,zf),V(u0,h1,zf),V(u0,h1,zg),V(u0,h0,zg)],mU,null,pm,[1,sd[0][1],1,sd[0][0]]);
    if(sd[1])F(e,[V(u1,h0,zf),V(u1,h1,zf),V(u1,h1,zg),V(u1,h0,zg)],nU,null,pm,[1,sd[1][1],1,sd[1][0]]);
    if(sd[2])F(e,[V(u0,h0,zf),V(u1,h0,zf),V(u1,h0,zg),V(u0,h0,zg)],mH,null,pm,[1,sd[2][1],1,sd[2][0]]);
    if(sd[3])F(e,[V(u0,h1,zf),V(u1,h1,zf),V(u1,h1,zg),V(u0,h1,zg)],nH,null,pm,[1,sd[3][1],1,sd[3][0]]);};
   [{h0:H1,h1:HN},{h0:HG,h1:H0,hug:1}].forEach(function(S){CU.forEach(function(c){if(S.hug&&c.hugU)return;var a=Math.max(uW,c.a),b=Math.min(UE,c.b);if(b<=a+1e-7)return;
    var eF=b===UE?[1,1]:null,lf=[0,eF?1:0];wp(c.eu,a,b,S.h0,S.h1,[null,eF,lf,lf]);});});
   var hugA=!cE.hugU;
   wp(cE.eu,uW-PT,uW,H1,HN,[[0,1],null,null,[1,0]]);
   if(hugA)wp(cE.eu,uW-PT,uW,HG,H0,[[1,0],null,[1,0],null]);
   wp(cE.eu,uW-PT,uW,hugA?H0:hT,H1,[[0,0],[hugA?1:0,1],null,null]);}
 }
 stairsAt.forEach(function(L){
  if(L.z>sec||(v.only!=null&&L.z!==v.only))return;
  if(stairTurn(L)){doglegBuild(L);return;}/* A TURN AT A LANDING: its own builder, above */
  var I=stairInfo(L),SP=stairSpan(L,AR),n=SP.n,z0=L.z,meta={r:L.a,r2:L.b},wd=.15;/* wd = depth of the flight under the treads */
  var RA=SP.ra,RB=SP.rb,RL=RB-RA,ks=.67/RL;/* the flight runs from RA to a top landing at RB; ks keeps post sizes the same on a long flight */
  var W=function(u,w,z){u=RA+u*RL;var a=I.sg>0?u:1-u;return I.ax==='x'?[L.x+a,L.y+w,z]:[L.x+w,L.y+a,z];};
  var runN=I.ax==='x'?[I.sg,0,0]:[0,I.sg,0],crN=I.ax==='x'?[0,1,0]:[1,0,0];
  /* a long flight starts in the cube before its own. It is built in two parts, split at the riser nearest the line
     between the two cubes, so each part is drawn with its own cube and nothing paints over it */
  var xq=stairExt(L),jc=L.long?Math.max(1,Math.min(n-1,Math.round(-RA/RL*n))):0;
  var segs=L.long?[{ja:0,jb:jc,x:xq[0],y:xq[1]},{ja:jc,jb:n,x:L.x,y:L.y}]:[{ja:0,jb:n,x:L.x,y:L.y}],UPF=false;
  segs.forEach(function(q){q.e=E(q.x,q.y,L.z,2);q.ua=q.ja/n;q.ub=q.jb/n;});
  /* RAMP: about one long flight in four of a building with arch.ramp is a plain incline, the rest are stepped (it was half
     until 2026-11-14; the owner asked for stairs back). Since 2026-11-18 a ramp is always a long flight, at its own
     gentler span (stairSpan, RAMPS), and its incline is a floor (det 2): the sphere and the keys sank to the treads
     under it and were lost in it */
  var RAMP=!!SP.ramp,CHSG=RAMP&&L.chute?++SGN:0;/* CHSG: THE CHUTE'S CHANNEL, the incline and its two rounds one smooth group, so no line runs where they meet */
  function segAt(u){return segs.length>1&&u>=segs[0].ub?segs[1]:segs[0];}
  /* NOSINGS (STAIRX.nosing): each tread's front stands out over the riser under it, a lip .025 deep, its top one plane
     with the tread's, its ends a hair in from the flight's sides; decoration, so the treads the walker stands on are as before */
  var NOS=!RAMP&&STAIRX&&+STAIRX.nosing>0?STAIRX.nosing/RL:0;
  function nosing(e,u0,top){var ua=u0-NOS,zb=top-.025,a=I.w0+.002,b=I.w1-.002,dm={r:meta.r,r2:meta.r2,det:1};
   F(e,[W(ua,a,top),W(u0,a,top),W(u0,b,top),W(ua,b,top)],[0,0,1],2,dm);F(e,[W(ua,a,zb),W(ua,b,zb),W(ua,b,top),W(ua,a,top)],[-runN[0],-runN[1],0],3,dm);
   F(e,[W(ua,a,zb),W(u0,a,zb),W(u0,b,zb),W(ua,b,zb)],[0,0,-1],null,dm,[0,0,0,0]);
   F(e,[W(ua,a,zb),W(ua,a,top),W(u0,a,top),W(u0,a,zb)],[-crN[0],-crN[1],0],null,dm);F(e,[W(u0,b,zb),W(u0,b,top),W(ua,b,top),W(ua,b,zb)],crN,null,dm);}
  function bot(u){return Math.max(z0,z0+u-wd);}
  var sn0=vnorm(vcross(vsub(W(1,I.w0,z0+1-wd),W(wd,I.w0,z0)),vsub(W(wd,I.w1,z0),W(wd,I.w0,z0))));if(sn0[2]>0)sn0=vneg(sn0);
  /* PARAPETS, ONE WALL WITH THE FLIGHT AND THE FLOORS (owner, 2026-11-19: "the railing isn't connected to floors right.
     figure out the math on that", with a picture of the low wall round a well: an upright line across each long side
     where the well crosses from one cube into the next). It follows RAMP PARAPETS and STAIR PARAPETS of 2026-11-18, which
     put a solid low wall where the handrail on posts and the guard rail round the well had been (those are gone from here).
     What was wrong, measured: the wall round the well was a box a cube, each with its own ends and a gap of .0002
     between them (the lines in the picture), and boxes laid over each other at the corners; the wall up the flight hung
     .007 off the flight's side with its foot in the air, was thinner than the wall round the well (.03 against .04) and
     went up through the floor above into it; and none of it stopped the walker, who is only stopped by a plain wall from
     .32 up (a step) and walked through the wall round the well into it.
     The rule now. A flight has two sides (sides): wi, the plane of its own side, which is also the edge of the well in the
     floor above (the floor's opening is the flight's width), and wo, PT further out. Every parapet face lies in one of
     those two planes:
     - up the flight the wall IS the flight's side: its outer face goes from the soffit (the floor, under the first treads)
       to PH over the line of the treads' inner corners, its inner face from the treads up, its underside carries the
       soffit on in the soffit's plane. The flight has no side face of its own under it (sideFace is left out there)
     - it stops at the underside of the floor above (zc), which stands on it; over that the well's own edge carries the
       plane wi up through the floor, and the wall round the well stands on the floor from that edge out, to PH over it.
       So from inside the well the three are one flat wall, each owning its own part of it
     - a wall is cut where the flight is (at the line between two cubes, so each part is drawn with its own cube) with
       no face at the cut, the same corners on both sides of it, and the cut's edges not drawn; the wall across the low
       end of the well is a corner block at each arm and a span between, for the same reason
     - a side with a wall of the room along it has no parapet in that cube (it used to stand half inside that wall)
     - low:1 makes all of it solid to the walker from the ankle up (makeWalker, the Parapet material), as the guard
       rails were. PT covers the floor's grid line at the half cube, so none runs along the wall's foot */
  /* AN ARCADED SIDE (STAIRX.arcade: how many stepped flights in a hundred, by the flight's place in its building and the
     seed): its parapets stand .34 over the treads, not .2, and the wall up the flight has pointed arches cut through it */
  var ARC=!RAMP&&!!STAIRX&&+STAIRX.arcade>0&&(function(){var o2=s.archO||[0,0],h=2166136261,k2='A:'+(L.x-o2[0])+','+(L.y-o2[1])+','+L.z+','+(L.dir|0)+'#'+(s.seed||'');for(var i2=0;i2<k2.length;i2++){h^=k2.charCodeAt(i2);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h>>>=0;return h%100<STAIRX.arcade;})();
  var openHi=!L.side,PH=ARC?.34:.2,PT=.044,pm={r:meta.r,r2:meta.r2,low:1},upOn=L.z+1<=sec&&(v.only==null||v.only===L.z+1);
  var dLo=I.ax==='x'?[-I.sg,0]:[0,-I.sg],dHug=I.ax==='x'?[0,L.side?1:-1]:[L.side?1:-1,0],segN=segs[segs.length-1];
  var walled=function(q,d,z){var bi=B.get(bkey([q.x,q.y,z],[q.x+d[0],q.y+d[1],z]));return !!bi&&(bi.s==='full'||bi.s==='window'||bi.s==='half');};
  /* where a wall faces an end of the flight you get on or off from the side, so the parapets stop short of that end:
     jr = treads left open at the foot, UE = where they end at the top */
  var jr=(!L.long&&walled(segs[0],dLo,L.z))?4:0,topW=walled(segN,[-dLo[0],-dLo[1]],L.z+1),UE=topW?(n-3)/n:(n-1)/n,jE=Math.round(UE*n);
  var sides=[{wi:openHi?I.w1:I.w0,so:openHi?1:-1,hug:0},{wi:openHi?I.w0:I.w1,so:openHi?-1:1,hug:1}];
  sides.forEach(function(S){S.wo=S.wi+S.so*PT;S.nO=[S.so*crN[0],S.so*crN[1],0];S.nI=[-S.so*crN[0],-S.so*crN[1],0];
   /* lo: the sloping wall's piece in each part of the flight, treads ja to jb (null: none) */
   S.lo=segs.map(function(q){if(S.hug&&walled(q,dHug,L.z))return null;var a=Math.max(q.ja,jr),b=Math.min(q.jb,jE);return b>a?{ja:a,jb:b}:null;});});
  /* the flight's own side from tread ja to jb: treads on top, a sloping soffit underneath, so the flight reads as a flight and not a block */
  function sideFace(e,w,nrm,ja,jb){var ua=ja/n,ub=jb/n,p=[[ua,bot(ua)]];if(ua<wd&&ub>wd)p.push([wd,z0]);p.push([ub,bot(ub)]);var cut=p.length-1;p.push([ub,z0+jb/n]);
   if(RAMP){if(ua>1e-6)p.push([ua,z0+ua]);}else for(var i=jb-1;i>=ja;i--){p.push([i/n,z0+(i+1)/n]);if(i>ja)p.push([i/n,z0+i/n]);}
   F(e,p.map(function(c){return W(c[0],w,c[1]);}),nrm,4,meta,p.map(function(_,k){return(k===cut&&jb<n)||(k===p.length-1&&ja>0)?0:1;}));}
  segs.forEach(function(q,si){var e=q.e,ua=q.ua,ub=q.ub,first=q.ja===0,last=q.jb===n;
   sides.forEach(function(S){var c=S.lo[si];if(!c){sideFace(e,S.wi,S.nO,q.ja,q.jb);return;}if(c.ja>q.ja)sideFace(e,S.wi,S.nO,q.ja,c.ja);if(c.jb<q.jb)sideFace(e,S.wi,S.nO,c.jb,q.jb);});
   if(RAMP){var rn=vnorm(vcross(vsub(W(ub,I.w0,z0+ub),W(ua,I.w0,z0+ua)),vsub(W(ua,I.w1,z0+ua),W(ua,I.w0,z0+ua))));if(rn[2]<0)rn=vneg(rn);
    F(e,[W(ua,I.w0,z0+ua),W(ub,I.w0,z0+ub),W(ub,I.w1,z0+ub),W(ua,I.w1,z0+ua)],rn,2,{r:L.a,r2:L.b,det:2,sg:CHSG},[first?1:0,1,last?1:0,1]);/* det 2: floor to the walker and the sphere (normal .88 up at 28 degrees) */
    /* under the incline, unseen, the flight still has its treads (each a step lower, so none shows through): they are the
       floor the walker lands on when it drops onto the flight. Without them it fell inside the flight and could not leave */
    for(var rj=q.ja;rj<q.jb;rj++)F(e,[W(rj/n,I.w0,z0+rj/n),W((rj+1)/n,I.w0,z0+rj/n),W((rj+1)/n,I.w1,z0+rj/n),W(rj/n,I.w1,z0+rj/n)],[0,0,1],2,meta,[0,0,0,0]);}
   else for(var j=q.ja;j<q.jb;j++){var top=z0+(j+1)/n,u0=j/n,u1=(j+1)/n;
    F(e,[W(u0,I.w0,top),W(u1,I.w0,top),W(u1,I.w1,top),W(u0,I.w1,top)],[0,0,1],2,meta);
    F(e,[W(u0,I.w0,z0+j/n),W(u0,I.w1,z0+j/n),W(u0,I.w1,top),W(u0,I.w0,top)],[-runN[0],-runN[1],0],3,meta);if(NOS)nosing(e,u0,top);}
   if(last)F(e,[W(1,I.w0,z0+1-wd),W(1,I.w1,z0+1-wd),W(1,I.w1,z0+1),W(1,I.w0,z0+1)],runN,null,meta);
   /* the soffit, cut where a parapet starts or stops beside it: along a parapet its edge is not drawn (the parapet's underside carries it on) */
   var us=Math.max(ua,wd);if(ub>us+1e-6){var cs=[us];[jr/n,UE].forEach(function(c){if(c>us+1e-6&&c<ub-1e-6)cs.push(c);});cs.push(ub);
    for(var ci=0;ci+1<cs.length;ci++){var ca=cs[ci],cb=cs[ci+1],cov=function(w){var S=sides[0].wi===w?sides[0]:sides[1],c=S.lo[si];return !!c&&ca>=c.ja/n-1e-6&&cb<=c.jb/n+1e-6;};
     F(e,[W(ca,I.w0,bot(ca)),W(cb,I.w0,bot(cb)),W(cb,I.w1,bot(cb)),W(ca,I.w1,bot(ca))],sn0,null,meta,[cov(I.w0)?0:1,cb===ub&&last?1:0,cov(I.w1)?0:1,ci===0&&us<=wd+1e-6?1:0]);}}
  });
  /* THE CHUTE'S CHANNEL (2026-11-20, owner: "make the chute look different from a ramp"): a ramp is a flat incline
     between two upright walls; a chute's floor curves up into both of them (a quarter round of CHR at each side, smooth,
     no lines along it), so its section is a U and it reads as a slide. Detail only (det 1): the walker still stands on the
     flat incline, and the parapets still stop you. The round runs the incline's length, closed at both ends */
  if(RAMP&&L.chute){var CHR=.13,CHN=7;
   sides.forEach(function(S){var sIn=-S.so,sgC=CHSG,cw=S.wi+sIn*CHR,arc=[];for(var a=0;a<=CHN;a++){var ph=a/CHN*Math.PI/2;arc.push([cw-sIn*CHR*Math.cos(ph),CHR-CHR*Math.sin(ph),Math.cos(ph),Math.sin(ph)]);}
    segs.forEach(function(q){var e=q.e,ua=q.ua,ub=q.ub,mC={r:L.a,r2:L.b,det:1,sg:sgC};
     for(var a=0;a<CHN;a++){var A=arc[a],B=arc[a+1],nc=(A[2]+B[2])/2,ns=(A[3]+B[3])/2,nl=Math.hypot(nc,ns)||1,
       nw=[sIn*nc/nl*crN[0],sIn*nc/nl*crN[1],0],nrm=vnorm([nw[0]-runN[0]*ns/nl*.47,nw[1]-runN[1]*ns/nl*.47,ns/nl*.88]);
      F(e,[W(ua,A[0],z0+ua+A[1]),W(ub,A[0],z0+ub+A[1]),W(ub,B[0],z0+ub+B[1]),W(ua,B[0],z0+ua+B[1])],nrm,2,mC,[0,0,0,0]);}
     /* the ends: the piece of the U between the round and the corner it fills */
     [[ua,q.ja===0,-1],[ub,q.jb===n,1]].forEach(function(En){if(!En[1])return;var u=En[0],pts=[W(u,S.wi,z0+u)];arc.forEach(function(p){pts.push(W(u,p[0],z0+u+p[1]));});
      if(En[2]<0)pts.reverse();F(e,pts,[runN[0]*En[2],runN[1]*En[2],0],2,{r:L.a,r2:L.b,det:1},pts.map(function(_,k){return k===0||k===pts.length-1?0:1;}));});});});}
  /* the sloping wall, a piece a part of the flight. st, en: is this piece's low end, its high end, an end of the wall */
  sides.forEach(function(S){S.lo.forEach(function(c,si){if(!c)return;
   var q=segs[si],e=q.e,pv=si>0?S.lo[si-1]:null,nx=si+1<segs.length?S.lo[si+1]:null,st=!(pv&&pv.jb===c.ja),en=!(nx&&nx.ja===c.jb);
   var zc=slab.has(ck(q.x,q.y,L.z+1))?z0+1-T:1e9,uk=zc-z0-PH/* where its top meets the floor above */,tp=function(u){return Math.min(z0+u+PH,zc);};
   var ua=c.ja/n,ub=c.jb/n,ue=Math.min(ub,zc-z0+wd),pts=[],fl=[],add=function(u,z,f){pts.push([u,z]);fl.push(f);};/* add: a corner, and whether the edge from it to the next is drawn */
   if(ue<=ua+1e-6)return;
   /* the arches in this piece: .08 wide every .2 along the run, a pointed head .1 over a sill .02 over the treads' corners,
      only where all of one clears the top by .02 (and below the floor above) */
   var AR2=[];if(ARC){var aw=.04/RL,du=.2/RL,hiU=Math.min(ue,uk)-aw-.02/RL;for(var ak=0;(ak+.5)*du<=1;ak++){var uc=(ak+.5)*du;if(uc-aw<ua+.02/RL||uc>hiU)continue;var zb=z0+uc+aw+1/n+.02;if(zb+.1>z0+uc-aw+PH-.02)continue;
     AR2.push({c:[uc,zb+.05],p:[[uc-aw,zb],[uc+aw,zb],[uc+aw,zb+.06],[uc,zb+.1],[uc-aw,zb+.06]]});}}
   var arH=function(w){return AR2.length?AR2.map(function(a){return a.p.map(function(p){return W(p[0],w,p[1]);});}):null;};
   /* outside: from the soffit (the floor, at the foot) to the top */
   add(ua,bot(ua),1);if(ua<wd&&ue>wd)add(wd,z0,1);add(ue,bot(ue),en&&ue===ub?1:0);if(tp(ue)>bot(ue)+1e-6)add(ue,tp(ue),1);if(uk>ua+1e-6&&uk<ue-1e-6)add(uk,zc,1);add(ua,tp(ua),st?1:0);
   F(e,pts.map(function(p){return W(p[0],S.wo,p[1]);}),S.nO,null,pm,fl,arH(S.wo));
   /* inside: from the treads (the incline) up; where the treads come up past the underside of the floor above, the well's edge is the wall */
   pts=[];fl=[];
   if(RAMP){var ur=Math.min(ub,zc-z0);if(ur>ua+1e-6){add(ua,z0+ua,0);add(ur,z0+ur,en&&ur===ub?1:0);if(tp(ur)>z0+ur+1e-6)add(ur,tp(ur),1);if(uk>ua+1e-6&&uk<ur-1e-6)add(uk,zc,1);add(ua,tp(ua),st?1:0);}}
   else{var jt=c.ja;while(jt<c.jb&&z0+(jt+1)/n<zc-1e-6)jt++;
    if(jt>c.ja){var ut=jt/n;for(var j=c.ja;j<jt;j++){add(j/n,z0+(j+1)/n,0);if(j+1<jt)add((j+1)/n,z0+(j+1)/n,0);}
     add(ut,z0+jt/n,jt===c.jb&&en?1:0);
     if(jt===c.jb&&!en&&z0+(jt+1)/n<tp(ut)-1e-6)add(ut,z0+(jt+1)/n,0);/* at a cut the next piece starts a riser higher: the same corner on both sides */
     add(ut,tp(ut),1);if(uk>ua+1e-6&&uk<ut-1e-6)add(uk,zc,1);add(ua,tp(ua),st?1:0);}}
   if(pts.length>2)F(e,pts.map(function(p){return W(p[0],S.wi,p[1]);}),S.nI,null,pm,fl,arH(S.wi));
   /* each arch's inside through the wall (decoration), and a block on the wall's middle over its height */
   AR2.forEach(function(a){var wm=(S.wi+S.wo)/2,C3=W(a.c[0],wm,a.c[1]),dm={r:meta.r,r2:meta.r2,det:1};for(var q2=0;q2<a.p.length;q2++){var A=a.p[q2],B2=a.p[(q2+1)%a.p.length],M3=W((A[0]+B2[0])/2,wm,(A[1]+B2[1])/2),nv=vnorm(vsub(C3,M3));
     F(e,[W(A[0],S.wi,A[1]),W(B2[0],S.wi,B2[1]),W(B2[0],S.wo,B2[1]),W(A[0],S.wo,A[1])],nv,null,dm,[0,0,0,0]);}
    var p0=W(a.p[0][0],wm,0),p1=W(a.p[1][0],wm,0);els.blocks.push({x0:p0[0],y0:p0[1],x1:p1[0],y1:p1[1],z0:a.p[0][1]-.01,z1:a.p[3][1]+.01});});
   /* its top, as far as the floor above; with no floor above drawn (a cut drawing), the flat of it too */
   var ut2=Math.min(ue,uk);if(ut2>ua+1e-6){var A=W(ua,S.wi,z0+ua+PH),Bq=W(ut2,S.wi,z0+ut2+PH),Cq=W(ut2,S.wo,z0+ut2+PH),Dq=W(ua,S.wo,z0+ua+PH),nt=vnorm(vcross(vsub(Bq,A),vsub(Dq,A)));if(nt[2]<0)nt=vneg(nt);
    F(e,[A,Bq,Cq,Dq],nt,null,pm,[1,en&&ut2===ub?1:0,1,st?1:0]);}
   if(!upOn&&zc<1e8&&ue>Math.max(ua,uk)+1e-6){var uf=Math.max(ua,uk);F(e,[W(uf,S.wi,zc),W(ue,S.wi,zc),W(ue,S.wo,zc),W(uf,S.wo,zc)],[0,0,1],null,pm,[1,en?1:0,1,0]);}
   /* its ends, and its underside in the soffit's plane */
   if(st)F(e,[W(ua,S.wi,bot(ua)),W(ua,S.wo,bot(ua)),W(ua,S.wo,tp(ua)),W(ua,S.wi,tp(ua))],[-runN[0],-runN[1],0],null,pm);
   if(en&&ue===ub&&tp(ub)>bot(ub)+1e-6)F(e,[W(ub,S.wi,bot(ub)),W(ub,S.wo,bot(ub)),W(ub,S.wo,tp(ub)),W(ub,S.wi,tp(ub))],runN,null,pm);
   var ub0=Math.max(ua,wd);if(ue>ub0+1e-6)F(e,[W(ub0,S.wi,bot(ub0)),W(ue,S.wi,bot(ue)),W(ue,S.wo,bot(ue)),W(ub0,S.wo,bot(ub0))],sn0,null,pm,[0,en&&ue===ub?1:0,1,ua<=wd+1e-6||st?1:0]);
  });});
  if(upOn){
   /* the wall round the well belongs to the floor above: drawn with it, so the slab cannot paint over it, and lifted with it when exploded */
   segs.forEach(function(q){q.eu=E(q.x,q.y,L.z+1,2);});
   /* a piece of it: the rectangle u0..u1, w0..w1 seen from above, from the floor to PH over it. sd: its four sides, at
      u0, at u1, at w0, at w1: null where the wall carries on or stands against a wall of the room (no face), or [a,b]:
      is the upright edge drawn at the side's low end, at its high end */
   var zf=z0+1,zg=zf+PH,wellPiece=function(e,u0,u1,w0,w1,sd){
    F(e,[W(u0,w0,zg),W(u1,w0,zg),W(u1,w1,zg),W(u0,w1,zg)],[0,0,1],null,pm,[sd[2]?1:0,sd[1]?1:0,sd[3]?1:0,sd[0]?1:0]);
    if(sd[0])F(e,[W(u0,w0,zf),W(u0,w1,zf),W(u0,w1,zg),W(u0,w0,zg)],[-runN[0],-runN[1],0],null,pm,[1,sd[0][1],1,sd[0][0]]);
    if(sd[1])F(e,[W(u1,w0,zf),W(u1,w1,zf),W(u1,w1,zg),W(u1,w0,zg)],runN,null,pm,[1,sd[1][1],1,sd[1][0]]);
    if(sd[2])F(e,[W(u0,w0,zf),W(u1,w0,zf),W(u1,w0,zg),W(u0,w0,zg)],[-crN[0],-crN[1],0],null,pm,[1,sd[2][1],1,sd[2][0]]);
    if(sd[3])F(e,[W(u0,w1,zf),W(u1,w1,zf),W(u1,w1,zg),W(u0,w1,zg)],crN,null,pm,[1,sd[3][1],1,sd[3][0]]);};
   /* cross: is there a wall across the low end of the well (not where a wall of the room stands there). uEdge: the well's
      low edge (the floor opens .007 before the foot of the flight; a ramp's well starts up from its foot, RAMP_WELL).
      uA: where the arms along the flight start: at the cross wall, at the room's wall (its face), or a thickness before the well */
   var cross=SP.wa!=null||!walled(segs[0],dLo,L.z+1),uEdge=((SP.wa!=null?SP.wa:RA)-.007-RA)/RL,uS=uEdge-PT/RL,uA=cross?uEdge:L.long?uS:(hT-RA)/RL;
   sides.forEach(function(S){
    S.up=segs.map(function(q,si){if(S.hug&&walled(q,dHug,L.z+1))return null;var a=si===0?uA:Math.max(q.ua,uA),b=Math.min(q.ub,UE);return b>a+1e-6?{a:a,b:b}:null;});
    S.armA=S.up.some(function(c){return !!c&&Math.abs(c.a-uA)<1e-9;});
    S.up.forEach(function(c,si){if(!c)return;var pv=si>0?S.up[si-1]:null,nx=si+1<segs.length?S.up[si+1]:null,st=!(pv&&Math.abs(pv.b-c.a)<1e-9),en=!(nx&&Math.abs(nx.a-c.b)<1e-9);
     var sF=st&&!(Math.abs(c.a-uA)<1e-9&&(cross||!L.long))?[1,1]:null,eF=en?[1,1]:null,lf=[sF?1:0,eF?1:0];
     wellPiece(segs[si].eu,c.a,c.b,Math.min(S.wi,S.wo),Math.max(S.wi,S.wo),[sF,eF,lf,lf]);});});
   if(cross){var qe=segAt((uS+uEdge)/2).eu,SO=sides[0],SH=sides[1],loS=SO.wi<SH.wi?SO:SH,hiS=loS===SO?SH:SO,has=function(S){return S.armA;};
    /* a corner block at each arm, and the span between them (to the room's wall where that side has no arm) */
    sides.forEach(function(S){if(!has(S))return;var hi=S.so>0;wellPiece(qe,uS,uEdge,Math.min(S.wi,S.wo),Math.max(S.wi,S.wo),[hi?[0,1]:[1,0],null,hi?null:[1,0],hi?[1,0]:null]);});
    wellPiece(qe,uS,uEdge,has(loS)?loS.wi:hT,has(hiS)?hiS.wi:1-hT,[[0,0],[has(loS)?1:0,has(hiS)?1:0],null,null]);}
  }
 });
 /* --- ladders: two stiles and rungs against a wall, up through a hatch; the stiles carry on above the floor as
    grab rails you step between --- */
 laddersAt.forEach(function(L){
  if(L.spiral){spiralStair(L);return;}
  var lowOn=L.z<=sec&&(v.only==null||v.only===L.z),upOn=L.z+1<=sec&&(v.only==null||v.only===L.z+1);
  if(!lowOn&&!upOn)return;
  var I=ladderInfo(L),z0=L.z,c=I.c,hw=LAD.hw,nS=LAD.off,sw=.011,rg=.0065,dv=STAIR_DV[I.d],zs=z0+1-T,zt=z0+1+LAD.top;
  var lm={r:L.a,r2:L.b,lite:1},ld={r:L.a,r2:L.b,lite:1,det:1},um={r:L.b,lite:1},ud={r:L.b,lite:1,det:1};
  function nb(e,n0,n1,a0,a1,za,zb,m){var q=I.rect(n0,n1,a0,a1);box(e,q[0],q[1],za,q[2],q[3],zb,m);}
  function walled(z){var bi=B.get(bkey([L.x,L.y,z],[L.x+dv[0],L.y+dv[1],z]));return !!bi&&(bi.s==='full'||bi.s==='window'||bi.s==='half');}
  /* THE LADDER COMES DOWN (STAIRX.drop): in a run its foot, up to DROP, is the page's to draw (it slides); the stiles start there and no rung is under it */
  var DROP=STAIRX&&+STAIRX.drop>0&&v.roofs&&v.roofs!==true&&typeof v.roofs.has==='function'?+STAIRX.drop:0;
  if(lowOn){var e=E(L.x,L.y,L.z,2);
   nb(e,nS-sw,nS+sw,c-hw-sw,c-hw+sw,z0+DROP,zs,lm);nb(e,nS-sw,nS+sw,c+hw-sw,c+hw+sw,z0+DROP,zs,lm);
   for(var ri=1;ri<10;ri++){var zr=z0+ri*.1;if(zr>zs-.03)break;if(zr<z0+DROP-1e-6)continue;nb(e,nS-rg,nS+rg,c-hw+sw,c+hw-sw,zr-rg,zr+rg,lm);}
   if(DET&&walled(z0))(DROP?[.7]:[.25,.7]).forEach(function(h){[-1,1].forEach(function(sg){nb(e,hT,nS-sw,c+sg*hw-.006,c+sg*hw+.006,z0+h-.006,z0+h+.006,ld);});});
   /* A CAGED LADDER (STAIRX.cage): over the head, from .55 to under the hatch, a hoop every .14 out from the stiles round
      the one who climbs (as far as the hatch's edge, so the climb goes up inside it) and three straps up it. Each hoop a
      band .022 high and .01 thick, one smooth piece; decoration, so the climb is as it was */
   if(STAIRX&&STAIRX.cage){var hA=LAD.ha-.005,hD=LAD.n1-nS-.012,th=.01,bh=.011,ctr=function(t){return[nS+hD*Math.sin(t),c+hA*Math.cos(t)];},
     ring=[[nS,c+hw]].concat(Array.apply(null,Array(15)).map(function(_,i){return ctr(Math.PI*i/14);})).concat([[nS,c-hw]]);
    var off=ring.map(function(p,i){var a=ring[Math.max(0,i-1)],b=ring[Math.min(ring.length-1,i+1)],dn=b[0]-a[0],da=b[1]-a[1],l=Math.hypot(dn,da)||1;return[p[0]+da/l*th,p[1]-dn/l*th];});
    for(var hz=z0+.55;hz<zs-.06;hz+=.14){var cm={r:L.a,r2:L.b,lite:1,det:1,sg:++SGN},P3=function(p,z){return I.P(p[0],p[1],z);},zl=hz-bh,zh=hz+bh;
     for(var hi2=0;hi2+1<ring.length;hi2++){var i0=ring[hi2],i1=ring[hi2+1],o0=off[hi2],o1=off[hi2+1],on=vnorm(vsub(P3(o0,hz),P3(i0,hz)));on[2]=0;on=vnorm(on);
      F(e,[P3(o0,zl),P3(o1,zl),P3(o1,zh),P3(o0,zh)],on,null,cm,[1,0,1,0]);F(e,[P3(i1,zl),P3(i0,zl),P3(i0,zh),P3(i1,zh)],[-on[0],-on[1],0],null,cm,[1,0,1,0]);
      F(e,[P3(i0,zh),P3(o0,zh),P3(o1,zh),P3(i1,zh)],[0,0,1],null,cm,[0,1,0,1]);F(e,[P3(i1,zl),P3(o1,zl),P3(o0,zl),P3(i0,zl)],[0,0,-1],null,cm,[0,1,0,1]);}}
    [Math.PI/4,Math.PI/2,3*Math.PI/4].forEach(function(t){var p=ctr(t),q=[p[0]+Math.sin(t)*.012,p[1]+Math.cos(t)*.012];var A=I.P(Math.min(p[0],q[0])-.006,Math.min(p[1],q[1])-.006,0),B2=I.P(Math.max(p[0],q[0])+.006,Math.max(p[1],q[1])+.006,0);
     box(e,Math.min(A[0],B2[0]),Math.min(A[1],B2[1]),z0+.55-bh,Math.max(A[0],B2[0]),Math.max(A[1],B2[1]),zs-.02,ld);});}}
  if(upOn){var e2=E(L.x,L.y,L.z+1,2);
   nb(e2,nS-sw,nS+sw,c-hw-sw,c-hw+sw,zs,zt,um);nb(e2,nS-sw,nS+sw,c+hw-sw,c+hw+sw,zs,zt,um);
   nb(e2,nS-rg,nS+rg,c-hw+sw,c+hw-sw,z0+1-2*rg,z0+1,um);
   /* the rails turn back to the wall at the top, or are tied across where there is no wall to return to */
   if(walled(z0+1))[-1,1].forEach(function(sg){nb(e2,hT,nS-sw,c+sg*hw-sw,c+sg*hw+sw,zt-2*sw,zt,um);if(DET)nb(e2,hT,nS-sw,c+sg*hw-.006,c+sg*hw+.006,z0+1+.14,z0+1+.152,ud);});}
 });
 /* --- columns under elevated rooms --- */
 if(v.columns!==false)rooms.forEach(function(r){if(FLT.has(r.id))return;
  if(r.z<1||r.z>sec||FLT.has(r.id)||r.lantern)return;/* a floating bridge stands on nothing (owner, 2026-11-14); THE TOWER's room in the lantern hangs in the lantern's lines */
  var pts=[],seen=new Set();
  function addP(cx,cy){var k=cx+','+cy;if(!seen.has(k)){seen.add(k);pts.push([cx,cy]);}}
  var isH=hall.has(ck(r.x,r.y,r.z));
  if(isH){var len=Math.max(r.w,r.d);for(var q=0;q<len;q+=2)pts.push([r.x+(r.w>1?q:0),r.y+(r.d>1?q:0),1]);if((len-1)%2)pts.push([r.x+r.w-1,r.y+r.d-1,1]);}
  else{addP(r.x,r.y);addP(r.x+r.w,r.y);addP(r.x,r.y+r.d);addP(r.x+r.w,r.y+r.d);
  for(var i=2;i<r.w;i+=2){addP(r.x+i,r.y);addP(r.x+i,r.y+r.d);}
  for(var j=2;j<r.d;j+=2){addP(r.x,r.y+j);addP(r.x+r.w,r.y+j);}}
  pts.forEach(function(p){
   var ix=Math.min(p[0],r.x+r.w-1),iy=Math.min(p[1],r.y+r.d-1);
   if(occ.has(ck(ix,iy,r.z-1)))return;
   var bot=0;for(var zz=r.z-1;zz>=0;zz--){if(occ.has(ck(ix,iy,zz))){bot=zz+1;break;}}
   var top=r.z-T;if(top-bot<.05)return;
   var px=p[2]?ix+.5:p[0]+(ix===p[0]?.07:-.07),py=p[2]?iy+.5:p[1]+(iy===p[1]?.07:-.07),cw=.035;
   for(var lv=Math.floor(bot);lv<Math.ceil(top);lv++){
    var za=Math.max(bot,lv),zb=Math.min(top,lv+1);if(zb-za<.01)continue;
    var e=E(ix,iy,lv,2);
    box(e,px-cw,py-cw,za,px+cw,py+cw,zb,{r:r.id},{noTop:zb<top-1e-6,seamTop:zb<top-1e-6,seamBot:za>bot+1e-6});
   }
  });
 });
 /* --- jump pads: a square base with a raised rim, a centre plate you stand on, and a taller lip on the side it throws you
    toward. In a run the walkthrough adds rising rings and arrows over it (gameDraw) --- */
 links.forEach(function(L){if(!isPad(L)||L.z>sec)return;var px=L.x+.5,py=L.y+.5,pz=L.z,pd=STAIR_DV[L.dir|0],pe=E(L.x,L.y,L.z,2),pm={r:L.a,o:[L.x,L.y,L.z]},H=PAD.half,rw=.035;
  box(pe,px-H,py-H,pz,px+H,py+H,pz+.02,pm);
  box(pe,px-H,py-H,pz+.02,px+H,py-H+rw,pz+.05,pm);box(pe,px-H,py+H-rw,pz+.02,px+H,py+H,pz+.05,pm);
  box(pe,px-H,py-H+rw,pz+.02,px-H+rw,py+H-rw,pz+.05,pm);box(pe,px+H-rw,py-H+rw,pz+.02,px+H,py+H-rw,pz+.05,pm);
  box(pe,px-.13,py-.13,pz+.02,px+.13,py+.13,pz+.035,pm);
  var lx=px+pd[0]*(H-rw/2),ly=py+pd[1]*(H-rw/2),hx=pd[0]?rw/2:H*.6,hy=pd[1]?rw/2:H*.6;
  box(pe,lx-hx,ly-hy,pz+.05,lx+hx,ly+hy,pz+.09,pm);});
 /* --- frames (impossible mode) --- */
 (model.frames||[]).concat(allRooms.filter(function(r){return r.kind==='void';}).map(function(r){return{x:r.x,y:r.y,z:r.z,w:r.w,d:r.d,h:r.h,r:r.id};})).forEach(function(fr){
  if(fr.z>sec)return;
  var ins=.05,th=.04,zt=Math.min(fr.z+fr.h,sec+1);
  var xs=[fr.x+ins,fr.x+fr.w-ins],ys=[fr.y+ins,fr.y+fr.d-ins],zs=[fr.z+ins,zt-ins];
  function beam(ax,a0,a1,p,q){
   var cuts=[a0];for(var c=Math.floor(a0)+1;c<a1;c++)cuts.push(c);cuts.push(a1);
   for(var i=0;i<cuts.length-1;i++){
    var s0=cuts[i],s1=cuts[i+1],m=(s0+s1)/2,e,
    seamA=i>0,seamB=i<cuts.length-2;
    /* a frame never runs through a flight of stairs: the piece inside a stair cube is left out, so no beam crosses the
       well at head height and no post stands on the treads */
    var fk=ax==='x'?ck(Math.floor(m),Math.floor(p),Math.floor(q)):ax==='y'?ck(Math.floor(p),Math.floor(m),Math.floor(q)):ck(Math.floor(p),Math.floor(q),Math.floor(m));if(stairsAt.has(fk)||extAt.has(fk))continue;
    if(ax==='x'){e=E(Math.floor(m),Math.floor(p),Math.floor(q),2);box(e,s0,p-th,q-th,s1,p+th,q+th,{r:fr.r==null?null:fr.r});}
    else if(ax==='y'){e=E(Math.floor(p),Math.floor(m),Math.floor(q),2);box(e,p-th,s0,q-th,p+th,s1,q+th,{r:fr.r==null?null:fr.r});}
    else{e=E(Math.floor(p),Math.floor(q),Math.floor(m),2);box(e,p-th,q-th,s0,p+th,q+th,s1,{r:fr.r==null?null:fr.r},{noTop:seamB,seamTop:seamB,seamBot:seamA});}
   }
  }
  /* ONE PIECE TO A PLACE: the beams along x own the frame's corners (they reach over them), and those along y and up
     stop at their faces (all three ran to the corner's middle, and their tops and sides lay over each other there) */
  ys.forEach(function(y){zs.forEach(function(z){beam('x',xs[0]-th,xs[1]+th,y,z);});});
  xs.forEach(function(x){zs.forEach(function(z){beam('y',ys[0]+th,ys[1]-th,x,z);});});
  xs.forEach(function(x){ys.forEach(function(y){beam('z',zs[0]+th,zs[1]-th,x,y);});});
 });
 /* --- scale figures: model people in rooms, low-poly trees on the ground --- */
 if(v.figures&&v.only==null){
  var FR=makeRng(String(s.seed)+'|figures'),fm={r:null,fig:1};
  function tri(e,a,b,c){var u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])||1;F(e,[a,b,c],[n[0]/l,n[1]/l,n[2]/l],null,fm);}
  function person(px,py,z0,rot){var e=E(Math.floor(px),Math.floor(py),z0,1),bw=rot?.075:.12,bd=rot?.12:.075,hw=.035;
   box(e,px-bw/2,py-bd/2,z0,px+bw/2,py+bd/2,z0+.42,fm);box(e,px-hw,py-hw,z0+.43,px+hw,py+hw,z0+.52,fm);}
  function tree(px,py,sc){var e=E(Math.floor(px),Math.floor(py),0,1),r=.3*sc,zc=.62*sc,k;box(e,px-.025,py-.025,0,px+.025,py+.025,zc-.2*sc,fm);
   function ringAt(rr,z,off){var o=[];for(var q=0;q<7;q++){var a=q*Math.PI*2/7+off;o.push([px+Math.cos(a)*rr,py+Math.sin(a)*rr,z]);}return o;}
   var R1=ringAt(r*.72,zc+.2*sc,.22),R2=ringAt(r,zc,.22),R3=ringAt(r*.8,zc-.17*sc,.22),top=[px,py,zc+.33*sc],bot=[px,py,zc-.27*sc];
   function quad(a,b,c,d){var u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])||1;F(e,[a,b,c,d],[n[0]/l,n[1]/l,n[2]/l],null,fm);}
   for(k=0;k<7;k++){var k2=(k+1)%7;tri(e,R1[k],R1[k2],top);quad(R2[k],R2[k2],R1[k2],R1[k]);quad(R3[k],R3[k2],R2[k2],R2[k]);tri(e,R3[k2],R3[k],bot);}}
  var takenF=new Set();
  rooms.forEach(function(r){if(r.type==='bridge'||FLT.has(r.id)||!FR.p(Math.min(.6,.3+6/Math.max(8,rooms.length))))return;
   var cells=[];for(var yy=r.y;yy<r.y+r.d;yy++)for(var xx=r.x;xx<r.x+r.w;xx++){var kk=ck(xx,yy,r.z);if(stairsAt.has(kk)||stairsAt.has(ck(xx,yy,r.z-1))||extAt.has(kk)||extAt.has(ck(xx,yy,r.z-1))||laddersAt.has(kk)||laddersAt.has(ck(xx,yy,r.z-1))||hall.has(kk)||!slab.has(kk))continue;cells.push([xx,yy]);}
   if(!cells.length||r.z>sec)return;var c=FR.pick(cells);if(takenF.has(c[0]+','+c[1]+','+r.z))return;takenF.add(c[0]+','+c[1]+','+r.z);
   person(c[0]+.3+FR.f()*.4,c[1]+.3+FR.f()*.4,r.z,FR.p(.5));});
  var entryCells=new Set();if(OPEN)OPEN.forEach(function(key){var q=key.split(/[:,]/),x=+q[1],y=+q[2];if(+q[3]!==0)return;var a=q[0]==='X'?[x-1,y]:[x,y-1],b=[x,y],out=occ.has(ck(a[0],a[1],0))?b:a;entryCells.add(out[0]+','+out[1]);});
  var outside=function(x,y){if(entryCells.has(x+','+y))return false;for(var z=0;z<=maxTop;z++)if(occ.has(ck(x,y,z)))return false;return true;};
  var want=Math.max(3,Math.round(N*.9)),placed=[],guard=0;
  while(placed.length<want&&guard++<want*30){var tx=FR.i(-2,N+1),ty=FR.i(-2,N+1);if(!outside(tx,ty))continue;var px=tx+.25+FR.f()*.5,py=ty+.25+FR.f()*.5;
   if(placed.some(function(p){return(p[0]-px)*(p[0]-px)+(p[1]-py)*(p[1]-py)<2.2;}))continue;
   var nearB=false;for(var oy=-2;oy<=2&&!nearB;oy++)for(var ox=-2;ox<=2;ox++)if(occ.has(ck(tx+ox,ty+oy,0))){nearB=true;break;}if(!nearB)continue;
   placed.push([px,py]);tree(px,py,.8+FR.f()*.45);}
  entryCells.forEach(function(k){var c=k.split(',').map(Number);person(c[0]+.72,c[1]+.3,0,FR.p(.5));});
 }
 /* --- architecture: columns, vault ribs, rounded corners (see AR above) --- */
 /* THE SANDBOX'S COLUMNS (2026-11-19, owner: level 1's "columns and screens missing"): a column a sandbox layer stood on a
    cube (model.pillars, cubes in the building's own place, app/sandbox_apply.js) is built in that cube's middle, as the
    arch's columns are (base, round shaft, capital), floor to ceiling, whatever the arch says */
 (model.pillars||[]).forEach(function(q){var cx0=q[0],cy0=q[1],z=q[2],/* in the model's cubes, moved with the building as its finish is */r=occ.get(ck(cx0,cy0,z));
  if(!r||r.z>sec||FLT.has(r.id)||stairCell.has(ck(cx0,cy0,z)))return;var x=cx0+.5,y=cy0+.5,top=r.z+r.h-T,e=E(cx0,cy0,z,2),meta={r:r.id},bw=.085;
  box(e,x-bw,y-bw,z,x+bw,y+bw,z+.05,meta);prism(e,x,y,.06,28,z+.05,top-.05,meta,99);box(e,x-bw,y-bw,top-.05,x+bw,y+bw,top,meta);});
 if(AR){
  /* COLUMNS: in a room four or more each way, two rows along its length, a cube in from the long walls and two cubes
     apart: a base, a round shaft, a capital. Never by a stair, a ladder, a pad or an opening */
  if(AR.cols)rooms.forEach(function(r){if(FLT.has(r.id)||FWNC.has(r.id)/* FLOORW: the sunken court's and the turntable's rooms */||r.court/* THE COURT (THE NEST): no columns round the garden */||r.z>sec||r.w<4||r.d<4||hall.has(ck(r.x,r.y,r.z))||(PRC&&PCS.claims(PRC,r)))return;var top=r.z+r.h-T,pts=[],i;
   if(r.w>=r.d)for(i=1;i<r.w;i+=2)pts.push([r.x+i,r.y+1],[r.x+i,r.y+r.d-1]);else for(i=1;i<r.d;i+=2)pts.push([r.x+1,r.y+i],[r.x+r.w-1,r.y+i]);
   pts.forEach(function(p){if(crownNear(p[0],p[1],r.z+r.h))return;/* not under the opening of a roof crown */for(var dy=-1;dy<=0;dy++)for(var dx=-1;dx<=0;dx++){var kk=ck(p[0]+dx,p[1]+dy,r.z);if(stairCell.has(kk)||HO.has(kk)||occ.get(kk)!==r)return;}
    var e=E(p[0],p[1],r.z,2),meta={r:r.id},bw=.085;box(e,p[0]-bw,p[1]-bw,r.z,p[0]+bw,p[1]+bw,r.z+.05,meta);prism(e,p[0],p[1],.06,28,r.z+.05,top-.05,meta,99);box(e,p[0]-bw,p[1]-bw,top-.05,p[0]+bw,p[1]+bw,top,meta);});});
  /* VAULT RIBS: across a straight stretch of hallway, at the middle of each cube, an arch from wall to wall above head
     height. Decoration for the far view (det), but det 2: the walker and the sphere do meet them (owner, 2026-11-15: "these archways need to be solid"; they were walked and jumped through). A rib spans between the hallway's two walls, so a hallway
     that has none (a floating bridge, FLT) gets no rib; and it is a solid as thick as a wall, with a top (owner, 2026-11-14) */
  if(AR.vault)hall.forEach(function(h){var xr=(h.m&5)===5&&!(h.m&10),yr=(h.m&10)===10&&!(h.m&5);if((!xr&&!yr)||h.z>sec||FLT.has(h.r.id)||(PRC&&PCS.claims(PRC,h.r)))return;
   var e=E(h.x,h.y,h.z,2),zs=h.z+.64,ap=.2,zt=h.z+1-T,n=24,th=hT,RW=HW-hT/* from one wall's face to the other's, not from their middles: it ran half a wall's thickness into each wall, its top lying on the wall's top as a second surface (owner, 2026-11-19, with a picture of both ends) */,meta={r:h.r.id,det:2},P3=function(u,w,z){return xr?[h.x+w,h.y+u,z]:[h.x+u,h.y+w,z];},arc=[],i;
   for(i=0;i<=n;i++){var a=Math.PI*i/n;arc.push([.5-RW*Math.cos(a),zs+ap*Math.sin(a)]);}
   [.5+th,.5-th].forEach(function(w,wi){F(e,arc.map(function(p){return P3(p[0],w,p[1]);}).concat([P3(.5+RW,w,zt),P3(.5-RW,w,zt)]),xr?[wi?-1:1,0,0]:[0,wi?-1:1,0],null,meta,arc.slice(1).map(function(){return 1;}).concat([0,1,0]));});
   F(e,[P3(.5-RW,.5-th,zt),P3(.5+RW,.5-th,zt),P3(.5+RW,.5+th,zt),P3(.5-RW,.5+th,zt)],[0,0,1],null,meta,[0,0,0,0]);
   var smeta={r:h.r.id,det:2,sg:++SGN};for(i=0;i<n;i++){var pA=arc[i],pB=arc[i+1],du=pB[0]-pA[0],dz=pB[1]-pA[1],dl=Math.hypot(du,dz)||1;F(e,[P3(pA[0],.5-th,pA[1]),P3(pB[0],.5-th,pB[1]),P3(pB[0],.5+th,pB[1]),P3(pA[0],.5+th,pA[1])],xr?[0,dz/dl,-du/dl]:[dz/dl,0,-du/dl],null,smeta,[0,0,0,0]);}});
  /* ROUNDED CORNERS: where two plain walls of a room meet, the corner is filled out to a quarter round. Real faces:
     the body slides round it */
  if(AR.round)rooms.forEach(function(r){if(FLT.has(r.id)||r.z>sec||r.w<2||r.d<2||hall.has(ck(r.x,r.y,r.z)))return;var R0=.34,n=16;
   [[r.x,r.y,1,1],[r.x+r.w,r.y,-1,1],[r.x+r.w,r.y+r.d,-1,-1],[r.x,r.y+r.d,1,-1]].forEach(function(q){var cx=q[0],cy=q[1],sx=q[2],sy=q[3],ix=sx>0?cx:cx-1,iy=sy>0?cy:cy-1,okc=function(zc){var kk=ck(ix,iy,zc);
     if(stairCell.has(kk)||HO.has(kk)||hall.has(kk)||stairCell.has(ck(ix,iy,zc+1))||HO.has(ck(ix,iy,zc+1)))return false;var wA=infoAt('X',cx,iy,zc),wB=infoAt('Y',cy,ix,zc);return !!wA&&!!wB&&!wA.cut&&!wB.cut&&wA.s==='full'&&wB.s==='full'&&Math.abs(topOf(wA)-topOf(wB))<1e-6;};
    for(var zq=r.z;zq<r.z+r.h;zq++)if(zq>sec||!okc(zq))return;/* every storey of a tall room, or none */
    for(var zc=r.z;zc<r.z+r.h;zc++){var top=topOf(infoAt('X',cx,iy,zc));
    var ox=cx+sx*(hT+R0),oy=cy+sy*(hT+R0),e=E(ix,iy,zc,1),meta={r:r.id},fm={r:r.id,sg:++SGN},pts=[],i;for(i=0;i<=n;i++){var a=Math.PI/2*i/n;pts.push([ox-sx*R0*Math.cos(a),oy-sy*R0*Math.sin(a)]);}
    for(i=0;i<n;i++){var am=Math.PI/2*(i+.5)/n,A=pts[i],Bq=pts[i+1];F(e,[[A[0],A[1],zc],[Bq[0],Bq[1],zc],[Bq[0],Bq[1],top],[A[0],A[1],top]],[sx*Math.cos(am),sy*Math.sin(am),0],null,fm,[1,0,1,0]);}
    F(e,[[cx+sx*hT,cy+sy*hT,top]].concat(pts.map(function(p){return[p[0],p[1],top];})),[0,0,1],null,meta,[0].concat(pts.slice(1).map(function(){return 1;}),[0]));}});});
 }
 /* --- ROOF CROWNS (roofCrowns): its piece of roof with the opening, then the dome or the step. Curved faces share a smooth
    group each (no line across them in a run, povIdBuf); in the far drawing (edges) only the foot, the springing, the rims of
    the cuts and the oculus are lines, and the step's own corners --- */
 /* THE PIECES: looks and room types, once a building (app/pieces/*.js). Before the crowns, after the walls and the columns */
 if(PCS)PCS.rooms(PRC);
 els.floors=els.floors||[];
 var crownBuild=function(c){if(c.k>sec||FLT.has(c.id)||(v.only!=null&&c.k-1!==v.only))return;if(PCS&&PCS.isCrown(c.kind)){PCS.crown(c,{E:E,F:F,box:box,prism:prism,T:T,t:t,hT:hT,blocks:els.blocks,floors:els.floors,drafts:(els.drafts=els.drafts||[])/* THE UPDRAFT: a crown's lift (the windcatcher), for the walker (buildMesh, makeWalker draftAt) */,sg:function(){return ++SGN;},triPoly:triPoly,DET:DET,occ:occ,roomAt:roomAt,AR:AR,s:s,model:model,v:v,ck:ck,seed:String(s.seed||'')});return;}/* THE PIECES: a piece's crown */
  var cx=c.cx,cy=c.cy,k=c.k,a=c.a,th=t,e=E(Math.floor(cx),Math.floor(cy),k,0),meta={r:c.id,o:[Math.floor(cx),Math.floor(cy),k]},i,j,q;
  /* a planar piece with holes, as triangles with no lines of its own (the far drawing draws every edge of a hole) */
  function plain(pts,holes,n,mt){var r=triPoly(pts,holes,n);for(var ti=0;ti<r.t.length;ti+=3)F(e,[r.v[r.t[ti]],r.v[r.t[ti+1]],r.v[r.t[ti+2]]],n,null,mt,[0,0,0]);}
  function nTo(A,B,C,P){var ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=Math.hypot(n[0],n[1],n[2])||1;n=[n[0]/l,n[1]/l,n[2]/l];if(n[0]*(P[0]-A[0])+n[1]*(P[1]-A[1])+n[2]*(P[2]-A[2])<0)n=[-n[0],-n[1],-n[2]];return n;}
  /* the roof round it: its cubes as one piece, every cube corner on its edge kept (no T joint with the slabs beside it) */
  var per=c.per?c.per.slice():[];if(!c.per){for(q=c.x0;q<c.x1;q++)per.push([q,c.y0]);for(q=c.y0;q<c.y1;q++)per.push([c.x1,q]);for(q=c.x1;q>c.x0;q--)per.push([q,c.y1]);for(q=c.y1;q>c.y0;q--)per.push([c.x0,q]);}/* THE TOWER'S DOME brings its own outline */
  var DOME=c.kind==='dome',hole;
  if(DOME){
   /* THE DOME. A drum of N panels round the roof's opening, a round cut in the middle of each, under a half sphere of
      radius a open at the top. Each panel is sampled from its middle at the same angles as its cut, K to a side,
      spaced by the tangent so that the cut comes out as an even circle; the panels' top and bottom samples are the
      sphere's meridians and the roof's opening, so every surface meets the next on shared points */
   var rho=a,ri=a-th,hd=.15+.15*Math.min(c.S,4)/* a crown the owner sized to a whole room keeps the drum of a 4-cube one */,zb=k+hd,N=Math.max(8,Math.round(2*Math.PI*rho/hd/4)*4),K=6,Q=4*K,dth=Math.PI/N,wh=rho*dth,hh=hd/2,zc=k+hh,cr=.3*Math.min(2*wh,hd),TS=[],TH=[],SQ=[];
   for(j=0;j<=K;j++)TS.push(Math.tan(-Math.PI/4+Math.PI/2*j/K));
   for(q=0;q<N;q++)for(j=0;j<K;j++)TH.push((q+.5)*2*Math.PI/N+dth*TS[j]);
   for(j=0;j<K;j++)SQ.push([1,TS[j],0]);for(j=0;j<K;j++)SQ.push([-TS[j],1,1]);for(j=0;j<K;j++)SQ.push([-1,-TS[j],2]);for(j=0;j<K;j++)SQ.push([TS[j],-1,3]);/* a panel's edge from its middle: (across, up, side) */
   var CY=function(th0,z,R){return[cx+Math.cos(th0)*R,cy+Math.sin(th0)*R,z];},SP=function(th0,ph,R){return[cx+Math.cos(th0)*Math.cos(ph)*R,cy+Math.sin(th0)*Math.cos(ph)*R,zb+Math.sin(ph)*R];};
   hole=TH.map(function(h){return CY(h,k,ri);});
   var sgO=++SGN,sgI=++SGN,mO={r:c.id,det:1,sg:sgO},mI={r:c.id,det:1,sg:sgI},zin=function(z){return zb-(zb-z)*(hd+T)/hd;};/* the inside of the drum goes down through the roof to the ceiling */
   for(q=0;q<N;q++){var tc=(q+.5)*2*Math.PI/N,Bo=[],Bi=[],Ho=[],Hi=[],sd=[],Tb=[];
    for(i=0;i<Q;i++){var s0=SQ[i],du=s0[0]*wh,dz=s0[1]*hh,dl=Math.hypot(du,dz),tb=tc+s0[0]*dth,zbd=zc+dz,th1=tc+cr*du/dl/rho,zh=zc+cr*dz/dl;
     Bo.push(CY(tb,zbd,rho));Bi.push(CY(tb,zin(zbd),ri));Ho.push(CY(th1,zh,rho));Hi.push(CY(th1,zh,ri));sd.push(s0[2]);Tb.push(tb);}
    var rm={r:c.id,det:1,sg:++SGN},hc=CY(tc,zc,(rho+ri)/2);
    for(i=0;i<Q;i++){var n1=(i+1)%Q,tm=(Tb[i]+Tb[n1])/2;
     var on=[Math.cos(tm),Math.sin(tm),0],inn=[-on[0],-on[1],0],foot=sd[i]===3;/* the bottom edge: the drum's foot on the roof */
     F(e,[Bo[i],Bo[n1],Ho[n1]],on,null,mO,[foot?1:0,0,0]);F(e,[Bo[i],Ho[n1],Ho[i]],on,null,mO,[0,1,0]);
     F(e,[Bi[i],Bi[n1],Hi[n1]],inn,null,mI,[0,0,0]);F(e,[Bi[i],Hi[n1],Hi[i]],inn,null,mI,[0,0,0]);
     F(e,[Ho[i],Ho[n1],Hi[n1]],nTo(Ho[i],Ho[n1],Hi[n1],hc),null,rm,[0,0,0]);F(e,[Ho[i],Hi[n1],Hi[i]],nTo(Ho[i],Hi[n1],Hi[i],hc),null,rm,[0,0,0]);}}
   /* the half sphere: L rings from the springing to the oculus, inside and out, and the oculus's own edge */
   var L=10,po=Math.acos(.2),M=TH.length,sdO=++SGN,sdI=++SGN,sdR=++SGN;
   for(j=0;j<L;j++){var p0=po*j/L,p1=po*(j+1)/L,pm=(p0+p1)/2;for(i=0;i<M;i++){var ta=TH[i],tb2=TH[(i+1)%M],tmm=ta+((i+1===M?tb2+2*Math.PI:tb2)-ta)/2,no=[Math.cos(tmm)*Math.cos(pm),Math.sin(tmm)*Math.cos(pm),Math.sin(pm)];
     F(e,[SP(ta,p0,rho),SP(tb2,p0,rho),SP(tb2,p1,rho),SP(ta,p1,rho)],no,null,{r:c.id,det:1,sg:sdO},[j===0?1:0,0,j===L-1?1:0,0]);
     F(e,[SP(ta,p0,ri),SP(tb2,p0,ri),SP(tb2,p1,ri),SP(ta,p1,ri)],[-no[0],-no[1],-no[2]],null,{r:c.id,det:1,sg:sdI},[0,0,0,0]);
     if(j===L-1){var oa=SP(ta,po,rho),ob=SP(tb2,po,rho),oc2=SP(tb2,po,ri),od=SP(ta,po,ri),ax=[cx,cy,(oa[2]+od[2])/2];F(e,[oa,ob,oc2,od],nTo(oa,ob,oc2,ax),null,{r:c.id,det:1,sg:sdR},[0,0,0,0]);}}}
   /* to the walker: a ring round the drum (els.blocks), and over the top a stack of terraces a step apart, each as high as
      the sphere at its outer edge (els.floors), so it is climbed, stood on and walked off, never fallen into */
   var NB=40;for(i=0;i<NB;i++){var b0=CY(2*Math.PI*i/NB,k,rho),b1=CY(2*Math.PI*(i+1)/NB,k,rho);els.blocks.push({x0:b0[0],y0:b0[1],x1:b1[0],y1:b1[1],z0:k,z1:Math.max(zb,k+.4)});}/* never under .4: a drum lower than the walker's step (.3, the smallest dome's) would be walked onto */
   var dt=Math.asin(Math.min(.9,.25/rho)),PH=[];for(q=0;q<Math.PI/2-1e-6;q+=dt)PH.push(q);PH.push(Math.PI/2);
   for(j=0;j+1<PH.length;j++){var ro=rho*Math.cos(PH[j]),rn=j+2<PH.length?rho*Math.cos(PH[j+1]):0,zt=zb+rho*Math.sin(Math.min(PH[j],po));
    for(i=0;i<NB;i++){var g0=2*Math.PI*i/NB,g1=2*Math.PI*(i+1)/NB,O0=[cx+Math.cos(g0)*ro,cy+Math.sin(g0)*ro,zt],O1=[cx+Math.cos(g1)*ro,cy+Math.sin(g1)*ro,zt];
     if(rn>0){var I0=[cx+Math.cos(g0)*rn,cy+Math.sin(g0)*rn,zt],I1=[cx+Math.cos(g1)*rn,cy+Math.sin(g1)*rn,zt];els.floors.push([O0,O1,I1],[O0,I1,I0]);}else els.floors.push([O0,O1,[cx,cy,zt]]);}}
  }else{
   /* THE STEP. Square terraces S of them, a step (.24) each, inset si, under a square lantern cut through with a grid
      of square cuts (the screen walls' own: .116 on a grid of .2) and roofed. The inside is the same shape a wall's
      thickness in: from the room under it you look up a stepped square shaft to the lantern. Real faces: the treads are
      floor, the risers and the lantern walls are walls (a cut is narrower than a body), the lantern's roof is a lookout */
   var nS=c.S,hs=.24,aL=[0,.3,.55,.7][c.S],si=(a-aL)/nS,hl=.5,zL=k+nS*hs,zT=zL+hl,sq=function(h,z){return[[cx-h,cy-h,z],[cx+h,cy-h,z],[cx+h,cy+h,z],[cx-h,cy+h,z]];},sm={r:c.id};
   hole=sq(a-th,k);
   var riser=function(h,z0,z1,out,ed,mt){var o=out?1:-1,P=sq(h,0);[[0,1,[0,-o,0]],[1,2,[o,0,0]],[2,3,[0,o,0]],[3,0,[-o,0,0]]].forEach(function(s0){var A=P[s0[0]],B=P[s0[1]];F(e,[[A[0],A[1],z0],[B[0],B[1],z0],[B[0],B[1],z1],[A[0],A[1],z1]],s0[2],null,mt,ed);});};
   for(i=0;i<nS;i++){var Ai=a-i*si,An=a-(i+1)*si,z0=k+i*hs,z1=z0+hs;
    riser(Ai,z0,z1,true,[1,1,1,1],sm);F(e,sq(Ai,z1),[0,0,1],null,sm,[1,1,1,1],[sq(An,z1)]);
    riser(Ai-th,i?z0-th:k-T,z1-th,false,[0,0,0,0],sm);plain(sq(Ai-th,z1-th),[sq(An-th,z1-th)],[0,0,-1],sm);}
   /* the lantern: four walls, outside and in, each a frame round a band of cut tiles */
   var nc=Math.floor((2*aL-.2)/.2+1e-9),nr=Math.floor((hl-.1)/.2+1e-9),gu=nc*.1,gz0=zL+(hl-nr*.2)/2,gz1=gz0+nr*.2,cq=.058;
   [0,1,2,3].forEach(function(sdq){var ang=sdq*Math.PI/2,ux=Math.cos(ang+Math.PI/2),uy=Math.sin(ang+Math.PI/2),wx=Math.cos(ang),wy=Math.sin(ang),Wp=function(u,w,z){return[cx+ux*u+wx*w,cy+uy*u+wy*w,z];},no=[wx,wy,0];
    [[aL,0,true],[aL-th,-th,false]].forEach(function(L0){var w=L0[0],dz=L0[1],out=L0[2],h=w,nn=out?no:[-no[0],-no[1],0],za=zL+dz,zb2=zT+dz,R4=function(u0,u1,z0,z1,ed){var pts=[Wp(u0,w,z0),Wp(u1,w,z0),Wp(u1,w,z1),Wp(u0,w,z1)];if(out)F(e,pts,nn,null,sm,ed);else plain(pts,null,nn,sm);};
     /* ONE PIECE TO A PLACE: inside, the ceiling (zT less a wall) is under the top of the band of cuts (gz1), so the band stops
      at it (gt) and there is no band above (it ran from gz1 down to the ceiling, back over the tiles and frames) */
     var gt=Math.min(gz1,zb2);
     R4(-h,h,za,gz0,[1,1,0,1]);if(zb2>gz1+1e-9)R4(-h,h,gz1,zb2,[0,1,1,1]);R4(-h,-gu,gz0,gt,[0,0,0,1]);R4(gu,h,gz0,gt,[0,1,0,0]);
     for(var rr=0;rr<nr;rr++)for(var cc=0;cc<nc;cc++){var tu=-gu+cc*.2,tz=gz0+rr*.2,mu=tu+.1,mz=tz+.1,tile=[Wp(tu,w,tz),Wp(tu+.2,w,tz),Wp(tu+.2,w,Math.min(tz+.2,gt)),Wp(tu,w,Math.min(tz+.2,gt))],hq=[Wp(mu-cq,w,mz-cq),Wp(mu+cq,w,mz-cq),Wp(mu+cq,w,mz+cq),Wp(mu-cq,w,mz+cq)];
      if(out){F(e,tile,nn,null,sm,[0,0,0,0],[hq]);/* and the inside of the cut, through the wall */var hi2=[Wp(mu-cq,w-th,mz-cq),Wp(mu+cq,w-th,mz-cq),Wp(mu+cq,w-th,mz+cq),Wp(mu-cq,w-th,mz+cq)],ctr=Wp(mu,w-th/2,mz);
       for(var hk=0;hk<4;hk++){var A=hq[hk],B=hq[(hk+1)%4],C2=hi2[(hk+1)%4],D2=hi2[hk];F(e,[A,B,C2,D2],nTo(A,B,C2,ctr),null,{r:c.id,det:1},[0,0,0,0]);}}
      else plain(tile,[hq],nn,sm);}});});
   F(e,sq(aL,zT),[0,0,1],null,sm,[1,1,1,1]);plain(sq(aL-th,zT-th),null,[0,0,-1],sm);
  }
  /* the roof round it, top and underside, with the opening */
  var P3=function(z){return per.map(function(p){return[p[0],p[1],z];});},H3=function(z){return hole.map(function(p){return[p[0],p[1],z];});};
  plain(P3(k),[H3(k)],[0,0,1],meta);plain(P3(k-T),[H3(k-T)],[0,0,-1],meta);};
 CRW.forEach(crownBuild);
 if(GKEY){GCACHE.unshift({key:GKEY,els:els,hallRooms:hallRooms});if(GCACHE.length>6)GCACHE.pop();}
 }
 if(v.raw3d)return els;
 /* --- sort --- */
 function dep(p){var s0=0;for(var i=0;i<p.length;i++)s0+=p[i][0]*D[0]+p[i][1]*D[1]+p[i][2]*D[2];return s0/p.length;}
 var live=[];
 var LOD=!!v.lod;
 els.forEach(function(e){var vf=[];for(var i=0;i<e.f.length;i++){var f=e.f[i],n=f.n;if(f.ghost)continue;/* a roof cut's lid: for the body only */if(cull&&(n[0]*D[0]+n[1]*D[1]+n[2]*D[2])>-1e-7)continue;if(LOD&&f.det)continue;vf.push(f);}if(!vf.length)return;
  e.k=(e.cx+.5)*D[0]+(e.cy+.5)*D[1]+(e.cz+.5)*D[2];var sd=0;vf.forEach(function(f){f.d=dep(f.w);sd+=f.d;});e.d=sd/vf.length;vf.forEach(function(f){if(f.bias)f.d+=f.bias;});vf.sort(function(a,b){return b.d-a.d;});e.vf=vf;live.push(e);});
 live.sort(function(A,Bb){var dk=Bb.k-A.k;if(dk>1e-6||dk<-1e-6)return dk;if(A.l!==Bb.l)return A.l-Bb.l;return Bb.d-A.d;});
 /* --- project --- */
 function pr(p){var x=p[0]-cx0,y=p[1]-cy0,z=p[2]-cz0;return[x*cyw-y*syw,-z*cp-(x*syw+y*cyw)*sp];}
 function flat(pts){var a=new Array(pts.length*2);for(var i=0;i<pts.length;i++){var q=pr(pts[i]);a[2*i]=q[0];a[2*i+1]=q[1];}return a;}
 var faces=[],bx0=Infinity,by0=Infinity,bx1=-Infinity,by1=-Infinity;
 live.forEach(function(e,ei){e.vf.forEach(function(f){
  var p=flat(f.w),mnx=Infinity,mny=Infinity,mxx=-Infinity,mxy=-Infinity;
  for(var i=0;i<p.length;i+=2){if(p[i]<mnx)mnx=p[i];if(p[i]>mxx)mxx=p[i];if(p[i+1]<mny)mny=p[i+1];if(p[i+1]>mxy)mxy=p[i+1];}
  if(mnx<bx0)bx0=mnx;if(mxx>bx1)bx1=mxx;if(mny<by0)by0=mny;if(mxy>by1)by1=mxy;
  var o={p:p,b:[mnx,mny,mxx,mxy],t:f.t,r:f.r==null?null:f.r,n:f.n};
  if(f.h)o.h=f.h.map(flat);if(f.e)o.e=f.e;if(f.r2!=null)o.r2=f.r2;if(f.k)o.k=f.k;if(f.ws)o.ws=f.ws;if(f.o)o.o=f.o;o.ei=ei;if(f.fine)o.fine=f.fine;if(f.lite)o.lite=1;if(f.det)o.det=1;if(v.overlays)o.w3=f.w;
  faces.push(o);
 });});
 if(!faces.length){bx0=-1;by0=-1;bx1=1;by1=1;}
 var labels=[];allRooms.forEach(function(r){if(r.z>sec)return;var q=pr([r.x+r.w/2,r.y+r.d/2,r.z+.03+r.z*EX]);labels.push({x:q[0],y:q[1],text:String(r.id),r:r.id});});
 var grid=[],gN=Math.max(N,Ngrid),gz=-T;
 for(var gi=0;gi<=gN;gi++){var a1=pr([gi,0,gz]),a2=pr([gi,gN,gz]),b1=pr([0,gi,gz]),b2=pr([gN,gi,gz]);grid.push([a1[0],a1[1],a2[0],a2[1]]);grid.push([b1[0],b1[1],b2[0],b2[1]]);}
 var Ld=[.42,.62,1],shadows=[];
 rooms.forEach(function(r){
  if(r.z>sec||FLT.has(r.id))return;
  var tl=Math.min(r.z+r.h,sec+1)-1,zt=tl*(1+EX)+1-T,zb=r.z*(1+EX)-T,P8=[];
  [r.x,r.x+r.w].forEach(function(x){[r.y,r.y+r.d].forEach(function(y){[zb,zt].forEach(function(z){var dz=(z-gz)/Ld[2];P8.push([x-Ld[0]*dz,y-Ld[1]*dz]);});});});
  P8.sort(function(a,b){return a[0]-b[0]||a[1]-b[1];});
  function cr(o,a,b){return(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);}
  var lo=[],up=[];P8.forEach(function(p){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);});
  for(var i=P8.length-1;i>=0;i--){var p=P8[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}
  var hull=lo.slice(0,-1).concat(up.slice(0,-1));
  shadows.push(flat(hull.map(function(h){return[h[0],h[1],gz];})));
 });
 var guides=[];
 if(EX>.04){
  var lvBB=new Map();rooms.forEach(function(r){if(r.z>sec)return;var b=lvBB.get(r.z)||[1e9,1e9,-1e9,-1e9];b[0]=Math.min(b[0],r.x);b[1]=Math.min(b[1],r.y);b[2]=Math.max(b[2],r.x+r.w);b[3]=Math.max(b[3],r.y+r.d);lvBB.set(r.z,b);});
  lvBB.forEach(function(b,k){if(k<1||!lvBB.has(k-1))return;[[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]]].forEach(function(c){var a1=pr([c[0],c[1],k*(1+EX)-T]),a2=pr([c[0],c[1],(k-1)*(1+EX)]);guides.push([a1[0],a1[1],a2[0],a2[1]]);});});
  stairsAt.forEach(function(L){if(L.z+1>sec)return;var e2=stairEnds(L,AR).slice(-1),a1=pr([e2[0][0],e2[0][1],L.z*(1+EX)+1]),a2=pr([e2[0][0],e2[0][1],(L.z+1)*(1+EX)]);guides.push([a1[0],a1[1],a2[0],a2[1]]);});
  laddersAt.forEach(function(L){if(L.z+1>sec)return;var e3=ladderEnds(L),b1=pr([e3[1][0],e3[1][1],L.z*(1+EX)+1]),b2=pr([e3[1][0],e3[1][1],(L.z+1)*(1+EX)]);guides.push([b1[0],b1[1],b2[0],b2[1]]);});
 }
 var ov=null;
 if(v.overlays){
  var GS=1,gridF=new Map();
  faces.forEach(function(f){var b=f.b;for(var gy=Math.floor(b[1]/GS);gy<=Math.floor(b[3]/GS);gy++)for(var gx=Math.floor(b[0]/GS);gx<=Math.floor(b[2]/GS);gx++){var kk=gx+','+gy,ar=gridF.get(kk);if(!ar){ar=[];gridF.set(kk,ar);}ar.push(f);}});
  var hiddenAt=function(P){if(v.noOcc)return false;var q=pr(P),ar=gridF.get(Math.floor(q[0]/GS)+','+Math.floor(q[1]/GS));if(!ar)return false;
   for(var i=0;i<ar.length;i++){var f=ar[i],b=f.b;if(q[0]<b[0]||q[0]>b[2]||q[1]<b[1]||q[1]>b[3]||!f.w3)continue;var n=f.n,dn=n[0]*D[0]+n[1]*D[1]+n[2]*D[2];if(Math.abs(dn)<1e-6)continue;
    var p0=f.w3[0],tt=((p0[0]-P[0])*n[0]+(p0[1]-P[1])*n[1]+(p0[2]-P[2])*n[2])/dn;if(tt>-.03)continue;if(!pipC(f.p,q[0],q[1]))continue;if(f.h&&f.h.some(function(h){return pipC(h,q[0],q[1]);}))continue;return true;}
   return false;};
  var lvOK=function(lv){return lv<=sec&&(v.only==null||lv===v.only);};
  var runsOf=function(pts){var out=[],cur=null,prev=null;
   (pts||[]).forEach(function(p){var lv=Math.floor(p[2]+1e-6);if(!lvOK(lv)){cur=null;prev=null;return;}var P=[p[0],p[1],p[2]+lv*EX];
    if(!prev){var h0=hiddenAt(P);cur={h:h0,p:[pr(P)]};out.push(cur);prev=P;return;}
    var n=Math.max(1,Math.ceil(Math.hypot(P[0]-prev[0],P[1]-prev[1],P[2]-prev[2])/.15));
    for(var si=1;si<=n;si++){var t2=si/n,S=[prev[0]+(P[0]-prev[0])*t2,prev[1]+(P[1]-prev[1])*t2,prev[2]+(P[2]-prev[2])*t2],h=hiddenAt(S),q=pr(S);
     if(h!==cur.h){var last=cur.p[cur.p.length-1];cur={h:h,p:[last]};out.push(cur);}cur.p.push(q);}
    prev=P;});
   return out.filter(function(r){return r.p.length>1;});};
  ov={route:runsOf(v.overlays.route),trail:runsOf(v.overlays.trail),marks:[]};
  (v.overlays.marks||[]).forEach(function(mk){var lv=Math.floor(mk.p[2]+1e-6);if(!lvOK(lv))return;var q=pr([mk.p[0],mk.p[1],mk.p[2]+lv*EX]);ov.marks.push({x:q[0],y:q[1],kind:mk.kind});});
 }
 if(ov&&faces.length)ov.marks.forEach(function(mk){var pd=.45;bx0=Math.min(bx0,mk.x-pd);bx1=Math.max(bx1,mk.x+pd);by0=Math.min(by0,mk.y-pd);by1=Math.max(by1,mk.y+pd);});
 function bOf(list){var b=[Infinity,Infinity,-Infinity,-Infinity];list.forEach(function(a){for(var i=0;i<a.length;i+=2){if(a[i]<b[0])b[0]=a[i];if(a[i]>b[2])b[2]=a[i];if(a[i+1]<b[1])b[1]=a[i+1];if(a[i+1]>b[3])b[3]=a[i+1];}});return b;}
 return{faces:faces,bounds:{x0:bx0,y0:by0,x1:bx1,y1:by1},labels:labels,grid:grid,gridB:bOf(grid),shadows:shadows,shadowB:bOf(shadows),hallRooms:hallRooms,guides:guides,overlays:ov,explode:EX,cam:{cx0:cx0,cy0:cy0,cz0:cz0,c:cyw,s:syw,cp:cp,sp:sp}};
}
function groundAtZ(sc,X,Y,zp){var c=sc.cam;if(c.sp<0.03)return null;var A=(-Y-(zp-c.cz0)*c.cp)/c.sp;return[X*c.c+A*c.s+c.cx0,-X*c.s+A*c.c+c.cy0];}
function projectPt(sc,p){var c=sc.cam,x=p[0]-c.cx0,y=p[1]-c.cy0,z=p[2]-c.cz0;return[x*c.c-y*c.s,-z*c.cp-(x*c.s+y*c.c)*c.sp];}
function groundAt(sc,x,y){var c=sc.cam;if(c.sp<0.03)return null;var yp=(c.cz0*c.cp-y)/c.sp;return[x*c.c+yp*c.s+c.cx0,-x*c.s+yp*c.c+c.cy0];}
function exportBounds(sc,o){var b=[sc.bounds.x0,sc.bounds.y0,sc.bounds.x1,sc.bounds.y1];function ex(q){if(!q||!isFinite(q[0]))return;b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[2]);b[3]=Math.max(b[3],q[3]);}if(o.grid)ex(sc.gridB);if(o.shadows)ex(sc.shadowB);return{x0:b[0],y0:b[1],x1:b[2],y1:b[3]};}

/* ---------------- CANVAS DRAW ---------------- */
function polyPath(ctx,p){ctx.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();}
function edgePath(ctx,f){var p=f.p,n=p.length/2,e=f.e;if(!e)polyPath(ctx,p);else for(var i=0;i<n;i++){if(!e[i])continue;var j=(i+1)%n;ctx.moveTo(p[2*i],p[2*i+1]);ctx.lineTo(p[2*j],p[2*j+1]);}if(f.h)for(var k=0;k<f.h.length;k++)polyPath(ctx,f.h[k]);}
function cutMode(st,o){return o.cut==='solid'?'solid':o.cut==='hatch'?'hatch':(st.hatch?'hatch':'solid');}
function fineEdges(ctx,f){var p=f.p,n=p.length/2;for(var k=0;k<n;k++){if(!f.fine[k])continue;var j=(k+1)%n;ctx.moveTo(p[2*k],p[2*k+1]);ctx.lineTo(p[2*j],p[2*j+1]);}}
function makeHatch(ctx,st,o){
 try{var dpr=(o.fontPx||11)/11,sz=Math.max(4,Math.round(5.5*dpr)),c=ctx.canvas.ownerDocument.createElement('canvas');c.width=sz;c.height=sz;var g=c.getContext('2d');
  g.fillStyle=o.bg||st.bg;g.fillRect(0,0,sz,sz);g.strokeStyle=st.line;g.lineWidth=Math.max(1,dpr*.85);g.beginPath();for(var k=-sz;k<=sz;k+=sz){g.moveTo(k,sz);g.lineTo(k+sz,0);}g.stroke();
  var pat=ctx.createPattern(c,'repeat');if(pat&&pat.setTransform&&typeof DOMMatrix!=='undefined')pat.setTransform(new DOMMatrix([1/o.scale,0,0,1/o.scale,-o.ox/o.scale,-o.oy/o.scale]));return pat;}catch(_){return null;}
}
function drawScene(ctx,sc,st,o){
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,o.w,o.h);
 if(!o.transparent){ctx.fillStyle=o.bg||st.bg;ctx.fillRect(0,0,o.w,o.h);}
 ctx.setTransform(o.scale,0,0,o.scale,o.ox,o.oy);
 var lw=Math.max(.05,o.lw)/o.scale;ctx.lineJoin='round';ctx.lineCap='round';
 if(o.grid&&sc.grid.length){ctx.beginPath();sc.grid.forEach(function(g){ctx.moveTo(g[0],g[1]);ctx.lineTo(g[2],g[3]);});ctx.strokeStyle=st.grid;ctx.lineWidth=lw*.7;ctx.stroke();}
 if(o.shadows&&st.shadow&&sc.shadows.length){ctx.beginPath();sc.shadows.forEach(function(s){polyPath(ctx,s);});ctx.fillStyle=st.shadow;ctx.fill('nonzero');}
 var F=sc.faces,sel=o.sel,hl=o.hl,fa=o.fillAlpha==null?1:o.fillAlpha,i,f,j,selSet=o.selSet;
 function isSel(f){if(selSet&&f.r!=null&&selSet.has(f.r))return true;return(sel!=null&&(f.r===sel||f.r2===sel))||(hl!=null&&(f.r===hl||f.r2===hl));}
 var glassC=o.glass==='clear'?null:o.glass==='tint'?(st.tint||st.glass||(st.tones?st.tones[0]:'none')):(st.glass||(st.tones?st.tones[0]:'none')),OL=o.olw||1,hier=o.hier!==false&&!st.wire&&fa>=.95&&o.edges!==false,thin=hier?lw*.85:lw,cutFill=cutMode(st,o)==='hatch'?(makeHatch(ctx,st,o)||st.poche):st.poche;
 if(st.wire){
  ctx.strokeStyle=st.line;ctx.globalAlpha=.8;ctx.lineWidth=lw;ctx.beginPath();for(i=0;i<F.length;i++){edgePath(ctx,F[i]);if(i%48===47){ctx.stroke();ctx.beginPath();}}ctx.stroke();ctx.globalAlpha=1;
  if(sel!=null||hl!=null||selSet){ctx.beginPath();for(i=0;i<F.length;i++)if(isSel(F[i]))edgePath(ctx,F[i]);ctx.strokeStyle=st.selLine;ctx.lineWidth=lw*2;ctx.stroke();}
 }else{
  if(hier){/* stroked in small batches: canvas stroking of one huge self-overlapping path is superlinear */ctx.strokeStyle=st.line;ctx.lineWidth=lw*4.2*OL;var nb=0;ctx.beginPath();for(i=0;i<F.length;i++){if(F[i].t===6||F[i].lite)continue;polyPath(ctx,F[i].p);if(F[i].h)for(j=0;j<F[i].h.length;j++)polyPath(ctx,F[i].h[j]);if(++nb===24){ctx.stroke();ctx.beginPath();nb=0;}}if(nb)ctx.stroke();}
  for(i=0;i<F.length;i++){
   f=F[i];
   if(hier&&(i===0||F[i-1].ei!==f.ei)){ctx.beginPath();for(j=i;j<F.length&&F[j].ei===f.ei;j++)if(F[j].t!==6&&!F[j].lite)edgePath(ctx,F[j]);ctx.strokeStyle=st.line;ctx.lineWidth=lw*(1+1.3*OL);ctx.stroke();}
   var s=isSel(f),tn=o.tint&&f.r!=null?o.tint.get(f.r):null;
   ctx.beginPath();polyPath(ctx,f.p);if(f.h)for(var k=0;k<f.h.length;k++)polyPath(ctx,f.h[k]);
   if(fa>0&&!(f.t===6&&!glassC)){ctx.globalAlpha=fa;ctx.fillStyle=f.t===5?cutFill:f.t===6?glassC:st.tones[f.t];ctx.fill('evenodd');if(tn){ctx.fillStyle=tn;ctx.fill('evenodd');}if(s){ctx.fillStyle=st.sel;ctx.fill('evenodd');}ctx.globalAlpha=1;}
   if(o.edges||s){if(f.e){ctx.beginPath();edgePath(ctx,f);}ctx.strokeStyle=s?st.selLine:st.line;ctx.lineWidth=s?lw*1.6:(f.t===5?lw*1.5:f.lite?thin*.7:thin);ctx.stroke();}
   if(f.fine&&o.edges!==false&&!sc.lod){ctx.beginPath();fineEdges(ctx,f);ctx.strokeStyle=st.line;ctx.globalAlpha=.4;ctx.lineWidth=lw*.45;ctx.stroke();ctx.globalAlpha=1;}
  }
 }
 if(sc.guides&&sc.guides.length){ctx.beginPath();sc.guides.forEach(function(g){ctx.moveTo(g[0],g[1]);ctx.lineTo(g[2],g[3]);});ctx.setLineDash([.1,.08]);ctx.strokeStyle=st.line;ctx.globalAlpha=.55;ctx.lineWidth=lw*.8;ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;}
 if(sc.overlays){
  var OV=sc.overlays,bgc=o.bg||st.bg;
  var runs=function(list,col){if(!list||!list.length)return;
   list.forEach(function(r){if(!r.h)return;ctx.beginPath();r.p.forEach(function(q,qi){if(qi)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});ctx.setLineDash([.13,.1]);ctx.globalAlpha=.75;ctx.strokeStyle=col;ctx.lineWidth=lw*1.6;ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;});
   list.forEach(function(r){if(r.h)return;ctx.beginPath();r.p.forEach(function(q,qi){if(qi)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});ctx.strokeStyle=bgc;ctx.lineWidth=lw*5.3;ctx.stroke();ctx.strokeStyle=col;ctx.lineWidth=lw*2.4;ctx.stroke();});};
  runs(OV.trail,st.trail||'#2d8664');runs(OV.route,st.route||'#e4572e');
  if(OV.marks.length){ctx.save();ctx.setTransform(1,0,0,1,0,0);var mr=(o.fontPx||11)*.85;ctx.textAlign='center';ctx.textBaseline='middle';
   OV.marks.forEach(function(mk){var x=mk.x*o.scale+o.ox,y=mk.y*o.scale+o.oy;
    if(mk.kind==='up'||mk.kind==='dn'){ctx.font='700 '+Math.round(mr*.95)+'px -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif';var tw=mr*2.3,th=mr*1.35;ctx.fillStyle=st.line;ctx.fillRect(x-tw/2,y-th/2,tw,th);ctx.fillStyle=bgc;ctx.fillText(mk.kind==='up'?'UP':'DN',x,y+.5);return;}
    ctx.font='700 '+Math.round(mr*1.15)+'px -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif';
    var col=mk.kind==='goal'?(st.route||'#e4572e'):mk.kind==='start'?(st.trail||'#2d8664'):'#f2b134';ctx.beginPath();ctx.arc(x,y,mk.kind==='token'?mr*1.15:mr,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();ctx.lineWidth=mr*.28;ctx.strokeStyle=bgc;ctx.stroke();
    if(mk.kind!=='token'){ctx.fillStyle='#ffffff';ctx.fillText(mk.kind==='goal'?'G':'S',x,y+.5);}else{ctx.beginPath();ctx.arc(x,y,mr*.42,0,Math.PI*2);ctx.fillStyle='#1b1c1e';ctx.fill();}});
   ctx.restore();}
 }
 if(o.labels&&sc.labels.length){
  ctx.setTransform(1,0,0,1,0,0);var fp=o.fontPx||11;ctx.font='600 '+fp+'px -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  sc.labels.forEach(function(l){var x=l.x*o.scale+o.ox,y=l.y*o.scale+o.oy;ctx.lineWidth=fp*.32;ctx.strokeStyle=o.bg||st.bg;ctx.strokeText(l.text,x,y);ctx.fillStyle=st.label;ctx.fillText(l.text,x,y);});
 }
 ctx.restore();
}

/* ---------------- SVG EXPORT ---------------- */
var svgUid=0;
function sceneToSVG(sc,st,o){
 o=o||{};var S=o.unit||40,pad=o.pad==null?24:o.pad,pc=o.prec==null?2:o.prec,raw=!!o.raw;
 var b=exportBounds(sc,o);
 var W=Math.ceil((b.x1-b.x0)*S+pad*2),H=Math.ceil((b.y1-b.y0)*S+pad*2);
 function X(v){return+((v-b.x0)*S+pad).toFixed(pc);}function Y(v){return+((v-b.y0)*S+pad).toFixed(pc);}
 function pth(p){var s='M'+X(p[0])+' '+Y(p[1]);for(var i=2;i<p.length;i+=2)s+='L'+X(p[i])+' '+Y(p[i+1]);return s+'Z';}
 function segs(f,flags){var p=f.p,n=p.length/2,s='';for(var i=0;i<n;i++){if(!flags[i])continue;var j=(i+1)%n;s+='M'+X(p[2*i])+' '+Y(p[2*i+1])+'L'+X(p[2*j])+' '+Y(p[2*j+1]);}return s;}
 function ed(f){var s=f.e?segs(f,f.e):pth(f.p);if(f.h)f.h.forEach(function(h){s+=pth(h);});return s;}
 var lwN=+(o.lw||1.2),lw=lwN.toFixed(2),fa=o.fillAlpha==null?1:o.fillAlpha,out=[],bgc=o.bg||st.bg;
 var glassC=o.glass==='clear'?'none':o.glass==='tint'?(st.tint||st.glass||(st.tones?st.tones[0]:'none')):(st.glass||(st.tones?st.tones[0]:'none')),OL=o.olw||1,hier=o.hier!==false&&!st.wire&&fa>=.95&&o.edges!==false,thin=(hier?lwN*.85:lwN).toFixed(2),hatch=cutMode(st,o)==='hatch',hid='hatch'+(++svgUid);
 if(!raw){out.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'">');out.push('<title>Cube Maze Studio drawing</title>');}
 if(hatch)out.push('<defs><pattern id="'+hid+'" patternUnits="userSpaceOnUse" width="5.5" height="5.5" patternTransform="rotate(45)"><rect width="5.5" height="5.5" fill="'+bgc+'"/><line x1="0" y1="0" x2="0" y2="5.5" stroke="'+st.line+'" stroke-width="0.9"/></pattern></defs>');
 var cutFill=hatch?'url(#'+hid+')':st.poche;
 if(!o.transparent&&!raw)out.push('<rect id="background" x="0" y="0" width="'+W+'" height="'+H+'" fill="'+bgc+'"/>');
 if(o.grid&&sc.grid.length){var gd='';sc.grid.forEach(function(g){gd+='M'+X(g[0])+' '+Y(g[1])+'L'+X(g[2])+' '+Y(g[3]);});out.push('<g id="grid" fill="none" stroke="'+st.grid+'" stroke-width="'+(lwN*.7).toFixed(2)+'"><path d="'+gd+'"/></g>');}
 if(o.shadows&&st.shadow&&sc.shadows.length)out.push('<g id="shadows"><path fill="'+st.shadow+'" fill-rule="nonzero" d="'+sc.shadows.map(pth).join('')+'"/></g>');
 if(hier){var pd='';sc.faces.forEach(function(f){if(f.t===6||f.lite)return;pd+=pth(f.p);if(f.h)f.h.forEach(function(h){pd+=pth(h);});});out.push('<g id="profile" fill="none" stroke="'+st.line+'" stroke-width="'+(lwN*4.2*OL).toFixed(2)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+pd+'"/></g>');}
 out.push('<g id="structure" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+thin+'">');
 var F=sc.faces;
 F.forEach(function(f,i){
  var rm=f.r!=null?' data-room="'+f.r+'"':'';
  if(st.wire){out.push('<path d="'+ed(f)+'" fill="none" stroke="'+st.line+'" stroke-opacity="0.8"'+rm+'/>');return;}
  if(hier&&(i===0||F[i-1].ei!==f.ei)){var cd='';for(var j=i;j<F.length&&F[j].ei===f.ei;j++)if(F[j].t!==6&&!F[j].lite)cd+=ed(F[j]);if(cd)out.push('<path class="contour" d="'+cd+'" fill="none" stroke="'+st.line+'" stroke-width="'+(lwN*(1+1.3*OL)).toFixed(2)+'"/>');}
  var d=pth(f.p)+(f.h?f.h.map(pth).join(''):''),fill=f.t===5?cutFill:f.t===6?glassC:st.tones[f.t],all=o.edges&&!f.e,sw=f.t===5?' stroke-width="'+(lwN*1.5).toFixed(2)+'"':f.lite?' stroke-width="'+(lwN*.6).toFixed(2)+'"':'';
  out.push('<path d="'+d+'" fill="'+fill+'"'+(fa<1?' fill-opacity="'+fa+'"':'')+(f.h?' fill-rule="evenodd"':'')+(all?' stroke="'+st.line+'"'+sw:' stroke="none"')+rm+'/>');
  if(o.edges&&f.e){var e=ed(f);if(e)out.push('<path d="'+e+'" fill="none" stroke="'+st.line+'"'+sw+'/>');}
  if(f.fine&&o.edges!==false){var fe=segs(f,f.fine);if(fe)out.push('<path d="'+fe+'" fill="none" stroke="'+st.line+'" stroke-opacity="0.4" stroke-width="'+(lwN*.45).toFixed(2)+'"/>');}
 });
 out.push('</g>');
 if(sc.guides&&sc.guides.length){var gd2='';sc.guides.forEach(function(g){gd2+='M'+X(g[0])+' '+Y(g[1])+'L'+X(g[2])+' '+Y(g[3]);});out.push('<g id="guides" fill="none" stroke="'+st.line+'" stroke-opacity="0.55" stroke-width="'+(lwN*.8).toFixed(2)+'" stroke-dasharray="'+(S*.1).toFixed(1)+' '+(S*.08).toFixed(1)+'"><path d="'+gd2+'"/></g>');}
 if(sc.overlays){var OV=sc.overlays,rp=function(r){return r.p.map(function(q,qi){return(qi?'L':'M')+X(q[0])+' '+Y(q[1]);}).join('');};
  out.push('<g id="route" fill="none" stroke-linejoin="round" stroke-linecap="round">');
  [[OV.trail,st.trail||'#2d8664'],[OV.route,st.route||'#e4572e']].forEach(function(t2){var L=t2[0]||[],hd='',vd='';L.forEach(function(r){if(r.h)hd+=rp(r);else vd+=rp(r);});
   if(hd)out.push('<path class="hidden" d="'+hd+'" stroke="'+t2[1]+'" stroke-opacity="0.75" stroke-width="'+(lwN*1.6).toFixed(2)+'" stroke-dasharray="'+(S*.13).toFixed(1)+' '+(S*.1).toFixed(1)+'"/>');
   if(vd)out.push('<path d="'+vd+'" stroke="'+bgc+'" stroke-width="'+(lwN*5.3).toFixed(2)+'"/><path d="'+vd+'" stroke="'+t2[1]+'" stroke-width="'+(lwN*2.4).toFixed(2)+'"/>');});
  out.push('</g>');
  if(OV.marks.length){var mr=S*.26;out.push('<g id="markers" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="'+(mr*1.15).toFixed(1)+'" text-anchor="middle" dominant-baseline="central">');
   OV.marks.forEach(function(mk){
    if(mk.kind==='up'||mk.kind==='dn'){var tw=mr*2.3,th=mr*1.35;out.push('<rect x="'+(X(mk.x)-tw/2).toFixed(1)+'" y="'+(Y(mk.y)-th/2).toFixed(1)+'" width="'+tw.toFixed(1)+'" height="'+th.toFixed(1)+'" fill="'+st.line+'"/><text x="'+X(mk.x)+'" y="'+Y(mk.y)+'" fill="'+bgc+'" font-size="'+(mr*.95).toFixed(1)+'">'+(mk.kind==='up'?'UP':'DN')+'</text>');return;}
    var col=mk.kind==='goal'?(st.route||'#e4572e'):mk.kind==='start'?(st.trail||'#2d8664'):'#f2b134';out.push('<circle cx="'+X(mk.x)+'" cy="'+Y(mk.y)+'" r="'+mr.toFixed(1)+'" fill="'+col+'" stroke="'+bgc+'" stroke-width="'+(mr*.28).toFixed(1)+'"/>');if(mk.kind!=='token')out.push('<text x="'+X(mk.x)+'" y="'+Y(mk.y)+'" fill="#ffffff">'+(mk.kind==='goal'?'G':'S')+'</text>');});
   out.push('</g>');}
 }
 if(o.labels&&sc.labels.length){out.push('<g id="labels" font-family="Helvetica, Arial, sans-serif" font-size="'+Math.round(S*.3)+'" font-weight="600" text-anchor="middle" dominant-baseline="central" fill="'+st.label+'" stroke="'+bgc+'" stroke-width="'+(S*.09).toFixed(1)+'" paint-order="stroke">');sc.labels.forEach(function(l){out.push('<text x="'+X(l.x)+'" y="'+Y(l.y)+'">'+l.text+'</text>');});out.push('</g>');}
 if(raw)return{w:W,h:H,body:out.join('\n')};
 out.push('</svg>');
 return out.join('\n');
}

/* ---------------- PRESENTATION SHEET ---------------- */
function xesc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var PAPERS={A4:{name:'A4',mm:[297,210]},A3:{name:'A3',mm:[420,297]},Letter:{name:'Letter',mm:[279.4,215.9]},Tabloid:{name:'Tabloid',mm:[431.8,279.4]},Phone:{name:'Phone',mm:[156,72]}};
function paperDims(paper,orient){var P=PAPERS[paper]||PAPERS.A3,a=P.mm[0]/P.mm[1],L=1680,land=orient!=='portrait';return land?{W:L,H:Math.round(L/a),mm:[P.mm[0],P.mm[1]]}:{W:Math.round(L/a),H:L,mm:[P.mm[1],P.mm[0]]};}
function sheetHead(out,D,bg,line,M,title){out.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+D.W+' '+D.H+'" width="'+D.mm[0]+'mm" height="'+D.mm[1]+'mm">');out.push('<title>'+xesc(title)+'</title>');out.push('<rect x="0" y="0" width="'+D.W+'" height="'+D.H+'" fill="'+bg+'"/>');out.push('<rect x="'+M+'" y="'+M+'" width="'+(D.W-2*M)+'" height="'+(D.H-2*M)+'" fill="none" stroke="'+line+'" stroke-width="2"/>');}
function fitUnitS(sc,w,h){var b=exportBounds(sc,{}),bw=Math.max(.5,b.x1-b.x0),bh=Math.max(.5,b.y1-b.y0);return Math.min(w/bw,h/bh);}
function placeS(out,sc,st,rO,rect,unit){var ro={};for(var k in rO)ro[k]=rO[k];ro.unit=unit;var r=sceneToSVG(sc,st,ro);var tx=rect.x+(rect.w-r.w)/2,ty=rect.y+(rect.h-r.h)/2;out.push('<g transform="translate('+tx.toFixed(1)+' '+ty.toFixed(1)+')">'+r.body+'</g>');}
function makeSheet(model,st,o){
 o=o||{};var V=o.view||{},D=paperDims(o.paper,o.orient),W=D.W,H=D.H,M=36,ink=st.label,line=st.line,bg=o.bg||st.bg,out=[],font='Helvetica, Arial, sans-serif',fs=Math.min(W,H)/1188;
 var panels=o.panels||{},showE=panels.elev!==false,showP=panels.plans!==false;
 var levels=model.rooms.reduce(function(a,r){return Math.max(a,r.z+r.h);},1),nL=Math.min(12,levels);
 var base={cutaway:V.cutaway,columns:V.columns!==false,hallMode:V.hallMode,hallWidth:V.hallWidth,doorWidth:V.doorWidth,cull:!st.wire,details:V.details,tiles:V.tiles,openings:V.openings};
 function opts(x){var r={};for(var k in base)r[k]=base[k];for(var k2 in x)r[k2]=x[k2];return r;}
 var rO={glass:o.glass,olw:o.olw,hier:o.hier,cut:o.cut,raw:true,lw:o.lw||1.2,edges:o.edges!==false,fillAlpha:o.fillAlpha==null?1:o.fillAlpha,transparent:true,bg:bg,grid:false,shadows:false,labels:false,pad:0},num=1;
 function label(rect,title,sub){var y=rect.y+rect.h+22*fs,n=num++;out.push('<g font-family="'+font+'" fill="'+ink+'"><circle cx="'+(rect.x+11*fs).toFixed(1)+'" cy="'+(y-5*fs).toFixed(1)+'" r="'+(11*fs).toFixed(1)+'" fill="none" stroke="'+ink+'" stroke-width="1.2"/><text x="'+(rect.x+11*fs).toFixed(1)+'" y="'+(y-1*fs).toFixed(1)+'" font-size="'+(11*fs).toFixed(1)+'" font-weight="700" text-anchor="middle">'+n+'</text><text x="'+(rect.x+30*fs).toFixed(1)+'" y="'+(y-1*fs).toFixed(1)+'" font-size="'+(13*fs).toFixed(1)+'" font-weight="700" letter-spacing="1.4">'+xesc(title)+'</text>'+(sub?'<text x="'+(rect.x+rect.w)+'" y="'+(y-1*fs).toFixed(1)+'" font-size="'+(10*fs).toFixed(1)+'" text-anchor="end" letter-spacing="1" opacity="0.7">'+xesc(sub)+'</text>':'')+'<line x1="'+rect.x+'" y1="'+(y+6*fs).toFixed(1)+'" x2="'+(rect.x+rect.w)+'" y2="'+(y+6*fs).toFixed(1)+'" stroke="'+ink+'" stroke-width="0.8"/></g>');}
 var INF=model.info||{},title=o.title||INF.title||'CUBE MAZE STUDIO',sub=o.subtitle||INF.subtitle||((o.modeName||'').toUpperCase()+'  ·  SEED '+model.settings.seed);
 sheetHead(out,D,bg,line,M,title);
 var x0=M+18,y0=M+18,iw=W-2*M-36,ih=H-2*M-36,LB=44*fs,land=W>=H,R={};
 var tall=H/W>1.7,tbH=Math.round((tall?300:(INF.author||INF.client||INF.project||INF.notes)?250:210)*fs),tbW;
 if(tall){/* phone ratio: everything stacked in one column */
  tbH=Math.round(ih*.2);var mh2=Math.round(ih*(showP?.4:.6));R.main={x:x0,y:y0,w:iw,h:mh2-LB};var y2=y0+mh2;
  if(showE){var eh3=Math.round(ih*.13),ew3=(iw-16)/2;R.e1={x:x0,y:y2,w:ew3,h:eh3-LB};R.e2={x:x0+ew3+16,y:y2,w:ew3,h:eh3-LB};y2+=eh3;}
  tbW=iw;R.tb={x:x0,y:y0+ih-tbH,w:tbW,h:tbH};R.plans={x:x0,y:y2,w:iw,h:Math.max(40,y0+ih-tbH-y2-30*fs)};
 }else if(land){
  tbW=Math.round(iw*.3);var leftW=iw-tbW-26,eh=showE?Math.round(ih*.25):0;
  R.main={x:x0,y:y0,w:leftW,h:ih-eh-(showE?LB:0)-LB};
  if(showE){var ew=(leftW-24)/2;R.e1={x:x0,y:y0+R.main.h+LB+8,w:ew,h:eh-12};R.e2={x:x0+ew+24,y:R.e1.y,w:ew,h:R.e1.h};}
  R.tb={x:x0+leftW+26,y:y0+ih-tbH,w:tbW,h:tbH};R.plans={x:R.tb.x,y:y0,w:tbW,h:ih-tbH-34*fs};
 }else{
  var mh=Math.round(ih*(showE&&showP?.46:showE||showP?.58:.78));
  R.main={x:x0,y:y0,w:iw,h:mh-LB};var yy=y0+mh;
  if(showE){var eh2=Math.round(ih*.16),ew2=(iw-24)/2;R.e1={x:x0,y:yy,w:ew2,h:eh2-LB};R.e2={x:x0+ew2+24,y:yy,w:ew2,h:eh2-LB};yy+=eh2;}
  tbW=Math.round(iw*.36);R.tb={x:x0+iw-tbW,y:y0+ih-tbH,w:tbW,h:tbH};R.plans={x:x0,y:yy,w:iw-tbW-24,h:y0+ih-yy-10};
 }
 var ex=V.explode||0,exploded=levels>1&&ex<.3?1.1:ex;
 var scM=buildScene(model,opts({yaw:V.yaw,pitch:V.pitch,explode:levels>1?exploded:0,overlays:o.overlays,section:V.section}));
 placeS(out,scM,st,rO,R.main,Math.min(70,fitUnitS(scM,R.main.w-20,R.main.h-20)));
 label(R.main,(levels>1?'EXPLODED ':'')+'AXONOMETRIC','VIEW '+Math.round(V.yaw==null?45:V.yaw)+'° / '+Math.round(V.pitch==null?35:V.pitch)+'°  ·  NTS');
 if(showE){var sF=buildScene(model,opts({yaw:0,pitch:0,cutaway:false})),sS=buildScene(model,opts({yaw:90,pitch:0,cutaway:false})),uE=Math.min(fitUnitS(sF,R.e1.w-10,R.e1.h-10),fitUnitS(sS,R.e2.w-10,R.e2.h-10),70);
  placeS(out,sF,st,rO,R.e1,uE);label(R.e1,'FRONT ELEVATION','NTS');placeS(out,sS,st,rO,R.e2,uE);label(R.e2,'SIDE ELEVATION','NTS');}
 if(showP&&R.plans.h>60){
  var cols=nL<=1?1:(land?(nL<=2?1:2):(nL<=2?2:3)),rows=Math.ceil(nL/cols),cw=(R.plans.w-(cols-1)*18)/cols,chh=R.plans.h/rows-LB,plans=[],uP=70;
  for(var k=0;k<nL;k++){var scP=buildScene(model,opts({yaw:0,pitch:90,section:k,only:k,cutaway:false,columns:false}));plans.push(scP);uP=Math.min(uP,fitUnitS(scP,cw-8,chh-8));}
  plans.forEach(function(scP,k){var c=k%cols,r=Math.floor(k/cols),rect={x:R.plans.x+c*(cw+18),y:R.plans.y+r*(chh+LB),w:cw,h:chh};placeS(out,scP,st,rO,rect,uP);label(rect,'LEVEL '+(k+1)+' PLAN',k===0?'NTS':'');});
  var sbY=R.tb.y-22*fs,seg=uP;if(seg*4<R.tb.w*.6){out.push('<g font-family="'+font+'" font-size="'+(9*fs).toFixed(1)+'" fill="'+ink+'">');for(var i=0;i<4;i++)out.push('<rect x="'+(R.tb.x+i*seg).toFixed(1)+'" y="'+sbY.toFixed(1)+'" width="'+seg.toFixed(1)+'" height="5" fill="'+(i%2?bg:ink)+'" stroke="'+ink+'" stroke-width="0.8"/>');out.push('<text x="'+(R.tb.x+4*seg+8).toFixed(1)+'" y="'+(sbY+6).toFixed(1)+'">4 MODULES</text></g>');}
 }
 var tb=R.tb,S2=o.stats,tf=Math.min(tall?fs*1.4:fs,tb.w/520);
 out.push('<g font-family="'+font+'" fill="'+ink+'"><rect x="'+tb.x+'" y="'+tb.y+'" width="'+tb.w+'" height="'+tb.h+'" fill="none" stroke="'+line+'" stroke-width="1.4"/>');
 out.push('<text x="'+(tb.x+16)+'" y="'+(tb.y+34*tf).toFixed(1)+'" font-size="'+(22*tf).toFixed(1)+'" font-weight="700" letter-spacing="'+(3*tf).toFixed(1)+'">'+xesc(title)+'</text>');
 out.push('<text x="'+(tb.x+16)+'" y="'+(tb.y+56*tf).toFixed(1)+'" font-size="'+(12*tf).toFixed(1)+'" letter-spacing="1.2">'+xesc(sub)+'</text>');
 out.push('<line x1="'+tb.x+'" y1="'+(tb.y+70*tf).toFixed(1)+'" x2="'+(tb.x+tb.w)+'" y2="'+(tb.y+70*tf).toFixed(1)+'" stroke="'+line+'" stroke-width="0.8"/>');
 var rowsT=[['ROOMS',model.rooms.length],['LEVELS',levels],['GRID',model.settings.grid+' × '+model.settings.grid],['FOOTPRINT',(o.footprintName||'Square').toUpperCase()]];
 if(S2)rowsT.push(['ROUTE',S2.rooms+' rooms · '+S2.stairs+' stairs'+(S2.ladders?' · '+S2.ladders+' ladder'+(S2.ladders===1?'':'s'):'')],['DIFFICULTY',S2.difficulty+' / 10']);
 if(INF.author)rowsT.push(['DRAWN BY',INF.author]);if(INF.client)rowsT.push(['CLIENT',INF.client]);if(INF.project)rowsT.push(['PROJECT NO.',INF.project]);
 rowsT.push(['DATE',INF.date||o.date||''],['SHEET',(PAPERS[o.paper]||PAPERS.A3).name+' · A-101']);
 var noteH=INF.notes?30*tf:0,rh=Math.min(28*tf,(tb.h-80*tf-noteH)/Math.ceil(rowsT.length/2));
 if(INF.notes){var nt=INF.notes.replace(/\s+/g,' '),maxc=Math.max(20,Math.floor(tb.w/(6.2*tf))),l1=nt.slice(0,maxc),l2=nt.length>maxc?nt.slice(maxc,maxc*2-1)+(nt.length>maxc*2-1?'…':''):'';out.push('<text x="'+(tb.x+16)+'" y="'+(tb.y+tb.h-noteH+4*tf).toFixed(1)+'" font-size="'+(9.5*tf).toFixed(1)+'" opacity="0.85">'+xesc(l1)+'</text>'+(l2?'<text x="'+(tb.x+16)+'" y="'+(tb.y+tb.h-noteH+16*tf).toFixed(1)+'" font-size="'+(9.5*tf).toFixed(1)+'" opacity="0.85">'+xesc(l2)+'</text>':''));}
 rowsT.forEach(function(rw,i){var cx=tb.x+16+(i%2)*(tb.w/2-6),cy=tb.y+92*tf+Math.floor(i/2)*rh;out.push('<text x="'+cx.toFixed(1)+'" y="'+cy.toFixed(1)+'" font-size="'+(8.5*tf).toFixed(1)+'" letter-spacing="1.2" opacity="0.7">'+rw[0]+'</text><text x="'+cx.toFixed(1)+'" y="'+(cy+13*tf).toFixed(1)+'" font-size="'+(12*tf).toFixed(1)+'" font-weight="600">'+xesc(rw[1])+'</text>');});
 var nx=tb.x+tb.w-34*tf,ny=tb.y+34*tf;out.push('<g transform="translate('+nx.toFixed(1)+' '+ny.toFixed(1)+') scale('+tf.toFixed(3)+')"><circle r="16" fill="none" stroke="'+ink+'" stroke-width="1"/><path d="M0 -13 L6 8 L0 4 L-6 8 Z" fill="'+ink+'"/><text y="-20" font-size="10" font-weight="700" text-anchor="middle">N</text></g>');
 out.push('</g></svg>');
 return out.join('\n');
}
var PUZZLE_ST={name:'Puzzle',bg:'#ffffff',line:'#111111',tones:['#ffffff','#f3f3f3','#e8e8e8','#dddddd','#d2d2d2'],poche:'#111111',grid:'rgba(0,0,0,0.08)',shadow:null,label:'#111111',sel:'rgba(0,0,0,0)',selLine:'#111111',route:'#d6331f',trail:'#1f6fd6',glass:'#ffffff'};
function makePuzzle(model,solved,o){
 o=o||{};var answer=!!o.answer,D=paperDims(o.paper||'Letter','portrait'),W=D.W,H=D.H,M=36,st=PUZZLE_ST,ink='#111111',font='Helvetica, Arial, sans-serif',out=[],fs=W/1188;
 var levels=model.rooms.reduce(function(a,r){return Math.max(a,r.z+r.h);},1),nL=Math.min(12,levels);
 var INF=model.info||{},title=(o.title||INF.title||'CUBE MAZE')+'  No. '+String(model.settings.seed).toUpperCase();
 sheetHead(out,D,'#ffffff',ink,M,title+(answer?' answer key':''));
 out.push('<g font-family="'+font+'" fill="'+ink+'">');
 out.push('<text x="'+(M+24)+'" y="'+(M+58*fs).toFixed(1)+'" font-size="'+(34*fs).toFixed(1)+'" font-weight="800" letter-spacing="'+(2*fs).toFixed(1)+'">'+xesc(title)+'</text>');
 if(answer)out.push('<text x="'+(W-M-24)+'" y="'+(M+58*fs).toFixed(1)+'" font-size="'+(20*fs).toFixed(1)+'" font-weight="800" text-anchor="end" fill="'+st.route+'" letter-spacing="2">ANSWER KEY</text>');
 var S2=solved&&solved.ok?solved.stats:null,d=S2?S2.difficulty:0,boxes='';for(var i=0;i<10;i++)boxes+='<rect x="'+(M+24+i*16*fs).toFixed(1)+'" y="'+(M+76*fs).toFixed(1)+'" width="'+(12*fs).toFixed(1)+'" height="'+(12*fs).toFixed(1)+'" fill="'+(i<d?ink:'none')+'" stroke="'+ink+'" stroke-width="1"/>';
 out.push(boxes+'<text x="'+(M+24+166*fs).toFixed(1)+'" y="'+(M+87*fs).toFixed(1)+'" font-size="'+(13*fs).toFixed(1)+'" font-weight="600">DIFFICULTY '+d+' / 10'+(S2?'  ·  '+levels+' LEVEL'+(levels>1?'S':'')+'  ·  '+model.rooms.length+' ROOMS':'')+'</text>');
 out.push('<text x="'+(M+24)+'" y="'+(M+116*fs).toFixed(1)+'" font-size="'+(14*fs).toFixed(1)+'">'+(answer?'The shortest route from S to G is drawn in red'+(S2?': '+S2.rooms+' rooms, '+S2.stairs+' stair'+(S2.stairs===1?'':'s')+(S2.ladders?', '+S2.ladders+' ladder'+(S2.ladders===1?'':'s'):'')+'.':'.'):'Find a route from S to G. Walk through doorways; UP and DN mark stairs and ladders to the next or previous level, which appear at the same spot on that level’s plan.')+'</text>');
 out.push('</g>');
 var top=M+140*fs,bottom=H-M-40*fs,iw=W-2*M-48,cols=H/W>1.7?(nL<=2?1:2):nL<=1?1:nL<=4?2:3,rows=Math.ceil(nL/cols),LB=40*fs,cw=(iw-(cols-1)*24)/cols,chh=(bottom-top)/rows-LB,uP=200,plans=[];
 var marksAll=[];if(solved&&solved.start){marksAll.push({p:solved.sPt,kind:'start'},{p:solved.gPt,kind:'goal'});}
 (model.links||[]).forEach(function(L){if(!isVert(L)&&!isPad(L))return;marksAll.push({p:[L.x+.5,L.y+.5,L.z+.1],kind:'up'},{p:[L.x+.5,L.y+.5,L.z+1.1],kind:'dn'});});
 for(var k=0;k<nL;k++){var sc=buildScene(model,{yaw:0,pitch:90,section:k,only:k,cutaway:false,columns:false,details:false,openings:solved?solved.openings:null,noOcc:true,overlays:{route:answer&&solved&&solved.ok?solved.pts:null,marks:marksAll}});plans.push(sc);uP=Math.min(uP,fitUnitS(sc,cw-12,chh-12));}
 var rO={hier:true,cut:'solid',raw:true,lw:1.4,edges:true,transparent:true,bg:'#ffffff',pad:0};
 plans.forEach(function(sc,k){var c=k%cols,r=Math.floor(k/cols),rect={x:M+24+c*(cw+24),y:top+r*(chh+LB),w:cw,h:chh};placeS(out,sc,st,rO,rect,uP);
  out.push('<g font-family="'+font+'" fill="'+ink+'"><text x="'+rect.x+'" y="'+(rect.y+rect.h+24*fs).toFixed(1)+'" font-size="'+(14*fs).toFixed(1)+'" font-weight="700" letter-spacing="1.5">LEVEL '+(k+1)+'</text><line x1="'+rect.x+'" y1="'+(rect.y+rect.h+32*fs).toFixed(1)+'" x2="'+(rect.x+rect.w)+'" y2="'+(rect.y+rect.h+32*fs).toFixed(1)+'" stroke="'+ink+'" stroke-width="0.8"/></g>');});
 out.push('<text x="'+(W/2)+'" y="'+(H-M-14*fs).toFixed(1)+'" font-family="'+font+'" font-size="'+(10*fs).toFixed(1)+'" text-anchor="middle" fill="'+ink+'" opacity="0.6">'+xesc([INF.author?'By '+INF.author:'',INF.date||''].filter(Boolean).join(' · ')+(INF.author||INF.date?' · ':''))+'Cube Maze Studio · '+xesc(o.modeName||'')+(answer?'':' · answer key on the next sheet')+'</text>');
 out.push('</svg>');return out.join('\n');
}
/* ---------------- GIF ENCODER (LZW, global palette, looping) ---------------- */
function gifEncode(w,h,frames,palette,delayCs){
 var out=[],i;function b(x){out.push(x&255);}function w16(x){b(x);b(x>>8);}function str(t){for(var k=0;k<t.length;k++)b(t.charCodeAt(k));}
 var n=1;while((1<<n)<palette.length/3)n++;n=Math.max(1,n);var size=1<<n;
 str('GIF89a');w16(w);w16(h);b(0x80|((n-1)<<4)|(n-1));b(0);b(0);
 for(i=0;i<size*3;i++)b(i<palette.length?palette[i]:0);
 b(0x21);b(0xFF);b(11);str('NETSCAPE2.0');b(3);b(1);w16(0);b(0);
 var minCode=Math.max(2,n);
 frames.forEach(function(px){
  b(0x21);b(0xF9);b(4);b(4);w16(delayCs);b(0);b(0);
  b(0x2C);w16(0);w16(0);w16(w);w16(h);b(0);b(minCode);
  var clear=1<<minCode,eoi=clear+1,codeSize=minCode+1,next=eoi+1,dict=new Map(),data=[],cur=0,bits=0,clearFlag=false;
  function emit(code){cur|=code<<bits;bits+=codeSize;while(bits>=8){data.push(cur&255);cur>>>=8;bits-=8;}
   if(clearFlag){codeSize=minCode+1;clearFlag=false;}else if(next>(1<<codeSize)-1&&codeSize<12)codeSize++;}
  emit(clear);var prefix=px[0];
  for(var k=1;k<px.length;k++){var c=px[k],key=(prefix<<8)|c,hit=dict.get(key);
   if(hit!==undefined){prefix=hit;continue;}
   emit(prefix);
   if(next<4096)dict.set(key,next++);else{dict.clear();next=eoi+1;clearFlag=true;emit(clear);}
   prefix=c;}
  emit(prefix);emit(eoi);if(bits>0)data.push(cur&255);
  for(var o=0;o<data.length;o+=255){var len=Math.min(255,data.length-o);b(len);for(var q=0;q<len;q++)out.push(data[o+q]);}
  b(0);
 });
 b(0x3B);return new Uint8Array(out);
}
function hexRGB(c){if(!c)return null;var m=/^#([0-9a-f]{6})$/i.exec(c);if(m){var v=parseInt(m[1],16);return[v>>16&255,v>>8&255,v&255];}m=/rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);return m?[+m[1],+m[2],+m[3]]:null;}
function stylePalette(st,bg){
 var base=[bg||st.bg,st.line,st.poche,st.route,st.trail,'#ffffff','#f2b134','#1b1c1e'].concat(st.tones||[]).map(hexRGB).filter(Boolean),pal=base.slice(),B=hexRGB(bg||st.bg),Lc=hexRGB(st.line);
 [.15,.3,.45,.6,.75,.9].forEach(function(t){pal.push([0,1,2].map(function(k){return Math.round(B[k]+(Lc[k]-B[k])*t);}));});
 (st.tones||[]).forEach(function(tc){var T=hexRGB(tc);[.35,.65].forEach(function(t){pal.push([0,1,2].map(function(k){return Math.round(T[k]+(Lc[k]-T[k])*t);}));});});
 [st.route,st.trail].forEach(function(c){var C2=hexRGB(c);if(!C2)return;[.4,.7].forEach(function(t){pal.push([0,1,2].map(function(k){return Math.round(B[k]+(C2[k]-B[k])*t);}));});});
 while(pal.length>64)pal.pop();var flat=[];pal.forEach(function(c){flat.push(c[0],c[1],c[2]);});return flat;
}
function quantize(rgba,palette,cache){
 var n=rgba.length/4,out=new Uint8Array(n),P=palette.length/3;
 for(var i=0;i<n;i++){var r=rgba[4*i],g=rgba[4*i+1],b=rgba[4*i+2],key=(r<<16)|(g<<8)|b,hit=cache.get(key);
  if(hit===undefined){var best=0,bd=1e12;for(var p=0;p<P;p++){var dr=r-palette[3*p],dg=g-palette[3*p+1],db=b-palette[3*p+2],d=dr*dr*.3+dg*dg*.59+db*db*.11;if(d<bd){bd=d;best=p;}}hit=best;cache.set(key,hit);}
  out[i]=hit;}
 return out;
}

/* ---------------- 3D MESH EXPORT (GLB / OBJ) ---------------- */
function triPoly(pts,holes,n){
 /* planar polygon (3D) with optional holes -> triangle index list into the merged vertex array */
 var ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]),U=ax>=ay&&ax>=az?1:0,Vv=ax>=ay&&ax>=az?2:(ay>=az?2:1);
 if(!(ax>=ay&&ax>=az)){U=0;Vv=ay>=az?2:1;}
 function p2(p){return[p[U],p[Vv]];}
 function area(r){var a=0;for(var i=0;i<r.length;i++){var p=r[i],q=r[(i+1)%r.length];a+=p.x*q.y-q.x*p.y;}return a/2;}
 var V3=[],id=0;function ring(arr){return arr.map(function(p){var q=p2(p);V3.push(p);return{x:q[0],y:q[1],i:id++};});}
 var outer=ring(pts);if(Math.abs(area(outer))<1e-9)return{v:V3,t:[]};
 if(area(outer)<0)outer.reverse();
 var H=(holes||[]).map(ring).filter(function(h){return Math.abs(area(h))>1e-9;});
 H.forEach(function(h){if(area(h)>0)h.reverse();});
 H.sort(function(a,b){return Math.max.apply(null,b.map(function(p){return p.x;}))-Math.max.apply(null,a.map(function(p){return p.x;}));});
 function segX(a,b,c,d){function o(p,q,r){var v=(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);return v>1e-12?1:v<-1e-12?-1:0;}
  if(a===c||a===d||b===c||b===d)return false;if((a.x===c.x&&a.y===c.y)||(a.x===d.x&&a.y===d.y)||(b.x===c.x&&b.y===c.y)||(b.x===d.x&&b.y===d.y))return false;
  return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0;}
 /* a bridge from outer[k] to M must leave that point into the face, between its two edges. A point a bridge already
    used is in the ring twice, each copy with its own pair of edges; the wrong copy crosses the ring and the ear clipping
    falls back to a fan over the holes (2026-11-20: the star lattice and the wheel window drawn shut) */
 function nbrs(k){var n=outer.length,P=outer[k],A=P,B=P,j;for(j=1;j<n&&A.x===P.x&&A.y===P.y;j++)A=outer[(k-j+n)%n];for(j=1;j<n&&B.x===P.x&&B.y===P.y;j++)B=outer[(k+j)%n];return [A,B];}
 /* the bridge M..P in line with the edge from M or P to any of these points */
 function alongEdge(M,P,Q){var dx=P.x-M.x,dy=P.y-M.y,dl=Math.hypot(dx,dy);for(var q=0;q<Q.length;q++){var o=q<2?M:P,ex=Q[q].x-o.x,ey=Q[q].y-o.y,el=Math.hypot(ex,ey);if(el>0&&Math.abs(dx*ey-dy*ex)<=1e-9*dl*el)return true;}return false;}
 function inWedge(k,M){var AB=nbrs(k),P=outer[k],A=AB[0],B=AB[1];
  var ex=B.x-P.x,ey=B.y-P.y,fx=A.x-P.x,fy=A.y-P.y,dx=M.x-P.x,dy=M.y-P.y,c1=ex*dy-ey*dx,c2=dx*fy-dy*fx;
  return ex*fy-ey*fx>0?(c1>0&&c2>0):(c1>0||c2>0);}
 H.forEach(function(h){
  var mi=0;for(var i=1;i<h.length;i++)if(h[i].x>h[mi].x)mi=i;var M=h[mi];
  var all=[outer].concat(H.filter(function(o){return o!==h;}));
  var cand=outer.map(function(p,k){return{k:k,d:(p.x-M.x)*(p.x-M.x)+(p.y-M.y)*(p.y-M.y),p:p};}).filter(function(c){return c.p.x>=M.x-1e-9;}).sort(function(a,b){return a.d-b.d;});
  if(!cand.length)cand=outer.map(function(p,k){return{k:k,d:(p.x-M.x)*(p.x-M.x)+(p.y-M.y)*(p.y-M.y),p:p};}).sort(function(a,b){return a.d-b.d;});
  var pick=cand[0],got=false,hn=h.length;
  /* first a bridge that runs along no edge at either end: holes in rows (a grid of square cuts) otherwise bridge along
     their own sides, the ring doubles back on itself in a line, no ear is found and the fan covers the holes */
  for(var pass=0;pass<2&&!got;pass++)for(var c=0;c<cand.length;c++){var P=cand[c].p,ok=inWedge(cand[c].k,M)&&(pass>0||!alongEdge(M,P,[h[(mi+hn-1)%hn],h[(mi+1)%hn]].concat(nbrs(cand[c].k))));
   for(var r=0;r<all.length&&ok;r++){var R=all[r];for(var e=0;e<R.length;e++)if(segX(M,P,R[e],R[(e+1)%R.length])){ok=false;break;}}
   for(var e2=0;e2<h.length&&ok;e2++)if(segX(M,P,h[e2],h[(e2+1)%h.length]))ok=false;
   if(ok){pick=cand[c];got=true;break;}}
  var k=pick.k,hr=h.slice(mi).concat(h.slice(0,mi));
  outer=outer.slice(0,k+1).concat(hr,[hr[0],outer[k]],outer.slice(k+1));
 });
 /* ear clipping */
 var T=[],P=outer.slice(),guard=0;
 function cross(a,b,c){return(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
 function inTri(p,a,b,c){return cross(a,b,p)>=-1e-12&&cross(b,c,p)>=-1e-12&&cross(c,a,p)>=-1e-12;}
 while(P.length>3&&guard++<5000){
  var found=false;
  for(var i2=0;i2<P.length;i2++){var a=P[(i2+P.length-1)%P.length],b=P[i2],c2=P[(i2+1)%P.length];
   var cr=cross(a,b,c2);if(cr<=1e-12){if(Math.abs(cr)<=1e-12&&P.length>3&&((b.x-a.x)*(c2.x-b.x)+(b.y-a.y)*(c2.y-b.y))>0){P.splice(i2,1);found=true;break;}continue;}
   var ear=true;for(var j=0;j<P.length;j++){var q=P[j];if(q===a||q===b||q===c2)continue;if((q.x===a.x&&q.y===a.y)||(q.x===b.x&&q.y===b.y)||(q.x===c2.x&&q.y===c2.y))continue;if(inTri(q,a,b,c2)){ear=false;break;}}
   if(ear){T.push(a.i,b.i,c2.i);P.splice(i2,1);found=true;break;}}
  if(!found){/* degenerate leftovers: fan */for(var f=1;f<P.length-1;f++)T.push(P[0].i,P[f].i,P[f+1].i);P=[];break;}
 }
 if(P.length===3&&cross(P[0],P[1],P[2])>1e-12)T.push(P[0].i,P[1].i,P[2].i);
 return{v:V3,t:T};
}
function hexLin(h){h=String(h||'#888').replace('#','');if(h.length===3)h=h.split('').map(function(c){return c+c;}).join('');var r=[0,2,4].map(function(i){var c=parseInt(h.substr(i,2),16)/255;return isFinite(c)?(c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)):.5;});return r;}
function solidHex(c,fb){return/^#[0-9a-f]{3,6}$/i.test(c||'')?c:fb;}
function buildMesh(model,st,o){
 o=o||{};var unit=o.unit||3;
 var els=buildScene(model,{yaw:45,pitch:35,cutaway:false,section:99,roofs:o.roofs&&o.roofs.has?o.roofs:o.roofs!==false,columns:o.columns!==false,details:o.details!==false,tiles:false,hallMode:o.hallMode,hallWidth:o.hallWidth,doorWidth:o.doorWidth,openings:o.openings,fullOpen:!!o.roundOpen/* THE ROUND BORE: its door cubes full width, as drawn; the doorway itself stays square to the walker */,cull:false,raw3d:true});
 var tones=(st&&st.tones)||['#eeeeee','#cccccc','#aaaaaa','#888888','#666666'];
 var MAT={},order=[];
 function mat(key,name,col,alpha){if(!MAT[key]){MAT[key]={name:name,col:col,alpha:alpha==null?1:alpha,pos:[],nrm:[],idx:[],det:[]};order.push(key);}return MAT[key];}
 var tris=0;
 els.forEach(function(e){e.f.forEach(function(f){
  var m;
  if(f.ghost)m=mat('lid','Lid','#000000');/* a roof cut's lid: the walker's, never exported (meshToGLB, meshToOBJ) */
  else if(f.t===6)m=mat('glass','Glass',solidHex(st&&(st.glass||st.tint),'#9fc4d8'),.35);
  else if(f.t===5)m=mat('cut','Cut',solidHex(st&&st.poche,'#333333'));
  else if(f.guard)m=mat('guard','Guard',solidHex(st&&st.line,'#222222'));
  else if(f.lite)m=mat('rail','Rail',solidHex(st&&st.line,'#222222'));
  else if(f.low)m=mat('parapet','Parapet',solidHex(tones[0],'#eeeeee'));/* a stair's low walls: solid to the walker from the ankle up, as a guard rail (makeWalker) */
  else if(f.auto)m=mat('struct','Structure',solidHex(tones[0],'#eeeeee'));
  else m=mat('t'+f.t,['Floor','Wall','Tread','Riser','Stringer'][f.t]||('Tone '+f.t),solidHex(tones[f.t],'#bbbbbb'));
  var r=triPoly(f.w,f.h,f.n);if(!r.t.length)return;
  var base=m.pos.length/3;
  r.v.forEach(function(p){m.pos.push(p[0]*unit,p[2]*unit,-p[1]*unit);m.nrm.push(f.n[0],f.n[2],-f.n[1]);});
  for(var i=0;i<r.t.length;i+=3){
   var A=r.v[r.t[i]],B=r.v[r.t[i+1]],Cc=r.v[r.t[i+2]],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=Cc[0]-A[0],vy=Cc[1]-A[1],vz=Cc[2]-A[2];
   var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,dt=nx*f.n[0]+ny*f.n[1]+nz*f.n[2];
   if(dt>=0)m.idx.push(base+r.t[i],base+r.t[i+1],base+r.t[i+2]);else m.idx.push(base+r.t[i],base+r.t[i+2],base+r.t[i+1]);m.det.push((f.det&1)?1:0/* det 1 and 3 (RELIEF) are decoration to the walker */);tris++;}
 });});
 var ramps=[];(model.links||[]).forEach(function(L){if(L.kind!=='stair')return;if(stairTurn(L)){ramps.push.apply(ramps,stairDogRamps(L));return;}/* A TURN AT A LANDING: three, run 1, the landing, run 2 */var ax=(L.dir|0)<2?'x':'y',sg=(L.dir|0)%2===0?1:-1,w0=L.side?.54:.06,w1=w0+.4;var S=stairSpan(L,model.settings&&model.settings.arch);function P(u,w){var q=S.ra+u*(S.rb-S.ra),a=sg>0?q:1-q;return ax==='x'?[L.x+a,L.y+w,L.z+u]:[L.x+w,L.y+a,L.z+u];}ramps.push([P(0,w0),P(1,w0),P(1,w1),P(0,w1)]);});
 var route=null;if(o.route&&o.route.length>1)route=o.route.map(function(p){return[p[0]*unit,(p[2]+.06)*unit,-p[1]*unit];});
 return{mats:order.map(function(k){return MAT[k];}),tris:tris,route:route,unit:unit,ramps:ramps,blocks:els.blocks||[],roofBusy:els.roofBusy||[]/* THE SPIRE */,roofNo:els.roofNo||[]/* ROOFS AND THE TOP FLOOR: domed roofs, nothing put on them */,floors:els.floors||[]/* floor only the walker has (a dome's terraces, ROOF CROWNS) */,fw:els.fw||[]/* FLOORW: the floor pieces built */,drafts:els.drafts||[]/* THE UPDRAFT: a crown's lift zones, {cx,cy,r,rh,z0,zh,z1} (makeWalker draftAt) */,pools:els.pools||[]/* THE STILL COURT: its water, for the page's mirror */};
}
function meshToGLB(mesh,title){
 var bin=[],bufLen=0,views=[],accs=[],meshes=[],nodes=[],materials=[];
 function addView(arr,Type,target){var b=new Type(arr),bytes=new Uint8Array(b.buffer),pad=(4-bytes.length%4)%4;views.push({buffer:0,byteOffset:bufLen,byteLength:bytes.length,target:target});bin.push(bytes);if(pad)bin.push(new Uint8Array(pad));bufLen+=bytes.length+pad;return views.length-1;}
 function mm(a){var mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(var i=0;i<a.length;i+=3)for(var k=0;k<3;k++){mn[k]=Math.min(mn[k],a[i+k]);mx[k]=Math.max(mx[k],a[i+k]);}return[mn,mx];}
 mesh.mats.forEach(function(m){if(!m.idx.length||m.name==='Lid')return;
  var c=hexLin(m.col);materials.push({name:m.name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[c[0],c[1],c[2],m.alpha],metallicFactor:0,roughnessFactor:m.alpha<1?.1:.85}});if(m.alpha<1)materials[materials.length-1].alphaMode='BLEND';
  var b=mm(m.pos),pv=addView(m.pos,Float32Array,34962),nv=addView(m.nrm,Float32Array,34962),iv=addView(m.idx,Uint32Array,34963);
  accs.push({bufferView:pv,componentType:5126,count:m.pos.length/3,type:'VEC3',min:b[0],max:b[1]});var pa=accs.length-1;
  accs.push({bufferView:nv,componentType:5126,count:m.nrm.length/3,type:'VEC3'});var na=accs.length-1;
  accs.push({bufferView:iv,componentType:5125,count:m.idx.length,type:'SCALAR'});var ia=accs.length-1;
  meshes.push({name:m.name,primitives:[{attributes:{POSITION:pa,NORMAL:na},indices:ia,material:materials.length-1}]});nodes.push({name:m.name,mesh:meshes.length-1});});
 if(mesh.route){var rp=[];mesh.route.forEach(function(p){rp.push(p[0],p[1],p[2]);});var b2=mm(rp),rv=addView(rp,Float32Array,34962);
  accs.push({bufferView:rv,componentType:5126,count:rp.length/3,type:'VEC3',min:b2[0],max:b2[1]});materials.push({name:'Route',pbrMetallicRoughness:{baseColorFactor:hexLin('#e4572e').concat([1]),metallicFactor:0,roughnessFactor:1}});
  meshes.push({name:'Route',primitives:[{attributes:{POSITION:accs.length-1},mode:3,material:materials.length-1}]});nodes.push({name:'Route',mesh:meshes.length-1});}
 var gl={asset:{version:'2.0',generator:'Cube Maze Studio'},scene:0,scenes:[{name:title||'Cube maze',nodes:nodes.map(function(n,i){return i;})}],nodes:nodes,meshes:meshes,materials:materials,accessors:accs,bufferViews:views,buffers:[{byteLength:bufLen}]};
 var js=new TextEncoder().encode(JSON.stringify(gl)),jpad=(4-js.length%4)%4,total=12+8+js.length+jpad+8+bufLen;
 var out=new Uint8Array(total),dv=new DataView(out.buffer),off=0;
 dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);off=12;
 dv.setUint32(off,js.length+jpad,true);dv.setUint32(off+4,0x4E4F534A,true);off+=8;out.set(js,off);off+=js.length;for(var i=0;i<jpad;i++)out[off++]=0x20;
 dv.setUint32(off,bufLen,true);dv.setUint32(off+4,0x004E4942,true);off+=8;bin.forEach(function(b){out.set(b,off);off+=b.length;});
 return out;
}
function meshToOBJ(mesh,title){
 var o=['# Cube Maze Studio · '+(title||'cube maze'),'# units: metres (1 cell = '+mesh.unit+' m), Y up','mtllib cube-maze.mtl'],mtl=['# Cube Maze Studio materials'],vo=1;
 function f4(x){return(Math.round(x*1e4)/1e4).toString();}
 mesh.mats.forEach(function(m){if(!m.idx.length||m.name==='Lid')return;var nm=m.name.replace(/\s+/g,'_'),c=hexLin(m.col).map(function(x){return Math.pow(x,1/2.2);});
  mtl.push('newmtl '+nm,'Kd '+c.map(f4).join(' '),'Ka 0 0 0','Ks 0 0 0','d '+m.alpha,'illum 1','');
  o.push('o '+nm,'usemtl '+nm);
  for(var i=0;i<m.pos.length;i+=3)o.push('v '+f4(m.pos[i])+' '+f4(m.pos[i+1])+' '+f4(m.pos[i+2])+' '+c.map(f4).join(' '));
  for(i=0;i<m.nrm.length;i+=3)o.push('vn '+f4(m.nrm[i])+' '+f4(m.nrm[i+1])+' '+f4(m.nrm[i+2]));
  for(i=0;i<m.idx.length;i+=3){var a=m.idx[i]+vo,b=m.idx[i+1]+vo,cc=m.idx[i+2]+vo;o.push('f '+a+'//'+a+' '+b+'//'+b+' '+cc+'//'+cc);}
  vo+=m.pos.length/3;});
 if(mesh.route){o.push('o Route');mesh.route.forEach(function(p){o.push('v '+p.map(f4).join(' '));});var l='l';for(var i=0;i<mesh.route.length;i++)l+=' '+(vo+i);o.push(l);}
 return{obj:o.join('\n')+'\n',mtl:mtl.join('\n')+'\n'};
}
/* ---------------- WALKTHROUGH PHYSICS ---------------- */
/* The first-person walker. The body is a circle of radius R tested against the whole part of every wall that overlaps its
   height. Walls push it out and it slides along them, so there is no "inside a wall" state. Stepping off any edge is allowed
   and the fall slides down the face below. Patches of floor that could be dropped onto and never left are found once, when
   the walker is built, and cannot be entered. test/walktest.cjs floods whole generated mazes with it (npm run walktest). */
function makeWalker(mesh,o){
 o=o||{};var u=mesh.unit||1,G=.5,STEP=o.step||.3,R=o.radius||.08,HEAD=.55,ZTOP=0,FLO=new Map(),CEI=new Map(),SOL=new Map(),SIL=new Map(),bx=[1e9,1e9,-1e9,-1e9],TOPS=[],TSLAB=o.model&&o.model.settings&&o.model.settings.slab!=null?clampF(o.model.settings.slab,.03,.35):.1;
 function add(M,t,x0,y0,x1,y1){for(var i=Math.floor(x0/G);i<=Math.floor(x1/G);i++)for(var j=Math.floor(y0/G);j<=Math.floor(y1/G);j++){var k=i+','+j,a=M.get(k);if(!a)M.set(k,a=[]);a.push(t);}}
 mesh.mats.forEach(function(m){if(m.name==='Rail'||m.name==='Riser'||(m.name==='Glass'&&o.glassWalls===false))return;var isG=m.name==='Guard'||m.name==='Parapet';
  for(var i=0;i<m.idx.length;i+=3){if(m.det&&m.det[i/3])continue;var P=[],k;for(k=0;k<3;k++){var a=m.idx[i+k]*3;P.push([m.pos[a]/u,-m.pos[a+2]/u,m.pos[a+1]/u]);}
   var n0=m.idx[i]*3,nz=m.nrm[n0+1],nx=m.nrm[n0],ny=-m.nrm[n0+2],nl=Math.sqrt(nx*nx+ny*ny);
   var x0=Math.min(P[0][0],P[1][0],P[2][0]),x1=Math.max(P[0][0],P[1][0],P[2][0]),y0=Math.min(P[0][1],P[1][1],P[2][1]),y1=Math.max(P[0][1],P[1][1],P[2][1]);
   bx[0]=Math.min(bx[0],x0);bx[1]=Math.min(bx[1],y0);bx[2]=Math.max(bx[2],x1);bx[3]=Math.max(bx[3],y1);
   var t={p:P,z0:Math.min(P[0][2],P[1][2],P[2][2]),z1:Math.max(P[0][2],P[1][2],P[2][2]),nx:nl>1e-6?nx/nl:1,ny:nl>1e-6?ny/nl:0,x0:x0-R,y0:y0-R,x1:x1+R,y1:y1+R,gl:m.name==='Glass'};
   if(isG){t.g=1;add(SOL,t,x0-R,y0-R,x1+R,y1+R);continue;}
   if(nz>.7){/* the top of a wall or a sill is not somewhere to stand: a thin strip that is not at a floor level */
    var thin=Math.min(x1-x0,y1-y0)<.12&&(m.name==='Structure'||m.name==='Floor')&&Math.abs(t.z1-Math.round(t.z1))>.02;if(!thin){add(FLO,t,x0,y0,x1,y1);if(t.z1>ZTOP)ZTOP=t.z1;}
    else if(o.tops&&t.z1-t.z0<1e-6&&Math.abs(t.z1+TSLAB-Math.round(t.z1+TSLAB))<.02)TOPS.push(t);
    else if(t.z1-t.z0<1e-6)add(SIL,t,x0,y0,x1,y1);/* kept apart for vault: a sill is one of these with a lintel over it */}else if(nz<-.7)add(CEI,t,x0,y0,x1,y1);else if(Math.abs(nz)<.3)add(SOL,t,x0-R,y0-R,x1+R,y1+R);}});
 (mesh.floors||[]).forEach(function(P){add(FLO,{p:P,z0:Math.min(P[0][2],P[1][2],P[2][2]),z1:Math.max(P[0][2],P[1][2],P[2][2])},Math.min(P[0][0],P[1][0],P[2][0]),Math.min(P[0][1],P[1][1],P[2][1]),Math.max(P[0][0],P[1][0],P[2][0]),Math.max(P[0][1],P[1][1],P[2][1]));});/* ROOF CROWNS: a dome's terraces */
 if(o.ramps)(mesh.ramps||[]).forEach(function(q){[[q[0],q[1],q[2]],[q[0],q[2],q[3]]].forEach(function(P){var t={p:P,z0:Math.min(P[0][2],P[1][2],P[2][2]),z1:Math.max(P[0][2],P[1][2],P[2][2]),ramp:1};add(FLO,t,Math.min(P[0][0],P[1][0],P[2][0]),Math.min(P[0][1],P[1][1],P[2][1]),Math.max(P[0][0],P[1][0],P[2][0]),Math.max(P[0][1],P[1][1],P[2][1]));});});
 /* ladders: the hatch counts as floor, so nobody falls through it; you climb through it instead */
 var LADS=o.model?(o.model.links||[]).filter(function(l){if(l.gone)return false;/* ONE STEP UP: not built */return l.kind==='ladder';}).map(function(l){var I=ladderInfo(l);return{x:I.stand[0],y:I.stand[1],z:l.z,into:I.into,h:I.hatch,sp:l.spiral?1:0/* a spiral stair: no climb by touch (index.html, povStep) */};}):[];
 LADS.forEach(function(q){var h=q.h,z=q.z+1,pa=[h[0],h[1],z],pb=[h[2],h[1],z],pc=[h[2],h[3],z],pd=[h[0],h[3],z];[[pa,pb,pc],[pa,pc,pd]].forEach(function(P){add(FLO,{p:P,z0:z,z1:z,hatch:1},h[0],h[1],h[2],h[3]);});});
 /* the ladder at this spot. Where one ladder stands on top of another you are at the top of one and the foot of the next:
    want > 0 asks for the one going up, want < 0 for the one going down, and 'both' says there are two. */
 function ladderAt(s,want){var up=null,dn=null;for(var i=0;i<LADS.length;i++){var q=LADS[i],dz=s.z-q.z;if(Math.abs(s.x-q.x)<.2&&Math.abs(s.y-q.y)<.2&&(Math.abs(dz)<.06||Math.abs(dz-1)<.06)){var r={x:q.x,y:q.y,z:q.z,into:q.into,top:dz>.5,sp:q.sp};if(r.top){if(!dn)dn=r;}else if(!up)up=r;}}
  var pick=want<0?(dn||up):(up||dn);if(pick&&up&&dn)pick.both=true;return pick;}
 function cellOf(x,y){return Math.floor(x/G)+','+Math.floor(y/G);}
 /* jump pads: standing on the plate gives the launch (speed up, and along the pad's direction) */
 var PADS=o.model?(o.model.links||[]).filter(isPad).map(function(l){var d=STAIR_DV[l.dir|0];return{x:l.x+.5,y:l.y+.5,z:l.z,vx:d[0]*PAD.vh,vy:d[1]*PAD.vh};}):[];
 function padAt(s){for(var i=0;i<PADS.length;i++){var q=PADS[i];if(Math.abs(s.z-q.z)<.07&&Math.abs(s.x-q.x)<PAD.r&&Math.abs(s.y-q.y)<PAD.r)return{x:q.x,y:q.y,vx:q.vx,vy:q.vy,vz:PAD.vz};}return null;}
 /* THE UPDRAFT (the windcatcher, app/pieces/landmarks.js): a shaft whose air carries you up. The zone a body's middle is
    in: the shaft (r each way from cx,cy) from its floor (z0) to the cap's underside (zh), and over that the hole in the
    cap (rh), up to a little over the height it holds you at (z1), so a body falling back in is caught. The walker itself
    never rides it (the solver does not know it); the game does, in povStep (app/index.html) */
 var DRAFTS=mesh.drafts||[];
 function draftAt(s){for(var i=0;i<DRAFTS.length;i++){var q=DRAFTS[i],h=s.z<q.zh-.02?q.r:q.rh;if(s.z>q.z0-.05&&s.z<q.z1+.6&&Math.abs(s.x-q.cx)<h&&Math.abs(s.y-q.cy)<h)return q;}return null;}
 var LIFTS=o.model?(o.model.rooms||[]).filter(function(r){return r.kind!=='void'&&r.h>1&&(!r.nolift||(o.patLift&&r.shaft));}):[];/* r.nolift: a tall room that is not a lift (ONE STEP UP, every well). o.patLift: the Paternoster's shaft woken, ridden as a lift (test/walktest.cjs; the game rides it by script) */
 function inTri(t,x,y){var a=t.p[0],b=t.p[1],c=t.p[2],d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<1e-12)return null;
  var l1=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d,l2=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d,l3=1-l1-l2;if(l1<-1e-6||l2<-1e-6||l3<-1e-6)return null;return l1*a[2]+l2*b[2]+l3*c[2];}
 /* the open ground around the building. With outside:false there is none: only real floor can be stood on, so an open
    edge cannot be stepped off and nobody ends up outside (the game runs this way) */
 var M=2.5,inGround=o.outside===false?function(){return false;}:function(x,y){return x>bx[0]-M&&x<bx[2]+M&&y>bx[1]-M&&y<bx[3]+M;};
 var PLATS=[];/* PLATFORMS: pieces of floor that come and go in a run (a falling tile, the plate of a pit): {x0,y0,x1,y1,z}, set every tick with setPlats */
 var PLAT=null;/* the lift platform: one cube of floor at the level you rode it to, inside a multi-storey room */
 var PITS=null;/* ground cells (a tenth of a cube) that can be fallen into and never left; set at the end */
 var PG=.1,SAFE=null/* the floor that is fine, a byte a cell: {i0,j0,nx,ny,nl,g}, see safeAt */,FTOP=0;/* FTOP: the floor floorAt last found was the top of a wall */
 function floorAt(x,y,feet,stp){var S=stp==null?STEP:stp,best=null,a=FLO.get(cellOf(x,y));
  if(inGround(x,y)&&feet+S>=0)best=0;
  FTOP=0;if(a)for(var i=0;i<a.length;i++){var t=a[i];if(t.z0>feet+S)continue;var z=inTri(t,x,y);if(z!=null&&z<=feet+S&&(best==null||z>best)){best=z;FTOP=t.top?1:0;}}
  if(PLAT&&x>=PLAT.x&&x<=PLAT.x+1&&y>=PLAT.y&&y<=PLAT.y+1&&PLAT.z<=feet+S&&(best==null||PLAT.z>best))best=PLAT.z;
  for(var pi=0;pi<PLATS.length;pi++){var pq=PLATS[pi];if(x>=pq.x0&&x<=pq.x1&&y>=pq.y0&&y<=pq.y1&&pq.z<=feet+S&&(best==null||pq.z>best)){best=pq.z;FTOP=0;}}
  return best;}
 /* ---- solids: the nearest point of the part of a triangle that lies between two heights, seen from above ---- */
 var CX=0,CY=0;
 function clipZ(pts,h,sg){var out=[],n=pts.length;for(var i=0;i<n;i++){var A=pts[i],B=pts[(i+1)%n],da=sg*(A[2]-h),db=sg*(B[2]-h);if(da>=0)out.push(A);if((da>0&&db<0)||(da<0&&db>0)){var k=da/(da-db);out.push([A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,h]);}}return out;}
 function near(t,x,y,a,b){
  if(t.z1<a||t.z0>b||x<t.x0||x>t.x1||y<t.y0||y>t.y1)return 1e9;
  var pts=t.p;if(t.z0<a||t.z1>b){pts=clipZ(pts,a,1);if(!pts.length)return 1e9;pts=clipZ(pts,b,-1);if(!pts.length)return 1e9;}
  var best=1e9,n=pts.length,ins=n>2&&t.g;
  for(var i=0,j=n-1;i<n;j=i++){var A=pts[j],B=pts[i],vx=B[0]-A[0],vy=B[1]-A[1],L=vx*vx+vy*vy,k=L?((x-A[0])*vx+(y-A[1])*vy)/L:0;k=k<0?0:k>1?1:k;
   var px=A[0]+vx*k,py=A[1]+vy*k,dx=px-x,dy=py-y,d=Math.sqrt(dx*dx+dy*dy);if(d<best){best=d;CX=px;CY=py;}}
  if(ins){var c=false;for(var i2=0,j2=n-1;i2<n;j2=i2++){var xi=pts[i2][0],yi=pts[i2][1],xj=pts[j2][0],yj=pts[j2][1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}if(c){best=0;CX=x;CY=y;}}
  return best;}
 /* how far the body is inside something solid at (x,y) with its feet at this height; 0 when clear.
    Walls count from just above a step to the head, guards and posts from the ankle; in the air everything counts from the ankle. */
 var BLKS=mesh.blocks||[];
 var LOWB=false;/* sliding: the body is MOVE.slideH high and anything from the shin up stops it (see low) */
 var WX=0,WY=0,NOSOL=[],GATES=[],TUBS=[];/* GATES: {x0,y0,x1,y1,z,open}, set by a run with setGates. TUBS: THE TUBE's body, {x0,y0,x1,y1,z0,z1,r}, set with setTubes */
 function pen(x,y,feet,air,rr,ng){var RR=rr||R;/* rr: a smaller thing than the body (the sphere in the hand, gmHoldFree); the body's own radius otherwise. ng: window glass does not count (a thrown sphere goes through a window: owner, 2026-11-17) */var a=SOL.get(cellOf(x,y))||NOSOL;var lo=feet+(air?.04:LOWB?.12:STEP+.02),hi=feet+HEAD,glo=feet+.03,ghi=feet+.6,worst=0;
  for(var i=0;i<a.length;i++){var t=a[i];if(ng&&t.gl)continue;var d=t.g?near(t,x,y,glo,ghi):near(t,x,y,lo,hi);if(d<RR&&RR-d>worst){worst=RR-d;if(d>1e-7){WX=(x-CX)/d;WY=(y-CY)/d;}else{WX=t.nx;WY=t.ny;}}}
  for(var bi=0;bi<BLKS.length;bi++){var bk=BLKS[bi];if(hi<bk.z0||lo>bk.z1)continue;var bvx=bk.x1-bk.x0,bvy=bk.y1-bk.y0,bL=bvx*bvx+bvy*bvy,bt=bL?((x-bk.x0)*bvx+(y-bk.y0)*bvy)/bL:0;bt=bt<0?0:bt>1?1:bt;
   var bx2=bk.x0+bvx*bt,by2=bk.y0+bvy*bt,bd=Math.sqrt((bx2-x)*(bx2-x)+(by2-y)*(by2-y));if(bd<RR&&RR-bd>worst){worst=RR-bd;if(bd>1e-7){WX=(x-bx2)/bd;WY=(y-by2)/bd;}else{WX=bvx?0:1;WY=bvx?1:0;}}}/* BLOCKS (mesh.blocks): shut to the body, open to the eye */
  for(var gi=0;gi<GATES.length;gi++){var gt=GATES[gi];if(gt.open||feet+HEAD<gt.z||feet+.04>gt.z+.9)continue;var gvx=gt.x1-gt.x0,gvy=gt.y1-gt.y0,gL=gvx*gvx+gvy*gvy,gk=gL?((x-gt.x0)*gvx+(y-gt.y0)*gvy)/gL:0;gk=gk<0?0:gk>1?1:gk;
   var gx=gt.x0+gvx*gk,gy=gt.y0+gvy*gk,gd=Math.sqrt((gx-x)*(gx-x)+(gy-y)*(gy-y));if(gd<RR&&RR-gd>worst){worst=RR-gd;if(gd>1e-7){WX=(x-gx)/gd;WY=(y-gy)/gd;}else{WX=gvx?0:1;WY=gvx?1:0;}}}
  /* THE TUBE's body (TUBS, set by a run with setTubes): pieces of its way, each a run of its middle (x0,y0 to x1,y1, seen
     from above) as thick as the tube (r) between two heights; the body keeps r off it, as off a gate */
  for(var ti=0;ti<TUBS.length;ti++){var tq=TUBS[ti];if(hi<tq.z0||lo>tq.z1)continue;var tvx=tq.x1-tq.x0,tvy=tq.y1-tq.y0,tL=tvx*tvx+tvy*tvy,tk=tL?((x-tq.x0)*tvx+(y-tq.y0)*tvy)/tL:0;tk=tk<0?0:tk>1?1:tk;
   var tx=tq.x0+tvx*tk,ty=tq.y0+tvy*tk,td=Math.sqrt((tx-x)*(tx-x)+(ty-y)*(ty-y)),tR=RR+tq.r;if(td<tR&&tR-td>worst){worst=tR-td;if(td>1e-7){WX=(x-tx)/td;WY=(y-ty)/td;}else{WX=tvx?0:1;WY=tvx?1:0;}}}
  return worst;}
 /* push q={x,y} out of whatever it is inside; returns what is left (0 when it ends up clear) */
 /* A push never carries the body further than out of the middle of a wall (1.6 radii): more than that would be through one, so it counts as blocked. */
 function resolve(q,feet,air){var x0=q.x,y0=q.y;for(var it=0;it<8;it++){var w=pen(q.x,q.y,feet,air);if(w<=1e-4)return 0;q.x+=WX*w;q.y+=WY*w;var ex=q.x-x0,ey=q.y-y0;if(ex*ex+ey*ey>2.6*R*R)return 1;}return pen(q.x,q.y,feet,air);}
 function blocked(x,y,feet,low,rr,ng){return pen(x,y,feet,!!low,rr,ng)>1e-3;}/* rr: test a thing smaller than the body (pen); ng: window glass does not count */
 /* a slide: the body drops to MOVE.slideH, so it passes under a slot's lintel. Off again when there is room to stand. */
 function low(on){LOWB=!!on;HEAD=on?MOVE.slideH:.55;}
 /* the full wall beside the body with its feet at s.z, for a wall run or a kick: {nx,ny} pointing away from it, or null.
    Full means it stands from the shin to above the head; a low wall or a sill is not one. */
 function wallNear(s,reach){var best=null,bw=0,rr=reach||.09;for(var d=0;d<4;d++){var x=s.x+DIR4[d][0]*rr,y=s.y+DIR4[d][1]*rr,w=pen(x,y,s.z+.1,true);if(w>bw&&pen(x,y,s.z+.4,true)>1e-3){bw=w;best={nx:-DIR4[d][0],ny:-DIR4[d][1]};}}return best;}
 function headroom(x,y,f){var k=cellOf(x,y),a=FLO.get(k),i,z;if(a)for(i=0;i<a.length;i++){if(a[i].z1<=f+STEP||a[i].z0>=f+HEAD)continue;z=inTri(a[i],x,y);if(z!=null&&z>f+STEP&&z<f+HEAD)return false;}
  a=CEI.get(k);if(a)for(i=0;i<a.length;i++){if(a[i].z1<=f+.05||a[i].z0>=f+HEAD)continue;z=inTri(a[i],x,y);if(z!=null&&z>f+.05&&z<f+HEAD)return false;}return true;}
 var FALL=o.fall!==false,VOID=!!o.void;/* VOID: where there is no floor at all below, you can still go (and fall for ever) */
 /* flights: you leave one at its ends, never over its side (the handrail is there), so nobody drops beside the stringer */
 var FLT=o.model?(o.model.links||[]).filter(function(l){if(l.gone)return false;/* ONE STEP UP: not built */return l.kind==='stair'&&!stairTurn(l)/* a dog-leg's below */;}).map(function(l){var S=stairSpan(l,o.model.settings&&o.model.settings.arch),b=stairBand(l),ax=(l.dir|0)<2,sg=(l.dir|0)%2===0?1:-1,a0=sg>0?S.ra:1-S.rb,a1=sg>0?S.rb:1-S.ra;
  /* g: rise per run (a storey over the flight's run), sg: the way up along the axis (THE STAIR PACE, index.html GM_STAIR) */
  /* ramp: a plain incline, no treads (stairSpan). The game glides the eye over it and keeps the floor's footsteps (index.html, A RAMP IS NOT A STAIR) */
  return ax?{ax:1,x0:l.x+a0,x1:l.x+a1,y0:b[1],y1:b[3],z:l.z,g:1/(S.rb-S.ra),sg:sg,ramp:S.ramp?1:0}:{ax:0,x0:b[0],x1:b[2],y0:l.y+a0,y1:l.y+a1,z:l.z,g:1/(S.rb-S.ra),sg:sg,ramp:S.ramp?1:0};}):[];
 /* A TURN AT A LANDING: a dog-leg is two flights, one a run, each with the landing (stairDogBands) */
 if(o.model)(o.model.links||[]).forEach(function(l){if(!l.gone&&stairTurn(l))FLT.push.apply(FLT,stairDogBands(l));});
 function flightOn(s){for(var i=0;i<FLT.length;i++){var q=FLT[i];if(s.z>q.z+.12&&s.z<q.z+1.02&&s.x>=q.x0-1e-6&&s.x<=q.x1+1e-6&&s.y>=q.y0-1e-6&&s.y<=q.y1+1e-6)return q;}return null;}
 function offSide(fl,x,y){var o1=function(q){return q.ax?(y<q.y0-1e-6||y>q.y1+1e-6):(x<q.x0-1e-6||x>q.x1+1e-6);};return o1(fl)&&!(fl.alt&&!o1(fl.alt));}
 /* on a flight, or lined up with one within a step or two of either end */
 function funnel(s){for(var i=0;i<FLT.length;i++){var q=FLT[i];if(s.z<q.z-.02||s.z>q.z+1.02)continue;if(q.ax?(s.x>q.x0-.3&&s.x<q.x1+.3&&s.y>q.y0-.1&&s.y<q.y1+.1):(s.y>q.y0-.3&&s.y<q.y1+.3&&s.x>q.x0-.1&&s.x<q.x1+.1))return q;}return null;}
 /* would a drop onto the floor at height f here end in a pit? The spot's own cell decides if it is open floor. Under a wall
    or close to one, any pit within two cells makes it a pit, so a fall can never slide down the wrong side of a wall into one. */
 function pit(x,y,f){if(PITS===null)return false;for(var pi=0;pi<PLATS.length;pi++){var pq=PLATS[pi];if(Math.abs(f-pq.z)<.01&&x>=pq.x0&&x<=pq.x1&&y>=pq.y0&&y<=pq.y1)return false;}if(PLAT&&Math.abs(f-PLAT.z)<.01&&x>=PLAT.x&&x<=PLAT.x+1&&y>=PLAT.y&&y<=PLAT.y+1)return false;/* the lift platform is never a pit: it rides back down */var L=Math.round(f);if(Math.abs(f-L)>.015)return false;var i=Math.floor(x/PG),j=Math.floor(y/PG),k=i+','+j+','+L,a,b,open=false;
  if(PITS.has(k))return true;if(safeAt(i,j,L))return false;
  for(a=-2;a<=2;a++)for(b=-2;b<=2;b++){k=(i+a)+','+(j+b)+','+L;if(PITS.has(k))return true;if(safeAt(i+a,j+b,L))open=true;}
  /* NOT A PIT WHEN NO PIT IS NEAR (owner, 2026-11-14: "trying to jump on a ledge and got killed"). It used to answer
     "pit" for any spot with neither pit nor good floor within two cells. That is a lip too thin for the flood to have
     a cell on it (the sill of an opening in an outer wall, the top of a low wall at a floor's height): landing on one
     ended the run, and no ledge of that kind could be pulled up onto. With no pit beside it there is nothing to slide
     into, so it is a pit only when the body cannot take a step off it in any direction (the walk test found one such
     spot, in level 4). PITQ: the steps tried here ask about other spots, which must not try steps of their own */
  if(open||PITQ)return false;PITQ=true;var c0=CUR,free=false,q;
  try{for(a=0;a<8&&!free;a++){q={x:x,y:y,z:f};move(q,Math.cos(a*Math.PI/4)*.1,Math.sin(a*Math.PI/4)*.1);if(Math.abs(q.x-x)+Math.abs(q.y-y)>.04||Math.abs(q.z-f)>.05)free=true;}}finally{CUR=c0;PITQ=false;}
  return !free;}
 /* SAFE FLOOR AS BYTES (2026-11-19). It was a set of texts, one for every tenth of a cube of good floor on every level:
    the same answers, but a table of bytes can be made on another thread and handed over without a copy (o.pre, pitData) */
 function safeAt(i,j,L){var S=SAFE,a=i-S.i0,b=j-S.j0;return a>=0&&b>=0&&a<S.nx&&b<S.ny&&L>=0&&L<S.nl&&S.g[(L*S.ny+b)*S.nx+a]===1;}
 var PITQ=false;
 /* A PIT WITH AN OPEN EDGE (owner, 2026-11-14, of a deck in Infinity with the void on two sides: "when I land here I die").
    A patch of floor with no way on is still a pit to the walker (nothing steps or drops into it), but where one of
    its edges stands open over the void you are not shut in: you can walk off it, or jump and catch the top of a wall.
    Landing there is no longer the end of the run (the game asks pitOpen before it ends one). OPENP: the cells of such patches */
 var OPENP=new Set();
 function pitOpen(x,y,f){if(!OPENP.size)return false;var L=Math.round(f),i=Math.floor(x/PG),j=Math.floor(y/PG),a,b;for(a=-2;a<=2;a++)for(b=-2;b<=2;b++)if(OPENP.has((i+a)+','+(j+b)+','+L))return true;return false;}
 /* one small step on the ground: returns the spot the body ends at ({x,y,z}) or null */
 var CUR=null;
 function tryAt(x,y,feet){
  var q={x:x,y:y},left=resolve(q,feet,false);
  if(left>1e-3&&!(left<CUR.p-1e-6&&left<1))return null;/* still inside something, and no better off than before */
  var f=floorAt(q.x,q.y,feet);if(f==null&&VOID){if(CUR.fl&&offSide(CUR.fl,q.x,q.y))return null;if(CUR.p>1e-3||Math.abs(q.x-x)+Math.abs(q.y-y)>1e-6)return null;/* being pushed clear of a wall (landing against one) must not carry you off the edge */q.z=feet;return q;}/* out over nothing: the walkthrough lets go */
  if(f==null||(!FALL&&feet-f>.34))return null;
  if(feet-f>.34&&(CUR.p>1e-3||Math.abs(q.x-x)+Math.abs(q.y-y)>1e-6))return null;/* over a drop only by your own step, never by being pushed clear of a wall */
  if(CUR.fl&&feet-f>.2&&offSide(CUR.fl,q.x,q.y))return null;
  if(f>feet+1e-9&&pen(q.x,q.y,f,false)>1e-3)return null;/* the body has to fit where it steps up to */
  if(f>feet+.02&&pit(q.x,q.y,f))return null;/* and it must not be a pit: from the top of a wall a roof with no way off is one small step up */
  if(f<feet-1e-9&&feet-f<=STEP&&pen(q.x,q.y,f,false)>1e-3&&!(CUR.p>1e-3))return null;/* and where it steps down to: a low wall is not stepped over from a raised spot such as a tread */
  if(!headroom(q.x,q.y,f))return null;
  if(feet-f>.2&&pit(q.x,q.y,f))return null;/* no way back out of there */
  q.z=f;return q;}
 /* Landed half inside something with no way to step clear (a sliver of floor outside a wall, above a pit): the nearest
    spot within a third of a cube where the body fits on floor at about this height, and that is not a pit. */
 function rescue(s){for(var d=.04;d<=.34;d+=.02)for(var k=0;k<16;k++){var x=s.x+Math.cos(k*Math.PI/8)*d,y=s.y+Math.sin(k*Math.PI/8)*d,f=floorAt(x,y,s.z);
   if(f==null||Math.abs(f-s.z)>STEP||pen(x,y,f,false)>1e-3||!headroom(x,y,f)||pit(x,y,f))continue;return{x:x,y:y,z:f};}
  return null;}
 function move(s,dx,dy){
  var L=Math.sqrt(dx*dx+dy*dy),n=Math.max(1,Math.ceil(L/.04)),moved=false;
  for(var i=0;i<n;i++){var sx=dx/n,sy=dy/n,f,x0=s.x,y0=s.y;CUR={p:pen(s.x,s.y,s.z,false),fl:flightOn(s)};
   if((f=tryAt(s.x+sx,s.y+sy,s.z))==null&&Math.abs(sx)>1e-9)f=tryAt(s.x+sx,s.y,s.z);
   if(f==null&&Math.abs(sy)>1e-9)f=tryAt(s.x,s.y+sy,s.z);
   if(f==null){/* caught on the edge of a flight (a guard post, the rim of the well): ease toward its centre line and carry on,
           so climbing never depends on being lined up exactly */
    var q=funnel(s);
    if(q){var al=q.ax?sx:sy,off=(q.ax?(q.y0+q.y1)/2-s.y:(q.x0+q.x1)/2-s.x),mag=Math.sqrt(sx*sx+sy*sy);
     if(Math.abs(off)>.004&&Math.abs(al)>.5*mag){/* only while heading along the flight, never against a sideways push */var st=(off>0?1:-1)*Math.min(Math.abs(off),mag),tries=[[al,st],[0,st]];
      for(var ti=0;ti<2&&f==null;ti++)f=tryAt(q.ax?s.x+tries[ti][0]:s.x+tries[ti][1],q.ax?s.y+tries[ti][1]:s.y+tries[ti][0],s.z);}}}
   if(f==null&&CUR.p>1e-3)f=rescue(s);
   if(f==null)break;
   s.x=f.x;s.y=f.y;s.z=f.z;if(Math.abs(s.x-x0)+Math.abs(s.y-y0)>1e-7)moved=true;else break;}
  return moved;}
 function settle(s){var f=floorAt(s.x,s.y,s.z+.05);if(f!=null)s.z=f;var q={x:s.x,y:s.y};if(resolve(q,s.z,false)<=1e-3){var f2=floorAt(q.x,q.y,s.z+.05);if(f2!=null&&Math.abs(f2-s.z)<.02){s.x=q.x;s.y=q.y;}}return s;}
 function liftAt(s){for(var li=0;li<LIFTS.length;li++){var r=LIFTS[li];if(s.x>r.x+.06&&s.x<r.x+r.w-.06&&s.y>r.y+.06&&s.y<r.y+r.d-.06&&s.z>r.z-.05&&s.z<r.z+r.h-.05)return r;}return null;}
 function lift(s,d){var r=liftAt(s);if(!r)return false;var lv=Math.round(s.z)+d;if(lv<r.z||lv>=r.z+r.h)return false;if(blocked(s.x,s.y,lv))return false;
  PLAT=lv>r.z?{x:Math.floor(s.x),y:Math.floor(s.y),z:lv}:null;s.z=lv;return true;}
 /* in the air (a jump, a drop): feet height is left alone; walls, low walls, guards and the sides of a flight still stop you */
 function airMove(s,dx,dy){var L=Math.sqrt(dx*dx+dy*dy),n=Math.max(1,Math.ceil(L/.04)),moved=false;
  for(var i=0;i<n;i++){var sx=dx/n,sy=dy/n,fl=flightOn(s),p0=pen(s.x,s.y,s.z,!fl),x0=s.x,y0=s.y,fz=0,q=null,f0=floorAt(s.x,s.y,s.z),inPit=f0!=null&&pit(s.x,s.y,f0);
   var ok=function(x,y){var c={x:x,y:y},left=resolve(c,s.z,!fl);if(left>1e-3&&!(left<p0-1e-6&&left<1))return false;
    if(fl&&offSide(fl,c.x,c.y))return false;
    /* a tread just above the feet is stepped onto; anything higher (a sill, a ledge) stops you like a wall */
    var f=floorAt(c.x,c.y,s.z);if(f==null&&VOID){if(!headroom(c.x,c.y,s.z))return false;if(f0!=null&&Math.abs(c.x-x)+Math.abs(c.y-y)>1e-6)return false;/* from over a floor, only your own movement takes you out over nothing, not a push off a wall */fz=s.z;q=c;return true;}
    if(f==null||f>s.z+.1||!headroom(c.x,c.y,Math.max(f,s.z)))return false;
    if(pit(c.x,c.y,f)&&!(VOID&&s.z-f>.02)&&(s.z-f>.02||!inPit))return false;/* with VOID a pit can be flown over; landing in one ends the run *//* over a pit at any height, and never into one from outside it: a wall run can arrive dead level */
    fz=f;q=c;return true;};
   if(!(ok(s.x+sx,s.y+sy)||(Math.abs(sx)>1e-9&&ok(s.x+sx,s.y))||(Math.abs(sy)>1e-9&&ok(s.x,s.y+sy))))break;
   s.x=q.x;s.y=q.y;if(fz>s.z)s.z=fz;if(Math.abs(s.x-x0)+Math.abs(s.y-y0)>1e-7)moved=true;else break;}
  return moved;}
 /* ---- scaling: the edge ahead that can be caught and climbed onto. From feet at s.z, looking along (dx,dy) (a unit
    vector), the nearest spot within CLIMB.grab whose floor is more than a step up and no more than 'reach' above the
    feet, where the body fits and has room to stand, with a clear way up over the spot it starts from and across at the
    top (so nothing is climbed through: not a ceiling, not a taller wall in between). Returns {x,y,z,d} or null. ---- */
 function roomOn(x,y,f){if(!headroom(x,y,f))return false;var a=CEI.get(cellOf(x,y));if(a)for(var i=0;i<a.length;i++){if(a[i].z1<f-.03||a[i].z0>f+.06)continue;if(inTri(a[i],x,y)!=null)return false;}return true;}
 function ledge(s,dx,dy,reach){var top=s.z+(reach==null?CLIMB.reach:reach),z,d,e;
  for(d=R;d<=CLIMB.grab+1e-9;d+=.02){var x=s.x+dx*d,y=s.y+dy*d,f=floorAt(x,y,top,0),wt=FTOP;
   if(f==null||f<s.z+STEP+.04)continue;
   /* stand a little in from the edge where the top goes on, so the first step does not fall straight back off */
   var x2=x+dx*.05,y2=y+dy*.05,f2=floorAt(x2,y2,f+.01,0);if(f2!=null&&Math.abs(f2-f)<.01){x=x2;y=y2;}
   if(pen(x,y,f,false)>1e-3||!roomOn(x,y,f)||(pit(x,y,f)&&!pitOpen(x,y,f)))continue;/* a roof with no walk off it but an edge open over the void can be pulled up onto (pitOpen; owner, 2026-11-14, of what he could not climb in Infinity: "a roof and wall") */
   for(z=s.z+.1;z<f;z+=.15)if(!headroom(s.x,s.y,z))return null;
   if(!headroom(s.x,s.y,f))return null;
   for(e=0;e<d;e+=.04)if(pen(s.x+dx*e,s.y+dy*e,f,true)>R*.6)return null;
   return{x:x,y:y,z:f,d:d,edge:d+(wt?CLIMB.tops:0)};}/* edge: where the face of the wall or slab is */
  return null;}
 /* ---- vaulting: the window ahead that can be gone through. From feet at s.z, looking along (dx,dy): the nearest sill
    within CLIMB.grab, no more than 'reach' above the feet, with a lintel over it (so not a low wall, which is hopped),
    where a body tucked to MOVE.vaultH passes all the way from where it is to clear of the far side of the wall (the glass
    in a window does not count: in a run it is not drawn) and can stand up there. What is on the far side is the
    player's business: a floor, a drop onto a roof, or nothing at all where there is a void. Not into a pit, though.
    Returns {x,y,z,d,edge}: where the body comes out, feet at the sill's height, d from the start; edge is the sill. ---- */
 function sillAt(x,y,lo,hi){var a=SIL.get(cellOf(x,y));if(a)for(var i=0;i<a.length;i++){var t=a[i];if(t.z1<lo||t.z1>hi)continue;if(inTri(t,x,y)!=null)return t;}return null;}
 function lintelOver(x,y,q){var z=q.z1,a=CEI.get(cellOf(x,y));if(a)for(var i=0;i<a.length;i++){var t=a[i];/* the lintel of the same opening: the same strip, higher up. However high: it was no more than .6 over the sill, so the window of a wall two or three storeys tall (its opening is half the wall's height) was never vaulted, and Infinity is full of those (owner, 2026-11-14: "still need to be able to vault on infinity", and again after the first try at it) */if(t.z0<z+MOVE.vaultH-.01||t.z0>z+2.6||Math.abs(t.x0-q.x0)+Math.abs(t.x1-q.x1)+Math.abs(t.y0-q.y0)+Math.abs(t.y1-q.y1)>.01)continue;if(inTri(t,x,y)!=null)return true;}return false;}
 function penBand(x,y,lo,hi){var a=SOL.get(cellOf(x,y))||NOSOL,w=0;for(var i=0;i<a.length;i++){if(a[i].gl)continue;var d=near(a[i],x,y,lo,hi);if(d<R&&R-d>w)w=R-d;}return w;}
 /* OFF THE MIDDLE OF A WINDOW (owner, 2026-11-14: "still need to be able to vault on infinity"): the body goes straight
    through, so a run at a window a little to one side caught the jamb and nothing happened. Infinity's windows are narrower
    than the levels' and refused about one try in seven. Now a try that fails is made again from a little to either
    side (up to the body's own width), and the vault carries you across to the line that goes through */
 function vault(s,dx,dy){var r=vault0(s,dx,dy),i,o;for(i=0;i<4&&!r;i++){o=[.04,-.04,.08,-.08][i];r=vault0({x:s.x-dy*o,y:s.y+dx*o,z:s.z},dx,dy);if(r)r.d=Math.sqrt((r.x-s.x)*(r.x-s.x)+(r.y-s.y)*(r.y-s.y));}return r;}
 function vault0(s,dx,dy){var d,d0=-1,d1=-1,zs=null,x,y,z,q;
  for(d=R;d<=CLIMB.grab+.3;d+=.02){x=s.x+dx*d;y=s.y+dy*d;q=sillAt(x,y,s.z-.2,s.z+CLIMB.reach);z=q?q.z1:null;
   if(z!=null&&(zs==null||Math.abs(z-zs)<.01)&&lintelOver(x,y,q)){if(d0<0){if(d>CLIMB.grab)return null;d0=d;zs=z;}d1=d;}else if(d0>=0)break;}
  if(d0<0)return null;
  var de=d1+R+.06,xe=s.x+dx*de,ye=s.y+dy*de;
  for(d=0;d<=de;d+=.03)if(penBand(s.x+dx*d,s.y+dy*d,zs+.03,zs+MOVE.vaultH)>R*.4)return null;
  if(pen(xe,ye,zs,true)>1e-3||!headroom(xe,ye,zs))return null;
  var f=floorAt(xe,ye,zs+.02,0);if(f==null?!VOID:(pit(xe,ye,f)&&!pitOpen(xe,ye,f)))return null;/* a deck with an edge open over the void is no trap (pitOpen): a window onto one is vaulted like any other (owner, 2026-11-14: "still need to be able to vault on infinity") */
  return{x:xe,y:ye,z:zs,d:de,edge:d0};}
 /* ---- pits: patches of floor that can be dropped onto and never left (the gap beside a hallway, a walled-in yard,
    a cut-off corner of an upper floor). Each level is cut into cells a tenth of a cube wide and flooded, lowest level first.
    A patch is fine when it has a way on: the open ground around the building, a step up or down (a first tread), a ladder,
    a room with a lift, or an edge to drop from onto floor that is itself fine. ---- */
 /* o.pre: the answer of this search, made by another walker of the same mesh and options (pitData); then it is not made again */
 if(o.pre&&o.pre.pits&&o.pre.safe){PITS=o.pre.pits;SAFE=o.pre.safe;(o.pre.openp||[]).forEach(function(k){OPENP.add(k);});}
 else if(o.pits!==false&&bx[0]<bx[2]){(function(){
  var i0=Math.floor((bx[0]-M)/PG),i1=Math.ceil((bx[2]+M)/PG),j0=Math.floor((bx[1]-M)/PG),j1=Math.ceil((bx[3]+M)/PG),nx=i1-i0,ny=j1-j0,pits=new Set(),nl=Math.round(ZTOP)+1,safeG=new Uint8Array(nx*ny*nl),nb=[[1,0],[-1,0],[0,1],[0,-1]];
  /* o.safe: spots that are fine by definition (where a run starts and ends), so the floor they stand on is never a pit */
  var okAt=new Set();(o.safe||[]).forEach(function(q){okAt.add(Math.floor(q[0]/PG)+','+Math.floor(q[1]/PG)+','+Math.round(q[2]));});
  PITS=pits;SAFE={i0:i0,j0:j0,nx:nx,ny:ny,nl:nl,g:safeG};
  for(var L=0;L<=Math.round(ZTOP);L++){
   /* 0 = nothing to stand on at this level, 1 = open floor, 2 = open floor with a ladder or a lift, 3 = something higher or lower */
   var T=new Uint8Array(nx*ny),any=false,i,j;
   for(j=0;j<ny;j++)for(i=0;i<nx;i++){var x=(i0+i+.5)*PG,y=(j0+j+.5)*PG,f=floorAt(x,y,L);
    if(f==null)continue;
    if(Math.abs(f-L)>.015){T[j*nx+i]=3;continue;}/* a deck a hair under the level (the ledge beside a bridge, at 1.99) counts as that level */
    if(pen(x,y,L,false)<=1e-3&&headroom(x,y,L)){T[j*nx+i]=(liftAt({x:x,y:y,z:L})||ladderAt({x:x,y:y,z:L})||padAt({x:x,y:y,z:L}))?2:1;any=true;}}
   if(!any)continue;
   var seen=new Uint8Array(nx*ny);
   for(var s0=0;s0<nx*ny;s0++){if(seen[s0]||(T[s0]!==1&&T[s0]!==2))continue;
    var st=[s0],cells=[],safe=false,edge=false;seen[s0]=1;
    while(st.length){var c=st.pop(),ci=c%nx,cj=(c-ci)/nx;cells.push(c);if(T[c]===2||okAt.has((i0+ci)+','+(j0+cj)+','+L))safe=true;
     var cx=(i0+ci+.5)*PG,cy=(j0+cj+.5)*PG;if(L===0&&(cx<bx[0]-.5||cx>bx[2]+.5||cy<bx[1]-.5||cy>bx[3]+.5))safe=true;
     for(var d=0;d<4;d++){var a=ci+nb[d][0],b=cj+nb[d][1];if(a<0||b<0||a>=nx||b>=ny)continue;var k=b*nx+a;
      if(T[k]===0&&VOID&&!edge){var ex=(i0+a+.5)*PG,ey=(j0+b+.5)*PG;if(floorAt(ex,ey,L)==null&&pen(ex,ey,L,false)<=1e-3)edge=true;}/* nothing beside it and nothing below: an open edge over the void (see OPENP) */
      if(T[k]===3&&!safe){var ux=(i0+a+.5)*PG,uy=(j0+b+.5)*PG,uf=floorAt(ux,uy,L);
       if(uf>L){/* a step up: it counts when the body fits on it */if(pen(ux,uy,uf,false)<=1e-3&&headroom(ux,uy,uf))safe=true;}
       else if(pen(ux,uy,L,false)<=1e-3){/* a step down, or an edge to drop from */if(L-uf<=STEP||!pit(ux,uy,uf))safe=true;}
       continue;}
      if((T[k]===1||T[k]===2)&&!seen[k]){seen[k]=1;st.push(k);}}}
    for(var q=0;q<cells.length;q++){var qi=cells[q]%nx,qj=(cells[q]-qi)/nx;if(safe)safeG[(L*ny+qj)*nx+qi]=1;else pits.add((i0+qi)+','+(j0+qj)+','+L);if(!safe&&edge)OPENP.add((i0+qi)+','+(j0+qj)+','+L);}}}
  })();}
 /* o.tops (a run): the top of a full-height wall (a slab's thickness under the next floor level) is floor too, so it can
    be climbed onto and walked along. Each strip counts a little wider than the wall (CLIMB.tops a side, less than the
    body's radius, so nobody standing beside the wall is under it). Left out: a top that lies right under a slab or has something standing on
    it (no room to stand), and any run of tops with no way off it, which would be a trap: a way off is a step up onto a floor or a
    roof beside it, or a drop onto floor that is not a pit. Done last, so the pits above are the building's own. */
 /* o.pre.tops: the strips this pass found live, in the order it laid them (ten numbers each: three corners and the height), from another walker of the same mesh and options. TOPF: this walker's own, for pitData */
 var TOPF=[];
 if(o.pre&&o.pre.pits&&o.pre.safe&&o.pre.tops){(function(){var T=o.pre.tops,i;for(i=0;i+9<T.length;i+=10){var P=[[T[i],T[i+1],T[i+2]],[T[i+3],T[i+4],T[i+5]],[T[i+6],T[i+7],T[i+8]]],z=T[i+9],q={p:P,z0:z,z1:z,top:1,X0:Math.min(P[0][0],P[1][0],P[2][0]),X1:Math.max(P[0][0],P[1][0],P[2][0]),Y0:Math.min(P[0][1],P[1][1],P[2][1]),Y1:Math.max(P[0][1],P[1][1],P[2][1]),c:1};add(FLO,q,q.X0,q.Y0,q.X1,q.Y1);if(q.z1>ZTOP)ZTOP=q.z1;TOPF.push(T[i],T[i+1],T[i+2],T[i+3],T[i+4],T[i+5],T[i+6],T[i+7],T[i+8],z);}})();}
 else if(TOPS.length){(function(){var L=[];
  TOPS.forEach(function(t){var cx=(t.p[0][0]+t.p[1][0]+t.p[2][0])/3,cy=(t.p[0][1]+t.p[1][1]+t.p[2][1])/3,z=t.z1,a=CEI.get(cellOf(cx,cy)),i;
   if(a)for(i=0;i<a.length;i++){if(Math.abs(a[i].z0-z)>.03||Math.abs(a[i].z1-z)>.03)continue;if(inTri(a[i],cx,cy)!=null)return;}
   if(pen(cx,cy,z,false)>1e-3||!headroom(cx,cy,z))return;/* something stands on it (a low wall of the floor above): no room for a body */
   var gx=(t.x1-t.x0-2*R)<.12?CLIMB.tops:0,gy=(t.y1-t.y0-2*R)<.12?CLIMB.tops:0,mx=(t.x0+t.x1)/2,my=(t.y0+t.y1)/2;
   var P=t.p.map(function(q){return[q[0]+(q[0]<mx?-gx:gx),q[1]+(q[1]<my?-gy:gy),q[2]];});
   L.push({p:P,z0:z,z1:z,top:1,X0:Math.min(P[0][0],P[1][0],P[2][0]),X1:Math.max(P[0][0],P[1][0],P[2][0]),Y0:Math.min(P[0][1],P[1][1],P[2][1]),Y1:Math.max(P[0][1],P[1][1],P[2][1]),c:-1});});
  /* a way off this strip: just outside each of its sides */
  function exit(t){var z=t.z1,m=.03,S=[],k,i;/* m: where the first step off the strip lands; a pit close by on the other side of the wall refuses it there */for(k=1;k<=3;k++){var u=k/4,x=t.X0+(t.X1-t.X0)*u,y=t.Y0+(t.Y1-t.Y0)*u;S.push([x,t.Y0-m],[x,t.Y1+m],[t.X0-m,y],[t.X1+m,y]);}
   for(i=0;i<S.length;i++){var x2=S[i][0],y2=S[i][1],f=floorAt(x2,y2,z);if(f==null)continue;
    if(f>z+.02){if(pen(x2,y2,f,false)<=1e-3&&headroom(x2,y2,f)&&!pit(x2,y2,f))return true;}
    else if(f<z-.2&&pen(x2,y2,z,false)<=1e-3&&headroom(x2,y2,f)&&pen(x2,y2,f,false)<=1e-3&&!pit(x2,y2,f))return true;}
   return false;}
  /* strips that touch at the same height are one run */
  var by=new Map();L.forEach(function(t,i){var k=Math.round(t.z1*50);if(!by.has(k))by.set(k,[]);by.get(k).push(i);});
  by.forEach(function(ids){var n=ids.length,i,j;for(i=0;i<n;i++){var t=L[ids[i]];if(t.c>=0)continue;var st=[t],run=[],live=false;t.c=1;
    while(st.length){var q=st.pop();run.push(q);if(!live&&exit(q))live=true;for(j=0;j<n;j++){var w=L[ids[j]];if(w.c<0&&w.X0<=q.X1+.02&&w.X1>=q.X0-.02&&w.Y0<=q.Y1+.02&&w.Y1>=q.Y0-.02){w.c=1;st.push(w);}}}
    if(live)run.forEach(function(q){add(FLO,q,q.X0,q.Y0,q.X1,q.Y1);if(q.z1>ZTOP)ZTOP=q.z1;TOPF.push(q.p[0][0],q.p[0][1],q.p[0][2],q.p[1][0],q.p[1][1],q.p[1][2],q.p[2][0],q.p[2][1],q.p[2][2],q.z1);});}});
 })();}
 return{floorAt:floorAt,blocked:blocked,move:move,airMove:airMove,flightOn:flightOn/* THE STAIR PACE */,headroom:headroom,settle:settle,liftAt:liftAt,lift:lift,plat:function(){return PLAT;},setPlats:function(q){PLATS=q||[];},ladderAt:ladderAt,padAt:padAt,draftAt:draftAt,drafts:DRAFTS,pools:mesh.pools||[]/* THE STILL COURT */,ledge:ledge,vault:vault,isPit:pit,pitOpen:pitOpen,hasVoid:VOID,low:low,wallNear:wallNear,roofNo:new Set(mesh.roofNo||[]),roofBusy:new Set(mesh.roofBusy||[])/* THE SPIRE: rooms whose roof carries a cut, a top or a crown */,setGates:function(q){GATES=q||[];},setTubes:function(q){TUBS=q||[];},bounds:bx,R:R,
  /* THE SEARCHES HANDED IN LATER (2026-11-25, the page's shrBegin): a walker made with pits:false and tops:false has neither search made (a few ms); when another walker of the same mesh and options has answered them (pitData, on a worker), they are put in here, as o.pre puts them in at the making. Until then nothing is a pit and no wall top is floor */
  setPre:function(p){if(!p||!p.pits||!p.safe)return false;PITS=p.pits;SAFE=p.safe;(p.openp||[]).forEach(function(k){OPENP.add(k);});var T=p.tops||[],i;for(i=0;i+9<T.length;i+=10){var P=[[T[i],T[i+1],T[i+2]],[T[i+3],T[i+4],T[i+5]],[T[i+6],T[i+7],T[i+8]]],z=T[i+9],q={p:P,z0:z,z1:z,top:1,X0:Math.min(P[0][0],P[1][0],P[2][0]),X1:Math.max(P[0][0],P[1][0],P[2][0]),Y0:Math.min(P[0][1],P[1][1],P[2][1]),Y1:Math.max(P[0][1],P[1][1],P[2][1]),c:1};add(FLO,q,q.X0,q.Y0,q.X1,q.Y1);if(q.z1>ZTOP)ZTOP=q.z1;TOPF.push(T[i],T[i+1],T[i+2],T[i+3],T[i+4],T[i+5],T[i+6],T[i+7],T[i+8],z);}return true;},
  pits:function(){return PITS;},pitData:function(){return{pits:PITS,safe:SAFE,openp:OPENP,tops:new Float64Array(TOPF)};}};
}
function roomAtPos(model,x,y,z){var cx=Math.floor(x),cy=Math.floor(y),cz=Math.floor(z+.02);var rs=model.rooms||[];for(var i=0;i<rs.length;i++){var r=rs[i];if(r.kind==='void')continue;if(cx>=r.x&&cx<r.x+r.w&&cy>=r.y&&cy<r.y+r.d&&cz>=r.z&&cz<r.z+r.h)return r;}return null;}
/* ---------------- FIRST-PERSON RENDER DATA ---------------- */
function rgb01(h,fb){h=String(h||'');var m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(h);if(!m){var r=/rgba?\(([^)]+)\)/.exec(h);if(r){var p=r[1].split(',').map(Number);return[p[0]/255,p[1]/255,p[2]/255];}return fb||[.8,.8,.8];}h=m[1];if(h.length===3)h=h.split('').map(function(c){return c+c;}).join('');return[0,2,4].map(function(i){return parseInt(h.substr(i,2),16)/255;});}
/* THE FLOORS OF A BUILDING (2026-11-19, for the game's Grey theme; owner: "make sure the floor varients are nicely fit
   too", "all our building elements should follow a mathmatical complitmentary attidued towards our worlds assets").
   Which floor every cube of the building stands on, so a look can give floors side by side different tones with the
   border exactly on a wall. A FLOOR ENDS WHERE A WALL STANDS, not where the plan's room ends: blk is, for each side
   of each cube, how much of its length a wall's face stands on (both faces count: a whole wall is 2, a doorway's two
   jambs about 1, a wide opening's thin jambs under a half); under a half there is no wall there and the floor runs
   on. The floors are then given one of three tones so that two that meet differ where three tones allow.
   Returns {x0,y0,z0,w,h,l,d,rooms,floors}: d is w*h*l bytes, a storey after a storey, 0 no room, else tone*80
   (80, 160, 240). null for a plan with no whole-cube rooms or one too large for a picture */
function povFloorMap(model,els){
 try{
  var rs=(model.rooms||[]).filter(function(r){return r.kind!=='void';});if(!rs.length)return null;
  var x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9,ok=true;
  rs.forEach(function(r){if(r.x!==Math.floor(r.x)||r.y!==Math.floor(r.y)||r.w!==Math.floor(r.w)||r.d!==Math.floor(r.d))ok=false;x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);z0=Math.min(z0,r.z);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.d);z1=Math.max(z1,r.z+(r.h||1));});
  var W=x1-x0,H=y1-y0,L=z1-z0;if(!ok||W<1||H<1||L<1||W>2048||H*L>4096)return null;
  var own=new Int32Array(W*H*L).fill(-1);
  rs.forEach(function(r,i){for(var z=r.z;z<r.z+(r.h||1);z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)own[((z-z0)*H+(y-y0))*W+(x-x0)]=i;});
  var blk={};
  els.forEach(function(e){if(e.l!==1)return;e.f.forEach(function(f){
   if(f.ghost||f.det)return;var ax=Math.abs(f.n[0])>.9?0:Math.abs(f.n[1])>.9?1:-1;if(ax<0)return;
   var p=f.w[0][ax],b=Math.round(p);if(Math.abs(p-b)>.2)return;/* a wall stands on a side of a cube */
   var u0=1e9,u1=-1e9,q0=1e9,q1=-1e9;f.w.forEach(function(v){var u=v[1-ax];u0=Math.min(u0,u);u1=Math.max(u1,u);q0=Math.min(q0,v[2]);q1=Math.max(q1,v[2]);});
   if(q1-q0<.15)return;
   for(var k=Math.floor(q0+.001);k<q1-.001;k++){if(Math.max(q0,k)-k>.3)continue;/* it starts at the floor (a lintel does not part a floor) */
    for(var c=Math.floor(u0+.001);c<u1-.001;c++){var ov=Math.min(u1,c+1)-Math.max(u0,c);if(ov<=0)continue;var kk=ax===0?'X:'+b+','+c+','+k:'Y:'+c+','+b+','+k;blk[kk]=(blk[kk]||0)+ov;}}
  });});
  var par=rs.map(function(r,i){return i;}),fnd=function(i){while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;},prs=[];
  var see=function(a,b,c1,c2){if(b<0)return;if((blk[bkey(c1,c2)]||0)<.5)par[fnd(a)]=fnd(b);else if(b!==a)prs.push(a,b);};
  for(var z=0;z<L;z++)for(var y=0;y<H;y++)for(var x=0;x<W;x++){var a=own[(z*H+y)*W+x];if(a<0)continue;
   if(x+1<W)see(a,own[(z*H+y)*W+x+1],[x+x0,y+y0,z+z0],[x+x0+1,y+y0,z+z0]);if(y+1<H)see(a,own[(z*H+y+1)*W+x],[x+x0,y+y0,z+z0],[x+x0,y+y0+1,z+z0]);}
  var adj=rs.map(function(){return{};});for(var q=0;q<prs.length;q+=2){var ra=fnd(prs[q]),rb=fnd(prs[q+1]);if(ra!==rb){adj[ra][rb]=1;adj[rb][ra]=1;}}
  var col=[],ng=0;rs.forEach(function(r,i){if(fnd(i)!==i)return;ng++;var used={};Object.keys(adj[i]).forEach(function(j){if(col[j]!=null)used[col[j]]=1;});var c=0;while(used[c]&&c<2)c++;col[i]=c;});
  /* A BRIDGE BETWEEN BUILDINGS IS NO ROOM'S FLOOR (2026-11-25): it took the grey of the room at its door, so the two buildings it joins gave it two greys (8 of 10 bridges looked at round story 3,7 were not the first grey) and it changed under your feet as the world moved from one building's picture to the other's. It is the first grey in every picture; the rooms' greys are as they were */
  var brI={};((model.infinity&&model.infinity.bridges)||[]).forEach(function(q){(q.rooms||[]).forEach(function(id){brI[id]=1;});});
  var data=new Uint8Array(W*H*L);for(var k2=0;k2<data.length;k2++)data[k2]=own[k2]<0||brI[rs[own[k2]].id]?0:(col[fnd(own[k2])]+1)*80;
  return{x0:x0,y0:y0,z0:z0,w:W,h:H,l:L,d:data,rooms:rs.length,floors:ng};
 }catch(e){return null;}
}
/* PAVING (FLOORX.pave; owner, 2026-11-23, card 1 of concepts/LABRYNTH_floors.html, "Paving, not a grid"): what the page
   needs to lay the floors as paving in place of the even grid (povFloorGrid, index.html), cube by cube, so the paving
   runs on where two floors meet with no wall between (owner, of the first try, where each room was paved alone with a
   border on every side: "the floors are off"). c: every floor cube [x, y, height, walls], walls a bit for each side
   that has one (1 south, 2 east, 4 north, 8 west): a side has a wall unless the cube across is floor of the same room,
   or of another room with no wall between (walls 'none'), or both are roof. Floor cubes: every room's floor but a
   void's (bridges too), and every roof cube a run builds with nothing standing on it. d: every doorway between two
   floor cubes, [axis, the wall's line, the cube along it, height]; dw the doorway's width */
function povPave(model,o){var C=[],D=[],own=new Map(),walls=model.walls||{},rooms=(model.rooms||[]).filter(function(r){return r.kind!=='void';}),occ=buildOcc(rooms),rf=o.roofs;
 rooms.forEach(function(r){for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)own.set(ck(x,y,r.z),r.id);});
 if(rf)rooms.forEach(function(r){if(rf!==true&&!(rf.has&&rf.has(r.id)))return;var k=r.z+r.h;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var K=ck(x,y,k);if(!occ.has(K)&&!own.has(K))own.set(K,'R');}});
 var SD=[[0,-1],[1,0],[0,1],[-1,0]];
 own.forEach(function(id,K){var c=K.split(',').map(Number),m=0;for(var d=0;d<4;d++){var n=[c[0]+SD[d][0],c[1]+SD[d][1],c[2]],nid=own.get(ck(n[0],n[1],n[2])),open=false;
   if(nid!==undefined){if(nid===id)open=true;else if(id!=='R'&&nid!=='R')open=walls[bkey(c,n)]==='none';}if(!open)m|=1<<d;}C.push([c[0],c[1],c[2],m]);});
 (model.links||[]).forEach(function(L){if(L.kind!=='door')return;var w=walls[L.key];if(w!==undefined&&w!=='door')return;var q=parseKey(L.key),c=keyCells(q.ax,q.P,q.a,q.z);
  if(!own.has(ck(c[0][0],c[0][1],c[0][2]))||!own.has(ck(c[1][0],c[1][1],c[1][2])))return;D.push([q.ax==='X'?0:1,q.P,q.a,q.z]);});
 return{c:C,d:D,dw:+o.doorWidth||.661,nog:rooms.filter(function(r){return r.plainRoof&&!r.noroof;}).map(function(r){return[r.x-.6,r.y-.6,r.x+r.w+.6,r.y+r.d+.6,r.z+r.h];})/* THE COURT (owner, 2026-12-03: "no marks on the top"): no paving and no grid on its roofs */,
  fine:rooms.filter(function(r){return r.plainRoof;}).map(function(r){return[r.x,r.y,r.x+r.w,r.y+r.d,r.z];})/* THE COURT's floors in slabs half the size (owner, 2026-12-03: "make the tyles smaller", picked "Half size, same pattern"): x0, y0, x1, y1, height */};}
function buildPOV(model,st,o){
 o=o||{};
 var els=buildScene(model,{yaw:45,pitch:35,cutaway:false,section:99,roofs:o.roofs&&o.roofs.has?o.roofs:o.roofs!==false,columns:o.columns!==false,details:o.details!==false,tiles:!!o.tiles,hallMode:o.hallMode,hallWidth:o.hallWidth,doorWidth:o.doorWidth,openings:o.openings,roundOpen:o.roundOpen,cull:false,raw3d:true});
 var wire=!st||!st.tones,bg=rgb01(o.bg||(st&&st.bg),[.96,.95,.92]),ln=rgb01(st&&st.line,[.1,.1,.1]);
 var tones=wire?[bg,bg,bg,bg,bg]:st.tones.map(function(c){return rgb01(c);}),poche=rgb01(st&&st.poche,ln),glass=rgb01(st&&(st.tint||st.glass),[.75,.85,.9]);
 var P=[],N=[],Cc=[],GP=[],GN=[],GC=[],E=[],SG=[],KN=[];/* KN: what each triangle is (knd, below) */
 function g(p){return[p[0],p[2],-p[1]];}
 /* edgesOnly: the lines alone (the faint world, which draws no faces): no faces are cut into triangles, which is most of the time this takes */
 els.forEach(function(e){e.f.forEach(function(f){
  if(f.ghost)return;/* a roof cut's lid: for the body only */
  if(o.edgesOnly){if(f.t===6&&!o.glassEdges)return;var pe=f.w,ke=pe.length;for(var ie=0;ie<ke;ie++){if(f.e&&!f.e[ie])continue;var ae=g(pe[ie]),be=g(pe[(ie+1)%ke]);E.push(ae[0],ae[1],ae[2],be[0],be[1],be[2]);}
   if(f.h)f.h.forEach(function(h){for(var j=0;j<h.length;j++){var a2=g(h[j]),b2=g(h[(j+1)%h.length]);E.push(a2[0],a2[1],a2[2],b2[0],b2[1],b2[2]);}});return;}
  var r=triPoly(f.w,f.h,f.n);if(!r.t.length)return;
  var isG=f.t===6,col=isG?glass:f.t===5?poche:(tones[f.t]||tones[0]),pa=isG?GP:P,na=isG?GN:N,ca=isG?GC:Cc,n=g(f.n);
  for(var i=0;i<r.t.length;i+=3){var A=r.v[r.t[i]],B=r.v[r.t[i+1]],D=r.v[r.t[i+2]],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=D[0]-A[0],vy=D[1]-A[1],vz=D[2]-A[2];
   var flip=((uy*vz-uz*vy)*f.n[0]+(uz*vx-ux*vz)*f.n[1]+(ux*vy-uy*vx)*f.n[2])<0,ord=flip?[A,D,B]:[A,B,D];
   ord.forEach(function(q){var w=g(q);pa.push(w[0],w[1],w[2]);na.push(n[0],n[1],n[2]);ca.push(col[0],col[1],col[2]);});if(!isG){SG.push(f.sg||0);KN.push((e.l&3)|((f.det&3)<<2)|(f.guard?16:0)|(f.sl?32:0));}}
  if(isG&&!o.glassEdges)return;
  var p=f.w,k=p.length;for(var i2=0;i2<k;i2++){if(f.e&&!f.e[i2])continue;var a=g(p[i2]),b=g(p[(i2+1)%k]);E.push(a[0],a[1],a[2],b[0],b[1],b[2]);}
  if(f.h)f.h.forEach(function(h){for(var j=0;j<h.length;j++){var a2=g(h[j]),b2=g(h[(j+1)%h.length]);E.push(a2[0],a2[1],a2[2],b2[0],b2[1],b2[2]);}});
 });});
 return{pos:new Float32Array(P),nrm:new Float32Array(N),col:new Float32Array(Cc),gpos:new Float32Array(GP),gnrm:new Float32Array(GN),gcol:new Float32Array(GC),edges:new Float32Array(E),bg:bg,line:ln,glass:glass,tris:P.length/9,sg:SG,
  /* knd: a byte a triangle of pos, for a look that colours kinds of thing apart: bits 0-1 the piece it belongs to
     (0 a floor slab, 1 a wall, 2 a stair or a thing standing in a room), bits 2-3 ornament (det), bit 4 a rail, bit 5 the slab's own (sl: a cut roof's and a dome bay's pieces of top and
     underside and a cut's sides are det for the body, yet they are the slab: owner, 2026-11-24, of a cut roof seen from
     under it in Grey, pale ornament grey beside the ceilings: "can we blend these roofs better", "just change the color").
     flm: THE FLOORS OF A BUILDING (povFloorMap). Neither changes what is drawn; the game's Grey theme reads them */
  knd:new Uint8Array(KN),flm:o.edgesOnly?null:povFloorMap(model,els),pave:o.edgesOnly||!(FLOORX&&FLOORX.pave)?null:povPave(model,o)/* PAVING */,fw:els.fw||[]/* FLOORW: the floor pieces built (the page draws what moves) */};
}
/* THE FAINT WORLD, ONE LINE A WALL (owner, 2026-11-16: "the outlines on the unbuilt levels need to be brighter and
   thinner"). A wall is about .07 of a cube thick and both its faces are outlined, so every wall of a faint building was
   two lines side by side: a few pixels apart close to, and from a building or two away the pair ran together into one
   soft stroke twice as wide. A slab's top and underside (.1 apart) the same. faintLines(edges) takes buildPOV's lines
   and lays each face's lines on the middle of its wall or slab: a point within .045 of the half-cube grid across the
   ground is put on it (wall faces stand at .03 and .04 either side of a whole or a half cube), a height from .1 under a
   whole cube to just over it is put on that cube. What then lies on another line, or has no length (the edges through a
   wall's thickness), is left out: about 40% of the lines are kept, so the faint world also costs less to put together
   and to draw. For the far world only; a built room keeps both its faces */
function faintLines(e){var m=e.length/6|0,o=new Float32Array(e.length),n=0,S=1;while(S<m*2)S<<=1;var tb=new Int32Array(S).fill(-1),M=S-1,a=new Float64Array(6),f=new Float32Array(6),k,i,v,r,h,s,j,q,same;
 for(k=0;k+5<e.length;k+=6){for(i=0;i<6;i++){v=e[k+i];if(i===1||i===4){r=Math.round(v);a[i]=v<=r+.005&&v>=r-.105?r:v;}else{r=Math.round(v*2)/2;a[i]=Math.abs(v-r)<=.045?r:v;}}
  if(a[0]===a[3]&&a[1]===a[4]&&a[2]===a[5])continue;
  if(a[0]>a[3]||(a[0]===a[3]&&(a[1]>a[4]||(a[1]===a[4]&&a[2]>a[5]))))for(i=0;i<3;i++){s=a[i];a[i]=a[i+3];a[i+3]=s;}/* one way round, so a line drawn twice is found */
  h=0;for(i=0;i<6;i++){f[i]=a[i];h=Math.imul(h^(Math.round(a[i]*1024)|0),0x9E3779B1);h^=h>>>15;}
  j=h&M;same=false;while((q=tb[j])>=0){if(o[q]===f[0]&&o[q+1]===f[1]&&o[q+2]===f[2]&&o[q+3]===f[3]&&o[q+4]===f[4]&&o[q+5]===f[5]){same=true;break;}j=(j+1)&M;}
  if(same)continue;tb[j]=n;for(i=0;i<6;i++)o[n++]=f[i];}
 return o.slice(0,n);}
/* ---------------- PDF (one JPEG image per page) ---------------- */
function makePDF(pages,title,author){
 /* pages: [{jpeg:Uint8Array,w:px,h:px,wPt,hPt}] -> Uint8Array PDF 1.4 */
 var enc=function(s){var a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i)&255;return a;};
 var chunks=[],len=0,offs=[];function put(x){var b=typeof x==='string'?enc(x):x;chunks.push(b);len+=b.length;}
 function obj(n,body){offs[n]=len;put(n+' 0 obj\n');if(typeof body==='string')put(body);else body();put('\nendobj\n');}
 function pstr(s){return '('+String(s).replace(/[^\x20-\x7e]/g,'').replace(/([\\()])/g,'\\$1')+')';}
 put('%PDF-1.4\n');put(new Uint8Array([37,226,227,207,211,10]));
 var n=pages.length,kids=[];for(var i=0;i<n;i++)kids.push((4+i*3)+' 0 R');
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,'<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>');
 obj(3,'<< /Title '+pstr(title||'Cube Maze Studio')+(author?' /Author '+pstr(author):'')+' /Producer (Cube Maze Studio) /Creator (Cube Maze Studio) >>');
 pages.forEach(function(p,i){var pn=4+i*3,cn=pn+1,im=pn+2,W=+p.wPt.toFixed(2),H=+p.hPt.toFixed(2),cs='q '+W+' 0 0 '+H+' 0 0 cm /Im0 Do Q';
  obj(pn,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /XObject << /Im0 '+im+' 0 R >> >> /Contents '+cn+' 0 R >>');
  obj(cn,'<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');
  obj(im,function(){put('<< /Type /XObject /Subtype /Image /Width '+p.w+' /Height '+p.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+p.jpeg.length+' >>\nstream\n');put(p.jpeg);put('\nendstream');});});
 var total=4+n*3,xref=len,x='xref\n0 '+total+'\n0000000000 65535 f \n';for(var k=1;k<total;k++)x+=String(offs[k]).padStart(10,'0')+' 00000 n \n';
 put(x+'trailer\n<< /Size '+total+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 var out=new Uint8Array(len),o=0;chunks.forEach(function(c){out.set(c,o);o+=c.length;});return out;
}
return{JOURNEY:JOURNEY,journeySettings:journeySettings,journeyBuilding:journeyBuilding,journeyPort:journeyPort,journeyGoal:journeyGoal,journeyBusy:journeyBusy,TOWER:TOWER,towerTop:towerTop,towerDome:towerDome,journeyJoin:journeyJoin,journeyWindow:journeyWindow,journeySettings:journeySettings,journeyBuilding:journeyBuilding,get INF_CELL(){return INF_CELL;},get INF_FIT(){return INF_FIT;},get INF_PITCH(){return INF_PITCH;},/* LARGER BUILDINGS: live, as the world's rules set them (infSize) */get INF_BIG(){return INF_BIG;},INF_SIZE:INF_SIZE,infLat:infLat,infO:infO,infSz:infSz,infD:infD,infCellIn:infCellIn,storySpan:storySpan,storyShift:storyShift,STORY_SPAN_MAX:STORY_SPAN_MAX,infinityBuilding:infinityBuilding,infinityPlace:infinityPlace,infinityGoal:infinityGoal,goalHallRoom:goalHallRoom,infinityPorts:infinityPorts,infinityEdge:infinityEdge,infinityWindow:infinityWindow,infinityFaintBuilding:infinityFaintBuilding,infinityFaintEdge:infinityFaintEdge,INF_MASS:INF_MASS,INF_MASS_BRIDGE:INF_MASS_BRIDGE,INF_HORIZON:INF_HORIZON,infinityShape:infinityShape,infinityShapeLines:infinityShapeLines,infinityMass:infinityMass,infinityMassEdge:infinityMassEdge,infinitySpan:infinitySpan,infinityForget:infinityForget,infinityEra:infinityEra,infinityEraArch:infinityEraArch,INF_ERA:INF_ERA,storyEdit:storyEdit,infinityRules:infinityRules,storyWorld:storyWorld,storyBuilding:storyBuilding,storyPro:storyPro,STORY_POINTS:STORY_POINTS,STORY_POINTS_MORE:STORY_POINTS_MORE,STORY_POINTS_AT:STORY_POINTS_AT,STORY_POINTS_ROOM:STORY_POINTS_ROOM/* the points of wisdom cut in the world, for WHAT WE HAVE LEARNED (index.html gmLrn) */,storyProCell:storyProCell,storyProBuilding:storyProBuilding,STORY_LIM:STORY_LIM,STORY_SEATS:STORY_SEATS,STORY_SCRIBE:STORY_SCRIBE,STORY_PRO:STORY_PRO,STORY_FIN:STORY_FIN,storyLv:storyLv,storyCube:storyCube,storyOver:storyOver,INF_VIEW:INF_VIEW,get INF_LAYER(){return INF_LAYER;},infKey:infKey,infinityShaft:infinityShaft,infinityTube:infinityTube,infinityTubeDir:infinityTubeDir,infinityCubeKey:infinityCubeKey,infinityTubePath:infinityTubePath,infinityFaintTube:infinityFaintTube,tubeLines:tubeLines,tubeRound:tubeRound,tubeAt:tubeAt,tubeStops:tubeStops,INF_TUBE_R:INF_TUBE_R,TUBE_BORE:TUBE_BORE,INF_TUBE_BEND:INF_TUBE_BEND,infinityVert:infinityVert,gameLayer:gameLayer,gameRoofs:gameRoofs,roofLayer:roofLayer,spireSpot:spireSpot,spireWatcher:spireWatcher,roofCrowns:roofCrowns,CROWN:CROWN,makeRng:makeRng,CLIMB:CLIMB,WEIGHT:WEIGHT,weightParts:weightParts,MOVE:MOVE,GAME_CFG:GAME_CFG,isPad:isPad,PAD:PAD,STAIR_RUN:STAIR_RUN,STAIR_N:STAIR_N,stairSpan:stairSpan,isVert:isVert,ladderInfo:ladderInfo,LAD:LAD,makePDF:makePDF,buildPOV:buildPOV,faintLines:faintLines,rgb01:rgb01,fixStairs:fixStairs,makeWalker:makeWalker,roomAtPos:roomAtPos,buildMesh:buildMesh,meshToGLB:meshToGLB,meshToOBJ:meshToOBJ,triPoly:triPoly,DEFAULTS:DEFAULTS,MODES:MODES,STYLES:STYLES,FOOTPRINTS:FOOTPRINTS,SHAPE_EXEMPT:SHAPE_EXEMPT,SYMS:SYMS,solveMaze:solveMaze,makeSheet:makeSheet,makePuzzle:makePuzzle,PAPERS:PAPERS,gifEncode:gifEncode,stylePalette:stylePalette,quantize:quantize,generate:generate,buildScene:buildScene,relief:relief,roofx:roofx,stairx:stairx,floorx:floorx,floorw:floorw,drawScene:drawScene,sceneToSVG:sceneToSVG,exportBounds:exportBounds,groundAt:groundAt,groundAtZ:groundAtZ,projectPt:projectPt,normalize:normalize,reach:reach,buildOcc:buildOcc,ck:ck,bkey:bkey,
 edit:{toggleHole:toggleHole,validateHoles:validateHoles,getRoom:getRoom,addRoomAt:addRoomAt,removeRoom:removeRoom,moveRoom:moveRoom,resizeRoom:resizeRoom,duplicateRoom:duplicateRoom,toggleLink:toggleLink,cycleWall:cycleWall,addStairUp:addStairUp,addCorridor:addCorridor,restoreWalls:restoreWalls,disconnectAll:disconnectAll,validateLinks:validateLinks,setKind:setKind,moveGroup:moveGroup,setRect:setRect,makeClip:makeClip,placeClip:placeClip,linkToRest:linkToRest},SHAPE_NAME:SHAPE_NAME,shapeOfMask:shapeOfMask};
})();
if(typeof window!=='undefined')window.CMS=CMS;
