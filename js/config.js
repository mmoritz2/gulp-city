/* Tuning. Change these to change how the game feels. */
const N=8, PITCH=40, HALF=N*PITCH/2, SHORE=HALF+20, LIMIT=HALF+16;       // city grid, in metres
const HOLES=12;                                                          // how many holes in a full match
const RADII =[1.1,1.5, 2, 2.6,3.3,4.1, 5,  6, 7.2, 8.6,10.2, 12,  14, 16.5, 19.5,  23,   27];  // hole radius at each size
const GROWTH=[0,   8, 24, 55,110,200,340,540, 830,1230,1800,2600,3700,5400, 8200,12500,19000]; // food needed for each size
const FIT=.95;                 // things with `need` under radius * FIT are helped down; bigger ones are left to the physics
const BIGGER=1.12;             // how much wider a hole must be to swallow another hole
const MATCH=120, MAYHEM=90;    // seconds in a battle, and in Mayhem
const RUSH=20;                 // final seconds that count double
const REGROW=[24,16];          // battles: eaten things return after base + random seconds
const speedOf=r=>10.5+r*.75;
const camOf=r=>22+Math.min(r,16.5)*5.7+Math.max(0,r-16.5)*4;             // how high the camera sits
const BOOST={speed:1.75,drain:.62,refill:.05,perFood:.012}; // boost tank runs 0..1

// Eat quickly to build a chain. Each step is [things in a row, score multiplier, seconds allowed between bites, shout]
const CHAIN=[[0,1,1.7,''],[10,2,1.5,'Peckish'],[25,3,1.3,'Hungry'],[50,4,1.15,'Ravenous'],[100,5,1,'Bottomless']];

const SPIT={room:5,cool:.28,speed:34,range:34};  // how many meals you can hold ready, seconds between shots, metres a second, reach
// Your big move. Eating charges it, then it drags in everything within reach, including things `bite` times too big for you.
const VORTEX={secs:3.2,warn:.9,reach:r=>13+r*1.9,bite:1.35,level:.97,drag:15,perFood:.0085,perHit:.1};
const PICKS=[0,4,8,11];                            // you choose an upgrade at the start, then at these sizes
const LIZARD={need:11,least:2.2};                // she shrinks from `need` to `least` as you hit her
// What happens when. Battles and Mayhem count seconds left, the others count seconds played. A, B, C and D are drawn at random.
const PLAN={battle:[[107,'A'],[92,'truck'],[76,'B'],[58,'lizard'],[42,'C'],[23,'pinata']],
  mayhem:[[84,'A'],[75,'truck'],[66,'B'],[55,'lizard'],[44,'C'],[32,'D'],[21,'pinata']],
  knockout:[[11,'A'],[32,'B'],[54,'C'],[76,'D']],
  teams:[[107,'A'],[92,'truck'],[76,'B'],[58,'lizard'],[42,'C'],[23,'pinata']],
  ball:[[122,'ducks'],[88,'goldball'],[54,'meteors']],
  boss:[[118,'truck'],[84,'A'],[48,'B']],
  solo:[[30,'A'],[70,'B'],[110,'lizard'],[150,'C'],[200,'D'],[250,'A'],[300,'B'],[350,'C']]};

const own=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k),fin=(v,d=0)=>Number.isFinite(v)?v:d;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, TAU=Math.PI*2, lerp=(a,b,u)=>a+(b-a)*u;
// The ladder. Win to go up one, win by double to go up two, finish in the last two to go down one.
const RANKS=['Drain','Pothole','Manhole','Ditch','Quarry','Crater','Sinkhole','Canyon','Abyss','Black Hole'];
const TILT={battle:-.8,mayhem:1.3,knockout:-1,teams:-.3,ball:.8};    // rungs added in each mode, because some are naturally easier
// How good rivals are, from u=0 on the bottom rung to u=1 at the top
const TOUGH={
  pace:u=>[lerp(.62,.9,u),lerp(.82,1.06,u)],   // slowest and quickest rival, as a share of your top speed
  think:u=>[lerp(.45,.1,u),lerp(.6,.12,u)],    // seconds between decisions: base + random extra
  hunt:u=>.2+u*.6,                             // chance per decision of chasing a smaller hole
  shoot:u=>lerp(8,2.2,u),                      // seconds between one rival's shots
  aimed:u=>lerp(7,1.7,u),                      // least time between shots at you, from all of them together
  miss:u=>lerp(7,1,u),                         // how far off they aim, in metres
  swat:u=>.04+u*.36,                           // chance of knocking your shot back at you
  feed:u=>lerp(1,1.45,Math.max(0,u-.3)/.7),    // from the middle rungs up, each meal is worth this much more to them
  perks:u=>Math.round(u*2.6),                  // upgrades they start with
  vortex:u=>lerp(.3,.65,u),                    // how fast their vortex charges next to yours
  chain:u=>Math.round(lerp(3,5,u))};           // highest chain multiplier they can earn
const RIVAL_SIGHT=r=>16+r*3;   // how far a rival can spot food
// Everyone has a habit: how keen they are on hunting, spitting and power-ups
const RIVALS=[['Pothole Pete','#ffd21f',{hunt:.7,spit:.7,grab:.7}],['Miss Chasm','#ff5fa2',{hunt:.6,spit:2,grab:.8}],['Void Floyd','#9b6bff',{hunt:1.8,spit:.8,grab:.8}],['Drain Brain','#39d0c0',{hunt:.7,spit:.9,grab:2.2}],
  ['Doughnut Dan','#ff9d5c',{hunt:.5,spit:.6,grab:.7}],['Sinkerella','#7fd4ff',{hunt:1.1,spit:1.4,grab:1.2}],['Hungry Gary','#a7e05a',{hunt:1.4,spit:1.1,grab:1}],
  ['Abyss Abby','#ff7a5c',{hunt:1.6,spit:1.3,grab:.6}],['Captain Cavity','#c8ff5a',{hunt:.9,spit:1.8,grab:1}],['Sir Gulpalot','#e8c07a',{hunt:1.2,spit:.6,grab:1.7}],['Nom Nom','#8fa3ff',{hunt:.4,spit:.5,grab:1.2}]];
const KNOCK={first:18,round:9,level:.78};     // seconds before the first knockout, seconds after that, and how far everyone is topped up towards the biggest
const RIMS=['#ff3d2e','#ffd21f','#2fc7ff','#ff5fa2','#7be04b','#ffffff'];

// Hole insides, unlocked with stars from finishing goals
const SKINS=[['Sinkhole',0],['Lava',2],['Whirlpool',5],['Deep space',9],['Treasure',14],['Monster',20],['Disco',26],['Black hole',34]];

const POWERS={
  magnet:{name:'Magnet',secs:8,color:'#ff4438',tip:'Everything nearby slides in'},
  turbo:{name:'Turbo',secs:7,color:'#ffd21f',tip:'Free boost, no waiting'},
  mega:{name:'Mega',secs:8,color:'#58e07a',tip:'Two sizes bigger'},
  freeze:{name:'Freeze',secs:6,color:'#7fdcff',tip:'Rivals stuck in place'},
  quake:{name:'Quake',secs:0,color:'#ff8a2b',tip:'Everything falls over'},
  shrink:{name:'Shrink ray',secs:7,color:'#c86bff',tip:'Rivals are two sizes smaller',vs:1},
  ink:{name:'Ink',secs:5,color:'#7d6bff',tip:'Rivals cannot see a thing',vs:1},
  swap:{name:'Size swap',secs:8,color:'#ff6fb5',tip:'',vs:1}};
// what shows under the clock while something is affecting you: [name, colour, seconds]
const CHIPS={frenzy:['Frenzy','#ff8a2b',6],magnet:['Magnet','#ff4438',8],turbo:['Turbo','#ffd21f',7],mega:['Mega','#58e07a',8],freeze:['Freeze','#7fdcff',6],small:['Shrunk','#c86bff',7],ink:['Inked','#7d6bff',5],trade:['Size swap','#ff6fb5',8]};
// Teams: a name, a colour for the signs, and a shade for each hole
const TEAMS=[null,{name:'Red team',c:'#ff3d2e',shades:['#ff3d2e','#ff8a3d','#ff6f91','#ffb03d','#e0457b','#ff5a1f','#d9402c','#ffa07a']},{name:'Blue team',c:'#2fa8ff',shades:['#2fc7ff','#3d7bff','#39d0c0','#8f8bff','#5aa9ff','#1fb5a5','#6f6bff','#9fd8ff']}];

// Three of these are picked for each match. `v` reads progress, `n` is the target.
const GOALS=[
  {t:'Eat 6 taxis',at:{moon:'Eat 6 moon taxis',candy:'Eat 6 lemon taxis'},n:6,v:m=>m.ate.taxi||0},
  {t:'Eat 35 people',at:{moon:'Eat 35 astronauts',candy:'Eat 35 gingerbread people'},n:35,v:m=>m.ate.person||0},
  {t:'Eat 30 cars',at:{moon:'Eat 30 moon buggies',candy:'Eat 30 sweet cars'},n:30,v:m=>m.ate.car||0},
  {t:'Eat 3 buses',at:{moon:'Eat 3 moon buses',candy:'Eat 3 chocolate buses'},n:3,v:m=>m.ate.bus||0},
  {t:'Eat 6 houses',at:{moon:'Eat 6 dome homes',candy:'Eat 6 sweet houses'},n:6,v:m=>(m.ate.house||0)+(m.ate.villa||0)},
  {t:'Eat a skyscraper',at:{moon:'Eat a ring tower',candy:'Eat a macaron tower'},n:1,v:m=>m.ate.tower||0},
  {t:'Eat a doughnut shop',at:{moon:'Eat a saucer café'},n:1,has:'donut',v:m=>m.ate.donut||0},
  {t:'Blow up a tanker',at:{moon:'Blow up an oxygen tanker',candy:'Pop a fizzy tanker'},n:1,v:m=>(m.ate.tanker||0)+(m.ate.station||0)},
  {t:'Chain 100 in a row',n:100,v:m=>m.bestChain},
  {t:'Reach size 10',n:10,v:m=>m.lv+1},
  {t:'Reach size 14',n:14,v:m=>m.lv+1},
  {t:'Clear 3 city blocks',n:3,v:m=>m.clears},
  {t:'Eat a Ferris wheel',n:1,v:m=>(m.ate.wheel||0)+(m.ate.hoop||0)},
  {t:'Eat 8 zoo animals',at:{moon:'Eat 8 aliens',candy:'Eat 8 sweet animals'},n:8,v:m=>PETS.reduce((n,k)=>n+(m.ate[k]||0),0)},
  {t:'Eat the jet',at:{moon:'Eat the space shuttle'},n:1,v:m=>m.ate.jet||0},
  {t:'Eat the rocket',at:{candy:'Eat the rocket lolly'},n:1,v:m=>m.ate.rocket||0},
  {t:'Eat 5 container stacks',n:5,v:m=>m.ate.stack||0},
  {t:'Stop the runaway wheel',n:1,v:m=>m.ate.hoop||0,ev:'hoop'},
  {t:'Eat 40 trees',at:{moon:'Eat 40 dishes, spires or crystals',candy:'Eat 40 lollies, flosses or canes'},n:40,v:m=>['tree','pine','palm','xmas','bigtree'].reduce((n,k)=>n+(m.ate[k]||0),0)},
  {t:'Grab 4 power-ups',n:4,v:m=>m.powers},
  {t:'Swallow 2 rivals',n:2,v:m=>m.holes,battle:1},
  {t:'Hit rivals 4 times',n:4,v:m=>m.hits,battle:1,boss:1},
  {t:'Knock back 2 shots',n:2,v:m=>m.swats,battle:1,boss:1},
  {t:'Snatch 3 hats',n:3,v:m=>m.snatched,battle:1},
  {t:'Wear 4 hats at once',n:4,v:m=>m.topHats,battle:1},
  {t:'Break out of a belly',n:1,v:m=>m.broke,battle:1},
  {t:'Eat 8 snowmen',n:8,has:'snowman',v:m=>m.ate.snowman||0},
  {t:'Eat 15 presents',n:15,v:m=>m.ate.gift||0,ev:'sleigh'},
  {t:'Use 3 vortexes',n:3,v:m=>m.vors},
  {t:'Shoot down the UFO',n:1,v:m=>m.downed,ev:'ufo'},
  {t:'Eat 5 train cars',n:5,v:m=>(m.ate.wagon||0)+(m.ate.loco||0),ev:'train'},
  {t:'Eat the giant lizard',n:1,v:m=>m.ate.lizard||0,ev:'lizard'},
  {t:'Eat 15 rubber ducks',n:15,v:m=>m.ate.duck||0,ev:'ducks'},
  {t:'Eat 4 meteors',n:4,v:m=>m.ate.meteor||0,ev:'meteors'},
  {t:'Go into a frenzy',n:1,v:m=>m.frenzies},
  {t:'Burst the piñata',n:1,v:m=>m.burst,ev:'pinata',battle:1},
  {t:'Eat 40 sweets',n:40,v:m=>m.ate.sweet||0,ev:'pinata'},
  {t:'Eat 15 falling sweets',n:15,v:m=>m.ate.sweet||0,ev:'sweets'},
  {t:'Combine two upgrades',n:1,v:m=>m.fused,battle:1},
  {t:'Catch the gold truck',n:1,v:m=>m.ate.gold||0,ev:'truck'}];

