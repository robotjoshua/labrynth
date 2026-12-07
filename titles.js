/* LAB•RYNTH: THE TITLES (2026-11-24, owner: "can we add better level titles"). What the player reads as a building's
   name: under the seal on arrival, on the world map, on the Levels list, on the Continue row and the rest card.
   A recipe's "what" in story.js stays as it is: that is the working name (what is in the building), used by the records
   and the tests, and it is still shown small on the Levels list. Change a title here and nowhere else.

   Each title is taken from the building's own written wall (passages.js) and is in the naming form of the people whose
   land it stands in (concepts/LABRYNTH_the_telling.md):
     the brick (regions I and V)      a house name, "House of ...", as Sumerian temples were named
     the scale (II)                   the name of a gate's keeper, as the bolt and the threshold are named on level 6's wall
     the scale, come round (VI)       what is said in a spell for the dead
     the question (III)               a question
     the question, come round (VII)   a fable's title, "The ... and the ..."
     the still water (IV)             a doing, as a chapter is headed
     all four (VIII)                  one of each, ending on a house name: level 40 answers level 1
   Rules, held by test/titlestest.cjs: every Story building has one, no two are the same, none is over 28 characters
   (the longest working name, so the line under the seal never grows). */
var STORY_TITLES={world:'story-1',
 lv:[null,
  /* THE CARRYING (2026-11-25, owner: "update the titles from the new lines"): each level's title is now taken from its
     two lines of the short script (app/passages/carrying.js), in the same naming forms as above. Kept where the old
     title's words are still on the wall or are the ring's latch: 1, 16, 18, 20, 22, 36, 39, 40 */
  /* I Threshold */
  'House of the Round Thing','House of the First Stone','House Where It Waits','House of One Brick','House of the Thing of Clay',
  /* II Galleries */
  'The Gate That Wanted a Key','The One Who Went Under','The Eye in the Wall','Whoever Walks Tall','The One Who Was Weighed',
  /* III The Outer Wall */
  'Who Walks Overhead?','Was There Only One?','How Many Rooms?','Only Higher?','Who Looked Down?',
  /* IV The Machine */
  'Asking the Pillar','Keeping Time','Lifting and Falling','Stopping','The Small Closed Box',
  /* V Nearest */
  'House of the Tied Rope','House of the Far Side','House That Keeps Time','House of the Broken Wall','House of the Empty Hand',
  /* VI Return */
  'It Stays. I Go.','One Step','Wanting Nothing','Under Arms All the Way','This Time It Comes',
  /* VII Descent */
  'The Height and the Ground','The Teeth and the Bar','The Payer and the Walls','The Floor and the Gap','The Maker and the Eye',
  /* VIII toward the House */
  'Not Yet Settled','Rings in Rings','Few Words Now','In Sight of It','House of the Going Round'],
 /* the side buildings and the centre, by cell (cells do not move when the world is searched again with --keep) */
 side:{
  /* the rests, counted as level 39 is "the last rest" */
  '2,7':'The First Rest','0,5':'The Second Rest','1,1':'The Third Rest','5,0':'The Fourth Rest','7,2':'The Fifth Rest',
  /* the finds */
  '1,7':'House of the Long Hall','5,8':'House of the Ways','0,6':'Seen From Afar','3,0':'Where Does It Lead?','8,0':'Counting Nine','6,2':'House of the One Who Fetches',
  /* the shapes given, and the lift's lesson */
  '0,4':'The Floor That Rises','0,1':'What Falls Slowly?','6,0':'Learning to Stop','5,2':'House of the Hook','8,8':'O My Weight',
  /* the centre */
  '4,4':'The Tower'}};
/* the title of a story cell c at "x,y" (k); the working name where there is none */
function storyTitle(c,k){var T=typeof STORY_TITLES!=='undefined'?STORY_TITLES:null,t=T&&c?(c.n?T.lv[c.n]:T.side[k]):null;return t||(c&&c.what)||'';}
if(typeof module!=='undefined')module.exports={STORY_TITLES:STORY_TITLES,storyTitle:storyTitle};
