/* THE LOOK ON TEST, part three (2026-12-05). Owner, after part two: "suggestions for more different in walls and floors.
   add some decorations to the wall in this showcase so i can see full effects. lets push this further. need to impress a
   potential job with nice shaders." Of the sixteen offered he picked all sixteen, and a key that flips the effects live.

   This file is the shaders' text and the pieces' shapes, and nothing of the game's rules: the page (index.html GM_LOOK,
   gmLook*) knows where the row's rooms are, sets the numbers every frame and draws. Row show-33 (The four seats) only.

     LAB_LOOK.fsDecl            GLSL for the game's own fragment shader: the uniforms and the functions below
     LAB_LOOK.fsTop             the cuts: a pierced screen or a niche's opening let through what is behind the wall
     LAB_LOOK.fsBody(dx)        the light: carved relief (needs derivatives, dx), lamp pools, light through the screens,
                                water light in the Court, shade in every corner
     LAB_LOOK.flr               the floor's own pass: polished stone (a mirror picture, blurred by the stone's grain),
                                wet patches with rings, worn tiles, light spilt where the shafts land
     LAB_LOOK.beam              the shafts through the screens, marched through a room, the pattern cast along the sun
     LAB_LOOK.glow              a lamp's soft halo (points)
     LAB_LOOK.build(o)          the pieces as triangles (one shell each): half columns, stepped niches, hanging lamps,
                                the lamps in the niches, and the sides of every hole cut through a screen

   The pattern of a screen: an eight-pointed star in every cell of a square lattice (two squares turned an eighth of a turn
   on each other) and an equal-armed plus at every inner corner, so every shape lies whole inside the window and solid
   stone stands between them. The cut (fsTop), the light through it (fsBody, beam) and the holes' sides (build) read the
   same numbers (LAB_LOOK.pat), so the cut and its sides meet exactly. No line is drawn on a face: the outlines come from
   the game's own pass (the faces' numbers), as a building's do. */
(function () {
  'use strict';
  var PAT = { s: 0.25, a: 0.052, pl: 0.064, pw: 0.019 };
  /* BLACK AND WHITE, BETTER (owner, 2026-12-06, of concepts/LABRYNTH_black_and_white.html: "mix but with less film
     grain"): plaster walls (soft mottling and small pits, no joints), terrazzo floors (round chips of darker and lighter
     stone), and a little grain in the dark. Never in the ID pass (DZ), or it would change the IDs and draw false lines.
     Strength eases off on light surfaces (the Light theme's pale walls). The lines' half is GM_BW in index.html.
     ?bw=0 turns all of it off. BW.grain was .2 on the concept page; he asked for less.
     Ceilings take BW.ceil of the wall mottling and no pits (he found them blotchy); BW.chip is the dark chips' tone.
     Then "every surface smooth and professional": no pits anywhere (BW.pit 0), the mottling broader and gentler, and the
     floors' half-cube tile tones and polish off under BW (they were squares that did not follow the paving's joints). */
  var BW = { on: !/[?&]bw=0/.test(location.search), wall: 0.55, pit: 0, floor: 0.75, grain: 0.07, ceil: 0.25, chip: 0.75, bore: 1.18, boreRing: 0.075, ceilTone: 0.88 };
  var bwf = function (v) { var t = String(+v); return t.indexOf('.') < 0 ? t + '.0' : t; };
  var BWS = !BW.on ? '' : 'if(DZ<=0.0){float bwL=dot(cc,vec3(0.3,0.59,0.11));float bwA=mix(1.0,0.35,smoothstep(0.4,0.8,bwL));' +
    /* THE TUNNEL'S MOUTH (owner, 2026-12-06: "the tunnels entrance seems to made of the floor and ceiling. give it its own
       texture"): the round bore through the wall and its collar, found by place (LBO: each tube door's centre, .4 over its
       floor, and its axis, 1 along x, 2 along z; 0 none), not by which way a face looks: smooth cast stone, a little
       lighter, soft rings along the bore and a fine even speckle, no chips and no mottling */
    'float bwB=0.0;HP float bwAl=0.0;float bwAn=0.0;vec2 bwQ=vec2(0.0);float bwX=0.0;for(int bi=0;bi<6;bi++){HP vec4 B=LBO[bi];if(B.w>0.5){HP vec3 d=vec3(P)-B.xyz;HP float al=B.w<1.5?d.x:d.z;HP float lt=B.w<1.5?d.z:d.x;' +
    'if(abs(al)<0.3&&abs(lt)<0.455&&d.y>-0.392&&d.y<0.455&&!(fn.y>0.99&&d.y<-0.392)){bwB=1.0;bwAl=al;bwAn=atan(float(d.y),float(lt));bwQ=vec2(float(lt),float(d.y));bwX=B.w<1.5?abs(fn.x):abs(fn.z);}}}' +
    'if(bwB>0.5){float bwF=(1.0-smoothstep(6.0,16.0,fd))*bwA;float rg=0.5+0.5*sin(float(bwAl)*' + bwf(2 * Math.PI / BW.boreRing) + ');vec2 bu=bwX>0.5?bwQ:vec2(float(bwAl),bwAn*0.4);' +
    'float sk=lkN(bu*60.0)*0.5+lkN(bu*140.0+vec2(5.0,3.0))*0.5;cc*=mix(1.0,' + bwf(BW.bore) + '*(1.0-0.08*rg*(1.0-bwX))*(0.95+0.1*sk),bwF);}else{' +
    /* the walls and ceilings: plaster; ceilings a smidge darker in every theme (BW.ceilTone, owner 2026-12-06) */
    'if(fn.y<-0.5)cc*=' + bwf(BW.ceilTone) + ';' +
    'if(fn.y<0.5){vec3 bwT=normalize(vec3(-fn.z,0.0,fn.x));vec2 su=abs(fn.y)>0.5?vec2(P.xz):vec2(dot(vec3(P),bwT),float(P.y));float bwF=(1.0-smoothstep(6.0,16.0,fd))*bwA;' +
    'float mo=lkN(su*0.6+vec2(3.0,1.0))*0.5+lkN(su*1.9+vec2(7.0,2.0))*0.32+lkN(su*5.3)*0.18;' + (BW.pit ? 'float pit=step(0.982,lkH(floor(su*120.0)))+0.5*step(0.97,lkH(floor(su*45.0)+5.0));' : 'float pit=0.0;') +
    'float bwW=fn.y<-0.5?' + bwf(BW.ceil * BW.wall) + ':' + bwf(BW.wall) + ';float bwP=fn.y<-0.5?0.0:' + bwf(BW.pit) + ';' +
    'cc*=mix(1.0,(1.0-0.5*bwW+bwW*mo)*(1.0-bwP*min(pit,1.0)),bwF);}' +
    /* the floors: terrazzo */
    'if(fn.y>0.5){HP vec2 fz=vec2(P.xz);float bwF=(1.0-smoothstep(5.0,14.0,fd))*bwA;vec2 cg=fz*18.0;vec2 ci=floor(cg);vec2 co=vec2(lkH(ci+1.7),lkH(ci+8.3))*0.6+0.2;float cr=0.08+0.22*lkH(ci+4.1);' +
    'float chip=1.0-smoothstep(cr-0.03,cr+0.03,length(fract(cg)-co));vec2 cg2=fz*47.0;vec2 ci2=floor(cg2);float chip2=1.0-smoothstep(0.12,0.2,length(fract(cg2)-vec2(lkH(ci2+2.2),lkH(ci2+6.6))*0.5-0.25));' +
    'chip=max(chip*step(0.35,lkH(ci+9.9)),chip2*step(0.55,lkH(ci2+3.3)));float tn=lkH(ci+5.5)<0.55?' + bwf(BW.chip) + ':1.45;float vn=lkN(fz*0.9)*0.6+lkN(fz*2.6)*0.4;float vein=1.0-smoothstep(0.0,0.035,abs(sin((fz.x*0.8+fz.y*0.5)*2.2+vn*7.0)));' +
    'cc*=mix(1.0,mix(1.0,tn,min(chip,1.0)*' + bwf(BW.floor) + ')*(1.0+0.35*vein)*(0.9+0.2*vn),bwF);}' +
    '}' +
    /* grain, in the dark */
    'float gn=lkH(gl_FragCoord.xy+floor(LFA.z*24.0)*vec2(37.0,17.0))+lkH(gl_FragCoord.xy*1.37+vec2(11.0,5.0))-1.0;cc+=gn*' + bwf(BW.grain) + '*(1.0-smoothstep(0.05,0.6,bwL));}';
  var f = function (v) { var s = String(+v); return s.indexOf('.') < 0 && s.indexOf('e') < 0 ? s + '.0' : s; };

  /* ---- shared GLSL: the shapes of the pattern (signed distance: below 0 inside a hole) ---- */
  var SHAPES =
    'float lkBox(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.0))+min(max(d.x,d.y),0.0);}' +
    'float lkStar(vec2 p){vec2 r=vec2(p.x+p.y,p.y-p.x)*0.70710678;return min(lkBox(p,vec2(' + f(PAT.a) + ')),lkBox(r,vec2(' + f(PAT.a) + ')));}' +
    'float lkPlus(vec2 p){return min(lkBox(p,vec2(' + f(PAT.pl) + ',' + f(PAT.pw) + ')),lkBox(p,vec2(' + f(PAT.pw) + ',' + f(PAT.pl) + ')));}' +
    /* q: the place in the window from its low corner; n: its size; s: the lattice */
    'float lkPat(vec2 q,float s,vec2 n){vec2 m=floor(n/s+0.5);vec2 c=(clamp(floor(q/s),vec2(0.0),m-1.0)+0.5)*s;' +
    'vec2 c2=clamp(floor(q/s+0.5),vec2(1.0),max(m-1.0,vec2(1.0)))*s;return min(lkStar(q-c),lkPlus(q-c2));}';

  /* ---- the game's fragment shader: uniforms ----
     LKG  on, relief, corners, water          LKH  lamps, light through the screens, time, relief's reach
     LKF  stone grain of the relief, the ripple of the water light, -, -
     EYE  the eye; SUN  toward the sun (the light through the screens comes from it)
     PCA  a cut: axis (0 the plane x=c, 1 the plane z=c), c, u from, u to (u: world z, or world x)
     PCB  its v (height) from, to; the lattice; kind (0 none, 1..2 a screen and its light, 3 a niche's opening)
     LPA  a lamp: where, its reach; LPB  the box its light stays in (x from, to, z from, to); LPC  its light, -, -, -
     RMA  a room inside its walls (x from, to, z from, to); RMB its floor, its ceiling (99: open), its share (1 in the four seats; in a run less toward the last room taken), wet (in a run)
     CAU  the Court's water (x, z), how fast its light falls off, the floor; CAB  the Court's box */
  var DECL =
    'uniform vec4 LKG;uniform vec4 LKH;uniform vec4 LKF;uniform HP vec3 EYE;uniform vec3 SUN;' +
    'uniform HP vec4 PCA[10];uniform vec4 PCB[10];uniform HP vec4 LPA[10];uniform HP vec4 LPB[10];uniform vec4 LPC[10];' +
    'uniform HP vec4 RMA[16];uniform HP vec4 RMB[16];uniform HP vec4 CAU;uniform HP vec4 CAB;' +
    /* THE LOOK IN EVERY RUN: LRT the mirror picture of the storey you stand on, LCV the size of the screen;
       LMM the view it was drawn with and LMN this frame's view (the picture is a frame old every other frame, so it is
       read where that view put this point of the floor, and stays on the floor while you turn);
       LFA that floor's height, -, the time, -;  LFB mirror, wet, worn, spill;
       LFC a tile's tone, the mirror's strength, -, -;  LSP where a shaft lands: x, z, the floor, its light */
    'uniform sampler2D LRT;uniform vec2 LCV;uniform HP mat4 LMM;uniform HP mat4 LMN;uniform HP vec4 LFA;uniform vec4 LFB;uniform vec4 LFC;uniform HP vec4 LSP[2];' +
    /* THE BUILDING'S OWN FACES (2026-12-05): in a run each cube of the building knows which of its six sides is a drawn wall,
       floor or ceiling (gmLookGrid in index.html, read off the drawn faces). Corners, a wall's foot and its ceiling, and where
       the rain has wet the floor are read from that, not from a list of rooms, which never matched the shell: a ceiling running
       past its room's box got a hard edge where the box stopped. LGR the cubes (x and height across, z down; in each of r g b
       the sides across x, height, z: 1 the low side drawn, 2 the high side); LGO the first cube's corner and how far off the
       corners still shade (0: none of this); LGS the count of cubes across x, height, z, and the picture's width.
       lkG a cube's sides; lkFC the floor under a point and the ceiling over it (99: open to the sky) */
    'uniform sampler2D LGR;uniform HP vec4 LGO;uniform HP vec4 LGS;uniform vec4 LGC;uniform HP vec4 LBO[6];' +
    'vec4 lkG4(HP vec3 c){if(c.x<0.0||c.y<0.0||c.z<0.0||c.x>LGS.x-0.5||c.y>LGS.y-0.5||c.z>LGS.z-0.5)return vec4(0.0);return floor(texture2D(LGR,vec2((c.x+c.y*LGS.x+0.5)/LGS.w,(c.z+0.5)/LGS.z))*255.0+0.5);}vec3 lkG(HP vec3 c){return lkG4(c).rgb;}' +
    'float lkLo(float v){return mod(v,16.0);}float lkHi(float v){return floor(v/16.0);}float lkE(float n,float e){return mod(floor(n/exp2(e)),2.0);}' +
    'HP vec2 lkFC(HP vec3 P){HP vec3 c=floor(P-LGO.xyz+0.001);HP float yF=-99.0;HP float yC=99.0;for(int i=0;i<8;i++){vec3 g=lkG(c-vec3(0.0,float(i),0.0));if(lkLo(g.y)>0.5){yF=LGO.y+c.y-float(i);break;}}' +
    'for(int i=0;i<8;i++){vec3 g=lkG(c+vec3(0.0,float(i),0.0));if(i>0&&lkLo(g.y)>0.5){yC=LGO.y+c.y+float(i)-1.0+LGC.x;break;}if(lkHi(g.y)>0.5){yC=LGO.y+c.y+float(i)+LGC.x;break;}}return vec2(yF,yC);}' +
    'float lkH(HP vec2 p){p=fract(p*vec2(0.1031,0.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}' +
    'float lkN(HP vec2 x){HP vec2 i=floor(x);HP vec2 u=fract(x);u=u*u*(3.0-2.0*u);return mix(mix(lkH(i),lkH(i+vec2(1.0,0.0)),u.x),mix(lkH(i+vec2(0.0,1.0)),lkH(i+vec2(1.0,1.0)),u.x),u.y);}' +
    'vec3 lkRT(vec2 u){return texture2D(LRT,clamp(u,vec2(0.001),vec2(0.999))).rgb;}' +
    SHAPES +
    /* the stone: soft hollows over a finer grain, from the game's own noise (wln); no strokes, so no line on a face */
    'float lkStone(vec2 u){return wln(vec3(u*2.6,1.7))*0.5+wln(vec3(u*6.5,4.1))*0.3+wln(vec3(u*17.0,8.3))*0.2;}';

  /* ---- the cuts: before anything else is worked out for this dot ---- */
  var TOP =
    'if(LKG.x>0.5){for(int pi=0;pi<10;pi++){vec4 cB=PCB[pi];if(cB.w>0.5){HP vec4 cA=PCA[pi];HP float dp=cA.x<0.5?vq.x-cA.y:vq.z-cA.y;HP float cu=cA.x<0.5?vq.z:vq.x;' +
    'if(abs(dp)<0.04&&cu>cA.z&&cu<cA.w&&vq.y>cB.x&&vq.y<cB.y){vec2 cq=vec2(float(cu-cA.z),float(vq.y-cB.x));vec2 cn=vec2(float(cA.w-cA.z),cB.y-cB.x);' +
    'float csd=cB.w>2.5?lkBox(cq-cn*0.5,cn*0.5):lkPat(cq,cB.z,cn);if(csd<-0.0015)discard;}}}}';

  /* ---- the light, last before the haze ---- */
  function body(dx) {
    /* the slope of the face and the mirror picture are read outside every "if": on Direct3D an "if" that holds either is
       worked out for every dot, taken or not, and these held the whole look (measured 2026-12-05: 2.5 ms of a frame) */
    return (dx ? 'HP vec3 lkfq=cross(dFdx(vq),dFdy(vq));' : '') + 'vec2 lkuv=vec2(0.0);float lkbr=0.0;float lkrk=0.0;if(LKG.x>0.5&&(vdy<0.5||vfl>0.5)){HP vec3 P=vq;vec3 fn=vec3(0.0,vsf.y>0.0?1.0:-1.0,0.0);' +
      /* the face's slope, scaled to its largest part before it is made unit: within an arm's length of the eye a dot is so
         small that its square fell under a fixed floor (1e-14) and the wall took the floor's facing, a hard edge round the
         eye in every hallway (his report 2026-12-06) */
      (dx ? 'HP vec3 fq=lkfq;HP float fqm=max(abs(fq.x),max(abs(fq.y),abs(fq.z)));if(fqm>1e-30){fn=normalize(vec3(fq/fqm));if(dot(fn,vec3(EYE-P))<0.0)fn=-fn;}' : '') +
      'vec3 np=fn;bool wl=abs(fn.y)<0.5;float near=1.0-smoothstep(LKH.w*0.5,LKH.w,fd);' +
      /* which room: the first box it stands in */
      /* where this point is: in a run the cube it is in (LGO.w: the building's own faces), else the room it is in */
      'bool lg=LGO.w>0.0;HP vec3 gcl=floor(P-LGO.xyz+0.001);vec3 gg=vec3(0.0);int ri=-1;HP vec4 rA=vec4(0.0);HP vec4 rB=vec4(0.0);float rfd=0.0;' +
      'if(lg){vec4 g4=lkG4(gcl);if(g4.a>127.0){gg=g4.rgb;ri=0;rfd=1.0-smoothstep(LGO.w*0.6,LGO.w,fd);HP vec3 cw=LGO.xyz+gcl;rA=vec4(cw.x+0.035,cw.x+0.965,cw.z+0.035,cw.z+0.965);rB=vec4(cw.y,cw.y+LGC.x,rfd,0.0);}}' +
      'else{for(int i=0;i<16;i++){if(RMB[i].z>0.0&&P.x>RMA[i].x-0.02&&P.x<RMA[i].y+0.02&&P.z>RMA[i].z-0.02&&P.z<RMA[i].w+0.02&&P.y>RMB[i].x-0.02&&P.y<RMB[i].y+0.02){ri=i;rA=RMA[i];rB=RMB[i];break;}}rfd=rB.z;}near*=rfd;' +
      /* CARVED RELIEF: a height in the stone, its slope bends the face's light */
      (dx ? 'if(wl&&ri>=0&&LKG.y>0.0&&near>0.0){vec3 tg=normalize(vec3(-fn.z,0.0,fn.x));HP vec2 su=vec2(dot(vec3(P),tg),float(P.y));float e=0.006;' +
        'float h0=lkStone(su);float hu=lkStone(su+vec2(e,0.0));float hv=lkStone(su+vec2(0.0,e));float gz=smoothstep(0.1,0.45,abs(dot(fn,normalize(vec3(EYE-P)))));float k=LKG.y*near*LKF.x*gz;' +
        'np=normalize(fn-(tg*(hu-h0)+vec3(0.0,1.0,0.0)*(hv-h0))/e*k*0.02);' +
        'cc*=1.0+1.4*(dot(np,SUN)-dot(fn,SUN))*LKG.y*near*gz;cc*=1.0-0.18*LKG.y*near*(1.0-clamp(h0*1.6-0.2,0.0,1.0));}' : '') +
      /* SHADE IN EVERY CORNER: near each side of the room that is not the face itself */
      'if(ri>=0&&LKG.z>0.0){float ao=1.0;float r=0.2;' +
      'float d0=float(P.x-rA.x);float d1=float(rA.y-P.x);float d2=float(P.z-rA.z);float d3=float(rA.w-P.z);float d4=float(P.y-rB.x);float d5=float(rB.y-P.y);' +
      /* from the building's own faces: only a side of this cube that is drawn makes a corner */
      /* (the edge of that side along this face: this face's axis fa, and whether it is its cube's low side, sl) */
      'if(lg){float fa=abs(fn.x)>0.5?0.0:(abs(fn.y)>0.5?1.0:2.0);float sl=(fa<0.5?fn.x:(fa<1.5?fn.y:fn.z))>0.0?1.0:0.0;float ex=fa>0.5&&fa<1.5?1.0-sl:3.0-sl;float ey=fa<0.5?1.0-sl:3.0-sl;' +
      'HP vec3 fr3=P-(LGO.xyz+gcl);vec3 sd3=vec3(fr3.x<0.5?-1.0:1.0,fr3.y<0.5?-1.0:1.0,fr3.z<0.5?-1.0:1.0);vec3 nx3=lkG(gcl+vec3(sd3.x,0.0,0.0));vec3 ny3=lkG(gcl+vec3(0.0,sd3.y,0.0));vec3 nz3=lkG(gcl+vec3(0.0,0.0,sd3.z));' +
      'vec3 wv=0.5*(1.0-smoothstep(0.0,0.3,min(vec3(fr3),1.0-vec3(fr3))));bool fy=fa>0.5&&fa<1.5;vec3 gxN=fy?nz3:ny3;float wxN=fy?wv.z:wv.y;vec3 gyN=fa<0.5?nz3:nx3;float wyN=fa<0.5?wv.z:wv.x;vec3 gzN=fa<0.5?ny3:nx3;float wzN=fa<0.5?wv.y:wv.x;' +
      'float p0=mix(lkE(lkLo(gg.x),ex),lkE(lkLo(gxN.x),ex),wxN);float p1=mix(lkE(lkHi(gg.x),ex),lkE(lkHi(gxN.x),ex),wxN);float p2=mix(lkE(lkLo(gg.z),ey),lkE(lkLo(gzN.z),ey),wzN);float p3=mix(lkE(lkHi(gg.z),ey),lkE(lkHi(gzN.z),ey),wzN);' +
      'float p4=mix(lkE(lkLo(gg.y),ey),lkE(lkLo(gyN.y),ey),wyN);float p5=mix(lkE(lkHi(gg.y),ey),lkE(lkHi(gyN.y),ey),wyN);' +
      'd0=p0>0.002?d0-r*log(p0):9.0;d1=p1>0.002?d1-r*log(p1):9.0;d2=p2>0.002?d2-r*log(p2):9.0;d3=p3>0.002?d3-r*log(p3):9.0;d4=p4>0.002?d4-r*log(p4):9.0;d5=p5>0.002?d5-r*log(p5):9.0;}' +
      'if(abs(fn.x)<0.5){ao*=(1.0-exp(-max(d0,0.0)/r)*step(0.012,d0))*(1.0-exp(-max(d1,0.0)/r)*step(0.012,d1));}' +
      'if(abs(fn.z)<0.5){ao*=(1.0-exp(-max(d2,0.0)/r)*step(0.012,d2))*(1.0-exp(-max(d3,0.0)/r)*step(0.012,d3));}' +
      'if(wl){ao*=(1.0-0.6*exp(-max(d4,0.0)/r)*step(0.012,d4));if(rB.y<50.0||lg)ao*=(1.0-exp(-max(d5,0.0)/r)*step(0.012,d5));}' +
      'cc*=1.0-LKG.z*(1.0-ao)*rfd;}' +
      /* LAMP LIGHT: soft pools, the face's own slope (and the relief's) */
      'if(LKH.x>0.0){float lt=0.0;for(int i=0;i<10;i++){if(LPC[i].x>0.0){HP vec3 l=LPA[i].xyz-P;float d=length(vec3(l));HP vec4 b=LPB[i];' +
      'if(d<LPA[i].w&&P.x>b.x-0.05&&P.x<b.y+0.05&&P.z>b.z-0.05&&P.z<b.w+0.05){float at=1.0-d/LPA[i].w;at*=at;float df=(dot(np,vec3(l)/max(d,0.001))+0.35)/1.35;lt+=LPC[i].x*at*max(df,0.0);}}}' +
      'lt=min(lt*LKH.x,1.0);cc=1.0-(1.0-cc)*(1.0-lt);}' +
      /* LIGHT THROUGH THE SCREENS: go toward the sun to the screen; through a hole, lit */
      'if(LKH.y>0.0&&ri>=0){float gl=0.0;for(int pi=0;pi<10;pi++){vec4 cB=PCB[pi];if(cB.w>0.5&&cB.w<2.5){HP vec4 cA=PCA[pi];HP float t=cA.x<0.5?(cA.y-P.x)/SUN.x:(cA.y-P.z)/SUN.z;' +
      'if(t>0.06&&t<6.0){HP vec3 h=P+SUN*t;HP float cu=cA.x<0.5?h.z:h.x;HP vec3 hq=h-SUN*0.15;if(cu>cA.z&&cu<cA.w&&h.y>cB.x&&h.y<cB.y&&hq.x>rA.x-0.02&&hq.x<rA.y+0.02&&hq.z>rA.z-0.02&&hq.z<rA.w+0.02){vec2 cn=vec2(float(cA.w-cA.z),cB.y-cB.x);' +
      'float sd=lkPat(vec2(float(cu-cA.z),float(h.y-cB.x)),cB.z,cn);float pn=0.004+0.006*float(t);gl+=(cB.w-1.0)*(1.0-smoothstep(-pn,pn,sd))*max(dot(np,SUN),0.0);}}}}' +
      'gl=min(gl*LKH.y,1.0);cc=1.0-(1.0-cc)*(1.0-gl);}' +
      /* THE FLOORS, IN THE SHADER OF THE GAME ITSELF (every run but the four seats, whose floors are laid by hand): each
         half-cube tile its own tone and polish; on the storey you stand on, the mirror picture (LRT), blurred by
         the tile's roughness, sharp and rippled in a wet patch (a room open to the rain: rB.w); light spilt
         where a shaft lands (LSP) */
      'if(vfl>0.5&&fn.y>0.5&&(LFB.x+LFB.y+LFB.z+LFB.w)>0.0){HP vec2 fx=vec2(P.xz);vec2 tc=floor(vec2(fx)*2.0+0.001);float th=lkH(tc+vec2(17.0,3.0));float th2=lkH(tc+vec2(5.0,41.0));' +
      'float tfd=1.0-smoothstep(10.0,18.0,fd);float tone=' + (BW.on ? '0.0' : '(th-0.5)*LFC.x*LFB.z*tfd') + ';float rough=' + (BW.on ? '0.5' : 'mix(0.75,0.3,th2)') + ';float fk=0.0;float wm=0.0;vec3 rc=vec3(0.0);' +
      'if(abs(float(P.y-LFA.x))<0.02&&(LFB.x>0.0||LFB.y>0.0)){vec3 V=normalize(vec3(EYE-P));float fr=0.04+0.96*pow(1.0-clamp(V.y,0.0,1.0),5.0);' +
      'if(ri>=0&&(lg?lkFC(P).y>50.0:rB.w>0.5)&&LFB.y>0.0){float n=lkN(vec2(fx)*0.55+vec2(3.1,7.7))*0.6+lkN(vec2(fx)*1.7+vec2(1.3,2.9))*0.4;wm=smoothstep(0.58,0.64,n)*LFB.y*rfd*(lg?smoothstep(0.42,0.58,lkN(vec2(fx)*0.11+vec2(9.7,4.3))):1.0);/* in a run: in a slow noise, where the sky is open */}' +
      'vec2 rip=vec2(0.0);if(wm>0.01){vec2 g=vec2(fx)/0.55;vec2 gi=floor(g);for(int j=0;j<2;j++){for(int i=0;i<2;i++){vec2 c=gi+vec2(float(i),float(j));' +
      'float ph=fract(LFA.z*0.42+lkH(c*1.7));vec2 o=g-(c+vec2(lkH(c+3.3),lkH(c+7.1)));float d=length(o)*0.55;float r=ph*0.3;' +
      'float wv=sin((d-r)*70.0)*exp(-abs(d-r)*30.0)*(1.0-ph)*(1.0-ph);rip+=o/max(length(o),0.001)*wv*0.01;}}}' +
      'vec2 sc=gl_FragCoord.xy/LCV;HP vec4 mo=LMM*vec4(P,1.0);HP vec4 mn=LMN*vec4(P,1.0);if(mo.w>0.001&&mn.w>0.001)sc+=vec2(mo.xy/mo.w-mn.xy/mn.w)*0.5;float br=mix(rough*7.0,0.6,wm)*(1.0+0.25*fd)/LCV.y;vec2 uv=sc+rip*wm' + (BW.on ? '' : '+vec2(th-0.5,th2-0.5)*0.0015*(1.0-wm)') + ';' +
      'lkuv=uv;lkbr=br;' +
      'fk=LFC.y*LFB.x*(0.22+0.78*fr)*(1.0-rough*0.55);fk=mix(fk,(0.25+0.75*fr)*0.85*max(LFB.x,0.35),wm);}' +
      'float sp=0.0;for(int k2=0;k2<2;k2++){HP vec4 S=LSP[k2];if(S.w>0.0&&abs(float(P.y-S.z))<0.02){vec2 d=abs(vec2(fx-S.xy));float m=max(d.x,d.y);sp+=S.w*(1.0-smoothstep(0.27,0.68,m))*(0.8+0.2*lkN(vec2(fx)*5.0+LFA.z*0.15));}}sp*=LFB.w;' +
      'float gt=0.0;if(sp>0.03){float g=lkH(floor(vec2(fx)*140.0)+floor(LFA.z*4.0)*vec2(7.0,13.0));gt=step(0.9965,g)*sp*2.2;}' +
      'float dk=clamp(-tone,0.0,0.12)+wm*0.28;float fa=1.0-(1.0-fk)*(1.0-dk);cc=cc*(1.0-fa)+vec3(sp*0.32+gt+max(tone,0.0)*0.05);lkrk=fk;}' +
      BWS + '}if(lkrk>0.0){cc+=(lkRT(lkuv)*0.28+(lkRT(lkuv+vec2(lkbr,lkbr))+lkRT(lkuv+vec2(-lkbr,lkbr))+lkRT(lkuv+vec2(lkbr,-lkbr))+lkRT(lkuv+vec2(-lkbr,-lkbr)))*0.13+(lkRT(lkuv+vec2(lkbr*2.0,0.0))+lkRT(lkuv-vec2(lkbr*2.0,0.0)))*0.08)*lkrk;}';
  }

  /* ---- THE FLOOR'S OWN PASS: drawn over each room's floor after the game's things, before the haze ----
     RT the mirror picture (the frame drawn upside down about the floor, half size); CV the frame's size
     RM wet (0 dry, 1 patches, 2 a puddle round PU), worn, how much it mirrors, the tiles' tones
     WK the worn ways: axis (0 a line x=c, 1 z=c), c, from, to;  SP where the shafts land: x, z, half, light
     PO the Court's water to leave alone: x, z, r;  PU the puddle's middle and size;  GK the gains (reflect, wet, worn, spill) */
  var FLR_VS = 'attribute vec3 p;uniform mat4 M;varying vec3 w;void main(){w=p;gl_Position=M*vec4(p,1.0);}';
  var FLR_FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'uniform sampler2D RT;uniform vec2 CV;uniform vec3 E;uniform float T;uniform vec4 RM;uniform vec4 WK[4];uniform vec4 SP[2];uniform vec4 PO;uniform vec4 PU;uniform vec4 GK;varying vec3 w;' +
    'float h1(vec2 p){p=fract(p*vec2(0.1031,0.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}' +
    'float n2(vec2 x){vec2 i=floor(x);vec2 u=fract(x);u=u*u*(3.0-2.0*u);return mix(mix(h1(i),h1(i+vec2(1.0,0.0)),u.x),mix(h1(i+vec2(0.0,1.0)),h1(i+vec2(1.0,1.0)),u.x),u.y);}' +
    'vec3 rt(vec2 u){return texture2D(RT,clamp(u,vec2(0.001),vec2(0.999))).rgb;}' +
    'void main(){if(PO.z>0.0&&length(w.xz-PO.xy)<PO.z+0.03)discard;' +
    'vec2 sc=gl_FragCoord.xy/CV;vec3 V=normalize(E-w);float fr=0.04+0.96*pow(1.0-clamp(V.y,0.0,1.0),5.0);float dist=length(E-w);' +
    /* worn tiles: each half-cube tile its own tone and polish; smoother and lighter along the ways walked */
    'vec2 tc=floor(w.xz*2.0+0.001);float th=h1(tc+vec2(17.0,3.0));float th2=h1(tc+vec2(5.0,41.0));' +
    'float wr=0.0;for(int k=0;k<4;k++){vec4 L=WK[k];if(L.w>L.z){float a=L.x<0.5?w.z:w.x;float d=L.x<0.5?abs(w.x-L.y):abs(w.z-L.y);if(a>L.z&&a<L.w)wr=max(wr,exp(-d*d/0.09));}}' +
    'wr*=RM.y*GK.z*(0.75+0.25*n2(w.xz*5.0));float tone=(th-0.5)*RM.w*GK.z;' +
    'float rough=mix(0.75,0.3,th2)*(1.0-0.55*wr);' +
    /* wet: patches where the noise is high (open to the sky), or a puddle round a point (under the skylight) */
    'float wm=0.0;if(RM.x>0.5&&RM.x<1.5){float n=n2(w.xz*0.55+vec2(3.1,7.7))*0.6+n2(w.xz*1.7+vec2(1.3,2.9))*0.4;wm=smoothstep(0.58,0.64,n);}' +
    'if(RM.x>1.5){float d=length(w.xz-PU.xy);float e=n2(w.xz*6.0)*0.08;wm=1.0-smoothstep(PU.z-0.06+e,PU.z+e,d);}wm*=GK.y;' +
    /* rings where the drops land: a few cells, each a drop at its own time */
    'vec2 rip=vec2(0.0);if(wm>0.01){vec2 g=w.xz/0.55;vec2 gi=floor(g);for(int j=0;j<2;j++){for(int i=0;i<2;i++){vec2 c=gi+vec2(float(i),float(j));' +
    'float ph=fract(T*0.42+h1(c*1.7));vec2 o=g-(c+vec2(h1(c+3.3),h1(c+7.1)));float d=length(o)*0.55;float r=ph*0.3;' +
    'float wv=sin((d-r)*70.0)*exp(-abs(d-r)*30.0)*(1.0-ph)*(1.0-ph);rip+=o/max(length(o),0.001)*wv*0.01;}}}' +
    /* the mirror: blurred by the stone (more the rougher the tile), sharp where wet */
    'float br=mix(rough*7.0,0.6,wm)*(1.0+0.25*dist)/CV.y;vec2 uv=sc+rip*wm+vec2((th-0.5),(th2-0.5))*0.0015*(1.0-wm);' +
    'vec3 rc=rt(uv)*0.28+(rt(uv+vec2(br,br))+rt(uv+vec2(-br,br))+rt(uv+vec2(br,-br))+rt(uv+vec2(-br,-br)))*0.13+(rt(uv+vec2(br*2.0,0.0))+rt(uv-vec2(br*2.0,0.0)))*0.08;' +
    'float k=RM.z*GK.x*(0.22+0.78*fr)*(1.0-rough*0.55);k=mix(k,(0.25+0.75*fr)*0.85*max(GK.x,0.35),wm);' +
    /* light spilt where a shaft lands, and the dust that glints in it */
    'float sp=0.0;for(int k2=0;k2<2;k2++){vec4 S=SP[k2];if(S.w>0.0){vec2 d=abs(w.xz-S.xy);float m=max(d.x,d.y);sp+=S.w*(1.0-smoothstep(S.z*0.55,S.z*1.35,m))*(0.8+0.2*n2(w.xz*5.0+T*0.15));}}sp*=GK.w;' +
    'float gt=0.0;if(sp>0.03){float g=h1(floor(w.xz*140.0)+floor(T*4.0)*vec2(7.0,13.0));gt=step(0.9965,g)*sp*2.2;}' +
    'float dk=clamp(-tone,0.0,0.12)+wm*0.28;float a=1.0-(1.0-k)*(1.0-dk);' +
    'vec3 col=rc*k+vec3(sp*0.32+gt+wr*0.035+max(tone,0.0)*0.05);gl_FragColor=vec4(col,a);}';

  /* ---- THE SHAFTS THROUGH THE SCREENS: a room's box marched from the eye; at each step, toward the sun to the screen ---- */
  var BEAM_VS = 'attribute vec3 p;uniform mat4 M;uniform vec3 B0;uniform vec3 B1;varying vec3 vw;void main(){vw=mix(B0,B1,p);gl_Position=M*vec4(vw,1.0);}';
  var BEAM_FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'uniform vec3 E;uniform vec3 B0;uniform vec3 B1;uniform vec4 K;uniform vec3 SUN;uniform vec4 PCA[4];uniform vec4 PCB[4];varying vec3 vw;' +
    SHAPES +
    'float h1(vec2 p){p=fract(p*vec2(0.1031,0.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}' +
    'float lit(vec3 x){float g=0.0;for(int i=0;i<4;i++){vec4 cB=PCB[i];if(cB.w>0.5){vec4 cA=PCA[i];float t=cA.x<0.5?(cA.y-x.x)/SUN.x:(cA.y-x.z)/SUN.z;if(t>0.0){vec3 h=x+SUN*t;float u=cA.x<0.5?h.z:h.x;' +
    'if(u>cA.z&&u<cA.w&&h.y>cB.x&&h.y<cB.y){float sd=lkPat(vec2(u-cA.z,h.y-cB.x),cB.z,vec2(cA.w-cA.z,cB.y-cB.x));g+=(1.0-smoothstep(-0.006,0.006+0.008*t,sd))*(cB.w-1.0);}}}}return g;}' +
    'void main(){vec3 rd=normalize(vw-E);vec3 iv=1.0/(rd+vec3(1e-6));vec3 ta=(B0-E)*iv;vec3 tb=(B1-E)*iv;vec3 tn=min(ta,tb);vec3 tx=max(ta,tb);' +
    'float tN=max(max(tn.x,tn.y),tn.z);float tF=min(min(tx.x,tx.y),tx.z);float tf=length(vw-E);' +
    'if(K.w<0.5){if(abs(tf-tN)>0.02)discard;}else{if(abs(tf-tF)>0.02)discard;}float t0=K.w<0.5?tN:0.0;float L=tF-t0;if(L<=0.0)discard;' +
    'float j=h1(gl_FragCoord.xy+K.z*61.0);float dt=L/28.0;float a=0.0;for(int i=0;i<28;i++){vec3 x=E+rd*(t0+(float(i)+j)*dt);a+=lit(x)*dt;}' +
    /* light scatters most toward the eye when you look toward the sun */
    'float ph=0.55+0.9*pow(max(dot(rd,SUN),0.0),4.0);gl_FragColor=vec4(vec3(1.0),clamp(1.0-exp(-a*K.y*ph),0.0,0.6));}';

  /* ---- a lamp's halo ---- */
  var GLOW_VS = 'attribute vec3 p;uniform mat4 M;uniform float S;uniform vec2 CV;varying float va;void main(){gl_Position=M*vec4(p,1.0);gl_PointSize=clamp(S*CV.y/max(gl_Position.w,0.05),1.0,256.0);va=1.0;}';
  var GLOW_FS = 'precision mediump float;uniform float A;varying float va;void main(){vec2 d=gl_PointCoord-0.5;float r=length(d)*2.0;float g=exp(-r*r*4.0)*0.85+exp(-r*r*18.0)*0.6;gl_FragColor=vec4(vec3(1.0),A*va*g*(1.0-smoothstep(0.85,1.0,r)));}';

  /* ================= THE PIECES =================
     o: { at(x,h,y) -> world [x,y,z] (x, y the building's cubes, h the height), wall: the house colour, lamp: the lamp's
     colour, cols, niches, lamps, screens } (see GM_LOOK.deco in index.html). Returns { pos, nrm, col, sg, lamps:[...] }:
     sg 0 a flat face (its plane gets one number), sg > 0 one curved band (one number, no lines inside it). Curved faces
     carry normals twice as long, as the game's do, so their tones blend. */
  function build(o) {
    var pos = [], nrm = [], col = [], sg = [], gid = 0, lamps = [];
    function tri(a, b, c, na, nb, nc, cl, g) {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      nrm.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
      for (var i = 0; i < 3; i++) col.push(cl[0], cl[1], cl[2]);
      sg.push(g);
    }
    function quad(a, b, c, d, n, cl) { tri(a, b, c, n, n, n, cl, 0); tri(a, c, d, n, n, n, cl, 0); }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function nz(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    /* a quad whose normal must point along want (flip the winding if not) */
    function face(a, b, c, d, want, cl) {
      var n = nz(crs(sub(b, a), sub(c, a)));
      if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) quad(a, d, c, b, [-n[0], -n[1], -n[2]], cl); else quad(a, b, c, d, n, cl);
    }
    /* a turned piece: profile [[r,h],...] top to bottom or bottom to top, about (cx,cy) in cubes, from angle a0 to a1
       (radians, in the building's x and y), n steps; bands: an index into the profile where a new number starts; cls per band */
    function lathe(cx, cy, h0, prof, a0, a1, n, bands, cls) {
      var bi = 0, gnow = ++gid, i, j;
      for (i = 0; i + 1 < prof.length; i++) {
        if (bands && bands.indexOf(i) >= 0 && i > 0) { bi++; gnow = ++gid; }
        var p0 = prof[i], p1 = prof[i + 1], dr = p1[0] - p0[0], dh = p1[1] - p0[1], sl = Math.hypot(dr, dh) || 1, nr = dh / sl, nh = -dr / sl;
        if (p1[1] < p0[1]) { nr = -nr; nh = -nh; }
        var cl = cls[Math.min(bi, cls.length - 1)];
        for (j = 0; j < n; j++) {
          var t0 = a0 + (a1 - a0) * j / n, t1 = a0 + (a1 - a0) * (j + 1) / n;
          var P = function (r, h, t) { return o.at(cx + r * Math.cos(t), h0 + h, cy + r * Math.sin(t)); };
          var N = function (t) { var v = [nr * Math.cos(t), nh, -nr * Math.sin(t)]; return [v[0] * 2, v[1] * 2, v[2] * 2]; };
          var A = P(p0[0], p0[1], t0), B = P(p0[0], p0[1], t1), C = P(p1[0], p1[1], t1), D = P(p1[0], p1[1], t0);
          if (p0[0] < 1e-5) { tri(A, C, D, N(t0), N(t1), N(t0), cl, gnow); continue; }
          if (p1[0] < 1e-5) { tri(A, B, D, N(t0), N(t1), N(t0), cl, gnow); continue; }
          /* winding: outward is (cos t, -, -sin t) in world (y is -z) */
          var fn = nz(crs(sub(B, A), sub(D, A))), on = [Math.cos((t0 + t1) / 2) * nr, nh, -Math.sin((t0 + t1) / 2) * nr];
          if (fn[0] * on[0] + fn[1] * on[1] + fn[2] * on[2] < 0) { tri(A, D, C, N(t0), N(t0), N(t1), cl, gnow); tri(A, C, B, N(t0), N(t1), N(t1), cl, gnow); }
          else { tri(A, B, C, N(t0), N(t1), N(t1), cl, gnow); tri(A, C, D, N(t0), N(t1), N(t0), cl, gnow); }
        }
      }
    }
    var W = o.wall, LC = o.lamp, i;
    /* HALF COLUMNS: base, shaft (a little swelling), capital, standing out of the wall's face; one turned piece */
    (o.cols || []).forEach(function (c) {
      var pr = [[0.135, 0], [0.135, 0.045], [0.112, 0.06], [0.1, 0.075], [0.088, 0.095], [0.093, 0.5], [0.086, 0.84], [0.1, 0.86], [0.13, 0.88], [0.145, 0.9], [0.145, 0.93], [0, 0.93]];
      lathe(c.x, c.y, c.h || 0, pr, c.a, c.a + Math.PI, 14, [2, 4, 6, 10], [W]);
    });
    /* STEPPED NICHES: the hollow behind an opening in the wall (the wall's own face is cut away there, fsTop): three
       steps back, each a little smaller; its back. d: into the wall, in the building's cubes (unit), u: along the wall */
    (o.niches || []).forEach(function (q) {
      var D = q.d, U = q.u, S = [[0, 0.085, 0], [0.034, 0.15, 0], [0.068, 0.3, 1]];
      var pt = function (u, v, dd) { return o.at(q.x + U[0] * u + D[0] * dd, (q.h || 0) + v, q.y + U[1] * u + D[1] * dd); };
      var inw = [-D[0], 0, D[1]];/* toward the room, in the world (y is -z) */
      var d0 = 0, k;
      for (k = 0; k < S.length; k++) {
        var ins = S[k][0], d1 = S[k][1], u0 = -q.w / 2 + ins, u1 = q.w / 2 - ins, v0 = q.v0 + ins, v1 = q.v1 - ins;
        if (k) {/* the step: a frame facing the room, from the last size to this one */
          var pu0 = u0 - 0.034, pu1 = u1 + 0.034, pv0 = v0 - 0.034, pv1 = v1 + 0.034;
          face(pt(pu0, pv0, d0), pt(pu1, pv0, d0), pt(u1, v0, d0), pt(u0, v0, d0), inw, W);
          face(pt(pu1, pv0, d0), pt(pu1, pv1, d0), pt(u1, v1, d0), pt(u1, v0, d0), inw, W);
          face(pt(pu1, pv1, d0), pt(pu0, pv1, d0), pt(u0, v1, d0), pt(u1, v1, d0), inw, W);
          face(pt(pu0, pv1, d0), pt(pu0, pv0, d0), pt(u0, v0, d0), pt(u0, v1, d0), inw, W);
        }
        /* its four sides, from d0 to d1, each facing into the hollow */
        var Uw = [U[0], 0, -U[1]], Dn = [0, 1, 0];
        face(pt(u0, v0, d0), pt(u1, v0, d0), pt(u1, v0, d1), pt(u0, v0, d1), Dn, W);/* the sill: faces up */
        face(pt(u0, v1, d0), pt(u1, v1, d0), pt(u1, v1, d1), pt(u0, v1, d1), [0, -1, 0], W);
        face(pt(u0, v0, d0), pt(u0, v1, d0), pt(u0, v1, d1), pt(u0, v0, d1), Uw, W);
        face(pt(u1, v0, d0), pt(u1, v1, d0), pt(u1, v1, d1), pt(u1, v0, d1), [-Uw[0], 0, -Uw[2]], W);
        if (S[k][2]) face(pt(u0, v0, d1), pt(u1, v0, d1), pt(u1, v1, d1), pt(u0, v1, d1), inw, W);
        d0 = d1;
      }
      /* the lamp on its sill */
      var ls = S[S.length - 1], lx = q.x + D[0] * 0.19, ly = q.y + D[1] * 0.19, lh = (q.h || 0) + q.v0 + ls[0];
      lathe(lx, ly, lh, [[0.05, 0], [0.05, 0.018], [0.034, 0.03], [0.04, 0.055], [0.04, 0.105], [0.03, 0.118], [0.012, 0.135], [0, 0.15]], 0, Math.PI * 2, 12, [3, 5], [W, LC, W]);
      lamps.push({ p: o.at(lx, lh + 0.08, ly), r: 1.45, k: 0.5, box: q.box });
    });
    /* HANGING LAMPS: a rose on the ceiling, a rod, the lantern (its glass the lamp's colour), a drop below */
    (o.lamps || []).forEach(function (q) {
      var top = q.top, lh = q.at, hb = lh - 0.075;
      var pr = [[0.055, top], [0.055, top - 0.012], [0.03, top - 0.025], [0.009, top - 0.035], [0.009, lh + 0.13], [0.03, lh + 0.115], [0.075, lh + 0.08], [0.068, lh + 0.07],
        [0.07, lh + 0.0], [0.064, lh - 0.06], [0.07, lh - 0.07], [0.035, lh - 0.1], [0.01, lh - 0.13], [0, lh - 0.15]];
      lathe(q.x, q.y, 0, pr, 0, Math.PI * 2, 12, [3, 4, 7, 9], [W, W, W, LC, W]);
      lamps.push({ p: o.at(q.x, lh, q.y), r: 2.4, k: 0.62, box: q.box, hang: 1 });
    });
    /* THE SIDES OF THE HOLES in a screen: every star and plus, through the wall's thickness */
    (o.screens || []).forEach(function (q) {
      var s = PAT.s, nx = Math.round((q.u1 - q.u0) / s), ny = Math.round((q.v1 - q.v0) / s), th = q.t;
      var P3 = function (u, v, dd) { return q.pt(u, v, dd); };
      var ring = function (poly) {/* poly: [[u,v]...] counter-clockwise in (u,v) */
        for (var k = 0; k < poly.length; k++) {
          var a = poly[k], b = poly[(k + 1) % poly.length];
          var A = P3(a[0], a[1], -th), B = P3(b[0], b[1], -th), C = P3(b[0], b[1], th), Dd = P3(a[0], a[1], th);
          /* into the hole: the left of the edge (ccw), turned into the world by the screen's own axes */
          var eu = b[0] - a[0], ev = b[1] - a[1], nu = -ev, nv = eu, l = Math.hypot(nu, nv) || 1;
          face(A, B, C, Dd, q.dir(nu / l, nv / l), W);
        }
      };
      var star = function (cu, cv) { var p = [], a = PAT.a, R = a * Math.SQRT2, r = a * Math.sqrt(4 - 2 * Math.SQRT2), k; for (k = 0; k < 16; k++) { var t = k * Math.PI / 8, rr = k % 2 ? r : R; p.push([cu + rr * Math.cos(t), cv + rr * Math.sin(t)]); } return p; };
      var plus = function (cu, cv) { var L = PAT.pl, w = PAT.pw; return [[w, -L], [w, -w], [L, -w], [L, w], [w, w], [w, L], [-w, L], [-w, w], [-L, w], [-L, -w], [-w, -w], [-w, -L]].map(function (p) { return [cu + p[0], cv + p[1]]; }); };
      var iu, iv;
      for (iu = 0; iu < nx; iu++) for (iv = 0; iv < ny; iv++) ring(star(q.u0 + (iu + 0.5) * s, q.v0 + (iv + 0.5) * s));
      for (iu = 1; iu < nx; iu++) for (iv = 1; iv < ny; iv++) ring(plus(q.u0 + iu * s, q.v0 + iv * s));
    });
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), col: new Float32Array(col), sg: sg, lamps: lamps };
  }

  window.LAB_LOOK = { bw: BW, pat: PAT, fsDecl: DECL, fsTop: TOP, fsBody: body, flr: { vs: FLR_VS, fs: FLR_FS }, beam: { vs: BEAM_VS, fs: BEAM_FS }, glow: { vs: GLOW_VS, fs: GLOW_FS }, build: build };
})();
