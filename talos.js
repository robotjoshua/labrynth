/* TALOS, THE WALKER ON THE RIM (2026-11-26). Owner, of concepts/LABRYNTH_first_automata.html section 01: "BUILD THIS IN A
   SESSION WITH DETAILED TALOS". The myth: Hephaestus made him of bronze to guard Crete; he walked round the island three
   times a day; he had one vein, from his neck to his ankle, shut at the heel by a nail. Here the sphere is what runs in
   that vein.

   This file is his body, his round and his fire, and nothing of the game's rules: the page (index.html TALOS, GM_TAL)
   keeps his state, the sphere, the sounds and the bars round his feet, and asks this file for a pose and a drawing.

     LAB_TALOS.S                      how many cubes one of his own units is (he is drawn 1.09 units to his crown)
     LAB_TALOS.path(cx,cy,h,r)        his round: a square with round corners, walked with its middle on his right hand
     LAB_TALOS.walk(pa,home,s,hs,o)   where he and his two feet are when he has come s along it: every foot is planted
                                      at a fixed place and stays there until it is lifted, so nothing slides
     LAB_TALOS.rig(q)                 the pose: every part's place, the vein's course, the socket, the eyes
     LAB_TALOS.veinAt(R,u)            a point of the vein, 0 at the heel, 1 at the neck
     LAB_TALOS.draw(D,R,o)            the drawing, into the page's buffers: D.vs bronze (the machines' black), D.vw stone
                                      (the page's colour), D.vl lines, D.vi what is lit
     LAB_TALOS.bowl(D,c,r,eye)        a bronze bowl on a stem, its foot at c
     LAB_TALOS.fire(D,c,sz,f,t,sd)    a fire: a few leaves of white line, moving by themselves

   HOW HE IS DRAWN. As the game's machines are: a black body and pale lines. He is round, so his lines are of two kinds.
   A rim is the edge of a real step (a ring, a rolled lip, a pin's head) and is part of the solid. An outline is where a
   round limb turns away from the eye, worked out each frame for the eye that is looking (sil), since a round body has
   no edge of its own to draw. No line lies on a face: every mark on him is a solid, a step or a hole.
   Every part is rigid and is made once (its points in its own frame), then placed by the pose.

   THE OLD RULES (concepts/LABRYNTH_ancient_machines.html): his motive power is seen (the sphere, climbing the vein); his
   eyes are lamps behind two almond openings; his joints are pins; his shapes are a bronze-founder's: round tapered limbs,
   a cuirass with a disc on the chest, a kilt of hanging straps, greaves, sandals, a helmet with cheek pieces, a nasal and
   a fan crest cut into feathers. Bronze is black, stone (the nail) is the page's colour.

   His own frame: x to his left, y to his back, z up, the ground under the middle of his hips at 0. His right heel has
   the socket and the nail; the vein runs up the outside of his right leg and his back to the nape of his neck */
(function(){
'use strict';
var PI=Math.PI,TAU=2*PI,S=2.2/* his crown is two and a half cubes up */,DL=.0034/S/* how far a line stands off its solid */,RIM=Math.cos(40*PI/180)/* a turn sharper than this is a step, and has a rim */;
var AH=.062/* the ankle over the ground */,LL=.235/* a thigh, a shin */,UA=.2,FA=.185/* an upper arm, a forearm */;
function ad(p,a,s){return[p[0]+a[0]*s,p[1]+a[1]*s,p[2]+a[2]*s];}
function sb(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function dt(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function cr(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function nz(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}
function sm(k){k=k<0?0:k>1?1:k;return k*k*(3-2*k);}
/* a frame: where it is and its three axes, in the frame of whatever holds it */
function F(o,X,Y,Z){return{o:o,X:X||[1,0,0],Y:Y||[0,1,0],Z:Z||[0,0,1]};}
var I0=F([0,0,0]);
function fp(f,p){return[f.o[0]+f.X[0]*p[0]+f.Y[0]*p[1]+f.Z[0]*p[2],f.o[1]+f.X[1]*p[0]+f.Y[1]*p[1]+f.Z[1]*p[2],f.o[2]+f.X[2]*p[0]+f.Y[2]*p[1]+f.Z[2]*p[2]];}
function fv(f,d){return[f.X[0]*d[0]+f.Y[0]*d[1]+f.Z[0]*d[2],f.X[1]*d[0]+f.Y[1]*d[1]+f.Z[1]*d[2],f.X[2]*d[0]+f.Y[2]*d[1]+f.Z[2]*d[2]];}
function fmul(a,b){return F(fp(a,b.o),fv(a,b.X),fv(a,b.Y),fv(a,b.Z));}
function finv(f,p){var d=sb(p,f.o);return[dt(d,f.X)/dt(f.X,f.X),dt(d,f.Y)/dt(f.Y,f.Y),dt(d,f.Z)/dt(f.Z,f.Z)];}
/* a frame at o whose Z runs along z, its Y as near to ref as it can be */
function axisF(o,z,ref){var Z=nz(z),X=cr(ref||[0,1,0],Z);if(Math.hypot(X[0],X[1],X[2])<1e-4)X=cr([1,0,0],Z);X=nz(X);return F(o,X,cr(Z,X),Z);}
function rotZ(a){var c=Math.cos(a),s=Math.sin(a);return F([0,0,0],[c,s,0],[-s,c,0],[0,0,1]);}
/* tipped forward by a: its top leans to the front (the front is -y) */
function rotX(a){var c=Math.cos(a),s=Math.sin(a);return F([0,0,0],[1,0,0],[0,c,s],[0,-s,c]);}

/* ---------- a part: bronze (s), stone (w), lines (l), and the round solids whose outline is worked out for the eye (sil) ---------- */
function Part(){this.s=[];this.w=[];this.l=[];this.sil=[];}
function tri(to,a,b,c){to.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);}
function quad(to,a,b,c,d){tri(to,a,b,c);tri(to,a,c,d);}
function line(P,a,b){P.l.push(a[0],a[1],a[2],b[0],b[1],b[2]);}
/* A TURNED SOLID about the Z of frame f. pr: its profile, [radius, height] from its foot to its top with the outside on
   the right hand (so an inner wall is written top to bottom). An end with a radius is shut by a flat face unless open.
   n sides; sx, sy make it an oval; a0, a1 a part of the way round only (then loop says the profile is a closed section);
   w: stone. A rim is drawn at every step of the profile */
function lathe(P,f,pr,o){o=o||{};var n=o.n||14,sx=o.sx||1,sy=o.sy||1,full=o.a0==null,a0=full?0:o.a0,a1=full?TAU:o.a1,to=o.w?P.w:P.s,m=pr.length,loop=!!o.loop,ms=loop?m:m-1,i,j,E=1e-9,
  pt=function(r,z,a){return fp(f,[sx*r*Math.cos(a),sy*r*Math.sin(a),z]);},an=function(j){return a0+(a1-a0)*j/n;};
 for(i=0;i<ms;i++){var A=pr[i],B=pr[(i+1)%m];if(A[0]<=E&&B[0]<=E)continue;for(j=0;j<n;j++){var p=an(j),q=an(j+1);
   if(A[0]<=E)tri(to,pt(0,A[1],p),pt(B[0],B[1],q),pt(B[0],B[1],p));else if(B[0]<=E)tri(to,pt(A[0],A[1],p),pt(A[0],A[1],q),pt(0,B[1],p));else quad(to,pt(A[0],A[1],p),pt(A[0],A[1],q),pt(B[0],B[1],q),pt(B[0],B[1],p));}}
 var cap0=!loop&&!o.open&&pr[0][0]>E,cap1=!loop&&!o.open&&pr[m-1][0]>E;
 [[cap0,0],[cap1,m-1]].forEach(function(c){if(!c[0])return;var q=pr[c[1]],ce=fp(f,[0,0,q[1]]);for(j=0;j<n;j++)tri(to,ce,pt(q[0],q[1],an(j)),pt(q[0],q[1],an(j+1)));});
 if(!full)[a0,a1].forEach(function(a){var cx=0,cz=0;pr.forEach(function(q){cx+=q[0]/m;cz+=q[1]/m;});var ce=pt(cx,cz,a);for(i=0;i<m;i++){var A=pr[i],B=pr[(i+1)%m];tri(to,ce,pt(A[0],A[1],a),pt(B[0],B[1],a));}});
 var sn=[],vn=[];for(i=0;i<ms;i++){var A2=pr[i],B2=pr[(i+1)%m],dr=B2[0]-A2[0],dz=B2[1]-A2[1],l=Math.hypot(dr,dz)||1;sn.push([dz/l,-dr/l]);}
 /* at each point of the profile: is it a step (a rim), and if it only bends, the one way out the stretches on both sides share */
 for(i=0;i<m;i++){var na=loop?sn[(i+m-1)%m]:i>0?sn[i-1]:cap0?[0,-1]:null,nb=loop?sn[i%ms]:i<m-1?sn[i]:cap1?[0,1]:null,st=!!(na&&nb)&&na[0]*nb[0]+na[1]*nb[1]<=RIM,vx=na&&nb?na[0]+nb[0]:0,vz=na&&nb?na[1]+nb[1]:0,vl=Math.hypot(vx,vz)||1;
  vn.push(na&&nb&&!st&&pr[i][0]>E?[vx/vl,vz/vl]:null);if(!st||pr[i][0]<=E||o.rim===false)continue;var r=pr[i][0]+DL*vx/vl,z=pr[i][1]+DL*vz/vl,pv=null;
  for(j=0;j<=n;j++){var q2=pt(r,z,an(j));if(pv)line(P,pv,q2);pv=q2;}}
 if(!full&&o.rim!==false)[a0,a1].forEach(function(a,k){var da=(k?1:-1)*DL/Math.max(.02,pr[0][0]);for(i=0;i<m;i++){var A3=pr[i],B3=pr[(i+1)%m];line(P,pt(A3[0]+DL*.5,A3[1],a+da),pt(B3[0]+DL*.5,B3[1],a+da));}});
 if(full&&o.sil!==false)P.sil.push({f:f,pr:pr,sx:sx,sy:sy,loop:loop,sn:sn,vn:vn});}
/* a box in frame f: its middle and its three half sizes; every edge is a line */
function box(P,f,c,h,o){var p=function(i,j,k,e){return fp(f,[c[0]+i*(h[0]+e),c[1]+j*(h[1]+e),c[2]+k*(h[2]+e)]);},to=o&&o.w?P.w:P.s,s=[-1,1],i,j;
 quad(to,p(-1,-1,-1,0),p(1,-1,-1,0),p(1,1,-1,0),p(-1,1,-1,0));quad(to,p(-1,-1,1,0),p(1,-1,1,0),p(1,1,1,0),p(-1,1,1,0));quad(to,p(-1,-1,-1,0),p(1,-1,-1,0),p(1,-1,1,0),p(-1,-1,1,0));
 quad(to,p(-1,1,-1,0),p(1,1,-1,0),p(1,1,1,0),p(-1,1,1,0));quad(to,p(-1,-1,-1,0),p(-1,1,-1,0),p(-1,1,1,0),p(-1,-1,1,0));quad(to,p(1,-1,-1,0),p(1,1,-1,0),p(1,1,1,0),p(1,-1,1,0));
 if(o&&o.rim===false)return;for(i=0;i<2;i++)for(j=0;j<2;j++){line(P,p(-1,s[i],s[j],DL),p(1,s[i],s[j],DL));line(P,p(s[i],-1,s[j],DL),p(s[i],1,s[j],DL));line(P,p(s[i],s[j],-1,DL),p(s[i],s[j],1,DL));}}
/* a block from a to b, hx and hy its half sizes across */
function seg(P,a,b,hx,hy,ref){var d=sb(b,a),l=Math.hypot(d[0],d[1],d[2]);box(P,axisF(ad(a,d,.5),d,ref),[0,0,0],[hx,hy,l/2]);}
/* a solid of eight corners: four below, the four over them */
function hexa(P,q){var c=[0,0,0],i;q.forEach(function(p){c=ad(c,p,1/8);});var to=P.s,e=function(p){return ad(p,nz(sb(p,c)),DL*1.7);};
 quad(to,q[0],q[1],q[2],q[3]);quad(to,q[4],q[5],q[6],q[7]);for(i=0;i<4;i++){var j=(i+1)%4;quad(to,q[i],q[j],q[j+4],q[i+4]);line(P,e(q[i]),e(q[j]));line(P,e(q[i+4]),e(q[j+4]));line(P,e(q[i]),e(q[i+4]));}}
/* a flat shape with a thickness: poly in the frame's x and y, from z0 to z1. Its outline is drawn on both faces, and an
   upright line where it turns a corner */
function prism(P,f,poly,z0,z1,o){var n=poly.length,cx=0,cy=0,i,to=o&&o.w?P.w:P.s;poly.forEach(function(q){cx+=q[0]/n;cy+=q[1]/n;});
 var p=function(q,z){return fp(f,[q[0],q[1],z]);},e=function(q,z){var dx=q[0]-cx,dy=q[1]-cy,l=Math.hypot(dx,dy)||1;return fp(f,[q[0]+dx/l*DL,q[1]+dy/l*DL,z+(z>=z1?DL:-DL)]);};
 for(i=0;i<n;i++){var a=poly[i],b=poly[(i+1)%n],c=poly[(i+n-1)%n];tri(to,p([cx,cy],z0),p(a,z0),p(b,z0));tri(to,p([cx,cy],z1),p(a,z1),p(b,z1));quad(to,p(a,z0),p(b,z0),p(b,z1),p(a,z1));
  line(P,e(a,z0),e(b,z0));line(P,e(a,z1),e(b,z1));
  var ux=a[0]-c[0],uy=a[1]-c[1],wx=b[0]-a[0],wy=b[1]-a[1],cs=(ux*wx+uy*wy)/((Math.hypot(ux,uy)||1)*(Math.hypot(wx,wy)||1));if(cs<.8)line(P,e(a,z0),e(a,z1));}}
/* the radius of a profile at a height */
function prAt(pr,z){for(var i=0;i<pr.length-1;i++){var A=pr[i],B=pr[i+1];if(z>=A[1]&&z<=B[1]&&B[1]>A[1])return A[0]+(B[0]-A[0])*(z-A[1])/(B[1]-A[1]);}return z<pr[0][1]?pr[0][0]:pr[pr.length-1][0];}

/* ---------- his parts ---------- */
var PARTS={},AXX=function(o){return axisF(o,[1,0,0],[0,0,1]);}/* a frame whose Z runs across him */,AXF=function(o){return axisF(o,[0,-1,0],[0,0,1]);}/* and one whose Z runs out of his front */;
function part(k,mk){return PARTS[k]||(PARTS[k]=mk());}
/* THE SOCKET in his right heel, in the foot's own frame: its middle, the way out of it, how far the nail is drawn */
var SOCK={c:[-.037,.041,.04],out:nz([-1,.42,0]),ri:.021,ro:.031,slide:.07};
function sockF(){return axisF(SOCK.c,SOCK.out,[0,0,1]);}/* its Y is up */
/* A FOOT, on its sandal. sd -1 his right, with the socket: a collar of two steps round a round opening on the outside of
   the heel, and under it the sill the nail is drawn out along */
function mkFoot(sd){var P=new Part(),inn=-sd,c=inn*.0535,tw=[.026,.019,.018,.017,.015],tl=[.027,.025,.023,.02,.016],i;
 prism(P,I0,[[-.05,.072],[.05,.072],[.061,.03],[.063,-.07],[.046,-.12],[0,-.134],[-.046,-.12],[-.063,-.07],[-.061,.03]],0,.014);/* the sole */
 lathe(P,F([0,.022,0]),[[.04,.014],[.045,.03],[.04,.052],[.034,.068]],{n:14,sy:1.12,open:true});/* the heel */
 hexa(P,[[-.046,.012,.014],[.046,.012,.014],[.052,-.106,.014],[-.052,-.106,.014],[-.036,.012,.064],[.036,.012,.064],[.05,-.106,.032],[-.05,-.106,.032]]);/* the instep */
 for(i=0;i<5;i++){var w=tw[i],x=c-inn*w/2;box(P,I0,[x,-.106-tl[i]/2,.0225],[w/2,tl[i]/2,.0085]);c-=inn*(w+.003);}/* five toes, the great toe inside */
 box(P,I0,[0,-.05,.033],[.0545,.009,.0215]);box(P,I0,[0,-.093,.0265],[.0555,.0065,.0135]);/* two straps over the foot */
 lathe(P,F([0,.022,0]),[[.043,.036],[.049,.036],[.049,.047],[.043,.047]],{n:14,sy:1.12,open:true});/* and one round the heel */
 lathe(P,I0,[[.036,.056],[.042,.056],[.042,.072],[.036,.072]],{n:14,open:true});/* the ankle's ring */
 if(sd<0){var f=sockF();
  lathe(P,f,[[.039,-.014],[.039,-.002],[SOCK.ro,-.002],[SOCK.ro,.012],[SOCK.ri,.012],[SOCK.ri,-.012]],{n:16,open:true});/* the collar: a flange, a lip, the opening */
  box(P,f,[0,-.025,.042],[.012,.003,.044]);box(P,f,[0,-.021,.0835],[.012,.007,.0028]);/* the sill, and the stop at its end */}
 return P;}
/* THE NAIL, of stone: a shank, a shoulder, a round head with a boss. Its own Z runs out of the socket */
function mkNail(){var P=new Part();lathe(P,I0,[[.018,-.024],[.018,.004],[.025,.004],[.025,.011],[.031,.011],[.031,.019],[.022,.025],[.009,.025],[.009,.029],[0,.031]],{n:14,w:1});return P;}
/* A SHIN in its greave: the knee is at 0, the ankle LL down. The greave is a sleeve with a rolled lip at each end and a
   round cap over the knee; the knee's pin goes through, a head on each side */
function mkShin(){var P=new Part(),f=F([0,.004,0]),o={n:14,sy:1.1},oo={n:14,sy:1.1,open:true},fx=AXX([0,.002,0]);
 lathe(P,f,[[.031,-LL-.012],[.034,-.19],[.045,-.115],[.05,-.07],[.047,-.025],[.043,.004]],o);
 lathe(P,f,[[.036,-.209],[.044,-.209],[.044,-.197],[.036,-.197]],oo);
 lathe(P,f,[[.04,-.197],[.052,-.115],[.0565,-.07],[.054,-.034]],oo);
 lathe(P,f,[[.049,-.035],[.059,-.035],[.059,-.023],[.049,-.023]],oo);
 lathe(P,AXF([0,-.05,-.006]),[[.037,0],[.037,.009],[.03,.017],[.016,.025],[0,.028]],{n:14});
 lathe(P,fx,[[.036,-.05],[.036,.05]],{n:14});
 [-1,1].forEach(function(s){lathe(P,AXX([s*.05,.002,0]),s>0?[[.017,0],[.017,.009]]:[[.017,-.009],[.017,0]],{n:16});});
 return P;}
function mkThigh(){var P=new Part();lathe(P,F([0,.003,0]),[[.046,-LL-.004],[.05,-.2],[.061,-.12],[.066,-.05],[.063,0],[.05,.022]],{n:14,sy:1.08});return P;}
/* THE HIPS: what is under the kilt, the belt, and the round clasp at its front (three steps and a hole) */
var KR=.146,KS=.84/* the kilt's oval: how wide, how deep to wide */;
function mkPelvis(){var P=new Part();
 lathe(P,I0,[[.166,.436],[.16,.48],[.134,.6]],{n:22,sy:KS,rim:false});
 lathe(P,I0,[[.139,.586],[.152,.586],[.152,.62],[.139,.62]],{n:22,sy:KS,open:true});
 lathe(P,AXF([0,-.152*KS,.603]),[[.038,-.004],[.038,.006],[.026,.006],[.026,.012],[.011,.012],[.011,.004]],{n:16});
 return P;}
/* A STRAP of the kilt, hung by its top: a tongue with a point */
function mkStrap(len,w){var P=new Part();prism(P,F([0,0,0],[1,0,0],[0,0,1],[0,1,0]),[[-w,0],[w,0],[w,-len+.024],[0,-len],[-w,-len+.024]],-.004,.004);return P;}
/* THE CUIRASS, from the waist (0) to the neck: a rolled lip at the waist, the chest, the shoulders; a ring at the neck
   and the neck in it; over each shoulder a strap, the two meeting at a ring on the chest */
var TPR=[[.134,-.012],[.142,0],[.1445,.012],[.138,.021],[.15,.08],[.176,.16],[.185,.2],[.178,.24],[.155,.27],[.1,.29],[.064,.298]],TS=.8;
function mkTorso(){var P=new Part();
 lathe(P,I0,TPR,{n:24,sy:TS});
 lathe(P,I0,[[.058,.29],[.071,.29],[.071,.305],[.058,.305]],{n:16,open:true});
 lathe(P,I0,[[.047,.29],[.047,.352]],{n:14,open:true});
 [-1,1].forEach(function(s){var a=[[.66,.262],[.4,.218],[.13,.176]].map(function(q){return torsoAt(s*q[0],q[1],.0035);}),i;for(i=0;i<2;i++)seg(P,a[i],a[i+1],.013,.0035,[Math.sin(s*.4),-Math.cos(s*.4),.25]);});
 lathe(P,AXF([0,-.1395,.166]),[[.03,0],[.03,.01],[.017,.01],[.017,.003]],{n:16});
 return P;}
/* a point on the cuirass: az round it from his front (to his left is positive), z above the waist, out how far off it */
function torsoAt(az,z,out){var r=prAt(TPR,z)+(out||0);return[r*Math.sin(az),-TS*r*Math.cos(az),z];}
/* AN UPPER ARM: the round of the shoulder, the head of its pin on the outside, the arm */
function mkUpper(sd){var P=new Part();
 lathe(P,I0,[[.03,-.06],[.046,-.04],[.053,-.012],[.05,.015],[.038,.036],[.018,.05],[0,.053]],{n:16});
 lathe(P,axisF([sd*.05,0,-.004],[sd,0,0],[0,0,1]),[[.016,0],[.016,.006],[.009,.011],[0,.0125]],{n:16});
 lathe(P,F([sd*.004,0,0]),[[.036,-UA-.004],[.039,-.15],[.046,-.09],[.045,-.04],[.04,.004]],{n:14,sy:1.05});return P;}
/* A FOREARM and its hand: the elbow's pin, the arm, a bracer with rolled lips, a palm, four fingers of two joints and a thumb */
function mkFore(sd){var P=new Part(),c=-sd/* the way the fingers curl: to his thigh */,i,z=-FA;
 lathe(P,AXX([0,0,0]),[[.03,-.038],[.03,.038]],{n:14});
 [-1,1].forEach(function(s){lathe(P,AXX([s*.038,0,0]),s>0?[[.013,0],[.013,.007]]:[[.013,-.007],[.013,0]],{n:14});});
 lathe(P,I0,[[.026,-FA-.004],[.029,-.15],[.037,-.07],[.037,-.02],[.034,.004]],{n:14});
 lathe(P,I0,[[.031,-.169],[.038,-.169],[.038,-.158],[.031,-.158]],{n:14,open:true});
 lathe(P,I0,[[.034,-.158],[.0435,-.08],[.0435,-.052]],{n:14,open:true});
 lathe(P,I0,[[.04,-.053],[.048,-.053],[.048,-.042],[.04,-.042]],{n:14,open:true});
 box(P,I0,[0,0,z-.03],[.011,.024,.027]);
 for(i=0;i<4;i++){var y=-.0165+i*.011,l=i===0||i===3?.9:1;seg(P,[0,y,z-.055],[c*.007,y,z-.055-.027*l],.0055,.0047,[0,1,0]);seg(P,[c*.007,y,z-.055-.027*l],[c*.021,y,z-.055-.044*l],.005,.0045,[0,1,0]);}
 seg(P,[c*.004,-.024,z-.018],[c*.013,-.037,z-.044],.0062,.0055,[1,0,0]);seg(P,[c*.013,-.037,z-.044],[c*.021,-.039,z-.063],.0056,.005,[1,0,0]);
 return P;}
/* THE HELMET, in the head's frame (0 where the neck turns). A bell that comes down over the whole head, a rolled lip at
   its foot; two cheek pieces standing proud on its front with the slot of the mouth between them; a nasal; a brow over
   the eyes; a guard flaring out behind the neck; on its top a ridge, and in the ridge the fan, cut into nine feathers.
   The eyes are two almond openings: their rims are drawn here, their light by the pose (eyes) */
var HPR=[[.07,-.014],[.0795,-.014],[.0795,-.004],[.074,0],[.078,.03],[.088,.06],[.092,.09],[.09,.125],[.076,.158],[.046,.182],[0,.193]],HX=.93,HY=1.07,EYE={az:.42,z:.103,w:.23,h:.0135};
function headAt(az,z,out){var r=prAt(HPR,z)+(out||0);return[HX*r*Math.sin(az),-HY*r*Math.cos(az),z];}
function almond(sd,k,out){var a=[],n=7,i;for(i=0;i<2*n;i++){var up=i<n,x=up?-1+2*i/n:1-2*(i-n)/n;a.push(headAt(sd*EYE.az+EYE.w*k*x,EYE.z+sd*x*.003+EYE.h*k*Math.pow(1-x*x,.85)*(up?1:-1),out));}return a;}/* two arcs that meet in a point at each end, the outer end a little high */
function mkHead(){var P=new Part(),o={sx:HX,sy:HY},fr=-PI/2,i,j;
 lathe(P,I0,[[.045,-.05],[.045,.02]],{n:14,open:true});
 lathe(P,I0,HPR,{n:24,sx:HX,sy:HY});
 lathe(P,I0,[[.074,.014],[.104,-.022],[.109,-.015],[.081,.02]],{n:14,sx:HX,sy:HY,a0:PI/2-1.2,a1:PI/2+1.2,loop:true,open:true});
 [-1,1].forEach(function(s){var b0=fr+s*.17,b1=fr+s*1.02;lathe(P,I0,[[.075,-.018],[.083,-.02],[.0945,.064],[.088,.068]],{n:8,sx:HX,sy:HY,a0:Math.min(b0,b1),a1:Math.max(b0,b1),loop:true,open:true});});
 lathe(P,I0,[[.089,.123],[.0975,.123],[.0975,.134],[.089,.134]],{n:10,sx:HX,sy:HY,a0:fr-.78,a1:fr+.78,loop:true,open:true});
 box(P,I0,[0,-HY*.0915-.002,.094],[.0068,.0065,.029]);
 [-1,1].forEach(function(s){var a=almond(s,1,DL*1.4);for(i=0;i<a.length;i++)line(P,a[i],a[(i+1)%a.length]);});
 /* the crest: a point of it at t of its way from over the brow to behind the neck, r from the bell's middle */
 var cz=.092,N=54,cp=function(t,r,x){var a=-.62+2.62*t;return[x,.004+r*Math.sin(a)*1.05,cz+r*Math.cos(a)];},
  rO=function(t){var e=Math.min(1,t/.05,(1-t)/.05),nt=1-Math.abs(Math.sin(9*PI*t));return .086+(.074-.034*nt*nt*nt)*(.35+.65*sm(e));};
 for(i=0;i<N;i++){var t0=i/N,t1=(i+1)/N;[-1,1].forEach(function(s){quad(P.s,cp(t0,.084,s*.0125),cp(t1,.084,s*.0125),cp(t1,.111,s*.0125),cp(t0,.111,s*.0125));line(P,cp(t0,.111+DL*2,s*(.0125+DL*2)),cp(t1,.111+DL*2,s*(.0125+DL*2)));
   quad(P.s,cp(t0,.1,s*.0055),cp(t1,.1,s*.0055),cp(t1,rO(t1),s*.0055),cp(t0,rO(t0),s*.0055));line(P,cp(t0,rO(t0)+DL,s*(.0055+DL)),cp(t1,rO(t1)+DL,s*(.0055+DL)));});
  quad(P.s,cp(t0,.111,-.0125),cp(t1,.111,-.0125),cp(t1,.111,.0125),cp(t0,.111,.0125));quad(P.s,cp(t0,rO(t0),-.0055),cp(t1,rO(t1),-.0055),cp(t1,rO(t1),.0055),cp(t0,rO(t0),.0055));}
 [0,1].forEach(function(t){quad(P.s,cp(t,.084,-.0125),cp(t,.084,.0125),cp(t,.111,.0125),cp(t,.111,-.0125));quad(P.s,cp(t,.1,-.0055),cp(t,.1,.0055),cp(t,rO(t),.0055),cp(t,rO(t),-.0055));[-1,1].forEach(function(s){line(P,cp(t,.084,s*(.0125+DL)),cp(t,.111+DL,s*(.0125+DL)));line(P,cp(t,.111,s*(.0055+DL)),cp(t,rO(t)+DL,s*(.0055+DL)));});});
 return P;}
/* A BOWL for a fire, one unit wide at its lip's radius: a stepped foot, a tall stem with a knop, the bowl with a rolled
   lip, its inside, and a ring handle each side. BOWLZ: the floor of its inside, where the fire stands */
var BOWLZ=1.4;
function mkBowl(){var P=new Part(),d0=DL;DL=.013;/* its lines stand off it in its own measure (a unit is its lip's radius) */
 lathe(P,I0,[[.5,0],[.5,.08],[.34,.08],[.2,.2],[.15,.5],[.17,.6],[.27,.63],[.27,.71],[.17,.74],[.14,1.0],[.2,1.24],[.56,1.34],[.87,1.52],[1,1.81],[1.05,1.85],[1.05,1.92],[.96,1.92],[.8,1.59],[.45,1.43],[0,1.39]],{n:14});
 [-1,1].forEach(function(s){lathe(P,axisF([s*1.13,0,1.69],[0,1,0],[0,0,1]),[[.15,-.03],[.15,.03],[.095,.03],[.095,-.03]],{n:8,open:true,loop:true});});
 DL=d0;return P;}

/* ---------- his round and his walk ---------- */
/* THE ROUND: a square with round corners, its middle (cx,cy), half its side h, its corners' radius r; walked with the
   middle on his right. at(s): where he is, and the way he faces, s along it (it goes round for as long as s grows) */
function path(cx,cy,h,r){var a=h-r,q=PI/2*r,pc=[['l',[cx,cy+h],[1,0],a],['a',[cx+a,cy+a],PI/2,q],['l',[cx+h,cy+a],[0,-1],2*a],['a',[cx+a,cy-a],0,q],['l',[cx+a,cy-h],[-1,0],2*a],['a',[cx-a,cy-a],-PI/2,q],['l',[cx-h,cy-a],[0,1],2*a],['a',[cx-a,cy+a],-PI,q],['l',[cx-a,cy+h],[1,0],a]],L=8*a+4*q;
 return{L:L,c:[cx,cy],at:function(s){var lap=Math.floor(s/L),u=s-lap*L,th=-lap*TAU,i;for(i=0;i<pc.length;i++){var p=pc[i];if(u<=p[3]||i===pc.length-1){if(p[0]==='l')return{x:p[1][0]+p[2][0]*u,y:p[1][1]+p[2][1]*u,th:th};var ph=p[2]-u/r;return{x:p[1][0]+r*Math.cos(ph),y:p[1][1]+r*Math.sin(ph),th:th-u/r};}u-=p[3];if(p[0]==='a')th-=PI/2;}}};}
/* THE WALK. His feet are planted hs apart along the round, right and left in turn, and a foot stays where it is planted
   until the other has taken his weight; then it is lifted, carried and set down two plants on. So the pose is a
   matter of s alone: asleep he stands in the stride he will walk off in, his right foot behind (the heel with the nail).
   o: dd how much of a step both feet are down, lift how high a foot is carried (his units).
   A foot: p where it is, lift, pit how far its toes point down, yaw the way it points, v how far through its step it is
   (0 planted), next where it will come down */
function walk(pa,home,s,hs,o){var b=pa.at(s),lat=.1*S,x=(s-home)/hs,
  plant=function(a,sd){var p=pa.at(a);return[p.x-sd*Math.sin(p.th)*lat,p.y+sd*Math.cos(p.th)*lat,p.th];},
  foot=function(sd){var b0=home+(sd<0?-.5:.5)*hs,c=(s-b0)/(2*hs)+.25,n=Math.floor(c+1e-9),f=c-n,a=b0+2*n*hs,A=plant(a,sd),B=plant(a+2*hs,sd);
   if(f<=.5)return{p:[A[0],A[1]],lift:0,pit:0,yaw:A[2],v:0,next:B};
   var u=(f-.5)*2,v=Math.max(0,Math.min(1,(u-o.dd)/(1-2*o.dd))),e=sm(v);
   return{p:[A[0]+(B[0]-A[0])*e,A[1]+(B[1]-A[1])*e],lift:o.lift*S*Math.sin(PI*Math.pow(v,.85)),pit:v<.6?.36*Math.sin(PI*v/.6):-.18*Math.sin(PI*(v-.6)/.4),yaw:A[2]+(B[2]-A[2])*e,v:v,u:u,next:B};};
 return{x:b.x,y:b.y,th:b.th,fl:foot(1),fr:foot(-1),bob:-.011*Math.cos(TAU*x),sway:.024*Math.sin(PI*x),twist:.07*Math.cos(PI*x),arm:Math.cos(PI*x)};}

/* ---------- the pose ---------- */
/* the knee between a hip and an ankle, bent to the front */
function knee(h,a,pole){var d=sb(a,h),L=Math.min(2*LL-.002,Math.hypot(d[0],d[1],d[2])),u=nz(d),x=L/2,hh=Math.sqrt(Math.max(0,LL*LL-x*x)),pp=nz(sb(pole,[u[0]*dt(pole,u),u[1]*dt(pole,u),u[2]*dt(pole,u)]));return ad(ad(h,u,x),pp,hh);}
/* q: x, y, z where the ground under his hips is; th the way he faces; fl, fr his feet (walk's); bob, sway, twist, arm
   (walk's); awake 0 to 1 (how much his arms swing); lean; yaw, bow his head; nail 0 in to 1 drawn; br a breath;
   kick how far the kilt is thrown (0 to 1). Gives every part's frame in his own units, and in the world: W his frame,
   vein and vn (its points and the way out of him at each), sock (its middle, its mouth, the way out), eyes, head */
function rig(q){var st=Math.sin(q.th),ct=Math.cos(q.th),W=F([q.x,q.y,q.z],[-st*S,ct*S,0],[-ct*S,-st*S,0],[0,0,S]),
  toU=function(p,z){var dx=p[0]-q.x,dy=p[1]-q.y;return[(-st*dx+ct*dy)/S,(-ct*dx-st*dy)/S,(z||0)/S];},
  br=q.br||0,hz=.52+(q.bob||0)/* his hips: high enough that his legs are nearly straight, as a statue's are */,sw=q.sway||0,tw=q.twist||0,parts=[],R={W:W,parts:parts,q:q},leg={},
  pel=fmul(F([sw,0,hz-.5]),rotZ(-tw*.5)),tor=fmul(F([sw*.7,0,hz+.1+br*.004]),fmul(rotZ(tw),rotX((q.lean||0)+br*.006)));
 [-1,1].forEach(function(sd){var ft=sd<0?q.fr:q.fl,fu=toU(ft.p,ft.lift),fy=ft.yaw-q.th,cy=Math.cos(fy),sy=Math.sin(fy),pc=Math.cos(ft.pit),ps=Math.sin(ft.pit),
   Xf=[cy,sy,0],Yb=[-sy,cy,0],Yf=[Yb[0]*pc,Yb[1]*pc,ps],Zf=[-Yb[0]*ps,-Yb[1]*ps,pc],an=[fu[0],fu[1],fu[2]+AH],ff=F(ad(an,Zf,-AH),Xf,Yf,Zf),
   hip=fp(pel,[sd*.1,0,.5]),kn=knee(hip,an,[-Yb[0]*.5,-1,0]),tf=axisF(hip,sb(hip,kn),[0,1,0]),sf=axisF(kn,sb(kn,an),[0,1,0]);
  parts.push([part('foot'+sd,function(){return mkFoot(sd);}),ff],[part('shin',mkShin),sf],[part('thigh',mkThigh),tf]);leg[sd]={ff:ff,sf:sf,tf:tf,hip:hip,kn:kn};});
 parts.push([part('pelvis',mkPelvis),pel]);
 /* the kilt: two rows of straps, each hung from the belt and thrown out a little; a thigh that comes forward lifts the
    straps in front of it, and one that goes back those behind it */
 var kd={};[-1,1].forEach(function(sd){var L=leg[sd],d=sb(L.kn,L.hip);kd[sd]=[d[0],d[1]];});
 [[12,.5,KR,.592,.185,.3],[12,0,KR+.009,.597,.1,.38]].forEach(function(row,ri){var sp=part('strap'+ri,function(){return mkStrap(row[4],.03);}),i;
  for(i=0;i<row[0];i++){var a=(i+row[1])/row[0]*TAU,ca=Math.cos(a),sa=Math.sin(a),n=nz([ca,sa/KS,0]),T=[row[2]*ca,row[2]*KS*sa,row[3]],sd=T[0]<0?-1:1,
    push=Math.max(0,kd[sd][0]*n[0]+kd[sd][1]*n[1])*Math.exp(-Math.pow((T[0]-sd*.1)/.12,2))/row[4],fl=row[5]+(ri?0:Math.min(.16,push*.4))+(q.kick||0)*.05*Math.sin(a*3+ri),cf=Math.cos(fl),sf2=Math.sin(fl);
   parts.push([sp,fmul(pel,F(T,[-n[1],n[0],0],[n[0]*cf,n[1]*cf,sf2],[-n[0]*sf2,-n[1]*sf2,cf]))]);}});
 parts.push([part('torso',mkTorso),tor]);
 [-1,1].forEach(function(sd){var a=(sd<0?1:-1)*(q.arm||0)*(.05+.27*(q.awake||0))+.03,b=.2+Math.max(0,a)*.6,sh=fp(tor,[sd*.215,0,.22]),
   dn=function(g){return fv(tor,[sd*.03,-Math.sin(g),-Math.cos(g)]);},el=ad(sh,nz(dn(a)),UA),hd=ad(el,nz(dn(a+b)),FA),ty=fv(tor,[0,1,0]);
  parts.push([part('upper'+sd,function(){return mkUpper(sd);}),axisF(sh,sb(sh,el),ty)],[part('fore'+sd,function(){return mkFore(sd);}),axisF(el,sb(el,hd),ty)]);});
 var hf=fmul(tor,fmul(F([0,0,.335]),fmul(rotZ(q.yaw||0),rotX(q.bow||0))));parts.push([part('head',mkHead),hf]);
 var nf=fmul(leg[-1].ff,fmul(sockF(),F([0,0,SOCK.slide*(q.nail||0)])));parts.push([part('nail',mkNail),nf]);
 /* THE VEIN: from the socket up the outside of the right leg, behind the knee, under the kilt, up the back to the nape */
 var L=leg[-1],ob=nz([-.8,.6,0]),V=[],N=[],vp=function(f,p,n){V.push(fp(W,fp(f,p)));N.push(nz(fv(W,fv(f,n))));};
 vp(L.ff,[-.038,.044,.079],ob);vp(L.sf,[-.0382,.0355,-.172],ob);vp(L.sf,[-.0472,.0429,-.085],ob);vp(L.sf,[-.0506,.0458,-.029],ob);vp(L.sf,[-.036,.0435,.0],[-.4,.9,0]);vp(L.tf,[-.047,.0411,-.165],ob);vp(L.tf,[-.0554,.0479,-.06],ob);
 [[-2.55,-.004],[-2.7,.1],[-2.9,.2],[-3.05,.262]].forEach(function(v,i){var p=i?torsoAt(v[0],v[1],.0048):[.1568*Math.sin(v[0]),-KS*.1568*Math.cos(v[0]),.6],f=i?tor:pel;vp(f,p,[Math.sin(v[0]),-Math.cos(v[0]),0]);});
 vp(tor,[-.004,.0615,.3],[0,1,0]);vp(tor,[0,.0515,.34],[0,1,0]);
 R.vein=V;R.vn=N;var vl=[],tot=0,i;for(i=0;i<V.length-1;i++){var d=sb(V[i+1],V[i]);vl.push(Math.hypot(d[0],d[1],d[2]));tot+=vl[i];}R.vl=vl;R.vL=tot;
 var sc=fmul(W,fmul(L.ff,sockF()));R.sock={c:fp(sc,[0,0,-.004]),m:fp(sc,[0,0,.06]),out:nz(sc.Z)};
 var hw=fmul(W,hf);R.hw=hw;R.head=fp(hw,[0,0,.1]);R.eyes=[-1,1].map(function(sd){return fp(hw,headAt(sd*EYE.az,EYE.z,.004));});
 R.feet=[q.fr,q.fl];return R;}
function veinAt(R,u){var d=Math.max(0,Math.min(1,u))*R.vL,i;for(i=0;i<R.vl.length;i++){if(d<=R.vl[i]||i===R.vl.length-1){var k=R.vl[i]?Math.min(1,d/R.vl[i]):0,a=R.vein[i],b=R.vein[i+1],n=R.vn[i],m=R.vn[i+1];return{p:[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k],n:nz([n[0]+(m[0]-n[0])*k,n[1]+(m[1]-n[1])*k,n[2]+(m[2]-n[2])*k])};}d-=R.vl[i];}}

/* ---------- the drawing ---------- */
/* the page's buffers take a point as x, z, -y */
function put(to,M,a){var o=M.o,X=M.X,Y=M.Y,Z=M.Z,i,x,y,z,n=a.length;for(i=0;i<n;i+=3){x=a[i];y=a[i+1];z=a[i+2];to.push(o[0]+X[0]*x+Y[0]*y+Z[0]*z,o[2]+X[2]*x+Y[2]*y+Z[2]*z,-(o[1]+X[1]*x+Y[1]*y+Z[1]*z));}}
function wl(to,a,b){to.push(a[0],a[2],-a[1],b[0],b[2],-b[1]);}
function wt(to,a,b,c){to.push(a[0],a[2],-a[1],b[0],b[2],-b[1],c[0],c[2],-c[1]);}
/* THE OUTLINE of a turned solid for an eye at el (in the part's frame): on each stretch of its profile, the two lines
   along it where its face turns away. dl: how far off the solid the lines stand */
function sil(to,M,el,L,dl){var f=L.f,d=sb(el,f.o),ex=dt(d,f.X)/L.sx,ey=dt(d,f.Y)/L.sy,ez=dt(d,f.Z),rho=Math.hypot(ex,ey);if(rho<1e-6)return;var phi=Math.atan2(ey,ex),pr=L.pr,m=pr.length,ms=L.loop?m:m-1,i,k,
  /* how far round from the eye's side the face turns away, at a point of the profile whose way out is n; null if it does not */
  tn=function(p,n){if(n[0]<1e-4)return null;var c=(p[0]-n[1]/n[0]*(ez-p[1]))/rho;return c>=1||c<=-1?null:Math.acos(c);},
  at=function(p,n,g){return fp(M,fp(f,[L.sx*(p[0]+dl*n[0])*Math.cos(g),L.sy*(p[0]+dl*n[0])*Math.sin(g),p[1]+dl*n[1]]));};
 for(i=0;i<ms;i++){var j=(i+1)%m,A=pr[i],B=pr[j];if(B[1]-A[1]<1e-6)continue;var s=L.sn?L.sn[i]:[1,0],nA=L.vn&&L.vn[i]||s,nB=L.vn&&L.vn[j]||s,a=tn(A,nA),b=tn(B,nB);
  if(a==null||b==null){nA=nB=s;a=tn(A,s);b=tn(B,s);if(a==null||b==null)continue;}
  for(k=-1;k<=1;k+=2)wl(to,at(A,nA,phi+k*a),at(B,nB,phi+k*b));}}
function emit(D,M,P,eye,dl){put(D.vs,M,P.s);if(P.w.length)put(D.vw,M,P.w);put(D.vl,M,P.l);if(P.sil.length){var el=finv(M,eye),i;for(i=0;i<P.sil.length;i++)sil(D.vl,M,el,P.sil[i],dl);}}
/* a rod of six sides between two points of the world */
function rod(to,a,b,r){var f=axisF(a,sb(b,a),[0,0,1]),l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),j,p=function(j,z){var g=j/6*TAU;return fp(f,[r*Math.cos(g),r*Math.sin(g),z]);};
 for(j=0;j<6;j++){wt(to,p(j,0),p(j+1,0),p(j+1,l));wt(to,p(j,0),p(j+1,l),p(j,l));wt(to,fp(f,[0,0,l]),p(j,l),p(j+1,l));wt(to,a,p(j+1,0),p(j,0));}return f;}
/* o: eye (the eye that looks, in the world), u how far up the vein is lit (0 to 1), e how far his eyes have caught,
   lk how far his look has gone out (0 to 1) and at where it rests, t the time (for the lamps' flicker; 0 holds them) */
function draw(D,R,o){var W=R.W,eye=o.eye,i,I1=F([0,0,0]),t=o.t||0;
 for(i=0;i<R.parts.length;i++)emit(D,fmul(W,R.parts[i][1]),R.parts[i][0],eye,DL);
 /* the vein: a cord standing off him, two fine lines; lit, as far as the sphere has climbed, a white one */
 var V=R.vein,rw=.0046*S,d=Math.max(0,Math.min(1,o.u||0))*R.vL;
 for(i=0;i<V.length-1;i++){var f=rod(D.vs,V[i],V[i+1],rw);sil(D.vl,I1,eye,{f:f,pr:[[rw,0],[rw,R.vl[i]]],sx:1,sy:1},.0022);/* a rod's outline: two lines */
  if(d>1e-4){var k=Math.min(1,d/R.vl[i]);rod(D.vi,V[i],ad(V[i],sb(V[i+1],V[i]),k),rw*1.45);d-=R.vl[i];}}
 /* its clasps: a staple over it where it is pinned */
 [1,2,5,6,8,9].forEach(function(j){var n=R.vn[j],a=nz(sb(V[Math.min(V.length-1,j+1)],V[j-1])),sdv=nz(cr(a,n)),c=ad(V[j],n,rw*.4),h=[rw*2.3,rw*.75,rw*1.5],p=function(x,y,z){return ad(ad(ad(c,sdv,x*h[0]),a,y*h[1]),n,z*h[2]);},s=[-1,1],x,y;
  [[-1,-1,-1,1,-1,-1,1,1,-1,-1,1,-1],[-1,-1,1,1,-1,1,1,1,1,-1,1,1],[-1,-1,-1,1,-1,-1,1,-1,1,-1,-1,1],[-1,1,-1,1,1,-1,1,1,1,-1,1,1],[-1,-1,-1,-1,1,-1,-1,1,1,-1,-1,1],[1,-1,-1,1,1,-1,1,1,1,1,-1,1]].forEach(function(q){var A=p(q[0],q[1],q[2]),B=p(q[3],q[4],q[5]),C=p(q[6],q[7],q[8]),E=p(q[9],q[10],q[11]);wt(D.vs,A,B,C);wt(D.vs,A,C,E);});
  for(x=0;x<2;x++)for(y=0;y<2;y++){wl(D.vl,p(s[x]*1.06,s[y]*1.1,1.12),p(s[x]*1.06,s[y]*1.1,-.2));if(x===0)wl(D.vl,p(-1.06,s[y]*1.1,1.12),p(1.06,s[y]*1.1,1.12));}});
 /* his eyes: caught, each almond fills with light from its middle; a lamp, so it wavers a little */
 var e=sm(o.e||0);if(e>.01){var hw=R.hw;[-1,1].forEach(function(sd){var k=e*(t?1-.05*(.5+.5*Math.sin(t*11+sd))-.03*Math.sin(t*23.7):1),a=almond(sd,.94*k,.0035),c=fp(hw,headAt(sd*EYE.az,EYE.z,.0035)),j;
   for(j=0;j<a.length;j++)wt(D.vi,c,fp(hw,a[j]),fp(hw,a[(j+1)%a.length]));});}
 /* his look: a line of light from each eye to where it rests, and a ring there */
 var lk=Math.max(0,Math.min(1,o.lk||0));if(lk>.005&&o.at){R.eyes.forEach(function(p){wl(D.vl,p,ad(p,sb(o.at,p),lk));});
  if(lk>.97){var rr=.075*(t?1+.08*Math.sin(t*9):1),pv=null;for(i=0;i<=20;i++){var g=i/20*TAU,q=[o.at[0]+rr*Math.cos(g),o.at[1]+rr*Math.sin(g),o.at[2]];if(pv)wl(D.vl,pv,q);pv=q;}}}}
/* a bowl: its foot at c, its lip's radius r */
function bowl(D,c,r,eye){emit(D,F(c,[r,0,0],[0,r,0],[0,0,r]),part('bowl',mkBowl),eye,.0026/r);}
/* FIRE: white, a few leaves of line, moving by itself (f 0 to 1 how high it burns, sd tells one fire from the next, t the
   time: 0 holds it still). c the middle of its foot, sz its height in cubes. Lines only, so it is dimmer than the sphere */
function fire(D,c,sz,f,t,sd){if(f<=.01)return;sd=sd||0;var i,j,n=7,fl=f*(t?.86+.14*Math.sin(t*9+sd*5):1);
 /* a leaf: narrow at its foot, widest a third of the way up, a point at its tip, and it leans and wavers as it rises */
 for(i=0;i<n;i++){var a=i/n*TAU+sd*1.7,big=i%2===0,r0=sz*(big?.08:.2),h=sz*(big?1:.62)*fl*(t?.76+.24*Math.sin(t*(6.5+i*.9)+i*2.1+sd):1),w=sz*(big?.2:.15)*Math.min(1,f*1.5),
   swx=t?sz*.2*Math.sin(t*4.1+i*1.3+sd)*(h/sz):sz*.05*Math.sin(i*1.3+sd),swy=t?sz*.12*Math.sin(t*3.3+i*2.2+sd*2):0,wv=t?t*5+i*1.9:i*1.9,ca=Math.cos(a),sa=Math.sin(a),b=[c[0]+r0*ca,c[1]+r0*sa,c[2]],m=8,pl=null,pr2=null;
  for(j=0;j<=m;j++){var v=j/m,hw=w*2.1*Math.sqrt(v)*Math.pow(1-v,.9),wb=sz*.035*Math.sin(TAU*v-wv)*v,cx=b[0]-r0*ca*.6*v+swx*v*v-sa*wb,cy=b[1]-r0*sa*.6*v+swy*v*v+ca*wb,z=b[2]+h*v,L=[cx-sa*hw,cy+ca*hw,z],Rr=[cx+sa*hw,cy-ca*hw,z];
   if(pl){wl(D.vl,pl,L);wl(D.vl,pr2,Rr);}pl=L;pr2=Rr;}}
 /* three sparks going up, each a short stroke that shortens as it rises */
 if(t)for(i=0;i<3;i++){var u=(t*.45+i/3+sd*.37)%1,sx2=c[0]+sz*.2*Math.sin(i*2.4+t*.8+sd),sy2=c[1]+sz*.2*Math.cos(i*1.7+t*.6),z2=c[2]+sz*(.7+1.3*u)*f,l2=sz*.09*(1-u)*f;wl(D.vl,[sx2,sy2,z2],[sx2,sy2,z2+l2]);}
 /* the bed of the fire, a white floor in the bowl: seen from above only */
 if(D.vi){var er=sz*.3*Math.min(1,f*1.2);for(i=0;i<12;i++){var g0=i/12*TAU,g1=(i+1)/12*TAU;wt(D.vi,[c[0],c[1],c[2]+.002],[c[0]+er*Math.cos(g0),c[1]+er*Math.sin(g0),c[2]+.002],[c[0]+er*Math.cos(g1),c[1]+er*Math.sin(g1),c[2]+.002]);}}}

window.LAB_TALOS={S:S,path:path,walk:walk,rig:rig,veinAt:veinAt,draw:draw,bowl:bowl,fire:fire,sock:SOCK,bowlZ:BOWLZ};
})();
