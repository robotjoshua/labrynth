/* LAB•RYNTH: THE CORRIDORS SCRIPT, for the game (2026-11-23). The letter table is concepts/corridors_script.js's (the
   owner picked Corridors on 2026-11-23): each letter a tree of corridors on a 3 by 3 of nodes, drawn on 5 by 5
   modules, node (x,y) at module (2x,2y), a corridor the module between two nodes. No DOM here: the page asks for a
   panel (LAB_SCRIPT.panel) and draws its cells as openings cut through a wall.
   A word dot between words, an end wall after a sentence; other punctuation is not written. */
var LAB_SCRIPT=(function(){'use strict';
var NODE={a:[0,0],b:[1,0],c:[2,0],d:[0,1],e:[1,1],f:[2,1],g:[0,2],h:[1,2],i:[2,2]};
var COR={E:'de ef eb',T:'be de ef eh',A:'ab bc be eh',O:'ad dg de ef',I:'ad de ef fi',N:'ab be ef fi',S:'gd de eb bc',H:'ad de eh hi',
 R:'ab ad dg gh hi',D:'ab bc cf fi ih',L:'ad dg gh hi if',C:'ab bc be ed dg',U:'ab ad de dg gh',M:'bc cf fi fe ih',W:'ab bc cf fe ed',F:'be eh dg gh hi',
 G:'ab be ed dg gh hi',Y:'ad de eb bc cf fi',P:'ab bc cf fi ih hg',B:'gd da ab bc cf fe',V:'ab bc be eh gh hi',K:'ad dg de ef cf fi',J:'ab bc cf fi fe ed',X:'ad dg gh hi fi de',
 Q:'ab bc cf fe ed dg gh hi',Z:'ab bc cf fi ih hg gd de'};
var PIPS={'0':'bdfh','1':'e','2':'ai','3':'aei','4':'acgi','5':'acegi','6':'adgcfi','7':'adgcfie','8':'abcdfghi','9':'abcdefghi'};
var GAPM=2,LH=5,LG=3,cache={};
function P(n){return [NODE[n][0]*2,NODE[n][1]*2];}
/* a glyph: {w (modules), cells:[[x,y]...]} in the order the walker digs them */
function glyph(ch){if(cache[ch])return cache[ch];var g;
 if(ch===' ')g={w:1,cells:[[0,2]],dot:1};
 else if(ch==='.')g={w:1,cells:[[0,0],[0,1],[0,2],[0,3],[0,4]],end:1};
 else if(PIPS[ch])g={w:5,cells:PIPS[ch].split('').map(P)};
 else{var E=COR[ch].split(' '),adj={},seen={},cells=[];
  E.forEach(function(s){(adj[s[0]]=adj[s[0]]||[]).push(s[1]);(adj[s[1]]=adj[s[1]]||[]).push(s[0]);});
  (function dfs(n){seen[n]=1;cells.push(P(n));(adj[n]||[]).forEach(function(m){if(seen[m])return;cells.push([NODE[n][0]+NODE[m][0],NODE[n][1]+NODE[m][1]]);dfs(m);});})(E[0][0]);
  g={w:5,cells:cells};}
 g.seg=outline(g.cells);return cache[ch]=g;}
/* the union outline of a set of cells as segments [x0,y0,x1,y1] (no line between two cells of one opening) */
function outline(cells){var E={},k,out=[];
 function add(x0,y0,x1,y1){var r=x1+','+y1+'>'+x0+','+y0;if(E[r]){delete E[r];return;}E[x0+','+y0+'>'+x1+','+y1]=[x0,y0,x1,y1];}
 cells.forEach(function(c){var x=c[0],y=c[1];add(x,y,x+1,y);add(x+1,y,x+1,y+1);add(x+1,y+1,x,y+1);add(x,y+1,x,y);});
 for(k in E)out.push(E[k]);return out;}
/* the text as written: [{ch, ci (index in the source text)}], spaces folded to one word dot, . ? ! to an end wall */
function tokens(text){var out=[],i,c,u,last=' ';
 for(i=0;i<text.length;i++){c=text[i];u=c.toUpperCase();
  if(/[A-Z0-9]/.test(u)){out.push({ch:u,ci:i});last=u;}
  else if(/[.?!]/.test(c)){if(last!=='.'){out.push({ch:'.',ci:i});last='.';}}
  else if(/\s/.test(c)){if(last!==' '&&last!=='.'){out.push({ch:' ',ci:i});last=' ';}}}
 return out;}
/* break into lines of at most maxW modules, at word dots (the dot itself starts no line) */
function lines(T,maxW){var L=[],cur=[],w=0,word=[],ww=0;
 function flush(){if(!word.length)return;var need=(cur.length?w+GAPM:0)+ww;if(cur.length&&need>maxW){L.push(cur);cur=[];w=0;need=ww;}cur=cur.concat(word);w=need;word=[];ww=0;}
 T.forEach(function(t){var G=glyph(t.ch);if(t.ch===' '){flush();if(cur.length){cur.push(t);w+=GAPM+G.w;}return;}
  ww+=(word.length?GAPM:0)+G.w;word.push(t);if(t.ch==='.')flush();});
 flush();if(cur.length)L.push(cur);
 return L.map(function(row){while(row.length&&row[row.length-1].ch===' ')row.pop();return row;});}
/* A PANEL: the text laid out to fill W by H (any unit), centred lines. Returns {m (unit per module), W, H, glyphs:[{x,y
   (modules from the panel's top left), G, ci, k (order)}], n}. The module is the largest that fits */
function panel(text,W,H){var T=tokens(text),best=null,maxW,Ls,rows,wm,hm,m;
 for(maxW=60;maxW<=1200;maxW+=4){Ls=lines(T,maxW);rows=Ls.length;
  wm=Math.max.apply(null,Ls.map(function(r){return width(r);}));hm=rows*LH+(rows-1)*LG;
  m=Math.min(W/(wm+4),H/(hm+4));if(!best||m>best.m)best={m:m,Ls:Ls,wm:wm,hm:hm};}
 var out=[],k=0,y0=(H/best.m-best.hm)/2;
 best.Ls.forEach(function(r,li){var x=(W/best.m-width(r))/2;r.forEach(function(t){var G=glyph(t.ch);out.push({x:x,y:y0+li*(LH+LG),G:G,ci:t.ci,ch:t.ch,k:k++});x+=G.w+GAPM;});});
 return {m:best.m,W:W,H:H,glyphs:out,n:out.length,text:text};}
function width(r){return r.reduce(function(s,t){return s+glyph(t.ch).w+GAPM;},0)-GAPM;}
/* SENTENCES of any language, for the subtitles: split after . ? ! 。 ！ ？ ؟ । keeping the mark; a colon or semicolon is no break */
function sentences(s){var out=[],cur='',i,c;
 for(i=0;i<s.length;i++){c=s[i];cur+=c;if(/[.?!。！？؟।]/.test(c)&&!/[.?!。！？؟।"”»」’]/.test(s[i+1]||' ')){out.push(cur.trim());cur='';}}
 if(cur.trim())out.push(cur.trim());return out.filter(Boolean);}
/* SPOKEN (the concept's, concepts/corridors_script.js, 2026-11-23): the script read aloud, one syllable a letter. The
   vowel says how long the letter's walk is (3 corridors i, 4 e, 5 a, 6 o, 8 u: short walks bright, long walks dark),
   the consonant how common the letter is among those of its length (l m n s v r k h, in order of use). So E is li,
   T le, A me, Q lu, Z mu. Numbers are d and t with the vowels (1 di ... 5 du, 6 ti ... 0 tu). Words keep their
   breaks; a sentence ends where the English does. say(text) gives the sentences in the old tongue */
var FREQ='ETAOINSHRDLCUMWFGYPBVKJXQZ',VOW={3:'i',4:'e',5:'a',6:'o',8:'u'},CONS='lmnsvrkh',SAY={};
(function(){var at={};FREQ.split('').forEach(function(L){var n=COR[L].split(' ').length;at[n]=at[n]||0;SAY[L]=CONS[at[n]++]+VOW[n];});
 '1234567890'.split('').forEach(function(d,i){SAY[d]=(i<5?'d':'t')+'ieaou'[i%5];});})();
function sayWord(w){return w.toUpperCase().replace(/[^A-Z0-9]/g,'').split('').map(function(c){return SAY[c]||'';}).join('');}
function say(text){return sentences(text).map(function(s){return s.split(/\s+/).map(sayWord).filter(Boolean).join(' ');});}
return {glyph:glyph,tokens:tokens,panel:panel,sentences:sentences,outline:outline,GAPM:GAPM,SAY:SAY,say:say,sayWord:sayWord};})();
