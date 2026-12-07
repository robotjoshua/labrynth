/* LAB•RYNTH: THE NEW WORDS OF WISDOM (2026-11-25). Owner, after the Carrying took the levels' points: "let have new
   words of wisdom that we can record and update", then "Yes, record them". Seven sayings of our own for the seven
   points of wisdom that are not a level's: the crossing (0), the first find (7) and the five rests (6, 12, 18, 24, 30).
   They are the house's proverbs, not the carrier's voice: one for each place off the way. No writer is shown under them.
   Loaded after carrying.js. While `on` is true each stands in its point's real saying's place (kept on the entry as
   `was`), with its voice (voice/wisdom_voice.js, LAB_WISDOM_VOICE: the owner's ElevenLabs take, cut by
   concepts/voice_bank/wisdom_to_game.py) and its nine subtitles (as many sentences as the English). on:false, or
   ?wisdom=0 on the address, brings the real sayings back. To change a saying: change it here and in
   concepts/script_voice/elevenlabs/wisdom/, record, run wisdom_to_game.py. Translated by Claude, no native reader. */
var LAB_WISDOM={on:true,
 en:{
  0:"The door was shut only to the empty hand.",
  7:"A word stays where someone stopped for it.",
  6:"A wall is laid by one who will not sit in its shade.",
  12:"Set it down to weigh it. Nothing is weighed in the hand.",
  18:"From far off, every house is one light.",
  24:"Still water shows the light. Running water shows itself.",
  30:"It is nearest just before it is far again."},
 tr:{
  zh:{0:"那扇门，只对空着的手关上。",7:"有人为一句话停下，那句话就留在那里。",6:"砌墙的人，不会坐在墙的阴凉里。",12:"要称它，先放下它。手里的东西称不出分量。",18:"从远处看，每座房子都是一点灯火。",24:"静水照出灯火。流水只照出它自己。",30:"它最近的时候，正是又要远去的前一刻。"},
  hi:{0:"दरवाज़ा केवल ख़ाली हाथ के लिए बंद था।",7:"शब्द वहीं ठहरता है जहाँ कोई उसके लिए रुका।",6:"दीवार वह उठाता है जो उसकी छाँव में नहीं बैठेगा।",12:"तौलना हो तो उसे नीचे रखो। हाथ में कुछ नहीं तौला जाता।",18:"दूर से हर घर एक ही रोशनी है।",24:"ठहरा पानी रोशनी दिखाता है। बहता पानी अपने को दिखाता है।",30:"वह सबसे पास तभी होता है जब फिर दूर होने को होता है।"},
  es:{0:"La puerta solo estaba cerrada para la mano vacía.",7:"Una palabra se queda donde alguien se detuvo por ella.",6:"El muro lo levanta quien no se sentará a su sombra.",12:"Déjalo en el suelo para pesarlo. Nada se pesa en la mano.",18:"De lejos, cada casa es una sola luz.",24:"El agua quieta muestra la luz. El agua que corre se muestra a sí misma.",30:"Está más cerca justo antes de volver a estar lejos."},
  ar:{0:"لم يكن الباب مغلقًا إلا في وجه اليد الفارغة.",7:"تبقى الكلمة حيث توقف أحد من أجلها.",6:"يبني الجدار من لن يجلس في ظله.",12:"ضعه لتزنه. لا شيء يوزن في اليد.",18:"من بعيد، كل بيت ضوء واحد.",24:"الماء الساكن يُري الضوء. الماء الجاري يُري نفسه.",30:"يكون أقرب ما يكون قبيل أن يبتعد من جديد."},
  fr:{0:"La porte n’était fermée qu’à la main vide.",7:"Un mot reste là où quelqu’un s’est arrêté pour lui.",6:"Le mur est posé par celui qui ne s’assiéra pas à son ombre.",12:"Pose-le pour le peser. Rien ne se pèse dans la main.",18:"De loin, chaque maison est une seule lumière.",24:"L’eau calme montre la lumière. L’eau qui court se montre elle-même.",30:"C’est au plus près juste avant d’être loin de nouveau."},
  pt:{0:"A porta só estava fechada para a mão vazia.",7:"Uma palavra fica onde alguém parou por ela.",6:"O muro é erguido por quem não se sentará à sua sombra.",12:"Pousa-o para o pesar. Nada se pesa na mão.",18:"De longe, cada casa é uma só luz.",24:"A água parada mostra a luz. A água que corre mostra-se a si mesma.",30:"Está mais perto mesmo antes de voltar a estar longe."},
  ru:{0:"Дверь была закрыта только для пустой руки.",7:"Слово остаётся там, где ради него кто-то остановился.",6:"Стену кладёт тот, кто не сядет в её тени.",12:"Положи, чтобы взвесить. В руке ничего не взвесишь.",18:"Издалека каждый дом — один огонь.",24:"Стоячая вода показывает свет. Бегущая вода показывает себя.",30:"Ближе всего оно перед тем, как снова стать далёким."},
  ja:{0:"扉が閉ざされていたのは、空の手に対してだけだった。",7:"言葉は、誰かがそのために立ち止まった場所に残る。",6:"壁を積むのは、その陰に座ることのない者だ。",12:"量るなら、まず下に置け。手の中では何も量れない。",18:"遠くからは、どの家もひとつの灯りだ。",24:"静かな水は灯りを映す。流れる水は自分を映す。",30:"いちばん近いのは、また遠ざかるその直前だ。"},
  de:{0:"Die Tür war nur der leeren Hand verschlossen.",7:"Ein Wort bleibt, wo jemand seinetwegen stehen blieb.",6:"Die Mauer setzt einer, der nicht in ihrem Schatten sitzen wird.",12:"Leg es ab, um es zu wiegen. In der Hand wird nichts gewogen.",18:"Von fern ist jedes Haus ein einziges Licht.",24:"Stilles Wasser zeigt das Licht. Fließendes Wasser zeigt sich selbst.",30:"Am nächsten ist es, kurz bevor es wieder fern ist."}}};
(function(){if(typeof LAB_POINTS==='undefined')return;var C=LAB_WISDOM,k,g;
 try{if(/[?&]wisdom=0\b/.test(location.search))C.on=false;}catch(e){}
 if(!C.on)return;
 var PV=typeof LAB_POINTS_VOICE!=='undefined'?LAB_POINTS_VOICE.points:null,WV=typeof LAB_WISDOM_VOICE!=='undefined'?LAB_WISDOM_VOICE.points:{};
 for(k in C.en){var pt=LAB_POINTS.list[k];if(!pt||pt.carry)continue;/* a point the Carrying has taken is the Carrying's */
  pt.was={en:pt.en,by:pt.by,ref:pt.ref,tr:pt.tr};pt.en=C.en[k];pt.by='';pt.ref='';pt.tr='';pt.ours=1;
  if(typeof LAB_PASSAGES!=='undefined')for(g in C.tr){var T=LAB_PASSAGES.tr[g];if(T)T['p'+k]=C.tr[g][k];}
  if(PV){if(WV[k])PV[k]=WV[k];else delete PV[k];}}
})();
if(typeof module!=='undefined')module.exports=LAB_WISDOM;
