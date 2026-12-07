/* LAB•RYNTH: THE OLD TONGUE, for the voice of the written walls (app/passages/; not loaded by the game yet). (2026-11-23, owner: the letter-by-letter readings sounded "cartoonish", then "Needs to be more poetic").
   A language of words: every English word has one word of its own here, always the same, so the passages' repetitions,
   parallels and refrains are heard. The small words are made by hand; every other word is grown from its spelling
   (a hash) out of soft syllables: open vowels, liquids and nasals, a closing n, l, r, m or sh. Words of one English
   syllable get one or two, longer words up to four. It is invented: some small words are made to echo Akkadian
   (ana, ina, kima, arki, pana, inanna, shapal, iqbi), which gives it its colour; it is not Akkadian. */
var TONGUE=(function(){
var SMALL={the:'an',a:'e',an:'e',and:'u',of:'sa',to:'ana',in:'ina',into:'inna',on:'eli',at:'ad',by:'iba',for:'ash',from:'issa',with:'imma',
 is:'el',was:'elu',are:'elim',were:'elun',be:'hel',been:'helen',has:'hav',have:'hav',had:'havu',do:'du',did:'dun',does:'dush',
 not:'lo',no:'lo',nor:'lon',nothing:'lomen',none:'loma',never:'loman',
 i:'emi',me:'emi',my:'emu',mine:'emun',you:'tavi',your:'tavu',he:'sha',him:'shan',his:'shu',she:'shi',her:'shiu',it:'ti',its:'tiu',
 we:'nai',us:'nai',our:'naiu',they:'ani',them:'anim',their:'aniu',who:'mani',whom:'manim',whose:'maniu',what:'mena',which:'menu',
 this:'ki',that:'kel',these:'kim',those:'kelim',there:'kelu',here:'kiu',then:'kesh',when:'enma',where:'ali',how:'ashu',why:'ammi',
 if:'shum',so:'ken',but:'ullu',or:'ulu',as:'kima',than:'elam',all:'kal',every:'kali',each:'kalu',one:'ish',two:'shin',
 will:'ira',shall:'ira',can:'ilu',could:'ilun',may:'mai',must:'mur',would:'irun',should:'irun',let:'ilai',
 up:'ela',down:'shapal',out:'asi',over:'eli',under:'shapil',before:'pana',after:'arki',again:'turra',still:'nuh',now:'inanna',
 yes:'ai',o:'ai',said:'iqbi',says:'iqab',say:'qabi',say_:'qabi'};
var ON=['m','n','l','r','s','sh','h','k','t','d','b','v','y','z'];
var ONW=[6,6,7,6,4,3,3,3,3,2,2,2,2,1];
var V=['a','a','a','e','e','i','i','o','u','u'],LONG={a:'aa',e:'ee',i:'ii',o:'oo',u:'uu'};
var CODA=['n','l','r','m','sh','','','',''];
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){var x=seed||1;return function(){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};}
function pick(r,a,w){if(!w)return a[Math.floor(r()*a.length)];var t=0,i;for(i=0;i<w.length;i++)t+=w[i];var u=r()*t;for(i=0;i<a.length;i++){u-=w[i];if(u<0)return a[i];}return a[a.length-1];}
function sylls(w){var m=w.toLowerCase().replace(/e$/,'').match(/[aeiouy]+/g);return Math.max(1,m?m.length:1);}
var cache={};
function word(w){var k=w.toLowerCase().replace(/[^a-z]/g,'');if(!k)return '';if(SMALL[k]!=null)return SMALL[k];if(cache[k])return cache[k];
 var r=rng(hash(k)),n=Math.min(4,Math.max(2,sylls(k)+(r()<.35?1:0))),out='',prev='';
 for(var i=0;i<n;i++){var o=pick(r,ON,ONW);if(o===prev)o="l";if(i===0&&r()<.3)o="";var v=pick(r,V);if(i===n-1&&r()<.22)v=LONG[v];out+=o+v;prev=o;}
 var c=pick(r,CODA);out+=c;out=out.replace(/(.)\1\1/g,'$1$1');return cache[k]=out;}
/* a text in the old tongue: the English's sentences, words and commas kept, each sentence a line */
function speak(text){var S=(typeof LAB_SCRIPT!=='undefined'?LAB_SCRIPT.sentences(text):[text]);
 return S.map(function(s){var t=s.replace(/[’']/g,'').replace(/[A-Za-z]+/g,function(m){return word(m);}).replace(/\s+/g,' ').trim();return t.charAt(0).toUpperCase()+t.slice(1);});}
return {word:word,speak:speak,SMALL:SMALL};})();
if(typeof module!=='undefined')module.exports=TONGUE;
