/* LAB•RYNTH: THE SCRIBE, the rules of writing (2026-11-24, owner: "we need to be able to write draw out a letter or
   puzzle for our alpha bet ... this should be fun and easy"; the pen is the Reader's beam: "lets have the pyramid do
   the writing since it has the laser"). No DOM and no drawing here: the page (index.html THE SCRIBE, GM_SCRIBE) asks
   these what a stroke did and draws it. Needs LAB_SCRIPT (script.js).

   A SLATE is a grid of studs (3 by 3 for a letter: the Corridors script's nine nodes, a to i) and the corridors
   between neighbours. The pen is put down on a stud and swept stud to stud; each corridor it crosses is written. A
   tap on a stud leaves a pip (the script's numbers are pips). A slate that WANTS a letter or a number holds only that:
   a line that is not in it falls away (never kept), so nothing is ever wiped and nobody is ever stuck; when all of it
   is written the slate is done. A FREE slate holds any line and is wiped whole; read() names what is on it.
   THE FOLLOWER walks a free slate's line (follow). THE HIDDEN LETTER is a text under a face, shown where the pen has
   been swept across it (rubbing, rub). */
var LAB_SCRIBE=(function(){'use strict';
function ek(a,b){return a<b?a+'_'+b:b+'_'+a;}
/* what a letter or a digit is on the nine studs: {E:{edge:1}, P:{stud:1}, ne, np}; stud n = x + 3y, y down */
var wantC={};
function want(ch){ch=String(ch).toUpperCase();if(wantC[ch])return wantC[ch];var G=LAB_SCRIPT.glyph(ch),o={E:{},P:{},ne:0,np:0,ch:ch},dig=/[0-9]/.test(ch);
 G.cells.forEach(function(c){var x=c[0],y=c[1];
  if(x%2===0&&y%2===0){if(dig){o.P[x/2+3*(y/2)]=1;o.np++;}return;}
  var a,b;if(x%2){a=(x-1)/2+3*(y/2);b=a+1;}else{a=x/2+3*((y-1)/2);b=a+3;}o.E[ek(a,b)]=1;o.ne++;});
 return wantC[ch]=o;}
/* a slate: {w, h, E (drawn: edge -> when), P (pips), want (or null: free), no (studs nothing can cross), pen, done} */
function slate(o){o=o||{};return {w:o.w||3,h:o.h||3,E:{},P:{},want:o.ch!=null?want(o.ch):null,ch:o.ch==null?null:String(o.ch).toUpperCase(),no:o.no||{},pen:null,done:false,nE:0,nP:0};}
function xy(S,n){return [n%S.w,(n/S.w)|0];}
/* the studs from a (not counted) to b (counted): straight, or round one corner (xFirst says which leg first); null if
   they are too far apart to have been one sweep */
function path(S,a,b,xFirst){var A=xy(S,a),B=xy(S,b),dx=B[0]-A[0],dy=B[1]-A[1],out=[],x=A[0],y=A[1];if(Math.abs(dx)+Math.abs(dy)>3)return null;
 if(xFirst==null)xFirst=Math.abs(dx)>=Math.abs(dy);
 function rx(){while(x!==B[0]){x+=dx>0?1:-1;out.push(x+y*S.w);}}function ry(){while(y!==B[1]){y+=dy>0?1:-1;out.push(x+y*S.w);}}
 if(xFirst){rx();ry();}else{ry();rx();}return out;}
function check(S){if(!S.want||S.done)return false;var k;for(k in S.want.E)if(S.E[k]==null)return false;for(k in S.want.P)if(S.P[k]==null)return false;S.done=true;return true;}
/* the pen goes down on stud n */
function down(S,n,t){if(S.done||S.no[n])return false;S.pen={n:n,moved:false,t:t};return true;}
/* the pen, down, reaches stud n. Returns what happened, in order: {k:'edge'|'bad'|'over'|'stop', a, b} and a last
   {k:'done'} when that finished the slate. A bad line is not kept; the pen goes on from its far stud all the same */
function to(S,n,t,xFirst){var ev=[],pn=S.pen;if(!pn||S.done||n===pn.n)return ev;var W=path(S,pn.n,n,xFirst);if(!W){pn.n=n;pn.moved=true;return ev;}
 for(var i=0;i<W.length;i++){var a=pn.n,b=W[i],k=ek(a,b);if(S.no[b]){ev.push({k:'stop',a:a,b:b});break;}
  pn.moved=true;
  if(S.want&&!S.want.E[k])ev.push({k:'bad',a:a,b:b});
  else if(S.E[k]!=null)ev.push({k:'over',a:a,b:b});
  else{S.E[k]=t;S.nE++;ev.push({k:'edge',a:a,b:b});}
  pn.n=b;if(check(S)){ev.push({k:'done'});S.pen=null;break;}}
 return ev;}
/* the pen is lifted: a tap that never left its stud leaves a pip there (or, on a free slate, takes it off again) */
function up(S,t){var ev=[],pn=S.pen;S.pen=null;if(!pn||S.done||pn.moved)return ev;var n=pn.n;
 if(S.want){if(!S.want.np)return ev;/* a letter's slate takes no pips */
  if(!S.want.P[n])ev.push({k:'badpip',a:n});else if(S.P[n]==null){S.P[n]=t;S.nP++;ev.push({k:'pip',a:n});}}
 else if(S.P[n]!=null){delete S.P[n];S.nP--;ev.push({k:'unpip',a:n});}
 else{S.P[n]=t;S.nP++;ev.push({k:'pip',a:n});}
 if(check(S))ev.push({k:'done'});return ev;}
function wipe(S){var n=S.nE+S.nP;S.E={};S.P={};S.nE=0;S.nP=0;S.pen=null;S.done=false;return n;}
/* how much of what it wants is drawn, 0 to 1 */
function part(S){if(!S.want)return 0;var W=S.want,n=0,k;for(k in W.E)if(S.E[k]!=null)n++;for(k in W.P)if(S.P[k]!=null)n++;return n/Math.max(1,W.ne+W.np);}
/* what is on a 3 by 3 slate, read: the letter or the digit whose lines and pips are exactly these, or null */
var ALL='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function read(S){if(S.w!==3||S.h!==3||!(S.nE+S.nP))return null;for(var i=0;i<ALL.length;i++){var W=want(ALL[i]),k,ok=W.ne===S.nE&&W.np===S.nP;
  if(ok)for(k in W.E)if(S.E[k]==null){ok=false;break;}if(ok)for(k in W.P)if(S.P[k]==null){ok=false;break;}if(ok)return ALL[i];}return null;}
/* THE FOLLOWER: at stud `at`, having come from `from` (null at the start), which stud next along the line: straight
   on first, then the turn to its right, then to its left; never back the way it came, never a line it has walked
   (used: {edge:1}), never onto a stud in S.no. -1: the line ends here */
function follow(S,at,from,used){var A=xy(S,at),D=from==null?[[1,0],[0,1],[-1,0],[0,-1]]:(function(){var F=xy(S,from),dx=A[0]-F[0],dy=A[1]-F[1];return [[dx,dy],[-dy,dx],[dy,-dx]];})();
 for(var i=0;i<D.length;i++){var x=A[0]+D[i][0],y=A[1]+D[i][1];if(x<0||y<0||x>=S.w||y>=S.h)continue;var n=x+y*S.w,k=ek(at,n);if(S.E[k]==null||(used&&used[k])||S.no[n])continue;return n;}
 return -1;}
/* THE HIDDEN LETTER: a text hidden under a face, on a grid of modules (the letters in a row, `pad` modules clear all round;
   cols and at: a wider face, and the module the text starts on, so it has to be looked for).
   {cols, rows, m ('x,y' -> 1: a module of a letter), n, r (rubbed: 'x,y' -> when), got, done} */
function rubbing(text,pad,cols,at){pad=pad==null?2:pad;var T=LAB_SCRIPT.tokens(text),x=at==null?pad:at,m={},n=0,cells=[];
 T.forEach(function(t,i){var G=LAB_SCRIPT.glyph(t.ch);G.cells.forEach(function(c){var k=(x+c[0])+','+(pad+c[1]);if(!m[k]){m[k]=1;n++;cells.push([x+c[0],pad+c[1]]);}});x+=G.w+(i<T.length-1?LAB_SCRIPT.GAPM:0);});
 return {cols:Math.max(cols||0,x+pad),rows:5+2*pad,m:m,n:n,cells:cells,r:{},nr:0,got:0,done:false,text:text};}
/* the pen swept at (u, v) modules, over rad modules: the modules newly rubbed [[x,y,isLetter]...]. It is
   done when `need` of the letter's modules show (the rest come up by themselves: the page's flourish) */
function rub(R,u,v,rad,t,need){var out=[],x0=Math.max(0,Math.floor(u-rad)),x1=Math.min(R.cols-1,Math.floor(u+rad)),y0=Math.max(0,Math.floor(v-rad)),y1=Math.min(R.rows-1,Math.floor(v+rad)),x,y;
 for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){var dx=x+.5-u,dy=y+.5-v,k=x+','+y;if(dx*dx+dy*dy>rad*rad||R.r[k]!=null)continue;R.r[k]=t;R.nr++;var L=!!R.m[k];if(L)R.got++;out.push([x,y,L]);}
 if(!R.done&&R.got>=R.n*(need==null?.9:need))R.done=true;return out;}
return {want:want,slate:slate,down:down,to:to,up:up,wipe:wipe,part:part,read:read,follow:follow,path:path,rubbing:rubbing,rub:rub,ek:ek,xy:xy};})();
if(typeof module!=='undefined')module.exports=LAB_SCRIBE;
