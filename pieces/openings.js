/* THE PIECES: OPENINGS (app/pieces/base.js has the rules and the registry). Doorway heads, window shapes, walls cut
   through. Each piece: {id, name, kind:'door'|'window'|'wall', era, amt:{early,middle,late,endless}, ok(c,d,forced),
   head(c,d,h) for a door (returns {arc,ojz,sharp,after}), build(c,h) for a window or a wall}.
   A door piece keeps the doorway core.js makes: o0..o1 wide, open to ojz (over head height, .7 and up from the floor).
   A window piece's opening holds the window's own (o0 .17 .. o1 .83 along the cube, oz0 .3 .. oz1 .82 of the wall's
   height), so the vault through it is as before, and is not blocked. A wall piece shuts what a body could pass. */
(globalThis.LAB_SRC_openings=function(P){if(!P||!P.add)return;/* named so the page can hand its text to its workers (preSpawn in index.html) */

/* 01 POINTED ARCH (owner's pick, 2026-11-20). A doorway whose head rises to a point from two arcs, drawn as a drop arch
   flattened to the rise the round arch's room allows; and the window of the same family */
P.add({id:'pointed',name:'Pointed arch',kind:'door',era:'late',amt:{early:0,middle:0,late:35,endless:10},
 head:function(c,d){var o0=d.o0,o1=d.o1,ojz=d.oz1-.2,rise=Math.min(.26,c.z1-.06-ojz);if(ojz-c.z0<.55||rise<.12)return null;
  return {arc:P.arcs.pointed(o0,o1,ojz,rise,1.6,16),ojz:ojz};}});
P.add({id:'pointedw',name:'Pointed window',kind:'window',era:'late',amt:{early:0,middle:0,late:35,endless:10},
 build:function(c){var a0=c.a0,H=c.H,o0=a0+.17,o1=a0+.83,oz0=c.z0+H*.3,oz1=c.z0+H*.82,rise=Math.min(.14,c.z1-.05-oz1);if(rise<.06)return false;
  var arc=P.arcs.pointed(o0,o1,oz1,rise,1.6,12),hole=[[o0,oz0],[o1,oz0]].concat(arc.slice().reverse()),curve=[];
  for(var k=0;k<hole.length;k++)curve[k]=k>=2&&k<hole.length-1;/* the sill and the right jamb are straight, the arcs curve, the left jamb (the last edge, back to the sill) straight */
  hole.curve=curve;return P.cutWall(c,[hole],{block:false});}});

/* ---------------- shared by the pieces below ---------------- */
var PI=Math.PI,TAU=2*PI;
/* the highest a hole may reach: the wall's top, or under the slab of the floor above where the wall runs up through it */
function zTopOf(c){return Math.min(c.z1,c.z0+1-(c.T||.1));}
/* the panel a wall piece cuts in: a rim of wall all round (the posts at the ends take hT of it) */
function panel(c){return {u0:c.a0+.08,u1:c.a1-.08,zb:c.z0+.04,zt:zTopOf(c)-.04,cu:c.a0+.5};}
/* a wall piece stays off a hallway's walls and the walls beside a stair, a ladder, a pad or a hole (as the maze cut);
   the sandbox's finish (forced) puts it where it is asked */
function wallOk(c,d,forced){return !!forced||(!c.inHall&&!(c.i&&(c.busy(c.i.c1)||c.busy(c.i.c2))));}
/* a little stream of numbers from a piece's own hash (the same wall, the same numbers) */
function rnd(h){var s=((h>>>0)^0x9e3779b9)>>>0;return function(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
/* SMOOTH GROUPS a lobe or a side: core.js gives a doorway's whole head one smooth group (or none: sharp); a head of
   several curves (lobes meeting in cusps, an ogee's two sides meeting in its point) wants one group a curve, so the
   cusps and the point keep their line and the curves none. grp[k]: the group of the head's segment k. The head's faces
   are the last ones core.js drew before after() (one a segment, from W(arc[k],-hT)); checked before they are touched */
function regroupHead(c,arc,grp){var L=c.e&&c.e.f,n=arc.length-1;if(!L||L.length<n)return;var st=L.length-n,p=c.W(arc[0][0],-c.hT,arc[0][1]),f=L[st];
 if(!f||!f.w||!f.w[0]||Math.abs(f.w[0][0]-p[0])>1e-6||Math.abs(f.w[0][1]-p[1])>1e-6)return;
 var q=c.W(arc[n-1][0],-c.hT,arc[n-1][1]),g=L[L.length-1];if(!g||!g.w||Math.abs(g.w[0][0]-q[0])>1e-6||Math.abs(g.w[0][1]-q[1])>1e-6)return;
 var G={};for(var k=0;k<n;k++){var id=grp[k];if(!id)continue;L[st+k].sg=G[id]||(G[id]=c.sg());}}
/* and the same for a hole cut by P.cutWall: its insides are drawn one a hole edge, after the wall's two faces (the hole
   given counter-clockwise, so cutWall keeps its order). st: the count of faces before cutWall */
function regroupHole(c,st,grp){var L=c.e&&c.e.f;if(!L)return;var G={};for(var k=0;k<grp.length;k++){var id=grp[k],f=L[st+2+k];if(!id||!f)continue;f.sg=G[id]||(G[id]=c.sg());}}
/* LOBES: a segmental arc of rise rb over (o0,zs)..(o1,zs) broken into nl chords, each chord the foot of a half circle
   standing out of the arc: lobes, the cusps between them points of the wall. m segments a lobe. Returns the head and
   seg[k], the lobe of segment k. Never under zs inside o0..o1 (a lobe leaves its chord's foot going up and out) */
function lobes(o0,o1,zs,rb,nl,m){var aw=(o1-o0)/2,cx=(o0+o1)/2,Rm=(aw*aw+rb*rb)/(2*rb),zc=zs+rb-Rm,ts=Math.atan2(zs-zc,-aw),te=PI-ts,C=[],out=[[o0,zs]],seg=[],k,i;
 for(k=0;k<=nl;k++){var t=ts+(te-ts)*k/nl;C.push([cx+Rm*Math.cos(t),zc+Rm*Math.sin(t)]);}C[0]=[o0,zs];C[nl]=[o1,zs];
 for(k=0;k<nl;k++){var A=C[k],B=C[k+1],mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2,rho=Math.hypot(B[0]-A[0],B[1]-A[1])/2,vx=(B[0]-A[0])/(2*rho),vz=(B[1]-A[1])/(2*rho),ux=-vz,uz=vx;
  for(i=1;i<=m;i++){var s=PI*i/m;out.push(i===m?[B[0],B[1]]:[mx-vx*rho*Math.cos(s)+ux*rho*Math.sin(s),mz-vz*rho*Math.cos(s)+uz*rho*Math.sin(s)]);seg.push(k+1);}}
 return {arc:out,seg:seg};}
/* the lobed head that fits under a rise: the arc as tall as allowed (no lower than lo of a half circle), flattened (in height only) when even that is too tall */
function lobesFit(o0,o1,zs,budget,nl,m,lo){var aw=(o1-o0)/2,rb=aw,L=null,ht=0;for(var it=0;it<12;it++){L=lobes(o0,o1,zs,rb,nl,m);ht=P.bbox(L.arc)[3]-zs;if(ht<=budget||rb*.85<aw*(lo||.2))break;rb*=.85;}
 if(ht>budget){var k=budget/ht;L.arc=L.arc.map(function(p){return [p[0],zs+(p[1]-zs)*k];});}return L;}
/* OGEE: each side an S (a Bezier out, then in) to a point over the middle, natural rise 1.4 half widths, flattened to the
   rise asked. n segments a side; seg[k] 1 on the left side, 2 on the right */
function ogeeArc(o0,o1,zs,rise,n){var a=(o1-o0)/2,cx=(o0+o1)/2,k=Math.min(1,rise/(1.4*a)),bz=function(p0,p1,p2,p3,u){var q=1-u;return q*q*q*p0+3*q*q*u*p1+3*q*u*u*p2+u*u*u*p3;},out=[[o0,zs]],seg=[],i,t;
 for(i=1;i<=n;i++){t=i/n;out.push([bz(cx-a,cx-a,cx,cx,t),zs+k*a*bz(0,.9,.45,1.4,t)]);seg.push(1);}
 for(i=1;i<=n;i++){t=i/n;out.push(i===n?[o1,zs]:[bz(cx,cx,cx+a,cx+a,t),zs+k*a*bz(1.4,.45,.9,0,t)]);seg.push(2);}return {arc:out,seg:seg};}
/* A CIRCLE through the jambs' tops (o0,zs),(o1,zs), its middle at zc over them: the arc from the left jamb out round the
   top to the right jamb, wider than the doorway between (a horseshoe, or a round door) */
function circleArc(o0,o1,zs,zc,R,n){var aw=(o1-o0)/2,cx=(o0+o1)/2,al=Math.atan2(zc-zs,aw),t0=PI+al,t1=-al,out=[];
 for(var i=0;i<=n;i++){var t=t0+(t1-t0)*i/n;out.push([cx+R*Math.cos(t),zc+R*Math.sin(t)]);}out[0]=[o0,zs];out[n]=[o1,zs];return out;}
/* a hole under a window's head: the sill and the jambs of the window's own rectangle, the head (from o0 to o1) over it.
   Counter-clockwise; curve: which edges (by the point they start at) are the head's */
function windowHole(c,head){var o0=c.a0+.17,o1=c.a0+.83,oz0=c.z0+c.H*.3,hole=[[o0,oz0],[o1,oz0]].concat(head.slice().reverse()),curve=[];
 for(var k=0;k<hole.length;k++)curve[k]=k>=2&&k<hole.length-1;hole.curve=curve;return hole;}
function inU(c,arc){var b=P.bbox(arc);return b[0]>=c.a0+c.hT+.025&&b[2]<=c.a1-c.hT-.025;}

/* ================= DOORWAY HEADS ================= */
/* 02 CUSPED ARCH. The head broken into five lobes with cusps of wall between them (points of the wall itself, no added
   piece), as tall as the pointed arch's room allows: the lobes stand on a segmental arc, flattened only when a wide
   doorway leaves no other way. Each lobe one smooth group, a line at each cusp */
P.add({id:'cusp',name:'Cusped arch',kind:'door',era:'late',amt:{early:0,middle:0,late:5,endless:3},
 head:function(c,d){var ojz=d.oz1-.2,budget=Math.min(.3,zTopOf(c)-.05-ojz);if(ojz-c.z0<.55||budget<.14)return null;
  var L=lobesFit(d.o0,d.o1,ojz,budget,5,10,.7);if(!inU(c,L.arc))return null;
  return {arc:L.arc,ojz:ojz,sharp:true,after:function(){regroupHead(c,L.arc,L.seg);}};}});
/* 03 OGEE OPENING. Each side an S curve, out and then in, to a point; one smooth group a side, a line at the point */
P.add({id:'ogee',name:'Ogee opening',kind:'door',era:'late',amt:{early:0,middle:0,late:5,endless:3},
 head:function(c,d){var ojz=d.oz1-.2,rise=Math.min(.3,zTopOf(c)-.05-ojz);if(ojz-c.z0<.55||rise<.14)return null;
  var O=ogeeArc(d.o0,d.o1,ojz,rise,24);return {arc:O.arc,ojz:ojz,sharp:true,after:function(){regroupHead(c,O.arc,O.seg);}};}});
/* 04 HORSESHOE ARCH. A horseshoe head (a circle a quarter wider than the doorway, as the concept's: more than half
   of it standing over the jambs). The square frame round it (the alfiz) is gone (owner 2026-11-20: "remove this from
   all"); the head keeps the size and place it had in the frame. The doorway holds its full width up to where the
   circle crosses the jambs' line again (.62 and up), higher everywhere inside */
var HF={fw:.035,gap:.02};/* the old frame's room, kept so the head is where it was */
P.add({id:'horse',name:'Horseshoe arch',kind:'door',era:'late',amt:{early:0,middle:0,late:4,endless:2},
 ok:function(c,d,forced){return !!forced||!(c.i&&(c.busy(c.i.c1)||c.busy(c.i.c2)));},
 head:function(c,d){var o0=d.o0,o1=d.o1,aw=(o1-o0)/2,cu=(o0+o1)/2,Ht=zTopOf(c),R=Math.min(1.25*aw,aw+.045,cu-(c.a0+c.hT+.008)-HF.fw-HF.gap);if(R<aw+.03)return null;
  var s=Math.sqrt(R*R-aw*aw),zc=Ht-.012-HF.fw-HF.gap-R,zs=zc-s;if(zc+s-c.z0<.62||zs-c.z0<.02)return null;
  return {arc:circleArc(o0,o1,zs,zc,R,56),ojz:zs};}});
/* 05 ROUND DOOR (the concept's id is round; rounddoor here, since settings.arch.round is core.js's rounded room corners and a
   piece's amount is written into settings.arch under its id). The doorway a whole circle cut in the wall, its foot just under the floor: the jambs are stubs and the
   circle runs on out past them and round. The doorway's full width stays open to where the circle crosses the jambs'
   line again (.62 and up; under the middle .8 and more), so a body walks through as before */
P.add({id:'rounddoor',name:'Round door',kind:'door',era:'any',amt:{early:3,middle:3,late:2,endless:3},
 head:function(c,d){var o0=d.o0,o1=d.o1,aw=(o1-o0)/2,cu=(o0+o1)/2,Ht=zTopOf(c)-c.z0,R=Math.min(.43,cu-(c.a0+c.hT+.03),(Ht-.035+.02)/2);if(R<aw+.03)return null;
  var s=Math.sqrt(R*R-aw*aw),zc=R-.02;if(zc-s<.012)zc=s+.012;if(zc+R>Ht-.035||zc+s<.62)return null;
  return {arc:circleArc(o0,o1,c.z0+zc-s,c.z0+zc,R,64),ojz:c.z0+zc-s};}});

/* ================= WINDOWS ================= */
/* the window's own rectangle (o0 .17 .. o1 .83, oz0 .3 .. oz1 .82 of the height) open under the head: a vault through it
   is as before, and nothing blocks it */
/* 06 CUSPED WINDOW: five round lobes on a low arc over the window */
P.add({id:'cuspw',name:'Cusped window',kind:'window',era:'late',amt:{early:0,middle:0,late:6,endless:3},
 build:function(c){var o0=c.a0+.17,o1=c.a0+.83,oz1=c.z0+c.H*.82,budget=Math.min(.15,zTopOf(c)-.035-oz1);if(budget<.07)return false;
  var L=lobesFit(o0,o1,oz1,budget,5,8);if(!inU(c,L.arc))return false;var hole=windowHole(c,L.arc),grp=[0,0],k,n=L.seg.length;
  for(k=0;k<n;k++)grp.push(L.seg[n-1-k]);/* the head is walked from o1 back to o0 in the hole */grp.push(0);hole.curve=null;
  var st=c.e.f.length,r=P.cutWall(c,[hole],{block:false});regroupHole(c,st,grp);return r;}});
/* 07 OGEE WINDOW: the ogee's two S curves over the window, flattened to the room under the wall's top */
P.add({id:'ogeew',name:'Ogee window',kind:'window',era:'late',amt:{early:0,middle:0,late:6,endless:3},
 build:function(c){var o0=c.a0+.17,o1=c.a0+.83,oz1=c.z0+c.H*.82,rise=Math.min(.16,zTopOf(c)-.035-oz1);if(rise<.07)return false;
  var O=ogeeArc(o0,o1,oz1,rise,16),hole=windowHole(c,O.arc),grp=[0,0],k,n=O.seg.length;
  for(k=0;k<n;k++)grp.push(O.seg[n-1-k]);grp.push(0);hole.curve=null;
  var st=c.e.f.length,r=P.cutWall(c,[hole],{block:false});regroupHole(c,st,grp);return r;}});

/* ================= WALLS CUT THROUGH ================= */
/* A full wall stays shut to the body: a hole a body could not pass (under the walker's .16 across) needs nothing more;
   a wider one is shut by a block across the cut panel (P.cutWall). Every hole has a rim of wall round it, bars .03 and up */
/* 08 STAR LATTICE: rows of eight-point stars (two squares crossed) and small diamonds between them */
P.add({id:'lattice',name:'Star lattice',kind:'wall',era:'late',amt:{early:0,middle:0,late:8,endless:2},ok:wallOk,
 build:function(c,h){var B=panel(c),r=.075,ri=r*Math.cos(PI/4)/Math.cos(PI/8),pt=.2,dr=.035,nc=4,nr=Math.min((h>>>4)&1?4:3,Math.floor((B.zt-B.zb-2*r-.04)/pt)+1),H=[],i,j,k;
  if(nr<2)return false;var zm=(B.zb+B.zt)/2,u0=B.cu-(nc-1)*pt/2,z0=zm-(nr-1)*pt/2;
  for(j=0;j<nr;j++)for(i=0;i<nc;i++){var st=[],cu=u0+i*pt,cz=z0+j*pt;for(k=0;k<16;k++){var t=k*PI/8,rr=k%2?ri:r;st.push([cu+rr*Math.cos(t),cz+rr*Math.sin(t)]);}H.push(st);}
  for(j=0;j+1<nr;j++)for(i=0;i+1<nc;i++){var du=u0+(i+.5)*pt,dz=z0+(j+.5)*pt;H.push([[du+dr,dz],[du,dz+dr],[du-dr,dz],[du,dz-dr]]);}
  return P.cutWall(c,H,{});}});/* the stars are as wide as the walker: blocked */
/* 09 HONEYCOMB SCREEN: six-sided cuts in staggered rows (a regular honeycomb, bars .03); each cut .13 across: no block */
P.add({id:'honey',name:'Honeycomb screen',kind:'wall',era:'early',amt:{early:6,middle:2,late:1,endless:2},ok:wallOk,
 build:function(c,h){var B=panel(c),r=.075,dx=.16,dy=dx*Math.sqrt(3)/2,nr=Math.min((h>>>4)&1?5:4,Math.floor((B.zt-B.zb-2*r-.02)/dy)+1),H=[],i,j,k;if(nr<2)return false;
  var zm=(B.zb+B.zt)/2,z0=zm-(nr-1)*dy/2;
  for(j=0;j<nr;j++){var n=j%2?4:5,u0=B.cu-(n-1)*dx/2;for(i=0;i<n;i++){var hx=[],cu=u0+i*dx,cz=z0+j*dy;for(k=0;k<6;k++){var t=PI/6+k*PI/3;hx.push([cu+r*Math.cos(t),cz+r*Math.sin(t)]);}H.push(hx);}}
  return P.cutWall(c,H,{block:false});}});
/* 10 MEANDER BAND: the Greek key cut through as one continuous slot, two turns of it, in a band under the wall's top
   (a full wall has no doorway: the band only). The slot is .065 across: no block */
var MEANDER=['.ooooo','.o...o','.o.ooo','.o.o..','oo.ooo'];
function cellOutline(open,cols,rows,u0,zTopRow,cs){/* the outline of the open cells (rows counted from the top), counter-clockwise, its straight runs one edge */
 var O=function(i,j){return i>=0&&j>=0&&i<cols&&j<rows&&open(i,rows-1-j);},nx={},i,j;function E(a,b,x,y){nx[a+','+b]=[x,y];}
 for(i=0;i<cols;i++)for(j=0;j<rows;j++)if(O(i,j)){if(!O(i,j-1))E(i,j,i+1,j);if(!O(i+1,j))E(i+1,j,i+1,j+1);if(!O(i,j+1))E(i+1,j+1,i,j+1);if(!O(i-1,j))E(i,j+1,i,j);}
 var out=[];Object.keys(nx).forEach(function(k0){if(!nx[k0])return;var p=[k0.split(',').map(Number)],cur=k0,g=0;while(nx[cur]&&g++<9999){var n=nx[cur];nx[cur]=null;cur=n[0]+','+n[1];if(cur===k0)break;p.push(n);}
  var q=p.filter(function(pt,ix){var a=p[(ix+p.length-1)%p.length],b=p[(ix+1)%p.length];return (b[0]-pt[0])*(pt[1]-a[1])-(b[1]-pt[1])*(pt[0]-a[0])!==0;});
  out.push(q.map(function(pt){return [u0+pt[0]*cs,zTopRow-rows*cs+pt[1]*cs];}));});return out;}
P.add({id:'meander',name:'Meander band',kind:'wall',era:'middle',amt:{early:0,middle:5,late:1,endless:2},ok:wallOk,
 build:function(c){var B=panel(c),cs=.065,per=2,cols=6*per,rows=5;if(B.zt-B.zb<rows*cs+.3)return false;
  var H=cellOutline(function(i,r){return MEANDER[r][i%6]==='o';},cols,rows,B.cu-cols*cs/2,B.zt,cs);if(H.length!==1)return false;
  return P.cutWall(c,H,{block:false});}});
/* 11 WHEEL WINDOW: a round opening split by spokes (eight, or six), its wedges the holes, an open hub in a ring.
   Spokes and ring .045; the wedges are wider than the walker: blocked */
P.add({id:'wheel',name:'Wheel window',kind:'wall',era:'middle',amt:{early:0,middle:4,late:1,endless:2},ok:wallOk,
 build:function(c,h){var B=panel(c),zm=(B.zb+B.zt)/2,ro=Math.min(.3,(B.zt-B.zb)/2-.02),rh=.065,ri=.11,w=.045,ns=(h>>>4)&1?6:8,n=Math.max(6,Math.round(64/ns)),H=[],i,k;if(ro<ri+.12)return false;
  var hub=P.circle(B.cu,zm,rh,32);hub.curve=hub.map(function(){return true;});H.push(hub);
  var di=Math.asin(w/2/ri),dO=Math.asin(w/2/ro),a0=PI/2/* a spoke straight up */;
  for(k=0;k<ns;k++){var t1=a0+k*TAU/ns,t2=t1+TAU/ns,p=[],cv=[];
   for(i=0;i<=n;i++){var t=t1+dO+(t2-t1-2*dO)*i/n;p.push([B.cu+ro*Math.cos(t),zm+ro*Math.sin(t)]);cv.push(i<n);}
   cv[n]=false;/* the spoke's side, out to in */
   for(i=0;i<=n;i++){t=t2-di-(t2-t1-2*di)*i/n;p.push([B.cu+ri*Math.cos(t),zm+ri*Math.sin(t)]);cv.push(i<n);}
   cv[2*n+1]=false;/* the other spoke's side, in to out */p.curve=cv;H.push(p);}
  return P.cutWall(c,H,{});}});
/* 12 CLERESTORY: a band of small square openings just under the wall's top (four to six, .085 square: no block) */
P.add({id:'clere',name:'Clerestory',kind:'wall',era:'early',amt:{early:5,middle:2,late:1,endless:2},ok:wallOk,
 build:function(c,h){var B=panel(c),n=4+((h>>>4)%3),q=.085,p=Math.min(.18,.72/(n-1)),u0=B.cu-(n-1)*p/2,H=[];
  for(var i=0;i<n;i++){var cu=u0+i*p;H.push(P.rect(cu-q/2,B.zt-q,cu+q/2,B.zt));}return P.cutWall(c,H,{block:false});}});
/* 13 ARROW SLITS: narrow plus-shaped slits (one to three), four equal arms meeting at the middle (owner 2026-11-20:
   plus crosses, no Latin crosses); .036 wide, .3 each way (.24 when three, so .04 of wall stays between them) */
P.add({id:'slits',name:'Arrow slits',kind:'wall',era:'early',amt:{early:5,middle:2,late:1,endless:2},ok:wallOk,
 build:function(c,h){var B=panel(c),n=1+((h>>>4)%3),w=.036/2,a=(n===3?.24:.3)/2,zm=c.z0+.45,H=[],us=n===1?[.5]:n===2?[.3,.7]:[.22,.5,.78];
  if(zm+a>B.zt||zm-a<B.zb)return false;
  us.forEach(function(f){var u=c.a0+f,z0=zm-a,z1=zm+a;H.push([[u-w,z0],[u+w,z0],[u+w,zm-w],[u+a,zm-w],[u+a,zm+w],[u+w,zm+w],[u+w,z1],[u-w,z1],[u-w,zm+w],[u-a,zm+w],[u-a,zm-w],[u-w,zm-w]]);});
  return P.cutWall(c,H,{block:false});}});
/* 14 ARCADE: the wall cut into two round-arched bays on square piers (on the cube's grid: the piers at its ends and its
   middle), over a solid low balustrade (.34, over a step). A full wall stays shut: a block across the bays */
P.add({id:'arcade',name:'Arcade',kind:'wall',era:'middle',amt:{early:0,middle:3,late:1,endless:2},ok:wallOk,
 build:function(c){var B=panel(c),zs=c.z0+.34,pm=.05,bays=[[B.u0,B.cu-pm],[B.cu+pm,B.u1]],H=[];
  var rr=(bays[0][1]-bays[0][0])/2,zsp=B.zt-rr;if(zsp-zs<.12)return false;
  bays.forEach(function(b){var p=[[b[0],zs],[b[1],zs]],cv=[false,false],n=20;for(var i=0;i<=n;i++){var t=PI*i/n;p.push([(b[0]+b[1])/2+rr*Math.cos(t),zsp+rr*Math.sin(t)]);cv.push(i<n);}
   cv[cv.length-1]=false;p[2]=[b[1],zsp];p[p.length-1]=[b[0],zsp];p.curve=cv;H.push(p);});
  return P.cutWall(c,H,{});}});

})(typeof LAB_PIECES!=='undefined'?LAB_PIECES:null);
