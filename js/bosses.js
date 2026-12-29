/* Boss fights: you, any friends and a few computer holes against one enormous hole. Spit at the boss, knock its own shots back and boost
   into it while it is dizzy. When its health runs out it shrinks: swallow it before it gets its strength back.
   The boss is an ordinary hole on the other team. Only its size, its brain and its health live here. */
const FIGHT={secs:150,lv:5,crew:6,down:7.5,back:.28,crewHurts:.6};   // starting size, how many on your side, seconds it stays down, health it gets back, how much a computer friend's hit counts
// hp is roughly counted in hits with a car. v: speed. gap: seconds between moves, which are drawn from the list.
const BOSSES=[
  {name:'Baron Bite',line:'Big teeth and only two tricks.',c:'#ff8a2b',skin:5,hat:'cowboy',hp:70,r:12,v:8,gap:5.4,guards:0,moves:['volley','chase']},
  {name:'Countess Crunch',line:'Get out of the red ring before it closes.',c:'#ff5fa2',skin:0,hat:'chef',hp:76,r:12.5,v:8.3,gap:5.2,guards:1,moves:['slam','volley','chase']},
  {name:'Duke Drain',line:'Boost away from the whirlpool.',c:'#2fc7ff',skin:2,hat:'viking',hp:94,r:13.2,v:8.6,gap:5,guards:1,moves:['vortex','volley','chase']},
  {name:'Lava Larry',line:'Brings meteors to a hole fight.',c:'#ff3d2e',skin:1,hat:'cone',hp:108,r:14,v:8.9,gap:4.8,guards:1,moves:['meteors','slam','volley']},
  {name:'Disco Dot',line:'Never, ever stops moving.',c:'#ff7ae0',skin:6,hat:'beanie',hp:114,r:13.4,v:12,gap:3.8,guards:2,moves:['chase','volley','chase','slam']},
  {name:'Professor Blot',line:'Wipe the ink off and keep moving.',c:'#9b6bff',skin:3,hat:'wizard',hp:130,r:15,v:9.3,gap:4.5,guards:2,moves:['ink','volley','slam']},
  {name:'Tiny Tina',line:'Shrinks everybody else.',c:'#7be04b',skin:4,hat:'party',hp:138,r:15.6,v:9.6,gap:4.4,guards:2,moves:['shrink','chase','volley']},
  {name:'Maelstrom Mo',line:'One whirlpool after another.',c:'#39d0c0',skin:2,hat:'viking',hp:142,r:16.4,v:9.9,gap:4.2,guards:2,moves:['vortex','slam','volley']},
  {name:'General Gobble',line:'Brought a small army.',c:'#c8ff5a',skin:5,hat:'cone',hp:162,r:17.2,v:10.2,gap:4,guards:3,moves:['volley','meteors','chase','slam']},
  {name:'King Gulp',line:'Ate all the other bosses.',c:'#ffd21f',skin:7,hat:'crown',hp:160,r:18.4,v:10.5,gap:3.8,guards:3,moves:['volley','slam','vortex','chase','meteors','shrink','ink']}];
const GUARDS=[['Sir Nibble','#c9ced6'],['Dame Munch','#9fb0c8'],['Sir Slurp','#e9e2d0']];
const beatenBosses=()=>store.get('bosses','').split(',').filter(v=>own(BOSSES,v)).map(Number);
const nextBoss=()=>{const b=beatenBosses(),i=BOSSES.findIndex((_,i)=>!b.includes(i));return i<0?BOSSES.length-1:i};
const isKing=h=>!!S.king&&S.king.h===h;
const crewWaits=()=>S.king.down>2.5; // computer friends leave a beaten boss to you until it is nearly too late

/* ───────── Setting up ───────── */
// your side is the first team, and the boss is always last in the list
function castFight(l){
  const B=BOSSES[S.bossAt];for(const p of l)p.team=1;
  for(let i=0;i<B.guards;i++)l.push({name:GUARDS[i][0],color:GUARDS[i][1],skin:0,hat:'viking',ai:true,team:2,style:{hunt:1.6,spit:.7,grab:.3}});
  l.push({name:B.name,color:B.c,skin:B.skin,hat:B.hat,ai:true,team:2,style:{hunt:0,spit:1,grab:0}});return l}
function throne(mine){ // `mine`: this screen is running the match
  const h=holes.at(-1),B=BOSSES[S.bossAt],n=holes.filter(q=>q.human).length,hp=B.hp*(1+.62*(n-1));
  S.king={h,B,hp,max:hp,mode:'roam',move:'',t:0,next:3.2,shots:0,T:null,down:0,sore:0,stage:0,won:0,told:0};if(!mine)return;
  h.hats=Array.from({length:3},()=>newHat(B.hat));const crew=holes.filter(q=>q.team===1);
  crew.forEach((q,i)=>{q.x=(i-(crew.length-1)/2)*15;q.z=PITCH*2;q.fx=0;q.fz=-1});
  for(const q of holes){q.lv=q===h?levelOfSize(B.r):q.team===2?3:FIGHT.lv;q.mass=GROWTH[q.lv]}
  h.x=h.z=0;holes.filter(q=>q.team===2&&q!==h).forEach((q,i)=>{q.x=[-PITCH,PITCH,0][i];q.z=i===2?-PITCH:0})}
const levelOfSize=r=>{let l=0;while(l<RADII.length-1&&RADII[l+1]<=r)l++;return l};
// it shrinks as it is hurt, but until it is down it is always bigger than anyone fighting it
function kingSize(){
  const K=S.king,us=holes.filter(h=>h.team===1);
  if(K.down>0)return clamp(Math.min(...us.filter(h=>h.alive&&h.r>.8).map(h=>h.r),9)*.6,1.2,5);
  return Math.min(27,Math.max(K.B.r*(.7+.3*K.hp/K.max),Math.max(...us.map(h=>RADII[h.lv]))*1.3))*(K.h.small>0?.85:1)}

/* ───────── What a boss can do ───────── */
const slamReach=h=>h.r+12+S.bossAt*.5;
const MOVES={
  volley:{wind:.7,words:['Catch!','Have some of this','Incoming!'],go(K){K.mode='volley';K.shots=2+(S.bossAt>>1)+folk().length;K.t=0}},
  chase:{wind:.6,words:['Come here!','Dinner!','You look tasty'],go(K){const T=focus();K.mode='chase';K.T=T;K.t=2.7+S.bossAt*.12;tell(T,()=>{say('Run!',`${K.h.name} is after you`,1.3);sfx.warn();buzz(80)});nearby(K.h,()=>sfx.roar(.8))}},
  slam:{wind:1.5,words:['Mind your heads','Boing!','Squash!'],pre(K){const h=K.h,R=slamReach(h);ringAt(h.x,h.z,1.5,R,h.r-R);cast('ring',r2(h.x),r2(h.z),1.5,r2(R),r2(h.r-R));nearby(h,()=>sfx.warn())},go(K){slam(K.h)}},
  vortex:{wind:.1,words:['Come to me'],go(K){K.h.charge=1;vortex(K.h)}},
  meteors:{wind:.6,words:['Look up!','Heads!'],go(K){asif(focus(),()=>meteors())}},
  ink:{wind:.6,words:['Lights out!'],go(K){power('ink',K.h,K.h)}},
  shrink:{wind:.6,words:['Aww, so small'],go(K){power('shrink',K.h,K.h)}}};
function slam(h){
  const R=slamReach(h);h.hop=1;cast('hop',h.i);shock(h.x,h.z,R+3,13,Math.min(5,h.r*.4));dust(h.x,h.z,R*.95,40,2);dust(h.x,h.z,h.r,22,1.6);nearby(h,()=>{sfx.boom(.8);sfx.crumble(1);shake(2)});
  for(const a of holes){if(!foes(a,h)||!a.alive||a.safe>0||dist(a,h)>R+a.r*.3)continue;const D=dist(a,h)||1,k=a.human?150:80,take=Math.round(a.score*.06);
    a.vx+=(a.x-h.x)/D*k;a.vz+=(a.z-h.z)/D*k;a.stun=Math.max(a.stun,a.human?.65:1.2);a.safe=1.6;a.score-=take;a.chain>>=1;a.ouch=1;tell(a,()=>{say('Slammed!','Stay out of the red ring',1.3);sfx.bonk();buzz(120);shake(1.4)})}}
function kingBrain(h,dt){
  const K=S.king,go=(dx,dz,v)=>{const d=Math.hypot(dx,dz);return d<.2?[0,0]:[dx/d*v/speedOf(h.r),dz/d*v/speedOf(h.r)]};h.boosting=false;h.boost=0;
  if(K.down>0){const q=closest(h),[x,z]=go(h.x-q.x-h.x*.2,h.z-q.z-h.z*.2,5.5);return[x+Math.sin(S.t*7)*.12,z+Math.cos(S.t*6)*.12]} // staggers about
  if(K.mode==='wind'){if((K.t-=dt)<=0){K.mode='roam';MOVES[K.move].go(K)}return[0,0]}
  if(K.mode==='volley'){if((K.t-=dt)<=0){K.t=.36;const us=holes.filter(q=>q.team===1&&q.alive),people=us.filter(q=>q.human&&q.safe<=0),T=people.length&&Math.random()<.65?pick2(people):pick2(us);h.cool=0;if(!h.belly.length)loadUp(h);if(T)spit(h,T);if(--K.shots<=0)K.mode='roam'}return[0,0]}
  if(K.mode==='chase'){const T=K.T;if((K.t-=dt)<=0||!T.alive||T.outAt)K.mode='roam';else return go(T.x-h.x,T.z-h.z,13.5+S.bossAt*.75)}
  if((K.next-=dt)<=0){const l=K.B.moves.filter(m=>m!==K.move||K.B.moves.length<2),m=K.move=pick2(l);K.next=K.B.gap*(1-.15*K.stage)*R1(.85,1.15)+MOVES[m].wind;K.mode='wind';K.t=MOVES[m].wind;talk(h,pick2(MOVES[m].words),1.6);MOVES[m].pre?.(K);return[0,0]}
  const [x,z]=brain(h,dt);h.boosting=false;return go(x,z,K.B.v)}
// nothing left to throw? Ducks.
function loadUp(h){const o=bring('duck',0,-300,0,'#ffffff',1.3);if(!o)return;o.st=3;o.held=1;h.belly.push(o)}

/* ───────── Hurting it ───────── */
function hitKing(h,o,rally){
  const n=o.d.need,d=hurtKing(h,(1+Math.min(n,6)*.42)*(1+rally*.6)*(h.perks.thief?1.5:1));h.hits++;charge(h,VORTEX.perHit);sparks(o.x,1.5,o.z,24,'#ffffff',1.2);
  if(o.k==='meteor'){vanish(o,9);S.booms.push({h:{x:o.x,z:o.z,r:3},t:0,p:.9,by:h,sky:1})}
  if(d)tell(h,()=>{pop(rally?'Knocked back! Big hit':n>2.6?'Big hit!':'Hit!',o.x,o.z,1);sfx.bonk();buzz(40);shake(.5)})}
function hurtKing(a,dmg){
  const K=S.king,h=K.h;if(K.down>0||!h.alive||S.mode!=='play')return 0;
  const d=Math.min(K.hp,dmg*(a&&!a.human?FIGHT.crewHurts:1));K.hp=Math.max(0,K.hp-d);K.sore+=d;h.glow=2.6;h.bite=1;if(a){a.dmg+=d;a.score+=Math.round(d*22)}
  if(K.hp<=0){topple(h);return d}
  const st=Math.min(2,Math.floor((1-K.hp/K.max)*3));
  if(st>K.stage){K.stage=st;for(const q of holes)if(q.team===2&&!q.alive&&q!==h)q.wait=.2;everyone(()=>{say(`${h.name} is ${st===1?'angry':'furious'}!`,'The moves come quicker now',1.7);sfx.roar(1+st*.15);shake(1)})}
  if(K.sore>=K.max*.17){K.sore=0;K.mode='roam';h.vor=0;h.stun=2;coughUp(h,7);talk(h,pick2(['Ow, ow, ow','So many stars','Which way is up?']),2);everyone(()=>{if(me.alive&&dist(me,h)<70)say('Dizzy!',`Boost into ${h.name} now`,1.3)})}
  return d}
// a dizzy boss brings up ducks, which are something to throw at it
function coughUp(h,n){for(let i=0;i<n;i++){const a=R1(0,TAU),o=bring('duck',h.x+Math.cos(a)*h.r,h.z+Math.sin(a)*h.r,a,'#ffffff',R1(1,1.4));if(o)airborne(o,1.5,{vx:Math.cos(a)*R1(7,15),vz:Math.sin(a)*R1(7,15),vy:R1(9,15),wx:R1(-6,6),wy:R1(-6,6),wz:R1(-6,6)})}nearby(h,()=>sfx.burp())}
function topple(h){
  const K=S.king;Object.assign(K,{hp:0,down:FIGHT.down,mode:'roam',sore:0});h.vor=h.stun=0;coughUp(h,10);dust(h.x,h.z,h.r,40,2);for(const c of ['#ffffff',h.color,'#ffd21f'])sparks(h.x,1.5,h.z,30,c,1.9);if(me)slowmo(.6);
  talk(h,pick2(['Oh no','Mercy!','I feel funny']),2.5);everyone(()=>{say(`${h.name} is down!`,'Swallow the boss before it gets up',2.2);sfx.chime([523,659,784,1047,1319],'square',.08,.08);shake(2)})}
function stepKing(dt){
  const K=S.king;if(!K)return;const h=K.h;
  if(K.down>0&&h.alive&&(K.down-=dt)<=0){K.down=0;K.hp=K.max*FIGHT.back;K.stage=2;K.next=2;dust(h.x,h.z,6,30,2);everyone(()=>{say(`${h.name} is back up`,'Knock it down again',1.6);sfx.roar(1.1)})}
  if(!K.told&&S.clock<20){K.told=1;everyone(()=>{say('20 seconds left!','',1.3);sfx.chime([523,523,784],'square',.09,.05)})}}
// whatever a boss eats does it good, except for petrol
function feedKing(h,o){
  const K=S.king;if(K.down>0)return;if(o.k==='tanker'||o.k==='station'){hurtKing(null,o.k==='station'?9:6);everyone(()=>say('Indigestion!',`${h.name} ate something explosive`,1.6));return}
  K.hp=Math.min(K.max,K.hp+K.max*Math.min(.012,o.d.need*.0008))}
function beatKing(a){S.king.won=1;S.king.by=a;finish()}

/* ───────── Afterwards ───────── */
function endBoss(prizes){
  const n=S.bossAt,B=BOSSES[n],K=S.king,won=S.winner===1,had=beatenBosses(),fresh=won&&!had.includes(n),r=ranking().filter(h=>h.team===1),hat=fresh&&HATS.find(q=>q[3]===had.length+1);
  if(fresh){store.set('bosses',[...had,n].join());store.set('stars',stars()+1);S.gained++}
  if(net.on){store.set('games',(+store.get('games',0)||0)+1);if(won)store.set('wins',(+store.get('wins',0)||0)+1)}
  $('etitle').textContent=won?`${B.name} is history`:`${B.name} got away`;$('erank').hidden=false;$('erank').textContent=`Bosses beaten: ${beatenBosses().length} of ${BOSSES.length}.${fresh?' One star.':''}`+(hat?` New hat: ${hat[0]}.`:'');
  $('esub').textContent=won?`Beaten with ${mmss(S.clock)} to spare.`:`${Math.max(1,Math.round(K.hp/K.max*100))}% health left. ${['Tip: knock its shots back, they hurt it more.','Tip: boost into it while it is dizzy.','Tip: big things hurt more. Save a bus for it.','Tip: petrol tankers disagree with it.'][Math.random()*4|0]}`;
  $('rank').hidden=false;list($('rank'),r.slice(0,3).concat(r.indexOf(me)>2?me:[]),r);prizeList(prizes);$('egoals').replaceChildren(...S.goals.map(goalLine));$('ate').textContent='';
  const next=won&&n<BOSSES.length-1&&!net.guest;$('enext').hidden=!next;if(next){$('enext').firstChild.textContent=`Next: ${BOSSES[n+1].name}`;$('enext').onclick=()=>{$('enext').blur();S.bossAt=n+1;start('boss')}}
  $('again').firstChild.textContent=won?'Fight again':'Try again';
  if(won){sfx.chime([523,659,784,1047,1319,1568],'triangle',.11,.16);for(const c of RIMS)sparks(me.x,2,me.z,24,c,2)}else tone(520,260,.6,'triangle',.16);
  say(won?'Boss beaten!':'Out of time!','',1.1)}

/* ───────── Choosing one ───────── */
function bossCards(){
  const b=beatenBosses(),next=nextBoss();$('bossline').textContent=b.length===BOSSES.length?'All ten beaten.':b.length?`${b.length} of ${BOSSES.length} beaten.`:'Ten to beat.';
  $('bsum').textContent='You and five friends against one enormous hole. Spit at it, knock its shots back, and swallow it when it shrinks.';
  $('bgrid').replaceChildren(...BOSSES.map((B,i)=>{const e=document.createElement('button'),n=document.createElement('b'),t=document.createElement('span'),s=document.createElement('strong'),won=b.includes(i),open=won||i<=next;e.className='go dare bossc'+(won?' full':'');e.disabled=!open;e.style.setProperty('--c',B.c);
    n.textContent=open?B.name:'?';t.textContent=open?B.line:`Beat ${i===next+1?BOSSES[next].name:'the others'} first.`;s.textContent=won?'Beaten':open?'Fight':'Locked';e.append(n,t,s);e.onclick=()=>{audio();e.blur();S.bossAt=i;start('boss')};return e}))}
