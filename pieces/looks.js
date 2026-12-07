/* THE PIECES: BUILDING LOOKS: colonnade, pediment, battered base, buttresses, corbel cornice, pergola, lattice balcony, wall stair. Built once a building from P.rooms(c) (a piece's rooms(c) function).
   The rules and the registry are in app/pieces/base.js.

   HOW A BUILDING GETS ITS LOOKS. The first piece asked plans the whole building once (plan, kept on c): the looks the
   recipe gives an amount, in the order of their hash with the building's seed, each finding its places (rooms, walls,
   runs of wall) and taking them (claims: a wall's foot, a wall, a roof's edge, a roof, a room), so no two looks are built
   in one place; at most LOOKS_MOST looks a building, so it never becomes a catalogue. Then each piece builds its own.
   Everything is picked from the building's own place (c.rkey, a wall's key in its own building) and the seed.

   OUTSIDE THE BUILDING. A run has no ground (makeWalker outside:false): nobody stands outside, and a body only gets there
   from a roof. So the looks on the outside (battered base, buttresses, cornice, balcony, wall stair) keep to plain
   outer walls (no doorway, window or cut where a body could reach it), stand only where the cubes beside them are empty
   (two cubes out: never touching a bridge or another building), and what can be stood on is reached from a roof and
   left back to it on foot. Slopes are pitched deliberately: the battered base and the buttresses' fins between 45 and 73
   degrees (neither floor nor wall to the walker, so they open and shut nothing), the pediment's gable at 25 degrees or
   less (walked up, like the hipped roof top). */
(globalThis.LAB_SRC_looks=function(P){if(!P||!P.add)return;/* named so the page can hand its text to its workers (preSpawn in index.html) */
var LOOKS_MOST=3,TAU=6.283185307;

/* ---------------- the building, as the looks see it (kept on c) ---------------- */
/* a look's amount: the recipe's (P.stage writes it), or, in a maze with no recipe (a studio maze, the walk test's
   own mazes), what a test forces (CMS_PIECE_FORCE / P.force) */
function amtOf(c,id){if(c.AR&&c.AR[id]!=null)return +c.AR[id]||0;var F=P.forced();return F&&F.set[id]!=null?+F.set[id]||0:0;}
function fnv(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
/* a wall's key in its own building (core.js screenKey) */
function skey(k,o){if(!o||(!o[0]&&!o[1]))return String(k);var q=String(k).slice(2).split(',').map(Number);return String(k).slice(0,2)+(q[0]-o[0])+','+(q[1]-o[1])+','+q[2];}
function bkey(x0,y0,x1,y1,z){return x0!==x1?'X:'+Math.max(x0,x1)+','+y0+','+z:'Y:'+x0+','+Math.max(y0,y1)+','+z;}
function info(c){if(c.__lk)return c.__lk;var I=c.__lk={},ck=c.ck,occ=c.occ,i;
 I.OPEN=c.v&&c.v.openings&&c.v.openings.length?new Set(c.v.openings):null;
 I.sec=c.sec==null?99:c.sec;
 I.outOK=I.sec>=99&&(!c.v||(c.v.only==null&&!c.v.cutaway));/* the outside looks only in a whole building (no section, no one floor, no cutaway) */
 I.cuts=new Set();((c.model&&c.model.cuts)||[]).forEach(function(q){I.cuts.add(q.x+','+q.y+','+q.z);});
 I.claimed=new Map();c.rooms.forEach(function(r){I.claimed.set(r.id,!!P.claims(c,r));});
 I.cl=function(r){return !!r&&I.claimed.get(r.id);};
 I.flt=function(r){return !!r&&c.FLT&&c.FLT.has(r.id);};
 /* the buildings: rooms joined face to face (bridges apart), each with its lowest floor */
 I.comp=new Map();var cid=0,seen=new Set();
 var D6=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 c.rooms.forEach(function(r0){if(seen.has(r0.id)||r0.type==='bridge'||I.flt(r0))return;var cm={id:++cid,zmin:r0.z},st=[r0];seen.add(r0.id);
  while(st.length){var r=st.pop();cm.zmin=Math.min(cm.zmin,r.z);I.comp.set(r.id,cm);
   for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)for(var d=0;d<6;d++){/* face neighbours: beside on a floor, over and under */
    var q=occ.get(ck(x+D6[d][0],y+D6[d][1],z+D6[d][2]));if(!q||q===r||seen.has(q.id)||q.type==='bridge'||I.flt(q))continue;seen.add(q.id);st.push(q);}}});
 I.roofed=function(r){var R=c.v&&c.v.roofs;if(!R||I.flt(r))return false;if(R===true)return true;return typeof R.has==='function'&&R.has(r.id);};
 I.some=!!(c.v&&c.v.roofs&&c.v.roofs!==true&&typeof c.v.roofs.has==='function');
 I.busy=function(x,y,z){var kk=ck(x,y,z);return c.stair.has(kk)||c.ladders.has(kk)||c.ext.has(kk)||c.HO.has(kk)||I.cuts.has(x+','+y+','+z);};
 /* a wall's state, as core.js stateOf (one side may be no room) */
 I.state=function(key,ra,rb){if(ra===rb||(!ra&&!rb))return null;if(I.OPEN&&I.OPEN.has(key)&&(!ra||!rb))return 'door';if(c.walls[key]!==undefined)return c.walls[key];
  var L=c.doorKeys&&c.doorKeys.get(key);if(L&&ra&&rb&&((L.a===ra.id&&L.b===rb.id)||(L.a===rb.id&&L.b===ra.id)))return(ra.type==='bridge'&&rb.type==='bridge')?'none':'door';
  if(!ra||!rb)return(ra||rb).type==='bridge'?'half':'full';return 'full';};
 /* the wall between two cells as core.js builds it (B): null where none stands at the cells' edge */
 I.wall=function(A,Bc){var ra=occ.get(ck(A[0],A[1],A[2]))||null,rb=occ.get(ck(Bc[0],Bc[1],Bc[2]))||null;if(ra===rb||(!ra&&!rb))return null;if((ra&&ra.z>I.sec)||(rb&&rb.z>I.sec))return null;
  var fA=I.flt(ra),fB=I.flt(rb);if((fA&&(!rb||fB))||(fB&&(!ra||fA)))return null;var hA=!!ra&&c.hall.has(ck(A[0],A[1],A[2])),hB=!!rb&&c.hall.has(ck(Bc[0],Bc[1],Bc[2]));if(hA||hB)return null;
  var st=I.state(bkey(A[0],A[1],Bc[0],Bc[1],A[2]),ra,rb);return st==='none'||st==='half'?null:st;};/* a half wall (a bridge's) carries nothing */
 /* is a plain wall cut through by core.js (a screen, a maze, the sandbox's finish) or built by a wall piece */
 I.orn=function(key){var AR=c.AR,fin=c.model&&c.model.finish?c.model.finish[key]:null;if(fin==='plain')return false;if(fin)return true;var sk=skey(key,c.archO);
  if(AR&&AR.screen&&fnv(sk+'#'+c.seed)%100<AR.screen)return true;if(AR&&AR.maze&&P.hash(sk,'maze',c.seed)%100<AR.maze)return true;
  var L=P.of('wall');for(var j=0;j<L.length;j++){var a=AR&&+AR[L[j].id]||0;if(a&&P.hash(sk,L[j].id,c.seed)%100<a)return true;}return false;};
 /* THE OUTER WALLS: one segment a cube of wall with a room inside and nothing outside, on a cube's edge (a hallway's walls
    stand inside its cube: none). ax 'X' (the plane x = P, along y) or 'Y'; s: +1 when outside is the + side */
 I.seg=new Map();I.segs=[];
 if(I.outOK)c.rooms.forEach(function(r){if(r.type==='bridge'||I.flt(r)||r.z>I.sec)return;for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){if(c.hall.has(ck(x,y,z)))continue;
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=x+d[0],ny=y+d[1];if(occ.has(ck(nx,ny,z)))return;var X=d[0]!==0,s=X?d[0]:d[1],Pl=X?(d[0]>0?x+1:x):(d[1]>0?y+1:y),a=X?y:x,key=bkey(x,y,nx,ny,z),
   g={ax:X?'X':'Y',P:Pl,a:a,z:z,s:s,r:r,key:key,st:I.state(key,r,null)};g.id=sid(g.ax,Pl,a,z,s);g.plain=g.st==='full'&&!I.orn(key);I.seg.set(g.id,g);I.segs.push(g);});}});
 I.zmin=function(r){var q=I.comp.get(r.id);return q?q.zmin:r.z;};
 /* the cells beside a segment: inside and outside (k cubes out), at cube a of its line */
 I.cin=function(g,a,z){return g.ax==='X'?[g.P-(g.s>0?1:0),a,z]:[a,g.P-(g.s>0?1:0),z];};
 I.cout=function(g,a,z,k){var o=g.s>0?g.P+k-1:g.P-k;return g.ax==='X'?[o,a,z]:[a,o,z];};
 I.at=function(q){return occ.get(ck(q[0],q[1],q[2]))||null;};
 /* clear outside: k cubes out (1..K), along a-1..a+1, floors z0..z1: no bridge, no other building (strict: no room at all) */
 /* the void rooms and frames of impossible mode: no room, but core.js draws their frames there */
 I.vd=new Set();((c.model&&c.model.rooms)||[]).filter(function(r){return r.kind==='void';}).concat((c.model&&c.model.frames)||[]).forEach(function(r){for(var z=r.z;z<r.z+r.h;z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)I.vd.add(ck(x,y,z));});
 I.clear=function(g,a0,a1,z0,z1,K,strict){var me=I.comp.get(g.r.id);for(var k=1;k<=K;k++)for(var a=a0-1;a<=a1+1;a++)for(var z=z0;z<=z1;z++){var qc=I.cout(g,a,z,k);if(I.vd.has(ck(qc[0],qc[1],qc[2])))return false;var q=I.at(qc);if(!q)continue;
   if(q.type==='bridge'||strict||I.comp.get(q.id)!==me)return false;}return true;};
 I.pg=function(id){return I.seg.get(id)||null;};
 return I;}
function sid(ax,Pl,a,z,s){return ax+Pl+','+a+','+z+(s>0?'+':'-');}

/* ---------------- drawing on a segment's line: u along it, v out from its middle line, z up ---------------- */
function Wg(g,u,v,z){return g.ax==='X'?[g.P+g.s*v,u,z]:[u,g.P+g.s*v,z];}
function NO(g){return g.ax==='X'?[g.s,0,0]:[0,g.s,0];}
function NU(g){return g.ax==='X'?[0,1,0]:[1,0,0];}
function neg(n){return[-n[0],-n[1],-n[2]];}
function mix(a,ka,b,kb){var x=[a[0]*ka+b[0]*kb,a[1]*ka+b[1]*kb,a[2]*ka+b[2]*kb],l=Math.hypot(x[0],x[1],x[2])||1;return[x[0]/l,x[1]/l,x[2]/l];}
var UP=[0,0,1],DN=[0,0,-1];
/* a solid of constant section along u (from u0 to u1), its section a polygon in (v,z) given counter-clockwise; skip:
   which edges of the section are against something (the wall, a slab): their faces are not drawn. ends: [drawA, drawB] */
function prismU(c,e,g,u0,u1,sec,skip,meta,ends){var n=sec.length,Uv=NU(g),Ov=NO(g),k;
 for(k=0;k<n;k++){if(skip&&skip[k])continue;var A=sec[k],B=sec[(k+1)%n],dv=B[0]-A[0],dz=B[1]-A[1],l=Math.hypot(dv,dz)||1,nv=dz/l,nz=-dv/l;/* outward of a counter-clockwise ring in (v,z) */
  c.F(e,[Wg(g,u0,A[0],A[1]),Wg(g,u1,A[0],A[1]),Wg(g,u1,B[0],B[1]),Wg(g,u0,B[0],B[1])],[Ov[0]*nv+UP[0]*nz,Ov[1]*nv+UP[1]*nz,nz],null,meta);}
 if(!ends||ends[0])c.F(e,sec.map(function(p){return Wg(g,u0,p[0],p[1]);}),neg(Uv),null,meta);
 if(!ends||ends[1])c.F(e,sec.map(function(p){return Wg(g,u1,p[0],p[1]);}),Uv,null,meta);}

/* RUNS: the segments of a set S on one line, floor and side, joined end to end. At each end: 'str' (the wall goes on, the
   run stops at the cube's edge), 'cvx' (the building's outside corner: to the corner post's outer face), 'ccv' (an inside
   corner: to the face of the wall across). mit: the same look turns the corner (a mitre); face: an end face is drawn */
function runsOf(c,I,S){var by=new Map();S.forEach(function(g){var k=g.ax+g.P+','+g.z+(g.s>0?'+':'-');if(!by.has(k))by.set(k,[]);by.get(k).push(g);});var out=[],hT=c.hT;
 by.forEach(function(L){L.sort(function(p,q){return p.a-q.a;});var i=0;while(i<L.length){var j=i;while(j+1<L.length&&L[j+1].a===L[j].a+1)j++;var g=L[i],A=g.a,B=L[j].a+1;
  out.push({g:g,segs:L.slice(i,j+1),A:A,B:B,eA:endOf(c,I,S,g,A,-1),eB:endOf(c,I,S,g,B,1)});i=j+1;}});
 return out;}
function endOf(c,I,S,g,E,dir){var hT=c.hT,ac=dir>0?E:E-1,z=g.z,out=I.at(I.cout(g,ac,z,1)),inn=I.at(I.cin(g,ac,z)),oax=g.ax==='X'?'Y':'X',xi=g.P-(g.s>0?1:0),xo=g.P-(g.s>0?0:1),pid,q;
 if(out){pid=sid(oax,E,xo,z,-dir);q=I.pg(pid);return{t:'ccv',u:E-dir*hT,mit:!!(q&&S.has(q)),face:!(q&&q.st!=='none'),pid:pid};}
 if(inn)return{t:'str',u:E,mit:false,face:true};
 pid=sid(oax,E,xi,z,dir);q=I.pg(pid);var m=!!(q&&S.has(q));return{t:'cvx',u:E+dir*hT,mit:m,face:!m,pid:pid};}
/* the outer line of a run that reaches d out: mitred ends move with it, square ends stay */
function outU(e,d,dir){if(!e.mit)return e.u;return e.t==='cvx'?e.u+dir*d:e.u-dir*d;}

/* a stepped bracket under something at ztop, from the wall's face: steps [[out, height],...] from the bottom up */
function bracket(c,e,g,u,w,ztop,steps,meta){var hT=c.hT,zb=ztop,i;steps.forEach(function(s){zb-=s[1];});var sec=[[hT,zb]],z=zb;
 for(i=0;i<steps.length;i++){sec.push([hT+steps[i][0],z]);z+=steps[i][1];sec.push([hT+steps[i][0],z]);}sec.push([hT,ztop]);
 /* counter-clockwise in (v,z): along the bottom out, up the steps, back along the top, down the wall */
 var skip=sec.map(function(p,k){var q=sec[(k+1)%sec.length];return (Math.abs(p[1]-ztop)<1e-9&&Math.abs(q[1]-ztop)<1e-9)||(Math.abs(p[0]-hT)<1e-9&&Math.abs(q[0]-hT)<1e-9);});/* the top (against what it carries) and the back (against the wall) */
 prismU(c,e,g,u-w/2,u+w/2,sec,skip,meta);}

/* ---------------- the looks ---------------- */
var PLAN={},BUILD={},ORDER=['colonnade','pediment','batter','buttress','cornice','pergola','balcony','wstair'];
function plan(c){if(c.__lp)return c.__lp;var pl=c.__lp={by:{},claim:new Set()},I=info(c),n=0;
 ORDER.filter(function(id){return amtOf(c,id)>0;}).sort(function(a,b){return P.hash('look',a,c.seed)-P.hash('look',b,c.seed);}).forEach(function(id){if(n>=LOOKS_MOST)return;
  var take=new Set(),own=function(k){return pl.claim.has(k)||take.has(k);},got=PLAN[id](c,I,amtOf(c,id),own,take);
  if(got&&got.length){pl.by[id]=got;take.forEach(function(k){pl.claim.add(k);});n++;}});
 return pl;}
function rooms(id){return function(c){var pl=plan(c);(pl.by[id]||[]).forEach(function(it){BUILD[id](c,it);});};}
function bySeed(L,key,id,seed){return L.map(function(q){return{q:q,h:P.hash(key(q),id,seed)};}).sort(function(a,b){return a.h-b.h;});}
function roomOK(c,I,r){return !I.flt(r)&&r.type!=='bridge'&&r.z<=I.sec&&!I.cl(r)&&!c.hall.has(c.ck(r.x,r.y,r.z));}
function inRoom(r,p){return !!p&&p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.d&&p.z>=r.z&&p.z<r.z+r.h;}

/* 1 COLONNADE (Greek, middle). Round columns under a beam a cube in from one long wall of a room three cubes or more
   each way: a stoa inside the room. The columns stand on the cube grid's corners between cubes, as core.js's own columns
   (base, round shaft, capital), so every cube stays passable (a gap of .83 between them); the beam runs from the face of
   one end wall to the other, under the ceiling, its top against the slab's underside. Never in a room core.js already
   gave columns (arch.cols, four by four and up), never by a stair, ladder, pad, hole or cut, nor under a roof crown */
PLAN.colonnade=function(c,I,amt,own,take){var out=[],AR=c.AR,ck=c.ck;
 bySeed(c.rooms.filter(function(r){return roomOK(c,I,r)&&r.h===1&&r.w>=3&&r.d>=3&&!(AR&&AR.cols&&r.w>=4&&r.d>=4)&&!r.shaft;}),function(r){return c.rkey(r);},'colonnade',c.seed).forEach(function(o){
  var r=o.q;if(out.length>=2||o.h%100>=amt||own('in:'+r.id))return;
  var alongX=r.w>r.d||(r.w===r.d&&(o.h>>>8)%2===0),side=(o.h>>>9)%2,z=r.z,k=r.z+r.h,line=alongX?(side?r.y+r.d-1:r.y+1):(side?r.x+r.w-1:r.x+1),n=alongX?r.w:r.d,pts=[],i,ok=true;
  for(i=1;i<n;i++)pts.push(alongX?[r.x+i,line]:[line,r.y+i]);
  /* every cube beside the line: this room's, nothing in it or through its floor or ceiling that the line would cross */
  for(i=0;i<n&&ok;i++)for(var t=-1;t<=0&&ok;t++){var cx=alongX?r.x+i:line+t,cy=alongX?line+t:r.y+i;if(c.occ.get(ck(cx,cy,z))!==r||I.busy(cx,cy,z)||I.busy(cx,cy,k)||c.ladders.has(ck(cx,cy,z-1))||c.CRB.has(ck(cx,cy,k)))ok=false;}
  for(i=0;i<=n*4&&ok;i++){var f=i/(n*4),px=alongX?r.x+f*r.w:line,py=alongX?line:r.y+f*r.d;if(c.crownNear(px,py,k))ok=false;}
  /* both ends under a wall: the two cubes of the end wall beside the line */
  [0,1].forEach(function(e){for(var t=-1;t<=0&&ok;t++){var A=alongX?[e?r.x+r.w-1:r.x,line+t,z]:[line+t,e?r.y+r.d-1:r.y,z],Bc=alongX?[e?r.x+r.w:r.x-1,line+t,z]:[line+t,e?r.y+r.d:r.y-1,z];if(!I.wall(A,Bc))ok=false;}});
  if(!ok)return;take.add('in:'+r.id);out.push({r:r,alongX:alongX,line:line,pts:pts});});
 return out;};
BUILD.colonnade=function(c,q){var r=q.r,z=r.z,top=r.z+r.h-c.T,bb=top-.09,hT=c.hT,e=c.E(r.x,r.y,z,2),meta={r:r.id},L=q.line,bw=.085;
 q.pts.forEach(function(p){c.box(e,p[0]-bw,p[1]-bw,z,p[0]+bw,p[1]+bw,z+.05,meta);c.prism(e,p[0],p[1],.06,28,z+.05,bb-.05,meta,99);
  /* the capital: under the beam, standing out of its sides a little; its top only where the beam does not cover it */
  var cx=q.alongX?.085:.065,cy=q.alongX?.065:.085,x0=p[0]-cx,x1=p[0]+cx,y0=p[1]-cy,y1=p[1]+cy,z0=bb-.05;
  c.F(e,[[x0,y0,z0],[x1,y0,z0],[x1,y0,bb],[x0,y0,bb]],[0,-1,0],null,meta);c.F(e,[[x1,y1,z0],[x0,y1,z0],[x0,y1,bb],[x1,y1,bb]],[0,1,0],null,meta);
  c.F(e,[[x0,y1,z0],[x0,y0,z0],[x0,y0,bb],[x0,y1,bb]],[-1,0,0],null,meta);c.F(e,[[x1,y0,z0],[x1,y1,z0],[x1,y1,bb],[x1,y0,bb]],[1,0,0],null,meta);
  c.F(e,[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],DN,null,meta);
  if(q.alongX){c.F(e,[[x0,y0,bb],[x1,y0,bb],[x1,L-.05,bb],[x0,L-.05,bb]],UP,null,meta);c.F(e,[[x0,L+.05,bb],[x1,L+.05,bb],[x1,y1,bb],[x0,y1,bb]],UP,null,meta);}
  else{c.F(e,[[x0,y0,bb],[L-.05,y0,bb],[L-.05,y1,bb],[x0,y1,bb]],UP,null,meta);c.F(e,[[L+.05,y0,bb],[x1,y0,bb],[x1,y1,bb],[L+.05,y1,bb]],UP,null,meta);}});
 /* the beam: from wall face to wall face, its top against the ceiling and its ends against the walls (neither drawn) */
 if(q.alongX){var a0=r.x+hT,a1=r.x+r.w-hT;c.F(e,[[a0,L-.05,bb],[a1,L-.05,bb],[a1,L-.05,top],[a0,L-.05,top]],[0,-1,0],null,meta);c.F(e,[[a1,L+.05,bb],[a0,L+.05,bb],[a0,L+.05,top],[a1,L+.05,top]],[0,1,0],null,meta);
  c.F(e,[[a0,L-.05,bb],[a1,L-.05,bb],[a1,L+.05,bb],[a0,L+.05,bb]],DN,null,meta);}
 else{var b0=r.y+hT,b1=r.y+r.d-hT;c.F(e,[[L-.05,b1,bb],[L-.05,b0,bb],[L-.05,b0,top],[L-.05,b1,top]],[-1,0,0],null,meta);c.F(e,[[L+.05,b0,bb],[L+.05,b1,bb],[L+.05,b1,top],[L+.05,b0,top]],[1,0,0],null,meta);
  c.F(e,[[L-.05,b0,bb],[L+.05,b0,bb],[L+.05,b1,bb],[L-.05,b1,bb]],DN,null,meta);}};

/* the roof of a room: roofed, nothing on it, nothing through it, no crown, and none of core.js's roof tops or cuts on it
   (their picks are read from the same hashes, so a roof one of them might take is left alone) */
function roofFree(c,I,r){var AR=c.AR,o=c.archO||[0,0],k=r.z+r.h,x,y,ck=c.ck;if(!I.roofed(r)||r.spire)return false;
 if(AR&&AR.rtop&&fnv('T:'+(r.x-o[0])+','+(r.y-o[1])+','+r.z+'#'+c.seed)%100<AR.rtop)return false;
 if(AR&&AR.rcut&&fnv('R:'+(r.x-o[0])+','+(r.y-o[1])+','+r.z+'#'+c.seed)%100<AR.rcut)return false;
 if(!r.nosky&&(r.sky||(AR&&AR.sky&&r.w>=3&&r.d>=3)))return false;/* a skylight */
 for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++){if(c.occ.has(ck(x,y,k))||c.hall.has(ck(x,y,k-1))||c.CRB.has(ck(x,y,k))||I.busy(x,y,k)||c.stair.has(ck(x,y,k-1))||c.ladders.has(ck(x,y,k-1))||c.ext.has(ck(x,y,k-1)))return false;}
 return true;}

/* 2 PEDIMENT (Greek, middle). A gable over a room's flat roof: two slopes to a ridge along its long way and a triangle at
   each end, a round cut through each triangle and on through the gable (a window to throw the sphere through: its inside
   is decoration, det). It stands on the roof as core.js's roof tops do, a lip of .2 left flat all round. The slopes are
   pitched 25 degrees at most and the ridge stands .5 over the roof at most: walked up like the hipped top, and never so
   tall that a roof mark could be put inside it (roofLayer asks for headroom over a cube's middle). Rooms two cubes or
   more each way */
PLAN.pediment=function(c,I,amt,own,take){var out=[];
 bySeed(c.rooms.filter(function(r){return roomOK(c,I,r)&&Math.min(r.w,r.d)>=2&&roofFree(c,I,r);}),function(r){return c.rkey(r);},'pediment',c.seed).forEach(function(o){var r=o.q;
  if(out.length>=2||o.h%100>=amt||own('roof:'+r.id))return;var g=gable(r);if(!g)return;take.add('roof:'+r.id);out.push({r:r,g:g});});
 return out;};
function gable(r){var Lp=.2,x0=r.x+Lp,x1=r.x+r.w-Lp,y0=r.y+Lp,y1=r.y+r.d-Lp,alongX=x1-x0>=y1-y0,hd=(alongX?y1-y0:x1-x0)/2,h=Math.min(hd*Math.tan(25*Math.PI/180),.5),sl=Math.hypot(hd,h),rc;
 for(rc=.1;rc>=.05;rc-=.01){var zc=rc+.07;if((h-zc)*hd/sl>=rc+.03)break;}if(rc<.05)return null;
 return{x0:x0,x1:x1,y0:y0,y1:y1,alongX:alongX,hd:hd,h:h,rc:rc,zc:rc+.07};}
BUILD.pediment=function(c,q){var r=q.r,g=q.g,k=r.z+r.h,e=c.E(r.x,r.y,k,1),meta={r:r.id},AX=g.alongX,
  Q=function(u,w,z){return AX?[u,w,z]:[w,u,z];},u0=AX?g.x0:g.y0,u1=AX?g.x1:g.y1,w0=AX?g.y0:g.x0,w1=AX?g.y1:g.x1,wm=(w0+w1)/2,zt=k+g.h,l=Math.hypot(g.hd,g.h),
  nW=function(sg){var a=AX?[0,sg*g.h/l,0]:[sg*g.h/l,0,0];a[2]=g.hd/l;return a;},nU=AX?[1,0,0]:[0,1,0],hole=[],i,N=40;
 c.F(e,[Q(u0,w0,k),Q(u1,w0,k),Q(u1,wm,zt),Q(u0,wm,zt)],nW(-1),null,meta);
 c.F(e,[Q(u1,w1,k),Q(u0,w1,k),Q(u0,wm,zt),Q(u1,wm,zt)],nW(1),null,meta);
 for(i=0;i<N;i++){var t=TAU*i/N;hole.push([wm+Math.cos(t)*g.rc,k+g.zc+Math.sin(t)*g.rc]);}
 c.F(e,[Q(u0,w0,k),Q(u0,w1,k),Q(u0,wm,zt)],neg(nU),null,meta,null,[hole.map(function(p){return Q(u0,p[0],p[1]);})]);
 c.F(e,[Q(u1,w0,k),Q(u1,w1,k),Q(u1,wm,zt)],nU,null,meta,null,[hole.map(function(p){return Q(u1,p[0],p[1]);})]);
 /* the round cut, through the gable end to end: one smooth surface, decoration */
 var cm={r:r.id,det:1,sg:c.sg()};for(i=0;i<N;i++){var A=hole[i],B=hole[(i+1)%N],tm=TAU*(i+.5)/N,nn=AX?[0,-Math.cos(tm),-Math.sin(tm)]:[-Math.cos(tm),0,-Math.sin(tm)];
  c.F(e,[Q(u0,A[0],A[1]),Q(u0,B[0],B[1]),Q(u1,B[0],B[1]),Q(u1,A[0],A[1])],nn,null,cm,[0,0,0,0]);}
 /* its underside lies on the roof's top (one piece to a place): not drawn */};

/* 3 BATTERED BASE (early). The foot of the building leans out: a sloped plinth along the outside of the ground floor's
   outer walls, .22 high and .13 out at its foot (60 degrees: a slide, neither floor nor wall to the walker, so it changes
   no way in or out), mitred round the building's corners, stopping at a doorway's cube. Its top meets the wall's face
   under a window's sill (.27 up). Never under a cut wall, by a bridge or another building */
var BAT={h:.22,d:.22/Math.tan(60*Math.PI/180)};
function reliefOn(){try{return typeof CMS!=='undefined'&&CMS&&CMS.relief&&!!CMS.relief();}catch(_){return false;}}
function footSegs(c,I,ok){return I.segs.filter(function(g){return g.z===I.zmin(g.r)&&!I.cl(g.r)&&ok(g)&&!I.at(I.cout(g,g.a,g.z+1,1))&&I.clear(g,g.a,g.a,g.z,g.z+1,2,false);});}
PLAN.batter=function(c,I,amt,own,take){if(!I.outOK||reliefOn()||own('foot*')||P.hash('bld','batter',c.seed)%100>=amt)return[];
 var S=new Set(footSegs(c,I,function(g){return(g.plain||g.st==='window')&&!own('foot:'+g.id);}));if(!S.size)return[];
 S.forEach(function(g){take.add('foot:'+g.id);});take.add('foot*');return runsOf(c,I,S);};
BUILD.batter=function(c,R){var g=R.g,hT=c.hT,h=BAT.h,d=BAT.d,z0=g.z,meta={r:g.r.id},cq=I0(c).cout(g,R.A,z0,1),e=c.E(cq[0],cq[1],z0,1),
  ai=R.eA.u,bi=R.eB.u,ao=outU(R.eA,d,-1),bo=outU(R.eB,d,1),Ov=NO(g),Uv=NU(g),zt=z0+h;
 c.F(e,[Wg(g,ai,hT,zt),Wg(g,bi,hT,zt),Wg(g,bo,hT+d,z0),Wg(g,ao,hT+d,z0)],mix(Ov,h,UP,d),null,meta);
 c.F(e,[Wg(g,ai,hT,z0),Wg(g,bi,hT,z0),Wg(g,bo,hT+d,z0),Wg(g,ao,hT+d,z0)],DN,null,meta,[0,0,0,0]);
 if(R.eA.face)c.F(e,[Wg(g,ai,hT,z0),Wg(g,ai,hT+d,z0),Wg(g,ai,hT,zt)],neg(Uv),null,meta);
 if(R.eB.face)c.F(e,[Wg(g,bi,hT,z0),Wg(g,bi,hT+d,z0),Wg(g,bi,hT,zt)],Uv,null,meta);};
function I0(c){return info(c);}

/* 4 BUTTRESSES (early). Fins standing out from the long outer walls of the ground floor (runs of three cubes and more of
   plain wall), on the cube grid's lines between cubes, every cube or every second: .12 thick, .28 out at the foot, their
   backs sloping (58 degrees: a slide to the walker) up to the wall at .65, under any cornice or eaves. Each is one
   solid; between plain walls only (never in front of a doorway or a window) */
var BUT={t:.12,D:.28,h1:.2,h2:.65};
PLAN.buttress=function(c,I,amt,own,take){if(!I.outOK||own('foot*')||P.hash('bld','buttress',c.seed)%100>=amt)return[];
 var S=new Set(footSegs(c,I,function(g){return g.plain&&!own('foot:'+g.id);})),every=1+(P.hash('bld','buttress2',c.seed)%2),out=[];
 runsOf(c,I,S).forEach(function(R){if(R.B-R.A<3)return;for(var u=R.A+1;u<R.B;u++){if(((u%every)+every)%every)continue;out.push({g:R.g,u:u});take.add('foot:'+R.segs[u-R.A-1].id);take.add('foot:'+R.segs[u-R.A].id);}});
 if(out.length)take.add('foot*');return out;};
BUILD.buttress=function(c,q){var g=q.g,hT=c.hT,z0=g.z,B=BUT,cq=I0(c).cout(g,q.u,z0,1),e=c.E(cq[0],cq[1],z0,1),meta={r:g.r.id};
 /* the section in (v,z), counter-clockwise: foot out, up the face, the sloping back to the wall, down the wall (not drawn) */
 prismU(c,e,g,q.u-B.t/2,q.u+B.t/2,[[hT,z0],[hT+B.D,z0],[hT+B.D,z0+B.h1],[hT,z0+B.h2]],[false,false,false,true],meta);};

/* 5 CORBEL CORNICE (Greek, middle). The roof's edge carried out past the outer walls on a row of stepped brackets, .3
   apart, over plain wall only (not over a doorway or a window). Where the recipe has eaves (arch.eaves), the roof already
   reaches .4 out: the brackets go under the eaves, their tops against its underside (nothing doubled). Without eaves, a
   band .045 deep and .16 out runs under the roof's edge (its top a ledge .1 under the roof, caught and stood on, a step
   back up), mitred round corners, and the brackets carry it. Above every doorway's and window's head */
PLAN.cornice=function(c,I,amt,own,take){if(!I.outOK||P.hash('bld','cornice',c.seed)%100>=amt)return[];var EV=!!(c.AR&&c.AR.eaves),out=[];
 var S=new Set(I.segs.filter(function(g){var k=g.z+1,ins=I.cin(g,g.a,k);if(I.at(ins)||g.r.z+g.r.h!==k||!I.roofed(g.r)||I.cl(g.r)||own('edge:'+g.id))return false;
  if(g.st!=='full'&&g.st!=='window'&&g.st!=='door'&&g.st!=='slot')return false;if(c.CRB.has(c.ck(ins[0],ins[1],k)))return false;
  if(I.at(I.cout(g,g.a,k,1)))return false;/* no eaves where something stands beside the roof */
  return I.clear(g,g.a,g.a,g.z,k,2,false);}));
 if(!S.size)return[];S.forEach(function(g){take.add('edge:'+g.id);});
 runsOf(c,I,S).forEach(function(R){out.push({R:R,ev:EV});});return out;};
BUILD.cornice=function(c,q){var R=q.R,g=R.g,hT=c.hT,k=g.z+1,zt=k-c.T,cq=I0(c).cout(g,R.A,g.z,1),e=c.E(cq[0],cq[1],g.z,1),meta={r:g.r.id},Ov=NO(g),Uv=NU(g),steps,zb;
 if(q.ev){zb=zt;steps=[[.15,.07],[.3,.07]];}
 else{var d=.16,zb0=zt-.045,ai=R.eA.u,bi=R.eB.u,ao=outU(R.eA,d,-1),bo=outU(R.eB,d,1);zb=zb0;steps=[[.07,.05],[.13,.05]];
  c.F(e,[Wg(g,ai,hT,zt),Wg(g,bi,hT,zt),Wg(g,bo,hT+d,zt),Wg(g,ao,hT+d,zt)],UP,null,meta,[1,R.eB.mit?0:1,1,R.eA.mit?0:1]);
  c.F(e,[Wg(g,ai,hT,zb0),Wg(g,bi,hT,zb0),Wg(g,bo,hT+d,zb0),Wg(g,ao,hT+d,zb0)],DN,null,meta,[1,R.eB.mit?0:1,1,R.eA.mit?0:1]);
  c.F(e,[Wg(g,ao,hT+d,zb0),Wg(g,bo,hT+d,zb0),Wg(g,bo,hT+d,zt),Wg(g,ao,hT+d,zt)],Ov,null,meta);
  if(!R.eA.mit&&R.eA.face)c.F(e,[Wg(g,ai,hT,zb0),Wg(g,ai,hT+d,zb0),Wg(g,ai,hT+d,zt),Wg(g,ai,hT,zt)],neg(Uv),null,meta);
  if(!R.eB.mit&&R.eB.face)c.F(e,[Wg(g,bi,hT,zb0),Wg(g,bi,hT+d,zb0),Wg(g,bi,hT+d,zt),Wg(g,bi,hT,zt)],Uv,null,meta);}
 /* the brackets: over plain wall only, .3 apart, clear of the run's ends and of the cube's edges */
 R.segs.forEach(function(s){if(!s.plain)return;for(var u=s.a+.2;u<s.a+.85;u+=.3){if(u<R.eA.u+.2||u>R.eB.u-.2)continue;bracket(c,e,g,u,.09,zb,steps,meta);}});};

/* 6 PERGOLA (early). Over a room a run leaves open to the sky (not in the run's roofs: an open court), beams along its
   long way on the cube grid's lines, from wall face to wall face just under the walls' tops (their tops level with the
   walls', so they are walked on with the wall tops when climbing), round posts under them every second corner, and thin
   rafters across (.33 apart, decoration) on the beams. Open to the sky in strips. Never over the room the run starts or
   ends in, a lift, a pad or anything going up, and never over a room with no wall to rest a beam or rafter on */
PLAN.pergola=function(c,I,amt,own,take){var out=[],ck=c.ck,m=c.model||{},goals=[];if(!I.some)return[];
 if(m.start)goals.push(m.start);if(m.goal)goals.push(m.goal);if(m.infinity&&m.infinity.goals)m.infinity.goals.forEach(function(q){if(q)goals.push(q);});
 bySeed(c.rooms.filter(function(r){if(!roomOK(c,I,r)||r.h!==1||I.roofed(r)||r.shaft||r.wst||r.sst||r.w*r.d<2)return false;var k=r.z+1,x,y;
   if(c.AR&&c.AR.cols&&r.w>=4&&r.d>=4)return false;/* core.js's columns stand there, their capitals where the beams would run */
   if(goals.some(function(p){return inRoom(r,p);}))return false;
   for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++)if(c.occ.has(ck(x,y,k))||c.CRB.has(ck(x,y,k))||c.stair.has(ck(x,y,r.z))||c.ladders.has(ck(x,y,r.z)))return false;return true;}),
  function(r){return c.rkey(r);},'pergola',c.seed).forEach(function(o){var r=o.q;if(out.length>=3||o.h%100>=amt||own('roof:'+r.id))return;var p=pergolaOf(c,I,r);if(p){take.add('roof:'+r.id);out.push(p);}});
 return out;};
function pergolaOf(c,I,r){var alongX=r.w>=r.d,n=alongX?r.w:r.d,m=alongX?r.d:r.w,z=r.z,ck=c.ck,beams=[],posts=[],rafters=[],j,i;
 var cell=function(i,j){return alongX?[r.x+i,r.y+j,z]:[r.x+j,r.y+i,z];},beside=function(i,j,di,dj){var a=cell(i,j);return alongX?[a[0]+di,a[1]+dj,z]:[a[0]+dj,a[1]+di,z];};
 for(j=1;j<m;j++){var ok=true;[[0,-1],[n-1,1]].forEach(function(q){for(var t=-1;t<=0;t++)if(!I.wall(cell(q[0],j+t),beside(q[0],j+t,q[1],0)))ok=false;});if(!ok)continue;beams.push(j);
  for(i=2;i<n;i+=2){var good=true;for(var t1=-1;t1<=0;t1++)for(var t2=-1;t2<=0;t2++){var q=cell(i+t1,j+t2);if(c.occ.get(ck(q[0],q[1],z))!==r||I.busy(q[0],q[1],z)||c.ladders.has(ck(q[0],q[1],z-1)))good=false;}if(good)posts.push([i,j]);}}
 for(i=0;i<n;i++){var w0=I.wall(cell(i,0),beside(i,0,0,-1)),w1=I.wall(cell(i,m-1),beside(i,m-1,0,1));if(!w0||!w1)continue;rafters.push(i);}
 if(!beams.length&&!rafters.length)return null;return{r:r,alongX:alongX,n:n,m:m,beams:beams,posts:posts,rafters:rafters};}
BUILD.pergola=function(c,q){var r=q.r,hT=c.hT,z=r.z,k=z+1,zt=k-c.T,zb=zt-.09,e=c.E(r.x,r.y,z,2),meta={r:r.id},dm={r:r.id,det:1},AX=q.alongX,ck=c.ck,I=I0(c),
  Q=function(u,w,zz){return AX?[r.x+u,r.y+w,zz]:[r.x+w,r.y+u,zz];},nu=AX?[1,0,0]:[0,1,0],nw=AX?[0,1,0]:[1,0,0];
 /* a box in (u along, w across) from this room's corner, faces left out where it meets something */
 function bx(u0,u1,w0,w1,z0,z1,mt,skip){skip=skip||{};
  if(!skip.top)c.F(e,[Q(u0,w0,z1),Q(u1,w0,z1),Q(u1,w1,z1),Q(u0,w1,z1)],UP,null,mt);if(!skip.bot)c.F(e,[Q(u0,w0,z0),Q(u1,w0,z0),Q(u1,w1,z0),Q(u0,w1,z0)],DN,null,mt);
  c.F(e,[Q(u0,w0,z0),Q(u1,w0,z0),Q(u1,w0,z1),Q(u0,w0,z1)],neg(nw),null,mt);c.F(e,[Q(u0,w1,z0),Q(u1,w1,z0),Q(u1,w1,z1),Q(u0,w1,z1)],nw,null,mt);
  if(!skip.u0)c.F(e,[Q(u0,w0,z0),Q(u0,w1,z0),Q(u0,w1,z1),Q(u0,w0,z1)],neg(nu),null,mt);if(!skip.u1)c.F(e,[Q(u1,w0,z0),Q(u1,w1,z0),Q(u1,w1,z1),Q(u1,w0,z1)],nu,null,mt);}
 q.beams.forEach(function(j){bx(hT,q.n-hT,j-.05,j+.05,zb,zt,meta,{u0:1,u1:1});});
 q.posts.forEach(function(p){var at=Q(p[0],p[1],0);c.box(e,at[0]-.065,at[1]-.065,z,at[0]+.065,at[1]+.065,z+.04,meta);c.prism(e,at[0],at[1],.045,24,z+.04,zb,meta,99);});
 /* rafters on the beams, three a cube (.33 apart), their ends at the walls' faces: decoration */
 q.rafters.forEach(function(i){[1/6,.5,5/6].forEach(function(f){var u=i+f;bx(u-.025,u+.025,hT,q.m-hT,zt,zt+.04,dm);});});};

/* 7 LATTICE BALCONY (late). A closed bay standing out .36 from an upper floor's plain outer wall on two stepped
   brackets: a floor, a top and three sides cut through as a lattice of small square openings (narrower than a body, so
   shut to it without a block), its inside closed. Its top (.26 under the roof's top) is a ledge you step down to from
   the roof and back up, out of reach of every doorway and window (the walls beside it and over it are plain). Under
   eaves it stands below them, no room to stand on it */
PLAN.balcony=function(c,I,amt,own,take){var out=[];if(!I.outOK)return[];
 var C=I.segs.filter(function(g){if(!g.plain||g.z<I.zmin(g.r)+1||I.cl(g.r)||g.r.z>I.sec)return false;var z=g.z,i;
  for(i=-1;i<=1;i++){var nb=I.pg(sid(g.ax,g.P,g.a+i,z,g.s));if(!nb||!nb.plain)return false;/* mid-wall, plain beside it */
   var up=I.cin(g,g.a+i,z+1);if(I.at(up)){var u2=I.pg(sid(g.ax,g.P,g.a+i,z+1,g.s));if(!u2||!u2.plain)return false;}}
  return I.clear(g,g.a,g.a,z-1,z+1,2,true);});
 bySeed(C,function(g){return skey(g.key,c.archO)+(g.s>0?'+':'-');},'balcony',c.seed).forEach(function(o){var g=o.q;if(out.length>=2||o.h%100>=amt)return;
  var ks=[];for(var i=-1;i<=1;i++){ks.push('wall:'+sid(g.ax,g.P,g.a+i,g.z,g.s),'edge:'+sid(g.ax,g.P,g.a+i,g.z,g.s),'wall:'+sid(g.ax,g.P,g.a+i,g.z+1,g.s));}
  if(ks.some(own))return;ks.forEach(function(k){take.add(k);});out.push({g:g});});
 return out;};
BUILD.balcony=function(c,q){var g=q.g,hT=c.hT,z=g.z,a=g.a,cq=I0(c).cout(g,a,z,1),e=c.E(cq[0],cq[1],z,2),meta={r:g.r.id},dm={r:g.r.id,det:1},Ov=NO(g),Uv=NU(g),
  ua=a+.2,ub=a+.8,D=.36,tw=.04,vo=hT+D,vi=vo-tw,zf=z+.06,zt=z+.74,zc0=zf+.06,zc1=zt-tw,ia=ua+tw,ib=ub-tw,i,j;
 /* the openings: squares .05 a side at a pitch of .1, in the front (u,z) and the sides (v,z) */
 function grid(lo,hi,n){var out=[],p=.1,s=.05,w=(n-1)*p+s,st=(lo+hi)/2-w/2;for(var k=0;k<n;k++)out.push([st+k*p,st+k*p+s]);return out;}
 var zs=grid(zc0+.03,zc1-.03,5),fu=grid(ia,ib,4),sv=grid(hT+.04,vi-.02,2),fh=[],sh=[];
 zs.forEach(function(zz){fu.forEach(function(uu){fh.push([uu[0],uu[1],zz[0],zz[1]]);});sv.forEach(function(vv){sh.push([vv[0],vv[1],zz[0],zz[1]]);});});
 var Hf=function(v){return fh.map(function(h){return[Wg(g,h[0],v,h[2]),Wg(g,h[1],v,h[2]),Wg(g,h[1],v,h[3]),Wg(g,h[0],v,h[3])];});},
  Hs=function(u){return sh.map(function(h){return[Wg(g,u,h[0],h[2]),Wg(g,u,h[1],h[2]),Wg(g,u,h[1],h[3]),Wg(g,u,h[0],h[3])];});};
 /* the shell: outside and in */
 c.F(e,[Wg(g,ua,vo,zf),Wg(g,ub,vo,zf),Wg(g,ub,vo,zt),Wg(g,ua,vo,zt)],Ov,null,meta,null,Hf(vo));
 c.F(e,[Wg(g,ia,vi,zc0),Wg(g,ib,vi,zc0),Wg(g,ib,vi,zc1),Wg(g,ia,vi,zc1)],neg(Ov),null,meta,[0,0,0,0],Hf(vi));
 c.F(e,[Wg(g,ua,hT,zf),Wg(g,ua,vo,zf),Wg(g,ua,vo,zt),Wg(g,ua,hT,zt)],neg(Uv),null,meta,null,Hs(ua));
 c.F(e,[Wg(g,ub,hT,zf),Wg(g,ub,vo,zf),Wg(g,ub,vo,zt),Wg(g,ub,hT,zt)],Uv,null,meta,null,Hs(ub));
 c.F(e,[Wg(g,ia,hT,zc0),Wg(g,ia,vi,zc0),Wg(g,ia,vi,zc1),Wg(g,ia,hT,zc1)],Uv,null,meta,[0,0,0,0],Hs(ia));
 c.F(e,[Wg(g,ib,hT,zc0),Wg(g,ib,vi,zc0),Wg(g,ib,vi,zc1),Wg(g,ib,hT,zc1)],neg(Uv),null,meta,[0,0,0,0],Hs(ib));
 c.F(e,[Wg(g,ua,hT,zt),Wg(g,ub,hT,zt),Wg(g,ub,vo,zt),Wg(g,ua,vo,zt)],UP,null,meta);
 c.F(e,[Wg(g,ua,hT,zf),Wg(g,ub,hT,zf),Wg(g,ub,vo,zf),Wg(g,ua,vo,zf)],DN,null,meta);
 c.F(e,[Wg(g,ia,hT,zc0),Wg(g,ib,hT,zc0),Wg(g,ib,vi,zc0),Wg(g,ia,vi,zc0)],UP,null,meta,[0,0,0,0]);
 c.F(e,[Wg(g,ia,hT,zc1),Wg(g,ib,hT,zc1),Wg(g,ib,vi,zc1),Wg(g,ia,vi,zc1)],DN,null,meta,[0,0,0,0]);
 /* the openings' insides, through the shell (decoration) */
 fh.forEach(function(h){var u0=h[0],u1=h[1],z0=h[2],z1=h[3];c.F(e,[Wg(g,u0,vi,z0),Wg(g,u1,vi,z0),Wg(g,u1,vo,z0),Wg(g,u0,vo,z0)],UP,null,dm,[0,0,0,0]);c.F(e,[Wg(g,u0,vi,z1),Wg(g,u1,vi,z1),Wg(g,u1,vo,z1),Wg(g,u0,vo,z1)],DN,null,dm,[0,0,0,0]);
  c.F(e,[Wg(g,u0,vi,z0),Wg(g,u0,vo,z0),Wg(g,u0,vo,z1),Wg(g,u0,vi,z1)],Uv,null,dm,[0,0,0,0]);c.F(e,[Wg(g,u1,vi,z0),Wg(g,u1,vo,z0),Wg(g,u1,vo,z1),Wg(g,u1,vi,z1)],neg(Uv),null,dm,[0,0,0,0]);});
 [[ua,ia,1],[ib,ub,-1]].forEach(function(sd){sh.forEach(function(h){var v0=h[0],v1=h[1],z0=h[2],z1=h[3],u0=sd[0],u1=sd[1];c.F(e,[Wg(g,u0,v0,z0),Wg(g,u1,v0,z0),Wg(g,u1,v1,z0),Wg(g,u0,v1,z0)],UP,null,dm,[0,0,0,0]);c.F(e,[Wg(g,u0,v0,z1),Wg(g,u1,v0,z1),Wg(g,u1,v1,z1),Wg(g,u0,v1,z1)],DN,null,dm,[0,0,0,0]);
  c.F(e,[Wg(g,u0,v0,z0),Wg(g,u1,v0,z0),Wg(g,u1,v0,z1),Wg(g,u0,v0,z1)],Ov,null,dm,[0,0,0,0]);c.F(e,[Wg(g,u0,v1,z0),Wg(g,u1,v1,z0),Wg(g,u1,v1,z1),Wg(g,u0,v1,z1)],neg(Ov),null,dm,[0,0,0,0]);});});
 /* two brackets under it */
 [a+.32,a+.68].forEach(function(u){bracket(c,e,g,u,.07,zf,[[.12,.08],[.26,.08]],meta);});};

/* 8 WALL STAIR (Greek, middle). An open stair up the outside of a plain wall from the foot of the building to its roof,
   as on Greek island houses: one solid with the wall, steps .25 up and .25 long (four to a storey, a storey to a cube of
   wall), its top step level with the roof it lands on. Only where the roof has no eaves (the top would run under them),
   the walls it climbs and the walls beside it are plain on every floor (no doorway, window or cut), the roof is roofed
   and free (no crown, room or opening on its edge), and nothing stands within two cubes of it. Reached from the roof and
   walked back up to it: a way down the outside to look, never a way in */
PLAN.wstair=function(c,I,amt,own,take){if(!I.outOK||(c.AR&&c.AR.eaves)||!(c.v&&c.v.roofs)||P.hash('bld','wstair',c.seed)%100>=amt)return[];var ck=c.ck,cand=[];
 function col(g0,a){var z,H=0;for(z=g0.z;z<g0.z+4;z++){var s=I.pg(sid(g0.ax,g0.P,a,z,g0.s));if(!s||!s.plain||I.cl(s.r))return 0;var up=I.cin(g0,a,z+1);
   if(I.at(up))continue;if(s.r.z+s.r.h!==z+1||!I.roofed(s.r)||c.CRB.has(ck(up[0],up[1],z+1))||I.busy(up[0],up[1],z+1)||!roofFree0(c,I,s.r))return 0;H=z+1-g0.z;break;}return H;}
 function side(g0,a,H){for(var z=g0.z;z<g0.z+H;z++){var s=I.pg(sid(g0.ax,g0.P,a,z,g0.s));if(s&&!s.plain)return false;if(!s&&I.at(I.cin(g0,a,z))&&!I.at(I.cout(g0,a,z,1)))return false;}return true;}
 I.segs.forEach(function(g){if(g.z!==I.zmin(g.r)||!g.plain)return;var H=col(g,g.a);if(H<1||H>3)return;
  for(var a=g.a;a<g.a+H;a++)if(col(g,a)!==H)return;if(!side(g,g.a-1,H)||!side(g,g.a+H,H))return;if(!I.clear(g,g.a,g.a+H-1,g.z-1,g.z+H+1,2,true))return;
  var ks=[];for(a=g.a-1;a<=g.a+H;a++)for(var z=g.z;z<g.z+H;z++)ks.push('foot:'+sid(g.ax,g.P,a,z,g.s),'wall:'+sid(g.ax,g.P,a,z,g.s),'edge:'+sid(g.ax,g.P,a,z,g.s));
  for(a=g.a;a<g.a+H;a++){var tr=I.at(I.cin(g,a,g.z+H-1));if(tr)ks.push('roof:'+tr.id);}
  cand.push({g:g,H:H,ks:ks,h:P.hash(skey(g.key,c.archO)+(g.s>0?'+':'-'),'wstair',c.seed)});});
 cand.sort(function(p,q){return p.h-q.h;});
 for(var i=0;i<cand.length;i++){var q=cand[i];if(q.ks.some(own)||own('foot*'))continue;q.ks.forEach(function(k){take.add(k);});return[{g:q.g,H:q.H,dir:(q.h>>>8)%2?1:-1}];}
 return[];};
/* the roof a stair lands on: as roofFree, less the size rule (any room) */
function roofFree0(c,I,r){return roofFree(c,I,r)||(I.roofed(r)&&!r.spire&&!(r.sky&&!r.nosky)&&(function(){var k=r.z+r.h;for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)if(c.occ.has(c.ck(x,y,k))||c.CRB.has(c.ck(x,y,k)))return false;return true;})());}
BUILD.wstair=function(c,q){var g=q.g,hT=c.hT,z0=g.z,H=q.H,N=4*H,rs=H/N,gs=H/N,wd=.32,u0=g.a,u1=g.a+H,cq=I0(c).cout(g,g.a,z0,1),e=c.E(cq[0],cq[1],z0,1),meta={r:g.r.id},Ov=NO(g),Uv=NU(g),i,prof=[];
 /* step i: its tread from ua to ub at z0+(i+1)*rs; the stair rises toward +u (dir 1) or -u */
 for(i=0;i<N;i++){var ua=q.dir>0?u0+i*gs:u1-(i+1)*gs,ub=ua+gs,zt=z0+(i+1)*rs,zr=z0+i*rs;
  c.F(e,[Wg(g,ua,hT,zt),Wg(g,ub,hT,zt),Wg(g,ub,hT+wd,zt),Wg(g,ua,hT+wd,zt)],UP,null,meta);
  var ur=q.dir>0?ua:ub;c.F(e,[Wg(g,ur,hT,zr),Wg(g,ur,hT+wd,zr),Wg(g,ur,hT+wd,zt),Wg(g,ur,hT,zt)],q.dir>0?neg(Uv):Uv,null,meta);}
 /* the outer side: the stair's profile, one face */
 if(q.dir>0){prof.push([u0,z0]);for(i=0;i<N;i++){prof.push([u0+i*gs,z0+(i+1)*rs]);prof.push([u0+(i+1)*gs,z0+(i+1)*rs]);}prof.push([u1,z0]);}
 else{prof.push([u1,z0]);for(i=0;i<N;i++){prof.push([u1-i*gs,z0+(i+1)*rs]);prof.push([u1-(i+1)*gs,z0+(i+1)*rs]);}prof.push([u0,z0]);}
 c.F(e,prof.map(function(p){return Wg(g,p[0],hT+wd,p[1]);}),Ov,null,meta);
 /* the high end, from the foot to the top, and the underside; its back is against the wall (not drawn) */
 var uh=q.dir>0?u1:u0;c.F(e,[Wg(g,uh,hT,z0),Wg(g,uh,hT+wd,z0),Wg(g,uh,hT+wd,z0+H),Wg(g,uh,hT,z0+H)],q.dir>0?Uv:neg(Uv),null,meta);
 c.F(e,[Wg(g,u0,hT,z0),Wg(g,u1,hT,z0),Wg(g,u1,hT+wd,z0),Wg(g,u0,hT+wd,z0)],DN,null,meta,[0,0,0,0]);};

/* ---------------- the registry ---------------- */
var DEF={
 colonnade:{name:'Colonnade',era:'middle',amt:{early:0,middle:30,late:0,endless:6}},
 pediment:{name:'Pediment',era:'middle',amt:{early:0,middle:30,late:0,endless:5}},
 batter:{name:'Battered base',era:'early',amt:{early:30,middle:0,late:0,endless:6}},
 buttress:{name:'Buttresses',era:'early',amt:{early:30,middle:0,late:0,endless:6}},
 cornice:{name:'Corbel cornice',era:'middle',amt:{early:0,middle:35,late:0,endless:6}},
 pergola:{name:'Pergola',era:'early',amt:{early:30,middle:0,late:0,endless:6}},
 balcony:{name:'Lattice balcony',era:'late',amt:{early:0,middle:0,late:30,endless:5}},
 wstair:{name:'Wall stair',era:'middle',amt:{early:0,middle:30,late:0,endless:5}}};
ORDER.forEach(function(id){var d=DEF[id];P.add({id:id,name:d.name,kind:'look',era:d.era,amt:d.amt,rooms:rooms(id)});});
P.looks={plan:plan,info:info};/* for tests: what a building's looks were given (plan(c).by) */

})(typeof LAB_PIECES!=='undefined'?LAB_PIECES:null);
