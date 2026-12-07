/* THE PIECES: LANDMARKS: roof crowns (tholos, pointed dome, minaret, windcatcher, roof kiosk, ziggurat; kind 'crown', build(cr,c)) and pieces between buildings (pylon gate, triumphal arch).
   The rules and the registry are in app/pieces/base.js.

   A CROWN takes a building's crown in place of the dome or the step (P.crownKind, by its amount) and is built where
   core.js's crownBuild would have built them: cr = {id, kind, cx, cy, k (the roof's height), a (half its size), S (cubes),
   x0,y0,x1,y1, cells}. It draws the roof over its own cells (the normal roof is not drawn there) WHOLE: no crown here opens
   into the room below, so nothing can be fallen through. What the walker meets:
     - the ziggurat, the windcatcher and the kiosk are real faces (boxes and walls): the walker meets them as drawn;
     - curved and round work (the tholos, the pointed dome, the minaret, the kiosk's little dome) is decoration (det:1,
       one smooth group a surface) and the walker gets its stand-ins: rings of blocks round what stands up (c.blocks),
       floors on what is stood on (c.floors, a dome's as terraces a step apart, as core.js's dome), and where a body
       could jump up into a vault from under it, a ceiling only the walker has (a ghost face).
   A GATE stands on a bridge's deck in the cube where the bridge meets a building (a doorway between a 'bridge' room and
   a building room, the bridge's hallway running straight through that cube). The walkway between the hallway's walls
   keeps its full width and is open to the hallway's wall tops (z+1-T, .9 over the deck) at least; everything solid
   stands outside the hallway's walls or over their tops. Picked by the building room's own key (c.rkey) and the seed. */
(globalThis.LAB_SRC_landmarks=function(P){if(!P||!P.add)return;/* named so the page can hand its text to its workers (preSpawn in index.html) */
var TAU=Math.PI*2,D4=[[1,0],[0,1],[-1,0],[0,-1]];

/* ---------------- shared helpers ---------------- */
/* an element of the scene, tagged with the piece that made it (e.pc: for tests; nothing in the engine reads it) */
function el(c,x,y,z,l,tag){var e=c.E(x,y,z,l);e.pc=tag;return e;}
function mt(id,x){var m={r:id};if(x)for(var q in x)m[q]=x[q];return m;}
function ringXY(cx,cy,r,n,ph){var p=[];for(var i=0;i<n;i++){var t=(ph||0)+TAU*i/n;p.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r]);}return p;}
function at(p2,z){return p2.map(function(p){return [p[0],p[1],z];});}
function ones(n,v){var a=[];for(var i=0;i<n;i++)a.push(v==null?1:v);return a;}
/* the roof over a crown's cells: its top (k) with holes where the crown's base stands (plan polygons), its underside
   (k - T) whole; every cube corner on its edge kept, so it meets the slabs round it with no T joint (as crownBuild).
   One face each (not loose triangles): no line of its own on its edge; a hole's rim is drawn, and is the base's foot */
function roof(cr,c,holes){var fx=Math.floor(cr.cx),fy=Math.floor(cr.cy),e=el(c,fx,fy,cr.k,0,cr.kind),m={r:cr.id,o:[fx,fy,cr.k]},per=[],q;
 for(q=cr.x0;q<cr.x1;q++)per.push([q,cr.y0]);for(q=cr.y0;q<cr.y1;q++)per.push([cr.x1,q]);for(q=cr.x1;q>cr.x0;q--)per.push([q,cr.y1]);for(q=cr.y1;q>cr.y0;q--)per.push([cr.x0,q]);
 var hs=(holes||[]).map(function(h){return at(h,cr.k);});c.F(e,at(per,cr.k),[0,0,1],null,m,ones(per.length,0),hs.length?hs:null);c.F(e,at(per,cr.k-c.T),[0,0,-1],null,m,ones(per.length,0));}
/* a surface of revolution about (cx,cy): prof [[r,z],...] bottom to top, n facets (phase ph); m its meta (give it an sg
   for a smooth surface); inner: it faces the axis; rim [bottom, top]: its rims drawn in the far drawing */
function lathe(c,e,cx,cy,prof,n,m,inner,rim,ph){ph=ph||0;rim=rim||[1,1];var L=prof.length-1;
 for(var j=0;j<L;j++){var r0=prof[j][0],z0=prof[j][1],r1=prof[j+1][0],z1=prof[j+1][1],dr=r1-r0,dz=z1-z0,l=Math.hypot(dr,dz)||1,nr=dz/l,nz=-dr/l;if(inner){nr=-nr;nz=-nz;}
  if(r0<1e-6&&r1<1e-6)continue;var e0=j===0&&rim[0]?1:0,e2=j===L-1&&rim[1]?1:0;
  for(var i=0;i<n;i++){var ta=ph+TAU*i/n,tb=ph+TAU*(i+1)/n,tm=(ta+tb)/2,ca=Math.cos(ta),sa=Math.sin(ta),cb=Math.cos(tb),sb=Math.sin(tb),N=[nr*Math.cos(tm),nr*Math.sin(tm),nz],
    A0=[cx+ca*r0,cy+sa*r0,z0],B0=[cx+cb*r0,cy+sb*r0,z0],B1=[cx+cb*r1,cy+sb*r1,z1],A1=[cx+ca*r1,cy+sa*r1,z1];
   if(r1<1e-6)c.F(e,[A0,B0,A1],N,null,m,[e0,0,0]);else if(r0<1e-6)c.F(e,[A0,B1,A1],N,null,m,[0,e2,0]);else c.F(e,[A0,B0,B1,A1],N,null,m,[e0,0,e2,0]);}}}
/* a flat ring (or a disc, ri 0) at z, facing up or down */
function disc(c,e,cx,cy,ro,ri,z,up,n,m,ph){var o=at(ringXY(cx,cy,ro,n,ph),z);c.F(e,o,[0,0,up?1:-1],null,m,ones(o.length),ri>1e-6?[at(ringXY(cx,cy,ri,n,ph),z)]:null);}
function ball(c,e,cx,cy,zb,r,id){var p=[],i;for(i=0;i<=8;i++){var f=-Math.PI/2+Math.PI*i/8;p.push([r*Math.cos(f),zb+r+r*Math.sin(f)]);}p[0][0]=0;p[8][0]=0;lathe(c,e,cx,cy,p,14,mt(id,{det:1,sg:c.sg()}),false,[0,0]);}
/* the walker's stand-ins */
function blockRing(c,cx,cy,r,z0,z1,n,ph){for(var i=0;i<n;i++){var a=(ph||0)+TAU*i/n,b=(ph||0)+TAU*(i+1)/n;c.blocks.push({x0:cx+Math.cos(a)*r,y0:cy+Math.sin(a)*r,x1:cx+Math.cos(b)*r,y1:cy+Math.sin(b)*r,z0:z0,z1:z1});}}
function blockPoly(c,pts,z0,z1){for(var i=0;i<pts.length;i++){var A=pts[i],B=pts[(i+1)%pts.length];c.blocks.push({x0:A[0],y0:A[1],x1:B[0],y1:B[1],z0:z0,z1:z1});}}
function floorRing(c,cx,cy,ro,ri,z,n){for(var i=0;i<n;i++){var a=TAU*i/n,b=TAU*(i+1)/n,O0=[cx+Math.cos(a)*ro,cy+Math.sin(a)*ro,z],O1=[cx+Math.cos(b)*ro,cy+Math.sin(b)*ro,z];
  if(ri>1e-6){var I0=[cx+Math.cos(a)*ri,cy+Math.sin(a)*ri,z],I1=[cx+Math.cos(b)*ri,cy+Math.sin(b)*ri,z];c.floors.push([O0,O1,I1],[O0,I1,I0]);}else c.floors.push([O0,O1,[cx,cy,z]]);}}
function floorPoly(c,pts,z){for(var i=1;i+1<pts.length;i++)c.floors.push([[pts[0][0],pts[0][1],z],[pts[i][0],pts[i][1],z],[pts[i+1][0],pts[i+1][1],z]]);}
/* terraces over a dome, as core.js's dome: from its springing z0 up to H, a step (.22 at most) each, each as high as the
   dome at its outer edge; rOf(h): the dome's radius h over z0 */
function terraces(c,cx,cy,z0,H,rOf,n){var nT=Math.max(1,Math.ceil(H/.22));for(var j=0;j<nT;j++){var h=H*j/nT,ro=rOf(h),ri=j+1<nT?rOf(H*(j+1)/nT):0;if(ro>1e-6)floorRing(c,cx,cy,ro,Math.min(ri,ro),z0+h,n||40);}}
/* a face only the walker has (no picture: buildScene, buildPOV and the export leave a ghost out) */
function ghost(c,e,pts,n,m){c.F(e,pts,n,null,m);e.f[e.f.length-1].ghost=1;}
/* a crown's own key for its seeded choices: its building's seed (the part of a window it is in) and its room's shape, so
   the same building picks the same far and near */
function crownKey(cr,c){var m=c.model||{},r=null,sd=c.seed;(m.rooms||[]).some(function(q){if(q.id===cr.id){r=q;return true;}return false;});
 (m.parts||[]).forEach(function(p){if(cr.id>=p.lo&&cr.id<=p.hi)sd=String(p.seed);});
 return sd+'|'+(r?[r.w,r.d,r.h,r.z].join(','):'')+'|'+cr.S;}
/* a frame on the roof turned to one of four ways: u across, w toward the front (d), z up */
function frame(cx,cy,d){var F=D4[d],S=[F[1],-F[0]];return{W:function(u,w,z){return[cx+S[0]*u+F[0]*w,cy+S[1]*u+F[1]*w,z];},N:function(nu,nw,nz){return[S[0]*nu+F[0]*nw,S[1]*nu+F[1]*nw,nz];},
 P:function(poly){return poly.map(function(p){return[cx+S[0]*p[0]+F[0]*p[1],cy+S[1]*p[0]+F[1]*p[1]];});}};}
function quad(c,e,pts,n,m,ed){c.F(e,pts,n,null,m,ed||ones(pts.length));}
/* a block from A to B (plan points), z0..z1: inside a solid thicker than a body, so no body is ever stood inside it */
function blockAB(c,A,B,z0,z1){c.blocks.push({x0:A[0],y0:A[1],x1:B[0],y1:B[1],z0:z0,z1:z1});}

/* ================= ROOF CROWNS ================= */

/* TH THOLOS (Greek chapters). A round temple on the roof: three round steps, a ring of columns, a ring beam and a low
   dome with a knob; inside, a pillar on a plinth with a sphere on it. Over two cubes across you walk in between the
   columns (their gaps a body's width and more); smaller, the ring is shut to the body. The steps are a step each
   (floors), the columns are real posts, the ring beam and the dome are det with a ring of blocks round them and terraces
   over the dome (as the core dome), and a ceiling only the walker has at the ring beam's underside, so a jump inside
   never goes up into the dome */
P.add({id:'tholos',name:'Tholos',kind:'crown',era:'middle',amt:{early:0,middle:45,late:0,endless:8},
 build:function(cr,c){var cx=cr.cx,cy=cr.cy,k=cr.k,a=cr.a,n=48,e=el(c,Math.floor(cx),Math.floor(cy),k,1,cr.kind),id=cr.id,i,
   walk=a>=.9,hs=.07,dR=Math.max(.05,.06*a),R=[a,a-dR,a-2*dR],zb=k+3*hs;
  roof(cr,c,[ringXY(cx,cy,a,n)]);
  for(i=0;i<3;i++){var z0=k+i*hs,z1=z0+hs;lathe(c,e,cx,cy,[[R[i],z0],[R[i],z1]],n,mt(id,{det:1,sg:c.sg()}),false,[1,0]);disc(c,e,cx,cy,R[i],i<2?R[i+1]:0,z1,true,n,mt(id,{det:1}));floorRing(c,cx,cy,R[i],0,z1,n);}
  /* the columns: real posts */
  var nc=walk?10:8,rc=Math.max(.03,Math.min(.06,.042*a)),Rc=R[2]-rc-Math.max(.04,.05*a),Hc=walk?.9:.5,zc=zb+Hc,ph=Math.PI/nc;
  for(i=0;i<nc;i++){var t=ph+TAU*i/nc;c.prism(e,cx+Math.cos(t)*Rc,cy+Math.sin(t)*Rc,rc,12,zb,zc,mt(id),3);}
  var gap=2*Rc*Math.sin(Math.PI/nc)-2*rc;if(!walk||gap<.26)blockRing(c,cx,cy,Rc,zb,zc,40);/* too close for a body: shut whole */
  /* the ring beam */
  var Ri=Rc-rc-.015,Ro=Rc+rc+.025,hr=.09,zr=zc+hr;
  lathe(c,e,cx,cy,[[Ro,zc],[Ro,zr]],n,mt(id,{det:1,sg:c.sg()}),false,[1,1]);lathe(c,e,cx,cy,[[Ri,zc],[Ri,zr]],n,mt(id,{det:1,sg:c.sg()}),true,[1,0]);disc(c,e,cx,cy,Ro,Ri,zc,false,n,mt(id,{det:1}));
  /* the low dome, outside and in (a shell on the ring beam), and its knob */
  var H=.4*Ro,Hi=Math.max(.05,H-(Ro-Ri)*.8),L=12,po=[],pi=[];
  for(i=0;i<=L;i++){var f=Math.PI/2*i/L;po.push([Ro*Math.cos(f),zr+H*Math.sin(f)]);pi.push([Ri*Math.cos(f),zr+Hi*Math.sin(f)]);}po[L][0]=0;pi[L][0]=0;
  lathe(c,e,cx,cy,po,n,mt(id,{det:1,sg:c.sg()}),false,[0,0]);lathe(c,e,cx,cy,pi,n,mt(id,{det:1,sg:c.sg()}),true,[0,0]);
  var zt=zr+H;lathe(c,e,cx,cy,[[.018,zt-.01],[.018,zt+.06]],12,mt(id,{det:1,sg:c.sg()}),false,[0,0]);ball(c,e,cx,cy,zt+.06,.035,id);
  /* inside: a pillar on a plinth, a sphere on it (the sphere's pillar) */
  if(walk){var rp=.1+.04*Math.min(1,a/1.45),zp=zb+.1,rq=rp*.6,zq=zb+.46,rs=rp*.75;
   lathe(c,e,cx,cy,[[rp,zb],[rp,zp]],24,mt(id,{det:1,sg:c.sg()}),false,[1,1]);disc(c,e,cx,cy,rp,rq,zp,true,24,mt(id,{det:1}));
   lathe(c,e,cx,cy,[[rq,zp],[rq,zq]],24,mt(id,{det:1,sg:c.sg()}),false,[0,1]);disc(c,e,cx,cy,rq,0,zq,true,24,mt(id,{det:1}));ball(c,e,cx,cy,zq,rs,id);
   floorRing(c,cx,cy,rp,0,zp,24);blockRing(c,cx,cy,rq,zb,zq+2*rs,24);}
  /* the walker: a ceiling under the ring beam, the ring beam shut, terraces over the dome */
  ghost(c,e,at(ringXY(cx,cy,Ro,32),zc),[0,0,-1],mt(id));
  blockRing(c,cx,cy,Ro,zc,zr,40);
  terraces(c,cx,cy,zr,H,function(h){return Ro*Math.sqrt(Math.max(0,1-(h/H)*(h/H)));},40);}});

/* PD POINTED DOME (late chapters). An eight-sided step that turns the square round, a drum of twelve piers with the sky
   between them, a cornice and a pointed dome (two arcs turned round the axis) with a finial on its point. The roof under
   it stays whole: through the drum's gaps you see the dome's inside and the step's floor. The step is a step (a floor);
   the drum is shut to the body by a ring of blocks; terraces over the dome, as the core dome */
P.add({id:'pdome',name:'Pointed dome',kind:'crown',era:'late',amt:{early:0,middle:0,late:25,endless:8},
 build:function(cr,c){var cx=cr.cx,cy=cr.cy,k=cr.k,a=cr.a,n=48,e=el(c,Math.floor(cx),Math.floor(cy),k,1,cr.kind),id=cr.id,i,s=Math.min(1,a/1.45),
   ph8=Math.PI/8,R8=a/Math.cos(ph8),h8=.14,z8=k+h8,oct=ringXY(cx,cy,R8,8,ph8);
  roof(cr,c,[oct]);
  lathe(c,e,cx,cy,[[R8,k],[R8,z8]],8,mt(id,{det:1}),false,[1,1],ph8);c.F(e,at(oct,z8),[0,0,1],null,mt(id,{det:1}),ones(8));floorPoly(c,oct,z8);
  /* the drum: twelve piers */
  var Rd=.74*a,pd=Math.max(.06,.08*a),hd=Math.max(.18,.3*s),zd1=z8+hd,np=12,hw=TAU*Rd/np*.21,ri=Rd-pd;
  for(i=0;i<np;i++){var t=TAU*(i+.5)/np,ux=Math.cos(t),uy=Math.sin(t),vx=-uy,vy=ux,Q=function(r,v,z){return[cx+ux*r+vx*v,cy+uy*r+vy*v,z];},pm=mt(id,{det:1});
   quad(c,e,[Q(Rd,-hw,z8),Q(Rd,hw,z8),Q(Rd,hw,zd1),Q(Rd,-hw,zd1)],[ux,uy,0],pm);quad(c,e,[Q(ri,hw,z8),Q(ri,-hw,z8),Q(ri,-hw,zd1),Q(ri,hw,zd1)],[-ux,-uy,0],pm,[0,1,0,1]);
   quad(c,e,[Q(ri,-hw,z8),Q(Rd,-hw,z8),Q(Rd,-hw,zd1),Q(ri,-hw,zd1)],[-vx,-vy,0],pm);quad(c,e,[Q(Rd,hw,z8),Q(ri,hw,z8),Q(ri,hw,zd1),Q(Rd,hw,zd1)],[vx,vy,0],pm);}
  /* the cornice: a ring over the piers, its top outside the dome */
  var Rco=Rd+.06,Rci=ri-.02,zc2=zd1+.05;
  lathe(c,e,cx,cy,[[Rco,zd1],[Rco,zc2]],n,mt(id,{det:1,sg:c.sg()}),false,[1,1]);lathe(c,e,cx,cy,[[Rci,zd1],[Rci,zc2]],n,mt(id,{det:1,sg:c.sg()}),true,[1,0]);
  disc(c,e,cx,cy,Rco,Rci,zd1,false,n,mt(id,{det:1}));disc(c,e,cx,cy,Rco,Rd,zc2,true,n,mt(id,{det:1}));
  /* the pointed dome, outside and in, and the finial */
  var pointed=function(R0,z0,L){var rr=1.4*R0,cc=rr-R0,tt=Math.acos(cc/rr),p=[];for(var j=0;j<=L;j++){var q=tt*j/L;p.push([Math.max(0,-cc+rr*Math.cos(q)),z0+rr*Math.sin(q)]);}p[L][0]=0;return p;};
  var po=pointed(Rd,zc2,16),pn=pointed(Rci,zc2,16),Hd=po[16][1]-zc2,zt=zc2+Hd;
  lathe(c,e,cx,cy,po,n,mt(id,{det:1,sg:c.sg()}),false,[0,0]);lathe(c,e,cx,cy,pn,n,mt(id,{det:1,sg:c.sg()}),true,[0,0]);
  lathe(c,e,cx,cy,[[.02,zt-.04],[.02,zt+.12]],12,mt(id,{det:1,sg:c.sg()}),false,[0,0]);ball(c,e,cx,cy,zt+.12,.035,id);
  /* the walker: the drum shut (a climb, never a step), a floor on the cornice, terraces over the dome */
  blockRing(c,cx,cy,Rd,z8,Math.max(zc2,z8+.36),40);floorRing(c,cx,cy,Rd+.1,Rd,zc2,40);/* the drum shut at its face; the cornice's floor reaches a body's radius past it, so off its edge you land clear of the drum */
  var rr=1.4*Rd,cc=rr-Rd;terraces(c,cx,cy,zc2,Hd,function(h){return Math.max(0,-cc+Math.sqrt(Math.max(0,rr*rr-h*h)));},40);}});

/* MN MINARET (late chapters). A slim tower: a square foot, an eight-sided shaft, a balcony on a flared corbel with a low
   parapet, a round upper shaft, a cornice and a cone with a ball. Over two cubes or more it stands at one corner of the
   crown's cubes (by the building's hash), otherwise in the middle. To the walker: the foot and shaft one square post
   (blocks), the balcony a floor (a lookout: from it you drop to the roof), the upper shaft and cone shut (blocks) */
P.add({id:'minaret',name:'Minaret',kind:'crown',era:'late',amt:{early:0,middle:0,late:20,endless:6},
 build:function(cr,c){var a=cr.a,k=cr.k,fw=Math.min(.3,a*.62),ox=cr.cx,oy=cr.cy,id=cr.id;
  if(a>=.9){var hq=P.hash(crownKey(cr,c),'minaret',c.seed)%4,off=a-fw-.08;ox+=(hq&1?1:-1)*off;oy+=(hq&2?1:-1)*off;}
  var e=el(c,Math.floor(ox),Math.floor(oy),k,1,cr.kind),foot=[[ox-fw,oy-fw],[ox+fw,oy-fw],[ox+fw,oy+fw],[ox-fw,oy+fw]],zf=k+.45,ph8=Math.PI/8,R8=fw*.84/Math.cos(ph8),zbl=k+1.75,R8t=R8*.9,
   rb=fw*1.4,ru=fw*.56,zbt=zbl+.05,zp=zbl+.17,zu=zbt+.55,zk=zu+.04,zt=zk+.5;
  roof(cr,c,[foot]);
  /* the foot: four sides and its top round the shaft */
  [[0,1,[0,-1,0]],[1,2,[1,0,0]],[2,3,[0,1,0]],[3,0,[-1,0,0]]].forEach(function(q){var A=foot[q[0]],B=foot[q[1]];quad(c,e,[[A[0],A[1],k],[B[0],B[1],k],[B[0],B[1],zf],[A[0],A[1],zf]],q[2],mt(id,{det:1}));});
  c.F(e,at(foot,zf),[0,0,1],null,mt(id,{det:1}),ones(4),[at(ringXY(ox,oy,R8,8,ph8),zf)]);
  /* the shaft (eight flat sides, a little tapered), the corbel flaring out to the balcony */
  lathe(c,e,ox,oy,[[R8,zf],[R8t,zbl]],8,mt(id,{det:1}),false,[1,0],ph8);
  lathe(c,e,ox,oy,[[R8t*.92,zbl-.14],[rb,zbl]],32,mt(id,{det:1,sg:c.sg()}),false,[1,0]);
  /* the balcony: its edge and the parapet's outside one surface, the parapet's inside and top, the balcony's floor */
  lathe(c,e,ox,oy,[[rb,zbl],[rb,zp]],32,mt(id,{det:1,sg:c.sg()}),false,[1,1]);lathe(c,e,ox,oy,[[rb-.035,zbt],[rb-.035,zp]],32,mt(id,{det:1,sg:c.sg()}),true,[0,0]);
  disc(c,e,ox,oy,rb,rb-.035,zp,true,32,mt(id,{det:1}));disc(c,e,ox,oy,rb-.035,ru,zbt,true,32,mt(id,{det:1}));
  /* the upper shaft, the cornice, the cone and its ball */
  lathe(c,e,ox,oy,[[ru,zbt],[ru,zu]],24,mt(id,{det:1,sg:c.sg()}),false,[1,0]);
  lathe(c,e,ox,oy,[[ru+.035,zu],[ru+.035,zk]],24,mt(id,{det:1,sg:c.sg()}),false,[1,1]);disc(c,e,ox,oy,ru+.035,ru,zu,false,24,mt(id,{det:1}));disc(c,e,ox,oy,ru+.035,ru+.015,zk,true,24,mt(id,{det:1}));
  lathe(c,e,ox,oy,[[ru+.015,zk],[0,zt]],24,mt(id,{det:1,sg:c.sg()}),false,[0,0]);ball(c,e,ox,oy,zt-.01,.03,id);
  /* the walker */
  blockPoly(c,foot,k,zbl);floorRing(c,ox,oy,rb-.035,ru,zbt,32);blockRing(c,ox,oy,ru,zbt,zk+.3,24);}});

/* WC WINDCATCHER (late chapters). A square tower on the roof with tall slots near its top on all four sides, under a
   cornice cap. Real faces: its walls are walls to the walker (the slots are narrower than a body). A doorway in one side
   (of four, by the building's hash) lets you in off the roof, into a shaft open to the sky through a square hole in the
   cap: AIR RISES IN IT. The shaft and the hole are an updraft (c.drafts, carried by core.js's buildMesh to the walker's
   draftAt, ridden by povStep in app/index.html): stand inside and you are carried up the shaft, drawn to its middle, and
   held just over the cap; step off the hole onto the cap, a lookout, and from its edge drop back to the roof. Fall back
   into the hole and it holds you again. The solver knows nothing of it, and it reaches only the cap over the crown's own
   roof (which climbing reached already) */
P.add({id:'wind',name:'Windcatcher',kind:'crown',era:'late',amt:{early:0,middle:0,late:15,endless:5},
 build:function(cr,c){var cx=cr.cx,cy=cr.cy,k=cr.k,a=cr.a,id=cr.id,w=Math.min(.42,a*.72),t=c.t,f=w/.42,zt=k+.9+.45*f,wc=w+.1,/* the cap overhangs by more than a body's radius: off its edge you drop clear of the wall (a closer edge has no way down: the walker will not land in a wall's margin) */zc=zt+.07,e=el(c,Math.floor(cx),Math.floor(cy),k,1,cr.kind),
   ns=w>=.36?3:2,sw=.07,sz1=zt-.12,sz0=sz1-.4*f,gap=(ns===3?.19:.24)*f,m=mt(id),dm=mt(id,{det:1}),
   dd=P.hash(crownKey(cr,c),'wind',c.seed)%4,dw=.13,zd=k+.7,/* the doorway: .26 wide (a body and room), .7 high (under the slots, which start .82 up at the least) */
   hh=.16;/* the hole in the cap: a body's radius clear of its sides with the body in the middle (the updraft draws you there) */
  roof(cr,c,null);/* the roof inside the tower is its floor, seen through the slots and the doorway */
  for(var d=0;d<4;d++){var fr=frame(cx,cy,d),W=fr.W,nO=fr.N(0,1,0),nI=fr.N(0,-1,0),hs=[],hi=[],j,door=d===dd;
   for(j=0;j<ns;j++){var u=(j-(ns-1)/2)*gap,u0=u-sw/2,u1=u+sw/2;hs.push([W(u0,w,sz0),W(u1,w,sz0),W(u1,w,sz1),W(u0,w,sz1)]);hi.push([W(u1,w-t,sz0),W(u0,w-t,sz0),W(u0,w-t,sz1),W(u1,w-t,sz1)]);
    quad(c,e,[W(u0,w,sz0),W(u0,w-t,sz0),W(u0,w-t,sz1),W(u0,w,sz1)],fr.N(1,0,0),dm,[0,0,0,0]);quad(c,e,[W(u1,w-t,sz0),W(u1,w,sz0),W(u1,w,sz1),W(u1,w-t,sz1)],fr.N(-1,0,0),dm,[0,0,0,0]);
    quad(c,e,[W(u0,w-t,sz0),W(u0,w,sz0),W(u1,w,sz0),W(u1,w-t,sz0)],[0,0,1],dm,[0,0,0,0]);quad(c,e,[W(u0,w,sz1),W(u0,w-t,sz1),W(u1,w-t,sz1),W(u1,w,sz1)],[0,0,-1],dm,[0,0,0,0]);}
   if(!door){c.F(e,[W(-w,w,k),W(w,w,k),W(w,w,zt),W(-w,w,zt)],nO,null,m,[1,1,1,1],hs);
    c.F(e,[W(w-t,w-t,k),W(-(w-t),w-t,k),W(-(w-t),w-t,zt),W(w-t,w-t,zt)],nI,null,m,[0,0,0,0],hi);}
   else{/* the side with the doorway: the wall round it one face each way, its jambs and its head through the wall */
    var po=[[-w,k],[-dw,k],[-dw,zd],[dw,zd],[dw,k],[w,k],[w,zt],[-w,zt]],pi=[[w-t,k],[dw,k],[dw,zd],[-dw,zd],[-dw,k],[-(w-t),k],[-(w-t),zt],[w-t,zt]];
    c.F(e,po.map(function(q){return W(q[0],w,q[1]);}),nO,null,m,ones(po.length),hs);
    c.F(e,pi.map(function(q){return W(q[0],w-t,q[1]);}),nI,null,m,ones(pi.length,0),hi);
    quad(c,e,[W(-dw,w,k),W(-dw,w-t,k),W(-dw,w-t,zd),W(-dw,w,zd)],fr.N(1,0,0),m,[0,0,0,0]);quad(c,e,[W(dw,w-t,k),W(dw,w,k),W(dw,w,zd),W(dw,w-t,zd)],fr.N(-1,0,0),m,[0,0,0,0]);
    quad(c,e,[W(-dw,w,zd),W(-dw,w-t,zd),W(dw,w-t,zd),W(dw,w,zd)],[0,0,-1],m,[0,0,0,0]);}
   quad(c,e,[W(-wc,wc,zt),W(wc,wc,zt),W(wc,wc,zc),W(-wc,wc,zc)],nO,m);/* the cap's side */
   quad(c,e,[W(hh,hh,zt),W(-hh,hh,zt),W(-hh,hh,zc),W(hh,hh,zc)],nI,m,[0,0,0,0]);}/* the side of the hole in the cap */
  var sq=function(h,z){return[[cx-h,cy-h,z],[cx+h,cy-h,z],[cx+h,cy+h,z],[cx-h,cy+h,z]];};
  c.F(e,sq(wc,zc),[0,0,1],null,m,[1,1,1,1],[sq(hh,zc)]);c.F(e,sq(wc,zt),[0,0,-1],null,m,[1,1,1,1],[sq(w,zt)]);c.F(e,sq(w-t,zt),[0,0,-1],null,m,[0,0,0,0],[sq(hh,zt)]);
  /* THE UPDRAFT: the shaft (r, its inside less nothing: a body's middle anywhere in it) up to the cap's underside (zh), the
     hole (rh) over that; z1 the height it holds your feet at, just over the cap's top */
  if(c.drafts)c.drafts.push({cx:cx,cy:cy,r:w-t,rh:hh,z0:k,zh:zt,z1:zc+.06});}});

/* KI ROOF KIOSK (late chapters). A small open pavilion: four pointed arches on corner piers under a flat slab, a little
   dome on a drum on top. Real faces (walls, jambs, the arches' soffits, the slab): you walk in under it (the arches
   spring over head height) and stand on its slab; the little dome is det with a ring of blocks and terraces */
P.add({id:'kiosk',name:'Roof kiosk',kind:'crown',era:'late',amt:{early:0,middle:0,late:20,endless:8},
 build:function(cr,c){var cx=cr.cx,cy=cr.cy,k=cr.k,a=cr.a,id=cr.id,w=Math.min(.45,a),tk=.07,p=Math.max(.08,w*.22),o=w-p,zs=k+.6,rise=Math.min(.24,o*.7),H=zs+rise+.1,wc=w+.03,zS=H+.06,
   e=el(c,Math.floor(cx),Math.floor(cy),k,1,cr.kind),m=mt(id),arc=P.arcs.pointed(-o,o,zs,rise,1.4,10);
  roof(cr,c,null);/* the roof inside the pavilion is its floor */
  for(var d=0;d<4;d++){var fr=frame(cx,cy,d),W=fr.W,sgL=c.sg(),sgR=c.sg(),j,
    po=[[-w,k],[-o,k]].concat(arc,[[o,k],[w,k],[w,H],[-w,H]]),pi=[[-(w-tk),k],[-o,k]].concat(arc,[[o,k],[w-tk,k],[w-tk,H],[-(w-tk),H]]);
   c.F(e,po.map(function(q){return W(q[0],w,q[1]);}),fr.N(0,1,0),null,m,ones(po.length));
   c.F(e,pi.map(function(q){return W(q[0],w-tk,q[1]);}),fr.N(0,-1,0),null,m,ones(pi.length,0));
   quad(c,e,[W(-o,w,k),W(-o,w-tk,k),W(-o,w-tk,zs),W(-o,w,zs)],fr.N(1,0,0),m);quad(c,e,[W(o,w-tk,k),W(o,w,k),W(o,w,zs),W(o,w-tk,zs)],fr.N(-1,0,0),m);
   for(j=0;j+1<arc.length;j++){var A=arc[j],B=arc[j+1],du=B[0]-A[0],dz=B[1]-A[1],l=Math.hypot(du,dz)||1;
    quad(c,e,[W(A[0],w,A[1]),W(B[0],w,B[1]),W(B[0],w-tk,B[1]),W(A[0],w-tk,A[1])],fr.N(dz/l,0,-du/l),mt(id,{sg:(A[0]+B[0])/2<0?sgL:sgR}),[0,0,0,0]);}
   quad(c,e,[W(-wc,wc,H),W(wc,wc,H),W(wc,wc,zS),W(-wc,wc,zS)],fr.N(0,1,0),m);}/* the slab's side */
  var sq=function(h,z){return[[cx-h,cy-h,z],[cx+h,cy-h,z],[cx+h,cy+h,z],[cx-h,cy+h,z]];};
  c.F(e,sq(wc,zS),[0,0,1],null,m,[1,1,1,1]);c.F(e,sq(wc,H),[0,0,-1],null,m,[1,1,1,1],[sq(w,H)]);c.F(e,sq(w-tk,H),[0,0,-1],null,m,[0,0,0,0]);
  /* the drum and the little dome */
  var rd=Math.min(.3,w*.66),zd=zS+.07,dp=[],i;for(i=0;i<=10;i++){var f=Math.PI/2*i/10;dp.push([rd*Math.cos(f),zd+rd*Math.sin(f)]);}dp[10][0]=0;
  lathe(c,e,cx,cy,[[rd,zS],[rd,zd]],32,mt(id,{det:1,sg:c.sg()}),false,[1,1]);lathe(c,e,cx,cy,dp,32,mt(id,{det:1,sg:c.sg()}),false,[0,0]);
  lathe(c,e,cx,cy,[[.015,zd+rd-.01],[.015,zd+rd+.08]],10,mt(id,{det:1,sg:c.sg()}),false,[0,0]);ball(c,e,cx,cy,zd+rd+.08,.03,id);
  /* the drum is a step (.07): no block, so the dome is stepped onto and off */terraces(c,cx,cy,zd,rd,function(h){return Math.sqrt(Math.max(0,rd*rd-h*h));},32);}});

/* ZG ZIGGURAT (early chapters). Three square tiers stepping up, a stair of two steps on the front of each (the front one
   of four ways, by the building's hash), a small shrine with a doorway recess on top. Real faces, one shell each tier:
   a tier's top is one face with the next tier and its stair cut out of it. A tier is a step high (so the walker climbs
   them as steps; the stairs are steps too) */
P.add({id:'zig',name:'Ziggurat',kind:'crown',era:'early',amt:{early:40,middle:0,late:0,endless:8},
 build:function(cr,c){var cx=cr.cx,cy=cr.cy,k=cr.k,a=cr.a,id=cr.id,big=a>=.9,hz=big?.28:.14,d=a>=1.4?.13:big?.1:.05,q=a>=1.4?.15:big?.06:.03,
   h0=a-2*d,h1=Math.min(h0-2*d-q,h0*.66),h2=Math.min(h1-2*d-q,h0*.36),hs=[h0,h1,h2],nt=h2>=.06?3:2,sh=nt===3&&h2*.55>=.08?h2*.55:0,
   sw=hs.map(function(h){return Math.min(h-.03,Math.max(.08,h*.3));}),fr=frame(cx,cy,P.hash(crownKey(cr,c),'zig',c.seed)%4),W=fr.W,N=fr.N,
   e=el(c,Math.floor(cx),Math.floor(cy),k,1,cr.kind),m=mt(id),i;
  var tab=function(h,s,dd){return[[-h,-h],[h,-h],[h,h],[s,h],[s,h+dd],[-s,h+dd],[-s,h],[-h,h]];},
   rect=function(u0,u1,w0,w1,z){return[W(u0,w0,z),W(u1,w0,z),W(u1,w1,z),W(u0,w1,z)];},
   up=function(pts,z){return fr.P(pts).map(function(p){return[p[0],p[1],z];});};
  roof(cr,c,[fr.P(tab(h0,sw[0],2*d))]);
  for(i=0;i<nt;i++){var z0=k+i*hz,z1=z0+hz,zm=z0+hz/2,h=hs[i],s=sw[i],hole=i+1<nt?[up(tab(hs[i+1],sw[i+1],2*d),z1)]:sh?[up([[-sh,-sh],[sh,-sh],[sh,sh],[sh*.4,sh],[sh*.4,sh-.035],[-sh*.4,sh-.035],[-sh*.4,sh],[-sh,sh]],z1)]:null;
   /* the risers: back, the sides, the front either side of the stair */
   quad(c,e,[W(h,-h,z0),W(-h,-h,z0),W(-h,-h,z1),W(h,-h,z1)],N(0,-1,0),m);quad(c,e,[W(-h,-h,z0),W(-h,h,z0),W(-h,h,z1),W(-h,-h,z1)],N(-1,0,0),m);quad(c,e,[W(h,h,z0),W(h,-h,z0),W(h,-h,z1),W(h,h,z1)],N(1,0,0),m);
   quad(c,e,[W(-h,h,z0),W(-s,h,z0),W(-s,h,z1),W(-h,h,z1)],N(0,1,0),m);quad(c,e,[W(s,h,z0),W(h,h,z0),W(h,h,z1),W(s,h,z1)],N(0,1,0),m);
   /* the top: the tier and its stair's top step in one face, the next tier (and its stair) cut out */
   var top=up(tab(h,s,d),z1);c.F(e,top,[0,0,1],null,m,ones(top.length),hole);
   /* the stair: two steps up the front */
   quad(c,e,[W(-s,h+2*d,z0),W(s,h+2*d,z0),W(s,h+2*d,zm),W(-s,h+2*d,zm)],N(0,1,0),m);c.F(e,rect(-s,s,h+d,h+2*d,zm),[0,0,1],null,m,ones(4));
   quad(c,e,[W(-s,h+d,zm),W(s,h+d,zm),W(s,h+d,z1),W(-s,h+d,z1)],N(0,1,0),m);
   var L=[[h,z0],[h+2*d,z0],[h+2*d,zm],[h+d,zm],[h+d,z1],[h,z1]];
   c.F(e,L.map(function(p){return W(-s,p[0],p[1]);}),N(-1,0,0),null,m,ones(6));c.F(e,L.map(function(p){return W(s,p[0],p[1]);}),N(1,0,0),null,m,ones(6));}
  /* the shrine on top, a doorway recess in its front */
  if(sh){var z3=k+nt*hz,zr=z3+(big?.3:.16),dw=sh*.4,dh=(zr-z3)*.62,rc=.035,dm=mt(id,{det:1});
   quad(c,e,[W(sh,-sh,z3),W(-sh,-sh,z3),W(-sh,-sh,zr),W(sh,-sh,zr)],N(0,-1,0),m);quad(c,e,[W(-sh,-sh,z3),W(-sh,sh,z3),W(-sh,sh,zr),W(-sh,-sh,zr)],N(-1,0,0),m);quad(c,e,[W(sh,sh,z3),W(sh,-sh,z3),W(sh,-sh,zr),W(sh,sh,zr)],N(1,0,0),m);
   var fp=[[-sh,z3],[-dw,z3],[-dw,z3+dh],[dw,z3+dh],[dw,z3],[sh,z3],[sh,zr],[-sh,zr]];c.F(e,fp.map(function(p){return W(p[0],sh,p[1]);}),N(0,1,0),null,m,ones(8));
   quad(c,e,[W(-dw,sh-rc,z3),W(dw,sh-rc,z3),W(dw,sh-rc,z3+dh),W(-dw,sh-rc,z3+dh)],N(0,1,0),dm,[0,0,0,0]);
   quad(c,e,[W(-dw,sh,z3),W(-dw,sh-rc,z3),W(-dw,sh-rc,z3+dh),W(-dw,sh,z3+dh)],N(1,0,0),dm,[0,0,0,0]);quad(c,e,[W(dw,sh-rc,z3),W(dw,sh,z3),W(dw,sh,z3+dh),W(dw,sh-rc,z3+dh)],N(-1,0,0),dm,[0,0,0,0]);
   c.F(e,rect(-dw,dw,sh-rc,sh,z3+dh),[0,0,-1],null,dm,[0,0,0,0]);/* the recess's floor is the tier's top (its hole leaves the recess out) */
   c.F(e,rect(-sh,sh,-sh,sh,zr),[0,0,1],null,m,ones(4));}}});

/* ================= GATES WHERE A BRIDGE MEETS A BUILDING ================= */
function bk(a,b){if(a[0]!==b[0])return 'X:'+Math.max(a[0],b[0])+','+a[1]+','+a[2];return 'Y:'+a[0]+','+Math.max(a[1],b[1])+','+a[2];}
/* the ends: a bridge cube with a doorway into a building room, the bridge's hallway running straight through it, nothing
   beside it or over it (the cubes either side at the floor below, the bridge's and the one over; the cube over it) */
function ends(c){if(c._lmEnds)return c._lmEnds;var out=[];c._lmEnds=out;
 if(!c.rooms||!c.hall||(c.v&&c.v.cutaway))return out;
 var hw=c.v&&c.v.hallWidth!=null?+c.v.hallWidth:.44,HW=Math.min(.8,Math.max(.2,hw))/2,used=new Set();
 c.rooms.forEach(function(br){if(br.type!=='bridge'||br.kind==='void'||c.FLT.has(br.id)||br.z+1>c.sec||br.hlid)return;
  for(var y=br.y;y<br.y+br.d;y++)for(var x=br.x;x<br.x+br.w;x++){var z=br.z,kk=c.ck(x,y,z),h=c.hall.get(kk);if(!h||c.stair.has(kk)||c.HO.has(kk)||used.has(kk))continue;
   for(var d=0;d<4;d++){var nx=x+D4[d][0],ny=y+D4[d][1],q=c.occ.get(c.ck(nx,ny,z));if(!q||q===br||q.type==='bridge'||q.kind==='void')continue;
    var key=bk([x,y,z],[nx,ny,z]),L=c.doorKeys.get(key);if(!L||!((L.a===br.id&&L.b===q.id)||(L.a===q.id&&L.b===br.id)))continue;if(c.walls&&c.walls[key]!==undefined&&c.walls[key]!=='door')continue;
    var mm=h.m;if(!(mm>>d&1)||!(mm>>((d+2)%4)&1)||(mm>>((d+1)%4)&1)||(mm>>((d+3)%4)&1))continue;
    var sd=D4[(d+1)%4],ok=!c.occ.get(c.ck(x,y,z+1));
    [[x+sd[0],y+sd[1]],[x-sd[0],y-sd[1]]].forEach(function(p){for(var dz=-1;dz<=1;dz++)if(c.occ.get(c.ck(p[0],p[1],z+dz)))ok=false;});
    if(!ok)continue;used.add(kk);
    out.push({br:br,q:q,x:x,y:y,z:z,d:d,HW:HW,key:c.rkey(q)+'|'+(nx-q.x)+','+(ny-q.y)+','+(z-q.z)+'|'+d});break;}}});
 return out;}
/* which gate an end gets: the sandbox's (the bridge room's r.pt), else each gate by its amount, the pylon first */
function gateOf(c,E){var pt=E.br.pt;if(pt==='pylon'||pt==='triumph')return pt;if(!c.AR)return null;
 var L=['pylon','triumph'];for(var i=0;i<L.length;i++){var A=+c.AR[L[i]]||0;if(A&&P.hash(E.key,L[i],c.seed)%100<A)return L[i];}return null;}
/* a frame at an end: u from the building's wall (u 0 the cubes' shared edge) out along the bridge to the cube's far edge
   (u 1), v across from the bridge's middle line (the hallway's walls at +-HW), z up */
function endFrame(E){var D=D4[E.d],A=[-D[0],-D[1]],S=[-A[1],A[0]],B=[E.x+.5+D[0]*.5,E.y+.5+D[1]*.5];
 return{W:function(u,v,z){return[B[0]+A[0]*u+S[0]*v,B[1]+A[1]*u+S[1]*v,z];},N:function(nu,nv,nz){var l=Math.hypot(nu,nv,nz)||1;return[(A[0]*nu+S[0]*nv)/l,(A[1]*nu+S[1]*nv)/l,nz/l];}};}
/* how high the building's face stands behind the end (u = hT): a storey over it, the roof's edge, or the wall's top */
function faceTop(c,E){var D=D4[E.d],bx=E.x+D[0],by=E.y+D[1],T=c.T,up=c.occ.get(c.ck(bx,by,E.z+1));if(up&&up.kind!=='void')return 1e9;
 var rf=c.v&&c.v.roofs,roofed=rf===true||(rf&&typeof rf.has==='function'&&rf.has(E.q.id));return roofed&&E.q.z+E.q.h===E.z+1?E.z+1:E.z+1-T;}

/* PY PYLON GATE (early chapters). Two leaning towers flank the bridge where it meets the building, one each side of the
   bridge's hallway, against the hallway's walls and the building's face, with a lintel across between them over the
   walkway at the hallway walls' height. Everything stands outside the walls or over them: the walkway keeps its width
   and is open to .9 over the deck. Real faces: the towers' tops and the lintel's are floors a climber may reach (and
   drop from to the walkway). Where a tower meets a wall face to face, that face is not drawn */
function pylon(c,E){var z=E.z,T=c.T,hT=c.hT,zw=z+1-T,zb=z-T,zt=z+1.34,vi=E.HW+hT,vo=.5,bt=.05,u0=hT,u1=.95,bu=.1,ua=.36,ub=.62,zl=zw+.22,vk=E.HW-hT,
  fr=endFrame(E),W=fr.W,N=fr.N,e=el(c,E.x,E.y,z,1,"pylon"),m=mt(E.br.id),tb=faceTop(c,E),dZ=zt-zb;
 var uF=function(zz){return u1-bu*(zz-zb)/dZ;},vF=function(zz){return vo-bt*(zz-zb)/dZ;};
 [-1,1].forEach(function(sg){var V=function(u,v,zz){return W(u,sg*v,zz);};
  quad(c,e,[V(u0,vo,zb),V(u1,vo,zb),V(uF(zt),vF(zt),zt),V(u0,vF(zt),zt)],N(0,sg*dZ,bt),m);/* the outer side, leaning in */
  quad(c,e,[V(u1,vi,zb),V(u1,vo,zb),V(uF(zt),vF(zt),zt),V(uF(zt),vi,zt)],N(dZ,0,bu),m);/* the front, leaning back */
  /* the inner side: under the hallway's wall, and over its top (less the lintel's end) */
  quad(c,e,[V(u0,vi,zb),V(u1,vi,zb),V(uF(z),vi,z),V(u0,vi,z)],N(0,-sg,0),m);
  var ip=[[u0,zw],[ua,zw],[ua,zl],[ub,zl],[ub,zw],[uF(zw),zw],[uF(zt),zt],[u0,zt]];c.F(e,ip.map(function(p){return V(p[0],vi,p[1]);}),N(0,-sg,0),null,m,ones(ip.length));
  /* the back, against the building's face: only where the face is not */
  quad(c,e,[V(u0,vi,zb),V(u0,vo,zb),V(u0,vF(z),z),V(u0,vi,z)],N(-1,0,0),m);
  if(tb<zt-.01)quad(c,e,[V(u0,vi,tb),V(u0,vF(tb),tb),V(u0,vF(zt),zt),V(u0,vi,zt)],N(-1,0,0),m);
  quad(c,e,[V(u0,vi,zt),V(uF(zt),vi,zt),V(uF(zt),vF(zt),zt),V(u0,vF(zt),zt)],[0,0,1],m);/* the top */
  quad(c,e,[V(u0,vi,zb),V(u0,vo,zb),V(u1,vo,zb),V(u1,vi,zb)],[0,0,-1],m);});/* the underside */
 /* the lintel: its underside only over the walkway (over the walls' tops it sits on them) */
 quad(c,e,[W(ua,-vi,zl),W(ub,-vi,zl),W(ub,vi,zl),W(ua,vi,zl)],[0,0,1],m);
 quad(c,e,[W(ub,-vi,zw),W(ub,vi,zw),W(ub,vi,zl),W(ub,-vi,zl)],N(1,0,0),m);quad(c,e,[W(ua,vi,zw),W(ua,-vi,zw),W(ua,-vi,zl),W(ua,vi,zl)],N(-1,0,0),m);
 quad(c,e,[W(ua,-vk,zw),W(ub,-vk,zw),W(ub,vk,zw),W(ua,vk,zw)],[0,0,-1],m,[0,1,0,1]);
 /* the towers are wider than a body at the foot and the lintel deeper: a block down the middle of each, so none is stood in */
 [-1,1].forEach(function(sg){var vm=sg*(vi+vo)/2;blockAB(c,W(u0,vm,0),W(u1,vm,0),zb,zt);});blockAB(c,W((ua+ub)/2,-vi,0),W((ua+ub)/2,vi,0),zw,zl);}
P.add({id:'pylon',name:'Pylon gate',kind:'gate',era:'early',amt:{early:40,middle:0,late:0,endless:8},
 rooms:function(c){ends(c).forEach(function(E){if(gateOf(c,E)==='pylon')pylon(c,E);});}});

/* TA TRIUMPHAL ARCH (Greek chapters). A free-standing gate across the bridge's deck in the cube where it meets the
   building: a slab the cube wide whose big round arch is the walkway (its sides the hallway's own walls, springing at
   their tops), a small round arch in each wing, a column before each wing on both faces, a cornice and an attic. The
   hallway's walls and the deck pass through it: where they do, it meets them face to face and draws nothing. Real
   faces; the attic's top is a floor a climber may reach (and drop from to the walkway) */
function triumph(c,E){var z=E.z,T=c.T,hT=c.hT,zw=z+1-T,zb=z-T,ri=E.HW-hT,vw=E.HW+hT,vd=E.HW,ua=.33,ub=.55,zm=z+1.3,zc=zm+.05,zt=zc+.22,ov=.03,st=.02,
  fr=endFrame(E),W=fr.W,N=fr.N,e=el(c,E.x,E.y,z,1,"triumph"),m=mt(E.br.id),dm=mt(E.br.id,{det:1}),arc=P.arcs.round(-ri,ri,zw,ri,16),vs=.4,hs=.03,zs0=z+.22,zs1=z+.6,i;
 var front=[[-.5,zb],[-vd,zb],[-vd,z],[-vw,z],[-vw,zw]].concat(arc,[[vw,zw],[vw,z],[vd,z],[vd,zb],[.5,zb],[.5,zm],[-.5,zm]]),
  small=[-1,1].map(function(sg){var cu=sg*vs,ah=P.arcs.round(cu-hs,cu+hs,zs1,hs,8);var h=[[cu-hs,zs0],[cu+hs,zs0]].concat(ah.slice().reverse());
   var curve=[];for(var j=0;j<h.length;j++)curve[j]=j>=2&&j<h.length-1;h.curve=curve;return h;});
 [[ub,1],[ua,-1]].forEach(function(f){var u=f[0],s=f[1];c.F(e,front.map(function(p){return W(u,p[0],p[1]);}),N(s,0,0),null,m,ones(front.length),small.map(function(h){return h.map(function(p){return W(u,p[0],p[1]);});}));});
 /* the big arch's soffit (a smooth surface), the small arches' insides (ornament) */
 var sgA=c.sg();for(i=0;i+1<arc.length;i++){var A=arc[i],B=arc[i+1],mv=(A[0]+B[0])/2,mz=(A[1]+B[1])/2;quad(c,e,[W(ua,A[0],A[1]),W(ub,A[0],A[1]),W(ub,B[0],B[1]),W(ua,B[0],B[1])],N(0,-mv,zw-mz),mt(E.br.id,{sg:sgA}),[0,0,0,0]);}
 small.forEach(function(h){var sgS=c.sg(),cu=(h[0][0]+h[1][0])/2,cz=zs1;for(var j=0;j<h.length;j++){var A=h[j],B=h[(j+1)%h.length],du=B[0]-A[0],dz=B[1]-A[1],l=Math.hypot(du,dz)||1;
   quad(c,e,[W(ua,A[0],A[1]),W(ub,A[0],A[1]),W(ub,B[0],B[1]),W(ua,B[0],B[1])],N(0,-dz/l,du/l),h.curve[j]?mt(E.br.id,{det:1,sg:sgS}):dm,[0,0,0,0]);}});
 /* the ends, one face each from the foot to the attic's top (the cornice and the attic set in it) */
 var side=[[ua,zb],[ub,zb],[ub,zm],[ub+ov,zm],[ub+ov,zc],[ub-st,zc],[ub-st,zt],[ua+st,zt],[ua+st,zc],[ua-ov,zc],[ua-ov,zm],[ua,zm]];
 [-1,1].forEach(function(sg){c.F(e,side.map(function(p){return W(p[0],sg*.5,p[1]);}),N(0,sg,0),null,m,ones(side.length));
  quad(c,e,[W(ua,sg*.5,zb),W(ub,sg*.5,zb),W(ub,sg*vd,zb),W(ua,sg*vd,zb)],[0,0,-1],m);});/* the wings' undersides (the deck runs through between them) */
 /* the cornice and the attic */
 [[ub,1],[ua,-1]].forEach(function(f){var u=f[0],s=f[1],uo=u+s*ov,us=u-s*st;
  quad(c,e,[W(uo,-.5,zm),W(uo,.5,zm),W(uo,.5,zc),W(uo,-.5,zc)],N(s,0,0),m);quad(c,e,[W(u,-.5,zm),W(uo,-.5,zm),W(uo,.5,zm),W(u,.5,zm)],[0,0,-1],m);
  quad(c,e,[W(us,-.5,zc),W(uo,-.5,zc),W(uo,.5,zc),W(us,.5,zc)],[0,0,1],m);quad(c,e,[W(us,-.5,zc),W(us,.5,zc),W(us,.5,zt),W(us,-.5,zt)],N(s,0,0),m);
  /* a column before each wing, on a pedestal, under a capital block */
  [-1,1].forEach(function(sg){var v0=sg*.415,v1=sg*.495,uc=u+s*.04,ue=u+s*.08,z1p=z+.08,zcap=zm-.05,pc=W(uc,sg*.455,0);
   var box=function(za,zz,topFrom){quad(c,e,[W(ue,v0,za),W(ue,v1,za),W(ue,v1,zz),W(ue,v0,zz)],N(s,0,0),m);
    quad(c,e,[W(u,v0,za),W(ue,v0,za),W(ue,v0,zz),W(u,v0,zz)],N(0,-sg,0),m);quad(c,e,[W(u,v1,za),W(ue,v1,za),W(ue,v1,zz),W(u,v1,zz)],N(0,sg,0),m);
    quad(c,e,[W(u,v0,za),W(ue,v0,za),W(ue,v1,za),W(u,v1,za)],[0,0,-1],m);quad(c,e,[W(topFrom,v0,zz),W(ue,v0,zz),W(ue,v1,zz),W(topFrom,v1,zz)],[0,0,1],m);};
   box(zb,z1p,u);box(zcap,zm,uo);c.prism(e,pc[0],pc[1],.026,12,z1p,zcap,mt(E.br.id),3);});});
 quad(c,e,[W(ua+st,-.5,zt),W(ub-st,-.5,zt),W(ub-st,.5,zt),W(ua+st,.5,zt)],[0,0,1],m);
 /* the slab is thicker than a body: blocks down its middle (the wings from the foot, the whole width over the arch's crown) so no body is ever stood inside it */
 var um=(ua+ub)/2;blockAB(c,W(um,-.5,0),W(um,-vw,0),zb,zt);blockAB(c,W(um,vw,0),W(um,.5,0),zb,zt);blockAB(c,W(um,-.5,0),W(um,.5,0),zw+ri,zt);
 /* THE POCKETS (2026-11-21): between the building's face and the slab, over each hallway wall, a box open only to the sky
    that a climber caught the wall's top into and could not leave (walktest: climb traps, Endless). Blocks from the wall's
    top to the cornice, along the wall and out to the cube's edge, so no body is ever stood there; the walkway under them
    keeps its height */
 [-1,1].forEach(function(sg){[vd,(vd+.5)/2,.5].forEach(function(v){blockAB(c,W(0,sg*v,0),W(ua,sg*v,0),zw,zm);});});}
P.add({id:'triumph',name:'Triumphal arch',kind:'gate',era:'middle',amt:{early:0,middle:40,late:0,endless:8},
 rooms:function(c){ends(c).forEach(function(E){if(gateOf(c,E)==='triumph')triumph(c,E);});}});

})(typeof LAB_PIECES!=='undefined'?LAB_PIECES:null);
