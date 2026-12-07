/* THE PIECES (2026-11-20, owner: "lets build all of these. update sandbox and generator, lets make sure our collisions
   aren't an issue"; the 37 kept from concepts/LABRYNTH_architecture.html). Architecture kept out of core.js, in files of
   its own: this one (the registry and the helpers every piece shares) and one file a family (openings.js, looks.js,
   landmarks.js, rooms.js). core.js asks the registry at a few places only (search core.js for PCS and LAB_PIECES):
     wall    a plain full wall:       P.wall(c)    -> true when a piece built the whole wall
     window  a window wall:           P.window(c)  -> true when a piece built the whole wall
     door    a doorway's head:        P.door(c,d)  -> {arc,ojz,sharp,after} or null (the doorway is built by core.js)
     rooms   once a building:         P.rooms(c)   (looks, room types; they add their own faces)
     crown   the roof crown's kind:   P.crownKind(h,A) and P.crown(cr,c)
     archize the model, generated:    P.archize(m,s,t) (room types are marked here: r.pt)
     stage   a recipe's amounts:      P.stage(A,n) (n the story level, null for Endless)
   With no piece file loaded, or LAB_PIECES missing, core.js builds what it built before.

   RULES EVERY PIECE KEEPS (collision is the drawn faces: makeWalker in core.js):
   1. What the walker meets is what is drawn without det. Decoration that must not stop a body is det:1, and then the
      piece adds what the body should meet itself: c.blocks (upright segments {x0,y0,x1,y1,z0,z1}) or c.floors.
   2. Never open a way the solver does not know: a full wall stays shut to the body (openings a body could pass get a
      block); a doorway stays as wide and as high as core.js makes it (o0..o1, at least to ojz everywhere inside).
   3. One piece to a place: never draw a face where another one already is (a wall's face, a floor's top). Stand off by
      the wall's own half thickness or meet face to face.
   4. Seeded only by the building's own place (c.key) and the seed: the same far and near, every visit.
   5. Curved surfaces are one smooth group (c.sg()), so no line is drawn across them. */
var LAB_PIECES=(typeof LAB_PIECES!=='undefined'&&LAB_PIECES)||{};
(globalThis.LAB_SRC_base=function(P){/* named so the page can hand its text to its workers (preSpawn in index.html) */
 P.list=P.list||[];P.byId=P.byId||{};
 P.add=function(def){if(!def||!def.id)return;if(!P.byId[def.id])P.list.push(def);else P.list[P.list.indexOf(P.byId[def.id])]=def;P.byId[def.id]=def;return def;};
 P.of=function(kind){return P.list.filter(function(d){return d.kind===kind;});};
 /* a stirred FNV hash of a key, a tag and the seed (as the maze walls' pick) */
 P.hash=function(key,tag,seed){var h=2166136261,k=String(key)+'#'+tag+'#'+(seed||'');for(var i=0;i<k.length;i++){h^=k.charCodeAt(i);h=Math.imul(h,16777619);}
  h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0;};
 /* STAGES: each piece's amount (in a hundred of the places it may go) by the story's stage, from its own amt:
    {early (levels 1-10), middle (11-25), late (26 on), endless}. A recipe's own value wins */
 P.stage=function(A,n){if(!A)return A;var FO=P.forced();P.list.forEach(function(d){if(FO){if(FO.only&&FO.only.indexOf(d.id)<0){A[d.id]=0;return;}if(FO.set[d.id]!=null){A[d.id]=FO.set[d.id];return;}}
  if(!d.amt||A[d.id]!=null)return;var a=n==null?d.amt.endless:n<=10?d.amt.early:n<=25?d.amt.middle:d.amt.late;if(a)A[d.id]=a;});return A;};
 /* FOR TESTS: P.force = {id: amount} and P.only = [ids] (or, under node, CMS_PIECE_FORCE="id:100,id2:50" and
    CMS_PIECE_ONLY="id,id2"): a piece's amount set whatever the stage, every other piece off */
 P.forced=function(){var set={},only=null,env=(typeof process!=='undefined'&&process&&process.env)||{};
  if(P.force)for(var k in P.force)set[k]=+P.force[k];
  if(env.CMS_PIECE_FORCE)String(env.CMS_PIECE_FORCE).split(',').forEach(function(q){var a=q.split(':');if(a[0])set[a[0].trim()]=a[1]==null?100:+a[1];});
  if(P.only)only=P.only.slice();else if(env.CMS_PIECE_ONLY)only=String(env.CMS_PIECE_ONLY).split(',').map(function(q){return q.trim();});
  if(only)Object.keys(set).forEach(function(k){if(only.indexOf(k)<0)only.push(k);});
  return (only||Object.keys(set).length)?{set:set,only:only}:null;};
 function amtOf(c,d){return c.AR&&+c.AR[d.id]||0;}
 /* pick: the sandbox's finish first (a piece's id), then each piece of the kind by its amount, in the order added */
 function pickOf(kind,c,okArg){if(c.fin==='plain'||c.fin==='plaindoor')return null;var f=c.fin&&P.byId[c.fin];
  if(f&&f.kind===kind&&(!f.ok||f.ok(c,okArg,true)))return {d:f,h:P.hash(c.key,f.id,c.seed)};
  if(c.fin&&c.fin!=='arch')return null;/* a core finish (screen, maze, ring) or another kind's piece: not ours */
  var L=P.of(kind);for(var i=0;i<L.length;i++){var d=L[i],a=amtOf(c,d);if(!a)continue;if(d.ok&&!d.ok(c,okArg,false))continue;var h=P.hash(c.key,d.id,c.seed);if(h%100<a)return {d:d,h:h};}
  return null;}
 P.wall=function(c){var p=pickOf('wall',c);if(!p)return false;return p.d.build(c,p.h)!==false;};
 P.window=function(c){var p=pickOf('window',c);if(!p)return false;return p.d.build(c,p.h)!==false;};
 P.door=function(c,d){var p=pickOf('door',c,d);if(!p)return null;var r=p.d.head(c,d,p.h);if(r)r.id=p.d.id;return r||null;};
 P.rooms=function(c){P.list.forEach(function(d){if(d.rooms)d.rooms(c);});};
 /* CLAIMS: a room a piece takes whole (a room type: hypostyle, pool court, bazaar...). core.js then builds none of its
    own columns (AR.cols) or vault ribs (AR.vault) in it, and looks.js leaves its inside alone. A piece's
    claims(c,r) answers from the room's own place and the seed (or the sandbox's r.pt), the same every build */
 P.claims=function(c,r){/* the sandbox's room type (r.pt) decides first: a piece's id takes the room for it, anything else ('none') leaves it to no piece */
  if(r&&r.pt!=null){var f=P.byId[r.pt];return f&&f.claims?f.id:null;}
  for(var i=0;i<P.list.length;i++){var d=P.list[i];if(d.claims&&d.claims(c,r))return d.id;}return null;};
 /* a room piece asks this (not its own seeded pick alone) before building: true only when the room is its own */
 P.owns=function(c,r,id){return P.claims(c,r)===id;};
 P.archize=function(m,s,t){P.list.forEach(function(d){if(d.archize)d.archize(m,s,t);});};
 /* ROOF CROWNS: the dome and the step stay where the bit of the building's hash put them; a piece crown takes the
    building when the recipe gives its kind an amount and the hash's own share falls under it */
 P.crownKinds=P.crownKinds||{};
 P.crownKind=function(h,A){var L=P.of('crown').filter(function(d){return A&&+A[d.id];});for(var i=0;i<L.length;i++){var d=L[i],q=P.hash(String(h),d.id,'');if(q%100<+A[d.id])return d.id;}return null;};
 P.crown=function(cr,c){var d=P.byId[cr.kind];if(!d||d.kind!=='crown')return false;d.build(cr,c);return true;};
 P.isCrown=function(kind){var d=P.byId[kind];return !!(d&&d.kind==='crown');};

 /* ---------------- shared geometry ---------------- */
 P.area=function(p){var a=0;for(var i=0;i<p.length;i++){var q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1];}return a/2;};
 P.ccw=function(p){if(P.area(p)>=0)return p;var r=p.slice().reverse();if(p.curve){/* edge k (p[k] to p[k+1]) becomes edge n-2-k of the reversed ring */var n=p.length;r.curve=[];for(var k=0;k<n;k++)r.curve[k]=!!p.curve[(2*n-2-k)%n];}return r;};
 P.circle=function(cu,cz,r,n){n=n||48;var p=[];for(var i=0;i<n;i++){var a=6.283185307*i/n;p.push([cu+Math.cos(a)*r,cz+Math.sin(a)*r]);}return p;};
 P.rect=function(u0,z0,u1,z1){return [[u0,z0],[u1,z0],[u1,z1],[u0,z1]];};
 P.bbox=function(p){var b=[1e9,1e9,-1e9,-1e9];p.forEach(function(q){b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[0]);b[3]=Math.max(b[3],q[1]);});return b;};
 /* ARCS for a doorway's head, from (o0,ojz) to (o1,ojz), in (along the wall, up). rise: how high the head stands over ojz */
 P.arcs={
  round:function(o0,o1,ojz,rise,n){n=n||28;var aw=(o1-o0)/2,out=[];for(var i=0;i<=n;i++){var t=Math.PI*i/n;out.push([(o0+o1)/2-aw*Math.cos(t),ojz+rise*Math.sin(t)]);}return out;},
  /* two arcs meeting in a point, as a drop arch (k: the arcs' radius in half widths, over 1), drawn to the rise asked */
  pointed:function(o0,o1,ojz,rise,k,n){k=k||1.6;n=n||16;var aw=(o1-o0)/2,cx=(o0+o1)/2,r=k*aw,c=r-aw,th=Math.acos(c/r),sc=rise/(r*Math.sin(th)),out=[[o0,ojz]],i,t;
   for(i=1;i<=n;i++){t=Math.PI-th*i/n;out.push([cx+c+r*Math.cos(t),ojz+r*Math.sin(t)*sc]);}/* the left arc, its middle right of the doorway's middle, up to the point */
   for(i=1;i<n;i++){t=th-th*i/n;out.push([cx-c+r*Math.cos(t),ojz+r*Math.sin(t)*sc]);}/* the right arc down from the point */
   out.push([o1,ojz]);return out;}
 };

 /* CUT WALL: a full wall (the cube c.a0..c.a1 along it, c.z0..c.z1 up) built with openings through it, as core.js builds
    a screen wall: both faces with the holes, the inside of every hole through the thickness (det 1, a smooth group when
    asked), the top, the ends, the underside. holes: polygons in (along the wall, up), each inside the wall with a rim of
    wall all round. opt.smooth: the holes' insides are curved (no lines across them); opt.block: false when nothing a body
    could pass is open (each hole narrower than the walker, .16), else the openings are shut to the body by a block
    across their extent (rule 2). opt.blockSpans: [[u0,u1,z0,z1],...] to block instead of the holes' whole extent */
 P.cutWall=function(c,holes,opt){opt=opt||{};var W=c.W,F=c.F,e=c.e,hT=c.hT,a0=c.a0,a1=c.a1,z0=c.z0,z1=c.z1,eA=c.endA?0:1,eB=c.endB?0:1,X=c.X;
  holes=holes.map(P.ccw);
  [[hT,c.nP,c.mP],[-hT,c.nM,c.mM]].forEach(function(q){var vv=q[0];F(e,[W(a0,vv,z0),W(a1,vv,z0),W(a1,vv,z1),W(a0,vv,z1)],q[1],null,q[2],[1,eB,1,eA],holes.map(function(h){return h.map(function(p){return W(p[0],vv,p[1]);});}));});
  holes.forEach(function(h,hi){var sm=opt.smooth===true||(Array.isArray(opt.smooth)&&opt.smooth[hi]),rm={r:c.base.r,r2:c.base.r2,k:c.base.k,ws:c.base.ws,det:1},rs=null;if(sm||h.curve)rs={r:c.base.r,r2:c.base.r2,k:c.base.k,ws:c.base.ws,det:1,sg:c.sg()};
   /* h.curve: which edges (by the index of the point they start at) are curve; only those share the smooth group, so a
      pointed window's straight jambs and sill keep their lines (a hole made counter-clockwise keeps its indices) */
   for(var k=0;k<h.length;k++){var A=h[k],B=h[(k+1)%h.length],du=B[0]-A[0],dz=B[1]-A[1],dl=Math.hypot(du,dz)||1,nu=-dz/dl,nz=du/dl;/* into the hole (left of a counter-clockwise edge) */
    var mt=rs&&(sm||h.curve[k])?rs:rm;
    F(e,[W(A[0],-hT,A[1]),W(B[0],-hT,B[1]),W(B[0],hT,B[1]),W(A[0],hT,A[1])],X?[0,nu,nz]:[nu,0,nz],null,mt,[0,0,0,0]);}});
  if(opt.block!==false){var spans=opt.blockSpans||(holes.length?[(function(){var b=[1e9,1e9,-1e9,-1e9];holes.forEach(function(h){var q=P.bbox(h);b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[2]);b[3]=Math.max(b[3],q[3]);});return b;})()].map(function(b){return [b[0],b[2],b[1],b[3]];}):[]);
   spans.forEach(function(s){P.block(c,s[0],s[1],s[2],s[3]);});}
  c.wTop(a0,a1,[1,eB,1,eA]);
  if(!c.endA)F(e,[W(a0,-hT,z0),W(a0,hT,z0),W(a0,hT,z1),W(a0,-hT,z1)],c.uM,null,c.base);
  if(!c.endB)F(e,[W(a1,hT,z0),W(a1,-hT,z0),W(a1,-hT,z1),W(a1,hT,z1)],c.uP,null,c.base);
  c.under(a0,a1);return true;};
 /* a block along this wall's middle line, u0..u1 along it, z0..z1 up: the walker cannot pass it (els.blocks) */
 P.block=function(c,u0,u1,za,zb){var p=c.W0(u0,0,za),q=c.W0(u1,0,za);c.blocks.push({x0:p[0],y0:p[1],x1:q[0],y1:q[1],z0:za,z1:zb});};
 /* a solid box in the building (x, y plan, z up), drawn as the walls' own boxes are; meta.det 1 for decoration */
 P.solid=function(c,e,x0,y0,z0,x1,y1,z1,meta){c.box(e,x0,y0,z0,x1,y1,z1,meta||{});};
 P.ready=true;
})(LAB_PIECES);
if(typeof module!=='undefined'&&module.exports)module.exports=LAB_PIECES;
