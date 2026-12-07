/* THE SANDBOX, PLAYED (concept stage, 2026-11-19). app/index.html#sandbox=level-35 (or #sandbox=place-2-7) plays that
   story building with the owner's sandbox layer on it: the file sandbox/<name>.json that concepts/LABRYNTH_sandbox.html
   writes (served by concepts/sandbox_server.cjs, which serves the whole repo). Without the hash nothing here does anything.

   The layer is applied to the building as the engine makes it (CMS.storyEdit, called by infinityBuilding each time the
   story building is built, so a cleared cache builds it again with the layer): walls by key, rooms added, stairs added,
   generated stairs and ladders cut, floor holes; the start and the monolith are the file's. The seed never changes: a file
   for another seed is left alone and the level is played as it is, and the page says so. paint, props and look are not
   applied (the engine has no per-wall finish or loose piece yet).

   The run is a showcase run (ctx.show): nothing is saved and no story or level save is touched. The Sandbox control (top
   left, or the key \ ) shuts the iris and goes back to the sandbox page. */
(function(){
 var m=/[#&]sandbox=((level-\d{1,3})|(place-\d{1,3}-\d{1,3})|(page-[a-z0-9][a-z0-9-]{0,39}))(?:&|$)/.exec(location.hash||'');/* page-: A BLANK PAGE (below) */
 var S=window.CMSSandbox={want:!!m,name:m?m[1]:null,back:'/concepts/LABRYNTH_sandbox.html',applied:null,note:''};
 /* without the hash nothing here runs (the return is below, before S.boot): the sandbox page uses S.check only */

 function c3(x,y,z){return x+','+y+','+z;}
 function linkId(L){return L.kind+':'+L.x+','+L.y+','+L.z;}
 function occOf(md){var o={};md.rooms.forEach(function(r){if(r.kind==='void')return;for(var z=r.z;z<r.z+(r.h||1);z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)o[c3(x,y,z)]=r;});return o;}

 /* A WALL ACROSS A ROOM. The engine draws no wall between two cubes of one room (buildScene's stateOf), so a wall the
    sandbox puts inside a room is made by cutting that room in two along the wall's line, right through: the pieces are
    rooms of their own (the same kind, the largest keeps the id, so the recipe's references to it hold), the wall's cubes on
    that line keep the sandbox's kind and the rest of the line is open ('none'). Doorways and stairs into the room go to
    the piece they touch. A stair whose run crosses the line is not handled (none in a layer so far). */
 function wkCells(k){var q=/^([XY]):(-?\d+),(-?\d+),(-?\d+)$/.exec(k);if(!q)return null;var a=+q[2],b=+q[3],z=+q[4];
  return q[1]==='X'?{ax:'X',P:a,o:b,z:z,c0:[a-1,b,z],c1:[a,b,z]}:{ax:'Y',P:b,o:a,z:z,c0:[a,b-1,z],c1:[a,b,z]};}
 function split(md){var occ=occOf(md),cutX={},cutY={},hit={},k,n=0;
  for(k in md.walls){var v=md.walls[k];if(v==='none'||v==='door')continue;var w=wkCells(k);if(!w)continue;
   var r=occ[c3(w.c0[0],w.c0[1],w.c0[2])];if(!r||r!==occ[c3(w.c1[0],w.c1[1],w.c1[2])])continue;
   hit[r.id]=r;((w.ax==='X'?cutX:cutY)[r.id]=(w.ax==='X'?cutX:cutY)[r.id]||{})[w.P]=1;}
  Object.keys(hit).forEach(function(id){var R=hit[id],h=R.h||1,xs=[R.x],ys=[R.y],p,i,j,z;
   Object.keys(cutX[id]||{}).map(Number).sort(function(a,b){return a-b;}).forEach(function(v){xs.push(v);});xs.push(R.x+R.w);
   Object.keys(cutY[id]||{}).map(Number).sort(function(a,b){return a-b;}).forEach(function(v){ys.push(v);});ys.push(R.y+R.d);
   var parts=[];for(i=0;i+1<xs.length;i++)for(j=0;j+1<ys.length;j++){var o={};for(p in R)o[p]=R[p];o.x=xs[i];o.w=xs[i+1]-xs[i];o.y=ys[j];o.d=ys[j+1]-ys[j];o.sandboxCut=1;parts.push(o);}
   parts.sort(function(a,b){return b.w*b.d-a.w*a.d;});parts.forEach(function(o,q){if(q)o.id=md.nextId++;});
   md.rooms.splice.apply(md.rooms,[md.rooms.indexOf(R),1].concat(parts));n+=parts.length-1;
   /* the rest of each cut line is open */
   for(z=R.z;z<R.z+h;z++){(xs.slice(1,-1)).forEach(function(X){for(var y=R.y;y<R.y+R.d;y++)if(md.walls['X:'+X+','+y+','+z]===undefined)md.walls['X:'+X+','+y+','+z]='none';});
    (ys.slice(1,-1)).forEach(function(Y){for(var x=R.x;x<R.x+R.w;x++)if(md.walls['Y:'+x+','+Y+','+z]===undefined)md.walls['Y:'+x+','+Y+','+z]='none';});}
   var inP=function(x,y){for(var q=0;q<parts.length;q++){var o=parts[q];if(x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.d)return o;}return null;},
    near=function(x,y){var b=parts[0],bd=1e9;parts.forEach(function(o){var dd=Math.hypot(o.x+o.w/2-x-.5,o.y+o.d/2-y-.5);if(dd<bd){bd=dd;b=o;}});return b;},
    inR=function(c){return c[0]>=R.x&&c[0]<R.x+R.w&&c[1]>=R.y&&c[1]<R.y+R.d&&c[2]>=R.z&&c[2]<R.z+h;};
   md.links.forEach(function(L){var who=null;if(L.a!==R.id&&L.b!==R.id)return;
    if(L.kind==='door'&&L.key){var w=wkCells(L.key),c=w&&(inR(w.c0)?w.c0:inR(w.c1)?w.c1:null);who=c?inP(c[0],c[1]):null;}
    else if(L.x!=null)who=inP(L.x,L.y)||near(L.x,L.y);
    who=who||parts[0];if(L.a===R.id)L.a=who.id;else L.b=who.id;});});
  return n;}

 /* THE LEVEL'S COPY (2026-11-19, owner: "i think we just need to have a copy of the level. and open it in the
    sandbox"). A layer file written since then carries `model`: the whole building as the sandbox holds it (rooms, links,
    walls, holes, nextId), the generated pieces and the owner's alike. The run plays that as the building, in place of
    the generator's rooms with the edits laid over them, so what the sandbox shows is what is walked. The story keys
    (ports, recipe) stay the generator's own, so the bridges still meet the neighbours. The owner's rooms (mine) and the
    pieces a cut left (sandboxCut) are whole cubes (kind 'room': no narrow hallways) and are the machines' rooms to find
    (sandbox). A wall the sandbox put across a room cuts the room in two, as with the edits (split). An older file, with
    edits only, is laid over the generator's building as before (apply). */
 function layer(md,f){if(!f.model||!Array.isArray(f.model.rooms))return apply(md,f.edits);var c=JSON.parse(JSON.stringify(f.model)),n={copy:1,rooms:0,walls:0,links:0,cut:0,holes:0,skipped:0};
  md.rooms=c.rooms;md.links=c.links||[];md.walls=c.walls||{};md.holes=c.holes||[];md.nextId=c.nextId!=null?c.nextId:md.rooms.reduce(function(s,r){return Math.max(s,r.id+1);},1);
  if(c.lowDoors)md.lowDoors=1;if(Array.isArray(c.hzAt)&&c.hzAt.length)md.hzAt=c.hzAt;/* hazards stood on a cube (core.js THE SANDBOX'S HAZARDS) *//* the monolith's doorways made low in the sandbox: slots you slide under (buildScene openBetween) */
  md.rooms.forEach(function(r){if(r.mine||r.sandboxCut){r.sandbox=1;if(!r.kind)r.kind='room';n.rooms++;}});
  md.links.forEach(function(L){if(L.mine){L.sandbox=1;n.links++;}});n.walls=Object.keys(md.walls).length;n.holes=md.holes.length;
  n.split=split(md);return n;}
 /* the edits, as the sandbox's applyDiff has them (concepts/LABRYNTH_sandbox.html), on the engine's own model */
 function apply(md,d){var k,cut={},n={walls:0,rooms:0,links:0,cut:0,holes:0,skipped:0};d=d||{};
  if(!md.walls)md.walls={};
  for(k in (d.walls||{})){if(d.walls[k]===null)delete md.walls[k];else md.walls[k]=d.walls[k];n.walls++;}
  if(md.nextId==null)md.nextId=md.rooms.reduce(function(s,r){return Math.max(s,r.id+1);},1);
  /* kind 'room' (2026-11-19, owner: "this area is not showing in the level"): a room one cube wide with two ways out is
     drawn by buildScene as a narrow hallway (hallEligible: a walkway with slots beside it), so a floor painted a cube at
     a time came out as a grid of crossing hallways, posts and slots. The sandbox draws whole cubes; kind 'room' keeps
     them whole cubes in the game too, as storyBuilding does for its own one-wide rooms (core.js, kind:'room') */
  (d.rooms||[]).forEach(function(r){md.rooms.push({id:md.nextId++,x:r.x,y:r.y,z:r.z,w:r.w,d:r.d,h:r.h||1/* h: a machine's tall room (the Strider's hall) */,type:'room',kind:'room',sandbox:1});n.rooms++;});
  n.split=split(md);
  (d.cut||[]).forEach(function(c){cut[c]=1;});
  md.links=md.links.filter(function(L){if(L.kind!=='door'&&cut[linkId(L)]){n.cut++;return false;}return true;});
  var occ=occOf(md);
  (d.links||[]).forEach(function(L){var a=occ[c3(L.x,L.y,L.z)],b=occ[c3(L.x,L.y,L.z+1)];
   if(a&&b&&a!==b){var nq={kind:L.kind||'stair',a:a.id,b:b.id,x:L.x,y:L.y,z:L.z,dir:L.dir|0,side:L.side|0,sandbox:1};if(L.long){nq.long=1;nq.fixed=1;}/* THE LONG FLIGHT, as the sandbox laid it */md.links.push(nq);n.links++;}else n.skipped++;});
  if((d.holes||[]).length){if(!Array.isArray(md.holes))md.holes=[];d.holes.forEach(function(h){md.holes.push(h);n.holes++;});}
  return n;}

 /* THE MACHINES (the layer's machines list, concepts/sandbox_machines.js). A machine's rooms and walls came in with the
    edits; here they get what storyBuilding gives a recipe's (core.js), so what the machine holds shut is held:
    swarm/unfold: the bridge left out (a bridge room, gone, swm or unf) and the room past it (ufar; the Unfold's roofed);
    close: the closing room pinned (closeR); harm and kit go on the story copy (storyLv reads them: the Sawyer's and the
    Presser's bars, the Shuffle, the closing room's hazard); strd: the Strider's hall no lift and roofed, its cube kept as
    sst, the ledge's room taking no mark. Its rooms are found by where they are. The machine that walks or flies (GM_MOVER)
    is set for the cell by the game (api.mover). The Drone's holes become a well room (wellOf, below). */
 var MOVER={Spider:'spider',Brace:'brace',Jaw:'jaw',Sawyer:'sawyer',Presser:'presser',Swarm:'swarm',Orrery:'orrery',Bellows:'bellows',Strider:'strider',Drone:'drone'},UNPLAYED={};
 /* WHAT OPENS THE MONOLITH, FOR THE SANDBOX (2026-11-19, owner: "an easy way of setting up the monolith and its links";
    step 1, see them). The run shuts the monolith by four locks (index.html gmMonoShut): its marks (gmMarkNeed: the floor
    marks, at most GM_DORMANT.need), its key (gmKeyShut: the layer's gate, not a station's), its robot not yet built
    (gmBldShut, GM_BLD.cells) and its machine's job not done (gmMachShut, GM_MACH.job). LOCKS_* are copies of those tables
    for story-1, since the sandbox page does not load index.html: KEEP THEM IN STEP with GM_MOVER['story-1'],
    GM_BLD.cells['story-1'], GM_DORMANT.need and GM_MACH.job. locks() reads the marks, gate, key and locked room off the
    same window the run builds, with the run's own gameLayer, in the building's cubes (o: the window's offset) */
 var LOCKS_MOVER={'3,5':'spider','8,5':'spider','8,6':'warden','3,2':'twin','6,2':'fetcher','6,6':'brace','7,6':'drone','8,7':'presser','7,5':'stalk','6,5':'sawyer','6,4':'jaw','7,4':'swarm','7,3':'strider','6,3':'tess','5,3':'orrery','5,4':'bellows','4,5':'pater'},
  LOCKS_BUILT={'3,5':'spider','7,3':'strider'},LOCKS_NEED=12,
  LOCKS_JOB={spider:'carry',drone:'carry',strider:'carry',twin:'carry',warden:'carry',fetcher:'fetch',brace:'hold',jaw:'hold',presser:'press',stalk:'wake',sawyer:'cut',swarm:'gap',orrery:'gap',bellows:'gap',tess:'door',pater:'lift'};
 /* WHAT CANNOT BE DONE (2026-11-19, the monolith's links, step 3: "Yes, step 3"). On the run's own graph of the window
    (mazeGraph: a doorway's edge passes through its middle, pts[1]), walked from the start the sandbox gives: a room past
    a bridge left out for good (the throw's, the Wire's, the Hook's; not a machine's, which it lays) is not walked into,
    as gameLayer lays its marks. A mark must be walked to with every door open; the key with its gate and its room's
    bars shut, or with only the gate shut when the bars' plate or switch can be walked to; that plate with both shut.
    Gives [{what,at,why}] in the building's cubes */
 function reachBad(sv,L,f,o,m){var G=sv&&sv.graph,out=[];if(!G)return out;
  var ck=function(x,y,z){return Math.floor(x)+','+Math.floor(y)+','+z;},roomAt=function(q){var r=G.occ.get(ck(q[0],q[1],q[2]));return r?r.id:null;};
  /* from the door you come in by in the story (m.infinity.fwd, as gameLayer lays the marks), else the sandbox's start */
  var fw=m&&m.infinity&&m.infinity.fwd,st=pt(f&&f.start),s0=fw?roomAt([fw.x,fw.y,fw.z]):null;if(s0==null&&st)s0=roomAt([st[0]+o[0],st[1]+o[1],st[2]]);if(s0==null)s0=sv.startRoom;
  var on=function(e,d){var p=e.pts&&e.pts[1];return !!(d&&p&&e.kind==='door'&&Math.abs(p[0]-(d.x0+d.x1)/2)<1e-6&&Math.abs(p[1]-(d.y0+d.y1)/2)<1e-6&&Math.abs(p[2]-d.z-.08)<1e-6);};
  var reach=function(shut){var seen=new Set([s0]),q=[s0];while(q.length){var u=q.pop();(G.adj.get(u)||[]).forEach(function(e){var n=G.byId.get(e.to);if(!n||seen.has(n.id)||(n.gone&&!n.unf&&!n.swm))return;
     if(shut.some(function(d){return on(e,d);}))return;seen.add(n.id);q.push(n.id);});}return seen;};
  var back=function(q){return [Math.floor(q[0])-o[0],Math.floor(q[1])-o[1],q[2]];};
  var all=reach([]);(L.marks||[]).forEach(function(q){var r=roomAt(q);if(r==null||!all.has(r))out.push({what:'mark',at:back(q),why:'it cannot be walked to from the start'});});
  var G0=L.gate&&!L.gate.stn&&!L.gate.iris&&!L.gate.shuf&&!L.gate.saw?L.gate:null,LD=L.lock&&L.lock.door;
  if(L.key&&G0){var both=reach([G0].concat(LD?[LD]:[])),sw=L.lock&&L.lock.sw?roomAt(L.lock.sw):null,kr=roomAt(L.key),R=both;
   if(LD&&sw!=null){if(!both.has(sw))out.push({what:'plate',at:back(L.lock.sw),why:'its '+(L.lock.hold?'plate':'switch')+' is behind its own bars or the gate'});else R=reach([G0]);}
   if(kr==null||!R.has(kr))out.push({what:'key',at:back(L.key),why:R.has(kr)?'':(all.has(kr)?'it lies behind the gate it opens':'it cannot be walked to from the start')});}
  return out;}
 function locks(C,w,o,f,k,seed){var out={marks:[],need:0,gate:null,key:null,lock:null,machine:null,built:null,err:null},q;
  var bk=function(p){return [p[0]-o[0],p[1]-o[1],p[2]];},dr=function(d){return d?{x0:d.x0-o[0],y0:d.y0-o[1],x1:d.x1-o[0],y1:d.y1-o[1],z:d.z}:null;};
  /* the machine the run moves: the layer's first that moves (api.mover), else the level's own */
  var mv=(f&&f.machines||[]).filter(function(e){return MOVER[e.name];})[0],kind=mv?MOVER[mv.name]:seed==='story-1'?LOCKS_MOVER[k]:null;
  if(kind&&LOCKS_JOB[kind])out.machine={kind:kind,job:LOCKS_JOB[kind],yours:mv?mv.at:null};
  if(seed==='story-1'&&LOCKS_BUILT[k]&&LOCKS_BUILT[k]===kind)out.built=kind;
  try{var st={};for(q in w.settings||{})st[q]=w.settings[q];if(C.GAME_CFG)st.hallWidth=C.GAME_CFG.build.hallWidth;var m={};for(q in w)m[q]=w[q];m.settings=st;
   var sv=C.solveMaze(m,{start:m.start,goal:m.goal});if(!sv||!sv.ok){out.err='the game finds no way through the building';return out;}
   var L=C.gameLayer(m,sv,st.seed||'');
   out.marks=(L.marks||[]).map(bk);out.need=Math.min(LOCKS_NEED,out.marks.length);
   if(L.gate&&!L.gate.stn){out.gate=dr(L.gate);['iris','saw','shuf','sw'].forEach(function(n){if(L.gate[n])out.gate[n]=1;});}
   if(L.key)out.key=bk(L.key);
   if(L.lock)out.lock={door:dr(L.lock.door),sw:L.lock.sw?bk(L.lock.sw):null,hold:!!L.lock.hold,bar:!!L.lock.bar};
   out.bad=reachBad(sv,L,f,o,m);}
  catch(e){out.err=String(e&&e.message||e);}
  return out;}
 /* THE DRONE'S WELL (2026-11-19). The sandbox's Drone opens a well as floor holes over a 2 by 2 of the ground floor; the
    game's Drone (gmDrnBegin) flies a room flagged well, a tall room from the ground to the top. So the 2 by 2 is carved out
    of every room it meets, on every floor, and becomes one room of that height: well, nolift, and aim (the Drone of a
    sandbox well is flown from above: THE DRONE'S TARGET VIEW in app/index.html). What is left of a carved room is cut into
    rectangles (the largest keeps the id); the lines between them are open ('none'). On the ground floor the well is open
    to the room it was cut from; on the floors over it the setup's low walls ('half') stand, and any side still unset where
    a room meets it is low too. A door or stair into a carved room goes to the piece (or the well) it touches; a stair in the
    well is cut; the holes in it go (the well has no floors in it). */
 var D4=[[1,0],[0,1],[-1,0],[0,-1]],FACES=['east','south','west','north'];
 function wellOf(md,e){var A=e.at,fi=FACES.indexOf(e.faces),xs=[],ys=[],NZ=1;if(!A)return null;
  md.rooms.forEach(function(r){if(r.kind!=='void')NZ=Math.max(NZ,r.z+(r.h||1));});if(NZ<2)return null;
  if(fi>=0){var d=D4[fi],p=[-d[1],d[0]];[[0,0],[1,0],[0,1],[1,1]].forEach(function(q){xs.push(A[0]+d[0]*q[0]+p[0]*q[1]);ys.push(A[1]+d[1]*q[0]+p[1]*q[1]);});}
  else (e.holes||[]).forEach(function(h){var q=h.split(',').map(Number);xs.push(q[0]);ys.push(q[1]);});
  if(!xs.length)return null;var x0=Math.min.apply(null,xs),y0=Math.min.apply(null,ys);
  if(Math.max.apply(null,xs)-x0!==1||Math.max.apply(null,ys)-y0!==1)return null;/* a well is two cubes each way */
  var inW=function(x,y){return x>=x0&&x<x0+2&&y>=y0&&y<y0+2;},was={},W={id:md.nextId++,x:x0,y:y0,z:0,w:2,d:2,h:NZ,type:'room',sandbox:1,well:1,nolift:1,aim:1};
  md.rooms.slice().forEach(function(r){if(r.kind==='void'||r.x>=x0+2||r.x+r.w<=x0||r.y>=y0+2||r.y+r.d<=y0)return;
   var ix0=Math.max(r.x,x0),ix1=Math.min(r.x+r.w,x0+2),iy0=Math.max(r.y,y0),iy1=Math.min(r.y+r.d,y0+2),h=r.h||1,parts=[],z,x,y,q,
    rc=function(px,py,pw,pd){var o={},k;for(k in r)o[k]=r[k];o.x=px;o.y=py;o.w=pw;o.d=pd;o.sandboxCut=1;parts.push(o);};
   if(r.x<ix0)rc(r.x,r.y,ix0-r.x,r.d);if(r.x+r.w>ix1)rc(ix1,r.y,r.x+r.w-ix1,r.d);
   if(r.y<iy0)rc(ix0,r.y,ix1-ix0,iy0-r.y);if(r.y+r.d>iy1)rc(ix0,iy1,ix1-ix0,r.y+r.d-iy1);
   parts.sort(function(a,b){return b.w*b.d-a.w*a.d;});parts.forEach(function(o,i){if(i)o.id=md.nextId++;});
   md.rooms.splice.apply(md.rooms,[md.rooms.indexOf(r),1].concat(parts));
   var at=function(x,y){for(var i=0;i<parts.length;i++){var o=parts[i];if(x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.d)return o;}return inW(x,y)?W:null;};
   /* the lines between the pieces, and between them and the well on the ground floor, stay open */
   for(z=r.z;z<r.z+h;z++)for(y=r.y;y<r.y+r.d;y++)for(x=r.x;x<r.x+r.w;x++){var a=at(x,y);
    if(x+1<r.x+r.w){var b=at(x+1,y),kx='X:'+(x+1)+','+y+','+z;if(a!==b&&md.walls[kx]===undefined&&(z===0||(a!==W&&b!==W)))md.walls[kx]='none';}
    if(y+1<r.y+r.d){var c=at(x,y+1),ky='Y:'+x+','+(y+1)+','+z;if(a!==c&&md.walls[ky]===undefined&&(z===0||(a!==W&&c!==W)))md.walls[ky]='none';}}
   was[r.id]={at:at,r:r};});
  md.links=md.links.filter(function(L){return L.kind==='door'||L.x==null||!inW(L.x,L.y);});
  md.links.forEach(function(L){['a','b'].forEach(function(s){var w=was[L[s]];if(!w)return;var who=null,R=w.r,h=R.h||1;
   if(L.kind==='door'&&L.key){var q=/^([XY]):(-?\d+),(-?\d+),(-?\d+)$/.exec(L.key);if(q){var P2=+q[2],O=+q[3],c0=q[1]==='X'?[P2-1,O]:[P2,O-1],c1=q[1]==='X'?[P2,O]:[P2,O];
     [c0,c1].forEach(function(c){if(!who&&c[0]>=R.x&&c[0]<R.x+R.w&&c[1]>=R.y&&c[1]<R.y+R.d)who=w.at(c[0],c[1]);});}}
   else if(L.x!=null)who=w.at(L.x,L.y);
   if(who)L[s]=who.id;});});
  md.rooms.push(W);
  /* the well's sides over the ground floor: low walls where a room meets it */
  var occ=occOf(md);for(var z=1;z<NZ;z++)for(var y=y0;y<y0+2;y++)for(var x=x0;x<x0+2;x++)for(var e2=0;e2<4;e2++){var nx=x+D4[e2][0],ny=y+D4[e2][1];if(inW(nx,ny))continue;
   var k=D4[e2][0]?'X:'+Math.max(x,nx)+','+y+','+z:'Y:'+x+','+Math.max(y,ny)+','+z;if(md.walls[k]===undefined&&occ[c3(nx,ny,z)])md.walls[k]='half';}
  if(Array.isArray(md.holes))md.holes=md.holes.filter(function(h){var q=h.split(',').map(Number);return !inW(q[0],q[1]);});
  return W;}
 function merge(a,b){var o={},q;for(q in a||{})o[q]=a[q];for(q in b||{})o[q]=b[q]&&typeof b[q]==='object'&&!Array.isArray(b[q])?merge(o[q],b[q]):b[q];return o;}
 function machines(md,ms,sc){var out=[];
  (ms||[]).forEach(function(e){var k=e.keys||{},role={};
   (e.rooms||[]).forEach(function(q){var r=md.rooms.filter(function(r){return r.sandbox&&r.x===q.at[0]&&r.y===q.at[1]&&r.z===q.at[2]&&r.w===q.w&&r.d===q.d;})[0];if(r)role[q.role]=r;});
   if(k.swarm!=null||k.unfold!=null){var b=role.bridge,f=role.far,u=k.unfold!=null;if(!b||!f)return;b.type='bridge';b.gone=1;if(u)b.unf=1;else b.swm=1;f.ufar=1;if(u)f.lid=1;}
   if(k.close!=null){if(!role.close)return;role.close.closeR=1;}
   if(k.strd){var h=role.hall;if(!h)return;h.nolift=1;h.lid=1;h.sst=[k.strd[0]-h.x,k.strd[1]-h.y,k.strd[2]-h.z];if(role.ledge){role.ledge.lid=1;role.ledge.nomark=1;}}
   if(e.name==='Drone'||(k.arch&&k.arch.well)){if(!wellOf(md,e))return;}
   if(k.harm)sc.harm=merge(sc.harm,k.harm);
   if(k.kit)sc.kit=merge(sc.kit,k.kit);
   if(k.shrink&&pt(k.shrink.at)){if(sc.shrink||sc.mir)return;/* nor in a mirror level (shrBegin leaves it out) */sc.shrink=merge(null,k.shrink);}/* THE SHRINKING PAD'S MAZES: the recipe's shrink, in the building's own cubes (app/index.html's shrCell moves it to the world's and sets the box where it was placed). One a level: a second is not played */
   out.push(e.name);});
  return out;}

 /* A BLANK PAGE (2026-11-19, owner: "we need a blank level option and a save as level option"; asked, a blank page "not
    in the world"). A layer file with page: its name (sandbox/page-<name>.json) is a level of its own: no neighbours, no
    bridges, played alone as the showcase levels are. It is a story world of one cell (seed sbx-<name>, cell 0,0), made
    here from the file each time (the generator's building under it is a small stand-in the file's copy replaces). */
 function pageWorld(f){if(!f||!f.page||!window.STORY_DATA||!STORY_DATA.worlds)return null;var seed='sbx-'+f.page,nm=f.what||f.page,
   c={mode:'section',seed:seed+'-under',levels:1,grid:7,ports:{},what:nm,n:0,poi:null,goal:pt(f.goal)||[0,0,0],start:pt(f.start)||[0,0,0],page:f.page};
  STORY_DATA.worlds[seed]={name:'Sandbox page',title:nm,layout:0,first:[0,0],cells:{'0,0':c},map:{size:1,centre:[0,0],enter:[0,0],names:[nm],roman:[''],cells:[[0,0,'L',0,null]],bridges:[]}};
  if(window.CMS&&CMS.infinityForget)CMS.infinityForget();return {seed:seed,k:'0,0',c:c};}
 function cellOf(W,name){var q,k;if(name.indexOf('place-')===0){q=name.slice(6).split('-');k=q[0]+','+q[1];return W.cells[k]?k:null;}
  q=+name.slice(6);for(k in W.cells)if(W.cells[k].n===q)return k;return null;}
 /* THE ELASTIC GRID (core.js storySpan, 2026-11-19; owner chose "B: elastic grid"): a layer that makes the level wider or
    deeper than a cell widens its column and row of the world before the building is made, so it has somewhere to stand
    and the cells past it move out. The size is the layer laid on a copy of the generated building. Gives [w,d] */
 function grow(C,f,k,seed){if(!C||!C.storySpan||!f)return null;seed=seed||'story-1';var ij=k.split(',').map(Number),b=null,cell=C.INF_CELL||13;C.storyEdit(null);C.storySpan(seed,k,null);
  try{var md=JSON.parse(JSON.stringify(C.infinityBuilding(seed,ij[0],ij[1],'accessible')));if(!md.place){layer(md,f);b=box(md);}}catch(e){b=null;}
  C.storySpan(seed,k,b&&(b[0]>cell||b[1]>cell)?b:null);return b;}
function box(md){var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;md.rooms.forEach(function(r){x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.d);});return [x1-x0,y1-y0];}
 /* the window's own bridges (infinityWindow: the first piece has bk, the others of; a machine's bridge room has neither)
    against every other room: the first cube where they meet, or a piece with no length; null when they keep apart */
 function clash(w){var occ={},hit=null;
  w.rooms.forEach(function(r){if(r.kind==='void'||(r.type==='bridge'&&(r.bk||r.of!=null)))return;for(var z=r.z;z<r.z+(r.h||1);z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)occ[c3(x,y,z)]=1;});
  w.rooms.forEach(function(r){if(hit||r.type!=='bridge'||!(r.bk||r.of!=null))return;if(r.w<1||r.d<1){hit=c3(r.x,r.y,r.z);return;}
   for(var y=r.y;y<r.y+r.d&&!hit;y++)for(var x=r.x;x<r.x+r.w&&!hit;x++)if(occ[c3(x,y,r.z)])hit=c3(x,y,r.z);});
  return hit;}
 /* THE LOOK, THE PAINT AND THE COLUMNS (2026-11-19, owner: level 1's "columns and screens missing"). The layer's whole-
    building look (arched doorways, columns in big rooms, vaults, skylights, eaves, how many walls in a hundred are screens
    or maze cut-outs) goes on the building's own arch settings; the walls it painted go to model.finish (screen, maze,
    ring or plain, by the wall's key: core.js THE SANDBOX'S FINISH), and the columns it stood to model.pillars (core.js
    THE SANDBOX'S COLUMNS). Doorways painted arched or plain, and the machine cogs of old layers, are not drawn yet */
 /* THE PIECES (2026-11-20, app/pieces/*.js): a piece's id is a finish too (a wall, window or doorway piece: core.js asks
    the registry with the wall's finish), and a piece's amount in the look (in a hundred) goes on the arch settings by its
    id, as the screens' does. A look that leaves a piece out keeps the level's own amount (P.stage's, on the recipe) */
 function piece(id){var R=typeof LAB_PIECES!=='undefined'&&LAB_PIECES;return !!(R&&R.byId&&typeof id==='string'&&Object.prototype.hasOwnProperty.call(R.byId,id));}
 function finOk(v){return v==='screen'||v==='maze'||v==='ring'||v==='plain'||v==='arch'||v==='plaindoor'||piece(v);}
 function dress(md,f){var q,A={},st={},L=f.look||{},F={},n=0;
  for(q in md.settings||{})st[q]=md.settings[q];for(q in st.arch||{})A[q]=st.arch[q];
  ['arch','cols','vault','sky','eaves'].forEach(function(k){if(L[k]!=null)A[k]=L[k]?1:0;});
  if(L.screen!=null)A.screen=+L.screen||0;if(L.maze!=null)A.maze=+L.maze||0;
  for(q in L)if(L[q]!=null&&piece(q)&&!/^(arch|cols|vault|sky|eaves|screen|maze)$/.test(q))A[q]=Math.max(0,Math.min(100,+L[q]||0));/* THE PIECES' amounts */
  st.arch=A;md.settings=st;
  for(q in f.paint||{}){var v=f.paint[q];if(finOk(v)){F[q]=v;n++;}/* arch, plaindoor: a doorway arched or plain (core.js buildScene FDR); a piece's id: that piece on the wall */}if(n)md.finish=F;
  var pl=(f.props||[]).filter(function(p){return p.kind==='column'&&pt(p.at);}).map(function(p){return p.at.slice();});if(pl.length)md.pillars=pl;
  return {paint:n,columns:pl.length};}
 /* THE MONOLITH'S OPTIONS (2026-11-19, the sandbox's panel; the file's `monolith`): its guard, one of the game's door
    kits, in place of the level's (storyLv: bars, the Shuffle or the Sawyer win over a gate, as ever), and how many of
    each hazard (harm.hz), on the story keys the window reads (info[0].m.story). Laid before the machines', so a machine
    that needs its kit (the Presser's bars) still has it. Returns what it did, for the note */
 function monolith(sc,o,md){if(!o)return null;var said=[],q;
  /* ITS MARKS, KEY AND MACHINE (2026-11-19, the monolith's links, step 2): cubes in the building's own place, on the model
     (core.js gameLayer THE SANDBOX'S MARKS, moved with the building by infinityWindow) */
  var cube=function(a){return Array.isArray(a)&&a.length===3&&a.every(function(v){return typeof v==='number';});};
  if(md&&(Array.isArray(o.marks)||cube(o.key)||o.free)){md.sbxLocks={marks:Array.isArray(o.marks)?o.marks.filter(cube).map(function(a){return a.slice();}):undefined,key:cube(o.key)?o.key.slice():undefined,free:o.free?1:undefined};
   if(md.sbxLocks.marks)said.push(md.sbxLocks.marks.length+(md.sbxLocks.marks.length===1?' mark':' marks'));if(md.sbxLocks.key)said.push('its key moved');if(o.free)said.push('its machine set free');}
  var G={none:{},gate:{gate:1},scale:{gate:1,scale:1},iris:{iris:1},bar:{bar:1},shuffle:{shuffle:1},sawyer:{sawyer:1}};
  if(o.guard&&G[o.guard]){var k={};for(q in sc.kit||{})if(!/^(gate|scale|iris|bar|shuffle|sawyer|lock)$/.test(q))k[q]=sc.kit[q];for(q in G[o.guard])k[q]=G[o.guard][q];sc.kit=k;said.push('guard: '+o.guard);}
  if(o.hz&&Object.keys(o.hz).length){var h=merge(sc.harm,{});h.hz=merge(h.hz,{});for(q in o.hz){if(o.hz[q]>0)h.hz[q]=o.hz[q]|0;else delete h.hz[q];}sc.harm=h;said.push('hazards: '+(Object.keys(h.hz).map(function(z){return h.hz[z]+' '+z;}).join(', ')||'none'));}
  return said.join(' · ')||null;}
 function clashAll(w){var occ={},out=[],seen={};/* as clash, every cube */
  w.rooms.forEach(function(r){if(r.kind==='void'||(r.type==='bridge'&&(r.bk||r.of!=null)))return;for(var z=r.z;z<r.z+(r.h||1);z++)for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++)occ[c3(x,y,z)]=1;});
  w.rooms.forEach(function(r){if(r.type!=='bridge'||!(r.bk||r.of!=null)||r.w<1||r.d<1)return;
   for(var y=r.y;y<r.y+r.d;y++)for(var x=r.x;x<r.x+r.w;x++){var k=c3(x,y,r.z);if(occ[k]&&!seen[k]){seen[k]=1;out.push(k);}}});
  return out;}
 function pt(a){return Array.isArray(a)&&a.length===3&&a.every(function(v){return typeof v==='number';})?a.slice():null;}
 /* THE DRY RUN, FOR THE SANDBOX PAGE (2026-11-19, owner: "borrow the code and add the basics to the sandbox, so we don't
    have to jump around"). The tests a run makes before it plays a layer (TOO BIG FOR A CELL and A DRY RUN, in S.boot),
    made by concepts/LABRYNTH_sandbox.html on the layer as it stands: f is the layer file's object, k the building's
    cell. It builds the same window the run builds, with the layer and its machines applied as the run applies them, and
    gives back, in the building's own cubes: big [w,d] when the layer is too big for a cell, clash [x,y,z] when a bridge
    runs into the layer's floor, and bridges, where the bridges to the neighbours lie. The layer is taken off again
    (storyEdit null) and nothing is kept. */
 function check(f,k){var C=window.CMS,SEED='story-1',pw=f&&f.page?pageWorld(f):null;if(pw){SEED=pw.seed;k=pw.k;}/* A BLANK PAGE: its own world of one cell */
  var ij=k.split(',').map(Number),r={big:null,clash:null,bridges:[],err:null},big=false,st=pt(f.start),gl=pt(f.goal);
  var lay=function(md,seed,i,j){if(seed!==SEED||i!==ij[0]||j!==ij[1])return;
   if(!md.place&&C.infinityPlace){var cp=JSON.parse(JSON.stringify(md));layer(cp,f);if(!C.infinityPlace(cp)){r.big=box(cp);big=true;return;}}
   layer(md,f);dress(md,f);var sc={},q;for(q in md.story)sc[q]=md.story[q];if(st)sc.start=st;if(gl)sc.goal=gl;if(f.model&&Array.isArray(f.model.tubes)&&f.model.tubes.length)sc.tubes=f.model.tubes;/* TUBES (the sandbox's Tube): the recipe's own (core infinityWindow, index gmTubeOwn) */
   monolith(sc,f.monolith,md);
   /* the machines the run leaves out, as its note says ("not played"): with why, so the page can mark them */
   var played=machines(md,f.machines,sc),moved=0,shr=null;
   r.unplayed=[];(f.machines||[]).forEach(function(e){var k=e.keys||{},why=null;
    if(k.shrink){if(played.indexOf(e.name)>=0&&!shr)shr=e.name;else why=sc.mir?'a shrinking-pad maze does not play in a mirror level':'one shrinking-pad maze plays in a level'+(shr?' (the '+shr+' already does)':'');}
    else if(UNPLAYED[e.name]||played.indexOf(e.name)<0)why='its setup was not found in the building';
    else if(MOVER[e.name]){if(moved++)why='one machine a level moves';}
    if(why)r.unplayed.push({name:e.name,at:e.at,why:why});});
   md.story=sc;md.sandbox='check';
   md.rooms.forEach(function(q){q.sbxAt=[q.x,q.y];});};
  try{grow(C,f,k,SEED);C.storyEdit(lay);var w=C.infinityWindow(SEED,ij[0],ij[1],'accessible',null,true,0),o=null;
   if(w&&!big){w.rooms.some(function(q){if(q.sbxAt){o=[q.x-q.sbxAt[0],q.y-q.sbxAt[1]];return true;}return false;});
    if(!o)r.err='the building was not found in its window';
    else{var hit=clash(w);if(hit){var p=hit.split(',').map(Number);r.clash=[p[0]-o[0],p[1]-o[1],p[2]];}
     /* every cube a bridge runs into, not only the first the run stops at: the page marks them all, to go */
     r.hits=clashAll(w).map(function(h){var q=h.split(',').map(Number);return [q[0]-o[0],q[1]-o[1],q[2]];});
     w.rooms.forEach(function(q){if(q.type==='bridge'&&(q.bk||q.of!=null))r.bridges.push({x:q.x-o[0],y:q.y-o[1],z:q.z,w:q.w,d:q.d});});
     r.locks=locks(C,w,o,f,k,SEED);/* WHAT OPENS THE MONOLITH */
     /* THE 3D VIEW (2026-11-19, owner: a 3D view of the building "with roof decisions"): the window the run would build,
        and where the building's own cubes start in it, for the page to draw with the game's buildScene and roofs */
     r.view={w:w,o:o};}}}
  catch(e){r.err=String(e&&e.message||e);}
  finally{C.storyEdit(null);if(C.storySpan)C.storySpan(SEED,k,null);}
  return r;}

 /* the note and the way back: black and white, faded in and out (no plain cuts) */
 var css='.sbxUI{position:fixed;z-index:60;font:600 11px/1 Archivo,"IBM Plex Sans",system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;'
  +'background:#000;color:#fff;border:1px solid #fff;opacity:0;transition:opacity .45s ease,transform .45s ease;transform:translateY(-4px);border-radius:0;min-height:0;box-shadow:none}'
  +'.sbxUI.sbxIn{opacity:1;transform:none}'
  +'#sbxBack{top:12px;left:12px;padding:9px 12px 8px;cursor:pointer}#sbxBack:hover,#sbxBack:focus-visible{background:#fff;color:#000;outline:none}'
  +'#sbxNote{top:12px;left:50%;margin-left:0;transform:translate(-50%,-4px);padding:9px 14px 8px;max-width:min(560px,calc(100vw - 32px));line-height:1.4;text-align:center;pointer-events:none}'
  +'#sbxNote.sbxIn{transform:translate(-50%,0)}';
 function ui(){if(document.getElementById('sbxBack'))return;var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var b=document.createElement('button');b.id='sbxBack';b.className='sbxUI';b.type='button';b.textContent='← Sandbox';b.title='Back to the sandbox (\\)';b.onclick=function(e){e.preventDefault();S.leave();};
  var t=document.createElement('div');t.id='sbxNote';t.className='sbxUI';document.body.appendChild(b);document.body.appendChild(t);
  requestAnimationFrame(function(){requestAnimationFrame(function(){b.classList.add('sbxIn');});});
  window.addEventListener('keydown',function(e){if(e.key==='\\'&&!e.repeat){e.preventDefault();S.leave();}},true);}
 function say(t,ms){var e=document.getElementById('sbxNote');if(!e)return;S.note=t;e.textContent=t;e.classList.add('sbxIn');clearTimeout(say.t);say.t=setTimeout(function(){e.classList.remove('sbxIn');},ms||6000);}

 /* api, from app/index.html's boot: cover() puts the iris over the page at once, start(ctx) starts the run under it (it
    opens when the building is built), iris(mode,then) is the game's own iris */
 S.check=check;
 if(!m)return;
 S.boot=function(api){S.api=api;api.cover();ui();
  var C=window.CMS,SEED='story-1',W=C&&C.storyWorld&&C.storyWorld(SEED),k=W&&S.name.indexOf('page-')!==0&&cellOf(W,S.name),c=k&&W.cells[k];
  /* A BLANK PAGE: its world is made from the file, so the file is read first */
  if(S.name.indexOf('page-')===0){if(!/^http/.test(location.protocol)){say('Sandbox: a page is read from the sandbox server · run node concepts/sandbox_server.cjs',12000);api.title();return;}
   fetch('/sandbox/'+S.name+'.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(f){var pw=pageWorld(f);
    if(!pw){say('Sandbox: sandbox/'+S.name+'.json is not a page',9000);api.title();return;}SEED=pw.seed;W=C.storyWorld(SEED);k=pw.k;c=pw.c;go(f);})
    .catch(function(){say('Sandbox: could not read sandbox/'+S.name+'.json',9000);api.title();});}
  else if(!c){say('Sandbox: no story building is called '+S.name,9000);api.title();return;}
  var go=function(f,why){var ij=k.split(',').map(Number),lay=null;
   if(f){var st=pt(f.start),gl=pt(f.goal);lay=function(md,seed,i,j){if(seed!==SEED||i!==ij[0]||j!==ij[1]||S.off)return;
     /* TOO BIG FOR A CELL (2026-11-19): a building stands at most INF_FIT a side (core.js infinityPlace: the cell and
        a cube of the gap each side); floors added past that leave it nowhere to stand and the run has no building. So
        the layer is tried on a copy first; one that does not fit is left off and the page says how big it came out */
     if(!md.place&&C.infinityPlace){var cp=JSON.parse(JSON.stringify(md));layer(cp,f);if(!C.infinityPlace(cp)){var b=box(cp);S.big=b;S.applied=null;return;}}
     S.big=null;S.applied=layer(md,f);S.applied.dress=dress(md,f);var sc={},q;for(q in md.story)sc[q]=md.story[q];/* a copy: the recipe in STORY_DATA is left as it is */if(st)sc.start=st;if(gl)sc.goal=gl;if(f.model&&Array.isArray(f.model.tubes)&&f.model.tubes.length)sc.tubes=f.model.tubes;/* TUBES (the sandbox's Tube): the recipe's own (core infinityWindow, index gmTubeOwn) */
     S.applied.mono=monolith(sc,f.monolith,md);S.applied.machines=machines(md,f.machines,sc);md.story=sc;md.sandbox=S.name;};}
   if(f)S.span=grow(C,f,k,SEED);/* THE ELASTIC GRID: its column and row first */
   C.storyEdit(lay);
   /* A DRY RUN (2026-11-19): a building over INF_CELL stands a cube out into the gap, where its bridges start. The
      window is made once before the run and the layer is left off if a bridge would run into one of its floors */
   if(lay){var w0=null;try{w0=C.infinityWindow(SEED,ij[0],ij[1],'accessible',null,true,0);}catch(e){}
    var cl=w0&&clash(w0);if(cl){S.off=cl;S.applied=null;S.big=null;C.storyEdit(lay);
     why=why||('Sandbox: a bridge of '+S.name+' would run into the layer\'s floor at '+cl+' · the level as it is, without the layer');}}
   /* the layer's machine that moves is this cell's for the run (one a cell: the first) */
   var mv=f&&(f.machines||[]).filter(function(e){return MOVER[e.name];})[0];if(mv&&api.mover)api.mover(k,MOVER[mv.name],SEED);
   try{api.start({type:'journey',inf:true,story:true,show:true,sandbox:S.name,v:2,seed:SEED,p:'accessible',i:ij[0],j:ij[1],from:null,t:0,bank:3,got:[],claimed:[],gotBy:{},seen:{},open:[k],sph:'held',th:(c.n|0)>3?1:0});}
   catch(e){C.storyEdit(null);say('Sandbox: '+S.name+' could not be built with this layer · '+(e&&e.message||e),12000);if(window.console)console.error(e);api.title();return;}
   if(S.big){var N=C.STORY_SPAN_MAX||C.INF_FIT||C.INF_CELL||13;why=why||('Sandbox: the layer makes '+S.name+' '+S.big[0]+' by '+S.big[1]+' cubes, and a building is at most '+N+' by '+N+' · the level as it is, without the layer');}
   /* what the run does not draw of the layer: doorways painted arched or plain, the machine cogs of old layers (dress) */
   var a=S.applied,ign=[];if(f){var pv=f.paint||{},np=Object.keys(pv).filter(function(q){return !finOk(pv[q]);}).length,nc=(f.props||[]).filter(function(p){return p.kind!=='column';}).length;
    if(np)ign.push(np+(np>1?' doorways':' doorway')+' painted');if(nc)ign.push(nc+(nc>1?' old machine cogs':' old machine cog'));}
   if(a&&a.dress&&(a.dress.paint||a.dress.columns))a.dressed=[[a.dress.paint,'painted wall'],[a.dress.columns,'column']].filter(function(p){return p[0];}).map(function(p){return p[0]+' '+p[1]+(p[0]>1?'s':'');}).join(', ');
   var ms=f?(f.machines||[]):[],mun=ms.filter(function(e){return UNPLAYED[e.name]||(a&&a.machines&&a.machines.indexOf(e.name)<0);}).map(function(e){return 'the '+e.name;}),
    mex=ms.filter(function(e){return MOVER[e.name];}).slice(1).map(function(e){return 'the '+e.name+' (one machine a level moves)';});
   if(mun.length||mex.length)ign=ign.concat(mun,mex);
   say(why||((a&&a.copy?'Sandbox copy · ':'Sandbox layer · ')+S.name+(a?(a.copy?'':' · '+[[a.walls,'wall'],[a.rooms,'room'],[a.links,'stair'],[a.cut,'cut'],[a.holes,'hole']].filter(function(p){return p[0];}).map(function(p){return p[0]+' '+p[1]+(p[0]===1||p[1]==='cut'?'':'s');}).join(', '))+(a.machines&&a.machines.length?' · '+a.machines.join(', '):'')+(a.dressed?' · '+a.dressed:'')+(a.mono?' · '+a.mono:''):'')+(ign.length?' · not played: '+ign.join(', '):'')),why?10000:6500);};
  if(S.name.indexOf('page-')===0)return;/* A BLANK PAGE: read above */
  if(!/^http/.test(location.protocol)){go(null,'Sandbox: the game was opened from disk, so the layer cannot be read. Run node concepts/sandbox_server.cjs and open http://localhost:5873/app/index.html#sandbox='+S.name);return;}
  fetch('/sandbox/'+S.name+'.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(f){
   if(!f){go(null,'Sandbox: sandbox/'+S.name+'.json is not saved yet · the level as it is');return;}
   if(f.seed!==c.seed){go(null,'Sandbox: the file is for seed '+f.seed+', the level is seed '+c.seed+' · the layer is left alone');return;}
   if(f.cell&&f.cell!==k){go(null,'Sandbox: the file is for cell '+f.cell+', not '+k+' · the layer is left alone');return;}
   go(f);}).catch(function(){go(null,'Sandbox: could not read sandbox/'+S.name+'.json · the level as it is');});};

 S.leave=function(){if(S.gone)return;S.gone=true;var to=S.back;
  document.querySelectorAll('.sbxUI').forEach(function(e){e.classList.remove('sbxIn');});
  if(S.api&&S.api.iris)S.api.iris('shut',function(){location.href=to;});else location.href=to;};
})();
