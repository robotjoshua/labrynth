/* THE PIECES: ROOM TYPES: iwan, pool court, stepwell, hypostyle hall, fourfold garden, theatre, bazaar vault, hedge maze court, aqueduct bridge. Picked once a building at build time from the room's own place (c.rkey(r)) and the seed, or set on a room by the sandbox (r.pt).
   The rules and the registry are in app/pieces/base.js.

   A ROOM TYPE changes only what stands inside a room, never the model (rooms, walls, links, holes): the solver's plan stays
   true. Each type's claims(c,r) is its seeded pick among the rooms it fits (P.claims asks them in load order and handles the
   sandbox's r.pt first, so one room has one type at most); rooms(c) builds in the rooms P.owns gives it. What every type keeps:
   - nothing on a stair, ladder, pad, hole, cut, the start or the goal, nor (for what stands on the floor) on a cube a
     doorway opens into: a clear ring by every doorway (keep, below);
   - every cube stays walkable from every doorway: what stands on the floor is a step (.13 a riser, the walker steps .3) or
     leaves a way round it; the hedge maze is a spanning tree of the room's cubes, checked in code before it is built;
   - what hangs overhead (beams, vaults) leaves the wells of stairs, ladders and holes above open.
   Amounts (in a hundred of the rooms a type fits): early hypo, stepwell; middle (Greek) pool, theatre, aqueduct; late iwan,
   garden, bazaar; hedge at every stage; Endless a light mix. Two rooms a building at most take a type (bridges apart). */
(globalThis.LAB_SRC_rooms=function(P){if(!P||!P.add)return;/* named so the page can hand its text to its workers (preSpawn in index.html) */
var DIR=[[1,0],[0,1],[-1,0],[0,-1]],RISE=.13,OPENS={door:1,none:1,half:1,slot:1};
function ck(x,y,z){return x+','+y+','+z;}
function bk(x,y,nx,ny,z){return x!==nx?'X:'+Math.max(x,nx)+','+y+','+z:'Y:'+x+','+Math.max(y,ny)+','+z;}
/* a type's amount: the recipe's (P.stage put any test forcing in it); a studio maze has no recipe, so only a test's forcing */
function amt(c,id){if(c.AR)return +c.AR[id]||0;var F=P.forced();return F&&F.set[id]!=null?+F.set[id]:0;}

/* ---------------- what a room is, seen from inside (memoised on the building's view c) ---------------- */
/* the state of the wall on side d of the room's cube (x,y,z), as core.js's stateOf reads it */
function est(c,r,x,y,z,d){var nx=x+DIR[d][0],ny=y+DIR[d][1],rb=c.occ.get(ck(nx,ny,z))||null;if(rb===r)return 'in';var k=bk(x,y,nx,ny,z);
 if(!c._rtOp){c._rtOp=new Set((c.v&&c.v.openings)||[]);}if(c._rtOp.has(k)&&!rb)return 'door';
 var w=c.walls&&c.walls[k];if(w!==undefined)return w;var L=c.doorKeys&&c.doorKeys.get(k);
 if(L&&rb&&((L.a===r.id&&L.b===rb.id)||(L.a===rb.id&&L.b===r.id)))return(r.type==='bridge'&&rb.type==='bridge')?'none':'door';
 if(!rb)return r.type==='bridge'?'half':'full';return 'full';}
function isOpen(s){return s!=='full'&&s!=='window'&&s!=='in';}
function info(c,r){if(!c._rtI)c._rtI=new Map();var I=c._rtI.get(r);if(I)return I;I={r:r,z:r.z,z0:r.z,top:r.z+r.h-c.T};c._rtI.set(r,I);
 var m=c.model||{},bz=new Set(),z,x,y;
 var mark=function(q){if(!q)return;var qx,qy,qz;if(Array.isArray(q)){qx=q[0];qy=q[1];qz=q[2];}else{qx=q.x;qy=q.y;qz=q.z;}if(qz>=r.z&&qz<r.z+r.h)bz.add(qx+','+qy);};
 for(z=r.z;z<r.z+r.h;z++)for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++){var k=ck(x,y,z);if(c.stair.has(k)||c.ladders.has(k)||c.ext.has(k)||c.HO.has(k))bz.add(x+','+y);}
 (m.cuts||[]).forEach(mark);(m.pillars||[]).forEach(mark);mark(m.start);mark(m.goal);
 if(m.infinity){(m.infinity.bridges||[]).forEach(function(b){mark(b.a);mark(b.b);});var tb=m.infinity.tubes;if(tb)[tb.up,tb.down].forEach(function(t){if(t&&t.door)mark(t.door);});mark(m.infinity.cubeKey);if(m.infinity.canon)mark(m.infinity.canon);}
 if(r.sst)bz.add((r.x+r.sst[0])+','+(r.y+r.sst[1]));if(r.wst)bz.add((r.x+r.wst[0])+','+(r.y+r.wst[1]));
 /* doorways on the floor storey: the cube inside each */
 var dr=new Set(),sides=[[],[],[],[]];
 for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++)for(var d=0;d<4;d++){var s=est(c,r,x,y,r.z,d);if(s==='in')continue;if(isOpen(s))dr.add(x+','+y);}
 /* overhead: the wells and holes in the room's ceiling, and a roof crown's opening */
 var up=new Set(),zt=r.z+r.h-1;for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++){var kt=ck(x,y,zt),ku=ck(x,y,r.z+r.h);if(c.stair.has(kt)||c.ladders.has(kt)||c.ext.has(kt)||c.HO.has(ku)||(c.CRB&&c.CRB.has(ku))||c.crownNear(x+.5,y+.5,r.z+r.h))up.add(x+','+y);}
 (m.cuts||[]).forEach(function(q){if(q&&q.z===r.z+r.h)up.add(q.x+','+q.y);});
 I.busy=function(x,y){return bz.has(x+','+y);};I.door=function(x,y){return dr.has(x+','+y);};I.keep=function(x,y){return bz.has(x+','+y)||dr.has(x+','+y);};I.up=function(x,y){return up.has(x+','+y);};
 I.inR=function(x,y){return x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.d;};
 /* is the rectangle (world plan) clear of every kept cube it touches */
 I.clear=function(x0,y0,x1,y1){for(var yy=Math.floor(y0+1e-6);yy<Math.ceil(y1-1e-6);yy++)for(var xx=Math.floor(x0+1e-6);xx<Math.ceil(x1-1e-6);xx++){if(!I.inR(xx,yy)||I.keep(xx,yy))return false;}return true;};
 /* the cubes of each side's row: side 0 south (y=r.y), 1 east, 2 north, 3 west; and the wall's direction out of the room */
 I.row=function(s){var out=[],i;if(s===0)for(i=0;i<r.w;i++)out.push([r.x+i,r.y,3]);else if(s===2)for(i=0;i<r.w;i++)out.push([r.x+i,r.y+r.d-1,1]);else if(s===1)for(i=0;i<r.d;i++)out.push([r.x+r.w-1,r.y+i,0]);else for(i=0;i<r.d;i++)out.push([r.x,r.y+i,2]);return out;};
 I.rowKeep=function(s){return I.row(s).some(function(q){return I.keep(q[0],q[1]);});};
 return I;}
function usable(c,r){return r&&r.kind!=='void'&&!c.FLT.has(r.id)&&r.z<=c.sec&&!r.shaft&&!r.well&&!r.wst&&!r.sst&&!r.full;}
function isHallRoom(c,r){for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)if(c.hall.has(ck(x,y,r.z)))return true;return false;}
function plainRoom(c,r){return usable(c,r)&&r.type!=='bridge'&&!isHallRoom(c,r);}
/* the room's floor area less a margin: a side whose row has a doorway or a kept cube stays a cube clear, any other .35 */
function region(c,r,I){var ins=[0,1,2,3].map(function(s){return I.rowKeep(s)?1:.35;});return{x0:r.x+ins[3],y0:r.y+ins[0],x1:r.x+r.w-ins[1],y1:r.y+r.d-ins[2],ins:ins};}

/* a local frame on side s of the room: u along the wall, v in from the wall's line, z up */
function frame(r,s){var L=s===0||s===2?r.w:r.d,D=s===0||s===2?r.d:r.w;
 return{L:L,D:D,W:function(u,v,z){return s===0?[r.x+u,r.y+v,z]:s===2?[r.x+r.w-u,r.y+r.d-v,z]:s===3?[r.x+v,r.y+r.d-u,z]:[r.x+r.w-v,r.y+u,z];},
  N:function(nu,nv,nz){return s===0?[nu,nv,nz||0]:s===2?[-nu,-nv,nz||0]:s===3?[nv,-nu,nz||0]:[-nv,nu,nz||0];},
  /* the cube of the room at (along i, in j) */
  cube:function(i,j){return s===0?[r.x+i,r.y+j]:s===2?[r.x+r.w-1-i,r.y+r.d-1-j]:s===3?[r.x+j,r.y+r.d-1-i]:[r.x+r.w-1-j,r.y+i];},
  rect:function(u0,v0,u1,v1){var a=this.W(u0,v0,0),b=this.W(u1,v1,0);return[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];}};}

/* ---------------- drawing helpers ---------------- */
/* the element a piece's faces go in, for the drawing's back-to-front order: the cube of those its plan x0..x1, y0..y1
   covers that is nearest the eye (as buildScene sorts its elements), so it is drawn after every floor it stands on */
function eAt(c,x0,y0,x1,y1,z,l){var v=c.v||{},yw=(v.yaw==null?45:+v.yaw)*Math.PI/180,pt=(v.pitch==null?35.264:+v.pitch)*Math.PI/180,D0=Math.sin(yw)*Math.cos(pt),D1=Math.cos(yw)*Math.cos(pt),best=null,bk=1e9;
 for(var y=Math.floor(y0+1e-6);y<=Math.max(Math.floor(y0+1e-6),Math.ceil(y1-1e-6)-1);y++)for(var x=Math.floor(x0+1e-6);x<=Math.max(Math.floor(x0+1e-6),Math.ceil(x1-1e-6)-1);x++){var k=(x+.5)*D0+(y+.5)*D1;if(k<bk-1e-9){bk=k;best=[x,y];}}
 return c.E(best[0],best[1],z,l==null?2:l);}
/* a box standing on something: top and four sides, no underside (it stands on a floor: no face where the floor's top is) */
function boxU(c,e,x0,y0,z0,x1,y1,z1,m,tone){var F=c.F;
 F(e,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],tone==null?null:tone,m);
 F(e,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],null,m);F(e,[[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]],[0,1,0],null,m);
 F(e,[[x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]],[-1,0,0],null,m);F(e,[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],[1,0,0],null,m);}
/* a floor for the walker over a level quad (two triangles), whatever the drawn face's triangles are (thin ones are not stood on) */
function flQuad(c,a,b,cc,d){c.floors.push([a,b,cc],[a,cc,d]);}
/* a level ring between rect o and rect i (x0,y0,x1,y1) at height z: one face with a hole, and four quads for the walker */
function ring(c,e,o,i,z,m,tone){c.F(e,[[o[0],o[1],z],[o[2],o[1],z],[o[2],o[3],z],[o[0],o[3],z]],[0,0,1],tone==null?null:tone,m,null,[[[i[0],i[1],z],[i[2],i[1],z],[i[2],i[3],z],[i[0],i[3],z]]]);
 flQuad(c,[o[0],o[1],z],[o[2],o[1],z],[i[2],i[1],z],[i[0],i[1],z]);flQuad(c,[o[2],o[1],z],[o[2],o[3],z],[i[2],i[3],z],[i[2],i[1],z]);
 flQuad(c,[o[2],o[3],z],[o[0],o[3],z],[i[0],i[3],z],[i[2],i[3],z]);flQuad(c,[o[0],o[3],z],[o[0],o[1],z],[i[0],i[1],z],[i[0],i[3],z]);}
/* four upright faces round rect q from za to zb, facing out (out true) or in */
function sides(c,e,q,za,zb,out,m){var F=c.F,s=out?1:-1,x0=q[0],y0=q[1],x1=q[2],y1=q[3];
 F(e,[[x0,y0,za],[x1,y0,za],[x1,y0,zb],[x0,y0,zb]],[0,-s,0],null,m);F(e,[[x1,y1,za],[x0,y1,za],[x0,y1,zb],[x1,y1,zb]],[0,s,0],null,m);
 F(e,[[x0,y1,za],[x0,y0,za],[x0,y0,zb],[x0,y1,zb]],[-s,0,0],null,m);F(e,[[x1,y0,za],[x1,y1,za],[x1,y1,zb],[x1,y0,zb]],[s,0,0],null,m);}
/* a round thing standing on the floor: its curved side (one smooth group) and its top (a floor when top is true) */
function drum(c,e,cx,cy,rad,za,zb,m,tone,n){n=n||28;var sg=c.sg(),sm={r:m.r,sg:sg},pts=[],i;for(i=0;i<n;i++){var a=6.283185307*i/n;pts.push([cx+Math.cos(a)*rad,cy+Math.sin(a)*rad]);}
 for(i=0;i<n;i++){var A=pts[i],B=pts[(i+1)%n],am=6.283185307*(i+.5)/n;c.F(e,[[A[0],A[1],za],[B[0],B[1],za],[B[0],B[1],zb],[A[0],A[1],zb]],[Math.cos(am),Math.sin(am),0],null,sm,[1,0,1,0]);}
 c.F(e,pts.map(function(p){return[p[0],p[1],zb];}),[0,0,1],tone==null?null:tone,m);
 for(i=1;i<n-1;i++)c.floors.push([[pts[0][0],pts[0][1],zb],[pts[i][0],pts[i][1],zb],[pts[i+1][0],pts[i+1][1],zb]]);}
/* a column: a base, a round shaft, a capital (as core.js's columns), standing z0 to z1. cap: the capital's half width */
function column(c,e,x,y,z0,z1,m,cap){var bw=.085;boxU(c,e,x-bw,y-bw,z0,x+bw,y+bw,z0+.05,m);c.prism(e,x,y,.06,28,z0+.05,z1-.05,m,99);boxU(c,e,x-cap,y-cap,z1-.05,x+cap,y+cap,z1,m);}

/* ---------------- the pick: which type takes which room, once a building ---------------- */
var ORDER=[];/* the types in load order (P.claims asks in the same order) */
function plan(c){if(c._rtP)return c._rtP;var out=new Map(),n=0,FO=P.forced(),cap=FO?1e9:2;c._rtP=out;
 c.rooms.slice().sort(function(a,b){return a.id-b.id;}).forEach(function(r){if(r.pt!=null)return;
  for(var i=0;i<ORDER.length;i++){var d=ORDER[i],a=amt(c,d.id);if(!a)continue;var br=d.id==='aqueduct';if(!br&&n>=cap)continue;
   if(P.hash(c.rkey(r),d.id,c.seed)%100>=a)continue;var f=d.fit(c,r);if(!f)continue;out.set(r,{id:d.id,f:f});if(!br)n++;return;}});
 return out;}
function addType(def){def.kind='room';ORDER.push(def);
 def.claims=function(c,r){var p=plan(c).get(r);return !!p&&p.id===def.id;};
 def.rooms=function(c){var L=c.rooms.slice().sort(function(a,b){return a.id-b.id;});L.forEach(function(r){if(!P.owns(c,r,def.id))return;
   var p=plan(c).get(r),f=p&&p.id===def.id?p.f:def.fit(c,r,true);/* the sandbox's r.pt: built where it fits */if(f)def.build(c,r,f);});};
 P.add(def);}

/* ======================= HYPOSTYLE HALL (hypo) =======================
   A grid of columns on the cube corners inside the room (between cubes, never on a cube's middle), carrying beams under the
   ceiling along the room's length; open to the sky between the beams where the room has no roof. A tall room (2 storeys
   and up) 3 by 3 or more, or any room 4 by 4 or more. Columns are solid (as core.js's); beams det 2, a hand's width
   (.1, too thin to stand on) and a tenth of a cube deep, over head height on every storey a lift reaches. A column stands
   only where none of its four cubes has a stair, ladder, pad, hole or the start or goal on any storey; a beam leaves the
   wells and holes over the top storey and a crown's opening clear */
addType({id:'hypo',name:'Hypostyle hall',era:'early',amt:{early:30,middle:6,late:0,endless:8},
 fit:function(c,r,sbx){if(!plainRoom(c,r))return null;if(!sbx&&!((r.h>=2&&r.w>=3&&r.d>=3)||(r.w>=4&&r.d>=4)))return null;if(r.w<2||r.d<2)return null;
  var I=info(c,r),ax=r.w>=r.d?0:1,LN=ax?r.d:r.w,NL=ax?r.w:r.d,top=I.top,bb=top-.1,lines=[],cols=0;
  /* per beam line j (1..NL-1), across the room's short way: segments i (0..LN-1) and the points between them */
  var cubeAt=function(i,j){return ax?[r.x+j,r.y+i]:[r.x+i,r.y+j];};
  var full=function(i,j,side){/* is the wall at the end of line j, beside cube (i, j-1) and (i, j), shut on the top storey */var zt=r.z+r.h-1,ok=true;[j-1,j].forEach(function(jj){var q=cubeAt(i,jj),s=est(c,r,q[0],q[1],zt,side);if(s!=='full'&&s!=='window')ok=false;});return ok;};
  for(var j=1;j<NL;j++){var seg=[],pt=[],i;
   for(i=0;i<LN;i++){var a=cubeAt(i,j-1),b=cubeAt(i,j),mid=ax?[r.x+j,r.y+i+.5]:[r.x+i+.5,r.y+j];seg.push(!I.up(a[0],a[1])&&!I.up(b[0],b[1])&&!c.crownNear(mid[0],mid[1],r.z+r.h));}
   if(seg[0]&&!full(0,j,ax?3:2))seg[0]=false;if(seg[LN-1]&&!full(LN-1,j,ax?1:0))seg[LN-1]=false;
   for(i=1;i<LN;i++){var cs=[cubeAt(i-1,j-1),cubeAt(i,j-1),cubeAt(i-1,j),cubeAt(i,j)],p=ax?[r.x+j,r.y+i]:[r.x+i,r.y+j];
    pt[i]=(seg[i-1]||seg[i])&&cs.every(function(q){return !I.busy(q[0],q[1]);})&&!c.crownNear(p[0],p[1],r.z+r.h);}
   /* runs of segments; each run trimmed back to a column or a wall at each end, and kept if it carries a column */
   i=0;while(i<LN){if(!seg[i]){i++;continue;}var s0=i;while(i<LN&&seg[i])i++;var s1=i;/* points s0..s1 */
    var a0=s0;while(a0<s1&&!(a0===0||pt[a0]))a0++;var a1=s1;while(a1>a0&&!(a1===LN||pt[a1]))a1--;
    if(a1<=a0)continue;var cp=[];for(var k=a0;k<=a1;k++)if(k>0&&k<LN&&pt[k])cp.push(k);if(!cp.length)continue;
    lines.push({j:j,a0:a0,a1:a1,cols:cp});cols+=cp.length;}}
  if(!cols)return null;return{ax:ax,lines:lines,top:top,bb:bb};},
 build:function(c,r,f){var ax=f.ax,hT=c.hT,top=f.top,bb=f.bb,z0=r.z,m={r:r.id},bm={r:r.id,det:2},F=c.F,hw=.05,cw=.085;
  f.lines.forEach(function(L){/* in (u along the beam, w across), world: ax 0 the beam runs along x */
   var W=function(u,w,z){return ax?[r.x+L.j+w,r.y+u,z]:[r.x+u,r.y+L.j+w,z];},Nn=function(nu,nw,nz){return ax?[nw,nu,nz]:[nu,nw,nz];},LN=ax?r.d:r.w;
   var u0=L.a0===0?hT:L.a0-cw,u1=L.a1===LN?LN-hT:L.a1+cw,pa=W(u0,-hw,0),pb=W(u1,hw,0),e=eAt(c,Math.min(pa[0],pb[0]),Math.min(pa[1],pb[1]),Math.max(pa[0],pb[0]),Math.max(pa[1],pb[1]),r.z);
   /* the beam: top, two sides, underside less the capitals (each meets its capital's top), ends where it stops at a column */
   F(e,[W(u0,-hw,top),W(u1,-hw,top),W(u1,hw,top),W(u0,hw,top)],[0,0,1],null,bm);
   F(e,[W(u0,-hw,bb),W(u1,-hw,bb),W(u1,-hw,top),W(u0,-hw,top)],Nn(0,-1,0),null,bm);F(e,[W(u1,hw,bb),W(u0,hw,bb),W(u0,hw,top),W(u1,hw,top)],Nn(0,1,0),null,bm);
   if(L.a0!==0)F(e,[W(u0,hw,bb),W(u0,-hw,bb),W(u0,-hw,top),W(u0,hw,top)],Nn(-1,0,0),null,bm);if(L.a1!==LN)F(e,[W(u1,-hw,bb),W(u1,hw,bb),W(u1,hw,top),W(u1,-hw,top)],Nn(1,0,0),null,bm);
   var cuts=L.cols.map(function(k){return[k-cw,k+cw];}),ua=u0;cuts.concat([[u1,u1]]).forEach(function(q){var ub=Math.max(ua,Math.min(q[0],u1));if(ub-ua>1e-6)F(e,[W(ua,-hw,bb),W(ub,-hw,bb),W(ub,hw,bb),W(ua,hw,bb)],[0,0,-1],null,bm,[0,0,0,0]);ua=Math.max(ua,q[1]);});
   /* the columns: base, shaft and a capital whose top shows only beside the beam */
   L.cols.forEach(function(k){var p=W(k,0,0),ec=eAt(c,p[0]-.1,p[1]-.1,p[0]+.1,p[1]+.1,r.z),x=p[0],y=p[1];
    boxU(c,ec,x-cw,y-cw,z0,x+cw,y+cw,z0+.05,m);c.prism(ec,x,y,.06,28,z0+.05,bb-.05,m,99);
    var q0=W(k-cw,-cw,0),q1=W(k+cw,cw,0),X0=Math.min(q0[0],q1[0]),X1=Math.max(q0[0],q1[0]),Y0=Math.min(q0[1],q1[1]),Y1=Math.max(q0[1],q1[1]);
    sides(c,ec,[X0,Y0,X1,Y1],bb-.05,bb,true,m);F(ec,[[X0,Y0,bb-.05],[X1,Y0,bb-.05],[X1,Y1,bb-.05],[X0,Y1,bb-.05]],[0,0,-1],null,m,[0,0,0,0]);
    [[-cw,-hw],[hw,cw]].forEach(function(s){F(ec,[W(k-cw,s[0],bb),W(k+cw,s[0],bb),W(k+cw,s[1],bb),W(k-cw,s[1],bb)],[0,0,1],null,m);});});});}});

/* ======================= STEPWELL =======================
   A floor cannot go down past its own slab (a tenth of a cube) and a pit below the ground floor is below the ground, so the
   well is read the other way up, as honestly as the engine allows: a square of terraces stepping UP from the room's floor
   to a rim and DOWN again to a sunken middle at floor level with a square of water in it. Every riser .13 (the walker steps
   .3): walked up, over and down into from any side. Rooms 4 by 4 and up whose floor, less a cube by every doorway, leaves a
   square 2.5 across clear */
function swBands(m){/* the terraces' heights from the outside in, and their width, for a square m across */
 var H3=[1,2,3,2,1],H2=[1,2,1],bw3=Math.min(.26,(m-.7)/10),bw2=Math.min(.3,(m-.7)/6);if(bw3>=.2)return{h:H3,bw:bw3};if(bw2>=.2)return{h:H2,bw:bw2};return null;}
addType({id:'stepwell',name:'Stepwell',era:'early',amt:{early:20,middle:4,late:0,endless:5},
 fit:function(c,r,sbx){if(!plainRoom(c,r)||(!sbx&&(r.w<4||r.d<4)))return null;var I=info(c,r),g=region(c,r,I),W=g.x1-g.x0,D=g.y1-g.y0,m=Math.min(W,D,4);if(m<2.5)return null;
  var cx=(g.x0+g.x1)/2,cy=(g.y0+g.y1)/2,q=[cx-m/2,cy-m/2,cx+m/2,cy+m/2];if(!I.clear(q[0],q[1],q[2],q[3]))return null;var b=swBands(m);if(!b)return null;return{q:q,b:b};},
 build:function(c,r,f){var z0=r.z,m={r:r.id},q=f.q,bw=f.b.bw,H=f.b.h,e=eAt(c,q[0],q[1],q[2],q[3],r.z),rect=function(k){var o=k*bw;return[q[0]+o,q[1]+o,q[2]-o,q[3]-o];};
  for(var k=0;k<H.length;k++){var o=rect(k),i=rect(k+1),zk=z0+H[k]*RISE,zp=z0+(k?H[k-1]:0)*RISE;ring(c,e,o,i,zk,m);
   if(zk>zp)sides(c,e,o,zp,zk,true,m);else sides(c,e,o,zk,zp,false,m);}
  var inn=rect(H.length),zl=z0+H[H.length-1]*RISE;sides(c,e,inn,z0,zl,false,m);
  /* the water in the middle: a square a little up from the floor (never on the floor's own top) */
  var wq=[inn[0]+.12,inn[1]+.12,inn[2]-.12,inn[3]-.12];if(wq[2]-wq[0]>.15){boxU(c,e,wq[0],wq[1],z0,wq[2],wq[3],z0+.02,m,4);}}});

/* ======================= POOL COURT =======================
   A pool in the middle of a large room: a kerb .16 high round water .06 up, both steps the walker takes (the honest pool:
   a floor cannot sink past its slab), and a column at each outer corner where it stands clear. Rooms 4 by 4 and up; the
   pool keeps a cube from every doorway and off every kept cube */
addType({id:'pool',name:'Pool court',era:'middle',amt:{early:0,middle:25,late:6,endless:6},
 fit:function(c,r,sbx){if(!plainRoom(c,r)||(!sbx&&(r.w<4||r.d<4)))return null;var I=info(c,r),g=region(c,r,I),cx=(g.x0+g.x1)/2,cy=(g.y0+g.y1)/2,
   W=Math.min(g.x1-g.x0-.5,3),D=Math.min(g.y1-g.y0-.5,3);if(W<1.1||D<1.1)return null;var q=[cx-W/2,cy-D/2,cx+W/2,cy+D/2];if(!I.clear(q[0]-.25,q[1]-.25,q[2]+.25,q[3]+.25))return null;
  var cols=[[q[0]-.15,q[1]-.15],[q[2]+.15,q[1]-.15],[q[2]+.15,q[3]+.15],[q[0]-.15,q[3]+.15]].filter(function(p){return p[0]-r.x>.45&&r.x+r.w-p[0]>.45&&p[1]-r.y>.45&&r.y+r.d-p[1]>.45;});
  if(cols.length<4)cols=[];return{q:q,cols:cols};},
 build:function(c,r,f){var z0=r.z,m={r:r.id},q=f.q,kw=.1,e=eAt(c,q[0],q[1],q[2],q[3],r.z),inn=[q[0]+kw,q[1]+kw,q[2]-kw,q[3]-kw],zk=z0+.16,zw=z0+.06;
  ring(c,e,q,inn,zk,m);sides(c,e,q,z0,zk,true,m);sides(c,e,inn,zw,zk,false,m);
  c.F(e,[[inn[0],inn[1],zw],[inn[2],inn[1],zw],[inn[2],inn[3],zw],[inn[0],inn[3],zw]],[0,0,1],4,m);flQuad(c,[inn[0],inn[1],zw],[inn[2],inn[1],zw],[inn[2],inn[3],zw],[inn[0],inn[3],zw]);
  f.cols.forEach(function(p){var ec=eAt(c,p[0]-.09,p[1]-.09,p[0]+.09,p[1]+.09,r.z);column(c,ec,p[0],p[1],z0,z0+.8,m,.055);});}});

/* ======================= THEATRE =======================
   A half circle of tiers against a wall with no doorway, facing a round floor: three (or two) tiers each .13 up and .26
   deep, curved solids (the treads given to the walker as floor, the risers and the back one smooth group each), a low
   round floor .03 up in front. A walkway .3 wide is left between the tiers and the walls behind and beside, so no corner
   behind the curve is shut off. Rooms 4 by 3 and up where the half circle is at least 2.4 across */
function thFit(c,r,I,g,s){var Fm=frame(r,s),ins=g.ins,/* the region in the frame: along the wall ua..ub, in from it va..vb */
 rg=[[g.x0-r.x,g.y0-r.y,g.x1-r.x,g.y1-r.y]][0],ua,ub,va,vb;
 if(s===0){ua=rg[0];ub=rg[2];va=rg[1];vb=rg[3];}else if(s===2){ua=r.w-rg[2];ub=r.w-rg[0];va=r.d-rg[3];vb=r.d-rg[1];}else if(s===3){ua=r.d-rg[3];ub=r.d-rg[1];va=rg[0];vb=rg[2];}else{ua=rg[1];ub=rg[3];va=r.w-rg[2];vb=r.w-rg[0];}
 if(ins[s]!==.35)return null;/* the back wall: no doorway or kept cube along it */
 for(var n=3;n>=2;n--){var Ro=Math.min((ub-ua)/2,(vb-va+n*.26+.12)/2,2.2),r1=Ro-n*.26;if(r1<.45)continue;var ro=r1-.12,um=(ua+ub)/2,ov=va+Ro;
  var b1=Fm.rect(um-Ro,va,um+Ro,ov),b2=Fm.rect(um-ro,ov-ro,um+ro,ov+ro);if(!I.clear(b1[0],b1[1],b1[2],b1[3])||!I.clear(b2[0],b2[1],b2[2],b2[3]))continue;
  return{s:s,n:n,Ro:Ro,r1:r1,ro:ro,um:um,ov:ov};}
 return null;}
addType({id:'theatre',name:'Theatre',era:'middle',amt:{early:0,middle:20,late:4,endless:5},
 fit:function(c,r,sbx){if(!plainRoom(c,r)||(!sbx&&(Math.max(r.w,r.d)<4||Math.min(r.w,r.d)<3)))return null;var I=info(c,r),g=region(c,r,I),best=null;
  for(var s=0;s<4;s++){var t=thFit(c,r,I,g,s);if(t&&(!best||t.Ro>best.Ro+1e-6||(Math.abs(t.Ro-best.Ro)<1e-6&&P.hash(c.rkey(r),'th'+s,c.seed)%2)))best=t;}return best;},
 build:function(c,r,f){var Fm=frame(r,f.s),z0=r.z,m={r:r.id},n=f.n,TR=.26,N=32,um=f.um,ov=f.ov,F=c.F,cc=Fm.W(um,ov,0),bb=Fm.rect(um-f.Ro,ov-f.Ro,um+f.Ro,ov+f.ro),e=eAt(c,bb[0],bb[1],bb[2],bb[3],r.z);
  var P3=function(rho,th,z){return Fm.W(um+rho*Math.cos(th),ov-rho*Math.sin(th),z);},RN=function(th,sg){var q=Fm.N(Math.cos(th)*sg,-Math.sin(th)*sg,0);return q;};
  var rad=[];for(var k=0;k<n;k++)rad.push(f.r1+k*TR);rad.push(f.Ro);
  for(k=0;k<n;k++){var zt=z0+(k+1)*RISE,zb=z0+k*RISE,ri=rad[k],ro=rad[k+1],i,pts=[];
   /* the tread: a half ring, ri to ro, drawn as one face; the walker's floor as quads */
   for(i=0;i<=N;i++)pts.push(P3(ro,Math.PI*i/N,zt));for(i=N;i>=0;i--)pts.push(P3(ri,Math.PI*i/N,zt));F(e,pts,[0,0,1],null,m);
   for(i=0;i<N;i++){var a0=Math.PI*i/N,a1=Math.PI*(i+1)/N;flQuad(c,P3(ri,a0,zt),P3(ro,a0,zt),P3(ro,a1,zt),P3(ri,a1,zt));}
   /* its riser at ri, from the tier below (or the floor) up, facing the round floor */
   var sg={r:r.id,sg:c.sg()};for(i=0;i<N;i++){var t0=Math.PI*i/N,t1=Math.PI*(i+1)/N;F(e,[P3(ri,t0,zb),P3(ri,t1,zb),P3(ri,t1,zt),P3(ri,t0,zt)],RN((t0+t1)/2,-1),null,sg,[1,0,1,0]);}}
  /* the back, at Ro, floor to the top tier, facing the wall behind */
  var zh=z0+n*RISE,sb={r:r.id,sg:c.sg()};for(var i2=0;i2<N;i2++){var u0=Math.PI*i2/N,u1=Math.PI*(i2+1)/N;F(e,[P3(f.Ro,u0,z0),P3(f.Ro,u1,z0),P3(f.Ro,u1,zh),P3(f.Ro,u0,zh)],RN((u0+u1)/2,1),null,sb,[1,0,1,0]);}
  /* the two ends, on the half circle's straight side: a stepped profile each, facing the round floor */
  [0,Math.PI].forEach(function(th){var pr=[[rad[0],0]];for(var k2=0;k2<n;k2++){pr.push([rad[k2],(k2+1)*RISE]);pr.push([rad[k2+1],(k2+1)*RISE]);}pr.push([f.Ro,0]);
   F(e,pr.map(function(p){return P3(p[0],th,z0+p[1]);}),Fm.N(0,1,0),null,m);});
  /* the round floor */
  drum(c,e,cc[0],cc[1],f.ro,z0,z0+.03,m,null,40);}});

/* ======================= AQUEDUCT BRIDGE =======================
   Under a bridge between buildings (r.type 'bridge', a storey up or more): a row of round arches carrying the deck, one to a
   cube, on piers at the cubes' joins, from the ground up to the deck's underside, narrower than the walkway and wholly under
   it. The walkway is not touched. Not under the bridge's end cubes (where it meets a building: the landmarks' gates), nor
   where anything of the building stands below. A bridge 3 cubes long and up */
addType({id:'aqueduct',name:'Aqueduct bridge',era:'middle',amt:{early:0,middle:40,late:15,endless:15},
 fit:function(c,r){if(!r||r.type!=='bridge'||c.FLT.has(r.id)||r.z>c.sec||r.z<1||r.h!==1)return null;var ax=r.w>1&&r.d===1?0:r.d>1&&r.w===1?1:-1;if(ax<0)return null;var LN=ax?r.d:r.w;if(LN<3)return null;
  var ok=[],i,z;for(i=1;i<LN-1;i++){var x=ax?r.x:r.x+i,y=ax?r.y+i:r.y,clr=true;for(z=0;z<r.z;z++)if(c.occ.has(ck(x,y,z))||c.HO.has(ck(x,y,z+1)))clr=false;ok.push(clr);}
  /* the longest run of clear cubes */
  var best=null,s=0;for(i=0;i<=ok.length;i++){if(i<ok.length&&ok[i])continue;if(i>s&&(!best||i-s>best[1]-best[0]))best=[s+1,i+1];s=i+1;}
  if(!best)return null;var hw=c.v&&c.v.hallWidth!=null?+c.v.hallWidth:.44,walk=c.hall.has(ck(r.x,r.y,r.z))?Math.max(.2,Math.min(.8,hw)):1,th=Math.min(.36,walk-.08);if(th<.12)return null;
  return{ax:ax,i0:best[0],i1:best[1],th:th};},
 build:function(c,r,f){var ax=f.ax,zt=r.z-c.T,m={r:r.id},F=c.F,th=f.th/2,ow=.6,zs=Math.max(.3,zt-.22-ow/2),sg=c.sg(),sm={r:r.id,sg:sg},NA=16;
  var W=function(u,w,z){return ax?[r.x+.5+w,r.y+u,z]:[r.x+u,r.y+.5+w,z];},Nn=function(nu,nw,nz){return ax?[nw,nu,nz||0]:[nu,nw,nz||0];};
  var ea=W(f.i0,-th,0),eb=W(f.i1,th,0),e=eAt(c,Math.min(ea[0],eb[0]),Math.min(ea[1],eb[1]),Math.max(ea[0],eb[0]),Math.max(ea[1],eb[1]),Math.max(0,r.z-1)),out=[[f.i0,0]],arcs=[];
  for(var i=f.i0;i<f.i1;i++){var a0=i+.5-ow/2,a1=i+.5+ow/2,arc=[];for(var k=0;k<=NA;k++){var t=Math.PI*k/NA;arc.push([i+.5-ow/2*Math.cos(t),zs+ow/2*Math.sin(t)]);}
   out.push([a0,0]);arc.forEach(function(p){out.push(p);});out.push([a1,0]);arcs.push({a0:a0,a1:a1,arc:arc});}
  out.push([f.i1,0],[f.i1,zt],[f.i0,zt]);
  /* the two long faces, each one outline with the arches cut up from the ground */
  F(e,out.map(function(p){return W(p[0],-th,p[1]);}),Nn(0,-1),null,m);F(e,out.map(function(p){return W(p[0],th,p[1]);}),Nn(0,1),null,m);
  /* the ends */
  F(e,[W(f.i0,th,0),W(f.i0,-th,0),W(f.i0,-th,zt),W(f.i0,th,zt)],Nn(-1,0),null,m);F(e,[W(f.i1,-th,0),W(f.i1,th,0),W(f.i1,th,zt),W(f.i1,-th,zt)],Nn(1,0),null,m);
  /* through each arch: the jambs and the soffit (one smooth group a bridge) */
  arcs.forEach(function(q){F(e,[W(q.a0,-th,0),W(q.a0,th,0),W(q.a0,th,zs),W(q.a0,-th,zs)],Nn(1,0),null,m);F(e,[W(q.a1,th,0),W(q.a1,-th,0),W(q.a1,-th,zs),W(q.a1,th,zs)],Nn(-1,0),null,m);
   for(var k=0;k<q.arc.length-1;k++){var A=q.arc[k],B=q.arc[k+1],du=B[0]-A[0],dz=B[1]-A[1],dl=Math.hypot(du,dz)||1;F(e,[W(A[0],-th,A[1]),W(B[0],-th,B[1]),W(B[0],th,B[1]),W(A[0],th,A[1])],Nn(dz/dl,0,-du/dl),null,sm,[1,0,1,0]);}});}});

/* ======================= IWAN =======================
   A tall pointed vault opening off one side of the room, built inside it against a wall with no doorway or window: a block
   .27 deep (the outer .3 of the room, where nothing of a cube's middle is) as wide as one to three cubes, with a pointed
   arch cut into it down to the floor (the vault, one smooth group) and its flat front standing up to just under the
   ceiling over the vault. Solid: the recess can be stepped into and out of; nothing of a cube's walk is lost. Rooms 2 by 2
   and up, against a stretch of plain wall on every storey of the room */
addType({id:'iwan',name:'Iwan',era:'late',amt:{early:0,middle:4,late:25,endless:6},
 fit:function(c,r,sbx){if(!plainRoom(c,r)||(!sbx&&(r.w<2||r.d<2)))return null;var I=info(c,r),best=null;
  for(var s=0;s<4;s++){var row=I.row(s),ok=row.map(function(q){if(I.keep(q[0],q[1]))return false;for(var z=r.z;z<r.z+r.h;z++)if(est(c,r,q[0],q[1],z,q[2])!=='full')return false;return true;});
   var i=0;while(i<ok.length){if(!ok[i]){i++;continue;}var s0=i;while(i<ok.length&&ok[i])i++;var len=i-s0;
    if(!best||len>best.len||(len===best.len&&P.hash(c.rkey(r),'iw'+s+'.'+s0,c.seed)%2))best={s:s,s0:s0,len:len,row:row};}}
  if(!best)return null;var n=Math.min(best.len,r.h>=2?3:2),o=best.s0+((best.len-n)>>1),Fm=frame(r,best.s),L=Fm.L;
  /* the row's index i runs along the frame's u for sides 0 and 1, against it for 2 and 3 */
  var i0=best.s===0||best.s===1?o:L-o-n,U0=i0+.1,U1=i0+n-.1;
  /* a corner of the room: meet the side wall's face where that wall is plain on every storey */
  var sideFull=function(iu,dside){var q=Fm.cube(iu,0);for(var z=r.z;z<r.z+r.h;z++)if(est(c,r,q[0],q[1],z,dside)!=='full')return false;return true;};
  if(i0===0&&sideFull(0,[2,3,0,1][best.s]))U0=c.hT+.003;if(i0+n===L&&sideFull(L-1,[0,1,2,3][best.s]))U1=L-c.hT-.003;/* a hair off the wall's face: the block keeps its end face (the walker, in a wall's margin, must still meet a shut end) */
  var Zf=I.top-.05,z0=r.z,H=Zf-z0,za=z0+(r.h>=2?Math.min(H-.3,1.45):H-.09),zs=z0+(r.h>=2?Math.max(.85,(za-z0)*.55):.6);if(za-zs<.12)return null;
  return{s:best.s,U0:U0,U1:U1,wA:U0<.05,wB:U1>L-.05,Zf:Zf,za:za,zs:zs,pw:.12/* narrower than the walker: a body is never inside a pier */};},
 build:function(c,r,f){var Fm=frame(r,f.s),hT=c.hT+.003/* the block's back, a hair off the wall's face: shut there too, so a body in the wall's margin meets it */,V=c.hT+.235,F=c.F,m={r:r.id},z0=r.z,U0=f.U0,U1=f.U1,a0=U0+f.pw,a1=U1-f.pw,Zf=f.Zf,bq=Fm.rect(U0,hT,U1,V),e=eAt(c,bq[0],bq[1],bq[2],bq[3],r.z);
  var arc=P.arcs.pointed(a0,a1,f.zs,f.za-f.zs,1.6,14);/* (a0,zs) .. apex .. (a1,zs) */
  /* the front: one outline, the arch cut up from the floor */
  var fr=[[U0,z0],[a0,z0]].concat(arc).concat([[a1,z0],[U1,z0],[U1,Zf],[U0,Zf]]);F(e,fr.map(function(p){return Fm.W(p[0],V,p[1]);}),Fm.N(0,1),null,m);F(e,fr.map(function(p){return Fm.W(p[0],hT,p[1]);}),Fm.N(0,-1),null,m,fr.map(function(){return 0;}));
  /* the top reaches the walls' faces (over the hair's gap at the back and at a side wall), so nothing stepping off it falls into a gap */
  var t0=f.wA?c.hT:U0,t1=f.wB?Fm.L-c.hT:U1;F(e,[Fm.W(t0,c.hT,Zf),Fm.W(t1,c.hT,Zf),Fm.W(t1,V,Zf),Fm.W(t0,V,Zf)],[0,0,1],null,m);
  /* its ends */
  F(e,[Fm.W(U0,hT,z0),Fm.W(U0,V,z0),Fm.W(U0,V,Zf),Fm.W(U0,hT,Zf)],Fm.N(-1,0),null,m);F(e,[Fm.W(U1,V,z0),Fm.W(U1,hT,z0),Fm.W(U1,hT,Zf),Fm.W(U1,V,Zf)],Fm.N(1,0),null,m);
  /* inside: the jambs and the vault (its back is the room's wall) */
  F(e,[Fm.W(a0,V,z0),Fm.W(a0,hT,z0),Fm.W(a0,hT,f.zs),Fm.W(a0,V,f.zs)],Fm.N(1,0),null,m);F(e,[Fm.W(a1,hT,z0),Fm.W(a1,V,z0),Fm.W(a1,V,f.zs),Fm.W(a1,hT,f.zs)],Fm.N(-1,0),null,m);
  var sm={r:r.id,sg:c.sg()};for(var k=0;k<arc.length-1;k++){var A=arc[k],B=arc[k+1],du=B[0]-A[0],dz=B[1]-A[1],dl=Math.hypot(du,dz)||1;
   F(e,[Fm.W(A[0],hT,A[1]),Fm.W(B[0],hT,B[1]),Fm.W(B[0],V,B[1]),Fm.W(A[0],V,A[1])],Fm.N(dz/dl,0,-du/dl),null,sm,[0,0,1,0]);}}});

/* ======================= FOURFOLD GARDEN =======================
   Two water channels crossing in the middle of a room (.2 wide, their water .025 up: walked through), four raised beds
   between them (.13 up, stepped onto), and a small round fountain at the crossing (.13 up, a jet over it the walker passes
   through). Rooms 4 by 4 and up; the garden keeps a cube from every doorway and off every kept cube */
addType({id:'garden',name:'Fourfold garden',era:'late',amt:{early:0,middle:4,late:25,endless:6},
 fit:function(c,r,sbx){if(!plainRoom(c,r)||(!sbx&&(r.w<4||r.d<4)))return null;var I=info(c,r),g=region(c,r,I),W=Math.min(g.x1-g.x0,4),D=Math.min(g.y1-g.y0,4);if(W<1.6||D<1.6)return null;
  var cx=(g.x0+g.x1)/2,cy=(g.y0+g.y1)/2,q=[cx-W/2,cy-D/2,cx+W/2,cy+D/2];if(!I.clear(q[0],q[1],q[2],q[3]))return null;return{q:q,cx:cx,cy:cy};},
 build:function(c,r,f){var z0=r.z,m={r:r.id},q=f.q,cx=f.cx,cy=f.cy,cw=.1,fr=.16,zw=z0+.025,e=eAt(c,q[0],q[1],q[2],q[3],r.z),d0=Math.sqrt(fr*fr-cw*cw)-.005;
  /* the four arms of water, each from the fountain's rim out to the garden's edge */
  [[cx+d0,cy-cw,q[2],cy+cw],[q[0],cy-cw,cx-d0,cy+cw],[cx-cw,cy+d0,cx+cw,q[3]],[cx-cw,q[1],cx+cw,cy-d0]].forEach(function(a){
   c.F(e,[[a[0],a[1],zw],[a[2],a[1],zw],[a[2],a[3],zw],[a[0],a[3],zw]],[0,0,1],4,m);flQuad(c,[a[0],a[1],zw],[a[2],a[1],zw],[a[2],a[3],zw],[a[0],a[3],zw]);sides(c,e,a,z0,zw,true,m);});
  /* the four beds, standing off the channels and each other */
  var g=.08;[[q[0],q[1],cx-cw-g,cy-cw-g],[cx+cw+g,q[1],q[2],cy-cw-g],[cx+cw+g,cy+cw+g,q[2],q[3]],[q[0],cy+cw+g,cx-cw-g,q[3]]].forEach(function(b){if(b[2]-b[0]<.3||b[3]-b[1]<.3)return;
   var eb=eAt(c,b[0],b[1],b[2],b[3],r.z);boxU(c,eb,b[0],b[1],z0,b[2],b[3],z0+RISE,m);flQuad(c,[b[0],b[1],z0+RISE],[b[2],b[1],z0+RISE],[b[2],b[3],z0+RISE],[b[0],b[3],z0+RISE]);});
  /* the fountain: a round basin, water in it, a jet (decoration) */
  drum(c,e,cx,cy,fr,z0,z0+RISE,m,4,28);c.prism(e,cx,cy,.025,12,z0+RISE,z0+.32,{r:r.id,det:1},99);}});

/* ======================= BAZAAR VAULT =======================
   Over a straight run of hallway (three cubes and up) or a long narrow room (one cube wide, three long, every side wall
   plain): a barrel vault from wall face to wall face, springing at .64 (over the walker's head) to just under the walls'
   tops, cut across by a slot of sky between every two cubes; and small arched shops in its walls: a block .04 proud with a
   round-headed recess, decoration (det 1: the walls' collision is as before). The vault is det 2, solid as core.js's vault
   ribs are, and is never over a hole, a well or a cut in the floor above */
addType({id:'bazaar',name:'Bazaar vault',era:'late',amt:{early:0,middle:6,late:30,endless:8},
 fit:function(c,r,sbx){if(!usable(c,r)||r.type==='bridge')return null;var I=info(c,r),cubes=[],hw=c.v&&c.v.hallWidth!=null?+c.v.hallWidth:.44,HW=Math.max(.2,Math.min(.8,hw))/2;
  var hallR=isHallRoom(c,r);
  if(hallR){c.hall.forEach(function(h){if(h.r!==r)return;var xr=(h.m&5)===5&&!(h.m&10),yr=(h.m&10)===10&&!(h.m&5);if(!xr&&!yr)return;if(I.up(h.x,h.y)||c.CRB&&c.CRB.has(ck(h.x,h.y,h.z+1)))return;cubes.push({x:h.x,y:h.y,ax:xr?0:1,RW:HW-c.hT});});}
  else{if(r.h!==1||Math.min(r.w,r.d)!==1||Math.max(r.w,r.d)<3)return null;var ax=r.w>1?0:1;
   for(var i=0;i<Math.max(r.w,r.d);i++){var x=ax?r.x:r.x+i,y=ax?r.y+i:r.y,ds=ax?[0,2]:[1,3];if(I.up(x,y)||I.busy(x,y))continue;if(ds.some(function(d){return est(c,r,x,y,r.z,d)!=='full';}))continue;cubes.push({x:x,y:y,ax:ax,RW:.5-c.hT});}}
  if(cubes.length<(sbx?1:3))return null;return{cubes:cubes};},
 build:function(c,r,f){var z=r.z,zs=z+.64,zt=z+1-c.T,thk=.03,N=16,bm={r:r.id,det:2},dm={r:r.id,det:1},F=c.F;
  f.cubes.forEach(function(q,qi){var ax=q.ax,RW=q.RW,rise=Math.min(RW,zt-zs-thk-.005),u0=.12,u1=.88,e=c.E(q.x,q.y,z,2);if(rise<.1)return;
   /* u along the hallway (0..1 of the cube), w across from its middle */
   var W=function(u,w,zz){return ax?[q.x+.5+w,q.y+u,zz]:[q.x+u,q.y+.5+w,zz];},Nn=function(nu,nw,nz){return ax?[nw,nu,nz]:[nu,nw,nz];};
   var arc=[],i;for(i=0;i<=N;i++){var t=Math.PI*i/N;arc.push([-RW*Math.cos(t),rise*Math.sin(t)]);}
   var si={r:r.id,det:2,sg:c.sg()},so={r:r.id,det:2,sg:c.sg()};
   for(i=0;i<N;i++){var A=arc[i],B=arc[i+1],dw=B[0]-A[0],dz=B[1]-A[1],dl=Math.hypot(dw,dz)||1,nw=dz/dl,nz=-dw/dl;/* the intrados faces down, into the hallway */
    F(e,[W(u0,A[0],zs+A[1]),W(u1,A[0],zs+A[1]),W(u1,B[0],zs+B[1]),W(u0,B[0],zs+B[1])],Nn(0,nw,nz),null,si,[0,1,0,1]);
    F(e,[W(u0,A[0],zs+thk+A[1]),W(u1,A[0],zs+thk+A[1]),W(u1,B[0],zs+thk+B[1]),W(u0,B[0],zs+thk+B[1])],Nn(0,-nw,-nz),null,so,[0,1,0,1]);}
   /* the two cut ends: a curved band each, facing the slots */
   [u0,u1].forEach(function(u,ui){var band=arc.map(function(p){return W(u,p[0],zs+p[1]);}).concat(arc.slice().reverse().map(function(p){return W(u,p[0],zs+thk+p[1]);}));F(e,band,Nn(ui?1:-1,0,0),null,bm);});
   /* a shop on one side of the cube, the side by the cube's place and the seed */
   var sd=P.hash(c.rkey(r)+'/'+(q.x-r.x)+','+(q.y-r.y),'bz',c.seed)%2?1:-1,ws=sd*RW,wf=sd*(RW-.04),sw=.15,zb=z,zh=z+.5,rc=.07,zr=z+.36,ra=[];
   for(i=0;i<=12;i++){var tt=Math.PI*i/12;ra.push([.5+rc*Math.cos(tt),zr+rc*Math.sin(tt)]);}/* the recess's head, right to left */
   var hole=[[.5-rc,z+.07],[.5+rc,z+.07]].concat(ra);
   F(e,[W(.5-sw,wf,zb),W(.5+sw,wf,zb),W(.5+sw,wf,zh),W(.5-sw,wf,zh)],Nn(0,-sd,0),null,dm,null,[hole.map(function(p){return W(p[0],wf,p[1]);})]);
   F(e,[W(.5-sw,ws,zh),W(.5+sw,ws,zh),W(.5+sw,wf,zh),W(.5-sw,wf,zh)],[0,0,1],null,dm);
   F(e,[W(.5-sw,ws,zb),W(.5-sw,wf,zb),W(.5-sw,wf,zh),W(.5-sw,ws,zh)],Nn(-1,0,0),null,dm);F(e,[W(.5+sw,wf,zb),W(.5+sw,ws,zb),W(.5+sw,ws,zh),W(.5+sw,wf,zh)],Nn(1,0,0),null,dm);
   /* the recess: its back (dark, a hair off the wall), its sides and head through the block */
   var wb=sd*(RW-.01);F(e,hole.map(function(p){return W(p[0],wb,p[1]);}),Nn(0,-sd,0),4,dm);
   var rs={r:r.id,det:1,sg:c.sg()};for(i=0;i<hole.length;i++){var H0=hole[i],H1=hole[(i+1)%hole.length];var hu=H1[0]-H0[0],hz=H1[1]-H0[1],hl=Math.hypot(hu,hz)||1;F(e,[W(H0[0],wf,H0[1]),W(H1[0],wf,H1[1]),W(H1[0],wb,H1[1]),W(H0[0],wb,H0[1])],Nn(-hz/hl,0,hu/hl),null,i>=2&&i<hole.length-1?rs:dm,[0,0,0,0]);}});}});

/* ======================= HEDGE MAZE COURT =======================
   A small maze of hedges .42 high on the lines between the room's cubes: over the walker's step (.3), so it is walked
   round, and under its eye (.5), so it is seen over; a jump clears it (the concept's "vault"). A hand thick (.1), so its
   top is never stood on. The maze is a spanning tree of the room's cubes from the room's own hash (every cube reaches every
   other, so every doorway every doorway), with every edge of a doorway's cube or a kept cube left open; the tree is
   checked in code before anything is built. A small pillar in the middle cube. Rooms 3 by 3 and up */
var HH=.42,HW2=.05;
addType({id:'hedge',name:'Hedge maze court',era:'any',amt:{early:12,middle:12,late:12,endless:6},
 fit:function(c,r,sbx){if(!plainRoom(c,r)||(!sbx&&(r.w<3||r.d<3)))return null;var I=info(c,r),W=r.w,D=r.d,N=W*D,par=[],i,x,y,edges=[],open=new Set();
  var id=function(x,y){return(y-r.y)*W+(x-r.x);},find=function(a){while(par[a]!==a){par[a]=par[par[a]];a=par[a];}return a;};for(i=0;i<N;i++)par[i]=i;
  for(y=r.y;y<r.y+D;y++)for(x=r.x;x<r.x+W;x++){if(x+1<r.x+W)edges.push([x,y,x+1,y]);if(y+1<r.y+D)edges.push([x,y,x,y+1]);}
  var free=function(x,y){return !I.keep(x,y);},key=function(q){return q.join(',');};
  /* every edge at a kept cube or a doorway's is open, first */
  edges.forEach(function(q){if(!free(q[0],q[1])||!free(q[2],q[3])){open.add(key(q));var a=find(id(q[0],q[1])),b=find(id(q[2],q[3]));if(a!==b)par[a]=b;}});
  var rk=c.rkey(r);edges.filter(function(q){return !open.has(key(q));}).map(function(q){return{q:q,h:P.hash(rk+'/'+key(q),'hedge',c.seed)};}).sort(function(a,b){return a.h-b.h;}).forEach(function(o){var q=o.q,a=find(id(q[0],q[1])),b=find(id(q[2],q[3]));if(a!==b){par[a]=b;open.add(key(q));}});
  var shut=edges.filter(function(q){return !open.has(key(q));});if(!shut.length)return null;
  /* the check: every cube of the room reached from the first by open edges */
  var adj=new Map(),seen=new Set([id(r.x,r.y)]),st=[[r.x,r.y]];edges.forEach(function(q){if(!open.has(key(q)))return;[[0,2],[2,0]].forEach(function(o){var k=id(q[o[0]],q[o[0]+1]);if(!adj.has(k))adj.set(k,[]);adj.get(k).push([q[o[1]],q[o[1]+1]]);});});
  while(st.length){var p=st.pop();(adj.get(id(p[0],p[1]))||[]).forEach(function(n){var k=id(n[0],n[1]);if(!seen.has(k)){seen.add(k);st.push(n);}});}
  if(seen.size!==N)return null;
  var mx=r.x+(W>>1),my=r.y+(D>>1),pil=free(mx,my)&&!I.up(mx,my)?[mx+.5,my+.5]:null;return{shut:shut,pil:pil};},
 build:function(c,r,f){var z0=r.z,zt=z0+HH,m={r:r.id},F=c.F,hT=c.hT,posts=new Map(),segs=[];
  /* each shut edge is a hedge along the line between its cubes; its ends are interior points (a post) or on the room's edge */
  f.shut.forEach(function(q){var vx=q[0]!==q[2];/* the line is x = q[2] (between cubes along x), running y..y+1; else y = q[3], x..x+1 */
   var A=vx?[q[2],q[1]]:[q[0],q[3]],B=vx?[q[2],q[1]+1]:[q[0]+1,q[3]];segs.push({vx:vx,A:A,B:B});
   [A,B].forEach(function(p,pi){if(p[0]>r.x&&p[0]<r.x+r.w&&p[1]>r.y&&p[1]<r.y+r.d){var k=p.join(',');if(!posts.has(k))posts.set(k,{p:p,arms:[0,0,0,0]});var po=posts.get(k);
    /* the arm of the post this hedge leaves by: 0 +x, 1 +y, 2 -x, 3 -y */po.arms[vx?(pi?3:1):(pi?2:0)]=1;}});});
  var isPost=function(p){return posts.has(p.join(','));};
  segs.forEach(function(s){var e=eAt(c,Math.min(s.A[0],s.B[0])-.05,Math.min(s.A[1],s.B[1])-.05,Math.max(s.A[0],s.B[0])+.05,Math.max(s.A[1],s.B[1])+.05,r.z);
   /* along t from A to B, across w; ends stop at the post's face or the wall's face */
   var pa=isPost(s.A),pb=isPost(s.B),t0=pa?HW2:hT,t1=1-(pb?HW2:hT),W=function(t,w,z){return s.vx?[s.A[0]+w,s.A[1]+t,z]:[s.A[0]+t,s.A[1]+w,z];},Nn=function(nt,nw){return s.vx?[nw,nt,0]:[nt,nw,0];};
   /* an upright edge at a post is drawn only where the post's own face does not carry on in the same plane (that post's arm there) */
   var poA=pa?posts.get(s.A.join(',')):null,poB=pb?posts.get(s.B.join(',')):null,armL=s.vx?2:3,armR=s.vx?0:1;/* the post's arms to the hedge's low and high side */
   var eLA=poA?(poA.arms[armL]?1:0):1,eRA=poA?(poA.arms[armR]?1:0):1,eLB=poB?(poB.arms[armL]?1:0):1,eRB=poB?(poB.arms[armR]?1:0):1;
   F(e,[W(t0,-HW2,zt),W(t1,-HW2,zt),W(t1,HW2,zt),W(t0,HW2,zt)],[0,0,1],null,m,[1,0,1,0]);
   F(e,[W(t0,-HW2,z0),W(t1,-HW2,z0),W(t1,-HW2,zt),W(t0,-HW2,zt)],Nn(0,-1),null,m,[1,eLB,1,eLA]);
   F(e,[W(t1,HW2,z0),W(t0,HW2,z0),W(t0,HW2,zt),W(t1,HW2,zt)],Nn(0,1),null,m,[1,eRA,1,eRB]);});
  posts.forEach(function(po){var x=po.p[0],y=po.p[1],e=eAt(c,x-.05,y-.05,x+.05,y+.05,r.z),a=po.arms,q=[x-HW2,y-HW2,x+HW2,y+HW2];
   F(e,[[q[0],q[1],zt],[q[2],q[1],zt],[q[2],q[3],zt],[q[0],q[3],zt]],[0,0,1],null,m,[a[3]?0:1,a[0]?0:1,a[1]?0:1,a[2]?0:1]);
   /* its sides where no hedge meets it; an upright edge drawn only at a corner between two such open sides... or a turn */
   if(!a[3])F(e,[[q[0],q[1],z0],[q[2],q[1],z0],[q[2],q[1],zt],[q[0],q[1],zt]],[0,-1,0],null,m,[1,a[0]?0:1,1,a[2]?0:1]);
   if(!a[1])F(e,[[q[2],q[3],z0],[q[0],q[3],z0],[q[0],q[3],zt],[q[2],q[3],zt]],[0,1,0],null,m,[1,a[2]?0:1,1,a[0]?0:1]);
   if(!a[2])F(e,[[q[0],q[3],z0],[q[0],q[1],z0],[q[0],q[1],zt],[q[0],q[3],zt]],[-1,0,0],null,m,[1,a[3]?0:1,1,a[1]?0:1]);
   if(!a[0])F(e,[[q[2],q[1],z0],[q[2],q[3],z0],[q[2],q[3],zt],[q[2],q[1],zt]],[1,0,0],null,m,[1,a[1]?0:1,1,a[3]?0:1]);});
  /* the pillar in the middle cube: a base, a round shaft, a cap a hand wide */
  if(f.pil){var ep=c.E(Math.floor(f.pil[0]),Math.floor(f.pil[1]),r.z,2);column(c,ep,f.pil[0],f.pil[1],z0,z0+.6,m,.05);}}});

})(typeof LAB_PIECES!=='undefined'?LAB_PIECES:null);
